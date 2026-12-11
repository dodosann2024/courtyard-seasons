/* ---------------- grass: instanced tufts in chunks, bent by the wind and parted by the animals ----------------
   Red-oat and finger grass in tufts of curved blades. Each 8 m chunk is its own instanced mesh so the camera culls what it
   cannot see. The vertex shader bends every blade along the wind with gust fronts rolling across the plain, and pushes it
   aside round any animal walking through; the fragment shader colours it by season (green flush → gold → brown) with a
   per-tuft bias, and lights the blade tips from behind when they stand against a low sun. */
await breathe();
const grU={uT:{value:0},uWD:{value:new T.V2(1,0)},uWS:{value:.35},uGT:{value:0},uG:{value:.5},uH:{value:1},uFl:{value:0},uWet:{value:0},uTd:{value:0},uSp:{value:0},uDu:{value:0},
  uAn:{value:Array.from({length:16},()=>new T.V4(0,0,0,0))},uSunV:{value:new V3(0,1,0)},uSunC:{value:new C3(1,.8,.6)},uNt:{value:0},
  uCam:terU.uCam,uFd:{value:new T.V2(60,100)},uRA:terU.uRA,uRAb:terU.uRAb,uBG:{value:new T.V3(1.3,.22,.62)}};
QX.grU=grU;
/* the ground under the sward rolls with the same gusts and waves, so from afar the floor between the tufts moves with them */
Object.assign(terU,{uWD:grU.uWD,uWS:grU.uWS,uGT:grU.uGT,uWT:grU.uT});
const GR_VS=`
uniform float uT,uWS,uGT,uH,uFl,uSp;uniform vec2 uWD,uFd;uniform vec3 uCam,uBG;uniform vec4 uAn[16],uRAb;uniform sampler2D uRA;varying float vRA;
attribute vec2 aB;attribute float aS;varying vec2 vB;varying vec3 vIC;varying float vS,vSw,vWv,vGu;
${GLSL_NOISE}${SWEEP_GLSL}`;
/* the wind and the animals' push, in island metres, applied in the tuft's own frame (its rotation is a yaw, its scale uniform) */
const GR_BEND=`
  vec3 ip=instanceMatrix[3].xyz;mat3 IR=mat3(instanceMatrix);float s2=dot(IR[0],IR[0]);
  float h=aB.x;vB=aB;vIC=instanceColor;vS=aS;
  vRA=1.;if(uRAb.z>0.){vec2 rq=(instanceMatrix[3].xz-uRAb.xy)/uRAb.zw;if(rq.x>0.&&rq.y>0.&&rq.x<1.&&rq.y<1.)vRA=texture2D(uRA,rq).r;}
  /* the under-sward (instance colour z lifted by 2) thins out over the far side of whatever the camera looks at: a tuft whose
     colour z is past the share kept at its distance shrinks away (grassLod stops drawing those wholly gone) */
  float ul=step(1.5,vIC.z),fo=1.,cf=0.;vIC.z-=2.*ul;
  /* far cards: most of the under-sward goes between 18 and 40 m, and the stands left widen to cover the floor it covered */
  #ifdef USE_MAP
  cf=smoothstep(18.,40.,distance(ip,uCam));
  #endif
  if(ul>0.){float keep=min(1.-.75*smoothstep(uFd.x,uFd.y,distance(ip,uCam)),1.-.85*cf);fo=1.-smoothstep(keep-.12,keep,vIC.z);}
  else transformed.xz*=1.+.3*cf;
  float hh=h*h;
  float gust=dn2(ip.xz*.09-uWD*uGT*.9)*1.25+dn2(ip.xz*.31+uWD*uGT*.4)*.35;
  float sway=sin(uT*(1.6+1.4*uWS)+dot(ip.xz,uWD)*.7+aB.y*6.28)*(.25+.35*uWS);
  /* waves rolling down the wind across the whole plain, some 15 m apart: the blades they bow show their paler sides */
  vec2 wd=normalize(uWD+vec2(1e-4,0.));float wv=smoothstep(.15,1.,sin(dot(ip.xz,wd)*.42-uT*1.9+2.2*dn2(ip.xz*.05)));vWv=wv;vSw=sweep(ip.xz);
  vGu=gust*(.45+.75*min(uWS,1.));
  /* farther off the same bending is a few pixels, so the stands there bow further to stay visibly on the move */
  float dc=distance(ip,uCam),bf=1.+.6*smoothstep(4.,14.,dc)+.9*smoothstep(14.,45.,dc);
  float b=(.08+.7*uWS*gust+.12*sway+(.12+.22*uWS)*wv)*hh*bf;
  vec3 off=vec3(uWD.x*b,0.,uWD.y*b);
  off.x+=sin(uT*2.3+aB.y*17.)*.025*hh*(.3+uWS);off.z+=cos(uT*2.1+aB.y*11.)*.025*hh*(.3+uWS);
  off*=.35+.65*sqrt(s2);
  for(int i=0;i<16;i++){vec4 a=uAn[i];if(a.z<=0.)continue;vec2 d=ip.xz-a.xy;float L=length(d);float k=a.w*(1.-smoothstep(a.z*.55,a.z,L));
    if(k>0.){vec2 n=L>1e-3?d/L:vec2(1.,0.);off.xz+=n*k*hh*.9;off.y-=k*h*.35;}}
  float lo=length(off.xz);off.y-=lo*lo*.35;
  transformed*=vec3(1.,mix(.55,1.,uH),1.);
  transformed+=transpose(IR)*off/s2;transformed*=fo;
  /* the late dry season grazes a share of the tufts down to nothing */
  transformed*=1.-smoothstep(-.04,0.,uSp-fract(vIC.x*13.7+vIC.y*7.1));`;
