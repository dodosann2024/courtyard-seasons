/* ---------------- the air at the ends of the day ----------------
   Dawn mist: sheets draped a little over the ground (two on a desktop), thicker in the hollows and over the pond's basin,
   drifting downwind in slow wisps; looked at across them they read as a layer, from above as a veil. A shade of it is
   left at dusk. Light shafts: at golden hour, faint beams hanging from the crowns along the sunlight, cylindrical
   billboards added to the light, bright only looking toward the low sun and more so with dust or mist in the air, faint from the overview.
   Both are drawn by the main camera only and switched off when they would show nothing. */
const AIR={U:{uT:{value:0},uCam:{value:new V3()},uSunL:{value:new V3(0,1,0)},uSunC:{value:new C3()},uMc:{value:new C3()},uMist:{value:0},uGold:{value:0},
  uWd:{value:new T.V2(1,0)},uFogC:{value:new C3()},uFn:{value:1e4},uFf:{value:2e4}},mist:[],shafts:null,dust:0,di:0};
BUILD.push(async()=>{const U=AIR.U,d=MOB?2.6:1.7,x0=-28,z0=-24,nx=Math.ceil(56/d)+1,nz=Math.ceil(48/d)+1;
  /* how far a spot lies under the ground round it (a hollow), and the pond's basin, as the mist's depth there */
  const low=(x,z)=>{const g=gH(x,z);let s=0;for(let k=0;k<8;k++){const a=k/8*TAU;s+=gH(x+Math.cos(a)*3.5,z+Math.sin(a)*3.5)}
    return Math.max(ss(0,.5,s/8-g),.55*ss(1.8,.2,pondD(x,z)))};
  for(const[li,off]of(MOB?[[0,.35]]:[[0,.28],[1,.72]])){const P=[],M=[],I=[],id=new Int32Array(nx*nz).fill(-1);
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*d,z=z0+j*d;if(!inIsland(x,z,1))continue;
      const rk=rkH(x,z)>-90;id[j*nx+i]=P.length/3;P.push(x,Math.max(gH(x,z),POND.wy,rk?rkH(x,z):-1e9)+off,z);
      M.push(low(x,z),rk?0:ss(1,4,(1-islandF(x,z))*20))}
    for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=id[j*nx+i],b=id[j*nx+i+1],c=id[(j+1)*nx+i],e=id[(j+1)*nx+i+1];
      if(a<0||b<0||c<0||e<0)continue;I.push(a,c,b,b,c,e)}
    const g=geoFrom(P,null,null,I,{aM:{a:M,n:2}});
    const m=new T.SM({uniforms:Object.assign({uLay:{value:li}},U),transparent:true,depthWrite:false,
      vertexShader:`uniform float uFn,uFf;attribute vec2 aM;varying vec2 vM;varying vec3 vWp;varying float vFg;
        void main(){vM=aM;vWp=position;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;vFg=smoothstep(uFn,uFf,-mv.z);}`,
      fragmentShader:`uniform float uT,uMist,uLay;uniform vec3 uCam,uSunL,uSunC,uMc;uniform vec2 uWd;uniform vec3 uFogC;varying vec2 vM;varying vec3 vWp;varying float vFg;`+GLSL_NOISE+`
        void main(){vec3 V=vWp-uCam;float dc=length(V);V/=dc;float tk=min(3.2,1./(abs(V.y)+.2));
          vec2 q=vWp.xz*.1+uWd*uT*.018+uLay*vec2(3.1,1.7);float n=dfbm(q),n2=dn2(vWp.xz*.42-uWd*uT*.05+uLay*5.);
          float k=uMist*vM.y*mix(.3,1.,vM.x)*smoothstep(.4,.85,n*.85+.28*vM.x+.22*n2-.12*uLay);
          float a=clamp(k*tk*.15,0.,.3)*smoothstep(2.,7.,dc);if(a<.004)discard;
          float fs=pow(max(0.,dot(V,uSunL)),6.);
          gl_FragColor=vec4(mix(mix(uMc,uSunC,.55*fs),uFogC,vFg),a);}`});
    m.customProgramCacheKey=()=>"serMist";
    const mesh=new T.Mesh(g,m);mesh.renderOrder=7;mesh.frustumCulled=false;mesh.visible=false;mesh.userData.L5=1;W.add(mesh);onSer(mesh);AIR.mist.push(mesh)}
  /* shafts: from under each crown clump the murmuration fitted (58m-murmur.js), the baobab's bottle left out */
  const E=(MU.E||[]).filter(e=>e[4]<2.5||e[1]-gH(e[0],e[2])>5),r=lcg(919),P=[],R=[],C=[],I=[];
  for(const e of E){const n=MOB?2:3;for(let k=0;k<n;k++){const a=r()*TAU,u=Math.sqrt(r())*.7,x=e[0]+Math.cos(a)*e[3]*u,z=e[2]+Math.sin(a)*e[5]*u,y=e[1]-e[4]*.4,
      w=.25+.35*r(),sd=r(),o=P.length/3,gy=gH(x,z);
    for(const[cu,cv]of[[-1,0],[1,0],[1,1],[-1,1]]){P.push(x,y,z);R.push(x,y,z,w);C.push(cu,cv,sd,gy)}I.push(o,o+1,o+2,o,o+2,o+3)}}
  if(P.length){const g=geoFrom(P,null,null,I,{aR:{a:R,n:4},aC:{a:C,n:4}});
    const m=new T.SM({uniforms:U,transparent:true,depthWrite:false,blending:2,side:2,
      vertexShader:`uniform vec3 uCam,uSunL;uniform float uFn,uFf;attribute vec4 aR,aC;varying vec3 vC;varying float vFg,vF;
        void main(){vec3 ax=-uSunL;float h=max(.5,aR.y-aC.w),L=min(h/max(-ax.y,.12),9.);
          vec3 P=aR.xyz+ax*L*aC.y,vd=normalize(P-uCam),cx=cross(ax,vd);float cl=length(cx);
          /* seen end on (straight down the beam) the side is any across it */
          vec3 sd=cl>.02?cx/cl:normalize(cross(ax,vec3(0,1,0)));P+=sd*aC.x*aR.w*mix(.7,1.5,aC.y);
          vC=aC.xyz;vF=pow(max(0.,dot(vd,uSunL)),2.);vec4 mv=modelViewMatrix*vec4(P,1.);float dC=length(P-uCam);vFg=max(max(smoothstep(uFn,uFf,-mv.z),1.-smoothstep(2.,6.,dC)),.7*smoothstep(22.,45.,dC));gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float uT,uGold;uniform vec3 uSunC;varying vec3 vC;varying float vFg,vF;`+GLSL_NOISE+`
        void main(){float u=vC.x,v=vC.y,a=(1.-u*u)*(1.-u*u)*smoothstep(0.,.12,v)*(1.-smoothstep(.45,1.,v));
          a*=.6+.4*dn2(vec2(v*2.5+vC.z*17.,uT*.15+vC.z*9.));a*=uGold*(.2+1.2*vF)*(1.-vFg)*.4;if(a<.002)discard;
          gl_FragColor=vec4(uSunC*a,1.);}`});
    m.customProgramCacheKey=()=>"serShaft";
    const mesh=new T.Mesh(g,m);mesh.renderOrder=8;mesh.frustumCulled=false;mesh.visible=false;mesh.userData.L5=1;W.add(mesh);onSer(mesh);AIR.shafts=mesh}});
