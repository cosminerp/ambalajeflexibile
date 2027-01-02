{
/* ============ ELECTRIC · DESIGNER DE AMBALAJE ============
   Configurație implicită. Pe server, prețurile și parametrii vin din administrare (/api/config + /api/quote). */
const ROOT = document.getElementById('eld');
const DEF = {
  v: 5,
  vat: 21,
  btdPct: 5,              // reducere dacă acceptă sigla Bags to Door + www.bagstodoor.ro pe ambalaj
  inks: [
    {id:'negru',n:'Negru',hex:'#1d1d1b',ref:'Black C'},
    {id:'alb',n:'Alb opac',hex:'#ffffff',ref:'Alb opac'},
    {id:'rosu',n:'Roșu',hex:'#e30613',ref:'485 C'},
    {id:'bordo',n:'Bordo',hex:'#8a1538',ref:'201 C'},
    {id:'portocaliu',n:'Portocaliu',hex:'#f39200',ref:'1495 C'},
    {id:'galben',n:'Galben',hex:'#ffd500',ref:'109 C'},
    {id:'verde',n:'Verde',hex:'#009640',ref:'355 C'},
    {id:'verdei',n:'Verde închis',hex:'#1e5631',ref:'350 C'},
    {id:'lime',n:'Verde lime',hex:'#97c11f',ref:'376 C'},
    {id:'turcoaz',n:'Turcoaz',hex:'#00a19a',ref:'326 C'},
    {id:'albastru',n:'Albastru',hex:'#0069b4',ref:'2935 C'},
    {id:'bleumarin',n:'Bleumarin',hex:'#1d2a7c',ref:'2736 C'},
    {id:'violet',n:'Violet',hex:'#5b2a86',ref:'2617 C'},
    {id:'lila',n:'Lila',hex:'#b38be8',ref:'2577 C'},
    {id:'roz',n:'Roz',hex:'#e5007d',ref:'Rhodamine Red C'},
    {id:'maro',n:'Maro',hex:'#6b4226',ref:'4625 C'},
    {id:'gri',n:'Gri',hex:'#8a8d8f',ref:'Cool Gray 8 C'},
    {id:'auriu',n:'Auriu',hex:'#b08d3a',ref:'871 C'},
    {id:'cyan',n:'Cyan proces',hex:'#009fe3',ref:'Process Cyan',proc:1},
    {id:'magenta',n:'Magenta proces',hex:'#e6007e',ref:'Process Magenta',proc:1},
    {id:'yellow',n:'Galben proces',hex:'#ffed00',ref:'Process Yellow',proc:1}
  ],
  /* culorile foliei, ca pe bagstodoor.ro; hex = culoarea afișată în listă, rhex = nuanța din randare (folia neagră reală arată gri-închis) */
  films: {
    alb:{n:'Alb',hex:'#ffffff',rhex:'#fbfbfa'},
    galben:{n:'Galben',hex:'#f5c518',col:1},
    rosu:{n:'Roșu',hex:'#d62828',col:1},
    albastru:{n:'Albastru',hex:'#1f6fd1',col:1},
    verde:{n:'Verde',hex:'#2a9d4b',col:1},
    mov:{n:'Mov',hex:'#7b3fb3',col:1},
    negru:{n:'Negru',hex:'#111111',rhex:'#2e2e30',col:1},
    transparent:{n:'Transparent',hex:'#eef3f5',tr:1},
    custom:{n:'Altă culoare',hex:'#ff7a00',col:1,custom:1},
    /* nuanțe din versiuni mai vechi: rămân doar ca proiectele salvate să se deschidă la fel */
    natur:{n:'Natur',hex:'#eef0ea',tr:1,old:1}, portocaliu:{n:'Portocaliu',hex:'#f47c2c',col:1,old:1}, roz:{n:'Roz',hex:'#f2a7c3',col:1,old:1},
    lila:{n:'Lila',hex:'#c3a3f0',col:1,old:1}, bleu:{n:'Bleu',hex:'#9fd0f5',col:1,old:1}, menta:{n:'Mentă',hex:'#a9e3c2',col:1,old:1}, gri:{n:'Gri',hex:'#9ea2a6',col:1,old:1},
    albnegru:{n:'Alb, interior negru',hex:'#ffffff',rhex:'#f7f7f5',old:1}
  },
  /* plicul coextrudat iese de pe extruderul AB: 2 straturi. Se face doar așa: plicul alb are interiorul negru,
     plicurile colorate au interiorul alb (coexIn). Culoarea unui strat se vede puțin prin celălalt:
     albul peste negru iese alb-gri, interiorul alb al unui plic roșu iese alb-rozaliu (coexTint). */
  coexTint:0.10, darkL:0.12,

  /* g = gama: Virgin, Reciclat sau Compostabil; ric = cod de identificare a materialului (4 LDPE, 2 HDPE) */
  mats: {
    coex:{n:'LDPE coextrudat, 2 straturi',s:'LDPE coextrudat',g:'Virgin',dens:0.93,kg:10.4,ric:4,code:'LDPE',coex:1},
    rcoex:{n:'rLDPE coextrudat, 2 straturi',s:'rLDPE coextrudat',g:'Reciclat',dens:0.93,kg:8.7,ric:4,code:'LDPE',rec:70,coex:1},
    ldpe:{n:'LDPE',s:'LDPE',g:'Virgin',dens:0.92,kg:9.5,ric:4,code:'LDPE'},
    hdpe:{n:'HDPE',s:'HDPE',g:'Virgin',dens:0.95,kg:9.2,ric:2,code:'HDPE'},
    mdpe:{n:'MDPE',s:'MDPE',g:'Virgin',dens:0.935,kg:9.4,ric:4,code:'PE'},          // colțarele fast-food (ca pe bagstodoor.ro: MDPE virgin 30 µm)
    rldpe:{n:'rLDPE',s:'rLDPE',g:'Reciclat',dens:0.93,kg:7.2,ric:4,code:'LDPE',rec:80},
    rhdpe:{n:'rHDPE',s:'rHDPE',g:'Reciclat',dens:0.95,kg:7.0,ric:2,code:'HDPE',rec:80},
    comp:{n:'Compostabil EN 13432 (NU SUNT PLASTIC)',s:'Compostabil',g:'Compostabil',dens:1.25,kg:26,comp:1}
  },
  /* produse: denumiri și dimensiuni ca pe bagstodoor.ro. Grosimea se alege din 5 în 5 µm (implicit 50 µm).
     Gramajul se calculează din suprafața desfășurată: (lățime + 2×pliu) × lungime × grosime × 2 / 1.000.000 × densitate,
     minus ștanța (decupajul) la maieu. Dacă în administrare e trecut un gramaj (la 50 µm), acela anulează calculul. */
  products: {
    plic:{n:'Plic de curierat',sub:'Clapetă adezivă 50 mm, bandă permanentă',kind:'plic',flap:50,tape:{w:15,off:12},bg:'#ece2ff',ac:'#6f3fd1',
      sizes:[[180,255],[225,320],[240,350],[320,420],[350,450],[400,500],[450,550],[500,500],[500,700],[550,550],[550,770],[650,850],[800,1000]],
      mats:['coex','rcoex'],tMin:30,tMax:120,films:['alb','negru','galben','rosu','albastru','verde','mov','custom'],
      coexIn:{alb:'negru', '*':'alb'},          // plicul se face doar coextrudat (2 straturi): fără monostrat
      d:{size:3,mat:'coex',thick:50,film:'alb',filmIn:'negru'},conv:28,moq:5000,step:1000,tiers:[5000,10000,25000,50000,100000],maxInks:6,legal:0,btd:1,unit:'buc',wt:{}},
    maieu:{n:'Sacoșă tip Maieu',sub:'Mânere din pliurile laterale',kind:'maieu',die:12,handles:1,bg:'#d9f4e5',ac:'#1f8f4e',
      sizes:[[250,450,60],[280,500,70],[300,540,80],[320,600,90],[340,600,100],[380,700,140]],
      mats:['hdpe','ldpe','rldpe','rhdpe','comp'],tMin:10,tMax:120,films:['alb','galben','rosu','albastru','verde','mov','negru','transparent','custom'],
      d:{size:3,mat:'hdpe',thick:50,film:'alb'},conv:22,moq:10000,step:1000,tiers:[10000,25000,50000,100000,200000],maxInks:6,legal:1,btd:1,unit:'buc',wt:{}},
    banana:{n:'Sacoșă tip Banană',sub:'Mâner decupat',kind:'banana',die:0,handles:1,bg:'#fff1b8',ac:'#e09a00',
      sizes:[[250,350],[300,400],[350,450],[400,500],[450,500],[500,600]],
      mats:['ldpe','rldpe'],tMin:10,tMax:120,films:['alb','galben','rosu','albastru','verde','mov','negru','transparent','custom'],
      d:{size:3,mat:'ldpe',thick:50,film:'alb'},conv:30,moq:5000,step:1000,tiers:[5000,10000,25000,50000,100000],maxInks:6,legal:1,btd:1,unit:'buc',wt:{}},
    sac:{n:'Sac',sub:'Fără mânere, sudat la bază',kind:'sac',bg:'#d8ebff',ac:'#1d4fb8',
      sizes:[[300,400,0],[400,500,0],[500,600,0],[600,800,0],[700,1000,0]],
      mats:['ldpe','rldpe','hdpe','rhdpe'],tMin:15,tMax:150,films:['alb','galben','rosu','albastru','verde','mov','negru','transparent','custom'],
      d:{size:1,mat:'ldpe',thick:50,film:'alb'},conv:16,moq:10000,step:1000,tiers:[10000,25000,50000,100000,200000],maxInks:4,legal:0,btd:1,unit:'buc',wt:{}},
    /* sacii menajeri: două produse diferite (v3.1), simplu și cu șnur. Fiecare are o singură variantă, cu costul ei în plus
       (lei / 1.000 buc), editabil din administrare. Grosimile NU merg din 5 în 5 µm, ci dintr-o listă proprie, editabilă */
    menajer:{n:'Sac menajer simplu',sub:'Se leagă prin nod',kind:'menajer',inline:1,bg:'#eef3d2',ac:'#6c8a12',
      sizes:[[450,500,'20L'],[500,600,'35L'],[600,700,'60L'],[600,800,'60L'],[700,1100,'120L'],[900,1100,'160L'],[1100,1270,'240L']],
      vars:[{id:'simplu',n:'Simplu',sub:'se leagă prin nod',add:0}],
      thickList:[10,12,15,18,20,22,25,27,30,35,40],
      mats:['ldpe','rldpe','hdpe','rhdpe'],tMin:10,tMax:40,films:['alb','negru','albastru','galben','verde','rosu','mov','transparent','custom'],
      d:{size:2,mat:'rldpe',thick:25,film:'alb',var:'simplu'},conv:24,moq:10000,step:1000,tiers:[10000,25000,50000,100000,200000],maxInks:1,legal:0,btd:1,unit:'buc',wt:{}},
    snur:{n:'Sac menajer cu șnur',sub:'Șnur trecut prin tivul gurii',kind:'menajer',inline:1,hem:40,bg:'#eef3d2',ac:'#6c8a12',
      sizes:[[450,500,'20L'],[500,600,'35L'],[600,700,'60L'],[600,800,'60L'],[700,1100,'120L'],[900,1100,'160L'],[1100,1270,'240L']],
      vars:[{id:'snur',n:'Cu șnur',sub:'șnur trecut prin tivul gurii',add:8}],
      thickList:[10,12,15,18,20,22,25,27,30,35,40],
      mats:['ldpe','rldpe','hdpe','rhdpe'],tMin:10,tMax:40,films:['negru','alb','albastru','galben','verde','rosu','mov','transparent','custom'],
      d:{size:2,mat:'rldpe',thick:25,film:'negru',var:'snur'},conv:24,moq:10000,step:1000,tiers:[10000,25000,50000,100000,200000],maxInks:1,legal:0,btd:1,unit:'buc',wt:{}},
    /* colțarul fast-food (ian. 2027): pătrat din două straturi, închis pe două laturi (pliu în stânga, sudură jos) și deschis
       sus și în dreapta; ține shaorma, burgerul, wrapul. 10 mărimi uzuale 140–250 mm; Electric îl face din MDPE virgin 30 µm
       (190×190 alb și 200×200 negru pe bagstodoor.ro). Cantitățile și confecția sunt valori de TEST, de confirmat în administrare */
    coltar:{n:'Colțar fast-food',sub:'Pentru shaorma, burger și wrap; deschis pe două laturi',kind:'coltar',bg:'#fff1e6',ac:'#c2410c',
      /* 10 mărimi uzuale (cercetare ian. 2027: 16×16 döner, 18×18 și 19×19 shaorma în România, 20×20 Electric negru, 11×24 colțar lung).
         Grosimi (decizia Electric, ian. 2027): de la 20 µm la 90 µm, din 5 în 5; standard 30 µm (și 20 µm). Sub grosimea standard
         prețul pe kg crește cu suplimentul pentru folie subțire (thin: lei/kg la fiecare 5 µm sub ref), setat din administrare */
      sizes:[[140,140],[160,160],[170,170],[180,180],[190,190],[200,200],[210,210],[220,220],[250,250],[110,240]],
      mats:['mdpe','hdpe','ldpe'],tMin:20,tMax:90,thin:{ref:30,kg:0.6},films:['alb','negru','transparent','rosu','galben','albastru','verde','custom'],
      d:{size:4,mat:'mdpe',thick:30,film:'alb'},conv:9,moq:10000,step:1000,tiers:[10000,25000,50000,100000,200000],maxInks:6,legal:0,btd:0,unit:'buc',wt:{}},
    /* folia la rolă (al 7-lea produs, ian. 2027): se vinde doar la kg (minim 600 kg pe comandă), cu preț informativ pe metru liniar.
       Prețul depinde de numărul de culori și de treapta de cantitate (600 / 1.000 / 1.600 / 2.000 / 5.000 kg) */
    folie:{on:1,n:'Folie la rolă',sub:'Imprimată cu modelul tău, se vinde la kg',kind:'folie',bg:'#ffe1d6',ac:'#d7263d',
      sizes:[[300,400,'lățime 300mm'],[500,500,'lățime 500mm'],[800,600,'lățime 800mm'],[1000,700,'lățime 1.000mm'],[1300,800,'lățime 1.300mm']],
      mats:['ldpe','rldpe'],tMin:20,tMax:200,films:['transparent','alb','rosu','galben','albastru','verde','negru'],
      d:{size:1,mat:'ldpe',thick:50,film:'alb'},conv:0.4,moq:600,step:100,tiers:[600,1000,1600,2000,5000],maxInks:6,legal:0,btd:0,unit:'kg',wt:{}}
  },
  thickStep:5,
  /* tipar pe verso: formule separate (valori de test până primim formulele reale) */
  verso:{printInk:14, setupInk:90, fix:100, per1000:4},
  /* tipar continuu (în linie, pe extruder), până la o culoare: alt preț decât tiparul flexo separat. Sacii menajeri merg direct
     pe tipar continuu (produsele cu inline:1). Valori de TEST până primim tarifele reale: lei / 1.000 buc. și cost fix pe comandă */
  inline:{on:1, maxInks:1, per1000:8, setup:45},
  customFilmFix:0,        // folie în altă culoare decât cele standard: cost fix pe comandă (lei), se setează din administrare
  /* toleranța de cantitate la producție: livrăm cu până la ±pct% față de comandă. Diferența în minus se returnează,
     cantitatea în plus se facturează cu reducerea disc (%), setată din administrare (0 = „cu reducere”, fără procent) */
  tol:{pct:8, disc:0},
  /* politica de prețuri (ian. 2027): prețurile pleacă din materia primă și costuri și se leagă între ele; peste ele,
     reducerea generală (campanie) și reducerile pe trepte de cantitate ale fiecărui produs (tierDisc, aliniate cu tiers) */
  promo:{pct:0, label:''},
  printKg:1.2,
  /* galeria de modele: on = vizibilă; off = colecții ascunse pe produs („m:maieu”, „c:plic”); hide = coduri de model ascunse; own = modelele Electric încărcate din administrare */
  tpl:{on:1, off:['c:plic','c:maieu','c:banana','c:sac','c:menajer','c:snur'], hide:[], own:[]},   // v3.6: doar șabloanele randate de atelier; colecția de sigle desenate (c:) e oprită, se poate porni din administrare            // folia la rolă: tipar, lei pe kg pentru fiecare culoare (valoare de TEST până primim tariful real)
  /* prima pagină: textele de sus și categoriile din „Pornește de la un șablon” (din administrare: nume, produs, domenii, șablonul creionului,
     afișată pe telefon). Pozele categoriilor sunt în assets/home (c-<id> pe calculator, m-<id> pe telefon); fără poză, cardul arată șablonul pe ambalaj. */
  home:{h1a:'Tu îl creezi.', h1b:'Noi îl fabricăm.', sub:'Îl tipărim în fabrica noastră din Vrancea.', cats:[
    {id:'brutarie', n:'Brutărie', prod:'maieu', secs:['Brutării','Patiserii'], col:'#f5c21b', tk:'', m:1, on:1},
    {id:'florarie', n:'Florărie', prod:'banana', secs:['Florării','Flori și plante'], col:'#a6e3bf', tk:'', m:1, on:1},
    {id:'fastfood', n:'Fast-food', prod:'maieu', secs:['Restaurante rapide','Burgeri','Pizzerii','Pizza','Cartofi prăjiți','Cartofi','Tacos','Sandvișuri','Meniu mixt','Kebab','Rotiserii','Rotiserie'], col:'#141414', tk:'', m:1, on:1},
    {id:'online', n:'Magazin online', prod:'plic', secs:['Comerț online','Curierat urban','Livrare colete'], col:'#ff6a13', tk:'', m:1, on:1},
    {id:'bacanie', n:'Băcănie', prod:'maieu', secs:['Băcănii','Fructării','Aprozare','Magazine alimentare','Produse alimentare'], col:'#ffffff', tk:'', m:0, on:1},
    {id:'cofetarie', n:'Cofetărie', prod:'banana', secs:['Cofetării','Deserturi fine','Deserturi'], col:'#f6b3cf', tk:'', m:1, on:1},
    {id:'moda', n:'Modă', prod:'banana', secs:['Îmbrăcăminte','Încălțăminte','Modă italiană','Bijuterii'], col:'#10845a', tk:'', m:0, on:1},
    {id:'petshop', n:'Pet shop', prod:'maieu', secs:['Magazine pentru animale','Produse pentru animale'], col:'#f7cf1d', tk:'', m:0, on:1},
    {id:'productie', n:'Producție', prod:'folie', secs:[], col:'#ffffff', tk:'', m:0, on:1},
    {id:'salubritate', n:'Salubritate', prod:'menajer', secs:['Deșeuri mixte','Plastic și metal','Hârtie și carton','Colectare sticlă','Curățenie','Primării'], col:'#1d3fc4', tk:'', m:0, on:1},
    {id:'delicatese', n:'Delicatese', prod:'maieu', secs:['Magazine italiene','Măcelării','Lăptării','Pescării','Stupine','Ferme avicole'], col:'#fbf3e4', tk:'', m:0, on:1},
    {id:'constructii', n:'Magazine de bricolaj', prod:'banana', secs:['Magazine de bricolaj','Tâmplărie','Echipamente și unelte'], col:'#1d3fc4', tk:'', m:1, on:1},
    {id:'saormerie', n:'Șaormerie', prod:'coltar', secs:['Șaorma','Shaormerii','Kebab'], col:'#ffffff', tk:'', m:1, on:1},
    {id:'jucarii', n:'Jucării', prod:'banana', secs:['Jucării','Copii și jucării'], col:'#1fb8cf', tk:'', m:0, on:1},
    {id:'craciun', n:'Crăciun', prod:'banana', secs:['Crăciun','Sărbători de iarnă'], col:'#1c7a3e', tk:'', m:1, on:1}
  ],
  /* ideile de afaceri (prima pagină, „Idei pentru fiecare afacere”): grupa, produsul pentru poză, domeniile din galerie; tk = șablonul pozei (gol: ales automat) */
  igrp:['Pâine, dulciuri și cafea','Fast-food și restaurante','Alimentar și piață','Modă și frumusețe','Magazine și cadouri','Bricolaj, casă și grădină','Curierat și comerț online','Sărbători și evenimente','Curățenie și reciclare'],
  ideas:[
    {id:'i-brutarii', n:'Brutării', g:0, prod:'maieu', secs:['Brutării'], tk:'', on:1},
    {id:'i-patiserii', n:'Patiserii', g:0, prod:'banana', secs:['Patiserii'], tk:'', on:1},
    {id:'i-cofetarii', n:'Cofetării', g:0, prod:'banana', secs:['Cofetării','Deserturi fine','Deserturi'], tk:'', on:1},
    {id:'i-cafenele', n:'Cafenele', g:0, prod:'banana', secs:['Cafenele','Cafea de specialitate','Cafea și ceai','Ceaiuri'], tk:'', on:1},
    {id:'i-paste', n:'Ateliere de paste', g:0, prod:'maieu', secs:['Ateliere de paste'], tk:'', on:1},
    {id:'i-miere', n:'Miere și stupine', g:0, prod:'banana', secs:['Stupine'], tk:'', on:1},
    {id:'i-shaorma', n:'Shaormerii și kebab', g:1, prod:'coltar', secs:['Shaormerii','Șaorma','Kebab'], tk:'', on:1},
    {id:'i-burgeri', n:'Burgerii', g:1, prod:'coltar', secs:['Burgeri'], tk:'', on:1},
    {id:'i-pizzerii', n:'Pizzerii', g:1, prod:'maieu', secs:['Pizzerii','Pizza'], tk:'', on:1},
    {id:'i-cartofi', n:'Cartofi prăjiți', g:1, prod:'coltar', secs:['Cartofi prăjiți','Cartofi'], tk:'', on:1},
    {id:'i-sandvisuri', n:'Tacos și sandvișuri', g:1, prod:'coltar', secs:['Tacos','Sandvișuri','Meniu mixt'], tk:'', on:1},
    {id:'i-rotiserii', n:'Rotiserii', g:1, prod:'maieu', secs:['Rotiserii','Rotiserie'], tk:'', on:1},
    {id:'i-restaurante', n:'Restaurante', g:1, prod:'maieu', secs:['Restaurante','Restaurante rapide'], tk:'', on:1},
    {id:'i-macelarii', n:'Măcelării', g:2, prod:'maieu', secs:['Măcelării'], tk:'', on:1},
    {id:'i-pescarii', n:'Pescării', g:2, prod:'maieu', secs:['Pescării'], tk:'', on:1},
    {id:'i-bacanii', n:'Băcănii și minimarketuri', g:2, prod:'maieu', secs:['Băcănii','Magazine alimentare','Produse alimentare'], tk:'', on:1},
    {id:'i-aprozare', n:'Aprozare și fructării', g:2, prod:'maieu', secs:['Aprozare','Fructării'], tk:'', on:1},
    {id:'i-laptarii', n:'Lăptării', g:2, prod:'maieu', secs:['Lăptării'], tk:'', on:1},
    {id:'i-producatori', n:'Producători locali', g:2, prod:'sac', secs:['Producători locali'], tk:'', on:1},
    {id:'i-ferme', n:'Ferme avicole', g:2, prod:'sac', secs:['Ferme avicole'], tk:'', on:1},
    {id:'i-italiene', n:'Magazine italiene', g:2, prod:'banana', secs:['Magazine italiene'], tk:'', on:1},
    {id:'i-diaspora', n:'Magazine românești în diaspora', g:2, prod:'maieu', secs:['Magazine românești în diaspora'], tk:'', on:1},
    {id:'i-furaje', n:'Furaje și agricultură', g:2, prod:'sac', secs:['Furaje','Agricultură'], tk:'', on:1},
    {id:'i-haine', n:'Magazine de haine', g:3, prod:'banana', secs:['Îmbrăcăminte','Modă italiană','Textile'], tk:'', on:1},
    {id:'i-incaltaminte', n:'Încălțăminte', g:3, prod:'banana', secs:['Încălțăminte'], tk:'', on:1},
    {id:'i-cosmetice', n:'Cosmetice', g:3, prod:'banana', secs:['Cosmetice','Îngrijire personală','Îngrijire'], tk:'', on:1},
    {id:'i-bijuterii', n:'Bijuterii', g:3, prod:'plic', secs:['Bijuterii'], tk:'', on:1},
    {id:'i-optica', n:'Optică', g:3, prod:'banana', secs:['Optică'], tk:'', on:1},
    {id:'i-florarii', n:'Florării', g:4, prod:'banana', secs:['Florării','Flori și plante'], tk:'', on:1},
    {id:'i-librarii', n:'Librării și papetării', g:4, prod:'banana', secs:['Librării','Librării și papetării','Cărți','Papetărie creativă'], tk:'', on:1},
    {id:'i-jucarii', n:'Jucării', g:4, prod:'banana', secs:['Jucării','Copii și jucării'], tk:'', on:1},
    {id:'i-mall', n:'Centre comerciale', g:4, prod:'banana', secs:['Centre comerciale'], tk:'', on:1},
    {id:'i-benzinarii', n:'Benzinării', g:4, prod:'maieu', secs:['Benzinării'], tk:'', on:1},
    {id:'i-petshop', n:'Pet shop', g:4, prod:'maieu', secs:['Magazine pentru animale','Produse pentru animale'], tk:'', on:1},
    {id:'i-bricolaj', n:'Magazine de bricolaj', g:5, prod:'banana', secs:['Magazine de bricolaj','Echipamente și unelte'], tk:'', on:1},
    {id:'i-tamplarie', n:'Tâmplărie și mobilă', g:5, prod:'sac', secs:['Tâmplărie','Mobilă'], tk:'', on:1},
    {id:'i-covoare', n:'Covoare', g:5, prod:'sac', secs:['Covoare'], tk:'', on:1},
    {id:'i-peleti', n:'Peleți și rumeguș', g:5, prod:'sac', secs:['Peleți și rumeguș'], tk:'', on:1},
    {id:'i-gradini', n:'Parcuri și grădini', g:5, prod:'menajer', secs:['Parcuri și grădini','Grădinărit'], tk:'', on:1},
    {id:'i-online', n:'Magazine online', g:6, prod:'plic', secs:['Comerț online'], tk:'', on:1},
    {id:'i-curierat', n:'Curierat și livrări', g:6, prod:'plic', secs:['Curierat urban','Livrare colete'], tk:'', on:1},
    {id:'i-depozite', n:'Depozite și logistică', g:6, prod:'plic', secs:['Depozite','Logistică','Transport și logistică','Depozitare și ambalare'], tk:'', on:1},
    {id:'i-sarbatori', n:'Crăciun și sărbători de iarnă', g:7, prod:'banana', secs:['Crăciun','Sărbători de iarnă'], tk:'', on:1},
    {id:'i-paste2', n:'Paște și tradiții', g:7, prod:'banana', secs:['Paște','Tradiții românești'], tk:'', on:1},
    {id:'i-festivaluri', n:'Festivaluri de muzică', g:7, prod:'banana', secs:['Festivaluri de muzică'], tk:'', on:1},
    {id:'i-sport', n:'Evenimente sportive', g:7, prod:'maieu', secs:['Evenimente sportive','Sport și mișcare','Sport'], tk:'', on:1},
    {id:'i-turism', n:'Turism', g:7, prod:'banana', secs:['Turism','Călătorii'], tk:'', on:1},
    {id:'i-evenimente', n:'Evenimente', g:7, prod:'menajer', secs:['Evenimente'], tk:'', on:1},
    {id:'i-curatenie', n:'Curățenie', g:8, prod:'menajer', secs:['Curățenie birouri','Curățenie'], tk:'', on:1},
    {id:'i-reciclare', n:'Reciclare', g:8, prod:'snur', secs:['Colectare sticlă','Hârtie și carton','Plastic și metal','Deșeuri mixte'], tk:'', on:1},
    {id:'i-primarii', n:'Primării și instituții', g:8, prod:'menajer', secs:['Primării','Instituții'], tk:'', on:1},
    {id:'i-voluntariat', n:'Voluntariat', g:8, prod:'sac', secs:['Voluntariat'], tk:'', on:1}
  ]},
  tapeM:0.35,             // bandă adezivă la plic: lei pe metru liniar
  /* reguli de pregătire a graficii (din fabrică); grosimea trăsăturii literelor nu are încă profil aprobat: verificare asistată */
  minLine:0.25,           // grosimea minimă a unei linii, mm
  minTextH:1.8,           // înălțimea minimă a literelor mari, mm
  minDpi:300,             // rezoluția minimă a imaginilor raster la mărimea finală, pe ambele axe
  /* banda legală de jos (sacoșe din plastic de la 50 de microni, ca pe bagstodoor.ro). {g} = grosimea, {r} = % reciclat */
  legal: {
    virgin:'Această sacoșă este produsă din materiale 100% reciclabile și are o grosime de {g} de microni, în conformitate cu Legea nr. 249/2015. Produs reciclabil. Pentru a evita pericolul de sufocare, nu lăsați acest ambalaj la îndemâna copiilor. Păstrați curat mediul înconjurător!',
    reciclat:'Această sacoșă conține {r}% material reciclat, este 100% reciclabilă și are o grosime de {g} de microni, în conformitate cu Legea nr. 249/2015. Pentru a evita pericolul de sufocare, nu lăsați acest ambalaj la îndemâna copiilor. Păstrați curat mediul înconjurător!',
    export:'Produs reciclabil. Pentru a evita pericolul de sufocare, nu lăsați acest ambalaj la îndemâna copiilor. Păstrați curat mediul înconjurător!',
    comp:'Sacoșă compostabilă industrial, conform standardului EN 13432, grosime {g} microni. Se colectează împreună cu deșeurile biodegradabile. Pentru a evita pericolul de sufocare, nu lăsați acest ambalaj la îndemâna copiilor.'
  },
  /* formula de preț (valori de test) */
  colorFilm:0.6, scrap:6, printInk:14, halftone:20, margin:22, marginFix:10, prepress:150, setupInk:90, newInk:250,
  plateCm2:0.55, plateMin:120, plateMargin:10, plateT:1.14, mylar:0.125, repeat:420, stations:8, lpi:100, minDot:3, maxDot:97,
  /* livrare */
  ship:{fanBase:22, fanKg:0.9, fanMaxKg:60, pallex:250, palletKg:350, pickup:1},
  lead:'10-15 zile lucrătoare de la aprobarea graficii',
  offerDays:7
};
const ANG = [7.5, 37.5, 67.5, 82.5, 22.5, 52.5];
const ANGP = {cyan:67.5, magenta:37.5, yellow:82.5, negru:7.5};
function angFor(id, ids){ const pc = ids.filter(x => ANGP[x] != null); if(ANGP[id] != null && pc.length > 1) return ANGP[id]; const taken = pc.length > 1 ? pc.map(x => ANGP[x]) : []; const free = ANG.filter(v => !taken.includes(v)); const others = ids.filter(x => !(ANGP[x] != null && pc.length > 1)); return free[Math.max(0, others.indexOf(id)) % free.length]; }
const FONTS = ['Inter','Montserrat','Poppins','Roboto Slab','Playfair Display','Oswald','Bebas Neue','Anton','Pacifico','Lobster','Dancing Script','Caveat','Archivo Black','Nunito','Raleway','Merriweather','Baloo 2','Shrikhand','DM Sans','Fraunces','Lora','Space Grotesk'];   // ultimele patru: fonturile modelelor din galerie
const MSGS = ['Mulțumim pentru comandă!','Vă mulțumim că ați cumpărat de la noi!','Fabricat în România','Manevrați cu grijă','FRAGIL','Reutilizează-mă. Reciclează-mă.','Comandă online pe','Te așteptăm din nou!','Livrare rapidă','Produs local','Deschide cu grijă','Cu drag, de la noi','Sărbători fericite!','La mulți ani!','Pentru o planetă mai curată','Nu arunca, refolosește'];
const ICONS = JSON.parse(document.getElementById('eldIcons').textContent);
const IMG = JSON.parse(document.getElementById('eldImg').textContent);
const RGEO = JSON.parse(document.getElementById('eldGeo').textContent);
const JUDETE = ['Alba','Arad','Argeș','Bacău','Bihor','Bistrița-Năsăud','Botoșani','Brăila','Brașov','București','Buzău','Călărași','Caraș-Severin','Cluj','Constanța','Covasna','Dâmbovița','Dolj','Galați','Giurgiu','Gorj','Harghita','Hunedoara','Ialomița','Iași','Ilfov','Maramureș','Mehedinți','Mureș','Neamț','Olt','Prahova','Sălaj','Satu Mare','Sibiu','Suceava','Teleorman','Timiș','Tulcea','Vâlcea','Vaslui','Vrancea'];

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const nf = (v,d=2) => Number(v||0).toLocaleString('ro-RO',{minimumFractionDigits:d,maximumFractionDigits:d});
const ni = v => Number(v||0).toLocaleString('ro-RO',{maximumFractionDigits:0});
const store = {
  get(k){ try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; }catch(e){ return null; } },
  set(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } },
  del(k){ try{ localStorage.removeItem(k); }catch(e){} }
};
let CFG = JSON.parse(JSON.stringify(DEF));

