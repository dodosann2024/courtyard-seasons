/* ---------------- sky: the desert's sky, unchanged ----------------
   The shared sky sphere (clouds, sun, moon, stars) follows the camera, lowered so its horizon lies on the cloud sea's horizon;
   the cloud-sea dome, the light presets, the weather smoothing, the colour grade and the sun shafts are the desert's own
   (src/desert.js, "sun", "sky", "colour grade", "time of day", "weather" and applyLighting), carried over line for line so the
   two scenes give the same sky for the same time, weather and wind. Only what has no place on a grassland is left out:
   dust storms, snow, hail and the sand mirage. */
await breathe();
const SUN={azL:157*D2R,lazL:148*D2R,el:15*D2R};
const sunAzW=()=>SUN.azL+YAW;
function loadTex(rel,k=0){
  return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{if(!img.naturalWidth)return img.onerror();const t=new T.CTex(img);t.colorSpace="srgb";t.wrapS=t.wrapT=1000;t.anisotropy=MOB?4:8;t.needsUpdate=true;res(t)};
    img.onerror=()=>k<4?setTimeout(()=>loadTex(rel,k+1).then(res,rej),1500<<k):rej(0);img.src=ROOT()+rel+(k?"?r="+k:"")})}
const SKY_TILE=Math.PI*.5,SKY_HOR=-16*D2R,VD_DROP=200*Math.tan(-SKY_HOR);
const skyU={map:{value:null},uYaw0:{value:168*D2R},uTile:{value:SKY_TILE},uVspan:{value:SKY_TILE*(576/1024)},uHor:{value:SKY_HOR},
  uSkyK:{value:1.45},uSunDir:{value:new V3()},uSunVis:{value:1},uExpo:{value:1},uCon:{value:1.08},
  uK:{value:new T.V4(1,0,0,0)},uMoonW:{value:new V3(0,.3,-1)},uMoonL:{value:1},uT:{value:0},
  uCov:{value:0},uDark:{value:0},uHg:{value:0},uDust:{value:0},uDustC:{value:new C3("#c09a6c")},uRain:{value:0},uShaft:{value:0},
  uBolt:{value:0},uBoltA:{value:0},uIc:{value:0},uIcA:{value:0},uBoltS:{value:0},uBoltE:{value:0},uRb:{value:0},uRbDir:{value:new V3(0,-1,0)},
  uVdSun:{value:new V3(0,1,0)},top:jt.top,bot:jt.bot,uGlowC:jt.uGlowC,uGlowA:jt.uGlowA,uSunDisk:jt.uSunDisk};
