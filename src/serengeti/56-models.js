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
   gallop covers ground faster than their chase).
   splay: the drinking stance of a model whose clips have none: the body pitched down by [0] radians about the hind feet,
   the forefeet set [1] metres out to each side (56f-feet.js).
   kn: which joint of each chain (fore, hind) is the knee the walk bends, where the most even split is the wrong one (the
   giraffe's carpus and hock, the buffalo's hock); tail, ears: the root bones the walk swings (56h-loco.js); reskin: the
   rump and tail weights an auto-rig gave a hind leg handed back to the body and tail (56f-feet.js) */
const MODELS={
  elephant:{file:"ser_elephant",clips:{idle:"01_Idle",walk:"02_Walk",run:"03_Run",graze:"04_Eating",display:"05_Attack"},
    /* AnimalAnimator: 1.25 m/s walk, about 4 m/s run, for a 3.2 m bull */
    walkV:1.25,runV:4,len:2.4,legs:/^DEF-(femur|humerus)\.?[LR]$/,feet:["DEF-pad_hindL","DEF-pad_hindR","DEF-pad_foreL","DEF-pad_foreR"],hind:2,head:"DEF-head",tail:"DEF-tail_01",ears:["DEF-ear_rootL","DEF-ear_rootR"]},
  giraffe:{file:"ser_giraffe",clips:{idle:"idle",walk:"walk",graze:"graze",browse:"browse"},len:2.6,
    legs:["tripo0_Left_Limb_1","tripo0_Right_Limb_0","bone_33","tripo1_Right_Limb_0"],
    feet:["bone_37","tripo1_Right_Limb_4","tripo0_Left_Limb_5","tripo0_Right_Limb_4"],hind:2,head:"tripoHead_5",mix:{walk:["idle",.2]},splay:[.15,.34],kn:[1,1],tail:"tripo1_Left_Limb_0",reskin:1},
  /* gwalk: the zebras drift on as they graze, so the walk is drawn half in the graze pose then, head down */
  zebra:{file:"ser_zebra",clips:{idle:"idle",walk:"walk",run:"run",graze:"graze",gwalk:"walk"},len:1.6,
    legs:["bone_6","tripo0_Left_Limb_0","tripo1_Left_Limb_0","tripo0_Right_Limb_0"],
    feet:["tripo1_Left_Limb_3","tripo0_Right_Limb_3","bone_9","tripo0_Left_Limb_3"],hind:2,head:"tripoHead_3",mix:{graze:["idle",.14],gwalk:["graze",.5]},tail:"tripo1_Right_Limb_0"},
  /* the lions: lie (sphinx, breathing) for rest, sit for watching, roar for the male */
  lionM:{file:"ser_lion_male",clips:{idle:"idle",walk:"walk",run:"run",lie:"lie",sit:"sit",roar:"roar"},len:1.8,couple:.25,
    legs:["tripo0_Left_Limb_0","tripo0_Right_Limb_0","tripo1_Left_Limb_0","tripo1_Right_Limb_0"],
    feet:["tripo1_Left_Limb_4","tripo1_Right_Limb_4","tripo0_Left_Limb_3","tripo0_Right_Limb_3"],hind:2,head:"tripoHead_3",tail:"bone_28"},
  lionF:{file:"ser_lion_female",clips:{idle:"idle",walk:"walk",run:"run",lie:"lie",sit:"sit",roar:"roar"},len:1.6,couple:.25,
    legs:["tripo1_Left_Limb_0","tripo0_Right_Limb_0","tripo1_Right_Limb_0","hindL_0"],
    feet:["tripo1_Right_Limb_3","hindL_3","tripo1_Left_Limb_5","tripo0_Right_Limb_5"],hind:2,head:"tripoHead_3",tail:"tripoTail_0"},
  /* the buffalo (docs/buffalo/): they have no procedural body, so h is the standing height they are fitted to, and muz finds
     the mouth as the lowest, front-most point of the head on its midline (a bull's front-most is a horn tip). The cow's graze
     bends her neck so far it creases at the root: a share of the idle under it lifts it a little (the grass hides the muzzle).
     Their graze carries the muzzle further out than the procedural neck did, so they stand to drink further back (reach) */
  bufB:{file:"ser_buffalo_bull",clips:{idle:"idle",walk:"walk",run:"run",graze:"graze",gwalk:"walk",lie:"lie"},len:2.1,h:1.6,muz:1,reach:1.42,
    legs:["legFL_0","legFR_0","legHL_0","legHR_0"],feet:["legHL_4","legHR_4","legFL_3","legFR_3"],hind:2,head:"Head",mix:{gwalk:["graze",.5]},tail:"tail_0",kn:[1,1]},
  bufF:{file:"ser_buffalo_cow",clips:{idle:"idle",walk:"walk",run:"run",graze:"graze",gwalk:"walk",lie:"lie"},len:2.1,h:1.47,muz:1,reach:1.42,
    legs:["legFL_0","legFR_0","legHL_0","legHR_0"],feet:["legHL_4","legHR_4","legFL_4","legFR_4"],hind:2,head:"Head",mix:{graze:["idle",.12],gwalk:["graze",.5]},tail:"tail_0",kn:[1,1]}};
