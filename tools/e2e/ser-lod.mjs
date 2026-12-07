// Level-of-detail report for the Serengeti: node ser-lod.mjs [--mobile]. For each animal from the default orbit view: its
// projected height in pixels, the level drawn and that level's triangles; and the triangles of every level of each model.
import path from "node:path";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const mobile = process.argv.includes("--mobile");
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await sleep(4000);
const r = await page.evaluate(() => {
  const Q = window.__serQA(), tri = g => g ? Math.round((g.index ? g.index.count : g.attributes.position.count) / 3) : 0, out = {animals: [], levels: {}};
  for (const a of Q.AG) {
    const e = {geo: a.geo, s: +a.s.toFixed(2), px: a.px != null ? +a.px.toFixed(1) : null};
    if (a.md) {e.lv = a.md.lv;const L = a.md.L;e.tris = ["LOD0", "LOD1", "LOD2"].map(n => L[n] ? tri(L[n].geometry) : 0);
      if (!out.levels[a.geo]) out.levels[a.geo] = e.tris}
    else {e.lv = a.lv;e.tris = tri(a.m.geometry)}
    out.animals.push(e)}
  return out});
console.log(JSON.stringify(r.levels));
for (const a of r.animals) console.log(JSON.stringify(a));
await browser.close();srv.close();
