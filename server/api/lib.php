<?php
/* ELECTRIC · Designer de ambalaje — server (PHP 8.1+, SQLite sau MySQL)
   Prețuri, proiecte, oferte, plăți (Stripe / BT iPay / ordin de plată), FAN Courier, e-mailuri. */
declare(strict_types=1);

const ELD_VER = '3.0';
require __DIR__ . '/commerce.php';
require __DIR__ . '/proofs.php';
require __DIR__ . '/migrate.php';
require __DIR__ . '/orgs.php';
date_default_timezone_set('Europe/Bucharest');
function isSvg(string $s): bool { return strlen($s) < 30*1024*1024 && (bool)preg_match('/^\s*(<\?xml[^>]*\?>\s*)?<svg[\s>]/', $s) && !preg_match('/<script|\son\w+\s*=|javascript:/i', $s); }
const ELD_ROOT = __DIR__ . '/..';

function conf(): array {
  static $c = null;
  if($c === null){
    $f = ELD_ROOT . '/config.php';
    $c = is_file($f) ? (require $f) : [];
    $c += ['data_dir' => ELD_ROOT . '/data', 'admin_password' => '', 'secret' => '', 'db' => '', 'db_user' => '', 'db_pass' => '', 'site_url' => ''];
  }
  return $c;
}
function dataDir(): string {
  $d = rtrim((string)conf()['data_dir'], '/');
  if(!is_dir($d)) @mkdir($d, 0775, true);
  if(!is_file($d . '/.htaccess')) @file_put_contents($d . '/.htaccess', "Require all denied\nDeny from all\n");
  if(!is_file($d . '/index.html')) @file_put_contents($d . '/index.html', '');
  return $d;
}
function secretKey(): string {
  $s = (string)conf()['secret'];
  if(strlen($s) >= 32) return $s;
  $s = kv('secret');
  if(!$s){ $s = bin2hex(random_bytes(32)); kvSet('secret', $s); }
  return $s;
}

/* ---------------- bază de date ---------------- */
function db(): PDO {
  static $pdo = null;
  if($pdo) return $pdo;
  $c = conf();
  $opt = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC];
  if($c['db']){ $pdo = new PDO($c['db'], $c['db_user'], $c['db_pass'], $opt); }
  else {
    $pdo = new PDO('sqlite:' . dataDir() . '/designer.sqlite', null, null, $opt);
    $pdo->exec('PRAGMA journal_mode=WAL'); $pdo->exec('PRAGMA busy_timeout=8000');
  }
  $pdo->exec('CREATE TABLE IF NOT EXISTS eld_kv (k VARCHAR(80) PRIMARY KEY, v LONGTEXT)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS eld_projects (id VARCHAR(32) PRIMARY KEY, token VARCHAR(64), name VARCHAR(200), prod VARCHAR(20), label VARCHAR(200), qty BIGINT, created BIGINT, updated BIGINT, order_n BIGINT, thumb LONGTEXT, design LONGTEXT)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS eld_orders (n BIGINT PRIMARY KEY, token VARCHAR(64), project_id VARCHAR(32), status VARCHAR(20), created BIGINT, updated BIGINT, email VARCHAR(200), data LONGTEXT)');
  foreach(['CREATE INDEX eld_p_tok ON eld_projects (token)', 'CREATE INDEX eld_o_tok ON eld_orders (token)', 'CREATE INDEX eld_o_mail ON eld_orders (email)'] as $q){ try{ $pdo->exec($q); }catch(Throwable $e){} }
  commerceSchema($pdo); proofSchema($pdo); migrate($pdo);
  return $pdo;
}
function kv(string $k, $def = null){
  $s = db()->prepare('SELECT v FROM eld_kv WHERE k = ?'); $s->execute([$k]); $v = $s->fetchColumn();
  return $v === false ? $def : $v;
}
function kvSet(string $k, ?string $v): void {
  $d = db();
  if($v === null){ $d->prepare('DELETE FROM eld_kv WHERE k = ?')->execute([$k]); return; }
  $u = $d->prepare('UPDATE eld_kv SET v = ? WHERE k = ?'); $u->execute([$v, $k]);
  if(!$u->rowCount()){ try{ $d->prepare('INSERT INTO eld_kv (k, v) VALUES (?, ?)')->execute([$k, $v]); }catch(Throwable $e){ $d->prepare('UPDATE eld_kv SET v = ? WHERE k = ?')->execute([$v, $k]); } }
}
function nextSeq(string $k, int $start): int {
  $d = db(); $own = !$d->inTransaction(); if($own) $d->beginTransaction();
  try{
    $v = (int)kv($k, (string)$start) + 1; kvSet($k, (string)$v); if($own) $d->commit(); return $v;
  }catch(Throwable $e){ if($own) $d->rollBack(); throw $e; }
}

/* ---------------- configurație: implicită + modificările din administrare ---------------- */
function cfg(): array {
  static $c = null;
  if($c !== null) return $c;
  $c = json_decode((string)file_get_contents(__DIR__ . '/config.default.json'), true);
  $o = json_decode((string)kv('cfg', ''), true);
  if(is_array($o)) $c = array_replace_recursive($c, $o);
  // listele (dimensiuni, materiale, cantități) se înlocuiesc întregi, nu se amestecă
  if(is_array($o)) foreach(($o['products'] ?? []) as $k => $p) foreach(['sizes','mats','tiers','tierDisc','tMinBy','wt','thickList'] as $f) if(isset($p[$f]) && isset($c['products'][$k])) $c['products'][$k][$f] = $p[$f];
  // ce nu se editează din administrare vine mereu din versiunea curentă a aplicației (denumiri, culori de folie, forme)
  $d0 = json_decode((string)file_get_contents(__DIR__ . '/config.default.json'), true);
  $c['films'] = $d0['films'];
  foreach($d0['products'] as $k => $p0) if(isset($c['products'][$k])) foreach(['n','sub','kind','films','coexIn','hem','flap','tape','bg','ac','handles'] as $f){ if(array_key_exists($f, $p0)) $c['products'][$k][$f] = $p0[$f]; }
  foreach($c['products'] as $k => &$pp){ if(isset($d0['products'][$k]['d']['film']) && !in_array($pp['d']['film'] ?? '', $pp['films'], true)) $pp['d']['film'] = $d0['products'][$k]['d']['film']; if(!isset($o['products'][$k]['thickList']) && isset($d0['products'][$k]['thickList'])) $pp['thickList'] = $d0['products'][$k]['thickList']; } unset($pp);
  if(is_array($o) && isset($o['cartus'])) $c['cartus'] = $o['cartus'];
  // galeria de modele: listele (colecții ascunse, coduri ascunse, modelele Electric) se înlocuiesc întregi
  if(is_array($o) && isset($o['tpl']) && is_array($o['tpl'])) $c['tpl'] = array_merge(['on' => 1, 'off' => [], 'hide' => [], 'own' => []], $o['tpl']);
  // prima pagină: textele de sus și categoriile de șabloane (lista se înlocuiește întreagă, ca să se poată scoate sau reordona)
  if(is_array($o) && isset($o['home']) && is_array($o['home'])){ $c['home'] = array_merge((array)($d0['home'] ?? []), $o['home']); if(isset($o['home']['cats']) && is_array($o['home']['cats'])) $c['home']['cats'] = array_values($o['home']['cats']); }
  // grosimea minimă pe mărime (tMinBy) rămâne doar unde o are versiunea curentă (colțarele au acum 20–90 µm)
  foreach($c['products'] as $k => &$pt){ if(!isset($d0['products'][$k]['tMinBy'])) unset($pt['tMinBy']); } unset($pt);
  if(is_array($o) && isset($o['inks'])) $c['inks'] = $o['inks'];
  // plicul de curierat se face doar din folie coextrudată, oricum ar fi setat din administrare
  foreach($c['products'] as $k => &$pq){ if(($pq['kind'] ?? '') === 'plic'){ $pq['mats'] = array_values(array_filter((array)$pq['mats'], fn($m) => !empty($c['mats'][$m]['coex']))); if(!$pq['mats']) $pq['mats'] = ['coex']; if(!in_array($pq['d']['mat'] ?? '', $pq['mats'], true)) $pq['d']['mat'] = $pq['mats'][0]; } } unset($pq);
  return $c;
}
function settings(): array {
  static $s = null;
  if($s !== null) return $s;
  $s = json_decode((string)kv('settings', ''), true) ?: [];
  $s += ['pay' => 'transfer', 'stripeSecret' => '', 'stripeWebhook' => '', 'btUser' => '', 'btPass' => '', 'btSandbox' => true,
    'fanUser' => '', 'fanPass' => '', 'fanClient' => '', 'fanService' => 'Standard', 'fanAuto' => true,
    'smtpHost' => '', 'smtpPort' => 587, 'smtpSecure' => 'tls', 'smtpUser' => '', 'smtpPass' => '', 'mailFrom' => 'office@electricsrl.ro', 'mailFromName' => 'Electric SRL',
    'officeMail' => 'office@electricsrl.ro', 'platesMail' => '', 'platesAuto' => 'plata', 'siteUrl' => '', 'bankText' => '',
    'payPublic' => ['card', 'op'], 'firmaNume' => 'Electric SRL', 'firmaCui' => 'RO1447920', 'firmaRegCom' => 'J1991000559395', 'firmaAdresa' => 'B-dul București nr. 16A, Focșani, jud. Vrancea', 'firmaBanca' => '', 'firmaIban' => '', 'firmaTel' => '+40 237 22 10 82', 'firmaMail' => 'office@electricsrl.ro', 'opDays' => 5];
  return $s;
}
function saveSettings(array $new): void { kvSet('settings', json_encode($new + settings(), JSON_UNESCAPED_UNICODE)); }
function siteUrl(): string {
  $u = trim((string)(settings()['siteUrl'] ?: conf()['site_url']));
  if($u) return rtrim($u, '/') . '/';
  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
  $dir = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/index.php'))), '/');
  return ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . $dir . '/';
}
function apiUrl(string $r): string { return siteUrl() . 'api/index.php?r=' . $r; }

