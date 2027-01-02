<?php
/* Ambalab · linkul de trimis al unui șablon (v3.5): previzualizarea pe Facebook, WhatsApp, LinkedIn arată fotografia șablonului;
   omul care deschide linkul ajunge direct în designer, cu șablonul deschis. ?img=COD dă fotografia ca JPG (unele rețele nu citesc WebP). */
declare(strict_types=1);
require __DIR__ . '/seo.php';
$id = strtoupper(preg_replace('/[^A-Za-z0-9-]/', '', (string)($_GET['id'] ?? $_GET['img'] ?? '')));
$row = preg_match('/^A2-(PC|SM|SB|SI|MR|MS|CS|FL)-\d{4}$/', $id) ? seoRow($id) : null;
if(isset($_GET['img'])){
  $src = __DIR__ . '/assets/foto/' . $id . '.webp';
  if(!$row || !is_file($src)){ http_response_code(404); exit; }
  $dir = dataDir() . '/cache-social'; if(!is_dir($dir)) @mkdir($dir, 0775, true);
  $jpg = $dir . '/' . $id . '.jpg';
  if(!is_file($jpg) && function_exists('imagecreatefromwebp')){ $im = @imagecreatefromwebp($src); if($im){ @imagejpeg($im, $jpg, 88); imagedestroy($im); } }
  header('Cache-Control: public, max-age=2592000');
  header('X-Content-Type-Options: nosniff');
  if(is_file($jpg)){ header('Content-Type: image/jpeg'); readfile($jpg); } else { header('Content-Type: image/webp'); readfile($src); }
  exit;
}
header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
if(!$row){ http_response_code(404); echo '<!doctype html><html lang="ro"><head>' . seoHead(['title' => 'Șablonul nu există | Ambalab', 'desc' => 'Șablonul căutat nu mai este în galerie.', 'url' => seoUrl(), 'img' => [seoUrl('assets/social/og.jpg'), 1200, 630], 'noindex' => 1]) . '</head><body>' . seoHeader() . '<main class="w"><h1>Nu am găsit acest șablon</h1><div class="cta"><a class="b" href="./#sabloane">Vezi toate șabloanele</a></div></main>' . seoFooter() . '</body></html>'; exit; }
[$id, $brand, $line, $sec, $prod] = $row; $pn = SEO_PN[$prod] ?? [$prod, $prod];
$go = './#sablon-' . $id;
$title = '„' . $brand . '” · șablon de ' . $pn[1] . ' pentru ' . mb_strtolower($sec) . ' | Ambalab';
$desc = 'Șablon editabil de ' . $pn[1] . ' pentru ' . mb_strtolower($sec) . ': pui numele firmei tale, alegi culorile și vezi prețul pe loc. Fabricat în România de Electric.';
echo '<!doctype html><html lang="ro"><head>' . seoHead(['title' => $title, 'desc' => $desc, 'url' => seoUrl('sablon.php?id=' . $id), 'img' => [seoUrl('sablon.php?img=' . $id), 384, 384], 'imgAlt' => ucfirst($pn[1]) . ' „' . $brand . '”', 'noindex' => 1])
  . '<script>location.replace(' . json_encode($go) . ')</script></head><body>' . seoHeader()
  . '<main class="w"><div class="two"><div class="ph"><img src="assets/foto/' . h($id) . '.webp" alt="' . h(ucfirst($pn[1]) . ' „' . $brand . '” pentru ' . mb_strtolower($sec)) . '" width="384" height="384"></div>'
  . '<div><p class="bc">' . h($pn[0]) . ' · ' . h($sec) . '</p><h1>' . h($brand) . '</h1><p class="lead">' . h($line) . '</p><p>' . h($desc) . '</p><div class="cta"><a class="b" href="' . h($go) . '">Personalizează șablonul</a><a class="b o" href="./#sabloane">Alte șabloane</a></div></div></div></main>'
  . seoFooter() . '</body></html>';
