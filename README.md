# Ambalab · designerul de ambalaje Electric SRL (v3.6)

Editor online în care clientul își personalizează ambalaje flexibile (plic de curierat, sacoșă maieu, sacoșă banană,
sac, sac menajer simplu, sac menajer cu șnur, colțar fast-food, folie la rolă): pune logo-ul, vede randarea realistă și prețul final, semnează online bunul de tipar
și plătește (card, ordin de plată cu proformă sau, pentru distribuitori, la termen). Distribuitorii și echipa de
vânzări Electric își țin clienții și proiectele în cont și trimit bunul de tipar clientului final la aprobare.

## Ce e nou în v3.6

- **Același design pe mai multe ambalaje, într-o singură comandă** (`src/d7b_cart.js`, „ACELAȘI DESIGN PE MAI MULTE
  AMBALAJE”): grafica se face o dată. Din panoul produsului („Același design pe mai multe ambalaje”, sub mărime), de la
  ultimul pas al șablonului sau din fereastra de după „Adaugă în coș”, clientul bifează mărimile și celelalte ambalaje
  (de ex. trei mărimi de sacoșe și un colțar), cu cantitatea fiecăruia, și le pune în coș deodată. Designul se așază singur
  pe fiecare, proporțional cu zona de tipar, iar culoarea foliei trece și ea. Prețul din fereastră e estimat (clișeele
  scalate cu zona de tipar); în coș, fiecare produs are prețul lui exact; comanda pleacă o dată (o livrare, o plată).
  Produsele care nu pot lua designul (de ex. menajerii, tipăriți cu o culoare, față de un design în 4 culori) apar opriți,
  cu motivul, după limitele reale din administrare (`maxInks`).
- **Numai randările hiperrealiste ale atelierului**: toate cele 7.000 de poze și, nou, cele 1.000 ale foliei la rolă
  (`assets/foto/A2-FL-*.webp`, randate cu motorul atelierului: desenate la 1.536 px și micșorate la 384 px, ca celelalte).
  În artifact (cel mult 512 fișiere într-o versiune), pozele vin câte 24, pe domenii, în pachete JSON (`out/fp/`, publicate ca `assets/fp/`, făcute de
  `tools/fotopack.js`; `build.py artifact` le face dacă lipsesc, `--pack` le reface); galeria „Recomandate” arată câte 12
  din același domeniu, în ordinea pachetelor. Pe site rămân fișierele separate. Pozele mari (previzualizarea, editorul,
  „Același design pe celelalte ambalaje”) se desenează de două ori mai mari și se micșorează, ca randările atelierului:
  fără zimți și fără zgomot. `tools/fotoset.py` și `tools/foto-artifact.txt` (poze parțiale) nu mai sunt necesare.
- **Literele ca în randări**: textele motorului devin contururi cu aceleași fonturi și aceleași forme obligatorii de
  litere ca în atelier (`abOutline`, `src/d7r_real.js`; Fraunces cu formele lui pentru h, m, n, s, ș). Textele din editor
  transformate în contururi (fotografia designului, bunul de tipar, clișeele) folosesc fonturile din motor, iar chenarul
  literelor se desenează sub ele (înainte acoperea numele și sloganul).
- **Editorul în fotografie**: când clientul intră dintr-un șablon, vede ambalajul ca în poze (scena șablonului, folia
  aleasă); fiecare schimbare din pași se vede pe fotografie. „Desen” (sau un clic pe fotografie) arată planșa pe care
  muți și mărești elementele.
- **Folia cu numele culorii ei**: „Mentă”, „Roz pudrat”, „Vișiniu”… (`FILMPAL`, `filmHexName`, `src/d1_config.js`), fără
  „folie colorată la comandă” sau „Altă culoare #HEX”. Pe alt produs folia rămâne aceeași (`filmCarry`, `src/d9_main.js`):
  aceeași culoare dacă produsul o are, altfel aceeași nuanță, iar dacă produsul nu are nuanțe la alegere, cea mai apropiată
  culoare standard.
