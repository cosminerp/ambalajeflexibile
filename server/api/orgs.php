<?php
/* =====================================================================
   Organizații, utilizatori, clienți, aprobări externe (etapa 3).
   - Organizația e un distribuitor (eld_dists, kind 'dist') sau Electric (kind 'electric', org 0).
   - Utilizatorii (eld_users) au rol: la distribuitor „admin” sau „agent”; la Electric „admin” sau „vanzari”.
     Contul vechi de distribuitor (eld_dists, cu e-mail și parolă) rămâne valabil și contează ca „admin” al organizației.
   - Clienții țin de organizație; la Electric, vânzătorul vede doar clienții din portofoliul lui (responsabil),
     administratorul îi vede pe toți și poate muta portofoliile, cu istoric.
   - Aprobarea externă: o legătură individuală, pe o singură revizie, cu termen și revocare. Pagina publică arată
     doar bunul de tipar și datele tehnice: fără prețul distribuitorului, adaosuri, plafon, note sau alte proiecte.
   Orice acces se verifică aici, pe server.
   ===================================================================== */
const ROLE_N = ['admin' => 'Administrator', 'agent' => 'Agent de vânzări', 'vanzari' => 'Vânzări Electric'];

function userRow(array $r): array { return ['id' => (int)$r['id'], 'kind' => (string)$r['kind'], 'org' => (int)$r['org'], 'email' => (string)$r['email'], 'name' => (string)$r['name'], 'role' => (string)$r['role'], 'active' => (int)$r['active'] === 1, 'hasPass' => (string)$r['pass'] !== '', 'created' => (int)$r['created']]; }
function userGet(int $id): ?array { $s = db()->prepare('SELECT * FROM eld_users WHERE id = ?'); $s->execute([$id]); $r = $s->fetch(); return $r ? userRow($r) : null; }
function userByMail(string $m): ?array { $s = db()->prepare('SELECT * FROM eld_users WHERE email = ?'); $s->execute([mb_strtolower(trim($m))]); $r = $s->fetch(); return $r ? userRow($r) + ['_pass' => (string)$r['pass']] : null; }
function userList(string $kind = '', int $org = -1): array {
  $q = 'SELECT * FROM eld_users'; $a = [];
  if($kind !== ''){ $q .= ' WHERE kind = ?'; $a[] = $kind; if($org >= 0){ $q .= ' AND org = ?'; $a[] = $org; } }
  $s = db()->prepare($q . ' ORDER BY kind, org, name'); $s->execute($a); return array_map('userRow', $s->fetchAll());
}
function userSave(int $id, array $in, ?string $pass): int {
  $kind = ($in['kind'] ?? '') === 'electric' ? 'electric' : 'dist';
  $org = $kind === 'electric' ? 0 : (int)($in['org'] ?? 0);
  if($kind === 'dist' && !distGet($org)) fail('Alege distribuitorul utilizatorului.');
  $role = (string)($in['role'] ?? ''); $ok = $kind === 'electric' ? ['admin', 'vanzari'] : ['admin', 'agent']; if(!in_array($role, $ok, true)) $role = $ok[1];
  $mail = mb_strtolower(trim(str($in['email'] ?? '', 200))); if(!okMail($mail)) fail('Scrie un e-mail valid pentru utilizator.');
  $dup = userByMail($mail); if($dup && $dup['id'] !== $id) fail('Există deja un utilizator cu acest e-mail.');
  if(distByMail($mail)) fail('E-mailul e deja folosit de contul principal al unui distribuitor.');
  $name = str($in['name'] ?? '', 160); $act = empty($in['off']) ? 1 : 0;
  if($pass !== null && $pass !== '' && mb_strlen($pass) < 10) fail('Parola trebuie să aibă cel puțin 10 caractere.');
  $d = db();
  if($id){ $d->prepare('UPDATE eld_users SET kind=?, org=?, email=?, name=?, role=?, active=? WHERE id=?')->execute([$kind, $org, $mail, $name, $role, $act, $id]); }
  else { $id = nextSeq('seq_user', 0); $d->prepare('INSERT INTO eld_users (id, kind, org, email, pass, name, role, active, created, data) VALUES (?,?,?,?,?,?,?,?,?,?)')->execute([$id, $kind, $org, $mail, '', $name, $role, $act, now(), '{}']); }
  if($pass !== null && $pass !== '') $d->prepare('UPDATE eld_users SET pass = ? WHERE id = ?')->execute([password_hash($pass, PASSWORD_DEFAULT), $id]);
  if(!$act) $d->prepare('DELETE FROM eld_sess WHERE usr = ?')->execute([$id]);
  return $id;
}
function userDelete(int $id): void { db()->prepare('DELETE FROM eld_users WHERE id = ?')->execute([$id]); db()->prepare('DELETE FROM eld_sess WHERE usr = ?')->execute([$id]); }
function userPublic(?array $u, ?array $D): ?array {
  if($u) return ['id' => $u['id'], 'name' => $u['name'], 'email' => $u['email'], 'kind' => $u['kind'], 'role' => $u['role'], 'roleN' => ROLE_N[$u['role']] ?? $u['role'], 'org' => $u['kind'] === 'electric' ? 'Electric SRL' : (string)($D['firma'] ?? '')];
  if($D) return ['id' => 0, 'name' => (string)$D['nume'], 'email' => (string)$D['email'], 'kind' => 'dist', 'role' => 'admin', 'roleN' => ROLE_N['admin'], 'org' => (string)$D['firma']];
  return null;
}
/* identitatea pentru drepturi: organizația, utilizatorul și rolul */
function who(): ?array {
  $u = ctx()['user'] ?? null; $D = ctx()['dist'];
  if($u) return ['kind' => $u['kind'], 'org' => (int)$u['org'], 'uid' => (int)$u['id'], 'role' => $u['role']];
  if($D) return ['kind' => 'dist', 'org' => (int)$D['id'], 'uid' => 0, 'role' => 'admin'];
  return null;
}
function needWho(): array { $w = who(); if(!$w) fail('Intră în cont ca să vezi clienții și proiectele lor.', 401); return $w; }
function sameOrg(array $w, ?string $kind, $org): bool { return (string)$kind === $w['kind'] && (int)$org === $w['org']; }

