// Reference shots of the sky ocean, for side-by-side comparison with the Serengeti: node sea-shot.mjs [--mobile] [--out dir] [name ...]
// front is the shared default orbit view; the others move the camera in toward the galleon at a fraction k of that distance.
import path from "node:path";
import fs from "node:fs";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2);
const mobile = argv.includes("--mobile");
const oi = argv.indexOf("--out");
const OUT = oi >= 0 ? argv[oi + 1] : "/tmp/seashots";
const want = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--out");
fs.mkdirSync(OUT, {recursive: true});

// k: distance as a fraction of the default orbit distance; az: azimuth offset (rad); el: elevation (rad); tgt: "ship" or "disc"
const SHOTS = {
  front: {mode: "sunset"},
  side: {mode: "sunset", k: 1, az: 1.57, el: .2, tgt: "disc"},
  mid: {mode: "sunset", k: .45, az: .5, el: .28, tgt: "ship"},
  near: {mode: "sunset", k: .2, az: .8, el: .18, tgt: "ship"},
  dusk: {mode: "sunset"},
  night: {mode: "full"},
  rain: {mode: "day", weather: "hrain"},
  // last: a near-vertical camera can leave the orbit controls in a state that blanks later shots
  top: {mode: "day", k: 1.2, az: 0, el: 1.3, tgt: "disc"},
};
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/sea/?nosw=1&debug=1`, {mobile, log: false});
await page.waitForFunction(() => window.__seaReady && window.__sea, {timeout: 1200000, polling: 500});
await page.evaluate(() => {document.body.classList.add("col", "snc");const s = document.createElement("style");s.textContent = ".p,#snd,#fab,#hd,header,.brand,#info,body>.t{display:none!important}";document.head.appendChild(s)});
await sleep(8000);
if (argv.includes("--perf")) {
  // draw calls and triangles per presented frame in the default view, counted the way ser-perf.mjs does
  const r = await page.evaluate(() => new Promise(res => {const gl = document.querySelector("canvas").getContext("webgl2"), R = window.__sea.Cn;
    let cur = null, drew = false, calls = 0, tris = 0, nf = 0;const t0 = performance.now(), bf = gl.bindFramebuffer.bind(gl), da = gl.drawArrays.bind(gl), de = gl.drawElements.bind(gl);
    gl.bindFramebuffer = (a, b) => {cur = b;return bf(a, b)};gl.drawArrays = (...a) => {if (cur === null) drew = true;return da(...a)};gl.drawElements = (...a) => {if (cur === null) drew = true;return de(...a)};
    R.info.autoReset = false;
    const tick = t => {if (drew) {drew = false;calls += R.info.render.calls;tris += R.info.render.triangles;nf++}R.info.reset();
      if (t - t0 < 20000) requestAnimationFrame(tick);else {R.info.autoReset = true;res({drawCallsPerFrame: Math.round(calls / Math.max(1, nf)), trianglesPerFrame: Math.round(tris / Math.max(1, nf)), frames: nf})}};
    requestAnimationFrame(tick)}));
  console.log(JSON.stringify({mode: mobile ? "mobile" : "desktop", sea: r}));await browser.close();srv.close();process.exit(0)}
await page.evaluate(() => {const S = window.__sea;window.__cam0 = {p: S.De.position.clone(), t: S.Ce ? S.Ce.target.clone() : null}});
for (const n of want.length ? want : Object.keys(SHOTS)) {
  const s = SHOTS[n];
  await page.evaluate(s => {
    const S = window.__sea, c = window.__cam0;
    window.__set({mode: s.mode, weather: s.weather || "sun", ct: "scattered", night: s.mode === "full"});
    if (!s.k) {S.De.position.copy(c.p);if (S.Ce) {S.Ce.target.copy(c.t);S.Ce.update()}S.De.lookAt(c.t);return}
    const t = s.tgt === "ship" ? S.ship.getWorldPosition(c.t.clone()) : c.t.clone(), d = c.p.distanceTo(c.t) * s.k;
    const a0 = Math.atan2(c.p.x - c.t.x, c.p.z - c.t.z) + s.az;
    S.De.position.set(t.x + Math.sin(a0) * Math.cos(s.el) * d, t.y + Math.sin(s.el) * d, t.z + Math.cos(a0) * Math.cos(s.el) * d);
    if (S.Ce) {S.Ce.minDistance = .02;S.Ce.target.copy(t);S.Ce.update()}S.De.lookAt(t)}, s);
  await sleep(s.weather ? 20000 : 9000);
  const f = path.join(OUT, `sea_${n}${mobile ? "_m" : ""}.png`);
  await page.screenshot({path: f});
  console.log("shot", f);
}
await browser.close();srv.close();
