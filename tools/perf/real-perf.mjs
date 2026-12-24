// Real-engine performance profile: Playwright WebKit (Safari's engine) or Chromium, on whatever GPU the machine has (the
// WebGL renderer string is recorded, so a software fallback shows). Phases:
//   first: a first visit to each scene in a fresh profile (nothing cached; the service worker installs)
//   cold:  a later visit to each scene in that profile (assets in the HTTP cache / service worker)
//   switch: scene switches on one page in the order given, with a dwell between them (as a visitor would look around)
//   orbit: on the first arrival at each scene, the camera orbits for --orbit seconds
// Per phase: time to first frame and to interactive, frames (p50/p95/p99 frame time, frames over 33 and 50 ms, the longest),
// draw calls and triangles per frame, programs linked and the time spent waiting on them, texture and buffer uploads, GPU
// bytes alive, network bytes; on Chromium also long tasks and a CPU profile per phase (top self time by function, GC).
// A visit to a walled yard (first, cold) ends once its early night pass and the triangle budget's bakes are linked, so that whatever
// the build, their programs are in the browser's shader cache for the switches; that wait comes after everything else of the visit
// is taken, and is recorded apart (tail: ms, the app's programs, those still linking and the budget's queue (bq) at its end, whether
// the pass's mark was seen, the neighbour yards whose preparation had begun (pre: must stay empty, see below), the GL stalls
// in it; null for the other scenes and without KHR_parallel_shader_compile, where the app has no such pass)
// No load visit, whatever the scene, prepares its neighbours (__cyNoPre, set before the page's scripts): when that begins depends
// on the build, and the neighbours' programs would be in the cache too. The switch and orbit page prepares them as a visitor's does
// node tools/perf/real-perf.mjs --browser webkit|chromium [--mobile] [--orbit 30] [--dwell 6000] [--order a,b,c]
//   [--scenes a,b] [--skip first,cold,switch,orbit] [--out file.json] [--origin URL] [--gpu-args] [--abl a,b] [--abls 8] [--pipe] [--query "&k=v"]
// Each switch also records where its time from the new yard's ready to its first live frame goes (rl: the steps ui.js marks,
// the wait on the GPU among them, the pacing's last fence times) and the background preparations run before its click (bg). --pipe (measurement only): once the new walled yard is
// ready and before its first live frame, one mesh per (program x vertex layout x blend) is drawn into a 1x1 copy of each
// target the scene is drawn into (the composer's, the pond reflection's: their type, format and sample count), so the
// switch's frames show what the GPU's pipeline creation at the first draw costs (its own time is recorded beside them)
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {chromium, webkit, devices} from "playwright";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const has = k => process.argv.includes("--" + k);
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(arg("root", path.resolve(HERE, "../..")));
const BR = arg("browser", "webkit"), MOBILE = has("mobile"), ORBIT = +arg("orbit", 30), DWELL = +arg("dwell", 6000);
const Y = ["def", "jp", "cn", "kr", "eu", "sea", "desert", "serengeti"];
const SCENES = arg("scenes", Y.join(",")).split(",");
const ORDER = arg("order", "jp,cn,kr,eu,sea,desert,serengeti,def,kr,sea,cn,desert,jp,eu,def").split(",");
const SKIP = new Set(arg("skip", "").split(",").filter(Boolean));
const OUT = arg("out", `perf-${BR}${MOBILE ? "-mobile" : ""}.json`);
const PROBE = fs.readFileSync(path.join(HERE, "gl-probe.js"), "utf8");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(`[${BR}${MOBILE ? "/mobile" : ""}]`, ...a);

const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".bin": "application/octet-stream"};
// GitHub Pages' caching: ten minutes for every file
function serve(root) {
  return new Promise(r => {const s = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);if (p.endsWith("/")) p += "index.html";
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {res.writeHead(404);res.end();return}
    res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600", "content-length": fs.statSync(f).size});
    fs.createReadStream(f).pipe(res)});
  s.listen(0, "127.0.0.1", () => r({url: `http://127.0.0.1:${s.address().port}`, close: () => s.close()}))})
}
const PIPE = has("pipe");
/* the switch's last stretch, from the new yard's ready (its first frame made ready) to its first live frame: the steps ui.js marks
   after "ready" (on the poster turn: drawn = the first frame drawn and two page frames on, gpu = the wait for it on the GPU
   when the pacing reads the GPU as slow, live = the cover's fade starts, then the fade; on the page turn: snap2, idle = the wait
   on the GPU for the new page's frame, then the turn), the GPU wait among them and what follows it */
function readyToLive(sw, t0, live) {
  const ph = sw.ph || [], i = ph.findIndex(([k]) => k === "ready");if (i < 0 || !live) return null;
  const end = Math.round(live - t0), steps = [];let prev = ph[i][1];
  for (const [k, t] of ph.slice(i + 1)) {if (t > end) break;steps.push([k, t - prev]);prev = t}
  if (end > prev) steps.push([sw.td ? "fade" : "turn", end - prev]);
  const g = steps.findIndex(([k]) => k === "gpu" || k === "idle"), sum = a => a.reduce((s, [, ms]) => s + ms, 0);
  return {total: end - ph[i][1], steps, gpuWait: g < 0 ? null : steps[g][1], afterGpu: g < 0 ? null : sum(steps.slice(g + 1)), slow: sw.slow == null ? null : !!sw.slow,
    tw: sw.tw && sw.tw[0] >= t0 ? Math.round(sw.tw[1] - sw.tw[0]) : null, pace: sw.pace, resting: sw.resting};
}
/* --pipe, in the page: __styleWait wrapped so that once it settles (the new yard ready) and before ui.js draws its first live frame,
   one mesh per (program x vertex layout x blend) of what the view shows is drawn (the rest left out by their layers, the lights
   kept) into a 1x1 clone of each distinct scene target; programs not made yet are left alone (counted), the shadow pass too */
