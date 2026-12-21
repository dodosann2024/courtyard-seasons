// Fixed-camera screenshots of every scene in every season, for a before/after comparison on the same renderer (shots-ssim.py).
// Each scene opens at its default view in clear daylight; the season is set and its blends run to the end (__warp), then the
// world's clock is held at one time (the served app bundle's per-frame update reads window.__cyShot: patched here, on the
// fly, identically for any build, so the water, clouds, wind and foliage stand at the same phase in both), and the canvas
// alone is taken (the scene's canvas: the page's panels and the page turn's canvas hidden).
//   node tools/perf/shots.mjs --root <site> --out <dir> [--browser webkit|chromium] [--scenes def,jp] [--seasons 0,1,2,3]
import {webkit, chromium} from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(arg("root", path.resolve(HERE, "../..")));
const OUT = path.resolve(arg("out", "shots")), BR = arg("browser", "webkit");
const FAKEPAR = process.argv.includes("--fake-par");
const SCENES = arg("scenes", "def,jp,cn,kr,eu,sea,desert,serengeti").split(","), SEASONS = arg("seasons", "0,1,2,3").split(",").map(Number);
const T = 37.25, W = 1280, H = 800;
fs.mkdirSync(OUT, {recursive: true});

const S0 = "function s0(i){oe+=i,Ue.uTime.value=oe;", S0F = "function s0(i){if(window.__cyShot!=null){i=0;oe=window.__cyShot}oe+=i,Ue.uTime.value=oe;";
const MIME = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp",
  ".png": "image/png", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".m4a": "audio/mp4",
  ".ogg": "audio/ogg", ".wasm": "application/wasm", ".bin": "application/octet-stream"};
const srv = await new Promise(res => {const s = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname);if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {r.writeHead(404);r.end();return}
  let b = fs.readFileSync(f);
  if (/\/assets\/app\.[0-9a-f]+\.js$/.test(p)) {const t = b.toString("utf8");if (!t.includes(S0)) {console.error("s0 not found in", p);process.exit(2)}b = Buffer.from(t.replace(S0, S0F))}
  r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600"});r.end(b)});
  s.listen(0, "127.0.0.1", () => res({s, url: `http://127.0.0.1:${s.address().port}/`}))});

const B = BR === "chromium" ? chromium : webkit;
const browser = await B.launch(BR === "chromium" ? {channel: arg("channel", undefined), args: ["--ignore-gpu-blocklist", "--use-angle=metal"]} : {});
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const res = [];
const bad = [];
for (const y of SCENES) {
  const ctx = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: 1});
  /* no scene made ready in the background while the shots are taken (both builds honour it): its work would only slow the frames */
  await ctx.addInitScript(() => {window.__cyNoPre = true});
  /* --fake-par: software GL made to report KHR_parallel_shader_compile, each program "linking" for 400 ms, so the path a GPU
     driver takes (programs not ready on their first use) is taken here too */
  if (FAKEPAR) await ctx.addInitScript(() => {
    const C = 0x91B1, born = new WeakMap();
    for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) {
      const ge = P.getExtension, gp = P.getProgramParameter, lk = P.linkProgram;
      P.getExtension = function (n) {return n === "KHR_parallel_shader_compile" ? {COMPLETION_STATUS_KHR: C, MAX_SHADER_COMPILER_THREADS_KHR: 0x91B0, maxShaderCompilerThreadsKHR() {}} : ge.call(this, n)};
      P.linkProgram = function (p) {born.set(p, performance.now());return lk.call(this, p)};
      P.getProgramParameter = function (p, k) {return k === C ? performance.now() - (born.get(p) || 0) > 400 : gp.call(this, p, k)};
    }
  });
  const page = await ctx.newPage();
  page.on("console", m => {if (m.type() === "error" && /Shader Error|program not valid/.test(m.text())) bad.push(y + ": " + m.text().slice(0, 200))});
  page.on("pageerror", e => log(y, "pageerror", String(e).slice(0, 200)));
  await page.goto(srv.url + (y === "def" ? "" : y + "/") + "?debug=1");
  const ok = await page.waitForFunction(y => {
    if (!window.__firstFrame || document.getElementById("ld")) return false;
    const p = window.__cyPrep && window.__cyPrep();if (p && p.busy) return false;
    if (y === "desert" && !(window.__desProg && window.__desProg().done)) return false;
    return true}, y, {timeout: 300000, polling: 250}).then(() => true, () => false);
  if (!ok) {log(y, "never ready");res.push({y, err: "never ready"});await ctx.close();continue}
  await page.addStyleTag({content: "body *{visibility:hidden!important}canvas.cy-shot{visibility:visible!important}"});
  await page.evaluate(() => window.__cyDbg.Cn.domElement.classList.add("cy-shot"));
  await page.waitForTimeout(4000);
  for (const s of SEASONS) {
    await page.evaluate(s => {window.__cyShot = null;window.__set({season: s, weather: "sun"});window.__warp && window.__warp(12)}, s);
    await page.waitForTimeout(2500);
    await page.evaluate(T => {window.__cyShot = T}, T);
    /* held still, the frame only changes while what the season brought in is still being made ready (shown once linked):
       taken once two frames a second apart are the same */
    const f = path.join(OUT, `${y}-s${s}.png`), fr = () => page.evaluate(() => window.__cyDbg.Cn.info.render.frame);let prev = null, n = 0, t0 = Date.now();
    for (const f0 = await fr();await fr() - f0 < 40 && Date.now() - t0 < 60000;) await page.waitForTimeout(250);
    const held = Date.now() - t0 >= 60000;
    for (;;) {await page.waitForTimeout(1000);const b = await page.screenshot({timeout: 120000});n++;
      if (prev && b.equals(prev) || Date.now() - t0 > 60000) {fs.writeFileSync(f, b);break}prev = b}
    res.push({y, s, f: path.basename(f), stable: Date.now() - t0 <= 60000, tries: n});log(y, "season", s, "taken after", n)
    /* when the frames stood still: the context, a preparation going on, and the warm-up's last steps */
    if (held) log(y, "season", s, "frames held:", JSON.stringify(await page.evaluate(() => {const C = window.__cyDbg.Cn, p = window.__cyPrep && window.__cyPrep(), W = window.__cyWarmT;
      return {frame: C.info.render.frame, lost: C.getContext().isContextLost(), busy: p && p.busy, warm: W && W.slice(-4).map(([k, t]) => [k, Math.round(performance.now() - t)])}})))
  }
  await ctx.close();
}
fs.writeFileSync(path.join(OUT, "shots.json"), JSON.stringify(res, null, 1));
await browser.close();srv.s.close();
if (bad.length) {log("shader errors:", bad.length, bad[0]);process.exit(3)}
