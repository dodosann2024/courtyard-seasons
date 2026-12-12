// How smoothly the desert comes in: a cold (new profile) and a warm (same profile again, service worker cached) load of
// /desert/ in Playwright WebKit as an iPhone 13 in portrait and in desktop Chromium (4x CPU throttle, SwiftShader), over a
// link throttled in the server (9 Mbit/s, 165 ms per response, gzip, HTTP/2). In the page every frame is timed
// (requestAnimationFrame), long tasks are listed where the browser reports them, and the loading milestones are kept:
//   ld: the loading screen up, ready: the app run, desReady: the desert's script run, sf: the desert's first frame drawn to the
//   screen (the first draw to the canvas once its script has run), parsed: every model file in, done: every model placed and
//   drawn once (__desProg; raw: the desert's own, before app.js waits for its first frame to be made ready too, whose
//   steps are in warm), fade: the loading screen starts to fade, gone: it is removed.
// Reported for the loading screen (until its fade starts) and the reveal (from the fade's start until AFTER ms after the
// screen is gone), each: long (tasks over 50 ms: count, longest, total; Chromium only), gap (the longest time between two page
// frames), jank (page frames over 50 ms apart), drawn (frames that drew to the canvas) and drawnGap (the longest time without
// one, from the window's start). late: how long after the fade's start the last model was placed and drawn (done), i.e. for
// how long models were still appearing in view (0: all in before the screen faded).
// Usage (playwright from /tmp/pw, see PW): ENGINES=webkit,chromium MODES=cold,warm OUT=/tmp/dl node tools/e2e/des-load.mjs
//   DIR=/other/checkout serves another build (main, for the before); VIDEO=1 records each visit (webm, at the viewport size);
//   PHONE=1: Chromium as an iPhone 13 in portrait; FOLD=1: the settings and sound panels start folded away, so a video shows
//   the whole scene; NOHOLD=1: the app's __cyNoHold (software GL draws every frame it can instead of resting after a slow one);
//   SWITCH=1: from the root page, the desert is clicked once that page is in, and the switch is timed (sw0: the click, swDone:
//   the switch over) with the same windows from the click
import http2 from "node:http2";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
import os from "node:os";
import zlib from "node:zlib";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.env.PW || "/tmp/pw", "x.js"));
const {webkit, chromium, devices} = require("playwright");
const ROOT = path.resolve(process.env.DIR || ".");
const OUT = process.env.OUT || "/tmp/dl", CAP = +(process.env.CAP || 180000), AFTER = +(process.env.AFTER || 4000);
const ENGINES = (process.env.ENGINES || "webkit,chromium").split(","), MODES = (process.env.MODES || "cold,warm").split(",");
const BPS = +(process.env.BPS || 9e6 * .9 / 8), LAT = +(process.env.LAT || 165), CPU = +(process.env.CPU || 4);
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wasm": "application/wasm"};
const GZ = new Set([".html", ".js", ".css", ".json", ".glb", ".wasm"]);
const SWITCH = !!process.env.SWITCH;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const TLS = (() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "dl-")), k = path.join(d, "k.pem"), c = path.join(d, "c.pem");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", k, "-out", c, "-days", "2", "-subj", "/CN=localhost"], {stdio: "ignore"});
  return {key: fs.readFileSync(k), cert: fs.readFileSync(c)}; })();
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

const probe = () => { const M = window.__dl = {f: [], long: [], err: [], d: []}, t = () => performance.now();
  addEventListener("error", e => M.err.push(Math.round(t()) + " " + (e.message || e.type)), true);
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) M.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({type: "longtask", buffered: true}); M.lt = 1; } catch {}
  const fr = () => { M.f.push(Math.round(t())); requestAnimationFrame(fr); }; requestAnimationFrame(fr);
  /* every frame that reaches the screen (a draw to the canvas; a frame the app's pacer holds back draws nothing there), and the
     desert's first one */
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) { const b = C.prototype.bindFramebuffer;
    C.prototype.bindFramebuffer = function (g, fb) { if (g !== this.READ_FRAMEBUFFER) this.__dl0 = !fb; return b.call(this, g, fb); };
    for (const k of ["drawArrays", "drawElements"]) { const o = C.prototype[k];
      C.prototype[k] = function (...a) { if (this.__dl0 !== false && this.canvas && this.canvas.dataset && this.canvas.dataset.engine) { const n = t();
          if (!M.sf && window.__desReady && window.__desA) M.sf = Math.round(n);
          if (!(n - M.d[M.d.length - 1] < 8)) M.d.push(Math.round(n)); }
        return o.apply(this, a); }; } }
  setInterval(() => { const l = document.getElementById("ld"), n = Math.round(t());
    if (!M.ld && l) M.ld = n;
    if (!M.fade && l && /gone/.test(l.className)) M.fade = n;
    if (M.ld && !M.gone && !l) M.gone = n;
    if (!M.ready && window.__ready) M.ready = n;
    if (!M.desReady && window.__desReady) M.desReady = n;
    const g = window.__desProg && window.__desProg();
    if (g && g.parsed && !M.parsed) M.parsed = n;
    if (g && g.done && !M.done) M.done = n;
    const g0 = window.__desProg0 && window.__desProg0();
    if (g0 && g0.done && !M.raw) M.raw = n;
    if (window.__cyWarmT) M.warm = window.__cyWarmT.map(([k, v]) => k + "@" + Math.round(v));
    if (M.sw0 && !M.swDone && window.__cySw && window.__cySw.y === "desert" && window.__cySw.t1) M.swDone = Math.round(window.__cySw.t1);
  }, 30); };

