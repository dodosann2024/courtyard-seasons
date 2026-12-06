/* ---------------- dust: puffs kicked up where a hoof strikes the ground faster than a walk ----------------
   A ring of soft sprites drawn by the main camera only: each puff is let go at the struck spot, drifts back and up, swells
   and thins out over a few seconds and leans downwind. None on the rock; a hoof in the water rings it instead. The rains
   and wet ground lay it, the dry season raises more. The feet pass (56f-feet.js) calls hoofDown on each strike; an animal
   it is not planting (the far level, lying, the procedural bodies) still puffs by its pace. */
const DUST={n:MOB?160:320,i:0,acc:new Map(),U:{uT:{value:0},uPx:{value:300},uCol:{value:new C3(.6,.5,.38)},uFogC:{value:new C3()},uFn:{value:1e4},uFf:{value:2e4},
  uWd:{value:new V3()}},t:0};
(function buildDust(){const N=DUST.n,g=new T.BG();
  g.setAttribute("position",new T.BA(new Float32Array(N*3),3));
  g.setAttribute("aB",new T.BA(new Float32Array(N*4).fill(-99),4));g.setAttribute("aV",new T.BA(new Float32Array(N*4),4));
  const m=new T.SM({uniforms:DUST.U,transparent:true,depthWrite:false,
    vertexShader:`uniform float uT,uPx,uFn,uFf;uniform vec3 uWd;attribute vec4 aB,aV;varying float vA,vFg;varying vec2 vR;
      void main(){float L=aB.w,age=uT-aV.w,u=age/L;vec3 p=position;
        if(u<0.||u>1.){gl_Position=vec4(2,2,2,1);gl_PointSize=0.;return;}
        float e=(1.-exp(-age*1.8))/1.8;p+=aB.xyz*e+vec3(0,.22*age,0)+uWd*age;
        vec4 mv=modelViewMatrix*vec4(p,1.);float sz=aV.x*(.35+.95*sqrt(u));
        vA=aV.y*smoothstep(0.,.12,u)*(1.-u)*(1.-u);vR=aV.zw;vFg=smoothstep(uFn,uFf,-mv.z);
        gl_Position=projectionMatrix*mv;gl_PointSize=min(sz*uPx/-mv.z,256.);if(gl_PointSize<1.)vA*=gl_PointSize;}`,
    fragmentShader:`uniform vec3 uCol,uFogC;varying float vA,vFg;varying vec2 vR;
      void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.;
        /* a lumpy edge: a few lobes turned by the puff's own seed */
        float a=atan(c.y,c.x)+vR.x*6.283,lb=.82+.12*sin(a*3.+vR.y*9.)+.06*sin(a*5.-vR.x*7.);
        float al=vA*pow(1.-smoothstep(.15*lb,lb,r),1.6);if(al<.004)discard;
        gl_FragColor=vec4(mix(uCol*(.9+.2*c.y),uFogC,vFg),al);}`});
  m.customProgramCacheKey=()=>"serDust";
  const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=6;pts.userData.L5=1;W.add(pts);DUST.pts=pts})();
function dustPuff(x,y,z,vx,vz,sz,al){const D=DUST,g=D.pts.geometry,i=D.i++%D.n,P=g.attributes.position,B=g.attributes.aB,V=g.attributes.aV;
  P.setXYZ(i,x,y,z);B.setXYZW(i,vx+(rnd()-.5)*.25,.12+.25*rnd(),vz+(rnd()-.5)*.25,2.2+1.8*rnd());V.setXYZW(i,sz*(.7+.6*rnd()),al,rnd(),D.t);
  P.needsUpdate=B.needsUpdate=V.needsUpdate=true}
const dustDry=()=>(1-cl(WX.wet*1.6+WX.rain*2,0,1))*(1.15-.55*SEA.gE);
const feetOn=a=>a.md?a.md.rig&&a.md.rig.feet.length&&a.md.lv<=1&&a.md.rig.w>.5:true;
function hoofDown(a,x,z){if(!a.mp.visible)return;
  hoofPrint(a,x,z);
  if(pondD(x,z)<WET_M){if(gS(x,z)<POND.wy+.03&&a.v>.05&&rnd()<.7)ripple(x,z,.3+.25*Math.min(1,a.v/2));wetLegs(a,x,z);return}
  const sp=a.sp,k=ss(sp.walk*1.5,sp.trot*1.1,a.v),dry=dustDry();if(k<=0||dry<=.05||rkH(x,z)>-90)return;
  const f=Math.sin(a.yaw),h=Math.cos(a.yaw);let n=k*dry*(1.2+1.4*a.r)*(MOB?.6:1);
  for(;n>0;n--){if(n<1&&rnd()>n)break;
    dustPuff(x+(rnd()-.5)*.15,gS(x,z)+.05*a.s,z+(rnd()-.5)*.15,-f*a.v*.3,-h*a.v*.3,(.45+.7*a.r)*(.7+.5*k),.2+.26*k)}}
UPD.push((dt,t)=>{const D=DUST,U=D.U;D.t+=dt;U.uT.value=D.t;
  const dry=dustDry();
  if(dt>0&&dry>.05)for(const a of AG){if(!a.mp.visible||a.v<.5||feetOn(a))continue;const sp=a.sp,k=ss(sp.walk*1.5,sp.trot*1.1,a.v);if(k<=0)continue;
    let c=(D.acc.get(a)||0)+dt*k*dry*(9+12*a.r)*(MOB?.6:1);
    while(c>=1){c-=1;const f=Math.sin(a.yaw),h=Math.cos(a.yaw),bk=a.r*(.4+.5*rnd()),sd=(rnd()-.5)*a.r*1.1,x=a.x-f*bk+h*sd,z=a.z-h*bk-f*sd;
      if(rkH(x,z)>-90||pondD(x,z)<1)continue;
      dustPuff(x,gS(x,z)+.08*a.s,z,-f*a.v*.35,-h*a.v*.35,(.6+.9*a.r)*(.7+.5*k),.22+.26*k)}
    D.acc.set(a,c)}
  U.uWd.value.set(WIND.x,0,WIND.z).multiplyScalar(.25+.5*cl(WIND.d,0,1.2));
  const sc=W.matrixWorld.getMaxScaleOnAxis(),H=Cn?Cn.domElement.height:720;U.uPx.value=De.projectionMatrix.elements[5]*H/2*sc;
  /* the red-brown of the soil, lit by the day; a low sun warms it, the night all but puts it out */
  const lf=(.3+.7*cl((LK.day||0)+.7*((LK.sunrise||0)+(LK.sunset||0)),0,1))*(1-.3*WX.ovc)*(1-.85*(LK.night||0)),wm=(LK.sunrise||0)+(LK.sunset||0);
  U.uCol.value.setRGB(.56*lf*(1+.18*wm),.45*lf,.33*lf*(1-.15*wm));
  if(Jt.fog){U.uFogC.value.copy(Jt.fog.color);U.uFn.value=Jt.fog.near;U.uFf.value=Jt.fog.far}});
QX.DUST=DUST;
