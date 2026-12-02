// d197: the first switches of a fresh session on software GL. main (MAIN dir) and this build (NEW) alternate, a fresh browser per
//   sample. The page loads jp, waits for __ready plus SETTLE s (2), then switches jp->cn, cn->kr, kr->eu, each once the one before is
//   done plus GAP s (2). Recorded (CDP screencast) and polled from inside the page. Per switch:
//   pillDomS: when #tp got .on; pillPaintS: the first screen frame that shows the pill (a magenta outline the test gives it, in both
//   builds); freezeS: the longest time without a screen frame from the click to the switch's end; doneS: __cySw.t1.
//   A sample the VM paused in (wall clock jumps past the monotonic one) is taken again; 240 s cap per switch.
// Usage: MAIN=/tmp/m197 NEW=/tmp/b197 ROUNDS=4 FR=/tmp/d197/first node tools/e2e/d197-first.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import puppeteer from "puppeteer-core";

const DIRS = {main: path.resolve(process.env.MAIN || "/tmp/m197"), branch: path.resolve(process.env.NEW || ".")};
const FR = process.env.FR || "/tmp/d197/first", R = +(process.env.ROUNDS || 4), R0 = +(process.env.R0 || 0), CAP = 240000;
const SETTLE = +(process.env.SETTLE || 2) * 1000, GAP = +(process.env.GAP || 2) * 1000;
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm", ".webp": "image/webp"};
/* CSS: extra test-only style (experiments); WHO: which builds (main,branch) */
const CSS = process.env.CSS || "", WHO = (process.env.WHO || "main,branch").split(",");
const SEQ = [["jp", "cn"], ["cn", "kr"], ["kr", "eu"]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const serve = root => new Promise(r => { const s = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); }); s.listen(0, "127.0.0.1", () => r(`http://127.0.0.1:${s.address().port}`)); });
/* the pill's area: top centre of the 640x360 frame */
/* the pill gets a magenta outline in both builds (test only), found in the top band of the 640x360 frame */
const pillPx = f => execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-vf", "crop=360:70:140:0", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
const mag = a => { let n = 0; for (let i = 0; i < a.length; i += 3) if (a[i] - a[i + 1] > 40 && a[i + 2] - a[i + 1] > 40) n++; return n; };

