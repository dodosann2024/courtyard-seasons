/* ---------------- land: rim, pond, kopje, the ground's height field ---------------- */
await breathe();
const AX=24,AZ=19;
/* the island's edge: an ellipse broken into bays and headlands, never a regular disc */
const RIM=new Float32Array(512);
for(let i=0;i<512;i++){const a=i/512*TAU,c=Math.cos(a),s=Math.sin(a),re=1/Math.sqrt(c*c/(AX*AX)+s*s/(AZ*AZ));
  const n=.075*Math.sin(3*a+1.3)+.045*Math.sin(5*a+.2)+.03*Math.sin(9*a+2.4)+.09*(fbm2(c*2.2+5,s*2.2+3,4)-.5);RIM[i]=re*(1+n)}
const rimR=a=>{let u=(a/TAU)%1;if(u<0)u+=1;const f=u*512,i=Math.floor(f),t=f-i;return RIM[i&511]*(1-t)+RIM[(i+1)&511]*t};
const islandF=(x,z)=>Math.hypot(x,z)/rimR(Math.atan2(z,x));
/* the pond: centre front, a lobed outline */
const POND={x:1.2,z:5.6,rx:6.4,rz:4.1,wWet:-.1,wDry:-.46,wy:-.1};
const pondD=(x,z)=>{const dx=(x-POND.x)/POND.rx,dz=(z-POND.z)/POND.rz,a=Math.atan2(dz,dx),r=Math.hypot(dx,dz);
  const rb=1+.13*Math.sin(2*a+.7)+.08*Math.sin(3*a+2.1)+.05*Math.sin(5*a+.4);return(r-rb)*Math.min(POND.rx,POND.rz)*.92};
/* the kopje is a pride rock (15-layout.js, 32-flora.js): one long slab of bedded rock leaving the ground on the east and rising
   west over the plain toward the pond, its tip out over the grass. PR is its frame: the root where the slab leaves the ground,
   its heading d (to the pond) and n across it (toward the default view); prW gives the island x,z of a point s along, u across */
const PR={x:18.5,z:.15,dx:-.966,dz:.259};PR.nx=PR.dz;PR.nz=-PR.dx;
/* the rock stands only a little over the grass: every piece is drawn at PRV of its height, PRL of its length and PRB of its
   breadth (a little broader than the rest, so a lion still lies on the tops) */
const PRV=.4,PRL=.5,PRB=.72;
const prW=(s,u)=>[PR.x+PR.dx*s+PR.nx*u,PR.z+PR.dz*s+PR.nz*u];
/* kopF is its skirt: the low swell the back of the rock sits in and the coarse grit weathered off it, thinning the grass */
const KOP=(([x,z])=>({x,z}))(prW(2.4*PRL,.3*PRB));
const kopF=(x,z)=>ss(.35,.9,G2(x,z,KOP.x,KOP.z,3.3*PRL,2.3*PRL)+.5*G2(x,z,...prW(6.4*PRL,-.4*PRB),1.6*PRL,1.4*PRL));
/* the plain is smooth and broad: long low swells a few tens of metres across, the land rising softly at the back and in two
   easy rises toward the pride rock, nothing shorter than a stride or so to pit it */
function groundRaw(x,z){
  let h=.5*(fbm2(x*.042+3.1,z*.042+7.3,2)-.5)*2+.1*Math.sin(x*.19+z*.08+1.3)*Math.sin(z*.15-x*.05+.4);
  h+=.55*ss(-3,-15,z)*(1-.5*ss(6,18,x));
  h+=.25*G2(x,z,-13.5,-1.5,7,6);
  h+=.3*G2(x,z,6,-6,6.5,5)+.24*PRV*G2(x,z,KOP.x,KOP.z,3.75*PRL,3*PRL);
  const pd=pondD(x,z);
  const bank=POND.wWet+.07;
  if(pd<0)h=bank-1.25*ss(-.15,3.6,-pd)-.12*ss(0,1.2,-pd)+.05*(fbm2(x*.6,z*.6,2)-.5);
  else h=mix(bank,h,ss(0,2.6+.8*fbm2(x*.4,z*.4,2),pd));
  const f=islandF(x,z);h-=.35*ss(.9,1,f);
  return h}
