// The desert's black screen in desktop Chrome on a Mac: Metal gives NaN where other drivers give 0, and one NaN pixel in the
// scene target is spread by the bloom over most of the frame, which shows black. SwiftShader gives NaN for 0/0 too, so a small
// object drawn as 0/0 stands in for it here: opens /desert/ in headless Chrome, waits for the desert, and compares the share
// of near-black pixels with and without that object. Passes while the screen passes are guarded (the object stays a few dark
// pixels); fails when the frame goes black.
// Usage: node tools/e2e/desert-nan.mjs   env: DIR=/other/checkout (main, for the before), OUT=/tmp/dnan (stills)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer from "puppeteer-core";
import {PNG} from "./png.mjs";

const ROOT = path.resolve(process.env.DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "../.."));
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const OUT = process.env.OUT || "/tmp/dnan";
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wasm": "application/wasm"};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); });
await new Promise(r => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const dark = buf => { const {width: w, height: h, data: d} = PNG.decode(buf); let n = 0, k = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const i = (y * w + x) * 4; n++; if (d[i] < 24 && d[i + 1] < 24 && d[i + 2] < 24) k++; }
  return +(k / n).toFixed(4); };

fs.mkdirSync(OUT, {recursive: true});
const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 900000,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"]});
let code = 1;
try {
  const page = await browser.newPage(), errs = [];
  page.on("pageerror", e => errs.push(String(e).slice(0, 200)));
  await page.setViewport({width: 960, height: 540});
  await page.goto(ORIGIN + "/desert/?nosw=1&debug=1", {timeout: 120000});
  await page.waitForFunction(() => window.__ready && window.__desQA && window.__desQA().ready && !document.getElementById("ld"), {timeout: 600000, polling: 500});
  await sleep(4000);
  const shot = async n => { const b = Buffer.from(await page.screenshot()); fs.writeFileSync(path.join(OUT, n + ".png"), b); return dark(b); };
  const before = await shot("before");
  /* a palm-sized object above the island whose fragments are 0/0 (a uniform, so it is not folded away) */
  await page.evaluate(() => { const W = window.__desQA().W; let src = null, sm = null;
    W.traverse(o => { if (!src && o.isMesh && o.visible && !o.isInstancedMesh && o.geometry) src = o; if (!sm && o.material && o.material.isShaderMaterial && !o.material.isRawShaderMaterial) sm = o.material; });
    const M = new sm.constructor({uniforms: {z: {value: 0}}, vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "uniform float z;void main(){float n=z/z;gl_FragColor=vec4(n,n,n,1.);}"});
    const g = src.geometry; g.computeBoundingSphere(); const x = new src.constructor(g, M);
    x.layers.mask = src.layers.mask; x.scale.setScalar(.8 / (g.boundingSphere.radius || 1)); x.position.set(1.5, 5, 2); x.frustumCulled = false; W.add(x); });
  await sleep(8000);
  const nan = await shot("nan");
  const ok = nan - before < .05 && !errs.length;
  console.log(ok ? "ok  " : "FAIL", "desert with a NaN object: near-black share", JSON.stringify({before, nan, errs}));
  code = ok ? 0 : 1;
} finally { await browser.close(); server.close(); }
process.exit(code);