/* far tufts are two crossed cards carrying a painted clump of blades: a fortieth of the triangles, and from the orbit
   camera the field reads denser than the blades it stands in for. The clump is full: a skirt of short blades packed along
   the foot (no floor shows through it), the tall ones over it, darker toward the back so it has depth */
const bladeTex=(()=>{const W=256,H=256,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),r=lcg(31);x.clearRect(0,0,W,H);
  for(let b=0;b<150;b++){const sk=b<70,bx=W*(.02+.96*r()),h=H*(sk?.16+.3*r():.42+.56*r()),ln=(r()-.5)*W*(sk?.2:.32),w=(sk?2.6:2.6)+(sk?2.4:2.8)*r(),v=Math.floor((sk?115:140)+(sk?70:115)*r());
    const g=x.createLinearGradient(0,H,0,H-h);g.addColorStop(0,`rgba(${v*.78|0},${v*.78|0},${v*.78|0},1)`);g.addColorStop(.5,`rgba(${v*.88|0},${v*.88|0},${v*.88|0},1)`);g.addColorStop(1,`rgba(${v},${v},${v},1)`);
    x.fillStyle=g;x.beginPath();x.moveTo(bx-w,H);x.quadraticCurveTo(bx-w*.6+ln*.35,H-h*.55,bx+ln,H-h);x.quadraticCurveTo(bx+w*.6+ln*.35,H-h*.55,bx+w,H);x.fill()}
  const t=new T.CTex(c);t.anisotropy=MOB?2:4;t.needsUpdate=true;return t})();
