<?php
/* ELECTRIC · Designer de ambalaje — administrare: comenzi, produse, prețuri și formule, coduri de reducere,
   distribuitori, chenarul Bags to Door, setări. Tot ce se schimbă aici se aplică imediat pe site. */
declare(strict_types=1);
require dirname(__DIR__) . '/api/lib.php';

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
session_name('eldadm');
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => $https, 'path' => dirname($_SERVER['SCRIPT_NAME']) . '/']);
session_start();
header('X-Frame-Options: DENY'); header('Cache-Control: no-store');

$ip = $_SERVER['REMOTE_ADDR'] ?? '';
function csrf(): string { if(empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(16)); return $_SESSION['csrf']; }
function postOk(): bool { return ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && hash_equals(csrf(), (string)($_POST['csrf'] ?? '')); }
function go(string $q = '', string $msg = ''): never { if($msg) $_SESSION['flash'] = $msg; header('Location: ./' . ($q ? '?' . $q : ''), true, 303); exit; }
function pwOk(string $p): bool {
  $hash = (string)(settings()['adminHash'] ?? '');
  if($hash) return password_verify($p, $hash);
  $init = (string)conf()['admin_password'];
  return $init !== '' && hash_equals($init, $p);
}
function tok(): string { return '<input type="hidden" name="csrf" value="' . csrf() . '">'; }

/* ---------- autentificare ---------- */
if(isset($_GET['iesire'])){ $_SESSION = []; session_destroy(); go(); }
if(empty($_SESSION['ok'])){
  $err = '';
  if(($_SERVER['REQUEST_METHOD'] ?? '') === 'POST'){
    $k = 'login_' . md5($ip); $f = json_decode((string)kv($k, ''), true) ?: ['n' => 0, 't' => 0];
    if($f['n'] >= 8 && $f['t'] > time() - 600) $err = 'Prea multe încercări. Așteaptă 10 minute.';
    elseif(pwOk((string)($_POST['p'] ?? ''))){ session_regenerate_id(true); $_SESSION['ok'] = 1; kvSet($k, null); go(); }
    else { kvSet($k, json_encode(['n' => ($f['t'] > time() - 600 ? $f['n'] : 0) + 1, 't' => time()])); $err = 'Parolă greșită.'; usleep(400000); }
  }
  page('Autentificare', '<form method="post" class="card login"><h2>Administrare designer</h2><p class="mut">Electric SRL: comenzi, produse, prețuri, coduri, distribuitori</p>' . ($err ? '<p class="err">' . h($err) . '</p>' : '') . '<label>Parola<input type="password" name="p" autofocus required></label><button class="b r">Intră</button></form>', false);
}
$tab = $_GET['t'] ?? 'comenzi';
$flash = $_SESSION['flash'] ?? ''; unset($_SESSION['flash']);

/* ---------- descărcări ---------- */
if(isset($_GET['f'], $_GET['n'])){
  $n = (int)$_GET['n']; $f = basename((string)$_GET['f']); $p = orderDir($n) . '/' . $f;
  if(!is_file($p)) { http_response_code(404); exit('Lipsește.'); }
  $ct = ['svg' => 'image/svg+xml', 'png' => 'image/png', 'pdf' => 'application/pdf', 'zip' => 'application/zip', 'txt' => 'text/plain; charset=utf-8', 'json' => 'application/json'][pathinfo($f, PATHINFO_EXTENSION)] ?? 'application/octet-stream';
  header('Content-Type: ' . $ct); header('Content-Disposition: ' . (isset($_GET['dl']) ? 'attachment' : 'inline') . '; filename="' . $f . '"'); header("Content-Security-Policy: default-src 'none'; img-src data:; style-src 'unsafe-inline'"); readfile($p); exit;
}

/* ---------- factura proformă, de tipărit ---------- */
if(isset($_GET['proforma'])){
  $o = loadOrder((int)$_GET['proforma']); if(!$o) go('', 'Comanda nu există.');
  echo proformaHtml($o); exit;
}
function proformaHtml(array $o): string {
  $F = sellerInfo(); $c = $o['client']; $p = $o['price']; $C = cfg(); $P = $C['products'][$o['spec']['prod']] ?? ['n' => ''];
  $due = ($o['payMethod'] ?? '') === 'termen' && !empty($o['pay']['due']) ? 'Scadență: ' . date('d.m.Y', (int)($o['pay']['due']/1000)) : 'Valabilă ' . (int)$F['opDays'] . ' zile lucrătoare de la emitere';
  $u = unitW($o) === 'kg' ? 'kg' : 'buc';
  $line = fn($a, $q, $um, $pu, $v) => '<tr><td>' . h($a) . '</td><td class="r">' . $q . '</td><td>' . h($um) . '</td><td class="r">' . $pu . '</td><td class="r">' . $v . '</td></tr>';
  $rows = $line($P['n'] . ' personalizat, ' . $o['spec']['label'] . ', ' . ($C['mats'][$o['spec']['mat']]['n'] ?? $o['spec']['mat']) . ' ' . $o['spec']['thick'] . ' µm (proiect ' . $o['id'] . ')', ni($o['spec']['qty']), $u, nf($p['unit'], 4), nf($p['net']));
  if(!empty($p['code'])) $rows .= $line('Reducere cod ' . $p['code'] . ' (' . $p['codeLabel'] . ')', '1', 'buc', '−' . nf($p['codeDisc']), '−' . nf($p['codeDisc']));
  if((float)$p['ship'] > 0) $rows .= $line('Transport: ' . $o['delivery']['label'], '1', 'buc', nf($p['ship']), nf($p['ship']));
  $vat = (float)($p['vat'] ?? round(((float)($p['netAfter'] ?? $p['net']) + (float)$p['ship'])*(float)$p['vatPct']/100, 2));
  $base = round((float)($p['netAfter'] ?? $p['net']) + (float)$p['ship'], 2);
  return '<!doctype html><html lang="ro"><head><meta charset="utf-8"><title>Factura proformă PF-' . (int)$o['n'] . '</title><style>body{font:13px/1.45 Arial,Helvetica,sans-serif;color:#22262e;max-width:820px;margin:24px auto;padding:0 18px}h1{font-size:22px;margin:0}.top{display:flex;justify-content:space-between;gap:20px;border-bottom:3px solid #e3262b;padding-bottom:10px;margin-bottom:14px}.g{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:14px}.g h3{font-size:12px;color:#5b6270;margin:0 0 4px;font-weight:700}table{width:100%;border-collapse:collapse;margin:8px 0}th{text-align:left;font-size:12px;color:#5b6270;border-bottom:1px solid #dadde2;padding:6px 4px}td{padding:6px 4px;border-bottom:1px solid #eef0f2;vertical-align:top}.r{text-align:right;white-space:nowrap}.tot td{border:0;padding:3px 4px}.tot .big{font-size:17px;font-weight:700}.pay{background:#f4f5f7;border-radius:8px;padding:10px 12px;margin-top:12px}button{margin-top:16px;font:inherit;padding:8px 16px;border-radius:999px;border:1px solid #c9ccd2;background:#fff;cursor:pointer}@media print{button{display:none}body{margin:0}}</style></head><body>'
    . '<div class="top"><div><h1>Factură proformă PF-' . (int)$o['n'] . '</h1><div>Data: ' . date('d.m.Y', (int)($o['created']/1000)) . ' · ' . h($due) . '</div></div><div style="text-align:right"><b>' . h($F['nume']) . '</b><br>CUI ' . h($F['cui']) . ' · Reg. Com. ' . h($F['regcom']) . '<br>' . h($F['adresa']) . '<br>' . h($F['tel']) . ' · ' . h($F['mail']) . '</div></div>'
    . '<div class="g"><div><h3>Cumpărător</h3><b>' . h($c['firma'] ?: $c['nume']) . '</b>' . ($c['cui'] ? '<br>CUI ' . h($c['cui']) : '') . '<br>' . h(trim(($c['adr'] ?? '') . ', ' . ($c['oras'] ?? '') . ', ' . ($c['jud'] ?? ''), ', ')) . '<br>' . h($c['nume'] . ' · ' . $c['tel'] . ' · ' . $c['mail']) . '</div><div><h3>Comanda</h3>' . h($o['id']) . ', ' . h($o['name']) . '<br>Livrare: ' . h($o['delivery']['label']) . (isset($o['dist']['firma']) ? '<br>Distribuitor: ' . h($o['dist']['firma']) : '') . '</div></div>'
    . '<table><tr><th>Denumire</th><th class="r">Cant.</th><th>UM</th><th class="r">Preț unitar (lei, fără TVA)</th><th class="r">Valoare (lei)</th></tr>' . $rows . '</table>'
    . '<table class="tot"><tr><td class="r">Total fără TVA</td><td class="r" style="width:140px">' . nf($base) . ' lei</td></tr><tr><td class="r">TVA ' . nf((float)$p['vatPct'], 0) . '%</td><td class="r">' . nf($vat) . ' lei</td></tr><tr><td class="r big">Total de plată</td><td class="r big">' . nf((float)$p['total']) . ' lei</td></tr></table>'
    . '<div class="pay">Plata prin ordin de plată către <b>' . h($F['nume']) . '</b>' . ($F['iban'] ? ', IBAN <b>' . h($F['iban']) . '</b>' . ($F['banca'] ? ', ' . h($F['banca']) : '') : ', IBAN-ul se completează în Setări') . '. Mențiune la plată: <b>PF-' . (int)$o['n'] . '</b>.</div>'
    . '<button onclick="print()">Tipărește sau salvează PDF</button></body></html>';
}

/* reîncercările programate ale cozii de clișee rulează la fiecare deschidere a administrării */
if(!empty($_SESSION['adm']) || !empty($_SESSION['ok'])){ try{ plateRun(); }catch(Throwable $e){ logLine('Coada de clișee: ' . $e->getMessage()); } }
/* ---------- acțiuni pe comenzi ---------- */
if(isset($_POST['act']) && postOk()){
  $n = (int)($_POST['n'] ?? 0); $o = $n ? loadOrder($n) : null; $a = $_POST['act'];
  try{
    if($a === 'status' && $o){
      $st = (string)$_POST['st']; $ok = ['oferta', 'acceptata', 'platita', 'verificare', 'clisee', 'productie', 'expediata', 'livrata', 'anulata'];
      if(!in_array($st, $ok, true)) go("n=$n", 'Stare necunoscută.');
      $msg = 'Starea a fost schimbată.';
      if($st === 'expediata' && $o['delivery']['method'] === 'fan' && empty($o['awb']) && fanOn() && settings()['fanAuto']){ $o['awb'] = fanAwb($o); $msg .= ' AWB generat: ' . $o['awb'] . '.'; }
      setStatus($o, $st, str($_POST['m'] ?? '', 300)); saveOrder($o);
      if($st === 'expediata'){ mailClient(loadOrder($n), 'expediata'); $msg .= ' Clientul a fost anunțat pe e-mail.'; }
      go("n=$n", $msg);
    }
    if($a === 'paid' && $o){ $ok = markPaid($n, 'op', str($_POST['ref'] ?? 'OP', 80), (float)$o['price']['total']); if($ok) codeUse(loadOrder($n)); go("n=$n", $ok ? 'Comanda e marcată plătită; clientul a primit confirmarea, iar pașii următori au pornit automat.' : 'Nu am putut marca plata.'); }
    if($a === 'termpaid' && $o){ $o['pay'] = (array)($o['pay'] ?? []) + ['provider' => 'termen']; $o['pay']['paidAt'] = now(); $o['pay']['ref'] = str($_POST['ref'] ?? 'OP', 80); $o['events'][] = ['t' => now(), 's' => 'incasata', 'm' => 'plata la termen încasată: ' . $o['pay']['ref']]; saveOrder($o); go("n=$n", 'Plata la termen a fost înregistrată; plafonul distribuitorului s-a eliberat.'); }
    if($a === 'plates' && $o){ go("n=$n", plateRetry($n)); }
    if($a === 'platesok' && $o){ go("n=$n", plateConfirm($n, str($_POST['who'] ?? 'administrare', 80))); }
    if($a === 'platesKept' && $o){ $on = !empty($_POST['on']); $o['platesKept'] = $on ? ['t' => now(), 'by' => str($_POST['who'] ?? 'administrare', 80)] : null; $o['events'][] = ['t' => now(), 's' => 'clisee', 'm' => $on ? 'clișeele sunt păstrate la furnizor (confirmat)' : 'clișeele nu mai sunt marcate ca păstrate']; saveOrder($o); go("n=$n", $on ? 'Am notat că clișeele sunt păstrate la furnizor. La o repetare, clientul vede această evidență.' : 'Clișeele nu mai sunt marcate ca păstrate.'); }
    if($a === 'awb' && $o){ $o['awb'] = fanAwb($o); $o['events'][] = ['t' => now(), 's' => 'awb', 'm' => $o['awb']]; saveOrder($o); go("n=$n", 'AWB generat: ' . $o['awb']); }
    if($a === 'label' && $o && !empty($o['awb'])){ $pdf = fanLabel($o['awb']); if(!$pdf) go("n=$n", 'FAN nu a trimis eticheta.'); file_put_contents(orderDir($n) . '/awb-' . $o['awb'] . '.pdf', $pdf); go("n=$n", 'Eticheta AWB a fost salvată în fișierele comenzii.'); }
    if($a === 'pickup' && $o && !empty($o['awb'])){ $d = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$_POST['d']) ? $_POST['d'] : date('Y-m-d'); fanPickup($o, $d); $o['events'][] = ['t' => now(), 's' => 'curier', 'm' => "ridicare $d"]; saveOrder($o); go("n=$n", "Curierul FAN a fost comandat pentru $d."); }
    if($a === 'resend' && $o){ mailClient($o, ($o['payMethod'] ?? '') === 'op' ? 'acceptata' : 'oferta'); go("n=$n", 'E-mailul a fost retrimis clientului.'); }
    if($a === 'note' && $o){ $o['notes'] = str($_POST['note'] ?? '', 3000); saveOrder($o); go("n=$n", 'Nota a fost salvată.'); }
  }catch(Throwable $e){ logLine('Admin ' . $a . ': ' . $e->getMessage()); go("n=$n", 'Eroare: ' . $e->getMessage()); }
}

