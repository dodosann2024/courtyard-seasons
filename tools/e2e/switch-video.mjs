// Screen recording of scene switches on an emulated iPhone, driven through the scene panel with a visible cursor: per switch
// the panel opens, the scene's button is pressed, the panel folds away and the page turn, its progress pill and the new
// scene's reveal are filmed until the scene is in; optionally the savanna's orbit at the end.
// node tools/e2e/switch-video.mjs --order desert,serengeti,cn --out /tmp/switch.webm [--origin URL] [--orbit 20] [--dpr 1]
//   [--pace] [--settle ms] [--set '{"mode":"full","weather":"rain"}']   (--pace: the page's own pacing of software-GL frames; --settle: before each switch, wait until the
//   scene in view has made its neighbours ready, filming only the switches and joining the pieces with ffmpeg)
import path from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import fs from "node:fs";
import puppeteer from "puppeteer-core";
import {CHROME, ARGS, IPHONE, serve, sleep} from "./ser-lib.mjs";

const arg = (k, d) => {const i = process.argv.indexOf("--" + k);return i > 0 ? process.argv[i + 1] : d};
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const srv = arg("origin") ? null : await serve(ROOT);
const ORIGIN = arg("origin", srv && srv.url), ORDER = arg("order", "desert,serengeti,cn").split(","), OUT = arg("out", "/tmp/switch.webm");
const PACE = process.argv.includes("--pace"), SETTLE = +arg("settle", 0);
const ORBIT = +arg("orbit", 0), DPR = +arg("dpr", 1), START = arg("start", "def"), SW_MS = 300000;

