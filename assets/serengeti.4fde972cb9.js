/* 塞伦盖蒂草原 · Serengeti — a floating East-African savanna island, lazy-loaded on camera layer 4.
   Built the desert's way: everything is authored in metres inside W (1 unit = 1 m) and drawn at S world units per metre,
   so the ~48 m island sits in the shared orbit camera, its clamps and the sun's shadow frustum exactly as the desert does.
   The sky (the app's shared sky sphere, the desert's cloud-sea dome, its light rig and colour grade) is the desert's,
   ported unchanged, so the same time, weather and wind give the same sky. Every plant, rock and animal is generated here
   in three.js: the animals are signed-distance bodies meshed once at load, skinned to their own bones on the GPU and
   driven by per-species gaits, inverse kinematics on the ground, and an autonomous behaviour model. */
(()=>{
window.__serInit=getX=>{try{return init(getX)}catch(e){window.__serErr=String(e&&e.stack||e);return Promise.resolve()}};
function init(getX){
const X=getX(),T=X.T,{Jt,De,Ce,Cn,Ta,Ue,Ct,qt,jt,pi,dc}=X,MOB=!!X.kn;
const V3=T.V3,C3=T.Color,Q4=T.Quat,TAU=Math.PI*2,D2R=Math.PI/180;
/* layer 4: the savanna's own objects; 5: drawn by the main camera only (grass, particles), never in the pond's reflection;
   7: what the pond reflects */
const L4=4,L5=5,LR=7;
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
const onSer=o=>o.traverse(c=>{if(c.userData.L5){c.layers.mask=1<<L5;return}c.layers.mask=(1<<L4)|(c.userData.refl?1<<LR:0)});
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
const _v=new V3(),_v2=new V3(),_q=new Q4(),_yAx=new V3(0,1,0),_xAx=new V3(1,0,0),_zAx=new V3(0,0,1);
const toW=(x,y,z)=>W.localToWorld(_v.set(x,y,z)).clone();
const ROOT=()=>(window.CY&&CY.root)||"";
const BUILD=[],QX={};

/* a material's programs are linked before it is first drawn where the GPU can link in parallel; otherwise compiled now */
const warm=(o,rt,cam)=>{const rv=root.visible,prt=Cn.getRenderTarget();root.visible=true;Cn.setRenderTarget(rt===undefined?Ta.readBuffer||null:rt);let p;
  try{p=Cn.compileAsync(o,cam||De,Jt)}catch(_){p=Promise.resolve()}Cn.setRenderTarget(prt);root.visible=rv;
  return Promise.race([p.catch(()=>0),new Promise(r=>setTimeout(r,MOB?9000:6000))])};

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
/* the kopje: a granite outcrop on the right whose flat slabs the lions lie on */
const KOP={x:14.2,z:2.6};
const kopF=(x,z)=>ss(.18,.62,G2(x,z,KOP.x,KOP.z,5.4,4.2)+.55*G2(x,z,16.8,-1.6,2.6,2.2)+.45*G2(x,z,12.4,6.4,2.4,2));
function groundRaw(x,z){
  let h=.42*(fbm2(x*.075+3.1,z*.075+7.3,4)-.5)*2+.16*(fbm2(x*.31,z*.31,3)-.5);
  h+=.55*ss(-3,-15,z)*(1-.5*ss(6,18,x));
  h+=.25*G2(x,z,-13.5,-1.5,6,5);
  const k=kopF(x,z);h+=k*(1.45+.25*(fbm2(x*.9,z*.9,2)-.5))+.6*G2(x,z,16.8,-1.6,2.,1.6);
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
let TER=null;
(function buildTerrain(){
  const NA=MOB?200:288,NT=MOB?62:84,NS=14,NU=MOB?36:48,NJ=NT+NS+NU+1;
  const P=new Float32Array(NA*NJ*3),Cc=new Float32Array(NA*NJ*3),K=new Float32Array(NA*NJ*2);
  const soil=sC(.5,.36,.22),soilD=sC(.38,.27,.16),mud=sC(.3,.23,.15),rock=sC(.5,.46,.42),rockD=sC(.33,.3,.27);
  const st=[sC(.66,.4,.24),sC(.52,.31,.19),sC(.74,.55,.36),sC(.45,.27,.17),sC(.6,.45,.31),sC(.37,.25,.17)];
  const c=new C3();
  for(let ia=0;ia<NA;ia++){const a=ia/NA*TAU,ca=Math.cos(a),sa=Math.sin(a),R=rimR(a);
    for(let j=0;j<NJ;j++){let x,y,z,k0=0,k1=0;
      if(j<NT){const u=Math.pow(j/(NT-1),.92)*.985;x=ca*R*u;z=sa*R*u;y=gH(x,z);k0=1;
        const pd=pondD(x,z),kp=kopF(x,z),n=fbm2(x*.5,z*.5,3);
        c.copy(soil).lerp(soilD,n);
        if(pd<1.6){const w=1-ss(-.2,1.6,pd);c.lerp(mud,w);k1=w}
        if(kp>.3){c.lerp(rock,ss(.3,.75,kp));c.lerp(rockD,.5*fbm2(x*1.3,z*1.3,3)*ss(.3,.75,kp));k0=1-ss(.3,.6,kp)}
      }else if(j<NT+NS){const t=(j-NT)/(NS-1);
        const top=gH(ca*R*.985,sa*R*.985),bot=Math.min(top-2.4,underY(ca*R,sa*R,1)+.4);
        /* the lip rounds over, then a near-vertical wall bulges out between the ledges */
        const lip=ss(0,.28,t),rr2=R*(.985+.025*Math.sin(Math.min(1,t*3.2)*Math.PI*.5)-.035*ss(.5,1,t)+.02*Math.sin(t*9+a*3)*(1-lip*.3));
        x=ca*rr2;z=sa*rr2;y=mix(top,bot,t<.28?(t/.28)*.12:.12+(t-.28)/.72*.88);
        const n=fbm2(a*6,y*.9,3),b=st[Math.abs(Math.floor(y/1.1+n*1.2+11))%st.length];c.copy(b).multiplyScalar(.85+.3*n);
        if(t<.12)c.lerp(soilD,.6);
      }else{const t=(j-NT-NS)/NU,rho=1-t;x=ca*R*rho*.97;z=sa*R*rho*.97;y=underY(x,z,rho);
        const n=fbm2(x*.3+a,y*.8,3),b=st[Math.abs(Math.floor(y/1.1+n*1.4+11))%st.length];c.copy(b).multiplyScalar(.62+.3*n);
      }
      if(j>=NT){/* overhangs and weathered pockets, pushed along the outward direction */
        const n=fbm3(x*.22,y*.35,z*.22,3)-.5,rad=j<NT+NS?.9:1.6;x+=ca*n*rad;z+=sa*n*rad;y+=(j>=NT+NS?n*.8:0)}
      const o=(ia*NJ+j)*3;P[o]=x;P[o+1]=y;P[o+2]=z;Cc[o]=c.r;Cc[o+1]=c.g;Cc[o+2]=c.b;K[(ia*NJ+j)*2]=k0;K[(ia*NJ+j)*2+1]=k1}}
  const I=[];for(let ia=0;ia<NA;ia++){const ib=(ia+1)%NA;for(let j=0;j<NJ-1;j++){const a=ia*NJ+j,b=ib*NJ+j;I.push(a,b,a+1,b,b+1,a+1)}}
  const g=geoFrom(P,null,Cc,I,{aK:{a:K,n:2}});
  /* the shared centre points (top and bottom) take one averaged normal */
  const N=g.attributes.normal;[0,NJ-1].forEach(j=>{const s=new V3();for(let ia=0;ia<NA;ia++)s.add(_v.fromBufferAttribute(N,ia*NJ+j));s.normalize();for(let ia=0;ia<NA;ia++)N.setXYZ(ia*NJ+j,s.x,s.y,s.z)});
  TER={g,NA,NJ}})();
const terU={uWet:{value:0},uGreen:{value:.5},uT:{value:0},uWL:{value:POND.wWet}};
const terM=new T.MSM({vertexColors:true,roughness:.96,metalness:0});
terM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,terU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec2 aK;varying vec2 vK;varying vec3 vWp;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvK=aK;vWp=position;");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uWet,uGreen,uWL;varying vec2 vK;varying vec3 vWp;"+GLSL_NOISE)
    .replace("#include <color_fragment>",`#include <color_fragment>
      float n=dfbm(vWp.xz*.7),n2=dn2(vWp.xz*3.1);
      vec3 gr=mix(vec3(.2,.13,.045),vec3(.06,.1,.02),uGreen);
      diffuseColor.rgb=mix(diffuseColor.rgb,gr,vK.x*(.35+.3*n)*(.4+.6*uGreen));
      diffuseColor.rgb*=.86+.28*n2*vK.x+.2*(n-.5);
      /* the pond's margin: wet and dark just above the waterline, cracked pale mud higher up in the dry season */
      float above=vWp.y-uWL,wetB=vK.y*(1.-smoothstep(.02,.35,above));
      float crack=smoothstep(.42,.5,abs(fract(dn2(vWp.xz*1.6)*6.)-.5))*vK.y*smoothstep(.05,.3,above)*(1.-uWet);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55,clamp(wetB+uWet*.25*vK.x,0.,1.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.19,.11),vK.y*smoothstep(.1,.5,above)*(1.-uWet)*.6);
      diffuseColor.rgb*=1.-.35*crack;`)
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.45,vK.y*(1.-smoothstep(.02,.3,vWp.y-uWL)));")};
terM.customProgramCacheKey=()=>"serTer";
const terMesh=new T.Mesh(TER.g,terM);terMesh.receiveShadow=true;terMesh.castShadow=true;terMesh.userData.refl=1;W.add(terMesh);

/* ---------------- where things stand (island metres; +x right, +z toward the default view) ----------------
   ~65% open grass, ~15% open woodland on the left, ~10% water, ~10% the rocky kopje on the right. */
const TREES=[
  {k:"acacia",x:-14.2,z:-1.2,h:7.4,r:6.4,s:3},
  {k:"acacia",x:-8.4,z:-9.6,h:5.6,r:4.4,s:5},
  {k:"acacia",x:-18.6,z:6.8,h:4.8,r:3.6,s:7},
  {k:"acacia",x:4.6,z:-13.4,h:4.2,r:3.2,s:9},
  {k:"acacia",x:-11.5,z:9.4,h:3.2,r:2.4,s:13},
  {k:"baobab",x:12.6,z:-10.8,h:9.6,r:5.2,s:21}];
const SHRUBS=[[-16.5,-6.5,1.2],[-10.5,-3.2,.9],[-6.6,-13.2,1.1],[-19.2,1.4,.8],[-3.2,-15.8,.8],[9.4,-6.2,.9],[16.6,-6.8,.8],[18.8,6.4,.7],[-13.6,13.2,.9],[7.6,12.6,.6],[-21,-3,.7],[1.5,-9.5,.6]];
const TERMITE=[[-4.6,-6.4,2.1],[10.4,9.6,1.3]];
/* the kopje's boulders: granite worn round and split; the flat slabs between them are part of the ground (the lions' beds) */
const BOULD=[[16.2,-1.4,1.9,1.4,1.5,.3],[17.9,1.6,1.4,1.1,1.2,1.1],[13.2,-1.8,1.1,.8,1,2],[12.2,5.4,1.2,1,.9,.5],[15.8,5.6,.9,.7,.8,2.4],
  [18.6,-3.8,1.,.8,.9,1.2],[11,1.6,.7,.5,.6,.2],[14.6,8.4,.8,.6,.7,2.9],[19.4,4,.8,.6,.7,.9],[9.8,-3.6,.6,.45,.55,1.7],[-20.6,-8.6,.7,.5,.6,.4],[6.4,-16.2,.6,.4,.5,2.2]];
const TREE_EXCL=[...TREES.map(t=>[t.x,t.z,t.k==="baobab"?2.4:.5]),...TERMITE.map(([x,z,r])=>[x,z,r*.6]),...BOULD.map(b=>[b[0],b[1],Math.max(b[2],b[4])*.85])];
/* where the lions rest: the flat tops of the kopje */
const LION_BEDS=[[14.4,1.8],[15.2,3.6],[13.4,4.2]];

/* ---------------- sky: the desert's sky, unchanged ----------------
   The shared sky sphere (clouds, sun, moon, stars) follows the camera, lowered so its horizon lies on the cloud sea's horizon;
   the cloud-sea dome, the light presets, the weather smoothing, the colour grade and the sun shafts are the desert's own
   (src/desert.js, "sun", "sky", "colour grade", "time of day", "weather" and applyLighting), carried over line for line so the
   two scenes give the same sky for the same time, weather and wind. Only what has no place on a grassland is left out:
   dust storms, snow, hail and the sand mirage. */
const SUN={azL:157*D2R,lazL:148*D2R,el:15*D2R};
const sunAzW=()=>SUN.azL+YAW;
function loadTex(rel,k=0){
  return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{if(!img.naturalWidth)return img.onerror();const t=new T.CTex(img);t.colorSpace="srgb";t.wrapS=t.wrapT=1000;t.anisotropy=MOB?4:8;t.needsUpdate=true;res(t)};
    img.onerror=()=>k<4?setTimeout(()=>loadTex(rel,k+1).then(res,rej),1500<<k):rej(0);img.src=ROOT()+rel+(k?"?r="+k:"")})}
