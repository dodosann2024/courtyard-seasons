/* ---------------- what lies on the ground: litter, dung, bones, and the shade at the foot of things ----------------
   Fallen leaves and pods: small cards in a painted atlas (the umbrella thorn's coiled pods, sprays of its dry leaflets, the
   broad leaves the shrubs drop, broken thorny twigs), thick under the crowns and the shrubs, a few blown out over the grass.
   Dung: elephants' heaps of fibrous boli, zebras' clumps of kidney-shaped balls, buffaloes' broad flattened pats, fresh and dark
   or old and bleached, along the trails and round the water. A wildebeest the lions killed a season ago, picked clean and
   bleaching, and odd bones carried off and dropped about the plain. Under every trunk, boulder, mound, shrub and fallen limb
   a soft contact shadow where the sky's light cannot reach the soil. */
(function litter(){const N=256,cv=document.createElement("canvas");cv.width=cv.height=N;const x=cv.getContext("2d"),r=lcg(5151),H=N/2;
  x.clearRect(0,0,N,N);
  /* 0: coiled pods, three to a cell */
  for(let k=0;k<3;k++){const cx=H*(.3+.4*(k%2))+(k>1?H*.18:0),cy=H*(.3+.38*(k>>1))+(k===1?H*.1:0),R=H*.16;
    for(let i=0;i<46;i++){const t=i/45,a=t*TAU*1.25+k,rad=R*(.35+.65*t),px=cx+Math.cos(a)*rad,py=cy+Math.sin(a)*rad*.8,v=.75+.25*Math.sin(t*20);
      x.fillStyle=`rgba(${(150*v)|0},${(104*v)|0},${(58*v)|0},1)`;x.beginPath();x.ellipse(px,py,H*.045,H*.03,a,0,TAU);x.fill()}}
  /* 1: dry leaflet sprays */
  for(let s=0;s<5;s++){const cx=H+H*(.2+.6*r()),cy=H*(.2+.6*r()),a=r()*TAU,L=H*(.25+.2*r());
    x.strokeStyle="rgba(92,70,48,1)";x.lineWidth=1.2;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);x.stroke();
    for(let q=0;q<10;q++){const t=(q+.5)/10,px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t;for(const sd of[-1,1]){const la=a+sd*1.1,ll=H*.05,v=.7+.4*r();
      x.fillStyle=`rgba(${Math.min(255,176*v)|0},${(140*v)|0},${(70*v)|0},1)`;x.beginPath();x.ellipse(px+Math.cos(la)*ll*.6,py+Math.sin(la)*ll*.6,ll*.6,H*.016,la,0,TAU);x.fill()}}}
  /* 2: broad dry leaves */
  for(let s=0;s<4;s++){const cx=H*(.28+.44*(s%2)),cy=H+H*(.28+.44*(s>>1)),a=r()*TAU,L=H*.2,v=.65+.45*r();
    x.save();x.translate(cx,cy);x.rotate(a);x.fillStyle=`rgba(${(150*v)|0},${(98*v)|0},${(52*v)|0},1)`;x.beginPath();x.moveTo(-L,0);
    x.quadraticCurveTo(0,-L*.62,L,0);x.quadraticCurveTo(0,L*.62,-L,0);x.fill();x.strokeStyle=`rgba(${(96*v)|0},${(62*v)|0},${(34*v)|0},1)`;x.lineWidth=1.4;
    x.beginPath();x.moveTo(-L,0);x.lineTo(L,0);for(let i=1;i<5;i++){const u=-L+i*L*.4;x.moveTo(u,0);x.lineTo(u+L*.2,-L*.3);x.moveTo(u,0);x.lineTo(u+L*.2,L*.3)}x.stroke();x.restore()}
  /* 3: broken twigs with their white thorns */
  for(let s=0;s<4;s++){const cx=H+H*(.2+.6*r()),cy=H+H*(.2+.6*r()),a=r()*TAU,L=H*(.3+.25*r());
    x.strokeStyle="rgba(78,58,42,1)";x.lineWidth=2.4;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a)*L,cy+Math.sin(a)*L);x.stroke();
    x.strokeStyle="rgba(230,222,200,1)";x.lineWidth=1;for(let q=1;q<5;q++){const t=q/5,px=cx+Math.cos(a)*L*t,py=cy+Math.sin(a)*L*t,ta=a+(q&1?1:-1)*1.1;
      x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(ta)*H*.06,py+Math.sin(ta)*H*.06);x.stroke()}}
  const tex=new T.CTex(cv);tex.colorSpace="srgb";tex.anisotropy=MOB?2:4;tex.needsUpdate=true;
  const m=new T.LAM({map:tex,alphaTest:.5,side:2});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vTn;")
      .replace("#include <uv_vertex>","#include <uv_vertex>\n#ifdef USE_INSTANCING_COLOR\n{float c=floor(instanceColor.r+.001);vMapUv=(uv+vec2(mod(c,2.),floor(c*.5)))*.5;vTn=vec3(fract(instanceColor.r)*2.,instanceColor.g,instanceColor.b);}\n#endif");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vTn;").replace("#include <color_fragment>","diffuseColor.rgb*=vTn;")};
  withSoft(m,"serLitter");
  const n=MOB?420:900,im=new T.IM(new T.Plane(1,1).rotateX(-Math.PI/2),m,n),M=new T.M4(),q=new Q4(),q2=new Q4(),sc=new V3(),nn=new V3();let k=0;
  for(let i=0;i<n*6&&k<n;i++){let px,pz,cell,s0;const u=r();
    if(u<.62){const t=TREES[Math.floor(r()*TREES.length)];if(t.k==="baobab"&&r()<.6)continue;const a=r()*TAU,d=t.r*Math.sqrt(r())*1.05;px=t.x+Math.cos(a)*d;pz=t.z+Math.sin(a)*d;
      cell=t.k==="baobab"?2:r()<.4?0:r()<.7?1:3;s0=cell===0?.11:cell===3?.16:.12}
    else if(u<.9){const[sx,sz,ss0]=SHRUBS[Math.floor(r()*SHRUBS.length)],a=r()*TAU,d=ss0*1.3*Math.sqrt(r());px=sx+Math.cos(a)*d;pz=sz+Math.sin(a)*d;cell=r()<.75?2:3;s0=.1}
    else{px=rr(-22,22);pz=rr(-17,17);cell=Math.floor(r()*4);s0=.1}
    if(!inIsland(px,pz,.5)||pondD(px,pz)<.4||inBould(px,pz,0)||rkH(px,pz)>-90)continue;
    gN(px,pz,nn);q2.setFromUnitVectors(_yAx,nn);q.setFromAxisAngle(_yAx,r()*TAU).premultiply(q2);const sz=s0*(.7+.6*r());sc.set(sz,1,sz);
    M.compose(_v.set(px,gH(px,pz)+.004+.006*r(),pz),q,sc);im.setMatrixAt(k,M);const v=.75+.4*r();im.setColorAt(k,_c1.setRGB(cell+cl(v,0,1.98)/2,v*(.95+.1*r()),v*(.9+.15*r())));k++}
  im.count=k;im.receiveShadow=true;im.userData.L5=1;W.add(im)})();
