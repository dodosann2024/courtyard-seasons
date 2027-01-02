// The models' own cache in the service worker (src/sw.js, cym-1) and the idle prefetch into it (src/ui.js diskPre), on HTTPS
// localhost with a copy of the site that is really rebuilt (tools/build.py) between releases. Two parts:
//   worker: an empty page under the worker. What is stored and under which key, the browser getting a model before it is
//     checked, a changed body kept out, models outside the manifest, one file at a time, pause, abort, a stopped worker, the
//     device's twins, a code-only release, a release with one model changed, and a release rolled back (OLD_SW)
//   page: the real site. When it asks for the prefetch and when it must not (saveData, __cyNoPre, a slow or cellular line, a
//     full disk), input, a hidden tab, a scene switch, a phone's second switch, and the listeners gone at the end
// Requests are the server's own log; the worker's prefetches are told from the page's by their referrer (sw.js).
// Usage: npm i --no-save playwright (in tools/e2e, or PW=/dir/with/it); node tools/e2e/sw-models.mjs
//   ENG=webkit: the worker part in WebKit; PARTS=worker,page; OLD_SW=/path/to/an/older/sw.js: also roll back to it
import http2 from "node:http2";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../..");
const {webkit, chromium, devices} = createRequire(path.join(process.env.PW || HERE, "x.js"))("playwright");
const ENG = process.env.ENG || "chromium", PARTS = (process.env.PARTS || (ENG === "webkit" ? "worker" : "worker,page")).split(",");
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "swm-")), SITE = path.join(tmp, "site");
process.on("exit", () => fs.rmSync(tmp, {recursive: true, force: true}));

const fails = []; let n = 0;
const ok = (c, name, info) => { n++; if (!c) fails.push(name); console.log(`${c ? "PASS" : "FAIL"}  ${name}${info === undefined ? "" : "  " + JSON.stringify(info)}`); };
const until = async (f, ms, what) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(50)) { const v = await f(); if (v) return v; } throw new Error("timed out: " + what); };

/* ---------- the site and its server ---------- */
fs.mkdirSync(path.join(SITE, "tools"), {recursive: true});
for (const d of ["assets", "src"]) fs.cpSync(path.join(ROOT, d), path.join(SITE, d), {recursive: true});
fs.copyFileSync(path.join(ROOT, "tools/build.py"), path.join(SITE, "tools/build.py"));
const swText = () => fs.readFileSync(path.join(SITE, "sw.js"), "utf8");
const build = () => { execFileSync("python3", [path.join(SITE, "tools/build.py")], {stdio: "ignore"}); const s = swText();
  return {V: /const V="([^"]+)"/.exec(s)[1], M: JSON.parse(/MODELS=(\{[^}]*\})/.exec(s)[1])}; };
const glb = k => path.join(SITE, "assets/models", k + ".glb"), h16 = b => createHash("sha256").update(b).digest("hex").slice(0, 16);

const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".jpg": "image/jpeg", ".webp": "image/webp", ".ktx2": "image/ktx2",
  ".glb": "model/gltf-binary", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wasm": "application/wasm"};