const SKY_TILE=Math.PI*.5,SKY_HOR=-16*D2R,VD_DROP=200*Math.tan(-SKY_HOR);
const skyU={map:{value:null},uYaw0:{value:168*D2R},uTile:{value:SKY_TILE},uVspan:{value:SKY_TILE*(576/1024)},uHor:{value:SKY_HOR},
  uSkyK:{value:1.45},uSunDir:{value:new V3()},uSunVis:{value:1},uExpo:{value:1},uCon:{value:1.08},
  uK:{value:new T.V4(1,0,0,0)},uMoonW:{value:new V3(0,.3,-1)},uMoonL:{value:1},uT:{value:0},
  uCov:{value:0},uDark:{value:0},uHg:{value:0},uDust:{value:0},uDustC:{value:new C3("#a77a4a")},uRain:{value:0},uShaft:{value:0},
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

const gradeM=new T.SM({uniforms:{tDiffuse:{value:null},uCon:{value:.08},uSat:{value:1.06},uLift:{value:.012},uVig:{value:.26},uRay:{value:.32},uAsp:{value:1},uTint:{value:new V3(1.02,1,.97)},uSun:{value:new T.V2(.8,.7)},uSunOn:{value:1}},
  depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uSat,uLift,uVig,uRay,uAsp,uCon,uSunOn;uniform vec3 uTint;uniform vec2 uSun;varying vec2 vUv;
  void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
   if(uRay*uSunOn>.001){
    const int NS=${MOB?10:18};vec2 d=(uSun-vUv)/float(NS)*.7;
    vec2 dq=vUv-uSun;dq.x*=uAsp;float ang=atan(dq.y,dq.x);float j=.5+.25*sin(ang*7.+length(dq)*5.)+.25*sin(ang*13.-1.7);
    vec2 p=vUv+d*j;vec3 acc=vec3(0.);float w=1.,ws=0.;
    for(int i=0;i<NS;i++){vec2 o=d*.35;vec3 s=(texture2D(tDiffuse,p).rgb*2.+texture2D(tDiffuse,p+vec2(o.y,-o.x)).rgb+texture2D(tDiffuse,p-vec2(o.y,-o.x)).rgb)*.25;
     vec2 qs=p-uSun;qs.x*=uAsp;float l=dot(s,vec3(.3,.55,.15));acc+=s*smoothstep(.5,1.5,l)*(.35+.65*exp(-dot(qs,qs)*7.))*w;ws+=w;w*=.94;p+=d;}
    c+=acc/ws*uRay*uSunOn*.6*vec3(1.,.82,.6)*exp(-dot(dq,dq)*1.6);}
   c=max(c,0.);c=.18*pow(c/.18+1e-5,vec3(1.+uCon));float L=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(L),c,uSat);c*=uTint;c+=uLift*vec3(1.,.95,.9)/(1.+L*6.);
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
  day:{el:46,az:0,sel:40,col:"#fff0d8",I:2.9,sky:"#b4cdea",gnd:"#d8b483",hI:.95,exp:1,con:.05,sat:1.03,ray:.16,vig:.2,tint:[1,1,1],lift:.008,top:"#2e6cd0",bot:"#b4cfee",glow:"#ffd9b0"},
  night:{el:21,az:0,sel:2.1,col:"#abc9f0",I:1.6,sky:"#22346a",gnd:"#12141c",hI:.15,exp:.7,con:.14,sat:.86,ray:0,vig:.33,tint:[.86,.93,1.12],lift:.004,top:"#0b1534",bot:"#28355a",glow:"#000000"}};
const _c1=new C3(),_c2=new C3(),_c3=new C3();
let LK={sunset:1,sunrise:0,day:0,night:0};
function blendL(k){let s=0;for(const p in LK)s+=LK[p]*LIT[p][k];return s}
function blendC(k,out){out.setRGB(0,0,0);for(const p in LK){if(LK[p]>0){_c2.set(LIT[p][k]);out.r+=_c2.r*LK[p];out.g+=_c2.g*LK[p];out.b+=_c2.b*LK[p]}}return out}
const moonAzL=98*D2R;
let _shMask=null;

/* ---------------- weather ----------------
   晴 clear (scattered/towering/cirrus), 阴 overcast, 雾 morning mist, 雨 rain (light/moderate/heavy/thunderstorm). The long
   rains come in the wet season; a shower soaks the grass, swells the pond and leaves the air washed and a rainbow behind. */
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

const LMASK=(1<<L4)|(1<<L5);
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
  if(pi){pi.position.copy(d).multiplyScalar(40);if(pi.target){pi.target.position.set(0,-1,0);pi.target.updateMatrixWorld()}
    blendC("col",pi.color);pi.color.lerp(_c1.set("#dfe4ee"),.5*WX.ovc).lerp(_c1.set("#f1ece4"),.55*WX.fa).lerp(_c1.set("#ffc27a"),.4*WX.clr);
    pi.intensity=blendL("I")*WX.sunK*(1-.4*gl*(1-.5*nk))+WX.flash*2.4;pi.castShadow=true;
    const sc=pi.shadow.camera;if(sc.right!==12.5){Object.assign(sc,{left:-12.5,right:12.5,top:12.5,bottom:-12.5,near:1,far:90});sc.updateProjectionMatrix()}
    pi.shadow.bias=-.0004;pi.shadow.normalBias=.025;pi.layers.enable(L4);pi.layers.enable(LR);
    if(pi.shadow.camera.layers.mask!==(1<<L4)){if(_shMask==null)_shMask=pi.shadow.camera.layers.mask;pi.shadow.camera.layers.mask=1<<L4}}
  if(dc){blendC("sky",dc.color);dc.color.lerp(_c1.set("#a4acb8").multiplyScalar(1-.9*nk),.6*WX.ovc).lerp(_c1.set("#d6dade").multiplyScalar(1-.85*nk),.6*WX.fa);
    if(dc.groundColor)blendC("gnd",dc.groundColor);
    gd(dc.color,.4*gl,0);dc.intensity=blendL("hI")*(1+.2*WX.ovc+.55*WX.fa)*(1-.35*WX.dark)*(1-.36*gl*(1+.5*nk))+WX.flash*1.6;dc.layers.enable(L4);dc.layers.enable(LR)}
  if(Cn){Cn.toneMappingExposure=blendL("exp")*(1+.1*WX.ovc)*(1-.22*gl*(1+.5*nk));Cn.shadowMap.enabled=true}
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
  skyU.uCov.value=WX.ovc;skyU.uDark.value=WX.dark;skyU.uHg.value=0;skyU.uDust.value=0;skyU.uRain.value=WX.rain;skyU.uShaft.value=WX.shaft;skyU.uRb.value=WX.rb;
  {const ma=moonAzL+YAW;skyU.uMoonW.value.set(Math.sin(ma),.3,Math.cos(ma));skyU.uMoonL.value=jt&&jt.uMoonVis?cl(jt.uMoonVis.value*1.2,.25,1):1}
  skyU.uBolt.value=WX.bolt;skyU.uBoltA.value=WX.boltA;skyU.uBoltS.value=WX.boltS;skyU.uBoltE.value=WX.boltE;
  skyU.uIc.value=WX.icF*(.6+.4*Math.sin(st.t*47));skyU.uIcA.value=WX.icA;
  skyU.uRbDir.value.copy(d).negate();
  if(Jt.fog){const far=Math.max(mix(900,150,ss(.3,1,WX.rain)*.85),De.position.distanceTo(_v.setFromMatrixPosition(W.matrixWorld))/.69);
    const cdw=De.position.distanceTo(_v.setFromMatrixPosition(W.matrixWorld)),fk=.72*WX.fa;Jt.fog.far=mix(far,Math.min(far,cdw*2.4),fk);Jt.fog.near=mix(far*.45,cdw*.4,fk);
    _c1.copy(jt?jt.bot.value:_c1.set("#c8b8b0")).multiplyScalar(.9);Jt.fog.color.copy(_c1)}
  const g=gradeM.uniforms;g.uCon.value=blendL("con")*(1-.45*WX.ovc)*(1-.5*WX.fa);g.uSat.value=blendL("sat")*(1-.25*WX.ovc)*(1-.25*WX.fa)*(1-.3*gl);g.uRay.value=blendL("ray")*(1-WX.ovc)*(1-.6*WX.fa)+.3*WX.clr;g.uVig.value=blendL("vig");g.uLift.value=blendL("lift");
  g.uTint.value.set(0,0,0);for(const p in LK){const t=LIT[p].tint;g.uTint.value.x+=t[0]*LK[p];g.uTint.value.y+=t[1]*LK[p];g.uTint.value.z+=t[2]*LK[p]}
  g.uTint.value.lerp(_v.set(.97,.99,1.03),.5*WX.ovc).lerp(_v.set(1.05,.99,.9),.45*WX.clr);
  g.uAsp.value=innerWidth/Math.max(1,innerHeight)}
