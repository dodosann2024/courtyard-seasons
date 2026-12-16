// Scene-switch stress on an emulated iPhone with a throttled CPU: runs a list of switches through the scene panel and, per
// switch, records the time from the click until the new scene is in (go() done, the desert's models parsed, the savanna's
// warm-up done), the longest main-thread task, the GPU memory the page holds (every WebGL buffer, texture and renderbuffer
// allocation counted in and every delete counted out) and the JS heap after a forced GC; then optionally the savanna's orbit
// (frames drawn per second and main-thread ms per frame).
// node tools/e2e/switch-stress.mjs [--origin URL] [--order a,b,c] [--rounds 1] [--cpu 4] [--orbit 10] [--out file.json]
//   [--settle ms] [--max-task ms] [--max-switch ms] [--max-growth MB] [--max-first ms] [--max-warm ms] [--max-prep ms]
//   [--max-any-first ms] [--all-warm] [--pace] [--far]   (limits make it exit 1, for CI; --all-warm: every switch must find its scene ready)
// --settle: before each click, wait (at most that long) until the scene in view has made its neighbours ready in the background,
// as a visitor looking at a scene for a while gives it time to. Per switch: first = click to the first frame of the new scene on
// the screen (the page turn starting), ms = click to the switch done; warm = the new scene was ready beforehand (nothing to
// prepare), prep = the scene's own preparation (app.js), pill = when the progress pill came up; the --max-first, --max-warm and
// --max-prep limits apply to warm switches into walled yards, which must also show no pill before the 1 s fallback.
// --far: in a walled yard, settling also waits for the walled yards further off to be built, polished and their programs linked in
// the background (the app does that only while a walled yard is in view).
// --max-any-first applies to every switch, cold or warm (first frame: the page turn onto the new scene's poster starting;
// live = when the poster starts fading into the live scene).
// --pace keeps the page's own pacing of software-GL frames (without it every frame is drawn, to measure their cost).
// Without --origin it serves this checkout. SHOTS=dir saves a screenshot after each switch.
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer from "puppeteer-core";
import {CHROME, ARGS, IPHONE, serve, sleep} from "./ser-lib.mjs";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const srv = arg("origin") ? null : await serve(ROOT);
const ORIGIN = arg("origin", srv && srv.url);
const ORDER = arg("order", "desert,serengeti,cn,eu,jp,kr,def,sea,kr,jp,eu,cn,serengeti,desert,def").split(",");
const ROUNDS = +arg("rounds", 1), CPU = +arg("cpu", 4), ORBIT = +arg("orbit", 0), OUT = arg("out", "");
const MAXT = +arg("max-task", 0), MAXS = +arg("max-switch", 0), MAXG = +arg("max-growth", 0), START = arg("start", "def");
const ALLWARM = process.argv.includes("--all-warm"), PACE = process.argv.includes("--pace"), SETTLE = +arg("settle", 0), MAXF = +arg("max-first", 0), MAXW = +arg("max-warm", 0), MAXP = +arg("max-prep", 0), MAXA = +arg("max-any-first", 0), FAR = process.argv.includes("--far");
const SW_MS = +(process.env.SWITCH_MS || 300000), SHOTS = process.env.SHOTS;