const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 3600000, args: ARGS});
const page = await browser.newPage();
await page.emulate({...IPHONE, viewport: {...IPHONE.viewport, deviceScaleFactor: DPR}});
await page.evaluateOnNewDocument(noHold => {
  if (noHold) window.__cyNoHold = true;try {localStorage.setItem("cyCol", "1");localStorage.setItem("cySoundPanel", "0");localStorage.removeItem("cyStyle")} catch {}
  /* a cursor that follows the pointer and never takes a click */
  addEventListener("DOMContentLoaded", () => {const c = document.createElement("div");
    c.style.cssText = "position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(255,255,255,.85);border:2px solid rgba(20,20,30,.8);box-shadow:0 1px 6px rgba(0,0,0,.4);z-index:2147483647;pointer-events:none;transition:transform .12s";
    document.body.appendChild(c);const mv = e => {c.style.left = e.clientX + "px";c.style.top = e.clientY + "px"};
    for (const k of ["mousemove", "pointermove", "touchmove"]) addEventListener(k, e => mv(e.touches ? e.touches[0] : e), true);
    addEventListener("pointerdown", () => c.style.transform = "scale(.7)", true);addEventListener("pointerup", () => c.style.transform = "", true)});
}, !PACE);
page.on("pageerror", e => console.log("  [pageerror]", String(e).slice(0, 300)));
await page.goto(`${ORIGIN}/${START === "def" ? "" : START + "/"}?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000});
await page.waitForFunction(() => window.__ready && window.__firstFrame, {timeout: SW_MS, polling: 250});
if (arg("set")) await page.evaluate(s => window.__set(JSON.parse(s)), arg("set"));
await sleep(3000);
const done = y => page.evaluate(y => {const s = window.__cySw;if (!s || s.y !== y || !s.t1 || !window.__ready) return 0;
  if (y === "desert" && window.__desProg && !window.__desProg().done) return 0;
  if (window.__cyPrep && window.__cyPrep().busy) return 0;return s.t1}, y);
let mx = 215, my = 700;
const glide = async (x, y, n = 18) => {for (let i = 1; i <= n; i++) {const t = i / n, e = t * t * (3 - 2 * t);await page.mouse.move(mx + (x - mx) * e, my + (y - my) * e);await sleep(16)}mx = x;my = y};
const parts = [];let rec = null;const film = async () => {const f = SETTLE ? `${OUT}.${parts.length}.webm` : OUT;parts.push(f);rec = await page.screencast({path: f});await sleep(1500)};
const ready = c => page.evaluate(c => {const q = window.__cyPrep && window.__cyPrep();if (q && !q.warm) return true;if (!q || q.busy || q.pre) return false;
  const Y = ["def", "jp", "cn", "kr", "eu"], k = [...Y, "sea", "desert", "serengeti"], i = k.indexOf(c);
  const M = !!window.__cyModPre;
  return [k[i - 1], k[i + 1]].every(n => !n || (Y.includes(n) || M && n === "sea" && c === "eu" ? !!q.warm[n] : true))}, c).catch(() => false);
if (!SETTLE) await film();
const log = [];let cur = START;
for (const y of ORDER) {
  if (SETTLE) {if (rec) {await rec.stop();rec = null}const w0 = Date.now();while (Date.now() - w0 < SETTLE && !(await ready(cur))) await sleep(5000);await film()}
  await page.evaluate(() => document.body.classList.remove("col"));
  /* the sheet slides up: its button is pressed once it stands still on the screen and is what a press there lands on (a
     software-GL frame can hold the slide for a moment, so standing still between two looks alone does not mean it is up) */
  const at = () => page.waitForFunction(y => {const b = document.querySelector(`#gy [data-y="${y}"]`), r = b.getBoundingClientRect(), k = r.top + "," + r.left;
    const x = r.left + r.width / 2, z = r.top + r.height / 2, e = document.elementFromPoint(x, z);
    const ok = r.bottom < innerHeight - 8 && window.__vk === k && !!e && e.closest("[data-y]") === b;window.__vk = k;return ok && [x, z]}, {timeout: 60000, polling: 300}, y).then(h => h.jsonValue());
  let box = await at();
  /* the page takes the scene in view for the turn as the panel opens */
  {const w0 = Date.now();while (Date.now() - w0 < 3e4 && !(await page.evaluate(() => !window.__cyPreOk || window.__cyPreOk()).catch(() => true))) await sleep(200)}
  await sleep(300);await glide(box[0], box[1]);await sleep(250);
  for (let i = 0; i < 5; i++) {const b2 = await at();if (Math.abs(b2[0] - box[0]) < 2 && Math.abs(b2[1] - box[1]) < 2) break;box = b2;await glide(box[0], box[1]);await sleep(250)}
  const t0 = await page.evaluate(() => performance.now());
  await page.mouse.down();await sleep(70);await page.mouse.up();
  await sleep(350);await page.evaluate(() => document.body.classList.add("col"));await glide(215, 860, 14);
  let t1 = 0;const w0 = Date.now();while (!t1 && Date.now() - w0 < SW_MS) {await sleep(250);t1 = await done(y).catch(() => 0)}
  const [tf, td] = await page.evaluate(() => [window.__cySw && window.__cySw.tf || 0, window.__cySw && window.__cySw.td || 0]);cur = y;
  log.push(`${y}: ${t1 ? Math.round(t1 - t0) : -1} ms (first frame ${tf ? Math.round(tf - t0) : -1} ms, live ${td ? Math.round(td - t0) : -1} ms)`);console.log(log[log.length - 1]);
  await sleep(4000);
}
if (ORBIT > 0) {await page.evaluate(() => window.__orbit && window.__orbit(true));await sleep(ORBIT * 1000)}
await rec.stop();await browser.close();srv && srv.close();
if (SETTLE) {const l = OUT + ".txt";fs.writeFileSync(l, parts.map(f => `file '${f}'`).join("\n"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", l, "-c:v", "libvpx-vp9", "-b:v", "2M", "-deadline", "realtime", "-cpu-used", "8", OUT]);
  for (const f of [...parts, l]) fs.rmSync(f, {force: true})}
console.log("saved", OUT);
