import type { Day, Snapshot } from "./air";
export type MapReading = { station: Snapshot["stations"][number]; day: Day | undefined; state: "published" | "insufficient" | "missing" | "unavailable"; hasCoordinates: boolean };
export function mapReadings(snapshot: Snapshot, pollutant: string, date: string): MapReading[] {
  return snapshot.stations.map(station => {
    const series = snapshot.series.find(s=>s.stationId===station.id && s.pollutant===pollutant);
    const day = series?.daily.find(d=>d.date===date);
    const state = !series ? "unavailable" : !day || day.validCount===0 ? "missing" : day.mean===null ? "insufficient" : "published";
    const hasCoordinates = Number.isFinite(station.latitude) && Number.isFinite(station.longitude) && Math.abs(station.latitude)<=90 && Math.abs(station.longitude)<=180;
    return {station,day,state,hasCoordinates};
  });
}
export const stateLabel = { published:"Medie publicată", insufficient:"Acoperire insuficientă", missing:"Fără ore valide", unavailable:"Serie indisponibilă" };
export function concentrationScale(snapshot: Snapshot, pollutant: string) {
  const values = snapshot.series.filter(s=>s.pollutant===pollutant).flatMap(s=>s.daily.flatMap(d=>d.mean===null ? [] : [d.mean]));
  return {min:Math.min(0, Math.floor(Math.min(0,...values)/10)*10),max:Math.max(10,Math.ceil(Math.max(0,...values)/10)*10)};
}
export function concentrationColor(value: number, scale: {min:number;max:number}) {
  const ratio = Math.min(1,Math.max(0,(value-scale.min)/(scale.max-scale.min)));
  // Sequential blue scale: concentration only, never a health classification.
  const low=[213,235,246],high=[0,79,116];
  return `rgb(${low.map((v,i)=>Math.round(v+(high[i]-v)*ratio)).join(",")})`;
}