/* the calf is the cow's model (one download, one fit), shown at half size */
MODELS.bufC=MODELS.bufF;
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
/* one fetch per file: keys sharing a model (the buffalo cow and calf) share its load */
const _mdF={};
function mdLoad(sp){const C=MODELS[sp],file=C.file+(MOB?"_mobile":"");if(_mdF[file]){MD.st[sp]=_mdF[file].st;return _mdF[file].p}
  const st=MD.st[sp]={file,bytes:0,ms:0,t0:performance.now()};
  return(_mdF[file]={st,p:null}).p=mdMod().then(({m,md})=>new Promise((res,rej)=>{
    if(!_mdLd){const k=new m.KTX2Loader().setTranscoderPath(ROOT()+"assets/vendor/").setWorkerLimit(MOB?1:2);k.workerConfig=mdKtx();
      _mdLd={ld:new m.GLTFLoader().setMeshoptDecoder(md).setKTX2Loader(k),k}}
    const url=ROOT()+"assets/models/"+file+".glb",ok=g=>{st.ms=Math.round(performance.now()-st.t0);res({m,g})},pre=window.__serPre&&window.__serPre[file];
    const get=()=>_mdLd.ld.load(url,ok,e=>{if(e&&e.loaded)st.bytes=e.loaded},rej);
    /* the page's own prefetch (ui.js serPre) */
    if(!pre){get();return}delete window.__serPre[file];
    pre.then(b=>{if(!b){get();return}st.bytes=b.byteLength;_mdLd.ld.parse(b,ROOT()+"assets/models/",ok,rej)})}))}
/* the desert keeps its own KTX2 loader (and its transcoder workers) alive; this one only lives until the models are parsed,
   so three's advice against two active loaders is moot here and is the one message kept out of the console meanwhile */
let _mdW=null;
function mdQuiet(on){if(on&&!_mdW){const w=_mdW=console.warn;console.warn=function(s){if(typeof s==="string"&&s.startsWith("THREE.KTX2Loader: Multiple active"))return;return w.apply(console,arguments)}}
  else if(!on&&_mdW){console.warn=_mdW;_mdW=null;if(_mdLd){try{_mdLd.k.dispose()}catch(_){}_mdLd=null}}}
/* skin is not a hard surface: the same soft shadow edge, silhouette sheen and warm terminator band the procedural coats get */
/* and wet from the waterhole (57w-wet.js): darker and glossy below the animal's wet line and round its muzzle, the values
   set for each animal just before its draw (uWl: legs, line height, muzzle, line softness, world; uWm: muzzle, radius) */
