// d183 proofs on any checkout (DIR, default this one; the committed built bundle is served as is). Not part of CI. Settings panel hidden.
//   uni    全景模式 rain/snow/hail in every yard (SCENES), desktop 960x540 and phone portrait 390x844: precipitation pixels (moving between
//          two frames 0.4 s apart and standing out of their 9x9 neighbourhood) per column band and row band (8 each) -> OUT/<TAG>uni.json
//   top    场景模式 rain/snow/hail in every yard, phone portrait and desktop: the same pixels per row band; top = share in the top 6 % of rows
//          over the share in rows 10-40 % (about 1 when the weather falls from above the frame) -> OUT/<TAG>top.json
//   light  every yard in sun, moderate rain, snow and hail, day and night: mean luminance and saturation of the frame -> OUT/<TAG>light.json
//   load   the desert opened cold (phone: iPhone 13 emulation, 4x CPU throttle; desktop 1280x720) and switched to from the jp yard:
//          time to first drawn frame, to the scene ready and to the models done, long tasks (count, total, longest), bytes -> OUT/<TAG>load.json
//   perf   JS ms per frame, every yard x rain/snow/hail x scene/full, ROUNDS rounds alternating DIR and BASE (main), one browser at a
//          time, trimmed median (highest and lowest of each case dropped) -> OUT/perf.json  (MOBILE=1: iPhone 13 emulation)
//   grid   (no browser) comparison sheets from OUT/main_* and OUT/new_*
// Usage: node tools/e2e/d183-proof.mjs <mode[,mode]>   (OUT=/tmp/d183 DIR=<checkout> TAG=new_ BASE=<main checkout>)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {execFile} from "node:child_process";
import {fileURLToPath} from "node:url";
import puppeteer, {KnownDevices} from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.DIR || path.join(HERE, "../.."));
const OUT = process.env.OUT || "/tmp/d183", TAG = process.env.TAG ?? "new_";
const SCENES = (process.env.SCENES || "def,jp,cn,kr,eu,sea,desert").split(",");
const WXS = (process.env.WXS || "rain,snow,hail").split(",");
const WHICH = process.argv[2] || "uni", want = k => WHICH.split(",").includes(k);
fs.mkdirSync(OUT, {recursive: true});
const FONT = "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ffmpeg = args => new Promise((res, rej) => execFile("ffmpeg", ["-y", "-loglevel", "error", ...args], {maxBuffer: 1e8}, (e, _o, se) => e ? rej(new Error(String(se).slice(-500))) : res()));
const raw = (f, fmt) => new Promise((res, rej) => execFile("ffmpeg", ["-loglevel", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", fmt, "-"], {encoding: "buffer", maxBuffer: 2e8}, (e, o) => e ? rej(e) : res(o)));
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--disable-gpu-watchdog"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wasm": "application/wasm", ".bin": "application/octet-stream"};
const NAMES = {def: "默认小院", jp: "日式庭院", cn: "中式小院", kr: "韩式小院", eu: "欧式小院", sea: "空中海洋", desert: "沙漠绿洲"};
const WXN = {sun: "晴", rain: "中雨", snow: "雪", hail: "冰雹"};
const VIEWS = {desk: {w: 960, h: 540, mob: false}, phone: {w: 390, h: 844, mob: true}};
const PHONE_UA = KnownDevices["iPhone 13"].userAgent;

const serve = root => new Promise(r => { const s = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": WHICH === "load" ? "max-age=600" : "no-store"}); fs.createReadStream(f).pipe(res); });
  s.listen(0, "127.0.0.1", () => r({s, url: `http://127.0.0.1:${s.address().port}`})); });
const launch = () => puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 3600000, args: ARGS});
const hidePanel = page => page.evaluate(() => { document.body.classList.add("col", "snc"); for (const s of [".t", "#fab", "#sbtn", "#tp", "#ld", ".p"]) { const n = document.querySelector(s); if (n) n.style.display = "none"; } });
async function view(page, v) {
  if (v.mob) { await page.setUserAgent(PHONE_UA); await page.setViewport({width: v.w, height: v.h, deviceScaleFactor: 1, isMobile: true, hasTouch: true}); }
  else await page.setViewport({width: v.w, height: v.h, deviceScaleFactor: 1});
}
const ready = (page, yard) => yard === "desert"
  ? page.waitForFunction(() => window.__ready && window.__desReady && window.__desQA && window.__desQA().ready, {timeout: 900000, polling: 500})
  : page.waitForFunction(() => window.__ready, {timeout: 300000, polling: 300});
