/* ---------------- animals II: the species — skeletons, soft bodies and coats (metres, rest pose, +z forward, +x the left side) ----------------
   Proportions are taken from field measurements of the East-African forms: Loxodonta africana (female ~2.6 m at the shoulder),
   Masai giraffe (~5 m to the horns), plains zebra, African (Cape) buffalo, lion and common ostrich. */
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
/* ----- African (Cape) buffalo: a heavy, deep-chested bovid on short thick legs, the head carried low on a short neck. The
   bull's horns meet in a fused boss across the forehead, sweep out and down past the eyes, then hook up and in at the tips;
   a cow's are slighter and her two bosses stay apart; a calf has only buds. Ears hang under the horns, fringed with hair.
   The coat is sparse, slate-black on the old bulls, browner on cows and red-brown on calves, the legs and belly caked with
   dried wallow mud. kind: "bull", "cow" or "calf" (built full size, shown scaled down) ----- */
SPECIES.buffalo=(kind)=>{const B=kind==="bull",CF=kind==="calf";
  const{R,meta}=quadRig({hip:[1.06,-.74],sh:[1.12,.66],fw:.21,hw:.19,
  fl:[[1.08,.66],[.7,.58],[.36,.66],[0,.69]],hl:[[1.06,-.74],[.72,-.54],[.4,-.9],[0,-.8]],
  neck:[[1.0,.7],[1.1,.9],[1.15,1.05],[1.15,1.18]],snout:[.8,1.55],mouth:[.78,1.53],ear:[[.13,1.052,1.131],[.32,.967,1.101]],
  tail:[[1.2,-.92],[.95,-.98],[.7,-1.0],[.5,-1.0]]});
  const nr=B?1.14:1;
  R.e("pel",[0,1.1,-.62],[.28,.3,.32],{k:.1}).e("pel",[0,1.02,-.06],[.34,.37,.6],{k:.12}).e("sp",[0,1.06,.44],[.37,.45,.42],{k:.12})
   /* the hump over the withers, carried by long spines (a bull's the higher), and the deep brisket between the forelegs */
   .e("sp",[0,1.35,.38],[.2,B?.2:.15,.42],{k:.1}).e("sp",[0,.79,.6],[.21,.21,.2],{k:.08})
   /* a level back from withers to rump and a deep, full belly: no waist between fore- and hindquarters */
   .e("pel",[0,1.2,-.3],[.3,.2,.5],{k:.14}).e("pel",[0,.86,-.02],[.3,.2,.52],{k:.14});
  /* the bones that show through: the ridge of the spine from the hump to the tail head, the hip points and pin bones at the
     corners of the rump, the shoulder blade and the point of the shoulder; a hollow in the flank before the hip */
  R.c("sp",[0,1.43+(B?.04:0),.42],[0,1.28,-.1],.08,.07,{k:.08}).c("pel",[0,1.28,-.1],[0,1.25,-.84],.07,.06,{k:.08});
  for(const s of SIDES){R.e("pel",[.26*s,1.21,-.45],[.07,.06,.08],{k:.06}).e("pel",[.13*s,1.2,-.9],[.05,.05,.06],{k:.05,lod:1})
    .e("pel",[.39*s,.98,-.3],[.1,.15,.12],{k:.1,sub:1}).e("sp",[.33*s,1.12,.5],[.07,.22,.16],{k:.08}).e("sp",[.24*s,.92,.73],[.08,.08,.08],{k:.07})}
  for(let i=0;i<meta.nk.length;i++){const b=R.B[meta.nk[i]],u0=i/3,u1=(i+1)/3;R.c(b.n,b.h.toArray(),b.t.toArray(),mix(.3,.22,u0)*nr,mix(.3,.22,u1)*nr,{k:.08,rg:3})}
  /* the dewlap under the throat, hanging in folds the shader draws */
  R.c("nk0",[0,.84,.7],[0,.9,.96],.13*nr,.09,{k:.07,rg:3});
  /* the skull, laid out along the head (u from the poll toward the muzzle, v toward the brow and nose bridge): a broad
     brow under the boss, a face that narrows to a square wet muzzle, a straight nose bridge, heavy cheeks, the jaw line and
     the chin */
  const hp=(x,u,v)=>[x,1.15-.686*u+.727*v,1.18+.727*u+.686*v];
  R.e("head",hp(0,.06,-.01),[.17,.13,.14],{k:.06,rg:2});
  for(const s of SIDES){R.c("head",hp(.06*s,.1,0),hp(.045*s,.38,-.02),.11,.075,{k:.06,rg:2});R.e("head",hp(.11*s,.2,-.09),[.06,.1,.1],{k:.05,rg:2});
    R.c("head",hp(.06*s,.12,-.15),hp(.045*s,.38,-.12),.05,.04,{k:.04,rg:2})}
  R.c("head",hp(0,.1,.05),hp(0,.4,.01),.075,.06,{k:.05,rg:2});
  R.e("head",hp(0,.43,-.05),[.105,.08,.085],{k:.05,rg:2}).e("head",hp(0,.4,-.14),[.06,.045,.06],{k:.04,rg:2}).e("head",hp(0,.49,-.01),[.095,.065,.05],{k:.03,rg:2,tag:TG.nose});
  for(const s of SIDES){R.e("head",hp(.05*s,.535,.0),[.02,.022,.02],{k:.012,rg:2,sub:1,tag:TG.nose,lod:1});
    R.e("head",hp(.165*s,.16,.05),[.03,.03,.03],{k:.004,tag:TG.eye,rg:5});
    R.e("head",hp(.145*s,.13,.085),[.05,.025,.05],{k:.02,rg:2,lod:1});
    /* the drooping ear under the horn, its edge ragged with hair */
    R.e("e"+(s>0?"L":"R"),[.27*s,1.0,1.1],[.12,.045,.07],{k:.015,rg:2,f:[s,-.6,-.2],tag:TG.ear,n:.008,nf:24});
    R.hair("e"+(s>0?"L":"R"),{n:80,at:r=>ellAt([.29*s,.99,1.1],[.12,.08,.09],r,p=>Math.abs(p[0])>.31),dir:(p,n)=>[n.x,n.y-.6,n.z],len:[.02,.045],w:.006,droop:.45,lift:.35,tag:TG.ear,rg:4,root:.8,tip:1.15,cv:.14})}
  if(CF){for(const s of SIDES)R.e("head",hp(.09*s,0,.12),[.035,.035,.035],{k:.01,tag:TG.horn,rg:5})}
  else{/* the boss: one shield right across the bull's forehead; on a cow two, with a parting of hair between; the horns
       leave it sideways, sweep out and down below the eyes, then hook up and in */
    if(B)R.e("head",hp(0,.01,.12),[.25,.08,.13],{k:.03,tag:TG.horn,rg:5});
    for(const s of SIDES){if(B)R.e("head",hp(.13*s,.02,.12),[.12,.09,.13],{k:.03,tag:TG.horn,rg:5});else R.e("head",hp(.09*s,.02,.11),[.08,.05,.09],{k:.02,tag:TG.horn,rg:5});
      const H0=B?[[.2,1.24,1.2],[.31,1.21,1.2],[.4,1.14,1.21],[.47,1.06,1.22],[.53,1.02,1.2],[.57,1.04,1.14],[.58,1.11,1.07],[.55,1.18,1.03]]
        :[[.14,1.22,1.2],[.23,1.2,1.2],[.31,1.14,1.2],[.37,1.08,1.19],[.41,1.06,1.15],[.43,1.1,1.09],[.41,1.16,1.05]],r0=B?.095:.055;
      /* the sweep smoothed through its points, so the bends are round */
      const H=H0.flatMap((b,k)=>{if(k===H0.length-1)return[b];const a=H0[Math.max(0,k-1)],c=H0[k+1],d=H0[Math.min(H0.length-1,k+2)];return[b,b.map((v,i)=>(-a[i]+9*v+9*c[i]-d[i])/16)]}),n=H.length-1;
      for(let k=0;k<n;k++)R.tube("head",[H[k][0]*s,H[k][1],H[k][2]],[H[k+1][0]*s,H[k+1][1],H[k+1][2]],mix(r0,.012,Math.pow(k/n,.8)),mix(r0,.012,Math.pow((k+1)/n,.8)),{tag:TG.horn,rg:5,m:12,n:2,lod:1});
      const n0=H0.length-1;for(let k=0;k<n0;k++)R.tube("head",[H0[k][0]*s,H0[k][1],H0[k][2]],[H0[k+1][0]*s,H0[k+1][1],H0[k+1][2]],mix(r0,.012,Math.pow(k/n0,.8)),mix(r0,.012,Math.pow((k+1)/n0,.8)),{tag:TG.horn,rg:5,m:10,n:2,lod:2})}
    /* the fringe of hair under the front edge of the boss, and the tuft in a cow's parting */
    R.hair("head",{n:B?70:110,at:r=>{const u=r()*2-1;return hp(u*(B?.2:.12),B?.1:.03,B?.1:.15)},dir:(p,n)=>[n.x*.4,n.y-.5,n.z+.3],len:[.025,.05],w:.006,droop:.35,lift:.3,tag:TG.fur,rg:4,root:.8,tip:1.1,cv:.12})}
  /* sparse coarse hair over the back, thickest along the spine and the shoulders */
  R.hair("sp",{n:240,at:r=>polyAt([[0,1.45,.5],[0,1.42,.2],[0,1.3,-.2],[0,1.27,-.8]],r,[.22,.05,.08]),dir:()=>[0,-.25,-1],len:[.014,.03],w:.0045,droop:.25,lift:.3,tag:TG.fur,rg:4,root:.85,tip:1.1,cv:.12});
  for(let i=0;i<meta.tl.length;i++){const b=R.B[meta.tl[i]];R.c(b.n,b.h.toArray(),b.t.toArray(),mix(.042,.02,i/3),mix(.042,.02,(i+1)/3),{k:.02,rg:5})}
  R.e("tl2",[0,.54,-1.0],[.04,.13,.04],{k:.015,tag:TG.tuft,rg:5,n:.012,nf:20});
  R.hair("tl2",{n:110,at:r=>polyAt([[0,.74,-1.0],[0,.52,-1.0]],r,[.02,.01,.02]),dir:()=>[0,-1,-.1],len:[.1,.2],w:.008,droop:.3,lift:.1,tag:TG.tuft,rg:5,root:.9,tip:1,cv:.15});
  /* thick legs, knobby at the knees, hocks and fetlocks, on split hooves with dew claws behind */
  legPrims(R,meta,{fr:[.18,.12,.072,.06,.07],hr:[.21,.125,.07,.058,.08],tube:[0,1],hoof:(R,c,g)=>{for(const q of SIDES){
    R.e(c.n,[c.t.x+.027*q,.044,c.t.z+.022],[.036,.046,.072],{k:.004,tag:TG.hoof,rg:5,lod:1});R.e(c.n,[c.t.x+.03*q,.11,c.t.z-.055],[.014,.014,.018],{k:.004,tag:TG.hoof,rg:5,lod:1})}
    R.e(c.n,[c.t.x,.045,c.t.z+.02],[.068,.05,.078],{k:.01,tag:TG.hoof,rg:5,lod:2});
    R.e(c.n,[c.t.x,.12,c.t.z-.008],[.062,.055,.066],{k:.02,rg:1,lod:1})}});
  for(const g of meta.legs){const l=R.B[g.l];R.e(l.n,[l.t.x,l.t.y+.01,l.t.z+(g.front?.012:-.035)],g.front?[.078,.075,.074]:[.06,.075,.07],{k:.03,rg:1})}
  bulk(R,meta,[["sp",true,[.27,1.0,.5],[.1,.26,.18]],["u",true,[.2,.8,.62],[.075,.12,.1]],["pel",false,[.25,1.0,-.66],[.1,.24,.22]],["pel",false,[.17,.88,-.88],[.08,.2,.09]],["l",false,[.18,.66,-.62],[.06,.1,.08]]],.08);
  const coat=CF?sC(.34,.2,.11):B?sC(.16,.152,.145):sC(.2,.172,.15),mud=sC(.3,.24,.18),dust=sC(.34,.29,.22);
  const col=(p,n,tag,rg)=>{let c;if(tag===TG.eye)c=sC(.03,.025,.02);else if(tag===TG.hoof)c=sC(.07,.064,.058);else if(tag===TG.tuft)c=sC(.03,.028,.026);
    /* the boss is pale and rough, the horn darkens along its sweep to near-black tips */
    else if(tag===TG.horn){const ax=Math.abs(p.x);c=sC(.33,.305,.27).lerp(sC(.24,.225,.2),ss(.16,.32,ax)).lerp(sC(.07,.065,.06),ss(.42,.56,ax)*.6+ss(1.06,1.16,p.y)*ss(.5,.56,ax)*.4)}
    else if(tag===TG.nose){c=sC(.05,.046,.044);if(Math.abs(Math.abs(p.x)-.05)<.022&&n.z>.3)c=sC(.012,.011,.01)}
    /* sparse hair, the hide showing through grey where the sun and the oxpeckers have worn it, darker under the belly */
    else{c=coat.clone();c.lerp(sC(.28,.265,.25),ss(1.15,1.45,p.y)*ss(-.1,.6,n.y)*.4*(CF?0:1));c.multiplyScalar(.82+.18*ss(.6,1.1,p.y));
      if(rg===2)c.lerp(sC(.27,.25,.23),ss(.12,.2,Math.abs(p.x))*ss(1.25,1.12,p.y)*.35*(CF?0:1));
      /* wallow mud: caked on the legs to the knees and over the belly, patchy higher up the flanks and rump */
      const pn=.5+.5*Math.sin(p.x*9.1+p.y*13.7+p.z*3.3)*Math.sin(p.z*7.9-p.y*5.1+p.x*2.2);
      if(rg===1)c.lerp(mud,ss(.6,.18,p.y)*(.45+.4*pn));
      c.lerp(dust,ss(-.3,-.8,n.y)*ss(1.0,.75,p.y)*.45);
      if(rg===0&&p.y<1.05&&p.z<-.2)c.lerp(mud,ss(.55,.8,pn)*.35);
      if(tag===TG.ear)c.lerp(sC(.36,.31,.26),ss(.1,.6,-n.x*Math.sign(p.x))*.55)}
    return cA(c)};
  return{R,meta,col,pat:3,cell:(MOB?.046:.03)*(CF?1.5:1),cell0:(MOB?.04:.021)*(CF?1.4:1),zP:new V3()}};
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
/* ----- birds that walk: a biped skeleton (body, neck chain, head, two legs that bend backward at the ankle) ----- */
function birdRig(o){const R=new Rig();
  R.bone("pel",null,[0,...o.hip],[0,o.hip[0]+.05,o.hip[1]+.3]);R.bone("sp","pel",[0,o.hip[0]+.05,o.hip[1]+.3],[0,...o.neck[0]]);
  const legs=[];for(const[s,nm]of[[1,"L"],[-1,"R"]]){const x=o.w*s,J=o.leg;
    R.bone("H"+nm+"u","pel",[x,...J[0]],[x,...J[1]]);R.bone("H"+nm+"l","H"+nm+"u",[x,...J[1]],[x,...J[2]]);R.bone("H"+nm+"c","H"+nm+"l",[x,...J[2]],[x,...J[3]]);
    legs.push({u:R.by["H"+nm+"u"],l:R.by["H"+nm+"l"],c:R.by["H"+nm+"c"],side:s,front:false,pole:1,bird:true,toe:new V3(x,...J[3]),top:new V3(x,...J[0])})}
  const nk=[];for(let i=0;i<o.neck.length-1;i++){R.bone("nk"+i,i?"nk"+(i-1):"sp",[0,...o.neck[i]],[0,...o.neck[i+1]]);nk.push(R.by["nk"+i])}
  R.bone("head","nk"+(nk.length-1),[0,...o.neck[o.neck.length-1]],[0,...o.snout]);
  for(const s of SIDES)R.bone("w"+(s>0?"L":"R"),"sp",[o.wing[0][0]*s,o.wing[0][1],o.wing[0][2]],[o.wing[1][0]*s,o.wing[1][1],o.wing[1][2]]);
  R.bone("tl0","pel",[0,...o.tail[0]],[0,...o.tail[1]]);
  const meta={legs,nk,head:R.by.head,tl:[R.by.tl0],ears:[],jaw:-1,wings:[R.by.wL,R.by.wR],mouth:new V3(0,...o.snout),
    f0:new V3().subVectors(new V3(0,...o.snout),new V3(0,...o.neck[o.neck.length-1])).normalize(),hipP:new V3(0,...o.hip),shP:new V3(0,...o.neck[0]),L:.3,biped:true};
  return{R,meta}}