/* the ground is sampled from a cached grid: feet, grass and trees all ask it every frame */
const HG={x0:-27,z0:-22,dx:.2,nx:271,nz:221};HG.a=new Float32Array(HG.nx*HG.nz);
for(let j=0;j<HG.nz;j++)for(let i=0;i<HG.nx;i++)HG.a[j*HG.nx+i]=groundRaw(HG.x0+i*HG.dx,HG.z0+j*HG.dx);
function gH(x,z){let fx=(x-HG.x0)/HG.dx,fz=(z-HG.z0)/HG.dx;fx=cl(fx,0,HG.nx-1.001);fz=cl(fz,0,HG.nz-1.001);
  const i=Math.floor(fx),j=Math.floor(fz),tx=fx-i,tz=fz-j,a=HG.a,k=j*HG.nx+i;
  return(a[k]*(1-tx)+a[k+1]*tx)*(1-tz)+(a[k+HG.nx]*(1-tx)+a[k+HG.nx+1]*tx)*tz}
function gN(x,z,o){const e=.25;return(o||new V3()).set(gH(x-e,z)-gH(x+e,z),2*e,gH(x,z-e)-gH(x,z+e)).normalize()}
const inIsland=(x,z,m)=>islandF(x,z)<1-(m||0)/20;

/* ---------------- the island mesh: top, a stratified cliff, a lobed and terraced underside ---------------- */
const UND=[[-6,-2,7,6,5.5],[7,-5,6,5,6.5],[2,8,5,4,4.2],[-14,4,4.5,4,3.6],[13,6,4,3.5,3.2],[-3,-11,5,4,4.8],[15,-8,3.5,3,2.6]];
function underY(x,z,rho){let y=-2.6-8.5*Math.pow(Math.max(0,1-rho*rho),.75);
  for(const[cx,cz,rx,rz,d]of UND)y-=d*G2(x,z,cx,cz,rx,rz)*(1-.5*rho*rho);
  y+=2.4*(fbm2(x*.16+11,z*.16+4,4)-.5)+.8*(fbm2(x*.5,z*.5,3)-.5);
  /* weathered ledges: the depth snaps toward bands, softened so they read as strata, not stairs */
  const b=1.6,q=Math.floor(y/b)*b,f=(y-q)/b;y=q+b*ss(.35,.65,f)*.82+b*f*.18;
  return y}
/* the sward's sweeps: long bands of gold, straw and soft green some 10-30 m across, warped and leaning along one lie of the
   land, shared by the blades (30-grass.js) and the thatch under them so the two always agree. 0 green .. 1 gold */
