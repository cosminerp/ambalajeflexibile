# v3.0, etapa 3: organizații, roluri, clienți, portofolii, aprobări externe, coduri de unică folosință sub concurență, migrarea unei baze vechi.
# Totul local: copie separată a pachetului, bază de date nouă, server PHP cu mai mulți lucrători (cereri cu adevărat simultane),
# server de e-mail simulat pe 127.0.0.1. Nimic nu pleacă în afară.
import os, sys, json, re, shutil, sqlite3, subprocess, threading, time, socket, glob, base64, tarfile, io
import urllib.request, urllib.parse, http.cookiejar
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ROOT + '/dist/designer-ambalaje'; D = '/tmp/eld_t17'; PORT = 8097; SMTP = 2527; B = f'http://127.0.0.1:{PORT}'
shutil.rmtree(D, ignore_errors=True); shutil.copytree(SRC, D)
for f in glob.glob(D + '/data-*/*'):
    (shutil.rmtree if os.path.isdir(f) else os.remove)(f)
DATA = glob.glob(D + '/data-*')[0]
PASS = open(ROOT + '/dist/parola-initiala.txt').read().strip()

# ---------- e-mail simulat ----------
MAILS = []
def smtp_server():
    srv = socket.socket(); srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); srv.bind(('127.0.0.1', SMTP)); srv.listen(8)
    while True:
        c, _ = srv.accept(); threading.Thread(target=smtp_conn, args=(c,), daemon=True).start()
def smtp_conn(c):
    f = c.makefile('rwb')
    def w(s): f.write((s + '\r\n').encode()); f.flush()
    w('220 test'); rcpt = []
    while True:
        l = f.readline()
        if not l: break
        u = l.decode(errors='replace').strip(); U = u.upper()
        if U.startswith('RCPT TO'): rcpt.append(u[8:].strip(' <>')); w('250 ok')
        elif U == 'DATA':
            w('354 go'); buf = []
            while True:
                x = f.readline().decode(errors='replace')
                if x in ('.\r\n', '.\n', ''): break
                buf.append(x)
            body = ''.join(buf); m = re.search(r'^Subject: =\?UTF-8\?B\?([A-Za-z0-9+/=]+)\?=', body, re.M)
            MAILS.append({'to': rcpt[:], 'subj': base64.b64decode(m.group(1)).decode() if m else ''}); rcpt = []; w('250 primit')
        elif U == 'QUIT': w('221 pa'); break
        else: w('250 ok')
    c.close()
threading.Thread(target=smtp_server, daemon=True).start()

env = dict(os.environ, PHP_CLI_SERVER_WORKERS='6')
srv = subprocess.Popen(['php', '-S', f'127.0.0.1:{PORT}', '-t', D], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=env); time.sleep(1.5)
cj = http.cookiejar.CookieJar(); op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
get = lambda p: op.open(B + p).read().decode()
def post(p, d):
    r = op.open(B + p, urllib.parse.urlencode(d, doseq=True).encode()); return r.read().decode(), r.geturl()
post('/admin/', {'p': PASS})
CSRF = re.search(r'name="csrf" value="([a-f0-9]+)"', get('/admin/?t=setari')).group(1)
post('/admin/', {'csrf': CSRF, 'save_set': 1, 'pay': 'transfer', 's[pay]': 'transfer', 's[smtpHost]': '127.0.0.1', 's[smtpPort]': str(SMTP), 's[smtpSecure]': 'none', 's[smtpUser]': '',
                 's[mailFrom]': 'designer@test.local', 's[mailFromName]': 'Test', 's[officeMail]': 'birou@test.local', 's[platesMail]': '', 's[platesAuto]': 'manual',
                 's[payPublic][]': ['op'], 's[opDays]': '5', 's[siteUrl]': 'http://127.0.0.1:%d/' % PORT})

def api(path, body=None, tok='a' * 36, dist='', method=None):
    hd = {'Content-Type': 'application/json', 'X-Eld-Client': tok}
    if dist: hd['X-Eld-Dist'] = dist
    rq = urllib.request.Request(B + '/api/index.php?r=' + path, data=json.dumps(body).encode() if body is not None else None, headers=hd, method=method or ('POST' if body is not None else 'GET'))
    try: return 200, json.loads(urllib.request.urlopen(rq, timeout=60).read().decode())
    except urllib.error.HTTPError as e:
        t = e.read().decode()
        try: return e.code, json.loads(t or '{}')
        except Exception: return e.code, {'error': t[:300]}

ok = lambda c: '✓' if c else '✗ GREȘIT'
R = []
def check(name, cond, extra=''): R.append(bool(cond)); print(f'{ok(cond)} {name}' + (f'  ({extra})' if extra else ''))
def db():
    c = sqlite3.connect(DATA + '/designer.sqlite', timeout=10); c.row_factory = sqlite3.Row; return c

SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="50mm" viewBox="0 0 100 50"><rect x="5" y="5" width="90" height="40" fill="#000"/></svg>'
def job(qty=10000):
    return {'prod': 'plic', 'size': 0, 'mat': 'coex', 'thick': 50, 'film': 'alb', 'qty': qty, 'sides': 1, 'var': '', 'btd': False,
            'plates': [{'side': 'f', 'ink': 'negru', 'w': 100, 'h': 50, 'raster': False}]}
def design(txt='A'):
    return {'S': {'name': 'x'}, 'f': {'objects': [{'type': 'i-text', 'text': txt, 'ink': 'negru', 'kind': 'text'}]}, 'b': {'objects': []}}
CL = {'tip': 'pj', 'firma': 'Firma Test SRL', 'cui': 'RO1', 'nume': 'Ion Test', 'tel': '0700000000', 'mail': 'client@test.local', 'jud': 'Vrancea', 'oras': 'Focșani', 'adr': 'Str. Test 1', 'gdpr': True, 'terms': True}
SIG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
BATIMG = SIG   # o imagine PNG validă; conținutul nu contează pentru server
def order(pid, proof, tok, dist='', code='', pay='op', mail='client@test.local'):
    cl = dict(CL, mail=mail)
    return api('/orders', {'projectId': pid, 'name': 'Test', 'client': cl, 'delivery': 'pallex', 'job': job(), 'design': design(), 'customInks': [], 'checkout': True,
               'consent': {'bat': True, 'terms': True}, 'payMethod': pay, 'bat': 'JVBERi0xLjQKJcOkw7zDtsOfCg==', 'proofId': proof, 'sig': SIG, 'code': code,
               'signer': {'nume': 'Ion Test', 'firma': 'Firma Test SRL'}, 'files': {'plates': [{'side': 'f', 'ink': 'negru', 'name': 'Negru', 'hex': '#1d1d1b', 'svg': SVG}]}}, tok, dist)

# =================== A) conturi: doi distribuitori, echipa Electric, un agent ===================
def mkdist(mail, firma):
    post('/admin/', {'csrf': CSRF, 'save_dist': 1, 'id': 0, 'email': mail, 'pass': 'parola-distribuitor-9', 'd[firma]': firma, 'd[cui]': 'RO9', 'd[nume]': 'Dan', 'd[tel]': '07', 'd[disc]': '0',
                     'd[pay][]': ['op'], 'd[termDays]': '30', 'd[limit]': '0', 'd[on]': '1'})
    with db() as c: return c.execute('SELECT id FROM eld_dists WHERE email = ?', (mail,)).fetchone()['id']
DA = mkdist('dista@test.local', 'Dist A SRL'); DB_ = mkdist('distb@test.local', 'Dist B SRL')
def mkuser(mail, name, kind, role, org=0):
    _, url = post('/admin/', {'csrf': CSRF, 'save_user': 1, 'id': 0, 'u[name]': name, 'u[email]': mail, 'u[kind]': kind, 'u[org]': str(org), 'u[role]': role, 'pass': 'parola-utilizator-9'})
    with db() as c: r = c.execute('SELECT id FROM eld_users WHERE email = ?', (mail,)).fetchone()
    return r['id'] if r else 0
UADM = mkuser('admin@electric.local', 'Ana Admin', 'electric', 'admin'); UV1 = mkuser('v1@electric.local', 'Vlad Vânzări', 'electric', 'vanzari'); UV2 = mkuser('v2@electric.local', 'Ioana Vânzări', 'electric', 'vanzari')
UAG = mkuser('agent@dista.local', 'Alex Agent', 'dist', 'agent', DA)
check('utilizatori creați din administrare', all([UADM, UV1, UV2, UAG]), str([UADM, UV1, UV2, UAG]))
def login(mail, pw):
    c, r = api('/dist/login', {'email': mail, 'pass': pw}); return r.get('token', '')
