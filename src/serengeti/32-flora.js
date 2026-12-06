/* ---------------- trees, shrubs, termite mounds, granite, reeds, roots ----------------
   Umbrella-thorn acacias (Vachellia tortilis): a short trunk forks low into leaning limbs that spread into near-horizontal
   branches, and the fine leaves sit on them in flat tiers, the classic table top. The baobab: a swollen, fluted bottle of a
   trunk with stubby crooked branches, leafless through the dry season. All wood is one mesh, all foliage one mesh of leaf
   cards (canvas-painted leaflet sprays) that sway with the wind and thin out as the dry season goes on; their shadows thin
   with them. */
const trU={uT:{value:0},uWD:{value:new T.V2(1,0)},uWS:{value:.35},uLf:{value:1},uLfB:{value:1},uLfS:{value:1},uG:{value:.5},uSunV:grU.uSunV,uSunC:grU.uSunC,uNt:grU.uNt};
/* the umbrella thorn's foliage: bipinnate sprays of tiny leaflets along a twig, each pinna a pair of rows of ellipses, in
   olive, yellow and blue-grey greens; the ones deeper in a spray darker, a few thorns and twigs showing between them */
const leafTex=(()=>{const N=MOB?256:512,k=N/256,c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d"),r=lcg(77);
  x.clearRect(0,0,N,N);const tones=[[132,168,64],[156,180,74],[116,156,84],[172,178,88]];
  for(let s=0;s<42;s++){const cx=N*(.12+.76*r()),cy=N*(.12+.76*r()),a=r()*TAU,L=N*(.16+.2*r()),tn=tones[Math.floor(r()*tones.length)],dk=.82+.34*r();
    x.strokeStyle="rgba(84,62,44,.95)";x.lineWidth=1.1*k;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);x.stroke();
    if(r()<.5){const t=r(),px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t,ta=a+(r()<.5?1:-1)*1.2;x.strokeStyle="rgba(225,215,190,.9)";x.lineWidth=.8*k;
      x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(ta)*5*k,py+Math.sin(ta)*5*k);x.stroke()}
    const np=6+Math.floor(r()*5);
    for(let q=0;q<np;q++){const t=(q+.5)/np,px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t;
      for(const sd of[-1,1]){const pa=a+sd*(.9+.4*r()),pl=(7+9*r())*k*(1-.35*t),sh=dk*(.8+.35*r())*(1-.25*(1-t));
        for(let m=0;m<9;m++){const u=(m+.5)/9,qx=px+Math.cos(pa)*pl*u,qy=py+Math.sin(pa)*pl*u;
          for(const s2 of[-1,1]){const la=pa+s2*1.25,ll=(2.1+1.6*r())*k*(1-.4*u);const v=sh*(.85+.3*r());
            x.fillStyle=`rgba(${Math.min(255,tn[0]*v)|0},${Math.min(255,tn[1]*v)|0},${Math.min(255,tn[2]*v)|0},.97)`;
            x.beginPath();x.ellipse(qx+Math.cos(la)*ll*.55,qy+Math.sin(la)*ll*.55,ll*.6,1.1*k+.5*k*r(),la,0,TAU);x.fill()}}}}}
  const t=new T.CTex(c);t.colorSpace="srgb";t.anisotropy=MOB?2:4;t.needsUpdate=true;return t})();
const LEAF_VS=`uniform float uT,uWS,uLf,uLfB,uLfS;uniform vec2 uWD;attribute vec4 aL;varying float vKeep;varying float vAo;`;
const LEAF_BV=`{float lf=aL.w<.5?uLf:aL.w<1.5?uLfB:uLfS;vKeep=lf-aL.y;vAo=aL.x;
  float s=aL.x*(.03+.16*uWS);float ph=uT*(1.1+.9*uWS)+aL.z;
  transformed.x+=uWD.x*s*(1.+sin(ph))+sin(ph*2.3+position.y)*s*.35;transformed.z+=uWD.y*s*(1.+sin(ph))+cos(ph*1.9+position.x)*s*.35;
  transformed.y+=sin(ph*1.7+position.z)*s*.25;}`;
const leafM=new T.LAM({map:leafTex,alphaTest:.45,side:2,vertexColors:true});
leafM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,trU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+LEAF_VS).replace("#include <begin_vertex>","#include <begin_vertex>\n"+LEAF_BV)

  sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);")
    .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {vec3 vd=normalize(-vViewPosition);float bk=pow(max(dot(vd,uSunV),0.),3.),nl=dot(normal,uSunV);
       /* light through the leaves: seen against the sun, the crown's sunward skin glows yellow-green, its inside stays dark */
       totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.12,.62)*uSunC*bk*(.35+.9*vAo)*(.55+.45*smoothstep(-.4,.4,-nl))*(1.-uNt)+diffuseColor.rgb*(.06+.06*vAo)*(1.-uNt);}`)
    .replace("#include <common>","#include <common>\nuniform float uG,uNt;uniform vec3 uSunV,uSunC;varying float vKeep;varying float vAo;")
    .replace("#include <map_fragment>","if(vKeep<0.)discard;\n#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(1.25,.95,.45),vec3(1.),uG);")};
withSoft(leafM,"serLeafS");
const leafDepthM=new T.SM({uniforms:Object.assign({map:{value:leafTex}},trU),side:2,
  vertexShader:`${LEAF_VS}varying vec2 vUv;void main(){vUv=uv;vec3 transformed=position;${LEAF_BV}gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
  fragmentShader:`#include <packing>
    uniform sampler2D map;varying vec2 vUv;varying float vKeep;void main(){if(vKeep<0.||texture2D(map,vUv).a<.45)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`});
const barkM=new T.MSM({vertexColors:true,roughness:1,metalness:0});
/* the umbrella thorn's bark: grey-brown, split into deep dark fissures between corky plates, the plates' edges paler and
   patched with grey lichen, a rusty under-bark showing in the cracks. The baobab's (told apart by its paler colour, so its wood is kept bright in the baked shade below): smooth,
   grey-copper and satin-dull, wrinkled in horizontal folds like skin, streaked down by the rains. The termite clay (redder)
   is lumpy and runnelled. All of it fully matte: wood and clay have no sheen */
