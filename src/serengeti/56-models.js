/* ---------------- animals V: photoreal rigged models ----------------
   Species listed in MODELS are drawn from a rigged, animated GLB instead of their signed-distance body. The procedural body is
   built first and stays the fallback: the GLB is fetched once the savanna is built (it is never downloaded otherwise), and
   only when it has arrived does each animal of that species swap to its own skinned copy. The behaviour, paths and the
   procedural pose keep running underneath, so where it walks, what it is doing and where its head is are unchanged; the
   model's own clips (idle, walk, run, graze) are chosen from that state and crossfaded. Every level of detail in the file is
   bound to the one skeleton, so one mixer per animal moves all of them: LOD0 near, LOD1 mid, LOD2 for the overview, and a
   coarse PROXY drawn only into the shadow map and the pond's mirror (layer 6), like the procedural stand-ins.
   Files are packed by tools/glbpack/serengeti.mjs + ktx.mjs (meshopt geometry, KTX2 textures); see docs/serengeti-licenses.md. */
/* bone names as three's loader leaves them (it drops ".", ":" and the like). legs: the hip and shoulder joints the body is
   centred over; feet: hooves, hind first (hind:2 says how many), from which the clips' ground speed is measured and which are
   held planted while the body blends into and out of grazing; head: the bone the close-up camera follows.
   walkV/runV: a clip's ground speed in file metres per second, measured from its hooves when not given.
   mix: a clip drawn with a share of another under it (the giraffe's high-stepping walk and the zebra's deep graze, softened).
   couple: how far the body's own speed is drawn toward the pace its clip is held at, where that pace is clamped (the lions'
   gallop covers ground faster than their chase) */
const MODELS={
  elephant:{file:"ser_elephant",clips:{idle:"01_Idle",walk:"02_Walk",run:"03_Run",graze:"04_Eating",display:"05_Attack"},
    /* AnimalAnimator: 1.25 m/s walk, about 4 m/s run, for a 3.2 m bull */
    walkV:1.25,runV:4,len:2.4,legs:/^DEF-(femur|humerus)\.?[LR]$/,head:"DEF-head"},
  giraffe:{file:"ser_giraffe",clips:{idle:"idle",walk:"walk",graze:"graze",browse:"browse"},len:2.6,
    legs:["tripo0_Left_Limb_1","tripo0_Right_Limb_0","bone_33","tripo1_Right_Limb_0"],
    feet:["bone_37","tripo1_Right_Limb_4","tripo0_Left_Limb_5","tripo0_Right_Limb_4"],hind:2,head:"tripoHead_5",mix:{walk:["idle",.2]}},
  /* gwalk: the zebras drift on as they graze, so the walk is drawn half in the graze pose then, head down */
  zebra:{file:"ser_zebra",clips:{idle:"idle",walk:"walk",run:"run",graze:"graze",gwalk:"walk"},len:1.6,
    legs:["bone_6","tripo0_Left_Limb_0","tripo1_Left_Limb_0","tripo0_Right_Limb_0"],
    feet:["tripo1_Left_Limb_3","tripo0_Right_Limb_3","bone_9","tripo0_Left_Limb_3"],hind:2,head:"tripoHead_3",mix:{graze:["idle",.14],gwalk:["graze",.5]}},
  /* the lions: lie (sphinx, breathing) for rest, sit for watching, roar for the male; the lionesses share one model */
  lionM:{file:"ser_lion_male",clips:{idle:"idle",walk:"walk",run:"run",lie:"lie",sit:"sit",roar:"roar"},len:1.8,couple:.25,
    legs:["tripo0_Left_Limb_0","tripo0_Right_Limb_0","tripo1_Left_Limb_0","tripo1_Right_Limb_0"],
    feet:["tripo1_Left_Limb_4","tripo1_Right_Limb_4","tripo0_Left_Limb_3","tripo0_Right_Limb_3"],hind:2,head:"tripoHead_3"},
  lionF:{file:"ser_lion_female",clips:{idle:"idle",walk:"walk",run:"run",lie:"lie",sit:"sit",roar:"roar"},len:1.6,couple:.25,
    legs:["tripo1_Left_Limb_0","tripo0_Right_Limb_0","tripo1_Right_Limb_0","hindL_0"],
    feet:["tripo1_Right_Limb_3","hindL_3","tripo1_Left_Limb_5","tripo0_Right_Limb_5"],hind:2,head:"tripoHead_3"}};