TA = login('dista@test.local', 'parola-distribuitor-9'); TB = login('distb@test.local', 'parola-distribuitor-9')
TADM = login('admin@electric.local', 'parola-utilizator-9'); TV1 = login('v1@electric.local', 'parola-utilizator-9'); TV2 = login('v2@electric.local', 'parola-utilizator-9'); TAG = login('agent@dista.local', 'parola-utilizator-9')
check('autentificare: distribuitori și utilizatori', all([TA, TB, TADM, TV1, TV2, TAG]))
c, me = api('/dist/me', tok='1' * 36, dist=TAG); check('agentul se vede ca agent al lui Dist A', (me.get('user') or {}).get('role') == 'agent' and (me.get('dist') or {}).get('firma') == 'Dist A SRL', json.dumps(me.get('user'), ensure_ascii=False)[:160])
c, me = api('/dist/me', tok='2' * 36, dist=TV1); check('vânzătorul Electric nu primește prețuri de distribuitor', me.get('dist') is None and (me.get('user') or {}).get('kind') == 'electric')
c, r = api('/dist/login', {'email': 'v1@electric.local', 'pass': 'gresit-gresit'}); check('parolă greșită: refuz', c in (400, 401, 403, 429) and not r.get('token'))

# =================== B) izolare între organizații și între vânzători ===================
c, r = api('/clients', {'name': 'Client A1', 'email': 'a1@client.local'}, tok='a' * 36, dist=TA); CA = r.get('id', 0)
c, r = api('/clients', {'name': 'Client B1'}, tok='b' * 36, dist=TB); CB = r.get('id', 0)
check('clienți creați în fiecare cont', CA and CB)
c, r = api(f'/clients/{CA}', tok='b' * 36, dist=TB); check('Dist B nu vede clientul lui Dist A', c == 404, c)
c, r = api('/clients', tok='b' * 36, dist=TB); check('lista lui Dist B nu conține clientul lui A', all(x['id'] != CA for x in r.get('clients', [])))
c, r = api('/clients', tok='1' * 36, dist=TAG); check('agentul lui Dist A vede clienții organizației lui', any(x['id'] == CA for x in r.get('clients', [])))
c, r = api('/projects/new', {}, tok='a' * 36, dist=TA); PA = r['id']
c, r = api('/projects', {'id': PA, 'name': 'Proiect A', 'prod': 'plic', 'qty': 10000, 'design': design(), 'clientId': CA}, tok='a' * 36, dist=TA); check('Dist A salvează proiectul la clientul lui', c == 200, r.get('error', ''))
c, r = api(f'/projects/{PA}', tok='b' * 36, dist=TB); check('Dist B nu poate citi proiectul lui A', c == 404, c)
c, r = api('/projects', {'id': PA, 'name': 'furat', 'prod': 'plic', 'qty': 1, 'design': design()}, tok='b' * 36, dist=TB); check('Dist B nu poate suprascrie proiectul lui A', c == 403, c)
c, r = api(f'/projects/{PA}', tok='a' * 36); check('fără cont, nici browserul care l-a creat nu-l mai citește', c == 404, c)
c, r = api('/proofs', {'projectId': PA, 'job': job(), 'design': design()}, tok='b' * 36, dist=TB); check('Dist B nu poate genera bun de tipar pe proiectul lui A', c == 403, c)
c, r = api('/projects', {'id': PA, 'name': 'Proiect A', 'prod': 'plic', 'qty': 10000, 'design': design(), 'clientId': CB}, tok='a' * 36, dist=TA); check('Dist A nu poate lega proiectul de clientul lui B', c == 404, c)
c, r = api(f'/projects/{PA}', tok='1' * 36, dist=TAG); check('agentul lui Dist A deschide proiectul organizației', c == 200 and r['project']['clientId'] == CA, c)
c, r = api('/projects', tok='b' * 36, dist=TB); check('lista de proiecte a lui Dist B nu conține proiectul lui A', all(x['id'] != PA for x in r.get('projects', [])))
# portofoliile Electric
c, r = api('/clients', {'name': 'Client Electric 1'}, tok='2' * 36, dist=TV1); CE = r.get('id', 0)
c, r = api('/projects/new', {}, tok='2' * 36, dist=TV1); PE = r['id']
api('/projects', {'id': PE, 'name': 'Proiect E', 'prod': 'plic', 'qty': 10000, 'design': design(), 'clientId': CE}, tok='2' * 36, dist=TV1)
c, r = api(f'/clients/{CE}', tok='3' * 36, dist=TV2); check('alt vânzător nu vede clientul din portofoliul colegului', c == 404, c)
c, r = api(f'/projects/{PE}', tok='3' * 36, dist=TV2); check('…nici proiectul lui', c == 404, c)
c, r = api(f'/clients/{CE}', tok='4' * 36, dist=TADM); check('administratorul Electric vede clientul', c == 200, c)
c, r = api(f'/clients/{CE}', tok='a' * 36, dist=TA); check('distribuitorul nu vede clienții Electric', c == 404, c)
c, r = api(f'/clients/{CE}/owner', {'uid': UV2}, tok='2' * 36, dist=TV1); check('vânzătorul nu-și poate muta singur clienții', c == 403, c)
c, r = api(f'/clients/{CE}/owner', {'uid': UV2}, tok='4' * 36, dist=TADM); check('administratorul mută clientul la alt vânzător', c == 200, r.get('error', ''))
c1, _ = api(f'/clients/{CE}', tok='3' * 36, dist=TV2); c2, _ = api(f'/projects/{PE}', tok='3' * 36, dist=TV2); c3, _ = api(f'/clients/{CE}', tok='2' * 36, dist=TV1); c4, _ = api(f'/projects/{PE}', tok='2' * 36, dist=TV1)
check('după mutare: noul vânzător vede clientul și proiectul, vechiul nu', (c1, c2, c3, c4) == (200, 200, 404, 404), (c1, c2, c3, c4))
c, r = api(f'/clients/{CE}', tok='4' * 36, dist=TADM); ev = [e for e in r.get('events', []) if e['action'] == 'responsabil_mutat']
check('mutarea apare în istoric, cu cine și către cine', ev and ev[0]['data'].get('laN') == 'Ioana Vânzări' and ev[0]['data'].get('deN') == 'Vlad Vânzări' and ev[0]['who'] == 'Ana Admin', json.dumps(ev[:1], ensure_ascii=False)[:200])
post('/admin/', {'csrf': CSRF, 'save_user': 1, 'id': UAG, 'u[name]': 'Alex Agent', 'u[email]': 'agent@dista.local', 'u[kind]': 'dist', 'u[org]': str(DA), 'u[role]': 'agent', 'u[off]': '1', 'pass': ''})
c, r = api('/clients', tok='1' * 36, dist=TAG); check('agent suspendat: iese imediat din cont', c == 401, c)

