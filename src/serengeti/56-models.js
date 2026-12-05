/* ---------------- animals V: photoreal rigged models ----------------
   Species listed in MODELS are drawn from a rigged, animated GLB instead of their signed-distance body. The procedural body is
   built first and stays the fallback: the GLB is fetched once the savanna is built (it is never downloaded otherwise), and
   only when it has arrived does each animal of that species swap to its own skinned copy. The behaviour, paths and the
   procedural pose keep running underneath, so where it walks, what it is doing and where its head is are unchanged; the
   model's own clips (idle, walk, run, graze) are chosen from that state and crossfaded. Every level of detail in the file is
   bound to the one skeleton, so one mixer per animal moves all of them: LOD0 near, LOD1 mid, LOD2 for the overview, and a
   coarse PROXY drawn only into the shadow map and the pond's mirror (layer 6), like the procedural stand-ins.
   Files are packed by tools/glbpack/serengeti.mjs + ktx.mjs (meshopt geometry, KTX2 textures); see docs/serengeti-licenses.md. */
const MODELS={
  elephant:{file:"ser_elephant",clips:{idle:"01_Idle",walk:"02_Walk",run:"03_Run",graze:"04_Eating",display:"05_Attack"},
    /* the clip's ground speed at the file's size (AnimalAnimator: 1.25 m/s walk, about 4 m/s run, for a 3.2 m bull) */
    walkV:1.25,runV:4,len:2.4,legs:/^DEF-(femur|humerus)\.[LR]$/}};
const MD={st:{},ready:{}};
let _mdMod=null,_mdLd=null;
/* the loader bundles its own three r169 (the desert's): its revision tag is hidden while it loads, and its materials get the
   no-op onBuild the app's renderer still calls */
function mdMod(){if(_mdMod)return _mdMod;const r=ROOT(),url=r?r+"assets/vendor/des-gltf.js":new URL("../assets/vendor/des-gltf.js",location.href).href;
  const tag=window.__THREE__;try{delete window.__THREE__}catch(_){}
  const back=()=>{if(tag!==undefined)window.__THREE__=tag};
  const mo=r?r+"assets/vendor/meshopt_decoder.module.js":new URL("../assets/vendor/meshopt_decoder.module.js",location.href).href;
  return _mdMod=Promise.all([import(url),import(mo)]).then(([m,d])=>{back();try{m.THREE.Material.prototype.onBuild=function(){}}catch(_){}
    return d.MeshoptDecoder.ready.then(()=>{try{if(typeof Worker!=="undefined")d.MeshoptDecoder.useWorkers(MOB?1:2)}catch(_){}return{m,md:d.MeshoptDecoder}})})
    .catch(e=>{back();_mdMod=null;return Promise.reject(e)})}
function mdKtx(){let s;try{s=new Set(Cn.getContext().getSupportedExtensions()||[])}catch(_){s=new Set()}const h=e=>s.has(e);
  return{astcSupported:h("WEBGL_compressed_texture_astc"),etc1Supported:h("WEBGL_compressed_texture_etc1"),etc2Supported:h("WEBGL_compressed_texture_etc"),
    dxtSupported:h("WEBGL_compressed_texture_s3tc"),bptcSupported:h("EXT_texture_compression_bptc"),pvrtcSupported:h("WEBGL_compressed_texture_pvrtc")||h("WEBKIT_WEBGL_compressed_texture_pvrtc")}}
function mdLoad(sp){const C=MODELS[sp],file=C.file+(MOB?"_mobile":""),st=MD.st[sp]={file,bytes:0,ms:0,t0:performance.now()};
  return mdMod().then(({m,md})=>new Promise((res,rej)=>{
    if(!_mdLd){const k=new m.KTX2Loader().setTranscoderPath(ROOT()+"assets/vendor/").setWorkerLimit(MOB?1:2);k.workerConfig=mdKtx();
      _mdLd={ld:new m.GLTFLoader().setMeshoptDecoder(md).setKTX2Loader(k),k}}
    _mdLd.ld.load(ROOT()+"assets/models/"+file+".glb",g=>{st.ms=Math.round(performance.now()-st.t0);res({m,g})},e=>{if(e&&e.loaded)st.bytes=e.loaded},rej)}))}
/* the desert keeps its own KTX2 loader (and its transcoder workers) alive; this one only lives until the models are parsed,
   so three's advice against two active loaders is moot here and is the one message kept out of the console meanwhile */
let _mdW=null;
function mdQuiet(on){if(on&&!_mdW){const w=_mdW=console.warn;console.warn=function(s){if(typeof s==="string"&&s.startsWith("THREE.KTX2Loader: Multiple active"))return;return w.apply(console,arguments)}}
  else if(!on&&_mdW){console.warn=_mdW;_mdW=null;if(_mdLd){try{_mdLd.k.dispose()}catch(_){}_mdLd=null}}}
