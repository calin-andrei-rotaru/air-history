import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { isDate, reportCsv, reportFilters, reportQuery, reportSummary, selectReport, validateReport } from "../lib/report.ts";
const snapshot=JSON.parse(readFileSync(new URL("../public/data/snapshot.json",import.meta.url),"utf8"));
const base=reportFilters(snapshot,new URLSearchParams("statie=RO0085A"));

test("report filters round-trip through a shareable URL, including restored selections",()=>{
  const first={...base,start:"2026-10-25",end:"2026-10-25"};
  const second={...base,stationId:"RO0083A",pollutant:"PM2.5"};
  for(const selection of [first,second,first]) assert.deepEqual(reportFilters(snapshot,new URLSearchParams(reportQuery(selection))),selection);
  assert.equal(reportFilters(snapshot,new URLSearchParams()).end,"2026-11-10");
});
test("calendar dates, reverse ranges and both out-of-bounds ends are rejected",()=>{
  assert.equal(isDate("2026-02-30"),false);
  assert.equal(isDate("2026-10-25"),true);
  for(const patch of [{start:"2026-10-26",end:"2026-10-25"},{start:"2026-10-11"},{end:"2026-11-11"},{start:"2026-99-01"},{stationId:"unknown"},{pollutant:"O3"},{start:""}]) {
    const filters={...base,...patch};
    assert.ok(validateReport(snapshot,filters).length);
    assert.equal(reportCsv(snapshot,filters),null);
    assert.deepEqual(selectReport(snapshot,filters).days,[]);
  }
});
test("single-day report preserves the 25-hour DST denominator and exact snapshot value",()=>{
  const filters={...base,stationId:"RO0083A",start:"2026-10-25",end:"2026-10-25"};
  const source=snapshot.series.find(s=>s.stationId===filters.stationId && s.pollutant===filters.pollutant).daily.find(d=>d.date===filters.start);
  const report=selectReport(snapshot,filters);
  assert.deepEqual(report.days,[source]);
  assert.equal(report.stats.expected,25);
  const csv=reportCsv(snapshot,filters);
  assert.equal(csv.codePointAt(0),0xfeff);
  const lines=csv.trim().split("\r\n");
  assert.equal(lines.length,2);
  const cells=lines[1].split(",");
  assert.equal(Number(cells[5]),source.mean);
  assert.equal(Number(cells[6]),source.validCount);
  assert.equal(Number(cells[7]),25);
});
test("all seven suppressed days retain blank CSV values; all-suppressed range has no invented mean",()=>{
  const report=selectReport(snapshot,base);
  assert.equal(report.stats.gaps,7);
  const csvRows=reportCsv(snapshot,base).trim().split("\r\n").slice(1).map(row=>row.split(","));
  assert.equal(csvRows.filter(row=>row[5]==="").length,7);
  for(const day of report.days) {
    const row=csvRows.find(row=>row[0]===day.date);
    assert.equal(row[5],day.mean===null?"":String(day.mean));
    assert.equal(Number(row[6]),day.validCount);
    assert.equal(Number(row[7]),day.expectedCount);
  }
  const gap=report.days.find(day=>day.mean===null);
  const single=selectReport(snapshot,{...base,start:gap.date,end:gap.date});
  assert.equal(single.stats.average,null);
  assert.equal(single.stats.publishedHours,0);
  assert.equal(single.days.length,1);
});
test("unavailable series produce an explicit empty result and no CSV",()=>{
  const filters={...base,pollutant:"PM2.5"};
  const report=selectReport(snapshot,filters);
  assert.equal(report.errors.length,0);
  assert.equal(report.days.length,0);
  assert.equal(report.stats.average,null);
  assert.equal(reportCsv(snapshot,filters),null);
});
test("filtered summaries use only selected days and weight only published means",()=>{
  const stats=reportSummary([{date:"2026-10-01",mean:10,validCount:24,expectedCount:24,coverage:1},{date:"2026-10-02",mean:20,validCount:18,expectedCount:24,coverage:.75},{date:"2026-10-03",mean:null,validCount:5,expectedCount:24,coverage:5/24}]);
  assert.equal(stats.average,(10*24+20*18)/42);
  assert.equal(stats.valid,47);
  assert.equal(stats.expected,72);
  assert.equal(stats.coverage,47/72);
  const result=selectReport(snapshot,{...base,start:"2026-10-12",end:"2026-10-13"});
  assert.equal(result.days.length,2);
  assert.equal(result.stats.expected,48);
});
test("CSV safely quotes future station names and neutralizes spreadsheet formulas",()=>{
  const copy=structuredClone(snapshot);
  copy.stations.find(s=>s.id===base.stationId).name='=SUM(1,2) "stație"';
  const csv=reportCsv(copy,base);
  assert.ok(csv.includes('"\'=SUM(1,2) ""stație"""'));
});
