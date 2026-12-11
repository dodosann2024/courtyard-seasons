/* ---------------- the quelea flock: a murmuration over the plain ----------------
   A few thousand red-billed quelea sit packed along the twigs of the big acacias. Every so often they go up together, a
   wave running out from one side of the trees, and the cloud wheels over the grass: stretched into a ribbon, folded,
   rippled by density waves that run through it, torn in two and joined again. It heads off to the horizon until it is lost
   in the haze, comes back later, swirls over the trees and pours down onto the branches.
   Every bird's place is worked out on the GPU from a handful of flock uniforms (centre, velocity, radius, clock, the
   takeoff and landing times) and its own perch, slot in the flock and seeds, so the CPU only moves the flock's centre.
   Far birds are point sprites drawn as a flapping "V" (or a hunched blob on the branch); within a few tens of metres an
   instanced ten-triangle bird with vertex-animated wings takes over, and the sprite for that bird is dropped. */
const MUR_HM=360;
const MU={n:MOB?1300:4000,ph:"perch",tm:20,ck:0,C:new V3(),Cv:new V3(),D:new V3(),pc:new V3(),G:new V3(-1,0,-1.5),pa:0,sT:0,
  r:lcg(424242),pts:null,im:null,aRn:null,per:null,
  U:{uT:{value:0},uR:{value:4},uSpl:{value:0},uTo:{value:1e9},uTl:{value:1e9},uSpr:{value:2.6},uDur:{value:2.3},uVis:{value:1},
    uNear:{value:0},uNpx:{value:6},uPx:{value:600},uC:{value:new V3()},uCv:{value:new V3()},uSd:{value:new V3(1,0,0)},
    uCol:{value:new T.Color(.15,.12,.1)},uFogC:{value:new T.Color()},uFn:{value:1e4},uFf:{value:2e4},uMir:{value:0},
    uTr:{value:[0,1,2,3].map(()=>new T.V4(0,-99,0,.01))},
    uEc:{value:Array.from({length:16},()=>new T.V4(0,-99,0,0))},uEr:{value:Array.from({length:16},()=>new T.V4(.01,.01,.01,0))}}};
const MUR_GL=GLSL_NOISE+`
uniform float uT,uR,uSpl,uTo,uTl,uSpr,uDur,uVis,uNear,uNpx,uPx,uFn,uFf,uMir;uniform vec3 uC,uCv,uSd;uniform vec4 uTr[4],uEc[16],uEr[16];
attribute vec4 aPr,aFl,aRn;
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
/* the flock's shape at time t for the bird whose slot in the unit ball is p0 */
vec3 mShape(vec3 p0,float g,float t){
  vec3 q=p0*vec3(1.35+.6*sin(t*.11),.34+.22*sin(t*.17+1.3),.75+.32*sin(t*.13+2.1));
  float ph=q.x*2.6-t*1.9;
  q.x+=.16*sin(ph);q.y+=.1*sin(ph+1.2)+.3*sin(q.z*2.1+t*.37)+.18*sin(q.x*1.7-t*.29);
  q.yz=r2(.9*sin(t*.23)*q.x)*q.yz;
  vec3 s=p0*1.6+vec3(t*.21,t*.17,-t*.19);
  q+=(vec3(dn3(s),dn3(s+5.3),dn3(s+11.7))-.5)*.6;
  q.xz=r2(t*.07+1.1*sin(t*.029))*q.xz;
  return q*uR+uSd*(g-.5)*2.*uSpl;}
vec3 fP(float t){return uC+uCv*(t-uT)+mShape(aFl.xyz,aFl.w,t)+vec3(sin(t*1.3+aRn.z*31.),.6*sin(t*1.7+aRn.z*17.),sin(t*1.1+aRn.z*23.))*.08;}
/* the acacias' leaf crowns as flat ellipsoids (centre x, y, z and radius), for the way in under a crown (side) */
vec3 crR(vec4 c){return vec3(c.w*1.05,.8,c.w*.95);}
/* the leaves themselves as two or three ellipsoids per crown, fitted to its cards, and the baobab's crown and bottle:
   a bird in the air is put back on the surface of any it has flown into, letting go only in the last stretch to its perch */
vec3 avoid(vec3 p,vec3 P){float w=smoothstep(.35,1.6,distance(p,P));
  for(int i=0;i<16;i++){vec3 r=uEr[i].xyz,o=uEc[i].xyz,q=(p-o)/r;float d=length(q);
    if(d<1.)p=mix(p,o+r*q/max(d,1e-3),w);}
  return p;}
/* how a bird reaches its perch: on top of a crown, straight down to it; beneath one, round the rim: out over the edge
   above the leaves (a), down outside it (b), then in under the crown (a cubic from the flock slot F) */
bool side(vec3 P,out vec3 a,out vec3 b){
  for(int i=0;i<4;i++){vec4 c=uTr[i];vec2 d=P.xz-c.xz;vec3 r=crR(c);
    if(dot(d/r.xz,d/r.xz)<1.&&P.y<c.y+.35){vec2 o=normalize(d+vec2(1e-3));float L=c.w*1.05-length(d)+1.4;
      b=P+vec3(o.x,0,o.y)*L+vec3(0,.2,0);a=vec3(b.x,c.y+1.6,b.z);return true;}}
  return false;}
vec3 bz3(vec3 p0,vec3 p1,vec3 p2,vec3 p3,float e){vec3 a=mix(p0,p1,e),b=mix(p1,p2,e),c=mix(p2,p3,e);return mix(mix(a,b,e),mix(b,c,e),e);}
/* perched, on the way up (k), with the flock, or on the way down (l): a curved path between the branch and the flock slot */
vec3 birdP(float t,out float k,out float l){vec3 P=aPr.xyz;
  k=clamp((t-uTo-aRn.x*uSpr)/uDur,0.,1.);l=clamp((t-uTl-aRn.y*uSpr)/uDur,0.,1.);
  if(k<=0.)return P;
  vec3 F=fP(t),A,B;bool sd=side(P,A,B);
  if(l>0.){float e=l*l*(3.-2.*l);if(sd)return avoid(bz3(F,A,B,P,e),P);
    vec3 m=P+vec3(0,1.6,0)+(F-P)*.35;return avoid(mix(mix(F,m,e),mix(m,P,e),e),P);}
  float e=k*k*(3.-2.*k);if(sd)return avoid(bz3(P,B,A,F,e),P);
  vec3 m=P+vec3(0,1.2,0)+(F-P)*.2;return avoid(mix(mix(P,m,e),mix(m,F,e),e),P);}
float flapK(float k,float l){float a=smoothstep(0.,.05,k)*(1.-smoothstep(.93,1.,l));
  float gl=step(-.3,sin(uT*.9+aRn.z*17.));float hard=max(1.-k,l);return a*mix(mix(.15,.9,gl),1.,hard);}
`;
const MUR_V_PT=MUR_GL+`
varying float vF,vS,vA,vFg;
void main(){float k,l;vec3 p=birdP(uT,k,l);vec4 mv=modelViewMatrix*vec4(p,1.);float sz=uPx/-mv.z*(uMir>0.?uMir:1.);
  float a=smoothstep(0.,.05,k)*(1.-smoothstep(.93,1.,l));
  vF=a>.5?flapK(k,l)*sin(uT*aRn.w+aRn.z*6.283):-2.;
  vS=max(sz*1.1,1.5);vA=min(1.,sz*1.1/1.5);vFg=smoothstep(uFn,uFf,-mv.z);
  gl_Position=projectionMatrix*mv;gl_PointSize=min(vS,64.);
  if(fract(aRn.z*91.7)>uVis||(uNear>.5&&uMir<=0.&&sz>=uNpx)){gl_Position=vec4(2,2,2,1);gl_PointSize=0.;}}`;
