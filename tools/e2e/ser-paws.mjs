// Do the lions lying on the pride rock rest on it? node ser-paws.mjs [--mobile] [--out dir] [--sim 30] [--shots]
// Sends both lions to their beds, lets them lie down, holds the clock and, per lion, measures the gap between the stone (or
// ground) and the underside of the body: the lowest skinned vertex near each forepaw, each hind paw and the chest, less the
// height of the rock under it (+ floats, − sinks in). With --shots it films each lion close up from four sides and from
// mid distance.
import path from "node:path";
import fs from "node:fs";
import {serve, open} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const mobile = argv.includes("--mobile"), OUT = opt("--out", "/tmp/paws"), SIM = +opt("--sim", 30), shots = argv.includes("--shots");
fs.mkdirSync(OUT, {recursive: true});
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.waitForFunction(() => window.__serMd, {timeout: 300000, polling: 500}).catch(() => {});
await page.waitForFunction(() => !document.querySelector("#ld") || getComputedStyle(document.querySelector("#ld")).opacity < .02, {timeout: 180000, polling: 500}).catch(() => {});
await page.addStyleTag({content: "#ld,.p,#snd,#fab,#hd,header,.brand,#info,body>.t,button{display:none!important}"});
await page.evaluate(() => {const gl = document.querySelector("canvas").getContext("webgl2"), d = gl.drawElements.bind(gl);window.__fr = 0;let drew = false;
  gl.drawElements = (...x) => {drew = true;return d(...x)};const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t)});
const fresh = async n => {const f0 = await page.evaluate(() => window.__fr);await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 200}, f0 + n)};

const measure = () => page.evaluate(() => {const Q = window.__serQA(), out = [];
  for (const i of [13, 14]) {const a = Q.AG[i], D = a.md;if (!D || !D.rig) {out.push({i, err: "no model"});continue}
    D.G.updateMatrixWorld(true);const ms = [];D.inner.traverse(o => {if (o.isSkinnedMesh && o.visible) ms.push(o)});
    const toI = v => Q.W.worldToLocal(v), V = D.G.position.constructor;
    const fz = Math.sin(a.yaw), fx = Math.cos(a.yaw);
    /* the probes: each paw's pad bone, and the chest, a third of the body forward of the root */
    const pr = D.rig.feet.map(f => ({k: (f.hind ? "hind" : "fore") + (f.side > 0 ? "L" : "R"), p: toI(f.F.getWorldPosition(new V())), m: 1e9}))
      .concat(D.rig.feet.filter(f => !f.hind).map(f => ({k: "elbow" + (f.side > 0 ? "L" : "R"), p: toI(f.B.getWorldPosition(new V())), m: 1e9, r: .09 * a.s})));
    const L = D.C.len * a.s;pr.push({k: "chest", p: new V(a.x + Math.sin(a.yaw) * L * .22, 0, a.z + Math.cos(a.yaw) * L * .22), m: 1e9, r: .2 * a.s});
    const v = new V();
    /* the chest counts the body's own skin, the forepaws and elbows only the forelegs' */
    const fore = new Set();for (const f of D.rig.feet) if (!f.hind) for (const b of f.ch) if (b !== f.A) fore.add(b);
    for (const m of ms) {const n = m.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 20000)), SI = m.geometry.attributes.skinIndex, SW = m.geometry.attributes.skinWeight, B = m.skeleton.bones;
      for (let k = 0; k < n; k += st) {let fw = 0;for (let j = 0; j < 4; j++) if (fore.has(B[SI.getComponent(k, j)])) fw += SW.getComponent(k, j);
        m.getVertexPosition(k, v);v.applyMatrix4(m.matrixWorld);toI(v);
        for (const q of pr) {if (q.k === "chest" ? fw > .5 : /fore|elbow/.test(q.k) && fw < .5) continue;
          const r = q.r || .14 * a.s, dx = v.x - q.p.x, dz = v.z - q.p.z;if (dx * dx + dz * dz > r * r) continue;
          const g = v.y - Q.gS(v.x, v.z);if (g < q.m) q.m = g}}}
    const lift = {};for (const q of pr) lift[q.k] = q.m > 1e8 ? null : +q.m.toFixed(3);
    out.push({i, clip: D.r.cur, down: +a.down.toFixed(2), x: +a.x.toFixed(2), z: +a.z.toFixed(2), yaw: +a.yaw.toFixed(2), gy: +D.gy.toFixed(3), gS: +Q.gS(a.x, a.z).toFixed(3), rock: Q.rkH(a.x, a.z) > -90, gap: lift, lv: D.lv, lzc: D.lzc ? Array.from(D.lzc, x => +x.toFixed(3)) : null, meshes: ms.map(m => m.name + ":" + m.geometry.attributes.position.count),
      paws: pr.filter(q => !/chest|elbow/.test(q.k)).map(q => [q.k, +q.p.x.toFixed(2), +q.p.y.toFixed(2), +q.p.z.toFixed(2), +Q.gS(q.p.x, q.p.z).toFixed(2)])})}
  return out});

await page.evaluate(sim => {const Q = window.__serQA();Q.tod("day");Q.Ct.wind = .35;for (const i of [13, 14]) Q.act(i, "rest");Q.step(Math.round(sim * 30), 1 / 30);Q.freeze(true)}, SIM);
await fresh(2);
const M = await measure();
for (const r of M) console.log(JSON.stringify(r));
fs.writeFileSync(path.join(OUT, `paws${mobile ? "_m" : ""}.json`), JSON.stringify(M, null, 1));
/* --rig: each foreleg's chain as it lies (island metres) and the rock under each joint */
if (argv.includes("--rig")) console.log(JSON.stringify(await page.evaluate(() => {const Q = window.__serQA();return [13, 14].map(i => {const a = Q.AG[i], D = a.md, V = D.G.position.constructor;
  return {i, yaw: a.yaw, legs: D.rig.feet.map(f => ({hind: f.hind, side: f.side, k: f.k, ch: f.ch.map(b => {const p = Q.W.worldToLocal(b.getWorldPosition(new V()));return [b.name, +p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +Q.gS(p.x, p.z).toFixed(3)]})}))}})})));
if (shots) for (const r of M) {if (r.err) continue;
  for (const [nm, ang, d, h] of [["front", 0, 3.2, .6], ["side", Math.PI / 2, 3.2, .5], ["back34", 2.4, 3.6, .9], ["side2", -Math.PI / 2, 3.2, .5], ["low", .5, 2.4, .15], ["mid", .9, 11, 3]]) {
    await page.evaluate(([r, ang, d, h]) => {const Q = window.__serQA(), a = Q.AG[r.i], y = Q.gS(a.x, a.z), A = a.yaw + ang;
      Q.lookAt(a.x + Math.sin(A) * d, y + h + .45, a.z + Math.cos(A) * d, a.x + Math.sin(a.yaw) * .35, y + .35, a.z + Math.cos(a.yaw) * .35);Q.step(1, 0)}, [r, ang, d, h]);
    await fresh(3);await page.screenshot({path: path.join(OUT, `lion${r.i}_${nm}${mobile ? "_m" : ""}.png`)});
    const m = (await measure()).find(x => x.i === r.i);console.log("shot", r.i, nm, JSON.stringify({lv: m.lv, gap: m.gap}))}}
await browser.close();
srv.close();
