# Aer Iași v2 — implementare și verificare

## Brief și direcție

Upgrade solicitat pe baza documentului `aer-iasi-v2-codex-handover.md`.
Traseu principal: Acasă → hartă → stație → istoric → raport; Rapoarte are
și intrare directă în navigație. Păstrăm identitatea independentă Aer Iași.

Compoziție: antet de circa 76 px, navigație albastră de circa 50 px,
bandă de titlu/breadcrumb, conținut de maximum 1120 px, două coloane 2:1
pe Acasă, panouri cu borduri discrete și footer cu sitemap. Harta este
elementul principal, fără fotografii decorative. Pe mobil: introducere,
hartă, stații, apoi informațiile secundare.

Paletă planificată: alb `#ffffff`, fundal `#f3f6f8`, text `#203744`,
albastru civic `#006a95`, text secundar `#506675`, borduri `#d6e1e8`.
Manrope rămâne fontul local; titlurile și controalele sunt aliniate la stânga.
Tema întunecată păstrează tokenurile semantice și preferința memorată.
Stilul de portal și panourile sunt intenționate, conform brief-ului.

## Baseline

- Commit inițial: `57a036a`; arbore Git curat.
- Node 24.14.1; `npm ci`: 28 pachete, zero vulnerabilități raportate.
- Snapshotul și coordonatele sunt deja disponibile. Asocierea se face prin
  codul EoI stabil, nu prin poziția în listă. Metadatele originale sunt în
  `docs/sources/iasi-stations.json`.
- Computer Use: inventar fără browsere/aplicații; eroare „native pipe is
  unavailable”. Nu sunt disponibile capturi inițiale desktop/mobil.

## Surse consultate