function mdMat(mt){if(mt.userData.ser)return;mt.userData.ser=1;if(mt.roughness!=null)mt.roughness=Math.max(mt.roughness,.6);
  const wu=mt.userData.wetU={uWl:{value:new T.V4(0,-1e4,0,1)},uWm:{value:new T.V4(0,-1e4,0,.01)},uDz:{value:new T.V2(0,0)}};
  if(mt.map)mt.map.anisotropy=MOB?2:4;
  mt.onBeforeCompile=sh=>{Object.assign(sh.uniforms,wu);
    /* the coat one mip sharper than the footprint asks: at 40 px the trilinear average greys a zebra's stripes and the
       buffalo's hide into one flat tone */
    sh.fragmentShader=sh.fragmentShader.replace("#include <map_fragment>","#ifdef USE_MAP\ndiffuseColor*=texture2D(map,vMapUv,-.8);\n#endif");
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vWw;").replace("#include <project_vertex>","vWw=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>");
    /* the level cross-fade (mdLv): uDz.x 1 drawn where the pixel's dither value is under uDz.y, -1 where it is not */
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vWw;uniform vec4 uWl,uWm;uniform vec2 uDz;")
      .replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>\nif(uDz.x!=0.){float n_=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(uDz.x>0.?n_>=uDz.y:n_<uDz.y)discard;}")
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n"+
      "{float wL=uWl.x*smoothstep(-uWl.w,uWl.w,uWl.y-vWw.y),wM=uWl.z*(1.-smoothstep(uWm.w*.45,uWm.w,distance(vWw,uWm.xyz))),wt=clamp(max(wL,wM),0.,1.);"+
      "diffuseColor.rgb*=mix(vec3(1.),wL>wM?vec3(.4,.36,.31):vec3(.58,.56,.56),wt);roughnessFactor=mix(roughnessFactor,.16,wt);}");
    sh.fragmentShader=softShadow(sh.fragmentShader).replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n"+
    "{float nv=abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=diffuseColor.rgb*(pow(1.-nv,3.)*.06+"+(MOB?".05":"0.")+");"+
    "\n#if NUM_DIR_LIGHTS>0\n{vec3 Ld=directionalLights[0].direction,Lc=directionalLights[0].color;float nl=dot(normal,Ld);"+
    "totalEmissiveRadiance+=diffuseColor.rgb*Lc*vec3(.9,.42,.28)*.06*smoothstep(-.35,0.,nl)*smoothstep(.3,0.,nl);"+
    /* sun behind the animal: light through the fur's edge (the coat's outline glows warm against a low sun) */
    "float bl=max(0.,-dot(normalize(vViewPosition),Ld));totalEmissiveRadiance+=diffuseColor.rgb*Lc*vec3(1.,.62,.4)*pow(1.-nv,2.)*bl*bl*.22;}\n#endif\n}")};
  mt.customProgramCacheKey=()=>"serGlb"+(MOB?"m":"")+(mt.map?"t":"")}
/* bind-pose size of the model against the procedural body it replaces: same standing height, its legs centred where the
   procedural hips and shoulders are, so the nav radius, the drinking spots and the herd spacing still fit */
function mdFit(sp,scene){const C=MODELS[sp],g=GEO[sp];scene.updateMatrixWorld(true);
  let lod0=null,ymax=-1e9,ymin=1e9;scene.traverse(o=>{if(o.isSkinnedMesh&&o.name==="LOD0")lod0=o});
  const p=new V3(),pa=lod0.geometry.attributes.position,bm=lod0.bindMatrix;for(let i=0;i<pa.count;i+=7){p.fromBufferAttribute(pa,i).applyMatrix4(bm);ymax=Math.max(ymax,p.y);ymin=Math.min(ymin,p.y)}
  const k=(C.h||(g.computeBoundingBox(),g.boundingBox.max.y-g.boundingBox.min.y))/(ymax-ymin);let cz=0,cx=0,n=0;
  for(const b of lod0.skeleton.bones)if(mdIsLeg(C,b.name)){const w=new V3().setFromMatrixPosition(b.matrixWorld);cz+=w.z;cx+=w.x;n++}
  /* the head camera's aim: the head bone, and the front-most point of the skin level with or above it (the muzzle; the
     elephant's brow and trunk root), kept in the head bone's frame so it follows every clip */
  const hb=lod0.skeleton.bones.find(b=>b.name===C.head);let tip=null;
  if(hb){const hp=new V3().setFromMatrixPosition(hb.matrixWorld),best=new V3(0,0,-1e9),lim=hp.y-(ymax-ymin)*.12;
    if(C.muz){/* skin carried by the head bone, within a few centimetres of its midline: the most of forward and down */
      const hi=lod0.skeleton.bones.indexOf(hb),SI=lod0.geometry.attributes.skinIndex,SW=lod0.geometry.attributes.skinWeight,mw=(ymax-ymin)*.033;let bs=-1e9;
      for(let i=0;i<pa.count;i++){let w=0;for(let j=0;j<4;j++)if(SI.getComponent(i,j)===hi)w+=SW.getComponent(i,j);if(w<.5)continue;
        p.fromBufferAttribute(pa,i).applyMatrix4(bm);if(Math.abs(p.x-hp.x)<mw&&p.z-p.y>bs){bs=p.z-p.y;best.copy(p)}}}
    else for(let i=0;i<pa.count;i++){p.fromBufferAttribute(pa,i).applyMatrix4(bm);if(p.y>lim&&p.z>best.z)best.copy(p)}
    tip=best.applyMatrix4(hb.matrixWorld.clone().invert())}
  return{k,ox:n?-cx/n:0,oz:n?-cz/n:0,oy:-ymin,tip}}
