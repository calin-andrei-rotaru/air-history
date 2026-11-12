import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createRequire } from "node:module";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as air from "../lib/air.ts";
import * as theme from "../lib/theme.ts";

// Render the actual TSX component in Node. This tests SVG output, not a browser.
const require=createRequire(import.meta.url);
const source=readFileSync(new URL("../app/analysis-components.tsx",import.meta.url),"utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
const module={exports:{}};
new Function("require","module","exports",compiled)(id=>id==="../lib/air"?air:id==="../lib/theme"?theme:require(id),module,module.exports);
const {Trend}=module.exports;

test("actual daily chart renders one day, short ranges and all-null days without invalid SVG",()=>{
  for(const length of [1,2,3,7,30]) for(const missing of [false,true]) {
    const days=Array.from({length},(_,i)=>({date:`2026-10-${String(i+1).padStart(2,"0")}`,mean:missing?null:10+i,validCount:missing?0:24,expectedCount:24,coverage:missing?0:1}));
    const html=renderToStaticMarkup(createElement(Trend,{days,pollutant:"PM10"}));
    assert.doesNotMatch(html,/NaN|Infinity|undefined/);
    assert.match(html,/role="img"/);
    assert.match(html,/Ziua inspectată/);
    if(missing) assert.match(html,/Date insuficiente/);
  }
});
