import type { Day, Snapshot } from "./air";

export type ReportFilters = { stationId: string; pollutant: string; start: string; end: string };
type Query = { get: (key:string)=>string|null };
export function reportFilters(snapshot: Snapshot, query: Query): ReportFilters {
  const last = new Date(Date.parse(`${snapshot.window.endExclusive}T12:00:00Z`)-86400000).toISOString().slice(0,10);
  return {stationId:query.get("statie") ?? snapshot.stations[0].id,pollutant:query.get("poluant") ?? "PM10",start:query.get("de_la") ?? snapshot.window.start,end:query.get("pana_la") ?? last};
}
export function reportQuery(filters: ReportFilters) {
  return new URLSearchParams({statie:filters.stationId,poluant:filters.pollutant,de_la:filters.start,pana_la:filters.end}).toString();
}
export function isDate(value:string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const timestamp=Date.parse(`${value}T12:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0,10)===value;
}
export function validateReport(snapshot:Snapshot, filters:ReportFilters) {
  const errors:string[]=[];
  if(!snapshot.stations.some(s=>s.id===filters.stationId)) errors.push("Stația din selecție nu există în această arhivă.");
  if(!["PM10","PM2.5"].includes(filters.pollutant)) errors.push("Alege PM10 sau PM2,5.");
  if(!isDate(filters.start) || !isDate(filters.end)) errors.push("Introdu două date calendaristice valide.");
  else {
    if(filters.start>filters.end) errors.push("Data de început trebuie să fie înaintea datei de sfârșit sau egală cu ea.");
    if(filters.start<snapshot.window.start || filters.end>=snapshot.window.endExclusive || filters.end<snapshot.window.start || filters.start>=snapshot.window.endExclusive) errors.push("Intervalul trebuie să fie cuprins integral în perioada arhivei.");
  }
  return errors;
}
export function selectReport(snapshot:Snapshot,filters:ReportFilters) {
  const errors=validateReport(snapshot,filters);
  const series=snapshot.series.find(s=>s.stationId===filters.stationId && s.pollutant===filters.pollutant);
  const days=errors.length ? [] : series?.daily.filter(d=>d.date>=filters.start && d.date<=filters.end) ?? [];
  return {errors,days,series,stats:reportSummary(days)};
}
export function reportSummary(days:Day[]) {
  const published=days.filter(d=>d.mean!==null);
  const valid=days.reduce((sum,d)=>sum+d.validCount,0);
  const expected=days.reduce((sum,d)=>sum+d.expectedCount,0);
  const publishedHours=published.reduce((sum,d)=>sum+d.validCount,0);
  return {valid,expected,coverage:expected?valid/expected:null,published:published.length,gaps:days.length-published.length,publishedHours,average:publishedHours?published.reduce((sum,d)=>sum+d.mean!*d.validCount,0)/publishedHours:null};
}
export const dailyState = (day:Day) => day.mean!==null ? "publicata" : day.validCount===0 ? "fara_ore_valide" : "acoperire_insuficienta";
export const dailyStateLabel = (day:Day) => day.mean!==null ? "Medie publicată" : day.validCount===0 ? "Fără ore valide" : "Acoperire insuficientă";

function csvCell(value:string|number) {
  // Protect spreadsheet consumers when a future station name starts a formula.
  let text=String(value);
  if(typeof value==="string" && /^[=+@\-\t\r\n]/.test(text)) text="'"+text;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"','""')}"` : text;
}
export function reportCsv(snapshot:Snapshot,filters:ReportFilters) {
  const {errors,days,series}=selectReport(snapshot,filters);
  if(errors.length || !series || !days.length) return null;
  const station=snapshot.stations.find(s=>s.id===filters.stationId)!;
  const header=["data_locala","statie_id","statie","poluant","unitate","valoare","ore_valide","ore_asteptate","stare"];
  const rows=days.map(day=>[day.date,station.id,station.name,series.pollutant,series.unit,day.mean??"",day.validCount,day.expectedCount,dailyState(day)]);
  return "\uFEFF"+[header,...rows].map(row=>row.map(csvCell).join(",")).join("\r\n")+"\r\n";
}
