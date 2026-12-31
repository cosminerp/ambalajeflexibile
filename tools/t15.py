# v3.0: serverul leagă semnătura de revizia exactă, refuză plata fără ea, verifică totalul văzut de client,
# rezervă creditul atomic la termen și trimite clișeele o singură dată, prin coadă, numai la un furnizor configurat.
# Totul local: copie separată a pachetului, bază de date nouă, server de e-mail simulat pe 127.0.0.1.
import os, sys, json, re, shutil, sqlite3, subprocess, threading, time, socket, glob
import urllib.request, urllib.parse, http.cookiejar
import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
SRC = ROOT + '/dist/designer-ambalaje'; D = '/tmp/eld_t15'; PORT = 8095; SMTP = 2526; B = f'http://127.0.0.1:{PORT}'
shutil.rmtree(D, ignore_errors=True); shutil.copytree(SRC, D)
for f in glob.glob(D + '/data-*/*'):
    (shutil.rmtree if os.path.isdir(f) else os.remove)(f)
PASS = open(ROOT + '/dist/parola-initiala.txt').read().strip()

# ---------- server de e-mail simulat: primește mesajele și le ține în memorie ----------
MAILS = []; SMTP_ON = {'v': True}
def smtp_server():
    srv = socket.socket(); srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); srv.bind(('127.0.0.1', SMTP)); srv.listen(5)
    while True:
        c, _ = srv.accept()
        threading.Thread(target=smtp_conn, args=(c,), daemon=True).start()
def smtp_conn(c):
    f = c.makefile('rwb')
    def w(s): f.write((s + '\r\n').encode()); f.flush()
    if not SMTP_ON['v']: w('554 indisponibil'); c.close(); return
    w('220 test'); rcpt = []; data = None
    while True:
        l = f.readline()
        if not l: break
        cmd = l.decode(errors='replace').strip()
        u = cmd.upper()
        if u.startswith('EHLO') or u.startswith('HELO'): w('250 ok')
        elif u.startswith('MAIL FROM'): w('250 ok')
        elif u.startswith('RCPT TO'): rcpt.append(cmd[8:].strip(' <>')); w('250 ok')
        elif u == 'DATA':
            w('354 go'); buf = []
            while True:
                x = f.readline().decode(errors='replace')
                if x in ('.\r\n', '.\n', ''): break
                buf.append(x)
            body = ''.join(buf); m = re.search(r'^Subject: =\?UTF-8\?B\?([A-Za-z0-9+/=]+)\?=', body, re.M)
            import base64; subj = base64.b64decode(m.group(1)).decode() if m else ''
            MAILS.append({'to': rcpt[:], 'subj': subj}); rcpt = []; w('250 primit')
        elif u == 'QUIT': w('221 pa'); break
        else: w('250 ok')
    c.close()
threading.Thread(target=smtp_server, daemon=True).start()

srv = subprocess.Popen(['php', '-S', f'127.0.0.1:{PORT}', '-t', D], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
cj = http.cookiejar.CookieJar(); op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
get = lambda p: op.open(B + p).read().decode()
post = lambda p, d: op.open(B + p, urllib.parse.urlencode(d, doseq=True).encode()).read().decode()
post('/admin/', {'p': PASS})
CSRF = re.search(r'name="csrf" value="([a-f0-9]+)"', get('/admin/?t=setari')).group(1)
def settings(**kw):
    base = {'csrf': CSRF, 'save_set': 1, 's[pay]': 'transfer', 's[smtpHost]': '127.0.0.1', 's[smtpPort]': str(SMTP), 's[smtpSecure]': 'none', 's[smtpUser]': '',
            's[mailFrom]': 'designer@test.local', 's[mailFromName]': 'Test', 's[officeMail]': 'birou@test.local', 's[platesMail]': 'furnizor@test.local',
            's[platesAuto]': 'plata', 's[payPublic][]': ['op'], 's[opDays]': '5'}
    base.update(kw); post('/admin/', base)
settings()

def api(path, body=None, tok='a' * 36, dist=''):
    hd = {'Content-Type': 'application/json', 'X-Eld-Client': tok}
    if dist: hd['X-Eld-Dist'] = dist
    rq = urllib.request.Request(B + '/api/index.php?r=' + path, data=json.dumps(body).encode() if body is not None else None, headers=hd, method='POST' if body is not None else 'GET')
    try: return 200, json.loads(urllib.request.urlopen(rq).read().decode())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read().decode() or '{}')

SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="50mm" viewBox="0 0 100 50"><rect x="5" y="5" width="90" height="40" fill="#000"/><text x="10" y="30" font-size="8">probă de separație pentru test, la scară 1:1</text></svg>'
def job(qty=10000):
    return {'prod': 'plic', 'size': 0, 'mat': 'coex', 'thick': 50, 'film': 'alb', 'qty': qty, 'sides': 1, 'var': '', 'btd': False,
            'plates': [{'side': 'f', 'ink': 'negru', 'w': 100, 'h': 50, 'raster': False}]}
def design(txt='A'):
    return {'S': {'name': 'x'}, 'f': {'objects': [{'type': 'i-text', 'text': txt, 'ink': 'negru', 'kind': 'text'}]}, 'b': {'objects': []}}
CL = {'tip': 'pj', 'firma': 'Firma Test SRL', 'cui': 'RO1', 'nume': 'Ion Test', 'tel': '0700000000', 'mail': 'client@test.local', 'jud': 'Vrancea', 'oras': 'Focșani', 'adr': 'Str. Test 1', 'gdpr': True, 'terms': True}
SIG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
def quote_total(j, delivery='pallex', tok='a' * 36, dist=''):
    c, q = api('/quote', j, tok, dist); c2, s = api('/ship', {'job': j, 'delivery': delivery, 'client': CL}, tok, dist)
    net = q['net']; vat = round((net + s['cost']) * 0.21 + 1e-9, 2); return round(net + s['cost'] + vat, 2)
def order(pid, proof, j, d, pay='op', tok='a' * 36, dist='', expect=None, delivery='pallex'):
    tot = quote_total(j, delivery, tok, dist) if expect is None else expect
    return api('/orders', {'projectId': pid, 'name': 'Test', 'client': CL, 'delivery': delivery, 'job': j, 'design': d, 'customInks': [], 'checkout': True,
               'consent': {'bat': True, 'terms': True}, 'payMethod': pay, 'bat': 'JVBERi0xLjQKJcOkw7zDtsOfCg==', 'proofId': proof, 'sig': SIG,
               'signer': {'nume': 'Ion Test', 'firma': 'Firma Test SRL'}, 'expect': {'total': tot},
               'files': {'plates': [{'side': 'f', 'ink': 'negru', 'name': 'Negru', 'hex': '#1d1d1b', 'svg': SVG}]}}, tok, dist)
ok = lambda c: '✓' if c else '✗ GREȘIT'
R = []
def check(name, cond, extra=''): R.append(cond); print(f'{ok(cond)} {name}' + (f'  ({extra})' if extra else ''))

# 1) comandă cu revizia semnată; a doua comandă cu aceeași probă e refuzată
c, p = api('/proofs', {'projectId': 'FP-2001', 'job': job(), 'design': design()}); P1 = p['proof']
c, o = order('FP-2001', P1['id'], job(), design()); check('comandă cu revizia semnată acceptată', c == 200 and o['order']['proof']['rev'] == P1['rev'], o.get('error', ''))
N1 = o['order']['n'] if c == 200 else 0
c, o2 = order('FP-2001', P1['id'], job(), design()); check('aceeași probă nu servește a doua comandă', c == 409, o2.get('error', ''))
# 2) două file: o probă mai nouă o înlocuiește pe cea veche
c, a = api('/proofs', {'projectId': 'FP-2002', 'job': job(), 'design': design('A')}); c, b = api('/proofs', {'projectId': 'FP-2002', 'job': job(), 'design': design('B')})
check('versiunea nouă are număr mai mare', b['proof']['ver'] == a['proof']['ver'] + 1)
c, o = order('FP-2002', a['proof']['id'], job(), design('A')); check('proba înlocuită (altă filă) e refuzată', c == 409 and 'mai nouă' in o.get('error', ''), o.get('error', ''))
# 3) cantitate schimbată după probă
c, a = api('/proofs', {'projectId': 'FP-2003', 'job': job(10000), 'design': design()})
c, o = order('FP-2003', a['proof']['id'], job(25000), design()); check('cantitate schimbată după probă: refuzat', c == 409 and 's-a schimbat' in o.get('error', ''), o.get('error', ''))
# 4) probă expirată
c, a = api('/proofs', {'projectId': 'FP-2004', 'job': job(), 'design': design()})
db = glob.glob(D + '/data-*/designer.sqlite')[0]; con = sqlite3.connect(db); con.execute('UPDATE eld_proofs SET expires = 1 WHERE id = ?', (a['proof']['id'],)); con.commit(); con.close()
c, o = order('FP-2004', a['proof']['id'], job(), design()); check('probă expirată: refuzat', c == 409 and 'expirat' in o.get('error', ''), o.get('error', ''))
# 5) probă din alt cont (alt token)
c, a = api('/proofs', {'projectId': 'FP-2005', 'job': job(), 'design': design()}, tok='b' * 36)
c, o = order('FP-2005', a['proof']['id'], job(), design()); check('probă din alt cont: refuzat', c == 409, o.get('error', ''))
# 6) totalul văzut de client diferă
c, a = api('/proofs', {'projectId': 'FP-2006', 'job': job(), 'design': design()})
c, o = order('FP-2006', a['proof']['id'], job(), design(), expect=1.0); check('total diferit de cel văzut: refuzat', c == 409 and 'actualizat' in o.get('error', ''), o.get('error', ''))
# 6b) clișeu raster sub 300 dpi: serverul îl refuză (imagine de 100 px pe 100 mm = 25 dpi)
import base64, struct, zlib
def png(w, h):
    raw = b''.join(b'\x00' + b'\x00' * w for _ in range(h)); ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 0, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw)) + ch(b'IEND', b'')