const _sp=new V3();
function sunScreen(){
  const a=sunAzW()+blendL("az")*D2R,e=mix(SKY_HOR+.035,46*D2R,LK.day);skyU.uSunDir.value.set(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a));
  _sp.copy(skyU.uSunDir.value).multiplyScalar(100).add(De.position).project(De);
  const inF=_sp.z<1&&Math.abs(_sp.x)<1.4&&Math.abs(_sp.y)<1.4;
  gradeM.uniforms.uSun.value.set(_sp.x*.5+.5,_sp.y*.5+.5);gradeM.uniforms.uSunOn.value=inF?(1-ss(1,1.4,Math.max(Math.abs(_sp.x),Math.abs(_sp.y))))*(1-LK.night):0}

/* ---------------- seasons: the East African rains, not four temperate seasons ----------------
   The site's four season buttons read here as 短雨 short rains (Nov–Dec: the grass flushes green, flowers come out),
   长雨 long rains (Mar–May: tall green grass, the pond full), 旱季 dry season (Jun–Oct: golden grass, the water drawing back)
   and 深旱 late dry (brown, grazed short, cracked mud round a shrunken pond). Every quantity eases over half a minute or so,
   so a change of season is a continuous turn of colour, height and water level, never a cut. */
const SEAT=[{g:.78,h:.82,fl:.85,wl:.62,lf:.85},{g:1,h:1,fl:.45,wl:1,lf:1},{g:.22,h:.92,fl:.08,wl:.38,lf:.55},{g:0,h:.62,fl:0,wl:0,lf:.18}];
const SEA={g:.22,h:.92,fl:.08,wl:.38,lf:.55,set:false};
function seasonUpdate(dt){const T=SEAT[cl(Ct.season|0,0,3)]||SEAT[2],k=!SEA.set||dt<=0?1:ease(.07,dt);SEA.set=true;
  for(const q of["g","h","fl","wl","lf"])SEA[q]+=(T[q]-SEA[q])*k;
  /* a long shower greens the grass a little and raises the pond, whatever the season */
  const wetB=.25*WX.wet;SEA.gE=Math.min(1,SEA.g+wetB*(1-SEA.g));
  POND.wy=mix(POND.wDry,POND.wWet,Math.min(1,SEA.wl+.35*WX.wet));
  terU.uGreen.value=SEA.gE;terU.uWet.value=Math.max(WX.wet,.3*SEA.wl);terU.uWL.value=POND.wy}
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
const grU={uT:{value:0},uWD:{value:new T.V2(1,0)},uWS:{value:.35},uGT:{value:0},uG:{value:.5},uH:{value:1},uFl:{value:0},uWet:{value:0},
  uAn:{value:Array.from({length:16},()=>new T.V4(0,0,0,0))},uSunV:{value:new V3(0,1,0)},uSunC:{value:new C3(1,.8,.6)},uNt:{value:0}};