const mdIsLeg=(C,n)=>Array.isArray(C.legs)?C.legs.includes(n):C.legs.test(n);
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
  for(const b of lod0.skeleton.bones)if(mdIsLeg(C,b.name)){const w=new V3().setFromMatrixPosition(b.matrixWorld);cz+=w.z;cx+=w.x;n++}
  /* the head camera's aim: the head bone, and the front-most point of the skin level with or above it (the muzzle; the
     elephant's brow and trunk root), kept in the head bone's frame so it follows every clip */
  const hb=lod0.skeleton.bones.find(b=>b.name===C.head);let tip=null;
  if(hb){const hp=new V3().setFromMatrixPosition(hb.matrixWorld),best=new V3(0,0,-1e9),lim=hp.y-(ymax-ymin)*.12;
    for(let i=0;i<pa.count;i++){p.fromBufferAttribute(pa,i).applyMatrix4(bm);if(p.y>lim&&p.z>best.z)best.copy(p)}
    tip=best.applyMatrix4(hb.matrixWorld.clone().invert())}
  return{k,ox:n?-cx/n:0,oz:n?-cz/n:0,oy:-ymin,tip}}
/* a clip's ground speed in file metres per second, from its hooves sampled through the loop with any mix applied */
function mdSpeed(T3,src,clips,C,key){const c=clips.find(x=>x.name===C.clips[key]);if(!c||!C.feet)return 1;
  const mx=new T3.AnimationMixer(src),a=mx.clipAction(c),mi=C.mix&&C.mix[key],b=mi&&clips.find(x=>x.name===C.clips[mi[0]]);
  a.play();let a2=null;if(b){a2=mx.clipAction(b);a2.play();a2.setEffectiveWeight(mi[1]);a.setEffectiveWeight(1-mi[1])}
  const feet=C.feet.map(n=>src.getObjectByName(n)).filter(Boolean),N=48,dt=c.duration/N,tr=feet.map(()=>[]),w=new V3();
  for(let i=0;i<=N;i++){mx.setTime(i*dt);src.updateMatrixWorld(true);feet.forEach((f,j)=>{w.setFromMatrixPosition(f.matrixWorld);tr[j].push([w.y,w.z])})}
  /* every hoof sweeps back for about half its stride: a body carried at that sweep's speed leaves the hooves on the ground */
  const per=tr.map(t=>{let b=0,n=0;for(let i=1;i<t.length;i++){const d=t[i-1][1]-t[i][1];if(d>0){b+=d;n++}}return n?b/(n*dt):0});
  mx.stopAllAction();mx.uncacheRoot(src);const s=per.length?per.reduce((x,y)=>x+y,0)/per.length:0;return s>.05?s:1}
function mdAttach(sp,m,g){const T3=m.THREE,src=g.scene||g.scenes[0],fit=mdFit(sp,src),clips=g.animations||[],C=MODELS[sp];
  for(const key of["walk","run","gwalk"])if(C[key+"V"]==null&&C.clips[key])C[key+"V"]=mdSpeed(T3,src,clips,C,key);
  const mats=new Set();src.traverse(o=>{if(o.isMesh){[].concat(o.material).forEach(x=>mats.add(x))}});mats.forEach(mdMat);
  MD.ready[sp]={fit,src,clips,mats,tex:[...mats].flatMap(x=>[x.map,x.normalMap,x.roughnessMap,x.metalnessMap].filter(Boolean))};
  /* the mirror cull sizes each animal from its proxy's bounds in body metres: the model is fitted to the procedural size */
  src.traverse(o=>{if(o.isMesh&&o.name==="PROXY"){const q=GEOP[sp];q.computeBoundingSphere();o.geometry.boundingSphere=q.boundingSphere.clone()}});
  for(const a of AG){if(a.geo!==sp)continue;
    const G=new T3.Group(),inner=m.cloneSkinned(src);inner.scale.setScalar(fit.k);inner.position.set(fit.ox*fit.k,fit.oy*fit.k,fit.oz*fit.k);G.add(inner);
    /* a second animal of the same model (the lionesses) may carry its own coat tint */
    if(a.tint)inner.traverse(o=>{if(!o.isMesh||o.name==="PROXY")return;const mt=o.material.clone();mt.userData.ser=0;mdMat(mt);mt.color.multiply(new T3.Color(...a.tint));o.material=mt});
    const L={e:[]};inner.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;
      if(o.name==="PROXY"){o.userData.L6=1;o.castShadow=o.receiveShadow=true;L.p=o;return}
      o.userData.L5=1;o.receiveShadow=true;o.castShadow=false;if(/^Eye/.test(o.name))L.e.push(o);else L[o.name]=o});
    const mx=new T3.AnimationMixer(inner),acts={};for(const c of clips)acts[c.name]=mx.clipAction(c);
    a.m.visible=a.mp.visible=false;W.remove(a.m);W.remove(a.mp);
    const hind=(C.feet||[]).slice(0,C.hind||0).map(n=>inner.getObjectByName(n)).filter(Boolean);
    a.md={G,L,inner,base:inner.position.clone(),off:new V3(),hind,c0:null,head:C.head&&inner.getObjectByName(C.head),
      lv:-1,r:{mx,acts,cur:null,fd:null,C},C,fit,ph:rnd()*10};a.m=G;a.mp=L.p;W.add(G);onSer(G);
    mdLv(a,2);mdPlay(a.md.r,"idle",0);const i0=a.md.r.acts[C.clips.idle];if(i0)i0.time=a.md.ph%i0.getClip().duration}
  animalLod(true);mdUpdate(0)}