const skyM=new T.SM({uniforms:skyU,side:1,depthWrite:false,depthTest:true,fog:false,toneMapped:false,transparent:true,premultipliedAlpha:true,
  vertexShader:`varying vec3 vDir;void main(){vec4 w=modelMatrix*vec4(position,1.);vDir=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D map;uniform float uYaw0,uTile,uVspan,uHor,uSkyK,uSunVis,uExpo,uCon,uMoonL,uT,uCov,uDark,uHg,uDust,uRain,uShaft,uBolt,uBoltA,uIc,uIcA,uBoltS,uBoltE,uRb,uGlowA;
    uniform vec4 uK;uniform vec3 uSunDir,uMoonW,uDustC,uRbDir,uVdSun,top,bot,uGlowC,uSunDisk;varying vec3 vDir;
    float mir(float u){float m=mod(u,2.);return 1.-abs(m-1.);}
    float h1(float n){return fract(sin(n*127.1)*43758.5453);}
    float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=h1(i.x+i.y*57.),b=h1(i.x+1.+i.y*57.),c=h1(i.x+(i.y+1.)*57.),d=h1(i.x+1.+(i.y+1.)*57.);
      return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
    vec3 invACES(vec3 y){
      const mat3 AIn=mat3(vec3(.59719,.07600,.02840),vec3(.35458,.90834,.13383),vec3(.04823,.01566,.83777));
      const mat3 AOut=mat3(vec3(1.60475,-.10208,-.00327),vec3(-.53108,1.10813,-.07276),vec3(-.07367,-.00605,1.07602));
      vec3 t=inverse(AOut)*clamp(y,0.,.97);
      vec3 a=.983729*t-1.,b=.432951*t-.0245786,c=.238081*t+.000090537;
      vec3 v=(-b-sqrt(max(b*b-4.*a*c,0.)))/(2.*a);
      return max(inverse(AIn)*v,0.)*(.6/uExpo);}
    vec3 hue(float t){return clamp(abs(fract(t+vec3(0.,2.,1.)/3.)*6.-3.)-1.,0.,1.);}
    float gYaw,gYaw2,gWy;
    float n1Y(float k,float o){return mix(n1(gYaw*k+o),n1(gYaw2*k+o+31.7),gWy);}
    float n2Y(float k,float o,float y){return mix(n2(vec2(gYaw*k+o,y)),n2(vec2(gYaw2*k+o+31.7,y)),gWy);}
    vec3 ramp(float l,vec3 a,vec3 b,vec3 c){return mix(mix(a,b,smoothstep(.18,.58,l)),c,smoothstep(.58,.95,l));}
    vec3 vdHz(vec3 d){vec3 dd=normalize(vec3(d.x,.012,d.z));float t=pow(.0688,.6);vec3 c=mix(bot,top,t);
      vec3 hd=normalize(vec3(dd.x,0.,dd.z)),hs=normalize(vec3(uVdSun.x,0.,uVdSun.z)+1e-5);float hz=pow(max(dot(hd,hs)*.5+.5,0.),3.);
      c=mix(c,uGlowC,uGlowA*clamp((.3+.7*hz)*exp(-abs(dd.y-uVdSun.y+.04)*3.2),0.,1.)*.9);
      float ang=acos(clamp(dot(dd,uVdSun),-1.,1.));return c+uSunDisk*(exp(-ang*12.)*.45+exp(-ang*4.)*.12)*uSunVis;}
    void main(){
      vec3 d=normalize(vDir);
      float el=asin(clamp(d.y,-1.,1.)),yaw=atan(d.x,d.z);
      gYaw=yaw;gYaw2=yaw<0.?yaw+6.2831853:yaw;gWy=smoothstep(2.4,3.1,abs(yaw));
      float dy=uYaw0-yaw;dy=dy-6.2831853*floor((dy+3.1415927)/6.2831853);
      float uRaw=.5+dy/uTile,u=mir(uRaw),u2=mir(uRaw+.5);
      float seamW=smoothstep(0.,.22,min(fract(uRaw),1.-fract(uRaw)));
      float de=el-uHor;de*=de>0.?uSkyK:1.;
      float ft=.4-de/uVspan;
      float ftc=ft<0.?.2*(1.-1./(1.-2.5*ft)):ft;
      float v=1.-mir(ftc);
      vec3 col=mix(texture2D(map,vec2(u2,v)).rgb,texture2D(map,vec2(u,v)).rgb,seamW);
      vec3 zen=vec3(.31,.28,.5);
      col=mix(col,mix(col,zen,.6),smoothstep(0.,-.35,ft));col=mix(col,zen,smoothstep(-.3,-.9,ft));
      col=clamp((col-.45)*uCon+.45,0.,1.);
      float l=dot(col,vec3(.3,.55,.15));
      float g=max(dot(d,uSunDir),0.);
      vec2 hd=normalize(d.xz+1e-5),hsd=normalize(uSunDir.xz+1e-5);float az=max(dot(hd,hsd),0.);
      float band=exp(-pow((el-uHor-.02)/.07,2.))*pow(az,6.);
      vec3 cS=col;
      {cS=mix(vec3(l),cS,.82);cS=mix(cS*vec3(.9,.88,1.1),cS,smoothstep(.25,.75,l));
       cS+=vec3(1.,.66,.34)*(pow(g,400.)*.1+pow(g,3000.)*.3)*uSunVis+vec3(1.,.62,.32)*band*.16*uSunVis;
       cS=mix(cS,cS*vec3(1.05,.97,.9),pow(az,3.)*.45);}
      vec3 cR=mix(ramp(l,vec3(.36,.36,.56),vec3(.9,.66,.68),vec3(1.,.88,.8)),col*vec3(1.,.9,1.06),.4);
      cR+=vec3(1.,.72,.62)*(pow(g,400.)*.1+band*.14)*uSunVis;cR=mix(cR,cR*vec3(1.06,.96,.94),pow(az,3.)*.4);
      vec3 cD=ramp(l,vec3(.34,.42,.6),vec3(.78,.83,.92),vec3(1.04,1.03,1.));
      cD=mix(cD,cD*vec3(1.02,1.01,.97),pow(az,2.)*.3)+vec3(1.,.97,.9)*pow(g,30.)*.12*uSunVis;
      vec2 hm=normalize(uMoonW.xz+1e-5);float am=max(dot(hd,hm),0.);
      vec3 cN=ramp(l,vec3(.012,.018,.04),vec3(.08,.105,.2),vec3(.3,.36,.5))*(.55+.45*uMoonL)*(1.+.7*pow(am,4.)*uMoonL);
      cN+=vec3(.35,.4,.55)*exp(-pow((el-uHor-.015)/.05,2.))*pow(am,10.)*.35*uMoonL;
      col=cS*uK.x+cD*uK.y+cN*uK.z+cR*uK.w;
      float lc=dot(col,vec3(.3,.55,.15));
      col=mix(col,vec3(lc)*vec3(.95,.97,1.03),.6*uCov);
      float cs=smoothstep(.35,.75,n2Y(2.6,uT*.004,ft*3.1+uT*.002));
      col*=(1.-.45*uDark)*(1.-.32*uCov*cs)*mix(vec3(1.),vec3(.78,.9,.82),uHg);
      {float da=yaw-uBoltA,di=yaw-uIcA;da=da-6.2831853*floor((da+3.1415927)/6.2831853);di=di-6.2831853*floor((di+3.1415927)/6.2831853);
       col+=vec3(.78,.83,1.)*(uBolt*exp(-da*da*18.)+uIc*exp(-di*di*7.)*(.5+.5*n2Y(9.,0.,ft*6.)))*(.25+.9*l)*smoothstep(-1.2,-.05,ft);}
      vec3 lin=invACES(pow(max(col,0.),vec3(2.2)));
      vec3 hz=vdHz(d);
      lin=mix(lin,hz,smoothstep(uHor-.13,uHor+.004,el)*(.55+.3*uCov));
      lin=mix(lin,uDustC*(.85+.3*smoothstep(-.6,0.,ft)),uDust*(.55+.42*smoothstep(uHor-.5,uHor,el)));
      float a=1.-smoothstep(uHor+.002,uHor+.05,el);
      vec3 rgb=lin*a;
      if(uShaft>.003){float sh=smoothstep(.45,.8,n1Y(7.,uT*.006))*smoothstep(.3,.7,n1Y(2.3,5.-uT*.003));
        float vs=.65+.35*n2Y(140.,0.,el*7.+uT*.8);
        float top0=uHor+.2+.06*n1Y(11.,0.);
        float s=sh*vs*smoothstep(top0,top0-.07,el)*smoothstep(uHor-.06,uHor+.03,el)*uShaft*.55;
        vec3 sc=mix(hz,hz*vec3(.62,.65,.7),.8);rgb=sc*s+rgb*(1.-s);a=s+a*(1.-s);}
      if(uBolt>.01){float da=yaw-uBoltA;da=da-6.2831853*floor((da+3.1415927)/6.2831853);
        float e0=uHor+.13,e1=uBoltE,k=clamp((e0-el)/(e0-e1),0.,1.);
        float x=(n1(el*42.+uBoltS)-.5)*.05+(n1(el*130.+uBoltS*3.)-.5)*.016+(n1(el*9.+uBoltS*7.)-.5)*.06;
        float bw=abs(da-x),core=exp(-bw*bw/.000006),glw=exp(-bw*bw/.0005)*.35;
        float xb=x+(k-.35)*.09*step(.35,k)*(h1(uBoltS)-.5)*2.;float bb=abs(da-xb),br=exp(-bb*bb/.0000025)*step(.35,k)*step(k,.8)*.6;
        float on=step(e1,el)*step(el,e0)*(1.-smoothstep(.85,1.,k)*.4);
        vec3 bc=vec3(.85,.9,1.)*(core*2.2+glw+br*1.5)*on*uBolt;rgb+=bc;a=max(a,clamp(core+br,0.,1.)*on*uBolt);}
      if(uRb>.003){float r=acos(clamp(dot(d,uRbDir),-1.,1.))*57.29578;
        float p=clamp((r-40.4)/2.2,0.,1.),pm=exp(-pow((r-41.5)/1.1,2.));
        float s2=clamp((53.-r)/3.,0.,1.),sm=exp(-pow((r-51.5)/1.7,2.))*.35;
        vec3 rc=mix(vec3(.8),hue(.78*(1.-p)),.72)*pm+mix(vec3(.8),hue(.78*(1.-s2)),.6)*sm*.6;
        rc*=.5+.5*smoothstep(.25,.7,n2Y(4.,uT*.003,el*3.));
        float inside=smoothstep(41.,36.,r)*.06,alex=smoothstep(42.5,44.,r)*smoothstep(50.5,49.,r)*.05;
        vec3 sky=a>.5?lin:hz;
        rgb+=(rc*.17+sky*(inside-alex))*uRb*smoothstep(-1.25,-.7,el);}
      gl_FragColor=vec4(rgb,a);}`});
