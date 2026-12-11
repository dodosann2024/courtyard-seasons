/* ---------- the male's mane: locks of hair in the wind ----------
   The model's mane is a sculpted volume in its skin; over it grow some two thousand locks of hair (a few hundred on a phone),
   each a tapered card of strands rooted on the mane where the skin is the mane's dark hair, never on the face or the body.
   Each lock is a short chain of points stepped every frame (its cards are laid out from them on the GPU): the root rides the skinned surface (the head, the neck, the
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
    /* the golden hair of the crown and the neck too, but round the face only the ruff: no lock on the muzzle, the cheeks or
       the brow. Behind the cheeks the ruff grows over the light fur as well (it is blond there), so no coat shows between it
       and the ears */
    const nf=ss(-.16,-.04,fr),lo=30+12*(1-nf),hi=62+20*(1-nf),rb=ss(-.28,-.16,fr)*(1-ss(-.07,-.01,fr))*ss(.1,.16,bd);
    const w=(1-ss(.05,.3,back))*(1-ss(-.06,.04,fr)*(1-ss(.17,.27,bd)))*Math.max(1-ss(lo,hi,c[i*4]),.85*rb)*(1-sw/.3)*ss(.06,.14,bd);
    if(w>.2)cand.push({i,w,k:Math.pow(rnd1(),1/w),bd,fr})}
  cand.sort((x,y)=>y.k-x.k);
  /* an even spread: no two roots within sp of each other (a grid of that size), sp shrunk until there are enough */
  let out=[];for(let sp=.05;sp>.008&&out.length<N;sp*=.85){out=[];const G=new Set(),key=(x,y,z)=>x+","+y+","+z;
    for(const e of cand){if(out.length>=N)break;p.fromBufferAttribute(P,e.i).applyMatrix4(bm);const x=Math.floor(p.x/sp),y=Math.floor(p.y/sp),z=Math.floor(p.z/sp);
      let hit=false;for(let dx=-1;dx<2&&!hit;dx++)for(let dy=-1;dy<2&&!hit;dy++)for(let dz=-1;dz<2&&!hit;dz++)if(G.has(key(x+dx,y+dy,z+dz)))hit=true;
      if(hit)continue;G.add(key(x,y,z));out.push(e)}}
  /* as a lion's mane is: a blond ruff framing the face, the crown golden and swept back between the ears, the throat and the
     top of the chest cream, the neck and the shoulders behind the ruff dark brown to near black, the two streaked into each
     other; each lock dark at the root and paler to the tip (sRGB here) */
  const lin=v=>Math.pow(v,2.2),Z={bl:[[.55,.42,.26],[.9,.8,.62]],cr:[[.5,.37,.21],[.82,.68,.47]],cm:[[.66,.56,.42],[.95,.9,.79]],dk:[[.065,.04,.026],[.26,.16,.085]]};
  return out.map(e=>{const i=e.i;p.fromBufferAttribute(P,i).applyMatrix4(bm);n.fromBufferAttribute(Nr,i).transformDirection(nm);
    /* in the model's rest pose (the face at the front, about +1 in z, the withers at 0): the ruff at the front, the crown on
       top towards the front, the throat under the chin, the dark behind the ruff and low on the chest */
    const dy=p.y-C.y,ring=ss(.68,.8,p.z),crown=ss(.03,.12,dy)*ss(.5,.65,p.z),
      dk=cl(((ss(.66,.42,p.z)+.6*ss(-.5,-.7,dy)*ss(.75,.55,p.z))*(1-.7*crown)-.5+(rnd1()-.5)*.7)*2.4+.5,0,1),cm=ss(-.25,-.45,dy)*ss(.6,.75,p.z)*(1-dk);
    const zc=k=>{const m=(a,b,t)=>a.map((x,c)=>x+(b[c]-x)*t);let c=m(Z.bl[k],Z.cr[k],crown);c=m(c,Z.cm[k],cm);return m(c,Z.dk[k],dk)};
    const vr_=.93+.14*rnd1(),tx=[0,1,2].map(k=>c[i*4+k]/255),cr=zc(0).map((v,k)=>lin(v*vr_)*.8+tx[k]*.2*(.6+.4*dk)),ct=zc(1).map(v=>lin(Math.min(1,v*vr_)));
    /* the hair grows away from the face (up and back off the brow, out from the cheeks, down off the throat), back along the
       neck and down; the ruff stands out round the face more than it falls */
    const fa=new V3().subVectors(nose,C),tq=cl(_v.subVectors(p,C).dot(fa)/fa.lengthSq(),-.8,1),out=new V3().subVectors(p,fa.multiplyScalar(tq).add(C)).normalize();
    const d=new V3().copy(out).multiplyScalar((.6+.3*ring)*(1-.5*crown)).addScaledVector(n,.25+.1*ring).add(_v2.set(0,-.5+.3*ring+.25*crown,0)).addScaledVector(bk,.45+.5*crown).normalize();
    const chest=ss(.85,.6,p.y)*ss(.2,.5,p.z),len=(.07+.07*ss(.12,.3,e.bd)+.09*chest)*(1+.25*dk)*(1-.3*ring*(1-dk))*(.68+.64*rnd1())*(1-.35*ss(-.16,-.02,e.fr));
    return{p:p.clone(),n:n.clone(),d:d.multiplyScalar(len),si:[0,1,2,3].map(k=>SI.getComponent(i,k)),sw:[0,1,2,3].map(k=>SW.getComponent(i,k)),
      cr,ct,v:Math.floor(rnd1()*8),ph:rnd1()*6.2832,f:.8+.4*rnd1()}})}
