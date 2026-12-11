// Stills of the male's mane, close: node ser-maneshot.mjs [--mobile|--iphone] [--out dir] [--wind 0.35] [--w 1280 --h 800] [--tod day|keep]
// The clock is held (the same frame for two builds: ROOT=/other/checkout for the before) and the eye is put at a few places
// round his head: front (three-quarter, 2.6 m), side (2.4 m), chest (low, 2.2 m), far (the orbit's 4 m), mid (5.5 m, the phone's zoom onto Pride Rock). Each is a PNG in out.
import path from "node:path";
import fs from "node:fs";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const IPH = argv.includes("--iphone"), mobile = IPH || argv.includes("--mobile"), OUT = opt("--out", "/tmp/maneshot"), WIND = +opt("--wind", .35), W = +opt("--w", 1280), H = +opt("--h", 800), TOD = opt("--tod", "day");
fs.mkdirSync(OUT, {recursive: true});
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, IPH ? {iphone: true, log: false} : {mobile, log: false, w: W, h: H});
if (!mobile) await page.setViewport({width: W, height: H, deviceScaleFactor: 1});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.waitForFunction(() => window.__serMd, {timeout: 300000, polling: 500}).catch(() => {});
await page.addStyleTag({content: ".p,#snd,#fab,#hd,header,.brand,#info,body>.t{display:none!important}"});
await page.waitForFunction(() => !document.querySelector("#ld") || getComputedStyle(document.querySelector("#ld")).opacity < .02, {timeout: 180000, polling: 500}).catch(() => {});
await page.addStyleTag({content: "#ld{display:none!important}"});
await sleep(3000);
await page.evaluate((w, tod) => {
  const Q = window.__serQA();Q.Ct.wind = w;if (tod !== "keep" && Q.tod) {Q.tod(tod);Q.hour(null)}Q.freeze(true);
  const gl = document.querySelector("canvas").getContext("webgl2"), d = gl.drawElements.bind(gl);window.__fr = 0;let drew = false;
  gl.drawElements = (...x) => {drew = true;return d(...x)};const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t);
}, WIND, TOD);
const V = {front: [.55, 2.6, .35, 0], side: [1.45, 2.4, .25, 0], chest: [.15, 2.2, -.25, -.3], far: [.4, 4, .75, -.12], mid: [.5, 5.5, 1.3, -.15]};
for (const [name, [da, r, dy, ty]] of Object.entries(V)) {
  const look = `const Q=window.__serQA(),A=Q.AG,h=Q.mdHead(13).H,y=A[13].yaw+${da};Q.lookAt(h.x+Math.sin(y)*${r},h.y+${dy},h.z+Math.cos(y)*${r},h.x,h.y+${ty}-.18,h.z)`;
  /* the hair settles for 2 s of held time at the new eye (the locks' level follows the distance) */
  for (let k = 0; k < 4; k++) {const f0 = await page.evaluate(`(()=>{${look};Q.step(12,1/24);return window.__fr})()`);
    await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 100}, f0 + 1)}
  const f0 = await page.evaluate(`(()=>{${look};return window.__fr})()`);
  await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 100}, f0 + 2);
  await page.screenshot({path: path.join(OUT, name + ".png")});console.log("shot", name);
}
await browser.close();srv.close && srv.close();process.exit(0);
