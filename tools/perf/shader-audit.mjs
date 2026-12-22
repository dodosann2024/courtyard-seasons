// What the app compiles, and why: every program linked on a session through the scenes, with its sources, its call site in the
// app, when the driver had it ready and what the page waited on it (gl-probe.js behind window.__glpAudit). Measurement only:
// nothing here changes the app. The counts are the same on any renderer with the same path (KHR_parallel_shader_compile or not);
// the times mean something only on a GPU (shader-replay.mjs measures there what one program of each kind costs).
//   short: def -> jp -> cn; tour: def -> jp -> cn -> kr -> eu -> sea -> desert -> serengeti. Each order is taken in two modes:
//   nopre:   window.__cyNoPre (nothing prepared in the background) and each click only once the scene's polish is built and the
//            driver has linked all it was given: every switch is cold and starts on an idle driver
//   default: as a visitor, --dwell ms after each switch, whatever is still compiling then
// Each take is a fresh browser and profile; on macOS the GPU's shader caches are emptied first (gpu-cache.sh).
// node tools/perf/shader-audit.mjs --browser webkit|chromium [--mobile] [--orders short,tour | --order def,jp,...] [--modes nopre,default]
//   [--dwell 6000] [--root site] [--origin URL] [--out file.json] [--sources file.json] [--channel chrome] [--gpu-args] [--headed]
//   [--fake-par] [--viewport 1440x900] [--dpr 2] [--max-wait 90000] [--budget minutes]
// --fake-par: software GL made to report KHR_parallel_shader_compile, each program "linking" for 400 ms (as in shots.mjs), so
// the path a GPU driver takes is taken; its ready times and what is pending at a click are then made up (fakePar in the output).
// --sources: the shader texts and the pairs linked, for shader-replay.mjs. --budget: after that many minutes no take is started
// and the one going on makes no further switch.
// Windows (JSON, takes[].windows): boot, dwell (after the boot and after each switch), switch (click to done), and the take whole.
// In each: links; unique and novel (never linked before on this take) pairs, vertex and fragment sources; the links by call site;
// exact repeats and why; variants that differ in numerals only, and in the scene's state only; ready times; coverage.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {chromium, webkit, devices} from "playwright";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const has = k => process.argv.includes("--" + k);
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(arg("root", path.resolve(HERE, "../..")));
const BR = arg("browser", "webkit"), MOBILE = has("mobile"), DWELL = +arg("dwell", 6000), FAKEPAR = has("fake-par"), MAXW = +arg("max-wait", 90000);
const NAMED = {short: ["def", "jp", "cn"], tour: ["def", "jp", "cn", "kr", "eu", "sea", "desert", "serengeti"]};
const ORDERS = arg("order") ? [["custom", arg("order").split(",")]] : arg("orders", "short,tour").split(",").map(k => {if (!NAMED[k]) throw Error(`no order called ${k}`);return [k, NAMED[k]]});
const MODES = arg("modes", "nopre,default").split(",");
for (const m of MODES) if (!["nopre", "default"].includes(m)) throw Error(`no mode called ${m}`);
const OUT = arg("out", `shader-audit-${BR}${MOBILE ? "-mobile" : ""}.json`), SRCOUT = arg("sources"), BUDGET = +arg("budget", 0) * 60000;
const PROBE = fs.readFileSync(path.join(HERE, "gl-probe.js"), "utf8");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(`[${BR}${MOBILE ? "/mobile" : ""}]`, ...a);
const r1 = x => Math.round(x * 10) / 10;
const pct = (a, p) => {if (!a.length) return null;const s = [...a].sort((x, y) => x - y);return r1(s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))])};

const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".bin": "application/octet-stream"};
function serve(root) {
  return new Promise(r => {const s = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);if (p.endsWith("/")) p += "index.html";
    const f = path.join(root, p);
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {res.writeHead(404);res.end();return}
    res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600", "content-length": fs.statSync(f).size});
    fs.createReadStream(f).pipe(res)});
  s.listen(0, "127.0.0.1", () => r({url: `http://127.0.0.1:${s.address().port}`, close: () => s.close()}))})
}
const srv = arg("origin") ? null : await serve(ROOT), ORIGIN = arg("origin", srv && srv.url);