const grM=new T.LAM({color:0xffffff,side:2}),grCM=new T.LAM({color:0xffffff,map:bladeTex,alphaTest:.42,side:2});
const grShader=sh=>{Object.assign(sh.uniforms,grU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+GR_VS)
    .replace("#include <begin_vertex>","#include <begin_vertex>\n"+GR_BEND)
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\n#ifdef USE_MAP\nobjectNormal=vec3(0.,1.,0.);\n#else\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),uBG.z));\n#endif");
  /* both faces of a blade are lit as the sky-facing side: a flipped back face would read as a black speck */
  sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);").replace("#include <common>","#include <common>\nuniform float uG,uWet,uNt,uTd,uDu;uniform vec3 uSunV,uSunC,uBG;varying vec2 vB;varying vec3 vIC;varying float vRA,vS,vSw,vWv,vGu;")
    .replace("#include <map_fragment>","#include <map_fragment>\nfloat tK=diffuseColor.g;").replace("#include <color_fragment>",`#include <color_fragment>
      /* olive to soft green savanna, the broad sweeps of straw and gold only accents on it; the season sets the balance:
         fresh green in the long rains, olive with gold tips as the dry season comes on, straw and gold by its end */
      float g=clamp(-.06+1.08*uG-(vSw-.5)*.85+(vIC.x-.5)*.12,0.,1.),br=.35*(1.-smoothstep(0.,.12,uG+(vIC.x-.5)*.1)),fr=smoothstep(.8,1.,uG);
      vec3 gB=mix(vec3(.034,.062,.017),vec3(.028,.07,.012),fr),gT=mix(vec3(.135,.215,.062),vec3(.115,.25,.045),fr),yB=vec3(.15,.1,.03),
        yT=mix(vec3(.6,.45,.17),vec3(.66,.55,.29),.6*uDu),bB=vec3(.075,.05,.025),bT=vec3(.27,.19,.09);
      vec3 base=mix(mix(yB,gB,g),bB,br),tip=mix(mix(yT,gT,g),bT,br);
      tip=mix(tip,yT*1.05,uTd*smoothstep(.35,.95,vB.x)*(.55+.45*vIC.y));
      tip=mix(tip,tip*vec3(1.1,.95,.8),vIC.y*.5)*(1.+.28*smoothstep(.7,1.,vB.x))*(1.+.14*vWv);
      #ifdef USE_MAP
      /* a card across a few pixels: its dark foot, the tuft-to-tuft spread and the blades' own light and dark only sparkle
         there as dark grain, so far off they ease toward their mean and the sward reads as one even pile */
      float df=smoothstep(22.,70.,length(vViewPosition));
      vec3 c=mix(base,tip,mix(smoothstep(.0,.9,vB.x),.3+.55*vB.x,df))*mix(.9+.2*vIC.z,1.,.65*df);
      c*=mix(tK,.58,.5*df)*2.1;
      #else
      vec3 c=mix(base,tip,smoothstep(.0,.9,vB.x))*(.9+.2*vIC.z);
      /* a blade up close: the paler midrib, fine veins along it, the edges a shade darker */
      {float a=abs(vS);c*=(.9+.18*smoothstep(.35,0.,a))*(1.-.1*smoothstep(.6,1.,a))*(1.+.05*sin(vS*19.));}
      c*=uBG.x;
      #endif
      c*=(1.-.3*uWet)*mix(vRA,sqrt(vRA),vB.x);
      /* a gust or a wave bowing the sward turns the blades' paler, sheened backs to the eye, and the lulls between stay
         darker: from the middle distance on that light running over the field is how the wind is seen */
      {float wf=smoothstep(3.,25.,length(vViewPosition)),wb=.55*vWv+.45*smoothstep(.35,1.3,vGu)-.32,lu=dot(c,vec3(.3,.59,.11));
       c=mix(c,mix(c,vec3(lu)*vec3(1.08,1.06,.96),.35)*1.06,clamp(wb,0.,1.)*(.2+.45*wf));c*=1.+wb*mix(.04,.19,wf)*(.5+.5*vB.x);}
      diffuseColor.rgb=c;`)
    .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {vec3 vd=normalize(-vViewPosition);float bk=pow(max(dot(vd,uSunV),0.),5.);
       #ifdef USE_MAP
       totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*bk*vB.x*vB.x*.45+.22*vRA)*(1.-uNt);
       #else
       totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*bk*vB.x*vB.x*mix(1.1,.45,smoothstep(6.,15.,length(vViewPosition)))+uBG.y*vRA)*(1.-uNt);
       #endif
       }`)};
grM.onBeforeCompile=grShader;grCM.onBeforeCompile=grShader;withSoft(grM,"serGrassS");withSoft(grCM,"serGrassCS");coverage(grCM,256);
/* one tuft: n curved, tapering blades round a small base; the phone has about a third as many blades near, so its are wider
   and the floor does not show between them */
function tuftGeo(n,seg,seed,wide){const r=lcg(seed),P=[],B=[],I=[],S=[],X=[];wide=wide||1;
  for(let b=0;b<n;b++){const a=r()*TAU,rad=(.04+.14*Math.sqrt(r()))*wide,bx=Math.cos(a)*rad,bz=Math.sin(a)*rad,la=a+(r()-.5)*.8,lean=.18+.42*r(),h=.55+.45*r(),w=(.016+.012*r())*(MOB?1.65:1),ph=r();
    const dx=Math.cos(la),dz=Math.sin(la),tx=-dz,tz=dx,o=P.length/3;
    for(let i=0;i<=seg;i++){const t=i/seg,x=bx+dx*lean*t*t*h,y=t*h*(1-.25*lean*t),z=bz+dz*lean*t*t*h,ww=w*(1-t*.92);
      if(i<seg){P.push(x-tx*ww,y,z-tz*ww,x+tx*ww,y,z+tz*ww);B.push(t,ph,t,ph)}else{P.push(x,y,z);B.push(t,ph)}}
    for(let i=0;i<seg-1;i++){const a0=o+i*2;I.push(a0,a0+1,a0+2,a0+1,a0+3,a0+2)}
    const l=o+(seg-1)*2;I.push(l,l+1,l+2);for(let i=0;i<seg;i++)S.push(-1,1);S.push(0);X.push(...Array(seg*2+1).fill([tx,tz]))}
  const g=geoFrom(P,null,null,I,{aB:{a:B,n:2},aS:{a:S,n:1}});
  /* each blade is folded along its midrib: its two halves face a little away from each other, so they take the light apart */
  const N=g.attributes.normal;for(let i=0;i<N.count;i++){const sd=S[i],[tx,tz]=X[i];_v.fromBufferAttribute(N,i);if(_v.y<0)_v.negate();_v.x+=sd*tx*.55;_v.z+=sd*tz*.55;_v.normalize();N.setXYZ(i,_v.x,_v.y,_v.z)}
  return g}
/* two crossed cards, one quad each; aB carries the height up the card and a phase, as on the blades */
function cardGeo(){const P=[],B=[],U=[],I=[];for(let q=0;q<2;q++){const a=q/2*Math.PI+.3,dx=Math.cos(a)*.46,dz=Math.sin(a)*.46,o=P.length/3;
    P.push(-dx,0,-dz,dx,0,dz,-dx*1.15,.95,-dz*1.15,dx*1.15,.95,dz*1.15);B.push(0,q*.5,0,q*.5,1,q*.5,1,q*.5);U.push(0,0,1,0,0,1,1,1);I.push(o,o+1,o+3,o,o+3,o+2)}
  const g=geoFrom(P,null,null,I,{aB:{a:B,n:2},uv:{a:U,n:2}});return g}
const GRASS={chunks:[],n:0,tall:[]};
let IBA=null;
(function buildGrass(){
  const sp=MOB?.46:.3,geo=tuftGeo(MOB?7:11,MOB?3:4,11,1.3);GRASS.geo=[tuftGeo(MOB?10:16,MOB?3:4,17,1.4),geo,cardGeo(),MOB?null:tuftGeo(11,3,11,1.3)];const CH=8,buckets=new Map(),M=new T.M4(),q=new Q4(),s=new V3(),p=new V3();
  /* one tuft near (gx,gz), drawing on R; under: the short sward between the stands, lifted by 2 in colour z (GR_BEND) */
  const tuft=(gx,gz,R,under)=>{
    const x=gx+(R()-.5)*sp*.95,z=gz+(R()-.5)*sp*.95;
    if(!inIsland(x,z,.25))return;
    const pd=pondD(x,z),kp=kopF(x,z);if(pd<.35||inBould(x,z,-.18))return;
    if(TREE_EXCL.some(([cx,cz,r])=>(x-cx)**2+(z-cz)**2<r*r))return;
    /* tall red-oat stands, grazed short round the water, thinner and shorter on the kopje's grus */
    const patch=fbm2(x*.11+4,z*.11+9,3),lawn=Math.max(1-ss(.4,2.8,pd),.4*ss(.35,.95,kp));
    if(kp>.3&&R()<.28)return;if(pd<1.6&&R()<.35)return;
    /* the game trails: trodden bare down the middle, the grass either side grazed short and pressed flat */
    const tr=GM.at(x,z,0),bp=GM2.at(x,z,0),bn=GM2.at(x,z,1);if(R()<tr*.8||R()<GM.at(x,z,2)*.96||R()<bp*.72||R()<bn*.97||R()<GM2.at(x,z,2)*.98)return;
    /* the open plain stands thigh-deep on a lion in an even canopy (blades to .65–1 m, the odd stand taller), grazed down by the water */
    let h=mix(1.12,1.42,ss(.3,.7,patch))*(R()<.14?1.25:1)*mix(1,.5,lawn)*(.8+.4*R())*(1-.4*ss(.05,.5,tr))*(1-.45*bp)*(1-.7*bn);
    if(islandF(x,z)>.97)h*=.75;if(under)h*=.62+.2*R();
    const k=Math.floor((x+28)/CH)+":"+Math.floor((z+24)/CH);let L=buckets.get(k);if(!L)buckets.set(k,L=[]);
    L.push([x,gH(x,z)-.02,z,R()*TAU,h,R(),patch>.55?R():R()*.3,R()+(under?2:0)]);if(!under&&h>1.2&&patch>.55&&tr<.05)GRASS.tall.push([x,z,h])};
  for(let gz=-21;gz<21;gz+=sp)for(let gx=-26;gx<26;gx+=sp)tuft(gx,gz,rnd,false);
  {const R=lcg(5150);for(let gz=-21+sp/2;gz<21;gz+=sp)for(let gx=-26+sp/2;gx<26;gx+=sp)if(R()<(MOB?.72:.8))tuft(gx,gz,R,true)}
  for(const L of buckets.values()){L.sort((a,b)=>a[7]<2&&b[7]<2?0:a[7]-b[7]);const im=new T.IM(geo,grM,L.length);let cx=0,cz=0;
    const n0=L.findIndex(t=>t[7]>=2);im.userData.n0=n0<0?L.length:n0;im.userData.sel=Float32Array.from(L.slice(im.userData.n0),t=>t[7]-2);
    L.forEach((t,i)=>{p.set(t[0],t[1],t[2]);q.setFromAxisAngle(_yAx,t[3]);s.setScalar(t[4]);M.compose(p,q,s);im.setMatrixAt(i,M);im.setColorAt(i,_c1.setRGB(t[5],t[6],t[7]));cx+=t[0];cz+=t[2]});
    im.userData.c=[cx/L.length,cz/L.length];im.userData.lv=1;
    if(!IBA)IBA=im.instanceMatrix.constructor;
    im.computeBoundingSphere&&im.computeBoundingSphere();
    if(!im.boundingSphere){}
    im.receiveShadow=true;im.castShadow=false;im.userData.L5=1;W.add(im);GRASS.chunks.push(im);GRASS.n+=L.length}})();
/* red-oat grass (Themeda triandra) in seed: out of the tallest stands, a few thin culms rise past the leaves and arch over, each
   hung with loose clusters of spikelets on hair-fine stalks, rust-red and bronze, green-tinged while the rains are fresh */
(function seedHeads(){const P=[],C=[],B=[],I=[],cs=sC(.66,.6,.4),ch=sC(.64,.42,.24),ch2=sC(.74,.54,.32),r=lcg(1313);
  const quad=(a,b,w,tp,c0,c1,b0,b1)=>{const o=P.length/3,dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),tx=l>1e-4?-dz/l*w:w,tz=l>1e-4?dx/l*w:0;
    P.push(a[0]-tx,a[1],a[2]-tz,a[0]+tx,a[1],a[2]+tz,b[0]-tx*tp,b[1],b[2]-tz*tp,b[0]+tx*tp,b[1],b[2]+tz*tp);
    for(const c of[c0,c0,c1,c1])C.push(c.r,c.g,c.b);B.push(b0,0,b0,0,b1,0,b1,0);I.push(o,o+1,o+3,o,o+3,o+2)};
  for(let k=0;k<3;k++){const a=k/3*TAU+r()*.8,H=1.6+.35*r(),lean=.32+.2*r(),dx=Math.cos(a),dz=Math.sin(a),pts=[];
    for(let i=0;i<=3;i++){const t=i/3,arc=t*t;pts.push([dx*(lean*arc*H+.03*k),H*(t-.3*t*t*t),dz*(lean*arc*H+.03*k),t])}
    for(let i=0;i<3;i++)quad(pts[i],pts[i+1],.004,.7,cs,cs,pts[i][3],pts[i+1][3]);
    /* the spikelet clusters: short tapering tufts hung on hair-fine stalks along the outer arch, nodding off it */
    for(let j=0;j<4;j++){const u=.5+.5*j/3,s0=Math.min(2,Math.floor(u*3)),f=u*3-s0,A=pts[s0],Bp=pts[s0+1],t=u;
      const hx=A[0]+(Bp[0]-A[0])*f,hy=A[1]+(Bp[1]-A[1])*f,hz=A[2]+(Bp[2]-A[2])*f,ha=a+(j&1?1:-1)*(.6+.5*r()),L=.06+.035*r();
      quad([hx,hy,hz],[hx+Math.cos(ha)*L*.45,hy-L,hz+Math.sin(ha)*L*.45],.0075,.3,j&1?ch2:ch,ch,t,t)}}
  const g=geoFrom(P,null,C,I,{aB:{a:B,n:2}});
  const m=new T.LAM({vertexColors:true,side:2});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uT:grU.uT,uWD:grU.uWD,uWS:grU.uWS,uG:grU.uG});
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uT,uWS,uG;uniform vec2 uWD;attribute vec2 aB;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vec3 ip=instanceMatrix[3].xyz;float b=aB.x*aB.x*(.07+.2*uWS)*(1.1+sin(uT*(1.5+uWS)+ip.x*1.1+ip.z*.7));transformed.x+=uWD.x*b;transformed.z+=uWD.y*b;transformed.y-=b*b*.4;`)
      .replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,1.15,.5),.6*smoothstep(.55,.9,uG));")
      .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.7));")};
  withSoft(m,"serSeedS");
  const T2=GRASS.tall,n=Math.min(T2.length,MOB?45:90),im=new T.IM(g,m,n),M=new T.M4(),q=new Q4(),sc=new V3();
  for(let i=0;i<n;i++){const[x,z,h]=T2[Math.floor(i/n*T2.length+r()*T2.length/n)%T2.length];q.setFromAxisAngle(_yAx,r()*TAU);sc.setScalar(h*.72*(.95+.3*r()));
    M.compose(_v.set(x,gH(x,z)-.02,z),q,sc);im.setMatrixAt(i,M);const v=.85+.3*r();im.setColorAt(i,_c1.setRGB(v,v*(.9+.15*r()),v))}
  im.receiveShadow=true;im.userData.L5=1;W.add(im);GRASS.seed=im})();