const _aM=new T.M4();
UPD.push((dt,t)=>{const U=AIR.U;U.uT.value=t;_aM.copy(W.matrixWorld).invert();U.uCam.value.copy(De.position).applyMatrix4(_aM);
  if(st.lightDir)U.uSunL.value.copy(st.lightDir).transformDirection(_aM);U.uWd.value.set(WIND.x,WIND.z);
  /* dust in the air lately: puffs let go over the last few seconds */
  const di=DUST.i-AIR.di;AIR.di=DUST.i;AIR.dust+=(Math.min(1,di/Math.max(dt,1e-3)/40)-AIR.dust)*Math.min(1,dt*.6);
  const sunUp=(1-LK.night)*(1-ss(.45,.85,WX.ovc)),lo=LK.sunrise+LK.sunset;
  U.uMist.value=(LK.sunrise+.3*LK.sunset+.15*LK.night)*(1-.6*WX.ovc)*(1-.7*WX.rain)*(.8+.35*WX.wet);
  U.uGold.value=lo*sunUp*(1-.8*WX.rain)*(.7+.9*AIR.dust+.6*U.uMist.value);
  if(pi)U.uSunC.value.copy(pi.color).multiplyScalar(Math.min(pi.intensity,3.2)*.5);
  if(Jt.fog){U.uFogC.value.copy(Jt.fog.color);U.uFn.value=Jt.fog.near;U.uFf.value=Jt.fog.far;
    U.uMc.value.copy(Jt.fog.color).multiplyScalar(.85).lerp(_c1.set(dc?dc.color:0xffffff).multiplyScalar(dc?dc.intensity*.6:.5),.35)}
  for(const m of AIR.mist)m.visible=U.uMist.value>.01;if(AIR.shafts)AIR.shafts.visible=U.uGold.value>.01});
QX.AIR=AIR;
