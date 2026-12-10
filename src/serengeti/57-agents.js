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