/* skin is not a hard surface: the same soft shadow edge, silhouette sheen and warm terminator band the procedural coats get */
function mdMat(mt){if(mt.userData.ser)return;mt.userData.ser=1;if(mt.roughness!=null)mt.roughness=Math.max(mt.roughness,.6);
  mt.onBeforeCompile=sh=>{sh.fragmentShader=softShadow(sh.fragmentShader).replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n"+
    "{float nv=abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=diffuseColor.rgb*(pow(1.-nv,3.)*.06+"+(MOB?".05":"0.")+");"+
    "\n#if NUM_DIR_LIGHTS>0\n{vec3 Ld=directionalLights[0].direction,Lc=directionalLights[0].color;float nl=dot(normal,Ld);"+
    "totalEmissiveRadiance+=diffuseColor.rgb*Lc*vec3(.9,.42,.28)*.06*smoothstep(-.35,0.,nl)*smoothstep(.3,0.,nl);}\n#endif\n}")};
  mt.customProgramCacheKey=()=>"serGlb"+(MOB?"m":"")+(mt.map?"t":"")}
/* bind-pose size of the model against the procedural body it replaces: same standing height, its legs centred where the
   procedural hips and shoulders are, so the nav radius, the drinking spots and the herd spacing still fit */
function mdFit(sp,scene){const C=MODELS[sp],g=GEO[sp];g.computeBoundingBox();scene.updateMatrixWorld(true);
  let lod0=null,ymax=-1e9,ymin=1e9;scene.traverse(o=>{if(o.isSkinnedMesh&&o.name==="LOD0")lod0=o});
  const p=new V3(),pa=lod0.geometry.attributes.position,bm=lod0.bindMatrix;for(let i=0;i<pa.count;i+=7){p.fromBufferAttribute(pa,i).applyMatrix4(bm);ymax=Math.max(ymax,p.y);ymin=Math.min(ymin,p.y)}
  const k=(g.boundingBox.max.y-g.boundingBox.min.y)/(ymax-ymin);let cz=0,cx=0,n=0;
  for(const b of lod0.skeleton.bones)if(C.legs.test(b.name)){const w=new V3().setFromMatrixPosition(b.matrixWorld);cz+=w.z;cx+=w.x;n++}
  return{k,ox:n?-cx/n:0,oz:n?-cz/n:0,oy:-ymin}}
function mdAttach(sp,m,g){const T3=m.THREE,src=g.scene||g.scenes[0],fit=mdFit(sp,src),clips=g.animations||[],C=MODELS[sp];
  const mats=new Set();src.traverse(o=>{if(o.isMesh){[].concat(o.material).forEach(x=>mats.add(x))}});mats.forEach(mdMat);
  MD.ready[sp]={fit,src,clips,mats,tex:[...mats].flatMap(x=>[x.map,x.normalMap,x.roughnessMap,x.metalnessMap].filter(Boolean))};
  /* the mirror cull sizes each animal from its proxy's bounds in body metres: the model is fitted to the procedural size */
  src.traverse(o=>{if(o.isMesh&&o.name==="PROXY"){const q=GEOP[sp];q.computeBoundingSphere();o.geometry.boundingSphere=q.boundingSphere.clone()}});
  for(const a of AG){if(a.geo!==sp)continue;
    const G=new T3.Group(),inner=m.cloneSkinned(src);inner.scale.setScalar(fit.k);inner.position.set(fit.ox*fit.k,fit.oy*fit.k,fit.oz*fit.k);G.add(inner);
    const L={e:[]};inner.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;
      if(o.name==="PROXY"){o.userData.L6=1;o.castShadow=o.receiveShadow=true;L.p=o;return}
      o.userData.L5=1;o.receiveShadow=true;o.castShadow=false;if(/^Eye/.test(o.name))L.e.push(o);else L[o.name]=o});
    const mx=new T3.AnimationMixer(inner),acts={};for(const c of clips)acts[c.name]=mx.clipAction(c);
    a.m.visible=a.mp.visible=false;W.remove(a.m);W.remove(a.mp);
    a.md={G,L,lv:-1,r:{mx,acts,cur:null,fd:null},C,fit,ph:rnd()*10};a.m=G;a.mp=L.p;W.add(G);onSer(G);
    mdLv(a,2);mdPlay(a.md.r,C.clips.idle,0);a.md.r.acts[C.clips.idle].time=a.md.ph%(clips[0]?clips[0].duration:1)}
  animalLod(true);mdUpdate(0)}
