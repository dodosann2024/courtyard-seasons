// d182 proofs (weather 场景模式 / 全景模式 in every yard, desert wet-sand breakup, night steam, hail, snow contrast), on any checkout
// (DIR, default this one; the committed built bundle is served as is). Not part of CI. Settings panel hidden in every shot.
//   matrix  every yard (SCENES) x rain/snow/hail x scene/full: OUT/<TAG><yard>_<wx>_<md>.png and, per shot, the share of pixels that move
//           between two frames (precipitation) over the whole frame and in the frame border (top 18 % and the outer 12 % left and right,
//           where the island never is) -> OUT/<TAG>matrix.json
//   toggle  jp in rain: scene, click 天气 button, fullscreen (no reload), reload (mode survives), click back -> OUT/<TAG>toggle_*.png + toggle.json
//   desert  wind .5/.7/.8/1 default camera + dark-rim share; frozen-lake steam at night; hail day/night close-ups; snow flakes on/off |ΔL|
//   grid    (no browser) the comparison sheets from OUT/main_* and OUT/new_*
// Usage: node tools/e2e/d182-proof.mjs <mode[,mode]>   (OUT=/tmp/d182 DIR=<checkout> TAG=new_)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {execFile} from "node:child_process";
import {fileURLToPath} from "node:url";
import puppeteer from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.DIR || path.join(HERE, "../.."));
const OUT = process.env.OUT || "/tmp/d182", TAG = process.env.TAG ?? "new_";
const SCENES = (process.env.SCENES || "def,jp,cn,kr,eu,sea,desert").split(",");
const WHICH = process.argv[2] || "matrix", want = k => WHICH.split(",").includes(k);
const W = +(process.env.VW || 960), H = +(process.env.VH || 540);
fs.mkdirSync(OUT, {recursive: true});
const FONT = "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc";
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ffmpeg = args => new Promise((res, rej) => execFile("ffmpeg", ["-y", "-loglevel", "error", ...args], {maxBuffer: 1e8}, (e, _o, se) => e ? rej(new Error(String(se).slice(-500))) : res()));
const gray = f => new Promise((res, rej) => execFile("ffmpeg", ["-loglevel", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "gray", "-"], {encoding: "buffer", maxBuffer: 1e8}, (e, o) => e ? rej(e) : res(o)));
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wasm": "application/wasm", ".bin": "application/octet-stream"};
const NAMES = {def: "默认小院", jp: "日式庭院", cn: "中式小院", kr: "韩式小院", eu: "欧式小院", sea: "空中海洋", desert: "沙漠绿洲"};
const WXN = {rain: "中雨", snow: "雪", hail: "冰雹"}, MDN = {scene: "场景模式", full: "全景模式"};
const lab = (t, s = 24) => `drawtext=fontfile=${FONT}:text='${t}':x=12:y=10:fontsize=${s}:fontcolor=white:borderw=2:bordercolor=black`;

const serve = root => new Promise(r => { const s = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-store"}); fs.createReadStream(f).pipe(res); });
  s.listen(0, "127.0.0.1", () => r({s, url: `http://127.0.0.1:${s.address().port}`})); });
