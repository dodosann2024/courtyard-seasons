// How smoothly the savanna comes in: a cold (new profile) and a warm (same profile again, service worker cached) load of
// /serengeti/ in Playwright WebKit as an iPhone 13 in portrait and in desktop Chromium (4x CPU throttle), over a link throttled
// in the server (9 Mbit/s, 165 ms per response, gzip, HTTP/2). In the page every frame is timed (requestAnimationFrame) and,
// where the browser reports them, long tasks; with the loading milestones. Reported for the loading screen (shown until
// its fade starts) and the reveal (from the fade's start until 3 s after the screen is gone):
//   long: tasks over 50 ms (count, longest, total; Chromium only), gap: the longest time between two frames, jank: frames
//   over 50 ms apart, ff: the fade's start, serReady: the savanna built, sf: its first frame drawn to the screen (the first draw
//   call to the canvas once it is built), sfe: the end of the task that drew it; drawn: frames that reached the screen (drew to
//   the canvas) and drawnGap the longest time without one (from the window's start).
// Usage (playwright from /tmp/pw, see PW): ENGINES=webkit,chromium MODES=cold,warm OUT=/tmp/sl node tools/e2e/ser-load.mjs
//   DIR=/other/checkout serves another build (main, for the before); VIDEO=1 records each visit (webm, at the viewport size);
//   SWITCH=1: on the root page, the savanna is clicked once the page is in and the switch is timed the same way
//   BACK=1 (with SWITCH=1): once the savanna is in, to the default yard and, once that is in, back: the switch back is timed
//   (back: from its click until 3 s after it is done; BACK_OUT, BACK_STAY: the yard left to and the seconds spent there)
//   REL_MS=n: the savanna gives its GPU buffers back n ms after it is left (a phone's minute by default, never on a desktop)
//   KIND=1: the long frames also list what was uploaded (MB per call and size) and the programs linked
//   FOLD=1: the settings and sound panels start folded away (as left by a visitor who folded them), so a video shows the whole scene
//   NOHOLD=1: sets the app's __cyNoHold, so software GL draws every frame it can instead of resting after a slow one (and the
//   savanna comes out of its haze there as on a GPU): the reveal can be watched, at the software renderer's frame rate
//   PHONE=1: Chromium as an iPhone 13 in portrait too (the phone's path through the app at a GPU speed WebKit's software GL lacks)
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
const OUT = process.env.OUT || "/tmp/sl", CAP = +(process.env.CAP || 120000), AFTER = +(process.env.AFTER || 3000);
const ENGINES = (process.env.ENGINES || "webkit,chromium").split(","), MODES = (process.env.MODES || "cold,warm").split(",");
const BPS = +(process.env.BPS || 9e6 * .9 / 8), LAT = +(process.env.LAT || 165), CPU = +(process.env.CPU || 4);
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wasm": "application/wasm"};
const GZ = new Set([".html", ".js", ".css", ".json", ".glb", ".wasm"]);
const BACK = !!process.env.BACK, BACK_OUT = process.env.BACK_OUT || "def", BACK_STAY = +(process.env.BACK_STAY || 4);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const TLS = (() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "sl-")), k = path.join(d, "k.pem"), c = path.join(d, "c.pem");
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