/* ---------------- autentificare: utilizatori noi și contul vechi de distribuitor ---------------- */
function accountLogin(string $email, string $pass): array {
  $u = userByMail($email);
  if(!$u) return distLogin($email, $pass) + ['user' => null];
  $k = 'ulogin_' . sha1(mb_strtolower(trim($email))); $f = json_decode((string)kv($k, ''), true) ?: ['n' => 0, 't' => 0];
  if($f['n'] >= 8 && $f['t'] > time() - 900) fail('Prea multe încercări greșite. Încearcă din nou peste 15 minute.', 429);
  $D = $u['kind'] === 'dist' ? distGet($u['org']) : null;
  if($u['_pass'] === '' || !password_verify($pass, $u['_pass']) || !$u['active'] || ($u['kind'] === 'dist' && (!$D || empty($D['on'])))){
    kvSet($k, json_encode(['n' => ($f['t'] > time() - 900 ? $f['n'] : 0) + 1, 't' => time()])); usleep(350000);
    fail('E-mailul sau parola nu sunt corecte, sau contul este suspendat.', 401);
  }
  kvSet($k, null);
  $tok = bin2hex(random_bytes(24));
  db()->prepare('DELETE FROM eld_sess WHERE exp < ?')->execute([now()]);
  db()->prepare('INSERT INTO eld_sess (tok, dist, exp, usr) VALUES (?,?,?,?)')->execute([$tok, $D ? $D['id'] : 0, now() + 30*86400000, $u['id']]);
  unset($u['_pass']);
  return ['token' => $tok, 'dist' => $D ? distPublic($D) : null, 'user' => userPublic($u, $D)];
}
/* sesiunea: distribuitorul (pentru prețuri și plată) și utilizatorul (pentru drepturi) */
function sessionFromToken(string $tok): array {
  if(!preg_match('/^[a-f0-9]{48}$/', $tok)) return ['dist' => null, 'user' => null];
  $s = db()->prepare('SELECT dist, exp, usr FROM eld_sess WHERE tok = ?'); $s->execute([$tok]); $r = $s->fetch();
  if(!$r || (int)$r['exp'] < now()) return ['dist' => null, 'user' => null];
  $u = (int)($r['usr'] ?? 0) ? userGet((int)$r['usr']) : null;
  if($u && !$u['active']) return ['dist' => null, 'user' => null];
  $D = (int)$r['dist'] ? distGet((int)$r['dist']) : null; if($D && empty($D['on'])) $D = null;
  if($u && $u['kind'] === 'dist' && !$D) return ['dist' => null, 'user' => null];
  return ['dist' => $D, 'user' => $u];
}

