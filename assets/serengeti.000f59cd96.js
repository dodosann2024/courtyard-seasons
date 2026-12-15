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

/* ---------------- land: rim, pond, kopje, the ground's height field ---------------- */
await breathe();
const AX=24,AZ=19;
/* the island's edge: an ellipse broken into bays and headlands, never a regular disc */
const RIM=new Float32Array(512);
for(let i=0;i<512;i++){const a=i/512*TAU,c=Math.cos(a),s=Math.sin(a),re=1/Math.sqrt(c*c/(AX*AX)+s*s/(AZ*AZ));
  const n=.075*Math.sin(3*a+1.3)+.045*Math.sin(5*a+.2)+.03*Math.sin(9*a+2.4)+.09*(fbm2(c*2.2+5,s*2.2+3,4)-.5);RIM[i]=re*(1+n)}
const rimR=a=>{let u=(a/TAU)%1;if(u<0)u+=1;const f=u*512,i=Math.floor(f),t=f-i;return RIM[i&511]*(1-t)+RIM[(i+1)&511]*t};
const islandF=(x,z)=>Math.hypot(x,z)/rimR(Math.atan2(z,x));
/* the pond: centre front, a lobed outline */
const POND={x:1.2,z:5.6,rx:6.4,rz:4.1,wWet:-.1,wDry:-.46,wy:-.1};
const pondD=(x,z)=>{const dx=(x-POND.x)/POND.rx,dz=(z-POND.z)/POND.rz,a=Math.atan2(dz,dx),r=Math.hypot(dx,dz);
  const rb=1+.13*Math.sin(2*a+.7)+.08*Math.sin(3*a+2.1)+.05*Math.sin(5*a+.4);return(r-rb)*Math.min(POND.rx,POND.rz)*.92};
/* the kopje is a pride rock (15-layout.js, 32-flora.js): one long slab of bedded rock leaving the ground on the east and rising
   west over the plain toward the pond, its tip out over the grass. PR is its frame: the root where the slab leaves the ground,
   its heading d (to the pond) and n across it (toward the default view); prW gives the island x,z of a point s along, u across */
const PR={x:18.5,z:.15,dx:-.966,dz:.259};PR.nx=PR.dz;PR.nz=-PR.dx;
/* the rock stands only a little over the grass: every piece is drawn at PRV of its height, PRL of its length and PRB of its
   breadth (a little broader than the rest, so a lion still lies on the tops) */
const PRV=.4,PRL=.5,PRB=.72;
const prW=(s,u)=>[PR.x+PR.dx*s+PR.nx*u,PR.z+PR.dz*s+PR.nz*u];
/* kopF is its skirt: the low swell the back of the rock sits in and the coarse grit weathered off it, thinning the grass */
const KOP=(([x,z])=>({x,z}))(prW(2.4*PRL,.3*PRB));
const kopF=(x,z)=>ss(.35,.9,G2(x,z,KOP.x,KOP.z,3.3*PRL,2.3*PRL)+.5*G2(x,z,...prW(6.4*PRL,-.4*PRB),1.6*PRL,1.4*PRL));
/* the plain is smooth and broad: long low swells a few tens of metres across, the land rising softly at the back and in two
   easy rises toward the pride rock, nothing shorter than a stride or so to pit it */
function groundRaw(x,z){
  let h=.5*(fbm2(x*.042+3.1,z*.042+7.3,2)-.5)*2+.1*Math.sin(x*.19+z*.08+1.3)*Math.sin(z*.15-x*.05+.4);
  h+=.55*ss(-3,-15,z)*(1-.5*ss(6,18,x));
  h+=.25*G2(x,z,-13.5,-1.5,7,6);
  h+=.3*G2(x,z,6,-6,6.5,5)+.24*PRV*G2(x,z,KOP.x,KOP.z,3.75*PRL,3*PRL);
  const pd=pondD(x,z);
  const bank=POND.wWet+.07;
  if(pd<0)h=bank-1.25*ss(-.15,3.6,-pd)-.12*ss(0,1.2,-pd)+.05*(fbm2(x*.6,z*.6,2)-.5);
  else h=mix(bank,h,ss(0,2.6+.8*fbm2(x*.4,z*.4,2),pd));
  const f=islandF(x,z);h-=.35*ss(.9,1,f);
  return h}
/* the ground is sampled from a cached grid: feet, grass and trees all ask it every frame */
const HG={x0:-27,z0:-22,dx:.2,nx:271,nz:221};HG.a=new Float32Array(HG.nx*HG.nz);
for(let j=0;j<HG.nz;j++)for(let i=0;i<HG.nx;i++)HG.a[j*HG.nx+i]=groundRaw(HG.x0+i*HG.dx,HG.z0+j*HG.dx);
function gH(x,z){let fx=(x-HG.x0)/HG.dx,fz=(z-HG.z0)/HG.dx;fx=cl(fx,0,HG.nx-1.001);fz=cl(fz,0,HG.nz-1.001);
  const i=Math.floor(fx),j=Math.floor(fz),tx=fx-i,tz=fz-j,a=HG.a,k=j*HG.nx+i;
  return(a[k]*(1-tx)+a[k+1]*tx)*(1-tz)+(a[k+HG.nx]*(1-tx)+a[k+HG.nx+1]*tx)*tz}
function gN(x,z,o){const e=.25;return(o||new V3()).set(gH(x-e,z)-gH(x+e,z),2*e,gH(x,z-e)-gH(x,z+e)).normalize()}
const inIsland=(x,z,m)=>islandF(x,z)<1-(m||0)/20;

/* ---------------- the island mesh: top, a stratified cliff, a lobed and terraced underside ---------------- */
const UND=[[-6,-2,7,6,5.5],[7,-5,6,5,6.5],[2,8,5,4,4.2],[-14,4,4.5,4,3.6],[13,6,4,3.5,3.2],[-3,-11,5,4,4.8],[15,-8,3.5,3,2.6]];
function underY(x,z,rho){let y=-2.6-8.5*Math.pow(Math.max(0,1-rho*rho),.75);
  for(const[cx,cz,rx,rz,d]of UND)y-=d*G2(x,z,cx,cz,rx,rz)*(1-.5*rho*rho);
  y+=2.4*(fbm2(x*.16+11,z*.16+4,4)-.5)+.8*(fbm2(x*.5,z*.5,3)-.5);
  /* weathered ledges: the depth snaps toward bands, softened so they read as strata, not stairs */
  const b=1.6,q=Math.floor(y/b)*b,f=(y-q)/b;y=q+b*ss(.35,.65,f)*.82+b*f*.18;
  return y}
/* the sward's sweeps: long bands of gold, straw and soft green some 10-30 m across, warped and leaning along one lie of the
   land, shared by the blades (30-grass.js) and the thatch under them so the two always agree. 0 green .. 1 gold */
const SWEEP_GLSL=`
float sweep(vec2 p){vec2 q=mat2(.94,.34,-.34,.94)*p;float w=dn2(p*.045+1.7);
  return clamp(.5+.62*(dn2(q*vec2(.03,.075)+vec2(1.3,4.1)+w)-.5)+.24*sin(q.x*.13+3.*w),0.,1.);}
`;
/* hoof pits, cell by cell: a cup pressed into the soil with its rim pushed up, about every other cell (p in cells of 14 cm) */
const TER_PIT=`
float terPit(vec2 p){vec2 c=floor(p),f=fract(p);float h=0.,dn=.25+.35*dn2(p*.09+4.1);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),k=c+g;if(dh2(k+3.7)>dn)continue;
    float an=dh2(k+2.1)*6.283,ca=cos(an),sa=sin(an);vec2 d=f-g-vec2(dh2(k),dh2(k+17.3))*.7-.15;d=vec2(ca*d.x+sa*d.y,-sa*d.x+ca*d.y)*vec2(1.,1.55);
    float r=length(d)*(2.6+1.2*dh2(k+9.1));
    h+=-smoothstep(1.,.3,r)*(.5+.5*dh2(k+5.3))+.18*exp(-(r-1.1)*(r-1.1)*10.)*step(.4,dh2(k+8.8));}
  return h;}
`;
let TER=null;
(function buildTerrain(){
  /* the top's rings are spaced along the radius a little finer than its spokes are at the rim, so neither sets a coarser mesh */
  const NA=MOB?200:264,NT=MOB?42:64,NS=MOB?17:24,NU=MOB?12:14,NJ=NT+NS+NU+1;
  const P=new Float32Array(NA*NJ*3),Cc=new Float32Array(NA*NJ*3),K=new Float32Array(NA*NJ*3);
  const soil=sC(.5,.36,.22),soilD=sC(.38,.27,.16),mud=sC(.3,.23,.15),grus=sC(.58,.47,.36),rockD=sC(.33,.3,.27);
  const st=[sC(.66,.4,.24),sC(.52,.31,.19),sC(.74,.55,.36),sC(.45,.27,.17),sC(.6,.45,.31),sC(.37,.25,.17)];
  const c=new C3();
  for(let ia=0;ia<NA;ia++){const a=ia/NA*TAU,ca=Math.cos(a),sa=Math.sin(a),R=rimR(a);
    for(let j=0;j<NJ;j++){let x,y,z,k0=0,k1=0;
      if(j<NT){const u=Math.pow(j/(NT-1),.92)*.985;x=ca*R*u;z=sa*R*u;y=gH(x,z);k0=1;
        const pd=pondD(x,z),kp=kopF(x,z),n=fbm2(x*.5,z*.5,3);
        c.copy(soil).lerp(soilD,n);
        if(pd<1.6){const w=1-ss(-.2,1.6,pd);c.lerp(mud,w);k1=w}
        if(kp>.2){const w=ss(.2,.9,kp);c.lerp(grus,w*.4);c.lerp(rockD,.25*ss(.55,.8,fbm2(x*1.7,z*1.7,3))*w);k0=1-.55*w}
      }else if(j<NT+NS){const t=(j-NT)/(NS-1);
        const top=gH(ca*R*.985,sa*R*.985),bot=Math.min(top-2.4,underY(ca*R,sa*R,1)+.4);
        y=mix(top,bot,t<.2?(t/.2)*.09:.09+(t-.2)/.8*.91);
        /* the lip rounds over the dark soil and its roots, then a near-vertical wall of beds: the hard ones stand out as
           ledges with a shadowed undercut below, the soft ones between are weathered back, and rain has cut gullies down it,
           some 1-3 m apart, deepest a little under the lip and blurring out toward the underside */
        const n=fbm2(a*6,y*.9,3),bp=y/1.1+n*1.2+11,bi=Math.floor(bp),bf=bp-bi,hard=fbm2(bi*1.7+a*2.1,3.3,2)>.47?1:0,dw=ss(.08,.2,t);
        const led=hard*(ss(0,.18,bf)*(1-ss(.45,.75,bf)))*.32*dw,und=hard*ss(.75,.95,bf)*dw;
        const gl=ss(.5,.78,fbm2(ca*9+3.1,sa*9+7.7,3)+.12*Math.sin(y*1.3+a*5))*ss(.1,.35,t)*(1-.5*ss(.7,1,t));
        const lip=ss(0,.28,t),rr2=R*(.985+.025*Math.sin(Math.min(1,t*3.2)*Math.PI*.5)-.035*ss(.5,1,t)+.02*Math.sin(t*9+a*3)*(1-lip*.3))+led-.55*gl-.12*(1-hard)*dw;
        x=ca*rr2;z=sa*rr2;
        const b=st[Math.abs(bi)%st.length];c.copy(b).multiplyScalar((.85+.3*n)*(1-.32*gl)*(1-.3*und)*(1+.1*led/.32));
        if(t<.12)c.lerp(soilD,.6*(1-ss(.06,.12,t)));if(t<.06)c.lerp(sC(.2,.14,.09),.5);
      }else{const t=(j-NT-NS)/NU,rho=1-t;x=ca*R*rho*.97;z=sa*R*rho*.97;y=underY(x,z,rho);
        /* knuckles of harder rock hang below the soft beds, a metre or two across, so the underside never draws a clean bowl */
        const kn=ss(.6,.85,fbm2(x*.3+5.3,z*.3+9.1,3))*ss(.05,.35,t);y-=1.5*kn;
        const n=fbm2(x*.3+a,y*.8,3),b=st[Math.abs(Math.floor(y/1.1+n*1.4+11))%st.length];c.copy(b).multiplyScalar((.62+.3*n)*(1-.18*kn));
      }
      if(j>=NT){/* overhangs and weathered pockets, pushed along the outward direction */
        const n=fbm3(x*.22,y*.35,z*.22,3)-.5+.45*(fbm3(x*.55+7,y*.7,z*.55+3,2)-.5)*ss(NT+2,NT+6,j),rad=j<NT+NS?.9:1.6;x+=ca*n*rad;z+=sa*n*rad;y+=(j>=NT+NS?n*.8:0)}
      const o=(ia*NJ+j)*3;P[o]=x;P[o+1]=y;P[o+2]=z;Cc[o]=c.r;Cc[o+1]=c.g;Cc[o+2]=c.b;K[(ia*NJ+j)*3]=k0;K[(ia*NJ+j)*3+1]=k1;K[(ia*NJ+j)*3+2]=j<NT?0:j<NT+NS?1:2}}
  const I=[];for(let ia=0;ia<NA;ia++){const ib=(ia+1)%NA;for(let j=0;j<NJ-1;j++){const a=ia*NJ+j,b=ib*NJ+j;I.push(a,b,a+1,b,b+1,a+1)}}
  const g=geoFrom(P,null,Cc,I,{aK:{a:K,n:3}});
  /* the shared centre points (top and bottom) take one averaged normal */
  const N=g.attributes.normal;[0,NJ-1].forEach(j=>{const s=new V3();for(let ia=0;ia<NA;ia++)s.add(_v.fromBufferAttribute(N,ia*NJ+j));s.normalize();for(let ia=0;ia<NA;ia++)N.setXYZ(ia*NJ+j,s.x,s.y,s.z)});
  /* drawn, the top's inner rings take every second spoke (every fourth near the centre), so no triangle there is much finer
     than at the rim, and so does the underside, which only a camera below the island sees; a ring is stitched to the finer
     one outside it by a fan, and the normals stay those of the full grid */
  {const stp=j=>{const u=Math.pow(j/(NT-1),.92)*.985;return j>=NT+NS?2:j>=NT-1?1:u<.28?4:u<.58?2:1},D=[];
    for(let j=0;j<NJ-1;j++){const s=stp(j),t=stp(j+1);
      for(let ia=0;ia<NA;ia+=s){const A=ia*NJ+j,B=((ia+s)%NA)*NJ+j;
        if(s===t){D.push(A,B,A+1,B,B+1,A+1);continue}
        if(s<t){const Mi=((ia+s)%NA)*NJ+j,Bo=((ia+t)%NA)*NJ+j+1;if(ia%t)continue;D.push(A,Mi,A+1,Mi,Bo,A+1,Mi,((ia+t)%NA)*NJ+j,Bo);continue}
        const Mi=((ia+t)%NA)*NJ+j+1;D.push(A,B,Mi,A,Mi,A+1,B,B+1,Mi)}}
    g.setIndex(D)}
  /* the shadow map and the mirror get the top alone at half the rings and spokes: the cliff and underside never reach
     either, and at their resolution the finer mesh draws the same */
  const J=[];for(let j=0;j<NT-1;j+=2)J.push(j);J.push(NT-1,NT);
  const Ic=[];for(let ia=0;ia<NA;ia+=2){const ib=(ia+2)%NA;for(let k=0;k<J.length-1;k++){const a=ia*NJ+J[k],b=ib*NJ+J[k],a1=ia*NJ+J[k+1],b1=ib*NJ+J[k+1];Ic.push(a,b,a1,b,b1,a1)}}
  const gc=new T.BG();for(const k in g.attributes)gc.setAttribute(k,g.attributes[k]);gc.setIndex(Ic);gc.computeBoundingSphere();
  TER={g,gc,NA,NJ,NT}})();
const terU={uCam:{value:new V3(0,30,60)},uWet:{value:0},uGreen:{value:.5},uT:{value:0},uWL:{value:POND.wWet},uGM:{value:null},uGM2:{value:null},
  /* the pride rock's shade on the ground and the grass round its foot (32-flora.js), over its raster's rectangle */
  uRA:{value:null},uRAb:{value:new T.V4(0,0,0,0)},
  /* the pride rock's sandstone photographs (32-flora.js loads them), also laid on the cliff and underside */
  uHasT:{value:0},uTs:{value:null},uNs:{value:null},uRs:{value:null}};
const terM=new T.MSM({vertexColors:true,roughness:.96,metalness:0});
terM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,terU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec3 aK;varying vec3 vK;varying vec3 vWp,vON,vAX,vAY,vAZ;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvK=aK;vWp=position;vON=normal;vAX=normalize(normalMatrix*vec3(1.,0.,0.));vAY=normalize(normalMatrix*vec3(0.,1.,0.));vAZ=normalize(normalMatrix*vec3(0.,0.,1.));");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uWet,uGreen,uWL;uniform vec3 uCam;uniform sampler2D uGM,uGM2,uRA,uTs,uNs,uRs;uniform vec4 uRAb;uniform float uHasT,uWS,uGT,uWT;uniform vec2 uWD;varying vec3 vK;varying vec3 vWp,vON,vAX,vAY,vAZ;"+GLSL_NOISE+FD_GLSL+TER_PIT+SWEEP_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      float n=dfbm(vWp.xz*.7),n2=dn2(vWp.xz*3.1);
      vec4 gm=texture2D(uGM,(vWp.xz+vec2(27.,22.))*vec2(1./54.,1./44.));float tr=gm.r*(1.-step(.5,vK.z)),lt=gm.g,br=gm.b*(1.-step(.5,vK.z));
      /* under the tufts: a low thatch of the same blades (their base and tip colours for the season), streaked along two
         lies of the grass, so the field reads as one sward; a few patches of bare earth stay open */
      float gS=clamp(-.06+1.08*uGreen-(sweep(vWp.xz)-.5)*.85+(n-.5)*.08,0.,1.),fw=length(fwidth(vWp.xz));
      vec3 thB=mix(vec3(.15,.1,.03),vec3(.034,.062,.017),gS),thT=mix(vec3(.6,.45,.17),mix(vec3(.135,.215,.062),vec3(.115,.25,.045),smoothstep(.8,1.,uGreen)),gS);
      float th=.5*dn2(vWp.xz*vec2(38.,6.))+.5*dn2(vWp.zx*vec2(38.,6.)+3.);th=mix(.5,th,1.-smoothstep(.02,.09,fw));
      vec4 gm2=texture2D(uGM2,(vWp.xz+vec2(27.,22.))*vec2(1./54.,1./44.));float tq=1.-step(.5,vK.z),bare=gm2.r*tq,brn=gm2.g*tq,dug=gm2.b*tq;
      /* seen from afar the floor between the tufts is their shaded lower blades, not lit straw; the phone's near tufts are
         too sparse to hide a floor that changes at 8 m, so there it is mostly the far one throughout */
      float far=max(smoothstep(8.,16.,distance(vWp,uCam)),${MOB?".8":"0."});
      /* kept a shade under the tufts so the floor never shows through as spots, but varied as a sward is: drifts of paler
         straw and greener hollows a few metres across, a green-olive cast at a metre, and a fine mottle */
      float pz=dfbm(vWp.xz*.17+3.),pz2=dn2(vWp.xz*.85+1.7);
      vec3 fc=mix(thB,thT,.24+.1*smoothstep(.45,.78,pz))*mix(vec3(.95,1.04,.95),vec3(1.05,.99,.92),smoothstep(.3,.72,pz2))*(.92+.1*dn2(vWp.xz*2.6+.4));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(thB,thT,.12+.34*th),fc,far)*vec3(1.1,.97,.82)*(1.-.12*far),vK.x*(1.-bare*mix(1.,.5,far))*(1.-vK.y)*mix(.55+.2*n,.92,far)*(1.-.85*tr)*(1.-.9*br)*(1.-.92*brn)*(1.-dug));
      diffuseColor.rgb*=mix(.86+.28*n2+.2*(n-.5),.95+.1*n2,vK.x*(1.-tr));
      {vec2 q=vWp.xz,wd=normalize(uWD+vec2(1e-4,0.));float gu=(dn2(q*.09-uWD*uGT*.9)*1.25+dn2(q*.31+uWD*uGT*.4)*.35)*(.45+.75*min(uWS,1.));
       float wv=smoothstep(.15,1.,sin(dot(q,wd)*.42-uWT*1.9+2.2*dn2(q*.05))),wb=clamp(.55*wv+.45*smoothstep(.35,1.3,gu)-.32,0.,1.)*vK.x*(1.-vK.y)*(1.-tr)*smoothstep(6.,30.,distance(vWp,uCam));
       float lu=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lu)*vec3(1.08,1.06,.96)*1.1,wb*.32)*(1.+.16*wb);}
      if(uRAb.z>0.){vec2 rq=(vWp.xz-uRAb.xy)/uRAb.zw;if(rq.x>0.&&rq.y>0.&&rq.x<1.&&rq.y<1.)diffuseColor.rgb*=mix(1.,texture2D(uRA,rq).r,.9);}
      /* the soil itself: red laterite in drifts, darker humus, a scatter of pale grit and pebbles */
      float tp=1.-step(.5,vK.z),lat=smoothstep(.5,.78,dfbm(vWp.xz*.085+2.)),hum=smoothstep(.55,.8,dfbm(vWp.xz*.19+9.));
      float pb=smoothstep(.7,.8,dn2(vWp.xz*13.))*fd(fw,.08);
      diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.16,.88,.72),vec3(.72,.7,.66),hum*(1.-lat)),tp*.55*max(lat,hum));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.34,.27),tp*pb*.4*(1.-vK.y)*(.3+.3*bare)*vK.x);
      /* the soil at hoof scale: grains of quartz sand and crumbs of dry clod; flecks of straw and fallen leaves and pods, most
         under the crowns; packed smooth and darker along the game trails, and trodden into hoof pits on them and on the mud */
      {float g1=dn2(vWp.xz*95.),g2=dn2(vWp.xz*260.+3.),cd=smoothstep(.72,.82,dn2(vWp.xz*24.+7.));
       diffuseColor.rgb*=mix(1.,(1.+(.24*(g1-.5)+.18*(g2-.5))*fd(fw,.01)*(1.-.6*tr))*(1.+.16*cd*fd(fw,.04)*(1.-tr)),tp);
       diffuseColor.rgb*=mix(1.,.78,tr*tp*(1.-.6*vK.y));
       /* the clay apron washed off a mound: redder, crusted and runnelled */
       diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.9,.76)*(.92+.16*smoothstep(.4,.6,dn2(vWp.xz*18.))),br*tp);
       /* a bare patch: the thatch thins out raggedly into a crust of pale silt, cracked and grained */
       {float lu=dot(diffuseColor.rgb,vec3(.3,.55,.15));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(lu)*vec3(1.1,1.,.84),.55)*(1.05+.14*(g1-.5))*(1.-.12*smoothstep(.85,.95,dn2(vWp.xz*vec2(31.,4.)+g1))),bare*tp*.7);}
       /* burnt ground: grey-black ash over the soil, the charred stubble of the tufts, and green shoots coming up through it,
          thickest toward the middle where the fire passed first */
       if(brn>.01){float ash=.6*dn2(vWp.xz*2.3+3.)+.4*dn2(vWp.xz*11.+2.*dn2(vWp.xz*1.7)),stb=smoothstep(.7,.85,dn2(vWp.xz*vec2(40.,5.)+ash*3.))*fd(fw,.03);
         vec3 ac=mix(vec3(.026,.024,.021),vec3(.075,.071,.065),smoothstep(.3,.95,ash))*(.85+.3*g1);
         ac=mix(ac,diffuseColor.rgb*.55,smoothstep(.8,.4,brn)*.7);
         ac=mix(ac,vec3(.012,.01,.008),stb*.8);
         float sh=smoothstep(.6,.78,dn2(vWp.xz*34.+7.))*fd(fw,.04)*smoothstep(.2,.8,brn),sh2=smoothstep(.66,.82,dn2(vWp.xz*13.+1.))*fd(fw,.1);
         ac=mix(ac,mix(vec3(.035,.075,.012),vec3(.06,.11,.02),g2)*(.8+.4*uGreen),max(sh,sh2*.4*brn)*(.5+.4*uGreen));
         diffuseColor.rgb=mix(diffuseColor.rgb,ac,smoothstep(0.,.45,brn));}
       /* soil the burrowers threw out: loose, darker and redder, in clods */
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.22,.13)*(.75+.45*smoothstep(.5,.7,dn2(vWp.xz*16.))),dug*.85);
       vec2 q=mat2(.8,.6,-.6,.8)*vWp.xz,q2=mat2(.3,-.95,.95,.3)*vWp.xz;
       float st=max(smoothstep(.82,.9,dn2(q*vec2(150.,7.))),smoothstep(.84,.92,dn2(q2*vec2(130.,6.)+5.)))*fd(fw,.012),lf=smoothstep(.75,.85,dn2(vWp.xz*34.+11.))*fd(fw,.03);
       float L=(.2+.8*lt)*(1.-.75*tr)*tp*(1.-.85*vK.y);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.26,.14)*(.8+.4*g1),st*L*.6);
       diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.09,.055,.025),vec3(.24,.15,.06),dn2(vWp.xz*9.)),lf*L*(.25+.6*lt));
       float pw=tp*max(vK.y*(1.-smoothstep(.12,.55,vWp.y-uWL)),.5*tr);
       if(pw>.01){float hp=terPit(vWp.xz*7.)*fd(fw,.05);diffuseColor.rgb*=1.+pw*(hp<0.?.32*hp:.1*hp);
         diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45,pw*smoothstep(-.3,-.7,hp)*(1.-smoothstep(.0,.1,vWp.y-uWL)));}}
      /* the cliff and underside: thin beds of sandstone and ash, joints running down them, darker seeps under the ledges */
      float cf=step(.5,vK.z),sy=vWp.y*4.2+dn2(vWp.xz*.35)*2.2,bd=dn2(vec2(sy,.37)),bd2=dn2(vec2(sy*3.1,5.1));
      float ang=atan(vWp.z,vWp.x),jc=ang*38.+dn2(vec2(ang*9.,vWp.y*.3))*1.2,jt=smoothstep(.45,.5,abs(fract(jc)-.5))*step(.8,dn2(vec2(floor(jc),floor(sy*.5))))*fd(length(fwidth(vWp)),.9);
      float seep=smoothstep(.55,.85,dn2(vec2(ang*9.,vWp.y*.12+3.)))*(1.-smoothstep(-1.,1.,fract(sy*.25)*2.-1.));
      diffuseColor.rgb*=mix(1.,(.66+.6*bd)*(.88+.24*bd2)*(1.-.3*jt)*(1.-.35*seep),cf);
      /* the photographed sandstone on the wall, at two scales so its pattern never repeats round the island: grain, pits
         and fractures near, blocks and weathered faces from afar, all in the strata's own colours */
      vec3 tNc=vec3(0.,1.,0.);float tRc=.96;
      if(cf>.5&&uHasT>.5){vec3 on=normalize(vON),bw=pow(abs(on),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 sg=sign(on+1e-4),p=vWp;
        vec2 uX=vec2(p.z*sg.x,-p.y)/3.,uZ=vec2(-p.x*sg.z,-p.y)/3.,uY=vec2(p.x*sg.y,p.z)/3.;
        vec3 cs=texture2D(uTs,uX).rgb*bw.x+texture2D(uTs,uZ).rgb*bw.z+texture2D(uTs,uY).rgb*bw.y;
        float lm=dot(texture2D(uTs,uX*.27+.31).rgb*bw.x+texture2D(uTs,uZ*.27+.53).rgb*bw.z+texture2D(uTs,uY*.27+.17).rgb*bw.y,vec3(.2126,.7152,.0722))/.1124;
        vec3 rx=texture2D(uRs,uX).rgb*bw.x+texture2D(uRs,uZ).rgb*bw.z+texture2D(uRs,uY).rgb*bw.y;
        float ls=dot(cs,vec3(.2126,.7152,.0722))/.1124;vec3 ds=mix(vec3(ls),cs/vec3(.216,.09,.03),.22);
        diffuseColor.rgb*=clamp(ds,.2,2.4)*mix(1.,clamp(lm,.4,1.8),.55)*mix(1.,rx.r,.6);tRc=rx.g;
        vec3 nX=texture2D(uNs,uX).xyz*2.-1.,nZ=texture2D(uNs,uZ).xyz*2.-1.,nY=texture2D(uNs,uY).xyz*2.-1.;
        nX.x*=sg.x;nZ.x*=-sg.z;nY.x*=sg.y;nX.xy*=1.4;nZ.xy*=1.4;nY.xy*=1.4;
        nX=vec3(nX.xy+on.zy,abs(nX.z)*on.x);nY=vec3(nY.xy+on.xz,abs(nY.z)*on.y);nZ=vec3(nZ.xy+on.xy,abs(nZ.z)*on.z);
        tNc=normalize(nX.zyx*bw.x+nY.xzy*bw.y+nZ.xyz*bw.z);}
      /* the pond's margin: wet and dark just above the waterline, cracked pale mud higher up in the dry season */
      float above=vWp.y-uWL,wetB=vK.y*(1.-smoothstep(.02,.35,above));
      float crack=smoothstep(.42,.5,abs(fract(dn2(vWp.xz*1.6)*6.)-.5))*vK.y*smoothstep(.05,.3,above)*(1.-uWet);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55,clamp(wetB+uWet*.25*vK.x,0.,1.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.19,.11),vK.y*smoothstep(.1,.5,above)*(1.-uWet)*.6);
      diffuseColor.rgb*=1.-.35*crack;`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {vec3 p=vWp;float px=length(fwidth(vWp)),h;
       if(vK.z<.5){float pb=smoothstep(.6,.92,dn2(p.xz*13.));h=(dn2(p.xz*6.)-.5)*.012*fd(px,.16)+pb*pb*.005*fd(px,.08)+(dn2(p.xz*41.)-.5)*.0035*fd(px,.025);h*=(1.-.8*vK.y*(1.-smoothstep(.0,.3,p.y-uWL)))*(.25+.75*vK.x);
       float tr=texture2D(uGM,(p.xz+vec2(27.,22.))*vec2(1./54.,1./44.)).r;
       h+=(dn2(p.xz*95.)-.5)*.0016*fd(px,.01)*(1.-.6*tr)+smoothstep(.72,.82,dn2(p.xz*24.+7.))*.005*fd(px,.04)*(1.-tr)+(dn2(p.xz*11.+2.)-.5)*.008*fd(px,.08)*(.5+tr);
       float pw=max(vK.y*(1.-smoothstep(.12,.55,p.y-uWL)),.5*tr);if(pw>.01)h+=terPit(p.xz*7.)*.022*pw*fd(px,.05);}
       else{float ang=atan(p.z,p.x),sy=p.y*4.2+dn2(p.xz*.35)*2.2;
         h=(dn2(vec2(sy,.37))-.5)*.07*fd(px,.24)+(dn2(vec2(sy*3.1,5.1))-.5)*.025*fd(px,.08)
          +(dn2(vec2(ang*160.,p.y*2.))-.5)*.012*fd(px,.06);
         if(uHasT>.5)normal=normalize(mat3(vAX,vAY,vAZ)*tNc);}
       vec3 sx=dFdx(-vViewPosition),sy2=dFdy(-vViewPosition),r1=cross(sy2,normal),r2=cross(normal,sx);float det=dot(sx,r1)*faceDirection;
       vec3 gB=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);if(abs(det)>1e-12)normal=normalize(abs(det)*normal-gB);}`)
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.45,vK.y*(1.-smoothstep(.02,.3,vWp.y-uWL)));roughnessFactor=mix(roughnessFactor,1.,tr*.6);roughnessFactor=mix(roughnessFactor,clamp(tRc+.05,.8,1.),cf);")};
withSoft(terM,"serTerS");
const terMesh=new T.Mesh(TER.g,terM);terMesh.receiveShadow=true;terMesh.userData.L5=1;W.add(terMesh);
const terProxy=new T.Mesh(TER.gc,terM);terProxy.receiveShadow=terProxy.castShadow=true;terProxy.userData.L6=1;W.add(terProxy);

/* ---------------- where things stand (island metres; +x right, +z toward the default view) ----------------
   ~65% open grass, ~15% open woodland on the left, ~10% water, ~10% the rocky kopje on the right. */
const TREES=[
  {k:"acacia",x:-14.2,z:-1.2,h:7.4,r:6.4,s:3},
  {k:"acacia",x:-8.4,z:-9.6,h:5.6,r:4.4,s:5},
  {k:"acacia",x:-18.6,z:6.8,h:4.8,r:3.6,s:7},
  {k:"acacia",x:4.6,z:-13.4,h:4.2,r:3.2,s:9},
  {k:"acacia",x:-11.5,z:9.4,h:3.2,r:2.4,s:13},
  {k:"baobab",x:12.6,z:-10.8,h:9.6,r:5.2,s:21}];
const SHRUBS=[[-16.5,-6.5,1.2],[-10.5,-3.2,.9],[-6.6,-13.2,1.1],[-19.2,1.4,.8],[-3.2,-15.8,.8],[9.4,-6.2,.9],[16.6,-6.8,.8],[18.8,6.4,.7],[-13.6,13.2,.9],[7.6,12.6,.6],[-21,-3,.7],[1.5,-9.5,.6],
  /* bushes rooted round the pride rock's foot, clear of the way up its back */
  ...[[2,-4.1,.58],[6.3,-3.3,.5],[-1.9,-3.1,.5],[3.4,4.6,.45],[-1.1,4.3,.42]].map(([s,u,r])=>[...prW(s,u),r])];
/* the termite mound [x,z,height,kind]: one tall standing mound with its chimneys (kind 0) */
const TERMITE=[[-4.6,-6.4,2.1,0]];
/* a wildebeest the lions killed a season ago, picked clean and bleaching: [x,z,yaw] */
const CARCASS=[.6,-4.7,.7];
/* last season's fires: [x,z,radius] of the burnt ground; none this year, so the plain stands as one unbroken sward */
const BURNS=[];
/* burrows [x,z,yaw]: none, their dark mouths read as holes in the plain */
const BURROWS=[];
/* lone granite boulders out on the plain, the size of a hut: [x,z,rx,ry,rz,yaw,crown,lift] (crown flattens the top above that
   height in the boulder's own radii, lift sets one onto another). The first NKOP are the kopje's corestones round the pride
   rock, laid in its frame (s along, u across, in metres, prW): a pile on the far side that the sheeted slab juts out of, a
   stone balanced on the pile's crown and another stacked on its neighbour, one split down a joint, the wedge under the
   overhang the slab rests on (in the leaning pillar's place: the pillar keeps its footprint but is not drawn), a flat-topped one by the nose and one in front of the ledge;
   none on the lions' ways up (the slab's tail at s 0, the ledge's root) or by their beds */
const NKOP=10;
const BOULD=[...[[1.5,-2.85,1.6,1.3,1.35,.3,0,0],[3.45,-2.6,1.1,.95,1,1.1,.55,0],[1.85,-2.85,.55,.48,.5,2,0,1],[-.75,-2.4,.8,.66,.75,.6,0,0],
  [3,-.4,.9,1.05,.85,.9,0,0],[5.4,-2,.75,.6,.65,2.4,0,0],[3.55,-2.65,.6,.5,.55,.5,0,1],[2.75,3.5,.55,.42,.5,1.7,.3,0],
  [4.6,-3.45,.7,.58,.62,.2,0,0],[.1,-3.75,.75,.58,.66,1.3,0,0]].map(([s,u,...b])=>[...prW(s,u),...b]),
  [-20.6,-8.6,1.7,1.35,1.45,.4],[6.4,-16.2,1.3,1.05,1.15,2.2]];
/* the blocks split down a joint into two halves with a crevice between: {index:[angle of the joint in the block's frame, gap]} */
const KSPLIT={3:[.5,.08]};
/* the pride rock, in its frame (PR, 10-terrain.js), laid out at full size and scaled by PRV, PRL and PRB: s metres along its heading, u across, a turned from the heading toward n.
   slab: a bedded plate whose top climbs from the ground to h metres over its length l, l0..l1 wide, t0..t1 thick; its
   underside lies in the ground up to the fraction c0 of its length and sweeps up under the overhang by c1; lip turns its
   tip up. The main slab is the promontory the male stands out on; the low one beside it toward the view is the lioness's
   ledge. blk: a block of the same rock l long, w wide, h high, tipped by tl; the three big ones are the mass the slab
   springs from, the small ones fell off its edges. pil: the leaning pillar under the overhang, from its foot to the slab */
const PRS=[
  {k:"slab",s:0,u:0,a:0,l:9.4,h:4.7,l0:3.8,l1:3,t0:1.7,t1:.48,c0:.36,c1:.56,lip:.22,sd:1},
  {k:"slab",s:1.3,u:2.7,a:.22,l:5,h:1.85,l0:2.9,l1:2.6,t0:1.1,t1:.5,c0:.5,c1:.74,lip:.08,sd:2},
  {k:"blk",s:1.8,u:-2.45,a:.3,l:3.2,w:2.3,h:2.5,tl:.08,sd:3},{k:"blk",s:4.1,u:-2.05,a:-.25,l:2.3,w:1.9,h:2.1,tl:-.1,sd:4},
  {k:"blk",s:-.5,u:-2.1,a:.7,l:1.7,w:1.4,h:1.25,tl:.15,sd:5},
  {k:"pil",s:6.9,u:-.55,s1:5.3,u1:-.25,w:1,d:1.2,sd:6},
  {k:"blk",s:7.6,u:3.2,a:.9,l:1.15,w:.85,h:.62,tl:.32,sd:7},{k:"blk",s:7.3,u:-2.35,a:2.1,l:.95,w:.7,h:.55,tl:-.28,sd:8},
  {k:"blk",s:5.6,u:4.1,a:.4,l:.75,w:.6,h:.42,tl:.2,sd:9},{k:"blk",s:9.2,u:-2.6,a:1.7,l:.62,w:.5,h:.36,tl:-.35,sd:10},
  {k:"blk",s:-.7,u:3.2,a:2.6,l:.8,w:.65,h:.45,tl:.25,sd:11},
  /* slabs fallen from the nose and the flank, lying tilted at the foot */
  {k:"blk",s:10.9,u:.9,a:1.25,l:1.9,w:1.3,h:.5,tl:.22,sd:12},{k:"blk",s:9.7,u:2.7,a:.45,l:1.4,w:1,h:.38,tl:-.26,sd:13}];
for(const p of PRS){for(const k of["s","l","s1"])if(p[k]!=null)p[k]*=PRL;for(const k of["u","l0","l1","w","d","u1"])if(p[k]!=null)p[k]*=PRB;
  for(const k of["h","t0","t1","lip"])if(p[k]!=null)p[k]*=PRV;if(p.tl!=null)p.tl*=PRV/PRL}
/* a piece's heading, and its point at fraction t along it, in island x,z */
const prH=p=>{const c=Math.cos(p.a||0),s=Math.sin(p.a||0);return[PR.dx*c+PR.nx*s,PR.dz*c+PR.nz*s]};
const prAt=(p,t,u)=>{const[o0,o1]=prW(p.s,p.u),[hx,hz]=prH(p),L=p.l||0;return[o0+hx*L*t+hz*(u||0),o1+hz*L*t-hx*(u||0)]};
/* a slab's top at fraction t along it: up from the ground at its root, easing level over its last fifth where the lions lie,
   the lip turned up */
const prTop=(p,t)=>gH(...prW(p.s,p.u))+.1+p.h*(1-Math.pow(1-Math.min(1,t/.8),1.7))+p.lip*ss(.92,1,t);
/* where each piece meets the ground, as boulder-like ellipses [x,z,rx,ry,rz,yaw] */
const PRF=PRS.map(p=>{const[hx,hz]=prH(p),yaw=Math.atan2(-hz,hx);
  if(p.k==="slab"){const[x,z]=prAt(p,p.c0*.5,0);return[x,z,p.l*p.c0*.55,p.h,p.l0*.48,yaw]}
  if(p.k==="pil"){const[x,z]=prW(p.s,p.u);return[x,z,p.d*.55,1,p.w*.55,yaw]}
  const[x,z]=prW(p.s,p.u);return[x,z,p.l*.5,p.h,p.w*.5,yaw]});
/* inside a boulder's or the pride rock's footprint (m: metres of margin, negative to let grass and shrubs crowd its foot) */
const inBould=(x,z,m)=>BOULD.concat(PRF).some(([bx,bz,rx,,rz,yaw])=>{const dx=x-bx,dz=z-bz,c=Math.cos(yaw),s=Math.sin(yaw),u=dx*c-dz*s,v=dx*s+dz*c;
  return(u/(rx+m))**2+(v/(rz+m))**2<1});
const TREE_EXCL=[...TREES.map(t=>[t.x,t.z,t.k==="baobab"?2.4:.5]),...TERMITE.map(([x,z,r,k])=>[x,z,r*(k===1?.85:.6)]),[CARCASS[0],CARCASS[1],.9],...BURROWS.map(([x,z])=>[x,z,.55]),...BOULD.slice(NKOP).map(b=>[b[0],b[1],Math.max(b[2],b[4])*.72])];
/* where the lions rest, head up the rock the way it points: the male up on the promontory's top, the lioness below him on the
   low ledge; each body, head to tail, lies a hand's breadth or more inside the stone's edges, and each bed is far enough in for
   a lion's walking room (.55 m), so it gets up and walks off by the way it came rather than stopping at an edge; and a third
   place halfway up the slab */
const LION_BEDS=[[PRS[0],.625,.1,-.2],[PRS[1],.45,.2,-.1],[PRS[0],.5,0,0]].map(([p,t,u,d])=>{const[hx,hz]=prH(p);return[...prAt(p,t,u),Math.atan2(hx,hz)+d]});

/* ---------------- the ground's own wear: game trails, leaf litter ----------------
   The game trails are the paths the herds have beaten from where they graze to the water: a strip of bare, packed soil a
   hoof or two wide, braided where two lines of animals have worn side by side, widening as the trails converge on the
   shore. The litter is what falls under a crown: leaves, pods, twigs. Both are painted once into a ground mask (GM, r: trail,
   g: litter) that the terrain shader reads, and the grass is planted round the trails (30-grass.js). */
const TRAILS=[
  [[2.6,-6.4],[2.1,-3.4],[1.4,-1.1],[1.5,1.7]],
  [[-7.4,3.2],[-6.1,4.3],[-4.8,5.1]],
  [[-11.4,-5.8],[-8.6,-3.6],[-5.6,-1.6],[-3.2,.6],[-1.6,2.3]],
  [[12.2,3.3],[10.2,4.2],[8.3,5]],
  [[8.2,-9.6],[6.4,-5.6],[4.8,-1.8],[3.4,1.7]]];
/* each trail as a dense polyline, wandering a little between its control points, with its width at each point */
const TRL=TRAILS.map((C,ti)=>{const P=[],r=lcg(ti*97+5);
  const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  for(let i=0;i<C.length-1;i++){const p0=C[Math.max(0,i-1)],p1=C[i],p2=C[i+1],p3=C[Math.min(C.length-1,i+2)],n=Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/.35);
    for(let k=0;k<n;k++){const t=k/n;P.push([cr(p0[0],p1[0],p2[0],p3[0],t),cr(p0[1],p1[1],p2[1],p3[1],t)])}}
  P.push(C[C.length-1].slice());
  for(let i=1;i<P.length-1;i++){const w=Math.sin(i*.9+ti)*.09+(r()-.5)*.06;const dx=P[i+1][0]-P[i-1][0],dz=P[i+1][1]-P[i-1][1],l=Math.hypot(dx,dz)||1;P[i][0]+=-dz/l*w;P[i][1]+=dx/l*w}
  return P.map((p,i)=>[p[0],p[1],.2+.16*ss(P.length*.45,P.length-1,i)+.05*Math.sin(i*1.7+ti)])});
/* wear here, 0 (untrodden) .. 1 (the packed middle of a trail); a second, fainter line runs beside the first where it braids */
function trailF(x,z){let best=0;
  for(let ti=0;ti<TRL.length;ti++){const P=TRL[ti];
    for(let i=0;i<P.length-1;i++){const[ax,az,aw]=P[i],[bx,bz,bw]=P[i+1],ux=bx-ax,uz=bz-az,L2=ux*ux+uz*uz;
      if(Math.abs(x-ax)>2&&Math.abs(x-bx)>2)continue;if(Math.abs(z-az)>2&&Math.abs(z-bz)>2)continue;
      const t=cl(((x-ax)*ux+(z-az)*uz)/L2,0,1),px=ax+ux*t-x,pz=az+uz*t-z,d=Math.hypot(px,pz),w=mix(aw,bw,t),L=Math.sqrt(L2);
      let f=ss(w,w*.35,d);
      const side=((x-ax)*-uz+(z-az)*ux)/L,br=ss(.35,.75,Math.sin((i+t)*.55+ti*2.1)*.5+.5);
      f=Math.max(f,.55*br*ss(w*.7,w*.2,Math.abs(side-(w+.16))));
      if(f>best)best=f}}
  return best}
await breathe();
const GM=(()=>{const NX=MOB?320:512,NZ=Math.round(NX*44/54),cv=document.createElement("canvas");cv.width=NX;cv.height=NZ;
  const cx=cv.getContext("2d"),img=cx.createImageData(NX,NZ),a=img.data;
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=-27+(i+.5)/NX*54,z=-22+(j+.5)/NZ*44,o=(j*NX+i)*4;
    a[o]=Math.round(255*.5*trailF(x,z)*(.82+.18*fbm2(x*1.3,z*1.3,2)));
    let lt=0;for(const t of TREES){const d=Math.hypot(x-t.x,z-t.z);lt=Math.max(lt,ss(t.r*1.05,t.r*.25,d)*(t.k==="baobab"?.7:1))}
    for(const[sx,sz,s]of SHRUBS){const d=Math.hypot(x-sx,z-sz);lt=Math.max(lt,.75*ss(s*1.4,s*.3,d))}
    a[o+1]=Math.round(255*lt*(.7+.3*fbm2(x*.9+4,z*.9,2)));
    /* the bare ring round a termite mound: the clay washed off it smothers the grass, and the termites eat what grows there */
    let br=0;for(const[mx,mz,h,k]of TERMITE){const d=Math.hypot(x-mx,z-mz)*(1+.18*(fbm2(x*1.7+mx,z*1.7,2)-.5)),R=h*(k===1?1.35:k===2?1.1:.95)*.6;br=Math.max(br,ss(R*1.25,R*.55,d))}
    {const d=Math.hypot(x-CARCASS[0],z-CARCASS[1]);br=Math.max(br,.5*ss(1.3,.5,d))}
    a[o+2]=Math.round(255*br);a[o+3]=255}
  cx.putImageData(img,0,0);const t=new T.CTex(cv);t.flipY=false;t.needsUpdate=true;terU.uGM.value=t;
  /* the mask as the CPU reads it back (grass, pebbles, prints): bilinear, 0..1 */
  const at=(x,z,c)=>{const fx=cl((x+27)/54*NX-.5,0,NX-1.001),fz=cl((z+22)/44*NZ-.5,0,NZ-1.001),i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,o=(j*NX+i)*4+c;
    return((a[o]*(1-tx)+a[o+4]*tx)*(1-tz)+(a[o+NX*4]*(1-tx)+a[o+NX*4+4]*tx)*tz)/255};
  return{NX,NZ,a,t,at,cv,cx}})();
/* the second mask: r the plain's bare patches (none: the sward is unbroken), g last season's burns, b the soil dug out of the
   burrows. The grass, the pebbles and the prints read it too, so what the shader shows is where it really is */
function burnF(x,z){let b=0;for(const[bx,bz,r]of BURNS){const d=Math.hypot(x-bx,z-bz)*(1+.6*(fbm2(x*.55+bx,z*.55,3)-.5)+.15*(fbm2(x*2.2,z*2.2+bz,2)-.5));b=Math.max(b,ss(r,r*.55,d))}return b}
function dugF(x,z){let b=0;for(const[bx,bz,yaw]of BURROWS){const c=Math.cos(yaw),s=Math.sin(yaw),dx=x-bx,dz=z-bz,u=dx*c+dz*s,v=-dx*s+dz*c;
    b=Math.max(b,ss(.95,.35,Math.hypot((u-.55)*.85,v*1.25))*(.75+.5*fbm2(x*3,z*3,2)),ss(.5,.25,Math.hypot(u,v)))}return Math.min(1,b)}
await breathe();
const GM2=(()=>{const NX=GM.NX,NZ=GM.NZ,cv=document.createElement("canvas");cv.width=NX;cv.height=NZ;
  const cx=cv.getContext("2d"),img=cx.createImageData(NX,NZ),a=img.data;
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=-27+(i+.5)/NX*54,z=-22+(j+.5)/NZ*44,o=(j*NX+i)*4;
    a[o]=0;a[o+1]=Math.round(255*burnF(x,z));a[o+2]=Math.round(255*dugF(x,z));a[o+3]=255}
  cx.putImageData(img,0,0);const t=new T.CTex(cv);t.flipY=false;t.needsUpdate=true;terU.uGM2.value=t;
  const at=(x,z,c)=>{const fx=cl((x+27)/54*NX-.5,0,NX-1.001),fz=cl((z+22)/44*NZ-.5,0,NZ-1.001),i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,o=(j*NX+i)*4+c;
    return((a[o]*(1-tx)+a[o+4]*tx)*(1-tz)+(a[o+NX*4]*(1-tx)+a[o+NX*4+4]*tx)*tz)/255};
  return{a,t,at}})();

/* ---------------- sky: the desert's sky, unchanged ----------------
   The shared sky sphere (clouds, sun, moon, stars) follows the camera, lowered so its horizon lies on the cloud sea's horizon;
   the cloud-sea dome, the light presets, the weather smoothing, the colour grade and the sun shafts are the desert's own
   (src/desert.js, "sun", "sky", "colour grade", "time of day", "weather" and applyLighting), carried over line for line so the
   two scenes give the same sky for the same time, weather and wind. Only what has no place on a grassland is left out:
   dust storms, snow, hail and the sand mirage. */
await breathe();
const SUN={azL:157*D2R,lazL:148*D2R,el:15*D2R};
const sunAzW=()=>SUN.azL+YAW;
function loadTex(rel,k=0){
  return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{if(!img.naturalWidth)return img.onerror();const t=new T.CTex(img);t.colorSpace="srgb";t.wrapS=t.wrapT=1000;t.anisotropy=MOB?4:8;t.needsUpdate=true;res(t)};
    img.onerror=()=>k<4?setTimeout(()=>loadTex(rel,k+1).then(res,rej),1500<<k):rej(0);img.src=ROOT()+rel+(k?"?r="+k:"")})}
const SKY_TILE=Math.PI*.5,SKY_HOR=-16*D2R,VD_DROP=200*Math.tan(-SKY_HOR);
const skyU={map:{value:null},uYaw0:{value:168*D2R},uTile:{value:SKY_TILE},uVspan:{value:SKY_TILE*(576/1024)},uHor:{value:SKY_HOR},
  uSkyK:{value:1.45},uSunDir:{value:new V3()},uSunVis:{value:1},uExpo:{value:1},uCon:{value:1.08},
  uK:{value:new T.V4(1,0,0,0)},uMoonW:{value:new V3(0,.3,-1)},uMoonL:{value:1},uT:{value:0},
  uCov:{value:0},uDark:{value:0},uHg:{value:0},uDust:{value:0},uDustC:{value:new C3("#c09a6c")},uRain:{value:0},uShaft:{value:0},
  uBolt:{value:0},uBoltA:{value:0},uIc:{value:0},uIcA:{value:0},uBoltS:{value:0},uBoltE:{value:0},uRb:{value:0},uRbDir:{value:new V3(0,-1,0)},
  uVdSun:{value:new V3(0,1,0)},top:jt.top,bot:jt.bot,uGlowC:jt.uGlowC,uGlowA:jt.uGlowA,uSunDisk:jt.uSunDisk};
const skyM=new T.SM({uniforms:skyU,side:1,depthWrite:false,depthTest:true,fog:false,toneMapped:false,transparent:true,premultipliedAlpha:true,
  vertexShader:`varying vec3 vDir;void main(){vec4 w=modelMatrix*vec4(position,1.);vDir=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D map;uniform float uYaw0,uTile,uVspan,uHor,uSkyK,uSunVis,uExpo,uCon,uMoonL,uT,uCov,uDark,uHg,uDust,uRain,uShaft,uBolt,uBoltA,uIc,uIcA,uBoltS,uBoltE,uRb,uGlowA;
    uniform vec4 uK;uniform vec3 uSunDir,uMoonW,uDustC,uRbDir,uVdSun,top,bot,uGlowC,uSunDisk;varying vec3 vDir;
    float mir(float u){float m=mod(u,2.);return 1.-abs(m-1.);}
    float h1(float n){return fract(sin(n*127.1)*43758.5453);}
    float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h1(i.x+i.y*57.),b=h1(i.x+1.+i.y*57.),c=h1(i.x+(i.y+1.)*57.),d=h1(i.x+1.+(i.y+1.)*57.);
      return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
    vec3 invACES(vec3 y){
      const mat3 AIn=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));
      const mat3 AOut=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));
      vec3 t=inverse(AOut)*clamp(y,0.,.97);
      vec3 a=.983729*t-1.,b=.432951*t-.0245786,c=.238081*t+.000090537;
      vec3 v=(-b-sqrt(max(b*b-4.*a*c,0.)))/(2.*a);
      return max(inverse(AIn)*v,0.)*(.6/uExpo);}
    vec3 hue(float t){return clamp(abs(fract(t+vec3(0.,2.,1.)/3.)*6.-3.)-1.,0.,1.);}
    float gYaw,gYaw2,gWy;
    float n1Y(float k,float o){return mix(n1(gYaw*k+o),n1(gYaw2*k+o+31.7),gWy);}
    float n2Y(float k,float o,float y){return mix(n2(vec2(gYaw*k+o,y)),n2(vec2(gYaw2*k+o+31.7,y)),gWy);}
    vec3 ramp(float l,vec3 a,vec3 b,vec3 c){return mix(mix(a,b,smoothstep(.18,.58,l)),c,smoothstep(.58,.95,l));}
    vec3 vdHz(vec3 d){vec3 dd=normalize(vec3(d.x,.012,d.z));float t=pow(.0688,.6);vec3 c=mix(bot,top,t);
      vec3 hd=normalize(vec3(dd.x,0.,dd.z)),hs=normalize(vec3(uVdSun.x,0.,uVdSun.z)+1e-5);float hz=pow(max(dot(hd,hs)*.5+.5,0.),3.);
      c=mix(c,uGlowC,uGlowA*clamp((.3+.7*hz)*exp(-abs(dd.y-uVdSun.y+.04)*3.2),0.,1.)*.9);
      float ang=acos(clamp(dot(dd,uVdSun),-1.,1.));return c+uSunDisk*(exp(-ang*12.)*.45+exp(-ang*4.)*.12)*uSunVis;}
    void main(){
      vec3 d=normalize(vDir);
      float el=asin(clamp(d.y,-1.,1.)),yaw=atan(d.x,d.z);
      gYaw=yaw;gYaw2=yaw<0.?yaw+6.2831853:yaw;gWy=smoothstep(2.4,3.1,abs(yaw));
      float dy=uYaw0-yaw;dy=dy-6.2831853*floor((dy+3.1415927)/6.2831853);
      float uRaw=.5+dy/uTile,u=mir(uRaw),u2=mir(uRaw+.5);
      float seamW=smoothstep(0.,.22,min(fract(uRaw),1.-fract(uRaw)));
      float de=el-uHor;de*=de>0.?uSkyK:1.;
      float ft=.4-de/uVspan;
      float ftc=ft<0.?.2*(1.-1./(1.-2.5*ft)):ft;
      float v=1.-mir(ftc);
      vec3 col=mix(texture2D(map,vec2(u2,v)).rgb,texture2D(map,vec2(u,v)).rgb,seamW);
      vec3 zen=vec3(.31,.28,.5);
      col=mix(col,mix(col,zen,.6),smoothstep(0.,-.35,ft));col=mix(col,zen,smoothstep(-.3,-.9,ft));
      col=clamp((col-.45)*uCon+.45,0.,1.);
      float l=dot(col,vec3(.3,.55,.15));
      float g=max(dot(d,uSunDir),0.);
      vec2 hd=normalize(d.xz+1e-5),hsd=normalize(uSunDir.xz+1e-5);float az=max(dot(hd,hsd),0.);
      float band=exp(-pow((el-uHor-.02)/.07,2.))*pow(az,6.);
      vec3 cS=col;
      {cS=mix(vec3(l),cS,.82);cS=mix(cS*vec3(.9,.88,1.1),cS,smoothstep(.25,.75,l));
       cS+=vec3(1.,.66,.34)*(pow(g,400.)*.1+pow(g,3000.)*.3)*uSunVis+vec3(1.,.62,.32)*band*.16*uSunVis;
       cS=mix(cS,cS*vec3(1.05,.97,.9),pow(az,3.)*.45);}
      vec3 cR=mix(ramp(l,vec3(.36,.36,.56),vec3(.9,.66,.68),vec3(1.,.88,.8)),col*vec3(1.,.9,1.06),.4);
      cR+=vec3(1.,.72,.62)*(pow(g,400.)*.1+band*.14)*uSunVis;cR=mix(cR,cR*vec3(1.06,.96,.94),pow(az,3.)*.4);
      vec3 cD=ramp(l,vec3(.34,.42,.6),vec3(.78,.83,.92),vec3(1.04,1.03,1.));
      cD=mix(cD,cD*vec3(1.02,1.01,.97),pow(az,2.)*.3)+vec3(1.,.97,.9)*pow(g,30.)*.12*uSunVis;
      vec2 hm=normalize(uMoonW.xz+1e-5);float am=max(dot(hd,hm),0.);
      vec3 cN=ramp(l,vec3(.012,.018,.04),vec3(.08,.105,.2),vec3(.3,.36,.5))*(.55+.45*uMoonL)*(1.+.7*pow(am,4.)*uMoonL);
      cN+=vec3(.35,.4,.55)*exp(-pow((el-uHor-.015)/.05,2.))*pow(am,10.)*.35*uMoonL;
      col=cS*uK.x+cD*uK.y+cN*uK.z+cR*uK.w;
      float lc=dot(col,vec3(.3,.55,.15));
      col=mix(col,vec3(lc)*vec3(.95,.97,1.03),.6*uCov);
      float cs=smoothstep(.35,.75,n2Y(2.6,uT*.004,ft*3.1+uT*.002));
      col*=(1.-.45*uDark)*(1.-.32*uCov*cs)*mix(vec3(1.),vec3(.78,.9,.82),uHg);
      {float da=yaw-uBoltA,di=yaw-uIcA;da=da-6.2831853*floor((da+3.1415927)/6.2831853);di=di-6.2831853*floor((di+3.1415927)/6.2831853);
       col+=vec3(.78,.83,1.)*(uBolt*exp(-da*da*18.)+uIc*exp(-di*di*7.)*(.5+.5*n2Y(9.,0.,ft*6.)))*(.25+.9*l)*smoothstep(-1.2,-.05,ft);}
      vec3 lin=invACES(pow(max(col,0.),vec3(2.2)));
      vec3 hz=vdHz(d);
      lin=mix(lin,hz,smoothstep(uHor-.13,uHor+.004,el)*(.55+.3*uCov));
      lin=mix(lin,uDustC*(.85+.3*smoothstep(-.6,0.,ft)),uDust*(.55+.42*smoothstep(uHor-.5,uHor,el)));
      float a=1.-smoothstep(uHor+.002,uHor+.05,el);
      vec3 rgb=lin*a;
      if(uShaft>.003){float sh=smoothstep(.45,.8,n1Y(7.,uT*.006))*smoothstep(.3,.7,n1Y(2.3,5.-uT*.003));
        float vs=.65+.35*n2Y(140.,0.,el*7.+uT*.8);
        float top0=uHor+.2+.06*n1Y(11.,0.);
        float s=sh*vs*smoothstep(top0,top0-.07,el)*smoothstep(uHor-.06,uHor+.03,el)*uShaft*.55;
        vec3 sc=mix(hz,hz*vec3(.62,.65,.7),.8);rgb=sc*s+rgb*(1.-s);a=s+a*(1.-s);}
      if(uBolt>.01){float da=yaw-uBoltA;da=da-6.2831853*floor((da+3.1415927)/6.2831853);
        float e0=uHor+.13,e1=uBoltE,k=clamp((e0-el)/(e0-e1),0.,1.);
        float x=(n1(el*42.+uBoltS)-.5)*.05+(n1(el*130.+uBoltS*3.)-.5)*.016+(n1(el*9.+uBoltS*7.)-.5)*.06;
        float bw=abs(da-x),core=exp(-bw*bw/.000006),glw=exp(-bw*bw/.0005)*.35;
        float xb=x+(k-.35)*.09*step(.35,k)*(h1(uBoltS)-.5)*2.;float bb=abs(da-xb),br=exp(-bb*bb/.0000025)*step(.35,k)*step(k,.8)*.6;
        float on=step(e1,el)*step(el,e0)*(1.-smoothstep(.85,1.,k)*.4);
        vec3 bc=vec3(.85,.9,1.)*(core*2.2+glw+br*1.5)*on*uBolt;rgb+=bc;a=max(a,clamp(core+br,0.,1.)*on*uBolt);}
      if(uRb>.003){float r=acos(clamp(dot(d,uRbDir),-1.,1.))*57.29578;
        float p=clamp((r-40.4)/2.2,0.,1.),pm=exp(-pow((r-41.5)/1.1,2.));
        float s2=clamp((53.-r)/3.,0.,1.),sm=exp(-pow((r-51.5)/1.7,2.))*.35;
        vec3 rc=mix(vec3(.8),hue(.78*(1.-p)),.72)*pm+mix(vec3(.8),hue(.78*(1.-s2)),.6)*sm*.6;
        rc*=.5+.5*smoothstep(.25,.7,n2Y(4.,uT*.003,el*3.));
        float inside=smoothstep(41.,36.,r)*.06,alex=smoothstep(42.5,44.,r)*smoothstep(50.5,49.,r)*.05;
        vec3 sky=a>.5?lin:hz;
        rgb+=(rc*.17+sky*(inside-alex))*uRb*smoothstep(-1.25,-.7,el);}
      gl_FragColor=vec4(rgb,a);}`});
const skyDome=new T.Mesh(new T.Sphere(150,64,40),skyM);skyDome.renderOrder=-200;skyDome.frustumCulled=false;skyDome.userData.refl=1;root.add(skyDome);
let SKYTEX="procedural";
(()=>{const w=256,h=144,c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  x.fillStyle="#5f6886";x.fillRect(0,0,w,h);
  for(let i=0;i<520;i++){const v=Math.sqrt(r()),y=h*(.04+.96*v),rad=(3+22*v*v)*(.6+.8*r()),px=r()*w;
    for(const dx of [0,-w,w]){x.save();x.translate(px+dx,y);x.scale(1.9,1);const g=x.createRadialGradient(0,-rad*.35,0,0,0,rad);
      g.addColorStop(0,"rgba(250,246,240,.95)");g.addColorStop(.5,"rgba(214,214,224,.6)");g.addColorStop(1,"rgba(120,130,160,0)");
      x.fillStyle=g;x.beginPath();x.arc(0,0,rad,0,6.2832);x.fill();x.restore()}}
  const t=new T.CTex(c);t.generateMipmaps=false;t.minFilter=t.magFilter=1006;t.wrapS=t.wrapT=1001;skyU.map.value=t})();
const skyLoad=()=>{if(SKYTEX==="photo"||SKYTEX==="loading")return;SKYTEX="loading";
  loadTex("assets/tex/sky_cloudsea_pano.jpg").then(t=>{t.colorSpace="";t.generateMipmaps=false;t.minFilter=1006;t.magFilter=1006;t.wrapS=t.wrapT=1001;t.needsUpdate=true;skyU.map.value=t;SKYTEX="photo"})
    .catch(()=>{SKYTEX="procedural"})};
skyLoad();addEventListener("online",skyLoad);document.addEventListener("visibilitychange",()=>{if(!document.hidden)skyLoad()});
let _appSky;
function appSkyMesh(){if(_appSky!==undefined)return _appSky;_appSky=X.vd||null;if(_appSky)return _appSky;
  Jt.traverse(o=>{if(!_appSky&&o.isMesh&&o.material&&o.material.uniforms&&o.material.uniforms.uMoonVis&&o.material.uniforms.top)_appSky=o});return _appSky}

const gradeM=new T.SM({uniforms:{tDiffuse:{value:null},uCon:{value:.08},uSat:{value:1.06},uLift:{value:.012},uVig:{value:.26},uRay:{value:.32},uAsp:{value:1},uTint:{value:new V3(1.02,1,.97)},uSun:{value:new T.V2(.8,.7)},uSunOn:{value:1},uSplit:{value:0},uBH:{value:0}},
  depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uSat,uLift,uVig,uRay,uAsp,uCon,uSunOn,uSplit,uBH;uniform vec3 uTint;uniform vec2 uSun;varying vec2 vUv;
  void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
   if(uRay*uSunOn>.001){
    const int NS=${MOB?10:18};vec2 d=(uSun-vUv)/float(NS)*.7;
    vec2 dq=vUv-uSun;dq.x*=uAsp;float ang=atan(dq.y,dq.x);float j=.5+.25*sin(ang*7.+length(dq)*5.)+.25*sin(ang*13.-1.7);
    vec2 p=vUv+d*j;vec3 acc=vec3(0.);float w=1.,ws=0.;
    for(int i=0;i<NS;i++){vec2 o=d*.35;vec3 s=(texture2D(tDiffuse,p).rgb*2.+texture2D(tDiffuse,p+vec2(o.y,-o.x)).rgb+texture2D(tDiffuse,p-vec2(o.y,-o.x)).rgb)*.25;
     vec2 qs=p-uSun;qs.x*=uAsp;float l=dot(s,vec3(.3,.55,.15));acc+=s*smoothstep(.5,1.5,l)*(.35+.65*exp(-dot(qs,qs)*7.))*w;ws+=w;w*=.94;p+=d;}
    c+=acc/ws*uRay*uSunOn*.6*vec3(1.,.82,.6)*exp(-dot(dq,dq)*1.6);}
   c=max(c,0.);c=.18*pow(c/.18+1e-5,vec3(1.+uCon));float L=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(L),c,uSat);c*=uTint;
   /* golden hour: warm highlights over cool shade; blue hour: the land sinks into the cold after-glow, the sky keeps its light */
   c*=mix(vec3(1.),mix(vec3(.93,.97,1.08),vec3(1.05,1.,.92),smoothstep(.03,.45,L)),uSplit);
   c=mix(c,c*mix(vec3(.8,.9,1.2),vec3(.95,.97,1.04),smoothstep(.05,.6,L)),uBH);c+=uLift*vec3(1.,.95,.9)/(1.+L*6.);
   vec2 q=vUv-.5;q.x*=uAsp;c*=1.-uVig*dot(q,q)*1.4;gl_FragColor=vec4(c,1.);}`});
const gradeQ=new T.Mesh(new T.Plane(2,2),gradeM);gradeQ.frustumCulled=false;const gradeC=new T.OC(-1,1,1,-1,0,1);
const grade={enabled:false,needsSwap:true,clear:false,renderToScreen:false,setSize(){},dispose(){},render(r,w,rd){gradeM.uniforms.tDiffuse.value=rd.texture;r.setRenderTarget(this.renderToScreen?null:w);r.render(gradeQ,gradeC)}};
Ta.insertPass(grade,Ta.passes.length-1);
const bloom=Ta.passes.find(p=>p&&p.strength!=null&&p.threshold!=null&&p.radius!=null)||null;

/* ---------------- time of day ---------------- */
const WNS={v:.35};
const st={t:0,ts:1,wn:.35,night:0,day:0,phase:"sunset",tod:null,lock:false,hour:null,gl:0};
const UPD=[];
function nightRaw(){const n=qt.night||0;return(Ct.night||Ct.mode==="full"||Ct.mode==="crescent"||Ct.mode==="half")?Math.max(n,.92):n}
function phaseNow(){
  if(st.tod)return st.tod;
  if(nightRaw()>.5)return"night";
  if(Ct.mode==="sunrise")return"sunrise";
  if(Ct.mode==="manual")return"day";
  if(Ct.mode==="follow"){const D=new Date(),h=D.getHours()+D.getMinutes()/60;if(h>=4.5&&h<9)return"sunrise";if(h>=9&&h<16)return"day"}
  return"sunset"}
/* in "follow" the light moves on with the clock instead of stepping between presets: the hour sets the blend directly,
   so the sun climbs, the dusk glow builds and the night comes on continuously through the day */
function clockLK(h){const o={sunset:0,sunrise:0,day:0,night:0};
  const add=(k,v)=>{o[k]+=v};
  if(h<4.8||h>=20.2)add("night",1);
  else if(h<6.2){const t=ss(4.8,6.2,h);add("night",1-t);add("sunrise",t)}
  else if(h<8.6){const t=ss(6.6,8.6,h);add("sunrise",1-t);add("day",t)}
  else if(h<16)add("day",1);
  else if(h<18.4){const t=ss(16,18.4,h);add("day",1-t);add("sunset",t)}
  else{const t=ss(18.9,20.2,h);add("sunset",1-t);add("night",t)}
  return o}
const LIT={
  sunset:{el:15,az:0,sel:2.1,col:"#ffb469",I:3.05,sky:"#8c86c8",gnd:"#c08a62",hI:.5,exp:1,con:.09,sat:1.07,ray:.44,vig:.26,tint:[1.02,1,.96],lift:.012,top:"#5a64b0",bot:"#f2a986",glow:"#ff7438"},
  sunrise:{el:13,az:-68,sel:2.1,col:"#ffc79a",I:2.85,sky:"#9ea2da",gnd:"#c99c84",hI:.58,exp:1,con:.08,sat:1.05,ray:.4,vig:.25,tint:[1,.99,1.02],lift:.014,top:"#6478c0",bot:"#f6bcae",glow:"#ff9a7c"},
  day:{el:36,az:-45,sel:33,col:"#ffe8c8",I:2.9,sky:"#b4cdea",gnd:"#d8b483",hI:.88,exp:1,con:.06,sat:1.05,ray:.16,vig:.2,tint:[1,1,1],lift:.008,top:"#2e6cd0",bot:"#b4cfee",glow:"#ffd9b0"},
  night:{el:21,az:0,sel:2.1,col:"#abc9f0",I:1.6,sky:"#22346a",gnd:"#12141c",hI:.15,exp:.7,con:.14,sat:.86,ray:0,vig:.33,tint:[.86,.93,1.12],lift:.004,top:"#0b1534",bot:"#28355a",glow:"#000000"}};
const _c1=new C3(),_c2=new C3(),_c3=new C3();
let LK={sunset:1,sunrise:0,day:0,night:0};
function blendL(k){let s=0;for(const p in LK)s+=LK[p]*LIT[p][k];return s}
function blendC(k,out){out.setRGB(0,0,0);for(const p in LK){if(LK[p]>0){_c2.set(LIT[p][k]);out.r+=_c2.r*LK[p];out.g+=_c2.g*LK[p];out.b+=_c2.b*LK[p]}}return out}
const moonAzL=98*D2R;
let _shMask=null,_shR=null,_shT=null;

/* ---------------- weather ----------------
   晴 clear (scattered/towering/cirrus), 阴 overcast, 雾 morning mist, 雨 rain (light/moderate/heavy/thunderstorm). The long
   rains come in the wet season; a shower soaks the grass, swells the pond and leaves the air washed and a rainbow behind. */
/* the late dry season's dust in the air, 0..1, set by the season pass */
let SEADU=0;
const WX={fog:0,fb:0,fa:0,clr:0,nb:3,rain:0,ovc:0,dark:0,wet:0,after:0,shel:0,flash:0,bolt:0,boltA:0,boltS:0,boltE:0,bAge:9,icF:0,icA:0,ic:4,rb:0,shaft:0,sunK:1};
const FOGLV=[0,.55,.8,1];
const WXT={sun:[0,0,0],cloud:[.86,.25,.2],lrain:[.42,.22,.55],mrain:[.62,.4,.7],hrain:[.86,.62,.9],storm:[.95,.8,1]};
function wxUpdate(dt){
  const w=Ct.weather,k=dt>0?1-Math.exp(-dt*.4):1,TT=WXT[w]||WXT.sun;
  const rT={lrain:.32,mrain:.62,hrain:1,storm:1}[w]||0;
  WX.rain+=(rT-WX.rain)*k;WX.ovc+=(TT[0]-WX.ovc)*k;WX.dark+=(TT[1]-WX.dark)*k;
  WX.shaft+=(Math.max(TT[2]*(rT>0?1:0),w==="cloud"?.25:0)-WX.shaft)*k;
  if(dt<=0)WX.wet=WX.rain>.05?1:WX.wet;
  else if(WX.rain>.02)WX.wet=Math.min(1,WX.wet+dt*WX.rain*.045);
  else WX.wet=Math.max(0,WX.wet-dt*.0042*(.35+.9*(1-st.night)*(1-WX.ovc))*(.6+st.wn));
  WX.after=WX.rain>.2?1:Math.max(0,WX.after-dt/240);
  WX.shel=(w==="storm"||w==="hrain")&&WX.rain>.6?1:WX.rain<.45?0:WX.shel;
  const sunUp=(1-LK.night)*(1-ss(.62,.86,WX.ovc));
  WX.rb+=(cl(Math.max(WX.rain*3,WX.after>.88?(WX.after-.88)/.12:0),0,1)*sunUp*(.55+.45*(LK.sunset+LK.sunrise))-WX.rb)*(dt>0?1-Math.exp(-dt*.25):1);
  {const fT=w==="fog"?FOGLV[Ct.fogLv||2]:0,ph=st.phase,bT=ph==="night"?0:ph==="sunset"?.4:ph==="sunrise"?.6:.8;
   WX.fog+=(fT-WX.fog)*(dt>0?1-Math.exp(-dt*(fT>WX.fog?.1:.22)):1);
   if(dt>0){const r=bT>WX.fb?(ph==="day"?.016:.011):.02;WX.fb+=cl(bT-WX.fb,-r*dt,r*dt)}else if(!WX.fbI){WX.fb=bT;WX.fbI=1}
   WX.fa=WX.fog*(1-ss(.15,.85,WX.fb));
   const su=(1-LK.night)*(LK.sunrise+LK.day);WX.clr=WX.fog*su*ss(.08,.3,WX.fb)*(1-ss(.62,.85,WX.fb))}
  WX.sunK=(1-.72*WX.ovc)*(1-.62*WX.fa);
  if(w==="storm"&&WX.rain>.5){WX.nb-=dt;if(WX.nb<0){WX.nb=rr(7,18);strike(rr(.3,1))}}else WX.nb=rr(2,5);
  WX.bAge+=dt;const b=WX.bAge;
  WX.bolt=b<.6?Math.max(0,1-b/.6)*(b<.07||(b>.14&&b<.2)||(b>.3&&b<.34)?1:.25):0;
  if(w==="storm"&&WX.rain>.5){WX.ic-=dt;if(WX.ic<0){WX.ic=rr(2.5,8);WX.icF=1;WX.icA=rr(-Math.PI,Math.PI)}}
  WX.icF=Math.max(0,WX.icF-dt*3.5);
  WX.flash=Math.max(WX.bolt,WX.icF*.35*(.6+.4*Math.sin(st.t*61)));
  st.wn=Math.max(st.wn,w==="storm"?.35+.45*WX.rain:0)}
function strike(far){WX.bAge=0;WX.boltA=wrapA(Math.atan2(-De.matrixWorld.elements[8],-De.matrixWorld.elements[10])+(rnd()<.5?-1:1)*rr(.3,.7));
  WX.boltS=rr(0,100);WX.boltE=SKY_HOR-mix(.12,.02,far);if(typeof thunder==="function")thunder(far)}

const LMASK=(1<<L4)|(1<<L5),SHMASK=(1<<L4)|(1<<L6);
/* the savanna's arrival (90-main.js): 0 as it is shown, eased to 1 once nothing covers it */
const REV={k:1,t0:0,o:0,d:0,cam:false};
function applyLighting(dt){
  const ph=phaseNow();st.phase=ph;
  const fol=Ct.mode==="follow"&&!st.tod&&nightRaw()<=.5;
  if(fol||st.hour!=null){const D=new Date(),h=st.hour!=null?st.hour:D.getHours()+D.getMinutes()/60+D.getSeconds()/3600,o=clockLK(h),k=dt>0?ease(1.6,dt):1;for(const p in LK)LK[p]+=(o[p]-LK[p])*k}
  else{const k=dt>0?ease(1.6,dt):1;for(const p in LK)LK[p]+=((p===ph?1:0)-LK[p])*k}
  st.night=LK.night;st.day=LK.day;
  if(Ct.mode==="night"){Ct.mode="full";Ct.night=true}
  if(!(st.lock&&dt===0))wxUpdate(dt);
  const el=blendL("el")*D2R,nk=LK.night,ao=blendL("az")*D2R;
  const gl=ss(.02,.6,WX.rain)*(1-.15*nk),gd=(c,k,dk)=>{const L=c.r*.2126+c.g*.7152+c.b*.0722;c.r+=(L-c.r)*k;c.g+=(L-c.g)*k;c.b+=(L-c.b)*k;return c.multiplyScalar(1-dk)};st.gl=gl;
  const a=nk>.5?moonAzL+YAW:SUN.lazL+YAW+ao;
  const d=new V3(Math.cos(el)*Math.sin(a),Math.sin(el),Math.cos(el)*Math.cos(a));st.lightDir=d;
  /* the shadow box leans east so the kopje's tors and the pride on their ledges fall inside it with the woodland */
  if(pi){if(!_shT){const c=pi.shadow.camera;_shT={t:pi.target?pi.target.position.clone():null,b:[c.left,c.right,c.top,c.bottom,c.near,c.far]}}
    pi.position.copy(d).multiplyScalar(40).add(_v.set(2,-1,0));if(pi.target){pi.target.position.set(2,-1,0);pi.target.updateMatrixWorld()}
    blendC("col",pi.color);pi.color.lerp(_c1.set("#dfe4ee"),.5*WX.ovc).lerp(_c1.set("#f1ece4"),.55*WX.fa).lerp(_c1.set("#ffc27a"),.4*WX.clr);
    pi.intensity=blendL("I")*WX.sunK*(1-.4*gl*(1-.5*nk))+WX.flash*2.4;pi.castShadow=true;
    const sc=pi.shadow.camera;if(sc.right!==16){Object.assign(sc,{left:-16,right:16,top:16,bottom:-16,near:1,far:90});sc.updateProjectionMatrix()}
    if(_shR==null)_shR=pi.shadow.radius;pi.shadow.radius=SH_RADIUS;pi.shadow.bias=-.0004;pi.shadow.normalBias=.025;pi.layers.enable(L4);pi.layers.enable(LR);
    if(pi.shadow.camera.layers.mask!==SHMASK){if(_shMask==null)_shMask=pi.shadow.camera.layers.mask;pi.shadow.camera.layers.mask=SHMASK}}
  if(dc){blendC("sky",dc.color);dc.color.lerp(_c1.set("#a4acb8").multiplyScalar(1-.9*nk),.6*WX.ovc).lerp(_c1.set("#d6dade").multiplyScalar(1-.85*nk),.6*WX.fa);
    if(dc.groundColor)blendC("gnd",dc.groundColor);
    gd(dc.color,.4*gl,0);dc.intensity=blendL("hI")*(1+.2*WX.ovc+.55*WX.fa)*(1-.35*WX.dark)*(1-.36*gl*(1+.5*nk))+WX.flash*1.6;dc.layers.enable(L4);dc.layers.enable(LR)}
  if(Cn){Cn.toneMappingExposure=blendL("exp")*(1+.1*WX.ovc)*(1-.22*gl*(1+.5*nk));Cn.shadowMap.enabled=true;if(!(dt>0))Cn.shadowMap.needsUpdate=true}
  const as=appSkyMesh();
  if(as){as.layers.enable(L4);as.layers.enable(LR);as.visible=true;as.position.set(De.position.x,De.position.y-VD_DROP,De.position.z)}
  const sunVis=(1-nk)*(1-ss(.45,.85,WX.ovc));
  if(jt){const sa=sunAzW()+ao,se=blendL("sel")*D2R;jt.sunDir.value.set(Math.cos(se)*Math.sin(sa),Math.sin(se),Math.cos(se)*Math.cos(sa));skyU.uVdSun.value.copy(jt.sunDir.value);
    const lo=LK.sunset+LK.sunrise;
    if(jt.uSunVis)jt.uSunVis.value=sunVis*.95*(1-.8*WX.fa);
    if(jt.uSunDisk)jt.uSunDisk.value.set(1,mix(.62,.97,LK.day),mix(.3,.88,LK.day));
    if(jt.uGlowA)jt.uGlowA.value=lo*.9*(1-ss(.3,.85,WX.ovc));
    if(jt.uGlowC)blendC("glow",_c3),jt.uGlowC.value.set(_c3.r,_c3.g,_c3.b);
    blendC("top",_c1);blendC("bot",_c2);
    const oc=Math.min(.95,.85*WX.ovc+.35*WX.rain);_c3.set("#6e7786").multiplyScalar(mix(1,.1,nk));_c1.lerp(_c3,oc);_c3.set("#aab2bd").multiplyScalar(mix(1,.12,nk));_c2.lerp(_c3,oc);
    _c1.multiplyScalar(1-.55*WX.dark);_c2.multiplyScalar(1-.5*WX.dark);gd(_c1,.45*gl,.28*gl*(1+.6*nk));gd(_c2,.4*gl,.24*gl*(1+.6*nk));
    _c3.set("#c3c8cc").multiplyScalar(mix(1,.13,nk));_c1.lerp(_c3,.8*WX.fa);_c3.set("#dcdcd6").multiplyScalar(mix(1,.14,nk));_c2.lerp(_c3,.85*WX.fa);
    jt.top.value.copy(_c1);jt.bot.value.copy(_c2);
    if(/rain|storm/.test(Ct.weather)&&jt.uCover)jt.uCover.value=mix(jt.uCover.value,.3+.62*WX.ovc,.9);
    if(jt.moonDir){const ma=moonAzL+YAW,me=24*D2R;jt.moonDir.value.set(Math.cos(me)*Math.sin(ma),Math.sin(me),Math.cos(me)*Math.cos(ma))}
    if(jt.flash)jt.flash.value=WX.flash*.5;if(jt.uMist){jt.uMist.value=WX.fa*(1-.5*nk);jt.uMistC.value=WX.clr}}
  skyU.uK.value.set(LK.sunset,LK.day,LK.night,LK.sunrise);skyU.uSunVis.value=sunVis;skyU.uExpo.value=Cn?Cn.toneMappingExposure:1;skyU.uCon.value=mix(1.06,1.1,LK.sunset);
  skyU.uCov.value=WX.ovc;skyU.uDark.value=WX.dark;skyU.uHg.value=0;skyU.uDust.value=.3*SEADU*(1-WX.ovc)*(1-LK.night);skyU.uRain.value=WX.rain;skyU.uShaft.value=WX.shaft;skyU.uRb.value=WX.rb;
  {const ma=moonAzL+YAW;skyU.uMoonW.value.set(Math.sin(ma),.3,Math.cos(ma));skyU.uMoonL.value=jt&&jt.uMoonVis?cl(jt.uMoonVis.value*1.2,.25,1):1}
  skyU.uBolt.value=WX.bolt;skyU.uBoltA.value=WX.boltA;skyU.uBoltS.value=WX.boltS;skyU.uBoltE.value=WX.boltE;
  skyU.uIc.value=WX.icF*(.6+.4*Math.sin(st.t*47));skyU.uIcA.value=WX.icA;
  skyU.uRbDir.value.copy(d).negate();
  /* the air between the eye and the island: a light haze from just short of it, so the far shore and what stands there sit
     back in the air (a few per cent on the near bank, under a tenth on the far one from the overview); close views keep a
     long span and stay clear. Rain and mist bring their own, nearer fog in over it */
  if(Jt.fog){const cdw=De.position.distanceTo(_v.setFromMatrixPosition(W.matrixWorld)),hn=cdw*.8,hf=hn+Math.max(cdw*2.4,140);
    const far=Math.min(Math.max(mix(900,150,ss(.3,1,WX.rain)*.85),cdw/.69),hf)*(1-.4*SEADU),fk=.72*WX.fa;
    Jt.fog.far=mix(far,Math.min(far,cdw*2.4),fk);Jt.fog.near=mix(Math.min(far*.45,hn),cdw*.4,fk);
    /* arriving, the air starts thick (the near bank in it, the far side lost) and clears, the far side last */
    if(REV.k<1){Jt.fog.near=mix(cdw*.25,Jt.fog.near,REV.k);Jt.fog.far=mix(cdw*1.05,Jt.fog.far,REV.k)}
    _c1.copy(jt?jt.bot.value:_c1.set("#c8b8b0")).multiplyScalar(.9).lerp(_c2.set("#e6d6bc"),.35*LK.day*(1-WX.ovc)).lerp(_c2.set("#d6bc94"),.45*SEADU*LK.day*(1-WX.ovc));Jt.fog.color.copy(_c1)}
  const g=gradeM.uniforms;g.uCon.value=blendL("con")*(1-.45*WX.ovc)*(1-.5*WX.fa);g.uSat.value=blendL("sat")*(1-.25*WX.ovc)*(1-.25*WX.fa)*(1-.3*gl);g.uRay.value=blendL("ray")*(1-WX.ovc)*(1-.6*WX.fa)+.3*WX.clr;g.uVig.value=blendL("vig");g.uLift.value=blendL("lift");
  {const lo=LK.sunset+LK.sunrise;g.uSplit.value=(.55*LK.sunset+.35*LK.sunrise)*(1-LK.night)*(1-WX.ovc)*(1-WX.fa);
   g.uBH.value=cl(4*lo*LK.night,0,1)*(1-.6*WX.ovc);g.uSat.value*=1-.12*g.uBH.value}
  g.uTint.value.set(0,0,0);for(const p in LK){const t=LIT[p].tint;g.uTint.value.x+=t[0]*LK[p];g.uTint.value.y+=t[1]*LK[p];g.uTint.value.z+=t[2]*LK[p]}
  g.uTint.value.lerp(_v.set(1.05,1,.9),.5*SEADU*(1-WX.ovc)).lerp(_v.set(.97,.99,1.03),.5*WX.ovc).lerp(_v.set(1.05,.99,.9),.45*WX.clr);
  g.uAsp.value=innerWidth/Math.max(1,innerHeight)}
const _sp=new V3();
function sunScreen(){
  const a=sunAzW()+blendL("az")*D2R,e=mix(SKY_HOR+.035,46*D2R,LK.day);skyU.uSunDir.value.set(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a));
  _sp.copy(skyU.uSunDir.value).multiplyScalar(100).add(De.position).project(De);
  const inF=_sp.z<1&&Math.abs(_sp.x)<1.4&&Math.abs(_sp.y)<1.4;
  gradeM.uniforms.uSun.value.set(_sp.x*.5+.5,_sp.y*.5+.5);gradeM.uniforms.uSunOn.value=inF?(1-ss(1,1.4,Math.max(Math.abs(_sp.x),Math.abs(_sp.y))))*(1-LK.night):0}

/* ---------------- seasons: the East African rains, not four temperate seasons ----------------
   The site's four season buttons read here as 短雨 short rains (Nov–Dec: the grass flushes green, flowers come out),
   长雨 long rains (Mar–May: tall green grass, the pond full), 旱季 dry season (Jun–Oct: olive grass with gold tips, the water drawing back)
   and 深旱 late dry (straw and gold, grazed short and thin, dust in the air, cracked mud round a shrunken pond). Every quantity
   eases over ten seconds or so, so a change of season is a continuous turn of colour, height and water level, never a cut. */
/* g green, h height, fl flowers, wl water level, lf leaves, td gold on the tips, sp share of tufts grazed away, du dust in the air */
const SEAT=[{g:.8,h:.84,fl:.85,wl:.62,lf:.9,td:.08,sp:0,du:0},{g:1,h:1,fl:.45,wl:1,lf:1,td:0,sp:0,du:0},
  {g:.5,h:.94,fl:.06,wl:.4,lf:.62,td:.8,sp:.05,du:.3},{g:.04,h:.64,fl:0,wl:0,lf:.2,td:1,sp:.32,du:1}];
const SEA={...SEAT[2],set:false};
function seasonUpdate(dt){const T=SEAT[cl(Ct.season|0,0,3)]||SEAT[2],k=!SEA.set||dt<=0?1:ease(.3,dt);SEA.set=true;
  for(const q of["g","h","fl","wl","lf","td","sp","du"])SEA[q]+=(T[q]-SEA[q])*k;
  /* a long shower greens the grass a little and raises the pond, whatever the season */
  const wetB=.25*WX.wet;SEA.gE=Math.min(1,SEA.g+wetB*(1-SEA.g));
  POND.wy=mix(POND.wDry,POND.wWet,Math.min(1,SEA.wl+.35*WX.wet));
  terU.uGreen.value=SEA.gE;terU.uWet.value=Math.max(WX.wet,.3*SEA.wl);terU.uWL.value=POND.wy;SEADU=SEA.du*(1-WX.wet)}
/* wind: a prevailing easterly that swings slowly, with gust fronts running across the grass */
const WIND={a:2.6,x:Math.cos(2.6),z:Math.sin(2.6),ph:0,gt:0,d:.35};
function windUpdate(dt){WIND.d+=(st.wn-WIND.d)*Math.min(1,dt*.5);WIND.ph+=dt*(.01+.03*WIND.d);
  WIND.a=2.6+.35*Math.sin(WIND.ph*1.3)+.18*Math.sin(WIND.ph*3.1+1);WIND.x=Math.cos(WIND.a);WIND.z=Math.sin(WIND.a);WIND.gt+=dt*(.6+1.6*WIND.d)}
UPD.push(dt=>{seasonUpdate(dt);windUpdate(dt)});

/* ---------------- grass: instanced tufts in chunks, bent by the wind and parted by the animals ----------------
   Red-oat and finger grass in tufts of curved blades. Each 8 m chunk is its own instanced mesh so the camera culls what it
   cannot see. The vertex shader bends every blade along the wind with gust fronts rolling across the plain, and pushes it
   aside round any animal walking through; the fragment shader colours it by season (green flush → gold → brown) with a
   per-tuft bias, and lights the blade tips from behind when they stand against a low sun. */
await breathe();
const grU={uT:{value:0},uWD:{value:new T.V2(1,0)},uWS:{value:.35},uGT:{value:0},uG:{value:.5},uH:{value:1},uFl:{value:0},uWet:{value:0},uTd:{value:0},uSp:{value:0},uDu:{value:0},
  uAn:{value:Array.from({length:16},()=>new T.V4(0,0,0,0))},uSunV:{value:new V3(0,1,0)},uSunC:{value:new C3(1,.8,.6)},uNt:{value:0},
  uCam:terU.uCam,uFd:{value:new T.V2(60,100)},uRA:terU.uRA,uRAb:terU.uRAb,uBG:{value:new T.V3(1.3,.22,.62)}};
QX.grU=grU;
/* the ground under the sward rolls with the same gusts and waves, so from afar the floor between the tufts moves with them */
Object.assign(terU,{uWD:grU.uWD,uWS:grU.uWS,uGT:grU.uGT,uWT:grU.uT});
const GR_VS=`
uniform float uT,uWS,uGT,uH,uFl,uSp;uniform vec2 uWD,uFd;uniform vec3 uCam,uBG;uniform vec4 uAn[16],uRAb;uniform sampler2D uRA;varying float vRA;
attribute vec2 aB;attribute float aS;varying vec2 vB;varying vec3 vIC;varying float vS,vSw,vWv,vGu;
${GLSL_NOISE}${SWEEP_GLSL}`;
/* the wind and the animals' push, in island metres, applied in the tuft's own frame (its rotation is a yaw, its scale uniform) */
const GR_BEND=`
  vec3 ip=instanceMatrix[3].xyz;mat3 IR=mat3(instanceMatrix);float s2=dot(IR[0],IR[0]);
  float h=aB.x;vB=aB;vIC=instanceColor;vS=aS;
  vRA=1.;if(uRAb.z>0.){vec2 rq=(instanceMatrix[3].xz-uRAb.xy)/uRAb.zw;if(rq.x>0.&&rq.y>0.&&rq.x<1.&&rq.y<1.)vRA=texture2D(uRA,rq).r;}
  /* the under-sward (instance colour z lifted by 2) thins out over the far side of whatever the camera looks at: a tuft whose
     colour z is past the share kept at its distance shrinks away (grassLod stops drawing those wholly gone) */
  float ul=step(1.5,vIC.z),fo=1.,cf=0.;vIC.z-=2.*ul;
  /* far cards: most of the under-sward goes between 18 and 40 m, and the stands left widen to cover the floor it covered */
  #ifdef USE_MAP
  cf=smoothstep(18.,40.,distance(ip,uCam));
  #endif
  if(ul>0.){float keep=min(1.-.75*smoothstep(uFd.x,uFd.y,distance(ip,uCam)),1.-.85*cf);fo=1.-smoothstep(keep-.12,keep,vIC.z);}
  else transformed.xz*=1.+.3*cf;
  float hh=h*h;
  float gust=dn2(ip.xz*.09-uWD*uGT*.9)*1.25+dn2(ip.xz*.31+uWD*uGT*.4)*.35;
  float sway=sin(uT*(1.6+1.4*uWS)+dot(ip.xz,uWD)*.7+aB.y*6.28)*(.25+.35*uWS);
  /* waves rolling down the wind across the whole plain, some 15 m apart: the blades they bow show their paler sides */
  vec2 wd=normalize(uWD+vec2(1e-4,0.));float wv=smoothstep(.15,1.,sin(dot(ip.xz,wd)*.42-uT*1.9+2.2*dn2(ip.xz*.05)));vWv=wv;vSw=sweep(ip.xz);
  vGu=gust*(.45+.75*min(uWS,1.));
  /* farther off the same bending is a few pixels, so the stands there bow further to stay visibly on the move */
  float dc=distance(ip,uCam),bf=1.+.6*smoothstep(4.,14.,dc)+.9*smoothstep(14.,45.,dc);
  float b=(.08+.7*uWS*gust+.12*sway+(.12+.22*uWS)*wv)*hh*bf;
  vec3 off=vec3(uWD.x*b,0.,uWD.y*b);
  off.x+=sin(uT*2.3+aB.y*17.)*.025*hh*(.3+uWS);off.z+=cos(uT*2.1+aB.y*11.)*.025*hh*(.3+uWS);
  off*=.35+.65*sqrt(s2);
  for(int i=0;i<16;i++){vec4 a=uAn[i];if(a.z<=0.)continue;vec2 d=ip.xz-a.xy;float L=length(d);float k=a.w*(1.-smoothstep(a.z*.55,a.z,L));
    if(k>0.){vec2 n=L>1e-3?d/L:vec2(1.,0.);off.xz+=n*k*hh*.9;off.y-=k*h*.35;}}
  float lo=length(off.xz);off.y-=lo*lo*.35;
  transformed*=vec3(1.,mix(.55,1.,uH),1.);
  transformed+=transpose(IR)*off/s2;transformed*=fo;
  /* the late dry season grazes a share of the tufts down to nothing */
  transformed*=1.-smoothstep(-.04,0.,uSp-fract(vIC.x*13.7+vIC.y*7.1));`;
/* far tufts are two crossed cards carrying a painted clump of blades: a fortieth of the triangles, and from the orbit
   camera the field reads denser than the blades it stands in for. The clump is full: a skirt of short blades packed along
   the foot (no floor shows through it), the tall ones over it, darker toward the back so it has depth */
const bladeTex=(()=>{const W=256,H=256,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),r=lcg(31);x.clearRect(0,0,W,H);
  for(let b=0;b<150;b++){const sk=b<70,bx=W*(.02+.96*r()),h=H*(sk?.16+.3*r():.42+.56*r()),ln=(r()-.5)*W*(sk?.2:.32),w=(sk?2.6:2.6)+(sk?2.4:2.8)*r(),v=Math.floor((sk?115:140)+(sk?70:115)*r());
    const g=x.createLinearGradient(0,H,0,H-h);g.addColorStop(0,`rgba(${v*.78|0},${v*.78|0},${v*.78|0},1)`);g.addColorStop(.5,`rgba(${v*.88|0},${v*.88|0},${v*.88|0},1)`);g.addColorStop(1,`rgba(${v},${v},${v},1)`);
    x.fillStyle=g;x.beginPath();x.moveTo(bx-w,H);x.quadraticCurveTo(bx-w*.6+ln*.35,H-h*.55,bx+ln,H-h);x.quadraticCurveTo(bx+w*.6+ln*.35,H-h*.55,bx+w,H);x.fill()}
  const t=new T.CTex(c);t.anisotropy=MOB?2:4;t.needsUpdate=true;return t})();
const grM=new T.LAM({color:0xffffff,side:2}),grCM=new T.LAM({color:0xffffff,map:bladeTex,alphaTest:.42,side:2});
const grShader=sh=>{Object.assign(sh.uniforms,grU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+GR_VS)
    .replace("#include <begin_vertex>","#include <begin_vertex>\n"+GR_BEND)
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\n#ifdef USE_MAP\nobjectNormal=vec3(0.,1.,0.);\n#else\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),uBG.z));\n#endif");
  /* both faces of a blade are lit as the sky-facing side: a flipped back face would read as a black speck */
  sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);").replace("#include <common>","#include <common>\nuniform float uG,uWet,uNt,uTd,uDu;uniform vec3 uSunV,uSunC,uBG;varying vec2 vB;varying vec3 vIC;varying float vRA,vS,vSw,vWv,vGu;")
    .replace("#include <map_fragment>","#include <map_fragment>\nfloat tK=diffuseColor.g;").replace("#include <color_fragment>",`#include <color_fragment>
      /* olive to soft green savanna, the broad sweeps of straw and gold only accents on it; the season sets the balance:
         fresh green in the long rains, olive with gold tips as the dry season comes on, straw and gold by its end */
      float g=clamp(-.06+1.08*uG-(vSw-.5)*.85+(vIC.x-.5)*.12,0.,1.),br=.35*(1.-smoothstep(0.,.12,uG+(vIC.x-.5)*.1)),fr=smoothstep(.8,1.,uG);
      vec3 gB=mix(vec3(.034,.062,.017),vec3(.028,.07,.012),fr),gT=mix(vec3(.135,.215,.062),vec3(.115,.25,.045),fr),yB=vec3(.15,.1,.03),
        yT=mix(vec3(.6,.45,.17),vec3(.66,.55,.29),.6*uDu),bB=vec3(.075,.05,.025),bT=vec3(.27,.19,.09);
      vec3 base=mix(mix(yB,gB,g),bB,br),tip=mix(mix(yT,gT,g),bT,br);
      tip=mix(tip,yT*1.05,uTd*smoothstep(.35,.95,vB.x)*(.55+.45*vIC.y));
      tip=mix(tip,tip*vec3(1.1,.95,.8),vIC.y*.5)*(1.+.28*smoothstep(.7,1.,vB.x))*(1.+.14*vWv);
      #ifdef USE_MAP
      /* a card across a few pixels: its dark foot, the tuft-to-tuft spread and the blades' own light and dark only sparkle
         there as dark grain, so far off they ease toward their mean and the sward reads as one even pile */
      float df=smoothstep(22.,70.,length(vViewPosition));
      vec3 c=mix(base,tip,mix(smoothstep(.0,.9,vB.x),.3+.55*vB.x,df))*mix(.9+.2*vIC.z,1.,.65*df);
      c*=mix(tK,.58,.5*df)*2.1;
      #else
      vec3 c=mix(base,tip,smoothstep(.0,.9,vB.x))*(.9+.2*vIC.z);
      /* a blade up close: the paler midrib, fine veins along it, the edges a shade darker */
      {float a=abs(vS);c*=(.9+.18*smoothstep(.35,0.,a))*(1.-.1*smoothstep(.6,1.,a))*(1.+.05*sin(vS*19.));}
      c*=uBG.x;
      #endif
      c*=(1.-.3*uWet)*mix(vRA,sqrt(vRA),vB.x);
      /* a gust or a wave bowing the sward turns the blades' paler, sheened backs to the eye, and the lulls between stay
         darker: from the middle distance on that light running over the field is how the wind is seen */
      {float wf=smoothstep(3.,25.,length(vViewPosition)),wb=.55*vWv+.45*smoothstep(.35,1.3,vGu)-.32,lu=dot(c,vec3(.3,.59,.11));
       c=mix(c,mix(c,vec3(lu)*vec3(1.08,1.06,.96),.35)*1.06,clamp(wb,0.,1.)*(.2+.45*wf));c*=1.+wb*mix(.04,.19,wf)*(.5+.5*vB.x);}
      diffuseColor.rgb=c;`)
    .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {vec3 vd=normalize(-vViewPosition);float bk=pow(max(dot(vd,uSunV),0.),5.);
       #ifdef USE_MAP
       totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*bk*vB.x*vB.x*.45+.22*vRA)*(1.-uNt);
       #else
       totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*bk*vB.x*vB.x*mix(1.1,.45,smoothstep(6.,15.,length(vViewPosition)))+uBG.y*vRA)*(1.-uNt);
       #endif
       }`)};
grM.onBeforeCompile=grShader;grCM.onBeforeCompile=grShader;withSoft(grM,"serGrassS");withSoft(grCM,"serGrassCS");coverage(grCM,256);
/* one tuft: n curved, tapering blades round a small base; the phone has about a third as many blades near, so its are wider
   and the floor does not show between them */
function tuftGeo(n,seg,seed,wide){const r=lcg(seed),P=[],B=[],I=[],S=[],X=[];wide=wide||1;
  for(let b=0;b<n;b++){const a=r()*TAU,rad=(.04+.14*Math.sqrt(r()))*wide,bx=Math.cos(a)*rad,bz=Math.sin(a)*rad,la=a+(r()-.5)*.8,lean=.18+.42*r(),h=.55+.45*r(),w=(.016+.012*r())*(MOB?1.65:1),ph=r();
    const dx=Math.cos(la),dz=Math.sin(la),tx=-dz,tz=dx,o=P.length/3;
    for(let i=0;i<=seg;i++){const t=i/seg,x=bx+dx*lean*t*t*h,y=t*h*(1-.25*lean*t),z=bz+dz*lean*t*t*h,ww=w*(1-t*.92);
      if(i<seg){P.push(x-tx*ww,y,z-tz*ww,x+tx*ww,y,z+tz*ww);B.push(t,ph,t,ph)}else{P.push(x,y,z);B.push(t,ph)}}
    for(let i=0;i<seg-1;i++){const a0=o+i*2;I.push(a0,a0+1,a0+2,a0+1,a0+3,a0+2)}
    const l=o+(seg-1)*2;I.push(l,l+1,l+2);for(let i=0;i<seg;i++)S.push(-1,1);S.push(0);X.push(...Array(seg*2+1).fill([tx,tz]))}
  const g=geoFrom(P,null,null,I,{aB:{a:B,n:2},aS:{a:S,n:1}});
  /* each blade is folded along its midrib: its two halves face a little away from each other, so they take the light apart */
  const N=g.attributes.normal;for(let i=0;i<N.count;i++){const sd=S[i],[tx,tz]=X[i];_v.fromBufferAttribute(N,i);if(_v.y<0)_v.negate();_v.x+=sd*tx*.55;_v.z+=sd*tz*.55;_v.normalize();N.setXYZ(i,_v.x,_v.y,_v.z)}
  return g}
/* two crossed cards, one quad each; aB carries the height up the card and a phase, as on the blades */
function cardGeo(){const P=[],B=[],U=[],I=[];for(let q=0;q<2;q++){const a=q/2*Math.PI+.3,dx=Math.cos(a)*.46,dz=Math.sin(a)*.46,o=P.length/3;
    P.push(-dx,0,-dz,dx,0,dz,-dx*1.15,.95,-dz*1.15,dx*1.15,.95,dz*1.15);B.push(0,q*.5,0,q*.5,1,q*.5,1,q*.5);U.push(0,0,1,0,0,1,1,1);I.push(o,o+1,o+3,o,o+3,o+2)}
  const g=geoFrom(P,null,null,I,{aB:{a:B,n:2},uv:{a:U,n:2}});return g}
const GRASS={chunks:[],n:0,tall:[]};
let IBA=null;
(function buildGrass(){
  const sp=MOB?.46:.3,geo=tuftGeo(MOB?7:11,MOB?3:4,11,1.3);GRASS.geo=[tuftGeo(MOB?10:16,MOB?3:4,17,1.4),geo,cardGeo(),MOB?null:tuftGeo(11,3,11,1.3)];const CH=8,buckets=new Map(),M=new T.M4(),q=new Q4(),s=new V3(),p=new V3();
  /* one tuft near (gx,gz), drawing on R; under: the short sward between the stands, lifted by 2 in colour z (GR_BEND) */
  const tuft=(gx,gz,R,under)=>{
    const x=gx+(R()-.5)*sp*.95,z=gz+(R()-.5)*sp*.95;
    if(!inIsland(x,z,.25))return;
    const pd=pondD(x,z),kp=kopF(x,z);if(pd<.35||inBould(x,z,-.18))return;
    if(TREE_EXCL.some(([cx,cz,r])=>(x-cx)**2+(z-cz)**2<r*r))return;
    /* tall red-oat stands, grazed short round the water, thinner and shorter on the kopje's grus */
    const patch=fbm2(x*.11+4,z*.11+9,3),lawn=Math.max(1-ss(.4,2.8,pd),.4*ss(.35,.95,kp));
    if(kp>.3&&R()<.28)return;if(pd<1.6&&R()<.35)return;
    /* the game trails: trodden bare down the middle, the grass either side grazed short and pressed flat */
    const tr=GM.at(x,z,0),bp=GM2.at(x,z,0),bn=GM2.at(x,z,1);if(R()<tr*.8||R()<GM.at(x,z,2)*.96||R()<bp*.72||R()<bn*.97||R()<GM2.at(x,z,2)*.98)return;
    /* the open plain stands thigh-deep on a lion in an even canopy (blades to .65–1 m, the odd stand taller), grazed down by the water */
    let h=mix(1.12,1.42,ss(.3,.7,patch))*(R()<.14?1.25:1)*mix(1,.5,lawn)*(.8+.4*R())*(1-.4*ss(.05,.5,tr))*(1-.45*bp)*(1-.7*bn);
    if(islandF(x,z)>.97)h*=.75;if(under)h*=.62+.2*R();
    const k=Math.floor((x+28)/CH)+":"+Math.floor((z+24)/CH);let L=buckets.get(k);if(!L)buckets.set(k,L=[]);
    L.push([x,gH(x,z)-.02,z,R()*TAU,h,R(),patch>.55?R():R()*.3,R()+(under?2:0)]);if(!under&&h>1.2&&patch>.55&&tr<.05)GRASS.tall.push([x,z,h])};
  for(let gz=-21;gz<21;gz+=sp)for(let gx=-26;gx<26;gx+=sp)tuft(gx,gz,rnd,false);
  {const R=lcg(5150);for(let gz=-21+sp/2;gz<21;gz+=sp)for(let gx=-26+sp/2;gx<26;gx+=sp)if(R()<(MOB?.72:.8))tuft(gx,gz,R,true)}
  for(const L of buckets.values()){L.sort((a,b)=>a[7]<2&&b[7]<2?0:a[7]-b[7]);const im=new T.IM(geo,grM,L.length);let cx=0,cz=0;
    const n0=L.findIndex(t=>t[7]>=2);im.userData.n0=n0<0?L.length:n0;im.userData.sel=Float32Array.from(L.slice(im.userData.n0),t=>t[7]-2);
    L.forEach((t,i)=>{p.set(t[0],t[1],t[2]);q.setFromAxisAngle(_yAx,t[3]);s.setScalar(t[4]);M.compose(p,q,s);im.setMatrixAt(i,M);im.setColorAt(i,_c1.setRGB(t[5],t[6],t[7]));cx+=t[0];cz+=t[2]});
    im.userData.c=[cx/L.length,cz/L.length];im.userData.lv=1;
    if(!IBA)IBA=im.instanceMatrix.constructor;
    im.computeBoundingSphere&&im.computeBoundingSphere();
    if(!im.boundingSphere){}
    im.receiveShadow=true;im.castShadow=false;im.userData.L5=1;W.add(im);GRASS.chunks.push(im);GRASS.n+=L.length}})();
/* red-oat grass (Themeda triandra) in seed: out of the tallest stands, a few thin culms rise past the leaves and arch over, each
   hung with loose clusters of spikelets on hair-fine stalks, rust-red and bronze, green-tinged while the rains are fresh */
(function seedHeads(){const P=[],C=[],B=[],I=[],cs=sC(.66,.6,.4),ch=sC(.64,.42,.24),ch2=sC(.74,.54,.32),r=lcg(1313);
  const quad=(a,b,w,tp,c0,c1,b0,b1)=>{const o=P.length/3,dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),tx=l>1e-4?-dz/l*w:w,tz=l>1e-4?dx/l*w:0;
    P.push(a[0]-tx,a[1],a[2]-tz,a[0]+tx,a[1],a[2]+tz,b[0]-tx*tp,b[1],b[2]-tz*tp,b[0]+tx*tp,b[1],b[2]+tz*tp);
    for(const c of[c0,c0,c1,c1])C.push(c.r,c.g,c.b);B.push(b0,0,b0,0,b1,0,b1,0);I.push(o,o+1,o+3,o,o+3,o+2)};
  for(let k=0;k<3;k++){const a=k/3*TAU+r()*.8,H=1.6+.35*r(),lean=.32+.2*r(),dx=Math.cos(a),dz=Math.sin(a),pts=[];
    for(let i=0;i<=3;i++){const t=i/3,arc=t*t;pts.push([dx*(lean*arc*H+.03*k),H*(t-.3*t*t*t),dz*(lean*arc*H+.03*k),t])}
    for(let i=0;i<3;i++)quad(pts[i],pts[i+1],.004,.7,cs,cs,pts[i][3],pts[i+1][3]);
    /* the spikelet clusters: short tapering tufts hung on hair-fine stalks along the outer arch, nodding off it */
    for(let j=0;j<4;j++){const u=.5+.5*j/3,s0=Math.min(2,Math.floor(u*3)),f=u*3-s0,A=pts[s0],Bp=pts[s0+1],t=u;
      const hx=A[0]+(Bp[0]-A[0])*f,hy=A[1]+(Bp[1]-A[1])*f,hz=A[2]+(Bp[2]-A[2])*f,ha=a+(j&1?1:-1)*(.6+.5*r()),L=.06+.035*r();
      quad([hx,hy,hz],[hx+Math.cos(ha)*L*.45,hy-L,hz+Math.sin(ha)*L*.45],.0075,.3,j&1?ch2:ch,ch,t,t)}}
  const g=geoFrom(P,null,C,I,{aB:{a:B,n:2}});
  const m=new T.LAM({vertexColors:true,side:2});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uT:grU.uT,uWD:grU.uWD,uWS:grU.uWS,uG:grU.uG});
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uT,uWS,uG;uniform vec2 uWD;attribute vec2 aB;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vec3 ip=instanceMatrix[3].xyz;float b=aB.x*aB.x*(.07+.2*uWS)*(1.1+sin(uT*(1.5+uWS)+ip.x*1.1+ip.z*.7));transformed.x+=uWD.x*b;transformed.z+=uWD.y*b;transformed.y-=b*b*.4;`)
      .replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,1.15,.5),.6*smoothstep(.55,.9,uG));")
      .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.7));")};
  withSoft(m,"serSeedS");
  const T2=GRASS.tall,n=Math.min(T2.length,MOB?45:90),im=new T.IM(g,m,n),M=new T.M4(),q=new Q4(),sc=new V3();
  for(let i=0;i<n;i++){const[x,z,h]=T2[Math.floor(i/n*T2.length+r()*T2.length/n)%T2.length];q.setFromAxisAngle(_yAx,r()*TAU);sc.setScalar(h*.72*(.95+.3*r()));
    M.compose(_v.set(x,gH(x,z)-.02,z),q,sc);im.setMatrixAt(i,M);const v=.85+.3*r();im.setColorAt(i,_c1.setRGB(v,v*(.9+.15*r()),v))}
  im.receiveShadow=true;im.userData.L5=1;W.add(im);GRASS.seed=im})();
/* wildflowers of the rains: daisy-like heads on a thin stem with a leaf, seven cupped petals round a domed centre (golden in
   the white and violet ones, dark in the yellow and orange), out in the short rains, gone in the dry season */
const flU={uFl:grU.uFl,uT:grU.uT,uWD:grU.uWD,uWS:grU.uWS};
(function buildFlowers(){const NP=7,H=.3;
  const pos=[-.004,0,0,.004,0,0,-.003,H,0,.003,H,0],bb=[0,0,0,0,.9,0,.9,0],al=[0,0,1,1],ix=[0,1,2,1,3,2];
  {const o=pos.length/3;pos.push(0,.08,0,.004,.09,.004,.07,.15,.03,.06,.17,-.005);bb.push(.1,0,.1,0,.4,0,.4,0);al.push(0,0,1,1);ix.push(o,o+1,o+2,o,o+2,o+3)}
  const c0=pos.length/3;pos.push(0,H+.012,0);bb.push(1,.5);al.push(0);
  for(let i=0;i<6;i++){const a=i/6*TAU;pos.push(Math.cos(a)*.014,H+.004,Math.sin(a)*.014);bb.push(1,.5);al.push(1)}
  for(let i=0;i<6;i++)ix.push(c0,c0+1+(i+1)%6,c0+1+i);
  for(let i=0;i<NP;i++){const a=i/NP*TAU,ca=Math.cos(a),sa=Math.sin(a),w=.011,o=pos.length/3;
    pos.push(ca*.012-sa*w*.6,H+.002,sa*.012+ca*w*.6,ca*.012+sa*w*.6,H+.002,sa*.012-ca*w*.6,ca*.062-sa*w,H+.014,sa*.062+ca*w,ca*.062+sa*w,H+.014,sa*.062-ca*w);
    bb.push(1,1,1,1,1,1,1,1);al.push(0,0,1,1);ix.push(o,o+1,o+3,o,o+3,o+2)}
  const fg=geoFrom(pos,null,null,ix,{aB:{a:bb,n:2},aP:{a:al,n:1}});
  const pts=[],cols=[sC(.98,.86,.2),sC(.97,.95,.9),sC(.62,.38,.82),sC(.95,.55,.18),sC(.9,.3,.35)];
  for(let i=0;i<(MOB?220:650)*2.8;i++){const x=rr(-23,23),z=rr(-18,18);if(!inIsland(x,z,1.2)||pondD(x,z)<.6||kopF(x,z)>.4||GM2.at(x,z,1)>.5)continue;
    if(fbm2(x*.25+2,z*.25+7,2)<.48)continue;pts.push([x,z])}
  const m=new T.LAM({color:0xffffff,side:2});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,flU);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uFl,uT,uWS;uniform vec2 uWD;attribute vec2 aB;attribute float aP;varying vec2 vB;varying float vP;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vB=aB;vP=aP;vec3 ip=instanceMatrix[3].xyz;float sel=fract(sin(dot(ip.xz,vec2(12.9,78.2)))*43758.5);
        float on=smoothstep(sel-.08,sel+.02,uFl);transformed*=on;
        float b=aB.x*(.05+.12*uWS)*(1.+sin(uT*2.+ip.x));transformed.x+=uWD.x*b*on;transformed.z+=uWD.y*b*on;`);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vB;varying float vP;")
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(vB.y<.25)diffuseColor.rgb=vec3(.05,.12,.02)*(.8+.4*vP);
        else if(vB.y<.75){vec3 pc=diffuseColor.rgb;diffuseColor.rgb=(pc.b>.35?vec3(.85,.55,.06):vec3(.16,.07,.025))*(.7+.5*vP);}
        else diffuseColor.rgb*=.62+.45*vP;`)};
  m.customProgramCacheKey=()=>"serFlower";
  const im=new T.IM(fg,m,pts.length),M=new T.M4(),q=new Q4(),s=new V3();
  pts.forEach(([x,z],i)=>{q.setFromAxisAngle(_yAx,rnd()*TAU);s.setScalar(rr(.75,1.25));M.compose(_v.set(x,gH(x,z)-.01,z),q,s);im.setMatrixAt(i,M);const c=pick(cols);im.setColorAt(i,c)});
  im.userData.L5=1;W.add(im);GRASS.fl=im})();
/* each chunk picks blades or cards by how far it is from the camera (with a metre of slack so a chunk does not flicker
   between the two); a chunk of blades splits them by each tuft's own distance (grassCull) */
function grassLod(){const g=GRASS.geo,fd=grU.uFd.value;for(const im of GRASS.chunks){const c=im.userData.c,d=Math.hypot(c[0]-_cl.x,c[1]-_cl.z,_cl.y),lv=im.userData.lv;
    /* the under-sward, sorted by colour z, drawn as far as the nearest tuft of the chunk (5.7 m in) still keeps it */
    /* in steps of a fortieth, rounded up, so that a near chunk culled to the view (below) is not culled again for a count
       that drifts each frame the eye moves */
    const S=im.userData.sel,k=Math.ceil((Math.min(1-.75*ss(fd.x,fd.y,d-5.7),lv===2?1-.85*ss(18,40,d-5.7):1)+.01)*40)/40;let a=0,b=S.length;while(a<b){const m=(a+b)>>1;if(S[m]<k)a=m+1;else b=m}im.count=im.userData.n0+a;
    const want=QX.grLv||(d<(lv===2?14.5:15.5)?1:2);
    if(want!==lv){im.userData.lv=want;im.geometry=want===2?g[2]:g[0];im.material=want===2?grCM:grM}}
  grassCull()}
/* a near chunk's blades are most of the frame's triangles, and an 8 m chunk reaches well outside a close view: the tufts of
   the near chunks that lie in the view (grown by a margin of a few degrees and some tens of centimetres, so a turn or a
   step does not show the edge before the next pass) are packed to the front of its buffers and only those drawn. Those
   within GR_R0 of the eye stay in the chunk with the dense tuft, the rest go to a twin drawing the plain one, so the dense
   blades ring the camera instead of filling whole chunks; past GR_R1 a second twin draws the plain tuft's blades (the same
   ones, same seed) in a segment less (desktop; the phone's already have three). Done again once the camera has turned 3
   degrees or moved 30 cm; a chunk going back to cards gets its full buffers back */
const GR_R0=7,GR_R1=10.5;
function grTwin(im,g){const n=im.instanceMatrix.count,t=new T.IM(g,grM,n);t.instanceColor=new IBA(new Float32Array(n*3),3);t.count=0;
  t.boundingSphere=im.boundingSphere?im.boundingSphere.clone():null;if(!t.boundingSphere)t.frustumCulled=false;
  t.receiveShadow=true;t.castShadow=false;t.userData.L5=1;t.layers.mask=im.layers.mask;im.add(t);return t}
const _gP=new Float32Array(24),_gM=new T.M4(),_gQ=new V3(),_gD=new V3(),GCV={p:new V3(1e9,0,0),d:new V3(),e0:0,e5:0};
function grassCull(){De.updateMatrixWorld();De.getWorldDirection(_gD);const e=De.projectionMatrix.elements;
  const re=GCV.p.distanceTo(_cl)>.3||GCV.d.dot(_gD)<.9986||GCV.e0!==e[0]||GCV.e5!==e[5];
  if(re){GCV.p.copy(_cl);GCV.d.copy(_gD);GCV.e0=e[0];GCV.e5=e[5];
    /* the view's six planes in island metres, from the rows of the projection times view times island matrix */
    const m=_gM.multiplyMatrices(De.projectionMatrix,De.matrixWorldInverse).multiply(W.matrixWorld).elements;
    for(let j=0;j<6;j++){const r=j>>1,s=j&1?-1:1,a=m[3]+s*m[r],b=m[7]+s*m[4+r],c=m[11]+s*m[8+r],d=m[15]+s*m[12+r],l=Math.hypot(a,b,c)||1;_gP.set([a/l,b/l,c/l,d/l],j*4)}}
  const P=_gP;
  for(const im of GRASS.chunks){const u=im.userData,IM=im.instanceMatrix,IC=im.instanceColor;
    if(u.lv===2){if(u.cul){IM.array.set(u.M0);IC.array.set(u.C0);grUp(IM,u.M0.length);grUp(IC,u.C0.length);u.cul=0;for(const t of u.tw)t.visible=false}continue}
    const n=im.count;if(u.cul&&!re&&u.cn===n){im.count=u.ck;continue}
    if(!u.M0){u.M0=IM.array.slice();u.C0=IC.array.slice()}
    const G=GRASS.geo;if(!u.tw)u.tw=G[3]?[grTwin(im,G[1]),grTwin(im,G[3])]:[grTwin(im,G[1])];if(im.geometry!==G[0])im.geometry=G[0];
    const M0=u.M0,C0=u.C0,B=[im,...u.tw],K=[0,0,0],R1=u.tw.length>1?GR_R1:1e9;
    for(let i=0;i<n;i++){const o=i*16,s=Math.hypot(M0[o],M0[o+2]);_gQ.set(M0[o+12],M0[o+13]+.5*s,M0[o+14]);const dc=_gQ.distanceTo(_cl),r=1.1*s+.6+.09*dc;
      let ok=true;for(let j=0;j<24;j+=4)if(P[j]*_gQ.x+P[j+1]*_gQ.y+P[j+2]*_gQ.z+P[j+3]<-r){ok=false;break}
      if(!ok||grHid(M0[o+12],M0[o+13]+1.45*s,M0[o+14]))continue;
      const b=dc<GR_R0?0:dc<R1?1:2,t=B[b],k=K[b]++;t.instanceMatrix.array.set(M0.subarray(o,o+16),k*16);t.instanceColor.array.set(C0.subarray(i*3,i*3+3),k*3)}
    u.cul=1;u.cn=n;u.ck=K[0];
    B.forEach((t,b)=>{t.count=K[b];if(b)t.visible=K[b]>0;grUp(t.instanceMatrix,K[b]*16);grUp(t.instanceColor,K[b]*3)})}}
/* a tuft whose tip the eye cannot see past the stone or a rise of the ground is not drawn either (the slab the lion lies on
   hides a near swath of the densest blades). The ground and the stone out to GR_OL from the eye are read once per eye
   position, along bearings a degree apart as a cull pass first asks for them, into a horizon: per bearing and step out
   (GR_OS, from .4 m), the steepest slope from the eye up to the ground so far, and where the stone stands over the line
   (all four rock cells around a step over it) the slopes it spans. A tuft is then one look-up on its bearing instead of a
   march of its own (a moving view re-culls every frame, and the marches were most of its time) */
const GR_OS=MOB?.25:.15,GR_OL=MOB?6:9,GR_NA=360,GR_NS=Math.floor((GR_OL-.4)/GR_OS)+1;
const grB=v=>v<1e9?v:-1e9;
const grHz={x:NaN,y:0,z:0,v:1,st:new Int32Array(GR_NA),nk:new Int16Array(GR_NA),g:new Float32Array(GR_NA*GR_NS),lo:new Float32Array(GR_NA*GR_NS),hi:new Float32Array(GR_NA*GR_NS),r0:new Int16Array(GR_NA),r1:new Int16Array(GR_NA)};
/* a bearing's horizon is read out only as far as a tuft on it has asked for so far */
function grBin(n,km){const H=grHz,cx=H.x,cy=H.y,cz=H.z,a=(n+.5)/GR_NA*TAU-Math.PI,ux=Math.cos(a),uz=Math.sin(a),o=n*GR_NS,{x0,z0,d,nx,nz,a:A,b:B}=RK;
  if(H.st[n]!==H.v){H.st[n]=H.v;H.nk[n]=0;H.r0[n]=-1;H.r1[n]=-1}
  let k=H.nk[n],g=k?H.g[o+k-1]:-1e9,r0=H.r0[n],r1=H.r1[n];
  for(;k<=km;k++){const h=.4+k*GR_OS,px=cx+ux*h,pz=cz+uz*h;g=Math.max(g,(gH(px,pz)-.06-cy)/h);H.g[o+k]=g;H.lo[o+k]=1;H.hi[o+k]=-1;
    const fx=(px-x0)/d,fz=(pz-z0)/d;if(fx<0||fz<0||fx>=nx-1||fz>=nz-1)continue;const q=(fz|0)*nx+(fx|0),q2=q+nx;
    const t=Math.min(A[q],A[q+1],A[q2],A[q2+1])-.04,b=Math.max(grB(B[q]),grB(B[q+1]),grB(B[q2]),grB(B[q2+1]))+.04;
    if(t>b&&t>-90){H.lo[o+k]=(b-cy)/h;H.hi[o+k]=(t-cy)/h;if(r0<0)r0=k;r1=k}}
  H.nk[n]=k;H.r0[n]=r0;H.r1[n]=r1}
function grHid(x,y,z){const H=grHz;if(H.x!==_cl.x||H.y!==_cl.y||H.z!==_cl.z){H.x=_cl.x;H.y=_cl.y;H.z=_cl.z;H.v++}
  const dx=x-H.x,dy=y-H.y,dz=z-H.z,hd=Math.hypot(dx,dz),L=Math.hypot(hd,dy),e=Math.min(L-.5,GR_OL);if(e<.6||hd<.5)return false;
  const km=Math.min(GR_NS-1,Math.floor((e*hd/L-.4)/GR_OS));if(km<0)return false;
  let n=Math.floor((Math.atan2(dz,dx)+Math.PI)/TAU*GR_NA);if(n>=GR_NA)n=GR_NA-1;if(H.st[n]!==H.v||H.nk[n]<=km)grBin(n,km);
  const s=dy/hd,o=n*GR_NS;if(s<H.g[o+km])return true;
  const r0=H.r0[n];if(r0<0||r0>km)return false;for(let k=r0,k1=Math.min(km,H.r1[n]);k<=k1;k++)if(s>H.lo[o+k]&&s<H.hi[o+k])return true;
  return false}
function grUp(a,n){if(a.addUpdateRange){a.clearUpdateRanges();a.addUpdateRange(0,Math.max(n,1))}else if(a.updateRange){a.updateRange.offset=0;a.updateRange.count=Math.max(n,1)}a.needsUpdate=true}
UPD.push((dt,t)=>{grU.uCam.value.copy(_cl);{const d=_cl.length();grU.uFd.value.set(Math.max(14,d*.85),Math.max(24,d*1.35))}grassLod();grU.uT.value=t;grU.uWD.value.set(WIND.x,WIND.z);grU.uWS.value=cl(WIND.d,0,1.2);grU.uGT.value=WIND.gt;grU.uG.value=SEA.gE;grU.uH.value=SEA.h;grU.uFl.value=SEA.fl*(1-.5*WX.rain);grU.uTd.value=SEA.td*(1-.6*WX.wet);grU.uSp.value=SEA.sp;grU.uDu.value=SEA.du;grU.uWet.value=WX.wet*.6;grU.uNt.value=st.night;
  if(st.lightDir){_v2.copy(st.lightDir).transformDirection(De.matrixWorldInverse);grU.uSunV.value.copy(_v2)}
  if(pi)grU.uSunC.value.copy(pi.color).multiplyScalar(Math.min(pi.intensity,3.2)*(1-.8*WX.ovc))});

/* ---------------- trees, shrubs, termite mounds, granite, reeds, roots ----------------
   Umbrella-thorn acacias (Vachellia tortilis): a short trunk forks low into leaning limbs that spread into near-horizontal
   branches, and the fine leaves sit on them in flat tiers, the classic table top. The baobab: a swollen, fluted bottle of a
   trunk with stubby crooked branches, leafless through the dry season. All wood is one mesh, all foliage one mesh of leaf
   cards (canvas-painted leaflet sprays) that sway with the wind and thin out as the dry season goes on; their shadows thin
   with them. */
await breathe();
const trU={uT:{value:0},uWD:{value:new T.V2(1,0)},uWS:{value:.35},uLf:{value:1},uLfB:{value:1},uLfS:{value:1},uG:{value:.5},uSunV:grU.uSunV,uSunC:grU.uSunC,uNt:grU.uNt};
/* the umbrella thorn's foliage: bipinnate sprays of tiny leaflets along a twig, each pinna a pair of rows of ellipses, in
   olive, yellow and blue-grey greens; the ones deeper in a spray darker, a few thorns and twigs showing between them */
const leafTex=(()=>{const N=MOB?256:512,k=N/256,c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d"),r=lcg(77);
  x.clearRect(0,0,N,N);const tones=[[132,168,64],[156,180,74],[116,156,84],[172,178,88]];
  for(let s=0;s<42;s++){const cx=N*(.12+.76*r()),cy=N*(.12+.76*r()),a=r()*TAU,L=N*(.16+.2*r()),tn=tones[Math.floor(r()*tones.length)],dk=.82+.34*r();
    x.strokeStyle="rgba(84,62,44,.95)";x.lineWidth=1.1*k;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);x.stroke();
    if(r()<.5){const t=r(),px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t,ta=a+(r()<.5?1:-1)*1.2;x.strokeStyle="rgba(225,215,190,.9)";x.lineWidth=.8*k;
      x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(ta)*5*k,py+Math.sin(ta)*5*k);x.stroke()}
    const np=6+Math.floor(r()*5);
    for(let q=0;q<np;q++){const t=(q+.5)/np,px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t;
      for(const sd of[-1,1]){const pa=a+sd*(.9+.4*r()),pl=(7+9*r())*k*(1-.35*t),sh=dk*(.8+.35*r())*(1-.25*(1-t));
        for(let m=0;m<9;m++){const u=(m+.5)/9,qx=px+Math.cos(pa)*pl*u,qy=py+Math.sin(pa)*pl*u;
          for(const s2 of[-1,1]){const la=pa+s2*1.25,ll=(2.1+1.6*r())*k*(1-.4*u);const v=sh*(.85+.3*r());
            x.fillStyle=`rgba(${Math.min(255,tn[0]*v)|0},${Math.min(255,tn[1]*v)|0},${Math.min(255,tn[2]*v)|0},.97)`;
            x.beginPath();x.ellipse(qx+Math.cos(la)*ll*.55,qy+Math.sin(la)*ll*.55,ll*.6,1.1*k+.5*k*r(),la,0,TAU);x.fill()}}}}}
  const t=new T.CTex(c);t.colorSpace="srgb";t.anisotropy=MOB?2:4;t.needsUpdate=true;return t})();
const LEAF_VS=`uniform float uT,uWS,uLf,uLfB,uLfS;uniform vec2 uWD;attribute vec4 aL;varying float vKeep;varying float vAo;`;
const LEAF_BV=`{float lf=aL.w<.5?uLf:aL.w<1.5?uLfB:uLfS;vKeep=lf-aL.y;vAo=aL.x;
  float s=aL.x*(.03+.16*uWS);float ph=uT*(1.1+.9*uWS)+aL.z;
  transformed.x+=uWD.x*s*(1.+sin(ph))+sin(ph*2.3+position.y)*s*.35;transformed.z+=uWD.y*s*(1.+sin(ph))+cos(ph*1.9+position.x)*s*.35;
  transformed.y+=sin(ph*1.7+position.z)*s*.25;}`;
const leafM=new T.LAM({map:leafTex,alphaTest:.45,side:2,vertexColors:true});
leafM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,trU);
  /* each card turns its own way off the crown's skin (a fixed tilt drawn from its seed), so a crown is shaded leaf cluster by
     leaf cluster, not as one smooth blob */
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+LEAF_VS).replace("#include <begin_vertex>","#include <begin_vertex>\n"+LEAF_BV)
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+.95*(fract(sin(vec3(aL.y*91.7+aL.z*3.1,aL.y*47.3+aL.z*7.7,aL.z*13.9+aL.y*29.))*43758.5)-.5));")

  sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);")
    .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {vec3 vd=normalize(-vViewPosition);float bk=pow(max(dot(vd,uSunV),0.),3.),nl=dot(normal,uSunV);
       /* light through the leaves: seen against the sun, the crown's sunward skin glows yellow-green, its inside stays dark */
       totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.12,.62)*uSunC*bk*(.35+.9*vAo)*(.55+.45*smoothstep(-.4,.4,-nl))*(1.-uNt)+diffuseColor.rgb*(.04+.08*vAo)*(1.-uNt);
       /* soft wrap: light scattered through the leaves reaches a little past the terminator, more out at the crown's rim */
       totalEmissiveRadiance+=diffuseColor.rgb*uSunC*(max(0.,(nl+.6)/1.6)-max(0.,nl))*(.12+.3*vAo)*(1.-uNt);}`)
    .replace("#include <common>","#include <common>\nuniform float uG,uNt;uniform vec3 uSunV,uSunC;varying float vKeep;varying float vAo;")
    .replace("#include <map_fragment>","if(vKeep<0.)discard;\n#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(1.25,.95,.45),vec3(1.),uG);")
    /* the thorn's fine leaves are a dusty olive and grey-green, never a pure saturated green */
    .replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.72)*vec3(1.02,1.,.94);")};
withSoft(leafM,"serLeafS");coverage(leafM,MOB?256:512);
const leafDepthM=new T.SM({uniforms:Object.assign({map:{value:leafTex}},trU),side:2,
  vertexShader:`${LEAF_VS}varying vec2 vUv;void main(){vUv=uv;vec3 transformed=position;${LEAF_BV}gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
  fragmentShader:`#include <packing>
    uniform sampler2D map;varying vec2 vUv;varying float vKeep;void main(){if(vKeep<0.||texture2D(map,vUv).a<.45)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`});
const barkM=new T.MSM({vertexColors:true,roughness:1,metalness:0});
const BAO=(()=>{const t=TREES.find(t=>t.k==="baobab"),y0=gH(t.x,t.z),f=v=>v.toFixed(3);return{x:f(t.x),z:f(t.z),y0:f(y0),ty:f(y0-.4+t.h*.58)}})();
/* the umbrella thorn's bark: grey-brown, split into deep dark fissures between corky plates, the plates' edges paler and
   patched with grey lichen, a rusty under-bark showing in the cracks. The baobab's (told apart by its paler colour, so its wood is kept bright in the baked shade below): smooth,
   grey-copper and satin-dull (the baobab itself gets its own finer bark below). The termite clay (redder)
   is lumpy and runnelled. All of it fully matte: wood and clay have no sheen */
/* aTh: a twig's radius (0 for the rest of the wood). Drawn under about two pixels wide, a twig is folded onto its own axis (its
   normals point out from it): pixel-thin wires only crawl and read as hairs over the crown, and that far off the eye would
   not make them out against the sky */
/* photographed CC0 barks (Poly Haven), triplanar on the wood: a grey fissured one for the thorns, a smooth grey-copper flaking
   one for the baobab. They carry the grain from close up to across the plain, where the noise above has faded to its mean */
const barkU={uVH:{value:720},uHB:{value:0},uBa:{value:null},uBb:{value:null}};
Promise.all(["aca","bao"].map(k=>loadTex("assets/tex/ser_bark_"+k+"_c.jpg"))).then(([a,b])=>{barkU.uBa.value=a;barkU.uBb.value=b;barkU.uHB.value=1}).catch(()=>{});
barkM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,barkU);sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vRk,vBN;attribute float aTh;uniform float uVH;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvRk=position;vBN=objectNormal;\nif(aTh>0.){vec4 mv_=modelViewMatrix*vec4(position,1.);float w_=length((modelViewMatrix*vec4(objectNormal*aTh,0.)).xyz)*2.*projectionMatrix[1][1]*.5*uVH/max(-mv_.z,1e-3);"+
      "transformed-=objectNormal*aTh*(1.-smoothstep(.6,2.,w_));}");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vRk,vBN;uniform float uHB;uniform sampler2D uBa,uBb;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 p=vRk;float px=length(fwidth(p)),tm=smoothstep(1.8,1.95,vColor.r/max(vColor.g,.001)),bb=smoothstep(.16,.185,vColor.r)*(1.-tm);
      float fi=dn3(vec3(p.x*11.,p.y*1.3,p.z*11.)),fi2=dn3(vec3(p.x*27.,p.y*3.,p.z*27.)),pl=dn3(p*vec3(5.,1.,5.)),pe=dn3(p*vec3(9.,2.2,9.));
      float tr=dn3(p*4.5),ru=dn3(vec3(p.x*16.,p.y*2.5,p.z*16.));
      float crk=smoothstep(.38,.22,fi)*fd(px,.06),crk2=smoothstep(.34,.2,fi2)*fd(px,.025),lch=smoothstep(.62,.7,dn3(p*3.8+4.)+.25*(fi2-.5))*fd(px,.3);
      vec3 ac=diffuseColor.rgb*(.64+.72*pl)*(1.+.25*smoothstep(.55,.8,pe))*(.82+.36*dn3(p*vec3(1.4,.35,1.4)+6.))*mix(vec3(1.),vec3(1.08,1.02,.95),smoothstep(.5,.75,dn3(p*.8+11.)));
      ac=mix(ac,vec3(.075,.08,.066)*(.8+.4*fi2),lch*.5);
      ac=mix(ac,mix(vec3(.05,.035,.03),vec3(.3,.15,.08),.35*smoothstep(.3,.36,fi)),max(crk*.85,crk2*.5));
      /* once the fissures are finer than a pixel their dark stays as the bark's mean tone, not a smooth pale skin; and long
         ridges and streaks a hand wide run up the stems, which still read from across the plain */
      float acM=dn3(vec3(p.x*6.,p.y*.8,p.z*6.)+91.);ac*=(1.-.13*(1.-fd(px,.06))-.05*(1.-fd(px,.025)))*(.84+.3*acM)*(.9+.2*dn3(vec3(p.x*3.,p.y*.3,p.z*3.)+97.));
      float wr=smoothstep(.36,.5,abs(fract(p.y*3.4+dn3(p*vec3(1.6,.6,1.6))*2.4)-.5))*smoothstep(.45,.7,dn3(p*vec3(2.,4.,2.)))*fd(px,.08),str=dn3(vec3(p.x*7.,p.y*.45,p.z*7.));
      vec3 bc=diffuseColor.rgb*vec3(.92,.97,1.04)*(.86+.26*dn3(p*vec3(1.2,.5,1.2)))*(.84+.3*str)*(1.-.12*wr)*mix(vec3(1.),vec3(1.08,.97,.9),smoothstep(.5,.75,dn3(p*.7+2.)));
      bc=mix(bc,vec3(.2,.2,.19),.3*smoothstep(.62,.76,dn3(p*1.3+7.)));
      vec3 tc=diffuseColor.rgb*(.82+.32*tr)*(.9+.2*ru);
      /* the clay: a crust of pellets the termites laid, pocked where they bored, runnelled by the rain, dusty */
      float tg=dn3(p*45.),tpk=smoothstep(.8,.87,dn3(p*6.5+2.))*fd(px,.05),trn=dn3(vec3(p.x*13.,p.y*1.1,p.z*13.));
      tc*=(.86+.28*tg*fd(px,.015))*(1.-.45*tpk)*(.88+.2*trn);tc=mix(tc,vec3(dot(tc,vec3(.36,.4,.24))),.06);
      vec3 bw3=pow(abs(normalize(vBN)),vec3(4.));bw3/=bw3.x+bw3.y+bw3.z+1e-5;vec3 tAc=vec3(1.),tBc=vec3(1.);float tAl=1.,tBl=1.;
      if(uHB>.5){tAc=texture2D(uBa,vec2(p.z,-p.y)/.7).rgb*bw3.x+texture2D(uBa,vec2(p.x,-p.y)/.7+.37).rgb*bw3.z+texture2D(uBa,p.xz/.7).rgb*bw3.y;
        tBc=texture2D(uBb,vec2(p.z,-p.y)/1.3).rgb*bw3.x+texture2D(uBb,vec2(p.x,-p.y)/1.3+.41).rgb*bw3.z+texture2D(uBb,p.xz/1.3).rgb*bw3.y;
        tAl=dot(tAc,vec3(.2126,.7152,.0722))/.202;tBl=dot(tBc,vec3(.2126,.7152,.0722))/.252;tAc/=vec3(.246,.194,.151);tBc/=vec3(.332,.238,.161);
        ac*=mix(vec3(1.),clamp(mix(vec3(tAl),tAc,.3),.15,2.6),.8);bc*=mix(vec3(1.),clamp(mix(vec3(tBl),tBc,.3),.2,2.2),.7);}
      vec3 dc0=diffuseColor.rgb;diffuseColor.rgb=mix(mix(ac,bc,bb),tc,tm);
      /* the baobab itself, found by where it stands: satin grey-bronze bark in fine vertical folds (laid out on a cylinder
         round the trunk's axis, so they run up it; at the crown they switch to the branches' own coordinates outright, as a
         blend of the two smears the folds into stripes), darker in their hollows; short broken skin creases across them; old
         scars with a raised lip; patches where the grey skin has peeled to the smoother coppery bark under it; rain streaks */
      float bR=0.,bRg=1.,bH=0.;
      {vec3 q=p-vec3(${BAO.x},0.,${BAO.z});float dh=length(q.xz);
       float tw=step(p.y,${BAO.ty}+.1)*step(dh,3.1)*step(${BAO.y0}-1.5,p.y),bw=step(${BAO.ty}-.7,p.y)*smoothstep(8.5,7.5,dh);
       bR=max(tw,bw)*smoothstep(.05,.08,dc0.r)*(1.-tm);
       if(bR>0.){vec3 c=mix(p,vec3(q.x/max(dh,.01)*2.3,p.y,q.z/max(dh,.01)*2.3),tw);
        float wp=dn3(c*vec3(1.4,.6,1.4));
        float f1=dn3(vec3(c.x*7.,c.y*1.6+wp*1.2,c.z*7.)),fo1=mix(.5,smoothstep(.2,.8,f1),fd(px,.1));
        float f2=dn3(vec3(c.x*21.,c.y*5.+wp*1.5,c.z*21.)+3.),fo2=mix(.6,1.-pow(abs(2.*f2-1.),1.5),fd(px,.035));
        float f4=dn3(vec3(c.x*48.,c.y*16.,c.z*48.)+9.),fo4=mix(.6,1.-abs(2.*f4-1.),fd(px,.015));
        float f3=dn3(c*130.),f3e=mix(.5,f3,fd(px,.006));
        float cr=1.-abs(2.*dn3(vec3(c.x*9.,c.y*22.+wp*2.+dn3(c*vec3(6.,3.,6.))*2.5,c.z*9.)+5.)-1.),crs=smoothstep(.78,.97,cr)*smoothstep(.67,.88,dn3(vec3(c.x*7.,c.y*4.,c.z*7.)+13.))*fd(px,.09);
        /* edges are left ragged by fine noise and graded over centimetres, so a scar swells out of the folds and a peel
           fades from the grey skin through a warmer, thinning margin into the copper under it: no drawn outline */
        float eg=dn3(vec3(c.x*26.,c.y*9.,c.z*26.)+31.)-.5;
        float sc=dn3(c*vec3(1.3,.55,1.3)+17.)+.05*eg,scar=smoothstep(.73,.84,sc),srim=smoothstep(.66,.76,sc)*(1.-smoothstep(.76,.86,sc));
        float pe=dn3(c*vec3(9.,5.,9.)+8.)*smoothstep(.66,.84,dn3(c*vec3(1.1,.6,1.1)+21.))+.08*(f4-.5)+.07*eg,peel=smoothstep(.55,.7,pe)*(1.-scar),plip=smoothstep(.5,.6,pe)*(1.-smoothstep(.6,.7,pe))*(1.-scar);
        vec3 bs=dc0*vec3(.97,.98,1.03)*(.95+.08*dn3(c*vec3(1.,.6,1.)))*(.97+.05*dn3(vec3(c.x*4.,c.y*.6,c.z*4.)+2.));
        bs=mix(bs,bs*vec3(1.05,.99,.92),.4*smoothstep(.45,.7,dn3(c*vec3(.9,.4,.9)+4.)));
        bs*=mix(.9,1.,fo1)*mix(.9,1.,fo2)*mix(.92,1.,fo4)*(.96+.08*f3e)*(1.-.14*crs);
        float pm=dn3(c*vec3(16.,7.,16.)+40.);
        bs=mix(bs,bs*vec3(1.03,.95,.86)*(.9+.12*pm),plip*.55);
        bs=mix(bs,dc0*vec3(1.12,.96,.8)*(.92+.14*pm)*(.96+.08*f4),peel*.9);
        float sl=dn3(c*vec3(30.,12.,30.)),sk=mix(.5,sl,fd(px,.03));
        bs=mix(bs,bs*vec3(.93,.9,.88),srim*.5);bs=mix(bs,dc0*vec3(.7,.62,.55)*(.8+.35*sk)*(.9+.2*f3e),scar*.9);
        /* the broad build of the trunk, for the middle distance and beyond where the folds above are under a pixel: ridges and
           hollows a few hands wide running up it, swollen lobes, long dark rain streaks, grey and coppery patches */
        float fM=dn3(vec3(c.x*2.4,c.y*.45+wp*.8,c.z*2.4)+51.),foM=smoothstep(.22,.78,fM),lb=dn3(vec3(c.x*1.1,c.y*.8,c.z*1.1)+61.);
        float rs=smoothstep(.56,.8,dn3(vec3(c.x*3.2,c.y*.11,c.z*3.2)+71.))*(.6+.4*dn3(vec3(c.x*9.,c.y*.5,c.z*9.)));
        bs*=(.8+.3*foM)*(.92+.14*lb)*(1.-.2*rs)*mix(.96,1.,fd(px,.1));
        bs*=mix(vec3(1.),clamp(mix(vec3(tBl),tBc,.35),.2,2.2),.75);
        bs=mix(bs,bs*vec3(1.07,.97,.86),.55*smoothstep(.48,.72,dn3(c*vec3(.6,.22,.6)+81.)));
        bRg=mix(mix(.9+.06*(f4-.5),.8,peel),.97,max(scar,srim*.5));
        bH=(fo1-.5)*.006*(1.-.5*scar)+(fo2-.6)*.0025*(1.-.4*peel)+(fo4-.6)*.0009+(f3e-.5)*.0003-crs*.0006-peel*.0005-plip*.0002+srim*.0022*(.7+.6*sk)-scar*.0015+(sk-.5)*scar*.003+(foM-.5)*.032*fd(px,.7)+(lb-.5)*.05*fd(px,1.6);
        diffuseColor.rgb=mix(diffuseColor.rgb,bs,bR);}}`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {float ha=-crk*.022-crk2*.006+(acM-.5)*.02*fd(px,.5)+(pl-.5)*.012*fd(px,.15)+(pe-.5)*.006*fd(px,.06)+(dn3(p*40.)-.5)*.003*fd(px,.02);
       float hb=-wr*.004+(str-.5)*.006*fd(px,.05)+(dn3(p*vec3(5.,16.,5.))-.5)*.004*fd(px,.04);
       float h=mix(mix(ha,hb,bb),(tr-.5)*.05*fd(px,.18)+(ru-.5)*.012*fd(px,.05)+(dn3(p*28.)-.5)*.005*fd(px,.03)+(dn3(p*45.)-.5)*.004*fd(px,.015)-smoothstep(.8,.87,dn3(p*6.5+2.))*.012*fd(px,.05),tm);h=mix(h,bH,bR);h+=mix(mix((tAl-1.)*.006,(tBl-1.)*.004,max(bb,bR)),0.,tm)*fd(px,.012);${DBUMP}}`)
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(1.,bRg,bR);")
    /* bark and clay are dull: even rough, the standard model leaves a Fresnel sheen on their edges, which reads as plastic */
    .replace("#include <aomap_fragment>","reflectedLight.directSpecular*=mix(.15,.3,bR);reflectedLight.indirectSpecular*=mix(.2,.32,bR);\n#include <aomap_fragment>")};
withSoft(barkM,"serBarkS");
const WOOD=acc(),LEAF={P:[],U:[],C:[],L:[],I:[],N:[]},BROWSE=[],PERCH=[],TWIGS=[];
/* the crown the next cards belong to (centre, radius across, half height): each card is lit as a patch of that crown's
   skin, its normal pointing out from the centre, and shaded the deeper inside it sits and the more it faces the ground */
const CROWN={x:0,y:0,z:0,rx:1,ry:1},_crR=lcg(4242);
function card(cx,cy,cz,sz,tilt,yaw,col,lw){const o=LEAF.P.length/3,ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(tilt),st2=Math.sin(tilt);
  const ux=ca*sz,uz=sa*sz,vx=-sa*sz*ct,vy=st2*sz,vz=ca*sz*ct,C=CROWN;
  let nx=(cx-C.x)/C.rx,ny=(cy-C.y)/C.ry,nz=(cz-C.z)/C.rx;const dd=Math.hypot(nx,ny,nz)||1;nx/=dd;ny=ny/dd+1.1;nz/=dd;const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
  const ao=(.55+.45*ss(.2,1,dd))*(.76+.24*ss(.2,.9,ny)),h=_crR()-.5,l=.88+.24*_crR(),cc=[col[0]*ao*l*(1+.16*h),col[1]*ao*l,col[2]*ao*l*(1-.22*h)];
  for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){LEAF.P.push(cx+(ux*a+vx*b)*.5,cy+vy*b*.5,cz+(uz*a+vz*b)*.5);LEAF.U.push((a+1)/2,(b+1)/2);LEAF.C.push(cc[0],cc[1],cc[2]);LEAF.L.push(...lw);LEAF.N.push(nx,ny,nz)}
  LEAF.I.push(o,o+1,o+2,o,o+2,o+3)}
const barkC=(r,g,b)=>{const c=sC(r,g,b);return[c.r,c.g,c.b]};
const TWTH=[];
function branch(pts,r0,r1,col,m){const rad=pts.map((_,i)=>mix(r0,r1,i/(pts.length-1))),o=WOOD.P.length/3;m=m||7;tubeAcc(WOOD,pts,rad,m,()=>col,true);
  if(r1<.05)TWTH.push([o,m,rad])}
function bez(a,b,c,n,jit,r){const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;const p=new V3(a.x*u*u+2*b.x*u*t+c.x*t*t,a.y*u*u+2*b.y*u*t+c.y*t*t,a.z*u*u+2*b.z*u*t+c.z*t*t);
  if(jit&&i>0&&i<n){p.x+=(r()-.5)*jit;p.y+=(r()-.5)*jit*.6;p.z+=(r()-.5)*jit}o.push(p)}return o}
function acacia(t){const r=lcg(t.s*7919),y0=gH(t.x,t.z),h=t.h,R=t.r,col=barkC(.25,.215,.19),colL=barkC(.3,.26,.22);
  const la=r()*TAU,lean=.06+.08*r(),fork=new V3(t.x+Math.cos(la)*h*lean,y0+h*(.26+.1*r()),t.z+Math.sin(la)*h*lean);
  const tr=.03*h+.04;
  branch(bez(new V3(t.x,y0-.3,t.z),new V3(t.x,y0+h*.12,t.z),fork,6,.05,r),tr*1.25,tr*.8,col,MOB?7:9);
  /* the root flare: the trunk swells into its foot, and a few roots run out over the soil before they dive into it */
  {const fp=[];for(let i=0;i<=3;i++){const u=i/3;fp.push(new V3(t.x,y0-.25+u*.6,t.z))}tubeAcc(WOOD,fp,fp.map((_,i)=>tr*mix(2.1,1.22,Math.pow(i/3,.6))),9,()=>col,false);
    const nr=4+Math.floor(r()*2);for(let i=0;i<nr;i++){const a=i/nr*TAU+r()*.7,L=tr*(2.2+2.4*r()),pts=[];
      for(let k=0;k<=3;k++){const u=k/3,px=t.x+Math.cos(a)*(tr*.8+L*u)+Math.sin(a)*(r()-.5)*.05,pz=t.z+Math.sin(a)*(tr*.8+L*u);pts.push(new V3(px,mix(y0+.2,gH(px,pz)-.06,Math.pow(u,.55)),pz))}
      tubeAcc(WOOD,pts,pts.map((_,k)=>mix(tr*.55,tr*.22,k/3)),4,()=>col,false)}}
  const nb=2+Math.floor(r()*2.4),tips=[];
  for(let i=0;i<nb;i++){const az=la+i/nb*TAU+(r()-.5)*.9,er=R*(.42+.22*r()),ey=y0+h*(.62+.1*r());
    const end=new V3(t.x+Math.cos(az)*er,ey,t.z+Math.sin(az)*er),ctl=new V3(fork.x+Math.cos(az)*er*.25,mix(fork.y,ey,.75),fork.z+Math.sin(az)*er*.25);
    branch(bez(fork,ctl,end,6,.12,r),tr*.72,tr*.36,col,MOB?6:8);
    const ns=2+Math.floor(r()*2);
    for(let j=0;j<ns;j++){const a2=az+(r()-.5)*1.5,rr3=R*(.75+.25*r()),y2=y0+h*(.8+.07*r());
      const e2=new V3(t.x+Math.cos(a2)*rr3,y2,t.z+Math.sin(a2)*rr3),c2=new V3(mix(end.x,e2.x,.5),Math.max(end.y,y2)+.2,mix(end.z,e2.z,.5));
      const b2=bez(end,c2,e2,4,.18,r);branch(b2,tr*.34,tr*.1,colL,MOB?5:6);tips.push(e2);TWIGS.push({p:b2,r0:tr*.34,r1:tr*.1,t,w:1});
      for(let k=0;k<3;k++){const a3=a2+(r()-.5)*1.8,l3=.6+r()*1.1,e3=new V3(e2.x+Math.cos(a3)*l3,e2.y+.15+r()*.5,e2.z+Math.sin(a3)*l3);
        const tw=[e2,new V3(mix(e2.x,e3.x,.5),mix(e2.y,e3.y,.6)+.05,mix(e2.z,e3.z,.5)),e3];branch(tw,tr*.1,.012,colL,MOB?4:5);tips.push(e3);TWIGS.push({p:tw,r0:tr*.1,r1:.012,t,w:1})}}}
  /* the canopy: flat tiers over the branch tips, the top tier widest, a thinner one below, lower toward the rim */
  const nc=Math.round(R*R*(MOB?7:12)),top=y0+h;Object.assign(CROWN,{x:t.x,y:top-.55,z:t.z,rx:R,ry:.75});
  /* the tiers are not one sheet: the leaves gather in clumps at the ends of the branchlets, sky showing between them, each
     clump a little dome with its own height, tone and value, its core shaded by its own leaves */
  const CL=[];let ca=0;
  for(let k=0;k<400&&ca<.86*Math.PI*R*R;k++){const a=r()*TAU,u=Math.sqrt(r())*.96,cr=Math.max(.5,R*(.17+.13*r())),
      cx=t.x+Math.cos(a)*R*u*(.92+.12*Math.sin(a*3+t.s)),cz=t.z+Math.sin(a)*R*u*.9;
    if(CL.some(o=>Math.hypot(o.x-cx,o.z-cz)<(o.r+cr)*.8))continue;CL.push({x:cx,z:cz,r:cr,w:ca,tier:r()<.28?1:0,dy:(r()-.5)*.34,v:.8+.34*r(),h:r()-.5});ca+=Math.PI*cr*cr}
  for(let i=0;i<nc;i++){let w=r()*ca,C=CL[0];for(const o of CL)if(o.w<=w)C=o;
    const a=r()*TAU,q=Math.sqrt(r()),x=C.x+Math.cos(a)*C.r*q,z=C.z+Math.sin(a)*C.r*q*.9,u=Math.min(1,Math.hypot(x-t.x,(z-t.z)/.9)/R);
    const y=top-.12-.5*u*u-C.tier*.75+C.dy+.14*(1-q*q)+(r()-.5)*.14;
    const g=C.v*(.9+.16*r())*(.8+.2*ss(.15,.95,q)),c=sC((.78+.12*C.h)*g,.84*g,(.54-.1*C.h)*g);card(x,y,z,.95+.5*r(),(r()-.5)*.6,r()*TAU,[c.r,c.g,c.b],[.35+.65*u,r()*.85,t.s+a,0]);
    if(y<y0+5.1&&y>y0+3.2&&u>.55)BROWSE.push({x,y,z,t});
    if(C.tier===0&&u<.75&&i%Math.max(1,nc>>2)===0)PERCH.push({x,y:y+.18,z,t})}
  /* bare dead sprigs poking up through the crown, where a weaver flock perches in the open */
  if(h>4){const q=lcg(t.s*6007+11),ns=Math.round(R*2.6);
    for(let i=0;i<ns;i++){const a=q()*TAU,u=.25+.7*Math.sqrt(q()),rad=R*u,x=t.x+Math.cos(a)*rad,z=t.z+Math.sin(a)*rad*.9,y=top-.3-.5*u*u;
      const l=.9+.7*q(),b=a+(q()-.5)*1.4,p0=new V3(x,y,z),p1=new V3(x+Math.cos(a)*.15,y+.45+.2*q(),z+Math.sin(a)*.15),
        p2=new V3(p1.x+Math.cos(b)*l,p1.y+.05+.2*q(),p1.z+Math.sin(b)*l),pm=new V3(mix(p1.x,p2.x,.45),Math.max(p1.y,p2.y)+.12,mix(p1.z,p2.z,.45)),
        pts=[p0,...bez(new V3(mix(p0.x,p1.x,.6),mix(p0.y,p1.y,.6),mix(p0.z,p1.z,.6)),p1,pm,2,0,q).slice(0,2),...bez(p1.clone().lerp(pm,.5),pm,p2,3,0,q)];
      branch(pts,.024,.007,colL,MOB?3:4);TWIGS.push({p:pts,r0:.024,r1:.007,t,w:1.1})}}
    TWIGS.push({crown:1,t,top,R,w:0})
  for(const p of tips){if(r()<.5)continue;const g=.72+.32*r(),c=sC(.78*g,.85*g,.52*g);card(p.x+(r()-.5)*.6,Math.min(p.y+.12,top-.1),p.z+(r()-.5)*.6,1+.5*r(),(r()-.5)*.5,r()*TAU,[c.r,c.g,c.b],[.8,r()*.85,t.s,0])}}
/* the baobab's bottle is fine enough in rings and segments to stay round up close; its broad flutes are baked darker in
   their hollows, where less sky reaches, and the fine folds, creases, scars and peeling are left to the bark shader */
function baobab(t){const r=lcg(t.s*104729),y0=gH(t.x,t.z),h=t.h,rb=t.r*.4,top=h*.58,NY=MOB?20:40,M=MOB?36:72,o=WOOD.P.length/3;
  for(let j=0;j<=NY;j++){const u=j/NY,y=y0-.4+top*u;
    let rad=rb*(1.08-.1*ss(0,.25,u)+.12*Math.sin(u*Math.PI*.9)-.48*ss(.62,1,u));
    for(let k=0;k<M;k++){const a=k/M*TAU,fw=.07*Math.sin(a*9+u*2.2)+.05*Math.sin(a*4+1.3),fl=1+fw+.04*(fbm2(a*2.1,u*4,3)-.5);
      const rr3=rad*fl*(1+.12*ss(.3,0,u));WOOD.P.push(t.x+Math.cos(a)*rr3,y,t.z+Math.sin(a)*rr3);
      const c=sC(.52+.03*Math.sin(a*9),.45+.025*Math.sin(a*9),.41);c.multiplyScalar((.93+.12*fbm2(a*3,u*4,2))*(.8+.2*ss(-.1,.08,fw)));WOOD.C.push(c.r,c.g,c.b)}}
  for(let j=0;j<NY;j++)for(let k=0;k<M;k++){const a=o+j*M+k,b=o+j*M+(k+1)%M;WOOD.I.push(a,a+M,b,b,a+M,b+M)}
  const ty=y0-.4+top,trad=rb*.62,col=barkC(.5,.43,.39);Object.assign(CROWN,{x:t.x,y:ty+2.2,z:t.z,rx:4.5,ry:2});
  {const c0=WOOD.P.length/3;WOOD.P.push(t.x,ty+.1,t.z);WOOD.C.push(col[0],col[1],col[2]);for(let k=0;k<M;k++)WOOD.I.push(o+NY*M+k,c0,o+NY*M+(k+1)%M)}
  const nb=7;
  for(let i=0;i<nb;i++){const a=i/nb*TAU+r()*.5,st0=new V3(t.x+Math.cos(a)*trad*.6,ty-.3,t.z+Math.sin(a)*trad*.6),L=2.4+1.6*r();
    const e=new V3(st0.x+Math.cos(a)*L,ty+1.2+1.6*r(),st0.z+Math.sin(a)*L),c=new V3(mix(st0.x,e.x,.3),e.y-.2,mix(st0.z,e.z,.3));
    branch(bez(st0,c,e,5,.3,r),.42,.14,col,8);
    for(let j=0;j<3;j++){const a2=a+(r()-.5)*1.6,l2=1+1.2*r(),e2=new V3(e.x+Math.cos(a2)*l2,e.y+.4+.9*r(),e.z+Math.sin(a2)*l2);
      branch(bez(e,new V3(mix(e.x,e2.x,.5),e2.y,mix(e.z,e2.z,.5)),e2,3,.2,r),.14,.04,col,6);if(j===0)PERCH.push({x:e2.x,y:e2.y+.05,z:e2.z,t});
      for(let k=0;k<(MOB?5:8);k++){const g=.78+.4*r(),cc=sC(.68*g,.78*g,.44*g);card(e2.x+(r()-.5)*2.1,e2.y+(r()-.3)*1,e2.z+(r()-.5)*2.1,1+.5*r(),(r()-.5)*.9,r()*TAU,[cc.r,cc.g,cc.b],[.6,r()*.9,a,1])}}}}
/* shrubs, three kinds: a rounded, dense raisin bush (Grewia), dark green; a young umbrella thorn, spreading and flat-topped
   on a few leaning stems; an upright, many-stemmed croton, grey-green. Each grows from a clump of stems at the ground that
   curve out and fork into twigs, and its leaves sit in clusters at the twig ends, so it is open and dark underneath */
function shrub(x,z,s,y){const r=lcg(Math.round(x*31+z*17)),y0=y===undefined?gH(x,z):y,sp=Math.floor(r()*3),col=barkC(.24,.19,.15);
  const H=s*(sp===2?1.35:sp===1?.85:1.05),W=s*(sp===1?1.35:sp===2?.8:1.05),tips=[];
  Object.assign(CROWN,{x,y:y0+H*.62,z,rx:W*1.05,ry:H*.5});
  const ns=sp===2?6:sp===1?4:5;
  for(let i=0;i<ns;i++){const a=i/ns*TAU+r()*.8,b0=new V3(x+Math.cos(a)*s*.08*r(),y0-.08,z+Math.sin(a)*s*.08*r()),
      sw=sp===2?.35:sp===1?.8:.6,e=new V3(x+Math.cos(a)*W*sw*(.6+.4*r()),y0+H*(sp===1?.72:.6+.3*r()),z+Math.sin(a)*W*sw*(.6+.4*r()));
    const st=bez(b0,new V3(mix(b0.x,e.x,sp===1?.6:.25),mix(y0,e.y,.55),mix(b0.z,e.z,sp===1?.6:.25)),e,3,.04*s,r);branch(st,.035*s,.012*s,col,MOB?3:4);
    for(let j=0;j<(MOB?1:2);j++){const a2=a+(r()-.5)*1.6,l=W*(.25+.2*r()),e2=new V3(e.x+Math.cos(a2)*l,e.y+(sp===1?.02:.12+.15*r())*s,e.z+Math.sin(a2)*l);
      branch([st[2],e2],.014*s,.005,col,3);tips.push(e2)}
    tips.push(e)}
  const n=Math.round(s*s*(MOB?18:28)),tone=sp===0?[.42,.58,.3]:sp===1?[.58,.68,.36]:[.56,.66,.5];
  for(let i=0;i<n;i++){const t=tips[i%tips.length],u=Math.sqrt(r()),a=r()*TAU,rad=s*(sp===1?.32:.26)*(.4+.6*u);
    let yy=t.y+(r()-.4)*s*(sp===1?.14:.3);if(sp===1)yy=Math.min(yy,y0+H*.85+.05*s);
    const cx=t.x+Math.cos(a)*rad,cz=t.z+Math.sin(a)*rad;if(yy<y0+H*.3)yy=y0+H*.3+.1*r()*s;
    const g=.62+.32*r(),c=sC(tone[0]*g,tone[1]*g,tone[2]*g);
    card(cx,yy,cz,(.45+.35*r())*s,sp===1?(r()-.5)*.4:(r()-.5)*1.2,r()*TAU,[c.r,c.g,c.b],[.5,r()*.95,x+z,2])}}
/* the termite mound (Macrotermes): a fluted, buttressed cone of red clay with a chimney or two leaning off it, and round it
   an apron of clay washed down by the rains, runnelled, fading into the soil */
function moundRing(x,z,y0,NY,M,prof,col){const o=WOOD.P.length/3;
  for(let j=0;j<=NY;j++){const u=j/NY;for(let k=0;k<M;k++){const a=k/M*TAU,[rad,y]=prof(u,a),X=x+Math.cos(a)*rad,Z=z+Math.sin(a)*rad,
      n=fbm3(X*1.5,y*1.5,Z*1.5,3)-.5,nx=Math.cos(a),nz=Math.sin(a);
    WOOD.P.push(X+nx*n*.22*(1-.5*u),y0+y+n*.06,Z+nz*n*.22*(1-.5*u));const c=col(u,a,n);WOOD.C.push(c[0],c[1],c[2])}}
  for(let j=0;j<NY;j++)for(let k=0;k<M;k++){const a=o+j*M+k,b=o+j*M+(k+1)%M;WOOD.I.push(a,a+M,b,b,a+M,b+M)}
  return o}
const clayC=(v,r,g,b)=>{const c=sC(r||.6,g||.43,b||.27);c.multiplyScalar(v);return[c.r,c.g,c.b]};
function termite(x,z,h,kind){const r=lcg(Math.round(x*13+z*7)+kind*101),y0=gH(x,z),M=MOB?20:30;
  const rb=h*.46;{const ph=r()*TAU;
    /* the buttresses stand well proud and their grooves hold shade, so from across the plain the mound still reads fluted, not
       as a smooth cone; the ridges catch the sun paler, the clay darkens down into each groove */
    const rid=(u,a)=>Math.pow(Math.abs(Math.sin(a*2.5+ph+u*1.4)),3)*(1-u*.7);
    moundRing(x,z,y0-.15,MOB?9:11,M,(u,a)=>{const fl=1+.32*rid(u,a)+.07*Math.sin(a*7+u*5);
      const rad=(rb*Math.pow(1-u,.85)+h*.05*(1-u*.6))*fl;return[u<1?rad:0,u*h*(1+.04*Math.sin(a*3))+Math.sin(u*2.1)*0]},
      (u,a,n)=>clayC((.68+.36*u)*(.92+.3*n)*(.8+.42*rid(u,a)+.06*Math.sin(a*7+u*5))));
    for(let c=0;c<(h>1.5?2:1);c++){const ca=ph+c*2.4+r()*.6,p2=[],r2=[],bx=x+Math.cos(ca)*rb*.45,bz=z+Math.sin(ca)*rb*.45,lean=.12+.08*r();
      for(let i=0;i<=6;i++){const u=i/6;p2.push(new V3(bx+Math.cos(ca)*lean*u*h,y0+h*(.2+.12*c)+u*h*(.45-.12*c),bz+Math.sin(ca)*lean*u*h));r2.push(mix(h*(.16-.03*c),h*.035,u)*(1+.12*Math.sin(u*11)))}
      tubeAcc(WOOD,p2,r2,MOB?7:9,(i,u)=>clayC(.8+.25*u),true)}}
  /* the apron: from the mound's foot out to where the washed clay thins into the soil, ribbed by the runnels */
  {const NA=22-(MOB?4:0),NR=4,R1=rb*2.2,o=WOOD.P.length/3;
    for(let j=0;j<NR;j++){const t=j/(NR-1);for(let k=0;k<NA;k++){const a=k/NA*TAU,rr2=mix(rb*.9,R1,t)*(1+.12*Math.sin(a*3+x)+.08*(fbm2(Math.cos(a)*3+x,Math.sin(a)*3+z,2)-.5)),
        X=x+Math.cos(a)*rr2,Z=z+Math.sin(a)*rr2,run=Math.pow(Math.abs(Math.sin(a*9+fbm2(X,Z,2)*4)),4);
        const y=gH(X,Z)+(h*.085*(1-t)*(1-t)+.015-.012*run*(1-t))*(j<NR-1?1:0)-(j<NR-1?0:.03);WOOD.P.push(X,y,Z);const c=clayC((.8+.12*t)*(1-.12*run),.6,.43,.3);WOOD.C.push(c[0],c[1],c[2])}}
    for(let j=0;j<NR-1;j++)for(let k=0;k<NA;k++){const a=o+j*NA+k,b=o+j*NA+(k+1)%NA;WOOD.I.push(a,a+NA,b,b,a+NA,b+NA)}}}
/* hanging roots under the trees: they come out of the island's underside and dangle in the air */
function roots(x,z,n,len,sd){const r=lcg(sd);for(let i=0;i<n;i++){const px=x+(r()-.5)*4,pz=z+(r()-.5)*4;if(!inIsland(px,pz,2))continue;
  const rho=islandF(px,pz),uy=underY(px,pz,rho)+.6,L=len*(.5+.7*r()),pts=[];let cx=px,cz=pz;
  for(let k=0;k<=7;k++){const u=k/7;cx+=(r()-.5)*.35;cz+=(r()-.5)*.35;pts.push(new V3(cx,uy-u*L,cz))}
  const rad=pts.map((_,k)=>mix(.11,.012,k/7));tubeAcc(WOOD,pts,rad,MOB?4:5,()=>barkC(.2,.15,.11),true)}}
for(const t of TREES){if(t.k==="acacia")acacia(t);else baobab(t);roots(t.x,t.z,t.k==="baobab"?9:Math.round(t.h*.8),t.k==="baobab"?5:3.2,t.s)}
for(const[x,z,s]of SHRUBS)shrub(x,z,s);
/* two small bushes rooted in cracks on the pride rock's top, off the lions' way up */
for(const[i,t,u,s]of[[0,.3,-1.3,.34],[1,.42,.95,.3]]){const p=PRS[i],[x,z]=prAt(p,t,u*PRB);shrub(x,z,s,prTop(p,t)-.06)}
for(const[x,z,h,k]of TERMITE)termite(x,z,h,k);
/* deadwood: limbs the elephants broke or the wind brought down, lying in the grass under the acacias and out on the plain.
   Heavy limbs with a fork or two and a splintered butt, one end often propped up on a fork; lighter thorn branches with
   twigs; loose bundles of twigs. Some bleached grey, some still dark and fresh, some stripped to the pale wood */
const DEADWOOD=[];
(function deadwood(){const r=lcg(733),spots=[];
  const free=(x,z,m)=>inIsland(x,z,2.5)&&pondD(x,z)>1.6&&!inBould(x,z,.3)&&GM.at(x,z,0)<.2&&GM.at(x,z,2)<.3&&
    !TREE_EXCL.some(([ex,ez,er])=>Math.hypot(x-ex,z-ez)<er+m)&&!spots.some(([sx,sz])=>Math.hypot(x-sx,z-sz)<1.6);
  for(const t of TREES){if(t.k!=="acacia")continue;const n=t.r>4?3:t.r>3?2:1;
    for(let i=0;i<n;i++)for(let k=0;k<16;k++){const a=r()*TAU,d=t.r*(.3+.75*r()),x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d;if(free(x,z,.7)){spots.push([x,z,i===0?0:i===1?1:2]);break}}}
  for(let i=0;i<60&&spots.length<13;i++){const x=rr(-21,19),z=rr(-16,15);if(free(x,z,1)&&kopF(x,z)<.2)spots.push([x,z,1+(i&1)])}
  const tones=[[.44,.41,.37],[.5,.46,.4],[.31,.25,.2],[.56,.5,.42]];
  spots.forEach(([x,z,kind],si)=>{const yaw=r()*TAU,tn=tones[Math.floor(r()*tones.length)],col=barkC(tn[0]*(.92+.16*r()),tn[1],tn[2]),cy=Math.cos(yaw),sy=Math.sin(yaw);
    DEADWOOD.push([x,z,kind]);
    if(kind===2){for(let j=0;j<3+Math.floor(r()*3);j++){const a=yaw+(r()-.5)*1.6,L=.5+.6*r(),ox=(r()-.5)*.5,oz=(r()-.5)*.5,pts=[];
        for(let k=0;k<=3;k++){const u=k/3,px=x+ox+Math.cos(a)*L*(u-.5)+(r()-.5)*.04,pz=z+oz+Math.sin(a)*L*(u-.5);pts.push(new V3(px,gH(px,pz)+.015+.03*j*(1-u),pz))}
        branch(pts,.016+.008*r(),.006,col,4)}return}
    const L=kind===0?2.2+1.4*r():1.1+.9*r(),r0=kind===0?.08+.05*r():.035+.025*r(),prop=r()<.6?.12+.25*r():0,pts=[],NP=kind===0?8:6;
    for(let k=0;k<=NP;k++){const u=k/NP,w=Math.sin(u*3.1+si)*.1*L/3,px=x+cy*L*(u-.5)-sy*w,pz=z+sy*L*(u-.5)+cy*w,rad=mix(r0,r0*.35,u);
      pts.push(new V3(px,gH(px,pz)+rad*.75+prop*ss(.4,1,u),pz))}
    branch(pts,r0,r0*.35,col,MOB?4:kind===0?6:5);
    /* the splintered butt: a few slivers standing proud of the break */
    {const p=pts[0];for(let j=0;j<3;j++){const a=r()*TAU,e=new V3(p.x-cy*(.08+.08*r())+Math.cos(a)*r0*.5,p.y+Math.sin(a)*r0*.5,p.z-sy*(.08+.08*r()));
      branch([new V3(p.x+Math.cos(a)*r0*.4,p.y+Math.sin(a)*r0*.4,p.z),e],r0*.28,r0*.05,col,3)}}
    const nf=kind===0?2+Math.floor(r()*2):3+Math.floor(r()*2);
    for(let j=0;j<nf;j++){const p=pts[Math.min(NP-1,2+Math.floor(r()*(NP-2)))],a2=yaw+(r()<.5?1:-1)*(.4+.7*r()),l2=(kind===0?.5:.3)+.5*r(),
        up=r()<.4,e=new V3(p.x+Math.cos(a2)*l2,0,p.z+Math.sin(a2)*l2);e.y=up?p.y+.25+.3*r():gH(e.x,e.z)+.03+.08*r();
      const m=new V3(mix(p.x,e.x,.5),mix(p.y,e.y,.5)+.03,mix(p.z,e.z,.5));branch([p,m,e],r0*.45,r0*.12,col,4);
      if(kind===1){const a3=a2+(r()-.5)*1.5,l3=.2+.25*r(),e3=new V3(e.x+Math.cos(a3)*l3,e.y+(up?.1:.02),e.z+Math.sin(a3)*l3);branch([m,e3],r0*.2,.004,col,3)}}})})();
/* fine roots spilling over the lip and down the cliff face, laid on the wall itself (its vertices, pushed out a little) */
(function lipRoots(){const r=lcg(404),P=TER.g.attributes.position,Nn=TER.g.attributes.normal,NT=TER.NT,n=MOB?80:200;
  for(let i=0;i<n;i++){const ia=Math.floor(r()*TER.NA),L=3+Math.floor(r()*6),w=r()<.25?1.6:1,pts=[],rad=[];
    for(let k=0;k<=L;k++){const v=ia*TER.NJ+NT-1+k;_v.fromBufferAttribute(P,v);_v2.fromBufferAttribute(Nn,v);
      _v.addScaledVector(_v2,.05+.02*k);_v.x+=(r()-.5)*.12;_v.z+=(r()-.5)*.12;if(k===L)_v.y-=.3+(r()<.3?1.1:.4)*r();pts.push(_v.clone());rad.push(mix(.045*w,.01,k/L))}
    tubeAcc(WOOD,pts,rad,3,()=>barkC(.3,.22,.15),true)}})();
/* the wood darkens where little sky reaches it: the foot of a trunk in the grass, and the limbs inside an acacia's crown */
{const P=WOOD.P,C=WOOD.C;for(let i=0;i<P.length/3;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(!inIsland(x,z,0))continue;const g=gH(x,z);if(y<g-1)continue;
  let ao=.6+.4*ss(-.05,.8,y-g);for(const t of TREES){const d=Math.hypot(x-t.x,z-t.z);if(d>=t.r)continue;if(t.k==="baobab")ao=Math.max(ao,.9);else if(y>g+t.h*.55)ao*=.72+.28*ss(.4,1,d/t.r)}
  C[i*3]*=ao;C[i*3+1]*=ao;C[i*3+2]*=ao}}
const woodMesh=new T.Mesh((()=>{const th=new Float32Array(WOOD.P.length/3);
    for(const[o,m,rad]of TWTH){const n=rad.length;for(let i=0;i<n;i++)for(let k=0;k<m;k++)th[o+i*m+k]=rad[i];th[o+n*m]=rad[n-1]}
    return geoFrom(WOOD.P,null,WOOD.C,WOOD.I,{aTh:{a:th,n:1}})})(),barkM);
UPD.push(()=>{barkU.uVH.value=_dbs.y});woodMesh.castShadow=woodMesh.receiveShadow=true;woodMesh.userData.refl=1;W.add(woodMesh);
const leafG=geoFrom(LEAF.P,LEAF.N,LEAF.C,LEAF.I,{uv:{a:LEAF.U,n:2},aL:{a:LEAF.L,n:4}});
const leafMesh=new T.Mesh(leafG,leafM);leafMesh.castShadow=true;leafMesh.receiveShadow=true;leafMesh.customDepthMaterial=leafDepthM;leafMesh.userData.refl=1;W.add(leafMesh);
/* granite: boulders worn round, split along their joints and peeling in sheets; a few more stick out of the underside */
const rockM=new T.MSM({vertexColors:true,roughness:.84,metalness:0});
/* granite at hand distance, all laid in island metres so nothing stretches over a face, whichever way it looks: cream-pink
   feldspar crystals a few centimetres long, grey glassy quartz between them and black mica flecks that glint; over that the
   weathering: the patina mottled warmer and greyer from boulder to boulder, rosettes of orange and grey-green lichen on the
   faces that see the sky, black rain streaks running down the steep sides, pans and pits on the tops, the regional joints
   (two upright sets and the flat sheeting) as dark cracks, and the lip of each exfoliation sheet with its shadow under it.
   aRk carries, per vertex of the big stones: the sheet field (a sheet edge wherever it crosses .3 or .62), how much sky the
   crevices let in, the boulder's own seed and its height in its own radii */
rockM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uWet:terU.uWet,uG:trU.uG,uHasT:prU.uHasT,uTt:prU.uTt});
  /* the grain is laid in island metres: pebbles are instances of a unit stone, so theirs comes through the instance matrix */
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vRk,vRN;varying float vUp;varying vec4 vA;\n#ifndef USE_INSTANCING\nattribute vec4 aRk;\n#endif")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvRk=position;vUp=normal.y;vRN=normal;\n#ifdef USE_INSTANCING\nvRk=(instanceMatrix*vec4(position,1.)).xyz;vUp=normalize(mat3(instanceMatrix)*normal).y;vA=vec4(-1.,1.,fract(instanceMatrix[3].x*3.7),position.y);\n#else\nvA=aRk;\n#endif");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uWet,uG,uHasT;uniform sampler2D uTt;varying vec3 vRk,vRN;varying float vUp;varying vec4 vA;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 p=vRk;float px=length(fwidth(p)),up=vUp,ao=vA.y,inst=0.;
      #ifdef USE_INSTANCING
      inst=1.;
      #endif
      float m1=dn3(p*.32+vA.z*7.),m2=dn3(p*1.4+3.);
      vec3 c=diffuseColor.rgb*mix(vec3(.92,.96,1.03),vec3(1.07,1.,.89),m1)*(.88+.24*m2);
      /* the big stones take the pride rock's photographed granite relief (its light and shade only), the pebbles are too small to */
      float tl=1.;
      #ifndef USE_INSTANCING
      if(uHasT>.5){vec3 bw=pow(abs(normalize(vRN)),vec3(4.));bw/=bw.x+bw.y+bw.z;float o=vA.z*5.;
        tl=dot(texture2D(uTt,p.zy/1.4+o).rgb*bw.x+texture2D(uTt,p.xy/1.4+o).rgb*bw.z+texture2D(uTt,p.xz/1.25+o).rgb*bw.y,vec3(.2126,.7152,.0722))/.3474;
        c*=mix(1.,clamp(tl,.3,2.),.6);}
      #endif
      float g3=dn3(p*34.+1.3),g1=dn3(p*95.+5.),g2=dn3(p*190.+9.),g4=dn3(p*120.+3.);
      float fe=(.55*smoothstep(.62,.68,g1)+.45*smoothstep(.8,.84,g3))*fd(px,.025),qz=smoothstep(.6,.66,g4)*(1.-fe)*fd(px,.02),
        mi=smoothstep(.2,.14,g2)*fd(px,.012),spk=(dh3(floor(p*320.))-.5)*fd(px,.003);
      c=mix(c,c*vec3(1.3,1.18,1.05)+vec3(.03,.02,.012),fe*.8);c=mix(c,c*vec3(.72,.75,.8),qz*.6);c*=(1.-.7*mi)*(1.+.35*spk);
      float stp=1.-smoothstep(.35,.8,abs(up));
      c=mix(c,c*vec3(1.12,.93,.74),smoothstep(.5,.72,dn3(p*1.1+60.))*stp*.45);
      float sk=smoothstep(.5,.78,dn3(vec3(p.x*3.2,p.y*.3,p.z*3.2)+vA.z*3.))*(.6+.4*dn3(vec3(p.x*14.,p.y*1.,p.z*14.)));
      sk*=stp*smoothstep(-.4,.25,vA.w)*(1.-.7*inst);c*=1.-.42*sk;
      float pn=dn3(p*4.6+17.+.9*dn3(p*13.)),pt=smoothstep(.8,.86,pn)*smoothstep(.75,.95,up)*(1.-inst),pr=0.,
        pp=smoothstep(.82,.86,dn3(p*48.+40.))*fd(px,.02);
      c=mix(c*(1.-.2*pp),c*vec3(.8,.76,.72),pt*.7);
      float lfn=dn3(p*85.+7.),lo=smoothstep(.9,.93,dn3(p*4.4+11.)+.3*dn3(p*14.+2.)+.14*dn3(p*45.)+.08*(lfn-.5))*smoothstep(.3,.75,up)*(.4+.6*smoothstep(.35,.6,dn3(p*.6+9.))),
        lg=smoothstep(.95,.98,dn3(p*3.6+29.)+.32*dn3(p*12.+6.)+.16*dn3(p*40.+1.)+.08*(lfn-.5))*smoothstep(-.35,.35,up)*smoothstep(.3,.55,dn3(p*.7+3.));
      lo*=(1.-.6*inst)*ao*(.55+.45*smoothstep(.25,.55,dn3(p*60.+3.)));lg*=(1.-.5*inst)*ao*(.6+.4*smoothstep(.3,.6,lfn));float lc=max(lo,lg);
      c=mix(c,vec3(.3,.32,.23)*(.75+.5*dn3(p*60.+4.)),lg*.55);c=mix(c,mix(vec3(.66,.34,.05),vec3(.52,.4,.12),smoothstep(.4,.7,dn3(p*9.+5.)))*(.65+.7*dn3(p*70.)),lo*.88);
      /* moss cushions on the tops where rain lies longest: green and plump in the rains, olive-brown and shrunk in the dry */
      float mo=smoothstep(.74,.84,dn3(p*1.6+41.)+.3*dn3(p*7.+3.)+.12*dn3(p*28.))*smoothstep(.55,.9,up)*(1.-inst)*(.6+.4*ao)*(.55+.45*uG);
      c=mix(c,mix(vec3(.16,.14,.07),vec3(.13,.22,.05),uG)*(.7+.6*dn3(p*36.+8.)),mo*.4);lc=max(lc,mo);
      float cw=.004+.004*dn3(p*6.),aw=cw+px*.8,
        d1=abs(fract(dot(p.xz,vec2(.81,.59))*.6+.22*dn3(p*.8+1.)+vA.z*.61)-.5)/.6,
        d2=abs(fract(dot(p.xz,vec2(-.59,.81))*.45+.25*dn3(p*.7+5.)+vA.z*.37)-.5)/.45,
        d3=abs(fract(p.y*.62+.7*dn3(p*.5+8.)+vA.z*.83)-.5)/.62,
        k1=smoothstep(.58,.66,dn3(p*.45+2.)),k2=smoothstep(.68,.74,dn3(p*.5+12.)),k3=smoothstep(.74,.79,dn3(p*.55+22.))*stp;
      float ck=min(1.,(1.-smoothstep(cw,aw,d1))*k1+(1.-smoothstep(cw,aw,d2))*k2+(1.-smoothstep(cw,aw,d3))*k3)*(1.-inst),
        gv=min(1.,(1.-smoothstep(.0,.02,d1))*k1+(1.-smoothstep(.0,.02,d2))*k2+(1.-smoothstep(.0,.045,d3))*k3)*(1.-inst);
      c*=(1.-.8*ck*fd(px,.04))*(1.-.12*gv);
      float sf=vA.x,fw=max(fwidth(sf),1e-4),sh0=0.,lip=0.,fr=0.,stA=0.;
      for(int i=0;i<2;i++){float d=sf-(i==0?.3:.62),a0=smoothstep(-fw,fw,d),wt=i==0?.5:1.;stA+=a0*wt;
        sh0+=wt*(1.-a0)*smoothstep(-.1,0.,d)*smoothstep(-.1,0.,d);lip+=wt*a0*(1.-smoothstep(0.,.015+fw,d));fr+=(1.-a0)*smoothstep(-.3,-.04,d);}
      c*=(1.+.1*fr)*(1.-.22*sh0)*(1.+.2*lip);
      c=mix(c,vec3(.15,.11,.08),(1.-ao)*(1.-ao)*.55*smoothstep(-.2,.6,up));
      diffuseColor.rgb=c*(1.-.5*uWet*(1.-.4*lc));`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {float h=(g1-.5)*.0004*fd(px,.015)+(g3-.5)*.0008*fd(px,.04)+(tl-1.)*.003*fd(px,.03)-mi*.00015+(dn3(p*7.)-.5)*.006*fd(px,.12)+(dn3(p*2.)-.5)*.025*fd(px,.4)
        -ck*.008-gv*.005-pt*.008-pp*.0008+lc*.0015+stA*.004;${DBUMP}}`)
    .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.86-.1*fe-.28*qz-.45*mi+.1*lc+.1*ck,.3,1.);roughnessFactor=mix(roughnessFactor,mix(.34,.08,pt),uWet*(1.-lc));`)};
withSoft(rockM,"serRockS");
/* the tops of the pride rock, rasterised from its triangles onto a 10 cm grid: the rock a lion stands, sits or lies on.
   fp marks the whole footprint, its bulging sides included, for the paths (55-nav.js) */
const RK={x0:7.6,z0:-5,d:.1,nx:146,nz:135};RK.a=new Float32Array(RK.nx*RK.nz).fill(-99);RK.fp=new Uint8Array(RK.nx*RK.nz);
/* b: the lowest underside over each cell; rf: where that leaves headroom over the ground, the roof of the overhang */
RK.b=new Float32Array(RK.nx*RK.nz).fill(1e9);RK.rf=new Float32Array(RK.nx*RK.nz).fill(-1e9);
/* sol: the stone standing on the ground itself (the pillar, the blocks), never walked under */
RK.sol=new Uint8Array(RK.nx*RK.nz);
/* the level the rock is read at: a lion goes up onto the slab, every other animal walks the ground under the overhang */
let RKY=1e9;
function rkRaster(g,M,solid){const P=g.attributes.position,I=g.index.array,w=new Float32Array(P.count*3),{x0,z0,d,nx,nz,a,fp,b,sol}=RK;
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(M);w[i*3]=_v.x;w[i*3+1]=_v.y;w[i*3+2]=_v.z}
  for(let t=0;t<I.length;t+=3){const A=I[t]*3,B=I[t+1]*3,C=I[t+2]*3,ax=w[A],ay=w[A+1],az=w[A+2];
    const ux=w[B]-ax,uy=w[B+1]-ay,uz=w[B+2]-az,vx=w[C]-ax,vy=w[C+1]-ay,vz=w[C+2]-az,den=ux*vz-uz*vx;if(Math.abs(den)<1e-9)continue;
    /* only faces that look at the sky carry weight; the steep flanks only mark the footprint */
    const nl=Math.hypot(uy*vz-uz*vy,den,ux*vy-uy*vx),up=Math.abs(den)>.3*nl,dn=den>.3*nl;
    const i0=Math.max(0,Math.ceil((Math.min(ax,ax+ux,ax+vx)-x0)/d)),i1=Math.min(nx-1,Math.floor((Math.max(ax,ax+ux,ax+vx)-x0)/d)),
      j0=Math.max(0,Math.ceil((Math.min(az,az+uz,az+vz)-z0)/d)),j1=Math.min(nz-1,Math.floor((Math.max(az,az+uz,az+vz)-z0)/d));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=x0+i*d-ax,pz=z0+j*d-az,s=(px*vz-pz*vx)/den,r=(ux*pz-uz*px)/den;
      if(s<-1e-4||r<-1e-4||s+r>1+1e-4)continue;const k=j*nx+i;fp[k]=1;if(solid)sol[k]=1;if(up){const y=ay+s*uy+r*vy;if(y>a[k])a[k]=y;if(dn&&y<b[k])b[k]=y}}}}
/* the rock's height here, or -99 off it; along a top's edge the higher sample wins, so a foot is never set inside the stone */
function rkH(x,z){const{x0,z0,d,nx,nz,a}=RK,fx=(x-x0)/d,fz=(z-z0)/d;if(fx<0||fz<0||fx>=nx-1||fz>=nz-1)return-99;
  const i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*nx+i,p=a[k],q=a[k+1],r=a[k+nx],s=a[k+nx+1];
  if(RKY<RK.rf[k+(tx>.5?1:0)+(tz>.5?nx:0)])return-99;
  return p>-90&&q>-90&&r>-90&&s>-90?(p*(1-tx)+q*tx)*(1-tz)+(r*(1-tx)+s*tx)*tz:Math.max(p,q,r,s)}
/* what an animal stands on: the ground, or the rock where a boulder top rises above it */
const gS=(x,z)=>Math.max(gH(x,z),rkH(x,z));
/* the pride rock's stone: the kopje's granite, peeling in sheets. Triplanar-mapped on every face from a photographed CC0 set
   (Poly Haven's rock_boulder_cracked, a sun-baked cracked boulder): its relief, normal and AO/roughness, with the hue left
   to the vertex colour (the cliff_side set loaded with it is the terrain's, for the island's cliffs). aSt carries, per
   vertex: depth below the piece's top, the occlusion baked from the rock itself, the piece's seed, how much sky it sees;
   aSb the sheet it is in (sheets thicken with depth, as the unloading joints of a dome do). Over the photograph: the
   coarse crystals, each sheet's seam with its shade and spalled lip, iron stains bleeding from the seams, grey weathered
   faces, dark damp joints, orange and grey-green lichen and moss on the tops, dust blown onto the flats, sun-polished tops
   and rough dusty sides, and the dark varnish that stains the faces under an overhang */
const prU={uWet:terU.uWet,uG:trU.uG,uHasT:terU.uHasT,uTs:terU.uTs,uNs:terU.uNs,uRs:terU.uRs,uTt:{value:null},uNt:{value:null},uRt:{value:null}};
{const K=[["uTs","side_c",1],["uNs","side_n",0],["uRs","side_r",0],["uTt","top_c",1],["uNt","top_n",0],["uRt","top_r",0]];
  Promise.all(K.map(([,f,s])=>loadTex("assets/tex/ser_rock_"+f+".jpg").then(t=>{if(!s){t.colorSpace="";t.needsUpdate=true}return t})))
    .then(ts=>{ts.forEach((t,i)=>prU[K[i][0]].value=t);prU.uHasT.value=1}).catch(()=>{})}
const prM=new T.MSM({vertexColors:true,roughness:.9,metalness:0});
prM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,prU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aSt;attribute float aSb;varying vec3 vPr,vON,vAX,vAY,vAZ;varying float vUp,vSb;varying vec4 vS;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvPr=position;vUp=normal.y;vS=aSt;vSb=aSb;vON=normal;vAX=normalize(normalMatrix*vec3(1.,0.,0.));vAY=normalize(normalMatrix*vec3(0.,1.,0.));vAZ=normalize(normalMatrix*vec3(0.,0.,1.));");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uWet,uG,uHasT;uniform sampler2D uTt,uNt,uRt;varying vec3 vPr,vON,vAX,vAY,vAZ;varying float vUp,vSb;varying vec4 vS;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 p=vPr;float px=length(fwidth(p)),tp=vS.w,up=vUp*(.3+.7*tp),ao=vS.y,sd=vS.z,stp=1.-smoothstep(.45,.85,abs(vUp))*tp;
      /* the photographs, projected along the three axes and blended by the normal, mirrored on the far faces */
      vec3 on=normalize(vON),bw=pow(abs(on),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 sg=sign(on+1e-4);vec2 o2=vec2(sd*7.3,sd*3.1);
      vec2 uX=vec2(p.z*sg.x,-vS.x)/2.3+o2,uZ=vec2(-p.x*sg.z,-vS.x)/2.3+o2.yx,uY=vec2(p.x*sg.y,p.z)/1.25+o2;
      vec3 tA=vec3(1.),tN=on;float tAo=1.,tR=.9;
      if(uHasT>.5){vec2 uXt=vec2(p.z*sg.x,p.y)/1.4+o2,uZt=vec2(-p.x*sg.z,p.y)/1.4+o2.yx;
        vec3 cx=texture2D(uTt,uXt).rgb,cz=texture2D(uTt,uZt).rgb,cy=texture2D(uTt,uY).rgb,ct=cx*bw.x+cz*bw.z+cy*bw.y;
        vec3 rx=texture2D(uRt,uXt).rgb,rz=texture2D(uRt,uZt).rgb,ry=texture2D(uRt,uY).rgb;
        float lt=dot(ct,vec3(.2126,.7152,.0722))/.3474;tA=clamp(mix(vec3(lt),ct/vec3(.521,.313,.17),.06),.2,2.4);
        tAo=rx.r*bw.x+rz.r*bw.z+ry.r*bw.y;tR=rx.g*bw.x+rz.g*bw.z+ry.g*bw.y;
        vec3 nX=texture2D(uNt,uXt).xyz*2.-1.,nZ=texture2D(uNt,uZt).xyz*2.-1.,nY=texture2D(uNt,uY).xyz*2.-1.;
        nX.x*=sg.x;nZ.x*=-sg.z;nY.x*=sg.y;nX.xy*=1.15;nZ.xy*=1.15;nY.xy*=1.2;
        nX=vec3(nX.xy+on.zy,abs(nX.z)*on.x);nY=vec3(nY.xy+on.xz,abs(nY.z)*on.y);nZ=vec3(nZ.xy+on.xy,abs(nZ.z)*on.z);
        tN=normalize(nX.zyx*bw.x+nY.xzy*bw.y+nZ.xyz*bw.z);}
      /* the sheets: each its own faint tone; vS.x counts down through them, so a seam follows the curve of the top */
      float Ln=vSb+.04*dn3(p*3.),bi=floor(Ln),lf=fract(Ln),bt=dh2(vec2(bi,sd*13.));
      vec3 c=diffuseColor.rgb*mix(vec3(1.),tA,.75)*mix(1.,tAo,.5)*mix(vec3(.97,.98,1.),vec3(1.03,1.,.96),bt);
      /* coarse granite: cream-pink feldspar crystals, grey glassy quartz between them, black mica flecks */
      float g3=dn3(p*30.+1.3),g1=dn3(p*85.+5.),g2=dn3(p*170.+9.),g4=dn3(p*110.+3.);
      float fe=(.55*smoothstep(.62,.68,g1)+.45*smoothstep(.8,.84,g3))*fd(px,.025),qz=smoothstep(.6,.66,g4)*(1.-fe)*fd(px,.02),
        mi=smoothstep(.2,.14,g2)*fd(px,.012),spk=(dh3(floor(p*300.))-.5)*fd(px,.003);
      c=mix(c,c*vec3(1.26,1.15,1.04)+vec3(.025,.017,.01),fe*.7);c=mix(c,c*vec3(.74,.77,.82),qz*.55);c*=(1.-.65*mi)*(1.+.3*spk);
      c*=.94+.12*dn3(p*1.3+sd*5.);
      /* the sheeting joint along each sheet's top: a dark open seam with the shade of the lip over it, the sheet's foot
         a paler fresh break where its edge has spalled; iron leaches out of the seams as rusty stains running down */
      float pw=fwidth(Ln)+1e-4,sv=smoothstep(.35,.65,dn3(p*.5+sd*3.)),pl=(1.-smoothstep(0.,.025+pw,lf))*(.6+.4*sv)*smoothstep(1.4,.35,vS.x),
        sh=smoothstep(.16,0.,lf)*(1.-pl)*smoothstep(1.4,.35,vS.x),fb2=smoothstep(.8,.98,lf)*smoothstep(.4,.7,dn3(p*1.7+sd))*stp;
      c*=(1.-.7*pl*stp*fd(px,.03))*(1.-.22*sh*stp);c=mix(c,c*vec3(1.1,1.07,1.03),fb2*.5);
      float ir=smoothstep(.62,.8,dn3(vec3(p.x*1.4,p.y*.25,p.z*1.4)+sd*7.))*smoothstep(.55,0.,lf)*stp;c*=mix(vec3(1.),vec3(1.12,.88,.7),ir*.6);
      float g0=dn3(p*60.+5.);
      /* faces turned to the weather go grey; the tops bake paler in the sun and take the dust */
      float gw=smoothstep(.42,.68,dn3(p*.55+sd*4.)+.15*dn3(p*3.))*(1.-smoothstep(.45,.85,up));c=mix(c,vec3(dot(c,vec3(.36,.4,.24)))*vec3(1.04,1.,.97)*1.12,gw*.38);
      float sb=smoothstep(.6,.95,up);c*=mix(vec3(1.),vec3(1.08,1.,.9),sb);
      c=mix(c,vec3(.56,.44,.32)*(.85+.3*g0),smoothstep(.5,.9,up)*smoothstep(.35,.65,dn3(p*.9+20.)+.2*dn3(p*6.))*.36);
      /* rain streaks down the faces from the lips, and desert varnish under the overhangs */
      float sk=smoothstep(.5,.75,dn3(vec3(p.x*6.,p.y*.35,p.z*6.)+sd*3.))*(.5+.5*dn3(vec3(p.x*24.,p.y*1.1,p.z*24.)))*stp;c=mix(c,c*vec3(.42,.38,.36),sk*.6);
      float ov=smoothstep(-.15,-.65,vUp);c=mix(c,c*vec3(.5,.44,.4),ov*.7);
      float cw=.005+.004*dn3(p*6.),aw=cw+px*.8,
        d1=abs(fract(dot(p.xz,vec2(.81,.59))*.6+.2*dn3(p*.7+1.)+sd*.61)-.5)/.6,
        d2=abs(fract(dot(p.xz,vec2(-.59,.81))*.5+.25*dn3(p*.6+5.)+sd*.37)-.5)/.5,
        k1=smoothstep(.55,.65,dn3(p*.5+2.)),k2=smoothstep(.62,.7,dn3(p*.55+12.));
      float ck=min(1.,(1.-smoothstep(cw,aw,d1))*k1+(1.-smoothstep(cw,aw,d2))*k2),
        gv=min(1.,(1.-smoothstep(0.,.05,d1))*k1+(1.-smoothstep(0.,.05,d2))*k2);
      /* the joints and the deep cracks of the photographs hold the damp: dark, and smooth where wet */
      float wc=max(ck,smoothstep(.55,.2,tAo));c*=(1.-.75*ck*fd(px,.04))*(1.-.2*gv);c=mix(c,c*vec3(.45,.42,.4),wc*.5);
      float lfn=dn3(p*85.+7.),lo=smoothstep(.9,.93,dn3(p*4.4+11.)+.3*dn3(p*14.+2.)+.14*dn3(p*45.)+.08*(lfn-.5))*smoothstep(.3,.75,up)*(.4+.6*smoothstep(.35,.6,dn3(p*.6+9.))),
        lg=smoothstep(.95,.98,dn3(p*3.6+29.)+.32*dn3(p*12.+6.)+.16*dn3(p*40.+1.)+.08*(lfn-.5))*smoothstep(-.35,.35,up)*smoothstep(.3,.55,dn3(p*.7+3.));
      lo*=(.4+.6*ao)*(.55+.45*smoothstep(.25,.55,dn3(p*60.+3.)));lg*=(.4+.6*ao)*(.6+.4*smoothstep(.3,.6,lfn));float lc=max(lo,lg);
      c=mix(c,vec3(.3,.32,.24)*(.75+.5*dn3(p*60.+4.)),lg*.6);c=mix(c,mix(vec3(.64,.36,.08),vec3(.52,.42,.14),smoothstep(.4,.7,dn3(p*9.+5.)))*(.65+.7*dn3(p*70.)),lo*.8);
      float mo=smoothstep(.68,.8,dn3(p*.8+41.)+.28*dn3(p*5.+3.)+.1*dn3(p*28.))*smoothstep(.6,.92,up)*(.6+.4*ao)*(.55+.45*uG);
      c=mix(c,mix(vec3(.17,.15,.08),vec3(.14,.22,.06),uG)*(.7+.6*dn3(p*36.+8.)),mo*.45);lc=max(lc,mo);
      c=mix(c,vec3(.12,.1,.08),(1.-ao)*(1.-ao)*.55);
      diffuseColor.rgb=c*(1.-.5*uWet*(1.-.4*lc));`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      if(uHasT>.5)normal=normalize(mat3(vAX,vAY,vAZ)*tN);
      {float h=(g1-.5)*.0004*fd(px,.015)+(g3-.5)*.0007*fd(px,.04)-mi*.00015+(dn3(p*7.)-.5)*.004*fd(px,.12)-ck*.006-gv*.004-pl*stp*.006+lc*.0015;${DBUMP}}`)
    .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=clamp(mix(.55+.5*tR,.42+.4*tR,sb)+.08*gw+.06*lc+.05*(1.-sb)*(1.-ov)-.22*qz-.4*mi,.3,1.);
      roughnessFactor=mix(roughnessFactor,.45,wc*.6);roughnessFactor=mix(roughnessFactor,.3,uWet*(1.-lc));`)};
withSoft(prM,"serPrideS");
/* the pride rock (PRS, 15-layout.js), each piece lofted through rings across its length. A ring is a rounded box (a
   superellipse) set on a frame: centre, across, up, half-width and half-height; the slab's rings stand upright, its top
   following prTop and its underside lying in the ground at the back, then sweeping up under the overhang. Then it is
   weathered: the beds, a hand to a forearm thick, each stand proud or sit back along the flanks (the hard ones as fins),
   the wind has scooped hollows (tafoni) out of the soft ones and honeycombed the overhang's roof, the joints cut down
   across it as deep clefts (the rings crowd in round each one), and corners, edges and ends have broken away along flat
   fracture planes. Fallen slabs lie at its foot (PRS) among talus chipped off it. Each vertex's occlusion is marched
   through the rock's own height raster (RK) and the ground, so crevices, clefts and the shade under the overhang come
   from the stone itself */
function prideRock(tufts){const A=acc(),I4=new T.M4(),main=PRS[0],up=new V3(0,1,0),fb=(x,y,z,o)=>fbm3(x+o,y,z,2)-.5,
    fr=s=>{const v=Math.sin(s*127.1)*43758.5453;return v-Math.floor(v)};
  /* round the section: the top, one side, the underside, the other side; the underside is flat and mostly in the ground,
     so it takes a few points only */
  const sqP=(q,b)=>{const s=(1-b)/2-.24;return q<.24?[-1+q/.12,1]:q<.24+s?[1,1-2*(q-.24)/s]:q<.24+s+b?[1-2*(q-.24-s)/b,-1]:[-1,-1+2*(q-.24-s-b)/s]};
  const slab=(p,t)=>{const[cx,cz]=prAt(p,t,0),[hx,hz]=prH(p),top=prTop(p,t),tn=1-1.7*PRL/p.l;
    let hw=mix(p.l0,p.l1,t)*.5*(1+.14*fb(t*3,0,0,p.sd*7)),th=mix(p.t0,p.t1,ss(.2,1,t))*(1+.25*fb(t*4,1,0,p.sd*3));
    if(t>tn){const q=(t-tn)/(1-tn),k=Math.sqrt(Math.max(0,1-q*q));hw*=.18+.82*Math.pow(k,.8);th*=.55+.45*k}
    const g=Math.min(gH(cx,cz),gH(cx+hz*hw,cz-hx*hw),gH(cx-hz*hw,cz+hx*hw))-.45,k=ss(p.c0,p.c1,t),bot=mix(g,top-th,1-(1-k)**2);
    return{C:new V3(cx,(top+bot)/2,cz),L:new V3(hz,0,-hx),U:up,hw,hh:(top-bot)/2,yr:top}};
  const blk=(p,t)=>{const[hx,hz]=prH(p),[ox,oz]=prW(p.s,p.u),tc=t-.5,cx=ox+hx*p.l*tc,cz=oz+hz*p.l*tc,g=gH(ox,oz),q=Math.abs(tc)*2;
    let top=g+p.h*.8+p.tl*p.l*tc,bot=g-.3,hw=p.w*.5*(1+.16*fb(t*2.5,0,0,p.sd*5));
    if(q>.55){const k=Math.sqrt(Math.max(0,1-((q-.55)/.45)**2));hw*=.3+.7*k;top=bot+(top-bot)*(.4+.6*k)}
    return{C:new V3(cx,(top+bot)/2,cz),L:new V3(hz,0,-hx),U:up,hw,hh:(top-bot)/2,yr:top}};
  const pB=new V3(...[prW(PRS[5].s,PRS[5].u)].map(([x,z])=>[x,gH(x,z)-.4,z])[0]),
    pT=(()=>{const t=PRS[5].s1/main.l,f=slab(main,t),[x,z]=prW(PRS[5].s1,PRS[5].u1);return new V3(x,f.C.y-f.hh+.35,z)})(),
    pA=pT.clone().sub(pB).normalize(),pL=new V3().crossVectors(pA,up).normalize(),pU=new V3().crossVectors(pL,pA).normalize();
  const pil=(p,t)=>{const f=1.3-.5*ss(0,.4,t)+.2*ss(.75,1,t);
    return{C:pB.clone().lerp(pT,t),L:pL,U:pU,hw:p.w*.5*f*(1+.1*fb(t*3,0,0,p.sd)),hh:p.d*.5*f,yr:pT.y}};
  /* the distance to the nearest of points scattered one to a cell: the wind's hollows are its pits */
  const wor=(x,y,z)=>{const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let m=9;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const i=ix+a,j=iy+b,k=iz+c,h=i*12.71+j*31.17+k*7.47;
      const dx=i+fr(h)-x,dy=j+fr(h+1.93)-y,dz=k+fr(h+4.79)-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d}return Math.sqrt(m)};
  /* a flat break: everything past the plane is pressed back onto it, only within span metres along the piece of where it was struck */
  const cut=(v,FP,s)=>{for(const f of FP){const e=v.dot(f.n)-f.d;if(e<=0)continue;const w=f.span?1-ss(f.span*.5,f.span,Math.abs(s-f.s)):1;if(w>0)v.addScaledVector(f.n,-e*w)}};
  const PC=[];
  for(const p of PRS){if(p.k==="pil")continue;const sl=p.k==="slab",sm=p.k==="blk"&&p.l<1.2,fn=sl?slab:p.k==="pil"?pil:blk,r=lcg(p.sd*97+5),len=p.k==="pil"?pT.distanceTo(pB):p.l,
      N0=sl?Math.round(p.l*(MOB?4:9)):p.k==="pil"?(MOB?7:11):sm?(MOB?6:8):(MOB?8:11),
      M=sl?(MOB?24:44):p.k==="pil"?(MOB?13:22):sm?(MOB?10:18):(MOB?14:24),QB=p.k==="pil"?.24:sl?.11:.1,E=sl?3.6:p.k==="pil"?3:2.7,
      P=[],Ix=[],X4=[],SB=[],JT=p.k==="pil"?[]:sl?[.2+.12*r(),.45+.1*r(),.93+.03*r()]:[.3+.4*r()];
    /* the rings: evenly along it, and crowded round each joint so its cleft has a floor and two walls */
    let ts=[];for(let i=0;i<=N0;i++)ts.push(i/N0);for(const j of JT)for(const d of[-.12,-.06,-.025,0,.025,.06,.12])ts.push(j+d/len);
    ts=ts.filter(t=>t>=0&&t<=1).sort((a,b)=>a-b).filter((t,i,a)=>!i||t-a[i-1]>.004);const N=ts.length-1;
    /* the sheets granite peels in, counted down from the piece's top: a forearm to a stride thick, thicker the deeper */
    const BT=[0];for(let k=0;BT[BT.length-1]<9;k++)BT.push(BT[BT.length-1]+(.2+.22*fr(k*7.31+p.sd*1.9)+.05*k)*(sl?1:.8));
    const bed=L=>{L=Math.max(0,L);let i=0;while(i<BT.length-2&&BT[i+1]<=L)i++;return[i,(L-BT[i])/(BT[i+1]-BT[i])]};
    /* the breaks: chips off the top and bottom edges and the flanks, and the ends broken square (the slab's nose, both ends of a block);
       the top corners of the main slab stay whole where the lions climb its tail and lie on it */
    const FP=[],Ax=new V3(),nC=sl?(MOB?8:11):p.k==="pil"?3:sm?2:4;
    for(let q=0;q<nC+(sl?1:p.k==="pil"?0:2);q++){const end=q>=nC,tk=end?(sl?1:q-nC):.04+.92*r(),f=fn(p,cl(tk,.001,.999));
      if(p.k==="pil")Ax.copy(pA);else{const[hx,hz]=prH(p);Ax.set(hx,0,hz)}
      const n=new V3(),sg=r()<.5?-1:1;let Q,cu;
      if(end){const e=tk>.5?1:-1;n.copy(Ax).multiplyScalar(e).addScaledVector(f.U,.15+.4*r()).addScaledVector(f.L,(r()-.5)*.7).normalize();Q=f.C;cu=(sl?.12:.08)+.12*r();
        FP.push({n,d:n.dot(Q)-cu,s:tk*len,span:0});continue}
      let yc=r()<.6?1:r()<.5?0:-.55;if(p===main&&(tk<.45||tk>.58&&tk<.95)&&yc===1)yc=0;
      n.copy(f.L).multiplyScalar(sg*(.55+.45*r())).addScaledVector(f.U,yc>.5?.4+.6*r():yc<0?-(.2+.4*r()):(r()-.5)*.5).addScaledVector(Ax,(r()-.5)*.9).normalize();
      Q=f.C.clone().addScaledVector(f.L,sg*f.hw).addScaledVector(f.U,f.hh*yc);cu=(.04+.13*r())*(sl?1.2:1)*Math.min(1,f.hw/.5)*(p===main&&tk<.45?.5:1);
      FP.push({n,d:n.dot(Q)-cu,s:tk*len,span:.35+.8*r()})}
    for(let i=0;i<=N;i++){const t=ts[i],f=fn(p,t);
      for(let k=0;k<M;k++){let[x,y]=sqP(k/M,QB);const d=Math.pow(Math.abs(x)**E+Math.abs(y)**E,1/E);x/=d;y/=d;
        _v.copy(f.C).addScaledVector(f.L,x*f.hw).addScaledVector(f.U,y*f.hh);
        const L0=f.yr-_v.y,Ld=L0+.07*Math.sin(L0*6.1+p.sd)+.06*fb(_v.x*.8,_v.y*.5,_v.z*.8,p.sd),[bi,bf]=bed(Ld),
          bh=fr(bi*7.31+p.sd*1.9),sw=ss(.5,.88,Math.abs(x))*(1-ss(.88,.99,y));
        const jt=JT.reduce((s,j)=>s+Math.exp(-((((t-j)*len)/.075)**2)),0);
        /* each sheet's top edge is a joint the face is set back along, its foot a lip standing proud of the sheet below
           where that one has spalled; a few weathering pits (tafoni) on the shaded faces */
        const hol=ss(.55,.14,wor(_v.x/.34,_v.y/.26,_v.z/.34))*ss(.5,.68,fbm3(_v.x*.5+p.sd,_v.y*.5,_v.z*.5,2))*(1-ss(.4,.8,y))*(bh<.5?1:.3);
        const sj=1-ss(0,.22,bf),lp=ss(.72,.97,bf)*(bh>.45?1:.4);
        const ins=(.045*sj-.03*lp+.03*fb(_v.x*1.2,_v.y*1.6,_v.z*1.2,p.sd*3)+.2*jt*Math.min(1,f.hw/1.1)*(1-.75*ss(.5,.9,y))+.07*hol*Math.min(1,f.hw/.6))*sw;
        _v.addScaledVector(f.L,-Math.sign(x)*ins);
        if(y>.55&&jt>.04)_v.y-=.17*jt*ss(.55,.9,y)*(.45+.55*ss(.2,.9,Math.abs(x)));
        _v.addScaledVector(f.L,x*(.14*fb(_v.x*.7,_v.y*.7,_v.z*.7,p.sd*9)*f.hw/2+.06*fb(_v.x*1.8,_v.y*6,_v.z*1.8,p.sd*4)*sw));
        if(y>.85)_v.y+=(.035*(1-x*x)+.04*fb(_v.x*1.3,0,_v.z*1.3,p.sd*2))*(sl?1:.6);
        else if(y<-.7&&sl)_v.y+=.12*fb(_v.x*1.6,_v.y,_v.z*1.6,p.sd*4)*ss(.3,.7,t)+.07*ss(.55,.15,wor(_v.x/.22,_v.y/.22,_v.z/.22))*ss(.35,.7,t);
        cut(_v,FP,t*len);
        P.push(_v.x,_v.y,_v.z);X4.push(Ld,1,p.sd/11,ss(.55,.95,y));SB.push(bi+bf)}}
    for(let i=0;i<N;i++)for(let k=0;k<M;k++){const a=i*M+k,b=i*M+(k+1)%M;Ix.push(a,b,a+M,b,b+M,a+M)}
    for(const[i,s]of[[0,-1],[N,1]]){const f=fn(p,ts[i]),c=P.length/3;_v.copy(f.C).addScaledVector(f.C.clone().sub(fn(p,cl(ts[i]-s*.04,0,1)).C),.4);cut(_v,FP,ts[i]*len);
      P.push(_v.x,_v.y,_v.z);X4.push(f.yr-_v.y,1,p.sd/11,.5);SB.push(bed(f.yr-_v.y).reduce((a,b)=>a+b));for(let k=0;k<M;k++)s<0?Ix.push(c,(k+1)%M,k):Ix.push(c,N*M+k,N*M+(k+1)%M)}
    /* one face in the middle of the top tells which way the loop winds; outward it must face */
    {const k=Math.round(M*.15),i=N>>1,a=i*M+k,b=i*M+k+1,c=a+M,v=j=>new V3(P[j*3],P[j*3+1],P[j*3+2]),
      n=new V3().crossVectors(v(b).sub(v(a)),v(c).sub(v(a)));if(n.dot(fn(p,ts[i]).U)<0)for(let j=0;j<Ix.length;j+=3)[Ix[j+1],Ix[j+2]]=[Ix[j+2],Ix[j+1]]}
    const g=geoFrom(P,null,null,Ix);rkRaster(g,I4,!sl);PC.push({p,g,X4,SB});
    /* grass in the cracks along the top's edges and round the foot, where soil collects */
    if(sl)for(let t=.06;t<.84;t+=.05)for(const sg of[-1,1]){const f=slab(p,t),u=sg*(f.hw-.28*PRB-.15*r()),x=f.C.x+f.L.x*u,z=f.C.z+f.L.z*u;
      if(r()<.55&&!LION_BEDS.some(b=>Math.hypot(x-b[0],z-b[1])<.95))tufts.push([x,0,z,.25+.35*r(),1])}
    const fp=PRF[PRS.indexOf(p)];for(let k=0;k<(sl?10:4);k++){const a=r()*TAU,c=Math.cos(fp[5]),s=Math.sin(fp[5]),lu=Math.cos(a)*(fp[2]+.15),lv=Math.sin(a)*(fp[4]+.15),
      x=fp[0]+lu*c+lv*s,z=fp[1]-lu*s+lv*c;tufts.push([x,0,z,.45+.3*r(),1])}}
  /* talus: chips and blocks broken off the rock, lying round its foot under the overhang and the flanks, half sunk in the
     soil; none on the lions' way up at the back of the slab or onto the ledge */
  const r=lcg(7177),root0=prW(0,0),ledge0=prW(PRS[1].s,PRS[1].u),TL=[];
  for(let c=0;c<900&&TL.length<(MOB?10:32);c++){const i=r()<.6?0:r()<.3?1:2+Math.floor(r()*(PRS.length-2));const fp=PRF[i];if(!fp)continue;
    const a=r()*TAU,ex=1+(.06+.4*r()*r())/Math.max(.3,Math.min(fp[2],fp[4])),cy=Math.cos(fp[5]),sy=Math.sin(fp[5]),lu=Math.cos(a)*fp[2]*ex,lv=Math.sin(a)*fp[4]*ex,
      x=fp[0]+lu*cy+lv*sy,z=fp[1]-lu*sy+lv*cy;
    if(inBould(x,z,.02)||Math.hypot(x-root0[0],z-root0[1])<1.4||Math.hypot(x-ledge0[0],z-ledge0[1])<1||TL.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]+.12))continue;
    TL.push([x,z,(.05+.2*r()*r())*(i===0?1.2:1)])}
  for(const[x,z,s0]of TL){const g=new T.Sphere(1,MOB?5:7,MOB?3:4),Pq=g.attributes.position,sd=x*3.7+z,jn=new V3(Math.cos(sd),.6,Math.sin(sd)).normalize(),jm=new V3(-Math.sin(sd*1.3),-.2,Math.cos(sd*1.3)).normalize();
    for(let i=0;i<Pq.count;i++){_v.fromBufferAttribute(Pq,i).multiplyScalar(1+.3*(fbm3(_v.x*1.4+sd,_v.y*1.4,_v.z*1.4,2)-.5));
      for(const[nn,dd]of[[jn,.45],[jm,.55]]){const e=_v.dot(nn)-dd;if(e>0)_v.addScaledVector(nn,-e)}Pq.setXYZ(i,_v.x*s0*1.2,_v.y*s0*.65,_v.z*s0)}
    g.deleteAttribute("uv");g.computeVertexNormals();const Mq=new T.M4().compose(_v.set(x,gH(x,z)+s0*.12,z),new Q4().setFromAxisAngle(_yAx,sd*5),_v2.set(1,1,1));
    g.applyMatrix4(Mq);const X4=[],SB=[];for(let i=0;i<Pq.count;i++){const Ld=.3+s0-(Pq.getY(i)-gH(x,z));X4.push(Ld,1,fr(sd)*.9,.5);SB.push(Ld/.2)}
    PC.push({p:null,g,X4,SB,tal:1})}
  /* the occlusion: a dozen rays over each vertex's hemisphere marched through the rock's tops and undersides and the ground */
  const{x0,z0,d:rd,nx:rnx,nz:rnz,a:ra,b:rb,fp:rfp}=RK,GG=new Float32Array(rnx*rnz);
  for(let j=0;j<rnz;j++)for(let i=0;i<rnx;i++)GG[j*rnx+i]=gH(x0+i*rd,z0+j*rd);
  const solid=(x,y,z)=>{const i=Math.round((x-x0)/rd),j=Math.round((z-z0)/rd);if(i<0||j<0||i>=rnx||j>=rnz)return y<gH(x,z);const k=j*rnx+i;
    if(y<GG[k])return true;return rfp[k]&&ra[k]>-90&&y<ra[k]&&(rb[k]>1e8||y>rb[k]-.03)};
  const DIRS=[];for(let k=0;k<12;k++){const ct=Math.sqrt(1-(k+.5)/12),st=Math.sqrt(1-ct*ct),a=k*2.39996;DIRS.push([Math.cos(a)*st,ct,Math.sin(a)*st])}
  const STEPS=[.05,.11,.19,.3,.45,.65,.9],tg=new V3(),bt=new V3(),nr=new V3(),pp=new V3();
  const occl=(X,Y,Z,n)=>{tg.set(Math.abs(n.y)<.9?0:1,Math.abs(n.y)<.9?1:0,0).cross(n).normalize();bt.crossVectors(n,tg);let v=0;
    for(const[a,b,c]of DIRS){nr.copy(tg).multiplyScalar(a).addScaledVector(n,b).addScaledVector(bt,c);let h=1;
      for(const s of STEPS){pp.set(X,Y,Z).addScaledVector(n,.035).addScaledVector(nr,s);if(solid(pp.x,pp.y,pp.z)){h=s/1.1;break}}v+=h}
    return v/DIRS.length};
  const wd=new V3(Math.cos(2.6),0,Math.sin(2.6)),nn=new V3();
  for(const{p,g,X4,SB,tal}of PC){const Pg=g.attributes.position,Nn=g.attributes.normal,Cc=[];
    for(let i=0;i<Pg.count;i++){const X=Pg.getX(i),Y=Pg.getY(i),Z=Pg.getZ(i),gh=gH(X,Z),n1=fbm3(X*.6+(p?p.sd:3),Y*.8,Z*.6,3);nn.fromBufferAttribute(Nn,i);const ny=nn.y;
      let ao=occl(X,Y,Z,nn)*(.8+.2*ss(-.75,.55,ny))*(.72+.28*ss(-.1,.6,Y-gh));if(p&&p.k==="pil")ao*=.85;
      const warm=cl(.75*ss(.25,.85,ny)*X4[i*4+3]+.45*ss(.45,.7,n1)*ss(-.5,0,ny),0,1),c=sC(.54,.48,.42).lerp(sC(.7,.6,.49),warm);
      c.multiplyScalar(.85+.3*fbm3(X*1.6,Y*1.6,Z*1.6,2));c.lerp(sC(.42,.35,.3),ss(-.15,-.75,ny)*.5);
      /* the faces the weather comes from have gone grey */
      c.lerp(sC(.52,.5,.47),ss(.2,.7,-nn.dot(wd))*ss(.4,.65,n1)*.35);
      c.lerp(sC(.36,.29,.21),ss(.4,0,Y-gh)*.55);c.multiplyScalar(.5+.5*ao);Cc.push([c.r,c.g,c.b]);X4[i*4+1]=ao}
    accAdd(A,g,null,i=>Cc[i],{aSt:{n:4,v:i=>X4.slice(i*4,i*4+4)},aSb:{n:1,v:i=>[SB[i]]}})}
  for(const t of tufts)if(t[4])t[1]=gS(t[0],t[2]);
  const m=new T.Mesh(accGeo(A),prM);m.castShadow=m.receiveShadow=true;m.userData.refl=1;W.add(m);
  return m}
(function rocks(){const A=acc(),AU=acc(),M=new T.M4(),q=new Q4(),sc=new V3(),p=new V3(),nw=new V3(),fr=s=>{const v=Math.sin(s*127.1)*43758.5453;return v-Math.floor(v)};
  /* every kopje boulder as an ellipsoid, for the shade it throws into its neighbours' crevices */
  const KB=BOULD.slice(0,NKOP).map(([x,z,rx,ry,rz,yaw,,lift],i)=>({x,y:gH(x,z)+ry*.42+(lift||0),z,rx,ry,rz,c:Math.cos(yaw),s:Math.sin(yaw),i}));
  const occ=(X,Y,Z,nx,ny,nz,self)=>{let o=1,mg=9;for(const b of KB){if(b.i===self)continue;const dx=X-b.x,dy=Y-b.y,dz=Z-b.z,R=Math.max(b.rx,b.ry,b.rz)+1;
      if(dx*dx+dy*dy+dz*dz>R*R)continue;const r=Math.hypot((dx*b.c-dz*b.s)/b.rx,dy/b.ry,(dx*b.s+dz*b.c)/b.rz),gap=(r-1)*Math.min(b.rx,b.ry,b.rz);
      mg=Math.min(mg,gap);if(gap>.8)continue;const tw=-(nx*dx+ny*dy+nz*dz)/Math.hypot(dx,dy,dz);o*=1-.62*ss(.8,-.05,gap)*(.3+.7*cl(tw,0,1))}return[o,mg]};
  const tufts=[];
  /* o.half: one half of a block split down a joint, [angle of the joint's normal in the boulder's frame, gap in metres, ±1] */
  const add=(x,y,z,rx,ry,rz,yaw,sd,under,crown,o)=>{o=o||{};const big=Math.max(rx,rz)>=1.05,huge=!under&&Math.max(rx,ry,rz)>=1.6,lifted=!!o.lifted,hf=o.half,
      kp=o.kop?.78:1,ws=Math.round(kp*(under?(MOB?9:12):MOB?(huge?20:big?17:13):(huge?34:big?30:20))),hs=Math.round(kp*(under?(MOB?6:8):MOB?(huge?12:big?10:8):(huge?22:big?18:12))),th=under||lifted?Math.PI:Math.PI*.74,
      g=new T.Sphere(1,hf?Math.round(ws*.8):ws,hf?Math.round(hs*.85):hs,0,TAU,0,th),P=g.attributes.position,yC=Math.cos(th)+1e-4,
      ja=sd*2.4,jn=new V3(Math.cos(ja),.25*Math.sin(sd*1.7),Math.sin(ja)).normalize(),jd=.62+.12*Math.sin(sd*3.1),
      /* corestones weather out of the jointed granite as rounded blocks: a superellipse between a ball and a box */
      pE=under?2:o.kop?2.6+.5*fr(sd*1.7):crown?2.1+.15*fr(sd):2.2+.55*fr(sd*1.7),kE=1+.55*(Math.pow(3,.5-1/pE)-1),
      sa=new V3(.22*Math.sin(sd*5.1),1,.22*Math.cos(sd*3.7)).normalize(),hn=hf?new V3(Math.cos(hf[0]),0,Math.sin(hf[0])):null,F=new Float32Array(P.count);
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const rim=th<3&&_v.y<yC;
      if(under){const n=fbm3(_v.x*1.3+sd,_v.y*1.3,_v.z*1.3,4)-.5;_v.multiplyScalar((1+.3*n)*Math.pow(Math.pow(Math.abs(_v.x),2.6)+Math.pow(Math.abs(_v.y),2.6)+Math.pow(Math.abs(_v.z),2.6),-1/2.6)*.9);if(_v.y>.4)_v.y=.4+(_v.y-.4)*.3;F[i]=-1;P.setXYZ(i,_v.x,_v.y,_v.z);continue}
      const ax=Math.abs(_v.x),ay=Math.abs(_v.y),az=Math.abs(_v.z),f=_v.dot(sa)*(o.kop?.65:.8)+(o.kop?1.9:1.3)*(fbm3(_v.x*1.5+sd*3,_v.y*1.5,_v.z*1.5,3)-.5);
      let r=Math.pow(Math.pow(ax,pE)+Math.pow(ay,pE)+Math.pow(az,pE),-1/pE)/kE;
      r*=1+(o.kop?.27:big?.2:.14)*(fbm3(_v.x*1.1+sd,_v.y*1.1,_v.z*1.1,2)-.5)+.035*(fbm3(_v.x*3.3,_v.y*3.3+sd,_v.z*3.3,2)-.5);
      /* the onion skin: two sheets still cap the crown, each ending in a ragged lip where the next one has spalled away */
      r*=1+(o.kop?.065:.05)*ss(.27,.33,f)+(o.kop?.05:.04)*ss(.59,.65,f);F[i]=f;_v.multiplyScalar(r);
      if(_v.y<-.35)_v.y=-.35+(_v.y+.35)*.25;if(rim){_v.x*=.85;_v.z*=.85;_v.y=-.8}
      /* granite parts along joints: one flat face cut through each boulder, and its crown flaked off flat */
      const e=_v.x*jn.x+_v.y*jn.y+_v.z*jn.z-jd+.1;if(e>0)_v.addScaledVector(jn,-(e>.2?e-.1:e*e*2.5)*.9);
      if((big||o.kop)&&!crown){const e3=_v.x*jn.z-_v.z*jn.x-jd-.05;if(e3>0)_v.x-=jn.z*(e3>.2?e3-.1:e3*e3*2.5)*.8,_v.z+=jn.x*(e3>.2?e3-.1:e3*e3*2.5)*.8}
      if(hn){const e2=hf[2]*_v.dot(hn)+.02;if(e2>0)_v.addScaledVector(hn,-hf[2]*(e2>.2?e2-.1:e2*e2*2.5))}
      if(crown){const w=.24,t=_v.y-crown+w;if(t>2*w)_v.y=crown+(_v.y-crown)*.16;else if(t>0)_v.y-=.84*t*t/(4*w)}
      P.setXYZ(i,_v.x,_v.y,_v.z)}
    if(hn){const sh=-hf[2]*(.08+hf[1]/(rx+rz));for(let i=0;i<P.count;i++)P.setXYZ(i,P.getX(i)+hn.x*sh,P.getY(i),P.getZ(i)+hn.z*sh)}
    g.computeVertexNormals();q.setFromAxisAngle(_yAx,yaw);sc.set(rx,ry,rz);M.compose(p.set(x,y,z),q,sc);
    const N=g.attributes.normal,Cc=[],X4=[];
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const ly=_v.y,lh=hn?hf[2]*(_v.x*hn.x+_v.z*hn.z):0;_v.applyMatrix4(M);const X=_v.x,Y=_v.y,Z=_v.z;
      nw.set(N.getX(i)/rx,N.getY(i)/ry,N.getZ(i)/rz).applyQuaternion(q).normalize();
      let ao=1,mg=9;if(!under){const gh=gH(X,Z);[ao,mg]=occ(X,Y,Z,nw.x,nw.y,nw.z,o.self);ao*=.55+.45*ss(-.05,.55,Y-gh);
        if(hn)ao*=.3+.7*ss(-.05,.3,-lh*(rx+rz)*.5-hf[1]*.5);
        if(ao<.7&&nw.y>.3&&Y-gh>.15&&mg>.03&&!LION_BEDS.some(b=>Math.hypot(X-b[0],Z-b[1])<.95))tufts.push([X,Y,Z,ao])}
      const n=fbm3(X*.9+sd,Y*.9,Z*.9,3),tn=fr(sd*3.3),c=tn<.4?sC(.55,.5,.46):tn<.75?sC(.58,.53,.46):sC(.52,.5,.48);c.multiplyScalar(.8+.34*n);if(o.kop)c.multiplyScalar(.84).lerp(sC(.5,.4,.32),.18);
      if(under)c.multiplyScalar(.5).lerp(sC(.3,.23,.17),ss(.2,-.6,Y-underY(X,Z,islandF(X,Z)))*.5);c.lerp(sC(.22,.2,.19),ss(.32,.12,n)*.35);
      /* the foot of a boulder is stained with the soil and the wet it stands in, the crevices hold soil and shade */
      if(!under){c.lerp(sC(.34,.27,.19),ss(.45,0,Y-gH(X,Z))*.6);c.multiplyScalar(.42+.58*ao);c.lerp(sC(.28,.21,.14),(1-ao)*ss(.1,.6,nw.y)*.5)}
      Cc.push([c.r,c.g,c.b]);X4.push([F[i],ao,fr(sd*9.1),ly])}
    accAdd(under?AU:A,g,M,i=>Cc[i],{aRk:{n:4,v:i=>X4[i]}});if(!under)rkRaster(g,M)};
  /* a tor perched on the others is set down on the highest rock under its middle */
  BOULD.forEach(([x,z,rx,ry,rz,yaw,crown,lift],i)=>{let y=gH(x,z)+ry*.42+(lift||0);const o={self:i,lifted:lift>0,kop:i<NKOP},s=KSPLIT[i];
    if(lift>0){let b=-99;for(let k=0;k<16;k++){const a=k/8*TAU,d=k<8?.55:.25;b=Math.max(b,rkH(x+Math.cos(a)*d*rx,z+Math.sin(a)*d*rz))}if(b>-90){y=b+ry*.42;KB[i].y=y}}
    if(s){add(x,y,z,rx,ry,rz,yaw,i+13,false,crown,{...o,half:[s[0],s[1],1]});add(x,y,z,rx,ry,rz,yaw,i+13,false,crown,{...o,half:[s[0],s[1],-1]})}
    else add(x,y,z,rx,ry,rz,yaw,i+13,false,crown,o)});
  prideRock(tufts);
  {const{nx,a,fp}=RK;for(let k=nx;k<a.length-nx;k++)if(fp[k]&&a[k]<-90){const n=[a[k-1],a[k+1],a[k-nx],a[k+nx]].filter(v=>v>-90);if(n.length>2)a[k]=n.reduce((s,v)=>s+v,0)/n.length}
    const{x0,z0,d,b,rf}=RK;for(let k=0;k<a.length;k++)if(b[k]<1e8&&b[k]>gH(x0+(k%nx)*d,z0+Math.floor(k/nx)*d)+1)rf[k]=b[k]}
  /* the shade round the rock's foot by sky light: from every cell of its raster, how much of the sky the stone hides (the
     highest it stands over the grass's middle, round twelve bearings), and the dark under the overhang's roof */
  {const{x0,z0,d,nx,nz,a,fp,rf}=RK,cv=document.createElement("canvas");cv.width=nx;cv.height=nz;const im=cv.getContext("2d").createImageData(nx,nz);
    const AZ=[...Array(12)].map((_,k)=>[Math.cos(k*TAU/12),Math.sin(k*TAU/12)]),ST=[.1,.2,.32,.5,.75,1.05,1.45];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,g=gH(x0+i*d,z0+j*d)+.3;let o=0;
      if(rf[k]>-1e8)o=.62+.2*ss(2.2,1,rf[k]-g);
      else for(const[ax,az]of AZ){let m=0;for(const s of ST){const ii=Math.round(i+ax*s/d),jj=Math.round(j+az*s/d);if(ii<0||jj<0||ii>=nx||jj>=nz)break;
        const q=jj*nx+ii;if(fp[q]&&a[q]>-90)m=Math.max(m,(a[q]-g)/s)}o+=Math.atan(m)/(Math.PI/2)/AZ.length}
      const v=Math.round(255*cl(1-.78*o,0,1));im.data[k*4]=im.data[k*4+1]=im.data[k*4+2]=v;im.data[k*4+3]=255}
    cv.getContext("2d").putImageData(im,0,0);const t=new T.CTex(cv);t.flipY=false;t.needsUpdate=true;terU.uRA.value=t;terU.uRAb.value.set(x0-d/2,z0-d/2,nx*d,nz*d)}
  [[-6,-2],[7,-5],[-14,4],[3,9],[-3,-11],[13,6],[-17,-8],[17,-4]].forEach(([x,z],i)=>{const rho=islandF(x,z),y=underY(x,z,rho);add(x,y+.5,z,rr(1.6,2.8),rr(1.4,2.4),rr(1.6,2.6),rnd()*TAU,i+30,true)});
  const m=new T.Mesh(accGeo(A),rockM);m.castShadow=m.receiveShadow=true;m.userData.refl=1;W.add(m);
  /* the boulders under the island: nothing below them takes a shadow and the pond never sees them */
  const mu=new T.Mesh(accGeo(AU),rockM);mu.receiveShadow=true;mu.userData.L5=1;W.add(mu);
  /* grass rooted in the crevices, where soil has washed in between the boulders: tufts of arching blades, a few gone to straw,
     greening and drying with the season like the sward below and swaying in the wind */
  const r=lcg(1616),S=[],TF={P:[],N:[],C:[],I:[],W:[]};tufts.sort((a,b)=>a[3]-b[3]);
  for(const t of tufts){if(S.length>=(MOB?30:56))break;if(S.every(s=>Math.hypot(t[0]-s[0],t[2]-s[2])>.5))S.push(t)}
  for(const[X,Y,Z]of S){const nb=MOB?7:10+Math.floor(r()*5),k=.7+.6*r();
    for(let b=0;b<nb;b++){const a=r()*TAU,dx=Math.cos(a),dz=Math.sin(a),ln=.2+.5*r(),h=(.16+.26*r())*k,w=.009+.008*r(),dry=r()<.3,o=TF.P.length/3,
        bx=X+dx*.04*r(),bz=Z+dz*.04*r(),c0=dry?sC(.42,.34,.18):sC(.2,.27,.09),c1=dry?sC(.72,.6,.36):sC(.42,.5,.2);
      for(let s=0;s<=3;s++){const u=s/3,px=bx+dx*ln*h*u*u*1.4,py=Y-.02+h*(u-.35*ln*u*u),pz=bz+dz*ln*h*u*u*1.4,wd=w*(1-u*.85),c=c0.clone().lerp(c1,u);
        if(s<3){TF.P.push(px-dz*wd,py,pz+dx*wd,px+dz*wd,py,pz-dx*wd);for(let j=0;j<2;j++){TF.N.push(dx*.3,1,dz*.3);TF.C.push(c.r,c.g,c.b);TF.W.push(u*u)}}
        else{TF.P.push(px,py,pz);TF.N.push(dx*.3,1,dz*.3);TF.C.push(c.r,c.g,c.b);TF.W.push(1)}}
      TF.I.push(o,o+1,o+3,o+1,o+2,o+3,o+2,o+3,o+5,o+3,o+4,o+5,o+4,o+5,o+6)}}
  const tfM=new T.MSM({vertexColors:true,roughness:.9,side:2});
  tfM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uT:trU.uT,uWD:trU.uWD,uWS:trU.uWS,uG:trU.uG});
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float aSw;uniform float uT,uWS;uniform vec2 uWD;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed.xz+=uWD*aSw*(.025+.07*uWS)*(.6+.5*sin(uT*2.1+position.x*3.1+position.z*2.3));");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uG;")
      .replace("#include <color_fragment>","#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(l*vec3(1.75,1.32,.62),diffuseColor.rgb,uG);}")};
  tfM.customProgramCacheKey=()=>"serTuftS";
  if(TF.I.length){const tm=new T.Mesh(geoFrom(TF.P,TF.N,TF.C,TF.I,{aSw:{a:TF.W,n:1}}),tfM);tm.receiveShadow=true;W.add(tm)}})();

/* stones and pebbles: on the kopje's skirts, round the water, along the trails and wherever the ground lies bare. Four
   stones, each only the part above the soil (half buried, so no triangles go underground): a water-worn cobble, an angular
   granite chip split along a joint, a flat slab, and a long knobbly one. Their feet are darkened where the soil and the
   damp meet them */
(function pebbles(){const r=lcg(919),V=[];
  for(let k=0;k<4;k++){const g=new T.Sphere(1,8,3,0,TAU,0,Math.PI*.6),P=g.attributes.position,jn=new V3(Math.cos(k*2.1),.55,Math.sin(k*2.1)).normalize();
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const n=fbm3(_v.x*1.6+k*5,_v.y*1.6,_v.z*1.6,2)-.5;
      if(k===0)_v.multiplyScalar(1+.18*n);
      else if(k===1){_v.multiplyScalar(1+.35*n);const e=_v.dot(jn)-.45;if(e>0)_v.addScaledVector(jn,-e*.85);_v.x*=1.1}
      else if(k===2){_v.multiplyScalar(1+.25*n);_v.y*=.45;_v.x*=1.25}
      else{_v.multiplyScalar(1+.3*n+.12*Math.sin(_v.x*5));_v.x*=1.6;_v.z*=.8}
      if(_v.y<.06){_v.y=Math.min(_v.y,.02)-.08}P.setXYZ(i,_v.x,_v.y*(k===2?1:.8),_v.z)}
    g.deleteAttribute("uv");g.computeVertexNormals();const C=new Float32Array(P.count*3);
    for(let i=0;i<P.count;i++){const y=P.getY(i),c=.15*(.5+.5*ss(-.05,.4,y));C[i*3]=c*1.2;C[i*3+1]=c*.96;C[i*3+2]=c*.72}
    g.setAttribute("color",new T.BA(C,3));V.push(g)}
  const pts=[[],[],[],[]];for(let i=0;i<7000&&pts.reduce((s,a)=>s+a.length,0)<(MOB?160:330);i++){const x=rr(-23,23),z=rr(-18,18);if(!inIsland(x,z,.8)||inBould(x,z,-.1))continue;
    const kp=kopF(x,z),pd=pondD(x,z),bare=GM2.at(x,z,0),tr=GM.at(x,z,0);
    const w=Math.max(.3*ss(.1,.5,kp),ss(1.8,.2,pd)*ss(-.4,.1,pd)*.7,bare*.5,tr*.35,.015);
    if(r()>w)continue;const v=kp>.08?(r()<.6?1:r()<.5?2:0):pd<1.5?(r()<.6?0:3):Math.floor(r()*4);pts[v].push([x,z,kp>.08?rr(.05,.17):rr(.025,.08)])}
  pts.forEach((L,v)=>{const im=new T.IM(V[v],rockM,L.length),M=new T.M4(),q=new Q4(),sc=new V3();
    L.forEach(([x,z,s0],i)=>{q.setFromAxisAngle(_yAx,r()*TAU).multiply(_q.setFromAxisAngle(_xAx,(r()-.5)*.3));sc.set(s0*rr(.8,1.3),s0,s0*rr(.8,1.3));
      M.compose(_v.set(x,gH(x,z)-s0*.04,z),q,sc);im.setMatrixAt(i,M);const c=rr(.75,1.2),t=r(),w=t<.4?[1.22,.92,.68]:t<.7?[1.18,1.05,.86]:[1.08,.98,.86];im.setColorAt(i,_c1.setRGB(c*w[0],c*w[1],c*w[2]))});
    im.receiveShadow=true;W.add(im)})})();
/* rocks, a hand to a knee high, in a few loose groups round the pride rock's foot where its stone comes near the surface
   (the open plain is left to the grass): rounded cobbles, blocks split along a joint, flat slabs. Each is only its part above the ground. The bigger ones the
   animals walk round (55-nav.js) */
const PLAINROCK=[];
(function plainRocks(){const r=lcg(3131),V=[];
  for(let k=0;k<3;k++){const g=new T.Sphere(1,MOB?9:12,MOB?4:5,0,TAU,0,Math.PI*.62),P=g.attributes.position,jn=new V3(Math.cos(k*2.6+1),.5,Math.sin(k*2.6+1)).normalize();
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const n=fbm3(_v.x*1.3+k*7,_v.y*1.3,_v.z*1.3,3)-.5,n2=fbm3(_v.x*3.5,_v.y*3.5+k,_v.z*3.5,2)-.5;
      _v.multiplyScalar(1+.34*n+.08*n2);
      if(k===1){const e=_v.dot(jn)-.4;if(e>0)_v.addScaledVector(jn,-e*.9);_v.x*=1.15}else if(k===2){_v.y*=.5;_v.x*=1.3}
      if(_v.y<.06)_v.y=Math.min(_v.y,.02)-.1;P.setXYZ(i,_v.x,_v.y*.85,_v.z)}
    g.deleteAttribute("uv");g.computeVertexNormals();const C=new Float32Array(P.count*3);
    /* weathered granite: pinkish grey, darker and earth-stained low down, blotched with grey-green and rust lichen on top */
    for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),m=fbm3(x*4+k,y*4,z*4,2),c=.085*(.45+.55*ss(-.05,.45,y))*(.8+.45*m),
        li=ss(.58,.7,fbm3(x*6+9,y*6,z*6+k,2))*ss(.1,.4,y),ru=ss(.66,.74,fbm3(x*9,y*9+3,z*9,2))*ss(.2,.5,y);
      C[i*3]=c*(1.14-.06*li+.5*ru);C[i*3+1]=c*(1+.08*li+.12*ru);C[i*3+2]=c*(.88-.02*li-.25*ru)}
    g.setAttribute("color",new T.BA(C,3));V.push(g)}
  const L=[[],[],[]],N=MOB?14:20,ok=(x,z,m)=>inIsland(x,z,1.5)&&pondD(x,z)>3.5&&kopF(x,z)<.08&&!inBould(x,z,.4)&&GM.at(x,z,0)<.15&&GM.at(x,z,2)<.2&&GM2.at(x,z,2)<.1&&
    !TREE_EXCL.some(([ex,ez,er])=>Math.hypot(x-ex,z-ez)<er+m)&&!PLAINROCK.some(([px,pz,ps])=>Math.hypot(x-px,z-pz)<ps+m*.5);
  for(let c=0,g=0;c<500&&PLAINROCK.length<N&&g<4;c++){const a=r()*TAU,d=4.5+3*r(),cx=KOP.x-1.5+Math.cos(a)*d,cz=KOP.z+Math.sin(a)*d;if(!ok(cx,cz,1))continue;g++;const n=3+Math.floor(r()*4);
    for(let i=0;i<n&&PLAINROCK.length<N;i++){const a=r()*TAU,d=i?.3+1.1*r():0,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,s0=i?.08+.16*r()*r():.2+.16*r();
      if(!ok(x,z,.4))continue;PLAINROCK.push([x,z,s0]);L[i?Math.floor(r()*3):r()<.5?0:1].push([x,z,s0])}}
  L.forEach((Lv,v)=>{const im=new T.IM(V[v],rockM,Lv.length),M=new T.M4(),q=new Q4(),sc=new V3();
    Lv.forEach(([x,z,s0],i)=>{q.setFromAxisAngle(_yAx,r()*TAU).multiply(_q.setFromAxisAngle(_xAx,(r()-.5)*.25));sc.set(s0*rr(.85,1.3),s0*rr(.8,1.1),s0*rr(.85,1.3));
      M.compose(_v.set(x,gH(x,z)-s0*.05,z),q,sc);im.setMatrixAt(i,M);const c=rr(.85,1.15)*(1-.55*GM2.at(x,z,1)),t=r(),w=t<.5?[1.1,1,.88]:[1.16,.98,.8];im.setColorAt(i,_c1.setRGB(c*w[0],c*w[1],c*w[2]))});
    im.castShadow=im.receiveShadow=true;W.add(im)})})();
/* the water's edge: clumps of sedge (Cyperus) on the margin, each a fan of arching keeled leaves round a few stiff culms,
   every culm topped by a starburst of drooping bracts with the brown spikelets in their middle; and in the shallows
   cattails (Typha), tall flat blue-green leaves with a twist in them, standing round one or two stems with the brown cigar
   of the seed head and the bare spike above it. The leaves are veined lengthwise, a paler midrib down them, the tips dried */
(function wetland(){const sC0=sC;
  const mk=()=>({P:[],C:[],B:[],U:[],I:[]});
  let RW=1;const rib=(G,pts,w0,w1,c0,c1,tw)=>{const n=pts.length;const o=G.P.length/3;w0*=RW;w1*=RW;
    for(let i=0;i<n;i++){const p=pts[i],q=pts[Math.min(n-1,i+1)],q0=pts[Math.max(0,i-1)],dx=q[0]-q0[0],dz=q[2]-q0[2],l=Math.hypot(dx,dz)||1,u=i/(n-1),
        an=Math.atan2(dx,-dz)+(tw||0)*u,w=mix(w0,w1,u),tx=Math.cos(an)*w,tz=Math.sin(an)*w,c=c0.clone().lerp(c1,u);
      G.P.push(p[0]-tx,p[1],p[2]-tz,p[0]+tx,p[1],p[2]+tz);for(let k=0;k<2;k++){G.C.push(c.r,c.g,c.b);G.B.push(p[3],0);G.U.push(k,u)}}
    for(let i=0;i<n-1;i++){const a=o+i*2;G.I.push(a,a+1,a+3,a,a+3,a+2)}};
  const arch=(a,L,lean,droop,n,y0)=>{const o=[],dx=Math.cos(a),dz=Math.sin(a);for(let i=0;i<=n;i++){const t=i/n,h=L*(t-droop*t*t);o.push([dx*lean*L*t*t,(y0||0)+h,dz*lean*L*t*t,t])}return o};
  /* lo: the far clump, for when the whole margin is a few dozen pixels across: two segments to a rib, three bracts to a
     culm and no spikelet dots, drawn from the same random sequence so each clump keeps its shape. Its leaves are twice as
     wide and a shade lighter: a leaf a centimetre across is under a pixel there, and those only crawl as dark stubble */
  const clumps=lo=>{const r=lcg(2121),sg=lo?2:3;RW=lo?2.2:1;const sC=(a,b,c)=>sC0(a,b,c).multiplyScalar(lo?1.18:1);
  /* a sedge clump */
  const S=mk(),sl=sC(.34,.47,.18),sl2=sC(.42,.5,.22),sb=sC(.3,.42,.16),sk=sC(.3,.22,.11);
  for(let i=0;i<4;i++){const a=i/4*TAU+r()*.6;rib(S,arch(a,.55+.2*r(),.9,.55,sg),.016,.004,sl,sl2,.4)}
  for(let i=0;i<3;i++){const a=i/3*TAU+r(),lean=.08+.08*r(),H=.62+.22*r(),c=arch(a,H,lean,.05,sg);rib(S,c,.006,.004,sb,sb,0);
    const tp=c[sg];for(let k=0;k<5;k++){const b=k/5*TAU+r()*.5,L=.1+.06*r();if(!lo||!(k&1))rib(S,[[tp[0],tp[1],tp[2],1],[tp[0]+Math.cos(b)*L,tp[1]-L*.35,tp[2]+Math.sin(b)*L,1]],lo?.011:.008,.001,sl,sl2,0)}
    for(let q=0;q<2;q++){const b=q*1.7+r();if(!lo)rib(S,[[tp[0],tp[1],tp[2],1],[tp[0]+Math.cos(b)*.025,tp[1]+.03,tp[2]+Math.sin(b)*.025,1]],.009,.003,sk,sk,0)}}
  /* a cattail clump */
  const Cq=mk(),cl1=sC(.38,.5,.3),cl2=sC(.5,.55,.34),cs=sC(.36,.42,.2),hd=lo?sC(.3,.2,.11):sC(.24,.14,.07);
  for(let i=0;i<5;i++){const a=i/5*TAU+r()*.5;rib(Cq,arch(a,1.15+.45*r(),.35+.2*r(),.25,sg),.018,.004,cl1,cl2,1.4+r())}
  for(let j=0;j<2;j++){const ox=(j-.5)*.05,H=1.05+.25*r()-j*.2;rib(Cq,lo?[[ox,0,0,0],[ox,H,0,.95]]:[[ox,0,0,0],[ox,H*.5,0,.5],[ox,H,0,.95]],.006,.004,cs,cs,0);
    const o=Cq.P.length/3,M=lo?4:5,R=lo?[.008,.015,.008]:[.012,.022,.021,.011];for(let k=0;k<R.length;k++)for(let m=0;m<M;m++){const an=m/M*TAU;Cq.P.push(ox+Math.cos(an)*R[k],H*.78+k*H*.06*(lo?1.5:1),Math.sin(an)*R[k]);Cq.C.push(hd.r,hd.g,hd.b);Cq.B.push(.9,0);Cq.U.push(-1,0)}
    for(let k=0;k<R.length-1;k++)for(let m=0;m<M;m++){const a=o+k*M+m,b=o+k*M+(m+1)%M;Cq.I.push(a,a+M,b,b,a+M,b+M)}
    if(!lo)rib(Cq,[[ox,H*.96,0,1],[ox,H*1.12,0,1]],.003,.001,sk,sk,0)}
  return[S,Cq]};
  const geo=G=>geoFrom(G.P,null,G.C,G.I,{aB:{a:G.B,n:2},aU:{a:G.U,n:2}});
  const[S,Cq]=clumps(0),FAR=clumps(1).map(geo);RW=1;
  const m=new T.LAM({vertexColors:true,side:2});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uT:grU.uT,uWD:grU.uWD,uWS:grU.uWS,uG:grU.uG});
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uT,uWS;uniform vec2 uWD;attribute vec2 aB,aU;varying vec2 vU;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vU=aU;vec3 ip=instanceMatrix[3].xyz;float b=aB.x*aB.x*(.05+.14*uWS)*(1.2+sin(uT*1.7+ip.x*1.3+ip.z));transformed.x+=uWD.x*b;transformed.z+=uWD.y*b;`)
      .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.55));");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uG;varying vec2 vU;")
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(vU.x>-.5){float x=vU.x,v=vU.y,vein=.5+.5*sin(x*40.),mid=smoothstep(.12,0.,abs(x-.5));
          diffuseColor.rgb*=(.9+.1*vein)*(1.+.22*mid)*(.82+.25*v);
          /* the tips dry first, more so as the dry season goes on */
          float dry=smoothstep(.78-.3*(1.-uG),1.,v);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.32,.16)*(.8+.2*vein),dry*.8);}
        /* a few pixels off, the shade between the leaves is all that is left of a clump: lit as one tuft, not as dark stubble */
        diffuseColor.rgb*=1.+.5*smoothstep(18.,60.,length(vViewPosition));`)};
  withSoft(m,"serBulrushS");
  const place=(G,n,lo,hi,sc0,sc1,nz,refl)=>{const pts=[];for(let i=0;i<6000&&pts.length<n;i++){const a=rnd()*TAU,k=rr(.8,1.14),x=POND.x+Math.cos(a)*POND.rx*k,z=POND.z+Math.sin(a)*POND.rz*k,pd=pondD(x,z);
      if(pd<lo||pd>hi||fbm2(x*.45+nz,z*.45,2)<.47)continue;pts.push([x,z])}
    const im=new T.IM(geo(G),m,pts.length),M=new T.M4(),q=new Q4(),sc=new V3();
    pts.forEach(([x,z],i)=>{q.setFromAxisAngle(_yAx,rnd()*TAU);sc.setScalar(rr(sc0,sc1));M.compose(_v.set(x,gH(x,z)-.03,z),q,sc);im.setMatrixAt(i,M);
      const v=rr(.85,1.12);im.setColorAt(i,_c1.setRGB(v,v,v*rr(.9,1.05)))});
    im.receiveShadow=true;im.userData.refl=refl;if(!refl)im.userData.L5=1;W.add(im);return im};
  const ims=[place(S,MOB?70:150,-.7,.85,.8,1.35,0,0),place(Cq,MOB?40:85,-1.1,.2,.8,1.2,3,1)],NEAR=ims.map(m=>m.geometry);let far=0;XGEO.push(...NEAR,...FAR);const N0=ims.map(m=>m.count);
  /* the far clumps while the pond's width is drawn under about 320 pixels (back over 380) */
  UPD.push(()=>{const px=scrPx(POND.rx*2,Math.hypot(POND.x-_cl.x,POND.wy-_cl.y,POND.z-_cl.z)),f=far?px<380:px<320;
    if(f!==!!far){far=f?1:0;ims.forEach((m,i)=>{m.geometry=(f?FAR:NEAR)[i];m.count=f?Math.round(N0[i]*.6):N0[i]})}})})();
/* the sward does not stop at the lip: tufts lean out over the edge and droop, so the rim is ragged, not cut */
(function fringe(){const n=MOB?220:520,im=new T.IM(GRASS.geo[2],grCM,n),M=new T.M4(),q=new Q4(),qt=new Q4(),sc=new V3(),ax=new V3();let k=0;
  for(let i=0;i<n;i++){const a=i/n*TAU+(rnd()-.5)*.012,R=rimR(a)*rr(.975,.99),x=Math.cos(a)*R,z=Math.sin(a)*R;
    if(pondD(x,z)<1||kopF(x,z)>.35)continue;
    ax.set(-Math.sin(a),0,Math.cos(a));qt.setFromAxisAngle(ax,-rr(.5,1.1));q.setFromAxisAngle(_yAx,rnd()*TAU).premultiply(qt);
    sc.setScalar(rr(.55,1.05));M.compose(_v.set(x,gH(x,z)-.03,z),q,sc);im.setMatrixAt(k,M);im.setColorAt(k,_c1.setRGB(rnd(),rnd()*.4,rnd()));k++}
  im.count=k;im.receiveShadow=true;im.userData.L5=1;W.add(im)})();
UPD.push((dt,t)=>{trU.uT.value=t;trU.uWD.value.set(WIND.x,WIND.z);trU.uWS.value=cl(WIND.d,0,1.2);
  trU.uLf.value=.55+.45*SEA.lf;trU.uLfB.value=ss(.45,.9,SEA.lf)*1.05;trU.uLfS.value=.5+.5*SEA.lf;trU.uG.value=.4+.6*SEA.gE});

/* ---------------- the waterhole's trampled bank, and the prints the animals leave ----------------
   The bank: a strip of mesh laid over the terrain from below the dry-season waterline up past the mud, in the terrain's own
   material (so its seams vanish), sculpted the way a waterhole's margin is: churned into lumps and hollows by hooves where
   the animals stand to drink, a low lip of mud along the wet-season shoreline, ruts where the game trails run in.
   The prints: one instanced decal per hoof, paw or toe, laid where a foot actually comes to rest (56f-feet.js calls hoofDown),
   drawn over the ground as a 2x multiply (0.5 = no change), each kind a small height field the shader lights from the sun.
   They show on the mud, the trails and the bare soil and barely in the grass; the rain and time wear them away. */
await breathe();
(function shore(){const NA=MOB?110:170,NR=MOB?9:13,P=[],Cc=[],K=[],I=[],m=Math.min(POND.rx,POND.rz)*.92;
  const soil=sC(.5,.36,.22),soilD=sC(.38,.27,.16),mud=sC(.3,.23,.15),c=new C3();
  for(let ia=0;ia<NA;ia++){const a=ia/NA*TAU,rb=1+.13*Math.sin(2*a+.7)+.08*Math.sin(3*a+2.1)+.05*Math.sin(5*a+.4);
    for(let j=0;j<NR;j++){const u=j/(NR-1),pd=mix(-1.5,1.65,u),t=rb+pd/m,x=POND.x+Math.cos(a)*POND.rx*t,z=POND.z+Math.sin(a)*POND.rz*t;
      const e=ss(1.65,1.05,pd)*ss(-1.5,-1.05,pd),tr=GM.at(x,z,0),
        rel=(fbm2(x*3.1+2,z*3.1,3)-.5)*.07*(.5+.5*ss(.9,-.2,pd))+(fbm2(x*7.3,z*7.3,2)-.5)*.025+.04*ss(-.3,.02,pd)*ss(.75,.15,pd)-.035*tr*ss(-.6,.4,pd);
      const y=gH(x,z)+(rel+.012)*e-.025*(1-e);P.push(x,y,z);
      c.copy(soil).lerp(soilD,fbm2(x*.5,z*.5,3));const w=1-ss(-.2,1.6,pd);c.lerp(mud,w);c.multiplyScalar(1-.12*cl(-rel*6,0,1)*e);Cc.push(c.r,c.g,c.b);K.push(1,w,0)}}
  for(let ia=0;ia<NA;ia++){const ib=(ia+1)%NA;for(let j=0;j<NR-1;j++){const a=ia*NR+j,b=ib*NR+j;I.push(a,a+1,b,b,a+1,b+1)}}
  const g=geoFrom(P,null,Cc,I,{aK:{a:K,n:3}}),ms=new T.Mesh(g,terM);ms.receiveShadow=true;ms.userData.L5=1;W.add(ms)})();
/* kinds: 0 a horse's (zebra) hoof, 1 a cloven hoof (buffalo, giraffe), 2 an elephant's pad, 3 a lion's paw; the size of each
   species' fore foot, in metres */
const HP_K={zebra:0,buffalo:1,giraffe:1,elephant:2,lion:3},HP_SZ={zebra:.15,buffalo:.19,giraffe:.26,elephant:.5,lion:.16};
const HP=(()=>{const N=MOB?220:480,geo=new T.Plane(1,1).rotateX(-Math.PI/2);
  const U={uE:{value:0},uLd:{value:new V3(0,1,0)}};
  const m=new T.SM({transparent:true,depthWrite:false,side:2,blending:5,blendSrc:208,blendDst:202,blendSrcAlpha:200,blendDstAlpha:201,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:U,
    vertexShader:`varying vec2 vQ;varying vec3 vK,vAx,vAz;varying float vSd;
      void main(){vK=instanceColor;vQ=position.xz*2.;mat4 M=modelMatrix*instanceMatrix;vAx=normalize((M*vec4(1.,0.,0.,0.)).xyz);vAz=normalize((M*vec4(0.,0.,1.,0.)).xyz);
        vSd=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);gl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.);}`,
    fragmentShader:`uniform float uE;uniform vec3 uLd;varying vec2 vQ;varying vec3 vK,vAx,vAz;varying float vSd;
      ${GLSL_NOISE}
      float el(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return length(q);}
      float cup(float q){return -smoothstep(1.,.55,q)+.35*exp(-(q-1.12)*(q-1.12)*16.);}
      /* p spans the quad, -1..1, the foot pointing +y */
      float hgt(vec2 p,float k){
        if(k<.5){float q=el(p,vec2(0.,.05),vec2(.78,.9));float h=cup(q);
          /* the frog: a raised wedge open to the heel */
          vec2 f=p-vec2(0.,-.35);h+=.55*smoothstep(.28,.05,abs(f.x)+.3*max(f.y,0.))*step(-.8,p.y)*step(p.y,-.05);return h;}
        if(k<1.5){vec2 m=vec2(abs(p.x),p.y);float q=el(m,vec2(.3,.05),vec2(.3,.82))+.25*max(p.y-.5,0.)*m.x;float h=cup(q);
          /* the dewclaws, two pocks behind */
          h-=.45*exp(-dot(m-vec2(.32,-.92),m-vec2(.32,-.92))*60.);return h;}
        if(k<2.5){float q=el(p,vec2(0.),vec2(.86,.95))+(dn2(p*3.+vSd*7.)-.5)*.08;float h=cup(q);
          /* the cracked sole printed in the mud, and the toenails' notches along the front */
          float ck=smoothstep(.06,0.,abs(dn2(p*5.+vSd*3.)-.5))*smoothstep(.95,.5,q);h+=.25*ck;
          for(int i=0;i<4;i++){float a=(float(i)-1.5)*.42;vec2 d=p-vec2(sin(a)*.8,cos(a)*.82);h-=.5*exp(-dot(d,d)*55.);}return h*.9;}
        float pd=el(p,vec2(0.,-.3),vec2(.48,.36));float h=cup(pd)*.9;
        for(int i=0;i<4;i++){float a=(float(i)-1.5)*.5;vec2 c=vec2(sin(a)*.52,.28+cos(a)*.3);h=min(h,cup(el(p,c,vec2(.17,.21))));}return h;}
      void main(){float k=floor(vK.x+.001),age=uE-vK.y,a=clamp(vK.z,0.,1.)*exp(-max(age,0.)/70.);if(a<.01)discard;
        vec2 p=vQ;float e=.02,h0=hgt(p,k),hx=hgt(p+vec2(e,0.),k),hz=hgt(p+vec2(0.,e),k);
        float s=.42*a;vec3 n=normalize(vec3(-(hx-h0)/e*s,1.,-(hz-h0)/e*s)),L=normalize(vec3(dot(uLd,vAx),max(uLd.y,.05),dot(uLd,vAz)));
        float df=max(dot(n,L),0.)/max(L.y,.2),F=mix(1.,df,.85)*(1.-.5*clamp(-h0*a,0.,1.));
        F=clamp(F,.2,1.7);F=mix(1.,F,smoothstep(1.,.85,max(abs(p.x),abs(p.y))));
        if(abs(F-1.)<.004)discard;gl_FragColor=vec4(.5*F,.5*F,.5*F,1.);}`});
  m.customProgramCacheKey=()=>"serHoofPr";
  const im=new T.IM(geo,m,N);im.frustumCulled=false;im.renderOrder=1;im.userData.L5=1;
  const z0=new T.M4().makeScale(0,0,0),c=new C3(0,-999,0);for(let i=0;i<N;i++){im.setMatrixAt(i,z0);im.setColorAt(i,c)}W.add(im);
  return{N,im,i:0,U,E:0,m4:new T.M4(),q:new Q4(),q2:new Q4(),s:new V3(),n:new V3(),c:new C3()}})();
/* a print where a foot came down: how deep it shows depends on what it pressed (soft mud and bare trails most, grass hardly) */
function hoofPrint(a,x,z){const k=HP_K[a.k];if(k==null||rkH(x,z)>-90||gH(x,z)<POND.wy-.03)return;
  const pd=pondD(x,z),tr=GM.at(x,z,0),bare=GM2.at(x,z,0),dep=Math.max(1-ss(.3,1.9,pd),tr,bare*.8,.3*ss(.3,.9,kopF(x,z)),.22)*(.75+.25*a.s);
  const P=HP,i=P.i;P.i=(i+1)%P.N;gN(x,z,P.n);P.q2.setFromUnitVectors(_yAx,P.n);P.q.setFromAxisAngle(_yAx,a.yaw+(rnd()-.5)*.25).premultiply(P.q2);
  const s=HP_SZ[a.k]*a.s*1.15;P.s.set(s*(k===2?1:.85)*(rnd()<.5?-1:1),1,s);P.m4.compose(_v.set(x,gH(x,z)+.006,z),P.q,P.s);P.im.setMatrixAt(i,P.m4);
  P.im.setColorAt(i,P.c.setRGB(k,P.E,dep));P.im.instanceMatrix.needsUpdate=true;P.im.instanceColor.needsUpdate=true}
const _hpM3=new T.M4();
/* an animal whose feet are not being planted (the far level of detail) still prints its track at its pace: diagonal pairs
   of feet, a stride apart, under its shoulders and hips */
function hoofPace(a,dt){if(a.v<.15||!a.mp.visible||feetOn(a)||a.down>.5)return;const s=a.s,M=a.M,str=Math.max(.35,(M.shP.z-M.hipP.z)*s*.9);
  let d=(a.hpD||0)+a.v*dt;
  while(d>=str*.5){d-=str*.5;const n=a.hpN=(a.hpN||0)+1;const f=Math.sin(a.yaw),h=Math.cos(a.yaw),w=M.legs[0].toe.x*s,sd=n&1?1:-1;
    for(const[z0,sg]of[[M.shP.z,sd],[M.hipP.z,-sd]]){const zz=z0*s,x=a.x+f*zz+h*w*sg,z=a.z+h*zz-f*w*sg;hoofPrint(a,x,z)}}
  a.hpD=d}
UPD.push(dt=>{const P=HP;P.E+=dt*(1+5*WX.rain);P.U.uE.value=P.E;if(dt>0)for(const a of AG)hoofPace(a,dt);
  if(st.lightDir){_hpM3.copy(W.matrixWorld).invert();P.U.uLd.value.copy(st.lightDir).transformDirection(_hpM3)}});
QX.HP=HP;

/* ---------------- what lies on the ground: litter, dung, bones, and the shade at the foot of things ----------------
   Fallen leaves and pods: small cards in a painted atlas (the umbrella thorn's coiled pods, sprays of its dry leaflets, the
   broad leaves the shrubs drop, broken thorny twigs), thick under the crowns and the shrubs, a few blown out over the grass.
   Dung: elephants' heaps of fibrous boli, zebras' clumps of kidney-shaped balls, buffaloes' broad flattened pats, fresh and dark
   or old and bleached, along the trails and round the water. A wildebeest the lions killed a season ago, picked clean and
   bleaching, and odd bones carried off and dropped about the plain. Under every trunk, boulder, mound, shrub and fallen limb
   a soft contact shadow where the sky's light cannot reach the soil. */
(function litter(){const N=256,cv=document.createElement("canvas");cv.width=cv.height=N;const x=cv.getContext("2d"),r=lcg(5151),H=N/2;
  x.clearRect(0,0,N,N);
  /* 0: coiled pods, three to a cell */
  for(let k=0;k<3;k++){const cx=H*(.3+.4*(k%2))+(k>1?H*.18:0),cy=H*(.3+.38*(k>>1))+(k===1?H*.1:0),R=H*.16;
    for(let i=0;i<46;i++){const t=i/45,a=t*TAU*1.25+k,rad=R*(.35+.65*t),px=cx+Math.cos(a)*rad,py=cy+Math.sin(a)*rad*.8,v=.75+.25*Math.sin(t*20);
      x.fillStyle=`rgba(${(150*v)|0},${(104*v)|0},${(58*v)|0},1)`;x.beginPath();x.ellipse(px,py,H*.045,H*.03,a,0,TAU);x.fill()}}
  /* 1: dry leaflet sprays */
  for(let s=0;s<5;s++){const cx=H+H*(.2+.6*r()),cy=H*(.2+.6*r()),a=r()*TAU,L=H*(.25+.2*r());
    x.strokeStyle="rgba(92,70,48,1)";x.lineWidth=1.2;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);x.stroke();
    for(let q=0;q<10;q++){const t=(q+.5)/10,px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t;for(const sd of[-1,1]){const la=a+sd*1.1,ll=H*.05,v=.7+.4*r();
      x.fillStyle=`rgba(${Math.min(255,176*v)|0},${(140*v)|0},${(70*v)|0},1)`;x.beginPath();x.ellipse(px+Math.cos(la)*ll*.6,py+Math.sin(la)*ll*.6,ll*.6,H*.016,la,0,TAU);x.fill()}}}
  /* 2: broad dry leaves */
  for(let s=0;s<4;s++){const cx=H*(.28+.44*(s%2)),cy=H+H*(.28+.44*(s>>1)),a=r()*TAU,L=H*.2,v=.65+.45*r();
    x.save();x.translate(cx,cy);x.rotate(a);x.fillStyle=`rgba(${(150*v)|0},${(98*v)|0},${(52*v)|0},1)`;x.beginPath();x.moveTo(-L,0);
    x.quadraticCurveTo(0,-L*.62,L,0);x.quadraticCurveTo(0,L*.62,-L,0);x.fill();x.strokeStyle=`rgba(${(96*v)|0},${(62*v)|0},${(34*v)|0},1)`;x.lineWidth=1.4;
    x.beginPath();x.moveTo(-L,0);x.lineTo(L,0);for(let i=1;i<5;i++){const u=-L+i*L*.4;x.moveTo(u,0);x.lineTo(u+L*.2,-L*.3);x.moveTo(u,0);x.lineTo(u+L*.2,L*.3)}x.stroke();x.restore()}
  /* 3: broken twigs with their white thorns */
  for(let s=0;s<4;s++){const cx=H+H*(.2+.6*r()),cy=H+H*(.2+.6*r()),a=r()*TAU,L=H*(.3+.25*r());
    x.strokeStyle="rgba(78,58,42,1)";x.lineWidth=2.4;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);x.stroke();
    x.strokeStyle="rgba(230,222,200,1)";x.lineWidth=1;for(let q=1;q<5;q++){const t=q/5,px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t,ta=a+(q&1?1:-1)*1.1;
      x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(ta)*H*.06,py+Math.sin(ta)*H*.06);x.stroke()}}
  const tex=new T.CTex(cv);tex.colorSpace="srgb";tex.anisotropy=MOB?2:4;tex.needsUpdate=true;
  const m=new T.LAM({map:tex,alphaTest:.5,side:2});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vTn;")
      .replace("#include <uv_vertex>","#include <uv_vertex>\n#ifdef USE_INSTANCING_COLOR\n{float c=floor(instanceColor.r+.001);vMapUv=(uv+vec2(mod(c,2.),floor(c*.5)))*.5;vTn=vec3(fract(instanceColor.r)*2.,instanceColor.g,instanceColor.b);}\n#endif");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vTn;").replace("#include <color_fragment>","diffuseColor.rgb*=vTn;")};
  withSoft(m,"serLitter");
  const n=MOB?420:900,im=new T.IM(new T.Plane(1,1).rotateX(-Math.PI/2),m,n),M=new T.M4(),q=new Q4(),q2=new Q4(),sc=new V3(),nn=new V3();let k=0;
  for(let i=0;i<n*6&&k<n;i++){let px,pz,cell,s0;const u=r();
    if(u<.62){const t=TREES[Math.floor(r()*TREES.length)];if(t.k==="baobab"&&r()<.6)continue;const a=r()*TAU,d=t.r*Math.sqrt(r())*1.05;px=t.x+Math.cos(a)*d;pz=t.z+Math.sin(a)*d;
      cell=t.k==="baobab"?2:r()<.4?0:r()<.7?1:3;s0=cell===0?.11:cell===3?.16:.12}
    else if(u<.9){const[sx,sz,ss0]=SHRUBS[Math.floor(r()*SHRUBS.length)],a=r()*TAU,d=ss0*1.3*Math.sqrt(r());px=sx+Math.cos(a)*d;pz=sz+Math.sin(a)*d;cell=r()<.75?2:3;s0=.1}
    else{px=rr(-22,22);pz=rr(-17,17);cell=Math.floor(r()*4);s0=.1}
    if(!inIsland(px,pz,.5)||pondD(px,pz)<.4||inBould(px,pz,0)||rkH(px,pz)>-90)continue;
    gN(px,pz,nn);q2.setFromUnitVectors(_yAx,nn);q.setFromAxisAngle(_yAx,r()*TAU).premultiply(q2);const sz=s0*(.7+.6*r());sc.set(sz,1,sz);
    M.compose(_v.set(px,gH(px,pz)+.004+.006*r(),pz),q,sc);im.setMatrixAt(k,M);const v=.75+.4*r();im.setColorAt(k,_c1.setRGB(cell+cl(v,0,1.98)/2,v*(.95+.1*r()),v*(.9+.15*r())));k++}
  im.count=k;im.receiveShadow=true;im.userData.L5=1;W.add(im)})();
/* bone and dung share a matte material: the grain comes from the vertex colours, a fine pitting from the shader */
const lyM=new T.MSM({vertexColors:true,roughness:.92,metalness:0,side:2});
lyM.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vLy;").replace("#include <begin_vertex>","#include <begin_vertex>\nvLy=position;\n#ifdef USE_INSTANCING\nvLy=(instanceMatrix*vec4(position,1.)).xyz;\n#endif");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vLy;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      {float px=length(fwidth(vLy)),f=dn3(vLy*vec3(60.,60.,60.)),s=dn3(vLy*9.);diffuseColor.rgb*=(.86+.28*f*fd(px,.02))*(.9+.2*s);}`)};
withSoft(lyM,"serLyS");
const _qe=new Q4(),qE=(x,y,z)=>_q.setFromAxisAngle(_yAx,y).multiply(_qe.setFromAxisAngle(_xAx,x)).multiply(_qe.setFromAxisAngle(_zAx,z));
const lump=(sd,a,b,c)=>{const g=new T.Sphere(1,a||5,b||3),P=g.attributes.position;
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);_v.multiplyScalar(1+.3*(fbm3(_v.x*2+sd,_v.y*2,_v.z*2,2)-.5));if(c&&_v.y<-c)_v.y=-c;P.setXYZ(i,_v.x,_v.y,_v.z)}
  g.deleteAttribute("uv");return g};
(function dung(){const r=lcg(8181);
  /* one heap of each kind, in unit-ish metres; per-instance colour gives the age */
  const heap=(n,sx,sy,sz,spread,sd,tone,flat)=>{const A=acc(),M=new T.M4();
    for(let i=0;i<n;i++){const a=r()*TAU,d=spread*Math.sqrt(r()),g=lump(sd+i,flat?8:5,3,flat?.15:.4),s=.8+.4*r();
      qE((r()-.5)*.8,r()*TAU,(r()-.5)*.8);_v2.set(sx*s,sy*s*(flat?.35:1),sz*s);
      M.compose(_v.set(Math.cos(a)*d,sy*s*(flat?.1:.55)+(i>n*.6?sy*.7:0),Math.sin(a)*d),_q,_v2);
      accAdd(A,g,M,(k,X,Y,Z)=>{const f=fbm3(X*40+sd,Y*40,Z*40,2),c=sC(tone[0]*(.8+.4*f),tone[1]*(.8+.4*f),tone[2]*(.8+.4*f));return[c.r,c.g,c.b]})}
    return accGeo(A)};
  const kinds=[{g:heap(6,.09,.075,.1,.12,1,[.42,.36,.22]),n:MOB?5:8,where:"trail"},{g:heap(6,.05,.042,.056,.06,9,[.25,.21,.11]),n:MOB?7:12,where:"pond"},
    {g:heap(1,.12,.05,.11,0,17,[.33,.28,.17],1),n:MOB?8:14,where:"lawn"}];
  for(const K of kinds){const im=new T.IM(K.g,lyM,K.n),M=new T.M4(),sc=new V3();let k=0;
    for(let i=0;i<4000&&k<K.n;i++){let x,z;
      if(K.where==="trail"){const T0=TRL[Math.floor(r()*TRL.length)],p=T0[Math.floor(r()*T0.length)];x=p[0]+(r()-.5)*.8;z=p[1]+(r()-.5)*.8}
      else if(K.where==="pond"){const a=r()*TAU,kk=rr(1.08,1.45);x=POND.x+Math.cos(a)*POND.rx*kk;z=POND.z+Math.sin(a)*POND.rz*kk}
      else{x=rr(-20,18);z=rr(-14,16)}
      if(!inIsland(x,z,1)||pondD(x,z)<.7||inBould(x,z,.2)||kopF(x,z)>.2||GM2.at(x,z,1)>.15||TREE_EXCL.some(([ex,ez,er])=>Math.hypot(x-ex,z-ez)<er+.3))continue;
      _q.setFromAxisAngle(_yAx,r()*TAU);sc.setScalar(.8+.45*r());M.compose(_v.set(x,gH(x,z)-.01,z),_q,sc);im.setMatrixAt(k,M);
      const old=r(),v=mix(.85,1.35,old);im.setColorAt(k,_c1.setRGB(v,v*mix(1,1.02,old),v*mix(1,1.07,old)));k++}
    im.count=k;im.frustumCulled=false;im.receiveShadow=true;im.castShadow=true;im.userData.L5=1;W.add(im)}})();
/* the carcass, laid out along +x (head) in its own frame, then set down at CARCASS */
const BONES=[];
(function carcass(){const r=lcg(4747),A=acc(),[cx,cz,yaw]=CARCASS,cy=Math.cos(yaw),sy=Math.sin(yaw);
  const L=(x,y,z)=>{const X=cx+x*cy-z*sy,Z=cz+x*sy+z*cy;return new V3(X,gH(X,Z)+y,Z)};
  const bone=(v)=>{const d=r(),c=sC(.62*v,.57*v,.48*v).lerp(sC(.42,.35,.25),.25+.4*d*d);return[c.r,c.g,c.b]};
  const tube=(pts,rad,m,col)=>tubeAcc(A,pts,rad,m,col,true);
  /* the spine, knobbed at every vertebra, sagging to the ground toward the tail; the dorsal spines standing off it */
  const sp=[];for(let i=0;i<=16;i++){const u=i/16;sp.push(L(.85-u*1.6,.1+.06*Math.sin(u*Math.PI)-.06*u,.04*Math.sin(u*5)))}
  tube(sp,sp.map((_,i)=>i%2?.034:.046),5,(i,u)=>bone(.85+.15*Math.sin(i*1.3)));
  for(let i=3;i<11;i++){const p=sp[i];tube([p,L(.85-i/16*1.6-.02,.24+.04*Math.sin(i),.0)],[.012,.006],3,()=>bone(.92))}
  /* ribs: the upper side's arcing over and fallen in, a few snapped; the lower side's lying spread on the ground */
  for(let i=0;i<11;i++){const x0=.62-i*.085+(r()-.5)*.03,p0=sp[Math.min(16,2+i)];
    for(const sd of[1,-1]){if(r()<.18)continue;const br=r()<.35,n=br?2+Math.floor(r()*2):4,pts=[p0],fall=r()*.5,spl=(r()-.5)*.25;
      for(let k=1;k<=n;k++){const t=k/4,up=sd>0,yy=up?.1+(.2-.12*fall)*Math.sin(t*Math.PI*.85)*(1-.5*ss(.5,1,t)):.025,zz=sd*(.06+(.3+.1*fall)*Math.sin(t*Math.PI*.55))*(up?1:1.15);
        pts.push(L(x0-(.06+spl)*t+(r()-.5)*.03,yy,zz))}
      tube(pts,pts.map((_,k)=>mix(.011,.006,k/n)),4,()=>bone(.82+.2*r()))}}
  /* the skull, long-faced, with the horns curving out and up and in, and the lower jaw fallen beside it */
  {const g=lump(3,9,6),M=new T.M4(),p=L(1.12,.11,.05);qE(.3,-yaw+.25,0);M.compose(p,_q,_v2.set(.25,.09,.09));accAdd(A,g,M,()=>bone(.95));
    for(const sd of[1,-1]){const hb=L(.98,.18,.05+sd*.06),pts=[hb];for(let k=1;k<=5;k++){const t=k/5;pts.push(L(.98-.06*t,.18+.18*Math.sin(t*2.2),.05+sd*(.06+.2*Math.sin(t*1.8)-.06*t*t)))}
      tube(pts,pts.map((_,k)=>mix(.032,.006,k/5)),5,(i,u)=>{const c=sC(.2+.1*u,.18+.08*u,.15+.06*u);return[c.r,c.g,c.b]})}
    tube([L(1.05,.03,-.16),L(1.25,.03,-.2),L(1.38,.025,-.17)],[.02,.017,.012],4,()=>bone(.88))}
  /* pelvis and a shoulder blade, flattened bony plates */
  {const g=lump(7,8,5),M=new T.M4();qE(.15,-yaw,.6);M.compose(L(-.72,.09,.04),_q,_v2.set(.16,.05,.12));accAdd(A,g,M,()=>bone(.9));
    const g2=lump(11,7,4);qE(1.2,-yaw+.6,0);M.compose(L(.55,.05,.38),_q,_v2.set(.14,.1,.02));accAdd(A,g2,M,()=>bone(.88))}
  /* the leg bones, scattered where the scavengers pulled them */
  for(let i=0;i<6;i++){const a=r()*TAU,d=.45+.5*r(),bx=Math.cos(a)*d-.1,bz=Math.sin(a)*d,b2=a+(r()-.5)*2,l=.22+.12*r();
    const p0=L(bx,.03,bz),p2=L(bx+Math.cos(b2)*l,.03,bz+Math.sin(b2)*l),p1=p0.clone().lerp(p2,.5);tube([p0,p1,p2],[.028,.016,.026],5,()=>bone(.85+.15*r()))}
  /* odd bones about the plain */
  for(let s=0;s<(MOB?4:7);s++){let x,z,ok=false;for(let t=0;t<30&&!ok;t++){x=rr(-20,18);z=rr(-15,15);ok=inIsland(x,z,1.5)&&pondD(x,z)>1.5&&!inBould(x,z,.3)&&kopF(x,z)<.3}
    if(!ok)continue;BONES.push([x,z]);const a=r()*TAU,l=.2+.15*r(),p0=new V3(x,gH(x,z)+.025,z),p2=new V3(x+Math.cos(a)*l,0,z+Math.sin(a)*l);p2.y=gH(p2.x,p2.z)+.025;
    tube([p0,p0.clone().lerp(p2,.5),p2],[.026,.015,.024],5,()=>bone(.88+.12*r()));
    if(r()<.5){const b=a+1.5+r(),q0=new V3(x+.12,gH(x+.12,z+.05)+.02,z+.05),q1=new V3(q0.x+Math.cos(b)*.16,0,q0.z+Math.sin(b)*.16);q1.y=gH(q1.x,q1.z)+.02;
      tube([q0,q1],[.014,.01],4,()=>bone(.8))}}
  const g=geoFrom(A.P,null,A.C,A.I),ms=new T.Mesh(g,lyM);ms.castShadow=ms.receiveShadow=true;ms.userData.L5=1;W.add(ms)})();
/* burrows: the mouth sloping down into the dark under a lip of trodden earth, and the fan of loose red soil thrown out
   in front of it, with clods rolled off the heap. The terrain under the heap is tinted by the dug-soil mask */
(function burrows(){const r=lcg(6262),S=acc(),H=acc();
  /* the crown of the heap again, for bedding the big clods into it */
  const dugH=(x,z,bx,bz,c,s)=>{const dx=x-bx,dz=z-bz,u=dx*c+dz*s,v=-dx*s+dz*c,e=Math.max(0,1-Math.hypot((u-.55)/.5,v/.5));return .14*Math.pow(e,.7)*(.75+.5*fbm2(x*6,z*6,2))-.02};
  /* loose spoil: crumbs and clods with dark gaps between them, a few pale pebbles of subsoil, all drawn per pixel */
  const spM=new T.MSM({vertexColors:true,roughness:1,metalness:0});
  spM.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vSp;").replace("#include <begin_vertex>","#include <begin_vertex>\nvSp=position;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vSp;"+GLSL_NOISE+FD_GLSL+"vec2 spV(vec3 p){vec3 i=floor(p),f=fract(p);float d1=9.,d2=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;"+
        "float d=length(g+vec3(dh3(c),dh3(c+17.1),dh3(c+31.7))-f);if(d<d1){d2=d1;d1=d;id=dh3(c+5.3);}else if(d<d2)d2=d;}return vec2(d2-d1,id);}"+
        /* clods a few centimetres across, rounded, with dark gaps between them; crumbs on them; the odd pale pebble */
        "float spH(vec3 p,float px,vec2 v){float g=dn3(p*150.+3.);return smoothstep(0.,.4,v.x)*.0022*fd(px,.035)+(dn3(p*60.+7.)-.5)*.0016*fd(px,.016)+(g-.5)*.001*fd(px,.006);}")
      .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 spq=vSp+vec3(dn3(vSp*13.),dn3(vSp*13.+9.),dn3(vSp*13.+4.))*.05;vec2 spa=spV(spq*20.),spb=spV(spq*42.+3.);vec2 spv=mix(spa,spb,smoothstep(.4,.6,dn3(vSp*4.3+2.)));
      spv.x=mix(.4,spv.x,smoothstep(.3,.55,dn3(vSp*11.+6.)));
      {vec3 p=vSp;float px=length(fwidth(p)),g=dn3(p*150.+3.),pb=step(.95,spb.y)*smoothstep(.25,.4,spb.x)*fd(px,.012),f=fd(px,.035);
       diffuseColor.rgb*=mix(1.,(.68+.32*smoothstep(0.,.16,spv.x))*(.86+.28*spv.y),f)*(.86+.28*g*fd(px,.006)+.14*(1.-fd(px,.006)))*(.9+.2*dn3(p*9.));
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.45,1.38,1.3),pb*.8);}`)
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {vec3 p=vSp;float px=length(fwidth(p)),h=spH(p,px,spv);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1)*faceDirection;
       vec3 gB=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);if(abs(det)>1e-12)normal=normalize(abs(det)*normal-gB);}`)};
  withSoft(spM,"serSpS");
  for(const[bx,bz,yaw]of BURROWS){const c=Math.cos(yaw),s=Math.sin(yaw),W=(u,v)=>[bx+u*c-v*s,bz+u*s+v*c];
    {const o=H.P.length/3,NA=12,NR=4;for(let j=0;j<NR;j++){const t=j/(NR-1);for(let k=0;k<NA;k++){const a=k/NA*TAU,[x,z]=W(Math.cos(a)*.3*(.25+.75*t),Math.sin(a)*.22*(.25+.75*t));
        H.P.push(x,gH(x,z)+(j===NR-1?.008:j===NR-2?.03:.012),z);const v=j<2?.02+.05*t:.3,cc=sC(v*1.2,v*.85,v*.6);H.C.push(cc.r,cc.g,cc.b)}}
      for(let j=0;j<NR-1;j++)for(let k=0;k<NA;k++){const a=o+j*NA+k,b=o+j*NA+(k+1)%NA;H.I.push(a,b,a+NA,b,b+NA,a+NA)}
      const ci=H.P.length/3;H.P.push(bx,gH(bx,bz)+.012,bz);const cc=sC(.012,.009,.006);H.C.push(cc.r,cc.g,cc.b);
      for(let k=0;k<NA;k++)H.I.push(ci,o+(k+1)%NA,o+k)}
    {const o=S.P.length/3,NU=MOB?12:16,NV=MOB?8:10;for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const u=.18+i/(NU-1)*.95,v=(j/(NV-1)-.5)*1.05*(.5+.6*(i/(NU-1))),[x,z]=W(u,v);
        /* a heap of thrown spoil is lumpy, not a dome: shovelfuls slumped one over another, and a crumbly skirt where it ran down */
        const e=Math.max(0,1-Math.hypot((u-.55)/.5,v/.5)),lp=fbm2(x*14+bx,z*14,2)-.5,ck=fbm2(x*34+bz,z*34-bx,2)-.5,
          h=(.14*Math.pow(e,.7)*(.75+.5*fbm2(x*6,z*6,2))+.06*lp*e+.022*ck*Math.min(1,e*3))*(i&&j&&i<NU-1&&j<NV-1?1:0)-.02;
        /* fresh spoil is the darker, damper subsoil; the crown of the heap has dried paler */
        S.P.push(x,gH(x,z)+h,z);const cc=sC(.3,.2,.13).lerp(sC(.42,.31,.2),ss(.05,.14,h)).multiplyScalar(.8+.35*fbm2(x*9,z*9,2)+.25*lp+.3*ck);S.C.push(cc.r,cc.g,cc.b)}
      for(let j=0;j<NV-1;j++)for(let i=0;i<NU-1;i++){const a=o+j*NU+i;S.I.push(a,a+NU,a+1,a+1,a+NU,a+NU+1)}}
    /* clods rolled off the heap, the bigger ones bedded half into it */
    for(let i=0;i<(MOB?8:12);i++){const big=i<4,[x,z]=big?W(.35+.4*r(),(r()-.5)*.5):W(.3+r(),(r()-.5)*1.3),sz=big?.035+.025*r():.016+.03*r()*r(),g=lump(i+bx,5,3,.4),M=new T.M4();
      M.compose(_v.set(x,gH(x,z)+(big?dugH(x,z,bx,bz,c,s)+sz*.1:sz*.3),z),qE((r()-.5)*.6,r()*TAU,(r()-.5)*.6),_v2.set(sz,sz*(.6+.25*r()),sz*(.9+.4*r())));
      accAdd(S,g,M,()=>{const cc=sC(.34,.23,.14).lerp(sC(.43,.32,.21),r()*.6).multiplyScalar(.75+.35*r());return[cc.r,cc.g,cc.b]})}}
  const ms=new T.Mesh(geoFrom(S.P,null,S.C,S.I),spM);ms.castShadow=ms.receiveShadow=true;ms.userData.L5=1;W.add(ms);
  const hm=new T.MSM({vertexColors:true,side:2,roughness:1,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const mh=new T.Mesh(geoFrom(H.P,null,H.C,H.I),hm);mh.receiveShadow=true;mh.userData.L5=1;W.add(mh)})();
/* contact shadows: an ellipse of shade draped on the ground under each thing that stands or lies on it, darkest at its
   foot. Drawn as a 2x multiply over the terrain, like the prints */
(function contactAO(){const P=[],Q=[],I=[];
  const add=(x,z,rx,rz,yaw,k,n)=>{const o=P.length/3,c=Math.cos(yaw),s=Math.sin(yaw);n=n||4;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n*2-1,v=j/n*2-1,X=x+u*rx*c-v*rz*s,Z=z+u*rx*s+v*rz*c;P.push(X,gH(X,Z)+.012,Z);Q.push(u,v,k)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=o+j*(n+1)+i;I.push(a,a+1,a+n+2,a,a+n+2,a+n+1)}};
  for(const t of TREES){const tr=.03*t.h+.04;if(t.k==="baobab"){add(t.x,t.z,t.r*.62,t.r*.62,0,.5,5);continue}
    add(t.x,t.z,tr*9,tr*9,0,.55,4);add(t.x,t.z,t.r*.75,t.r*.68,t.s,.16,5)}
  for(const[x,z,s]of SHRUBS)add(x,z,s*1.05,s*.95,x,.42,3);
  for(const[x,z,h,k]of TERMITE)add(x,z,h*(k===1?1.6:1.05),h*(k===1?1.5:1),z,.45,4);
  BOULD.forEach(([x,z,rx,ry,rz,yaw])=>add(x,z,rx*1.25,rz*1.25,-yaw,.5,3));
  add(CARCASS[0],CARCASS[1],1,.7,-CARCASS[2],.3,3);
  for(const[x,z,s0]of PLAINROCK)add(x,z,s0*1.9,s0*1.7,x*5,.45,2);
  for(const[x,z,k]of DEADWOOD)add(x,z,k===0?1.6:1,k===0?.5:.4,x*3,.25,3);
  const g=geoFrom(P,null,null,I,{aQ:{a:Q,n:3}});
  const m=new T.SM({transparent:true,depthWrite:false,blending:5,blendSrc:208,blendDst:202,blendSrcAlpha:200,blendDstAlpha:201,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
    vertexShader:`attribute vec3 aQ;varying vec3 vQ;void main(){vQ=aQ;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vQ;void main(){float r=length(vQ.xy);if(r>1.)discard;float s=vQ.z*pow(1.-r,1.6);gl_FragColor=vec4(vec3(.5*(1.-s)),1.);}`});
  m.customProgramCacheKey=()=>"serCAO";
  const ms=new T.Mesh(g,m);ms.renderOrder=1;ms.userData.L5=1;W.add(ms)})();

/* ---------------- the pond: a planar mirror of the island and sky, murky depth, ripples from trunks, wind and rain ---------------- */
await breathe();
/* everything from here on (the pond, the herds, the birds) keeps the draws it had before the kopje and the sward were rebuilt */
sd=MOB?1123379385:-2028828192;
const RTc=bloom&&bloom.renderTargetsHorizontal&&bloom.renderTargetsHorizontal[0]?bloom.renderTargetsHorizontal[0].constructor:null;
const NRIP=12,RIP=[];for(let i=0;i<NRIP;i++)RIP.push(new T.V4(0,0,-99,0));let _ripI=0;
/* a ring spreading from (x,z) in island metres; amp ~1 for a trunk or a muzzle, ~.4 for a raindrop */
function ripple(x,z,amp){const r=RIP[_ripI++%NRIP];r.set(x,z,st.t,amp==null?1:amp)}
QX.ripple=ripple;
const poU={uT:{value:0},uWL:{value:POND.wy},uRip:{value:RIP},uRain:{value:0},uWind:{value:new T.V2(1,0)},uWS:{value:.3},
  uRef:{value:null},uTM:{value:new T.M4()},uHasR:{value:0},uMud:{value:0},uNt:{value:0}};
let POND_MESH=null,POND_RT=null;
(function buildPond(){
  const x0=POND.x-POND.rx*1.45,x1=POND.x+POND.rx*1.45,z0=POND.z-POND.rz*1.5,z1=POND.z+POND.rz*1.5,d=MOB?.35:.24;
  const nx=Math.ceil((x1-x0)/d)+1,nz=Math.ceil((z1-z0)/d)+1,P=[],B=[],I=[],id=new Int32Array(nx*nz).fill(-1);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*d,z=z0+j*d;if(pondD(x,z)>.9)continue;id[j*nx+i]=P.length/3;P.push(x,0,z);B.push(gH(x,z))}
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=id[j*nx+i],b=id[j*nx+i+1],c=id[(j+1)*nx+i],e=id[(j+1)*nx+i+1];
    if(a<0||b<0||c<0||e<0)continue;I.push(a,c,b,b,c,e)}
  const N=[];for(let k=0;k<P.length/3;k++)N.push(0,1,0);
  const g=geoFrom(P,N,null,I,{aBed:{a:B,n:1}});
  const m=new T.MSM({color:0xffffff,roughness:.2,metalness:0,transparent:true,depthWrite:false});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,poU);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float aBed;varying float vBed;varying vec3 vLp;varying vec4 vRU;uniform mat4 uTM;varying vec3 vAX,vAY,vAZ;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvBed=aBed;vLp=position;vRU=uTM*vec4(position,1.);vAX=normalize(normalMatrix*vec3(1,0,0));vAY=normalize(normalMatrix*vec3(0,1,0));vAZ=normalize(normalMatrix*vec3(0,0,1));");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>",`#include <common>
      uniform float uT,uWL,uRain,uWS,uHasR,uMud,uNt;uniform vec4 uRip[${NRIP}];uniform vec2 uWind;uniform sampler2D uRef;
      varying float vBed;varying vec3 vLp;varying vec4 vRU;varying vec3 vAX,vAY,vAZ;`+GLSL_NOISE+`
      /* height of the water surface at p: wind chop drifting downwind, expanding rings, and a drizzle of raindrop rings */
      float wH(vec2 p){
        vec2 w=uWind*uT*(.25+uWS*.9);
        float h=(dn2(p*1.7-w)-.5)*.05*(.25+uWS)+(dn2(p*4.3+w.yx*1.6)-.5)*.022*(.3+uWS);
        for(int i=0;i<${NRIP};i++){vec4 r=uRip[i];float age=uT-r.z;if(age<0.||age>4.)continue;
          float dd=length(p-r.xy),fr=age*.85;float env=exp(-age*1.05)*exp(-pow((dd-fr)*3.2,2.))*smoothstep(0.,.3,age);
          h+=r.w*.06*env*sin((dd-fr)*22.)/(1.+dd*1.5);}
        if(uRain>.01){vec2 c=p*2.4;vec2 ic=floor(c);for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1);vec2 cc=ic+o;
          float h1=dh2(cc),ph=fract(uT*.7*(.7+h1)+h1*7.);vec2 ctr=cc+vec2(dh2(cc+3.1),dh2(cc+7.7));float dd=length(c-ctr);
          float on=step(h1,uRain*1.1);h+=on*.012*sin((dd-ph*1.2)*28.)*exp(-pow((dd-ph*1.2)*5.,2.))*(1.-ph);}}
        return h;}`)
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        float e=.05,h0=wH(vLp.xz);vec3 wn=vec3((h0-wH(vLp.xz+vec2(e,0)))/e,1.,(h0-wH(vLp.xz+vec2(0,e)))/e);
        /* from afar a pixel spans many ripples: their normals average out, so the water settles into a clean mirror
           instead of a speckle of sky and silt */
        float pxw=length(fwidth(vLp.xz));wn.xz*=1.-.85*smoothstep(.025,.12,pxw);wn=normalize(wn);
        normal=normalize(vAX*wn.x+vAY*wn.y+vAZ*wn.z);
        float dep=uWL-vBed;if(dep<-.01)discard;`)
      .replace("#include <color_fragment>",`#include <color_fragment>
        float dp=max(uWL-vBed,0.);
        /* the silt makes it an opaque tea-brown; the dry season stirs it greener and darker */
        vec3 sh=mix(vec3(.2,.16,.08),vec3(.17,.17,.08),uMud),dpC=mix(vec3(.035,.05,.035),vec3(.04,.045,.02),uMud);
        diffuseColor.rgb=mix(sh,dpC,smoothstep(.0,.8,dp));
        diffuseColor.a=smoothstep(0.,.07,dp)*mix(.6,.96,smoothstep(.02,.55,dp));`)
      .replace("#include <opaque_fragment>",`
        vec3 vd=normalize(vViewPosition);float fres=.03+.97*pow(1.-clamp(dot(normal,vd),0.,1.),5.);
        fres=mix(.26,1.,fres);
        vec2 ru=vRU.xy/vRU.w+normal.xz*${MOB?".035":".024"};
        vec3 rc=uHasR>.5?texture2D(uRef,ru).rgb:vec3(.4,.35,.3);
        /* the phone's small mirror carries the sun disc over many pixels: cap it so the glint does not flood the pond */
        rc=min(rc,vec3(${MOB?"1.35":"4."}))*${MOB?".86":"1."};
        outgoingLight=mix(outgoingLight,rc,fres*.92);
        diffuseColor.a=max(diffuseColor.a,smoothstep(0.,.07,dp)*fres*.9);
        #include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>"serPond";
  const mesh=new T.Mesh(g,m);mesh.renderOrder=2;mesh.position.y=POND.wy;W.add(mesh);POND_MESH=mesh;
  if(!RTc)return;
  /* the mirror: rendered from the camera reflected in the water plane, with the near plane tilted onto the water
     (an oblique projection) so nothing below the surface leaks into it */
  /* desktop near full size so a bird or a muzzle reads in it, but never exactly the canvas's: at that size the shared sky's
     clouds drop out of the mirror */
  const sc=MOB?.32:.9,rt=new RTc(Math.max(64,innerWidth*sc|0),Math.max(64,innerHeight*sc|0),{type:bloom.renderTargetsHorizontal[0].texture.type});
  rt.texture.generateMipmaps=false;poU.uRef.value=rt.texture;POND_RT=rt;
  const rc=De.clone();rc.layers.mask=1<<LR;
  const nrm=new V3(),wp=new V3(),cp=new V3(),rot=new T.M4(),look=new V3(),tgt=new V3(),view=new V3(),pn=new V3(),pp=new V3(),rinv=new T.M4(),cpl=new T.V4(),q=new T.V4();
  const TM=poU.uTM.value,TB=new T.M4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  let busy=false;const MIRS=QX.mir={rect:null,hid:0},eyeL=new V3();
  /* the pond's footprint in the mirror's clip space, widened for the ripples' displacement: only what lands inside it
     is ever sampled, so the mirror is scissored to it and animals outside it are left out. null when it reaches behind the camera. */
  g.computeBoundingBox();const pbb=g.boundingBox,pPV=new T.M4(),pc=new T.V4(),PRM=.1;
  const pondRect=()=>{pPV.multiplyMatrices(rc.projectionMatrix,rc.matrixWorldInverse).multiply(mesh.matrixWorld);let x0=9,x1=-9,y0=9,y1=-9;
    for(let k=0;k<8;k++){pc.set(k&1?pbb.max.x:pbb.min.x,k&2?pbb.max.y+.3:pbb.min.y-.3,k&4?pbb.max.z:pbb.min.z,1).applyMatrix4(pPV);if(pc.w<=1e-3)return null;
      const x=pc.x/pc.w,y=pc.y/pc.w;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    x0=Math.max(-1,x0-PRM);x1=Math.min(1,x1+PRM);y0=Math.max(-1,y0-PRM);y1=Math.min(1,y1+PRM);return x1>x0&&y1>y0?[x0,x1,y0,y1]:[-1,-.99,-1,-.99]};
  mesh.onBeforeRender=(ren,scn,cam)=>{
    if(busy||cam!==De)return;
    /* the mirror is redrawn on the frames the shadow map is not (the sky dome counts them), so no frame pays for both */
    if(((_shF-1)&1)&&poU.uHasR.value)return;
    const w=Math.max(64,innerWidth*sc|0),h=Math.max(64,innerHeight*sc|0);if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
    wp.setFromMatrixPosition(mesh.matrixWorld);rot.extractRotation(mesh.matrixWorld);nrm.set(0,1,0).applyMatrix4(rot);
    cp.setFromMatrixPosition(cam.matrixWorld);view.subVectors(wp,cp);if(view.dot(nrm)>0)return;
    view.reflect(nrm).negate().add(wp);rot.extractRotation(cam.matrixWorld);look.set(0,0,-1).applyMatrix4(rot).add(cp);
    tgt.subVectors(wp,look).reflect(nrm).negate().add(wp);
    rc.position.copy(view);rc.up.set(0,1,0).applyMatrix4(rot).reflect(nrm);rc.lookAt(tgt);rc.far=cam.far;rc.near=cam.near;
    rc.updateMatrixWorld();rc.projectionMatrix.copy(cam.projectionMatrix);
    TM.copy(TB).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse).multiply(mesh.matrixWorld);
    rinv.extractRotation(rc.matrixWorldInverse);pn.copy(nrm).applyMatrix4(rinv).normalize();pp.copy(wp).applyMatrix4(rc.matrixWorldInverse);cpl.set(pn.x,pn.y,pn.z,-pn.dot(pp));
    const pm=rc.projectionMatrix.elements;
    q.x=(Math.sign(cpl.x)+pm[8])/pm[0];q.y=(Math.sign(cpl.y)+pm[9])/pm[5];q.z=-1;q.w=(1+pm[10])/pm[14];
    cpl.multiplyScalar(2/cpl.dot(q));pm[2]=cpl.x;pm[6]=cpl.y;pm[10]=cpl.z+1-.003;pm[14]=cpl.w;
    rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
    busy=true;const prt=ren.getRenderTarget(),au=ren.shadowMap.autoUpdate,nu=ren.shadowMap.needsUpdate,ac=ren.autoClear;
    ren.shadowMap.autoUpdate=ren.shadowMap.needsUpdate=false;ren.autoClear=true;mesh.visible=false;
    const pr=pondRect();if(pr){rt.scissor.set((pr[0]+1)*.5*w|0,(pr[2]+1)*.5*h|0,Math.ceil((pr[1]-pr[0])*.5*w)+1,Math.ceil((pr[3]-pr[2])*.5*h)+1);rt.scissorTest=true}else rt.scissorTest=false;
    MIRS.rect=pr;try{mirCull(W.worldToLocal(eyeL.copy(cp)));MIRS.hid=_mrH.length;ren.setRenderTarget(rt);ren.state.buffers.depth.setMask(true);ren.clear();ren.render(scn,rc)}catch(_){}
    mirCull(null);
    mesh.visible=true;ren.shadowMap.autoUpdate=au;ren.shadowMap.needsUpdate=nu;ren.autoClear=ac;ren.setRenderTarget(prt);
    const vp=cam.viewport;if(vp!==undefined)ren.state.viewport(vp);
    busy=false;poU.uHasR.value=1}})();
/* lily pads and their flowers: a notched disc, floating on whatever the level is */
let PADS=null;
(function buildPads(){
  const P=[],I=[],n=14;P.push(0,0,0);for(let k=0;k<=n;k++){const a=.35+k/n*(TAU-.7);P.push(Math.cos(a),0,Math.sin(a))}
  for(let k=0;k<n;k++)I.push(0,k+2,k+1);
  const N=[];for(let k=0;k<P.length/3;k++)N.push(0,1,0);
  const g=geoFrom(P,N,null,I);
  /* the pad's face: veins radiating from the stalk, a wavy margin flushed red-brown, a few blemishes, the skin glossy-dark */
  const pm=new T.LAM({color:0xffffff,side:2});
  pm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 vLp;varying float vSd;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvLp=position.xz;vSd=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vLp;varying float vSd;"+GLSL_NOISE)
      .replace("#include <color_fragment>",`#include <color_fragment>
        {float r=length(vLp),a=atan(vLp.y,vLp.x),vn=smoothstep(.82,1.,abs(sin(a*11.+r*1.5)))*smoothstep(.08,.25,r)*(1.-.5*r);
         diffuseColor.rgb*=1.+.28*vn-.1*smoothstep(.3,0.,r);
         float rim=smoothstep(.78,.98,r+.05*sin(a*17.+vSd*9.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.1,.05)*(.8+.4*vSd),rim*.55);
         float bl=smoothstep(.7,.78,dn2(vLp*5.+vSd*31.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.26,.1),bl*.6);
         diffuseColor.rgb*=.92+.16*dn2(vLp*14.+vSd*7.);}`)};
  pm.customProgramCacheKey=()=>"serPad";
  const cnt=MOB?26:44,im=new T.IM(g,pm,cnt),M=new T.M4(),c=new C3();
  const pads=[];let tries=0;
  while(pads.length<cnt&&tries++<4000){const a=rnd()*TAU,r=Math.sqrt(rnd()),x=POND.x+Math.cos(a)*POND.rx*r,z=POND.z+Math.sin(a)*POND.rz*r,pd=pondD(x,z);
    if(pd>-.5||pd<-2.4||x>POND.x+2&&z<POND.z)continue;if(pads.some(p=>Math.hypot(p.x-x,p.z-z)<.55))continue;
    pads.push({x,z,s:rr(.18,.34),r:rnd()*TAU,ph:rnd()*TAU,bed:gH(x,z)})}
  pads.forEach((p,i)=>{c.copy(sC(.3+.12*rnd(),.45+.12*rnd(),.18));im.setColorAt(i,c)});
  im.count=pads.length;im.userData.refl=1;im.frustumCulled=false;W.add(im);PADS={im,pads,M};
  /* white-and-blue water lilies on a few of them (Nymphaea caerulea) */
  const fg=new T.Cone(1,1.1,7,1,true);fg.translate(0,.55,0);fg.rotateX(Math.PI);fg.translate(0,1.1,0);
  const fl=pads.filter((_,i)=>i%4===1),fm=new T.IM(fg,new T.LAM({color:0xffffff,side:2,emissive:0x221a28}),fl.length);
  fl.forEach((p,i)=>fm.setColorAt(i,sC(.72+.2*rnd(),.78,.95)));fm.count=fl.length;fm.userData.refl=1;fm.frustumCulled=false;W.add(fm);
  PADS.fm=fm;PADS.fl=fl})();
UPD.push((dt,t)=>{
  poU.uT.value=t;poU.uWL.value=POND.wy;poU.uRain.value=WX.rain;poU.uWS.value=st.wn;poU.uWind.value.set(WIND.x,WIND.z);
  poU.uMud.value=1-SEA.wl;poU.uNt.value=LK.night||0;
  if(POND_MESH)POND_MESH.position.y=POND.wy;
  if(WX.rain>.05&&rnd()<WX.rain*dt*10){const a=rnd()*TAU,r=Math.sqrt(rnd())*.85;ripple(POND.x+Math.cos(a)*POND.rx*r,POND.z+Math.sin(a)*POND.rz*r,.35+.3*rnd())}
  if(PADS){const{im,pads,M,fm,fl}=PADS;
    const pose=(p,yy,s,i,tg)=>{const bob=.012*Math.sin(t*1.3+p.ph)*(.3+st.wn),y=Math.max(POND.wy,p.bed+.02)+yy+bob,
      dx=.05*Math.sin(t*.4+p.ph)*st.wn;_q.setFromAxisAngle(_yAx,p.r+.08*Math.sin(t*.3+p.ph));
      M.compose(_v.set(p.x+dx,y,p.z),_q,_v2.set(s,s,s));tg.setMatrixAt(i,M)};
    pads.forEach((p,i)=>pose(p,.004,p.s,i,im));im.instanceMatrix.needsUpdate=true;
    fl.forEach((p,i)=>pose(p,.01,p.s*.28,i,fm));fm.instanceMatrix.needsUpdate=true}});

/* ---------------- animals I: bodies from signed distances, meshed once, skinned to their own bones on the GPU ----------------
   A species is a skeleton of bones (rest pose, metres, +z forward, ground at y=0) and a list of soft primitives hung on
   those bones: round cones and ellipsoids blended with a smooth minimum, so a shoulder flows into a neck the way muscle
   and skin do. The field is sampled on a grid and meshed by surface nets; each vertex is weighted to the bones of the
   primitives nearest it, so joints bend smoothly. Thin lower legs are plain tubes, rigid to their bone. Patterns
   (stripes, giraffe patches) are drawn per pixel from the rest-pose position, so they stay sharp and ride the skin. */
const NB=32;
function Rig(){this.B=[];this.by={};this.prims=[];this.tubes=[]}
Rig.prototype.bone=function(n,p,h,t){const i=this.B.length,H=new V3(...h),Tt=new V3(...t);
  this.B.push({n,p:p==null?-1:this.by[p],h:H,t:Tt,len:H.distanceTo(Tt),dir:new V3().subVectors(Tt,H).normalize()});this.by[n]=i;return i};
/* soft primitives: c = round cone a→b (radii ra→rb), e = ellipsoid (centre, radii, forward axis) */
Rig.prototype.c=function(bn,a,b,ra,rb,o){o=o||{};const A=new V3(...a),B=new V3(...b),ba=new V3().subVectors(B,A),l2=Math.max(ba.lengthSq(),1e-8),rr0=ra-rb,a2=l2-rr0*rr0,il2=1/l2;
  const d=(px,py,pz)=>{const pax=px-A.x,pay=py-A.y,paz=pz-A.z,y=pax*ba.x+pay*ba.y+paz*ba.z,z=y-l2;
    const xx=pax*l2-ba.x*y,xy=pay*l2-ba.y*y,xz=paz*l2-ba.z*y,x2=xx*xx+xy*xy+xz*xz,y2=y*y*l2,z2=z*z*l2,k=Math.sign(rr0)*rr0*rr0*x2;
    if(Math.sign(z)*a2*z2>k)return Math.sqrt(x2+z2)*il2-rb;
    if(Math.sign(y)*a2*y2<k)return Math.sqrt(x2+y2)*il2-ra;
    return(Math.sqrt(Math.max(0,x2*a2*il2))+y*rr0)*il2-ra};
  const m=Math.max(ra,rb)+(o.n||0);
  this._p(bn,d,[Math.min(A.x,B.x)-m,Math.min(A.y,B.y)-m,Math.min(A.z,B.z)-m,Math.max(A.x,B.x)+m,Math.max(A.y,B.y)+m,Math.max(A.z,B.z)+m],o);return this};
Rig.prototype.e=function(bn,c,r,o){o=o||{};const C=new V3(...c),R=new V3(...r),f=new V3(...(o.f||[0,0,1])).normalize(),u=new V3(...(o.u||[0,1,0]));
  const x=new V3().crossVectors(u,f).normalize();u.crossVectors(f,x).normalize();
  const d=(px,py,pz)=>{const qx=px-C.x,qy=py-C.y,qz=pz-C.z,lx=(qx*x.x+qy*x.y+qz*x.z)/R.x,ly=(qx*u.x+qy*u.y+qz*u.z)/R.y,lz=(qx*f.x+qy*f.y+qz*f.z)/R.z;
    const k0=Math.sqrt(lx*lx+ly*ly+lz*lz),k1=Math.sqrt(lx*lx/(R.x*R.x)+ly*ly/(R.y*R.y)+lz*lz/(R.z*R.z));return k1<1e-9?-Math.min(R.x,R.y,R.z):k0*(k0-1)/k1};
  const m=Math.max(R.x,R.y,R.z)+(o.n||0);this._p(bn,d,[C.x-m,C.y-m,C.z-m,C.x+m,C.y+m,C.z+m],o);return this};
Rig.prototype._p=function(bn,d0,bb,o){const n=o.n||0,nf=o.nf||6,sd=this.prims.length*7.3;
  const d=n?(x,y,z)=>d0(x,y,z)+n*(fbm3(x*nf+sd,y*nf,z*nf,3)-.5)*2:d0;
  this.prims.push({b:this.by[bn],d,bb,k:o.k==null?.06:o.k,tag:o.tag||0,rg:o.rg||0,w:o.w||1,sub:!!o.sub,lod:o.lod||0})};
/* hair: n strands rooted on the meshed surface near the points at(r) gives (rest metres), leaving along dir(p,n,r), each a
   tapered ribbon that droops under its own weight. Only the near body carries them. o: {n, at, dir, len:[a,b], w, seg,
   droop, lift (how far the root direction leans to the skin normal), tag, rg, root, tip (colour factors), cv} */
Rig.prototype.hair=function(bn,o){(this.hairs||(this.hairs=[])).push(Object.assign({b:this.by[bn],seg:4,w:.006,droop:.4,lift:.3,root:.65,tip:1.12,cv:.18,tag:0,rg:4},o));return this};
/* a rigid tube (lower legs, bird legs): rings along a→b */
Rig.prototype.tube=function(bn,a,b,ra,rb,o){this.tubes.push({b:this.by[bn],a:new V3(...a),bb:new V3(...b),ra,rb,o:o||{}});return this};

/* sample, mesh and skin. cell: grid spacing; colF(p,n,tag,rg,bone) → [r,g,b] (linear) */
/* opt.dil fattens the whole body by that much; opt.lo halves the rings of the rigid tubes (the coarse stand-in that draws
   the shadow and the reflection: it is left unfattened, since the full body takes its shadow and must not sit inside it) */
function buildBody(R,cell,colF,opt){opt=opt||{};
  /* lod 1: only on the near body; lod 2: only on the coarser stand-ins */
  const keep=q=>!(q.lod===1&&opt.crs)&&!(q.lod===2&&!opt.crs),P=R.prims.filter(keep);let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
  for(const p of P){x0=Math.min(x0,p.bb[0]);y0=Math.min(y0,p.bb[1]);z0=Math.min(z0,p.bb[2]);x1=Math.max(x1,p.bb[3]);y1=Math.max(y1,p.bb[4]);z1=Math.max(z1,p.bb[5])}
  const pad=cell*2+.08;x0-=pad;y0-=pad;z0-=pad;x1+=pad;y1+=pad;z1+=pad;
  const nx=Math.ceil((x1-x0)/cell)+1,ny=Math.ceil((y1-y0)/cell)+1,nz=Math.ceil((z1-z0)/cell)+1,sxy=nx*ny;
  const F=new Float32Array(nx*ny*nz).fill(9);
  for(const p of P){const ex=p.k+cell*2,i0=Math.max(0,Math.floor((p.bb[0]-ex-x0)/cell)),i1=Math.min(nx-1,Math.ceil((p.bb[3]+ex-x0)/cell)),
      j0=Math.max(0,Math.floor((p.bb[1]-ex-y0)/cell)),j1=Math.min(ny-1,Math.ceil((p.bb[4]+ex-y0)/cell)),k0=Math.max(0,Math.floor((p.bb[2]-ex-z0)/cell)),k1=Math.min(nz-1,Math.ceil((p.bb[5]+ex-z0)/cell)),k=p.k;
    for(let kk=k0;kk<=k1;kk++){const z=z0+kk*cell;for(let j=j0;j<=j1;j++){const y=y0+j*cell;let o=kk*sxy+j*nx+i0;for(let i=i0;i<=i1;i++,o++){
      const v=p.d(x0+i*cell,y,z),f=F[o];
      if(p.sub){const h=k>0?Math.max(k-Math.abs(-v-f),0)/k:0;F[o]=Math.max(f,-v)+h*h*k*.25}
      else if(k>0){const h=Math.max(k-Math.abs(f-v),0)/k;F[o]=Math.min(f,v)-h*h*k*.25}else F[o]=Math.min(f,v)}}}}
  if(opt.dil)for(let i=0;i<F.length;i++)F[i]-=opt.dil;
  const sF=(x,y,z)=>{let fx=(x-x0)/cell,fy=(y-y0)/cell,fz=(z-z0)/cell;fx=cl(fx,0,nx-1.001);fy=cl(fy,0,ny-1.001);fz=cl(fz,0,nz-1.001);
    const i=fx|0,j=fy|0,k=fz|0,tx=fx-i,ty=fy-j,tz=fz-k,o=k*sxy+j*nx+i;
    const a=F[o]+(F[o+1]-F[o])*tx,b=F[o+nx]+(F[o+nx+1]-F[o+nx])*tx,c=F[o+sxy]+(F[o+sxy+1]-F[o+sxy])*tx,d=F[o+sxy+nx]+(F[o+sxy+nx+1]-F[o+sxy+nx])*tx;
    const e=a+(b-a)*ty,f=c+(d-c)*ty;return e+(f-e)*tz};
  /* surface nets: one vertex per sign-changing cell, at the mean of its edge crossings */
  const cx=nx-1,cy=ny-1,cz=nz-1,cxy=cx*cy,VID=new Int32Array(cx*cy*cz).fill(-1),Pp=[];
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],cO=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],cv=new Float32Array(8);
  for(let k=0;k<cz;k++)for(let j=0;j<cy;j++)for(let i=0;i<cx;i++){let m=0;
    for(let c=0;c<8;c++){const v=F[(k+cO[c][2])*sxy+(j+cO[c][1])*nx+i+cO[c][0]];cv[c]=v;if(v<0)m|=1<<c}
    if(m===0||m===255)continue;let sx=0,sy=0,sz=0,n=0;
    for(const[a,b]of E){const va=cv[a],vb=cv[b];if((va<0)===(vb<0))continue;const t=va/(va-vb);
      sx+=cO[a][0]+(cO[b][0]-cO[a][0])*t;sy+=cO[a][1]+(cO[b][1]-cO[a][1])*t;sz+=cO[a][2]+(cO[b][2]-cO[a][2])*t;n++}
    VID[k*cxy+j*cx+i]=Pp.length/3;Pp.push(x0+(i+sx/n)*cell,y0+(j+sy/n)*cell,z0+(k+sz/n)*cell)}
  const I=[],cid=(i,j,k)=>i<0||j<0||k<0||i>=cx||j>=cy||k>=cz?-1:VID[k*cxy+j*cx+i];
  const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;if(flip)I.push(a,c,b,a,d,c);else I.push(a,b,c,a,c,d)};
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const o=k*sxy+j*nx+i,v=F[o]<0;
    if(i<nx-1&&v!==(F[o+1]<0))quad(cid(i,j-1,k-1),cid(i,j,k-1),cid(i,j,k),cid(i,j-1,k),v);
    if(j<ny-1&&v!==(F[o+nx]<0))quad(cid(i-1,j,k-1),cid(i-1,j,k),cid(i,j,k),cid(i,j,k-1),v);
    if(k<nz-1&&v!==(F[o+sxy]<0))quad(cid(i-1,j-1,k),cid(i,j-1,k),cid(i,j,k),cid(i-1,j,k),v)}
  /* outward normals from the field's gradient; the winding is checked against them once */
  const nV=Pp.length/3,N=new Float32Array(nV*3),e=cell*.75;
  for(let v=0;v<nV;v++){const x=Pp[v*3],y=Pp[v*3+1],z=Pp[v*3+2];_v.set(sF(x+e,y,z)-sF(x-e,y,z),sF(x,y+e,z)-sF(x,y-e,z),sF(x,y,z+e)-sF(x,y,z-e)).normalize();N[v*3]=_v.x;N[v*3+1]=_v.y;N[v*3+2]=_v.z}
  {let agree=0;const a=new V3(),b=new V3(),c=new V3();for(let t=0;t<I.length;t+=3*Math.max(1,(I.length/300|0))){a.fromArray(Pp,I[t]*3);b.fromArray(Pp,I[t+1]*3).sub(a);c.fromArray(Pp,I[t+2]*3).sub(a);b.cross(c);
    agree+=Math.sign(b.x*N[I[t]*3]+b.y*N[I[t]*3+1]+b.z*N[I[t]*3+2])}
    if(agree<0)for(let t=0;t<I.length;t+=3){const s0=I[t+1];I[t+1]=I[t+2];I[t+2]=s0}}
  const out={P:Array.from(Pp),N:Array.from(N),C:[],SI:[],SW:[],RG:[],TG:[],I};
  const nb=R.B.length,wb=new Float32Array(nb),dd=new Float32Array(P.length);
  const wAt=(x,y,z,o)=>{let dmin=1e9,pm=0;
    for(let q=0;q<P.length;q++){const p=P[q];if(p.sub){dd[q]=9;continue}
      if(x<p.bb[0]-.3||x>p.bb[3]+.3||y<p.bb[1]-.3||y>p.bb[4]+.3||z<p.bb[2]-.3||z>p.bb[5]+.3){dd[q]=9;continue}
      const d=p.d(x,y,z);dd[q]=d;if(d<dmin){dmin=d;pm=q}}
    wb.fill(0);for(let q=0;q<P.length;q++){if(dd[q]>8)continue;const p=P[q],sg=Math.max(.012,p.k*.6);wb[p.b]+=p.w*Math.exp(-Math.max(0,dd[q]-dmin)/sg)}
    skin4(wb,o);return pm};
  for(let v=0;v<nV;v++){const x=Pp[v*3],y=Pp[v*3+1],z=Pp[v*3+2],pm=wAt(x,y,z,out);
    /* ambient occlusion from the field: how far the surface is free along its normal */
    const nx2=N[v*3],ny2=N[v*3+1],nz2=N[v*3+2],h1=cell*2.5,ao=cl(.35+.65*(cl(sF(x+nx2*h1,y+ny2*h1,z+nz2*h1)/h1,0,1)*.6+cl(sF(x+nx2*h1*3,y+ny2*h1*3,z+nz2*h1*3)/(h1*3),0,1)*.4),0,1);
    const pr=P[pm],c=colF(_v.set(x,y,z),_v2.set(nx2,ny2,nz2),pr.tag,pr.rg,R.B[pr.b].n);
    out.C.push(c[0]*ao,c[1]*ao,c[2]*ao);out.RG.push(pr.rg);out.TG.push(pr.tag)}
  out.RP=out.P.slice();
  if(opt.hair&&R.hairs)R.hairs.forEach((H,hi)=>hairInto(R,H,out,colF,sF,wAt,cell,lcg(hi*7919+R.prims.length*131+17)));
  for(const tb of R.tubes)if(keep(tb.o))tubeInto(R,tb,out,colF,opt.lo);
  for(let i=out.RP.length;i<out.P.length;i++)out.RP.push(out.P[i]);
  const g=geoFrom(out.P,out.N,out.C,out.I,{aSI:{a:out.SI,n:4},aSW:{a:out.SW,n:4},aRP:{a:out.RP,n:3},aRG:{a:out.RG,n:1},aTG:{a:out.TG,n:1}});
  return g}
function skin4(wb,out){const idx=[0,0,0,0],w=[0,0,0,0];
  for(let b=0;b<wb.length;b++){const x=wb[b];if(x<=w[3])continue;let k=3;while(k>0&&x>w[k-1]){w[k]=w[k-1];idx[k]=idx[k-1];k--}w[k]=x;idx[k]=b}
  const s=w[0]+w[1]+w[2]+w[3]||1;out.SI.push(idx[0],idx[1],idx[2],idx[3]);out.SW.push(w[0]/s,w[1]/s,w[2]/s,w[3]/s)}
/* one hair group: each strand is found a root on the surface (a few Newton steps down the field), takes that spot's skin
   weights and coat colour, and is laid as a ribbon of seg quads that narrows to a point, both faces emitted so it shows from
   either side. Its rest position is its root's, so a striped coat stays striped up the hair. */
const _hP=new V3(),_hn=new V3(),_hd=new V3(),_hs=new V3(),_hc=new V3(),_hr=new V3();
function hairInto(R,H,out,colF,sF,wAt,cell,rn){const e=cell*.5,tw={SI:[],SW:[]},S=H.seg;
  const grad=(p,o)=>o.set(sF(p.x+e,p.y,p.z)-sF(p.x-e,p.y,p.z),sF(p.x,p.y+e,p.z)-sF(p.x,p.y-e,p.z),sF(p.x,p.y,p.z+e)-sF(p.x,p.y,p.z-e)).normalize();
  for(let s=0;s<H.n;s++){_hP.set(...H.at(rn));let d=9;
    for(let it=0;it<8;it++){d=sF(_hP.x,_hP.y,_hP.z);if(Math.abs(d)<cell*.04)break;grad(_hP,_hn);_hP.addScaledVector(_hn,-d)}
    if(Math.abs(d)>cell*.6)continue;grad(_hP,_hn);
    _hd.set(...H.dir(_hP,_hn,rn)).normalize().multiplyScalar(1-H.lift).addScaledVector(_hn,H.lift).normalize();
    const L=H.len[0]+(H.len[1]-H.len[0])*rn(),w=H.w*(.7+.6*rn());
    _hr.set(rn()-.5,rn()-.5,rn()-.5);_hs.crossVectors(_hd,_hr).normalize();
    tw.SI.length=tw.SW.length=0;const pm=wAt(_hP.x,_hP.y,_hP.z,tw);
    const c=colF(_hP,_hn,H.tag,H.rg,R.B[R.prims[pm].b].n),f=1+H.cv*(rn()*2-1),o=out.P.length/3,rx=_hP.x,ry=_hP.y,rz=_hP.z;
    _hc.copy(_hP).addScaledVector(_hn,-w*.4);
    for(let k=0;k<=S;k++){const t=k/S,wk=w*(1-t*.88)*.5,cf=f*(H.root+(H.tip-H.root)*Math.sqrt(t));
      const nx=_hn.x+_hd.x*.35,ny=_hn.y+_hd.y*.35,nz=_hn.z+_hd.z*.35,nl=Math.hypot(nx,ny,nz)||1;
      for(const sg of[-1,1]){out.P.push(_hc.x+_hs.x*wk*sg,_hc.y+_hs.y*wk*sg,_hc.z+_hs.z*wk*sg);out.N.push(nx/nl,ny/nl,nz/nl);
        out.C.push(c[0]*cf,c[1]*cf,c[2]*cf);out.SI.push(...tw.SI);out.SW.push(...tw.SW);out.RG.push(H.rg);out.TG.push(H.tag);out.RP.push(rx,ry,rz)}
      _hc.addScaledVector(_hd,L/S);_hd.y-=H.droop/S;_hd.x+=(rn()-.5)*.25/S;_hd.z+=(rn()-.5)*.25/S;_hd.normalize()}
    for(let k=0;k<S;k++){const a=o+k*2,b=a+1,c2=a+2,d2=a+3;out.I.push(a,b,d2,a,d2,c2,a,d2,b,a,c2,d2)}}}
function tubeInto(R,tb,out,colF,lo){const m=lo?Math.max(5,Math.ceil((tb.o.m||9)/2)):tb.o.m||9,n=lo?Math.max(2,Math.ceil((tb.o.n||5)/2)):tb.o.n||5,o=out.P.length/3,ax=new V3().subVectors(tb.bb,tb.a),L=ax.length();ax.normalize();
  const u=Math.abs(ax.y)>.9?new V3(1,0,0):new V3(0,1,0),bx=new V3().crossVectors(ax,u).normalize(),by=new V3().crossVectors(bx,ax);
  for(let i=0;i<=n;i++){const t=i/n,r=mix(tb.ra,tb.rb,t)*(tb.o.bulge?1+tb.o.bulge*Math.sin(t*Math.PI):1),c=_v2.copy(tb.a).addScaledVector(ax,L*t);
    for(let k=0;k<m;k++){const a=k/m*TAU,nx=bx.x*Math.cos(a)+by.x*Math.sin(a),ny=bx.y*Math.cos(a)+by.y*Math.sin(a),nz=bx.z*Math.cos(a)+by.z*Math.sin(a);
      const px=c.x+nx*r,py=c.y+ny*r,pz=c.z+nz*r;out.P.push(px,py,pz);out.N.push(nx,ny,nz);
      const col=colF(_v.set(px,py,pz),new V3(nx,ny,nz),tb.o.tag||0,tb.o.rg==null?1:tb.o.rg,R.B[tb.b].n);out.C.push(col[0],col[1],col[2]);
      out.SI.push(tb.b,0,0,0);out.SW.push(1,0,0,0);out.RG.push(tb.o.rg==null?1:tb.o.rg);out.TG.push(tb.o.tag||0)}}
  for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=o+i*m+k,b=o+i*m+(k+1)%m;out.I.push(a,a+m,b,b,a+m,b+m)}
  /* a closed bottom (hoof / foot) */
  const ci=out.P.length/3;out.P.push(tb.bb.x,tb.bb.y-tb.rb*.4,tb.bb.z);out.N.push(ax.x,ax.y,ax.z);
  const col=colF(_v.copy(tb.bb),ax,tb.o.tag||0,1,R.B[tb.b].n);out.C.push(col[0],col[1],col[2]);out.SI.push(tb.b,0,0,0);out.SW.push(1,0,0,0);out.RG.push(1);out.TG.push(tb.o.tag||0);
  for(let k=0;k<m;k++)out.I.push(o+n*m+k,o+n*m+(k+1)%m,ci)}

/* the skinned material: a standard (or, on phones, Lambert) surface whose vertices are moved by up to four bones;
   pat picks the per-pixel coat: 0 plain fur, 1 zebra, 2 giraffe, 4 elephant skin, 5 feathers */
const PAT_GLSL={
0:``,
1:`{float rg=vRG,ph;vec3 p=vRP;float w=dn3(p*3.1)*.5;
  if(rg<.5){ph=p.z*7.2+sin(p.y*5.+p.z*2.)*.35+w;
    if(p.z<uZ.x){float r=length(vec2(p.z-uZ.x,(p.y-uZ.y)*1.25));ph=mix(ph,r*8.8+w,smoothstep(0.,.25,uZ.x-p.z));}}
  else if(rg<1.5){float pb=p.z*7.2+sin(p.y*5.+p.z*2.)*.35+w;
    if(p.z<uZ.x){float r=length(vec2(p.z-uZ.x,(p.y-uZ.y)*1.25));pb=mix(pb,r*8.8+w,smoothstep(0.,.25,uZ.x-p.z));}
    ph=mix(p.y*13.+w*.6,pb,smoothstep(uZ.z-.2,uZ.z+.02,p.y));}
  else if(rg<2.5)ph=p.y*16.+p.z*5.+w*.6;
  else if(rg<3.5)ph=(p.z*.6+p.y*.8)*9.5+w;
  else ph=p.z*11.+w;
  float sv=sin(ph*6.2832)+(dn3(p*38.)-.5)*.22,aa=max(fwidth(sv)*.75,.015);float s=smoothstep(-aa,aa,sv);
  float bel=smoothstep(uZ.z+.08,uZ.z-.06,p.y)*step(rg,.5);s*=1.-bel*.85;
  if(rg>4.5&&rg<5.5)s=.15;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.016,.016),s*step(rg,4.5));}`,
2:`{vec3 p=vRP;float rg=vRG;float sc=rg<.5?4.:rg<1.5?7.5:rg<2.5?12.:5.;
  if(rg<3.5&&!(rg>.5&&rg<1.5&&p.y<uZ.y)){vec3 q=p*sc+vec3(dn3(p*6.)*.35);vec3 i=floor(q),f=fract(q);float d1=9.,d2=9.;vec3 cid;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=vec3(dh3(i+g),dh3(i+g+17.1),dh3(i+g+31.7));
      float d=length(g+o-f);if(d<d1){d2=d1;d1=d;cid=i+g;}else if(d<d2)d2=d;}
    /* Masai patches: ragged, lobed edges (the cell border pushed about by fine noise), darkest at the heart */
    float jg=(dn3(p*sc*5.3)-.5)*.11+(dn3(p*sc*13.)-.5)*.05,b=smoothstep(.07+jg,.13+jg,d2-d1);
    vec3 pc=mix(vec3(.16,.065,.022),vec3(.33,.15,.05),dh3(cid))*(1.-.25*dh3(cid+5.))*mix(.8,1.12,smoothstep(.12,.4,d2-d1));
    diffuseColor.rgb=mix(diffuseColor.rgb,pc*(diffuseColor.rgb/max(.001,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))))*1.4,b);}}`,
4:`{vec3 p=vRP;float w=sin(p.y*(vRG>.5&&vRG<1.5?55.:vRG>5.5?70.:28.)+dn3(p*5.)*4.);diffuseColor.rgb*=.9+.1*smoothstep(-.6,.6,w)+.06*(dn3(p*14.)-.5);
  float rc=min(abs(dn3(p*26.+3.)-.5),abs(dn3(p*55.)-.5)*1.3);diffuseColor.rgb*=.88+.12*smoothstep(.0,.07,rc);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.98,.86),smoothstep(.45,.7,dn3(p*1.7))*.5);}`,
5:`{vec3 p=vRP;float f=dn3(vec3(p.x*30.,p.y*30.,p.z*9.));diffuseColor.rgb*=.86+.24*f;}`,
};
/* relief drawn per pixel on top of the meshed body, in rest-pose metres: the elephant's creased, cracked hide, the lie of
   short fur, the mane's hanging locks. Each term fades out once its wavelength is under a few pixels, so far bodies stay clean. */
const BUMP_GLSL={
0:`float h=0.;if(vTG>4.5&&vTG<5.5){h=(dn3(p*vec3(26.,5.,26.))-.5)*.016*fd(px,.05)+(dn3(p*vec3(70.,12.,70.))-.5)*.006*fd(px,.016);}
  else h=(dn3(p*vec3(120.,120.,22.))-.5)*.0011*fd(px,.01)+(dn3(p*9.)-.5)*.0012*fd(px,.1);`,
1:`float h=(dn3(p*vec3(110.,110.,20.))-.5)*.0012*fd(px,.01);`,
2:`float h=(dn3(p*vec3(100.,100.,20.))-.5)*.0012*fd(px,.01);`,
4:`float fq=vRG>.5&&vRG<1.5?24.:vRG>5.5?34.:11.,ph=p.y*fq+dn3(p*4.)*3.;
  float cr=-exp(-pow(sin(ph)*2.,2.))*(vRG>.5&&vRG<1.5||vRG>5.5?.0022:.0006)*fd(px,6.2832/fq);
  float ck=-smoothstep(.06,0.,abs(dn3(p*26.+3.)-.5))*.0016*fd(px,.035)-smoothstep(.06,0.,abs(dn3(p*55.)-.5))*.0007*fd(px,.016);
  float h=cr*(vTG>6.5&&vTG<7.5?.4:1.)+ck;`,
5:`float h=(dn3(vec3(p.x*30.,p.y*30.,p.z*9.))-.5)*.0025*fd(px,.03);`};
function skinMat(pat,U,zP){
  const m=MOB?new T.LAM({vertexColors:true}):new T.MSM({vertexColors:true,roughness:.88,metalness:0});
  /* fur takes a soft sheen at the silhouette; eyes, noses, horns and hooves are glossier than the coat */
  const RIM=pat===4?.05:pat===5?.1:.16;
  m.onBeforeCompile=sh=>{sh.uniforms.uB=U.uB;sh.uniforms.uZ={value:zP||new V3()};sh.uniforms.uWl=U.uWl;sh.uniforms.uWm=U.uWm;
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform mat4 uB["+NB+"];attribute vec4 aSI,aSW;attribute vec3 aRP;attribute float aRG,aTG;varying vec3 vRP,vWw;varying float vRG;flat varying float vTG;")
      .replace("#include <beginnormal_vertex>","mat4 SK=uB[int(aSI.x)]*aSW.x+uB[int(aSI.y)]*aSW.y+uB[int(aSI.z)]*aSW.z+uB[int(aSI.w)]*aSW.w;\n#include <beginnormal_vertex>\nobjectNormal=normalize(mat3(SK)*objectNormal);")
      .replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed=(SK*vec4(transformed,1.)).xyz;vRP=aRP;vRG=aRG;vTG=aTG;vWw=(modelMatrix*vec4(transformed,1.)).xyz;");
    sh.fragmentShader=softShadow(sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vRP,vWw;varying float vRG;flat varying float vTG;uniform vec3 uZ;uniform vec4 uWl,uWm;float wWet=0.;"+GLSL_NOISE+
        "\nfloat fd(float px,float wl){return 1.-smoothstep(wl*.12,wl*.3,px);}")
      .replace("#include <color_fragment>","#include <color_fragment>\n"+PAT_GLSL[pat]+"\ndiffuseColor.rgb*=.94+.12*dn3(vRP*vec3(55.,38.,55.));"+
        "\n{float wL=uWl.x*smoothstep(-uWl.w,uWl.w,uWl.y-vWw.y),wM=uWl.z*(1.-smoothstep(uWm.w*.45,uWm.w,distance(vWw,uWm.xyz)));wWet=clamp(max(wL,wM),0.,1.);"+
        "diffuseColor.rgb*=mix(vec3(1.),wL>wM?vec3(.4,.36,.31):vec3(.58,.56,.56),wWet);}"+
        (pat===0?"\nif(vTG>4.5&&vTG<5.5){float lk=dn3(vRP*vec3(26.,5.,26.));diffuseColor.rgb*=.62+.7*lk;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.25,1.08,.85),smoothstep(.6,.85,lk)*.5);}":""))
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n{vec3 p=vRP;float px=length(fwidth(vRP));"+BUMP_GLSL[pat]+
        "\nif(vTG>1.5&&vTG<2.5)h+=(dn3(p*vec3(300.,12.,300.))-.5)*.0012*fd(px,.006);"+
        (pat===0?"\nif(vTG>2.5&&vTG<3.5){float rp=(abs(p.x)*.25+p.y)*120.;h+=-pow(abs(sin(rp)),3.)*.0016*fd(px,6.2832/120.);}":"")+
        "\nh*="+S.toFixed(4)+";vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1)*faceDirection;"+
        "vec3 gB=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);if(abs(det)>1e-12)normal=normalize(abs(det)*normal-gB);}")
      .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n"+
        "roughnessFactor=vTG>.5&&vTG<1.5?.12:vTG>3.5&&vTG<4.5?.58:(vTG>1.5&&vTG<3.5)||(vTG>10.5&&vTG<11.5)?.5:vTG>11.5?.7:roughnessFactor;"+"roughnessFactor=mix(roughnessFactor,.16,wWet);")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\n"+
        "{float nv=abs(dot(normal,normalize(vViewPosition)));float fur=vTG<.5||(vTG>4.5&&vTG<7.5)||(vTG>7.5&&vTG<9.5)?1.:.3;"+
        "totalEmissiveRadiance+=diffuseColor.rgb*(pow(1.-nv,3.)*"+RIM.toFixed(3)+"*fur+"+(MOB?".07":"0.")+");"+
        /* skin is not a hard surface: a warm band where the light turns away, and thin ears glow red with the sun behind them */
        "\n#if NUM_DIR_LIGHTS>0\n{vec3 Ld=directionalLights[0].direction,Lc=directionalLights[0].color;float nl=dot(normal,Ld);"+
        "totalEmissiveRadiance+=diffuseColor.rgb*Lc*vec3(.9,.42,.28)*.07*smoothstep(-.35,0.,nl)*smoothstep(.3,0.,nl)*fur;"+
        "if(vTG>6.5&&vTG<7.5)totalEmissiveRadiance+=diffuseColor.rgb*Lc*vec3(1.,.55,.4)*pow(max(dot(-normalize(vViewPosition),Ld),0.),3.)*.2;}\n#endif\n"+
        "if(vTG>.5&&vTG<1.5){float li=.3;\n#if NUM_DIR_LIGHTS>0\nli=min(dot(directionalLights[0].color,vec3(.3,.59,.11)),2.)*.3+.04;\n#endif\n"+
        "totalEmissiveRadiance+=vec3(.92,.95,1.)*li*(pow(max(dot(normal,normalize(vec3(.35,.55,.76))),0.),60.)*1.6+pow(max(dot(normal,normalize(vec3(-.4,.3,.86))),0.),90.)*.5);}}"))};
  m.customProgramCacheKey=()=>"serAn"+pat+(MOB?"m":"");return m}
function skinDepth(U){return new T.SM({uniforms:{uB:U.uB},
  vertexShader:`uniform mat4 uB[${NB}];attribute vec4 aSI,aSW;void main(){mat4 SK=uB[int(aSI.x)]*aSW.x+uB[int(aSI.y)]*aSW.y+uB[int(aSI.z)]*aSW.z+uB[int(aSI.w)]*aSW.w;
    gl_Position=projectionMatrix*modelViewMatrix*(SK*vec4(position,1.));}`,
  fragmentShader:`#include <packing>
    void main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`})}

/* ---------------- pose: forward kinematics with rest-relative rotations, two-bone legs, FABRIK chains ---------------- */
const _a1=new V3(),_a2=new V3(),_a3=new V3(),_a4=new V3(),_qa=new Q4(),_qb=new Q4(),_m4=new T.M4(),_sV=new V3();
function Pose(R,s){this.R=R;this.s=s;const n=R.B.length;this.H=[];this.Q=[];for(let i=0;i<n;i++){this.H.push(new V3());this.Q.push(new Q4())}
  this.U={uB:{value:Array.from({length:NB},()=>new T.M4())},uWl:{value:new T.V4(0,-1e4,0,1)},uWm:{value:new T.V4(0,-1e4,0,.01)}}}
/* where bone i's head sits given its parent's pose */
Pose.prototype.fp=function(i){const b=this.R.B[i],p=b.p;if(p<0)return this.H[i];
  return this.H[i].copy(b.h).sub(this.R.B[p].h).multiplyScalar(this.s).applyQuaternion(this.Q[p]).add(this.H[p])};
Pose.prototype.root=function(i,pos,q){this.H[i].copy(pos);this.Q[i].copy(q)};
Pose.prototype.loc=function(i,lq){this.fp(i);const p=this.R.B[i].p;this.Q[i].copy(this.Q[p]);if(lq)this.Q[i].multiply(lq);return this};
/* point bone i along a world direction with the least twist from its parent */
Pose.prototype.aim=function(i,dir){this.fp(i);const p=this.R.B[i].p,pq=p<0?_qb.identity():this.Q[p];
  _a1.copy(this.R.B[i].dir).applyQuaternion(pq);_a2.copy(dir).normalize();_qa.setFromUnitVectors(_a1,_a2);this.Q[i].copy(_qa).multiply(pq);return this};
Pose.prototype.tip=function(i,o){const b=this.R.B[i];return(o||new V3()).copy(b.t).sub(b.h).multiplyScalar(this.s).applyQuaternion(this.Q[i]).add(this.H[i])};
/* a rest-pose point carried by bone i */
Pose.prototype.pt=function(i,rp,o){const b=this.R.B[i];return(o||new V3()).copy(rp).sub(b.h).multiplyScalar(this.s).applyQuaternion(this.Q[i]).add(this.H[i])};
Pose.prototype.upload=function(){const B=this.R.B,M=this.U.uB.value,s=this.s;_sV.set(s,s,s);
  for(let i=0;i<B.length;i++){const m=M[i];m.compose(this.H[i],this.Q[i],_sV);_a1.copy(B[i].h).multiplyScalar(s).applyQuaternion(this.Q[i]);
    m.elements[12]=this.H[i].x-_a1.x;m.elements[13]=this.H[i].y-_a1.y;m.elements[14]=this.H[i].z-_a1.z}};
/* two-bone leg: u (hip→knee), l (knee→ankle), c (ankle→foot). F = foot on the ground, cd = direction ankle→foot,
   pole = which way the middle joint points */
Pose.prototype.leg=function(u,l,c,F,cd,pole){const s=this.s,B=this.R.B,Lu=B[u].len*s,Ll=B[l].len*s,Lc=B[c].len*s;
  const A=this.fp(u),K=_a3.copy(F).addScaledVector(cd,-Lc),d=_a1.subVectors(K,A);let dist=d.length();
  const dc=cl(dist,Math.abs(Lu-Ll)+1e-3,(Lu+Ll)*.999);d.multiplyScalar(1/Math.max(dist,1e-6));K.copy(A).addScaledVector(d,dc);dist=dc;
  const a=(Lu*Lu-Ll*Ll+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,Lu*Lu-a*a));
  const pv=_a2.copy(pole).addScaledVector(d,-pole.dot(d));if(pv.lengthSq()<1e-8)pv.set(0,0,1);pv.normalize();
  const J=_a4.copy(A).addScaledVector(d,a).addScaledVector(pv,h);
  this.aim(u,_v.subVectors(J,A));this.aim(l,_v.subVectors(K,this.fp(l)));this.aim(c,_v.copy(cd));return this};
/* FABRIK through a chain of bones ids[] from its fixed base to target T; P keeps the joints between frames */
Pose.prototype.chain=function(ids,T0,P,prior,it){const s=this.s,B=this.R.B,n=ids.length;
  const base=this.fp(ids[0]).clone();
  if(!P.length){for(let k=0;k<=n;k++)P.push(new V3());let acc=base.clone();P[0].copy(base);
    for(let k=0;k<n;k++){const dv=_v.copy(B[ids[k]].dir).applyQuaternion(this.Q[B[ids[0]].p]);acc.addScaledVector(dv,B[ids[k]].len*s);P[k+1].copy(acc)}}
  if(prior)for(let k=1;k<n;k++)P[k].lerp(prior[k],prior.w||.2);
  for(let r=0;r<(it||5);r++){P[n].copy(T0);for(let k=n-1;k>=0;k--){const L=B[ids[k]].len*s;_v.subVectors(P[k],P[k+1]);const l=_v.length()||1;P[k].copy(P[k+1]).addScaledVector(_v,L/l)}
    P[0].copy(base);for(let k=0;k<n;k++){const L=B[ids[k]].len*s;_v.subVectors(P[k+1],P[k]);const l=_v.length()||1;P[k+1].copy(P[k]).addScaledVector(_v,L/l)}}
  for(let k=0;k<n;k++)this.aim(ids[k],_v2.subVectors(P[k+1],P[k]));return this};
/* a rotation whose forward is f and up is near u, relative to the rest forward f0 / up (0,1,0) */
const _mb=new T.M4(),_mc=new T.M4();
function qLook(f,u,f0,o){const z=_a1.copy(f).normalize(),x=_a2.crossVectors(u,z);if(x.lengthSq()<1e-8)x.set(1,0,0);x.normalize();const y=_a3.crossVectors(z,x);
  _mb.makeBasis(x,y,z);const z0=_a4.copy(f0).normalize(),x0=_v.crossVectors(_yAx,z0).normalize(),y0=_v2.crossVectors(z0,x0);_mc.makeBasis(x0,y0,z0).transpose();
  return(o||new Q4()).setFromRotationMatrix(_mb.multiply(_mc))}

/* ---------------- animals II: the species — skeletons, soft bodies and coats (metres, rest pose, +z forward, +x the left side) ----------------
   Proportions are taken from field measurements of the East-African forms: Loxodonta africana (female ~2.6 m at the shoulder),
   Masai giraffe (~5 m to the horns), plains zebra, African (Cape) buffalo and lion. */
const TG={fur:0,eye:1,hoof:2,horn:3,nose:4,mane:5,tuft:6,ear:7,plume:8,crown:9,red:10,beak:11,skin:12};
const SIDES=[1,-1];
/* a quadruped skeleton from joint lists: legs f/h are [top, middle, ankle, toe] as [y,z]; neck and tail are point lists */
function quadRig(o){const R=new Rig(),m=o;
  const mid=[0,(m.hip[0]+m.sh[0])/2+.05,(m.hip[1]+m.sh[1])/2];
  R.bone("pel",null,[0,m.hip[0],m.hip[1]],mid);R.bone("sp","pel",mid,[0,m.sh[0],m.sh[1]]);
  const legs=[];
  for(const[side,nm]of[[1,"L"],[-1,"R"]]){
    for(const[k,J,w,par,pole]of[["F",m.fl,m.fw,"sp",-1],["H",m.hl,m.hw,"pel",1]]){const x=w*side,b=k+nm;
      R.bone(b+"u",par,[x,...J[0]],[x,...J[1]]);R.bone(b+"l",b+"u",[x,...J[1]],[x,...J[2]]);R.bone(b+"c",b+"l",[x,...J[2]],[x,...J[3]]);
      legs.push({u:R.by[b+"u"],l:R.by[b+"l"],c:R.by[b+"c"],side,front:k==="F",pole,toe:new V3(x,J[3][0],J[3][1]),top:new V3(x,...J[0])})}}
  const nk=[];for(let i=0;i<m.neck.length-1;i++){R.bone("nk"+i,i?"nk"+(i-1):"sp",[0,...m.neck[i]],[0,...m.neck[i+1]]);nk.push(R.by["nk"+i])}
  R.bone("head","nk"+(nk.length-1),[0,...m.neck[m.neck.length-1]],[0,...m.snout]);
  const tl=[];for(let i=0;i<m.tail.length-1;i++){R.bone("tl"+i,i?"tl"+(i-1):"pel",[0,...m.tail[i]],[0,...m.tail[i+1]]);tl.push(R.by["tl"+i])}
  const ears=[];if(m.ear)for(const s of SIDES){const n="e"+(s>0?"L":"R");R.bone(n,"head",[m.ear[0][0]*s,m.ear[0][1],m.ear[0][2]],[m.ear[1][0]*s,m.ear[1][1],m.ear[1][2]]);ears.push(R.by[n])}
  let jaw=-1;if(m.jaw){R.bone("jaw","head",[0,...m.jaw[0]],[0,...m.jaw[1]]);jaw=R.by.jaw}
  const meta={legs,nk,head:R.by.head,tl,ears,jaw,mouth:new V3(0,...m.mouth),f0:new V3().subVectors(new V3(0,...m.snout),new V3(0,...m.neck[m.neck.length-1])).normalize(),
    hipP:new V3(0,...m.hip),shP:new V3(0,...m.sh),L:m.sh[1]-m.hip[1]};
  return{R,meta}}
/* limb prims for a quadruped: soft cones over the upper bones, then either soft or tube lower legs */
function legPrims(R,meta,o){for(const g of meta.legs){const B=R.B,u=B[g.u],l=B[g.l],c=B[g.c],r=g.front?o.fr:o.hr,ar=a=>a.toArray();
  R.c(u.n,ar(u.h),ar(u.t),r[0],r[1],{k:r[4]==null?.05:r[4],rg:1});
  if(o.tube&&o.tube[1]){R.c(l.n,ar(l.h),ar(l.t),r[1]*.92,r[2],{k:.025,rg:1});R.tube(c.n,ar(c.h),ar(c.t),r[2]*.9,r[3],{m:10,n:4,rg:1})}
  else{R.c(l.n,ar(l.h),ar(l.t),r[1]*.92,r[2],{k:.04,rg:1});R.c(c.n,ar(c.h),ar(c.t),r[2],r[3],{k:.03,rg:1})}
  if(o.hoof)o.hoof(R,c,g)}}
const lum=c=>c.r*.2126+c.g*.7152+c.b*.0722;
const cA=c=>[c.r,c.g,c.b];
/* muscle masses that the skin shows: [bone or "u"/"l" for each leg's upper/lower bone, front?, centre (x for the left
   side), radii]. They stand a couple of centimetres proud of the trunk and blend in softly, so they read in the light. */
function bulk(R,meta,L,k){for(const g of meta.legs)for(const[bn,fr,c,r]of L){if(fr!==g.front)continue;
  const b=bn==="u"?R.B[g.u].n:bn==="l"?R.B[g.l].n:bn;R.e(b,[c[0]*g.side,c[1],c[2]],r,{k:k||.06,rg:bn==="u"||bn==="l"?1:0})}}

/* hair roots: a point along a polyline (rest metres) with jitter, or on an ellipsoid shell, skipping where keep() says no */
const polyAt=(L,r,j)=>{const t=r()*(L.length-1),i=Math.min(L.length-2,t|0),u=t-i,a=L[i],b=L[i+1];return[mix(a[0],b[0],u)+(r()-.5)*2*j[0],mix(a[1],b[1],u)+(r()-.5)*2*j[1],mix(a[2],b[2],u)+(r()-.5)*2*j[2]]};
const ellAt=(c,R,r,keep)=>{let p=c;for(let i=0;i<24;i++){let x=r()*2-1,y=r()*2-1,z=r()*2-1;const l=Math.hypot(x,y,z);if(l>1||l<.05)continue;x/=l;y/=l;z/=l;
  p=[c[0]+x*R[0],c[1]+y*R[1],c[2]+z*R[2]];if(!keep||keep(p,[x,y,z]))return p}return p};
const SPECIES={};
/* ----- African bush elephant ----- */
SPECIES.elephant=()=>{const{R,meta}=quadRig({hip:[1.9,-1.05],sh:[2.02,1.1],fw:.47,hw:.44,
  fl:[[1.95,1.12],[1.22,1.02],[.55,1.1],[0,1.14]],hl:[[1.88,-1.05],[1.08,-.86],[.5,-1.06],[0,-1.0]],
  neck:[[2.08,1.32],[2.18,1.66]],snout:[1.92,2.32],mouth:[1.55,2.12],ear:[[.36,2.28,1.72],[.78,1.85,1.5]],
  tail:[[1.98,-1.62],[1.62,-1.72],[1.22,-1.74],[.92,-1.72]]});
  const tr=[];const TP=[[1.78,2.3],[1.45,2.43],[1.12,2.5],[.82,2.53],[.55,2.53],[.32,2.5],[.12,2.47]];
  for(let i=0;i<TP.length-1;i++){R.bone("tr"+i,i?"tr"+(i-1):"head",[0,...TP[i]],[0,...TP[i+1]]);tr.push(R.by["tr"+i])}
  meta.tr=tr;meta.trTip=new V3(0,...TP[TP.length-1]);
  R.e("pel",[0,1.98,-.86],[.84,.88,.8],{k:.2}).e("pel",[0,1.86,-.15],[.9,.9,.85],{k:.25}).e("sp",[0,1.9,.55],[.9,.92,.8],{k:.25})
   .e("sp",[0,2.0,1.0],[.8,.85,.62],{k:.2}).e("sp",[0,2.42,.85],[.42,.32,.55],{k:.2}).e("pel",[0,2.35,-.7],[.5,.3,.6],{k:.2})
   .e("nk0",[0,2.08,1.48],[.62,.66,.42],{k:.18})
   .e("head",[0,2.26,1.9],[.5,.56,.48],{k:.14,rg:2}).e("head",[0,2.52,1.92],[.4,.26,.36],{k:.12,rg:2})
   .e("head",[0,1.92,2.1],[.36,.32,.32],{k:.12,rg:2}).e("head",[0,1.62,2.06],[.24,.16,.22],{k:.06,rg:2,tag:TG.nose});
  for(const s of SIDES){R.e("head",[.33*s,2.12,2.08],[.035,.035,.035],{k:.006,tag:TG.eye,rg:5});
    /* the ear on a short root: a shell that flares outward toward its back edge, the top edge rolled over, and the
       African ear's pointed lower lobe */
    R.e("e"+(s>0?"L":"R"),[.52*s,2.06,1.74],[.17,.28,.2],{k:.08,rg:2,tag:TG.ear})
     .e("e"+(s>0?"L":"R"),[.66*s,1.96,1.6],[.05,.66,.32],{k:.04,rg:2,f:[-.3*s,0,1],tag:TG.ear,n:.006,nf:3})
     .e("e"+(s>0?"L":"R"),[.86*s,1.9,1.3],[.045,.62,.3],{k:.05,rg:2,f:[-.75*s,0,1],tag:TG.ear,n:.006,nf:3})
     .e("e"+(s>0?"L":"R"),[.82*s,1.28,1.5],[.045,.34,.22],{k:.06,rg:2,f:[-.4*s,-.25,1],tag:TG.ear,n:.006,nf:3})
     .c("e"+(s>0?"L":"R"),[.56*s,2.5,1.66],[.95*s,2.42,1.12],.06,.045,{k:.05,rg:2,tag:TG.ear});
    R.tube("head",[.2*s,1.66,2.24],[.24*s,1.32,2.55],.07,.06,{tag:TG.horn,rg:5,m:8,n:3});R.tube("head",[.24*s,1.32,2.55],[.26*s,1.12,2.86],.06,.03,{tag:TG.horn,rg:5,m:8,n:3})}
  for(let i=0;i<tr.length;i++){const b=R.B[tr[i]];R.c(b.n,b.h.toArray(),b.t.toArray(),mix(.27,.085,i/tr.length),mix(.27,.085,(i+1)/tr.length),{k:.05,rg:6})}
  R.e("tr5",[0,.11,2.47],[.095,.05,.095],{k:.03,rg:6,tag:TG.nose});
  for(let i=0;i<meta.tl.length;i++){const b=R.B[meta.tl[i]];R.c(b.n,b.h.toArray(),b.t.toArray(),mix(.1,.035,i/3),mix(.1,.035,(i+1)/3),{k:.04})}
  R.e("tl2",[0,.9,-1.72],[.05,.12,.05],{k:.02,tag:TG.tuft,n:.02,nf:9});
  R.hair("tl2",{n:60,at:r=>polyAt([[0,1.0,-1.72],[0,.86,-1.72]],r,[.03,.01,.03]),dir:()=>[0,-1,-.1],len:[.1,.2],w:.009,droop:.2,lift:.1,tag:TG.tuft,root:.9,tip:1,cv:.15});
  bulk(R,meta,[["pel",false,[.72,1.62,-.98],[.2,.44,.36]]],.2);
  for(const s of SIDES)R.e("head",[.3*s,2.2,2.02],[.08,.06,.1],{k:.06,rg:2});
  legPrims(R,meta,{fr:[.4,.32,.27,.3,.2],hr:[.46,.31,.25,.28,.2],hoof:(R,c,g)=>{for(let k=-1;k<=1;k++)R.e(c.n,[c.t.x+k*.12,.06,c.t.z+(g.front?.24:.2)],[.06,.05,.04],{k:.01,tag:TG.hoof,rg:5})}});
  const col=(p,n,tag)=>{let c;
    if(tag===TG.eye)c=sC(.04,.03,.03);else if(tag===TG.horn)c=sC(.82,.76,.62).lerp(sC(.55,.45,.32),ss(2.4,2.9,p.z));
    else if(tag===TG.hoof)c=sC(.6,.56,.5);else if(tag===TG.tuft)c=sC(.08,.07,.06);
    else{c=sC(.33,.31,.3);c.lerp(sC(.38,.31,.25),ss(.9,.3,p.y)*.8);c.multiplyScalar(.8+.2*ss(.6,2.6,p.y));
      if(tag===TG.ear)c.lerp(sC(.44,.37,.35),.4*ss(.1,.6,-n.x*Math.sign(p.x)));
      if(tag===TG.nose)c.multiplyScalar(.85)}
    return cA(c)};
  return{R,meta,col,pat:4,cell:MOB?.075:.05,zP:new V3()}};
/* ----- Masai giraffe ----- */
SPECIES.giraffe=()=>{const NK=[[2.72,.82],[3.13,.98],[3.54,1.13],[3.95,1.26],[4.35,1.39],[4.72,1.5]];
  const{R,meta}=quadRig({hip:[2.22,-.76],sh:[2.62,.72],fw:.21,hw:.19,
  fl:[[2.5,.76],[1.86,.6],[.96,.7],[0,.74]],hl:[[2.22,-.76],[1.56,-.52],[.86,-.86],[0,-.76]],
  neck:NK,snout:[4.55,2.08],mouth:[4.5,2.06],ear:[[.12,4.84,1.48],[.3,4.82,1.38]],
  tail:[[2.36,-1.02],[1.86,-1.12],[1.36,-1.16],[1.08,-1.16]]});
  R.e("pel",[0,2.4,-.62],[.36,.42,.42],{k:.12}).e("pel",[0,2.42,-.08],[.4,.47,.62],{k:.14,f:[0,.18,1]}).e("sp",[0,2.56,.45],[.4,.56,.48],{k:.14})
   .e("sp",[0,2.88,.6],[.18,.24,.38],{k:.12});
  for(let i=0;i<meta.nk.length;i++){const b=R.B[meta.nk[i]],u0=i/meta.nk.length,u1=(i+1)/meta.nk.length;
    R.c(b.n,b.h.toArray(),b.t.toArray(),mix(.27,.115,u0),mix(.27,.115,u1),{k:.08,rg:3});
    R.c(b.n,[0,b.h.y+.02,b.h.z-mix(.2,.09,u0)],[0,b.t.y+.02,b.t.z-mix(.2,.09,u1)],.035,.03,{k:.04,rg:4,tag:TG.mane})}
  R.e("head",[0,4.69,1.68],[.12,.15,.24],{k:.08,rg:2,f:[0,-.3,1]}).e("head",[0,4.56,1.96],[.085,.09,.14],{k:.06,rg:2,f:[0,-.3,1],tag:TG.nose})
   .e("head",[0,4.8,1.6],[.1,.08,.12],{k:.06,rg:2});
  for(const s of SIDES){R.e("head",[.105*s,4.74,1.72],[.025,.028,.03],{k:.005,tag:TG.eye,rg:5});
    R.c("head",[.06*s,4.86,1.54],[.075*s,5.0,1.52],.03,.026,{k:.02,rg:5,tag:TG.horn});R.e("head",[.077*s,5.02,1.52],[.035,.03,.035],{k:.01,rg:5,tag:TG.tuft});
    R.e("e"+(s>0?"L":"R"),[.22*s,4.83,1.43],[.09,.03,.045],{k:.02,rg:5,f:[s,0,-.4],tag:TG.ear})}
  for(let i=0;i<meta.tl.length;i++){const b=R.B[meta.tl[i]];R.c(b.n,b.h.toArray(),b.t.toArray(),mix(.06,.025,i/3),mix(.06,.025,(i+1)/3),{k:.03})}
  R.e("tl2",[0,1.08,-1.16],[.06,.18,.06],{k:.02,tag:TG.tuft,n:.025,nf:10});
  const GM=NK.map(([yy,zz],i)=>[0,yy+.05,zz-mix(.2,.09,i/(NK.length-1))]);
  R.hair("nk2",{n:520,at:r=>polyAt(GM,r,[.012,.01,.01]),dir:(p,n)=>[n.x,n.y,n.z],len:[.035,.065],w:.01,droop:.08,lift:.6,tag:TG.mane,rg:4,root:.75,tip:1.1,cv:.12})
   .hair("tl2",{n:160,at:r=>polyAt([[0,1.26,-1.16],[0,1.04,-1.16]],r,[.02,.01,.02]),dir:()=>[0,-1,-.1],len:[.18,.34],w:.008,droop:.3,lift:.1,tag:TG.tuft,root:.9,tip:1.05,cv:.15});
  bulk(R,meta,[["sp",true,[.33,2.5,.62],[.08,.3,.16]],["pel",false,[.3,2.3,-.62],[.08,.28,.2]]],.08);
  legPrims(R,meta,{fr:[.17,.11,.07,.06,.06],hr:[.2,.11,.07,.06,.07],tube:[0,1],hoof:(R,c,g)=>R.e(c.n,[c.t.x,.06,c.t.z+.03],[.07,.07,.09],{k:.01,tag:TG.hoof,rg:5})});
  const col=(p,n,tag,rg)=>{let c;
    if(tag===TG.eye)c=sC(.03,.02,.02);else if(tag===TG.hoof)c=sC(.12,.1,.08);else if(tag===TG.tuft)c=sC(.08,.06,.05);
    else if(tag===TG.horn)c=sC(.5,.38,.25);else if(tag===TG.mane)c=sC(.35,.22,.1);
    else{c=sC(.86,.76,.56);if(tag===TG.nose)c=sC(.62,.52,.4);if(rg===1&&p.y<1.)c.multiplyScalar(1.02)}
    return cA(c)};
  return{R,meta,col,pat:2,cell:MOB?.05:.034,zP:new V3(0,1.0,0)}};
/* ----- plains zebra ----- */
SPECIES.zebra=()=>{const{R,meta}=quadRig({hip:[1.06,-.56],sh:[1.12,.5],fw:.16,hw:.14,
  fl:[[1.06,.52],[.72,.42],[.38,.5],[0,.53]],hl:[[1.06,-.56],[.75,-.38],[.44,-.66],[0,-.58]],
  neck:[[1.2,.6],[1.44,.8],[1.62,.95]],snout:[1.26,1.36],mouth:[1.24,1.33],ear:[[.065,1.73,.96],[.08,1.9,.92]],
  tail:[[1.12,-.86],[.88,-.93],[.64,-.95],[.5,-.95]]});
  R.e("pel",[0,1.1,-.48],[.25,.28,.3],{k:.08}).e("pel",[0,1.04,-.03],[.27,.31,.55],{k:.1}).e("sp",[0,1.08,.36],[.25,.33,.3],{k:.1})
   .e("sp",[0,1.28,.42],[.12,.12,.25],{k:.08});
  for(let i=0;i<meta.nk.length;i++){const b=R.B[meta.nk[i]],u0=i/2,u1=(i+1)/2;R.c(b.n,b.h.toArray(),b.t.toArray(),mix(.21,.12,u0),mix(.21,.12,u1),{k:.07,rg:3});
    R.c(b.n,[0,b.h.y+mix(.18,.1,u0),b.h.z-mix(.08,.05,u0)],[0,b.t.y+mix(.18,.1,u1),b.t.z-mix(.08,.05,u1)],.03,.025,{k:.03,rg:4,tag:TG.mane,n:.008,nf:30})}
  R.c("head",[0,1.6,.99],[0,1.33,1.28],.115,.075,{k:.05,rg:2}).e("head",[0,1.52,1.04],[.1,.1,.12],{k:.05,rg:2}).e("head",[0,1.265,1.31],[.068,.056,.07],{k:.05,rg:5,tag:TG.nose});
  for(const s of SIDES){R.e("head",[.085*s,1.58,1.06],[.02,.02,.022],{k:.004,tag:TG.eye,rg:5});
    R.e("e"+(s>0?"L":"R"),[.075*s,1.81,.95],[.035,.09,.03],{k:.015,rg:2,f:[0,0,1],u:[.2*s,1,0],tag:TG.ear})}
  for(let i=0;i<meta.tl.length;i++){const b=R.B[meta.tl[i]];R.c(b.n,b.h.toArray(),b.t.toArray(),mix(.045,.02,i/3),mix(.045,.02,(i+1)/3),{k:.02,rg:5})}
  R.e("tl2",[0,.52,-.95],[.035,.12,.035],{k:.015,tag:TG.tuft,rg:5,n:.01,nf:20});
  /* the upright brush mane, banded like the neck under it, with a forelock between the ears; the tail ends in a black switch */
  R.hair("nk1",{n:1150,at:r=>polyAt([[0,1.37,.5],[0,1.58,.735],[0,1.72,.9],[0,1.79,.98]],r,[.016,.008,.01]),dir:()=>[0,1,.3],len:[.05,.095],w:.008,droop:.05,lift:.35,tag:TG.mane,rg:4,root:.8,tip:1.05,cv:.12})
   .hair("tl2",{n:170,at:r=>polyAt([[0,.78,-.94],[0,.5,-.95]],r,[.02,.01,.02]),dir:()=>[0,-1,-.12],len:[.14,.27],w:.007,droop:.3,lift:.1,tag:TG.tuft,rg:5,root:.9,tip:1,cv:.15});
  legPrims(R,meta,{fr:[.1,.07,.042,.035,.05],hr:[.14,.075,.042,.035,.06],tube:[0,1],hoof:(R,c)=>R.e(c.n,[c.t.x,.035,c.t.z+.015],[.04,.04,.05],{k:.008,tag:TG.hoof,rg:5})});
  bulk(R,meta,[["sp",true,[.2,1.02,.4],[.07,.2,.12]],["u",true,[.17,.86,.4],[.055,.1,.08]],["pel",false,[.19,1.0,-.5],[.075,.2,.18]],["l",false,[.14,.66,-.46],[.045,.08,.06]]]);
  for(const s of SIDES){R.e("head",[.07*s,1.625,1.04],[.032,.018,.04],{k:.02,rg:2});R.e("head",[.075*s,1.48,1.06],[.035,.07,.075],{k:.03,rg:2})}
  const col=(p,n,tag)=>{let c;if(tag===TG.eye||tag===TG.hoof||tag===TG.tuft)c=sC(.03,.028,.026);else if(tag===TG.nose){c=sC(.08,.07,.065);if(p.z>1.34&&Math.abs(Math.abs(p.x)-.03)<.014)c=sC(.02,.018,.016)}else c=sC(.9,.88,.82);return cA(c)};
  return{R,meta,col,pat:1,cell:MOB?.04:.026,zP:new V3(-.32,1.12,.84)}};
/* ----- African (Cape) buffalo: drawn from its rigged model (56-models.js, docs/buffalo/). The skeleton here carries what
   the behaviour reads off a body: where the hips, shoulders, feet and mouth are, for the paths, the herd's spacing and the
   drinking spots; no body is meshed from it. ----- */
SPECIES.buffalo=()=>{const{R,meta}=quadRig({hip:[1.06,-.74],sh:[1.12,.66],fw:.21,hw:.19,
  fl:[[1.08,.66],[.7,.58],[.36,.66],[0,.69]],hl:[[1.06,-.74],[.72,-.54],[.4,-.9],[0,-.8]],
  neck:[[1.0,.7],[1.1,.9],[1.15,1.05],[1.15,1.18]],snout:[.8,1.55],mouth:[.78,1.53],ear:[[.13,1.052,1.131],[.32,.967,1.101]],
  tail:[[1.2,-.92],[.95,-.98],[.7,-1.0],[.5,-1.0]]});
  return{R,meta,rig:1}};
/* ----- lion ----- */
SPECIES.lion=(male)=>{const sY=male?1.06:1;const{R,meta}=quadRig({hip:[.84*sY,-.56],sh:[.88*sY,.44],fw:.15,hw:.13,
  fl:[[.86*sY,.46],[.55*sY,.34],[.17,.45],[0,.56]],hl:[[.84*sY,-.56],[.56*sY,-.36],[.25,-.68],[0,-.6]],
  neck:[[.96*sY,.55],[1.02*sY,.72],[1.04*sY,.86]],snout:[.92*sY,1.2],mouth:[.86*sY,1.15],ear:[[.1,1.16*sY,.86],[.13,1.24*sY,.84]],
  jaw:[[.88*sY,.94],[.82*sY,1.12]],tail:[[.86*sY,-.82],[.62,-1.02],[.38,-1.16],[.22,-1.34],[.24,-1.55]]});
  const y=v=>v*sY;
  R.e("pel",[0,y(.82),-.5],[.2,.24,.24],{k:.08}).e("pel",[0,y(.79),-.1],[.2,.25,.45],{k:.09}).e("sp",[0,y(.83),.3],[.22,.3,.3],{k:.09});
  for(let i=0;i<meta.nk.length;i++){const b=R.B[meta.nk[i]];R.c(b.n,b.h.toArray(),b.t.toArray(),.17,.14,{k:.06,rg:3})}
  R.e("head",[0,y(1.02),.95],[.15,.15,.16],{k:.09,rg:2}).e("head",[0,y(1.09),.99],[.12,.07,.11],{k:.06,rg:2}).e("head",[0,y(1.04),.83],[.13,.12,.1],{k:.08,rg:2}).e("head",[0,y(.93),1.09],[.1,.085,.11],{k:.05,rg:2}).e("head",[0,y(.97),1.17],[.05,.035,.03],{k:.02,rg:5,tag:TG.nose})
   .e("jaw",[0,y(.85),1.04],[.085,.05,.1],{k:.03,rg:2});
  /* the face: a straight bridge to the nose, whisker pads either side of it, cheekbones, and a chin under the jaw */
  R.e("head",[0,y(1.03),1.1],[.05,.045,.09],{k:.04,rg:2,f:[0,-.35,1]}).e("jaw",[0,y(.865),1.09],[.045,.026,.04],{k:.03,rg:2});
  for(const s of SIDES){R.e("head",[.072*s,y(1.045),1.075],[.022,.019,.016],{k:.003,tag:TG.eye,rg:5});
    R.e("head",[.036*s,y(.93),1.15],[.042,.038,.04],{k:.03,rg:2}).e("head",[.1*s,y(1.0),1.0],[.06,.06,.07],{k:.05,rg:2});
    R.e("head",[.064*s,y(1.078),1.055],[.036,.014,.03],{k:.015,rg:2,f:[.3*s,0,1]});
    R.e("e"+(s>0?"L":"R"),[.128*s,y(1.17),.8],[.044,.05,.022],{k:.012,rg:2,f:[.5*s,0,1],tag:TG.ear})}
  if(male){R.e("nk1",[0,y(1.02),.74],[.31,.37,.3],{k:.08,tag:TG.mane,rg:4,n:.065,nf:9}).e("nk0",[0,y(.8),.55],[.23,.32,.23],{k:.08,tag:TG.mane,rg:4,n:.055,nf:9})
    .e("head",[0,y(1.08),.86],[.27,.29,.2],{k:.08,tag:TG.mane,rg:4,n:.06,nf:9}).e("nk0",[0,y(.66),.66],[.13,.17,.14],{k:.06,tag:TG.mane,rg:4,n:.04,nf:11});
    /* the mane itself: locks that frame the face, fall back over the neck and hang down the chest, longest at the throat */
    const fc=[0,y(1.0),1.02],face=p=>Math.hypot(p[0]-fc[0],(p[1]-fc[1])*1.1,p[2]-fc[2])>.165;
    const mdir=c=>p=>[(p.x-c[0])*1.2,(p.y-c[1])*.5-.25,(p.z-c[2])*.35-.55];
    R.hair("head",{n:1500,at:r=>ellAt([0,y(1.06),.84],[.3,.32,.22],r,face),dir:mdir([0,y(1.0),.84]),len:[.09,.17],w:.013,droop:.5,lift:.25,tag:TG.mane,rg:4,root:.55,tip:1.2,cv:.22})
     .hair("nk1",{n:1400,at:r=>ellAt([0,y(.98),.66],[.32,.38,.3],r,(p,d)=>d[2]<.7),dir:mdir([0,y(.95),.7]),len:[.11,.2],w:.014,droop:.6,lift:.2,tag:TG.mane,rg:4,root:.55,tip:1.15,cv:.22})
     .hair("nk0",{n:620,at:r=>ellAt([0,y(.7),.66],[.15,.18,.15],r,(p,d)=>d[1]<.2),dir:()=>[0,-1,-.2],len:[.12,.22],w:.013,droop:.8,lift:.1,tag:TG.mane,rg:4,root:.5,tip:1.1,cv:.2})}
  R.hair("tl3",{n:140,at:r=>ellAt([0,.24,-1.56],[.035,.035,.06],r),dir:(p,n)=>[n.x*.4,-.3,-1],len:[.05,.1],w:.008,droop:.4,lift:.4,tag:TG.tuft,rg:0,root:.8,tip:1,cv:.15});
  for(let i=0;i<meta.tl.length;i++){const b=R.B[meta.tl[i]];R.c(b.n,b.h.toArray(),b.t.toArray(),mix(.05,.025,i/4),mix(.05,.025,(i+1)/4),{k:.02})}
  R.e("tl3",[0,.24,-1.56],[.04,.04,.07],{k:.02,tag:TG.tuft,n:.012,nf:22});
  bulk(R,meta,[["sp",true,[.17,y(.8),.36],[.07,.16,.12]],["u",true,[.15,y(.64),.42],[.06,.1,.08]],["pel",false,[.15,y(.76),-.52],[.07,.15,.15]]]);
  legPrims(R,meta,{fr:[.13,.095,.075,.07,.06],hr:[.15,.085,.06,.06,.07],hoof:(R,c)=>R.e(c.n,[c.t.x,.045,c.t.z],[.065,.045,.08],{k:.03,rg:1})});
  const col=(p,n,tag,rg)=>{let c;if(tag===TG.eye)c=sC(.5,.32,.08);else if(tag===TG.nose){c=sC(.36,.19,.14);if(p.y/sY<.968&&Math.abs(Math.abs(p.x)-.02)<.01)c=sC(.06,.04,.035)}else if(tag===TG.tuft)c=sC(.07,.05,.04);
    else if(tag===TG.mane){c=sC(.42,.27,.13).lerp(sC(.12,.07,.04),ss(.3,-.2,n.y)*.6+ss(.7,.4,p.y)*.4)}
    else{c=sC(.7,.54,.33);c.lerp(sC(.86,.76,.6),ss(.1,-.6,n.y));
      if(rg===2){const yy=p.y/sY,ex=Math.abs(p.x)-.072,ey=yy-1.045,ez=p.z-1.075,de=Math.hypot(ex,ey*1.3,ez);
        if(p.z>1.05)c.lerp(sC(.9,.86,.8),ss(.95,.88,yy)*.75);
        c.lerp(sC(.92,.88,.8),ss(.05,.03,de)*ss(1.04,1.02,yy)*.6);c.lerp(sC(.1,.07,.045),ss(.029,.023,de)*.8);
        if(p.z>1.1&&Math.abs(p.x)<.02&&yy>.95)c.lerp(sC(.55,.4,.25),.5);
        if(Math.abs(yy-.885)<.005&&p.z>1.06)c.lerp(sC(.12,.07,.05),.6)}
      if(tag===TG.ear&&n.z<0)c.lerp(sC(.1,.07,.05),.7)}
    return cA(c)};
  return{R,meta,col,pat:0,cell:MOB?.032:.02,zP:new V3()}};
/* ----- birds that fly: body, head, two-part wings, tail ----- */
function flyRig(o){const R=new Rig();R.bone("bd",null,[0,0,-.1*o.L],[0,0,.25*o.L]);R.bone("head","bd",[0,o.L*.02,o.L*.3],[0,o.L*.01,o.L*.45]);
  for(const s of SIDES){const n=s>0?"L":"R";R.bone("w"+n+"1","bd",[o.L*.08*s,o.L*.04,0],[o.S*.25*s,o.L*.04,-o.L*.02]);R.bone("w"+n+"2","w"+n+"1",[o.S*.25*s,o.L*.04,-o.L*.02],[o.S*.5*s,o.L*.04,-o.L*.1])}
  R.bone("tl0","bd",[0,0,-.18*o.L],[0,0,-.5*o.L]);return R}
SPECIES.vulture=()=>{const L=.95,S=2.2,R=flyRig({L,S});
  R.e("bd",[0,0,0],[.15,.13,.36],{k:.04,n:.015,nf:12}).c("head",[0,.02,.26],[0,.05,.4],.05,.03,{k:.03,tag:TG.skin}).e("head",[0,.05,.43],[.04,.04,.055],{k:.02,tag:TG.skin})
   .c("head",[0,.045,.47],[0,.03,.52],.016,.006,{k:.008,tag:TG.beak}).e("bd",[0,.05,.24],[.09,.06,.07],{k:.04,tag:TG.plume,n:.02,nf:14});
  for(const s of SIDES){const n=s>0?"L":"R";R.e("w"+n+"1",[.33*s,.04,-.07],[.26,.025,.27],{k:.06});R.e("w"+n+"2",[.8*s,.04,-.12],[.28,.02,.21],{k:.05});
    for(let k=0;k<5;k++)R.c("w"+n+"2",[(1.0+.0*k)*s,.04,-.02-k*.07],[(1.1-k*.012)*s,.04,-.05-k*.085],.018,.01,{k:.02})
    R.e("head",[.035*s,.06,.45],[.008,.008,.008],{k:.002,tag:TG.eye})}
  R.e("tl0",[0,0,-.42],[.13,.018,.17],{k:.04});
  const col=(p,n,tag)=>{let c;if(tag===TG.eye)c=sC(.05,.03,.02);else if(tag===TG.skin)c=sC(.3,.3,.32);else if(tag===TG.beak)c=sC(.12,.11,.1);else if(tag===TG.plume)c=sC(.9,.88,.82);
    else{c=sC(.36,.27,.2);if(n.y<-.3&&Math.abs(p.x)<.6)c=sC(.78,.74,.66);if(Math.abs(p.x)>.55)c=sC(.1,.08,.07);if(n.y>.3&&Math.abs(p.x)<.18&&p.z<.1)c=sC(.82,.78,.7)}return cA(c)};
  return{R,col,pat:5,cell:MOB?.03:.02}};
SPECIES.roller=()=>{const L=.3,S=.55,R=flyRig({L,S});
  R.e("bd",[0,0,0],[.035,.038,.085],{k:.012}).e("head",[0,.012,.1],[.028,.028,.03],{k:.012}).c("head",[0,.01,.125],[0,.004,.15],.008,.002,{k:.004,tag:TG.beak});
  for(const s of SIDES){const n=s>0?"L":"R";R.e("w"+n+"1",[.08*s,.012,-.01],[.07,.006,.05],{k:.012});R.e("w"+n+"2",[.2*s,.012,-.03],[.08,.005,.04],{k:.01});
    R.e("head",[.02*s,.018,.11],[.004,.004,.004],{k:.001,tag:TG.eye})}
  R.c("tl0",[0,0,-.08],[0,0,-.22],.022,.006,{k:.01});
  const col=(p,n,tag)=>{let c;if(tag===TG.eye||tag===TG.beak)c=sC(.04,.04,.04);
    else{c=sC(.42,.5,.38);if(n.y<0&&p.z>0&&Math.abs(p.x)<.05)c=sC(.72,.48,.7);if(p.z<-.02&&Math.abs(p.x)<.05&&n.y<0)c=sC(.3,.68,.78);
      if(Math.abs(p.x)>.05)c=sC(.15,.4,.8).lerp(sC(.08,.15,.45),ss(.12,.25,Math.abs(p.x)));if(p.z<-.08)c=sC(.12,.3,.6)}return cA(c)};
  return{R,col,pat:5,cell:MOB?.009:.006}};

/* ---------------- animals III: where they may walk ----------------
   A 0.5 m grid over the island holds, for every cell, the distance to the nearest thing an animal cannot walk through:
   the island's edge, open water (it follows the pond's level through the seasons), tree trunks, shrubs, termite mounds,
   boulders and — for all but the lions — the tops of the kopje's granite. An animal of radius r may stand wherever that
   distance is at least r; paths are A* over those cells, pulled straight wherever the line between two points is clear. */
const NAV={x0:-26,z0:-21,d:.5,nx:105,nz:85};
NAV.n=NAV.nx*NAV.nz;NAV.fix=new Uint8Array(NAV.n);NAV.gnd=new Uint8Array(NAV.n);NAV.dist=new Float32Array(NAV.n);NAV.distL=new Float32Array(NAV.n);NAV.wl=null;
(function navStatic(){const{x0,z0,d,nx,nz}=NAV;
  const OB=[...TREES.map(t=>[t.x,t.z,t.k==="baobab"?t.r*.48:.45]),...SHRUBS.map(([x,z,s])=>[x,z,s*.75]),...TERMITE.map(([x,z,h,k])=>[x,z,h*(k===1?.8:.55)]),[CARCASS[0],CARCASS[1],.7],...BURROWS.map(([x,z])=>[x,z,.5]),...PLAINROCK.filter(r=>r[2]>.2).map(([x,z,s])=>[x,z,s*1.3]),
    ...BOULD.slice(NKOP).map(b=>[b[0],b[1],Math.max(b[2],b[4])*.95])];
  /* on the kopje a lion may go wherever the rock 20 cm round is no more than a bound up or down (a top barely wider than a
     cell still holds one); the flanks under the tops are rock */
  /* the ground at the foot of a face higher than a bound is rock too, so the wall is never a single cell a path slips through */
  const kop=(x,z)=>{const fi=Math.round((x-RK.x0)/RK.d),fj=Math.round((z-RK.z0)/RK.d);if(fi<0||fj<0||fi>=RK.nx||fj>=RK.nz)return 0;
    if(!RK.fp[fj*RK.nx+fi]){const g=gH(x,z);for(let a=0;a<8;a++)if(rkH(x+Math.cos(a*TAU/8)*d,z+Math.sin(a*TAU/8)*d)>g+.8)return 1;return 0}
    const h=rkH(x,z);if(h<gH(x,z)+.08)return 1;let st=0;
    for(let a=0;a<8;a++)st=Math.max(st,Math.abs(gS(x+Math.cos(a*TAU/8)*.2,z+Math.sin(a*TAU/8)*.2)-h));return st>.32?1:2};
  /* the ground animals walk under the pride rock's overhang wherever its roof clears an elephant and no stone stands */
  const open=(x,z)=>{const fi=Math.round((x-RK.x0)/RK.d),fj=Math.round((z-RK.z0)/RK.d);if(fi<0||fj<0||fi>=RK.nx||fj>=RK.nz)return true;
    const k=fj*RK.nx+fi;return!RK.fp[k]||!RK.sol[k]&&RK.rf[k]>gH(x,z)+3.2};
  /* fix: what a lion meets (0 ground, 1 blocked, 2 the rock's top); gnd: whether any other animal is kept out */
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*d,z=z0+j*d,k=j*nx+i;let f=0,g=0;
    if(!inIsland(x,z,1.5))f=g=1;
    else{for(const[ox,oz,r]of OB)if((x-ox)**2+(z-oz)**2<r*r){f=g=1;break}
      if(!f){const st=gN(x,z,_v).y<.8;g=st||!open(x,z)?1:0;f=kop(x,z);if(!f&&st)f=1}}
    NAV.fix[k]=f;NAV.gnd[k]=g}})();
function chamfer(D){const{nx,nz,d}=NAV,a=d,b=d*1.4142;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;let v=D[k];if(!v)continue;
    if(i>0)v=Math.min(v,D[k-1]+a);if(j>0){v=Math.min(v,D[k-nx]+a);if(i>0)v=Math.min(v,D[k-nx-1]+b);if(i<nx-1)v=Math.min(v,D[k-nx+1]+b)}D[k]=v}
  for(let j=nz-1;j>=0;j--)for(let i=nx-1;i>=0;i--){const k=j*nx+i;let v=D[k];if(!v)continue;
    if(i<nx-1)v=Math.min(v,D[k+1]+a);if(j<nz-1){v=Math.min(v,D[k+nx]+a);if(i<nx-1)v=Math.min(v,D[k+nx+1]+b);if(i>0)v=Math.min(v,D[k+nx-1]+b)}D[k]=v}}
function navWater(){const{x0,z0,d,nx,nz}=NAV,wl=POND.wy;NAV.wl=wl;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=x0+i*d,z=z0+j*d,f=NAV.fix[k],wet=pondD(x,z)<1&&gH(x,z)<wl+.04;
    NAV.dist[k]=NAV.gnd[k]||wet?0:99;NAV.distL[k]=f===1||wet?0:99}
  chamfer(NAV.dist);chamfer(NAV.distL)}
navWater();
UPD.push(()=>{if(Math.abs(POND.wy-NAV.wl)>.04)navWater()});
const navC=(x,z)=>{const i=Math.round((x-NAV.x0)/NAV.d),j=Math.round((z-NAV.z0)/NAV.d);return i<0||j<0||i>=NAV.nx||j>=NAV.nz?-1:j*NAV.nx+i};
function clear(x,z,lion){const{x0,z0,d,nx,nz}=NAV;let fx=(x-x0)/d,fz=(z-z0)/d;if(fx<0||fz<0||fx>nx-1.001||fz>nz-1.001)return 0;
  const D=lion?NAV.distL:NAV.dist,i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*nx+i;
  return(D[k]*(1-tx)+D[k+1]*tx)*(1-tz)+(D[k+nx]*(1-tx)+D[k+nx+1]*tx)*tz}
const losClear=(ax,az,bx,bz,r,lion)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/.25);for(let i=1;i<=n;i++){const t=i/n;if(clear(ax+(bx-ax)*t,az+(bz-az)*t,lion)<r)return false}return true};
/* the nearest cell an animal of radius r fits in */
function navSnap(x,z,r,lion){if(clear(x,z,lion)>=r)return[x,z];let best=null,bd=1e9;
  for(let rad=.5;rad<8&&!best;rad+=.5)for(let a=0;a<16;a++){const px=x+Math.cos(a/16*TAU)*rad,pz=z+Math.sin(a/16*TAU)*rad;if(clear(px,pz,lion)>=r){const dd=rad;if(dd<bd){bd=dd;best=[px,pz]}}}
  return best||[x,z]}
const _hp=[];
function navPath(ax,az,bx,bz,r,lion){const{nx,nz,d,x0,z0}=NAV,D=lion?NAV.distL:NAV.dist;
  [bx,bz]=navSnap(bx,bz,r,lion);if(losClear(ax,az,bx,bz,r,lion))return[[bx,bz]];
  const s=navC(ax,az),g=navC(bx,bz);if(s<0||g<0)return null;
  const G=new Float32Array(NAV.n).fill(1e9),Fr=new Int32Array(NAV.n).fill(-1),C=new Uint8Array(NAV.n);
  const gi=g%nx,gj=g/nx|0,hh=k=>{const di=Math.abs(k%nx-gi),dj=Math.abs((k/nx|0)-gj);return(Math.max(di,dj)+.414*Math.min(di,dj))*d};
  const H=_hp;H.length=0;const push=(k,f)=>{H.push([f,k]);let i=H.length-1;while(i>0){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}};
  const pop=()=>{const t=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){const a=2*i+1,b=a+1;let m=i;if(a<H.length&&H[a][0]<H[m][0])m=a;if(b<H.length&&H[b][0]<H[m][0])m=b;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m}}return t};
  G[s]=0;push(s,hh(s));let it=0,found=false;const rr2=r*.92;
  while(H.length&&it++<12000){const[,k]=pop();if(C[k])continue;C[k]=1;if(k===g){found=true;break}
    const i=k%nx,j=k/nx|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=nx||jj>=nz)continue;
      const q=jj*nx+ii;if(C[q]||(D[q]<rr2&&q!==g))continue;const c=G[k]+(di&&dj?1.414:1)*d*(1+.6*Math.max(0,1.5-D[q]));if(c<G[q]){G[q]=c;Fr[q]=k;push(q,c+hh(q))}}}
  if(!found)return null;
  const raw=[];for(let k=g;k!==s&&k>=0;k=Fr[k])raw.push([x0+(k%nx)*d,z0+(k/nx|0)*d]);raw.reverse();raw[raw.length-1]=[bx,bz];
  const out=[];let cx=ax,cz=az,i=0;
  while(i<raw.length){let j=raw.length-1;while(j>i&&!losClear(cx,cz,raw[j][0],raw[j][1],r*.9,lion))j--;out.push(raw[j]);cx=raw[j][0];cz=raw[j][1];i=j+1}
  return out}
/* the waterline today, as seen from the pond's centre along angle a; and where an animal should stand to drink there */
function shoreAt(a){const ca=Math.cos(a),sa=Math.sin(a);let x=POND.x,z=POND.z;
  for(let r=0;r<12;r+=.1){x=POND.x+ca*r;z=POND.z+sa*r;if(gH(x,z)>POND.wy+.02)return[x,z,ca,sa]}return[x,z,ca,sa]}
const DRINK=[];
function drinkSpot(ag,reach){let best=null,bs=-1e9;
  for(let k=0;k<36;k++){const a=k/36*TAU,[wx,wz,ca,sa]=shoreAt(a),px=wx+ca*reach,pz=wz+sa*reach;
    if(clear(px,pz,ag.lion)<ag.r*.75)continue;if(DRINK.some(o=>o.ag!==ag&&Math.hypot(o.x-px,o.z-pz)<ag.r+o.ag.r+.4))continue;
    const sc=-Math.hypot(px-ag.x,pz-ag.z)*.3+rnd()*2+(ag.lion?0:-3*ss(16,8,Math.hypot(px-KOP.x,pz-KOP.z)));
    if(sc>bs){bs=sc;best={x:px,z:pz,wx,wz,yaw:Math.atan2(-ca,-sa),ag}}}
  return best}
const reserve=(ag,s)=>{unreserve(ag);if(s)DRINK.push(s)};
const unreserve=ag=>{const i=DRINK.findIndex(o=>o.ag===ag);if(i>=0)DRINK.splice(i,1)};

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

/* ---------------- animals VI: the models on the ground ----------------
   The clips were made on flat ground and are played at whatever pace the body moves, so on their own the feet slide and
   sink into the slope. After the mixer, for each model nearer than its far level, this pass lifts or drops the body to the lowest
   foot's ground and bends every leg (two-bone IK: hip and knee, the bones below them rigid) so its foot stands on the
   terrain under it; a foot the clip has on the ground is held where it landed until the clip lifts it, or the leg would
   stretch, when it steps back under the hip. At the waterhole the mouth is drawn down to the water over the neck (or the
   elephant's trunk to the water and back to its mouth), and the giraffe splays its forelegs and drops its chest to get there.
   It writes the bones' local rotations after the mixer and puts them back before the next update, so a bone no clip keys
   is never left bent. */
const _kA=new V3(),_kB=new V3(),_kF=new V3(),_kN=new V3(),_kU=new V3(),_kV=new V3(),_kW=new V3(),_kT=new V3(),_kP=new V3(),_kL=new V3(),_kG=new V3(),
  _kS=new V3(),_kq=new Q4(),_kq2=new Q4(),_kq3=new Q4(),_kpq=new Q4(),_kI=new Q4();
const _kwp=(b,o)=>o.setFromMatrixPosition(b.matrixWorld),_kwq=(b,q)=>(b.matrixWorld.decompose(_kS,q,_kG),q);
/* the bones of a model clone: each foot's chain up to its hip or shoulder, with the joint that splits it most evenly as the
   knee; the neck from its root to the head; the elephant's trunk */
function mdRig(D){const C=D.C,G=D.G,inner=D.inner;G.updateMatrixWorld(true);
  const by=n=>inner.getObjectByName(n),R={feet:[],mod:[],w:0,dk:0,m:0,nk:null,tr:null};
  (C.feet||[]).forEach((n,i)=>{const F=by(n);if(!F)return;const ch=[F];let b=F.parent;
    while(b&&b!==inner&&!mdIsLeg(C,b.name)){ch.unshift(b);b=b.parent}if(!b||b===inner||ch.length<2)return;ch.unshift(b);
    const P=ch.map(x=>_kwp(x,new V3())),e=P.length-1,hind=i<(C.hind||0);let k=1,bd=1e9;
    for(let j=1;j<e;j++){const d=Math.abs(P[0].distanceTo(P[j])-P[j].distanceTo(P[e]));if(d<bd){bd=d;k=j}}
    if(C.kn)k=Math.min(e-1,C.kn[hind?1:0]);
    const lc=G.worldToLocal(P[e].clone()),la=G.worldToLocal(P[0].clone());
    R.hh=Math.min(R.hh||1e9,la.y);
    /* ch, k: the chain and its knee, for the walk (56h-loco.js); hx, hz: where the foot stands in the body's frame; len: hip to foot */
    /* lr, cd: hip to foot and the lower leg (the joint below the knee to the foot) as the body holds them standing; qF: the
       hoof's turn to the body */
    const lC=G.worldToLocal(P[k+1].clone()),lB=G.worldToLocal(P[k].clone()),qF=_kwq(G,new Q4()).invert().multiply(_kwq(F,new Q4()));
    R.feet.push({A:ch[0],B:ch[k],F,ch,k,h0:lc.y,hx:lc.x,hz:lc.z,len:la.distanceTo(lc),lr:lc.clone().sub(la).normalize(),cd:lc.clone().sub(lC).normalize(),qF,tb:[lB.y-lC.y,lC.z-lB.z],
      side:Math.sign(lc.x)||1,hind,on:0,lw:0,re:0,L:new V3()})});
  /* which way the body faces along its own z, and the slope of each leg's segment above the lower leg, from upright (+ toward the head) */
  const fo=R.feet.find(f=>!f.hind),hi=R.feet.find(f=>f.hind);R.fw=fo&&hi&&fo.hz<hi.hz?-1:1;
  for(const f of R.feet)f.tb=Math.atan2(f.tb[1]*R.fw,f.tb[0]);
  /* the neck, without any bone the legs hang from (the zebra's and lions' forelegs are carried by its root): turning or nodding
     the head must not swing a planted foreleg */
  const legUp=new Set();for(const f of R.feet)for(let b=f.A.parent;b&&b!==inner;b=b.parent)legUp.add(b);
  if(D.head){const nk=[D.head];let b=D.head.parent;while(b&&/Head|neck/i.test(b.name)&&nk.length<8){nk.unshift(b);b=b.parent}R.nk=nk.filter(x=>!legUp.has(x));if(!R.nk.length)R.nk=null}
  /* the trunk of the body between the hips and the shoulders, hindmost first: the bones above the forelegs the hind legs do not hang from */
  const hUp=new Set();for(const f of R.feet)if(f.hind)for(let b=f.A.parent;b&&b!==inner;b=b.parent)hUp.add(b);
  const fr=R.feet.find(f=>!f.hind);R.sp=[];if(fr)for(let b=fr.A.parent;b&&b!==inner&&!hUp.has(b);b=b.parent)R.sp.unshift(b);
  if(C.tail){const tl=[];for(let b=by(C.tail);b&&tl.length<10;b=b.children.find(c=>c.isBone))tl.push(b);R.tl=tl}
  if(C.reskin)_kSkin(G,R);
  if(C.ears)R.ears=C.ears.map(by).filter(Boolean);
  const t0=by("DEF-trunk_01");if(t0){const tr=[];for(let b=t0;b;b=b.children.find(c=>/trunk_\d/.test(c.name)))tr.push(b);
    R.tr=tr;R.trTip=tr[tr.length-1].children.find(c=>/finger_up/.test(c.name))||tr[tr.length-1];R.lip=by("DEF-lip_lower")}
  return R}
/* the auto-rigged giraffe's rump and tail are skinned in part to the thigh and shank of a hind leg, so a hind leg the walk
   swings drags the rump and the tuft out behind it. As it stands when rigged, a vertex a hind leg holds that is nearer the
   tail than that leg is given to the nearest tail bone, one on the midline (well inside the leg) beside the thigh to the bone
   the leg hangs from (the model's left hind stands near the midline, so lower down that would take the leg itself), and any other is held by no bone of the leg below the one it stands beside (once per geometry) */
function _kSkin(G,R){const lg=new Map();R.feet.forEach((f,n)=>{if(f.hind)f.ch.forEach(b=>lg.set(b,n))});G.updateMatrixWorld(true);
  const wp=b=>_kwp(b,new V3()),tl=R.tl||[],tP=tl.map(wp),lP=R.feet.map(f=>f.ch.map(wp)),Gi=G.matrixWorld.clone().invert(),
    lat=p=>_kE.copy(p).applyMatrix4(Gi).x,lX=R.feet.map(f=>lat(wp(f.B))),v=new V3(),ix={k:0};
  const sd=(P,i)=>{let d=1e9;for(let k=0;k+1<P.length;k++){const a=P[k],ab=_kD.subVectors(P[k+1],a),t=cl(_kE.subVectors(v,a).dot(ab)/Math.max(1e-9,ab.lengthSq()),0,1);
    const e=_kE.copy(a).addScaledVector(ab,t).distanceTo(v);if(e<d){d=e;if(i){i.k=t<.5?k:k+1;i.s=k}}}return d},jx={k:0,s:0};
  G.traverse(m=>{const g=m.isSkinnedMesh&&m.geometry;if(!g||g.userData.tlFix)return;g.userData.tlFix=1;
    const B=m.skeleton.bones,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight;if(!SI||!SW)return;let ch=0;
    for(let i=0;i<SI.count;i++){let lw=0,n=-1,j0=-1;
      for(let j=0;j<4;j++){const b=B[SI.getComponent(i,j)],w=SW.getComponent(i,j);if(b&&w&&lg.has(b)){lw+=w;n=lg.get(b);if(j0<0)j0=j}}
      if(!lw)continue;m.getVertexPosition(i,v);m.localToWorld(v);
      const dL=sd(lP[n],jx),dT=tP.length>1?sd(tP,ix):1e9,c=R.feet[n].ch;let t=-1,lo=null;
      if(dT<.6*dL)t=B.indexOf(tl[ix.k]);else if(jx.s===0&&Math.abs(lat(v))<.45*Math.abs(lX[n]))t=B.indexOf(R.feet[n].A.parent);
      else{t=B.indexOf(c[jx.s]);lo=new Set(c.slice(jx.s+1));lw=0;
        for(let j=0;j<4;j++){const b=B[SI.getComponent(i,j)],w=SW.getComponent(i,j);if(b&&w&&lo.has(b)){lw+=w;if(lw===w)j0=j}}
        if(!lw)continue}
      if(t<0)continue;
      for(let j=0;j<4;j++){const b=B[SI.getComponent(i,j)];if(b&&(lo?lo.has(b):lg.has(b)))SW.setComponent(i,j,0)}
      let jt=-1;for(let j=0;j<4;j++)if(SI.getComponent(i,j)===t&&SW.getComponent(i,j))jt=j;
      if(jt<0){SI.setComponent(i,j0,t);SW.setComponent(i,j0,lw)}else SW.setComponent(i,jt,SW.getComponent(i,jt)+lw);
      ch++}
    if(ch){SW.needsUpdate=true;SI.needsUpdate=true}})}
const _kD=new V3(),_kE=new V3();
function _kSave(R,b){const u=b.userData;if(u.kS)return;u.kS=1;(u.q0||(u.q0=new Q4())).copy(b.quaternion);
  (u.p0||(u.p0=new V3())).copy(b.position);(u.s0||(u.s0=new V3())).copy(b.scale);R.mod.push(b)}
/* before the mixer writes the next pose: what this pass bent is put back as the mixer left it */
function mdUnbend(R){for(const b of R.mod){const u=b.userData;b.quaternion.copy(u.q0);b.position.copy(u.p0);b.scale.copy(u.s0);u.kS=0}R.mod.length=0}
/* two-bone IK toward T (world): the knee stays on the side the clip bends it to */
function _kIk(R,f,T){const A=f.A,B=f.B;_kwp(A,_kA);_kwp(B,_kB);_kwp(f.F,_kF);
  const l1=_kA.distanceTo(_kB),l2=_kB.distanceTo(_kF);_kU.subVectors(T,_kA);let d=_kU.length();if(d<1e-5||l1<1e-5||l2<1e-5)return;_kU.multiplyScalar(1/d);
  d=cl(d,Math.abs(l1-l2)+1e-4,(l1+l2)*.9995);
  _kW.subVectors(_kF,_kA).normalize();_kV.subVectors(_kB,_kA);_kV.addScaledVector(_kW,-_kV.dot(_kW));_kV.addScaledVector(_kU,-_kV.dot(_kU));
  const vl=_kV.length();if(vl<1e-6)return;_kV.multiplyScalar(1/vl);
  const x=(l1*l1-l2*l2+d*d)/(2*d),y=Math.sqrt(Math.max(0,l1*l1-x*x));_kN.copy(_kA).addScaledVector(_kU,x).addScaledVector(_kV,y);
  _kW.subVectors(_kB,_kA).normalize();_kT.subVectors(_kN,_kA).normalize();_kq.setFromUnitVectors(_kW,_kT);
  _kwq(A.parent,_kpq);_kwq(A,_kq2);_kSave(R,A);A.quaternion.copy(_kpq.invert()).multiply(_kq3.copy(_kq).multiply(_kq2));
  /* the foot as the hip's turn leaves it, then the knee's own turn onto the target */
  _kF.sub(_kA).applyQuaternion(_kq).add(_kA);_kW.subVectors(_kF,_kN).normalize();_kT.copy(_kA).addScaledVector(_kU,d).sub(_kN).normalize();
  _kq3.setFromUnitVectors(_kW,_kT);
  _kwq(B.parent,_kpq);_kwq(B,_kq2);_kSave(R,B);
  /* local = (qHip·parent)⁻¹ · qKnee·qHip · B */
  _kq3.multiply(_kq).multiply(_kq2);_kpq.premultiply(_kq).invert();B.quaternion.copy(_kpq).multiply(_kq3)}
/* cyclic descent over a chain so the point tip (a function giving it in world space) reaches T (world), at most maxA radians a
   bone per pass; the result is blended in by w */
const _kP0=[],_kQ0=[];for(let i=0;i<20;i++){_kP0.push(new V3());_kQ0.push(new Q4())}
function _kReach(R,ch,tip,T,w,it,maxA){const n=ch.length;for(let j=0;j<n;j++){_kwp(ch[j],_kP0[j]);_kwq(ch[j],_kQ0[j])}
  const E=tip(_kL);for(let p=0;p<it;p++)for(let j=n-1;j>=0;j--){const P=_kP0[j];
    _kW.subVectors(E,P);_kT.subVectors(T,P);if(_kW.lengthSq()<1e-8||_kT.lengthSq()<1e-8)continue;_kq.setFromUnitVectors(_kW.normalize(),_kT.normalize());
    const ang=2*Math.acos(Math.min(1,Math.abs(_kq.w)));if(ang>maxA)_kq.copy(_kI.identity()).slerp(_kq,maxA/ang);
    for(let k=j;k<n;k++){_kQ0[k].premultiply(_kq);if(k>j)_kP0[k].sub(P).applyQuaternion(_kq).add(P)}E.sub(P).applyQuaternion(_kq).add(P)}
  _kwq(ch[0].parent,_kpq);for(let j=0;j<n;j++){const b=ch[j];_kq2.copy(j?_kQ0[j-1]:_kpq).invert().multiply(_kQ0[j]);_kSave(R,b);b.quaternion.slerp(_kq2,w)}}
const _kWi=new T.M4();
/* the ground under a foot's pad, not its centre point: on the kopje the highest rock within r, so a pad half over an edge
   rests on the lip instead of sinking into it */
const gSd=(x,z,r)=>{let g=gS(x,z);if(rkH(x,z)>-90||rkH(x+r,z)>-90||rkH(x-r,z)>-90||rkH(x,z+r)>-90||rkH(x,z-r)>-90)
  g=Math.max(g,rkH(x+r,z),rkH(x-r,z),rkH(x,z+r),rkH(x,z-r),rkH(x+r*.7,z+r*.7),rkH(x-r*.7,z-r*.7),rkH(x+r*.7,z-r*.7),rkH(x-r*.7,z+r*.7));return g};
/* the pass for one animal: a.md (D) placed by mdUpdate, its clip already sampled */
function mdPlant(a,D,dt){const R=D.rig;if(!R)return;const C=D.C,s=a.s,A=a.act,W2=a.want,G=D.G;
  /* drinking: the head (or trunk) is down at the water and the body faces it */
  const drink=A&&!a.path&&(A.k==="drink"||(A.k==="follow"&&a.mother&&a.mother.act&&a.mother.act.k==="drink"&&!a.mother.path)),
    dW=drink&&(R.tr?W2.tr>0:W2.mode===1)?1:0;R.dk+=(dW-R.dk)*Math.min(1,dt*2.2);if(R.dk<1e-3)R.dk=0;
  const lw=D.lc?D.lc.w:0,lie=D.r.cur==="lie"||D.via,wT=D.lv<(lw?3:2)&&!lie?1:0;R.w+=(wT-R.w)*Math.min(1,dt*4);if(R.w<1e-3){R.w=0;for(const f of R.feet)f.on=f.lw=0}
  /* the far level (the overview) is left as the mixer posed it: too small there to show, and the herd is all at it */
  if(D.lv>(lw?2:1)||!R.w&&!R.dk&&!lw)return;
  /* the giraffe's drinking stance: the chest dropped, pitched down about the hind feet, the forefeet set wide */
  const sp=C.splay&&R.dk?ss(0,1,R.dk):0;if(sp){const th=C.splay[0]*sp;G.rotation.x+=th;G.position.y-=Math.sin(th)*C.len*.5*s}
  /* the body is let down to the lowest foot's ground, but not below the rock it is over (56-models.js) */
  const y0=G.position.y;G.position.y=Math.max(y0+R.m*R.w,Math.min(y0,D.fl==null?-1e9:D.fl));G.updateMatrixWorld(true);_kWi.copy(W.matrixWorld).invert();
  /* a held foot may lag its clip by this much before it steps: more at a gallop, whose short stance the clip drags through */
  const ct=.022*C.len,slip=.2*C.len*s+a.v*.12,yw=a.yaw,lx=Math.cos(yw),lz=-Math.sin(yw),pr=.05*C.len*s;let lo=1e9;
  for(const f of R.feet){_kwp(f.F,_kP);_kL.copy(_kP);G.worldToLocal(_kL);const h0=f.h=_kL.y-f.h0;
    /* stance is the foot near the lowest it gets in this clip (a gallop never sets the hoof as low as the standing pose) */
    const ck=D.r.cur,lk=f.lk||(f.lk={}),lo0=lk[ck]==null?h0:Math.min(lk[ck]+dt*.01,h0),h=h0-(lk[ck]=lo0);
    _kL.y=0;G.localToWorld(_kL).applyMatrix4(_kWi);_kT.copy(_kP).applyMatrix4(_kWi);
    const g=gSd(_kT.x,_kT.z,pr),d=g-_kL.y;lo=Math.min(lo,d+R.m*R.w);_kT.y+=Math.min(d,(rkH(_kT.x,_kT.z)>-90?.6:.3)*C.len*s);
    const fw=!f.hind&&sp;if(fw){_kT.x+=lx*f.side*C.splay[1]*sp*s;_kT.z+=lz*f.side*C.splay[1]*sp*s;f.on=0}
    /* stance: held where it landed; a foot let go by the stretch steps back under the hip: a real step, lifted clear of the
       ground and eased off and down again (smootherstep), the lift scaled with how far it has to go */
    const con=!fw&&R.w>.5&&lw<.5&&(f.on?h<ct*1.35:h<ct);
    if(con&&!f.on&&f.lw<=0){f.on=1;f.re=0;f.L.copy(_kT);hoofDown(a,_kT.x,_kT.z)}
    if(f.on&&(!con||Math.hypot(f.L.x-_kT.x,f.L.z-_kT.z)>slip)){f.on=0;f.re=con?1:0;f.rh=cl(Math.hypot(f.L.x-_kT.x,f.L.z-_kT.z)/Math.max(.05,slip),.6,1.4)}
    f.lw=f.on?Math.min(1,f.lw+dt/.05):Math.max(0,f.lw-dt/(f.re?.16:.12));
    if(f.lw>0){const u=f.lw,e=f.re?u*u*u*(u*(u*6-15)+10):ss(0,1,u),ht=_kT.y-gSd(_kT.x,_kT.z,pr);_kT.x+=(f.L.x-_kT.x)*e;_kT.z+=(f.L.z-_kT.z)*e;
      _kT.y=gSd(_kT.x,_kT.z,pr)+ht+(f.re?Math.pow(Math.sin(Math.PI*u),1.5)*.06*f.rh*C.len*s:0)}
    _kT.applyMatrix4(W.matrixWorld);_kP.lerp(_kT,R.w);if(lw)locoFoot(a,D,f,_kP);else _kIk(R,f,_kP)}
  if(R.feet.length&&lo<1e8)R.m+=(cl(lo,-.25*C.len*s,.25*C.len*s)-R.m)*Math.min(1,dt*6);
  if(!R.dk)return;
  if(R.tr){/* the trunk to the water, then curled back up to the mouth */
    if(W2.tr===1)_kN.copy(W2.T);else{_kwp(R.lip||D.head,_kN).applyMatrix4(_kWi);_kN.y-=.05*s;_kN.x+=Math.sin(yw)*.12*s;_kN.z+=Math.cos(yw)*.12*s}
    _kN.applyMatrix4(W.matrixWorld);_kReach(R,R.tr,o=>_kwp(R.trTip,o),_kN,R.dk,4,.22);return}
  if(R.nk&&D.fit.tip&&W2.mode===1){_kN.copy(W2.M).applyMatrix4(W.matrixWorld);
    _kReach(R,R.nk,o=>o.copy(D.fit.tip).applyMatrix4(D.head.matrixWorld),_kN,ss(0,1,R.dk),C.muz?6:3,C.muz?.5:.35)}}
/* a lion lying (sphinx) on the rock. The lie clip holds the forelegs up off its own ground, the forepaws turned with their soles
   to the front, and the body's height is the rock's highest point along it, so on the stone the chest sank in while the paws
   hung in the air. Instead the body is set on the stone under its chest and its haunch (pitched and rolled with the rock under
   them), each hind leg is let down until the lowest of its folded foot touches, and each foreleg is bent (shoulder and elbow)
   so the elbow comes down onto the stone with the forearm lying out along it, the paw at its end resting flat on it, sole down,
   turned as it stands. w: the lie clip's share of the pose */
const _lzA=new V3(),_lzB=new V3(),_lzF=new V3(),_lzT=new V3(),_lzq=new Q4(),_lzq2=new Q4(),_lzM=new T.M4(),_lzW=[0,0,0,0],_lzA2=[null,null,null,null],_lzK={A:null,B:null,F:null};
/* where the body meets the ground in the lie clip, in the model's frame: the lowest skin under the chest (the forelegs left
   out) and under the haunch (the folded hind legs in) and the lowest skin of each hind leg below its knee as an offset from
   its foot bone; measured once per model off the first full lie (on at most some 4000 of its vertices: each is skinned on the
   CPU, in the frame it happens), on its finest mesh whichever level is drawn (never the
   shadow PROXY, which the phone may list first) */
function _lieFit(D,R){const C=D.C;if(C._lie)return C._lie;let m=null;
  D.inner.traverse(o=>{if(o.isSkinnedMesh&&o.name!=="PROXY"&&(!m||o.geometry.attributes.position.count>m.geometry.attributes.position.count))m=o});if(!m)return null;
  const g=m.geometry,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,B=m.skeleton.bones,L=C.len;if(!SI||!SW)return null;
  D.G.updateMatrixWorld(true);_lzM.copy(D.G.matrixWorld).invert();
  const own=new Map();R.feet.forEach((f,j)=>f.ch.forEach((b,i)=>{if(i)own.set(b,[j,i>f.k])}));
  const c=[1e9,0],h=[1e9,0],hl=R.feet.map(()=>null);
  const n=g.attributes.position.count,st=Math.max(1,Math.floor(n/4000));
  for(let i=0;i<n;i+=st){let leg=-1,lw=0,lo=0;
    for(let k=0;k<4;k++){const o=own.get(B[SI.getComponent(i,k)]);if(o){const x=SW.getComponent(i,k);lw+=x;leg=o[0];if(o[1])lo+=x}}
    const fore=leg>=0&&!R.feet[leg].hind&&lw>.5;if(fore)continue;
    m.getVertexPosition(i,_lzT);_lzT.applyMatrix4(m.matrixWorld).applyMatrix4(_lzM);
    if(leg>=0&&lo>.5){const q=hl[leg];if(!q||_lzT.y<q[1])hl[leg]=[_lzT.x,_lzT.y,_lzT.z]}
    if(Math.abs(_lzT.x)>.16*L)continue;const z=_lzT.z*R.fw;
    if(z>.12*L&&z<.34*L){if(_lzT.y<c[0]){c[0]=_lzT.y;c[1]=_lzT.z}}else if(z<-.2*L&&z>-.46*L&&_lzT.y<h[0]){h[0]=_lzT.y;h[1]=_lzT.z}}
  if(c[0]>1e8||h[0]>1e8)return null;
  const hf=R.feet.map((f,j)=>{if(!f.hind||!hl[j])return null;const p=_kwp(f.F,new V3()).applyMatrix4(_lzM);return new V3(hl[j][0]-p.x,hl[j][1]-p.y,hl[j][2]-p.z)});
  return C._lie={yc:c[0],zc:c[1],yh:h[0],zh:h[1],hf}}
function mdLie(a,D,dt){const R=D.rig,C=D.C,n=R&&C.clips.lie&&D.r.acts[C.clips.lie],w=n&&n.enabled&&n.isScheduled()?n.getEffectiveWeight():0;
  if(w<.01){D.lzS=null;return}if(!D.G.visible)return;const F=C._lie||(w>.95?_lieFit(D,R):null);if(!F)return;if(!D.lzc)D.lzc=new Float32Array(R.feet.length*2);
  const G=D.G,s=a.s,L=C.len,fx=Math.sin(a.yaw),fz=Math.cos(a.yaw),sw=.1*L*s,at=(z,x)=>gSd(a.x+(fx*z+fz*x)*s,a.z+(fz*z-fx*x)*s,.06*L*s);
  /* the chest and the haunch each on the stone under it: the pitch that rests both, then the height; rolled as the stone falls
     away across the body */
  const rC=at(F.zc,0),rH=at(F.zh,0),dy=F.yc-F.yh,dz=F.zc-F.zh,Rr=Math.hypot(dy,dz)||1,th=Math.atan2(dy,dz)-Math.asin(cl((rC-rH)/(s*Rr),-.6,.6)),
    Y=rC-s*(F.yc*Math.cos(th)-F.zc*Math.sin(th)),
    ro=cl(Math.atan2(at(F.zc,sw/s)+at(F.zh,sw/s)-at(F.zc,-sw/s)-at(F.zh,-sw/s),4*sw),-.2,.2);
  G.position.y+=(Y-G.position.y)*w;G.rotation.x+=(th-G.rotation.x)*w;G.rotation.z+=(ro-G.rotation.z)*w;G.updateMatrixWorld(true);_kWi.copy(W.matrixWorld).invert();
  /* each folded hind foot down (or up) to the stone under its lowest point */
  R.feet.forEach((f,j)=>{const o=F.hf[j];if(!o)return;_kwp(f.F,_lzF);G.localToWorld(G.worldToLocal(_lzT.copy(_lzF)).add(o)).applyMatrix4(_kWi);const gp=_lzT.y-gSd(_lzT.x,_lzT.z,.03*s);_lzF.applyMatrix4(_kWi);_lzF.y+=(D.lzc[j*2]-gp)*w;_lzF.applyMatrix4(W.matrixWorld);_kIk(R,f,_lzF)});
  /* the forelegs: the elbow behind the shoulder (or ahead) as the clip bends it, down at the stone, the forearm out from it to
     the paw; both paws put out as far from the shoulders, the mean of what each leg's reach gives. A shoulder that stands too
     high for its upper arm to reach the stone (the lioness's: her chain has a joint between it and the elbow) bends from that
     joint instead. Which it bends from is held while she lies (it changes only well past the point where the shoulder
     stops reaching, and by the clip and the stone alone, not by the skin's own settling below), else her breath across that
     point would swap the two every few frames and the leg would jump */
  let k=0,fm=0;R.feet.forEach((f,j)=>{if(f.hind)return;_kwp(f.B,_lzB).applyMatrix4(_kWi);_kwp(f.F,_lzF).applyMatrix4(_kWi);const e=f.h0*s+D.lzc[j*2+1];
    let A=f.A;_kwp(A,_lzA).applyMatrix4(_kWi);const sx=_lzA.x,sz=_lzA.z;
    const S=D.lzS||(D.lzS=[]);if(f.k>1){const r=_lzA.distanceTo(_lzB),o=(_lzA.y-gSd(_lzB.x,_lzB.z,.05*s)-f.h0*s)/(r||1)-.97;
      S[k]=S[k]==null?o>0:S[k]?o>-.08:o>.04;if(S[k]){A=f.ch[f.k-1];_kwp(A,_lzA).applyMatrix4(_kWi)}}
    const l1=_lzA.distanceTo(_lzB),l2=_lzB.distanceTo(_lzF),sb=(_lzB.x-_lzA.x)*fx+(_lzB.z-_lzA.z)*fz<0?-1:1,ax=_lzA.x,az=_lzA.z;
    /* the stone under the elbow and under the paw, found again from where the last guess put them */
    let de=0,df=l2,yE=0;for(let it=0;it<3;it++){yE=gSd(ax+fx*sb*de,az+fz*sb*de,.05*s)+e;const v1=_lzA.y-yE;de=v1<l1?Math.sqrt(l1*l1-Math.max(0,v1)**2):0;
      const f1=sb*de+df,yT=gSd(ax+fx*f1,az+fz*f1,.04*s)+f.h0*s+.03*s+D.lzc[j*2];df=Math.sqrt(Math.max(0,l2*l2-(yT-yE)**2))}
    _lzA2[k]=A;_lzW[k++]=(ax-sx)*fx+(az-sz)*fz+sb*de+df;fm+=_lzW[k-1]});
  fm/=k||1;k=0;
  R.feet.forEach((f,j)=>{if(f.hind)return;_kwp(f.A,_lzA).applyMatrix4(_kWi);_kwp(f.F,_lzF).applyMatrix4(_kWi);
    const lat=(_lzF.x-_lzA.x)*fz-(_lzF.z-_lzA.z)*fx,A=_lzA2[k++];
    _lzT.set(_lzA.x+fx*fm+fz*lat,0,_lzA.z+fz*fm-fx*lat);_lzT.y=gSd(_lzT.x,_lzT.z,.04*s)+f.h0*s+.03*s+D.lzc[j*2];
    _lzF.lerp(_lzT,w).applyMatrix4(W.matrixWorld);_lzK.A=A;_lzK.B=f.B;_lzK.F=f.F;_kIk(R,_lzK,_lzF);A.updateMatrixWorld(true);
    /* the paw turned to the body as it stands, its sole on the stone */
    _kwq(G,_lzq).multiply(f.qF);_kwq(f.F,_lzq2).slerp(_lzq,w);_kSave(R,f.F);f.F.quaternion.copy(_kwq(f.F.parent,_lzq).invert().multiply(_lzq2))});
  /* then the skin itself is read where it meets the stone: the lowest of each paw (with the wrist), of each elbow's end of the
     forearm and of each folded hind foot against the rock under it, and their heights are eased up or down by what is left (a
     few frames to settle, then still) */
  if(w<.9)return;let m=null;D.inner.traverse(o=>{if(!m&&o.isSkinnedMesh&&o.visible&&o.name!=="PROXY")m=o});const V=m&&_lieV(m,R);if(!V)return;
  for(const f of R.feet)f.A.parent.updateMatrixWorld(true);const ke=Math.min(1,dt*8),cm=.12*L*s;
  R.feet.forEach((f,j)=>{if(!V[j])return;for(let p=0;p<2;p++){let g=1e9;for(const i of V[j][p]){m.getVertexPosition(i,_lzT);_lzT.applyMatrix4(m.matrixWorld).applyMatrix4(_kWi);g=Math.min(g,_lzT.y-gS(_lzT.x,_lzT.z))}
    if(g<1e8)D.lzc[j*2+p]=cl(D.lzc[j*2+p]-(g-.004*s)*ke,-cm,cm)}})}
/* each leg's skin below the elbow (or knee), per mesh: the vertices the bones from there down to the paw hold, a foreleg's split
   into those nearer the paw than the elbow and the rest; at most 48 of each, spread through the list, as each is skinned on the
   CPU every frame a lion lies in view */
function _lieV(m,R){const g=m.geometry;if(g.userData.lzV!==undefined)return g.userData.lzV;const SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,B=m.skeleton.bones;
  if(!SI||!SW)return g.userData.lzV=null;
  return g.userData.lzV=R.feet.map(f=>{const fi=B.indexOf(f.F),fa=new Set(f.ch.slice(f.k,-1).map(b=>B.indexOf(b))),P=[];
    for(let i=0;i<SI.count;i++){let p=0,a=0;for(let k=0;k<4;k++){const b=SI.getComponent(i,k),x=SW.getComponent(i,k);if(b===fi)p+=x;else if(fa.has(b))a+=x}
      if(p+a>.5)P.push(i)}
    const pF=_kwp(f.F,new V3()),pB=_kwp(f.B,new V3()),v=new V3(),S=[[],[]];
    const sp=Math.ceil(P.length/400);for(let q=0;q<P.length;q+=sp){const i=P[q];m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld);S[f.hind||v.distanceTo(pF)<v.distanceTo(pB)?0:1].push(i)}
    return S.map(L=>L.filter((_,i)=>i%Math.ceil(L.length/48)===0))})}

/* ---------------- animals VII: the body language round the clips ----------------
   The clips walk, run and stand on the spot, the same loop for every animal of a species. Round them, for each model nearer
   than its far level: standing, the weight shifts slowly from leg to leg (the body rolls and sways a little over feet the
   planting pass keeps on the ground), the head looks about, now and then tosses, and turns toward a lion it is wary of;
   walking, the body leans into a turn and the head leads it, the neck taking the bend. Each animal idles at its own pace,
   so a herd standing together does not breathe in step. Bones are bent after the mixer and the feet, and put back with them. */
const _gq=new Q4(),_gp=new Q4(),_gw=new Q4(),_gA=new V3(),_gU=new V3(0,1,0);
function gaitInit(a,D){return D.gt||(D.gt={look:0,lt:rr(1,4),tgt:0,toss:0,tt:rr(6,16),roll:0,sw:rnd()*TAU,lead:0,f:rr(.75,1.25)})}
/* before the feet: the body's lean (into a turn) and its weight shift (standing), so the planted feet stay where they are */
function mdGaitBody(a,D,dt){const g=gaitInit(a,D),idle=D.r.cur==="idle"&&!a.path&&a.v<.12*a.s;
  g.sw+=dt*(.35+.15*g.f);const ws=idle?Math.sin(g.sw)*.022+Math.sin(g.sw*.37+1.3)*.012:0;
  const bank=-cl(a.w*a.v*.07,-.11,.11);g.roll+=(bank+ws-g.roll)*Math.min(1,dt*3);
  D.G.rotation.z+=g.roll;if(idle){const sx=Math.sin(g.sw)*.012*D.C.len*a.s;D.G.position.x+=Math.cos(a.yaw)*sx;D.G.position.z-=Math.sin(a.yaw)*sx}}
/* after the feet: the neck turned about the vertical through each of its joints, a share of the angle per bone, and the toss
   as a nod about the body's own side axis */
function mdGaitHead(a,D,dt){const g=gaitInit(a,D),R=D.rig;if(!R||!R.nk||R.dk>.02||D.lv>1)return;
  const A=a.act,k=A&&A.k,cur=D.r.cur,idle=cur==="idle"&&!a.path,walk=cur==="walk"||cur==="gwalk"||cur==="run"||D.lc&&D.lc.w>.5;
  if(cur==="lie"||cur==="sit"&&!(k==="alert")||cur==="graze"||cur==="browse"||cur==="roar"||D.via){g.look+=(0-g.look)*Math.min(1,dt*3);g.lead=0;g.toss=0}
  else{
    if(idle&&(g.lt-=dt)<0){g.lt=rr(2.5,7)/g.f;g.tgt=rnd()<.3?0:rr(-.75,.75)}
    if(walk)g.tgt=0;
    /* wary of a lion: the head turned toward it, as far as the neck goes */
    if(k==="alert"&&A.from){const d=wrapA(Math.atan2(A.from.x-a.x,A.from.z-a.z)-a.yaw);g.tgt=cl(d,-1.1,1.1)}
    g.look+=(g.tgt-g.look)*Math.min(1,dt*(k==="alert"?2.4:1.1));
    g.lead+=(cl(a.w*.45,-.5,.5)*(walk?1:0)-g.lead)*Math.min(1,dt*3);
    if(idle&&(g.tt-=dt)<0){g.tt=rr(7,18);g.toss=1}g.toss=Math.max(0,g.toss-dt*1.4)}
  const yaw=g.look+g.lead,nod=g.toss>0?Math.sin((1-g.toss)*Math.PI*2)*.16*g.toss:0;if(Math.abs(yaw)<1e-3&&!nod)return;
  const ch=R.nk,n=ch.length;_gA.set(Math.cos(a.yaw),0,-Math.sin(a.yaw)).transformDirection(W.matrixWorld);_gU.set(0,1,0).transformDirection(W.matrixWorld);
  for(let i=0;i<n;i++){const b=ch[i],sh=(i+1)/(n*(n+1)/2);
    _gq.setFromAxisAngle(_gU,yaw*sh);if(nod&&i>=n-2)_gq.multiply(_gw.setFromAxisAngle(_gA,nod*.5));
    b.parent.updateMatrixWorld(true);_kwq(b.parent,_gp);_kwq(b,_gw);_kSave(R,b);
    b.quaternion.copy(_gp.invert()).multiply(_gq.multiply(_gw));b.updateMatrixWorld(true)}}

/* ---------------- animals VIII: the walk, foot by foot ----------------
   The clips' walks are loops made on the spot: the Tripo ones set a foot down for a tenth to a half of the stride where a
   walking animal stands on each foot for two thirds of it, bunch the four footfalls together, and step one hind foot shorter
   than the other, so played at the body's pace the hooves skate. For each model nearer than its far level, walking (or
   turning, or settling to a stop) below its run, the mixer holds the standing or grazing pose and the legs are stepped here
   instead, at every pace, on one clock per animal:
   - footfalls in the lateral sequence of a walking quadruped, left hind, left fore, right hind, right fore, the fore a limb
     phase behind its hind (near a pace for the giraffe, whose legs of a side move almost together; a quarter of a stride for
     the zebra and buffalo), drawn to the diagonal pairs of a trot as the pace rises (not the elephant's or giraffe's);
   - stride length from Alexander's 2.3 h Fr^0.3 (h the hip height, Fr the Froude number v²/gh), so a faster pace is longer
     strides as well as quicker ones, and the duty factor (the share of the stride a foot stands) falling with Fr;
   - a foot in stance held where it landed; in swing it is aimed at where the body will carry its hip by the time it lands
     (the turn too, so a turning animal steps round instead of spinning on its feet), half a stance ahead of it, lifted on an
     arc, the lower leg folded (carpus back, hock forward) and the hoof or paw flipped at lift-off;
   - the body bobbing at twice the stride, lowest as the hind feet land, rolling and swaying onto the side in stance, leaning
     into a start and back from a stop; the shoulders riding up over a foreleg in stance (most in the lions); the trunk bent
     into a turn and with the stride; the neck nodding (pumping from its base in the giraffe), the tail swinging behind the
     hips, the elephant's ears flapping and its soles giving as they take its weight;
   - the stalk: a hunting lion still far from its prey creeps low and slow, long in stance;
   - the gallop, past a Froude number of its own for each (none for the elephant, which only ambles faster, never off all its
     feet): the hind pair then the fore pair, transverse in the zebra and buffalo, rotary in the lion and giraffe, the stance
     short enough for a flight, the body rocking and the back (most in the lion) gathering and stretching once a stride. Every
     change of pace is a blend of the footfall timing, so the feet never jump from one gait to the next.
   References: Hildebrand 1965 (walking footfall formulas); Alexander & Jayes 1983 (dynamic similarity, stride and duty factor
   against Froude number); Hutchinson et al. 2006, J Exp Biol 209 (elephant gaits); Basu, Wilson & Hutchinson 2019, J Exp Biol
   222 (giraffe walking: near-pace limb phase; the rotary gallop); Hildebrand 1977, Am Zool 17 (gallops); Rubenson et al. 2004, Proc R Soc B 271 (ostrich gaits). */
/* lp: limb phase (strides from a hind footfall to its fore); dw: duty factor at an easy walk; lam: stride against Alexander's;
   lift: swing clearance (of leg length); fold: the joint below the knee mid-swing, [fore, hind] (rad: + turns the lower leg
   back, as the carpus and the elephant's ankle, − forward, as the hock); flip: the hoof or paw turned at lift-off (rad);
   bob: rise and fall (of hip height); roll: hip roll (rad); sway: lateral shift (of hip height); flex: the trunk's bend with
   the stride (rad); nod: the head's nod (rad), pump: its share at the neck's base; scap: the shoulders' rise over a foreleg in
   stance (of leg length); tail: its swing (rad); trot: diagonal pairs at speed; pad: the soles' give; dmin: the least duty factor
   (an elephant always has a foot down); gF: the Froude number the gallop begins at, rot: a rotary one, gflex: the back's flex in it */
const LOCO={
  elephant:{lp:.22,dw:.68,lam:.95,lift:.07,fold:[.45,.12],flip:.12,bob:.014,roll:.035,sway:.03,flex:.03,nod:.04,pump:.3,scap:.014,tail:.25,trot:0,pad:.09,dmin:.5},
  giraffe:{lp:.11,dw:.66,lam:1,lift:.09,fold:[.7,-.55],flip:.4,bob:.01,roll:.03,sway:.035,flex:.02,nod:.06,pump:.8,scap:.01,tail:.35,trot:0,gF:.17,rot:1,gflex:.05},
  zebra:{lp:.25,dw:.64,lam:1.15,lift:.1,fold:[.85,-.65],flip:.5,bob:.018,roll:.035,sway:.014,flex:.03,nod:.09,pump:.3,scap:.012,tail:.28,trot:1,gF:1.6,gflex:.05},
  buffalo:{lp:.26,dw:.66,lam:1.2,lift:.09,fold:[.8,-.55],flip:.45,bob:.016,roll:.035,sway:.016,flex:.03,nod:.07,pump:.3,scap:.012,tail:.28,trot:1,gF:1.3,gflex:.04},
  lion:{lp:.27,dw:.64,lam:1.15,lift:.09,fold:[.95,-.6],flip:.75,bob:.012,roll:.03,sway:.012,flex:.05,nod:.03,pump:.2,scap:.04,tail:.22,trot:1,gF:.9,rot:1,gflex:.16}};
let LOCO_ON=1;QX.loco=v=>{LOCO_ON=v?1:0};QX.LOCO=LOCO;
const _lD=new V3(),_lV=new V3(),_lX=new V3(),_lH=new V3(),_lK={A:null,B:null,F:null},_lA=new V3(),_lU=new V3(),_lL=new V3(),_lS=new V3(),_lT=new V3(),_lq=new Q4(),_lp=new Q4(),_lw=new Q4(),_lI=new Q4(),_lN=new V3(),_lB=new V3();
let _lFr=0;
/* whether the walk is stepped here: near enough to see, walking below the run (or turning, or settling), not drinking */
function locoOn(a,D){const P=LOCO_ON&&LOCO[a.k],R=D.rig;if(!P||!R||R.feet.length<4||D.lv>2||D.via||R.dk>.05)return 0;
  const lc=D.lc;return a.v>.12*a.s||Math.abs(a.w)>.3||lc&&lc.w>0&&lc.set?1:0}
/* a bone turned by q (world) about its own joint, written into its local rotation and saved to be put back */
function _lTurn(R,b,q){_kwq(b.parent,_lp);_kwq(b,_lw);_kSave(R,b);b.quaternion.copy(_lp.invert()).multiply(_lq.copy(q).multiply(_lw))}
const _lQ=new Q4();
/* (its parent's world matrix current; its own is brought up to date before and after) */
function _lAx(b,ax,ang,R){b.updateWorldMatrix(false,false);_lQ.setFromAxisAngle(ax,ang);_lTurn(R,b,_lQ);b.updateWorldMatrix(false,false)}
/* the clock, the feet's steps and the body's motion; before the planting pass, which bends the legs to the feet */
function locoBody(a,D,dt){const R=D.rig,P=LOCO[a.k];if(!P||!R||R.feet.length<4)return;
  const lc=D.lc||(D.lc={w:0,ph:0,T:1,d:P.dw,lp:P.lp,tk:0,gk:0,vp:0,acc:0,cr:0,set:0,st:0,f:R.feet.map(()=>({P:new V3(),A:new V3(),B:new V3(),sw:0,q0:0,qp:0,u:0,td:9,far:0}))});
  const on=locoOn(a,D)&&(D.r.cur==="idle"||D.r.cur==="graze"&&a.v>.12*a.s);
  const w0=lc.w;lc.w=on?Math.min(1,lc.w+dt/.25):Math.max(0,lc.w-dt/.3);if(!lc.w){lc.set=0;return}
  const s=a.s,G=D.G,hh=R.hh*s,mv=a.v>.12*a.s,walk=a.sp.walk,len=D.C.len*s;
  const stalk=a.act&&a.act.stalk?1:0;lc.cr+=(stalk-lc.cr)*Math.min(1,dt*2);
  /* the pace's stride and duty factor; on the spot (turning, settling) the last pace's clock runs on */
  const ve=Math.max(a.v,Math.abs(a.w)*.35*len);
  if(ve>.12*s){const Fr=ve*ve/(9.81*hh),lam=Math.max(.3*hh,P.lam*2.3*hh*Math.pow(Fr,.3));
    const tk=P.trot?ss(.2,.45,Fr)*(1-lc.cr):0,d=Math.max(cl(P.dw+.1-.5*Math.sqrt(Fr),Math.max(P.dmin||0,.36-.1*lc.gk),.8),.8*lc.cr);
    const k=Math.min(1,dt*4);lc.T+=(cl(lam/ve,.4,3.2)-lc.T)*k;lc.d+=(d-lc.d)*k;lc.tk+=(tk-lc.tk)*k;lc.lp=P.lp+(.5-P.lp)*lc.tk;
    lc.gk+=((P.gF?ss(P.gF,P.gF*1.5,Fr)*(1-lc.cr):0)-lc.gk)*Math.min(1,dt*3)}
  lc.st=mv?0:lc.st+dt;
  /* the feet come under the body as it stops: each one away from its place steps there once, in turn */
  const ys=a.yaw,cy=Math.cos(ys),sy=Math.sin(ys);_lFr++;
  let nsw=0,far=0;for(let j=0;j<R.feet.length;j++){const f=R.feet[j],L=lc.f[j];
    const hx=a.x+cy*f.hx*s+sy*f.hz*s,hz=a.z-sy*f.hx*s+cy*f.hz*s;
    if(!w0){if(f.wl&&f.wlF===_lFr-1)L.P.copy(f.wl);else{_kwp(f.F,L.P).applyMatrix4(_kWi.copy(W.matrixWorld).invert())}L.sw=0;L.qp=-1;L.td=9}
    L.far=!L.sw&&Math.hypot(L.P.x-hx,L.P.z-hz)>.1*len;if(L.sw)nsw++;if(L.far)far++}
  lc.set=!mv&&(nsw||far&&lc.st<lc.T*1.2)?1:0;
  if(mv||lc.set||nsw)lc.ph=(lc.ph+dt/lc.T)%1;
  const d=lc.d,T=lc.T,S=a.v*d*T,pr=.05*D.C.len*s;
  /* the hips come down as far as a stance this long needs of legs that stand nearly straight (a running animal runs lower) */
  let lm=0;for(const f of R.feet)lm+=f.len*s/R.feet.length;
  lc.dr=(lc.dr||0)+(Math.max(0,hh-Math.sqrt(Math.max(0,lm*lm*.96-S*S*.25)))-(lc.dr||0))*Math.min(1,dt*4);
  for(let j=0;j<R.feet.length;j++){const f=R.feet[j],L=lc.f[j],q=(lc.ph-_lOff(P,lc,f)+3)%1;
    if(L.sw){if(q<L.qp-.5||q>=1-1e-6){L.sw=0;L.td=0;L.P.copy(L.B);L.P.y=0;hoofDown(a,L.P.x,L.P.z)}}
    else if(on&&L.qp>=0&&L.qp<d&&q>=d&&(mv||L.far)){L.sw=1;L.q0=d;L.A.copy(L.P)}
    /* a foot left too far behind (the clock's timing shifted under it as the pace changed) is picked up now, not dragged */
    else if(on&&mv&&q<.97&&Math.hypot(L.P.x-(a.x+cy*f.hx*s+sy*f.hz*s),L.P.z-(a.z-sy*f.hx*s+cy*f.hz*s))>.7*f.len*s){L.sw=1;L.q0=q;L.A.copy(L.P)}
    L.qp=q;L.td+=dt;
    if(L.sw){/* where the hip will be when this foot lands, and half a stance ahead of it */
      const tl=(1-q)*T,yl=ys+a.w*tl,ym=ys+a.w*tl*.5,bx=a.x+Math.sin(ym)*a.v*tl,bz=a.z+Math.cos(ym)*a.v*tl,c=Math.cos(yl),sn=Math.sin(yl);
      const ah=f.hz*s+S*(f.hind?.6:.5);L.B.set(bx+c*f.hx*s+sn*ah,0,bz-sn*f.hx*s+c*ah);L.u=cl((q-L.q0)/Math.max(.05,1-L.q0),0,1)}
    L.q=q}
  /* the body: bob, roll, sway, lean, the stalk's crouch */
  const kk=lc.w*cl(ve/walk,.25,1.3),ph=lc.ph,lo=(1+d)/2,phb=lc.tk*d*.5;
  const acc=(a.v-lc.vp)/Math.max(dt,1e-3);lc.vp=a.v;lc.acc+=(cl(acc,-3,3)-lc.acc)*Math.min(1,dt*4);
  /* at the gallop the body rises and falls, and rocks, once a stride (over the fore lead, after the hind pair has driven) */
  const gk=lc.gk,wk=1-gk;
  G.position.y-=P.bob*hh*kk*(wk*(.5+.5*Math.cos(TAU*2*(ph-phb)))+gk*1.8*(.5+.5*Math.cos(TAU*(ph-.62))))+.2*hh*lc.cr*lc.w+lc.dr*lc.w;
  G.rotation.x+=(P.bob*hh/len)*kk*Math.sin(TAU*2*(ph-phb-lc.lp*.5))*2*wk+.07*gk*kk*Math.sin(TAU*(ph-.3))+cl(lc.acc*.025,-.05,.05)*lc.w+.04*lc.cr*lc.w;
  let sk=0;for(let j=0;j<R.feet.length;j++){const f=R.feet[j],L=lc.f[j];if(!f.hind&&!L.sw)sk+=_lScap(P,L,lc,f.len*s,kk)*.5}G.position.y-=sk;
  const sw=Math.cos(TAU*(ph-lo))*(1-lc.tk*.6)*(1-gk*.7);G.rotation.z-=P.roll*kk*sw;
  const sx=-P.sway*hh*kk*sw;G.position.x+=cy*sx;G.position.z-=sy*sx;
  /* the trunk bent into the turn and with the stride, a share per bone */
  if(R.sp.length){R.sp[0].parent.updateWorldMatrix(true,false);_lU.set(0,1,0).transformDirection(G.matrixWorld);
    const n=R.sp.length,b=(cl(a.w*.22,-.22,.22)+P.flex*kk*wk*Math.sin(TAU*(ph-lo+.25)))*lc.w/n;
    /* and at the gallop flexed and stretched along the back: gathered as the hind feet reach under, open in the flight */
    const fx=(P.gflex||0)*gk*kk*Math.sin(TAU*(ph-.2))/n;_lL.set(1,0,0).transformDirection(G.matrixWorld);
    for(const x of R.sp){_lAx(x,_lU,b,R);if(fx)_lAx(x,_lL,fx,R)}}}
/* each foot's place in the stride: the walk's lateral sequence (the fore a limb phase behind its hind, the right half a stride
   behind the left), drawn to the trot's diagonals by lc.lp, and at the gallop the hind pair then the fore pair, a tenth of a
   stride apart — the fore lead on the hind lead's side (transverse: zebra, buffalo) or across from it (rotary: lion, giraffe) */
function _lOff(P,lc,f){const w=(f.hind?0:lc.lp)+(f.side>0?0:.5);if(!lc.gk)return w;
  const g=f.hind?(f.side>0?0:.1):(f.side>0)===!P.rot?.5:.6;return w+(g-w)*lc.gk}
const _lScap=(P,L,lc,ln,kk)=>P.scap*ln*kk*Math.sin(Math.PI*cl(L.q/Math.max(.1,lc.d),0,1))*(1+lc.cr);
/* one foot, in the planting pass (which leaves the leg to it): T (world) drawn toward the stepped foot, and the leg bent to it
   as three segments: the lower leg (the cannon, or the elephant's foot) kept at its standing slope turned with the leg's
   sweep (most of it in front, where the carpus stays locked; half behind, the hock parallel to the hip), folded in swing; the knee solved to the joint above it; the hoof held at its standing angle
   through the stance so the sole stays flat, flipped at lift-off. The shoulder rides up over a foreleg in stance */
function locoFoot(a,D,f,T){const lc=D.lc,P=LOCO[a.k],R=D.rig,j=R.feet.indexOf(f),L=lc.f[j],s=a.s,w=lc.w;
  const ln=f.len*s,pr=.05*D.C.len*s,h0=f.h0*s,kk=w*cl(Math.max(a.v,Math.abs(a.w)*.35*D.C.len*s)/a.sp.walk,.4,1.2);
  if(L.sw){/* up before it goes forward, over the spot before it comes down */
    const u=L.u,ue=cl((u-.1)/.78,0,1),e=ue*ue*(3-2*ue),gA=gSd(L.A.x,L.A.z,pr),gB=gSd(L.B.x,L.B.z,pr);
    _lT.set(L.A.x+(L.B.x-L.A.x)*e,gA+(gB-gA)*e+h0+P.lift*ln*(1+lc.cr*.4)*(.75+.25*Math.min(1.6,a.v/a.sp.walk))*Math.sin(Math.PI*Math.pow(u,.8))+.025*ln*kk*(1-ss(0,.35,u)),L.A.z+(L.B.z-L.A.z)*e)}
  /* late in stance the heel peels off the ground, the toe last (and the lower leg starts to fold, below) */
  const pk=L.sw?0:ss(.7,1,L.q/Math.max(.1,lc.d))*kk*(a.v>.12*s?1:0);
  if(!L.sw)_lT.set(L.P.x,gSd(L.P.x,L.P.z,pr)+h0+.025*ln*pk,L.P.z);
  if(!(f.wl))f.wl=new V3();f.wl.copy(_lT);f.wlF=_lFr;
  _lT.applyMatrix4(W.matrixWorld);T.lerp(_lT,w);
  /* the hand-over to the planting pass as the walk fades: the foot held where it stands */
  if(w<.5&&!L.sw&&!f.on){f.on=1;f.lw=1;f.re=0;f.L.copy(f.wl)}
  const G=D.G,C=f.ch[f.k+1];_lL.set(1,0,0).transformDirection(G.matrixWorld);f.A.updateMatrixWorld(true);
  const u=L.u,fo=(L.sw?Math.pow(Math.sin(Math.PI*Math.min(1,(u+.1)*1.05)),1.2):.3*pk)*(f.hind?P.fold[1]:P.fold[0])*(1+lc.cr*.3+lc.gk*.3),
    fl=(L.sw?Math.sin(Math.PI*Math.min(1,(u+.12)*1.55)):.5*pk)*P.flip*(f.hind?.6:1);
  /* the lower leg's direction: its standing slope, turned by half the angle the leg has swept from standing, and the fold */
  _kwp(f.A,_lA);_lD.copy(f.lr).transformDirection(G.matrixWorld);_lV.subVectors(T,_lA);
  const sw=Math.atan2(_lL.dot(_lX.crossVectors(_lD,_lV)),_lD.dot(_lV)-_lL.dot(_lD)*_lL.dot(_lV));
  _kwp(C,_lS);_kwp(f.F,_lV);const lc2=_lS.distanceTo(_lV);
  if(f.hind&&P.fold[1]<0)_lHock(f,G,R,T,lc2);else _lD.copy(f.cd).transformDirection(G.matrixWorld).applyAxisAngle(_lL,sw*(f.hind?.5:.85)+fo);
  _kwp(C,_lS);_lV.sub(_lS).normalize();_lD.lerp(_lV,1-w).normalize();
  _lH.copy(T).addScaledVector(_lD,-lc2);
  /* the shoulder over a foreleg in stance stays up as the trunk sinks between the forelegs (locoBody), so the blade rides
     above the back; a leg too short for its foot is helped by the joint sliding toward it (the scapula's glide, a little at
     the hip) */
  _lU.set(0,!f.hind&&!L.sw&&P.scap?_lScap(P,L,lc,ln,kk):0,0);
  _kwp(f.B,_lS);const l1=_lA.distanceTo(_lS),l2=_lS.distanceTo(_kwp(C,_lT));_lA.add(_lU);
  const dd=_lA.distanceTo(_lH),mx=(l1+l2)*.985;
  if(dd>mx){_lT.subVectors(_lH,_lA).normalize();_lU.addScaledVector(_lT,Math.min(dd-mx,(f.hind?.07:.14)*ln*w))}
  if(_lU.lengthSq()>1e-10){_kwq(f.A.parent,_lp);_lU.applyQuaternion(_lp.invert());f.A.parent.matrixWorld.decompose(_lS,_lw,_lA);_lU.divide(_lA);
    _kSave(R,f.A);f.A.position.add(_lU);f.A.updateMatrixWorld(true)}
  _lK.A=f.A;_lK.B=f.B;_lK.F=C;_kIk(R,_lK,_lH);f.A.updateMatrixWorld(true);
  _kwp(C,_lS);_kwp(f.F,_lV);_lV.sub(_lS).normalize();_lQ.setFromUnitVectors(_lV,_lD);_lTurn(R,C,_lQ);C.updateMatrixWorld(true);
  /* the hoof: its standing angle to the body, flipped by fl, as much as the walk has the leg */
  _kwq(G,_lp);_lw.copy(_lp).multiply(f.qF);_lQ.setFromAxisAngle(_lL,fl);_lw.premultiply(_lQ);
  _kwq(f.F.parent,_lp);_lp.invert().multiply(_lw);_kSave(R,f.F);f.F.quaternion.slerp(_lp,w);
  /* the elephant's soles spread as they take the weight, and come back */
  if(P.pad&&!L.sw&&L.td<.6){const c=P.pad*w*Math.sin(Math.PI*Math.min(1,L.td/.6))*Math.exp(-L.td*3);f.F.scale.set(1+c*.6,1-c,1+c*.6)}}
/* a hind leg with a hock: the cannon's slope is the one that, with the stifle bent forward between hip and hock, keeps the
   tibia sloping back as it stands, turned a little with the leg's sweep (the stifle and hock flex together, so the hock
   never comes ahead of the stifle); solved in the body's upright plane through the hip. Leaves the cannon's direction in _lD */
function _lHock(f,G,R,T,l3){_lU.set(0,1,0).transformDirection(G.matrixWorld);_lN.set(0,0,R.fw).transformDirection(G.matrixWorld);
  _kwp(f.B,_lB);const l1=_lA.distanceTo(_lB),l2=_lB.distanceTo(_lS);
  _lV.subVectors(T,_lA);const ty=_lV.dot(_lU),tz=_lV.dot(_lN),pt=f.tb+.5*(Math.atan2(tz,-ty)-Math.atan2(f.lr.z*R.fw,-f.lr.y));
  let th=Math.atan2(f.cd.z*R.fw,-f.cd.y);
  for(let i=0;i<6;i++){const hy=ty+l3*Math.cos(th),hz=tz-l3*Math.sin(th),d0=Math.max(1e-6,Math.hypot(hy,hz)),
      d=cl(d0,Math.abs(l1-l2)+1e-4,(l1+l2)*.999),ny=hy/d0,nz=hz/d0,e=(l1*l1-l2*l2+d*d)/(2*d),g=Math.sqrt(Math.max(0,l1*l1-e*e)),
      ky=e*ny+g*nz,kz=e*nz-g*ny;
    th=cl(th+(Math.atan2(hz-kz,ky-hy)-pt),-.9,.6)}
  _lD.copy(_lU).multiplyScalar(-Math.cos(th)).addScaledVector(_lN,Math.sin(th)).addScaledVector(_lL,f.cd.x).normalize()}
/* after the head is turned: the neck's nod, the tail's swing, the ears */
function locoHead(a,D,dt){const lc=D.lc,P=LOCO[a.k],R=D.rig;if(!lc||!lc.w||!P)return;
  const ph=lc.ph,kk=lc.w*cl(Math.max(a.v,Math.abs(a.w)*.35*D.C.len*a.s)/a.sp.walk,.25,1.3),G=D.G;
  _lL.set(1,0,0).transformDirection(G.matrixWorld);_lU.set(0,1,0).transformDirection(G.matrixWorld);
  if(R.nk&&R.dk<.02){const n=R.nk.length,nod=P.nod*kk*(Math.cos(TAU*2*(ph-lc.lp-lc.d*.5))*(1-lc.tk*.5)*(1-lc.gk)+1.4*lc.gk*Math.cos(TAU*(ph-.45)))+.12*lc.cr*lc.w;let sm=0;
    const wt=i=>P.pump*(n-i)+(1-P.pump)*(i+1);for(let i=0;i<n;i++)sm+=wt(i);
    for(let i=0;i<n;i++)_lAx(R.nk[i],_lL,nod*wt(i)/sm,R)}
  if(R.tl&&R.tl.length){const n=R.tl.length,yi=-cl(a.w*.25,-.3,.3)*lc.w;
    for(let i=0;i<n;i++){const b=R.tl[i],sh=(i+1)/n;
      _lAx(b,_lU,(P.tail*kk*Math.sin(TAU*(ph-.15)-i*.6)+yi)*sh/n*2,R)}}
  if(R.ears)for(const e of R.ears){const sd=e.position.x>0?1:-1;
    _lAx(e,_lU,sd*kk*(.06*Math.sin(TAU*2*ph)+.1*Math.pow(Math.max(0,Math.sin(ph*TAU+(sd>0?0:1.4))),4)),R)}}

/* ---------- the male's mane: locks of hair in the wind ----------
   The model's mane is a sculpted volume in its skin; over it grow some two thousand locks of hair (a thousand on a phone),
   each a tapered card of strands rooted on the mane where the skin is the mane's dark hair, never on the face or the body.
   Each lock is a short chain of points stepped every frame (its cards are laid out from them on the GPU): the root rides the skinned surface (the head, the neck, the
   breath, a turn or a roar), the rest hangs under gravity, springs back towards the way the hair lies (off the skin at the root, falling below), and is dragged by
   the air: the same wind and the same gusts that run through the grass, read at the lock, with a ripple of its own, and the
   wind of his own pace. So the tips swing and cross each other while the roots stay put. Nothing of the skin moves. */
const _mjh=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function _mjn(x,y){const i=Math.floor(x),j=Math.floor(y);let fx=x-i,fy=y-j;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const a=_mjh(i,j),b=_mjh(i+1,j),c=_mjh(i,j+1),d=_mjh(i+1,j+1),u=a+(b-a)*fx;return u+(c+(d-c)*fx-u)*fy}
/* the grass's gust (30-grass.js) at island x, z: about 0 in a lull to 1.6 at a gust front's height */
const windGust=(x,z)=>_mjn(x*.09-WIND.x*WIND.gt*.9,z*.09-WIND.z*WIND.gt*.9)*1.25+_mjn(x*.31+WIND.x*WIND.gt*.4,z*.31+WIND.z*WIND.gt*.4)*.35;
/* each vertex's coat colour, read off the model's own map (one point per vertex drawn into a small target, a few mips down so
   a lock's dark and light strands average out): the mane is the dark brown hair, the face and the body the tawny coat */
function maneCol(o){const T3=MD.T3,g=o.geometry;if(g.userData.mnCol)return g.userData.mnCol;const n=g.attributes.position.count,Wd=256,H=Math.ceil(n/Wd),map=o.material.map;
  const out=new Uint8Array(Wd*H*4);if(!map||!g.attributes.uv)return g.userData.mnCol=out;
  const rt=new T3.WebGLRenderTarget(Wd,H),bg=new T3.BufferGeometry();bg.setAttribute("position",new T3.BufferAttribute(new Float32Array(n*3),3));bg.setAttribute("uv",g.attributes.uv);
  const m=new T3.RawShaderMaterial({glslVersion:T3.GLSL3,uniforms:{map:{value:map},uW:{value:new T3.Vector2(Wd,H)}},depthTest:false,depthWrite:false,
    vertexShader:"in vec3 position;in vec2 uv;uniform vec2 uW;out vec2 vUv;void main(){float i=float(gl_VertexID);vec2 px=vec2(mod(i,uW.x),floor(i/uW.x))+.5;gl_Position=vec4(px/uW*2.-1.,0.,1.);gl_PointSize=1.;vUv=uv;}",
    fragmentShader:"precision highp float;uniform sampler2D map;in vec2 vUv;out vec4 oc;void main(){oc=textureLod(map,vUv,3.);}"});
  const sc=new T3.Scene(),pt=new T3.Points(bg,m);pt.frustumCulled=false;sc.add(pt);const cam=new T3.Camera(),prev=Cn.getRenderTarget();
  Cn.setRenderTarget(rt);Cn.render(sc,cam);Cn.readRenderTargetPixels(rt,0,0,Wd,H,out);Cn.setRenderTarget(prev);rt.dispose();bg.dispose();m.dispose();
  return g.userData.mnCol=out}
/* where the locks grow, from the rest pose: about the neck from the withers to the head bone, the mane's dark hair only (the
   face, the legs and the body behind the shoulders bare), spread evenly (a lock per few centimetres, picked by weight so the
   thick of the mane gets the most); each with its skin binding, its normal, its coat colour and its length (longer out from
   the neck and down the chest) */
function _mnPrep(o){const g=o.geometry,P=g.attributes.position,Nr=g.attributes.normal,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,B=o.skeleton.bones,BI=o.skeleton.boneInverses;
  const bp=n=>{const i=B.findIndex(b=>b.name===n);return i<0?null:new V3().setFromMatrixPosition(BI[i].clone().invert())};
  const A=bp("tripoHead_0"),Bn=bp("tripoHead_1"),C=bp("tripoHead_3");if(!A||!Bn||!C||!Nr||!SI)return null;
  const still=new Set(B.map((b,i)=>/Limb_[1-9]|^tripo1_|Tail|bone_28|bone_30|Spine_0|Root/.test(b.name)?i:-1).filter(i=>i>=0));
  const segs=[[A,Bn],[Bn,C]],ax=new V3().subVectors(C,Bn).normalize(),bk=new V3().subVectors(A,Bn).normalize(),bm=o.bindMatrix,nm=new T.M4().copy(bm),c=maneCol(o);
  const p=new V3(),nose=C.clone(),hb=B.findIndex(b=>b.name==="tripoHead_3");
  for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(bm);if(_v.subVectors(p,C).dot(ax)>_v2.subVectors(nose,C).dot(ax)&&Math.abs(p.x-C.x)<.12)nose.copy(p)}
  const FA=new V3().subVectors(nose,C);return{P,Nr,SI,SW,A,Bn,C,still,segs,ax,bk,bm,nm,c,nose,hb,FA,FL:FA.lengthSq()}}
/* how much of the mane a rest-pose point p (vertex i) is: 0 on the face, the legs and the body behind the shoulders */
function _mnW(X,i,p){let sw=0;for(let k=0;k<4;k++)if(X.still.has(X.SI.getComponent(i,k)))sw+=X.SW.getComponent(i,k);if(sw>.3)return null;
  let bd=1e9;const q=_mzQ;
  for(const[a,b]of X.segs){q.subVectors(b,a);const l=q.length(),u=cl(q.dot(_v.subVectors(p,a))/(l*l),a===X.A?-.6:0,1);const d=p.distanceTo(_v2.copy(a).addScaledVector(q,u));if(d<bd)bd=d}
  const back=_v.subVectors(p,X.A).dot(X.bk),fr=_v.subVectors(p,X.C).dot(X.ax);
  /* nothing on the face: ahead of the head bone, within some 24 cm of the line to the nose (the brow, the eyes, the cheeks, the
     muzzle and the chin), but for the ring behind the cheeks and under the ears, where the ruff grows thick over the light fur */
  const tq=_v.subVectors(p,X.C).dot(X.FA)/X.FL,fd=p.distanceTo(_v2.copy(X.C).addScaledVector(X.FA,cl(tq,0,1))),ck=(1-ss(.3,.5,tq))*ss(.125,.16,fd);
  if(tq>-.05&&fd<.24&&ck<.5)return null;
  /* the golden hair of the crown and the neck too, but round the face only the ruff: no lock on the muzzle, the cheeks or
     the brow. Behind the cheeks the ruff grows over the light fur as well (it is blond there), so no coat shows between it
     and the ears */
  const nf=ss(-.16,-.04,fr),lo=30+12*(1-nf),hi=62+20*(1-nf),rb=Math.max(ss(-.28,-.16,fr)*(1-ss(-.07,-.01,fr))*ss(.1,.16,bd),ck);
  const w=(1-ss(.05,.3,back))*(1-ss(-.06,.04,fr)*(1-ss(.17,.27,bd))*(1-ck))*Math.max(1-ss(lo,hi,X.c[i*4]),.9*rb)*(1-sw/.3)*ss(.06,.14,bd);
  return{w,bd,fr,ck}}
/* as a lion's mane is: a blond ring framing the face, the crown golden and swept back between the ears, the throat and the
   chest cream, the neck and the shoulders behind the ring dark brown to near black, the two streaked into each other; each
   lock dark at the root and paler to the tip. In the model's rest pose (the face at the front, about +1 in z, the withers at
   0). j: the streaks' jitter, -.5..5. Root and tip, sRGB */
const _mnZ={bl:[[.6,.44,.24],[.92,.78,.52]],cr:[[.55,.39,.2],[.86,.68,.4]],cm:[[.72,.6,.42],[.95,.88,.7]],dk:[[.055,.035,.024],[.27,.17,.095]]};
function _mnZone(X,p,j){const dy=p.y-X.C.y,ring=ss(.66,.8,p.z),crown=ss(.03,.12,dy)*ss(.5,.65,p.z),
    dk=cl(((ss(.8,.55,p.z)+.6*ss(-.5,-.7,dy)*ss(.78,.58,p.z))*(1-.6*crown)*(1-.7*ring)-.5+j*.7)*2.4+.5,0,1),cm=ss(-.2,-.42,dy)*ss(.58,.74,p.z)*(1-dk);
  const m=(a,b,t)=>a.map((x,c)=>x+(b[c]-x)*t),zc=k=>{let c=m(_mnZ.bl[k],_mnZ.cr[k],crown);c=m(c,_mnZ.cm[k],cm);return m(c,_mnZ.dk[k],dk)};
  return{r:zc(0),t:zc(1),dk,ring,crown,dy}}
const _mzQ=new V3(),_mnLin=v=>Math.pow(v,2.2);
/* where the locks grow, from the rest pose: about the neck from the withers to the head bone, the mane's dark hair only (the
   face, the legs and the body behind the shoulders bare), spread evenly (a lock per few centimetres, picked by weight so the
   thick of the mane gets the most); each with its skin binding, its normal, its colour and its length (longer out from
   the neck and down the chest) */
function maneRoots(o,N){const X=_mnPrep(o);if(!X)return[];const{P,Nr,SI,SW,C,bk,bm,nm,c,nose}=X,p=new V3(),n=new V3(),cand=[];
  maneRoots.face={C:C.clone(),N:nose,hb:X.hb};
  let s=1;const rnd1=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(bm);const e=_mnW(X,i,p);if(!e)continue;const w=e.w;
    if(w>.2)cand.push({i,w,k:Math.pow(rnd1(),1/w),bd:e.bd,fr:e.fr,ck:e.ck})}
  cand.sort((x,y)=>y.k-x.k);
  /* an even spread: no two roots within sp of each other (a grid of that size), sp shrunk until there are enough */
  let out=[];for(let sp=.05;sp>.008&&out.length<N;sp*=.85){out=[];const G=new Set(),key=(x,y,z)=>x+","+y+","+z;
    for(const e of cand){if(out.length>=N)break;p.fromBufferAttribute(P,e.i).applyMatrix4(bm);const x=Math.floor(p.x/sp),y=Math.floor(p.y/sp),z=Math.floor(p.z/sp);
      let hit=false;for(let dx=-1;dx<2&&!hit;dx++)for(let dy=-1;dy<2&&!hit;dy++)for(let dz=-1;dz<2&&!hit;dz++)if(G.has(key(x+dx,y+dy,z+dz)))hit=true;
      if(hit)continue;G.add(key(x,y,z));out.push(e)}}
  return out.map(e=>{const i=e.i;p.fromBufferAttribute(P,i).applyMatrix4(bm);n.fromBufferAttribute(Nr,i).transformDirection(nm);
    const Zn=_mnZone(X,p,rnd1()-.5),{dk,ring,crown}=Zn;
    const vr_=.93+.14*rnd1(),tx=[0,1,2].map(k=>c[i*4+k]/255),cr=Zn.r.map((v,k)=>_mnLin(v*vr_)*.9+tx[k]*.1*(.6+.4*dk)),ct=Zn.t.map(v=>_mnLin(Math.min(1,v*vr_)));
    /* the hair leaves the skin at a low angle, away from the face and back along the neck, and then falls: its weight takes
       it down over the neck, the shoulders and the chest (h, the way it hangs, before gravity's own down is added in
       maneStep), the ring round the face lifting a little before it falls, so the face stays framed and the mane drapes */
    const fa=new V3().subVectors(nose,C),tq=cl(_v.subVectors(p,C).dot(fa)/fa.lengthSq(),-.8,1),out=new V3().subVectors(p,fa.multiplyScalar(tq).add(C)).normalize();
    const d=new V3().copy(out).multiplyScalar((.42+.22*ring+.2*e.ck)*(1-.5*crown)).addScaledVector(n,.16+.08*ring).add(_v2.set(0,-.55+.25*ring+.2*crown,0)).addScaledVector(bk,(.5+.45*crown)*(1-.5*e.ck)).normalize();
    const h=new V3().copy(out).multiplyScalar(.3+.15*ring).addScaledVector(n,.18).addScaledVector(bk,.3+.9*crown);
    const chest=ss(.85,.6,p.y)*ss(.2,.5,p.z),len=(.11+.11*ss(.12,.3,e.bd)+.15*chest+.05*e.ck)*(1+.45*dk)*(1-.4*crown)*(.75+.5*rnd1())*(1-.3*ss(-.16,-.02,e.fr)*(1-e.ck));
    return{p:p.clone(),n:n.clone(),d:d.multiplyScalar(len),h,si:[0,1,2,3].map(k=>SI.getComponent(i,k)),sw:[0,1,2,3].map(k=>SW.getComponent(i,k)),
      cr,ct,dk,v:Math.floor(rnd1()*8),ph:rnd1()*6.2832,f:.8+.4*rnd1()}})}
/* the coat under the hair takes the mane's colours as well (each LOD's own vertices), so where the strands part it is the dark
   of the neck or the cream of the chest that shows, not the model's one brown: aMz, the zone's root colour (linear) and how
   much of the mane the vertex is */
function maneTint(o){const g=o.geometry;if(g.attributes.aMz)return true;const X=_mnPrep(o);if(!X)return false;const P=X.P,n=P.count,a=new Float32Array(n*4),p=new V3();for(let i=0;i<n;i++)a[i*4+3]=1;
  for(let i=0;i<n;i++){p.fromBufferAttribute(P,i).applyMatrix4(X.bm);const e=_mnW(X,i,p);if(!e||e.w<.05)continue;
    const Zn=_mnZone(X,p,_mjh(p.x*31,p.z*31+p.y*17)-.5),m=(Zn.r.map((v,k)=>v*.55+Zn.t[k]*.45));
    a[i*4]=_mnLin(m[0]);a[i*4+1]=_mnLin(m[1]);a[i*4+2]=_mnLin(m[2]);a[i*4+3]=1-ss(.05,.5,e.w)*(1-.4*e.ck)}
  g.setAttribute("aMz",new T.BA(a,4));return true}
/* the strands on a card: eight kinds side by side in one texture, each thirty fine hairs of uneven length and weight, apart (fainter and a little shorter towards the card's sides, so no card has an edge), width and
   shade drawn root (top) to tip, near parallel, drawing a little together towards the tips, each starting a little lower than the next (so the card has no top edge) and fading in over its first third and out over their last two thirds, so the tips are wisps, (the coat under the hair is the mane's colour, so no broad strands are
   needed to fill the card at the root, and none ends half way down as an edge); white for the vertex colour to tint */
let _mnTex=null;
function maneTex(){if(_mnTex)return _mnTex;const T3=MD.T3,W2=512,H2=1024,cv=document.createElement("canvas");cv.width=W2;cv.height=H2;const x=cv.getContext("2d");
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;x.lineCap="round";
  for(let v=0;v<8;v++){const x0=v*64,cl2=[x0+14+r()*36,x0+14+r()*36];
    for(let k=0;k<30;k++){const cx=x0+32+(r()+r()-1)*29,ed=ss(0,.45,Math.min(cx-x0,x0+64-cx)/32),L=H2*(.45+.54*r())*(.86+.14*ed),w0=.9+r()*1.3,g=cl2[k&1],pull=.03+.12*r(),b=Math.round(k%7===6?80+r()*40:140+r()*115),wv=(r()-.5)*9,ph=r()*6,a0=.55+.45*r(),y0=H2*.22*r()*r();
      let px=cx,py=y0;const st=36;
      for(let j=1;j<=st;j++){const t=j/st,y=y0+t*(L-y0),xx=cx+(g-cx)*pull*Math.pow(t,1.6)+Math.sin(t*4+ph)*wv,w=w0*(1-t*.85),al=a0*(1-ss(.35,1,t))*ss(0,.3,t)*(.45+.55*ed);
        x.strokeStyle=`rgba(${b},${b},${b},${al.toFixed(3)})`;x.lineWidth=w;x.beginPath();x.moveTo(px,py);x.lineTo(xx,y);x.stroke();px=xx;py=y}}}
  const t=new T3.CanvasTexture(cv);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T3.ClampToEdgeWrapping;return _mnTex=t}
/* the strands are laid out on the GPU from their lock's points (uP: a row per lock, its points then the skin's normal there and
   the lock's width): a lock is a guide for a few thin strand cards (aO: each its own offset across the lock and off the skin,
   and its share of the lock's length), which grow from about the lock's root (spread along the skin, off it only further out, so no strand starts in the air)
   and draw together towards the tip, some locks more than others, so the hair
   clumps; each a narrow ribbon turned to the eye (a little towards the skin's normal so it never goes edge-on), its root a
   centimetre into the mane, narrowing to the tip and gently waved. The strand's normal is half the skin's and half the way
   across it towards the sun (uLd), so a lock off the far side of the ruff, against the face, isn't a dark cut.
   Hair light: the coat's lambert, darker deep in the mane (the roots), two highlights along the strand (Kajiya-Kay), a
   bright narrow one and a broad one in the hair's colour, both only where the sun reaches (the diffuse share of the sun,
   shadow and all), and the sun through the tips when it is behind them */
function maneHairMat(U){const T3=MD.T3,mt=new T3.MeshStandardMaterial({map:maneTex(),vertexColors:true,roughness:.85,metalness:0,side:T3.DoubleSide,alphaTest:MSAA>0?.12:.4,alphaToCoverage:MSAA>0});
  mt.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform highp sampler2D uP;uniform vec3 uCm,uLd;uniform float uK;attribute vec3 aJI,aO;varying vec3 vTv;varying float vT;")
      .replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        int j_=int(aJI.x+.5),i_=int(aJI.y+.5),K_=int(uK+.5);
        vec3 hP=texelFetch(uP,ivec2(i_,j_),0).xyz,pa_=texelFetch(uP,ivec2(max(i_-1,0),j_),0).xyz,pb_=texelFetch(uP,ivec2(min(i_+1,K_),j_),0).xyz;
        vec3 r0_=texelFetch(uP,ivec2(0,j_),0).xyz,r1_=texelFetch(uP,ivec2(1,j_),0).xyz;
        vec4 nw_=texelFetch(uP,ivec2(K_+1,j_),0);vec3 nn_=nw_.xyz;float t_=float(i_)/float(K_);vT=t_;
        vec3 T_=normalize(pb_-pa_+nn_*1e-5),B_=normalize(cross(normalize(r1_-r0_+nn_*1e-5),nn_)+nn_*1e-4);
        float h_=fract(sin(float(j_)*12.9898+aJI.z*78.233)*43758.5453),g_=fract(sin(float(j_)*39.346)*43758.5453);
        hP=r0_+(hP-r0_)*aO.z+(B_*aO.x*(.5+.5*smoothstep(0.,.3,t_))+nn_*aO.y*smoothstep(0.,.4,t_))*(1.-(.45+.4*g_)*pow(t_,1.3));
        vec3 S_=normalize(cross(T_,normalize(normalize(uCm-hP)*.75+nn_*.25)));
        hP+=S_*sin(t_*4.+h_*6.28)*.006*t_+cross(T_,S_)*sin(t_*3.+h_*4.)*.004*t_;
        if(i_==0)hP-=nn_*.02;hP+=S_*position.x*nw_.w*(1.-.5*t_)*.27;
        vec3 k_=uLd-dot(uLd,T_)*T_;objectNormal=normalize(nn_+normalize(k_+nn_*1e-4));vTv=(modelViewMatrix*vec4(T_,0.)).xyz;`)
      .replace("#include <begin_vertex>","vec3 transformed=hP;");
    sh.fragmentShader=softShadow(sh.fragmentShader).replace("#include <common>","#include <common>\nvarying vec3 vTv;varying float vT;")
      /* the strands thin out in the mip chain: their coverage is held up as the texels per pixel grow */
      .replace("#include <alphatest_fragment>","{vec2 du_=fwidth(vMapUv*vec2(512.,1024.));diffuseColor.a=min(1.,diffuseColor.a*clamp(.7+.3*max(du_.x,du_.y),1.,1.5));}\n#include <alphatest_fragment>")
      .replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb*=mix(.48,1.,smoothstep(0.,.5,vT));")
      .replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\n"+
      "{vec3 Tn=normalize(vTv),Vv=normalize(vViewPosition),Ld=directionalLights[0].direction,Lc=directionalLights[0].color,Hh=normalize(Ld+Vv);"+
      "float sh_=clamp(dot(reflectedLight.directDiffuse,vec3(1.))*3.14159/max(dot(diffuseColor.rgb*Lc,vec3(1.)),1e-4),0.,1.);"+
      /* hair lets light through: a lock in the body's shadow (the coarse shadow proxy's, by the ears) keeps part of the sun */
      "reflectedLight.directDiffuse+=diffuseColor.rgb*Lc*(1.-sh_)*.12;"+
      "float t1=dot(normalize(Tn-normal*.08),Hh),t2=dot(normalize(Tn+normal*.25),Hh);"+
      "reflectedLight.directSpecular+=Lc*sh_*(pow(sqrt(max(0.,1.-t1*t1)),110.)*.11+pow(sqrt(max(0.,1.-t2*t2)),20.)*.26*diffuseColor.rgb);"+
      "reflectedLight.directDiffuse+=diffuseColor.rgb*Lc*sh_*pow(max(0.,dot(-Vv,Ld)),3.)*.55*vT;}\n#endif")};
  mt.customProgramCacheKey=()=>"serMane4"+(MSAA>0?"c":"");return mt}
/* the coat's outline sheen ruffles in a gust too, for both lions: a little brighter where a band of the wind's stir crosses the
   fur, nothing in a calm */
function furMat(mt,U,tn){const ob=mt.onBeforeCompile,ck=mt.customProgramCacheKey;
  mt.onBeforeCompile=(sh,r)=>{ob(sh,r);Object.assign(sh.uniforms,U);
    /* aMz.w is 1 less the mane's share: a geometry without it (all 0, 0, 0, 1) keeps its own colour */
    if(tn&&!sh.vertexShader.includes("aMz")){sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aMz;varying vec4 vMz;").replace("#include <begin_vertex>","#include <begin_vertex>\nvMz=aMz;");
      sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec4 vMz;").replace("#include <map_fragment>","#include <map_fragment>\n"+
        "{float l_=dot(diffuseColor.rgb,vec3(.3,.59,.11)),z_=dot(vMz.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vMz.rgb*clamp(sqrt(l_/max(z_,.004)),.6,1.4),.9*(1.-vMz.w));}")}
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform vec2 uFr;")
      .replace("pow(1.-nv,3.)*.06","pow(1.-nv,3.)*.06*(1.+uFr.x*(.5+.5*sin(dot(vWw,vec3(2.9,2.1,2.5))-uFr.y)))")};
  mt.customProgramCacheKey=()=>ck()+"fur"+(tn?"t":"");mt.needsUpdate=true}
/* the locks at each level: all of them on the full body, half on LOD1, a third on the phone level, none further out; the
   locks are in random order, so each share is spread over the whole mane. K: points per lock after the root; C: strands per lock */
const MANE_N=MOB?1000:1800,MANE_K=4,MANE_C=MOB?4:5,MANE_LV=[1,.5,.34,0];
function maneHair(D){const o=D.L.LOD0;if(!o)return null;const R=maneRoots(o,MANE_N);if(!R.length)return null;
  const T3=MD.T3,n=R.length,K=MANE_K,Cc=MANE_C,vr=2*(K+1),nv=n*Cc*vr,g=new T.BG();
  const pos=new Float32Array(nv*3),ji=new Float32Array(nv*3),col=new Float32Array(nv*3),uv=new Float32Array(nv*2),ao=new Float32Array(nv*3);
  /* the strands of a lock: one down its middle at its full length, the rest spread across it and off the skin, shorter; the
     deeper a strand lies the darker its root (the hair over it shades it) */
  let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647,sp=MOB?.022:.02;
  for(let j=0;j<n;j++){const L=R[j];for(let c=0;c<Cc;c++){const vv=(L.v+c*3)%8,ox=c?(r()-.5)*2*sp:0,oy=c?r()*sp*.5:sp*.2,lf=c?.62+.4*r():.92+.08*r(),
      dp=oy/(sp*.5),br=.92+.16*r();
    for(let i=0;i<=K;i++){const t=i/K,f=Math.pow(t,.8),sh=br*(.62+.38*dp+(1-.62-.38*dp)*t);
    for(let e=0;e<2;e++){const q=(j*Cc+c)*vr+i*2+e;pos[q*3]=e?1:-1;ji[q*3]=j;ji[q*3+1]=i;ji[q*3+2]=c;ao[q*3]=ox;ao[q*3+1]=oy;ao[q*3+2]=lf;
      for(let ch=0;ch<3;ch++)col[q*3+ch]=(L.cr[ch]+(L.ct[ch]-L.cr[ch])*f)*sh;uv[q*2]=(vv+(e?.94:.06))/8;uv[q*2+1]=1-t*.98}}}}
  const ia=new Uint32Array(n*Cc*K*6);let w=0;for(let j=0;j<n;j++)for(let c=0;c<Cc;c++)for(let i=0;i<K;i++){const a=(j*Cc+c)*vr+i*2;ia.set([a,a+1,a+2,a+1,a+3,a+2],w);w+=6}
  g.setAttribute("aO",new T.BA(ao,3));
  g.setAttribute("position",new T.BA(pos,3));g.setAttribute("aJI",new T.BA(ji,3));g.setAttribute("color",new T.BA(col,3));g.setAttribute("uv",new T.BA(uv,2));
  g.boundingSphere=new T3.Sphere(new V3(),1e4);
  const IX=MANE_LV.map(f=>new T.BA(ia.subarray(0,Math.round(n*f)*Cc*K*6),1));g.setIndex(IX[0]);
  const PT=new Float32Array((K+2)*n*4),tex=new T3.DataTexture(PT,K+2,n,T3.RGBAFormat,T3.FloatType);tex.minFilter=tex.magFilter=T3.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
  const U={uP:{value:tex},uCm:{value:new V3()},uLd:{value:new V3(0,1,0)},uK:{value:K}};
  const m=new T3.Mesh(g,maneHairMat(U));m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.userData.L5=1;W.add(m);onSer(m);
  /* the bones the roots hang on: each frame's skin matrix into island metres, L·bone·S with S = boneInverse·bindMatrix */
  const B=o.skeleton.bones,S=o.skeleton.boneInverses.map(bi=>new T.M4().multiplyMatrices(bi,o.bindMatrix)),F=maneRoots.face,used=[...new Set(R.flatMap(L=>L.si).concat(F.hb>=0?[F.hb]:[]))];
  return{m,g,R,n,K,IX,ix:0,o,B,S,used,F,U,PT,tex,Mb:B.map(()=>new T.M4()),
    P:new Float32Array(n*(K+1)*3),Q:new Float32Array(n*(K+1)*3),ok:new Uint8Array(n)}}
const _mzK=new Float32Array(8),_mzF=new V3(),_mzG=new V3(),_mzL=new T.M4(),_mzW=new T.M4(),_mzA=new V3(),_mzB=new V3(),_mzC=new V3(),_mzE=new V3(),_mzS=new V3(),_mzT=new V3(),_mzN=new V3();
/* a root through its four bones: e 0 the point, 1 a direction (no translation) */
function _skin(H,L,v,e,out){out.set(0,0,0);for(let k=0;k<4;k++){const w=L.sw[k];if(!w)continue;const M=H.Mb[L.si[k]].elements;
  const x=v.x,y=v.y,z=v.z;out.x+=w*(M[0]*x+M[4]*y+M[8]*z+e*M[12]);out.y+=w*(M[1]*x+M[5]*y+M[9]*z+e*M[13]);out.z+=w*(M[2]*x+M[6]*y+M[10]*z+e*M[14])}return out}
function maneStep(Mn,dt,t){const H=Mn.H,a=Mn.a,D=a.md,lvf=MANE_LV[Math.min(D.lv<0?3:D.lv,3)],on=D.G.visible&&lvf>0&&!H.w;H.m.visible=on;if(!on){H.ok.fill(0);return}
  const ix=MANE_LV.indexOf(lvf);if(ix!==H.ix){H.ok.fill(0,Math.round(H.n*MANE_LV[H.ix]));H.ix=ix;H.g.setIndex(H.IX[ix])}
  const n=Math.round(H.n*lvf),K=H.K,R=H.R,P=H.P,Q=H.Q,o=H.o;
  D.G.updateMatrixWorld(true);_mzW.copy(W.matrixWorld).invert();_mzL.multiplyMatrices(_mzW,o.matrixWorld).multiply(o.bindMatrixInverse);
  for(const i of H.used)H.Mb[i].multiplyMatrices(_mzL,H.B[i].matrixWorld).multiply(H.S[i]);
  /* the face, a capsule from the head bone to the nose, wider at the brow: a lock blown forward slides round it, never over it */
  const F=H.F,fo=F.hb>=0,M0=fo?H.Mb[F.hb].elements:null,fc=_mzF.copy(F.C),fn=_mzG.copy(F.N);let fs=1;
  if(fo){fc.applyMatrix4(H.Mb[F.hb]);fn.applyMatrix4(H.Mb[F.hb]);fs=Math.hypot(M0[0],M0[1],M0[2])}
  const fdx=fn.x-fc.x,fdy=fn.y-fc.y,fdz=fn.z-fc.z,fl2=fdx*fdx+fdy*fdy+fdz*fdz||1,fi_=1/Math.sqrt(fl2);
  const cam=W.worldToLocal(_mzE.copy(De.position)),ws=cl(WIND.d,0,1.2),g=windGust(a.x,a.z),wx=WIND.x,wz=WIND.z;
  /* the air: the breeze's speed (m/s) at the lion, more in a gust; his own pace runs against it */
  const U=(.2+3*ws*(.35+.65*g)),vx=Math.sin(a.yaw)*a.v,vz=Math.cos(a.yaw)*a.v,sub=dt>1/40?2:1,h=Math.min(dt,.05)/sub,h2=h*h,
    wf=1.6+1.4*ws,wv0=2.2*_mjn(a.x*.05,a.z*.05),kR=_mzK;for(let i=1;i<=K;i++)kR[i]=1-Math.exp(-h*(11-8*(i-1)/Math.max(1,K-1)));
  /* the sun in island axes, for the cards' normals (maneHairMat); the shadow map still darkens the locks the head shades */
  const sl_=_mzS.copy(st.lightDir||_mzS.set(0,1,0)).transformDirection(_mzW),lx=sl_.x,ly=sl_.y,lz=sl_.z;
  for(let j=0;j<n;j++){const L=R[j],r=_skin(H,L,L.p,1,_mzA),d=_skin(H,L,L.d,0,_mzB),hg=_skin(H,L,L.h,0,_mzC),nn=_skin(H,L,L.n,0,_mzN).normalize(),sl=d.length()/K,b=j*(K+1)*3;
    if(!H.ok[j]||Math.abs(P[b]-r.x)+Math.abs(P[b+2]-r.z)>.6){for(let i=0;i<=K;i++){const q=b+i*3;P[q]=Q[q]=r.x+d.x*i/K;P[q+1]=Q[q+1]=r.y+d.y*i/K;P[q+2]=Q[q+2]=r.z+d.z*i/K}H.ok[j]=1}
    /* the lock's own air, as the grass at its root has it: the grass's sway and its rolling waves (30-grass.js), at the grass's
       pace, run on down the wind across the mane a little faster, so a swell crosses it from the windward side; a slow drift
       across the wind with them. The locks share the beat, a lock's own phase only staggers it a little */
    const dw=r.x*wx+r.z*wz,sw=Math.sin(t*wf-dw*3.5+L.ph*.25),wv=ss(.15,1,Math.sin(dw*.42-t*1.9+wv0)),
      gu=U*(.8+.32*sw+.45*(wv-.3)),fl=U*.16*Math.sin(t*wf*.71-dw*4+L.ph*.3);
    const ax=wx*gu-wz*fl-vx,az=wz*gu+wx*fl-vz,ay=.1*fl;
    d.multiplyScalar(1/(K*sl||1));hg.y-=1;hg.normalize();
    /* a lock rooted inside the face's capsule (the ring behind the cheeks) has it shrunk to its root, so it is not shoved off
       its own root every step */
    let kf=1;if(fo){const tq=cl(((r.x-fc.x)*fdx+(r.y-fc.y)*fdy+(r.z-fc.z)*fdz)/fl2,0,1),rl=Math.hypot(r.x-fc.x-fdx*tq,r.y-fc.y-fdy*tq,r.z-fc.z-fdz*tq),rr=(.2-.06*tq)*fs;if(rl<rr)kf=Math.max(0,rl-.01)/rr}
    for(let s2=0;s2<sub;s2++){P[b]=r.x;P[b+1]=r.y;P[b+2]=r.z;
      for(let i=1;i<=K;i++){const q=b+i*3,p0=q-3;let vx_=(P[q]-Q[q]),vy_=(P[q+1]-Q[q+1]),vz_=(P[q+2]-Q[q+2]);Q[q]=P[q];Q[q+1]=P[q+1];Q[q+2]=P[q+2];
        /* drag towards the air's speed, gravity, and a spring to the way the hair lies off the point before, per second so it
           holds at any frame rate: firm at the root, soft at the tip, which so trails the root's swing */
        const cd=6*h,k=kR[i];
        vx_+=(ax*h-vx_)*cd;vy_+=(ay*h-vy_)*cd-7*h2;vz_+=(az*h-vz_)*cd;
        /* the way the hair lies bends from the root's off the skin to the way it hangs, point by point */
        const c_=.85*Math.pow((i-.5)/K,.8),gx=d.x+(hg.x-d.x)*c_,gy=d.y+(hg.y-d.y)*c_,gz=d.z+(hg.z-d.z)*c_,gl=Math.hypot(gx,gy,gz)||1;
        let tx=P[p0]+gx/gl*sl,ty=P[p0+1]+gy/gl*sl,tz=P[p0+2]+gz/gl*sl;
        if(i>1){const pp=p0-3;tx=.7*tx+.3*(P[p0]+(P[p0]-P[pp]));ty=.7*ty+.3*(P[p0+1]+(P[p0+1]-P[pp+1]));tz=.7*tz+.3*(P[p0+2]+(P[p0+2]-P[pp+2]))}
        let x=P[q]+vx_*.985+(tx-P[q])*k,y=P[q+1]+vy_*.985+(ty-P[q+1])*k,z=P[q+2]+vz_*.985+(tz-P[q+2])*k;
        /* never into the mane it lies on: no point further under the root's skin than a centimetre */
        const u=(x-r.x)*nn.x+(y-r.y)*nn.y+(z-r.z)*nn.z;if(u<-.01){const e=-.01-u;x+=nn.x*e;y+=nn.y*e;z+=nn.z*e}
        if(fo){const tq=cl(((x-fc.x)*fdx+(y-fc.y)*fdy+(z-fc.z)*fdz)/fl2,0,1),cx_=fc.x+fdx*tq,cy_=fc.y+fdy*tq,cz_=fc.z+fdz*tq,rr=(.2-.06*tq)*fs*kf;
          let qx=x-cx_,qy=y-cy_,qz=z-cz_;const ql=Math.hypot(qx,qy,qz);if(ql<rr&&ql>1e-5){x=cx_+qx/ql*rr;y=cy_+qy/ql*rr;z=cz_+qz/ql*rr}
          /* and none further ahead of its own root, along the face, than 3 cm: a wind from behind lifts the mane but never
             pours it over the face (the long locks of the crown would fall over the brow like a fringe) */
          const af=((x-r.x)*fdx+(y-r.y)*fdy+(z-r.z)*fdz)*fi_-.03*fs;if(af>0){x-=fdx*fi_*af;y-=fdy*fi_*af;z-=fdz*fi_*af}}
        const ex=x-P[p0],ey=y-P[p0+1],ez=z-P[p0+2],el=Math.hypot(ex,ey,ez)||1;P[q]=P[p0]+ex/el*sl;P[q+1]=P[p0+1]+ey/el*sl;P[q+2]=P[p0+2]+ez/el*sl}}
    const w0=(MOB?.024:.02)*(.8+.4*L.f),o4=j*(K+2)*4,PT=H.PT;
    for(let i=0;i<=K;i++){const q=b+i*3,u=o4+i*4;PT[u]=P[q];PT[u+1]=P[q+1];PT[u+2]=P[q+2]}
    const u=o4+(K+1)*4;PT[u]=nn.x;PT[u+1]=nn.y;PT[u+2]=nn.z;PT[u+3]=w0}
  H.U.uCm.value.copy(cam);H.U.uLd.value.set(lx,ly,lz);H.tex.needsUpdate=true}
const MANES=[];
function maneAttach(a,mane){const D=a.md,U={uFr:{value:new T.V2()}};
  const Ls=["LOD0","LOD1","LODM"].map(k=>D.L[k]).filter(Boolean),tn=mane&&Ls.every(o=>maneTint(o));
  for(const o of Ls)furMat(o.material,U,tn);
  const Mn={a,U,H:mane?maneHair(D):null};MANES.push(Mn);
  /* a model that lands after the savanna's warm-up (past the build's wait): the hair is shown once its programs are linked */
  if(Mn.H&&window.__serReady){const H=Mn.H,p=warm(H.m);H.w=1;H.m.visible=false;p.then(()=>{H.w=0})}
  /* after the animals' own step (it poses the skeleton this frame), so the roots never trail the skin by a frame */
  if(MANES.length===1)UPD.push((dt,t)=>{for(const M of MANES){const a=M.a,D=a.md;if(!D)continue;
    M.U.uFr.value.set(.7*cl(WIND.d,0,1.2)*ss(.35,1.2,windGust(a.x,a.z)),WIND.gt*2.4);if(M.H&&dt>0)maneStep(M,dt,t);else if(M.H)M.H.m.visible=!M.H.w&&D.G.visible&&MANE_LV[Math.min(D.lv<0?3:D.lv,3)]>0}})}
QX.maneH=()=>MANES.map(M=>M.H);
QX.mane=()=>MANES.map(M=>({sp:M.a.sp,n:M.H?M.H.n:0,ix:M.H?M.H.ix:-1,tris:M.H?M.H.g.index.count/3:0}));

/* ---------------- animals IV: bodies in motion, and what moves them ----------------
   Each animal carries hunger, thirst, fatigue and alertness that rise and fall with what it does. Every half second it
   scores what it could do next (graze, drink, rest, browse, wander, patrol…) by those needs, the hour and its herd, and
   keeps doing it until it is done or something more pressing comes up — a lion walking too close. Walking is a path on
   the walkable grid with the herd kept apart; the gait is a phase clock that lifts each foot in turn and plants it on the
   ground ahead, and the legs reach those feet by two-bone inverse kinematics. Necks are solved by FABRIK toward where the
   mouth has to be: a tuft of grass, the waterline, a leaf; the elephant's trunk is its own chain. */
const SPP={
  elephant:{acc:.7,r:1.35,walk:.8,trot:1.9,stW:1.9,stT:2.6,duty:.7,turn:.55,lift:.26,bob:.03,lie:0,alertD:0,gr:2.1,reach:2.0},
  giraffe:{acc:.85,r:.8,walk:1,trot:2.6,stW:2.7,stT:3.6,duty:.65,turn:.9,lift:.3,bob:.02,lie:0,alertD:12,gr:1.9,reach:2.2,pace:1},
  zebra:{r:.6,walk:1.05,trot:3.1,stW:1.45,stT:2.4,duty:.64,turn:1.6,lift:.14,bob:.022,lie:.5,alertD:14,gr:.95,reach:1.15},
  buffalo:{r:.78,walk:.9,trot:2.5,stW:1.4,stT:2.2,duty:.66,turn:1.1,lift:.13,bob:.02,lie:.58,alertD:12,gr:1.05,reach:1.1},
  lion:{acc:1.3,r:.55,walk:.9,trot:2.3,chase:4,stW:1.25,stT:2,duty:.66,turn:1.6,lift:.1,bob:.012,lie:.4,alertD:0,gr:.8,reach:.95}};

/* limb phases, legs in the order FL, HL, FR, HR: the lateral-sequence walk, the diagonal trot, the near-pace, the transverse
   gallop (hinds a beat apart, then the fores) */
const OFF={walk:[.25,0,.75,.5],trot:[0,.5,.5,0],pace:[.05,0,.55,.5],gal:[.55,0,.65,.1]};
const _offs=[0,0,0,0],_pD=(a,b)=>((b-a)%1+1.5)%1-.5;
const GEO={},SPD={},AG=[];
const HOME={herd:[2,-5,7],buf:[5.5,-2.5,6.5],ele:[-6,4,6],gir:[-10,-4,7],lion:[14.6,2.7,2.2]};
/* each body is meshed four times, all sharing bones and skin weights: at its own cell, with its hair, for close views, at 2.3x (a fifth of
   the triangles) further out, at 3x for the default overview; and at 3.8x, with coarser leg tubes, as the stand-in the shadow
   map and the pond's mirror draw instead of the body itself. The lower legs are rigid tubes in every one of them, so no level
   loses a leg. */
const GEOL={},GEOF={},GEOP={};
/* a species drawn only from its rigged model (def.rig) has its skeleton and no meshes */
function mkGeo(key,def){SPD[key]=def;if(def.rig)return;GEO[key]=buildBody(def.R,def.cell0||def.cell,def.col,{hair:1});GEOL[key]=buildBody(def.R,def.cell*2.3,def.col,{crs:1});
  GEOF[key]=buildBody(def.R,def.cell*3,def.col,{crs:1});GEOP[key]=buildBody(def.R,def.cell*3.8,def.col,{lo:1,crs:1})}
function mkAgent(k,geo,o){const D=SPD[geo],sp=SPP[k],s=o.s||1,P=new Pose(D.R,s);let m,mp;
  /* a model-only body is nothing until its model has landed (56-models.js); its stand-in is hidden, so no dust, print or wet line either */
  if(D.rig){m=new T.Group();mp=new T.Group();mp.visible=false}
  else{m=new T.Mesh(GEO[geo],skinMat(D.pat,P.U,D.zP));if(o.tint)m.material.color.setRGB(...o.tint);m.receiveShadow=true;m.frustumCulled=false;m.userData.L5=1;W.add(m);
  mp=new T.Mesh(GEOP[geo],m.material);mp.customDepthMaterial=skinDepth(P.U);mp.castShadow=mp.receiveShadow=true;mp.frustumCulled=false;mp.userData.L6=1;W.add(mp)}
  const[x,z]=navSnap(o.x,o.z,sp.r*s,k==="lion");
  const a={k,geo,D,M:D.meta,P,m,mp,s,sp,x,z,yaw:o.yaw==null?rnd()*TAU:o.yaw,v:0,w:0,ph:rnd(),grp:o.grp,home:o.home,mother:o.mother||null,lion:k==="lion",r:sp.r*Math.max(.55,s),
    hun:.2+.5*rnd(),thr:.1+.5*rnd(),fat:.1+.4*rnd(),alert:0,act:null,think:rnd()*.5,down:0,roll:0,jaw:0,earT:rnd()*9,
    legs:D.meta.legs.map(()=>({F:new V3(),sw:false,u:0,A:new V3(),B:new V3(),dur:.3,init:false})),
    nkP:[],trP:[],hT:new V3(),hQ:new Q4(),hInit:false,want:{mode:0,M:new V3(),f:new V3(0,0,1),ly:0,lp:0,tr:0,T:new V3()},
    path:null,pi:0,stuck:0,tw:rnd()*9,male:!!o.male,tint:o.tint||null};
  if(o.lie){a.down=1}
  AG.push(a);return a}
const _f=new V3(),_rt=new V3(),_up=new V3(0,1,0),_qy=new Q4(),_qp=new Q4(),_qr=new Q4(),_qt=new Q4(),_qi=new Q4(),_b0=new V3(),_b1=new V3(),_b2=new V3(),_b3=new V3(),_b4=new V3(),_cd=new V3();
const fwd=(a,o)=>(o||_f).set(Math.sin(a.yaw),0,Math.cos(a.yaw));
const nightK=()=>LK.night||0,duskK=()=>(LK.sunset||0)+(LK.sunrise||0),dayK=()=>LK.day||0;
/* ---------- decisions ---------- */
function nearestLion(a){let best=null,bd=1e9;for(const o of AG){if(!o.lion)continue;const d=Math.hypot(o.x-a.x,o.z-a.z);if(d<bd){bd=d;best=o}}return[best,bd]}
function randAround(cx,cz,R,r,lion,m){m=m==null?.3:m;for(let i=0;i<20;i++){const an=rnd()*TAU,d=Math.sqrt(rnd())*R,x=cx+Math.cos(an)*d,z=cz+Math.sin(an)*d;if(clear(x,z,lion)>=r+m)return[x,z]}return navSnap(cx,cz,r+m*.5,lion)}
/* where to graze next: a few steps from where it stands, inside its range and well clear of the shore, rocks and the edge, at
   about a body length and a half from the nearest of its herd (closer to them than to the range's far side), facing much as
   the grazing herd faces, the way a herd drifts across a pasture together */
const _mates=a=>AG.filter(o=>o!==a&&o.k===a.k&&!o.mother&&o.home===a.home);
function grazeSpot(a){const H=a.home,M=_mates(a),bl=(a.md?a.md.C.len:1.6)*a.s,want=bl*1.5+a.r;let best=null,bs=-1e9;
  let cx=a.x,cz=a.z;if(M.length){cx=0;cz=0;for(const o of M){cx+=o.x;cz+=o.z}cx/=M.length;cz/=M.length}
  for(let i=0;i<14;i++){const[x,z]=randAround(mix(a.x,cx,.35),mix(a.z,cz,.35),Math.min(H[2],5),a.r,false,.9);
    if(Math.hypot(x-H[0],z-H[1])>H[2])continue;let nn=99;for(const o of M){const g=o.path&&o.path.length?o.path[o.path.length-1]:[o.x,o.z];nn=Math.min(nn,Math.hypot(x-g[0],z-g[1]))}
    const sc=-Math.abs((M.length?nn:want)-want)*1.2-Math.max(0,want*.7-nn)*4-Math.hypot(x-a.x,z-a.z)*.15-Math.hypot(x-cx,z-cz)*.1;if(sc>bs){bs=sc;best=[x,z]}}
  if(!best)best=randAround(H[0],H[1],H[2],a.r,false,.9);
  let sx=0,sz=0,n=0;for(const o of M)if(o.act&&o.act.k==="graze"){sx+=Math.sin(o.yaw);sz+=Math.cos(o.yaw);n++}
  const yaw=n&&Math.hypot(sx,sz)>.3*n?Math.atan2(sx,sz)+rr(-.45,.45):null;return[best[0],best[1],yaw]}
/* out of the midday sun: a spot in a canopy's shadow within reach of its range, not one another already lies or stands in */
function shadeSpot(a){const H=a.home,taken=AG.filter(o=>o!==a&&o.act&&o.act.shade).map(o=>o.act.shade);let best=null,bd=1e9;
  for(const t of TREES){const d=Math.hypot(t.x-H[0],t.z-H[1]);if(d>H[2]+t.r+6)continue;
    for(let i=0;i<10;i++){const an=rnd()*TAU,rd=t.r*rr(.3,.7),x=t.x+Math.cos(an)*rd,z=t.z+Math.sin(an)*rd;
      if(clear(x,z,false)<a.r+.5||taken.some(q=>Math.hypot(q[0]-x,q[1]-z)<a.r*2+1.4))continue;const dd=Math.hypot(x-a.x,z-a.z);if(dd<bd){bd=dd;best=[x,z,Math.atan2(t.x-x,t.z-z)+Math.PI+rr(-.6,.6)]}}}
  return bd<24?best:null}
function goTo(a,x,z,spd,yaw){const p=navPath(a.x,a.z,x,z,a.r,a.lion);a.path=p&&p.length?p:p&&Math.hypot(x-a.x,z-a.z)>.15?[[x,z]]:null;a.pi=0;a.spd=spd;a.fy=yaw;a.stuck=0;return!!p}
function setAct(a,k,o){if(a.act&&a.act.k==="drink")unreserve(a);a.act=Object.assign({k,t:0,ph:0,pt:0},o||{});a.path=null}
function decide(a){const sp=a.sp,k=a.k,night=nightK(),dusk=duskK(),H=a.home;
  if(a.mother){setAct(a,"follow",{dur:9e9});return}
  const opts=[];
  /* most of an animal's day is spent on the spot: grazing, chewing the cud, dozing or lying up; it walks only to a fresh patch,
     the water or the shade. Whatever it is doing it tends to go on doing */
  if(k==="lion"){const nd=Math.min(1,night+dusk);opts.push(["rest",.6+.7*(1-nd)+a.fat],["patrol",.02+.1*nd],["drink",a.thr*1.5-.6]);if(a.act&&a.act.k==="rest")opts.push(["stretch",.2]);
    /* the lioness hunts as the light goes, and only once she is hungry again (a hunt leaves her sated) */
    if(a.male)opts.push(["roar",.05+.6*nd]);else opts.push(["hunt",(.1+1.1*nd)*ss(.5,.9,a.hun)])}
  else if(k==="giraffe")opts.push(["browse",a.hun*1.1+.25],["wander",.03],["rest",a.fat*.6+.25*dayK()],["stand",.22]);
  else opts.push(["graze",a.hun*1.05+.18],["drink",a.thr*1.25-.08],["wander",.02],["rest",a.fat*.85+(sp.lie?night*.45:0)+.3*dayK()],["stand",.2+.15*(1-a.hun)]);
  const cx=H[0],cz=H[1];if(!a.lion&&Math.hypot(a.x-cx,a.z-cz)>H[2]*2)opts.push(["home",.9]);
  let best=null,bs=-1;for(const[o,u]of opts){const v=u*(.85+.3*rnd())+(a.act&&a.act.k===o?(/graze|browse|rest|stand/.test(o)?.08:-.15):0);if(v>bs){bs=v;best=o}}
  startAct(a,best)}
function startAct(a,k){const sp=a.sp,H=a.home,s=a.s;
  /* grazing on from where it stood, more often than not; else a short, slow walk to a fresh patch near the herd */
  if(k==="graze"&&!a.lion){const was=a.act&&/graze|stand|rest/.test(a.act.k),dh=Math.hypot(a.x-H[0],a.z-H[1]);setAct(a,"graze",{dur:rr(60,170)});
    if(was&&dh<H[2]*.85&&rnd()<.65)return;const[x,z,yaw]=grazeSpot(a);goTo(a,x,z,sp.walk*.6,yaw)}
  /* a wander is a few metres, drawn back toward the middle of its range; home is the way back from beyond it */
  else if(k==="graze"||k==="wander"||k==="home"){const far=k==="home",dh=Math.hypot(a.x-H[0],a.z-H[1]),pull=far?1:cl(dh/H[2],0,1)*.6;
    const[x,z]=randAround(mix(a.x,H[0],pull),mix(a.z,H[1],pull),far?H[2]*.6:k==="wander"?4:Math.min(H[2],6),a.r,a.lion,.9);
    setAct(a,k==="home"?"wander":k,{dur:k==="wander"||k==="home"?rr(4,9):rr(50,140)});goTo(a,x,z,sp.walk*(k==="graze"?.6:k==="wander"?.7:.85))}
  else if(k==="drink"){const Mc=MODELS[a.geo],sdk=drinkSpot(a,(Mc&&Mc.reach||sp.reach)*s);if(!sdk){setAct(a,"wander",{dur:5});return}setAct(a,"drink",{dur:rr(14,28),spot:sdk});reserve(a,sdk);goTo(a,sdk.x,sdk.z,sp.walk*.75,sdk.yaw)}
  else if(k==="rest"){setAct(a,"rest",{dur:a.lion?rr(90,200)*(1.5-.5*Math.min(1,nightK()+duskK())):rr(90,240),pose:rnd()<.5?1:0});const sh=!a.lion&&dayK()>.5&&shadeSpot(a);if(sh){a.act.shade=sh;goTo(a,sh[0],sh[1],sp.walk*.65,sh[2])}if(a.lion){const b=LION_BEDS[AG.filter(o=>o.lion).indexOf(a)%LION_BEDS.length];a.act.bed=b;goTo(a,b[0],b[1],sp.walk*.85,b[2]+rr(-.06,.06))}}
  else if(k==="stretch")setAct(a,"stretch",{dur:3.2});
  else if(k==="roar")setAct(a,"roar",{dur:3});
  else if(k==="alert")setAct(a,"alert",{dur:rr(4,7)});
  /* a short rush at the nearest zebra or buffalo calf within reach (a lone lioness leaves grown buffalo alone), the calf
     counted nearer than it is; it runs (its flight is its own), and the lioness gives up and watches */
  else if(k==="hunt"){let P=null,bd=26;for(const o of AG){if(o.k!=="zebra"&&!(o.k==="buffalo"&&o.mother))continue;const d=Math.hypot(o.x-a.x,o.z-a.z)*(o.mother?.8:1);if(d<bd){bd=d;P=o}}
    if(!P){setAct(a,"stand",{dur:rr(3,6)});return}setAct(a,"hunt",{dur:rr(5,8),prey:P,rt:0})}
  /* a slow round of two or three marks below the kopje, and back up to the ledges */
  else if(k==="patrol"){const P=[[11.2,-.6],[13.2,7.6],[8.4,4.4],[7.6,1.6],[17.6,7.2],[17.8,-1]],i=rnd()*P.length|0;
    setAct(a,"patrol",{dur:rr(30,50),wp:0,pts:[P[i],P[(i+1+(rnd()*2|0))%P.length]]})}
  else if(k==="browse"){const mine=AG.filter(o=>o!==a&&o.act&&o.act.leaf).map(o=>o.act.leaf);let L=null;
    for(let i=0;i<30&&!L;i++){const c=pick(BROWSE);if(mine.some(m=>Math.hypot(m.x-c.x,m.z-c.z)<3))continue;const t=c.t,dx=c.x-t.x,dz=c.z-t.z,dl=Math.hypot(dx,dz)||1;
      const st=1.95*s,px=c.x+dx/dl*st*.15-dx/dl*0,pz=c.z+dz/dl*st*.15;
      /* stand off the leaf's own side of the canopy, facing in toward it */
      const ox=c.x+dx/dl*st,oz=c.z+dz/dl*st;if(clear(ox,oz,false)>=a.r)L={x:c.x,y:c.y,z:c.z,sx:ox,sz:oz,yaw:Math.atan2(-dx,-dz)}}
    if(!L){startAct(a,"stand");return}setAct(a,"browse",{dur:rr(50,140),leaf:L});goTo(a,L.sx,L.sz,sp.walk*.7,L.yaw)}
  /* standing about: dozing, chewing the cud, ears and tail at the flies */
  else if(k==="stand")setAct(a,"stand",{dur:rr(35,110),cud:/buffalo|giraffe/.test(a.k)});
  else setAct(a,"stand",{dur:rr(3,8)})}
function think(a,dt){const sp=a.sp;
  a.hun=cl(a.hun+dt*(a.lion?.0018:.003),0,1);a.thr=cl(a.thr+dt*.0032*(1+.6*(1-nightK()))*(a.lion?.12:.4),0,1);a.fat=cl(a.fat+dt*.0022*(1+2*(a.v/Math.max(.1,sp.walk)-1>0?1:0)),0,1);
  if(sp.alertD){const[L,d]=nearestLion(a);const moving=L&&L.v>(L.act&&L.act.stalk?.6:.25)&&!(L.act&&L.act.k==="rest");
    /* a lion passing at a distance is watched (the grazing head-ups); one close, or walking their way, alarms them */
    const tw=moving&&((a.x-L.x)*Math.sin(L.yaw)+(a.z-L.z)*Math.cos(L.yaw))>d*.6,thr=moving&&(d<sp.alertD*.6||tw&&d<sp.alertD)?1:0;a.alert+=((thr?1:0)-a.alert)*Math.min(1,dt*1.5);
    /* buffalo bulls turn and face a lion rather than run; cows and calves bolt only a short way, and any of them as soon as a
       lion breaks into its rush */
    const bull=a.k==="buffalo"&&a.male;
    const chase=L&&L.act&&L.act.k==="hunt"&&L.act.ch;
    if(L&&moving&&!bull&&(d<sp.alertD*.45||chase&&d<sp.alertD)&&(!a.act||a.act.k!=="flee")){const fd=chase?18:a.k==="buffalo"?6:10,ay=Math.atan2(a.x-L.x,a.z-L.z);
      setAct(a,"flee",{dur:8,from:L});a.down=Math.min(a.down,.6);
      /* straight away if it can, else veering off the line (round the water, along the edge) */
      for(const da of[0,.6,-.6,1.2,-1.2,1.8,-1.8]){let tx=a.x+Math.sin(ay+da)*fd,tz=a.z+Math.cos(ay+da)*fd;[tx,tz]=navSnap(tx,tz,a.r+.8,false);
        if(Math.hypot(tx-L.x,tz-L.z)>Math.hypot(a.x-L.x,a.z-L.z)+2&&goTo(a,tx,tz,sp.trot*(chase?1.2:1)))break}return}
    if(a.alert>.55&&a.act&&!/flee|alert/.test(a.act.k)&&!a.mother){setAct(a,"alert",{dur:rr(3,6),from:L});return}}
  if(!a.act||a.act.t>a.act.dur)decide(a)}
/* ---------- locomotion ---------- */
function steer(a,dt){const sp=a.sp;let tx=null,tz=null,spd=0;
  if(a.path&&a.pi<a.path.length){const w=a.path[a.pi];tx=w[0];tz=w[1];spd=a.spd||sp.walk;const d=Math.hypot(tx-a.x,tz-a.z);
    if(d<(a.pi===a.path.length-1?.25:.8)){a.pi++;if(a.pi>=a.path.length){a.path=null;tx=null}}
    else if(a.pi===a.path.length-1)spd*=cl(d/1.2,.25,1)}
  /* at its mother's flank; while she stands (turning to graze or look round) it keeps the spot it has unless she has moved off from it */
  if(a.act&&a.act.k==="follow"&&a.mother){const M=a.mother,mf=fwd(M,_b0),rx=mf.z,rz=-mf.x;tx=M.x-mf.x*1.4*M.s+rx*1.8*M.s;tz=M.z-mf.z*1.4*M.s+rz*1.8*M.s;
    const fs=a.fs||(a.fs=[tx,tz]);if(M.v>.2||Math.hypot(fs[0]-M.x,fs[1]-M.z)>3.4*M.s||capGap(a,M).g<.05){fs[0]=tx;fs[1]=tz}else{tx=fs[0];tz=fs[1]}
    /* near enough, it stands (beside a mother who stands, within a turn's width of the spot, so it never circles it) parallel to
       her, and stays standing while she only shifts a step */
    const d=Math.hypot(tx-a.x,tz-a.z),near=a.cst&&M.v<.4?d<1.8*M.s+.3:d<(M.v<.15?.9:.4);a.cst=near;spd=near?0:Math.min(M.act&&M.act.k==="flee"?sp.trot*1.15:sp.walk*1.1,M.v*1.05+d*.6);if(near){tx=null;if(M.v<.15)a.fy=M.yaw}else a.fy=null}
  let dx=0,dz=0;if(tx!=null){dx=tx-a.x;dz=tz-a.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l}
  /* the others: keep a body's width apart, herd-mates a little more (measured between the bodies, not their centres), and on
     the way somewhere, pass wide of whoever stands or walks across the line ahead */
  const fa=fwd(a,_b3);
  for(const o of AG){if(o===a)continue;const fam=o===a.mother||o.mother===a,c=capGap(a,o);
    const m=(fam?.15:o.k===a.k?.55:.4)+(a.act&&a.act.k==="flee"?0:.1);
    if(c.g<m){const k=(m-c.g)/m*(fam?.6:1.6);dx+=c.nx*k;dz+=c.nz*k;if(tx==null&&!fam)spd=Math.max(spd,.25)}
    if(tx!=null&&!fam&&c.g<3.5){const rx=o.x-a.x,rz=o.z-a.z,ah=rx*fa.x+rz*fa.z;if(ah>0){const lat=rx*fa.z-rz*fa.x,wd=capR(a)+capR(o)+.35;
      if(Math.abs(lat)<wd){const sd=lat>0?-1:1,k=(1-c.g/3.5)*(1-Math.abs(lat)/wd)*.9;dx+=fa.z*sd*k;dz+=-fa.x*sd*k}}}}
  let yd=a.yaw;
  /* standing at its spot, a crowding neighbour shuffles it aside rather than turning it away from what it faces */
  if(tx==null&&a.fy!=null){yd=a.fy;if(dx||dz){const nx=a.x+dx*.35*dt,nz=a.z+dz*.35*dt;if(clear(nx,nz,a.lion)>=a.r*.8){a.x=nx;a.z=nz}}dx=dz=0;spd=0}
  else if(dx||dz)yd=Math.atan2(dx,dz);
  const err=wrapA(yd-a.yaw),wMax=sp.turn*(a.v>sp.walk*1.3?1.4:1);const wT=cl(err*2.2,-wMax,wMax);a.w+=(wT-a.w)*Math.min(1,dt*4);a.yaw=wrapA(a.yaw+a.w*dt);
  /* a model lion is on its feet once its sit has its forequarters up; it may set off then, while the hind legs come under it */
  const dn=a.lion&&a.md?.3:.05,up=a.md&&a.md.via&&a.md.via.up&&a.md.via.t<a.md.via.T*.85;
  spd*=1-.72*ss(.45,1.3,Math.abs(err));if(a.down>dn||up||(a.act&&/rest|stretch|alert/.test(a.act.k)&&!a.path))spd=a.down>dn||up?0:Math.min(spd,.3);
  if(a.md&&a.md.C.couple&&a.md.vc!=null&&spd>sp.walk*.5)spd+=(a.md.vc-spd)*a.md.C.couple;
  /* a flight from a rushing lion bursts away */
  a.v+=(spd-a.v)*Math.min(1,dt*(spd>a.v?1.4:2.4)*(sp.acc||1)*(a.act&&a.act.k==="flee"?2.5:1));
  /* closer than that, a lion (whose paths squeeze between the rocks) or an animal in flight (bolting from the water's edge) is
     let through by any step that gains room */
  if(a.v>.01){const f=fwd(a),nx=a.x+f.x*a.v*dt,nz=a.z+f.z*a.v*dt,cm=a.lion||a.act&&a.act.k==="flee"?Math.min(a.r*.8,clear(a.x,a.z,a.lion)+.002):a.r*.8;
    if(clear(nx,nz,a.lion)>=cm){a.x=nx;a.z=nz;if(a.stN&&a.v>.3)a.stN=0}
    else{let ok=false;for(const da of[.5,-.5,1,-1]){const ya=a.yaw+da,mx=a.x+Math.sin(ya)*a.v*dt,mz=a.z+Math.cos(ya)*a.v*dt;if(clear(mx,mz,a.lion)>=cm){a.x=mx;a.z=mz;a.yaw=wrapA(a.yaw+da*dt*2);ok=true;break}}
      /* blocked: the way planned again, and after the third time it gives up on that and thinks again (a neighbour at the water) */
      if(!ok){a.v*=.3;a.stuck+=dt;if(a.stuck>2&&a.path){const g=a.path[a.path.length-1];a.stN=(a.stN||0)+1;if(a.stN<3)goTo(a,g[0],g[1],a.spd,a.fy);else a.path=null;
        if(!a.path){a.stN=0;a.act&&(a.act.t=a.act.dur+1)}}}}}}
/* ---------- bodies never pass through each other ----------
   Each body is a capsule along its spine, from behind the hips to in front of the shoulders, as wide as its stance; after
   the steering, any two that overlap are pushed apart along the gap, the lighter one the more (an elephant shoulders a
   zebra aside, not the other way round), and never into a tree or boulder. The later passes split the push evenly, so a
   light body wedged against others makes the heavy one give way too. */
const capR=a=>a.M.legs[0].toe.x*a.s*1.9;
function capSeg(a,o){const M=a.M,s=a.s,f=Math.sin(a.yaw),h=Math.cos(a.yaw),z0=(M.hipP.z-capR(a)*.4/s)*s,z1=(M.shP.z+.3*(M.shP.z-M.hipP.z))*s;
  o[0]=a.x+f*z0;o[1]=a.z+h*z0;o[2]=a.x+f*z1;o[3]=a.z+h*z1;return o}
const _sA=[0,0,0,0],_sB=[0,0,0,0],_cg={g:0,nx:0,nz:0};
/* the closest points of two segments in the ground plane, and the gap between the capsules round them (normal from o to a) */
function capGap(a,o){const A=capSeg(a,_sA),B=capSeg(o,_sB),ux=A[2]-A[0],uz=A[3]-A[1],vx=B[2]-B[0],vz=B[3]-B[1],wx=A[0]-B[0],wz=A[1]-B[1];
  const aa=ux*ux+uz*uz,b=ux*vx+uz*vz,c=vx*vx+vz*vz,d=ux*wx+uz*wz,e=vx*wx+vz*wz,D=aa*c-b*b;
  let sN=D>1e-6?cl((b*e-c*d)/D,0,1):0,tN=c>1e-6?cl((b*sN+e)/c,0,1):0;sN=aa>1e-6?cl((b*tN-d)/aa,0,1):0;
  let nx=wx+ux*sN-vx*tN,nz=wz+uz*sN-vz*tN,L=Math.hypot(nx,nz);
  if(L<1e-4){nx=a.x-o.x;nz=a.z-o.z;L=Math.hypot(nx,nz);if(L<1e-4){nx=1;nz=0;L=1}}
  _cg.g=L-capR(a)-capR(o);_cg.nx=nx/L;_cg.nz=nz/L;return _cg}
const mass=a=>a.r*a.r*a.r*(a.k==="elephant"?2.5:a.k==="buffalo"?1.4:1);
function separate(){for(let it=0;it<4;it++)for(let i=0;i<AG.length;i++){const a=AG[i];
  for(let j=i+1;j<AG.length;j++){const o=AG[j],dx=a.x-o.x,dz=a.z-o.z,R=a.r+o.r+3;if(dx*dx+dz*dz>R*R)continue;
    const c=capGap(a,o),need=.04-c.g;if(need<=0)continue;const nx=c.nx,nz=c.nz,ma=mass(a),mo=mass(o),ka=it<2?mo/(ma+mo):.5,ko=1-ka;
    const ax=a.x+nx*need*ka,az=a.z+nz*need*ka,ox=o.x-nx*need*ko,oz=o.z-nz*need*ko,aOk=clear(ax,az,a.lion)>=a.r*.5,oOk=clear(ox,oz,o.lion)>=o.r*.5;
    if(aOk&&oOk){a.x=ax;a.z=az;o.x=ox;o.z=oz}
    else if(aOk){const k=need;const x=a.x+nx*k,z=a.z+nz*k;if(clear(x,z,a.lion)>=a.r*.5){a.x=x;a.z=z}}
    else if(oOk){const k=need;const x=o.x-nx*k,z=o.z-nz*k;if(clear(x,z,o.lion)>=o.r*.5){o.x=x;o.z=z}}}}}
/* ---------- the pose ---------- */
function bodyPose(a,dt,t){const P=a.P,M=a.M,s=a.s,sp=a.sp,f=fwd(a,_b0);
  _qy.setFromAxisAngle(_yAx,a.yaw);
  let pitch=0,gy;
  let roll=0;
  {const hz=M.hipP.z*s,sz=M.shP.z*s,gh=gS(a.x+f.x*hz,a.z+f.z*hz),gs=gS(a.x+f.x*sz,a.z+f.z*sz);pitch=cl(-Math.atan2(gs-gh,sz-hz),-.32,.32);gy=(gh+gs)/2;
    /* across a slope the downhill feet must still reach: sit lower, and lean a little into the hill */
    const w=M.legs[0].toe.x*s*1.6,rx=f.z,rz=-f.x,gl=gS(a.x+rx*w,a.z+rz*w),gr=gS(a.x-rx*w,a.z-rz*w);let lo=gy;
    for(const L of a.legs)if(L.init)lo=Math.min(lo,L.F.y-(L.sw?sp.lift*s:0));gy=Math.min(gy,mix(gy,lo,.8)+.02*s);roll=cl(Math.atan2(gl-gr,2*w)*.6,-.2,.2)}
  a.gRoll=(a.gRoll==null?roll:a.gRoll+(roll-a.gRoll)*Math.min(1,dt*5));
  a.pitch=(a.pitch==null?pitch:a.pitch+(pitch-a.pitch)*Math.min(1,dt*6));
  /* walk into trot, trot into gallop (where the species has one), blended over a band of speed so the stride never snaps */
  const vr=a.v/sp.walk,kT=ss(1.15,1.5,vr),kG=sp.stG?ss(2.1,2.7,vr):0,gait=kG>.5?"gal":kT>.5?"trot":"walk",
    per=mix(mix(sp.stW,sp.stT,kT),sp.stG||sp.stT,kG)*s/Math.max(a.v,.05);
  const bob=a.v>.05?-sp.bob*s*(1-Math.cos(a.ph*TAU*2))*.5*cl(a.v/sp.walk,0,1.5):0;
  /* the hips roll toward the leg in stance and the body sways a little over it, once per stride */
  const gk=a.v>.05?cl(a.v/sp.walk,0,1.2):0,sway=Math.sin(a.ph*TAU)*gk,swR=sway*.028;
  /* lying: the hips sink to sp.lie·s, the body may roll onto its side (lions) */
  const hipH=M.hipP.y*s,lieDrop=sp.lie?(hipH-sp.lie*s)*ss(0,1,a.down):0;
  const breath=Math.sin(t*(a.down>.5?1.1:1.6)+a.tw)*.004*s;
  /* standing, the weight drifts slowly from one side to the other, the way a resting animal eases each leg in turn */
  const still=ss(.15,.02,a.v)*(1-ss(.1,.6,a.down)),wsh=Math.sin(t*.31+a.tw*2)*.6+Math.sin(t*.13+a.tw)*.4;
  _qp.setFromAxisAngle(_xAx,a.pitch+(a.act&&a.act.k==="stretch"?.22*Math.sin(Math.min(1,a.act.t/a.act.dur)*Math.PI):0));_qr.setFromAxisAngle(_zAx,a.roll+a.gRoll+swR+wsh*still*.018);
  _qt.copy(_qy).multiply(_qp).multiply(_qr);
  const root=_b1.set(a.x,gy+bob-lieDrop+breath,a.z).add(_b2.copy(M.hipP).multiplyScalar(s).applyQuaternion(_qt));
  if(a.roll>.02)root.y+=Math.sin(a.roll)*.08*s;
  root.addScaledVector(_b2.set(f.z,0,-f.x),(sway*.012+wsh*still*.012)*s);
  P.root(0,root,_qt);
  /* the spine: it bends into a turn, flexes and extends with each stride at the trot, and arches as the head goes down */
  const bend=cl(a.w*.18,-.2,.2),gk2=a.v>sp.walk*1.35?cl((a.v-sp.walk)/sp.walk,0,1):0,
    flex=Math.sin(a.ph*TAU*2)*.045*gk2*(1-kG)+Math.sin(a.ph*TAU)*.11*kG+(a.want.mode===1&&a.want.M.y<gy+.5*s?.05:0);
  a.flex=(a.flex==null?flex:a.flex+(flex-a.flex)*Math.min(1,dt*5));
  _qi.setFromAxisAngle(_yAx,bend);_qp.setFromAxisAngle(_xAx,a.flex);_qi.multiply(_qp);P.loc(1,_qi);
  return{gait,per,gy,kT,kG}}
const _lieF=new V3(),_cdF=new V3(),_lC=new V3(),_lF=new V3(),_rF=new V3(),_pl=new V3();
function legsPose(a,dt,g){const P=a.P,M=a.M,s=a.s,sp=a.sp,f=fwd(a,_b0);const offs=_offs;
  {const W0=sp.pace?OFF.pace:OFF.walk;for(let i=0;i<4;i++){let o=W0[i]+_pD(W0[i],OFF.trot[i])*g.kT;o+=_pD(o,OFF.gal[i])*g.kG;_offs[i]=(o+1)%1}}
  /* the feet spend less of the stride on the ground the faster it goes */
  const moving=a.v>.06,vel=_b3.set(f.x*a.v,0,f.z*a.v),per=g.per,duty=sp.duty-.16*g.kT-.2*g.kG,rx=f.z,rz=-f.x;
  if(moving)a.ph=(a.ph+dt/per)%1;a.gp=per;
  let anySw=0;for(const L of a.legs)if(L.sw)anySw++;
  M.legs.forEach((lg,i)=>{const L=a.legs[i];
    const nx=a.x+(f.x*lg.toe.z+rx*lg.toe.x)*s,nz=a.z+(f.z*lg.toe.z+rz*lg.toe.x)*s;
    if(!L.init){L.F.set(nx,gS(nx,nz),nz);L.init=true}
    if(moving){const lp=(a.ph+offs[i])%1;if(lp>=duty&&!L.sw&&L.lp!=null&&L.lp<duty){L.sw=true;L.u=0;L.A.copy(L.F);L.dur=Math.max(.12,(1-duty)*per)}L.lp=lp}
    else{L.lp=null;if(!L.sw&&anySw===0&&Math.hypot(L.F.x-nx,L.F.z-nz)>.11*s+.035){L.sw=true;L.u=0;L.A.copy(L.F);L.dur=.32*Math.sqrt(s);anySw++}}
    if(L.sw){L.u+=dt/L.dur;const rem=Math.max(0,1-L.u)*L.dur,lead=moving?rem+duty*per*.5:0;
      L.B.set(nx+vel.x*lead,0,nz+vel.z*lead);
      const u=Math.min(1,L.u),e=u*u*(3-2*u);L.F.lerpVectors(L.A,L.B,e);L.F.y=gS(L.F.x,L.F.z)+sp.lift*s*Math.sin(Math.PI*u)*(moving?Math.min(1.2,.6+a.v/sp.walk*.4):.6);
      if(L.u>=1){L.sw=false;L.F.y=gS(L.F.x,L.F.z);if(!a.md)hoofDown(a,L.F.x,L.F.z)}}
    else L.F.y=gS(L.F.x,L.F.z);
    /* the cannon: its rest slope carried by the body; it folds back as the foot swings */
    const cb=a.D.R.B[lg.c];_cdF.copy(cb.dir).applyQuaternion(_qy);
    if(L.sw){const u=Math.min(1,L.u),fl=Math.sin(Math.PI*u)*(lg.front?1.15:.55);_cdF.applyAxisAngle(_b4.set(rx,0,rz),fl)}
    let F=L.F,cd=_cdF;
    if(a.down>.01&&sp.lie){/* folded under the body (or, for a lion, the forepaws stretched out in front) */
      const lion=a.lion,front=lg.front;let lz=front?(lion?M.shP.z+.32:M.shP.z-.02):(lion?M.hipP.z+.3:M.hipP.z+.28),lx=lg.toe.x*(lion?1.05:1.2);
      _lieF.set(a.x+(f.x*lz+rx*lx)*s,0,a.z+(f.z*lz+rz*lx)*s);_lieF.y=gS(_lieF.x,_lieF.z)+.02*s;
      const cdl=_lC.copy(f).multiplyScalar(front&&!lion?-1:1).addScaledVector(_up,-.15).normalize();
      const k=ss(0,1,a.down);F=_lF.copy(L.F).lerp(_lieF,k);cd=_cdF.lerp(cdl,k).normalize()}
    if(a.roll>.6){const top=P.fp(lg.u),k=ss(.6,1.4,a.roll);const fr=_rF.copy(top).addScaledVector(_up,-.25*s).addScaledVector(f,(lg.front?.2:-.1)*s+.06*s*Math.sin(a.tw*3+i+performance.now()*.002));F=_lF.copy(F).lerp(fr,k);cd=_cdF.lerp(_up,k*.5).normalize()}
    const pole=_pl.copy(f).multiplyScalar(lg.pole);if(a.roll>.02)pole.applyAxisAngle(f,a.roll);
    P.leg(lg.u,lg.l,lg.c,F,cd,pole)})}
/* the head and neck: aim the mouth at what the behaviour wants, ease there in the body's frame */
const _hD=new V3(),_hQ=new Q4(),_hL=new V3(),_qyi=new Q4(),_nb=new V3();
function headPose(a,dt,t){const P=a.P,M=a.M,s=a.s,W2=a.want,f=fwd(a,_b0);
  if(!M.nk.length)return;
  const base=_nb.copy(P.fp(M.nk[0]));
  const hb=a.D.R.B[M.head],nb0=a.D.R.B[M.nk[0]];
  if(W2.mode===1){/* mouth on a point */
    const fh=_b1.copy(W2.f).normalize(),ay=Math.abs(fh.y),upR=_b2.copy(_up).multiplyScalar(1-ay).addScaledVector(f,ay).normalize();
    qLook(fh,upR,M.f0,_hQ);const mo=_b3.copy(M.mouth).sub(hb.h).multiplyScalar(s).applyQuaternion(_hQ);_hD.copy(W2.M).sub(mo)}
  else{/* looking: the neck turns half the way, the head the rest */
    _qi.setFromAxisAngle(_yAx,W2.ly*.5);const rv=_b1.copy(hb.h).sub(nb0.h).multiplyScalar(s).applyQuaternion(P.Q[1]).applyQuaternion(_qi);
    rv.applyAxisAngle(_b2.set(f.z,0,-f.x),-W2.lp*.6);_hD.copy(base).add(rv);
    const fh=_b3.copy(M.f0).applyQuaternion(P.Q[1]).applyAxisAngle(_yAx,W2.ly).applyAxisAngle(_b2.set(f.z,0,-f.x).normalize(),-W2.lp);qLook(fh,_up,M.f0,_hQ)}
  _qyi.setFromAxisAngle(_yAx,-a.yaw);_hL.copy(_hD).sub(base).applyQuaternion(_qyi);
  if(!a.hInit){a.hT.copy(_hL);a.hQ.copy(_qyi).multiply(_hQ);a.hInit=true}
  const k1=1-Math.exp(-dt*(W2.fast?6:3)),k2=1-Math.exp(-dt*(W2.fast?7:3.5));a.hT.lerp(_hL,k1);_qt.copy(_qyi).multiply(_hQ);a.hQ.slerp(_qt,k2);
  const T0=_b4.copy(a.hT).applyQuaternion(_qy).add(base);
  let L=0;for(const i of M.nk)L+=a.D.R.B[i].len*s;const dl=T0.distanceTo(base);if(dl>L*.995)T0.sub(base).multiplyScalar(L*.995/dl).add(base);
  /* the head nods with the stride: down as each forefoot takes the weight */
  if(a.v>.05)T0.addScaledVector(_up,-.018*s*(1-Math.cos(a.ph*TAU*2))*cl(a.v/a.sp.walk,0,1.2));
  P.chain(M.nk,T0,a.nkP,null,M.nk.length>2?6:3);
  P.fp(M.head);P.Q[M.head].copy(_qy).multiply(a.hQ);
  /* now and then a fly: a quick shake of the head about its own length (grazers and browsers, not while running) */
  if(!a.lion&&a.k!=="elephant"){if((a.hsT=(a.hsT==null?rr(3,14):a.hsT)-dt)<0){a.hsT=rr(8,22);a.hsU=a.v<.5?0:1}
    if(a.hsU<1){a.hsU=Math.min(1,a.hsU+dt/.75);_qi.setFromAxisAngle(_zAx,Math.sin(a.hsU*TAU*3)*.28*Math.sin(a.hsU*Math.PI));P.Q[M.head].multiply(_qi)}}
  if(M.jaw>=0){_qi.setFromAxisAngle(_xAx,a.jaw);P.loc(M.jaw,_qi)}
  M.ears.forEach((e,i)=>{const sd=i?-1:1;let ang=0;
    if(a.k==="elephant"){const fl=Math.max(0,Math.sin(t*1.7+a.tw))**3;ang=-sd*(.03+.55*fl*(.4+.6*(a.act&&a.act.k==="alert"?1:.5)))}
    else{a.earT-=dt*.5;const tw=Math.max(0,Math.sin(t*9+a.tw+i))*ss(.3,0,Math.abs(((t*.13+a.tw+i*.37)%1)-.5));ang=sd*.35*tw*(a.alert>.5?0:1)-sd*.15*a.alert}
    /* each ear on its own: a sharp flick back and return, and a slow swivel toward a sound */
    const E=a.eF||(a.eF=[{t:rr(1,6),u:1},{t:rr(1,6),u:1}]),q=E[i];if((q.t-=dt)<0){q.t=rr(2,9);q.u=0}
    let pt=0;if(q.u<1&&a.k!=="elephant"){q.u=Math.min(1,q.u+dt/.28);pt=-.75*Math.sin(q.u*Math.PI)}
    if(a.k!=="elephant")ang+=sd*.25*Math.sin(t*.4+a.tw*3+i*2.1)*(a.alert>.5?0:1);
    _qi.setFromAxisAngle(_yAx,ang);_qp.setFromAxisAngle(_xAx,pt);_qi.multiply(_qp);P.loc(e,_qi)})}
/* the trunk: a six-bone chain to where its tip should be, shaped by a prior curve so it hangs and curls like one */
const _pr=[];for(let i=0;i<8;i++)_pr.push(new V3());
function trunkPose(a,dt,t){const P=a.P,M=a.M,s=a.s;if(!M.tr)return;const W2=a.want,f=fwd(a,_b0),n=M.tr.length;
  const base=_b1.copy(P.fp(M.tr[0]));let L=0;for(const i of M.tr)L+=a.D.R.B[i].len*s;
  if(!a.trT){a.trT=new V3().copy(base).addScaledVector(_up,-L*.95)}
  const want=_b2;
  if(W2.tr===1)want.copy(W2.T);
  else if(W2.tr===2)want.copy(P.pt(M.head,M.mouth,_b3)).addScaledVector(f,.08*s).addScaledVector(_up,-.06*s);
  else want.copy(base).addScaledVector(_up,-L*.9).addScaledVector(f,.25*s+.08*s*Math.sin(t*.7+a.tw)).addScaledVector(_b3.set(f.z,0,-f.x),.1*s*Math.sin(t*.43+a.tw));
  a.trT.lerp(want,1-Math.exp(-dt*(W2.tr?2.2:1.4)));
  const dl=a.trT.distanceTo(base);if(dl>L*.97)a.trT.sub(base).multiplyScalar(L*.97/dl).add(base);
  /* a prior: hang forward and down, or, toward the mouth, curl back up under the chin */
  const curl=W2.tr===2?1:0;
  for(let k=0;k<=n;k++){const u=k/n,o=_pr[k];
    if(curl){const ang=u*Math.PI*1.05;o.copy(base).addScaledVector(_up,-Math.sin(ang)*L*.32).addScaledVector(f,(1-Math.cos(ang))*L*.16)}
    else o.copy(base).lerp(a.trT,u).addScaledVector(f,Math.sin(u*Math.PI)*L*.08)}
  _pr.w=curl?.35:.18;
  a.trD=W2.tr===1;P.chain(M.tr,a.trT,a.trP,_pr,5);
  if(W2.tr===1&&a.trP.length){const tip=a.trP[n];if(Math.abs(tip.y-POND.wy)<.12&&pondD(tip.x,tip.z)<0&&(a.rpT=(a.rpT||0)-dt)<0){a.rpT=rr(.25,.6);ripple(tip.x,tip.z,.8)}}}
function tailPose(a,dt,t){const P=a.P,M=a.M,n=M.tl.length;const k=a.k,sw=k==="lion"?.25:k==="elephant"?.18:.35;
  /* a swat at a fly: the whole tail thrown hard to one flank and back, every few seconds */
  if((a.swT=(a.swT==null?rr(1,6):a.swT)-dt)<0){a.swT=rr(3.5,11)*(k==="lion"?2:1);a.swU=0;a.swS=rnd()<.5?1:-1}
  let swat=0;if(a.swU!=null&&a.swU<1){a.swU=Math.min(1,a.swU+dt/(k==="elephant"?1.3:.85));swat=Math.sin(a.swU*Math.PI)*a.swS}
  for(let i=0;i<n;i++){const ph=t*(k==="lion"?1.1:2.2)+a.tw-i*.7,flick=Math.max(0,Math.sin(t*.5+a.tw*3))**4;
    _qi.setFromAxisAngle(_yAx,(Math.sin(ph)*sw*(.4+.6*flick)+swat*(k==="lion"?.45:.7)*Math.sin(Math.min(1,a.swU*1.6+i*.15)*Math.PI*.5+.2))*(i+1)/n);
    if(k==="lion"&&i===n-1)_qp.setFromAxisAngle(_xAx,-.6-.3*Math.sin(ph));else _qp.setFromAxisAngle(_xAx,(a.down>.5?-.2:0)+(a.act&&a.act.k==="flee"?-.35/n:0));
    _qi.multiply(_qp);P.loc(M.tl[i],_qi)}
}
/* ---------- what each behaviour does with the body once it is there ---------- */
function perform(a,dt,t){const A=a.act,W2=a.want,s=a.s,sp=a.sp,f=fwd(a,_b0),M=a.M;if(!A)return;A.t+=dt;
  const arrived=!a.path;W2.mode=0;W2.tr=0;W2.fast=false;
  /* idle looking about */
  if((a.lkT=(a.lkT||0)-dt)<0){a.lkT=rr(2,6);a.lkY=rr(-.8,.8)*(a.v>.3?.3:1);a.lkP=rr(-.15,.12)}
  W2.ly+=(a.lkY-W2.ly)*Math.min(1,dt*2);W2.lp+=((a.trD?-.32:a.lkP)-W2.lp)*Math.min(1,dt*2);
  const mouthDown=(ahead,dropY,fb)=>{const px=a.x+f.x*ahead,pz=a.z+f.z*ahead;W2.mode=1;W2.M.set(px,dropY==null?gS(px,pz)+.04*s:dropY,pz);W2.f.copy(f).multiplyScalar(fb==null?.35:fb).addScaledVector(_up,-1)};
  a.down+=(((A.k==="rest"&&sp.lie&&arrived)||(A.k==="follow"&&sp.lie&&a.mother.down>.8&&a.v<.1)?1:0)-a.down)*Math.min(1,dt*(A.k==="rest"?.7:A.k==="flee"?4:a.lion&&a.md?3:1.4));
  a.roll+=(((A.k==="rest"&&a.lion&&A.pose===1&&a.down>.9)?.95:(A.k==="roll"?2.1:0))-a.roll)*Math.min(1,dt*.9);
  a.jaw+=(((A.k==="rest"&&a.lion&&((A.t+a.tw*7)%23)<1.6&&a.down>.9)||(A.k==="roar"&&A.t>.6&&A.t<2.4)?.75:0)-a.jaw)*Math.min(1,dt*3);
  switch(A.k){
  /* heads down, then up to look round: sooner and for longer with a lion about, and then toward it */
  case"graze":if(arrived){A.pt-=dt;const[Ln,dl]=a.sp.alertD?nearestLion(a):[null,99],wary=Ln?ss(26,10,dl):0;
      if(A.pt<0){A.ph=(A.ph+1)%2;A.pt=A.ph?rr(4,9)*(1-.45*wary):rr(1.5,3.5)*(1+.8*wary)}
      if(!A.ph&&wary>.2){const ang=wrapA(Math.atan2(Ln.x-a.x,Ln.z-a.z)-a.yaw);a.lkY=cl(ang,-1.1,1.1);a.lkP=.16}
      if(A.ph){if(a.k==="elephant"){const c=(A.t%4.2)/4.2;W2.tr=c<.6?1:2;W2.T.set(a.x+f.x*sp.gr*s,gS(a.x+f.x*sp.gr*s,a.z+f.z*sp.gr*s)+.05,a.z+f.z*sp.gr*s)}
        else mouthDown(sp.gr*s,null,.35);
        a.hun=Math.max(0,a.hun-dt*.035);
        /* a step or two on, the way the herd is grazing */
        if((A.st=(A.st==null?rr(6,20):A.st)-dt)<0){A.st=rr(14,34);let hx=f.x,hz=f.z;for(const o of AG)if(o!==a&&o.k===a.k&&o.home===a.home&&o.act&&o.act.k==="graze"&&Math.hypot(o.x-a.x,o.z-a.z)<8){hx+=Math.sin(o.yaw)*.5;hz+=Math.cos(o.yaw)*.5}
          const hl=Math.hypot(hx,hz)||1,[x,z]=randAround(a.x+hx/hl*.8,a.z+hz/hl*.8,.6,a.r,a.lion);if(Math.hypot(x-a.home[0],z-a.home[1])<a.home[2])goTo(a,x,z,sp.walk*.28)}}}
    break;
  /* the time at the water is counted from the waterline (the walk there, up to 40 s, is not) */
  case"drink":if(!arrived&&A.t<40)A.dur+=dt;if(arrived&&A.spot){const S=A.spot;a.fy=S.yaw;
      if(Math.abs(wrapA(a.yaw-S.yaw))<.35){const into=_b1.set(Math.sin(S.yaw),0,Math.cos(S.yaw));
        if(a.k==="elephant"){const c=(A.t%5.6)/5.6;W2.tr=c<.55?1:2;W2.T.set(S.wx+into.x*.45,POND.wy-.06,S.wz+into.z*.45)}
        else{const up=((A.t%9)>7.6);if(!up){W2.mode=1;W2.M.set(S.wx+into.x*.12,POND.wy-.015,S.wz+into.z*.12);W2.f.copy(into).multiplyScalar(.5).addScaledVector(_up,-1);
          if((a.rpT=(a.rpT||0)-dt)<0){a.rpT=rr(.9,1.8);ripple(W2.M.x,W2.M.z,.45)}}}
        a.thr=Math.max(0,a.thr-dt*.06);if(a.thr<.02&&A.t>8)A.t=A.dur+1}}
    break;
  case"rest":if(!sp.lie){W2.ly*=.5;W2.lp=-.12}
    /* a lion's bed lies nearer the rock's edges than its walking clearance lets it go: it walks as near as it can, then
       settles the last stretch onto the bed as it lies down, so its whole body is on the stone */
    if(A.bed){const b=A.bed,dx=b[0]-a.x,dz=b[1]-a.z,d=Math.hypot(dx,dz);if(a.path&&a.stuck>.5&&d<1.5)a.path=null;
      if(!a.path&&d<1.5){const k=Math.min(1,dt*1.2);a.x+=dx*k;a.z+=dz*k;let dy=b[2]-a.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));a.yaw+=dy*k}}if(a.down>.9&&a.lion&&A.pose===0&&((A.t+a.tw*5)%31)>27)W2.lp=.25;
    a.fat=Math.max(0,a.fat-dt*.012);
    if(a.lion&&a.down>.95&&A.pose===0&&!A.rolled&&A.t>A.dur*.5&&rnd()<dt*.02){A.rolled=1;setAct(a,"roll",{dur:4.5,back:A})}
    break;
  case"roll":if(A.t>A.dur){const b=A.back;a.act=b}break;
  case"stretch":a.down=Math.max(0,a.down-dt);W2.lp=.15;break;
  case"roar":if(!A.snd){A.snd=1;lionRoarSnd(a)}W2.ly=0;W2.lp=A.t>.6&&A.t<2.4?.35:0;break;
  /* the stalk: low and slow while the prey is further than a rush (up to 10 s, not counted against the hunt), then the chase */
  /* down off the rock and across the grass at a walk, the crouched stalk from 14 m, the rush from 9 m (or once the stalk has
     gone on 12 s, or at once if the prey bolts within 12 m); only the rush is timed. It ends with the catch, the prey clear by
     22 m, a rush with no way through, a way that holds her up 3 s, a stalk given up when the prey bolts from further off, or 100 s gone (the way down off the ledge is long) */
  case"hunt":{const P=A.prey,dP=Math.hypot(P.x-a.x,P.z-a.z);
      const bolt=P.act&&P.act.k==="flee";if(!A.ch&&bolt&&dP>12){a.hun*=.6;setAct(a,"alert",{dur:rr(4,7),from:P});break}
      if(!A.ch){const ap=dP>14;if(!ap)A.sk=(A.sk||0)+dt;if(!ap&&(dP<=9||A.sk>12)||bolt)A.ch=1;else A.dur+=dt}
      A.np=A.ch&&!a.path?(A.np||0)+dt:0;
      const md=A.ch?0:dP>14?2:1;if(md!==A.md){A.md=md;A.rt=0}A.stalk=md===1?1:0;
      if((A.rt-=dt)<0){A.rt=.5;const[px,pz]=navSnap(P.x,P.z,a.r+.2,true);goTo(a,px,pz,md===0?sp.chase:md===1?sp.walk*.55:sp.walk)}W2.ly=0;
      A.sl=a.v<.1&&A.t>4?(A.sl||0)+dt:0;
      if(A.t>A.dur||dP<2.2||A.t>100||A.ch&&dP>22||A.np>1.2||A.sl>3){a.hun=0;setAct(a,"alert",{dur:rr(4,7),from:P})}}break;
  case"browse":if(arrived&&A.leaf){a.fy=A.leaf.yaw;const L=A.leaf,chew=Math.sin(t*4.5)*.03*s;W2.mode=1;W2.M.set(L.x+Math.sin(L.yaw)*-.15+chew,L.y-.05,L.z+Math.cos(L.yaw)*-.15);
      W2.f.set(Math.sin(a.yaw),.45,Math.cos(a.yaw));a.hun=Math.max(0,a.hun-dt*.03)}break;
  case"patrol":if(!a.path){if(A.wp>=A.pts.length)A.t=A.dur+1;else{const p=A.pts[A.wp++];goTo(a,p[0],p[1],sp.walk)}}W2.ly=0;break;
  case"alert":case"flee":{const L=A.from;if(L){const ang=wrapA(Math.atan2(L.x-a.x,L.z-a.z)-a.yaw);W2.ly=cl(ang,-1.2,1.2);W2.lp=.18}
      /* alert, it turns to face the lion if it is behind; at the end of its run it stops and turns to watch it */
      if(A.k==="alert"&&!a.path)a.fy=L&&!a.lion&&Math.abs(wrapA(Math.atan2(L.x-a.x,L.z-a.z)-a.yaw))>1.1?Math.atan2(L.x-a.x,L.z-a.z):null;
      if(A.k==="flee"&&!a.path){if(L&&!a.mother)setAct(a,"alert",{dur:rr(4,7),from:L});else A.t=A.dur+1}}break;
  /* standing: the head carried a little low, now and then raised to look round; a ruminant's jaw working on the cud */
  case"stand":if(arrived){if(a.lkP>-.02)a.lkP=-.1;if(A.cud&&M.jaw>=0)a.jaw=.05+.05*Math.sin(t*7.5+a.tw)}break;
  case"follow":{const Mo=a.mother;if(Mo&&Mo.act&&a.v<.2){if(Mo.act.k==="drink"&&!Mo.path&&M.tr){const sk=_b1.set(Math.sin(Mo.yaw),0,Math.cos(Mo.yaw));
        W2.tr=((A.t%6)/6<.5)?1:2;W2.T.set(a.x+sk.x*(sp.reach*s+.4),POND.wy-.05,a.z+sk.z*(sp.reach*s+.4));if(pondD(W2.T.x,W2.T.z)>0)W2.tr=0;a.fy=Mo.yaw}
      else if(Mo.act.k==="graze"&&M.tr){W2.tr=((A.t%5)/5<.6)?1:2;W2.T.set(a.x+f.x*sp.gr*s,gS(a.x+f.x*sp.gr*s,a.z+f.z*sp.gr*s)+.05,a.z+f.z*sp.gr*s)}
      else if(Mo.act.k==="graze"&&!Mo.path&&(A.t%7)<4.5)mouthDown(sp.gr*s,null,.35)}}break}}
/* the grass round the sixteen animals nearest the camera bends away from them */
const _anS=[];
function grassPush(){const cam=_cl,arr=grU.uAn.value;_anS.length=0;for(const a of AG)_anS.push([(a.x-cam.x)**2+(a.z-cam.z)**2,a]);_anS.sort((p,q)=>p[0]-q[0]);
  for(let i=0;i<16;i++){const e=_anS[i];if(!e){arr[i].set(0,0,0,0);continue}const a=e[1];arr[i].set(a.x,a.z,(a.r*1.25+.25)*(1+.5*a.down),.7+.5*a.down)}}
let _aiT=0;
/* the body level by how tall the animal stands on the screen, in the screen's own pixels (devPx: the lens, the zoom, the
   drawing buffer, and the buffer's scale-down on a dense phone screen all count), so a big animal far off keeps its shape and
   a small one near by sheds what no pixel shows. An animal 50 px tall or more is drawn whole (LOD0, LOD1), the mid level from
   16 px, LOD2 below; the proxy only ever draws into the shadow map and the mirror. T: the heights above which each finer level
   is drawn; a level is only left 10 % past its threshold. snap skips that, for a still camera. A phone's pixels are a third
   the size: LOD0 there only past 560 of them (a fifth of the screen, as 200 is on a desktop), LOD1 below */
/* on a phone a procedural body (a stand-in before its model lands) takes the overview level below 36 px: a smaller screen, the
   same detail per pixel */
const LOD_H=MOB?[560,48,16]:[200,48,16],LOD_HP=MOB?[48,36]:[48,16];
const lvOf=(px,T,k)=>{for(let i=0;i<T.length;i++)if(px>T[i]*k)return i;return T.length};
const pickLv=(px,lv,T,snap)=>{if(snap||lv<0)return lvOf(px,T,1);const fi=lvOf(px,T,1.1),co=lvOf(px,T,.9);return lv>fi?fi:lv<co?co:lv};
function animalSz(a){if(a._sz!=null)return;const b=GEO[a.geo];
  /* a model-only body: its fitted height and its length nose to tail */
  if(!b){const C=MODELS[a.geo];a._h=C.h;a._sz=(C.h+C.len*1.26)*.5}else{if(!b.boundingBox)b.computeBoundingBox();const s=b.boundingBox.getSize(_v2);a._h=s.y;a._sz=(s.y+Math.max(s.x,s.z))*.5}}
/* a model out of view is not drawn (level 4; its shadow and reflection are the stand-in's), a lion out of view takes the
   last level: the eye's cone (the screen's diagonal, the animal's own size and some 15° more,
   20° to leave it again) so a turn of the view has it back in its full body before it is on the screen. The models in view
   share a triangle budget beside the lions: past it the ones smallest on the screen step down a level, never below the mid
   one (a phone puts a whole herd at its finest from the rock top) */
/* the share of a sphere's outline (island metres) that falls on the screen, from a 9 x 9 grid over its disc; _osA is
   left holding the share of the screen that part covers */
const _osV=new V3();let _osA=0;
function onScr(x,y,z,r){_osV.set(x,y,z).applyMatrix4(W.matrixWorld).applyMatrix4(De.matrixWorldInverse);const zc=-_osV.z;if(zc<.05){_osA=1;return 1}
  const P=De.projectionMatrix.elements,R=r*W.matrixWorld.getMaxScaleOnAxis(),cx=P[0]*_osV.x/zc,cy=P[5]*_osV.y/zc,rx=P[0]*R/zc,ry=P[5]*R/zc;
  let n=0,m=0;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){if(i*i+j*j>16)continue;n++;const u=cx+rx*i/4,v=cy+ry*j/4;if(u>-1&&u<1&&v>-1&&v<1)m++}
  _osA=m/n*Math.PI*rx*ry/4;return m/n}
onScr.area=()=>_osA;
const LOD_B=MOB?48000:130000,_fwL=new V3(),_fpL=new V3(),_lodW=[];
function animalLod(snap,dt){_cl.copy(De.position);W.worldToLocal(_cl);dbsNow();const k=devK();
  De.getWorldDirection(_fwL);_fpL.copy(De.position).add(_fwL);W.worldToLocal(_fpL);_fwL.subVectors(_fpL,_cl).normalize();
  const tf=Math.tan(De.fov*Math.PI/360),half=Math.atan(tf*Math.sqrt(1+De.aspect*De.aspect));_lodW.length=0;
  for(const a of AG){animalSz(a);const cy=(a.md&&a.md.gy!=null?a.md.gy:gH(a.x,a.z))+a._sz*a.s*.5,d=Math.hypot(a.x-_cl.x,a.z-_cl.z,cy-_cl.y),px=a.px=scrPx(a._h*a.s,d)*k;
    if(a.md){const D=a.md,rad=a._sz*a.s;
      if(!D.lt)D.lt=MD_LV.map(n=>D.L[n]?D.L[n].geometry.index.count/3:0);
      const cs=((a.x-_cl.x)*_fwL.x+(cy-_cl.y)*_fwL.y+(a.z-_cl.z)*_fwL.z)/Math.max(d,1e-3);
      a.inV=d<rad*2.5||Math.acos(cl(cs,-1,1))<half+Math.asin(Math.min(1,rad*1.2/d))+(a.inV===false?.26:.35);
      a._lv=QX.lvCap!=null?QX.lvCap:a.inV?pickLv(px,D.lv,LOD_H,snap):a.lion?3:4;if(a._lv===2&&!D.L.LODM)a._lv=3;
      /* one standing mostly outside the frame (under half of its outline on the screen, and that part a corner of
         the screen, not the male filling a phone's) is drawn a level coarser: the lioness at the edge of the close look */
      if(QX.lvCap==null&&a.inV&&a._lv===0&&d>rad*1.5){const f=onScr(a.x,cy,a.z,rad*.5),o=a.off?1.2:1;a.off=f<.5*o&&_osA<.08*o;if(a.off)a._lv=1}else a.off=false;
      if(QX.lvCap==null&&a.inV&&!a.lion)_lodW.push(a);continue}
    if(!GEO[a.geo])continue;
    const g=a.m.geometry,lv=g===GEOF[a.geo]?2:g===GEOL[a.geo]?1:0,want=pickLv(px,lv,LOD_HP,snap);if(want!==lv)a.m.geometry=[GEO,GEOL,GEOF][want][a.geo]}
  /* the ranking favours the level an animal already has, so two of a size do not trade levels back and forth */
  if(_lodW.length){for(const a of _lodW)a._rk=a.px*(a.md.lv>=0&&a.md.lv<=a._lv?1.15:1);
    _lodW.sort((p,q)=>p._rk-q._rk);
    /* the one the view is on, filling the screen, keeps its finest outside the budget */
    if(_lodW[_lodW.length-1].px>LOD_H[0]*2)_lodW.pop();let sum=0;for(const a of _lodW)sum+=a.md.lt[a._lv];
    for(let pass=0;pass<2&&sum>LOD_B;pass++)for(const a of _lodW){if(sum<=LOD_B)break;if(a._lv>=2)continue;const D=a.md,n=a._lv===1&&!D.L.LODM?3:a._lv+1;sum+=D.lt[n]-D.lt[a._lv];a._lv=n}
    /* a phone with a herd crowding the view still over it: the smallest of those under a tenth of LOD0's height (56 px) go on down
       to the coarse level */
    if(MOB)for(const a of _lodW){if(sum<=LOD_B)break;if(a._lv!==2||a.px>LOD_H[0]*.1)continue;sum+=a.md.lt[3]-a.md.lt[2];a._lv=3}}
  for(const a of AG)if(a.md){mdLv(a,a._lv,!snap&&a._lv!==4&&a.md.lv!==4);mdFade(a,snap?1e3:dt||0)}}
function animalsUpdate(dt,t){if(!AG.length)return;
  _aiT+=dt;for(const a of AG){a.think-=dt;if(a.think<0){a.think=.5;think(a,.5)}}
  animalLod(false,dt);
  for(const a of AG)steer(a,dt);separate();
  for(const a of AG){RKY=a.lion?1e9:-1e9;perform(a,dt,t);const g=bodyPose(a,dt,t);legsPose(a,dt,g);headPose(a,dt,t);trunkPose(a,dt,t);tailPose(a,dt,t);if(!a.md)a.P.upload()}RKY=1e9;
  mdUpdate(dt);grassPush()}
UPD.push(animalsUpdate);
/* the pond's mirror: an animal is drawn into it only if some point of it, seen in the water from the eye E (island metres),
   lands inside the pond and the bank between that spot and the animal does not hide it. From the default view most of the
   island lies behind the near bank, so this keeps only the few at the far shore. on(E) hides, on(null) restores. */
const _mrH=[],_mrP=new V3(),_mrS=[[0,1,0],[0,.55,0],[1,.75,0],[-1,.75,0],[0,.9,1]];
function mirSees(E,px,py,pz){const wy=POND.wy;if(py<=wy+.02||E.y<=wy)return false;
  /* the reflected point lies as far under the water as the real one stands above it */
  const ry=2*wy-py,t=(E.y-wy)/(E.y-ry),wx=E.x+(px-E.x)*t,wz=E.z+(pz-E.z)*t;if(pondD(wx,wz)>.25)return false;
  for(let k=1;k<12;k++){const u=k/12,x=wx+(px-wx)*u,z=wz+(pz-wz)*u,y=wy+(py-wy)*u;if(gH(x,z)>y+.05)return false}
  return true}
function mirCull(E){
  if(!E){for(const a of _mrH)a.mp.visible=true;_mrH.length=0;return}
  for(const a of AG){if(!a.mp.visible||!a.mp.geometry)continue;const bs=a.mp.geometry.boundingSphere||(a.mp.geometry.computeBoundingSphere(),a.mp.geometry.boundingSphere);
    const g=gS(a.x,a.z),h=(bs.center.y+bs.radius*.8)*a.s,r=bs.radius*.7*a.s,dx=a.x-E.x,dz=a.z-E.z,dl=Math.hypot(dx,dz)||1,lx=-dz/dl,lz=dx/dl;
    let vis=false;for(const[l,f,fw]of _mrS){const fx=Math.sin(a.yaw)*fw*r,fz=Math.cos(a.yaw)*fw*r;
      if(mirSees(E,a.x+lx*l*r+fx,g+h*f,a.z+lz*l*r+fz)){vis=true;break}}
    if(!vis){a.mp.visible=false;_mrH.push(a)}}}
/* the buffalo herd: two bulls, four cows and a calf at its mother's flank, each a little different in size and coat (the calf
   the cow's model, half size and red-brown) */
const BUF=[["bufB",1.08,1,[1,1,1]],["bufB",1.03,1,[1.08,1.06,1.04]],["bufF",.97,0,[1,1,1]],["bufF",.93,0,[1.1,1.04,.98]],["bufF",.95,0,[.92,.92,.94]],["bufF",.99,0,[1.05,1,.96]]];
function mkBuffalo(H){const n=BUF.length,out=[];
  BUF.forEach(([g,s,m,tint],i)=>{const an=.6+i/n*TAU,d=i&1?2.8:1.6;
    out.push(mkAgent("buffalo",g,{x:H[0]+Math.cos(an)*d,z:H[1]+Math.sin(an)*d,home:H,s,male:!!m,tint}))});
  const mom=out[3];mkAgent("buffalo","bufC",{x:mom.x-1.2,z:mom.z+.6,s:.5,mother:mom,home:H,tint:[1.3,1.02,.84]});return out}
/* ---------- build: one mesh per species (and sex where they differ), then the herds ---------- */
BUILD.push(async()=>{
  const list=[["elephant",()=>SPECIES.elephant()],["giraffe",()=>SPECIES.giraffe()],["zebra",()=>SPECIES.zebra()],["bufB",()=>SPECIES.buffalo()],
    ["bufF",()=>SPECIES.buffalo()],["bufC",()=>SPECIES.buffalo()],["lionM",()=>SPECIES.lion(true)],["lionF",()=>SPECIES.lion(false)]];
  for(const[k,f]of list){mkGeo(k,f());await yieldT()}
  const H=HOME;
  /* a cow and her calf, one giraffe, a small loose group of zebra, a buffalo herd between the plain and the pond: few
     enough that each reads on its own from the orbit camera */
  const mom=mkAgent("elephant","elephant",{x:-5,z:2.5,home:H.ele,s:1.04});
  mkAgent("elephant","elephant",{x:-3.6,z:4.6,s:.44,mother:mom,home:H.ele,tint:[1.05,1.03,1.02]});
  mkAgent("giraffe","giraffe",{x:-11,z:-6,home:H.gir});
  const ring=(cx,cz,n,r,a0)=>Array.from({length:n},(_,i)=>{const a=a0+i/n*TAU+rr(-.4,.4),d=r*rr(.7,1.15);return[cx+Math.cos(a)*d,cz+Math.sin(a)*d]});
  /* no two zebras quite alike: size, and a coat a shade darker or lighter, the white a little warmer or cooler (a fixed table,
     so the seeded layout after them is unchanged) */
  const ZT=[[1.03,1,.94],[.93,.94,.95],[1.04,1.03,1.01]];
  ring(H.herd[0]-4.5,H.herd[1]+.5,3,2.2,.3).forEach(([x,z],i)=>mkAgent("zebra","zebra",{x,z,home:H.herd,s:rr(.95,1.04),tint:ZT[i]}));
  mkBuffalo(H.buf);
  mkAgent("lion","lionM",{x:LION_BEDS[0][0],z:LION_BEDS[0][1],yaw:LION_BEDS[0][2],home:H.lion,male:true,lie:true});mkAgent("lion","lionF",{x:LION_BEDS[1][0],z:LION_BEDS[1][1],yaw:LION_BEDS[1][2],home:H.lion,lie:true});
  /* the pride is found lying up on its rock, neither hungry nor thirsty yet */
  for(const a of AG)if(a.lion){a.hun=rr(.1,.45);a.thr=rr(0,.2);startAct(a,"rest")}
  for(const a of AG){if(a.lion)setAct(a,"rest",{dur:rr(40,90),pose:a.male?0:1});}
  for(let i=0;i<40;i++)animalsUpdate(1/30,i/30);onSer(W)});
QX.AG=AG;QX.gS=gS;QX.rkH=rkH;QX.NAV=NAV;QX.LION_BEDS=LION_BEDS;QX.navPath=navPath;QX.GEO=GEO;QX.lod=()=>animalLod(true);QX.BOULD=BOULD;QX.TREES=TREES;QX.SHRUBS=SHRUBS;QX.TERMITE=TERMITE;QX.act=(i,k)=>{const a=AG[i];if(a)startAct(a,k)};QX.clear=(x,z,l)=>clear(x,z,!!l);QX.capGap=(i,j)=>capGap(AG[i],AG[j]).g;QX.inIsland=inIsland;QX.solo=l=>{for(let i=0;i<AG.length;i++)AG[i].m.visible=AG[i].mp.visible=!l||l.includes(i)};

/* ---------------- dust: puffs kicked up where a hoof strikes the ground faster than a walk ----------------
   A ring of soft sprites drawn by the main camera only: each puff is let go at the struck spot, drifts back and up, swells
   and thins out over a few seconds and leans downwind. None on the rock; a hoof in the water rings it instead. The rains
   and wet ground lay it, the dry season raises more. The feet pass (56f-feet.js) calls hoofDown on each strike; an animal
   it is not planting (the far level, lying, the procedural bodies) still puffs by its pace. */
const DUST={n:MOB?160:320,i:0,acc:new Map(),U:{uT:{value:0},uPx:{value:300},uCol:{value:new C3(.6,.5,.38)},uFogC:{value:new C3()},uFn:{value:1e4},uFf:{value:2e4},
  uWd:{value:new V3()}},t:0};
(function buildDust(){const N=DUST.n,g=new T.BG();
  g.setAttribute("position",new T.BA(new Float32Array(N*3),3));
  g.setAttribute("aB",new T.BA(new Float32Array(N*4).fill(-99),4));g.setAttribute("aV",new T.BA(new Float32Array(N*4),4));
  const m=new T.SM({uniforms:DUST.U,transparent:true,depthWrite:false,
    vertexShader:`uniform float uT,uPx,uFn,uFf;uniform vec3 uWd;attribute vec4 aB,aV;varying float vA,vFg;varying vec2 vR;
      void main(){float L=aB.w,age=uT-aV.w,u=age/L;vec3 p=position;
        if(u<0.||u>1.){gl_Position=vec4(2,2,2,1);gl_PointSize=0.;return;}
        float e=(1.-exp(-age*1.8))/1.8;p+=aB.xyz*e+vec3(0,.22*age,0)+uWd*age;
        vec4 mv=modelViewMatrix*vec4(p,1.);float sz=aV.x*(.35+.95*sqrt(u));
        vA=aV.y*smoothstep(0.,.12,u)*(1.-u)*(1.-u);vR=aV.zw;vFg=smoothstep(uFn,uFf,-mv.z);
        gl_Position=projectionMatrix*mv;gl_PointSize=min(sz*uPx/-mv.z,256.);if(gl_PointSize<1.)vA*=gl_PointSize;}`,
    fragmentShader:`uniform vec3 uCol,uFogC;varying float vA,vFg;varying vec2 vR;
      void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;
        /* a lumpy edge: a few lobes turned by the puff's own seed */
        float a=atan(c.y,c.x)+vR.x*6.283,lb=.82+.12*sin(a*3.+vR.y*9.)+.06*sin(a*5.-vR.x*7.);
        float al=vA*pow(1.-smoothstep(.15*lb,lb,r),1.6);if(al<.004)discard;
        gl_FragColor=vec4(mix(uCol*(.9+.2*c.y),uFogC,vFg),al);}`});
  m.customProgramCacheKey=()=>"serDust";
  const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=6;pts.userData.L5=1;W.add(pts);DUST.pts=pts})();
function dustPuff(x,y,z,vx,vz,sz,al){const D=DUST,g=D.pts.geometry,i=D.i++%D.n,P=g.attributes.position,B=g.attributes.aB,V=g.attributes.aV;
  P.setXYZ(i,x,y,z);B.setXYZW(i,vx+(rnd()-.5)*.25,.12+.25*rnd(),vz+(rnd()-.5)*.25,2.2+1.8*rnd());V.setXYZW(i,sz*(.7+.6*rnd()),al,rnd(),D.t);
  P.needsUpdate=B.needsUpdate=V.needsUpdate=true}
const dustDry=()=>(1-cl(WX.wet*1.6+WX.rain*2,0,1))*(1.15-.55*SEA.gE);
const feetOn=a=>a.md?a.md.rig&&a.md.rig.feet.length&&a.md.lv<=1&&a.md.rig.w>.5:true;
function hoofDown(a,x,z){if(!a.mp.visible)return;
  hoofPrint(a,x,z);
  if(pondD(x,z)<WET_M){if(gS(x,z)<POND.wy+.03&&a.v>.05&&rnd()<.7)ripple(x,z,.3+.25*Math.min(1,a.v/2));wetLegs(a,x,z);return}
  const sp=a.sp,k=ss(sp.walk*1.5,sp.trot*1.1,a.v),dry=dustDry();if(k<=0||dry<=.05||rkH(x,z)>-90)return;
  const f=Math.sin(a.yaw),h=Math.cos(a.yaw);let n=k*dry*(1.2+1.4*a.r)*(MOB?.6:1);
  for(;n>0;n--){if(n<1&&rnd()>n)break;
    dustPuff(x+(rnd()-.5)*.15,gS(x,z)+.05*a.s,z+(rnd()-.5)*.15,-f*a.v*.3,-h*a.v*.3,(.45+.7*a.r)*(.7+.5*k),.2+.26*k)}}
UPD.push((dt,t)=>{const D=DUST,U=D.U;D.t+=dt;U.uT.value=D.t;
  const dry=dustDry();
  if(dt>0&&dry>.05)for(const a of AG){if(!a.mp.visible||a.v<.5||feetOn(a))continue;const sp=a.sp,k=ss(sp.walk*1.5,sp.trot*1.1,a.v);if(k<=0)continue;
    let c=(D.acc.get(a)||0)+dt*k*dry*(9+12*a.r)*(MOB?.6:1);
    while(c>=1){c-=1;const f=Math.sin(a.yaw),h=Math.cos(a.yaw),bk=a.r*(.4+.5*rnd()),sd=(rnd()-.5)*a.r*1.1,x=a.x-f*bk+h*sd,z=a.z-h*bk-f*sd;
      if(rkH(x,z)>-90||pondD(x,z)<1)continue;
      dustPuff(x,gS(x,z)+.08*a.s,z,-f*a.v*.35,-h*a.v*.35,(.6+.9*a.r)*(.7+.5*k),.22+.26*k)}
    D.acc.set(a,c)}
  U.uWd.value.set(WIND.x,0,WIND.z).multiplyScalar(.25+.5*cl(WIND.d,0,1.2));
  const sc=W.matrixWorld.getMaxScaleOnAxis(),H=Cn?Cn.domElement.height:720;U.uPx.value=De.projectionMatrix.elements[5]*H/2*sc;
  /* the red-brown of the soil, lit by the day; a low sun warms it, the night all but puts it out */
  const lf=(.3+.7*cl((LK.day||0)+.7*((LK.sunrise||0)+(LK.sunset||0)),0,1))*(1-.3*WX.ovc)*(1-.85*(LK.night||0)),wm=(LK.sunrise||0)+(LK.sunset||0);
  U.uCol.value.setRGB(.56*lf*(1+.18*wm),.45*lf,.33*lf*(1-.15*wm));
  if(Jt.fog){U.uFogC.value.copy(Jt.fog.color);U.uFn.value=Jt.fog.near;U.uFf.value=Jt.fog.far}});
QX.DUST=DUST;

/* ---------------- wet from the waterhole ----------------
   An animal whose hooves stand in the water (or the mud at its edge) is wet up its legs to a line a little above the
   surface, higher if it splashed in at a pace; one that drinks has a wet muzzle (the elephant its trunk's end). Both dry
   over half a minute to a minute, each animal at its own rate, the line sinking as they do. The model skin (56-models.js)
   draws it darker and glossier; these are its values, in world space, set again before each animal's draw. */
const _wv=new V3();
function wetInit(a){return a.wt||(a.wt={leg:0,rel:0,mz:0,dr:rr(30,60),l:new T.V4(0,-1e4,0,1),m:new T.V4(0,-1e4,0,.01)})}
/* a hoof at (x, z) in the water or the mud at its edge (pondD under WET_M): the line from the surface (or the mud) up,
   relative to the ground under the body; on the mud only the hoof and a hand's breadth over it */
const WET_M=.45;
function wetLegs(a,x,z){const w=wetInit(a),g=gS(x,z),d=Math.max(0,POND.wy-g),inW=g<POND.wy+.03,
    rel=Math.max(g,POND.wy)+(inW?.05+(a.v>.4?.08:0):.08)*a.s+d*.5-gS(a.x,a.z);
  w.rel=w.leg>.05?Math.max(w.rel,rel):rel;w.leg=1}
UPD.push(dt=>{const sc=W.matrixWorld.getMaxScaleOnAxis();
  for(const a of AG){const D=a.md;if(!D){wetBody(a,dt,sc);continue}const w=wetInit(a),R=D.rig;
    if(R&&R.w>.5){for(const f of R.feet)if(f.on&&pondD(f.L.x,f.L.z)<WET_M)wetLegs(a,f.L.x,f.L.z)}
    else{const fx=Math.sin(a.yaw),fz=Math.cos(a.yaw);for(const k of[.75,-.6]){const x=a.x+fx*a.r*k,z=a.z+fz*a.r*k;if(pondD(x,z)<WET_M)wetLegs(a,x,z)}}
    const tipB=R&&R.tr?R.trTip:D.head;
    if(R&&R.dk>.6&&tipB)w.mz=1;
    if(dt>0){w.leg=Math.max(0,w.leg-dt/w.dr);w.mz=Math.max(0,w.mz-dt/(w.dr*.7));if(w.leg>0)w.rel-=dt*.003*a.s}
    if(w.leg<=0&&w.mz<=0){w.l.x=w.l.z=0;continue}
    _wv.set(a.x,gS(a.x,a.z)+w.rel,a.z).applyMatrix4(W.matrixWorld);
    w.l.set(ss(0,.6,w.leg),_wv.y,ss(0,.6,w.mz),.035*a.s*sc);
    if(tipB&&w.mz>0){if(R.tr)_wv.setFromMatrixPosition(tipB.matrixWorld);else if(D.fit.tip)_wv.copy(D.fit.tip).applyMatrix4(tipB.matrixWorld);else _wv.setFromMatrixPosition(tipB.matrixWorld);
      w.m.set(_wv.x,_wv.y,_wv.z,(R.tr?.5:.13*D.C.len)*a.s*sc)}}});
/* a procedural body (52-species.js): its planted feet in the water, and its mouth at the waterline while it drinks; the
   values go straight into its skin's uniforms */
const _wm=new V3();
function wetBody(a,dt,sc){const w=wetInit(a),U=a.P.U;
  if(a.mp.visible){for(const L of a.legs)if(L.init&&!L.sw&&pondD(L.F.x,L.F.z)<WET_M)wetLegs(a,L.F.x,L.F.z);
    if(a.act&&a.act.k==="drink"&&a.want.mode===1&&a.want.M.y<POND.wy+.05)w.mz=1}
  if(dt>0){w.leg=Math.max(0,w.leg-dt/w.dr);w.mz=Math.max(0,w.mz-dt/(w.dr*.7));if(w.leg>0)w.rel-=dt*.003*a.s}
  if(w.leg<=0&&w.mz<=0){U.uWl.value.x=U.uWl.value.z=0;return}
  _wv.set(a.x,gS(a.x,a.z)+w.rel,a.z).applyMatrix4(W.matrixWorld);
  U.uWl.value.set(ss(0,.6,w.leg),_wv.y,ss(0,.6,w.mz),.035*a.s*sc);
  if(w.mz>0){a.P.pt(a.M.head,a.M.mouth,_wm).applyMatrix4(W.matrixWorld);U.uWm.value.set(_wm.x,_wm.y,_wm.z,.2*a.s*sc)}}
/* debug: soak animal i (legs to h metres above its ground, and its muzzle) */
QX.wet=(i,h)=>{const a=AG[i],w=wetInit(a);w.leg=w.mz=1;w.rel=h==null?.35*a.s:h};

/* ---------------- birds in the air and butterflies over the flowers ----------------
   Vultures ride thermals in wide circles above the island and now and then glide down to a baobab or acacia branch, sit,
   and beat back up; lilac-breasted rollers sit on the acacia crowns and hop from tree to tree in short flapping arcs.
   Each bird is one skinned mesh (body, head, two-part wings, tail) posed here: wing beat, glide, bank into turns, fold
   when perched. All of them roost at night and through heavy rain. */
const FB=[],_fq3=new Q4(),_fq=new Q4(),_fq2=new Q4(),_fv=new V3(),_fv2=new V3(),_fe=new Q4();
const ZX=new V3(1,0,0),ZY=new V3(0,1,0),ZZ=new V3(0,0,1);
const VUL_C=[[-2,-1],[4,2],[-8,3]];
function perchFree(b,pool){const used=FB.filter(o=>o!==b&&o.perch).map(o=>o.perch);
  for(let i=0;i<20;i++){const p=pool[(rnd()*pool.length)|0];if(p&&!used.some(u=>Math.hypot(u.x-p.x,u.z-p.z)<1.2))return p}return null}
function mkBird(k,geo,o){const D=SPD[geo],s=o.s||1,P=new Pose(D.R,s);
  const m=new T.Mesh(GEO[geo],skinMat(D.pat,P.U,null));m.customDepthMaterial=skinDepth(P.U);m.castShadow=true;m.frustumCulled=false;m.userData.refl=1;W.add(m);
  const b={k,g:geo,m,P,s,pos:new V3(o.x,o.y,o.z),vel:new V3(),yaw:rnd()*TAU,pitch:0,bank:0,flap:rnd(),fA:0,fold:0,mode:o.mode,t:rr(4,20),
    c:o.c,cr:o.cr||12,ca:rnd()*TAU,ch:o.ch||14,dir:rnd()<.5?1:-1,perch:null,from:new V3(),to:new V3(),u:0,dur:1,hop:0};
  FB.push(b);return b}
/* a flight from where the bird is to a perch: a curve that drops in from above and flares at the end */
function flyTo(b,p,dur,hop){b.mode="flyto";b.from.copy(b.pos);b.to.set(p.x,p.y,p.z);b.u=0;b.dur=dur;b.hop=hop;b.perch=p}
/* a bird drawn under 64 screen pixels across (its span; its body is a fraction of that) draws its coarse body, as the animals on the ground do */
/* and so does one well outside the eye's cone (its shadow and its reflection are of that size anyway) */
const _fwB=new V3();
function birdLod(){const k=devK();De.getWorldDirection(_fwB);_fv.copy(De.position).add(_fwB);W.worldToLocal(_fv);_fwB.subVectors(_fv,_cl).normalize();
  const half=Math.atan(Math.tan(De.fov*Math.PI/360)*Math.sqrt(1+De.aspect*De.aspect));
  for(const b of FB){const G=GEO[b.g];if(b._sz==null){if(!G.boundingBox)G.computeBoundingBox();const s=G.boundingBox.getSize(_fv2);b._sz=Math.max(s.x,s.y,s.z)}
  const d=b.pos.distanceTo(_cl),px=scrPx(b._sz*b.s,d)*k,lo=b.m.geometry===GEOL[b.g];
  const cs=_fv.subVectors(b.pos,_cl).dot(_fwB)/Math.max(d,1e-3),off=d>b._sz*b.s*2&&Math.acos(cl(cs,-1,1))>half+Math.asin(Math.min(1,b._sz*b.s/d))+(lo?.35:.45);
  if(lo&&px>70&&!off)b.m.geometry=G;else if(!lo&&(px<58||off))b.m.geometry=GEOL[b.g]}}
function birdsUpdate(dt,t){if(!FB.length)return;birdLod();const roost=(LK.night||0)>.55||WX.rain>.6;
  for(const b of FB){b.t-=dt;const vul=b.k==="vulture";let fl=0,gl=0;const p0=_fv2.copy(b.pos);
    if(b.mode==="soar"){const sp=vul?2.4:3.2;b.ca+=b.dir*sp/b.cr*dt;
      /* the thermal drifts downwind and the circle breathes */
      const cr=b.cr*(1+.15*Math.sin(t*.07+b.ch)),cx=b.c[0]+WIND.x*3*Math.sin(t*.01),cz=b.c[1]+WIND.z*3*Math.sin(t*.01);
      const ty=b.ch+2*Math.sin(t*.05+b.cr);_fv.set(cx+Math.cos(b.ca)*cr,ty,cz+Math.sin(b.ca)*cr);
      b.pos.lerp(_fv,Math.min(1,dt*1.5));gl=1;fl=Math.max(0,Math.sin(t*.4+b.cr*3)-.85)*6;
      if(b.t<0||roost){const p=perchFree(b,vul?PERCH:PERCH.filter(q=>q.y>3));if(p&&(roost||rnd()<.5))flyTo(b,p,Math.hypot(p.x-b.pos.x,p.z-b.pos.z)/(vul?3.2:4)+2,vul?0:1);else b.t=rr(20,50)}}
    else if(b.mode==="flyto"){b.u=Math.min(1,b.u+dt/b.dur);const u=b.u,e=u*u*(3-2*u);
      b.pos.lerpVectors(b.from,b.to,e);b.pos.y+=Math.sin(Math.PI*u)*(b.hop?1.6:-Math.max(0,b.from.y-b.to.y)*.25)+(b.hop?0:(1-e)*0);
      fl=b.hop?1:u>.75?1.2:.25;gl=b.hop?0:u<.75?1:0;
      if(u>=1){b.mode="perch";b.pos.copy(b.to);b.t=vul?rr(25,60):rr(6,18);b.vel.set(0,0,0)}}
    else if(b.mode==="perch"){b.fold=Math.min(1,b.fold+dt*1.6);
      if(b.t<0&&!roost){if(vul){b.mode="climb";b.u=0;b.perch=null}
        else{const p=perchFree(b,PERCH.filter(q=>q.y>3));if(p&&p!==b.perch)flyTo(b,p,Math.max(1.2,Math.hypot(p.x-b.pos.x,p.z-b.pos.z)/4.5),1);else b.t=rr(4,10)}}}
    else if(b.mode==="climb"){b.u+=dt;fl=1.4;b.pos.y+=dt*(1.2+b.u*.2);b.pos.x+=Math.sin(b.yaw)*dt*2.4;b.pos.z+=Math.cos(b.yaw)*dt*2.4;
      if(b.pos.y>b.ch-1){b.mode="soar";b.t=rr(25,70);b.ca=Math.atan2(b.pos.z-b.c[1],b.pos.x-b.c[0])}}
    if(b.mode!=="perch")b.fold=Math.max(0,b.fold-dt*3);
    /* heading from the path flown, bank into the turn, pitch with the climb */
    if(b.mode!=="perch"){b.vel.subVectors(b.pos,p0).divideScalar(Math.max(dt,1e-4));const vh=Math.hypot(b.vel.x,b.vel.z);
      if(vh>.05){const ny=Math.atan2(b.vel.x,b.vel.z),dy=wrapA(ny-b.yaw);b.yaw=wrapA(b.yaw+dy*Math.min(1,dt*6));b.bank+=(cl(-dy/Math.max(dt,1e-3)*.35,-.7,.7)-b.bank)*Math.min(1,dt*3)}
      b.pitch+=(cl(-Math.atan2(b.vel.y,Math.max(vh,.3)),-.6,.6)-b.pitch)*Math.min(1,dt*3)}
    else{b.bank*=.9;b.pitch*=.9;if(b.perch&&b.perch.t){const tr=b.perch.t;b.yaw+=wrapA(Math.atan2(b.pos.x-tr.x,b.pos.z-tr.z)-b.yaw)*Math.min(1,dt)}}
    b.fA+=((fl>0?Math.min(1,fl):0)-b.fA)*Math.min(1,dt*4);b.flap+=dt*(vul?1.6:6.5)*(.4+b.fA);
    posBird(b,t,gl)}}
function posBird(b,t,gl){const P=b.P,s=b.s,L=b.k==="vulture"?.95:.3;
  _fq.setFromAxisAngle(ZY,b.yaw).multiply(_fe.setFromAxisAngle(ZX,b.pitch)).multiply(_fe.setFromAxisAngle(ZZ,b.bank));
  const bobY=b.mode==="perch"?0:-Math.sin(b.flap*TAU)*.03*L*b.fA;
  P.root(0,_fv.set(0,0,-.1*L*s).applyQuaternion(_fq).add(b.pos).add(_fv2.set(0,bobY,0)),_fq);
  /* perched, the bird sits with the body tipped up and looks about */
  const look=b.mode==="perch"?Math.sin(t*.7+b.cr)*.6:0;_fq2.setFromAxisAngle(ZY,look);P.loc(1,_fq2);
  const beat=Math.sin(b.flap*TAU),glide=.12*gl;
  for(let sd=0;sd<2;sd++){const sg=sd?-1:1,i1=2+sd*2,i2=3+sd*2;
    const up=(beat*.85*b.fA+glide)*(1-b.fold),fold=b.fold;
    _fq2.setFromAxisAngle(ZZ,sg*up);const qf=_fq3.setFromAxisAngle(ZY,sg*1.35*fold);_fq2.multiply(qf);
    P.loc(i1,_fq2);const lag=Math.sin(b.flap*TAU-.9)*.5*b.fA*(1-fold);
    _fq2.setFromAxisAngle(ZZ,sg*lag);_fq2.multiply(qf.setFromAxisAngle(ZY,sg*1.6*fold));P.loc(i2,_fq2)}
  _fq2.setFromAxisAngle(ZX,-.1*(1-b.fold)+.25*b.fold);P.loc(6,_fq2);P.upload()}
UPD.push(birdsUpdate);

/* ----- butterflies: a pair of painted wings each, flapping in the vertex shader, wandering over the flower patches ----- */
const BF={im:null,n:0,a:[],U:{uT:{value:0}}};
function buildButterflies(){const n=MOB?8:14,pos=[],ix=[],bb=[];
  for(const sg of[1,-1]){const o=pos.length/3;pos.push(0,0,.012,0,0,-.012,sg*.05,0,.03,sg*.045,0,-.035);bb.push(0,0,sg,sg);ix.push(o,o+2,o+1,o+1,o+2,o+3)}
  const g=geoFrom(pos,null,null,ix,{aW:{a:bb,n:1}});
  const m=new T.LAM({color:0xffffff,side:2});
  m.onBeforeCompile=sh=>{sh.uniforms.uT=BF.U.uT;
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float aW;uniform float uT;")
      .replace("#include <begin_vertex>","vec3 transformed=position;{float ph=uT*17.+float(gl_InstanceID)*2.1;float a=(sin(ph)*.5+.5)*1.25;transformed.y+=abs(position.x)*sin(a);transformed.x*=cos(a);}");};
  const im=new T.IM(g,m,n);im.frustumCulled=false;const cols=[sC(.98,.75,.15),sC(.95,.95,.92),sC(.95,.45,.12),sC(.55,.75,.95),sC(.9,.85,.3)];
  for(let i=0;i<n;i++){let x=0,z=0;for(let k=0;k<40;k++){x=rr(-20,20);z=rr(-15,15);if(inIsland(x,z,2)&&pondD(x,z)>1&&kopF(x,z)<.3&&fbm2(x*.25+2,z*.25+7,2)>.48)break}
    BF.a.push({x,z,hx:x,hz:z,y:.5,ph:rnd()*TAU,sp:rr(.5,.9)});im.setColorAt(i,cols[i%cols.length])}
  BF.im=im;BF.n=n;W.add(im)}
const _bM=new T.M4(),_bQ=new Q4(),_bS=new V3(1,1,1),_bP=new V3();
UPD.push((dt,t)=>{if(!BF.im)return;BF.U.uT.value=t;
  const on=(1-(LK.night||0))*(1-cl(WX.rain*2,0,1))*cl(.3+SEA.fl,0,1)>.25;BF.im.visible=on;if(!on)return;
  for(let i=0;i<BF.n;i++){const b=BF.a[i];b.ph+=dt*b.sp;
    /* a fluttering wander tethered to its patch, blown a little downwind */
    const tx=b.hx+Math.sin(b.ph*.7+i)*2.2+Math.sin(b.ph*2.3)*.4+WIND.x*.6,tz=b.hz+Math.cos(b.ph*.53+i*.7)*2.2+Math.cos(b.ph*2.9)*.4+WIND.z*.6;
    const ox=b.x,oz=b.z;b.x+=(tx-b.x)*Math.min(1,dt*1.2);b.z+=(tz-b.z)*Math.min(1,dt*1.2);
    const gy=gH(b.x,b.z);b.y=Math.max(gy+.28,gy+.45+Math.sin(b.ph*3.1+i)*.2+Math.max(0,Math.sin(b.ph*.4))*.4);
    const yaw=Math.atan2(b.x-ox,b.z-oz);_bQ.setFromAxisAngle(ZY,yaw);_bM.compose(_bP.set(b.x,b.y,b.z),_bQ,_bS);BF.im.setMatrixAt(i,_bM)}
  BF.im.instanceMatrix.needsUpdate=true});

BUILD.push(async()=>{mkGeo("vulture",SPECIES.vulture());await yieldT();mkGeo("roller",SPECIES.roller());await yieldT();
  const g=new T.Group();
  for(let i=0;i<2;i++){const c=VUL_C[i];mkBird("vulture","vulture",{x:c[0]+12,y:15+i*2,z:c[1],c,cr:9+i*3,ch:13+i*2.5,mode:"soar",s:rr(.95,1.05)})}
  const tops=PERCH.filter(q=>q.y>3);
  for(let i=0;i<3;i++){const p=tops[(i*7)%Math.max(1,tops.length)]||PERCH[i%PERCH.length];const b=mkBird("roller","roller",{x:p.x,y:p.y,z:p.z,mode:"perch",c:[0,0]});b.perch=p;b.fold=1}
  buildButterflies();BF.im.userData.L5=1;
  for(let i=0;i<30;i++)birdsUpdate(1/30,i/30);
  for(const b of FB)onSer(b.m);onSer(BF.im)});
QX.FB=FB;QX.PERCH=PERCH;

/* ---------------- the quelea flock: a murmuration over the plain ----------------
   A few thousand red-billed quelea sit packed along the twigs of the big acacias. Every so often they go up together, a
   wave running out from one side of the trees, and the cloud wheels over the grass: stretched into a ribbon, folded,
   rippled by density waves that run through it, torn in two and joined again. It heads off to the horizon until it is lost
   in the haze, comes back later, swirls over the trees and pours down onto the branches.
   Every bird's place is worked out on the GPU from a handful of flock uniforms (centre, velocity, radius, clock, the
   takeoff and landing times) and its own perch, slot in the flock and seeds, so the CPU only moves the flock's centre.
   Far birds are point sprites drawn as a flapping "V" (or a hunched blob on the branch); within a few tens of metres an
   instanced ten-triangle bird with vertex-animated wings takes over, and the sprite for that bird is dropped. */
const MUR_HM=360;
const MU={n:MOB?1300:4000,ph:"perch",tm:20,ck:0,C:new V3(),Cv:new V3(),D:new V3(),pc:new V3(),G:new V3(-1,0,-1.5),pa:0,sT:0,
  r:lcg(424242),pts:null,im:null,aRn:null,per:null,
  U:{uT:{value:0},uR:{value:4},uSpl:{value:0},uTo:{value:1e9},uTl:{value:1e9},uSpr:{value:2.6},uDur:{value:2.3},uVis:{value:1},
    uNear:{value:0},uNpx:{value:6},uPx:{value:600},uC:{value:new V3()},uCv:{value:new V3()},uSd:{value:new V3(1,0,0)},
    uCol:{value:new T.Color(.15,.12,.1)},uFogC:{value:new T.Color()},uFn:{value:1e4},uFf:{value:2e4},uMir:{value:0},
    uTr:{value:[0,1,2,3].map(()=>new T.V4(0,-99,0,.01))},
    uEc:{value:Array.from({length:16},()=>new T.V4(0,-99,0,0))},uEr:{value:Array.from({length:16},()=>new T.V4(.01,.01,.01,0))}}};
const MUR_GL=GLSL_NOISE+`
uniform float uT,uR,uSpl,uTo,uTl,uSpr,uDur,uVis,uNear,uNpx,uPx,uFn,uFf,uMir;uniform vec3 uC,uCv,uSd;uniform vec4 uTr[4],uEc[16],uEr[16];
attribute vec4 aPr,aFl,aRn;
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
/* the flock's shape at time t for the bird whose slot in the unit ball is p0 */
vec3 mShape(vec3 p0,float g,float t){
  vec3 q=p0*vec3(1.35+.6*sin(t*.11),.34+.22*sin(t*.17+1.3),.75+.32*sin(t*.13+2.1));
  float ph=q.x*2.6-t*1.9;
  q.x+=.16*sin(ph);q.y+=.1*sin(ph+1.2)+.3*sin(q.z*2.1+t*.37)+.18*sin(q.x*1.7-t*.29);
  q.yz=r2(.9*sin(t*.23)*q.x)*q.yz;
  vec3 s=p0*1.6+vec3(t*.21,t*.17,-t*.19);
  q+=(vec3(dn3(s),dn3(s+5.3),dn3(s+11.7))-.5)*.6;
  q.xz=r2(t*.07+1.1*sin(t*.029))*q.xz;
  return q*uR+uSd*(g-.5)*2.*uSpl;}
vec3 fP(float t){return uC+uCv*(t-uT)+mShape(aFl.xyz,aFl.w,t)+vec3(sin(t*1.3+aRn.z*31.),.6*sin(t*1.7+aRn.z*17.),sin(t*1.1+aRn.z*23.))*.08;}
/* the acacias' leaf crowns as flat ellipsoids (centre x, y, z and radius), for the way in under a crown (side) */
vec3 crR(vec4 c){return vec3(c.w*1.05,.8,c.w*.95);}
/* the leaves themselves as two or three ellipsoids per crown, fitted to its cards, and the baobab's crown and bottle:
   a bird in the air is put back on the surface of any it has flown into, letting go only in the last stretch to its perch */
vec3 avoid(vec3 p,vec3 P){float w=smoothstep(.35,1.6,distance(p,P));
  for(int i=0;i<16;i++){vec3 r=uEr[i].xyz,o=uEc[i].xyz,q=(p-o)/r;float d=length(q);
    if(d<1.)p=mix(p,o+r*q/max(d,1e-3),w);}
  return p;}
/* how a bird reaches its perch: on top of a crown, straight down to it; beneath one, round the rim: out over the edge
   above the leaves (a), down outside it (b), then in under the crown (a cubic from the flock slot F) */
bool side(vec3 P,out vec3 a,out vec3 b){
  for(int i=0;i<4;i++){vec4 c=uTr[i];vec2 d=P.xz-c.xz;vec3 r=crR(c);
    if(dot(d/r.xz,d/r.xz)<1.&&P.y<c.y+.35){vec2 o=normalize(d+vec2(1e-3));float L=c.w*1.05-length(d)+1.4;
      b=P+vec3(o.x,0,o.y)*L+vec3(0,.2,0);a=vec3(b.x,c.y+1.6,b.z);return true;}}
  return false;}
vec3 bz3(vec3 p0,vec3 p1,vec3 p2,vec3 p3,float e){vec3 a=mix(p0,p1,e),b=mix(p1,p2,e),c=mix(p2,p3,e);return mix(mix(a,b,e),mix(b,c,e),e);}
/* perched, on the way up (k), with the flock, or on the way down (l): a curved path between the branch and the flock slot */
vec3 birdP(float t,out float k,out float l){vec3 P=aPr.xyz;
  k=clamp((t-uTo-aRn.x*uSpr)/uDur,0.,1.);l=clamp((t-uTl-aRn.y*uSpr)/uDur,0.,1.);
  if(k<=0.)return P;
  vec3 F=fP(t),A,B;bool sd=side(P,A,B);
  if(l>0.){float e=l*l*(3.-2.*l);if(sd)return avoid(bz3(F,A,B,P,e),P);
    vec3 m=P+vec3(0,1.6,0)+(F-P)*.35;return avoid(mix(mix(F,m,e),mix(m,P,e),e),P);}
  float e=k*k*(3.-2.*k);if(sd)return avoid(bz3(P,B,A,F,e),P);
  vec3 m=P+vec3(0,1.2,0)+(F-P)*.2;return avoid(mix(mix(P,m,e),mix(m,F,e),e),P);}
float flapK(float k,float l){float a=smoothstep(0.,.05,k)*(1.-smoothstep(.93,1.,l));
  float gl=step(-.3,sin(uT*.9+aRn.z*17.));float hard=max(1.-k,l);return a*mix(mix(.15,.9,gl),1.,hard);}
`;
const MUR_V_PT=MUR_GL+`
varying float vF,vS,vA,vFg;
void main(){float k,l;vec3 p=birdP(uT,k,l);vec4 mv=modelViewMatrix*vec4(p,1.);float sz=uPx/-mv.z*(uMir>0.?uMir:1.);
  float a=smoothstep(0.,.05,k)*(1.-smoothstep(.93,1.,l));
  vF=a>.5?flapK(k,l)*sin(uT*aRn.w+aRn.z*6.283):-2.;
  vS=max(sz*1.1,1.5);vA=min(1.,sz*1.1/1.5);vFg=smoothstep(uFn,uFf,-mv.z);
  gl_Position=projectionMatrix*mv;gl_PointSize=min(vS,64.);
  if(fract(aRn.z*91.7)>uVis||(uNear>.5&&uMir<=0.&&sz>=uNpx)){gl_Position=vec4(2,2,2,1);gl_PointSize=0.;}}`;
const MUR_F_PT=`uniform vec3 uCol,uFogC;varying float vF,vS,vA,vFg;
float sg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
void main(){vec2 c=gl_PointCoord-.5;c.y=-c.y;float d;
  if(vF<-1.5)d=length(c*vec2(2.4,1.6)+vec2(0,.05))-.3;
  else{vec2 q=vec2(abs(c.x),c.y),e=vec2(.2,.18*vF),tp=vec2(.46,.36*vF-.04);
    d=min(min(sg(q,vec2(0),e)-.06,sg(q,e,tp)-.035),length(c*vec2(2.6,1.2))-.1);}
  float aa=1.5/vS,al=1.-smoothstep(-aa,aa,d);
  if(vS<4.)al=max(al,1.-smoothstep(.15,.5,length(c)));
  al*=vA;if(al<.03)discard;gl_FragColor=vec4(mix(uCol,uFogC,vFg),al);}`;
const MUR_V_ME=MUR_GL+`
uniform float uLo,uHi,uSk;attribute float aW;attribute vec3 aK;varying float vFg,vL;varying vec3 vK;
void main(){float k,l;vec3 p=birdP(uT,k,l);vec4 mc=modelViewMatrix*vec4(p,1.);float sz=uPx/-mc.z;
  float a=smoothstep(0.,.05,k)*(1.-smoothstep(.93,1.,l));
  float k2,l2;vec3 f=p-birdP(uT-.05,k2,l2);
  vec3 fp=normalize(vec3(sin(aPr.w),.32,cos(aPr.w)));
  f=length(f)>.002?normalize(f):fp;f=normalize(mix(fp,f,a));
  vec3 rt=cross(vec3(0,1,0),f);rt=length(rt)<.01?vec3(1,0,0):normalize(rt);vec3 u2=cross(f,rt);
  float ph=uT*aRn.w+aRn.z*6.283,fl=flapK(k,l);
  /* a perched bird now and then flicks its wings open */
  float flick=(1.-a)*smoothstep(.97,1.,sin(uT*.37+aRn.z*40.));
  float fold=(1.-a)*(1.-.7*flick),t1=fl*.95*sin(ph)+.12+flick*.6*sin(uT*14.),t2=fl*.55*sin(ph-.9);
  vec3 v=position;float sd=v.x<0.?-1.:1.,ax=abs(v.x);
    if(aW>.5){float j=.055,x0=.014,r1=min(ax,j)-x0,r2=max(ax-j,0.);
    vec2 e=vec2(x0+cos(t1)*r1,sin(t1)*r1),tp=e+vec2(cos(t1+t2),sin(t1+t2))*r2;
    vec3 w=vec3(sd*tp.x,tp.y,v.z);
    /* folded: laid back along the flank, the tip toward the tail */
    vec3 fo=vec3(sd*(.021+.04*r2),.016,v.z-.85*ax+.012);v=mix(w,fo,fold);}
  v*=.75*(.85+.3*fract(aRn.z*13.1));
  vec3 wp=p+rt*v.x+u2*v.y+f*v.z;
  if(uNear<.5||float(gl_InstanceID)<uSk||sz<uLo||sz>=uHi||fract(aRn.z*91.7)>uVis)wp=p;
  vL=.8+.5*max(u2.y,0.);vK=mix(aK*vec3(2.,1.75,1.5),vec3(1),a);
  vec4 mv=modelViewMatrix*vec4(wp,1.);vFg=smoothstep(uFn,uFf,-mv.z);gl_Position=projectionMatrix*mv;}`;
const MUR_F_ME=`uniform vec3 uCol,uFogC;varying float vFg,vL;varying vec3 vK;void main(){gl_FragColor=vec4(mix(uCol*vL*vK,uFogC,vFg),1.);}`;

/* a quelea (built large and scaled to 0.75 in the shader, a little over life size so a perched flock reads from afar), from two crossed cards: the side profile (bill, crown, back, the long tail, belly,
   breast) and the plan (cheeks, shoulders, hips, tail), with two wings of an inner panel and a pointed outer one.
   aW 1 marks the wing; aK tints the vertex: brown back, buff belly, the red bill */
function murGeo(){const P=[],W=[],K=[],I=[];const v=(x,y,z,w,k)=>{P.push(x,y,z);W.push(w);K.push(...k);return P.length/3-1};
  const br=[1,1,1],bf=[1.8,1.6,1.3],bl=[3.4,.8,.5],dk=[.8,.75,.7];
  const fan=(c,ring)=>{for(let i=0;i<ring.length-1;i++)I.push(c,ring[i],ring[i+1])};
  const c1=v(0,0,.01,0,br);
  fan(c1,[v(0,.012,.09,0,br),v(0,.03,.07,0,br),v(0,.02,.045,0,br),v(0,.022,0,0,br),v(0,.012,-.045,0,br),v(0,.006,-.125,0,dk),
    v(0,-.004,-.125,0,dk),v(0,-.012,-.045,0,bf),v(0,-.026,0,0,bf),v(0,-.02,.045,0,bf),v(0,-.002,.078,0,bf),v(0,.012,.09,0,br)]);
  I.push(v(0,.017,.084,0,bl),v(0,.004,.084,0,bl),v(0,.01,.108,0,bl));
  const c2=v(0,.012,.01,0,br);
  fan(c2,[v(0,.012,.09,0,br),v(.015,.014,.068,0,br),v(.022,.008,.025,0,br),v(.018,.006,-.045,0,br),v(.02,.006,-.125,0,dk),
    v(-.02,.006,-.125,0,dk),v(-.018,.006,-.045,0,br),v(-.022,.008,.025,0,br),v(-.015,.014,.068,0,br),v(0,.012,.09,0,br)]);
  for(const s of[-1,1]){const a=v(s*.014,.008,.03,1,br),b=v(s*.014,.008,-.03,1,br),c=v(s*.055,.008,.026,1,br),d=v(s*.055,.008,-.034,1,dk),e=v(s*.11,.008,-.03,1,dk);
    I.push(a,b,c,b,d,c,c,d,e)}
  return geoFrom(P,null,null,I,{aW:{a:W,n:1},aK:{a:K,n:3}})}
/* the same bird in nine triangles for the few pixels before the full one takes over: the profile and plan as diamonds, the
   red bill, each wing one panel */
function murGeoLo(){const P=[],W=[],K=[],I=[];const v=(x,y,z,w,k)=>{P.push(x,y,z);W.push(w);K.push(...k);return P.length/3-1};
  const br=[1,1,1],bf=[1.8,1.6,1.3],bl=[3.4,.8,.5],dk=[.8,.75,.7];
  const n=v(0,.012,.09,0,br),t=v(0,.024,0,0,br),b=v(0,-.024,0,0,bf),e=v(0,.002,-.125,0,dk);I.push(n,t,b,t,e,b);
  I.push(v(0,.019,.082,0,bl),v(0,.004,.082,0,bl),v(0,.01,.108,0,bl));
  const pn=v(0,.012,.09,0,br),pl=v(-.021,.008,.01,0,br),pr=v(.021,.008,.01,0,br),pe=v(0,.006,-.125,0,dk);I.push(pn,pr,pl,pl,pr,pe);
  for(const s of[-1,1]){const a=v(s*.014,.008,.03,1,br),c=v(s*.014,.008,-.03,1,br),d=v(s*.06,.008,.026,1,br),f=v(s*.11,.008,-.03,1,dk);I.push(a,c,d,c,f,d)}
  return geoFrom(P,null,null,I,{aW:{a:W,n:1},aK:{a:K,n:3}})}

/* the highest leaf card over each 25 cm cell of the woodland, so a bird on the crown sits on the leaves and not under them */
const LTG={x0:-27,z0:-23,d:.25,nx:168,nz:168,h:null};
function leafTop(x,z){const G=LTG;if(!G.h){G.h=new Float32Array(G.nx*G.nz).fill(-1e9);const P=LEAF.P;
    for(let i=0;i+11<P.length;i+=12){const ax=P[i],ay=P[i+1],az=P[i+2],ux=P[i+3]-ax,uy=P[i+4]-ay,uz=P[i+5]-az,vx=P[i+9]-ax,vy=P[i+10]-ay,vz=P[i+11]-az,dt=ux*vz-uz*vx;
      if(Math.abs(dt)<1e-4)continue;const xs=[ax,ax+ux,ax+vx,ax+ux+vx],zs=[az,az+uz,az+vz,az+uz+vz];
      const i0=Math.max(0,Math.floor((Math.min(...xs)-G.x0)/G.d)),i1=Math.min(G.nx-1,Math.ceil((Math.max(...xs)-G.x0)/G.d)),j0=Math.max(0,Math.floor((Math.min(...zs)-G.z0)/G.d)),j1=Math.min(G.nz-1,Math.ceil((Math.max(...zs)-G.z0)/G.d));
      for(let jj=j0;jj<=j1;jj++)for(let ii=i0;ii<=i1;ii++){const px=G.x0+ii*G.d-ax,pz=G.z0+jj*G.d-az,a=(px*vz-pz*vx)/dt,b=(ux*pz-uz*px)/dt;
        if(a>=0&&a<=1&&b>=0&&b<=1){const k=jj*G.nx+ii;G.h[k]=Math.max(G.h[k],ay+a*uy+b*vy)}}}}
  /* the cell and its neighbours, since a card the bird's body overhangs would cover it as well */
  const ci=Math.round((x-G.x0)/G.d),cj=Math.round((z-G.z0)/G.d);let m=-1e9;
  for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++)if(i>=0&&j>=0&&i<G.nx&&j<G.nz)m=Math.max(m,G.h[j*G.nx+i]);return m}
/* each tree's leaf cards (shrubs left out) split by k-means into two or three clumps, each an axis-aligned ellipsoid
   reaching its cards' corners; the baobab also gets its bottle trunk */
function murCrowns(){const P=LEAF.P,L=LEAF.L,tr=TREES.map(t=>({t,c:[]}));
  for(let v=0;v+3<P.length/3;v+=4){if(L[v*4+3]>1.5)continue;let cx=0,cy=0,cz=0;for(let k=0;k<4;k++){cx+=P[(v+k)*3]/4;cy+=P[(v+k)*3+1]/4;cz+=P[(v+k)*3+2]/4}
    const bk=L[v*4+3]>.5?"baobab":"acacia";let b=null,bd=1e9;for(const T0 of tr){if(T0.t.k!==bk)continue;const d=Math.hypot(cx-T0.t.x,cz-T0.t.z)/T0.t.r;if(d<bd){bd=d;b=T0}}if(b&&bd<2)b.c.push(v)}
  const E=[];
  for(const T0 of tr){const V=T0.c;if(!V.length)continue;const K=T0.t.k==="baobab"||T0.t.r>=4?3:2,ctr=V.map(v=>[0,1,2].map(a=>(P[v*3+a]+P[(v+1)*3+a]+P[(v+2)*3+a]+P[(v+3)*3+a])/4));
    const sorted=ctr.map((c,i)=>i).sort((a,b)=>Math.atan2(ctr[a][2]-T0.t.z,ctr[a][0]-T0.t.x)-Math.atan2(ctr[b][2]-T0.t.z,ctr[b][0]-T0.t.x));
    const m=Array.from({length:K},(_,k)=>ctr[sorted[Math.floor((k+.5)/K*sorted.length)]].slice());
    const as=new Int32Array(ctr.length);
    for(let it=0;it<12;it++){for(let i=0;i<ctr.length;i++){let bk=0,bd=1e9;for(let k=0;k<K;k++){const d=(ctr[i][0]-m[k][0])**2+((ctr[i][1]-m[k][1])*2)**2+(ctr[i][2]-m[k][2])**2;if(d<bd){bd=d;bk=k}}as[i]=bk}
      for(let k=0;k<K;k++){let n=0,s0=[0,0,0];for(let i=0;i<ctr.length;i++)if(as[i]===k){n++;for(let a=0;a<3;a++)s0[a]+=ctr[i][a]}if(n)m[k]=s0.map(x=>x/n)}}
    for(let k=0;k<K;k++){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];let n=0;
      for(let i=0;i<ctr.length;i++)if(as[i]===k){n++;const v=V[i];for(let q=0;q<4;q++)for(let a=0;a<3;a++){const x=P[(v+q)*3+a];lo[a]=Math.min(lo[a],x);hi[a]=Math.max(hi[a],x)}}
      if(n<3)continue;E.push([(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2,Math.max(.4,(hi[0]-lo[0])/2+.15),Math.max(.35,(hi[1]-lo[1])/2+.12),Math.max(.4,(hi[2]-lo[2])/2+.15)])}
    if(T0.t.k==="baobab"){const t=T0.t,y0=gH(t.x,t.z),top=t.h*.58;E.push([t.x,y0-.4+top*.5,t.z,t.r*.4*1.2+.2,top*.5+.3,t.r*.4*1.2+.2])}}
  MU.E=E;E.slice(0,16).forEach((e,i)=>{MU.U.uEc.value[i].set(e[0],e[1],e[2],0);MU.U.uEr.value[i].set(e[3],e[4],e[5],0)})}
function murBuild(){const R=MU.r,rq=(a,b)=>a+(b-a)*R(),N=MU.n;
  const tw=TWIGS.filter(s=>s.t.h>=4.2&&!s.crown),cr=TWIGS.filter(s=>s.t.h>=4.2&&s.crown);if(!tw.length)return;
  cr.forEach((c,i)=>{if(i<4)MU.U.uTr.value[i].set(c.t.x,c.top-.45,c.t.z,c.R)});
  murCrowns();
  const wl=tw.map(s=>{let l=0;for(let i=1;i<s.p.length;i++)l+=s.p[i].distanceTo(s.p[i-1]);return l*s.w}),tot=wl.reduce((a,b)=>a+b,0);
  /* perches: spread along the branches by length, the dead sprigs above the crown taking more, each bird on top of its twig */
  const per=[];for(let i=0;i<N;i++){
    /* some on the leafy top of the crown itself */
    if(cr.length&&R()<.4){const c=cr[Math.floor(R()*cr.length)],t=c.t,a=R()*TAU,u=Math.sqrt(R())*.85;
      const x=t.x+Math.cos(a)*c.R*u,z=t.z+Math.sin(a)*c.R*u*.9,h=leafTop(x,z);if(h<c.top-1.5){i--;continue}
      per.push([x,h+.03,z,R()*TAU]);continue}
    let u=R()*tot,j=0;while(j<tw.length-1&&u>wl[j]){u-=wl[j];j++}
    const s=tw[j],e=rq(s.w>1?.5:.2,1)*(s.p.length-1),k=Math.min(s.p.length-2,Math.floor(e)),f=e-k,a=s.p[k],b=s.p[k+1];
    const rad=mix(s.r0,s.r1,e/(s.p.length-1));per.push([mix(a.x,b.x,f),mix(a.y,b.y,f)+rad+.022,mix(a.z,b.z,f),Math.atan2(b.x-a.x,b.z-a.z)+(R()<.5?1:-1)*Math.PI/2+(R()-.5)*.6])}
  const pc=MU.pc.set(0,0,0);for(const p of per)pc.x+=p[0]/N,pc.y+=p[1]/N,pc.z+=p[2]/N;
  /* slots in the flock: a ball, a little denser to the middle, paired with the perches along the line to the plain so the
     birds of one side of the trees go to one end of the cloud */
  const sl=[];for(let i=0;i<N;i++){let x,y,z;do{x=R()*2-1;y=R()*2-1;z=R()*2-1}while(x*x+y*y+z*z>1);const k=Math.pow(x*x+y*y+z*z,.15);sl.push([x*k,y*k*.55,z*k,R()<.5?0:1])}
  const dx=MU.G.x-pc.x,dz=MU.G.z-pc.z,dl=Math.hypot(dx,dz)||1;
  const oi=per.map((p,i)=>i).sort((a,b)=>(per[a][0]*dx+per[a][2]*dz)-(per[b][0]*dx+per[b][2]*dz)),os=sl.map((p,i)=>i).sort((a,b)=>sl[a][0]-sl[b][0]);
  const aPr=new Float32Array(N*4),aFl=new Float32Array(N*4),aRn=new Float32Array(N*4);
  for(let n=0;n<N;n++){const i=oi[n],p=per[i],q=sl[os[n]];aPr.set(p,i*4);
    /* the group a bird keeps to when the cloud splits follows its slot, so each half is a whole piece of the shape */
    q[3]=q[2]+.35*Math.sin(q[0]*3)>0?1:0;aFl.set(q,i*4);aRn.set([0,0,R(),TAU*rq(7.5,10)],i*4)}
  MU.per=per;MU.dir=new V3(dx/dl,0,dz/dl);
  const IBAc=IBA||new T.IM(new T.BG(),undefined,1).instanceMatrix.constructor;
  const g=new T.BG();g.setAttribute("position",new T.BA(new Float32Array(N*3),3));
  const A={aPr:new T.BA(aPr,4),aFl:new T.BA(aFl,4),aRn:new T.BA(aRn,4)};for(const k in A)g.setAttribute(k,A[k]);
  const pm=new T.SM({uniforms:MU.U,vertexShader:MUR_V_PT,fragmentShader:MUR_F_PT,transparent:true,depthWrite:false});
  const pts=new T.Points(g,pm);pts.frustumCulled=false;pts.userData.refl=1;
  /* the sprites go into the pond's mirror too, where no meshed bird stands in for the near ones; uMir is the mirror's
     resolution against the screen's, so a bird covers as much of the water as it would of the sky */
  pts.onBeforeRender=(r,sc,cam)=>{const t=r.getRenderTarget();MU.U.uMir.value=cam===De||!t?0:t.width/Math.max(1,r.domElement.width)};
  /* the full bird from 20 css pixels (murUpdate), the nine-triangle one from the sprite's limit to that; both share the instance buffers */
  const B={aPr:new IBAc(aPr,4),aFl:new IBAc(aFl,4),aRn:new IBAc(aRn,4)},ims=[];
  for(const[geo,lo,hi]of[[murGeo(),20,1e9],[murGeoLo(),6,20]]){for(const k in B)geo.setAttribute(k,B[k]);
    const mm=new T.SM({uniforms:{...MU.U,uLo:{value:lo},uHi:{value:hi},uSk:{value:0}},vertexShader:MUR_V_ME,fragmentShader:MUR_F_ME,side:2});
    const im=new T.IM(geo,mm,N);im.frustumCulled=false;im.visible=false;im.userData.L5=1;ims.push(im);W.add(im);onSer(im)}
  MU.pts=pts;MU.im=ims[0];MU.imL=ims[1];MU.aRn=aRn;MU.per0=per.slice();MU.arr=[aPr,aFl,aRn];MU.att=[A.aPr,A.aFl,A.aRn,B.aPr,B.aFl,B.aRn];MU.attR=[A.aRn,B.aRn];
  W.add(pts);onSer(pts)}
/* the perched birds in the eye's cone (and 15° round it) nearest the camera first in the buffers, so each meshed bird is
   drawn up to the last one within its reach; the rest are sprites or off the screen. Sorted again after a metre or 5° */
const _mso=new V3(),_msd=new V3(),_msf=new V3();
/* in the air: where mShape puts each bird now, its noise left out (mg, the margin, covers that and 0.2 s of drift) */
const _mfp=[0,0,0];
function murFly(i,t){const F=MU.arr[1],o=i*4,U=MU.U,R=U.uR.value;
  let x=F[o]*(1.35+.6*Math.sin(t*.11)),y=F[o+1]*(.34+.22*Math.sin(t*.17+1.3)),z=F[o+2]*(.75+.32*Math.sin(t*.13+2.1));
  const ph=x*2.6-t*1.9;x+=.16*Math.sin(ph);y+=.1*Math.sin(ph+1.2)+.3*Math.sin(z*2.1+t*.37)+.18*Math.sin(x*1.7-t*.29);
  let a=.9*Math.sin(t*.23)*x,c=Math.cos(a),s=Math.sin(a),y2=c*y+s*z;z=-s*y+c*z;y=y2;
  a=t*.07+1.1*Math.sin(t*.029);c=Math.cos(a);s=Math.sin(a);const x2=c*x+s*z;z=-s*x+c*z;x=x2;
  const sd=U.uSd.value,k=(F[o+3]-.5)*2*U.uSpl.value;_mfp[0]=MU.C.x+x*R+sd.x*k;_mfp[1]=MU.C.y+y*R+sd.y*k;_mfp[2]=MU.C.z+z*R+sd.z*k;return _mfp}
/* going up or coming down: birdP's plain curve between the branch and the slot (the swing round the tree is in the margin) */
const _mtp=[0,0,0];
function murTL(i,t,ld){const P=MU.per[i],U=MU.U,rn=MU.arr[2][i*4+(ld?1:0)],k=cl((t-(ld?U.uTl.value:U.uTo.value)-rn*U.uSpr.value)/U.uDur.value,0,1);
  if(k<=0)return ld?murFly(i,t):P;const F=murFly(i,t),e=k*k*(3-2*k),A=ld?F:P,B=ld?P:F,h=ld?1.6:1.2,f=ld?.35:.2;
  for(let c=0;c<3;c++){const m=P[c]+(c===1?h:0)+(F[c]-P[c])*f,a=A[c]+(m-A[c])*e,b=m+(B[c]-m)*e;_mtp[c]=a+(b-a)*e}return _mtp}
function murSort(mg,tl){const N=MU.n,per=MU.per;if(!MU.sx||MU.sx.length!==N){MU.sx=new Uint32Array(N);MU.sdd=new Float32Array(N);MU.sp=new Array(N);MU.sd=new Float32Array(N);MU.sc=new Float32Array(N*4)}
  const d=MU.sdd,ix=MU.sx,sp=MU.sp,sd=MU.sd,c=MU.sc;
  De.getWorldDirection(_msd);_msf.copy(De.position).add(_msd);W.worldToLocal(_msf);_msf.sub(_cl).normalize();
  const half=Math.atan(Math.tan(De.fov*Math.PI/360)*Math.sqrt(1+De.aspect*De.aspect))+.26;
  for(let i=0;i<N;i++){const p=tl?murTL(i,MU.ck,tl===2):mg?murFly(i,MU.ck):per[i],x=p[0]-_cl.x,y=p[1]-_cl.y,z=p[2]-_cl.z,r=Math.hypot(x,y,z);
    d[i]=r<1+mg||Math.acos(cl((x*_msf.x+y*_msf.y+z*_msf.z)/r,-1,1))<half+Math.asin(Math.min(1,mg/r))?r:1e9+r;ix[i]=i}
  ix.sort((a,b)=>d[a]-d[b]);for(let n=0;n<N;n++){sp[n]=per[ix[n]];sd[n]=d[ix[n]]}MU.sp=per;MU.per=sp;
  for(const A of MU.arr){c.set(A);for(let n=0;n<N;n++){const o=ix[n]*4,q=n*4;A[q]=c[o];A[q+1]=c[o+1];A[q+2]=c[o+2];A[q+3]=c[o+3]}}
  for(const a of MU.att)a.needsUpdate=true;_mso.copy(_cl);(MU.sdir||(MU.sdir=new V3())).copy(_msd);MU.sasp=De.aspect*100+De.fov;MU.srt=mg?2:1}
function murUpTo(r){const s=MU.sd;let lo=0,hi=s.length;while(lo<hi){const m=(lo+hi)>>1;if(s[m]<r)lo=m+1;else hi=m}return lo}

/* where the wave starts: birds go up (or come down) in order of distance from a point, with a little scatter */
function murWave(o,ch){const R=MU.r,N=MU.n,p=MU.per;let mx=1e-3;const d=new Float32Array(N);
  for(let i=0;i<N;i++){d[i]=Math.hypot(p[i][0]-o.x,p[i][1]-o.y,p[i][2]-o.z);mx=Math.max(mx,d[i])}
  for(let i=0;i<N;i++)MU.aRn[i*4+ch]=cl(d[i]/mx*.8+R()*.2,0,1);for(const a of MU.attR)a.needsUpdate=true}
const _mv=new V3(),_mv2=new V3();
function murGo(ph){const R=MU.r,rq=(a,b)=>a+(b-a)*R(),U=MU.U;MU.ph=ph;
  if(ph==="perch"){const tw=(LK.sunset||0)+(LK.sunrise||0);MU.tm=rq(40,100)*(1-.45*cl(tw,0,1));U.uTo.value=U.uTl.value=1e9}
  else if(ph==="take"){MU.ck=0;U.uTo.value=.15;U.uTl.value=1e9;const o=MU.per0[Math.floor(R()*MU.n)];murWave(_mv.set(o[0],o[1],o[2]),0);
    MU.C.copy(MU.pc).addScaledVector(MU.dir,4);MU.C.y+=5;MU.Cv.set(MU.dir.x*3,2,MU.dir.z*3);U.uR.value=3.5;MU.pa=R()*TAU;
    MU.tm=U.uSpr.value+U.uDur.value+1.5;murSnd("take")}
  else if(ph==="mur")MU.tm=rq(35,60);
  else if(ph==="mur2")MU.tm=rq(18,30);
  else if(ph==="leave"){const a=-Math.PI/2+rq(-.9,.9);MU.D.set(Math.cos(a)*190,rq(30,45),Math.sin(a)*190);MU.tm=20}
  else if(ph==="away")MU.tm=rq(25,60);
  else if(ph==="back"){const a=-Math.PI/2+rq(-1.1,1.1);MU.C.set(Math.cos(a)*170,rq(28,40),Math.sin(a)*170);
    MU.Cv.copy(MU.C).multiplyScalar(-1).setY(0).normalize().multiplyScalar(14);MU.tm=16}
  else if(ph==="home")MU.tm=16;
  else if(ph==="land"){U.uTl.value=MU.ck;murWave(_mv.copy(MU.C),1);MU.tm=U.uSpr.value+U.uDur.value+.6;murSnd("land")}}
const NEXT={take:"mur",mur:"leave",leave:"away",away:"back",back:"mur2",mur2:"home",home:"land",land:"perch",perch:"take"};

function murSnd(k){if(!sOK())return;const R=MU.r;
  if(k==="take"){const p=MU.pc.clone();sShot("sWhoosh",1,p,16,.92);sLater(.35,()=>sShot("sFlut",.85,p,14,1));sLater(1.2,()=>sShot("sFlut",.6,p,14,1.08))}
  else if(k==="land"){const p=MU.pc.clone();sShot("sWhoosh",.6,p,14,1.08);sLater(1.4,()=>sShot("sFlut",.7,p,14,.95))}
  else if(k==="fly"){sShot("sFlut",.5,MU.C,12,.9+.22*R());if(MU.Cv.length()>5&&R()<.35)sShot("sWhoosh",.55,MU.C,14,.9+.2*R())}}

function murUpdate(dt,t){if(!MU.pts)return;const U=MU.U,R=MU.r;MU.ck+=dt;MU.tm-=dt;
  const roost=(LK.night||0)>.5||WX.rain>.5,fly=MU.ph!=="perch";
  if(MU.ph==="perch"){if(MU.tm<0&&!roost)murGo("take");else if(MU.tm<0)MU.tm=10}
  else if(roost&&/^(mur|mur2|back)$/.test(MU.ph))murGo("home");
  else if(MU.ph==="home"&&(MU.tm<0||MU.C.distanceTo(_mv.copy(MU.pc).setY(MU.pc.y+7))<4))murGo("land");
  else if(MU.tm<0)murGo(NEXT[MU.ph]);
  /* the centre chases a target on a damped spring: a looping path over the grass, the horizon, or the trees */
  const ck=MU.ck,ph=MU.ph;let tgt=_mv,k=.45,vmax=7.5;
  if(ph==="leave"){tgt.copy(MU.D);k=.2;vmax=16}
  else if(ph==="home"||ph==="land")tgt.set(MU.pc.x+4*Math.sin(ck*.5),MU.pc.y+7,MU.pc.z+4*Math.cos(ck*.5));
  else{const a=MU.pa;tgt.set(MU.G.x+13*Math.sin(.19*ck+a),11.5+3*Math.sin(.27*ck+2*a),MU.G.z+8*Math.sin(.31*ck+3*a))}
  if(ph!=="perch"&&ph!=="away"){_mv2.subVectors(tgt,MU.C).multiplyScalar(k).addScaledVector(MU.Cv,-1.25);MU.Cv.addScaledVector(_mv2,dt);
    const v=MU.Cv.length();if(v>vmax)MU.Cv.multiplyScalar(vmax/v);MU.C.addScaledVector(MU.Cv,dt)}
  /* the cloud swells once up, and tightens over the trees before it settles; now and then it tears in two */
  const rT=ph==="take"?5:ph==="home"||ph==="land"?4.2:ph==="leave"||ph==="back"?5:5.8;U.uR.value+=(rT-U.uR.value)*Math.min(1,dt*.35);
  const sp=/^mur/.test(ph)?5*Math.pow(Math.max(0,Math.sin(ck*.083+MU.pa)),3):0;U.uSpl.value+=(sp-U.uSpl.value)*Math.min(1,dt*.5);
  U.uSd.value.set(Math.cos(ck*.05+MU.pa),.25,Math.sin(ck*.05+MU.pa));
  const hd=Math.hypot(MU.C.x,MU.C.z);U.uVis.value=ph==="leave"||ph==="back"?1-ss(70,165,hd):1;
  MU.pts.visible=ph!=="away";
  U.uT.value=ck;U.uC.value.copy(MU.C);U.uCv.value.copy(MU.Cv);
  /* near the camera the meshed birds take over from the sprites */
  const dP=_cl.distanceTo(MU.pc)-12,dn=fly?Math.min(_cl.distanceTo(MU.C)-U.uR.value*2,ph==="take"||ph==="land"?dP:1e9):dP;U.uNear.value=dn<32&&ph!=="away"?1:0;
  const sc=W.matrixWorld.getMaxScaleOnAxis(),H=Cn?Cn.domElement.height:720;U.uPx.value=De.projectionMatrix.elements[5]*H/2*sc*.2;
  /* a bird uLo px wide is within uPx/uLo of the eye along the view, and so within that over the cosine of the screen's
     half diagonal (plus the camera's drift since the last sort). A flying flock is sorted on its shape five times a
     second, on the way up or down on each bird's path between its branch and its slot (a wider margin: the swing round the
     tree is left out) */
  const pr=Cn&&Cn.getPixelRatio?Math.max(1,Cn.getPixelRatio()):1,hi=20*pr;MU.im.material.uniforms.uLo.value=MU.imL.material.uniforms.uHi.value=hi;MU.imL.material.uniforms.uSk.value=0;
  const tf=Math.tan(De.fov*Math.PI/360),cz=Math.sqrt(1+tf*tf*(1+De.aspect*De.aspect))/sc,rH=U.uPx.value/hi*cz+2,rL=U.uPx.value/U.uNpx.value*cz+2;let nH=0,nL=0,mgU=0;
  const air=/^(mur|mur2|leave|back|home)$/.test(ph);
  if(U.uNear.value>0){if(fly){const tl=air?0:ph==="land"?2:1,mg=.55*U.uR.value+(tl?5:3);MU.sT2=(MU.sT2||0)-dt;
      if(MU.srt!==2||MU.sT2<0||De.getWorldDirection(_msd).dot(MU.sdir)<.9962){murSort(mg,tl);MU.sT2=.2}mgU=mg;nH=murUpTo(rH+mg);nL=murUpTo(rL+mg)}
    else{if(MU.srt!==1||_cl.distanceTo(_mso)>1||De.getWorldDirection(_msd).dot(MU.sdir)<.9962||MU.sasp!==De.aspect*100+De.fov)murSort(0);nH=murUpTo(rH);nL=murUpTo(rL)}}
  else MU.srt=0;
  /* a phone meshes at most MUR_HM birds whole when the flock sweeps past the eye: the nearest MUR_HM in the buffers whole
     whatever their size, every other one near enough the light bird (none dropped, none drawn twice) */
  if(MOB&&nH>MUR_HM&&!MU.all){const L=MU.imL.material.uniforms;nH=MUR_HM;nL=Math.max(nL,nH);
    MU.im.material.uniforms.uLo.value=U.uNpx.value;L.uHi.value=1e9;L.uSk.value=nH}
  /* debug: every bird near enough meshed, as before the sort (QA's MU.all) */
  if(MU.all){nH=U.uNear.value>0?MU.n:0;nL=0;MU.im.material.uniforms.uLo.value=U.uNpx.value;MU.srt=0}
  MU.im.count=nH;MU.imL.count=nL;MU.im.visible=nH>0;MU.imL.visible=nL>0;
  /* dark brown, lit by the day; against a low sun the flock reads as a silhouette */
  const lf=(.22+.78*cl((LK.day||0)+.5*((LK.sunrise||0)+(LK.sunset||0)),0,1))*(1-.4*WX.ovc)*(1-.75*(LK.night||0));
  U.uCol.value.setRGB(.05*lf,.04*lf,.034*lf);
  if(Jt.fog){U.uFogC.value.copy(Jt.fog.color);U.uFn.value=Jt.fog.near;U.uFf.value=Jt.fog.far}
  if(fly&&ph!=="away"){MU.sT-=dt;if(MU.sT<0){MU.sT=.8+.7*R();if(_cl.distanceTo(MU.C)<35)murSnd("fly")}}}
UPD.push(murUpdate);
BUILD.push(async()=>{murBuild();MU.tm=15+20*MU.r()});
QX.MU=MU;QX.murSync=()=>{_cl.copy(De.position);W.worldToLocal(_cl);murUpdate(0,st.t)};
/* debug: put the flock in a phase (take, mur, leave, back, home, land, perch), flying through the takeoff first */
QX.mur=ph=>{if(ph==="perch"){murGo("perch");MU.tm=1e4;return}murGo("take");if(ph==="take")return;
  for(let i=0;i<190;i++)step(1/30);murGo(ph);if(ph!=="land")MU.tm=1e4};

/* ---------------- the air at the ends of the day ----------------
   Dawn mist: sheets draped a little over the ground (two on a desktop), thicker in the hollows and over the pond's basin,
   drifting downwind in slow wisps; looked at across them they read as a layer, from above as a veil. A shade of it is
   left at dusk. Light shafts: at golden hour, faint beams hanging from the crowns along the sunlight, cylindrical
   billboards added to the light, bright only looking toward the low sun and more so with dust or mist in the air, faint from the overview.
   Both are drawn by the main camera only and switched off when they would show nothing. */
const AIR={U:{uT:{value:0},uCam:{value:new V3()},uSunL:{value:new V3(0,1,0)},uSunC:{value:new C3()},uMc:{value:new C3()},uMist:{value:0},uGold:{value:0},
  uWd:{value:new T.V2(1,0)},uFogC:{value:new C3()},uFn:{value:1e4},uFf:{value:2e4}},mist:[],shafts:null,dust:0,di:0};
BUILD.push(async()=>{const U=AIR.U,d=MOB?2.6:1.7,x0=-28,z0=-24,nx=Math.ceil(56/d)+1,nz=Math.ceil(48/d)+1;
  /* how far a spot lies under the ground round it (a hollow), and the pond's basin, as the mist's depth there */
  const low=(x,z)=>{const g=gH(x,z);let s=0;for(let k=0;k<8;k++){const a=k/8*TAU;s+=gH(x+Math.cos(a)*3.5,z+Math.sin(a)*3.5)}
    return Math.max(ss(0,.5,s/8-g),.55*ss(1.8,.2,pondD(x,z)))};
  for(const[li,off]of(MOB?[[0,.35]]:[[0,.28],[1,.72]])){const P=[],M=[],I=[],id=new Int32Array(nx*nz).fill(-1);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*d,z=z0+j*d;if(!inIsland(x,z,1))continue;
      const rk=rkH(x,z)>-90;id[j*nx+i]=P.length/3;P.push(x,Math.max(gH(x,z),POND.wy,rk?rkH(x,z):-1e9)+off,z);
      M.push(low(x,z),rk?0:ss(1,4,(1-islandF(x,z))*20))}
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=id[j*nx+i],b=id[j*nx+i+1],c=id[(j+1)*nx+i],e=id[(j+1)*nx+i+1];
      if(a<0||b<0||c<0||e<0)continue;I.push(a,c,b,b,c,e)}
    const g=geoFrom(P,null,null,I,{aM:{a:M,n:2}});
    const m=new T.SM({uniforms:Object.assign({uLay:{value:li}},U),transparent:true,depthWrite:false,
      vertexShader:`uniform float uFn,uFf;attribute vec2 aM;varying vec2 vM;varying vec3 vWp;varying float vFg;
        void main(){vM=aM;vWp=position;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;vFg=smoothstep(uFn,uFf,-mv.z);}`,
      fragmentShader:`uniform float uT,uMist,uLay;uniform vec3 uCam,uSunL,uSunC,uMc;uniform vec2 uWd;uniform vec3 uFogC;varying vec2 vM;varying vec3 vWp;varying float vFg;`+GLSL_NOISE+`
        void main(){vec3 V=vWp-uCam;float dc=length(V);V/=dc;float tk=min(3.2,1./(abs(V.y)+.2));
          vec2 q=vWp.xz*.1+uWd*uT*.018+uLay*vec2(3.1,1.7);float n=dfbm(q),n2=dn2(vWp.xz*.42-uWd*uT*.05+uLay*5.);
          float k=uMist*vM.y*mix(.3,1.,vM.x)*smoothstep(.4,.85,n*.85+.28*vM.x+.22*n2-.12*uLay);
          float a=clamp(k*tk*.15,0.,.3)*smoothstep(2.,7.,dc);if(a<.004)discard;
          float fs=pow(max(0.,dot(V,uSunL)),6.);
          gl_FragColor=vec4(mix(mix(uMc,uSunC,.55*fs),uFogC,vFg),a);}`});
    m.customProgramCacheKey=()=>"serMist";
    const mesh=new T.Mesh(g,m);mesh.renderOrder=7;mesh.frustumCulled=false;mesh.visible=false;mesh.userData.L5=1;W.add(mesh);onSer(mesh);AIR.mist.push(mesh)}
  /* shafts: from under each crown clump the murmuration fitted (58m-murmur.js), the baobab's bottle left out */
  const E=(MU.E||[]).filter(e=>e[4]<2.5||e[1]-gH(e[0],e[2])>5),r=lcg(919),P=[],R=[],C=[],I=[];
  for(const e of E){const n=MOB?2:3;for(let k=0;k<n;k++){const a=r()*TAU,u=Math.sqrt(r())*.7,x=e[0]+Math.cos(a)*e[3]*u,z=e[2]+Math.sin(a)*e[5]*u,y=e[1]-e[4]*.4,
      w=.25+.35*r(),sd=r(),o=P.length/3,gy=gH(x,z);
    for(const[cu,cv]of[[-1,0],[1,0],[1,1],[-1,1]]){P.push(x,y,z);R.push(x,y,z,w);C.push(cu,cv,sd,gy)}I.push(o,o+1,o+2,o,o+2,o+3)}}
  if(P.length){const g=geoFrom(P,null,null,I,{aR:{a:R,n:4},aC:{a:C,n:4}});
    const m=new T.SM({uniforms:U,transparent:true,depthWrite:false,blending:2,side:2,
      vertexShader:`uniform vec3 uCam,uSunL;uniform float uFn,uFf;attribute vec4 aR,aC;varying vec3 vC;varying float vFg,vF;
        void main(){vec3 ax=-uSunL;float h=max(.5,aR.y-aC.w),L=min(h/max(-ax.y,.12),9.);
          vec3 P=aR.xyz+ax*L*aC.y,vd=normalize(P-uCam),cx=cross(ax,vd);float cl=length(cx);
          /* seen end on (straight down the beam) the side is any across it */
          vec3 sd=cl>.02?cx/cl:normalize(cross(ax,vec3(0,1,0)));P+=sd*aC.x*aR.w*mix(.7,1.5,aC.y);
          vC=aC.xyz;vF=pow(max(0.,dot(vd,uSunL)),2.);vec4 mv=modelViewMatrix*vec4(P,1.);float dC=length(P-uCam);vFg=max(max(smoothstep(uFn,uFf,-mv.z),1.-smoothstep(2.,6.,dC)),.7*smoothstep(22.,45.,dC));gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float uT,uGold;uniform vec3 uSunC;varying vec3 vC;varying float vFg,vF;`+GLSL_NOISE+`
        void main(){float u=vC.x,v=vC.y,a=(1.-u*u)*(1.-u*u)*smoothstep(0.,.12,v)*(1.-smoothstep(.45,1.,v));
          a*=.6+.4*dn2(vec2(v*2.5+vC.z*17.,uT*.15+vC.z*9.));a*=uGold*(.2+1.2*vF)*(1.-vFg)*.4;if(a<.002)discard;
          gl_FragColor=vec4(uSunC*a,1.);}`});
    m.customProgramCacheKey=()=>"serShaft";
    const mesh=new T.Mesh(g,m);mesh.renderOrder=8;mesh.frustumCulled=false;mesh.visible=false;mesh.userData.L5=1;W.add(mesh);onSer(mesh);AIR.shafts=mesh}});
const _aM=new T.M4();
UPD.push((dt,t)=>{const U=AIR.U;U.uT.value=t;_aM.copy(W.matrixWorld).invert();U.uCam.value.copy(De.position).applyMatrix4(_aM);
  if(st.lightDir)U.uSunL.value.copy(st.lightDir).transformDirection(_aM);U.uWd.value.set(WIND.x,WIND.z);
  /* dust in the air lately: puffs let go over the last few seconds */
  const di=DUST.i-AIR.di;AIR.di=DUST.i;AIR.dust+=(Math.min(1,di/Math.max(dt,1e-3)/40)-AIR.dust)*Math.min(1,dt*.6);
  const sunUp=(1-LK.night)*(1-ss(.45,.85,WX.ovc)),lo=LK.sunrise+LK.sunset;
  U.uMist.value=(LK.sunrise+.3*LK.sunset+.15*LK.night)*(1-.6*WX.ovc)*(1-.7*WX.rain)*(.8+.35*WX.wet);
  U.uGold.value=lo*sunUp*(1-.8*WX.rain)*(.7+.9*AIR.dust+.6*U.uMist.value);
  if(pi)U.uSunC.value.copy(pi.color).multiplyScalar(Math.min(pi.intensity,3.2)*.5);
  if(Jt.fog){U.uFogC.value.copy(Jt.fog.color);U.uFn.value=Jt.fog.near;U.uFf.value=Jt.fog.far;
    U.uMc.value.copy(Jt.fog.color).multiplyScalar(.85).lerp(_c1.set(dc?dc.color:0xffffff).multiplyScalar(dc?dc.intensity*.6:.5),.35)}
  for(const m of AIR.mist)m.visible=U.uMist.value>.01;if(AIR.shafts)AIR.shafts.visible=U.uGold.value>.01});
QX.AIR=AIR;

/* ---------------- rain over the island ----------------
   Streaks that fall entirely in the vertex shader: each drop has a fixed spot in a box that wraps round a centre, and falls
   through the box's height on its own phase, slanted by the wind. From afar the box covers the whole island; as the camera
   comes in it shrinks round the camera so a close view is still in the rain. The ground hides what falls below it. */
const RAIN={U:{uT:{value:0},uC:{value:new V3()},uR:{value:52},uH:{value:16},uV:{value:11},uWd:{value:new V3()},uA:{value:0},uLen:{value:.5},uCol:{value:new C3(.78,.82,.88)}},m:null};
(function buildRain(){const n=MOB?1400:3200,P=new Float32Array(n*6),S=new Float32Array(n*6),r=slcg0(5);
  for(let i=0;i<n;i++){const x=r(),z=r(),ph=r();for(let e=0;e<2;e++){const o=(i*2+e)*3;P[o]=0;P[o+1]=e;P[o+2]=0;S[o]=x;S[o+1]=z;S[o+2]=ph}}
  const g=new T.BG();g.setAttribute("position",new T.BA(P,3));g.setAttribute("aS",new T.BA(S,3));
  const m=new T.SM({uniforms:RAIN.U,transparent:true,depthWrite:false,
    vertexShader:`uniform float uT,uR,uH,uV,uLen;uniform vec3 uC,uWd;attribute vec3 aS;varying float vA;
      void main(){float f=fract(aS.z-uT*uV/uH);vec3 p=vec3((aS.x-.5)*uR,uC.y-uH*.35+f*uH,(aS.y-.5)*uR);
        p.xz+=uC.xz;p.xz=uC.xz+mod(p.xz-uC.xz+uWd.xz*(1.-f)*uH*.4+uR*.5,uR)-uR*.5;
        vec3 v=normalize(vec3(uWd.x*.4,-1.,uWd.z*.4));p-=v*position.y*uLen;
        vA=smoothstep(0.,.08,f)*smoothstep(1.,.9,f)*(.4+.6*position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float uA;uniform vec3 uCol;varying float vA;void main(){gl_FragColor=vec4(uCol,uA*vA);}`});
  const ls=new T.LS(g,m);ls.frustumCulled=false;ls.visible=false;ls.renderOrder=5;RAIN.m=ls;W.add(ls)})();
function slcg0(s){return()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296}
UPD.push((dt,t)=>{const r=WX.rain,m=RAIN.m;m.visible=r>.03;if(!m.visible)return;const U=RAIN.U;U.uT.value=t;
  /* the camera's distance from the island's middle picks the box: the whole island from afar, a room round the camera close in */
  const d=Math.hypot(_cl.x,_cl.z),near=ss(30,14,d)*ss(40,8,_cl.y);U.uR.value=mix(54,16,near);U.uH.value=mix(18,9,near);
  U.uC.value.set(mix(0,_cl.x,near),mix(6,_cl.y,near),mix(0,_cl.z,near));
  U.uV.value=10+4*r;U.uLen.value=.35+.4*r;U.uWd.value.set(WIND.x*(.3+st.wn),0,WIND.z*(.3+st.wn));
  const nk=LK.night||0;U.uA.value=(.18+.32*r)*(1-.6*nk);U.uCol.value.setRGB(mix(.8,.3,nk),mix(.84,.34,nk),mix(.9,.42,nk))});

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

/* ---------------- sound ----------------
   The savanna reuses the desert's CC0 field recordings (docs/desert-audio.md) for what the two places share: the open-plain
   air and the gusting wind, the rain beds and thunder, crickets in the grass and frogs at the water. The animals' voices are
   made here: an elephant's rumble (a low harmonic stack round 20 Hz), a lion's roar and the grunts after it, a zebra's
   barking "kwa-ha", a buffalo's low grunting bellow and a roller's harsh "chak", and the whoosh and flutter of the quelea flock.
   Vultures are near silent on the wing: a hiss, a guttural grunt or a dry cackle as they come down and settle on a tree
   or sit together there, a faint one now and then from high over the island, and the slow whoosh of their wings close by. Every placed sound pans from the
   camera's right axis and dulls with distance; all of it plays through the site's master (volume, tap to start). */
const SQ={dWnd:"audio/dWnd.ff02237487.mp3",dCalm:"audio/dCalm.89da1bd867.mp3",dRn:"audio/dRn.962d3a4b8e.mp3",dRn2:"audio/dRn2.c4bd152bef.mp3",dTh1:"audio/dTh1.b13785294f.mp3",dTh2:"audio/dTh2.2231810e14.mp3",dTh3:"audio/dTh3.7d73564cb4.mp3",dTh4:"audio/dTh4.ddd885035b.mp3",dTh5:"audio/dTh5.b55b99d3da.mp3",
  dOk1:"audio/dOk1.e1cd0b8449.mp3",dOk2:"audio/dOk2.187122caa9.mp3",dOk3:"audio/dOk3.12a14d4f0e.mp3",dOk4:"audio/dOk4.2e238f8827.mp3",dOc1:"audio/dOc1.31d35bc855.mp3",dOc2:"audio/dOc2.ba99be553d.mp3",dOc3:"audio/dOc3.f21d195427.mp3",
  dFr1:"audio/dFr1.71022fc177.mp3",dFr2:"audio/dFr2.2933177163.mp3",dFr3:"audio/dFr3.ef371c70a6.mp3",dFr4:"audio/dFr4.3b0eb8afa7.mp3",dFr5:"audio/dFr5.f59005cbba.mp3",dFr6:"audio/dFr6.34303a83b9.mp3"};
/* loop lengths of the recorded beds (each file has 0.5 s of padding either side of its loop) */
const SL={dWnd:22,dCalm:36,dRn:22,dRn2:17};
const SA={b:{},pd:{},lp:{},bus:null,q:[],t:{ele:rr(8,20),lion:rr(20,40),zeb:rr(6,14),buf:rr(6,14),vul:rr(40,80),crk:1,frog:2}};
const SXs=()=>window.__sndX||null;
const sOK=()=>{const x=SXs();return!!(x&&x.on&&x.s&&x.s.state==="running"&&root.visible)};
const sAmb=()=>{const x=SXs();return!!(x&&x.amb)};
function sBus(){if(SA.bus)return true;const x=SXs();try{const b=x.s.createGain();b.gain.value=0;b.connect(x.r);SA.bus=b;return true}catch(e){return false}}
function sDec(k){if(SA.b[k]||SA.pd[k])return;const x=SXs();if(!x||!x.s)return;SA.pd[k]=1;
  if(SYS[k]){try{const d=SYS[k](x.s.sampleRate),b=x.s.createBuffer(1,d.length,x.s.sampleRate);b.getChannelData(0).set(d);SA.b[k]=b}catch(e){}return}
  if(!SQ[k]||!x.ld)return;x.ld(SQ[k]).then(B=>{const P=x.s.decodeAudioData(B,b=>{SA.b[k]=b},()=>{});P&&P.catch&&P.catch(()=>{})}).catch(()=>{setTimeout(()=>{SA.pd[k]=0},8e3)})}
const _sr=new V3(),_sP=new V3();
function sSpat(p,ref){const dx=p.x-_cl.x,dy=p.y-_cl.y,dz=p.z-_cl.z,d=Math.hypot(dx,dy,dz)||1;
  const m=De.matrixWorld.elements;_sr.set(m[0],m[1],m[2]).applyAxisAngle(ZY,-YAW);
  return[cl((dx*_sr.x+dy*_sr.y+dz*_sr.z)/d,-1,1)*.8,cl(Math.pow(ref/Math.max(d,ref*.4),.9),.04,1.5),cl(19000*Math.exp(-d/45),900,19000)]}
function sVoice(c,pan,lpf){const g=c.createGain(),f=c.createBiquadFilter(),pn=c.createStereoPanner?c.createStereoPanner():null;f.type="lowpass";f.Q.value=.5;f.frequency.value=lpf;
  g.connect(f);if(pn){pn.pan.value=pan;f.connect(pn);pn.connect(SA.bus)}else f.connect(SA.bus);return{g,f,pn}}
function sLoop(k,v){if(!sOK()||!sBus())return;const c=SXs().s;let L=SA.lp[k];
  if(!L){if(v<=.001)return;sDec(k);const b=SA.b[k];if(!b)return;try{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.5;s.loopEnd=.5+SL[k];
    L=sVoice(c,0,19000);L.g.gain.value=0;L.s=s;L.v=0;L.w=-1;s.connect(L.g);s.start(0,.5+rnd()*SL[k]);SA.lp[k]=L}catch(e){return}}
  const now=c.currentTime;if(now-L.w<.05)return;if(Math.abs(v-L.v)>Math.max(.002,.015*L.v)||(v===0&&L.v!==0)){L.g.gain.setTargetAtTime(v,now,.5);L.v=v;L.w=now}}
function sShot(k,g,p,ref,rate){if(!sOK()||!sBus())return;sDec(k);const b=SA.b[k];if(!b)return;const q=p?sSpat(p,ref):[0,1,19000];
  try{const c=SXs().s,s=c.createBufferSource(),v=sVoice(c,q[0],q[2]);s.buffer=b;s.playbackRate.value=rate||1;v.g.gain.value=g*q[1];s.connect(v.g);s.start()}catch(e){}}
const sLater=(sec,fn)=>SA.q.push({t:st.t+sec,fn});

/* ----- the made voices ----- */
const slcg=s=>()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;
/* a voiced call: harmonics of f0(u) weighted by formant bumps, under an envelope, with breath noise; u runs 0→1 */
function voiced(R,dur,f0,env,F,noise,seed){const n=Math.round(dur*R),o=new Float32Array(n),rn=slcg(seed||7);let ph=0,lp=0,pk=1e-6;
  for(let i=0;i<n;i++){const u=i/n,f=f0(u),e=env(u);ph+=f/R;const H=Math.min(40,Math.floor(5200/f));let v=0;
    for(let h=1;h<=H;h++){const fh=h*f;let w=0;for(const[fc,bw,g]of F){const x=(fh-fc)/bw;w+=g*Math.exp(-x*x)}v+=w*Math.sin(TAU*h*ph)/Math.sqrt(h)}
    const wn=rn()*2-1;lp+=(wn-lp)*.25;o[i]=e*(v+noise*lp*4);pk=Math.max(pk,Math.abs(o[i]))}
  for(let i=0;i<n;i++)o[i]*=.5/pk;return o}
const envAD=(a,d)=>u=>Math.min(1,u/a)*Math.pow(1-u,d);
const SYS={
  /* elephant: a long low rumble, rising a little and settling, felt as much as heard */
  sEle:R=>voiced(R,2.6,u=>19+5*Math.sin(Math.PI*u)+2*u,u=>Math.sin(Math.PI*Math.min(1,u*1.15))**.7,[[40,30,1],[95,50,.7],[180,70,.35]],.08,11),
  /* lion: the full roar, f0 falling from a strained 190 Hz to 110 with a broad open-mouthed formant */
  sRoar:R=>voiced(R,1.7,u=>190-80*u,envAD(.12,.9),[[420,180,1],[800,260,.6],[1400,400,.25]],.45,13),
  /* and the grunts that end it, shorter, lower, each a little weaker */
  sGrunt:R=>voiced(R,.42,u=>130-40*u,envAD(.15,1.4),[[350,160,1],[700,240,.4]],.5,17),
  /* zebra: the barking "kwa-ha": a squealing in-breath, then nasal barks */
  sZeb:R=>{const a=voiced(R,.26,u=>780+380*u,envAD(.3,.6),[[1500,500,1],[2600,600,.5]],.35,19),b=voiced(R,.17,u=>520-170*u,envAD(.12,1.1),[[900,300,1],[1700,500,.5]],.2,23),
    n=a.length+4*(b.length+Math.round(.07*R)),o=new Float32Array(n);o.set(a);let at=a.length;for(let k=0;k<4;k++){const g=1-k*.18;for(let i=0;i<b.length;i++)o[at+i]=b[i]*g;at+=b.length+Math.round(.07*R)}return o},
  /* buffalo: a low, drawn-out grunting bellow, rough in the throat */
  sBuf:R=>voiced(R,.75,u=>82-22*u,envAD(.2,1.1),[[210,95,1],[460,150,.45],[900,260,.15]],.42,29),
  /* lilac-breasted roller: a harsh "chak" */
  sChak:R=>{const n=Math.round(.11*R),o=new Float32Array(n),rn=slcg(41);let b1=0,b2=0;
    for(let i=0;i<n;i++){const t=i/R,w=rn()*2-1;b1+=(w-b1)*.6;b2+=(b1-b2)*.3;o[i]=((b1-b2)*1.6+.35*Math.sin(TAU*1250*t))*Math.min(1,t/.003)*Math.exp(-t/.035)}return o},
  /* a quelea flock: the whoosh of the whole cloud turning (band noise sweeping up and down, rippled by the beats) and the
     flutter of many small wings, each stream a train of soft noise clicks at its own wingbeat */
  sWhoosh:R=>{const n=Math.round(1.9*R),o=new Float32Array(n),rn=slcg(53);let lo=0,bd=0,pk=1e-6;
    for(let i=0;i<n;i++){const u=i/n,t=i/R,fc=350+1500*Math.sin(Math.PI*Math.min(1,u*1.3))**2,f=2*Math.sin(Math.PI*fc/R),hi=rn()*2-1-lo-.9*bd;bd+=f*hi;lo+=f*bd;
      o[i]=bd*(1-.35*(.5+.5*Math.sin(TAU*17*t+3*Math.sin(TAU*2.3*t))))*Math.sin(Math.PI*u)**1.6;pk=Math.max(pk,Math.abs(o[i]))}
    for(let i=0;i<n;i++)o[i]*=.5/pk;return o},
  sFlut:R=>{const n=Math.round(1.3*R),o=new Float32Array(n),rn=slcg(59),Wb=[];for(let k=0;k<9;k++)Wb.push([13+rn()*9,rn()*TAU,.4+.6*rn()]);
    const f=2*Math.sin(Math.PI*900/R);let lo=0,bd=0,pk=1e-6;
    for(let i=0;i<n;i++){const t=i/R,u=i/n,hi=rn()*2-1-lo-1.1*bd;bd+=f*hi;lo+=f*bd;let a=0;for(const[fr,ph,g]of Wb)a+=g*Math.max(0,Math.sin(TAU*fr*t+ph))**6;
      o[i]=(bd*.8+lo*.3)*a*Math.min(1,u*6)*Math.pow(1-u,1.3);pk=Math.max(pk,Math.abs(o[i]))}
    for(let i=0;i<n;i++)o[i]*=.5/pk;return o},
  /* vultures have no song, only the sounds a syrinx without muscles makes: a breathy hiss forced through the open bill,
     rasped by the throat; a low guttural grunt; a dry cackle of quick rough pulses (Rüppell's at a squabble); and the
     downstroke of a 2 m wing, a soft low rush of air */
  sVHiss:R=>{const n=Math.round(.62*R),o=new Float32Array(n),rn=slcg(61);let lo=0,bd=0,pk=1e-6;const f=2*Math.sin(Math.PI*3200/R);
    for(let i=0;i<n;i++){const u=i/n,t=i/R,hi=rn()*2-1-lo-.55*bd;bd+=f*hi;lo+=f*bd;
      o[i]=bd*(.7+.3*Math.sin(TAU*38*t+2*Math.sin(TAU*7*t)))*Math.min(1,u/.08)*Math.pow(1-u,1.4);pk=Math.max(pk,Math.abs(o[i]))}
    for(let i=0;i<n;i++)o[i]*=.45/pk;return o},
  sVGrunt:R=>{const a=voiced(R,.34,u=>96-30*u,envAD(.1,1.6),[[380,170,1],[850,260,.45],[1700,500,.15]],.85,67);
    for(let i=0;i<a.length;i++)a[i]*=.65+.35*Math.sin(TAU*24*i/R);return a},
  sVCroak:R=>{const P=voiced(R,.075,u=>300-90*u,envAD(.12,1.2),[[700,260,1],[1500,420,.5],[2600,600,.2]],.9,71),gap=Math.round(.062*R),k=4+(R%3),
    o=new Float32Array(k*(P.length+gap));for(let j=0;j<k;j++){const g=(1-j*.13)*(j%2?.85:1);for(let i=0;i<P.length;i++)o[j*(P.length+gap)+i]=P[i]*g}return o},
  sVWing:R=>{const n=Math.round(.75*R),o=new Float32Array(n),rn=slcg(73);let lo=0,bd=0,pk=1e-6;
    for(let i=0;i<n;i++){const u=i/n,fc=180+520*Math.sin(Math.PI*u),f=2*Math.sin(Math.PI*fc/R),hi=rn()*2-1-lo-1.2*bd;bd+=f*hi;lo+=f*bd;
      o[i]=(bd+.4*lo)*Math.sin(Math.PI*Math.min(1,u*1.25))**1.8;pk=Math.max(pk,Math.abs(o[i]))}
    for(let i=0;i<n;i++)o[i]*=.5/pk;return o}};

/* thunder from the weather's lightning: the crack first when the strike is near, the roll later and duller when it is far */
function thunder(far){const near=far<.45,k=near?pick(["dTh1","dTh2","dTh3"]):pick(["dTh4","dTh5"]);sLater(.4+far*5,()=>sShot(k,near?.9:.6,null,1,1-.06*far))}
window.__serThn=()=>thunder(rnd());
/* a lion's roar and the grunts after it, from where it stands: on the ambient timer, or as the male roars on screen (which
   puts the timer off a while, so two roars don't follow each other) */
function lionRoarSnd(a,timed){if(!sOK()||!sAmb())return;if(!timed)SA.t.lion=Math.max(SA.t.lion,rr(30,60));
  const p=_sP.set(a.x,gH(a.x,a.z)+1,a.z).clone();sShot("sRoar",.9,p,12,a.male?.92:1.05);
  for(let i=0;i<5+(rnd()*5|0);i++)sLater(1.9+i*rr(.7,1),()=>sShot("sGrunt",.75-i*.06,p,12,a.male?.92:1.05))}

function audioUpdate(dt,t){
  for(let i=SA.q.length-1;i>=0;i--)if(SA.q[i].t<=st.t){const e=SA.q[i];SA.q.splice(i,1);e.fn()}
  if(!sOK())return;if(sBus())SA.bus.gain.setTargetAtTime(1,SXs().s.currentTime,.6);
  const w=cl(st.wn,0,1.2),r=WX.rain,nt=LK.night||0;
  sLoop("dCalm",.32*(1-.6*r));sLoop("dWnd",cl(.08+.55*w*w,0,.7)*(1-.3*r));sLoop("dRn",.75*ss(.02,.5,r));sLoop("dRn2",.6*ss(.55,1,r));
  if(!sAmb()||!AG.length)return;
  const T=SA.t;for(const k in T)T[k]-=dt;const near=a=>_sP.set(a.x,gH(a.x,a.z)+1,a.z);
  if(T.ele<0){T.ele=rr(18,40);const a=pick(AG.filter(o=>o.k==="elephant"));if(a)sShot("sEle",.9*(a.mother?.6:1),near(a),10,a.mother?1.6:rr(.9,1.1))}
  if(T.lion<0){T.lion=rr(40,90)*(1.6-nt);const L=AG.filter(o=>o.lion),a=L.length&&pick(L);
    if(a&&(nt>.4||(LK.sunset||0)+(LK.sunrise||0)>.4||rnd()<.25))lionRoarSnd(a,1)}
  if(T.zeb<0){T.zeb=rr(10,30);const Z=AG.filter(o=>o.k==="zebra"),a=Z.length&&(Z.find(o=>o.act&&/alert|flee/.test(o.act.k))||pick(Z));if(a&&nt<.7)sShot("sZeb",.7,near(a),9,rr(.95,1.08))}
  if(T.buf<0){T.buf=rr(7,18);const G=AG.filter(o=>o.k==="buffalo"),a=G.length&&pick(G);if(a)sShot("sBuf",.6,near(a),8,a.mother?1.7:a.male?rr(.85,.95):rr(.95,1.08))}
  /* rollers call as they fly from tree to tree */
  for(const b of FB)if(b.k==="roller"&&b.mode==="flyto"&&b.u<.1&&!b.called){b.called=1;sShot("sChak",.5,b.pos,6,rr(.95,1.1))}else if(b.mode!=="flyto")b.called=0;
  vultureSnd(dt,nt);
  /* crickets in the grass at dusk and through the night; frogs at the water in the rains and after a shower */
  if(T.crk<0){const on=Math.max(nt,(LK.sunset||0)*.7)*(1-r);T.crk=on>.2?rr(.4,1.6)/on:3;
    if(on>.2){const a=rnd()*TAU,d=rr(3,16);sShot(pick(["dOk1","dOk2","dOk3","dOk4","dOc1","dOc2","dOc3"]),.35*on,_sP.set(_cl.x+Math.cos(a)*d,gH(_cl.x,_cl.z),_cl.z+Math.sin(a)*d),5,rr(.95,1.05))}}
  if(T.frog<0){const on=cl(Math.max(nt*.8,WX.wet*.7)*(.4+.6*SEA.wl),0,1);T.frog=on>.15?rr(.8,3)/on:4;
    if(on>.15){const a=rnd()*TAU,s=shoreAt(a);sShot(pick(["dFr1","dFr2","dFr3","dFr4","dFr5","dFr6"]),.45*on,_sP.set(s[0],POND.wy,s[1]),6,rr(.95,1.05))}}}
/* the vultures: a call as one drops low to a tree, and as it lands (more often when another already sits near); now and then
   from a perch; a faint one from the thermal high over the island; and each wingbeat heard within about 16 m, or the air
   of a close glide going past */
const vS=(k,g,p,ref,rate)=>{if(window.__vs)window.__vs.push([+st.t.toFixed(1),k,+p.distanceTo(_cl).toFixed(1)]);sShot(k,g,p,ref,rate)},
  vCall=(b,g)=>vS(pick(["sVHiss","sVGrunt","sVGrunt","sVCroak"]),g,b.pos,6,rr(.9,1.08));
function vultureSnd(dt,nt){for(const b of FB){if(b.k!=="vulture")continue;const d=b.pos.distanceTo(_cl),m=b.mode;
    if(m==="flyto"&&b.u>.45&&b.pos.y-b.to.y<4&&!b.sw){b.sw=1;if(rnd()<.35)vCall(b,.55)}
    if(m==="perch"&&b.pm!=="perch"){const pal=FB.some(o=>o!==b&&o.k==="vulture"&&o.mode==="perch"&&o.pos.distanceTo(b.pos)<7);
      if(rnd()<(pal?.8:.5))sLater(rr(.2,.6),()=>{vCall(b,.6);if(pal&&rnd()<.5)sLater(rr(.5,1.2),()=>vS("sVCroak",.5,b.pos,6,rr(.95,1.1)))});b.vt=rr(20,50)}
    if(m==="perch"&&(b.vt=(b.vt||30)-dt)<0){b.vt=rr(25,60);if(nt<.5&&rnd()<.5)vCall(b,.45)}
    if(m!=="flyto")b.sw=0;b.pm=m;
    const fi=Math.floor(b.flap);if(b.fA>.3&&d<16&&fi!==b.fi)vS("sVWing",.55*b.fA,b.pos,5,rr(.85,1.05));b.fi=fi;
    if(m!=="perch"&&b.fA<.3&&d<7&&!b.ps&&b.vel.length()>1.5){b.ps=1;vS("sVWing",.4,b.pos,4,rr(.6,.75))}else if(d>11)b.ps=0}
  if(SA.t.vul<0){SA.t.vul=rr(45,110);const V=FB.filter(o=>o.k==="vulture"&&o.mode==="soar");if(V.length&&nt<.5&&rnd()<.6)vS(pick(["sVGrunt","sVCroak"]),.35,pick(V).pos,6,rr(.9,1.05))}}
UPD.push(audioUpdate);
HIDE.push(on=>{const x=SXs();if(!on&&SA.bus&&x&&x.s){SA.bus.gain.setTargetAtTime(0,x.s.currentTime,.25);const L=SA.lp;SA.lp={};setTimeout(()=>{for(const k in L)try{L[k].s.stop()}catch(e){}},1500)}});

/* the heavy builds (animal bodies, trees) run one after another, handing the main thread back between them */
/* how far the savanna's first visit is (its builds, then its warm-up), for the pill of the switch */
let _bi=0,_wp=0;window.__serProg=()=>.6*_bi/(BUILD.length||1)+.4*_wp;
const READY=(async()=>{window.__serBusy=1;
  for(const f of BUILD){try{await f()}catch(e){window.__serErr=String(e&&e.stack||e)}_bi++;_yt=0;await breathe()}
  onSer(root);
  window.__serBusy=0;window.__serReady=true})();
/* the savanna's first drawn frame linked every one of its shaders and uploaded every texture and buffer in one task: seconds
   with the loading screen frozen (tens on software GL), then the whole scene at once. The app has this done first, before it
   draws the savanna: programs made a few objects at a time between page frames, then linked one by one (with
   KHR_parallel_shader_compile the driver links them off the main thread and each is only collected once done), then the
   textures uploaded, then the buffers. Made for the scene as it is shown (its lights, fog, the composer's target), so the
   frame reuses them */
const tick=()=>Promise.race([nextFrame(),new Promise(r=>setTimeout(r,50))]);
window.__serWarm=async on=>{if(!Cn||!on())return;window.__serBusy=1;
  try{show(true);
    const rt=Ta&&Ta.readBuffer||null,P=Cn.properties,mats=new Set(),progs=new Set(),tex=new Set(),seen=new Set(),objs=[];
    /* the savanna (hidden parts too) and what else the view draws (the app's sky); the shadow pass's own materials as it
       will set them up (no fog in it); and the composer's passes, each drawn alone (no lights) into a target or the screen */
    const dk=new Set(),put=o=>{if(!o.material||seen.has(o))return;seen.add(o);objs.push([o,0]);const q=depthTwin(o,dk);if(q)objs.push([q,1])};
    root.traverse(put);Jt.traverseVisible(o=>{if(o.layers.test(De.layers))put(o)});
    for(const[q,sc]of window.__cyPassMats?window.__cyPassMats([gradeM]):[])objs.push([q,sc?2:3]);
    const slice=async(n,f,a,b)=>{for(let i=0;i<n;){if(!on())return false;_wp=Math.max(_wp,a+(b-a)*i/(n||1));const t=performance.now(),prt=Cn.getRenderTarget(),fg=Jt.fog;Cn.setRenderTarget(rt);
      try{for(;i<n&&performance.now()-t<10;i++)f(i)}finally{Jt.fog=fg;Cn.setRenderTarget(prt)}await tick()}return on()};
    const fog=Jt.fog;
    if(!await slice(objs.length,i=>{const[o,d]=objs[i];Jt.fog=d?null:fog;if(d===2)Cn.setRenderTarget(null);
      for(const m of Cn.compile(o,De,d>1?o:Jt))mats.add(m);if(d===2)Cn.setRenderTarget(rt)},0,.3))return;
    for(const m of mats){const p=P.get(m);if(p.programs)for(const g of p.programs.values())progs.add(g);else if(p.currentProgram)progs.add(p.currentProgram)}
    const L=[...progs],t0=performance.now();
    while(L.length){if(!on())return;const t=performance.now(),late=!PAR||t-t0>(MOB?9000:6000);
      for(let i=0;i<L.length&&performance.now()-t<10;)if(late||L[i].isReady()){L[i].getUniforms();L.splice(i,1)}else i++;
      _wp=Math.max(_wp,.3+.3*(1-L.length/(progs.size||1)));await tick()}
    const add=v=>{if(v&&v.isTexture&&!v.isRenderTargetTexture&&v.version>0&&v.image&&v.image.complete!==false)tex.add(v)};
    for(const m of mats){for(const k in m)add(m[k]);if(m.uniforms)for(const k in m.uniforms)add(m.uniforms[k]&&m.uniforms[k].value)}
    const tl=[...tex];if(!await slice(tl.length,i=>Cn.initTexture(tl[i]),.6,.75))return;
    /* the buffers come with a first draw: draws into a target of one pixel like the composer's (programs do not depend on its
       size or samples), the savanna's meshes some 60k vertices at a time (the rest hidden for it), then all of it with its shadows */
    if(!rt)return;const r=rt.clone();r.samples=0;r.setSize(1,1);
    const px=sh=>{const prt=Cn.getRenderTarget(),au=Cn.shadowMap.autoUpdate;Cn.shadowMap.autoUpdate=false;Cn.shadowMap.needsUpdate=sh;
      try{Cn.setRenderTarget(r);Cn.render(Jt,De)}finally{Cn.setRenderTarget(prt);Cn.shadowMap.autoUpdate=au;Cn.shadowMap.needsUpdate=false}};
    try{
    const ms=[];root.traverse(o=>{if(o.geometry&&o.visible)ms.push(o)});
    for(let i=0;i<ms.length;){if(!on())return;const t=performance.now(),j=i;
      for(;i<ms.length&&performance.now()-t<12;){let e=i,nv=0;for(;e<ms.length&&(e===i||nv<6e4);e++){const g=ms[e].geometry,a=g.attributes.position;nv+=a?a.count:0}
        const vis=ms.map(o=>o.visible);for(const o of ms)o.visible=false;for(let k=i;k<e;k++)ms[k].visible=vis[k];
        try{px(false)}finally{ms.forEach((o,k)=>o.visible=vis[k])}i=e}
      _wp=Math.max(_wp,.75+.2*i/(ms.length||1));if(i>j)await tick()}
    if(!on())return;px(true)}finally{r.dispose()}
    /* the app paces its frames on the GPU (a frame over a second there holds the next ones back for three times as long): the
       first one is drawn once all this is done there */
    if(window.__cyFence)await window.__cyFence(2e4)}
  finally{window.__serBusy=0}};
const QA={onScr,Ta,Cn,De,Ce,Ct,pi,st,WX,LK,LIT,W,S,YAW,gH,pondD,POND,toW,root,skyU,SEA,GRASS,
  /* a season through the site's own control, eased in at once */
  season:i=>{window.__set&&window.__set({season:i});SEA.set=false},
  lookAt(px,py,pz,tx,ty,tz){De.position.copy(toW(px,py,pz));const t=toW(tx,ty,tz);if(Ce){Ce.minDistance=.02;Ce.target.copy(t);Ce.update()}De.lookAt(t)},
  eye(){const p=W.worldToLocal(De.position.clone());return{x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2)}},
  tod(p){st.tod=p||null;const ph=phaseNow();for(const k in LK)LK[k]=k===ph?1:0;applyLighting(0)},
  hour(h){st.hour=h==null?null:h;applyLighting(0)},
  freeze(on){st.lock=!!on},
  /* every grass chunk held at one tier (1 blades, 2 cards; 0 lets the distance pick again), to compare them side by side */
  grLv(v){QX.grLv=v||0;GCV.p.set(1e9,0,0)},
  step(n,dt){for(let i=0;i<(n||1);i++)step(dt||1/30)},
  count(){let m=0,v=0;root.traverse(o=>{if(o.isMesh||o.isPoints){m++;const g=o.geometry;v+=(g.attributes.position?g.attributes.position.count:0)*(o.isInstancedMesh?o.count:1)}});return{meshes:m,verts:v}}};
Object.assign(QA,QX);
if(X.dbg)window.__serQA=()=>QA;
return READY}
})();
