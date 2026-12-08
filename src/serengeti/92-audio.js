/* ---------------- sound ----------------
   The savanna reuses the desert's CC0 field recordings (docs/desert-audio.md) for what the two places share: the open-plain
   air and the gusting wind, the rain beds and thunder, crickets in the grass and frogs at the water. The animals' voices are
   made here: an elephant's rumble (a low harmonic stack round 20 Hz), a lion's roar and the grunts after it, a zebra's
   barking "kwa-ha", a buffalo's low grunting bellow, a crane's two-note honk and a roller's harsh "chak", and the whoosh and flutter of the quelea flock. Every placed sound pans from the
   camera's right axis and dulls with distance; all of it plays through the site's master (volume, tap to start). */
const SQ={dWnd:"@a:dWnd",dCalm:"@a:dCalm",dRn:"@a:dRn",dRn2:"@a:dRn2",dTh1:"@a:dTh1",dTh2:"@a:dTh2",dTh3:"@a:dTh3",dTh4:"@a:dTh4",dTh5:"@a:dTh5",
  dOk1:"@a:dOk1",dOk2:"@a:dOk2",dOk3:"@a:dOk3",dOk4:"@a:dOk4",dOc1:"@a:dOc1",dOc2:"@a:dOc2",dOc3:"@a:dOc3",
  dFr1:"@a:dFr1",dFr2:"@a:dFr2",dFr3:"@a:dFr3",dFr4:"@a:dFr4",dFr5:"@a:dFr5",dFr6:"@a:dFr6"};
/* loop lengths of the recorded beds (each file has 0.5 s of padding either side of its loop) */
const SL={dWnd:22,dCalm:36,dRn:22,dRn2:17};
const SA={b:{},pd:{},lp:{},bus:null,q:[],t:{ele:rr(8,20),lion:rr(20,40),zeb:rr(6,14),buf:rr(6,14),crane:rr(15,35),crk:1,frog:2}};
const SXs=()=>window.__sndX||null;
const sOK=()=>{const x=SXs();return!!(x&&x.on&&x.s&&x.s.state==="running"&&root.visible)};
const sAmb=()=>{const x=SXs();return!!(x&&x.amb)};
function sBus(){if(SA.bus)return true;const x=SXs();try{const b=x.s.createGain();b.gain.value=0;b.connect(x.r);SA.bus=b;return true}catch(e){return false}}
function sDec(k){if(SA.b[k]||SA.pd[k])return;const x=SXs();if(!x||!x.s)return;SA.pd[k]=1;
  if(SYS[k]){try{const d=SYS[k](x.s.sampleRate),b=x.s.createBuffer(1,d.length,x.s.sampleRate);b.getChannelData(0).set(d);SA.b[k]=b}catch(e){}return}
  if(!SQ[k]||!x.ld)return;x.ld(SQ[k]).then(B=>{const P=x.s.decodeAudioData(B,b=>{SA.b[k]=b},()=>{});P&&P.catch&&P.catch(()=>{})}).catch(()=>{setTimeout(()=>{SA.pd[k]=0},8e3)})}
const _sr=new V3(),_sP=new V3();
function sSpat(p,ref){const dx=p.x-_cl.x,dy=p.y-_cl.y,dz=p.z-_cl.z,d=Math.hypot(dx,dy,dz)||1;
  const m=De.matrixWorld.elements;_sr.set(m[0],m[1],m[2]).applyAxisAngle(ZY,-YAW);
  return[cl((dx*_sr.x+dy*_sr.y+dz*_sr.z)/d,-1,1)*.8,cl(Math.pow(ref/Math.max(d,ref*.4),.9),.04,1.5),cl(19000*Math.exp(-d/45),900,19000)]}
function sVoice(c,pan,lpf){const g=c.createGain(),f=c.createBiquadFilter(),pn=c.createStereoPanner?c.createStereoPanner():null;f.type="lowpass";f.Q.value=.5;f.frequency.value=lpf;
  g.connect(f);if(pn){pn.pan.value=pan;f.connect(pn);pn.connect(SA.bus)}else f.connect(SA.bus);return{g,f,pn}}