/* ---------- produse și prețuri: aceeași configurație, salvată din două pagini ---------- */
function saveCfgPost(): void {
  $C = cfg(); $o = json_decode((string)kv('cfg', ''), true) ?: [];
  foreach(['vat','btdPct','offerDays','colorFilm','scrap','printInk','halftone','margin','marginFix','prepress','setupInk','newInk','plateCm2','plateMin','plateMargin','plateT','mylar','repeat','stations','lpi','minDot','maxDot','tapeM','thickStep','customFilmFix','minDpi','minLine','minTextH','printKg'] as $k) if(isset($_POST['c'][$k])) $C[$k] = num($_POST['c'][$k]);
  // toleranțele de fișier: nu sub pragurile sigure pentru tipar flexo (300 dpi, 0,1 mm, 1 mm)
  if(isset($C['minDpi'])) $C['minDpi'] = max(300, (int)$C['minDpi']); if(isset($C['minLine'])) $C['minLine'] = max(0.1, round((float)$C['minLine'], 2)); if(isset($C['minTextH'])) $C['minTextH'] = max(1.0, round((float)$C['minTextH'], 1));
  if(isset($_POST['c']['lead'])) $C['lead'] = str($_POST['c']['lead'], 120);
  foreach(['fanBase','fanKg','fanMaxKg','pallex','palletKg'] as $k) if(isset($_POST['ship'][$k])) $C['ship'][$k] = num($_POST['ship'][$k]);
  foreach(['printInk','setupInk','fix','per1000'] as $k) if(isset($_POST['verso'][$k])) $C['verso'][$k] = num($_POST['verso'][$k]);
  // politica de prețuri: reducerea generală (campanie) și toleranța de cantitate (±%, reducerea pentru cantitatea livrată în plus)
  if(isset($_POST['promo'])){ $Pm = (array)$_POST['promo']; $C['promo'] = ['pct' => max(0, min(90, num($Pm['pct'] ?? 0))), 'label' => str($Pm['label'] ?? '', 60)]; }
  if(isset($_POST['tol'])){ $Tl = (array)$_POST['tol']; $C['tol'] = ['pct' => max(0, min(30, num($Tl['pct'] ?? 8))), 'disc' => max(0, min(90, num($Tl['disc'] ?? 0)))]; }
  // tipar continuu (în linie): activ, culori maxime, lei / 1.000 buc., cost fix pe comandă
  if(isset($_POST['inline'])){ $I = (array)$_POST['inline']; $C['inline'] = ['on' => !empty($I['on']) ? 1 : 0, 'maxInks' => max(1, min(2, (int)($I['maxInks'] ?? 1))), 'per1000' => num($I['per1000'] ?? 0), 'setup' => num($I['setup'] ?? 0)]; }
  foreach(($_POST['mat'] ?? []) as $id => $m) if(isset($C['mats'][$id])){ if(isset($m['n'])) $C['mats'][$id]['n'] = str($m['n'], 80) ?: $C['mats'][$id]['n']; foreach(['kg','dens'] as $f) if(isset($m[$f])) $C['mats'][$id][$f] = num($m[$f]); if(isset($m['rec'])) $C['mats'][$id]['rec'] = (int)$m['rec']; }
  foreach(($_POST['prod'] ?? []) as $id => $p) if(isset($C['products'][$id])){
    $P = &$C['products'][$id];
    foreach(['conv','moq','step','maxInks','die'] as $k) if(isset($p[$k])) $P[$k] = num($p[$k]);
    foreach(['moq','step','maxInks'] as $k) $P[$k] = (int)max(1, $P[$k]);
    if(isset($p['onf'])) $P['on'] = !empty($p['on']) ? 1 : 0;
    if(isset($p['tMin'])){ $P['tMin'] = (int)max(5, num($p['tMin'])); $P['tMax'] = (int)max($P['tMin'], num($p['tMax'] ?? $P['tMax'])); }
    // folia subțire: grosimea standard (µm) și suplimentul (lei/kg la fiecare 5 µm sub standard); 0 = fără supliment
    if(isset($p['thin'])){ $T = (array)$p['thin']; $P['thin'] = ['ref' => (int)max(0, min(300, num($T['ref'] ?? 0))), 'kg' => round(max(0, min(100, num($T['kg'] ?? 0))), 3)]; }
    if(isset($p['thickList'])){ $tl = array_values(array_unique(array_filter(array_map('intval', preg_split('/[\s,;]+/', (string)$p['thickList'])), fn($t) => $t >= 5 && $t <= 300))); sort($tl); if($tl){ $P['thickList'] = $tl; $P['tMin'] = $tl[0]; $P['tMax'] = end($tl); } }
    if(isset($p['vars']) && !empty($P['vars'])) foreach($P['vars'] as $i => &$vv){ $pv = $p['vars'][$i] ?? null; if(!$pv) continue; if(isset($pv['n'])) $vv['n'] = str($pv['n'], 40) ?: $vv['n']; if(isset($pv['sub'])) $vv['sub'] = str($pv['sub'], 80); if(isset($pv['add'])) $vv['add'] = round(num($pv['add']), 2); } unset($vv);
    if(isset($p['tiers'])){ $t = array_values(array_unique(array_filter(array_map('intval', preg_split('/[\s,;.]+/', (string)$p['tiers'])), fn($q) => $q > 0))); sort($t); if($t) $P['tiers'] = $t; }
    // reducerile pe trepte de cantitate (%), în ordinea cantităților din tabel; lipsa = 0
    if(isset($p['tierDisc'])){ $td = array_map(fn($v) => round(max(0, min(90, (float)$v)), 2), array_values(array_filter(preg_split('/[\s,;]+/', trim((string)$p['tierDisc'])), fn($v) => $v !== ''))); $P['tierDisc'] = array_slice(array_pad($td, count($P['tiers']), 0), 0, count($P['tiers'])); }
    if(isset($p['matf'])){ $ms = array_values(array_intersect(array_keys($C['mats']), (array)($p['mats'] ?? []))); if(!$ms) go('t=produse', $P['n'] . ': alege cel puțin un material. Nu am salvat.'); $P['mats'] = $ms; }
    // dimensiunile, rând cu rând: lățime, lungime, pliu (sau volum la sacul menajer), gramajul nostru la 50 µm
    if(isset($p['sz'])){
      $sz = []; $wt = [];
      foreach((array)$p['sz'] as $row){
        if(!empty($row['del'])) continue; $w = (int)num($row['w'] ?? 0); $hh = (int)num($row['h'] ?? 0); if($w <= 0 || $hh <= 0) continue;
        $x = trim((string)($row['x'] ?? '')); $item = [$w, $hh]; if($x !== '') $item[] = is_numeric(str_replace(',', '.', $x)) ? (int)num($x) : str($x, 20);
        $g = num($row['wt'] ?? 0); if($g > 0) $wt[(string)count($sz)] = round($g, 3); $sz[] = $item;
      }
      if(!$sz) go('t=produse', $P['n'] . ': produsul trebuie să aibă cel puțin o dimensiune. Nu am salvat.');
      $P['sizes'] = $sz; $P['wt'] = (object)$wt; if($P['d']['size'] >= count($sz)) $P['d']['size'] = 0;
    }
    if(!in_array($P['d']['mat'], $P['mats'], true)) $P['d']['mat'] = $P['mats'][0];
    $P['d']['thick'] = (int)min(max($P['d']['thick'], $P['tMin']), $P['tMax']);
    if(!empty($P['thickList'])){ $best = $P['thickList'][0]; foreach($P['thickList'] as $t) if(abs($t - $P['d']['thick']) < abs($best - $P['d']['thick'])) $best = $t; $P['d']['thick'] = $best; }
    unset($P);
  }
  foreach(['virgin','reciclat','comp','export'] as $k) if(isset($_POST['legal'][$k])) $C['legal'][$k] = str($_POST['legal'][$k], 600);
  if(trim((string)($_POST['inks'] ?? '')) !== ''){ $ik = json_decode((string)$_POST['inks'], true); if(is_array($ik) && $ik && isset($ik[0]['id'])) $C['inks'] = $ik; else go('t=preturi', 'Lista de cerneluri nu e JSON valid. Nu am salvat nimic.'); }
  if(isset($o['cartus'])) $C['cartus'] = $o['cartus'];
  kvSet('cfg', json_encode($C, JSON_UNESCAPED_UNICODE));
}
if(isset($_POST['save_products']) && postOk()){ saveCfgPost(); go('t=produse', 'Produsele au fost salvate. Se aplică imediat pe site.'); }
if(isset($_POST['save_prices']) && postOk()){ saveCfgPost(); go('t=preturi', 'Prețurile au fost salvate. Se aplică imediat pe site.'); }
if(isset($_POST['reset_prices']) && postOk()){ $o = json_decode((string)kv('cfg', ''), true) ?: []; kvSet('cfg', isset($o['cartus']) ? json_encode(['cartus' => $o['cartus']], JSON_UNESCAPED_UNICODE) : null); go('t=preturi', 'Am revenit la prețurile și produsele implicite.'); }
if(isset($_POST['save_cartus']) && postOk()){
  $t = json_decode((string)($_POST['cartus'] ?? ''), true);
  if(!is_array($t) || !isset($t['btd']['items'], $t['legal']['items'])) go('t=chenar', 'Șablonul nu a putut fi citit. Nu am salvat nimic.');
  $clean = [];
  foreach(['btd', 'legal'] as $k){
    $src = $t[$k]; $o = [];
    foreach(['ratio','hMin','hMax','side','sideMin','bottom','bottomMin','radius','stroke','fontMin'] as $f) $o[$f] = (float)($src[$f] ?? 0);
    $o['frame'] = !empty($src['frame']) ? 1 : 0; $o['name'] = str($src['name'] ?? $k, 60); $o['items'] = [];
    foreach(array_slice((array)$src['items'], 0, 20) as $it){
      if(!in_array($it['t'] ?? '', ['logo','text','line','legal','ric','bin'], true)) continue;
      $n = ['t' => $it['t'], 'a' => ($it['a'] ?? 'l') === 'r' ? 'r' : 'l'];
      foreach(['x','y','h','size','lh','r','weight'] as $f) if(isset($it[$f]) && is_numeric($it[$f])) $n[$f] = (float)$it[$f];
      if(isset($it['font'])) $n['font'] = str($it['font'], 40);
      if(isset($it['align'])) $n['align'] = $it['align'] === 'c' ? 'c' : 'l';
      if(isset($it['lines'])) $n['lines'] = array_map(fn($l) => str($l, 80), array_slice((array)$it['lines'], 0, 4));
      $o['items'][] = $n;
    }
    $clean[$k] = $o;
  }
  $o = json_decode((string)kv('cfg', ''), true) ?: []; $o['cartus'] = $clean; kvSet('cfg', json_encode($o, JSON_UNESCAPED_UNICODE));
  go('t=chenar', 'Chenarul a fost salvat. Clienții îl văd la fel, redimensionat automat după lățimea ambalajului.');
}
if(isset($_POST['reset_cartus']) && postOk()){ $o = json_decode((string)kv('cfg', ''), true) ?: []; unset($o['cartus']); kvSet('cfg', json_encode($o ?: new stdClass, JSON_UNESCAPED_UNICODE)); go('t=chenar', 'Am revenit la chenarul implicit.'); }

/* ---------- coduri ---------- */
if(isset($_POST['save_code']) && postOk()){
  try{ $c = codeClean((array)($_POST['c'] ?? [])); codeSave((string)($_POST['code'] ?? ''), $c, (string)($_POST['old'] ?? '')); go('t=coduri', 'Codul ' . codeNorm((string)$_POST['code']) . ' a fost salvat.'); }
  catch(EldError $e){ go('t=coduri&code=' . rawurlencode((string)($_POST['old'] ?? '')), 'Eroare: ' . $e->getMessage()); }
}
if(isset($_POST['del_code']) && postOk()){ codeDelete((string)($_POST['old'] ?: $_POST['code'])); go('t=coduri', 'Codul a fost șters. Comenzile făcute cu el rămân neschimbate.'); }

/* ---------- distribuitori ---------- */
if(isset($_POST['save_dist']) && postOk()){
  $id = (int)($_POST['id'] ?? 0); $pass = trim((string)($_POST['pass'] ?? ''));
  if(!empty($_POST['gen'])) $pass = substr(strtr(base64_encode(random_bytes(9)), '+/=', 'xyz'), 0, 12);
  try{
    $nid = distSave($id, (string)($_POST['email'] ?? ''), distClean((array)($_POST['d'] ?? [])), $pass !== '' ? $pass : null);
    if(!$id && $pass === '') go('t=distribuitori&d=' . $nid, 'Distribuitorul a fost creat, dar nu are încă parolă. Generează una ca să se poată autentifica.');
    go('t=distribuitori&d=' . $nid, 'Distribuitorul a fost salvat.' . ($pass !== '' ? ' Parola nouă (o vezi doar acum): ' . $pass . ' . Trimite-o distribuitorului împreună cu adresa designerului.' : ''));
  }catch(EldError $e){ go('t=distribuitori' . ($id ? '&d=' . $id : '&d=nou'), 'Eroare: ' . $e->getMessage()); }
}
if(isset($_POST['del_dist']) && postOk()){ distDelete((int)$_POST['id']); go('t=distribuitori', 'Distribuitorul a fost șters. Comenzile lui rămân în listă.'); }

/* ---------- utilizatori (echipa Electric și utilizatorii distribuitorilor) ---------- */
if(isset($_POST['save_user']) && postOk()){
  $id = (int)($_POST['id'] ?? 0); $pass = trim((string)($_POST['pass'] ?? ''));
  if(!empty($_POST['gen'])) $pass = substr(strtr(base64_encode(random_bytes(12)), '+/=', 'xyz'), 0, 14);
  try{ $nid = userSave($id, (array)($_POST['u'] ?? []), $pass !== '' ? $pass : null); go('t=utilizatori&u=' . $nid, 'Utilizatorul a fost salvat.' . ($pass !== '' ? ' Parola nouă (o vezi doar acum): ' . $pass : '')); }
  catch(EldError $e){ go('t=utilizatori' . ($id ? '&u=' . $id : '&u=nou'), 'Eroare: ' . $e->getMessage()); }
}
if(isset($_POST['del_user']) && postOk()){ userDelete((int)$_POST['id']); go('t=utilizatori', 'Utilizatorul a fost șters. Clienții și proiectele lui rămân.'); }
/* ---------- portofolii: transferul de responsabil la clienții Electric ---------- */
if(isset($_POST['move_client']) && postOk()){
  $cid = (int)$_POST['cid']; $to = (int)$_POST['to']; $u = userGet($to); $s0 = db()->prepare('SELECT * FROM eld_clients WHERE id = ?'); $s0->execute([$cid]); $c0 = $s0->fetch();
  if(!$c0 || $c0['org_kind'] !== 'electric' || !$u || $u['kind'] !== 'electric') go('t=clienti', 'Alege un client Electric și un vânzător.');
  db()->prepare('UPDATE eld_clients SET owner_user = ?, updated = ? WHERE id = ?')->execute([$to, now(), $cid]); db()->prepare("UPDATE eld_projects SET owner_user = ? WHERE client_id = ? AND org_kind = 'electric'")->execute([$to, $cid]);
  db()->prepare('INSERT INTO eld_events (id, at, org_kind, org_id, usr, action, ref, data) VALUES (?,?,?,?,?,?,?,?)')->execute([nextSeq('seq_event', 0), now(), 'electric', 0, 0, 'responsabil_mutat', 'client:' . $cid, json_encode(['de' => (int)$c0['owner_user'], 'la' => $to, 'deN' => ($x = userGet((int)$c0['owner_user'])) ? $x['name'] : '', 'laN' => $u['name'], 'din' => 'administrare'], JSON_UNESCAPED_UNICODE)]);
  go('t=clienti', 'Clientul ' . $c0['name'] . ' a trecut în portofoliul lui ' . $u['name'] . '.');
}
if(isset($_POST['lead_st']) && postOk()){ db()->prepare('UPDATE eld_leads SET status = ? WHERE id = ?')->execute([in_array($_POST['st'] ?? '', ['noua', 'ofertata', 'refuzata'], true) ? $_POST['st'] : 'noua', (int)$_POST['id']]); go('t=cereri', 'Starea cererii a fost schimbată.'); }

/* ---------- setări ---------- */
if(isset($_POST['save_set']) && postOk()){
  $s = $_POST['s'] ?? []; $new = [];
  foreach(['pay','stripeSecret','stripeWebhook','btUser','btPass','fanUser','fanPass','fanClient','fanService','smtpHost','smtpSecure','smtpUser','smtpPass','mailFrom','mailFromName','officeMail','platesMail','platesAuto','siteUrl','bankText','firmaNume','firmaCui','firmaRegCom','firmaAdresa','firmaBanca','firmaIban','firmaTel','firmaMail'] as $k){
    if(!isset($s[$k])) continue; $v = str($s[$k], $k === 'bankText' ? 600 : 300);
    if(in_array($k, ['stripeSecret','stripeWebhook','btPass','fanPass','smtpPass'], true) && $v === '') continue;   // gol = păstrează parola existentă
    $new[$k] = $v;
  }
  $new['smtpPort'] = (int)($s['smtpPort'] ?? 587); $new['btSandbox'] = !empty($s['btSandbox']); $new['fanAuto'] = !empty($s['fanAuto']);
  $new['opDays'] = (int)min(max((int)($s['opDays'] ?? 5), 1), 60);
  $new['payPublic'] = array_values(array_intersect(['card', 'op'], (array)($s['payPublic'] ?? []))) ?: ['op'];
  if(isset($new['firmaIban'])) $new['firmaIban'] = strtoupper(preg_replace('/\s+/', ' ', $new['firmaIban']));
  if(!in_array($new['pay'] ?? 'transfer', ['transfer','stripe','btpay'], true)) $new['pay'] = 'transfer';
  if(!empty($_POST['np'])){ if(strlen((string)$_POST['np']) < 10) go('t=setari', 'Parola nouă trebuie să aibă cel puțin 10 caractere.'); $new['adminHash'] = password_hash((string)$_POST['np'], PASSWORD_DEFAULT); }
  saveSettings($new); kvSet('fan_token', null);
  go('t=setari', 'Setările au fost salvate.');
}
if(isset($_POST['test_mail']) && postOk()){ $ok = sendMail(settings()['officeMail'], 'Test e-mail · Designer de ambalaje', mailWrap('E-mailul funcționează', '<p>Acesta este un mesaj de test trimis din administrarea designerului.</p>')); go('t=setari', $ok ? 'E-mailul de test a plecat spre ' . settings()['officeMail'] . '.' : 'E-mailul NU a plecat. Motivul e în Jurnal.'); }
if(isset($_POST['test_fan']) && postOk()){ try{ fanToken(true); $t = fanTariff(5, ['oras' => 'Focșani', 'jud' => 'Vrancea']); go('t=setari', 'FAN Courier răspunde. Tarif test 5 kg Focșani: ' . ($t === null ? 'necunoscut' : nf($t) . ' lei')); }catch(Throwable $e){ go('t=setari', 'FAN Courier: ' . $e->getMessage()); } }

/* ---------- pagini ---------- */
$STAT = ['oferta' => ['Așteaptă plata cu cardul', 'y'], 'expirata' => ['Neplătită, expirată', 'n'], 'acceptata' => ['Așteaptă OP (proformă)', 'o'], 'platita' => ['Plătită', 'g'], 'verificare' => ['Verificare grafică', 'o'], 'clisee' => ['Clișee comandate', 'b'], 'productie' => ['În producție', 'b'], 'expediata' => ['Expediată', 'v'], 'livrata' => ['Livrată', 'g'], 'anulata' => ['Anulată', 'r']];
function pill(string $s): string { global $STAT; $x = $STAT[$s] ?? [$s, 'n']; return '<span class="pill ' . $x[1] . '">' . h($x[0]) . '</span>'; }
function fld(string $name, $val, string $label, string $type = 'text', string $extra = ''): string { return '<label>' . h($label) . '<input type="' . $type . '" name="' . h($name) . '" value="' . h($val) . '" ' . $extra . '></label>'; }
function numf(string $name, $val, string $label, string $help = ''): string { return '<label>' . h($label) . '<input name="' . h($name) . '" value="' . h(is_float($val) || is_int($val) ? rtrim(rtrim(number_format((float)$val, 4, ',', ''), '0'), ',') : $val) . '" inputmode="decimal">' . ($help ? '<small>' . h($help) . '</small>' : '') . '</label>'; }
function payShort(array $o): string {
  $m = $o['payMethod'] ?? (!empty($o['pay']['provider']) && $o['pay']['provider'] !== 'op' ? 'card' : 'op');
  if($m === 'termen') return 'La termen' . (!empty($o['pay']['paidAt']) ? ', încasată' : (!empty($o['pay']['due']) ? ', scadent ' . date('d.m', (int)($o['pay']['due']/1000)) : ''));
  return $m === 'card' ? 'Card' : 'OP';
}