/* in the page before any script: long tasks, and a ledger of the bytes each WebGL object holds */
function probe(noHold) {
  if (noHold) window.__cyNoHold = true;try {localStorage.setItem("cyCol", "1");localStorage.removeItem("cyStyle")} catch {}
  const LT = window.__lt = [];try {new PerformanceObserver(l => {for (const e of l.getEntries()) LT.push([e.startTime, e.duration])}).observe({type: "longtask", buffered: true})} catch {}
  const M = window.__gpuM = {bytes: 0, peak: 0, lost: 0, restored: 0}, sz = new Map(), lv = new WeakMap();
  const add = (o, k, b) => {let m = lv.get(o);if (!m) lv.set(o, m = new Map());const p = m.get(k) || 0;m.set(k, b);const t = (sz.get(o) || 0) + b - p;sz.set(o, t);M.bytes += b - p;M.peak = Math.max(M.peak, M.bytes)};
  const del = o => {if (!o || !sz.has(o)) return;M.bytes -= sz.get(o);sz.delete(o);lv.delete(o)};
  const BPP = f => ({0x8058: 4, 0x881A: 8, 0x8814: 16, 0x822F: 4, 0x8230: 8, 0x822D: 2, 0x822E: 4, 0x8229: 1, 0x822B: 2, 0x81A5: 2, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4, 0x8CAD: 8, 0x8C43: 4, 0x8051: 3, 0x1908: 4, 0x1907: 3, 0x8C3A: 4, 0x8C3D: 4})[f] || 4;
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue;const P = C.prototype, w = (k, f) => {const o = P[k];if (o) P[k] = function (...a) {f.call(this, a);return o.apply(this, a)}};
    const bound = gl => gl.__b || (gl.__b = {buf: {}, tex: {}, rb: null, unit: 0x84C0});
    w("bindBuffer", function (a) {bound(this).buf[a[0]] = a[1]});
    w("bindTexture", function (a) {const b = bound(this);(b.tex[b.unit] || (b.tex[b.unit] = {}))[a[0]] = a[1]});
    w("activeTexture", function (a) {bound(this).unit = a[0]});
    w("bindRenderbuffer", function (a) {bound(this).rb = a[1]});
    const tex = (gl, t) => {const b = bound(gl);const u = b.tex[b.unit] || {};return u[t === 0x8513 || (t >= 0x8515 && t <= 0x851A) ? 0x8513 : t]};
    w("bufferData", function (a) {const o = bound(this).buf[a[0]];if (o) add(o, 0, typeof a[1] === "number" ? a[1] : a[1] ? a[1].byteLength : 0)});
    w("texImage2D", function (a) {const o = tex(this, a[0]);if (!o) return;let wd, ht;if (a.length >= 8 && typeof a[3] === "number") {wd = a[3];ht = a[4]} else {const s = a[a.length - 1] || {};wd = s.width || s.videoWidth || s.displayWidth || 0;ht = s.height || s.videoHeight || s.displayHeight || 0}add(o, a[0] + ":" + a[1], wd * ht * BPP(a[2]))});
    w("texImage3D", function (a) {const o = tex(this, a[0]);if (o) add(o, "3:" + a[1], a[3] * a[4] * a[5] * BPP(a[2]))});
    w("compressedTexImage2D", function (a) {const o = tex(this, a[0]);if (o) add(o, a[0] + ":" + a[1], a[6] ? a[6].byteLength : 0)});
    w("compressedTexImage3D", function (a) {const o = tex(this, a[0]);if (o) add(o, "3:" + a[1], a[7] ? a[7].byteLength : 0)});
    w("texStorage2D", function (a) {const o = tex(this, a[0]);if (o) add(o, "s", a[3] * a[4] * BPP(a[2]) * (a[1] > 1 ? 4 / 3 : 1) * (a[0] === 0x8513 ? 6 : 1))});
    w("texStorage3D", function (a) {const o = tex(this, a[0]);if (o) add(o, "s", a[3] * a[4] * a[5] * BPP(a[2]) * (a[1] > 1 ? 4 / 3 : 1))});
    w("renderbufferStorage", function (a) {const o = bound(this).rb;if (o) add(o, 0, a[2] * a[3] * BPP(a[1]))});
    w("renderbufferStorageMultisample", function (a) {const o = bound(this).rb;if (o) add(o, 0, a[3] * a[4] * BPP(a[2]) * Math.max(1, a[1]))});
    for (const k of ["deleteBuffer", "deleteTexture", "deleteRenderbuffer"]) w(k, a => del(a[0]));
  }
  /* when the progress pill comes up (a switch that has to prepare for over a second) */
  window.__pillAt = [];addEventListener("DOMContentLoaded", () => {const tp = document.getElementById("tp");if (tp) new MutationObserver(() => {tp.classList.contains("on") && window.__pillAt.push(performance.now())}).observe(tp, {attributes: true, attributeFilter: ["class"]})});
  addEventListener("webglcontextlost", () => M.lost++, true);addEventListener("webglcontextrestored", () => M.restored++, true);
}

