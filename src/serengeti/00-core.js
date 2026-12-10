/* 塞伦盖蒂草原 · Serengeti — a floating East-African savanna island, lazy-loaded on camera layer 4.
   Built the desert's way: everything is authored in metres inside W (1 unit = 1 m) and drawn at S world units per metre,
   so the ~48 m island sits in the shared orbit camera, its clamps and the sun's shadow frustum exactly as the desert does.
   The sky (the app's shared sky sphere, the desert's cloud-sea dome, its light rig and colour grade) is the desert's,
   ported unchanged, so the same time, weather and wind give the same sky. Every plant, rock and animal is generated here
   in three.js: the animals are signed-distance bodies meshed once at load, skinned to their own bones on the GPU and
   driven by per-species gaits, inverse kinematics on the ground, and an autonomous behaviour model. */
(()=>{
window.__serInit=getX=>init(getX).catch(e=>{window.__serErr=String(e&&e.stack||e)});
/* async so its heaviest parts (the ground's maps, the grass, the trees) are built in tasks of their own: between them
   (await breathe()) the loading screen gets its frames. Nothing that runs between them reaches into a later part */
async function init(getX){
const X=getX(),T=X.T,{Jt,De,Ce,Cn,Ta,Ue,Ct,qt,jt,pi,dc}=X,MOB=!!X.kn;
const V3=T.V3,C3=T.Color,Q4=T.Quat,TAU=Math.PI*2,D2R=Math.PI/180;
/* layer 4: the savanna's own objects; 5: drawn by the main camera only (grass, particles), never in the pond's reflection;
   6: coarse stand-ins drawn only into the shadow map and the pond's mirror; 7: what the pond reflects */
const L4=4,L5=5,L6=6,LR=7;
const S=.3,YAW=-.21;
let sd=20261203;const rnd=()=>{sd|=0;sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rr=(a,b)=>a+(b-a)*rnd(),cl=(x,a,b)=>x<a?a:x>b?b:x;
const ss=(a,b,x)=>{const t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const ease=(k,dt)=>1-Math.exp(-dt*k),mix=(a,b,t)=>a+(b-a)*t;
const wrapA=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a};
const G2=(x,z,cx,cz,rx,rz)=>Math.exp(-(((x-cx)/rx)**2)-(((z-cz)/rz)**2));
const sC=(r,g,b)=>new C3().setRGB(r,g,b,"srgb");
const pick=a=>a[Math.floor(rnd()*a.length)];
/* a seeded generator of its own, so a model's shape does not depend on what was built before it */
const lcg=s=>{let a=s>>>0||1;return()=>{a^=a<<13;a>>>=0;a^=a>>17;a^=a<<5;a>>>=0;return a/4294967296}};

const root=new T.Group();root.visible=false;root.name="serengeti";Jt.add(root);
const W=new T.Group();W.scale.setScalar(S);W.rotation.y=YAW;W.position.y=1.7;root.add(W);
let PAR=false;try{PAR=Cn.extensions.has("KHR_parallel_shader_compile")}catch(_){}
const onSer=o=>o.traverse(c=>{if(c.userData.L5){c.layers.mask=1<<L5;return}if(c.userData.L6){c.layers.mask=(1<<L6)|(1<<LR);return}c.layers.mask=(1<<L4)|(c.userData.refl?1<<LR:0)});
const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
const yieldT=()=>new Promise(r=>setTimeout(r,0));
/* long builds hand the main thread back now and then, so the loading pill keeps moving */
let _yt=performance.now();
const breathe=async()=>{if(performance.now()-_yt>40){await yieldT();_yt=performance.now()}};

/* ---------------- value noise (JS twins of the GLSL below) ---------------- */
const hs2=(x,y)=>{const h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)};
function vn2(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  const a=hs2(ix,iy),b=hs2(ix+1,iy),c=hs2(ix,iy+1),d=hs2(ix+1,iy+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy}
function fbm2(x,y,o){o=o||4;let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*vn2(x,y);n+=a;x=x*2.03+1.7;y=y*2.03+9.2;a*=.5}return s/n}
const hs3=(x,y,z)=>{const h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h)};
function vn3(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let fx=x-ix,fy=y-iy,fz=z-iz;
  fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
  const L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(hs3(ix,iy,iz),hs3(ix+1,iy,iz),fx),L(hs3(ix,iy+1,iz),hs3(ix+1,iy+1,iz),fx),fy),
           L(L(hs3(ix,iy,iz+1),hs3(ix+1,iy,iz+1),fx),L(hs3(ix,iy+1,iz+1),hs3(ix+1,iy+1,iz+1),fx),fy),fz)}