const k = path.join(tmp, "k.pem"), c = path.join(tmp, "c.pem");
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", k, "-out", c, "-days", "2", "-subj", "/CN=localhost"], {stdio: "ignore"});
/* glbMs: how long each model takes, its first half at once; body: other bytes for a model. Models are never kept by the HTTP cache, so each one asked for is in the log */
const srv = {log: [], glbMs: 0, body: {}};
const server = http2.createSecureServer({key: fs.readFileSync(k), cert: fs.readFileSync(c), allowHTTP1: true}, async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "https://x").pathname);
  if (p === "/__t/") { res.writeHead(200, {"content-type": "text/html"}); res.end("<!doctype html><title>t</title>"); return; }
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(SITE, p), ext = path.extname(f), m = /^\/assets\/models\/([\w-]+)\.glb$/.exec(p);
  if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const b = m && srv.body[m[1]] || fs.readFileSync(f), h = {"content-type": TYPES[ext] || "application/octet-stream", "content-length": b.length, "cache-control": m ? "no-store" : "no-cache"};
  if (!m) { res.writeHead(200, h); res.end(b); return; }
  const e = {k: m[1], sw: /\/sw\.js$/.test(req.headers.referer || ""), t0: Date.now(), t1: 0, cut: false}; srv.log.push(e);
  res.on("close", () => { if (!e.t1) { e.cut = true; e.t1 = Date.now(); } });
  res.writeHead(200, h); res.write(b.subarray(0, b.length >> 1)); if (srv.glbMs) await sleep(srv.glbMs);
  if (e.cut) return; res.end(b.subarray(b.length >> 1), () => { e.t1 = e.t1 || Date.now(); }); });
await new Promise(r => server.listen(0, "127.0.0.1", r));
const ORIGIN = `https://localhost:${server.address().port}`;
const overlap = l => Math.max(0, ...l.map(a => l.filter(b => b.t0 <= a.t0 && (!b.t1 || b.t1 > a.t0)).length));
const pre = (from = 0) => srv.log.slice(from).filter(e => e.sw);

/* ---------- browser ---------- */
const browser = ENG === "webkit" ? await webkit.launch() : await chromium.launch({executablePath: CHROME,
  args: ["--ignore-certificate-errors", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio", "--ignore-gpu-blocklist"]});
/* under the worker from the start: registered from the empty page, which then waits until the worker controls it */
const open = async opt => { const ctx = await browser.newContext({ignoreHTTPSErrors: true, viewport: {width: 480, height: 320}, ...opt}), page = await ctx.newPage();
  await page.goto(ORIGIN + "/__t/");
  await page.evaluate(async () => { window.__done = 0; navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.t === "mpre" && e.data.done) window.__done++; });
    const c = new Promise(r => navigator.serviceWorker.controller ? r() : navigator.serviceWorker.addEventListener("controllerchange", () => r(), {once: true}));
    await navigator.serviceWorker.register("/sw.js"); await c; });
  return {ctx, page}; };
const pool = page => page.evaluate(async () => (await (await caches.open("cym-1")).keys()).map(r => r.url).sort());
const names = page => page.evaluate(() => caches.keys());
const post = (page, m) => page.evaluate(m => navigator.serviceWorker.controller.postMessage({t: "mpre", ...m}), m);
const get = (page, k) => page.evaluate(async k => { const b = await (await fetch("/assets/models/" + k + ".glb")).arrayBuffer();
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", b), 0, 8)].map(x => x.toString(16).padStart(2, "0")).join(""); }, k);
const has = (page, k, h) => pool(page).then(l => l.includes(`${ORIGIN}/assets/models/${k}.glb?h=${h}`));
const release = async page => { const r = build();
  await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration("/")).update(); });
  await until(async () => (await names(page)).filter(k => k.startsWith("cy-")).join() === "cy-" + r.V, 30e3, "the new release active"); await sleep(1000); return r; };

