// A day in the life of the Serengeti herd: node ser-life.mjs [--min 12] [--out dir] [--video] [--every 0.5] [--eye x,y,z,tx,ty,tz] [--fps 24] [--w 960] [--h 540]
// Runs the animals through dawn, day, dusk and night (a quarter each) faster than real time and reports, per species, what
// they spent the time doing, how fast and how far they went, how close they came to the island's edge, a rock or tree
// (the walkable grid's clearance against their radius), how often two bodies overlapped, the herds' spacing and facing,
// head-ups while grazing, rest in tree shade by day, each lion's rest on its own bed on the rock and every hunt; and the pace: the share of time
// each species walks (from .2 m/s until it drops under .1) and goes faster than a walk outside a hunt or flight, its still and walking bouts, and
// how many animals are on the move at once. --video also films it from
// the overview orbit (one frame every --every sim seconds) to <out>/life.mp4.
import path from "node:path";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const MIN = +opt("--min", 12), OUT = opt("--out", "/tmp/serlife"), VIDEO = argv.includes("--video"), FPS = +opt("--fps", 24);
const W = +opt("--w", 960), H = +opt("--h", 540), EVERY = +opt("--every", .5), EYE = opt("--eye", null);
fs.mkdirSync(OUT, {recursive: true});
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {w: W, h: H, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 300000, polling: 500});
await page.evaluate(() => {document.body.classList.add("col", "snc");const s = document.createElement("style");s.textContent = ".p,#snd,#fab,#hd,header,.brand,#info,body>.t{display:none!important}";document.head.appendChild(s)});
// frames actually drawn to the canvas (the app skips rAFs while the GPU is behind), so a frame is taken once the scene has drawn
await page.evaluate(() => {const gl = document.querySelector("canvas").getContext("webgl2");let cur = null, drew = false;window.__fr = 0;
  const bf = gl.bindFramebuffer.bind(gl), da = gl.drawArrays.bind(gl), de = gl.drawElements.bind(gl);
  gl.bindFramebuffer = (a, b) => {cur = b;return bf(a, b)};gl.drawArrays = (...a) => {if (cur === null) drew = true;return da(...a)};gl.drawElements = (...a) => {if (cur === null) drew = true;return de(...a)};
  const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t)});
