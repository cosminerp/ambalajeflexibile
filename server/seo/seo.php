<?php
/* Ambalab · paginile publice pentru motoarele de căutare și rețelele sociale (v3.5).
   index.php (pagina principală, cu adresa completă a site-ului în etichetele de previzualizare), afaceri.php (ideile de afaceri,
   cu șabloanele lor), sablon.php (linkul de trimis al unui șablon), sitemap.php și robots.php.
   Datele vin din configurația site-ului (administrare → Șabloane → Prima pagină) și din api/seo-index.json (șabloanele cu fotografie). */
declare(strict_types=1);
require __DIR__ . '/api/lib.php';

const SEO_PN = [
  'plic' => ['Plicuri de curierat', 'plic de curierat'], 'maieu' => ['Sacoșe maiou', 'sacoșă maiou'], 'banana' => ['Sacoșe banană', 'sacoșă banană'],
  'sac' => ['Saci', 'sac'], 'menajer' => ['Saci menajeri', 'sac menajer'], 'snur' => ['Saci menajeri cu șnur', 'sac menajer cu șnur'],
  'coltar' => ['Colțare fast-food', 'colțar fast-food'], 'folie' => ['Folie imprimată', 'folie imprimată']];
const SEO_SECREN = ['Bricolaj și construcții' => 'Magazine de bricolaj', 'Construcții' => 'Magazine de bricolaj'];   // ca în src/d4t_tpl.js