- **Prima pagină cu randări reale** (`assets/home/`, din motorul atelierului): sus, același design pe patru ambalaje;
  „Ce vrei să personalizezi?” duce la șabloanele produsului; „Pornește de la un șablon” și domeniile, cu randări.
  Imaginile de dinainte (macheta din ian. 2027) nu se mai folosesc.
- **Fără colecția de sigle desenate** („Micul nor”, „Mica planetă”…): e oprită din oficiu (`CFG.tpl.off`), se poate porni
  din Administrare → Șabloane. Domeniile și ideile fără niciun șablon nu mai apar.
- **v3.6.1**: pe telefon, sus, două poze lângă titlu (căutarea și butonul rămân libere; măsurat la 360–430 px,
  `tools/homeimg.py`); previzualizarea unui șablon se închide când clientul trece pe alt ecran (Înapoi, un link),
  în loc să rămână deschisă peste el.

## Ce e nou în v3.5

- **Fotografiile șabloanelor**: cele 7.000 de șabloane ilustrate (plicuri, maiou, banană, saci, menajeri, cu șnur, colțare)
  au poza lor „în context” (`assets/foto/<cod>.webp`, 384 px, din loturile atelierului Ambalab; arhivele rămân în afara
  depozitului). Galeria arată fotografiile; când clientul își scrie numele firmei, fotografiile se desenează din nou, pe
  loc, cu numele lui tipărit pe ambalaj (doar cele de pe ecran, pe rând). Butonul „Desen” arată desenele vectoriale.
  (v3.6: în artifact toate, în pachete; vezi mai sus.) Pe site se urcă toate.
- **Previzualizarea realistă la rezoluție mare**: motorul foto al atelierului (`src/vendor/photo.js`, texturile în
  `assets/foto/textures.js`, ~6 MB, încărcate o singură dată, la prima poză mare) desenează în browser ambalajul în mână
  sau în magazin („În realitate”), pe masă sau ca desen, până la 1.254 px, cu numele clientului și pe oricare alt produs
  („Același design pe celelalte ambalaje”). Tot el fotografiază designul din editor: Previzualizare → În realitate / Pe masă.
- **Idei pentru fiecare afacere** (prima pagină): 52 de tipuri de afaceri în 9 grupe, fiecare cu fotografia unui șablon
  real, numărul de șabloane și ambalajele pe care le are; cardul deschide galeria pe afacere, creionul pune șablonul în
  editor. Se editează din Administrare → Șabloane → Prima pagină (`CFG.home.ideas`, grupele în `CFG.home.igrp`).
- **Magazine de bricolaj** în loc de „Construcții” (domeniile din motor se afișează prin `SECREN`, `src/d4t_tpl.js`).
- **Șablonul, pas cu pas** (`src/d7s_pasi.js`): numele firmei, sloganul, ilustrația (cu desenele alături), culorile,
  scrisul și așezarea, versoul; fiecare alegere apare imediat pe ambalaj. La final: mărimea și cantitatea, fotografia,
  comanda. „Toate opțiunile deodată” arată formularul întreg. Pe telefon, foaia se deschide singură la pasul 1.
- **SEO și rețele sociale**: titlu, descriere, Open Graph / Twitter cu imaginea `assets/social/og.jpg` (1200×630),
  iconițe și manifest, date structurate (Organization, WebSite, WebApplication); titlul paginii urmează ecranul.
  Pe server: `index.php` (adresa completă a site-ului în etichete), paginile reale `afaceri.php` și `afaceri.php?a=…`
  (ideile de afaceri, cu șabloanele lor și imaginea lor de previzualizare din `assets/social/idei/`), `sablon.php?id=…`
  (linkul de trimis al unui șablon: fotografia pe Facebook / WhatsApp, apoi designerul cu șablonul deschis),
  `sitemap.xml`, `robots.txt`. Linkuri directe în aplicație: `#sablon-A2-SB-0004`, `#idee-brutarii`.
