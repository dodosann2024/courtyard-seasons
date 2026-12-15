/* ---------------- per-frame driver, show/hide ---------------- */
const _cl=new V3();
function step(dt){
  dt*=st.ts;st.t+=dt;
  const wT=Number.isFinite(+Ct.wind)?+Ct.wind:.35;WNS.v=dt>0?WNS.v+(wT-WNS.v)*(1-Math.exp(-dt*1.1)):wT;st.wn=WNS.v;
  applyLighting(dt);
  skyDome.position.copy(De.position);skyU.uT.value=st.t;skyU.uYaw0.value=168*D2R+st.t*.0012*(.5+st.wn);
  sunScreen();
  _cl.copy(De.position);W.worldToLocal(_cl);dbsNow();
  for(const f of UPD)f(dt,st.t)}
/* the sun's shadows are redrawn every other drawn frame (the app's pacer skips some): what casts them moves slowly, and
   the shadow pass is a third of the frame. The dome is never culled, so this runs once per frame. */
let _shF=0;
skyDome.onBeforeRender=(ren,scn,cam)=>{if(cam===De&&!(_shF++&1))ren.shadowMap.needsUpdate=true};
/* three keeps to the view camera's layers, not the light's, when it fills the shadow map. The view's draw list is already
   made by then, so the shadow-only stand-ins on L6 are let in for that pass alone. */
/* three fills the shadow map before it sets up the frame's lights, so the first frame after another scene would draw the
   casters with that scene's lights (the yard's lanterns) and link depth programs for them: that frame, under the page
   turn's full haze, keeps the map for the next one (a slow GPU, shown without the haze, draws it) */
let _shFresh=false;
if(Cn){const sr=Cn.shadowMap.render;Cn.shadowMap.render=function(l,s,c){
  if(_shFresh&&c===De&&!window.__serBusy){_shFresh=false;if(REV.k<.05)return}
  if(c!==De||c.layers.mask!==LMASK)return sr.call(this,l,s,c);c.layers.mask=LMASK|SHMASK;try{sr.call(this,l,s,c)}finally{c.layers.mask=LMASK}}}
/* the scene is not cut in: it comes out of a haze (applyLighting) over two seconds while the view eases in from a little
   further out, from when nothing covers it (the loading screen starting to fade, the page turn done). A press or the wheel
   on the scene leaves the view where it is. Not on a GPU the app paces as slow (__cySlow): after a frame of over a second
   it draws nothing for three times as long, and the frame left on the screen would be the haze; there it is clear at once */
const _rv=new V3(),slowGPU=()=>!window.__cyNoHold&&!!(window.__cySlow&&window.__cySlow());
function reveal(){const n=performance.now(),sl=slowGPU();
  if(!REV.t0){if(sl){REV.k=1;return}const ld=document.getElementById("ld");if(window.__cyTurn||window.__cyFade||ld&&!ld.classList.contains("gone"))return;REV.t0=n;
    if(REV.cam&&Ce)REV.d=De.position.distanceTo(Ce.target)*.08}
  /* from .3 (the island already in its colours under a light haze, never a white shape), a drawn frame taking it on by an
     eighth at most so a stalled frame does not jump it, and through within five seconds */
  const k=.3+.7*ss(0,1,(n-REV.t0)/2000);REV.k=sl||k>=1||n-REV.t0>5e3?1:Math.min(k,Math.max(REV.k,.3)+.125);
  if(REV.cam&&Ce){const o=REV.d*(1-REV.k);_rv.copy(De.position).sub(Ce.target).normalize().multiplyScalar(o-REV.o);De.position.add(_rv);REV.o=o}}