async function open(browser, url, yard, v) {
  const page = await browser.newPage();
  page.on("pageerror", e => console.log("PAGEERR", String(e).slice(0, 300)));
  await view(page, v);
  await page.goto(`${url}/${yard === "def" ? "" : yard + "/"}?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 120000});
  await ready(page, yard);
  if (yard !== "desert") await page.evaluate(y => window.__style && window.__style(y), yard);
  await hidePanel(page); await sleep(800);
  return page;
}
const frames = (page, n) => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
/* w: sun | rain | snow | hail; night: bool */
/* short: perf only needs the weather on (both builds get the same); the proofs let it settle */
const setWx = (page, yard, w, night, short = false) => page.evaluate((yard, w, night, short) => {
  const wx = {sun: "sun", rain: "mrain", snow: "snow", hail: "hail"}[w];
  if (yard === "desert") { const q = window.__desQA(); q.freeze(false); window.__set({mode: "manual", weather: wx, snowLv: 2, ct: w === "sun" ? "clear" : "overcast", wind: .35}); q.tod(night ? "night" : "day"); q.sim(short ? 6 : w === "snow" ? 120 : 40); }
  else { window.__set({mode: "manual", season: w === "snow" ? 3 : 1, weather: wx, snowLv: 2, wind: .35, night: !!night}); window.__warp(short ? 3 : 10); }
}, yard, w, night, short);
const setMode = (page, full) => page.evaluate(full => { window.__wxMode && window.__wxMode(full); }, full);

/* precipitation pixels: changed by more than 12 grey levels in 0.4 s and more than 10 off the 9x9 mean in either frame */
async function precip(page, base, W, H) {
  const a = base + ".png", b = base + "_b.png";
  await frames(page, 3); await sleep(60); await page.screenshot({path: a}); await sleep(400); await page.screenshot({path: b});
  const [A, B] = [await raw(a, "gray"), await raw(b, "gray")];
  const integ = G => { const I = new Float64Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let r = 0; for (let x = 0; x < W; x++) { r += G[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + r; } } return I; };
  const IA = integ(A), IB = integ(B), box = (I, x, y) => I[(y + 5) * (W + 1) + x + 5] - I[(y - 4) * (W + 1) + x + 5] - I[(y + 5) * (W + 1) + x - 4] + I[(y - 4) * (W + 1) + x - 4];
  const NB = 8, col = new Float64Array(NB), coln = new Float64Array(NB), row = new Float64Array(NB), rown = new Float64Array(NB);
  let all = 0, n = 0, top = 0, topn = 0, mid = 0, midn = 0, edge = 0, edgen = 0;
  for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
    const i = y * W + x, m = Math.abs(A[i] - B[i]) > 12 && (Math.abs(A[i] - box(IA, x, y) / 81) > 10 || Math.abs(B[i] - box(IB, x, y) / 81) > 10) ? 1 : 0;
    const cx = Math.min(NB - 1, Math.floor(x / W * NB)), ry = Math.min(NB - 1, Math.floor(y / H * NB));
    col[cx] += m; coln[cx]++; row[ry] += m; rown[ry]++; all += m; n++;
    if (y < H * .06) { top += m; topn++; } else if (y >= H * .1 && y < H * .4) { mid += m; midn++; }
    if (x < W * .12 || x >= W * .88) { edge += m; edgen++; } }
  const pc = (k, nn) => +(k / nn * 100).toFixed(3), C = [...col].map((k, i) => pc(k, coln[i])), R = [...row].map((k, i) => pc(k, rown[i]));
  const cv = v => { const mu = v.reduce((s, x) => s + x, 0) / v.length; return +(Math.sqrt(v.reduce((s, x) => s + (x - mu) ** 2, 0) / v.length) / Math.max(mu, 1e-6)).toFixed(3); };
  const mm = v => +(Math.min(...v) / Math.max(Math.max(...v), 1e-6)).toFixed(3);
  fs.unlinkSync(b);
  return {all: pc(all, n), edgeCols: pc(edge, edgen), cols: C, rows: R, colCV: cv(C), rowCV: cv(R), colMinMax: mm(C), rowMinMax: mm(R),
    top6: pc(top, topn), rows10_40: pc(mid, midn), topRatio: +(top / topn / Math.max(mid / midn, 1e-6)).toFixed(3)};
}
async function lum(f) {
  /* chroma: max-min of the sRGB channels over 255 (how colourful, independent of how dark) */
  const P = await raw(f, "rgb24"); let L = 0, S = 0, K = 0; const n = P.length / 3;
  for (let i = 0; i < n; i++) { const r = P[i * 3], g = P[i * 3 + 1], b = P[i * 3 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); L += .2126 * r + .7152 * g + .0722 * b; S += mx ? (mx - mn) / mx : 0; K += (mx - mn) / 255; }
  return {meanL: +(L / n).toFixed(2), meanSat: +(S / n).toFixed(4), meanChroma: +(K / n).toFixed(4)};
}

if (WHICH !== "grid") {
  const {s, url} = await serve(ROOT);
  for (const [mode, key, full] of [["uni", "uni", true], ["top", "top", false]]) if (want(mode)) {
    const jf = path.join(OUT, `${TAG}${key}.json`), res = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf)) : {};
    for (const vn of (process.env.VIEWSET || "phone,desk").split(",")) { const v = VIEWS[vn], browser = await launch();
      for (const yard of SCENES) { const page = await open(browser, url, yard, v); await setMode(page, full);
        for (const w of WXS) { await setWx(page, yard, w, false); await setMode(page, full); if (yard === "desert") await page.evaluate(() => window.__desQA().step(2, 1 / 30));
          const m = await precip(page, path.join(OUT, `${TAG}${key}_${vn}_${yard}_${w}`), v.w, v.h); res[`${vn}_${yard}_${w}`] = m;
          console.log(key, vn, yard, w, JSON.stringify({all: m.all, edge: m.edgeCols, colCV: m.colCV, rowCV: m.rowCV, top: m.topRatio})); }
        await page.close(); fs.writeFileSync(jf, JSON.stringify(res, null, 1)); }
      await browser.close(); }
  }
  if (want("light")) {
    const jf = path.join(OUT, `${TAG}light.json`), res = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf)) : {}, v = VIEWS[process.env.LV || "desk"], browser = await launch();
    for (const yard of SCENES) { const page = await open(browser, url, yard, v); await setMode(page, false);
      for (const night of [false, true]) for (const w of ["sun", "rain", "snow", "hail"]) { await setWx(page, yard, w, night);
        const f = path.join(OUT, `${TAG}light_${yard}_${night ? "night" : "day"}_${w}.png`); await frames(page, 3); await sleep(60); await page.screenshot({path: f});
        res[`${yard}_${night ? "night" : "day"}_${w}`] = await lum(f); console.log("light", yard, night ? "night" : "day", w, JSON.stringify(res[`${yard}_${night ? "night" : "day"}_${w}`])); }
      await page.close(); fs.writeFileSync(jf, JSON.stringify(res, null, 1)); }
    await browser.close();
  }
  if (want("load")) {
    const jf = path.join(OUT, `${TAG}load.json`), res = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf)) : {};
    const probe = () => { window.__lt = []; window.__cyFF = 0; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({type: "longtask", buffered: true}); } catch {}
      /* the first frame the app draws: the first rAF callback after the canvas exists and has a WebGL context */
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => raf(ts => { cb(ts); if (!window.__cyFF && document.querySelector("canvas[data-engine]")) window.__cyFF = performance.now(); }); };
    const summary = async (page, t0) => page.evaluate(t0 => { const L = window.__lt.filter(([st]) => st >= t0), R = performance.getEntriesByType("resource");
      const by = k => R.filter(r => k.test(r.name)).reduce((s, r) => s + (r.encodedBodySize || r.transferSize || 0), 0);
      return {longTasks: L.length, longTaskMs: Math.round(L.reduce((s, [, d]) => s + d, 0)), longestMs: Math.round(Math.max(0, ...L.map(([, d]) => d))),
        jsKB: Math.round(by(/\.js(\?|$)/) / 1024), glbKB: Math.round(by(/\.glb(\?|$)/) / 1024), imgKB: Math.round(by(/\.(webp|jpg|png|ktx2)(\?|$)/) / 1024)}; }, t0);
    for (const vn of (process.env.VIEWSET || "phone,desk").split(",")) for (let round = 0; round < +(process.env.LROUNDS || 1); round++) {
      const key = `${vn}${round ? "_" + round : ""}`;
      /* cold: straight to /desert/ */
      { const browser = await launch(), page = await browser.newPage();
        if (vn === "phone") { await page.emulate(KnownDevices["iPhone 13"]); await (await page.target().createCDPSession()).send("Emulation.setCPUThrottlingRate", {rate: 4}); }
        else await page.setViewport({width: 1280, height: 720, deviceScaleFactor: 1});
        await page.evaluateOnNewDocument(probe);
        await page.goto(`${url}/desert/?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000});
        await page.waitForFunction(() => window.__cyFF > 0, {timeout: 900000, polling: 100}); const ff = await page.evaluate(() => window.__cyFF);
        await page.waitForFunction(() => window.__desReady, {timeout: 900000, polling: 200}); const rdy = await page.evaluate(() => performance.now());
        await page.waitForFunction(() => window.__desProg && window.__desProg().done, {timeout: 900000, polling: 500}); const done = await page.evaluate(() => performance.now());
        await sleep(3000);
        res[`cold_${key}`] = {firstFrameMs: Math.round(ff), readyMs: Math.round(rdy), modelsDoneMs: Math.round(done), ...await summary(page, 0)};
        console.log("load cold", key, JSON.stringify(res[`cold_${key}`])); await browser.close(); }
      /* switch: jp loaded and settled, then the desert button */
      { const browser = await launch(), page = await browser.newPage();
        if (vn === "phone") { await page.emulate(KnownDevices["iPhone 13"]); await (await page.target().createCDPSession()).send("Emulation.setCPUThrottlingRate", {rate: 4}); }
        else await page.setViewport({width: 1280, height: 720, deviceScaleFactor: 1});
        await page.evaluateOnNewDocument(probe);
        await page.goto(`${url}/jp/?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000});
        await page.waitForFunction(() => window.__ready, {timeout: 600000, polling: 300}); await sleep(8000);
        const t0 = await page.evaluate(() => { const t = performance.now(); window.__sw0 = t; const b = document.querySelector('[data-y="desert"]'); b.click(); return t; });
        await page.waitForFunction(() => window.__desReady, {timeout: 900000, polling: 200}); const rdy = await page.evaluate(() => performance.now());
        await page.waitForFunction(() => window.__desProg && window.__desProg().done, {timeout: 900000, polling: 500}); const done = await page.evaluate(() => performance.now());
        await sleep(3000);
        res[`switch_${key}`] = {readyMs: Math.round(rdy - t0), modelsDoneMs: Math.round(done - t0), navigated: await page.evaluate(() => !window.__sw0), ...await summary(page, t0)};
        console.log("load switch", key, JSON.stringify(res[`switch_${key}`])); await browser.close(); }
      fs.writeFileSync(jf, JSON.stringify(res, null, 1)); }
  }
  if (want("perf")) {
    const BASE = path.resolve(process.env.BASE || "/tmp/main"), ROUNDS = +(process.env.ROUNDS || 4), SEC = +(process.env.SEC || 3), MOB = !!process.env.MOBILE;
    const jf = path.join(OUT, "perf.json"), all = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf)) : {}, dev = MOB ? "mobile" : "desktop";
    const res = all[dev] = {rounds: ROUNDS, secPerCase: SEC, warmPerCase: +(process.env.WARM || 1.5), metric: "median per-frame rAF callback ms", viewport: MOB ? "iPhone 13 (emulated)" : "640x360", gl: "swiftshader", stat: "trimmed median", cases: {}};
    const srv = {new: await serve(ROOT), main: await serve(BASE)};
    /* cases: the desert in clear, rain (scene and fullscreen), snow and hail fullscreen; kr and eu in rain and snow fullscreen. A fresh
       page per yard; eu (a ~3 min page build under swiftshader) only in the first EU_ROUNDS rounds. Each case: WARM s on screen, then SAMPLE s
       measured (the median over frames of each frame's summed callback time, so one shader-compile stall can't swamp a sample) */
    const WARM = +(process.env.WARM || 1.5), EU_ROUNDS = +(process.env.EU_ROUNDS || 2), PY = ["desert", "kr", "eu"];
    const cases = y => y === "desert" ? [["sun", false], ["rain", false], ["rain", true], ["snow", true], ["hail", true]] : [["rain", true], ["snow", true]];
    const meas2 = page => page.evaluate((warm, sec) => new Promise(r => { setTimeout(() => { window.__ft = []; window.__ftOn = true; const t0 = performance.now();
      const f = () => { if (performance.now() - t0 >= sec * 1000 && window.__ft.length >= 6) { window.__ftOn = false; const q = window.__ft.map(x => x[1]).sort((a, b) => a - b); r(q[q.length >> 1]); } else requestAnimationFrame(f); }; requestAnimationFrame(f); }, warm * 1000); }), WARM, SEC);
    for (let k = 0; k < ROUNDS; k++) for (const who of k % 2 ? ["new", "main"] : ["main", "new"]) {
      let browser = await launch(), page = null;
      /* a step that hangs past 3 min (a swiftshader GPU-process restart can leave the page stuck) costs that yard's remaining cases, not the run */
      const lim = (p, ms) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error("timeout")), ms))]);
      for (const yard of PY.filter(y => y !== "eu" || k < EU_ROUNDS)) try {
        { if (page) await lim(page.close(), 3e4); page = await browser.newPage();
          await page.evaluateOnNewDocument(() => { const raf = window.requestAnimationFrame.bind(window); window.__ft = []; window.__ftOn = false;
            window.requestAnimationFrame = cb => raf(ts => { const a = performance.now(); cb(ts); if (window.__ftOn) { const f = window.__ft, d = performance.now() - a; if (f.length && f[f.length - 1][0] === ts) f[f.length - 1][1] += d; else f.push([ts, d]); } }); });
          if (MOB) await page.emulate(KnownDevices["iPhone 13"]); else await page.setViewport({width: 640, height: 360, deviceScaleFactor: 1});
          await page.goto(`${srv[who].url}/${yard === "def" ? "" : yard + "/"}?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 120000}); await lim(ready(page, yard), 18e4);
          /* past the idle-time warm-ups (page turn, desert prefetch) of either build */
          await sleep(3000); if (yard !== "desert") await page.evaluate(y => window.__style && window.__style(y), yard); }
        for (const [w, full] of cases(yard)) { const ms = await lim((async () => { await setMode(page, full); await setWx(page, yard, w, false, true); return meas2(page); })(), 18e4), c = (res.cases[`${yard}_${w}_${full ? "full" : "scene"}`] ||= {main: [], new: []}); c[who].push(+ms.toFixed(3));
          console.log("perf", dev, k, who, yard, w, full ? "full" : "scene", ms.toFixed(2), new Date().toISOString().slice(11, 19)); }
      } catch (e) { console.log("perf", dev, k, who, yard, "skipped:", e.message, new Date().toISOString().slice(11, 19)); (res.skipped ||= []).push(`round ${k} ${who} ${yard}: ${e.message}`);
        await lim(browser.close(), 3e4).catch(() => {}); browser = await launch(); page = null; }
      await lim(browser.close(), 3e4).catch(() => {}); fs.writeFileSync(jf, JSON.stringify(all, null, 1)); }
    const tmed = a => { const s = [...a].sort((x, y) => x - y), t = s.length > 2 ? s.slice(1, -1) : s; return t.length % 2 ? t[t.length >> 1] : (t[t.length / 2 - 1] + t[t.length / 2]) / 2; };
    let worst = 0; for (const c of Object.values(res.cases)) { if (!c.main.length || !c.new.length) { c.ratio = null; continue; } c.medMain = +tmed(c.main).toFixed(3); c.medNew = +tmed(c.new).toFixed(3); c.ratio = +(c.medNew / c.medMain).toFixed(3); worst = Math.max(worst, c.ratio); }
    res.worstRatio = worst; res.limit = 1.15; res.ok = worst <= 1.15; fs.writeFileSync(jf, JSON.stringify(all, null, 1)); console.log("perf", dev, "worst ratio", worst);
  }
  if (want("perf2")) {
    /* re-runs of single cases (RECASES="kr_rain_full,desert_sun_scene"): a fresh page per sample, SETTLE s after ready so the other
       yards' idle-time warm-ups (page-turn context, desert prefetch) are over, then a warm-up case that is thrown away, then the case */
    const BASE = path.resolve(process.env.BASE || "/tmp/main"), ROUNDS = +(process.env.ROUNDS || 4), SEC = +(process.env.SEC || 3), MOB = !!process.env.MOBILE;
    const SETTLE = +(process.env.SETTLE || 10), dev = MOB ? "mobile" : "desktop", jf = path.join(OUT, "perf.json"), all = JSON.parse(fs.readFileSync(jf)), res = all[dev];
    const srv = {new: await serve(ROOT), main: await serve(BASE)}, lim = (p, ms) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error("timeout")), ms))]);
    const DRAWN = !!process.env.DRAWN;
    const meas = page => page.evaluate((sec, dr) => new Promise(r => { window.__ft = []; window.__ftOn = true; const t0 = performance.now(), L = () => window.__ft.filter(x => !dr || x[2] > 0);
      const f = () => { if (performance.now() - t0 >= sec * 1000 && L().length >= 6) { window.__ftOn = false; const q = L().map(x => x[1]).sort((a, b) => a - b); r(q[q.length >> 1]); } else requestAnimationFrame(f); }; requestAnimationFrame(f); }), SEC, DRAWN);
    const rerun = res.rerun ||= {protocol: `fresh page per sample, ${SETTLE} s settle after ready, one discarded warm-up case, then ${SEC} s measured${DRAWN ? "; median over frames that drew (DRAWN=1)" : ""}`, cases: {}};
    for (const key of process.env.RECASES.split(",")) { const [yard, w, md] = key.split("_"), full = md === "full", c = rerun.cases[key] = {main: [], new: []};
      for (let k = 0; k < ROUNDS; k++) for (const who of k % 2 ? ["new", "main"] : ["main", "new"]) for (let at = 0; at < 3; at++) {
        /* the VM can be paused for minutes (its snapshots): the wall clock jumps past the monotonic one. A sample a pause falls in
           is a failure and is taken again (up to 3 tries) */
        const drift = () => Date.now() - performance.now(), d0 = drift(); let paused = 0;
        const browser = await launch();
        /* WD s (default 360) for the whole sample, then the browser is killed and the sample recorded as skipped */
        const wd = setTimeout(() => { try { browser.process().kill("SIGKILL"); } catch {} }, +(process.env.WD || 360) * 1000);
        try { const page = await browser.newPage();
          /* DRAWN=1: each frame also counts its WebGL draw calls to the canvas itself (the default framebuffer), and frames that drew
             none there (a paced frame skipped while the GPU is a frame behind; it may still draw into a target, as main's pond
             reflection does) are left out of the median, so a build that skips frames is not credited with their lower cost */
          /* NOHOLD=1: the slow-GPU frame budget (a frame over 1 s on the GPU is followed by 3x that idle) is off in both builds (main has none) */
          if (process.env.NOHOLD) await page.evaluateOnNewDocument(() => { window.__cyNoHold = 1; });
          await page.evaluateOnNewDocument(() => { const raf = window.requestAnimationFrame.bind(window); window.__ft = []; window.__ftOn = false; window.__dc = 0;
            const P = WebGL2RenderingContext.prototype, bf = P.bindFramebuffer, fbs = new WeakMap();
            P.bindFramebuffer = function (t, fb) { if (t === this.FRAMEBUFFER || t === this.DRAW_FRAMEBUFFER) fbs.set(this, fb); return bf.apply(this, arguments); };
            for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "drawRangeElements"]) { const o = P[k]; P[k] = function () { if (!fbs.get(this)) window.__dc++; return o.apply(this, arguments); }; }
            window.requestAnimationFrame = cb => raf(ts => { const a = performance.now(), c0 = window.__dc; cb(ts); if (window.__ftOn) { const f = window.__ft, d = performance.now() - a, dc = window.__dc - c0; if (f.length && f[f.length - 1][0] === ts) { f[f.length - 1][1] += d; f[f.length - 1][2] += dc; } else f.push([ts, d, dc]); } }); });
          if (MOB) await page.emulate(KnownDevices["iPhone 13"]); else await page.setViewport({width: 640, height: 360, deviceScaleFactor: 1});
          await page.goto(`${srv[who].url}/${yard}/?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 120000}); await lim(ready(page, yard), 18e4);
          if (yard !== "desert") await page.evaluate(y => window.__style && window.__style(y), yard); await sleep(SETTLE * 1000);
          const ms = await lim((async () => { await setMode(page, !full); await setWx(page, yard, w === "sun" ? "rain" : "sun", false, true); await meas(page);
            await setMode(page, full); await setWx(page, yard, w, false, true); await sleep(1500); return meas(page); })(), 18e4);
          paused = drift() - d0;
          if (paused > 3000) { console.log("perf2", dev, key, k, who, "failed: VM paused", (paused / 1000).toFixed(0), "s, value", ms.toFixed(2), "dropped"); (rerun.paused ||= []).push(`${key} round ${k} ${who}: ${(paused / 1000).toFixed(0)} s, ${ms.toFixed(2)} dropped`); }
          else { c[who].push(+ms.toFixed(3)); console.log("perf2", dev, key, k, who, ms.toFixed(2), new Date().toISOString().slice(11, 19)); }
        } catch (e) { paused = drift() - d0; console.log("perf2", dev, key, k, who, "skipped:", e.message, paused > 3000 ? "(VM paused)" : ""); (rerun.skipped ||= []).push(`${key} round ${k} ${who}: ${e.message}`); if (paused <= 3000) paused = 1e9; }
        clearTimeout(wd); await lim(browser.close(), 3e4).catch(() => {}); try { browser.process().kill("SIGKILL"); } catch {}
        if (paused <= 3000 || paused === 1e9) break; }
      const tmed = a => { const s = [...a].sort((x, y) => x - y), t = s.length > 2 ? s.slice(1, -1) : s; return t.length % 2 ? t[t.length >> 1] : (t[t.length / 2 - 1] + t[t.length / 2]) / 2; };
      if (c.main.length && c.new.length) { c.medMain = +tmed(c.main).toFixed(3); c.medNew = +tmed(c.new).toFixed(3); c.ratio = +(c.medNew / c.medMain).toFixed(3); }
      fs.writeFileSync(jf, JSON.stringify(all, null, 1)); console.log("perf2", dev, key, "ratio", c.ratio); }
  }
  if (want("perf3")) {
    /* one yard's cases (CASES="desert_sun_scene,desert_rain_full"): per round and build a fresh page, SETTLE s after ready, one
       discarded warm-up case, then each case on the same page (weather set, 1.5 s, SEC s measured) */
    const BASE = path.resolve(process.env.BASE || "/tmp/main"), ROUNDS = +(process.env.ROUNDS || 4), SEC = +(process.env.SEC || 3), MOB = !!process.env.MOBILE;
    const SETTLE = +(process.env.SETTLE || 6), dev = MOB ? "mobile" : "desktop", jf = path.join(OUT, "perf.json"), all = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf)) : {};
    const keys = process.env.CASES.split(","), yard = keys[0].split("_")[0];
    const res = all[dev] = {rounds: ROUNDS, viewport: MOB ? "iPhone 13 (emulated)" : "640x360", metric: "median per-frame rAF callback ms",
      protocol: `fresh page per round and build, ${SETTLE} s settle after ready, one discarded warm-up case, then each case 1.5 s + ${SEC} s measured; trimmed median over rounds`, cases: {}};
    const srv = {new: await serve(ROOT), main: await serve(BASE)}, lim = (p, ms) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error("timeout")), ms))]);
    const meas = page => page.evaluate(sec => new Promise(r => { window.__ft = []; window.__ftOn = true; const t0 = performance.now();
      const f = () => { if (performance.now() - t0 >= sec * 1000 && window.__ft.length >= 6) { window.__ftOn = false; const q = window.__ft.map(x => x[1]).sort((a, b) => a - b); r(q[q.length >> 1]); } else requestAnimationFrame(f); }; requestAnimationFrame(f); }), SEC);
    for (const k of keys) res.cases[k] = {main: [], new: []};
    for (let k = 0; k < ROUNDS; k++) for (const who of k % 2 ? ["new", "main"] : ["main", "new"]) { const browser = await launch();
      try { const page = await browser.newPage();
        await page.evaluateOnNewDocument(() => { const raf = window.requestAnimationFrame.bind(window); window.__ft = []; window.__ftOn = false;
          window.requestAnimationFrame = cb => raf(ts => { const a = performance.now(); cb(ts); if (window.__ftOn) { const f = window.__ft, d = performance.now() - a; if (f.length && f[f.length - 1][0] === ts) f[f.length - 1][1] += d; else f.push([ts, d]); } }); });
        if (MOB) await page.emulate(KnownDevices["iPhone 13"]); else await page.setViewport({width: 640, height: 360, deviceScaleFactor: 1});
        await page.goto(`${srv[who].url}/${yard}/?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 120000}); await lim(ready(page, yard), 18e4);
        if (yard !== "desert") await page.evaluate(y => window.__style && window.__style(y), yard); await sleep(SETTLE * 1000);
        await lim((async () => { await setMode(page, false); await setWx(page, yard, "hail", false, true); await meas(page); })(), 18e4);
        for (const key of keys) { const [, w, md] = key.split("_");
          const ms = await lim((async () => { await setMode(page, md === "full"); await setWx(page, yard, w, false, true); await sleep(1500); return meas(page); })(), 18e4);
          res.cases[key][who].push(+ms.toFixed(3)); console.log("perf3", dev, key, k, who, ms.toFixed(2), new Date().toISOString().slice(11, 19)); }
      } catch (e) { console.log("perf3", dev, k, who, "skipped:", e.message); (res.skipped ||= []).push(`round ${k} ${who}: ${e.message}`); }
      await lim(browser.close(), 3e4).catch(() => {}); fs.writeFileSync(jf, JSON.stringify(all, null, 1)); }
    const tmed = a => { const s = [...a].sort((x, y) => x - y), t = s.length > 2 ? s.slice(1, -1) : s; return t.length % 2 ? t[t.length >> 1] : (t[t.length / 2 - 1] + t[t.length / 2]) / 2; };
    let worst = 0; for (const c of Object.values(res.cases)) if (c.main.length && c.new.length) { c.medMain = +tmed(c.main).toFixed(3); c.medNew = +tmed(c.new).toFixed(3); c.ratio = +(c.medNew / c.medMain).toFixed(3); worst = Math.max(worst, c.ratio); }
    res.worstRatio = worst; res.limit = 1.15; res.ok = worst <= 1.15; fs.writeFileSync(jf, JSON.stringify(all, null, 1)); console.log("perf3", dev, "worst ratio", worst);
  }
  s.close(); process.exit(0);
}