/* wildflowers of the rains: daisy-like heads on a thin stem with a leaf, seven cupped petals round a domed centre (golden in
   the white and violet ones, dark in the yellow and orange), out in the short rains, gone in the dry season */
const flU={uFl:grU.uFl,uT:grU.uT,uWD:grU.uWD,uWS:grU.uWS};
(function buildFlowers(){const NP=7,H=.3;
  const pos=[-.004,0,0,.004,0,0,-.003,H,0,.003,H,0],bb=[0,0,0,0,.9,0,.9,0],al=[0,0,1,1],ix=[0,1,2,1,3,2];
  {const o=pos.length/3;pos.push(0,.08,0,.004,.09,.004,.07,.15,.03,.06,.17,-.005);bb.push(.1,0,.1,0,.4,0,.4,0);al.push(0,0,1,1);ix.push(o,o+1,o+2,o,o+2,o+3)}
  const c0=pos.length/3;pos.push(0,H+.012,0);bb.push(1,.5);al.push(0);
  for(let i=0;i<6;i++){const a=i/6*TAU;pos.push(Math.cos(a)*.014,H+.004,Math.sin(a)*.014);bb.push(1,.5);al.push(1)}
  for(let i=0;i<6;i++)ix.push(c0,c0+1+(i+1)%6,c0+1+i);
  for(let i=0;i<NP;i++){const a=i/NP*TAU,ca=Math.cos(a),sa=Math.sin(a),w=.011,o=pos.length/3;
    pos.push(ca*.012-sa*w*.6,H+.002,sa*.012+ca*w*.6,ca*.012+sa*w*.6,H+.002,sa*.012-ca*w*.6,ca*.062-sa*w,H+.014,sa*.062+ca*w,ca*.062+sa*w,H+.014,sa*.062-ca*w);
    bb.push(1,1,1,1,1,1,1,1);al.push(0,0,1,1);ix.push(o,o+1,o+3,o,o+3,o+2)}
  const fg=geoFrom(pos,null,null,ix,{aB:{a:bb,n:2},aP:{a:al,n:1}});
  const pts=[],cols=[sC(.98,.86,.2),sC(.97,.95,.9),sC(.62,.38,.82),sC(.95,.55,.18),sC(.9,.3,.35)];
  for(let i=0;i<(MOB?220:650)*2.8;i++){const x=rr(-23,23),z=rr(-18,18);if(!inIsland(x,z,1.2)||pondD(x,z)<.6||kopF(x,z)>.4||GM2.at(x,z,1)>.5)continue;
    if(fbm2(x*.25+2,z*.25+7,2)<.48)continue;pts.push([x,z])}
  const m=new T.LAM({color:0xffffff,side:2});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,flU);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uFl,uT,uWS;uniform vec2 uWD;attribute vec2 aB;attribute float aP;varying vec2 vB;varying float vP;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vB=aB;vP=aP;vec3 ip=instanceMatrix[3].xyz;float sel=fract(sin(dot(ip.xz,vec2(12.9,78.2)))*43758.5);
        float on=smoothstep(sel-.08,sel+.02,uFl);transformed*=on;
        float b=aB.x*(.05+.12*uWS)*(1.+sin(uT*2.+ip.x));transformed.x+=uWD.x*b*on;transformed.z+=uWD.y*b*on;`);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vB;varying float vP;")
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(vB.y<.25)diffuseColor.rgb=vec3(.05,.12,.02)*(.8+.4*vP);
        else if(vB.y<.75){vec3 pc=diffuseColor.rgb;diffuseColor.rgb=(pc.b>.35?vec3(.85,.55,.06):vec3(.16,.07,.025))*(.7+.5*vP);}
        else diffuseColor.rgb*=.62+.45*vP;`)};
  m.customProgramCacheKey=()=>"serFlower";
  const im=new T.IM(fg,m,pts.length),M=new T.M4(),q=new Q4(),s=new V3();
  pts.forEach(([x,z],i)=>{q.setFromAxisAngle(_yAx,rnd()*TAU);s.setScalar(rr(.75,1.25));M.compose(_v.set(x,gH(x,z)-.01,z),q,s);im.setMatrixAt(i,M);const c=pick(cols);im.setColorAt(i,c)});
  im.userData.L5=1;W.add(im);GRASS.fl=im})();