/* a clip's ground speed in file metres per second, from its hooves sampled through the loop with any mix applied */
function mdSpeed(T3,src,clips,C,key,k){const c=clips.find(x=>x.name===C.clips[key]);if(!c||!C.feet)return 1;
  const mx=new T3.AnimationMixer(src),a=mx.clipAction(c),mi=C.mix&&C.mix[key],b=mi&&clips.find(x=>x.name===C.clips[mi[0]]);
  a.play();let a2=null;if(b){a2=mx.clipAction(b);a2.play();a2.setEffectiveWeight(mi[1]);a.setEffectiveWeight(1-mi[1])}
  const feet=C.feet.map(n=>src.getObjectByName(n)).filter(Boolean),N=48,dt=c.duration/N,tr=feet.map(()=>[]),w=new V3();
  for(let i=0;i<=N;i++){mx.setTime(i*dt);src.updateMatrixWorld(true);feet.forEach((f,j)=>{w.setFromMatrixPosition(f.matrixWorld);tr[j].push([w.y,w.z])})}
  /* each hoof sweeps back while it is down: a body carried at that sweep's speed leaves the hooves where they stand (only the
     frames near the hoof's lowest count, so the late part of the swing, still moving back as it lifts, does not slow it) */
  const per=tr.map(t=>{const lo=Math.min(...t.map(q=>q[0])),ct=lo+.03*C.len/k;let b=0,n=0;
    for(let i=1;i<t.length;i++){const d=t[i-1][1]-t[i][1];if(d>0&&t[i][0]<ct&&t[i-1][0]<ct){b+=d;n++}}return n?b/(n*dt):0});
  mx.stopAllAction();mx.uncacheRoot(src);const s=per.length?per.reduce((x,y)=>x+y,0)/per.length:0;return s>.05?s:1}
function mdAttach(sp,m,g){const T3=MD.T3=m.THREE,src=g.scene||g.scenes[0],fit=mdFit(sp,src),clips=g.animations||[],C=MODELS[sp];
  for(const key of["walk","run","gwalk"])if(C[key+"V"]==null&&C.clips[key])C[key+"V"]=mdSpeed(T3,src,clips,C,key,fit.k);
  const mats=new Set();src.traverse(o=>{if(o.isMesh){[].concat(o.material).forEach(x=>mats.add(x))}});mats.forEach(mdMat);
  MD.ready[sp]={fit,src,clips,mats,tex:[...mats].flatMap(x=>[x.map,x.normalMap,x.roughnessMap,x.metalnessMap].filter(Boolean))};
  /* the mirror cull sizes each animal from its proxy's bounds in body metres: the model is fitted to the procedural size */
  /* (a model-only body: the proxy's own bounds, fitted) */
  src.traverse(o=>{if(o.isMesh&&o.name==="PROXY"){const q=GEOP[sp];if(q){q.computeBoundingSphere();o.geometry.boundingSphere=q.boundingSphere.clone();return}
    if(o.geometry.userData.fitBs)return;o.geometry.computeBoundingSphere();const b=o.geometry.boundingSphere;
    b.center.add(new V3(fit.ox,fit.oy,fit.oz)).multiplyScalar(fit.k);b.radius*=fit.k;o.geometry.userData.fitBs=1}});
  for(const a of AG){if(a.geo!==sp)continue;
    const G=new T3.Group(),inner=m.cloneSkinned(src);inner.scale.setScalar(fit.k);inner.position.set(fit.ox*fit.k,fit.oy*fit.k,fit.oz*fit.k);G.add(inner);
    /* each animal draws its own copies of the materials (one program still serves them all), so its wet look and the
       cross-fade of its levels are its own; a second animal of the same model (the elephant calf) may carry a coat tint */
    inner.traverse(o=>{if(!o.isMesh||o.name==="PROXY")return;const mt=o.material.clone();mt.userData.ser=0;mdMat(mt);if(a.tint)mt.color.multiply(new T3.Color(...a.tint));o.material=mt});
    const L={e:[],u:[]};inner.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const li=MD_LV.indexOf(o.name);if(li>=0)L.u[li]=o.material.userData.wetU.uDz;
      if(o.name==="PROXY"){o.userData.L6=1;o.castShadow=o.receiveShadow=true;L.p=o;return}
      o.userData.L5=1;o.receiveShadow=true;o.castShadow=false;if(/^Eye/.test(o.name))L.e.push(o);else L[o.name]=o;
      const mt=o.material;if(mt&&mt.userData&&mt.userData.wetU){const U=mt.userData.wetU;o.onBeforeRender=()=>{const w=a.wt;if(w){U.uWl.value.copy(w.l);U.uWm.value.copy(w.m)}else U.uWl.value.x=U.uWl.value.z=0;mt.uniformsNeedUpdate=true}}});
    const mx=new T3.AnimationMixer(inner),acts={};for(const c of clips)acts[c.name]=mx.clipAction(c);
    a.m.visible=a.mp.visible=false;W.remove(a.m);W.remove(a.mp);
    const hind=(C.feet||[]).slice(0,C.hind||0).map(n=>inner.getObjectByName(n)).filter(Boolean);
    a.md={G,L,inner,base:inner.position.clone(),off:new V3(),hind,c0:null,head:C.head&&inner.getObjectByName(C.head),
      lv:-1,r:{mx,acts,cur:null,fd:null,C},C,fit,ph:rnd()*10,via:null};a.m=G;a.mp=L.p;W.add(G);onSer(G);
    if(sp==="elephant"&&a.mother)inner.traverse(o=>{if(o.isSkinnedMesh)mdNoTusks(T3,o)});
    a.md.rig=mdRig(a.md);
    if(sp==="lionM"||sp==="lionF")maneAttach(a,sp==="lionM");
    mdLv(a,3);mdPlay(a.md.r,"idle",0);const i0=a.md.r.acts[C.clips.idle];if(i0)i0.time=a.md.ph%i0.getClip().duration}
  animalLod(true);mdUpdate(0)}
