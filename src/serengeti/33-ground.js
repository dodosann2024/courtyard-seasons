/* ---------------- the waterhole's trampled bank, and the prints the animals leave ----------------
   The bank: a strip of mesh laid over the terrain from below the dry-season waterline up past the mud, in the terrain's own
   material (so its seams vanish), sculpted the way a waterhole's margin is: churned into lumps and hollows by hooves where
   the animals stand to drink, a low lip of mud along the wet-season shoreline, ruts where the game trails run in.
   The prints: one instanced decal per hoof, paw or toe, laid where a foot actually comes to rest (56f-feet.js calls hoofDown),
   drawn over the ground as a 2x multiply (0.5 = no change), each kind a small height field the shader lights from the sun.
   They show on the mud, the trails and the bare soil and barely in the grass; the rain and time wear them away. */
(function shore(){const NA=MOB?110:170,NR=MOB?9:13,P=[],Cc=[],K=[],I=[],m=Math.min(POND.rx,POND.rz)*.92;
  const soil=sC(.5,.36,.22),soilD=sC(.38,.27,.16),mud=sC(.3,.23,.15),c=new C3();
  for(let ia=0;ia<NA;ia++){const a=ia/NA*TAU,rb=1+.13*Math.sin(2*a+.7)+.08*Math.sin(3*a+2.1)+.05*Math.sin(5*a+.4);
    for(let j=0;j<NR;j++){const u=j/(NR-1),pd=mix(-1.5,1.65,u),t=rb+pd/m,x=POND.x+Math.cos(a)*POND.rx*t,z=POND.z+Math.sin(a)*POND.rz*t;
      const e=ss(1.65,1.05,pd)*ss(-1.5,-1.05,pd),tr=GM.at(x,z,0),
        rel=(fbm2(x*3.1+2,z*3.1,3)-.5)*.07*(.5+.5*ss(.9,-.2,pd))+(fbm2(x*7.3,z*7.3,2)-.5)*.025+.04*ss(-.3,.02,pd)*ss(.75,.15,pd)-.035*tr*ss(-.6,.4,pd);
      const y=gH(x,z)+(rel+.012)*e-.025*(1-e);P.push(x,y,z);
      c.copy(soil).lerp(soilD,fbm2(x*.5,z*.5,3));const w=1-ss(-.2,1.6,pd);c.lerp(mud,w);c.multiplyScalar(1-.12*cl(-rel*6,0,1)*e);Cc.push(c.r,c.g,c.b);K.push(1,w,0)}}
  for(let ia=0;ia<NA;ia++){const ib=(ia+1)%NA;for(let j=0;j<NR-1;j++){const a=ia*NR+j,b=ib*NR+j;I.push(a,a+1,b,b,a+1,b+1)}}
  const g=geoFrom(P,null,Cc,I,{aK:{a:K,n:3}}),ms=new T.Mesh(g,terM);ms.receiveShadow=true;ms.userData.L5=1;W.add(ms)})();
/* kinds: 0 a horse's (zebra) hoof, 1 a cloven hoof (gnu, impala, giraffe), 2 an elephant's pad, 3 a lion's paw, 4 the ostrich's
   two toes, 5 a crane's three; the size of each species' fore foot, in metres */
