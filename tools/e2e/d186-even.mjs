// d186 fullscreen weather evenness and flake size, on any checkout (DIR, default this one). Not part of CI. Settings panel hidden.
//   Each case: the yard in 全景模式 with the weather set (WX: rain = 中雨, snowN = snow level N, hail), the page clock frozen (FREEZE=1) so
//   the scene does not move between shots; the same frame with the screen weather layer drawn and not drawn, |grey diff| > 10 (and steady
//   between the two off frames) = weather pixels. cv12: CV of those pixels over a 3x4 grid of 12 cells (cv12f per frame set), cover %,
//   colCV / edge over 8 column bands (colCVf per frame set), blob size median / p90 (px). NSETS frame sets.
// Usage: FREEZE=1 NSETS=2 PLAN='[["jp",["rain"]],["desert",["snow1","hail"]]]' VIEWSET=desk,phone WOUT=/tmp/u186/x.json node tools/e2e/d186-even.mjs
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
const VIEWS = {desk: {w: 1280, h: 720, mob: false}, phone: {w: 390, h: 844, mob: true}};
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
const setWx = (page, yard, w, night, short = false) => page.evaluate((yard, w, night, short) => {
  const lv = +(w.slice(4) || 2); w = w.replace(/\d$/, ""); const wx = {sun: "sun", rain: "mrain", snow: "snow", hail: "hail"}[w];
  if (yard === "desert") { const q = window.__desQA(); q.freeze(false); window.__set({mode: "manual", weather: wx, snowLv: lv, ct: w === "sun" ? "clear" : "overcast", wind: .35}); q.tod(night ? "night" : "day"); q.sim(short ? 6 : w === "snow" ? 120 : 40); }
  else { window.__set({mode: "manual", season: w === "snow" ? 3 : 1, weather: wx, snowLv: lv, wind: .35, night: !!night}); window.__warp(short ? 3 : 10); }
}, yard, w, night, short);
const setMode = (page, full) => page.evaluate(full => { window.__wxMode && window.__wxMode(full); }, full);




/* weather pixels: the same frame with the screen weather layer drawn and not drawn (layers), |diff| > 10 grey */
const wxShot = async (pg, base, W, H) => { const out = {cols: new Float64Array(8), g: new Float64Array(12), gf: [], n: 0, blobs: []};
  const NS = +(process.env.NSETS || 3), FZ = process.env.FREEZE === "1";
  for (let k = 0; k < NS; k++) { if (FZ) { await pg.evaluate(() => { const p = performance.now.bind(performance), t = p(), d = Date.now(); window.__pn0 = window.__pn0 || p; window.__dn0 = window.__dn0 || Date.now; performance.now = () => t; Date.now = () => d; }); await frames(pg, 2); }
    await pg.evaluate(() => window.__C().Jt.children.filter(c => c.renderOrder === 6).forEach(c => { c.layers.enable(0); c.layers.enable(2); c.layers.enable(3); }));
    await frames(pg, 2); await pg.screenshot({path: base + "a.png"});
    await pg.evaluate(() => { window.__C().Jt.children.filter(c => c.renderOrder === 6).forEach(c => c.layers.disableAll()); });
    await frames(pg, 1); await pg.screenshot({path: base + "b.png"}); await frames(pg, 1); await pg.screenshot({path: base + "c.png"});
    const A = await raw(base + "a.png", "gray"), B = await raw(base + "b.png", "gray"), Cc = await raw(base + "c.png", "gray"), M = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (Math.abs(A[i] - B[i]) > 10 && Math.abs(B[i] - Cc[i]) <= 4) { M[i] = 1; out.cols[Math.min(7, Math.floor((i % W) / W * 8))]++; out.g[Math.min(2, Math.floor(i / W / H * 3)) * 4 + Math.min(3, Math.floor((i % W) / W * 4))]++; out.n++; }
    { const g = [...out.g], d = out.gf.reduce((a, x) => a.map((v, i) => v - x[i]), g); out.gf.push(g); } out.cf = out.cf || []; out.cf.push([...out.cols]);
    const st = []; for (let i = 0; i < W * H; i++) if (M[i] === 1) { let a = 0; st.push(i); M[i] = 2; while (st.length) { const j = st.pop(); a++; const x = j % W;
      for (const q of [j - 1, j + 1, j - W, j + W]) if (q >= 0 && q < W * H && M[q] === 1 && Math.abs((q % W) - x) <= 1) { M[q] = 2; st.push(q); } } if (a >= 2) out.blobs.push(a); }
    if (FZ) await pg.evaluate(() => { performance.now = window.__pn0; Date.now = window.__dn0; });
    await sleep(1500); }
  await pg.evaluate(() => window.__C().Jt.children.filter(c => c.renderOrder === 6).forEach(c => { c.layers.enable(0); c.layers.enable(2); c.layers.enable(3); }));
  const C = [...out.cols].map(v => v / (W * H / 8) / NS * 100), mu = C.reduce((s, v) => s + v, 0) / 8, cv = Math.sqrt(C.reduce((s, v) => s + (v - mu) ** 2, 0) / 8) / mu;
  const cvf = a => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length) / m; };
  const fr = out.gf.map((g, k) => k ? g.map((v, i) => v - out.gf[k - 1][i]) : g);
  const b = out.blobs.sort((x, y) => x - y);
  const colf = out.cf.map((c, k) => k ? c.map((v, i) => v - out.cf[k - 1][i]) : c);
  return {colCVf: colf.map(f => +cvf(f).toFixed(3)), cv12: +cvf([...out.g]).toFixed(3), cv12f: fr.map(f => +cvf(f).toFixed(3)), g12: [...out.g].map(v => Math.round(v / NS)), cover: +mu.toFixed(2), colCV: +cv.toFixed(3), edge: +(((C[0] + C[7]) / 2) / mu).toFixed(2), cols: C.map(v => +v.toFixed(1)), blobMed: b[b.length >> 1] || 0, blobP90: b[Math.floor(b.length * .9)] || 0, nBlobs: Math.round(b.length / NS)}; };
const PLAN = JSON.parse(process.env.PLAN || '[["def",["snow"]],["kr",["snow","rain","hail"]],["jp",["rain"]],["desert",["snow","hail"]]]');
const {s: sv, url: u} = await serve(ROOT); const br = await launch(); const res = {};
for (const vn of (process.env.VIEWSET || "desk,phone").split(",")) { const v = VIEWS[vn];
for (const [y, ws] of PLAN) { const pg = await open(br, u, y, v); await setMode(pg, true);
  for (const w of ws) { await setWx(pg, y, w, false); await setMode(pg, true); if (y === "desert") await pg.evaluate(() => window.__desQA().step(2, 1 / 30));
    for (const dt of (process.env.DTS || "1,0").split(",")) { await pg.evaluate(dt => window.__C().Jt.children.filter(c => c.renderOrder === 6).forEach(c => c.material.depthTest = dt === "1"), dt);
      const r = await wxShot(pg, `/tmp/u186/w_${vn}_${y}_${w}_${dt}`, v.w, v.h); res[`${vn}_${y}_${w}_dt${dt}`] = r; console.log(vn, y, w, "depthTest", dt, JSON.stringify(r)); } }
  await pg.close(); fs.writeFileSync(process.env.WOUT || "/tmp/u186/wx.json", JSON.stringify(res, null, 1)); } }
await br.close(); process.exit(0);