barkM.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vRk;").replace("#include <begin_vertex>","#include <begin_vertex>\nvRk=position;");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vRk;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 p=vRk;float px=length(fwidth(p)),tm=smoothstep(.1,.18,vColor.r-vColor.g),bb=smoothstep(.16,.185,vColor.r)*(1.-tm);
      float fi=dn3(vec3(p.x*11.,p.y*1.3,p.z*11.)),fi2=dn3(vec3(p.x*27.,p.y*3.,p.z*27.)),pl=dn3(p*vec3(5.,1.,5.)),pe=dn3(p*vec3(9.,2.2,9.));
      float tr=dn3(p*4.5),ru=dn3(vec3(p.x*16.,p.y*2.5,p.z*16.));
      float crk=smoothstep(.38,.22,fi)*fd(px,.06),crk2=smoothstep(.34,.2,fi2)*fd(px,.025),lch=smoothstep(.62,.7,dn3(p*3.8+4.)+.25*(fi2-.5))*fd(px,.3);
      vec3 ac=diffuseColor.rgb*(.72+.55*pl)*(1.+.25*smoothstep(.55,.8,pe));
      ac=mix(ac,vec3(.075,.08,.066)*(.8+.4*fi2),lch*.5);
      ac=mix(ac,mix(vec3(.05,.035,.03),vec3(.3,.15,.08),.35*smoothstep(.3,.36,fi)),max(crk*.85,crk2*.5));
      float wr=smoothstep(.36,.5,abs(fract(p.y*3.4+dn3(p*vec3(1.6,.6,1.6))*2.4)-.5))*smoothstep(.45,.7,dn3(p*vec3(2.,4.,2.)))*fd(px,.08),str=dn3(vec3(p.x*7.,p.y*.45,p.z*7.));
      vec3 bc=diffuseColor.rgb*vec3(.92,.97,1.04)*(.86+.26*dn3(p*vec3(1.2,.5,1.2)))*(.84+.3*str)*(1.-.12*wr)*mix(vec3(1.),vec3(1.08,.97,.9),smoothstep(.5,.75,dn3(p*.7+2.)));
      bc=mix(bc,vec3(.2,.2,.19),.3*smoothstep(.62,.76,dn3(p*1.3+7.)));
      vec3 tc=diffuseColor.rgb*(.82+.32*tr)*(.9+.2*ru);
      diffuseColor.rgb=mix(mix(ac,bc,bb),tc,tm);`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {float ha=-crk*.022-crk2*.006+(pl-.5)*.012*fd(px,.15)+(pe-.5)*.006*fd(px,.06)+(dn3(p*40.)-.5)*.003*fd(px,.02);
       float hb=-wr*.004+(str-.5)*.006*fd(px,.05)+(dn3(p*vec3(5.,16.,5.))-.5)*.004*fd(px,.04);
       float h=mix(mix(ha,hb,bb),(tr-.5)*.05*fd(px,.18)+(ru-.5)*.012*fd(px,.05)+(dn3(p*28.)-.5)*.005*fd(px,.03),tm);${DBUMP}}`)
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=1.;")};
withSoft(barkM,"serBarkS");
const WOOD=acc(),LEAF={P:[],U:[],C:[],L:[],I:[],N:[]},BROWSE=[],PERCH=[],TWIGS=[];
/* the crown the next cards belong to (centre, radius across, half height): each card is lit as a patch of that crown's
   skin, its normal pointing out from the centre, and shaded the deeper inside it sits and the more it faces the ground */
const CROWN={x:0,y:0,z:0,rx:1,ry:1},_crR=lcg(4242);
function card(cx,cy,cz,sz,tilt,yaw,col,lw){const o=LEAF.P.length/3,ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(tilt),st2=Math.sin(tilt);
  const ux=ca*sz,uz=sa*sz,vx=-sa*sz*ct,vy=st2*sz,vz=ca*sz*ct,C=CROWN;
  let nx=(cx-C.x)/C.rx,ny=(cy-C.y)/C.ry,nz=(cz-C.z)/C.rx;const dd=Math.hypot(nx,ny,nz)||1;nx/=dd;ny=ny/dd+1.1;nz/=dd;const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
  const ao=(.7+.3*ss(.25,1,dd))*(.84+.16*ss(.2,.9,ny)),h=_crR()-.5,l=.88+.24*_crR(),cc=[col[0]*ao*l*(1+.16*h),col[1]*ao*l,col[2]*ao*l*(1-.22*h)];
  for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){LEAF.P.push(cx+(ux*a+vx*b)*.5,cy+vy*b*.5,cz+(uz*a+vz*b)*.5);LEAF.U.push((a+1)/2,(b+1)/2);LEAF.C.push(cc[0],cc[1],cc[2]);LEAF.L.push(...lw);LEAF.N.push(nx,ny,nz)}
  LEAF.I.push(o,o+1,o+2,o,o+2,o+3)}
const barkC=(r,g,b)=>{const c=sC(r,g,b);return[c.r,c.g,c.b]};
function branch(pts,r0,r1,col,m){const rad=pts.map((_,i)=>mix(r0,r1,i/(pts.length-1)));tubeAcc(WOOD,pts,rad,m||7,()=>col,true)}
function bez(a,b,c,n,jit,r){const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;const p=new V3(a.x*u*u+2*b.x*u*t+c.x*t*t,a.y*u*u+2*b.y*u*t+c.y*t*t,a.z*u*u+2*b.z*u*t+c.z*t*t);
  if(jit&&i>0&&i<n){p.x+=(r()-.5)*jit;p.y+=(r()-.5)*jit*.6;p.z+=(r()-.5)*jit}o.push(p)}return o}
