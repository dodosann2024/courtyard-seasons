// Proof shots of the Serengeti: node ser-shot.mjs [--mobile] [--out dir] [name ...]
// Each shot sets the camera (island metres), the time of day, weather and season, lets the scene run, then saves a PNG.
import path from "node:path";
import fs from "node:fs";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2);
const mobile = argv.includes("--mobile");
const oi = argv.indexOf("--out");
const OUT = oi >= 0 ? argv[oi + 1] : "/tmp/sershots";
const want = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--out");
fs.mkdirSync(OUT, {recursive: true});

// cam: [eye x,y,z, target x,y,z] in island metres, or null for the default orbit view
export const SHOTS = {
  front: {cam: null, tod: "sunset"},
  side: {cam: [-46, 9, 4, 0, -1, 0], tod: "sunset"},
  back: {cam: [8, 10, -50, 0, -1, 0], tod: "sunset"},
  top: {cam: [0.5, 66, 6, 0, 0, 0], tod: "day"},
  under: {cam: [-30, -16, 30, 0, -4, 0], tod: "sunset"},
  pond: {cam: [-4, 3.2, 15, 2, 0, 4], tod: "sunset"},
  dusk: {cam: null, tod: "sunset", hour: 18.6},
  day: {cam: null, tod: "day"},
  night: {cam: null, tod: "night"},
  rain: {cam: null, tod: "day", weather: "hrain", season: 1},
  dry: {cam: null, tod: "day", season: 3},
  mist: {cam: null, tod: "sunrise", weather: "fog"},
  // an: [animal index, distance, eye height, angle from its heading, look-at height]; act: a behaviour to start first, run for sim seconds
  ele: {an: [0, 10, 3.2, .7, 1.8], tod: "sunset"},
  eledrink: {an: [0, 9, 2.6, 1.3, 1], act: "drink", sim: 40, tod: "sunset"},
  gir: {an: [3, 13, 4, .8, 3], tod: "sunset"},
  girbrowse: {an: [3, 11, 4.5, 1.5, 3.8], act: "browse", sim: 40, tod: "sunset"},
  zeb: {an: [5, 5, 1.6, .9, .9], tod: "sunset"},
  gnu: {an: [10, 5, 1.6, .9, .9], tod: "sunset"},
  imp: {an: [16, 3.6, 1.2, .9, .6], tod: "sunset"},
  lion: {an: [20, 4.5, 1.6, 1.2, .5], tod: "sunset"},
  lioness: {an: [21, 4, 1.4, 1, .5], tod: "sunset"},
  ost: {an: [22, 6, 2, .9, 1.3], tod: "sunset"},
  crane: {an: [24, 2.6, 1, .9, .6], tod: "sunset"},
  herd: {an: [5, 14, 4, .5, 1], tod: "sunset"},
};

const srv = await serve(ROOT);
const {browser, page, msgs} = await open(`${srv.url}/serengeti/?debug=1`, {mobile});
const t0 = Date.now();
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
const err = await page.evaluate(() => window.__serErr || null);
if (err) console.log("serErr:", err);
console.log(`ready in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
await page.evaluate(() => {document.body.classList.add("col", "snc");const s = document.createElement("style");s.textContent = ".p,#snd,#fab,#hd,header,.brand,#info{display:none!important}";document.head.appendChild(s)});
// frames actually drawn to the canvas (the app skips rAFs while the GPU is behind), so a shot waits for the scene to catch up
await page.evaluate(() => {const gl = document.querySelector("canvas").getContext("webgl2");let cur = null, drew = false;window.__fr = 0;
  const bf = gl.bindFramebuffer.bind(gl), da = gl.drawArrays.bind(gl), de = gl.drawElements.bind(gl);
  gl.bindFramebuffer = (a, b) => {cur = b;return bf(a, b)};gl.drawArrays = (...a) => {if (cur === null) drew = true;return da(...a)};gl.drawElements = (...a) => {if (cur === null) drew = true;return de(...a)};
  const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t)});
const frames = async n => {const f0 = await page.evaluate(() => window.__fr);await page.waitForFunction(f => window.__fr >= f, {timeout: 600000, polling: 200}, f0 + n)};
await sleep(1500);
const names = want.length ? want : Object.keys(SHOTS);
for (const n of names) {
  const s = SHOTS[n];
  if (!s) { console.log("no shot", n); continue; }
  await page.evaluate(s => {
    const Q = window.__serQA(), C = window.__cy || null;
    window.__set && window.__set({weather: s.weather || "sun", ct: "scattered"});
    if (s.season != null && window.__setSeason) window.__setSeason(s.season);
    Q.tod(s.tod || null);Q.hour(s.hour == null ? null : s.hour);
    if (s.act) Q.act(s.an[0], s.act);
    if (s.sim) Q.step(Math.round(s.sim * 30), 1 / 30);
    if (s.cam) Q.lookAt(...s.cam);
    if (s.an) {const a = Q.AG[s.an[0]], [, d, h, ang, th] = s.an, y = Q.gH(a.x, a.z), ya = a.yaw + ang;
      Q.lookAt(a.x + Math.sin(ya) * d, y + h, a.z + Math.cos(ya) * d, a.x, y + th, a.z);}
    if (s.season != null) Q.season && Q.season(s.season);
    Q.settle && Q.settle();
  }, s);
  await frames(s.frames || 3);
  console.log("  eye", JSON.stringify(await page.evaluate(() => window.__serQA().eye())));
  const f = path.join(OUT, `${n}${mobile ? "_m" : ""}.png`);
  await page.screenshot({path: f});
  console.log("shot", f);
}
const bad = msgs.filter(m => /error|warn/i.test(m));
if (bad.length) console.log("console:", bad.slice(0, 20));
await browser.close();srv.close();
