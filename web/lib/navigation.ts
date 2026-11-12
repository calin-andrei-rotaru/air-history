import type { Snapshot } from "./air";

export const availablePollutant = (snapshot: Snapshot, stationId: string, requested: string) =>
  snapshot.series.find(s => s.stationId === stationId && s.pollutant === requested)?.pollutant
  ?? snapshot.series.find(s => s.stationId === stationId)?.pollutant ?? "PM10";

export function stationHref(id: string, pollutant = "PM10") {
  return `/statii/${encodeURIComponent(id)}/?${new URLSearchParams({ poluant: pollutant })}`;
}

export function endDate(snapshot: Snapshot) {
  return new Date(Date.parse(`${snapshot.window.endExclusive}T12:00:00Z`) - 86400000).toISOString().slice(0,10);
}

export const navigation = [
  ["/", "Acasă"], ["/statii/", "Stații"], ["/rapoarte/", "Rapoarte"],
  ["/metodologie/", "Metodologie"], ["/poluanti/", "Poluanți"], ["/resurse/", "Resurse"],
] as const;

