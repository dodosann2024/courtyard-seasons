const V="2e3e9f-fbd509a3d9",CORE=["assets/app.a8cbd8c08b.js", "assets/ui.613214b9f7.js", "assets/thumbs/def.81d03a6673.webp", "assets/thumbs/jp.f47a498518.webp", "assets/thumbs/cn.ee3d2450aa.webp", "assets/thumbs/kr.f3a9e00359.webp", "assets/thumbs/eu.5833743157.webp", "assets/thumbs/sea.9ec97c1685.webp", "assets/thumbs/desert.1382f4c8a1.webp", "assets/thumbs/serengeti.9b80e6ddac.webp"],WARM=["assets/tex/sandstone.jpg", "assets/tex/ser_bark_aca_c.jpg", "assets/tex/ser_bark_bao_c.jpg", "assets/tex/ser_rock_side_c.jpg", "assets/tex/ser_rock_side_n.jpg", "assets/tex/ser_rock_side_r.jpg", "assets/tex/ser_rock_top_c.jpg", "assets/tex/ser_rock_top_n.jpg", "assets/tex/ser_rock_top_r.jpg", "assets/tex/sky_cloudsea_pano.jpg", "assets/trees/LICENSE-TreeGen.txt", "assets/trees/cn_crab.bin", "assets/trees/cn_crab.webp", "assets/trees/cn_crab_bark.webp", "assets/trees/cn_plum.bin", "assets/trees/cn_plum.webp", "assets/trees/cn_plum_bark.webp", "assets/trees/eu_apple.bin", "assets/trees/eu_apple.webp", "assets/trees/eu_apple_bark.webp", "assets/trees/eu_birch.bin", "assets/trees/eu_birch.webp", "assets/trees/eu_birch_bark.webp", "assets/trees/eu_oak.bin", "assets/trees/eu_oak.webp", "assets/trees/eu_oak_bark.webp", "assets/trees/kr_maple.bin", "assets/trees/kr_maple.webp", "assets/trees/kr_maple_bark.webp", "assets/trees/kr_persimmon.bin", "assets/trees/kr_persimmon.webp", "assets/trees/kr_persimmon_bark.webp", "assets/trees/kr_pine.bin", "assets/trees/kr_pine.webp", "assets/trees/kr_pine_bark.webp", "assets/sea.be0922c5b9.js", "assets/serengeti.fdc0ba49d8.js", "assets/posters/cn.l0.beadb2ff70.webp", "assets/posters/cn.p0.e3e8e8671e.webp", "assets/posters/def.l0.ab9fca00cf.webp", "assets/posters/def.p0.a800fa72a6.webp", "assets/posters/desert.l0.37a8ac8a5c.webp", "assets/posters/desert.p0.5f5b65c680.webp", "assets/posters/eu.l0.11f7e3269d.webp", "assets/posters/eu.p0.d047e82a68.webp", "assets/posters/jp.l0.c713212e92.webp", "assets/posters/jp.p0.de17e6b313.webp", "assets/posters/kr.l0.0413d3e05e.webp", "assets/posters/kr.p0.fee9867172.webp", "assets/posters/sea.l0.f41008be19.webp", "assets/posters/sea.p0.26b2b13c3a.webp", "assets/posters/serengeti.l0.31ca3ac9e4.webp", "assets/posters/serengeti.p0.51e6d9c070.webp", "assets/fields/cn.d.be0a3aa452.bin", "assets/fields/cn.m.add9ace7c4.bin", "assets/fields/def.d.8905a3ff67.bin", "assets/fields/def.m.7780c9d77c.bin", "assets/fields/eu.d.f3cbd8f207.bin", "assets/fields/eu.m.49deba309a.bin", "assets/fields/jp.d.47d4c74444.bin", "assets/fields/jp.m.c4a94a830e.bin", "assets/fields/kr.d.d046e6add9.bin", "assets/fields/kr.m.7a24f25585.bin"],MODELS={"ser_buffalo_bull": "f168097f1966b2d6", "ser_buffalo_bull_mobile": "52b1618e9b353ada", "ser_buffalo_cow": "dfebb340b1c234f1", "ser_buffalo_cow_mobile": "4f3565c5929e065a", "ser_elephant": "81530aaaf35a801e", "ser_elephant_mobile": "69bdbbb3722454f3", "ser_giraffe": "a454ae08747b6d36", "ser_giraffe_mobile": "e861f4ec28f5fb1d", "ser_lion_female": "19200242ba9cb090", "ser_lion_female_mobile": "69603257321d1183", "ser_lion_male": "ccbc8f457af5c725", "ser_lion_male_mobile": "793da1a420bd3abb", "ser_zebra": "e46edac07bfdc0d7", "ser_zebra_mobile": "2139ecd8256242c6", "bactrian_v1": "c97a27d96a6080cd", "bald_eagle_v1": "874d824a8a8b374e", "barrel_cactus_v3": "6ecf62a435ce5e56", "camel_v4b": "e4dbc7c74d9b810e", "cholla_v2": "99b230cf8fc40c0d", "crab_v6c": "e394db0e68381821", "gerbil_v5b": "4a85d2ceea359003", "ostrich_v2ag": "cc343a91fdec2306", "pupfish_female_v3b": "85eb52ce1928a9c8", "pupfish_male_v3b": "8fbfd9427140701e", "rattlesnake_v1i": "025005a88e45e486", "rattlesnake_v1i_mobile": "e450d62014aab143", "saguaro_v3": "f8ab9e1e5d1bae76", "scorpion_uv_v2c": "39a76aa8150f22bb", "scorpion_v2c": "a3ba5a133c497fea", "sinai_agama_v1c": "afdd8425e461d96a", "sinai_agama_v1c_blue": "fadc1c8f811262f8", "tent": "ef8ca1cd414f8169", "tortoise_v2h": "c8b9c3b0fac4f543", "trout_v3": "d957541e22ac5a80"};
self.addEventListener("install",e=>{e.waitUntil(caches.open("cy-"+V).then(c=>c.addAll(CORE)).catch(()=>{}).then(()=>self.skipWaiting()))});
/* once active, the walled yards' trees and textures and the sea's and savanna's scripts are cached too, two at a time, so a
   scene made ready beside the one in view (or a first switch to one) reads them from here */
