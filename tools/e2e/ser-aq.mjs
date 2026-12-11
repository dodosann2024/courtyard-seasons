// The savanna's desktop pixel-ratio fallback (90-main.js aqStep): node ser-aq.mjs. SwiftShader is told it is not a slow GPU
// (__cySlow off) and the app's pacing is left on, so its frames of seconds leave most steps undrawn: the ratio has to come
// down from 2 a step at a time to 1.25, go back to 2 while the default yard is shown, and to 1.25 again on the way back.
// With __serAQ=false it must stay at 2.
import path from "node:path";
import {serve, open, sleep} from "./ser-lib.mjs";

const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const srv = await serve(ROOT);
const run = async off => {
  const o = await open("about:blank", {mobile: false, log: false, w: 640, h: 400});
  await o.page.setViewport({width: 640, height: 400, deviceScaleFactor: 2});
  await o.page.evaluateOnNewDocument(off => {const f = () => !1;Object.defineProperty(window, "__cySlow", {get: () => f, set: () => {}});if (off) window.__serAQ = false}, off);
  await o.page.goto(`${srv.url}/serengeti/?debug=1`, {waitUntil: "domcontentloaded", timeout: 600000});
  await o.page.waitForFunction(() => window.__serReady || window.__serErr, {timeout: 1200000, polling: 500});
  console.log("state", await o.page.evaluate(() => ({err: String(window.__serErr || ""), ready: !!window.__serReady, show: typeof window.__serShow, aq: typeof window.__serAQs})));
  const seen = [];let t0 = Date.now();
  while (Date.now() - t0 < 120000) {const s = await o.page.evaluate(() => window.__serAQs && window.__serAQs());if (s && (!seen.length || seen.at(-1).dpr !== s.dpr)) seen.push({...s, t: Math.round((Date.now() - t0) / 1e3)});if (s && s.lv >= 2) break;await sleep(1000)}
  const r = {off, steps: seen};
  if (!off) {
    await o.page.evaluate(() => window.__serShow(false));await sleep(500);r.hidden = await o.page.evaluate(() => window.__serAQs());
    await o.page.evaluate(() => window.__serShow(true));await sleep(500);r.shown = await o.page.evaluate(() => window.__serAQs());
  }
  await o.browser.close();return r;
};
const a = await run(false), b = await run(true);
console.log(JSON.stringify(a));console.log(JSON.stringify(b));
const ok = a.steps.at(-1).dpr === 1.25 && a.hidden.dpr === 2 && a.shown.dpr === 1.25 && b.steps.every(s => s.dpr === 2);
console.log(ok ? "PASS" : "FAIL");srv.close && srv.close();process.exit(ok ? 0 : 1);