/* grid */
const P = f => path.join(OUT, f), has = fs.existsSync, lab = (t, sz) => `drawtext=fontfile=${FONT}:text='${t}':x=10:y=8:fontsize=${sz}:fontcolor=white:borderw=2:bordercolor=black`;
const sheet = async (rows, out, w) => {
  const ins = rows.flat().map(([f]) => f); if (!ins.every(has)) { console.log("skip", out, ins.filter(f => !has(f)).slice(0, 3)); return; }
  const cols = rows[0].length;
  const fc = rows.flat().map(([, t], i) => `[${i}:v]scale=${w}:-2,${lab(t, Math.max(12, Math.round(w / 24)))}[c${i}]`).join(";") + ";" +
    rows.map((r, j) => `${r.map((_, i) => `[c${j * cols + i}]`).join("")}hstack=inputs=${cols}[r${j}]`).join(";") + ";" +
    (rows.length > 1 ? `${rows.map((_, j) => `[r${j}]`).join("")}vstack=inputs=${rows.length}` : "[r0]null");
  await ffmpeg([...ins.flatMap(f => ["-i", f]), "-filter_complex", fc, "-q:v", "3", P(out)]); console.log("grid", out);
};
const B = b => b === "main" ? "main" : "本分支";
for (const vn of ["phone", "desk"]) for (const w of WXS) {
  await sheet([SCENES.map(y => [P(`main_uni_${vn}_${y}_${w}.png`), `main ${NAMES[y]} ${WXN[w]} 全景`]), SCENES.map(y => [P(`new_uni_${vn}_${y}_${w}.png`), `${B("new")} ${NAMES[y]} ${WXN[w]} 全景`])], `uni_${vn}_${w}.jpg`, vn === "phone" ? 260 : 420);
  await sheet([SCENES.map(y => [P(`main_top_${vn}_${y}_${w}.png`), `main ${NAMES[y]} ${WXN[w]} 场景`]), SCENES.map(y => [P(`new_top_${vn}_${y}_${w}.png`), `${B("new")} ${NAMES[y]} ${WXN[w]} 场景`])], `top_${vn}_${w}.jpg`, vn === "phone" ? 260 : 420);
}
for (const t of ["day", "night"]) await sheet(SCENES.map(y => ["rain", "snow", "hail"].flatMap(w => ["main", "new"].map(b => [P(`${b}_light_${y}_${t}_${w}.png`), `${B(b)} ${NAMES[y]} ${WXN[w]} ${t === "day" ? "白天" : "夜"}`]))), `light_${t}.jpg`, 360);
process.exit(0);
