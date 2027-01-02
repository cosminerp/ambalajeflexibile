<?php
/* Ambalab · harta site-ului pentru motoarele de căutare (v3.5): prima pagină, ideile de afaceri. Servită și ca /sitemap.xml (.htaccess). */
declare(strict_types=1);
require __DIR__ . '/seo.php';
header('Content-Type: application/xml; charset=utf-8');
$lm = date('Y-m-d', (int)(@filemtime(__DIR__ . '/api/seo-index.json') ?: time()));
$u = [[seoUrl(), '1.0', 'weekly']];
if(seoTplOn()){ $u[] = [seoUrl('afaceri.php'), '0.8', 'weekly']; foreach(seoIdeas() as $c) $u[] = [seoIdeaUrl($c), '0.7', 'monthly']; }
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach($u as [$loc, $pr, $cf]) echo '<url><loc>' . h($loc) . '</loc><lastmod>' . $lm . '</lastmod><changefreq>' . $cf . '</changefreq><priority>' . $pr . '</priority></url>' . "\n";
echo '</urlset>' . "\n";
