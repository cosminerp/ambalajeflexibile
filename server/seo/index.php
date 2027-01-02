<?php
/* Ambalab · prima pagină a site-ului (v3.5): aceeași aplicație (index.tpl.html), cu adresa completă a site-ului în etichetele
   pentru motoarele de căutare și rețelele sociale și cu linkurile către ideile de afaceri (pagini reale, de indexat). */
declare(strict_types=1);
require __DIR__ . '/seo.php';
header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
$tpl = (string)@file_get_contents(__DIR__ . '/index.tpl.html');
if($tpl === ''){ readfile(__DIR__ . '/index.html'); exit; }
$links = '';
if(seoTplOn()){ $I = seoIdeas(); if($I) $links = '<nav class="ef-idei" aria-label="Idei de afaceri"><h4>Ambalaje personalizate pentru</h4><p>' . implode('', array_map(fn($c) => '<a href="' . h(seoIdeaUrl($c)) . '" data-hcat="' . h($c['id']) . '">' . h($c['n']) . '</a>', $I)) . '<a href="afaceri.php">Toate ideile de afaceri</a></p></nav>'; }
echo str_replace(['{{SITE}}', '<!--SEO-IDEI-->'], [h(seoBase()), $links], $tpl);