const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 3600000, args: ARGS});
const page = await browser.newPage();
await page.emulate(IPHONE);
const errs = [];
page.on("pageerror", e => {errs.push(String(e).slice(0, 300));console.log("  [pageerror]", String(e).slice(0, 300))});
page.on("console", m => {if (m.type() === "error") console.log("  [console]", m.text().slice(0, 200))});
await page.evaluateOnNewDocument(probe, !PACE);
const cdp = await page.createCDPSession();
await page.goto(`${ORIGIN}/${START === "def" ? "" : START + "/"}?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000});
await page.waitForFunction(() => window.__ready && window.__firstFrame, {timeout: SW_MS, polling: 250});
await sleep(3000);
if (CPU > 1) await cdp.send("Emulation.setCPUThrottlingRate", {rate: CPU});

const heap = async () => {await cdp.send("HeapProfiler.collectGarbage");const m = await cdp.send("Performance.getMetrics").catch(() => null);
  const g = (m && m.metrics || []).find(x => x.name === "JSHeapUsedSize");return g ? g.value / 1048576 : 0};
await cdp.send("Performance.enable");
const done = y => page.evaluate(y => {const s = window.__cySw;if (!s || s.y !== y || !s.t1 || !window.__ready) return 0;
  if (y === "desert" && window.__desProg && !window.__desProg().done) return 0;
  if (window.__cyPrep && window.__cyPrep().busy) return 0;
  return s.t1}, y);
const res = [];let cur = START;const h0 = await heap();const g0 = await page.evaluate(() => window.__gpuM.bytes / 1048576);
console.log(`start ${START}: heap ${h0.toFixed(0)} MB, gpu ${g0.toFixed(0)} MB`);
for (let r = 0; r < ROUNDS; r++) for (const y of ORDER) {
  if (y === cur) continue;
  if (SETTLE) {const w0 = Date.now();while (Date.now() - w0 < SETTLE && !(await page.evaluate(([c, F]) => {const q = window.__cyPrep && window.__cyPrep();
    if (q && !q.warm) return true;if (!q || q.busy || q.pre) return false;const Y = ["def", "jp", "cn", "kr", "eu"], k = [...Y, "sea", "desert", "serengeti"], i = k.indexOf(c);
    /* where the app builds it in the background (__cyModPre): the sea made ready beside the eu yard */
    const M = !!window.__cyModPre;
    return [k[i - 1], k[i + 1]].every(n => !n || (Y.includes(n) || M && n === "sea" && c === "eu" ? !!q.warm[n] : true)) &&
      (!F || !q.lk || !Y.includes(c) || Y.every(n => n === c || q.warm[n] || q.lk[n]))}, [cur, FAR]).then(r => r).catch(() => false))) await sleep(5000)
    if (Date.now() - w0 >= SETTLE) console.log(`settle timed out in ${cur}:`, JSON.stringify(await page.evaluate(() => {const q = window.__cyPrep();return {warm: q.warm, pre: q.pre, log: q.prelog}})))}
  /* the panel opens, and the button is pressed once the page has taken the scene in view for the turn (as it does while
     a visitor looks over the panel) */
  await page.evaluate(() => document.body.classList.remove("col"));
  {const w0 = Date.now();while (Date.now() - w0 < 3e4 && !(await page.evaluate(() => !window.__cyPreOk || window.__cyPreOk()).catch(() => true))) await sleep(200)}
  const t0 = await page.evaluate(y => {const n = performance.now();
    const b = document.querySelector(`#gy [data-y="${y}"]`);b.click();return n}, y);
  let t1 = 0;const w0 = Date.now();
  while (!t1 && Date.now() - w0 < SW_MS) {await sleep(250);t1 = await done(y).catch(() => 0)}
  await sleep(500);
  const m = await page.evaluate((t0) => {const L = window.__lt.filter(e => e[0] + e[1] >= t0);return {maxTask: Math.round(Math.max(0, ...L.map(e => e[1]))), tasks: L.length,
    over50: Math.round(L.reduce((s, e) => s + Math.max(0, e[1] - 50), 0)), gpu: window.__gpuM.bytes / 1048576, lost: window.__gpuM.lost}}, t0);
  const hp = await heap();
  const ex = await page.evaluate(t0 => {const s = window.__cySw, q = window.__cyPrep && window.__cyPrep(), L = q && q.log[q.log.length - 1], d = L && L.t.find(e => e[0] === "done");
    return {tf: s && s.tf || 0, td: s && s.td || 0, warm: !!(L && L.hit), prep: L && L.y === s.y && d ? d[1] : -1, pill: (a => a.length ? Math.round(Math.min(...a) - t0) : -1)(window.__pillAt.filter(t => t >= t0)), ph: (L && L.y === s.y ? L.t.map(([k, t]) => k + ":" + t).join(" ") : "") + " | ui " + (s.ph || []).map(([k, t]) => k + ":" + t).join(" ")}}, t0);
  const row = {from: cur, to: y, ms: t1 ? Math.round(t1 - t0) : -1, first: ex.tf ? Math.round(ex.tf - t0) : -1, detail: ex.td ? Math.round(ex.td - t0) : -1, warm: ex.warm, prep: ex.prep, pill: ex.pill, ph: ex.ph, ...m, gpu: +m.gpu.toFixed(1), heap: +hp.toFixed(1)};
  res.push(row);console.log(`${cur}->${y}: ${row.ms} ms (first frame ${row.first} ms, live ${row.detail} ms${row.warm ? ", warm" : ""}${row.pill >= 0 ? `, pill at ${row.pill} ms` : ""}) [${row.ph}], longest task ${row.maxTask} ms (${row.tasks} tasks, ${row.over50} ms over 50), gpu ${row.gpu} MB, heap ${row.heap} MB${row.lost ? ", LOST " + row.lost : ""}`);
  if (SHOTS) {fs.mkdirSync(SHOTS, {recursive: true});await page.screenshot({path: `${SHOTS}/${String(res.length).padStart(2, "0")}_${y}.png`}).catch(() => {})}
  cur = y;
  if (!t1) {console.log("switch did not finish");break}
}
let orbit = null;
if (ORBIT > 0) {
  if (cur !== "serengeti") {await page.evaluate(() => document.querySelector('#gy [data-y="serengeti"]').click());const w0 = Date.now();while (!(await done("serengeti").catch(() => 0)) && Date.now() - w0 < SW_MS) await sleep(250)}
  await sleep(2000);
  orbit = await page.evaluate(async S => {window.__orbit && window.__orbit(true);const gl = document.querySelector("canvas[data-engine]").getContext("webgl2");
    let fr = 0, busy = 0;const ks = ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"], o = {};let dc = 0;
    for (const k of ks) {o[k] = gl[k];gl[k] = function (...a) {dc++;return o[k].apply(this, a)}}
    const t0 = performance.now(), lt0 = window.__lt.length;let last = t0, gaps = [];
    await new Promise(r => {const f = n => {if (dc) {fr++;dc = 0}gaps.push(n - last);last = n;if (n - t0 < S * 1e3) requestAnimationFrame(f);else r()};requestAnimationFrame(f)});
    for (const k of ks) delete gl[k];const T = (performance.now() - t0) / 1e3, L = window.__lt.slice(lt0);
    gaps.sort((a, b) => a - b);return {fps: +(fr / T).toFixed(1), rafHz: +(gaps.length / T).toFixed(1), p95gap: Math.round(gaps[Math.floor(gaps.length * .95)] || 0), maxTask: Math.round(Math.max(0, ...L.map(e => e[1]))), longTasks: L.length}}, ORBIT);
  console.log("serengeti orbit", JSON.stringify(orbit));
}
const ok = res.filter(r => r.ms > 0);
const sum = {origin: ORIGIN, cpu: CPU, switches: res.length, maxTask: Math.max(0, ...res.map(r => r.maxTask)), maxSwitch: Math.max(0, ...ok.map(r => r.ms)),
  heap0: +h0.toFixed(1), gpu0: +g0.toFixed(1), errs: errs.length, lost: Math.max(0, ...res.map(r => r.lost)), orbit};
