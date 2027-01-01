<?php
/* ELECTRIC · Designer de ambalaje — cum vindem:
   - coduri de reducere (procent sau sumă fixă), cu valabilitate, număr maxim de folosiri, comandă minimă, produse,
     o singură folosire pe e-mail și, opțional, cine a recomandat codul și ce comision primește;
   - distribuitori: cont cu e-mail și parolă, reducere față de prețul public (sau adaos propriu), metodele de plată
     permise (card, ordin de plată cu proformă, ordin de plată la termen) și plafon de credit pentru plata la termen;
   - metodele de plată pentru clienții obișnuiți se aleg din Setări.
   Toate prețurile se calculează pe server; în pagină ajung doar prețurile finale. */
declare(strict_types=1);

function commerceSchema(PDO $pdo): void {
  $pdo->exec('CREATE TABLE IF NOT EXISTS eld_codes (code VARCHAR(40) PRIMARY KEY, data LONGTEXT, uses BIGINT, created BIGINT)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS eld_code_uses (order_n BIGINT PRIMARY KEY, code VARCHAR(40), email VARCHAR(200), net DOUBLE PRECISION, disc DOUBLE PRECISION, t BIGINT)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS eld_dists (id BIGINT PRIMARY KEY, email VARCHAR(200), pass VARCHAR(255), data LONGTEXT, created BIGINT, updated BIGINT)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS eld_sess (tok VARCHAR(64) PRIMARY KEY, dist BIGINT, exp BIGINT)');
  foreach(['CREATE UNIQUE INDEX eld_d_mail ON eld_dists (email)', 'CREATE INDEX eld_cu_code ON eld_code_uses (code)', 'ALTER TABLE eld_orders ADD COLUMN dist_id BIGINT', 'CREATE INDEX eld_o_dist ON eld_orders (dist_id)'] as $q){ try{ $pdo->exec($q); }catch(Throwable $e){} }
}

/* contextul cererii: distribuitorul autentificat (sau null pentru clienții obișnuiți) */
function ctx(?array $set = null): array { static $c = ['dist' => null]; if($set !== null) $c = array_replace($c, $set); return $c; }
function num($v): float { return (float)str_replace([' ', ','], ['', '.'], (string)$v); }

/* ---------------- metodele de plată ---------------- */
const PAY_N = ['card' => 'Card bancar', 'op' => 'Ordin de plată, pe baza facturii proforme', 'termen' => 'Ordin de plată la termen'];
function cardOn(): bool { return in_array(settings()['pay'], ['stripe', 'btpay'], true); }
function payMethodsFor(?array $d): array {
  $all = $d ? (array)($d['pay'] ?? []) : (array)(settings()['payPublic'] ?? ['card', 'op']);
  $out = [];
  foreach(['card', 'op', 'termen'] as $m){
    if(!in_array($m, $all, true)) continue;
    if($m === 'card' && !cardOn()) continue;
    if($m === 'termen' && !$d) continue;
    $out[] = $m;
  }
  if(!$out) $out = cardOn() && (!$d || in_array('card', (array)($d['pay'] ?? []), true)) ? ['card'] : ['op'];
  return $out;
}
/* datele firmei, pentru factura proformă și pentru pagina de plată prin OP (publice) */
function sellerInfo(): array {
  $s = settings();
  return ['nume' => $s['firmaNume'], 'cui' => $s['firmaCui'], 'regcom' => $s['firmaRegCom'], 'adresa' => $s['firmaAdresa'], 'banca' => $s['firmaBanca'], 'iban' => $s['firmaIban'], 'tel' => $s['firmaTel'], 'mail' => $s['firmaMail'], 'opDays' => (int)$s['opDays']];
}

