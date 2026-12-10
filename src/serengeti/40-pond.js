/* ---------------- the pond: a planar mirror of the island and sky, murky depth, ripples from trunks, wind and rain ---------------- */
await breathe();
/* everything from here on (the pond, the herds, the birds) keeps the draws it had before the kopje and the sward were rebuilt */
sd=MOB?1123379385:-2028828192;
const RTc=bloom&&bloom.renderTargetsHorizontal&&bloom.renderTargetsHorizontal[0]?bloom.renderTargetsHorizontal[0].constructor:null;
const NRIP=12,RIP=[];for(let i=0;i<NRIP;i++)RIP.push(new T.V4(0,0,-99,0));let _ripI=0;
/* a ring spreading from (x,z) in island metres; amp ~1 for a trunk or a muzzle, ~.4 for a raindrop */
function ripple(x,z,amp){const r=RIP[_ripI++%NRIP];r.set(x,z,st.t,amp==null?1:amp)}
QX.ripple=ripple;
const poU={uT:{value:0},uWL:{value:POND.wy},uRip:{value:RIP},uRain:{value:0},uWind:{value:new T.V2(1,0)},uWS:{value:.3},
  uRef:{value:null},uTM:{value:new T.M4()},uHasR:{value:0},uMud:{value:0},uNt:{value:0}};