/* the strands on a card: eight kinds side by side in one texture, each some forty fine hairs of uneven length, width and
   shade drawn root (top) to tip, near parallel, drawing a little together towards the tips, fading in at the root (no card's top edge shows) and out over their last half, over a few broader
   ones at the root so the card is full there; white for the vertex colour to tint */
let _mnTex=null;
function maneTex(){if(_mnTex)return _mnTex;const T3=MD.T3,W2=512,H2=1024,cv=document.createElement("canvas");cv.width=W2;cv.height=H2;const x=cv.getContext("2d");
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;x.lineCap="round";
  for(let v=0;v<8;v++){const x0=v*64,cl2=[x0+14+r()*36,x0+14+r()*36];
    for(let k=0;k<44;k++){const base=k<6,cx=x0+3+r()*58,L=H2*(base?.3+.2*r():.62+.37*r()),w0=base?6+r()*4:1.3+r()*1.6,g=cl2[k&1],pull=.08+.17*r(),b=Math.round(k%9===8?90+r()*40:150+r()*105),wv=(r()-.5)*4,ph=r()*6;
      let px=cx,py=0;const st=36;
      for(let j=1;j<=st;j++){const t=j/st,y=t*L,xx=cx+(g-cx)*pull*Math.pow(t,1.6)+Math.sin(t*4+ph)*wv,w=w0*(1-t*.85),al=(1-ss(.5,1,t))*ss(0,.07,t);
        x.strokeStyle=`rgba(${b},${b},${b},${al.toFixed(3)})`;x.lineWidth=w;x.beginPath();x.moveTo(px,py);x.lineTo(xx,y);x.stroke();px=xx;py=y}}}
  const t=new T3.CanvasTexture(cv);t.colorSpace=T3.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T3.ClampToEdgeWrapping;return _mnTex=t}
/* each card is laid out on the GPU from its lock's points (uP: a row per lock, its points then the skin's normal there and the
   card's width): a ribbon along the lock turned to the eye (a little towards the skin's normal so it never goes edge-on),
   its root a centimetre into the mane, narrowing to the tip; two more cards on the lock (desktop) are turned some 65 degrees
   either way about it and stand a little off the skin, so a lock has depth from any side and the layers overlap instead of hanging
   as one sheet; each card a little shorter than its lock by its own share and gently waved in its plane, so the tips of
   neighbouring locks do not end in a row. The card's normal is half the skin's and half the way across the strand towards the sun (uLd), so a lock
   off the far side of the ruff, against the face, isn't a dark cut.
   Hair light: the coat's lambert, darker deep in the mane (the roots), two highlights along the strand (Kajiya-Kay), a
   bright narrow one and a broad one in the hair's colour, both only where the sun reaches (the diffuse share of the sun,
   shadow and all), and the sun through the tips when it is behind them */
