"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { number, pollutantLabel, type Snapshot } from "../../lib/air";
import { stationHref } from "../../lib/navigation";
export default function StationCatalog({snapshot}:{snapshot: Snapshot}) {
  const params = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const stations = snapshot.stations.filter(s => `${s.id} ${s.name}`.toLocaleLowerCase("ro").includes(query.toLocaleLowerCase("ro")));
  return <><p role="status">{stations.length} stații{query && <> pentru „{query}” · <Link href="/statii/">Șterge căutarea</Link></>}</p><div className="station-catalog">{stations.map(station => <article className="panel" key={station.id}><span className="text-muted">Cod EoI: {station.id}</span><h2>{station.name}</h2><p>{number(station.latitude,4)}° N / {number(station.longitude,4)}° E</p><p>Serii disponibile în arhivă:</p><div className="action-row">{snapshot.series.filter(s=>s.stationId===station.id).map(s=><Link className="button secondary" key={s.pollutant} href={stationHref(station.id,s.pollutant)}>{pollutantLabel(s.pollutant)} · Vezi istoricul</Link>)}</div></article>)}</div>{stations.length===0 && <div className="empty-state"><h2>Nicio stație găsită</h2><p>Încearcă IS-1, IS-2, IS-3 sau codul EoI al stației.</p><Link href="/statii/">Vezi toate stațiile</Link></div>}</>;
}
