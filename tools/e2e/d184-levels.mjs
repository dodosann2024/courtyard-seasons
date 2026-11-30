// d184 weather levels: every scene (SCENES) x every rain / snow / hail variant, scene mode (场景模式) and fullscreen (全景模式), desktop
// 960x540 (SMALL=1: 640x360, for the heavy yards). Per shot: the moving precipitation pixels (two frames 0.4 s apart, as in d183-proof uni) and, fullscreen, the particles the
// screen layer draws (its draw range). One sheet per scene -> OUT/levels_<scene>.jpg, numbers -> OUT/levels.json. Not part of CI.
// Usage: OUT=/tmp/d184lv node tools/e2e/d184-levels.mjs   (DIR=<checkout> SCENES=desert,def,...)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {execFile} from "node:child_process";
import {fileURLToPath} from "node:url";
import puppeteer, {KnownDevices} from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.DIR || path.join(HERE, "../.."));
const OUT = process.env.OUT || "/tmp/d184lv", TAG = process.env.TAG ?? "new_";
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

const LV = y => y === "desert"
  ? [["rain", "lrain", "小阵雨"], ["rain", "mrain", "阵雨"], ["rain", "hrain", "强阵雨"], ["rain", "storm", "雷暴"],
     ["snow", 1, "霜冻"], ["snow", 2, "薄雪"], ["snow", 3, "小雪"], ["hail", 1, "冰雹"], ["hail", 2, "冰雹夹雨"]]
  : [["rain", "lrain", "小雨"], ["rain", "mrain", "中雨"], ["rain", "hrain", "大雨"], ["rain", "storm", "雷雨"],
     ["snow", 1, "小雪"], ["snow", 2, "中雪"], ["snow", 3, "大雪"], ["snow", 4, "暴雪"], ["hail", 1, "冰雹"]];
const setLv = (page, y, [k, v]) => page.evaluate((y, k, v, warp) => {
  const o = {mode: "manual", wind: .35, night: false, weather: k === "rain" ? v : k};
  if (k === "snow") o.snowLv = v; if (k === "hail") o.hailLv = v;
  if (y === "desert") { const q = window.__desQA(); q.freeze(false); window.__set({...o, ct: "overcast"}); q.tod("day"); q.sim(k === "hail" ? 40 : 25); }
  /* a season change repaints the ground for a while: let it finish so it is not counted as falling weather */
  else { const ss = k === "snow" ? 3 : 1, ch = window.__cel && window.__set && window.__lvS !== ss; window.__lvS = ss; window.__set({...o, season: ss}); window.__warp(warp + (ch ? 40 : 0)); }
}, y, k, v, +(process.env.WARP || 12));
const drawn = page => page.evaluate(() => { const o = window.__C().Jt.children.filter(c => c.renderOrder === 6 && c.parent);
  return o.reduce((s, c) => s + (c.visible ? (c.isPoints ? c.geometry.drawRange.count : c.geometry.drawRange.count / 6) : 0), 0); });

/* the sheet: a row per variant, scene mode | fullscreen, 640x360 tiles */
async function sheet(y, rows) { const parts = [];
  for (const [lv, r] of rows) for (const full of [false, true]) { const f = path.join(OUT, `lv_${y}_${lv[0]}${lv[1]}_${full ? "full" : "scene"}`), q = full ? r.full : r.scene;
    const t = `${NAMES[y]} ${lv[2]} ${full ? "全景" : "场景"}   precip px ${q.px}%${full ? "   particles " + q.particles : ""}`;
    await ffmpeg(["-i", f + ".png", "-vf", `scale=640:360,drawtext=fontfile=${FONT}:expansion=none:text='${t}':x=10:y=10:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=5`, f + "_t.png"]); parts.push(f + "_t.png"); }
  await ffmpeg([...parts.flatMap(p => ["-i", p]), "-filter_complex", `${parts.map((_, i) => `[${i}]`).join("")}xstack=inputs=${parts.length}:layout=${parts.map((_, i) => `${(i % 2) * 640}_${Math.floor(i / 2) * 360}`).join("|")}`, "-q:v", "4", path.join(OUT, `levels_${y}.jpg`)]);
  console.log("sheet", y, rows.length, "rows"); }
if (process.env.SHEET) { const res = JSON.parse(fs.readFileSync(path.join(OUT, "levels.json")));
  for (const y of SCENES) { const rows = LV(y).filter(lv => res[`${y}_${lv[0]}_${lv[1]}`]).map(lv => [lv, res[`${y}_${lv[0]}_${lv[1]}`]]); if (rows.length) await sheet(y, rows); }
  process.exit(0); }
const jf = path.join(OUT, "levels.json"), res = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf)) : {};
const {s, url} = await serve(ROOT), browser = await launch(), v = process.env.SMALL ? {w: 640, h: 360, mob: false} : VIEWS.desk;
for (const y of SCENES) { const page = await open(browser, url, y, v), rows = [];
  for (const lv of LV(y)) { if (res[`${y}_${lv[0]}_${lv[1]}`]) { rows.push([lv, res[`${y}_${lv[0]}_${lv[1]}`]]); continue; }
    const t0 = Date.now(); await setLv(page, y, lv); console.log("set", ((Date.now() - t0) / 1e3).toFixed(0), "s"); const r = {};
    for (const full of [false, true]) { await setMode(page, full); if (y === "desert") await page.evaluate(() => window.__desQA().step(3, 1 / 30)); else await page.evaluate(() => window.__warp(1));
      const base = path.join(OUT, `lv_${y}_${lv[0]}${lv[1]}_${full ? "full" : "scene"}`), m = await precip(page, base, v.w, v.h);
      r[full ? "full" : "scene"] = {px: m.all, edge: m.edgeCols, colCV: m.colCV, ...(full ? {particles: await drawn(page)} : {})}; }
    res[`${y}_${lv[0]}_${lv[1]}`] = {name: lv[2], ...r}; rows.push([lv, r]);
    console.log(y, lv[0], lv[1], JSON.stringify(r)); fs.writeFileSync(jf, JSON.stringify(res, null, 1)); }
  await page.close(); await sheet(y, rows); }
await browser.close(); s.close(); process.exit(0);