if(isset($_GET['n'])){
  $o = loadOrder((int)$_GET['n']); if(!$o) go('', 'Comanda nu există.');
  $C = cfg(); $c = $o['client']; $d = orderDir($o['n']); $files = array_map('basename', glob("$d/*") ?: []); $p = $o['price'];
  $P = $C['products'][$o['spec']['prod']] ?? ['n' => $o['spec']['prod']];
  $html = '<div class="top"><a href="./" class="back">‹ Comenzi</a><h2>Comanda ' . h($o['id']) . '</h2>' . pill($o['status']) . (!empty($o['grp']) ? '<span class="pill b">Coș ' . h($o['grp']) . ', o livrare și o plată</span>' : '') . (isset($o['dist']['firma']) ? '<span class="pill b">Distribuitor: ' . h($o['dist']['firma']) . '</span>' : '') . '</div>';
  $html .= '<div class="g2"><div class="card"><div class="prev"><img src="?n=' . $o['n'] . '&f=previzualizare.png" alt=""></div>';
  $rows = [['Proiect', $o['name']], ['Produs', $P['n'] . ', ' . $o['spec']['label']], ['Material', ($C['mats'][$o['spec']['mat']]['n'] ?? $o['spec']['mat']) . ', ' . $o['spec']['thick'] . ' µm' . (isset($o['spec']['grams']) ? ', ' . nf($o['spec']['grams']) . ' g/buc' : '')], ['Folie', filmLabel($C, $o['spec']) . (!empty($o['spec']['filmHex']) ? ', nuanța se confirmă la bunul de tipar' : '')],
    ['Tipar', $o['spec']['imp'] ?? ''], ['Cantitate', ni($o['spec']['qty']) . ' ' . unitW($o)], ['Bags to Door', !empty($o['spec']['btd']) ? 'da (−' . $p['disc'] . '%)' : 'nu'],
    ['Bun de tipar', !empty($o['bat']) ? '<a href="?n=' . (int)$o['n'] . '&f=' . rawurlencode($o['bat']['file']) . '" target="_blank">' . h('Semnat online de ' . ($o['bat']['by'] ?: 'client') . ', ' . date('d.m.Y H:i', (int)($o['bat']['t']/1000))) . '</a>' : 'nesemnat'],
    ['Client', ($c['firma'] ? $c['firma'] . ', CUI ' . $c['cui'] . ', ' : '') . $c['nume']], ['Contact', $c['tel'] . ', ' . $c['mail']], ['Livrare', $o['delivery']['label'] . ($o['delivery']['method'] !== 'ridicare' ? ', ' . $c['adr'] . ', ' . $c['oras'] . ', ' . $c['jud'] : '') . ', ' . nf($o['delivery']['kg'] ?? 0, 0) . ' kg'], ['Observații', $c['obs'] ?: '—'],
    ['Preț unitar', nf($p['unit'], 4) . ' lei + TVA' . (!empty($p['distDisc']) ? ' (preț de distribuitor, −' . nf($p['distDisc']) . '%)' : '')], ['Produse', nf($p['net']) . ' lei + TVA'], ['Cod de reducere', !empty($p['code']) ? $p['code'] . ' (' . $p['codeLabel'] . '): −' . nf($p['codeDisc']) . ' lei' : '—'], ['Transport', nf($p['ship']) . ' lei + TVA'], ['Total cu TVA', '<b>' . nf($p['total']) . ' lei</b>'],
    ['Plată', h(PAY_N[$o['payMethod'] ?? ''] ?? '—') . (!empty($o['pay']['due']) ? ', scadență ' . date('d.m.Y', (int)($o['pay']['due']/1000)) : '') . (!empty($o['pay']['paidAt']) ? ', încasată ' . date('d.m.Y H:i', (int)($o['pay']['paidAt']/1000)) . (!empty($o['pay']['ref']) ? ' (' . h($o['pay']['ref']) . ')' : '') : '') . (in_array($o['payMethod'] ?? '', ['op', 'termen'], true) ? ' · <a href="?proforma=' . (int)$o['n'] . '" target="_blank">Factura proformă PF-' . (int)$o['n'] . '</a>' : '')],
    ['Costuri interne', 'fixe ' . nf($o['internal']['fixed'] ?? 0) . ' lei, din care clișee ' . nf($o['internal']['plates'] ?? 0) . ' lei'], ['AWB', !empty($o['awb']) ? '<a href="https://www.fancourier.ro/awb-tracking/?tracking=' . h($o['awb']) . '" target="_blank" rel="noopener">' . h($o['awb']) . '</a>' : '—']];
  $html .= '<table class="kv">' . implode('', array_map(fn($r) => '<tr><td>' . h($r[0]) . '</td><td>' . (str_starts_with((string)$r[1], '<') || str_contains((string)$r[1], '<a ') ? $r[1] : h($r[1])) . '</td></tr>', $rows)) . '</table></div>';
  $f = fn($a, $body, $cls = '') => '<form method="post" class="act ' . $cls . '">' . tok() . '<input type="hidden" name="n" value="' . $o['n'] . '"><input type="hidden" name="act" value="' . $a . '">' . $body . '</form>';
  $html .= '<div class="col"><div class="card"><h3>Acțiuni</h3>';
  $html .= $f('status', '<div class="row"><select name="st">' . implode('', array_map(fn($k) => '<option value="' . $k . '"' . ($k === $o['status'] ? ' selected' : '') . '>' . h($STAT[$k][0]) . '</option>', ['oferta','acceptata','platita','verificare','clisee','productie','expediata','livrata','anulata'])) . '</select><input name="m" placeholder="Notă (opțional)"><button class="b r">Schimbă starea</button></div><p class="hint">La „Expediată”: pentru FAN se generează automat AWB-ul, iar clientul primește e-mail cu urmărirea.</p>');
  if(in_array($o['status'], ['oferta', 'expirata', 'acceptata'], true)) $html .= $f('paid', '<div class="row"><input name="ref" placeholder="Nr. OP sau referința plății"><button class="b g">Marchează plătită</button></div>');
  if(($o['payMethod'] ?? '') === 'termen' && empty($o['pay']['paidAt'])) $html .= $f('termpaid', '<div class="row"><input name="ref" placeholder="Nr. OP"><button class="b g">Plata la termen a intrat</button></div>');
  $pj = plateJob((int)$o['n']); $pjs = $pj ? (string)$pj['status'] : '';
  $html .= '<div class="row wrap">' . (in_array($pjs, ['transmisa', 'confirmata'], true) ? '' : (plateEligible($o) ? $f('plates', '<button class="b">' . ($pj ? 'Reîncearcă trimiterea clișeelor' : 'Trimite comanda de clișee') . '</button>') : '<span class="hint">Clișeele pleacă automat după încasarea confirmată.</span>')) . ($pjs === 'transmisa' ? $f('platesok', '<input name="who" placeholder="Cine a confirmat (furnizor, persoană)"><button class="b g">Furnizorul a confirmat primirea</button>') : '') . ($pjs === 'confirmata' ? $f('platesKept', '<input type="hidden" name="on" value="' . (empty($o['platesKept']) ? 1 : 0) . '"><input name="who" placeholder="Cine a confirmat păstrarea"><button class="b">' . (empty($o['platesKept']) ? 'Furnizorul păstrează clișeele' : 'Clișeele nu mai sunt păstrate') . '</button>') : '') . $f('resend', '<button class="b">Retrimite e-mailul către client</button>');
  if($o['delivery']['method'] === 'fan' && fanOn()){
    $html .= empty($o['awb']) ? $f('awb', '<button class="b">Generează AWB FAN</button>') : $f('label', '<button class="b">Ia eticheta AWB (PDF)</button>') . $f('pickup', '<input type="date" name="d" value="' . date('Y-m-d', strtotime('+1 weekday')) . '"><button class="b">Comandă curier</button>', 'inl');
  }
  $html .= '</div></div>';
  $html .= '<div class="card"><h3>Fișiere pentru producție</h3><ul class="files">' . implode('', array_map(fn($x) => '<li><a href="?n=' . $o['n'] . '&f=' . rawurlencode($x) . '" target="_blank">' . h($x) . '</a> <a class="dl" href="?n=' . $o['n'] . '&f=' . rawurlencode($x) . '&dl=1">descarcă</a></li>', $files)) . '</ul></div>';
  if($pj){ $pl2 = json_decode((string)$pj['data'], true) ?: []; $html .= '<div class="card"><h3>Comanda de clișee: ' . h(PLATE_ST[$pjs] ?? $pjs) . '</h3><p class="hint">Revizia aprobată ' . h(substr((string)$pj['rev'], 0, 12)) . ' · încercări: ' . (int)$pj['attempts'] . '</p><ul class="ev">' . implode('', array_map(fn($e) => '<li><b>' . date('d.m H:i', (int)($e['t']/1000)) . '</b> ' . h(PLATE_ST[$e['s']] ?? $e['s']) . ': ' . h($e['m'] ?? '') . '</li>', array_reverse($pl2['log'] ?? []))) . '</ul></div>'; }
  $html .= '<div class="card"><h3>Clișee (' . count($o['plates']) . ')</h3><table class="t"><tr><th>Față</th><th>Culoare</th><th>Clișeu</th><th>Tip</th><th class="r">Cost</th></tr>' . implode('', array_map(fn($pl) => '<tr><td>' . ($pl['side'] === 'b' ? 'Verso' : 'Față') . '</td><td><span class="dot" style="background:' . h($pl['hex'] ?: '#999') . '"></span>' . h($pl['name'] ?? $pl['ink']) . ($pl['ref'] ? ' <span class="mut">' . h($pl['ref']) . '</span>' : '') . ($pl['custom'] ? ' <span class="pill o">cerneală nouă</span>' : '') . '</td><td>' . nf($pl['pw'], 0) . '×' . nf($pl['ph'], 0) . ' mm</td><td>' . ($pl['raster'] ? 'rastru ' . nf($pl['ang'] ?? 0, 1) . '°' : 'plin') . '</td><td class="r">' . nf($pl['cost'] ?? 0) . '</td></tr>', $o['plates'])) . '</table><details><summary>Textul comenzii de clișee</summary><pre>' . h(plateOrderText($o)) . '</pre></details></div>';
  $html .= '<div class="card"><h3>Istoric</h3><ul class="ev">' . implode('', array_map(fn($e) => '<li><b>' . date('d.m H:i', (int)($e['t']/1000)) . '</b> ' . h($STAT[$e['s']][0] ?? (['acceptare' => 'Clientul a acceptat', 'awb' => 'AWB generat', 'curier' => 'Curier comandat', 'incasata' => 'Plată încasată'][$e['s']] ?? $e['s'])) . (!empty($e['m']) ? ': ' . h($e['m']) : '') . '</li>', array_reverse($o['events']))) . '</ul>' . $f('note', '<textarea name="note" rows="2" placeholder="Note interne">' . h($o['notes'] ?? '') . '</textarea><button class="b">Salvează nota</button>') . '</div></div></div>';
  page('Comanda ' . $o['id'], $html);
}

if($tab === 'comenzi'){
  $fs = $_GET['s'] ?? ''; $q = trim((string)($_GET['q'] ?? ''));
  $sql = 'SELECT data, token FROM eld_orders'; $args = [];
  if($fs && !in_array($fs, ['expirata', 'termen'], true)){ $sql .= ' WHERE status = ?'; $args[] = $fs; }
  $st = db()->prepare($sql . ' ORDER BY n DESC LIMIT 400'); $st->execute($args);
  $rows = []; $cnt = ['toate' => 0];
  foreach($st->fetchAll() as $r){ $o = json_decode($r['data'], true); if($o['status'] === 'oferta' && $o['validUntil'] < now()) $o['status'] = 'expirata'; if($fs === 'expirata' && $o['status'] !== 'expirata') continue; if($fs === 'oferta' && $o['status'] !== 'oferta') continue; if($fs === 'termen' && (($o['payMethod'] ?? '') !== 'termen' || !empty($o['pay']['paidAt']) || $o['status'] === 'anulata')) continue; if($q && stripos(json_encode([$o['id'], $o['client'], $o['name'], $o['dist']['firma'] ?? '', $o['price']['code'] ?? ''], JSON_UNESCAPED_UNICODE), $q) === false) continue; $rows[] = $o; }
  foreach(db()->query('SELECT status, COUNT(*) c FROM eld_orders GROUP BY status')->fetchAll() as $a){ $cnt[$a['status']] = (int)$a['c']; $cnt['toate'] += (int)$a['c']; }
  $C = cfg();
  $html = '<div class="top"><h2>Comenzi</h2><form class="srch"><input name="q" value="' . h($q) . '" placeholder="Caută client, cod, distribuitor"><input type="hidden" name="s" value="' . h($fs) . '"><button class="b">Caută</button></form></div><div class="chips">';
  foreach(['' => 'Toate', 'oferta' => 'Așteaptă cardul', 'acceptata' => 'Așteaptă OP', 'termen' => 'De încasat la termen', 'verificare' => 'Verificare', 'clisee' => 'Clișee', 'productie' => 'Producție', 'expediata' => 'Expediate', 'livrata' => 'Livrate', 'anulata' => 'Anulate'] as $k => $l) $html .= '<a class="chip' . ($fs === $k ? ' on' : '') . '" href="?s=' . $k . '">' . h($l) . ($k !== 'termen' ? ' <i>' . ($k === '' ? $cnt['toate'] : ($cnt[$k] ?? 0)) . '</i>' : '') . '</a>';
  $html .= '</div><div class="card"><table class="t list resp"><tr><th>Nr.</th><th>Data</th><th>Client</th><th>Produs</th><th class="r">Cantitate</th><th class="r">Total</th><th>Plată</th><th>Stare</th></tr>';
  foreach($rows as $o) $html .= '<tr onclick="location=\'?n=' . $o['n'] . '\'"><td data-l="Nr."><a href="?n=' . $o['n'] . '"><b>' . h($o['id']) . '</b></a>' . (!empty($o['grp']) ? ' <small>' . h($o['grp']) . '</small>' : '') . '</td><td data-l="Data">' . date('d.m.Y H:i', (int)($o['created']/1000)) . '</td><td data-l="Client">' . h($o['client']['firma'] ?: $o['client']['nume']) . (isset($o['dist']['firma']) ? '<div class="mut">distribuitor</div>' : '') . '</td><td data-l="Produs">' . h(($C['products'][$o['spec']['prod']]['n'] ?? '') . ', ' . $o['spec']['label']) . (!empty($o['price']['code']) ? '<div class="mut">cod ' . h($o['price']['code']) . '</div>' : '') . '</td><td data-l="Cantitate" class="r">' . ni($o['spec']['qty']) . '</td><td data-l="Total" class="r"><b>' . nf($o['price']['total']) . '</b></td><td data-l="Plată">' . h(payShort($o)) . '</td><td data-l="Stare">' . pill($o['status']) . '</td></tr>';
  if(!$rows) $html .= '<tr><td colspan="8" class="mut">Nicio comandă aici.</td></tr>';
  page('Comenzi', $html . '</table></div>');
}

if($tab === 'produse'){
  $C = cfg();
  $html = '<div class="top"><h2>Produse</h2><span class="mut">Dimensiunile, grosimile, materialele și cantitățile pe care le pot alege clienții. Costurile sunt în pagina Prețuri și formule.</span></div><form method="post">' . tok() . '<div class="pgrid">';
  foreach($C['products'] as $id => $p){
    $third = ['maieu' => 'Pliu (mm)', 'sac' => 'Pliu (mm)', 'banana' => 'Pliu (mm)', 'menajer' => 'Volum', 'plic' => '', 'folie' => ''][$p['kind']] ?? '';
    $html .= '<div class="card"><div class="ph"><h3>' . h($p['n']) . '</h3><input type="hidden" name="prod[' . $id . '][onf]" value="1"><label class="onl"><input type="checkbox" name="prod[' . $id . '][on]" value="1"' . ((!isset($p['on']) || $p['on']) ? ' checked' : '') . '> vizibil pe site</label></div>';
    $html .= '<div class="grid">' . numf("prod[$id][moq]", $p['moq'], 'Cantitate minimă (' . (($p['unit'] ?? '') === 'kg' ? 'kg' : 'buc') . ')') . numf("prod[$id][step]", $p['step'], 'Se comandă din … în …') . numf("prod[$id][maxInks]", $p['maxInks'], 'Culori pe o față, maxim') . ($p['kind'] === 'maieu' ? numf("prod[$id][die]", $p['die'] ?? 0, 'Ștanță (% din folie)') : '') . '</div>';
    $html .= '<label class="full">Cantitățile din tabelul de prețuri<input name="prod[' . $id . '][tiers]" value="' . h(implode(', ', $p['tiers'])) . '"></label>';
    $html .= !empty($p['thickList']) ? '<label class="full">Grosimi disponibile (µm, separate cu virgulă)<input name="prod[' . $id . '][thickList]" value="' . h(implode(', ', $p['thickList'])) . '"></label>'
      : '<div class="grid">' . numf("prod[$id][tMin]", $p['tMin'], 'Grosime minimă (µm)') . numf("prod[$id][tMax]", $p['tMax'], 'Grosime maximă (µm)') . '<label>Pas<input value="' . (int)($C['thickStep'] ?? 5) . ' µm (Prețuri)" disabled></label></div>';
    $html .= '<div class="grid">' . numf("prod[$id][thin][ref]", (int)($p['thin']['ref'] ?? 0), 'Grosime standard (µm)', '0 = fără supliment') . numf("prod[$id][thin][kg]", (float)($p['thin']['kg'] ?? 0), 'Folie subțire: lei/kg în plus', 'la fiecare 5 µm sub grosimea standard') . '</div>';
    $html .= '<h4>Materiale</h4><input type="hidden" name="prod[' . $id . '][matf]" value="1"><div class="checks">' . implode('', array_map(fn($m) => '<label class="onl"><input type="checkbox" name="prod[' . $id . '][mats][]" value="' . h($m) . '"' . (in_array($m, $p['mats'], true) ? ' checked' : '') . '> ' . h($C['mats'][$m]['s'] ?? $C['mats'][$m]['n']) . '</label>', array_keys($C['mats']))) . '</div>';
    $html .= '<h4>Dimensiuni și gramaje</h4><p class="hint">Gramajul automat e calculat pentru ' . h(mb_strtolower($C['mats'][$p['d']['mat']]['n'] ?? '')) . ', la 50 µm. Dacă treci gramajul vostru (cântărit), acela se folosește: proporțional cu grosimea și cu densitatea materialului ales.</p>';
    $html .= '<table class="t sz"><tr><th>Lățime</th><th>Lungime</th>' . ($third ? '<th>' . h($third) . '</th>' : '') . '<th class="r">Automat</th><th>Gramajul vostru</th><th title="Șterge">✕</th></tr>';
    $rowsN = count($p['sizes']) + 2;
    for($i = 0; $i < $rowsN; $i++){
      $z = $p['sizes'][$i] ?? null; $auto = '';
      if($z){ $pp = $p; $pp['wt'] = []; $auto = nf(grams($pp, $i, $p['d']['mat'], 50), 2) . ' g'; }
      $v = $z ? ($p['wt'][(string)$i] ?? $p['wt'][$i] ?? '') : '';
      $html .= '<tr' . ($z ? '' : ' class="new"') . '><td><input name="prod[' . $id . '][sz][' . $i . '][w]" value="' . h($z[0] ?? '') . '" inputmode="numeric" placeholder="' . ($z ? '' : 'nouă') . '"></td><td><input name="prod[' . $id . '][sz][' . $i . '][h]" value="' . h($z[1] ?? '') . '" inputmode="numeric"></td>'
        . ($third ? '<td><input name="prod[' . $id . '][sz][' . $i . '][x]" value="' . h($z[2] ?? '') . '"></td>' : '<input type="hidden" name="prod[' . $id . '][sz][' . $i . '][x]" value="' . h($z[2] ?? '') . '">')
        . '<td class="r mut">' . $auto . '</td><td><span class="wi"><input name="prod[' . $id . '][sz][' . $i . '][wt]" value="' . h($v) . '" placeholder="automat" inputmode="decimal">g</span></td><td>' . ($z ? '<input type="checkbox" name="prod[' . $id . '][sz][' . $i . '][del]" value="1" title="Șterge dimensiunea">' : '') . '</td></tr>';
    }
    $html .= '</table>';
    if(!empty($p['vars'])){ $html .= '<h4>Variante</h4>'; foreach($p['vars'] as $i => $vv) $html .= '<div class="grid">' . fld("prod[$id][vars][$i][n]", $vv['n'], 'Denumire') . fld("prod[$id][vars][$i][sub]", $vv['sub'] ?? '', 'Descriere scurtă') . '</div>'; }
    $html .= '</div>';
  }
  $html .= '</div><div class="savebar"><button class="b r" name="save_products" value="1">Salvează produsele</button></div></form>';
  page('Produse', $html);
}

