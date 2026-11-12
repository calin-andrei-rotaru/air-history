import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { availablePollutant, endDate, stationHref } from "../lib/navigation.ts";
import { concentrationScale, mapReadings } from "../lib/map-data.ts";
const snapshot=JSON.parse(readFileSync(new URL("../public/data/snapshot.json",import.meta.url),"utf8"));

test("map coordinates join to the original EEA metadata by stable ID",()=>{
  const source=JSON.parse(readFileSync(new URL("../../docs/sources/iasi-stations.json",import.meta.url),"utf8"));
  for(const station of snapshot.stations) {
    const feature=source.features.find(f=>f.attributes.AirQualityStationEoICode===station.id);
    assert.ok(Math.abs(feature.geometry.y-station.latitude)<.000001);
    assert.ok(Math.abs(feature.geometry.x-station.longitude)<.000001);
  }
});
test("map compares a common date and never substitutes an earlier valid day",()=>{
  const gap=snapshot.series.find(s=>s.stationId==="RO0085A").daily.find(d=>d.mean===null && d.validCount>0);
  const rows=mapReadings(snapshot,"PM10",gap.date);
  assert.ok(rows.every(r=>r.day.date===gap.date));
  assert.equal(rows.find(r=>r.station.id==="RO0085A").state,"insufficient");
  assert.equal(mapReadings(snapshot,"PM2.5",gap.date).find(r=>r.station.id==="RO0085A").state,"unavailable");
});
test("map scale includes every published daily mean and coordinates can fail independently",()=>{
  const scale=concentrationScale(snapshot,"PM10");
  assert.ok(snapshot.series.filter(s=>s.pollutant==="PM10").every(s=>s.daily.every(d=>d.mean===null || d.mean>=scale.min && d.mean<=scale.max)));
  const copy=structuredClone(snapshot);copy.stations[0].latitude=null;
  assert.equal(mapReadings(copy,"PM10",endDate(copy))[0].hasCoordinates,false);
  assert.equal(mapReadings(copy,"PM10",endDate(copy))[0].state,"published");
});
test("station routes preserve PM2.5 where available and fall back at IS-3",()=>{
  assert.match(stationHref("RO0083A","PM2.5"),/poluant=PM2.5/);
  assert.equal(availablePollutant(snapshot,"RO0083A","PM2.5"),"PM2.5");
  assert.equal(availablePollutant(snapshot,"RO0085A","PM2.5"),"PM10");
  assert.equal(endDate(snapshot),"2026-11-10");
});