function installPipe() {
  const sw0 = window.__styleWait;if (!sw0 || window.__abPipeOn) return;window.__abPipeOn = 1;
  const draw = () => {const {Cn, Jt, De, Ta, XW} = window.__cyDbg, PR = Cn.properties, t0 = performance.now(), p0 = Cn.info.programs.length, M = De.layers.mask;
    const T = [], tk = new Set();
    for (const r of [Ta.renderTarget1, Ta.renderTarget2, XW && XW.rt]) {if (!r) continue;const k = [r.texture.type, r.texture.format, r.texture.colorSpace, r.samples, r.depthBuffer, r.stencilBuffer].join("/");
      if (tk.has(k)) continue;tk.add(k);const c = r.clone();c.setSize(1, 1);T.push(c)}
    const lay = o => {const g = o.geometry, a = Object.keys(g.attributes).sort().map(n => {const A = g.attributes[n], B = A.isInterleavedBufferAttribute ? A.data : A;
        return n + ":" + A.itemSize + (A.normalized ? "n" : "") + ":" + (B.array ? B.array.constructor.name : "") + (A.isInterleavedBufferAttribute ? "@" + A.data.stride + "+" + A.offset : "")}).join(",");
      return a + "|" + (g.index ? g.index.array.constructor.name : "-") + "|" + (o.isInstancedMesh ? "I" + (o.instanceColor ? "C" : "") : "") + (o.isSkinnedMesh ? "S" : "") + (o.isPoints ? "P" : o.isLine ? "L" : "")};
    const G = new Map(), all = [];let skipped = 0;
    const w = o => {if (!o.visible) return;if ((o.isMesh || o.isPoints || o.isLine) && o.material && o.geometry && (o.layers.mask & M)) {all.push(o);
        const ms = [].concat(o.material), pr = ms.map(m => {const p = PR.get(m).currentProgram;return p ? p.id : null});
        if (pr.includes(null)) skipped++;else {const k = pr.join() + "|" + ms.map(m => m.transparent ? m.blending : 0).join() + "|" + lay(o);G.has(k) || G.set(k, o)}}
      for (const c of o.children) w(c)};
    w(Jt);
    const reps = [...G.values()], rs = new Set(reps), mk = all.map(o => o.layers.mask), fc = reps.map(o => o.frustumCulled);
    const prt = Cn.getRenderTarget(), au = Cn.shadowMap.autoUpdate, nu = Cn.shadowMap.needsUpdate;
    try {for (const o of all) rs.has(o) || (o.layers.mask = 0);for (const o of reps) o.frustumCulled = false;Cn.shadowMap.autoUpdate = Cn.shadowMap.needsUpdate = false;
      for (const r of T) {Cn.setRenderTarget(r);Cn.render(Jt, De)}}
    finally {all.forEach((o, i) => {o.layers.mask = mk[i]});reps.forEach((o, i) => {o.frustumCulled = fc[i]});Cn.setRenderTarget(prt);Cn.shadowMap.autoUpdate = au;Cn.shadowMap.needsUpdate = nu;for (const r of T) r.dispose()}
    return {ms: Math.round((performance.now() - t0) * 10) / 10, groups: reps.length, meshes: all.length, targets: T.length, newProgs: Cn.info.programs.length - p0, skipped, fmts: [...tk]}};
  const run = y => {if (!["def", "jp", "cn", "kr", "eu"].includes(y)) return;try {window.__abPipe = draw()} catch (e) {window.__abPipe = {err: String(e).slice(0, 200)}}};
  window.__styleWait = y => {window.__abPipe = null;const w = sw0(y);if (w && typeof w.then === "function") return w.then(v => {run(y);return v});run(y);return w};
}
const srv = arg("origin") ? null : await serve(ROOT);
const ORIGIN = arg("origin", srv && srv.url);
/* --query: appended to every page's address, after "?debug=1" (so it starts with "&") */
const QUERY = arg("query", "");
const url = (y, q = "") => `${ORIGIN}/${y === "def" ? "" : y + "/"}?debug=1${QUERY}${q}`;

const pct = (a, p) => {if (!a.length) return 0;const s = [...a].sort((x, y) => x - y);return s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))]};
const r1 = x => Math.round(x * 10) / 10;
function frameStats(fr) {
  const dts = fr.map(f => f.dt).filter(x => x > 0);
  const longF = fr.filter(f => f.dt > 50).map(f => ({t: Math.round(f.t), dt: f.dt, link: f.link, sync: f.sync, up: f.up, upMB: r1(f.upB / 1048576), buf: f.buf, rd: f.rd, dr: f.dr, draws: f.draws}));
  return {n: dts.length, p50: r1(pct(dts, 50)), p95: r1(pct(dts, 95)), p99: r1(pct(dts, 99)), max: r1(Math.max(0, ...dts)), over33: dts.filter(x => x > 33.4).length,
    over50: dts.filter(x => x > 50).length, drawsAvg: Math.round(fr.reduce((s, f) => s + f.draws, 0) / Math.max(1, fr.length)),
    trisAvg: Math.round(fr.reduce((s, f) => s + f.tris, 0) / Math.max(1, fr.length)), link: fr.reduce((s, f) => s + f.link, 0),
    syncMs: r1(fr.reduce((s, f) => s + f.sync, 0)), drawMs: r1(fr.reduce((s, f) => s + (f.dr || 0), 0)), upMs: r1(fr.reduce((s, f) => s + f.up, 0)), upMB: r1(fr.reduce((s, f) => s + f.upB, 0) / 1048576),
    bufMs: r1(fr.reduce((s, f) => s + f.buf, 0)), readMs: r1(fr.reduce((s, f) => s + f.rd, 0)), longest: longF.sort((a, b) => b.dt - a.dt).slice(0, 8)};
}