function acacia(t){const r=lcg(t.s*7919),y0=gH(t.x,t.z),h=t.h,R=t.r,col=barkC(.24,.2,.17),colL=barkC(.3,.25,.2);
  const la=r()*TAU,lean=.06+.08*r(),fork=new V3(t.x+Math.cos(la)*h*lean,y0+h*(.26+.1*r()),t.z+Math.sin(la)*h*lean);
  const tr=.03*h+.04;
  branch(bez(new V3(t.x,y0-.3,t.z),new V3(t.x,y0+h*.12,t.z),fork,6,.05,r),tr*1.25,tr*.8,col,9);
  const nb=2+Math.floor(r()*2.4),tips=[];
  for(let i=0;i<nb;i++){const az=la+i/nb*TAU+(r()-.5)*.9,er=R*(.42+.22*r()),ey=y0+h*(.62+.1*r());
    const end=new V3(t.x+Math.cos(az)*er,ey,t.z+Math.sin(az)*er),ctl=new V3(fork.x+Math.cos(az)*er*.25,mix(fork.y,ey,.75),fork.z+Math.sin(az)*er*.25);
    branch(bez(fork,ctl,end,6,.12,r),tr*.72,tr*.36,col,8);
    const ns=2+Math.floor(r()*2);
    for(let j=0;j<ns;j++){const a2=az+(r()-.5)*1.5,rr3=R*(.75+.25*r()),y2=y0+h*(.8+.07*r());
      const e2=new V3(t.x+Math.cos(a2)*rr3,y2,t.z+Math.sin(a2)*rr3),c2=new V3(mix(end.x,e2.x,.5),Math.max(end.y,y2)+.2,mix(end.z,e2.z,.5));
      const b2=bez(end,c2,e2,4,.18,r);branch(b2,tr*.34,tr*.1,colL,6);tips.push(e2);TWIGS.push({p:b2,r0:tr*.34,r1:tr*.1,t,w:1});
      for(let k=0;k<3;k++){const a3=a2+(r()-.5)*1.8,l3=.6+r()*1.1,e3=new V3(e2.x+Math.cos(a3)*l3,e2.y+.15+r()*.5,e2.z+Math.sin(a3)*l3);
        const tw=[e2,new V3(mix(e2.x,e3.x,.5),mix(e2.y,e3.y,.6)+.05,mix(e2.z,e3.z,.5)),e3];branch(tw,tr*.1,.012,colL,5);tips.push(e3);TWIGS.push({p:tw,r0:tr*.1,r1:.012,t,w:1})}}}
  /* the canopy: flat tiers over the branch tips, the top tier widest, a thinner one below, lower toward the rim */
  const nc=Math.round(R*R*(MOB?7:12)),top=y0+h;Object.assign(CROWN,{x:t.x,y:top-.55,z:t.z,rx:R,ry:.75});
  for(let i=0;i<nc;i++){const a=r()*TAU,u=Math.sqrt(r()),rad=R*u*(.92+.12*Math.sin(a*3+t.s)),tier=r()<.28?1:0;
    const x=t.x+Math.cos(a)*rad,z=t.z+Math.sin(a)*rad*.9,y=top-.12-.5*u*u-tier*(.75+.3*r())+(r()-.5)*.22;
    const g=.72+.32*r(),c=sC(.8*g,.86*g,.55*g);card(x,y,z,1.1+.6*r(),(r()-.5)*.55,r()*TAU,[c.r,c.g,c.b],[.35+.65*u,r()*.85,t.s+a,0]);
    if(y<y0+5.1&&y>y0+3.2&&u>.55)BROWSE.push({x,y,z,t});
    if(tier===0&&u<.75&&i%Math.max(1,nc>>2)===0)PERCH.push({x,y:y+.18,z,t})}
  /* bare dead sprigs poking up through the crown, where a weaver flock perches in the open */
  if(h>4){const q=lcg(t.s*6007+11),ns=Math.round(R*2.6);
    for(let i=0;i<ns;i++){const a=q()*TAU,u=.25+.7*Math.sqrt(q()),rad=R*u,x=t.x+Math.cos(a)*rad,z=t.z+Math.sin(a)*rad*.9,y=top-.3-.5*u*u;
      const l=.9+.7*q(),b=a+(q()-.5)*1.4,p0=new V3(x,y,z),p1=new V3(x+Math.cos(a)*.15,y+.45+.2*q(),z+Math.sin(a)*.15),
        p2=new V3(p1.x+Math.cos(b)*l,p1.y+.05+.2*q(),p1.z+Math.sin(b)*l),pm=new V3(mix(p1.x,p2.x,.45),Math.max(p1.y,p2.y)+.12,mix(p1.z,p2.z,.45)),
        pts=[p0,...bez(new V3(mix(p0.x,p1.x,.6),mix(p0.y,p1.y,.6),mix(p0.z,p1.z,.6)),p1,pm,2,0,q).slice(0,2),...bez(p1.clone().lerp(pm,.5),pm,p2,3,0,q)];
      branch(pts,.024,.007,colL,4);TWIGS.push({p:pts,r0:.024,r1:.007,t,w:1.1})}}
    TWIGS.push({crown:1,t,top,R,w:0})
  for(const p of tips){if(r()<.5)continue;const g=.72+.32*r(),c=sC(.78*g,.85*g,.52*g);card(p.x+(r()-.5)*.6,Math.min(p.y+.12,top-.1),p.z+(r()-.5)*.6,1+.5*r(),(r()-.5)*.5,r()*TAU,[c.r,c.g,c.b],[.8,r()*.85,t.s,0])}}