/* ---------------- istoric ---------------- */
function event(string $action, string $ref, array $data = []): void {
  $w = who(); db()->prepare('INSERT INTO eld_events (id, at, org_kind, org_id, usr, action, ref, data) VALUES (?,?,?,?,?,?,?,?)')
    ->execute([nextSeq('seq_event', 0), now(), $w['kind'] ?? '', $w['org'] ?? 0, $w['uid'] ?? 0, $action, $ref, json_encode($data, JSON_UNESCAPED_UNICODE)]);
}
function eventsFor(string $ref, int $lim = 40): array {
  $s = db()->prepare('SELECT * FROM eld_events WHERE ref = ? ORDER BY at DESC LIMIT ' . $lim); $s->execute([$ref]);
  return array_map(fn($e) => ['at' => (int)$e['at'], 'action' => $e['action'], 'usr' => (int)$e['usr'], 'who' => ($u = (int)$e['usr'] ? userGet((int)$e['usr']) : null) ? $u['name'] : '', 'data' => json_decode((string)$e['data'], true) ?: []], $s->fetchAll());
}

/* ---------------- clienți ---------------- */
function clientRow(array $r, bool $internal = true): array {
  $o = ['id' => (int)$r['id'], 'name' => (string)$r['name'], 'cui' => (string)$r['cui'], 'contact' => (string)$r['contact'], 'email' => (string)$r['email'], 'tel' => (string)$r['tel'], 'adr' => (string)$r['adr'], 'owner' => (int)$r['owner_user'], 'created' => (int)$r['created'], 'updated' => (int)$r['updated'], 'archived' => (int)$r['archived'] === 1];
  if($internal) $o['notes'] = (string)$r['notes'];
  return $o;
}
function clientCan(array $w, array $r): bool {
  if(!sameOrg($w, $r['org_kind'], $r['org_id'])) return false;
  if($w['kind'] === 'electric' && $w['role'] !== 'admin') return (int)$r['owner_user'] === $w['uid'];
  return true;
}
function clientLoad(int $id, array $w): array {
  $s = db()->prepare('SELECT * FROM eld_clients WHERE id = ?'); $s->execute([$id]); $r = $s->fetch();
  if(!$r || !clientCan($w, $r)) fail('Clientul nu a fost găsit.', 404);           // același răspuns și pentru clienții altei organizații
  return $r;
}
function clientList(array $w, string $q = ''): array {
  $sql = 'SELECT * FROM eld_clients WHERE org_kind = ? AND org_id = ? AND archived = 0'; $a = [$w['kind'], $w['org']];
  if($w['kind'] === 'electric' && $w['role'] !== 'admin'){ $sql .= ' AND owner_user = ?'; $a[] = $w['uid']; }
  if(($q = trim($q)) !== ''){ $sql .= ' AND (LOWER(name) LIKE ? OR LOWER(contact) LIKE ? OR LOWER(email) LIKE ? OR cui LIKE ?)'; $l = '%' . mb_strtolower($q) . '%'; array_push($a, $l, $l, $l, '%' . $q . '%'); }
  $s = db()->prepare($sql . ' ORDER BY updated DESC LIMIT 500'); $s->execute($a);
  $out = [];
  foreach($s->fetchAll() as $r){
    $c = clientRow($r);
    $p = db()->prepare('SELECT id FROM eld_projects WHERE client_id = ? AND org_kind = ? AND org_id = ?'); $p->execute([$c['id'], $w['kind'], $w['org']]); $ids = $p->fetchAll(PDO::FETCH_COLUMN);
    $c['projects'] = count($ids); $c['pending'] = 0;
    if($ids){ $in = implode(',', array_fill(0, count($ids), '?')); $ap = db()->prepare("SELECT COUNT(*) FROM eld_approvals WHERE status = 'activ' AND expires > ? AND project_id IN ($in)"); $ap->execute(array_merge([now()], $ids)); $c['pending'] = (int)$ap->fetchColumn(); }
    $out[] = $c;
  }
  return $out;
}
function clientSave(array $w, array $in): int {
  $id = (int)($in['id'] ?? 0); $name = str($in['name'] ?? '', 200); if($name === '') fail('Scrie numele clientului.');
  $mail = str($in['email'] ?? '', 200); if($mail !== '' && !okMail($mail)) fail('E-mailul clientului nu e valid.');
  $row = [$name, str($in['cui'] ?? '', 40), str($in['contact'] ?? '', 160), $mail, str($in['tel'] ?? '', 40), str($in['adr'] ?? '', 300), str($in['notes'] ?? '', 4000), now()];
  if($id){ clientLoad($id, $w); db()->prepare('UPDATE eld_clients SET name=?, cui=?, contact=?, email=?, tel=?, adr=?, notes=?, updated=? WHERE id=?')->execute(array_merge($row, [$id])); event('client_editat', 'client:' . $id); return $id; }
  $id = nextSeq('seq_client', 0);
  db()->prepare('INSERT INTO eld_clients (id, org_kind, org_id, owner_user, name, cui, contact, email, tel, adr, notes, updated, created, archived) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0)')->execute(array_merge([$id, $w['kind'], $w['org'], $w['uid']], $row, [now()]));
  event('client_creat', 'client:' . $id, ['name' => $name]);
  return $id;
}
/* transferul de responsabil (doar administratorul Electric), cu istoric */
function clientTransfer(array $w, int $id, int $to): void {
  if($w['kind'] !== 'electric' || $w['role'] !== 'admin') fail('Doar administratorul poate muta portofoliile.', 403);
  $r = clientLoad($id, $w); $u = userGet($to);
  if(!$u || $u['kind'] !== 'electric' || !$u['active']) fail('Alege un vânzător activ.');
  db()->prepare('UPDATE eld_clients SET owner_user = ?, updated = ? WHERE id = ?')->execute([$to, now(), $id]);
  db()->prepare('UPDATE eld_projects SET owner_user = ? WHERE client_id = ? AND org_kind = ?')->execute([$to, $id, 'electric']);
  event('responsabil_mutat', 'client:' . $id, ['de' => (int)$r['owner_user'], 'la' => $to, 'deN' => ($x = userGet((int)$r['owner_user'])) ? $x['name'] : '', 'laN' => $u['name']]);
}