if($tab === 'preturi'){
  $C = cfg(); $V = $C['verso'] ?? [];
  /* simulator, cu tot calculul la vedere */
  $sp = $_GET['sp'] ?? ''; if(!isset($C['products'][$sp])) $sp = array_key_first($C['products']);
  $P = $C['products'][$sp];
  $sq = max(1, (int)($_GET['sq'] ?? $P['tiers'][1] ?? $P['moq'])); $sf = min(max((int)($_GET['sf'] ?? 2), 0), 8); $sb = min(max((int)($_GET['sb'] ?? 0), 0), 8); $ss = min(max((int)($_GET['ss'] ?? $P['d']['size']), 0), count($P['sizes'])-1); $sm = in_array($_GET['sm'] ?? '', $P['mats'], true) ? $_GET['sm'] : $P['d']['mat'];
  $sd = (int)($_GET['sd'] ?? 0); $dists = distList(); $simD = null; foreach($dists as $dd) if($dd['id'] === $sd) $simD = $dd;
  $sim = '';
  try{
    $g = geo($P, $ss); $pl = [];
    for($i = 0; $i < $sf; $i++) $pl[] = ['side' => 'f', 'ink' => "c$i", 'w' => $g['pr']['f'][2]*0.8, 'h' => $g['pr']['f'][3]*0.6, 'raster' => false, 'custom' => false];
    for($i = 0; $i < $sb; $i++) $pl[] = ['side' => 'b', 'ink' => "d$i", 'w' => $g['pr']['b'][2]*0.8, 'h' => $g['pr']['b'][3]*0.6, 'raster' => false, 'custom' => false];
    $sth = (int)($_GET['st'] ?? $P['d']['thick']); $sth = (int)min(max($sth, $P['tMin']), $P['tMax']);
    $job = ['prod' => $sp, 'size' => $ss, 'mat' => $sm, 'thick' => $sth, 'film' => $P['d']['film'], 'filmIn' => $P['d']['filmIn'] ?? '', 'var' => $P['d']['var'] ?? '', 'qty' => $sq, 'btd' => false, 'sides' => $sb ? 2 : 1, 'plates' => $pl];
    ctx(['dist' => $simD]); $r = calcJob($job); ctx(['dist' => null]);
    $u = ($P['unit'] ?? '') === 'kg' ? 'kg' : 'buc'; $k4 = fn($v) => nf($v, 4);
    $line = fn($a, $b, $c = '') => '<tr><td>' . $a . '</td><td class="r">' . $b . '</td><td class="mut">' . $c . '</td></tr>';
    $sim = '<table class="t brk"><tr><th>Pe bucată</th><th class="r">lei</th><th></th></tr>'
      . $line('Material', $k4($r['_mat']), nf($r['_grams'], 2) . ' g × ' . nf($r['_kgPrice']) . ' lei/kg × (1 + ' . nf($C['scrap'], 1) . '% pierderi)')
      . $line('Confecție', $k4($r['_conv']), nf($P['conv']) . ' lei / 1.000 ' . ($u === 'kg' ? 'kg' : 'buc'))
      . $line('Tipar', $k4($r['_print']), $r['_nInk'] . ' culori × ' . ($u === 'kg' ? nf($C['printKg'] ?? 0) . ' lei / kg' : nf($C['printInk']) . ' lei / 1.000 buc'))
      . ($r['_tape'] ? $line('Bandă adezivă', $k4($r['_tape']), '') : '') . ($r['_varAdd'] ? $line('Variantă', $k4($r['_varAdd']), '') : '')
      . $line('<b>Cost variabil</b>', '<b>' . $k4($r['_varU']) . '</b>', 'adaos ' . nf($r['_mg'], 1) . '%')
      . '<tr><th>Pe lucrare (o singură dată)</th><th class="r">lei</th><th></th></tr>'
      . $line('Pregătire tipar', nf($r['_prep']), '') . $line('Reglaj mașină', nf($r['_setup']), $r['_nInk'] . ' culori') . $line('Clișee', nf($r['_plates']), 'lei/cm², minim ' . nf($C['plateMin']) . ' lei pe clișeu') . ($r['_inks'] ? $line('Cerneluri noi', nf($r['_inks']), '') : '')
      . $line('<b>Costuri fixe</b>', '<b>' . nf($r['_fixed']) . '</b>', 'adaos ' . nf($r['_mgf'], 1) . '%, împărțit la ' . ni($r['_pieces']) . ' buc')
      . '</table><div class="simr"><div><span>Preț pe ' . $u . ', fără TVA</span><b>' . nf($r['unit'], 4) . ' lei</b></div><div><span>Total fără TVA</span><b>' . nf($r['net']) . ' lei</b></div><div><span>Total cu TVA</span><b>' . nf($r['gross']) . ' lei</b></div><div><span>Greutate</span><b>' . nf($r['kg'], 0) . ' kg</b></div>' . ($simD ? '<div><span>Preț pentru ' . h($simD['firma']) . '</span><b>' . ($simD['disc'] ? '−' . nf($simD['disc']) . '% din public' : 'adaos propriu') . '</b></div>' : '') . '</div>';
    $tiers = '<table class="t"><tr><th>Cantitate</th><th class="r">lei/' . $u . '</th><th class="r">Total</th></tr>'; ctx(['dist' => $simD]);
    foreach($P['tiers'] as $q){ $rr = calcJob($job, $q); $tiers .= '<tr><td>' . ni($q) . '</td><td class="r">' . nf($rr['unit'], 4) . '</td><td class="r">' . nf($rr['net']) . '</td></tr>'; }
    ctx(['dist' => null]); $sim .= '<h4>Pe cantități</h4>' . $tiers . '</table>';
  }catch(Throwable $e){ $sim = '<p class="err">' . h($e->getMessage()) . '</p>'; }
  $opt = fn($vals, $cur) => implode('', array_map(fn($k, $l) => '<option value="' . h($k) . '"' . ((string)$k === (string)$cur ? ' selected' : '') . '>' . h($l) . '</option>', array_keys($vals), $vals));
  $html = '<div class="top"><h2>Prețuri și formule</h2><span class="mut">Toate sumele sunt în lei, fără TVA. Se aplică imediat pe site; clienții văd doar prețul final.</span></div>';
  $html .= '<div class="g2"><div class="card"><h3>Cum se calculează prețul</h3><ol class="formula"><li><b>Cost variabil pe bucată</b> = material (gramaj × lei/kg × pierderi) + confecție + tipar (culori × lei/1.000 buc) + banda adezivă la plic + varianta aleasă.</li><li><b>Costuri fixe pe lucrare</b> = pregătirea tiparului + reglajul mașinii pe culoare + clișeele (după suprafață, cu un minim) + cernelurile noi + suplimentul de verso.</li><li><b>Preț pe bucată</b> = cost variabil × (1 + adaos variabil) + costuri fixe × (1 + adaos fix) ÷ cantitate.</li><li>Apoi, pe rând: reducerea pentru chenarul Bags to Door (dacă e bifată), reducerea distribuitorului (dacă e autentificat) și, la total, codul de reducere.</li></ol><p class="hint">Distribuitorii cu adaos propriu folosesc adaosurile lor în locul celor de mai jos.</p></div>';
  $html .= '<div class="card"><h3>Simulator</h3><form class="grid sim"><input type="hidden" name="t" value="preturi"><label>Produs<select name="sp" onchange="this.form.submit()">' . $opt(array_map(fn($x) => $x['n'], $C['products']), $sp) . '</select></label><label>Dimensiune<select name="ss">' . $opt(array_map(fn($z) => implode('×', $z), $P['sizes']), $ss) . '</select></label><label>Material<select name="sm">' . $opt(array_combine($P['mats'], array_map(fn($m) => $C['mats'][$m]['s'] ?? $C['mats'][$m]['n'], $P['mats'])), $sm) . '</select></label>' . fld('st', (string)($_GET['st'] ?? $P['d']['thick']), 'Grosime (µm)', 'number') . fld('sq', (string)$sq, 'Cantitate', 'number') . fld('sf', (string)$sf, 'Culori față', 'number') . fld('sb', (string)$sb, 'Culori verso', 'number') . '<label>Distribuitor<select name="sd"><option value="0">Client obișnuit</option>' . implode('', array_map(fn($dd) => '<option value="' . $dd['id'] . '"' . ($dd['id'] === $sd ? ' selected' : '') . '>' . h($dd['firma'] ?: $dd['email']) . '</option>', $dists)) . '</select></label><button class="b">Calculează</button></form>' . $sim . '</div></div>';
  /* grila de prețuri: culori × trepte de cantitate, pe varianta implicită; se recalculează din prețurile de bază */
  $gp = $_GET['gp'] ?? ''; if(!isset($C['products'][$gp])) $gp = isset($C['products']['folie']) ? 'folie' : array_key_first($C['products']);
  $GP = $C['products'][$gp]; $gu = ($GP['unit'] ?? '') === 'kg' ? 'kg' : 'buc'; $gridH = '';
  try{
    $gg = geo($GP, (int)$GP['d']['size']); $gTh = '<tr><th>Culori</th>'; foreach($GP['tiers'] as $q) $gTh .= '<th class="r">' . ni($q) . ' ' . $gu . '</th>'; $gridH = '<table class="t">' . $gTh . '</tr>';
    $kgm = $gu === 'kg' ? ((float)$GP['sizes'][$GP['d']['size']][0]) * (float)$GP['d']['thick'] * (float)($C['mats'][$GP['d']['mat']]['dens'] ?? 0.92) / 1e6 : 0;
    for($n = 1; $n <= (int)$GP['maxInks']; $n++){
      $pl = []; for($i = 0; $i < $n; $i++) $pl[] = ['side' => 'f', 'ink' => "c$i", 'w' => $gg['pr']['f'][2]*0.8, 'h' => $gg['pr']['f'][3]*0.6, 'raster' => false, 'custom' => false];
      $jb = ['prod' => $gp, 'size' => (int)$GP['d']['size'], 'mat' => $GP['d']['mat'], 'thick' => (int)$GP['d']['thick'], 'film' => $GP['d']['film'], 'filmIn' => $GP['d']['filmIn'] ?? '', 'var' => $GP['d']['var'] ?? '', 'qty' => $GP['moq'], 'btd' => false, 'sides' => 1, 'plates' => $pl];
      $gridH .= '<tr><td>' . $n . ' ' . ($n === 1 ? 'culoare' : 'culori') . '</td>';
      foreach($GP['tiers'] as $q){ $rr = calcJob($jb, $q); $gridH .= '<td class="r">' . nf($rr['unit'], $gu === 'kg' ? 2 : 4) . ($kgm > 0 ? '<br><small class="mut">' . nf($rr['unit']*$kgm, 3) . ' lei/m</small>' : '') . '</td>'; }
      $gridH .= '</tr>';
    }
    $gridH .= '</table>';
  }catch(Throwable $e){ $gridH = '<p class="err">' . h($e->getMessage()) . '</p>'; }
  $gsel = '<form class="grid"><input type="hidden" name="t" value="preturi"><label>Produs<select name="gp" onchange="this.form.submit()">' . $opt(array_map(fn($x) => $x['n'], $C['products']), $gp) . '</select></label></form>';
  $html .= '<div class="card"><h3>Grila de prețuri: culori × cantități</h3><p class="hint">Prețul pe ' . $gu . ', fără TVA, pentru varianta standard (' . h(geo($GP, (int)$GP['d']['size'])['label']) . ', ' . (int)$GP['d']['thick'] . ' µm), cu clișeele incluse. Nu se scrie de mână: se recalculează din materia primă, costuri, adaos și reducerile de mai jos.' . ($gu === 'kg' ? ' Sub fiecare preț: prețul informativ pe metru liniar.' : '') . '</p>' . $gsel . $gridH . '</div>';
  $TL = $C['tol'] ?? ['pct' => 8, 'disc' => 0]; $PM = $C['promo'] ?? ['pct' => 0, 'label' => ''];
  $pol = '<div class="card"><h3>Politica de prețuri</h3><p class="hint">Prețurile se leagă între ele: schimbi prețul materiei prime (lei/kg, la Materiale) sau un cost, iar toate prețurile, pe toate cantitățile și pe orice număr de culori, se recalculează singure. Aici adaugi reducerile.</p><div class="grid">'
    . numf('promo[pct]', $PM['pct'] ?? 0, 'Reducere generală, pe toate produsele (%)') . '<label>Numele reducerii (apare clientului)<input name="promo[label]" value="' . h($PM['label'] ?? '') . '" placeholder="ex.: Campania de primăvară"></label>'
    . numf('tol[pct]', $TL['pct'] ?? 8, 'Toleranța cantității livrate (±%)') . numf('tol[disc]', $TL['disc'] ?? 0, 'Reducere pentru cantitatea livrată în plus (%)', 'Necompletat sau 0: scriem doar „cu reducere”, fără procent.')
    . numf('c[printKg]', $C['printKg'] ?? 0, 'Folie la rolă: tipar, lei / kg / culoare', 'Valoare de test: completează tariful real.') . '</div>'
    . '<h4>Reduceri pe trepte de cantitate</h4><p class="hint">Câte un procent pentru fiecare cantitate din tabelul produsului, în aceeași ordine (ex.: 0, 2, 4, 6, 8). Se aplică peste prețul calculat.</p><table class="t resp"><tr><th>Produs</th><th>Cantitățile</th><th>Reduceri (%)</th></tr>';
  foreach($C['products'] as $id => $p) $pol .= '<tr><td data-l="Produs">' . h($p['n']) . '</td><td data-l="Cantitățile" class="mut">' . h(implode(' · ', array_map('ni', $p['tiers']))) . ' ' . (($p['unit'] ?? '') === 'kg' ? 'kg' : 'buc') . '</td><td data-l="Reduceri (%)"><input name="prod[' . $id . '][tierDisc]" value="' . h(implode(', ', array_map(fn($v) => rtrim(rtrim(number_format((float)$v, 2, '.', ''), '0'), '.'), array_pad((array)($p['tierDisc'] ?? []), count($p['tiers']), 0)))) . '" class="md"></td></tr>';
  $pol .= '</table></div>';
  $html .= '<form method="post">' . tok() . '' . $pol . '<div class="g2"><div class="col"><div class="card"><h3>Materiale</h3><table class="t resp"><tr><th>Material</th><th>Gama</th><th>lei/kg</th><th>Densitate</th><th>% reciclat</th></tr>';
  foreach($C['mats'] as $id => $m) $html .= '<tr><td data-l="Material"><input name="mat[' . $id . '][n]" value="' . h($m['n']) . '"></td><td data-l="Gama">' . h($m['g']) . '</td><td data-l="lei/kg"><input name="mat[' . $id . '][kg]" value="' . h($m['kg']) . '" class="sm" inputmode="decimal"></td><td data-l="Densitate"><input name="mat[' . $id . '][dens]" value="' . h($m['dens']) . '" class="sm" inputmode="decimal"></td><td data-l="% reciclat">' . (isset($m['rec']) ? '<input name="mat[' . $id . '][rec]" value="' . h($m['rec']) . '" class="sm">' : '—') . '</td></tr>';
  $html .= '</table><div class="grid">' . numf('c[scrap]', $C['scrap'], 'Pierderi material (%)') . numf('c[colorFilm]', $C['colorFilm'], 'Folie colorată: supliment lei/kg') . numf('c[customFilmFix]', $C['customFilmFix'] ?? 0, 'Folie în altă culoare: cost fix pe comandă') . numf('c[tapeM]', $C['tapeM'] ?? 0, 'Bandă adezivă plic (lei/m)') . numf('c[thickStep]', $C['thickStep'] ?? 5, 'Pasul grosimii (µm)') . '</div></div>';
  $html .= '<div class="card"><h3>Confecție</h3><table class="t resp"><tr><th>Produs</th><th>lei / 1.000 buc (la folie: lei/kg)</th></tr>';
  foreach($C['products'] as $id => $p) $html .= '<tr><td data-l="Produs">' . h($p['n']) . '</td><td data-l="Confecție"><input name="prod[' . $id . '][conv]" value="' . h($p['conv']) . '" class="md" inputmode="decimal"></td></tr>';
  $html .= '</table>';
  foreach($C['products'] as $id => $p) if(!empty($p['vars'])) foreach($p['vars'] as $i => $vv) $html .= '<div class="grid">' . numf("prod[$id][vars][$i][add]", $vv['add'] ?? 0, $p['n'] . ', ' . $vv['n'] . ': cost în plus (lei / 1.000 buc)') . '</div>';
  $IL = $C['inline'] ?? ['on' => 0, 'maxInks' => 1, 'per1000' => 0, 'setup' => 0];
  $html .= '</div><div class="card"><h3>Tipar continuu (în linie)</h3><p class="hint">Pentru produsele tipărite direct pe extruder (sacii menajeri), până la numărul de culori de mai jos. Valorile livrate sunt de test: completează tarifele reale.</p><div class="grid"><label><input type="hidden" name="inline[on]" value="0"><input type="checkbox" name="inline[on]" value="1"' . (!empty($IL['on']) ? ' checked' : '') . '> Activ</label>' . numf('inline[maxInks]', $IL['maxInks'] ?? 1, 'Culori maxime') . numf('inline[per1000]', $IL['per1000'] ?? 0, 'Tipar: lei / 1.000 buc.') . numf('inline[setup]', $IL['setup'] ?? 0, 'Cost fix pe comandă (lei)') . '</div>';          // cardul îl închide rândul următor
  $html .= '</div><div class="card"><h3>Tipar și clișee</h3><div class="grid">' . numf('c[printInk]', $C['printInk'], 'Tipar: lei / 1.000 buc / culoare') . numf('c[halftone]', $C['halftone'], 'Supliment rastru (%)') . numf('c[prepress]', $C['prepress'], 'Pregătire tipar (lei / lucrare)') . numf('c[setupInk]', $C['setupInk'], 'Reglaj mașină (lei / culoare)') . numf('c[newInk]', $C['newInk'], 'Cerneală nouă amestecată (lei)') . numf('c[plateCm2]', $C['plateCm2'], 'Clișeu: lei / cm²') . numf('c[plateMin]', $C['plateMin'], 'Clișeu: minim (lei)') . numf('c[plateMargin]', $C['plateMargin'], 'Clișeu: margine (mm)') . '</div><h4>Verso</h4><div class="grid">' . numf('verso[printInk]', $V['printInk'] ?? 0, 'Tipar verso: lei / 1.000 buc / culoare') . numf('verso[setupInk]', $V['setupInk'] ?? 0, 'Reglaj verso (lei / culoare)') . numf('verso[fix]', $V['fix'] ?? 0, 'Supliment fix verso (lei / lucrare)') . numf('verso[per1000]', $V['per1000'] ?? 0, 'Supliment verso (lei / 1.000 buc)') . '</div></div></div>';
  $html .= '<div class="col"><div class="card"><h3>Adaos, reduceri, TVA</h3><div class="grid">' . numf('c[margin]', $C['margin'], 'Adaos pe costurile variabile (%)') . numf('c[marginFix]', $C['marginFix'], 'Adaos pe costurile fixe (%)') . numf('c[btdPct]', $C['btdPct'], 'Reducere pentru chenarul Bags to Door (%)') . numf('c[vat]', $C['vat'], 'TVA (%)') . numf('c[offerDays]', $C['offerDays'], 'Prețul e garantat (zile)') . fld('c[lead]', $C['lead'], 'Termen de execuție (text afișat)') . '</div><p class="hint">Reducerile pentru distribuitori se pun în pagina Distribuitori, iar codurile în pagina Coduri.</p></div>';
  $html .= '<div class="card"><h3>Livrare</h3><div class="grid">' . numf('ship[fanBase]', $C['ship']['fanBase'], 'FAN: tarif de bază (lei)') . numf('ship[fanKg]', $C['ship']['fanKg'], 'FAN: lei / kg') . numf('ship[fanMaxKg]', $C['ship']['fanMaxKg'], 'FAN: greutate maximă (kg)') . numf('ship[pallex]', $C['ship']['pallex'], 'Palet Pallex (lei / palet)') . numf('ship[palletKg]', $C['ship']['palletKg'], 'Kg pe palet') . '</div><p class="hint">Dacă FAN Courier e conectat în Setări, tariful de curier vine direct de la FAN; formula rămâne rezervă.</p></div>';
  $html .= '<div class="card"><h3>Tehnic</h3><div class="grid">' . numf('c[stations]', $C['stations'], 'Stații de culoare pe mașină') . numf('c[plateT]', $C['plateT'], 'Grosime clișeu (mm)') . numf('c[mylar]', $C['mylar'], 'Grosime mylar (mm)') . numf('c[repeat]', $C['repeat'], 'Raport de tipar (mm)') . numf('c[lpi]', $C['lpi'], 'Rastru (lpi)') . numf('c[minDot]', $C['minDot'], 'Punct minim (%)') . '</div><h4>Toleranțe pentru fișiere</h4><div class="grid">' . numf('c[minDpi]', $C['minDpi'] ?? 300, 'Rezoluție minimă imagini (dpi)', 'nu sub 300') . numf('c[minLine]', $C['minLine'] ?? 0.25, 'Linie minimă (mm)') . numf('c[minTextH]', $C['minTextH'] ?? 1.8, 'Literă minimă (mm)') . '</div></div>';
  $html .= '<div class="card"><h3>Textele legale de pe sacoșe</h3><p class="hint">{g} = grosimea în microni, {r} = procentul de material reciclat.</p>';
  foreach(['virgin' => 'Material virgin', 'reciclat' => 'Material reciclat', 'comp' => 'Compostabil', 'export' => 'Sacoșe sub 50 µm (export)'] as $k => $l) $html .= '<label class="full">' . $l . '<textarea name="legal[' . $k . ']" rows="3">' . h($C['legal'][$k] ?? '') . '</textarea></label>';
  $html .= '<details><summary>Cernelurile din paletă (avansat, JSON)</summary><textarea name="inks" rows="10" class="mono">' . h(json_encode($C['inks'], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)) . '</textarea></details></div></div></div>';
  $html .= '<div class="savebar"><button class="b r" name="save_prices" value="1">Salvează prețurile</button><button class="b" name="reset_prices" value="1" onclick="return confirm(\'Revii la prețurile și produsele implicite? Modificările tale se pierd.\')">Revino la valorile implicite</button></div></form>';
  page('Prețuri și formule', $html);
}