function baobab(t){const r=lcg(t.s*104729),y0=gH(t.x,t.z),h=t.h,rb=t.r*.4,top=h*.58,NY=16,M=26,o=WOOD.P.length/3;
  for(let j=0;j<=NY;j++){const u=j/NY,y=y0-.4+top*u;
    let rad=rb*(1.08-.1*ss(0,.25,u)+.12*Math.sin(u*Math.PI*.9)-.48*ss(.62,1,u));
    for(let k=0;k<M;k++){const a=k/M*TAU,fl=1+.07*Math.sin(a*9+u*2.2)+.05*Math.sin(a*4+1.3)+.06*(fbm2(a*2.1,u*5,3)-.5);
      const rr3=rad*fl*(1+.12*ss(.3,0,u));WOOD.P.push(t.x+Math.cos(a)*rr3,y,t.z+Math.sin(a)*rr3);
      const c=sC(.52+.06*Math.sin(a*9),.44+.05*Math.sin(a*9),.4);c.multiplyScalar(.85+.25*fbm2(a*3,u*9,2));WOOD.C.push(c.r,c.g,c.b)}}
  for(let j=0;j<NY;j++)for(let k=0;k<M;k++){const a=o+j*M+k,b=o+j*M+(k+1)%M;WOOD.I.push(a,a+M,b,b,a+M,b+M)}
  const ty=y0-.4+top,trad=rb*.62,col=barkC(.5,.43,.39);Object.assign(CROWN,{x:t.x,y:ty+2.2,z:t.z,rx:4.5,ry:2});
  {const c0=WOOD.P.length/3;WOOD.P.push(t.x,ty+.1,t.z);WOOD.C.push(col[0],col[1],col[2]);for(let k=0;k<M;k++)WOOD.I.push(o+NY*M+k,c0,o+NY*M+(k+1)%M)}
  const nb=7;
  for(let i=0;i<nb;i++){const a=i/nb*TAU+r()*.5,st0=new V3(t.x+Math.cos(a)*trad*.6,ty-.3,t.z+Math.sin(a)*trad*.6),L=2.4+1.6*r();
    const e=new V3(st0.x+Math.cos(a)*L,ty+1.2+1.6*r(),st0.z+Math.sin(a)*L),c=new V3(mix(st0.x,e.x,.3),e.y-.2,mix(st0.z,e.z,.3));
    branch(bez(st0,c,e,5,.3,r),.42,.14,col,8);
    for(let j=0;j<3;j++){const a2=a+(r()-.5)*1.6,l2=1+1.2*r(),e2=new V3(e.x+Math.cos(a2)*l2,e.y+.4+.9*r(),e.z+Math.sin(a2)*l2);
      branch(bez(e,new V3(mix(e.x,e2.x,.5),e2.y,mix(e.z,e2.z,.5)),e2,3,.2,r),.14,.04,col,6);if(j===0)PERCH.push({x:e2.x,y:e2.y+.05,z:e2.z,t});
      for(let k=0;k<(MOB?5:8);k++){const g=.8+.3*r(),cc=sC(.62*g,.8*g,.42*g);card(e2.x+(r()-.5)*1.6,e2.y+(r()-.3)*.8,e2.z+(r()-.5)*1.6,1+.5*r(),(r()-.5)*.9,r()*TAU,[cc.r,cc.g,cc.b],[.6,r()*.9,a,1])}}}}
function shrub(x,z,s){const r=lcg(Math.round(x*31+z*17)),y0=gH(x,z),col=barkC(.22,.18,.14);Object.assign(CROWN,{x,y:y0+s*.55,z,rx:s*1.05,ry:s*.75});
  for(let i=0;i<4;i++){const a=r()*TAU,e=new V3(x+Math.cos(a)*s*.6,y0+s*(.6+.4*r()),z+Math.sin(a)*s*.6);branch([new V3(x,y0-.1,z),new V3(mix(x,e.x,.4),mix(y0,e.y,.5),mix(z,e.z,.4)),e],.04*s,.01,col,4)}
  const n=Math.round(s*s*(MOB?18:28));
  for(let i=0;i<n;i++){const a=r()*TAU,u=Math.sqrt(r()),rad=s*(.25+.85*u),yy=y0+s*(.25+.75*Math.sqrt(1-u*u*.8))+(r()-.5)*.3*s;
    const g=.6+.3*r(),c=sC(.55*g,.68*g,.38*g);card(x+Math.cos(a)*rad,yy,z+Math.sin(a)*rad,.55+.4*r()*s,(r()-.5)*1.2,r()*TAU,[c.r,c.g,c.b],[.5,r()*.95,x+z,2])}}
function termite(x,z,h){const r=lcg(Math.round(x*13+z*7)),y0=gH(x,z),pts=[],rad=[];
  for(let i=0;i<=10;i++){const u=i/10;pts.push(new V3(x+Math.sin(u*2.1)*.08*h,y0-.2+u*h,z+Math.cos(u*1.7)*.06*h));rad.push(mix(h*.48,h*.07,Math.pow(u,.8))*(1+.12*Math.sin(u*9)))}
  const o=WOOD.P.length/3;tubeAcc(WOOD,pts,rad,22,(i,u)=>{const c=sC(.6,.39,.26);c.multiplyScalar(.78+.3*(1-u));return[c.r,c.g,c.b]},true);
  for(let i=o;i<WOOD.P.length/3;i++){const X=WOOD.P[i*3],Y=WOOD.P[i*3+1],Z=WOOD.P[i*3+2],dx=X-x,dz=Z-z,l=Math.hypot(dx,dz)||1,
      n=fbm3(X*1.4,Y*1.4,Z*1.4,3)-.5+.16*Math.pow(Math.abs(Math.sin(Math.atan2(dz,dx)*3.5+Y*.35)),3)*ss(y0+h*.9,y0,Y);
    WOOD.P[i*3]+=dx/l*n*.35;WOOD.P[i*3+2]+=dz/l*n*.35;WOOD.P[i*3+1]+=n*.1}
  /* a second chimney leaning off the first */
  const p2=[],r2=[];for(let i=0;i<=6;i++){const u=i/6;p2.push(new V3(x+.35*h*.4+u*.1,y0+h*.25+u*h*.5,z+.2*h*.4));r2.push(mix(h*.17,h*.04,u))}
  tubeAcc(WOOD,p2,r2,10,()=>{const c=sC(.58,.38,.25);return[c.r,c.g,c.b]},true)}
/* hanging roots under the trees: they come out of the island's underside and dangle in the air */
function roots(x,z,n,len,sd){const r=lcg(sd);for(let i=0;i<n;i++){const px=x+(r()-.5)*4,pz=z+(r()-.5)*4;if(!inIsland(px,pz,2))continue;
  const rho=islandF(px,pz),uy=underY(px,pz,rho)+.6,L=len*(.5+.7*r()),pts=[];let cx=px,cz=pz;
  for(let k=0;k<=7;k++){const u=k/7;cx+=(r()-.5)*.35;cz+=(r()-.5)*.35;pts.push(new V3(cx,uy-u*L,cz))}
  const rad=pts.map((_,k)=>mix(.11,.012,k/7));tubeAcc(WOOD,pts,rad,5,()=>barkC(.2,.15,.11),true)}}