const launchArgs = BR === "chromium" ? {args: has("gpu-args") ? ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-webgpu", "--use-angle=metal"] : ["--ignore-gpu-blocklist"], channel: arg("channel", undefined)} : {};
const browser = await (BR === "chromium" ? chromium : webkit).launch({headless: !has("headed"), ...launchArgs});
const ctxOpts = MOBILE ? {...devices["iPhone 15 Pro Max"], ...(BR === "chromium" ? {} : {})} : {viewport: {width: 1440, height: 900}, deviceScaleFactor: 2};
if (BR !== "webkit") delete ctxOpts.defaultBrowserType;
const result = {browser: BR, version: browser.version(), mobile: MOBILE, platform: process.platform + "/" + process.arch, origin: ORIGIN, first: [], cold: [], switches: [], orbits: [], errors: []};

async function newPage(ctx) {
  const page = await ctx.newPage();
  const net = {bytes: 0, n: 0};
  page.on("requestfinished", async r => {try {const s = await r.sizes();net.bytes += s.responseBodySize + s.responseHeadersSize;net.n++} catch {}});
  page.on("pageerror", e => {result.errors.push(String(e).slice(0, 400));log("pageerror", String(e).slice(0, 300))});
  page.on("console", m => {if (m.type() === "error") result.errors.push("console: " + m.text().slice(0, 300))});
  let cdp = null;
  if (BR === "chromium") {cdp = await ctx.newCDPSession(page);await cdp.send("Profiler.enable");await cdp.send("Profiler.setSamplingInterval", {interval: 500});await cdp.send("Performance.enable")}
  return {page, net, cdp};
}
const SRC = {};
function snippet(u, line, col) {
  try {const p = new URL(u).pathname;if (!SRC[p]) SRC[p] = fs.readFileSync(path.join(ROOT, p), "utf8").split("\n");
    const l = SRC[p][line] || "";return l.slice(Math.max(0, col - 50), col + 70).replace(/\s+/g, " ")} catch {return ""}
}
function profileTop(prof, n = 15) {
  const self = new Map(), byId = new Map(prof.nodes.map(x => [x.id, x]));
  const dt = prof.timeDeltas;let total = 0;
  for (let i = 0; i < prof.samples.length; i++) {const nd = byId.get(prof.samples[i]);const d = (dt[i + 1] || 0) / 1000;total += d;
    const f = nd.callFrame, k = f.functionName + "|" + f.url + "|" + f.lineNumber + "|" + f.columnNumber;self.set(k, (self.get(k) || 0) + d)}
  const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, ms]) => {const [fn, u, l, c] = k.split("|");
    return {ms: r1(ms), fn: fn || "(anon)", at: u ? path.basename(new URL(u).pathname) + ":" + (+l + 1) + ":" + (+c + 1) : "", src: u ? snippet(u, +l, +c) : ""}});
  const sum = k => r1([...self.entries()].filter(([x]) => x.startsWith(k + "|")).reduce((s, [, v]) => s + v, 0));
  return {totalMs: r1(total), gcMs: sum("(garbage collector)"), programMs: sum("(program)"), idleMs: sum("(idle)"), top};
}
const prof0 = async cdp => {if (cdp) await cdp.send("Profiler.start")};
const prof1 = async cdp => cdp ? profileTop((await cdp.send("Profiler.stop")).profile) : null;
const glSnap = page => E(page, () => {const P = window.__glp;return P ? {...P.C, renderer: P.renderer, par: P.par, nf: P.frames.length, nlt: P.lt.length} : null});
const slowSince = (page, t) => E(page, t => (window.__glp ? window.__glp.slow.filter(f => f.t >= t).sort((a, b) => b.ms - a.ms).slice(0, 12) : []), t);
/* a page whose main thread or GPU process hangs must not hang the run: every call into it gives up after 45 s */
const E = (page, f, a) => Promise.race([page.evaluate(f, a), new Promise((_, j) => setTimeout(() => j(new Error("page did not answer in 45 s")), 45000))]);
const framesSince = (page, t) => E(page, t => (window.__glp ? window.__glp.frames.filter(f => f.t >= t) : []), t);
const framesBetween = (page, a, b) => E(page, ([a, b]) => (window.__glp ? window.__glp.frames.filter(f => f.t >= a && f.t <= b) : []), [a, b]);
const ltBetween = (page, a, b) => E(page, ([a, b]) => (window.__glp ? window.__glp.lt.filter(f => f.t + f.d >= a && f.t <= b) : []), [a, b]);
const memMB = async (page, cdp) => {if (cdp) {try {await cdp.send("HeapProfiler.collectGarbage")} catch {}}
  return E(page, () => ({heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null,
    tex: Math.round(window.__glp.C.texBytes / 1048576 * 10) / 10, buf: Math.round(window.__glp.C.bufAlive / 1048576 * 10) / 10, progs: window.__glp.C.progs,
    texN: window.__glp.C.texN, slow: window.__cySlow ? !!window.__cySlow() : null, appProgs: window.__cyDbg ? window.__cyDbg.Cn.info.programs.length : null}))};
const settled = (page, y, sw) => E(page, ([y, sw]) => {const s = window.__cySw;if (sw ? !s || s.y !== y || !s.t1 : s && s.y !== y) return 0;if (!window.__ready) return 0;
  if (y === "desert" && window.__desProg && !window.__desProg().done) return 0;if (window.__cyPrep && window.__cyPrep().busy) return 0;return performance.now()}, [y, sw]);

/* a load visit's tail: until the early night pass is handed over (its mark), the triangle budget's queue is empty (bakes, impostors
   read back, geometry jobs) and the driver has linked it all, on two polls in a row (a bake's result queues the next step), at most
   30 s. Both, because builds differ in which goes first. The page can be held for seconds meanwhile: a poll that fails is asked
   again. No neighbour yard's preparation begins during the visit (visit() sets __cyNoPre before the page's scripts); pre lists any
   that did all the same, and must stay empty */