const stats = (M, a, b) => { const f = M.f.filter(x => x >= a && x <= b), g = []; for (let i = 1; i < f.length; i++) g.push(f[i] - f[i - 1]);
  const lt = M.long.filter(([s, d]) => s + d >= a && s <= b);
  const d = [a, ...M.d.filter(x => x > a && x <= b)], dg = []; for (let i = 1; i < d.length; i++) dg.push(d[i] - d[i - 1]);
  return {drawn: d.length - 1, drawnGap: d.length > 1 ? Math.max(...dg) : null, frames: f.length, gap: g.length ? Math.max(...g) : null,
    jank: g.filter(x => x > 50).length, ...(M.lt ? {long: lt.length, longMax: lt.length ? Math.max(...lt.map(x => x[1])) : 0, longMs: lt.reduce((s, x) => s + x[1], 0)} : {})}; };

/* closing a context rejects the navigation promise Playwright keeps for its first page; nothing waits on it */
process.on("unhandledRejection", e => { if (!/Target page, context or browser has been closed/.test(String(e))) throw e; });
fs.mkdirSync(OUT, {recursive: true});
const results = {};
for (const eng of ENGINES) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "dlp-")), wk = eng === "webkit";
  const ph = wk || !!process.env.PHONE, vp = ph ? devices["iPhone 13"].viewport : {width: 1280, height: 720};
  for (const mode of MODES) {
    const tag = `${eng}_${mode}`, vid = path.join(OUT, "vid-" + tag);
    const opt = {ignoreHTTPSErrors: true, ...(ph ? devices["iPhone 13"] : {viewport: vp, deviceScaleFactor: 1}), ...(process.env.VIDEO ? {recordVideo: {dir: vid, size: vp}} : {})};
    const ctx = wk ? await webkit.launchPersistentContext(prof, opt)
      : await chromium.launchPersistentContext(prof, {...opt, executablePath: CHROME, args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--ignore-gpu-blocklist"]});
    const page = ctx.pages()[0] || await ctx.newPage();
    if (!wk && CPU > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", {rate: CPU}); }
    await page.addInitScript(probe);
    if (process.env.FOLD) await page.addInitScript(() => { try { localStorage.setItem("cyCol", "1"); localStorage.setItem("cySoundPanel", "0"); } catch {} });
    if (process.env.NOHOLD) await page.addInitScript(() => { window.__cyNoHold = 1; });
    const t0 = Date.now();
    await page.goto(`${ORIGIN}/${SWITCH ? "" : "desert/"}`, {waitUntil: "commit", timeout: CAP});
    let M = {};
    for (;;) { await sleep(500);
      try { M = await page.evaluate(() => { const m = window.__dl; return m && {...m, f: m.f.slice(), long: m.long.slice(), d: m.d.slice()}; }) || {}; } catch {}
      if (SWITCH && M.gone && !M.sw0 && Date.now() - t0 > 8000 && await page.evaluate(() => window.__cyLoad && window.__cyLoad() === null).catch(() => false)) {
        await page.evaluate(() => { window.__dl.sw0 = Math.round(performance.now()); document.querySelector("[data-y=desert]").click(); }); continue; }
      const end = SWITCH ? M.swDone && M.done && Math.max(M.swDone, M.done) : M.gone && M.done && Math.max(M.gone, M.done);
      if (end && M.f.length && M.f[M.f.length - 1] > end + AFTER) break;
      if (Date.now() - t0 > CAP) break; }
    const cq = await page.evaluate(() => { try { const q = window.__cyq && window.__cyq(); return q && {ok: q.ok, log: q.log}; } catch (e) { return String(e); } }).catch(() => null);
    const v = page.video(); await ctx.close();
    if (v) { const p = await v.path(); fs.renameSync(p, path.join(OUT, tag + ".webm")); fs.rmSync(vid, {recursive: true, force: true}); }
    const a = SWITCH ? M.sw0 || 0 : M.ld || 0, rv = SWITCH ? M.swDone || 0 : M.fade || M.gone || 0;
    const r = {ld: M.ld, ready: M.ready, desReady: M.desReady, sf: M.sf, parsed: M.parsed, raw: M.raw, done: M.done, warm: M.warm, fade: M.fade, gone: M.gone,
      ...(SWITCH ? {sw0: M.sw0, swDone: M.swDone} : {}), late: M.done && rv ? Math.max(0, M.done - rv) : null,
      loader: stats(M, a, rv), reveal: stats(M, rv, Math.max(SWITCH ? M.swDone || 0 : M.gone || 0, M.done || 0) + AFTER), cyq: cq, err: M.err};
    results[tag] = r; fs.writeFileSync(path.join(OUT, tag + "_frames.json"), JSON.stringify({f: M.f, long: M.long, d: M.d}));
    console.log(tag, JSON.stringify(r));
  }
}
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 1));
server.close();