/* which level is drawn; the eyes only with the full body */
function mdLv(a,lv){const D=a.md;if(D.lv===lv)return;D.lv=lv;const L=D.L;["LOD0","LOD1","LOD2"].forEach((n,i)=>{if(L[n])L[n].visible=i===lv});
  if(L.e)for(const e of L.e)e.visible=lv===0}
function mdLod(a,d,snap){const lv=a.md.lv;mdLv(a,snap?(d<16?0:d<38?1:2):lv===0?(d>17.5?1:0):lv===1?(d<15?0:d>40?2:1):(d<36?1:2))}
/* clip changes blend on smoothstep weights from whatever mix is playing (three's crossFadeTo ramps linearly) */
function mdPlay(r,name,fade){const n=r.acts[name];if(!n||r.cur===name)return;
  const w={};let any=0;for(const k in r.acts){const x=r.acts[k];if(x.enabled&&x.isScheduled()&&x.getEffectiveWeight()>1e-4){w[k]=x.getEffectiveWeight();any=1}}
  if(!(name in w)){n.reset();n.play();w[name]=any?0:1}
  r.fd={w,to:name,u:any?0:1,T:Math.max(fade,1e-3)};r.cur=name;mdW(r)}
function mdW(r){const f=r.fd;if(!f)return;const e=ss(0,1,f.u);
  for(const k in f.w){const s=f.w[k];r.acts[k].setEffectiveWeight(k===f.to?s+(1-s)*e:s*(1-e))}
  if(f.u>=1){for(const k in f.w)if(k!==f.to)r.acts[k].stop();r.fd=null}}
/* what the clip should be, from the behaviour: walking pace matched to the ground speed so the feet don't slide */
function mdClip(a){const D=a.md,C=D.C.clips,sp=a.sp,A=a.act,k=A&&A.k,sz=D.fit.k*a.s;
  if(a.v>.12*a.s){const run=a.v>sp.walk*1.35&&C.run;return[run?C.run:C.walk,cl(a.v/((run?D.C.runV:D.C.walkV)*sz),.55,1.6)]}
  if(k==="display"&&C.display)return[C.display,1];
  if((k==="graze"||k==="forage"||k==="browse"||k==="drink")&&C.graze)return[C.graze,1];
  return[C.idle,1]}
function mdUpdate(dt){for(const a of AG){const D=a.md;if(!D)continue;
  const[clip,ts]=mdClip(a);mdPlay(D.r,clip,clip===D.r.cur?0:.45);const n=D.r.acts[clip];if(n)n.timeScale+=(ts-n.timeScale)*Math.min(1,dt*3);
  if(D.r.fd){D.r.fd.u+=dt/D.r.fd.T;mdW(D.r)}D.r.mx.update(dt);
  /* the body sits on the ground under its feet and leans with the slope fore and aft (no foot IK on the model) */
  const fx=Math.sin(a.yaw),fz=Math.cos(a.yaw),L=D.C.len*a.s,gF=gH(a.x+fx*L*.5,a.z+fz*L*.5),gB=gH(a.x-fx*L*.5,a.z-fz*L*.5);
  D.G.position.set(a.x,Math.min(gF,gB,gH(a.x,a.z))+.01,a.z);D.G.rotation.set(-Math.atan2(gF-gB,L),a.yaw,0,"YXZ");D.G.scale.setScalar(a.s)}}
/* leaving the savanna frees the models' textures and bone textures too; three uploads them again on the next draw */
function mdRelease(){for(const sp in MD.ready){const R=MD.ready[sp];for(const t of R.tex)t.dispose()}
  for(const a of AG)if(a.md)a.md.G.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton&&o.skeleton.boneTexture){o.skeleton.boneTexture.dispose();o.skeleton.boneTexture=null}})}
QX.md=MD;
/* the download starts with the first build step and runs alongside the procedural builds; a last step, appended once the
   herds exist, waits for it (a while at most: past that the procedural body stays and the model swaps in when it lands) */
BUILD.push(async()=>{HIDE.push(on=>{if(!on&&window.__serReady)mdRelease()});
  const wait=[];let herds=false;const got={};
  const att=sp=>{if(!herds||!got[sp]||MD.ready[sp])return;const{m,g}=got[sp];mdAttach(sp,m,g);
    MD.st[sp].heapMB=performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null};
  mdQuiet(true);for(const sp in MODELS)wait.push(mdLoad(sp).then(r=>{got[sp]=r;att(sp)},e=>{MD.st[sp].err=String(e&&e.message||e)}));
  Promise.all(wait).then(()=>mdQuiet(false));
  BUILD.push(async()=>{herds=true;await Promise.race([Promise.all(wait),new Promise(r=>setTimeout(r,MOB?20000:12000))]);for(const sp in MODELS)att(sp)})});