if(Cn)for(const k of["pointerdown","wheel"])Cn.domElement.addEventListener(k,()=>{REV.cam=false},{passive:true});
function update(dt){
  if(!root.visible)return;
  /* another scene's hide may land after this one is shown (its loader resolves a microtask later) and reset the camera */
  if(De.layers.mask!==LMASK)De.layers.mask=LMASK;
  if(Cn)Cn.shadowMap.autoUpdate=false;
  /* held (the debug freeze): nothing else hands the grass back its full count between frames, and grassCull reads the
     count it is given as the chunk's source */
  if(st.lock){applyLighting(0);sunScreen();_cl.copy(De.position);W.worldToLocal(_cl);for(const im of GRASS.chunks)if(im.userData.cul)im.count=im.userData.cn;grassCull();return}
  step(Math.min(dt,.05));if(REV.k<1)reveal();aqStep()}
let _bloomSave=null,_wxSave=null;
const HIDE=[];
/* a desktop whose GPU cannot keep up at the full pixel ratio: the app's pacer draws no frame while the last is still on the
   GPU, so a frame over a refresh there halves the rate and the scene steps unevenly. Two windows of 1.5 s running (once the
   scene is in) drawn at under 45 a second with over 30% of the steps undrawn (a 120 Hz screen leaves every other one undrawn
   at 60) take the ratio down a step (2, 1.5, 1.25 at most); the LODs already measure in
   device pixels (devK). Given back while another scene is shown, unless that scene has set its own. Not on a phone (its own tier) nor on software GL */
const AQ={lv:0,r0:0,n:0,sk:0,bad:0,f:-1,t0:0,w:0},AQ_R=[2,1.5,1.25];
function aqSet(r){AQ.cur=r;if(!Cn||Cn.getPixelRatio()===r)return;Cn.setPixelRatio(r);if(Ta&&Ta.setPixelRatio)Ta.setPixelRatio(r)}
function aqStep(){if(MOB||!Cn||window.__serAQ===false||window.__cySlow&&window.__cySlow())return;const f=Cn.info.render.frame,n=performance.now(),
    hold=AQ.f<0||REV.k<1||window.__cyTurn||window.__cyFade||window.__serBusy||document.hidden;
  if(hold)AQ.t0=n;if(hold||n-AQ.t0<3e3){AQ.f=f;AQ.n=AQ.sk=0;AQ.w=n;return}
  AQ.n++;if(f===AQ.f)AQ.sk++;AQ.f=f;if(n-AQ.w<1500)return;
  AQ.bad=AQ.sk>AQ.n*.3&&(AQ.n-AQ.sk)*1e3/(n-AQ.w)<45?AQ.bad+1:0;AQ.n=AQ.sk=0;AQ.w=n;
  if(AQ.bad>=2&&AQ.lv<AQ_R.length-1){if(!AQ.lv)AQ.r0=Cn.getPixelRatio();const r=Math.min(window.devicePixelRatio||1,AQ_R[++AQ.lv]);AQ.bad=0;AQ.t0=n;if(r<Cn.getPixelRatio())aqSet(r)}}
HIDE.push(on=>{if(!AQ.lv)return;AQ.f=-1;AQ.t0=0;if(on)aqSet(Math.min(Cn.getPixelRatio(),window.devicePixelRatio||1,AQ_R[AQ.lv]));else if(AQ.r0&&Cn.getPixelRatio()===AQ.cur)aqSet(AQ.r0)});
window.__serAQs=()=>({lv:AQ.lv,dpr:Cn&&Cn.getPixelRatio()});
/* the composer draws the scene into its own targets, so the canvas's antialias never reaches it: without samples there every
   distant silhouette, leaf card and grass blade is stair-stepped and crawls. The savanna multisamples them while shown. */
/* each sample count's pair of targets is kept, so coming back swaps the savanna's in instead of allocating them again */
const _cmpRT={};
function composerSamples(n){if(!Ta||!MSAA)return;const a=Ta.renderTarget1,b=Ta.renderTarget2;if(!a||!b||a.samples===n)return;
  _cmpRT[a.samples]=[a,b];let k=_cmpRT[n];if(!k){k=[a.clone(),b.clone()];k[0].samples=k[1].samples=n}
  for(const r of k)if(r.width!==a.width||r.height!==a.height)r.setSize(a.width,a.height);
  const rd=Ta.readBuffer===b;Ta.renderTarget1=k[0];Ta.renderTarget2=k[1];Ta.writeBuffer=rd?k[0]:k[1];Ta.readBuffer=rd?k[1]:k[0]}
