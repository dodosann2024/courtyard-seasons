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
if(Cn){const sr=Cn.shadowMap.render;Cn.shadowMap.render=function(l,s,c){
  if(c!==De||c.layers.mask!==LMASK)return sr.call(this,l,s,c);c.layers.mask=LMASK|SHMASK;try{sr.call(this,l,s,c)}finally{c.layers.mask=LMASK}}}
function update(dt){
  if(!root.visible)return;
  /* another scene's hide may land after this one is shown (its loader resolves a microtask later) and reset the camera */
  if(De.layers.mask!==LMASK)De.layers.mask=LMASK;
  if(Cn)Cn.shadowMap.autoUpdate=false;
  if(st.lock){applyLighting(0);sunScreen();return}
  step(Math.min(dt,.05))}
let _bloomSave=null,_wxSave=null;
const HIDE=[];
/* the composer draws the scene into its own targets, so the canvas's antialias never reaches it: without samples there every
   distant silhouette, leaf card and grass blade is stair-stepped and crawls. The savanna multisamples them while shown. */
function composerSamples(n){if(!Ta||!MSAA)return;for(const rt of[Ta.renderTarget1,Ta.renderTarget2])if(rt&&rt.samples!==n){rt.samples=n;rt.dispose()}}
/* leaving the savanna gives its GPU buffers back: geometry and the mirror's target are freed, and three uploads them again
   from the arrays it keeps the next time they are drawn. Programs and the CPU-side scene stay, so coming back is quick. */
function release(){const seen=new Set(),drop=g=>{if(g&&!seen.has(g)){seen.add(g);g.dispose()}};
  root.traverse(o=>drop(o.geometry));for(const g of XGEO)drop(g);for(const k in GEO)drop(GEO[k]);for(const G of[GEOL,GEOF,GEOP])for(const k in G)drop(G[k]);
  if(POND_RT){POND_RT.dispose();poU.uHasR.value=0}}
function show(on){
  root.visible=on;if(on)De.layers.mask=LMASK;else if(De.layers.mask===LMASK)De.layers.mask=1;window.__serA=on;grade.enabled=on;composerSamples(on?MSAA:0);
  if(bloom){if(on){if(!_bloomSave)_bloomSave={t:bloom.threshold,s:bloom.strength,r:bloom.radius};bloom.threshold=.9;bloom.strength=.2;bloom.radius=.45}
    else if(_bloomSave){bloom.threshold=_bloomSave.t;bloom.strength=_bloomSave.s;bloom.radius=_bloomSave.r;_bloomSave=null}}
  if(on){if(Ct.mode==="manual"&&!Ct.night)Ct.mode="sunset";if(Ct.mode==="night"){Ct.mode="full";Ct.night=true}
    /* the savanna has no snow, hail or sand storms: they come back as a shower or cloud */
    if(/^(snow|hail|dust)$/.test(Ct.weather)){_wxSave=Ct.weather;Ct.weather=Ct.weather==="hail"?"mrain":"cloud"}
    applyLighting(0)}
  else{if(Cn)Cn.shadowMap.autoUpdate=true;const as=appSkyMesh();if(as){as.layers.disable(L4);as.layers.disable(LR);as.position.set(0,0,0)}
    if(pi&&_shR!=null){pi.shadow.radius=_shR;_shR=null}
    if(pi&&_shT){const c=pi.shadow.camera;[c.left,c.right,c.top,c.bottom,c.near,c.far]=_shT.b;c.updateProjectionMatrix();if(_shT.t&&pi.target){pi.target.position.copy(_shT.t);pi.target.updateMatrixWorld()}_shT=null}
    if(pi&&_shMask!=null){if(pi.shadow.camera.layers.mask===SHMASK)pi.shadow.camera.layers.mask=_shMask;_shMask=null}
    if(pi){pi.layers.disable(L4);pi.layers.disable(LR)}if(dc){dc.layers.disable(L4);dc.layers.disable(LR)}
    if(_wxSave&&/^(cloud|mrain)$/.test(Ct.weather))Ct.weather=_wxSave;_wxSave=null;
    if(window.__serReady)release()}
  if(X.Ui)try{X.Ui()}catch(e){}
  HIDE.forEach(f=>f(on))}
onSer(root);
window.__serShow=show;window.__serU=update;
