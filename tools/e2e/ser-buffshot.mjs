// The herd from above on the user's phone: node ser-buffshot.mjs [--out dir] [--desktop] [--sp bufB,bufF,...] [--ids 6,8] [--only top|close|mid] [--view up,off,name,yaw]
// The clock is held by day; for the default orbit view and then each animal of the species asked for (the buffalo by
// default), an eye some 6 m up and 4 m off it, looking down at its back, then 3.5 m up and 2 m off, then 12 m up and 9 m off (the phone draws it from LODM there): a PNG each, and the
// level each animal is drawn at. ROOT=/other/checkout for the before.
import path from "node:path";
import fs from "node:fs";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), opt = (k, d) => {const i = argv.indexOf(k);return i >= 0 ? argv[i + 1] : d};
const desk = argv.includes("--desktop"), OUT = opt("--out", "/tmp/buffshot"),
  SP = opt("--sp", "bufB,bufF,bufC").split(","), IDS = opt("--ids", ""), NOSH = argv.includes("--noshadow"), ONLY = opt("--only", ""), VIEW = opt("--view", "");
fs.mkdirSync(OUT, {recursive: true});
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, desk ? {log: false, w: 1280, h: 800} : {iphone: true, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.waitForFunction(() => window.__serMd, {timeout: 300000, polling: 500}).catch(() => {});
await page.waitForFunction(() => !document.querySelector("#ld") || getComputedStyle(document.querySelector("#ld")).opacity < .02, {timeout: 180000, polling: 500}).catch(() => {});
await page.addStyleTag({content: "#ld,.p,#snd,#fab,#hd,header,.brand,#info,body>.t{display:none!important}"});
await sleep(3000);
await page.evaluate(() => {const Q = window.__serQA();Q.tod("day");Q.hour(null);Q.freeze(true);
  const gl = document.querySelector("canvas").getContext("webgl2"), d = gl.drawElements.bind(gl);window.__fr = 0;let drew = false;
  gl.drawElements = (...x) => {drew = true;return d(...x)};const t = () => {if (drew) {window.__fr++;drew = false}requestAnimationFrame(t)};requestAnimationFrame(t)});
const settle = async js => {for (let k = 0; k < 3; k++) {const f0 = await page.evaluate(`(()=>{${js};window.__serQA().step(8,1/30);return window.__fr})()`);
  await page.waitForFunction(f => window.__fr >= f, {timeout: 900000, polling: 100}, f0 + 2)}};
const tag = (desk ? "_d" : "_ip") + (NOSH ? "_nosh" : "");
await settle("");
await page.screenshot({path: path.join(OUT, "orbit" + tag + ".png")});
const ids = await page.evaluate(sp => window.__serQA().AG.map((a, i) => sp.includes(a.geo) && a.md ? i : -1).filter(i => i >= 0), SP);
if (NOSH) await page.evaluate(() => {for (const a of window.__serQA().AG) if (a.md) a.md.inner.traverse(o => {if (o.isMesh && o.name !== "PROXY") o.receiveShadow = false})});
if (IDS) ids.splice(0, ids.length, ...IDS.split(",").map(Number));
const lv = [];
for (const i of ids) for (const [up, off, nm, dy] of (VIEW ? [VIEW.split(",").map((v, k) => k === 2 ? v : +v)] : [[6, 4, "top", 2.2], [3.5, 2, "close", 2.2], [12, 9, "mid", 2.2]]).filter(v => !ONLY || v[2] === ONLY)) {
  const js = `const Q=window.__serQA(),a=Q.AG[${i}],y=a.yaw+${dy};Q.lookAt(a.x+Math.sin(y)*${off},(a.y||0)+${up},a.z+Math.cos(y)*${off},a.x,(a.y||0)+.6,a.z)`;
  await settle(js);
  lv.push(await page.evaluate(i => {const a = window.__serQA().AG[i];return {i, sp: a.geo, lv: a.md.lv}}, i));
  await page.screenshot({path: path.join(OUT, `${nm}_${i}${tag}.png`)});
}
console.log(JSON.stringify(lv));
await browser.close();srv.close && srv.close();process.exit(0);