const GR_VS=`
uniform float uT,uWS,uGT,uH,uFl;uniform vec2 uWD;uniform vec4 uAn[16];
attribute vec2 aB;varying vec2 vB;varying vec3 vIC;
${GLSL_NOISE}`;
/* the wind and the animals' push, in island metres, applied in the tuft's own frame (its rotation is a yaw, its scale uniform) */
const GR_BEND=`
  vec3 ip=instanceMatrix[3].xyz;mat3 IR=mat3(instanceMatrix);float s2=dot(IR[0],IR[0]);
  float h=aB.x;vB=aB;vIC=instanceColor;
  float hh=h*h;
  float gust=dn2(ip.xz*.09-uWD*uGT*.9)*1.25+dn2(ip.xz*.31+uWD*uGT*.4)*.35;
  float sway=sin(uT*(1.6+1.4*uWS)+dot(ip.xz,uWD)*.7+aB.y*6.28)*(.25+.35*uWS);
  float b=(.08+.7*uWS*gust+.12*sway)*hh;
  vec3 off=vec3(uWD.x*b,0.,uWD.y*b);
  off.x+=sin(uT*2.3+aB.y*17.)*.025*hh*(.3+uWS);off.z+=cos(uT*2.1+aB.y*11.)*.025*hh*(.3+uWS);
  for(int i=0;i<16;i++){vec4 a=uAn[i];if(a.z<=0.)continue;vec2 d=ip.xz-a.xy;float L=length(d);float k=a.w*(1.-smoothstep(a.z*.55,a.z,L));
    if(k>0.){vec2 n=L>1e-3?d/L:vec2(1.,0.);off.xz+=n*k*hh*.9;off.y-=k*h*.35;}}
  float lo=length(off.xz);off.y-=lo*lo*.35;
  transformed*=vec3(1.,mix(.55,1.,uH),1.);
  transformed+=transpose(IR)*off/s2;`;
const grM=new T.LAM({color:0xffffff,side:2});
grM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,grU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+GR_VS)
    .replace("#include <begin_vertex>","#include <begin_vertex>\n"+GR_BEND)
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.8));");
  /* both faces of a blade are lit as the sky-facing side: a flipped back face would read as a black speck */
  sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);").replace("#include <common>","#include <common>\nuniform float uG,uWet,uNt;uniform vec3 uSunV,uSunC;varying vec2 vB;varying vec3 vIC;")
    .replace("#include <color_fragment>",`#include <color_fragment>
      float g=clamp(uG+(vIC.x-.5)*.34,0.,1.),br=1.-smoothstep(0.,.22,uG+(vIC.x-.5)*.2);
      vec3 gB=vec3(.026,.06,.01),gT=vec3(.1,.19,.03),yB=vec3(.13,.08,.025),yT=vec3(.5,.36,.13),bB=vec3(.075,.05,.025),bT=vec3(.27,.19,.09);
      vec3 base=mix(mix(yB,gB,g),bB,br),tip=mix(mix(yT,gT,g),bT,br);
      tip=mix(tip,tip*vec3(1.1,.95,.8),vIC.y);
      vec3 c=mix(base,tip,smoothstep(.0,.9,vB.x))*(.82+.36*vIC.z);
      c*=1.-.3*uWet;
      diffuseColor.rgb=c;`)
    .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {vec3 vd=normalize(-vViewPosition);float bk=pow(max(dot(vd,uSunV),0.),5.);
       totalEmissiveRadiance+=diffuseColor.rgb*uSunC*bk*vB.x*vB.x*1.1*(1.-uNt);}`)};
grM.customProgramCacheKey=()=>"serGrass";
/* one tuft: n curved, tapering blades round a small base */
function tuftGeo(n,seg,seed){const r=lcg(seed),P=[],B=[],I=[];
  for(let b=0;b<n;b++){const a=r()*TAU,rad=.03+.09*r(),bx=Math.cos(a)*rad,bz=Math.sin(a)*rad,la=a+(r()-.5)*.8,lean=.18+.42*r(),h=.55+.45*r(),w=.016+.012*r(),ph=r();
    const dx=Math.cos(la),dz=Math.sin(la),tx=-dz,tz=dx,o=P.length/3;
    for(let i=0;i<=seg;i++){const t=i/seg,x=bx+dx*lean*t*t*h,y=t*h*(1-.25*lean*t),z=bz+dz*lean*t*t*h,ww=w*(1-t*.92);
      if(i<seg){P.push(x-tx*ww,y,z-tz*ww,x+tx*ww,y,z+tz*ww);B.push(t,ph,t,ph)}else{P.push(x,y,z);B.push(t,ph)}}
    for(let i=0;i<seg-1;i++){const a0=o+i*2;I.push(a0,a0+1,a0+2,a0+1,a0+3,a0+2)}
    const l=o+(seg-1)*2;I.push(l,l+1,l+2)}
  const g=geoFrom(P,null,null,I,{aB:{a:B,n:2}});return g}
const GRASS={chunks:[],n:0};
let IBA=null;
(function buildGrass(){
  const sp=MOB?.5:.34,geo=tuftGeo(MOB?5:7,MOB?3:4,11),CH=8,buckets=new Map(),M=new T.M4(),q=new Q4(),s=new V3(),p=new V3();
  for(let gz=-21;gz<21;gz+=sp)for(let gx=-26;gx<26;gx+=sp){
    const x=gx+(rnd()-.5)*sp*.95,z=gz+(rnd()-.5)*sp*.95;
    if(!inIsland(x,z,.25))continue;
    const pd=pondD(x,z),kp=kopF(x,z);if(pd<.35||kp>.5)continue;
    if(TREE_EXCL.some(([cx,cz,r])=>(x-cx)**2+(z-cz)**2<r*r))continue;
    /* tall red-oat stands, short grazed lawns at the front and round the water, patchy ground among the rocks */
    const patch=fbm2(x*.11+4,z*.11+9,3),lawn=Math.max(ss(9,14,z)*(1-ss(-10,-4,x))*.0+ss(11,15.5,z),1-ss(.4,2.8,pd),ss(.2,.48,kp));
    if(kp>.3&&rnd()<.55)continue;if(pd<1.6&&rnd()<.35)continue;
    let h=mix(.42,1.05,ss(.3,.7,patch))*mix(1,.38,lawn)*(.8+.4*rnd());
    if(islandF(x,z)>.97)h*=.75;
    const k=Math.floor((x+28)/CH)+":"+Math.floor((z+24)/CH);let L=buckets.get(k);if(!L)buckets.set(k,L=[]);
    L.push([x,gH(x,z)-.02,z,rnd()*TAU,h,rnd(),patch>.55?rnd():rnd()*.3,rnd()])}
  for(const L of buckets.values()){const im=new T.IM(geo,grM,L.length);let cx=0,cz=0;
    L.forEach((t,i)=>{p.set(t[0],t[1],t[2]);q.setFromAxisAngle(_yAx,t[3]);s.setScalar(t[4]);M.compose(p,q,s);im.setMatrixAt(i,M);im.setColorAt(i,_c1.setRGB(t[5],t[6],t[7]));cx+=t[0];cz+=t[2]});
    if(!IBA)IBA=im.instanceMatrix.constructor;
    im.computeBoundingSphere&&im.computeBoundingSphere();
    if(!im.boundingSphere){}
    im.receiveShadow=true;im.castShadow=false;im.userData.L5=1;W.add(im);GRASS.chunks.push(im);GRASS.n+=L.length}})();
/* wildflowers of the rains: little star heads on thin stems, out in the short rains, gone in the dry season */
const flU={uFl:grU.uFl,uT:grU.uT,uWD:grU.uWD,uWS:grU.uWS};
(function buildFlowers(){const petals=5;
  /* stem as a thin quad, head as a fan */
  const pos=[-.004,0,0,.004,0,0,-.003,.22,0,.003,.22,0],bb=[0,0,0,0,.9,0,.9,0],ix=[0,1,2,1,3,2];
  const c0=pos.length/3;pos.push(0,.225,0);bb.push(1,1);
  for(let i=0;i<petals*2;i++){const a=i/(petals*2)*TAU,r=i&1?.012:.04;pos.push(Math.cos(a)*r,.225+(i&1?.004:0),Math.sin(a)*r);bb.push(1,1)}
  for(let i=0;i<petals*2;i++)ix.push(c0,c0+1+i,c0+1+(i+1)%(petals*2));
  const fg=geoFrom(pos,null,null,ix,{aB:{a:bb,n:2}});
  const pts=[],cols=[sC(.98,.86,.2),sC(.97,.95,.9),sC(.62,.38,.82),sC(.95,.55,.18),sC(.9,.3,.35)];
  for(let i=0;i<(MOB?500:1400);i++){const x=rr(-23,23),z=rr(-18,18);if(!inIsland(x,z,1.2)||pondD(x,z)<.6||kopF(x,z)>.4)continue;
    if(fbm2(x*.25+2,z*.25+7,2)<.48)continue;pts.push([x,z])}
  const m=new T.LAM({color:0xffffff,side:2});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,flU);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uFl,uT,uWS;uniform vec2 uWD;attribute vec2 aB;varying vec2 vB;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vB=aB;vec3 ip=instanceMatrix[3].xyz;float sel=fract(sin(dot(ip.xz,vec2(12.9,78.2)))*43758.5);
        float on=smoothstep(sel-.08,sel+.02,uFl);transformed*=on;
        float b=aB.x*(.05+.12*uWS)*(1.+sin(uT*2.+ip.x));transformed.x+=uWD.x*b*on;transformed.z+=uWD.y*b*on;`);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vB;")
      .replace("#include <color_fragment>","#include <color_fragment>\nif(vB.y<.5)diffuseColor.rgb=vec3(.05,.12,.02);")};
  m.customProgramCacheKey=()=>"serFlower";
  const im=new T.IM(fg,m,pts.length),M=new T.M4(),q=new Q4(),s=new V3();
  pts.forEach(([x,z],i)=>{q.setFromAxisAngle(_yAx,rnd()*TAU);s.setScalar(rr(.7,1.5));M.compose(_v.set(x,gH(x,z)-.01,z),q,s);im.setMatrixAt(i,M);const c=pick(cols);im.setColorAt(i,c)});
  im.userData.L5=1;W.add(im);GRASS.fl=im})();
