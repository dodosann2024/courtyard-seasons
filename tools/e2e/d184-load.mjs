// d184 load proof, the same harness on every build: BUILDS="d182=/tmp/m182,d183=/tmp/m184,new=." (each served as committed). Not part of CI.
//   cold_desert  /desert/ opened cold      cold_jp  /jp/ opened cold      switch  /jp/ loaded and settled 8 s, then the desert button
//   views: phone (iPhone 13 emulation, 4x CPU throttle) and desk (1280x720). Times from navigation (cold) or the click (switch):
//     firstFrameMs  first rAF callback with the app canvas (switch: the first after the click that draws with the desert's page set)
//     readyMs       the yard usable: jp __ready; desert __desQA().ready (its animals placed), the same flag on every build
//     doneMs        desert models all parsed (__desProg().done); switchDoneMs (new build only) __ready true again after the switch
//   long tasks (>50 ms) from 0 / the click to doneMs, count, total, longest, and their main-thread time split by cause from a CPU profile
//   (the innermost frame of each sample that names a cause; profile clock aligned on a 40 ms marker spin at the start)
// Usage: OUT=/tmp/d184l node tools/e2e/d184-load.mjs   (VIEWSET=phone,desk CASES=switch,cold_desert,cold_jp ROUNDS=1)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer, {KnownDevices} from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, "../..");
const OUT = process.env.OUT || "/tmp/d184l"; fs.mkdirSync(OUT, {recursive: true});
const BUILDS = (process.env.BUILDS || `d182=/tmp/m182,d183=/tmp/m184,new=${REPO}`).split(",").map(s => s.split("=")).map(([k, d]) => [k, path.resolve(REPO, d)]);
const VIEWSET = (process.env.VIEWSET || "phone,desk").split(","), CASES = (process.env.CASES || "switch,cold_desert,cold_jp").split(","), ROUNDS = +(process.env.ROUNDS || 1);
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--disable-gpu-watchdog"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".wasm": "application/wasm"};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const serve = root => new Promise(r => { const s = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600"}); fs.createReadStream(f).pipe(res); });
  s.listen(0, "127.0.0.1", () => r({s, url: `http://127.0.0.1:${s.address().port}`})); });

const probe = () => { window.__lt = []; window.__ff = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({type: "longtask", buffered: true}); } catch {}
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(ts => { cb(ts); if (window.__ff.length < 400 && document.querySelector("canvas[data-engine]")) window.__ff.push([performance.now(), document.documentElement.dataset.yard || ""]); });
  window.__mark = () => { const t = performance.now(); while (performance.now() - t < 40); return t; }; };

/* innermost frame naming a cause wins */
const CAUSES = [
  ["getContext (WebGL context)", f => /^getContext$/.test(f.functionName)],
  ["shader compile/link", f => /^(getProgramParameter|getShaderParameter|linkProgram|compileShader|getProgramInfoLog|getShaderInfoLog)$/.test(f.functionName)],
  ["texture upload", f => /^(texImage2D|texSubImage2D|compressedTexImage2D|compressedTexSubImage2D|texStorage2D|generateMipmap|texImage3D)$/.test(f.functionName)],
  ["canvas resize (setPixelRatio/setSize)", f => /^(setPixelRatio|setSize|setDrawingBufferSize)$/.test(f.functionName)],
  ["page-turn snapshot/draw", f => /^(drawImage|toDataURL|toBlob|readPixels|createImageBitmap|snap|showFlat|initGL|turn)$/.test(f.functionName) || /ui\.\w+\.js/.test(f.url) && /^(snap|showFlat|initGL|turn)$/.test(f.functionName)],
  ["GPU draw/buffers", f => /^(drawElements|drawArrays|drawElementsInstanced|drawArraysInstanced|bufferData|bufferSubData|finish|flush|clear)$/.test(f.functionName)],
  ["model decode (meshopt/wasm)", f => /^wasm:/.test(f.url) || /meshopt/i.test(f.url)],
  ["JSON/GLB parse", f => /^(parse|JSON\.parse)$/.test(f.functionName) && !f.url],
  ["GC", f => f.functionName === "(garbage collector)"],
  ["script compile/eval", f => f.functionName === "(program)" || f.functionName === "" && f.lineNumber === 0 && f.columnNumber === 0 && /\.js/.test(f.url)],
  ["desert.js other", f => /desert\.\w+\.js/.test(f.url)],
  ["app.js other", f => /app\.\w+\.js/.test(f.url)],
  ["ui.js other", f => /ui\.\w+\.js/.test(f.url)],
];
const breakdown = (profile, offUs, wins) => {
  const byId = new Map(profile.nodes.map(n => [n.id, n])), parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const memo = new Map(), cause = id => { if (memo.has(id)) return memo.get(id); let k = id, c = "other";
    while (k) { const f = byId.get(k).callFrame; const hit = CAUSES.find(([, t]) => t(f)); if (hit) { c = hit[0]; break; } k = parent.get(k); } memo.set(id, c); return c; };
  const out = {}; let t = profile.startTime;
  for (let i = 0; i < profile.samples.length; i++) { t += profile.timeDeltas[i]; const n = byId.get(profile.samples[i]); if (n.callFrame.functionName === "(idle)") continue;
    const ms = (t - offUs) / 1000; if (!wins.some(([a, d]) => ms >= a && ms < a + d)) continue;
    const d = (profile.timeDeltas[i + 1] || 1000) / 1000, c = cause(profile.samples[i]); out[c] = (out[c] || 0) + d; }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round(v)]).sort((a, b) => b[1] - a[1]));
};
/* the marker spin: the first run of >= 25 ms of samples under __mark */
const markOffset = (profile, tMark) => { const byId = new Map(profile.nodes.map(n => [n.id, n])); let t = profile.startTime, s0 = null;
  for (let i = 0; i < profile.samples.length; i++) { t += profile.timeDeltas[i]; if (byId.get(profile.samples[i]).callFrame.functionName === "__mark") { if (s0 === null) s0 = t; } else if (s0 !== null) { if (t - s0 > 25e3) break; s0 = null; } }
  return s0 === null ? null : s0 - tMark * 1000; };