for(const t of TREES){if(t.k==="acacia")acacia(t);else baobab(t);roots(t.x,t.z,t.k==="baobab"?9:Math.round(t.h*.8),t.k==="baobab"?5:3.2,t.s)}
for(const[x,z,s]of SHRUBS)shrub(x,z,s);
for(const[x,z,h]of TERMITE)termite(x,z,h);
/* deadwood under the acacias: limbs the elephants broke or the wind brought down, lying in the grass, bleached grey,
   a fork or two still on them */
(function deadwood(){const r=lcg(733);
  for(const t of TREES){if(t.k!=="acacia")continue;const n=t.r>4?2:1;
    for(let i=0;i<n;i++){let x,z,ok=false;for(let k=0;k<12&&!ok;k++){const a=r()*TAU,d=t.r*(.35+.6*r());x=t.x+Math.cos(a)*d;z=t.z+Math.sin(a)*d;
        ok=inIsland(x,z,2.5)&&pondD(x,z)>1.4&&!TREE_EXCL.some(([ex,ez,er])=>Math.hypot(x-ex,z-ez)<er+.6)}
      if(!ok)continue;
      const yaw=r()*TAU,L=1.6+1.8*r(),r0=.07+.05*r(),col=barkC(.4+.04*r(),.36,.31),pts=[];
      for(let k=0;k<=6;k++){const u=k/6,px=x+Math.cos(yaw)*L*(u-.5)+Math.sin(u*3+i)*.08,pz=z+Math.sin(yaw)*L*(u-.5);pts.push(new V3(px,gH(px,pz)+mix(r0,r0*.4,u)*.7,pz))}
      branch(pts,r0,r0*.3,col,5);
      for(let j=0;j<2;j++){const p=pts[2+j*2],a2=yaw+(r()<.5?1:-1)*(.5+.5*r()),l2=.35+.5*r(),e=new V3(p.x+Math.cos(a2)*l2,0,p.z+Math.sin(a2)*l2);
        e.y=gH(e.x,e.z)+.03+.12*r();branch([p,new V3(mix(p.x,e.x,.5),mix(p.y,e.y,.5)+.03,mix(p.z,e.z,.5)),e],r0*.45,r0*.15,col,4)}}}})();
/* fine roots spilling over the lip and down the cliff face, laid on the wall itself (its vertices, pushed out a little) */
(function lipRoots(){const r=lcg(404),P=TER.g.attributes.position,Nn=TER.g.attributes.normal,NT=MOB?62:84,n=MOB?70:170;
  for(let i=0;i<n;i++){const ia=Math.floor(r()*TER.NA),L=3+Math.floor(r()*4),pts=[],rad=[];
    for(let k=0;k<=L;k++){const v=ia*TER.NJ+NT-1+k;_v.fromBufferAttribute(P,v);_v2.fromBufferAttribute(Nn,v);
      _v.addScaledVector(_v2,.05+.02*k);_v.x+=(r()-.5)*.12;_v.z+=(r()-.5)*.12;if(k===L)_v.y-=.25+.4*r();pts.push(_v.clone());rad.push(mix(.035,.008,k/L))}
    tubeAcc(WOOD,pts,rad,3,()=>barkC(.19,.14,.1),true)}})();
/* the wood darkens where little sky reaches it: the foot of a trunk in the grass, and the limbs inside an acacia's crown */
{const P=WOOD.P,C=WOOD.C;for(let i=0;i<P.length/3;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(!inIsland(x,z,0))continue;const g=gH(x,z);if(y<g-1)continue;
  let ao=.6+.4*ss(-.05,.8,y-g);for(const t of TREES){const d=Math.hypot(x-t.x,z-t.z);if(d>=t.r)continue;if(t.k==="baobab")ao=Math.max(ao,.9);else if(y>g+t.h*.55)ao*=.72+.28*ss(.4,1,d/t.r)}
  C[i*3]*=ao;C[i*3+1]*=ao;C[i*3+2]*=ao}}
const woodMesh=new T.Mesh(geoFrom(WOOD.P,null,WOOD.C,WOOD.I),barkM);woodMesh.castShadow=woodMesh.receiveShadow=true;woodMesh.userData.refl=1;W.add(woodMesh);
const leafG=geoFrom(LEAF.P,LEAF.N,LEAF.C,LEAF.I,{uv:{a:LEAF.U,n:2},aL:{a:LEAF.L,n:4}});
const leafMesh=new T.Mesh(leafG,leafM);leafMesh.castShadow=true;leafMesh.receiveShadow=true;leafMesh.customDepthMaterial=leafDepthM;leafMesh.userData.refl=1;W.add(leafMesh);
/* granite: boulders worn round, split and lichened; a few more stick out of the underside */
const rockM=new T.MSM({vertexColors:true,roughness:.86,metalness:0});
/* granite at hand distance: pale feldspar and dark mica grains, crusts of orange and grey-green lichen on the faces that
   look at the sky, rain stains running down the sides, and the odd crack */
