// d190 hail on the desert ground: main (MAIN dir) vs this checkout from one and the same camera, desktop and phone, scene mode.
//   The stones are pinned to fall round a fixed patch of open sand (HS.pin, in both builds), a 冰雹 cell runs 15 s (longer and the drift on the sand buries them), then the camera
//   is put at the same eye and target in both builds (0.43 m off the patch, looking down at it; the patch is the first flat one near PX, PZ at least 1.3 m from a tuft) and the frame is captured at device
//   scale 2 right after (the camera is set again just before the capture). The middle of the view is cropped, scaled x2, and
//   main | branch are put side by side with labels. Each shot logs the eye and the lying stones within 1 m of the target.
// Usage: MAIN=/tmp/main VIEWSET=desk,phone OUT=review-stack/shots/d190 node tools/e2e/d190-hail.mjs   (PX, PZ: the patch)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {execFile} from "node:child_process";
import {fileURLToPath} from "node:url";
import puppeteer, {KnownDevices} from "puppeteer-core";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NEW = path.resolve(process.env.NEW || path.join(HERE, "../..")), MAIN = path.resolve(process.env.MAIN || "/tmp/main");
const OUT = path.resolve(process.env.OUT || path.join(HERE, "../../review-stack/shots/d190")), TMP = "/tmp/d190h";
fs.mkdirSync(OUT, {recursive: true}); fs.mkdirSync(TMP, {recursive: true});
const PX = +(process.env.PX || 1.4), PZ = +(process.env.PZ || 9.5);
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

async function shot(browser, url, tag, vn) {
  const v = VIEWS[vn], page = await browser.newPage();
  page.on("pageerror", e => console.log("PAGEERR", tag, String(e).slice(0, 300)));
  if (v.mob) await page.setUserAgent(KnownDevices["iPhone 13"].userAgent);
  await page.setViewport({width: v.w, height: v.h, deviceScaleFactor: 2, isMobile: v.mob, hasTouch: v.mob});
  await page.goto(`${url}/desert/?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 120000});
  await page.waitForFunction(() => window.__ready && window.__desReady && window.__desQA && window.__desQA().ready, {timeout: 600000, polling: 500});
  await page.evaluate(() => { document.body.classList.add("col", "snc"); for (const s of [".t", "#fab", "#sbtn", "#tp", "#ld", ".p"]) { const n = document.querySelector(s); if (n) n.style.display = "none"; } });
  await page.evaluate(() => window.__wxMode && window.__wxMode(false));
  const cam = ([px, pz]) => { const q = window.__desQA(), y = q.hTop(px, pz); q.near(.01); q.lookAt(px + .24, y + .28, pz + .22, px, y, pz); };
  const P = await page.evaluate(P => { const q = window.__desQA(), flat = (x, z) => { const h = [-.6, 0, .6].flatMap(a => [-.6, 0, .6].map(b => q.hTop(x + a, z + b))); return Math.max(...h) - Math.min(...h); };
    let best = null; for (let r = 0; r <= 4; r += .5) for (let a = 0; a < 16; a++) { const x = P[0] + r * Math.cos(a * Math.PI / 8), z = P[1] + r * Math.sin(a * Math.PI / 8);
      if (q.nearTuft(x, z).d > 1.3 && flat(x, z) < .08) { best = [+x.toFixed(2), +z.toFixed(2)]; break; } if (best) break; } return best || P; }, [PX, PZ]);
  const info = await page.evaluate((P, camS) => { const cam = eval(camS), q = window.__desQA(); q.freeze(false); q.HS.pin = {x: P[0], z: P[1], R: .5};
    window.__set({mode: "manual", weather: "hail", ct: "overcast", wind: .35}); q.tod("day"); cam(P); q.sim(15); cam(P); q.step(3, 1 / 30); cam(P);
    const near = q.HS.P.filter(s => s.m > 0 && Math.hypot(s.x - P[0], s.z - P[1]) < .3).length, h = [-.5, 0, .5].flatMap(a => [-.5, 0, .5].map(b => q.hTop(P[0] + a, P[1] + b)));
    return {at: P, eye: q.eye(), near, ground: [Math.min(...h), Math.max(...h)].map(x => +x.toFixed(2))}; }, P, cam.toString());
  console.log(tag, vn, JSON.stringify(info));
  await page.evaluate((P, camS) => { eval(camS)(P); window.__desQA().step(1, 1 / 30); }, P, cam.toString());
  const f = `${TMP}/${tag}_${vn}.png`; await page.screenshot({path: f}); await page.close(); return f;
}
const box = vn => vn === "desk" ? [400, 180, 480, 360] : [45, 272, 300, 300];
const crop = (src, dst, [x, y, w, h], label) => ffmpeg(["-i", src, "-vf",
  `crop=${w * 2}:${h * 2}:${x * 2}:${y * 2},scale=${Math.round(w * 1.2)}:${Math.round(h * 1.2)}:flags=lanczos,drawtext=fontfile=${FONT}:text='${label}':x=12:y=12:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6`, dst]);

const views = (process.env.VIEWSET || "desk,phone").split(",");
const uM = await serve(MAIN), uN = await serve(NEW), br = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 1800000, args: ARGS});
for (const vn of views) {
  const M = await shot(br, uM, "main", vn), N = await shot(br, uN, "new", vn), k = `${vn}_desert_ground`;
  await crop(M, `${TMP}/c_main_${k}.png`, box(vn), `main · ${k}`); await crop(N, `${TMP}/c_new_${k}.png`, box(vn), `d190 · ${k}`);
  await ffmpeg(["-i", `${TMP}/c_main_${k}.png`, "-i", `${TMP}/c_new_${k}.png`, "-filter_complex", "[0][1]hstack=inputs=2", "-q:v", "3", `${OUT}/hail_${k}.jpg`]);
  console.log("wrote", `${OUT}/hail_${k}.jpg`);
}
await br.close(); process.exit(0);
