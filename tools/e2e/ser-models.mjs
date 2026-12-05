// Serengeti photoreal models: node ser-models.mjs [--mobile]
// Reports, for each species drawn from a GLB: the file fetched, its bytes on the wire, the time from the request to the parsed
// model, whether every animal of that species swapped to it, and the JS heap; then the textures the renderer holds in the
// savanna and after switching away to the default yard (the models' textures are freed on exit).
import {serve, open, sleep} from "./ser-lib.mjs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const mobile = process.argv.includes("--mobile");
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, log: false});
const t0 = Date.now();
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 250});
const readyS = (Date.now() - t0) / 1000;
await sleep(4000);
const r = await page.evaluate(() => {const Q = window.__serQA(), out = {};
  for (const sp in Q.md.st) {const s = Q.md.st[sp], e = performance.getEntriesByType("resource").find(x => x.name.endsWith("/" + s.file + ".glb"));
    out[sp] = {file: s.file + ".glb", bytes: e ? e.encodedBodySize || e.transferSize : s.bytes, fetchMs: e ? Math.round(e.duration) : null, loadMs: s.ms, err: s.err || null,
      swapped: Q.AG.filter(a => a.geo === sp).map(a => !!a.md), heapAfterMB: s.heapMB}}
  const P = Q.Cn.properties, held = [];for (const sp in Q.md.ready) for (const t of Q.md.ready[sp].tex) held.push(!!(P && P.get(t).__webglTexture));
  return {models: out, modelTexturesOnGpu: held.filter(Boolean).length + "/" + held.length, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    textures: Q.Cn.info.memory.textures, err: window.__serErr || null}});
await page.evaluate(() => window.__style && window.__style("def"));
await sleep(12000);
const after = await page.evaluate(() => {const Q = window.__serQA(), P = Q.Cn.properties, held = [];
  for (const sp in Q.md.ready) for (const t of Q.md.ready[sp].tex) held.push(!!(P && P.get(t).__webglTexture));
  return {textures: Q.Cn.info.memory.textures, modelTexturesStillOnGpu: held.filter(Boolean).length + "/" + held.length,
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null}});
console.log(JSON.stringify({mode: mobile ? "mobile" : "desktop", readyS, ...r, afterSwitchToDef: after}, null, 1));
await browser.close();srv.close();
