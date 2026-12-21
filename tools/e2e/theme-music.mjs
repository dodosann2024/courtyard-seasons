// Scene theme songs in the background playlist: serves the repo, opens the site in headless Chrome and, with real clicks (so the
// autoplay policy applies), turns the background music on and walks def -> desert -> sea -> serengeti -> jp. It checks that
// entering a theme scene does not start its song (the background track playing goes on), that the song is in that scene's
// playlist and plays when picked, that an original track (曲一-四) follows once it ends (the song is sought near its end),
// that the list rotation reaches the song after the last track and plays it, that leaving a scene while its song plays
// crossfades to an original track, and that no theme song plays in the courtyards or in another scene: a sampler in the page
// records the playing songs against the app's own scene the whole time. It also checks the lazy fetch, the sound and music
// toggles and the thunder dip.
// The background tracks run about three minutes, so timers longer than 90 s (only the list rotation's) are cut to 4 s.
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
const NAME = {desert: "砂漠の彼方", sea: "Open Horizon", serengeti: "世界はこんなにも"};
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
  await page.evaluateOnNewDocument(() => {
    const st = window.setTimeout;
    window.setTimeout = (fn, ms, ...a) => st(fn, ms > 9e4 ? 4000 : ms, ...a);
    /* every 200 ms: the app's scene, the songs at full voice and the songs still fading out and audible (their gain, ramped
       on the audio clock; the voice itself is let go by a timer after the fade, which a long task of a switch's warm-up on
       software GL can hold back by seconds without a sound being heard) */
    window.__mlog = [];
    setInterval(() => { const s = window.__sound; if (!s || !s.themeVoices) return;
      const V = s.themeVoices.filter(v => v.playing && v.src.startsWith("theme_"));
      window.__mlog.push({t: performance.now(), yard: s.yard, on: V.filter(v => !v.out).map(v => v.src), out: V.filter(v => v.out && v.g > .02).map(v => v.src), bgm: s.bgmPlaying}); }, 200);
  });

  const snd = () => page.evaluate(() => { const s = window.__sound;
    return {yard: s.yard, ctx: s.ctx, theme: s.theme, cur: s.bgmCur, bgm: s.bgmPlaying, bgmOn: s.bgmOn, lp: s.bgmLoop, src: s.themeSrc, bus: s.themeBus,
      voices: s.themeVoices, playing: s.themeVoices.filter(v => v.playing && !v.out).map(v => v.src),
      picker: [...document.querySelectorAll("#sbgm [data-b]")].filter(b => b.offsetParent).map(b => (b.classList.contains("on") ? "▶" : "") + b.textContent)}; });
  const until = async (pred, ms = 30000) => { let s; for (let t0 = Date.now(); Date.now() - t0 < ms; await sleep(400)) { s = await snd(); if (pred(s)) return s; } return s; };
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
      const s = await page.evaluate(() => ({yard: window.__sound.yard, des: !!window.__desReady}));
      if (s.yard === to && (to !== "desert" || s.des)) return;
    }
    fail(`${to}: scene did not load`);
  };
  const show = (label, s) => console.log(`     ${label}: theme src = ${s.src || "(none)"}, background track = ${s.bgm ? "曲" + s.bgm : "(none)"}, playlist at ${s.cur}, picker ${JSON.stringify(s.picker)}`);
  /* the scene's song plays, alone, at full voice, with the background track handed over to it */
  const themePlays = async (to, label) => {
    const s = await until(s => s.theme === to && s.cur === "t" && s.playing.length === 1 && s.playing[0] === SONG[to] && !s.bgm && s.voices.some(v => v.src === SONG[to] && v.g > .99 && v.t > 0));
    show(label, s);
    check(s.theme === to && s.cur === "t" && s.playing.length === 1 && s.playing[0] === SONG[to] && !s.bgm, `${label}: ${SONG[to]} plays`, {theme: s.theme, playing: s.playing, bgm: s.bgm});
    return s;
  };
  /* entering a theme scene: no song is forced, the background track that was playing goes on, and the picker offers the song */
  const noForce = async (to, label, bgm) => {
    await sleep(4000);
    const s = await snd();
    show(label, s);
    check(s.theme === "" && s.bgm === bgm && s.cur === bgm && s.voices.every(v => !v.playing), `${label}: no theme forced, 曲${bgm} goes on`, {theme: s.theme, bgm: s.bgm, cur: s.cur});
    check(s.picker.length === 5 && s.picker[0] === `主题曲 · ${NAME[to]}` && s.picker.filter(p => p.startsWith("▶")).length === 1,
      `${label}: the playlist offers 「主题曲 · ${NAME[to]}」 besides 曲一-四, the playing track marked`, s.picker);
    return s;
  };
  /* the song ends (sought near its end): an original track takes over and the song fades out */
  const themeEnds = async (to, label) => {
    await page.evaluate(() => { const el = window.__sound.themeEl; el.currentTime = el.duration - 4; });
    const s = await until(s => /^[1-4]$/.test(s.bgm) && s.cur === s.bgm && s.theme === "" && s.voices.every(v => !v.playing), 20000);
    show(label, s);
    check(/^[1-4]$/.test(s.bgm) && s.cur === s.bgm && s.theme === "" && s.voices.every(v => !v.playing), `${label}: after ${SONG[to]} ends, 曲${s.bgm} follows`, {bgm: s.bgm, theme: s.theme});
    return s;
  };
  /* sampled in the page every 100 ms: the theme voices' gains, and the background track playing */
  const sampleOn = () => page.evaluate(() => { window.__fade = []; window.__fadeT = setInterval(() => window.__fade.push({bgm: window.__sound.bgmPlaying,
    ...Object.fromEntries(window.__sound.themeVoices.filter(v => v.src.startsWith("theme_")).map(v => [v.src.split("_")[1], v.g]))}), 100); });
  const sampleOff = async () => (await page.evaluate(() => { clearInterval(window.__fadeT); return window.__fade; })).filter((f, i, a) => i === 0 || JSON.stringify(f) !== JSON.stringify(a[i - 1]));
  /* leaving a scene while its song plays: the song fades out over the crossfade and an original track comes in */
  const leaveWhilePlaying = async (from, to) => {
    await sampleOn();
    await go(to);
    const s = await until(s => /^[1-4]$/.test(s.bgm) && s.theme === "" && s.voices.every(v => !v.playing), 15000);
    const fade = await sampleOff();
    console.log(`     leaving ${from} for ${to} (samples every 100 ms, changes only):`, JSON.stringify(fade.slice(0, 30)));
    show(`${to}, after leaving ${from}`, s);
    check(/^[1-4]$/.test(s.bgm) && s.cur === s.bgm && s.theme === "" && s.voices.every(v => !v.playing), `leaving ${from} while its song plays: 曲${s.bgm} takes over, no theme in ${to}`, {bgm: s.bgm, theme: s.theme});
    check(fade.some(f => f[from] > .05 && f[from] < .95), `leaving ${from}: its song crossfades out rather than cutting`, fade.length);
    return s;
  };

  await page.goto(ORIGIN + "/?nosw=1", {waitUntil: "domcontentloaded", timeout: 120000});
  await page.waitForFunction(() => window.__ready, {timeout: SWITCH_MS});
  const pre = await snd();
  check(pre.ctx === "none" && fetched.length === 0, "before any tap: no audio context, no song fetched (autoplay policy)", {ctx: pre.ctx, fetched});
  await page.mouse.click(640, 360);
  await sleep(1000);
  await click("#sbgmtog");
  const s0 = await until(s => s.bgmOn && /^[1-4]$/.test(s.bgm));
  show("def, music on", s0);
  check(s0.ctx === "running" && /^[1-4]$/.test(s0.bgm) && s0.theme === "" && s0.picker.length === 4, "def: the background track plays, no theme song, picker has 曲一-四 only", {bgm: s0.bgm, picker: s0.picker});

  await go("desert");
  const d1 = await noForce("desert", "desert entry", s0.bgm);
  check(fetched.length === 0, "the desert song is not fetched while it is not played", fetched);
  /* picked from the list, the desert song plays; it ends and an original track follows; picked again, it plays again */
  await click("#sbgmth");
  const d2 = await themePlays("desert", "desert, theme picked");
  check(d2.picker[0] === `▶主题曲 · ${NAME.desert}` && d2.picker.length === 5, "desert: the picker marks the song as playing", d2.picker);
  check(fetched.every(f => f === SONG.desert), "only the desert song has been fetched so far", fetched);
  check(await page.evaluate(() => window.__sound.themeEl.loop), "desert, single-track mode: the picked song loops, as a picked track does");
  /* in the list rotation the song hands over to an original track when it ends */
  await click('#sbgmloop [data-lp="list"]');
  await themePlays("desert", "desert, list rotation");
  await themeEnds("desert", "desert, list rotation");
  await click('#sbgmloop [data-lp="1"]');
  await click("#sbgmth");
  await themePlays("desert", "desert, theme picked again");

  const s1 = await leaveWhilePlaying("desert", "sea");
  await noForce("sea", "sea entry", s1.bgm);
  check(!fetched.includes(SONG.sea) && !fetched.includes(SONG.serengeti), "neither the sea nor the savanna song is fetched unplayed", fetched);

  await go("serengeti");
  await noForce("serengeti", "serengeti entry", s1.bgm);
  await click("#sbgmth");
  await themePlays("serengeti", "serengeti, theme picked");
  /* thunder over the savanna: the song dips under it. The savanna decodes its thunder on first use (a strike before that is
     silent) and delays the roll by the strike's distance on its own clock, so strikes keep coming until one is heard. */
  const k0 = await page.evaluate(() => window.__sound.themeDucks || 0);
  /* the song's level, undipped: .9 x music volume squared, as for 曲一-四 */
  const b0 = await page.evaluate(() => .9 * window.__sound.bgmVol ** 2), entry = (await snd()).bus / b0;
  check(entry > .95, "entering the savanna does not dip the song (its ambience starting is not a burst)", {level: +entry.toFixed(2)});
  let dip = 1, ambMax = 0;
  for (let t0 = Date.now(); Date.now() - t0 < 30000 && dip > .7;) {
    await page.evaluate(() => window.__serThn && window.__serThn());
    for (let k = 0; k < 6; k++) { await sleep(250); dip = Math.min(dip, (await snd()).bus / b0); ambMax = Math.max(ambMax, await page.evaluate(() => window.__sound.themeAmb || 0)); }
  }
  await sleep(1500);
  const k1 = await page.evaluate(() => window.__sound.themeDucks || 0);
  check(k1 > k0 && dip < .8, "thunder dips the song", {ducks: k1 - k0, lowest: +dip.toFixed(2), ambientPeak: ambMax});
  const back = (await until(s => s.bus / b0 >= .95, 15000)).bus / b0;
  check(back >= .95, "the song comes back up after the thunder", {level: +back.toFixed(2)});

  /* the sound toggle (♪) stops the song and brings it back; the music toggle does the same for the whole playlist */
  await click("#stog");
  const off = await until(s => s.theme === "" && s.voices.every(v => !v.playing), 8000);
  check(off.theme === "" && off.voices.every(v => !v.playing), "sound off: the song stops", {theme: off.theme});
  await click("#stog");
  await themePlays("serengeti", "serengeti, sound back on");
  await click("#sbgmtog");
  const moff = await until(s => !s.bgmOn && s.theme === "" && !s.bgm && s.voices.every(v => !v.playing), 8000);
  check(!moff.bgmOn && moff.theme === "" && !moff.bgm && moff.voices.every(v => !v.playing), "music off: the playlist stops", {theme: moff.theme, bgm: moff.bgm});
  await click("#sbgmtog");
  await themePlays("serengeti", "serengeti, music back on");

  /* list rotation: the song hands over to the chosen tracks, and when the rotation reaches it after the last one it plays */
  await click('#sbgmloop [data-lp="list"]');
  await themeEnds("serengeti", "serengeti, list rotation");
  const seen = [];
  const again = await until(s => { if (s.bgm && seen.at(-1) !== s.bgm) seen.push(s.bgm); return s.theme === "serengeti" && s.cur === "t" && s.playing[0] === SONG.serengeti; }, 60000);
  show("serengeti, rotation reached the song", again);
  check(again.theme === "serengeti" && again.cur === "t" && seen.length >= 1, "list rotation: after the original tracks it reaches the savanna song, which plays", {tracks: seen.map(n => "曲" + n)});

  const j = await leaveWhilePlaying("serengeti", "jp");
  await sleep(3000);
  const j2 = await snd();
  show("jp courtyard", j2);
  check(j2.theme === "" && /^[1-4]$/.test(j2.bgm) && j2.voices.every(v => !v.playing) && j2.picker.length === 4, "jp: no theme song, the background track plays, picker has 曲一-四 only",
    {theme: j2.theme, bgm: j2.bgm, picker: j2.picker, settled: j.theme === ""});

  /* over the whole walk: a song at full voice only ever belongs to the app's current scene, and a song left behind is gone
     within the 1.5 s fade (plus sampling slack) */
  const log = await page.evaluate(() => window.__mlog);
  const own = log.filter(e => e.on.some(src => src !== SONG[e.yard]));
  let since = 0, prev = "", worst = 0;
  for (const e of log) { if (e.yard !== prev) { prev = e.yard; since = e.t; } if (e.out.some(src => src !== SONG[e.yard])) worst = Math.max(worst, e.t - since); }
  const per = {};
  for (const e of log) for (const src of e.on) (per[e.yard] ||= new Set()).add(src);
  console.log("     songs heard per scene over the walk:", JSON.stringify(Object.fromEntries(Object.entries(per).map(([k, v]) => [k, [...v]]))), `(${log.length} samples)`);
  check(own.length === 0, "no theme song ever plays outside its own scene", own.slice(0, 3));
  check(worst < 3000, "a song left behind fades out within the crossfade", {longestFadeMs: Math.round(worst)});
  check(!per.def && !per.jp, "the courtyards never play a theme song", {def: per.def && [...per.def], jp: per.jp && [...per.jp]});
} finally { await browser.close(); server.close(); }
if (failures.length) { console.log(`\n${failures.length} failure(s)`); process.exit(1); }
console.log("\nscene theme songs ok");