const skyDome=new T.Mesh(new T.Sphere(150,64,40),skyM);skyDome.renderOrder=-200;skyDome.frustumCulled=false;skyDome.userData.refl=1;root.add(skyDome);
let SKYTEX="procedural";
(()=>{const w=256,h=144,c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  x.fillStyle="#5f6886";x.fillRect(0,0,w,h);
  for(let i=0;i<520;i++){const v=Math.sqrt(r()),y=h*(.04+.96*v),rad=(3+22*v*v)*(.6+.8*r()),px=r()*w;
    for(const dx of [0,-w,w]){x.save();x.translate(px+dx,y);x.scale(1.9,1);const g=x.createRadialGradient(0,-rad*.35,0,0,0,rad);
      g.addColorStop(0,"rgba(250,246,240,.95)");g.addColorStop(.5,"rgba(214,214,224,.6)");g.addColorStop(1,"rgba(120,130,160,0)");
      x.fillStyle=g;x.beginPath();x.arc(0,0,rad,0,6.2832);x.fill();x.restore()}}
  const t=new T.CTex(c);t.generateMipmaps=false;t.minFilter=t.magFilter=1006;t.wrapS=t.wrapT=1001;skyU.map.value=t})();
const skyLoad=()=>{if(SKYTEX==="photo"||SKYTEX==="loading")return;SKYTEX="loading";
  loadTex("assets/tex/sky_cloudsea_pano.jpg").then(t=>{t.colorSpace="";t.generateMipmaps=false;t.minFilter=1006;t.magFilter=1006;t.wrapS=t.wrapT=1001;t.needsUpdate=true;skyU.map.value=t;SKYTEX="photo"})
    .catch(()=>{SKYTEX="procedural"})};