/* ---------------- utilitare ---------------- */
function nf($v, int $d = 2): string { return number_format((float)$v, $d, ',', '.'); }
function ni($v): string { return number_format((float)$v, 0, ',', '.'); }
function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function now(): int { return (int)round(microtime(true) * 1000); }
function str($v, int $max = 200): string { $v = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string)$v)); return mb_substr($v, 0, $max); }
function okMail(string $m): bool { return (bool)filter_var($m, FILTER_VALIDATE_EMAIL); }
function fail(string $msg, int $code = 400): never { throw new EldError($msg, $code); }
class EldError extends Exception { public function __construct(string $m, public int $http = 400){ parent::__construct($m); } }
function logLine(string $msg): void { @file_put_contents(dataDir() . '/jurnal.log', date('Y-m-d H:i:s') . ' ' . $msg . "\n", FILE_APPEND); }
function sign(string $s): string { return substr(hash_hmac('sha256', $s, secretKey()), 0, 24); }

/* ---------------- geometria ambalajului și gramajul (aceleași formule ca în editor) ---------------- */
function geo(array $P, int $size, string $var = ''): array {
  $sz = $P['sizes'][$size] ?? $P['sizes'][0];
  $W = (float)$sz[0]; $H = (float)$sz[1]; $G = is_numeric($sz[2] ?? null) ? (float)$sz[2] : 0;
  $k = $P['kind']; $pr = [0, 0, $W, $H];
  if($k === 'plic') $label = "{$W}x{$H}mm, clapetă {$P['flap']}mm";
  elseif($k === 'maieu') $label = "{$W}x{$H}mm, pliuri {$G}mm";
  elseif($k === 'banana') $label = "{$W}x{$H}mm, mâner decupat";
  elseif($k === 'menajer') $label = (!empty($sz[2]) && !is_numeric($sz[2]) ? "{$sz[2]}, " : '') . "{$W}x{$H}mm, " . ($var === 'snur' ? 'cu șnur' : 'simplu');
  elseif($k === 'folie') $label = "lățime {$W}mm, raport {$H}mm";
  else $label = "{$W}x{$H}mm";
  // plicul: pe verso, exteriorul clapetei continuă spatele și se tipărește (zona de tipar urcă peste clapetă)
  $prB = $k === 'plic' ? [0, -(float)$P['flap'], $W, $H + (float)$P['flap']] : $pr;
  return ['W' => $W, 'H' => $H, 'G' => $G, 'label' => $label, 'pr' => ['f' => $pr, 'b' => $prB]];
}
/* gramaj pe bucată (la folie: pe un raport): (lățime + 2×pliu) × lungime × grosime × 2 / 1.000.000 × densitate − ștanța;
   gramajul trecut în administrare (la 50 µm) anulează calculul */
function grams(array $P, int $size, string $mat, int $thick, string $var = ''): float {
  $C = cfg(); $sz = $P['sizes'][$size] ?? $P['sizes'][0];
  $W = (float)$sz[0]; $H = (float)$sz[1]; $G = is_numeric($sz[2] ?? null) ? (float)$sz[2] : 0; $M = $C['mats'][$mat] ?? ['dens' => 0.92];
  $ov = (float)($P['wt'][(string)$size] ?? $P['wt'][$size] ?? 0);
  if($ov > 0){ $M0 = $C['mats'][$P['d']['mat'] ?? $mat] ?? $M; return $ov * $thick / 50 * (float)$M['dens'] / max(0.01, (float)$M0['dens']); }
  if($P['kind'] === 'menajer' && $var === 'snur') return $W * ($H + (float)($P['hem'] ?? 35)) * $thick * 2 / 1e6 * (float)$M['dens'];
  if($P['kind'] === 'plic') $g = $W * (2*$H + (float)($P['flap'] ?? 0)) * $thick / 1e6;
  elseif($P['kind'] === 'folie') $g = $W * $H * $thick / 1e6;
  else $g = ($W + 2*$G) * $H * $thick * 2 / 1e6;
  return $g * (float)$M['dens'] * (1 - (float)($P['die'] ?? 0)/100);
}

