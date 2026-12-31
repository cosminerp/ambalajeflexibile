<?php
/* ELECTRIC · Designer de ambalaje — API.  Toate cererile: api/index.php?r=/cale */
declare(strict_types=1);
require __DIR__ . '/lib.php';

$r = '/' . trim((string)($_GET['r'] ?? ''), '/');
$m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$tok = (string)($_SERVER['HTTP_X_ELD_CLIENT'] ?? '');
if(!preg_match('/^[a-f0-9]{36}$/', $tok)) $tok = '';
$dtok = (string)($_SERVER['HTTP_X_ELD_DIST'] ?? '');

function out($d, int $code = 200): never { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); echo json_encode($d, JSON_UNESCAPED_UNICODE); exit; }
function body(): array {
  $raw = file_get_contents('php://input') ?: '';
  if(strlen($raw) > 40*1024*1024) fail('Proiectul este prea mare (peste 40 MB). Folosește imagini mai mici.', 413);
  $j = json_decode($raw, true); return is_array($j) ? $j : [];
}
function needTok(string $t): string { if(!$t) fail('Sesiune lipsă. Reîncarcă pagina.', 401); return $t; }
function back(string $url): never { header('Location: ' . $url, true, 303); exit; }

try{
  ctx(['dist' => distFromToken($dtok)]);
  /* ---------- configurație publică: fără costuri și adaosuri (prețurile le calculează serverul) ---------- */
  if($r === '/config'){
    $c = cfg(); $s = settings();
    foreach(['colorFilm','scrap','printInk','halftone','margin','marginFix','prepress','setupInk','newInk','plateCm2','plateMin','customFilmFix','tapeM','verso'] as $k) unset($c[$k]);
    foreach($c['mats'] as &$mm) unset($mm['kg']); unset($mm);
    foreach($c['products'] as &$pp) unset($pp['conv']); unset($pp);
    $c['payProvider'] = $s['pay']; $c['fanApi'] = fanOn(); $c['remotePrice'] = 1;
    $c['fromPrice'] = [];
    foreach(cfg()['products'] as $k => $P){ if(isset($P['on']) && !$P['on']) continue; try{ $g = geo($P, (int)$P['d']['size'], $P['d']['var'] ?? ''); $q = max($P['tiers']);
      $j = ['prod' => $k, 'size' => (int)$P['d']['size'], 'mat' => $P['d']['mat'], 'thick' => (int)$P['d']['thick'], 'film' => $P['d']['film'], 'filmIn' => '', 'var' => $P['d']['var'] ?? '', 'qty' => $q, 'btd' => false, 'sides' => 1, 'plates' => [['side' => 'f', 'ink' => 'negru', 'custom' => false, 'w' => $g['pr']['f'][2]*0.5, 'h' => $g['pr']['f'][3]*0.3, 'raster' => false]]];
      $c['fromPrice'][$k] = ['unit' => calcJob($j)['unit'], 'qty' => $q]; }catch(Throwable $e){} }
    $D = ctx()['dist'];
    out(['cfg' => $c, 'pay' => payMethodsFor($D), 'seller' => sellerInfo(), 'dist' => $D ? distPublic($D) : null]);
  }
  /* ---------- preț (cu codul de reducere, dacă e trimis) ---------- */
  if($r === '/quote' && $m === 'POST'){
    $b = body(); $job = cleanJob($b); $q = quote($job);
    if(trim((string)($b['code'] ?? '')) !== '') $q['code'] = codeEval((string)$b['code'], $job, (float)$q['net'], '', ctx()['dist']);
    out($q);
  }
  /* ---------- transportul, exact cum îl calculează comanda ---------- */
  if($r === '/ship' && $m === 'POST'){
    $b = body(); $job = cleanJob((array)($b['job'] ?? [])); $c = (array)($b['client'] ?? []);
    $method = in_array($b['delivery'] ?? '', ['fan', 'pallex', 'ridicare'], true) ? $b['delivery'] : 'pallex';
    try{ $sh = shipping($method, calcJob($job)['kg']*1.04, ['jud' => str($c['jud'] ?? '', 40), 'oras' => str($c['oras'] ?? '', 80), 'adr' => str($c['adr'] ?? '', 200)]); out($sh + ['ok' => true]); }
    catch(EldError $e){ out(['ok' => false, 'label' => $e->getMessage()]); }
  }
  /* ---------- contul de distribuitor ---------- */
  if($r === '/dist/login' && $m === 'POST'){ $b = body(); out(distLogin(str($b['email'] ?? '', 160), (string)($b['pass'] ?? ''))); }
  if($r === '/dist/me'){ $D = ctx()['dist']; out(['dist' => $D ? distPublic($D) : null, 'pay' => payMethodsFor($D)]); }
  if($r === '/dist/logout' && $m === 'POST'){ distLogout($dtok); out(['ok' => true]); }

  /* ---------- proiecte ---------- */
  if($r === '/projects/new' && $m === 'POST'){ needTok($tok); out(['id' => 'FP-' . nextSeq('seq_project', 1047)]); }
  if($r === '/projects' && $m === 'GET'){
    needTok($tok);
    $s = db()->prepare('SELECT id, name, prod, label, qty, created, updated, order_n, thumb FROM eld_projects WHERE token = ? ORDER BY updated DESC LIMIT 300'); $s->execute([$tok]);
    $list = [];
    foreach($s->fetchAll() as $p){
      $o = $p['order_n'] ? loadOrder((int)$p['order_n']) : null;
      $list[] = ['id' => $p['id'], 'name' => $p['name'], 'prod' => $p['prod'], 'label' => $p['label'], 'qty' => (int)$p['qty'], 'created' => (int)$p['created'], 'updated' => (int)$p['updated'], 'orderN' => $p['order_n'] ? (int)$p['order_n'] : null, 'thumb' => $p['thumb'],
        'order' => $o ? ['n' => $o['n'], 'status' => $o['status'], 'events' => $o['events']] : null];
    }
    out(['projects' => $list]);
  }
  if($r === '/projects' && $m === 'POST'){
    needTok($tok); $b = body();
    $id = str($b['id'] ?? '', 32); if(!preg_match('/^FP-\d{1,9}$/', $id)) fail('Cod de proiect invalid.');
    $own = db()->prepare('SELECT token FROM eld_projects WHERE id = ?'); $own->execute([$id]); $t = $own->fetchColumn();
    if($t !== false && $t !== $tok) fail('Proiectul aparține altui cont.', 403);
    $thumb = (string)($b['thumb'] ?? ''); if(!str_starts_with($thumb, 'data:image/') || strlen($thumb) > 600000) $thumb = '';
    $design = json_encode($b['design'] ?? null, JSON_UNESCAPED_UNICODE);
    $row = [str($b['name'] ?? 'Proiect', 200), str($b['prod'] ?? '', 20), str($b['label'] ?? '', 200), (int)($b['qty'] ?? 0), (int)($b['created'] ?? now()), now(), ($b['orderN'] ?? null) ? (int)$b['orderN'] : null, $thumb, $design];
    if($t === false) db()->prepare('INSERT INTO eld_projects (name, prod, label, qty, created, updated, order_n, thumb, design, id, token) VALUES (?,?,?,?,?,?,?,?,?,?,?)')->execute(array_merge($row, [$id, $tok]));
    else db()->prepare('UPDATE eld_projects SET name=?, prod=?, label=?, qty=?, created=?, updated=?, order_n=COALESCE(?, order_n), thumb=?, design=? WHERE id=?')->execute(array_merge($row, [$id]));
    out(['ok' => true]);
  }
  if(preg_match('#^/projects/(FP-\d{1,9})$#', $r, $mm)){
    needTok($tok);
    if($m === 'DELETE'){ db()->prepare('DELETE FROM eld_projects WHERE id = ? AND token = ? AND order_n IS NULL')->execute([$mm[1], $tok]); out(['ok' => true]); }
    $s = db()->prepare('SELECT * FROM eld_projects WHERE id = ? AND token = ?'); $s->execute([$mm[1], $tok]); $p = $s->fetch();
    if(!$p) fail('Proiectul nu a fost găsit.', 404);
    out(['project' => ['id' => $p['id'], 'name' => $p['name'], 'prod' => $p['prod'], 'created' => (int)$p['created'], 'orderN' => $p['order_n'] ? (int)$p['order_n'] : null, 'design' => json_decode((string)$p['design'], true)]]);
  }

  /* ---------- cerere de ofertă → ofertă automată ---------- */
  if($r === '/orders' && $m === 'POST'){
    needTok($tok); $b = body();
    $job = cleanJob((array)($b['job'] ?? []));
    checkDesign($job, $b['design'] ?? null);
    $c = (array)($b['client'] ?? []);
    $cl = ['tip' => ($c['tip'] ?? '') === 'pf' ? 'pf' : 'pj', 'firma' => str($c['firma'] ?? '', 160), 'cui' => str($c['cui'] ?? '', 30), 'nume' => str($c['nume'] ?? '', 120), 'tel' => str($c['tel'] ?? '', 40), 'mail' => str($c['mail'] ?? '', 160),
      'jud' => str($c['jud'] ?? '', 40), 'oras' => str($c['oras'] ?? '', 80), 'adr' => str($c['adr'] ?? '', 200), 'obs' => str($c['obs'] ?? '', 1500)];
    if($cl['tip'] === 'pj' && !$cl['firma']) fail('Completează numele companiei.');
    if(!$cl['nume'] || !$cl['tel'] || !okMail($cl['mail'])) fail('Completează persoana de contact, telefonul și un e-mail valid.');
    if(empty($c['gdpr'])) fail('Este nevoie de acordul pentru folosirea datelor.');
    $PP = cfg()['products'][$job['prod']];
    if(!empty($PP['handles']) && $job['thick'] < 50 && empty($c['export'])) fail('Sub 50 µm, sacoșele cu mâner se livrează doar în afara României. Confirmă acest lucru în formular.');
    $cl['export'] = !empty($c['export']);
    $method = in_array($b['delivery'] ?? '', ['fan', 'pallex', 'ridicare'], true) ? $b['delivery'] : 'pallex';
    if($method !== 'ridicare' && (!$cl['oras'] || !$cl['adr'])) fail('Completează adresa de livrare.');
    $pid = str($b['projectId'] ?? '', 32); if(!preg_match('/^FP-\d{1,9}$/', $pid)) fail('Proiect invalid.');
    $checkout = !empty($b['checkout']);
    if($checkout && (empty($b['consent']['bat']) || empty($b['consent']['terms']))) fail('Bifează aprobarea bunului de tipar și termenii.');
    // bunul de tipar semnat online (PDF generat în pagină): obligatoriu la cumpărarea directă
    $batPdf = ''; $batRaw = (string)($b['bat'] ?? '');
    if($batRaw !== '' && strlen($batRaw) < 16000000){ $x = base64_decode($batRaw, true); if($x !== false && str_starts_with($x, '%PDF')) $batPdf = $x; }
    if($checkout && $batPdf === '') fail('Lipsește bunul de tipar semnat. Semnează-l la pasul 4 și încearcă din nou.');
    $price = calcJob($job); $ship = shipping($method, $price['kg']*1.04, $cl); $C = cfg(); $D = ctx()['dist'];
    $methods = payMethodsFor($D); $pm = (string)($b['payMethod'] ?? ''); if(!in_array($pm, $methods, true)) fail('Alege o metodă de plată: ' . implode(', ', array_map(fn($x) => mb_strtolower(PAY_N[$x]), $methods)) . '.');
    $cd = ['ok' => false]; if(trim((string)($b['code'] ?? '')) !== ''){ $cd = codeEval((string)$b['code'], $job, (float)$price['net'], $cl['mail'], $D); if(!$cd['ok']) fail($cd['msg']); }
    $tot = orderTotals($price, $cd, (float)$ship['cost']);
    if($pm === 'termen' && $D && (float)$D['limit'] > 0){ $open = distOpen((int)$D['id']); if($open + $tot['total'] > (float)$D['limit'] + 0.005) fail('Comanda depășește plafonul de credit: ai ' . nf($open) . ' lei de plătit din ' . nf((float)$D['limit']) . ' lei. Alege plata în avans sau sună-ne.'); }
    $n = nextSeq('seq_order', 1000);
    $sp = (array)($b['spec'] ?? []);
    $plates = []; $d = orderDir($n); $i = 0;
    $fp = (array)($b['files']['plates'] ?? []);
    foreach($job['plates'] as $k => $p){
      $src = []; foreach($fp as $q) if(is_array($q) && ($q['ink'] ?? '') === $p['ink'] && (($q['side'] ?? 'f') === 'b' ? 'b' : 'f') === $p['side']){ $src = $q; break; } $i++;
      $pc = plateCost($C, $p['w'], $p['h']);
      $plates[] = $p + ['name' => str($src['name'] ?? $p['ink'], 60), 'ref' => str($src['ref'] ?? '', 60), 'hex' => preg_match('/^#[0-9a-f]{6}$/i', (string)($src['hex'] ?? '')) ? $src['hex'] : '', 'ang' => is_numeric($src['ang'] ?? null) ? (float)$src['ang'] : null, 'pw' => $p['w'] + 2*$C['plateMargin'], 'ph' => $p['h'] + 2*$C['plateMargin'], 'cost' => round($pc, 2)];
      $svg = (string)($src['svg'] ?? '');
      if(isSvg($svg)) file_put_contents(sprintf('%s/cliseu-%02d-%s-%s.svg', $d, $i, $p['side'] === 'b' ? 'verso' : 'fata', preg_replace('/[^a-z0-9]+/i', '-', $p['ink'])), $svg);
    }
    foreach(['front' => 'fata.svg', 'back' => 'verso.svg'] as $k => $f){ $svg = (string)($b['files'][$k] ?? ''); if(isSvg($svg)) file_put_contents("$d/$f", $svg); }
    $thumb = (string)($b['thumb'] ?? ''); if(preg_match('#^data:image/png;base64,#', $thumb)) file_put_contents("$d/previzualizare.png", base64_decode(substr($thumb, 22)));
    file_put_contents("$d/design.json", json_encode(['design' => $b['design'] ?? null, 'customInks' => $b['customInks'] ?? []], JSON_UNESCAPED_UNICODE));
    if($batPdf !== '') file_put_contents("$d/bun-de-tipar-semnat.pdf", $batPdf);
    $inks = array_values(array_unique(array_filter(array_map(fn($p) => $p['hex'], $plates))));
    $o = ['n' => $n, 'id' => $pid, 'offer' => 'OF-' . $n, 'projectId' => $pid, 'name' => str($b['name'] ?? 'Proiect', 200), 'status' => 'oferta', 'created' => now(), 'validUntil' => now() + (int)$C['offerDays']*86400000,
      'client' => $cl, 'delivery' => $ship, 'bat' => $batPdf !== '' ? ['file' => 'bun-de-tipar-semnat.pdf', 'by' => str($b['batBy'] ?? '', 160), 't' => now()] : null,
      'spec' => ['prod' => $job['prod'], 'label' => geo($C['products'][$job['prod']], $job['size'], $job['var'])['label'], 'size' => $job['size'], 'mat' => $job['mat'], 'thick' => $job['thick'], 'film' => $job['film'], 'filmHex' => $job['filmHex'], 'filmIn' => $job['filmIn'], 'filmInHex' => $job['filmInHex'], 'var' => $job['var'], 'qty' => $job['qty'], 'btd' => $job['btd'], 'sides' => $job['sides'], 'grams' => round($price['_grams'], 2), 'inks' => $inks, 'imp' => str($sp['imp'] ?? '', 80)],
      'price' => $tot, 'payMethod' => $pm, 'dist' => $D ? ['id' => (int)$D['id'], 'firma' => $D['firma'], 'disc' => (float)$D['disc']] : null,
      'internal' => ['outlined' => !empty($b['files']['outlined']), 'fixed' => round($price['_fixed'], 2), 'plates' => round($price['_plates'], 2), 'grams' => round($price['_grams'], 3)],
      'plates' => $plates, 'consent' => $checkout ? ['bat' => true, 'terms' => true, 't' => now()] : null,
      'events' => $checkout ? [['t' => now(), 's' => 'oferta', 'm' => 'comandă din coș, preț calculat automat; bun de tipar aprobat, termeni acceptați']] : [['t' => now(), 's' => 'oferta']], '_token' => $tok];
    // OP: comanda e fermă, așteaptă plata pe proformă; la termen: intră direct în lucru
    if($checkout && $pm === 'op'){ setStatus($o, 'acceptata', 'plată prin OP, factura proformă PF-' . $n); }
    if($checkout && $pm === 'termen'){ $o['pay'] = ['provider' => 'termen', 'due' => now() + (int)$D['termDays']*86400000, 'days' => (int)$D['termDays']]; setStatus($o, 'verificare', 'plată la termen, ' . (int)$D['termDays'] . ' zile'); }
    saveOrder($o);
    db()->prepare('UPDATE eld_projects SET order_n = ? WHERE id = ? AND token = ?')->execute([$n, $pid, $tok]);
    if($checkout && $pm !== 'card'){
      codeUse($o); mailClient($o, $pm === 'op' ? 'acceptata' : 'termen');
      notifyOffice(($pm === 'op' ? 'Comandă nouă, plată prin OP' : 'Comandă nouă de la distribuitor, plată la termen') . " · {$o['id']} · " . ($cl['firma'] ?: $cl['nume']), officeSummary($o) . ($pm === 'op' ? '<p>Clientul a primit factura proformă PF-' . $n . '. După ce intră banii, marchează comanda ca plătită în administrare.</p>' : '<p>Comanda a intrat direct în lucru; scadența plății: ' . date('d.m.Y', (int)($o['pay']['due']/1000)) . '.</p>'), $pm === 'termen' ? orderFiles($n) : []);
      if($pm === 'termen' && settings()['platesAuto'] === 'plata'){ try{ sendPlates($n); }catch(Throwable $e){ logLine('Clișee ' . $n . ': ' . $e->getMessage()); } }
    }
    elseif($checkout) notifyOffice("Comandă nouă, în curs de plată cu cardul · {$o['id']} · " . ($cl['firma'] ?: $cl['nume']), officeSummary($o) . '<p>Clientul a trecut la plată. Când plata e confirmată, comanda intră în lucru singură.</p>');
    else { mailClient($o, 'oferta'); notifyOffice("Ofertă nouă · {$o['offer']} · " . ($cl['firma'] ?: $cl['nume']), officeSummary($o) . '<p>Clientul a primit oferta automat. Dacă o acceptă și plătește, comanda intră în lucru singură.</p>'); }
    out(['order' => publicOrder($o)]);
  }
  if(preg_match('#^/orders/(\d{1,9})$#', $r, $mm)){
    needTok($tok); $o = loadOrder((int)$mm[1]);
    if(!$o || !hash_equals($o['_token'], $tok)) fail('Comanda nu a fost găsită în acest cont.', 404);
    out(['order' => publicOrder($o)]);
  }
  if(preg_match('#^/orders/(\d{1,9})/pay$#', $r, $mm) && $m === 'POST'){
    needTok($tok); $o = loadOrder((int)$mm[1]);
    if(!$o || !hash_equals($o['_token'], $tok)) fail('Comanda nu a fost găsită în acest cont.', 404);
    if($o['status'] === 'expirata') fail('Oferta a expirat. Cere o ofertă nouă din proiect; prețul se recalculează pe loc.');
    if($o['status'] !== 'oferta' && $o['status'] !== 'acceptata') out(['status' => $o['status']]);
    $p = settings()['pay']; $pm = $o['payMethod'] ?? (cardOn() ? 'card' : 'op');
    if(empty($o['consent'])) $o['events'][] = ['t' => now(), 's' => 'acceptare', 'm' => 'bun de tipar aprobat, termeni acceptați'];
    if($pm === 'card' && $p === 'stripe'){ saveOrder($o); out(['redirect' => stripeCheckout($o)]); }
    if($pm === 'card' && $p === 'btpay'){ saveOrder($o); out(['redirect' => btRegister($o)]); }
    if($o['status'] !== 'acceptata'){ setStatus($o, 'acceptata'); saveOrder($o); mailClient($o, 'acceptata'); notifyOffice("Comandă cu plată prin OP · {$o['id']}", officeSummary($o) . '<p>Trimite factura proformă. După ce intră banii, marchează comanda ca plătită în administrare și restul merge automat.</p>'); }
    out(['status' => 'acceptata']);
  }
  if($r === '/thumb'){
    $n = (int)($_GET['n'] ?? 0); if(!hash_equals(sign('t' . $n), (string)($_GET['k'] ?? ''))) fail('Acces refuzat.', 403);
    $f = orderDir($n) . '/previzualizare.png'; if(!is_file($f)) fail('Lipsește.', 404);
    header('Content-Type: image/png'); header('Cache-Control: private, max-age=86400'); readfile($f); exit;
  }

  /* ---------- întoarcerea de la plată ---------- */
  if($r === '/pay/stripe'){
    $n = (int)($_GET['n'] ?? 0); $sid = (string)($_GET['sid'] ?? '');
    try{ $ss = stripeSession($sid); if(($ss['payment_status'] ?? '') === 'paid' && (string)($ss['metadata']['order'] ?? '') === (string)$n && strtolower((string)$ss['currency']) === 'ron') markPaid($n, 'stripe', (string)($ss['payment_intent'] ?? $sid), ($ss['amount_total'] ?? 0)/100); }
    catch(Throwable $e){ logLine('Stripe return: ' . $e->getMessage()); }
    $o = loadOrder($n); back(siteUrl() . '?plata=' . ($o && !in_array($o['status'], ['oferta', 'expirata'], true) ? 'ok' : 'neconfirmata') . '#' . ($o && !in_array($o['status'], ['oferta', 'expirata'], true) ? 'comanda' : 'oferta') . '-' . $n);
  }
  if($r === '/pay/stripe-webhook' && $m === 'POST'){
    $ev = stripeVerify((string)file_get_contents('php://input'), (string)($_SERVER['HTTP_STRIPE_SIGNATURE'] ?? ''));
    if(!$ev) out(['error' => 'semnătură invalidă'], 400);
    if(($ev['type'] ?? '') === 'checkout.session.completed'){ $ss = $ev['data']['object']; if(($ss['payment_status'] ?? '') === 'paid') markPaid((int)($ss['metadata']['order'] ?? 0), 'stripe', (string)($ss['payment_intent'] ?? $ss['id']), ($ss['amount_total'] ?? 0)/100); }
    out(['ok' => true]);
  }
  if($r === '/pay/bt'){
    $n = (int)($_GET['n'] ?? 0); $oid = (string)($_GET['orderId'] ?? '');
    try{ if($oid){ $st = btStatus($oid); if(in_array((int)($st['orderStatus'] ?? -1), [1, 2], true) && str_starts_with((string)($st['orderNumber'] ?? ''), 'OF-' . $n . '-')) markPaid($n, 'btpay', $oid, ($st['amount'] ?? 0)/100); else logLine("BT iPay $n: status " . ($st['orderStatus'] ?? '?') . ' ' . ($st['actionCodeDescription'] ?? '')); } }
    catch(Throwable $e){ logLine('BT return: ' . $e->getMessage()); }
    $o = loadOrder($n); $ok = $o && !in_array($o['status'], ['oferta', 'expirata', 'acceptata'], true);
    back(siteUrl() . '?plata=' . ($ok ? 'ok' : 'neconfirmata') . '#' . ($ok ? 'comanda' : 'oferta') . '-' . $n);
  }

  /* ---------- link de acces pe e-mail ---------- */
  if($r === '/magic' && $m === 'POST'){
    $mail = str(body()['mail'] ?? '', 160); if(!okMail($mail)) fail('Scrie o adresă de e-mail validă.');
    $k = 'ml_' . md5(strtolower($mail) . '|' . ($_SERVER['REMOTE_ADDR'] ?? ''));
    if((int)kv($k, '0') > time() - 120) fail('Ți-am trimis deja un link. Verifică e-mailul (și folderul Spam) sau încearcă peste 2 minute.', 429);
    kvSet($k, (string)time());
    $s = db()->prepare('SELECT token FROM eld_orders WHERE LOWER(email) = LOWER(?) ORDER BY created DESC LIMIT 1'); $s->execute([$mail]); $t = $s->fetchColumn();
    if($t) sendMail($mail, 'Proiectele tale Electric SRL', mailWrap('Linkul către proiectele tale', '<p>Apasă butonul de mai jos ca să deschizi proiectele și comenzile tale pe acest dispozitiv.</p>' . btn(siteUrl() . '?cont=' . $t . '#proiecte', 'Deschide proiectele mele') . '<p style="color:#778;font-size:13px">Dacă nu tu ai cerut linkul, ignoră acest mesaj.</p>'));
    out(['ok' => true]);   // același răspuns și când adresa nu există, ca să nu se poată afla clienții
  }
  fail('Adresă necunoscută.', 404);
}catch(EldError $e){ out(['error' => $e->getMessage()], $e->http); }
catch(Throwable $e){ logLine('EROARE ' . $r . ': ' . $e->getMessage() . ' @' . $e->getFile() . ':' . $e->getLine()); out(['error' => 'A apărut o eroare pe server. Încearcă din nou; dacă se repetă, sună-ne la 0237 221 082.'], 500); }