const MUR_F_PT=`uniform vec3 uCol,uFogC;varying float vF,vS,vA,vFg;
float sg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
void main(){vec2 c=gl_PointCoord-.5;c.y=-c.y;float d;
  if(vF<-1.5)d=length(c*vec2(2.4,1.6)+vec2(0,.05))-.3;
  else{vec2 q=vec2(abs(c.x),c.y),e=vec2(.2,.18*vF),tp=vec2(.46,.36*vF-.04);
    d=min(min(sg(q,vec2(0),e)-.06,sg(q,e,tp)-.035),length(c*vec2(2.6,1.2))-.1);}
  float aa=1.5/vS,al=1.-smoothstep(-aa,aa,d);
  if(vS<4.)al=max(al,1.-smoothstep(.15,.5,length(c)));
  al*=vA;if(al<.03)discard;gl_FragColor=vec4(mix(uCol,uFogC,vFg),al);}`;
const MUR_V_ME=MUR_GL+`
uniform float uLo,uHi,uSk;attribute float aW;attribute vec3 aK;varying float vFg,vL;varying vec3 vK;
void main(){float k,l;vec3 p=birdP(uT,k,l);vec4 mc=modelViewMatrix*vec4(p,1.);float sz=uPx/-mc.z;
  float a=smoothstep(0.,.05,k)*(1.-smoothstep(.93,1.,l));
  float k2,l2;vec3 f=p-birdP(uT-.05,k2,l2);
  vec3 fp=normalize(vec3(sin(aPr.w),.32,cos(aPr.w)));
  f=length(f)>.002?normalize(f):fp;f=normalize(mix(fp,f,a));
  vec3 rt=cross(vec3(0,1,0),f);rt=length(rt)<.01?vec3(1,0,0):normalize(rt);vec3 u2=cross(f,rt);
  float ph=uT*aRn.w+aRn.z*6.283,fl=flapK(k,l);
  /* a perched bird now and then flicks its wings open */
  float flick=(1.-a)*smoothstep(.97,1.,sin(uT*.37+aRn.z*40.));
  float fold=(1.-a)*(1.-.7*flick),t1=fl*.95*sin(ph)+.12+flick*.6*sin(uT*14.),t2=fl*.55*sin(ph-.9);
  vec3 v=position;float sd=v.x<0.?-1.:1.,ax=abs(v.x);
    if(aW>.5){float j=.055,x0=.014,r1=min(ax,j)-x0,r2=max(ax-j,0.);
    vec2 e=vec2(x0+cos(t1)*r1,sin(t1)*r1),tp=e+vec2(cos(t1+t2),sin(t1+t2))*r2;
    vec3 w=vec3(sd*tp.x,tp.y,v.z);
    /* folded: laid back along the flank, the tip toward the tail */
    vec3 fo=vec3(sd*(.021+.04*r2),.016,v.z-.85*ax+.012);v=mix(w,fo,fold);}
  v*=.75*(.85+.3*fract(aRn.z*13.1));
  vec3 wp=p+rt*v.x+u2*v.y+f*v.z;
  if(uNear<.5||float(gl_InstanceID)<uSk||sz<uLo||sz>=uHi||fract(aRn.z*91.7)>uVis)wp=p;
  vL=.8+.5*max(u2.y,0.);vK=mix(aK*vec3(2.,1.75,1.5),vec3(1),a);
  vec4 mv=modelViewMatrix*vec4(wp,1.);vFg=smoothstep(uFn,uFf,-mv.z);gl_Position=projectionMatrix*mv;}`;