/* ===================== STARE ===================== */
const S = {
  prod:'banana', size:3, mat:'ldpe', thick:50, film:'alb', filmHex:'', filmIn:'negru', filmInHex:'', var:'', qty:10000, side:'f', sides:1, btd:false, real:true, legalInk:'', name:'Proiect nou',
  brand:{name:'Livada', slogan:'Fructe proaspete în fiecare zi', phone:'0722 000 000', web:'www.livada.ro', icon:'apple', font:'Shrikhand', i1:'bleumarin', i2:'portocaliu'},
  custom:[]
};

/* ===================== CERNELURI ===================== */
const GOL = {id:'gol', n:'Fără cerneală (culoarea foliei)', ref:'decupat din fond', gol:1};
const allInks = () => CFG.inks.concat(S.custom);
const inkById = id => id === 'gol' ? Object.assign({}, GOL, {hex:filmFor(S).hex}) : allInks().find(i => i.id === id);
const inkHex = id => (inkById(id) || {hex:'#ff00ff'}).hex;
function hexRgb(h){ h = h.replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); const n=parseInt(h,16); return [n>>16&255, n>>8&255, n&255]; }
function rgbHex(r,g,b){ return '#'+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join(''); }
function mixHex(a, b, t){ const x = hexRgb(a), y = hexRgb(b); return rgbHex(x[0]+(y[0]-x[0])*t, x[1]+(y[1]-x[1])*t, x[2]+(y[2]-x[2])*t); }
const lin = c => { c/=255; return c<=0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4; };
const unlin = c => 255*(c<=0.0031308 ? 12.92*c : 1.055*c**(1/2.4)-0.055);
function lab(rgb){
  const [r,g,b] = rgb.map(lin);
  let x=(0.4124*r+0.3576*g+0.1805*b)/0.95047, y=0.2126*r+0.7152*g+0.0722*b, z=(0.0193*r+0.1192*g+0.9505*b)/1.08883;
  const f = t => t>0.008856 ? Math.cbrt(t) : 7.787*t+16/116;
  x=f(x); y=f(y); z=f(z);
  return [116*y-16, 500*(x-y), 200*(y-z)];
}
const dE = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
function nearestInk(rgb, pool){ const L = lab(rgb); let best=null, bd=1e9; for(const i of pool){ const d = dE(L, lab(hexRgb(i.hex))); if(d<bd){ bd=d; best=i; } } return {ink:best, d:bd}; }
const spotInks = () => allInks().filter(i => !i.proc);
let inkSeq = 0;
function addCustomInk(hex, ref, auto){
  const ex = S.custom.find(c => c.hex.toLowerCase() === hex.toLowerCase());
  if(ex){ if(!auto) ex.auto = 0; return ex; }
  const k = S.custom.length + 1;
  const c = {id:'c'+Date.now().toString(36)+(inkSeq++), n:'Culoare nouă '+k, hex, ref:ref||'potrivire după mostră', custom:1, auto:auto?1:0};
  S.custom.push(c); return c;
}
function purgeCustom(){
  const used = new Set();
  for(const k of ['f','b']) if(typeof C !== 'undefined') C[k].getObjects().forEach(o => objInks(o, used));
  if(S.legalInk) used.add(S.legalInk);
  S.custom = S.custom.filter(c => !c.auto || used.has(c.id));
  S.custom.forEach((c,i) => { if(/^Culoare nouă \d+$/.test(c.n)) c.n = 'Culoare nouă ' + (i+1); });
}