/* the head camera's target for a model-drawn animal, in island metres: the head bone and the muzzle ahead of it */
QX.mdHead=i=>{const a=AG[i],D=a&&a.md;if(!D||!D.head)return null;D.G.updateMatrixWorld(true);
  const H=W.worldToLocal(new V3().setFromMatrixPosition(D.head.matrixWorld)),tp=D.fit.tip?W.worldToLocal(D.fit.tip.clone().applyMatrix4(D.head.matrixWorld)):H.clone();
  return{H,tip:tp}};
/* which level is drawn; the eyes only with the full body */
function mdLv(a,lv){const D=a.md;if(D.lv===lv)return;D.lv=lv;const L=D.L;["LOD0","LOD1","LOD2"].forEach((n,i)=>{if(L[n])L[n].visible=i===lv});
  if(L.e)for(const e of L.e)e.visible=lv===0}
function mdLod(a,d,snap){const lv=a.md.lv;mdLv(a,snap?(d<16?0:d<38?1:2):lv===0?(d>17.5?1:0):lv===1?(d<15?0:d>40?2:1):(d<36?1:2))}
/* clip changes blend on smoothstep weights from whatever mix is playing (three's crossFadeTo ramps linearly), toward the
   clip, or the clip over its mix partner. key: a MODELS clip key */
function mdPlay(r,key,fade){const C=r.C,name=C.clips[key];if(!name||!r.acts[name]||r.cur===key)return;
  const to={},mi=C.mix&&C.mix[key],pn=mi&&C.clips[mi[0]];if(pn&&r.acts[pn]){to[name]=1-mi[1];to[pn]=mi[1]}else to[name]=1;
  const w={};let any=0;for(const k in r.acts){const x=r.acts[k];if(x.enabled&&x.isScheduled()&&x.getEffectiveWeight()>1e-4){w[k]=x.getEffectiveWeight();any=1}}
  for(const k in to)if(!(k in w)){r.acts[k].reset();r.acts[k].play();w[k]=0}
  for(const k in w)if(!(k in to))to[k]=0;
  r.fd={w,to,u:any?0:1,T:Math.max(fade,1e-3)};r.cur=key;mdW(r)}
function mdW(r){const f=r.fd;if(!f)return;const e=ss(0,1,f.u);
  for(const k in f.w)r.acts[k].setEffectiveWeight(f.w[k]+(f.to[k]-f.w[k])*e);
  if(f.u>=1){for(const k in f.to)if(!f.to[k])r.acts[k].stop();r.fd=null}}
/* what the clip should be, from the behaviour: walking pace matched to the ground speed so the feet don't slide */
function mdClip(a){const D=a.md,C=D.C.clips,sp=a.sp,A=a.act,k=A&&A.k,sz=D.fit.k*a.s;
  if(a.v>.12*a.s){const run=a.v>sp.walk*1.35&&C.run;
    if(!run&&C.gwalk&&(k==="graze"||k==="forage")&&a.v<sp.walk*.9)return["gwalk",cl(a.v/(D.C.gwalkV*sz),.3,1.8)];
    /* the gallop covers ground faster than any flight here: it is held at half pace at least, slipping some, not floating */
    return[run?"run":"walk",cl(a.v/((run?D.C.runV:D.C.walkV)*sz),run?.5:.3,1.8)]}
  if(k==="roar"&&C.roar)return["roar",1];
  if((k==="rest"||k==="roll")&&C.lie&&a.down>.5)return["lie",1];
  if(k==="alert"&&C.sit)return["sit",1];
  if(k==="display"&&C.display)return["display",1];
  if(k==="browse"&&C.browse)return["browse",1];
  if((k==="graze"||k==="forage"||k==="browse"||k==="drink")&&C.graze)return["graze",1];
  return["idle",1]}