const MUR_F_ME=`uniform vec3 uCol,uFogC;varying float vFg,vL;varying vec3 vK;void main(){gl_FragColor=vec4(mix(uCol*vL*vK,uFogC,vFg),1.);}`;

/* a quelea (built large and scaled to 0.75 in the shader, a little over life size so a perched flock reads from afar), from two crossed cards: the side profile (bill, crown, back, the long tail, belly,
   breast) and the plan (cheeks, shoulders, hips, tail), with two wings of an inner panel and a pointed outer one.
   aW 1 marks the wing; aK tints the vertex: brown back, buff belly, the red bill */
function murGeo(){const P=[],W=[],K=[],I=[];const v=(x,y,z,w,k)=>{P.push(x,y,z);W.push(w);K.push(...k);return P.length/3-1};
  const br=[1,1,1],bf=[1.8,1.6,1.3],bl=[3.4,.8,.5],dk=[.8,.75,.7];
  const fan=(c,ring)=>{for(let i=0;i<ring.length-1;i++)I.push(c,ring[i],ring[i+1])};
  const c1=v(0,0,.01,0,br);
  fan(c1,[v(0,.012,.09,0,br),v(0,.03,.07,0,br),v(0,.02,.045,0,br),v(0,.022,0,0,br),v(0,.012,-.045,0,br),v(0,.006,-.125,0,dk),
    v(0,-.004,-.125,0,dk),v(0,-.012,-.045,0,bf),v(0,-.026,0,0,bf),v(0,-.02,.045,0,bf),v(0,-.002,.078,0,bf),v(0,.012,.09,0,br)]);
  I.push(v(0,.017,.084,0,bl),v(0,.004,.084,0,bl),v(0,.01,.108,0,bl));
  const c2=v(0,.012,.01,0,br);
  fan(c2,[v(0,.012,.09,0,br),v(.015,.014,.068,0,br),v(.022,.008,.025,0,br),v(.018,.006,-.045,0,br),v(.02,.006,-.125,0,dk),
    v(-.02,.006,-.125,0,dk),v(-.018,.006,-.045,0,br),v(-.022,.008,.025,0,br),v(-.015,.014,.068,0,br),v(0,.012,.09,0,br)]);
  for(const s of[-1,1]){const a=v(s*.014,.008,.03,1,br),b=v(s*.014,.008,-.03,1,br),c=v(s*.055,.008,.026,1,br),d=v(s*.055,.008,-.034,1,dk),e=v(s*.11,.008,-.03,1,dk);
    I.push(a,b,c,b,d,c,c,d,e)}
  return geoFrom(P,null,null,I,{aW:{a:W,n:1},aK:{a:K,n:3}})}
/* the same bird in nine triangles for the few pixels before the full one takes over: the profile and plan as diamonds, the
   red bill, each wing one panel */
function murGeoLo(){const P=[],W=[],K=[],I=[];const v=(x,y,z,w,k)=>{P.push(x,y,z);W.push(w);K.push(...k);return P.length/3-1};
  const br=[1,1,1],bf=[1.8,1.6,1.3],bl=[3.4,.8,.5],dk=[.8,.75,.7];
  const n=v(0,.012,.09,0,br),t=v(0,.024,0,0,br),b=v(0,-.024,0,0,bf),e=v(0,.002,-.125,0,dk);I.push(n,t,b,t,e,b);
  I.push(v(0,.019,.082,0,bl),v(0,.004,.082,0,bl),v(0,.01,.108,0,bl));
  const pn=v(0,.012,.09,0,br),pl=v(-.021,.008,.01,0,br),pr=v(.021,.008,.01,0,br),pe=v(0,.006,-.125,0,dk);I.push(pn,pr,pl,pl,pr,pe);
  for(const s of[-1,1]){const a=v(s*.014,.008,.03,1,br),c=v(s*.014,.008,-.03,1,br),d=v(s*.06,.008,.026,1,br),f=v(s*.11,.008,-.03,1,dk);I.push(a,c,d,c,f,d)}
  return geoFrom(P,null,null,I,{aW:{a:W,n:1},aK:{a:K,n:3}})}

