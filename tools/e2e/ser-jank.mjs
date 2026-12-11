// Where the savanna's frame time goes, scenario by scenario: node ser-jank.mjs [--mobile] [--out dir] [--frames 90] [--only a,b]
//   [--profile] [--dpr 2] [--w 1440 --h 900]
// Scenarios: idle (the opening view), orbit (the eye circling the island), zoom (in to the lions on the rock), close (held on the
// lions), gust (the same in full wind), hunt (the lioness sent hunting, the eye following), switch (out to the default yard and
// back). __cyNoHold is set, so the app's pacing draws a frame as soon as the last is off the GPU: the interval between drawn
// frames is then the GPU's frame time (on SwiftShader a CPU rasteriser's). Per frame, in the page: the JS of every animation-frame callback (the app's whole frame: update, culling, three's
// render calls), the savanna's own update (__serU), the GL calls that stall or upload (readPixels, getBufferSubData,
// clientWaitSync, finish, compile/link, buffer and texture uploads, with bytes), long tasks and heap drops over 2 MB (GC).
// Reported per scenario: mean, p50, p95, p99 and worst frame JS, frames over 16.7 / 33 ms, update share, and with --profile the
// functions with the most self time (CDP sampling profiler). Under SwiftShader the GPU work runs on the CPU in another process, so
// the frame interval is not a real GPU's; the JS per frame and the stalls are what carry over to a Mac.
import path from "node:path";
import fs from "node:fs";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const mobile = argv.includes("--mobile"), OUT = opt("--out", "/tmp/jank"), NF = +opt("--frames", 90), PROF = argv.includes("--profile");
const ONLY = opt("--only", "idle,orbit,zoom,close,gust,hunt,switch").split(","), W = +opt("--w", 1440), H = +opt("--h", 900), DPR = +opt("--dpr", 2);
fs.mkdirSync(OUT, {recursive: true});
const srv = await serve(ROOT);
const {browser, page} = await (async () => {
  const o = await open("about:blank", {mobile, log: false, w: W, h: H});
  if (!mobile) await o.page.setViewport({width: W, height: H, deviceScaleFactor: DPR});
  await o.page.evaluateOnNewDocument(() => {
    window.__cyNoHold = 1;const J = window.__jk = {f: [], cur: null, long: []};
    const fr = () => {const t = performance.now();if (!J.cur || t - J.cur.t0 > 4) {J.cur = {t0: t, js: 0, up: 0, gl: {}, mb: 0, heap: 0, dr: 0};J.f.push(J.cur)}return J.cur};
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(ts => {const c = fr(), t = performance.now();try {return cb(ts)} finally {c.js += performance.now() - t;
      if (performance.memory) c.heap = performance.memory.usedJSHeapSize}});
    const P = WebGL2RenderingContext.prototype, wrap = (n, sz) => {const o = P[n];if (!o) return;P[n] = function (...a) {const c = J.cur, t = performance.now();
      try {return o.apply(this, a)} finally {if (c) {const g = c.gl[n] || (c.gl[n] = [0, 0]);g[0]++;g[1] += performance.now() - t;if (sz) c.mb += sz(a) / 1e6}}}};
    const bytes = a => {for (const x of a) if (x && x.byteLength != null) return x.byteLength;return 0};
    for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {const o = P[n];P[n] = function (...a) {if (J.cur) J.cur.dr++;return o.apply(this, a)}}
    for (const n of ["readPixels", "getBufferSubData", "clientWaitSync", "finish", "flush", "linkProgram", "compileShader", "getProgramParameter", "getShaderParameter", "getError", "getSyncParameter"]) wrap(n);
    for (const n of ["bufferData", "bufferSubData", "texImage2D", "texSubImage2D", "texImage3D", "texSubImage3D", "compressedTexImage2D"]) wrap(n, bytes);
    try {new PerformanceObserver(l => {for (const e of l.getEntries()) J.long.push([Math.round(e.startTime), Math.round(e.duration)])}).observe({type: "longtask", buffered: true})} catch {}
  });
  await o.page.goto(`${srv.url}/serengeti/?debug=1`, {waitUntil: "domcontentloaded", timeout: 600000});
  return o;
})();
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.waitForFunction(() => window.__serMd, {timeout: 300000, polling: 500}).catch(() => {});
await page.waitForFunction(() => !document.querySelector("#ld") || getComputedStyle(document.querySelector("#ld")).opacity < .02, {timeout: 180000, polling: 500}).catch(() => {});
await page.evaluate(() => {const J = window.__jk, U = window.__serU;window.__serU = dt => {const t = performance.now();try {return U(dt)} finally {if (J.cur) J.cur.up += performance.now() - t}}});
await sleep(6000);
const cdp = PROF ? await page.createCDPSession() : null;
if (cdp) {await cdp.send("Profiler.enable");await cdp.send("Profiler.setSamplingInterval", {interval: 200})}
/* each scenario: a per-frame driver run in the page for NF drawn frames (camera paths in island metres, through the QA hook) */
const SCEN = {
  idle: `()=>{}`,
  orbit: `(i,Q)=>{const a=i/N*Math.PI*1.2,r=26;Q.lookAt(Math.sin(a)*r,13,Math.cos(a)*r,0,0,0)}`,
  zoom: `(i,Q)=>{const a=Q.AG[13],u=i/N,e=u*u*(3-2*u),y=Q.gS(a.x,a.z);Q.lookAt(a.x-28+25*e,y+14-12.6*e,a.z+20-17.5*e,a.x,y+.4,a.z)}`,
  close: `(i,Q)=>{const a=Q.AG[13],y=Q.gS(a.x,a.z),b=i/N*.5;Q.lookAt(a.x-3*Math.cos(b),y+1.4,a.z+2.5+Math.sin(b),a.x,y+.4,a.z);Q.Ct.wind=.35}`,
  gust: `(i,Q)=>{const a=Q.AG[13],y=Q.gS(a.x,a.z),b=i/N*.5;Q.lookAt(a.x-3*Math.cos(b),y+1.4,a.z+2.5+Math.sin(b),a.x,y+.4,a.z);Q.Ct.wind=1}`,
  hunt: `(i,Q)=>{const a=Q.AG[14];if(i===0){Q.Ct.wind=.35;Q.act(14,"hunt")}const y=Q.gS(a.x,a.z);Q.lookAt(a.x-Math.sin(a.yaw)*9,y+4,a.z-Math.cos(a.yaw)*9,a.x,y+.5,a.z)}`
};
const stats = (F0, L) => {const F = F0.filter(f => f.dr > 0), skipped = F0.length - F.length, di = [];for (let i = 1; i < F.length; i++) di.push(F[i].t0 - F[i - 1].t0);di.sort((a, b) => a - b);const dq = p => +(di[Math.min(di.length - 1, Math.floor(di.length * p))] || 0).toFixed(1), js = F.map(f => f.js).sort((a, b) => a - b), q = p => +(js[Math.min(js.length - 1, Math.floor(js.length * p))] || 0).toFixed(1), r = x => +x.toFixed(1);
  const gl = {};for (const f of F) for (const k in f.gl) {const g = gl[k] || (gl[k] = [0, 0]);g[0] += f.gl[k][0];g[1] += f.gl[k][1]}
  let gc = 0;for (let i = 1; i < F.length; i++) if (F[i - 1].heap - F[i].heap > 2e6) gc++;
  const iv = [];for (let i = 1; i < F.length; i++) iv.push(F[i].t0 - F[i - 1].t0);
  return {frames: F.length, skipped, drawnMed: dq(.5), drawnP95: dq(.95), drawnWorst: dq(1), draws: Math.round(F.reduce((a, f) => a + f.dr, 0) / Math.max(1, F.length)), jsMean: r(js.reduce((a, b) => a + b, 0) / Math.max(1, js.length)), p50: q(.5), p95: q(.95), p99: q(.99), worst: r(js[js.length - 1] || 0),
    over16: js.filter(x => x > 16.7).length, over33: js.filter(x => x > 33).length, upMean: r(F.reduce((a, f) => a + f.up, 0) / Math.max(1, F.length)),
    upWorst: r(Math.max(0, ...F.map(f => f.up))), intervalMed: r(iv.sort((a, b) => a - b)[iv.length >> 1] || 0), mbUp: r(F.reduce((a, f) => a + f.mb, 0)), gcDrops: gc,
    long: L.length, longMax: Math.max(0, ...L.map(x => x[1])), gl: Object.fromEntries(Object.entries(gl).map(([k, v]) => [k, [v[0], r(v[1])]]))}};