UPD.push((dt,t)=>{grU.uT.value=t;grU.uWD.value.set(WIND.x,WIND.z);grU.uWS.value=cl(WIND.d,0,1.2);grU.uGT.value=WIND.gt;grU.uG.value=SEA.gE;grU.uH.value=SEA.h;grU.uFl.value=SEA.fl*(1-.5*WX.rain);grU.uWet.value=WX.wet*.6;grU.uNt.value=st.night;
  if(st.lightDir){_v2.copy(st.lightDir).transformDirection(De.matrixWorldInverse);grU.uSunV.value.copy(_v2)}
  if(pi)grU.uSunC.value.copy(pi.color).multiplyScalar(Math.min(pi.intensity,3.2)*(1-.8*WX.ovc))});

/* ---------------- trees, shrubs, termite mounds, granite, reeds, roots ----------------
   Umbrella-thorn acacias (Vachellia tortilis): a short trunk forks low into leaning limbs that spread into near-horizontal
   branches, and the fine leaves sit on them in flat tiers, the classic table top. The baobab: a swollen, fluted bottle of a
   trunk with stubby crooked branches, leafless through the dry season. All wood is one mesh, all foliage one mesh of leaf
   cards (canvas-painted leaflet sprays) that sway with the wind and thin out as the dry season goes on; their shadows thin
   with them. */
const trU={uT:{value:0},uWD:{value:new T.V2(1,0)},uWS:{value:.35},uLf:{value:1},uLfB:{value:1},uLfS:{value:1},uG:{value:.5},uSunV:grU.uSunV,uSunC:grU.uSunC,uNt:grU.uNt};
const leafTex=(()=>{const N=256,c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d"),r=lcg(77);
  x.clearRect(0,0,N,N);
  for(let s=0;s<22;s++){const cx=N*(.15+.7*r()),cy=N*(.15+.7*r()),a=r()*TAU,L=N*(.18+.2*r());
    x.strokeStyle="rgba(110,86,60,.9)";x.lineWidth=1.2;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);x.stroke();
    for(let k=0;k<26;k++){const t=k/26,px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t;
      for(const sd of[-1,1]){const aa=a+sd*(1.1+.3*r()),l=4+7*r();const g=Math.floor(160+60*r()),rr2=Math.floor(120+50*r()),b=Math.floor(60+40*r());
        x.fillStyle=`rgba(${rr2},${g},${b},.95)`;x.beginPath();x.ellipse(px+Math.cos(aa)*l*.6,py+Math.sin(aa)*l*.6,l*.55,1.6+r(),aa,0,TAU);x.fill()}}}
  const t=new T.CTex(c);t.colorSpace="srgb";t.anisotropy=MOB?2:4;t.needsUpdate=true;return t})();
const LEAF_VS=`uniform float uT,uWS,uLf,uLfB,uLfS;uniform vec2 uWD;attribute vec4 aL;varying float vKeep;`;
const LEAF_BV=`{float lf=aL.w<.5?uLf:aL.w<1.5?uLfB:uLfS;vKeep=lf-aL.y;
  float s=aL.x*(.03+.16*uWS);float ph=uT*(1.1+.9*uWS)+aL.z;
  transformed.x+=uWD.x*s*(1.+sin(ph))+sin(ph*2.3+position.y)*s*.35;transformed.z+=uWD.y*s*(1.+sin(ph))+cos(ph*1.9+position.x)*s*.35;
  transformed.y+=sin(ph*1.7+position.z)*s*.25;}`;
const leafM=new T.LAM({map:leafTex,alphaTest:.45,side:2,vertexColors:true});
leafM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,trU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+LEAF_VS).replace("#include <begin_vertex>","#include <begin_vertex>\n"+LEAF_BV)
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.7));");
  sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);")
    .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {vec3 vd=normalize(-vViewPosition);float bk=pow(max(dot(vd,uSunV),0.),4.);totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*bk*.9+.08)*(1.-uNt);}`)
    .replace("#include <common>","#include <common>\nuniform float uG,uNt;uniform vec3 uSunV,uSunC;varying float vKeep;")
    .replace("#include <map_fragment>","if(vKeep<0.)discard;\n#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(1.25,.95,.45),vec3(1.),uG);")};
leafM.customProgramCacheKey=()=>"serLeaf";
const leafDepthM=new T.SM({uniforms:Object.assign({map:{value:leafTex}},trU),side:2,
  vertexShader:`${LEAF_VS}varying vec2 vUv;void main(){vUv=uv;vec3 transformed=position;${LEAF_BV}gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
  fragmentShader:`#include <packing>
    uniform sampler2D map;varying vec2 vUv;varying float vKeep;void main(){if(vKeep<0.||texture2D(map,vUv).a<.45)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`});
const barkM=new T.MSM({vertexColors:true,roughness:.93,metalness:0});
const WOOD=acc(),LEAF={P:[],U:[],C:[],L:[],I:[]},BROWSE=[];
function card(cx,cy,cz,sz,tilt,yaw,col,lw){const o=LEAF.P.length/3,ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(tilt),st2=Math.sin(tilt);
  const ux=ca*sz,uz=sa*sz,vx=-sa*sz*ct,vy=st2*sz,vz=ca*sz*ct;
  for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){LEAF.P.push(cx+(ux*a+vx*b)*.5,cy+vy*b*.5,cz+(uz*a+vz*b)*.5);LEAF.U.push((a+1)/2,(b+1)/2);LEAF.C.push(col[0],col[1],col[2]);LEAF.L.push(...lw)}
  LEAF.I.push(o,o+1,o+2,o,o+2,o+3)}
const barkC=(r,g,b)=>{const c=sC(r,g,b);return[c.r,c.g,c.b]};
function branch(pts,r0,r1,col,m){const rad=pts.map((_,i)=>mix(r0,r1,i/(pts.length-1)));tubeAcc(WOOD,pts,rad,m||7,()=>col,true)}
function bez(a,b,c,n,jit,r){const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;const p=new V3(a.x*u*u+2*b.x*u*t+c.x*t*t,a.y*u*u+2*b.y*u*t+c.y*t*t,a.z*u*u+2*b.z*u*t+c.z*t*t);
  if(jit&&i>0&&i<n){p.x+=(r()-.5)*jit;p.y+=(r()-.5)*jit*.6;p.z+=(r()-.5)*jit}o.push(p)}return o}