function maneHairMat(U){const T3=MD.T3,mt=new T3.MeshStandardMaterial({map:maneTex(),vertexColors:true,roughness:.85,metalness:0,side:T3.DoubleSide,alphaTest:MSAA>0?.22:.4,alphaToCoverage:MSAA>0});
  mt.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform highp sampler2D uP;uniform vec3 uCm,uLd;uniform float uK;attribute vec3 aJI;varying vec3 vTv;varying float vT;")
      .replace("#include <beginnormal_vertex>",`#include <beginnormal_vertex>
        int j_=int(aJI.x+.5),i_=int(aJI.y+.5),K_=int(uK+.5);bool c2=aJI.z>.5;
        vec3 hP=texelFetch(uP,ivec2(i_,j_),0).xyz,pa_=texelFetch(uP,ivec2(max(i_-1,0),j_),0).xyz,pb_=texelFetch(uP,ivec2(min(i_+1,K_),j_),0).xyz;
        vec4 nw_=texelFetch(uP,ivec2(K_+1,j_),0);vec3 nn_=nw_.xyz;float t_=float(i_)/float(K_);vT=t_;
        vec3 T_=normalize(pb_-pa_+nn_*1e-5),S_=normalize(cross(T_,normalize(normalize(uCm-hP)*.75+nn_*.25)));
        if(c2){float sg=aJI.z>1.5?-1.:1.;S_=normalize(S_*.42+cross(T_,S_)*.91*sg);hP+=(S_*.006*sg+nn_*.011*(aJI.z))*(1.-.5*t_);}
        float h_=fract(sin(float(j_)*12.9898+aJI.z*78.233)*43758.5453);vec3 r_=texelFetch(uP,ivec2(0,j_),0).xyz;
        hP=r_+(hP-r_)*(c2?.7+.3*h_:.88+.12*h_);hP+=S_*sin(t_*4.+h_*6.28)*.007*t_;
        if(i_==0)hP-=nn_*.01;hP+=S_*position.x*nw_.w*(1.-.25*t_)*(c2?.32:.4);
        vec3 k_=uLd-dot(uLd,T_)*T_;objectNormal=normalize(nn_+normalize(k_+nn_*1e-4));vTv=(modelViewMatrix*vec4(T_,0.)).xyz;`)
      .replace("#include <begin_vertex>","vec3 transformed=hP;");
    sh.fragmentShader=softShadow(sh.fragmentShader).replace("#include <common>","#include <common>\nvarying vec3 vTv;varying float vT;")
      /* the strands thin out in the mip chain: their coverage is held up as the texels per pixel grow */
      .replace("#include <alphatest_fragment>","{vec2 du_=fwidth(vMapUv*vec2(512.,1024.));diffuseColor.a=min(1.,diffuseColor.a*clamp(.7+.3*max(du_.x,du_.y),1.,1.5));}\n#include <alphatest_fragment>")
      .replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb*=mix(.42,1.,smoothstep(0.,.55,vT));")
      .replace("#include <lights_fragment_end>","#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\n"+
      "{vec3 Tn=normalize(vTv),Vv=normalize(vViewPosition),Ld=directionalLights[0].direction,Lc=directionalLights[0].color,Hh=normalize(Ld+Vv);"+
      "float sh_=clamp(dot(reflectedLight.directDiffuse,vec3(1.))*3.14159/max(dot(diffuseColor.rgb*Lc,vec3(1.)),1e-4),0.,1.);"+
      /* hair lets light through: a lock in the body's shadow (the coarse shadow proxy's, by the ears) keeps part of the sun */
      "reflectedLight.directDiffuse+=diffuseColor.rgb*Lc*(1.-sh_)*.12;"+
      "float t1=dot(normalize(Tn-normal*.08),Hh),t2=dot(normalize(Tn+normal*.25),Hh);"+
      "reflectedLight.directSpecular+=Lc*sh_*(pow(sqrt(max(0.,1.-t1*t1)),110.)*.11+pow(sqrt(max(0.,1.-t2*t2)),20.)*.26*diffuseColor.rgb);"+
      "reflectedLight.directDiffuse+=diffuseColor.rgb*Lc*sh_*pow(max(0.,dot(-Vv,Ld)),3.)*.55*vT;}\n#endif")};
  mt.customProgramCacheKey=()=>"serMane2"+(MSAA>0?"c":"");return mt}