- [Portalul Calitate Aer](https://www.calitateaer.ro/public/home-page/?__locale=ro):
  structură publică și navigație; fără inspecție vizuală în această sesiune.
- [Leaflet 1.9.4](https://leafletjs.com/reference-1.9.4.html): hartă, markeri,
  navigare cu tastatura, evenimente pentru tile-uri și eliminarea instanței.
- [Politica tile-urilor OSM](https://operations.osmfoundation.org/policies/tiles/):
  HTTPS, atribuire vizibilă, cereri din browser cu Referer, cache HTTP normal,
  fără descărcare în masă sau prefetch offline.

## Etape

1. Carcasă comună, rute statice și analize reutilizabile ale stațiilor.
2. Hartă cu coordonate reale, listă sincronizată, zi comună și stări lipsă.
3. Raport zilnic filtrabil, URL partajabil, CSV și pagini explicative.
4. Regresii, tipuri, build, documentație și publicare în proiectul Vercel existent.

Rezultatele executate și limitele se completează la fiecare etapă.

## Checkpoint 1 — portal, hartă și stații

- Server local pornit cu `npm run dev -- --hostname 127.0.0.1`; baseline HTTP 200.
- Carcasă comună și rute `/`, `/statii/`, trei pagini `/statii/[id]/`,
  `/metodologie/`, `/poluanti/`, `/resurse/`. Rapoarte urmează în checkpoint 2;
  acest checkpoint nu este publicat separat în producție.
- Leaflet 1.9.4 încărcat numai pe client, tile-uri OSM, zoom/reset, opțiune de
  ascundere a fundalului și mesaj la eroare. Lista și datele sunt independente
  de disponibilitatea fundalului geografic.
- Coordonatele din snapshot corespund răspunsului EEA salvat, după ID stabil.
  Harta folosește aceeași zi pentru toate stațiile și aceeași scară secvențială
  pe întreaga arhivă a poluantului. Nu înlocuiește o zi lipsă cu alta mai veche.
- Componentele de analiză și temă sunt reutilizate; graficele acceptă acum
  intervale de o zi și sub o săptămână. Fără schimbări la snapshot sau pipeline.
- `npm test`: 11/11; `npm run typecheck`: trecut; `npm run build`: trecut.
  Rutele stațiilor sunt generate static. Capturi și interacțiuni în browser:
  indisponibile, nu executate.

## Checkpoint 2 — rapoarte și verificări

Ruta `/rapoarte/` citește `statie`, `poluant`, `de_la`, `pana_la` din URL.
`useSearchParams` este izolat în Suspense pentru export static; `router.push`
păstrează istoricul navigării. Formularul are selecție în curs și selecție
aplicată distincte, etichetate explicit; exportul este dezactivat până la
aplicarea modificărilor. La schimbarea stației, poluantul indisponibil este
înlocuit cu unul disponibil și apare un mesaj. Un URL direct IS-3/PM2,5
produce o stare goală explicită în raport, fără CSV; pagina stației oferă
fallback explicat către PM10.

Intervalele sunt inclusive, validate ca date calendaristice și limitate la
snapshot. Acoperirea raportului însumează toate orele selecției; media este
ponderată numai din zilele publicate, cu numitorul afișat. Nu putem recupera
din snapshot mediile orare ale unei subperioade suprimate, deci nu prezentăm
această medie drept media tuturor orelor valide. Harta orară rămâne pe fereastra
completă și este etichetată ca atare.

CSV: UTF-8 cu BOM, separator virgulă, terminatoare CRLF, punct zecimal, date
locale ISO, precizia numerică originală. Antet stabil:

```text
data_locala,statie_id,statie,poluant,unitate,valoare,ore_valide,ore_asteptate,stare
```

Stări: `publicata`, `acoperire_insuficienta`, `fara_ore_valide`. O valoare null
devine câmp gol, niciodată zero. Textele sunt citate conform CSV, cu protecție
pentru nume care ar putea fi interpretate ca formule în foi de calcul.

Verificările au crescut la 19 teste: regresii existente, asociere EEA/ID,
scară și zi comune, stație fără coordonate, fallback PM2,5, URL round-trip,
date invalide/inversate/în afara arhivei, raport de o zi cu 25 ore, șapte goluri,
selecție fără serie, ponderare pe interval și CSV. Componenta SVG reală este
randată în Node pentru 1/2/3/7/30 zile și valori toate null; aceasta a identificat
și corectat avertismente React pentru elementele SVG `title`.

Markerii actualizează selecția în loc, fără recrearea elementelor și pierderea
focusului. Verificare prin cod, nu prin interacțiune în browser.

`node scripts/check-web-export.mjs` verifică cele nouă rute de produs, limba
română, landmark-ul principal, atribuirea, existența linkurilor/asset-urilor
interne și identitatea byte cu byte a snapshotului exportat. Aceeași comandă
rulează în CI după build.

## Publicare și limite

Proiectul Vercel existent rămâne legat de GitHub, cu director rădăcină `web`.
`./scripts/deploy-web.ps1 -Preview` pregătește o copie curată a surselor și
creează un preview; fără `-Preview`, scriptul păstrează comportamentul de
publicare în producție. Niciun runtime local sau fișier `.env` nu este copiat.

Browserul nu este conectat. Rămân de verificat vizual și prin interacțiune:
1440 px / 390 px, meniu mobil, tastele markerilor, filtre și card sincronizat,
Back/Forward real, descărcarea în browser, lipsa tile-urilor și tema memorată.
Componentele și logica sunt implementate; nu declarăm aceste scenarii testate
prin browser. Nu au fost necesare modificări ale pipeline-ului; testele Python
locale nu sunt reluate pentru acest redesign. CI păstrează regresiile Python.

## Rezultate de livrare

- `npm test`: **19/19**, [ieșire salvată](evidence/portal-v2-tests.txt).
- `npm run typecheck`: trecut.
- `npm run build`: trecut, [ieșire salvată](evidence/portal-v2-build.txt).
- Export: **9 rute**, **245 linkuri/asset-uri interne** existente,
  [hash snapshot neschimbat](evidence/portal-v2-export.json).
- [Preview v2](https://air-history-6qvy5zves-smasher421.vercel.app): **READY**,
  cu protecția Vercel Authentication a proiectului. Cererea autorizată prin
  `vercel curl /rapoarte/ --deployment <preview>` a returnat HTTP 200, HTML
  românesc și navigația portalului. Acesta este un control HTTP, nu vizual.
- [Dovezi structurate](evidence/portal-v2-deployment.json), cu limitările explicite.
- Checkpoint-uri de implementare: `98cfe50` (carcasă/hartă/stații) și
  `ae82779` (rapoarte/export/verificări/documentație).
- Producție: [Aer Iași](https://air-history-mu.vercel.app), deployment
  `dpl_Gr8GJLQHmh4rgmBJg6QRRpfLWsND`, **READY**, din commit-ul `ac80fc1`.
  Toate cele nouă rute verificate au HTTP 200, inclusiv linkuri directe cu
  filtre. [Dovezi HTTP](evidence/portal-v2-production.json).
- [CI pentru ac80fc1](https://github.com/calin-andrei-rotaru/air-history/actions/runs/43288616146):
  **success** pentru Web, Pipeline și Terraform. Rularea include cele 19 teste
  frontend, regresiile Spark și verificarea exportului static.
- Snapshotul din producția Git coincide byte cu byte cu fișierul din commit:
  SHA-256 `98c2cd0efca83bb977d43c371cfcf6ff8a034711af4b5e811bec93eb5a01965e`.
  Copia Windows folosită la build-ul local/preview are CRLF; Git normalizează
  LF conform `.gitattributes`. Diferența de hash față de dovezile locale este
  exclusiv terminatorul de linie, verificat și prin egalitatea obiectelor JSON.
  Nicio măsurătoare sau metadată nu s-a schimbat în acest upgrade.