/* the highest leaf card over each 25 cm cell of the woodland, so a bird on the crown sits on the leaves and not under them */
const LTG={x0:-27,z0:-23,d:.25,nx:168,nz:168,h:null};
function leafTop(x,z){const G=LTG;if(!G.h){G.h=new Float32Array(G.nx*G.nz).fill(-1e9);const P=LEAF.P;
    for(let i=0;i+11<P.length;i+=12){const ax=P[i],ay=P[i+1],az=P[i+2],ux=P[i+3]-ax,uy=P[i+4]-ay,uz=P[i+5]-az,vx=P[i+9]-ax,vy=P[i+10]-ay,vz=P[i+11]-az,dt=ux*vz-uz*vx;
      if(Math.abs(dt)<1e-4)continue;const xs=[ax,ax+ux,ax+vx,ax+ux+vx],zs=[az,az+uz,az+vz,az+uz+vz];
      const i0=Math.max(0,Math.floor((Math.min(...xs)-G.x0)/G.d)),i1=Math.min(G.nx-1,Math.ceil((Math.max(...xs)-G.x0)/G.d)),j0=Math.max(0,Math.floor((Math.min(...zs)-G.z0)/G.d)),j1=Math.min(G.nz-1,Math.ceil((Math.max(...zs)-G.z0)/G.d));
      for(let jj=j0;jj<=j1;jj++)for(let ii=i0;ii<=i1;ii++){const px=G.x0+ii*G.d-ax,pz=G.z0+jj*G.d-az,a=(px*vz-pz*vx)/dt,b=(ux*pz-uz*px)/dt;
        if(a>=0&&a<=1&&b>=0&&b<=1){const k=jj*G.nx+ii;G.h[k]=Math.max(G.h[k],ay+a*uy+b*vy)}}}}
  /* the cell and its neighbours, since a card the bird's body overhangs would cover it as well */
  const ci=Math.round((x-G.x0)/G.d),cj=Math.round((z-G.z0)/G.d);let m=-1e9;
  for(let j=cj-1;j<=cj+1;j++)for(let i=ci-1;i<=ci+1;i++)if(i>=0&&j>=0&&i<G.nx&&j<G.nz)m=Math.max(m,G.h[j*G.nx+i]);return m}
/* each tree's leaf cards (shrubs left out) split by k-means into two or three clumps, each an axis-aligned ellipsoid
   reaching its cards' corners; the baobab also gets its bottle trunk */
function murCrowns(){const P=LEAF.P,L=LEAF.L,tr=TREES.map(t=>({t,c:[]}));
  for(let v=0;v+3<P.length/3;v+=4){if(L[v*4+3]>1.5)continue;let cx=0,cy=0,cz=0;for(let k=0;k<4;k++){cx+=P[(v+k)*3]/4;cy+=P[(v+k)*3+1]/4;cz+=P[(v+k)*3+2]/4}
    const bk=L[v*4+3]>.5?"baobab":"acacia";let b=null,bd=1e9;for(const T0 of tr){if(T0.t.k!==bk)continue;const d=Math.hypot(cx-T0.t.x,cz-T0.t.z)/T0.t.r;if(d<bd){bd=d;b=T0}}if(b&&bd<2)b.c.push(v)}
  const E=[];
  for(const T0 of tr){const V=T0.c;if(!V.length)continue;const K=T0.t.k==="baobab"||T0.t.r>=4?3:2,ctr=V.map(v=>[0,1,2].map(a=>(P[v*3+a]+P[(v+1)*3+a]+P[(v+2)*3+a]+P[(v+3)*3+a])/4));
    const sorted=ctr.map((c,i)=>i).sort((a,b)=>Math.atan2(ctr[a][2]-T0.t.z,ctr[a][0]-T0.t.x)-Math.atan2(ctr[b][2]-T0.t.z,ctr[b][0]-T0.t.x));
    const m=Array.from({length:K},(_,k)=>ctr[sorted[Math.floor((k+.5)/K*sorted.length)]].slice());
    const as=new Int32Array(ctr.length);
    for(let it=0;it<12;it++){for(let i=0;i<ctr.length;i++){let bk=0,bd=1e9;for(let k=0;k<K;k++){const d=(ctr[i][0]-m[k][0])**2+((ctr[i][1]-m[k][1])*2)**2+(ctr[i][2]-m[k][2])**2;if(d<bd){bd=d;bk=k}}as[i]=bk}
      for(let k=0;k<K;k++){let n=0,s0=[0,0,0];for(let i=0;i<ctr.length;i++)if(as[i]===k){n++;for(let a=0;a<3;a++)s0[a]+=ctr[i][a]}if(n)m[k]=s0.map(x=>x/n)}}
    for(let k=0;k<K;k++){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];let n=0;
      for(let i=0;i<ctr.length;i++)if(as[i]===k){n++;const v=V[i];for(let q=0;q<4;q++)for(let a=0;a<3;a++){const x=P[(v+q)*3+a];lo[a]=Math.min(lo[a],x);hi[a]=Math.max(hi[a],x)}}
      if(n<3)continue;E.push([(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2,Math.max(.4,(hi[0]-lo[0])/2+.15),Math.max(.35,(hi[1]-lo[1])/2+.12),Math.max(.4,(hi[2]-lo[2])/2+.15)])}
    if(T0.t.k==="baobab"){const t=T0.t,y0=gH(t.x,t.z),top=t.h*.58;E.push([t.x,y0-.4+top*.5,t.z,t.r*.4*1.2+.2,top*.5+.3,t.r*.4*1.2+.2])}}
  MU.E=E;E.slice(0,16).forEach((e,i)=>{MU.U.uEc.value[i].set(e[0],e[1],e[2],0);MU.U.uEr.value[i].set(e[3],e[4],e[5],0)})}
