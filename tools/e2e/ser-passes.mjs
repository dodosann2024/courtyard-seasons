// Where each frame's triangles go, pass by pass: node ser-passes.mjs [--mobile] [--frames 6]. Splits the renderer's
// triangles into the shadow map, the pond's mirror and the main view, and counts the animals the mirror leaves out.
import {serve, open, sleep} from "./ser-lib.mjs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), mobile = argv.includes("--mobile"), fi = argv.indexOf("--frames"), N = fi >= 0 ? +argv[fi + 1] : 6;
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.evaluate(() => document.body.classList.add("col", "snc"));
await sleep(8000);
const r = await page.evaluate(n => new Promise(res => {
  const Q = window.__serQA(), R = Q.Cn, I = R.info.render, AG = Q.AG || [], SC = Q.root.parent;
  R.info.autoReset = false;
  const F = [];let cur = null, depth = 0;
  const rr = R.render.bind(R), sr = R.shadowMap.render.bind(R.shadowMap);
  R.shadowMap.render = (...a) => {const t = I.triangles, c = I.calls;sr(...a);if (cur) {cur.shadow += I.triangles - t;cur.shadowCalls += I.calls - c}};
  R.render = (s, c) => {depth++;const t = I.triangles, k = I.calls;
    if (depth === 1 && s === SC) cur = {t0: t, c0: k, shadow: 0, mirror: 0, shadowCalls: 0, mirrorCalls: 0, hidden: 0, animals: AG.length};
    if (depth === 2 && cur) cur.hidden = AG.filter(a => !(a.mp || a.m).visible).length;
    rr(s, c);
    if (depth === 2 && cur) {cur.mirror += I.triangles - t;cur.mirrorCalls += I.calls - k}
    if (depth === 1 && s === SC && cur) {cur.total = I.triangles - cur.t0;cur.calls = I.calls - cur.c0;cur.main = cur.total - cur.shadow - cur.mirror;delete cur.t0;delete cur.c0;F.push(cur);cur = null;
      if (F.length >= n) {R.render = rr;R.shadowMap.render = sr;R.info.autoReset = true;res(F)}}
    depth--};
  }), N);
const avg = k => Math.round(r.reduce((s, f) => s + f[k], 0) / r.length);
console.log(JSON.stringify({mode: mobile ? "mobile" : "desktop", frames: r, mean: {total: avg("total"), calls: avg("calls"), main: avg("main"), shadow: avg("shadow"), mirror: avg("mirror")}}, null, 1));
await browser.close();srv.close();
