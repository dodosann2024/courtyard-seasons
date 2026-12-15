const V="2e3e9f-9139903469",CORE=["assets/app.020c8994d2.js", "assets/ui.31ff1089bf.js", "assets/thumbs/def.81d03a6673.webp", "assets/thumbs/jp.f47a498518.webp", "assets/thumbs/cn.ee3d2450aa.webp", "assets/thumbs/kr.f3a9e00359.webp", "assets/thumbs/eu.5833743157.webp", "assets/thumbs/sea.9ec97c1685.webp", "assets/thumbs/desert.1382f4c8a1.webp", "assets/thumbs/serengeti.9b80e6ddac.webp"],WARM=["assets/tex/sandstone.jpg", "assets/tex/ser_bark_aca_c.jpg", "assets/tex/ser_bark_bao_c.jpg", "assets/tex/ser_rock_side_c.jpg", "assets/tex/ser_rock_side_n.jpg", "assets/tex/ser_rock_side_r.jpg", "assets/tex/ser_rock_top_c.jpg", "assets/tex/ser_rock_top_n.jpg", "assets/tex/ser_rock_top_r.jpg", "assets/tex/sky_cloudsea_pano.jpg", "assets/trees/LICENSE-TreeGen.txt", "assets/trees/cn_crab.bin", "assets/trees/cn_crab.webp", "assets/trees/cn_crab_bark.webp", "assets/trees/cn_plum.bin", "assets/trees/cn_plum.webp", "assets/trees/cn_plum_bark.webp", "assets/trees/eu_apple.bin", "assets/trees/eu_apple.webp", "assets/trees/eu_apple_bark.webp", "assets/trees/eu_birch.bin", "assets/trees/eu_birch.webp", "assets/trees/eu_birch_bark.webp", "assets/trees/eu_oak.bin", "assets/trees/eu_oak.webp", "assets/trees/eu_oak_bark.webp", "assets/trees/kr_maple.bin", "assets/trees/kr_maple.webp", "assets/trees/kr_maple_bark.webp", "assets/trees/kr_persimmon.bin", "assets/trees/kr_persimmon.webp", "assets/trees/kr_persimmon_bark.webp", "assets/trees/kr_pine.bin", "assets/trees/kr_pine.webp", "assets/trees/kr_pine_bark.webp", "assets/sea.be0922c5b9.js", "assets/serengeti.fdc0ba49d8.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open("cy-"+V).then(c=>c.addAll(CORE)).catch(()=>{}).then(()=>self.skipWaiting()))});
/* once active, the walled yards' trees and textures and the sea's and savanna's scripts are cached too, two at a time, so a
   scene made ready beside the one in view (or a first switch to one) reads them from here */
const warm=c=>{const q=WARM.slice(),one=()=>{const u=q.shift();return u?c.match(u).then(h=>h||fetch(u).then(r=>{if(keep(r))return c.put(u,r)})).catch(()=>{}).then(one):null};return Promise.all([one(),one()])};
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("cy-")&&k!=="cy-"+V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()).then(()=>caches.open("cy-"+V)).then(warm).catch(()=>{}))});
/* only whole, non-empty same-origin 200s are kept: a failed, partial or empty response must never be served again from the cache */
const keep=res=>res.ok&&res.status===200&&res.type==="basic"&&res.headers.get("content-length")!=="0";
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  const scope=new URL(self.registration.scope).pathname;if(!u.pathname.startsWith(scope))return;
  const rest=u.pathname.slice(scope.length);
  /* Safari plays media with Range requests and refuses a whole 200 from the cache for them */
  if(r.headers.has("range"))return;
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
