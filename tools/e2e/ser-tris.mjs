// Where the Serengeti's triangles go: node ser-tris.mjs [--mobile] [--view overview|lion|herd|low|all] [--freeze]. Sums each visible
// mesh's triangles (times its instance count) by kind, and notes which kinds also draw into the shadow map and the pond's
// mirror. "scene" is every visible mesh; "drawn" is what the eye's pass submits: meshes on the camera's layers that pass
// three's frustum test (the models and other unculled meshes always count).
// Views: overview (the default orbit), lion (the closest the orbit lets one come to the male's head on Pride Rock: 1.2 m,
// four island metres), herd (as close to the elephant cow), low (a wide look across the plain from near the ground).
// Each view also reports calls, the GL draw calls of a drawn frame (all passes; the most of the view's last ten). --shots DIR also saves each view, the panel hidden, as DIR/<view>_<mobile|desktop>.png
import path from "node:path";
import fs from "node:fs";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const mobile = process.argv.includes("--mobile");
const vi = process.argv.indexOf("--view"), want = vi > 0 ? process.argv[vi + 1] : "overview";
const si = process.argv.indexOf("--shots"), SHOTS = si > 0 ? process.argv[si + 1] : null;
const FREEZE = process.argv.includes("--freeze");
const views = want === "all" ? ["overview", "lion", "herd", "low"] : [want];
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
/* draw calls: every draw the GL makes, summed per drawn frame (the shadow map's and the mirror's passes too), the most of the last ten */
await page.evaluate(() => {const gl = document.querySelector("canvas").getContext("webgl2");window.__dc = 0;window.__dcF = 0;
  for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {const f = gl[k].bind(gl);gl[k] = (...x) => {window.__dc++;return f(...x)}}
  const L = window.__dcL = [];const t = () => {if (window.__dc) {L.push(window.__dc);if (L.length > 10) L.shift();window.__dcF = Math.max(...L);window.__dc = 0}requestAnimationFrame(t)};requestAnimationFrame(t)});
await page.waitForFunction(() => window.__serMd, {timeout: 300000, polling: 500}).catch(() => {});
await sleep(4000);
/* --freeze: the clock is held once the models are in (as ser-closeup does), so the herds stand still and two builds count
   close to the same views; each placed view is then stepped a second of game time for the levels of detail
   and the grass to follow the eye */
if (FREEZE) await page.evaluate(() => window.__serQA().freeze(true));
const count = () => page.evaluate(() => {
  const Q = window.__serQA(), cam = Q.De, out = {};
  cam.updateMatrixWorld();
  const e = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements, pl = [];
  for (const [s, j] of [[-1, 0], [1, 0], [1, 1], [-1, 1], [-1, 2], [1, 2]]) {
    const a = e[3] + s * e[j], b = e[7] + s * e[4 + j], c = e[11] + s * e[8 + j], d = e[15] + s * e[12 + j], l = Math.hypot(a, b, c);
    pl.push([a / l, b / l, c / l, d / l]);
  }
  const inF = o => {
    if (!o.frustumCulled) return true;
    const bs = o.isInstancedMesh ? (o.boundingSphere || (o.computeBoundingSphere(), o.boundingSphere)) : (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere));
    if (!bs) return true;
    const c = bs.center.clone().applyMatrix4(o.matrixWorld), r = bs.radius * o.matrixWorld.getMaxScaleOnAxis();
    return pl.every(q => q[0] * c.x + q[1] * c.y + q[2] * c.z + q[3] >= -r);
  };
  Q.root.traverse(o => {
    if (!(o.isMesh || o.isPoints) || !o.visible) return;
    let p = o, vis = true;while (p) {if (!p.visible) vis = false;p = p.parent}if (!vis) return;
    const g = o.geometry, n = g.index ? g.index.count / 3 : g.attributes.position.count / 3, k = o.isInstancedMesh ? o.count : 1, t = Math.round(n * k);
    const key = (o.material && o.material.customProgramCacheKey && o.material.customProgramCacheKey().slice(0, 12)) || o.material.type;
    const e = out[key] || (out[key] = {meshes: 0, tris: 0, drawn: 0, shadow: 0, mirror: 0});
    e.meshes++;e.tris += t;if (o.layers.test(cam.layers) && inF(o)) e.drawn += t;
    if (o.castShadow) e.shadow += t;if (o.userData.refl) e.mirror += t});
  return out});