async function worker() {
  let {V, M} = build(); const all = Object.keys(M), desk = all.filter(k => !/_mobile$/.test(k)), mob = all.filter(k => /_mobile$/.test(k) || !M[k + "_mobile"]);
  const want = (ks, m = M) => ks.map(k => `${ORIGIN}/assets/models/${k}.glb?h=${m[k]}`).sort();
  ok(all.length === 34 && all.every(k => M[k] === h16(fs.readFileSync(glb(k)))), "manifest: the live models by the first 16 hex digits of their SHA-256", all.length);
  ok(all.findIndex(k => !k.startsWith("ser_")) === all.filter(k => k.startsWith("ser_")).length, "manifest: the savanna's first, then the desert's");

  const {ctx, page} = await open();
  /* the page's own requests */
  srv.glbMs = 1500; let r = await page.evaluate(async () => { const t = performance.now(), rs = await fetch("/assets/models/tent.glb"), rd = rs.body.getReader(); await rd.read(); const first = performance.now() - t;
    while (!(await rd.read()).done); return {first, all: performance.now() - t}; });
  ok(r.first < 1000 && r.all > 1400, "miss: the page reads the response as it comes in, before the check", {first: Math.round(r.first), all: Math.round(r.all)}); srv.glbMs = 0;
  await until(() => has(page, "tent", M.tent), 5e3, "tent stored");
  r = await page.evaluate(async () => { const k = (await (await caches.open("cym-1")).keys())[0], m = await (await caches.open("cym-1")).match(k); return {url: k.url, type: m.headers.get("content-type"), n: (await m.arrayBuffer()).byteLength}; });
  ok(r.url === want(["tent"])[0] && r.type === "model/gltf-binary" && r.n === fs.statSync(glb("tent")).size, "miss: the checked bytes are stored under the model's hash", r);
  let at = srv.log.length; ok(await get(page, "tent") === M.tent && srv.log.length === at, "hit: from the cache, no request");
  srv.glbMs = 600; at = srv.log.length; r = await page.evaluate(() => Promise.all([1, 2].map(() => fetch("/assets/models/trout_v3.glb").then(r => r.arrayBuffer()).then(b => b.byteLength)))); srv.glbMs = 0;
  await until(() => has(page, "trout_v3", M.trout_v3), 5e3, "trout stored"); ok(r[0] === r[1] && r[0] === fs.statSync(glb("trout_v3")).size, "two requests for one model at once both get it whole");
  const other = fs.readdirSync(path.join(SITE, "assets/models")).filter(f => f.endsWith(".glb") && !M[f.slice(0, -4)]).sort((a, b) => fs.statSync(glb(a.slice(0, -4))).size - fs.statSync(glb(b.slice(0, -4))).size)[0].slice(0, -4);
  await get(page, other); await sleep(500);
  r = await page.evaluate(async ([V, k]) => { const l = (await (await caches.open("cy-" + V)).keys()).map(r => new URL(r.url).pathname).filter(p => p.startsWith("/assets/models/")); return {l, pool: (await (await caches.open("cym-1")).keys()).some(r => r.url.includes(k))}; }, [V, other]);
  ok(r.l.join() === `/assets/models/${other}.glb` && !r.pool, "a model outside the manifest takes the old path (cy-), the others do not", r.l);

  /* a body that is not the release's */
  const flip = k => { const b = Buffer.from(fs.readFileSync(glb(k))); b[b.length >> 1] ^= 1; return srv.body[k] = b; }, bad = flip("cholla_v2");
  ok(await get(page, "cholla_v2") === h16(bad), "changed body: still given to the page"); await sleep(800);
  ok(!(await pool(page)).some(u => u.includes("cholla_v2")), "changed body: not stored from the page's request");

  /* fetched ahead: paused, aborted, taken over by the page, then to the end */
  srv.glbMs = 500; at = srv.log.length; await post(page, {on: 1, mob: false});
  await until(() => pre(at).length === 3, 20e3, "three fetched ahead"); await post(page, {on: 0}); const cur3 = pre(at)[2].k; await sleep(2000);
  ok(pre(at).length === 3 && !pre(at)[2].cut && await has(page, cur3, M[cur3]), "on:0: the file in flight is finished and stored, no other started", pre(at).map(e => e.k));
  srv.glbMs = 3000; await post(page, {on: 1, mob: false}); await until(() => pre(at).length === 4, 5e3, "a fourth"); await sleep(300); await post(page, {on: 0, abort: 1});
  const e4 = pre(at)[3]; await until(() => e4.t1, 2500, "the fourth ended"); await sleep(1000);
  ok(e4.cut && pre(at).length === 4 && !await has(page, e4.k, M[e4.k]), "abort: the file in flight is dropped, nothing stored, no other started", {k: e4.k, ms: e4.t1 - e4.t0});
  await post(page, {on: 1, mob: false}); const e5 = await until(() => pre(at)[4], 5e3, "a fifth"); ok(e5.k === e4.k, "on:1 again: goes on with the file that was dropped", e5.k);
  await sleep(200); srv.glbMs = 300; const h5 = await get(page, e5.k);
  ok(h5 === M[e5.k] && e5.cut, "the page asks for the file in flight: the prefetch lets go of it and the page's copy is stored"); await until(() => has(page, e5.k, M[e5.k]), 5e3, "the page's copy stored");
  if (ENG === "chromium") { await until(() => pre(at).some(e => !e.t1), 5e3, "one in flight"); const cdp = await browser.newBrowserCDPSession(), t = (await cdp.send("Target.getTargets")).targetInfos.filter(x => x.type === "service_worker");
    for (const x of t) await cdp.send("Target.closeTarget", {targetId: x.targetId});
    await sleep(1500); const q = pre(at).length; await sleep(1500); ok(pre(at).length === q, "the worker stopped: nothing more is fetched", {workers: t.length}); }
  flip("gerbil_v5b"); srv.glbMs = 60; await post(page, {on: 1, mob: false});
  await until(async () => (await pool(page)).length >= desk.length - 2, 60e3, "the rest"); await sleep(1500);
  ok(await page.evaluate(() => window.__done) === 0 && pre(at).some(e => e.k === "gerbil_v5b") && !(await pool(page)).some(u => /cholla_v2|gerbil_v5b/.test(u)), "changed body: not stored from the prefetch either, and no done");
  const tries = pre(at).filter(e => e.k === "gerbil_v5b").length; await post(page, {on: 1, mob: false}); await sleep(800);
  ok(tries === 1 && pre(at).filter(e => e.k === "gerbil_v5b").length === tries, "changed body: not fetched again and again", tries);
  srv.body = {}; for (const k of ["cholla_v2", "gerbil_v5b"]) { await get(page, k); await until(() => has(page, k, M[k]), 5e3, "the right " + k); } await post(page, {on: 1, mob: false});
  await until(() => page.evaluate(() => window.__done > 0), 5e3, "done");
  ok(JSON.stringify(await pool(page)) === JSON.stringify(want(desk)), "done: every desktop model and no phone twin", desk.length);
  ok(overlap(pre(at)) === 1, "never more than one prefetch at a time", {max: overlap(pre(at)), requests: pre(at).length});
  const order = [...new Set(pre(at).map(e => e.k))].map(k => desk.indexOf(k)); ok(order.every((x, i) => !i || x > order[i - 1]), "in the manifest's order");
  at = srv.log.length; await post(page, {on: 1, mob: false}); await until(() => page.evaluate(() => window.__done > 1), 5e3, "done again"); ok(srv.log.length === at, "all stored: done at once, no request");

  /* a release that changes only code */
  const V0 = V, keys0 = await pool(page); fs.appendFileSync(path.join(SITE, "src/ui.js"), "/* sw-models */\n"); at = srv.log.length; ({V, M} = await release(page));
  ok(V !== V0 && JSON.stringify(await pool(page)) === JSON.stringify(keys0), "code-only release: every model is still there", {from: V0, to: V, models: keys0.length});
  ok(await get(page, "ser_zebra") === M.ser_zebra && srv.log.length === at, "code-only release: no model downloaded again");

  /* a release with one model changed; the CDN still has the old one at first */
  const old = fs.readFileSync(glb("tent")), M0 = M; fs.writeFileSync(glb("tent"), Buffer.concat([old, Buffer.from([0, 0, 0, 0])])); srv.body.tent = old; ({V, M} = await release(page));
  const rest = desk.filter(k => k !== "tent");
  ok(M.tent !== M0.tent && rest.every(k => M[k] === M0[k]) && JSON.stringify(await pool(page)) === JSON.stringify(want(rest)), "one model changed: only its old copy is removed", {was: M0.tent, now: M.tent});
  ok(await get(page, "tent") === M0.tent, "one model changed: a stale copy from the CDN still shows"); await sleep(600); ok(JSON.stringify(await pool(page)) === JSON.stringify(want(rest)), "one model changed: the stale copy is not stored");
  delete srv.body.tent; at = srv.log.length; await get(page, "tent"); await until(() => has(page, "tent", M.tent), 5e3, "the new tent"); await post(page, {on: 1, mob: false}); await sleep(800);
  ok(JSON.stringify(await pool(page)) === JSON.stringify(want(desk)) && srv.log.length === at + 1, "one model changed: only that one is downloaded");

  if (process.env.OLD_SW) { const s = fs.readFileSync(process.env.OLD_SW, "utf8").replace(/const V="[^"]+"/, 'const V="rolledback-0"'); fs.writeFileSync(path.join(SITE, "sw.js"), s);
    await page.evaluate(async () => { await (await navigator.serviceWorker.getRegistration("/")).update(); }); await until(async () => (await names(page)).includes("cy-rolledback-0") && !(await names(page)).includes("cy-" + V), 30e3, "the rollback active"); await sleep(1500);
    ok(JSON.stringify(await pool(page)) === JSON.stringify(want(desk)), "rolled back to an older worker: the models are still there"); build(); }
  await ctx.close();

  /* a phone's set */
  const ph = await open(); srv.glbMs = 0; at = srv.log.length; await post(ph.page, {on: 1, mob: true}); await until(() => ph.page.evaluate(() => window.__done > 0), 60e3, "the phone's done");
  ok(JSON.stringify(await pool(ph.page)) === JSON.stringify(want(mob)) && pre(at).length === mob.length, "a phone: the _mobile twins, and what has no twin, never both", mob.length); await ph.ctx.close();
}