rockM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uWet:terU.uWet});
  /* the grain is laid in island metres: pebbles are instances of a unit stone, so theirs comes through the instance matrix */
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vRk;varying float vUp;").replace("#include <begin_vertex>","#include <begin_vertex>\nvRk=position;vUp=normal.y;\n#ifdef USE_INSTANCING\nvRk=(instanceMatrix*vec4(position,1.)).xyz;vUp=normalize(mat3(instanceMatrix)*normal).y;\n#endif");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uWet;varying vec3 vRk;varying float vUp;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 p=vRk;float px=length(fwidth(p)),gr=dn3(p*38.),fe=smoothstep(.62,.8,gr)*fd(px,.03),mi=smoothstep(.34,.18,dn3(p*31.+7.))*fd(px,.03);
      diffuseColor.rgb*=1.+.22*fe-.25*mi;
      float lc=.65*smoothstep(.62,.69,dn3(p*2.4+3.)+.22*(dn3(p*11.)-.5))*smoothstep(.15,.7,vUp)*(.55+.45*smoothstep(.4,.6,dn3(p*.6+9.)));
      vec3 lcC=mix(vec3(.4,.26,.09),vec3(.27,.29,.22),step(.38,dn3(p*.5+1.)))*(.75+.5*dn3(p*24.));
      diffuseColor.rgb=mix(diffuseColor.rgb,lcC,lc*.8);
      float stn=smoothstep(.55,.72,dn3(vec3(p.x*3.,p.y*.35,p.z*3.)))*(1.-vUp*vUp);diffuseColor.rgb*=1.-.3*stn;
      float ck=smoothstep(.012,.0,abs(dn3(p*.8+11.)-.5))*smoothstep(.5,.62,dn3(p*.35+4.))*fd(px,.06);diffuseColor.rgb*=1.-.45*ck;
      diffuseColor.rgb*=1.-.35*uWet;`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {float h=(gr-.5)*.0035*fd(px,.03)+(dn3(p*6.)-.5)*.022*fd(px,.15)+(dn3(p*1.8)-.5)*.05*fd(px,.5)-ck*.012+lc*.003;${DBUMP}}`)
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.95,lc),.42,uWet*(1.-lc));")};
withSoft(rockM,"serRockS");
/* the tops of the kopje's boulders, rasterised from their triangles onto a 10 cm grid: the rock a lion stands, sits or lies on.
   fp marks each boulder's whole footprint, its bulging sides included, for the paths (55-nav.js) */
const RK={x0:9,z0:-4.6,d:.1,nx:126,nz:124};RK.a=new Float32Array(RK.nx*RK.nz).fill(-99);RK.fp=new Uint8Array(RK.nx*RK.nz);
function rkRaster(g,M){const P=g.attributes.position,I=g.index.array,w=new Float32Array(P.count*3),{x0,z0,d,nx,nz,a,fp}=RK;
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(M);w[i*3]=_v.x;w[i*3+1]=_v.y;w[i*3+2]=_v.z}
  for(let t=0;t<I.length;t+=3){const A=I[t]*3,B=I[t+1]*3,C=I[t+2]*3,ax=w[A],ay=w[A+1],az=w[A+2];
    const ux=w[B]-ax,uy=w[B+1]-ay,uz=w[B+2]-az,vx=w[C]-ax,vy=w[C+1]-ay,vz=w[C+2]-az,den=ux*vz-uz*vx;if(Math.abs(den)<1e-9)continue;
    /* only faces that look at the sky carry weight; the steep flanks only mark the footprint */
    const up=Math.abs(den)>.3*Math.hypot(uy*vz-uz*vy,den,ux*vy-uy*vx);
    const i0=Math.max(0,Math.ceil((Math.min(ax,ax+ux,ax+vx)-x0)/d)),i1=Math.min(nx-1,Math.floor((Math.max(ax,ax+ux,ax+vx)-x0)/d)),
      j0=Math.max(0,Math.ceil((Math.min(az,az+uz,az+vz)-z0)/d)),j1=Math.min(nz-1,Math.floor((Math.max(az,az+uz,az+vz)-z0)/d));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=x0+i*d-ax,pz=z0+j*d-az,s=(px*vz-pz*vx)/den,r=(ux*pz-uz*px)/den;
      if(s<-1e-4||r<-1e-4||s+r>1+1e-4)continue;const k=j*nx+i;fp[k]=1;if(up){const y=ay+s*uy+r*vy;if(y>a[k])a[k]=y}}}}
/* the rock's height here, or -99 off it; along a top's edge the higher sample wins, so a foot is never set inside the stone */
function rkH(x,z){const{x0,z0,d,nx,nz,a}=RK,fx=(x-x0)/d,fz=(z-z0)/d;if(fx<0||fz<0||fx>=nx-1||fz>=nz-1)return-99;
  const i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*nx+i,p=a[k],q=a[k+1],r=a[k+nx],s=a[k+nx+1];
  return p>-90&&q>-90&&r>-90&&s>-90?(p*(1-tx)+q*tx)*(1-tz)+(r*(1-tx)+s*tx)*tz:Math.max(p,q,r,s)}
