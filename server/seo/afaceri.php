<?php
/* Ambalab · ideile de afaceri: lista lor și pagina fiecăreia, cu șabloanele ei pe fiecare ambalaj (v3.5).
   Pagini reale, pentru motoarele de căutare și pentru linkurile trimise pe rețelele sociale; butoanele duc în designer. */
declare(strict_types=1);
require __DIR__ . '/seo.php';
header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
$slug = preg_replace('/[^a-z0-9-]/', '', strtolower((string)($_GET['a'] ?? '')));
$ideas = seoTplOn() ? seoIdeas() : [];
$grp = (array)((seoCfg()['home'] ?? [])['igrp'] ?? []);

if($slug === ''){
  $url = seoUrl('afaceri.php');
  $title = 'Idei de ambalaje personalizate pentru fiecare afacere | Ambalab';
  $desc = 'Ambalaje gata desenate pentru ' . count($ideas) . ' de tipuri de afaceri: brutării, shaormerii, florării, magazine de bricolaj, magazine online și multe altele. Alegi afacerea, personalizezi șablonul și vezi prețul pe loc.';
  $ld = ['@context' => 'https://schema.org', '@graph' => [
    ['@type' => 'CollectionPage', 'name' => 'Idei de ambalaje pentru fiecare afacere', 'url' => $url, 'inLanguage' => 'ro-RO', 'isPartOf' => ['@type' => 'WebSite', 'name' => 'Ambalab', 'url' => seoUrl()]],
    ['@type' => 'BreadcrumbList', 'itemListElement' => [['@type' => 'ListItem', 'position' => 1, 'name' => 'Ambalab', 'item' => seoUrl()], ['@type' => 'ListItem', 'position' => 2, 'name' => 'Idei de afaceri', 'item' => $url]]]]];
  echo '<!doctype html><html lang="ro"><head>' . seoHead(['title' => $title, 'desc' => $desc, 'url' => $url, 'img' => [seoUrl('assets/social/og.jpg'), 1200, 630], 'imgAlt' => 'Sacoșe și ambalaje personalizate Ambalab', 'ld' => $ld]) . '</head><body>' . seoHeader();
  echo '<main class="w"><p class="bc"><a href="./">Ambalab</a> › Idei de afaceri</p><h1>Idei de ambalaje pentru fiecare afacere</h1>';
  echo '<p class="lead">' . h($desc) . '</p><div class="cta"><a class="b" href="./#sabloane">Deschide designerul</a></div>';
  foreach($grp as $gi => $gn){
    $L = array_values(array_filter($ideas, fn($c) => (int)($c['g'] ?? -1) === $gi)); if(!$L) continue;
    echo '<h2>' . h($gn) . '</h2><ul class="g">';
    foreach($L as $c){ $p = seoPick($c); $n = count(seoIdeaRows($c, true));
      echo '<li><a href="' . h(seoIdeaUrl($c)) . '">' . ($p ? '<img src="assets/foto/' . h($p[0]) . '.webp" alt="" width="384" height="384" loading="lazy" decoding="async">' : '') . '<b>' . h($c['n']) . '</b><span>' . ($n ? ni($n) . ' de șabloane' : 'Șabloane în designer') . '</span></a></li>'; }
    echo '</ul>';
  }
  echo '</main>' . seoFooter() . '</body></html>';
  exit;
}

