/* ---------------- trees, shrubs, termite mounds, granite, reeds, roots ----------------
   Umbrella-thorn acacias (Vachellia tortilis): a short trunk forks low into leaning limbs that spread into near-horizontal
   branches, and the fine leaves sit on them in flat tiers, the classic table top. The baobab: a swollen, fluted bottle of a
   trunk with stubby crooked branches, leafless through the dry season. All wood is one mesh, all foliage one mesh of leaf
   cards (canvas-painted leaflet sprays) that sway with the wind and thin out as the dry season goes on; their shadows thin
   with them. */
const trU={uT:{value:0},uWD:{value:new T.V2(1,0)},uWS:{value:.35},uLf:{value:1},uLfB:{value:1},uLfS:{value:1},uG:{value:.5},uSunV:grU.uSunV,uSunC:grU.uSunC,uNt:grU.uNt};
const leafTex=(()=>{const N=256,c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d"),r=lcg(77);
  x.clearRect(0,0,N,N);
  for(let s=0;s<22;s++){const cx=N*(.15+.7*r()),cy=N*(.15+.7*r()),a=r()*TAU,L=N*(.18+.2*r());
    x.strokeStyle="rgba(110,86,60,.9)";x.lineWidth=1.2;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);x.stroke();
    for(let k=0;k<26;k++){const t=k/26,px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t;
      for(const sd of[-1,1]){const aa=a+sd*(1.1+.3*r()),l=4+7*r();const g=Math.floor(160+60*r()),rr2=Math.floor(120+50*r()),b=Math.floor(60+40*r());
        x.fillStyle=`rgba(${rr2},${g},${b},.95)`;x.beginPath();x.ellipse(px+Math.cos(aa)*l*.6,py+Math.sin(aa)*l*.6,l*.55,1.6+r(),aa,0,TAU);x.fill()}}}
  const t=new T.CTex(c);t.colorSpace="srgb";t.anisotropy=MOB?2:4;t.needsUpdate=true;return t})();
const LEAF_VS=`uniform float uT,uWS,uLf,uLfB,uLfS;uniform vec2 uWD;attribute vec4 aL;varying float vKeep;`;
const LEAF_BV=`{float lf=aL.w<.5?uLf:aL.w<1.5?uLfB:uLfS;vKeep=lf-aL.y;
  float s=aL.x*(.03+.16*uWS);float ph=uT*(1.1+.9*uWS)+aL.z;
  transformed.x+=uWD.x*s*(1.+sin(ph))+sin(ph*2.3+position.y)*s*.35;transformed.z+=uWD.y*s*(1.+sin(ph))+cos(ph*1.9+position.x)*s*.35;
  transformed.y+=sin(ph*1.7+position.z)*s*.25;}`;
const leafM=new T.LAM({map:leafTex,alphaTest:.45,side:2,vertexColors:true});
leafM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,trU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+LEAF_VS).replace("#include <begin_vertex>","#include <begin_vertex>\n"+LEAF_BV)
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.7));");
  sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);")
    .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {vec3 vd=normalize(-vViewPosition);float bk=pow(max(dot(vd,uSunV),0.),4.);totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*bk*.9+.08)*(1.-uNt);}`)
    .replace("#include <common>","#include <common>\nuniform float uG,uNt;uniform vec3 uSunV,uSunC;varying float vKeep;")
    .replace("#include <map_fragment>","if(vKeep<0.)discard;\n#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(1.25,.95,.45),vec3(1.),uG);")};
withSoft(leafM,"serLeafS");
const leafDepthM=new T.SM({uniforms:Object.assign({map:{value:leafTex}},trU),side:2,
  vertexShader:`${LEAF_VS}varying vec2 vUv;void main(){vUv=uv;vec3 transformed=position;${LEAF_BV}gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
  fragmentShader:`#include <packing>
    uniform sampler2D map;varying vec2 vUv;varying float vKeep;void main(){if(vKeep<0.||texture2D(map,vUv).a<.45)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`});