/* ---------------- distribuitori ---------------- */
function distDefaults(): array { return ['firma' => '', 'cui' => '', 'nume' => '', 'tel' => '', 'adr' => '', 'disc' => 0.0, 'margin' => null, 'marginFix' => null, 'pay' => ['card', 'op'], 'termDays' => 30, 'limit' => 0.0, 'note' => '', 'on' => true]; }
function distRow(array $r): array { return ['id' => (int)$r['id'], 'email' => (string)$r['email'], 'hasPass' => (string)$r['pass'] !== '', 'created' => (int)$r['created']] + (json_decode((string)$r['data'], true) ?: []) + distDefaults(); }
function distGet(int $id): ?array { $s = db()->prepare('SELECT * FROM eld_dists WHERE id = ?'); $s->execute([$id]); $r = $s->fetch(); return $r ? distRow($r) : null; }
function distByMail(string $mail): ?array { $s = db()->prepare('SELECT * FROM eld_dists WHERE email = ?'); $s->execute([mb_strtolower(trim($mail))]); $r = $s->fetch(); return $r ? distRow($r) + ['_pass' => (string)$r['pass']] : null; }
function distList(): array { return array_map('distRow', db()->query('SELECT * FROM eld_dists ORDER BY id DESC')->fetchAll()); }
function distClean(array $in): array {
  $d = distDefaults();
  foreach(['firma' => 160, 'cui' => 30, 'nume' => 120, 'tel' => 40, 'adr' => 240, 'note' => 1000] as $k => $max) $d[$k] = str($in[$k] ?? '', $max);
  $d['disc'] = round(min(max(num($in['disc'] ?? 0), 0), 90), 2);
  foreach(['margin', 'marginFix'] as $k){ $v = trim((string)($in[$k] ?? '')); $d[$k] = $v === '' ? null : round(min(max(num($v), -50), 500), 2); }
  $d['pay'] = array_values(array_intersect(['card', 'op', 'termen'], (array)($in['pay'] ?? [])));
  $d['termDays'] = (int)min(max((int)($in['termDays'] ?? 30), 1), 180);
  $d['limit'] = round(max(num($in['limit'] ?? 0), 0), 2);
  $d['on'] = !empty($in['on']);
  return $d;
}
/* salvează distribuitorul; întoarce id-ul. Parola: null = neschimbată */
function distSave(int $id, string $email, array $data, ?string $pass): int {
  $email = mb_strtolower(trim($email));
  if(!okMail($email)) fail('E-mailul distribuitorului nu este valid.');
  $other = distByMail($email); if($other && $other['id'] !== $id) fail('Există deja un distribuitor cu acest e-mail.');
  if($pass !== null && mb_strlen($pass) < 8) fail('Parola distribuitorului trebuie să aibă cel puțin 8 caractere.');
  $j = json_encode($data, JSON_UNESCAPED_UNICODE); $d = db();
  if($id){
    $d->prepare('UPDATE eld_dists SET email = ?, data = ?, updated = ? WHERE id = ?')->execute([$email, $j, now(), $id]);
  } else {
    $id = nextSeq('seq_dist', 0);
    $d->prepare('INSERT INTO eld_dists (id, email, pass, data, created, updated) VALUES (?,?,?,?,?,?)')->execute([$id, $email, '', $j, now(), now()]);
  }
  if($pass !== null){ $d->prepare('UPDATE eld_dists SET pass = ? WHERE id = ?')->execute([password_hash($pass, PASSWORD_DEFAULT), $id]); $d->prepare('DELETE FROM eld_sess WHERE dist = ?')->execute([$id]); }
  if(empty($data['on'])) $d->prepare('DELETE FROM eld_sess WHERE dist = ?')->execute([$id]);
  return $id;
}
function distDelete(int $id): void { db()->prepare('DELETE FROM eld_dists WHERE id = ?')->execute([$id]); db()->prepare('DELETE FROM eld_sess WHERE dist = ?')->execute([$id]); }
function distLogin(string $email, string $pass): array {
  $k = 'dlogin_' . sha1(mb_strtolower(trim($email))); $f = json_decode((string)kv($k, ''), true) ?: ['n' => 0, 't' => 0];
  if($f['n'] >= 8 && $f['t'] > time() - 900) fail('Prea multe încercări greșite. Încearcă din nou peste 15 minute.', 429);
  $d = distByMail($email);
  if(!$d || $d['_pass'] === '' || !password_verify($pass, $d['_pass']) || empty($d['on'])){
    kvSet($k, json_encode(['n' => ($f['t'] > time() - 900 ? $f['n'] : 0) + 1, 't' => time()])); usleep(350000);
    fail($d && empty($d['on']) && $d['_pass'] !== '' && password_verify($pass, $d['_pass']) ? 'Contul de distribuitor este suspendat. Sună-ne la +40 237 22 10 82.' : 'E-mailul sau parola nu sunt corecte.', 401);
  }
  kvSet($k, null);
  $tok = bin2hex(random_bytes(24));
  db()->prepare('DELETE FROM eld_sess WHERE exp < ?')->execute([now()]);
  db()->prepare('INSERT INTO eld_sess (tok, dist, exp) VALUES (?,?,?)')->execute([$tok, $d['id'], now() + 30*86400000]);
  unset($d['_pass']);
  return ['token' => $tok, 'dist' => distPublic($d)];
}
function distFromToken(string $tok): ?array {
  if(!preg_match('/^[a-f0-9]{48}$/', $tok)) return null;
  $s = db()->prepare('SELECT dist, exp FROM eld_sess WHERE tok = ?'); $s->execute([$tok]); $r = $s->fetch();
  if(!$r || (int)$r['exp'] < now()) return null;
  $d = distGet((int)$r['dist']);
  return $d && !empty($d['on']) ? $d : null;
}
function distLogout(string $tok): void { if(preg_match('/^[a-f0-9]{48}$/', $tok)) db()->prepare('DELETE FROM eld_sess WHERE tok = ?')->execute([$tok]); }
/* suma comenzilor la termen încă neplătite (pentru plafon) */
function distOpen(int $id): float {
  $s = db()->prepare('SELECT data FROM eld_orders WHERE dist_id = ?'); $s->execute([$id]); $sum = 0.0;
  foreach($s->fetchAll() as $r){ $o = json_decode((string)$r['data'], true); if(($o['status'] ?? '') !== 'anulata' && ($o['payMethod'] ?? '') === 'termen' && empty($o['pay']['paidAt'])) $sum += (float)$o['price']['total']; }
  return round($sum, 2);
}
/* ce vede distribuitorul despre contul lui (fără adaosuri și note interne) */
function distPublic(array $d): array {
  return ['firma' => $d['firma'], 'nume' => $d['nume'], 'email' => $d['email'], 'cui' => $d['cui'], 'tel' => $d['tel'], 'adr' => $d['adr'], 'disc' => (float)$d['disc'], 'own' => $d['margin'] !== null || $d['marginFix'] !== null,
    'pay' => payMethodsFor($d), 'termDays' => (int)$d['termDays'], 'limit' => (float)$d['limit'], 'open' => distOpen((int)$d['id'])];
}

