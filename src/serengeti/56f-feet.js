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