const half = Math.floor(res.length / 2);
if (res.length >= 4) {sum.heapGrowth = +(res[res.length - 1].heap - res[half - 1].heap).toFixed(1);sum.gpuGrowth = +(res[res.length - 1].gpu - res[half - 1].gpu).toFixed(1)}
const W = res.filter(r => r.warm);sum.warm = W.length;sum.maxWarmFirst = Math.max(0, ...W.map(r => r.first));sum.maxWarm = Math.max(0, ...W.map(r => r.ms));sum.maxWarmPrep = Math.max(0, ...W.map(r => r.prep));sum.warmPills = W.filter(r => r.pill >= 0).length;sum.earlyPills = W.filter(r => r.pill >= 0 && r.pill < 950).length;
sum.maxFirst = Math.max(0, ...res.map(r => r.first < 0 ? 1e9 : r.first));sum.maxDetail = Math.max(0, ...res.map(r => r.detail));
console.log("SUMMARY", JSON.stringify(sum));
if (OUT) fs.writeFileSync(OUT, JSON.stringify({sum, res}, null, 1));
await browser.close();srv && srv.close();
const bad = [];
if (MAXT && sum.maxTask > MAXT) bad.push(`longest task ${sum.maxTask} ms > ${MAXT}`);
if (MAXS && (sum.maxSwitch > MAXS || ok.length < res.length)) bad.push(`switch ${sum.maxSwitch} ms > ${MAXS} or unfinished`);
if (MAXG && (sum.heapGrowth > MAXG || sum.gpuGrowth > MAXG)) bad.push(`memory grew ${sum.heapGrowth}/${sum.gpuGrowth} MB > ${MAXG}`);
if ((MAXF || MAXW) && !W.length) bad.push("no switch into a scene made ready beforehand");
if (ALLWARM && W.length < res.length) bad.push(`${res.length - W.length} switch(es) into a scene not made ready beforehand`);
if (MAXF && sum.maxWarmFirst > MAXF) bad.push(`first frame of a warm switch ${sum.maxWarmFirst} ms > ${MAXF}`);
if (MAXW && sum.maxWarm > MAXW) bad.push(`warm switch ${sum.maxWarm} ms > ${MAXW}`);
if (MAXP && sum.maxWarmPrep > MAXP) bad.push(`preparation of a warm switch ${sum.maxWarmPrep} ms > ${MAXP}`);
if ((MAXF || MAXW || MAXP) && sum.earlyPills) bad.push(`progress pill shown within 1 s on ${sum.earlyPills} warm switch(es)`);
if (MAXA && sum.maxFirst > MAXA) bad.push(`first frame of a switch ${sum.maxFirst} ms > ${MAXA}`);
if (errs.length) bad.push(errs.length + " page errors");
if (sum.lost) bad.push("context lost");
if (bad.length) {console.log("FAIL", bad.join("; "));process.exit(1)}
