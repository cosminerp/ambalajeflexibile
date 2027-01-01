# v3.1: coșul pe server — comenzi grupate: o livrare pentru toată greutatea, pe prima comandă, mesajele o dată, plata o dată.
# Totul local: copie separată a pachetului, bază de date nouă, server PHP cu mai mulți lucrători (cereri cu adevărat simultane),
# server de e-mail simulat pe 127.0.0.1. Nimic nu pleacă în afară.
import os, sys, json, re, shutil, sqlite3, subprocess, threading, time, socket, glob, base64, tarfile, io
import urllib.request, urllib.parse, http.cookiejar
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ROOT + '/dist/designer-ambalaje'; D = '/tmp/eld_t25'; PORT = 8098; SMTP = 2528; B = f'http://127.0.0.1:{PORT}'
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


def order_g(pid, proof, tok, qty, grp, pay='op'):
    return api('/orders', {'projectId': pid, 'name': 'Coș ' + pid, 'client': CL, 'delivery': 'pallex', 'job': job(qty), 'design': design(pid), 'customInks': [], 'checkout': True,
               'consent': {'bat': True, 'terms': True}, 'payMethod': pay, 'bat': 'JVBERi0xLjQKJcOkw7zDtsOfCg==', 'proofId': proof, 'sig': SIG, 'group': grp,
               'signer': {'nume': 'Ion Test', 'firma': 'Firma Test SRL'}, 'files': {'plates': [{'side': 'f', 'ink': 'negru', 'name': 'Negru', 'hex': '#1d1d1b', 'svg': SVG}]}}, tok)
try:
    T = 'c' * 36
    c, r = api('/groups', {}, tok=T); G = r.get('group', {}).get('id', ''); check('grupul (coșul) se deschide pe server', c == 200 and G.startswith('G-'), (c, r))
    c, r = api('/groups/' + G, tok='d' * 36); check('alt browser nu vede grupul', c == 404, c)
    q = [10000, 30000]; pids = ['FP-5001', 'FP-5002']
    prs = [api('/proofs', {'projectId': pids[i], 'job': job(q[i]), 'design': design(pids[i])}, tok=T)[1]['proof'] for i in range(2)]
    m0 = len(MAILS)
    os_ = [order_g(pids[i], prs[i]['id'], T, q[i], G) for i in range(2)]
    check('două comenzi create în grup', all(c == 200 for c, _ in os_), [c for c, _ in os_])
    check('până la închidere nu pleacă e-mailuri', len(MAILS) == m0, len(MAILS) - m0)
    c, r = api('/groups/' + G + '/close', {}, tok='d' * 36); check('alt browser nu poate închide grupul', c == 404, c)
    c, sh = api('/ship', {'job': job(q[0]), 'delivery': 'pallex', 'client': CL, 'more': [job(q[1])]}, tok=T)
    c, r = api('/groups/' + G + '/close', {}, tok=T); g = r.get('group', {})
    check('grupul se închide', c == 200 and g.get('status') == 'inchis', (c, r.get('error')))
    ships = [o['ship'] for o in g.get('orders', [])]
    check('transportul o singură dată, pe prima comandă', len(ships) == 2 and ships[0] > 0 and ships[1] == 0, ships)
    check('transportul e cel pentru toată greutatea (ca la /ship cu tot coșul)', abs(ships[0] - sh['cost']) < 0.01, (ships[0], sh.get('cost')))
    check('totalul grupului e suma comenzilor', abs(g['total'] - sum(o['total'] for o in g['orders'])) < 0.01, g.get('total'))
    time.sleep(1.2)
    subj = [m['subj'] for m in MAILS[m0:]]
    check('la închidere: câte un e-mail clientului pentru fiecare comandă și unul singur la birou', sum(1 for m in MAILS[m0:] if 'client@test.local' in m['to']) == 2 and sum(1 for s in subj if 'Comandă grupată' in s) == 1, subj)
    c, r = order_g('FP-5003', api('/proofs', {'projectId': 'FP-5003', 'job': job(), 'design': design('x')}, tok=T)[1]['proof']['id'], T, 10000, G)
    check('după închidere nu se mai pot adăuga produse în grup', c != 200, (c, r.get('error')))
    c, r = api('/groups/' + G + '/pay', {}, tok=T)
    check('plata grupului prin OP: toate comenzile acceptate', c == 200 and r.get('status') == 'acceptata', (c, r))
    c, r = api('/groups/' + G, tok=T); st = [o['status'] for o in r['group']['orders']]
    check('starea comenzilor după plată', all(s == 'acceptata' for s in st), st)
    c, r = api('/orders/' + str(r['group']['orders'][1]['n']), tok=T)
    check('a doua comandă: livrarea e împreună cu prima', c == 200 and 'aceeași livrare' in r['order']['delivery']['label'], r.get('order', {}).get('delivery'))
finally:
    srv.terminate()
print(f'\n{sum(R)}/{len(R)} verificări trecute')
sys.exit(0 if all(R) else 1)