/* ---------------- coduri de reducere și de recomandare ---------------- */
function codeNorm(string $c): string { return strtoupper(substr(preg_replace('/[^A-Za-z0-9_-]/', '', $c), 0, 40)); }
function codeDefaults(): array { return ['type' => 'pct', 'value' => 10.0, 'from' => '', 'to' => '', 'maxUses' => 0, 'perEmail' => false, 'minNet' => 0.0, 'prods' => [], 'dist' => false, 'ref' => ['name' => '', 'mail' => '', 'tel' => '', 'pct' => 0.0], 'note' => '', 'on' => true]; }
function codeRow(array $r): array { $d = (json_decode((string)$r['data'], true) ?: []) + codeDefaults(); $d['ref'] = (array)$d['ref'] + codeDefaults()['ref']; return ['code' => (string)$r['code'], 'uses' => (int)$r['uses'], 'created' => (int)$r['created']] + $d; }
function codeGet(string $code): ?array { $s = db()->prepare('SELECT * FROM eld_codes WHERE code = ?'); $s->execute([codeNorm($code)]); $r = $s->fetch(); return $r ? codeRow($r) : null; }
function codeList(): array {
  $out = [];
  foreach(db()->query('SELECT * FROM eld_codes ORDER BY created DESC')->fetchAll() as $r){
    $c = codeRow($r); $s = db()->prepare('SELECT COUNT(*) n, COALESCE(SUM(net),0) net, COALESCE(SUM(disc),0) disc FROM eld_code_uses WHERE code = ?'); $s->execute([$c['code']]); $st = $s->fetch();
    $c['stats'] = ['n' => (int)$st['n'], 'net' => round((float)$st['net'], 2), 'disc' => round((float)$st['disc'], 2), 'comm' => round(((float)$st['net'] - (float)$st['disc'])*(float)$c['ref']['pct']/100, 2)];
    $out[] = $c;
  }
  return $out;
}
function codeClean(array $in): array {
  $c = codeDefaults();
  $c['type'] = ($in['type'] ?? '') === 'fix' ? 'fix' : 'pct';
  $c['value'] = round(max(num($in['value'] ?? 0), 0), 2);
  if($c['type'] === 'pct' && ($c['value'] <= 0 || $c['value'] > 90)) fail('Reducerea în procente trebuie să fie între 0,01% și 90%.');
  if($c['type'] === 'fix' && $c['value'] <= 0) fail('Reducerea fixă trebuie să fie mai mare decât 0 lei.');
  foreach(['from', 'to'] as $k){ $v = trim((string)($in[$k] ?? '')); $c[$k] = preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) ? $v : ''; }
  if($c['from'] && $c['to'] && $c['to'] < $c['from']) fail('Data de sfârșit este înaintea datei de început.');
  $c['maxUses'] = max(0, (int)($in['maxUses'] ?? 0)); $c['perEmail'] = !empty($in['perEmail']); $c['minNet'] = round(max(num($in['minNet'] ?? 0), 0), 2);
  $c['prods'] = array_values(array_intersect(array_keys(cfg()['products']), (array)($in['prods'] ?? [])));
  $c['dist'] = !empty($in['dist']); $c['on'] = !empty($in['on']); $c['note'] = str($in['note'] ?? '', 600);
  $r = (array)($in['ref'] ?? []);
  $c['ref'] = ['name' => str($r['name'] ?? '', 120), 'mail' => str($r['mail'] ?? '', 160), 'tel' => str($r['tel'] ?? '', 40), 'pct' => round(min(max(num($r['pct'] ?? 0), 0), 50), 2)];
  return $c;
}
function codeSave(string $code, array $data, string $old = ''): void {
  $code = codeNorm($code); if(strlen($code) < 3) fail('Codul trebuie să aibă cel puțin 3 caractere (litere, cifre, - sau _).');
  $d = db(); $old = codeNorm($old);
  if($old !== $code && codeGet($code)) fail('Există deja codul ' . $code . '.');
  $j = json_encode($data, JSON_UNESCAPED_UNICODE);
  if($old && $old !== $code && codeGet($old)){
    $d->prepare('UPDATE eld_codes SET code = ?, data = ? WHERE code = ?')->execute([$code, $j, $old]);
    $d->prepare('UPDATE eld_code_uses SET code = ? WHERE code = ?')->execute([$code, $old]);
  } elseif(codeGet($code)) $d->prepare('UPDATE eld_codes SET data = ? WHERE code = ?')->execute([$j, $code]);
  else $d->prepare('INSERT INTO eld_codes (code, data, uses, created) VALUES (?,?,0,?)')->execute([$code, $j, now()]);
}
function codeDelete(string $code): void { db()->prepare('DELETE FROM eld_codes WHERE code = ?')->execute([codeNorm($code)]); }
function codeLabel(array $c): string { return $c['type'] === 'fix' ? '−' . nf($c['value']) . ' lei' : '−' . rtrim(rtrim(number_format((float)$c['value'], 2, ',', ''), '0'), ',') . '%'; }
/* verifică un cod pentru o lucrare; $net = valoarea produselor fără TVA. Întoarce reducerea în lei sau motivul refuzului */
function codeEval(string $code, array $job, float $net, string $email = '', ?array $dist = null): array {
  $code = codeNorm($code);
  if($code === '') return ['ok' => false, 'code' => '', 'msg' => ''];
  $c = codeGet($code); $no = fn($m) => ['ok' => false, 'code' => $code, 'msg' => $m];
  if(!$c || empty($c['on'])) return $no('Codul „' . $code . '” nu există sau nu mai este activ.');
  $today = date('Y-m-d');
  if($c['from'] && $today < $c['from']) return $no('Codul se poate folosi de la ' . date('d.m.Y', (int)strtotime($c['from'])) . '.');
  if($c['to'] && $today > $c['to']) return $no('Codul a expirat pe ' . date('d.m.Y', (int)strtotime($c['to'])) . '.');
  if($c['maxUses'] > 0 && $c['uses'] >= $c['maxUses']) return $no('Codul a fost deja folosit de numărul maxim de ori.');
  if($c['prods'] && !in_array($job['prod'], $c['prods'], true)) return $no('Codul nu se aplică pentru ' . mb_strtolower((string)(cfg()['products'][$job['prod']]['n'] ?? 'acest produs')) . '.');
  if($dist && empty($c['dist'])) return $no('Codul nu se cumulează cu prețul de distribuitor.');
  if($c['minNet'] > 0 && $net + 0.001 < $c['minNet']) return $no('Codul se aplică la comenzi de cel puțin ' . nf($c['minNet']) . ' lei fără TVA.');
  if(!empty($c['perEmail']) && $email !== ''){ $s = db()->prepare('SELECT 1 FROM eld_code_uses WHERE code = ? AND email = ?'); $s->execute([$code, mb_strtolower($email)]); if($s->fetchColumn()) return $no('Ai folosit deja acest cod la o comandă anterioară.'); }
  $disc = $c['type'] === 'fix' ? min($net, (float)$c['value']) : round($net*(float)$c['value']/100, 2);
  return ['ok' => true, 'code' => $code, 'type' => $c['type'], 'value' => (float)$c['value'], 'disc' => round($disc, 2), 'label' => codeLabel($c), 'msg' => ''];
}
/* folosirea se numără când comanda devine fermă: la OP și la termen imediat, la card după plată */
function codeUse(array $o): void {
  $code = (string)($o['price']['code'] ?? ''); if($code === '') return;
  $d = db();
  // scrierea se face într-o tranzacție IMMEDIATE (zăvorul de scriere luat de la început), cu cursorul de citire închis:
  // altfel, sub comenzi simultane, SQLite poate refuza pe loc trecerea de la citire la scriere („database is locked”)
  for($try = 0; ; $try++){
    $own = false;
    try{
      if(!$d->inTransaction()){ try{ $d->exec('BEGIN IMMEDIATE'); $own = true; }catch(Throwable $e){ if(stripos($e->getMessage(), 'within a transaction') === false) throw $e; } }
      $s = $d->prepare('SELECT firm FROM eld_code_uses WHERE order_n = ?'); $s->execute([$o['n']]); $f = $s->fetchColumn(); $s->closeCursor();
      if($f !== false && (int)$f === 1){ if($own) $d->exec('COMMIT'); return; }                      // deja numărat
      if($f === false) $d->prepare('INSERT INTO eld_code_uses (order_n, code, email, net, disc, t, firm) VALUES (?,?,?,?,?,?,1)')->execute([$o['n'], $code, mb_strtolower((string)$o['client']['mail']), (float)$o['price']['net'], (float)($o['price']['codeDisc'] ?? 0), now()]);
      else $d->prepare('UPDATE eld_code_uses SET firm = 1 WHERE order_n = ?')->execute([$o['n']]);    // rezervarea devine folosire
      $d->prepare('UPDATE eld_codes SET uses = uses + 1 WHERE code = ?')->execute([$code]);
      if($own) $d->exec('COMMIT');
      return;
    }catch(Throwable $e){
      if($own){ try{ $d->exec('ROLLBACK'); }catch(Throwable $e2){} }
      if($try >= 5 || stripos($e->getMessage(), 'locked') === false) throw $e;
      usleep(120000*($try + 1));
    }
  }
}
/* comanda anulată sau expirată eliberează codul: rezervarea mereu; folosirea fermă doar dacă nu s-a încasat nimic
   (o proformă neplătită sau o comandă la termen anulată nu consumă un cod de unică folosință) */