- Imaginile de previzualizare și iconițele se regenerează cu `python3 tools/social.py`; indexul șabloanelor pentru
  paginile publice (`api/seo-index.json`) îl face `package.py` (`tools/seoindex.js`).

## Ce e nou în v3.4

- **Prima pagină după macheta Ambalab** (telefon și calculator): antetul cu sigla Ambalab (sacoșa zâmbăreață, vector în
  `src/logo.svg`), meniul „Ambalaje”, „Șabloane”, „Cum funcționează”, „Proiectele mele”, „Contul meu”; sus „Tu îl creezi.
  Noi îl fabricăm.” peste fundalul cu ambalaje, căutarea după afacere și cele două butoane; apoi „Ce vrei să personalizezi?”
  (cele 8 produse cu poze) și „Pornește de la un șablon” (categoriile de afaceri cu poze, inimă și creion).
- Pozele (`assets/home/`) sunt decupate din macheta primită, fără textele ei, și mărite de 4 ori cu Real-ESRGAN;
  macheta rămâne în afara depozitului. Pe telefon se folosesc pozele din macheta de telefon.
- **Violetul Ambalab** pe tot site-ul (variabilele din `src/style.css`), titlurile în Rubik (inclus în pagină, SIL OFL:
  `assets/fonts/OFL-Rubik.txt`).
- **Categoriile** (`CFG.home`, din Administrare → Șabloane → Prima pagină): numele, produsul, domeniile, șablonul pe care îl
  pune creionul (sau automat, după culoarea foliei), afișarea pe telefon, ordinea; textele de sus. Cardul deschide galeria
  pe categorie; creionul pune șablonul direct în editor; inima îl salvează la **Favorite** (pe dispozitiv).
- **Căutarea** găsește fără diacritice și după rădăcina cuvântului („brutarie” → Brutării) și deschide galeria pe
  produsul cu cele mai multe rezultate. Galeria se numește acum **Șabloane** (`#sabloane`; `#modele` merge în continuare).

## Ce e nou în v3.3

- **Galeria de modele** (`#modele`, secțiunea „Pornește de la un model” de pe prima pagină și unealta Modele din editor):
  modelele ilustrate ale motorului Ambalab2 (`src/vendor/ambalab2.js`, 8 familii × 1.000; desenele identice, cu alt nume,
  apar o singură dată) și cele 600 de sigle într-o culoare sau două (`assets/tpl/c0…c5.js`: gzip în base64, încărcate la cerere).
  Pe produse, pe 10 grupe de domenii, pe numărul de culori și pe tip; numele și sloganul clientului apar pe toate
  modelele ilustrate. Apar doar modelele care se pot tipări pe produs (culori pe față ≤ maximul din administrare).
- **Modelul în editor**: se desface în elemente vectoriale (texte editabile, ilustrație, cadru), cu cernelurile
  potrivite (culorile foliei devin „fără cerneală”); panoul „Modelul ales” regenerează numele, sloganul, textul mic,
  fontul, compoziția, ilustrația și culorile în același loc; versoul modelului, sigla clientului în locul ilustrației.
- **Generatorul de siglă**: nume + slogan + domeniu → 12 propuneri desenate, puse pe ambalaj ca elemente editabile.
- **Colțare**: 20–90 µm din 5 în 5, standard 30 µm; sub grosimea standard prețul pe kg crește cu suplimentul pentru
  folie subțire (Administrare → Produse, pe fiecare produs: grosime standard și lei/kg la fiecare 5 µm; valoare de test).
- **Administrare → Modele**: galeria pornită/oprită, colecțiile pe produs, coduri ascunse și modelele Electric încărcate
  ca SVG (curățat pe server: fără scripturi, imagini, stiluri sau legături externe).
- Datele modelelor se refac din materialele primite cu `python3 tools/tpl_build.py <arhiva.zip> <colectii.html>`;
  arhiva și fișierul HTML rămân în afara depozitului. Fonturile din motor sunt sub SIL OFL (`src/vendor/licente-fonturi.txt`).