/* ---------------- verificarea lucrării trimise de browser ---------------- */
function cleanJob(array $j, bool $lead = false): array {
  $C = cfg(); $prod = (string)($j['prod'] ?? '');
  $P = $C['products'][$prod] ?? fail('Produs necunoscut.');
  if(isset($P['on']) && !$P['on']) fail('Produsul nu se mai poate personaliza online.');
  $size = (int)($j['size'] ?? -1); if($size < 0 || $size >= count($P['sizes'])) fail('Dimensiune necunoscută.');
  $mat = (string)($j['mat'] ?? '');
  if(($P['kind'] ?? '') === 'plic' && empty($C['mats'][$mat]['coex'])) fail('Plicul de curierat se face doar din folie coextrudată (2 straturi). Alege LDPE coextrudat sau rLDPE coextrudat.');
  if(!in_array($mat, $P['mats'], true)) fail('Materialul nu este disponibil pentru acest produs.');
  $st = max(1, (int)($C['thickStep'] ?? 5)); $thick = (int)($j['thick'] ?? 0);
  $tl = array_map('intval', (array)($P['thickList'] ?? []));
  if($tl){ if(!in_array($thick, $tl, true)) fail('Grosimea se alege din: ' . implode(', ', $tl) . ' µm.'); }
  elseif($thick < (int)$P['tMin'] || $thick > (int)$P['tMax'] || $thick % $st) fail("Grosimea se alege între {$P['tMin']} și {$P['tMax']} µm, din $st în $st.");
  // grosimea minimă a mărimii (colțare: minimul de pe piață pentru fiecare mărime)
  $tmz = (int)(array_values((array)($P['tMinBy'] ?? []))[$size] ?? 0); if($tmz > 0 && $thick < $tmz) fail("Pentru această mărime, grosimea minimă este $tmz µm.");
  $film = (string)($j['film'] ?? ''); $filmIn = (string)($j['filmIn'] ?? '');
  if($film === 'albnegru' && $P['kind'] === 'plic'){ $film = 'alb'; $filmIn = 'negru'; }          // proiecte salvate înainte de v1.5
  if(!in_array($film, $P['films'], true)) fail('Culoarea foliei nu este disponibilă.');
  $filmHex = ''; $filmInHex = '';
  if($film === 'custom'){ $filmHex = strtolower((string)($j['filmHex'] ?? '')); if(!preg_match('/^#[0-9a-f]{6}$/', $filmHex)) fail('Alege nuanța foliei.'); }
  // plic coextrudat (extruder AB, 2 straturi): exteriorul și interiorul se aleg separat (ian. 2027); fără alegere validă, perechea implicită
  if(coexOn($C, $P, $mat)){
    $inList = (array)($P['filmsIn'] ?? $P['films']);
    if($filmIn === '' || !in_array($filmIn, $inList, true) || !isset($C['films'][$filmIn])) $filmIn = coexInner($P, $film);
    if($filmIn === 'custom'){ $filmInHex = strtolower((string)($j['filmInHex'] ?? '')); if(!preg_match('/^#[0-9a-f]{6}$/', $filmInHex)) fail('Alege nuanța interiorului.'); }
  } else $filmIn = '';
  $var = '';
  if(!empty($P['vars'])){ $ids = array_column($P['vars'], 'id'); $var = (string)($j['var'] ?? ''); if(!in_array($var, $ids, true)) $var = $P['d']['var'] ?? $ids[0]; }
  $qty = (int)($j['qty'] ?? 0);
  $u = ($P['unit'] ?? 'buc') === 'kg' ? 'kg' : 'bucăți';
  // la cererea de ofertă (tiraj sub minim) cantitatea nu are minim; la comandă și la preț, da
  if($lead){ if($qty < 1) fail('Scrie cantitatea dorită.'); }
  else {
    if($qty < $P['moq']) fail('Cantitatea minimă este ' . ni($P['moq']) . " $u.");
    if($qty % max(1, (int)$P['step'])) fail('Cantitatea se comandă din ' . ni($P['step']) . ' în ' . ni($P['step']) . " $u.");
  }
  if($qty > 20000000) fail('Cantitate prea mare pentru comanda online. Te rugăm să ne contactezi.');
  $sides = ((int)($j['sides'] ?? 1) === 2 && $P['kind'] !== 'folie') ? 2 : 1;
  $known = array_column($C['inks'], 'id');
  $g = geo($P, $size, $var); $plates = []; $per = ['f' => 0, 'b' => 0];
  foreach(array_slice((array)($j['plates'] ?? []), 0, 40) as $p){
    $side = ($p['side'] ?? '') === 'b' ? 'b' : 'f'; $ink = str($p['ink'] ?? '', 40);
    if($ink === '' || $ink === 'gol' || ($side === 'b' && $sides !== 2)) continue;
    $pr = $g['pr'][$side];
    $w = min(max((float)($p['w'] ?? 0), 5), $pr[2] + 2); $h = min(max((float)($p['h'] ?? 0), 5), $pr[3] + 2);
    $plates[] = ['side' => $side, 'ink' => $ink, 'custom' => !in_array($ink, $known, true), 'w' => $w, 'h' => $h, 'raster' => !empty($p['raster'])];
    $per[$side]++;
  }
  if(count($plates) > (int)$C['stations']) fail('Proiectul are ' . count($plates) . ' clișee; mașina de tipar are ' . $C['stations'] . ' stații de culoare.');
  foreach($per as $s => $n) if($n > (int)$P['maxInks']) fail("Prea multe culori pe o față ({$n}). Maxim {$P['maxInks']}.");
  return ['prod' => $prod, 'size' => $size, 'mat' => $mat, 'thick' => $thick, 'film' => $film, 'filmHex' => $filmHex, 'filmIn' => $filmIn, 'filmInHex' => $filmInHex, 'var' => $var, 'qty' => $qty, 'sides' => $sides, 'btd' => !empty($j['btd']) && !empty($P['btd']), 'plates' => $plates];
}
/* cernelurile folosite efectiv în grafica salvată (pentru a nu plăti mai puține clișee decât are desenul) */
function designInks($objs, array &$set): void {
  foreach((array)$objs as $o){
    if(!is_array($o) || (isset($o['visible']) && $o['visible'] === false)) continue;
    if(($o['kind'] ?? '') === 'photo'){ foreach((array)($o['inks'] ?? []) as $i) if(is_string($i) && $i !== 'gol') $set[$i] = 1; continue; }
    foreach(['ink', 'sink'] as $p) if(!empty($o[$p]) && is_string($o[$p]) && $o[$p] !== 'gol') $set[$o[$p]] = 1;
    if(!empty($o['objects'])) designInks($o['objects'], $set);
  }
}
function checkDesign(array $job, $design): void {
  if(!is_array($design) || !isset($design['f'])) return;
  foreach($job['sides'] === 2 ? ['f', 'b'] : ['f'] as $k){
    $set = []; designInks($design[$k]['objects'] ?? [], $set);
    $have = []; foreach($job['plates'] as $p) if($p['side'] === $k) $have[$p['ink']] = 1;
    if(array_diff_key($set, $have)) fail('Grafica s-a schimbat între timp. Reîncarcă pagina și cere din nou oferta.');
  }
}

/* ---------------- folia: o culoare sau două straturi (plic coextrudat) ---------------- */
function coexOn(array $C, array $P, string $mat): bool { return ($P['kind'] ?? '') === 'plic' && !empty($C['mats'][$mat]['coex']); }
function relLum(string $hex): float {
  $h = ltrim($hex, '#'); if(strlen($h) !== 6) return 1.0;
  $l = function(int $v): float { $c = $v/255; return $c <= 0.04045 ? $c/12.92 : (($c + 0.055)/1.055) ** 2.4; };
  return 0.2126*$l(hexdec(substr($h, 0, 2))) + 0.7152*$l(hexdec(substr($h, 2, 2))) + 0.0722*$l(hexdec(substr($h, 4, 2)));
}
function coexInner(array $P, string $film): string { $m = (array)($P['coexIn'] ?? ['alb' => 'negru', '*' => 'alb']); return (string)($m[$film] ?? $m['*'] ?? 'alb'); }
function filmRhex(array $C, string $id, string $hex = ''): string { if($id === 'custom' && $hex) return $hex; $F = $C['films'][$id] ?? []; return (string)($F['rhex'] ?? $F['hex'] ?? '#ffffff'); }
/* denumirea foliei pentru oameni: „Alb” sau „exterior alb, interior negru”, cu nuanțele la comandă */
function filmLabel(array $C, array $sp): string {
  $n = function(string $id, string $hex) use ($C): string { $t = $C['films'][$id]['n'] ?? $id; return $id === 'custom' && $hex ? $t . ' ' . strtoupper($hex) : $t; };
  $film = (string)($sp['film'] ?? ''); $in = (string)($sp['filmIn'] ?? '');
  if($film === 'albnegru') return 'Exterior alb, interior negru';
  $out = $n($film, (string)($sp['filmHex'] ?? ''));
  return $in !== '' ? 'Exterior ' . mb_strtolower($out) . ', interior ' . mb_strtolower($n($in, (string)($sp['filmInHex'] ?? ''))) : $out;
}
/* partea colorată a foliei (pentru adaosul de culoare) și dacă are o nuanță la comandă */
function filmCost(array $C, array $job, string $matId): array {
  $P = $C['products'][$job['prod']]; $F = $C['films'][$job['film']] ?? [];
  if(!coexOn($C, $P, $matId)) return [!empty($F['col']) ? 1.0 : 0.0, !empty($F['custom'])];
  $in = (string)($job['filmIn'] ?? ''); if($in === '' || !isset($C['films'][$in])) $in = coexInner($P, $job['film']); $I = $C['films'][$in] ?? [];
  return [(!empty($F['col']) ? 0.5 : 0) + (!empty($I['col']) && $in !== 'negru' ? 0.5 : 0), !empty($F['custom']) || !empty($I['custom'])];
}

