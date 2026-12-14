/* ---------------- trees, shrubs, termite mounds, granite, reeds, roots ----------------
   Umbrella-thorn acacias (Vachellia tortilis): a short trunk forks low into leaning limbs that spread into near-horizontal
   branches, and the fine leaves sit on them in flat tiers, the classic table top. The baobab: a swollen, fluted bottle of a
   trunk with stubby crooked branches, leafless through the dry season. All wood is one mesh, all foliage one mesh of leaf
   cards (canvas-painted leaflet sprays) that sway with the wind and thin out as the dry season goes on; their shadows thin
   with them. */
await breathe();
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
  /* each card turns its own way off the crown's skin (a fixed tilt drawn from its seed), so a crown is shaded leaf cluster by
     leaf cluster, not as one smooth blob */
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+LEAF_VS).replace("#include <begin_vertex>","#include <begin_vertex>\n"+LEAF_BV)
    .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+.95*(fract(sin(vec3(aL.y*91.7+aL.z*3.1,aL.y*47.3+aL.z*7.7,aL.z*13.9+aL.y*29.))*43758.5)-.5));")

  sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal=normalize(vNormal);")
    .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {vec3 vd=normalize(-vViewPosition);float bk=pow(max(dot(vd,uSunV),0.),3.),nl=dot(normal,uSunV);
       /* light through the leaves: seen against the sun, the crown's sunward skin glows yellow-green, its inside stays dark */
       totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.12,.62)*uSunC*bk*(.35+.9*vAo)*(.55+.45*smoothstep(-.4,.4,-nl))*(1.-uNt)+diffuseColor.rgb*(.04+.08*vAo)*(1.-uNt);
       /* soft wrap: light scattered through the leaves reaches a little past the terminator, more out at the crown's rim */
       totalEmissiveRadiance+=diffuseColor.rgb*uSunC*(max(0.,(nl+.6)/1.6)-max(0.,nl))*(.12+.3*vAo)*(1.-uNt);}`)
    .replace("#include <common>","#include <common>\nuniform float uG,uNt;uniform vec3 uSunV,uSunC;varying float vKeep;varying float vAo;")
    .replace("#include <map_fragment>","if(vKeep<0.)discard;\n#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(1.25,.95,.45),vec3(1.),uG);")
    /* the thorn's fine leaves are a dusty olive and grey-green, never a pure saturated green */
    .replace("#include <color_fragment>","#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.72)*vec3(1.02,1.,.94);")};
withSoft(leafM,"serLeafS");coverage(leafM,MOB?256:512);
const leafDepthM=new T.SM({uniforms:Object.assign({map:{value:leafTex}},trU),side:2,
  vertexShader:`${LEAF_VS}varying vec2 vUv;void main(){vUv=uv;vec3 transformed=position;${LEAF_BV}gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}`,
  fragmentShader:`#include <packing>
    uniform sampler2D map;varying vec2 vUv;varying float vKeep;void main(){if(vKeep<0.||texture2D(map,vUv).a<.45)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`});
const barkM=new T.MSM({vertexColors:true,roughness:1,metalness:0});
const BAO=(()=>{const t=TREES.find(t=>t.k==="baobab"),y0=gH(t.x,t.z),f=v=>v.toFixed(3);return{x:f(t.x),z:f(t.z),y0:f(y0),ty:f(y0-.4+t.h*.58)}})();
/* the umbrella thorn's bark: grey-brown, split into deep dark fissures between corky plates, the plates' edges paler and
   patched with grey lichen, a rusty under-bark showing in the cracks. The baobab's (told apart by its paler colour, so its wood is kept bright in the baked shade below): smooth,
   grey-copper and satin-dull (the baobab itself gets its own finer bark below). The termite clay (redder)
   is lumpy and runnelled. All of it fully matte: wood and clay have no sheen */
/* aTh: a twig's radius (0 for the rest of the wood). Drawn under about two pixels wide, a twig is folded onto its own axis (its
   normals point out from it): pixel-thin wires only crawl and read as hairs over the crown, and that far off the eye would
   not make them out against the sky */
/* photographed CC0 barks (Poly Haven), triplanar on the wood: a grey fissured one for the thorns, a smooth grey-copper flaking
   one for the baobab. They carry the grain from close up to across the plain, where the noise above has faded to its mean */
const barkU={uVH:{value:720},uHB:{value:0},uBa:{value:null},uBb:{value:null}};
Promise.all(["aca","bao"].map(k=>loadTex("assets/tex/ser_bark_"+k+"_c.jpg"))).then(([a,b])=>{barkU.uBa.value=a;barkU.uBb.value=b;barkU.uHB.value=1}).catch(()=>{});
barkM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,barkU);sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vRk,vBN;attribute float aTh;uniform float uVH;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvRk=position;vBN=objectNormal;\nif(aTh>0.){vec4 mv_=modelViewMatrix*vec4(position,1.);float w_=length((modelViewMatrix*vec4(objectNormal*aTh,0.)).xyz)*2.*projectionMatrix[1][1]*.5*uVH/max(-mv_.z,1e-3);"+
      "transformed-=objectNormal*aTh*(1.-smoothstep(.6,2.,w_));}");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vRk,vBN;uniform float uHB;uniform sampler2D uBa,uBb;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 p=vRk;float px=length(fwidth(p)),tm=smoothstep(1.8,1.95,vColor.r/max(vColor.g,.001)),bb=smoothstep(.16,.185,vColor.r)*(1.-tm);
      float fi=dn3(vec3(p.x*11.,p.y*1.3,p.z*11.)),fi2=dn3(vec3(p.x*27.,p.y*3.,p.z*27.)),pl=dn3(p*vec3(5.,1.,5.)),pe=dn3(p*vec3(9.,2.2,9.));
      float tr=dn3(p*4.5),ru=dn3(vec3(p.x*16.,p.y*2.5,p.z*16.));
      float crk=smoothstep(.38,.22,fi)*fd(px,.06),crk2=smoothstep(.34,.2,fi2)*fd(px,.025),lch=smoothstep(.62,.7,dn3(p*3.8+4.)+.25*(fi2-.5))*fd(px,.3);
      vec3 ac=diffuseColor.rgb*(.64+.72*pl)*(1.+.25*smoothstep(.55,.8,pe))*(.82+.36*dn3(p*vec3(1.4,.35,1.4)+6.))*mix(vec3(1.),vec3(1.08,1.02,.95),smoothstep(.5,.75,dn3(p*.8+11.)));
      ac=mix(ac,vec3(.075,.08,.066)*(.8+.4*fi2),lch*.5);
      ac=mix(ac,mix(vec3(.05,.035,.03),vec3(.3,.15,.08),.35*smoothstep(.3,.36,fi)),max(crk*.85,crk2*.5));
      /* once the fissures are finer than a pixel their dark stays as the bark's mean tone, not a smooth pale skin; and long
         ridges and streaks a hand wide run up the stems, which still read from across the plain */
      float acM=dn3(vec3(p.x*6.,p.y*.8,p.z*6.)+91.);ac*=(1.-.13*(1.-fd(px,.06))-.05*(1.-fd(px,.025)))*(.84+.3*acM)*(.9+.2*dn3(vec3(p.x*3.,p.y*.3,p.z*3.)+97.));
      float wr=smoothstep(.36,.5,abs(fract(p.y*3.4+dn3(p*vec3(1.6,.6,1.6))*2.4)-.5))*smoothstep(.45,.7,dn3(p*vec3(2.,4.,2.)))*fd(px,.08),str=dn3(vec3(p.x*7.,p.y*.45,p.z*7.));
      vec3 bc=diffuseColor.rgb*vec3(.92,.97,1.04)*(.86+.26*dn3(p*vec3(1.2,.5,1.2)))*(.84+.3*str)*(1.-.12*wr)*mix(vec3(1.),vec3(1.08,.97,.9),smoothstep(.5,.75,dn3(p*.7+2.)));
      bc=mix(bc,vec3(.2,.2,.19),.3*smoothstep(.62,.76,dn3(p*1.3+7.)));
      vec3 tc=diffuseColor.rgb*(.82+.32*tr)*(.9+.2*ru);
      /* the clay: a crust of pellets the termites laid, pocked where they bored, runnelled by the rain, dusty */
      float tg=dn3(p*45.),tpk=smoothstep(.8,.87,dn3(p*6.5+2.))*fd(px,.05),trn=dn3(vec3(p.x*13.,p.y*1.1,p.z*13.));
      tc*=(.86+.28*tg*fd(px,.015))*(1.-.45*tpk)*(.88+.2*trn);tc=mix(tc,vec3(dot(tc,vec3(.36,.4,.24))),.06);
      vec3 bw3=pow(abs(normalize(vBN)),vec3(4.));bw3/=bw3.x+bw3.y+bw3.z+1e-5;vec3 tAc=vec3(1.),tBc=vec3(1.);float tAl=1.,tBl=1.;
      if(uHB>.5){tAc=texture2D(uBa,vec2(p.z,-p.y)/.7).rgb*bw3.x+texture2D(uBa,vec2(p.x,-p.y)/.7+.37).rgb*bw3.z+texture2D(uBa,p.xz/.7).rgb*bw3.y;
        tBc=texture2D(uBb,vec2(p.z,-p.y)/1.3).rgb*bw3.x+texture2D(uBb,vec2(p.x,-p.y)/1.3+.41).rgb*bw3.z+texture2D(uBb,p.xz/1.3).rgb*bw3.y;
        tAl=dot(tAc,vec3(.2126,.7152,.0722))/.202;tBl=dot(tBc,vec3(.2126,.7152,.0722))/.252;tAc/=vec3(.246,.194,.151);tBc/=vec3(.332,.238,.161);
        ac*=mix(vec3(1.),clamp(mix(vec3(tAl),tAc,.3),.15,2.6),.8);bc*=mix(vec3(1.),clamp(mix(vec3(tBl),tBc,.3),.2,2.2),.7);}
      vec3 dc0=diffuseColor.rgb;diffuseColor.rgb=mix(mix(ac,bc,bb),tc,tm);
      /* the baobab itself, found by where it stands: satin grey-bronze bark in fine vertical folds (laid out on a cylinder
         round the trunk's axis, so they run up it; at the crown they switch to the branches' own coordinates outright, as a
         blend of the two smears the folds into stripes), darker in their hollows; short broken skin creases across them; old
         scars with a raised lip; patches where the grey skin has peeled to the smoother coppery bark under it; rain streaks */
      float bR=0.,bRg=1.,bH=0.;
      {vec3 q=p-vec3(${BAO.x},0.,${BAO.z});float dh=length(q.xz);
       float tw=step(p.y,${BAO.ty}+.1)*step(dh,3.1)*step(${BAO.y0}-1.5,p.y),bw=step(${BAO.ty}-.7,p.y)*smoothstep(8.5,7.5,dh);
       bR=max(tw,bw)*smoothstep(.05,.08,dc0.r)*(1.-tm);
       if(bR>0.){vec3 c=mix(p,vec3(q.x/max(dh,.01)*2.3,p.y,q.z/max(dh,.01)*2.3),tw);
        float wp=dn3(c*vec3(1.4,.6,1.4));
        float f1=dn3(vec3(c.x*7.,c.y*1.6+wp*1.2,c.z*7.)),fo1=mix(.5,smoothstep(.2,.8,f1),fd(px,.1));
        float f2=dn3(vec3(c.x*21.,c.y*5.+wp*1.5,c.z*21.)+3.),fo2=mix(.6,1.-pow(abs(2.*f2-1.),1.5),fd(px,.035));
        float f4=dn3(vec3(c.x*48.,c.y*16.,c.z*48.)+9.),fo4=mix(.6,1.-abs(2.*f4-1.),fd(px,.015));
        float f3=dn3(c*130.),f3e=mix(.5,f3,fd(px,.006));
        float cr=1.-abs(2.*dn3(vec3(c.x*9.,c.y*22.+wp*2.+dn3(c*vec3(6.,3.,6.))*2.5,c.z*9.)+5.)-1.),crs=smoothstep(.78,.97,cr)*smoothstep(.67,.88,dn3(vec3(c.x*7.,c.y*4.,c.z*7.)+13.))*fd(px,.09);
        /* edges are left ragged by fine noise and graded over centimetres, so a scar swells out of the folds and a peel
           fades from the grey skin through a warmer, thinning margin into the copper under it: no drawn outline */
        float eg=dn3(vec3(c.x*26.,c.y*9.,c.z*26.)+31.)-.5;
        float sc=dn3(c*vec3(1.3,.55,1.3)+17.)+.05*eg,scar=smoothstep(.73,.84,sc),srim=smoothstep(.66,.76,sc)*(1.-smoothstep(.76,.86,sc));
        float pe=dn3(c*vec3(9.,5.,9.)+8.)*smoothstep(.66,.84,dn3(c*vec3(1.1,.6,1.1)+21.))+.08*(f4-.5)+.07*eg,peel=smoothstep(.55,.7,pe)*(1.-scar),plip=smoothstep(.5,.6,pe)*(1.-smoothstep(.6,.7,pe))*(1.-scar);
        vec3 bs=dc0*vec3(.97,.98,1.03)*(.95+.08*dn3(c*vec3(1.,.6,1.)))*(.97+.05*dn3(vec3(c.x*4.,c.y*.6,c.z*4.)+2.));
        bs=mix(bs,bs*vec3(1.05,.99,.92),.4*smoothstep(.45,.7,dn3(c*vec3(.9,.4,.9)+4.)));
        bs*=mix(.9,1.,fo1)*mix(.9,1.,fo2)*mix(.92,1.,fo4)*(.96+.08*f3e)*(1.-.14*crs);
        float pm=dn3(c*vec3(16.,7.,16.)+40.);
        bs=mix(bs,bs*vec3(1.03,.95,.86)*(.9+.12*pm),plip*.55);
        bs=mix(bs,dc0*vec3(1.12,.96,.8)*(.92+.14*pm)*(.96+.08*f4),peel*.9);
        float sl=dn3(c*vec3(30.,12.,30.)),sk=mix(.5,sl,fd(px,.03));
        bs=mix(bs,bs*vec3(.93,.9,.88),srim*.5);bs=mix(bs,dc0*vec3(.7,.62,.55)*(.8+.35*sk)*(.9+.2*f3e),scar*.9);
        /* the broad build of the trunk, for the middle distance and beyond where the folds above are under a pixel: ridges and
           hollows a few hands wide running up it, swollen lobes, long dark rain streaks, grey and coppery patches */
        float fM=dn3(vec3(c.x*2.4,c.y*.45+wp*.8,c.z*2.4)+51.),foM=smoothstep(.22,.78,fM),lb=dn3(vec3(c.x*1.1,c.y*.8,c.z*1.1)+61.);
        float rs=smoothstep(.56,.8,dn3(vec3(c.x*3.2,c.y*.11,c.z*3.2)+71.))*(.6+.4*dn3(vec3(c.x*9.,c.y*.5,c.z*9.)));
        bs*=(.8+.3*foM)*(.92+.14*lb)*(1.-.2*rs)*mix(.96,1.,fd(px,.1));
        bs*=mix(vec3(1.),clamp(mix(vec3(tBl),tBc,.35),.2,2.2),.75);
        bs=mix(bs,bs*vec3(1.07,.97,.86),.55*smoothstep(.48,.72,dn3(c*vec3(.6,.22,.6)+81.)));
        bRg=mix(mix(.9+.06*(f4-.5),.8,peel),.97,max(scar,srim*.5));
        bH=(fo1-.5)*.006*(1.-.5*scar)+(fo2-.6)*.0025*(1.-.4*peel)+(fo4-.6)*.0009+(f3e-.5)*.0003-crs*.0006-peel*.0005-plip*.0002+srim*.0022*(.7+.6*sk)-scar*.0015+(sk-.5)*scar*.003+(foM-.5)*.032*fd(px,.7)+(lb-.5)*.05*fd(px,1.6);
        diffuseColor.rgb=mix(diffuseColor.rgb,bs,bR);}}`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {float ha=-crk*.022-crk2*.006+(acM-.5)*.02*fd(px,.5)+(pl-.5)*.012*fd(px,.15)+(pe-.5)*.006*fd(px,.06)+(dn3(p*40.)-.5)*.003*fd(px,.02);
       float hb=-wr*.004+(str-.5)*.006*fd(px,.05)+(dn3(p*vec3(5.,16.,5.))-.5)*.004*fd(px,.04);
       float h=mix(mix(ha,hb,bb),(tr-.5)*.05*fd(px,.18)+(ru-.5)*.012*fd(px,.05)+(dn3(p*28.)-.5)*.005*fd(px,.03)+(dn3(p*45.)-.5)*.004*fd(px,.015)-smoothstep(.8,.87,dn3(p*6.5+2.))*.012*fd(px,.05),tm);h=mix(h,bH,bR);h+=mix(mix((tAl-1.)*.006,(tBl-1.)*.004,max(bb,bR)),0.,tm)*fd(px,.012);${DBUMP}}`)
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=mix(1.,bRg,bR);")
    /* bark and clay are dull: even rough, the standard model leaves a Fresnel sheen on their edges, which reads as plastic */
    .replace("#include <aomap_fragment>","reflectedLight.directSpecular*=mix(.15,.3,bR);reflectedLight.indirectSpecular*=mix(.2,.32,bR);\n#include <aomap_fragment>")};
withSoft(barkM,"serBarkS");
const WOOD=acc(),LEAF={P:[],U:[],C:[],L:[],I:[],N:[]},BROWSE=[],PERCH=[],TWIGS=[];
/* the crown the next cards belong to (centre, radius across, half height): each card is lit as a patch of that crown's
   skin, its normal pointing out from the centre, and shaded the deeper inside it sits and the more it faces the ground */
const CROWN={x:0,y:0,z:0,rx:1,ry:1},_crR=lcg(4242);
function card(cx,cy,cz,sz,tilt,yaw,col,lw){const o=LEAF.P.length/3,ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(tilt),st2=Math.sin(tilt);
  const ux=ca*sz,uz=sa*sz,vx=-sa*sz*ct,vy=st2*sz,vz=ca*sz*ct,C=CROWN;
  let nx=(cx-C.x)/C.rx,ny=(cy-C.y)/C.ry,nz=(cz-C.z)/C.rx;const dd=Math.hypot(nx,ny,nz)||1;nx/=dd;ny=ny/dd+1.1;nz/=dd;const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
  const ao=(.55+.45*ss(.2,1,dd))*(.76+.24*ss(.2,.9,ny)),h=_crR()-.5,l=.88+.24*_crR(),cc=[col[0]*ao*l*(1+.16*h),col[1]*ao*l,col[2]*ao*l*(1-.22*h)];
  for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){LEAF.P.push(cx+(ux*a+vx*b)*.5,cy+vy*b*.5,cz+(uz*a+vz*b)*.5);LEAF.U.push((a+1)/2,(b+1)/2);LEAF.C.push(cc[0],cc[1],cc[2]);LEAF.L.push(...lw);LEAF.N.push(nx,ny,nz)}
  LEAF.I.push(o,o+1,o+2,o,o+2,o+3)}
const barkC=(r,g,b)=>{const c=sC(r,g,b);return[c.r,c.g,c.b]};
const TWTH=[];
function branch(pts,r0,r1,col,m){const rad=pts.map((_,i)=>mix(r0,r1,i/(pts.length-1))),o=WOOD.P.length/3;m=m||7;tubeAcc(WOOD,pts,rad,m,()=>col,true);
  if(r1<.05)TWTH.push([o,m,rad])}
function bez(a,b,c,n,jit,r){const o=[];for(let i=0;i<=n;i++){const t=i/n,u=1-t;const p=new V3(a.x*u*u+2*b.x*u*t+c.x*t*t,a.y*u*u+2*b.y*u*t+c.y*t*t,a.z*u*u+2*b.z*u*t+c.z*t*t);
  if(jit&&i>0&&i<n){p.x+=(r()-.5)*jit;p.y+=(r()-.5)*jit*.6;p.z+=(r()-.5)*jit}o.push(p)}return o}
function acacia(t){const r=lcg(t.s*7919),y0=gH(t.x,t.z),h=t.h,R=t.r,col=barkC(.25,.215,.19),colL=barkC(.3,.26,.22);
  const la=r()*TAU,lean=.06+.08*r(),fork=new V3(t.x+Math.cos(la)*h*lean,y0+h*(.26+.1*r()),t.z+Math.sin(la)*h*lean);
  const tr=.03*h+.04;
  branch(bez(new V3(t.x,y0-.3,t.z),new V3(t.x,y0+h*.12,t.z),fork,6,.05,r),tr*1.25,tr*.8,col,MOB?7:9);
  /* the root flare: the trunk swells into its foot, and a few roots run out over the soil before they dive into it */
  {const fp=[];for(let i=0;i<=3;i++){const u=i/3;fp.push(new V3(t.x,y0-.25+u*.6,t.z))}tubeAcc(WOOD,fp,fp.map((_,i)=>tr*mix(2.1,1.22,Math.pow(i/3,.6))),9,()=>col,false);
    const nr=4+Math.floor(r()*2);for(let i=0;i<nr;i++){const a=i/nr*TAU+r()*.7,L=tr*(2.2+2.4*r()),pts=[];
      for(let k=0;k<=3;k++){const u=k/3,px=t.x+Math.cos(a)*(tr*.8+L*u)+Math.sin(a)*(r()-.5)*.05,pz=t.z+Math.sin(a)*(tr*.8+L*u);pts.push(new V3(px,mix(y0+.2,gH(px,pz)-.06,Math.pow(u,.55)),pz))}
      tubeAcc(WOOD,pts,pts.map((_,k)=>mix(tr*.55,tr*.22,k/3)),4,()=>col,false)}}
  const nb=2+Math.floor(r()*2.4),tips=[];
  for(let i=0;i<nb;i++){const az=la+i/nb*TAU+(r()-.5)*.9,er=R*(.42+.22*r()),ey=y0+h*(.62+.1*r());
    const end=new V3(t.x+Math.cos(az)*er,ey,t.z+Math.sin(az)*er),ctl=new V3(fork.x+Math.cos(az)*er*.25,mix(fork.y,ey,.75),fork.z+Math.sin(az)*er*.25);
    branch(bez(fork,ctl,end,6,.12,r),tr*.72,tr*.36,col,MOB?6:8);
    const ns=2+Math.floor(r()*2);
    for(let j=0;j<ns;j++){const a2=az+(r()-.5)*1.5,rr3=R*(.75+.25*r()),y2=y0+h*(.8+.07*r());
      const e2=new V3(t.x+Math.cos(a2)*rr3,y2,t.z+Math.sin(a2)*rr3),c2=new V3(mix(end.x,e2.x,.5),Math.max(end.y,y2)+.2,mix(end.z,e2.z,.5));
      const b2=bez(end,c2,e2,4,.18,r);branch(b2,tr*.34,tr*.1,colL,MOB?5:6);tips.push(e2);TWIGS.push({p:b2,r0:tr*.34,r1:tr*.1,t,w:1});
      for(let k=0;k<3;k++){const a3=a2+(r()-.5)*1.8,l3=.6+r()*1.1,e3=new V3(e2.x+Math.cos(a3)*l3,e2.y+.15+r()*.5,e2.z+Math.sin(a3)*l3);
        const tw=[e2,new V3(mix(e2.x,e3.x,.5),mix(e2.y,e3.y,.6)+.05,mix(e2.z,e3.z,.5)),e3];branch(tw,tr*.1,.012,colL,MOB?4:5);tips.push(e3);TWIGS.push({p:tw,r0:tr*.1,r1:.012,t,w:1})}}}
  /* the canopy: flat tiers over the branch tips, the top tier widest, a thinner one below, lower toward the rim */
  const nc=Math.round(R*R*(MOB?7:12)),top=y0+h;Object.assign(CROWN,{x:t.x,y:top-.55,z:t.z,rx:R,ry:.75});
  /* the tiers are not one sheet: the leaves gather in clumps at the ends of the branchlets, sky showing between them, each
     clump a little dome with its own height, tone and value, its core shaded by its own leaves */
  const CL=[];let ca=0;
  for(let k=0;k<400&&ca<.86*Math.PI*R*R;k++){const a=r()*TAU,u=Math.sqrt(r())*.96,cr=Math.max(.5,R*(.17+.13*r())),
      cx=t.x+Math.cos(a)*R*u*(.92+.12*Math.sin(a*3+t.s)),cz=t.z+Math.sin(a)*R*u*.9;
    if(CL.some(o=>Math.hypot(o.x-cx,o.z-cz)<(o.r+cr)*.8))continue;CL.push({x:cx,z:cz,r:cr,w:ca,tier:r()<.28?1:0,dy:(r()-.5)*.34,v:.8+.34*r(),h:r()-.5});ca+=Math.PI*cr*cr}
  for(let i=0;i<nc;i++){let w=r()*ca,C=CL[0];for(const o of CL)if(o.w<=w)C=o;
    const a=r()*TAU,q=Math.sqrt(r()),x=C.x+Math.cos(a)*C.r*q,z=C.z+Math.sin(a)*C.r*q*.9,u=Math.min(1,Math.hypot(x-t.x,(z-t.z)/.9)/R);
    const y=top-.12-.5*u*u-C.tier*.75+C.dy+.14*(1-q*q)+(r()-.5)*.14;
    const g=C.v*(.9+.16*r())*(.8+.2*ss(.15,.95,q)),c=sC((.78+.12*C.h)*g,.84*g,(.54-.1*C.h)*g);card(x,y,z,.95+.5*r(),(r()-.5)*.6,r()*TAU,[c.r,c.g,c.b],[.35+.65*u,r()*.85,t.s+a,0]);
    if(y<y0+5.1&&y>y0+3.2&&u>.55)BROWSE.push({x,y,z,t});
    if(C.tier===0&&u<.75&&i%Math.max(1,nc>>2)===0)PERCH.push({x,y:y+.18,z,t})}
  /* bare dead sprigs poking up through the crown, where a weaver flock perches in the open */
  if(h>4){const q=lcg(t.s*6007+11),ns=Math.round(R*2.6);
    for(let i=0;i<ns;i++){const a=q()*TAU,u=.25+.7*Math.sqrt(q()),rad=R*u,x=t.x+Math.cos(a)*rad,z=t.z+Math.sin(a)*rad*.9,y=top-.3-.5*u*u;
      const l=.9+.7*q(),b=a+(q()-.5)*1.4,p0=new V3(x,y,z),p1=new V3(x+Math.cos(a)*.15,y+.45+.2*q(),z+Math.sin(a)*.15),
        p2=new V3(p1.x+Math.cos(b)*l,p1.y+.05+.2*q(),p1.z+Math.sin(b)*l),pm=new V3(mix(p1.x,p2.x,.45),Math.max(p1.y,p2.y)+.12,mix(p1.z,p2.z,.45)),
        pts=[p0,...bez(new V3(mix(p0.x,p1.x,.6),mix(p0.y,p1.y,.6),mix(p0.z,p1.z,.6)),p1,pm,2,0,q).slice(0,2),...bez(p1.clone().lerp(pm,.5),pm,p2,3,0,q)];
      branch(pts,.024,.007,colL,MOB?3:4);TWIGS.push({p:pts,r0:.024,r1:.007,t,w:1.1})}}
    TWIGS.push({crown:1,t,top,R,w:0})
  for(const p of tips){if(r()<.5)continue;const g=.72+.32*r(),c=sC(.78*g,.85*g,.52*g);card(p.x+(r()-.5)*.6,Math.min(p.y+.12,top-.1),p.z+(r()-.5)*.6,1+.5*r(),(r()-.5)*.5,r()*TAU,[c.r,c.g,c.b],[.8,r()*.85,t.s,0])}}
/* the baobab's bottle is fine enough in rings and segments to stay round up close; its broad flutes are baked darker in
   their hollows, where less sky reaches, and the fine folds, creases, scars and peeling are left to the bark shader */
function baobab(t){const r=lcg(t.s*104729),y0=gH(t.x,t.z),h=t.h,rb=t.r*.4,top=h*.58,NY=MOB?20:40,M=MOB?36:72,o=WOOD.P.length/3;
  for(let j=0;j<=NY;j++){const u=j/NY,y=y0-.4+top*u;
    let rad=rb*(1.08-.1*ss(0,.25,u)+.12*Math.sin(u*Math.PI*.9)-.48*ss(.62,1,u));
    for(let k=0;k<M;k++){const a=k/M*TAU,fw=.07*Math.sin(a*9+u*2.2)+.05*Math.sin(a*4+1.3),fl=1+fw+.04*(fbm2(a*2.1,u*4,3)-.5);
      const rr3=rad*fl*(1+.12*ss(.3,0,u));WOOD.P.push(t.x+Math.cos(a)*rr3,y,t.z+Math.sin(a)*rr3);
      const c=sC(.52+.03*Math.sin(a*9),.45+.025*Math.sin(a*9),.41);c.multiplyScalar((.93+.12*fbm2(a*3,u*4,2))*(.8+.2*ss(-.1,.08,fw)));WOOD.C.push(c.r,c.g,c.b)}}
  for(let j=0;j<NY;j++)for(let k=0;k<M;k++){const a=o+j*M+k,b=o+j*M+(k+1)%M;WOOD.I.push(a,a+M,b,b,a+M,b+M)}
  const ty=y0-.4+top,trad=rb*.62,col=barkC(.5,.43,.39);Object.assign(CROWN,{x:t.x,y:ty+2.2,z:t.z,rx:4.5,ry:2});
  {const c0=WOOD.P.length/3;WOOD.P.push(t.x,ty+.1,t.z);WOOD.C.push(col[0],col[1],col[2]);for(let k=0;k<M;k++)WOOD.I.push(o+NY*M+k,c0,o+NY*M+(k+1)%M)}
  const nb=7;
  for(let i=0;i<nb;i++){const a=i/nb*TAU+r()*.5,st0=new V3(t.x+Math.cos(a)*trad*.6,ty-.3,t.z+Math.sin(a)*trad*.6),L=2.4+1.6*r();
    const e=new V3(st0.x+Math.cos(a)*L,ty+1.2+1.6*r(),st0.z+Math.sin(a)*L),c=new V3(mix(st0.x,e.x,.3),e.y-.2,mix(st0.z,e.z,.3));
    branch(bez(st0,c,e,5,.3,r),.42,.14,col,8);
    for(let j=0;j<3;j++){const a2=a+(r()-.5)*1.6,l2=1+1.2*r(),e2=new V3(e.x+Math.cos(a2)*l2,e.y+.4+.9*r(),e.z+Math.sin(a2)*l2);
      branch(bez(e,new V3(mix(e.x,e2.x,.5),e2.y,mix(e.z,e2.z,.5)),e2,3,.2,r),.14,.04,col,6);if(j===0)PERCH.push({x:e2.x,y:e2.y+.05,z:e2.z,t});
      for(let k=0;k<(MOB?5:8);k++){const g=.78+.4*r(),cc=sC(.68*g,.78*g,.44*g);card(e2.x+(r()-.5)*2.1,e2.y+(r()-.3)*1,e2.z+(r()-.5)*2.1,1+.5*r(),(r()-.5)*.9,r()*TAU,[cc.r,cc.g,cc.b],[.6,r()*.9,a,1])}}}}
/* shrubs, three kinds: a rounded, dense raisin bush (Grewia), dark green; a young umbrella thorn, spreading and flat-topped
   on a few leaning stems; an upright, many-stemmed croton, grey-green. Each grows from a clump of stems at the ground that
   curve out and fork into twigs, and its leaves sit in clusters at the twig ends, so it is open and dark underneath */
function shrub(x,z,s,y){const r=lcg(Math.round(x*31+z*17)),y0=y===undefined?gH(x,z):y,sp=Math.floor(r()*3),col=barkC(.24,.19,.15);
  const H=s*(sp===2?1.35:sp===1?.85:1.05),W=s*(sp===1?1.35:sp===2?.8:1.05),tips=[];
  Object.assign(CROWN,{x,y:y0+H*.62,z,rx:W*1.05,ry:H*.5});
  const ns=sp===2?6:sp===1?4:5;
  for(let i=0;i<ns;i++){const a=i/ns*TAU+r()*.8,b0=new V3(x+Math.cos(a)*s*.08*r(),y0-.08,z+Math.sin(a)*s*.08*r()),
      sw=sp===2?.35:sp===1?.8:.6,e=new V3(x+Math.cos(a)*W*sw*(.6+.4*r()),y0+H*(sp===1?.72:.6+.3*r()),z+Math.sin(a)*W*sw*(.6+.4*r()));
    const st=bez(b0,new V3(mix(b0.x,e.x,sp===1?.6:.25),mix(y0,e.y,.55),mix(b0.z,e.z,sp===1?.6:.25)),e,3,.04*s,r);branch(st,.035*s,.012*s,col,MOB?3:4);
    for(let j=0;j<(MOB?1:2);j++){const a2=a+(r()-.5)*1.6,l=W*(.25+.2*r()),e2=new V3(e.x+Math.cos(a2)*l,e.y+(sp===1?.02:.12+.15*r())*s,e.z+Math.sin(a2)*l);
      branch([st[2],e2],.014*s,.005,col,3);tips.push(e2)}
    tips.push(e)}
  const n=Math.round(s*s*(MOB?18:28)),tone=sp===0?[.42,.58,.3]:sp===1?[.58,.68,.36]:[.56,.66,.5];
  for(let i=0;i<n;i++){const t=tips[i%tips.length],u=Math.sqrt(r()),a=r()*TAU,rad=s*(sp===1?.32:.26)*(.4+.6*u);
    let yy=t.y+(r()-.4)*s*(sp===1?.14:.3);if(sp===1)yy=Math.min(yy,y0+H*.85+.05*s);
    const cx=t.x+Math.cos(a)*rad,cz=t.z+Math.sin(a)*rad;if(yy<y0+H*.3)yy=y0+H*.3+.1*r()*s;
    const g=.62+.32*r(),c=sC(tone[0]*g,tone[1]*g,tone[2]*g);
    card(cx,yy,cz,(.45+.35*r())*s,sp===1?(r()-.5)*.4:(r()-.5)*1.2,r()*TAU,[c.r,c.g,c.b],[.5,r()*.95,x+z,2])}}
/* the termite mound (Macrotermes): a fluted, buttressed cone of red clay with a chimney or two leaning off it, and round it
   an apron of clay washed down by the rains, runnelled, fading into the soil */
function moundRing(x,z,y0,NY,M,prof,col){const o=WOOD.P.length/3;
  for(let j=0;j<=NY;j++){const u=j/NY;for(let k=0;k<M;k++){const a=k/M*TAU,[rad,y]=prof(u,a),X=x+Math.cos(a)*rad,Z=z+Math.sin(a)*rad,
      n=fbm3(X*1.5,y*1.5,Z*1.5,3)-.5,nx=Math.cos(a),nz=Math.sin(a);
    WOOD.P.push(X+nx*n*.22*(1-.5*u),y0+y+n*.06,Z+nz*n*.22*(1-.5*u));const c=col(u,a,n);WOOD.C.push(c[0],c[1],c[2])}}
  for(let j=0;j<NY;j++)for(let k=0;k<M;k++){const a=o+j*M+k,b=o+j*M+(k+1)%M;WOOD.I.push(a,a+M,b,b,a+M,b+M)}
  return o}
const clayC=(v,r,g,b)=>{const c=sC(r||.6,g||.43,b||.27);c.multiplyScalar(v);return[c.r,c.g,c.b]};
function termite(x,z,h,kind){const r=lcg(Math.round(x*13+z*7)+kind*101),y0=gH(x,z),M=MOB?20:30;
  const rb=h*.46;{const ph=r()*TAU;
    /* the buttresses stand well proud and their grooves hold shade, so from across the plain the mound still reads fluted, not
       as a smooth cone; the ridges catch the sun paler, the clay darkens down into each groove */
    const rid=(u,a)=>Math.pow(Math.abs(Math.sin(a*2.5+ph+u*1.4)),3)*(1-u*.7);
    moundRing(x,z,y0-.15,MOB?9:11,M,(u,a)=>{const fl=1+.32*rid(u,a)+.07*Math.sin(a*7+u*5);
      const rad=(rb*Math.pow(1-u,.85)+h*.05*(1-u*.6))*fl;return[u<1?rad:0,u*h*(1+.04*Math.sin(a*3))+Math.sin(u*2.1)*0]},
      (u,a,n)=>clayC((.68+.36*u)*(.92+.3*n)*(.8+.42*rid(u,a)+.06*Math.sin(a*7+u*5))));
    for(let c=0;c<(h>1.5?2:1);c++){const ca=ph+c*2.4+r()*.6,p2=[],r2=[],bx=x+Math.cos(ca)*rb*.45,bz=z+Math.sin(ca)*rb*.45,lean=.12+.08*r();
      for(let i=0;i<=6;i++){const u=i/6;p2.push(new V3(bx+Math.cos(ca)*lean*u*h,y0+h*(.2+.12*c)+u*h*(.45-.12*c),bz+Math.sin(ca)*lean*u*h));r2.push(mix(h*(.16-.03*c),h*.035,u)*(1+.12*Math.sin(u*11)))}
      tubeAcc(WOOD,p2,r2,MOB?7:9,(i,u)=>clayC(.8+.25*u),true)}}
  /* the apron: from the mound's foot out to where the washed clay thins into the soil, ribbed by the runnels */
  {const NA=22-(MOB?4:0),NR=4,R1=rb*2.2,o=WOOD.P.length/3;
    for(let j=0;j<NR;j++){const t=j/(NR-1);for(let k=0;k<NA;k++){const a=k/NA*TAU,rr2=mix(rb*.9,R1,t)*(1+.12*Math.sin(a*3+x)+.08*(fbm2(Math.cos(a)*3+x,Math.sin(a)*3+z,2)-.5)),
        X=x+Math.cos(a)*rr2,Z=z+Math.sin(a)*rr2,run=Math.pow(Math.abs(Math.sin(a*9+fbm2(X,Z,2)*4)),4);
        const y=gH(X,Z)+(h*.085*(1-t)*(1-t)+.015-.012*run*(1-t))*(j<NR-1?1:0)-(j<NR-1?0:.03);WOOD.P.push(X,y,Z);const c=clayC((.8+.12*t)*(1-.12*run),.6,.43,.3);WOOD.C.push(c[0],c[1],c[2])}}
    for(let j=0;j<NR-1;j++)for(let k=0;k<NA;k++){const a=o+j*NA+k,b=o+j*NA+(k+1)%NA;WOOD.I.push(a,a+NA,b,b,a+NA,b+NA)}}}
/* hanging roots under the trees: they come out of the island's underside and dangle in the air */
function roots(x,z,n,len,sd){const r=lcg(sd);for(let i=0;i<n;i++){const px=x+(r()-.5)*4,pz=z+(r()-.5)*4;if(!inIsland(px,pz,2))continue;
  const rho=islandF(px,pz),uy=underY(px,pz,rho)+.6,L=len*(.5+.7*r()),pts=[];let cx=px,cz=pz;
  for(let k=0;k<=7;k++){const u=k/7;cx+=(r()-.5)*.35;cz+=(r()-.5)*.35;pts.push(new V3(cx,uy-u*L,cz))}
  const rad=pts.map((_,k)=>mix(.11,.012,k/7));tubeAcc(WOOD,pts,rad,MOB?4:5,()=>barkC(.2,.15,.11),true)}}
for(const t of TREES){if(t.k==="acacia")acacia(t);else baobab(t);roots(t.x,t.z,t.k==="baobab"?9:Math.round(t.h*.8),t.k==="baobab"?5:3.2,t.s)}
for(const[x,z,s]of SHRUBS)shrub(x,z,s);
/* two small bushes rooted in cracks on the pride rock's top, off the lions' way up */
for(const[i,t,u,s]of[[0,.3,-1.3,.34],[1,.42,.95,.3]]){const p=PRS[i],[x,z]=prAt(p,t,u*PRB);shrub(x,z,s,prTop(p,t)-.06)}
for(const[x,z,h,k]of TERMITE)termite(x,z,h,k);
/* deadwood: limbs the elephants broke or the wind brought down, lying in the grass under the acacias and out on the plain.
   Heavy limbs with a fork or two and a splintered butt, one end often propped up on a fork; lighter thorn branches with
   twigs; loose bundles of twigs. Some bleached grey, some still dark and fresh, some stripped to the pale wood */
const DEADWOOD=[];
(function deadwood(){const r=lcg(733),spots=[];
  const free=(x,z,m)=>inIsland(x,z,2.5)&&pondD(x,z)>1.6&&!inBould(x,z,.3)&&GM.at(x,z,0)<.2&&GM.at(x,z,2)<.3&&
    !TREE_EXCL.some(([ex,ez,er])=>Math.hypot(x-ex,z-ez)<er+m)&&!spots.some(([sx,sz])=>Math.hypot(x-sx,z-sz)<1.6);
  for(const t of TREES){if(t.k!=="acacia")continue;const n=t.r>4?3:t.r>3?2:1;
    for(let i=0;i<n;i++)for(let k=0;k<16;k++){const a=r()*TAU,d=t.r*(.3+.75*r()),x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d;if(free(x,z,.7)){spots.push([x,z,i===0?0:i===1?1:2]);break}}}
  for(let i=0;i<60&&spots.length<13;i++){const x=rr(-21,19),z=rr(-16,15);if(free(x,z,1)&&kopF(x,z)<.2)spots.push([x,z,1+(i&1)])}
  const tones=[[.44,.41,.37],[.5,.46,.4],[.31,.25,.2],[.56,.5,.42]];
  spots.forEach(([x,z,kind],si)=>{const yaw=r()*TAU,tn=tones[Math.floor(r()*tones.length)],col=barkC(tn[0]*(.92+.16*r()),tn[1],tn[2]),cy=Math.cos(yaw),sy=Math.sin(yaw);
    DEADWOOD.push([x,z,kind]);
    if(kind===2){for(let j=0;j<3+Math.floor(r()*3);j++){const a=yaw+(r()-.5)*1.6,L=.5+.6*r(),ox=(r()-.5)*.5,oz=(r()-.5)*.5,pts=[];
        for(let k=0;k<=3;k++){const u=k/3,px=x+ox+Math.cos(a)*L*(u-.5)+(r()-.5)*.04,pz=z+oz+Math.sin(a)*L*(u-.5);pts.push(new V3(px,gH(px,pz)+.015+.03*j*(1-u),pz))}
        branch(pts,.016+.008*r(),.006,col,4)}return}
    const L=kind===0?2.2+1.4*r():1.1+.9*r(),r0=kind===0?.08+.05*r():.035+.025*r(),prop=r()<.6?.12+.25*r():0,pts=[],NP=kind===0?8:6;
    for(let k=0;k<=NP;k++){const u=k/NP,w=Math.sin(u*3.1+si)*.1*L/3,px=x+cy*L*(u-.5)-sy*w,pz=z+sy*L*(u-.5)+cy*w,rad=mix(r0,r0*.35,u);
      pts.push(new V3(px,gH(px,pz)+rad*.75+prop*ss(.4,1,u),pz))}
    branch(pts,r0,r0*.35,col,MOB?4:kind===0?6:5);
    /* the splintered butt: a few slivers standing proud of the break */
    {const p=pts[0];for(let j=0;j<3;j++){const a=r()*TAU,e=new V3(p.x-cy*(.08+.08*r())+Math.cos(a)*r0*.5,p.y+Math.sin(a)*r0*.5,p.z-sy*(.08+.08*r()));
      branch([new V3(p.x+Math.cos(a)*r0*.4,p.y+Math.sin(a)*r0*.4,p.z),e],r0*.28,r0*.05,col,3)}}
    const nf=kind===0?2+Math.floor(r()*2):3+Math.floor(r()*2);
    for(let j=0;j<nf;j++){const p=pts[Math.min(NP-1,2+Math.floor(r()*(NP-2)))],a2=yaw+(r()<.5?1:-1)*(.4+.7*r()),l2=(kind===0?.5:.3)+.5*r(),
        up=r()<.4,e=new V3(p.x+Math.cos(a2)*l2,0,p.z+Math.sin(a2)*l2);e.y=up?p.y+.25+.3*r():gH(e.x,e.z)+.03+.08*r();
      const m=new V3(mix(p.x,e.x,.5),mix(p.y,e.y,.5)+.03,mix(p.z,e.z,.5));branch([p,m,e],r0*.45,r0*.12,col,4);
      if(kind===1){const a3=a2+(r()-.5)*1.5,l3=.2+.25*r(),e3=new V3(e.x+Math.cos(a3)*l3,e.y+(up?.1:.02),e.z+Math.sin(a3)*l3);branch([m,e3],r0*.2,.004,col,3)}}})})();
/* fine roots spilling over the lip and down the cliff face, laid on the wall itself (its vertices, pushed out a little) */
(function lipRoots(){const r=lcg(404),P=TER.g.attributes.position,Nn=TER.g.attributes.normal,NT=TER.NT,n=MOB?80:200;
  for(let i=0;i<n;i++){const ia=Math.floor(r()*TER.NA),L=3+Math.floor(r()*6),w=r()<.25?1.6:1,pts=[],rad=[];
    for(let k=0;k<=L;k++){const v=ia*TER.NJ+NT-1+k;_v.fromBufferAttribute(P,v);_v2.fromBufferAttribute(Nn,v);
      _v.addScaledVector(_v2,.05+.02*k);_v.x+=(r()-.5)*.12;_v.z+=(r()-.5)*.12;if(k===L)_v.y-=.3+(r()<.3?1.1:.4)*r();pts.push(_v.clone());rad.push(mix(.045*w,.01,k/L))}
    tubeAcc(WOOD,pts,rad,3,()=>barkC(.3,.22,.15),true)}})();
/* the wood darkens where little sky reaches it: the foot of a trunk in the grass, and the limbs inside an acacia's crown */
{const P=WOOD.P,C=WOOD.C;for(let i=0;i<P.length/3;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];if(!inIsland(x,z,0))continue;const g=gH(x,z);if(y<g-1)continue;
  let ao=.6+.4*ss(-.05,.8,y-g);for(const t of TREES){const d=Math.hypot(x-t.x,z-t.z);if(d>=t.r)continue;if(t.k==="baobab")ao=Math.max(ao,.9);else if(y>g+t.h*.55)ao*=.72+.28*ss(.4,1,d/t.r)}
  C[i*3]*=ao;C[i*3+1]*=ao;C[i*3+2]*=ao}}
const woodMesh=new T.Mesh((()=>{const th=new Float32Array(WOOD.P.length/3);
    for(const[o,m,rad]of TWTH){const n=rad.length;for(let i=0;i<n;i++)for(let k=0;k<m;k++)th[o+i*m+k]=rad[i];th[o+n*m]=rad[n-1]}
    return geoFrom(WOOD.P,null,WOOD.C,WOOD.I,{aTh:{a:th,n:1}})})(),barkM);
UPD.push(()=>{barkU.uVH.value=_dbs.y});woodMesh.castShadow=woodMesh.receiveShadow=true;woodMesh.userData.refl=1;W.add(woodMesh);
const leafG=geoFrom(LEAF.P,LEAF.N,LEAF.C,LEAF.I,{uv:{a:LEAF.U,n:2},aL:{a:LEAF.L,n:4}});
const leafMesh=new T.Mesh(leafG,leafM);leafMesh.castShadow=true;leafMesh.receiveShadow=true;leafMesh.customDepthMaterial=leafDepthM;leafMesh.userData.refl=1;W.add(leafMesh);
/* granite: boulders worn round, split along their joints and peeling in sheets; a few more stick out of the underside */
const rockM=new T.MSM({vertexColors:true,roughness:.84,metalness:0});
/* granite at hand distance, all laid in island metres so nothing stretches over a face, whichever way it looks: cream-pink
   feldspar crystals a few centimetres long, grey glassy quartz between them and black mica flecks that glint; over that the
   weathering: the patina mottled warmer and greyer from boulder to boulder, rosettes of orange and grey-green lichen on the
   faces that see the sky, black rain streaks running down the steep sides, pans and pits on the tops, the regional joints
   (two upright sets and the flat sheeting) as dark cracks, and the lip of each exfoliation sheet with its shadow under it.
   aRk carries, per vertex of the big stones: the sheet field (a sheet edge wherever it crosses .3 or .62), how much sky the
   crevices let in, the boulder's own seed and its height in its own radii */
rockM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uWet:terU.uWet,uG:trU.uG,uHasT:prU.uHasT,uTt:prU.uTt});
  /* the grain is laid in island metres: pebbles are instances of a unit stone, so theirs comes through the instance matrix */
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vRk,vRN;varying float vUp;varying vec4 vA;\n#ifndef USE_INSTANCING\nattribute vec4 aRk;\n#endif")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvRk=position;vUp=normal.y;vRN=normal;\n#ifdef USE_INSTANCING\nvRk=(instanceMatrix*vec4(position,1.)).xyz;vUp=normalize(mat3(instanceMatrix)*normal).y;vA=vec4(-1.,1.,fract(instanceMatrix[3].x*3.7),position.y);\n#else\nvA=aRk;\n#endif");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uWet,uG,uHasT;uniform sampler2D uTt;varying vec3 vRk,vRN;varying float vUp;varying vec4 vA;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 p=vRk;float px=length(fwidth(p)),up=vUp,ao=vA.y,inst=0.;
      #ifdef USE_INSTANCING
      inst=1.;
      #endif
      float m1=dn3(p*.32+vA.z*7.),m2=dn3(p*1.4+3.);
      vec3 c=diffuseColor.rgb*mix(vec3(.92,.96,1.03),vec3(1.07,1.,.89),m1)*(.88+.24*m2);
      /* the big stones take the pride rock's photographed granite relief (its light and shade only), the pebbles are too small to */
      float tl=1.;
      #ifndef USE_INSTANCING
      if(uHasT>.5){vec3 bw=pow(abs(normalize(vRN)),vec3(4.));bw/=bw.x+bw.y+bw.z;float o=vA.z*5.;
        tl=dot(texture2D(uTt,p.zy/1.4+o).rgb*bw.x+texture2D(uTt,p.xy/1.4+o).rgb*bw.z+texture2D(uTt,p.xz/1.25+o).rgb*bw.y,vec3(.2126,.7152,.0722))/.3474;
        c*=mix(1.,clamp(tl,.3,2.),.6);}
      #endif
      float g3=dn3(p*34.+1.3),g1=dn3(p*95.+5.),g2=dn3(p*190.+9.),g4=dn3(p*120.+3.);
      float fe=(.55*smoothstep(.62,.68,g1)+.45*smoothstep(.8,.84,g3))*fd(px,.025),qz=smoothstep(.6,.66,g4)*(1.-fe)*fd(px,.02),
        mi=smoothstep(.2,.14,g2)*fd(px,.012),spk=(dh3(floor(p*320.))-.5)*fd(px,.003);
      c=mix(c,c*vec3(1.3,1.18,1.05)+vec3(.03,.02,.012),fe*.8);c=mix(c,c*vec3(.72,.75,.8),qz*.6);c*=(1.-.7*mi)*(1.+.35*spk);
      float stp=1.-smoothstep(.35,.8,abs(up));
      c=mix(c,c*vec3(1.12,.93,.74),smoothstep(.5,.72,dn3(p*1.1+60.))*stp*.45);
      float sk=smoothstep(.48,.74,dn3(vec3(p.x*7.,p.y*.38,p.z*7.)+vA.z*3.))*(.5+.5*dn3(vec3(p.x*27.,p.y*1.2,p.z*27.)));
      sk*=stp*smoothstep(-.4,.25,vA.w)*(1.-.7*inst);c*=1.-.55*sk;
      float pn=dn3(p*4.6+17.+.9*dn3(p*13.)),pt=smoothstep(.8,.86,pn)*smoothstep(.75,.95,up)*(1.-inst),pr=0.,
        pp=smoothstep(.82,.86,dn3(p*48.+40.))*fd(px,.02);
      c=mix(c*(1.-.2*pp),c*vec3(.8,.76,.72),pt*.7);
      float lfn=dn3(p*85.+7.),lo=smoothstep(.9,.93,dn3(p*4.4+11.)+.3*dn3(p*14.+2.)+.14*dn3(p*45.)+.08*(lfn-.5))*smoothstep(.3,.75,up)*(.4+.6*smoothstep(.35,.6,dn3(p*.6+9.))),
        lg=smoothstep(.95,.98,dn3(p*3.6+29.)+.32*dn3(p*12.+6.)+.16*dn3(p*40.+1.)+.08*(lfn-.5))*smoothstep(-.35,.35,up)*smoothstep(.3,.55,dn3(p*.7+3.));
      lo*=(1.-.6*inst)*ao*(.55+.45*smoothstep(.25,.55,dn3(p*60.+3.)));lg*=(1.-.5*inst)*ao*(.6+.4*smoothstep(.3,.6,lfn));float lc=max(lo,lg);
      c=mix(c,vec3(.3,.32,.23)*(.75+.5*dn3(p*60.+4.)),lg*.55);c=mix(c,mix(vec3(.66,.34,.05),vec3(.52,.4,.12),smoothstep(.4,.7,dn3(p*9.+5.)))*(.65+.7*dn3(p*70.)),lo*.88);
      /* moss cushions on the tops where rain lies longest: green and plump in the rains, olive-brown and shrunk in the dry */
      float mo=smoothstep(.74,.84,dn3(p*1.6+41.)+.3*dn3(p*7.+3.)+.12*dn3(p*28.))*smoothstep(.55,.9,up)*(1.-inst)*(.6+.4*ao)*(.55+.45*uG);
      c=mix(c,mix(vec3(.16,.14,.07),vec3(.13,.22,.05),uG)*(.7+.6*dn3(p*36.+8.)),mo*.5);lc=max(lc,mo);
      float cw=.004+.004*dn3(p*6.),aw=cw+px*.8,
        d1=abs(fract(dot(p.xz,vec2(.81,.59))*.6+.22*dn3(p*.8+1.)+vA.z*.61)-.5)/.6,
        d2=abs(fract(dot(p.xz,vec2(-.59,.81))*.45+.25*dn3(p*.7+5.)+vA.z*.37)-.5)/.45,
        d3=abs(fract(p.y*.62+.7*dn3(p*.5+8.)+vA.z*.83)-.5)/.62,
        k1=smoothstep(.58,.66,dn3(p*.45+2.)),k2=smoothstep(.68,.74,dn3(p*.5+12.)),k3=smoothstep(.74,.79,dn3(p*.55+22.))*stp;
      float ck=min(1.,(1.-smoothstep(cw,aw,d1))*k1+(1.-smoothstep(cw,aw,d2))*k2+(1.-smoothstep(cw,aw,d3))*k3)*(1.-inst),
        gv=min(1.,(1.-smoothstep(.0,.045,d1))*k1+(1.-smoothstep(.0,.045,d2))*k2+(1.-smoothstep(.0,.045,d3))*k3)*(1.-inst);
      c*=(1.-.8*ck*fd(px,.04))*(1.-.22*gv);
      float sf=vA.x,fw=max(fwidth(sf),1e-4),sh0=0.,lip=0.,fr=0.,stA=0.;
      for(int i=0;i<2;i++){float d=sf-(i==0?.3:.62),a0=smoothstep(-fw,fw,d),wt=i==0?.5:1.;stA+=a0*wt;
        sh0+=wt*(1.-a0)*smoothstep(-.1,0.,d)*smoothstep(-.1,0.,d);lip+=wt*a0*(1.-smoothstep(0.,.015+fw,d));fr+=(1.-a0)*smoothstep(-.3,-.04,d);}
      c*=(1.+.1*fr)*(1.-.22*sh0)*(1.+.2*lip);
      c=mix(c,vec3(.15,.11,.08),(1.-ao)*(1.-ao)*.55*smoothstep(-.2,.6,up));
      diffuseColor.rgb=c*(1.-.5*uWet*(1.-.4*lc));`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {float h=(g1-.5)*.0004*fd(px,.015)+(g3-.5)*.0008*fd(px,.04)+(tl-1.)*.003*fd(px,.03)-mi*.00015+(dn3(p*7.)-.5)*.006*fd(px,.12)+(dn3(p*2.)-.5)*.025*fd(px,.4)
        -ck*.008-gv*.005-pt*.008-pp*.0008+lc*.0015+stA*.004;${DBUMP}}`)
    .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.86-.1*fe-.28*qz-.45*mi+.1*lc+.1*ck,.3,1.);roughnessFactor=mix(roughnessFactor,mix(.34,.08,pt),uWet*(1.-lc));`)};
