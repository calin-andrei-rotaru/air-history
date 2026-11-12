import { Suspense } from "react";
import { notFound } from "next/navigation";
import snapshot from "../../../public/data/snapshot.json";
import Dashboard from "../../dashboard";
import { PageHeading } from "../../portal-shell";

export function generateStaticParams() { return snapshot.stations.map(s => ({ id: s.id })); }
export const dynamicParams = false;
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: `${snapshot.stations.find(s => s.id === id)?.name ?? "Stație"} — istoric | Aer Iași` };
}
export default async function StationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const station = snapshot.stations.find(s => s.id === id);
  if (!station) notFound();
  return <><PageHeading title={`Stația ${station.name}`} parent={{href:"/statii/",label:"Stații"}} /><main id="continut" className="portal-main"><Suspense fallback={<p className="panel">Se încarcă istoricul stației {station.name}…</p>}><Dashboard snapshot={snapshot} stationId={id} /></Suspense></main></>;
}
