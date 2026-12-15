// Frame-stepped fly-by of a courtyard for before/after videos: software GL draws far below real time, so every frame is
// captured on its own (game time steps 50 ms per drawn frame) and ffmpeg plays them back at 20 fps, i.e. real time.
// node tools/e2e/yard-video.mjs --origin URL --yard jp --season 0 [--mobile] --frames 120 --out file.mp4
// KEYS='[[pos,target],...]' replaces the camera path (island metres); PRE='js' runs after the season is set (e.g. raise the wind).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {execFileSync} from "node:child_process";
import puppeteer from "puppeteer-core";
import {CHROME, ARGS} from "./ser-lib.mjs";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const ORIGIN = arg("origin", "http://127.0.0.1:8000"), Y = arg("yard", "jp"), SEASON = arg("season", "0"), N = +arg("frames", 120);
const OUT = arg("out", `/tmp/${Y}.mp4`), mobile = process.argv.includes("--mobile"), LABEL = arg("label", "");
const IPH = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "yv-"));
const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 1800000, args: ARGS});
const page = await browser.newPage();
if (mobile) {await page.setUserAgent(IPH);await page.setViewport({width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true})}
else await page.setViewport({width: 1280, height: 800});
await page.evaluateOnNewDocument(() => {window.__cyNoHold = true;try {localStorage.setItem("cyCol", "1");localStorage.removeItem("cyStyle")} catch {}});
await page.goto(`${ORIGIN}/${Y === "def" ? "" : Y + "/"}?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000});
await page.waitForFunction(() => window.__ready && window.__firstFrame, {timeout: 900000, polling: 250});
await page.waitForFunction(() => !window.__XP || window.__XP.S.built && Object.values(window.__XP.S.yard).some(v => v !== null), {timeout: 900000, polling: 500});
await page.addStyleTag({content: ".p,#snd,#fab,#hd,header,.brand,#info,body>.t,#tp,#ld,.ld{display:none!important}"});
await page.evaluate(s => {window.__orbit && window.__orbit(false);document.querySelector(`[data-s="${s}"]`).click();
  const b = document.querySelector('[data-m="sun"]');b && b.click();window.__warp(25)}, SEASON);
if (process.env.PRE) await page.evaluate(process.env.PRE);
await new Promise(r => setTimeout(r, 3000));
await page.waitForFunction(() => !window.__XP || !window.__XP.S.bq, {timeout: 900000, polling: 250});
/* home view, a swing round to the front right, then down to the rim and the cliff below it */
const K = process.env.KEYS ? JSON.parse(process.env.KEYS) : mobile
  ? [[[-9, 14, 43], [-0.3, 2.9, 0]], [[6, 7, 30], [2, 0.5, 3]], [[19, 1.2, 19], [7, -1.4, 4.6]]]
  : [[[-4.6, 11.6, 23], [-0.3, 2.4, 0]], [[6, 4.5, 19], [2, 0.2, 3]], [[15.5, 0.8, 13.5], [7.2, -1.8, 5.2]]];
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ease = t => t * t * (3 - 2 * t);
for (let f = 0; f < N; f++) {
  const u = f / (N - 1) * (K.length - 1), i = Math.min(K.length - 2, Math.floor(u)), t = ease(u - i);
  const cam = [lerp(K[i][0], K[i + 1][0], t), lerp(K[i][1], K[i + 1][1], t)];
  await page.evaluate(c => window.__cam(c[0], c[1]), cam);
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.screenshot({path: path.join(dir, `f${String(f).padStart(4, "0")}.png`)});
}
await browser.close();
const vf = [`scale=trunc(iw/2)*2:trunc(ih/2)*2`];
if (LABEL) vf.unshift(`drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='${LABEL}':x=16:y=16:fontsize=${mobile ? 18 : 26}:fontcolor=white:box=1:boxcolor=black@0.45:boxborderw=8`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "20", "-i", path.join(dir, "f%04d.png"), "-vf", vf.join(","), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", OUT]);
fs.rmSync(dir, {recursive: true, force: true});
console.log("wrote", OUT);