const warm=c=>{const q=WARM.slice(),one=()=>{const u=q.shift();return u?c.match(u).then(h=>h||fetch(u).then(r=>{if(keep(r))return c.put(u,r)})).catch(()=>{}).then(one):null};return Promise.all([one(),one()])};
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("cy-")&&k!=="cy-"+V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(mClean).then(()=>caches.open("cy-"+V)).then(warm).catch(()=>{}))});
/* only whole, non-empty same-origin 200s are kept: a failed, partial or empty response must never be served again from the cache */
const keep=res=>res.ok&&res.status===200&&res.type==="basic"&&res.headers.get("content-length")!=="0";
/* ---------- the desert's and the savanna's models ----------
   Kept apart from the release's own cache, each under its content's hash (MODELS, from build.py), so a release that leaves a
   model alone leaves it on the disk. The name must not start with "cy-": every version's activate deletes the caches that do.
   Only bytes that match the hash are stored: a CDN can go on serving the old file for a while after a release */
const MC="cym-1",PD=new Map(),BAD=new Set();
const mUrl=n=>self.registration.scope+"assets/models/"+n+".glb",mKey=n=>mUrl(n)+"?h="+MODELS[n];
const mHit=n=>caches.open(MC).then(c=>c.match(mKey(n)));
const mPut=async(n,res,sig)=>{const b=await res.arrayBuffer(),h=[...new Uint8Array(await crypto.subtle.digest("SHA-256",b),0,8)].map(x=>x.toString(16).padStart(2,"0")).join("");
  if(h!==MODELS[n]){BAD.add(n);return}if(sig&&sig.aborted)return;
  await(await caches.open(MC)).put(mKey(n),new Response(b,{headers:{"content-type":"model/gltf-binary"}}))};
const mClean=()=>caches.open(MC).then(c=>c.keys().then(ks=>{const live=new Set(Object.keys(MODELS).map(mKey));return Promise.all(ks.filter(k=>!live.has(k.url)).map(k=>c.delete(k)))})).catch(()=>{});
/* a model the page asks for: from the disk, else the network's response as it comes in, with a copy checked and stored beside
   it. PD holds the models on their way into the cache (ac: fetched ahead, below); one the page asks for while it is being
   fetched ahead is the page's from then on */
