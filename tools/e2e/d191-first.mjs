// d191 switch from jp into the desert, timed on what reaches the screen: main (MAIN dir) vs this build (NEW dir), alternating
//   (the order flips every round), a fresh browser per sample. desk: 1280x720; phone: iPhone 13 emulation with a 4x CPU throttle;
//   phonewk: the same with navigator.vendor "Apple Computer, Inc." (Safari's), which sends the page down its WebKit path.
//   jp is opened and left 8 s plus (7 x round mod 30) s (the same in both builds of a round, so the click falls at different
//   points of a slow GPU's frame cycle), then a screencast (every composited frame of the page, overlays included, with its time) starts,
//   the desert button is clicked, and the cast runs until every model is in plus 3 s (capped at 180 s: a stuck case is recorded
//   and the run goes on). The frames go to FR/<case>_<who>_<round>/, with frames.json (time of each, from the click) and the
//   page's own stamps (ready = __desReady, models = __desProg().done). d191-classify.mjs reads them.
// Usage: MAIN=/tmp/m191 NEW=/tmp/b191 ROUNDS=6 CASES=desk,phone FR=/tmp/d191/fr node tools/e2e/d191-first.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer, {KnownDevices} from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIRS = {main: path.resolve(process.env.MAIN || "/tmp/m191"), branch: path.resolve(process.env.NEW || path.join(HERE, "../.."))};
const FR = process.env.FR || "/tmp/d191/fr", CAP = 180000, FR_CAP = +(process.env.FR_CAP || 180000);
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--disable-gpu-watchdog"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".bin": "application/octet-stream", ".css": "text/css"};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const serve = root => new Promise(r => { const s = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600"}); fs.createReadStream(f).pipe(res); });
  s.listen(0, "127.0.0.1", () => r(`http://127.0.0.1:${s.address().port}`)); });
/* S.cv: [up, lifting] spans of the desert cover (#cydc in the page and not fading out); a frame under it shows the cover's
   picture, not the scene, so d191-classify.py counts no frame before the cover starts lifting */
const probe = () => { window.__st = {cv: []}; setInterval(() => { const S = window.__st;
  if (!S.r && window.__desReady) S.r = Date.now();
  if (!S.v && window.__cyVeil) S.v = Date.now(); if (!S.f && window.__cyDF > 0) S.f = Date.now(); if (!S.a && window.__desA) S.a = Date.now();
  const c = document.getElementById("cydc"), up = !!(c && c.isConnected && !c.classList.contains("out")), L = S.cv[S.cv.length - 1];
  if (up && (!L || L[1])) S.cv.push([Date.now(), 0]); else if (!up && L && !L[1]) L[1] = Date.now();
  if (!S.d && window.__desProg) { try { if (window.__desProg().done) S.d = Date.now() } catch {} } }, 30); };