/* ===================== GEOMETRIE PRODUSE (mm) ===================== */
/* conturul vine din randarea reală (normalizat 0..1) și se întinde pe dimensiunea aleasă */
const RKEY = {maieu:'maieu', banana:'banana', plic:'plic', sac:'sac', menajer:'sac', folie:'plic', coltar:'plic'};
function polyPath(poly, W, H){ return 'M' + poly.map(([x,y]) => `${(x*W).toFixed(1)} ${(y*H).toFixed(1)}`).join('L') + 'Z'; }
function gramsFor(P, size, mat, thick, v){
  const sz = P.sizes[size] || P.sizes[0], W = sz[0], H = sz[1], G = typeof sz[2] === 'number' ? sz[2] : 0, M = CFG.mats[mat] || {dens:0.92};
  const ov = parseFloat((P.wt || {})[size]);
  if(ov > 0){ const M0 = CFG.mats[(P.d || {}).mat] || M; return ov * thick / 50 * M.dens / Math.max(0.01, M0.dens); }   // gramaj cântărit de noi la 50 µm, pe materialul implicit
  if(P.kind === 'menajer' && v === 'snur') return W * (H + (P.hem || 35)) * thick * 2 / 1e6 * M.dens;   // plus tivul pentru șnur
  let g;
  if(P.kind === 'plic') g = W * (2*H + (P.flap||0)) * thick / 1e6;          // o singură folie: față + spate + clapetă
  else if(P.kind === 'folie') g = W * H * thick / 1e6;                       // pe un raport
  else g = (W + 2*G) * H * thick * 2 / 1e6;                                 // (lățime + 2×pliu) × lungime × grosime × 2
  return g * M.dens * (1 - (P.die || 0)/100);                                // densitatea materialului, minus ștanța
}
function geoFor(prod, size, v){
  const P = CFG.products[prod], sz = P.sizes[size] || P.sizes[0];
  const W = sz[0], H = sz[1], G = typeof sz[2] === 'number' ? sz[2] : 0, k = P.kind, rk = RKEY[k], R = RGEO[rk];
  const g = {W, H, G, kind:k, rk, top:0, holes:[], zones:{f:[],b:[]}, pr:{}, path:`M0 0H${W}V${H}H0Z`, label:'', safe:6};
  if(k === 'menajer'){ const one = (P.vars || []).length === 1 ? P.vars[0].id : ''; g.snur = (one || v || (typeof S !== 'undefined' && S.prod === prod ? S.var : '') || (P.d || {}).var) === 'snur'; g.hem = g.snur ? (P.hem || 35) : 0; }
  if(k !== 'folie'){ const sh = bagShape(k, W, H, G, g); g.path = sh.path; g.holes = sh.holes; }
  g.pr.f = g.pr.b = {x:0, y:0, w:W, h:H};
  if(k === 'plic'){ g.flap = P.flap; g.tape = P.tape; g.label = `${W}x${H}mm, clapetă ${P.flap}mm`;
    /* pe verso, exteriorul clapetei continuă spatele plicului și se poate tipări: zona de tipar urcă peste clapetă.
       Elementele noi se așază tot pe corp (prW), ca să nu cadă din greșeală peste pliul clapetei */
    g.pr.b = {x:0, y:-P.flap, w:W, h:H + P.flap}; g.prW = {f:g.pr.f, b:{x:0, y:0, w:W, h:H}}; }
  else if(k === 'maieu') g.label = `${W}x${H}mm, pliuri ${G}mm`;
  else if(k === 'banana') g.label = `${W}x${H}mm, mâner decupat`;
  else if(k === 'menajer') g.label = (sz[2] ? `${sz[2]}, ` : '') + `${W}x${H}mm, ${g.snur ? 'cu șnur' : 'simplu'}`;
  else if(k === 'folie'){ g.repeatLen = H; g.folie = 1; g.label = `lățime ${W}mm, raport ${H}mm`; }
  else if(k === 'coltar'){ g.label = `${W}x${H}mm`; g.open = ['t','r']; }
  else g.label = `${W}x${H}mm`;
  g.dev = k === 'plic' ? `${W} × ${2*H + P.flap} mm` : k === 'folie' ? `${W} × ${H} mm` : `${W + 2*G} × ${H} mm × 2`;
  return g;
}
const geo = () => geoFor(S.prod, S.size);
/* plicul văzut pe verso: spatele și clapeta ridicată sunt aceeași folie, deci un singur dreptunghi (clapeta sus, de la y = 0).
   Sudurile laterale încep sub clapetă (weldY0); relieful și culoarea sunt aceleași pe toată suprafața */