/* each chunk picks blades or cards by how far it is from the camera (with a metre of slack so a chunk does not flicker
   between the two); a chunk of blades splits them by each tuft's own distance (grassCull) */
function grassLod(){const g=GRASS.geo,fd=grU.uFd.value;for(const im of GRASS.chunks){const c=im.userData.c,d=Math.hypot(c[0]-_cl.x,c[1]-_cl.z,_cl.y),lv=im.userData.lv;
    /* the under-sward, sorted by colour z, drawn as far as the nearest tuft of the chunk (5.7 m in) still keeps it */
    /* in steps of a fortieth, rounded up, so that a near chunk culled to the view (below) is not culled again for a count
       that drifts each frame the eye moves */
    const S=im.userData.sel,k=Math.ceil((Math.min(1-.75*ss(fd.x,fd.y,d-5.7),lv===2?1-.85*ss(18,40,d-5.7):1)+.01)*40)/40;let a=0,b=S.length;while(a<b){const m=(a+b)>>1;if(S[m]<k)a=m+1;else b=m}im.count=im.userData.n0+a;
    const want=QX.grLv||(d<(lv===2?14.5:15.5)?1:2);
    if(want!==lv){im.userData.lv=want;im.geometry=want===2?g[2]:g[0];im.material=want===2?grCM:grM}}
  grassCull()}
