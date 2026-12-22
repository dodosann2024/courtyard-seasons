// What one program costs this machine's driver, by how much of it the driver has seen before: turns shader-audit.mjs's counts
// into milliseconds. The app's own shaders (shader-audit.mjs --sources) are compiled and linked one at a time on a blank WebGL2
// page, each until the driver reports it linked:
//   novel:     vertex and fragment source both new
//   repeat:    the same two texts again, the first program deleted (what impGeo's bake does)
//   numerals:  the same but for one number in the fragment source
//   seenVs:    a new fragment source beside a vertex source already linked with another one
//   sharedVs:  as seenVs, with the vertex shader object already compiled attached again instead of compiled from its text
// Every sample gives all five, so they compare pair by pair; every other sample takes seenVs and sharedVs first. main: programs the
// scenes draw with; bake: the impostor bakes' (novel, repeat and numerals, and novelDrawn and repeatDrawn: with one triangle drawn and read
// back, as a bake draws at once with the program it has just made; warmDraw: that draw and read again with the program already drawn
// with, the mean of 8; repeatNet: repeatDrawn less its own warmDraw, what the repeat itself costs). batch: all the main samples, new, handed over at once.
// Each text is made new by a factor of 1.000xxx on what it writes, drawn anew on each run, so no cache left on the machine can hold it;
// on macOS the GPU's shader caches are emptied first as well. Except in those two no draw is made: what a driver leaves for the first draw is not in the times.
// node tools/perf/shader-replay.mjs --sources a.json[,b.json] --browser webkit|chromium [--channel chrome] [--gpu-args] [--n 24] [--rounds 2] [--out file.json]
import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {chromium, webkit} from "playwright";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const has = k => process.argv.includes("--" + k);
const HERE = path.dirname(fileURLToPath(import.meta.url)), BR = arg("browser", "webkit"), N = +arg("n", 24), ROUNDS = +arg("rounds", 2), OUT = arg("out", `shader-replay-${BR}.json`);
const log = (...a) => console.log(`[${BR} replay]`, ...a), r2 = x => Math.round(x * 100) / 100;
if (!arg("sources")) {console.error("--sources is needed (shader-audit.mjs --sources writes it)");process.exit(2)}
const src = {}, pairs = new Map();
/* two runs' sources: a text's name is its hash, the same in both (a second text of one hash has a ' added: told apart by its run) */
arg("sources").split(",").forEach((f, i) => {let d;try {d = JSON.parse(fs.readFileSync(f, "utf8"))} catch (e) {log("not read:", f, e.message);return}
  const nm = h => {const k = h in src && src[h] !== d.src[h] ? h + "#" + i : h;src[k] = d.src[h];return k};
  for (const p of d.pairs) {const v = nm(p.v), g = nm(p.f), k = v + "+" + g;pairs.has(k) || pairs.set(k, {...p, v, f: g})}});