def raster_svg(px, mm):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="320mm" height="420mm" viewBox="0 0 320 420"><rect width="320" height="420" fill="#fff"/><image transform="matrix({mm/px} 0 0 {mm/px} 160 200)" x="{-px/2}" y="{-px/4}" width="{px}" height="{px/2}" preserveAspectRatio="none" href="data:image/png;base64,{base64.b64encode(png(px, px//2)).decode()}"/></svg>'
jr = job(); jr['plates'] = [{'side': 'f', 'ink': 'cyan', 'w': 100, 'h': 50, 'raster': True}]
dr = {'S': {}, 'f': {'objects': [{'type': 'image', 'kind': 'photo', 'inks': ['cyan']}]}, 'b': {'objects': []}}
for px, want in [(100, 400), (1182, 200)]:
    c, a = api('/proofs', {'projectId': f'FP-21{px % 97}', 'job': jr, 'design': dr})
    body = {'projectId': f'FP-21{px % 97}', 'name': 'Raster', 'client': CL, 'delivery': 'pallex', 'job': jr, 'design': dr, 'customInks': [], 'checkout': True, 'consent': {'bat': True, 'terms': True}, 'payMethod': 'op',
            'bat': 'JVBERi0xLjQKJcOkw7zDtsOfCg==', 'proofId': a['proof']['id'], 'sig': SIG, 'signer': {'nume': 'Ion Test'}, 'expect': {'total': quote_total(jr)},
            'files': {'plates': [{'side': 'f', 'ink': 'cyan', 'name': 'Cyan', 'hex': '#009fe3', 'svg': raster_svg(px, 100)}]}}
    c, o = api('/orders', body)
    check(f'clișeu raster {px} px pe 100 mm ({px*25.4/100:.0f} dpi): ' + ('refuzat' if want == 400 else 'acceptat'), c == want and (want == 200 or 'dpi' in o.get('error', '')), o.get('error', ''))