/* what an animal stands on: the ground, or the rock where a boulder top rises above it */
const gS=(x,z)=>Math.max(gH(x,z),rkH(x,z));
(function rocks(){const A=acc(),AU=acc(),M=new T.M4(),q=new Q4(),sc=new V3(),p=new V3();
  const add=(x,y,z,rx,ry,rz,yaw,sd,under,crown)=>{const sm=!under&&Math.max(rx,rz)<1.05,g=under?new T.Sphere(1,MOB?12:16,MOB?8:10):new T.Sphere(1,MOB?(sm?16:22):(sm?20:30),MOB?(sm?10:14):(sm?13:20));const P=g.attributes.position,ja=sd*2.4,jn=new V3(Math.cos(ja),.25*Math.sin(sd*1.7),Math.sin(ja)).normalize(),jd=.62+.12*Math.sin(sd*3.1);
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const n=fbm3(_v.x*1.3+sd,_v.y*1.3,_v.z*1.3,4)-.5,n2=fbm3(_v.x*4+sd,_v.y*4,_v.z*4,2)-.5;
      _v.multiplyScalar(1+.42*n+.1*n2);if(!under&&_v.y<-.35)_v.y=-.35+(_v.y+.35)*.25;if(under&&_v.y>.4)_v.y=.4+(_v.y-.4)*.3;
      /* granite parts along joints: one flat face cut through each boulder, and its crown flaked off in sheets */
      if(!under){const e=_v.x*jn.x+_v.y*jn.y+_v.z*jn.z-jd+.1;if(e>0)_v.addScaledVector(jn,-(e>.2?e-.1:e*e*2.5)*.9);
        if(crown){const w=.24,t=_v.y-crown+w;if(t>2*w)_v.y=crown+(_v.y-crown)*.16;else if(t>0)_v.y-=.84*t*t/(4*w)}
        if(_v.y>.25){const t=(_v.y-.25)/.17,f=t-Math.floor(t);_v.y-=ss(.55,1,f)*.05}}
      P.setXYZ(i,_v.x,_v.y,_v.z)}
    g.computeVertexNormals();q.setFromAxisAngle(_yAx,yaw);sc.set(rx,ry,rz);M.compose(p.set(x,y,z),q,sc);
    accAdd(under?AU:A,g,M,(i,X,Y,Z)=>{const n=fbm3(X*.9+sd,Y*.9,Z*.9,3),up=g.attributes.normal.getY(i),lich=ss(.55,.75,fbm3(X*2.2,Y*2.2,Z*2.2,3))*ss(.2,.8,up);
      const c=sC(.47+.08*n,.44+.06*n,.4+.05*n);c.multiplyScalar(.72+.4*n);if(under)c.multiplyScalar(.75);
      c.lerp(sC(.6,.55,.4),lich*.3);c.lerp(sC(.2,.19,.18),ss(.3,.1,n)*.5);
      /* the foot of a boulder is stained with the soil and the wet it stands in */
      if(!under)c.lerp(sC(.34,.27,.19),ss(.45,0,Y-gH(X,Z))*.6);return[c.r,c.g,c.b]});
    if(!under)rkRaster(g,M)};
  BOULD.forEach(([x,z,rx,ry,rz,yaw,crown,lift],i)=>add(x,gH(x,z)+ry*.42+(lift||0),z,rx,ry,rz,yaw,i+3,false,crown));
  {const{nx,a,fp}=RK;for(let k=nx;k<a.length-nx;k++)if(fp[k]&&a[k]<-90){const n=[a[k-1],a[k+1],a[k-nx],a[k+nx]].filter(v=>v>-90);if(n.length>2)a[k]=n.reduce((s,v)=>s+v,0)/n.length}}
  [[-6,-2],[7,-5],[-14,4],[3,9],[-3,-11],[13,6],[-17,-8],[17,-4]].forEach(([x,z],i)=>{const rho=islandF(x,z),y=underY(x,z,rho);add(x,y+.5,z,rr(1.6,2.8),rr(1.4,2.4),rr(1.6,2.6),rnd()*TAU,i+30,true)});
  const m=new T.Mesh(accGeo(A),rockM);m.castShadow=m.receiveShadow=true;m.userData.refl=1;W.add(m);
  /* the boulders under the island: nothing below them takes a shadow and the pond never sees them */
  const mu=new T.Mesh(accGeo(AU),rockM);mu.receiveShadow=true;mu.userData.L5=1;W.add(mu)})();
/* reeds and sedges along the water's edge */
(function reeds(){const geo=tuftGeo(MOB?6:9,4,23),pts=[];
  for(let i=0;i<(MOB?260:520);i++){const a=rnd()*TAU,k=rr(.86,1.12),x=POND.x+Math.cos(a)*POND.rx*k,z=POND.z+Math.sin(a)*POND.rz*k;const pd=pondD(x,z);
    if(pd<-.9||pd>.7||fbm2(x*.35,z*.35,2)<.45)continue;pts.push([x,z])}
  const im=new T.IM(geo,grM,pts.length),M=new T.M4(),q=new Q4(),s=new V3();
  pts.forEach(([x,z],i)=>{q.setFromAxisAngle(_yAx,rnd()*TAU);s.setScalar(rr(.9,1.7));M.compose(_v.set(x,gH(x,z)-.05,z),q,s);im.setMatrixAt(i,M);im.setColorAt(i,_c1.setRGB(.95,.2,rnd()))});
  im.receiveShadow=true;im.userData.L5=1;W.add(im)})();
/* stones and pebbles: on the kopje's skirts, round the water, along the trails and wherever the ground lies bare. Four
   stones, each only the part above the soil (half buried, so no triangles go underground): a water-worn cobble, an angular
   granite chip split along a joint, a flat slab, and a long knobbly one. Their feet are darkened where the soil and the
   damp meet them */
(function pebbles(){const r=lcg(919),V=[];
  for(let k=0;k<4;k++){const g=new T.Sphere(1,8,3,0,TAU,0,Math.PI*.6),P=g.attributes.position,jn=new V3(Math.cos(k*2.1),.55,Math.sin(k*2.1)).normalize();
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const n=fbm3(_v.x*1.6+k*5,_v.y*1.6,_v.z*1.6,2)-.5;
      if(k===0)_v.multiplyScalar(1+.18*n);
      else if(k===1){_v.multiplyScalar(1+.35*n);const e=_v.dot(jn)-.45;if(e>0)_v.addScaledVector(jn,-e*.85);_v.x*=1.1}
      else if(k===2){_v.multiplyScalar(1+.25*n);_v.y*=.45;_v.x*=1.25}
      else{_v.multiplyScalar(1+.3*n+.12*Math.sin(_v.x*5));_v.x*=1.6;_v.z*=.8}
      if(_v.y<.06){_v.y=Math.min(_v.y,.02)-.08}P.setXYZ(i,_v.x,_v.y*(k===2?1:.8),_v.z)}
    g.deleteAttribute("uv");g.computeVertexNormals();const C=new Float32Array(P.count*3);
    for(let i=0;i<P.count;i++){const y=P.getY(i),c=.2*(.5+.5*ss(-.05,.4,y));C[i*3]=c*1.02;C[i*3+1]=c;C[i*3+2]=c*.96}
    g.setAttribute("color",new T.BA(C,3));V.push(g)}
  const pts=[[],[],[],[]];for(let i=0;i<7000&&pts.reduce((s,a)=>s+a.length,0)<(MOB?200:480);i++){const x=rr(-23,23),z=rr(-18,18);if(!inIsland(x,z,.8)||inBould(x,z,-.1))continue;
    const kp=kopF(x,z),pd=pondD(x,z),bare=ss(.58,.74,fbm2(x*.23+5,z*.23+5,4)),tr=GM.at(x,z,0);
    const w=Math.max(.5*ss(.1,.5,kp),ss(1.8,.2,pd)*ss(-.4,.1,pd)*.7,bare*.5,tr*.35,.06);
    if(r()>w)continue;const v=kp>.08?(r()<.6?1:r()<.5?2:0):pd<1.5?(r()<.6?0:3):Math.floor(r()*4);pts[v].push([x,z,kp>.08?rr(.05,.17):rr(.025,.08)])}
  pts.forEach((L,v)=>{const im=new T.IM(V[v],rockM,L.length),M=new T.M4(),q=new Q4(),sc=new V3();
    L.forEach(([x,z,s0],i)=>{q.setFromAxisAngle(_yAx,r()*TAU).multiply(_q.setFromAxisAngle(_xAx,(r()-.5)*.3));sc.set(s0*rr(.8,1.3),s0,s0*rr(.8,1.3));
      M.compose(_v.set(x,gH(x,z)-s0*.04,z),q,sc);im.setMatrixAt(i,M);const c=rr(.75,1.25);im.setColorAt(i,_c1.setRGB(c*rr(1.02,1.14),c*.97,c*rr(.8,.92)))});
    im.receiveShadow=true;W.add(im)})})();
