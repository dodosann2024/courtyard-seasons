// Pixel diff of GLB pairs: each model rendered alone with the site's own three, GLTFLoader, meshopt decoder and KTX2 transcoder,
// framed tight from four sides, at the start, middle and end of every clip (and the bind pose), once from directory A and once
// from directory B. Reports, per model, how many pixels differ at all and the largest channel difference.
// Usage: A=/tmp/main/assets/models B=assets/models MODELS=camel_v4b,ser_elephant OUT=/tmp/glbdiff node tools/e2e/glb-diff.mjs
// A model may name what the scene takes from it (model:mode), both files then compared through it: "nomr" drawn without
// roughness and metalness maps (the desert's coat materials drop them), "emis" only the first emissive map found, drawn flat
// (the UV scorpion's glow, the one thing desert.js reads from that file).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import puppeteer from "puppeteer-core";
import {PNG} from "./png.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../..");
const CHROME = process.env.CHROME || ["/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/local/bin/google-chrome"].find(p => fs.existsSync(p));
const ARGS = ["--no-sandbox", "--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader", "--disable-gpu-watchdog"];
const A = path.resolve(process.env.A), B = path.resolve(process.env.B), OUT = process.env.OUT || "/tmp/glbdiff", S = +(process.env.SIZE || 512);
const MODELS = process.env.MODELS.split(",").map(x => x.split(":"));
fs.mkdirSync(OUT, {recursive: true});
const TYPES = {".js": "text/javascript", ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".html": "text/html"};
const page0 = `<!doctype html><body style="margin:0;background:#000"><script type="importmap">{"imports":{"three":"/v/three.module.min.js"}}</script>
<script type="module">
import * as THREE from "/v/three.module.min.js";import {GLTFLoader} from "/v/GLTFLoader.js";import {KTX2Loader} from "/v/KTX2Loader.js";import {MeshoptDecoder} from "/v/meshopt_decoder.module.js";
const S=${S},r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(S,S);document.body.appendChild(r.domElement);
const k=new KTX2Loader().setTranscoderPath("/v/").detectSupport(r),ld=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(k);
const sc=new THREE.Scene();sc.background=new THREE.Color(.5,.55,.6);sc.add(new THREE.HemisphereLight(0xffffff,0x443322,1.2));const dl=new THREE.DirectionalLight(0xffffff,2.5);dl.position.set(3,5,4);sc.add(dl);
const cam=new THREE.PerspectiveCamera(30,1,.001,1e4);
window.run=async(dir,name,mode)=>{await MeshoptDecoder.ready;const g=await ld.loadAsync("/"+dir+"/"+name+".glb");let root=g.scene;
  if(mode==="nomr")root.traverse(o=>{for(const m of o.material?[].concat(o.material):[]){m.roughnessMap=null;m.metalnessMap=null;m.needsUpdate=true}});
  if(mode==="emis"){let t=null;root.traverse(o=>{if(!t&&o.material&&o.material.emissiveMap)t=o.material.emissiveMap});
    const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:t}));const oc=new THREE.OrthographicCamera(-1,1,1,-1,0,2);q.position.z=-1;
    const s2=new THREE.Scene();s2.add(q);r.render(s2,oc);return[r.domElement.toDataURL("image/png")]}
  sc.add(root);
  root.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
  const mx=new THREE.AnimationMixer(root),poses=[null];for(const c of g.animations)for(const f of [0,.5,1])poses.push([c,f]);
  const shots=[];for(const p of poses){mx.stopAllAction();if(p){const a=mx.clipAction(p[0]);a.play();mx.setTime(0);mx.update(p[1]*p[0].duration*.999)}else mx.setTime(0);
    root.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(root,true),c=bb.getCenter(new THREE.Vector3()),R=bb.getSize(new THREE.Vector3()).length()*.5||1;
    for(const az of [0,1.5708,3.1416,4.7124]){cam.position.set(c.x+Math.sin(az)*R*3.6,c.y+R*.9,c.z+Math.cos(az)*R*3.6);cam.near=R*.05;cam.far=R*20;cam.updateProjectionMatrix();cam.lookAt(c);
      r.render(sc,cam);shots.push(r.domElement.toDataURL("image/png"))}}
  sc.remove(root);return shots}</script>`;
const srv = await new Promise(res => { const s = http.createServer((q, w) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname); let f;
  if (u === "/") { w.writeHead(200, {"content-type": "text/html"}); w.end(page0); return; }
  if (u.startsWith("/v/")) f = path.join(ROOT, "src/vendor", u.slice(3)); else if (u.startsWith("/A/")) f = path.join(A, u.slice(3)); else if (u.startsWith("/B/")) f = path.join(B, u.slice(3));
  if (!f || !fs.existsSync(f)) { w.writeHead(404); w.end(); return; }
  w.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(w); });
  s.listen(0, "127.0.0.1", () => res(`http://127.0.0.1:${s.address().port}/`)); });
const browser = await puppeteer.launch({executablePath: CHROME, headless: "new", protocolTimeout: 900000, args: ARGS});
const res = {};
for (const [m, mode] of MODELS) {
  const shots = {};
  for (const d of ["A", "B"]) { const p = await browser.newPage(); await p.goto(srv); await p.waitForFunction(() => window.run);
    shots[d] = await p.evaluate((d, m, mode) => window.run(d, m, mode), d, m, mode || ""); await p.close(); }
  let diffPx = 0, maxD = 0, total = 0;
  for (let i = 0; i < shots.A.length; i++) {
    const a = PNG.decode(Buffer.from(shots.A[i].split(",")[1], "base64")), b = PNG.decode(Buffer.from(shots.B[i].split(",")[1], "base64"));
    let dp = 0; const vis = Buffer.alloc(a.data.length);
    for (let k = 0; k < a.data.length; k += 4) { const d = Math.max(Math.abs(a.data[k] - b.data[k]), Math.abs(a.data[k + 1] - b.data[k + 1]), Math.abs(a.data[k + 2] - b.data[k + 2]));
      if (d) { dp++; maxD = Math.max(maxD, d); } const v = d ? 255 : a.data[k] >> 2; vis[k] = v; vis[k + 1] = d ? 0 : a.data[k + 1] >> 2; vis[k + 2] = d ? 0 : a.data[k + 2] >> 2; vis[k + 3] = 255; }
    diffPx += dp; total += a.data.length / 4;
    if (i === 0 || dp) { fs.writeFileSync(path.join(OUT, `${m}_${i}_A.png`), PNG.encode(a.width, a.height, a.data)); fs.writeFileSync(path.join(OUT, `${m}_${i}_B.png`), PNG.encode(a.width, a.height, b.data));
      if (dp) fs.writeFileSync(path.join(OUT, `${m}_${i}_diff.png`), PNG.encode(a.width, a.height, vis)); }
  }
  res[m] = {views: shots.A.length, pixels: total, diffPx, diffPct: +(100 * diffPx / total).toFixed(5), maxD};
  console.log(m, JSON.stringify(res[m]));
}
fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify(res, null, 1));
await browser.close(); process.exit(0);
