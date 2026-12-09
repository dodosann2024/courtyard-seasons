// What an iPhone shows while a scene loads: Playwright WebKit as an iPhone 13 in portrait, over a link throttled in the server
// (WebKit has no network emulation): Fast 4G, 9 Mbit/s shared by every response and 165 ms before each, gzip like GitHub Pages,
// HTTP/2 over TLS. Each visit records a video and a still every STEP ms, and logs page errors and the loading milestones.
//   cold: a new browser profile, nothing cached. warm: the same profile visited again once the service worker has cached the
//   app (a second load, after the first one finished and the page sat idle).
// Usage (playwright from /tmp/pw, see the PW variable):
//   PAGES=serengeti,desert,def MODES=cold,warm OUT=/tmp/wk node tools/e2e/webkit-load.mjs
//   TZID=Asia/Shanghai: the phone's time zone (the loading screen and the scene follow the local hour)
//   SWITCH=serengeti: once the page is in, its yard button is tapped and the switch is recorded the same way
import http2 from "node:http2";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
import os from "node:os";
import zlib from "node:zlib";
import fs from "node:fs";
import path from "node:path";
import {PNG} from "./png.mjs";

const require = createRequire(path.join(process.env.PW || "/tmp/pw", "x.js"));
const {webkit, devices} = require("playwright");
const ROOT = path.resolve(process.env.DIR || ".");
const OUT = process.env.OUT || "/tmp/wk", STEP = +(process.env.STEP || 250), CAP = +(process.env.CAP || 90000);
const PAGES = (process.env.PAGES || "serengeti,desert,def").split(","), MODES = (process.env.MODES || "cold,warm").split(",");
const BPS = +(process.env.BPS || 9e6 * .9 / 8), LAT = +(process.env.LAT || 165);
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wasm": "application/wasm"};
const GZ = new Set([".html", ".js", ".css", ".json", ".glb", ".wasm"]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const TLS = (() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "wk-")), k = path.join(d, "k.pem"), c = path.join(d, "c.pem");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", k, "-out", c, "-days", "2", "-subj", "/CN=localhost"], {stdio: "ignore"});
  return {key: fs.readFileSync(k), cert: fs.readFileSync(c)}; })();
/* one shared link: chunks leave in turn at BPS */
let linkFree = 0;
const pace = async n => { const now = Date.now(), at = Math.max(now, linkFree); linkFree = at + n / BPS * 1000; if (linkFree - now > 5) await sleep(linkFree - now); };
const gzc = new Map();
const server = await new Promise(r => { const s = http2.createSecureServer({...TLS, allowHTTP1: true}, async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "https://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p); await sleep(LAT);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const ext = path.extname(f); let b = fs.readFileSync(f); const h = {"content-type": TYPES[ext] || "application/octet-stream", "cache-control": "max-age=600"};
  if (GZ.has(ext) && /gzip/.test(req.headers["accept-encoding"] || "")) { const k = f + ":" + fs.statSync(f).mtimeMs; b = gzc.get(k) || zlib.gzipSync(b, {level: 6}); gzc.set(k, b); h["content-encoding"] = "gzip"; }
  h["content-length"] = b.length; res.writeHead(200, h);
  for (let i = 0; i < b.length; i += 16384) { const c = b.subarray(i, i + 16384); await pace(c.length); if (res.destroyed) return; res.write(c); }
  res.end(); });
  s.listen(0, "127.0.0.1", () => r(s)); });
const ORIGIN = `https://localhost:${server.address().port}`;

/* in the page: when the loading card is shown, fading and gone, when the app is ready, the scene built, and the first frame */
const probe = () => { const M = window.__wk = {err: []}, t = () => Math.round(performance.now());
  addEventListener("error", e => M.err.push(t() + " " + (e.message || e.type) + (e.filename ? " @" + e.filename.split("/").pop() + ":" + e.lineno : "")), true);
  addEventListener("unhandledrejection", e => M.err.push(t() + " rejection " + String(e.reason && (e.reason.stack || e.reason)).slice(0, 300)));
  const iv = setInterval(() => { const l = document.getElementById("ld");
    if (!M.ld && l) M.ld = t();
    if (!M.ldFade && l && /gone|out/.test(l.className)) M.ldFade = t();
    if (M.ld && !M.ldGone && !l) M.ldGone = t();
    if (!M.ready && window.__ready) M.ready = t();
    if (!M.ff && window.__firstFrame) M.ff = Math.round(window.__firstFrame);
    if (!M.scene && (window.__serReady || window.__desReady && document.documentElement.dataset.yard === "desert")) M.scene = t();
    if (!M.idle && M.ready && window.__cyLoad && window.__cyLoad() === null) M.idle = t();
    M.load = window.__cyLoad ? window.__cyLoad() : "noui"; M.fb = !!document.getElementById("cyfb");
  }, 50); };

