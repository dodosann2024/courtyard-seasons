// The scenes' posters: each scene drawn in each season from the camera a switch puts it at, once everything in it has loaded,
// with the page's panels hidden. ui.js turns the page onto a scene's poster the moment it is chosen and fades to the live
// scene once that is ready. Portrait ones are drawn as a phone draws (its quality tier), wider than a phone's screen so
// any phone crops them at the sides; landscape ones as a desktop, wider than most screens.
// node tools/e2e/posters.mjs [--origin URL] [--only def,kr] [--o p,l] [--s 0,1,2,3] [--jobs 3] [--wait 40] [--season-wait 150]
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer from "puppeteer-core";
import {CHROME, ARGS, IPHONE, serve, sleep} from "./ser-lib.mjs";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "src/posters");
const srv = arg("origin") ? null : await serve(ROOT);
const ORIGIN = arg("origin", srv && srv.url);
const YS = arg("only", "def,jp,cn,kr,eu,sea,desert,serengeti").split(","), OS = arg("o", "p,l").split(","), SS = arg("s", "0,1,2,3").split(",").map(Number);
const JOBS = +arg("jobs", 3), WAIT = +arg("wait", 40) * 1000, SWAIT = +arg("season-wait", 150) * 1000;
const VIEW = {p: {...IPHONE, viewport: {width: 480, height: 800, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true}},
  l: {userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36", viewport: {width: 1600, height: 800, deviceScaleFactor: 1}}};
fs.mkdirSync(OUT, {recursive: true});

async function one(browser, y, o, s) {
  const page = await browser.newPage();
  try {
    await page.emulate(VIEW[o]);
    await page.evaluateOnNewDocument(() => {try {localStorage.setItem("cyCol", "1");localStorage.setItem("cySoundPanel", "0");localStorage.removeItem("cyStyle")} catch {}});
    await page.goto(`${ORIGIN}/${y === "def" ? "" : y + "/"}?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000});
    await page.waitForFunction(() => window.__ready && window.__firstFrame, {timeout: 600000, polling: 250});
    // the season eases in over frames (stepping it ahead with __warp leaves some yards half-changed)
    await page.evaluate(s => {window.__orbit && window.__orbit(false);window.__set({season: s})}, s);
    await page.waitForFunction(() => !(window.__cyLoad && window.__cyLoad()) && (!window.__desProg || window.__desProg().done), {timeout: 600000, polling: 500});
    await sleep(s ? SWAIT : WAIT);
    await page.addStyleTag({content: "body *{visibility:hidden!important;transition:none!important}canvas[data-engine]{visibility:visible!important}"});
    await sleep(1500);
    const f = path.join(OUT, `${y}.${o}${s}.webp`);
    await page.screenshot({path: f, type: "webp", quality: 70});
    console.log(f, fs.statSync(f).size);
  } catch (e) {console.log("FAIL", y, o, s, String(e).slice(0, 200))} finally {await page.close()}
}
const q = [];for (const y of YS) for (const o of OS) for (const s of SS) if (!fs.existsSync(path.join(ROOT, "src/posters", `${y}.${o}${s}.webp`))) q.push([y, o, s]);
await Promise.all(Array.from({length: JOBS}, async () => {const b = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 1800000, args: ARGS});
  while (q.length) await one(b, ...q.shift());await b.close()}));
srv && srv.close();