# 6c) plic monostrat: refuzat de server
jm = job(); jm['mat'] = 'ldpe'
c, q = api('/quote', jm); check('plic din LDPE monostrat: refuzat', c == 400 and 'coextrudat' in q.get('error', ''), q.get('error', ''))
# 7) ofertă fără probă (cerere de ofertă) nu se poate plăti
c, o = api("/orders", {"projectId": "FP-2007", 'name': 'Ofertă', 'client': CL, 'delivery': 'pallex', 'job': job(), 'design': design(), 'checkout': False, 'payMethod': 'op'}); print("   (ofertă:", c, o.get("error", ""), ")")
c, pz = api('/orders/' + str(o['order']['n']) + '/pay', {}); check('plata unei oferte fără bun de tipar semnat: refuzată', c == 409 and 'bunul de tipar' in pz.get('error', ''), pz.get('error', ''))
# 8) plata prin OP confirmată → o singură comandă de clișee, la furnizorul configurat
MAILS.clear()
post('/admin/', {'csrf': CSRF, 'act': 'paid', 'n': N1, 'ref': 'OP test'})
time.sleep(0.5)
con = sqlite3.connect(db); jobs = con.execute('SELECT status, attempts FROM eld_plate_jobs WHERE order_n = ?', (N1,)).fetchall(); con.close()
plates_mails = [m for m in MAILS if 'clișee' in m['subj'].lower()]
check('o singură sarcină de clișee, transmisă', jobs == [('transmisa', 1)], str(jobs))
check('mesajul a plecat la furnizorul configurat', len(plates_mails) == 1 and plates_mails[0]['to'] == ['furnizor@test.local'], str(plates_mails))
post('/admin/', {'csrf': CSRF, 'act': 'paid', 'n': N1, 'ref': 'OP test'})
c, oo = api('/orders/' + str(N1)); time.sleep(0.3)
plates_mails = [m for m in MAILS if 'clișee' in m['subj'].lower()]
check('confirmarea dublă nu trimite a doua oară', len(plates_mails) == 1, f'{len(plates_mails)} mesaje')
check('starea clișeelor în comandă: transmisă', (oo['order'].get('plates_state') or {}).get('s') == 'transmisa' and oo['order']['status'] == 'clisee', str(oo['order'].get('plates_state')))
# 9) fără adresa furnizorului: blocat, nu trimitem la adresa internă
settings(**{'s[platesMail]': ''})
c, a = api('/proofs', {'projectId': 'FP-2009', 'job': job(), 'design': design()}); c, o = order('FP-2009', a['proof']['id'], job(), design()); N9 = o['order']['n']
MAILS.clear(); post('/admin/', {'csrf': CSRF, 'act': 'paid', 'n': N9, 'ref': 'OP'}); time.sleep(0.3)
con = sqlite3.connect(db); st = con.execute('SELECT status FROM eld_plate_jobs WHERE order_n = ?', (N9,)).fetchone(); con.close()
check('fără furnizor configurat: blocat', st == ('blocata',), str(st))
check('nimic trimis la birou ca „furnizor”', not [m for m in MAILS if 'clișee flexo' in m['subj'].lower()], str([m['subj'] for m in MAILS]))
# 10) serverul de e-mail cade: întârziere cu reîncercare, plata rămâne confirmată
settings(); SMTP_ON['v'] = False
c, a = api('/proofs', {'projectId': 'FP-2010', 'job': job(), 'design': design()}); c, o = order('FP-2010', a['proof']['id'], job(), design()); N10 = o['order']['n']
post('/admin/', {'csrf': CSRF, 'act': 'paid', 'n': N10, 'ref': 'OP'}); time.sleep(0.3)
con = sqlite3.connect(db); st = con.execute('SELECT status, attempts, next_at FROM eld_plate_jobs WHERE order_n = ?', (N10,)).fetchone(); con.close()
c, oo = api('/orders/' + str(N10))
check('e-mail căzut: întârziere programată', st and st[0] == 'intarziere' and st[1] == 1 and st[2] > time.time() * 1000, str(st))
check('comanda rămâne plătită (nu cere altă plată)', oo['order']['status'] in ('verificare', 'clisee') and oo['order'].get('pay', {}).get('provider') == 'op', oo['order']['status'])
SMTP_ON['v'] = True
# 11) distribuitor la termen: două comenzi simultane pe ultimul credit → una singură trece
t1 = quote_total(job())
post('/admin/', {'csrf': CSRF, 'save_dist': 1, 'id': 0, 'email': 'dist@test.local', 'pass': 'parola-distribuitor-9', 'd[firma]': 'Dist Test SRL', 'd[cui]': 'RO9', 'd[nume]': 'Dan', 'd[tel]': '07', 'd[disc]': '0',
                  'd[pay][]': ['termen'], 'd[termDays]': '30', 'd[limit]': str(round(t1 * 1.5, 2)), 'd[on]': '1'})
c, lg = api('/dist/login', {'email': 'dist@test.local', 'pass': 'parola-distribuitor-9'}); DT = lg.get('token', '')
pr = [api('/proofs', {'projectId': f'FP-20{20+i}', 'job': job(), 'design': design()}, tok='c' * 36, dist=DT)[1]['proof'] for i in range(2)]
tt = quote_total(job(), tok='c' * 36, dist=DT)
res = [None, None]
def go(i): res[i] = order(f'FP-20{20+i}', pr[i]['id'], job(), design(), pay='termen', tok='c' * 36, dist=DT, expect=tt)
th = [threading.Thread(target=go, args=(i,)) for i in range(2)]; [t.start() for t in th]; [t.join() for t in th]
codes = sorted(r[0] for r in res)
check('două comenzi pe ultimul credit: una acceptată, una refuzată', codes == [200, 400], str([(r[0], r[1].get('error', '')[:70]) for r in res]))
srv.terminate()
print(f'\n{sum(R)}/{len(R)} verificări trecute')
sys.exit(0 if all(R) else 1)