/* where the hind hooves stand, in the animal's own frame (metres before its scale) */
function mdHind(D,out){out.set(0,0,0);D.G.updateMatrixWorld(true);for(const f of D.hind)out.add(D.G.worldToLocal(_mdA.setFromMatrixPosition(f.matrixWorld)));return out.multiplyScalar(1/D.hind.length)}
const _mdA=new V3(),_mdB=new V3();
function mdUpdate(dt){for(const a of AG){const D=a.md;if(!D)continue;
  const[key,ts]=mdClip(a),prev=D.r.cur,low=k=>k==="graze"||k==="browse";
  mdPlay(D.r,key,key===prev?0:.45);const n=D.r.acts[D.C.clips[key]];if(n)n.timeScale+=(ts-n.timeScale)*Math.min(1,dt*3);
  /* the ground speed of the clip at the pace it plays: where that pace is clamped it differs from the body's, and steering
     draws the body toward it a little (MODELS couple) */
  const V=D.C[key+"V"];D.vc=V&&a.v>.12*a.s?ts*V*D.fit.k*a.s:null;
  /* lowering into a graze or browse stance (or rising out of it) moves the legs: through that blend the body is shifted so the
     hind hooves stay where they stood, and the shift is let go while it walks, where the gait hides it */
  if(key!==prev&&D.hind.length&&a.v<=.12*a.s&&(low(key)||low(prev)))D.c0=mdHind(D,new V3());
  if(D.r.fd){D.r.fd.u+=dt/D.r.fd.T;mdW(D.r)}D.r.mx.update(dt);
  if(D.c0){if(!D.r.fd||a.v>.12*a.s)D.c0=null;else{mdHind(D,_mdB);D.off.x+=(D.c0.x-_mdB.x);D.off.z+=(D.c0.z-_mdB.z)}}
  else if(D.off.x||D.off.z){if(a.v>.12*a.s)D.off.multiplyScalar(Math.exp(-dt*2.5));if(D.off.lengthSq()<1e-6)D.off.set(0,0,0)}
  D.inner.position.set(D.base.x+D.off.x,D.base.y,D.base.z+D.off.z);
  /* the body sits on the ground under its feet and leans with the slope fore and aft (no foot IK on the model) */
  const fx=Math.sin(a.yaw),fz=Math.cos(a.yaw),L=D.C.len*a.s,gF=gH(a.x+fx*L*.5,a.z+fz*L*.5),gB=gH(a.x-fx*L*.5,a.z-fz*L*.5);
  D.G.position.set(a.x,Math.min(gF,gB,gH(a.x,a.z))+.01,a.z);D.G.rotation.set(-Math.atan2(gF-gB,L),a.yaw,0,"YXZ");D.G.scale.setScalar(a.s)}}
/* leaving the savanna frees the models' textures and bone textures too; three uploads them again on the next draw */
function mdRelease(){for(const sp in MD.ready){const R=MD.ready[sp];for(const t of R.tex)t.dispose()}
  for(const a of AG)if(a.md)a.md.G.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton&&o.skeleton.boneTexture){o.skeleton.boneTexture.dispose();o.skeleton.boneTexture=null}})}
QX.md=MD;MD.C=MODELS;
/* the download starts with the first build step and runs alongside the procedural builds; a last step, appended once the
   herds exist, waits for it (a while at most: past that the procedural body stays and the model swaps in when it lands) */
BUILD.push(async()=>{HIDE.push(on=>{if(!on&&window.__serReady)mdRelease()});
  const wait=[];let herds=false;const got={};
  const att=sp=>{if(!herds||!got[sp]||MD.ready[sp])return;const{m,g}=got[sp];mdAttach(sp,m,g);
    MD.st[sp].heapMB=performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null};
  mdQuiet(true);for(const sp in MODELS)wait.push(mdLoad(sp).then(r=>{got[sp]=r;att(sp)},e=>{MD.st[sp].err=String(e&&e.message||e)}));
  Promise.all(wait).then(()=>mdQuiet(false));
  BUILD.push(async()=>{herds=true;await Promise.race([Promise.all(wait),new Promise(r=>setTimeout(r,MOB?20000:12000))]);for(const sp in MODELS)att(sp)})});
