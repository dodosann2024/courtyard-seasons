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