# =================== C) aprobarea externă: revizie, comentarii, decizie unică, retragere, expirare ===================
NOPRICE = {'price', 'net', 'total', 'cost', 'disc', 'vat', 'pret', 'tva', 'unitPrice', 'netAfter', 'codeDisc', 'margin', 'internal'}
def keys(o, acc):
    if isinstance(o, dict):
        for k, v in o.items():
            acc.add(k)
            if k not in ('bat', 'real'): keys(v, acc)
    elif isinstance(o, list):
        for v in o: keys(v, acc)
    return acc
def strings(o, acc):
    if isinstance(o, dict):
        for k, v in o.items():
            if k not in ('bat', 'real'): strings(v, acc)
    elif isinstance(o, list):
        for v in o: strings(v, acc)
    elif isinstance(o, str): acc.append(o)
    return acc
c, r = api('/proofs', {'projectId': PA, 'job': job(), 'design': design()}, tok='a' * 36, dist=TA); P1 = r['proof']
MAILS.clear()
c, r = api('/approvals', {'projectId': PA, 'proofId': P1['id'], 'name': 'Ana Client', 'mail': 'ana@client.local', 'bat': BATIMG, 'days': 7, 'send': True, 'elems': {'f': ['Sigla', 'Text: Firma']}}, tok='a' * 36, dist=TA)
check('legătura de aprobare se creează pentru revizia curentă', c == 200 and '#aprobare-' in r.get('link', ''), r.get('error', ''))
A1 = r.get('id'); T1 = r.get('link', '#aprobare-').split('#aprobare-')[1]; time.sleep(0.5)
check('e-mailul pleacă doar la destinatarul ales', [m['to'] for m in MAILS] == [['ana@client.local']], str(MAILS))
c, pub = api(f'/approval/{T1}', tok='5' * 36); check('legătura se deschide fără cont', c == 200 and pub['approval']['status'] == 'activ' and pub['approval']['from'] == 'Dist A SRL', c)
bad = keys(pub, set()) & NOPRICE; lei = [s for s in strings(pub, []) if re.search(r'\blei\b', s)]
check('pagina de aprobare nu conține prețuri', not bad and not lei, str(bad) + str(lei[:2]))
check('…nici datele contului (token, e-mail de cont)', 'tok_hash' not in json.dumps(pub) and 'dista@test.local' not in json.dumps(pub))
c, r = api(f'/approvals/{A1}/revoke', {}, tok='b' * 36, dist=TB); check('Dist B nu poate retrage legătura lui A', c == 404, c)
c, r = api(f'/approvals/project/{PA}', tok='b' * 36, dist=TB); check('Dist B nu vede aprobările lui A', c == 404, c)
c, r = api(f'/approval/{T1}/comment', {'body': 'Sigla puțin mai mare', 'side': 'f', 'elem': 'Sigla', 'x': 0.31, 'y': 0.42, 'author': 'Ana'}, tok='5' * 36)
cm = (r.get('approval') or {}).get('comments', [])
check('comentariul se leagă de față și de element', c == 200 and len(cm) == 1 and cm[0]['side'] == 'f' and cm[0]['elem'] == 'Sigla' and abs(cm[0]['x'] - 0.31) < 1e-6, c)
c, r = api(f'/approval/{T1}/comment', {'body': '', 'side': 'f'}, tok='5' * 36); check('comentariu gol: refuzat', c == 400, c)
c, r = api(f'/approvals/project/{PA}', tok='a' * 36, dist=TA); check('Dist A vede comentariul în proiect', c == 200 and r['approvals'][0]['comments'][0]['body'] == 'Sigla puțin mai mare')
c, r = api('/proofs', {'projectId': PA, 'job': job(), 'design': design('B')}, tok='a' * 36, dist=TA); P2 = r['proof']
c, pub = api(f'/approval/{T1}', tok='5' * 36); check('o revizie nouă retrage legătura veche', pub['approval']['status'] == 'retras', pub['approval']['status'])
c, r = api(f'/approval/{T1}/decide', {'decision': 'aprobat', 'name': 'Ana Client'}, tok='5' * 36); check('legătura retrasă nu mai poate aproba', c == 409, c)
c, r = api(f'/approval/{T1}/comment', {'body': 'încă ceva', 'side': 'f'}, tok='5' * 36); check('…nici comenta', c == 409, c)
c, r = api('/approvals', {'projectId': PA, 'proofId': P1['id'], 'name': 'Ana', 'bat': BATIMG}, tok='a' * 36, dist=TA); check('nu se poate trimite o revizie înlocuită', c == 400, r.get('error', ''))
c, r = api('/approvals', {'projectId': PA, 'proofId': P2['id'], 'name': 'Ana Client', 'mail': 'ana@client.local', 'bat': BATIMG}, tok='a' * 36, dist=TA); T2 = r['link'].split('#aprobare-')[1]
c, r = api(f'/approval/{T2}/decide', {'decision': 'aprobat', 'name': ''}, tok='5' * 36); check('decizia cere numele celui care aprobă', c == 400, c)
c, r = api(f'/approval/{T2}/decide', {'decision': 'aprobat', 'name': 'Ana Client', 'note': 'Bun.'}, tok='5' * 36); check('aprobarea se înregistrează cu nume și oră', c == 200 and r['approval']['status'] == 'aprobat' and r['approval']['decision']['name'] == 'Ana Client', c)
c, r = api(f'/approval/{T2}/decide', {'decision': 'respins', 'name': 'Altcineva'}, tok='5' * 36); check('a doua decizie pe aceeași legătură: refuzată', c == 409, c)
# decizii simultane pe aceeași legătură: una singură trece
api('/proofs', {'projectId': PA, 'job': job(), 'design': design('C')}, tok='a' * 36, dist=TA); c, r = api('/proofs', {'projectId': PA, 'job': job(), 'design': design('C')}, tok='a' * 36, dist=TA); P3 = r['proof']
c, r = api('/approvals', {'projectId': PA, 'proofId': P3['id'], 'name': 'Ana Client', 'bat': BATIMG}, tok='a' * 36, dist=TA); T3 = r['link'].split('#aprobare-')[1]
res = [None] * 5
def dec(i): res[i] = api(f'/approval/{T3}/decide', {'decision': 'aprobat' if i % 2 == 0 else 'respins', 'name': f'Persoana {i}'}, tok='5' * 36)[0]
th = [threading.Thread(target=dec, args=(i,)) for i in range(5)]; [t.start() for t in th]; [t.join() for t in th]
check('cinci decizii simultane: una singură înregistrată', sorted(res) == [200, 409, 409, 409, 409], str(sorted(res)))
c, r = api('/approvals', {'projectId': PA, 'proofId': P3['id'], 'name': 'Ana Client', 'bat': BATIMG}, tok='a' * 36, dist=TA); A4 = r['id']; T4 = r['link'].split('#aprobare-')[1]
c, r = api(f'/approvals/{A4}/revoke', {}, tok='a' * 36, dist=TA)
c, pub = api(f'/approval/{T4}', tok='5' * 36); c2, _ = api(f'/approval/{T4}/decide', {'decision': 'aprobat', 'name': 'Ana'}, tok='5' * 36)
check('legătura retrasă de distribuitor nu mai poate fi folosită', pub['approval']['status'] == 'retras' and c2 == 409, (pub['approval']['status'], c2))
c, r = api('/approvals', {'projectId': PA, 'proofId': P3['id'], 'name': 'Ana Client', 'bat': BATIMG, 'days': 1}, tok='a' * 36, dist=TA); A5 = r['id']; T5 = r['link'].split('#aprobare-')[1]
with db() as cx: cx.execute('UPDATE eld_approvals SET expires = ? WHERE id = ?', (int(time.time() * 1000) - 1000, A5))
c, pub = api(f'/approval/{T5}', tok='5' * 36); c2, _ = api(f'/approval/{T5}/decide', {'decision': 'aprobat', 'name': 'Ana'}, tok='5' * 36)
check('legătura expirată nu mai poate fi folosită', pub['approval']['status'] == 'expirat' and c2 == 409, (pub['approval']['status'], c2))
c, r = api('/approval/' + '0' * 48, tok='5' * 36); check('legătură inexistentă: 404', c == 404, c)
c, r = api('/approval/abc', tok='5' * 36); check('legătură greșită ca formă: 404', c == 404, c)
with db() as cx: raw = cx.execute('SELECT tok_hash FROM eld_approvals WHERE id = ?', (A1,)).fetchone()['tok_hash']
check('în baza de date se păstrează doar amprenta legăturii, nu legătura', raw != T1 and len(raw) == 64)
c, r = api(f'/approvals/project/{PA}', tok='a' * 36, dist=TA); acts = {e['action'] for e in r.get('events', [])}
check('istoricul proiectului: trimis, aprobat, retras', {'aprobare_trimisa', 'aprobare_aprobat', 'aprobare_retrasa'} <= acts, str(sorted(acts)))
c, r = api(f'/clients/{CA}', tok='a' * 36, dist=TA); st = [p for p in r.get('projects', []) if p['id'] == PA]
check('lista clientului arată starea ultimei aprobări', st and st[0]['approval'] and st[0]['approval']['status'] == 'expirat', json.dumps(st[:1], ensure_ascii=False)[:160])

