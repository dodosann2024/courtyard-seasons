// d189 hail close-ups: main (MAIN dir) vs this checkout, scene mode and 全景模式, desktop and phone, in the desert and a courtyard.
//   Each case: the yard in hail (desert: 冰雹 cell simulated 40 s; courtyards: hail warped 10 s), the settings panel hidden, a frame
//   captured at device scale 2, a crop round the middle of the view (scene mode: the yard where the stones fall and lie; 全景模式:
//   the upper middle, against the sky) scaled x3, then before | after side by side with labels.
// Usage: MAIN=/tmp/main YARDS=desert,kr VIEWSET=desk,phone OUT=review-stack/shots/d189 node tools/e2e/d189-hail.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {execFile} from "node:child_process";
import {fileURLToPath} from "node:url";
import puppeteer, {KnownDevices} from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NEW = path.resolve(path.join(HERE, "../..")), MAIN = path.resolve(process.env.MAIN || "/tmp/main");
const OUT = path.resolve(process.env.OUT || path.join(NEW, "review-stack/shots/d189")), TMP = "/tmp/d189";
fs.mkdirSync(OUT, {recursive: true}); fs.mkdirSync(TMP, {recursive: true});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ffmpeg = args => new Promise((res, rej) => execFile("ffmpeg", ["-y", "-loglevel", "error", ...args], (e, _o, se) => e ? rej(new Error(String(se).slice(-400))) : res()));
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--disable-gpu-watchdog"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".bin": "application/octet-stream"};
const VIEWS = {desk: {w: 1280, h: 720, mob: false}, phone: {w: 390, h: 844, mob: true}};
const FONT = "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc";
const serve = root => new Promise(r => { const s = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-store"}); fs.createReadStream(f).pipe(res); });
  s.listen(0, "127.0.0.1", () => r(`http://127.0.0.1:${s.address().port}`)); });

async function shots(browser, url, tag, yard, vn) {
  const v = VIEWS[vn], page = await browser.newPage();
  page.on("pageerror", e => console.log("PAGEERR", tag, String(e).slice(0, 300)));
  if (v.mob) await page.setUserAgent(KnownDevices["iPhone 13"].userAgent);
  await page.setViewport({width: v.w, height: v.h, deviceScaleFactor: 2, isMobile: v.mob, hasTouch: v.mob});
  await page.goto(`${url}/${yard === "def" ? "" : yard + "/"}?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 120000});
  await (yard === "desert" ? page.waitForFunction(() => window.__ready && window.__desReady && window.__desQA && window.__desQA().ready, {timeout: 600000, polling: 500})
    : page.waitForFunction(() => window.__ready, {timeout: 300000, polling: 300}));
  if (yard !== "desert") await page.evaluate(y => window.__style && window.__style(y), yard);
  await page.evaluate(() => { document.body.classList.add("col", "snc"); for (const s of [".t", "#fab", "#sbtn", "#tp", "#ld", ".p"]) { const n = document.querySelector(s); if (n) n.style.display = "none"; } });
  const out = {};
  for (const full of MODES) {
    await page.evaluate(f => window.__wxMode && window.__wxMode(f), full);
    await page.evaluate(yard => {
      if (yard === "desert") { const q = window.__desQA(); q.freeze(false); window.__set({mode: "manual", weather: "hail", ct: "overcast", wind: .35}); q.tod("day"); q.sim(40); }
      else { window.__set({mode: "manual", season: 1, weather: "hail", wind: .35, night: false}); window.__warp(10); }
    }, yard);
    await page.evaluate(f => window.__wxMode && window.__wxMode(f), full);
    if (yard === "desert") await page.evaluate(() => window.__desQA().step(2, 1 / 30));
    /* scene mode close-up: the desert camera 0.7 m from a stone lying on the sand (the stones keep falling round where it looks);
       a courtyard's camera two thirds of the way in toward its target */
    if (!full) console.log(tag, vn, yard, "close-up", JSON.stringify(await page.evaluate(yard => { if (yard === "desert") { const q = window.__desQA(), pick = () => q.HS.P.find(p => p.m === 3) || q.HS.P.find(p => p.m === 2) || q.HS.P.find(p => p.m > 0);
        let s = pick(); for (let k = 0; k < 20 && !s; k++) { q.step(15, 1 / 30); s = pick(); }
        if (s) { q.near(.02); q.lookAt(s.x + .16, s.y + .2, s.z + .12, s.x, s.y, s.z); q.step(20, 1 / 30); }
        return {stones: q.HS.P.filter(p => p.m > 0).length, at: s ? [s.x, s.y, s.z].map(v => +v.toFixed(2)) : null, eye: q.eye()}; }
      else { const {De, Ce} = window.__C(); De.position.lerp(Ce.target, .66); Ce.update(); window.__warp(2); return {}; } }, yard)));
    await sleep(2500);
    const f = `${TMP}/${tag}_${vn}_${yard}_${full ? "full" : "scene"}.png`;
    await page.screenshot({path: f}); out[full] = f;
  }
  await page.close(); return out;
}
/* crop boxes in CSS px: scene mode round the middle (stones on the ground and in the air), 全景 the upper middle */
const box = (vn, full) => vn === "desk" ? (full ? [480, 110, 320, 180] : [500, 281, 280, 158]) : (full ? [95, 150, 200, 200] : [95, 322, 200, 200]);
const crop = async (src, dst, [x, y, w, h], label) => ffmpeg(["-i", src, "-vf",
  `crop=${w * 2}:${h * 2}:${x * 2}:${y * 2},scale=${w * 3}:${h * 3}:flags=lanczos,drawtext=fontfile=${FONT}:text='${label}':x=12:y=12:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6`, dst]);

const MODES = (process.env.MODES || "scene,full").split(",").map(m => m === "full");
const yards = (process.env.YARDS || "desert,kr").split(","), views = (process.env.VIEWSET || "desk,phone").split(",");
const uM = await serve(MAIN), uN = await serve(NEW), br = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 1800000, args: ARGS});
for (const vn of views) for (const y of yards) {
  const M = await shots(br, uM, "main", y, vn), N = await shots(br, uN, "new", y, vn);
  for (const full of MODES) {
    const k = `${vn}_${y}_${full ? "full" : "scene"}`, b = box(vn, full);
    await crop(M[full], `${TMP}/c_main_${k}.png`, b, `main · ${k}`); await crop(N[full], `${TMP}/c_new_${k}.png`, b, `d189 · ${k}`);
    await ffmpeg(["-i", `${TMP}/c_main_${k}.png`, "-i", `${TMP}/c_new_${k}.png`, "-filter_complex", "[0][1]hstack=inputs=2", "-q:v", "3", `${OUT}/hail_${k}.jpg`]);
    console.log("wrote", `${OUT}/hail_${k}.jpg`);
  }
}
await br.close(); process.exit(0);