async function sample(url, vn, dir, extra) {
  fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir, {recursive: true});
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 600000, args: ARGS});
  const F = [], born = Date.now(), drift = () => Date.now() - performance.now(), d0 = drift(); let t0 = 0, S = {}, lastF = born, why = "";
  /* watchdog: no screencast frame for 3 min, or the whole sample over its budget (jp load + cap), and the browser is killed;
     the sample is a failure unless every model was already in (S.d: its numbers are all taken by then) */
  let wake; const killed = new Promise(r => { wake = r; });
  const wd = setInterval(() => { const n = Date.now(), stall = (t0 ? n - Math.max(lastF, t0) : 0) > FR_CAP, over = n - born > 2 * CAP + 60000;
    if (!stall && !over) return; why = stall ? "watchdog: no frame for 180 s" : "watchdog: sample over budget"; clearInterval(wd);
    try { browser.process().kill("SIGKILL"); } catch {} wake(); }, 2000);
  const sec = v => v ? +((v - t0) / 1000).toFixed(2) : null;
  const result = (err) => ({t0, extraWaitS: extra, veilS: sec(S.v), desAS: sec(S.a), desFrameDoneS: sec(S.f), readyS: sec(S.r), modelsS: sec(S.d), stuck: !S.d, ...(err ? {err} : {}),
    cover: (S.cv || []).filter(([a, b]) => !b || b > t0).map(([a, b]) => [sec(Math.max(a, t0)), b ? sec(b) : null]),
    frames: F.map(f => ({k: f.k, t: +((f.ts - t0) / 1000).toFixed(3)}))});
  const run = async () => { const page = await browser.newPage(), cdp = await page.target().createCDPSession();
    if (vn.startsWith("phone")) { await page.emulate(KnownDevices["iPhone 13"]); await cdp.send("Emulation.setCPUThrottlingRate", {rate: 4}); }
    /* phonewk: also navigator.vendor as Safari has it, so the page takes its WebKit path (the desert cover and its checks) */
    if (vn === "phonewk") await page.evaluateOnNewDocument(() => Object.defineProperty(Navigator.prototype, "vendor", {get: () => "Apple Computer, Inc."}));
    else await page.setViewport({width: 1280, height: 720, deviceScaleFactor: 1});
    await page.evaluateOnNewDocument(probe);
    await page.goto(`${url}/jp/?nosw=1`, {waitUntil: "domcontentloaded", timeout: CAP}); await page.waitForFunction(() => window.__ready, {timeout: CAP, polling: 300}); await sleep(8000 + extra * 1000);
    let n = 0;
    cdp.on("Page.screencastFrame", f => { cdp.send("Page.screencastFrameAck", {sessionId: f.sessionId}).catch(() => {});
      const k = String(n++).padStart(4, "0"); fs.writeFileSync(path.join(dir, k + ".jpg"), Buffer.from(f.data, "base64")); F.push({k, ts: Math.round(f.metadata.timestamp * 1000)}); lastF = Date.now(); });
    await cdp.send("Page.startScreencast", {format: "jpeg", quality: 70, maxWidth: vn.startsWith("phone") ? 390 : 640, maxHeight: vn.startsWith("phone") ? 844 : 360, everyNthFrame: 1});
    await sleep(1500);
    t0 = await page.evaluate(() => { const t = Date.now(); document.querySelector('[data-y="desert"]').click(); return t; });
    const end = t0 + CAP;
    /* a page whose main thread is blocked does not answer: the cap holds anyway */
    const st = () => Promise.race([page.evaluate(() => window.__st || {}), sleep(Math.max(1000, end - Date.now())).then(() => null)]);
    for (;;) { try { S = (await st()) || S } catch {} if (S.d || Date.now() > end) break; await sleep(250); }
    if (S.d) { await sleep(3000); try { S = (await st()) || S } catch {} }
    await Promise.race([cdp.send("Page.stopScreencast").catch(() => {}), sleep(10000)]);
    return result(); };
  let out;
  const ran = run(); ran.catch(() => {});
  try { out = await Promise.race([ran, killed.then(() => result(why))]); } catch (e) { out = result(String(e).slice(0, 200)); }
  if (why && !out.err) out.err = why;
  /* the VM paused for its snapshot during the sample: the wall clock jumped past the monotonic one; the sample is a failure */
  out.pausedS = +((drift() - d0) / 1000).toFixed(1); if (out.pausedS > 3) out.err = (out.err ? out.err + "; " : "") + `VM paused ${out.pausedS} s`;
  clearInterval(wd); fs.writeFileSync(path.join(dir, "frames.json"), JSON.stringify(out));
  await Promise.race([browser.close().catch(() => {}), sleep(15000)]); try { browser.process().kill("SIGKILL"); } catch {}
  return out;
}

const URL_ = {main: await serve(DIRS.main), branch: await serve(DIRS.branch)};
const CASES = (process.env.CASES || "desk,phone").split(","), R = +(process.env.ROUNDS || 6), R0 = +(process.env.R0 || 0);
const WHO = (process.env.WHO || "main,branch").split(",");
for (let i = R0; i < R0 + R; i++) for (const c of CASES) for (const who of (i % 2 ? [...WHO].reverse() : WHO)) {
  const dir = path.join(FR, `${c}_${who}_${i}`); let s;
  /* a sample the VM paused in is kept aside (<dir>_pausedN) and taken again, up to 3 tries */
  for (let at = 0; at < 3; at++) { s = await sample(URL_[who], c, dir, (i * 7) % 30); if (!(s.pausedS > 3)) break;
    console.log(i, c, who, "VM paused", s.pausedS, "s: taken again"); fs.rmSync(dir + "_paused" + at, {recursive: true, force: true}); fs.renameSync(dir, dir + "_paused" + at); }
  console.log(i, c, who, JSON.stringify({readyS: s.readyS, modelsS: s.modelsS, stuck: s.stuck, frames: s.frames.length, err: s.err}), new Date().toISOString().slice(11, 19));
}
process.exit(0);