async function nightTail(page) {
  const w = Date.now(), t0 = await E(page, () => performance.now()).catch(() => null);
  let s = {progs: null, pending: null, bq: null, night: false, pre: null}, ok = 0;
  for (;;) {
    const q = await E(page, () => ({progs: window.__cyDbg ? window.__cyDbg.Cn.info.programs.length : null, pending: window.__glp.pending(), bq: window.__XP ? window.__XP.S.bq : null,
      night: (window.__cyWarmT || []).some(([k]) => k.startsWith("night")), pre: window.__cyPrep ? window.__cyPrep().prelog.filter(L => L.y !== L.from).map(L => L.y) : null})).catch(() => null);
    if (q) s = q;ok = q && q.night && q.pending === 0 && q.bq === 0 ? ok + 1 : 0;
    if (ok > 1 || Date.now() - w >= 30000) break;await sleep(250)}
  return {ms: Date.now() - w, ...s, slowGL: t0 == null ? null : await slowSince(page, t0).catch(() => null)};
}
async function visit(ctx, y, kind) {
  const {page, net, cdp} = await newPage(ctx);
  await page.addInitScript(PROBE);
  await page.addInitScript("window.__cyNoPre = 1;");
  await prof0(cdp);
  const tNav = Date.now();
  try {await page.goto(url(y), {waitUntil: "domcontentloaded", timeout: 120000})} catch (e) {result.errors.push(`${kind} ${y}: ${e.message}`)}
  let ff = 0, rd = 0;const w0 = Date.now();
  while (Date.now() - w0 < 120000) {const s = await E(page, () => [window.__firstFrame || 0, window.__ready ? performance.now() : 0]).catch(() => [0, 0]);
    if (s[0] && !ff) ff = s[0];if (s[0] && s[1]) {rd = s[1];break}await sleep(50)}
  let it = 0;const w1 = Date.now();while (Date.now() - w1 < 120000) {const t = await settled(page, y).catch(() => 0);if (t) {it = t;break}await sleep(100)}
  const nav = await E(page, () => {const n = performance.getEntriesByType("navigation")[0];return n ? {dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd)} : {}});
  /* where the time to interactive goes: the app script's download, its start, and the yard's boot phases from the prep log */
  nav.boot = await E(page, () => {const R = performance.getEntriesByType("resource").filter(r => /\/assets\/(app|ui)\.[0-9a-f]+\.js/.test(r.name))
      .map(r => ({f: r.name.split("/").pop().split(".")[0], start: Math.round(r.startTime), end: Math.round(r.responseEnd), kB: Math.round((r.encodedBodySize || 0) / 1024)}));
    const q = window.__cyPrep && window.__cyPrep();const W = window.__cyWarmT;
    return {js: R, appStart: Math.round(window.__cyT0 || 0), firstFrame: Math.round(window.__firstFrame || 0), prep: q ? q.log.slice(0, 3) : null, warm: W ? W.map(([k, t]) => [k, Math.round(t)]) : null}}).catch(() => null);
  await sleep(1000);
  const fr = await framesBetween(page, 0, it + 1000), lt = await ltBetween(page, 0, it + 1000);
  const p = await prof1(cdp);
  const r = {y, firstFrame: Math.round(ff), ready: Math.round(rd), interactive: Math.round(it), wallMs: Date.now() - tNav, ...nav, netMB: r1(net.bytes / 1048576), requests: net.n,
    frames: frameStats(fr), longTasks: lt.length, longTaskMax: Math.max(0, ...lt.map(x => x.d)), gl: await glSnap(page), slowGL: await slowSince(page, 0), mem: await memMB(page, cdp), profile: p};
  if (!result.renderer && r.gl) {result.renderer = r.gl.renderer;result.parallelCompile = r.gl.par;log("renderer:", r.gl.renderer, "KHR_parallel_shader_compile:", r.gl.par)}
  const T = r.tail = r.gl && r.gl.par && ["def", "jp", "cn", "kr", "eu"].includes(y) ? await nightTail(page) : null;
  log(`${kind} ${y}: first frame ${r.firstFrame} ms, interactive ${r.interactive} ms, frames over 50 ms ${r.frames.over50} (max ${r.frames.max}), net ${r.netMB} MB in ${r.requests}, links ${r.gl && r.gl.link}` +
    (T ? `, tail ${T.ms} ms (${T.progs} programs, ${T.pending} pending, bakes queued ${T.bq}${T.night ? "" : ", no night mark"}${T.pre && T.pre.length ? ", prepared " + T.pre.join("+") : ""}, stalls ${T.slowGL && T.slowGL.map(f => f.ms).join("/") || "-"} ms)` : ""));
  await seen(page, 0).catch(() => 0);
  await Promise.race([page.close(), sleep(20000)]);
  return r;
}

/* the shader sources this browser has linked so far, on every page (the GPU's shader cache holds what it compiled for them) */
const SEEN = new Set();
const links = (page, i) => E(page, i => (window.__glp ? window.__glp.lk.slice(i) : []), i);
const seen = async (page, i) => {const L = await links(page, i);for (const [, h] of L) SEEN.add(h);return L.length};
/* a switch's warm-up link step (from its compiles' end to its programs collected): programs linked in the warm-up up to then and
   how many of their sources this browser had never linked before, the page frames the step took, and the synchronous calls in
   them (completion polls; the uniform and attribute reads and logs of a program's first getUniforms) */
async function linkStep(page, i, t0) {
  const w = await E(page, t0 => {const W = window.__cyWarmT;if (!W || W[0][1] < t0) return null;const f = p => {const e = W.find(([k]) => k.startsWith(p));return e ? e[1] : 0};
    return [f("start"), f("compiled"), f("linked")]}, t0);
  const L = await links(page, i);let n = 0, nov = 0, all = 0, allNov = 0;
  for (const [t, h] of L) {const v = !SEEN.has(h);all++;if (v) allNov++;if (w && t >= w[0] && t <= w[2]) {n++;if (v) nov++}SEEN.add(h)}
  if (!w || !w[1] || !w[2]) return {linked: n, novel: nov, switchLinked: all, switchNovel: allNov};
  const fr = await framesBetween(page, w[1], w[2]);
  const s = k => r1(fr.reduce((a, f) => a + (f[k] || 0), 0));
  return {ms: Math.round(w[2] - w[1]), linked: n, novel: nov, switchLinked: all, switchNovel: allNov, frames: fr.length, dtAvg: fr.length ? r1((w[2] - w[1]) / fr.length) : null,
    cpl: s("cpl"), cplMs: s("cplMs"), intro: s("intro"), introMs: s("introMs")};
}
/* each step of a switch's warm-up (between two of its marks): its page frames, the longest of them, and what held the page in
   them: the calls that wait on the GPU process (fences, flushes), draws, buffer and texture uploads, and the main thread's
   lateness however caused (blk) */