const hidePanel = page => page.evaluate(() => { document.body.classList.add("col", "snc"); for (const s of [".t", "#fab", "#sbtn", "#tp", "#ld", ".p"]) { const n = document.querySelector(s); if (n) n.style.display = "none"; } });
async function open(browser, url, yard) {
  const page = await browser.newPage();
  page.on("pageerror", e => console.log("PAGEERR", String(e).slice(0, 300)));
  await page.setViewport({width: W, height: H, deviceScaleFactor: 1});
  await page.goto(`${url}/${yard === "def" ? "" : yard + "/"}?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 120000});
  if (yard === "desert") await page.waitForFunction(() => window.__ready && window.__desReady && window.__desQA && window.__desQA().ready, {timeout: 900000, polling: 500});
  else { await page.waitForFunction(() => window.__ready, {timeout: 300000, polling: 300}); await page.evaluate(y => window.__style && window.__style(y), yard); }
  await hidePanel(page); await sleep(1000);
  return page;
}
const frames = (page, n) => page.evaluate(n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const setWx = (page, yard, w) => page.evaluate((yard, w) => {
  const wx = w === "snow" ? "snow" : w === "hail" ? "hail" : "mrain";
  if (yard === "desert") { const q = window.__desQA(); q.freeze(true); window.__set({mode: "manual", weather: wx, snowLv: 2, ct: "overcast", wind: .35}); q.tod("day"); q.sim(w === "snow" ? 150 : 40); }
  else { window.__set({mode: "manual", season: w === "snow" ? 3 : 1, weather: wx, snowLv: 2, wind: .35, night: false}); window.__warp(8); }
}, yard, w);
const setMode = (page, yard, md) => page.evaluate((yard, md) => { window.__wxMode && window.__wxMode(md === "full"); if (yard === "desert") window.__desQA().step(2, 1 / 30); }, yard, md);
/* precipitation pixels in one frame: pixels that stand out from the mean of their 9x9 neighbourhood by more than 10 levels (streaks and
   flakes; the sky's clouds are smooth), over the whole frame and in the frame border (top 18 % and the outer 12 % left and right, where
   the island never is) */
async function motion(page, yard, base) {
  const a = base + ".png"; await frames(page, 3); await sleep(60); await page.screenshot({path: a});
  const G = await gray(a), I = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) { let r = 0; for (let x = 0; x < W; x++) { r += G[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + r; } }
  let all = 0, n = 0, bd = 0, bn = 0;
  for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
    const s = I[(y + 5) * (W + 1) + x + 5] - I[(y - 4) * (W + 1) + x + 5] - I[(y + 5) * (W + 1) + x - 4] + I[(y - 4) * (W + 1) + x - 4], m = Math.abs(G[y * W + x] - s / 81) > 10;
    n++; if (m) all++; if (y < H * .18 || x < W * .12 || x >= W * .88) { bn++; if (m) bd++; } }
  return {precip: +(all / n).toFixed(4), border: +(bd / bn).toFixed(4)};
}

if (WHICH !== "grid") {
  const {s, url} = await serve(ROOT);
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 3600000,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"]});
  if (want("matrix")) {
    const jf = path.join(OUT, process.env.MJ || `${TAG}matrix.json`), res = fs.existsSync(jf) ? JSON.parse(fs.readFileSync(jf)) : {};
    for (const yard of SCENES) { const page = await open(browser, url, yard);
      for (const w of (process.env.WX || "rain,snow").split(",")) { await setWx(page, yard, w);
        for (const md of ["scene", "full"]) { await setMode(page, yard, md); await sleep(300);
          const m = await motion(page, yard, path.join(OUT, `${TAG}${yard}_${w}_${md}`)); res[`${yard}_${w}_${md}`] = m; console.log(yard, w, md, JSON.stringify(m)); } }
      await page.close(); fs.writeFileSync(jf, JSON.stringify(res, null, 1)); }
  }
  if (want("toggle")) {
    const page = await open(browser, url, "jp"), r = {};
    await page.evaluate(() => { window.__wxMode && window.__wxMode(false); });
    await setWx(page, "jp", "rain");
    const st = () => page.evaluate(() => ({full: !!(window.__wx && window.__wx.full), btn: (document.querySelector("#wxm") || {}).textContent, ls: localStorage.getItem("cyWx")}));
    r.scene = {...await st(), ...await motion(page, "jp", path.join(OUT, `${TAG}toggle_1_scene`))};
    await page.evaluate(() => document.querySelector("#wxm").click());
    r.clickFull = {...await st(), ...await motion(page, "jp", path.join(OUT, `${TAG}toggle_2_click_full`))};
    await page.reload({waitUntil: "domcontentloaded", timeout: 300000}); await page.waitForFunction(() => window.__ready, {timeout: 300000, polling: 300}); await hidePanel(page); await sleep(800);
    await setWx(page, "jp", "rain");
    r.reloadFull = {...await st(), ...await motion(page, "jp", path.join(OUT, `${TAG}toggle_3_reload_full`))};
    await page.evaluate(() => document.querySelector("#wxm").click());
    r.clickScene = {...await st(), ...await motion(page, "jp", path.join(OUT, `${TAG}toggle_4_click_scene`))};
    console.log(JSON.stringify(r)); fs.writeFileSync(path.join(OUT, `${TAG}toggle.json`), JSON.stringify(r, null, 1)); await page.close();
  }
  if (want("desert")) {
    const page = await open(browser, url, "desert"), E = (f, ...a) => page.evaluate(f, ...a), r = {};
    const shot = async f => { await frames(page, 4); await sleep(80); await page.screenshot({path: f}); console.log("shot", f); return f; };
    const defCam = () => E(() => { const C = window.__C(); C.De.position.set(-4.16, 11.13, 19.58); C.Ce.target.set(0, 0, 0); C.Ce.update(); C.De.lookAt(0, 0, 0); });
    const reset = () => E(() => { const q = window.__desQA(); q.freeze(true); window.__set({mode: "manual", weather: "sun", ct: "clear", wind: .35}); q.tod("day"); q.sim(400, .5); });
    const run = (set, sec, tod) => E(`(()=>{const q=window.__desQA();window.__set(${set});q.tod("${tod}");q.sim(${sec},${sec > 100 ? .5 : .25});})()`);
    await E(() => window.__wxMode && window.__wxMode(false));
    /* rim: the pond's shore in the default camera (crop 427x240 at 300,250): sand darker than 88 % of the crop's median */
    r.wind = {};
    for (const w of [.5, .7, .8, 1]) { await reset(); await run(`{weather:'sun',ct:'clear',wind:${w}}`, 60, "day"); await defCam();
      const f = await shot(path.join(OUT, `${TAG}wind_${String(w).replace(".", "")}.png`)), G = await gray(f), v = [];
      for (let y = 250; y < 490; y++) for (let x = 300; x < 727; x++) v.push(G[y * W + x]);
      const md = [...v].sort((a, b) => a - b)[v.length >> 1]; r.wind[w] = {median: md, darkShare: +(v.filter(x => x < md * .88).length / v.length).toFixed(4)}; console.log("wind", w, JSON.stringify(r.wind[w])); }
    /* WINDONLY=1: just the shore under wind */
    if (process.env.WINDONLY) { fs.writeFileSync(path.join(OUT, `${TAG}wind.json`), JSON.stringify(r.wind, null, 1)); process.exit(0); }
    /* frozen lake steam at night */
    await reset(); await run("{weather:'snow',snowLv:2,ct:'overcast',wind:.35}", 400, "night"); await run("{weather:'sun',ct:'clear',wind:.3}", 25, "night");
    await E(() => { const q = window.__desQA(); q.lookAt(-9, 6, 12, -2, .5, 0); q.step(2, 1 / 30); }); await shot(path.join(OUT, `${TAG}steam_night.png`));
    r.steamCol = await E(() => window.__desQA().STM.m.uniforms.uC.value.toArray().map(x => +x.toFixed(3)));
    /* hail, day and night, close */
    for (const tod of ["day", "night"]) { await reset(); await run("{weather:'hail',ct:'overcast',wind:.35}", 30, tod);
      await E(() => { const q = window.__desQA(); q.lookAt(-7, 4.5, 11, -1, 1.5, 0); q.step(2, 1 / 30); }); await shot(path.join(OUT, `${TAG}hail_${tod}.png`));
      r["hailCol_" + tod] = await E(() => window.__desQA().HLU.uCol.value.toArray().map(x => +x.toFixed(3))); }
    /* snow flakes over the white sand: same frame with the flakes on and off */
    await reset(); await run("{weather:'snow',snowLv:2,ct:'overcast',wind:.35}", 150, "day"); await defCam();
    const a = await shot(path.join(OUT, `${TAG}snowm_on.png`)); await E(() => { window.__desQA().flakes()[0].visible = false; });
    const b = await shot(path.join(OUT, `${TAG}snowm_off.png`)); const [A, B] = [await gray(a), await gray(b)];
    let white = 0, seen = 0, ds = 0, dk = 0, dsum = 0;
    for (let y = 180; y < 470; y++) for (let x = 260; x < 1040; x++) { const i = y * W + x; if (B[i] < 200) continue; white++; const d = A[i] - B[i]; if (Math.abs(d) >= 8) { seen++; ds += Math.abs(d); if (d < 0) dk++; } dsum += Math.abs(d); }
    r.snow = {whitePx: white, flakePx: seen, share: +(seen / white).toFixed(4), meanAbsDL: +(dsum / white).toFixed(3), meanAbsDLOnFlakes: +(ds / Math.max(1, seen)).toFixed(2), darkerShareOfFlakes: +(dk / Math.max(1, seen)).toFixed(3)};
    console.log(JSON.stringify(r)); fs.writeFileSync(path.join(OUT, `${TAG}desert.json`), JSON.stringify(r, null, 1)); await page.close();
  }
  /* hail pellets in the close-up: the same frozen frame with the hail layers (streaks, near box, simulated stones) on and off; pellet
     pixels change the luminance by >= 8, and their mean sRGB colour is taken from the "on" frame */
  if (want("hailm")) {
    const page = await open(browser, url, "desert"), E = (f, ...a) => page.evaluate(f, ...a), r = {};
    await E(() => window.__wxMode && window.__wxMode(false));
    for (const tod of ["day", "night"]) {
      await E(tod => { const q = window.__desQA(); q.freeze(true); window.__set({mode: "manual", weather: "sun", ct: "clear", wind: .35}); q.tod("day"); q.sim(400, .5);
        window.__set({weather: "hail", ct: "overcast", wind: .35}); q.tod(tod); q.sim(30, .25); q.lookAt(-7, 4.5, 11, -1, 1.5, 0); q.step(2, 1 / 30); }, tod);
      const on = path.join(OUT, `${TAG}hailm_${tod}_on.png`), off = path.join(OUT, `${TAG}hailm_${tod}_off.png`);
      await frames(page, 3); await sleep(80); await page.screenshot({path: on});
      await E(() => { const q = window.__desQA(); q.W.traverse(o => { if (o.material && o.material.uniforms && o.material.uniforms.uNear && o.material.uniforms.uRes) o.visible = false; }); q.HS.im.visible = false; });
      await frames(page, 3); await sleep(80); await page.screenshot({path: off});
      const rgb = f => new Promise((res, rej) => execFile("ffmpeg", ["-loglevel", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], {encoding: "buffer", maxBuffer: 1e8}, (e, o) => e ? rej(e) : res(o)));
      const [A, B] = [await rgb(on), await rgb(off)]; let n = 0, dl = 0; const c = [0, 0, 0];
      for (let i = 0; i < W * H; i++) { const la = .299 * A[i * 3] + .587 * A[i * 3 + 1] + .114 * A[i * 3 + 2], lb = .299 * B[i * 3] + .587 * B[i * 3 + 1] + .114 * B[i * 3 + 2];
        if (Math.abs(la - lb) >= 8) { n++; dl += Math.abs(la - lb); for (let k = 0; k < 3; k++) c[k] += A[i * 3 + k]; } }
      r[tod] = {pelletPx: n, share: +(n / (W * H) * 100).toFixed(3), meanAbsDL: +(dl / Math.max(1, n)).toFixed(1), meanSRGB: c.map(x => Math.round(x / Math.max(1, n)))};
      console.log("hailm", tod, JSON.stringify(r[tod])); }
    fs.writeFileSync(path.join(OUT, `${TAG}hailm.json`), JSON.stringify(r, null, 1)); await page.close();
  }
  await browser.close(); s.close(); process.exit(0);
}

/* grid */
const P = f => path.join(OUT, f), has = fs.existsSync;
/* the matrix metric from the saved stills: precipitation pixels (more than 10 levels off their 9x9 mean) in the outer 12 % left and right
   columns, full height: open sky in every yard, where scene mode keeps no weather and fullscreen mode does */
{ const res = {};
  for (const b of ["main", "new"]) for (const y of SCENES) for (const w of ["rain", "snow"]) for (const md of ["scene", "full"]) {
    const f = P(`${b}_${y}_${w}_${md}.png`); if (!has(f)) continue; const G = await gray(f), I = new Float64Array((W + 1) * (H + 1));
    for (let yy = 0; yy < H; yy++) { let r = 0; for (let x = 0; x < W; x++) { r += G[yy * W + x]; I[(yy + 1) * (W + 1) + x + 1] = I[yy * (W + 1) + x + 1] + r; } }
    let n = 0, k = 0; for (let yy = 4; yy < H - 4; yy++) for (let x = 4; x < W - 4; x++) { if (x >= W * .12 && x < W * .88) continue;
      const s = I[(yy + 5) * (W + 1) + x + 5] - I[(yy - 4) * (W + 1) + x + 5] - I[(yy + 5) * (W + 1) + x - 4] + I[(yy - 4) * (W + 1) + x - 4]; n++; if (Math.abs(G[yy * W + x] - s / 81) > 10) k++; }
    ((res[y] ||= {})[`${b}_${w}_${md}`] = +(k / n * 100).toFixed(2)); }
  for (const y in res) for (const b of ["main", "new"]) for (const w of ["rain", "snow"]) { const r = res[y], sc = r[`${b}_${w}_scene`], fu = r[`${b}_${w}_full`];
    if (sc != null && fu != null) r[`${b}_${w}_ratio`] = +(fu / Math.max(sc, .01)).toFixed(2); }
  fs.writeFileSync(P("matrix_side.json"), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res)); }
const sheet = async (rows, out, w = 480) => {
  const ins = rows.flat().map(([f]) => f);
  if (!ins.every(has)) { console.log("skip", out, ins.filter(f => !has(f))); return; }
  const cols = rows[0].length;
  const fc = rows.flat().map(([, t], i) => `[${i}:v]scale=${w}:-2,${lab(t, Math.round(w / 22))}[c${i}]`).join(";") + ";" +
    rows.map((r, j) => `${r.map((_, i) => `[c${j * cols + i}]`).join("")}hstack=inputs=${cols}[r${j}]`).join(";") + ";" +
    (rows.length > 1 ? `${rows.map((_, j) => `[r${j}]`).join("")}vstack=inputs=${rows.length}` : "[r0]null");
  await ffmpeg([...ins.flatMap(f => ["-i", f]), "-filter_complex", fc, "-q:v", "3", P(out)]); console.log("grid", out);
};
for (const w of ["rain", "snow", "hail"]) await sheet(SCENES.map(y => [["main", "scene"], ["main", "full"], ["new", "scene"], ["new", "full"]].map(([b, md]) =>
  [P(`${b}_${y}_${w}_${md}.png`), `${b === "main" ? "main" : "本分支"} · ${NAMES[y]} · ${WXN[w]} · ${MDN[md]}`])), `matrix_${w}.jpg`, 400);
await sheet([[["toggle_1_scene", "1 场景模式"], ["toggle_2_click_full", "2 点按 → 全景（未刷新）"]], [["toggle_3_reload_full", "3 刷新后仍为全景"], ["toggle_4_click_scene", "4 点按 → 场景"]]]
  .map(r => r.map(([f, t]) => [P(`new_${f}.png`), `日式庭院 · 中雨 · ${t}`])), "toggle.jpg", 800);
for (const w of ["05", "07", "08", "1"]) for (const b of ["main", "new"]) if (has(P(`${b}_wind_${w}.png`)))
  await ffmpeg(["-i", P(`${b}_wind_${w}.png`), "-vf", "crop=427:240:300:250,scale=1280:720:flags=lanczos", P(`${b}_wind_${w}_crop.png`)]);
await sheet(["05", "07", "08", "1"].map(w => [["main", ""], ["new", ""], ["main", "_crop"], ["new", "_crop"]].map(([b, c]) =>
  [P(`${b}_wind_${w}${c}.png`), `${b === "main" ? "main" : "本分支"} · 风 ${w === "05" ? "0.5" : w === "07" ? "0.7" : w === "08" ? "0.8" : "1.0"} · 默认机位${c ? " 3× 局部" : ""}`])), "wind.jpg", 480);
await sheet([[[P("main_steam_night.png"), "main · 夜 · 冰湖蒸汽"], [P("new_steam_night.png"), "本分支 · 夜 · 冰湖蒸汽"]]], "steam_night.jpg", 800);
await sheet(["day", "night"].map(t => ["main", "new"].map(b => [P(`${b}_hail_${t}.png`), `${b === "main" ? "main" : "本分支"} · 冰雹 · ${t === "day" ? "白天" : "夜"} · 近景`])), "hail.jpg", 800);
for (const b of ["main", "new"]) if (has(P(`${b}_snowm_on.png`))) await ffmpeg(["-i", P(`${b}_snowm_on.png`), "-vf", "crop=400:225:700:200,scale=960:540:flags=neighbor", P(`${b}_snow_crop.png`)]);
await sheet([[[P("main_snow_crop.png"), "main · 雪落白沙 · 3× 局部"], [P("new_snow_crop.png"), "本分支 · 雪落白沙 · 3× 局部"]]], "snow_white_sand.jpg", 960);
process.exit(0);
