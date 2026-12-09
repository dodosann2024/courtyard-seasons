// Cold-load profile of the desert and the savanna, files served gzipped the way
// GitHub Pages serves them (glb, js, wasm, html, css; not mp3 or images), so the byte counts are what a visitor downloads.
// Each sample is a new browser with an empty profile (a first visit: nothing cached, the page's own warm-up fetches fill the cache).
//   Profiles: desk (1280x720, 50 Mbit/s, 20 ms) and phone (iPhone 13, Chrome's "Fast 4G" 9 Mbit/s / 165 ms, 4x CPU throttle).
//   Milestones (ms from navigation start): firstFrame (ui.js lifts the loading card over the first drawn frame), ready (app up),
//   scene (desert: __desReady; savanna: __serReady), models (desert: __desProg().done, every model placed and drawn once;
//   savanna: every animal GLB attached), idle (__cyLoad() null and no request pending: fully interactive).
//   Main thread: long tasks, and the time spent inside WebGL program links/status reads and texture uploads.
// Usage: DIRS=main:/tmp/main,branch:. SCENES=desert,serengeti PROFILES=desk,phone ROUNDS=2 OUT=/tmp/load.json node tools/e2e/load-profile.mjs
import http2 from "node:http2";
import {execFileSync} from "node:child_process";
import os from "node:os";
import zlib from "node:zlib";
import fs from "node:fs";
import path from "node:path";
import puppeteer, {KnownDevices} from "puppeteer-core";

const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--disable-gpu-watchdog"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".bin": "application/octet-stream"};
const GZ = new Set([".html", ".js", ".css", ".json", ".glb", ".wasm", ".bin"]);
const CAP = +(process.env.CAP || 240000);
const NET = {desk: {offline: false, downloadThroughput: 50e6 / 8, uploadThroughput: 10e6 / 8, latency: 20},
  phone: {offline: false, downloadThroughput: 9e6 / 8 * .9, uploadThroughput: 1.5e6 / 8 * .9, latency: 60 * 2.75}};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const gzc = new Map();
let SENT = {n: 0, by: {}};
const sent = (u, n) => { SENT.n += n; const k = /\.glb$/.test(u) ? "glb" : /\.mp3$/.test(u) ? "audio" : /\.(js|wasm)$/.test(u) ? "js" : /\.(webp|jpg|png|ktx2)$/.test(u) ? "img" : "other"; SENT.by[k] = (SENT.by[k] || 0) + n; };
/* HTTP/2 over TLS, as GitHub Pages serves: every request multiplexed on one connection (a plain HTTP/1.1 server would queue
   the scripts behind six model downloads, which Pages never does). A throwaway self-signed certificate. */
const TLS = (() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "lp-")), k = path.join(d, "k.pem"), c = path.join(d, "c.pem");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", k, "-out", c, "-days", "2", "-subj", "/CN=127.0.0.1"], {stdio: "ignore"});
  /* trusted by its key (not by ignoring errors: Chrome keeps nothing in its HTTP cache from a site with a certificate error) */
  const spki = execFileSync("sh", ["-c", `openssl x509 -in ${c} -pubkey -noout | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | base64`]).toString().trim();
  return {key: fs.readFileSync(k), cert: fs.readFileSync(c), spki}; })();
const serve = root => new Promise(r => { const s = http2.createSecureServer({...TLS, allowHTTP1: true}, (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "https://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const ext = path.extname(f), h = {"content-type": TYPES[ext] || "application/octet-stream", "cache-control": "max-age=600"};
  if (GZ.has(ext) && /gzip/.test(req.headers["accept-encoding"] || "")) {
    const k = f + ":" + fs.statSync(f).mtimeMs; let b = gzc.get(k); if (!b) gzc.set(k, b = zlib.gzipSync(fs.readFileSync(f), {level: 6}));
    res.writeHead(200, {...h, "content-encoding": "gzip", "content-length": b.length}); res.end(b); sent(p, b.length); return; }
  res.writeHead(200, {...h, "content-length": fs.statSync(f).size}); sent(p, fs.statSync(f).size); fs.createReadStream(f).pipe(res); });
  s.listen(0, "127.0.0.1", () => r(`https://127.0.0.1:${s.address().port}`)); });