/* bone and dung share a matte material: the grain comes from the vertex colours, a fine pitting from the shader */
const lyM=new T.MSM({vertexColors:true,roughness:.92,metalness:0,side:2});
lyM.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vLy;").replace("#include <begin_vertex>","#include <begin_vertex>\nvLy=position;\n#ifdef USE_INSTANCING\nvLy=(instanceMatrix*vec4(position,1.)).xyz;\n#endif");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vLy;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      {float px=length(fwidth(vLy)),f=dn3(vLy*vec3(60.,60.,60.)),s=dn3(vLy*9.);diffuseColor.rgb*=(.86+.28*f*fd(px,.02))*(.9+.2*s);}`)};
withSoft(lyM,"serLyS");
const _qe=new Q4(),qE=(x,y,z)=>_q.setFromAxisAngle(_yAx,y).multiply(_qe.setFromAxisAngle(_xAx,x)).multiply(_qe.setFromAxisAngle(_zAx,z));
const lump=(sd,a,b,c)=>{const g=new T.Sphere(1,a||5,b||3),P=g.attributes.position;
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);_v.multiplyScalar(1+.3*(fbm3(_v.x*2+sd,_v.y*2,_v.z*2,2)-.5));if(c&&_v.y<-c)_v.y=-c;P.setXYZ(i,_v.x,_v.y,_v.z)}
  g.deleteAttribute("uv");return g};