function acacia(t){const r=lcg(t.s*7919),y0=gH(t.x,t.z),h=t.h,R=t.r,col=barkC(.24,.2,.17),colL=barkC(.3,.25,.2);
  const la=r()*TAU,lean=.06+.08*r(),fork=new V3(t.x+Math.cos(la)*h*lean,y0+h*(.26+.1*r()),t.z+Math.sin(la)*h*lean);
  const tr=.03*h+.04;
  branch(bez(new V3(t.x,y0-.3,t.z),new V3(t.x,y0+h*.12,t.z),fork,6,.05,r),tr*1.25,tr*.8,col,9);
  const nb=2+Math.floor(r()*2.4),tips=[];
  for(let i=0;i<nb;i++){const az=la+i/nb*TAU+(r()-.5)*.9,er=R*(.42+.22*r()),ey=y0+h*(.62+.1*r());
    const end=new V3(t.x+Math.cos(az)*er,ey,t.z+Math.sin(az)*er),ctl=new V3(fork.x+Math.cos(az)*er*.25,mix(fork.y,ey,.75),fork.z+Math.sin(az)*er*.25);
    branch(bez(fork,ctl,end,6,.12,r),tr*.72,tr*.36,col,8);
    const ns=2+Math.floor(r()*2);
    for(let j=0;j<ns;j++){const a2=az+(r()-.5)*1.5,rr3=R*(.75+.25*r()),y2=y0+h*(.8+.07*r());
      const e2=new V3(t.x+Math.cos(a2)*rr3,y2,t.z+Math.sin(a2)*rr3),c2=new V3(mix(end.x,e2.x,.5),Math.max(end.y,y2)+.2,mix(end.z,e2.z,.5));
      branch(bez(end,c2,e2,4,.18,r),tr*.34,tr*.1,colL,6);tips.push(e2);
      for(let k=0;k<3;k++){const a3=a2+(r()-.5)*1.8,l3=.6+r()*1.1,e3=new V3(e2.x+Math.cos(a3)*l3,e2.y+.15+r()*.5,e2.z+Math.sin(a3)*l3);
        branch([e2,new V3(mix(e2.x,e3.x,.5),mix(e2.y,e3.y,.6)+.05,mix(e2.z,e3.z,.5)),e3],tr*.1,.012,colL,5);tips.push(e3)}}}
  /* the canopy: flat tiers over the branch tips, the top tier widest, a thinner one below, lower toward the rim */
  const nc=Math.round(R*R*(MOB?5.5:8.5)),top=y0+h;
  for(let i=0;i<nc;i++){const a=r()*TAU,u=Math.sqrt(r()),rad=R*u*(.92+.12*Math.sin(a*3+t.s)),tier=r()<.28?1:0;
    const x=t.x+Math.cos(a)*rad,z=t.z+Math.sin(a)*rad*.9,y=top-.12-.5*u*u-tier*(.75+.3*r())+(r()-.5)*.22;
    const g=.72+.32*r(),c=sC(.8*g,.86*g,.55*g);card(x,y,z,1.1+.6*r(),(r()-.5)*.55,r()*TAU,[c.r,c.g,c.b],[.35+.65*u,r()*.85,t.s+a,0]);
    if(y<y0+5.1&&y>y0+3.2&&u>.55)BROWSE.push({x,y,z,t})}
  for(const p of tips){if(r()<.5)continue;const g=.72+.32*r(),c=sC(.78*g,.85*g,.52*g);card(p.x+(r()-.5)*.6,Math.min(p.y+.12,top-.1),p.z+(r()-.5)*.6,1+.5*r(),(r()-.5)*.5,r()*TAU,[c.r,c.g,c.b],[.8,r()*.85,t.s,0])}}
function baobab(t){const r=lcg(t.s*104729),y0=gH(t.x,t.z),h=t.h,rb=t.r*.4,top=h*.58,NY=16,M=26,o=WOOD.P.length/3;
  for(let j=0;j<=NY;j++){const u=j/NY,y=y0-.4+top*u;
    let rad=rb*(1.08-.1*ss(0,.25,u)+.12*Math.sin(u*Math.PI*.9)-.48*ss(.62,1,u));
    for(let k=0;k<M;k++){const a=k/M*TAU,fl=1+.07*Math.sin(a*9+u*2.2)+.05*Math.sin(a*4+1.3)+.06*(fbm2(a*2.1,u*5,3)-.5);
      const rr3=rad*fl*(1+.12*ss(.3,0,u));WOOD.P.push(t.x+Math.cos(a)*rr3,y,t.z+Math.sin(a)*rr3);
      const c=sC(.52+.06*Math.sin(a*9),.44+.05*Math.sin(a*9),.4);c.multiplyScalar(.85+.25*fbm2(a*3,u*9,2));WOOD.C.push(c.r,c.g,c.b)}}
  for(let j=0;j<NY;j++)for(let k=0;k<M;k++){const a=o+j*M+k,b=o+j*M+(k+1)%M;WOOD.I.push(a,a+M,b,b,a+M,b+M)}
  const ty=y0-.4+top,trad=rb*.62,col=barkC(.5,.43,.39);
  {const c0=WOOD.P.length/3;WOOD.P.push(t.x,ty+.1,t.z);WOOD.C.push(col[0],col[1],col[2]);for(let k=0;k<M;k++)WOOD.I.push(o+NY*M+k,c0,o+NY*M+(k+1)%M)}
  const nb=7;
  for(let i=0;i<nb;i++){const a=i/nb*TAU+r()*.5,st0=new V3(t.x+Math.cos(a)*trad*.6,ty-.3,t.z+Math.sin(a)*trad*.6),L=2.4+1.6*r();
    const e=new V3(st0.x+Math.cos(a)*L,ty+1.2+1.6*r(),st0.z+Math.sin(a)*L),c=new V3(mix(st0.x,e.x,.3),e.y-.2,mix(st0.z,e.z,.3));
    branch(bez(st0,c,e,5,.3,r),.42,.14,col,8);
    for(let j=0;j<3;j++){const a2=a+(r()-.5)*1.6,l2=1+1.2*r(),e2=new V3(e.x+Math.cos(a2)*l2,e.y+.4+.9*r(),e.z+Math.sin(a2)*l2);
      branch(bez(e,new V3(mix(e.x,e2.x,.5),e2.y,mix(e.z,e2.z,.5)),e2,3,.2,r),.14,.04,col,6);
      for(let k=0;k<(MOB?5:8);k++){const g=.8+.3*r(),cc=sC(.62*g,.8*g,.42*g);card(e2.x+(r()-.5)*1.6,e2.y+(r()-.3)*.8,e2.z+(r()-.5)*1.6,1+.5*r(),(r()-.5)*.9,r()*TAU,[cc.r,cc.g,cc.b],[.6,r()*.9,a,1])}}}}
function shrub(x,z,s){const r=lcg(Math.round(x*31+z*17)),y0=gH(x,z),col=barkC(.22,.18,.14);
  for(let i=0;i<4;i++){const a=r()*TAU,e=new V3(x+Math.cos(a)*s*.6,y0+s*(.6+.4*r()),z+Math.sin(a)*s*.6);branch([new V3(x,y0-.1,z),new V3(mix(x,e.x,.4),mix(y0,e.y,.5),mix(z,e.z,.4)),e],.04*s,.01,col,4)}
  const n=Math.round(s*s*(MOB?18:28));
  for(let i=0;i<n;i++){const a=r()*TAU,u=Math.sqrt(r()),rad=s*(.25+.85*u),yy=y0+s*(.25+.75*Math.sqrt(1-u*u*.8))+(r()-.5)*.3*s;
    const g=.6+.3*r(),c=sC(.55*g,.68*g,.38*g);card(x+Math.cos(a)*rad,yy,z+Math.sin(a)*rad,.55+.4*r()*s,(r()-.5)*1.2,r()*TAU,[c.r,c.g,c.b],[.5,r()*.95,x+z,2])}}
