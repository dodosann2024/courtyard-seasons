// d198: three.js getParameters calls per drawn frame on the clear-day desert (iPhone 13, CPU throttled THR x), and the lights state
// version in each, for frames with more than six. Needs a copy of the build whose app bundle counts the calls: in assets/app.*.js
// replace "function m(S,R,Y,rt,Q){let L=rt.fog," with
// "function m(S,R,Y,rt,Q){window.__gp&&window.__gp.push([S.type,S.name||"",S.id,R?R.version:-1]);let L=rt.fog,"
// Usage: DIR=<instrumented copy> RUNS=2 THR=6 taskset -c 0,1 node tools/e2e/d198-getparams.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import puppeteer, {KnownDevices} from "puppeteer-core";
const DIR = process.env.DIR || "/tmp/p197i", SEC = +(process.env.SEC || 20), THR = +(process.env.THR || 4), RUNS = +(process.env.RUNS || 1);
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"];
const T = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".glb": "model/gltf-binary", ".wasm": "application/wasm", ".webp": "image/webp", ".ktx2": "image/ktx2"};
const serve = root => new Promise(r => { const s = http.createServer((q, res) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, {"content-type": T[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); }); s.listen(0, "127.0.0.1", () => r(`http://127.0.0.1:${s.address().port}`)); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const url = await serve(DIR);
for (let run = 0; run < RUNS; run++) {
  const br = await puppeteer.launch({executablePath: "/usr/bin/google-chrome-stable", headless: "new", protocolTimeout: 1800000, args: ARGS});
  const wd = setTimeout(() => br.process().kill("SIGKILL"), 900000);
  try {
    const p = await br.newPage(); await p.emulate(KnownDevices["iPhone 13"]);
    await p.evaluateOnNewDocument(() => { const raf = window.requestAnimationFrame.bind(window); window.__fr = []; window.__on = false;
      window.requestAnimationFrame = cb => raf(ts => { if (!window.__on) { cb(ts); return; } window.__gp = []; const a = performance.now(); cb(ts); const d = performance.now() - a, g = window.__gp; window.__gp = null;
        const by = {}; for (const x of g) { const k = x[0] + (x[1] ? ":" + x[1] : ""); by[k] = (by[k] || 0) + 1; } const lv = [...new Set(g.map(x => x[3]))];
        window.__fr.push([+d.toFixed(1), g.length, lv.join("/"), Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => k + "x" + v).join(" ")]); }); });
    const c = await p.target().createCDPSession(); await c.send("Emulation.setCPUThrottlingRate", {rate: THR});
    await p.goto(`${url}/desert/?nosw=1`, {waitUntil: "domcontentloaded", timeout: 600000});
    const t0 = Date.now(); while (!(await p.evaluate(() => !!(window.__desProg && window.__desProg().done)))) { if (Date.now() - t0 > 900000) throw new Error("never done"); await sleep(2000); }
    await sleep(5000); await p.evaluate(() => { window.__fr = []; window.__on = true; }); await sleep(SEC * 1000);
    const fr = await p.evaluate(() => { window.__on = false; return window.__fr; });
    const big = fr.filter(x => x[0] > 1);
    console.log(`run ${run}: frames ${big.length}, getParameters per drawn frame: ${big.map(x => x[1]).join(",")}`);
    for (const x of big.filter(x => x[1] > 6)) console.log("  ", JSON.stringify(x));
  } catch (e) { console.log("failed", e.message); }
  clearTimeout(wd); try { br.process().kill("SIGKILL"); } catch {}
}
process.exit(0);