SPECIES.ostrich=(male)=>{const{R,meta}=birdRig({hip:[1.12,-.06],w:.13,leg:[[1.12,-.06],[.95,.14],[.48,-.12],[0,.06]],
  neck:[[1.45,.34],[1.66,.42],[1.86,.47],[2.03,.5],[2.18,.5]],snout:[2.17,.72],wing:[[.3,1.3,.05],[.42,1.18,-.3]],tail:[[1.32,-.5],[1.25,-.75]]});
  R.e("pel",[0,1.28,-.08],[.36,.31,.5],{k:.08,f:[0,.12,1],n:.025,nf:9}).e("sp",[0,1.34,.22],[.25,.24,.3],{k:.08,n:.02,nf:9});
  R.e("tl0",[0,1.3,-.56],[.26,.22,.22],{k:.06,tag:TG.plume,n:.045,nf:8,rg:5});
  for(const s of SIDES)R.e("w"+(s>0?"L":"R"),[.34*s,1.24,-.12],[.1,.22,.38],{k:.05,tag:TG.plume,n:.04,nf:8,rg:5});
  for(let i=0;i<meta.nk.length;i++){const b=R.B[meta.nk[i]];R.c(b.n,b.h.toArray(),b.t.toArray(),i?mix(.06,.04,i/4):.11,mix(.06,.04,(i+1)/4),{k:.04,rg:3,tag:TG.skin})}
  R.e("head",[0,2.2,.54],[.055,.05,.07],{k:.03,rg:2,tag:TG.skin}).c("head",[0,2.19,.58],[0,2.17,.71],.03,.018,{k:.02,rg:5,tag:TG.beak});
  for(const s of SIDES)R.e("head",[.045*s,2.215,.55],[.016,.018,.018],{k:.003,tag:TG.eye,rg:5});
  for(const g of meta.legs){const B=R.B,u=B[g.u],l=B[g.l],c=B[g.c];
    R.c(l.n,l.h.toArray(),l.t.toArray(),.085,.04,{k:.05,rg:1,tag:TG.skin});R.tube(c.n,c.h.toArray(),c.t.toArray(),.035,.028,{m:8,n:4,rg:1,tag:TG.skin});
    R.e(c.n,[c.t.x,.025,c.t.z+.08],[.04,.025,.1],{k:.015,rg:1,tag:TG.skin});R.e(u.n,u.h.toArray(),[.1,.1,.1],{k:.05,rg:1,tag:TG.fur})}
  const col=(p,n,tag)=>{let c;if(tag===TG.eye)c=sC(.05,.04,.03);else if(tag===TG.beak)c=sC(.7,.6,.45);
    else if(tag===TG.skin)c=male?sC(.7,.56,.52):sC(.62,.55,.5);else if(tag===TG.plume)c=male?sC(.93,.91,.87):sC(.62,.56,.48);
    else c=male?sC(.07,.065,.06):sC(.38,.33,.28);
    if(tag===TG.plume&&male&&p.y>1.34&&Math.abs(p.x)<.3)c.lerp(sC(.07,.065,.06),.5);return cA(c)};
  return{R,meta,col,pat:5,cell:MOB?.032:.02,zP:new V3()}};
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
