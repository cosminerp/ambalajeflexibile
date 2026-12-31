import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import os, shutil, subprocess, secrets, json, zipfile
R=ROOT; D=R+'/dist/designer-ambalaje'
subprocess.run(['node', R+'/tools/defjson.js', R+'/server/api/config.default.json'], check=True)
for m in ['site','embed']: subprocess.run(['python3', R+'/tools/build.py', m], check=True)
if os.path.exists(R+'/dist'): shutil.rmtree(R+'/dist')
os.makedirs(D+'/assets'); os.makedirs(D+'/api'); os.makedirs(D+'/admin'); dd='data-'+secrets.token_hex(6); os.makedirs(D+'/'+dd)
shutil.copy(R+'/out/site.html', D+'/index.html'); shutil.copy(R+'/out/embed.html', D+'/embed.html')
shutil.rmtree(D+'/assets'); shutil.copytree(R+'/assets', D+'/assets', ignore=shutil.ignore_patterns('*.json'))
shutil.copy(R+'/src/cartus.js', D+'/assets/cartus.js'); shutil.copy(R+'/server/assets/cartus-admin.js', D+'/assets/cartus-admin.js')
for f in ['index.php','lib.php','commerce.php','proofs.php','migrate.php','orgs.php','cron.php','config.default.json']: shutil.copy(R+'/server/api/'+f, D+'/api/'+f)
shutil.copy(R+'/server/admin/index.php', D+'/admin/index.php')
pw = 'Electric-' + secrets.token_hex(4)
open(R+'/dist/parola-initiala.txt','w').write(pw)
open(D+'/config.php','w').write(f"""<?php
/* Setările de bază ale designerului. Restul (plăți, FAN Courier, e-mail, prețuri) se fac din /admin. */
return [
  // Parola inițială pentru /admin. După prima intrare, pune o parolă nouă din Setări.
  'admin_password' => '{pw}',
  // Unde se păstrează baza de date, comenzile și fișierele de tipar. Poate fi mutat în afara htdocs (ex. __DIR__ . '/../electric-private/designer-date').
  'data_dir' => __DIR__ . '/{dd}',
  // Cheie internă pentru linkuri semnate. Nu o schimba după ce site-ul e folosit.
  'secret' => '{secrets.token_hex(32)}',
  // Gol = SQLite (fișier în data_dir). Pentru MySQL: 'mysql:host=localhost;dbname=designer;charset=utf8mb4' + utilizator și parolă.
  'db' => '', 'db_user' => '', 'db_pass' => '',
];
""")
open(D+'/.htaccess','w').write("""# Designer de ambalaje — protecții
Options -Indexes
<FilesMatch "^(config\\.php|.*\\.sqlite.*|.*\\.log|\\.user\\.ini)$">
  Require all denied
</FilesMatch>
<IfModule mod_php.c>
  php_value post_max_size 64M
  php_value upload_max_filesize 64M
  php_value memory_limit 256M
</IfModule>
<IfModule mod_php8.c>
  php_value post_max_size 64M
  php_value upload_max_filesize 64M
  php_value memory_limit 256M
</IfModule>
<IfModule mod_headers.c>
  <FilesMatch "\\.(webp|png)$">
    Header set Cache-Control "public, max-age=2592000"
  </FilesMatch>
</IfModule>
""")
open(D+'/.user.ini','w').write("post_max_size = 64M\nupload_max_filesize = 64M\nmemory_limit = 256M\nmax_execution_time = 90\n")
open(D+'/'+dd+'/.htaccess','w').write("Require all denied\nDeny from all\n")
open(D+'/'+dd+'/index.html','w').write('')
shutil.copy(R+'/server/CITESTE-MA.txt', D+'/CITESTE-MA.txt')
z = R+'/dist/designer-ambalaje-v3.0.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zf:
  for root,_,files in os.walk(R+'/dist/htdocs-root'):
    pass
  for root,_,files in os.walk(D):
    for f in files:
      p=os.path.join(root,f); zf.write(p, 'htdocs/designer-ambalaje/'+os.path.relpath(p, D))
print(z, os.path.getsize(z), 'parola', pw)