function sLoop(k,v){if(!sOK()||!sBus())return;const c=SXs().s;let L=SA.lp[k];
  if(!L){if(v<=.001)return;sDec(k);const b=SA.b[k];if(!b)return;try{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.5;s.loopEnd=.5+SL[k];
    L=sVoice(c,0,19000);L.g.gain.value=0;L.s=s;L.v=0;L.w=-1;s.connect(L.g);s.start(0,.5+rnd()*SL[k]);SA.lp[k]=L}catch(e){return}}
  const now=c.currentTime;if(now-L.w<.05)return;if(Math.abs(v-L.v)>Math.max(.002,.015*L.v)||(v===0&&L.v!==0)){L.g.gain.setTargetAtTime(v,now,.5);L.v=v;L.w=now}}
function sShot(k,g,p,ref,rate){if(!sOK()||!sBus())return;sDec(k);const b=SA.b[k];if(!b)return;const q=p?sSpat(p,ref):[0,1,19000];
  try{const c=SXs().s,s=c.createBufferSource(),v=sVoice(c,q[0],q[2]);s.buffer=b;s.playbackRate.value=rate||1;v.g.gain.value=g*q[1];s.connect(v.g);s.start()}catch(e){}}
const sLater=(sec,fn)=>SA.q.push({t:st.t+sec,fn});

/* ----- the made voices ----- */
const slcg=s=>()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296;
/* a voiced call: harmonics of f0(u) weighted by formant bumps, under an envelope, with breath noise; u runs 0→1 */
function voiced(R,dur,f0,env,F,noise,seed){const n=Math.round(dur*R),o=new Float32Array(n),rn=slcg(seed||7);let ph=0,lp=0,pk=1e-6;
  for(let i=0;i<n;i++){const u=i/n,f=f0(u),e=env(u);ph+=f/R;const H=Math.min(40,Math.floor(5200/f));let v=0;
    for(let h=1;h<=H;h++){const fh=h*f;let w=0;for(const[fc,bw,g]of F){const x=(fh-fc)/bw;w+=g*Math.exp(-x*x)}v+=w*Math.sin(TAU*h*ph)/Math.sqrt(h)}
    const wn=rn()*2-1;lp+=(wn-lp)*.25;o[i]=e*(v+noise*lp*4);pk=Math.max(pk,Math.abs(o[i]))}
  for(let i=0;i<n;i++)o[i]*=.5/pk;return o}