function versoGeo(g){
  if(!g || g.kind !== 'plic' || !g.flap) return g;
  const f = g.flap, H2 = g.H + f;
  return Object.assign({}, g, {H:H2, path:`M0 0H${g.W}V${H2}H0Z`, holes:[], weldY0:f, flapB:f, flap:0});
}
const gramsNow = () => gramsFor(CFG.products[S.prod], S.size, S.mat, S.thick, S.var);
/* grosimile posibile: lista produsului (la sacul menajer) sau din 5 în 5 µm între minim și maxim */
/* grosimea minimă a mărimii (la colțare: minimul găsit pe piață pentru fiecare mărime, tMinBy aliniat cu sizes) */
const tMinFor = (P, size) => Math.max(+P.tMin || 0, +((P.tMinBy || [])[size]) || 0);
const thickList = (P, size) => { const sz = size ?? (typeof S !== 'undefined' && S && CFG.products[S.prod] === P ? S.size : (P.d || {}).size), mn = tMinFor(P, sz);
  if((P.thickList || []).length){ const L = P.thickList.slice().sort((a,b) => a - b).filter(t => t >= mn); return L.length ? L : [Math.max(...P.thickList)]; }
  const out = [], st = CFG.thickStep || 5; for(let t = P.tMin; t <= P.tMax; t += st) if(t >= mn) out.push(t); return out.length ? out : [P.tMax]; };