skyLoad();addEventListener("online",skyLoad);document.addEventListener("visibilitychange",()=>{if(!document.hidden)skyLoad()});
let _appSky;
function appSkyMesh(){if(_appSky!==undefined)return _appSky;_appSky=X.vd||null;if(_appSky)return _appSky;
  Jt.traverse(o=>{if(!_appSky&&o.isMesh&&o.material&&o.material.uniforms&&o.material.uniforms.uMoonVis&&o.material.uniforms.top)_appSky=o});return _appSky}

const gradeM=new T.SM({uniforms:{tDiffuse:{value:null},uCon:{value:.08},uSat:{value:1.06},uLift:{value:.012},uVig:{value:.26},uRay:{value:.32},uAsp:{value:1},uTint:{value:new V3(1.02,1,.97)},uSun:{value:new T.V2(.8,.7)},uSunOn:{value:1},uSplit:{value:0},uBH:{value:0}},
  depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float uSat,uLift,uVig,uRay,uAsp,uCon,uSunOn,uSplit,uBH;uniform vec3 uTint;uniform vec2 uSun;varying vec2 vUv;
  void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;
   if(uRay*uSunOn>.001){
    const int NS=${MOB?10:18};vec2 d=(uSun-vUv)/float(NS)*.7;
    vec2 dq=vUv-uSun;dq.x*=uAsp;float ang=atan(dq.y,dq.x);float j=.5+.25*sin(ang*7.+length(dq)*5.)+.25*sin(ang*13.-1.7);
    vec2 p=vUv+d*j;vec3 acc=vec3(0.);float w=1.,ws=0.;
    for(int i=0;i<NS;i++){vec2 o=d*.35;vec3 s=(texture2D(tDiffuse,p).rgb*2.+texture2D(tDiffuse,p+vec2(o.y,-o.x)).rgb+texture2D(tDiffuse,p-vec2(o.y,-o.x)).rgb)*.25;
     vec2 qs=p-uSun;qs.x*=uAsp;float l=dot(s,vec3(.3,.55,.15));acc+=s*smoothstep(.5,1.5,l)*(.35+.65*exp(-dot(qs,qs)*7.))*w;ws+=w;w*=.94;p+=d;}
    c+=acc/ws*uRay*uSunOn*.6*vec3(1.,.82,.6)*exp(-dot(dq,dq)*1.6);}
   c=max(c,0.);c=.18*pow(c/.18+1e-5,vec3(1.+uCon));float L=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(L),c,uSat);c*=uTint;
   /* golden hour: warm highlights over cool shade; blue hour: the land sinks into the cold after-glow, the sky keeps its light */
   c*=mix(vec3(1.),mix(vec3(.93,.97,1.08),vec3(1.05,1.,.92),smoothstep(.03,.45,L)),uSplit);
   c=mix(c,c*mix(vec3(.8,.9,1.2),vec3(.95,.97,1.04),smoothstep(.05,.6,L)),uBH);c+=uLift*vec3(1.,.95,.9)/(1.+L*6.);
   vec2 q=vUv-.5;q.x*=uAsp;c*=1.-uVig*dot(q,q)*1.4;gl_FragColor=vec4(c,1.);}`});
const gradeQ=new T.Mesh(new T.Plane(2,2),gradeM);gradeQ.frustumCulled=false;const gradeC=new T.OC(-1,1,1,-1,0,1);
const grade={enabled:false,needsSwap:true,clear:false,renderToScreen:false,setSize(){},dispose(){},render(r,w,rd){gradeM.uniforms.tDiffuse.value=rd.texture;r.setRenderTarget(this.renderToScreen?null:w);r.render(gradeQ,gradeC)}};
Ta.insertPass(grade,Ta.passes.length-1);
const bloom=Ta.passes.find(p=>p&&p.strength!=null&&p.threshold!=null&&p.radius!=null)||null;

/* ---------------- time of day ---------------- */
const WNS={v:.35};
const st={t:0,ts:1,wn:.35,night:0,day:0,phase:"sunset",tod:null,lock:false,hour:null,gl:0};
const UPD=[];
function nightRaw(){const n=qt.night||0;return(Ct.night||Ct.mode==="full"||Ct.mode==="crescent"||Ct.mode==="half")?Math.max(n,.92):n}
function phaseNow(){
  if(st.tod)return st.tod;
  if(nightRaw()>.5)return"night";
  if(Ct.mode==="sunrise")return"sunrise";
  if(Ct.mode==="manual")return"day";
  if(Ct.mode==="follow"){const D=new Date(),h=D.getHours()+D.getMinutes()/60;if(h>=4.5&&h<9)return"sunrise";if(h>=9&&h<16)return"day"}
  return"sunset"}
/* in "follow" the light moves on with the clock instead of stepping between presets: the hour sets the blend directly,
   so the sun climbs, the dusk glow builds and the night comes on continuously through the day */
function clockLK(h){const o={sunset:0,sunrise:0,day:0,night:0};
  const add=(k,v)=>{o[k]+=v};
  if(h<4.8||h>=20.2)add("night",1);
  else if(h<6.2){const t=ss(4.8,6.2,h);add("night",1-t);add("sunrise",t)}
  else if(h<8.6){const t=ss(6.6,8.6,h);add("sunrise",1-t);add("day",t)}
  else if(h<16)add("day",1);
  else if(h<18.4){const t=ss(16,18.4,h);add("day",1-t);add("sunset",t)}
  else{const t=ss(18.9,20.2,h);add("sunset",1-t);add("night",t)}
  return o}
const LIT={
  sunset:{el:15,az:0,sel:2.1,col:"#ffb469",I:3.05,sky:"#8c86c8",gnd:"#c08a62",hI:.5,exp:1,con:.09,sat:1.07,ray:.44,vig:.26,tint:[1.02,1,.96],lift:.012,top:"#5a64b0",bot:"#f2a986",glow:"#ff7438"},
  sunrise:{el:13,az:-68,sel:2.1,col:"#ffc79a",I:2.85,sky:"#9ea2da",gnd:"#c99c84",hI:.58,exp:1,con:.08,sat:1.05,ray:.4,vig:.25,tint:[1,.99,1.02],lift:.014,top:"#6478c0",bot:"#f6bcae",glow:"#ff9a7c"},
  day:{el:36,az:-45,sel:33,col:"#ffe8c8",I:2.9,sky:"#b4cdea",gnd:"#d8b483",hI:.88,exp:1,con:.06,sat:1.05,ray:.16,vig:.2,tint:[1,1,1],lift:.008,top:"#2e6cd0",bot:"#b4cfee",glow:"#ffd9b0"},
  night:{el:21,az:0,sel:2.1,col:"#abc9f0",I:1.6,sky:"#22346a",gnd:"#12141c",hI:.15,exp:.7,con:.14,sat:.86,ray:0,vig:.33,tint:[.86,.93,1.12],lift:.004,top:"#0b1534",bot:"#28355a",glow:"#000000"}};
const _c1=new C3(),_c2=new C3(),_c3=new C3();
let LK={sunset:1,sunrise:0,day:0,night:0};
function blendL(k){let s=0;for(const p in LK)s+=LK[p]*LIT[p][k];return s}
function blendC(k,out){out.setRGB(0,0,0);for(const p in LK){if(LK[p]>0){_c2.set(LIT[p][k]);out.r+=_c2.r*LK[p];out.g+=_c2.g*LK[p];out.b+=_c2.b*LK[p]}}return out}
const moonAzL=98*D2R;
let _shMask=null,_shR=null,_shT=null;

/* ---------------- weather ----------------
   晴 clear (scattered/towering/cirrus), 阴 overcast, 雾 morning mist, 雨 rain (light/moderate/heavy/thunderstorm). The long
   rains come in the wet season; a shower soaks the grass, swells the pond and leaves the air washed and a rainbow behind. */
/* the late dry season's dust in the air, 0..1, set by the season pass */
let SEADU=0;
const WX={fog:0,fb:0,fa:0,clr:0,nb:3,rain:0,ovc:0,dark:0,wet:0,after:0,shel:0,flash:0,bolt:0,boltA:0,boltS:0,boltE:0,bAge:9,icF:0,icA:0,ic:4,rb:0,shaft:0,sunK:1};
const FOGLV=[0,.55,.8,1];
const WXT={sun:[0,0,0],cloud:[.86,.25,.2],lrain:[.42,.22,.55],mrain:[.62,.4,.7],hrain:[.86,.62,.9],storm:[.95,.8,1]};
function wxUpdate(dt){
  const w=Ct.weather,k=dt>0?1-Math.exp(-dt*.4):1,TT=WXT[w]||WXT.sun;
  const rT={lrain:.32,mrain:.62,hrain:1,storm:1}[w]||0;
  WX.rain+=(rT-WX.rain)*k;WX.ovc+=(TT[0]-WX.ovc)*k;WX.dark+=(TT[1]-WX.dark)*k;
  WX.shaft+=(Math.max(TT[2]*(rT>0?1:0),w==="cloud"?.25:0)-WX.shaft)*k;
  if(dt<=0)WX.wet=WX.rain>.05?1:WX.wet;
  else if(WX.rain>.02)WX.wet=Math.min(1,WX.wet+dt*WX.rain*.045);
  else WX.wet=Math.max(0,WX.wet-dt*.0042*(.35+.9*(1-st.night)*(1-WX.ovc))*(.6+st.wn));
  WX.after=WX.rain>.2?1:Math.max(0,WX.after-dt/240);
  WX.shel=(w==="storm"||w==="hrain")&&WX.rain>.6?1:WX.rain<.45?0:WX.shel;
  const sunUp=(1-LK.night)*(1-ss(.62,.86,WX.ovc));
  WX.rb+=(cl(Math.max(WX.rain*3,WX.after>.88?(WX.after-.88)/.12:0),0,1)*sunUp*(.55+.45*(LK.sunset+LK.sunrise))-WX.rb)*(dt>0?1-Math.exp(-dt*.25):1);
  {const fT=w==="fog"?FOGLV[Ct.fogLv||2]:0,ph=st.phase,bT=ph==="night"?0:ph==="sunset"?.4:ph==="sunrise"?.6:.8;
   WX.fog+=(fT-WX.fog)*(dt>0?1-Math.exp(-dt*(fT>WX.fog?.1:.22)):1);
   if(dt>0){const r=bT>WX.fb?(ph==="day"?.016:.011):.02;WX.fb+=cl(bT-WX.fb,-r*dt,r*dt)}else if(!WX.fbI){WX.fb=bT;WX.fbI=1}
   WX.fa=WX.fog*(1-ss(.15,.85,WX.fb));
   const su=(1-LK.night)*(LK.sunrise+LK.day);WX.clr=WX.fog*su*ss(.08,.3,WX.fb)*(1-ss(.62,.85,WX.fb))}
  WX.sunK=(1-.72*WX.ovc)*(1-.62*WX.fa);
  if(w==="storm"&&WX.rain>.5){WX.nb-=dt;if(WX.nb<0){WX.nb=rr(7,18);strike(rr(.3,1))}}else WX.nb=rr(2,5);
  WX.bAge+=dt;const b=WX.bAge;
  WX.bolt=b<.6?Math.max(0,1-b/.6)*(b<.07||(b>.14&&b<.2)||(b>.3&&b<.34)?1:.25):0;
  if(w==="storm"&&WX.rain>.5){WX.ic-=dt;if(WX.ic<0){WX.ic=rr(2.5,8);WX.icF=1;WX.icA=rr(-Math.PI,Math.PI)}}
  WX.icF=Math.max(0,WX.icF-dt*3.5);
  WX.flash=Math.max(WX.bolt,WX.icF*.35*(.6+.4*Math.sin(st.t*61)));
  st.wn=Math.max(st.wn,w==="storm"?.35+.45*WX.rain:0)}
function strike(far){WX.bAge=0;WX.boltA=wrapA(Math.atan2(-De.matrixWorld.elements[8],-De.matrixWorld.elements[10])+(rnd()<.5?-1:1)*rr(.3,.7));
  WX.boltS=rr(0,100);WX.boltE=SKY_HOR-mix(.12,.02,far);if(typeof thunder==="function")thunder(far)}

const LMASK=(1<<L4)|(1<<L5),SHMASK=(1<<L4)|(1<<L6);
/* the savanna's arrival (90-main.js): 0 as it is shown, eased to 1 once nothing covers it */
const REV={k:1,t0:0,o:0,d:0,cam:false};
function applyLighting(dt){
  const ph=phaseNow();st.phase=ph;
  const fol=Ct.mode==="follow"&&!st.tod&&nightRaw()<=.5;
  if(fol||st.hour!=null){const D=new Date(),h=st.hour!=null?st.hour:D.getHours()+D.getMinutes()/60+D.getSeconds()/3600,o=clockLK(h),k=dt>0?ease(1.6,dt):1;for(const p in LK)LK[p]+=(o[p]-LK[p])*k}
  else{const k=dt>0?ease(1.6,dt):1;for(const p in LK)LK[p]+=((p===ph?1:0)-LK[p])*k}
  st.night=LK.night;st.day=LK.day;
  if(Ct.mode==="night"){Ct.mode="full";Ct.night=true}
  if(!(st.lock&&dt===0))wxUpdate(dt);
  const el=blendL("el")*D2R,nk=LK.night,ao=blendL("az")*D2R;
  const gl=ss(.02,.6,WX.rain)*(1-.15*nk),gd=(c,k,dk)=>{const L=c.r*.2126+c.g*.7152+c.b*.0722;c.r+=(L-c.r)*k;c.g+=(L-c.g)*k;c.b+=(L-c.b)*k;return c.multiplyScalar(1-dk)};st.gl=gl;
  const a=nk>.5?moonAzL+YAW:SUN.lazL+YAW+ao;
  const d=new V3(Math.cos(el)*Math.sin(a),Math.sin(el),Math.cos(el)*Math.cos(a));st.lightDir=d;
  /* the shadow box leans east so the kopje's tors and the pride on their ledges fall inside it with the woodland */
  if(pi){if(!_shT){const c=pi.shadow.camera;_shT={t:pi.target?pi.target.position.clone():null,b:[c.left,c.right,c.top,c.bottom,c.near,c.far]}}
    pi.position.copy(d).multiplyScalar(40).add(_v.set(2,-1,0));if(pi.target){pi.target.position.set(2,-1,0);pi.target.updateMatrixWorld()}
    blendC("col",pi.color);pi.color.lerp(_c1.set("#dfe4ee"),.5*WX.ovc).lerp(_c1.set("#f1ece4"),.55*WX.fa).lerp(_c1.set("#ffc27a"),.4*WX.clr);
    pi.intensity=blendL("I")*WX.sunK*(1-.4*gl*(1-.5*nk))+WX.flash*2.4;pi.castShadow=true;
    const sc=pi.shadow.camera;if(sc.right!==16){Object.assign(sc,{left:-16,right:16,top:16,bottom:-16,near:1,far:90});sc.updateProjectionMatrix()}
    if(_shR==null)_shR=pi.shadow.radius;pi.shadow.radius=SH_RADIUS;pi.shadow.bias=-.0004;pi.shadow.normalBias=.025;pi.layers.enable(L4);pi.layers.enable(LR);
    if(pi.shadow.camera.layers.mask!==SHMASK){if(_shMask==null)_shMask=pi.shadow.camera.layers.mask;pi.shadow.camera.layers.mask=SHMASK}}
  if(dc){blendC("sky",dc.color);dc.color.lerp(_c1.set("#a4acb8").multiplyScalar(1-.9*nk),.6*WX.ovc).lerp(_c1.set("#d6dade").multiplyScalar(1-.85*nk),.6*WX.fa);
    if(dc.groundColor)blendC("gnd",dc.groundColor);
    gd(dc.color,.4*gl,0);dc.intensity=blendL("hI")*(1+.2*WX.ovc+.55*WX.fa)*(1-.35*WX.dark)*(1-.36*gl*(1+.5*nk))+WX.flash*1.6;dc.layers.enable(L4);dc.layers.enable(LR)}
  if(Cn){Cn.toneMappingExposure=blendL("exp")*(1+.1*WX.ovc)*(1-.22*gl*(1+.5*nk));Cn.shadowMap.enabled=true;if(!(dt>0))Cn.shadowMap.needsUpdate=true}
  const as=appSkyMesh();
  if(as){as.layers.enable(L4);as.layers.enable(LR);as.visible=true;as.position.set(De.position.x,De.position.y-VD_DROP,De.position.z)}
  const sunVis=(1-nk)*(1-ss(.45,.85,WX.ovc));
  if(jt){const sa=sunAzW()+ao,se=blendL("sel")*D2R;jt.sunDir.value.set(Math.cos(se)*Math.sin(sa),Math.sin(se),Math.cos(se)*Math.cos(sa));skyU.uVdSun.value.copy(jt.sunDir.value);
    const lo=LK.sunset+LK.sunrise;
    if(jt.uSunVis)jt.uSunVis.value=sunVis*.95*(1-.8*WX.fa);
    if(jt.uSunDisk)jt.uSunDisk.value.set(1,mix(.62,.97,LK.day),mix(.3,.88,LK.day));
    if(jt.uGlowA)jt.uGlowA.value=lo*.9*(1-ss(.3,.85,WX.ovc));
    if(jt.uGlowC)blendC("glow",_c3),jt.uGlowC.value.set(_c3.r,_c3.g,_c3.b);
    blendC("top",_c1);blendC("bot",_c2);
    const oc=Math.min(.95,.85*WX.ovc+.35*WX.rain);_c3.set("#6e7786").multiplyScalar(mix(1,.1,nk));_c1.lerp(_c3,oc);_c3.set("#aab2bd").multiplyScalar(mix(1,.12,nk));_c2.lerp(_c3,oc);
    _c1.multiplyScalar(1-.55*WX.dark);_c2.multiplyScalar(1-.5*WX.dark);gd(_c1,.45*gl,.28*gl*(1+.6*nk));gd(_c2,.4*gl,.24*gl*(1+.6*nk));
    _c3.set("#c3c8cc").multiplyScalar(mix(1,.13,nk));_c1.lerp(_c3,.8*WX.fa);_c3.set("#dcdcd6").multiplyScalar(mix(1,.14,nk));_c2.lerp(_c3,.85*WX.fa);
    jt.top.value.copy(_c1);jt.bot.value.copy(_c2);
    if(/rain|storm/.test(Ct.weather)&&jt.uCover)jt.uCover.value=mix(jt.uCover.value,.3+.62*WX.ovc,.9);
    if(jt.moonDir){const ma=moonAzL+YAW,me=24*D2R;jt.moonDir.value.set(Math.cos(me)*Math.sin(ma),Math.sin(me),Math.cos(me)*Math.cos(ma))}
    if(jt.flash)jt.flash.value=WX.flash*.5;if(jt.uMist){jt.uMist.value=WX.fa*(1-.5*nk);jt.uMistC.value=WX.clr}}
  skyU.uK.value.set(LK.sunset,LK.day,LK.night,LK.sunrise);skyU.uSunVis.value=sunVis;skyU.uExpo.value=Cn?Cn.toneMappingExposure:1;skyU.uCon.value=mix(1.06,1.1,LK.sunset);
  skyU.uCov.value=WX.ovc;skyU.uDark.value=WX.dark;skyU.uHg.value=0;skyU.uDust.value=.3*SEADU*(1-WX.ovc)*(1-LK.night);skyU.uRain.value=WX.rain;skyU.uShaft.value=WX.shaft;skyU.uRb.value=WX.rb;
  {const ma=moonAzL+YAW;skyU.uMoonW.value.set(Math.sin(ma),.3,Math.cos(ma));skyU.uMoonL.value=jt&&jt.uMoonVis?cl(jt.uMoonVis.value*1.2,.25,1):1}
  skyU.uBolt.value=WX.bolt;skyU.uBoltA.value=WX.boltA;skyU.uBoltS.value=WX.boltS;skyU.uBoltE.value=WX.boltE;
  skyU.uIc.value=WX.icF*(.6+.4*Math.sin(st.t*47));skyU.uIcA.value=WX.icA;
  skyU.uRbDir.value.copy(d).negate();
  /* the air between the eye and the island: a light haze from just short of it, so the far shore and what stands there sit
     back in the air (a few per cent on the near bank, under a tenth on the far one from the overview); close views keep a
     long span and stay clear. Rain and mist bring their own, nearer fog in over it */
  if(Jt.fog){const cdw=De.position.distanceTo(_v.setFromMatrixPosition(W.matrixWorld)),hn=cdw*.8,hf=hn+Math.max(cdw*2.4,140);
    const far=Math.min(Math.max(mix(900,150,ss(.3,1,WX.rain)*.85),cdw/.69),hf)*(1-.4*SEADU),fk=.72*WX.fa;
    Jt.fog.far=mix(far,Math.min(far,cdw*2.4),fk);Jt.fog.near=mix(Math.min(far*.45,hn),cdw*.4,fk);
    /* arriving, the air starts thick (the near bank in it, the far side lost) and clears, the far side last */
    if(REV.k<1){Jt.fog.near=mix(cdw*.25,Jt.fog.near,REV.k);Jt.fog.far=mix(cdw*1.05,Jt.fog.far,REV.k)}
    _c1.copy(jt?jt.bot.value:_c1.set("#c8b8b0")).multiplyScalar(.9).lerp(_c2.set("#e6d6bc"),.35*LK.day*(1-WX.ovc)).lerp(_c2.set("#d6bc94"),.45*SEADU*LK.day*(1-WX.ovc));Jt.fog.color.copy(_c1)}
  const g=gradeM.uniforms;g.uCon.value=blendL("con")*(1-.45*WX.ovc)*(1-.5*WX.fa);g.uSat.value=blendL("sat")*(1-.25*WX.ovc)*(1-.25*WX.fa)*(1-.3*gl);g.uRay.value=blendL("ray")*(1-WX.ovc)*(1-.6*WX.fa)+.3*WX.clr;g.uVig.value=blendL("vig");g.uLift.value=blendL("lift");
  {const lo=LK.sunset+LK.sunrise;g.uSplit.value=(.55*LK.sunset+.35*LK.sunrise)*(1-LK.night)*(1-WX.ovc)*(1-WX.fa);
   g.uBH.value=cl(4*lo*LK.night,0,1)*(1-.6*WX.ovc);g.uSat.value*=1-.12*g.uBH.value}
  g.uTint.value.set(0,0,0);for(const p in LK){const t=LIT[p].tint;g.uTint.value.x+=t[0]*LK[p];g.uTint.value.y+=t[1]*LK[p];g.uTint.value.z+=t[2]*LK[p]}
  g.uTint.value.lerp(_v.set(1.05,1,.9),.5*SEADU*(1-WX.ovc)).lerp(_v.set(.97,.99,1.03),.5*WX.ovc).lerp(_v.set(1.05,.99,.9),.45*WX.clr);
  g.uAsp.value=innerWidth/Math.max(1,innerHeight)}
const _sp=new V3();
function sunScreen(){
  const a=sunAzW()+blendL("az")*D2R,e=mix(SKY_HOR+.035,46*D2R,LK.day);skyU.uSunDir.value.set(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a));
  _sp.copy(skyU.uSunDir.value).multiplyScalar(100).add(De.position).project(De);
  const inF=_sp.z<1&&Math.abs(_sp.x)<1.4&&Math.abs(_sp.y)<1.4;
  gradeM.uniforms.uSun.value.set(_sp.x*.5+.5,_sp.y*.5+.5);gradeM.uniforms.uSunOn.value=inF?(1-ss(1,1.4,Math.max(Math.abs(_sp.x),Math.abs(_sp.y))))*(1-LK.night):0}
