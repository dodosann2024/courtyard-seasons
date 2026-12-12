// The desert once it is in, against another build (main): the same desert page in desktop Chromium (SwiftShader) with the same
// random numbers (a seeded Math.random), the same date, the simulation frozen at the same time of day and weather and the same
// camera, screenshot in each; reports the share of pixels that differ (any channel by more than TOL) and the largest channel
// difference per view, and the same for the reference build against itself (two loads), which is the floor of what differs
// from load to load anyway (the animals are where the simulation had them when it was frozen). The page's clock is stopped for the
// shots, and what the frame is drawn from besides the desert's own state (fog, camera, the fog its shaders copy, layers) is compared
// exactly (inputs). What moves with time is drawn from what the page has accumulated over its frames (the app's clock adds each
// frame's time, at most 50 ms, and the desert its own likewise), so before the shots both are set to the same time in every load
// (the cloud sea to within 1/30 s); the animals stay where each load's simulation had them. CONTROL=1 adds a3: A again run as
// much longer as B took to load. Screenshots and a difference image per view go to OUT.
// Usage (playwright from /tmp/pw): A=/tmp/main-checkout B=. OUT=/tmp/steady node tools/e2e/des-steady.mjs
import http from "node:http";
import {createRequire} from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.env.PW || "/tmp/pw", "x.js"));
const {chromium} = require("playwright");
const A = path.resolve(process.env.A || "/tmp/dmain"), B = path.resolve(process.env.B || "."), OUT = process.env.OUT || "/tmp/steady", TOL = +(process.env.TOL || 6);
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const VIEWS = [["day", [14, 9, 26], [0, 2, 0]], ["sunset", [-20, 7, 18], [0, 2.5, 0]], ["night", [10, 16, 30], [0, 1, 0]]];
fs.mkdirSync(OUT, {recursive: true});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = {".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".ktx2": "image/ktx2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".m4a": "audio/mp4"};
const serve = root => new Promise(res => { const s = http.createServer((q, r) => {
  let f = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (f.endsWith("/")) f += "index.html";
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); r.end(d); });
}).listen(0, () => res(s)); });

async function shots(root, tag, extra = 0) {
  const srv = await serve(root), port = srv.address().port, browser = await chromium.launch({executablePath: CHROME, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]});
  try {
    const ctx = await browser.newContext({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
    await ctx.clock.setFixedTime(new Date("2026-07-15T13:00:00Z"));
    await ctx.addInitScript(() => { let a = 0x9e3779b9; Math.random = () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      /* the page's clock stops where the test sets __tf: what moves with time (the cloud sea, the palms in the wind, the water)
         is then drawn at the same time in every load */
      const pn = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window);
      performance.now = () => window.__tf != null ? window.__tf : pn(); window.requestAnimationFrame = f => raf(t => f(window.__tf != null ? window.__tf : t));
      try { localStorage.setItem("cyCol", "1"); localStorage.setItem("cySoundPanel", "0"); localStorage.setItem("cyOrbit", "0"); } catch {} });
    const page = await ctx.newPage(), errs = []; page.on("pageerror", e => errs.push(String(e).slice(0, 200)));
    await page.goto(`http://127.0.0.1:${port}/desert/?nosw=1&debug=1`, {timeout: 120000});
    await page.waitForFunction(() => window.__ready && window.__desQA && window.__desQA().ready && window.__desProg && window.__desProg().done && !document.getElementById("ld"), null, {timeout: 900000, polling: 500});
    const out = {ready: await page.evaluate(() => performance.now())};
    await sleep(4000 + extra);
    /* the same scene time in every load: the page's clock stopped, the app's (the cloud sea's time, which it adds up frame by
       frame) brought forward to 900 s (to within its 1/30 s step) and the desert's set to 500 s, its wind let settle */
    out.t = await page.evaluate(() => { window.__tf = 6e6; const {Jt} = window.__C(); let u = null;
      Jt.traverse(o => { for (const m of [].concat(o.material || [])) if (!u && m.uniforms && m.uniforms.uTime) u = m.uniforms.uTime });
      const t0 = u ? u.value : null; if (u && u.value < 900) window.__warp(900 - u.value);
      const q = window.__desQA(); q.freeze(true); window.__set({weather: "sun", ct: "clear", wind: .8}); q.st.t = 500; q.sim(10);
      return [t0, u && u.value, q.st.t]; });
    for (const [tod, pos, tgt] of VIEWS) {
      await page.evaluate(([tod, pos, tgt]) => { const q = window.__desQA(); q.tod(tod); window.__set({weather: "sun", ct: "clear", wind: .8}); window.__orbit(false);
        const {De, Ce} = window.__C(); De.position.set(...pos); Ce.target.set(...tgt); Ce.update(); q.sim(2); }, [tod, pos, tgt]);
      await sleep(2500);
      const b = await page.screenshot({timeout: 240000}); fs.writeFileSync(path.join(OUT, `${tag}_${tod}.png`), b); out[tod] = b;
      /* what the frame is drawn from, beyond the desert's own state (its animals are where the simulation had them): the fog,
         the camera, the fog the desert's shaders copy, the layers */
      out[tod + "_in"] = await page.evaluate(() => { const {De, Ce, Jt} = window.__C(), r = a => a.map(v => +v.toFixed(6)), u = new Set;
        Jt.traverse(o => { for (const m of [].concat(o.material || [])) m.uniforms && m.uniforms.uFogNF && u.add(m.uniforms) });
        return JSON.stringify({fog: Jt.fog && [Jt.fog.near, Jt.fog.far, Jt.fog.color.getHexString()], cam: r([...De.position.toArray(), ...De.quaternion.toArray(), De.fov]), tgt: r(Ce.target.toArray()),
          layers: De.layers.mask, fogU: [...u].map(x => [...x.uFogNF.value.toArray(), x.uFogC.value.getHexString()].join())}); });
    }
    if (errs.length) console.log(tag, "page errors", errs);
    return out;
  } finally { await browser.close(); srv.close(); }
}

