# Aer Iași v2 — handover pentru Codex în VS Code

> Lucrează în repo-ul existent `smasher421/air-history`. Citește acest document, `README.md`, `docs/design.md` și `docs/implementation.md`. Pornește aplicația și capturează starea inițială. Implementează în ordine carcasa portalului, pagina Acasă cu hartă, paginile de stație și Rapoarte. Continuă cu paginile informative și verificările de mai jos. Livrează schimbările în repo-ul curent și raportează comenzile rulate, verificările vizuale și eventualele blocaje.

## Obiectiv

Transformă dashboardul Aer Iași într-un portal de monitorizare în română, cu aspect vizibil apropiat de CalitateAer. Traseul principal devine **Acasă → hartă → stație → istoric → raport**. Utilizatorul trebuie să poată intra direct și în Rapoarte. Brandingul rămâne Aer Iași, proiect independent. Folosește identitate proprie și fotografii cu licență potrivită dacă folosești imagini.

## Baza de lucru confirmată în GitHub

- [Repo Air History](https://github.com/calin-andrei-rotaru/air-history) și [demo Vercel](https://air-history-mu.vercel.app) indicat în README.
- `web/app/page.tsx` importă `web/public/data/snapshot.json` și randează `Dashboard` din `./dashboard`. `web/next.config.ts` folosește `output: "export"`. Node 24, Next.js, TypeScript.
- README descrie trei stații, IS-1, IS-2 și IS-3, cu PM10 și PM2,5 în funcție de disponibilitate. Snapshotul provizoriu EEA E2a acoperă 12 octombrie–10 noiembrie 2026. IS-3 are numai PM10 în această selecție și șapte medii zilnice suprimate. Data efectivă din aplicație trebuie citită din snapshot.
- Dashboardul are grafic zilnic, heatmap zi/oră, indicatori de acoperire, reper OMS opțional și teme lumină/întuneric/sistem. Extrage din implementare componentele și calculele reutilizabile. Verifică tipurile și validatoarele înainte să extinzi contractul.
- Pipeline-ul Python/PySpark, snapshotul public, atribuirea și configurația Terraform există. README documentează Vercel și rularea locală. Rularea Databricks, AWS plan/apply și refreshul programat nu sunt confirmate acolo. Redesignul trebuie să poată fi construit și verificat cu snapshotul din repo.

## Audit al portalului de referință

Inventarul de mai jos acoperă navigația publică din antet și paginile copil expuse în meniu. Am verificat vizual Acasă, încărcarea hărții și prima etapă din Rapoarte. Pentru restul, auditul folosește navigația și paginile publice indexate. Nu sunt verificate trimiterea formularului de contact, autentificarea Webservice, toate stările interactive sau pașii raportului după ecranul inițial.

| Secțiune din referință | Ce se vede sau ce rol are | Implementare Aer Iași |
| --- | --- | --- |
| [Acasă](https://www.calitateaer.ro/public/home-page/?__locale=ro) | Antet alb cu identitate și căutare, bară albastră, bandă gri cu titlu și breadcrumb, conținut în două coloane. În stânga introducere și hartă cu oră, legendă, zoom și fullscreen. În dreapta alerte și știri. Footer cu sitemap și resurse. | Reproduce compoziția. Pune harta Iașului sub introducerea scurtă. În dreapta, starea datelor și linkuri către ultimele informații ale proiectului și sursele oficiale. |
| [Știri și Alerte](https://www.calitateaer.ro/public/alerts-and-news/?__locale=ro) | Alerte și listă de știri cu titlu și dată. | Secțiune de actualizări ale proiectului, cu data ultimului snapshot și link către alertele oficiale. Evită afirmații despre absența alertelor în lipsa unui feed. |
| Descriere | [FAQ](https://www.calitateaer.ro/public/description-page/faq/?__locale=ro), [Informații generale](https://servers.calitateaer.ro/public/description-page/general-info-page/?__locale=ro), [Circuitul datelor](https://www.calitateaer.ro/public/description-page/data-flow-page/?__locale=ro), [Stații](https://calitateaer.ro/public/description-page/stations-page/index.html), [Glosar](https://www.calitateaer.ro/public/description-page/glossary-page/?__locale=ro). | Pagini proprii pentru stații, metodologie și glosar. Explică tipurile de stații, traseul EEA → Spark → snapshot și diferența dintre concentrație, acoperire și indice. |
| Legislație | [Națională](https://servers.calitateaer.ro/public/legislation-page/national-legislation-page/?__locale=ro), [europeană](https://servers.calitateaer.ro/public/legislation-page/european-legislation-page/index.html), [ghiduri](https://www.calitateaer.ro/public/legislation-page/guides-recomandation-page/?__locale=ro), [studii](https://www.calitateaer.ro/public/legislation-page/studies-page/?__locale=ro). | Linkuri în Resurse. Păstrează reperele OMS și pragurile legale ca noțiuni distincte. |
| Evaluare | Evaluarea calității, [hartă de evaluare](https://calitateaer.ro/public/assessment-page/map-page/?__locale=ro) cu filtre de zonă și poluant, [catalog de poluanți](https://www.calitateaer.ro/public/assessment-page/pollutants-page/?__locale=ro) cu opt fișe, de la SO₂ și oxizi de azot la particule, metale și HAP. | Preia filtrele și legăturile spre fișe. Publică fișe proprii pentru PM10 și PM2,5. Leagă harta oficială de evaluare din Resurse și păstrează harta locală dedicată măsurătorilor. |
| Monitorizare | [Rapoarte](https://www.calitateaer.ro/public/monitoring-page/reports-reports-page/?__locale=ro), cu pași de tip Disclaimer → Preselectează → Selectează → Tip, și [Indici](https://calitateaer.ro/public/monitoring-page/quality-indices-page/?__locale=ro), cu fișe SO₂, NO₂, O₃, PM2,5, PM10 și legendă cu șase niveluri. Harta are stări distincte pentru date lipsă și insuficiente. | O pagină de rapoarte cu formular vizibil direct. Explică indicele în Metodologie. Harta v2 afișează implicit concentrații și acoperire. |
| [Webservice](https://www.calitateaer.ro/public/webservice-page/?__locale=ro) | Documentație REST și acces pe bază de credențiale solicitate operatorului. | Link către sursa EEA și contractul JSON public al Aer Iași. Integrarea RNMCA rămâne o extensie dependentă de acces și de condițiile sursei. |
| [Gestionare](https://www.calitateaer.ro/public/management-page/management-page/?__locale=ro) | Planuri de calitate/menținere și [hartă de gestionare](https://servers.calitateaer.ro/public/management-page/map-page/?__locale=ro). | Linkuri în Resurse, cu etichetă explicită pentru planurile și hărțile oficiale. |
| [Emisii](https://www.calitateaer.ro/public/emission-page/national-emissions-page/?__locale=ro) | Inventare naționale, [plafoane](https://www.calitateaer.ro/public/emission-page/national-ceiling-page/?__locale=ro), [surse principale](https://www.calitateaer.ro/public/emission-page/main-sources-page/?__locale=ro). | Linkuri în Resurse. Explică diferența dintre inventarul de emisii și concentrația măsurată la stație. |
| Contact, termeni, RO/EN, căutare | Contact instituțional, termeni, control de limbă și căutare în antet. | Footer cu atribuirea datelor, GitHub și linkuri oficiale. Căutare locală după codul/numele stației dacă rămâne vizibilă în antet. Afișează selectorul de limbă doar dacă există traducerea și navigația aferentă. |

## Direcție vizuală

La desktop, pagina de referință observată are un antet alb de aproximativ 76 px, o bandă albastru-cyan de aproximativ 50 px, apoi o bandă gri deschis cu titlu la stânga și breadcrumb la dreapta. Conținutul este centrat, de aproximativ 1120 px, cu raport 2:1 între coloane și spațiu de circa 28 px. Panourile sunt albe, cu border fin, colțuri discrete și titluri albastre. Introducerea și harta sunt în coloana mare. Coloana dreaptă are panouri cu antete colorate. Aceste dimensiuni sunt estimări de implementare după observația vizuală.

- Folosește layout comun pentru toate paginile, cu wordmark Aer Iași, navigație albastră, titlu și breadcrumb, panouri și footer cu sitemap. Direcție pentru tema luminoasă: cyan-albastru în navigație, gri foarte deschis în banda de titlu, alb în panouri, text închis. Alege nuanța finală a barei după verificarea contrastului. Păstrează tema memorată și adaptează tokenurile pentru întuneric.
- Ordine desktop Acasă: coloana principală cu introducere, hartă și stații, coloana laterală cu starea snapshotului și legături. Pe mobil, harta și lista de stații apar înaintea resurselor secundare. Meniul este accesibil cu tastatura și nu împinge pagina în scroll orizontal.
- Pune titluri, dată, unități și legendă lângă datele relevante. Culorile hărții au și etichete text. Folosește identitatea existentă și stilul civic al referinței, cu borduri și spațiere consecvente.

## Rute și criterii funcționale

| Rută propusă | Comportament |
| --- | --- |
| `/` | Introducere scurtă, hartă cu stații reale, filtru PM10/PM2,5, listă sincronizată și stare a datelor. Zoom și resetare la zona Iași. Click sau tastatură din listă deschide cardul stației. Cardul arată cod, nume disponibil, valoare, unitate, dată și link spre istoric. |
| `/statii/` și `/statii/[id]/` | Catalog pe baza metadatelor reale și pagină individuală. Refolosește graficul, heatmap-ul, statisticile, tooltips și controalele existente. Linkul direct păstrează poluantul selectat dacă este disponibil. Pre-generează rutele din dataset pentru export static. |
| `/rapoarte/` | Stație, poluant, interval din snapshot, rezultat tabelar, grafic și download CSV al selecției. Validare pentru date inversate și intervale în afara acoperirii. URL partajabil cu filtrele, Back/Forward și stare goală explicită. |
| `/metodologie/`, `/poluanti/`, `/resurse/` | Explică sursa, statutul provizoriu, măsurătorile, fusul orar, acoperirea, PM și interpretarea hărții. Include linkuri oficiale grupate conform auditului. |

## Date, hartă și rapoarte

1. Inventariază câmpurile reale din snapshot și din metadatele sursă. Pentru hartă folosește coordonate verificate asociate prin ID stabil. Dacă lipsesc, completează metadatele din sursă cu proveniență sau păstrează stația în listă cu o stare explicită. Când tile-urile eșuează, lista, filtrele și linkurile rămân funcționale. Respectă atribuirea furnizorului de hartă. Încarcă modulul de hartă pe client.
2. Pentru culorile markerilor în v2, propun o **scară de concentrații**, aceeași între stații pentru poluantul și perioada selectate. Folosește aceeași zi de referință pentru toate stațiile, cu etichetă „Medie zilnică în snapshot”, valoare în µg/m³ și categorie separată pentru lipsă/acoperire insuficientă. Afișează separat perioada măsurătorilor, data generării snapshotului și ultima măsurătoare disponibilă, unde există. Etichetează afișarea ca istorică. Un indice operațional necesită o metodologie identificată și validată, ferestrele ei de agregare și setul de date necesar. Media pe 30 de zile și reperul OMS au alte semnificații.
3. Rapoartele pornesc de la granularitatea zilnică disponibilă. CSV UTF-8 cu antet stabil, data locală, stație, poluant, unitate, valoare, ore valide și ore așteptate. Pentru zilele suprimate, păstrează valoarea goală și explică starea. Calculează totalurile raportului pe intervalul filtrat. Heatmap-ul preagregat poate rămâne pe fereastra completă, cu fereastra etichetată, până când avem date orare care permit recalcularea corectă.
4. Păstrează regulile de calitate actuale, inclusiv null, pragul de 75% și zilele de 23/25 ore în Europe/Bucharest. Dacă modifici schema, actualizează exportul, validatorul și tipurile împreună. Menține ruta publică `/data/snapshot.json` utilizabilă și păstrează atribuirea EEA.

## Ordinea de implementare și validare

1. **Baseline și carcasă.** Rulează din `web/` cu Node 24 și `npm ci`. Capturează desktop și mobil. Adaugă layout-ul comun și navigația, apoi verifică tema și accesul direct la rute.
2. **Hartă și stații.** Leagă harta de snapshot și de lista accesibilă, apoi mută dashboardul reutilizabil în pagina stației. Testează IS-1 → IS-3 și alegerea PM2,5 când stația nu are seria. Păstrează vizibile cele șapte goluri din snapshotul curent.
3. **Rapoarte și conținut.** Implementează filtrele, CSV și paginile metodologice. Verifică exportul pentru o zi validă, o zi suprimată și o selecție goală. Compară valorile din tabel, CSV și snapshot.
4. **Verificare și livrare.** Rulează `npm test`, `npm run typecheck`, `npm run build`. Dacă modifici pipeline-ul, rulează și testele documentate pentru Python. Verifică în browser desktop ~1440 px și mobil ~390 px, tastatură, link direct, Back/Forward, hartă fără tile-uri, legendă, download și tema memorată. Actualizează README și CHANGELOG. Pregătește un preview Vercel din același proiect dacă ai acces. Notează URL-ul și testele executate efectiv.

**Prima livrare acceptată** are carcasă vizuală apropiată de referință, hartă funcțională pentru Iași, pagini de stație cu analizele existente și raport filtrabil exportabil. Secțiunile instituționale sunt reprezentate prin resurse, iar extinderea națională, refreshul operațional și un indice validat au dependențe de date separate.