/* a calf has only the stubs of its tusks yet, the tushes just through the lip. A tusk is the skin's islands (pieces joined by
   triangles: the UV seams split them) lying ahead of the face, low on the head bone either side of the trunk, or reaching well
   past it (the islands only partly in that zone are lip, and the tusk's root). Each side's tusk is pressed back along its own axis, base to tip, to a few centimetres: no triangle goes, so the lip
   it grows from stays closed. The geometry is the calf's own, sharing every attribute but the positions with the cow's */
function mdNoTusks(T3,o){const g=o.geometry,P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,I=g.index,hi=o.skeleton.bones.findIndex(b=>b.name==="DEF-head");
  if(hi<0||!SI||!SW||!I)return;const n=P.count,par=new Int32Array(n),inb=new Uint8Array(n),isl=new Map();
  const f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i};for(let i=0;i<n;i++)par[i]=i;
  for(let t=0;t<I.count;t+=3){const a=f(I.getX(t)),b=f(I.getX(t+1)),c=f(I.getX(t+2));par[b]=a;par[f(c)]=a}
  for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);let w=0;
    for(let k=0;k<4;k++)if(SI.getComponent(i,k)===hi)w+=SW.getComponent(i,k);
    inb[i]=w>.5&&y<2.4&&z>2.4&&(x<-.24||x>.31)?1:0;const r=f(i);let c=isl.get(r);if(!c)isl.set(r,c=[0,0,-9]);c[0]++;c[1]+=inb[i];c[2]=Math.max(c[2],z)}
  const tusk=i=>{const c=isl.get(f(i));return c[1]>c[0]*.6||c[1]>0&&c[2]>2.75};
  const P2=P.clone(),v=new T3.Vector3(),SH=.1;let moved=0;
  for(const sd of[-1,1]){const ids=[];for(let i=0;i<n;i++)if(tusk(i)&&Math.sign(P.getX(i)-.035)===sd)ids.push(i);if(ids.length<8)continue;
    /* the base: the back end of the tusk where it leaves the lip; the axis: from there to the tip, the vertex furthest ahead */
    let z0=1e9,tp=ids[0];for(const i of ids){z0=Math.min(z0,P.getZ(i));if(P.getZ(i)>P.getZ(tp))tp=i}
    const B=new T3.Vector3();let nb=0;for(const i of ids)if(P.getZ(i)<z0+.06){B.x+=P.getX(i);B.y+=P.getY(i);B.z+=P.getZ(i);nb++}B.divideScalar(nb);
    const ax=new T3.Vector3(P.getX(tp),P.getY(tp),P.getZ(tp)).sub(B),L=ax.length();if(L<.05)continue;ax.divideScalar(L);
    for(const i of ids){v.set(P.getX(i),P.getY(i),P.getZ(i));const t=v.clone().sub(B).dot(ax);if(t<=0)continue;
      v.addScaledVector(ax,-t*(1-SH));P2.setXYZ(i,v.x,v.y,v.z);moved++}}
  if(!moved)return;
  const g2=new T3.BufferGeometry();for(const k in g.attributes)g2.setAttribute(k,k==="position"?P2:g.attributes[k]);
  g2.setIndex(I);g2.boundingSphere=g.boundingSphere;g2.boundingBox=g.boundingBox;o.geometry=g2}