async function warmSteps(page, t0) {
  return E(page, t0 => {const W = window.__cyWarmT, F = window.__glp && window.__glp.frames;if (!W || !F || W[0][1] < t0) return null;const out = [];
    for (let i = 1; i < W.length; i++) {const a = W[i - 1][1], b = W[i][1], fr = F.filter(f => f.t > a && f.t <= b + 0.5), s = k => Math.round(fr.reduce((x, f) => x + (f[k] || 0), 0));
      out.push({k: W[i][0].split(" ")[0], ms: Math.round(b - a), n: fr.length, maxDt: Math.round(Math.max(0, ...fr.map(f => f.dt))), sw: s("sw"), swn: s("swn"), blk: s("blk"), dr: s("dr"), buf: s("buf"), up: s("up"), draws: s("draws")})}
    return out}, t0).catch(() => null);
}
/* the yards' light state ("D" day, "N" lamps lit: the programs each is built for differ), null without the app's debug hook */
const lightZ = page => E(page, () => {const Z = window.__cyDbg && window.__cyDbg.Zl;return Z ? Z.q().m : null}).catch(() => null);
/* saved after every record: a run cut short still leaves what it measured */
const save = () => fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
const ctx = await browser.newContext(ctxOpts);
// a first visit to the front page, in a fresh profile (nothing cached), then the scenes
if (!SKIP.has("first")) {try {result.first.push(await visit(ctx, "def", "first"))} catch (e) {result.errors.push(`first def: ${e.message}`)}save();await sleep(15000)}
if (!SKIP.has("cold")) for (const y of SCENES) {try {result.cold.push(await visit(ctx, y, "cold"))} catch (e) {result.errors.push(`cold ${y}: ${e.message}`)}save()}