function murBuild(){const R=MU.r,rq=(a,b)=>a+(b-a)*R(),N=MU.n;
  const tw=TWIGS.filter(s=>s.t.h>=4.2&&!s.crown),cr=TWIGS.filter(s=>s.t.h>=4.2&&s.crown);if(!tw.length)return;
  cr.forEach((c,i)=>{if(i<4)MU.U.uTr.value[i].set(c.t.x,c.top-.45,c.t.z,c.R)});
  murCrowns();
  const wl=tw.map(s=>{let l=0;for(let i=1;i<s.p.length;i++)l+=s.p[i].distanceTo(s.p[i-1]);return l*s.w}),tot=wl.reduce((a,b)=>a+b,0);
  /* perches: spread along the branches by length, the dead sprigs above the crown taking more, each bird on top of its twig */
  const per=[];for(let i=0;i<N;i++){
    /* some on the leafy top of the crown itself */
    if(cr.length&&R()<.4){const c=cr[Math.floor(R()*cr.length)],t=c.t,a=R()*TAU,u=Math.sqrt(R())*.85;
      const x=t.x+Math.cos(a)*c.R*u,z=t.z+Math.sin(a)*c.R*u*.9,h=leafTop(x,z);if(h<c.top-1.5){i--;continue}
      per.push([x,h+.03,z,R()*TAU]);continue}
    let u=R()*tot,j=0;while(j<tw.length-1&&u>wl[j]){u-=wl[j];j++}
    const s=tw[j],e=rq(s.w>1?.5:.2,1)*(s.p.length-1),k=Math.min(s.p.length-2,Math.floor(e)),f=e-k,a=s.p[k],b=s.p[k+1];
    const rad=mix(s.r0,s.r1,e/(s.p.length-1));per.push([mix(a.x,b.x,f),mix(a.y,b.y,f)+rad+.022,mix(a.z,b.z,f),Math.atan2(b.x-a.x,b.z-a.z)+(R()<.5?1:-1)*Math.PI/2+(R()-.5)*.6])}
  const pc=MU.pc.set(0,0,0);for(const p of per)pc.x+=p[0]/N,pc.y+=p[1]/N,pc.z+=p[2]/N;
  /* slots in the flock: a ball, a little denser to the middle, paired with the perches along the line to the plain so the
     birds of one side of the trees go to one end of the cloud */
  const sl=[];for(let i=0;i<N;i++){let x,y,z;do{x=R()*2-1;y=R()*2-1;z=R()*2-1}while(x*x+y*y+z*z>1);const k=Math.pow(x*x+y*y+z*z,.15);sl.push([x*k,y*k*.55,z*k,R()<.5?0:1])}
  const dx=MU.G.x-pc.x,dz=MU.G.z-pc.z,dl=Math.hypot(dx,dz)||1;
  const oi=per.map((p,i)=>i).sort((a,b)=>(per[a][0]*dx+per[a][2]*dz)-(per[b][0]*dx+per[b][2]*dz)),os=sl.map((p,i)=>i).sort((a,b)=>sl[a][0]-sl[b][0]);
  const aPr=new Float32Array(N*4),aFl=new Float32Array(N*4),aRn=new Float32Array(N*4);
  for(let n=0;n<N;n++){const i=oi[n],p=per[i],q=sl[os[n]];aPr.set(p,i*4);
    /* the group a bird keeps to when the cloud splits follows its slot, so each half is a whole piece of the shape */
    q[3]=q[2]+.35*Math.sin(q[0]*3)>0?1:0;aFl.set(q,i*4);aRn.set([0,0,R(),TAU*rq(7.5,10)],i*4)}
  MU.per=per;MU.dir=new V3(dx/dl,0,dz/dl);
  const IBAc=IBA||new T.IM(new T.BG(),undefined,1).instanceMatrix.constructor;
  const g=new T.BG();g.setAttribute("position",new T.BA(new Float32Array(N*3),3));
  const A={aPr:new T.BA(aPr,4),aFl:new T.BA(aFl,4),aRn:new T.BA(aRn,4)};for(const k in A)g.setAttribute(k,A[k]);
  const pm=new T.SM({uniforms:MU.U,vertexShader:MUR_V_PT,fragmentShader:MUR_F_PT,transparent:true,depthWrite:false});
  const pts=new T.Points(g,pm);pts.frustumCulled=false;pts.userData.refl=1;
  /* the sprites go into the pond's mirror too, where no meshed bird stands in for the near ones; uMir is the mirror's
     resolution against the screen's, so a bird covers as much of the water as it would of the sky */
  pts.onBeforeRender=(r,sc,cam)=>{const t=r.getRenderTarget();MU.U.uMir.value=cam===De||!t?0:t.width/Math.max(1,r.domElement.width)};
  /* the full bird from 20 css pixels (murUpdate), the nine-triangle one from the sprite's limit to that; both share the instance buffers */
  const B={aPr:new IBAc(aPr,4),aFl:new IBAc(aFl,4),aRn:new IBAc(aRn,4)},ims=[];
  for(const[geo,lo,hi]of[[murGeo(),20,1e9],[murGeoLo(),6,20]]){for(const k in B)geo.setAttribute(k,B[k]);
    const mm=new T.SM({uniforms:{...MU.U,uLo:{value:lo},uHi:{value:hi},uSk:{value:0}},vertexShader:MUR_V_ME,fragmentShader:MUR_F_ME,side:2});
    const im=new T.IM(geo,mm,N);im.frustumCulled=false;im.visible=false;im.userData.L5=1;ims.push(im);W.add(im);onSer(im)}
  MU.pts=pts;MU.im=ims[0];MU.imL=ims[1];MU.aRn=aRn;MU.per0=per.slice();MU.arr=[aPr,aFl,aRn];MU.att=[A.aPr,A.aFl,A.aRn,B.aPr,B.aFl,B.aRn];MU.attR=[A.aRn,B.aRn];
  W.add(pts);onSer(pts)}
