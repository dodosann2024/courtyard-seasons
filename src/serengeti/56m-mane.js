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
