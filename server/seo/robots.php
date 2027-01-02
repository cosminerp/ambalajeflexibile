<?php
/* Ambalab · robots.txt (servit ca /robots.txt prin .htaccess, v3.5): totul e public, în afară de administrare, API și fișierele de date. */
declare(strict_types=1);
require __DIR__ . '/seo.php';
header('Content-Type: text/plain; charset=utf-8');
echo "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: " . seoUrl('sitemap.xml') . "\n";
