// The walled yards' scatter fields, rendered once here instead of on every device: the free-ground mask the scatter is
// placed on and, for the yards with inner detail, the top-down height field and grass cells. Each yard is loaded with
// ?bake=1 as a phone (m) and as a desktop (d), whose geometry differs, and the app's own passes are read back and written,
// deflated, to src/fields/<yard>.<m|d>.bin: u16 mask size, u16 height size, mask bytes, u16 heights (65535 none), grass bytes.
// node tools/e2e/bake-fields.mjs [--origin URL] [--only def,jp] [--v m,d]
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import {fileURLToPath} from "node:url";
import puppeteer from "puppeteer-core";
import {CHROME, ARGS, IPHONE, serve} from "./ser-lib.mjs";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "src/fields");
const srv = arg("origin") ? null : await serve(ROOT);
const ORIGIN = arg("origin", srv && srv.url);
const YS = arg("only", "def,jp,cn,kr,eu").split(","), VS = arg("v", "m,d").split(",");
// the yards with inner detail (app.js INNER), which also have a height field
const INNER = ["jp", "cn", "kr"];
const VIEW = {m: {...IPHONE, viewport: {width: 480, height: 800, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true}},
  d: {userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36", viewport: {width: 1600, height: 800, deviceScaleFactor: 1}}};
fs.mkdirSync(OUT, {recursive: true});

async function one(browser, y, v) {
  const page = await browser.newPage();
  try {
    await page.emulate(VIEW[v]);
    await page.evaluateOnNewDocument(() => {try {localStorage.clear();localStorage.setItem("cyCol", "1")} catch {}});
    await page.goto(`${ORIGIN}/${y === "def" ? "" : y + "/"}?nosw=1&bake=1`, {waitUntil: "domcontentloaded", timeout: 600000});
    await page.waitForFunction(() => window.__ready && window.__firstFrame, {timeout: 1200000, polling: 500});
    await page.waitForFunction(([y, h]) => {const o = (window.__fdOut || {})[y];return o && o.mask && (!h || o.h) && !(window.__cyLoad && window.__cyLoad())},
      {timeout: 1800000, polling: 1000}, [y, INNER.includes(y)]);
    const o = await page.evaluate(y => {const o = window.__fdOut[y], b = a => a ? btoa(Array.from(new Uint8Array(a.buffer), c => String.fromCharCode(c)).join("")) : "";
      return {nm: Math.round(Math.sqrt(o.mask.length)), nh: o.nh || 0, mask: b(o.mask), h: b(o.h), gr: b(o.gr)}}, y);
    const hd = Buffer.alloc(4);hd.writeUInt16LE(o.nm, 0);hd.writeUInt16LE(o.nh, 2);
    const raw = Buffer.concat([hd, ...[o.mask, o.h, o.gr].map(s => Buffer.from(s, "base64"))]);
    const f = path.join(OUT, `${y}.${v}.bin`);
    fs.writeFileSync(f, zlib.deflateSync(raw, {level: 9}));
    console.log(f, raw.length, "->", fs.statSync(f).size, "nh", o.nh);
  } catch (e) {console.log("FAIL", y, v, String(e).slice(0, 200))} finally {try {await page.close()} catch {}}
}
const q = [];for (const y of YS) for (const v of VS) if (!fs.existsSync(path.join(OUT, `${y}.${v}.bin`))) q.push([y, v]);
await Promise.all(Array.from({length: +arg("jobs", 2)}, async () => {
  while (q.length) {const b = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 2400000, args: ARGS});
    try {await one(b, ...q.shift())} finally {await b.close().catch(() => {})}}}));
srv && srv.close();
