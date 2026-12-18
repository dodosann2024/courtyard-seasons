// The address and the window size during scene switches, in headless Chrome: the address is the yard asked for from the
// click on (not from the new yard's first frame), a reload or the back button in the middle of a switch lands where the address
// says, a click queued behind a running switch moves the address at once, and a window dragged to a new size (a burst of resize
// events) remakes the composer's targets twice (the burst's first event and its end), not once per event.
//   node tools/e2e/url-resize.mjs [--root dir]   (CHROME=/path/to/chrome to override the browser)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer from "puppeteer-core";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const ROOT = path.resolve(arg("root", path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")));
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg",
  ".wasm": "application/wasm", ".svg": "image/svg+xml", ".bin": "application/octet-stream"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {res.writeHead(404);res.end();return}
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"});fs.createReadStream(f).pipe(res)});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const failures = [];
const check = (name, ok, info) => {console.log(`${ok ? "ok  " : "FAIL"} ${name}${info !== undefined ? "  " + JSON.stringify(info) : ""}`);if (!ok) failures.push(name)};

const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 900000,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"]});
const page = await browser.newPage();
await page.setViewport({width: 800, height: 500});
page.on("pageerror", e => check("no page error", false, String(e).slice(0, 200)));
const pathOf = y => y === "def" ? "/" : `/${y}/`;
const state = () => page.evaluate(() => ({yard: document.documentElement.dataset.yard, path: location.pathname, busy: !!(window.__cySw && !window.__cySw.t1), ready: !!window.__ready}));
const settle = async (y, ms = 300000) => {const t = Date.now();let s;while (Date.now() - t < ms) {s = await state();if (s.yard === y && s.ready && !s.busy) return s;await sleep(250)}return s};
const boot = async u => {await page.goto(ORIGIN + u, {waitUntil: "domcontentloaded", timeout: 120000});await page.waitForFunction(() => window.__ready && window.__firstFrame, {timeout: 300000, polling: 200})};

await boot("/?nosw=1&debug=1");
/* the address against the switch's own phases: pushState's time from the switch's start, and the "ready" phase's */
await page.evaluate(() => {const ps = history.pushState.bind(history);window.__push = [];history.pushState = (s, t, u) => {window.__push.push([String(u), performance.now()]);return ps(s, t, u)}});
await page.evaluate(() => {window.__go("jp")});
const mid = await page.evaluate(() => ({path: location.pathname, running: !window.__cySw.t1, ready: window.__cySw.ph.some(([k]) => k === "ready")}));
check("the address is the new yard's as the switch starts", mid.path === "/jp/" && mid.running && !mid.ready, mid);
await settle("jp");
const ph = await page.evaluate(() => {const s = window.__cySw, r = (s.ph.find(([k]) => k === "ready") || [])[1];return {push: window.__push.map(([u, t]) => [u, Math.round(t - s.t0)]), ready: r}});
check("one entry pushed, before the new yard was ready", ph.push.length === 1 && ph.push[0][1] <= 5 && ph.ready > ph.push[0][1], ph);
check("settled: the address and the yard agree", (await state()).path === "/jp/");

/* a click queued behind a running switch moves the address at once and the yard follows */
await page.evaluate(() => {window.__go("cn");window.__go("kr")});
const q = await page.evaluate(() => location.pathname);
check("a queued click moves the address at once", q === "/kr/", q);
const sq = await settle("kr");
check("the queued yard is the one shown, the address with it", sq.yard === "kr" && sq.path === "/kr/", sq);
check("history: jp, cn, kr pushed", (await page.evaluate(() => window.__push.map(([u]) => u.replace(/^.*\/\/[^/]+/, "")))).join() === "/jp/,/cn/,/kr/");

/* back in the middle of a switch: the address goes back with it and the yard shown ends up the one the address names */
await page.evaluate(() => {window.__go("eu")});
await sleep(50);
await page.goBack();
const sb = await settle("kr");
check("back during a switch: lands on the address's yard", sb.yard === "kr" && sb.path === "/kr/", sb);

/* a reload in the middle of a switch opens the yard asked for */
await page.evaluate(() => {window.__go("cn")});
await sleep(50);
await page.reload({waitUntil: "domcontentloaded"});
await page.waitForFunction(() => window.__ready && window.__firstFrame, {timeout: 300000, polling: 200});
const sr = await settle("cn");
check("reload during a switch: opens the yard asked for", sr.yard === "cn" && sr.path === "/cn/", sr);

/* a window dragged to a new size: 30 resize events a frame apart (the page opened again with ?debug=1: the address the app
   writes leaves the query out) */
await boot("/cn/?nosw=1&debug=1");await settle("cn");
await page.evaluate(() => {const {Ta} = window.__cyDbg, f = Ta.setSize.bind(Ta);window.__rs = 0;Ta.setSize = (...a) => {window.__rs++;return f(...a)}});
/* the burst fired in the page, a frame apart (a viewport change from here can take longer than the 150 ms between two) */
await page.evaluate(() => new Promise(r => {let n = 0;const k = setInterval(() => {dispatchEvent(new Event("resize"));if (++n === 30) {clearInterval(k);r()}}, 16)}));
await sleep(600);
const burst = await page.evaluate(() => window.__rs);
check("a burst of 30 resize events remakes the targets twice, not 30 times", burst === 2, {calls: burst});
/* and the window really resized, step by step: the canvas and the camera fit it once it stops */
await page.evaluate(() => {window.__rs = 0;window.__ev = 0;addEventListener("resize", () => window.__ev++)});
for (let i = 1; i <= 30; i++) {await page.setViewport({width: 800 + i * 8, height: 500 + i * 4});await sleep(16)}
await sleep(600);
const rs = await page.evaluate(() => {const {Cn, De} = window.__cyDbg, c = Cn.domElement;
  return {events: window.__ev, calls: window.__rs, css: [c.clientWidth, c.clientHeight], win: [innerWidth, innerHeight], aspect: +De.aspect.toFixed(4), want: +(innerWidth / innerHeight).toFixed(4)}});
check("a real resize burst: fewer remakes than events", rs.calls < rs.events, rs);
check("after the burst the canvas and the camera fit the window", rs.css[0] === rs.win[0] && rs.css[1] === rs.win[1] && rs.aspect === rs.want, rs);
/* a single resize (a phone turned) is applied at once */
await page.evaluate(() => {window.__rs = 0});
await page.setViewport({width: 700, height: 600});
await sleep(40);
const one = await page.evaluate(() => ({calls: window.__rs, css: [window.__cyDbg.Cn.domElement.clientWidth, window.__cyDbg.Cn.domElement.clientHeight]}));
check("a single resize is applied at once", one.calls === 1 && one.css[0] === 700 && one.css[1] === 600, one);
await sleep(400);
check("and not again at the end of its burst", (await page.evaluate(() => window.__rs)) === 1);

await browser.close();server.close();
if (failures.length) {console.log(`${failures.length} failed`);process.exit(1)}
console.log("all passed");