if (!SKIP.has("switch") || !SKIP.has("orbit")) {
  const {page, net, cdp} = await newPage(ctx);
  await page.addInitScript(PROBE);
  /* the yard is named: the cold visits left theirs in this profile (cyStyle), and the root address alone would open the last of them */
  await page.goto(url("def", "&yard=def"), {waitUntil: "domcontentloaded", timeout: 120000});
  await page.waitForFunction(() => window.__ready && window.__firstFrame, null, {timeout: 120000, polling: 100});
  {const w = Date.now();while (Date.now() - w < 120000 && !(await settled(page, "def").catch(() => 0))) await sleep(200)}
  result.start = {y: await E(page, () => window.CY ? window.CY.cur : null).catch(() => null), z: await lightZ(page)};
  log(`switch page: ${result.start.y}, light ${result.start.z}`);
  if (result.start.y !== "def") {const m = `switch page started on ${result.start.y}, not def: its switches and memory are not comparable`;result.errors.push(m);log(m)}
  const mem0 = await memMB(page, cdp);result.mem0 = mem0;
  if (PIPE) {await E(page, installPipe);result.pipe = true}
  const orbited = new Set();
  const orbit = async y => {
    if (SKIP.has("orbit") || orbited.has(y) || !SCENES.includes(y)) return;orbited.add(y);await sleep(2000);
    await prof0(cdp);const t0 = await E(page, () => {window.__orbit && window.__orbit(true);return performance.now()});
    await sleep(ORBIT * 1000);
    const t1 = await E(page, () => {window.__orbit && window.__orbit(false);return performance.now()});
    const fr = await framesBetween(page, t0 + 500, t1), lt = await ltBetween(page, t0, t1);
    const r = {y, s: ORBIT, slowGL: await slowSince(page, t0), frames: frameStats(fr), longTasks: lt.length, longTaskMax: Math.max(0, ...lt.map(x => x.d)), mem: await memMB(page, null), profile: await prof1(cdp)};
    result.orbits.push(r);save();log(`orbit ${y}: p50 ${r.frames.p50} p95 ${r.frames.p95} p99 ${r.frames.p99} ms, over 33 ms ${r.frames.over33}/${r.frames.n}, draws ${r.frames.drawsAvg}, tris ${r.frames.trisAvg}`)};
  const orb = y => orbit(y).catch(e => {result.errors.push(`orbit ${y}: ${e.message}`);log("orbit", y, e.message)});
  await orb("def");
  let cur = "def", lki = 0;
  for (const y of SKIP.has("switch") ? SCENES.filter(s => s !== "def") : ORDER) try {
    await sleep(DWELL);
    const z0 = await lightZ(page);
    const b0 = net.bytes;await prof0(cdp);
    const bgl = await E(page, () => {const q = window.__cyPrep && window.__cyPrep();return q && q.prelog ? q.prelog.slice(-6).map(L => ({y: L.y, from: L.from, z: L.z, far: L.far, t: L.t, err: L.err})) : null}).catch(() => null);
    lki += await seen(page, lki);
    const t0 = await E(page, y => {const t = performance.now();window.__go(y);return t}, y);
    let t1 = 0;const w0 = Date.now();while (Date.now() - w0 < 90000) {t1 = await settled(page, y, 1).catch(() => 0);if (t1) break;await sleep(50)}
    const sw = await E(page, () => window.__cySw ? {tf: window.__cySw.tf || 0, td: window.__cySw.td || 0, t1: window.__cySw.t1 || 0, ph: window.__cySw.ph, slow: window.__cySw.slow,
      tw: window.__cyTW || null, pace: window.__cyDbg ? window.__cyDbg.pace().map(Math.round) : null, resting: window.__cyResting ? window.__cyResting() : null, pipe: window.__abPipe || null} : {});
    await sleep(1200);
    const z1 = await lightZ(page);
    const fr = await framesBetween(page, t0, (t1 || t0 + 90000) + 1000), lt = await ltBetween(page, t0, (t1 || t0 + 90000) + 1000);
    const live = sw.td ? sw.td + 450 : t1;
    const rl = readyToLive(sw, t0, live);
    const r = {from: cur, y, z0, z1, firstFrame: sw.tf ? Math.round(sw.tf - t0) : -1, live: live ? Math.round(live - t0) : -1, done: t1 ? Math.round(t1 - t0) : -1,
      ph: sw.ph, rl, pipe: PIPE ? sw.pipe : undefined, slowGL: await slowSince(page, t0), frames: frameStats(fr), longTasks: lt.length, longTaskMax: Math.max(0, ...lt.map(x => x.d)), netMB: r1((net.bytes - b0) / 1048576),
      prep: await E(page, t0 => {const q = window.__cyPrep && window.__cyPrep();const L = q && q.log[q.log.length - 1], W = window.__cyWarmT;
        return L ? {y: L.y, t: L.t, hit: L.hit, warm: W && W[0][1] >= t0 ? W.map(([k, t]) => [k, Math.round(t - t0)]) : null} : null}, t0),
      mem: await memMB(page, cdp), profile: await prof1(cdp), bg: bgl};
    r.link = await linkStep(page, lki, t0);lki += r.link.switchLinked;r.steps = await warmSteps(page, t0);
    /* the poster turn's own frames (from the old page's snapshot to the turn's end): what a build under it costs them */
    {const P = sw.ph || [], a = P.find(([k]) => k === "snap"), b = P.find(([k]) => k === "turn");
      if (a && b) {const tf = (await framesBetween(page, t0 + a[1], t0 + b[1])).map(f => f.dt).filter(x => x > 0);
        r.turn = {ms: b[1] - a[1], n: tf.length, maxDt: r1(Math.max(0, ...tf)), over33: tf.filter(x => x > 33.4).length, p95: r1(pct(tf, 95))}}}
    result.switches.push(r);save();
    log(`${cur}->${y}: first frame ${r.firstFrame} ms, live ${r.live} ms, done ${r.done} ms, frames over 50 ms ${r.frames.over50} (max ${r.frames.max}), links ${r.frames.link} (${r.frames.syncMs} ms), uploads ${r.frames.upMB} MB (${r.frames.upMs} ms), tex ${r.mem.tex} MB, heap ${r.mem.heap}`);
    if (r.link.ms != null) {const k = r.link;log(`  link step ${k.ms} ms: ${k.linked} programs linked in the warm-up (${k.novel} new to this browser; switch ${k.switchLinked}/${k.switchNovel}), ${k.frames} frames (${k.dtAvg} ms), completion polls ${k.cpl} (${k.cplMs} ms), introspection ${k.intro} (${k.introMs} ms)`)}
    if (r.turn) log(`  turn ${r.turn.ms} ms: ${r.turn.n} frames, p95 ${r.turn.p95} ms, longest ${r.turn.maxDt} ms, over 33 ms ${r.turn.over33}`);
    if (r.steps) log(`  warm-up: ${r.steps.filter(s => s.ms > 30).map(s => `${s.k} ${s.ms} (${s.n} fr, max ${s.maxDt}, sync ${s.sw}/${s.swn}, blk ${s.blk}, draw ${s.dr}, buf ${s.buf})`).join("; ")}`);
    if (rl) log(`  ready->live ${rl.total} ms: ${rl.steps.map(([k, ms]) => `${k} +${ms}`).join(", ")}; GPU wait ${rl.gpuWait} ms, after it ${rl.afterGpu} ms; slow ${rl.slow}, fence T/S ${rl.pace ? rl.pace.join("/") : "-"} ms, resting ${rl.resting}`);
    if (PIPE && sw.pipe) log(`  pipeline pre-draw: ${sw.pipe.ms} ms, ${sw.pipe.groups} groups x ${sw.pipe.targets} targets, programs +${sw.pipe.newProgs}, skipped ${sw.pipe.skipped}`);
    cur = y;
    await orb(y);
  } catch (e) {result.errors.push(`switch to ${y}: ${e.message}`);log("switch to", y, e.message);save();break}
  await Promise.race([page.close(), sleep(20000)]);
}

/* ablation: where an orbit frame's time goes. Each yard is opened on its own and left to finish its polish and triangle budget;
   then the camera orbits for --abls seconds as it is and once with each part taken out or changed (and put back after):
   the pond reflection, the shadow map's re-render (kept from the first frame, or redrawn every other frame), the bloom,
   the drawing buffer at 1x, the meshes merged into one draw per material, the triangle budget's chunks hidden, the lights at zero intensity hidden, and the
   instanced chunks sharing a geometry given a geometry shell each (all measurement only: nothing here changes the app). Per take: frame times, frames actually drawn per second
   (the pacing leaves a frame undrawn while the last one is on the GPU), draws per drawn frame, the GPU time of a frame as the
   pacing's fence sees it, and the JS time of the composer's render and of the reflection's */