withSoft(rockM,"serRockS");
/* the tops of the pride rock, rasterised from its triangles onto a 10 cm grid: the rock a lion stands, sits or lies on.
   fp marks the whole footprint, its bulging sides included, for the paths (55-nav.js) */
const RK={x0:7.6,z0:-5,d:.1,nx:146,nz:135};RK.a=new Float32Array(RK.nx*RK.nz).fill(-99);RK.fp=new Uint8Array(RK.nx*RK.nz);
/* b: the lowest underside over each cell; rf: where that leaves headroom over the ground, the roof of the overhang */
RK.b=new Float32Array(RK.nx*RK.nz).fill(1e9);RK.rf=new Float32Array(RK.nx*RK.nz).fill(-1e9);
/* sol: the stone standing on the ground itself (the pillar, the blocks), never walked under */
RK.sol=new Uint8Array(RK.nx*RK.nz);
/* the level the rock is read at: a lion goes up onto the slab, every other animal walks the ground under the overhang */
let RKY=1e9;
function rkRaster(g,M,solid){const P=g.attributes.position,I=g.index.array,w=new Float32Array(P.count*3),{x0,z0,d,nx,nz,a,fp,b,sol}=RK;
  for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(M);w[i*3]=_v.x;w[i*3+1]=_v.y;w[i*3+2]=_v.z}
  for(let t=0;t<I.length;t+=3){const A=I[t]*3,B=I[t+1]*3,C=I[t+2]*3,ax=w[A],ay=w[A+1],az=w[A+2];
    const ux=w[B]-ax,uy=w[B+1]-ay,uz=w[B+2]-az,vx=w[C]-ax,vy=w[C+1]-ay,vz=w[C+2]-az,den=ux*vz-uz*vx;if(Math.abs(den)<1e-9)continue;
    /* only faces that look at the sky carry weight; the steep flanks only mark the footprint */
    const nl=Math.hypot(uy*vz-uz*vy,den,ux*vy-uy*vx),up=Math.abs(den)>.3*nl,dn=den>.3*nl;
    const i0=Math.max(0,Math.ceil((Math.min(ax,ax+ux,ax+vx)-x0)/d)),i1=Math.min(nx-1,Math.floor((Math.max(ax,ax+ux,ax+vx)-x0)/d)),
      j0=Math.max(0,Math.ceil((Math.min(az,az+uz,az+vz)-z0)/d)),j1=Math.min(nz-1,Math.floor((Math.max(az,az+uz,az+vz)-z0)/d));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=x0+i*d-ax,pz=z0+j*d-az,s=(px*vz-pz*vx)/den,r=(ux*pz-uz*px)/den;
      if(s<-1e-4||r<-1e-4||s+r>1+1e-4)continue;const k=j*nx+i;fp[k]=1;if(solid)sol[k]=1;if(up){const y=ay+s*uy+r*vy;if(y>a[k])a[k]=y;if(dn&&y<b[k])b[k]=y}}}}