const HP_K={zebra:0,gnu:1,impala:1,giraffe:1,elephant:2,lion:3,ostrich:4,crane:5},HP_SZ={zebra:.15,gnu:.14,impala:.08,giraffe:.26,elephant:.5,lion:.16,ostrich:.24,crane:.15};
const HP=(()=>{const N=MOB?220:480,geo=new T.Plane(1,1).rotateX(-Math.PI/2);
  const U={uE:{value:0},uLd:{value:new V3(0,1,0)}};
  const m=new T.SM({transparent:true,depthWrite:false,side:2,blending:5,blendSrc:208,blendDst:202,blendSrcAlpha:200,blendDstAlpha:201,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:U,
    vertexShader:`varying vec2 vQ;varying vec3 vK,vAx,vAz;varying float vSd;
      void main(){vK=instanceColor;vQ=position.xz*2.;mat4 M=modelMatrix*instanceMatrix;vAx=normalize((M*vec4(1.,0.,0.,0.)).xyz);vAz=normalize((M*vec4(0.,0.,1.,0.)).xyz);
        vSd=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);gl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.);}`,
    fragmentShader:`uniform float uE;uniform vec3 uLd;varying vec2 vQ;varying vec3 vK,vAx,vAz;varying float vSd;
      ${GLSL_NOISE}
      float el(vec2 p,vec2 c,vec2 r){vec2 q=(p-c)/r;return length(q);}
      float cup(float q){return -smoothstep(1.,.55,q)+.35*exp(-(q-1.12)*(q-1.12)*16.);}
      /* p spans the quad, -1..1, the foot pointing +y */
      float hgt(vec2 p,float k){
        if(k<.5){float q=el(p,vec2(0.,.05),vec2(.78,.9));float h=cup(q);
          /* the frog: a raised wedge open to the heel */
          vec2 f=p-vec2(0.,-.35);h+=.55*smoothstep(.28,.05,abs(f.x)+.3*max(f.y,0.))*step(-.8,p.y)*step(p.y,-.05);return h;}
        if(k<1.5){vec2 m=vec2(abs(p.x),p.y);float q=el(m,vec2(.3,.05),vec2(.3,.82))+.25*max(p.y-.5,0.)*m.x;float h=cup(q);
          /* the dewclaws, two pocks behind */
          h-=.45*exp(-dot(m-vec2(.32,-.92),m-vec2(.32,-.92))*60.);return h;}
        if(k<2.5){float q=el(p,vec2(0.),vec2(.86,.95))+(dn2(p*3.+vSd*7.)-.5)*.08;float h=cup(q);
          /* the cracked sole printed in the mud, and the toenails' notches along the front */
          float ck=smoothstep(.06,0.,abs(dn2(p*5.+vSd*3.)-.5))*smoothstep(.95,.5,q);h+=.25*ck;
          for(int i=0;i<4;i++){float a=(float(i)-1.5)*.42;vec2 d=p-vec2(sin(a)*.8,cos(a)*.82);h-=.5*exp(-dot(d,d)*55.);}return h*.9;}
        if(k<3.5){float pd=el(p,vec2(0.,-.3),vec2(.48,.36));float h=cup(pd)*.9;
          for(int i=0;i<4;i++){float a=(float(i)-1.5)*.5;vec2 c=vec2(sin(a)*.52,.28+cos(a)*.3);h=min(h,cup(el(p,c,vec2(.17,.21))));}return h;}
        if(k<4.5){vec2 a=vec2(-.05,-.8),e=vec2(.1,1.6);float t=clamp(dot(p-a,e)/dot(e,e),0.,1.),q1=length(p-a-e*t)/(.3-.1*t);
          vec2 c=vec2(.25,-.45),f=vec2(.25,.75);float u=clamp(dot(p-c,f)/dot(f,f),0.,1.),q2=length(p-c-f*u)/(.18-.05*u);
          return min(cup(q1),cup(q2))-.6*exp(-dot(p-vec2(.07,.88),p-vec2(.07,.88))*80.);}
        float h=0.;for(int i=0;i<4;i++){float a=i==3?3.1416:(float(i)-1.)*.6;vec2 d=vec2(sin(a),cos(a));float L=i==3?.35:.85;
          float t=clamp(dot(p,d),0.,L);float r=length(p-d*t)/.085;h=min(h,-smoothstep(1.,.4,r));}return h;}
      void main(){float k=floor(vK.x+.001),age=uE-vK.y,a=clamp(vK.z,0.,1.)*exp(-max(age,0.)/70.);if(a<.01)discard;
        vec2 p=vQ;float e=.02,h0=hgt(p,k),hx=hgt(p+vec2(e,0.),k),hz=hgt(p+vec2(0.,e),k);
        float s=.42*a;vec3 n=normalize(vec3(-(hx-h0)/e*s,1.,-(hz-h0)/e*s)),L=normalize(vec3(dot(uLd,vAx),max(uLd.y,.05),dot(uLd,vAz)));
        float df=max(dot(n,L),0.)/max(L.y,.2),F=mix(1.,df,.85)*(1.-.5*clamp(-h0*a,0.,1.));
        F=clamp(F,.2,1.7);F=mix(1.,F,smoothstep(1.,.85,max(abs(p.x),abs(p.y))));
        if(abs(F-1.)<.004)discard;gl_FragColor=vec4(.5*F,.5*F,.5*F,1.);}`});
  m.customProgramCacheKey=()=>"serHoofPr";
  const im=new T.IM(geo,m,N);im.frustumCulled=false;im.renderOrder=1;im.userData.L5=1;
  const z0=new T.M4().makeScale(0,0,0),c=new C3(0,-999,0);for(let i=0;i<N;i++){im.setMatrixAt(i,z0);im.setColorAt(i,c)}W.add(im);
  return{N,im,i:0,U,E:0,m4:new T.M4(),q:new Q4(),q2:new Q4(),s:new V3(),n:new V3(),c:new C3()}})();