/* adresa site-ului: din Setări (adresa site-ului) sau config.php (site_url); altfel din cerere */
function seoBase(): string {
  $u = '';
  try { $u = trim((string)(settings()['siteUrl'] ?? '')); } catch(Throwable $e) {}
  if($u === '') $u = trim((string)(conf()['site_url'] ?? ''));
  if($u !== '') return rtrim($u, '/') . '/';
  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
  $host = preg_replace('/[^A-Za-z0-9.\-:\[\]]/', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost'));
  $dir = rtrim(str_replace('\\', '/', dirname((string)($_SERVER['SCRIPT_NAME'] ?? '/index.php'))), '/');
  return ($https ? 'https' : 'http') . '://' . $host . $dir . '/';
}
function seoCfg(): array {
  static $c = null; if($c !== null) return $c;
  try { $c = cfg(); } catch(Throwable $e) { $c = json_decode((string)@file_get_contents(__DIR__ . '/api/config.default.json'), true) ?: []; }
  return $c;
}
function seoProdOn(string $p): bool { $P = seoCfg()['products'][$p] ?? null; return is_array($P) && ($P['on'] ?? 1) !== 0 && ($P['on'] ?? 1) !== false; }
function seoTplOn(): bool { return (int)((seoCfg()['tpl'] ?? [])['on'] ?? 1) !== 0; }
/* șabloanele motorului: [cod, nume, slogan, domeniu, produs, culori, în mână, lățime, înălțime, litri, are fotografie] */
function seoRows(): array {
  static $r = null; if($r !== null) return $r;
  $j = json_decode((string)@file_get_contents(__DIR__ . '/api/seo-index.json'), true); $r = [];
  $T = seoCfg()['tpl'] ?? []; $hide = array_flip((array)($T['hide'] ?? [])); $off = array_flip((array)($T['off'] ?? []));
  foreach((array)($j['rows'] ?? []) as $x){ if(!is_array($x) || count($x) < 7 || isset($hide[$x[0]]) || isset($off['m:' . $x[4]]) || !seoProdOn((string)$x[4])) continue; $r[] = $x; }
  return $r;
}
function seoRow(string $id): ?array { foreach(seoRows() as $x) if($x[0] === $id && !empty($x[10] ?? 1)) return $x; return null; }
function seoIdeas(): array {
  $H = seoCfg()['home'] ?? [];
  return array_values(array_filter((array)($H['ideas'] ?? []), fn($c) => is_array($c) && !empty($c['id']) && ($c['on'] ?? 1) != 0 && seoProdOn((string)($c['prod'] ?? ''))));
}
function seoSlug(array $c): string { return preg_replace('/^i-/', '', (string)$c['id']); }
function seoIdea(string $slug): ?array { foreach(seoIdeas() as $c) if(seoSlug($c) === $slug || $c['id'] === $slug) return $c; return null; }
/* șabloanele unei idei: cele din domeniile ei (cu fotografie; $all: și cele fără, de ex. folia imprimată); întâi produsul ideii, apoi cele ținute în mână */
function seoIdeaRows(array $c, bool $all = false): array {
  $secs = array_flip(array_map(fn($s) => SEO_SECREN[$s] ?? $s, (array)($c['secs'] ?? [])));
  $L = array_values(array_filter(seoRows(), fn($x) => isset($secs[$x[3]]) && ($all || !empty($x[10] ?? 1))));
  $p0 = (string)($c['prod'] ?? '');
  usort($L, fn($a, $b) => [($a[4] === $p0 ? 0 : 1), -$a[6], $a[0]] <=> [($b[4] === $p0 ? 0 : 1), -$b[6], $b[0]]);
  return $L;
}
function seoPick(array $c): ?array {
  if(!empty($c['tk'])){ $r = seoRow(preg_replace('/^[mco]:/', '', (string)$c['tk'])); if($r) return $r; }
  $L = seoIdeaRows($c); if(!$L) return null;
  foreach($L as $x) if($x[4] === ($c['prod'] ?? '') && $x[6] && $x[5] >= 2 && $x[5] <= 4) return $x;
  return $L[0];
}
function seoUrl(string $path = ''): string { return seoBase() . $path; }
function seoIdeaUrl(array $c): string { return seoUrl('afaceri.php?a=' . rawurlencode(seoSlug($c))); }
/* o imagine pentru previzualizarea linkului: fotografia ideii (JPG 1200×630 generat la construire) sau a șablonului (convertită în JPG, în cache) */
function seoIdeaImg(array $c): array {
  $f = 'assets/social/idei/' . seoSlug($c) . '.jpg';
  if(is_file(__DIR__ . '/' . $f)) return [seoUrl($f), 1200, 630];
  $p = seoPick($c); return $p ? [seoUrl('sablon.php?img=' . rawurlencode($p[0])), 384, 384] : [seoUrl('assets/social/og.jpg'), 1200, 630];
}
function seoHead(array $o): string {
  $t = h($o['title']); $d = h($o['desc']); $u = h($o['url']); [$img, $iw, $ih] = $o['img'];
  return '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $t . '</title>'
    . '<meta name="description" content="' . $d . '"><link rel="canonical" href="' . $u . '">' . (!empty($o['noindex']) ? '<meta name="robots" content="noindex, follow">' : '')
    . '<meta name="theme-color" content="#4b0fe0"><meta property="og:type" content="website"><meta property="og:site_name" content="Ambalab · Electric SRL"><meta property="og:locale" content="ro_RO">'
    . '<meta property="og:title" content="' . $t . '"><meta property="og:description" content="' . $d . '"><meta property="og:url" content="' . $u . '">'
    . '<meta property="og:image" content="' . h($img) . '"><meta property="og:image:width" content="' . $iw . '"><meta property="og:image:height" content="' . $ih . '">' . (!empty($o['imgAlt']) ? '<meta property="og:image:alt" content="' . h($o['imgAlt']) . '">' : '')
    . '<meta name="twitter:card" content="' . ($iw > $ih ? 'summary_large_image' : 'summary') . '"><meta name="twitter:title" content="' . $t . '"><meta name="twitter:description" content="' . $d . '"><meta name="twitter:image" content="' . h($img) . '">'
    . '<link rel="icon" type="image/svg+xml" href="assets/social/favicon.svg"><link rel="icon" type="image/png" sizes="32x32" href="assets/social/favicon-32.png"><link rel="apple-touch-icon" href="assets/social/apple-touch-icon.png"><link rel="manifest" href="manifest.webmanifest">'
    . (!empty($o['ld']) ? '<script type="application/ld+json">' . str_replace('</', '<\/', json_encode($o['ld'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) . '</script>' : '')
    . '<style>' . seoCss() . '</style>';
}
function seoCss(): string {
  return "@font-face{font-family:Rubik;font-weight:800;font-display:swap;src:url(assets/fonts/rubik-800-latin.woff2) format('woff2')}@font-face{font-family:Rubik;font-weight:800;font-display:swap;src:url(assets/fonts/rubik-800-ro.woff2) format('woff2');unicode-range:U+0102-0103,U+0218-021B}"
    . "@font-face{font-family:'DM Sans';font-weight:400;font-display:swap;src:url(assets/fonts/dm-sans-400.woff2) format('woff2')}@font-face{font-family:'DM Sans';font-weight:700;font-display:swap;src:url(assets/fonts/dm-sans-700.woff2) format('woff2')}"
    . ":root{--v:#4b0fe0;--v2:#3a08b5;--ink:#14121c;--ink2:#4b4858;--line:#e4e0ec;--soft:#f8f4ff}*{box-sizing:border-box}body{margin:0;font:16px/1.55 'DM Sans',system-ui,sans-serif;color:var(--ink);background:#fff}"
    . "a{color:var(--v)}.w{max-width:1200px;margin:0 auto;padding:0 20px}.hd{border-bottom:1px solid var(--line)}.hd .w{display:flex;align-items:center;gap:18px;min-height:64px;flex-wrap:wrap}.hd img{height:34px;width:auto;display:block}.hd nav{display:flex;gap:16px;margin-left:auto;flex-wrap:wrap}.hd nav a{color:var(--ink);font-weight:700;text-decoration:none;min-height:44px;display:inline-flex;align-items:center}.hd nav a:hover{color:var(--v)}"
    . ".bc{font-size:14px;color:var(--ink2);margin:16px 0 0}.bc a{color:var(--ink2)}h1,h2{font-family:Rubik,'DM Sans',sans-serif;font-weight:800;letter-spacing:-.015em;line-height:1.15}h1{font-size:clamp(28px,4vw,44px);margin:10px 0 10px}h2{font-size:clamp(21px,2.4vw,28px);margin:34px 0 12px}"
    . ".lead{font-size:18px;color:var(--ink2);max-width:70ch;margin:0 0 18px}.cta{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 8px}.b{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 22px;border-radius:12px;background:var(--v);color:#fff;font-weight:700;text-decoration:none}.b:hover{background:var(--v2)}.b.o{background:#fff;color:var(--ink);border:1.5px solid var(--line)}"
    . ".g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;list-style:none;margin:0;padding:0}.g a{display:block;color:var(--ink);text-decoration:none}.g img{display:block;width:100%;height:auto;aspect-ratio:1/1;object-fit:cover;border-radius:12px;background:#ece7e0}.g b{display:block;margin-top:7px;font-size:15.5px;line-height:1.25}.g span{display:block;font-size:13.5px;color:var(--ink2)}.g a:hover b{color:var(--v)}"
    . ".st{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;list-style:none;padding:0;margin:0;counter-reset:s}.st li{padding:14px 16px;border:1px solid var(--line);border-radius:12px;background:var(--soft)}.st b{display:block}.ideas{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:0}.ideas a{display:inline-flex;min-height:40px;align-items:center;padding:0 14px;border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none;font-weight:600;font-size:15px}.ideas a:hover{border-color:var(--v);color:var(--v)}"
    . ".ft{margin-top:48px;padding:26px 0 34px;background:#14121c;color:#c9ced6;font-size:14px}.ft a{color:#fff}.ft p{margin:4px 0}.ph{max-width:520px}.ph img{width:100%;height:auto;border-radius:16px;display:block}.two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;align-items:start;margin-top:12px}@media(max-width:760px){.two{grid-template-columns:1fr}.hd .w{gap:6px 14px}.hd nav{margin-left:0;gap:14px}.hd nav a{font-size:15px}.hd nav a:last-child{display:none}.g{gap:12px 10px}.lead{font-size:16.5px}}";
}
function seoHeader(): string {
  return '<header class="hd"><div class="w"><a href="./" aria-label="Ambalab, prima pagină"><img src="assets/social/ambalab.svg" alt="Ambalab" width="160" height="34"></a><nav aria-label="Meniu"><a href="./">Designer</a><a href="./#sabloane">Șabloane</a><a href="afaceri.php">Idei de afaceri</a><a href="./#proiecte">Proiectele mele</a></nav></div></header>';
}
function seoFooter(): string {
  return '<footer class="ft"><div class="w"><p><b>Electric SRL</b> · producător de ambalaje din 1990 · B-dul București nr. 16A, 620144 Focșani, jud. Vrancea</p><p><a href="tel:+40237221082">+40 237 22 10 82</a> · <a href="mailto:office@electricsrl.ro">office@electricsrl.ro</a> · <a href="https://electricsrl.ro/">electricsrl.ro</a></p><p>© ' . date('Y') . ' S.C. ELECTRIC S.R.L. · CUI RO1447920 · ROONRC.J1991000559395</p></div></footer>';
}
function seoProdList(array $prods): string { $n = array_map(fn($p) => mb_strtolower(SEO_PN[$p][0] ?? $p), $prods); if(count($n) < 2) return implode('', $n); $l = array_pop($n); return implode(', ', $n) . ' și ' . $l; }