/* bulrushes standing in the shallows: a stiff stem, a brown cigar of a seed head, a few flag leaves */
(function bulrushes(){const P=[],C=[],B=[],I=[],st=sC(.3,.36,.16),hd=sC(.2,.12,.07),lf=sC(.36,.42,.2);
  const quad=(x0,y0,x1,y1,w,c,b0,b1,dz)=>{const o=P.length/3;P.push(x0-w,y0,0,x0+w,y0,0,x1-w*.3,y1,dz||0,x1+w*.3,y1,dz||0);for(let k=0;k<4;k++)C.push(c.r,c.g,c.b);B.push(b0,b0,b1,b1);I.push(o,o+1,o+3,o,o+3,o+2)};
  quad(0,0,0,1.15,.007,st,0,.95);
  {const M=7,R=[.009,.016,.017,.016,.01],o=P.length/3;for(let j=0;j<R.length;j++)for(let k=0;k<M;k++){const a=k/M*TAU;P.push(Math.cos(a)*R[j],.88+j*.04,Math.sin(a)*R[j]);C.push(hd.r,hd.g,hd.b);B.push(.9,.9)}
    for(let j=0;j<R.length-1;j++)for(let k=0;k<M;k++){const a=o+j*M+k,b=o+j*M+(k+1)%M;I.push(a,a+M,b,b,a+M,b+M)}}
  for(let l=0;l<3;l++){const a=l*2.1+.4,o=P.length/3,dx=Math.cos(a),dz=Math.sin(a);
    const w=.011,tx=-dz*w,tz=dx*w;
    P.push(-tx,0,-tz,tx,0,tz,dx*.1-tx*.8,.55,dz*.1-tz*.8,dx*.1+tx*.8,.55,dz*.1+tz*.8,dx*.26,.92,dz*.26);for(let k=0;k<5;k++)C.push(lf.r,lf.g,lf.b);B.push(0,0,.6,.6,1);
    I.push(o,o+1,o+3,o,o+3,o+2,o+2,o+3,o+4)}
  const g=geoFrom(P,null,C,I,{aB:{a:B,n:2}});
  const m=new T.LAM({vertexColors:true,side:2});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uT:grU.uT,uWD:grU.uWD,uWS:grU.uWS});
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uT,uWS;uniform vec2 uWD;attribute vec2 aB;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vec3 ip=instanceMatrix[3].xyz;float b=aB.x*aB.x*(.04+.12*uWS)*(1.2+sin(uT*1.7+ip.x*1.3+ip.z));transformed.x+=uWD.x*b;transformed.z+=uWD.y*b;`)
      .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.6));")};
  withSoft(m,"serBulrushS");
  const pts=[];for(let i=0;i<4000&&pts.length<(MOB?60:150);i++){const a=rnd()*TAU,k=rr(.8,1.08),x=POND.x+Math.cos(a)*POND.rx*k,z=POND.z+Math.sin(a)*POND.rz*k,pd=pondD(x,z);
    if(pd<-1.1||pd>.25||fbm2(x*.5+3,z*.5,2)<.5)continue;pts.push([x,z])}
  const im=new T.IM(g,m,pts.length),M=new T.M4(),q=new Q4(),sc=new V3();
  pts.forEach(([x,z],i)=>{q.setFromAxisAngle(_yAx,rnd()*TAU);sc.setScalar(rr(.75,1.25));M.compose(_v.set(x,gH(x,z)-.03,z),q,sc);im.setMatrixAt(i,M)});
  im.receiveShadow=true;im.userData.refl=1;W.add(im)})();
/* the sward does not stop at the lip: tufts lean out over the edge and droop, so the rim is ragged, not cut */
(function fringe(){const n=MOB?220:520,im=new T.IM(GRASS.geo[2],grCM,n),M=new T.M4(),q=new Q4(),qt=new Q4(),sc=new V3(),ax=new V3();let k=0;
  for(let i=0;i<n;i++){const a=i/n*TAU+(rnd()-.5)*.012,R=rimR(a)*rr(.975,.99),x=Math.cos(a)*R,z=Math.sin(a)*R;
    if(pondD(x,z)<1||kopF(x,z)>.35)continue;
    ax.set(-Math.sin(a),0,Math.cos(a));qt.setFromAxisAngle(ax,-rr(.5,1.1));q.setFromAxisAngle(_yAx,rnd()*TAU).premultiply(qt);
    sc.setScalar(rr(.55,1.05));M.compose(_v.set(x,gH(x,z)-.03,z),q,sc);im.setMatrixAt(k,M);im.setColorAt(k,_c1.setRGB(rnd(),rnd()*.4,rnd()));k++}
  im.count=k;im.receiveShadow=true;im.userData.L5=1;W.add(im)})();
UPD.push((dt,t)=>{trU.uT.value=t;trU.uWD.value.set(WIND.x,WIND.z);trU.uWS.value=cl(WIND.d,0,1.2);
  trU.uLf.value=.55+.45*SEA.lf;trU.uLfB.value=ss(.45,.9,SEA.lf)*1.05;trU.uLfS.value=.5+.5*SEA.lf;trU.uG.value=.4+.6*SEA.gE});