const ABL = arg("abl", "").split(",").filter(Boolean), ABLS = +arg("abls", 8);
if (ABL.length) {
  result.ablation = [];
  const V = {
    noRefl: [() => {const X = window.__cyDbg.XW;Object.defineProperty(X, "need", {configurable: true, get: () => 0, set() {}})}, () => {const X = window.__cyDbg.XW;delete X.need;X.need = 1}],
    shadowFrozen: [() => {const sm = window.__cyDbg.Cn.shadowMap, r = sm.render;let n = 0;sm.__r = r;sm.render = function (...a) {if (n++ < 1) return r.apply(this, a)}}, () => {const sm = window.__cyDbg.Cn.shadowMap;sm.render = sm.__r}],
    shadowHalf: [() => {const sm = window.__cyDbg.Cn.shadowMap, r = sm.render;let n = 0;sm.__r = r;sm.render = function (...a) {if (n++ % 2 === 0) return r.apply(this, a)}}, () => {const sm = window.__cyDbg.Cn.shadowMap;sm.render = sm.__r}],
    noBloom: [() => {window.__cyDbg.Ty.enabled = false}, () => {window.__cyDbg.Ty.enabled = true}],
    dpr1: [() => {const {Cn, Ta} = window.__cyDbg;window.__abDpr = Cn.getPixelRatio();Cn.setPixelRatio(1);Ta.setPixelRatio(1)}, () => {const {Cn, Ta} = window.__cyDbg;Cn.setPixelRatio(window.__abDpr);Ta.setPixelRatio(window.__abDpr)}],
    /* every opaque, non-instanced mesh drawn as it stands merged into one draw per material and draw state, baked into world
       space (their levels and visibility held for the take): what the draws themselves cost, the triangles and pixels the same */
    merged: [() => {const G = new Map(), out = window.__abM = [], vis = o => {for (; o; o = o.parent) if (!o.visible) return false;return true};
      window.__cyDbg.Jt.updateMatrixWorld(true);
      window.__cyDbg.Jt.traverse(o => {if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.layers.mask || !vis(o) || Array.isArray(o.material) || o.material.transparent || !o.geometry.attributes.position || o.geometry.morphAttributes.position) return;
        const g = o.geometry, k = [o.material.uuid, o.castShadow, o.receiveShadow, o.customDepthMaterial ? o.customDepthMaterial.uuid : "", o.renderOrder, !!g.index, Object.keys(g.attributes).sort().map(a => a + g.attributes[a].itemSize).join()].join("|");
        (G.get(k) || G.set(k, []).get(k)).push(o)});
      for (const L of G.values()) {if (L.length < 2) continue;const g0 = L[0].geometry, nm = Object.keys(g0.attributes), C0 = g0.attributes.position.constructor, P0 = Object.getPrototypeOf(C0.prototype).constructor, BA = P0 === Object ? C0 : P0;let nv = 0, ni = 0, ok = true;
        for (const o of L) {for (const a of nm) if (o.geometry.attributes[a].isInterleavedBufferAttribute) ok = false;nv += o.geometry.attributes.position.count;ni += o.geometry.index ? o.geometry.index.count : 0}
        if (!ok) continue;const geo = new g0.constructor(), M = L[0].matrixWorld.constructor, N3 = new (window.__cyDbg.De.normalMatrix.constructor)(), v = window.__cyDbg.De.position.clone();
        for (const a of nm) {const A = g0.attributes[a], D = new Float32Array(nv * A.itemSize);let off = 0;
          for (const o of L) {const B = o.geometry.attributes[a];N3.getNormalMatrix(o.matrixWorld);
            for (let k = 0; k < B.count; k++) {if (a === "position" || a === "normal") {v.set(B.getX(k), B.getY(k), B.getZ(k));if (a === "position") v.applyMatrix4(o.matrixWorld);else v.applyMatrix3(N3).normalize();D[off++] = v.x;D[off++] = v.y;D[off++] = v.z}
              else for (let c = 0; c < A.itemSize; c++) D[off++] = [B.getX, B.getY, B.getZ, B.getW][c].call(B, k)}}
          geo.setAttribute(a, new BA(D, A.itemSize, A.normalized))}
        if (g0.index) {const I = new Uint32Array(ni);let io = 0, vo = 0;for (const o of L) {const X = o.geometry.index, c = X.count;for (let k = 0; k < c; k++) I[io + k] = X.getX(k) + vo;io += c;vo += o.geometry.attributes.position.count}geo.setIndex(new BA(I, 1))}
        geo.computeBoundingSphere();const m = new L[0].constructor(geo, L[0].material);
        Object.assign(m, {castShadow: L[0].castShadow, receiveShadow: L[0].receiveShadow, customDepthMaterial: L[0].customDepthMaterial, customDistanceMaterial: L[0].customDistanceMaterial, renderOrder: L[0].renderOrder});
        window.__cyDbg.Jt.add(m);out.push([m, L]);for (const o of L) o.layers.mask = 0}
      window.__abMN = [out.length, out.reduce((a, [, L]) => a + L.length, 0)]}, () => {for (const [m, L] of window.__abM) {m.parent.remove(m);m.geometry.dispose();for (const o of L) o.layers.mask = 1}}],
    noBudChunks: [() => {window.__abH = [];window.__cyDbg.Jt.traverse(o => {if (o.isMesh && o.userData._bud && o.layers.mask) {window.__abH.push(o);o.layers.mask = 0}})}, () => {for (const o of window.__abH) o.layers.mask = 1}],
    /* the lights at zero intensity as the take starts (lamps and lanterns by day) left out of the scene's light lists (held hidden
       whatever the app sets meanwhile), so every program is built for the lights that light something: what they cost */
    noZeroLights: [() => {const H = window.__abL = [];window.__cyDbg.Jt.traverse(o => {if (o.isLight && !o.isAmbientLight && o.visible && o.intensity === 0) H.push(o)});
      for (const o of H) {let v = true;Object.defineProperty(o, "visible", {configurable: true, get: () => false, set(x) {v = x}});o.__abV = () => v}
      window.__abX = {lights: H.length, kinds: [...new Set(H.map(o => o.type))]}}, () => {for (const o of window.__abL) {const v = o.__abV();delete o.visible;delete o.__abV;o.visible = v}}],
    /* each instanced chunk after the first of those sharing one geometry given a geometry of its own that holds the same
       attributes (no buffer made or uploaded again), so each keeps its own vertex array state instead of the chunks rebinding
       one in turn. The shells are not disposed when put back: a geometry's dispose frees its attributes' buffers, the shared ones */
    shells: [() => {const G = new Map(), out = window.__abS = [];window.__cyDbg.Jt.traverse(o => {if (o.isInstancedMesh && o.geometry) (G.get(o.geometry) || G.set(o.geometry, []).get(o.geometry)).push(o)});
      let shared = 0;for (const [g, L] of G) {if (L.length < 2) continue;shared++;
        for (const o of L.slice(1)) {const h = new g.constructor();for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
          Object.assign(h, {index: g.index, morphAttributes: g.morphAttributes, morphTargetsRelative: g.morphTargetsRelative, groups: g.groups, drawRange: g.drawRange,
            boundingBox: g.boundingBox, boundingSphere: g.boundingSphere, userData: g.userData});if ("instanceCount" in g) h.instanceCount = g.instanceCount;o.geometry = h;out.push([o, g])}}
      window.__abX = {shells: out.length, sharedGeometries: shared, instanced: [...G.values()].reduce((a, L) => a + L.length, 0)}}, () => {for (const [o, g] of window.__abS) o.geometry = g}]
  };
  /* before a take and after a part is put back, the page is left until it draws steadily again (at least 1.5 s; then five frames
     drawn in the last second and the last frame's fence under 250 ms, twice in a row; at most 60 s): hiding lights changes the
     light count every program is built for, so they are all made again first, a second or more a frame on the GPU, and the
     pacing then holds three times that; a take started meanwhile measured the rebuild */
  const steady = async page => {const t = Date.now();await sleep(1500);let ok = 0;
    while (Date.now() - t < 60000) {const s = await E(page, () => {const now = performance.now(), F = window.__glp.frames;let n = 0;
        for (let i = F.length - 1; i >= 0 && F[i].t > now - 1000; i--) if (F[i].draws > 0) n++;return n >= 5 && window.__cyDbg.pace()[0] < 250}).catch(() => false);
      if (s && ++ok >= 2) break;if (!s) ok = 0;await sleep(250)}
    return Date.now() - t};
  const ctxA = await browser.newContext(ctxOpts);
  for (const y of ABL) try {
    const {page} = await newPage(ctxA);
    await page.addInitScript(PROBE);
    await page.goto(url(y), {waitUntil: "domcontentloaded", timeout: 120000});
    {const w = Date.now();while (Date.now() - w < 180000) {const ok = await E(page, ([y]) => {if (!window.__ready || !window.__firstFrame) return 0;const q = window.__cyPrep && window.__cyPrep();if (q && q.busy) return 0;
      const X = window.__XP;return !X || !X.S || !X.S.bq ? 1 : 0}, [y]).catch(() => 0);if (ok) break;await sleep(500)}}
    await sleep(3000);
    await E(page, () => {const {Cn, Ta, XW} = window.__cyDbg, A = window.__abC = {ta: 0, nta: 0, rf: 0, nrf: 0};const tr = Ta.render.bind(Ta);
      Ta.render = function (...a) {const t = performance.now();try {return tr(...a)} finally {A.ta += performance.now() - t;A.nta++}};
      const cr = Cn.render.bind(Cn);Cn.render = function (sc, cam) {if (XW.rt && Cn.getRenderTarget() === XW.rt && sc && sc.isScene) {const t = performance.now();try {return cr(sc, cam)} finally {A.rf += performance.now() - t;A.nrf++}}return cr(sc, cam)}});
    /* a first orbit thrown away (the GPU is still busy with what the load left it), then the plain take again at the end */
    for (const k of ["warm", "base", ...Object.keys(V), "base2"]) {
      const plain = !V[k];
      if (!plain) await E(page, V[k][0]);
      const settleMs = await steady(page);
      const t0 = await E(page, () => {window.__orbit && window.__orbit(true);const A = window.__abC;A.ta = A.nta = A.rf = A.nrf = 0;window.__abT = [];
        window.__abI = setInterval(() => {const p = window.__cyDbg.pace();window.__abT.push(p[0])}, 250);return performance.now()});
      await sleep(ABLS * 1000);
      const s = await E(page, () => {window.__orbit && window.__orbit(false);clearInterval(window.__abI);const A = window.__abC, T = window.__abT;
        return {t1: performance.now(), ta: A.nta ? A.ta / A.nta : 0, nta: A.nta, rf: A.nrf ? A.rf / A.nrf : 0, nrf: A.nrf, gpu: T.length ? T.reduce((a, b) => a + b, 0) / T.length : 0}});
      const fr = await framesBetween(page, t0 + 300, s.t1), st = frameStats(fr), drawn = fr.filter(f => f.draws > 0);
      const rec = {y, v: k, settleMs, p50: st.p50, p95: st.p95, over33: st.over33, n: st.n, drawnFps: r1(drawn.length / ((s.t1 - t0 - 300) / 1000)), drawsPerDrawn: Math.round(drawn.reduce((a, f) => a + f.draws, 0) / Math.max(1, drawn.length)),
        trisPerDrawn: Math.round(drawn.reduce((a, f) => a + f.tris, 0) / Math.max(1, drawn.length)), merged: k === "merged" ? await E(page, () => window.__abMN) : undefined, extra: plain ? undefined : await E(page, () => {const x = window.__abX;window.__abX = undefined;return x}), gpuMs: r1(s.gpu), composerJsMs: r1(s.ta), reflJsMs: r1(s.rf), reflPerDrawn: r1(s.nrf / Math.max(1, drawn.length))};
      if (k !== "warm") result.ablation.push(rec);save();log(`ablation ${y} ${k}: p50 ${rec.p50} p95 ${rec.p95}, drawn ${rec.drawnFps}/s, draws ${rec.drawsPerDrawn}, gpu ${rec.gpuMs} ms, composer js ${rec.composerJsMs} ms, refl js ${rec.reflJsMs} ms${rec.extra ? " " + JSON.stringify(rec.extra) : ""}`);
      if (!plain) {await E(page, V[k][1]);await steady(page)}
    }
    await Promise.race([page.close(), sleep(20000)]);
  } catch (e) {result.errors.push(`ablation ${y}: ${e.message}`);log("ablation", y, e.message)}
  await Promise.race([ctxA.close(), sleep(20000)]);
}
save();
await Promise.race([ctx.close().then(() => browser.close()), sleep(30000)]);srv && srv.close();
log("saved", OUT);
const bad = result.errors.filter(e => /Shader Error|program not valid/.test(e));
if (bad.length) {log("shader errors:", bad.length, bad[0].slice(0, 300));process.exit(3)}
process.exit(0);