/* the share of the open sky band (under the title, over the settings panel) that is exactly the old page background #cfd6dc:
   the body showing through with neither the loading card nor a drawn scene over it (a drawn sky, even a grey one, is a gradient) */
const grey = buf => { const {width: w, height: h, data: d} = PNG.decode(buf); let n = 0, g = 0;
  for (let y = Math.round(h * .15); y < Math.round(h * .34); y += 2) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4; n++;
    if (Math.abs(d[i] - 0xcf) <= 2 && Math.abs(d[i + 1] - 0xd6) <= 2 && Math.abs(d[i + 2] - 0xdc) <= 2) g++; }
  return +(g / n).toFixed(2); };
fs.mkdirSync(OUT, {recursive: true});
const results = {};
for (const pg of PAGES) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "wkp-"));
  for (const mode of MODES) {
    const tag = `${pg}_${mode}`, dir = path.join(OUT, tag), vid = path.join(OUT, "vid-" + tag); fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir, {recursive: true});
    const ctx = await webkit.launchPersistentContext(prof, {...devices["iPhone 13"], ignoreHTTPSErrors: true, ...(process.env.TZID ? {timezoneId: process.env.TZID} : {}), recordVideo: {dir: vid, size: devices["iPhone 13"].viewport}});
    const page = ctx.pages()[0] || await ctx.newPage(); const logs = [];
    page.on("console", m => { if (m.type() === "error" || m.type() === "warning") logs.push(m.type() + ": " + m.text().slice(0, 300)); });
    page.on("pageerror", e => logs.push("pageerror: " + String(e).slice(0, 300)));
    await page.addInitScript(probe);
    const url = `${ORIGIN}/${pg === "def" ? "" : pg + "/"}`, t0 = Date.now(); const shots = [];
    await page.goto(url, {waitUntil: "commit", timeout: CAP});
    let M = {};
    for (let i = 0; Date.now() - t0 < CAP; i++) {
      const at = Date.now() - t0, f = path.join(dir, String(at).padStart(6, "0") + ".png");
      try { const buf = await page.screenshot({path: f, timeout: 5000}); shots.push([at, grey(buf)]); } catch {}
      try { M = {...M, ...(await page.evaluate(() => window.__wk && {...window.__wk, sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller)}))}; } catch {}
      if (M.idle && (M.ldGone || M.fb) && Date.now() - t0 > Math.max(M.idle, M.ldGone || 0) + +(process.env.AFTER || 15000)) {
        if (!process.env.SWITCH || M.swDone && Date.now() - t0 > M.swDone + +(process.env.AFTER || 15000)) break;
        if (!M.sw0) { M.sw0 = Date.now() - t0; await page.evaluate(y => document.querySelector(`[data-y=${y}]`).click(), process.env.SWITCH); }
        else if (!M.swDone && await page.evaluate(() => window.__cyLoad() === null && !document.getElementById("turn").classList.contains("on")).catch(() => false)) {
          M.swDone = Date.now() - t0; } }
      await sleep(Math.max(0, (i + 1) * STEP - (Date.now() - t0)));
    }
    if (mode === "cold") await sleep(+(process.env.SETTLE || 15000));
    const v = page.video(); await ctx.close(); const vp = v && await v.path(); if (vp) fs.renameSync(vp, path.join(OUT, tag + ".webm")); fs.rmSync(vid, {recursive: true, force: true});
    const gr = shots.filter(s => s[1] > .9).map(s => s[0]);
    results[tag] = {...M, logs, shots: shots.length, greyShots: gr.length, greyFrom: gr[0], greyTo: gr[gr.length - 1], lastGrey: shots.length ? shots[shots.length - 1][1] : null};
    console.log(tag, JSON.stringify(results[tag]));
  }
}
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 1));
server.close();