function codeRelease(int $n, bool $unpaid = false): void {
  try{
    $d = db(); $s = $d->prepare('SELECT code, firm FROM eld_code_uses WHERE order_n = ?'); $s->execute([$n]); $r = $s->fetch();
    if(!$r) return;
    if((int)$r['firm'] === 0){ $d->prepare('DELETE FROM eld_code_uses WHERE order_n = ? AND firm = 0')->execute([$n]); return; }
    if(!$unpaid) return;
    $d->prepare('DELETE FROM eld_code_uses WHERE order_n = ?')->execute([$n]);
    $d->prepare('UPDATE eld_codes SET uses = CASE WHEN uses > 0 THEN uses - 1 ELSE 0 END WHERE code = ?')->execute([(string)$r['code']]);
  }catch(Throwable $e){ logLine('Cod eliberat ' . $n . ': ' . $e->getMessage()); }
}

/* ---------------- totalul comenzii: produse, cod, transport, TVA ---------------- */
function orderTotals(array $price, array $cd, float $ship): array {
  $C = cfg(); $codeDisc = !empty($cd['ok']) ? (float)$cd['disc'] : 0.0;
  $netAfter = round($price['net'] - $codeDisc, 2);
  $vat = round(($netAfter + $ship)*$C['vat']/100, 2);
  return ['unit' => $price['unit'], 'net' => $price['net'], 'code' => !empty($cd['ok']) ? $cd['code'] : '', 'codeLabel' => !empty($cd['ok']) ? $cd['label'] : '', 'codeDisc' => $codeDisc, 'netAfter' => $netAfter,
    'ship' => $ship, 'vatPct' => $C['vat'], 'vat' => $vat, 'disc' => (int)round($price['disc']*100), 'distDisc' => (float)($price['distDisc'] ?? 0), 'total' => round($netAfter + $ship + $vat, 2)];
}