function termite(x,z,h){const r=lcg(Math.round(x*13+z*7)),y0=gH(x,z),pts=[],rad=[];
  for(let i=0;i<=10;i++){const u=i/10;pts.push(new V3(x+Math.sin(u*2.1)*.08*h,y0-.2+u*h,z+Math.cos(u*1.7)*.06*h));rad.push(mix(h*.48,h*.07,Math.pow(u,.8))*(1+.12*Math.sin(u*9)))}
  const o=WOOD.P.length/3;tubeAcc(WOOD,pts,rad,14,(i,u)=>{const c=sC(.6,.35,.2);c.multiplyScalar(.8+.3*(1-u));return[c.r,c.g,c.b]},true);
  for(let i=o;i<WOOD.P.length/3;i++){const X=WOOD.P[i*3],Y=WOOD.P[i*3+1],Z=WOOD.P[i*3+2],n=fbm3(X*1.4,Y*1.4,Z*1.4,3)-.5,dx=X-x,dz=Z-z,l=Math.hypot(dx,dz)||1;
    WOOD.P[i*3]+=dx/l*n*.35;WOOD.P[i*3+2]+=dz/l*n*.35;WOOD.P[i*3+1]+=n*.1}
  /* a second chimney leaning off the first */
  const p2=[],r2=[];for(let i=0;i<=6;i++){const u=i/6;p2.push(new V3(x+.35*h*.4+u*.1,y0+h*.25+u*h*.5,z+.2*h*.4));r2.push(mix(h*.17,h*.04,u))}
  tubeAcc(WOOD,p2,r2,9,()=>{const c=sC(.58,.34,.2);return[c.r,c.g,c.b]},true)}
/* hanging roots under the trees: they come out of the island's underside and dangle in the air */
function roots(x,z,n,len,sd){const r=lcg(sd);for(let i=0;i<n;i++){const px=x+(r()-.5)*4,pz=z+(r()-.5)*4;if(!inIsland(px,pz,2))continue;
  const rho=islandF(px,pz),uy=underY(px,pz,rho)+.6,L=len*(.5+.7*r()),pts=[];let cx=px,cz=pz;
  for(let k=0;k<=7;k++){const u=k/7;cx+=(r()-.5)*.35;cz+=(r()-.5)*.35;pts.push(new V3(cx,uy-u*L,cz))}
  const rad=pts.map((_,k)=>mix(.11,.012,k/7));tubeAcc(WOOD,pts,rad,5,()=>barkC(.2,.15,.11),true)}}
for(const t of TREES){if(t.k==="acacia")acacia(t);else baobab(t);roots(t.x,t.z,t.k==="baobab"?9:Math.round(t.h*.8),t.k==="baobab"?5:3.2,t.s)}
for(const[x,z,s]of SHRUBS)shrub(x,z,s);
for(const[x,z,h]of TERMITE)termite(x,z,h);
const woodMesh=new T.Mesh(geoFrom(WOOD.P,null,WOOD.C,WOOD.I),barkM);woodMesh.castShadow=woodMesh.receiveShadow=true;woodMesh.userData.refl=1;W.add(woodMesh);
const leafG=geoFrom(LEAF.P,null,LEAF.C,LEAF.I,{uv:{a:LEAF.U,n:2},aL:{a:LEAF.L,n:4}});
{const N=leafG.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,N.getX(i)*.3,Math.abs(N.getY(i))*.7+.3,N.getZ(i)*.3);}
const leafMesh=new T.Mesh(leafG,leafM);leafMesh.castShadow=true;leafMesh.receiveShadow=true;leafMesh.customDepthMaterial=leafDepthM;leafMesh.userData.refl=1;W.add(leafMesh);
/* granite: boulders worn round, split and lichened; a few more stick out of the underside */
const rockM=new T.MSM({vertexColors:true,roughness:.88,metalness:0});
(function rocks(){const A=acc(),M=new T.M4(),q=new Q4(),sc=new V3(),p=new V3();
  const add=(x,y,z,rx,ry,rz,yaw,sd,under)=>{const g=new T.Sphere(1,MOB?22:30,MOB?14:20);const P=g.attributes.position;
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const n=fbm3(_v.x*1.3+sd,_v.y*1.3,_v.z*1.3,4)-.5,n2=fbm3(_v.x*4+sd,_v.y*4,_v.z*4,2)-.5;
      _v.multiplyScalar(1+.42*n+.1*n2);if(!under&&_v.y<-.35)_v.y=-.35+(_v.y+.35)*.25;if(under&&_v.y>.4)_v.y=.4+(_v.y-.4)*.3;
      /* a split: one plane cut through some boulders */
      P.setXYZ(i,_v.x,_v.y,_v.z)}
    g.computeVertexNormals();q.setFromAxisAngle(_yAx,yaw);sc.set(rx,ry,rz);M.compose(p.set(x,y,z),q,sc);
    accAdd(A,g,M,(i,X,Y,Z)=>{const n=fbm3(X*.9+sd,Y*.9,Z*.9,3),up=g.attributes.normal.getY(i),lich=ss(.55,.75,fbm3(X*2.2,Y*2.2,Z*2.2,3))*ss(.2,.8,up);
      const c=sC(.5+.08*n,.46+.06*n,.42+.05*n);c.multiplyScalar(.72+.4*n);if(under)c.multiplyScalar(.75);
      c.lerp(sC(.6,.55,.4),lich*.3);c.lerp(sC(.2,.19,.18),ss(.3,.1,n)*.5);return[c.r,c.g,c.b]})};
  BOULD.forEach(([x,z,rx,ry,rz,yaw],i)=>add(x,gH(x,z)+ry*.42,z,rx,ry,rz,yaw,i+3,false));
  [[-6,-2],[7,-5],[-14,4],[3,9],[-3,-11],[13,6],[-17,-8],[17,-4]].forEach(([x,z],i)=>{const rho=islandF(x,z),y=underY(x,z,rho);add(x,y+.5,z,rr(1.6,2.8),rr(1.4,2.4),rr(1.6,2.6),rnd()*TAU,i+30,true)});
  const m=new T.Mesh(accGeo(A),rockM);m.castShadow=m.receiveShadow=true;m.userData.refl=1;W.add(m)})();
/* reeds and sedges along the water's edge */
(function reeds(){const geo=tuftGeo(MOB?6:9,4,23),pts=[];
  for(let i=0;i<(MOB?260:520);i++){const a=rnd()*TAU,k=rr(.86,1.12),x=POND.x+Math.cos(a)*POND.rx*k,z=POND.z+Math.sin(a)*POND.rz*k;const pd=pondD(x,z);
    if(pd<-.9||pd>.7||fbm2(x*.35,z*.35,2)<.45)continue;pts.push([x,z])}
  const im=new T.IM(geo,grM,pts.length),M=new T.M4(),q=new Q4(),s=new V3();
  pts.forEach(([x,z],i)=>{q.setFromAxisAngle(_yAx,rnd()*TAU);s.setScalar(rr(.9,1.7));M.compose(_v.set(x,gH(x,z)-.05,z),q,s);im.setMatrixAt(i,M);im.setColorAt(i,_c1.setRGB(.95,.2,rnd()))});
  im.receiveShadow=true;im.userData.L5=1;W.add(im)})();
UPD.push((dt,t)=>{trU.uT.value=t;trU.uWD.value.set(WIND.x,WIND.z);trU.uWS.value=cl(WIND.d,0,1.2);
  trU.uLf.value=.55+.45*SEA.lf;trU.uLfB.value=ss(.45,.9,SEA.lf)*1.05;trU.uLfS.value=.5+.5*SEA.lf;trU.uG.value=.4+.6*SEA.gE});

/* ---------------- the pond: a planar mirror of the island and sky, murky depth, ripples from trunks, wind and rain ---------------- */
const RTc=bloom&&bloom.renderTargetsHorizontal&&bloom.renderTargetsHorizontal[0]?bloom.renderTargetsHorizontal[0].constructor:null;
const NRIP=12,RIP=[];for(let i=0;i<NRIP;i++)RIP.push(new T.V4(0,0,-99,0));let _ripI=0;
/* a ring spreading from (x,z) in island metres; amp ~1 for a trunk or a muzzle, ~.4 for a raindrop */
function ripple(x,z,amp){const r=RIP[_ripI++%NRIP];r.set(x,z,st.t,amp==null?1:amp)}
QX.ripple=ripple;
const poU={uT:{value:0},uWL:{value:POND.wy},uRip:{value:RIP},uRain:{value:0},uWind:{value:new T.V2(1,0)},uWS:{value:.3},
  uRef:{value:null},uTM:{value:new T.M4()},uHasR:{value:0},uMud:{value:0},uNt:{value:0}};