/* ---------- galeria de modele: colecțiile pe produs, codurile ascunse, modelele Electric (SVG curățat) ---------- */
function tplCfg(): array { $C = cfg(); return array_merge(['on' => 1, 'off' => ['c:plic', 'c:maieu', 'c:banana', 'c:sac', 'c:menajer', 'c:snur'], 'hide' => [], 'own' => []], (array)($C['tpl'] ?? [])); }
function homeCfg(): array { $C = cfg(); return array_merge(['h1a' => 'Tu îl creezi.', 'h1b' => 'Noi îl fabricăm.', 'sub' => 'Îl tipărim în fabrica noastră din Vrancea.', 'cats' => [], 'ideas' => [], 'igrp' => []], (array)($C['home'] ?? [])); }
/* codul unui șablon (ca în galerie: A2-SM-0012 ilustrat, SM-001 siglă, E… șablon Electric) → cheia din aplicație */
function tplKey(string $v): string { $v = strtoupper(trim($v)); if(preg_match('/^[MCO]:/', $v)) $v = substr($v, 2);
  if(preg_match('/^A2-[A-Z]{2}-\d{4}$/', $v)) return 'm:' . $v; if(preg_match('/^[A-Z]{2}-\d{3}$/', $v)) return 'c:' . $v; if(preg_match('/^E[0-9A-Z]{3,20}$/', $v)) return 'o:' . $v; return ''; }
