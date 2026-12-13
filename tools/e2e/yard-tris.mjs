// Where a courtyard's triangles go: node tools/e2e/yard-tris.mjs [--origin URL] [--yard def] [--mobile] [--top 25]
// Lists the visible meshes of the whole scene (the yard, the shared island, sky, cloud sea, weather) by triangles x instances,
// grouped by the yard group they hang under, with the totals for the yard's own group and for the rest.
import puppeteer from "puppeteer-core";
import {CHROME, ARGS} from "./ser-lib.mjs";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const ORIGIN = arg("origin", "http://127.0.0.1:8000"), Y = arg("yard", "def"), TOP = +arg("top", 25), mobile = process.argv.includes("--mobile");
const IPH = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 1800000, args: ARGS});
const page = await browser.newPage();
if (mobile) {await page.setUserAgent(IPH);await page.setViewport({width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true})}
else await page.setViewport({width: 900, height: 560});
await page.evaluateOnNewDocument(() => {window.__cyNoHold = true;try {localStorage.setItem("cyCol", "1")} catch {}});
await page.goto(`${ORIGIN}/${Y === "def" ? "" : Y + "/"}?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000});
await page.waitForFunction(() => window.__ready && window.__firstFrame, {timeout: 900000, polling: 250});
await page.waitForFunction(() => !window.__XP || window.__XP.S.built && Object.values(window.__XP.S.yard).some(v => v !== null), {timeout: 900000, polling: 500});
const s = arg("season", "");
if (s) await page.evaluate(s => {document.querySelector(`[data-s="${s}"]`).click();window.__warp(25)}, s);
await new Promise(r => setTimeout(r, 3000));
await page.waitForFunction(() => !window.__XP || !window.__XP.S.bq, {timeout: 900000, polling: 250});
const r = await page.evaluate(TOP => {
  const {Jt: root, Ci} = window.__C(), yx = window.__yx, out = [], grp = {};
  const yardG = new Set([Ci, ...Object.values(yx.b).map(b => b && b.G)].filter(Boolean)), xpR = window.__XP && window.__XP.S.root;
  root.updateMatrixWorld();
  root.traverse(o => {
    /* layer-0 meshes are the triangle budget's undrawn proxies; their LOD chunks are counted instead */
    if (!(o.isMesh || o.isLine) || !o.visible || o.layers.mask === 0) return;
    let p = o, vis = true, g = "shared";while (p) {if (!p.visible) vis = false;if (yardG.has(p)) g = "yard";if (p === xpR) g = "polish";p = p.parent}if (!vis) return;
    const G = o.geometry;if (!G || !G.attributes.position) return;
    const n = G.index ? G.index.count / 3 : G.attributes.position.count / 3, k = o.isInstancedMesh ? o.count : 1, t = Math.round(n * k);
    if (G.drawRange && G.drawRange.count !== Infinity && !o.isInstancedMesh) {}
    grp[g] = (grp[g] || 0) + t;
    const c = o.material && o.material.color ? "#" + o.material.color.getHexString() : "";
    out.push({g, t, n: Math.round(n), k, type: G.type, c, sh: o.castShadow ? 1 : 0, name: o.name || ""});
  });
  out.sort((a, b) => b.t - a.t);
  return {grp, top: out.slice(0, TOP), meshes: out.length};
}, TOP);
console.log(Y, mobile ? "mobile" : "desktop", JSON.stringify(r.grp), "meshes", r.meshes);
for (const x of r.top) console.log(String(x.t).padStart(8), x.g.padEnd(7), x.type.padEnd(22), "n", x.n, "x", x.k, x.c, x.sh ? "shadow" : "");
await browser.close();