async function run(url, vn, kase) {
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 3600000, args: ARGS});
  try { const page = await browser.newPage(), cdp = await page.target().createCDPSession();
    if (vn === "phone") { await page.emulate(KnownDevices["iPhone 13"]); await cdp.send("Emulation.setCPUThrottlingRate", {rate: 4}); }
    else await page.setViewport({width: 1280, height: 720, deviceScaleFactor: 1});
    await page.evaluateOnNewDocument(probe);
    await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", {interval: 1000});
    const W = (f, a) => page.waitForFunction(f, {timeout: 900000, polling: 100}, a), now = () => page.evaluate(() => performance.now());
    let t0 = 0, tMark, r = {};
    if (kase === "switch") {
      await page.goto(`${url}/jp/?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000}); await W(() => window.__ready); await sleep(8000);
      await cdp.send("Profiler.start");
      t0 = tMark = await page.evaluate(() => { const t = window.__mark(); window.__ff.length = 0; document.querySelector('[data-y="desert"]').click(); return t; });
      await W(() => window.__ff.some(([, y]) => y === "desert")); r.firstFrameMs = Math.round((await page.evaluate(() => window.__ff.find(([, y]) => y === "desert")[0])) - t0);
    } else {
      await cdp.send("Profiler.start");
      await page.goto(`${url}/${kase === "cold_jp" ? "jp" : "desert"}/?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000});
      tMark = await page.evaluate(() => window.__mark());
      await W(() => window.__ff.length > 0); r.firstFrameMs = Math.round(await page.evaluate(() => window.__ff[0][0]));
    }
    if (kase === "cold_jp") { await W(() => window.__ready); r.readyMs = Math.round(await now()); await sleep(3000); r.doneMs = r.readyMs; }
    else { await W(() => window.__desQA && window.__desQA().ready); r.readyMs = Math.round(await now() - t0);
      await W(() => window.__desProg && window.__desProg().done); r.doneMs = Math.round(await now() - t0); }
    if (kase === "switch") r.switchDoneMs = await page.evaluate(t0 => window.__cySw && window.__cySw.t1 ? Math.round(window.__cySw.t1 - t0) : null, t0);
    const {profile} = await cdp.send("Profiler.stop");
    const L = await page.evaluate((a, b) => window.__lt.filter(([s]) => s >= a && s <= b), t0, t0 + r.doneMs);
    Object.assign(r, {longTasks: L.length, longTaskMs: Math.round(L.reduce((s, [, d]) => s + d, 0)), longestMs: Math.round(Math.max(0, ...L.map(([, d]) => d)))});
    const off = markOffset(profile, tMark); r.causes = off === null ? "unaligned" : breakdown(profile, off, L);
    return r;
  } finally { await browser.close(); }
}

const jf = path.join(OUT, "load.json"), res = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf)) : {};
const srv = Object.fromEntries(await Promise.all(BUILDS.map(async ([k, d]) => [k, await serve(d)])));
for (let round = 0; round < ROUNDS; round++) for (const vn of VIEWSET) for (const kase of CASES) for (const [b] of round % 2 ? [...BUILDS].reverse() : BUILDS) {
  const key = `${vn}_${kase}_${b}${round ? "_" + round : ""}`;
  if (res[key]) continue;
  try { res[key] = await run(srv[b].url, vn, kase); } catch (e) { res[key] = {error: String(e).slice(0, 200)}; }
  console.log(key, JSON.stringify(res[key])); fs.writeFileSync(jf, JSON.stringify(res, null, 1));
}
for (const {s} of Object.values(srv)) s.close();