const res = {};
async function profiled(name, fn) {
  if (cdp) await cdp.send("Profiler.start");
  const out = await fn();
  if (cdp) {const {profile} = await cdp.send("Profiler.stop");const self = new Map(), N = new Map(profile.nodes.map(n => [n.id, n]));
    const dt = profile.timeDeltas;const cnt = new Map();profile.samples.forEach((id, i) => cnt.set(id, (cnt.get(id) || 0) + (dt[i] || 0)));
    for (const [id, us] of cnt) {const n = N.get(id), c = n.callFrame, k = `${c.functionName || "(anon)"} ${path.basename(c.url || "")}:${c.lineNumber + 1}:${c.columnNumber + 1}`;self.set(k, (self.get(k) || 0) + us)}
    out.top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([k, us]) => [k, +(us / 1000).toFixed(1)])}
  return out}
for (const name of ONLY) {
  if (name === "switch") {
    res.switch = await profiled(name, () => page.evaluate(async NFR => {const J = window.__jk, nf = () => new Promise(r => requestAnimationFrame(() => r()));
      const t0 = performance.now(), i0 = J.f.length, l0 = J.long.length;document.querySelector("[data-y=def]").click();for (let i = 0; i < 40; i++) await nf();
      const i1 = J.f.length;document.querySelector("[data-y=serengeti]").click();for (let i = 0; i < NFR; i++) await nf();
      return {out: J.f.slice(i0, i1), back: J.f.slice(i1), long: J.long.slice(l0).filter(x => x[0] >= t0)}}, NF)).then(r => ({out: stats(r.out, []), ...stats(r.back, r.long), top: r.top}));
    console.log("switch", JSON.stringify(res.switch));continue}
  const raw = await profiled(name, () => page.evaluate(async (src, NFR) => {const Q = window.__serQA(), J = window.__jk, N = NFR, drv = eval(`(N=>${src})(${NFR})`);
    const t0 = performance.now(), i0 = J.f.length, l0 = J.long.length;
    await new Promise(res => {let i = 0;const go = () => {try {drv(i, Q)} catch (e) {}if (++i >= N) {requestAnimationFrame(() => res());return}requestAnimationFrame(go)};requestAnimationFrame(go)});
    return {F: J.f.slice(i0), L: J.long.slice(l0).filter(x => x[0] >= t0)}}, SCEN[name], NF));
  res[name] = {...stats(raw.F, raw.L), top: raw.top};console.log(name, JSON.stringify(res[name]));
  await page.screenshot({path: path.join(OUT, `${name}${mobile ? "_m" : ""}.png`)});
}
fs.writeFileSync(path.join(OUT, `jank${mobile ? "_m" : ""}.json`), JSON.stringify(res, null, 1));
await browser.close();
srv.close();
