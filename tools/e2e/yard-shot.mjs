// Courtyard proof shots and measurements for the five floating yards (def, jp, cn, kr, eu): each yard opened on its own page,
// each season set from the panel, the panel hidden, and the overview plus close-ups saved as PNG. Also reports, per yard,
// the first-frame time (window.__firstFrame), the triangles the eye's pass draws (visible meshes x instances inside the
// frustum, as ser-tris counts them), the triangles WebGL is asked to draw per frame (every pass), and frames per second.
// Usage: node tools/e2e/yard-shot.mjs --origin http://127.0.0.1:8000 --out DIR [--mobile] [--yards def,jp] [--seasons 0,1,2,3]
//        [--night] [--views overview,close] [--fps 6] [--weather snow]
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import {CHROME, ARGS, sleep} from "./ser-lib.mjs";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const ORIGIN = arg("origin", "http://127.0.0.1:8000"), OUT = arg("out", "artifacts/yards");
const mobile = process.argv.includes("--mobile"), night = process.argv.includes("--night");
const yards = arg("yards", "def,jp,cn,kr,eu").split(","), seasons = arg("seasons", "0,1,2,3").split(",").map(Number);
const views = arg("views", "overview,close").split(","), FPS_S = +arg("fps", 6), WX = arg("weather", "");
const IPH = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
/* close-up cameras per yard: [position, target] in island metres */
const GEN = [[[4.6, 1.5, 6.8], [0.4, 0.25, 1.2]], [[-2.6, 2.2, 13.2], [-1.2, -0.4, 7.4]], [[3, 0.6, 18.5], [0, -2.2, 0]], [[15.5, 0.8, 13.5], [7.2, -1.8, 5.2]]];
const CLOSE = {def: GEN, jp: GEN, cn: GEN, kr: GEN, eu: GEN};
if (process.env.CLOSE) Object.assign(CLOSE, JSON.parse(fs.readFileSync(process.env.CLOSE, "utf8")));
fs.mkdirSync(OUT, {recursive: true});
const res = {};

const count = page => page.evaluate(() => {
  const {De: cam, Jt: root} = window.__C();
  cam.updateMatrixWorld();root.updateMatrixWorld();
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
  let scene = 0, drawn = 0, meshes = 0;
  root.traverse(o => {
    if (!(o.isMesh || o.isPoints || o.isLine) || !o.visible || o.layers.mask === 0) return;
    let p = o, vis = true;while (p) {if (!p.visible) vis = false;p = p.parent}if (!vis) return;
    const g = o.geometry;if (!g || !g.attributes.position) return;
    const n = o.isPoints ? 0 : g.index ? g.index.count / 3 : g.attributes.position.count / 3, k = o.isInstancedMesh ? o.count : 1, t = Math.round(n * k);
    meshes++;scene += t;if (o.layers.test(cam.layers) && inF(o)) drawn += t;
  });
  return {scene, drawn, meshes};
});