/* where a factor can go: the end of main, on the position or the colour */
function slot(text, out) {
  if (!/^#version 300 es/.test(text) || !new RegExp("\\b" + out + "\\b").test(text)) return null;
  const M = [...text.matchAll(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/g)].pop();if (!M) return null;
  let d = 1;for (let i = M.index + M[0].length; i < text.length; i++) {if (text[i] === "{") d++;else if (text[i] === "}" && !--d) return [text.slice(0, i), text.slice(i)]}
  return null}
const cut = {};for (const p of pairs.values()) {if (!(p.v in cut)) cut[p.v] = slot(src[p.v], "gl_Position");if (!(p.f in cut)) cut[p.f] = slot(src[p.f], "pc_fragColor")}
const usable = [...pairs.values()].filter(p => cut[p.v] && cut[p.f]);
const bySize = L => [...L].sort((a, b) => a.fl - b.fl || (a.f < b.f ? -1 : 1));
const spread = (L, n) => L.length <= n ? L : Array.from({length: n}, (_, i) => L[Math.round(i * (L.length - 1) / (n - 1))]);
/* main samples: no two share a source; each has a companion, another fragment source its vertex source is linked with in the app */
const main = [];{const used = new Set(), byV = new Map();for (const p of usable) if (p.o !== "bake") (byV.get(p.v) || byV.set(p.v, []).get(p.v)).push(p);
  const C = [];for (const L of byV.values()) {const S = bySize(L).reverse(), a = S.find(p => !used.has(p.f)), b = a && S.find(p => p.f !== a.f && !used.has(p.f));if (!b) continue;used.add(a.f);used.add(b.f);C.push({kind: "main", v: a.v, f: a.f, mate: b.f, vl: a.vl, fl: a.fl, nm: a.nm})}
  main.push(...spread(bySize(C), N))}
const bake = [];{const u = new Set();for (const p of bySize(usable.filter(p => p.o === "bake"))) if (!u.has(p.v) && !u.has(p.f)) {u.add(p.v);u.add(p.f);bake.push({kind: "bake", v: p.v, f: p.f, vl: p.vl, fl: p.fl, nm: p.nm})}}
if (!main.length) {log("no programs that share a vertex source in", arg("sources"));process.exit(3)}
log(`${pairs.size} pairs, ${usable.length} usable; ${main.length} main samples (${main.map(s => Math.round((s.vl + s.fl) / 1024)).join(", ")} kB), ${bake.length} bake`);

if (process.platform === "darwin") try {execFileSync("sh", [path.join(HERE, "gpu-cache.sh")], {stdio: "inherit"})} catch (e) {log("gpu-cache.sh:", e.message)}
const args = has("gpu-args") ? ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-unsafe-webgpu", "--use-angle=metal"] : ["--ignore-gpu-blocklist"];
const browser = await (BR === "chromium" ? chromium : webkit).launch({headless: !has("headed"), ...(BR === "chromium" ? {args, channel: arg("channel", undefined)} : {})});
const page = await browser.newPage();await page.setContent("<!doctype html><title>replay</title>");
const used = {};for (const s of [...main, ...bake]) for (const h of [s.v, s.f, s.mate]) if (h) used[h] = cut[h];
const info = await page.evaluate(used => {
  const gl = document.createElement("canvas").getContext("webgl2"), e = gl.getExtension("WEBGL_debug_renderer_info"), par = !!gl.getExtension("KHR_parallel_shader_compile");
  const ch = new MessageChannel();let wake = null;ch.port1.onmessage = () => {const w = wake;wake = null;w && w()};const tick = () => new Promise(r => {wake = r;ch.port2.postMessage(0)});
  /* a number no text has had: a random start, then steps a float can tell apart */
  let salt = 1e-4 + Math.random() * 4e-4;const fresh = () => (1 + (salt += 1e-6)).toFixed(7);
  const vs = (h, k) => used[h][0] + `gl_Position.xyz*=${k};` + used[h][1], fs = (h, k) => used[h][0] + `pc_fragColor.rgb*=${k};` + used[h][1];
  const sh = (t, s) => {const o = gl.createShader(t);gl.shaderSource(o, s);gl.compileShader(o);return o};
  const start = (v, f) => {const p = gl.createProgram(), o = [typeof v === "string" ? sh(gl.VERTEX_SHADER, v) : v, sh(gl.FRAGMENT_SHADER, f)];for (const s of o) gl.attachShader(p, s);gl.linkProgram(p);return {p, o}};
  const done = async P => {if (par) while (!gl.getProgramParameter(P.p, 0x91B1)) await tick();if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw Error("not linked: " + (gl.getShaderInfoLog(P.o[0]) || gl.getShaderInfoLog(P.o[1]) || gl.getProgramInfoLog(P.p) || "").slice(0, 200))};
  /* a driver may go on with a program after its link (ANGLE makes some pipelines ahead on its workers) and have the next call wait
     for that: each program is deleted once measured, and a pixel read back (after the deletion in the queue) before the next starts */
  const px = new Uint8Array(4), quiet = async () => {gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);await new Promise(r => setTimeout(r, 4))};
  const one = async (v, f, keep, draw) => {await quiet();const t = performance.now(), P = start(v, f);await done(P);
    const tri = () => {gl.useProgram(P.p);gl.drawArrays(gl.TRIANGLES, 0, 3);gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)};if (draw) tri();const ms = performance.now() - t;
    let warm;if (draw) {const t = performance.now();for (let i = 0; i < 8; i++) tri();warm = (performance.now() - t) / 8}
    gl.deleteProgram(P.p);gl.deleteShader(P.o[1]);if (!keep && typeof v === "string") gl.deleteShader(P.o[0]);return {ms, warm, vs: P.o[0]}};
  const drop = P => {for (const s of P.o) gl.deleteShader(s);gl.deleteProgram(P.p)};
  window.__sample = async (s, flip) => {const o = {}, A = async () => {const v = vs(s.v, fresh()), f = fs(s.f, fresh());
        o.novel = (await one(v, f)).ms;o.repeat = (await one(v, f)).ms;o.numerals = (await one(v, fs(s.f, fresh()))).ms;
        if (s.kind === "bake") {const v = vs(s.v, fresh()), f = fs(s.f, fresh());o.novelDrawn = (await one(v, f, false, true)).ms;const d = await one(v, f, false, true);o.repeatDrawn = d.ms;o.warmDraw = d.warm;o.repeatNet = Math.max(0, d.ms - d.warm)}},
      B = async () => {if (!s.mate) return;const v = vs(s.v, fresh()), m = await one(v, fs(s.mate, fresh()), true);
        o.seenVs = (await one(v, fs(s.f, fresh()))).ms;o.sharedVs = (await one(m.vs, fs(s.f, fresh()))).ms;gl.deleteShader(m.vs)};
    if (flip) {await B();await A()} else {await A();await B()}return o};
  window.__batch = async L => {const T = L.map(s => [vs(s.v, fresh()), fs(s.f, fresh())]);await quiet();const t = performance.now(), Q = T.map(([v, f]) => start(v, f)), call = performance.now() - t;for (const P of Q) await done(P);const ms = performance.now() - t;Q.forEach(drop);return {n: L.length, ms, call}};
  return {renderer: (e ? gl.getParameter(e.UNMASKED_VENDOR_WEBGL) + " | " + gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) + " | " + gl.getParameter(gl.VERSION), par}}, used);
