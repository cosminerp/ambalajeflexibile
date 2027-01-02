import os as _os
ROOT = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import os, shutil, subprocess, secrets, json, zipfile
R=ROOT; D=R+'/dist/designer-ambalaje'
subprocess.run(['node', R+'/tools/defjson.js', R+'/server/api/config.default.json'], check=True)
for m in ['site','embed']: subprocess.run(['python3', R+'/tools/build.py', m], check=True)
if os.path.exists(R+'/dist'): shutil.rmtree(R+'/dist')
os.makedirs(D+'/assets'); os.makedirs(D+'/api'); os.makedirs(D+'/admin'); dd='data-'+secrets.token_hex(6); os.makedirs(D+'/'+dd)
# v3.5: prima pagină prin index.php (adresa completă a site-ului în etichetele SEO / rețele sociale și linkurile către ideile de afaceri);
# index.html rămâne pentru serverele fără PHP la rădăcină: fără canonical / og:url, cu adrese relative
import re
def _static(h):
    h = re.sub(r'<link rel="canonical" href="\{\{SITE\}\}">\n?', '', h); h = re.sub(r'<meta property="og:url" content="\{\{SITE\}\}">\n?', '', h)
    return h.replace('{{SITE}}', '')
site = open(R+'/out/site.html').read()
open(D+'/index.tpl.html','w').write(site)
_def = json.load(open(R+'/server/api/config.default.json'))
_links = ''.join(f'<a href="afaceri.php?a={c["id"][2:] if c["id"].startswith("i-") else c["id"]}" data-hcat="{c["id"]}">{c["n"]}</a>' for c in _def['home']['ideas'] if c.get('on', 1))
open(D+'/index.html','w').write(_static(site).replace('<!--SEO-IDEI-->', f'<nav class="ef-idei" aria-label="Idei de afaceri"><h4>Ambalaje personalizate pentru</h4><p>{_links}<a href="afaceri.php">Toate ideile de afaceri</a></p></nav>'))
open(D+'/embed.html','w').write(_static(open(R+'/out/embed.html').read()))
for f in ['seo.php','index.php','afaceri.php','sablon.php','sitemap.php','robots.php','manifest.webmanifest']: shutil.copy(R+'/server/seo/'+f, D+'/'+f)
shutil.rmtree(D+'/assets'); shutil.copytree(R+'/assets', D+'/assets', ignore=shutil.ignore_patterns('*.json'))
shutil.copy(R+'/src/cartus.js', D+'/assets/cartus.js'); shutil.copy(R+'/server/assets/cartus-admin.js', D+'/assets/cartus-admin.js')
for f in ['index.php','lib.php','commerce.php','proofs.php','migrate.php','orgs.php','cron.php','config.default.json']: shutil.copy(R+'/server/api/'+f, D+'/api/'+f)
subprocess.run(['node', R+'/tools/seoindex.js', D+'/api/seo-index.json'], check=True)   # șabloanele cu fotografie, pentru paginile publice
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
DirectoryIndex index.php index.html
<FilesMatch "^(config\\.php|seo\\.php|index\\.tpl\\.html|.*\\.sqlite.*|.*\\.log|\\.user\\.ini)$">
  Require all denied
</FilesMatch>
# v3.5: robots.txt și sitemap.xml generate (adresa completă a site-ului, ideile de afaceri din administrare)
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteRule ^robots\\.txt$ robots.php [L]
  RewriteRule ^sitemap\\.xml$ sitemap.php [L]
</IfModule>
AddType application/manifest+json .webmanifest
AddType image/webp .webp
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/plain text/xml application/xml application/javascript text/javascript application/json application/manifest+json image/svg+xml
</IfModule>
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
  <FilesMatch "\\.(webp|png|jpg|svg|woff2|ttf|js)$">
    Header set Cache-Control "public, max-age=2592000"
  </FilesMatch>
</IfModule>
""")
open(D+'/.user.ini','w').write("post_max_size = 64M\nupload_max_filesize = 64M\nmemory_limit = 256M\nmax_execution_time = 90\n")
open(D+'/'+dd+'/.htaccess','w').write("Require all denied\nDeny from all\n")
open(D+'/'+dd+'/index.html','w').write('')
shutil.copy(R+'/server/CITESTE-MA.txt', D+'/CITESTE-MA.txt')
z = R+'/dist/designer-ambalaje-v3.5.zip'
with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as zf:
  for root,_,files in os.walk(R+'/dist/htdocs-root'):
    pass
  for root,_,files in os.walk(D):
    for f in files:
      p=os.path.join(root,f); zf.write(p, 'htdocs/designer-ambalaje/'+os.path.relpath(p, D))
print(z, os.path.getsize(z), 'parola', pw)