async function run(y) {
  const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 1800000, args: ARGS});
  const page = await browser.newPage();
  if (mobile) {await page.setUserAgent(IPH);await page.setViewport({width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true})}
  else await page.setViewport({width: 1440, height: 900});
  page.on("pageerror", e => console.log("  [pageerror]", String(e).slice(0, 400)));
  page.on("console", m => {if (m.type() === "error" || m.type() === "warning") console.log("  [page]", m.type(), m.text().slice(0, 300))});
  await page.evaluateOnNewDocument(() => {
    try {localStorage.setItem("cyCol", "1");localStorage.removeItem("cyStyle")} catch {}
    window.__glTris = 0;window.__glFrames = 0;window.__glCalls = 0;window.__cyNoHold = true;
    /* every draw call of every pass; a frame counts once it drew something */
    const G = WebGL2RenderingContext.prototype;let drew = false;
    const tri = (m, n, k = 1) => {drew = true;window.__glCalls++;if (m === 4) window.__glTris += n / 3 * k;else if (m === 5) window.__glTris += (n - 2) * k};
    const de = G.drawElements, da = G.drawArrays, dei = G.drawElementsInstanced, dai = G.drawArraysInstanced;
    G.drawElements = function (m, n, t, o) {tri(m, n);return de.call(this, m, n, t, o)};
    G.drawArrays = function (m, f, n) {tri(m, n);return da.call(this, m, f, n)};
    G.drawElementsInstanced = function (m, n, t, o, k) {tri(m, n, k);return dei.call(this, m, n, t, o, k)};
    G.drawArraysInstanced = function (m, f, n, k) {tri(m, n, k);return dai.call(this, m, f, n, k)};
    const raf = () => {if (drew) {window.__glFrames++;drew = false}requestAnimationFrame(raf)};requestAnimationFrame(raf);
  });
  const url = `${ORIGIN}/${y === "def" ? "" : y + "/"}?nosw=1`;
  const t0 = Date.now();
  await page.goto(url, {waitUntil: "domcontentloaded", timeout: 600000});
  await page.waitForFunction(() => window.__ready && window.__firstFrame, {timeout: 900000, polling: 250});
  await page.waitForFunction(() => !window.__XP || window.__XP.S.built && Object.values(window.__XP.S.yard).some(v => v !== null), {timeout: 900000, polling: 500});
  const load = await page.evaluate(() => +(window.__firstFrame / 1000).toFixed(2));
  await page.addStyleTag({content: ".p,#snd,#fab,#hd,header,.brand,#info,body>.t,#tp,#ld,.ld{display:none!important}"});
  /* the yard's own opening camera, held still (no auto orbit) for every overview */
  const home = await page.evaluate(() => {const C = window.__C();window.__orbit && window.__orbit(false);
    return [C.De.position.toArray(), C.Ce.target.toArray()]});
  const out = res[y] = {load, wall: +((Date.now() - t0) / 1000).toFixed(1), seasons: {}};
  for (const s of seasons) {
    await page.evaluate((s, night, WX) => {
      document.querySelector(`[data-s="${s}"]`).click();
      const n = document.querySelector("#night");
      const isN = n.classList.contains("on");
      if (night !== isN) n.click();
      if (WX) {const b = document.querySelector(`[data-m="${WX}"]`);b && b.click()}
      else {const b = document.querySelector('[data-m="sun"]');b && b.click()}
    }, s, night, WX);
    /* the season cross-fade, snow cover and the yard's own seasonal swaps run on game time, which software GL's slow
       frames hold back (a frame steps at most 50 ms): step 25 s of it at once, then let a few frames draw */
    await page.evaluate(() => window.__warp(25));
    await sleep(3000);
    /* the triangle budget pass runs time-sliced after a yard or season first shows */
    await page.waitForFunction(() => !window.__XP || !window.__XP.S.bq, {timeout: 900000, polling: 250});
    const xe = await page.evaluate(() => window.__XPerr ? String(window.__XPerr.stack || window.__XPerr) : null);
    if (xe) console.log("  [XPerr]", xe.slice(0, 600));
    const sv = out.seasons[s] = {};
    for (const v of views) {
      const cams = v === "overview" ? [null] : CLOSE[y];
      for (let ci = 0; ci < cams.length; ci++) {
        const name = v === "overview" ? "overview" : `close${ci + 1}`;
        if (cams[ci]) await page.evaluate(c => window.__cam(c[0], c[1]), cams[ci]);
        else await page.evaluate(c => window.__cam(c[0], c[1]), home);
        await sleep(2500);
        const f0 = await page.evaluate(() => window.__glFrames);
        await page.waitForFunction(f => window.__glFrames >= f + 2, {timeout: 600000, polling: 100}, f0);
        const file = path.join(OUT, `${y}_s${s}${night ? "n" : ""}${WX ? "_" + WX : ""}_${name}_${mobile ? "mobile" : "desktop"}.png`);
        await page.screenshot({path: file});
        if (name === "overview") {
          const c = await count(page);
          const g = await page.evaluate(async S => {const a = window.__glTris, f = window.__glFrames, dc = window.__glCalls, t = performance.now();
            await new Promise(r => setTimeout(r, S * 1000));
            const n = window.__glFrames - f;return {fps: +(n / ((performance.now() - t) / 1000)).toFixed(2), glTris: Math.round((window.__glTris - a) / Math.max(1, n)), calls: Math.round((window.__glCalls - dc) / Math.max(1, n))}}, FPS_S);
          Object.assign(sv, c, g);
          console.log(y, "season", s, JSON.stringify(sv));
        }
      }
    }
  }
  await browser.close();
}

for (const y of yards) await run(y);
const tag = `${mobile ? "mobile" : "desktop"}${night ? "_night" : ""}${WX ? "_" + WX : ""}`;
fs.writeFileSync(path.join(OUT, `metrics_${tag}.json`), JSON.stringify(res, null, 1));
console.log("SUMMARY", JSON.stringify(res));