/* the rock's height here, or -99 off it; along a top's edge the higher sample wins, so a foot is never set inside the stone */
function rkH(x,z){const{x0,z0,d,nx,nz,a}=RK,fx=(x-x0)/d,fz=(z-z0)/d;if(fx<0||fz<0||fx>=nx-1||fz>=nz-1)return-99;
  const i=fx|0,j=fz|0,tx=fx-i,tz=fz-j,k=j*nx+i,p=a[k],q=a[k+1],r=a[k+nx],s=a[k+nx+1];
  if(RKY<RK.rf[k+(tx>.5?1:0)+(tz>.5?nx:0)])return-99;
  return p>-90&&q>-90&&r>-90&&s>-90?(p*(1-tx)+q*tx)*(1-tz)+(r*(1-tx)+s*tx)*tz:Math.max(p,q,r,s)}
/* what an animal stands on: the ground, or the rock where a boulder top rises above it */
const gS=(x,z)=>Math.max(gH(x,z),rkH(x,z));
/* the pride rock's stone: the kopje's granite, peeling in sheets. Triplanar-mapped on every face from a photographed CC0 set
   (Poly Haven's rock_boulder_cracked, a sun-baked cracked boulder): its relief, normal and AO/roughness, with the hue left
   to the vertex colour (the cliff_side set loaded with it is the terrain's, for the island's cliffs). aSt carries, per
   vertex: depth below the piece's top, the occlusion baked from the rock itself, the piece's seed, how much sky it sees;
   aSb the sheet it is in (sheets thicken with depth, as the unloading joints of a dome do). Over the photograph: the
   coarse crystals, each sheet's seam with its shade and spalled lip, iron stains bleeding from the seams, grey weathered
   faces, dark damp joints, orange and grey-green lichen and moss on the tops, dust blown onto the flats, sun-polished tops
   and rough dusty sides, and the dark varnish that stains the faces under an overhang */