(function dung(){const r=lcg(8181);
  /* one heap of each kind, in unit-ish metres; per-instance colour gives the age */
  const heap=(n,sx,sy,sz,spread,sd,tone,flat)=>{const A=acc(),M=new T.M4();
    for(let i=0;i<n;i++){const a=r()*TAU,d=spread*Math.sqrt(r()),g=lump(sd+i,flat?8:5,3,flat?.15:.4),s=.8+.4*r();
      qE((r()-.5)*.8,r()*TAU,(r()-.5)*.8);_v2.set(sx*s,sy*s*(flat?.35:1),sz*s);
      M.compose(_v.set(Math.cos(a)*d,sy*s*(flat?.1:.55)+(i>n*.6?sy*.7:0),Math.sin(a)*d),_q,_v2);
      accAdd(A,g,M,(k,X,Y,Z)=>{const f=fbm3(X*40+sd,Y*40,Z*40,2),c=sC(tone[0]*(.8+.4*f),tone[1]*(.8+.4*f),tone[2]*(.8+.4*f));return[c.r,c.g,c.b]})}
    return accGeo(A)};
  const kinds=[{g:heap(6,.09,.075,.1,.12,1,[.42,.36,.22]),n:MOB?5:8,where:"trail"},{g:heap(6,.05,.042,.056,.06,9,[.25,.21,.11]),n:MOB?7:12,where:"pond"},
    {g:heap(1,.12,.05,.11,0,17,[.33,.28,.17],1),n:MOB?8:14,where:"lawn"}];
  for(const K of kinds){const im=new T.IM(K.g,lyM,K.n),M=new T.M4(),sc=new V3();let k=0;
    for(let i=0;i<4000&&k<K.n;i++){let x,z;
      if(K.where==="trail"){const T0=TRL[Math.floor(r()*TRL.length)],p=T0[Math.floor(r()*T0.length)];x=p[0]+(r()-.5)*.8;z=p[1]+(r()-.5)*.8}
      else if(K.where==="pond"){const a=r()*TAU,kk=rr(1.08,1.45);x=POND.x+Math.cos(a)*POND.rx*kk;z=POND.z+Math.sin(a)*POND.rz*kk}
      else{x=rr(-20,18);z=rr(-14,16)}
      if(!inIsland(x,z,1)||pondD(x,z)<.7||inBould(x,z,.2)||kopF(x,z)>.2||GM2.at(x,z,1)>.15||TREE_EXCL.some(([ex,ez,er])=>Math.hypot(x-ex,z-ez)<er+.3))continue;
      _q.setFromAxisAngle(_yAx,r()*TAU);sc.setScalar(.8+.45*r());M.compose(_v.set(x,gH(x,z)-.01,z),_q,sc);im.setMatrixAt(k,M);
      const old=r(),v=mix(.85,1.35,old);im.setColorAt(k,_c1.setRGB(v,v*mix(1,1.02,old),v*mix(1,1.07,old)));k++}
    im.count=k;im.frustumCulled=false;im.receiveShadow=true;im.castShadow=true;im.userData.L5=1;W.add(im)}})();