/* in the page: milestones, long tasks, and time inside WebGL program and texture calls */
const probe = () => {
  const M = window.__lp = {lt: 0, ltN: 0, ltMax: 0, prog: 0, progN: 0, tex: 0, texN: 0, ctex: 0, ctexN: 0};
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) { M.lt += e.duration; M.ltN++; M.ltMax = Math.max(M.ltMax, e.duration) } }).observe({type: "longtask", buffered: true}) } catch {}
  const wrap = (P, n, k) => { const f = P[n]; if (!f) return; P[n] = function () { const t = performance.now(); try { return f.apply(this, arguments) } finally { M[k] += performance.now() - t; M[k + "N"]++ } } };
  for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
    for (const n of ["linkProgram", "compileShader", "getProgramParameter", "getShaderParameter", "getProgramInfoLog", "getShaderInfoLog"]) wrap(P, n, "prog");
    for (const n of ["texImage2D", "texSubImage2D", "texImage3D", "texSubImage3D", "texStorage2D", "generateMipmap"]) wrap(P, n, "tex");
    for (const n of ["compressedTexImage2D", "compressedTexSubImage2D"]) wrap(P, n, "ctex"); }
  const iv = setInterval(() => { const n = performance.now();
    if (!M.ff && window.__firstFrame) M.ff = window.__firstFrame;
    if (!M.ready && window.__ready) M.ready = n;
    if (!M.scene && (window.__desReady && document.documentElement.dataset.yard === "desert" || window.__serReady)) M.scene = n;
    if (!M.models) { try { if (window.__desProg && window.__desProg().done) M.models = n } catch {} }
    if (!M.idle && M.ready && window.__cyLoad && window.__cyLoad() === null && (M.scene || 0)) M.idle = n;
  }, 50); };