/* ---- the call sites, found in the served scripts by their text, so their lines hold for any build; at = the line in src/app.js at
   9b22c22 (moved ones are reported). A stack belongs to the innermost of its frames that is one of these */
const SITES = [
  ["warm", "app", 5674, "ps?Cn.compile(B[0],De,B[0])"], ["night", "app", 5727, "const B=L[0].slice(i,i+8);i+=B.length;Cn.compile("],
  ["gate", "app", 5629, "progs(Cn.compile(one(o),De,Jt),G)"], ["passProgs", "app", 6376, "for(const s of STND){s.material=ov;Cn.compile("],
  ["passProgs", "app", 6378, "const B=L.slice(i,i+8);Cn.compile("], ["passDraw", "app", 6385, "Cn.render(sc,cam);rd=readAsync("],
  ["bake", "app", 6670, "Cn.render(sc,cams[i])"], ["warmDraw", "app", 5700, "Cn.setRenderTarget(r);Cn.render(Jt,De);if(rf)"],
  ["warmDraw", "app", 5719, "XrefDraw(pd.G,pd);XW.need=1"], ["liveFrame", "app", 6015, "Cn.setRenderTarget(null),Cn.render(Jt,De);else if(des)Ta.render()"],
  ["liveReflection", "app", 4618, "function XrefRender(G){"], ["bootEnv", "app", 3888, "Jt.environment=ey.fromScene("],
  ["pageTurn", "ui", null, "gl.linkProgram(pr)"], ["serengetiWarm", "serengeti", null, "of Cn.compile(o,De,d>1?o:Jt))mats.add(m)"]];
/* linked ahead of their first draw; made by the frame that draws them */
const AHEAD = new Set(["warm", "bgWarm", "bgNight", "night", "gate", "serengetiWarm"]), MISS = new Set(["liveFrame", "liveReflection"]);
const get = async u => {const r = await fetch(u);if (!r.ok) throw Error(`${u}: ${r.status}`);return r.text()};
const page0 = await get(ORIGIN + "/"), bundles = {};
{const names = [...new Set((page0 + await get(ORIGIN + "/serengeti/")).match(/assets\/(?:app|ui|serengeti|desert|sea)\.[0-9a-f]{10}\.js/g) || [])];
  for (const n of names) bundles[n.split("/")[1].split(".")[0]] = await get(ORIGIN + "/" + n);
  /* the savanna's script is named in the app's, not in the page */
  if (!bundles.serengeti) {const m = /assets\/serengeti\.[0-9a-f]{10}\.js/.exec((bundles.app || "") + (bundles.ui || "")) || (srv && fs.readdirSync(path.join(ROOT, "assets")).filter(f => /^serengeti\.[0-9a-f]{10}\.js$/.test(f)).map(f => "assets/" + f));
    if (m && m[0]) bundles.serengeti = await get(ORIGIN + "/" + m[0])}}
const LINE = new Map(), sites = [];
for (const [o, f, at, text] of SITES) {const L = (bundles[f] || "").split("\n"), hit = L.flatMap((l, i) => l.includes(text) ? [i + 1] : []);
  if (hit.length !== 1) throw Error(`call site ${o} (${f}.js, "${text}"): found ${hit.length} times, not once`);
  LINE.set(f + ".js:" + hit[0], o);sites.push({origin: o, at: `${f}.js:${hit[0]}`, moved: at !== null && at !== hit[0] ? at : undefined})}
if (sites.some(s => s.moved)) log("call sites moved since 9b22c22:", sites.filter(s => s.moved).map(s => `${s.origin} ${s.moved} -> ${s.at}`).join(", "));

/* ---- three's cache key read back: the order of its fields and of its two bit masks taken from the bundle's own code (JE) */
const KEY = (() => {const t = bundles.app, i = t.indexOf("{S.push(R.precision)"), j = t.indexOf("function x(S)", i), s = t.slice(i, j), k = s.indexOf("a.disableAll()");
  const F = [...s.slice(0, k).matchAll(/S\.push\(R\.(\w+)\)/g)].map(m => m[1]), [m1, m2] = s.slice(k).split("S.push(a.mask)").map(x => {const B = [];for (const m of x.matchAll(/R\.(\w+)&&a\.enable\((\d+)\)/g)) B[+m[2]] = m[1];return B});
  if (i < 0 || j < 0 || F[0] !== "precision" || !F.includes("numPointLights") || !m1.includes("envMap") || !m2.includes("fog")) throw Error("three's cache key fields not found in the app's script");
  return {F, m1, m2}})();
