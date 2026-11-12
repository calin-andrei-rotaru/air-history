"use client";
import { type CSSProperties } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { dateLabel, heatScale, number, pollutantLabel, summarize, timeLabel, type Snapshot } from "../lib/air";
import { availablePollutant, stationHref } from "../lib/navigation";
import { Icon, Explanation, Trend, Heatmap } from "./analysis-components";

export default function Dashboard({ snapshot, stationId }: { snapshot: Snapshot; stationId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get("poluant") ?? "PM10";
  const pollutant = availablePollutant(snapshot,stationId,requested);
  const series = snapshot.series.find(s => s.stationId === stationId && s.pollutant === pollutant)!;
  const station = snapshot.stations.find(s => s.id === stationId)!;
  const stats = summarize(series);
  const label = pollutantLabel(pollutant);
  const end = series.daily.at(-1)!.date;
  const viewKey = `${stationId}-${pollutant}`;
  function changeStation(id: string) { router.push(stationHref(id,pollutant), {scroll:false}); }
  return <>
    <div className="station-intro"><div><span className="status-tag">Arhivă · date provizorii EEA</span><p>{dateLabel(snapshot.window.start,true)}–{dateLabel(end,true)} {end.slice(0,4)} · {snapshot.window.days} zile · ora României</p></div><Link className="button" href={`/rapoarte/?${new URLSearchParams({statie:stationId,poluant:pollutant})}`}>Creează un raport</Link></div>
    {requested !== pollutant && <p className="notice" role="status">Poluantul solicitat nu este disponibil la {station.name}. Afișăm {label}; PM2,5 există în această arhivă doar la IS-1 și IS-2.</p>}
      <div className="explorer" id="explorator">
        <aside className="controls"><div className="controls-title"><Icon name="pin" size={18} /><h2>Alege ce explorezi</h2></div><div className="station-control"><label htmlFor="station">Stația de măsurare</label><select id="station" value={stationId} onChange={e => changeStation(e.target.value)}>{snapshot.stations.map(s => <option key={s.id} value={s.id}>{s.name} · {s.id}</option>)}</select><span className="field-note">{snapshot.stations.length} stații disponibile în Iași</span></div><fieldset><legend>Tipul de particule</legend><div className="pollutants">{["PM10","PM2.5"].map(p => <button key={p} aria-pressed={pollutant === p} disabled={!snapshot.series.some(s => s.stationId === stationId && s.pollutant === p)} onClick={() => router.push(stationHref(stationId,p), {scroll:false})}>{pollutantLabel(p)}</button>)}</div><p className="particle-note">{pollutant === "PM10" ? "Particule cu diametrul de până la 10 micrometri." : "Particule fine cu diametrul de până la 2,5 micrometri."}</p></fieldset>{!snapshot.series.some(s => s.stationId === stationId && s.pollutant === "PM2.5") && <p className="availability-note"><Icon name="info" size={16} />PM2,5 nu este disponibil la {station.name} în perioada selectată.</p>}<div className="station-meta"><span>Stația selectată</span><strong>{station.name}<small>{station.id}</small></strong><p>{number(station.latitude,4)}° N / {number(station.longitude,4)}° E</p><span>Sfârșitul ultimului interval valid</span><p>{timeLabel(series.latestMeasurement)}<br />Ora României</p></div><a className="sidebar-guide" href="/metodologie/"><Icon name="info" size={17} />Cum citesc aceste date?</a></aside>
        <div className="results" key={viewKey}>
          <div className="results-heading"><div><span>Concentrația de particule</span><h2>{label}<small>la stația {station.name}</small></h2></div><span className="unit-chip">µg/m³<a href="/metodologie/" aria-label="Ce înseamnă micrograme pe metru cub?">?</a></span></div>
          <p className="sr-only" role="status">Se afișează {label} la stația {station.name}.</p>
          <div className="metrics"><div className="metric primary-metric"><span>Media celor {snapshot.window.days} de zile</span><strong>{number(stats.average)}<small>µg/m³</small></strong><p>Calculată din {number(stats.valid,0)} de ore valide</p><Explanation>Media tuturor concentrațiilor orare valide din perioadă. Orele lipsă nu sunt considerate zero. Aceasta este o concentrație de particule, nu un scor AQI.</Explanation></div><div className="metric"><span>Cea mai mare medie zilnică</span><strong>{number(stats.peak?.mean ?? null)}<small>µg/m³</small></strong><p>{stats.peak ? dateLabel(stats.peak.date) : "Nicio zi cu suficiente date"}</p><Explanation>Cea mai mare medie calculată pentru o zi cu cel puțin 75% ore valide. Nu este cea mai mare citire dintr-o singură oră.</Explanation></div><div className="metric coverage-metric"><div><span>Acoperirea datelor</span><strong>{number(stats.coverage*100)}<small>%</small></strong><p>{number(stats.valid,0)} din {number(stats.expected,0)} ore</p></div><svg className="coverage-ring" viewBox="0 0 60 60" aria-hidden="true"><circle className="ring-track" cx="30" cy="30" r="25" /><circle className="ring-value" cx="30" cy="30" r="25" pathLength="1" style={{"--coverage":stats.coverage} as CSSProperties} /></svg><Explanation>Procentul orelor cu date valide. 100% înseamnă măsurători complete, nu aer fără poluare. Ziua schimbării orei are 25 de ore în această perioadă.</Explanation></div></div>
          {stats.gaps > 0 && <div className="gap-notice"><Icon name="info" size={19} /><p><strong>{stats.gaps} zile fără suficiente date.</strong> Le păstrăm ca întreruperi în grafic. Valorile lipsă nu sunt înlocuite cu zero.</p></div>}
          <Trend days={series.daily} pollutant={pollutant} />
          <p className="chart-note">Hartă orară calculată pentru întreaga arhivă: {dateLabel(snapshot.window.start,true)}–{dateLabel(end,true)} {end.slice(0,4)}.</p><Heatmap cells={series.heatmap} scale={heatScale(snapshot,pollutant)} />
          <details className="data-details"><summary>Vezi toate valorile zilnice și acoperirea</summary><div className="data-table-scroll" tabIndex={0} role="region" aria-label="Tabel cu valorile zilnice"><table><caption>{station.name} · {label} · medii zilnice</caption><thead><tr><th scope="col">Data</th><th scope="col">Media (µg/m³)</th><th scope="col">Ore valide / așteptate</th><th scope="col">Acoperire</th></tr></thead><tbody>{series.daily.map(d => <tr key={d.date}><th scope="row">{dateLabel(d.date,true)}</th><td>{d.mean === null ? "Date insuficiente" : number(d.mean)}</td><td>{d.validCount} / {d.expectedCount}</td><td>{number(d.coverage*100)}%</td></tr>)}</tbody></table></div></details>
        </div>
      </div>
  </>;
}
