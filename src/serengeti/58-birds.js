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
