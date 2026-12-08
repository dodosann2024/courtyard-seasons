// Where the Serengeti's triangles go: node ser-tris.mjs [--mobile]. Sums each visible mesh's triangles (times its instance
// count) by kind, and notes which kinds also draw into the shadow map and the pond's mirror.
import path from "node:path";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const mobile = process.argv.includes("--mobile");
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await sleep(4000);
const r = await page.evaluate(() => {
  const Q = window.__serQA(), out = {};
  Q.root.traverse(o => {
    if (!(o.isMesh || o.isPoints) || !o.visible) return;
    let p = o, vis = true;while (p) {if (!p.visible) vis = false;p = p.parent}if (!vis) return;
    const g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3, k = o.isInstancedMesh ? o.count : 1;
    const key = (o.material && o.material.customProgramCacheKey && o.material.customProgramCacheKey().slice(0, 12)) || o.material.type;
    const e = out[key] || (out[key] = {meshes: 0, tris: 0, shadow: 0, mirror: 0});
    e.meshes++;e.tris += Math.round(n * k);if (o.castShadow) e.shadow += Math.round(n * k);if (o.userData.refl) e.mirror += Math.round(n * k)});
  return out});
const rows = Object.entries(r).sort((a, b) => b[1].tris - a[1].tris);
for (const [k, v] of rows) console.log(k.padEnd(14), JSON.stringify(v));
console.log("total", rows.reduce((s, [, v]) => s + v.tris, 0));
await browser.close();srv.close();