/* a print where a foot came down: how deep it shows depends on what it pressed (soft mud and bare trails most, grass hardly) */
function hoofPrint(a,x,z){const k=HP_K[a.k];if(k==null||rkH(x,z)>-90||gH(x,z)<POND.wy-.03)return;
  const pd=pondD(x,z),tr=GM.at(x,z,0),bare=ss(.68,.82,fbm2(x*.23+5,z*.23+5,4)),dep=Math.max(1-ss(.3,1.9,pd),tr,bare*.8,.3*ss(.3,.9,kopF(x,z)),.22)*(.75+.25*a.s);
  const P=HP,i=P.i;P.i=(i+1)%P.N;gN(x,z,P.n);P.q2.setFromUnitVectors(_yAx,P.n);P.q.setFromAxisAngle(_yAx,a.yaw+(rnd()-.5)*.25).premultiply(P.q2);
  const s=HP_SZ[a.k]*a.s*1.15;P.s.set(s*(k===2?1:k>3?1:.85)*(rnd()<.5?-1:1),1,s);P.m4.compose(_v.set(x,gH(x,z)+.006,z),P.q,P.s);P.im.setMatrixAt(i,P.m4);
  P.im.setColorAt(i,P.c.setRGB(k,P.E,dep));P.im.instanceMatrix.needsUpdate=true;P.im.instanceColor.needsUpdate=true}
const _hpM3=new T.M4();
/* an animal whose feet are not being planted (the far level of detail) still prints its track at its pace: diagonal pairs
   of feet, a stride apart, under its shoulders and hips */
function hoofPace(a,dt){if(a.v<.15||!a.mp.visible||feetOn(a)||a.down>.5)return;const s=a.s,M=a.M,str=Math.max(.35,(M.shP.z-M.hipP.z)*s*.9);
  let d=(a.hpD||0)+a.v*dt;
  while(d>=str*.5){d-=str*.5;const n=a.hpN=(a.hpN||0)+1;const f=Math.sin(a.yaw),h=Math.cos(a.yaw),w=M.legs[0].toe.x*s,sd=n&1?1:-1;
    for(const[z0,sg]of[[M.shP.z,sd],[M.hipP.z,-sd]]){const zz=z0*s,x=a.x+f*zz+h*w*sg,z=a.z+h*zz-f*w*sg;hoofPrint(a,x,z)}}
  a.hpD=d}
UPD.push(dt=>{const P=HP;P.E+=dt*(1+5*WX.rain);P.U.uE.value=P.E;if(dt>0)for(const a of AG)hoofPace(a,dt);
  if(st.lightDir){_hpM3.copy(W.matrixWorld).invert();P.U.uLd.value.copy(st.lightDir).transformDirection(_hpM3)}});
QX.HP=HP;