/* the perched birds in the eye's cone (and 15° round it) nearest the camera first in the buffers, so each meshed bird is
   drawn up to the last one within its reach; the rest are sprites or off the screen. Sorted again after a metre or 5° */
const _mso=new V3(),_msd=new V3(),_msf=new V3();
/* in the air: where mShape puts each bird now, its noise left out (mg, the margin, covers that and 0.2 s of drift) */
const _mfp=[0,0,0];
function murFly(i,t){const F=MU.arr[1],o=i*4,U=MU.U,R=U.uR.value;
  let x=F[o]*(1.35+.6*Math.sin(t*.11)),y=F[o+1]*(.34+.22*Math.sin(t*.17+1.3)),z=F[o+2]*(.75+.32*Math.sin(t*.13+2.1));
  const ph=x*2.6-t*1.9;x+=.16*Math.sin(ph);y+=.1*Math.sin(ph+1.2)+.3*Math.sin(z*2.1+t*.37)+.18*Math.sin(x*1.7-t*.29);
  let a=.9*Math.sin(t*.23)*x,c=Math.cos(a),s=Math.sin(a),y2=c*y+s*z;z=-s*y+c*z;y=y2;
  a=t*.07+1.1*Math.sin(t*.029);c=Math.cos(a);s=Math.sin(a);const x2=c*x+s*z;z=-s*x+c*z;x=x2;
  const sd=U.uSd.value,k=(F[o+3]-.5)*2*U.uSpl.value;_mfp[0]=MU.C.x+x*R+sd.x*k;_mfp[1]=MU.C.y+y*R+sd.y*k;_mfp[2]=MU.C.z+z*R+sd.z*k;return _mfp}
/* going up or coming down: birdP's plain curve between the branch and the slot (the swing round the tree is in the margin) */
const _mtp=[0,0,0];
function murTL(i,t,ld){const P=MU.per[i],U=MU.U,rn=MU.arr[2][i*4+(ld?1:0)],k=cl((t-(ld?U.uTl.value:U.uTo.value)-rn*U.uSpr.value)/U.uDur.value,0,1);
  if(k<=0)return ld?murFly(i,t):P;const F=murFly(i,t),e=k*k*(3-2*k),A=ld?F:P,B=ld?P:F,h=ld?1.6:1.2,f=ld?.35:.2;
  for(let c=0;c<3;c++){const m=P[c]+(c===1?h:0)+(F[c]-P[c])*f,a=A[c]+(m-A[c])*e,b=m+(B[c]-m)*e;_mtp[c]=a+(b-a)*e}return _mtp}
function murSort(mg,tl){const N=MU.n,per=MU.per;if(!MU.sx||MU.sx.length!==N){MU.sx=new Uint32Array(N);MU.sdd=new Float32Array(N);MU.sp=new Array(N);MU.sd=new Float32Array(N);MU.sc=new Float32Array(N*4)}
  const d=MU.sdd,ix=MU.sx,sp=MU.sp,sd=MU.sd,c=MU.sc;
  De.getWorldDirection(_msd);_msf.copy(De.position).add(_msd);W.worldToLocal(_msf);_msf.sub(_cl).normalize();
  const half=Math.atan(Math.tan(De.fov*Math.PI/360)*Math.sqrt(1+De.aspect*De.aspect))+.26;
  for(let i=0;i<N;i++){const p=tl?murTL(i,MU.ck,tl===2):mg?murFly(i,MU.ck):per[i],x=p[0]-_cl.x,y=p[1]-_cl.y,z=p[2]-_cl.z,r=Math.hypot(x,y,z);
    d[i]=r<1+mg||Math.acos(cl((x*_msf.x+y*_msf.y+z*_msf.z)/r,-1,1))<half+Math.asin(Math.min(1,mg/r))?r:1e9+r;ix[i]=i}
  ix.sort((a,b)=>d[a]-d[b]);for(let n=0;n<N;n++){sp[n]=per[ix[n]];sd[n]=d[ix[n]]}MU.sp=per;MU.per=sp;
  for(const A of MU.arr){c.set(A);for(let n=0;n<N;n++){const o=ix[n]*4,q=n*4;A[q]=c[o];A[q+1]=c[o+1];A[q+2]=c[o+2];A[q+3]=c[o+3]}}
  for(const a of MU.att)a.needsUpdate=true;_mso.copy(_cl);(MU.sdir||(MU.sdir=new V3())).copy(_msd);MU.sasp=De.aspect*100+De.fov;MU.srt=mg?2:1}
function murUpTo(r){const s=MU.sd;let lo=0,hi=s.length;while(lo<hi){const m=(lo+hi)>>1;if(s[m]<r)lo=m+1;else hi=m}return lo}

