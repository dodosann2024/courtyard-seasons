// Serengeti performance: node ser-perf.mjs [--mobile] [--secs 20]
// Reports, after the scene has settled: frames actually presented per second and their median interval, the scene's own
// JS per frame (its update), the renderer's draw calls and triangles, JS heap over a minute, and the GPU resources held
// before and after switching away to the default yard. Under software GL (SwiftShader) the frame rate is the CPU
// rasteriser's, not a GPU's; the JS time and the draw counts are what carry over to real devices.
import {serve, open, sleep} from "./ser-lib.mjs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const argv = process.argv.slice(2), mobile = argv.includes("--mobile"), si = argv.indexOf("--secs"), SECS = si >= 0 ? +argv[si + 1] : 20;
const srv = await serve(ROOT);
const {browser, page} = await open(`${srv.url}/serengeti/?debug=1`, {mobile, log: false});
await page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
await page.evaluate(() => document.body.classList.add("col", "snc"));
await sleep(8000);
const mem0 = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : 0);
const r = await page.evaluate(secs => new Promise(res => {
  const gl = document.querySelector("canvas").getContext("webgl2"), Q = window.__serQA(), R = Q.Cn;
  let cur = null, drew = false, f = 0, last = 0;const T = [], J = [];
  const bf = gl.bindFramebuffer.bind(gl), da = gl.drawArrays.bind(gl), de = gl.drawElements.bind(gl);
  gl.bindFramebuffer = (a, b) => {cur = b;return bf(a, b)};gl.drawArrays = (...a) => {if (cur === null) drew = true;return da(...a)};gl.drawElements = (...a) => {if (cur === null) drew = true;return de(...a)};
  const U = window.__serU;window.__serU = dt => {const t = performance.now();U(dt);J.push(performance.now() - t)};
  R.info.autoReset = false;let calls = 0, tris = 0, nf = 0;
  const t0 = performance.now();
  const tick = t => {if (drew) {f++;if (last) T.push(t - last);last = t;drew = false;calls += R.info.render.calls;tris += R.info.render.triangles;nf++}R.info.reset();
    if (t - t0 < secs * 1000) requestAnimationFrame(tick);
    else {window.__serU = U;R.info.autoReset = true;T.sort((a, b) => a - b);J.sort((a, b) => a - b);
      res({fps: +(f / ((t - t0) / 1000)).toFixed(2), frameMedMs: +(T[T.length >> 1] || 0).toFixed(1), frameP95Ms: +(T[Math.floor(T.length * .95)] || 0).toFixed(1),
        sceneJsMeanMs: +(J.reduce((a, b) => a + b, 0) / Math.max(1, J.length)).toFixed(2), sceneJsP95Ms: +(J[Math.floor(J.length * .95)] || 0).toFixed(2),
        drawCallsPerFrame: Math.round(calls / Math.max(1, nf)), trianglesPerFrame: Math.round(tris / Math.max(1, nf)), counted: Q.count()})}};
  requestAnimationFrame(tick)}), SECS);
await sleep(60000);
const mem1 = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : 0);
const held = () => page.evaluate(() => {const Q = window.__serQA(), m = Q.Cn.info.memory, own = new Set();Q.root.traverse(o => o.geometry && own.add(o.geometry));
  return {geometries: m.geometries, textures: m.textures, programs: Q.Cn.info.programs.length, serengetiGeometries: own.size}});
const before = await held();
await page.evaluate(() => window.__style && window.__style("def"));
await sleep(15000);
const after = await held();
const env = await page.evaluate(() => {const gl = document.querySelector("canvas").getContext("webgl2"), x = gl.getExtension("WEBGL_debug_renderer_info");
  return {ua: navigator.userAgent, renderer: x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : "?", viewport: [innerWidth, innerHeight, devicePixelRatio], cores: navigator.hardwareConcurrency}});
console.log(JSON.stringify({mode: mobile ? "mobile" : "desktop", env, ...r, heapMB: [+(mem0 / 1048576).toFixed(1), +(mem1 / 1048576).toFixed(1)], gpuHeld: {inSerengeti: before, afterSwitchToDef: after}}, null, 1));
await browser.close();srv.close();
