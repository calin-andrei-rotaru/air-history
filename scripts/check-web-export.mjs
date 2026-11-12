import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createHash } from "node:crypto";

const root=fileURLToPath(new URL("../",import.meta.url));
const out=join(root,"web/out");
const source=readFileSync(join(root,"web/public/data/snapshot.json"));
const snapshot=JSON.parse(source);
const routes=["/","/statii/","/rapoarte/","/metodologie/","/poluanti/","/resurse/",...snapshot.stations.map(s=>`/statii/${s.id}/`)];
let links=0;
for(const route of routes) {
  const html=readFileSync(join(out,route,"index.html"),"utf8");
  assert.match(html,/<html[^>]+lang="ro"/);
  assert.equal((html.match(/<main\b/g)||[]).length,1,`${route}: one main landmark`);
  assert.match(html,/id="continut"/);
  assert.match(html,/CC BY 4\.0/);
  assert.match(html,/Proiect independent/);
  for(const [,raw] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url=new URL(raw.replaceAll("&amp;","&"),`https://export.local${route}`);
    if(url.origin!=="https://export.local") continue;
    const target=join(out,decodeURIComponent(url.pathname),url.pathname.endsWith("/")?"index.html":"");
    assert.ok(existsSync(target),`${route}: broken exported asset/link ${url.pathname}`);
    links++;
  }
}
const exported=readFileSync(join(out,"data/snapshot.json"));
assert.ok(source.equals(exported),"Public snapshot bytes must stay identical");
console.log(JSON.stringify({routes:routes.length,internalLinksAndAssets:links,snapshotSha256:createHash("sha256").update(exported).digest("hex"),checks:"Romanian HTML, one main landmark, attribution, local links/assets, identical snapshot",browserVerification:false},null,2));
