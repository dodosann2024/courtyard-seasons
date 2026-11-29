// Weather display modes proofs (scene 场景模式 vs fullscreen 全景模式), on any checkout (DIR, default this one). Not part of CI.
//   shots  every yard (SCENES, default all) in moderate rain and in snow, once per weather mode, panel hidden: OUT/<TAG><yard>_<rain|snow>_<scene|full>.png
//          (a checkout without the modes just renders its one behaviour; its stills are named _scene)
//   perf   JS ms per frame in SCENES x weather x mode, ROUNDS rounds alternating DIR and BASE (main) -> OUT/perf.json
//   grid   (no browser) per yard a 2x2 of OUT/new_<yard>_*: rain/snow x scene/full -> <yard>_modes.jpg; desert snow before/after
//          MOBILE=1: an emulated iPhone 13 (the phone tier: fewer particles), THR=<n> its CPU throttle (default 1);
//          WARM=<s>: after the weather is set, each build runs WARM s unmeasured first, so first-use shader compiles stay out of the rounds
// Usage: node tools/e2e/wx-proof.mjs <mode>   (OUT=/tmp/wx DIR=<checkout> TAG=new_ BASE=<main checkout>)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {execFile} from "node:child_process";
import {fileURLToPath} from "node:url";
import puppeteer, {KnownDevices} from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.DIR || path.join(HERE, "../.."));
const OUT = process.env.OUT || "/tmp/wx", TAG = process.env.TAG ?? "new_";
const SCENES = (process.env.SCENES || "def,jp,cn,kr,eu,sea,desert").split(",");
const WHICH = process.argv[2] || "shots";
const W = +(process.env.VW || 1280), H = +(process.env.VH || 720);
fs.mkdirSync(OUT, {recursive: true});
const FONT = "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc";
const ffmpeg = args => new Promise((res, rej) => execFile("ffmpeg", ["-y", "-loglevel", "error", ...args], {maxBuffer: 1e8}, (e, _o, se) => e ? rej(new Error(String(se).slice(-500))) : res()));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wasm": "application/wasm", ".bin": "application/octet-stream"};
const NAMES = {def: "默认小院", jp: "日式庭院", cn: "中式小院", kr: "韩式小院", eu: "欧式小院", sea: "空中海洋", desert: "沙漠绿洲"};

const serve = root => new Promise(r => { const s = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-store"}); fs.createReadStream(f).pipe(res); });
  s.listen(0, "127.0.0.1", () => r({s, url: `http://127.0.0.1:${s.address().port}`})); });