## Ce e nou în v3.2

- Temă nouă, compactă: antet de 46 px cu sigla Electric și sigla Ambalab (semn vectorial + nume, în `brand/`:
  SVG cu textul în contururi, PNG, variantă albă pe roșu). Prima pagină: scena cu toate cele 8 ambalaje pe fundalul
  cald al pozelor Electric, catalogul în 4 coloane (2 pe telefon), pașii comenzii, fabrica și gama Electric cu pozele
  de pe bagstodoor.ro (`assets/ph/`).
- Produse noi: **colțar fast-food** (10 mărimi uzuale 140–250 mm și colțarul lung 110×240, MDPE/HDPE/LDPE, grosime
  minimă pe mărime după ce se găsește pe piață, tabel cu gramaje) și **folie la rolă** (la kg, minim 600 kg, trepte
  600/1.000/1.600/2.000/5.000 kg, preț informativ pe metru liniar). „Sac plat” se numește acum „Sac”.
- Plicul: se tipărește și pe exteriorul clapetei (pe verso, clapeta face parte din spate, aceeași culoare și același
  relief); culoarea se alege separat la exterior și la interior.
- Fișa tehnică nu se mai descarcă din catalog sau din previzualizare: intră în PDF-ul bunului de tipar, la final.
- Toleranța de cantitate ±8% apare peste tot (preț, coș, comandă, fișă, bun de tipar, e-mailuri); reducerea pentru
  cantitatea livrată în plus se setează în Administrare → Prețuri → Politica de prețuri.
- Politica de prețuri: reducere generală (campanie) și reduceri pe trepte de cantitate pe fiecare produs, peste
  prețurile calculate din materia primă și costuri; grilă culori × cantități în administrare, recalculată singură.

## Ce e nou în v3.1

- Identitatea Electric: sigla roșie în stânga, roșul pentru acțiuni, antet de 52 px (50 px pe telefon), spații mai mici.
  Numele configuratorului: **Ambalab** (căutare pe web fără rezultate în România; înainte de folosire comercială
  verificați marca la OSIM/EUIPO și domeniul).
- Prima pagină refăcută ca site de producător: scenă cu toată familia de ambalaje (randări reale, mărci inventate care se
  schimbă încet; fără mișcare la „reduce motion”), tipurile de ambalaje, cum se comandă, fabrica, restul gamei Electric
  (cu legături spre electricsrl.ro și doze.electricsrl.ro) și un îndemn final. Din editor se revine din siglă sau din „Acasă”.
- Proiectele: nu se mai creează la simpla deschidere a unui ambalaj, ci la prima modificare reală, iar numărul se cere
  la nevoie. Fără cont nu există „Proiectele mele” (lucrul rămâne în browser până la comandă); după o comandă apare
  „Comenzile mele”.
- Plicul se arată mereu deschis, ca în desenele tehnice Electric: deasupra feței, clapeta cu interiorul foliei și banda
  adezivă albă. Toate ambalajele stau centrate pe masă.
- Zona de tipar: o linie punctată fină în locul benzilor roșii. Randările au mult mai puține boțituri, iar pliurile
  laterale ale maieului se văd natural (treaptă moale și muchie fină la pliu/2 de margine).
- Sacul menajer cu șnur e un produs separat de sacul menajer simplu (proiectele vechi cu șnur trec automat).
- Fișa tehnică (d6b_sheet.js): desenul cotat ca pe platforma de catalog Electric (cote roșii ISO 129, pliuri punctate,
  secțiunea gurii în M, suduri ca linie dublă, clapeta cu banda adezivă, șnurul prin decupaj, grosimea), cu grafica reală.
  Apare în previzualizare („Fișă tehnică”) și pe fiecare card din catalog; se descarcă în PDF.
- Tipar continuu (în linie), până la o culoare: alt preț (CFG.inline, editabil în administrare → Prețuri); sacii menajeri
  merg direct pe tipar continuu, într-o culoare. Valorile livrate sunt de test până la tarifele reale.