/* the carcass, laid out along +x (head) in its own frame, then set down at CARCASS */
const BONES=[];
(function carcass(){const r=lcg(4747),A=acc(),[cx,cz,yaw]=CARCASS,cy=Math.cos(yaw),sy=Math.sin(yaw);
  const L=(x,y,z)=>{const X=cx+x*cy-z*sy,Z=cz+x*sy+z*cy;return new V3(X,gH(X,Z)+y,Z)};
  const bone=(v)=>{const d=r(),c=sC(.62*v,.57*v,.48*v).lerp(sC(.42,.35,.25),.25+.4*d*d);return[c.r,c.g,c.b]};
  const tube=(pts,rad,m,col)=>tubeAcc(A,pts,rad,m,col,true);
  /* the spine, knobbed at every vertebra, sagging to the ground toward the tail; the dorsal spines standing off it */
  const sp=[];for(let i=0;i<=16;i++){const u=i/16;sp.push(L(.85-u*1.6,.1+.06*Math.sin(u*Math.PI)-.06*u,.04*Math.sin(u*5)))}
  tube(sp,sp.map((_,i)=>i%2?.034:.046),5,(i,u)=>bone(.85+.15*Math.sin(i*1.3)));
  for(let i=3;i<11;i++){const p=sp[i];tube([p,L(.85-i/16*1.6-.02,.24+.04*Math.sin(i),.0)],[.012,.006],3,()=>bone(.92))}
  /* ribs: the upper side's arcing over and fallen in, a few snapped; the lower side's lying spread on the ground */
  for(let i=0;i<11;i++){const x0=.62-i*.085+(r()-.5)*.03,p0=sp[Math.min(16,2+i)];
    for(const sd of[1,-1]){if(r()<.18)continue;const br=r()<.35,n=br?2+Math.floor(r()*2):4,pts=[p0],fall=r()*.5,spl=(r()-.5)*.25;
      for(let k=1;k<=n;k++){const t=k/4,up=sd>0,yy=up?.1+(.2-.12*fall)*Math.sin(t*Math.PI*.85)*(1-.5*ss(.5,1,t)):.025,zz=sd*(.06+(.3+.1*fall)*Math.sin(t*Math.PI*.55))*(up?1:1.15);
        pts.push(L(x0-(.06+spl)*t+(r()-.5)*.03,yy,zz))}
      tube(pts,pts.map((_,k)=>mix(.011,.006,k/n)),4,()=>bone(.82+.2*r()))}}
  /* the skull, long-faced, with the horns curving out and up and in, and the lower jaw fallen beside it */
  {const g=lump(3,9,6),M=new T.M4(),p=L(1.12,.11,.05);qE(.3,-yaw+.25,0);M.compose(p,_q,_v2.set(.25,.09,.09));accAdd(A,g,M,()=>bone(.95));
    for(const sd of[1,-1]){const hb=L(.98,.18,.05+sd*.06),pts=[hb];for(let k=1;k<=5;k++){const t=k/5;pts.push(L(.98-.06*t,.18+.18*Math.sin(t*2.2),.05+sd*(.06+.2*Math.sin(t*1.8)-.06*t*t)))}
      tube(pts,pts.map((_,k)=>mix(.032,.006,k/5)),5,(i,u)=>{const c=sC(.2+.1*u,.18+.08*u,.15+.06*u);return[c.r,c.g,c.b]})}
    tube([L(1.05,.03,-.16),L(1.25,.03,-.2),L(1.38,.025,-.17)],[.02,.017,.012],4,()=>bone(.88))}
  /* pelvis and a shoulder blade, flattened bony plates */
  {const g=lump(7,8,5),M=new T.M4();qE(.15,-yaw,.6);M.compose(L(-.72,.09,.04),_q,_v2.set(.16,.05,.12));accAdd(A,g,M,()=>bone(.9));
    const g2=lump(11,7,4);qE(1.2,-yaw+.6,0);M.compose(L(.55,.05,.38),_q,_v2.set(.14,.1,.02));accAdd(A,g2,M,()=>bone(.88))}
  /* the leg bones, scattered where the scavengers pulled them */
  for(let i=0;i<6;i++){const a=r()*TAU,d=.45+.5*r(),bx=Math.cos(a)*d-.1,bz=Math.sin(a)*d,b2=a+(r()-.5)*2,l=.22+.12*r();
    const p0=L(bx,.03,bz),p2=L(bx+Math.cos(b2)*l,.03,bz+Math.sin(b2)*l),p1=p0.clone().lerp(p2,.5);tube([p0,p1,p2],[.028,.016,.026],5,()=>bone(.85+.15*r()))}
  /* odd bones about the plain */
  for(let s=0;s<(MOB?4:7);s++){let x,z,ok=false;for(let t=0;t<30&&!ok;t++){x=rr(-20,18);z=rr(-15,15);ok=inIsland(x,z,1.5)&&pondD(x,z)>1.5&&!inBould(x,z,.3)&&kopF(x,z)<.3}
    if(!ok)continue;BONES.push([x,z]);const a=r()*TAU,l=.2+.15*r(),p0=new V3(x,gH(x,z)+.025,z),p2=new V3(x+Math.cos(a)*l,0,z+Math.sin(a)*l);p2.y=gH(p2.x,p2.z)+.025;
    tube([p0,p0.clone().lerp(p2,.5),p2],[.026,.015,.024],5,()=>bone(.88+.12*r()));
    if(r()<.5){const b=a+1.5+r(),q0=new V3(x+.12,gH(x+.12,z+.05)+.02,z+.05),q1=new V3(q0.x+Math.cos(b)*.16,0,q0.z+Math.sin(b)*.16);q1.y=gH(q1.x,q1.z)+.02;
      tube([q0,q1],[.014,.01],4,()=>bone(.8))}}
  const g=geoFrom(A.P,null,A.C,A.I),ms=new T.Mesh(g,lyM);ms.castShadow=ms.receiveShadow=true;ms.userData.L5=1;W.add(ms)})();
