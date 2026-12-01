// d191 census of the desert: meshes and vertices in its scene once every model is in (desktop, /desert/), main (MAIN dir) and
//   this checkout (NEW), plus the sand falls (the falls' ribbon geometry holds one lip per fall). Writes OUT (json).
// Usage: MAIN=/tmp/m191 NEW=/tmp/b191 OUT=/tmp/d191/census.json node tools/e2e/d191-census.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const DIRS = {main: path.resolve(process.env.MAIN || "/tmp/m191"), branch: path.resolve(process.env.NEW || ".")}, OUT = process.env.OUT || "/tmp/d191/census.json";
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--mute-audio"];
const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".glb": "model/gltf-binary", ".css": "text/css", ".wasm": "application/wasm", ".webp": "image/webp", ".ktx2": "image/ktx2"};
const serve = root => new Promise(r => { const s = http.createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res); }); s.listen(0, "127.0.0.1", () => r(`http://127.0.0.1:${s.address().port}`)); });
const res = {};
for (const who of ["main", "branch"]) {
  const url = await serve(DIRS[who]), b = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 900000, args: ARGS});
  const p = await b.newPage(); await p.setViewport({width: 1280, height: 720});
  await p.goto(`${url}/desert/?nosw=1&debug=1`, {waitUntil: "domcontentloaded", timeout: 300000});
  await p.waitForFunction(() => window.__desProg && window.__desProg().done, {timeout: 600000, polling: 1000});
  const take = () => p.evaluate(() => { const S = window.__C().Jt, c = {meshes: 0, verts: 0, visMeshes: 0, visVerts: 0}, kids = [];
    const vis = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
    S.traverse(o => { if (!o.isMesh && !o.isPoints && !o.isLine) return; const n = o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count : 0;
      if (o.isMesh) { c.meshes++; c.verts += n; if (vis(o)) { c.visMeshes++; c.visVerts += n; } } });
    for (const k of S.children) { let m = 0, v = 0; k.traverse(o => { if (o.isMesh) { m++; v += o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count : 0; } }); kids.push([k.name || k.type, m, v]); }
    kids.sort((a, b) => b[1] - a[1]);
    /* the falls: the mesh whose geometry carries the falls' per-vertex attribute aK (fall rate, seed, half width, depth) */
    let falls = null; S.traverse(o => { const g = o.geometry; if (o.isMesh && g && g.attributes.aK && g.attributes.aU) { const K = g.attributes.aK.array, s = new Set(); for (let i = 0; i < K.length; i += 4) s.add(K[i] + ":" + K[i + 2]); falls = (falls || 0) + s.size; } });
    return {...c, sandfalls: falls, topChildren: kids}; });
  /* several readings 4 s apart: the scene also holds short-lived groups (they come and go with the desert's life) */
  const reads = []; for (let k = 0; k < +(process.env.READS || 6); k++) { if (k) await new Promise(r => setTimeout(r, 4000)); reads.push(await take()); }
  res[who] = {...reads[0], reads: reads.map(r => [r.meshes, r.verts, r.sandfalls])};
  console.log(who, JSON.stringify(res[who].reads)); await b.close();
}
fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); process.exit(0);
