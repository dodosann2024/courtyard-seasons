// Do the lying lions' forelegs hold still? node ser-liejit.mjs [--mobile] [--out dir] [--frames 240] [--dist 1.8] [--video] [--label txt]
// Sends both lions to their beds, lets them lie, then steps the clock one frame at a time (1/60 s on the desktop; on the phone
// a real device's uneven 1/60..1/30) with the eye close in front of the lioness, and records every frame each foreleg's joints
// (island metres) and its elbow angle. Per lion and leg it reports, in mm per frame: vMax the largest step of a joint, aRms /
// aMax its frame-to-frame change (a pop or a shake shows here), flips how often a joint's motion reverses (a jitter), and
// eMax the elbow angle's largest step (deg). out/liejit[_m].json holds the series; --video films the lioness's forelegs.
import path from "node:path";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {serve, open} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const mobile = argv.includes("--mobile"), OUT = opt("--out", "/tmp/liejit"), NF = +opt("--frames", 240), DIST = +opt("--dist", 1.8),
  video = argv.includes("--video"), LABEL = opt("--label", "");
fs.mkdirSync(OUT, {recursive: true});
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, mobile ? {iphone: true, log: false} : {log: false, w: 960, h: 720});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.waitForFunction(() => window.__serMd, {timeout: 300000, polling: 500}).catch(() => {});
await page.waitForFunction(() => !document.querySelector("#ld") || getComputedStyle(document.querySelector("#ld")).opacity < .02, {timeout: 180000, polling: 500}).catch(() => {});
await page.addStyleTag({content: "#ld,.p,#snd,#fab,#hd,header,.brand,#info,body>.t,button{display:none!important}"});
await page.evaluate(() => {const gl = document.querySelector("canvas").getContext("webgl2"), d = gl.drawElements.bind(gl);window.__fr = 0;let drew = false;
  gl.drawElements = (...x) => {drew = true;return d(...x)};const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t)});
const fresh = async n => {const f0 = await page.evaluate(() => window.__fr);await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 50}, f0 + n)};

await page.evaluate(() => {const Q = window.__serQA();Q.tod("day");Q.Ct.wind = .35;for (const i of [13, 14]) Q.act(i, "rest");Q.step(30 * 30, 1 / 30);Q.freeze(true)});
const look = d => page.evaluate(d => {const Q = window.__serQA(), a = Q.AG[14], y = Q.gS(a.x, a.z), A = a.yaw + .5;
  Q.lookAt(a.x + Math.sin(A) * d, y + .35 + d * .12, a.z + Math.cos(A) * d, a.x + Math.sin(a.yaw) * .45 * a.s, y + .12, a.z + Math.cos(a.yaw) * .45 * a.s)}, d);
await look(DIST);
const rec = dt => page.evaluate(dt => {const Q = window.__serQA();Q.step(1, dt);const out = {};
  for (const i of [13, 14]) {const a = Q.AG[i], D = a.md;if (!D || !D.rig) continue;D.G.updateMatrixWorld(true);const V = D.G.position.constructor;
    out[i] = {clip: D.r.cur, lv: D.lv, lz: D.lzc ? Array.from(D.lzc) : null, root: D.lzS ? D.lzS.slice() : null, ix: D.rig.feet.filter(f => !f.hind).map(f => [f.A, f.B, f.F].map(b => f.ch.indexOf(b))),
      legs: D.rig.feet.filter(f => !f.hind).map(f => f.ch.map(b => Q.W.worldToLocal(b.getWorldPosition(new V())).toArray()))}}
  return out}, dt);
/* the phone's frames: mostly 1/60, some late (a real device's pacer) */
let sd = 7;const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const dts = Array.from({length: NF}, () => mobile ? [1 / 60, 1 / 60, 1 / 60, 1 / 45, 1 / 30][Math.floor(rnd() * 5)] : 1 / 60);
for (let k = 0; k < 30; k++) await rec(dts[k % dts.length]);
const S = [];let fdir = null;
if (video) {fdir = path.join(OUT, "f" + (mobile ? "_m" : ""));fs.rmSync(fdir, {recursive: true, force: true});fs.mkdirSync(fdir, {recursive: true})}
for (let k = 0; k < NF; k++) {S.push(await rec(dts[k]));
  if (video) {await fresh(1);await page.screenshot({path: path.join(fdir, String(k).padStart(4, "0") + ".jpg"), type: "jpeg", quality: 85})}}
const sub = (a, b) => a.map((x, i) => x - b[i]), len = v => Math.hypot(...v), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const ang = (A, B, F) => {const u = sub(A, B), v = sub(F, B);return Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (len(u) * len(v) || 1)))) * 180 / Math.PI};
const rep = {};
for (const i of ["13", "14"]) {if (!S[0][i]) continue;rep[i] = {clip: S[S.length - 1][i].clip, lv: [...new Set(S.map(s => s[i].lv))], roots: [...new Set(S.map(s => JSON.stringify(s[i].root)))].length, legs: []};
  const nl = S[0][i].legs.length;
  for (let l = 0; l < nl; l++) {const nb = S[0][i].legs[l].length;let vMax = 0, a2 = 0, aMax = 0, n = 0, flips = 0, eMax = 0;const per = [];
    for (let b = 1; b < nb; b++) for (let t = 2; t < S.length; t++) {const p0 = S[t - 2][i].legs[l][b], p1 = S[t - 1][i].legs[l][b], p2 = S[t][i].legs[l][b];
      const v1 = sub(p1, p0), v2 = sub(p2, p1), ac = len(sub(v2, v1)) * 1e3;vMax = Math.max(vMax, len(v2) * 1e3);a2 += ac * ac;n++;aMax = Math.max(aMax, ac);
      if (dot(v1, v2) < 0 && len(v1) > 2e-4 && len(v2) > 2e-4) flips++}
    const [iA, iB, iF] = S[0][i].ix[l].map((x, q, X) => x < 0 ? nb - 3 + q : x), E = S.map(s => {const c = s[i].legs[l];return ang(c[iA], c[iB], c[iF])});
    for (let t = 1; t < E.length; t++) {eMax = Math.max(eMax, Math.abs(E[t] - E[t - 1]));per.push(+Math.abs(E[t] - E[t - 1]).toFixed(3))}
    const pw = S.map(s => s[i].legs[l][nb - 1]);let pMax = 0;for (let t = 1; t < pw.length; t++) pMax = Math.max(pMax, len(sub(pw[t], pw[t - 1])) * 1e3);
    rep[i].legs.push({vMax: +vMax.toFixed(2), aRms: +Math.sqrt(a2 / (n || 1)).toFixed(3), aMax: +aMax.toFixed(2), flips, eMax: +eMax.toFixed(2), pawMax: +pMax.toFixed(2)})}}
console.log(JSON.stringify({mobile, label: LABEL, frames: NF, rep}));
fs.writeFileSync(path.join(OUT, `liejit${mobile ? "_m" : ""}.json`), JSON.stringify({dts, S, rep}));
if (video) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", path.join(fdir, "%04d.jpg"), "-vf",
  `scale=${mobile ? "-2:960" : "-2:720"}${LABEL ? `,drawtext=text='${LABEL}':x=20:y=20:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=8` : ""},format=yuv420p`,
  "-c:v", "libx264", "-crf", "26", path.join(OUT, `legs${mobile ? "_m" : ""}.mp4`)]);
await browser.close();
srv.close();
process.exit(0);
