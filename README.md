![Aer Iași — date reale, mai mult context pentru aerul orașului](docs/assets/repository-banner.svg)

# Aer Iași

**Portalul de istoric al calității aerului din Iași, pe înțelesul tău.**
Hartă interactivă, istoricul stațiilor și rapoarte CSV din măsurători reale de
PM10 și PM2,5. Interfață în română, teme luminoasă/întunecată și un pipeline
PySpark reproductibil care păstrează vizibile datele lipsă.

[![CI](https://github.com/calin-andrei-rotaru/air-history/actions/workflows/ci.yml/badge.svg)](https://github.com/calin-andrei-rotaru/air-history/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/Demo-Vercel-08776e)](https://air-history-mu.vercel.app)
[![Date EEA](https://img.shields.io/badge/Date-EEA%20%C2%B7%20CC%20BY%204.0-2b6c9a)](NOTICE.md)

**[Deschide aplicația](https://air-history-mu.vercel.app)** ·
[Documentație tehnică](docs/implementation.md) ·
[Decizii de design](docs/design.md) ·
[Istoricul schimbărilor](CHANGELOG.md)

## Ce poți explora

- **Hartă istorică a Iașului**, cu coordonate EEA verificate, filtre de zi/poluant,
  legendă de concentrații și listă accesibilă chiar când fundalul hărții nu se încarcă.
- **Trei stații din Iași**, cu selecție separată pentru PM10 și PM2,5, unde există date.
- **Rapoarte zilnice**, cu interval inclusiv, filtre păstrate în URL, tabel,
  grafic și CSV UTF-8. Zilele suprimate rămân în export cu valoare goală.
- **Evoluția zilnică**, cu inspectarea unei zile prin atingere sau tastatură și un
  reper OMS opțional, explicat în contextul mediilor zilnice.
- **Tipare pe zile și ore**, cu aceeași scară între stații pentru același poluant
  și numărul de măsurători folosite în fiecare celulă.
- **Indicatori explicați**: ce înseamnă µg/m³, media perioadei, maximul zilnic și
  acoperirea. 100% acoperire înseamnă date complete, nu aer fără poluare.
- **Teme luminoasă, întunecată și sistem**, preferință memorată, animații discrete
  și respectarea setării de mișcare redusă.

**Traseu:** [Acasă și hartă](https://air-history-mu.vercel.app/) →
[Stații](https://air-history-mu.vercel.app/statii/) →
[Rapoarte](https://air-history-mu.vercel.app/rapoarte/).
[Metodologia](https://air-history-mu.vercel.app/metodologie/),
[poluanții](https://air-history-mu.vercel.app/poluanti/) și
[resursele oficiale](https://air-history-mu.vercel.app/resurse/) au pagini proprii.

## Date reale, cu limite explicite

Demo-ul prezintă **12 octombrie–10 noiembrie 2026**, nu măsurători în timp real.
Sursa este [Agenția Europeană de Mediu](https://www.eea.europa.eu/en/datahub/datahubitem-view/778ef9f5-6293-4846-badd-56a29c70880d),
setul provizoriu **E2a**, cu măsurători raportate de România.

- IS-1: PM10 și PM2,5, câte **721/721 ore valide**.
- IS-2: PM10 și PM2,5, câte **720/721 ore valide**.
- IS-3: PM10, **602/721 ore valide**; șapte medii zilnice sunt neafișate pentru
  acoperire insuficientă. PM2,5 nu este disponibil în această selecție.

Fereastra include schimbarea orei: 25 octombrie are **25 de ore**. O medie zilnică
este publicată numai cu cel puțin **75% ore valide**. Datele lipsă nu devin zero,
iar mediile pe 30 de zile nu sunt prezentate drept scoruri AQI.
Vezi [proveniența, regulile și dovezile](docs/implementation.md).

## Pornește portalul local

Necesită **Node.js 24**. Setul real de date este inclus în proiect; nu ai nevoie
de cont Databricks sau AWS pentru a deschide aplicația.

```sh
git clone https://github.com/calin-andrei-rotaru/air-history.git
cd air-history/web
npm ci
npm run dev
```

Deschide **http://localhost:3000**. Verificările interfeței:

```sh
npm test
npm run typecheck
npm run build
node ../scripts/check-web-export.mjs
```

Pentru ingestie și transformări: **Python 3.11, Java 17, Spark 3.5.3 și Delta 3.2.0**.
[Instrucțiunile complete](docs/implementation.md#run-locally) includ comenzile
Windows/Linux, intervalul de date, exportul și demonstrația de repetare a backfill-ului.

## De la sursă la grafic

```mermaid
flowchart LR
  E[EEA: măsurători și stații] --> R[Fișiere originale + manifest]
  R --> B[Bronze: metadate și proveniență]
  B --> S[Silver: UTC, deduplicare, validitate]
  S --> G[Gold: medii zilnice și orare]
  G --> V[Validarea contractului JSON]
  V --> W[Portal Next.js pe Vercel]
```

`pipeline/` conține ingestia și transformările; `web/`, interfața;
`tests/`, regresiile pipeline-ului; `infra/`, configurația Terraform;
`databricks/`, jobul serverless; `docs/evidence/`, rezultatele verificărilor.

## Starea proiectului

- **Disponibile:** demo Vercel, pipeline local, snapshot real și verificarea
  repetării unui batch fără schimbarea celor **37.870 de chei Silver** sau a rezultatelor Gold.
- **Verificate local:** zece teste pipeline, 19 teste frontend, tipuri,
  build de producție, formatare și validare Terraform. CI repetă verificările pe GitHub.
- **Rulat pe Databricks** (Free Edition, serverless): tabele Delta și rezultate Gold
  identice cu rularea locală. [Dovada rulării](docs/evidence/databricks-run.json).
- **În așteptare:** programarea jobului Databricks; teste vizuale/de interacțiune
  desktop și mobil; plan/apply AWS după confirmarea contului și bugetului.

Publicarea HTTP și verificările automate nu înlocuiesc testele vizuale în browser.
Nu există încă refresh programat sau citire S3 în aplicația publicată.

## Documentație și contribuții

- [Implementare, surse și configurare locală](docs/implementation.md)
- [Interfață, accesibilitate și surse de inspirație](docs/design.md)
- [Portal v2: rute, hartă, rapoarte și verificări](docs/portal-v2.md)
- [Jobul Databricks și rezultatele rulării](databricks/README.md)
- [Infrastructura S3 și pașii Terraform](infra/README.md)
- [Changelog](CHANGELOG.md) și [ghid de contribuție](CONTRIBUTING.md)
- [Dovezi de execuție](docs/evidence/) și [brief-ul inițial](docs/handover.md)

Lucrăm în commit-uri mici, validate și documentate. Schimbările vizibile intră în
changelog; comenzile și limitele verificate rămân în documentația relevantă.

## Atribuire

© Agenția Europeană de Mediu. Măsurători raportate de România; agregare și
prezentare realizate de Aer Iași. Datele sunt disponibile sub **CC BY 4.0**.
Proiect independent, fără afiliere instituțională.
[Atribuire și licențe ale resurselor](NOTICE.md).