- Sigla Bags to Door din chenar: cea oficială, de pe bagstodoor.ro.
- Mutarea designului pe alt produs sau altă mărime îl scalează proporțional cu zona de tipar (aceleași margini în
  procente); înapoi pe primul ambalaj revine exact cum era.
- Coșul (d7b_cart.js): în panoul produsului se bifează mărimi în plus; „Adaugă în coș” pune fiecare mărime cu designul
  scalat proporțional; „Pune același design și pe…” trece editorul pe alt produs. Pagina Coș are cantitatea și prețul pe
  fiecare rând. Finalizarea: datele și livrarea o dată, câte un bun de tipar pe produs (aprobat cu aceeași semnătură),
  o singură plată. Pe server, comenzile din coș formează un grup (`/groups`, `/groups/{id}/close`, `/groups/{id}/pay`):
  transportul se calculează o dată, pentru toată greutatea, pe prima comandă; e-mailurile pleacă la închidere; plata cu
  cardul e una singură (Stripe: o sesiune cu câte un rând pe comandă; BT iPay: o plată cu totalul), iar la confirmare
  fiecare comandă se marchează plătită. Codurile de reducere se folosesc doar la comenzile cu un singur produs.

## Structura

| Cale | Ce conține |
|---|---|
| `src/shell.html`, `src/style.css`, `src/fonts.css` | pagina, sistemul vizual „Atelier grafic” (DM Sans, Space Grotesk) pentru desktop, tabletă și telefon |
| `src/d1_config.js` | produsele, materialele, culorile, parametrii impliciți |
| `src/d2_stage.js` | scena editorului (Fabric.js), încadrarea, zoom, rigle, gesturi |
| `src/d3_tools.js`, `src/d5_upload.js` | unelte de design, modelul de pornire, încărcarea logo-ului (PNG, JPG, SVG, PDF, AI) și separarea pe culori |
| `src/d4_mock.js`, `src/d4f_film.js` | randările: relieful foliei, lumina de studio, imprimarea care urmează relieful |
| `src/d4t_tpl.js`, `src/d7t_gal.js`, `src/vendor/` | șabloanele: catalogul, desenul pe ambalaj, importul editabil și regenerarea; galeria, favoritele, previzualizarea, generatorul de siglă |
| `src/d7h_home.js`, `src/logo.svg`, `assets/home/` | prima pagină: titlul, căutarea, produsele, categoriile de șabloane, ideile de afaceri, meniul Ambalaje; sigla Ambalab; pozele din machetă |
| `src/d7r_real.js`, `src/vendor/photo.js`, `assets/foto/` | fotografiile șabloanelor și motorul foto (previzualizarea realistă, fotografia designului din editor) |
| `src/d7s_pasi.js` | șablonul pas cu pas, în editor |
| `server/seo/`, `assets/social/` | paginile publice pentru motoare de căutare și rețele sociale; imaginile de previzualizare, iconițele |
| `src/d6_price.js` | clișeele, verificările de tipar, calculul de preț (identic cu serverul) |
| `src/d7_ui.js`, `src/d9_main.js` | panourile, bunul de tipar (ecran și PDF vectorial), comanda, clienții, aprobarea externă, evenimentele |
| `src/d8_api.js` | legătura cu serverul (sau, fără server, varianta demonstrativă), salvarea cu stări și conflicte |
| `server/api/` | API PHP 8 + SQLite/MySQL: prețuri, proiecte, bun de tipar pe revizii, comenzi, plăți Stripe / BT iPay, FAN Courier, e-mailuri |
| `server/api/migrate.php` | migrările numerotate ale bazei de date, cu copie de siguranță înainte |
| `server/api/orgs.php` | utilizatori și roluri, clienți și portofolii, aprobări externe, istoric, repetarea comenzilor |
| `server/api/commerce.php`, `proofs.php` | coduri, distribuitori, plăți; reviziile bunului de tipar și coada de clișee |
| `server/admin/` | administrarea: comenzi, cereri de ofertă, produse, prețuri, coduri, distribuitori, utilizatori, clienți, aprobări, setări |
| `tools/` | construire (`build.py`, `package.py`), testele automate (`t1.py` … `t18.py`), `diagnostic.py`, `matrix.py`, `axe.py` |