async function open(browser, url, yard) {
  const page = await browser.newPage();
  page.on("pageerror", e => console.log("PAGEERR", String(e).slice(0, 300)));
  await page.setViewport({width: W, height: H, deviceScaleFactor: 1});
  await page.goto(`${url}/${yard === "def" ? "" : yard + "/"}?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 120000});
  if (yard === "desert") await page.waitForFunction(() => window.__ready && window.__desReady && window.__desQA && window.__desQA().ready, {timeout: 900000, polling: 500});
  else await page.waitForFunction(() => window.__ready, {timeout: 300000, polling: 300});
  await page.evaluate(() => { document.body.classList.add("col", "snc"); for (const s of [".t", "#fab", "#sbtn", "#tp", "#ld", ".p"]) { const n = document.querySelector(s); if (n) n.style.display = "none"; } });
  await sleep(1500);
  return page;
}
const frames = (page, n) => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
/* weather w in mode md; the yards are stepped 8 s of sim time so the weather has settled, the desert its own sim */
const setWx = (page, yard, w, md) => page.evaluate((yard, w, md) => {
  const hasModes = !!window.__wxMode; if (hasModes) window.__wxMode(md === "full");
  const snow = w === "snow";
  if (yard === "desert") { const q = window.__desQA(); q.freeze(true); window.__set({mode: "manual", weather: snow ? "snow" : "mrain", snowLv: 2, ct: "overcast", wind: .35}); q.tod("day"); q.sim(snow ? 150 : 40); }
  else { window.__set({mode: "manual", season: snow ? 3 : 1, weather: snow ? "snow" : "mrain", snowLv: 2, wind: .35}); window.__warp(8); }
  return hasModes;
}, yard, w, md);

if (WHICH === "shots") {
  const {s, url} = await serve(ROOT);
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 3600000,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"]});
  for (const yard of SCENES) {
    const page = await open(browser, url, yard);
    for (const w of (process.env.WX || "rain,snow").split(",")) for (const md of (process.env.MODES || "scene,full").split(",")) {
      const has = await setWx(page, yard, w, md);
      if (!has && md === "full") continue;
      await frames(page, 4); await sleep(100);
      const f = path.join(OUT, `${TAG}${yard}_${w}_${md}.png`); await page.screenshot({path: f}); console.log("shot", f);
    }
    await page.close();
  }
  await browser.close(); s.close(); process.exit(0);
}

if (WHICH === "perf") {
  /* per yard and weather: main and this build open side by side (each loaded once), then ROUNDS rounds alternating which goes first, each
     round SEC s of main, this build in scene mode and in full mode. JS ms per frame: time inside the page's own requestAnimationFrame
     callbacks (wall time would be swiftshader's GPU). Each build runs in its own browser. */
  const BASE = path.resolve(process.env.BASE || "/tmp/wx-main"), ROUNDS = +(process.env.ROUNDS || 4), SEC = +(process.env.SEC || 5);
  const res = {rounds: ROUNDS, secPerRun: SEC, viewport: process.env.MOBILE ? "iPhone 13 (emulated)" : `${W}x${H}`, cpuThrottle: +(process.env.THR || 1), warm: +(process.env.WARM || 0), gl: "swiftshader", cases: {}};
  const srv = {new: await serve(ROOT), main: await serve(BASE)};
  /* one browser per build, so each page stays the front tab and keeps getting frames */
  const BR = {}; for (const who of ["main", "new"]) BR[who] = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 3600000,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"]});
  const load = async (who, yard) => { const page = await BR[who].newPage();
    await page.evaluateOnNewDocument(() => { const raf = window.requestAnimationFrame.bind(window); window.__ft = []; window.__ftOn = false;
      const wrap = cb => raf(ts => { if (window.__pause) { setTimeout(() => wrap(cb), 50); return; } const a = performance.now(); cb(ts); if (window.__ftOn) window.__ft.push(performance.now() - a); });
      window.requestAnimationFrame = wrap; });
    if (process.env.MOBILE) { await page.emulate(KnownDevices["iPhone 13"]); const thr = +(process.env.THR || 1);
      if (thr > 1) await (await page.target().createCDPSession()).send("Emulation.setCPUThrottlingRate", {rate: thr}); }
    else await page.setViewport({width: W, height: H, deviceScaleFactor: 1});
    await page.goto(`${srv[who].url}/${yard === "def" ? "" : yard + "/"}?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 120000});
    if (yard === "desert") await page.waitForFunction(() => window.__ready && window.__desReady && window.__desQA && window.__desQA().ready, {timeout: 900000, polling: 500});
    else await page.waitForFunction(() => window.__ready, {timeout: 300000, polling: 300});
    return page; };
  const setW = (page, yard, w, md) => page.evaluate((yard, w, md) => { if (window.__wxMode) window.__wxMode(md === "full"); const snow = w === "snow";
    if (yard === "desert") { const q = window.__desQA(); window.__set({weather: snow ? "snow" : "mrain", snowLv: 2, ct: "overcast"}); q.sim(snow ? 60 : 20); }
    else { window.__set({season: snow ? 3 : 1, weather: snow ? "snow" : "mrain", snowLv: 2}); window.__warp(6); } }, yard, w, md);
  /* after the page comes to the front, SETTLE frames to settle, then at least SEC s and MINF frames */
  const SETTLE = +(process.env.SETTLE || 10), MINF = +(process.env.MINF || 12);
  const meas = async page => { await frames(page, SETTLE);
    const ft = await page.evaluate((sec, minF) => new Promise(r => { window.__ft = []; window.__ftOn = true; const t0 = performance.now();
      const f = () => { if (performance.now() - t0 >= sec * 1000 && window.__ft.length >= minF) { window.__ftOn = false; r(window.__ft); } else requestAnimationFrame(f); }; requestAnimationFrame(f); }), SEC, MINF);
    return ft.reduce((a, x) => a + x, 0) / ft.length; };
  for (const yard of SCENES) {
    const P = {main: await load("main", yard), new: await load("new", yard)};
    /* the build not being measured is paused (its rAF callbacks are held back, so it draws nothing) and the one measured has the
       whole (software) GPU */
    const only = async who => { for (const o in P) await P[o].evaluate(p => { window.__pause = p; }, o !== who); };
    for (const w of (process.env.WXS || "rain,snow").split(",")) {
      const key = `${yard}_${w}`, c = res.cases[key] = {main: [], scene: [], full: []};
      for (const who of ["main", "new"]) { await only(who); await setW(P[who], yard, w, "scene");
        for (const md of +(process.env.WARM || 0) ? ["full", "scene"] : []) { await P[who].evaluate(md => window.__wxMode && window.__wxMode(md === "full"), md); await sleep(+process.env.WARM * 500); } }
      for (let k = 0; k < ROUNDS; k++) for (const run of k % 2 ? [["new", "full"], ["new", "scene"], ["main", "scene"]] : [["main", "scene"], ["new", "scene"], ["new", "full"]]) {
        await only(run[0]); await P[run[0]].evaluate(md => window.__wxMode && window.__wxMode(md === "full"), run[1]); const m = await meas(P[run[0]]);
        c[run[0] === "main" ? "main" : run[1]].push(+m.toFixed(3)); console.log("perf", key, k, run.join(":"), m.toFixed(2), "ms");
      }
    }
    await P.main.close(); await P.new.close();
  }
  /* medians, so one stalled software-GL frame batch does not swing a case */
  const med = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  /* trimmed: the single highest and lowest sample of each case dropped before the median (with 5+ rounds) */
  const tmed = a => med(a.length >= 5 ? [...a].sort((x, y) => x - y).slice(1, -1) : a);
  let worst = 0;
  for (const c of Object.values(res.cases)) { c.medMain = +tmed(c.main).toFixed(3); c.medScene = +tmed(c.scene).toFixed(3); c.medFull = +tmed(c.full).toFixed(3);
    c.ratioScene = +(c.medScene / c.medMain).toFixed(3); c.ratioFull = +(c.medFull / c.medMain).toFixed(3); worst = Math.max(worst, c.ratioScene, c.ratioFull); }
  const all = m => med(Object.values(res.cases).map(c => c[m]));
  res.overall = {main: +all("medMain").toFixed(3), scene: +all("medScene").toFixed(3), full: +all("medFull").toFixed(3)};
  res.overall.ratioScene = +(res.overall.scene / res.overall.main).toFixed(3); res.overall.ratioFull = +(res.overall.full / res.overall.main).toFixed(3);
  res.worstCaseRatio = +worst.toFixed(3); res.limit = 1.15; res.stat = process.env.ROUNDS >= 5 ? "trimmed median (min+max dropped)" : "median"; res.pass = worst <= 1.15;
  fs.writeFileSync(path.join(OUT, process.env.PERFOUT || "perf.json"), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res.overall), "worst", res.worstCaseRatio, "pass", res.pass);
  for (const b of Object.values(BR)) await b.close(); srv.new.s.close(); srv.main.s.close(); process.exit(0);
}