const SWEEP_GLSL=`
float sweep(vec2 p){vec2 q=mat2(.94,.34,-.34,.94)*p;float w=dn2(p*.045+1.7);
  return clamp(.5+.62*(dn2(q*vec2(.03,.075)+vec2(1.3,4.1)+w)-.5)+.24*sin(q.x*.13+3.*w),0.,1.);}
`;
/* hoof pits, cell by cell: a cup pressed into the soil with its rim pushed up, about every other cell (p in cells of 14 cm) */
const TER_PIT=`
float terPit(vec2 p){vec2 c=floor(p),f=fract(p);float h=0.,dn=.25+.35*dn2(p*.09+4.1);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),k=c+g;if(dh2(k+3.7)>dn)continue;
    float an=dh2(k+2.1)*6.283,ca=cos(an),sa=sin(an);vec2 d=f-g-vec2(dh2(k),dh2(k+17.3))*.7-.15;d=vec2(ca*d.x+sa*d.y,-sa*d.x+ca*d.y)*vec2(1.,1.55);
    float r=length(d)*(2.6+1.2*dh2(k+9.1));
    h+=-smoothstep(1.,.3,r)*(.5+.5*dh2(k+5.3))+.18*exp(-(r-1.1)*(r-1.1)*10.)*step(.4,dh2(k+8.8));}
  return h;}
`;
let TER=null;
(function buildTerrain(){
  /* the top's rings are spaced along the radius a little finer than its spokes are at the rim, so neither sets a coarser mesh */
  const NA=MOB?200:264,NT=MOB?42:64,NS=MOB?17:24,NU=MOB?12:14,NJ=NT+NS+NU+1;
  const P=new Float32Array(NA*NJ*3),Cc=new Float32Array(NA*NJ*3),K=new Float32Array(NA*NJ*3);
  const soil=sC(.5,.36,.22),soilD=sC(.38,.27,.16),mud=sC(.3,.23,.15),grus=sC(.58,.47,.36),rockD=sC(.33,.3,.27);
  const st=[sC(.66,.4,.24),sC(.52,.31,.19),sC(.74,.55,.36),sC(.45,.27,.17),sC(.6,.45,.31),sC(.37,.25,.17)];
  const c=new C3();
  for(let ia=0;ia<NA;ia++){const a=ia/NA*TAU,ca=Math.cos(a),sa=Math.sin(a),R=rimR(a);
    for(let j=0;j<NJ;j++){let x,y,z,k0=0,k1=0;
      if(j<NT){const u=Math.pow(j/(NT-1),.92)*.985;x=ca*R*u;z=sa*R*u;y=gH(x,z);k0=1;
        const pd=pondD(x,z),kp=kopF(x,z),n=fbm2(x*.5,z*.5,3);
        c.copy(soil).lerp(soilD,n);
        if(pd<1.6){const w=1-ss(-.2,1.6,pd);c.lerp(mud,w);k1=w}
        if(kp>.2){const w=ss(.2,.9,kp);c.lerp(grus,w*.4);c.lerp(rockD,.25*ss(.55,.8,fbm2(x*1.7,z*1.7,3))*w);k0=1-.55*w}
      }else if(j<NT+NS){const t=(j-NT)/(NS-1);
        const top=gH(ca*R*.985,sa*R*.985),bot=Math.min(top-2.4,underY(ca*R,sa*R,1)+.4);
        y=mix(top,bot,t<.2?(t/.2)*.09:.09+(t-.2)/.8*.91);
        /* the lip rounds over the dark soil and its roots, then a near-vertical wall of beds: the hard ones stand out as
           ledges with a shadowed undercut below, the soft ones between are weathered back, and rain has cut gullies down it,
           some 1-3 m apart, deepest a little under the lip and blurring out toward the underside */
        const n=fbm2(a*6,y*.9,3),bp=y/1.1+n*1.2+11,bi=Math.floor(bp),bf=bp-bi,hard=fbm2(bi*1.7+a*2.1,3.3,2)>.47?1:0,dw=ss(.08,.2,t);
        const led=hard*(ss(0,.18,bf)*(1-ss(.45,.75,bf)))*.32*dw,und=hard*ss(.75,.95,bf)*dw;
        const gl=ss(.5,.78,fbm2(ca*9+3.1,sa*9+7.7,3)+.12*Math.sin(y*1.3+a*5))*ss(.1,.35,t)*(1-.5*ss(.7,1,t));
        const lip=ss(0,.28,t),rr2=R*(.985+.025*Math.sin(Math.min(1,t*3.2)*Math.PI*.5)-.035*ss(.5,1,t)+.02*Math.sin(t*9+a*3)*(1-lip*.3))+led-.55*gl-.12*(1-hard)*dw;
        x=ca*rr2;z=sa*rr2;
        const b=st[Math.abs(bi)%st.length];c.copy(b).multiplyScalar((.85+.3*n)*(1-.32*gl)*(1-.3*und)*(1+.1*led/.32));
        if(t<.12)c.lerp(soilD,.6*(1-ss(.06,.12,t)));if(t<.06)c.lerp(sC(.2,.14,.09),.5);
      }else{const t=(j-NT-NS)/NU,rho=1-t;x=ca*R*rho*.97;z=sa*R*rho*.97;y=underY(x,z,rho);
        /* knuckles of harder rock hang below the soft beds, a metre or two across, so the underside never draws a clean bowl */
        const kn=ss(.6,.85,fbm2(x*.3+5.3,z*.3+9.1,3))*ss(.05,.35,t);y-=1.5*kn;
        const n=fbm2(x*.3+a,y*.8,3),b=st[Math.abs(Math.floor(y/1.1+n*1.4+11))%st.length];c.copy(b).multiplyScalar((.62+.3*n)*(1-.18*kn));
      }
      if(j>=NT){/* overhangs and weathered pockets, pushed along the outward direction */
        const n=fbm3(x*.22,y*.35,z*.22,3)-.5+.45*(fbm3(x*.55+7,y*.7,z*.55+3,2)-.5)*ss(NT+2,NT+6,j),rad=j<NT+NS?.9:1.6;x+=ca*n*rad;z+=sa*n*rad;y+=(j>=NT+NS?n*.8:0)}
      const o=(ia*NJ+j)*3;P[o]=x;P[o+1]=y;P[o+2]=z;Cc[o]=c.r;Cc[o+1]=c.g;Cc[o+2]=c.b;K[(ia*NJ+j)*3]=k0;K[(ia*NJ+j)*3+1]=k1;K[(ia*NJ+j)*3+2]=j<NT?0:j<NT+NS?1:2}}
  const I=[];for(let ia=0;ia<NA;ia++){const ib=(ia+1)%NA;for(let j=0;j<NJ-1;j++){const a=ia*NJ+j,b=ib*NJ+j;I.push(a,b,a+1,b,b+1,a+1)}}
  const g=geoFrom(P,null,Cc,I,{aK:{a:K,n:3}});
  /* the shared centre points (top and bottom) take one averaged normal */
  const N=g.attributes.normal;[0,NJ-1].forEach(j=>{const s=new V3();for(let ia=0;ia<NA;ia++)s.add(_v.fromBufferAttribute(N,ia*NJ+j));s.normalize();for(let ia=0;ia<NA;ia++)N.setXYZ(ia*NJ+j,s.x,s.y,s.z)});
  /* drawn, the top's inner rings take every second spoke (every fourth near the centre), so no triangle there is much finer
     than at the rim, and so does the underside, which only a camera below the island sees; a ring is stitched to the finer
     one outside it by a fan, and the normals stay those of the full grid */
  {const stp=j=>{const u=Math.pow(j/(NT-1),.92)*.985;return j>=NT+NS?2:j>=NT-1?1:u<.28?4:u<.58?2:1},D=[];
    for(let j=0;j<NJ-1;j++){const s=stp(j),t=stp(j+1);
      for(let ia=0;ia<NA;ia+=s){const A=ia*NJ+j,B=((ia+s)%NA)*NJ+j;
        if(s===t){D.push(A,B,A+1,B,B+1,A+1);continue}
        if(s<t){const Mi=((ia+s)%NA)*NJ+j,Bo=((ia+t)%NA)*NJ+j+1;if(ia%t)continue;D.push(A,Mi,A+1,Mi,Bo,A+1,Mi,((ia+t)%NA)*NJ+j,Bo);continue}
        const Mi=((ia+t)%NA)*NJ+j+1;D.push(A,B,Mi,A,Mi,A+1,B,B+1,Mi)}}
    g.setIndex(D)}
  /* the shadow map and the mirror get the top alone at half the rings and spokes: the cliff and underside never reach
     either, and at their resolution the finer mesh draws the same */
  const J=[];for(let j=0;j<NT-1;j+=2)J.push(j);J.push(NT-1,NT);
  const Ic=[];for(let ia=0;ia<NA;ia+=2){const ib=(ia+2)%NA;for(let k=0;k<J.length-1;k++){const a=ia*NJ+J[k],b=ib*NJ+J[k],a1=ia*NJ+J[k+1],b1=ib*NJ+J[k+1];Ic.push(a,b,a1,b,b1,a1)}}
  const gc=new T.BG();for(const k in g.attributes)gc.setAttribute(k,g.attributes[k]);gc.setIndex(Ic);gc.computeBoundingSphere();
  TER={g,gc,NA,NJ,NT}})();