/* ---------- the real page ---------- */
const visit = async (init, opt) => { const s = await open(opt);
  await s.ctx.addInitScript(() => { window.__mp = []; window.__ls = {}; const p = ServiceWorker.prototype.postMessage; ServiceWorker.prototype.postMessage = function (m, ...a) { window.__mp.push({...m, at: performance.now()}); return p.call(this, m, ...a); };
    /* window listeners for input that come and go with the prefetch: those added after the page's own start and passive, by handler name */
    const A = window.addEventListener, R = window.removeEventListener; window.addEventListener = function (k, f, o) { if (f && f.name === "dpIn") window.__ls[k] = o && o.passive ? 1 : -1; return A.call(window, k, f, o); };
    window.removeEventListener = function (k, f, o) { if (f && f.name === "dpIn") delete window.__ls[k]; return R.call(window, k, f, o); }; });
  if (init) await s.ctx.addInitScript(init);
  const at = srv.log.length; await s.page.goto(ORIGIN + "/", {waitUntil: "commit"}); await s.page.waitForFunction(() => window.__ready && window.__firstFrame, null, {timeout: 180e3});
  return {...s, at, mp: () => s.page.evaluate(() => window.__mp.filter(m => m.t === "mpre")), ls: () => s.page.evaluate(() => window.__ls)}; };