let POND_MESH=null,POND_RT=null;
(function buildPond(){
  const x0=POND.x-POND.rx*1.45,x1=POND.x+POND.rx*1.45,z0=POND.z-POND.rz*1.5,z1=POND.z+POND.rz*1.5,d=MOB?.35:.24;
  const nx=Math.ceil((x1-x0)/d)+1,nz=Math.ceil((z1-z0)/d)+1,P=[],B=[],I=[],id=new Int32Array(nx*nz).fill(-1);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*d,z=z0+j*d;if(pondD(x,z)>.9)continue;id[j*nx+i]=P.length/3;P.push(x,0,z);B.push(gH(x,z))}
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=id[j*nx+i],b=id[j*nx+i+1],c=id[(j+1)*nx+i],e=id[(j+1)*nx+i+1];
    if(a<0||b<0||c<0||e<0)continue;I.push(a,c,b,b,c,e)}
  const N=[];for(let k=0;k<P.length/3;k++)N.push(0,1,0);
  const g=geoFrom(P,N,null,I,{aBed:{a:B,n:1}});
  const m=new T.MSM({color:0xffffff,roughness:.2,metalness:0,transparent:true,depthWrite:false});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,poU);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float aBed;varying float vBed;varying vec3 vLp;varying vec4 vRU;uniform mat4 uTM;varying vec3 vAX,vAY,vAZ;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvBed=aBed;vLp=position;vRU=uTM*vec4(position,1.);vAX=normalize(normalMatrix*vec3(1,0,0));vAY=normalize(normalMatrix*vec3(0,1,0));vAZ=normalize(normalMatrix*vec3(0,0,1));");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>",`#include <common>
      uniform float uT,uWL,uRain,uWS,uHasR,uMud,uNt;uniform vec4 uRip[${NRIP}];uniform vec2 uWind;uniform sampler2D uRef;
      varying float vBed;varying vec3 vLp;varying vec4 vRU;varying vec3 vAX,vAY,vAZ;`+GLSL_NOISE+`
      /* height of the water surface at p: wind chop drifting downwind, expanding rings, and a drizzle of raindrop rings */
      float wH(vec2 p){
        vec2 w=uWind*uT*(.25+uWS*.9);
        float h=(dn2(p*1.7-w)-.5)*.05*(.25+uWS)+(dn2(p*4.3+w.yx*1.6)-.5)*.022*(.3+uWS);
        for(int i=0;i<${NRIP};i++){vec4 r=uRip[i];float age=uT-r.z;if(age<0.||age>4.)continue;
          float dd=length(p-r.xy),fr=age*.85;float env=exp(-age*1.05)*exp(-pow((dd-fr)*3.2,2.))*smoothstep(0.,.3,age);
          h+=r.w*.06*env*sin((dd-fr)*22.)/(1.+dd*1.5);}
        if(uRain>.01){vec2 c=p*2.4;vec2 ic=floor(c);for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1);vec2 cc=ic+o;
          float h1=dh2(cc),ph=fract(uT*.7*(.7+h1)+h1*7.);vec2 ctr=cc+vec2(dh2(cc+3.1),dh2(cc+7.7));float dd=length(c-ctr);
          float on=step(h1,uRain*1.1);h+=on*.012*sin((dd-ph*1.2)*28.)*exp(-pow((dd-ph*1.2)*5.,2.))*(1.-ph);}}
        return h;}`)
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        float e=.05,h0=wH(vLp.xz);vec3 wn=vec3((h0-wH(vLp.xz+vec2(e,0)))/e,1.,(h0-wH(vLp.xz+vec2(0,e)))/e);
        /* from afar a pixel spans many ripples: their normals average out, so the water settles into a clean mirror
           instead of a speckle of sky and silt */
        float pxw=length(fwidth(vLp.xz));wn.xz*=1.-.85*smoothstep(.025,.12,pxw);wn=normalize(wn);
        normal=normalize(vAX*wn.x+vAY*wn.y+vAZ*wn.z);
        float dep=uWL-vBed;if(dep<-.01)discard;`)
      .replace("#include <color_fragment>",`#include <color_fragment>
        float dp=max(uWL-vBed,0.);
        /* the silt makes it an opaque tea-brown; the dry season stirs it greener and darker */
        vec3 sh=mix(vec3(.2,.16,.08),vec3(.17,.17,.08),uMud),dpC=mix(vec3(.035,.05,.035),vec3(.04,.045,.02),uMud);
        diffuseColor.rgb=mix(sh,dpC,smoothstep(.0,.8,dp));
        diffuseColor.a=smoothstep(0.,.07,dp)*mix(.6,.96,smoothstep(.02,.55,dp));`)
      .replace("#include <opaque_fragment>",`
        vec3 vd=normalize(vViewPosition);float fres=.03+.97*pow(1.-clamp(dot(normal,vd),0.,1.),5.);
        fres=mix(.26,1.,fres);
        vec2 ru=vRU.xy/vRU.w+normal.xz*${MOB?".035":".024"};
        vec3 rc=uHasR>.5?texture2D(uRef,ru).rgb:vec3(.4,.35,.3);
        /* the phone's small mirror carries the sun disc over many pixels: cap it so the glint does not flood the pond */
        rc=min(rc,vec3(${MOB?"1.35":"4."}))*${MOB?".86":"1."};
        outgoingLight=mix(outgoingLight,rc,fres*.92);
        diffuseColor.a=max(diffuseColor.a,smoothstep(0.,.07,dp)*fres*.9);
        #include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>"serPond";
  const mesh=new T.Mesh(g,m);mesh.renderOrder=2;mesh.position.y=POND.wy;W.add(mesh);POND_MESH=mesh;
  if(!RTc)return;
  /* the mirror: rendered from the camera reflected in the water plane, with the near plane tilted onto the water
     (an oblique projection) so nothing below the surface leaks into it */
  /* desktop near full size so a bird or a muzzle reads in it, but never exactly the canvas's: at that size the shared sky's
     clouds drop out of the mirror */
  const sc=MOB?.32:.9,rt=new RTc(Math.max(64,innerWidth*sc|0),Math.max(64,innerHeight*sc|0),{type:bloom.renderTargetsHorizontal[0].texture.type});
  rt.texture.generateMipmaps=false;poU.uRef.value=rt.texture;POND_RT=rt;
  const rc=De.clone();rc.layers.mask=1<<LR;
  const nrm=new V3(),wp=new V3(),cp=new V3(),rot=new T.M4(),look=new V3(),tgt=new V3(),view=new V3(),pn=new V3(),pp=new V3(),rinv=new T.M4(),cpl=new T.V4(),q=new T.V4();
  const TM=poU.uTM.value,TB=new T.M4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
  let busy=false;const MIRS=QX.mir={rect:null,hid:0},eyeL=new V3();
  /* the pond's footprint in the mirror's clip space, widened for the ripples' displacement: only what lands inside it
     is ever sampled, so the mirror is scissored to it and animals outside it are left out. null when it reaches behind the camera. */
  g.computeBoundingBox();const pbb=g.boundingBox,pPV=new T.M4(),pc=new T.V4(),PRM=.1;
  const pondRect=()=>{pPV.multiplyMatrices(rc.projectionMatrix,rc.matrixWorldInverse).multiply(mesh.matrixWorld);let x0=9,x1=-9,y0=9,y1=-9;
    for(let k=0;k<8;k++){pc.set(k&1?pbb.max.x:pbb.min.x,k&2?pbb.max.y+.3:pbb.min.y-.3,k&4?pbb.max.z:pbb.min.z,1).applyMatrix4(pPV);if(pc.w<=1e-3)return null;
      const x=pc.x/pc.w,y=pc.y/pc.w;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    x0=Math.max(-1,x0-PRM);x1=Math.min(1,x1+PRM);y0=Math.max(-1,y0-PRM);y1=Math.min(1,y1+PRM);return x1>x0&&y1>y0?[x0,x1,y0,y1]:[-1,-.99,-1,-.99]};
  mesh.onBeforeRender=(ren,scn,cam)=>{
    if(busy||cam!==De)return;
    /* the mirror is redrawn on the frames the shadow map is not (the sky dome counts them), so no frame pays for both */
    if(((_shF-1)&1)&&poU.uHasR.value)return;
    const w=Math.max(64,innerWidth*sc|0),h=Math.max(64,innerHeight*sc|0);if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
    wp.setFromMatrixPosition(mesh.matrixWorld);rot.extractRotation(mesh.matrixWorld);nrm.set(0,1,0).applyMatrix4(rot);
    cp.setFromMatrixPosition(cam.matrixWorld);view.subVectors(wp,cp);if(view.dot(nrm)>0)return;
    view.reflect(nrm).negate().add(wp);rot.extractRotation(cam.matrixWorld);look.set(0,0,-1).applyMatrix4(rot).add(cp);
    tgt.subVectors(wp,look).reflect(nrm).negate().add(wp);
    rc.position.copy(view);rc.up.set(0,1,0).applyMatrix4(rot).reflect(nrm);rc.lookAt(tgt);rc.far=cam.far;rc.near=cam.near;
    rc.updateMatrixWorld();rc.projectionMatrix.copy(cam.projectionMatrix);
    TM.copy(TB).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse).multiply(mesh.matrixWorld);
    rinv.extractRotation(rc.matrixWorldInverse);pn.copy(nrm).applyMatrix4(rinv).normalize();pp.copy(wp).applyMatrix4(rc.matrixWorldInverse);cpl.set(pn.x,pn.y,pn.z,-pn.dot(pp));
    const pm=rc.projectionMatrix.elements;
    q.x=(Math.sign(cpl.x)+pm[8])/pm[0];q.y=(Math.sign(cpl.y)+pm[9])/pm[5];q.z=-1;q.w=(1+pm[10])/pm[14];
    cpl.multiplyScalar(2/cpl.dot(q));pm[2]=cpl.x;pm[6]=cpl.y;pm[10]=cpl.z+1-.003;pm[14]=cpl.w;
    rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
    busy=true;const prt=ren.getRenderTarget(),au=ren.shadowMap.autoUpdate,nu=ren.shadowMap.needsUpdate,ac=ren.autoClear;
    ren.shadowMap.autoUpdate=ren.shadowMap.needsUpdate=false;ren.autoClear=true;mesh.visible=false;
    const pr=pondRect();if(pr){rt.scissor.set((pr[0]+1)*.5*w|0,(pr[2]+1)*.5*h|0,Math.ceil((pr[1]-pr[0])*.5*w)+1,Math.ceil((pr[3]-pr[2])*.5*h)+1);rt.scissorTest=true}else rt.scissorTest=false;
    MIRS.rect=pr;try{mirCull(W.worldToLocal(eyeL.copy(cp)));MIRS.hid=_mrH.length;ren.setRenderTarget(rt);ren.state.buffers.depth.setMask(true);ren.clear();ren.render(scn,rc)}catch(_){}
    mirCull(null);
    mesh.visible=true;ren.shadowMap.autoUpdate=au;ren.shadowMap.needsUpdate=nu;ren.autoClear=ac;ren.setRenderTarget(prt);
    const vp=cam.viewport;if(vp!==undefined)ren.state.viewport(vp);
    busy=false;poU.uHasR.value=1}})();