# =================== D) cod de unică folosință: comenzi simultane, eliberare la anulare ===================
post('/admin/', {'csrf': CSRF, 'save_code': 1, 'old': '', 'code': 'UNIC1', 'c[type]': 'pct', 'c[value]': '5', 'c[maxUses]': '1', 'c[on]': '1', 'c[minNet]': '0'})
toks = [ch * 36 for ch in '0789e']; pids = [f'FP-31{i:02d}' for i in range(5)]   # antetul X-Eld-Client acceptă doar 36 de cifre hexazecimale
prs = [api('/proofs', {'projectId': pids[i], 'job': job(), 'design': design()}, tok=toks[i])[1]['proof'] for i in range(5)]
out = [None] * 5
def go(i): out[i] = order(pids[i], prs[i]['id'], toks[i], code='UNIC1', mail=f'c{i}@test.local')
th = [threading.Thread(target=go, args=(i,)) for i in range(5)]; [t.start() for t in th]; [t.join() for t in th]
cs = sorted(o[0] for o in out); msgs = {o[1].get('error', '') for o in out if o[0] != 200}
check('cinci comenzi simultane cu un cod de o folosință: una singură îl primește', cs == [200, 400, 400, 400, 400] and all('numărul maxim' in m for m in msgs), str([(o[0], o[1].get('error', '')[:60]) for o in out]))
with db() as cx: used = cx.execute("SELECT uses FROM eld_codes WHERE code = 'UNIC1'").fetchone()['uses']; nuse = cx.execute("SELECT COUNT(*) FROM eld_code_uses WHERE code = 'UNIC1'").fetchone()[0]
check('codul e numărat o singură dată', used == 1 and nuse == 1, (used, nuse))
win = [o for o in out if o[0] == 200][0][1]['order']; NW = win['n']
check('comanda câștigătoare are reducerea', win['price']['code'] == 'UNIC1' and win['price']['codeDisc'] > 0)
post('/admin/', {'csrf': CSRF, 'act': 'status', 'n': NW, 'st': 'anulata', 'm': 'test'})
with db() as cx: used = cx.execute("SELECT uses FROM eld_codes WHERE code = 'UNIC1'").fetchone()['uses']; nuse = cx.execute("SELECT COUNT(*) FROM eld_code_uses WHERE code = 'UNIC1'").fetchone()[0]
check('proforma neplătită anulată eliberează codul', used == 0 and nuse == 0, (used, nuse))
pr6 = api('/proofs', {'projectId': 'FP-3110', 'job': job(), 'design': design()}, tok='6' * 36)[1]['proof']
c, r = order('FP-3110', pr6['id'], '6' * 36, code='UNIC1', mail='c6@test.local'); check('după eliberare, codul se poate folosi din nou', c == 200 and r['order']['price']['code'] == 'UNIC1', r.get('error', ''))
N6 = r['order']['n'] if c == 200 else 0
post('/admin/', {'csrf': CSRF, 'act': 'paid', 'n': N6, 'ref': 'OP test'}); post('/admin/', {'csrf': CSRF, 'act': 'status', 'n': N6, 'st': 'anulata', 'm': 'retur'})
with db() as cx: used = cx.execute("SELECT uses FROM eld_codes WHERE code = 'UNIC1'").fetchone()['uses']
check('o comandă plătită, apoi anulată, nu mai eliberează codul', used == 1, used)