const barkM=withSoft(new T.MSM({vertexColors:true,roughness:.93,metalness:0}),"serBarkS");
const WOOD=acc(),LEAF={P:[],U:[],C:[],L:[],I:[]},BROWSE=[],PERCH=[];
function card(cx,cy,cz,sz,tilt,yaw,col,lw){const o=LEAF.P.length/3,ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(tilt),st2=Math.sin(tilt);
  const ux=ca*sz,uz=sa*sz,vx=-sa*sz*ct,vy=st2*sz,vz=ca*sz*ct;
  for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){LEAF.P.push(cx+(ux*a+vx*b)*.5,cy+vy*b*.5,cz+(uz*a+vz*b)*.5);LEAF.U.push((a+1)/2,(b+1)/2);LEAF.C.push(col[0],col[1],col[2]);LEAF.L.push(...lw)}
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
      branch(bez(end,c2,e2,4,.18,r),tr*.34,tr*.1,colL,6);tips.push(e2);
      for(let k=0;k<3;k++){const a3=a2+(r()-.5)*1.8,l3=.6+r()*1.1,e3=new V3(e2.x+Math.cos(a3)*l3,e2.y+.15+r()*.5,e2.z+Math.sin(a3)*l3);
        branch([e2,new V3(mix(e2.x,e3.x,.5),mix(e2.y,e3.y,.6)+.05,mix(e2.z,e3.z,.5)),e3],tr*.1,.012,colL,5);tips.push(e3)}}}
  /* the canopy: flat tiers over the branch tips, the top tier widest, a thinner one below, lower toward the rim */
  const nc=Math.round(R*R*(MOB?5.5:8.5)),top=y0+h;
  for(let i=0;i<nc;i++){const a=r()*TAU,u=Math.sqrt(r()),rad=R*u*(.92+.12*Math.sin(a*3+t.s)),tier=r()<.28?1:0;
    const x=t.x+Math.cos(a)*rad,z=t.z+Math.sin(a)*rad*.9,y=top-.12-.5*u*u-tier*(.75+.3*r())+(r()-.5)*.22;
    const g=.72+.32*r(),c=sC(.8*g,.86*g,.55*g);card(x,y,z,1.1+.6*r(),(r()-.5)*.55,r()*TAU,[c.r,c.g,c.b],[.35+.65*u,r()*.85,t.s+a,0]);
    if(y<y0+5.1&&y>y0+3.2&&u>.55)BROWSE.push({x,y,z,t});
    if(tier===0&&u<.75&&i%Math.max(1,nc>>2)===0)PERCH.push({x,y:y+.18,z,t})}
  for(const p of tips){if(r()<.5)continue;const g=.72+.32*r(),c=sC(.78*g,.85*g,.52*g);card(p.x+(r()-.5)*.6,Math.min(p.y+.12,top-.1),p.z+(r()-.5)*.6,1+.5*r(),(r()-.5)*.5,r()*TAU,[c.r,c.g,c.b],[.8,r()*.85,t.s,0])}}
function baobab(t){const r=lcg(t.s*104729),y0=gH(t.x,t.z),h=t.h,rb=t.r*.4,top=h*.58,NY=16,M=26,o=WOOD.P.length/3;
  for(let j=0;j<=NY;j++){const u=j/NY,y=y0-.4+top*u;
    let rad=rb*(1.08-.1*ss(0,.25,u)+.12*Math.sin(u*Math.PI*.9)-.48*ss(.62,1,u));
    for(let k=0;k<M;k++){const a=k/M*TAU,fl=1+.07*Math.sin(a*9+u*2.2)+.05*Math.sin(a*4+1.3)+.06*(fbm2(a*2.1,u*5,3)-.5);
      const rr3=rad*fl*(1+.12*ss(.3,0,u));WOOD.P.push(t.x+Math.cos(a)*rr3,y,t.z+Math.sin(a)*rr3);
      const c=sC(.52+.06*Math.sin(a*9),.44+.05*Math.sin(a*9),.4);c.multiplyScalar(.85+.25*fbm2(a*3,u*9,2));WOOD.C.push(c.r,c.g,c.b)}}
  for(let j=0;j<NY;j++)for(let k=0;k<M;k++){const a=o+j*M+k,b=o+j*M+(k+1)%M;WOOD.I.push(a,a+M,b,b,a+M,b+M)}
  const ty=y0-.4+top,trad=rb*.62,col=barkC(.5,.43,.39);
  {const c0=WOOD.P.length/3;WOOD.P.push(t.x,ty+.1,t.z);WOOD.C.push(col[0],col[1],col[2]);for(let k=0;k<M;k++)WOOD.I.push(o+NY*M+k,c0,o+NY*M+(k+1)%M)}
  const nb=7;
  for(let i=0;i<nb;i++){const a=i/nb*TAU+r()*.5,st0=new V3(t.x+Math.cos(a)*trad*.6,ty-.3,t.z+Math.sin(a)*trad*.6),L=2.4+1.6*r();
    const e=new V3(st0.x+Math.cos(a)*L,ty+1.2+1.6*r(),st0.z+Math.sin(a)*L),c=new V3(mix(st0.x,e.x,.3),e.y-.2,mix(st0.z,e.z,.3));
    branch(bez(st0,c,e,5,.3,r),.42,.14,col,8);
    for(let j=0;j<3;j++){const a2=a+(r()-.5)*1.6,l2=1+1.2*r(),e2=new V3(e.x+Math.cos(a2)*l2,e.y+.4+.9*r(),e.z+Math.sin(a2)*l2);
      branch(bez(e,new V3(mix(e.x,e2.x,.5),e2.y,mix(e.z,e2.z,.5)),e2,3,.2,r),.14,.04,col,6);if(j===0)PERCH.push({x:e2.x,y:e2.y+.05,z:e2.z,t});
      for(let k=0;k<(MOB?5:8);k++){const g=.8+.3*r(),cc=sC(.62*g,.8*g,.42*g);card(e2.x+(r()-.5)*1.6,e2.y+(r()-.3)*.8,e2.z+(r()-.5)*1.6,1+.5*r(),(r()-.5)*.9,r()*TAU,[cc.r,cc.g,cc.b],[.6,r()*.9,a,1])}}}}
