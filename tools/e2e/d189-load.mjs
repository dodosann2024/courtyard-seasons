// d189 desert load: main (MAIN dir) vs this build (NEW dir, default this checkout), alternating, a fresh browser per sample.
//   Cases: desk cold (1280x720, straight to /desert/), desk switch (jp up and settled 8 s, then the desert button),
//   phone cold / phone switch (iPhone 13 emulation, 4x CPU throttle). Both builds served the same way (max-age=600, like Pages).
//   Milestones are stamped in the page with Date.now() (so a switch that navigates is still timed from the click, and the harness's
//   polling adds nothing): ready = window.__desReady (the desert built and interactive), models = __desProg().done (every model in,
//   placed and drawn once). Each wait is capped at 180 s; a stuck case is recorded as such and the run goes on.
// Usage: MAIN=/tmp/main NEW=/tmp/newload ROUNDS=3 CASES=desk_cold,desk_switch,phone_cold,phone_switch LOUT=/tmp/d189/load.json node tools/e2e/d189-load.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer, {KnownDevices} from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIRS = {main: path.resolve(process.env.MAIN || "/tmp/main"), branch: path.resolve(process.env.NEW || path.join(HERE, "../.."))};
const LOUT = process.env.LOUT || "/tmp/d189/load.json", CAP = 180000;
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--disable-gpu-watchdog"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".bin": "application/octet-stream"};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const serve = root => new Promise(r => { const s = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "max-age=600"}); fs.createReadStream(f).pipe(res); });
  s.listen(0, "127.0.0.1", () => r(`http://127.0.0.1:${s.address().port}`)); });
/* stamps the milestones in the page (re-run on a navigation); __t0 is carried over in sessionStorage */
const probe = () => { const st = k => { try { return +sessionStorage.getItem(k) || 0 } catch { return 0 } }, put = (k, v) => { try { sessionStorage.setItem(k, v) } catch {} };
  const iv = setInterval(() => { if (!st("cyR") && window.__desReady) put("cyR", Date.now());
    if (!st("cyD") && window.__desProg) { try { if (window.__desProg().done) put("cyD", Date.now()) } catch {} } if (st("cyD")) clearInterval(iv); }, 50); };
const stamps = page => page.evaluate(() => { const g = k => { try { return +sessionStorage.getItem(k) || 0 } catch { return 0 } }; return {t0: g("cyT0"), r: g("cyR"), d: g("cyD")}; });
async function waitStamp(page, k, t0) { const end = t0 + CAP; for (;;) { let s = null; try { s = await stamps(page) } catch {} if (s && s[k]) return s[k]; if (Date.now() > end) return 0; await sleep(250); } }

async function sample(url, vn, kind) {
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 600000, args: ARGS});
  try { const page = await browser.newPage();
    if (vn === "phone") { await page.emulate(KnownDevices["iPhone 13"]); await (await page.target().createCDPSession()).send("Emulation.setCPUThrottlingRate", {rate: 4}); }
    else await page.setViewport({width: 1280, height: 720, deviceScaleFactor: 1});
    await page.evaluateOnNewDocument(probe);
    let t0;
    if (kind === "cold") { t0 = Date.now(); await page.goto(`${url}/desert/?nosw=1`, {waitUntil: "domcontentloaded", timeout: CAP}); }
    else { await page.goto(`${url}/jp/?nosw=1`, {waitUntil: "domcontentloaded", timeout: CAP}); await page.waitForFunction(() => window.__ready, {timeout: CAP, polling: 300}); await sleep(8000);
      t0 = await page.evaluate(() => { const t = Date.now(); try { sessionStorage.setItem("cyT0", t) } catch {} document.querySelector('[data-y="desert"]').click(); return t; }); }
    const r = await waitStamp(page, "r", t0), d = r ? await waitStamp(page, "d", t0) : 0;
    return {readyS: r ? +((r - t0) / 1000).toFixed(1) : null, modelsS: d ? +((d - t0) / 1000).toFixed(1) : null, stuck: !r || !d};
  } catch (e) { return {readyS: null, modelsS: null, stuck: true, err: String(e).slice(0, 120)}; }
  finally { await browser.close().catch(() => {}); }
}

const URL_ = {main: await serve(DIRS.main), branch: await serve(DIRS.branch)};
const CASES = (process.env.CASES || "desk_cold,desk_switch,phone_cold,phone_switch").split(","), R = +(process.env.ROUNDS || 3);
const res = fs.existsSync(LOUT) && process.env.APPEND ? JSON.parse(fs.readFileSync(LOUT)) : {};
for (let i = 0; i < R; i++) for (const c of CASES) { const [vn, kind] = c.split("_");
  for (const who of i % 2 ? ["branch", "main"] : ["main", "branch"]) { const s = await sample(URL_[who], vn, kind);
    (res[`${c}_${who}`] = res[`${c}_${who}`] || []).push(s); console.log(i, c, who, JSON.stringify(s)); fs.writeFileSync(LOUT, JSON.stringify(res, null, 1)); } }
const med = a => { const v = a.filter(x => x != null).sort((x, y) => x - y); return v.length ? v[v.length >> 1] : null; };
for (const c of CASES) { const m = res[`${c}_main`] || [], b = res[`${c}_branch`] || [];
  console.log(c, "main ready/models", med(m.map(s => s.readyS)), med(m.map(s => s.modelsS)), "branch", med(b.map(s => s.readyS)), med(b.map(s => s.modelsS))); }
process.exit(0);
