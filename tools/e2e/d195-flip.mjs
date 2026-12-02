// d195: is the page turn shown on a switch between two (non-desert) yards? main (MAIN dir) and this build (NEW) alternate, a fresh
//   browser per sample. The page is recorded (CDP screencast) and polled: the turn ran when __turnP left 1 (ui.js sets it to 0 when
//   both snapshots were taken and the curl starts, and to 1 when it ends). Shown = the turn ran and a screen frame during it shows the
//   curl: at least 4 cells of a 32x18 thumbnail changed (some channel by > 30) from the frame at its start. A sample the VM paused in (wall clock jumps past the monotonic one) is taken again; 180 s cap.
//   POST: seconds recorded after the switch is done (1.5); the new yard has settled on screen from the frame settledS on.
//   Also: pillS, when the loading pill (#tp.on) first showed, and gpuWaitS, how long the turn waited for the GPU (__cyTW, this build).
// Usage: MAIN=/tmp/m195 NEW=/tmp/b195 ROUNDS=6 DEV=desk|phone POST=1.5 FR=/tmp/d195/flip node tools/e2e/d195-flip.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import puppeteer, {KnownDevices} from "puppeteer-core";

const DIRS = {main: path.resolve(process.env.MAIN || "/tmp/m195"), branch: path.resolve(process.env.NEW || ".")};
const FR = process.env.FR || "/tmp/d195/flip", R = +(process.env.ROUNDS || 6), DEV = process.env.DEV || "desk", CAP = 180000, POST = +(process.env.POST || 1.5) * 1000;
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm", ".webp": "image/webp"};
const PAIRS = [["jp", "cn"], ["cn", "kr"], ["kr", "eu"], ["eu", "jp"], ["jp", "kr"], ["cn", "eu"], ["kr", "jp"], ["eu", "cn"]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const serve = root => new Promise(r => { const s = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); }); s.listen(0, "127.0.0.1", () => r(`http://127.0.0.1:${s.address().port}`)); });
const px = f => execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-vf", "scale=32:18:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
const mean = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
const cells = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 30) n++; return n; };