const prU={uWet:terU.uWet,uG:trU.uG,uHasT:terU.uHasT,uTs:terU.uTs,uNs:terU.uNs,uRs:terU.uRs,uTt:{value:null},uNt:{value:null},uRt:{value:null}};
{const K=[["uTs","side_c",1],["uNs","side_n",0],["uRs","side_r",0],["uTt","top_c",1],["uNt","top_n",0],["uRt","top_r",0]];
  Promise.all(K.map(([,f,s])=>loadTex("assets/tex/ser_rock_"+f+".jpg").then(t=>{if(!s){t.colorSpace="";t.needsUpdate=true}return t})))
    .then(ts=>{ts.forEach((t,i)=>prU[K[i][0]].value=t);prU.uHasT.value=1}).catch(()=>{})}
const prM=new T.MSM({vertexColors:true,roughness:.9,metalness:0});
prM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,prU);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aSt;attribute float aSb;varying vec3 vPr,vON,vAX,vAY,vAZ;varying float vUp,vSb;varying vec4 vS;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvPr=position;vUp=normal.y;vS=aSt;vSb=aSb;vON=normal;vAX=normalize(normalMatrix*vec3(1.,0.,0.));vAY=normalize(normalMatrix*vec3(0.,1.,0.));vAZ=normalize(normalMatrix*vec3(0.,0.,1.));");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uWet,uG,uHasT;uniform sampler2D uTt,uNt,uRt;varying vec3 vPr,vON,vAX,vAY,vAZ;varying float vUp,vSb;varying vec4 vS;"+GLSL_NOISE+FD_GLSL)
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec3 p=vPr;float px=length(fwidth(p)),tp=vS.w,up=vUp*(.3+.7*tp),ao=vS.y,sd=vS.z,stp=1.-smoothstep(.45,.85,abs(vUp))*tp;
      /* the photographs, projected along the three axes and blended by the normal, mirrored on the far faces */
      vec3 on=normalize(vON),bw=pow(abs(on),vec3(4.));bw/=bw.x+bw.y+bw.z;vec3 sg=sign(on+1e-4);vec2 o2=vec2(sd*7.3,sd*3.1);
      vec2 uX=vec2(p.z*sg.x,-vS.x)/2.3+o2,uZ=vec2(-p.x*sg.z,-vS.x)/2.3+o2.yx,uY=vec2(p.x*sg.y,p.z)/1.25+o2;
      vec3 tA=vec3(1.),tN=on;float tAo=1.,tR=.9;
      if(uHasT>.5){vec2 uXt=vec2(p.z*sg.x,p.y)/1.4+o2,uZt=vec2(-p.x*sg.z,p.y)/1.4+o2.yx;
        vec3 cx=texture2D(uTt,uXt).rgb,cz=texture2D(uTt,uZt).rgb,cy=texture2D(uTt,uY).rgb,ct=cx*bw.x+cz*bw.z+cy*bw.y;
        vec3 rx=texture2D(uRt,uXt).rgb,rz=texture2D(uRt,uZt).rgb,ry=texture2D(uRt,uY).rgb;
        float lt=dot(ct,vec3(.2126,.7152,.0722))/.3474;tA=clamp(mix(vec3(lt),ct/vec3(.521,.313,.17),.06),.2,2.4);
        tAo=rx.r*bw.x+rz.r*bw.z+ry.r*bw.y;tR=rx.g*bw.x+rz.g*bw.z+ry.g*bw.y;
        vec3 nX=texture2D(uNt,uXt).xyz*2.-1.,nZ=texture2D(uNt,uZt).xyz*2.-1.,nY=texture2D(uNt,uY).xyz*2.-1.;
        nX.x*=sg.x;nZ.x*=-sg.z;nY.x*=sg.y;nX.xy*=1.15;nZ.xy*=1.15;nY.xy*=1.2;
        nX=vec3(nX.xy+on.zy,abs(nX.z)*on.x);nY=vec3(nY.xy+on.xz,abs(nY.z)*on.y);nZ=vec3(nZ.xy+on.xy,abs(nZ.z)*on.z);
        tN=normalize(nX.zyx*bw.x+nY.xzy*bw.y+nZ.xyz*bw.z);}
      /* the sheets: each its own faint tone; vS.x counts down through them, so a seam follows the curve of the top */
      float Ln=vSb+.04*dn3(p*3.),bi=floor(Ln),lf=fract(Ln),bt=dh2(vec2(bi,sd*13.));
      vec3 c=diffuseColor.rgb*mix(vec3(1.),tA,.75)*mix(1.,tAo,.5)*mix(vec3(.97,.98,1.),vec3(1.03,1.,.96),bt);
      /* coarse granite: cream-pink feldspar crystals, grey glassy quartz between them, black mica flecks */
      float g3=dn3(p*30.+1.3),g1=dn3(p*85.+5.),g2=dn3(p*170.+9.),g4=dn3(p*110.+3.);
      float fe=(.55*smoothstep(.62,.68,g1)+.45*smoothstep(.8,.84,g3))*fd(px,.025),qz=smoothstep(.6,.66,g4)*(1.-fe)*fd(px,.02),
        mi=smoothstep(.2,.14,g2)*fd(px,.012),spk=(dh3(floor(p*300.))-.5)*fd(px,.003);
      c=mix(c,c*vec3(1.26,1.15,1.04)+vec3(.025,.017,.01),fe*.7);c=mix(c,c*vec3(.74,.77,.82),qz*.55);c*=(1.-.65*mi)*(1.+.3*spk);
      c*=.94+.12*dn3(p*1.3+sd*5.);
      /* the sheeting joint along each sheet's top: a dark open seam with the shade of the lip over it, the sheet's foot
         a paler fresh break where its edge has spalled; iron leaches out of the seams as rusty stains running down */
      float pw=fwidth(Ln)+1e-4,sv=smoothstep(.35,.65,dn3(p*.5+sd*3.)),pl=(1.-smoothstep(0.,.025+pw,lf))*(.6+.4*sv)*smoothstep(1.4,.35,vS.x),
        sh=smoothstep(.16,0.,lf)*(1.-pl)*smoothstep(1.4,.35,vS.x),fb2=smoothstep(.8,.98,lf)*smoothstep(.4,.7,dn3(p*1.7+sd))*stp;
      c*=(1.-.7*pl*stp*fd(px,.03))*(1.-.22*sh*stp);c=mix(c,c*vec3(1.1,1.07,1.03),fb2*.5);
      float ir=smoothstep(.62,.8,dn3(vec3(p.x*1.4,p.y*.25,p.z*1.4)+sd*7.))*smoothstep(.55,0.,lf)*stp;c*=mix(vec3(1.),vec3(1.12,.88,.7),ir*.6);
      float g0=dn3(p*60.+5.);
      /* faces turned to the weather go grey; the tops bake paler in the sun and take the dust */
      float gw=smoothstep(.42,.68,dn3(p*.55+sd*4.)+.15*dn3(p*3.))*(1.-smoothstep(.45,.85,up));c=mix(c,vec3(dot(c,vec3(.36,.4,.24)))*vec3(1.04,1.,.97)*1.12,gw*.38);
      float sb=smoothstep(.6,.95,up);c*=mix(vec3(1.),vec3(1.08,1.,.9),sb);
      c=mix(c,vec3(.56,.44,.32)*(.85+.3*g0),smoothstep(.5,.9,up)*smoothstep(.35,.65,dn3(p*.9+20.)+.2*dn3(p*6.))*.36);
      /* rain streaks down the faces from the lips, and desert varnish under the overhangs */
      float sk=smoothstep(.5,.75,dn3(vec3(p.x*6.,p.y*.35,p.z*6.)+sd*3.))*(.5+.5*dn3(vec3(p.x*24.,p.y*1.1,p.z*24.)))*stp;c=mix(c,c*vec3(.42,.38,.36),sk*.6);
      float ov=smoothstep(-.15,-.65,vUp);c=mix(c,c*vec3(.5,.44,.4),ov*.7);
      float cw=.005+.004*dn3(p*6.),aw=cw+px*.8,
        d1=abs(fract(dot(p.xz,vec2(.81,.59))*.6+.2*dn3(p*.7+1.)+sd*.61)-.5)/.6,
        d2=abs(fract(dot(p.xz,vec2(-.59,.81))*.5+.25*dn3(p*.6+5.)+sd*.37)-.5)/.5,
        k1=smoothstep(.55,.65,dn3(p*.5+2.)),k2=smoothstep(.62,.7,dn3(p*.55+12.));
      float ck=min(1.,(1.-smoothstep(cw,aw,d1))*k1+(1.-smoothstep(cw,aw,d2))*k2),
        gv=min(1.,(1.-smoothstep(0.,.05,d1))*k1+(1.-smoothstep(0.,.05,d2))*k2);
      /* the joints and the deep cracks of the photographs hold the damp: dark, and smooth where wet */
      float wc=max(ck,smoothstep(.55,.2,tAo));c*=(1.-.75*ck*fd(px,.04))*(1.-.2*gv);c=mix(c,c*vec3(.45,.42,.4),wc*.5);
      float lfn=dn3(p*85.+7.),lo=smoothstep(.9,.93,dn3(p*4.4+11.)+.3*dn3(p*14.+2.)+.14*dn3(p*45.)+.08*(lfn-.5))*smoothstep(.3,.75,up)*(.4+.6*smoothstep(.35,.6,dn3(p*.6+9.))),
        lg=smoothstep(.95,.98,dn3(p*3.6+29.)+.32*dn3(p*12.+6.)+.16*dn3(p*40.+1.)+.08*(lfn-.5))*smoothstep(-.35,.35,up)*smoothstep(.3,.55,dn3(p*.7+3.));
      lo*=(.4+.6*ao)*(.55+.45*smoothstep(.25,.55,dn3(p*60.+3.)));lg*=(.4+.6*ao)*(.6+.4*smoothstep(.3,.6,lfn));float lc=max(lo,lg);
      c=mix(c,vec3(.3,.32,.24)*(.75+.5*dn3(p*60.+4.)),lg*.6);c=mix(c,mix(vec3(.64,.36,.08),vec3(.52,.42,.14),smoothstep(.4,.7,dn3(p*9.+5.)))*(.65+.7*dn3(p*70.)),lo*.8);
      float mo=smoothstep(.68,.8,dn3(p*.8+41.)+.28*dn3(p*5.+3.)+.1*dn3(p*28.))*smoothstep(.6,.92,up)*(.6+.4*ao)*(.55+.45*uG);
      c=mix(c,mix(vec3(.17,.15,.08),vec3(.14,.22,.06),uG)*(.7+.6*dn3(p*36.+8.)),mo*.45);lc=max(lc,mo);
      c=mix(c,vec3(.12,.1,.08),(1.-ao)*(1.-ao)*.55);
      diffuseColor.rgb=c*(1.-.5*uWet*(1.-.4*lc));`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      if(uHasT>.5)normal=normalize(mat3(vAX,vAY,vAZ)*tN);
      {float h=(g1-.5)*.0004*fd(px,.015)+(g3-.5)*.0007*fd(px,.04)-mi*.00015+(dn3(p*7.)-.5)*.004*fd(px,.12)-ck*.006-gv*.004-pl*stp*.006+lc*.0015;${DBUMP}}`)
    .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=clamp(mix(.55+.5*tR,.42+.4*tR,sb)+.08*gw+.06*lc+.05*(1.-sb)*(1.-ov)-.22*qz-.4*mi,.3,1.);
      roughnessFactor=mix(roughnessFactor,.45,wc*.6);roughnessFactor=mix(roughnessFactor,.3,uWet*(1.-lc));`)};
withSoft(prM,"serPrideS");
/* the pride rock (PRS, 15-layout.js), each piece lofted through rings across its length. A ring is a rounded box (a
   superellipse) set on a frame: centre, across, up, half-width and half-height; the slab's rings stand upright, its top
   following prTop and its underside lying in the ground at the back, then sweeping up under the overhang. Then it is
   weathered: the beds, a hand to a forearm thick, each stand proud or sit back along the flanks (the hard ones as fins),
   the wind has scooped hollows (tafoni) out of the soft ones and honeycombed the overhang's roof, the joints cut down
   across it as deep clefts (the rings crowd in round each one), and corners, edges and ends have broken away along flat
   fracture planes. Fallen slabs lie at its foot (PRS) among talus chipped off it. Each vertex's occlusion is marched
   through the rock's own height raster (RK) and the ground, so crevices, clefts and the shade under the overhang come
   from the stone itself */
function prideRock(tufts){const A=acc(),I4=new T.M4(),main=PRS[0],up=new V3(0,1,0),fb=(x,y,z,o)=>fbm3(x+o,y,z,2)-.5,
    fr=s=>{const v=Math.sin(s*127.1)*43758.5453;return v-Math.floor(v)};
  /* round the section: the top, one side, the underside, the other side; the underside is flat and mostly in the ground,
     so it takes a few points only */
  const sqP=(q,b)=>{const s=(1-b)/2-.24;return q<.24?[-1+q/.12,1]:q<.24+s?[1,1-2*(q-.24)/s]:q<.24+s+b?[1-2*(q-.24-s)/b,-1]:[-1,-1+2*(q-.24-s-b)/s]};
  const slab=(p,t)=>{const[cx,cz]=prAt(p,t,0),[hx,hz]=prH(p),top=prTop(p,t),tn=1-1.7*PRL/p.l;
    let hw=mix(p.l0,p.l1,t)*.5*(1+.14*fb(t*3,0,0,p.sd*7)),th=mix(p.t0,p.t1,ss(.2,1,t))*(1+.25*fb(t*4,1,0,p.sd*3));
    if(t>tn){const q=(t-tn)/(1-tn),k=Math.sqrt(Math.max(0,1-q*q));hw*=.18+.82*Math.pow(k,.8);th*=.55+.45*k}
    const g=Math.min(gH(cx,cz),gH(cx+hz*hw,cz-hx*hw),gH(cx-hz*hw,cz+hx*hw))-.45,k=ss(p.c0,p.c1,t),bot=mix(g,top-th,1-(1-k)**2);
    return{C:new V3(cx,(top+bot)/2,cz),L:new V3(hz,0,-hx),U:up,hw,hh:(top-bot)/2,yr:top}};
  const blk=(p,t)=>{const[hx,hz]=prH(p),[ox,oz]=prW(p.s,p.u),tc=t-.5,cx=ox+hx*p.l*tc,cz=oz+hz*p.l*tc,g=gH(ox,oz),q=Math.abs(tc)*2;
    let top=g+p.h*.8+p.tl*p.l*tc,bot=g-.3,hw=p.w*.5*(1+.16*fb(t*2.5,0,0,p.sd*5));
    if(q>.55){const k=Math.sqrt(Math.max(0,1-((q-.55)/.45)**2));hw*=.3+.7*k;top=bot+(top-bot)*(.4+.6*k)}
    return{C:new V3(cx,(top+bot)/2,cz),L:new V3(hz,0,-hx),U:up,hw,hh:(top-bot)/2,yr:top}};
  const pB=new V3(...[prW(PRS[5].s,PRS[5].u)].map(([x,z])=>[x,gH(x,z)-.4,z])[0]),
    pT=(()=>{const t=PRS[5].s1/main.l,f=slab(main,t),[x,z]=prW(PRS[5].s1,PRS[5].u1);return new V3(x,f.C.y-f.hh+.35,z)})(),
    pA=pT.clone().sub(pB).normalize(),pL=new V3().crossVectors(pA,up).normalize(),pU=new V3().crossVectors(pL,pA).normalize();
  const pil=(p,t)=>{const f=1.3-.5*ss(0,.4,t)+.2*ss(.75,1,t);
    return{C:pB.clone().lerp(pT,t),L:pL,U:pU,hw:p.w*.5*f*(1+.1*fb(t*3,0,0,p.sd)),hh:p.d*.5*f,yr:pT.y}};
  /* the distance to the nearest of points scattered one to a cell: the wind's hollows are its pits */
  const wor=(x,y,z)=>{const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let m=9;
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const i=ix+a,j=iy+b,k=iz+c,h=i*12.71+j*31.17+k*7.47;
      const dx=i+fr(h)-x,dy=j+fr(h+1.93)-y,dz=k+fr(h+4.79)-z,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d}return Math.sqrt(m)};
  /* a flat break: everything past the plane is pressed back onto it, only within span metres along the piece of where it was struck */
  const cut=(v,FP,s)=>{for(const f of FP){const e=v.dot(f.n)-f.d;if(e<=0)continue;const w=f.span?1-ss(f.span*.5,f.span,Math.abs(s-f.s)):1;if(w>0)v.addScaledVector(f.n,-e*w)}};
  const PC=[];
  for(const p of PRS){if(p.k==="pil")continue;const sl=p.k==="slab",sm=p.k==="blk"&&p.l<1.2,fn=sl?slab:p.k==="pil"?pil:blk,r=lcg(p.sd*97+5),len=p.k==="pil"?pT.distanceTo(pB):p.l,
      N0=sl?Math.round(p.l*(MOB?4:9)):p.k==="pil"?(MOB?7:11):sm?(MOB?6:8):(MOB?8:11),
      M=sl?(MOB?24:44):p.k==="pil"?(MOB?13:22):sm?(MOB?10:18):(MOB?14:24),QB=p.k==="pil"?.24:sl?.11:.1,E=sl?3.6:p.k==="pil"?3:2.7,
      P=[],Ix=[],X4=[],SB=[],JT=p.k==="pil"?[]:sl?[.2+.12*r(),.45+.1*r(),.93+.03*r()]:[.3+.4*r()];
    /* the rings: evenly along it, and crowded round each joint so its cleft has a floor and two walls */
    let ts=[];for(let i=0;i<=N0;i++)ts.push(i/N0);for(const j of JT)for(const d of[-.12,-.06,-.025,0,.025,.06,.12])ts.push(j+d/len);
    ts=ts.filter(t=>t>=0&&t<=1).sort((a,b)=>a-b).filter((t,i,a)=>!i||t-a[i-1]>.004);const N=ts.length-1;
    /* the sheets granite peels in, counted down from the piece's top: a forearm to a stride thick, thicker the deeper */
    const BT=[0];for(let k=0;BT[BT.length-1]<9;k++)BT.push(BT[BT.length-1]+(.2+.22*fr(k*7.31+p.sd*1.9)+.05*k)*(sl?1:.8));
    const bed=L=>{L=Math.max(0,L);let i=0;while(i<BT.length-2&&BT[i+1]<=L)i++;return[i,(L-BT[i])/(BT[i+1]-BT[i])]};
    /* the breaks: chips off the top and bottom edges and the flanks, and the ends broken square (the slab's nose, both ends of a block);
       the top corners of the main slab stay whole where the lions climb its tail and lie on it */
    const FP=[],Ax=new V3(),nC=sl?(MOB?8:11):p.k==="pil"?3:sm?2:4;
    for(let q=0;q<nC+(sl?1:p.k==="pil"?0:2);q++){const end=q>=nC,tk=end?(sl?1:q-nC):.04+.92*r(),f=fn(p,cl(tk,.001,.999));
      if(p.k==="pil")Ax.copy(pA);else{const[hx,hz]=prH(p);Ax.set(hx,0,hz)}
      const n=new V3(),sg=r()<.5?-1:1;let Q,cu;
      if(end){const e=tk>.5?1:-1;n.copy(Ax).multiplyScalar(e).addScaledVector(f.U,.15+.4*r()).addScaledVector(f.L,(r()-.5)*.7).normalize();Q=f.C;cu=(sl?.12:.08)+.12*r();
        FP.push({n,d:n.dot(Q)-cu,s:tk*len,span:0});continue}
      let yc=r()<.6?1:r()<.5?0:-.55;if(p===main&&(tk<.45||tk>.58&&tk<.95)&&yc===1)yc=0;
      n.copy(f.L).multiplyScalar(sg*(.55+.45*r())).addScaledVector(f.U,yc>.5?.4+.6*r():yc<0?-(.2+.4*r()):(r()-.5)*.5).addScaledVector(Ax,(r()-.5)*.9).normalize();
      Q=f.C.clone().addScaledVector(f.L,sg*f.hw).addScaledVector(f.U,f.hh*yc);cu=(.04+.13*r())*(sl?1.2:1)*Math.min(1,f.hw/.5)*(p===main&&tk<.45?.5:1);
      FP.push({n,d:n.dot(Q)-cu,s:tk*len,span:.35+.8*r()})}
    for(let i=0;i<=N;i++){const t=ts[i],f=fn(p,t);
      for(let k=0;k<M;k++){let[x,y]=sqP(k/M,QB);const d=Math.pow(Math.abs(x)**E+Math.abs(y)**E,1/E);x/=d;y/=d;
        _v.copy(f.C).addScaledVector(f.L,x*f.hw).addScaledVector(f.U,y*f.hh);
        const L0=f.yr-_v.y,Ld=L0+.07*Math.sin(L0*6.1+p.sd)+.06*fb(_v.x*.8,_v.y*.5,_v.z*.8,p.sd),[bi,bf]=bed(Ld),
          bh=fr(bi*7.31+p.sd*1.9),sw=ss(.5,.88,Math.abs(x))*(1-ss(.88,.99,y));
        const jt=JT.reduce((s,j)=>s+Math.exp(-((((t-j)*len)/.075)**2)),0);
        /* each sheet's top edge is a joint the face is set back along, its foot a lip standing proud of the sheet below
           where that one has spalled; a few weathering pits (tafoni) on the shaded faces */
        const hol=ss(.55,.14,wor(_v.x/.34,_v.y/.26,_v.z/.34))*ss(.5,.68,fbm3(_v.x*.5+p.sd,_v.y*.5,_v.z*.5,2))*(1-ss(.4,.8,y))*(bh<.5?1:.3);
        const sj=1-ss(0,.22,bf),lp=ss(.72,.97,bf)*(bh>.45?1:.4);
        const ins=(.045*sj-.03*lp+.03*fb(_v.x*1.2,_v.y*1.6,_v.z*1.2,p.sd*3)+.2*jt*Math.min(1,f.hw/1.1)*(1-.75*ss(.5,.9,y))+.07*hol*Math.min(1,f.hw/.6))*sw;
        _v.addScaledVector(f.L,-Math.sign(x)*ins);
        if(y>.55&&jt>.04)_v.y-=.17*jt*ss(.55,.9,y)*(.45+.55*ss(.2,.9,Math.abs(x)));
        _v.addScaledVector(f.L,x*(.14*fb(_v.x*.7,_v.y*.7,_v.z*.7,p.sd*9)*f.hw/2+.06*fb(_v.x*1.8,_v.y*6,_v.z*1.8,p.sd*4)*sw));
        if(y>.85)_v.y+=(.035*(1-x*x)+.04*fb(_v.x*1.3,0,_v.z*1.3,p.sd*2))*(sl?1:.6);
        else if(y<-.7&&sl)_v.y+=.12*fb(_v.x*1.6,_v.y,_v.z*1.6,p.sd*4)*ss(.3,.7,t)+.07*ss(.55,.15,wor(_v.x/.22,_v.y/.22,_v.z/.22))*ss(.35,.7,t);
        cut(_v,FP,t*len);
        P.push(_v.x,_v.y,_v.z);X4.push(Ld,1,p.sd/11,ss(.55,.95,y));SB.push(bi+bf)}}
    for(let i=0;i<N;i++)for(let k=0;k<M;k++){const a=i*M+k,b=i*M+(k+1)%M;Ix.push(a,b,a+M,b,b+M,a+M)}
    for(const[i,s]of[[0,-1],[N,1]]){const f=fn(p,ts[i]),c=P.length/3;_v.copy(f.C).addScaledVector(f.C.clone().sub(fn(p,cl(ts[i]-s*.04,0,1)).C),.4);cut(_v,FP,ts[i]*len);
      P.push(_v.x,_v.y,_v.z);X4.push(f.yr-_v.y,1,p.sd/11,.5);SB.push(bed(f.yr-_v.y).reduce((a,b)=>a+b));for(let k=0;k<M;k++)s<0?Ix.push(c,(k+1)%M,k):Ix.push(c,N*M+k,N*M+(k+1)%M)}
    /* one face in the middle of the top tells which way the loop winds; outward it must face */
    {const k=Math.round(M*.15),i=N>>1,a=i*M+k,b=i*M+k+1,c=a+M,v=j=>new V3(P[j*3],P[j*3+1],P[j*3+2]),
      n=new V3().crossVectors(v(b).sub(v(a)),v(c).sub(v(a)));if(n.dot(fn(p,ts[i]).U)<0)for(let j=0;j<Ix.length;j+=3)[Ix[j+1],Ix[j+2]]=[Ix[j+2],Ix[j+1]]}
    const g=geoFrom(P,null,null,Ix);rkRaster(g,I4,!sl);PC.push({p,g,X4,SB});
    /* grass in the cracks along the top's edges and round the foot, where soil collects */
    if(sl)for(let t=.06;t<.84;t+=.05)for(const sg of[-1,1]){const f=slab(p,t),u=sg*(f.hw-.28*PRB-.15*r()),x=f.C.x+f.L.x*u,z=f.C.z+f.L.z*u;
      if(r()<.55&&!LION_BEDS.some(b=>Math.hypot(x-b[0],z-b[1])<.95))tufts.push([x,0,z,.25+.35*r(),1])}
    const fp=PRF[PRS.indexOf(p)];for(let k=0;k<(sl?10:4);k++){const a=r()*TAU,c=Math.cos(fp[5]),s=Math.sin(fp[5]),lu=Math.cos(a)*(fp[2]+.15),lv=Math.sin(a)*(fp[4]+.15),
      x=fp[0]+lu*c+lv*s,z=fp[1]-lu*s+lv*c;tufts.push([x,0,z,.45+.3*r(),1])}}
  /* talus: chips and blocks broken off the rock, lying round its foot under the overhang and the flanks, half sunk in the
     soil; none on the lions' way up at the back of the slab or onto the ledge */
  const r=lcg(7177),root0=prW(0,0),ledge0=prW(PRS[1].s,PRS[1].u),TL=[];
  for(let c=0;c<900&&TL.length<(MOB?10:32);c++){const i=r()<.6?0:r()<.3?1:2+Math.floor(r()*(PRS.length-2));const fp=PRF[i];if(!fp)continue;
    const a=r()*TAU,ex=1+(.06+.4*r()*r())/Math.max(.3,Math.min(fp[2],fp[4])),cy=Math.cos(fp[5]),sy=Math.sin(fp[5]),lu=Math.cos(a)*fp[2]*ex,lv=Math.sin(a)*fp[4]*ex,
      x=fp[0]+lu*cy+lv*sy,z=fp[1]-lu*sy+lv*cy;
    if(inBould(x,z,.02)||Math.hypot(x-root0[0],z-root0[1])<1.4||Math.hypot(x-ledge0[0],z-ledge0[1])<1||TL.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]+.12))continue;
    TL.push([x,z,(.05+.2*r()*r())*(i===0?1.2:1)])}
  for(const[x,z,s0]of TL){const g=new T.Sphere(1,MOB?5:7,MOB?3:4),Pq=g.attributes.position,sd=x*3.7+z,jn=new V3(Math.cos(sd),.6,Math.sin(sd)).normalize(),jm=new V3(-Math.sin(sd*1.3),-.2,Math.cos(sd*1.3)).normalize();
    for(let i=0;i<Pq.count;i++){_v.fromBufferAttribute(Pq,i).multiplyScalar(1+.3*(fbm3(_v.x*1.4+sd,_v.y*1.4,_v.z*1.4,2)-.5));
      for(const[nn,dd]of[[jn,.45],[jm,.55]]){const e=_v.dot(nn)-dd;if(e>0)_v.addScaledVector(nn,-e)}Pq.setXYZ(i,_v.x*s0*1.2,_v.y*s0*.65,_v.z*s0)}
    g.deleteAttribute("uv");g.computeVertexNormals();const Mq=new T.M4().compose(_v.set(x,gH(x,z)+s0*.12,z),new Q4().setFromAxisAngle(_yAx,sd*5),_v2.set(1,1,1));
    g.applyMatrix4(Mq);const X4=[],SB=[];for(let i=0;i<Pq.count;i++){const Ld=.3+s0-(Pq.getY(i)-gH(x,z));X4.push(Ld,1,fr(sd)*.9,.5);SB.push(Ld/.2)}
    PC.push({p:null,g,X4,SB,tal:1})}
  /* the occlusion: a dozen rays over each vertex's hemisphere marched through the rock's tops and undersides and the ground */
  const{x0,z0,d:rd,nx:rnx,nz:rnz,a:ra,b:rb,fp:rfp}=RK,GG=new Float32Array(rnx*rnz);
  for(let j=0;j<rnz;j++)for(let i=0;i<rnx;i++)GG[j*rnx+i]=gH(x0+i*rd,z0+j*rd);
  const solid=(x,y,z)=>{const i=Math.round((x-x0)/rd),j=Math.round((z-z0)/rd);if(i<0||j<0||i>=rnx||j>=rnz)return y<gH(x,z);const k=j*rnx+i;
    if(y<GG[k])return true;return rfp[k]&&ra[k]>-90&&y<ra[k]&&(rb[k]>1e8||y>rb[k]-.03)};
  const DIRS=[];for(let k=0;k<12;k++){const ct=Math.sqrt(1-(k+.5)/12),st=Math.sqrt(1-ct*ct),a=k*2.39996;DIRS.push([Math.cos(a)*st,ct,Math.sin(a)*st])}
  const STEPS=[.05,.11,.19,.3,.45,.65,.9],tg=new V3(),bt=new V3(),nr=new V3(),pp=new V3();
  const occl=(X,Y,Z,n)=>{tg.set(Math.abs(n.y)<.9?0:1,Math.abs(n.y)<.9?1:0,0).cross(n).normalize();bt.crossVectors(n,tg);let v=0;
    for(const[a,b,c]of DIRS){nr.copy(tg).multiplyScalar(a).addScaledVector(n,b).addScaledVector(bt,c);let h=1;
      for(const s of STEPS){pp.set(X,Y,Z).addScaledVector(n,.035).addScaledVector(nr,s);if(solid(pp.x,pp.y,pp.z)){h=s/1.1;break}}v+=h}
    return v/DIRS.length};
  const wd=new V3(Math.cos(2.6),0,Math.sin(2.6)),nn=new V3();
  for(const{p,g,X4,SB,tal}of PC){const Pg=g.attributes.position,Nn=g.attributes.normal,Cc=[];
    for(let i=0;i<Pg.count;i++){const X=Pg.getX(i),Y=Pg.getY(i),Z=Pg.getZ(i),gh=gH(X,Z),n1=fbm3(X*.6+(p?p.sd:3),Y*.8,Z*.6,3);nn.fromBufferAttribute(Nn,i);const ny=nn.y;
      let ao=occl(X,Y,Z,nn)*(.8+.2*ss(-.75,.55,ny))*(.72+.28*ss(-.1,.6,Y-gh));if(p&&p.k==="pil")ao*=.85;
      const warm=cl(.75*ss(.25,.85,ny)*X4[i*4+3]+.45*ss(.45,.7,n1)*ss(-.5,0,ny),0,1),c=sC(.54,.48,.42).lerp(sC(.7,.6,.49),warm);
      c.multiplyScalar(.85+.3*fbm3(X*1.6,Y*1.6,Z*1.6,2));c.lerp(sC(.42,.35,.3),ss(-.15,-.75,ny)*.5);
      /* the faces the weather comes from have gone grey */
      c.lerp(sC(.52,.5,.47),ss(.2,.7,-nn.dot(wd))*ss(.4,.65,n1)*.35);
      c.lerp(sC(.36,.29,.21),ss(.4,0,Y-gh)*.55);c.multiplyScalar(.5+.5*ao);Cc.push([c.r,c.g,c.b]);X4[i*4+1]=ao}
    accAdd(A,g,null,i=>Cc[i],{aSt:{n:4,v:i=>X4.slice(i*4,i*4+4)},aSb:{n:1,v:i=>[SB[i]]}})}
  for(const t of tufts)if(t[4])t[1]=gS(t[0],t[2]);
  const m=new T.Mesh(accGeo(A),prM);m.castShadow=m.receiveShadow=true;m.userData.refl=1;W.add(m);
  return m}
(function rocks(){const A=acc(),AU=acc(),M=new T.M4(),q=new Q4(),sc=new V3(),p=new V3(),nw=new V3(),fr=s=>{const v=Math.sin(s*127.1)*43758.5453;return v-Math.floor(v)};
  /* every kopje boulder as an ellipsoid, for the shade it throws into its neighbours' crevices */
  const KB=BOULD.slice(0,NKOP).map(([x,z,rx,ry,rz,yaw,,lift],i)=>({x,y:gH(x,z)+ry*.42+(lift||0),z,rx,ry,rz,c:Math.cos(yaw),s:Math.sin(yaw),i}));
  const occ=(X,Y,Z,nx,ny,nz,self)=>{let o=1,mg=9;for(const b of KB){if(b.i===self)continue;const dx=X-b.x,dy=Y-b.y,dz=Z-b.z,R=Math.max(b.rx,b.ry,b.rz)+1;
      if(dx*dx+dy*dy+dz*dz>R*R)continue;const r=Math.hypot((dx*b.c-dz*b.s)/b.rx,dy/b.ry,(dx*b.s+dz*b.c)/b.rz),gap=(r-1)*Math.min(b.rx,b.ry,b.rz);
      mg=Math.min(mg,gap);if(gap>.8)continue;const tw=-(nx*dx+ny*dy+nz*dz)/Math.hypot(dx,dy,dz);o*=1-.62*ss(.8,-.05,gap)*(.3+.7*cl(tw,0,1))}return[o,mg]};
  const tufts=[];
  /* o.half: one half of a block split down a joint, [angle of the joint's normal in the boulder's frame, gap in metres, ±1] */
  const add=(x,y,z,rx,ry,rz,yaw,sd,under,crown,o)=>{o=o||{};const big=Math.max(rx,rz)>=1.05,huge=!under&&Math.max(rx,ry,rz)>=1.6,lifted=!!o.lifted,hf=o.half,
      kp=o.kop?.78:1,ws=Math.round(kp*(under?(MOB?9:12):MOB?(huge?20:big?17:13):(huge?34:big?30:20))),hs=Math.round(kp*(under?(MOB?6:8):MOB?(huge?12:big?10:8):(huge?22:big?18:12))),th=under||lifted?Math.PI:Math.PI*.74,
      g=new T.Sphere(1,hf?Math.round(ws*.8):ws,hf?Math.round(hs*.85):hs,0,TAU,0,th),P=g.attributes.position,yC=Math.cos(th)+1e-4,
      ja=sd*2.4,jn=new V3(Math.cos(ja),.25*Math.sin(sd*1.7),Math.sin(ja)).normalize(),jd=.62+.12*Math.sin(sd*3.1),
      /* corestones weather out of the jointed granite as rounded blocks: a superellipse between a ball and a box */
      pE=under?2:o.kop?2.6+.5*fr(sd*1.7):crown?2.1+.15*fr(sd):2.2+.55*fr(sd*1.7),kE=1+.55*(Math.pow(3,.5-1/pE)-1),
      sa=new V3(.22*Math.sin(sd*5.1),1,.22*Math.cos(sd*3.7)).normalize(),hn=hf?new V3(Math.cos(hf[0]),0,Math.sin(hf[0])):null,F=new Float32Array(P.count);
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const rim=th<3&&_v.y<yC;
      if(under){const n=fbm3(_v.x*1.3+sd,_v.y*1.3,_v.z*1.3,4)-.5;_v.multiplyScalar((1+.3*n)*Math.pow(Math.pow(Math.abs(_v.x),2.6)+Math.pow(Math.abs(_v.y),2.6)+Math.pow(Math.abs(_v.z),2.6),-1/2.6)*.9);if(_v.y>.4)_v.y=.4+(_v.y-.4)*.3;F[i]=-1;P.setXYZ(i,_v.x,_v.y,_v.z);continue}
      const ax=Math.abs(_v.x),ay=Math.abs(_v.y),az=Math.abs(_v.z),f=_v.dot(sa)*(o.kop?.65:.8)+(o.kop?1.9:1.3)*(fbm3(_v.x*1.5+sd*3,_v.y*1.5,_v.z*1.5,3)-.5);
      let r=Math.pow(Math.pow(ax,pE)+Math.pow(ay,pE)+Math.pow(az,pE),-1/pE)/kE;
      r*=1+(o.kop?.27:big?.2:.14)*(fbm3(_v.x*1.1+sd,_v.y*1.1,_v.z*1.1,2)-.5)+.035*(fbm3(_v.x*3.3,_v.y*3.3+sd,_v.z*3.3,2)-.5);
      /* the onion skin: two sheets still cap the crown, each ending in a ragged lip where the next one has spalled away */
      r*=1+(o.kop?.065:.05)*ss(.27,.33,f)+(o.kop?.05:.04)*ss(.59,.65,f);F[i]=f;_v.multiplyScalar(r);
      if(_v.y<-.35)_v.y=-.35+(_v.y+.35)*.25;if(rim){_v.x*=.85;_v.z*=.85;_v.y=-.8}
      /* granite parts along joints: one flat face cut through each boulder, and its crown flaked off flat */
      const e=_v.x*jn.x+_v.y*jn.y+_v.z*jn.z-jd+.1;if(e>0)_v.addScaledVector(jn,-(e>.2?e-.1:e*e*2.5)*.9);
      if((big||o.kop)&&!crown){const e3=_v.x*jn.z-_v.z*jn.x-jd-.05;if(e3>0)_v.x-=jn.z*(e3>.2?e3-.1:e3*e3*2.5)*.8,_v.z+=jn.x*(e3>.2?e3-.1:e3*e3*2.5)*.8}
      if(hn){const e2=hf[2]*_v.dot(hn)+.02;if(e2>0)_v.addScaledVector(hn,-hf[2]*(e2>.2?e2-.1:e2*e2*2.5))}
      if(crown){const w=.24,t=_v.y-crown+w;if(t>2*w)_v.y=crown+(_v.y-crown)*.16;else if(t>0)_v.y-=.84*t*t/(4*w)}
      P.setXYZ(i,_v.x,_v.y,_v.z)}
    if(hn){const sh=-hf[2]*(.08+hf[1]/(rx+rz));for(let i=0;i<P.count;i++)P.setXYZ(i,P.getX(i)+hn.x*sh,P.getY(i),P.getZ(i)+hn.z*sh)}
    g.computeVertexNormals();q.setFromAxisAngle(_yAx,yaw);sc.set(rx,ry,rz);M.compose(p.set(x,y,z),q,sc);
    const N=g.attributes.normal,Cc=[],X4=[];
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const ly=_v.y,lh=hn?hf[2]*(_v.x*hn.x+_v.z*hn.z):0;_v.applyMatrix4(M);const X=_v.x,Y=_v.y,Z=_v.z;
      nw.set(N.getX(i)/rx,N.getY(i)/ry,N.getZ(i)/rz).applyQuaternion(q).normalize();
      let ao=1,mg=9;if(!under){const gh=gH(X,Z);[ao,mg]=occ(X,Y,Z,nw.x,nw.y,nw.z,o.self);ao*=.55+.45*ss(-.05,.55,Y-gh);
        if(hn)ao*=.3+.7*ss(-.05,.3,-lh*(rx+rz)*.5-hf[1]*.5);
        if(ao<.7&&nw.y>.3&&Y-gh>.15&&mg>.03&&!LION_BEDS.some(b=>Math.hypot(X-b[0],Z-b[1])<.95))tufts.push([X,Y,Z,ao])}
      const n=fbm3(X*.9+sd,Y*.9,Z*.9,3),tn=fr(sd*3.3),c=tn<.4?sC(.55,.5,.46):tn<.75?sC(.58,.53,.46):sC(.52,.5,.48);c.multiplyScalar(.8+.34*n);if(o.kop)c.multiplyScalar(.84).lerp(sC(.5,.4,.32),.18);
      if(under)c.multiplyScalar(.5).lerp(sC(.3,.23,.17),ss(.2,-.6,Y-underY(X,Z,islandF(X,Z)))*.5);c.lerp(sC(.22,.2,.19),ss(.32,.12,n)*.35);
      /* the foot of a boulder is stained with the soil and the wet it stands in, the crevices hold soil and shade */
      if(!under){c.lerp(sC(.34,.27,.19),ss(.45,0,Y-gH(X,Z))*.6);c.multiplyScalar(.42+.58*ao);c.lerp(sC(.28,.21,.14),(1-ao)*ss(.1,.6,nw.y)*.5)}
      Cc.push([c.r,c.g,c.b]);X4.push([F[i],ao,fr(sd*9.1),ly])}
    accAdd(under?AU:A,g,M,i=>Cc[i],{aRk:{n:4,v:i=>X4[i]}});if(!under)rkRaster(g,M)};
  /* a tor perched on the others is set down on the highest rock under its middle */
  BOULD.forEach(([x,z,rx,ry,rz,yaw,crown,lift],i)=>{let y=gH(x,z)+ry*.42+(lift||0);const o={self:i,lifted:lift>0,kop:i<NKOP},s=KSPLIT[i];
    if(lift>0){let b=-99;for(let k=0;k<16;k++){const a=k/8*TAU,d=k<8?.55:.25;b=Math.max(b,rkH(x+Math.cos(a)*d*rx,z+Math.sin(a)*d*rz))}if(b>-90){y=b+ry*.42;KB[i].y=y}}
    if(s){add(x,y,z,rx,ry,rz,yaw,i+13,false,crown,{...o,half:[s[0],s[1],1]});add(x,y,z,rx,ry,rz,yaw,i+13,false,crown,{...o,half:[s[0],s[1],-1]})}
    else add(x,y,z,rx,ry,rz,yaw,i+13,false,crown,o)});
  prideRock(tufts);
  {const{nx,a,fp}=RK;for(let k=nx;k<a.length-nx;k++)if(fp[k]&&a[k]<-90){const n=[a[k-1],a[k+1],a[k-nx],a[k+nx]].filter(v=>v>-90);if(n.length>2)a[k]=n.reduce((s,v)=>s+v,0)/n.length}
    const{x0,z0,d,b,rf}=RK;for(let k=0;k<a.length;k++)if(b[k]<1e8&&b[k]>gH(x0+(k%nx)*d,z0+Math.floor(k/nx)*d)+1)rf[k]=b[k]}
  /* the shade round the rock's foot by sky light: from every cell of its raster, how much of the sky the stone hides (the
     highest it stands over the grass's middle, round twelve bearings), and the dark under the overhang's roof */
  {const{x0,z0,d,nx,nz,a,fp,rf}=RK,cv=document.createElement("canvas");cv.width=nx;cv.height=nz;const im=cv.getContext("2d").createImageData(nx,nz);
    const AZ=[...Array(12)].map((_,k)=>[Math.cos(k*TAU/12),Math.sin(k*TAU/12)]),ST=[.1,.2,.32,.5,.75,1.05,1.45];
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i,g=gH(x0+i*d,z0+j*d)+.3;let o=0;
      if(rf[k]>-1e8)o=.62+.2*ss(2.2,1,rf[k]-g);
      else for(const[ax,az]of AZ){let m=0;for(const s of ST){const ii=Math.round(i+ax*s/d),jj=Math.round(j+az*s/d);if(ii<0||jj<0||ii>=nx||jj>=nz)break;
        const q=jj*nx+ii;if(fp[q]&&a[q]>-90)m=Math.max(m,(a[q]-g)/s)}o+=Math.atan(m)/(Math.PI/2)/AZ.length}
      const v=Math.round(255*cl(1-.78*o,0,1));im.data[k*4]=im.data[k*4+1]=im.data[k*4+2]=v;im.data[k*4+3]=255}
    cv.getContext("2d").putImageData(im,0,0);const t=new T.CTex(cv);t.flipY=false;t.needsUpdate=true;terU.uRA.value=t;terU.uRAb.value.set(x0-d/2,z0-d/2,nx*d,nz*d)}
  [[-6,-2],[7,-5],[-14,4],[3,9],[-3,-11],[13,6],[-17,-8],[17,-4]].forEach(([x,z],i)=>{const rho=islandF(x,z),y=underY(x,z,rho);add(x,y+.5,z,rr(1.6,2.8),rr(1.4,2.4),rr(1.6,2.6),rnd()*TAU,i+30,true)});
  const m=new T.Mesh(accGeo(A),rockM);m.castShadow=m.receiveShadow=true;m.userData.refl=1;W.add(m);
  /* the boulders under the island: nothing below them takes a shadow and the pond never sees them */
  const mu=new T.Mesh(accGeo(AU),rockM);mu.receiveShadow=true;mu.userData.L5=1;W.add(mu);
  /* grass rooted in the crevices, where soil has washed in between the boulders: tufts of arching blades, a few gone to straw,
     greening and drying with the season like the sward below and swaying in the wind */
  const r=lcg(1616),S=[],TF={P:[],N:[],C:[],I:[],W:[]};tufts.sort((a,b)=>a[3]-b[3]);
  for(const t of tufts){if(S.length>=(MOB?30:56))break;if(S.every(s=>Math.hypot(t[0]-s[0],t[2]-s[2])>.5))S.push(t)}
  for(const[X,Y,Z]of S){const nb=MOB?7:10+Math.floor(r()*5),k=.7+.6*r();
    for(let b=0;b<nb;b++){const a=r()*TAU,dx=Math.cos(a),dz=Math.sin(a),ln=.2+.5*r(),h=(.16+.26*r())*k,w=.009+.008*r(),dry=r()<.3,o=TF.P.length/3,
        bx=X+dx*.04*r(),bz=Z+dz*.04*r(),c0=dry?sC(.42,.34,.18):sC(.2,.27,.09),c1=dry?sC(.72,.6,.36):sC(.42,.5,.2);
      for(let s=0;s<=3;s++){const u=s/3,px=bx+dx*ln*h*u*u*1.4,py=Y-.02+h*(u-.35*ln*u*u),pz=bz+dz*ln*h*u*u*1.4,wd=w*(1-u*.85),c=c0.clone().lerp(c1,u);
        if(s<3){TF.P.push(px-dz*wd,py,pz+dx*wd,px+dz*wd,py,pz-dx*wd);for(let j=0;j<2;j++){TF.N.push(dx*.3,1,dz*.3);TF.C.push(c.r,c.g,c.b);TF.W.push(u*u)}}
        else{TF.P.push(px,py,pz);TF.N.push(dx*.3,1,dz*.3);TF.C.push(c.r,c.g,c.b);TF.W.push(1)}}
      TF.I.push(o,o+1,o+3,o+1,o+2,o+3,o+2,o+3,o+5,o+3,o+4,o+5,o+4,o+5,o+6)}}
  const tfM=new T.MSM({vertexColors:true,roughness:.9,side:2});
  tfM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uT:trU.uT,uWD:trU.uWD,uWS:trU.uWS,uG:trU.uG});
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float aSw;uniform float uT,uWS;uniform vec2 uWD;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed.xz+=uWD*aSw*(.025+.07*uWS)*(.6+.5*sin(uT*2.1+position.x*3.1+position.z*2.3));");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uG;")
      .replace("#include <color_fragment>","#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(l*vec3(1.75,1.32,.62),diffuseColor.rgb,uG);}")};
  tfM.customProgramCacheKey=()=>"serTuftS";
  if(TF.I.length){const tm=new T.Mesh(geoFrom(TF.P,TF.N,TF.C,TF.I,{aSw:{a:TF.W,n:1}}),tfM);tm.receiveShadow=true;W.add(tm)}})();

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
    for(let i=0;i<P.count;i++){const y=P.getY(i),c=.15*(.5+.5*ss(-.05,.4,y));C[i*3]=c*1.2;C[i*3+1]=c*.96;C[i*3+2]=c*.72}
    g.setAttribute("color",new T.BA(C,3));V.push(g)}
  const pts=[[],[],[],[]];for(let i=0;i<7000&&pts.reduce((s,a)=>s+a.length,0)<(MOB?160:330);i++){const x=rr(-23,23),z=rr(-18,18);if(!inIsland(x,z,.8)||inBould(x,z,-.1))continue;
    const kp=kopF(x,z),pd=pondD(x,z),bare=GM2.at(x,z,0),tr=GM.at(x,z,0);
    const w=Math.max(.3*ss(.1,.5,kp),ss(1.8,.2,pd)*ss(-.4,.1,pd)*.7,bare*.5,tr*.35,.015);
    if(r()>w)continue;const v=kp>.08?(r()<.6?1:r()<.5?2:0):pd<1.5?(r()<.6?0:3):Math.floor(r()*4);pts[v].push([x,z,kp>.08?rr(.05,.17):rr(.025,.08)])}
  pts.forEach((L,v)=>{const im=new T.IM(V[v],rockM,L.length),M=new T.M4(),q=new Q4(),sc=new V3();
    L.forEach(([x,z,s0],i)=>{q.setFromAxisAngle(_yAx,r()*TAU).multiply(_q.setFromAxisAngle(_xAx,(r()-.5)*.3));sc.set(s0*rr(.8,1.3),s0,s0*rr(.8,1.3));
      M.compose(_v.set(x,gH(x,z)-s0*.04,z),q,sc);im.setMatrixAt(i,M);const c=rr(.75,1.2),t=r(),w=t<.4?[1.22,.92,.68]:t<.7?[1.18,1.05,.86]:[1.08,.98,.86];im.setColorAt(i,_c1.setRGB(c*w[0],c*w[1],c*w[2]))});
    im.receiveShadow=true;W.add(im)})})();
/* rocks, a hand to a knee high, in a few loose groups round the pride rock's foot where its stone comes near the surface
   (the open plain is left to the grass): rounded cobbles, blocks split along a joint, flat slabs. Each is only its part above the ground. The bigger ones the
   animals walk round (55-nav.js) */
const PLAINROCK=[];
(function plainRocks(){const r=lcg(3131),V=[];
  for(let k=0;k<3;k++){const g=new T.Sphere(1,MOB?9:12,MOB?4:5,0,TAU,0,Math.PI*.62),P=g.attributes.position,jn=new V3(Math.cos(k*2.6+1),.5,Math.sin(k*2.6+1)).normalize();
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i);const n=fbm3(_v.x*1.3+k*7,_v.y*1.3,_v.z*1.3,3)-.5,n2=fbm3(_v.x*3.5,_v.y*3.5+k,_v.z*3.5,2)-.5;
      _v.multiplyScalar(1+.34*n+.08*n2);
      if(k===1){const e=_v.dot(jn)-.4;if(e>0)_v.addScaledVector(jn,-e*.9);_v.x*=1.15}else if(k===2){_v.y*=.5;_v.x*=1.3}
      if(_v.y<.06)_v.y=Math.min(_v.y,.02)-.1;P.setXYZ(i,_v.x,_v.y*.85,_v.z)}
    g.deleteAttribute("uv");g.computeVertexNormals();const C=new Float32Array(P.count*3);
    /* weathered granite: pinkish grey, darker and earth-stained low down, blotched with grey-green and rust lichen on top */
    for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),m=fbm3(x*4+k,y*4,z*4,2),c=.085*(.45+.55*ss(-.05,.45,y))*(.8+.45*m),
        li=ss(.58,.7,fbm3(x*6+9,y*6,z*6+k,2))*ss(.1,.4,y),ru=ss(.66,.74,fbm3(x*9,y*9+3,z*9,2))*ss(.2,.5,y);
      C[i*3]=c*(1.14-.06*li+.5*ru);C[i*3+1]=c*(1+.08*li+.12*ru);C[i*3+2]=c*(.88-.02*li-.25*ru)}
    g.setAttribute("color",new T.BA(C,3));V.push(g)}
  const L=[[],[],[]],N=MOB?14:20,ok=(x,z,m)=>inIsland(x,z,1.5)&&pondD(x,z)>3.5&&kopF(x,z)<.08&&!inBould(x,z,.4)&&GM.at(x,z,0)<.15&&GM.at(x,z,2)<.2&&GM2.at(x,z,2)<.1&&
    !TREE_EXCL.some(([ex,ez,er])=>Math.hypot(x-ex,z-ez)<er+m)&&!PLAINROCK.some(([px,pz,ps])=>Math.hypot(x-px,z-pz)<ps+m*.5);
  for(let c=0,g=0;c<500&&PLAINROCK.length<N&&g<4;c++){const a=r()*TAU,d=4.5+3*r(),cx=KOP.x-1.5+Math.cos(a)*d,cz=KOP.z+Math.sin(a)*d;if(!ok(cx,cz,1))continue;g++;const n=3+Math.floor(r()*4);
    for(let i=0;i<n&&PLAINROCK.length<N;i++){const a=r()*TAU,d=i?.3+1.1*r():0,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,s0=i?.08+.16*r()*r():.2+.16*r();
      if(!ok(x,z,.4))continue;PLAINROCK.push([x,z,s0]);L[i?Math.floor(r()*3):r()<.5?0:1].push([x,z,s0])}}
  L.forEach((Lv,v)=>{const im=new T.IM(V[v],rockM,Lv.length),M=new T.M4(),q=new Q4(),sc=new V3();
    Lv.forEach(([x,z,s0],i)=>{q.setFromAxisAngle(_yAx,r()*TAU).multiply(_q.setFromAxisAngle(_xAx,(r()-.5)*.25));sc.set(s0*rr(.85,1.3),s0*rr(.8,1.1),s0*rr(.85,1.3));
      M.compose(_v.set(x,gH(x,z)-s0*.05,z),q,sc);im.setMatrixAt(i,M);const c=rr(.85,1.15)*(1-.55*GM2.at(x,z,1)),t=r(),w=t<.5?[1.1,1,.88]:[1.16,.98,.8];im.setColorAt(i,_c1.setRGB(c*w[0],c*w[1],c*w[2]))});
    im.castShadow=im.receiveShadow=true;W.add(im)})})();
/* the water's edge: clumps of sedge (Cyperus) on the margin, each a fan of arching keeled leaves round a few stiff culms,
   every culm topped by a starburst of drooping bracts with the brown spikelets in their middle; and in the shallows
   cattails (Typha), tall flat blue-green leaves with a twist in them, standing round one or two stems with the brown cigar
   of the seed head and the bare spike above it. The leaves are veined lengthwise, a paler midrib down them, the tips dried */
(function wetland(){const sC0=sC;
  const mk=()=>({P:[],C:[],B:[],U:[],I:[]});
  let RW=1;const rib=(G,pts,w0,w1,c0,c1,tw)=>{const n=pts.length;const o=G.P.length/3;w0*=RW;w1*=RW;
    for(let i=0;i<n;i++){const p=pts[i],q=pts[Math.min(n-1,i+1)],q0=pts[Math.max(0,i-1)],dx=q[0]-q0[0],dz=q[2]-q0[2],l=Math.hypot(dx,dz)||1,u=i/(n-1),
        an=Math.atan2(dx,-dz)+(tw||0)*u,w=mix(w0,w1,u),tx=Math.cos(an)*w,tz=Math.sin(an)*w,c=c0.clone().lerp(c1,u);
      G.P.push(p[0]-tx,p[1],p[2]-tz,p[0]+tx,p[1],p[2]+tz);for(let k=0;k<2;k++){G.C.push(c.r,c.g,c.b);G.B.push(p[3],0);G.U.push(k,u)}}
    for(let i=0;i<n-1;i++){const a=o+i*2;G.I.push(a,a+1,a+3,a,a+3,a+2)}};
  const arch=(a,L,lean,droop,n,y0)=>{const o=[],dx=Math.cos(a),dz=Math.sin(a);for(let i=0;i<=n;i++){const t=i/n,h=L*(t-droop*t*t);o.push([dx*lean*L*t*t,(y0||0)+h,dz*lean*L*t*t,t])}return o};
  /* lo: the far clump, for when the whole margin is a few dozen pixels across: two segments to a rib, three bracts to a
     culm and no spikelet dots, drawn from the same random sequence so each clump keeps its shape. Its leaves are twice as
     wide and a shade lighter: a leaf a centimetre across is under a pixel there, and those only crawl as dark stubble */
  const clumps=lo=>{const r=lcg(2121),sg=lo?2:3;RW=lo?2.2:1;const sC=(a,b,c)=>sC0(a,b,c).multiplyScalar(lo?1.18:1);
  /* a sedge clump */
  const S=mk(),sl=sC(.34,.47,.18),sl2=sC(.42,.5,.22),sb=sC(.3,.42,.16),sk=sC(.3,.22,.11);
  for(let i=0;i<4;i++){const a=i/4*TAU+r()*.6;rib(S,arch(a,.55+.2*r(),.9,.55,sg),.016,.004,sl,sl2,.4)}
  for(let i=0;i<3;i++){const a=i/3*TAU+r(),lean=.08+.08*r(),H=.62+.22*r(),c=arch(a,H,lean,.05,sg);rib(S,c,.006,.004,sb,sb,0);
    const tp=c[sg];for(let k=0;k<5;k++){const b=k/5*TAU+r()*.5,L=.1+.06*r();if(!lo||!(k&1))rib(S,[[tp[0],tp[1],tp[2],1],[tp[0]+Math.cos(b)*L,tp[1]-L*.35,tp[2]+Math.sin(b)*L,1]],lo?.011:.008,.001,sl,sl2,0)}
    for(let q=0;q<2;q++){const b=q*1.7+r();if(!lo)rib(S,[[tp[0],tp[1],tp[2],1],[tp[0]+Math.cos(b)*.025,tp[1]+.03,tp[2]+Math.sin(b)*.025,1]],.009,.003,sk,sk,0)}}
  /* a cattail clump */
  const Cq=mk(),cl1=sC(.38,.5,.3),cl2=sC(.5,.55,.34),cs=sC(.36,.42,.2),hd=lo?sC(.3,.2,.11):sC(.24,.14,.07);
  for(let i=0;i<5;i++){const a=i/5*TAU+r()*.5;rib(Cq,arch(a,1.15+.45*r(),.35+.2*r(),.25,sg),.018,.004,cl1,cl2,1.4+r())}
  for(let j=0;j<2;j++){const ox=(j-.5)*.05,H=1.05+.25*r()-j*.2;rib(Cq,lo?[[ox,0,0,0],[ox,H,0,.95]]:[[ox,0,0,0],[ox,H*.5,0,.5],[ox,H,0,.95]],.006,.004,cs,cs,0);
    const o=Cq.P.length/3,M=lo?4:5,R=lo?[.008,.015,.008]:[.012,.022,.021,.011];for(let k=0;k<R.length;k++)for(let m=0;m<M;m++){const an=m/M*TAU;Cq.P.push(ox+Math.cos(an)*R[k],H*.78+k*H*.06*(lo?1.5:1),Math.sin(an)*R[k]);Cq.C.push(hd.r,hd.g,hd.b);Cq.B.push(.9,0);Cq.U.push(-1,0)}
    for(let k=0;k<R.length-1;k++)for(let m=0;m<M;m++){const a=o+k*M+m,b=o+k*M+(m+1)%M;Cq.I.push(a,a+M,b,b,a+M,b+M)}
    if(!lo)rib(Cq,[[ox,H*.96,0,1],[ox,H*1.12,0,1]],.003,.001,sk,sk,0)}
  return[S,Cq]};
  const geo=G=>geoFrom(G.P,null,G.C,G.I,{aB:{a:G.B,n:2},aU:{a:G.U,n:2}});
  const[S,Cq]=clumps(0),FAR=clumps(1).map(geo);RW=1;
  const m=new T.LAM({vertexColors:true,side:2});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uT:grU.uT,uWD:grU.uWD,uWS:grU.uWS,uG:grU.uG});
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uT,uWS;uniform vec2 uWD;attribute vec2 aB,aU;varying vec2 vU;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vU=aU;vec3 ip=instanceMatrix[3].xyz;float b=aB.x*aB.x*(.05+.14*uWS)*(1.2+sin(uT*1.7+ip.x*1.3+ip.z));transformed.x+=uWD.x*b;transformed.z+=uWD.y*b;`)
      .replace("#include <beginnormal_vertex>","#include <beginnormal_vertex>\nobjectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.55));");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nuniform float uG;varying vec2 vU;")
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(vU.x>-.5){float x=vU.x,v=vU.y,vein=.5+.5*sin(x*40.),mid=smoothstep(.12,0.,abs(x-.5));
          diffuseColor.rgb*=(.9+.1*vein)*(1.+.22*mid)*(.82+.25*v);
          /* the tips dry first, more so as the dry season goes on */
          float dry=smoothstep(.78-.3*(1.-uG),1.,v);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.32,.16)*(.8+.2*vein),dry*.8);}
        /* a few pixels off, the shade between the leaves is all that is left of a clump: lit as one tuft, not as dark stubble */
        diffuseColor.rgb*=1.+.5*smoothstep(18.,60.,length(vViewPosition));`)};
  withSoft(m,"serBulrushS");
  const place=(G,n,lo,hi,sc0,sc1,nz,refl)=>{const pts=[];for(let i=0;i<6000&&pts.length<n;i++){const a=rnd()*TAU,k=rr(.8,1.14),x=POND.x+Math.cos(a)*POND.rx*k,z=POND.z+Math.sin(a)*POND.rz*k,pd=pondD(x,z);
      if(pd<lo||pd>hi||fbm2(x*.45+nz,z*.45,2)<.47)continue;pts.push([x,z])}
    const im=new T.IM(geo(G),m,pts.length),M=new T.M4(),q=new Q4(),sc=new V3();
    pts.forEach(([x,z],i)=>{q.setFromAxisAngle(_yAx,rnd()*TAU);sc.setScalar(rr(sc0,sc1));M.compose(_v.set(x,gH(x,z)-.03,z),q,sc);im.setMatrixAt(i,M);
      const v=rr(.85,1.12);im.setColorAt(i,_c1.setRGB(v,v,v*rr(.9,1.05)))});
    im.receiveShadow=true;im.userData.refl=refl;if(!refl)im.userData.L5=1;W.add(im);return im};
  const ims=[place(S,MOB?70:150,-.7,.85,.8,1.35,0,0),place(Cq,MOB?40:85,-1.1,.2,.8,1.2,3,1)],NEAR=ims.map(m=>m.geometry);let far=0;XGEO.push(...NEAR,...FAR);const N0=ims.map(m=>m.count);
  /* the far clumps while the pond's width is drawn under about 320 pixels (back over 380) */
  UPD.push(()=>{const px=scrPx(POND.rx*2,Math.hypot(POND.x-_cl.x,POND.wy-_cl.y,POND.z-_cl.z)),f=far?px<380:px<320;
    if(f!==!!far){far=f?1:0;ims.forEach((m,i)=>{m.geometry=(f?FAR:NEAR)[i];m.count=f?Math.round(N0[i]*.6):N0[i]})}})})();
/* the sward does not stop at the lip: tufts lean out over the edge and droop, so the rim is ragged, not cut */
(function fringe(){const n=MOB?220:520,im=new T.IM(GRASS.geo[2],grCM,n),M=new T.M4(),q=new Q4(),qt=new Q4(),sc=new V3(),ax=new V3();let k=0;
  for(let i=0;i<n;i++){const a=i/n*TAU+(rnd()-.5)*.012,R=rimR(a)*rr(.975,.99),x=Math.cos(a)*R,z=Math.sin(a)*R;
    if(pondD(x,z)<1||kopF(x,z)>.35)continue;
    ax.set(-Math.sin(a),0,Math.cos(a));qt.setFromAxisAngle(ax,-rr(.5,1.1));q.setFromAxisAngle(_yAx,rnd()*TAU).premultiply(qt);
    sc.setScalar(rr(.55,1.05));M.compose(_v.set(x,gH(x,z)-.03,z),q,sc);im.setMatrixAt(k,M);im.setColorAt(k,_c1.setRGB(rnd(),rnd()*.4,rnd()));k++}
  im.count=k;im.receiveShadow=true;im.userData.L5=1;W.add(im)})();
UPD.push((dt,t)=>{trU.uT.value=t;trU.uWD.value.set(WIND.x,WIND.z);trU.uWS.value=cl(WIND.d,0,1.2);
  trU.uLf.value=.55+.45*SEA.lf;trU.uLfB.value=ss(.45,.9,SEA.lf)*1.05;trU.uLfS.value=.5+.5*SEA.lf;trU.uG.value=.4+.6*SEA.gE});