/* ---------------- prețul (toate costurile fixe, clișeele incluse, împărțite pe cantitate) ---------------- */
function plateCost(array $C, float $w, float $h): float { $m = (float)$C['plateMargin']; $cm2 = ($w + 2*$m) * ($h + 2*$m) / 100; return max((float)$C['plateMin'], $cm2 * (float)$C['plateCm2']); }
/* suplimentul pentru folie subțire (aceeași regulă ca în pagină): sub P.thin.ref µm, P.thin.kg lei/kg la fiecare 5 µm */
function thinKg(array $P, int $thick): float { $T = $P['thin'] ?? null; if(!is_array($T) || (float)($T['kg'] ?? 0) <= 0 || (int)($T['ref'] ?? 0) <= 0 || $thick >= (int)$T['ref']) return 0.0; return ceil(((int)$T['ref'] - $thick)/5 - 1e-9) * (float)$T['kg']; }
function calcJob(array $job, ?int $qty = null, ?string $mat = null): array {
  $C = cfg(); $P = $C['products'][$job['prod']]; $V = $C['verso'] ?? [];
  $matId = $mat ?? $job['mat']; $M = $C['mats'][$matId] ?? $C['mats']['ldpe']; [$colShare, $filmCustom] = filmCost($C, $job, $matId);
  $qty = $qty ?? $job['qty'];
  $gr = grams($P, $job['size'], $matId, $job['thick'], $job['var'] ?? '');
  $kgUnit = ($P['unit'] ?? 'buc') === 'kg';
  $pieces = $kgUnit ? (int)round($qty*1000/max($gr, 0.01)) : $qty;
  $thinAdd = thinKg($P, (int)$job['thick']);                         // folie sub grosimea standard: lei/kg în plus la fiecare 5 µm
  $kgPrice = (float)$M['kg'] + $colShare*(float)$C['colorFilm'] + $thinAdd;
  $matC = $gr/1000 * $kgPrice * (1 + $C['scrap']/100);
  $conv = $kgUnit ? $P['conv']*$gr/1000 : $P['conv']/1000;
  $tape = $P['kind'] === 'plic' ? (float)($P['sizes'][$job['size']][0])/1000 * (float)($C['tapeM'] ?? 0) : 0;
  $nInk = count($job['plates']); $half = count(array_filter($job['plates'], fn($p) => $p['raster']));
  $nB = count(array_filter($job['plates'], fn($p) => $p['side'] === 'b')); $nF = $nInk - $nB;
  // tipar continuu (în linie): aceeași regulă ca în pagină (d6_price.js)
  $IL = (array)($C['inline'] ?? []); $inl = !empty($P['inline']) && !empty($IL['on']) && $nB === 0 && $half === 0 && $nF > 0 && $nF <= (int)($IL['maxInks'] ?? 1);
  $pK = (float)($C['printKg'] ?? 0);   // folia la rolă: tiparul se plătește pe kg, pentru fiecare culoare (ca în d6_price.js)
  if($inl) $print = (float)($IL['per1000'] ?? 0)/1000;
  elseif($kgUnit) $print = ($nF*$pK + $half*$pK*$C['halftone']/100)*$gr/1000;
  else $print = ($nF*$C['printInk'] + $nB*($V['printInk'] ?? $C['printInk']) + $half*$C['printInk']*$C['halftone']/100)/1000 + ($nB ? ($V['per1000'] ?? 0)/1000 : 0);
  $setupC = $inl ? (float)($IL['setup'] ?? 0) : $nF*$C['setupInk'] + $nB*($V['setupInk'] ?? $C['setupInk']);
  $varAdd = 0.0; foreach((array)($P['vars'] ?? []) as $vv) if(($vv['id'] ?? '') === ($job['var'] ?? '')) $varAdd = (float)($vv['add'] ?? 0)/1000;
  $varU = $matC + $conv + $print + $tape + $varAdd;
  $newInks = count(array_unique(array_map(fn($p) => $p['ink'], array_filter($job['plates'], fn($p) => $p['custom']))));
  $platesCost = 0.0; foreach($job['plates'] as $p) $platesCost += plateCost($C, $p['w'], $p['h']);
  $fixed = ($nInk ? $C['prepress'] : 0) + $setupC + $platesCost + $newInks*$C['newInk'] + ($nB ? ($V['fix'] ?? 0) : 0) + ($filmCustom ? (float)($C['customFilmFix'] ?? 0) : 0);
  $disc = $job['btd'] ? $C['btdPct']/100 : 0; $D = ctx()['dist'];
  $mg = $D && $D['margin'] !== null ? (float)$D['margin'] : (float)$C['margin']; $mgf = $D && $D['marginFix'] !== null ? (float)$D['marginFix'] : (float)$C['marginFix'];
  $pu = ($varU*(1 + $mg/100) + ($pieces > 0 ? $fixed*(1 + $mgf/100)/$pieces : 0)) * (1 - $disc);
  // politica de prețuri: reducerea treptei de cantitate și reducerea generală (campanie), la fel ca în pagină
  $td = tierDiscFor($P, (float)$qty); $pm = max(0.0, min(90.0, (float)($C['promo']['pct'] ?? 0)));
  $pu *= (1 - $td/100) * (1 - $pm/100);
  $dd = $D ? (float)$D['disc'] : 0.0; if($dd > 0) $pu *= 1 - $dd/100;
  $unit = $kgUnit ? $pu*$pieces/max($qty, 1) : $pu;
  $unit = round($unit, 4);
  $net = $unit*$qty; $vat = $net*$C['vat']/100;
  return ['unit' => $unit, 'net' => round($net, 2), 'vat' => round($vat, 2), 'gross' => round($net + $vat, 2), 'disc' => $disc, 'distDisc' => $dd, 'tierDisc' => $td, 'promo' => $pm, 'kg' => $kgUnit ? $qty : $gr*$qty/1000, 'grams' => round($gr, 3), 'nB' => $nB,
    'unitName' => $kgUnit ? 'kg' : 'buc', '_fixed' => $fixed, '_plates' => $platesCost, '_grams' => $gr, '_label' => geo($P, $job['size'], $job['var'] ?? '')['label'],
    '_kgPrice' => $kgPrice, '_thin' => $thinAdd, '_mat' => $matC, '_conv' => $conv, '_print' => $print, '_tape' => $tape, '_varAdd' => $varAdd, '_varU' => $varU, '_pieces' => $pieces, '_mg' => $mg, '_mgf' => $mgf, '_btd' => $disc,
    '_prep' => $nInk ? (float)$C['prepress'] : 0.0, '_setup' => $setupC, '_inks' => $newInks*$C['newInk'], '_nInk' => $nInk, 'inline' => $inl];
}
/* reducerea treptei de cantitate: cea mai mare treaptă atinsă (tierDisc[i] e procentul pentru tiers[i]) */
function tierDiscFor(array $P, float $qty): float { $v = 0.0; foreach(array_values((array)($P['tiers'] ?? [])) as $i => $q) if($qty >= (float)$q) $v = (float)(array_values((array)($P['tierDisc'] ?? []))[$i] ?? 0); return max(0.0, min(90.0, $v)); }
function quote(array $job): array {
  $r = calcJob($job); $C = cfg(); $P = $C['products'][$job['prod']];
  $t = $P['tiers']; if(!in_array($job['qty'], $t, true)) $t[] = $job['qty']; sort($t);
  $r['tiers'] = array_map(fn($q) => ['q' => $q, 'unit' => calcJob($job, $q)['unit']], $t);
  $r['mats'] = array_map(fn($m) => ['id' => $m, 'unit' => calcJob($job, null, $m)['unit']], $P['mats']);
  $r['matrix'] = []; foreach($t as $q) foreach($P['mats'] as $m) $r['matrix'][$q . '|' . $m] = calcJob($job, $q, $m)['unit'];
  // cât costă verso-ul: exact, din grafica de pe verso, sau estimat pentru o culoare dacă verso-ul e încă gol
  if($P['kind'] !== 'folie'){
    $front = array_values(array_filter($job['plates'], fn($p) => $p['side'] !== 'b')); $back = array_values(array_filter($job['plates'], fn($p) => $p['side'] === 'b')); $est = false;
    if(!$back || $job['sides'] !== 2){ $g = geo($P, $job['size'], $job['var'] ?? ''); $back = [['side' => 'b', 'ink' => $front[0]['ink'] ?? 'negru', 'custom' => false, 'w' => $g['pr']['b'][2]*0.5, 'h' => $g['pr']['b'][3]*0.25, 'raster' => false]]; $est = true; }
    $a = calcJob(['plates' => $front, 'sides' => 1] + $job); $b = calcJob(['plates' => array_merge($front, $back), 'sides' => 2] + $job);
    $r['verso'] = ['unit' => round(max(0, $b['unit'] - $a['unit']), 4), 'net' => round(max(0, $b['net'] - $a['net']), 2), 'est' => $est];
  }
  $D = ctx()['dist']; $r['dist'] = $D ? ['firma' => $D['firma'], 'disc' => (float)$D['disc'], 'own' => $D['margin'] !== null || $D['marginFix'] !== null] : null;
  return array_filter($r, fn($k) => $k[0] !== '_', ARRAY_FILTER_USE_KEY);   // costurile interne (clișee, costuri fixe) nu pleacă spre client
}