const STATE = {lights: ["numDirLights", "numPointLights", "numSpotLights", "numSpotLightMaps", "numHemiLights", "numRectAreaLights", "numLightProbes"],
  shadow: ["numDirLightShadows", "numPointLightShadows", "numSpotLightShadows", "numSpotLightShadowsWithMaps", "shadowMapType", "shadowMapEnabled"],
  fog: ["fogExp2", "fog"], envMap: ["envMapMode", "envMapCubeUVHeight", "envMap"], toneMapping: ["toneMapping"], colorSpace: ["outputColorSpace", "rendererColorSpace"], clipping: ["numClippingPlanes", "numClipIntersection"]};
const STATEOF = Object.fromEntries(Object.entries(STATE).flatMap(([g, L]) => L.map(k => [k, g])));
const keyMemo = new Map();
/* {field: value}: shader (the built-in's name, or a shader material's two source ids), defines, the fields, custom (the material's own key) */
function parseKey(key) {
  if (keyMemo.has(key)) return keyMemo.get(key);
  const T = key.split(","), i = T.findIndex((x, k) => k > 0 && /^(highp|mediump|lowp)$/.test(x));let o = null;
  if (i < 0) o = {shader: "raw", custom: key};
  else {const own = /^\d+$/.test(T[0]) ? 2 : 1;o = {shader: T.slice(0, own).join(), defines: T.slice(own, i).join()};
    KEY.F.forEach((f, k) => {o[f] = T[i + k]});const m = i + KEY.F.length;
    [KEY.m1, KEY.m2].forEach((B, k) => B.forEach((f, b) => {if (f) o[f] = (+T[m + k] >>> b) & 1}));
    o.rendererColorSpace = T[m + 2];o.custom = T.slice(m + 3).join(",")}
  keyMemo.set(key, o);return o}
const diffKeys = (a, b) => Object.keys({...a, ...b}).filter(k => a[k] !== b[k]);
const stateless = k => {const o = parseKey(k);return Object.keys(o).filter(f => !STATEOF[f]).map(f => o[f]).join("\u0001")};

