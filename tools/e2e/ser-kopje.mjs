// Pride Rock's kopje, framed the same way on any build: node ser-kopje.mjs [--mobile|--iphone] [--shots DIR] [--out file.mp4] [--frames 48].
// --shots saves wide_a/b/c (the whole outcrop from three sides at 15 m) and lions (both lions on their ledges, 6.5 m; a phone
// stands half as far again back) as
// DIR/<name>_<desktop|mobile|iphone>.png. --out films the eye swinging 80° round the two lions at 8 m while the held clock
// steps 1/24 s a frame. The eye aims between the male (top slab) and the lioness (low ledge). ROOT=/other/checkout for main.
import path from "node:path";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const iphone = argv.includes("--iphone"), mobile = iphone || argv.includes("--mobile"), tag = iphone ? "iphone" : mobile ? "mobile" : "desktop";
const SHOTS = opt("--shots", null), OUT = opt("--out", null), N = +opt("--frames", 48);
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, iphone, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.waitForFunction(() => window.__serMd, {timeout: 300000, polling: 500}).catch(() => {});
await page.addStyleTag({content: ".p,#snd,#fab,#hd,header,.brand,#info,body>.t{display:none!important}"});
await page.waitForFunction(() => !document.querySelector("#ld") || getComputedStyle(document.querySelector("#ld")).opacity < .02, {timeout: 180000, polling: 500}).catch(() => {});
await page.addStyleTag({content: "#ld{display:none!important}"});
await sleep(3000);
await page.evaluate(() => {
  const Q = window.__serQA();Q.freeze(true);
  const gl = document.querySelector("canvas").getContext("webgl2"), d = gl.drawElements.bind(gl);window.__fr = 0;let drew = false;
  gl.drawElements = (...x) => {drew = true;return d(...x)};const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t);
  /* the aim: the midpoint of the two lions, and the yaw that faces the rock's front (the side the lions look out over) */
  const L = Q.AG.filter(a => a.lion), m = L[0], f = L[1];
  window.__kop = {x: (m.x + f.x) / 2, y: (m.md.gy + f.md.gy) / 2 + .5, z: (m.z + f.z) / 2, yaw: m.yaw};
});
/* each placement steps the held clock a little and waits for fresh frames, so levels and shadows settle on the new view */
const put = async (yo, r, up, frames = 3, dt = 1 / 24) => {
  /* a phone held upright sees a narrow slice: it stands back further */
  if (mobile) r *= 1.5;
  const f0 = await page.evaluate(([yo, r, up, dt]) => {const Q = window.__serQA(), K = window.__kop, y = K.yaw + yo;Q.step(1, dt);
    Q.lookAt(K.x + Math.sin(y) * r, K.y + up, K.z + Math.cos(y) * r, K.x, K.y - .3, K.z);return window.__fr}, [yo, r, up, dt]);
  await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 100}, f0 + frames);
};
if (SHOTS) {
  fs.mkdirSync(SHOTS, {recursive: true});
  for (const [n, yo, r, up] of [["wide_a", .35, 15, 3.2], ["wide_b", -.9, 15, 2.6], ["wide_c", 1.6, 15, 4], ["lions", .2, 6.5, 1.4]]) {
    for (let k = 0; k < 3; k++) await put(yo, r, up, 1, 1 / 6);
    await put(yo, r, up, 2);
    await page.screenshot({path: path.join(SHOTS, `${n}_${tag}.png`)});
  }
  console.log("shots in", SHOTS);
}
if (OUT) {
  const tmp = fs.mkdtempSync("/tmp/kopje-");
  for (let k = 0; k < 3; k++) await put(-.4, 8, 1.8, 1, 1 / 6);
  for (let i = 0; i < N; i++) {
    await put(-.4 + 1.4 * i / Math.max(1, N - 1), 8, 1.8, 2);
    await page.screenshot({path: path.join(tmp, String(i).padStart(4, "0") + ".jpg"), quality: 88});
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "12", "-i", path.join(tmp, "%04d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", OUT]);
  fs.rmSync(tmp, {recursive: true, force: true});
  console.log("wrote", OUT);
}
await browser.close();
srv.close();
