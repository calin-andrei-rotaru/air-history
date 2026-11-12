# Interfață și decizii de design

## Portal v2 — 12 noiembrie 2026

Interfața curentă urmează [brief-ul v2 furnizat](handover-v2.md): antet cu
căutare, navigație albastră, bandă de titlu și breadcrumb, pagină Acasă în
două coloane, hartă înaintea informațiilor secundare pe mobil. Brandingul
și conținutul rămân proprii. Nu am importat șabloane sau fotografii.

Rutele sunt generate static. Stațiile păstrează analizele existente, iar
Rapoarte adaugă un interval inclusiv, URL partajabil și CSV. Culorile hărții
reprezintă concentrații pe o scară comună, nu un AQI. Lista și cardul stației
funcționează independent de tile-uri. Preferința de temă și mișcarea redusă
rămân respectate. [Detalii și verificări v2](portal-v2.md).

## Prima versiune — istoric


Actualizarea din 12 noiembrie 2026 adaugă texte și formatare numerică în română,
teme luminoasă/întunecată/sistem cu preferință memorată, explicații pentru
PM10/PM2,5, µg/m³, media perioadei, maximul zilnic și acoperire. Graficul are
selector de zi accesibil din tastatură și reper OMS opțional. Harta orară poate
fi parcursă cu săgețile tastaturii și păstrează aceeași scară între stații pentru
același poluant. Animațiile de trasare și de schimbare a selecției respectă
`prefers-reduced-motion`; fontul Manrope este găzduit împreună cu aplicația.
Publicarea CLI folosește `./scripts/deploy-web.ps1`: copiază explicit numai
sursele Next.js într-un director temporar ignorat de Git și folosește proiectul
Vercel existent, cu `Root Directory=web`. Nu copiază `.env`, datele brute sau
runtimurile locale. Primul transfer direct de la rădăcină a fost oprit din cauza
includerii fișierelor locale inutile; o încercare cu filtre prea restrictive a
eșuat înainte de build. Publicarea din copia curată rezolvă împachetarea.

Am consultat structura publică a [calitateaer.ro](https://www.calitateaer.ro/public/home-page/?__locale=ro)
și paginile sale separate de [indici](https://www.calitateaer.ro/public/monitoring-page/quality-indices-page/?__locale=ro),
[poluanți](https://www.calitateaer.ro/public/assessment-page/pollutants-page/?__locale=ro)
și [rapoarte](https://www.calitateaer.ro/public/monitoring-page/reports-reports-page/?__locale=ro).
În Aer Iași, explicațiile și istoricul sunt alăturate, cu selecții vizibile,
citire numerică pentru ziua aleasă și menționarea explicită a datelor lipsă.
Aceasta este o alegere de design; nu am măsurat superioritatea printr-un studiu
comparativ cu utilizatori.

Surse de inspirație consultate: [EEA Air Quality Index](https://airindex.eea.europa.eu/AQI/)
(context, legendă și metodologie), [Plume World Air Map](https://air.plumelabs.com/en/)
(orientare după localitate), [IQAir](https://www.iqair.com/air-quality-map)
(separarea informațiilor despre aer și a explicațiilor) și
[ghidul Figma despre tendințe web](https://www.figma.com/resource-library/web-design-trends/)
(teme, ierarhie tipografică și mișcare legată de interacțiune).
Catalogul Figma Community indicat de proprietar a fost blocat de instrumentul
web; Firecrawl nu a permis accesul fără autentificare. Nu am inspectat vizual,
copiat sau importat șabloane din acel catalog. Și paginile de referință au fost
analizate prin conținutul accesibil, nu printr-o verificare vizuală în browser.

Linia OMS folosește valorile pentru 24 h din
[ghidul OMS 2021, tabelul 0.1](https://iris.who.int/bitstream/handle/10665/345334/9789240034433-eng.pdf):
15 µg/m³ pentru PM2,5 și 45 µg/m³ pentru PM10. Ghidul din interfață explică
percentila 99 pe un an și diferența dintre mediile zilnice, cele pe 30 de zile
și un indice AQI. Nu atribuim categoriile AQI unor medii lunare.

`cd web; npm test` verifică șapte cazuri: formatarea în română, datele reale IS-3,
ponderarea mediilor, întreruperea liniilor și a suprafeței graficului, scara
orarelor, inițializarea temei cu stocare blocată și contrastul textelor în ambele
teme (perechi de culori de bază, minimum 4,5:1). Build-ul și TypeScript trec.
Aceste verificări nu înlocuiesc testele vizuale și de interacțiune în browser,
care rămân indisponibile în această sesiune.
