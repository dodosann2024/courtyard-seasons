// Before/after screenshots of the desert and the savanna once every model has loaded, from each scene's default camera,
// desktop (1280x720) and phone portrait (iPhone 13, 390x844 @2x, so the phone model files load), and pixel diffs between
// checkouts. Animals and weather run on the scene's shared random sequence and the clock, so two loads of the SAME build
// differ a little where an animal stands; run a control pair (main twice) to see that floor.
//   DIRS=main:/tmp/main,branch:.,main2:/tmp/main OUT=/opt/cursor/artifacts/shots node tools/e2e/load-shots.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import {KnownDevices} from "puppeteer-core";
import {PNG} from "./png.mjs";

const CHROME = process.env.CHROME || ["/usr/local/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/google-chrome"].find(p => fs.existsSync(p));
const DIRS = (process.env.DIRS || "main:/tmp/main,branch:.").split(",").map(s => { const [n, d] = s.split(":"); return {n, d: path.resolve(d)}; });
const OUT = process.env.OUT || "/tmp/load-shots", SCENES = (process.env.SCENES || "desert,serengeti").split(","), VIEWS = (process.env.VIEWS || "desk,phone").split(",");
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png",
  ".jpg": "image/jpeg", ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4",
  ".ogg": "audio/ogg", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(OUT, {recursive: true});

const serve = root => new Promise(r => { const s = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream", "cache-control": "no-store"}); fs.createReadStream(f).pipe(res); });
  s.listen(0, "127.0.0.1", () => r({s, url: `http://127.0.0.1:${s.address().port}`})); });

async function shot(base, scene, view, file) {
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 1800000,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--disable-gpu-watchdog"]});
  try {
    const page = await browser.newPage();
    page.on("pageerror", e => console.log("PAGEERR", String(e).slice(0, 200)));
    if (view === "phone") await page.emulate(KnownDevices["iPhone 13"]); else await page.setViewport({width: 1280, height: 720, deviceScaleFactor: 1});
    await page.goto(`${base}/${scene}/?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 300000});
    const ok = scene === "desert"
      ? () => window.__desReady && window.__desQA && window.__desQA().ready && window.__desProg && window.__desProg().done
      : () => window.__serReady && window.__serQA;
    await page.waitForFunction(ok, {timeout: 1500000, polling: 500});
    /* then until nothing has been fetched for 5 s (the savanna's animals arrive after it reports ready) */
    let last = Date.now(); page.on("requestfinished", () => last = Date.now()); while (Date.now() - last < 5000) await sleep(500);
    /* the same light and weather for every take: fixed hour, clear sun, eased in, then the clock held */
    await page.evaluate(scene => { document.body.classList.add("col", "snc"); for (const s of [".t", "#fab", "#sbtn", "#tp", "#ld"]) { const n = document.querySelector(s); if (n) n.style.display = "none"; }
      const q = scene === "desert" ? window.__desQA() : window.__serQA(); q.wxEase && q.wxEase(false);
      window.__set && window.__set({mode: "manual", weather: "sun", ct: "clear", wind: .4}); q.hour ? q.hour(11) : q.tod("day"); }, scene);
    await sleep(4000);
    await page.evaluate(scene => { const q = scene === "desert" ? window.__desQA() : window.__serQA(); q.hour ? q.hour(11) : q.tod("day"); q.freeze(true); if (q.st) { q.st.t = 600; q.step && q.step(1, 1e-4); } }, scene);
    await page.evaluate(() => new Promise(r => { let k = 0; const f = () => (++k >= 30 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }));
    if (process.env.DBG) console.log(await page.evaluate(scene => { const q = scene === "desert" ? window.__desQA() : window.__serQA(); return JSON.stringify({hour: q.st && q.st.hour, phase: q.st && q.st.phase, lit: q.LK, mode: q.Ct && q.Ct.mode, w: q.Ct && q.Ct.weather}); }, scene));
    /* a frame takes seconds in software GL: shoot once two takes in a row match (the frozen frame is on the canvas) */
    let prev = null; for (let k = 0; k < 30; k++) { const b = Buffer.from(await page.screenshot({type: "png"})); if (prev && b.equals(prev)) break; prev = b; await sleep(3000); }
    fs.writeFileSync(file, prev);
  } finally { await browser.close(); }
}

const res = {};
for (const {n, d} of DIRS) { const {s, url} = await serve(d);
  for (const scene of SCENES) for (const view of VIEWS) { const f = path.join(OUT, `${scene}_${view}_${n}.png`); const t = Date.now();
    await shot(url, scene, view, f); console.log("shot", f, ((Date.now() - t) / 1000).toFixed(0) + "s"); }
  s.close(); }
const diff = (a, b, out) => { const A = PNG.decode(fs.readFileSync(a)), B = PNG.decode(fs.readFileSync(b)); if (A.width !== B.width || A.height !== B.height) return {size: "differs"};
  const o = Buffer.alloc(A.width * A.height * 4); let px = 0, maxD = 0;
  for (let i = 0; i < A.width * A.height; i++) { let d = 0; for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(A.data[i * 4 + c] - B.data[i * 4 + c]));
    if (d > 0) px++; maxD = Math.max(maxD, d); const g = A.data[i * 4] * .3 + A.data[i * 4 + 1] * .59 + A.data[i * 4 + 2] * .11;
    o[i * 4] = d > 8 ? 255 : g * .35; o[i * 4 + 1] = d > 8 ? 0 : g * .35; o[i * 4 + 2] = d > 8 ? 0 : g * .35; o[i * 4 + 3] = 255; }
  fs.writeFileSync(out, PNG.encode(A.width, A.height, o));
  return {diffPx: px, pct: +(100 * px / (A.width * A.height)).toFixed(3), maxD}; };
const ref = DIRS[0].n;
for (const scene of SCENES) for (const view of VIEWS) for (const {n} of DIRS.slice(1)) {
  const k = `${scene}_${view}_${ref}-vs-${n}`; res[k] = diff(path.join(OUT, `${scene}_${view}_${ref}.png`), path.join(OUT, `${scene}_${view}_${n}.png`), path.join(OUT, `diff_${k}.png`)); console.log(k, JSON.stringify(res[k])); }
fs.writeFileSync(path.join(OUT, "diff.json"), JSON.stringify(res, null, 1));