/* ---------------- proiectele organizației ---------------- */
function projCan(array $w, array $p): bool {
  if(!sameOrg($w, $p['org_kind'] ?? null, $p['org_id'] ?? null)) return false;
  if($w['kind'] === 'electric' && $w['role'] !== 'admin'){
    if((int)($p['owner_user'] ?? 0) === $w['uid']) return true;
    if((int)($p['client_id'] ?? 0)){ $s = db()->prepare('SELECT owner_user FROM eld_clients WHERE id = ?'); $s->execute([(int)$p['client_id']]); return (int)$s->fetchColumn() === $w['uid']; }
    return false;
  }
  return true;
}
function projFind(string $id): ?array { $s = db()->prepare('SELECT * FROM eld_projects WHERE id = ?'); $s->execute([$id]); $r = $s->fetch(); return $r ?: null; }
/* cine poate citi sau scrie un proiect: organizația lui (dacă e în cont) sau browserul care l-a creat (fără cont) */
function projAccess(array $p, string $tok): bool {
  $w = who();
  if(($p['org_kind'] ?? '') !== '' && $p['org_kind'] !== null) return $w ? projCan($w, $p) : false;
  return !$w && $tok !== '' && hash_equals((string)$p['token'], $tok);
}
function projStatus(array $p): array {
  $o = $p['order_n'] ? loadOrder((int)$p['order_n']) : null;
  $a = db()->prepare("SELECT id, status, expires, decided_at, data FROM eld_approvals WHERE project_id = ? ORDER BY id DESC LIMIT 1"); $a->execute([$p['id']]); $ap = $a->fetch();
  $as = null; if($ap){ $st = $ap['status'] === 'activ' && (int)$ap['expires'] < now() ? 'expirat' : $ap['status']; $d = json_decode((string)$ap['data'], true) ?: []; $as = ['id' => (int)$ap['id'], 'status' => $st, 'decidedAt' => (int)$ap['decided_at'], 'by' => (string)($d['decision']['name'] ?? ''), 'to' => (string)($d['to']['name'] ?? '')]; }
  return ['order' => $o ? ['n' => $o['n'], 'status' => $o['status']] : null, 'approval' => $as];
}