/* where the wave starts: birds go up (or come down) in order of distance from a point, with a little scatter */
function murWave(o,ch){const R=MU.r,N=MU.n,p=MU.per;let mx=1e-3;const d=new Float32Array(N);
  for(let i=0;i<N;i++){d[i]=Math.hypot(p[i][0]-o.x,p[i][1]-o.y,p[i][2]-o.z);mx=Math.max(mx,d[i])}
  for(let i=0;i<N;i++)MU.aRn[i*4+ch]=cl(d[i]/mx*.8+R()*.2,0,1);for(const a of MU.attR)a.needsUpdate=true}
const _mv=new V3(),_mv2=new V3();
function murGo(ph){const R=MU.r,rq=(a,b)=>a+(b-a)*R(),U=MU.U;MU.ph=ph;
  if(ph==="perch"){const tw=(LK.sunset||0)+(LK.sunrise||0);MU.tm=rq(40,100)*(1-.45*cl(tw,0,1));U.uTo.value=U.uTl.value=1e9}
  else if(ph==="take"){MU.ck=0;U.uTo.value=.15;U.uTl.value=1e9;const o=MU.per0[Math.floor(R()*MU.n)];murWave(_mv.set(o[0],o[1],o[2]),0);
    MU.C.copy(MU.pc).addScaledVector(MU.dir,4);MU.C.y+=5;MU.Cv.set(MU.dir.x*3,2,MU.dir.z*3);U.uR.value=3.5;MU.pa=R()*TAU;
    MU.tm=U.uSpr.value+U.uDur.value+1.5;murSnd("take")}
  else if(ph==="mur")MU.tm=rq(35,60);
  else if(ph==="mur2")MU.tm=rq(18,30);
  else if(ph==="leave"){const a=-Math.PI/2+rq(-.9,.9);MU.D.set(Math.cos(a)*190,rq(30,45),Math.sin(a)*190);MU.tm=20}
  else if(ph==="away")MU.tm=rq(25,60);
  else if(ph==="back"){const a=-Math.PI/2+rq(-1.1,1.1);MU.C.set(Math.cos(a)*170,rq(28,40),Math.sin(a)*170);
    MU.Cv.copy(MU.C).multiplyScalar(-1).setY(0).normalize().multiplyScalar(14);MU.tm=16}
  else if(ph==="home")MU.tm=16;
  else if(ph==="land"){U.uTl.value=MU.ck;murWave(_mv.copy(MU.C),1);MU.tm=U.uSpr.value+U.uDur.value+.6;murSnd("land")}}
const NEXT={take:"mur",mur:"leave",leave:"away",away:"back",back:"mur2",mur2:"home",home:"land",land:"perch",perch:"take"};

function murSnd(k){if(!sOK())return;const R=MU.r;
  if(k==="take"){const p=MU.pc.clone();sShot("sWhoosh",1,p,16,.92);sLater(.35,()=>sShot("sFlut",.85,p,14,1));sLater(1.2,()=>sShot("sFlut",.6,p,14,1.08))}
  else if(k==="land"){const p=MU.pc.clone();sShot("sWhoosh",.6,p,14,1.08);sLater(1.4,()=>sShot("sFlut",.7,p,14,.95))}
  else if(k==="fly"){sShot("sFlut",.5,MU.C,12,.9+.22*R());if(MU.Cv.length()>5&&R()<.35)sShot("sWhoosh",.55,MU.C,14,.9+.2*R())}}