/* a near chunk's blades are most of the frame's triangles, and an 8 m chunk reaches well outside a close view: the tufts of
   the near chunks that lie in the view (grown by a margin of a few degrees and some tens of centimetres, so a turn or a
   step does not show the edge before the next pass) are packed to the front of its buffers and only those drawn. Those
   within GR_R0 of the eye stay in the chunk with the dense tuft, the rest go to a twin drawing the plain one, so the dense
   blades ring the camera instead of filling whole chunks; past GR_R1 a second twin draws the plain tuft's blades (the same
   ones, same seed) in a segment less (desktop; the phone's already have three). Done again once the camera has turned 3
   degrees or moved 30 cm; a chunk going back to cards gets its full buffers back */
const GR_R0=7,GR_R1=10.5;
function grTwin(im,g){const n=im.instanceMatrix.count,t=new T.IM(g,grM,n);t.instanceColor=new IBA(new Float32Array(n*3),3);t.count=0;
  t.boundingSphere=im.boundingSphere?im.boundingSphere.clone():null;if(!t.boundingSphere)t.frustumCulled=false;
  t.receiveShadow=true;t.castShadow=false;t.userData.L5=1;t.layers.mask=im.layers.mask;im.add(t);return t}
const _gP=new Float32Array(24),_gM=new T.M4(),_gQ=new V3(),_gD=new V3(),GCV={p:new V3(1e9,0,0),d:new V3(),e0:0,e5:0};
function grassCull(){De.updateMatrixWorld();De.getWorldDirection(_gD);const e=De.projectionMatrix.elements;
  const re=GCV.p.distanceTo(_cl)>.3||GCV.d.dot(_gD)<.9986||GCV.e0!==e[0]||GCV.e5!==e[5];
  if(re){GCV.p.copy(_cl);GCV.d.copy(_gD);GCV.e0=e[0];GCV.e5=e[5];
    /* the view's six planes in island metres, from the rows of the projection times view times island matrix */
    const m=_gM.multiplyMatrices(De.projectionMatrix,De.matrixWorldInverse).multiply(W.matrixWorld).elements;
    for(let j=0;j<6;j++){const r=j>>1,s=j&1?-1:1,a=m[3]+s*m[r],b=m[7]+s*m[4+r],c=m[11]+s*m[8+r],d=m[15]+s*m[12+r],l=Math.hypot(a,b,c)||1;_gP.set([a/l,b/l,c/l,d/l],j*4)}}
  const P=_gP;
  for(const im of GRASS.chunks){const u=im.userData,IM=im.instanceMatrix,IC=im.instanceColor;
    if(u.lv===2){if(u.cul){IM.array.set(u.M0);IC.array.set(u.C0);grUp(IM,u.M0.length);grUp(IC,u.C0.length);u.cul=0;for(const t of u.tw)t.visible=false}continue}
    const n=im.count;if(u.cul&&!re&&u.cn===n){im.count=u.ck;continue}
    if(!u.M0){u.M0=IM.array.slice();u.C0=IC.array.slice()}
    const G=GRASS.geo;if(!u.tw)u.tw=G[3]?[grTwin(im,G[1]),grTwin(im,G[3])]:[grTwin(im,G[1])];if(im.geometry!==G[0])im.geometry=G[0];
    const M0=u.M0,C0=u.C0,B=[im,...u.tw],K=[0,0,0],R1=u.tw.length>1?GR_R1:1e9;
    for(let i=0;i<n;i++){const o=i*16,s=Math.hypot(M0[o],M0[o+2]);_gQ.set(M0[o+12],M0[o+13]+.5*s,M0[o+14]);const dc=_gQ.distanceTo(_cl),r=1.1*s+.6+.09*dc;
      let ok=true;for(let j=0;j<24;j+=4)if(P[j]*_gQ.x+P[j+1]*_gQ.y+P[j+2]*_gQ.z+P[j+3]<-r){ok=false;break}
      if(!ok||grHid(M0[o+12],M0[o+13]+1.45*s,M0[o+14]))continue;
      const b=dc<GR_R0?0:dc<R1?1:2,t=B[b],k=K[b]++;t.instanceMatrix.array.set(M0.subarray(o,o+16),k*16);t.instanceColor.array.set(C0.subarray(i*3,i*3+3),k*3)}
    u.cul=1;u.cn=n;u.ck=K[0];
    B.forEach((t,b)=>{t.count=K[b];if(b)t.visible=K[b]>0;grUp(t.instanceMatrix,K[b]*16);grUp(t.instanceColor,K[b]*3)})}}
