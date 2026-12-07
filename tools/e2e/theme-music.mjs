// Scene theme songs: serves the repo, opens the site in headless Chrome and, with real clicks (so the autoplay policy applies),
// walks def -> desert -> sea -> serengeti -> jp -> desert. In each scene it logs what window.__sound reports playing and checks
// that the desert, sea and savanna each play only their own song, every other scene plays none, a song's file is only fetched
// once its scene is shown, a switch crossfades, the sound toggle stops the song and brings it back, and thunder dips it.
// Usage: node tools/e2e/theme-music.mjs   (CHROME=/path/to/chrome to override the browser)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const SWITCH_MS = +(process.env.SWITCH_MS || 240000);
const SONG = {desert: "theme_desert_sabaku_no_kanata.mp3", sea: "theme_sea_open_horizon.mp3", serengeti: "theme_serengeti_sekai_wa_konnanimo.mp3"};
const TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".ktx2": "image/ktx2", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".bin": "application/octet-stream"};

/* answers Range requests, as GitHub Pages does, so the media elements stream instead of downloading whole files */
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
const check = (ok, msg, info) => { console.log(ok ? "ok  " : "FAIL", msg, info === undefined ? "" : JSON.stringify(info)); if (!ok) failures.push(msg); };

const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 900000,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"]});
try {
  const page = await browser.newPage();
  await page.setViewport({width: 1280, height: 720});
  page.on("console", m => fail(`console ${m.type()}: ${m.text().slice(0, 200)}`));
  page.on("pageerror", e => fail(`page error: ${String(e).slice(0, 200)}`));
  const fetched = [];
  page.on("request", r => { const u = r.url(); if (u.includes("/assets/music/")) fetched.push(u.split("/").pop()); });

  const snd = () => page.evaluate(() => { const s = window.__sound;
    return {yard: document.documentElement.dataset.yard, ctx: s.ctx, theme: s.theme, src: s.themeSrc, bus: s.themeBus, bgmMix: s.bgmMix,
      voices: s.themeVoices, playing: s.themeVoices.filter(v => v.playing && !v.out).map(v => v.src), now: (document.getElementById("sthm") || {}).textContent}; });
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
    await click(`#gy [data-y="${to}"]`);
    for (let t0 = Date.now(); Date.now() - t0 < SWITCH_MS; await sleep(500)) {
      const s = await page.evaluate(() => ({yard: document.documentElement.dataset.yard, des: !!window.__desReady}));
      if (s.yard === to && (to !== "desert" || s.des)) return;
    }
    fail(`${to}: scene did not load`);
  };
  /* a theme scene: its own song playing at full voice gain, nothing else audible; any other scene: no song */
  const expect = async (to, label) => {
    const want = SONG[to] || "";
    let s;
    for (let t0 = Date.now(); Date.now() - t0 < 30000; await sleep(500)) {
      s = await snd();
      const quiet = s.voices.every(v => v.src === want ? true : !v.playing);
      if (want ? s.theme === to && s.playing.length === 1 && s.playing[0] === want && s.voices.some(v => v.src === want && v.g > .99 && v.t > 0) && quiet
        : s.theme === "" && s.voices.every(v => !v.playing)) break;
    }
    console.log(`     ${label}: active audio src = ${s.src || "(none)"}; voices ${JSON.stringify(s.voices)}; bgm mix ${s.bgmMix}; panel "${s.now}"`);
    if (want) check(s.theme === to && s.playing.length === 1 && s.playing[0] === want && s.voices.every(v => v.src === want || !v.playing),
      `${label}: plays only ${want}`, {theme: s.theme, playing: s.playing});
    else check(s.theme === "" && s.voices.every(v => !v.playing), `${label}: plays no theme song`, {theme: s.theme, playing: s.playing});
    return s;
  };

  await page.goto(ORIGIN + "/?nosw=1", {waitUntil: "domcontentloaded", timeout: 120000});
  await page.waitForFunction(() => window.__ready, {timeout: SWITCH_MS});
  const pre = await snd();
  check(pre.ctx === "none" && fetched.length === 0, "before any tap: no audio context, no song fetched (autoplay policy)", {ctx: pre.ctx, fetched});
  await page.mouse.click(640, 360);
  await sleep(1500);
  const s0 = await expect("def", "def (after first tap)");
  check(s0.ctx === "running", "first tap starts the audio", {ctx: s0.ctx});

  await go("desert");
  await expect("desert", "desert");
  check(fetched.every(f => f === SONG.desert), "only the desert song has been fetched so far", fetched);

  /* desert -> sea: sample both voices through the crossfade */
  /* sampled in the page, so the samples don't wait on round trips while the sea loads */
  await page.evaluate(() => { window.__fade = []; window.__fadeT = setInterval(() => window.__fade.push(Object.fromEntries(window.__sound.themeVoices.filter(v => v.src.startsWith("theme_")).map(v => [v.src.split("_")[1], v.g]))), 100); });
  await go("sea");
  await sleep(2500);
  const fade = (await page.evaluate(() => { clearInterval(window.__fadeT); return window.__fade; })).filter((f, i, a) => i === 0 || JSON.stringify(f) !== JSON.stringify(a[i - 1]));
  console.log("     crossfade desert -> sea (voice gains, distinct samples every 100 ms):", JSON.stringify(fade));
  const mid = g => g > .05 && g < .95;
  check(fade.some(f => mid(f.desert) || mid(f.sea)), "desert -> sea crossfades rather than cutting", fade.length);
  await expect("sea", "sea");
  check(!fetched.includes(SONG.serengeti), "the savanna song is not fetched before the savanna is shown", fetched);

  await go("serengeti");
  await expect("serengeti", "serengeti");
  /* thunder over the savanna: the song dips under it. The savanna decodes its thunder on first use (a strike before that is
     silent) and delays the roll by the strike's distance on its own clock, so strikes keep coming until one is heard. */
  const d0 = await page.evaluate(() => window.__sound.themeDucks || 0);
  let dip = 1, ambMax = 0, b0 = (await snd()).bus;
  for (let t0 = Date.now(); Date.now() - t0 < 30000 && dip > .7;) {
    await page.evaluate(() => window.__serThn && window.__serThn());
    for (let k = 0; k < 6; k++) { await sleep(250); dip = Math.min(dip, (await snd()).bus / b0); ambMax = Math.max(ambMax, await page.evaluate(() => window.__sound.themeAmb || 0)); }
  }
  await sleep(1500);
  const d1 = await page.evaluate(() => window.__sound.themeDucks || 0);
  check(d1 > d0 && dip < .8, "thunder dips the song", {ducks: d1 - d0, lowest: +dip.toFixed(2), ambientPeak: ambMax});
  let back = 0;
  for (let t0 = Date.now(); Date.now() - t0 < 15000 && back < .95; await sleep(500)) back = (await snd()).bus / b0;
  check(back >= .95, "the song comes back up after the thunder", {level: +back.toFixed(2)});

  /* the sound toggle (♪) stops the song, and turning it back on brings it back */
  await click("#stog");
  await sleep(2500);
  const off = await snd();
  check(off.theme === "" && off.voices.every(v => !v.playing), "sound off: the song stops", {theme: off.theme, voices: off.voices});
  await click("#stog");
  await expect("serengeti", "serengeti (sound back on)");

  /* the music toggle acts on the scene's song here */
  await click("#sbgmtog");
  await sleep(2500);
  const moff = await snd();
  check(moff.theme === "" && moff.voices.every(v => !v.playing) && /已关闭/.test(moff.now), "music toggle off in a theme scene stops its song", {theme: moff.theme, now: moff.now});
  await click("#sbgmtog");
  await expect("serengeti", "serengeti (music back on)");

  await go("jp");
  await expect("jp", "jp courtyard");
  /* the chosen background track (曲一-四) plays in a courtyard, gives way to the desert's song and comes back after it */
  await click("#sbgmtog");
  const mix = async want => { let v; for (let t0 = Date.now(); Date.now() - t0 < 20000; await sleep(250)) { v = (await snd()).bgmMix; if (v !== null && Math.abs(v - want) < .01) break; } return v; };
  check(await mix(1.5) === 1.5, "jp: background track on, mixed in", {bgmMix: (await snd()).bgmMix});
  await go("desert");
  await expect("desert", "desert (again, background track on)");
  check(await mix(0) === 0, "desert: background track silent under the desert song", {bgmMix: (await snd()).bgmMix});
  await go("jp");
  await expect("jp", "jp (again)");
  check(await mix(1.5) === 1.5, "jp: background track back", {bgmMix: (await snd()).bgmMix});
  const counts = Object.fromEntries(Object.values(SONG).map(f => [f, fetched.filter(x => x === f).length]));
  console.log("     media requests per song:", JSON.stringify(counts));
} finally { await browser.close(); server.close(); }
if (failures.length) { console.log(`\n${failures.length} failure(s)`); process.exit(1); }
console.log("\nscene theme songs ok");