$c = seoIdea($slug);
if(!$c){ http_response_code(404); echo '<!doctype html><html lang="ro"><head>' . seoHead(['title' => 'Pagina nu există | Ambalab', 'desc' => 'Ideea de afacere căutată nu mai există.', 'url' => seoUrl('afaceri.php'), 'img' => [seoUrl('assets/social/og.jpg'), 1200, 630], 'noindex' => 1]) . '</head><body>' . seoHeader() . '<main class="w"><h1>Nu am găsit această pagină</h1><p class="lead">Ideea de afacere nu mai există sau a fost redenumită.</p><div class="cta"><a class="b" href="afaceri.php">Vezi toate ideile de afaceri</a></div></main>' . seoFooter() . '</body></html>'; exit; }
$L = seoIdeaRows($c); $by = [];
foreach($L as $x) $by[$x[4]][] = $x;
$nAll = count(seoIdeaRows($c, true)); $nFol = count(array_filter(seoIdeaRows($c, true), fn($x) => empty($x[10] ?? 1)));
$order = array_unique(array_merge([(string)$c['prod']], array_keys(SEO_PN)));
$prods = array_values(array_filter($order, fn($p) => !empty($by[$p])));
$nm = mb_strtolower((string)$c['n']);
$url = seoIdeaUrl($c);
$title = 'Ambalaje personalizate pentru ' . $nm . ': ' . ($prods ? seoProdList(array_slice($prods, 0, 3)) : 'sacoșe și plicuri') . ' | Ambalab';
if(mb_strlen($title) > 90) $title = 'Ambalaje personalizate pentru ' . $nm . ' | Ambalab';
$desc = ($nAll ? ni($nAll) . ' de șabloane editabile pentru ' . $nm : 'Șabloane editabile pentru ' . $nm) . ($prods ? ', pe ' . seoProdList($nFol ? array_merge($prods, ['folie']) : $prods) : '') . '. Pui numele firmei și sigla, alegi culorile și vezi prețul pe loc. Fabricate în România de Electric.';
$img = seoIdeaImg($c);
$ld = ['@context' => 'https://schema.org', '@graph' => [
  ['@type' => 'CollectionPage', 'name' => 'Ambalaje personalizate pentru ' . $nm, 'url' => $url, 'inLanguage' => 'ro-RO', 'description' => $desc, 'primaryImageOfPage' => $img[0], 'isPartOf' => ['@type' => 'WebSite', 'name' => 'Ambalab', 'url' => seoUrl()]],
  ['@type' => 'BreadcrumbList', 'itemListElement' => [['@type' => 'ListItem', 'position' => 1, 'name' => 'Ambalab', 'item' => seoUrl()], ['@type' => 'ListItem', 'position' => 2, 'name' => 'Idei de afaceri', 'item' => seoUrl('afaceri.php')], ['@type' => 'ListItem', 'position' => 3, 'name' => (string)$c['n'], 'item' => $url]]]]];
echo '<!doctype html><html lang="ro"><head>' . seoHead(['title' => $title, 'desc' => $desc, 'url' => $url, 'img' => $img, 'imgAlt' => 'Ambalaje personalizate pentru ' . $nm, 'ld' => $ld]) . '</head><body>' . seoHeader();
echo '<main class="w"><p class="bc"><a href="./">Ambalab</a> › <a href="afaceri.php">Idei de afaceri</a> › ' . h($c['n']) . '</p>';
echo '<h1>Ambalaje personalizate pentru ' . h($nm) . '</h1><p class="lead">' . h($desc) . '</p>';
echo '<div class="cta"><a class="b" href="./#idee-' . h(seoSlug($c)) . '">Alege un șablon în designer</a><a class="b o" href="afaceri.php">Alte idei de afaceri</a></div>';
foreach($prods as $p){
  $X = array_slice($by[$p], 0, 8); $pn = SEO_PN[$p] ?? [$p, $p];
  echo '<h2>' . h($pn[0]) . ' pentru ' . h($nm) . ' <small style="font:600 15px/1 \'DM Sans\',sans-serif;color:#6b6878">' . ni(count($by[$p])) . ' de șabloane</small></h2><ul class="g">';
  foreach($X as $x) echo '<li><a href="./#sablon-' . h($x[0]) . '"><img src="assets/foto/' . h($x[0]) . '.webp" alt="' . h(ucfirst($pn[1]) . ' „' . $x[1] . '” pentru ' . $nm) . '" width="384" height="384" loading="lazy" decoding="async"><b>' . h($x[1]) . '</b><span>' . h($x[2]) . '</span></a></li>';
  echo '</ul>';
}
if($nFol && seoProdOn('folie')) echo '<h2>' . h(SEO_PN['folie'][0]) . ' pentru ' . h($nm) . ' <small style="font:600 15px/1 \'DM Sans\',sans-serif;color:#6b6878">' . ni($nFol) . ' de șabloane</small></h2><p>Folia la rolă, tipărită cu modelul tău, se vinde la kilogram. Șabloanele ei le găsești în designer, la <b>Folie la rolă</b>.</p><div class="cta"><a class="b o" href="./#modele-folie">Vezi șabloanele de folie</a></div>';
echo '<h2>Cum comanzi</h2><ol class="st"><li><b>Alegi un șablon</b>Îl deschizi în designer, pe ambalajul dorit.</li><li><b>Îl personalizezi pas cu pas</b>Numele firmei, sloganul, ilustrația sau sigla ta, culorile.</li><li><b>Vezi prețul pe loc</b>După mărime, material și cantitate; clișeele sunt incluse.</li><li><b>Aprobi bunul de tipar</b>Apoi îl producem în fabrica noastră din Focșani.</li></ol>';
$rel = array_values(array_filter($ideas, fn($x) => (int)($x['g'] ?? -1) === (int)($c['g'] ?? -2) && $x['id'] !== $c['id']));
if($rel){ echo '<h2>Idei apropiate</h2><ul class="ideas">'; foreach($rel as $x) echo '<li><a href="' . h(seoIdeaUrl($x)) . '">' . h($x['n']) . '</a></li>'; echo '</ul>'; }
echo '</main>' . seoFooter() . '</body></html>';
