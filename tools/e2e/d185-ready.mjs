// d185: __ready during a yard switch (default yard, then the jp button): when it goes false and true again, and __cySw. Not part of CI. Usage: cd tools/e2e && node d185-ready.mjs
import puppeteer from "puppeteer-core"; import http from "http"; import fs from "fs"; import path from "path";
const root = path.resolve("../.."), T = {".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".wasm": "application/wasm"};
const s = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; const f = path.join(root, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, {"content-type": T[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r); });
await new Promise(r => s.listen(0, "127.0.0.1", r));
const b = await puppeteer.launch({executablePath: "/usr/local/bin/google-chrome", headless: "new", protocolTimeout: 6e5, args: ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"]});
const pg = await b.newPage(); await pg.setViewport({width: 640, height: 360});
await pg.goto(`http://127.0.0.1:${s.address().port}/?nosw=1`, {waitUntil: "domcontentloaded"}); await pg.waitForFunction(() => window.__ready, {timeout: 3e5});
await new Promise(r => setTimeout(r, 3000));
const out = await pg.evaluate(() => new Promise(res => { const L = [], t0 = performance.now(); document.querySelector('[data-y="jp"]').click();
  const iv = setInterval(() => { L.push([Math.round(performance.now() - t0), !!window.__ready]); if (L.length > 3 && window.__ready && window.__cySw.t1) { clearInterval(iv); res({L: L.filter((x, i) => i === 0 || x[1] !== L[i - 1][1]), sw: window.__cySw, t0}); } }, 100); }));
console.log(JSON.stringify({ready0: true, transitions: out.L, switchMs: Math.round(out.sw.t1 - out.sw.t0)})); await b.close(); s.close();