const frames = async n => {const f0 = await page.evaluate(() => window.__fr);await page.waitForFunction(f => window.__fr >= f, {timeout: 600000, polling: 50}, f0 + n)};
await page.waitForFunction(() => window.__serA, {timeout: 300000, polling: 200});await frames(3);await sleep(1500);
await page.evaluate(() => {const Q = window.__serQA();Q.freeze(false);
  const n = Q.AG.length, S = window.__life = {t: 0, sp: {}, hunts: [], movH: [], ov: 0, ovMax: 0, pairs: 0, nn: {}, al: {}, last: Q.AG.map(a => ({x: a.x, z: a.z, act: null, ph: null}))};
  const key = a => a.k + (a.mother ? "-calf" : "");
  for (const a of Q.AG) {const k = key(a);S.sp[k] = S.sp[k] || {mov: 0, fast: 0, fastX: 0, still: [], walk: [], n: 0, act: {}, dist: 0, vMax: 0, vSum: 0, samp: 0, clrMin: 99, clip: 0, edge: 99, ups: 0, grazeT: 0, shade: 0, restDay: 0, bed: 0, lionT: 0, r: a.r}; S.sp[k].n++}
  // one sample: every animal's activity, speed, clearance; the overlapping pairs; herd spacing and facing while grazing
  window.__lifeStep = (dt, day) => {const AG = Q.AG;S.t += dt;
    for (let i = 0; i < n; i++) {const a = AG[i], o = S.sp[key(a)], L = S.last[i], k = a.act ? a.act.k : "-";
      o.act[k] = (o.act[k] || 0) + dt;o.dist += Math.hypot(a.x - L.x, a.z - L.z);L.x = a.x;L.z = a.z;o.vMax = Math.max(o.vMax, a.v);o.vSum += a.v;o.samp++;o.vDist = (o.vDist || 0) + a.v * dt;
      const c = Q.clear(a.x, a.z, a.lion), r = a.r;o.clrMin = Math.min(o.clrMin, c - r);if (c < r * .5) o.clip += dt;
      const e = (() => {for (let d = 0; d < 6; d += .25) {if (!Q.inIsland(a.x + Math.sin(a.yaw) * d, a.z + Math.cos(a.yaw) * d, 1.5)) return d}return 6})();o.edge = Math.min(o.edge, e);
      if ((k === "graze" || k === "forage") && !a.path) {o.grazeT += dt;if (L.ph === 1 && a.act.ph === 0) o.ups++;L.ph = a.act.ph}
      if (k === "rest" && day > .5 && !a.lion) {o.restDay += dt;if (Q.TREES.some(t => Math.hypot(a.x - t.x, a.z - t.z) < t.r * .85)) o.shade += dt}
      if (a.lion) {o.lionT += dt;const own = Q.LION_BEDS ? Q.LION_BEDS[a.male ? 0 : 1] : null, atBed = own ? Q.LION_BEDS.some(b => Math.hypot(a.x - b[0], a.z - b[1]) < 1.2) : Q.rkH && Q.rkH(a.x, a.z) > Q.gS(a.x, a.z) - 5 && Math.hypot(a.x - 15, a.z - 2.5) < 3.5;
        if (k === "rest" && !a.path && atBed) o.bed += dt;const LB = S.lb = S.lb || {};const m = LB[a.male ? "male" : "lioness"] = LB[a.male ? "male" : "lioness"] || {t: 0, rest: 0, restOwnBed: 0, restAnyBed: 0};
        m.t += dt;if (k === "rest") {m.rest += dt;if (!a.path && atBed) m.restAnyBed += dt;if (!a.path && own && Math.hypot(a.x - own[0], a.z - own[1]) < 1.2) m.restOwnBed += dt}}
      if (a.lion && k === "hunt" && L.act !== a.act) S.hunts.push({t: +S.t.toFixed(1), prey: a.act.prey.k + (a.act.prey.mother ? "-calf" : ""), d0: +Math.hypot(a.x - a.act.prey.x, a.z - a.act.prey.z).toFixed(1), out: null, vMax: 0, preyV: 0});
      if (a.lion && L.act && L.act.k === "hunt" && L.act !== a.act) {const h = S.hunts[S.hunts.length - 1];if (h && h.out == null) {const P = L.act.prey;h.out = Math.hypot(a.x - P.x, a.z - P.z) < 2.4 ? "caught" : "escaped"}}
      if (a.lion && k === "hunt") {const h = S.hunts[S.hunts.length - 1];if (h) {h.vMax = +Math.max(h.vMax, a.v).toFixed(2);h.preyV = +Math.max(h.preyV, a.act.prey.v).toFixed(2)}}
      const mv = L.mv ? a.v > .1 : a.v > .2;if (mv) o.mov += dt;if (a.v > a.sp.walk * 1.35) {o.fast += dt;if (!/flee|hunt/.test(k) && !(a.mother && a.mother.act && a.mother.act.k === "flee")) o.fastX += dt}
      if (L.mv !== mv) {if (L.mv != null && L.bt > 0) (L.mv ? o.walk : o.still).push(L.bt);L.mv = mv;L.bt = 0}L.bt += dt;
      L.act = a.act}
    {let m = 0;for (let i = 0; i < n; i++) if (S.last[i].mv) m++;S.movH[m] = (S.movH[m] || 0) + dt}
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {const a = AG[i], b = AG[j];if (a.mother === b || b.mother === a) continue;
      if (Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r + 4) continue;const g = Q.capGap ? Q.capGap(i, j) : 1;if (g < -.08) {S.ov += dt;S.ovMax = Math.max(S.ovMax, -g);const pk = key(a) + i + "/" + key(b) + j, P = S.ovP = S.ovP || {};P[pk] = (P[pk] || 0) + dt}}
    for (const k of ["zebra", "buffalo"]) {const G = AG.filter(a => a.k === k && !a.mother);const gr = G.filter(a => a.act && a.act.k === "graze" && !a.path);
      let s = 0;for (const a of G) {let m = 99;for (const b of G) if (b !== a) m = Math.min(m, Math.hypot(a.x - b.x, a.z - b.z));s += m}
      const N = S.nn[k] = S.nn[k] || {s: 0, n: 0, min: 99, max: 0};const mean = s / G.length;N.s += mean * dt;N.n += dt;N.min = Math.min(N.min, mean);N.max = Math.max(N.max, mean);
      if (gr.length > 1) {let cx = 0, cz = 0;for (const a of gr) {cx += Math.sin(a.yaw);cz += Math.cos(a.yaw)}const A = S.al[k] = S.al[k] || {s: 0, n: 0};A.s += Math.hypot(cx, cz) / gr.length * dt;A.n += dt}}};
});
const phases = ["sunrise", "day", "sunset", "night"], dt = 1 / 30, perPh = MIN * 60 / 4;
let fr = 0;
if (VIDEO) fs.rmSync(path.join(OUT, "f"), {recursive: true, force: true}), fs.mkdirSync(path.join(OUT, "f"), {recursive: true});
for (const ph of phases) {
  await page.evaluate(ph => window.__serQA().tod(ph), ph);
  const chunk = VIDEO ? Math.round(EVERY / dt) : 150;
  for (let t = 0; t < perPh; t += chunk * dt) {
    await page.evaluate((n, dt, ph) => {const Q = window.__serQA();for (let i = 0; i < n; i++) {Q.step(1, dt);window.__lifeStep(dt, ph === "day" ? 1 : 0)}}, chunk, dt, ph);
    if (VIDEO) {if (EYE) await page.evaluate(e => {const Q = window.__serQA();Q.lookAt(...e.split(",").map(Number));Q.lod && Q.lod()}, EYE);
      await page.evaluate(() => window.__serQA().freeze(true));await frames(2);await page.evaluate(() => window.__serQA().freeze(false));
      await page.screenshot({path: path.join(OUT, "f", String(fr++).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 88})}
  }
}
const R = await page.evaluate(() => {const Q = window.__serQA(), med = A => {if (!A.length) return null;const B = [...A].sort((x, y) => x - y);return +B[B.length >> 1].toFixed(1)}, S = window.__life, out = {sec: +S.t.toFixed(0), species: {}, overlapSec: +S.ov.toFixed(1), overlapMaxCm: Math.round(S.ovMax * 100), overlapPairs: Object.fromEntries(Object.entries(S.ovP || {}).map(([k, v]) => [k, +v.toFixed(1)])), herd: {}, hunts: S.hunts, lions: Object.fromEntries(Object.entries(S.lb || {}).map(([k, m]) => [k, {restPct: Math.round(m.rest / m.t * 100), restOnOwnBedPct: Math.round(m.restOwnBed / Math.max(1e-6, m.rest) * 100), restOnAnyBedPct: Math.round(m.restAnyBed / Math.max(1e-6, m.rest) * 100)}]))};
  for (const [k, o] of Object.entries(S.sp)) {const T = S.t * o.n, act = {};for (const [a, v] of Object.entries(o.act)) act[a] = +(v / T * 100).toFixed(1);
    out.species[k] = {n: o.n, actPct: act, mPerMin: +(o.dist / o.n / S.t * 60).toFixed(1), pushedPct: Math.round(Math.max(0, o.dist - o.vDist) / Math.max(1e-6, o.dist) * 100), vMean: +(o.vSum / o.samp).toFixed(2), vMax: +o.vMax.toFixed(2), clearMinCm: Math.round(o.clrMin * 100), clipSec: +o.clip.toFixed(1), edgeAheadMin: o.edge,
      headUpsPerMin: o.grazeT ? +(o.ups / o.grazeT * 60 / 1).toFixed(1) : null, shadePct: o.restDay ? Math.round(o.shade / o.restDay * 100) : null, restDaySec: Math.round(o.restDay / o.n), bedPct: o.lionT ? Math.round(o.bed / o.lionT * 100) : null,
      movingPct: +(o.mov / T * 100).toFixed(1), fastPct: +(o.fast / T * 100).toFixed(1), fastOutsideHuntSec: +o.fastX.toFixed(1), stillBoutMedSec: med(o.still), walkBoutMedSec: med(o.walk)}}
  {let tot = 0, sum = 0, mx = 0;S.movH.forEach((v, m) => {if (!v) return;tot += v;sum += m * v;mx = m});let c = 0, p90 = 0;for (let m = 0; m < S.movH.length; m++) {c += S.movH[m] || 0;if (c >= tot * .9) {p90 = m;break}}
    out.moving = {animals: Q.AG.length, mean: +(sum / tot).toFixed(2), p90, max: mx}}
  for (const k in S.nn) out.herd[k] = {nnMean: +(S.nn[k].s / S.nn[k].n).toFixed(2), nnMin: +S.nn[k].min.toFixed(2), nnMax: +S.nn[k].max.toFixed(2), align: S.al[k] ? +(S.al[k].s / S.al[k].n).toFixed(2) : null};
  return out});
fs.writeFileSync(path.join(OUT, "life.json"), JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
if (VIDEO) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(OUT, "f", "%05d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "24", path.join(OUT, "life.mp4")]);
await browser.close();srv.close();