const put = v => page.evaluate(v => {
  const Q = window.__serQA(), A = Q.AG, h = Q.mdHead(13).H;
  if (v === "lion") {const y = A[13].yaw + .75;Q.lookAt(h.x + Math.sin(y) * 4, h.y + .75, h.z + Math.cos(y) * 4, h.x, h.y - .12, h.z)}
  /* from the side of the elephant cow where the ground runs most level (not into a kopje) */
  if (v === "herd") {const a = A[0], g = Q.gH(a.x, a.z);let best = null;
    for (let i = 0; i < 12; i++) {const t = i / 12 * Math.PI * 2, x = a.x + Math.sin(t) * 4.5, z = a.z + Math.cos(t) * 4.5, e = Math.abs(Q.gH(x, z) - g);if (!best || e < best[0]) best = [e, x, z]}
    Q.lookAt(best[1], g + 2.2, best[2], a.x, g + 1.3, a.z)}
  if (v === "low") Q.lookAt(-21, Q.gH(-21, 12) + 1.6, 12, 8, Q.gH(8, -4) + .6, -4);
}, v);
const res = {};
if (SHOTS) fs.mkdirSync(SHOTS, {recursive: true});
if (SHOTS || FREEZE) {await page.evaluate(() => {const s = document.createElement("style");
  s.textContent = ".p,#snd,#fab,#hd,header,.brand,#info,body>.t{display:none!important}";document.head.appendChild(s);
  /* frames that reach the canvas: software GL takes seconds over one, so a shot waits for fresh ones */
  const gl = document.querySelector("canvas").getContext("webgl2"), d = gl.drawElements.bind(gl);window.__fr = 0;let drew = false;
  gl.drawElements = (...x) => {drew = true;return d(...x)};const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t)})}
const fresh = async n => {const f0 = await page.evaluate(() => window.__fr);await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 200}, f0 + n)};
for (const v of views) {
  if (v !== "overview") await put(v);
  /* after a drawn frame, which brings the held clock's idea of where the eye is up to the move */
  if (FREEZE) await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {window.__serQA().step(30, 1 / 30);r()}))));
  /* held, the count waits for drawn frames rather than wall time (a busy machine draws fewer in the same seconds) */
  await page.evaluate(() => {window.__dcL.length = 0;window.__dcF = 0});
  if (FREEZE) await fresh(3);else if (v !== "overview") await sleep(12000);
  const r = await count(), rows = Object.entries(r).sort((a, b) => b[1].drawn - a[1].drawn);
  console.log(`-- ${v} (${mobile ? "mobile" : "desktop"})`);
  for (const [k, x] of rows) console.log(k.padEnd(14), JSON.stringify(x));
  res[v] = {scene: rows.reduce((s, [, x]) => s + x.tris, 0), drawn: rows.reduce((s, [, x]) => s + x.drawn, 0), calls: 0};
  if (FREEZE) await fresh(10);else await sleep(3000);res[v].calls = await page.evaluate(() => window.__dcF);
  console.log("total", res[v].scene, "drawn", res[v].drawn);
  console.log("lions", JSON.stringify(await page.evaluate(() => {const Q = window.__serQA();return Q.AG.filter(a => a.lion).map(a => ({lv: a._lv, off: !!a.off, px: Math.round(a.px), scr: Q.onScr && +Q.onScr(a.x, a.md.gy + a._sz * a.s * .5, a.z, a._sz * a.s * .5).toFixed(2), area: Q.onScr && +Q.onScr.area().toFixed(3)}))})));
  if (SHOTS) {await fresh(3);if (v === "overview") {await sleep(4000);await fresh(2)}await page.screenshot({path: path.join(SHOTS, `${v}_${mobile ? "mobile" : "desktop"}.png`)})}
}
console.log("SUMMARY", JSON.stringify({mobile, ...res}));
await browser.close();srv.close();