/* ---------------- livrare ---------------- */
function shipping(string $method, float $kg, array $client): array {
  $s = cfg()['ship'];
  if($method === 'ridicare') return ['method' => 'ridicare', 'cost' => 0.0, 'kg' => $kg, 'label' => 'Ridicare din fabrica din Focșani'];
  if($method === 'fan'){
    if($kg > $s['fanMaxKg']) fail('Prin curier trimitem până la ' . $s['fanMaxKg'] . ' kg. Alege transportul pe palet.');
    $cost = null;
    if(fanOn()){ try{ $cost = fanTariff($kg, $client); }catch(Throwable $e){ logLine('FAN tarif: ' . $e->getMessage()); } }
    if($cost === null) $cost = $s['fanBase'] + $s['fanKg']*$kg;
    return ['method' => 'fan', 'cost' => round((float)$cost, 2), 'kg' => $kg, 'label' => 'FAN Courier, 1-2 zile după producție'];
  }
  $pal = max(1, (int)ceil($kg/$s['palletKg']));
  return ['method' => 'pallex', 'cost' => round($pal*$s['pallex'], 2), 'kg' => $kg, 'pallets' => $pal, 'label' => $pal . ' ' . ($pal === 1 ? 'palet' : 'paleți') . ', transport paletizat'];
}

/* ---------------- HTTP spre servicii externe ---------------- */
function http(string $method, string $url, $body = null, array $headers = [], ?string $basic = null): array {
  $ch = curl_init($url);
  $o = [CURLOPT_RETURNTRANSFER => true, CURLOPT_CUSTOMREQUEST => $method, CURLOPT_TIMEOUT => 30, CURLOPT_CONNECTTIMEOUT => 10, CURLOPT_HTTPHEADER => $headers];
  if($body !== null) $o[CURLOPT_POSTFIELDS] = $body;
  if($basic) $o[CURLOPT_USERPWD] = $basic;
  curl_setopt_array($ch, $o);
  $res = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch); curl_close($ch);
  if($res === false) throw new RuntimeException('Conexiune eșuată: ' . $err);
  return [$code, $res];
}

/* ---------------- Stripe Checkout ---------------- */
function stripeCheckout(array $o): string {
  $s = settings(); if(!$s['stripeSecret']) fail('Plata cu cardul nu este configurată încă.');
  $amount = (int)round($o['price']['total']*100);
  $q = ['mode' => 'payment', 'locale' => 'ro', 'client_reference_id' => (string)$o['n'], 'customer_email' => $o['client']['mail'],
    'metadata' => ['order' => (string)$o['n']], 'payment_intent_data' => ['metadata' => ['order' => (string)$o['n']], 'description' => "Comanda {$o['id']} Electric SRL"],
    'line_items' => [['quantity' => 1, 'price_data' => ['currency' => 'ron', 'unit_amount' => $amount, 'product_data' => ['name' => "{$o['name']} · {$o['offer']}", 'description' => $o['spec']['label'] . ', ' . ni($o['spec']['qty']) . ' ' . unitW($o)]]]],
    'success_url' => apiUrl('/pay/stripe') . '&n=' . $o['n'] . '&sid={CHECKOUT_SESSION_ID}',
    'cancel_url' => siteUrl() . '?plata=anulata#oferta-' . $o['n']];
  [$c, $r] = http('POST', 'https://api.stripe.com/v1/checkout/sessions', http_build_query($q), [], $s['stripeSecret'] . ':');
  $j = json_decode($r, true);
  if($c >= 300 || empty($j['url'])){ logLine('Stripe: ' . $r); fail('Nu am putut deschide pagina de plată. Încearcă din nou peste câteva minute.'); }
  return $j['url'];
}
function stripeSession(string $sid): array {
  [$c, $r] = http('GET', 'https://api.stripe.com/v1/checkout/sessions/' . rawurlencode($sid), null, [], settings()['stripeSecret'] . ':');
  $j = json_decode($r, true); if($c >= 300 || !is_array($j)) throw new RuntimeException('Stripe: ' . $r);
  return $j;
}
function stripeVerify(string $payload, string $sig): ?array {
  $sec = settings()['stripeWebhook']; if(!$sec) return null;
  $t = null; $v1 = [];
  foreach(explode(',', $sig) as $p){ [$k, $v] = array_pad(explode('=', trim($p), 2), 2, ''); if($k === 't') $t = $v; if($k === 'v1') $v1[] = $v; }
  if(!$t || abs(time() - (int)$t) > 600) return null;
  $exp = hash_hmac('sha256', $t . '.' . $payload, $sec);
  foreach($v1 as $v) if(hash_equals($exp, $v)) return json_decode($payload, true);
  return null;
}

/* ---------------- Banca Transilvania iPay ---------------- */
function btBase(): string { return settings()['btSandbox'] ? 'https://ecclients-sandbox.btrl.ro/payment/rest/' : 'https://ecclients.btrl.ro/payment/rest/'; }
function btRegister(array $o): string {
  $s = settings(); if(!$s['btUser'] || !$s['btPass']) fail('Plata cu cardul nu este configurată încă.');
  $c = $o['client'];
  $bundle = ['orderCreationDate' => date('Y-m-d'), 'customerDetails' => ['email' => $c['mail'], 'phone' => preg_replace('/\D/', '', $c['tel']), 'contact' => $c['nume'],
    'deliveryInfo' => ['deliveryType' => $o['delivery']['method'] === 'ridicare' ? 'Ridicare' : 'Curier', 'country' => '642', 'city' => $c['oras'] ?: 'Focsani', 'postAddress' => mb_substr(($c['adr'] ?: 'B-dul Bucuresti 16A') . ', ' . ($c['jud'] ?? ''), 0, 50)],
    'billingInfo' => ['country' => '642', 'city' => $c['oras'] ?: 'Focsani', 'postAddress' => mb_substr($c['adr'] ?: 'B-dul Bucuresti 16A', 0, 50)]]];
  $q = ['userName' => $s['btUser'], 'password' => $s['btPass'], 'orderNumber' => $o['offer'] . '-' . substr((string)time(), -6), 'amount' => (int)round($o['price']['total']*100), 'currency' => '946',
    'returnUrl' => apiUrl('/pay/bt') . '&n=' . $o['n'], 'description' => "Comanda {$o['id']} Electric SRL", 'language' => 'ro', 'email' => $c['mail'], 'orderBundle' => json_encode($bundle, JSON_UNESCAPED_UNICODE)];
  [$code, $r] = http('POST', btBase() . 'register.do', http_build_query($q), ['Content-Type: application/x-www-form-urlencoded']);
  $j = json_decode($r, true);
  if(empty($j['formUrl'])){ logLine('BT iPay: ' . $r); fail('Nu am putut deschide pagina de plată a băncii. Încearcă din nou peste câteva minute.'); }
  return $j['formUrl'];
}
function btStatus(string $orderId): array {
  $s = settings();
  [$c, $r] = http('POST', btBase() . 'getOrderStatusExtended.do', http_build_query(['userName' => $s['btUser'], 'password' => $s['btPass'], 'orderId' => $orderId, 'language' => 'ro']), ['Content-Type: application/x-www-form-urlencoded']);
  $j = json_decode($r, true); if(!is_array($j)) throw new RuntimeException('BT: ' . $r);
  return $j;
}