async function sample(url, dir) {
  fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir, {recursive: true});
  const drift = () => Date.now() - performance.now(), d0 = drift(), F = [], S = [];
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 900000, args: ARGS});
  const wd = setTimeout(() => { try { browser.process().kill("SIGKILL"); } catch {} }, 4 * CAP);
  let err = null;
  try { const page = await browser.newPage(), cdp = await page.target().createCDPSession();
    await page.setViewport({width: 1280, height: 720, deviceScaleFactor: 1});
    let n = 0;
    cdp.on("Page.screencastFrame", f => { cdp.send("Page.screencastFrameAck", {sessionId: f.sessionId}).catch(() => {});
      const k = String(n++).padStart(4, "0"); fs.writeFileSync(path.join(dir, k + ".jpg"), Buffer.from(f.data, "base64")); F.push({k, ts: Math.round(f.metadata.timestamp * 1000)}); });
    await page.evaluateOnNewDocument(CSS => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = "#tp{outline:3px solid #f0f!important;outline-offset:1px}" + CSS; document.head.appendChild(s); }), CSS);
    await page.goto(`${url}/jp/?nosw=1`, {waitUntil: "domcontentloaded", timeout: CAP});
    await cdp.send("Page.startScreencast", {format: "jpeg", quality: 70, maxWidth: 640, maxHeight: 360, everyNthFrame: 1});
    await page.waitForFunction(() => window.__ready, {timeout: CAP, polling: 300}); await sleep(SETTLE);
    await page.evaluate(() => { window.__fp = []; setInterval(() => { const sw = window.__cySw, tp = document.getElementById("tp"); window.__fp.push([Date.now(), sw && sw.t1 ? 1 : 0, tp && tp.classList.contains("on") ? 1 : 0]); }, 15); });
    for (const [from, to] of SEQ) {
      const t0 = await page.evaluate(to => { const t = Date.now(); window.__fp = []; document.querySelector(`[data-y="${to}"]`).click(); return t; }, to);
      const end = t0 + CAP; let done = false;
      for (; Date.now() < end;) { const r = await Promise.race([page.evaluate(() => { const sw = window.__cySw; return !!(sw && sw.t1 && window.__ready); }), sleep(30000).then(() => null)]).catch(() => null); if (r) { done = true; break; } await sleep(300); }
      const P = await Promise.race([page.evaluate(() => window.__fp), sleep(30000).then(() => [])]).catch(() => []);
      S.push({from, to, t0, P, done});
      if (!done) { err = `${from}->${to} did not finish`; break; }
      await sleep(GAP);
    }
    await Promise.race([cdp.send("Page.stopScreencast").catch(() => {}), sleep(10000)]);
  } catch (e) { err = String(e).slice(0, 200); }
  clearTimeout(wd); await Promise.race([browser.close().catch(() => {}), sleep(15000)]); try { browser.process().kill("SIGKILL"); } catch {}
  const pausedS = +((drift() - d0) / 1000).toFixed(1);
  const sw = S.map(({from, to, t0, P, done}) => {
    const fin = (P.find(p => p[1]) || [0])[0], pd = P.find(p => p[2]);
    const pre = F.filter(f => f.ts < t0), base = pre.length ? mag(pillPx(path.join(dir, pre[pre.length - 1].k + ".jpg"))) : null;
    const win = F.filter(f => f.ts >= t0 && f.ts <= (fin || t0 + CAP));
    let paint = null; if (base !== null && base < 40) for (const f of win) if (mag(pillPx(path.join(dir, f.k + ".jpg"))) > 80) { paint = f; break; }
    const pts = [t0, ...win.map(f => f.ts), ...(fin ? [fin] : [])]; let fz = 0, fzAt = 0;
    for (let i = 1; i < pts.length; i++) if (pts[i] - pts[i - 1] > fz) { fz = pts[i] - pts[i - 1]; fzAt = pts[i - 1]; }
    const s = v => +((v - t0) / 1000).toFixed(2);
    return {from, to, done, pillDomS: pd ? s(pd[0]) : null, pillPaintS: paint ? s(paint.ts) : null, pillFrame: paint ? paint.k : null,
      freezeS: +(fz / 1000).toFixed(2), freezeFromS: s(fzAt), doneS: fin ? s(fin) : null, frames: win.map(f => [f.k, s(f.ts)])};
  });
  const out = {err, pausedS, switches: sw};
  fs.writeFileSync(path.join(dir, "first.json"), JSON.stringify(out));
  return out;
}

const URL_ = {main: await serve(DIRS.main), branch: await serve(DIRS.branch)};
const sumF = path.join(FR, "first_switches.json"); fs.mkdirSync(FR, {recursive: true});
for (let i = R0; i < R0 + R; i++) for (const who of (i % 2 ? ["branch", "main"] : ["main", "branch"]).filter(w => WHO.includes(w))) {
  const dir = path.join(FR, `${who}_${i}`); let s;
  for (let at = 0; at < 3; at++) { s = await sample(URL_[who], dir); if (!(s.pausedS > 3)) break;
    console.log(i, who, "VM paused", s.pausedS, "s: taken again"); fs.rmSync(dir + "_paused" + at, {recursive: true, force: true}); fs.renameSync(dir, dir + "_paused" + at); }
  const prev = fs.existsSync(sumF) ? JSON.parse(fs.readFileSync(sumF)) : {};
  prev[`${who}_${i}`] = {err: s.err, pausedS: s.pausedS, switches: s.switches.map(w => ({...w, frames: undefined}))}; fs.writeFileSync(sumF, JSON.stringify(prev, null, 1));
  console.log(i, who, JSON.stringify(s.switches.map(w => [`${w.from}->${w.to}`, w.pillDomS, w.pillPaintS, w.freezeS, w.doneS])), s.err || "", new Date().toISOString().slice(11, 19));
}
process.exit(0);