const sw = async (v, y) => { await v.page.evaluate(y => window.__go(y), y); await v.page.waitForFunction(y => window.__cySw && window.__cySw.y === y && window.__cySw.t1 > 0 && window.__ready, y, {timeout: 240e3}); };

async function site() {
  build(); srv.glbMs = 1200; const EV = ["keydown", "pointerdown", "pointerup", "touchend", "touchstart", "visibilitychange", "wheel"];
  const conn = o => `Object.defineProperty(Navigator.prototype,"connection",{configurable:true,get:()=>(${JSON.stringify(o)})})`, disk = free => `navigator.storage.estimate=()=>Promise.resolve({quota:1e9,usage:1e9-${free}})`;

  const v = await visit(`${conn({effectiveType: "4g", type: "wifi"})};${disk(200 * 1048576)}`); const mp = v.mp;
  ok(!(await mp()).length && !Object.keys(await v.ls()).length, "page: nothing asked for and no input listener before the page is in");
  await until(async () => (await mp()).some(m => m.on === 1), 30e3, "asked for"); const e0 = await until(() => pre(v.at)[0], 5e3, "the first file");
  ok((await mp())[0].mob === false && e0.k === "ser_buffalo_bull", "page: a desktop with 200 MB free asks for the desktop set", (await mp())[0]);
  let l = await v.ls(); ok(Object.keys(l).sort().join() === EV.join() && Object.values(l).every(x => x === 1), "page: then listens for input, passively", Object.keys(l).sort());
  /* emptied between the steps, so the set is never complete (and the listeners gone) before the last one */
  const empty = () => v.page.evaluate(async () => { const c = await caches.open("cym-1"); for (const k of await c.keys()) await c.delete(k); });
  for (const [what, act] of [["wheel", () => v.page.mouse.wheel(0, 1)], ["keydown", () => v.page.keyboard.press("a")], ["pointer", async () => { await v.page.mouse.move(240, 160); await v.page.mouse.down(); await v.page.mouse.up(); }]]) {
    await empty(); await until(() => pre(v.at).some(e => !e.t1), 20e3, "one in flight"); const c0 = pre(v.at).length, n0 = (await mp()).length; await act(); await until(async () => (await mp()).length > n0, 3e3, "on:0");
    const m = (await mp())[n0]; await sleep(3500); const c1 = pre(v.at).length, last = pre(v.at)[c1 - 1], more = (await mp()).length;
    ok(m.on === 0 && !m.abort && more === n0 + 1 && c1 - c0 <= 1 && last.t1 && !last.cut, `page: input (${what}) pauses it, the file in flight finishes`, {started: c1 - c0});
    await until(async () => (await mp()).length > n0 + 1, 10e3, "resumed"); const q = (await mp())[n0 + 1]; ok(q.on === 1 && q.at - m.at > 4900, `page: and it resumes after five quiet seconds (${what})`, Math.round(q.at - m.at)); }

  /* held down: a long drag is input too */
  await empty(); let n0 = (await mp()).length; await v.page.mouse.down(); await sleep(7000); let a = (await mp()).slice(n0); await v.page.mouse.up(); ok(a.length === 1 && a[0].on === 0, "page: not resumed while a button is held"); await until(async () => (await mp()).slice(n0).some(m => m.on === 1), 10e3, "resumed after the drag");
  /* a hidden tab */
  const vis = s => v.page.evaluate(s => { Object.defineProperty(document, "visibilityState", {configurable: true, get: () => s}); document.dispatchEvent(new Event("visibilitychange", {bubbles: true})); }, s);
  await empty(); n0 = (await mp()).length; await vis("hidden"); await sleep(6500); a = (await mp()).slice(n0); ok(a.length === 1 && a[0].on === 0, "page: a hidden tab stops it and does not resume"); await vis("visible"); await until(async () => (await mp()).slice(n0).some(m => m.on === 1), 10e3, "resumed when shown"); ok(true, "page: shown again, it resumes");

  /* a scene switch */
  await empty(); srv.glbMs = 6000; const e = await until(() => pre(v.at).find(e => !e.t1 && Date.now() - e.t0 < 1500), 30e3, "a fresh one in flight"); n0 = (await mp()).length; const c0 = pre(v.at).length; await v.page.evaluate(() => { window.__go("jp"); });
  await until(() => e.t1, 4e3, "the one in flight ended"); a = (await mp())[n0]; ok(a.on === 0 && a.abort === 1 && e.cut, "page: a switch aborts the file in flight", {k: e.k, ms: e.t1 - e.t0});
  await v.page.waitForFunction(() => window.__cySw && window.__cySw.y === "jp" && window.__cySw.t1 > 0, null, {timeout: 240e3}); const [t1, m1] = await v.page.evaluate(() => [window.__cySw.t1, window.__mp.filter(m => m.t === "mpre")]);
  ok(!m1.slice(n0 + 1).some(m => m.on === 1 && m.at < t1), "page: nothing asked for while the switch runs"); await until(async () => (await mp()).slice(n0 + 1).some(m => m.on === 1), 15e3, "asked for after the switch"); await until(() => pre(v.at).length > c0, 15e3, "fetching after the switch"); ok(true, "page: it goes on after the switch");

  /* turned off while the page is open, then to the end */
  await v.page.evaluate(() => { window.__cyNoPre = 1; }); n0 = (await mp()).length; await v.page.mouse.wheel(0, 1); await sleep(7000); a = (await mp()).slice(n0); ok(a.length === 1 && a[0].on === 0, "page: __cyNoPre set later is seen at the next resume");
  srv.glbMs = 0; await v.page.evaluate(() => { window.__cyNoPre = 0; }); await v.page.mouse.wheel(0, 1); await until(async () => !Object.keys(await v.ls()).length, 90e3, "the listeners gone");
  n0 = (await mp()).length; await v.page.mouse.wheel(0, 1); await v.page.keyboard.press("a"); await sleep(6000); ok((await mp()).length === n0, "page: done, the listeners are gone and input asks for nothing");
  ok(overlap(pre(v.at)) === 1, "page: never more than one prefetch at a time", {max: overlap(pre(v.at)), requests: pre(v.at).length}); await v.ctx.close();

  /* where it must not run */
  srv.glbMs = 0;
  for (const [what, init, none] of [["saveData", conn({saveData: true, effectiveType: "4g"}), 1], ["__cyNoPre", "window.__cyNoPre=1"], ["a 3g line", conn({effectiveType: "3g"})], ["a cellular line", conn({effectiveType: "4g", type: "cellular"})], ["under 200 MB free", disk(200 * 1048576 - 1)]]) {
    const x = await visit(init); await sleep(9000); const m = await x.mp(), g = pre(x.at).length, all = srv.log.length - x.at;
    ok(!m.length && !g && (!none || !all), `page: ${what}: no prefetch request${none ? ", and no model at all" : ""}`, {asked: m.length, prefetched: g, models: all}); await x.ctx.close(); }

  /* a phone: only from the second switch on */
  const {defaultBrowserType, ...phone} = devices["iPhone 13"], p = await visit(null, {...phone, deviceScaleFactor: 1}); await sleep(7000); ok(!(await p.mp()).length, "phone: nothing at the start");
  await sw(p, "jp"); await sleep(3000); ok(!(await p.mp()).some(m => m.on), "phone: nothing after the first switch"); srv.glbMs = 100; await sw(p, "def"); await until(async () => (await p.mp()).some(m => m.on === 1), 15e3, "asked for after the second"); await until(() => pre(p.at).length > 8, 30e3, "fetching");
  const g = pre(p.at).map(e => e.k); ok((await p.mp()).find(m => m.on).mob === true && g.slice(0, 7).every(k => /^ser_\w+_mobile$/.test(k)) && !g.some(k => /^ser_/.test(k) && !/_mobile$/.test(k)), "phone: after the second, the phone's set", g); await p.ctx.close();
}

let err = null;
try { if (PARTS.includes("worker")) await worker(); if (PARTS.includes("page")) await site(); } catch (e) { err = e; console.log("FAIL  stopped: " + e.stack); }
console.log(`${ENG}: ${n - fails.length}/${n} checks passed${err ? ", stopped early" : ""}${fails.length ? "\nfailed:\n  " + fails.join("\n  ") : ""}`);
await browser.close(); server.close(); process.exit(err || fails.length ? 1 : 0);