function mServe(e,r,n){let st=null;
  const p=mHit(n).catch(()=>null).then(hit=>{if(hit)return hit;
    const q=PD.get(n);let own=null;if(!q||q.ac){if(q)q.ac.abort();PD.set(n,own={p:new Promise(f=>st=f)})}
    const end=()=>{if(own){if(PD.get(n)===own)PD.delete(n);st()}};
    return fetch(r).then(res=>{if(own&&keep(res))mPut(n,res.clone()).catch(()=>{}).then(end);else end();return res},x=>{end();throw x})});
  e.respondWith(p);e.waitUntil(p.then(()=>PD.get(n)&&PD.get(n).p).catch(()=>{}))}
/* models fetched ahead while the page is idle (ui.js diskPre): one at a time, in MODELS' order, from what is not on the disk yet.
   on:0 lets the file in flight finish and starts no other, abort drops that one too. BAD (a wrong or failed file) is only
   skipped while this worker lives. Nothing else is remembered, so a worker the browser stopped goes on at the next message */
let mOn=0,mAc=null,mRun=null;
const LOW=(()=>{try{new Request("./",{priority:"low"});return{priority:"low"}}catch{return{}}})();
function mAhead(n){const ac=mAc=new AbortController(),own={ac};PD.set(n,own);
  /* 1: stored or BAD, 2: aborted, 0: no network or no room, so the run stops */
  const p=fetch(mUrl(n),{...LOW,signal:ac.signal}).then(res=>keep(res)?mPut(n,res,ac.signal):void BAD.add(n)).then(()=>1,()=>0).then(v=>ac.signal.aborted?2:v);
  own.p=p.then(()=>{if(PD.get(n)===own)PD.delete(n);if(mAc===ac)mAc=null});return own.p.then(()=>p)}
async function mFill(mob){
  /* ui.js netPre's rule: a phone takes a model's _mobile twin where there is one, a desktop never does */
  const ks=Object.keys(MODELS).filter(k=>/_mobile$/.test(k)?mob:!(mob&&MODELS[k+"_mobile"]));
  for(const n of ks)for(;;){if(await mHit(n)||BAD.has(n)||PD.has(n))break;
    if(!mOn)return false;const v=await mAhead(n);if(!v)return false;if(v===1)break}
  await Promise.all([...PD.values()].map(q=>q.p));
  for(const n of ks)if(!await mHit(n))return false;
  return true}
self.addEventListener("message",e=>{const d=e.data;if(!d||d.t!=="mpre")return;
  mOn=d.on?1:0;if(d.abort&&mAc)mAc.abort();if(!mOn)return;
  if(!mRun)mRun=mFill(!!d.mob).catch(()=>false).finally(()=>{mRun=null});
  e.waitUntil(mRun.then(ok=>{if(ok&&e.source)e.source.postMessage({t:"mpre",done:1})}))});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  const scope=new URL(self.registration.scope).pathname;if(!u.pathname.startsWith(scope))return;
  const rest=u.pathname.slice(scope.length);
  /* Safari plays media with Range requests and refuses a whole 200 from the cache for them */
  if(r.headers.has("range"))return;
  const md=/^assets\/models\/([\w-]+)\.glb$/.exec(rest);
  if(md&&typeof MODELS[md[1]]==="string"){mServe(e,r,md[1]);return}
  if(rest.startsWith("assets/")){
    e.respondWith(caches.open("cy-"+V).then(c=>c.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(keep(res))c.put(r,res.clone());return res}))));
    return;
  }
  if(r.mode==="navigate"){
    /* the page names the hashed bundles, so it is revalidated past the HTTP cache (GitHub Pages lets it sit there 10 minutes);
       a redirected answer (/desert -> /desert/) goes back through the plain navigation, which Safari accepts */
    const net=fetch(u.href,{cache:"no-cache",credentials:"same-origin"}).then(res=>res.redirected?fetch(r):res).catch(()=>fetch(r));
    e.respondWith(net.then(res=>{if(keep(res)&&!res.redirected){const cl=res.clone();caches.open("cy-"+V).then(c=>c.put(u.pathname,cl))}return res}).catch(()=>caches.open("cy-"+V).then(c=>c.match(u.pathname)).then(h=>h||caches.match(scope))));
  }
});
