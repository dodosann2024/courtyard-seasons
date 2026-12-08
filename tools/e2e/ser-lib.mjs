// Shared helpers for the Serengeti checks and proof shots: a local static server for a checkout and a headless Chrome on
// SwiftShader (no GPU on the CI/agent machines), the same flags the other e2e scripts use.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import puppeteer, {KnownDevices} from "puppeteer-core";

export const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
export const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png",
  ".jpg": "image/jpeg", ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4",
  ".ogg": "audio/ogg", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".bin": "application/octet-stream"};
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export function serve(root) {
  return new Promise(r => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const f = path.join(root, p);
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"});
      fs.createReadStream(f).pipe(res);
    });
    s.listen(0, "127.0.0.1", () => r({url: `http://127.0.0.1:${s.address().port}`, close: () => s.close()}));
  });
}

// iphone: the 430 x 932 CSS px, 3x screen of the user's own phone (an iPhone Pro Max) in portrait
export const IPHONE = {viewport: {width: 430, height: 932, deviceScaleFactor: 3, isMobile: true, hasTouch: true},
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"};
// noglb: the model downloads never answer (a slow phone network), so the procedural stand-ins are what is drawn
export async function open(url, {mobile = false, iphone = false, w = 1280, h = 720, log = true, noglb = false, ih = 0} = {}) {
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 1800000, args: ARGS});
  const page = await browser.newPage();
  if (iphone) await page.emulate(ih ? {...IPHONE, viewport: {...IPHONE.viewport, height: ih}} : IPHONE);
  else if (mobile) await page.emulate(KnownDevices["iPhone 13"]);
  else await page.setViewport({width: w, height: h});
  if (noglb) {await page.setRequestInterception(true);page.on("request", r => {if (!/\.glb(\?|$)/.test(r.url())) r.continue()})}
  const msgs = [];
  page.on("console", m => { msgs.push(`${m.type()}: ${m.text()}`); if (log) console.log("  [page]", m.type(), m.text().slice(0, 300)); });
  page.on("pageerror", e => { msgs.push(`pageerror: ${e}`); console.log("  [pageerror]", String(e).slice(0, 600)); });
  await page.goto(url, {waitUntil: "domcontentloaded", timeout: 600000});
  return {browser, page, msgs};
}