log("renderer:", info.renderer, "KHR_parallel_shader_compile:", info.par);
const res = {tool: "shader-replay", browser: BR, version: browser.version(), platform: process.platform + "/" + process.arch, renderer: info.renderer, parallelCompile: info.par, rounds: ROUNDS, samples: [], batch: [], skipped: [], cut: null};
/* a page that stops answering ends the replay, with what it has: it would hold up every sample after it too */
const ev = (f, a, s = 60) => {let to;return Promise.race([page.evaluate(f, a), new Promise((_, j) => {to = setTimeout(() => {res.cut = `the page did not answer in ${s} s`;j(new Error(res.cut))}, s * 1000)})]).finally(() => clearTimeout(to))};
/* the first programs of a process pay for the compiler's own start: thrown away */
for (const s of main.slice(0, 2)) if (!res.cut) await ev(s => window.__sample(s, 0), s).catch(() => 0);
for (let r = 0; r < ROUNDS && !res.cut; r++) {
  for (const [i, s] of [...main, ...bake].entries()) if (!res.cut) try {const m = await ev(([s, f]) => window.__sample(s, f), [s, (i + r) % 2]);res.samples.push({round: r, kind: s.kind, nm: s.nm, kB: r2((s.vl + s.fl) / 1024), ...Object.fromEntries(Object.entries(m).map(([k, x]) => [k, r2(x)]))})}
    catch (e) {res.skipped.push({v: s.v, f: s.f, err: e.message.slice(0, 300)});log("skipped", s.nm, e.message.slice(0, 200))}
  const ok = main.filter(s => !res.skipped.some(q => q.v === s.v && q.f === s.f));
  if (ok.length && !res.cut) try {const b = await ev(L => window.__batch(L), ok, 180);res.batch.push({n: b.n, ms: r2(b.ms), callMs: r2(b.call), perProgramMs: r2(b.ms / b.n)})} catch (e) {log("batch:", e.message)}}
const q = (a, p) => {const s = [...a].sort((x, y) => x - y);return s.length ? r2(s[Math.min(s.length - 1, Math.floor(p * s.length))]) : null};
res.classes = {};res.ratios = {};
for (const k of ["main", "bake"]) {const S = res.samples.filter(s => s.kind === k);if (!S.length) continue;res.classes[k] = {};
  for (const c of ["novel", "repeat", "numerals", "seenVs", "sharedVs", "novelDrawn", "repeatDrawn", "warmDraw", "repeatNet"]) {const V = S.map(s => s[c]).filter(x => x !== undefined);if (V.length) res.classes[k][c] = {n: V.length, median: q(V, .5), mean: r2(V.reduce((a, b) => a + b, 0) / V.length), p90: q(V, .9), byRound: Array.from({length: ROUNDS}, (_, r) => q(S.filter(s => s.round === r && s[c] !== undefined).map(s => s[c]), .5))}}
  /* pair by pair, then the median: a sample's size does not count in it */
  const R = (a, b) => q(S.filter(s => s[a] !== undefined && s[b] > 0).map(s => s[a] / s[b]), .5);
  res.ratios[k] = {repeatToNovel: R("repeat", "novel"), numeralsToNovel: R("numerals", "novel"), seenVsToNovel: R("seenVs", "novel"), sharedVsToSeenVs: R("sharedVs", "seenVs")}}
fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
for (const k in res.classes) log(k, Object.entries(res.classes[k]).map(([c, v]) => `${c} ${v.median} ms`).join(", "), JSON.stringify(res.ratios[k]));
if (res.cut) log("cut short:", res.cut);log("batch", JSON.stringify(res.batch));log("saved", OUT);
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 20000))]);
process.exit(res.samples.length ? 0 : 3);