/* ---------------- aprobarea externă ---------------- */
function apprPublicSpec(array $job): array {
  $C = cfg(); $P = $C['products'][$job['prod']] ?? ['n' => $job['prod'], 'unit' => 'buc'];
  return ['product' => $P['n'], 'label' => geo($P, (int)$job['size'], (string)$job['var'])['label'], 'mat' => (string)($C['mats'][$job['mat']]['n'] ?? $job['mat']), 'thick' => (int)$job['thick'], 'qty' => (int)$job['qty'], 'unit' => ($P['unit'] ?? 'buc') === 'kg' ? 'kg' : 'buc.', 'sides' => (int)$job['sides'],
    'inks' => array_values(array_map(function($p) use ($C){ $k = null; foreach((array)($C['inks'] ?? []) as $i) if(($i['id'] ?? '') === $p['ink']) $k = $i;
      return ['side' => $p['side'], 'ink' => $p['ink'], 'n' => (string)($k['n'] ?? ($p['name'] ?? 'Culoare la comandă')), 'ref' => (string)($k['ref'] ?? ($p['ref'] ?? '')), 'hex' => (string)($k['hex'] ?? ($p['hex'] ?? '#888888'))]; }, $job['plates']))];
}
function apprCreate(array $w, string $tok, array $b): array {
  $pid = str($b['projectId'] ?? '', 32); $p = projFind($pid); if(!$p || !projCan($w, $p)) fail('Proiectul nu a fost găsit.', 404);
  $pr = proofRow((int)($b['proofId'] ?? 0)); if(!$pr || $pr['project_id'] !== $pid) fail('Bunul de tipar nu aparține acestui proiect. Generează-l din nou.');
  if($pr['status'] !== 'activa' || (int)$pr['expires'] < now()) fail('Versiunea bunului de tipar nu mai e activă. Deschide proiectul și generează versiunea curentă.');
  $days = max(1, min(30, (int)($b['days'] ?? 7)));
  $name = str($b['name'] ?? '', 160); $mail = str($b['mail'] ?? '', 200); if($mail !== '' && !okMail($mail)) fail('E-mailul destinatarului nu e valid.');
  $bat = (string)($b['bat'] ?? ''); if(!preg_match('#^data:image/(jpeg|png);base64,#', $bat) || strlen($bat) > 6000000) fail('Lipsește imaginea bunului de tipar.');
  $real = (string)($b['real'] ?? ''); if(!preg_match('#^data:image/(jpeg|png);base64,#', $real) || strlen($real) > 6000000) $real = '';
  $elems = []; foreach(['f', 'b'] as $k) foreach(array_slice((array)($b['elems'][$k] ?? []), 0, 40) as $e) $elems[$k][] = str((string)$e, 120);
  $pd = json_decode((string)$pr['data'], true) ?: [];
  $d = db(); $d->beginTransaction();
  try{
    // o singură legătură activă pe proiect: cele vechi se retrag
    $d->prepare("UPDATE eld_approvals SET status = 'retras' WHERE project_id = ? AND status = 'activ'")->execute([$pid]);
    $raw = bin2hex(random_bytes(24)); $id = nextSeq('seq_approval', 0);
    $data = ['to' => ['name' => $name, 'mail' => $mail], 'project' => ['name' => (string)$p['name']], 'ver' => (int)$pr['ver'], 'spec' => apprPublicSpec($pd['job'] ?? ['prod' => $p['prod'], 'size' => 0, 'var' => '', 'mat' => '', 'thick' => 0, 'qty' => (int)$p['qty'], 'sides' => 1, 'plates' => []]), 'bat' => $bat, 'real' => $real, 'elems' => $elems, 'msg' => str($b['msg'] ?? '', 1000)];
    $d->prepare('INSERT INTO eld_approvals (id, tok_hash, project_id, proof_id, rev, org_kind, org_id, by_user, created, expires, status, decided_at, data) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      ->execute([$id, hash('sha256', $raw), $pid, (int)$pr['id'], (string)$pr['rev'], $w['kind'], $w['org'], $w['uid'], now(), now() + $days*86400000, 'activ', 0, json_encode($data, JSON_UNESCAPED_UNICODE)]);
    $d->commit();
  }catch(Throwable $e){ if($d->inTransaction()) $d->rollBack(); throw $e; }
  event('aprobare_trimisa', 'proiect:' . $pid, ['id' => $id, 'catre' => $name ?: $mail, 'zile' => $days]);
  $link = siteBase() . '#aprobare-' . $raw;
  $sent = false;
  if(!empty($b['send']) && $mail !== ''){ $org = userPublic(ctx()['user'] ?? null, ctx()['dist'])['org'] ?? 'Electric SRL';
    $sent = sendMail($mail, 'Bun de tipar de aprobat: ' . $p['name'], mailWrap('Bun de tipar de aprobat', '<p>' . h($org) . ' îți trimite bunul de tipar pentru <b>' . h((string)$p['name']) . '</b>.</p><p>Verifică grafica, textele și culorile și aprobă sau cere modificări. Legătura e valabilă ' . $days . ' zile.</p>' . btn($link, 'Deschide bunul de tipar'))); }
  return ['id' => $id, 'link' => $link, 'expires' => now() + $days*86400000, 'sent' => $sent];
}
function apprByToken(string $raw): array {
  if(!preg_match('/^[a-f0-9]{48}$/', $raw)) fail('Legătura nu este validă.', 404);
  $s = db()->prepare('SELECT * FROM eld_approvals WHERE tok_hash = ?'); $s->execute([hash('sha256', $raw)]); $a = $s->fetch();
  if(!$a) fail('Legătura nu este validă.', 404);
  if($a['status'] === 'activ' && (int)$a['expires'] < now()){ db()->prepare("UPDATE eld_approvals SET status = 'expirat' WHERE id = ?")->execute([$a['id']]); $a['status'] = 'expirat'; }
  return $a;
}
/* ce vede persoana care aprobă: bunul de tipar, datele tehnice și comentariile ei; nimic din prețuri sau din cont */
function apprPublic(array $a): array {
  $d = json_decode((string)$a['data'], true) ?: [];
  $cs = db()->prepare('SELECT side, elem, x, y, body, author, created FROM eld_comments WHERE approval_id = ? ORDER BY created'); $cs->execute([$a['id']]);
  $org = $a['org_kind'] === 'dist' ? (string)((distGet((int)$a['org_id']) ?? [])['firma'] ?? '') : 'Electric SRL';
  return ['status' => $a['status'], 'expires' => (int)$a['expires'], 'from' => $org, 'project' => (string)($d['project']['name'] ?? ''), 'ver' => (int)($d['ver'] ?? 0), 'rev' => substr((string)$a['rev'], 0, 8), 'spec' => $d['spec'] ?? [], 'bat' => $d['bat'] ?? '', 'real' => $d['real'] ?? '', 'elems' => $d['elems'] ?? [], 'msg' => (string)($d['msg'] ?? ''),
    'to' => (string)($d['to']['name'] ?? ''), 'decision' => $d['decision'] ?? null,
    'comments' => array_map(fn($c) => ['side' => $c['side'], 'elem' => $c['elem'], 'x' => (float)$c['x'], 'y' => (float)$c['y'], 'body' => $c['body'], 'author' => $c['author'], 't' => (int)$c['created']], $cs->fetchAll())];
}
function apprOpen(array $a): void { if($a['status'] !== 'activ') fail($a['status'] === 'retras' ? 'Între timp a apărut o versiune nouă a proiectului; legătura aceasta a fost retrasă.' : ($a['status'] === 'expirat' ? 'Legătura a expirat. Cere una nouă celui care ți-a trimis-o.' : 'Ai răspuns deja la acest bun de tipar.'), 409); }
function apprComment(string $raw, array $b): array {
  $a = apprByToken($raw); apprOpen($a);
  $body = str($b['body'] ?? '', 2000); if($body === '') fail('Scrie comentariul.');
  $side = ($b['side'] ?? 'f') === 'b' ? 'b' : 'f'; $x = max(0, min(1, (float)($b['x'] ?? 0))); $y = max(0, min(1, (float)($b['y'] ?? 0)));
  $n = db()->prepare('SELECT COUNT(*) FROM eld_comments WHERE approval_id = ?'); $n->execute([$a['id']]); if((int)$n->fetchColumn() >= 80) fail('Sunt deja multe comentarii; sună-ne pentru restul.', 429);
  db()->prepare('INSERT INTO eld_comments (id, approval_id, project_id, rev, side, elem, x, y, body, author, created) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    ->execute([nextSeq('seq_comment', 0), $a['id'], $a['project_id'], $a['rev'], $side, str($b['elem'] ?? '', 120), $x, $y, $body, str($b['author'] ?? '', 160), now()]);
  return apprPublic($a);
}
function apprDecide(string $raw, array $b): array {
  $a = apprByToken($raw); apprOpen($a);
  $dec = ($b['decision'] ?? '') === 'aprobat' ? 'aprobat' : (($b['decision'] ?? '') === 'respins' ? 'respins' : ''); if($dec === '') fail('Alege dacă aprobi sau ceri modificări.');
  $name = str($b['name'] ?? '', 160); if($name === '') fail('Scrie numele tău, ca să știm cine a răspuns.');
  // revizia trebuie să fie încă cea activă (altfel legătura ar fi fost retrasă)
  $pr = proofRow((int)$a['proof_id']); if(!$pr || $pr['rev'] !== $a['rev'] || $pr['status'] === 'inlocuita') { db()->prepare("UPDATE eld_approvals SET status = 'retras' WHERE id = ?")->execute([$a['id']]); fail('Între timp a apărut o versiune nouă a proiectului; legătura aceasta a fost retrasă.', 409); }
  $d = json_decode((string)$a['data'], true) ?: []; $d['decision'] = ['v' => $dec, 'name' => $name, 'note' => str($b['note'] ?? '', 2000), 't' => now(), 'ip' => str($_SERVER['REMOTE_ADDR'] ?? '', 60)];
  $u = db()->prepare("UPDATE eld_approvals SET status = ?, decided_at = ?, data = ? WHERE id = ? AND status = 'activ'"); $u->execute([$dec, now(), json_encode($d, JSON_UNESCAPED_UNICODE), $a['id']]);
  if(!$u->rowCount()) fail('Ai răspuns deja la acest bun de tipar.', 409);
  try{ db()->prepare('INSERT INTO eld_events (id, at, org_kind, org_id, usr, action, ref, data) VALUES (?,?,?,?,?,?,?,?)')->execute([nextSeq('seq_event', 0), now(), $a['org_kind'], $a['org_id'], 0, 'aprobare_' . $dec, 'proiect:' . $a['project_id'], json_encode(['id' => (int)$a['id'], 'nume' => $name], JSON_UNESCAPED_UNICODE)]); }catch(Throwable $e){}
  $a['status'] = $dec; $a['data'] = json_encode($d, JSON_UNESCAPED_UNICODE);
  return apprPublic($a);
}
function apprRevoke(array $w, int $id): void {
  $s = db()->prepare('SELECT * FROM eld_approvals WHERE id = ?'); $s->execute([$id]); $a = $s->fetch();
  if(!$a || !sameOrg($w, $a['org_kind'], $a['org_id'])) fail('Legătura nu a fost găsită.', 404);
  $p = projFind((string)$a['project_id']); if(!$p || !projCan($w, $p)) fail('Legătura nu a fost găsită.', 404);
  db()->prepare("UPDATE eld_approvals SET status = 'retras' WHERE id = ? AND status = 'activ'")->execute([$id]);
  event('aprobare_retrasa', 'proiect:' . $a['project_id'], ['id' => $id]);
}
function apprForProject(array $w, string $pid): array {
  $s = db()->prepare('SELECT * FROM eld_approvals WHERE project_id = ? ORDER BY id DESC LIMIT 20'); $s->execute([$pid]); $out = [];
  foreach($s->fetchAll() as $a){ if(!sameOrg($w, $a['org_kind'], $a['org_id'])) continue; $d = json_decode((string)$a['data'], true) ?: []; $st = $a['status'] === 'activ' && (int)$a['expires'] < now() ? 'expirat' : $a['status'];
    $cs = db()->prepare('SELECT side, elem, body, author, created FROM eld_comments WHERE approval_id = ? ORDER BY created'); $cs->execute([$a['id']]);
    $out[] = ['id' => (int)$a['id'], 'status' => $st, 'created' => (int)$a['created'], 'expires' => (int)$a['expires'], 'ver' => (int)($d['ver'] ?? 0), 'to' => $d['to'] ?? [], 'decision' => $d['decision'] ?? null,
      'comments' => array_map(fn($c) => ['side' => $c['side'], 'elem' => $c['elem'], 'body' => $c['body'], 'author' => $c['author'], 't' => (int)$c['created']], $cs->fetchAll())]; }
  return $out;
}
function siteBase(): string { $s = settings(); $u = trim((string)($s['siteUrl'] ?? '')); if($u !== '') return rtrim($u, '/') . '/'; $h = $_SERVER['HTTP_HOST'] ?? 'localhost'; $p = dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/index.php')); return ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http') . '://' . $h . rtrim($p, '/') . '/'; }

/* ---------------- repetarea unei comenzi ---------------- */
/* Repetarea face un proiect nou cu aceeași grafică: prețul se recalculează la tariful de azi, bunul de tipar se aprobă din nou,
   creditul se verifică la comandă. Clișeele NU se declară refolosite fără o evidență confirmată (păstrarea lor la furnizor). */
function projRepeat(array $w, string $tok, string $id): array {
  $p = projFind($id); if(!$p || !projAccess($p, $tok)) fail('Proiectul nu a fost găsit.', 404);
  $nid = 'FP-' . nextSeq('seq_project', 1047);
  $d = db(); $d->prepare('INSERT INTO eld_projects (id, token, name, prod, label, qty, created, updated, order_n, thumb, design, rev, org_kind, org_id, client_id, owner_user) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    ->execute([$nid, $tok, mb_substr((string)$p['name'], 0, 180) . ' (repetare)', $p['prod'], $p['label'], (int)$p['qty'], now(), now(), null, $p['thumb'], $p['design'], 1, $p['org_kind'], $p['org_id'], $p['client_id'], $w['uid'] ?? 0]);
  $o = $p['order_n'] ? loadOrder((int)$p['order_n']) : null; $kept = $o && !empty($o['platesKept']);
  if($w) event('proiect_repetat', 'proiect:' . $id, ['nou' => $nid]);
  return ['id' => $nid, 'plates' => ['reuse' => false, 'evidence' => $kept ? 'Clișeele comenzii ' . $o['id'] . ' sunt marcate ca păstrate la furnizor; refolosirea se confirmă la verificarea comenzii.' : '', 'msg' => $kept ? 'Prețul include clișee noi; dacă se confirmă refolosirea celor păstrate, îți comunicăm diferența înainte de producție.' : 'Prețul include clișee noi: nu avem o evidență confirmată că cele vechi sunt păstrate.']];
}
