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