async function sample(url, scene, prof) {
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 900000, args: [...ARGS, "--ignore-certificate-errors-spki-list=" + TLS.spki]});
  try {
    const page = await browser.newPage(), cdp = await page.target().createCDPSession();
    if (prof === "phone") { await page.emulate(KnownDevices["iPhone 13"]); await cdp.send("Emulation.setCPUThrottlingRate", {rate: 4}); }
    else await page.setViewport({width: 1280, height: 720, deviceScaleFactor: 1});
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", NET[prof]);
    const reqs = new Map(), res = []; let pend = 0, lastNet = 0, ts0 = 0;
    cdp.on("Network.requestWillBeSent", e => { if (!ts0) ts0 = e.timestamp; reqs.set(e.requestId, {url: e.request.url, t: e.timestamp}); pend++; });
    cdp.on("Network.loadingFinished", e => { const q = reqs.get(e.requestId); pend--; lastNet = Date.now(); if (q) res.push({url: q.url, bytes: e.encodedDataLength, s: e.timestamp - q.t, end: e.timestamp - ts0}); });
    cdp.on("Network.loadingFailed", e => { pend--; lastNet = Date.now(); });
    await page.evaluateOnNewDocument(probe);
    SENT = {n: 0, by: {}};
    const t0 = Date.now();
    await page.goto(`${url}/${scene}/`, {waitUntil: "domcontentloaded", timeout: CAP});
    let M = null;
    for (;;) { await sleep(500); try { M = await page.evaluate(() => ({...window.__lp, serModels: (() => { try { const q = window.__serQA && window.__serQA(); return q ? Object.keys(q.md.ready).length : null } catch { return null } })()})) } catch {}
      const net = Date.now() - lastNet > 5000;
      if (M && M.idle && net && (scene !== "desert" || M.models)) break;
      if (Date.now() - t0 > CAP) { M = {...(M || {}), stuck: true}; break; } }
    const pm = Object.fromEntries((await cdp.send("Performance.enable").then(() => cdp.send("Performance.getMetrics"))).metrics.map(m => [m.name, m.value]));
    const lastGlb = Math.max(0, ...res.filter(r => /\.glb$/.test(r.url)).map(r => r.end)) * 1000, serGlb = Math.max(0, ...res.filter(r => /models\/ser_.*\.glb$/.test(r.url)).map(r => r.end)) * 1000;
    const tot = res.reduce((a, r) => a + r.bytes, 0);
    const by = {}; for (const r of res) { const k = /\.glb$/.test(r.url) ? "glb" : /\.(mp3)$/.test(r.url) ? "audio" : /\.(js|wasm)$/.test(r.url) ? "js" : /\.(webp|jpg|png|ktx2)$/.test(r.url) ? "img" : "other"; by[k] = (by[k] || 0) + r.bytes; }
    const top = res.slice().sort((a, b) => b.bytes - a.bytes).slice(0, 12).map(r => [r.url.replace(/^https?:\/\/[^/]+\//, ""), r.bytes]);
    const r1 = v => v ? Math.round(v) : null;
    const crit = {}; for (const r of res) { const m = /(app|ui|desert|serengeti)\.\w+\.js$|vendor\/(three\.module\.min|des-gltf|GLTFLoader|meshopt_decoder\.module|basis_transcoder)\.(js|wasm)$/.exec(r.url); if (m) { const k = m[1] || m[2] + (m[3] === "wasm" ? ".wasm" : ""); (crit[k] = crit[k] || []).push([r1((r.end - r.s) * 1000), r1(r.end * 1000)]); } }
    return {ff: r1(M.ff), ready: r1(M.ready), scene: r1(M.scene), models: r1(M.models), idle: r1(Math.max(M.idle || 0, M.models || 0)), stuck: !!M.stuck, glbEnd: r1(lastGlb), serGlbEnd: r1(serGlb), loaded: r1(scene === "desert" ? M.models : Math.max(M.scene || 0, serGlb)),
      bytes: SENT.n, by: SENT.by, crit, nreq: res.length, top, lt: r1(M.lt), ltN: M.ltN, ltMax: r1(M.ltMax), prog: r1(M.prog), progN: M.progN, tex: r1(M.tex), texN: M.texN, ctex: r1(M.ctex), ctexN: M.ctexN,
      script: r1(pm.ScriptDuration * 1000), task: r1(pm.TaskDuration * 1000), heapMB: +(pm.JSHeapUsedSize / 1048576).toFixed(0)};
  } catch (e) { return {stuck: true, err: String(e).slice(0, 200)}; }
  finally { await browser.close().catch(() => {}); }
}

const DIRS = Object.fromEntries((process.env.DIRS || "branch:.").split(",").map(s => { const [k, d] = s.split(":"); return [k, path.resolve(d)]; }));
const URLS = {}; for (const k in DIRS) URLS[k] = await serve(DIRS[k]);
const SC = (process.env.SCENES || "desert,serengeti").split(","), PR = (process.env.PROFILES || "desk,phone").split(","), R = +(process.env.ROUNDS || 1);
const OUT = process.env.OUT || "/tmp/load.json";
const all = fs.existsSync(OUT) && process.env.APPEND ? JSON.parse(fs.readFileSync(OUT)) : {};
for (let i = 0; i < R; i++) for (const sc of SC) for (const pr of PR) for (const who of (i % 2 ? Object.keys(DIRS).reverse() : Object.keys(DIRS))) {
  const s = await sample(URLS[who], sc, pr); const k = `${sc}_${pr}_${who}`; (all[k] = all[k] || []).push(s);
  const {top, ...brief} = s; console.log(i, k, JSON.stringify(brief)); fs.writeFileSync(OUT, JSON.stringify(all, null, 1)); }
process.exit(0);