# plafonul de credit la termen, cu cereri cu adevărat simultane (serverul are mai mulți lucrători)
def quote_total(tok, dist=''):
    c, q = api('/quote', job(), tok, dist); c2, sh = api('/ship', {'job': job(), 'delivery': 'pallex', 'client': CL}, tok, dist)
    net = q['net']; vat = round((net + sh['cost']) * 0.21 + 1e-9, 2); return round(net + sh['cost'] + vat, 2)
t1 = quote_total('a' * 36)
post('/admin/', {'csrf': CSRF, 'save_dist': 1, 'id': 0, 'email': 'distc@test.local', 'pass': 'parola-distribuitor-9', 'd[firma]': 'Dist C SRL', 'd[cui]': 'RO8', 'd[nume]': 'Dan', 'd[tel]': '07', 'd[disc]': '0',
                 'd[pay][]': ['termen'], 'd[termDays]': '30', 'd[limit]': str(round(t1 * 1.5, 2)), 'd[on]': '1'})
TC = login('distc@test.local', 'parola-distribuitor-9')
ctoks = [ch * 36 for ch in 'abcd']; cp = [f'FP-32{i:02d}' for i in range(4)]
cprs = [api('/proofs', {'projectId': cp[i], 'job': job(), 'design': design()}, tok=ctoks[i], dist=TC)[1]['proof'] for i in range(4)]
cres = [None] * 4
def goc(i): cres[i] = order(cp[i], cprs[i]['id'], ctoks[i], dist=TC, pay='termen', mail=f't{i}@test.local')
th = [threading.Thread(target=goc, args=(i,)) for i in range(4)]; [t.start() for t in th]; [t.join() for t in th]
cc = sorted(r[0] for r in cres)
check('patru comenzi simultane la termen, plafon pentru una: una acceptată, trei refuzate', cc == [200, 400, 400, 400] and all('plafonul' in r[1].get('error', '') for r in cres if r[0] != 200), str([(r[0], r[1].get('error', '')[:50]) for r in cres]))