function murUpdate(dt,t){if(!MU.pts)return;const U=MU.U,R=MU.r;MU.ck+=dt;MU.tm-=dt;
  const roost=(LK.night||0)>.5||WX.rain>.5,fly=MU.ph!=="perch";
  if(MU.ph==="perch"){if(MU.tm<0&&!roost)murGo("take");else if(MU.tm<0)MU.tm=10}
  else if(roost&&/^(mur|mur2|back)$/.test(MU.ph))murGo("home");
  else if(MU.ph==="home"&&(MU.tm<0||MU.C.distanceTo(_mv.copy(MU.pc).setY(MU.pc.y+7))<4))murGo("land");
  else if(MU.tm<0)murGo(NEXT[MU.ph]);
  /* the centre chases a target on a damped spring: a looping path over the grass, the horizon, or the trees */
  const ck=MU.ck,ph=MU.ph;let tgt=_mv,k=.45,vmax=7.5;
  if(ph==="leave"){tgt.copy(MU.D);k=.2;vmax=16}
  else if(ph==="home"||ph==="land")tgt.set(MU.pc.x+4*Math.sin(ck*.5),MU.pc.y+7,MU.pc.z+4*Math.cos(ck*.5));
  else{const a=MU.pa;tgt.set(MU.G.x+13*Math.sin(.19*ck+a),11.5+3*Math.sin(.27*ck+2*a),MU.G.z+8*Math.sin(.31*ck+3*a))}
  if(ph!=="perch"&&ph!=="away"){_mv2.subVectors(tgt,MU.C).multiplyScalar(k).addScaledVector(MU.Cv,-1.25);MU.Cv.addScaledVector(_mv2,dt);
    const v=MU.Cv.length();if(v>vmax)MU.Cv.multiplyScalar(vmax/v);MU.C.addScaledVector(MU.Cv,dt)}
  /* the cloud swells once up, and tightens over the trees before it settles; now and then it tears in two */
  const rT=ph==="take"?5:ph==="home"||ph==="land"?4.2:ph==="leave"||ph==="back"?5:5.8;U.uR.value+=(rT-U.uR.value)*Math.min(1,dt*.35);
  const sp=/^mur/.test(ph)?5*Math.pow(Math.max(0,Math.sin(ck*.083+MU.pa)),3):0;U.uSpl.value+=(sp-U.uSpl.value)*Math.min(1,dt*.5);
  U.uSd.value.set(Math.cos(ck*.05+MU.pa),.25,Math.sin(ck*.05+MU.pa));
  const hd=Math.hypot(MU.C.x,MU.C.z);U.uVis.value=ph==="leave"||ph==="back"?1-ss(70,165,hd):1;
  MU.pts.visible=ph!=="away";
  U.uT.value=ck;U.uC.value.copy(MU.C);U.uCv.value.copy(MU.Cv);
  /* near the camera the meshed birds take over from the sprites */
  const dP=_cl.distanceTo(MU.pc)-12,dn=fly?Math.min(_cl.distanceTo(MU.C)-U.uR.value*2,ph==="take"||ph==="land"?dP:1e9):dP;U.uNear.value=dn<32&&ph!=="away"?1:0;
  const sc=W.matrixWorld.getMaxScaleOnAxis(),H=Cn?Cn.domElement.height:720;U.uPx.value=De.projectionMatrix.elements[5]*H/2*sc*.2;
  /* a bird uLo px wide is within uPx/uLo of the eye along the view, and so within that over the cosine of the screen's
     half diagonal (plus the camera's drift since the last sort). A flying flock is sorted on its shape five times a
     second, on the way up or down on each bird's path between its branch and its slot (a wider margin: the swing round the
     tree is left out) */
  const pr=Cn&&Cn.getPixelRatio?Math.max(1,Cn.getPixelRatio()):1,hi=20*pr;MU.im.material.uniforms.uLo.value=MU.imL.material.uniforms.uHi.value=hi;MU.imL.material.uniforms.uSk.value=0;
  const tf=Math.tan(De.fov*Math.PI/360),cz=Math.sqrt(1+tf*tf*(1+De.aspect*De.aspect))/sc,rH=U.uPx.value/hi*cz+2,rL=U.uPx.value/U.uNpx.value*cz+2;let nH=0,nL=0,mgU=0;
  const air=/^(mur|mur2|leave|back|home)$/.test(ph);
  if(U.uNear.value>0){if(fly){const tl=air?0:ph==="land"?2:1,mg=.55*U.uR.value+(tl?5:3);MU.sT2=(MU.sT2||0)-dt;
      if(MU.srt!==2||MU.sT2<0||De.getWorldDirection(_msd).dot(MU.sdir)<.9962){murSort(mg,tl);MU.sT2=.2}mgU=mg;nH=murUpTo(rH+mg);nL=murUpTo(rL+mg)}
    else{if(MU.srt!==1||_cl.distanceTo(_mso)>1||De.getWorldDirection(_msd).dot(MU.sdir)<.9962||MU.sasp!==De.aspect*100+De.fov)murSort(0);nH=murUpTo(rH);nL=murUpTo(rL)}}
  else MU.srt=0;
  /* a phone meshes at most MUR_HM birds whole when the flock sweeps past the eye: the nearest MUR_HM in the buffers whole
     whatever their size, every other one near enough the light bird (none dropped, none drawn twice) */
  if(MOB&&nH>MUR_HM&&!MU.all){const L=MU.imL.material.uniforms;nH=MUR_HM;nL=Math.max(nL,nH);
    MU.im.material.uniforms.uLo.value=U.uNpx.value;L.uHi.value=1e9;L.uSk.value=nH}
  /* debug: every bird near enough meshed, as before the sort (QA's MU.all) */
  if(MU.all){nH=U.uNear.value>0?MU.n:0;nL=0;MU.im.material.uniforms.uLo.value=U.uNpx.value;MU.srt=0}
  MU.im.count=nH;MU.imL.count=nL;MU.im.visible=nH>0;MU.imL.visible=nL>0;
  /* dark brown, lit by the day; against a low sun the flock reads as a silhouette */
  const lf=(.22+.78*cl((LK.day||0)+.5*((LK.sunrise||0)+(LK.sunset||0)),0,1))*(1-.4*WX.ovc)*(1-.75*(LK.night||0));
  U.uCol.value.setRGB(.05*lf,.04*lf,.034*lf);
  if(Jt.fog){U.uFogC.value.copy(Jt.fog.color);U.uFn.value=Jt.fog.near;U.uFf.value=Jt.fog.far}
  if(fly&&ph!=="away"){MU.sT-=dt;if(MU.sT<0){MU.sT=.8+.7*R();if(_cl.distanceTo(MU.C)<35)murSnd("fly")}}}
UPD.push(murUpdate);
BUILD.push(async()=>{murBuild();MU.tm=15+20*MU.r()});
QX.MU=MU;QX.murSync=()=>{_cl.copy(De.position);W.worldToLocal(_cl);murUpdate(0,st.t)};
/* debug: put the flock in a phase (take, mur, leave, back, home, land, perch), flying through the takeoff first */
QX.mur=ph=>{if(ph==="perch"){murGo("perch");MU.tm=1e4;return}murGo("take");if(ph==="take")return;
  for(let i=0;i<190;i++)step(1/30);murGo(ph);if(ph!=="land")MU.tm=1e4};
