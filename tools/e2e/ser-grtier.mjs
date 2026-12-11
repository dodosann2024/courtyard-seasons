// Does the grass keep its colour across its tiers? node ser-grtier.mjs [--mobile] [--out dir] [--views kopje,lionrest] [--tods sunrise,day,sunset] [--winds 0.05,1] [--set js]
// Holds the clock and films each view three times: as it is drawn (blades near, cards from ~15 m), every chunk as blades,
// every chunk as cards. Per screen row it averages the grass pixels (animals hidden) and reports how far the drawn frame's
// brightness and tint stray from the all-blades and all-cards frames: a band where the tiers meet shows as a step there.
// "jump" is the largest change of the drawn frame's luminance between neighbouring row groups, beyond what the all-blades
// frame has at the same rows (the light's own falloff); "bl/ca" is the all-blades over all-cards luminance where both cover.
import path from "node:path";
import fs from "node:fs";
import {serve, open, sleep} from "./ser-lib.mjs";
import {PNG} from "./png.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const mobile = argv.includes("--mobile"), OUT = opt("--out", "/tmp/grtier");
const VIEWS = {kopje: [6.5, 4.2, 10.5, 15.2, .9, 1.8], lionrest: [21, 4.5, 6, 15.5, 1.8, 1.6], usrlion: [34, 15, 5, 8, 0, 1.5], plain: [-14, 2.2, 8, 0, .3, -2]};
const views = opt("--views", "kopje,lionrest,usrlion").split(","), tods = opt("--tods", "sunrise,day,sunset").split(","), winds = opt("--winds", "0.05,1").split(",").map(Number);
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
const G = 12;
function rows(file) {
  const im = PNG.decode(fs.readFileSync(file)), {width: w, height: h, data} = im, out = [];
  for (let g = 0; g < G; g++) {let n = 0, L = 0, r = 0, gg = 0, b = 0;
    for (let y = Math.floor(h * (.3 + .7 * g / G)); y < Math.floor(h * (.3 + .7 * (g + 1) / G)); y += 2) for (let x = 0; x < w; x += 2) {
      const o = (y * w + x) * 4, R = data[o], Gc = data[o + 1], B = data[o + 2];
      if (!(Gc > R * .75 && Gc > B * 1.1 && Gc > 18)) continue;n++;r += R;gg += Gc;b += B}
    out.push(n > 200 ? {L: (.3 * r + .59 * gg + .11 * b) / n, r: r / n, g: gg / n, b: b / n, n} : null)}
  return out}
const SET = opt("--set", null);if (SET) await page.evaluate(SET);
const res = [];
for (const v of views) for (const tod of tods) for (const wind of winds) {
  await page.evaluate(([cam, tod, wind]) => {const Q = window.__serQA();Q.freeze(false);Q.solo([99]);Q.tod(tod);Q.Ct.wind = wind;Q.lookAt(...cam);Q.step(60, 1 / 30);Q.freeze(true)}, [VIEWS[v], tod, wind]);
  const R = {};
  for (const [k, t] of [["drawn", 0], ["blades", 1], ["cards", 2]]) {
    await page.evaluate(t => new Promise(r => requestAnimationFrame(() => {const Q = window.__serQA();Q.grLv(t);Q.step(1, 0);r()})), t);
    await fresh(3);const f = path.join(OUT, `${v}_${tod}_w${wind}_${k}${mobile ? "_m" : ""}.png`);await page.screenshot({path: f});R[k] = rows(f)}
  let jump = 0, blca = [];
  for (let g = 1; g < G; g++) {const a = R.drawn[g - 1], b = R.drawn[g], c = R.blades[g - 1], d = R.blades[g];
    if (a && b && c && d) jump = Math.max(jump, Math.abs(Math.log(b.L / a.L) - Math.log(d.L / c.L)))}
  for (let g = 0; g < G; g++) if (R.blades[g] && R.cards[g]) blca.push(R.blades[g].L / R.cards[g].L);
  const tint = (x) => x ? +(x.g / (x.r + x.g + x.b)).toFixed(3) : null;
  const row = {view: v, tod, wind, mobile, jump: +jump.toFixed(3), blca: blca.map(x => +x.toFixed(2)), Ldrawn: R.drawn.map(x => x && Math.round(x.L)), tintDrawn: R.drawn.map(tint), tintCards: R.cards.map(tint)};
  res.push(row);console.log(JSON.stringify(row));
}
await page.evaluate(() => window.__serQA().grLv(0));
fs.writeFileSync(path.join(OUT, `grtier${mobile ? "_m" : ""}.json`), JSON.stringify(res, null, 1));
console.log("SUMMARY", JSON.stringify({mobile, worstJump: Math.max(...res.map(r => r.jump)), blcaMean: +(res.flatMap(r => r.blca).reduce((a, b) => a + b, 0) / Math.max(1, res.flatMap(r => r.blca).length)).toFixed(3)}));
await browser.close();
srv.close();