# =================== E) clișee păstrate: repetarea nu promite refolosirea fără evidență ===================
c, r = api(f'/projects/{PA}/repeat', {}, tok='a' * 36, dist=TA)
check('repetarea creează un proiect nou în aceeași organizație', c == 200 and r['id'] != PA and not r['plates']['reuse'], json.dumps(r, ensure_ascii=False)[:160])
c, r2 = api(f'/projects/{r["id"]}', tok='b' * 36, dist=TB); check('proiectul repetat rămâne în organizația lui A', c == 404, c)

# =================== F) cererea de ofertă sub minim: nu e comandă, ajunge la birou, limitată ===================
MAILS.clear()
lj = dict(job(), qty=2000)
c, r = api('/leads', {'nume': 'Ana Pop', 'mail': 'ana@exemplu.ro', 'tel': '07', 'job': lj, 'projectId': 'FP-3300', 'name': 'Plic', 'label': '320 × 420', 'campaign': 'primavara'}, tok='9' * 36); time.sleep(0.4)
check('cererea sub minim se înregistrează (nu e comandă)', c == 200 and r.get('id'), r.get('error', ''))
check('…și ajunge doar la biroul configurat', [m['to'] for m in MAILS] == [['birou@test.local']] and 'Cerere de ofertă' in MAILS[0]['subj'], str(MAILS))
with db() as cx: no = cx.execute("SELECT COUNT(*) FROM eld_orders WHERE project_id = 'FP-3300'").fetchone()[0]
check('nu apare nicio comandă pentru cerere', no == 0, no)
c, r = api('/leads', {'nume': 'Ana Pop', 'mail': 'nu-e-email', 'job': lj}, tok='9' * 36); check('cerere cu e-mail greșit: refuzată', c == 400, c)
codes = [api('/leads', {'nume': 'Ana Pop', 'mail': 'ana@exemplu.ro', 'job': lj}, tok='9' * 36)[0] for _ in range(5)]
check('mai mult de 5 cereri pe oră din același browser: oprite', codes[-1] == 429 and codes.count(200) == 4, codes)

# =================== G) administrarea: paginile noi se deschid ===================
for t, txt in [('utilizatori', 'Ioana Vânzări'), ('clienti', 'Client Electric 1'), ('aprobari', PA), ('cereri', 'Cereri de ofertă')]:
    h = get('/admin/?t=' + t); check(f'administrare: {t}', txt in h and 'Fatal' not in h and 'Warning' not in h)
