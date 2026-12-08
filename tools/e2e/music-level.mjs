// Music versus ambience loudness, per scene: serves the repo, opens the site in headless Chrome, turns the background music on
// with real clicks and, in every scene (the five courtyards, the desert, the sea, the savanna), measures the loudness of the
// output after the master's limiter (K-weighted and gated as in ITU-R BS.1770, so in LUFS relative to full scale):
//   - the scene's ambience alone (music off), in a clear summer day and in heavy rain (courtyards) or a storm (desert, sea, savanna);
//   - the music alone at 100% volume and at the default slider position: 曲一-四 in the first courtyard, and in each theme
//     scene its theme song too (sought a third of the way in);
//   - both together at 100%, for the sample peak (no clipping).
// It logs a table and asserts that in every scene the quietest track at 100% is louder than the loudest ambience measured
// there, by at least MIN_DB (the gain staging aims for about +6 dB), and that the output never clips.
// Usage: node tools/e2e/music-level.mjs   (CHROME=/path/to/chrome to override the browser; NOASSERT=1 to only measure)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const SWITCH_MS = +(process.env.SWITCH_MS || 240000);
const MEASURE_MS = +(process.env.MEASURE_MS || 10000);
const MIN_DB = +(process.env.MIN_DB || 4);
const NOASSERT = !!process.env.NOASSERT;
const SCENES = (process.env.SCENES || "def,jp,cn,kr,eu,desert,sea,serengeti").split(",");
const COURT = ["def", "jp", "cn", "kr", "eu"];
const THEME = {desert: 1, sea: 1, serengeti: 1};
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".bin": "application/octet-stream"};