/* the head camera's target for a model-drawn animal, in island metres: the head bone and the muzzle ahead of it */
QX.mdHead=i=>{const a=AG[i],D=a&&a.md;if(!D||!D.head)return null;D.G.updateMatrixWorld(true);
  const H=W.worldToLocal(new V3().setFromMatrixPosition(D.head.matrixWorld)),tp=D.fit.tip?W.worldToLocal(D.fit.tip.clone().applyMatrix4(D.head.matrixWorld)):H.clone();
  return{H,tip:tp}};
/* which level is drawn (0 LOD0 … 3 LOD2; a file without LODM draws LOD2 there); the eyes only with the full body. fade: the
   new level dissolves in over the old one in a screen-door pattern and the old one out in its complement, so the swap is
   never a pop: no pixel is drawn by both, none by neither */
const MD_LV=["LOD0","LOD1","LODM","LOD2"],MD_XF=.4;
function mdDz(D,i,m,f){const u=D.L.u[i];if(u){u.value.x=m;u.value.y=f}}
function mdLv(a,lv,fade){const D=a.md,L=D.L;if(lv===2&&!L.LODM)lv=3;if(D.lv===lv)return;const from=D.lv;
  if(D.xf){mdDz(D,D.xf.from,0,0);if(L[MD_LV[D.xf.from]]&&D.xf.from!==lv)L[MD_LV[D.xf.from]].visible=false;D.xf=null}
  /* a boolean: three skips only visible===false, so an undefined from a call without fade would still draw the level */
  D.lv=lv;MD_LV.forEach((n,i)=>{if(L[n])L[n].visible=i===lv||!!fade&&i===from});
  if(fade&&from>=0&&L[MD_LV[from]]){D.xf={from,t:0};mdDz(D,lv,1,0);mdDz(D,from,-1,0)}else mdDz(D,lv,0,0);
  if(L.e)for(const e of L.e)e.visible=lv===0}
function mdFade(a,dt){const D=a.md,X=D.xf;if(!X)return;X.t+=dt/MD_XF;const f=Math.min(1,X.t);mdDz(D,D.lv,1,f);mdDz(D,X.from,-1,f);
  if(f>=1){const o=D.L[MD_LV[X.from]];if(o)o.visible=false;mdDz(D,X.from,0,0);mdDz(D,D.lv,0,0);D.xf=null}}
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
  /* into the run above 1.35 times the walk, back out below 1.2, so a pace on the line does not flicker between them */
  /* stepped by the walk (56h-loco.js), the clip holds the standing or grazing pose and the run takes over only at a trot */
  const lo=locoOn(a,D);
  if(a.v>.12*a.s){const run=!lo&&a.v>sp.walk*(D.r.cur==="run"?1.2:1.35)&&C.run;
    if(!run&&C.gwalk&&k==="graze"&&a.v<sp.walk*.9)return lo?["graze",1]:["gwalk",cl(a.v/(D.C.gwalkV*sz),.3,1.8)];
    if(lo)return["idle",D.gt?D.gt.f*.25+.75:1];
    /* the gallop covers ground faster than any flight here: it is held at half pace at least, slipping some, not floating */
    return[run?"run":"walk",cl(a.v/((run?D.C.runV:D.C.walkV)*sz),run?.5:.3,1.8)]}
  if(k==="roar"&&C.roar)return["roar",1];
  if((k==="rest"||k==="roll")&&C.lie&&a.down>.5)return["lie",1];
  /* a lion lies down to drink; a buffalo (with a lie clip too) stands and lowers its head */
  if(k==="drink"&&C.lie&&a.lion&&!a.path&&A.spot&&Math.abs(wrapA(a.yaw-A.spot.yaw))<.35)return["lie",1];
  if(k==="alert"&&C.sit)return["sit",1];
  if(k==="display"&&C.display)return["display",1];
  if(k==="browse"&&C.browse)return["browse",1];
  if((k==="graze"||k==="browse"||k==="drink")&&C.graze)return["graze",1];
  return["idle",D.gt?D.gt.f*.25+.75:1]}