/* ---- numerals: a source with every number in it replaced (names that hold digits, like vec3 or uv1, left alone) */
const NUM = /(?<![A-Za-z0-9_.])(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?(?![A-Za-z0-9_.])/g;
const SRC = {}, numMemo = new Map();
const noNum = h => {if (!numMemo.has(h)) numMemo.set(h, (SRC[h] || h).replace(NUM, "#"));return numMemo.get(h)};
const pairOf = p => p.v + "+" + p.f, npair = p => noNum(p.v) + "\u0001" + noNum(p.f);
/* the numbers two such variants differ in, and the code around the first */
function numDiff(a, b) {
  const out = [];let at = "";
  for (const k of ["v", "f"]) {const x = SRC[a[k]] || "", y = SRC[b[k]] || "";if (x === y) continue;const A = [...x.matchAll(NUM)], B = [...y.matchAll(NUM)];
    A.forEach((m, i) => {if (B[i] && m[0] !== B[i][0]) {out.push([m[0], B[i][0]]);if (!at) at = x.slice(Math.max(0, m.index - 50), m.index + 30).replace(/\s+/g, " ")}})}
  return {numbers: out.length, values: [...new Map(out.map(d => [d.join(), d])).values()].slice(0, 4), at}}

/* ---- in the page, before any of its scripts, with the probe: the app's debug handle (?debug=1) caught as it is set; its
   shader checks put back off as on the live site (?debug=1 turns them on: a log and a status read per program), and each
   program three makes tied to its cache key at once (one made and disposed of within a task is not in the list afterwards) */
const HOOK = `(() => {const A = window.__glp.au, K = A.keys = [], ki = new Map();let dbg;A.hook = {};
  const note = p => {const r = p && p.program && A.rec(p.program);if (!r) return;let i = ki.get(p.cacheKey);if (i === undefined) {i = K.length;K.push(p.cacheKey);ki.set(p.cacheKey, i)}r.k = i;r.nm = p.name || p.type || ""};
  Object.defineProperty(window, "__cyDbg", {configurable: true, enumerable: true, get: () => dbg, set(v) {dbg = v;
    try {const Cn = v.Cn, L = Cn.info.programs;A.hook = {t: performance.now(), had: L.length, checked: Cn.debug.checkShaderErrors};Cn.debug.checkShaderErrors = false;
      for (const p of L) note(p);
      Object.defineProperty(L, "push", {configurable: true, writable: true, value(...a) {a.forEach(note);return Array.prototype.push.apply(this, a)}});
      /* the light state a program is made for (day or night, "!" forced: the other state's made ahead) and whether a background preparation is running */
      A.tag = () => {const Z = v.Zl, f = Z && Z.f, q = window.__cyPrep && window.__cyPrep();return (f ? f + "!" : Z ? Z.q().m || "" : "") + (q && q.pre ? "b" : "")}}
    catch (e) {A.hook.err = String(e)}}})})();`;
const FAKE = `(() => {const C = 0x91B1, born = new WeakMap();
  for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
    const ge = P.getExtension, gp = P.getProgramParameter, lk = P.linkProgram;
    P.getExtension = function (n) {return n === "KHR_parallel_shader_compile" ? {COMPLETION_STATUS_KHR: C, MAX_SHADER_COMPILER_THREADS_KHR: 0x91B0, maxShaderCompilerThreadsKHR() {}} : ge.call(this, n)};
    P.linkProgram = function (p) {born.set(p, performance.now());return lk.call(this, p)};
    P.getProgramParameter = function (p, k) {return k === C ? performance.now() - (born.get(p) || 0) > 400 : gp.call(this, p, k)}}})();`;

/* ---- the analysis of one window: programs P[a..b) of a take, those before it (seen) known */
const originOf = (p, stacks) => {const fr = stacks[p.s].split(" ").filter(Boolean);let o = null;
  for (const f of fr) if (LINE.has(f)) {o = LINE.get(f);break}
  if (!o) {const f = fr.find(f => /^(serengeti|desert|sea)\.js:/.test(f));o = f ? f.split(".")[0] : "other"}
  if (o === "warm" && /b$/.test(p.z || "")) o = /!/.test(p.z) ? "bgNight" : "bgWarm";
  return o};
const tally = (L, f) => {const o = {};for (const x of L) {const k = f(x);o[k] = (o[k] || 0) + 1}return o};
const syncMs = p => (p.cp || 0) + (p.lk || 0) + (p.b ? p.b[2] : 0);
/* why a program's exact text is linked again: the closest of the earlier ones it repeats */
function repeatCause(p, prev, keys) {
  const same = prev.filter(q => q.c === p.c);if (!same.length) return "other context";
  if (p.k === undefined || same.every(q => q.k === undefined)) return "not three's";
  if (same.some(q => q.k !== p.k && (q.x === undefined || q.x > p.t))) return "another cache key, same text";
  if (same.some(q => q.k === p.k && q.x !== undefined && q.x <= p.t)) return p.o === "bake" ? "impGeo bm.dispose" : "released, made again";
  if (same.some(q => q.k !== p.k)) return "another cache key, same text (released)";
  return "same key, still held"}
function analyse(P, a, b, keys) {
  const L = P.slice(a, b), seen = {pair: new Map(), vs: new Set(), fs: new Set(), num: new Map()};
  const add = p => {const k = pairOf(p), n = npair(p);(seen.pair.get(k) || seen.pair.set(k, []).get(k)).push(p);seen.vs.add(p.v);seen.fs.add(p.f);if (!seen.num.has(n)) seen.num.set(n, p)};
  for (const p of P.slice(0, a)) add(p);
  const novel = {pair: 0, vs: 0, fs: 0, seenVsNovelFs: 0, novelVsSeenFs: 0, seenBoth: 0}, dup = new Map(), near = new Map();
  for (const p of L) {const k = pairOf(p), nv = !seen.vs.has(p.v), nf = !seen.fs.has(p.f);if (nv) novel.vs++;if (nf) novel.fs++;
    if (seen.pair.has(k)) {const c = repeatCause(p, seen.pair.get(k), keys), g = k + "|" + c + "|" + p.o, d = dup.get(g) || dup.set(g, {n: 0, cause: c, origin: p.o, name: p.nm || "", syncMs: 0, kB: r1((p.vl + p.fl) / 1024), pair: k}).get(g);d.n++;d.syncMs += syncMs(p)}
    else {novel.pair++;if (!nv && nf) novel.seenVsNovelFs++;if (nv && !nf) novel.novelVsSeenFs++;if (!nv && !nf) novel.seenBoth++;
      const n = npair(p), q = seen.num.get(n);
      if (q) {const df = p.k !== undefined && q.k !== undefined ? diffKeys(parseKey(keys[p.k]), parseKey(keys[q.k])) : [], st = df.some(f => STATEOF[f]), g = n + (st ? "|s" : ""), e = near.get(g) || near.set(g, {n: 0, cause: st ? "state count" : "baked literal", origin: p.o, name: p.nm || "", keyFields: df.slice(0, 6), ...numDiff(q, p)}).get(g);
        e.n++}}
    add(p)}
  /* the same material in another state of the scene (lights, shadows, fog, environment, tone mapping, colour space, clipping) */
  const G = new Map();for (const p of L) if (p.k !== undefined) {const s = stateless(keys[p.k]);(G.get(s) || G.set(s, new Map()).get(s)).set(p.k, p)}
  const V = [...G.values()].filter(m => m.size > 1), by = {}, ex = new Map();
  for (const m of V) {const [k0, ...ks] = [...m.keys()];const gs = new Set();for (const k of ks) for (const f of diffKeys(parseKey(keys[k0]), parseKey(keys[k]))) gs.add(STATEOF[f] || f);
    const s = [...gs].sort().join("+");by[s] = (by[s] || 0) + m.size - 1;ex.has(s) || ex.set(s, [...m.keys()].slice(0, 3).map(k => {const o = parseKey(keys[k]);return Object.fromEntries(["numPointLights", "numSpotLights", "numDirLightShadows", "numSpotLightShadows", "fog", "toneMapping", "outputColorSpace"].map(f => [f, o[f]]))}))}
  const rd = L.filter(p => p.r !== undefined).map(p => p.r - p.t), day = L.filter(p => p.r !== undefined && p.o === "warm" && /^D$/.test(p.z || "")).map(p => p.r - p.t);
  return {links: L.length, unique: {pair: new Set(L.map(pairOf)).size, vs: new Set(L.map(p => p.v)).size, fs: new Set(L.map(p => p.f)).size, pairNoNumerals: new Set(L.map(npair)).size}, novel,
    byOrigin: tally(L, p => p.o), byContext: tally(L, p => p.c), kB: r1(L.reduce((s, p) => s + p.vl + p.fl, 0) / 1024), syncMs: r1(L.reduce((s, p) => s + syncMs(p), 0)),
    dup: {n: [...dup.values()].reduce((s, d) => s + d.n, 0), byCause: [...dup.values()].reduce((o, d) => (o[d.cause] = (o[d.cause] || 0) + d.n, o), {})},
    dupGroups: [...dup.values()].map(d => ({...d, syncMs: r1(d.syncMs)})).sort((x, y) => y.n - x.n),
    nearDup: [...near.values()].sort((x, y) => y.n - x.n),
    stateVariants: {groups: V.length, extra: V.reduce((s, m) => s + m.size - 1, 0), byField: by, examples: Object.fromEntries(ex)},
    link: {stepMs: null, perProgramReadyMs: {n: rd.length, p50: pct(rd, 50), p95: pct(rd, 95)}, dayReadyMs: {n: day.length, p50: pct(day, 50), p95: pct(day, 95)}, completionPolls: L.reduce((s, p) => s + p.n, 0), pendingAtClick: null},
    coverage: {warmed: L.filter(p => AHEAD.has(p.o)).length, firstUseMiss: L.filter(p => MISS.has(p.o)).length, firstUseMissSyncMs: r1(L.filter(p => MISS.has(p.o)).reduce((s, p) => s + syncMs(p), 0)), neverUsed: L.filter(p => p.u === undefined).length}}}
/* H5 over a take: texts three made under more than one cache key; and the converse, one key holding more than one text */
function keyCheck(P, keys, win) {
  const T = new Map(), K = new Map();
  for (const p of P) {if (p.k === undefined) continue;const k = pairOf(p);(T.get(k) || T.set(k, new Map()).get(k)).set(p.k, T.get(k).get(p.k) || p);(K.get(p.k) || K.set(p.k, new Map()).get(p.k)).set(k, p)}
  const G = [...T.values()].filter(m => m.size > 1), byScene = {}, fields = {};
  const groups = G.map(m => {const L = [...m.values()].sort((a, b) => a.t - b.t), df = new Set();
    for (const p of L.slice(1)) {const y = win(p.t);byScene[y] = (byScene[y] || 0) + 1;for (const f of diffKeys(parseKey(keys[L[0].k]), parseKey(keys[p.k]))) df.add(f)}
    const s = [...df].join("+");fields[s] = (fields[s] || 0) + L.length - 1;return {keys: L.length, fields: [...df], name: L[0].nm || "", origins: [...new Set(L.map(p => p.o))], scenes: [...new Set(L.map(p => win(p.t)))]}});
  const C = [...K.entries()].filter(([, m]) => m.size > 1).map(([k, m]) => {const L = [...m.values()];return {custom: parseKey(keys[k]).custom.slice(0, 80), texts: m.size, name: L[0].nm || "", ...numDiff(L[0], L[1])}});
  /* the rain chain's keys (src/app.js:5516, :5524): two lengths run together, and a height rounded shorter than the text has it */
  const J = {};for (const p of P) if (p.k !== undefined) {const c = parseKey(keys[p.k]).custom;if (/^jp[wd]/.test(c)) (J[c] || (J[c] = new Set())).add(pairOf(p))}
  return {keyed: P.filter(p => p.k !== undefined).length, unkeyed: P.filter(p => p.k === undefined).length, distinctKeys: K.size, distinctPairs: T.size,
    sameTextGroups: groups.length, extraKeys: groups.reduce((s, g) => s + g.keys - 1, 0), byScene, byFields: fields, groups: groups.sort((a, b) => b.keys - a.keys).slice(0, 40),
    sameKeyOtherText: C, jpwKeys: Object.fromEntries(Object.entries(J).map(([k, s]) => [k, s.size]))}}

/* ---- the takes */
const CHROME_ARGS = has("gpu-args") ? ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-webgpu", "--use-angle=metal"] : ["--ignore-gpu-blocklist"];
const ctxOpts = MOBILE ? {...devices["iPhone 15 Pro Max"]} : {viewport: {width: 1440, height: 900}, deviceScaleFactor: 2};
if (BR !== "webkit") delete ctxOpts.defaultBrowserType;
if (arg("viewport")) {const [width, height] = arg("viewport").split("x").map(Number);ctxOpts.viewport = {width, height}}
if (arg("dpr")) ctxOpts.deviceScaleFactor = +arg("dpr");
const result = {tool: "shader-audit", browser: BR, version: null, mobile: MOBILE, platform: process.platform + "/" + process.arch, fakePar: FAKEPAR, renderer: null, parallelCompile: null, dwell: DWELL, viewport: ctxOpts.viewport, dpr: ctxOpts.deviceScaleFactor, sites, takes: [], errors: []};
const save = () => fs.writeFileSync(OUT, JSON.stringify(result));
const E = (page, f, a) => Promise.race([page.evaluate(f, a), new Promise((_, j) => setTimeout(() => j(new Error("page did not answer in 60 s")), 60000))]);
const settled = (page, y, sw) => E(page, ([y, sw]) => {const s = window.__cySw;if (sw ? !s || s.y !== y || !s.t1 : s && s.y !== y) return 0;if (!window.__ready || !window.__firstFrame) return 0;
  if (y === "desert" && window.__desProg && !window.__desProg().done) return 0;if (window.__cyPrep && window.__cyPrep().busy) return 0;return performance.now()}, [y, sw]);
const until = async (f, ms, step = 100) => {const w = Date.now();for (;;) {const v = await f();if (v) return v;if (Date.now() - w > ms) return 0;await sleep(step)}};
const clearCaches = () => {if (process.platform !== "darwin") return;try {execFileSync("sh", [path.join(HERE, "gpu-cache.sh")], {stdio: "inherit"})} catch (e) {log("gpu-cache.sh:", e.message)}};
const COLS = ["c", "t", "v", "f", "vl", "fl", "o", "z", "k", "nm", "cp", "lk", "n", "r", "rs", "b", "u", "x"], pairs = new Map();

const T0 = Date.now();
async function take(name, order, mode) {
  const tk = {order: name, scenes: order, mode, windows: [], errors: []}, W = [];
  clearCaches();
  const browser = await (BR === "chromium" ? chromium : webkit).launch({headless: !has("headed"), ...(BR === "chromium" ? {args: CHROME_ARGS, channel: arg("channel", undefined)} : {})});
  result.version = browser.version();
  try {
    const ctx = await browser.newContext(ctxOpts), page = await ctx.newPage();
    page.on("pageerror", e => {tk.errors.push(String(e).slice(0, 300));log("pageerror", String(e).slice(0, 200))});
    page.on("console", m => {if (m.type() === "error") tk.errors.push("console: " + m.text().slice(0, 300))});
    await page.addInitScript({content: `${FAKEPAR ? FAKE : ""}window.__glpAudit = 1;${mode === "nopre" ? "window.__cyNoPre = true;" : ""}\n${PROBE}\n${HOOK}`});
    const now = () => E(page, () => performance.now()), url = y => `${ORIGIN}/${y === "def" ? "" : y + "/"}?debug=1`;
    const sweep = () => E(page, () => {const A = window.__glp.au, q = A.sweep();return q && {t: performance.now(), ids: q}});
    let cur = order[0];
    await page.goto(url(cur), {waitUntil: "domcontentloaded", timeout: 120000});
    const t0 = await until(() => settled(page, cur).catch(() => 0), MAXW * 2);if (!t0) throw Error(`${cur} never settled`);
    W.push({w: "boot", y: cur, a: 0, b: t0});
    let from = t0;
    const dwell = async () => {let drain = null;
      /* idle: the scene's polish built, nothing linked for 1.5 s and nothing still linking */
      if (mode === "nopre") {const w = Date.now();let n = -1, still = 0;
        const ok = await until(async () => {const q = await sweep(), s = await E(page, () => {const X = window.__XP && window.__XP.S;return {n: window.__glp.au.progs.length, busy: !!X && (!X.built || !!X.bq)}});
          still = !s.busy && s.n === n && !(q && q.ids.length) ? still + 1 : 0;n = s.n;return still >= 3}, MAXW, 500);drain = {ms: Date.now() - w, idle: !!ok}} else await sleep(DWELL);
      return drain};
    for (const y of order.slice(1)) {
      if (BUDGET && Date.now() - T0 > BUDGET) {tk.errors.push(`cut before ${y}: over the ${arg("budget")} minutes`);break}
      const drain = await dwell(), pend = await sweep(), c = await E(page, y => {const t = performance.now();window.__go(y);return t}, y);
      W.push({w: "dwell", y: cur, a: from, b: c, drain});
      const t1 = await until(() => settled(page, y, 1).catch(() => 0), MAXW, 50);
      const info = await E(page, c => {const X = window.__cyWarmT, f = p => {const e = X && X[0][1] >= c && X.find(([k]) => k.startsWith(p));return e ? e[1] : 0};
        const q = window.__cyPrep && window.__cyPrep(), L = q && q.log[q.log.length - 1];return {compiled: f("compiled"), linked: f("linked"), hit: L && L.y === (window.__cySw || {}).y ? L.hit : null, lost: window.__cyDbg.Cn.getContext().isContextLost()}}, c);
      const b = t1 || await now();
      W.push({w: "switch", y, from: cur, a: c, b, done: !!t1, info, pend: pend && pend.ids});log(`${name}/${mode} ${cur}->${y}: ${t1 ? Math.round(t1 - c) + " ms" : "not done"}, pending at the click ${pend ? pend.ids.length : "?"}`);
      if (!t1) tk.errors.push(`switch to ${y} not done in ${MAXW} ms`);
      from = b;cur = y}
    const drain = await dwell();await sweep();const end = await now();W.push({w: "dwell", y: cur, a: from, b: end, drain});
    const D = await E(page, () => {const P = window.__glp, A = P.au;return {progs: A.progs, stacks: A.stacks, keys: A.keys, hook: A.hook, renderer: P.renderer, par: !!P.par, lk: P.lk.length, src: Object.keys(A.src)}});
    const need = D.src.filter(h => !(h in SRC));for (let i = 0; i < need.length; i += 200) Object.assign(SRC, await E(page, H => Object.fromEntries(H.map(h => [h, window.__glp.au.src[h]])), need.slice(i, i + 200)));
    result.renderer = D.renderer;result.parallelCompile = D.par;tk.hook = D.hook;
    if (D.hook.err || !D.hook.t) throw Error("the app's debug handle was not caught: " + (D.hook.err || "never set"));
    const P = D.progs;for (const p of P) p.o = originOf(p, D.stacks);
    for (const p of P) {const k = pairOf(p), q = pairs.get(k) || pairs.set(k, {v: p.v, f: p.f, vl: p.vl, fl: p.fl, c: p.c, o: p.o, nm: p.nm || "", n: 0}).get(k);q.n++}
    const at = t => {const i = P.findIndex(p => p.t >= t);return i < 0 ? P.length : i}, sceneAt = t => {const w = W.find(w => t < w.b) || W[W.length - 1];return w.y};
    for (const w of W) {const a = at(w.a), r = {window: w.w, scene: w.y, from: w.from, ms: Math.round(w.b - w.a), done: w.done, drain: w.drain, range: [a, w === W[W.length - 1] ? P.length : at(w.b)]};
      Object.assign(r, analyse(P, ...r.range, D.keys));
      if (w.info) {r.link.stepMs = w.info.compiled && w.info.linked ? Math.round(w.info.linked - w.info.compiled) : null;r.hit = w.info.hit;if (w.info.lost) tk.errors.push(`context lost by ${w.y}`);
        if (w.pend) {r.link.pendingAtClick = w.pend.length;r.link.pendingByOrigin = tally(w.pend, i => P[i].o)}}
      tk.windows.push(r)}
    tk.whole = analyse(P, 0, P.length, D.keys);tk.keyCheck = keyCheck(P, D.keys, sceneAt);
    tk.otherStacks = Object.entries(tally(P.filter(p => p.o === "other"), p => D.stacks[p.s])).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([s, n]) => ({n, stack: s}));
    tk.cols = COLS;tk.programs = P.map(p => COLS.map(c => p[c] === undefined ? null : p[c]));
    if (D.lk !== P.length) tk.errors.push(`P.lk holds ${D.lk} links, the audit ${P.length}`);
    const w = tk.whole, k = tk.keyCheck;
    log(`${name}/${mode}: ${w.links} links, ${w.unique.pair} pairs (${w.unique.vs} vs, ${w.unique.fs} fs), repeats ${w.dup.n} ${JSON.stringify(w.dup.byCause)}, by origin ${JSON.stringify(w.byOrigin)}, texts under several keys ${k.sameTextGroups} (+${k.extraKeys}), numerals only ${w.nearDup.reduce((s, d) => s + d.n, 0)}`);
  } catch (e) {tk.errors.push(e.message);log(`${name}/${mode}:`, e.message)}
  result.takes.push(tk);save();
  if (SRCOUT) {const used = {};for (const p of pairs.values()) {used[p.v] = SRC[p.v];used[p.f] = SRC[p.f]}fs.writeFileSync(SRCOUT, JSON.stringify({renderer: result.renderer, browser: BR, mobile: MOBILE, pairs: [...pairs.values()], src: used}))}
  await Promise.race([browser.close(), sleep(20000)]);
}
for (const [name, order] of ORDERS) for (const mode of MODES) {
  if (BUDGET && Date.now() - T0 > BUDGET) {result.errors.push(`${name}/${mode} not taken: over the ${arg("budget")} minutes`);log(`${name}/${mode} not taken: over budget`);continue}
  await take(name, order, mode)}
save();srv && srv.close();log("saved", OUT);
/* a take cut short is in the file's errors; the run fails only when nothing at all was measured */
process.exit(result.takes.some(t => t.whole) ? 0 : 3);
