/* ---------------- rain over the island ----------------
   Streaks that fall entirely in the vertex shader: each drop has a fixed spot in a box that wraps round a centre, and falls
   through the box's height on its own phase, slanted by the wind. From afar the box covers the whole island; as the camera
   comes in it shrinks round the camera so a close view is still in the rain. The ground hides what falls below it. */
const RAIN={U:{uT:{value:0},uC:{value:new V3()},uR:{value:52},uH:{value:16},uV:{value:11},uWd:{value:new V3()},uA:{value:0},uLen:{value:.5},uCol:{value:new C3(.78,.82,.88)}},m:null};
(function buildRain(){const n=MOB?1400:3200,P=new Float32Array(n*6),S=new Float32Array(n*6),r=slcg0(5);
  for(let i=0;i<n;i++){const x=r(),z=r(),ph=r();for(let e=0;e<2;e++){const o=(i*2+e)*3;P[o]=0;P[o+1]=e;P[o+2]=0;S[o]=x;S[o+1]=z;S[o+2]=ph}}
  const g=new T.BG();g.setAttribute("position",new T.BA(P,3));g.setAttribute("aS",new T.BA(S,3));
  const m=new T.SM({uniforms:RAIN.U,transparent:true,depthWrite:false,
    vertexShader:`uniform float uT,uR,uH,uV,uLen;uniform vec3 uC,uWd;attribute vec3 aS;varying float vA;
      void main(){float f=fract(aS.z-uT*uV/uH);vec3 p=vec3((aS.x-.5)*uR,uC.y-uH*.35+f*uH,(aS.y-.5)*uR);
        p.xz+=uC.xz;p.xz=uC.xz+mod(p.xz-uC.xz+uWd.xz*(1.-f)*uH*.4+uR*.5,uR)-uR*.5;
        vec3 v=normalize(vec3(uWd.x*.4,-1.,uWd.z*.4));p-=v*position.y*uLen;
        vA=smoothstep(0.,.08,f)*smoothstep(1.,.9,f)*(.4+.6*position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float uA;uniform vec3 uCol;varying float vA;void main(){gl_FragColor=vec4(uCol,uA*vA);}`});
  const ls=new T.LS(g,m);ls.frustumCulled=false;ls.visible=false;ls.renderOrder=5;RAIN.m=ls;W.add(ls)})();
function slcg0(s){return()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296}
UPD.push((dt,t)=>{const r=WX.rain,m=RAIN.m;m.visible=r>.03;if(!m.visible)return;const U=RAIN.U;U.uT.value=t;
  /* the camera's distance from the island's middle picks the box: the whole island from afar, a room round the camera close in */
  const d=Math.hypot(_cl.x,_cl.z),near=ss(30,14,d)*ss(40,8,_cl.y);U.uR.value=mix(54,16,near);U.uH.value=mix(18,9,near);
  U.uC.value.set(mix(0,_cl.x,near),mix(6,_cl.y,near),mix(0,_cl.z,near));
  U.uV.value=10+4*r;U.uLen.value=.35+.4*r;U.uWd.value.set(WIND.x*(.3+st.wn),0,WIND.z*(.3+st.wn));
  const nk=LK.night||0;U.uA.value=(.18+.32*r)*(1-.6*nk);U.uCol.value.setRGB(mix(.8,.3,nk),mix(.84,.34,nk),mix(.9,.42,nk))});
