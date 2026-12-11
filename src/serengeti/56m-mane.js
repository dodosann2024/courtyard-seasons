/* ---------- the male's mane: locks of hair in the wind ----------
   The model's mane is a sculpted volume in its skin; over it grow some two thousand locks of hair (a few hundred on a phone),
   each a tapered card of strands rooted on the mane where the skin is the mane's dark hair, never on the face or the body.
   Each lock is a short chain of points stepped every frame: the root rides the skinned surface (the head, the neck, the
   breath, a turn or a roar), the rest hangs under gravity, springs back towards the way the hair grows, and is dragged by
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
function maneRoots(o,N){const g=o.geometry,P=g.attributes.position,Nr=g.attributes.normal,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,B=o.skeleton.bones,BI=o.skeleton.boneInverses;
  const bp=n=>{const i=B.findIndex(b=>b.name===n);return i<0?null:new V3().setFromMatrixPosition(BI[i].clone().invert())};
  const A=bp("tripoHead_0"),Bn=bp("tripoHead_1"),C=bp("tripoHead_3");if(!A||!Bn||!C||!Nr)return[];
  const still=new Set(B.map((b,i)=>/Limb_[1-9]|^tripo1_|Tail|bone_28|bone_30|Spine_0|Root/.test(b.name)?i:-1).filter(i=>i>=0));
  const segs=[[A,Bn],[Bn,C]],ax=new V3().subVectors(C,Bn).normalize(),bk=new V3().subVectors(A,Bn).normalize(),bm=o.bindMatrix,nm=new T.M4().copy(bm),c=maneCol(o);
  const p=new V3(),q=new V3(),n=new V3(),cand=[];
  let nose=C.clone(),hb=B.findIndex(b=>b.name==="tripoHead_3");
  for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(bm);if(_v.subVectors(p,C).dot(ax)>_v2.subVectors(nose,C).dot(ax)&&Math.abs(p.x-C.x)<.12)nose.copy(p)}
  maneRoots.face={C:C.clone(),N:nose,hb};
  const FA=new V3().subVectors(nose,C),FL=FA.lengthSq();
let s=1;const rnd1=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<P.count;i++){let sw=0;for(let k=0;k<4;k++)if(still.has(SI.getComponent(i,k)))sw+=SW.getComponent(i,k);if(sw>.3)continue;
    p.fromBufferAttribute(P,i).applyMatrix4(bm);let bd=1e9;
    for(const[a,b]of segs){q.subVectors(b,a);const l=q.length(),u=cl(q.dot(_v.subVectors(p,a))/(l*l),a===A?-.6:0,1);const d=p.distanceTo(_v2.copy(a).addScaledVector(q,u));if(d<bd)bd=d}
    /* nothing on the face: ahead of the head bone, within some 24 cm of the line to the nose (the brow, the eyes, the cheeks, the muzzle and the chin) */
    {const tq=_v.subVectors(p,C).dot(FA)/FL;if(tq>-.05&&p.distanceTo(_v2.copy(C).addScaledVector(FA,cl(tq,0,1)))<.24)continue}
    const back=_v.subVectors(p,A).dot(bk),fr=_v.subVectors(p,C).dot(ax);
    /* the golden hair of the crown and the neck too, but round the face only the dark ruff: no lock on the muzzle, the cheeks or the brow */
    const nf=ss(-.16,-.04,fr),lo=30+12*(1-nf),hi=62+20*(1-nf);
    const w=(1-ss(.05,.3,back))*(1-ss(-.06,.04,fr)*(1-ss(.17,.27,bd)))*(1-ss(lo,hi,c[i*4]))*(1-sw/.3)*ss(.06,.14,bd);
    if(w>.2)cand.push({i,w,k:Math.pow(rnd1(),1/w),bd,fr})}
  cand.sort((x,y)=>y.k-x.k);
  /* an even spread: no two roots within sp of each other (a grid of that size), sp shrunk until there are enough */
  let out=[];for(let sp=.05;sp>.008&&out.length<N;sp*=.85){out=[];const G=new Set(),key=(x,y,z)=>x+","+y+","+z;
    for(const e of cand){if(out.length>=N)break;p.fromBufferAttribute(P,e.i).applyMatrix4(bm);const x=Math.floor(p.x/sp),y=Math.floor(p.y/sp),z=Math.floor(p.z/sp);
      let hit=false;for(let dx=-1;dx<2&&!hit;dx++)for(let dy=-1;dy<2&&!hit;dy++)for(let dz=-1;dz<2&&!hit;dz++)if(G.has(key(x+dx,y+dy,z+dz)))hit=true;
      if(hit)continue;G.add(key(x,y,z));out.push(e)}}
  return out.map(e=>{const i=e.i;p.fromBufferAttribute(P,i).applyMatrix4(bm);n.fromBufferAttribute(Nr,i).transformDirection(nm);
    /* the hair grows away from the face (up and back off the brow, out from the cheeks, down off the throat), back along the neck and down */
    const fa=new V3().subVectors(nose,C),tq=cl(_v.subVectors(p,C).dot(fa)/fa.lengthSq(),-.8,1),out=new V3().subVectors(p,fa.multiplyScalar(tq).add(C)).normalize();
    const d=new V3().copy(out).multiplyScalar(.6).addScaledVector(n,.25).add(_v2.set(0,-.5,0)).addScaledVector(bk,.45).normalize();
    const chest=ss(.85,.6,p.y)*ss(.2,.5,p.z),len=(.065+.06*ss(.12,.3,e.bd)+.06*chest)*(.75+.5*rnd1())*(1-.45*ss(-.16,-.02,e.fr));
    /* the ruff by the cheeks lies over light fur: short and lighter there, and never near-black (the coat by the ears is), or its locks read as dark cuts in the face */
    const lf=1+.7*ss(-.18,-.02,e.fr),fl=ss(-.3,-.06,e.fr),C0=[.26,.15,.06];
    return{p:p.clone(),n:n.clone(),d:d.multiplyScalar(len),si:[0,1,2,3].map(k=>SI.getComponent(i,k)),sw:[0,1,2,3].map(k=>SW.getComponent(i,k)),
      c:[0,1,2].map(k=>Math.min(1,Math.max(c[i*4+k]/255*lf,C0[k]*fl))),v:Math.floor(rnd1()*4),ph:rnd1()*6.2832,f:.8+.4*rnd1()}})}
