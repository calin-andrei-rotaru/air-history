import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { dateLabel, heatScale, number, referenceFor, summarize, trendPaths } from "../lib/air.ts";
import { themeScript } from "../lib/theme.ts";

const snapshot = JSON.parse(readFileSync(new URL("../public/data/snapshot.json", import.meta.url), "utf8"));

test("Romanian formatting uses decimal commas and Bucharest dates", () => {
  assert.equal(number(12.3), "12,3");
  assert.equal(number(null), "—");
  assert.match(dateLabel("2026-10-25"), /25 octombrie/);
});

test("real IS-3 gaps stay missing and coverage is not an air-quality score", () => {
  const series = snapshot.series.find(s => s.stationId === "RO0085A");
  const stats = summarize(series);
  assert.equal(stats.gaps, 7);
  assert.equal(stats.valid, 602);
  assert.equal(stats.expected, 721);
  assert.equal(stats.coverage, 602/721);
  assert.equal(series.daily.find(d => d.date === "2026-10-25").expectedCount, 25);
});

test("period mean weights samples, not heatmap cells equally", () => {
  const stats = summarize({daily:[{validCount:4,expectedCount:4,mean:25}],heatmap:[{mean:10,validCount:1},{mean:30,validCount:3}]});
  assert.equal(stats.average,25);
});

test("line and shaded area both break at missing days", () => {
  const days = [10,20,null,30,null,40].map(mean => ({mean}));
  const result = trendPaths(days, i => i, n => n, 100);
  assert.equal((result.line.match(/M/g)||[]).length,3);
  assert.equal((result.area.match(/Z/g)||[]).length,3);
  assert.doesNotMatch(result.line,/L2,/);
});

test("heatmap scale stays tied to the pollutant across all stations", () => {
  const scale = heatScale(snapshot,"PM10");
  assert.ok(snapshot.series.filter(s=>s.pollutant==="PM10").every(s=>s.heatmap.every(c=>c.mean===null || c.mean<=scale)));
  assert.equal(referenceFor("PM10"),45);
  assert.equal(referenceFor("PM2.5"),15);
});

function boot(saved, dark, blocked=false) {
  const document = {documentElement:{dataset:{}}};
  runInNewContext(themeScript,{document,localStorage:{getItem(){if(blocked)throw Error("blocked");return saved;}},matchMedia(){return {matches:dark};}});
  return document.documentElement.dataset.theme;
}
test("saved theme wins before paint; blocked storage follows the system", () => {
  assert.equal(boot("dark",false),"dark");
  assert.equal(boot("light",true),"light");
  assert.equal(boot("system",true),"dark");
  assert.equal(boot(null,false),"light");
  assert.equal(boot("invalid",true),"dark");
  assert.equal(boot(null,true,true),"dark");
});

function luminance(hex) {
  const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
}
test("light and dark theme text pairs reach WCAG AA normal-text contrast", () => {
  const css=readFileSync(new URL("../app/globals.css",import.meta.url),"utf8");
  for(const section of [css.match(/:root\s*\{([^}]+)\}/)[1],css.match(/:root\[data-theme="dark"\]\s*\{([^}]+)\}/)[1]]) {
    const colors=Object.fromEntries([...section.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map(m=>[m[1],m[2]]));
    for(const [fg,bg] of [["ink","canvas"],["ink","surface"],["muted","raised"],["muted","sidebar"],["accent-strong","accent-soft"],["warm","warm-soft"],["selected-text","accent"]]) {
      const a=luminance(colors[fg]),b=luminance(colors[bg]);
      assert.ok((Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5,`${fg} on ${bg} failed`);
    }
  }
});