function shrub(x,z,s){const r=lcg(Math.round(x*31+z*17)),y0=gH(x,z),col=barkC(.22,.18,.14);
  for(let i=0;i<4;i++){const a=r()*TAU,e=new V3(x+Math.cos(a)*s*.6,y0+s*(.6+.4*r()),z+Math.sin(a)*s*.6);branch([new V3(x,y0-.1,z),new V3(mix(x,e.x,.4),mix(y0,e.y,.5),mix(z,e.z,.4)),e],.04*s,.01,col,4)}
  const n=Math.round(s*s*(MOB?18:28));
  for(let i=0;i<n;i++){const a=r()*TAU,u=Math.sqrt(r()),rad=s*(.25+.85*u),yy=y0+s*(.25+.75*Math.sqrt(1-u*u*.8))+(r()-.5)*.3*s;
    const g=.6+.3*r(),c=sC(.55*g,.68*g,.38*g);card(x+Math.cos(a)*rad,yy,z+Math.sin(a)*rad,.55+.4*r()*s,(r()-.5)*1.2,r()*TAU,[c.r,c.g,c.b],[.5,r()*.95,x+z,2])}}
function termite(x,z,h){const r=lcg(Math.round(x*13+z*7)),y0=gH(x,z),pts=[],rad=[];
  for(let i=0;i<=10;i++){const u=i/10;pts.push(new V3(x+Math.sin(u*2.1)*.08*h,y0-.2+u*h,z+Math.cos(u*1.7)*.06*h));rad.push(mix(h*.48,h*.07,Math.pow(u,.8))*(1+.12*Math.sin(u*9)))}
  const o=WOOD.P.length/3;tubeAcc(WOOD,pts,rad,14,(i,u)=>{const c=sC(.6,.35,.2);c.multiplyScalar(.8+.3*(1-u));return[c.r,c.g,c.b]},true);
  for(let i=o;i<WOOD.P.length/3;i++){const X=WOOD.P[i*3],Y=WOOD.P[i*3+1],Z=WOOD.P[i*3+2],n=fbm3(X*1.4,Y*1.4,Z*1.4,3)-.5,dx=X-x,dz=Z-z,l=Math.hypot(dx,dz)||1;
    WOOD.P[i*3]+=dx/l*n*.35;WOOD.P[i*3+2]+=dz/l*n*.35;WOOD.P[i*3+1]+=n*.1}
  /* a second chimney leaning off the first */
  const p2=[],r2=[];for(let i=0;i<=6;i++){const u=i/6;p2.push(new V3(x+.35*h*.4+u*.1,y0+h*.25+u*h*.5,z+.2*h*.4));r2.push(mix(h*.17,h*.04,u))}
  tubeAcc(WOOD,p2,r2,9,()=>{const c=sC(.58,.34,.2);return[c.r,c.g,c.b]},true)}
/* hanging roots under the trees: they come out of the island's underside and dangle in the air */
function roots(x,z,n,len,sd){const r=lcg(sd);for(let i=0;i<n;i++){const px=x+(r()-.5)*4,pz=z+(r()-.5)*4;if(!inIsland(px,pz,2))continue;
  const rho=islandF(px,pz),uy=underY(px,pz,rho)+.6,L=len*(.5+.7*r()),pts=[];let cx=px,cz=pz;
  for(let k=0;k<=7;k++){const u=k/7;cx+=(r()-.5)*.35;cz+=(r()-.5)*.35;pts.push(new V3(cx,uy-u*L,cz))}
  const rad=pts.map((_,k)=>mix(.11,.012,k/7));tubeAcc(WOOD,pts,rad,5,()=>barkC(.2,.15,.11),true)}}