/* burrows: the mouth sloping down into the dark under a lip of trodden earth, and the fan of loose red soil thrown out
   in front of it, with clods rolled off the heap. The terrain under the heap is tinted by the dug-soil mask */
(function burrows(){const r=lcg(6262),S=acc(),H=acc();
  /* the crown of the heap again, for bedding the big clods into it */
  const dugH=(x,z,bx,bz,c,s)=>{const dx=x-bx,dz=z-bz,u=dx*c+dz*s,v=-dx*s+dz*c,e=Math.max(0,1-Math.hypot((u-.55)/.5,v/.5));return .14*Math.pow(e,.7)*(.75+.5*fbm2(x*6,z*6,2))-.02};
  /* loose spoil: crumbs and clods with dark gaps between them, a few pale pebbles of subsoil, all drawn per pixel */
  const spM=new T.MSM({vertexColors:true,roughness:1,metalness:0});
  spM.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vSp;").replace("#include <begin_vertex>","#include <begin_vertex>\nvSp=position;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vSp;"+GLSL_NOISE+FD_GLSL+"vec2 spV(vec3 p){vec3 i=floor(p),f=fract(p);float d1=9.,d2=9.,id=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;"+
        "float d=length(g+vec3(dh3(c),dh3(c+17.1),dh3(c+31.7))-f);if(d<d1){d2=d1;d1=d;id=dh3(c+5.3);}else if(d<d2)d2=d;}return vec2(d2-d1,id);}"+
        /* clods a few centimetres across, rounded, with dark gaps between them; crumbs on them; the odd pale pebble */
        "float spH(vec3 p,float px,vec2 v){float g=dn3(p*150.+3.);return smoothstep(0.,.4,v.x)*.0022*fd(px,.035)+(dn3(p*60.+7.)-.5)*.0016*fd(px,.016)+(g-.5)*.001*fd(px,.006);}")
      .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 spq=vSp+vec3(dn3(vSp*13.),dn3(vSp*13.+9.),dn3(vSp*13.+4.))*.05;vec2 spa=spV(spq*20.),spb=spV(spq*42.+3.);vec2 spv=mix(spa,spb,smoothstep(.4,.6,dn3(vSp*4.3+2.)));
      spv.x=mix(.4,spv.x,smoothstep(.3,.55,dn3(vSp*11.+6.)));
      {vec3 p=vSp;float px=length(fwidth(p)),g=dn3(p*150.+3.),pb=step(.95,spb.y)*smoothstep(.25,.4,spb.x)*fd(px,.012),f=fd(px,.035);
       diffuseColor.rgb*=mix(1.,(.68+.32*smoothstep(0.,.16,spv.x))*(.86+.28*spv.y),f)*(.86+.28*g*fd(px,.006)+.14*(1.-fd(px,.006)))*(.9+.2*dn3(p*9.));
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.45,1.38,1.3),pb*.8);}`)
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {vec3 p=vSp;float px=length(fwidth(p)),h=spH(p,px,spv);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1)*faceDirection;
       vec3 gB=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);if(abs(det)>1e-12)normal=normalize(abs(det)*normal-gB);}`)};
  withSoft(spM,"serSpS");
  for(const[bx,bz,yaw]of BURROWS){const c=Math.cos(yaw),s=Math.sin(yaw),W=(u,v)=>[bx+u*c-v*s,bz+u*s+v*c];
    {const o=H.P.length/3,NA=12,NR=4;for(let j=0;j<NR;j++){const t=j/(NR-1);for(let k=0;k<NA;k++){const a=k/NA*TAU,[x,z]=W(Math.cos(a)*.3*(.25+.75*t),Math.sin(a)*.22*(.25+.75*t));
        H.P.push(x,gH(x,z)+(j===NR-1?.008:j===NR-2?.03:.012),z);const v=j<2?.02+.05*t:.3,cc=sC(v*1.2,v*.85,v*.6);H.C.push(cc.r,cc.g,cc.b)}}
      for(let j=0;j<NR-1;j++)for(let k=0;k<NA;k++){const a=o+j*NA+k,b=o+j*NA+(k+1)%NA;H.I.push(a,b,a+NA,b,b+NA,a+NA)}
      const ci=H.P.length/3;H.P.push(bx,gH(bx,bz)+.012,bz);const cc=sC(.012,.009,.006);H.C.push(cc.r,cc.g,cc.b);
      for(let k=0;k<NA;k++)H.I.push(ci,o+(k+1)%NA,o+k)}
    {const o=S.P.length/3,NU=MOB?12:16,NV=MOB?8:10;for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const u=.18+i/(NU-1)*.95,v=(j/(NV-1)-.5)*1.05*(.5+.6*(i/(NU-1))),[x,z]=W(u,v);
        /* a heap of thrown spoil is lumpy, not a dome: shovelfuls slumped one over another, and a crumbly skirt where it ran down */
        const e=Math.max(0,1-Math.hypot((u-.55)/.5,v/.5)),lp=fbm2(x*14+bx,z*14,2)-.5,ck=fbm2(x*34+bz,z*34-bx,2)-.5,
          h=(.14*Math.pow(e,.7)*(.75+.5*fbm2(x*6,z*6,2))+.06*lp*e+.022*ck*Math.min(1,e*3))*(i&&j&&i<NU-1&&j<NV-1?1:0)-.02;
        /* fresh spoil is the darker, damper subsoil; the crown of the heap has dried paler */
        S.P.push(x,gH(x,z)+h,z);const cc=sC(.3,.2,.13).lerp(sC(.42,.31,.2),ss(.05,.14,h)).multiplyScalar(.8+.35*fbm2(x*9,z*9,2)+.25*lp+.3*ck);S.C.push(cc.r,cc.g,cc.b)}
      for(let j=0;j<NV-1;j++)for(let i=0;i<NU-1;i++){const a=o+j*NU+i;S.I.push(a,a+NU,a+1,a+1,a+NU,a+NU+1)}}
    /* clods rolled off the heap, the bigger ones bedded half into it */
    for(let i=0;i<(MOB?8:12);i++){const big=i<4,[x,z]=big?W(.35+.4*r(),(r()-.5)*.5):W(.3+r(),(r()-.5)*1.3),sz=big?.035+.025*r():.016+.03*r()*r(),g=lump(i+bx,5,3,.4),M=new T.M4();
      M.compose(_v.set(x,gH(x,z)+(big?dugH(x,z,bx,bz,c,s)+sz*.1:sz*.3),z),qE((r()-.5)*.6,r()*TAU,(r()-.5)*.6),_v2.set(sz,sz*(.6+.25*r()),sz*(.9+.4*r())));
      accAdd(S,g,M,()=>{const cc=sC(.34,.23,.14).lerp(sC(.43,.32,.21),r()*.6).multiplyScalar(.75+.35*r());return[cc.r,cc.g,cc.b]})}}
  const ms=new T.Mesh(geoFrom(S.P,null,S.C,S.I),spM);ms.castShadow=ms.receiveShadow=true;ms.userData.L5=1;W.add(ms);
  const hm=new T.MSM({vertexColors:true,side:2,roughness:1,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const mh=new T.Mesh(geoFrom(H.P,null,H.C,H.I),hm);mh.receiveShadow=true;mh.userData.L5=1;W.add(mh)})();