/* where the hind hooves stand, in the animal's own frame (metres before its scale) */
function mdHind(D,out){out.set(0,0,0);D.G.updateMatrixWorld(true);for(const f of D.hind)out.add(D.G.worldToLocal(_mdA.setFromMatrixPosition(f.matrixWorld)));return out.multiplyScalar(1/D.hind.length)}
const _mdA=new V3(),_mdB=new V3();
/* a lion lies down and gets up by way of the sit, forequarters first, over about 1.3 s; D.via holds the sit meanwhile */
function mdVia(D,key,dt){const prev=D.r.cur,V=D.via;
  if(V){V.t+=dt;if(V.t<V.T)return["sit",V.T];D.via=null;return[key,V.up?.6:.7]}
  if(prev&&prev!=="sit"&&(prev==="lie")!==(key==="lie")&&D.C.clips.sit){const up=prev==="lie";D.via={t:0,T:up?.7:.6,up};return["sit",up?.7:.6]}
  /* with no sit to go by (the buffalo) the body folds down or rises over a slower blend */
  return[key,key===prev?0:prev==="sit"&&key==="lie"?.7:prev==="sit"?.6:prev&&(prev==="lie")!==(key==="lie")?1.1:.45]}
function mdUpdate(dt){for(const a of AG){const D=a.md;if(!D)continue;RKY=a.lion?1e9:-1e9;
  const[key0,ts]=mdClip(a),prev=D.r.cur,low=k=>k==="graze"||k==="browse";
  const[key,fade]=D.C.clips.lie?mdVia(D,key0,dt):[key0,key0===prev?0:.45];
  if(D.rig)mdUnbend(D.rig);
  mdPlay(D.r,key,fade);const n=D.r.acts[D.C.clips[key]];if(n)n.timeScale+=(ts-n.timeScale)*Math.min(1,dt*3);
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
  /* the body sits on the ground under its feet and leans with the slope fore and aft; then the feet are planted (56f-feet.js) */
  const fx=Math.sin(a.yaw),fz=Math.cos(a.yaw),L=D.C.len*a.s,gF=gS(a.x+fx*L*.5,a.z+fz*L*.5),gB=gS(a.x-fx*L*.5,a.z-fz*L*.5);
  /* up or down a ledge of the kopje the body follows the rock over a few frames, as a bound, not in one step */
  /* half on a ledge, the belly is kept over the highest rock along the body (the legs reach down to the lower ground) */
  const gC=gS(a.x,a.z),rk=rkH(a.x,a.z)>-90||rkH(a.x+fx*L*.5,a.z+fz*L*.5)>-90||rkH(a.x-fx*L*.5,a.z-fz*L*.5)>-90;let fl=-1e9;
  if(rk){const bh=.45*(D.rig&&D.rig.hh||D.C.len*.5)*a.s;let gM=-1e9;for(let k=-3;k<=3;k++)gM=Math.max(gM,gS(a.x+fx*L*.15*k,a.z+fz*L*.15*k));fl=gM-bh+.02}
  const gy=Math.max(rk?Math.min((gF+gB)/2,gC):Math.min(gF,gB,gC),fl)+.01;D.gy=D.gy==null||Math.abs(gy-D.gy)>1.5?gy:D.gy+(gy-D.gy)*Math.min(1,dt*9);D.fl=fl;
  D.G.position.set(a.x,D.gy,a.z);D.G.rotation.set(-Math.atan2(gF-gB,L),a.yaw,0,"YXZ");D.G.scale.setScalar(a.s);
  mdGaitBody(a,D,dt);locoBody(a,D,dt);if(a.lion)mdLie(a,D,dt);mdPlant(a,D,dt);mdGaitHead(a,D,dt);locoHead(a,D,dt)}
  RKY=1e9;mdBlobs()}
/* contact shade: a soft dark oval on the ground under each model animal (one instanced draw), where the shadow map is too
   coarse to darken the grass right under the hooves and belly */