const envAD=(a,d)=>u=>Math.min(1,u/a)*Math.pow(1-u,d);
const SYS={
  /* elephant: a long low rumble, rising a little and settling, felt as much as heard */
  sEle:R=>voiced(R,2.6,u=>19+5*Math.sin(Math.PI*u)+2*u,u=>Math.sin(Math.PI*Math.min(1,u*1.15))**.7,[[40,30,1],[95,50,.7],[180,70,.35]],.08,11),
  /* lion: the full roar, f0 falling from a strained 190 Hz to 110 with a broad open-mouthed formant */
  sRoar:R=>voiced(R,1.7,u=>190-80*u,envAD(.12,.9),[[420,180,1],[800,260,.6],[1400,400,.25]],.45,13),
  /* and the grunts that end it, shorter, lower, each a little weaker */
  sGrunt:R=>voiced(R,.42,u=>130-40*u,envAD(.15,1.4),[[350,160,1],[700,240,.4]],.5,17),
  /* zebra: the barking "kwa-ha": a squealing in-breath, then nasal barks */
  sZeb:R=>{const a=voiced(R,.26,u=>780+380*u,envAD(.3,.6),[[1500,500,1],[2600,600,.5]],.35,19),b=voiced(R,.17,u=>520-170*u,envAD(.12,1.1),[[900,300,1],[1700,500,.5]],.2,23),
    n=a.length+4*(b.length+Math.round(.07*R)),o=new Float32Array(n);o.set(a);let at=a.length;for(let k=0;k<4;k++){const g=1-k*.18;for(let i=0;i<b.length;i++)o[at+i]=b[i]*g;at+=b.length+Math.round(.07*R)}return o},
  /* buffalo: a low, drawn-out grunting bellow, rough in the throat */
  sBuf:R=>voiced(R,.75,u=>82-22*u,envAD(.2,1.1),[[210,95,1],[460,150,.45],[900,260,.15]],.42,29),
  /* grey crowned crane: a two-note honk, "o-wahng" */
  sCrane:R=>{const a=voiced(R,.22,u=>420+60*u,envAD(.2,.6),[[900,300,1],[1800,500,.5]],.15,31),b=voiced(R,.42,u=>560-90*u,envAD(.1,.9),[[1100,350,1],[2200,600,.5]],.15,37),
    o=new Float32Array(a.length+b.length+Math.round(.05*R));o.set(a);o.set(b,a.length+Math.round(.05*R));return o},
  /* lilac-breasted roller: a harsh "chak" */
  sChak:R=>{const n=Math.round(.11*R),o=new Float32Array(n),rn=slcg(41);let b1=0,b2=0;
    for(let i=0;i<n;i++){const t=i/R,w=rn()*2-1;b1+=(w-b1)*.6;b2+=(b1-b2)*.3;o[i]=((b1-b2)*1.6+.35*Math.sin(TAU*1250*t))*Math.min(1,t/.003)*Math.exp(-t/.035)}return o},
  /* a quelea flock: the whoosh of the whole cloud turning (band noise sweeping up and down, rippled by the beats) and the
     flutter of many small wings, each stream a train of soft noise clicks at its own wingbeat */
  sWhoosh:R=>{const n=Math.round(1.9*R),o=new Float32Array(n),rn=slcg(53);let lo=0,bd=0,pk=1e-6;
    for(let i=0;i<n;i++){const u=i/n,t=i/R,fc=350+1500*Math.sin(Math.PI*Math.min(1,u*1.3))**2,f=2*Math.sin(Math.PI*fc/R),hi=rn()*2-1-lo-.9*bd;bd+=f*hi;lo+=f*bd;
      o[i]=bd*(1-.35*(.5+.5*Math.sin(TAU*17*t+3*Math.sin(TAU*2.3*t))))*Math.sin(Math.PI*u)**1.6;pk=Math.max(pk,Math.abs(o[i]))}
    for(let i=0;i<n;i++)o[i]*=.5/pk;return o},
  sFlut:R=>{const n=Math.round(1.3*R),o=new Float32Array(n),rn=slcg(59),Wb=[];for(let k=0;k<9;k++)Wb.push([13+rn()*9,rn()*TAU,.4+.6*rn()]);
    const f=2*Math.sin(Math.PI*900/R);let lo=0,bd=0,pk=1e-6;
    for(let i=0;i<n;i++){const t=i/R,u=i/n,hi=rn()*2-1-lo-1.1*bd;bd+=f*hi;lo+=f*bd;let a=0;for(const[fr,ph,g]of Wb)a+=g*Math.max(0,Math.sin(TAU*fr*t+ph))**6;
      o[i]=(bd*.8+lo*.3)*a*Math.min(1,u*6)*Math.pow(1-u,1.3);pk=Math.max(pk,Math.abs(o[i]))}
    for(let i=0;i<n;i++)o[i]*=.5/pk;return o}};

/* thunder from the weather's lightning: the crack first when the strike is near, the roll later and duller when it is far */
function thunder(far){const near=far<.45,k=near?pick(["dTh1","dTh2","dTh3"]):pick(["dTh4","dTh5"]);sLater(.4+far*5,()=>sShot(k,near?.9:.6,null,1,1-.06*far))}
window.__serThn=()=>thunder(rnd());
/* a lion's roar and the grunts after it, from where it stands: on the ambient timer, or as the male roars on screen (which
   puts the timer off a while, so two roars don't follow each other) */
function lionRoarSnd(a,timed){if(!sOK()||!sAmb())return;if(!timed)SA.t.lion=Math.max(SA.t.lion,rr(30,60));
  const p=_sP.set(a.x,gH(a.x,a.z)+1,a.z).clone();sShot("sRoar",.9,p,12,a.male?.92:1.05);
  for(let i=0;i<5+(rnd()*5|0);i++)sLater(1.9+i*rr(.7,1),()=>sShot("sGrunt",.75-i*.06,p,12,a.male?.92:1.05))}