const probe = process_KIND => { const M = window.__sl = {f: [], long: [], err: []}, t = () => performance.now();
  addEventListener("error", e => M.err.push(Math.round(t()) + " " + (e.message || e.type)), true);
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) M.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({type: "longtask", buffered: true}); M.lt = 1; } catch {}
  /* the main thread's work in each frame (w: [frame time, ms in its animation-frame callbacks, bytes uploaded to the GPU, programs
     linked, buffers and textures created]): what a GPU fast enough to keep up still pays for a frame, as software GL's
     own frame time hides it */
  M.w = []; let cw = null; const ra = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => ra(ts => { if (!cw || cw[0] !== Math.round(ts)) { cw = [Math.round(ts), 0, 0, 0, 0]; M.w.push(cw); }
    const s = t(); try { return cb(ts); } finally { cw[1] += t() - s; } });
  const bump = (i, n, k) => { if (!cw) return; cw[i] += n; if (k && process_KIND) { const o = cw[5] || (cw[5] = {}); o[k] = (o[k] || 0) + n; } };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) { const P = C.prototype;
    for (const k of ["bufferData", "bufferSubData"]) { const o = P[k]; P[k] = function (...a) { const d = a[1]; bump(2, typeof d === "number" ? d : d && d.byteLength || 0, k); return o.apply(this, a); }; }
    for (const k of ["texImage2D", "texSubImage2D", "texImage3D", "texSubImage3D", "compressedTexImage2D", "compressedTexSubImage2D"]) { const o = P[k]; if (!o) continue;
      P[k] = function (...a) { const d = a.find(x => x && (x.byteLength || x.width)); bump(2, d ? d.byteLength || d.width * d.height * 4 : 0, k + (d && d.width ? ":" + d.width + "x" + d.height : "")); return o.apply(this, a); }; }
    for (const k of ["texStorage2D", "renderbufferStorageMultisample", "renderbufferStorage"]) { const o = P[k]; if (!o) continue;
      P[k] = function (...a) { const n = a.length; bump(2, a[n - 1] * a[n - 2] * 4, k + ":" + a[n - 2] + "x" + a[n - 1]); return o.apply(this, a); }; }
    { const o = P.linkProgram; P.linkProgram = function (...a) { bump(3, 1);
        if (process_KIND) (window.__slLk || (window.__slLk = [])).push(Math.round(t()));
        if (process_KIND && cw) { const sh = this.getAttachedShaders(a[0]) || [];(cw[6] || (cw[6] = [])).push(sh.map(x => { const src = this.getShaderSource(x) || "";
          return (src.match(/#define SHADER_(NAME|TYPE) .*/g) || []).join(" ") + " " + src.length + " " + (src.match(/uniform [^;]*;/g) || []).slice(-3).join(""); }).join(" | ") + " @@ " + (Error.stackTraceLimit = 80, new Error().stack || "").split("\n").filter((x, i, A) => i > 1 && x !== A[i - 1]).slice(0, 30).map(x => x.trim().replace(/https?:\/\/[^/]+\//, "")).join(" < ")); }
        return o.apply(this, a); }; }
    if (process_KIND) { const o = P.deleteProgram; window.__slDel = []; P.deleteProgram = function (...a) { window.__slDel.push([Math.round(t()), (new Error().stack || "").split("\n").slice(2, 9).map(x => x.trim().replace(/https?:\/\/[^/]+\//, "")).join(" < ")]); return o.apply(this, a); }; }
    for (const k of ["createBuffer", "createTexture"]) { const o = P[k]; P[k] = function (...a) { bump(4, 1); return o.apply(this, a); }; } }
  const fr = () => { M.f.push(Math.round(t())); requestAnimationFrame(fr); }; requestAnimationFrame(fr);
  /* the savanna's first frame: the first draw to the screen once its build is done (sf), and when the task drawing it ends (sfe) */
  /* and every frame that reaches the screen (d: a draw to the canvas; a frame the app's pacer holds back draws nothing there) */
  M.d = [];
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) { const b = C.prototype.bindFramebuffer;
    C.prototype.bindFramebuffer = function (g, fb) { if (g !== this.READ_FRAMEBUFFER) this.__sl0 = !fb; return b.call(this, g, fb); };
    for (const k of ["drawArrays", "drawElements"]) { const o = C.prototype[k];
      C.prototype[k] = function (...a) { if (this.__sl0 !== false) { const n = t();
          if (!M.sf && window.__serReady) { M.sf = Math.round(n); setTimeout(() => { M.sfe = Math.round(t()); }); }
          if (!(n - M.d[M.d.length - 1] < 8)) M.d.push(Math.round(n)); }
        return o.apply(this, a); }; } }
  setInterval(() => { const l = document.getElementById("ld"), n = Math.round(t());
    if (!M.ld && l) M.ld = n;
    if (!M.fade && l && /gone/.test(l.className)) M.fade = n;
    if (M.ld && !M.gone && !l) M.gone = n;
    if (!M.ready && window.__ready) M.ready = n;
    if (!M.serReady && window.__serReady) M.serReady = n;
    if (!M.ff && window.__firstFrame) M.ff = Math.round(window.__firstFrame);
    if (M.sw0 && !M.swDone && window.__cySw && window.__cySw.y === "serengeti" && window.__cySw.t1) M.swDone = Math.round(window.__cySw.t1);
    if (M.bo0 && !M.boDone && window.__cySw && window.__cySw.y !== "serengeti" && window.__cySw.t1) M.boDone = Math.round(window.__cySw.t1);
    if (M.bk0 && !M.bkDone && window.__cySw && window.__cySw.y === "serengeti" && window.__cySw.t1 > M.bk0) M.bkDone = Math.round(window.__cySw.t1);
  }, 30); };

const stats = (M, a, b) => { const f = M.f.filter(x => x >= a && x <= b), g = []; for (let i = 1; i < f.length; i++) g.push(f[i] - f[i - 1]);
  const lt = M.long.filter(([s, d]) => s + d >= a && s <= b);
  const d = [a, ...M.d.filter(x => x > a && x <= b)], dg = []; for (let i = 1; i < d.length; i++) dg.push(d[i] - d[i - 1]);
  return {drawn: d.length - 1, drawnGap: d.length > 1 ? Math.max(...dg) : null, frames: f.length, gap: g.length ? Math.max(...g) : null, jank: g.filter(x => x > 50).length, jankMs: g.filter(x => x > 50).reduce((s, x) => s + x, 0),
    ...(M.lt ? {long: lt.length, longMax: lt.length ? Math.max(...lt.map(x => x[1])) : 0, longMs: lt.reduce((s, x) => s + x[1], 0)} : {})}; };

/* the long frames of the switch back, each as [ms after the click, length] */
const backGaps = M => { const f = M.f.filter(x => x >= M.bk0 && x <= (M.bkDone || 0) + AFTER), o = [];
  for (let i = 1; i < f.length; i++) if (f[i] - f[i - 1] > 50) o.push([f[i - 1] - M.bk0, f[i] - f[i - 1]]); return o; };
/* the switch back's main-thread frames: those over 50 ms ([ms after the click, ms, MB uploaded, programs linked, buffers and
   textures made]), and the totals */
const backWork = M => { const w = (M.w || []).filter(x => x[0] >= M.bk0 && x[0] <= (M.bkDone || 0) + AFTER), r = x => Math.round(x * 10) / 10;
  return {long: w.filter(x => x[1] > 50).map(x => [x[0] - M.bk0, Math.round(x[1]), r(x[2] / 1e6), x[3], x[4], ...(x[6] ? [x[6]] : []), ...(x[5] ? [Object.fromEntries(Object.entries(x[5]).filter(e => e[1] > 1e6).map(e => [e[0], r(e[1] / 1e6)]))] : [])]), max: Math.round(Math.max(0, ...w.map(x => x[1]))),
    over50: w.filter(x => x[1] > 50).length, js: Math.round(w.reduce((s, x) => s + x[1], 0)), MB: r(w.reduce((s, x) => s + x[2], 0) / 1e6),
    links: w.reduce((s, x) => s + x[3], 0), made: w.reduce((s, x) => s + x[4], 0), top: w.slice().sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => [x[0] - M.bk0, Math.round(x[1])])}; };
/* closing a context rejects the navigation promise Playwright keeps for its first page; nothing waits on it */
process.on("unhandledRejection", e => { if (!/Target page, context or browser has been closed/.test(String(e))) throw e; });
fs.mkdirSync(OUT, {recursive: true});
const results = {};
for (const eng of ENGINES) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "slp-")), wk = eng === "webkit";
  const ph = wk || !!process.env.PHONE, vp = ph ? devices["iPhone 13"].viewport : {width: 1280, height: 720};
  for (const mode of MODES) {
    const tag = `${eng}_${mode}`, vid = path.join(OUT, "vid-" + tag);
    const opt = {ignoreHTTPSErrors: true, ...(ph ? devices["iPhone 13"] : {viewport: vp, deviceScaleFactor: 1}), ...(process.env.VIDEO ? {recordVideo: {dir: vid, size: vp}} : {})};
    const ctx = wk ? await webkit.launchPersistentContext(prof, opt)
      : await chromium.launchPersistentContext(prof, {...opt, executablePath: CHROME, args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--ignore-gpu-blocklist"]});
    const page = ctx.pages()[0] || await ctx.newPage();
    let cdp = null;
    if (!wk) { cdp = await ctx.newCDPSession(page); if (CPU > 1) await cdp.send("Emulation.setCPUThrottlingRate", {rate: CPU});
      if (process.env.PROFILE) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", {interval: 2000}); await cdp.send("Profiler.start"); } }
    await page.addInitScript(probe, !!process.env.KIND);
    if (process.env.FOLD) await page.addInitScript(() => { try { localStorage.setItem("cyCol", "1"); localStorage.setItem("cySoundPanel", "0"); } catch {} });
    if (process.env.REL_MS) await page.addInitScript(ms => { window.__serRelMs = +ms; }, process.env.REL_MS);
    if (process.env.NOHOLD) await page.addInitScript(() => { window.__cyNoHold = 1; });
    const t0 = Date.now(), url = `${ORIGIN}/${process.env.SWITCH ? "" : "serengeti/"}`;
    await page.goto(url, {waitUntil: "commit", timeout: CAP});
    let M = {};
    for (;;) { await sleep(500);
      try { M = await page.evaluate(() => { const m = window.__sl; return m && {...m, f: m.f.slice(), long: m.long.slice(), w: m.w.slice()}; }) || {}; } catch {}
      if (process.env.SWITCH && M.gone && !M.sw0 && Date.now() - t0 > 8000 && await page.evaluate(() => window.__cyLoad && window.__cyLoad() === null).catch(() => false)) {
        await page.evaluate(() => { window.__sl.sw0 = Math.round(performance.now()); document.querySelector("[data-y=serengeti]").click(); }); continue; }
      if (BACK && M.swDone && !M.bo0 && M.f.length && M.f[M.f.length - 1] > M.swDone + 6000) {
        await page.evaluate(y => { window.__sl.bo0 = Math.round(performance.now()); document.querySelector(`[data-y=${y}]`).click(); }, BACK_OUT); continue; }
      if (BACK && M.boDone && !M.bk0 && M.f.length && M.f[M.f.length - 1] > M.boDone + BACK_STAY * 1000) {
        await page.evaluate(() => { window.__sl.bk0 = Math.round(performance.now()); document.querySelector("[data-y=serengeti]").click(); }); continue; }
      const end = BACK ? M.bkDone : process.env.SWITCH ? M.swDone : M.gone;
      if (end && (M.sfe || process.env.SWITCH) && M.f.length && M.f[M.f.length - 1] > Math.max(end, M.sfe || 0) + AFTER) break;
      if (Date.now() - t0 > CAP) break; }
    if (cdp && process.env.PROFILE) { const {profile} = await cdp.send("Profiler.stop"); fs.writeFileSync(path.join(OUT, tag + ".cpuprofile"), JSON.stringify(profile)); }
    if (process.env.EVAL) console.log("EVAL", JSON.stringify(await page.evaluate(process.env.EVAL).catch(e => String(e))));
    if (process.env.KIND) try { console.log("DEL", JSON.stringify(await page.evaluate(() => [window.__slDel, window.__slLk, window.__sl.sw0, window.__sl.swDone, window.__sl.bo0, window.__sl.bk0]))); } catch {}
    const v = page.video(); await ctx.close();
    if (v) { const p = await v.path(); fs.renameSync(p, path.join(OUT, tag + ".webm")); fs.rmSync(vid, {recursive: true, force: true}); }
    const r = BACK ? {bk0: M.bk0, bkDone: M.bkDone, back: stats(M, M.bk0 || 0, (M.bkDone || 0) + AFTER), backGaps: backGaps(M), work: backWork(M)}
      : process.env.SWITCH
      ? {sw0: M.sw0, swDone: M.swDone, serReady: M.serReady, switch: stats(M, M.sw0 || 0, (M.swDone || 0) + AFTER)}
      : {ld: M.ld, ready: M.ready, serReady: M.serReady, sf: M.sf, sfe: M.sfe, ff: M.ff, fade: M.fade, gone: M.gone, loader: stats(M, M.ld || 0, M.fade || M.gone || 0), reveal: stats(M, M.fade || 0, (M.gone || 0) + AFTER)};
    r.err = M.err; results[tag] = r; fs.writeFileSync(path.join(OUT, tag + "_frames.json"), JSON.stringify({f: M.f, long: M.long}));
    console.log(tag, JSON.stringify(r));
  }
}
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 1));
server.close();
