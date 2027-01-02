const V="{{VERSION}}",CORE={{CORE}},WARM={{WARM}},MODELS={{MODELS}};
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
