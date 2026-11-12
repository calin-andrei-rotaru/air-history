import { Suspense } from "react";
import { PageHeading } from "../portal-shell";
import StationCatalog from "./station-catalog";
import snapshot from "../../public/data/snapshot.json";
export const metadata = { title: "Stații de măsurare | Aer Iași" };
export default function StationsPage() {
  return <><PageHeading title="Stații" /><main id="continut" className="portal-main"><div className="page-intro"><h2>Stațiile din setul de date Iași</h2><p>Explorează măsurătorile disponibile la fiecare stație. Numele și coordonatele provin din metadatele EEA; această selecție nu reprezintă toate stațiile din județ.</p></div><Suspense fallback={<p>Se încarcă lista stațiilor…</p>}><StationCatalog snapshot={snapshot} /></Suspense></main></>;
}