/* a tuft whose tip the eye cannot see past the stone or a rise of the ground is not drawn either (the slab the lion lies on
   hides a near swath of the densest blades). The ground and the stone out to GR_OL from the eye are read once per eye
   position, along bearings a degree apart as a cull pass first asks for them, into a horizon: per bearing and step out
   (GR_OS, from .4 m), the steepest slope from the eye up to the ground so far, and where the stone stands over the line
   (all four rock cells around a step over it) the slopes it spans. A tuft is then one look-up on its bearing instead of a
   march of its own (a moving view re-culls every frame, and the marches were most of its time) */
const GR_OS=MOB?.25:.15,GR_OL=MOB?6:9,GR_NA=360,GR_NS=Math.floor((GR_OL-.4)/GR_OS)+1;
const grB=v=>v<1e9?v:-1e9;
const grHz={x:NaN,y:0,z:0,v:1,st:new Int32Array(GR_NA),nk:new Int16Array(GR_NA),g:new Float32Array(GR_NA*GR_NS),lo:new Float32Array(GR_NA*GR_NS),hi:new Float32Array(GR_NA*GR_NS),r0:new Int16Array(GR_NA),r1:new Int16Array(GR_NA)};
/* a bearing's horizon is read out only as far as a tuft on it has asked for so far */
function grBin(n,km){const H=grHz,cx=H.x,cy=H.y,cz=H.z,a=(n+.5)/GR_NA*TAU-Math.PI,ux=Math.cos(a),uz=Math.sin(a),o=n*GR_NS,{x0,z0,d,nx,nz,a:A,b:B}=RK;
  if(H.st[n]!==H.v){H.st[n]=H.v;H.nk[n]=0;H.r0[n]=-1;H.r1[n]=-1}
  let k=H.nk[n],g=k?H.g[o+k-1]:-1e9,r0=H.r0[n],r1=H.r1[n];
  for(;k<=km;k++){const h=.4+k*GR_OS,px=cx+ux*h,pz=cz+uz*h;g=Math.max(g,(gH(px,pz)-.06-cy)/h);H.g[o+k]=g;H.lo[o+k]=1;H.hi[o+k]=-1;
    const fx=(px-x0)/d,fz=(pz-z0)/d;if(fx<0||fz<0||fx>=nx-1||fz>=nz-1)continue;const q=(fz|0)*nx+(fx|0),q2=q+nx;
    const t=Math.min(A[q],A[q+1],A[q2],A[q2+1])-.04,b=Math.max(grB(B[q]),grB(B[q+1]),grB(B[q2]),grB(B[q2+1]))+.04;
    if(t>b&&t>-90){H.lo[o+k]=(b-cy)/h;H.hi[o+k]=(t-cy)/h;if(r0<0)r0=k;r1=k}}
  H.nk[n]=k;H.r0[n]=r0;H.r1[n]=r1}