/* ---------------- FAN Courier (API v2) ---------------- */
function fanOn(): bool { $s = settings(); return $s['fanUser'] && $s['fanPass'] && $s['fanClient']; }
function fanToken(bool $fresh = false): string {
  $t = json_decode((string)kv('fan_token', ''), true);
  if(!$fresh && $t && $t['exp'] > time() + 300) return $t['token'];
  $s = settings();
  [$c, $r] = http('POST', 'https://api.fancourier.ro/login?' . http_build_query(['username' => $s['fanUser'], 'password' => $s['fanPass']]), '');
  $j = json_decode($r, true); $tok = $j['data']['token'] ?? null;
  if(!$tok) throw new RuntimeException('FAN login: ' . mb_substr($r, 0, 300));
  kvSet('fan_token', json_encode(['token' => $tok, 'exp' => time() + 23*3600]));
  return $tok;
}
function fan(string $method, string $path, ?array $body = null, array $query = []): array {
  $q = $query ? '?' . http_build_query($query) : '';
  for($i = 0; $i < 2; $i++){
    [$c, $r] = http($method, 'https://api.fancourier.ro' . $path . $q, $body === null ? null : json_encode($body, JSON_UNESCAPED_UNICODE), ['Authorization: Bearer ' . fanToken($i > 0), 'Content-Type: application/json', 'Accept: application/json']);
    if($c === 401 && $i === 0) continue;
    if(str_starts_with(ltrim($r), '%PDF')) return ['pdf' => $r];
    $j = json_decode($r, true);
    if($c >= 300 || !is_array($j)) throw new RuntimeException("FAN $path ($c): " . mb_substr($r, 0, 400));
    return $j;
  }
  throw new RuntimeException('FAN: autentificare eșuată');
}
function fanBox(float $kg): array { $kg = max(1, $kg); $side = (int)min(80, max(30, round(pow($kg*6000, 1/3)))); return ['length' => $side, 'width' => $side, 'height' => $side]; }
function fanTariff(float $kg, array $c): ?float {
  $s = settings();
  $j = fan('GET', '/reports/awb/internal-tariff', null, ['clientId' => $s['fanClient'], 'info' => ['service' => $s['fanService'], 'payment' => 'sender', 'weight' => max(1, (int)ceil($kg)), 'packages' => ['parcel' => 1, 'envelope' => 0], 'dimensions' => fanBox($kg)], 'recipient' => ['locality' => $c['oras'] ?? '', 'county' => $c['jud'] ?? '']]);
  $t = $j['data']['total'] ?? null;
  return $t === null ? null : (float)$t;
}
function fanAwb(array $o): string {
  $s = settings(); $c = $o['client']; $kg = (float)($o['delivery']['kg'] ?? 1);
  $sh = ['info' => ['service' => $s['fanService'], 'packages' => ['parcel' => max(1, (int)ceil($kg/25)), 'envelope' => 0], 'weight' => max(1, (int)ceil($kg)), 'payment' => 'sender', 'returnPayment' => null,
      'observation' => "Comanda {$o['id']}", 'content' => mb_substr(($o['name'] ?? 'Ambalaje') . ' personalizate', 0, 50), 'dimensions' => fanBox($kg), 'costCenter' => 'DESIGNER', 'options' => []],
    'recipient' => ['name' => $c['firma'] ?: $c['nume'], 'contactPerson' => $c['nume'], 'phone' => preg_replace('/[^\d+]/', '', $c['tel']), 'email' => $c['mail'],
      'address' => ['county' => $c['jud'], 'locality' => $c['oras'], 'street' => $c['adr'], 'streetNo' => '', 'zipCode' => '']]];
  $j = fan('POST', '/intern-awb', ['clientId' => (int)$s['fanClient'], 'shipments' => [$sh]]);
  $awb = $j['response'][0]['awbNumber'] ?? null;
  if(!$awb) throw new RuntimeException('FAN AWB: ' . mb_substr(json_encode($j['response'][0]['errors'] ?? $j, JSON_UNESCAPED_UNICODE), 0, 400));
  return (string)$awb;
}
function fanLabel(string $awb): string { $j = fan('GET', '/awb/label', null, ['clientId' => settings()['fanClient'], 'awbs' => [$awb], 'pdf' => 1, 'format' => 'A6']); return $j['pdf'] ?? ''; }
function fanPickup(array $o, string $date): void {
  $kg = (float)($o['delivery']['kg'] ?? 1);
  fan('POST', '/order', ['clientId' => (int)settings()['fanClient'], 'info' => ['awbNumber' => $o['awb'], 'packages' => ['parcel' => max(1, (int)ceil($kg/25)), 'envelope' => 0], 'weight' => max(1, (int)ceil($kg)), 'dimensions' => fanBox($kg), 'orderType' => 'Standard', 'pickupDate' => $date, 'pickupHours' => ['first' => '10:00', 'second' => '16:00']]]);
}
function fanTrack(string $awb): array { $j = fan('GET', '/reports/awb/tracking', null, ['clientId' => settings()['fanClient'], 'awb' => [$awb], 'language' => 'ro']); return $j['data'][0]['events'] ?? []; }

/* ---------------- comenzi ---------------- */
function unitW(array $o): string { return ((cfg()['products'][$o['spec']['prod']]['unit'] ?? 'buc') === 'kg') ? 'kg' : 'bucăți'; }
function orderDir(int $n): string { $d = dataDir() . '/comenzi/' . $n; if(!is_dir($d)) @mkdir($d, 0775, true); return $d; }
function loadOrder(int $n): ?array {
  $s = db()->prepare('SELECT * FROM eld_orders WHERE n = ?'); $s->execute([$n]); $r = $s->fetch();
  if(!$r) return null;
  $o = json_decode($r['data'], true); $o['_token'] = $r['token'];
  if($o['status'] === 'oferta' && $o['validUntil'] < now()) $o['status'] = 'expirata';
  return $o;
}
function saveOrder(array $o): void {
  $tok = $o['_token'] ?? ''; unset($o['_token']);
  if($o['status'] === 'expirata') $o['status'] = 'oferta';
  $o['updated'] = now();
  $d = db(); $j = json_encode($o, JSON_UNESCAPED_UNICODE);
  $did = isset($o['dist']['id']) ? (int)$o['dist']['id'] : null;
  $u = $d->prepare('UPDATE eld_orders SET status = ?, updated = ?, data = ?, dist_id = ? WHERE n = ?'); $u->execute([$o['status'], $o['updated'], $j, $did, $o['n']]);
  if(!$u->rowCount()) $d->prepare('INSERT INTO eld_orders (n, token, project_id, status, created, updated, email, data, dist_id) VALUES (?,?,?,?,?,?,?,?,?)')->execute([$o['n'], $tok, $o['projectId'], $o['status'], $o['created'], $o['updated'], $o['client']['mail'], $j, $did]);
}
function publicOrder(array $o): array {
  $p = $o; unset($p['_token'], $p['job'], $p['notes'], $p['internal'], $p['pay']['ref']);
  $p['thumb'] = apiUrl('/thumb') . '&n=' . $o['n'] . '&k=' . sign('t' . $o['n']);
  return $p;
}
function setStatus(array &$o, string $st, string $why = ''): void { $o['status'] = $st; $o['events'][] = ['t' => now(), 's' => $st] + ($why ? ['m' => $why] : []); if(in_array($st, ['anulata', 'expirata'], true) && isset($o['n'])) codeRelease((int)$o['n'], empty($o['pay']['paidAt'])); }
function orderLink(array $o, string $view = 'comanda'): string { return siteUrl() . '?cont=' . ($o['_token'] ?? '') . '#' . $view . '-' . $o['n']; }