/* answers Range requests, as GitHub Pages does, so the media elements stream */
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const size = fs.statSync(f).size, type = TYPES[path.extname(f)] || "application/octet-stream", m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || "");
  if (m) {
    const a = m[1] ? +m[1] : 0, b = m[2] ? Math.min(+m[2], size - 1) : size - 1;
    res.writeHead(206, {"content-type": type, "accept-ranges": "bytes", "content-range": `bytes ${a}-${b}/${size}`, "content-length": b - a + 1});
    fs.createReadStream(f, {start: a, end: b}).pipe(res);
  } else { res.writeHead(200, {"content-type": type, "accept-ranges": "bytes", "content-length": size}); fs.createReadStream(f).pipe(res); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const failures = [];
const fail = m => { failures.push(m); console.log("FAIL", m); };
const check = (ok, msg, info) => { console.log(ok ? "ok  " : "FAIL", msg, info === undefined ? "" : JSON.stringify(info)); if (!ok && !NOASSERT) failures.push(msg); };

/* gated loudness of the meter's blocks: 400 ms blocks, -70 LUFS absolute gate, -10 LU relative gate */
const loudness = ({B, N, sr}) => {
  const k = Math.max(1, Math.round(.4 * sr / N)), P = [];
  for (let i = 0; i + k <= B.length; i += k) P.push(B.slice(i, i + k).reduce((a, b) => a + b, 0) / k);
  const L = p => -.691 + 10 * Math.log10(p || 1e-12), mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  const abs = P.filter(p => L(p) > -70);
  if (!abs.length) return -99;
  const rel = L(mean(abs)) - 10;
  return +L(mean(abs.filter(p => L(p) > rel))).toFixed(1);
};

const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 900000,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"]});
const rows = [];
try {
  const page = await browser.newPage();
  await page.setViewport({width: 1280, height: 720});
  page.on("pageerror", e => fail(`page error: ${String(e).slice(0, 200)}`));

  const click = async sel => {
    const b = await page.$(sel);
    await page.evaluate(el => { document.body.classList.remove("col", "snc"); el.scrollIntoView({block: "center", inline: "center"}); }, b);
    let last = "";
    for (let t0 = Date.now(); Date.now() - t0 < 60000;) {
      await sleep(300);
      const r = await page.evaluate(el => { const q = el.getBoundingClientRect(), op = +getComputedStyle(el.closest(".p,#snd") || el).opacity;
        return op > .99 && q.width > 0 && q.top >= 0 && q.bottom <= innerHeight ? [q.x, q.y, q.width, q.height].map(Math.round).join() : ""; }, b);
      if (r && r === last) break;
      last = r;
    }
    await b.click();
  };
  const go = async to => {
    if ((await page.evaluate(() => window.__sound.yard)) === to) return;
    await click(`#gy [data-y="${to}"]`);
    for (let t0 = Date.now(); Date.now() - t0 < SWITCH_MS; await sleep(500)) {
      const s = await page.evaluate(() => ({yard: window.__sound.yard, des: !!window.__desReady}));
      if (s.yard === to && (to !== "desert" || s.des)) return;
    }
    fail(`${to}: scene did not load`);
  };
  const st = () => page.evaluate(() => { const s = window.__sound; return {yard: s.yard, bgmOn: s.bgmOn, bgm: s.bgmPlaying, theme: s.theme, cur: s.bgmCur, vol: s.bgmVol}; });
  const until = async (pred, ms = 30000) => { let s; for (let t0 = Date.now(); Date.now() - t0 < ms; await sleep(300)) { s = await st(); if (pred(s)) return s; } return s; };
  /* the output's loudness and sample peak over MEASURE_MS */
  const measure = async (ms = MEASURE_MS) => {
    await page.evaluate(() => window.__sound.meter().reset());
    await sleep(ms);
    const m = await page.evaluate(() => { const m = window.__sound.meter(); return {B: m.B.slice(), N: m.N, sr: m.sr, pk: m.pk}; });
    return {lufs: loudness(m), peak: +(20 * Math.log10(m.pk || 1e-9)).toFixed(1)};
  };
  const setVol = v => page.evaluate(v => { const e = document.getElementById("sbgmvol"); e.value = v; e.dispatchEvent(new Event("input", {bubbles: true})); }, v);
  const pick = async id => {
    await page.evaluate(id => document.querySelector(`#sbgm [data-b="${id}"]`).click(), id);
    if (id === "t") {
      await until(s => s.theme && s.cur === "t", 30000);
      await page.waitForFunction(() => { const el = window.__sound.themeEl; return el && el.duration > 10 && !el.paused; }, {timeout: 60000});
      await page.evaluate(() => { const el = window.__sound.themeEl; el.currentTime = el.duration / 3; });
    } else await until(s => s.bgm === id, 30000);
    await sleep(2500);
  };
  const music = on => page.evaluate(on => { if (window.__sound.bgmOn !== on) document.getElementById("sbgmtog").click(); }, on);
  const amb = on => page.evaluate(on => window.__sound.meter().amb(on), on);
  const weather = w => page.evaluate(w => window.__set(w), w);

  await page.goto(ORIGIN + "/?nosw=1", {waitUntil: "domcontentloaded", timeout: 120000});
  await page.waitForFunction(() => window.__ready, {timeout: SWITCH_MS});
  await page.mouse.click(640, 360);
  await sleep(800);
  await click("#sbgmtog");
  await until(s => s.bgmOn && /^[1-4]$/.test(s.bgm));
  const defVol = (await st()).vol;
  check(await page.evaluate(() => !!window.__sound.meter()), "the output meter is available");
  const sunny = {season: 1, weather: "sun", ct: "clear", wind: .4};
  await weather(sunny);

  const orig = {}, origDef = {};
  for (const y of SCENES) {
    await go(y);
    await weather(sunny);
    await page.evaluate(() => { const b = document.querySelector('#srain [data-r="follow"]'); b && b.click(); });
    await music(false);
    await amb(true);
    await sleep(8000);
    const row = {scene: y, amb: {}, music: {}, def: {}};
    row.amb.clear = (await measure()).lufs;
    if (COURT.includes(y)) {
      await page.evaluate(() => document.querySelector('#srain [data-r="3"]').click());
      await sleep(6000);
      row.amb.rain = (await measure()).lufs;
      await page.evaluate(() => document.querySelector('#srain [data-r="follow"]').click());
      await sleep(4000);
    } else {
      await weather({...sunny, weather: "storm", ct: "overcast", wind: .9});
      await sleep(10000);
      row.amb.storm = (await measure()).lufs;
      await weather(sunny);
      await sleep(8000);
    }
    /* the music alone: the ambience bus muted */
    await music(true);
    await amb(false);
    await setVol(100);
    if (!Object.keys(orig).length) for (const id of ["1", "2", "3", "4"]) {
      await pick(id);
      orig[id] = (await measure()).lufs;
      await setVol(Math.round(defVol * 100));
      await sleep(600);
      origDef[id] = (await measure(4000)).lufs;
      await setVol(100);
    }
    Object.assign(row.music, Object.fromEntries(Object.entries(orig).map(([k, v]) => ["曲" + k, v])));
    Object.assign(row.def, Object.fromEntries(Object.entries(origDef).map(([k, v]) => ["曲" + k, v])));
    if (THEME[y]) {
      await pick("t");
      row.music.theme = (await measure()).lufs;
      await setVol(Math.round(defVol * 100));
      await sleep(600);
      row.def.theme = (await measure(4000)).lufs;
      await setVol(100);
    }
    /* both at 100%: the sample peak after the limiter */
    await amb(true);
    await sleep(1500);
    const both = await measure(6000);
    row.both = both;
    if (THEME[y]) await pick("1");
    rows.push(row);
    const ambMax = Math.max(...Object.values(row.amb)), musMin = Math.min(...Object.values(row.music)), defMin = Math.min(...Object.values(row.def));
    console.log(`     ${y.padEnd(9)} ambience ${JSON.stringify(row.amb)}  music at 100% ${JSON.stringify(row.music)}  at default ${JSON.stringify(row.def)}  both: ${both.lufs} LUFS, peak ${both.peak} dBFS`);
    check(musMin - ambMax >= MIN_DB, `${y}: the quietest track at 100% (${musMin} LUFS) is louder than the ambience (${ambMax} LUFS) by ${(musMin - ambMax).toFixed(1)} dB`, {atDefault: +(defMin - ambMax).toFixed(1)});
    check(both.peak < -.1, `${y}: music at 100% over the ambience does not clip`, {peak: both.peak});
  }
  console.log("\n     scene      ambience   quietest track at 100%   margin   quietest at default   margin   peak (both)");
  for (const r of rows) {
    const a = Math.max(...Object.values(r.amb)), m = Math.min(...Object.values(r.music)), d = Math.min(...Object.values(r.def));
    console.log(`     ${r.scene.padEnd(10)} ${String(a).padStart(6)}     ${String(m).padStart(6)}                   ${(m - a >= 0 ? "+" : "") + (m - a).toFixed(1)}     ${String(d).padStart(6)}                ${(d - a >= 0 ? "+" : "") + (d - a).toFixed(1)}    ${r.both.peak}`);
  }
} finally { await browser.close(); server.close(); }
if (failures.length) { console.log(`\n${failures.length} failure(s)`); process.exit(1); }
console.log("\nmusic level ok");