/* the coat's outline sheen ruffles in a gust too, for both lions: a little brighter where a band of the wind's stir crosses the
   fur, nothing in a calm */
function furMat(mt,U){const ob=mt.onBeforeCompile,ck=mt.customProgramCacheKey;
  mt.onBeforeCompile=(sh,r)=>{ob(sh,r);Object.assign(sh.uniforms,U);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform vec2 uFr;")
      .replace("pow(1.-nv,3.)*.06","pow(1.-nv,3.)*.06*(1.+uFr.x*(.5+.5*sin(dot(vWw,vec3(2.9,2.1,2.5))-uFr.y)))")};
  mt.customProgramCacheKey=()=>ck()+"fur";mt.needsUpdate=true}
/* the locks at each level: all of them on the full body, half on LOD1, a third on the phone level, none further out; the
   locks are in random order, so each share is spread over the whole mane. K: points per lock after the root; C: cards per lock */
const MANE_N=MOB?900:2800,MANE_K=MOB?3:4,MANE_C=MOB?1:3,MANE_LV=[1,.5,.34,0];
function maneHair(D){const o=D.L.LOD0;if(!o)return null;const R=maneRoots(o,MANE_N);if(!R.length)return null;
  const T3=MD.T3,n=R.length,K=MANE_K,Cc=MANE_C,vr=2*(K+1),nv=n*Cc*vr,g=new T.BG();
  const pos=new Float32Array(nv*3),ji=new Float32Array(nv*3),col=new Float32Array(nv*3),uv=new Float32Array(nv*2);
  for(let j=0;j<n;j++){const L=R[j];for(let c=0;c<Cc;c++){const vv=(L.v+c*3)%8;for(let i=0;i<=K;i++){const t=i/K,f=Math.pow(t,.8);
    for(let e=0;e<2;e++){const q=(j*Cc+c)*vr+i*2+e;pos[q*3]=e?1:-1;ji[q*3]=j;ji[q*3+1]=i;ji[q*3+2]=c;
      for(let ch=0;ch<3;ch++)col[q*3+ch]=L.cr[ch]+(L.ct[ch]-L.cr[ch])*f;uv[q*2]=(vv+(e?.94:.06))/8;uv[q*2+1]=1-t*.98}}}}
  const ia=new Uint32Array(n*Cc*K*6);let w=0;for(let j=0;j<n;j++)for(let c=0;c<Cc;c++)for(let i=0;i<K;i++){const a=(j*Cc+c)*vr+i*2;ia.set([a,a+1,a+2,a+1,a+3,a+2],w);w+=6}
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
  const fdx=fn.x-fc.x,fdy=fn.y-fc.y,fdz=fn.z-fc.z,fl2=fdx*fdx+fdy*fdy+fdz*fdz||1;
  const cam=W.worldToLocal(_mzE.copy(De.position)),ws=cl(WIND.d,0,1.2),g=windGust(a.x,a.z),wx=WIND.x,wz=WIND.z;
  /* the air: the breeze's speed (m/s) at the lion, more in a gust; his own pace runs against it */
  const U=(.2+3*ws*(.35+.65*g)),vx=Math.sin(a.yaw)*a.v,vz=Math.cos(a.yaw)*a.v,sub=dt>1/40?2:1,h=Math.min(dt,.05)/sub,h2=h*h,
    wf=1.6+1.4*ws,wv0=2.2*_mjn(a.x*.05,a.z*.05),kR=_mzK;for(let i=1;i<=K;i++)kR[i]=1-Math.exp(-h*(13-7*(i-1)/Math.max(1,K-1)));
  /* the sun in island axes, for the cards' normals (maneHairMat); the shadow map still darkens the locks the head shades */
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
    const w0=(MOB?.041:.036)*(.8+.4*L.f),o4=j*(K+2)*4,PT=H.PT;
    for(let i=0;i<=K;i++){const q=b+i*3,u=o4+i*4;PT[u]=P[q];PT[u+1]=P[q+1];PT[u+2]=P[q+2]}
    const u=o4+(K+1)*4;PT[u]=nn.x;PT[u+1]=nn.y;PT[u+2]=nn.z;PT[u+3]=w0}
  H.U.uCm.value.copy(cam);H.U.uLd.value.set(lx,ly,lz);H.tex.needsUpdate=true}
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