function tplSave(array $T): void { $o = json_decode((string)kv('cfg', ''), true) ?: []; $o['tpl'] = $T; kvSet('cfg', json_encode($o, JSON_UNESCAPED_UNICODE)); logLine('Galeria de modele: setări salvate'); }
/* SVG-ul încărcat: doar forme vectoriale; fără scripturi, evenimente, obiecte străine, imagini, stiluri sau legături externe */
function svgClean(string $svg): array {
  if(strlen($svg) > 400000) return [null, 'Fișierul are peste 400 KB. Simplifică grafica sau exportă fără imagini incluse.'];
  $prev = libxml_use_internal_errors(true); $d = new DOMDocument();
  $ok = $d->loadXML($svg, LIBXML_NONET); libxml_use_internal_errors($prev);
  if(!$ok || !$d->documentElement || strtolower($d->documentElement->localName) !== 'svg') return [null, 'Fișierul nu este un SVG valid.'];
  $bad = ['script','foreignobject','iframe','object','embed','audio','video','image','style','a','animate','set','animatemotion','animatetransform','handler','listener'];
  $x = new DOMXPath($d); $cols = [];
  foreach(iterator_to_array($x->query('//*')) as $el){ if(in_array(strtolower($el->localName), $bad, true) && $el->parentNode) $el->parentNode->removeChild($el); }
  foreach(iterator_to_array($x->query('//*')) as $el){
    foreach(iterator_to_array($el->attributes) as $a){ $n = strtolower($a->nodeName); $v = trim($a->nodeValue);
      if(str_starts_with($n, 'on') || ((str_ends_with($n, 'href')) && !str_starts_with($v, '#')) || preg_match('/url\(\s*[\'"]?\s*(?!#)/i', $v) || stripos($v, 'javascript:') !== false) $el->removeAttributeNode($a);
      elseif(in_array($n, ['fill','stroke'], true) && preg_match('/^#[0-9a-f]{6}$/i', $v)) $cols[strtolower($v)] = 1; }
  }
  $out = $d->saveXML($d->documentElement);
  if(!preg_match('/<(path|rect|circle|ellipse|polygon|polyline|line|text)\b/i', $out)) return [null, 'SVG-ul nu conține forme pe care să le putem tipări.'];
  return [$out, '', array_slice(array_keys($cols), 0, 8)];
}
if($tab === 'modele' && postOk()){
  $T = tplCfg(); $C = cfg(); $a = (string)($_POST['a'] ?? '');
  if($a === 'set'){
    $T['on'] = !empty($_POST['on']) ? 1 : 0; $off = [];
    foreach(array_keys($C['products']) as $p) foreach(['m','c'] as $src) if(isset($_POST['colf'][$src][$p]) && empty($_POST['col'][$src][$p])) $off[] = $src . ':' . $p;
    $T['off'] = $off;
    $T['hide'] = array_values(array_unique(array_filter(array_map(fn($v) => strtoupper(trim($v)), preg_split('/[\s,;]+/', (string)($_POST['hide'] ?? ''))), fn($v) => preg_match('/^(A2-)?[A-Z]{2}-\d{3,4}$|^E[0-9A-Z]+$/', $v))));
    tplSave($T); go('t=modele', 'Am salvat setările galeriei.');
  }
  if($a === 'add'){
    if(count($T['own']) >= 40) go('t=modele', 'Sunt deja 40 de modele Electric. Șterge unul înainte să adaugi altul.');
    $f = $_FILES['svg'] ?? null; if(!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) go('t=modele', 'Alege fișierul SVG al modelului.');
    [$svg, $err, $cols] = array_pad(svgClean((string)file_get_contents($f['tmp_name'])), 3, []);
    if(!$svg) go('t=modele', $err);
    $prods = array_values(array_intersect(array_keys($C['products']), (array)($_POST['prods'] ?? []))); if(!$prods) go('t=modele', 'Alege cel puțin un produs pe care se poate folosi modelul.');
    $tot = array_sum(array_map(fn($o) => strlen($o['svg'] ?? ''), $T['own'])) + strlen($svg); if($tot > 3000000) go('t=modele', 'Modelele Electric au împreună peste 3 MB. Șterge unul sau simplifică fișierul.');
    $T['own'][] = ['id' => 'E' . strtoupper(base_convert((string)now(), 10, 36)), 'n' => str($_POST['n'] ?? '', 40) ?: 'Model Electric', 'sector' => str($_POST['sector'] ?? '', 40) ?: 'Modele Electric', 'prods' => $prods,
      'scl' => round(max(.2, min(1, num($_POST['scl'] ?? 70)/100)), 3), 'centre' => round(max(.2, min(.9, num($_POST['centre'] ?? 55)/100)), 3), 'colors' => $cols, 'svg' => $svg];
    tplSave($T); go('t=modele', 'Am adăugat modelul în galerie.');
  }
  if($a === 'home' || $a === 'homereset'){
    $o = json_decode((string)kv('cfg', ''), true) ?: [];
    if($a === 'homereset'){ unset($o['home']); kvSet('cfg', json_encode($o, JSON_UNESCAPED_UNICODE)); logLine('Prima pagină: înapoi la valorile implicite'); go('t=modele', 'Prima pagină a revenit la textele și categoriile implicite.'); }
    $rows = []; $seen = [];
    foreach((array)($_POST['cat'] ?? []) as $i => $r){
      if(!is_array($r) || !empty($r['del'])) continue;
      $n = str($r['n'] ?? '', 30); if($n === '') continue;
      $id = strtolower(preg_replace('/[^a-z0-9]/i', '', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', str($r['id'] ?? '', 30) ?: $n) ?: '')) ?: 'cat';
      $id = substr($id, 0, 24); $b = $id; $k = 2; while(isset($seen[$id])) $id = $b . $k++; $seen[$id] = 1;
      $prod = isset($C['products'][$r['prod'] ?? '']) ? $r['prod'] : 'maieu';
      $secs = array_slice(array_values(array_filter(array_map(fn($v) => str($v, 40), explode(',', (string)($r['secs'] ?? ''))), fn($v) => $v !== '')), 0, 20);
      $col = preg_match('/^#[0-9a-f]{6}$/i', (string)($r['col'] ?? '')) ? strtolower($r['col']) : '';
      $rows[] = ['id' => $id, 'n' => $n, 'prod' => $prod, 'secs' => $secs, 'col' => $col, 'tk' => tplKey((string)($r['tk'] ?? '')), 'm' => !empty($r['m']) ? 1 : 0, 'on' => !empty($r['on']) ? 1 : 0, '_o' => (float)str_replace(',', '.', (string)($r['o'] ?? $i))];
      if(count($rows) >= 30) break;
    }
    usort($rows, fn($x, $y) => $x['_o'] <=> $y['_o']); foreach($rows as &$rr) unset($rr['_o']); unset($rr);
    // ideile de afaceri (secțiunea „Idei pentru fiecare afacere” și paginile publice afaceri.php?a=…)
    $ng = count((array)(homeCfg()['igrp'] ?? [])); $irows = []; $iseen = [];
    foreach((array)($_POST['idea'] ?? []) as $i => $r){
      if(!is_array($r) || !empty($r['del'])) continue;
      $n = str($r['n'] ?? '', 40); if($n === '') continue;
      $id = strtolower(preg_replace('/[^a-z0-9-]/i', '', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', preg_replace('/^i-/', '', str($r['id'] ?? '', 40)) ?: $n) ?: '')) ?: 'idee';
      $id = 'i-' . substr(trim($id, '-'), 0, 30); $b = $id; $k = 2; while(isset($iseen[$id])) $id = $b . $k++; $iseen[$id] = 1;
      $prod = isset($C['products'][$r['prod'] ?? '']) ? $r['prod'] : 'maieu';
      $secs = array_slice(array_values(array_filter(array_map(fn($v) => str($v, 40), explode(',', (string)($r['secs'] ?? ''))), fn($v) => $v !== '')), 0, 20);
      $irows[] = ['id' => $id, 'n' => $n, 'g' => max(0, min(max(0, $ng - 1), (int)($r['g'] ?? 0))), 'prod' => $prod, 'secs' => $secs, 'tk' => tplKey((string)($r['tk'] ?? '')), 'on' => !empty($r['on']) ? 1 : 0, '_o' => (float)str_replace(',', '.', (string)($r['o'] ?? $i))];
      if(count($irows) >= 120) break;
    }
    usort($irows, fn($x, $y) => $x['_o'] <=> $y['_o']); foreach($irows as &$rr) unset($rr['_o']); unset($rr);
    $o['home'] = ['h1a' => str($_POST['h1a'] ?? '', 40) ?: 'Tu îl creezi.', 'h1b' => str($_POST['h1b'] ?? '', 40) ?: 'Noi îl fabricăm.', 'sub' => str($_POST['sub'] ?? '', 90), 'cats' => $rows];
    if(isset($_POST['idea'])) $o['home']['ideas'] = $irows;
    kvSet('cfg', json_encode($o, JSON_UNESCAPED_UNICODE)); logLine('Prima pagină: texte, ' . count($rows) . ' categorii și ' . count($irows) . ' idei de afaceri salvate');
    go('t=modele', 'Am salvat prima pagină.');
  }
  if($a === 'del'){ $id = (string)($_POST['id'] ?? ''); $T['own'] = array_values(array_filter($T['own'], fn($o) => ($o['id'] ?? '') !== $id)); tplSave($T); go('t=modele', 'Am scos modelul din galerie.'); }
  go('t=modele');
}
if($tab === 'modele'){
  $T = tplCfg(); $C = cfg(); $con = ['plic','maieu','banana','sac','menajer','snur'];
  $html = '<div class="top"><h2>Șabloane</h2><span class="mut">Galeria de pe site: 7.942 de șabloane ilustrate (motorul Ambalab2, fără dubluri) și 600 de sigle, plus șabloanele voastre. Clientul pornește de la un șablon și îl editează.</span></div>';
  $html .= '<form method="post" class="card">' . tok() . '<input type="hidden" name="a" value="set"><label class="onl"><input type="checkbox" name="on" value="1"' . (!empty($T['on']) ? ' checked' : '') . '> Galeria de șabloane este vizibilă pe site</label>';
  $html .= '<table class="t"><tr><th>Produs</th><th>Șabloane ilustrate</th><th>Sigle (100)</th></tr>';
  foreach($C['products'] as $p => $P){ if(!in_array($P['kind'], ['plic','maieu','banana','sac','menajer','folie','coltar'], true)) continue;
    $html .= '<tr><td data-l="Produs">' . h($P['n']) . '</td><td data-l="Ilustrate"><input type="hidden" name="colf[m][' . h($p) . ']" value="1"><label class="onl"><input type="checkbox" name="col[m][' . h($p) . ']" value="1"' . (!in_array('m:' . $p, $T['off'], true) ? ' checked' : '') . '> afișate</label></td><td data-l="Sigle">'
      . (in_array($p, $con, true) ? '<input type="hidden" name="colf[c][' . h($p) . ']" value="1"><label class="onl"><input type="checkbox" name="col[c][' . h($p) . ']" value="1"' . (!in_array('c:' . $p, $T['off'], true) ? ' checked' : '') . '> afișate</label>' : '<span class="mut">—</span>') . '</td></tr>'; }
  $html .= '</table><label class="full">Coduri de șablon ascunse (de ex. A2-SM-0001, PC-001), separate cu virgulă<textarea name="hide" rows="2">' . h(implode(', ', $T['hide'])) . '</textarea></label><button class="btn">Salvează</button></form>';
  $H = homeCfg(); $pn = fn($p) => $C['products'][$p]['n'] ?? $p;
  $html .= '<form method="post" class="card">' . tok() . '<input type="hidden" name="a" value="home"><h3>Prima pagină</h3><p class="hint">Textele de sus, categoriile din „Pornește de la un șablon” și ideile de afaceri. Cardul deschide galeria pe domeniile categoriei; creionul pune pe ambalaj șablonul ales aici (sau, dacă e gol, un șablon ilustrat din acele domenii, pe folia cea mai apropiată de culoarea dată). Pozele sunt pentru cele 15 categorii inițiale; o categorie nouă apare cu șablonul desenat pe ambalaj.</p>'
    . '<div class="hgrid"><label>Primul rând<input name="h1a" maxlength="40" value="' . h($H['h1a']) . '"></label><label>Al doilea rând (violet)<input name="h1b" maxlength="40" value="' . h($H['h1b']) . '"></label><label>Textul de sub titlu<input name="sub" maxlength="90" value="' . h($H['sub']) . '"></label></div>'
    . '<table class="t hc resp"><tr><th>Ordine</th><th>Afișată</th><th>Pe telefon</th><th>Numele</th><th>Produsul</th><th>Domeniile (exact ca în galerie, cu virgulă)</th><th>Codul șablonului</th><th>Culoarea foliei</th><th>Scoate</th></tr>';
  $rowsH = array_values((array)$H['cats']); $rowsH[] = ['id' => '', 'n' => '', 'prod' => 'maieu', 'secs' => [], 'col' => '', 'tk' => '', 'm' => 0, 'on' => 1];
  foreach($rowsH as $i => $r){ $f = 'cat[' . $i . ']';
    $html .= '<tr><td data-l="Ordine"><input name="' . $f . '[o]" value="' . ($i + 1) . '" inputmode="numeric" class="sm"><input type="hidden" name="' . $f . '[id]" value="' . h($r['id'] ?? '') . '"></td>'
      . '<td data-l="Afișată"><input type="checkbox" name="' . $f . '[on]" value="1"' . (!empty($r['on']) ? ' checked' : '') . ' aria-label="Afișată"></td>'
      . '<td data-l="Pe telefon"><input type="checkbox" name="' . $f . '[m]" value="1"' . (!empty($r['m']) ? ' checked' : '') . ' aria-label="Pe telefon"></td>'
      . '<td data-l="Numele"><input name="' . $f . '[n]" maxlength="30" value="' . h($r['n'] ?? '') . '" placeholder="' . ($r['id'] === '' ? 'Categorie nouă' : '') . '"></td>'
      . '<td data-l="Produsul"><select name="' . $f . '[prod]">' . implode('', array_map(fn($p) => '<option value="' . h($p) . '"' . (($r['prod'] ?? '') === $p ? ' selected' : '') . '>' . h($pn($p)) . '</option>', array_keys($C['products']))) . '</select></td>'
      . '<td data-l="Domeniile"><input name="' . $f . '[secs]" value="' . h(implode(', ', (array)($r['secs'] ?? []))) . '" placeholder="toate domeniile"></td>'
      . '<td data-l="Codul șablonului"><input name="' . $f . '[tk]" value="' . h(preg_replace('/^[mco]:/', '', (string)($r['tk'] ?? ''))) . '" placeholder="automat" class="sm2"></td>'
      . '<td data-l="Culoarea foliei"><input type="color" name="' . $f . '[col]" value="' . h(($r['col'] ?? '') ?: '#ffffff') . '" aria-label="Culoarea foliei preferate"></td>'
      . '<td data-l="Scoate">' . (($r['id'] ?? '') !== '' ? '<input type="checkbox" name="' . $f . '[del]" value="1" aria-label="Scoate categoria">' : '') . '</td></tr>'; }
  $html .= '</table>';
  $G = array_values((array)($H['igrp'] ?? []));
  $html .= '<h3 style="margin-top:18px">Idei pentru fiecare afacere</h3><p class="hint">Secțiunea de pe prima pagină și paginile publice <b>afaceri.php?a=…</b> (pentru Google și pentru linkurile trimise pe Facebook, WhatsApp). Poza e a șablonului dat prin cod sau, dacă e gol, a unui șablon ilustrat din acele domenii, pe produsul ales. Grupa decide filtrul în care apare ideea.</p>'
    . '<table class="t hc resp"><tr><th>Ordine</th><th>Afișată</th><th>Numele afacerii</th><th>Grupa</th><th>Produsul din poză</th><th>Domeniile (exact ca în galerie, cu virgulă)</th><th>Codul șablonului</th><th>Scoate</th></tr>';
  $rowsI = array_values((array)$H['ideas']); $rowsI[] = ['id' => '', 'n' => '', 'g' => 0, 'prod' => 'maieu', 'secs' => [], 'tk' => '', 'on' => 1];
  foreach($rowsI as $i => $r){ $f = 'idea[' . $i . ']';
    $html .= '<tr><td data-l="Ordine"><input name="' . $f . '[o]" value="' . ($i + 1) . '" inputmode="numeric" class="sm"><input type="hidden" name="' . $f . '[id]" value="' . h($r['id'] ?? '') . '"></td>'
      . '<td data-l="Afișată"><input type="checkbox" name="' . $f . '[on]" value="1"' . (!empty($r['on']) ? ' checked' : '') . ' aria-label="Afișată"></td>'
      . '<td data-l="Numele afacerii"><input name="' . $f . '[n]" maxlength="40" value="' . h($r['n'] ?? '') . '" placeholder="' . (($r['id'] ?? '') === '' ? 'Idee nouă' : '') . '"></td>'
      . '<td data-l="Grupa"><select name="' . $f . '[g]">' . implode('', array_map(fn($gi) => '<option value="' . $gi . '"' . ((int)($r['g'] ?? 0) === $gi ? ' selected' : '') . '>' . h($G[$gi]) . '</option>', array_keys($G))) . '</select></td>'
      . '<td data-l="Produsul din poză"><select name="' . $f . '[prod]">' . implode('', array_map(fn($p) => '<option value="' . h($p) . '"' . (($r['prod'] ?? '') === $p ? ' selected' : '') . '>' . h($pn($p)) . '</option>', array_keys($C['products']))) . '</select></td>'
      . '<td data-l="Domeniile"><input name="' . $f . '[secs]" value="' . h(implode(', ', (array)($r['secs'] ?? []))) . '" placeholder="domeniile din galerie"></td>'
      . '<td data-l="Codul șablonului"><input name="' . $f . '[tk]" value="' . h(preg_replace('/^[mco]:/', '', (string)($r['tk'] ?? ''))) . '" placeholder="automat" class="sm2"></td>'
      . '<td data-l="Scoate">' . (($r['id'] ?? '') !== '' ? '<input type="checkbox" name="' . $f . '[del]" value="1" aria-label="Scoate ideea">' : '') . '</td></tr>'; }
  $html .= '</table><div class="row2"><button class="btn">Salvează prima pagină</button><button class="btn ghost" name="a" value="homereset" onclick="return confirm(\'Revii la textele și categoriile implicite ale primei pagini?\')">Revino la categoriile implicite</button></div></form>';
  $html .= '<form method="post" enctype="multipart/form-data" class="card">' . tok() . '<input type="hidden" name="a" value="add"><h3>Adaugă un model Electric (SVG)</h3><p class="hint">Grafică vectorială, fără imagini incluse, cel mult 400 KB. Culorile se potrivesc la cernelurile voastre; clientul îl mută, îl mărește și îi schimbă culorile.</p>'
    . '<div class="grid"><label>Numele modelului<input name="n" maxlength="40"></label><label>Domeniul<input name="sector" maxlength="40" placeholder="Modele Electric"></label>' . numf('scl', 70, 'Lățimea pe ambalaj (%)') . numf('centre', 55, 'Centrul pe înălțime (%)') . '</div>'
    . '<h4>Pe ce produse</h4><div class="checks">' . implode('', array_map(fn($p) => '<label class="onl"><input type="checkbox" name="prods[]" value="' . h($p) . '"> ' . h($C['products'][$p]['n']) . '</label>', array_keys($C['products']))) . '</div>'
    . '<label class="full">Fișierul SVG<input type="file" name="svg" accept=".svg,image/svg+xml" required></label><button class="btn">Adaugă în galerie</button></form>';
  if($T['own']){
    $html .= '<div class="card"><h3>Modelele Electric din galerie (' . count($T['own']) . ')</h3><div class="owng">';
    foreach($T['own'] as $o) $html .= '<div class="ownc"><img alt="" src="data:image/svg+xml;base64,' . base64_encode($o['svg']) . '"><b>' . h($o['n']) . '</b><small class="mut">' . h($o['sector']) . ' · ' . h(implode(', ', array_map(fn($p) => $C['products'][$p]['n'] ?? $p, $o['prods']))) . '</small><form method="post" onsubmit="return confirm(\'Scoți modelul din galerie?\')">' . tok() . '<input type="hidden" name="a" value="del"><input type="hidden" name="id" value="' . h($o['id']) . '"><button class="btn sm">Scoate</button></form></div>';
    $html .= '</div></div>';
  }
  page('Șabloane', $html . '<style>.hc input:not([type=checkbox]):not([type=color]),.hc select{min-width:0;width:100%}.hc td input.sm{width:56px!important}.hc td input.sm2{width:130px!important}.hc td:nth-child(2),.hc td:nth-child(3),.hc td:nth-child(9){text-align:center}.hgrid{display:grid;grid-template-columns:1fr 1fr 2fr;gap:10px}.hgrid input{width:100%}@media (max-width:760px){.hgrid{grid-template-columns:1fr}}.row2{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.owng{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.ownc{display:grid;gap:4px;border:1px solid #e2e3e6;border-radius:10px;padding:8px}.ownc img{width:100%;aspect-ratio:1;object-fit:contain;background:#f5f5f6;border-radius:6px}</style>');
}

if($tab === 'coduri'){
  $C = cfg(); $list = codeList(); $ed = null; $code = (string)($_GET['code'] ?? '');
  if($code !== '' && $code !== 'nou') foreach($list as $c) if($c['code'] === codeNorm($code)) $ed = $c;
  $html = '<div class="top"><h2>Coduri de reducere și de recomandare</h2><a class="b r" href="?t=coduri&code=nou">Cod nou</a></div><div class="card"><table class="t resp"><tr><th>Cod</th><th>Reducere</th><th>Valabil</th><th class="r">Folosit</th><th class="r">Vânzări</th><th class="r">Reduceri date</th><th>Recomandat de</th><th class="r">Comision</th><th>Stare</th></tr>';
  foreach($list as $c){
    $val = ($c['from'] ? date('d.m.Y', (int)strtotime($c['from'])) : 'oricând') . ' – ' . ($c['to'] ? date('d.m.Y', (int)strtotime($c['to'])) : 'fără sfârșit');
    $html .= '<tr onclick="location=\'?t=coduri&code=' . rawurlencode($c['code']) . '\'" class="clk"><td data-l="Cod"><b>' . h($c['code']) . '</b>' . ($c['note'] ? '<div class="mut">' . h($c['note']) . '</div>' : '') . '</td><td data-l="Reducere">' . h(codeLabel($c)) . ($c['minNet'] > 0 ? '<div class="mut">peste ' . nf($c['minNet']) . ' lei</div>' : '') . '</td><td data-l="Valabil">' . h($val) . '</td><td data-l="Folosit" class="r">' . $c['uses'] . ($c['maxUses'] ? ' / ' . $c['maxUses'] : '') . '</td><td data-l="Vânzări" class="r">' . nf($c['stats']['net']) . '</td><td data-l="Reduceri date" class="r">' . nf($c['stats']['disc']) . '</td><td data-l="Recomandat de">' . h($c['ref']['name'] ?: '—') . '</td><td data-l="Comision" class="r">' . ($c['ref']['pct'] > 0 ? nf($c['stats']['comm']) . ' lei<div class="mut">' . nf($c['ref']['pct'], 1) . '%</div>' : '—') . '</td><td data-l="Stare">' . ($c['on'] ? '<span class="pill g">activ</span>' : '<span class="pill n">oprit</span>') . '</td></tr>';
  }
  if(!$list) $html .= '<tr><td colspan="9" class="mut">Încă nu ai coduri. Creează unul: clientul îl scrie la comandă și primește reducerea.</td></tr>';
  $html .= '</table><p class="hint">Vânzările sunt valoarea produselor fără TVA, înainte de reducere. Comisionul se calculează din valoarea după reducere. Un cod se numără când comanda devine fermă: imediat la plata prin OP sau la termen, după plată la card.</p></div>';
  if($ed || $code === 'nou'){
    $c = $ed ?: ['code' => '', 'uses' => 0] + codeDefaults();
    $html .= '<form method="post" class="card">' . tok() . '<input type="hidden" name="old" value="' . h($c['code']) . '"><h3>' . ($ed ? 'Codul ' . h($c['code']) : 'Cod nou') . '</h3><div class="grid">'
      . fld('code', $c['code'], 'Codul (litere, cifre, - și _)', 'text', 'required maxlength="40" style="text-transform:uppercase"')
      . '<label>Tip<select name="c[type]"><option value="pct"' . ($c['type'] === 'pct' ? ' selected' : '') . '>Procent din produse</option><option value="fix"' . ($c['type'] === 'fix' ? ' selected' : '') . '>Sumă fixă (lei, fără TVA)</option></select></label>'
      . numf('c[value]', $c['value'], 'Valoarea reducerii') . fld('c[from]', $c['from'], 'Valabil de la', 'date') . fld('c[to]', $c['to'], 'Valabil până la (inclusiv)', 'date') . numf('c[maxUses]', $c['maxUses'], 'Folosiri maxime (0 = nelimitat)') . numf('c[minNet]', $c['minNet'], 'Comandă minimă (lei, fără TVA)') . '</div>'
      . '<div class="checks"><label class="onl"><input type="checkbox" name="c[on]" value="1"' . ($c['on'] ? ' checked' : '') . '> activ</label><label class="onl"><input type="checkbox" name="c[perEmail]" value="1"' . ($c['perEmail'] ? ' checked' : '') . '> o singură dată pe client (e-mail)</label><label class="onl"><input type="checkbox" name="c[dist]" value="1"' . ($c['dist'] ? ' checked' : '') . '> se poate folosi și peste prețul de distribuitor</label></div>'
      . '<h4>Se aplică la</h4><div class="checks">' . implode('', array_map(fn($k) => '<label class="onl"><input type="checkbox" name="c[prods][]" value="' . h($k) . '"' . (in_array($k, $c['prods'], true) ? ' checked' : '') . '> ' . h($C['products'][$k]['n']) . '</label>', array_keys($C['products']))) . '</div><p class="hint">Nimic bifat = toate produsele.</p>'
      . '<h4>Recomandare (opțional)</h4><div class="grid">' . fld('c[ref][name]', $c['ref']['name'], 'Recomandat de') . fld('c[ref][mail]', $c['ref']['mail'], 'E-mail', 'email') . fld('c[ref][tel]', $c['ref']['tel'], 'Telefon') . numf('c[ref][pct]', $c['ref']['pct'], 'Comision (% din vânzări)') . '</div>'
      . '<label class="full">Notă internă<input name="c[note]" value="' . h($c['note']) . '"></label><div class="savebar"><button class="b r" name="save_code" value="1">Salvează codul</button>' . ($ed ? '<button class="b" name="del_code" value="1" formnovalidate onclick="return confirm(\'Ștergi codul? Comenzile făcute cu el rămân.\')">Șterge</button>' : '') . '<a class="b" href="?t=coduri">Închide</a></div></form>';
  }
  page('Coduri', $html);
}

if($tab === 'distribuitori'){
  $list = distList(); $sel = (string)($_GET['d'] ?? ''); $ed = null;
  foreach($list as $d) if((string)$d['id'] === $sel) $ed = $d;
  $html = '<div class="top"><h2>Distribuitori</h2><a class="b r" href="?t=distribuitori&d=nou">Distribuitor nou</a><span class="mut">Se autentifică în designer cu e-mailul și parola de aici și văd prețurile lor.</span></div><div class="card"><table class="t resp"><tr><th>Firma</th><th>E-mail</th><th>Preț</th><th>Plată</th><th class="r">De încasat</th><th>Stare</th></tr>';
  foreach($list as $d){ $open = distOpen($d['id']);
    $html .= '<tr class="clk" onclick="location=\'?t=distribuitori&d=' . $d['id'] . '\'"><td data-l="Firma"><b>' . h($d['firma'] ?: '—') . '</b><div class="mut">' . h($d['nume']) . '</div></td><td data-l="E-mail">' . h($d['email']) . (!$d['hasPass'] ? '<div class="err">fără parolă</div>' : '') . '</td><td data-l="Preț">' . ($d['disc'] ? '−' . nf($d['disc']) . '% din public' : '') . ($d['margin'] !== null || $d['marginFix'] !== null ? '<div class="mut">adaos propriu ' . ($d['margin'] !== null ? nf($d['margin'], 1) . '%' : 'standard') . ' / ' . ($d['marginFix'] !== null ? nf($d['marginFix'], 1) . '%' : 'standard') . '</div>' : (!$d['disc'] ? 'preț public' : '')) . '</td><td data-l="Plată">' . h(implode(', ', array_map(fn($m) => ['card' => 'card', 'op' => 'OP în avans', 'termen' => 'termen ' . $d['termDays'] . ' zile'][$m], $d['pay']))) . '</td><td data-l="De încasat" class="r">' . nf($open) . ($d['limit'] > 0 ? '<div class="mut">din ' . nf($d['limit']) . '</div>' : '') . '</td><td data-l="Stare">' . ($d['on'] ? '<span class="pill g">activ</span>' : '<span class="pill n">suspendat</span>') . '</td></tr>'; }
  if(!$list) $html .= '<tr><td colspan="6" class="mut">Încă nu ai distribuitori în designer.</td></tr>';
  $html .= '</table></div>';
  if($ed || $sel === 'nou'){
    $d = $ed ?: ['id' => 0, 'email' => '', 'hasPass' => false] + distDefaults();
    $ck = fn($m, $l) => '<label class="onl"><input type="checkbox" name="d[pay][]" value="' . $m . '"' . (in_array($m, $d['pay'], true) ? ' checked' : '') . '> ' . $l . '</label>';
    $html .= '<div class="g2"><form method="post" class="card">' . tok() . '<input type="hidden" name="id" value="' . (int)$d['id'] . '"><h3>' . ($ed ? h($d['firma'] ?: $d['email']) : 'Distribuitor nou') . '</h3><div class="grid">'
      . fld('d[firma]', $d['firma'], 'Firma') . fld('d[cui]', $d['cui'], 'CUI') . fld('d[nume]', $d['nume'], 'Persoana de contact') . fld('d[tel]', $d['tel'], 'Telefon') . '</div><label class="full">Adresa (pentru livrare și proformă)<input name="d[adr]" value="' . h($d['adr']) . '"></label>'
      . '<h4>Autentificare</h4><div class="grid">' . fld('email', $d['email'], 'E-mail (cu el intră în cont)', 'email', 'required') . '<label>Parolă nouă<input name="pass" type="text" autocomplete="off" placeholder="' . ($d['hasPass'] ? 'gol = rămâne la fel' : 'minim 8 caractere') . '"></label></div><label class="onl"><input type="checkbox" name="gen" value="1"> generează o parolă nouă (o vezi o singură dată, după salvare)</label>'
      . '<h4>Prețul</h4><div class="grid">' . numf('d[disc]', $d['disc'], 'Reducere din prețul public (%)') . numf('d[margin]', $d['margin'] ?? '', 'Adaos variabil propriu (%)', 'gol = cel standard') . numf('d[marginFix]', $d['marginFix'] ?? '', 'Adaos fix propriu (%)', 'gol = cel standard') . '</div>'
      . '<h4>Plata</h4><div class="checks">' . $ck('card', 'card bancar') . $ck('op', 'ordin de plată în avans (proformă)') . $ck('termen', 'ordin de plată la termen') . '</div><div class="grid">' . numf('d[termDays]', $d['termDays'], 'Termen de plată (zile)') . numf('d[limit]', $d['limit'], 'Plafon de credit (lei, 0 = fără plafon)') . '</div>'
      . '<label class="full">Note interne<textarea name="d[note]" rows="2">' . h($d['note']) . '</textarea></label><label class="onl"><input type="checkbox" name="d[on]" value="1"' . ($d['on'] ? ' checked' : '') . '> cont activ</label>'
      . '<div class="savebar"><button class="b r" name="save_dist" value="1">Salvează</button>' . ($ed ? '<button class="b" name="del_dist" value="1" formnovalidate onclick="return confirm(\'Ștergi distribuitorul? Comenzile lui rămân.\')">Șterge</button>' : '') . '<a class="b" href="?t=distribuitori">Închide</a></div></form>';
    if($ed){
      $s = db()->prepare('SELECT data FROM eld_orders WHERE dist_id = ? ORDER BY n DESC LIMIT 100'); $s->execute([$ed['id']]);
      $html .= '<div class="card"><h3>Comenzile lui</h3><table class="t resp"><tr><th>Nr.</th><th>Data</th><th class="r">Total</th><th>Plată</th><th>Stare</th></tr>';
      $any = false; foreach($s->fetchAll() as $r){ $o = json_decode($r['data'], true); $any = true; $html .= '<tr class="clk" onclick="location=\'?n=' . $o['n'] . '\'"><td data-l="Nr."><b>' . h($o['id']) . '</b></td><td data-l="Data">' . date('d.m.Y', (int)($o['created']/1000)) . '</td><td data-l="Total" class="r">' . nf($o['price']['total']) . '</td><td data-l="Plată">' . h(payShort($o)) . '</td><td data-l="Stare">' . pill($o['status']) . '</td></tr>'; }
      if(!$any) $html .= '<tr><td colspan="5" class="mut">Nicio comandă încă.</td></tr>';
      $html .= '</table><p class="hint">De încasat la termen: <b>' . nf(distOpen($ed['id'])) . ' lei</b>' . ($ed['limit'] > 0 ? ' din plafonul de ' . nf($ed['limit']) . ' lei' : '') . '.</p></div>';
    }
    $html .= '</div>';
  }
  page('Distribuitori', $html);
}

if($tab === 'chenar'){
  $C = cfg(); $tok = tok();
  $legal = str_replace(['{g}', '{r}'], ['50', '80'], $C['legal']['virgin'] ?? '');
  $html = '<div class="top"><h2>Chenarul Bags to Door și banda legală</h2><span class="mut">Se pune jos, pe fața ambalajului. Se redimensionează singur după lățime și apare la fel pentru toți clienții.</span></div>
  <div class="g2 cz"><div class="card"><div class="row wrap" style="margin:0 0 8px"><div class="seg" id="czTpl"><button type="button" data-t="btd" class="on">Chenar Bags to Door</button><button type="button" data-t="legal">Banda legală</button></div>
  <label class="inl">Lățime ambalaj <input type="range" id="czW" min="180" max="1000" value="320"> <b id="czWv">320 mm</b></label></div>
  <div id="czPrev" class="czprev"></div><p class="hint">Trage elementele cu mouse-ul ca să le muți. Unitățile sunt fracții din înălțimea chenarului, așa că totul crește și scade odată cu ambalajul.</p>
  <div class="czw"><span>Exemple:</span><button type="button" class="b" data-w="180">Plic 180</button><button type="button" class="b" data-w="320">Maieu 320</button><button type="button" class="b" data-w="400">Banană 400</button><button type="button" class="b" data-w="600">Sac 600</button><button type="button" class="b" data-w="900">Sac 900</button></div></div>
  <div class="card"><h3>Chenarul</h3><div class="grid" id="czFrame"></div><h3 style="margin-top:12px">Elementele</h3><div id="czItems"></div></div></div>
  <form method="post" id="czForm">' . $tok . '<input type="hidden" name="cartus" id="czData"><div class="savebar"><button class="b r" name="save_cartus" value="1">Salvează chenarul</button><button class="b" name="reset_cartus" value="1" onclick="return confirm(\'Revii la chenarul implicit?\')">Revino la implicit</button></div></form>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&display=swap">
  <script src="../assets/cartus.js"></script>
  <script>window.CZ_SAVED = ' . json_encode($C['cartus'] ?? null, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) . '; window.CZ_LEGAL = ' . json_encode($legal, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) . ';</script>
  <script src="../assets/cartus-admin.js"></script>';
  page('Chenar', $html);
}

if($tab === 'setari'){
  $s = settings(); $tok = tok();
  $pw = fn($k, $l) => '<label>' . h($l) . '<input type="password" name="s[' . $k . ']" placeholder="' . ($s[$k] ? '•••••• (salvată; lasă gol ca s-o păstrezi)' : 'necompletată') . '" autocomplete="new-password"></label>';
  $html = '<div class="top"><h2>Setări</h2></div><form method="post">' . $tok . '<div class="g2"><div class="col">';
  $html .= '<div class="card"><h3>Metodele de plată</h3><h4>Pentru clienții obișnuiți</h4><div class="checks"><label class="onl"><input type="checkbox" name="s[payPublic][]" value="card"' . (in_array('card', (array)$s['payPublic'], true) ? ' checked' : '') . '> card bancar (dacă e conectat un procesator)</label><label class="onl"><input type="checkbox" name="s[payPublic][]" value="op"' . (in_array('op', (array)$s['payPublic'], true) ? ' checked' : '') . '> ordin de plată, cu factură proformă</label></div><p class="hint">Distribuitorii au metodele lor, din pagina Distribuitori. Plata la termen există doar pentru distribuitori.</p>';
  $html .= '<h4>Procesatorul de carduri</h4><div class="radios">';
  foreach(['transfer' => 'Fără card (doar ordin de plată)', 'stripe' => 'Stripe', 'btpay' => 'Banca Transilvania (iPay)'] as $k => $l) $html .= '<label class="rad"><input type="radio" name="s[pay]" value="' . $k . '"' . ($s['pay'] === $k ? ' checked' : '') . '> ' . h($l) . '</label>';
  $html .= '</div><details' . ($s['pay'] === 'stripe' ? ' open' : '') . '><summary>Stripe</summary>' . $pw('stripeSecret', 'Cheia secretă (sk_live_… sau sk_test_…)') . $pw('stripeWebhook', 'Secretul webhook (whsec_…)') . '<p class="hint">Adresa webhook de pus în Stripe, pentru evenimentul checkout.session.completed:<br><code>' . h(apiUrl('/pay/stripe-webhook')) . '</code></p></details>';
  $html .= '<details' . ($s['pay'] === 'btpay' ? ' open' : '') . '><summary>BT iPay</summary>' . fld('s[btUser]', $s['btUser'], 'Utilizator API') . $pw('btPass', 'Parola API') . '<label class="rad"><input type="checkbox" name="s[btSandbox]" value="1"' . ($s['btSandbox'] ? ' checked' : '') . '> Mediu de test (sandbox)</label></details></div>';
  $html .= '<div class="card"><h3>Firma, pe factura proformă</h3><div class="grid">' . fld('s[firmaNume]', $s['firmaNume'], 'Denumire') . fld('s[firmaCui]', $s['firmaCui'], 'CUI') . fld('s[firmaRegCom]', $s['firmaRegCom'], 'Nr. Reg. Com.') . fld('s[firmaTel]', $s['firmaTel'], 'Telefon') . fld('s[firmaMail]', $s['firmaMail'], 'E-mail') . fld('s[firmaBanca]', $s['firmaBanca'], 'Banca') . '</div><label class="full">Adresa<input name="s[firmaAdresa]" value="' . h($s['firmaAdresa']) . '"></label><label class="full">IBAN<input name="s[firmaIban]" value="' . h($s['firmaIban']) . '" placeholder="RO.. .... .... .... .... ...."></label><div class="grid">' . numf('s[opDays]', $s['opDays'], 'Proforma e valabilă (zile lucrătoare)') . '</div><label class="full">Text suplimentar în e-mailul cu proforma (opțional)<textarea name="s[bankText]" rows="2">' . h($s['bankText']) . '</textarea></label></div>';
  $html .= '<div class="card"><h3>FAN Courier</h3><div class="grid">' . fld('s[fanUser]', $s['fanUser'], 'Utilizator') . $pw('fanPass', 'Parola') . fld('s[fanClient]', $s['fanClient'], 'Client ID') . fld('s[fanService]', $s['fanService'], 'Serviciu') . '</div><label class="rad"><input type="checkbox" name="s[fanAuto]" value="1"' . ($s['fanAuto'] ? ' checked' : '') . '> Generează AWB automat când comanda trece în „Expediată”</label></div></div>';
  $html .= '<div class="col"><div class="card"><h3>E-mail</h3><div class="grid">' . fld('s[smtpHost]', $s['smtpHost'], 'Server SMTP (gol = mail() al serverului)') . fld('s[smtpPort]', $s['smtpPort'], 'Port', 'number') . '<label>Securitate<select name="s[smtpSecure]">' . implode('', array_map(fn($k) => '<option' . ($s['smtpSecure'] === $k ? ' selected' : '') . '>' . $k . '</option>', ['tls', 'ssl', 'none'])) . '</select></label>' . fld('s[smtpUser]', $s['smtpUser'], 'Utilizator SMTP') . $pw('smtpPass', 'Parola SMTP') . fld('s[mailFrom]', $s['mailFrom'], 'Expeditor (adresă)') . fld('s[mailFromName]', $s['mailFromName'], 'Expeditor (nume)') . fld('s[officeMail]', $s['officeMail'], 'Birou: primește comenzile') . '</div></div>';
  $html .= '<div class="card"><h3>Clișee</h3>' . fld('s[platesMail]', $s['platesMail'], 'E-mailul furnizorului de clișee (gol = la birou)') . '<label>Când pleacă comanda de clișee<select name="s[platesAuto]"><option value="plata"' . ($s['platesAuto'] === 'plata' ? ' selected' : '') . '>Automat: după plată (sau imediat, la plata la termen)</option><option value="manual"' . ($s['platesAuto'] === 'manual' ? ' selected' : '') . '>Manual, după ce verificăm grafica</option></select></label><p class="hint">Rulare programată (cron), la 5 minute, pentru reîncercarea trimiterilor: <code>php ' . h(realpath(__DIR__ . '/../api') . '/cron.php') . '</code> sau adresa <code>' . h(rtrim((string)($s['siteUrl'] ?: ''), '/') . '/api/cron.php?k=' . sign('cron')) . '</code></p></div>';
  $html .= '<div class="card"><h3>Site și acces</h3>' . fld('s[siteUrl]', $s['siteUrl'], 'Adresa designerului (ex. https://electricsrl.ro/designer-ambalaje/)') . '<label>Parolă nouă pentru administrare<input type="password" name="np" autocomplete="new-password" placeholder="minim 10 caractere; gol = rămâne la fel"></label></div></div></div>';
  $html .= '<div class="savebar"><button class="b r" name="save_set" value="1">Salvează setările</button><button class="b" name="test_mail" value="1">Trimite e-mail de test</button>' . (fanOn() ? '<button class="b" name="test_fan" value="1">Testează FAN Courier</button>' : '') . '</div></form>';
  page('Setări', $html);
}

if($tab === 'utilizatori'){
  $list = userList(); $sel = (string)($_GET['u'] ?? ''); $ed = null; foreach($list as $u) if((string)$u['id'] === $sel) $ed = $u;
  $dn = []; foreach(distList() as $d) $dn[$d['id']] = $d['firma'] ?: $d['email'];
  $html = '<div class="top"><h2>Utilizatori</h2><a class="b r" href="?t=utilizatori&u=nou">Utilizator nou</a><span class="mut">Echipa de vânzări Electric (portofolii de clienți) și utilizatorii distribuitorilor. Contul principal al fiecărui distribuitor rămâne în „Distribuitori”.</span></div><div class="card"><table class="t resp"><tr><th>Nume</th><th>E-mail</th><th>Organizație</th><th>Rol</th><th>Stare</th></tr>';
  foreach($list as $u) $html .= '<tr class="clk" onclick="location=\'?t=utilizatori&u=' . $u['id'] . '\'"><td data-l="Nume"><b>' . h($u['name'] ?: '—') . '</b></td><td data-l="E-mail">' . h($u['email']) . (!$u['hasPass'] ? '<div class="err">fără parolă</div>' : '') . '</td><td data-l="Organizație">' . h($u['kind'] === 'electric' ? 'Electric SRL' : ($dn[$u['org']] ?? 'distribuitor șters')) . '</td><td data-l="Rol">' . h(ROLE_N[$u['role']] ?? $u['role']) . '</td><td data-l="Stare">' . ($u['active'] ? '<span class="pill g">activ</span>' : '<span class="pill n">suspendat</span>') . '</td></tr>';
  if(!$list) $html .= '<tr><td colspan="5" class="mut">Încă nu ai utilizatori.</td></tr>';
  $html .= '</table></div>';
  if($ed || $sel === 'nou'){
    $u = $ed ?: ['id' => 0, 'kind' => 'electric', 'org' => 0, 'email' => '', 'name' => '', 'role' => 'vanzari', 'active' => true, 'hasPass' => false];
    $html .= '<form method="post" class="card" style="max-width:720px">' . tok() . '<input type="hidden" name="id" value="' . (int)$u['id'] . '"><h3>' . ($ed ? h($u['name'] ?: $u['email']) : 'Utilizator nou') . '</h3><div class="grid">'
      . fld('u[name]', $u['name'], 'Nume') . fld('u[email]', $u['email'], 'E-mail (cu el intră în cont)', 'email', 'required')
      . '<label>Organizație<select name="u[kind]" onchange="this.form.querySelector(\'[data-org]\').hidden=this.value!==\'dist\'"><option value="electric"' . ($u['kind'] === 'electric' ? ' selected' : '') . '>Electric SRL</option><option value="dist"' . ($u['kind'] === 'dist' ? ' selected' : '') . '>Un distribuitor</option></select></label>'
      . '<label data-org' . ($u['kind'] === 'dist' ? '' : ' hidden') . '>Distribuitorul<select name="u[org]">' . implode('', array_map(fn($id, $n) => '<option value="' . $id . '"' . ((int)$u['org'] === $id ? ' selected' : '') . '>' . h($n) . '</option>', array_keys($dn), $dn)) . '</select></label>'
      . '<label>Rol<select name="u[role]"><option value="vanzari"' . ($u['role'] === 'vanzari' ? ' selected' : '') . '>Vânzări Electric (doar portofoliul lui)</option><option value="admin"' . ($u['role'] === 'admin' ? ' selected' : '') . '>Administrator (vede tot în organizația lui)</option><option value="agent"' . ($u['role'] === 'agent' ? ' selected' : '') . '>Agent al distribuitorului</option></select></label>'
      . '<label>Parolă nouă<input name="pass" type="text" autocomplete="off" placeholder="' . ($u['hasPass'] ? 'gol = rămâne la fel' : 'minim 10 caractere') . '"></label></div>'
      . '<label class="onl"><input type="checkbox" name="gen" value="1"> generează o parolă nouă (o vezi o singură dată)</label><label class="onl"><input type="checkbox" name="u[off]" value="1"' . ($u['active'] ? '' : ' checked') . '> suspendat (iese imediat din cont)</label>'
      . '<div class="savebar"><button class="b r" name="save_user" value="1">Salvează</button>' . ($ed ? '<button class="b" name="del_user" value="1" formnovalidate onclick="return confirm(\'Ștergi utilizatorul? Clienții și proiectele lui rămân.\')">Șterge</button>' : '') . '<a class="b" href="?t=utilizatori">Închide</a></div></form>';
  }
  page('Utilizatori', $html);
}
if($tab === 'clienti'){
  $team = array_values(array_filter(userList('electric'), fn($u) => $u['active'])); $dn = []; foreach(distList() as $d) $dn[$d['id']] = $d['firma'] ?: $d['email'];
  $rows = db()->query('SELECT * FROM eld_clients WHERE archived = 0 ORDER BY org_kind, org_id, name LIMIT 1000')->fetchAll();
  $html = '<div class="top"><h2>Clienți și portofolii</h2><span class="mut">Clienții distribuitorilor (fiecare îi vede doar pe ai lui) și ai echipei Electric. La clienții Electric poți muta responsabilul; mutarea apare în istoric.</span></div><div class="card"><table class="t resp"><tr><th>Client</th><th>Organizație</th><th>Responsabil</th><th>Proiecte</th><th></th></tr>';
  foreach($rows as $c){ $n = db()->prepare('SELECT COUNT(*) FROM eld_projects WHERE client_id = ?'); $n->execute([$c['id']]); $ow = (int)$c['owner_user'] ? userGet((int)$c['owner_user']) : null;
    $html .= '<tr><td data-l="Client"><b>' . h($c['name']) . '</b><div class="mut">' . h(trim($c['contact'] . ' ' . $c['email'])) . '</div></td><td data-l="Organizație">' . h($c['org_kind'] === 'electric' ? 'Electric SRL' : ($dn[(int)$c['org_id']] ?? 'distribuitor')) . '</td><td data-l="Responsabil">' . h($ow ? $ow['name'] : ($c['org_kind'] === 'dist' ? 'contul distribuitorului' : '—')) . '</td><td data-l="Proiecte">' . (int)$n->fetchColumn() . '</td><td>'
      . ($c['org_kind'] === 'electric' && $team ? '<form method="post" class="row">' . tok() . '<input type="hidden" name="cid" value="' . (int)$c['id'] . '"><select name="to">' . implode('', array_map(fn($u) => '<option value="' . $u['id'] . '"' . ((int)$c['owner_user'] === $u['id'] ? ' selected' : '') . '>' . h($u['name'] ?: $u['email']) . '</option>', $team)) . '</select><button class="b" name="move_client" value="1">Mută</button></form>' : '') . '</td></tr>'; }
  if(!$rows) $html .= '<tr><td colspan="5" class="mut">Încă nu sunt clienți.</td></tr>';
  $html .= '</table></div>';
  $ev = db()->query("SELECT * FROM eld_events WHERE action = 'responsabil_mutat' ORDER BY at DESC LIMIT 30")->fetchAll();
  if($ev){ $html .= '<div class="card"><h3>Mutări de portofoliu</h3><table class="t"><tr><th>Data</th><th>Client</th><th>Către</th></tr>'; foreach($ev as $e){ $d = json_decode((string)$e['data'], true) ?: []; $html .= '<tr><td>' . date('d.m.Y H:i', (int)($e['at']/1000)) . '</td><td>' . h($e['ref']) . '</td><td>' . h($d['laN'] ?? '') . '</td></tr>'; } $html .= '</table></div>'; }
  page('Clienți', $html);
}
if($tab === 'aprobari'){
  $rows = db()->query('SELECT * FROM eld_approvals ORDER BY id DESC LIMIT 200')->fetchAll();
  $html = '<div class="top"><h2>Aprobări externe</h2><span class="mut">Legăturile trimise clienților finali: fiecare e pentru o singură revizie, expiră și se retrage singură la o versiune nouă.</span></div><div class="card"><table class="t resp"><tr><th>Nr.</th><th>Proiect</th><th>Către</th><th>Creată</th><th>Expiră</th><th>Stare</th></tr>';
  foreach($rows as $a){ $d = json_decode((string)$a['data'], true) ?: []; $st = $a['status'] === 'activ' && (int)$a['expires'] < now() ? 'expirat' : $a['status'];
    $html .= '<tr><td data-l="Nr.">' . (int)$a['id'] . '</td><td data-l="Proiect"><b>' . h($a['project_id']) . '</b><div class="mut">' . h($d['project']['name'] ?? '') . ' · v' . (int)($d['ver'] ?? 0) . '</div></td><td data-l="Către">' . h(trim(($d['to']['name'] ?? '') . ' ' . ($d['to']['mail'] ?? ''))) . '</td><td data-l="Creată">' . date('d.m.Y H:i', (int)($a['created']/1000)) . '</td><td data-l="Expiră">' . date('d.m.Y', (int)($a['expires']/1000)) . '</td><td data-l="Stare"><span class="pill ' . (['aprobat' => 'g', 'respins' => 'r', 'activ' => 'o'][$st] ?? 'n') . '">' . h($st) . '</span>' . (!empty($d['decision']['name']) ? '<div class="mut">' . h($d['decision']['name']) . '</div>' : '') . '</td></tr>'; }
  if(!$rows) $html .= '<tr><td colspan="6" class="mut">Nicio aprobare trimisă încă.</td></tr>';
  page('Aprobări', $html . '</table></div>');
}
if($tab === 'cereri'){
  $rows = db()->query('SELECT * FROM eld_leads ORDER BY id DESC LIMIT 300')->fetchAll();
  $html = '<div class="top"><h2>Cereri de ofertă</h2><span class="mut">Tiraje sub minimul de comandă online. Nu sunt comenzi: verifici întâi dacă se pot produce.</span></div><div class="card"><table class="t resp"><tr><th>Nr.</th><th>Data</th><th>Client</th><th>Produs</th><th class="r">Cantitate</th><th>Stare</th></tr>';
  foreach($rows as $l){ $d = json_decode((string)$l['data'], true) ?: []; $P = cfg()['products'][$d['job']['prod'] ?? ''] ?? ['n' => '?'];
    $html .= '<tr><td data-l="Nr.">' . (int)$l['id'] . '</td><td data-l="Data">' . date('d.m.Y H:i', (int)($l['created']/1000)) . '</td><td data-l="Client"><b>' . h($d['nume'] ?? '') . '</b>' . (!empty($d['firma']) ? ', ' . h($d['firma']) : '') . '<div class="mut">' . h(($d['mail'] ?? '') . ' ' . ($d['tel'] ?? '')) . '</div>' . (!empty($d['msg']) ? '<div class="mut">' . h($d['msg']) . '</div>' : '') . '</td><td data-l="Produs">' . h($P['n']) . '<div class="mut">' . h($d['label'] ?? '') . '</div></td><td data-l="Cantitate" class="r">' . ni((int)($d['job']['qty'] ?? 0)) . '</td><td data-l="Stare"><form method="post" class="row">' . tok() . '<input type="hidden" name="id" value="' . (int)$l['id'] . '"><select name="st">' . implode('', array_map(fn($k, $v) => '<option value="' . $k . '"' . ($l['status'] === $k ? ' selected' : '') . '>' . $v . '</option>', ['noua', 'ofertata', 'refuzata'], ['nouă', 'ofertată', 'nu se poate'])) . '</select><button class="b" name="lead_st" value="1">Salvează</button></form></td></tr>'; }
  if(!$rows) $html .= '<tr><td colspan="6" class="mut">Nicio cerere încă.</td></tr>';
  page('Cereri de ofertă', $html . '</table></div>');
}
if($tab === 'jurnal'){
  $f = dataDir() . '/jurnal.log'; $lines = is_file($f) ? array_slice(file($f) ?: [], -300) : [];
  page('Jurnal', '<div class="top"><h2>Jurnal</h2><span class="mut">Ultimele 300 de evenimente: e-mailuri, plăți, erori.</span></div><div class="card"><pre class="log">' . h(implode('', array_reverse($lines))) . '</pre></div>');
}
go();

function page(string $title, string $body, bool $nav = true): never {
  global $flash, $tab; $flash = (string)($flash ?? ''); $tab = (string)($tab ?? '');
  $css = <<<'CSS'
*{box-sizing:border-box}body{margin:0;font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#22262e;background:#eef0f2}
a{color:#b51f1a}header{background:#fff;border-bottom:1px solid #dadde2;display:flex;align-items:center;gap:4px;padding:6px 14px;position:sticky;top:0;z-index:5;flex-wrap:wrap}
header b{color:#e3262b;font-size:16px;margin-right:12px;letter-spacing:-.01em}header nav{display:flex;gap:2px;flex-wrap:wrap}header nav a{color:#22262e;text-decoration:none;padding:6px 11px;border-radius:8px;font-weight:600}header nav a:hover{background:#f2f3f5}header nav a.on{background:#22262e;color:#fff}header .sp{flex:1}header .xl{font-size:13px;margin-left:10px}
main{max-width:1440px;margin:0 auto;padding:12px 14px 40px}.top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:2px 0 10px}.top h2{margin:0;font-size:20px}.back{text-decoration:none;font-weight:700}
.card{background:#fff;border:1px solid #dadde2;border-radius:10px;padding:12px 14px;margin-bottom:12px;min-width:0}.card h3{margin:0 0 8px;font-size:15px}.card h4{margin:12px 0 4px;font-size:13px}
.g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}.col{min-width:0}@media(max-width:1050px){.g2{grid-template-columns:1fr}}
.pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,560px),1fr));gap:12px;align-items:start}.ph{display:flex;align-items:center;gap:10px;justify-content:space-between}.ph h3{margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:6px 10px;align-items:end;margin:4px 0}
label{display:grid;gap:2px;font-size:12px;color:#5b6270;font-weight:600}label small{font-weight:400;color:#7b8090}label.full{margin:6px 0}
input,select,textarea{font:inherit;color:#22262e;border:1px solid #cfd3da;border-radius:7px;padding:4px 8px;min-height:30px;width:100%;background:#fff}textarea{resize:vertical}input:focus,select:focus,textarea:focus{outline:2px solid #0e6ba8;outline-offset:0;border-color:#0e6ba8}
input.sm{width:76px}input.md{width:120px}.mono{font-family:ui-monospace,Consolas,monospace;font-size:12px}
.b{font:inherit;font-weight:700;border:1px solid #cfd3da;background:#fff;color:#22262e;border-radius:8px;padding:5px 14px;cursor:pointer;min-height:32px;white-space:nowrap;text-decoration:none;display:inline-flex;align-items:center}.b:hover{border-color:#22262e}.b.r{background:#e3262b;border-color:#e3262b;color:#fff}.b.g{background:#1f7a46;border-color:#1f7a46;color:#fff}
.row{display:flex;gap:6px;align-items:center}.row.wrap{flex-wrap:wrap;margin-top:8px}.row input,.row select{flex:1;min-width:0}.act{margin:0 0 6px}.act.inl{display:flex;gap:6px}.act.inl input{width:150px}
.hint{color:#5b6270;font-size:12px;margin:6px 0 0}.mut{color:#7b8090;font-size:12px}.err{color:#b51f1a;font-weight:600}code{background:#f2f3f5;border-radius:6px;padding:1px 5px;word-break:break-all}
.t{width:100%;border-collapse:collapse}.t th{text-align:left;font-size:12px;color:#5b6270;font-weight:700;padding:4px 6px;border-bottom:1px solid #dadde2;white-space:nowrap}.t td{padding:5px 6px;border-bottom:1px solid #eef0f2;vertical-align:top;overflow-wrap:anywhere}.t .r{text-align:right}
.t.list tr:hover td,.t tr.clk:hover td{background:#f7f8fa;cursor:pointer}.t.sz td{padding:2px 4px}.t.sz input{min-height:28px;padding:2px 6px}.t.sz tr.new input{background:#fafbfc}.t.brk td{padding:3px 6px}
@media(max-width:900px){.t.resp tr:first-child{display:none}.t.resp tr{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;padding:8px 0;border-bottom:1px solid #dadde2}.t.resp td{border:0;padding:0;text-align:left!important}.t.resp td::before{content:attr(data-l);display:block;font-size:11px;color:#7b8090;font-weight:600}}
.kv{width:100%;border-collapse:collapse}.kv td{padding:5px 4px;border-bottom:1px solid #eef0f2;vertical-align:top;overflow-wrap:anywhere}.kv td:first-child{color:#5b6270;width:32%}
.pill{display:inline-block;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:700;white-space:nowrap}.pill.y{background:#fff2d6;color:#7a4a00}.pill.o{background:#ffe6cc;color:#8f4200}.pill.g{background:#e1f3e8;color:#17663a}.pill.b{background:#dfecf7;color:#0b5585}.pill.v{background:#ece6fb;color:#5428a8}.pill.r{background:#fbe2e0;color:#9e1c16}.pill.n{background:#eceef2;color:#5b6270}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.chip{background:#fff;border:1px solid #dadde2;border-radius:8px;padding:4px 10px;text-decoration:none;color:#22262e;font-weight:600}.chip i{font-style:normal;color:#7b8090;margin-left:3px}.chip.on{background:#22262e;color:#fff;border-color:#22262e}.chip.on i{color:#c9ccd2}
.checks{display:flex;flex-wrap:wrap;gap:4px 14px;margin:4px 0}.onl{display:flex;align-items:center;gap:6px;font-size:13px;color:#22262e;font-weight:500;white-space:nowrap}.onl input{width:auto;min-height:0}
.srch{display:flex;gap:6px;margin-left:auto}.srch input{width:260px}
.prev{background:#f4f5f7;border-radius:8px;display:grid;place-items:center;height:240px;margin-bottom:8px}.prev img{max-width:100%;max-height:230px}
.formula{margin:0;padding-left:20px;display:grid;gap:6px}.wi{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.wi input{width:86px}
.czprev{position:relative;background:repeating-conic-gradient(#f4f5f8 0 25%,#fff 0 50%) 0 0/16px 16px;border:1px solid #dadde2;border-radius:10px;overflow:hidden;min-height:160px;display:grid;place-items:center;padding:20px}
.czprev .stage{position:relative}.czprev svg{display:block}.czprev .hd{position:absolute;border:1.5px dashed #e3262b88;border-radius:4px;cursor:move;background:#e3262b0a}.czprev .hd:hover,.czprev .hd.on{border-color:#e3262b;background:#e3262b18}.czprev .hd:hover i,.czprev .hd.on i{display:block}
.cz{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}@media(max-width:1000px){.cz{grid-template-columns:1fr}}.czprev .hd i{display:none;position:absolute;left:0;top:-16px;z-index:2;background:#fff;padding:0 4px;border-radius:4px;font:600 10px Arial;color:#e3262b;font-style:normal;white-space:nowrap}
.seg{display:inline-flex;background:#eef0f2;border-radius:8px;padding:3px}.seg button{border:0;background:none;padding:5px 12px;border-radius:6px;font-weight:700;cursor:pointer}.seg button.on{background:#fff;box-shadow:0 1px 3px #0002}
.inl{display:flex;align-items:center;gap:6px;font-size:13px;margin-left:auto}.inl input{width:200px;min-height:0}
.czw{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:13px}.czw .b{min-height:28px;padding:3px 10px}
.czit{border:1px solid #eceef2;border-radius:10px;padding:8px;margin-bottom:6px}.czit.on{border-color:#e3262b}.czit h4{margin:0 0 6px;display:flex;justify-content:space-between}.czit .grid{grid-template-columns:repeat(auto-fill,minmax(100px,1fr))}
.files{list-style:none;margin:0;padding:0;columns:2;column-gap:14px}.files li{padding:3px 0;break-inside:avoid;overflow-wrap:anywhere}.files .dl{font-size:12px;color:#7b8090;margin-left:4px}
.dot{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:5px;vertical-align:-1px;border:1px solid #0002}
.ev{list-style:none;padding:0;margin:0 0 8px}.ev li{padding:3px 0;border-bottom:1px solid #eef0f2}
pre{white-space:pre-wrap;background:#f4f5f7;border-radius:8px;padding:8px;font-size:12px;margin:6px 0 0}.log{max-height:70vh;overflow:auto}
details summary{cursor:pointer;font-weight:600;margin:8px 0 4px}.radios{display:grid;gap:4px;margin-bottom:6px}.rad{display:flex;gap:6px;align-items:center;font-size:14px;color:#22262e;font-weight:500}.rad input{width:auto;min-height:0}
.savebar{position:sticky;bottom:0;background:#eef0f2;padding:8px 0;display:flex;gap:8px;flex-wrap:wrap;z-index:3}.card .savebar{background:#fff;margin-top:8px}
.flash{background:#e1f3e8;color:#145c33;border-radius:8px;padding:8px 12px;margin-bottom:10px;font-weight:600;overflow-wrap:anywhere}.flash.e{background:#fbe2e0;color:#9e1c16}
.sim{align-items:end}.simr{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:10px 0}.simr div{background:#f4f5f7;border-radius:8px;padding:8px 10px;display:grid}.simr span{color:#5b6270;font-size:12px}.simr b{font-size:16px}
.login{max-width:360px;margin:12vh auto;display:grid;gap:10px}.login h2{margin:0}
CSS;
  echo '<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' . h($title) . ' · Designer de ambalaje</title><style>' . $css . '</style></head><body>';
  if($nav) echo '<header><b>electric · designer</b><nav>' . implode('', array_map(fn($k, $l) => '<a href="?t=' . $k . '"' . ($tab === $k && !isset($_GET['n']) ? ' class="on"' : '') . '>' . $l . '</a>', ['comenzi', 'cereri', 'produse', 'preturi', 'modele', 'coduri', 'distribuitori', 'utilizatori', 'clienti', 'aprobari', 'chenar', 'setari', 'jurnal'], ['Comenzi', 'Cereri de ofertă', 'Produse', 'Prețuri și formule', 'Șabloane', 'Coduri', 'Distribuitori', 'Utilizatori', 'Clienți', 'Aprobări', 'Chenar', 'Setări', 'Jurnal'])) . '</nav><span class="sp"></span><a class="xl" href="../" target="_blank">Deschide designerul</a><a class="xl" href="?iesire=1">Ieșire</a></header>';
  $err = stripos($flash, 'eroare') !== false || stripos($flash, 'nu am salvat') !== false || stripos($flash, 'NU a') !== false;
  echo '<main>' . ($flash ? '<div class="flash' . ($err ? ' e' : '') . '">' . h($flash) . '</div>' : '') . $body . '</main></body></html>';
  exit;
}
