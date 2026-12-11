// Does the mane move like the grass? node ser-mane.mjs [--mobile] [--out dir] [--winds 0.05,1] [--secs 10] [--video] [--frames 120]
// Holds the clock and steps it 1/30 s at a time with the male standing in the grass by his rock, and records, for a sample
// of locks, the tip's offset from its root, and the grass's own bend at the lion (the blade shader's formula, evaluated on
// the CPU). Per wind it reports:
//   jerk  the mean frame-to-frame change of the tip's velocity over the tip's spread about its mean (a flick or a snap shows here),
//   hf    the share of the tip's motion faster than 1.2 Hz (the grass's sway is about 0.3-0.5 Hz),
//   coh   how alike the locks move: mean correlation of their downwind offsets with the mean lock's,
//   corr  the correlation of the mane's mean downwind lean with the grass's bend, at the best lag (and that lag, s; + mane after grass),
//   lean  the mean downwind lean of the tips (m) and droop (m below the root: gravity at rest).
// With --video it films the mane next to the grass for each wind (the same held frames, two builds alike) into out/mane.mp4.
import path from "node:path";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {serve, open} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const mobile = argv.includes("--mobile"), OUT = opt("--out", "/tmp/mane"), winds = opt("--winds", "0.05,1").split(",").map(Number),
  SECS = +opt("--secs", 10), video = argv.includes("--video"), NF = +opt("--frames", 120), LABEL = opt("--label", "");
fs.mkdirSync(OUT, {recursive: true});
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, video && !mobile ? {mobile, log: false, w: 960, h: 540} : {mobile, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.waitForFunction(() => window.__serMd, {timeout: 300000, polling: 500}).catch(() => {});
await page.waitForFunction(() => !document.querySelector("#ld") || getComputedStyle(document.querySelector("#ld")).opacity < .02, {timeout: 180000, polling: 500}).catch(() => {});
await page.addStyleTag({content: "#ld,.p,#snd,#fab,#hd,header,.brand,#info,body>.t,button{display:none!important}"});
await page.evaluate(() => {const gl = document.querySelector("canvas").getContext("webgl2"), d = gl.drawElements.bind(gl);window.__fr = 0;let drew = false;
  gl.drawElements = (...x) => {drew = true;return d(...x)};const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t)});
const fresh = async n => {const f0 = await page.evaluate(() => window.__fr);await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 200}, f0 + n)};

/* the male stood still on open grass beside the kopje, facing across the wind, the eye at his flank with grass behind and below */
const setup = w => page.evaluate(w => {const Q = window.__serQA(), a = Q.AG[13];Q.freeze(true);Q.tod("day");Q.Ct.wind = w;
  const x = 17, z = 9;a.x = x;a.z = z;a.v = 0;a.down = 0;a.path = null;Q.act(13, "stand");if (a.act) a.act.dur = 900;
  const U = Q.grU.uWD.value;a.yaw = Math.atan2(-U.y, U.x);
  for (let i = 0; i < 90; i++) {a.x = x;a.z = z;a.v = 0;Q.step(1, 1 / 30)}
  window.__mnS = (() => {const H = Q.maneH()[0], n = H.n, pick = [];for (let j = 0; j < n; j += Math.max(1, Math.floor(n / 80))) pick.push(j);return pick})()}, w);
const sample = () => page.evaluate(() => {const Q = window.__serQA(), H = Q.maneH()[0], a = Q.AG[13], U = Q.grU, K = H.K, wd = U.uWD.value, wl = Math.hypot(wd.x, wd.y) || 1,
    wx = wd.x / wl, wz = wd.y / wl, t = U.uT.value, ws = U.uWS.value, gt = U.uGT.value;
  const h = (x, y) => {const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;return s - Math.floor(s)},
    n2 = (x, y) => {const i = Math.floor(x), j = Math.floor(y);let fx = x - i, fy = y - j;fx = fx * fx * (3 - 2 * fx);fy = fy * fy * (3 - 2 * fy);
      const A = h(i, j), B = h(i + 1, j), C = h(i, j + 1), D = h(i + 1, j + 1), u = A + (B - A) * fx;return u + (C + (D - C) * fx - u) * fy};
  const x = a.x, z = a.z, gust = n2(x * .09 - wd.x * gt * .9, z * .09 - wd.y * gt * .9) * 1.25 + n2(x * .31 + wd.x * gt * .4, z * .31 + wd.y * gt * .4) * .35,
    sway = Math.sin(t * (1.6 + 1.4 * ws) + (x * wd.x + z * wd.y) * .7) * (.25 + .35 * ws),
    wv = (v => v < .15 ? 0 : v > 1 ? 1 : (v = (v - .15) / .85, v * v * (3 - 2 * v)))(Math.sin((x * wx + z * wz) * .42 - t * 1.9 + 2.2 * n2(x * .05, z * .05)));
  const bend = .08 + .7 * ws * gust + .12 * sway + (.12 + .22 * ws) * wv;
  const P = H.P, o = [];for (const j of window.__mnS) {const b = j * (K + 1) * 3, e = b + K * 3, dx = P[e] - P[b], dy = P[e + 1] - P[b + 1], dz = P[e + 2] - P[b + 2];
    o.push([dx * wx + dz * wz, dy, -dx * wz + dz * wx])}
  return {bend, o}});