## Construire

```bash
npm install                       # dependențele fixate în package.json (Fabric.js, jsPDF, svg2pdf.js, pdf.js, axe-core …)
python3 tools/build.py            # out/index.html: varianta demonstrativă, fără server
python3 tools/package.py          # dist/designer-ambalaje + dist/designer-ambalaje-v3.6.zip, gata de urcat pe server
python3 tools/social.py           # (doar la nevoie) imaginile de previzualizare și iconițele din assets/social/
```

Instalarea pe server, actualizarea de la v2.0 (cu copia de siguranță și revenirea) și ce e nou sunt în `server/CITESTE-MA.txt`.

## Teste

Au nevoie de Chrome sau Chromium, Playwright pentru Python și PHP 8.1+ (cu pdo_sqlite). Toate rulează local, pe copii
separate ale pachetului, cu baze de date noi și e-mail simulat; nu trimit nimic în afară.

| Test | Ce verifică |
|---|---|
| `t1`–`t12`, `t14` | editorul, produsele, verso, logo, randări, prețul identic pagină–server, telefonul |
| `t13` | cap-coadă pe serverul PHP: cod de reducere, OP cu proformă, distribuitor cu plată la termen |
| `t15` | bunul de tipar pe revizii, semnătura, plata doar cu revizia semnată, coada de clișee, creditul la termen |
| `t16` | 300 dpi pe valoarea exactă, plicul doar coextrudat, cerințele de fișier din configurare |
| `t17` | etapa 3 pe server: izolare între organizații și vânzători, portofolii cu istoric, aprobări (revizie, expirare, retragere, decizie unică), cod de o folosință sub comenzi simultane, migrarea unei baze v2.0 |
| `t18` | etapa 3 în pagină: cont, clienți, proiect pentru client, trimiterea la aprobare, pagina clientului final fără prețuri |
| `t19` | același proiect dă aceleași clișee și același preț pe telefon, tabletă și desktop |
| `t20` | verso: acordul cu diferența de preț, „Renunț” fără efect, ascunderea fără pierderea elementelor |
| `t26` | galeria de modele, filtrele, numele clientului, deschiderea în editor, regenerarea, generatorul de siglă, colțarele 20–90 µm |
| `t27` | prima pagină după machetă: titlul, căutarea, produsele, categoriile, creionul, favoritele, meniurile, telefonul, fără derulare laterală |
| `t28` | fotografiile șabloanelor, previzualizarea realistă, ideile de afaceri, șablonul pas cu pas, linkurile directe, titlurile, fotografia designului (pe varianta artifact, servită local) |
| `t21` | intrarea din campanie (produs, tiraj, mărime) și cererea de ofertă sub minim |
| `t22` | bunul de tipar în PDF comparat cu editorul și cu clișeele, pe fiecare familie, pe față și pe ambele fețe |
| `t23` | formularul de comandă: textul rămâne, cursorul la primul câmp greșit, mesaj la fiecare câmp marcat |
| `t24` | coșul în pagină: mărimi în plus scalate proporțional, același design pe alt produs, pagina Coș, o finalizare, o plată |
| `t25` | coșul pe server: grupul, transportul o dată pe toată greutatea, e-mailurile la închidere, plata prin OP |
| `diagnostic.py` | suita de reproducere a defectelor din auditul de interfață |
| `matrix.py`, `axe.py` | capturi și măsurători la 13 dimensiuni de ecran; verificarea automată de accesibilitate (WCAG 2.2 A/AA) |

```bash
python3 tools/t17.py
python3 tools/matrix.py /tmp/capturi      # capturile rămân în afara depozitului
python3 tools/axe.py /tmp/axe.json
```