/* the strands on a card: four kinds side by side in one texture, each a few tapered hairs of uneven length and shade drawn
   root (top) to tip, white for the vertex colour to tint */
let _mnTex=null;
function maneTex(){if(_mnTex)return _mnTex;const T3=MD.T3,W2=256,H2=512,cv=document.createElement("canvas");cv.width=W2;cv.height=H2;const x=cv.getContext("2d");
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let v=0;v<4;v++){const x0=v*64;for(let k=0;k<13;k++){const cx=x0+8+r()*48,L=H2*(.62+.38*r()),w0=3+r()*4.5,dr=(r()-.5)*14,b=Math.round(150+r()*105);
    x.fillStyle=`rgb(${b},${b},${b})`;x.beginPath();const st=20;
    for(let j=0;j<=st;j++){const t=j/st,y=t*L,xx=cx+dr*t*t+Math.sin(t*3+k)*1.5,w=w0*(1-t*.92);x.lineTo(xx-w/2,y)}
    for(let j=st;j>=0;j--){const t=j/st,y=t*L,xx=cx+dr*t*t+Math.sin(t*3+k)*1.5,w=w0*(1-t*.92);x.lineTo(xx+w/2,y)}
    x.closePath();x.fill()}}
  const t=new T3.CanvasTexture(cv);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T3.ClampToEdgeWrapping;return _mnTex=t}
/* hair light: the coat's lambert, and two highlights along the strand (Kajiya-Kay), a bright narrow one and a broad one in
   the hair's colour, both only where the sun reaches (the diffuse share of the sun, shadow and all) */
function maneHairMat(){const T3=MD.T3,mt=new T3.MeshStandardMaterial({map:maneTex(),vertexColors:true,roughness:.85,metalness:0,side:T3.DoubleSide,alphaTest:.42,alphaToCoverage:MSAA>0});
  mt.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec3 aTan;varying vec3 vTv;")
      .replace("#include <project_vertex>","#include <project_vertex>\nvTv=(modelViewMatrix*vec4(aTan,0.)).xyz;");
    sh.fragmentShader=softShadow(sh.fragmentShader).replace("#include <common>","#include <common>\nvarying vec3 vTv;")
      .replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\n"+
      "{vec3 Tn=normalize(vTv),Vv=normalize(vViewPosition),Ld=directionalLights[0].direction,Lc=directionalLights[0].color,Hh=normalize(Ld+Vv);"+
      "float sh_=clamp(dot(reflectedLight.directDiffuse,vec3(1.))*3.14159/max(dot(diffuseColor.rgb*Lc,vec3(1.)),1e-4),0.,1.);"+
      /* hair lets light through: a lock in the body's shadow (the coarse shadow proxy's, by the ears) keeps part of the sun */
      "reflectedLight.directDiffuse+=diffuseColor.rgb*Lc*(1.-sh_)*.12;"+
      "float t1=dot(Tn,Hh),t2=dot(normalize(Tn+normal*.2),Hh);"+
      "reflectedLight.directSpecular+=Lc*sh_*(pow(sqrt(max(0.,1.-t1*t1)),90.)*.06+pow(sqrt(max(0.,1.-t2*t2)),18.)*.22*diffuseColor.rgb);}\n#endif")};
  mt.customProgramCacheKey=()=>"serMane"+(MSAA>0?"c":"");return mt}
