<?php
/* Rulare programată (cron) pentru coada de clișee: reîncercările scadente și trimiterile întrerupte.
   Linie de comandă:   php api/cron.php
   Sau HTTP:          api/cron.php?k=<cheia din Setări → „Cheie cron”, implicit primele 24 de caractere ale semnăturii „cron”> */
declare(strict_types=1);
require __DIR__ . '/lib.php';
if(PHP_SAPI !== 'cli' && !hash_equals(sign('cron'), (string)($_GET['k'] ?? ''))){ http_response_code(403); echo 'Acces refuzat.'; exit; }
$n = plateRun();
echo 'Coada de clișee: ' . $n . " trimiteri.\n";
