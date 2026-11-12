import { Suspense } from "react";
import { PageHeading } from "../portal-shell";
import Reports from "./reports";
import snapshot from "../../public/data/snapshot.json";
import { dateLabel } from "../../lib/air";
import { endDate } from "../../lib/navigation";
export const metadata = { title: "Rapoarte și export CSV | Aer Iași" };
export default function ReportsPage() {
  return <><PageHeading title="Rapoarte" /><main id="continut" className="portal-main"><div className="page-intro"><h2>Alege intervalul. Explorează. Descarcă.</h2><p>Raport zilnic din datele provizorii EEA. Arhivă disponibilă: {dateLabel(snapshot.window.start)}–{dateLabel(endDate(snapshot))} {endDate(snapshot).slice(0,4)}. Ambele date selectate sunt incluse.</p></div><Suspense fallback={<p className="panel">Se încarcă filtrele raportului…</p>}><Reports snapshot={snapshot} /></Suspense></main></>;
}
