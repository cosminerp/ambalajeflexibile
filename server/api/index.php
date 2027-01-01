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
function orderMine(array $o, string $tok): bool { if($tok !== '' && hash_equals((string)$o['_token'], $tok)) return true; $w = who(); $a = $o['acct'] ?? null; return $w && $a && $a['kind'] === $w['kind'] && (int)$a['org'] === $w['org'] && ($w['kind'] !== 'electric' || $w['role'] === 'admin' || (int)$a['uid'] === $w['uid']); }

try{
  ctx(sessionFromToken($dtok));
  /* ---------- configurație publică: fără costuri și adaosuri (prețurile le calculează serverul) ---------- */
  // reîncercările programate ale cozii de clișee rulează și fără vizite în administrare (cel mult o dată pe minut)
  if((int)kv('plate_tick', '0') < now() - 60000){ kvSet('plate_tick', (string)now()); try{ plateRun(); }catch(Throwable $e){ logLine('Coada de clișee: ' . $e->getMessage()); } }
  if($r === '/config'){
    $c = cfg(); $s = settings();
    foreach(['colorFilm','scrap','printInk','halftone','margin','marginFix','prepress','setupInk','newInk','plateCm2','plateMin','customFilmFix','tapeM','verso'] as $k) unset($c[$k]);
    foreach($c['mats'] as &$mm) unset($mm['kg']); unset($mm);
    foreach($c['products'] as &$pp){ unset($pp['conv']); if(isset($pp['thin'])) unset($pp['thin']['kg']); } unset($pp);   // suplimentul pentru folie subțire e cost intern: prețul îl calculează serverul
    $c['payProvider'] = $s['pay']; $c['fanApi'] = fanOn(); $c['remotePrice'] = 1;
    $c['fromPrice'] = [];
    foreach(cfg()['products'] as $k => $P){ if(isset($P['on']) && !$P['on']) continue; try{ $g = geo($P, (int)$P['d']['size'], $P['d']['var'] ?? ''); $q = (int)$P['moq'];   // prețul de pe carduri, la cantitatea minimă reală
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
    $kg = calcJob($job)['kg']; foreach(array_slice((array)($b['more'] ?? []), 0, 20) as $mj) $kg += calcJob(cleanJob((array)$mj))['kg'];     // coșul: o singură livrare
    try{ $sh = shipping($method, $kg*1.04, ['jud' => str($c['jud'] ?? '', 40), 'oras' => str($c['oras'] ?? '', 80), 'adr' => str($c['adr'] ?? '', 200)]); out($sh + ['ok' => true]); }
    catch(EldError $e){ out(['ok' => false, 'label' => $e->getMessage()]); }
  }
  /* ---------- contul de distribuitor ---------- */
  if($r === '/dist/login' && $m === 'POST'){ $b = body(); out(accountLogin(str($b['email'] ?? '', 160), (string)($b['pass'] ?? ''))); }
  if($r === '/dist/me'){ $D = ctx()['dist']; out(['dist' => $D ? distPublic($D) : null, 'pay' => payMethodsFor($D), 'user' => userPublic(ctx()['user'] ?? null, $D)]); }
  if($r === '/dist/logout' && $m === 'POST'){ distLogout($dtok); out(['ok' => true]); }

  /* ---------- proiecte ---------- */
  if($r === '/projects/new' && $m === 'POST'){ needTok($tok); out(['id' => 'FP-' . nextSeq('seq_project', 1047)]); }
  if($r === '/projects' && $m === 'GET'){
    needTok($tok); $w = who();
    if($w){ $s = db()->prepare('SELECT id, name, prod, label, qty, created, updated, order_n, thumb, org_kind, org_id, client_id, owner_user FROM eld_projects WHERE org_kind = ? AND org_id = ? ORDER BY updated DESC LIMIT 500'); $s->execute([$w['kind'], $w['org']]); }
    else { $s = db()->prepare("SELECT id, name, prod, label, qty, created, updated, order_n, thumb, org_kind FROM eld_projects WHERE token = ? AND (org_kind IS NULL OR org_kind = '') ORDER BY updated DESC LIMIT 300"); $s->execute([$tok]); }
    $list = [];
    foreach($s->fetchAll() as $p){
      if($w && !projCan($w, $p)) continue;
      $o = $p['order_n'] ? loadOrder((int)$p['order_n']) : null;
      $list[] = ['id' => $p['id'], 'name' => $p['name'], 'prod' => $p['prod'], 'label' => $p['label'], 'qty' => (int)$p['qty'], 'created' => (int)$p['created'], 'updated' => (int)$p['updated'], 'orderN' => $p['order_n'] ? (int)$p['order_n'] : null, 'thumb' => $p['thumb'], 'clientId' => (int)($p['client_id'] ?? 0),
        'order' => $o ? ['n' => $o['n'], 'status' => $o['status'], 'events' => $o['events']] : null];
    }
    out(['projects' => $list]);
  }
  if($r === '/projects' && $m === 'POST'){
    needTok($tok); $b = body();
    $id = str($b['id'] ?? '', 32); if(!preg_match('/^FP-\d{1,9}$/', $id)) fail('Cod de proiect invalid.');
    $ex = projFind($id); $t = $ex ? (string)$ex['token'] : false; $w = who();
    if($ex && !projAccess($ex, $tok)) fail('Proiectul aparține altui cont.', 403);
    $cid = (int)($b['clientId'] ?? 0); if($cid && $w) clientLoad($cid, $w); elseif(!$w) $cid = 0;
    $thumb = (string)($b['thumb'] ?? ''); if(!str_starts_with($thumb, 'data:image/') || strlen($thumb) > 600000) $thumb = '';
    $design = json_encode($b['design'] ?? null, JSON_UNESCAPED_UNICODE);
    $row = [str($b['name'] ?? 'Proiect', 200), str($b['prod'] ?? '', 20), str($b['label'] ?? '', 200), (int)($b['qty'] ?? 0), (int)($b['created'] ?? now()), now(), ($b['orderN'] ?? null) ? (int)$b['orderN'] : null, $thumb, $design];
    // conflict: proiectul a fost salvat între timp din altă filă sau de pe alt dispozitiv (revizia de bază e mai veche)
    $d = db(); $d->beginTransaction();
    try{
      $cur = $d->prepare('SELECT rev, updated, name FROM eld_projects WHERE id = ?'); $cur->execute([$id]); $c = $cur->fetch();
      $base = isset($b["base"]) ? (int)$b["base"] : null; $force = !empty($b["force"]);
      if($c && $base !== null && !$force && (int)$c['rev'] > $base){ $d->rollBack(); out(['error' => 'Proiectul a fost salvat între timp din altă filă sau de pe alt dispozitiv.', 'conflict' => ['rev' => (int)$c['rev'], 'updated' => (int)$c['updated'], 'name' => $c['name']]], 409); }
      $rev = ($c ? (int)$c['rev'] : 0) + 1;
      if($t === false) $d->prepare('INSERT INTO eld_projects (name, prod, label, qty, created, updated, order_n, thumb, design, rev, id, token, org_kind, org_id, client_id, owner_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute(array_merge($row, [$rev, $id, $tok, $w ? $w['kind'] : null, $w ? $w['org'] : null, $cid ?: null, $w ? $w['uid'] : null]));
      else { $d->prepare('UPDATE eld_projects SET name=?, prod=?, label=?, qty=?, created=?, updated=?, order_n=COALESCE(?, order_n), thumb=?, design=?, rev=? WHERE id=?')->execute(array_merge($row, [$rev, $id]));
        if($w && $cid) $d->prepare('UPDATE eld_projects SET client_id = ? WHERE id = ?')->execute([$cid, $id]); }
      $d->commit();
    }catch(Throwable $e){ if($d->inTransaction()) $d->rollBack(); throw $e; }
    out(['ok' => true, 'rev' => $rev]);
  }
  if(preg_match('#^/projects/(FP-\d{1,9})$#', $r, $mm)){
    needTok($tok);
    $p = projFind($mm[1]); if(!$p || !projAccess($p, $tok)) fail('Proiectul nu a fost găsit.', 404);
    if($m === 'DELETE'){ db()->prepare('DELETE FROM eld_projects WHERE id = ? AND order_n IS NULL')->execute([$mm[1]]); out(['ok' => true]); }
    out(['project' => ['id' => $p['id'], 'name' => $p['name'], 'prod' => $p['prod'], 'created' => (int)$p['created'], 'updated' => (int)$p['updated'], 'rev' => (int)($p['rev'] ?? 0), 'orderN' => $p['order_n'] ? (int)$p['order_n'] : null, 'clientId' => (int)($p['client_id'] ?? 0), 'design' => json_decode((string)$p['design'], true)]]);
  }
  if(preg_match('#^/projects/(FP-\d{1,9})/repeat$#', $r, $mm) && $m === 'POST'){ needTok($tok); out(projRepeat(who() ?? [], $tok, $mm[1])); }
  if(preg_match('#^/projects/(FP-\d{1,9})/client$#', $r, $mm) && $m === 'POST'){ needTok($tok); $w = needWho(); $p = projFind($mm[1]); if(!$p || !projCan($w, $p)) fail('Proiectul nu a fost găsit.', 404);
    $cid = (int)(body()['clientId'] ?? 0); if($cid) clientLoad($cid, $w); db()->prepare('UPDATE eld_projects SET client_id = ? WHERE id = ?')->execute([$cid ?: null, $mm[1]]); event('proiect_client', 'proiect:' . $mm[1], ['client' => $cid]); out(['ok' => true]); }

  /* ---------- clienți și portofolii (în cont) ---------- */
  if($r === '/clients' && $m === 'GET'){ $w = needWho(); out(['clients' => clientList($w, (string)($_GET['q'] ?? '')), 'me' => userPublic(ctx()['user'] ?? null, ctx()['dist']), 'team' => $w['kind'] === 'electric' && $w['role'] === 'admin' ? array_values(array_filter(userList('electric'), fn($u) => $u['active'])) : []]); }
  if($r === '/clients' && $m === 'POST'){ $w = needWho(); out(['id' => clientSave($w, body())]); }
  if(preg_match('#^/clients/(\d{1,12})$#', $r, $mm) && $m === 'GET'){
    $w = needWho(); $c = clientLoad((int)$mm[1], $w);
    $s = db()->prepare('SELECT * FROM eld_projects WHERE client_id = ? AND org_kind = ? AND org_id = ? ORDER BY updated DESC LIMIT 200'); $s->execute([(int)$mm[1], $w['kind'], $w['org']]);
    $ps = []; foreach($s->fetchAll() as $p){ if(!projCan($w, $p)) continue; $ps[] = ['id' => $p['id'], 'name' => $p['name'], 'prod' => $p['prod'], 'label' => $p['label'], 'qty' => (int)$p['qty'], 'updated' => (int)$p['updated'], 'thumb' => $p['thumb']] + projStatus($p); }
    $owner = (int)$c['owner_user'] ? userGet((int)$c['owner_user']) : null;
    out(['client' => clientRow($c) + ['ownerN' => $owner ? $owner['name'] : ''], 'projects' => $ps, 'events' => eventsFor('client:' . (int)$mm[1])]);
  }
  if(preg_match('#^/clients/(\d{1,12})/owner$#', $r, $mm) && $m === 'POST'){ $w = needWho(); clientTransfer($w, (int)$mm[1], (int)(body()['uid'] ?? 0)); out(['ok' => true]); }

  /* ---------- aprobarea externă ---------- */
  if($r === '/approvals' && $m === 'POST'){ needTok($tok); $w = needWho(); out(apprCreate($w, $tok, body())); }
  if(preg_match('#^/approvals/project/(FP-\d{1,9})$#', $r, $mm)){ $w = needWho(); $p = projFind($mm[1]); if(!$p || !projCan($w, $p)) fail('Proiectul nu a fost găsit.', 404); out(['approvals' => apprForProject($w, $mm[1]), 'events' => eventsFor('proiect:' . $mm[1])]); }
  if(preg_match('#^/approvals/(\d{1,12})/revoke$#', $r, $mm) && $m === 'POST'){ $w = needWho(); apprRevoke($w, (int)$mm[1]); out(['ok' => true]); }
  if(preg_match('#^/approval/([a-f0-9]{48})$#', $r, $mm) && $m === 'GET'){ out(['approval' => apprPublic(apprByToken($mm[1]))]); }
  if(preg_match('#^/approval/([a-f0-9]{48})/comment$#', $r, $mm) && $m === 'POST'){ out(['approval' => apprComment($mm[1], body())]); }
  if(preg_match('#^/approval/([a-f0-9]{48})/decide$#', $r, $mm) && $m === 'POST'){ out(['approval' => apprDecide($mm[1], body())]); }
  /* ---------- cerere de ofertă pentru un tiraj sub minim (nu e comandă, nu promite producția) ---------- */
  if($r === '/leads' && $m === 'POST'){
    needTok($tok); $b = body();
    $mail = str($b['mail'] ?? '', 200); if(!filter_var($mail, FILTER_VALIDATE_EMAIL)) fail('Scrie o adresă de e-mail validă.');
    $nume = str($b['nume'] ?? '', 120); if($nume === '') fail('Scrie numele tău.');
    $recent = db()->prepare('SELECT COUNT(*) FROM eld_leads WHERE token = ? AND created > ?'); $recent->execute([$tok, now() - 3600*1000]);
    if((int)$recent->fetchColumn() >= 5) fail('Ai trimis deja câteva cereri în ultima oră. Te contactăm noi în curând.', 429);
    $job = cleanJob($b['job'] ?? [], true);
    $lead = ['nume' => $nume, 'firma' => str($b['firma'] ?? '', 200), 'mail' => $mail, 'tel' => str($b['tel'] ?? '', 40), 'msg' => str($b['msg'] ?? '', 2000), 'job' => $job,
      'name' => str($b['name'] ?? '', 200), 'label' => str($b['label'] ?? '', 200), 'campaign' => str($b['campaign'] ?? '', 80), 'projectId' => str($b['projectId'] ?? '', 32)];
    $id = nextSeq('seq_lead', 0);
    db()->prepare('INSERT INTO eld_leads (id, created, token, project_id, status, email, data) VALUES (?,?,?,?,?,?,?)')->execute([$id, now(), $tok, $lead['projectId'], 'noua', $mail, json_encode($lead, JSON_UNESCAPED_UNICODE)]);
    $P = cfg()['products'][$job['prod']] ?? ['n' => $job['prod']];
    notifyOffice("Cerere de ofertă #$id: " . ni($job['qty']) . " buc. {$P['n']}", '<p>Cerere de ofertă pentru un tiraj sub minimul de comandă online. <b>Nu e o comandă</b>: verifică dacă se poate produce înainte de ofertă.</p><table>'
      . '<tr><td>Produs</td><td><b>' . h($P['n']) . '</b>, ' . h($lead['label']) . '</td></tr><tr><td>Cantitate</td><td><b>' . ni($job['qty']) . '</b></td></tr>'
      . '<tr><td>Client</td><td>' . h($nume) . ($lead['firma'] ? ', ' . h($lead['firma']) : '') . '</td></tr><tr><td>E-mail</td><td>' . h($mail) . '</td></tr><tr><td>Telefon</td><td>' . h($lead['tel']) . '</td></tr>'
      . '<tr><td>Proiect</td><td>' . h($lead['projectId']) . ' (' . h($lead['name']) . ')</td></tr>' . ($lead['campaign'] ? '<tr><td>Campanie</td><td>' . h($lead['campaign']) . '</td></tr>' : '') . '</table>'
      . ($lead['msg'] ? '<p><b>Mesaj:</b><br>' . nl2br(h($lead['msg'])) . '</p>' : ''));
    out(['ok' => true, 'id' => $id]);
  }

  /* ---------- bunul de tipar: revizia de verificat și semnat (hash pe server al datelor de producție) ---------- */
  if($r === '/proofs' && $m === 'POST'){
    needTok($tok); $b = body();
    $pid = str($b['projectId'] ?? '', 32); if(!preg_match('/^FP-\d{1,9}$/', $pid)) fail('Proiect invalid.');
    // un proiect salvat poate primi bun de tipar doar de la cine are acces la el (altfel s-ar putea retrage aprobările altcuiva)
    $px = projFind($pid); if($px && !projAccess($px, $tok)) fail('Proiectul aparține altui cont.', 403);
    $job = cleanJob((array)($b['job'] ?? [])); checkDesign($job, $b['design'] ?? null);
    out(['proof' => proofCreate($tok, $pid, $job, $b['design'] ?? null, $b['customInks'] ?? [])]);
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
    // coșul: comenzile aceluiași client, create una după alta, într-un grup deschis al acestui browser
    $gid = str($b['group'] ?? '', 20); $grp = null;
    if($gid !== ''){ $grp = grpLoad($gid); if(!$grp || !hash_equals((string)$grp['tok'], $tok) || $grp['status'] !== 'deschis') fail('Coșul nu mai este valabil. Reîncarcă pagina și încearcă din nou.'); if(count($grp['orders']) >= 20) fail('Prea multe produse într-o singură comandă.'); }
    if($checkout && (empty($b['consent']['bat']) || empty($b['consent']['terms']))) fail('Bifează aprobarea bunului de tipar și termenii.');
    // bunul de tipar semnat online (PDF generat în pagină): obligatoriu la cumpărarea directă
    $batPdf = ''; $batRaw = (string)($b['bat'] ?? '');
    if($batRaw !== '' && strlen($batRaw) < 16000000){ $x = base64_decode($batRaw, true); if($x !== false && str_starts_with($x, '%PDF')) $batPdf = $x; }
    if($checkout && $batPdf === '') fail('Lipsește bunul de tipar semnat. Semnează-l și încearcă din nou.');
    // revizia: proba înregistrată pe server trebuie să aibă exact aceleași date ca această comandă
    $proof = null; $sigPng = ''; $signer = [];
    if($checkout){
      $proof = proofForOrder($tok, $pid, (int)($b['proofId'] ?? 0), $job, $b['design'] ?? null, $b['customInks'] ?? []);
      $sg = (string)($b['sig'] ?? ''); if(preg_match('#^data:image/png;base64,#', $sg) && strlen($sg) < 3000000){ $x = base64_decode(substr($sg, 22), true); if($x !== false && str_starts_with($x, "\x89PNG")) $sigPng = $x; }
      if($sigPng === '') fail('Lipsește semnătura. Semnează bunul de tipar și încearcă din nou.');
      $signer = ['nume' => str($b['signer']['nume'] ?? '', 120), 'firma' => str($b['signer']['firma'] ?? '', 160), 'ip' => str($_SERVER['REMOTE_ADDR'] ?? '', 60), 'ua' => str($_SERVER['HTTP_USER_AGENT'] ?? '', 200), 't' => now()];
      if($signer['nume'] === '') fail('Scrie numele persoanei care semnează.');
    }
    $price = calcJob($job); $ship = shipping($method, $price['kg']*1.04, $cl); $C = cfg(); $D = ctx()['dist'];
    $methods = payMethodsFor($D); $pm = (string)($b['payMethod'] ?? ''); if(!in_array($pm, $methods, true)) fail('Alege o metodă de plată: ' . implode(', ', array_map(fn($x) => mb_strtolower(PAY_N[$x]), $methods)) . '.');
    $cd = ['ok' => false]; if(trim((string)($b['code'] ?? '')) !== ''){ $cd = codeEval((string)$b['code'], $job, (float)$price['net'], $cl['mail'], $D); if(!$cd['ok']) fail($cd['msg']); }
    $tot = orderTotals($price, $cd, (float)$ship['cost']);
    // clientul confirmă exact suma pe care a văzut-o; dacă tariful s-a schimbat între timp, nu continuăm în tăcere
    if($checkout && isset($b['expect']['total']) && abs((float)$b['expect']['total'] - (float)$tot['total']) > 0.005) fail('Totalul s-a actualizat la ' . nf($tot['total']) . ' lei (ai văzut ' . nf((float)$b['expect']['total']) . ' lei). Verifică noul total și trimite din nou.', 409);
    $pdo = db(); $locked = false;
    if(($pm === 'termen' && $D) || !empty($cd['ok'])){ $pdo->beginTransaction(); $locked = true; }
    if($pm === 'termen' && $D){
      // rezervarea creditului în aceeași tranzacție cu înregistrarea comenzii: două comenzi simultane nu pot depăși plafonul
      kvSet('lock_credit_' . (int)$D['id'], (string)now());
      if((float)$D['limit'] > 0){ $open = distOpen((int)$D['id']); if($open + $tot['total'] > (float)$D['limit'] + 0.005){ $pdo->rollBack(); fail('Comanda depășește plafonul de credit: ai ' . nf($open) . ' lei de plătit din ' . nf((float)$D['limit']) . ' lei. Alege plata în avans sau sună-ne.'); } }
    }
    if(!empty($cd['ok'])){
      // codul se rezervă odată cu comanda, sub același zăvor: două comenzi simultane nu pot folosi un cod cu o singură utilizare
      kvSet('lock_code_' . $cd['code'], (string)now());
      $cg = codeGet($cd['code']); $cn = $pdo->prepare('SELECT COUNT(*) FROM eld_code_uses WHERE code = ?'); $cn->execute([$cd['code']]); $used = max((int)($cg['uses'] ?? 0), (int)$cn->fetchColumn());
      if($cg && (int)$cg['maxUses'] > 0 && $used >= (int)$cg['maxUses']){ $pdo->rollBack(); fail('Codul a fost deja folosit de numărul maxim de ori.'); }
      if($cg && !empty($cg['perEmail'])){ $pe = $pdo->prepare('SELECT 1 FROM eld_code_uses WHERE code = ? AND email = ?'); $pe->execute([$cd['code'], mb_strtolower($cl['mail'])]); if($pe->fetchColumn()){ $pdo->rollBack(); fail('Ai folosit deja acest cod la o comandă anterioară.'); } }
    }
    try{
    $n = nextSeq('seq_order', 1000);
    $sp = (array)($b['spec'] ?? []);
    $plates = []; $d = orderDir($n); $i = 0;
    $fp = (array)($b['files']['plates'] ?? []);
    foreach($job['plates'] as $k => $p){
      $src = []; foreach($fp as $q) if(is_array($q) && ($q['ink'] ?? '') === $p['ink'] && (($q['side'] ?? 'f') === 'b' ? 'b' : 'f') === $p['side']){ $src = $q; break; } $i++;
      $pc = plateCost($C, $p['w'], $p['h']);
      $plates[] = $p + ['name' => str($src['name'] ?? $p['ink'], 60), 'ref' => str($src['ref'] ?? '', 60), 'hex' => preg_match('/^#[0-9a-f]{6}$/i', (string)($src['hex'] ?? '')) ? $src['hex'] : '', 'ang' => is_numeric($src['ang'] ?? null) ? (float)$src['ang'] : null, 'pw' => $p['w'] + 2*$C['plateMargin'], 'ph' => $p['h'] + 2*$C['plateMargin'], 'cost' => round($pc, 2)];
      $svg = (string)($src['svg'] ?? '');
      if($checkout && $p['raster']){ $md = svgMinDpi($svg); $min = (float)($C['minDpi'] ?? 300); if($md !== null && $md < $min - 1e-6) fail('O imagine din grafică are ' . nf($md, 1) . " dpi la mărimea de pe ambalaj. Pentru tipar e nevoie de cel puțin $min dpi: micșoreaz-o sau încarcă un fișier mai bun."); }
      if(isSvg($svg)) file_put_contents(sprintf('%s/cliseu-%02d-%s-%s.svg', $d, $i, $p['side'] === 'b' ? 'verso' : 'fata', preg_replace('/[^a-z0-9]+/i', '-', $p['ink'])), $svg);
    }
    foreach(['front' => 'fata.svg', 'back' => 'verso.svg'] as $k => $f){ $svg = (string)($b['files'][$k] ?? ''); if(isSvg($svg)) file_put_contents("$d/$f", $svg); }
    $thumb = (string)($b['thumb'] ?? ''); if(preg_match('#^data:image/png;base64,#', $thumb)) file_put_contents("$d/previzualizare.png", base64_decode(substr($thumb, 22)));
    file_put_contents("$d/design.json", json_encode(['design' => $b['design'] ?? null, 'customInks' => $b['customInks'] ?? []], JSON_UNESCAPED_UNICODE));
    if($batPdf !== '') file_put_contents("$d/bun-de-tipar-semnat.pdf", $batPdf);
    if($sigPng !== '') file_put_contents("$d/semnatura.png", $sigPng);
    $inks = array_values(array_unique(array_filter(array_map(fn($p) => $p['hex'], $plates))));
    $o = ['n' => $n, 'id' => $pid, 'offer' => 'OF-' . $n, 'projectId' => $pid, 'name' => str($b['name'] ?? 'Proiect', 200), 'status' => 'oferta', 'created' => now(), 'validUntil' => now() + (int)$C['offerDays']*86400000,
      'client' => $cl, 'delivery' => $ship, 'bat' => $batPdf !== '' ? ['file' => 'bun-de-tipar-semnat.pdf', 'by' => str($b['batBy'] ?? '', 160), 't' => now()] : null,
      'spec' => ['prod' => $job['prod'], 'label' => geo($C['products'][$job['prod']], $job['size'], $job['var'])['label'], 'size' => $job['size'], 'mat' => $job['mat'], 'thick' => $job['thick'], 'film' => $job['film'], 'filmHex' => $job['filmHex'], 'filmIn' => $job['filmIn'], 'filmInHex' => $job['filmInHex'], 'var' => $job['var'], 'qty' => $job['qty'], 'btd' => $job['btd'], 'sides' => $job['sides'], 'grams' => round($price['_grams'], 2), 'inks' => $inks, 'imp' => str($sp['imp'] ?? '', 80)],
      'price' => $tot, 'payMethod' => $pm, 'dist' => $D ? ['id' => (int)$D['id'], 'firma' => $D['firma'], 'disc' => (float)$D['disc']] : null,
      'internal' => ['outlined' => !empty($b['files']['outlined']), 'fixed' => round($price['_fixed'], 2), 'plates' => round($price['_plates'], 2), 'grams' => round($price['_grams'], 3)],
      'plates' => $plates, 'consent' => $checkout ? ['bat' => true, 'terms' => true, 't' => now()] : null, 'job' => $job,
      'proof' => $proof ? ['id' => (int)$proof['id'], 'ver' => (int)$proof['ver'], 'rev' => (string)$proof['rev'], 'signedAt' => now(), 'by' => trim($signer['nume'] . ($signer['firma'] ? ', ' . $signer['firma'] : ''))] : null,
      'events' => $checkout ? [['t' => now(), 's' => 'oferta', 'm' => 'comandă din coș, preț calculat automat; bun de tipar aprobat, termeni acceptați']] : [['t' => now(), 's' => 'oferta']], '_token' => $tok,
      // cine a comandat (organizația și utilizatorul) și clientul final, dacă e diferit de plătitor
      'acct' => ($w0 = who()) ? ['kind' => $w0['kind'], 'org' => $w0['org'], 'uid' => $w0['uid']] : null, 'clientId' => ($pp0 = projFind($pid)) && $w0 && projCan($w0, $pp0) ? (int)($pp0['client_id'] ?? 0) : 0];
    // OP: comanda e fermă, așteaptă plata pe proformă; la termen: intră direct în lucru
    if($checkout && $pm === 'op'){ setStatus($o, 'acceptata', 'plată prin OP, factura proformă PF-' . $n); }
    if($checkout && $pm === 'termen'){ $o['pay'] = ['provider' => 'termen', 'due' => now() + (int)$D['termDays']*86400000, 'days' => (int)$D['termDays']]; setStatus($o, 'verificare', 'plată la termen, ' . (int)$D['termDays'] . ' zile'); }
    if($proof) proofClaim((int)$proof['id'], $n, $signer);
    if($grp){ $o['grp'] = $gid; $grp['orders'][] = $n; grpSave($grp); }
    saveOrder($o);
    if(!empty($cd['ok'])) $pdo->prepare('INSERT INTO eld_code_uses (order_n, code, email, net, disc, t, firm) VALUES (?,?,?,?,?,?,0)')->execute([$n, $cd['code'], mb_strtolower($cl['mail']), (float)$tot['net'], (float)$tot['codeDisc'], now()]);
    if($locked) $pdo->commit();
    }catch(Throwable $e){ if($locked && $pdo->inTransaction()) $pdo->rollBack(); if(!empty($proof) && isset($n)) proofRelease((int)$proof['id'], $n); throw $e; }
    $px = projFind($pid); if($px && projAccess($px, $tok)) db()->prepare('UPDATE eld_projects SET order_n = ? WHERE id = ?')->execute([$n, $pid]);
    if($grp) out(['order' => publicOrder($o)]);          // grupul trimite mesajele și pornește plata o singură dată, la închidere
    if($checkout && $pm !== 'card'){
      codeUse($o); mailClient($o, $pm === 'op' ? 'acceptata' : 'termen');
      notifyOffice(($pm === 'op' ? 'Comandă nouă, plată prin OP' : 'Comandă nouă de la distribuitor, plată la termen') . " · {$o['id']} · " . ($cl['firma'] ?: $cl['nume']), officeSummary($o) . ($pm === 'op' ? '<p>Clientul a primit factura proformă PF-' . $n . '. După ce intră banii, marchează comanda ca plătită în administrare.</p>' : '<p>Comanda a intrat direct în lucru; scadența plății: ' . date('d.m.Y', (int)($o['pay']['due']/1000)) . '.</p>'), $pm === 'termen' ? orderFiles($n) : []);
      if($pm === 'termen' && settings()['platesAuto'] === 'plata'){ plateEnqueue($o, 'semnare autorizată, plată la termen, credit rezervat'); try{ plateRun($n); }catch(Throwable $e){ logLine('Clișee ' . $n . ': ' . $e->getMessage()); } }
    }
    elseif($checkout) notifyOffice("Comandă nouă, în curs de plată cu cardul · {$o['id']} · " . ($cl['firma'] ?: $cl['nume']), officeSummary($o) . '<p>Clientul a trecut la plată. Când plata e confirmată, comanda intră în lucru singură.</p>');
    else { mailClient($o, 'oferta'); notifyOffice("Ofertă nouă · {$o['offer']} · " . ($cl['firma'] ?: $cl['nume']), officeSummary($o) . '<p>Clientul a primit oferta automat. Dacă o acceptă și plătește, comanda intră în lucru singură.</p>'); }
    out(['order' => publicOrder($o)]);
  }
  /* ---------- coșul: comenzi grupate, o livrare, o plată ---------- */
  if($r === '/groups' && $m === 'POST'){ needTok($tok); out(['group' => grpPublic(grpCreate($tok))]); }
  if(preg_match('#^/groups/(G-\d{1,9})$#', $r, $mm)){ needTok($tok); $g = grpLoad($mm[1]); if(!$g || !hash_equals((string)$g['tok'], $tok)) fail('Comanda nu a fost găsită.', 404); out(['group' => grpPublic($g)]); }
  if(preg_match('#^/groups/(G-\d{1,9})/close$#', $r, $mm) && $m === 'POST'){ needTok($tok); out(['group' => grpPublic(grpClose($mm[1], $tok))]); }
  if(preg_match('#^/groups/(G-\d{1,9})/pay$#', $r, $mm) && $m === 'POST'){ needTok($tok); out(grpPay($mm[1], $tok)); }
  if(preg_match('#^/orders/(\d{1,9})$#', $r, $mm)){
    needTok($tok); $o = loadOrder((int)$mm[1]);
    if(!$o || !orderMine($o, $tok)) fail('Comanda nu a fost găsită în acest cont.', 404);
    out(['order' => publicOrder($o)]);
  }
  if(preg_match('#^/orders/(\d{1,9})/pay$#', $r, $mm) && $m === 'POST'){
    needTok($tok); $o = loadOrder((int)$mm[1]);
    if(!$o || !orderMine($o, $tok)) fail('Comanda nu a fost găsită în acest cont.', 404);
    if($o['status'] === 'expirata') fail('Oferta a expirat. Cere o ofertă nouă din proiect; prețul se recalculează pe loc.');
    if($o['status'] !== 'oferta' && $o['status'] !== 'acceptata') out(['status' => $o['status']]);
    proofOkForPay($o);
    // prețul ofertei se verifică din nou: dacă tarifele s-au schimbat, clientul acceptă o ofertă nouă
    if(!empty($o['job'])){
      $D0 = !empty($o['dist']['id']) ? distGet((int)$o['dist']['id']) : null; $prev = ctx(); ctx(['dist' => $D0]);
      try{ $fresh = calcJob($o['job']); } finally { ctx($prev); }
      if(abs((float)$fresh['net'] - (float)$o['price']['net']) > 0.005){ $o['validUntil'] = now() - 1; $o['events'][] = ['t' => now(), 's' => 'pret-schimbat', 'm' => 'tarif nou ' . nf($fresh['net']) . ' lei fără TVA']; saveOrder($o); fail('Tariful s-a schimbat de la emiterea ofertei (' . nf($o['price']['net']) . ' → ' . nf($fresh['net']) . ' lei fără TVA). Deschide proiectul ca să vezi oferta nouă și să o accepți.', 409); }
    }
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
  if($r === '/pay/stripe' && !empty($_GET['g'])){
    $gid = str((string)$_GET['g'], 20); $sid = (string)($_GET['sid'] ?? ''); $ok = false;
    try{ $ss = stripeSession($sid); if(($ss['payment_status'] ?? '') === 'paid' && (string)($ss['metadata']['group'] ?? '') === $gid && strtolower((string)$ss['currency']) === 'ron') $ok = grpPaid($gid, 'stripe', (string)($ss['payment_intent'] ?? $sid), ($ss['amount_total'] ?? 0)/100); }
    catch(Throwable $e){ logLine('Stripe return (grup): ' . $e->getMessage()); }
    back(siteUrl() . '?plata=' . ($ok ? 'ok' : 'neconfirmata') . '#grup-' . $gid);
  }
  if($r === '/pay/stripe'){
    $n = (int)($_GET['n'] ?? 0); $sid = (string)($_GET['sid'] ?? '');
    try{ $ss = stripeSession($sid); if(($ss['payment_status'] ?? '') === 'paid' && (string)($ss['metadata']['order'] ?? '') === (string)$n && strtolower((string)$ss['currency']) === 'ron') markPaid($n, 'stripe', (string)($ss['payment_intent'] ?? $sid), ($ss['amount_total'] ?? 0)/100); }
    catch(Throwable $e){ logLine('Stripe return: ' . $e->getMessage()); }
    $o = loadOrder($n); back(siteUrl() . '?plata=' . ($o && !in_array($o['status'], ['oferta', 'expirata'], true) ? 'ok' : 'neconfirmata') . '#' . ($o && !in_array($o['status'], ['oferta', 'expirata'], true) ? 'comanda' : 'oferta') . '-' . $n);
  }
  if($r === '/pay/stripe-webhook' && $m === 'POST'){
    $ev = stripeVerify((string)file_get_contents('php://input'), (string)($_SERVER['HTTP_STRIPE_SIGNATURE'] ?? ''));
    if(!$ev) out(['error' => 'semnătură invalidă'], 400);
    if(($ev['type'] ?? '') === 'checkout.session.completed' && !empty($ev['data']['object']['metadata']['group'])){ $ss = $ev['data']['object']; if(($ss['payment_status'] ?? '') === 'paid') grpPaid((string)$ss['metadata']['group'], 'stripe', (string)($ss['payment_intent'] ?? $ss['id']), ($ss['amount_total'] ?? 0)/100); out(['ok' => true]); }
    if(($ev['type'] ?? '') === 'checkout.session.completed'){ $ss = $ev['data']['object']; if(($ss['payment_status'] ?? '') === 'paid') markPaid((int)($ss['metadata']['order'] ?? 0), 'stripe', (string)($ss['payment_intent'] ?? $ss['id']), ($ss['amount_total'] ?? 0)/100); }
    out(['ok' => true]);
  }
  if($r === '/pay/bt' && !empty($_GET['g'])){
    $gid = str((string)$_GET['g'], 20); $oid = (string)($_GET['orderId'] ?? ''); $ok = false;
    try{ if($oid){ $st = btStatus($oid); if(in_array((int)($st['orderStatus'] ?? -1), [1, 2], true) && str_starts_with((string)($st['orderNumber'] ?? ''), 'GR-' . substr($gid, 2) . '-')) $ok = grpPaid($gid, 'btpay', $oid, ($st['amount'] ?? 0)/100); } }
    catch(Throwable $e){ logLine('BT iPay (grup): ' . $e->getMessage()); }
    back(siteUrl() . '?plata=' . ($ok ? 'ok' : 'neconfirmata') . '#grup-' . $gid);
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