for(const t of TREES){if(t.k==="acacia")acacia(t);else baobab(t);roots(t.x,t.z,t.k==="baobab"?9:Math.round(t.h*.8),t.k==="baobab"?5:3.2,t.s)}
for(const[x,z,s]of SHRUBS)shrub(x,z,s);
for(const[x,z,h]of TERMITE)termite(x,z,h);
const woodMesh=new T.Mesh(geoFrom(WOOD.P,null,WOOD.C,WOOD.I),barkM);woodMesh.castShadow=woodMesh.receiveShadow=true;woodMesh.userData.refl=1;W.add(woodMesh);
const leafG=geoFrom(LEAF.P,null,LEAF.C,LEAF.I,{uv:{a:LEAF.U,n:2},aL:{a:LEAF.L,n:4}});
{const N=leafG.attributes.normal;for(let i=0;i<N.count;i++)N.setXYZ(i,N.getX(i)*.3,Math.abs(N.getY(i))*.7+.3,N.getZ(i)*.3);}
const leafMesh=new T.Mesh(leafG,leafM);leafMesh.castShadow=true;leafMesh.receiveShadow=true;leafMesh.customDepthMaterial=leafDepthM;leafMesh.userData.refl=1;W.add(leafMesh);
/* granite: boulders worn round, split and lichened; a few more stick out of the underside */
const rockM=withSoft(new T.MSM({vertexColors:true,roughness:.88,metalness:0}),"serRockS");
(function rocks(){const A=acc(),M=new T.M4(),q=new Q4(),sc=new V3(),p=new V3();
  const add=(x,y,z,rx,ry,rz,yaw,sd,under)=>{const g=new T.Sphere(1,MOB?22:30,MOB?14:20);const P=g.attributes.position;
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const n=fbm3(_v.x*1.3+sd,_v.y*1.3,_v.z*1.3,4)-.5,n2=fbm3(_v.x*4+sd,_v.y*4,_v.z*4,2)-.5;
      _v.multiplyScalar(1+.42*n+.1*n2);if(!under&&_v.y<-.35)_v.y=-.35+(_v.y+.35)*.25;if(under&&_v.y>.4)_v.y=.4+(_v.y-.4)*.3;
      /* a split: one plane cut through some boulders */
      P.setXYZ(i,_v.x,_v.y,_v.z)}
    g.computeVertexNormals();q.setFromAxisAngle(_yAx,yaw);sc.set(rx,ry,rz);M.compose(p.set(x,y,z),q,sc);
    accAdd(A,g,M,(i,X,Y,Z)=>{const n=fbm3(X*.9+sd,Y*.9,Z*.9,3),up=g.attributes.normal.getY(i),lich=ss(.55,.75,fbm3(X*2.2,Y*2.2,Z*2.2,3))*ss(.2,.8,up);
      const c=sC(.5+.08*n,.46+.06*n,.42+.05*n);c.multiplyScalar(.72+.4*n);if(under)c.multiplyScalar(.75);
      c.lerp(sC(.6,.55,.4),lich*.3);c.lerp(sC(.2,.19,.18),ss(.3,.1,n)*.5);return[c.r,c.g,c.b]})};
  BOULD.forEach(([x,z,rx,ry,rz,yaw],i)=>add(x,gH(x,z)+ry*.42,z,rx,ry,rz,yaw,i+3,false));
  [[-6,-2],[7,-5],[-14,4],[3,9],[-3,-11],[13,6],[-17,-8],[17,-4]].forEach(([x,z],i)=>{const rho=islandF(x,z),y=underY(x,z,rho);add(x,y+.5,z,rr(1.6,2.8),rr(1.4,2.4),rr(1.6,2.6),rnd()*TAU,i+30,true)});
  const m=new T.Mesh(accGeo(A),rockM);m.castShadow=m.receiveShadow=true;m.userData.refl=1;W.add(m)})();
/* reeds and sedges along the water's edge */
(function reeds(){const geo=tuftGeo(MOB?6:9,4,23),pts=[];
  for(let i=0;i<(MOB?260:520);i++){const a=rnd()*TAU,k=rr(.86,1.12),x=POND.x+Math.cos(a)*POND.rx*k,z=POND.z+Math.sin(a)*POND.rz*k;const pd=pondD(x,z);
    if(pd<-.9||pd>.7||fbm2(x*.35,z*.35,2)<.45)continue;pts.push([x,z])}
  const im=new T.IM(geo,grM,pts.length),M=new T.M4(),q=new Q4(),s=new V3();
  pts.forEach(([x,z],i)=>{q.setFromAxisAngle(_yAx,rnd()*TAU);s.setScalar(rr(.9,1.7));M.compose(_v.set(x,gH(x,z)-.05,z),q,s);im.setMatrixAt(i,M);im.setColorAt(i,_c1.setRGB(.95,.2,rnd()))});
  im.receiveShadow=true;im.userData.L5=1;W.add(im)})();
UPD.push((dt,t)=>{trU.uT.value=t;trU.uWD.value.set(WIND.x,WIND.z);trU.uWS.value=cl(WIND.d,0,1.2);
  trU.uLf.value=.55+.45*SEA.lf;trU.uLfB.value=ss(.45,.9,SEA.lf)*1.05;trU.uLfS.value=.5+.5*SEA.lf;trU.uG.value=.4+.6*SEA.gE});