/* lily pads and their flowers: a notched disc, floating on whatever the level is */
let PADS=null;
(function buildPads(){
  const P=[],I=[],n=14;P.push(0,0,0);for(let k=0;k<=n;k++){const a=.35+k/n*(TAU-.7);P.push(Math.cos(a),0,Math.sin(a))}
  for(let k=0;k<n;k++)I.push(0,k+2,k+1);
  const N=[];for(let k=0;k<P.length/3;k++)N.push(0,1,0);
  const g=geoFrom(P,N,null,I);
  /* the pad's face: veins radiating from the stalk, a wavy margin flushed red-brown, a few blemishes, the skin glossy-dark */
  const pm=new T.LAM({color:0xffffff,side:2});
  pm.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 vLp;varying float vSd;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvLp=position.xz;vSd=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vLp;varying float vSd;"+GLSL_NOISE)
      .replace("#include <color_fragment>",`#include <color_fragment>
        {float r=length(vLp),a=atan(vLp.y,vLp.x),vn=smoothstep(.82,1.,abs(sin(a*11.+r*1.5)))*smoothstep(.08,.25,r)*(1.-.5*r);
         diffuseColor.rgb*=1.+.28*vn-.1*smoothstep(.3,0.,r);
         float rim=smoothstep(.78,.98,r+.05*sin(a*17.+vSd*9.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.1,.05)*(.8+.4*vSd),rim*.55);
         float bl=smoothstep(.7,.78,dn2(vLp*5.+vSd*31.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.26,.1),bl*.6);
         diffuseColor.rgb*=.92+.16*dn2(vLp*14.+vSd*7.);}`)};
  pm.customProgramCacheKey=()=>"serPad";
  const cnt=MOB?26:44,im=new T.IM(g,pm,cnt),M=new T.M4(),c=new C3();
  const pads=[];let tries=0;
  while(pads.length<cnt&&tries++<4000){const a=rnd()*TAU,r=Math.sqrt(rnd()),x=POND.x+Math.cos(a)*POND.rx*r,z=POND.z+Math.sin(a)*POND.rz*r,pd=pondD(x,z);
    if(pd>-.5||pd<-2.4||x>POND.x+2&&z<POND.z)continue;if(pads.some(p=>Math.hypot(p.x-x,p.z-z)<.55))continue;
    pads.push({x,z,s:rr(.18,.34),r:rnd()*TAU,ph:rnd()*TAU,bed:gH(x,z)})}
  pads.forEach((p,i)=>{c.copy(sC(.3+.12*rnd(),.45+.12*rnd(),.18));im.setColorAt(i,c)});
  im.count=pads.length;im.userData.refl=1;im.frustumCulled=false;W.add(im);PADS={im,pads,M};
  /* white-and-blue water lilies on a few of them (Nymphaea caerulea) */
  const fg=new T.Cone(1,1.1,7,1,true);fg.translate(0,.55,0);fg.rotateX(Math.PI);fg.translate(0,1.1,0);
  const fl=pads.filter((_,i)=>i%4===1),fm=new T.IM(fg,new T.LAM({color:0xffffff,side:2,emissive:0x221a28}),fl.length);
  fl.forEach((p,i)=>fm.setColorAt(i,sC(.72+.2*rnd(),.78,.95)));fm.count=fl.length;fm.userData.refl=1;fm.frustumCulled=false;W.add(fm);
  PADS.fm=fm;PADS.fl=fl})();
