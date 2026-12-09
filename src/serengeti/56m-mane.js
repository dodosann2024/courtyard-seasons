/* ---------- the male's mane in the wind ----------
   The model's mane is sculpted into its skin, so it is moved in the vertex shader, after the skinning: each vertex carries
   a weight, nothing where the mane grows out of the face, the neck and the shoulders and most at the ends of its locks,
   worked out once from the rest pose. The locks lean down the wind and flutter, each at its own phase, more in the gusts
   that run across the grass (the same field, read at the lion) and in the wind of his own pace; and they lag behind his
   head as it turns, rises, roars or bobs at a walk, as a spring on the head's motion. */
const _mjh=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function _mjn(x,y){const i=Math.floor(x),j=Math.floor(y);let fx=x-i,fy=y-j;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
  const a=_mjh(i,j),b=_mjh(i+1,j),c=_mjh(i,j+1),d=_mjh(i+1,j+1),u=a+(b-a)*fx;return u+(c+(d-c)*fx-u)*fy}
/* the grass's gust (30-grass.js) at island x, z: about 0 in a lull to 1.6 at a gust front's height */
const windGust=(x,z)=>_mjn(x*.09-WIND.x*WIND.gt*.9,z*.09-WIND.z*WIND.gt*.9)*1.25+_mjn(x*.31+WIND.x*WIND.gt*.4,z*.31+WIND.z*WIND.gt*.4)*.35;
/* the locks: a lean down the wind and the head's lag, the same for all the hair but for a slow lock-to-lock variety, and a
   flutter that runs through the mane as a wave down the wind, so neighbouring strands move together and the cards hold */
const MANE_GLSL=`
  if(aMn>0.){float w=aMn,lk=dn3(position*3.5);
    vec3 wd=vec3(uMnW.x,0.,uMnW.y),sd=vec3(-uMnW.y,0.,uMnW.x),wo=normalize(uMnM*wd+vec3(1e-4));
    float ph=uMnF.x*uMnF.z-dot(position,wo)*7.+lk*2.4;
    vec3 off=uMnL*w*(.8+.4*lk)+uMnI*w;
    off+=(wd*sin(ph)*.6+sd*sin(ph*1.31+1.7)*.45+vec3(0.,.3,0.)*sin(ph*.77+2.))*uMnF.y*w*(.6+.4*lk);
    transformed+=uMnM*off;}
`;
/* the weight: along the neck from the withers to the head bone (t 0..1, a little either side) and out from it (d, file
   metres), so the outer bulk and the hanging chest locks move and the skin they grow from does not; the face, the legs
   and the body behind the shoulders keep still */
function maneW(o){const g=o.geometry;if(g.attributes.aMn)return;const P=g.attributes.position,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,B=o.skeleton.bones,BI=o.skeleton.boneInverses;
  const bp=n=>{const i=B.findIndex(b=>b.name===n);return i<0?null:new V3().setFromMatrixPosition(BI[i].clone().invert())};
  const A=bp("tripoHead_0"),Bn=bp("tripoHead_1"),C=bp("tripoHead_3");if(!A||!Bn||!C){g.setAttribute("aMn",new T.BA(new Float32Array(P.count),1));return}
  const still=new Set(B.map((b,i)=>/Limb_[1-9]|^tripo1_|Tail|bone_28|bone_30|Spine_0|Root/.test(b.name)?i:-1).filter(i=>i>=0));
  const segs=[[A,Bn],[Bn,C]],L0=A.distanceTo(Bn),L1=Bn.distanceTo(C),LT=L0+L1,ax=new V3().subVectors(C,Bn).normalize(),bk=new V3().subVectors(A,Bn).normalize();
  const p=new V3(),q=new V3(),bm=o.bindMatrix,out=new Float32Array(P.count),c=maneCol(o);
  for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(bm);
    let sw=0;for(let k=0;k<4;k++)if(still.has(SI.getComponent(i,k)))sw+=SW.getComponent(i,k);if(sw>.6)continue;
    let bd=1e9,bt=0;segs.forEach(([a,b],s)=>{q.subVectors(b,a);const l=q.length();let u=q.dot(_v.subVectors(p,a))/(l*l);const ue=s===0?Math.max(u,-.6):Math.min(Math.max(u,0),1.15);
      const c=_v2.copy(a).addScaledVector(q,Math.min(1,ue));const d=p.distanceTo(c);if(d<bd){bd=d;bt=s===0?ue*L0/LT:(L0+Math.min(1,ue)*L1)/LT}});
    /* past the withers the mane runs out over the shoulders; in front of the head bone is the face, its ruff aside */
    const back=_v.subVectors(p,A).dot(bk),fr=_v.subVectors(p,C).dot(ax);
    let r=(1-ss(.05,.32,back))*(1-ss(-.06,.04,fr)*(1-ss(.17,.27,bd)));
    /* only the dark mane hair moves, and its outer locks far more than the roots against the neck */
    const cm=1-ss(30,68,c[i*4]);
    out[i]=r*cm*(.2+.8*ss(.1,.36,bd))*(1-sw/.6)}
  g.setAttribute("aMn",new T.BA(maneSmooth(P,bm,out,.035),1))}
/* the weight averaged over its neighbours some 3.5 cm round (a 3-cell cube of a grid that size): a hair card's dark and light
   strands, or its root and tip a few vertices apart, would otherwise move apart and tear */
