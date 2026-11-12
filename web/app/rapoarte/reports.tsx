"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Trend } from "../analysis-components";
import { dateLabel, number, pollutantLabel, type Snapshot } from "../../lib/air";
import { availablePollutant, endDate, stationHref } from "../../lib/navigation";
import { dailyStateLabel, isDate, reportCsv, reportFilters, reportQuery, selectReport, validateReport, type ReportFilters } from "../../lib/report";

export default function Reports({snapshot}:{snapshot:Snapshot}) {
  const params=useSearchParams();
  return <ReportSelection key={params.toString()} snapshot={snapshot} filters={reportFilters(snapshot,params)} />;
}
function ReportSelection({snapshot,filters}:{snapshot:Snapshot;filters:ReportFilters}) {
  const router=useRouter();
  const [draft,setDraft]=useState(filters);
  const [formErrors,setFormErrors]=useState<string[]>([]);
  const [notice,setNotice]=useState("");
  const [shareMessage,setShareMessage]=useState("");
  const [downloadMessage,setDownloadMessage]=useState("");
  const result=selectReport(snapshot,filters);
  const station=snapshot.stations.find(s=>s.id===filters.stationId);
  const errors=formErrors.length?formErrors:result.errors;
  const dirty=reportQuery(draft)!==reportQuery(filters);
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const issues=validateReport(snapshot,draft);
    setFormErrors(issues);
    if(issues.length) return;
    router.push(`/rapoarte/?${reportQuery(draft)}`,{scroll:false});
  }
  function changeStation(stationId:string) {
    const pollutant=availablePollutant(snapshot,stationId,draft.pollutant);
    setNotice(pollutant!==draft.pollutant?"PM2,5 nu este disponibil la această stație. Am selectat PM10; apasă Afișează raportul pentru aplicare.":"");
    setDraft({...draft,stationId,pollutant});
  }
  function download() {
    const csv=reportCsv(snapshot,filters);
    if(csv===null) return;
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const link=document.createElement("a");
    link.href=url;link.download=`aer-iasi-${filters.stationId}-${filters.pollutant}-${filters.start}-${filters.end}.csv`;
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    setDownloadMessage("Fișierul CSV al selecției afișate a fost pregătit pentru descărcare.");
  }
  async function copyLink() {
    const url=`${window.location.origin}/rapoarte/?${reportQuery(filters)}`;
    try {await navigator.clipboard.writeText(url);setShareMessage("Link copiat. Include stația, poluantul și intervalul afișat.");}
    catch {setShareMessage(`Copiază acest link: ${url}`);}
  }
  return <div className="report-layout"><section className="panel report-controls" aria-labelledby="filters-title"><h2 id="filters-title">Selecția raportului</h2><form onSubmit={submit} noValidate><div className="report-fields"><label htmlFor="report-station">Stație<select id="report-station" value={draft.stationId} onChange={e=>changeStation(e.target.value)}>{!snapshot.stations.some(s=>s.id===draft.stationId) && <option value={draft.stationId}>Stație necunoscută</option>}{snapshot.stations.map(s=><option key={s.id} value={s.id}>{s.name} · {s.id}</option>)}</select></label><label htmlFor="report-pollutant">Poluant<select id="report-pollutant" value={draft.pollutant} onChange={e=>setDraft({...draft,pollutant:e.target.value})}>{!["PM10","PM2.5"].includes(draft.pollutant)&&<option value={draft.pollutant}>Poluant necunoscut</option>}{["PM10","PM2.5"].map(p=><option key={p} value={p} disabled={!snapshot.series.some(s=>s.stationId===draft.stationId&&s.pollutant===p)}>{pollutantLabel(p)}{!snapshot.series.some(s=>s.stationId===draft.stationId&&s.pollutant===p)?" (indisponibil)":""}</option>)}</select></label><label htmlFor="report-start">De la<input id="report-start" type="date" value={isDate(draft.start)?draft.start:""} min={snapshot.window.start} max={endDate(snapshot)} onChange={e=>setDraft({...draft,start:e.target.value})} /></label><label htmlFor="report-end">Până la, inclusiv<input id="report-end" type="date" value={isDate(draft.end)?draft.end:""} min={snapshot.window.start} max={endDate(snapshot)} onChange={e=>setDraft({...draft,end:e.target.value})} /></label></div><div className="action-row"><button className="button" type="submit">Afișează raportul</button><Link href="/rapoarte/" onClick={()=>{setDraft(reportFilters(snapshot,new URLSearchParams()));setFormErrors([]);setNotice("");}}>Resetează filtrele</Link></div>{notice&&<p className="notice" role="status">{notice}</p>}{errors.length>0&&<div className="notice" role="alert"><strong>Verifică selecția</strong><ul>{errors.map(error=><li key={error}>{error}</li>)}</ul></div>}</form><p className="text-muted">Adresa paginii păstrează filtrele aplicate. Poți reveni la selecțiile anterioare cu Înapoi / Înainte în browser.</p></section>
    {result.errors.length===0 && <section className="panel report-result" aria-labelledby="report-title"><div className="report-heading"><div><h2 id="report-title">{station?.name} · {pollutantLabel(filters.pollutant)}</h2><p>{dateLabel(filters.start)}–{dateLabel(filters.end)} {filters.end.slice(0,4)} · ora României</p></div><div className="action-row"><button className="button" disabled={!result.days.length || dirty} onClick={download}>Descarcă CSV</button><button className="button secondary" disabled={dirty} onClick={copyLink}>Copiază linkul</button></div></div>{dirty&&<p className="notice" role="status">Ai modificat filtrele. Apasă „Afișează raportul” pentru a actualiza rezultatele și exportul.</p>}{shareMessage&&<p className="share-status" role="status">{shareMessage}</p>}{downloadMessage&&<p className="text-muted" role="status">{downloadMessage}</p>}
    {result.days.length===0 ? <div className="empty-state"><h3>Nicio serie pentru această selecție</h3><p>{pollutantLabel(filters.pollutant)} nu este disponibil la {station?.name}. Alege un poluant disponibil și aplică filtrele. Nu generăm un fișier CSV gol.</p></div> : <><div className="report-stats"><div><span>Media zilelor publicate, ponderată</span><strong>{number(result.stats.average)} <small>µg/m³</small></strong><p>{result.stats.publishedHours} ore din {result.stats.published} zile cu medie publicată</p></div><div><span>Acoperirea selecției</span><strong>{number(result.stats.coverage===null?null:result.stats.coverage*100)}<small>%</small></strong><p>{result.stats.valid} / {result.stats.expected} ore valide</p></div><div><span>Zile fără medie publicată</span><strong>{result.stats.gaps} <small>din {result.days.length}</small></strong><p>Păstrate cu valoare goală în CSV</p></div></div><p className="chart-note">Media raportului folosește numai zilele cu medie publicată, ponderate cu orele valide. Acoperirea include toate zilele selecției. <Link href="/metodologie/">Vezi regulile de calcul</Link>.</p>{result.stats.published===0&&<p className="notice">Nicio zi din selecție nu are suficiente date pentru o medie. Tabelul și CSV-ul păstrează zilele și numărul orelor valide.</p>}<Trend key={`${filters.stationId}-${filters.pollutant}-${filters.start}-${filters.end}`} days={result.days} pollutant={filters.pollutant} /><div className="data-table-scroll" tabIndex={0} role="region" aria-label="Raport zilnic, tabel cu derulare orizontală"><table><caption>Medii zilnice · {station?.name} · {pollutantLabel(filters.pollutant)} · {filters.start}–{filters.end}</caption><thead><tr><th scope="col">Data locală</th><th scope="col">Valoare (µg/m³)</th><th scope="col">Ore valide / așteptate</th><th scope="col">Stare</th></tr></thead><tbody>{result.days.map(day=><tr key={day.date}><th scope="row">{day.date}</th><td>{number(day.mean)}</td><td>{day.validCount} / {day.expectedCount}</td><td>{dailyStateLabel(day)}</td></tr>)}</tbody></table></div><p className="chart-note">Valorile afișate sunt rotunjite la o zecimală. CSV-ul păstrează precizia snapshotului: UTF-8, separator virgulă, punct zecimal, date ISO locale. „—” înseamnă valoare nepublicată; câmpul CSV rămâne gol.</p></>}
    {station&&<div className="action-row report-bottom"><Link href={stationHref(station.id,filters.pollutant)}>Istoricul complet și harta orară a stației</Link><a href="/data/snapshot.json" download>Snapshot original JSON</a></div>}</section>}
  </div>;
}