if (WHICH === "grid") {
  const lab = t => `drawtext=fontfile=${FONT}:text='${t}':x=14:y=12:fontsize=30:fontcolor=white:borderw=2:bordercolor=black`;
  const cell = {rain_scene: "雨 · 场景模式", rain_full: "雨 · 全景模式", snow_scene: "雪 · 场景模式", snow_full: "雪 · 全景模式"};
  for (const yard of SCENES) {
    const ins = Object.keys(cell).map(k => path.join(OUT, `new_${yard}_${k}.png`)); if (!ins.every(p => fs.existsSync(p))) { console.log("skip", yard); continue; }
    const fc = Object.values(cell).map((t, i) => `[${i}:v]scale=960:-2,${lab(NAMES[yard] + " · " + t)}[c${i}]`).join(";") + ";[c0][c1]hstack[t];[c2][c3]hstack[b];[t][b]vstack";
    await ffmpeg([...ins.flatMap(p => ["-i", p]), "-filter_complex", fc, "-q:v", "3", path.join(OUT, `${yard}_modes.jpg`)]); console.log("grid", yard);
  }
  const pairs = [["main_desert_snow_scene.png", "修改前（main）"], ["new_desert_snow_scene.png", "修改后 · 场景模式"], ["new_desert_snow_full.png", "修改后 · 全景模式"]].map(([f, t]) => [path.join(OUT, f), t]);
  if (pairs.every(([p]) => fs.existsSync(p))) {
    const fc = pairs.map(([, t], i) => `[${i}:v]scale=960:-2,${lab("沙漠 · 雪 · " + t)}[c${i}]`).join(";") + ";[c0][c1][c2]hstack=inputs=3";
    await ffmpeg([...pairs.flatMap(([p]) => ["-i", p]), "-filter_complex", fc, "-q:v", "3", path.join(OUT, "desert_snow_before_after.jpg")]); console.log("grid desert snow");
  }
  const rp = [["main_desert_rain_scene.png", "main（默认机位）"], ["new_desert_rain_scene.png", "本分支 · 场景模式（默认）"]].map(([f, t]) => [path.join(OUT, f), t]);
  if (rp.every(([p]) => fs.existsSync(p))) {
    const fc = rp.map(([, t], i) => `[${i}:v]scale=960:-2,${lab("沙漠 · 中雨 · " + t)}[c${i}]`).join(";") + ";[c0][c1]hstack";
    await ffmpeg([...rp.flatMap(([p]) => ["-i", p]), "-filter_complex", fc, "-q:v", "3", path.join(OUT, "desert_rain_main_vs_branch.jpg")]); console.log("grid desert rain");
  }
  process.exit(0);
}
