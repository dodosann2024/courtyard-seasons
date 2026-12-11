// The starlings' triangles when the flock sweeps past the eye: node ser-flock.mjs [--mobile]. Puts the flock in its
// murmuration, then sets the eye at a few distances from the cloud's centre (looking at it, and from inside it looking out)
// and steps the scene; reports the meshed birds (whole and light), their triangles and the worst of them.
// ROOT=/other/checkout measures another build (main, for the before).
import path from "node:path";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const mobile = process.argv.includes("--mobile");
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await sleep(2000);
const r = await page.evaluate(() => {
  const Q = window.__serQA(), MU = Q.MU, out = [];
  Q.mur("mur");Q.freeze(true);
  const tri = m => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  for (const d of [0, 3, 6, 10, 16, 24]) for (const s of [0, 1, 2, 3]) {
    const C = MU.C, a = s * Math.PI / 2, x = C.x + Math.sin(a) * d, z = C.z + Math.cos(a) * d, y = C.y + (d ? 1 : 0);
    if (d) Q.lookAt(x, y, z, C.x, C.y, C.z);else Q.lookAt(C.x, C.y, C.z, C.x + Math.sin(a) * 10, C.y, C.z + Math.cos(a) * 10);
    Q.De.updateMatrixWorld();Q.murSync();
    const h = MU.im.visible ? MU.im.count : 0, l = MU.imL.visible ? MU.imL.count : 0;
    out.push({d, s, whole: h, light: l, tris: Math.round(h * tri(MU.im) + l * tri(MU.imL))});
  }
  return {n: MU.n, triWhole: tri(MU.im), triLight: tri(MU.imL), rows: out};
});
const worst = r.rows.reduce((m, x) => x.tris > m.tris ? x : m, {tris: 0});
for (const x of r.rows) console.log(JSON.stringify(x));
console.log("SUMMARY", JSON.stringify({mobile, birds: r.n, triWhole: r.triWhole, triLight: r.triLight, worst}));
await browser.close();
srv.close();