function audioUpdate(dt,t){
  for(let i=SA.q.length-1;i>=0;i--)if(SA.q[i].t<=st.t){const e=SA.q[i];SA.q.splice(i,1);e.fn()}
  if(!sOK())return;if(sBus())SA.bus.gain.setTargetAtTime(1,SXs().s.currentTime,.6);
  const w=cl(st.wn,0,1.2),r=WX.rain,nt=LK.night||0;
  sLoop("dCalm",.32*(1-.6*r));sLoop("dWnd",cl(.08+.55*w*w,0,.7)*(1-.3*r));sLoop("dRn",.75*ss(.02,.5,r));sLoop("dRn2",.6*ss(.55,1,r));
  if(!sAmb()||!AG.length)return;
  const T=SA.t;for(const k in T)T[k]-=dt;const near=a=>_sP.set(a.x,gH(a.x,a.z)+1,a.z);
  if(T.ele<0){T.ele=rr(18,40);const a=pick(AG.filter(o=>o.k==="elephant"));if(a)sShot("sEle",.9*(a.mother?.6:1),near(a),10,a.mother?1.6:rr(.9,1.1))}
  if(T.lion<0){T.lion=rr(40,90)*(1.6-nt);const L=AG.filter(o=>o.lion),a=L.length&&pick(L);
    if(a&&(nt>.4||(LK.sunset||0)+(LK.sunrise||0)>.4||rnd()<.25))lionRoarSnd(a,1)}
  if(T.zeb<0){T.zeb=rr(10,30);const Z=AG.filter(o=>o.k==="zebra"),a=Z.length&&(Z.find(o=>o.act&&/alert|flee/.test(o.act.k))||pick(Z));if(a&&nt<.7)sShot("sZeb",.7,near(a),9,rr(.95,1.08))}
  if(T.buf<0){T.buf=rr(7,18);const G=AG.filter(o=>o.k==="buffalo"),a=G.length&&pick(G);if(a)sShot("sBuf",.6,near(a),8,a.mother?1.7:a.male?rr(.85,.95):rr(.95,1.08))}
  if(T.crane<0){T.crane=rr(25,60);const C=AG.filter(o=>o.k==="crane");if(C.length&&nt<.6){sShot("sCrane",.6,near(C[0]),9,1);if(C[1])sLater(.7,()=>sShot("sCrane",.5,near(C[1]),9,1.06))}}
  /* rollers call as they fly from tree to tree */
  for(const b of FB)if(b.k==="roller"&&b.mode==="flyto"&&b.u<.1&&!b.called){b.called=1;sShot("sChak",.5,b.pos,6,rr(.95,1.1))}else if(b.mode!=="flyto")b.called=0;
  /* crickets in the grass at dusk and through the night; frogs at the water in the rains and after a shower */
  if(T.crk<0){const on=Math.max(nt,(LK.sunset||0)*.7)*(1-r);T.crk=on>.2?rr(.4,1.6)/on:3;
    if(on>.2){const a=rnd()*TAU,d=rr(3,16);sShot(pick(["dOk1","dOk2","dOk3","dOk4","dOc1","dOc2","dOc3"]),.35*on,_sP.set(_cl.x+Math.cos(a)*d,gH(_cl.x,_cl.z),_cl.z+Math.sin(a)*d),5,rr(.95,1.05))}}
  if(T.frog<0){const on=cl(Math.max(nt*.8,WX.wet*.7)*(.4+.6*SEA.wl),0,1);T.frog=on>.15?rr(.8,3)/on:4;
    if(on>.15){const a=rnd()*TAU,s=shoreAt(a);sShot(pick(["dFr1","dFr2","dFr3","dFr4","dFr5","dFr6"]),.45*on,_sP.set(s[0],POND.wy,s[1]),6,rr(.95,1.05))}}}
UPD.push(audioUpdate);
HIDE.push(on=>{const x=SXs();if(!on&&SA.bus&&x&&x.s){SA.bus.gain.setTargetAtTime(0,x.s.currentTime,.25);const L=SA.lp;SA.lp={};setTimeout(()=>{for(const k in L)try{L[k].s.stop()}catch(e){}},1500)}});