function fbm3(x,y,z,o){o=o||4;let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*vn3(x,y,z);n+=a;x=x*2.01+3.1;y=y*2.01+1.3;z=z*2.01+7.7;a*=.5}return s/n}
const GLSL_NOISE=`
float dh2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float dn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(dh2(i),dh2(i+vec2(1,0)),f.x),mix(dh2(i+vec2(0,1)),dh2(i+vec2(1,1)),f.x),f.y);}
float dfbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*dn2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s/.9375;}
float dh3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float dn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(dh3(i),dh3(i+vec3(1,0,0)),f.x),mix(dh3(i+vec3(0,1,0)),dh3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(dh3(i+vec3(0,0,1)),dh3(i+vec3(1,0,1)),f.x),mix(dh3(i+vec3(0,1,1)),dh3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/* the shared renderer's soft-PCF filter is a fixed 3×3 that ignores shadow.radius; the savanna's own materials take the
   17-tap PCF path instead, which spreads by the radius the scene sets on its sun, so a body's shadow has a penumbra */
const softShadow=fs=>"#ifdef SHADOWMAP_TYPE_PCF_SOFT\n#undef SHADOWMAP_TYPE_PCF_SOFT\n#define SHADOWMAP_TYPE_PCF\n#endif\n"+fs;
const SH_RADIUS=MOB?2:3.2;
/* a height h (metres) applied to the shading normal by its screen derivatives; FD fades a detail out once a pixel spans
   most of its wavelength, so it never shimmers */
const FD_GLSL="\nfloat fd(float px,float wl){return 1.-smoothstep(wl*.12,wl*.3,px);}\n";
const DBUMP="{vec3 sx_=dFdx(-vViewPosition),sy_=dFdy(-vViewPosition),r1_=cross(sy_,normal),r2_=cross(normal,sx_);float det_=dot(sx_,r1_)*faceDirection;"+
  "vec3 gB_=sign(det_)*(dFdx(h)*r1_+dFdy(h)*r2_);if(abs(det_)>1e-12)normal=normalize(abs(det_)*normal-gB_);}";
/* the savanna's multisampling (90-main.js turns it on in the composer while shown): WebGL2 only */
const MSAA=(()=>{try{return Cn&&Cn.capabilities.isWebGL2?Math.min(4,Cn.capabilities.maxSamples||4):0}catch(_){return 0}})();
/* alpha-tested cards: each mip level down averages the cut-out away, so far leaves and grass clumps thin to nothing and what is
   left crawls. Alpha is raised by the mip level the pixel samples (texture size ts), keeping the coverage the full-size
   texture has; with multisampling it is then sharpened to a one-pixel ramp at the cut-off and drawn as sample coverage, so
   the edges are antialiased instead of stair-stepped. Wraps after the material's own onBeforeCompile. */
const coverage=(m,ts)=>{const ob=m.onBeforeCompile;m.alphaToCoverage=!!MSAA;
  m.onBeforeCompile=function(sh,r){if(ob)ob.call(this,sh,r);
    sh.fragmentShader=(MSAA?"#undef OPAQUE\n":"")+sh.fragmentShader.replace("#include <alphatest_fragment>",
      "{vec2 tc_=vMapUv*"+ts.toFixed(1)+",dx_=dFdx(tc_),dy_=dFdy(tc_);float ml_=max(0.,.5*log2(max(dot(dx_,dx_),dot(dy_,dy_))));diffuseColor.a*=1.+ml_*.28;"+
      (MSAA?"diffuseColor.a=clamp((diffuseColor.a-alphaTest)/max(fwidth(diffuseColor.a),1e-4)+.5,0.,1.);if(diffuseColor.a<=0.)discard;}":"if(diffuseColor.a<alphaTest)discard;}"))};
  return m};
const withSoft=(m,key)=>{const ob=m.onBeforeCompile;m.onBeforeCompile=function(sh,r){ob.call(this,sh,r);sh.fragmentShader=softShadow(sh.fragmentShader)};m.customProgramCacheKey=()=>key;return m};
const _v=new V3(),_v2=new V3(),_q=new Q4(),_yAx=new V3(0,1,0),_xAx=new V3(1,0,0),_zAx=new V3(0,0,1);
const toW=(x,y,z)=>W.localToWorld(_v.set(x,y,z)).clone();
const ROOT=()=>(window.CY&&CY.root)||"";
const BUILD=[],QX={};
/* the size in device pixels that s metres at d metres from the eye are drawn at (the lens, its zoom and the drawing buffer
   all count); _dbs is the drawing buffer, refreshed each frame. Levels of detail are picked by it, not by distance */
const _dbs=new T.V2(1280,720);
const dbsNow=()=>{if(Cn)Cn.getDrawingBufferSize(_dbs);return _dbs};
const scrPx=(s,d)=>s/Math.max(d,.1)*De.projectionMatrix.elements[5]*.5*_dbs.y;
/* screen pixels per drawing-buffer pixel: above 1 where the buffer is drawn below the screen's density (a 3x phone at 2x) */
const devK=()=>Cn?Math.max(1,(window.devicePixelRatio||1)/Cn.getPixelRatio()):1;
/* geometries a level of detail swaps out of the scene graph: freed with the rest when the savanna is left */
const XGEO=[];

/* a material's programs are linked before it is first drawn where the GPU can link in parallel; otherwise compiled now */
const warm=(o,rt,cam)=>{const rv=root.visible,prt=Cn.getRenderTarget();root.visible=true;Cn.setRenderTarget(rt===undefined?Ta.readBuffer||null:rt);let p;
  try{p=Cn.compileAsync(o,cam||De,Jt)}catch(_){p=Promise.resolve()}Cn.setRenderTarget(prt);root.visible=rv;
  return Promise.race([p.catch(()=>0),new Promise(r=>setTimeout(r,MOB?9000:6000))])};
/* a caster as the shadow pass draws it: its depth material set up as three's shadow map sets it (the side flipped, the alpha
   test and maps kept), one per kind (dk: the kinds already made) */
const SHSIDE=[1,0,2];
function depthTwin(o,dk){const m=o.material;if(!o.castShadow||!m||Array.isArray(m))return null;let c=o.customDepthMaterial;
  if(!c){if(!T.MDM)return null;const k=[m.side,m.shadowSide,!!m.map,!!m.alphaMap,m.alphaTest>0,o.isInstancedMesh,!!o.isSkinnedMesh,!!o.geometry.morphAttributes.position].join();
    if(dk.has(k))return null;dk.add(k);c=new T.MDM({depthPacking:3201})}
  c.side=m.shadowSide!=null?m.shadowSide:SHSIDE[m.side];c.alphaMap=m.alphaMap;c.alphaTest=m.alphaTest;c.map=m.map;
  const q=Object.create(o);q.material=c;q.children=[];return q}

/* geometry helpers: a merged, indexed geometry from plain arrays */
function geoFrom(P,N,Cc,I,extra){const g=new T.BG();g.setAttribute("position",new T.BA(new Float32Array(P),3));
  if(N)g.setAttribute("normal",new T.BA(new Float32Array(N),3));if(Cc)g.setAttribute("color",new T.BA(new Float32Array(Cc),3));
  if(extra)for(const k in extra)g.setAttribute(k,new T.BA(extra[k].a instanceof Float32Array?extra[k].a:new Float32Array(extra[k].a),extra[k].n));
  if(I)g.setIndex(I.length>65535||P.length/3>65535?new T.BA(new Uint32Array(I),1):new T.BA(new Uint16Array(I),1));
  if(!N)g.computeVertexNormals();g.computeBoundingSphere();return g}
/* append one geometry's arrays (with a per-vertex callback) onto an accumulator */
function acc(){return{P:[],N:[],C:[],I:[],X:{}}}
function accAdd(A,g,m,col,ex){const p=g.attributes.position,n=g.attributes.normal,o=A.P.length/3,nm=new T.M4(),tmp=new V3();
  const M3=m?new T.M4().copy(m):null;if(M3){nm.copy(M3).setPosition(0,0,0).invert().transpose()}
  for(let i=0;i<p.count;i++){tmp.set(p.getX(i),p.getY(i),p.getZ(i));if(M3)tmp.applyMatrix4(M3);A.P.push(tmp.x,tmp.y,tmp.z);
    if(n){tmp.set(n.getX(i),n.getY(i),n.getZ(i));if(M3)tmp.applyMatrix4(nm).normalize();A.N.push(tmp.x,tmp.y,tmp.z)}
    const c=typeof col==="function"?col(i,A.P[A.P.length-3],A.P[A.P.length-2],A.P[A.P.length-1]):col;A.C.push(c[0],c[1],c[2]);
    if(ex)for(const k in ex){const v=typeof ex[k].v==="function"?ex[k].v(i):ex[k].v;(A.X[k]||(A.X[k]={a:[],n:ex[k].n})).a.push(...v)}}
  const ix=g.index;if(ix)for(let i=0;i<ix.count;i++)A.I.push(o+ix.getX(i));else for(let i=0;i<p.count;i++)A.I.push(o+i)}
/* a tapered tube along a polyline (rotation-minimising frames), appended to A; col(i,t) per ring */
function tubeAcc(A,pts,rad,m,col,cap){const n=pts.length,o=A.P.length/3,T0=new V3(),Nn=new V3(),Bn=new V3(),tmp=new V3();
  for(let i=0;i<n;i++){const p=pts[i],tg=new V3().subVectors(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)]).normalize();
    if(i===0){Nn.set(0,1,0);if(Math.abs(tg.y)>.9)Nn.set(1,0,0);Bn.crossVectors(tg,Nn).normalize();Nn.crossVectors(Bn,tg).normalize()}
    else{Bn.crossVectors(tg,Nn).normalize();Nn.crossVectors(Bn,tg).normalize()}
    T0.copy(tg);const r=rad[i],c=col(i,i/(n-1));
    for(let k=0;k<m;k++){const a=k/m*TAU,ca=Math.cos(a),sa=Math.sin(a);tmp.copy(Nn).multiplyScalar(ca).addScaledVector(Bn,sa);
      A.P.push(p.x+tmp.x*r,p.y+tmp.y*r,p.z+tmp.z*r);A.N.push(tmp.x,tmp.y,tmp.z);A.C.push(c[0],c[1],c[2])}}
  for(let i=0;i<n-1;i++)for(let k=0;k<m;k++){const a=o+i*m+k,b=o+i*m+(k+1)%m,c2=a+m,d=b+m;A.I.push(a,b,c2,b,d,c2)}
  if(cap){const e=pts[n-1],ci=A.P.length/3,c=col(n-1,1);A.P.push(e.x,e.y,e.z);A.N.push(T0.x,T0.y,T0.z);A.C.push(c[0],c[1],c[2]);
    for(let k=0;k<m;k++)A.I.push(o+(n-1)*m+k,o+(n-1)*m+(k+1)%m,ci)}}
function accGeo(A){return geoFrom(A.P,A.N.length?A.N:null,A.C,A.I,Object.keys(A.X).length?A.X:null)}
