<?php
/* ELECTRIC · Designer de ambalaje — revizii semnate și coada de clișee
   - Bunul de tipar (proba) se înregistrează pe server înainte de semnare: o revizie = produsul, cantitatea, materialul,
     folia, fețele, culorile și grafica, într-un hash SHA-256. Semnătura se leagă de revizie; orice schimbare cere o probă
     nouă, iar revizia veche rămâne în istoric. Comanda și plata se refuză fără revizia semnată curentă.
   - Clișeele pleacă printr-o coadă persistentă: o singură sarcină pe comandă și revizie, numai după încasarea confirmată
     (sau după semnarea autorizată la distribuitorii cu plată la termen), cu destinatar configurat explicit, rezultatul
     transportului verificat, reîncercări limitate, jurnal și stări distincte. */
declare(strict_types=1);

function proofSchema(PDO $pdo): void {
  $pdo->exec('CREATE TABLE IF NOT EXISTS eld_proofs (id BIGINT PRIMARY KEY, project_id VARCHAR(32), token VARCHAR(64), ver BIGINT, rev CHAR(64), created BIGINT, expires BIGINT, status VARCHAR(16), signed_at BIGINT, order_n BIGINT, data LONGTEXT)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS eld_plate_jobs (order_n BIGINT, rev CHAR(64), status VARCHAR(20), attempts BIGINT, next_at BIGINT, created BIGINT, updated BIGINT, data LONGTEXT, PRIMARY KEY (order_n, rev))');
  foreach(['CREATE INDEX eld_pr_proj ON eld_proofs (project_id, token)', 'CREATE INDEX eld_pj_st ON eld_plate_jobs (status, next_at)'] as $q){ try{ $pdo->exec($q); }catch(Throwable $e){} }
}

/* ---------------- revizia: hash canonic al datelor de producție ---------------- */
function canon($v){
  if(!is_array($v)) return $v;
  if(!array_is_list($v)) ksort($v);
  foreach($v as $k => $x) $v[$k] = canon($x);
  return $v;
}
function revHash(array $job, $design, $inks): string {
  $d = is_array($design) ? $design : [];
  $g = ['f' => $d['f']['objects'] ?? []];
  if(($job['sides'] ?? 1) === 2) $g['b'] = $d['b']['objects'] ?? [];
  return hash('sha256', json_encode(canon(['job' => $job, 'grafica' => $g, 'cerneluri' => is_array($inks) ? array_values($inks) : []]), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION));
}
function proofRow(int $id): ?array { $s = db()->prepare('SELECT * FROM eld_proofs WHERE id = ?'); $s->execute([$id]); $r = $s->fetch(); return $r ?: null; }
function proofOut(array $r): array { return ['id' => (int)$r['id'], 'ver' => (int)$r['ver'], 'rev' => (string)$r['rev'], 'expires' => (int)$r['expires'], 'projectId' => (string)$r['project_id'], 'status' => (string)$r['status']]; }