let _mdBl=null;const _mdM=new T.M4(),_mdQ=new Q4(),_mdS=new V3(),_mdP=new V3(),_mdY=new V3(0,1,0);
function mdBlobMk(){if(_mdBl||!MD.T3)return _mdBl;const N=32,cv=document.createElement("canvas");cv.width=cv.height=N;const x=cv.getContext("2d"),gr=x.createRadialGradient(N/2,N/2,0,N/2,N/2,N/2);
    for(let i=0;i<=6;i++)gr.addColorStop(i/6,`rgba(0,0,0,${((1-i/6)**1.6).toFixed(3)})`);x.fillStyle=gr;x.fillRect(0,0,N,N);
    const g=new T.Plane(2,2);g.rotateX(-Math.PI/2);
    /* black lambert: unlit black, still fogged with the ground */
    const m=new T.LAM({color:0,map:new T.CTex(cv),transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    _mdBl=new T.IM(g,m,AG.filter(a=>a.geo&&MODELS[a.geo]).length||1);_mdBl.frustumCulled=false;_mdBl.renderOrder=1;
  _mdBl.userData.n=_mdBl.count;_mdBl.count=0;W.add(_mdBl);onSer(_mdBl);return _mdBl}
function mdBlobs(){if(!mdBlobMk())return;
  let n=0;for(const a of AG){const D=a.md;if(!D||!D.G.visible||n>=_mdBl.userData.n)continue;const L=D.C.len*a.s,lie=D.r.cur==="lie"?1.2:1;RKY=a.lion?1e9:-1e9;
    _mdP.set(a.x,gS(a.x,a.z)+.03,a.z);RKY=1e9;_mdQ.setFromAxisAngle(_mdY,a.yaw);_mdS.set(.3*L*lie,1,.55*L);
    _mdBl.setMatrixAt(n++,_mdM.compose(_mdP,_mdQ,_mdS))}
  _mdBl.count=n;_mdBl.instanceMatrix.needsUpdate=true}
/* the savanna's release (90-main) frees the models' textures and bone textures too; three uploads them again on the next draw */
function mdRelease(){for(const sp in MD.ready){const R=MD.ready[sp];for(const t of R.tex)t.dispose()}
  for(const a of AG)if(a.md)a.md.G.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton&&o.skeleton.boneTexture){o.skeleton.boneTexture.dispose();o.skeleton.boneTexture=null}})}
QX.md=MD;MD.C=MODELS;
/* the download starts with the first build step and runs alongside the procedural builds; a last step, appended once the
   herds exist, waits for it (a while at most: past that the procedural body stays and the model swaps in when it lands) */
BUILD.push(async()=>{
  const wait=[];let herds=false;const got={};
  /* a model landing once the savanna is up has its programs made first, its body's and its shadow's (linked off the main
     thread where the GPU can), the stand-in staying meanwhile: linked at its first draw they held a frame up for a fraction
     of a second, and again on the way back to the savanna for one first drawn then */
  const pre=(sp,m,g)=>{const src=g.scene||g.scenes[0],q=new T.Group(),dk=new Set();
    src.traverse(o=>{if(!o.isMesh)return;[].concat(o.material).forEach(mdMat);const px=o.name==="PROXY";o.receiveShadow=true;o.castShadow=px;
      if(px){const d=depthTwin(o,dk);if(d){d.updateMatrixWorld=()=>{};q.add(d)}}});
    const bl=mdBlobMk();return Promise.all([warm(src),q.children.length?warm(q):0,bl?warm(bl):0]).catch(()=>0)};
  const att=sp=>{if(!herds||!got[sp]||MD.ready[sp]||got[sp].w===1)return;const{m,g}=got[sp];
    if(window.__serReady&&Cn&&!got[sp].w){got[sp].w=1;pre(sp,m,g).then(()=>{got[sp].w=2;att(sp)});return}
    mdAttach(sp,m,g);
    MD.st[sp].heapMB=performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null};
  mdQuiet(true);for(const sp in MODELS)wait.push(mdLoad(sp).then(r=>{got[sp]=r;att(sp)},e=>{MD.st[sp].err=String(e&&e.message||e)}));
  Promise.all(wait).then(()=>{mdQuiet(false);window.__serMd=1});
  BUILD.push(async()=>{herds=true;await Promise.race([Promise.all(wait),new Promise(r=>setTimeout(r,MOB?20000:12000))]);for(const sp in MODELS)att(sp)})});