srv.terminate(); time.sleep(0.5)

# =================== H) migrarea unei baze vechi (ramura principală) pe o copie a datelor ===================
OLD = '/tmp/eld_t17_old'; shutil.rmtree(OLD, ignore_errors=True); os.makedirs(OLD)
tar = subprocess.run(['git', '-C', ROOT, 'archive', 'e1d47c8', 'server'], capture_output=True, check=True).stdout
tarfile.open(fileobj=io.BytesIO(tar)).extractall(OLD, filter='data')
OS = OLD + '/server'; OD = OLD + '/date'
open(OS + '/config.php', 'w').write("<?php return ['admin_password' => 'parola-veche-test', 'data_dir' => '%s', 'secret' => '%s', 'db' => '', 'db_user' => '', 'db_pass' => ''];" % (OD, 'b' * 64))
os.makedirs(OD, exist_ok=True)
srv = subprocess.Popen(['php', '-S', '127.0.0.1:8096', '-t', OS], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
def api_old(path, body=None, tok='f' * 36):
    rq = urllib.request.Request('http://127.0.0.1:8096/api/index.php?r=' + path, data=json.dumps(body).encode() if body is not None else None, headers={'Content-Type': 'application/json', 'X-Eld-Client': tok}, method='POST' if body is not None else 'GET')
    try: return 200, json.loads(urllib.request.urlopen(rq).read().decode())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read().decode() or '{}')
c, r = api_old('/projects/new', {}); OPID = r.get('id', '')
c, r = api_old('/projects', {'id': OPID, 'name': 'Proiect vechi', 'prod': 'plic', 'qty': 10000, 'design': design('vechi')})
check('baza veche: proiect salvat de versiunea de pe ramura principală', c == 200, r.get('error', ''))
c, r = api_old('/orders', {'projectId': OPID, 'name': 'Proiect vechi', 'client': CL, 'delivery': 'pallex', 'job': job(), 'design': design('vechi'), 'customInks': [], 'checkout': False, 'payMethod': 'op'})
ON = (r.get('order') or {}).get('n'); check('baza veche: ofertă înregistrată', c == 200 and ON, r.get('error', ''))
srv.terminate(); time.sleep(0.5)
NEW = '/tmp/eld_t17_mig'; shutil.rmtree(NEW, ignore_errors=True); shutil.copytree(SRC, NEW)
ND = glob.glob(NEW + '/data-*')[0]; shutil.rmtree(ND); shutil.copytree(OD, ND)
srv = subprocess.Popen(['php', '-S', '127.0.0.1:8096', '-t', NEW], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
c, r = api_old(f'/projects/{OPID}')
check('după actualizare: proiectul vechi se deschide cu același browser', c == 200 and r['project']['name'] == 'Proiect vechi' and r['project']['design']['f']['objects'][0]['text'] == 'vechi', c)
c, r = api_old(f'/orders/{ON}'); check('…și oferta veche e neatinsă', c == 200 and r['order']['n'] == ON, c)
cx = sqlite3.connect(ND + '/designer.sqlite'); sv = cx.execute("SELECT v FROM eld_kv WHERE k = 'schema_v'").fetchone()
cols = {r[1] for r in cx.execute('PRAGMA table_info(eld_projects)')}
check('migrările aplicate până la ultima', sv and int(sv[0]) == 6, sv)
check('coloanele noi există', {'rev', 'org_kind', 'org_id', 'client_id', 'owner_user'} <= cols, sorted(cols))
bk = glob.glob(ND + '/designer.sqlite.inainte-de-v1-*')
check('copie de siguranță făcută înainte de migrare', len(bk) == 1, bk)
if bk:
    shutil.copy(bk[0], '/tmp/eld_t17_copie.sqlite')   # citim o copie, ca să nu lăsăm fișiere -wal/-shm lângă copia de siguranță
    old = sqlite3.connect('/tmp/eld_t17_copie.sqlite'); oc = {r[1] for r in old.execute('PRAGMA table_info(eld_projects)')}; n = old.execute('SELECT COUNT(*) FROM eld_projects').fetchone()[0]
    check('copia de siguranță e baza dinainte (fără coloanele noi, cu proiectul)', 'rev' not in oc and n == 1, (sorted(oc), n))
api_old('/config'); bk2 = glob.glob(ND + '/designer.sqlite.inainte-de-v*')
check('a doua pornire nu mai migrează și nu mai copiază', len(bk2) == 1, bk2)
srv.terminate()
print(f'\n{sum(R)}/{len(R)} verificări trecute')
sys.exit(0 if all(R) else 1)