UPD.push((dt,t)=>{
  poU.uT.value=t;poU.uWL.value=POND.wy;poU.uRain.value=WX.rain;poU.uWS.value=st.wn;poU.uWind.value.set(WIND.x,WIND.z);
  poU.uMud.value=1-SEA.wl;poU.uNt.value=LK.night||0;
  if(POND_MESH)POND_MESH.position.y=POND.wy;
  if(WX.rain>.05&&rnd()<WX.rain*dt*10){const a=rnd()*TAU,r=Math.sqrt(rnd())*.85;ripple(POND.x+Math.cos(a)*POND.rx*r,POND.z+Math.sin(a)*POND.rz*r,.35+.3*rnd())}
  if(PADS){const{im,pads,M,fm,fl}=PADS;
    const pose=(p,yy,s,i,tg)=>{const bob=.012*Math.sin(t*1.3+p.ph)*(.3+st.wn),y=Math.max(POND.wy,p.bed+.02)+yy+bob,
      dx=.05*Math.sin(t*.4+p.ph)*st.wn;_q.setFromAxisAngle(_yAx,p.r+.08*Math.sin(t*.3+p.ph));
      M.compose(_v.set(p.x+dx,y,p.z),_q,_v2.set(s,s,s));tg.setMatrixAt(i,M)};
    pads.forEach((p,i)=>pose(p,.004,p.s,i,im));im.instanceMatrix.needsUpdate=true;
    fl.forEach((p,i)=>pose(p,.01,p.s*.28,i,fm));fm.instanceMatrix.needsUpdate=true}});