/* the savanna's GPU buffers stay while another scene is shown, as the desert's and the sea's do: coming back uploads nothing
   (it was a frame of a second or more with every buffer and model texture sent again). A phone gives them back once the
   savanna has been away a minute: geometry, the mirror's target, the models' textures and bone textures, three keeping the
   arrays to upload again from; the way back then has them sent a slice at a time by the warm-up (99-end) while the page
   turn holds the old scene up, before the savanna's first frame. Programs and the CPU-side scene always stay */
function release(){const seen=new Set(),drop=g=>{if(g&&!seen.has(g)){seen.add(g);g.dispose()}};
  root.traverse(o=>drop(o.geometry));for(const g of XGEO)drop(g);for(const k in GEO)drop(GEO[k]);for(const G of[GEOL,GEOF,GEOP])for(const k in G)drop(G[k]);
  if(POND_RT){POND_RT.dispose();poU.uHasR.value=0}mdRelease()}
let _relT=0,_rel=false;
const REL_MS=()=>window.__serRelMs!=null?+window.__serRelMs:MOB?60000:-1;
window.__serRewarm=on=>{if(!_rel||!window.__serWarm)return null;_rel=false;return window.__serWarm(on)};
function show(on){
  if(on&&!root.visible)Object.assign(REV,{k:slowGPU()?1:0,t0:0,o:0,d:0,cam:!X.dbg});
  if(on&&!root.visible)_shFresh=true;root.visible=on;if(on)De.layers.mask=LMASK;else if(De.layers.mask===LMASK)De.layers.mask=1;window.__serA=on;grade.enabled=on;composerSamples(on?MSAA:0);
  if(bloom){if(on){if(!_bloomSave)_bloomSave={t:bloom.threshold,s:bloom.strength,r:bloom.radius};bloom.threshold=.9;bloom.strength=.2;bloom.radius=.45}
    else if(_bloomSave){bloom.threshold=_bloomSave.t;bloom.strength=_bloomSave.s;bloom.radius=_bloomSave.r;_bloomSave=null}}
  if(on){if(Ct.mode==="manual"&&!Ct.night)Ct.mode="sunset";if(Ct.mode==="night"){Ct.mode="full";Ct.night=true}
    /* the savanna has no snow, hail or sand storms: they come back as a shower or cloud */
    if(/^(snow|hail|dust)$/.test(Ct.weather)){_wxSave=Ct.weather;Ct.weather=Ct.weather==="hail"?"mrain":"cloud"}
    applyLighting(0);clearTimeout(_relT)}
  else{if(Cn)Cn.shadowMap.autoUpdate=true;const as=appSkyMesh();if(as){as.layers.disable(L4);as.layers.disable(LR);as.position.set(0,0,0)}
    if(pi&&_shR!=null){pi.shadow.radius=_shR;_shR=null}
    if(pi&&_shT){const c=pi.shadow.camera;[c.left,c.right,c.top,c.bottom,c.near,c.far]=_shT.b;c.updateProjectionMatrix();if(_shT.t&&pi.target){pi.target.position.copy(_shT.t);pi.target.updateMatrixWorld()}_shT=null}
    if(pi&&_shMask!=null){if(pi.shadow.camera.layers.mask===SHMASK)pi.shadow.camera.layers.mask=_shMask;_shMask=null}
    if(pi){pi.layers.disable(L4);pi.layers.disable(LR)}if(dc){dc.layers.disable(L4);dc.layers.disable(LR)}
    if(_wxSave&&/^(cloud|mrain)$/.test(Ct.weather))Ct.weather=_wxSave;_wxSave=null;
    clearTimeout(_relT);const ms=REL_MS();if(window.__serReady&&ms>=0)_relT=setTimeout(()=>{if(!root.visible){release();_rel=true}},ms)}
  if(X.Ui)try{X.Ui()}catch(e){}
  HIDE.forEach(f=>f(on))}
onSer(root);
window.__serShow=show;window.__serU=update;
