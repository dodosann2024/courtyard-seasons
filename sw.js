const V="2e3e9f-ae7fca380a",CORE=["assets/app.71294320aa.js", "assets/ui.b470085e4e.js", "assets/thumbs/def.81d03a6673.webp", "assets/thumbs/jp.f47a498518.webp", "assets/thumbs/cn.ee3d2450aa.webp", "assets/thumbs/kr.f3a9e00359.webp", "assets/thumbs/eu.5833743157.webp", "assets/thumbs/sea.9ec97c1685.webp", "assets/thumbs/desert.1382f4c8a1.webp", "assets/thumbs/serengeti.9b80e6ddac.webp"],WARM=["assets/tex/sandstone.jpg", "assets/tex/ser_bark_aca_c.jpg", "assets/tex/ser_bark_bao_c.jpg", "assets/tex/ser_rock_side_c.jpg", "assets/tex/ser_rock_side_n.jpg", "assets/tex/ser_rock_side_r.jpg", "assets/tex/ser_rock_top_c.jpg", "assets/tex/ser_rock_top_n.jpg", "assets/tex/ser_rock_top_r.jpg", "assets/tex/sky_cloudsea_pano.jpg", "assets/trees/LICENSE-TreeGen.txt", "assets/trees/cn_crab.bin", "assets/trees/cn_crab.webp", "assets/trees/cn_crab_bark.webp", "assets/trees/cn_plum.bin", "assets/trees/cn_plum.webp", "assets/trees/cn_plum_bark.webp", "assets/trees/eu_apple.bin", "assets/trees/eu_apple.webp", "assets/trees/eu_apple_bark.webp", "assets/trees/eu_birch.bin", "assets/trees/eu_birch.webp", "assets/trees/eu_birch_bark.webp", "assets/trees/eu_oak.bin", "assets/trees/eu_oak.webp", "assets/trees/eu_oak_bark.webp", "assets/trees/kr_maple.bin", "assets/trees/kr_maple.webp", "assets/trees/kr_maple_bark.webp", "assets/trees/kr_persimmon.bin", "assets/trees/kr_persimmon.webp", "assets/trees/kr_persimmon_bark.webp", "assets/trees/kr_pine.bin", "assets/trees/kr_pine.webp", "assets/trees/kr_pine_bark.webp", "assets/sea.be0922c5b9.js", "assets/serengeti.fdc0ba49d8.js", "assets/posters/cn.l0.beadb2ff70.webp", "assets/posters/cn.p0.e3e8e8671e.webp", "assets/posters/def.l0.ab9fca00cf.webp", "assets/posters/def.p0.a800fa72a6.webp", "assets/posters/desert.l0.37a8ac8a5c.webp", "assets/posters/desert.p0.5f5b65c680.webp", "assets/posters/eu.l0.11f7e3269d.webp", "assets/posters/eu.p0.d047e82a68.webp", "assets/posters/jp.l0.c713212e92.webp", "assets/posters/jp.p0.de17e6b313.webp", "assets/posters/kr.l0.0413d3e05e.webp", "assets/posters/kr.p0.fee9867172.webp", "assets/posters/sea.l0.f41008be19.webp", "assets/posters/sea.p0.26b2b13c3a.webp", "assets/posters/serengeti.l0.31ca3ac9e4.webp", "assets/posters/serengeti.p0.51e6d9c070.webp", "assets/fields/cn.d.be0a3aa452.bin", "assets/fields/cn.m.add9ace7c4.bin", "assets/fields/def.d.8905a3ff67.bin", "assets/fields/def.m.7780c9d77c.bin", "assets/fields/eu.d.f3cbd8f207.bin", "assets/fields/eu.m.49deba309a.bin", "assets/fields/jp.d.47d4c74444.bin", "assets/fields/jp.m.c4a94a830e.bin", "assets/fields/kr.d.d046e6add9.bin", "assets/fields/kr.m.7a24f25585.bin"];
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