const prodOn = P => P.on !== 0 && P.on !== false;
const filmRender = F => (F && (F.rhex || F.hex)) || '#ffffff';
/* ===================== FOLIA: O CULOARE SAU DOUĂ STRATURI (PLIC COEXTRUDAT) ===================== */
const coexOn = (prod, mat) => (CFG.products[prod] || {}).kind === 'plic' && !!(CFG.mats[mat] || {}).coex;
function relLum(hex){ const [r,g,b] = hexRgb(hex).map(lin); return 0.2126*r + 0.7152*g + 0.0722*b; }
function filmBase(id, hex){ const F = CFG.films[id] || CFG.films.alb; return id === 'custom' && /^#[0-9a-f]{6}$/i.test(hex || '') ? Object.assign({}, F, {hex:hex.toLowerCase(), rhex:null}) : F; }
const filmDark = F => relLum(filmRender(F)) < (CFG.darkL ?? 0.12);
/* o = {prod, mat, film, filmHex, filmIn, filmInHex}; întoarce culoarea vizibilă a foliei (hex = listă, rhex = randare, inHex = interiorul) și partea colorată pentru preț */
function filmFor(o){
  o = o || S;
  const P = CFG.products[o.prod] || {}, d = P.d || {}, mat = o.mat || d.mat, out = filmBase(o.film, o.film === 'custom' ? (o.filmHex || (o === S ? S.filmHex : '')) : '');
  if(!coexOn(o.prod, mat)) return Object.assign({}, out, {coex:0, inHex:filmRender(out), colShare:out.col ? 1 : 0, custom:!!out.custom});
  const inId = coexPick(o.prod, o.film, o.filmIn), inn = filmBase(inId, inId === 'custom' ? (o.filmInHex || (o === S ? S.filmInHex : '')) : ''), t = CFG.coexTint ?? 0.1;
  const ro = filmRender(out), ri = filmRender(inn);
  return {n:`exterior ${out.n.toLowerCase()}, interior ${inn.n.toLowerCase()}`, outN:out.n, inN:inn.n, coex:1,
    hex:mixHex(out.hex, inn.hex, t*relLum(out.hex)), rhex:mixHex(ro, ri, t*relLum(ro)), inHex:mixHex(inId === 'negru' ? '#1d1d1f' : ri, ro, t*relLum(ri)), outHex:out.hex, inSw:inn.hex,
    colShare:(out.col ? 0.5 : 0) + (inn.col && inId !== 'negru' ? 0.5 : 0), custom:!!(out.custom || inn.custom), col:out.col, darkBoth:filmDark(out) && filmDark(inn)};
}
/* numele nuanțelor de folie la alegere (v3.6): cele din șabloanele atelierului și câteva uzuale. O nuanță aleasă de client
   primește numele celei mai apropiate (folia „Mentă”, nu „Altă culoare #A5DFCF”); departe de toate: „Nuanța #HEX”. */
const FILMPAL = [['Alb','#f6f5f2'],['Negru','#161b21'],['Albastru','#0a54b7'],['Verde','#096043'],['Galben','#ffcd22'],['Roșu','#c0322d'],['Mentă','#a5dfcf'],
  ['Albastru marin','#123a86'],['Verde intens','#168151'],['Petrol','#124660'],['Gri perlat','#c4c6ce'],['Albastru deschis','#a1cff1'],['Turcoaz','#008786'],
  ['Portocaliu','#fb731e'],['Ciclam','#b42267'],['Vișiniu','#71263b'],['Violet','#583d92'],['Albastru electric','#2139ca'],['Roz pudrat','#f5bdc6'],
  ['Bleumarin','#132543'],['Vanilie','#f5e6c6'],['Nisip','#d9c4a4'],['Corai','#ff9387'],['Lila','#c9b8e4'],['Verde măsliniu','#465b36'],['Verde fistic','#c9e78f'],
  ['Gri antracit','#424851'],['Brun','#512e25'],['Roz','#f2a7c3'],['Bleu','#9fd0f5'],['Gri','#9ea2a6'],['Mov','#7b3fb3'],['Crem','#f3ead8']];
function filmHexName(hex){
  if(!/^#[0-9a-f]{6}$/i.test(hex || '')) return 'Altă culoare';
  let best = '', bd = 1e9; const L = lab(hexRgb(hex));
  for(const [n, h] of FILMPAL){ const d = dE(L, lab(hexRgb(h))); if(d < bd){ bd = d; best = n; } }
  return bd <= 9 ? best : 'Nuanța ' + hex.toUpperCase();
}
/* denumirea foliei pentru oameni: „Alb” sau „Exterior alb, interior negru” */
function filmLabel(o, prod){
  const nm = (id, hex) => id === 'custom' ? filmHexName(hex || CFG.films.custom.hex) : (CFG.films[id] || {}).n || id;
  if(o.film === 'albnegru') return 'Exterior alb, interior negru';
  const F = filmFor(Object.assign({prod}, o));
  const inId = coexPick(prod, o.film, o.filmIn);
  return F.coex ? `Exterior ${nm(o.film, o.filmHex).toLowerCase()}, interior ${nm(inId, o.filmInHex).toLowerCase()}` : nm(o.film, o.filmHex);
}
/* plicul coextrudat: culoarea se alege separat la exterior și la interior (ian. 2027). Implicit interiorul urmează exteriorul
   (alb → interior negru, colorat → interior alb); coexInner dă perechea implicită, coexPick interiorul ales dacă e valid */
function coexInner(prod, film){ const m = (CFG.products[prod] || {}).coexIn || {alb:'negru', '*':'alb'}; return m[film] || m['*'] || 'alb'; }
const filmsIn = prod => { const P = CFG.products[prod] || {}; return P.filmsIn || P.films || []; };
function coexPick(prod, film, filmIn){ return filmIn && filmIn !== 'albnegru' && filmsIn(prod).includes(filmIn) && CFG.films[filmIn] ? filmIn : coexInner(prod, film); }
function fixFilmIn(){
  if(!coexOn(S.prod, S.mat)) return '';
  const v = coexPick(S.prod, S.film, S.filmIn);
  if(v !== S.filmIn){ S.filmIn = v; }
  if(S.filmIn !== 'custom') S.filmInHex = ''; else if(!/^#[0-9a-f]{6}$/i.test(S.filmInHex || '')) S.filmInHex = '#ff7a00';
  return '';
}
function setCustomFilm(hex){ if(/^#[0-9a-f]{6}$/i.test(hex || '')){ CFG.films.custom = Object.assign({}, CFG.films.custom, {hex:hex.toLowerCase(), n:filmHexName(hex)}); S.filmHex = hex.toLowerCase(); } }
const curFilm = () => ({film:S.film, filmHex:S.filmHex, filmIn:S.filmIn, filmInHex:S.filmInHex, mat:S.mat});
const prodName = () => { const P = CFG.products[S.prod]; return `${P.n} ${geo().label}`; };