/* o probă nouă pentru proiect; cea activă dinainte devine „înlocuită”. Aceeași revizie, încă activă, se refolosește. */
function proofCreate(string $tok, string $pid, array $job, $design, $inks): array {
  $rev = revHash($job, $design, $inks); $pdo = db(); $t = now();
  $id = nextSeq('seq_proof', 5000);
  $pdo->beginTransaction();
  try{
    kvSet('lock_proof_' . $pid, (string)$t);                       // serializează cererile simultane pentru același proiect
    $s = $pdo->prepare('SELECT * FROM eld_proofs WHERE project_id = ? AND token = ? ORDER BY ver DESC LIMIT 1'); $s->execute([$pid, $tok]); $last = $s->fetch() ?: null;
    if($last && $last['status'] === 'activa' && hash_equals((string)$last['rev'], $rev) && (int)$last['expires'] > $t){ $pdo->commit(); return proofOut($last); }
    $pdo->prepare("UPDATE eld_proofs SET status = 'inlocuita' WHERE project_id = ? AND token = ? AND status = 'activa'")->execute([$pid, $tok]);
    // o revizie nouă retrage legăturile de aprobare externă date pentru reviziile anterioare
    try{ $pdo->prepare("UPDATE eld_approvals SET status = 'retras' WHERE project_id = ? AND status = 'activ' AND rev <> ?")->execute([$pid, $rev]); }catch(Throwable $e){}
    $ver = $last ? (int)$last['ver'] + 1 : 1; $exp = $t + max(1, (int)cfg()['offerDays']) * 86400000;
    $pdo->prepare('INSERT INTO eld_proofs (id, project_id, token, ver, rev, created, expires, status, signed_at, order_n, data) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      ->execute([$id, $pid, $tok, $ver, $rev, $t, $exp, 'activa', null, null, json_encode(['job' => $job], JSON_UNESCAPED_UNICODE)]);
    $pdo->commit();
  }catch(Throwable $e){ $pdo->rollBack(); throw $e; }
  return proofOut(proofRow($id));
}
/* verificarea probei la comandă: aparține proiectului și sesiunii, e activă, neexpirată și are exact aceleași date */
function proofForOrder(string $tok, string $pid, int $id, array $job, $design, $inks): array {
  $p = $id > 0 ? proofRow($id) : null;
  if(!$p || !hash_equals((string)$p['token'], $tok) || $p['project_id'] !== $pid) fail('Bunul de tipar nu aparține acestui proiect. Verifică-l din nou și semnează.', 409);
  if($p['status'] === 'inlocuita') fail('Există o versiune mai nouă a proiectului, deschisă în altă filă sau pe alt dispozitiv. Reîncarcă pagina și semnează ultima versiune.', 409);
  if($p['status'] !== 'activa') fail('Această versiune a bunului de tipar a fost deja folosită pentru o comandă. Verifică-l din nou și semnează.', 409);
  if((int)$p['expires'] < now()) fail('Bunul de tipar a expirat. Verifică versiunea actuală și semnează din nou.', 409);
  if(!hash_equals((string)$p['rev'], revHash($job, $design, $inks))) fail('Proiectul s-a schimbat după generarea bunului de tipar. Verifică noua versiune și semnează din nou.', 409);
  return $p;
}
/* revendicarea atomică a probei pentru o comandă: o probă semnată nu poate servi două comenzi */
function proofClaim(int $id, int $orderN, array $signer): void {
  $p = proofRow($id); $d = json_decode((string)($p['data'] ?? ''), true) ?: [];
  $u = db()->prepare("UPDATE eld_proofs SET status = 'semnata', signed_at = ?, order_n = ?, data = ? WHERE id = ? AND status = 'activa'");
  $u->execute([now(), $orderN, json_encode($d + ['signer' => $signer], JSON_UNESCAPED_UNICODE), $id]);
  if(!$u->rowCount()) fail('Bunul de tipar a fost folosit între timp pentru altă comandă. Verifică-l din nou și semnează.', 409);
}
function proofRelease(int $id, int $orderN): void { db()->prepare("UPDATE eld_proofs SET status = 'activa', signed_at = NULL, order_n = NULL WHERE id = ? AND order_n = ?")->execute([$id, $orderN]); }
/* la plată: comanda trebuie să aibă revizia semnată exact pentru ea */
function proofOkForPay(array $o): void {
  $pr = $o['proof'] ?? null;
  if(!is_array($pr) || empty($pr['id'])) fail('Pentru plată e nevoie de bunul de tipar semnat pentru versiunea curentă. Deschide proiectul, verifică bunul de tipar și semnează.', 409);
  $p = proofRow((int)$pr['id']);
  if(!$p || $p['status'] !== 'semnata' || (int)$p['order_n'] !== (int)$o['n'] || !hash_equals((string)$p['rev'], (string)($pr['rev'] ?? ''))) fail('Bunul de tipar semnat nu corespunde acestei comenzi. Deschide proiectul și semnează din nou.', 409);
}

/* rezoluția cea mai mică a imaginilor PNG din clișeele raster (dpi la mărimea fizică din desen), null dacă nu există */
function svgMinDpi(string $svg): ?float {
  if(!preg_match_all('#<image\b[^>]*>#', $svg, $mm)) return null; $min = null;
  foreach($mm[0] as $tag){
    if(!preg_match('/transform="matrix\(([^)]+)\)"/', $tag, $t) || !preg_match('/\swidth="([\d.]+)"/', $tag, $w) || !preg_match('/\sheight="([\d.]+)"/', $tag, $hh) || !preg_match('#href="data:image/png;base64,([A-Za-z0-9+/=]{44})#', $tag, $b)) continue;
    $raw = base64_decode($b[1]); if(strlen($raw) < 24 || substr($raw, 12, 4) !== 'IHDR') continue;
    $pw = unpack('N', substr($raw, 16, 4))[1]; $ph = unpack('N', substr($raw, 20, 4))[1];
    $m = array_map('floatval', preg_split('/[\s,]+/', trim($t[1])));
    $wmm = hypot($m[0], $m[1]) * (float)$w[1]; $hmm = hypot($m[2], $m[3]) * (float)$hh[1];
    if($wmm <= 0 || $hmm <= 0) continue;
    $d = min($pw / ($wmm / 25.4), $ph / ($hmm / 25.4)); $min = $min === null ? $d : min($min, $d);
  }
  return $min;
}

/* ---------------- coada de clișee ---------------- */
const PLATE_ST = ['coada' => 'Se trimite', 'trimitere' => 'Se trimite', 'transmisa' => 'Transmisă furnizorului', 'confirmata' => 'Confirmată de furnizor', 'intarziere' => 'Întârziere la trimitere', 'blocata' => 'Blocată: lipsește furnizorul', 'incert' => 'Rezultat incert: verifică la furnizor'];
function plateJob(int $n): ?array { $s = db()->prepare('SELECT * FROM eld_plate_jobs WHERE order_n = ? ORDER BY created DESC LIMIT 1'); $s->execute([$n]); $r = $s->fetch(); return $r ?: null; }
/* o singură sarcină pe comandă și revizie; dublu clic, notificări duplicate sau reîncărcarea nu creează alta */
function plateEnqueue(array $o, string $why): bool {
  $rev = (string)($o['proof']['rev'] ?? ''); if($rev === '') $rev = 'fara-revizie-' . $o['n'];
  $t = now();
  try{ db()->prepare('INSERT INTO eld_plate_jobs (order_n, rev, status, attempts, next_at, created, updated, data) VALUES (?,?,?,?,?,?,?,?)')->execute([(int)$o['n'], $rev, 'coada', 0, $t, $t, $t, json_encode(['why' => $why, 'log' => []], JSON_UNESCAPED_UNICODE)]); }
  catch(Throwable $e){ return false; }                             // există deja: cheia primară (comandă, revizie)
  return true;
}
function plateMark(array $job, string $st, string $msg, ?int $next = null): void {
  $d = json_decode((string)$job['data'], true) ?: ['log' => []]; $d['log'][] = ['t' => now(), 's' => $st, 'm' => $msg]; $d['log'] = array_slice($d['log'], -30);
  db()->prepare('UPDATE eld_plate_jobs SET status = ?, attempts = ?, next_at = ?, updated = ?, data = ? WHERE order_n = ? AND rev = ?')
    ->execute([$st, (int)$job['attempts'] + ($st === 'coada' ? 0 : 1), $next ?? 0, now(), json_encode($d, JSON_UNESCAPED_UNICODE), (int)$job['order_n'], (string)$job['rev']]);
}
/* procesează sarcinile scadente (apelat după plată, din administrare și la fiecare cerere a administrării) */
function plateRun(?int $only = null): int {
  // o trimitere întreruptă (proces oprit în timpul trimiterii) are rezultat incert: nu o repetăm orbește, o semnalăm
  $st = db()->prepare("SELECT * FROM eld_plate_jobs WHERE status = 'trimitere' AND updated < ?"); $st->execute([now() - 600000]);
  foreach($st->fetchAll() as $j){ plateMark($j, 'incert', 'Trimiterea a fost întreruptă și nu știm dacă mesajul a plecat. Verifică la furnizor, apoi confirmă sau reîncearcă din administrare.', PHP_INT_MAX); orderPlateState((int)$j['order_n'], 'incert', 'trimitere întreruptă, de verificat'); notifyOffice('Clișee cu rezultat incert · comanda ' . $j['order_n'], '<p>Trimiterea comenzii de clișee a fost întreruptă. Verifică la furnizor dacă a primit-o, apoi confirmă sau reîncearcă din administrare.</p>'); }
  $q = "SELECT * FROM eld_plate_jobs WHERE status IN ('coada', 'intarziere') AND next_at <= ?" . ($only ? ' AND order_n = ?' : '') . ' ORDER BY created LIMIT 10';
  $s = db()->prepare($q); $s->execute($only ? [now(), $only] : [now()]); $done = 0;
  foreach($s->fetchAll() as $job){
    // revendicare: doar un proces trimite o sarcină (updated se schimbă atomic)
    $c = db()->prepare("UPDATE eld_plate_jobs SET status = 'trimitere', updated = ? WHERE order_n = ? AND rev = ? AND status = ? AND updated = ?");
    $c->execute([now(), $job['order_n'], $job['rev'], $job['status'], $job['updated']]); if(!$c->rowCount()) continue;
    $job['updated'] = now();
    try{ plateSend($job); $done++; }
    catch(Throwable $e){
      $att = (int)$job['attempts'] + 1; $max = 6;
      if($att >= $max){ plateMark($job, 'intarziere', 'Trimiterea a eșuat de ' . $att . ' ori: ' . $e->getMessage() . '. Reîncearcă din administrare.', PHP_INT_MAX); notifyOffice('Clișee netrimise · comanda ' . $job['order_n'], '<p>Trimiterea comenzii de clișee a eșuat de ' . $att . ' ori: ' . h($e->getMessage()) . '.</p><p>Plata clientului rămâne confirmată. Verifică furnizorul și reîncearcă din administrare.</p>'); }
      else plateMark($job, 'intarziere', $e->getMessage(), now() + min(3600, 60 * 2 ** $att) * 1000);
      orderPlateState((int)$job['order_n'], 'intarziere', $e->getMessage());
    }
  }
  return $done;
}
/* din administrare: reîncercare (doar pentru comenzi încasate sau la termen) și confirmarea primirii de la furnizor */
function plateEligible(array $o): bool { return !in_array($o['status'], ['oferta', 'expirata', 'acceptata', 'anulata'], true) || (($o['payMethod'] ?? '') === 'termen' && $o['status'] !== 'anulata'); }
function plateRetry(int $n): string {
  $o = loadOrder($n); if(!$o) return 'Comanda nu există.';
  if(!plateEligible($o)) return 'Comanda nu este încasată. Clișeele pleacă după confirmarea plății (sau după semnare, la distribuitorii cu plată la termen).';
  $j = plateJob($n);
  if(!$j){ plateEnqueue($o, 'trimitere din administrare'); }
  elseif(in_array($j['status'], ['transmisa', 'confirmata'], true)) return 'Comanda de clișee a fost deja ' . ($j['status'] === 'confirmata' ? 'confirmată de furnizor' : 'transmisă') . '. Nu o retrimitem, ca să nu se dubleze.';
  else db()->prepare("UPDATE eld_plate_jobs SET status = 'coada', next_at = 0, updated = ? WHERE order_n = ? AND rev = ?")->execute([now(), $n, $j['rev']]);
  plateRun($n); $j = plateJob($n);
  return 'Clișee: ' . (PLATE_ST[$j['status'] ?? 'coada'] ?? $j['status']) . '.';
}
function plateConfirm(int $n, string $who): string {
  $j = plateJob($n); if(!$j || $j['status'] !== 'transmisa') return 'Se poate confirma doar o comandă de clișee transmisă.';
  plateMark($j, 'confirmata', 'confirmată de furnizor (' . $who . ')'); orderPlateState($n, 'confirmata', 'furnizorul a confirmat primirea'); return 'Am marcat comanda de clișee ca fiind confirmată de furnizor.';
}

/* manifestul și fișierele: câte un fișier util pe fiecare culoare și față, la scară 1:1 în mm, fără cote și ghiduri */
function plateManifest(array $o): array {
  $d = orderDir((int)$o['n']); $files = []; $miss = [];
  $i = 0;
  foreach($o['plates'] as $p){
    $i++; $f = sprintf('%s/cliseu-%02d-%s-%s.svg', $d, $i, $p['side'] === 'b' ? 'verso' : 'fata', preg_replace('/[^a-z0-9]+/i', '-', $p['ink']));
    if(!is_file($f) || filesize($f) < 200 || !isSvg((string)file_get_contents($f))) $miss[] = ($p['side'] === 'b' ? 'verso' : 'față') . ' · ' . ($p['name'] ?? $p['ink']);
    else $files[] = $f;
  }
  return ['files' => $files, 'missing' => $miss];
}
function plateSend(array $job): void {
  $n = (int)$job['order_n']; $o = loadOrder($n); if(!$o) throw new RuntimeException('comanda lipsește');
  $to = trim((string)settings()['platesMail']);
  if(!okMail($to)){
    plateMark($job, 'blocata', 'Nu este configurată adresa furnizorului de clișee (Setări). Nu trimitem la adresa internă.', PHP_INT_MAX);
    orderPlateState($n, 'blocata', 'lipsește adresa furnizorului de clișee');
    notifyOffice('Clișee blocate · comanda ' . $o['id'], '<p>Comanda este plătită, dar nu există adresa furnizorului de clișee în Setări. Completeaz-o și reîncearcă din administrare.</p>');
    return;
  }
  $m = plateManifest($o);
  if($m['missing'] || !$m['files']) throw new RuntimeException('lipsesc fișierele de separație: ' . implode(', ', $m['missing'] ?: ['toate']));
  $d = orderDir($n); $txt = plateOrderText($o) . "\nRevizia aprobată: " . substr((string)$job['rev'], 0, 12) . ' · bun de tipar semnat ' . (!empty($o['proof']['signedAt']) ? date('d.m.Y H:i', (int)($o['proof']['signedAt'] / 1000)) : '') . "\n";
  file_put_contents("$d/comanda-clisee.txt", $txt);
  $att = $m['files'];
  if(class_exists('ZipArchive')){ $z = new ZipArchive(); $zp = "$d/clisee-{$o['id']}.zip"; if($z->open($zp, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true){ foreach($m['files'] as $f) $z->addFile($f, basename($f)); $z->addFromString('comanda-clisee.txt', $txt); $z->close(); $att = [$zp]; } }
  $np = count($o['plates']);
  $ok = sendMail($to, "Comandă clișee flexo · {$o['id']} · " . $np . ($np === 1 ? ' clișeu' : ' clișee'), '<pre style="font:14px/1.45 Consolas,monospace">' . h($txt) . '</pre>', $att, settings()['officeMail']);
  if(!$ok) throw new RuntimeException('serverul de e-mail nu a acceptat mesajul');
  plateMark($job, 'transmisa', 'acceptat de transportul de e-mail pentru ' . $to);
  orderPlateState($n, 'transmisa', 'trimisă la ' . $to);
}
/* starea clișeelor în comandă (separată de plată): clientul vede faptele, nu o animație */
function orderPlateState(int $n, string $st, string $msg): void {
  $o = loadOrder($n); if(!$o) return;
  $o['plates_state'] = ['s' => $st, 't' => now(), 'm' => $msg];
  if($st === 'transmisa' && $o['status'] === 'verificare') setStatus($o, 'clisee', $msg);
  else $o['events'][] = ['t' => now(), 's' => 'clisee-' . $st, 'm' => $msg];
  saveOrder($o);
}