/* contact shadows: an ellipse of shade draped on the ground under each thing that stands or lies on it, darkest at its
   foot. Drawn as a 2x multiply over the terrain, like the prints */
(function contactAO(){const P=[],Q=[],I=[];
  const add=(x,z,rx,rz,yaw,k,n)=>{const o=P.length/3,c=Math.cos(yaw),s=Math.sin(yaw);n=n||4;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n*2-1,v=j/n*2-1,X=x+u*rx*c-v*rz*s,Z=z+u*rx*s+v*rz*c;P.push(X,gH(X,Z)+.012,Z);Q.push(u,v,k)}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=o+j*(n+1)+i;I.push(a,a+1,a+n+2,a,a+n+2,a+n+1)}};
  for(const t of TREES){const tr=.03*t.h+.04;if(t.k==="baobab"){add(t.x,t.z,t.r*.62,t.r*.62,0,.5,5);continue}
    add(t.x,t.z,tr*9,tr*9,0,.55,4);add(t.x,t.z,t.r*.75,t.r*.68,t.s,.16,5)}
  for(const[x,z,s]of SHRUBS)add(x,z,s*1.05,s*.95,x,.42,3);
  for(const[x,z,h,k]of TERMITE)add(x,z,h*(k===1?1.6:1.05),h*(k===1?1.5:1),z,.45,4);
  BOULD.concat(PRF).forEach(([x,z,rx,ry,rz,yaw],i)=>add(x,z,rx*1.25,rz*1.25,-yaw,i<BOULD.length?.5:.35,3));
  add(CARCASS[0],CARCASS[1],1,.7,-CARCASS[2],.3,3);
  for(const[x,z,s0]of PLAINROCK)add(x,z,s0*1.9,s0*1.7,x*5,.45,2);
  for(const[x,z,k]of DEADWOOD)add(x,z,k===0?1.6:1,k===0?.5:.4,x*3,.25,3);
  const g=geoFrom(P,null,null,I,{aQ:{a:Q,n:3}});
  const m=new T.SM({transparent:true,depthWrite:false,blending:5,blendSrc:208,blendDst:202,blendSrcAlpha:200,blendDstAlpha:201,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
    vertexShader:`attribute vec3 aQ;varying vec3 vQ;void main(){vQ=aQ;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 vQ;void main(){float r=length(vQ.xy);if(r>1.)discard;float s=vQ.z*pow(1.-r,1.6);gl_FragColor=vec4(vec3(.5*(1.-s)),1.);}`});
  m.customProgramCacheKey=()=>"serCAO";
  const ms=new T.Mesh(g,m);ms.renderOrder=1;ms.userData.L5=1;W.add(ms)})();