function maneSmooth(P,bm,w,c){const p=new V3(),K=new Map(),key=(x,y,z)=>x+","+y+","+z,ci=new Int32Array(P.count*3);
  for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(bm);const x=Math.floor(p.x/c),y=Math.floor(p.y/c),z=Math.floor(p.z/c);ci[i*3]=x;ci[i*3+1]=y;ci[i*3+2]=z;
    const k=key(x,y,z),e=K.get(k);if(e){e[0]+=w[i];e[1]++}else K.set(k,[w[i],1])}
  const out=new Float32Array(P.count);
  for(let i=0;i<P.count;i++){let s=0,n=0;for(let dx=-1;dx<2;dx++)for(let dy=-1;dy<2;dy++)for(let dz=-1;dz<2;dz++){const e=K.get(key(ci[i*3]+dx,ci[i*3+1]+dy,ci[i*3+2]+dz));if(e){s+=e[0];n+=e[1]}}
    out[i]=n?s/n:w[i]}
  return out}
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
/* the coat's outline sheen ruffles in a gust too, for both lions: a little brighter where a band of the wind's stir crosses the
   fur, nothing in a calm */
function maneMat(mt,U,mane){const ob=mt.onBeforeCompile,ck=mt.customProgramCacheKey;
  mt.onBeforeCompile=(sh,r)=>{ob(sh,r);Object.assign(sh.uniforms,U);
    if(mane)sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float aMn;uniform vec4 uMnW,uMnF;uniform vec3 uMnL,uMnI;uniform mat3 uMnM;"+GLSL_NOISE)
      .replace("#include <skinning_vertex>","#include <skinning_vertex>\n"+MANE_GLSL);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform vec2 uFr;")
      .replace("pow(1.-nv,3.)*.06","pow(1.-nv,3.)*.06*(1.+uFr.x*(.5+.5*sin(dot(vWw,vec3(2.9,2.1,2.5))-uFr.y)))")};
  mt.customProgramCacheKey=()=>ck()+(mane?"mane":"fur");mt.needsUpdate=true}
const MANES=[];
function maneAttach(a,mane){const D=a.md,U={uMnW:{value:new T.V4()},uMnF:{value:new T.V4()},uMnL:{value:new V3()},uMnI:{value:new V3()},uMnM:{value:new MD.T3.Matrix3()},uFr:{value:new T.V2()}};
  const meshes=["LOD0","LOD1","LODM"].map(n=>D.L[n]).filter(Boolean);
  for(const o of meshes){if(mane)maneW(o);maneMat(o.material,U,mane);if(!mane)continue;const rb=o.onBeforeRender,M=new T.M4();
    o.onBeforeRender=(...x)=>{rb&&rb(...x);M.copy(o.matrixWorld).invert().multiply(W.matrixWorld);U.uMnM.value.setFromMatrix4(M)}}
  MANES.push({a,U,mane,head:mane?D.head:null,o:new V3(),ov:new V3(),hp:null,hv:new V3()})}
const _mnH=new V3(),_mnV=new V3(),_mnA=new V3();
UPD.push((dt,t)=>{if(!dt)return;for(const M of MANES){const a=M.a,U=M.U,D=a.md;if(!D||!D.G.visible)continue;
  const ws=cl(WIND.d,0,1.2),g=windGust(a.x,a.z),vx=Math.sin(a.yaw)*a.v,vz=Math.cos(a.yaw)*a.v;
  U.uFr.value.set(.7*ws*ss(.35,1.2,g),WIND.gt*2.4);if(!M.mane)continue;
  /* the wind on the mane: the breeze and its gusts, and his own pace's (a rush streams it back) */
  const lean=.004+.045*ws*(.4+.6*g);U.uMnL.value.set(WIND.x*lean-vx*.012,lean*.2,WIND.z*lean-vz*.012);
  U.uMnW.value.set(WIND.x,WIND.z,0,0);U.uMnF.value.set(t,.002+.018*ws*(.3+.7*g)+Math.min(a.v,4)*.003,3+5*ws+1.5*g,g);
  /* the head's motion: its acceleration drives a spring the locks hang on, lagging and overshooting a little */
  if(M.head){D.G.updateMatrixWorld(true);W.worldToLocal(_mnH.setFromMatrixPosition(M.head.matrixWorld));
    const h=Math.min(dt,.05);if(!M.hp){M.hp=_mnH.clone();M.hv.set(0,0,0)}
    _mnV.subVectors(_mnH,M.hp).divideScalar(h);_mnA.subVectors(_mnV,M.hv).divideScalar(h);M.hp.copy(_mnH);M.hv.copy(_mnV);
    if(_mnA.length()>40)_mnA.setLength(40);
    const K=70,Cd=2*Math.sqrt(K)*.32;M.ov.addScaledVector(M.o,-K*h).addScaledVector(M.ov,-Cd*h).addScaledVector(_mnA,-h);M.o.addScaledVector(M.ov,h);
    if(M.o.length()>.07)M.o.setLength(.07);U.uMnI.value.copy(M.o)}}});
QX.mane=()=>MANES.map(M=>({sp:M.a.sp,mane:M.mane,U:M.U,o:M.o.toArray()}));
