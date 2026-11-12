export type Point = { mean: number | null; validCount: number; expectedCount: number; coverage: number };
export type Day = Point & { date: string };
export type Cell = Point & { weekday: number; hour: number };
export type Series = { stationId: string; pollutant: string; unit: string; sourceUnit: string; latestMeasurement: string | null; daily: Day[]; heatmap: Cell[] };
export type Snapshot = { generatedAt: string; latestMeasurement: string | null; window: { start: string; endExclusive: string; days: number; timezone: string }; source: { url: string; licenseUrl: string; attribution: string; dataset: string }; stations: { id: string; name: string; latitude: number; longitude: number }[]; series: Series[] };

export const weekdays = ["Luni", "Marți", "Miercuri", "Joi", "Vineri", "Sâmbătă", "Duminică"];
export const shortWeekdays = ["Lu", "Ma", "Mi", "Jo", "Vi", "Sâ", "Du"];
export const pollutantLabel = (value: string) => value === "PM2.5" ? "PM2,5" : value;
export const number = (value: number | null, digits = 1) => value === null ? "—" : value.toLocaleString("ro-RO", { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const dateLabel = (value: string, short = false) => new Date(value + "T12:00:00Z").toLocaleDateString("ro-RO", { day: "numeric", month: short ? "short" : "long", timeZone: "Europe/Bucharest" });
export const timeLabel = (value: string | null) => value ? new Date(value).toLocaleString("ro-RO", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" }) : "Fără măsurători valide";
export const referenceFor = (pollutant: string) => pollutant === "PM2.5" ? 15 : 45;

export function summarize(series: Series) {
  const valid = series.daily.reduce((sum, day) => sum + day.validCount, 0);
  const expected = series.daily.reduce((sum, day) => sum + day.expectedCount, 0);
  const average = valid ? series.heatmap.reduce((sum, cell) => sum + (cell.mean ?? 0) * cell.validCount, 0) / valid : null;
  const published = series.daily.filter(day => day.mean !== null);
  const peak = published.reduce<Day | null>((best, day) => best === null || day.mean! > best.mean! ? day : best, null);
  return { valid, expected, average, peak, gaps: series.daily.length - published.length, coverage: expected ? valid / expected : 0 };
}

export function heatScale(snapshot: Snapshot, pollutant: string) {
  // One scale per pollutant across every station: changing stations must not
  // silently change the meaning of a heatmap colour.
  return Math.max(20, Math.ceil(Math.max(...snapshot.series.filter(s => s.pollutant === pollutant).flatMap(s => s.heatmap.map(c => c.mean ?? 0))) / 10) * 10);
}

export function trendPaths(days: Day[], x: (index: number) => number, y: (value: number) => number, baseline: number) {
  let line = "", area = "", segment: { x: number; y: number }[] = [];
  function closeSegment() {
    if (!segment.length) return;
    line += segment.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ") + " ";
    area += `M${segment[0].x},${baseline} ` + segment.map(p => `L${p.x},${p.y}`).join(" ") + ` L${segment.at(-1)!.x},${baseline} Z `;
    segment = [];
  }
  days.forEach((day, i) => { if (day.mean === null) closeSegment(); else segment.push({ x: x(i), y: y(day.mean) }); });
  closeSegment();
  return { line, area };
}
