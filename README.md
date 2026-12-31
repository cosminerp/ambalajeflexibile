# Designer de ambalaje · Electric SRL (v2.0)

Editor online în care clientul își personalizează ambalaje flexibile (plic de curierat, sacoșă maieu, sacoșă banană,
sac, sac menajer, folie la rolă): pune logo-ul, vede randarea realistă și prețul final, semnează online bunul de tipar
și plătește (card, ordin de plată cu proformă sau, pentru distribuitori, la termen).

## Structura

| Cale | Ce conține |
|---|---|
| `src/shell.html`, `src/style.css` | pagina și stilul (un singur sistem vizual, desktop, tabletă și telefon) |
| `src/d1_config.js` | produsele, materialele, culorile, parametrii impliciți |
| `src/d2_stage.js` | scena editorului (Fabric.js), zoom, legenda, straturile realiste |
| `src/d3_tools.js`, `src/d5_upload.js` | unelte de design, încărcarea logo-ului (PNG, JPG, SVG, PDF, AI) și separarea pe culori |
| `src/d4_mock.js`, `src/d4f_film.js` | randările: relieful foliei, lumina de studio, imprimarea care urmează relieful |
| `src/d6_price.js` | clișeele, verificările de tipar, calculul de preț (identic cu serverul) |
| `src/d7_ui.js`, `src/d9_main.js` | panourile, finalizarea comenzii, proforma, contul de distribuitor, evenimentele |
| `src/d8_api.js` | legătura cu serverul (sau, fără server, varianta demonstrativă) |
| `server/api/` | API PHP 8 + SQLite/MySQL: prețuri, proiecte, comenzi, plăți Stripe / BT iPay, FAN Courier, e-mailuri |
| `server/api/commerce.php` | coduri de reducere și de recomandare, distribuitori, metode de plată |
| `server/admin/` | administrarea: comenzi, produse, prețuri și formule, coduri, distribuitori, chenar, setări |
| `tools/` | construire (`build.py`, `package.py`) și testele automate (`t1.py` … `t13.py`) |

## Construire

```bash
npm install --no-save fabric@5.3.0 imagetracerjs@1.2.6 qrcode-generator@1.4.4 opentype.js@1.3.4 jspdf@2.5.1 pdfjs-dist@3.11.174
python3 tools/build.py            # out/index.html: varianta demonstrativă, fără server
python3 tools/package.py          # dist/designer-ambalaje + dist/designer-ambalaje-v2.0.zip, gata de urcat pe server
```

Instalarea pe server și ce e nou sunt descrise în `server/CITESTE-MA.txt`.

## Teste

`python3 tools/t7.py` (același preț pe server și în pagină), `t13.py` (cod de reducere, OP cu proformă, distribuitor cu
plată la termen, cap-coadă pe serverul PHP), `t12.py` (logo-ul își păstrează mărimea între produse), `t3.py` (fluxul de
pe telefon), plus `t1`–`t11`. Au nevoie de Chrome, Playwright și PHP 8.