async function sample(url, from, to, dir) {
  fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir, {recursive: true});
  const drift = () => Date.now() - performance.now(), d0 = drift(), F = [], P = [];
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 600000, args: ARGS});
  const wd = setTimeout(() => { try { browser.process().kill("SIGKILL"); } catch {} }, 2 * CAP);
  let t0 = 0, err = null, TW = null;
  try { const page = await browser.newPage(), cdp = await page.target().createCDPSession();
    if (DEV === "phone") { await page.emulate(KnownDevices["iPhone 13"]); await cdp.send("Emulation.setCPUThrottlingRate", {rate: 4}); }
    else await page.setViewport({width: 1280, height: 720, deviceScaleFactor: 1});
    await page.goto(`${url}/${from}/?nosw=1`, {waitUntil: "domcontentloaded", timeout: CAP}); await page.waitForFunction(() => window.__ready, {timeout: CAP, polling: 300}); await sleep(8000);
    let n = 0;
    cdp.on("Page.screencastFrame", f => { cdp.send("Page.screencastFrameAck", {sessionId: f.sessionId}).catch(() => {});
      const k = String(n++).padStart(4, "0"); fs.writeFileSync(path.join(dir, k + ".jpg"), Buffer.from(f.data, "base64")); F.push({k, ts: Math.round(f.metadata.timestamp * 1000)}); });
    await cdp.send("Page.startScreencast", {format: "jpeg", quality: 70, maxWidth: DEV === "phone" ? 390 : 640, maxHeight: DEV === "phone" ? 844 : 360, everyNthFrame: 1});
    await sleep(1000);
    /* the page polls itself (a blocked main thread would also block an outside poll) */
    t0 = await page.evaluate(to => { window.__fp = []; const iv = setInterval(() => { const sw = window.__cySw; const tp = document.getElementById("tp"); window.__fp.push([Date.now(), window.__turnP ?? null, sw && sw.t1 ? 1 : 0, tp && tp.classList.contains("on") ? 1 : 0]); if (window.__fp.length > 20000) clearInterval(iv); }, 15);
      const t = Date.now(); document.querySelector(`[data-y="${to}"]`).click(); return t; }, to);
    const end = t0 + CAP; let done = false;
    for (; Date.now() < end;) { const r = await Promise.race([page.evaluate(() => { const sw = window.__cySw; return !!(sw && sw.t1); }), sleep(30000).then(() => null)]).catch(() => null); if (r) { done = true; break; } await sleep(500); }
    await sleep(POST);
    TW = await Promise.race([page.evaluate(() => window.__cyTW || null), sleep(30000).then(() => null)]).catch(() => null);
    P.push(...(await Promise.race([page.evaluate(() => window.__fp), sleep(30000).then(() => [])]).catch(() => [])));
    await Promise.race([cdp.send("Page.stopScreencast").catch(() => {}), sleep(10000)]);
    if (!done) err = "switch did not finish in 180 s";
  } catch (e) { err = String(e).slice(0, 200); }
  clearTimeout(wd); await Promise.race([browser.close().catch(() => {}), sleep(15000)]); try { browser.process().kill("SIGKILL"); } catch {}
  const pausedS = +((drift() - d0) / 1000).toFixed(1);
  const turn = P.filter(p => p[1] !== null && p[1] < 1), tA = turn.length ? turn[0][0] : 0, tB = tA ? (P.find(p => p[0] > tA && p[1] === 1) || [0])[0] : 0;
  const sw = P.find(p => p[2]), pill = P.find(p => p[3]);
  const inTurn = tA ? F.filter(f => f.ts >= tA && f.ts <= (tB || tA + 5000)) : [];
  let curl = 0, maxCells = 0, base = null;
  for (const f of inTurn) { const a = px(path.join(dir, f.k + ".jpg")); if (!base) { base = a; continue; } const c = cells(a, base); maxCells = Math.max(maxCells, c); if (c >= 4) curl++; }
  /* settled: the first frame after the click from which on every frame is within 6 (of 255, mean) of the last one */
  const post = F.filter(f => f.ts > t0), L = post.length ? px(path.join(dir, post[post.length - 1].k + ".jpg")) : null;
  let settled = null; for (let i = post.length - 1; i >= 0; i--) { const a = px(path.join(dir, post[i].k + ".jpg")); if (mean(a, L) > 6) break; settled = post[i]; }
  const out = {from, to, t0, err, settledS: settled ? +((settled.ts - t0) / 1000).toFixed(2) : null, pausedS, turnRan: !!tA, turnS: tA ? [+((tA - t0) / 1000).toFixed(2), tB ? +((tB - t0) / 1000).toFixed(2) : null] : null,
    switchDoneS: sw ? +((sw[0] - t0) / 1000).toFixed(2) : null, pillS: pill ? +((pill[0] - t0) / 1000).toFixed(2) : null,
    gpuWaitS: TW ? +((TW[1] - TW[0]) / 1000).toFixed(2) : null, framesInTurn: inTurn.length, curlFrames: curl, maxCells, shown: !!tA && curl >= 1,
    frames: F.map(f => ({k: f.k, t: +((f.ts - t0) / 1000).toFixed(3)}))};
  fs.writeFileSync(path.join(dir, "flip.json"), JSON.stringify(out));
  return out;
}

const URL_ = {main: await serve(DIRS.main), branch: await serve(DIRS.branch)}, R0 = +(process.env.R0 || 0), all = {};
for (let i = R0; i < R0 + R; i++) for (const who of i % 2 ? ["branch", "main"] : ["main", "branch"]) {
  const [from, to] = PAIRS[i % PAIRS.length], dir = path.join(FR, `${DEV}_${who}_${i}`); let s;
  for (let at = 0; at < 3; at++) { s = await sample(URL_[who], from, to, dir); if (!(s.pausedS > 3)) break;
    console.log(i, who, "VM paused", s.pausedS, "s: taken again"); fs.rmSync(dir + "_paused" + at, {recursive: true, force: true}); fs.renameSync(dir, dir + "_paused" + at); }
  all[`${DEV}_${who}_${i}`] = {...s, frames: undefined};
  console.log(i, who, `${from}->${to}`, JSON.stringify({settled: s.settledS, pill: s.pillS, gpuWait: s.gpuWaitS, turnRan: s.turnRan, shown: s.shown, frames: s.framesInTurn, curl: s.curlFrames, cells: s.maxCells, turnS: s.turnS, done: s.switchDoneS, err: s.err}), new Date().toISOString().slice(11, 19));
}
const sumF = path.join(FR, `flip_${DEV}.json`), prev = fs.existsSync(sumF) ? JSON.parse(fs.readFileSync(sumF)) : {};
Object.assign(prev, all); fs.writeFileSync(sumF, JSON.stringify(prev, null, 1));
for (const who of ["main", "branch"]) { const v = Object.entries(prev).filter(([k]) => k.includes(`_${who}_`)).map(([, r]) => r);
  console.log(DEV, who, "page turn shown", v.filter(r => r.shown).length, "of", v.length, "| turn ran", v.filter(r => r.turnRan).length); }
process.exit(0);