async function diff(page, a, b, name) {
  const r = await page.evaluate(async ([a, b, tol]) => {
    const img = async s => { const bm = await createImageBitmap(await (await fetch("data:image/png;base64," + s)).blob()); const c = new OffscreenCanvas(bm.width, bm.height), x = c.getContext("2d"); x.drawImage(bm, 0, 0); return [x.getImageData(0, 0, bm.width, bm.height), c, x]; };
    const [A] = await img(a), [Bd, c, x] = await img(b), d = x.createImageData(A.width, A.height); let n = 0, mx = 0;
    for (let i = 0; i < A.data.length; i += 4) { let m = 0; for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(A.data[i + k] - Bd.data[i + k])); mx = Math.max(mx, m); if (m > tol) n++;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.min(255, m * 8); d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); const bl = await c.convertToBlob(); const u = new Uint8Array(await bl.arrayBuffer()); let s = ""; for (const v of u) s += String.fromCharCode(v);
    return {share: +(n / (A.width * A.height)).toFixed(5), max: mx, png: btoa(s)};
  }, [a.toString("base64"), b.toString("base64"), TOL]);
  fs.writeFileSync(path.join(OUT, name + "_diff.png"), Buffer.from(r.png, "base64")); delete r.png; return r;
}

/* a3: the reference again, left to run as much longer before its shots as B took longer to load (its animals walk and its
   clouds drift meanwhile): what differs between A and A run that much longer, against what differs between A and B */
const a1 = await shots(A, "a1"), a2 = await shots(A, "a2"), b = await shots(B, "b"), ex = Math.max(0, b.ready - a1.ready),
  a3 = process.env.CONTROL ? await shots(A, "a3", ex) : null, res = {extra: Math.round(ex), t: {a1: a1.t, a2: a2.t, b: b.t}};
/* compared in a page of its own once the three are closed (a desert page goes on drawing, seconds a frame in software GL) */
const cmp = await chromium.launch({executablePath: CHROME}), page = await cmp.newPage();
for (const [tod] of VIEWS) res[tod] = {aa: await diff(page, a1[tod], a2[tod], "aa_" + tod), ab: await diff(page, a1[tod], b[tod], "ab_" + tod), ...(a3 ? {aa_late: await diff(page, a1[tod], a3[tod], "aa_late_" + tod)} : {}),
  inputs: {a1: a1[tod + "_in"], same_a2: a1[tod + "_in"] === a2[tod + "_in"], ...(a3 ? {same_a3: a1[tod + "_in"] === a3[tod + "_in"]} : {}), same_b: a1[tod + "_in"] === b[tod + "_in"], b: a1[tod + "_in"] === b[tod + "_in"] ? undefined : b[tod + "_in"]}};
await cmp.close();
fs.writeFileSync(path.join(OUT, "steady.json"), JSON.stringify(res, null, 1));
console.log(JSON.stringify(res));