/* ===================== COȘUL: COMENZI GRUPATE (v3.1) =====================
   Produsele din coș devin comenzi obișnuite (fiecare cu bunul ei de tipar, semnat o dată de client), create una după alta
   într-un grup al acestui browser. La închidere, transportul se calculează o singură dată, pe toată greutatea, și trece pe
   prima comandă; mesajele pleacă o dată, iar plata e una singură, pentru tot coșul. */
function grpLoad(string $id): ?array { if(!preg_match('/^G-\d{1,9}$/', $id)) return null; $v = kv('grp_' . $id); $g = $v ? json_decode((string)$v, true) : null; return is_array($g) ? $g : null; }
function grpSave(array $g): void { kvSet('grp_' . $g['id'], json_encode($g, JSON_UNESCAPED_UNICODE)); }
function grpCreate(string $tok): array { $g = ['id' => 'G-' . nextSeq('seq_group', 100), 'tok' => $tok, 'status' => 'deschis', 'orders' => [], 'created' => now()]; grpSave($g); return $g; }
function grpOrders(array $g): array { $out = []; foreach($g['orders'] as $n){ $o = loadOrder((int)$n); if($o && ($o['grp'] ?? '') === $g['id']) $out[] = $o; } return $out; }
function grpPublic(array $g): array {
  $os = grpOrders($g);
  return ['id' => $g['id'], 'status' => $g['status'], 'total' => (float)($g['total'] ?? array_sum(array_map(fn($o) => (float)$o['price']['total'], $os))), 'ship' => $g['ship'] ?? null, 'paid' => !empty($g['paid']),
    'orders' => array_map(fn($o) => ['n' => $o['n'], 'id' => $o['id'], 'offer' => $o['offer'], 'name' => $o['name'], 'status' => $o['status'], 'label' => $o['spec']['label'] ?? '', 'qty' => $o['spec']['qty'] ?? 0,
      'total' => (float)$o['price']['total'], 'net' => (float)$o['price']['net'], 'ship' => (float)$o['price']['ship'], 'payMethod' => $o['payMethod'] ?? '', 'thumb' => publicOrder($o)['thumb']], $os)];
}
function grpClose(string $gid, string $tok): array {
  $g = grpLoad($gid); if(!$g || !hash_equals((string)$g['tok'], $tok)) fail('Comanda nu a fost găsită.', 404);
  if($g['status'] !== 'deschis') return $g;
  $os = grpOrders($g); if(!$os || count($os) !== count($g['orders'])) fail('Coșul nu are toate comenzile. Reîncarcă pagina și încearcă din nou.');
  $first = $os[0]; $method = (string)($first['delivery']['method'] ?? 'pallex');
  $kg = 0.0; foreach($os as $o) $kg += (float)($o['delivery']['kg'] ?? 0);
  $sh = shipping($method, $kg, $first['client']);                         // o singură livrare, pentru toată greutatea
  $tot = 0.0;
  foreach($os as $i => $o){
    $ship = $i === 0 ? (float)$sh['cost'] : 0.0;
    $o['delivery'] = $i === 0 ? $sh + ['grp' => $gid] : ['method' => $method, 'cost' => 0.0, 'kg' => (float)($o['delivery']['kg'] ?? 0), 'label' => 'în aceeași livrare cu ' . $first['id'], 'grp' => $gid];
    $p = $o['price']; $p['ship'] = $ship; $p['vat'] = round(($p['netAfter'] + $ship)*$p['vatPct']/100, 2); $p['total'] = round($p['netAfter'] + $ship + $p['vat'], 2); $o['price'] = $p;
    $o['events'][] = ['t' => now(), 's' => 'grup', 'm' => 'comandă grupată ' . $gid . ' (' . count($os) . ' produse, o livrare)'];
    saveOrder($o); $os[$i] = $o; $tot += $p['total'];
  }
  $g['status'] = 'inchis'; $g['total'] = round($tot, 2); $g['ship'] = $sh; $g['closed'] = now(); grpSave($g);
  $pm = (string)($first['payMethod'] ?? 'card'); $cl = $first['client'];
  if($pm !== 'card') foreach($os as $o){ codeUse($o); mailClient($o, $pm === 'op' ? 'acceptata' : 'termen'); }
  notifyOffice('Comandă grupată ' . $gid . ' · ' . count($os) . ' produse · ' . nf($g['total']) . ' lei · ' . ($cl['firma'] ?: $cl['nume']) . ($pm === 'card' ? ' · în curs de plată cu cardul' : ''),
    '<p>O singură livrare (' . h($sh['label']) . ', ' . nf((float)$sh['cost']) . ' lei), pe comanda ' . h($first['id']) . '.</p>' . implode('<hr>', array_map('officeSummary', $os)));
  if($pm === 'termen' && settings()['platesAuto'] === 'plata') foreach($os as $o){ plateEnqueue($o, 'semnare autorizată, plată la termen, comandă grupată ' . $gid); try{ plateRun((int)$o['n']); }catch(Throwable $e){ logLine('Clișee ' . $o['n'] . ': ' . $e->getMessage()); } }
  return $g;
}
function grpPay(string $gid, string $tok): array {
  $g = grpLoad($gid); if(!$g || !hash_equals((string)$g['tok'], $tok)) fail('Comanda nu a fost găsită.', 404);
  if($g['status'] === 'deschis') $g = grpClose($gid, $tok);
  $open = array_values(array_filter(grpOrders($g), fn($o) => in_array($o['status'], ['oferta', 'acceptata', 'expirata'], true)));
  if(!$open) return ['status' => 'platita'];
  foreach($open as $o){
    if($o['status'] === 'expirata') fail('Oferta a expirat. Cere o ofertă nouă din proiect; prețul se recalculează pe loc.');
    proofOkForPay($o);
    if(!empty($o['job'])){ $D0 = !empty($o['dist']['id']) ? distGet((int)$o['dist']['id']) : null; $prev = ctx(); ctx(['dist' => $D0]);
      try{ $fresh = calcJob($o['job']); } finally { ctx($prev); }
      if(abs((float)$fresh['net'] - (float)$o['price']['net']) > 0.005) fail('Tariful s-a schimbat de la ofertă pentru ' . $o['id'] . '. Refă comanda; prețul se recalculează pe loc.'); }
  }
  $p = settings()['pay']; $pm = (string)($open[0]['payMethod'] ?? (cardOn() ? 'card' : 'op'));
  if($pm === 'card' && $p === 'stripe') return ['redirect' => stripeCheckoutGroup($g, $open)];
  if($pm === 'card' && $p === 'btpay') return ['redirect' => btRegisterGroup($g, $open)];
  foreach($open as $o) if($o['status'] !== 'acceptata'){ setStatus($o, 'acceptata', 'comandă grupată ' . $gid); saveOrder($o); mailClient($o, 'acceptata'); }
  return ['status' => 'acceptata'];
}
/* plata comună: suma încasată trebuie să fie totalul comenzilor din grup; fiecare comandă se marchează plătită cu totalul ei */
function grpPaid(string $gid, string $provider, string $ref, float $amount): bool {
  $g = grpLoad($gid); if(!$g) return false;
  $os = grpOrders($g); $sum = round(array_sum(array_map(fn($o) => (float)$o['price']['total'], $os)), 2);
  if(!$os || abs($amount - $sum) > 0.01){ logLine("Plată $provider cu sumă diferită pentru grupul $gid: $amount ≠ $sum"); notifyOffice("Plată cu sumă diferită · comanda grupată $gid", '<p>Plata ' . h($provider) . ' (' . h($ref) . '): ' . nf($amount) . ' lei, totalul grupului este ' . nf($sum) . ' lei. Verifică manual.</p>'); return false; }
  foreach($os as $o) markPaid((int)$o['n'], $provider, $ref, (float)$o['price']['total']);
  $g['paid'] = ['provider' => $provider, 'ref' => $ref, 'amount' => $amount, 'at' => now()]; grpSave($g);
  return true;
}
function stripeCheckoutGroup(array $g, array $os): string {
  $s = settings(); if(!$s['stripeSecret']) fail('Plata cu cardul nu este configurată încă.');
  $items = array_map(fn($o) => ['quantity' => 1, 'price_data' => ['currency' => 'ron', 'unit_amount' => (int)round($o['price']['total']*100), 'product_data' => ['name' => "{$o['name']} · {$o['offer']}", 'description' => ($o['spec']['label'] ?? '') . ', ' . ni($o['spec']['qty'] ?? 0) . ' buc., TVA și transport incluse']]], $os);
  $q = ['mode' => 'payment', 'locale' => 'ro', 'client_reference_id' => $g['id'], 'customer_email' => $os[0]['client']['mail'], 'metadata' => ['group' => $g['id']],
    'payment_intent_data' => ['metadata' => ['group' => $g['id']], 'description' => "Comanda grupată {$g['id']} Electric SRL"], 'line_items' => $items,
    'success_url' => apiUrl('/pay/stripe') . '&g=' . $g['id'] . '&sid={CHECKOUT_SESSION_ID}', 'cancel_url' => siteUrl() . '?plata=anulata#grup-' . $g['id']];
  [$c, $r] = http('POST', 'https://api.stripe.com/v1/checkout/sessions', http_build_query($q), [], $s['stripeSecret'] . ':');
  $j = json_decode($r, true);
  if($c >= 300 || empty($j['url'])){ logLine('Stripe (grup): ' . $r); fail('Nu am putut deschide pagina de plată. Încearcă din nou peste câteva minute.'); }
  return $j['url'];
}
function btRegisterGroup(array $g, array $os): string {
  $s = settings(); if(!$s['btUser'] || !$s['btPass']) fail('Plata cu cardul nu este configurată încă.');
  $c = $os[0]['client']; $amount = (int)round(array_sum(array_map(fn($o) => (float)$o['price']['total'], $os))*100);
  $q = ['userName' => $s['btUser'], 'password' => $s['btPass'], 'orderNumber' => 'GR-' . substr($g['id'], 2) . '-' . substr((string)time(), -6), 'amount' => $amount, 'currency' => '946',
    'returnUrl' => apiUrl('/pay/bt') . '&g=' . $g['id'], 'description' => "Comanda grupată {$g['id']} Electric SRL", 'language' => 'ro', 'email' => $c['mail']];
  [$code, $r] = http('POST', btBase() . 'register.do', http_build_query($q), ['Content-Type: application/x-www-form-urlencoded']);
  $j = json_decode($r, true);
  if(empty($j['formUrl'])){ logLine('BT iPay (grup): ' . $r); fail('Nu am putut deschide pagina de plată a băncii. Încearcă din nou peste câteva minute.'); }
  return $j['formUrl'];
}