const terU={uCam:{value:new V3(0,30,60)},uWet:{value:0},uGreen:{value:.5},uT:{value:0},uWL:{value:POND.wWet},uGM:{value:null},uGM2:{value:null},
  /* the pride rock's shade on the ground and the grass round its foot (32-flora.js), over its raster's rectangle */
  uRA:{value:null},uRAb:{value:new T.V4(0,0,0,0)},
  /* the pride rock's sandstone photographs (32-flora.js loads them), also laid on the cliff and underside */
  uHasT:{value:0},uTs:{value:null},uNs:{value:null},uRs:{value:null}};
const terM=new T.MSM({vertexColors:true,roughness:.96,metalness:0});
terM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,terU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec3 aK;varying vec3 vK;varying vec3 vWp,vON,vAX,vAY,vAZ;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvK=aK;vWp=position;vON=normal;vAX=normalize(normalMatrix*vec3(1.,0.,0.));vAY=normalize(normalMatrix*vec3(0.,1.,0.));vAZ=normalize(normalMatrix*vec3(0.,0.,1.));");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uWet,uGreen,uWL;uniform vec3 uCam;uniform sampler2D uGM,uGM2,uRA,uTs,uNs,uRs;uniform vec4 uRAb;uniform float uHasT,uWS,uGT,uWT;uniform vec2 uWD;varying vec3 vK;varying vec3 vWp,vON,vAX,vAY,vAZ;"+GLSL_NOISE+FD_GLSL+TER_PIT+SWEEP_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      float n=dfbm(vWp.xz*.7),n2=dn2(vWp.xz*3.1);
      vec4 gm=texture2D(uGM,(vWp.xz+vec2(27.,22.))*vec2(1./54.,1./44.));float tr=gm.r*(1.-step(.5,vK.z)),lt=gm.g,br=gm.b*(1.-step(.5,vK.z));
      /* under the tufts: a low thatch of the same blades (their base and tip colours for the season), streaked along two
         lies of the grass, so the field reads as one sward; a few patches of bare earth stay open */
      float gS=clamp(-.06+1.08*uGreen-(sweep(vWp.xz)-.5)*.85+(n-.5)*.08,0.,1.),fw=length(fwidth(vWp.xz));
      vec3 thB=mix(vec3(.15,.1,.03),vec3(.034,.062,.017),gS),thT=mix(vec3(.6,.45,.17),mix(vec3(.135,.215,.062),vec3(.115,.25,.045),smoothstep(.8,1.,uGreen)),gS);
      float th=.5*dn2(vWp.xz*vec2(38.,6.))+.5*dn2(vWp.zx*vec2(38.,6.)+3.);th=mix(.5,th,1.-smoothstep(.02,.09,fw));
      vec4 gm2=texture2D(uGM2,(vWp.xz+vec2(27.,22.))*vec2(1./54.,1./44.));float tq=1.-step(.5,vK.z),bare=gm2.r*tq,brn=gm2.g*tq,dug=gm2.b*tq;
      /* seen from afar the floor between the tufts is their shaded lower blades, not lit straw; the phone's near tufts are
         too sparse to hide a floor that changes at 8 m, so there it is mostly the far one throughout */
      float far=max(smoothstep(8.,16.,distance(vWp,uCam)),${MOB?".8":"0."});
      /* kept a shade under the tufts so the floor never shows through as spots, but varied as a sward is: drifts of paler
         straw and greener hollows a few metres across, a green-olive cast at a metre, and a fine mottle */
      float pz=dfbm(vWp.xz*.17+3.),pz2=dn2(vWp.xz*.85+1.7);
      vec3 fc=mix(thB,thT,.24+.1*smoothstep(.45,.78,pz))*mix(vec3(.95,1.04,.95),vec3(1.05,.99,.92),smoothstep(.3,.72,pz2))*(.92+.1*dn2(vWp.xz*2.6+.4));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(thB,thT,.12+.34*th),fc,far)*vec3(1.1,.97,.82)*(1.-.12*far),vK.x*(1.-bare*mix(1.,.5,far))*(1.-vK.y)*mix(.55+.2*n,.92,far)*(1.-.85*tr)*(1.-.9*br)*(1.-.92*brn)*(1.-dug));
      diffuseColor.rgb*=mix(.86+.28*n2+.2*(n-.5),.95+.1*n2,vK.x*(1.-tr));
      {vec2 q=vWp.xz,wd=normalize(uWD+vec2(1e-4,0.));float gu=(dn2(q*.09-uWD*uGT*.9)*1.25+dn2(q*.31+uWD*uGT*.4)*.35)*(.45+.75*min(uWS,1.));
       float wv=smoothstep(.15,1.,sin(dot(q,wd)*.42-uWT*1.9+2.2*dn2(q*.05))),wb=clamp(.55*wv+.45*smoothstep(.35,1.3,gu)-.32,0.,1.)*vK.x*(1.-vK.y)*(1.-tr)*smoothstep(6.,30.,distance(vWp,uCam));
       float lu=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(lu)*vec3(1.08,1.06,.96)*1.1,wb*.32)*(1.+.16*wb);}
      if(uRAb.z>0.){vec2 rq=(vWp.xz-uRAb.xy)/uRAb.zw;if(rq.x>0.&&rq.y>0.&&rq.x<1.&&rq.y<1.)diffuseColor.rgb*=mix(1.,texture2D(uRA,rq).r,.9);}
      /* the soil itself: red laterite in drifts, darker humus, a scatter of pale grit and pebbles */
      float tp=1.-step(.5,vK.z),lat=smoothstep(.5,.78,dfbm(vWp.xz*.085+2.)),hum=smoothstep(.55,.8,dfbm(vWp.xz*.19+9.));
      float pb=smoothstep(.7,.8,dn2(vWp.xz*13.))*fd(fw,.08);
      diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.16,.88,.72),vec3(.72,.7,.66),hum*(1.-lat)),tp*.55*max(lat,hum));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.34,.27),tp*pb*.4*(1.-vK.y)*(.3+.3*bare)*vK.x);
      /* the soil at hoof scale: grains of quartz sand and crumbs of dry clod; flecks of straw and fallen leaves and pods, most
         under the crowns; packed smooth and darker along the game trails, and trodden into hoof pits on them and on the mud */
      {float g1=dn2(vWp.xz*95.),g2=dn2(vWp.xz*260.+3.),cd=smoothstep(.72,.82,dn2(vWp.xz*24.+7.));
       diffuseColor.rgb*=mix(1.,(1.+(.24*(g1-.5)+.18*(g2-.5))*fd(fw,.01)*(1.-.6*tr))*(1.+.16*cd*fd(fw,.04)*(1.-tr)),tp);
       diffuseColor.rgb*=mix(1.,.78,tr*tp*(1.-.6*vK.y));
       /* the clay apron washed off a mound: redder, crusted and runnelled */
       diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.9,.76)*(.92+.16*smoothstep(.4,.6,dn2(vWp.xz*18.))),br*tp);
       /* a bare patch: the thatch thins out raggedly into a crust of pale silt, cracked and grained */
       {float lu=dot(diffuseColor.rgb,vec3(.3,.55,.15));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(lu)*vec3(1.1,1.,.84),.55)*(1.05+.14*(g1-.5))*(1.-.12*smoothstep(.85,.95,dn2(vWp.xz*vec2(31.,4.)+g1))),bare*tp*.7);}
       /* burnt ground: grey-black ash over the soil, the charred stubble of the tufts, and green shoots coming up through it,
          thickest toward the middle where the fire passed first */
       if(brn>.01){float ash=.6*dn2(vWp.xz*2.3+3.)+.4*dn2(vWp.xz*11.+2.*dn2(vWp.xz*1.7)),stb=smoothstep(.7,.85,dn2(vWp.xz*vec2(40.,5.)+ash*3.))*fd(fw,.03);
         vec3 ac=mix(vec3(.026,.024,.021),vec3(.075,.071,.065),smoothstep(.3,.95,ash))*(.85+.3*g1);
         ac=mix(ac,diffuseColor.rgb*.55,smoothstep(.8,.4,brn)*.7);
         ac=mix(ac,vec3(.012,.01,.008),stb*.8);
         float sh=smoothstep(.6,.78,dn2(vWp.xz*34.+7.))*fd(fw,.04)*smoothstep(.2,.8,brn),sh2=smoothstep(.66,.82,dn2(vWp.xz*13.+1.))*fd(fw,.1);
         ac=mix(ac,mix(vec3(.035,.075,.012),vec3(.06,.11,.02),g2)*(.8+.4*uGreen),max(sh,sh2*.4*brn)*(.5+.4*uGreen));
         diffuseColor.rgb=mix(diffuseColor.rgb,ac,smoothstep(0.,.45,brn));}
       /* soil the burrowers threw out: loose, darker and redder, in clods */
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.22,.13)*(.75+.45*smoothstep(.5,.7,dn2(vWp.xz*16.))),dug*.85);
       vec2 q=mat2(.8,.6,-.6,.8)*vWp.xz,q2=mat2(.3,-.95,.95,.3)*vWp.xz;
       float st=max(smoothstep(.82,.9,dn2(q*vec2(150.,7.))),smoothstep(.84,.92,dn2(q2*vec2(130.,6.)+5.)))*fd(fw,.012),lf=smoothstep(.75,.85,dn2(vWp.xz*34.+11.))*fd(fw,.03);
       float L=(.2+.8*lt)*(1.-.75*tr)*tp*(1.-.85*vK.y);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.26,.14)*(.8+.4*g1),st*L*.6);
       diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.09,.055,.025),vec3(.24,.15,.06),dn2(vWp.xz*9.)),lf*L*(.25+.6*lt));
       float pw=tp*max(vK.y*(1.-smoothstep(.12,.55,vWp.y-uWL)),.5*tr);
       if(pw>.01){float hp=terPit(vWp.xz*7.)*fd(fw,.05);diffuseColor.rgb*=1.+pw*(hp<0.?.32*hp:.1*hp);
         diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45,pw*smoothstep(-.3,-.7,hp)*(1.-smoothstep(.0,.1,vWp.y-uWL)));}}
      /* the cliff and underside: thin beds of sandstone and ash, joints running down them, darker seeps under the ledges */
      float cf=step(.5,vK.z),sy=vWp.y*4.2+dn2(vWp.xz*.35)*2.2,bd=dn2(vec2(sy,.37)),bd2=dn2(vec2(sy*3.1,5.1));
      float ang=atan(vWp.z,vWp.x),jc=ang*38.+dn2(vec2(ang*9.,vWp.y*.3))*1.2,jt=smoothstep(.45,.5,abs(fract(jc)-.5))*step(.8,dn2(vec2(floor(jc),floor(sy*.5))))*fd(length(fwidth(vWp)),.9);
      float seep=smoothstep(.55,.85,dn2(vec2(ang*9.,vWp.y*.12+3.)))*(1.-smoothstep(-1.,1.,fract(sy*.25)*2.-1.));
      diffuseColor.rgb*=mix(1.,(.66+.6*bd)*(.88+.24*bd2)*(1.-.3*jt)*(1.-.35*seep),cf);
      /* the photographed sandstone on the wall, at two scales so its pattern never repeats round the island: grain, pits
         and fractures near, blocks and weathered faces from afar, all in the strata's own colours */
      vec3 tNc=vec3(0.,1.,0.);float tRc=.96;
      if(cf>.5&&uHasT>.5){vec3 on=normalize(vON),bw=pow(abs(on),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 sg=sign(on+1e-4),p=vWp;
        vec2 uX=vec2(p.z*sg.x,-p.y)/3.,uZ=vec2(-p.x*sg.z,-p.y)/3.,uY=vec2(p.x*sg.y,p.z)/3.;
        vec3 cs=texture2D(uTs,uX).rgb*bw.x+texture2D(uTs,uZ).rgb*bw.z+texture2D(uTs,uY).rgb*bw.y;
        float lm=dot(texture2D(uTs,uX*.27+.31).rgb*bw.x+texture2D(uTs,uZ*.27+.53).rgb*bw.z+texture2D(uTs,uY*.27+.17).rgb*bw.y,vec3(.2126,.7152,.0722))/.1124;
        vec3 rx=texture2D(uRs,uX).rgb*bw.x+texture2D(uRs,uZ).rgb*bw.z+texture2D(uRs,uY).rgb*bw.y;
        float ls=dot(cs,vec3(.2126,.7152,.0722))/.1124;vec3 ds=mix(vec3(ls),cs/vec3(.216,.09,.03),.22);
        diffuseColor.rgb*=clamp(ds,.2,2.4)*mix(1.,clamp(lm,.4,1.8),.55)*mix(1.,rx.r,.6);tRc=rx.g;
        vec3 nX=texture2D(uNs,uX).xyz*2.-1.,nZ=texture2D(uNs,uZ).xyz*2.-1.,nY=texture2D(uNs,uY).xyz*2.-1.;
        nX.x*=sg.x;nZ.x*=-sg.z;nY.x*=sg.y;nX.xy*=1.4;nZ.xy*=1.4;nY.xy*=1.4;
        nX=vec3(nX.xy+on.zy,abs(nX.z)*on.x);nY=vec3(nY.xy+on.xz,abs(nY.z)*on.y);nZ=vec3(nZ.xy+on.xy,abs(nZ.z)*on.z);
        tNc=normalize(nX.zyx*bw.x+nY.xzy*bw.y+nZ.xyz*bw.z);}
      /* the pond's margin: wet and dark just above the waterline, cracked pale mud higher up in the dry season */
      float above=vWp.y-uWL,wetB=vK.y*(1.-smoothstep(.02,.35,above));
      float crack=smoothstep(.42,.5,abs(fract(dn2(vWp.xz*1.6)*6.)-.5))*vK.y*smoothstep(.05,.3,above)*(1.-uWet);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55,clamp(wetB+uWet*.25*vK.x,0.,1.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.19,.11),vK.y*smoothstep(.1,.5,above)*(1.-uWet)*.6);
      diffuseColor.rgb*=1.-.35*crack;`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {vec3 p=vWp;float px=length(fwidth(vWp)),h;
       if(vK.z<.5){float pb=smoothstep(.6,.92,dn2(p.xz*13.));h=(dn2(p.xz*6.)-.5)*.012*fd(px,.16)+pb*pb*.005*fd(px,.08)+(dn2(p.xz*41.)-.5)*.0035*fd(px,.025);h*=(1.-.8*vK.y*(1.-smoothstep(.0,.3,p.y-uWL)))*(.25+.75*vK.x);
       float tr=texture2D(uGM,(p.xz+vec2(27.,22.))*vec2(1./54.,1./44.)).r;
       h+=(dn2(p.xz*95.)-.5)*.0016*fd(px,.01)*(1.-.6*tr)+smoothstep(.72,.82,dn2(p.xz*24.+7.))*.005*fd(px,.04)*(1.-tr)+(dn2(p.xz*11.+2.)-.5)*.008*fd(px,.08)*(.5+tr);
       float pw=max(vK.y*(1.-smoothstep(.12,.55,p.y-uWL)),.5*tr);if(pw>.01)h+=terPit(p.xz*7.)*.022*pw*fd(px,.05);}
       else{float ang=atan(p.z,p.x),sy=p.y*4.2+dn2(p.xz*.35)*2.2;
         h=(dn2(vec2(sy,.37))-.5)*.07*fd(px,.24)+(dn2(vec2(sy*3.1,5.1))-.5)*.025*fd(px,.08)
          +(dn2(vec2(ang*160.,p.y*2.))-.5)*.012*fd(px,.06);
         if(uHasT>.5)normal=normalize(mat3(vAX,vAY,vAZ)*tNc);}
       vec3 sx=dFdx(-vViewPosition),sy2=dFdy(-vViewPosition),r1=cross(sy2,normal),r2=cross(normal,sx);float det=dot(sx,r1)*faceDirection;
       vec3 gB=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);if(abs(det)>1e-12)normal=normalize(abs(det)*normal-gB);}`)
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.45,vK.y*(1.-smoothstep(.02,.3,vWp.y-uWL)));roughnessFactor=mix(roughnessFactor,1.,tr*.6);roughnessFactor=mix(roughnessFactor,clamp(tRc+.05,.8,1.),cf);")};
withSoft(terM,"serTerS");
const terMesh=new T.Mesh(TER.g,terM);terMesh.receiveShadow=true;terMesh.userData.L5=1;W.add(terMesh);
const terProxy=new T.Mesh(TER.gc,terM);terProxy.receiveShadow=terProxy.castShadow=true;terProxy.userData.L6=1;W.add(terProxy);