/* după plată: confirmare, verificare, comanda de clișee — automat */
function markPaid(int $n, string $provider, string $ref, float $amount): bool {
  $o = loadOrder($n); if(!$o) return false;
  if(!in_array($o['status'], ['oferta', 'expirata', 'acceptata'], true)) return true;     // deja procesată
  if(abs($amount - $o['price']['total']) > 0.01){ logLine("Plată $provider cu sumă diferită pentru comanda $n: $amount ≠ {$o['price']['total']}"); notifyOffice("Plată cu sumă diferită · comanda {$o['id']}", "<p>Plata $provider ($ref) are suma " . nf($amount) . " lei, iar oferta " . nf($o['price']['total']) . " lei. Verifică manual.</p>"); return false; }
  $o['pay'] = ['provider' => $provider, 'ref' => $ref, 'amount' => $amount, 'at' => now(), 'paidAt' => now()];
  setStatus($o, 'platita'); setStatus($o, 'verificare');
  saveOrder($o); codeUse($o);
  mailClient($o, 'platita');
  notifyOffice("Comandă plătită · {$o['id']} · " . nf($o['price']['total']) . ' lei', officeSummary($o) . '<p><a href="' . h(siteUrl() . 'admin/?n=' . $o['n']) . '">Deschide comanda în administrare</a></p>', orderFiles($o['n']));
  if(settings()['platesAuto'] === 'plata'){ plateEnqueue($o, 'plată confirmată ' . $provider); try{ plateRun($n); }catch(Throwable $e){ logLine('Clișee ' . $n . ': ' . $e->getMessage()); } }
  return true;
}
function orderFiles(int $n): array { $d = orderDir($n); $out = []; foreach(['fata.svg', 'verso.svg', 'previzualizare.png'] as $f) if(is_file("$d/$f")) $out[] = "$d/$f"; return $out; }
function plateOrderText(array $o): string {
  $C = cfg(); $t = "COMANDĂ CLIȘEE FLEXO — Electric SRL\nComanda: {$o['id']} ({$o['offer']}) · " . date('d.m.Y') . "\nProdus: " . ($C['products'][$o['spec']['prod']]['n'] ?? '') . ", {$o['spec']['label']}\n";
  $K = 2*M_PI*($C['plateT'] - $C['mylar']); $dist = $K*100/$C['repeat'];
  $t .= "Material clișeu: fotopolimer {$C['plateT']} mm (digital, LAMS), bandă de montaj conform cilindrului\nDistorsiune pe direcția de tipar: " . nf($dist, 2) . " % (raport {$C['repeat']} mm)\nRastru: {$C['lpi']} lpi, punct minim {$C['minDot']} %\n\n";
  $i = 0;
  foreach($o['plates'] as $p){ $i++; $t .= sprintf("%d. %s · %s%s · %s x %s mm · %s\n", $i, $p['side'] === 'b' ? 'Verso' : 'Față', $p['name'] ?? $p['ink'], !empty($p['ref']) ? " ({$p['ref']})" : '', nf($p['pw'], 0), nf($p['ph'], 0), !empty($p['raster']) ? 'rastru, unghi ' . nf($p['ang'] ?? 0, 1) . '°' : 'plin'); }
  $t .= "\nFișierele de separație (SVG, la scară 1:1 în mm) sunt atașate. Negru = zonă cu cerneală. " . (!empty($o['internal']['outlined']) ? "Textele sunt convertite în contururi.\n" : "ATENȚIE: unele texte nu au putut fi convertite în contururi; verificați fonturile.\n") . "Vă rugăm confirmați termenul de livrare la " . settings()['officeMail'] . ".\n";
  return $t;
}
/* trimiterea directă de altădată, păstrată doar pentru compatibilitate: acum totul trece prin coada din proofs.php */
function sendPlates(int $n): void {
  $o = loadOrder($n); if(!$o) return;
  plateEnqueue($o, 'manual'); plateRun($n); return;
  $d = orderDir($n); $txt = plateOrderText($o); file_put_contents("$d/comanda-clisee.txt", $txt);
  $files = glob("$d/cliseu-*.svg") ?: [];
  $att = $files;
  if(class_exists('ZipArchive') && $files){ $z = new ZipArchive(); $zp = "$d/clisee-{$o['id']}.zip"; if($z->open($zp, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true){ foreach($files as $f) $z->addFile($f, basename($f)); $z->addFromString('comanda-clisee.txt', $txt); $z->close(); $att = [$zp]; } }
  $to = settings()['platesMail'] ?: settings()['officeMail'];
  sendMail($to, "Comandă clișee flexo · {$o['id']} · " . count($o['plates']) . ' bucăți', '<pre style="font:14px/1.45 Consolas,monospace">' . h($txt) . '</pre>', $att, settings()['officeMail']);
  setStatus($o, 'clisee', 'trimisă la ' . $to); saveOrder($o);
}
function officeSummary(array $o): string {
  $c = $o['client']; $C = cfg();
  $rows = [['Client', ($c['firma'] ? $c['firma'] . ' (' . $c['cui'] . '), ' : '') . $c['nume']], ['Telefon', $c['tel']], ['E-mail', $c['mail']], ['Produs', ($C['products'][$o['spec']['prod']]['n'] ?? '') . ', ' . $o['spec']['label']],
    ['Material', ($C['mats'][$o['spec']['mat']]['n'] ?? $o['spec']['mat']) . ', ' . $o['spec']['thick'] . ' µm, folie ' . mb_strtolower(filmLabel($C, $o['spec'])) . (isset($o['spec']['grams']) ? ', ' . nf($o['spec']['grams']) . ' g/buc' : '')], ['Tipar', $o['spec']['imp'] ?? ''], ['Cantitate', ni($o['spec']['qty']) . ' ' . unitW($o)],
    ['Bags to Door', !empty($o['spec']['btd']) ? 'da, chenarul pe ambalaj' : 'nu'], ['Export', !empty($o['client']['export']) ? 'da (sub 50 µm, livrare în afara României)' : 'nu'], ['Livrare', $o['delivery']['label'] . ($o['delivery']['method'] !== 'ridicare' ? ' · ' . $c['adr'] . ', ' . $c['oras'] . ', ' . $c['jud'] : '')],
    ['Plată', PAY_N[$o['payMethod'] ?? ''] ?? '-'], ['Distribuitor', isset($o['dist']['firma']) ? $o['dist']['firma'] . ' (−' . nf($o['dist']['disc'] ?? 0) . '%)' : 'nu'], ['Cod de reducere', !empty($o['price']['code']) ? $o['price']['code'] . ' · ' . $o['price']['codeLabel'] . ' · −' . nf($o['price']['codeDisc']) . ' lei' : 'nu'],
    ['Total cu TVA', nf($o['price']['total']) . ' lei'], ['Observații', $c['obs'] ?? '']];
  return '<table cellpadding="6" style="border-collapse:collapse;font:14px Arial">' . implode('', array_map(fn($r) => '<tr><td style="color:#667;border-bottom:1px solid #eee">' . h($r[0]) . '</td><td style="border-bottom:1px solid #eee"><b>' . h($r[1]) . '</b></td></tr>', $rows)) . '</table>';
}

/* ---------------- e-mailuri ---------------- */
function mailWrap(string $title, string $body): string {
  return '<!doctype html><html><body style="margin:0;background:#f3f4f7;font:15px/1.5 Arial,Helvetica,sans-serif;color:#1d2030"><div style="max-width:620px;margin:0 auto;padding:18px">'
    . '<div style="background:#e6332a;border-radius:14px 14px 0 0;padding:14px 20px;color:#fff;font-weight:700;font-size:18px">electric · Designer de ambalaje</div>'
    . '<div style="background:#fff;border-radius:0 0 14px 14px;padding:20px"><h2 style="margin:0 0 10px;font-size:20px">' . h($title) . '</h2>' . $body . '</div>'
    . '<p style="color:#778;font-size:12px;text-align:center">Electric SRL · B-dul București 16A, Focșani · +40 237 22 10 82 · office@electricsrl.ro</p></div></body></html>';
}
/* toleranța de cantitate (±%): în e-mailurile cu oferta și comanda, ca în pagină */
function tolLine(): string { $T = (array)(cfg()['tol'] ?? []); $p = (float)($T['pct'] ?? 0); if($p <= 0) return ''; $d = (float)($T['disc'] ?? 0);
  return '<p style="color:#556;font-size:13px">Cantitatea livrată poate ieși cu până la ' . nf($p, 0) . '% mai mare sau mai mică decât comanda. Diferența în minus ți-o returnăm, iar cantitatea în plus o facturăm ' . ($d > 0 ? 'cu ' . nf($d, 0) . '% reducere' : 'cu reducere') . '.</p>'; }
function btn(string $url, string $t): string { return '<p><a href="' . h($url) . '" style="display:inline-block;background:#e6332a;color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:999px">' . h($t) . '</a></p>'; }
function mailClient(array $o, string $what): void {
  $c = $o['client']; $hi = '<p>Bună ziua, ' . h($c['nume']) . ',</p>';
  if($what === 'oferta'){
    $b = $hi . '<p>Oferta <b>' . h($o['offer']) . '</b> pentru proiectul <b>' . h($o['name']) . '</b> este gata: ' . ni($o['spec']['qty']) . ' ' . unitW($o) . ', ' . nf($o['price']['unit'], 4) . ' lei/' . (unitW($o) === 'kg' ? 'kg' : 'buc') . ' + TVA, total <b>' . nf($o['price']['total']) . ' lei cu TVA</b>, transportul inclus. Clișeele de tipar sunt incluse.</p><p>Oferta este valabilă până la ' . date('d.m.Y', (int)($o['validUntil']/1000)) . '. Termen de execuție: ' . h(cfg()['lead']) . '.</p>' . btn(orderLink($o, 'oferta'), 'Vezi oferta și comandă');
    sendMail($c['mail'], "Oferta {$o['offer']} · {$o['name']}", mailWrap('Oferta ta este gata', $b . tolLine()));
  } elseif($what === 'platita'){
    $b = $hi . '<p>Am primit plata de <b>' . nf($o['price']['total']) . ' lei</b> pentru comanda <b>' . h($o['id']) . '</b>. Verificăm acum grafica pentru tipar și comandăm clișeele. Factura o primești pe e-mail.</p>' . btn(orderLink($o), 'Urmărește comanda');
    sendMail($c['mail'], "Plată confirmată · comanda {$o['id']}", mailWrap('Mulțumim! Comanda a intrat în lucru', $b . tolLine()));
  } elseif($what === 'acceptata' || $what === 'termen'){
    $F = sellerInfo(); $bank = trim((string)settings()['bankText']); $p = $o['price'];
    $rows = '<table cellpadding="6" style="border-collapse:collapse;font:14px Arial;width:100%">'
      . '<tr><td style="border-bottom:1px solid #eee">' . h(($o['name'] ?? '') . ', ' . ni($o['spec']['qty']) . ' ' . unitW($o)) . '</td><td align="right" style="border-bottom:1px solid #eee">' . nf($p['net']) . ' lei</td></tr>'
      . (!empty($p['code']) ? '<tr><td style="border-bottom:1px solid #eee">Cod ' . h($p['code']) . ' (' . h($p['codeLabel']) . ')</td><td align="right" style="border-bottom:1px solid #eee">−' . nf($p['codeDisc']) . ' lei</td></tr>' : '')
      . '<tr><td style="border-bottom:1px solid #eee">Transport</td><td align="right" style="border-bottom:1px solid #eee">' . nf($p['ship']) . ' lei</td></tr>'
      . '<tr><td style="border-bottom:1px solid #eee">TVA ' . nf($p['vatPct'], 0) . '%</td><td align="right" style="border-bottom:1px solid #eee">' . nf($p['vat'] ?? 0) . ' lei</td></tr>'
      . '<tr><td><b>Total de plată</b></td><td align="right"><b>' . nf($p['total']) . ' lei</b></td></tr></table>';
    $pay = '<p style="background:#f3f4f7;border-radius:10px;padding:10px 12px">Beneficiar: <b>' . h($F['nume']) . '</b>, CUI ' . h($F['cui']) . ($F['iban'] ? '<br>IBAN: <b>' . h($F['iban']) . '</b>' . ($F['banca'] ? ', ' . h($F['banca']) : '') : '') . ($bank ? '<br>' . nl2br(h($bank)) : '') . '<br>Mențiune la plată: <b>' . h('PF-' . $o['n']) . '</b></p>';
    if($what === 'acceptata'){
      $b = $hi . '<p>Comanda <b>' . h($o['id']) . '</b> pentru <b>' . h($o['name']) . '</b> este înregistrată. Mai jos ai factura proformă <b>PF-' . (int)$o['n'] . '</b>; o poți descărca și în PDF din pagina comenzii. Comanda intră în producție după ce primim plata (proforma e valabilă ' . (int)$F['opDays'] . ' zile lucrătoare).</p>' . $rows . $pay . btn(orderLink($o), 'Vezi comanda și proforma');
      sendMail($c['mail'], "Factura proformă PF-{$o['n']} · comanda {$o['id']}", mailWrap('Comanda ta este înregistrată', $b . tolLine()));
    } else {
      $due = date('d.m.Y', (int)(($o['pay']['due'] ?? now())/1000));
      $b = $hi . '<p>Comanda <b>' . h($o['id']) . '</b> pentru <b>' . h($o['name']) . '</b> a intrat în lucru. Plata se face prin ordin de plată până la <b>' . $due . '</b>, pe baza facturii pe care o primești la livrare.</p>' . $rows . $pay . btn(orderLink($o), 'Urmărește comanda');
      sendMail($c['mail'], "Comanda {$o['id']} a intrat în lucru · plată la termen", mailWrap('Comanda ta a intrat în lucru', $b . tolLine()));
    }
  } elseif($what === 'expediata'){
    $tr = !empty($o['awb']) ? '<p>AWB FAN Courier: <b>' . h($o['awb']) . '</b>. <a href="https://www.fancourier.ro/awb-tracking/?tracking=' . rawurlencode($o['awb']) . '">Urmărește coletul</a>.</p>' : ($o['delivery']['method'] === 'ridicare' ? '<p>Comanda este gata de ridicare din fabrica noastră din Focșani, B-dul București 16A, luni–vineri 8–16.</p>' : '<p>Comanda a plecat cu transport paletizat. Te sună șoferul înainte de livrare.</p>');
    sendMail($c['mail'], "Comanda {$o['id']} a plecat spre tine", mailWrap($o['delivery']['method'] === 'ridicare' ? 'Comanda este gata' : 'Comanda a fost expediată', $hi . $tr . btn(orderLink($o), 'Vezi comanda')));
  }
}
function notifyOffice(string $subj, string $html, array $att = []): void { try{ sendMail(settings()['officeMail'], $subj, mailWrap($subj, $html), $att); }catch(Throwable $e){ logLine('Mail birou: ' . $e->getMessage()); } }
function sendMail(string $to, string $subject, string $html, array $attach = [], string $replyTo = ''): bool {
  $s = settings();
  if(!okMail($to)){ logLine("Mail fără destinatar valid: $subject"); return false; }
  $bnd = 'eld' . bin2hex(random_bytes(8)); $from = $s['mailFrom'];
  $hdr = ['From' => '=?UTF-8?B?' . base64_encode($s['mailFromName']) . "?= <$from>", 'To' => $to, 'Subject' => '=?UTF-8?B?' . base64_encode($subject) . '?=', 'Date' => date('r'), 'Message-ID' => '<' . bin2hex(random_bytes(10)) . '@' . (explode('@', $from)[1] ?? 'electricsrl.ro') . '>', 'MIME-Version' => '1.0', 'Content-Type' => "multipart/mixed; boundary=\"$bnd\""];
  if($replyTo && okMail($replyTo)) $hdr['Reply-To'] = $replyTo;
  $text = trim(html_entity_decode(strip_tags(preg_replace('/<(br|\/p|\/tr|\/h2)>/i', "\n", $html)), ENT_QUOTES, 'UTF-8'));
  $alt = 'alt' . $bnd;
  $body = "--$bnd\r\nContent-Type: multipart/alternative; boundary=\"$alt\"\r\n\r\n--$alt\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text))
    . "--$alt\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html)) . "--$alt--\r\n";
  foreach($attach as $f){ if(!is_file($f)) continue; $nm = basename($f); $body .= "--$bnd\r\nContent-Type: application/octet-stream; name=\"$nm\"\r\nContent-Disposition: attachment; filename=\"$nm\"\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode((string)file_get_contents($f))); }
  $body .= "--$bnd--\r\n";
  try{
    if($s['smtpHost']) smtpSend($to, $hdr, $body);
    else { $h2 = $hdr; unset($h2['To'], $h2['Subject']); $hs = implode("\r\n", array_map(fn($k, $v) => "$k: $v", array_keys($h2), $h2)); if(!mail($to, $hdr['Subject'], $body, $hs, '-f' . $from)) throw new RuntimeException('mail() a refuzat trimiterea'); }
    logLine("Mail trimis către $to: $subject"); return true;
  }catch(Throwable $e){ logLine("Mail EȘUAT către $to ($subject): " . $e->getMessage()); return false; }
}
function smtpSend(string $to, array $hdr, string $body): void {
  $s = settings(); $host = $s['smtpHost']; $port = (int)$s['smtpPort']; $sec = $s['smtpSecure'];
  $fp = @stream_socket_client(($sec === 'ssl' ? 'ssl://' : 'tcp://') . "$host:$port", $en, $es, 20, STREAM_CLIENT_CONNECT, stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true]]));
  if(!$fp) throw new RuntimeException("SMTP $host:$port: $es");
  stream_set_timeout($fp, 25);
  $rd = function() use ($fp){ $d = ''; while(($l = fgets($fp, 1024)) !== false){ $d .= $l; if(strlen($l) < 4 || $l[3] === ' ') break; } return $d; };
  $cmd = function(string $c, array $ok) use ($fp, $rd){ if($c !== '') fwrite($fp, $c . "\r\n"); $r = $rd(); if(!in_array((int)substr($r, 0, 3), $ok, true)) throw new RuntimeException('SMTP: ' . trim($r) . ' (la ' . (str_starts_with($c, 'AUTH') || $c === '' ? 'conectare' : strtok($c, ' ')) . ')'); return $r; };
  $cmd('', [220]); $me = 'electricsrl.ro';
  $cmd("EHLO $me", [250]);
  if($sec === 'tls'){ $cmd('STARTTLS', [220]); if(!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) throw new RuntimeException('SMTP: STARTTLS eșuat'); $cmd("EHLO $me", [250]); }
  if($s['smtpUser']){ $cmd('AUTH LOGIN', [334]); $cmd(base64_encode($s['smtpUser']), [334]); $cmd(base64_encode($s['smtpPass']), [235]); }
  $cmd('MAIL FROM:<' . $s['mailFrom'] . '>', [250]); $cmd("RCPT TO:<$to>", [250, 251]); $cmd('DATA', [354]);
  $msg = implode("\r\n", array_map(fn($k, $v) => "$k: $v", array_keys($hdr), $hdr)) . "\r\n\r\n" . preg_replace('/^\./m', '..', $body);
  fwrite($fp, $msg . "\r\n.\r\n"); $cmd('', [250]); $cmd('QUIT', [221]); fclose($fp);
}
