// A close-up film of the male lion on Pride Rock: node ser-closeup.mjs [--mobile] [--out file.mp4] [--frames 48]. The clock is
// held and stepped 1/24 s a frame while the eye swings 70° round his head at the ser-tris "lion" distance (4 m, the closest
// the orbit allows), so two builds film the same frames. ROOT=/other/checkout films another build (main, for the before).
import path from "node:path";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const mobile = argv.includes("--mobile"), OUT = opt("--out", "/tmp/closeup.mp4"), N = +opt("--frames", 48);
const tmp = fs.mkdtempSync("/tmp/closeup-");
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.waitForFunction(() => window.__serMd, {timeout: 300000, polling: 500}).catch(() => {});
await page.addStyleTag({content: ".p,#snd,#fab,#hd,header,.brand,#info,body>.t{display:none!important}"});
/* the loading card lifts on its own clock, which under software GL can outlast the models: filmed frames wait for it */
await page.waitForFunction(() => !document.querySelector("#ld") || getComputedStyle(document.querySelector("#ld")).opacity < .02, {timeout: 180000, polling: 500}).catch(() => {});
await page.addStyleTag({content: "#ld{display:none!important}"});
await sleep(3000);
await page.evaluate(() => {
  const Q = window.__serQA();Q.freeze(true);
  const gl = document.querySelector("canvas").getContext("webgl2"), d = gl.drawElements.bind(gl);window.__fr = 0;let drew = false;
  gl.drawElements = (...x) => {drew = true;return d(...x)};const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t);
});
/* the eye lands at the first frame's place for half a second of held time first, so frame 0 is not the coarse level the
   orbit's distance left on him */
await page.evaluate(() => {const Q = window.__serQA(), A = Q.AG, h = Q.mdHead(13).H, y = A[13].yaw + .4;
  Q.lookAt(h.x + Math.sin(y) * 4, h.y + .75, h.z + Math.cos(y) * 4, h.x, h.y - .12, h.z)});
for (let k = 0; k < 3; k++) {const f0 = await page.evaluate(() => {window.__serQA().step(4, 1 / 24);return window.__fr});
  await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 100}, f0 + 1)}
for (let i = 0; i < N; i++) {
  const f0 = await page.evaluate(i => {
    const Q = window.__serQA(), A = Q.AG, h = Q.mdHead(13).H, y = A[13].yaw + .4 + .7 * i / 47;
    Q.step(1, 1 / 24);Q.lookAt(h.x + Math.sin(y) * 4, h.y + .75, h.z + Math.cos(y) * 4, h.x, h.y - .12, h.z);return window.__fr;
  }, i);
  await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 100}, f0 + 2);
  await page.screenshot({path: path.join(tmp, String(i).padStart(4, "0") + ".jpg"), quality: 88});
}
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "12", "-i", path.join(tmp, "%04d.jpg"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2", OUT]);
fs.rmSync(tmp, {recursive: true, force: true});
console.log("wrote", OUT);
await browser.close();
srv.close();