/* the coat's outline sheen ruffles in a gust too, for both lions: a little brighter where a band of the wind's stir crosses the
   fur, nothing in a calm */
function furMat(mt,U){const ob=mt.onBeforeCompile,ck=mt.customProgramCacheKey;
  mt.onBeforeCompile=(sh,r)=>{ob(sh,r);Object.assign(sh.uniforms,U);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform vec2 uFr;")
      .replace("pow(1.-nv,3.)*.06","pow(1.-nv,3.)*.06*(1.+uFr.x*(.5+.5*sin(dot(vWw,vec3(2.9,2.1,2.5))-uFr.y)))")};
  mt.customProgramCacheKey=()=>ck()+"fur";mt.needsUpdate=true}
/* the locks at each level: all of them on the full body, half on LOD1, a third on the phone level, none further out; the
   locks are in random order, so each share is spread over the whole mane. K: points per lock after the root */
const MANE_N=MOB?720:2400,MANE_K=MOB?3:4,MANE_LV=[1,.5,.34,0];
function maneHair(D){const o=D.L.LOD0;if(!o)return null;const R=maneRoots(o,MANE_N);if(!R.length)return null;
  const T3=MD.T3,n=R.length,K=MANE_K,vr=2*(K+1),g=new T.BG();
  const pos=new Float32Array(n*vr*3),nor=new Float32Array(n*vr*3),tan=new Float32Array(n*vr*3),col=new Float32Array(n*vr*3),uv=new Float32Array(n*vr*2);
  for(let j=0;j<n;j++){const L=R[j];for(let i=0;i<=K;i++){const t=i/K,b=(j*vr+i*2);
    /* dark at the root, the lock's own colour lifting to a tawny tip */
    const tip=[.46,.27,.1],f=Math.pow(t,.8);for(let e=0;e<2;e++){const q=(b+e)*3;for(let ch=0;ch<3;ch++)col[q+ch]=Math.min(1,(L.c[ch]*.75)*(1-f)+(Math.max(L.c[ch]*2,tip[ch]*.8))*f);
      uv[(b+e)*2]=(L.v+(e?.94:.06))/4;uv[(b+e)*2+1]=1-t*.98}}}
  const ia=new Uint32Array(n*K*6);let w=0;for(let j=0;j<n;j++)for(let i=0;i<K;i++){const a=j*vr+i*2;ia.set([a,a+1,a+2,a+1,a+3,a+2],w);w+=6}
  const mk=a=>new T.BA(a,3).setUsage(T3.DynamicDrawUsage);
  g.setAttribute("position",mk(pos));g.setAttribute("normal",mk(nor));g.setAttribute("aTan",mk(tan));g.setAttribute("color",new T.BA(col,3));g.setAttribute("uv",new T.BA(uv,2));
  const IX=MANE_LV.map(f=>new T.BA(ia.subarray(0,Math.round(n*f)*K*6),1));g.setIndex(IX[0]);
  const m=new T3.Mesh(g,maneHairMat());m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.userData.L5=1;W.add(m);onSer(m);
  /* the bones the roots hang on: each frame's skin matrix into island metres, L·bone·S with S = boneInverse·bindMatrix */
  const B=o.skeleton.bones,S=o.skeleton.boneInverses.map(bi=>new T.M4().multiplyMatrices(bi,o.bindMatrix)),F=maneRoots.face,used=[...new Set(R.flatMap(L=>L.si).concat(F.hb>=0?[F.hb]:[]))];
  return{m,g,R,n,K,IX,ix:0,o,B,S,used,F,Mb:B.map(()=>new T.M4()),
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
  const fdx=fn.x-fc.x,fdy=fn.y-fc.y,fdz=fn.z-fc.z,fl2=fdx*fdx+fdy*fdy+fdz*fdz||1;
  const cam=W.worldToLocal(_mzE.copy(De.position)),ws=cl(WIND.d,0,1.2),g=windGust(a.x,a.z),wx=WIND.x,wz=WIND.z;
  /* the air: the breeze's speed (m/s) at the lion, more in a gust; his own pace runs against it */
  const U=(.2+3*ws*(.35+.65*g)),vx=Math.sin(a.yaw)*a.v,vz=Math.cos(a.yaw)*a.v,sub=dt>1/40?2:1,h=Math.min(dt,.05)/sub,h2=h*h,
    wf=1.6+1.4*ws,wv0=2.2*_mjn(a.x*.05,a.z*.05),kR=_mzK;for(let i=1;i<=K;i++)kR[i]=1-Math.exp(-h*(13-7*(i-1)/Math.max(1,K-1)));
  const pos=H.g.attributes.position.array,nor=H.g.attributes.normal.array,tan=H.g.attributes.aTan.array,vr=2*(K+1);
  /* a strand is lit by the angle to its own length, not by the skin it grows from: the card's normal half the skin's and half
     the way across the strand towards the sun, so a lock off the far side of the ruff, against the face, isn't a dark cut;
     the shadow map still darkens the locks the head shades */
  const sl_=_mzS.copy(st.lightDir||_mzS.set(0,1,0)).transformDirection(_mzW),lx=sl_.x,ly=sl_.y,lz=sl_.z;
  for(let j=0;j<n;j++){const L=R[j],r=_skin(H,L,L.p,1,_mzA),d=_skin(H,L,L.d,0,_mzB),nn=_skin(H,L,L.n,0,_mzN).normalize(),sl=d.length()/K,b=j*(K+1)*3;
    if(!H.ok[j]||Math.abs(P[b]-r.x)+Math.abs(P[b+2]-r.z)>.6){for(let i=0;i<=K;i++){const q=b+i*3;P[q]=Q[q]=r.x+d.x*i/K;P[q+1]=Q[q+1]=r.y+d.y*i/K;P[q+2]=Q[q+2]=r.z+d.z*i/K}H.ok[j]=1}
    /* the lock's own air, as the grass at its root has it: the grass's sway and its rolling waves (30-grass.js), at the grass's
       pace, run on down the wind across the mane a little faster, so a swell crosses it from the windward side; a slow drift
       across the wind with them. The locks share the beat, a lock's own phase only staggers it a little */
    const dw=r.x*wx+r.z*wz,sw=Math.sin(t*wf-dw*3.5+L.ph*.25),wv=ss(.15,1,Math.sin(dw*.42-t*1.9+wv0)),
      gu=U*(.8+.32*sw+.45*(wv-.3)),fl=U*.16*Math.sin(t*wf*.71-dw*4+L.ph*.3);
    const ax=wx*gu-wz*fl-vx,az=wz*gu+wx*fl-vz,ay=.1*fl;
    d.multiplyScalar(1/(K*sl||1));
    for(let s2=0;s2<sub;s2++){P[b]=r.x;P[b+1]=r.y;P[b+2]=r.z;
      for(let i=1;i<=K;i++){const q=b+i*3,p0=q-3;let vx_=(P[q]-Q[q]),vy_=(P[q+1]-Q[q+1]),vz_=(P[q+2]-Q[q+2]);Q[q]=P[q];Q[q+1]=P[q+1];Q[q+2]=P[q+2];
        /* drag towards the air's speed, gravity, and a spring to the way the hair lies off the point before, per second so it
           holds at any frame rate: firm at the root, soft at the tip, which so trails the root's swing */
        const cd=6*h,k=kR[i];
        vx_+=(ax*h-vx_)*cd;vy_+=(ay*h-vy_)*cd-3.2*h2;vz_+=(az*h-vz_)*cd;
        let tx=P[p0]+d.x*sl,ty=P[p0+1]+d.y*sl,tz=P[p0+2]+d.z*sl;
        if(i>1){const pp=p0-3;tx=.5*tx+.5*(P[p0]+(P[p0]-P[pp]));ty=.5*ty+.5*(P[p0+1]+(P[p0+1]-P[pp+1]));tz=.5*tz+.5*(P[p0+2]+(P[p0+2]-P[pp+2]))}
        let x=P[q]+vx_*.985+(tx-P[q])*k,y=P[q+1]+vy_*.985+(ty-P[q+1])*k,z=P[q+2]+vz_*.985+(tz-P[q+2])*k;
        /* never into the mane it lies on: no point further under the root's skin than a centimetre */
        const u=(x-r.x)*nn.x+(y-r.y)*nn.y+(z-r.z)*nn.z;if(u<-.01){const e=-.01-u;x+=nn.x*e;y+=nn.y*e;z+=nn.z*e}
        if(fo){const tq=cl(((x-fc.x)*fdx+(y-fc.y)*fdy+(z-fc.z)*fdz)/fl2,0,1),cx_=fc.x+fdx*tq,cy_=fc.y+fdy*tq,cz_=fc.z+fdz*tq,rr=(.2-.06*tq)*fs;
          let qx=x-cx_,qy=y-cy_,qz=z-cz_;const ql=Math.hypot(qx,qy,qz);if(ql<rr&&ql>1e-5){x=cx_+qx/ql*rr;y=cy_+qy/ql*rr;z=cz_+qz/ql*rr}}
        const ex=x-P[p0],ey=y-P[p0+1],ez=z-P[p0+2],el=Math.hypot(ex,ey,ez)||1;P[q]=P[p0]+ex/el*sl;P[q+1]=P[p0+1]+ey/el*sl;P[q+2]=P[p0+2]+ez/el*sl}}
    /* the card: a ribbon along the chain turned to the eye (a little towards the skin's normal so it never goes edge-on), its
       root a centimetre into the mane, narrowing to the tip */
    const w0=(MOB?.041:.034)*(.8+.4*L.f);
    for(let i=0;i<=K;i++){const q=b+i*3,qa=b+Math.max(0,i-1)*3,qb=b+Math.min(K,i+1)*3;
      _mzT.set(P[qb]-P[qa],P[qb+1]-P[qa+1],P[qb+2]-P[qa+2]).normalize();_mzC.set(cam.x-P[q],cam.y-P[q+1],cam.z-P[q+2]).normalize().multiplyScalar(.75).addScaledVector(nn,.25);
      _mzS.crossVectors(_mzT,_mzC).normalize();const hw=w0*(1-.55*i/K)*.5,cx=P[q]-(i?0:nn.x*.01),cy=P[q+1]-(i?0:nn.y*.01),cz=P[q+2]-(i?0:nn.z*.01);
      const vv=(j*vr+i*2)*3;pos[vv]=cx-_mzS.x*hw;pos[vv+1]=cy-_mzS.y*hw;pos[vv+2]=cz-_mzS.z*hw;pos[vv+3]=cx+_mzS.x*hw;pos[vv+4]=cy+_mzS.y*hw;pos[vv+5]=cz+_mzS.z*hw;
      const lt=lx*_mzT.x+ly*_mzT.y+lz*_mzT.z,kx=lx-lt*_mzT.x,ky=ly-lt*_mzT.y,kz=lz-lt*_mzT.z,kl=Math.hypot(kx,ky,kz)||1;
      let mx=nn.x+kx/kl,my=nn.y+ky/kl,mz=nn.z+kz/kl;const ml=Math.hypot(mx,my,mz)||1;mx/=ml;my/=ml;mz/=ml;
      for(let e=0;e<6;e+=3){nor[vv+e]=mx;nor[vv+e+1]=my;nor[vv+e+2]=mz;tan[vv+e]=_mzT.x;tan[vv+e+1]=_mzT.y;tan[vv+e+2]=_mzT.z}}}
  const cnt=n*vr*3;for(const k of["position","normal","aTan"]){const at=H.g.attributes[k];at.clearUpdateRanges&&at.clearUpdateRanges();at.addUpdateRange?at.addUpdateRange(0,cnt):(at.updateRange={offset:0,count:cnt});at.needsUpdate=true}}
const MANES=[];
function maneAttach(a,mane){const D=a.md,U={uFr:{value:new T.V2()}};
  for(const o of["LOD0","LOD1","LODM"].map(k=>D.L[k]).filter(Boolean))furMat(o.material,U);
  const Mn={a,U,H:mane?maneHair(D):null};MANES.push(Mn);
  /* a model that lands after the savanna's warm-up (past the build's wait): the hair is shown once its programs are linked */
  if(Mn.H&&window.__serReady){const H=Mn.H,p=warm(H.m);H.w=1;H.m.visible=false;p.then(()=>{H.w=0})}
  /* after the animals' own step (it poses the skeleton this frame), so the roots never trail the skin by a frame */
  if(MANES.length===1)UPD.push((dt,t)=>{for(const M of MANES){const a=M.a,D=a.md;if(!D)continue;
    M.U.uFr.value.set(.7*cl(WIND.d,0,1.2)*ss(.35,1.2,windGust(a.x,a.z)),WIND.gt*2.4);if(M.H&&dt>0)maneStep(M,dt,t);else if(M.H)M.H.m.visible=!M.H.w&&D.G.visible&&MANE_LV[Math.min(D.lv<0?3:D.lv,3)]>0}})}
QX.maneH=()=>MANES.map(M=>M.H);
QX.mane=()=>MANES.map(M=>({sp:M.a.sp,n:M.H?M.H.n:0,ix:M.H?M.H.ix:-1,tris:M.H?M.H.g.index.count/3:0}));