function grHid(x,y,z){const H=grHz;if(H.x!==_cl.x||H.y!==_cl.y||H.z!==_cl.z){H.x=_cl.x;H.y=_cl.y;H.z=_cl.z;H.v++}
  const dx=x-H.x,dy=y-H.y,dz=z-H.z,hd=Math.hypot(dx,dz),L=Math.hypot(hd,dy),e=Math.min(L-.5,GR_OL);if(e<.6||hd<.5)return false;
  const km=Math.min(GR_NS-1,Math.floor((e*hd/L-.4)/GR_OS));if(km<0)return false;
  let n=Math.floor((Math.atan2(dz,dx)+Math.PI)/TAU*GR_NA);if(n>=GR_NA)n=GR_NA-1;if(H.st[n]!==H.v||H.nk[n]<=km)grBin(n,km);
  const s=dy/hd,o=n*GR_NS;if(s<H.g[o+km])return true;
  const r0=H.r0[n];if(r0<0||r0>km)return false;for(let k=r0,k1=Math.min(km,H.r1[n]);k<=k1;k++)if(s>H.lo[o+k]&&s<H.hi[o+k])return true;
  return false}
function grUp(a,n){if(a.addUpdateRange){a.clearUpdateRanges();a.addUpdateRange(0,Math.max(n,1))}else if(a.updateRange){a.updateRange.offset=0;a.updateRange.count=Math.max(n,1)}a.needsUpdate=true}
UPD.push((dt,t)=>{grU.uCam.value.copy(_cl);{const d=_cl.length();grU.uFd.value.set(Math.max(14,d*.85),Math.max(24,d*1.35))}grassLod();grU.uT.value=t;grU.uWD.value.set(WIND.x,WIND.z);grU.uWS.value=cl(WIND.d,0,1.2);grU.uGT.value=WIND.gt;grU.uG.value=SEA.gE;grU.uH.value=SEA.h;grU.uFl.value=SEA.fl*(1-.5*WX.rain);grU.uTd.value=SEA.td*(1-.6*WX.wet);grU.uSp.value=SEA.sp;grU.uDu.value=SEA.du;grU.uWet.value=WX.wet*.6;grU.uNt.value=st.night;
  if(st.lightDir){_v2.copy(st.lightDir).transformDirection(De.matrixWorldInverse);grU.uSunV.value.copy(_v2)}
  if(pi)grU.uSunC.value.copy(pi.color).multiplyScalar(Math.min(pi.intensity,3.2)*(1-.8*WX.ovc))});