const res = [];
for (const w of winds) {
  await setup(w);
  const S = [];for (let f = 0; f < SECS * 30; f++) {await page.evaluate(() => window.__serQA().step(1, 1 / 30));S.push(await sample())}
  const L = S[0].o.length, T = S.length, mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const corr = (a, b) => {const ma = mean(a), mb = mean(b);let s = 0, sa = 0, sb = 0;for (let i = 0; i < a.length; i++) {s += (a[i] - ma) * (b[i] - mb);sa += (a[i] - ma) ** 2;sb += (b[i] - mb) ** 2}return s / Math.sqrt(sa * sb || 1)};
  let jerk = 0, hf = 0, coh = 0;const mL = [];for (let f = 0; f < T; f++) mL.push(mean(S[f].o.map(v => v[0])));
  for (let l = 0; l < L; l++) {let sp = 0, jk = 0;const c = [0, 1, 2].map(k => mean(S.map(s => s.o[l][k])));
    for (let f = 0; f < T; f++) sp += Math.hypot(...[0, 1, 2].map(k => S[f].o[l][k] - c[k]));
    for (let f = 1; f < T - 1; f++) jk += Math.hypot(...[0, 1, 2].map(k => S[f + 1].o[l][k] - 2 * S[f].o[l][k] + S[f - 1].o[l][k]));
    jerk += (jk / (T - 2)) / (sp / T + 1e-4);
    /* the spectrum of each axis, detrended */
    let lo = 0, hi = 0;for (let k = 0; k < 3; k++) {const s = S.map(q => q.o[l][k]), m = mean(s);
      for (let fq = 1; fq < T / 2; fq++) {let re = 0, im = 0;for (let f = 0; f < T; f++) {const ang = 2 * Math.PI * fq * f / T;re += (s[f] - m) * Math.cos(ang);im += (s[f] - m) * Math.sin(ang)}
        const p = re * re + im * im;if (fq * 30 / T > 1.2) hi += p;else lo += p}}
    hf += hi / (lo + hi || 1);coh += corr(S.map(s => s.o[l][0]), mL)}
  const bend = S.map(s => s.bend);let best = -2, lag = 0;for (let d = 0; d <= 30; d++) {const c = corr(bend.slice(0, T - d), mL.slice(d));if (c > best) {best = c;lag = d}}
  const row = {wind: w, mobile, jerk: +(jerk / L).toFixed(3), hf: +(hf / L).toFixed(3), coh: +(coh / L).toFixed(3), corr: +best.toFixed(3), lag: +(lag / 30).toFixed(2),
    lean: +mean(mL).toFixed(3), droop: +(-mean(S.map(s => mean(s.o.map(v => v[1]))))).toFixed(3), leanSd: +Math.sqrt(mean(mL.map(v => (v - mean(mL)) ** 2))).toFixed(4)};
  res.push(row);console.log(JSON.stringify(row));
  if (video) {const dir = path.join(OUT, `f_w${w}`);fs.mkdirSync(dir, {recursive: true});
    await setup(w);
    await page.evaluate(() => {const Q = window.__serQA(), h = Q.mdHead(13).H, a = Q.AG[13], y = a.yaw + 1.9;
      Q.lookAt(h.x + Math.sin(y) * 3.3, h.y + .25, h.z + Math.cos(y) * 3.3, h.x - Math.sin(y) * .6, h.y - .55, h.z - Math.cos(y) * .6)});
    for (let f = 0; f < NF; f++) {await page.evaluate(() => window.__serQA().step(1, 1 / 24));await fresh(1);await page.screenshot({path: path.join(dir, `${String(f).padStart(4, "0")}.png`)})}
    const lab = `${LABEL ? LABEL + "  " : ""}${w < .3 ? "calm" : "gusts"} (wind ${w})`;
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "24", "-i", path.join(dir, "%04d.png"), "-vf",
      `drawtext=text='${lab}':x=24:y=24:fontsize=${mobile ? 40 : 26}:fontcolor=white:box=1:boxcolor=black@0.45:boxborderw=8,format=yuv420p`, "-c:v", "libx264", "-crf", "20", path.join(OUT, `mane_w${w}.mp4`)])}
}
fs.writeFileSync(path.join(OUT, `mane${mobile ? "_m" : ""}.json`), JSON.stringify(res, null, 1));
if (video && winds.length > 1) {const l = path.join(OUT, "list.txt");fs.writeFileSync(l, winds.map(w => `file '${path.join(OUT, `mane_w${w}.mp4`)}'`).join("\n"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", l, "-c", "copy", path.join(OUT, "mane.mp4")])}
await browser.close();
srv.close();
