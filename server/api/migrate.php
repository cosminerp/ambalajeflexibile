<?php
/* =====================================================================
   Migrările bazei de date, numerotate. Fiecare pas rulează o singură dată, în ordine, într-o tranzacție,
   iar numărul ultimului pas aplicat se păstrează în eld_kv (schema_v).
   Recuperare: înainte de primul pas nou, la SQLite, se face o copie a fișierului bazei
   (designer.sqlite.inainte-de-v{N}-{data}), din care se poate reveni oricând; la MySQL, copia o faci tu
   (mysqldump) înainte de actualizare, cum scrie în CITESTE-MA.
   Pașii doar adaugă: nu șterg tabele sau coloane și nu schimbă datele existente.
   ===================================================================== */
const MIGRATIONS = [
  1 => ['Revizia proiectelor (conflicte de salvare între file sau dispozitive)', [
    'ALTER TABLE eld_projects ADD COLUMN rev BIGINT DEFAULT 0',
  ]],
  2 => ['Cererile de ofertă pentru tiraje sub minim', [
    'CREATE TABLE IF NOT EXISTS eld_leads (id BIGINT PRIMARY KEY, created BIGINT, token VARCHAR(64), project_id VARCHAR(32), status VARCHAR(20), email VARCHAR(200), data LONGTEXT)',
  ]],
  3 => ['Utilizatori și roluri (distribuitori și vânzările Electric); sesiunea ține minte utilizatorul', [
    'CREATE TABLE IF NOT EXISTS eld_users (id BIGINT PRIMARY KEY, kind VARCHAR(10), org BIGINT, email VARCHAR(200), pass VARCHAR(255), name VARCHAR(160), role VARCHAR(20), active INTEGER DEFAULT 1, created BIGINT, data LONGTEXT)',
    'CREATE UNIQUE INDEX eld_users_mail ON eld_users (email)',
    'ALTER TABLE eld_sess ADD COLUMN usr BIGINT DEFAULT 0',
  ]],
  4 => ['Clienții (portofolii), proiectele legate de organizație și client', [
    'CREATE TABLE IF NOT EXISTS eld_clients (id BIGINT PRIMARY KEY, org_kind VARCHAR(10), org_id BIGINT, owner_user BIGINT DEFAULT 0, name VARCHAR(200), cui VARCHAR(40), contact VARCHAR(160), email VARCHAR(200), tel VARCHAR(40), adr VARCHAR(300), notes LONGTEXT, created BIGINT, updated BIGINT, archived INTEGER DEFAULT 0)',
    'CREATE INDEX eld_clients_org ON eld_clients (org_kind, org_id)',
    'ALTER TABLE eld_projects ADD COLUMN org_kind VARCHAR(10)',
    'ALTER TABLE eld_projects ADD COLUMN org_id BIGINT',
    'ALTER TABLE eld_projects ADD COLUMN client_id BIGINT',
    'ALTER TABLE eld_projects ADD COLUMN owner_user BIGINT',
    'CREATE INDEX eld_p_org ON eld_projects (org_kind, org_id)',
  ]],
  5 => ['Aprobările externe (legături individuale pe revizie) și comentariile pe față și element', [
    'CREATE TABLE IF NOT EXISTS eld_approvals (id BIGINT PRIMARY KEY, tok_hash CHAR(64), project_id VARCHAR(32), proof_id BIGINT, rev CHAR(64), org_kind VARCHAR(10), org_id BIGINT, by_user BIGINT, created BIGINT, expires BIGINT, status VARCHAR(12), decided_at BIGINT, data LONGTEXT)',
    'CREATE UNIQUE INDEX eld_appr_tok ON eld_approvals (tok_hash)',
    'CREATE INDEX eld_appr_proj ON eld_approvals (project_id)',
    'CREATE TABLE IF NOT EXISTS eld_comments (id BIGINT PRIMARY KEY, approval_id BIGINT, project_id VARCHAR(32), rev CHAR(64), side CHAR(1), elem VARCHAR(160), x DOUBLE PRECISION, y DOUBLE PRECISION, body LONGTEXT, author VARCHAR(160), created BIGINT)',
    'CREATE INDEX eld_comm_appr ON eld_comments (approval_id)',
  ]],
  6 => ['Istoricul acțiunilor (transfer de responsabil, aprobări, repetări) și rezervarea unică a codurilor', [
    'CREATE TABLE IF NOT EXISTS eld_events (id BIGINT PRIMARY KEY, at BIGINT, org_kind VARCHAR(10), org_id BIGINT, usr BIGINT, action VARCHAR(40), ref VARCHAR(60), data LONGTEXT)',
    'CREATE INDEX eld_ev_ref ON eld_events (ref)',
    'ALTER TABLE eld_code_uses ADD COLUMN firm INTEGER DEFAULT 1',
  ]],
];

function schemaVersion(PDO $pdo): int {
  $s = $pdo->prepare("SELECT v FROM eld_kv WHERE k = 'schema_v'"); $s->execute(); $v = $s->fetchColumn();
  return $v === false ? 0 : (int)$v;
}
function sqliteFile(PDO $pdo): string {
  if($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) !== 'sqlite') return '';
  $f = dataDir() . '/designer.sqlite'; return is_file($f) ? $f : '';
}
function migrate(PDO $pdo): void {
  $cur = schemaVersion($pdo); $last = max(array_keys(MIGRATIONS));
  if($cur >= $last) return;
  // copie de siguranță a bazei (SQLite) înaintea primului pas nou
  $f = sqliteFile($pdo);
  // (și la prima actualizare a unei baze vechi, fără schema_v, dacă are date: proiecte, comenzi, distribuitori sau coduri)
  $has = $cur > 0;
  if(!$has){ try{ $has = (int)$pdo->query('SELECT (SELECT COUNT(*) FROM eld_projects) + (SELECT COUNT(*) FROM eld_orders) + (SELECT COUNT(*) FROM eld_dists) + (SELECT COUNT(*) FROM eld_codes)')->fetchColumn() > 0; }catch(Throwable $e){ $has = true; } }
  if($f && $has){ try{ $pdo->exec('PRAGMA wal_checkpoint(FULL)'); $bk = $f . '.inainte-de-v' . ($cur + 1) . '-' . date('Ymd-His'); if(!@copy($f, $bk)) error_log('Copia de siguranță a bazei nu s-a putut face: ' . $bk); }catch(Throwable $e){ error_log('Copia de siguranță a bazei: ' . $e->getMessage()); } }
  foreach(MIGRATIONS as $n => [$what, $steps]){
    if($n <= $cur) continue;
    $pdo->beginTransaction();
    try{
      foreach($steps as $q){
        try{ $pdo->exec($q); }
        catch(Throwable $e){ if(!preg_match('/duplicate column|already exists/i', $e->getMessage())) throw $e; }   // pas aplicat deja de mână
      }
      $u = $pdo->prepare("UPDATE eld_kv SET v = ? WHERE k = 'schema_v'"); $u->execute([(string)$n]);
      if(!$u->rowCount()) $pdo->prepare("INSERT INTO eld_kv (k, v) VALUES ('schema_v', ?)")->execute([(string)$n]);
      $pdo->commit();
    }catch(Throwable $e){ $pdo->rollBack(); error_log("Migrarea $n ($what) a eșuat: " . $e->getMessage()); throw $e; }
  }
}