let POND_MESH=null;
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
        float e=.05,h0=wH(vLp.xz);vec3 wn=normalize(vec3((h0-wH(vLp.xz+vec2(e,0)))/e,1.,(h0-wH(vLp.xz+vec2(0,e)))/e));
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
        fres=mix(.2,1.,fres);
        vec2 ru=vRU.xy/vRU.w+normal.xz*.035;
        vec3 rc=uHasR>.5?texture2D(uRef,ru).rgb:vec3(.4,.35,.3);
        outgoingLight=mix(outgoingLight,rc,fres*.92);
        diffuseColor.a=max(diffuseColor.a,smoothstep(0.,.07,dp)*fres*.9);
        #include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>"serPond";
  const mesh=new T.Mesh(g,m);mesh.renderOrder=2;mesh.position.y=POND.wy;W.add(mesh);POND_MESH=mesh;
  if(!RTc)return;
  /* the mirror: rendered from the camera reflected in the water plane, with the near plane tilted onto the water
     (an oblique projection) so nothing below the surface leaks into it */
  const sc=MOB?.32:.5,rt=new RTc(Math.max(64,innerWidth*sc|0),Math.max(64,innerHeight*sc|0),{type:bloom.renderTargetsHorizontal[0].texture.type});
  rt.texture.generateMipmaps=false;poU.uRef.value=rt.texture;
  const rc=De.clone();rc.layers.mask=1<<LR;
  const nrm=new V3(),wp=new V3(),cp=new V3(),rot=new T.M4(),look=new V3(),tgt=new V3(),view=new V3(),pn=new V3(),pp=new V3(),rinv=new T.M4(),cpl=new T.V4(),q=new T.V4();
  const TM=poU.uTM.value,TB=new T.M4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  let busy=false,_rf=0;
  mesh.onBeforeRender=(ren,scn,cam)=>{
    if(busy||cam!==De)return;
    if(MOB&&(_rf++&1)&&poU.uHasR.value)return;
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
    busy=true;const prt=ren.getRenderTarget(),au=ren.shadowMap.autoUpdate,ac=ren.autoClear;
    ren.shadowMap.autoUpdate=false;ren.autoClear=true;mesh.visible=false;
    try{ren.setRenderTarget(rt);ren.state.buffers.depth.setMask(true);ren.clear();ren.render(scn,rc)}catch(_){}
    mesh.visible=true;ren.shadowMap.autoUpdate=au;ren.autoClear=ac;ren.setRenderTarget(prt);
    const vp=cam.viewport;if(vp!==undefined)ren.state.viewport(vp);
    busy=false;poU.uHasR.value=1}})();
/* lily pads and their flowers: a notched disc, floating on whatever the level is */
let PADS=null;
(function buildPads(){
  const P=[],I=[],n=14;P.push(0,0,0);for(let k=0;k<=n;k++){const a=.35+k/n*(TAU-.7);P.push(Math.cos(a),0,Math.sin(a))}
  for(let k=0;k<n;k++)I.push(0,k+2,k+1);
  const N=[];for(let k=0;k<P.length/3;k++)N.push(0,1,0);
  const g=geoFrom(P,N,null,I);
  const cnt=MOB?26:44,im=new T.IM(g,new T.LAM({color:0xffffff,side:2}),cnt),M=new T.M4(),c=new C3();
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

/* ---------------- per-frame driver, show/hide ---------------- */
const _cl=new V3();
function step(dt){
  dt*=st.ts;st.t+=dt;
  const wT=Number.isFinite(+Ct.wind)?+Ct.wind:.35;WNS.v=dt>0?WNS.v+(wT-WNS.v)*(1-Math.exp(-dt*1.1)):wT;st.wn=WNS.v;
  applyLighting(dt);
  skyDome.position.copy(De.position);skyU.uT.value=st.t;skyU.uYaw0.value=168*D2R+st.t*.0012*(.5+st.wn);
  sunScreen();
  _cl.copy(De.position);W.worldToLocal(_cl);
  for(const f of UPD)f(dt,st.t)}
let _shF=0;
function update(dt){
  if(!root.visible)return;
  /* another scene's hide may land after this one is shown (its loader resolves a microtask later) and reset the camera */
  if(De.layers.mask!==LMASK)De.layers.mask=LMASK;
  if(MOB&&Cn){Cn.shadowMap.autoUpdate=false;if(!(_shF++&1))Cn.shadowMap.needsUpdate=true}
  if(st.lock){applyLighting(0);sunScreen();return}
  step(Math.min(dt,.05))}
let _bloomSave=null,_wxSave=null;
const HIDE=[];
function show(on){
  root.visible=on;if(on)De.layers.mask=LMASK;else if(De.layers.mask===LMASK)De.layers.mask=1;window.__serA=on;grade.enabled=on;
  if(bloom){if(on){if(!_bloomSave)_bloomSave={t:bloom.threshold,s:bloom.strength,r:bloom.radius};bloom.threshold=.9;bloom.strength=.2;bloom.radius=.45}
    else if(_bloomSave){bloom.threshold=_bloomSave.t;bloom.strength=_bloomSave.s;bloom.radius=_bloomSave.r;_bloomSave=null}}
  if(on){if(Ct.mode==="manual"&&!Ct.night)Ct.mode="sunset";if(Ct.mode==="night"){Ct.mode="full";Ct.night=true}
    /* the savanna has no snow, hail or sand storms: they come back as a shower or cloud */
    if(/^(snow|hail|dust)$/.test(Ct.weather)){_wxSave=Ct.weather;Ct.weather=Ct.weather==="hail"?"mrain":"cloud"}
    applyLighting(0)}
  else{if(MOB&&Cn)Cn.shadowMap.autoUpdate=true;const as=appSkyMesh();if(as){as.layers.disable(L4);as.layers.disable(LR);as.position.set(0,0,0)}
    if(pi&&_shMask!=null){if(pi.shadow.camera.layers.mask===1<<L4)pi.shadow.camera.layers.mask=_shMask;_shMask=null}
    if(pi){pi.layers.disable(L4);pi.layers.disable(LR)}if(dc){dc.layers.disable(L4);dc.layers.disable(LR)}
    if(_wxSave&&/^(cloud|mrain)$/.test(Ct.weather))Ct.weather=_wxSave;_wxSave=null}
  if(X.Ui)try{X.Ui()}catch(e){}
  HIDE.forEach(f=>f(on))}
onSer(root);
window.__serShow=show;window.__serU=update;

/* the heavy builds (animal bodies, trees) run one after another, handing the main thread back between them */
const READY=(async()=>{window.__serBusy=1;
  for(const f of BUILD){try{await f()}catch(e){window.__serErr=String(e&&e.stack||e)}_yt=0;await breathe()}
  onSer(root);
  window.__serBusy=0;window.__serReady=true})();
const QA={Ta,Cn,De,Ce,pi,st,WX,LK,LIT,W,S,YAW,gH,pondD,POND,toW,root,skyU,
  lookAt(px,py,pz,tx,ty,tz){De.position.copy(toW(px,py,pz));const t=toW(tx,ty,tz);if(Ce){Ce.minDistance=.02;Ce.target.copy(t);Ce.update()}De.lookAt(t)},
  eye(){const p=W.worldToLocal(De.position.clone());return{x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2)}},
  tod(p){st.tod=p||null;const ph=phaseNow();for(const k in LK)LK[k]=k===ph?1:0;applyLighting(0)},
  hour(h){st.hour=h==null?null:h;applyLighting(0)},
  freeze(on){st.lock=!!on},
  step(n,dt){for(let i=0;i<(n||1);i++)step(dt||1/30)},
  count(){let m=0,v=0;root.traverse(o=>{if(o.isMesh||o.isPoints){m++;const g=o.geometry;v+=(g.attributes.position?g.attributes.position.count:0)*(o.isInstancedMesh?o.count:1)}});return{meshes:m,verts:v}}};
Object.assign(QA,QX);
if(X.dbg)window.__serQA=()=>QA;
return READY}
})();
