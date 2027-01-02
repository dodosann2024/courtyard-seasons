(()=>{
/* the yard list comes from boot.js (CY.names), so a new yard is switchable everywhere it is listed */
const C=window.CY,Y=Object.keys(C.names),$=s=>document.querySelector(s);
const raf=()=>new Promise(r=>requestAnimationFrame(()=>r()));
const reduceM=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const narrow=()=>innerWidth<=600;
const title=y=>(y==="def"?"":C.names[y]+" · ")+"天空之境 | Sky Haven";
/* Run the app only after the loading screen has been painted: its first frame
   (shader compilation) can block the main thread for a long time on phones. */
requestAnimationFrame(()=>setTimeout(()=>{let w="x";try{w=sessionStorage.getItem("cyWd")}catch{}
  /* after a reload for a failed or stalled load, past whatever WebKit kept of the failed response */
  const s=document.createElement("script");s.src=C.root+C.app+(w==="1"?"?r="+Date.now():"");
  /* a failed download is reloaded once, under the same sessionStorage mark as the loading watchdog in boot.js */
  s.onerror=()=>{
    if(!w){try{sessionStorage.setItem("cyWd","1")}catch{}console.warn("[cy] app script failed to load, reloading");location.reload();return}
    fallback(C.names[cur],"场景文件未能载入，请检查网络后重试。",2)};document.head.appendChild(s)},0));
let cur=C.cur,busy=false,pending=null,idx=0,ready=false;try{const s=history.state;if(s&&typeof s.i=="number")idx=s.i}catch{}
/* on the desert page its script and loader modules come down beside app.js rather than after it has run; on the other
   yards they are pulled into the cache once the first scene is up and the browser is idle, so the page turn only waits for models */
if(cur==="desert")desPre(1);
if(cur==="serengeti")serPre();
/* ---------- first-load screen ----------
   Its bar follows the load's stages: the app's script, then the yard's own files (the desert's and the savanna's downloads as
   they come in), the build, the first frame; within a stage it creeps on towards the next, so it never sits still. It lifts
   only once the yard's first frame is done on the GPU and two page frames have gone by with it shown, and on the desert in
   phone WebKit once its cover is down too (the cover is under it): lifted two page frames after the build, with that frame
   still on the GPU, an iPhone showed nothing but the page's background */
const ldE=$("#ld"),ldBar=ldE&&ldE.querySelector(".bar i");let ldP=0,ldI=0;
const ldSet=p=>{ldP=Math.max(ldP,Math.min(1,p));ldBar.style.transform="scaleX("+ldP.toFixed(3)+")"};
/* the desert goes on loading in place under its own pill once the screen is gone: the bar shows the pill's own number */
const desNow=()=>{const g=window.__desProg;return g?g():desPreProg()};
function ldStage(){if(cur==="desert"){const s=desNow();return s?[s.p,s.p]:[.04,.1]}
  if(!window.__ready){const q=window.__cyPrep&&window.__cyPrep();return q&&q.busy?[.42+.44*q.p,.88]:[.3,.42]}if(ready)return[.88,.97];const f=cur==="serengeti"&&serPre.n?serPre.d/serPre.n:null;
  return[f==null?.45:.45+.4*Math.min(1,f),.86]}
if(ldBar){const m=/matrix\(([-\d.e]+)/.exec(getComputedStyle(ldBar).transform);ldSet(m?+m[1]:.04);ldE.classList.add("js");
  ldI=setInterval(()=>{if(!ldE.isConnected){clearInterval(ldI);return}const[lo,hi]=ldStage();ldSet(Math.max(ldP,lo)+(hi-Math.max(ldP,lo))*.025)},120)}
async function ldLift(){const l=$("#ld");if(!l){window.__firstFrame=performance.now();return}
  /* the desert is drawn only once all its models are in and made ready (app.js): until then the screen stays, with their progress */
  for(const t=performance.now();cur==="desert"&&desBusy()&&!window.__desErr&&performance.now()-t<12e4;)await sleep(100);
  if(window.__cyFence)await window.__cyFence(15e3);
  for(const t=performance.now();cur==="desert"&&wkM&&dcUp()&&performance.now()-t<6e4;)await sleep(100);
  await raf();await raf();
  if(!l.isConnected)return;clearInterval(ldI);if(ldBar){const s=cur==="desert"&&desNow();ldSet(s&&!s.done?s.p:1)}
  /* the scene holds the frame on the screen while the screen fades (__cyFade): a next frame of seconds on a slow GPU would hold
     the fade's own frames off the screen, and the fade would be a cut. The savanna goes on drawing under it where the GPU
     keeps up: it is arriving (clearing from a haze, the view easing in) as the screen fades; the desert likewise */
  window.__cyFade=(cur==="serengeti"||cur==="desert")&&window.__cySlow&&!window.__cySlow()?0:1;window.__firstFrame=performance.now();document.documentElement.classList.remove("ldg");l.classList.add("gone");
  setTimeout(()=>{l.remove();if(!(cur==="desert"&&dcUp()))window.__cyFade=0},1100)}
/* the page turn's own WebGL context is made and its program linked then too, not in the middle of the first switch, where the
   link and the context's start-up wait behind the frames the old scene has queued. On a desktop on a fast line the desert's
   models are fetched then as well, into the same buffers a click on the desert would start (a <link rel=prefetch> still in flight
   at the click would be downloaded a second time). On the savanna that waits for its own animals (__serMd): started beside
   them, the desert's 30 MB took the line from the 16 MB the savanna was still waiting for */
{const cn=navigator.connection||{},w0=performance.now(),w=()=>(window.requestIdleCallback||setTimeout)(()=>{if(cur==="desert")return;if(busy){setTimeout(w,3e3);return}
    if(cur==="serengeti"&&!window.__serMd&&performance.now()-w0<9e4){setTimeout(w,2e3);return}
    try{initGL()}catch{}if(cn.saveData)return;desWarm();
    if(/Mobi|iPhone|iPad|Android/i.test(navigator.userAgent)||cn.effectiveType&&cn.effectiveType!=="4g")return;
    desPre(1)},{timeout:4e3});
  window.__cyIdleWarm=()=>setTimeout(w,2500)}
/* the build tag in the panel: the desert bundle's hash, to tell which version a phone is really running */
{const m=/desert\.(\w{6})/.exec(C.desert||""),v=$("#ver");if(v&&m)v.textContent="版本 "+m[1]}
/* Safari brings tabs and home-screen apps back without navigating, so the worker is checked for an update whenever the page is
   shown again; a new one takes over at once (skipWaiting), and the page reloads onto it the next time it is out of sight */
function swReg(){const sw=navigator.serviceWorker,had=!!sw.controller;let stale=false;
  sw.register(C.root+"sw.js").then(reg=>{const up=()=>{if(document.visibilityState==="visible")reg.update().catch(()=>{})};
    addEventListener("visibilitychange",()=>{if(stale&&document.visibilityState==="hidden")location.reload();else up()});
    addEventListener("pageshow",e=>{if(e.persisted)up()});addEventListener("online",up)}).catch(()=>{});
  sw.addEventListener("controllerchange",()=>{if(!had)return;stale=true;if(document.visibilityState==="hidden")location.reload()})}

/* ---------- snapshots of the live WebGL canvas ----------
   app.js draws a frame (__cyDraw, whatever its pacing: a paced frame can be skipped) and the copy is taken in the same
   task, so the drawing buffer holds that frame. Reading its pixels back to tell a blank frame would make the main thread
   wait for the GPU to finish that frame (a long task on phones), so the frame counts as drawn when the scene made draw
   calls for it. */
function sceneCanvas(){return document.querySelector("canvas[data-engine]")}
function countDraws(src){
  let gl=null;try{gl=src.getContext("webgl2")||src.getContext("webgl")}catch{}
  if(!gl||gl.isContextLost())return null;
  const c={n:0},ks=["drawArrays","drawElements","drawArraysInstanced","drawElementsInstanced","drawRangeElements"].filter(k=>gl[k]);
  for(const k of ks){const f=gl[k];gl[k]=function(){c.n++;return f.apply(this,arguments)}}
  c.off=()=>{for(const k of ks)delete gl[k]};return c}
function snap(){return new Promise(res=>requestAnimationFrame(()=>{
  const src=sceneCanvas();const dc=src&&src.width?countDraws(src):null;if(!dc){res(null);return}
  {try{window.__cyDraw&&window.__cyDraw()}catch{}dc.off();
    if(!dc.n||!src.width){res(null);return}
    const w=src.width,h=src.height,a=document.createElement("canvas");a.width=w;a.height=h;
    a.getContext("2d").drawImage(src,0,0);
    let b=a,bw=w,bh=h;
    while(bw>96){const nw=Math.max(48,bw>>1),nh=Math.max(24,Math.round(bh*nw/bw)),c=document.createElement("canvas");c.width=nw;c.height=nh;const cx=c.getContext("2d");cx.imageSmoothingQuality="high";cx.drawImage(b,0,0,nw,nh);b=c;bw=nw;bh=nh}
    res({sharp:a,blur:b})}
}))}
/* a page for the turn from any picture: fitted to the screen's shape (cover, centred) at most 1200 px tall, with the small
   blurred copy the curl's back and shadow sample */
function page(img,iw,ih,g){const W=innerWidth,H=innerHeight,ch=Math.min(1200,Math.round(H*Math.min(devicePixelRatio||1,2))),cw=Math.max(2,Math.round(ch*W/H));
  /* kept in memory, not on the GPU: uploading a GPU canvas to the turn's context waits behind the scene's frame in flight */
  const a=document.createElement("canvas");a.width=cw;a.height=ch;const x=a.getContext("2d",{willReadFrequently:true}),k=Math.max(cw/iw,ch/ih);
  x.imageSmoothingQuality="high";x.drawImage(img,(cw-iw*k)/2,(ch-ih*k)/2,iw*k,ih*k);
  if(g&&g.w){x.globalCompositeOperation="saturation";x.fillStyle="rgba(128,128,128,.55)";x.fillRect(0,0,cw,ch);
    x.globalCompositeOperation="source-over";x.fillStyle=g.w>1?"rgba(225,230,238,.28)":"rgba(150,160,172,.3)";x.fillRect(0,0,cw,ch)}
  /* night: the live scenes at night are about .38 of the daylight poster's light (.3 under weather), near neutral in colour */
  if(g&&g.n){x.globalCompositeOperation="multiply";x.fillStyle=g.w?`rgba(76,76,82,${g.n})`:`rgba(98,95,108,${g.n})`;x.fillRect(0,0,cw,ch)}
  x.globalCompositeOperation="source-over";
  let b=a,bw=cw,bh=ch;
  while(bw>96){const nw=Math.max(48,bw>>1),nh=Math.max(24,Math.round(bh*nw/bw)),c=document.createElement("canvas");c.width=nw;c.height=nh;const cx=c.getContext("2d",{willReadFrequently:true});cx.imageSmoothingQuality="high";cx.drawImage(b,0,0,nw,nh);b=c;bw=nw;bh=nh}
  return{sharp:a,blur:b,w:W,h:H}}
/* the scene as it is, made small: the old page of a switch. A fresh frame is drawn for it (the drawing buffer is not kept) */
function snapLow(){return new Promise(res=>requestAnimationFrame(()=>{
  const src=sceneCanvas();const dc=src&&src.width?countDraws(src):null;if(!dc){res(null);return}
  try{window.__cyDraw&&window.__cyDraw()}catch{}dc.off();
  res(dc.n&&src.width?page(src,src.width,src.height):null)}))}
/* ---------- posters: the page a switch turns to ----------
   A switch turns at once onto a picture of the new scene from its default view while app.js makes the scene ready under it,
   and the picture fades into the live scene once that has drawn. The picture is the scene as it was when last arrived at in
   this session, if the season, night and weather match; otherwise the build's poster for the season (C.po, rendered from the
   same default view in clear daylight). The old page is taken when the panel opens or a scene button is pressed, so the
   click itself does not draw the scene */
const stKey=()=>{const s=$("[data-s].on"),m=$("[data-m].on"),c=window.__cel&&window.__cel();return(s?s.dataset.s:"0")+"|"+(c&&c.N>.5?"n":"d")+"|"+(m?m.dataset.m:"sun")};
const poOr=()=>innerWidth/innerHeight<.8?"p":"l";
const poUrl=y=>{const se=($("[data-s].on")||{dataset:{s:"0"}}).dataset.s;return C.po&&(C.po[y+"."+poOr()+se]||C.po[y+"."+poOr()+"0"])||C.th[y]};
/* the files are kept (tens of kB each), decoded pictures only for the last three asked for (a few MB each) */
const BL={},BM=new Map(),SES={};let PRE=null,touchT=0;
function poBlob(u){if(!BL[u])BL[u]=fetch(C.root+u).then(r=>r.ok?r.blob():null).catch(()=>null).then(b=>{if(!b)delete BL[u];return b});return BL[u]}
function poImg(u){if(BM.has(u)){const p=BM.get(u);BM.delete(u);BM.set(u,p);return p}
  const p=poBlob(u).then(b=>b&&createImageBitmap(b)).catch(()=>null);BM.set(u,p);p.then(b=>{if(!b&&BM.get(u)===p)BM.delete(u)});
  while(BM.size>3){const[k,v]=BM.entries().next().value;BM.delete(k);v.then(b=>b&&b.close&&b.close())}return p}
async function poster(y){const k=stKey(),s=SES[y];
  if(s&&s.k===k&&s.p.w===innerWidth&&s.p.h===innerHeight)return s.p;
  const u=C.po&&poUrl(y);if(!u||u===C.th[y])return null;
  const b=await poImg(u);if(!b)return null;
  const g=poGrade(),c=poster.c||(poster.c={});const ck=u+"|"+innerWidth+"x"+innerHeight+"|"+g.n+g.w;
  if(!c[ck]){for(const x in c)delete c[x];c[ck]=page(b,b.width,b.height,g)}return c[ck]}
/* the posters are clear daylight: dimmed for night and greyed for weather so the turn lands near the live scene's light */
function poGrade(){const c=window.__cel&&window.__cel(),m=($("[data-m].on")||{dataset:{m:"sun"}}).dataset.m;
  return{n:Math.round(Math.min(1,Math.max(0,c&&c.N||0))*10)/10,w:m==="sun"?0:/snow|hail/.test(m)?2:1}}
/* the posters of the scenes beside this one are decoded ahead (the neighbours in the panel and the walled yards) */
function poWarm(){if(!C.po)return;const i=Y.indexOf(cur);for(const y of Y)if(y!==cur){const u=poUrl(y);if(u!==C.th[y])poBlob(u)}
  for(const y of[Y[i-1],Y[i+1]])if(y){const u=poUrl(y);if(u!==C.th[y])poImg(u)}}
/* a capture stays good while the view is untouched and the season, night and weather unchanged; the panel opening retakes one
   older than 1.5 s, a press on a scene button only when there is none (it would draw the scene just before the click) */
const preOk=a=>!!(PRE&&PRE.y===cur&&PRE.at>=touchT&&PRE.k===stKey()&&performance.now()-PRE.t<a);
function preCap(a=1500){if(busy||!ready||!window.__firstFrame||preOk(a))return;const n=performance.now();
  const p={y:cur,t:n,at:n,k:stKey()};p.p=snapLow().catch(()=>null);p.p.then(v=>p.ok=!!v);PRE=p}
window.__cyPreOk=()=>preOk(3e4)&&!!PRE.ok;
/* the scene captured once it is in, from its default view and with nothing turned by hand, for the next switch back to it (not
   the desert: a switch to it shows its cover over the poster instead) */
function sesCap(y){if(y==="desert")return;const k=stKey(),t0=touchT;setTimeout(()=>(window.requestIdleCallback||setTimeout)(async()=>{
  if(cur!==y||busy||touchT!==t0||document.hidden||stKey()!==k)return;if(window.__cySlow&&window.__cySlow())return;
  const p=await snapLow();if(p&&cur===y&&touchT===t0){delete SES[y];SES[y]={k,p};const ks=Object.keys(SES);if(ks.length>4)delete SES[ks[0]]}},{timeout:3e3}),2500)}
/* a touch, drag or wheel on the scene moves the view off its default: captures taken before it are stale */
for(const e of["pointerdown","wheel"])addEventListener(e,ev=>{if(ev.target===sceneCanvas())touchT=performance.now()},{capture:true,passive:true});
/* the old page is taken as the panel opens or a scene button is pressed */
addEventListener("pointerdown",ev=>{const b=ev.target&&ev.target.closest&&ev.target.closest("[data-y]");if(b){preCap(3e4);b.dataset.y!==cur&&poster(b.dataset.y)}},{capture:true,passive:true});
new MutationObserver(()=>{if(!document.body.classList.contains("col")){preCap();poWarm()}}).observe(document.body,{attributes:true,attributeFilter:["class"]});

/* ---------- page-curl renderer (raw WebGL on an overlay canvas) ---------- */
const VS=`attribute vec2 aUV;uniform vec2 uSize,uN;uniform float uC,uR,uPage;varying vec2 vUV,vS;varying float vTh;
void main(){vec2 P=aUV*uSize;float th=0.,z=0.;vec2 Q=P;
if(uPage>.5){float d=dot(P,uN)-uC;if(d>0.){vec2 b=P-uN*d;float pr=3.14159265*uR;
 if(d<pr){th=d/uR;Q=b+uN*(uR*sin(th));z=uR*(1.-cos(th));}else{th=3.14159265;Q=b-uN*(d-pr);z=2.*uR;}}}
vUV=aUV;vTh=th;vS=Q/uSize;float w=1.-z/(uSize.y*7.);
gl_Position=vec4(vec2(vS.x*2.-1.,1.-vS.y*2.),uPage>.5?(.5-z/(4.*uR+1.))*w:.99,w);}`;
const FS=`precision highp float;uniform sampler2D uPg,uPgB,uUn,uUnB;uniform vec2 uSize,uN,uBT;uniform float uC,uR,uPage,uUnOn,uFF,uSh;varying vec2 vUV,vS;varying float vTh;
vec3 bl(sampler2D t,vec2 p){vec3 c=texture2D(t,p).rgb*.2;
c+=(texture2D(t,p+vec2(uBT.x,0.)).rgb+texture2D(t,p-vec2(uBT.x,0.)).rgb+texture2D(t,p+vec2(0.,uBT.y)).rgb+texture2D(t,p-vec2(0.,uBT.y)).rgb)*.12;
c+=(texture2D(t,p+uBT*1.6).rgb+texture2D(t,p-uBT*1.6).rgb+texture2D(t,p+vec2(uBT.x,-uBT.y)*1.6).rgb+texture2D(t,p+vec2(-uBT.x,uBT.y)*1.6).rgb)*.08;return c;}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 P=vS*uSize;float dS=dot(P,uN)-uC;
if(uPage<.5){float sh=dS>0.?uSh*.46*exp(-max(0.,dS-uR*.8)/(uR*1.1)):0.;
 if(uUnOn>.5){gl_FragColor=vec4(texture2D(uUn,vS).rgb*(1.-sh),1.);}else{gl_FragColor=vec4(0.,0.,0.,sh);}return;}
vec3 pg=texture2D(uPg,vUV).rgb;
vec3 be=dS<0.?bl(uPgB,vS):bl(uUnB,vS);
vec3 fr=mix(be,vec3(.97,.98,1.),.3)+(hs(gl_FragCoord.xy)-.5)*.035;
float lift=smoothstep(.0,1.8,vTh),sp=exp(-pow((vTh-1.7)/.38,2.));
bool front=(gl_FrontFacing==(uFF>.5));
vec3 c=front?mix(pg,fr,lift*.88)*(1.-.16*sin(min(vTh,3.1416))):fr*(.95+.05*cos(vTh));
c+=sp*.22*step(.001,vTh)+step(.001,vTh)*.07*(1.-vS.y)*(1.-vS.x*.5);
float e=min(min(vUV.x,1.-vUV.x),min(vUV.y,1.-vUV.y));c+=(1.-smoothstep(0.,.005,e))*.38*step(.001,vTh);
gl_FragColor=vec4(c,1.);}`;
let G=null;
function initGL(){
  if(G)return G;
  const cv=document.createElement("canvas");cv.id="turn";cv.setAttribute("aria-hidden","true");
  const gl=cv.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,preserveDrawingBuffer:false});
  if(!gl)return G={fail:1};
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return G={fail:1};
  const NX=64,NY=40,uv=[],ix=[];
  for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++)uv.push(i/NX,j/NY);
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;ix.push(a,c,b,b,c,d)}
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(uv),gl.STATIC_DRAW);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);
  const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
  gl.useProgram(pr);const U={};["uSize","uN","uC","uR","uPage","uUnOn","uFF","uSh","uBT","uPg","uPgB","uUn","uUnB"].forEach(k=>U[k]=gl.getUniformLocation(pr,k));
  gl.uniform1i(U.uPg,0);gl.uniform1i(U.uPgB,1);gl.uniform1i(U.uUn,2);gl.uniform1i(U.uUnB,3);
  const tx=[0,1,2,3].map(()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t});
  const al=gl.getAttribLocation(pr,"aUV");gl.enableVertexAttribArray(al);
  const sc=sceneCanvas();sc?sc.after(cv):document.body.prepend(cv);
  return G={cv,gl,pr,U,tx,vb,ib,qb,al,n:ix.length};
}
function upload(i,img){const{gl,tx}=G;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx[i]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)}
function fit(){const{cv}=G,W=innerWidth,H=innerHeight,dpr=Math.min(devicePixelRatio||1,2);if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}}
/* the turn's canvas made and sized once the page is idle after its first frame: sizing a WebGL canvas waits for all the GPU has
   queued, which at a switch's click (the scene's frames in flight) held the page for seconds; done once the GPU is through
   what the scene has queued by then */
{const pre=()=>{if(!window.__firstFrame)return void setTimeout(pre,1e3);const f=()=>(window.__cyIdle?window.__cyIdle(8e3):Promise.resolve()).then(()=>{try{initGL();G&&!G.fail&&fit()}catch{}});window.requestIdleCallback?requestIdleCallback(f,{timeout:5e3}):setTimeout(f,500)};setTimeout(pre,2e3)}
function draw(c,R,mode,shf=0){
  const{gl,U,cv}=G,W=innerWidth,H=innerHeight;fit();
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const n=G.nv;gl.uniform2f(U.uSize,W,H);gl.uniform2f(U.uN,n[0],n[1]);gl.uniform1f(U.uC,c);gl.uniform1f(U.uR,R);gl.uniform1f(U.uUnOn,mode<0||G.un?1:0);gl.uniform1f(U.uFF,G.ff);gl.uniform1f(U.uSh,shf);gl.uniform2f(U.uBT,G.bt[0],G.bt[1]);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  gl.uniform1f(U.uPage,0);gl.bindBuffer(gl.ARRAY_BUFFER,G.qb);gl.vertexAttribPointer(G.al,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.uniform1f(U.uPage,1);gl.bindBuffer(gl.ARRAY_BUFFER,G.vb);gl.vertexAttribPointer(G.al,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,G.ib);gl.drawElements(gl.TRIANGLES,G.n,gl.UNSIGNED_SHORT,0);
}
/* dir>0: the old page lifts from the right edge and turns leftward, revealing the live new yard.
   dir<0 (history back): the new page turns back in from the left over a still of the old yard. */
function geom(){const W=innerWidth,H=innerHeight,n=[1,.22],l=Math.hypot(n[0],n[1]);G.nv=[n[0]/l,n[1]/l];const R0=Math.min(W,H)*.17,cMax=W*G.nv[0]+H*G.nv[1]+2;return{R0,c0:cMax,c1:-R0*1.25-6}}
function frameAt(t,g,mode){const e=.5*(t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2)+.5*(1-Math.pow(1-t,2.4)),R=g.R0*(.75+.45*Math.sin(Math.PI*t));const shf=Math.min(1,t/.12)*(1-Math.max(0,(t-.78)/.22));draw(g.c0+(g.c1-g.c0)*e,R,mode,shf*shf*(3-2*shf))}
/* keep: the new page is a picture (a poster) rather than the live scene, laid under the turning page and left flat at the end */
function setTex(oldS,newS,dir,keep){G.un=dir>0&&keep?1:0;
  if(dir>0){upload(0,oldS.sharp);upload(1,oldS.blur);if(keep)upload(2,newS.sharp);upload(3,newS.blur);G.bt=[1.2/oldS.blur.width,1.2/oldS.blur.height]}
  else{upload(0,newS.sharp);upload(1,newS.blur);upload(2,oldS.sharp);upload(3,oldS.blur);G.bt=[1.2/newS.blur.width,1.2/newS.blur.height]}
}
function showFlat(s){clearTimeout(tnT);initGL();if(G.fail)return false;G.ff=G.ff??1;upload(0,s.sharp);upload(1,s.blur);upload(3,s.blur);G.bt=[1.2/s.blur.width,1.2/s.blur.height];const g=geom();G.cv.style.opacity="1";G.cv.style.transition="none";G.cv.classList.add("on");draw(g.c0,g.R0,1);return true}
function hideGL(){if(G&&G.cv){G.un=0;G.cv.classList.remove("on");G.cv.style.opacity="";if(!window.__keepTurn&&G.gl){const z=new Uint8Array(4);[0,1,2,3].forEach(i=>{G.gl.activeTexture(G.gl.TEXTURE0+i);G.gl.bindTexture(G.gl.TEXTURE_2D,G.tx[i]);G.gl.texImage2D(G.gl.TEXTURE_2D,0,G.gl.RGBA,1,1,0,G.gl.RGBA,G.gl.UNSIGNED_BYTE,z)})}}}
async function turn(oldS,newS,dir,reduce,keep){
  if(reduce||!oldS||!newS||!G||G.fail){
    if(G&&G.cv&&G.cv.classList.contains("on")){G.cv.style.transition="opacity .38s ease";G.cv.style.opacity="0";await sleep(400)}
    hideGL();return}
  setTex(oldS,newS,dir,keep);const g=geom(),T=600,mode=dir>0?1:-1;
  window.__turnP=0;
  /* the clock starts on the frame after the first curl frame (uploading the snapshots can take most of a turn on a slow GPU),
     and a frame advances it at most a sixth: where frames are that slow the turn takes longer rather than skipping to its end */
  frameAt(dir>0?0:1,g,mode);window.__cySw&&!window.__cySw.tf&&(window.__cySw.tf=performance.now());
  await new Promise(res=>{let t=0,last=0;const step=now=>{t=last?Math.min(1,t+Math.min(1/6,(now-last)/T)):0;last=now;window.__turnP=t;frameAt(dir>0?t:1-t,g,mode);if(t<1)requestAnimationFrame(step);else res()};requestAnimationFrame(step)});
  if(keep){showFlat(newS);window.__turnP=1;return}
  if(dir<0){draw(g.c0,g.R0,mode);await raf()}
  hideGL();window.__turnP=1;
}
window.__turnFrame=async(t,dir=1)=>{if(!G||!G.last)return;setTex(G.last[0],G.last[1],dir);frameAt(dir>0?t:1-t,geom(),dir>0?1:-1);G.cv.classList.add("on")};

/* ---------- yard switching ---------- */
const tp=()=>$("#tp");
function pill(on,y){const p=tp();if(!p)return;clearTimeout(desT);cancelAnimationFrame(desRaf);clearInterval(desI);cancelAnimationFrame(prR);p.classList.remove("pr");if(on)p.querySelector("span").textContent="前往 · "+C.names[y];p.classList.toggle("on",!!on)}
/* the pill of a switch (and of a lost context coming back) follows the scene's preparation in app.js (window.__cyPrep: its
   build, its trees and polish, its programs linked, textures and buffers uploaded): the bar and the number are drawn from one
   eased value and reach the end only once the scene is ready. It comes up only once the preparation has taken a moment, so a
   quick return to a scene shows none */
let prR=0;
function prog(y,label){const p=tp();if(!p)return;cancelAnimationFrame(prR);const sp=p.querySelector("span");let sh=0,last=performance.now(),txt="";
  const tick=now=>{const f=window.__cyPrep&&window.__cyPrep(),dt=Math.min(.25,Math.max(0,now-last)/1e3);last=now;
    const live=!!f&&f.busy&&(!y||f.y===y),t=live?f.p:1;sh=Math.max(sh,sh+(t-sh)*(1-Math.exp(-dt*(live?6:14))));
    const n=Math.min(live?99:100,Math.floor(sh*100)),s=(label||"前往 · "+C.names[y])+" · "+n+"%";
    if(s!==txt){sp.textContent=txt=s;p.style.setProperty("--p",(3+97*n/100).toFixed(1)+"%")}p.classList.add("pr","on");
    if(live||n<100)prR=requestAnimationFrame(tick)};
  prR=requestAnimationFrame(tick)}
/* a switch whose preparation stops moving (no progress for 12 s, 45 s on a slow GPU, or 90 s in all) is let go: app.js draws
   the scene with what it has, and the switch finishes, instead of a cover that never lifts */
function watch(w){return new Promise(res=>{let lp=-1,lt=performance.now();const t0=lt,slow=()=>!!(window.__cySlow&&window.__cySlow());
  let done=false;w.then(()=>{done=true;res(0)},()=>{done=true;res(0)});
  const iv=setInterval(()=>{if(done){clearInterval(iv);return}const f=window.__cyPrep&&window.__cyPrep(),n=performance.now();
    if(f&&f.p!==lp){lp=f.p;lt=n}
    if(n-lt>(slow()?45e3:12e3)||n-t0>9e4){clearInterval(iv);(window.__cyWD||(window.__cyWD=[])).push({y:f&&f.y,p:f&&f.p,ms:Math.round(n-t0)});
      console.warn("[cy] switch watchdog: scene drawn as it is",f&&f.y);window.__cyPrepRelease&&window.__cyPrepRelease();res(1)}},500)})}
/* ---------- when the scene cannot be shown ----------
   app.js reports (cy-gl events) no WebGL, a lost context, its return, and frames that never reach the screen; a context
   that is not given back, or none at all, leaves the yard's picture and a note instead of a black page */
let glT=0;
function fallback(t,m,retry){if($("#cyfb"))return;clearTimeout(glT);pill(0);cover(0);const l=$("#ld");if(l)l.remove();clearInterval(ldI);document.documentElement.classList.remove("ldg");
  const d=document.createElement("div");d.id="cyfb";d.style.setProperty("--th","url("+C.root+C.th[cur]+")");
  d.innerHTML='<div class="card" role="alert"><b></b><span></span>'+(retry?'<button type="button"></button>':"")+"</div>";
  d.querySelector("b").textContent=t;d.querySelector("span").textContent=m;
  /* retry 1: reload at the low tier (app.js reads cyQ), 2: a plain reload, 3: the same after a stalled load */
  if(retry){const b=d.querySelector("button");b.textContent=retry===1?"以流畅画质重新载入":retry===3?"点击重试":"重新载入";
    b.addEventListener("click",()=>{if(retry===1)try{localStorage.setItem("cyQ","low")}catch{}location.reload()})}
  /* under the panels, which close so the note shows; reopened, they still switch yards over it */
  const cv=sceneCanvas();cv?cv.after(d):document.body.prepend(d);document.body.classList.add("col","snc")}
window.__cyStalled=()=>fallback("载入停滞","网络较慢，或页面没能运行完。",3);
document.addEventListener("cy-gl",e=>{const k=e.detail,p=tp();
  if(k==="ok"&&cur==="desert"&&wkM&&!window.__cyVeil&&dcUp()){fade();return}
  if(k==="ok"||k==="dark"){cover(cur==="desert"&&(k==="dark"||!!window.__cyVeil));return}
  clearTimeout(glT);
  if(k==="lost"){if(p){pill(0);p.querySelector("span").textContent="场景恢复中…";p.classList.add("on")}
    glT=setTimeout(()=>fallback("场景暂时无法显示","设备图形内存不足，画面已暂停。",1),8000)}
  else if(k==="restored"){if(cur==="desert"&&desBusy()){desWant=true;desLoad()}else prog(null,"场景恢复中")}
  else if(k==="ready"){if(!(cur==="desert"&&desBusy())&&!busy)setTimeout(()=>pill(0),300)}
  else if(k==="nogl")fallback(C.names[cur],"此浏览器未能启用 WebGL，暂时无法显示 3D 场景。",0)
  else if(k==="black")fallback("场景未能显示","设备未能完成绘制。",1)});
/* ---------- desert cover (phone WebKit) ----------
   From the moment the desert is chosen until app.js has drawn and checked a frame of it ("ok"), and again whenever a check
   comes back dark, the desert's picture lies over the scene: while the models parse and upload, WebKit can leave parts of
   the canvas unpainted, and a frame that does not reach the screen never shows as black. The models then stream in over
   the island in view; a dark check while they do brings the cover back.
   Once the desert is in, the cover may come back at most 3 times and stay up 8 s in all; past that it stays away (logged
   in window.__cyCover), so a device whose checks keep coming back dark sees the scene rather than a flickering picture */
const wkM=/^Apple/.test(navigator.vendor||"")&&/iPhone|iPad|Mobi/.test(navigator.userAgent);
/* dcP: the cover lies under a page turned onto the poster, so it is graded as that page is (poGrade, by the scene's light) and
   not by the clock (html.ldn: dark from 19 to 6), else the picture would go dark as the page fades and light again with the scene */
let dcP=false;
let dc=null,dcT=0,cvN=0,cvMs=0,cvI=0,cvCap=false;
function cvLog(why){cvCap=true;const r={why,reshows:cvN,coverMs:Math.round(cvMs),t:Math.round(performance.now())};
  (window.__cyCover||(window.__cyCover=[])).push(r);console.warn("[cy] desert cover cap",r)}
function dcSet(on){clearTimeout(dcT);
  if(on){if(!dc||!dc.isConnected){dc=document.createElement("div");dc.id="cydc";dc.setAttribute("aria-hidden","true");dc.style.setProperty("--th","url("+C.root+poUrl("desert")+")");
      const cv=sceneCanvas(),l=$("#ld");l?l.before(dc):cv?cv.after(dc):document.body.prepend(dc)}
    const g=poGrade(),n=!dcP&&document.documentElement.classList.contains("ldn")?0:g.n,v=(g.w?.9:1)*(1-n)+(g.w?.3:.4)*n;
    dc.style.background=dcP?"var(--th) center/cover no-repeat":"";
    dc.style.filter=n||g.w?`saturate(${g.w?.5:1-.2*n}) brightness(${v.toFixed(2)})`:"";dc.classList.remove("out");return}
  if(dc&&dc.isConnected&&!dc.classList.contains("out")){const d=dc;d.classList.add("out");dcT=setTimeout(()=>d.remove(),700)}}
const dcUp=()=>!!dc&&dc.isConnected&&!dc.classList.contains("out");
/* a check that comes back good while the desert draws lifts the cover in WebKit: the desert stops drawing (__cyFade), the fade
   starts once what is on the GPU is done (a frame of seconds would hold the fade's frames off the screen, and the next check
   reads pixels, which waits for it) and the desert draws again once it is over */
let fdT=0,fdN=0;
function fade(){window.__cyFade=1;clearTimeout(fdT);const n=++fdN;
  const lift=()=>{if(n!==fdN)return;if(cur!=="desert"||!dcUp()){window.__cyFade=0;return}cover(0);fdT=setTimeout(()=>{if(n===fdN)window.__cyFade=0},700)};
  window.__cyFence?window.__cyFence(3e3).then(lift):lift()}
/* all: the switch's own cover (below), on every device; elsewhere the cover is WebKit's */
function cover(on,all){if(!wkM){all&&dcSet(on);return}
  const vis=!!dc&&dc.isConnected&&!dc.classList.contains("out");
  if(on&&!desBusy()&&(cvCap||!vis&&++cvN>3&&(cvLog("reshows"),1)))on=false;
  if(on){clearTimeout(fdT);fdN++;window.__cyFade=0;dcSet(1);
    if(!cvI){let l=performance.now();cvI=setInterval(()=>{const n=performance.now();if(!desBusy())cvMs+=n-l;l=n;if(cvMs>=8e3&&!cvCap){cvLog("time");cover(0)}},250)}return}
  clearInterval(cvI);cvI=0;dcSet(0)}
/* the switch into the desert: from the click until a frame of the desert is done on the GPU, the scene canvas is hidden and
   the cover (with the progress pill) is over it. The old scene's last frame can still be on the GPU for seconds (software GL,
   a weak phone), and while the canvas shows, nothing new on the page reaches the screen before that frame is done: the click
   would leave the old scene frozen with no sign of the load. Shown again, the canvas has its desert frame ready. app.js sets
   __cyDF (a desert frame drawn, then done on the GPU) and paces the drawing while the canvas is hidden */
let vlI=0;
function veil(on,keep){clearInterval(vlI);vlI=0;const cv=sceneCanvas();if(cv)cv.style.visibility=on?"hidden":"";
  /* shown again: the desert's next frame waits until the page with its first one has gone to the screen (two frames on),
     or (keep) until the caller lets it go */
  if(on){window.__cyVeil=1;window.__cyDF=0}else if(window.__cyVeil){const k=window.__cyVeil=keep?3:2;keep||raf().then(raf).then(()=>{if(window.__cyVeil===k)window.__cyVeil=0})}}
/* the desert's first frame is done on the GPU: the canvas is shown with it, and only once two page frames have gone by with
   it shown (on the screen, not behind a frame still on the GPU: nothing is drawn meanwhile) does the cover lift; the desert
   draws again once the cover has faded, so its next frame (seconds on a slow GPU) cannot hold the fade or the first frame
   off the screen. In WebKit the cover waits for its check ("ok"), and that needs frames drawn */
function unveil(){clearInterval(vlI);const t=performance.now();
  vlI=setInterval(()=>{if(cur!=="desert"&&!desWant){veil(0);return}
    const w=performance.now()-t;if(!(window.__cyDF>0||window.__desErr||w>3e4&&!desBusy()||w>12e4))return;
    const ok=!wkM||!!(window.__cyq&&window.__cyq().ok),off=()=>{if(window.__cyVeil===3)window.__cyVeil=0};
    veil(0,1);raf().then(raf).then(()=>{if(window.__cyVeil!==3)return;if(!ok){off();return}cover(0,1);setTimeout(off,700)})},40)}
/* the desert's models stream in after the page turn (tens of MB on a cold visit), so keep the pill up with their real download progress */
let desT=0,desWant=false;
const desBusy=()=>!window.__desProg||!window.__desProg().done;
/* the models are fetched the moment the desert is chosen, all at once and alongside the old scene's capture and the
   desert's start-up, instead of in stages once its script has run; desert.js parses these buffers (window.__desPre).
   `warm` also pulls its script and loader modules into the cache (plain fetches: an unused <link rel=preload> warns), and
   the Basis transcoder, which KTX2Loader otherwise requests only when the first model's textures are parsed */
function gltfMods(){return[...["des-gltf","three.module.min","GLTFLoader","SkeletonUtils","meshopt_decoder.module","KTX2Loader","ktx-parse.module","zstddec.module","WorkerPool","basis_transcoder"].map(f=>"assets/vendor/"+f+".js"),"assets/vendor/basis_transcoder.wasm"]}
function warmGet(f){return fetch(C.root+f).then(r=>r.arrayBuffer()).catch(()=>{})}
function desWarm(){if(desWarm.d)return;desWarm.d=1;for(const f of [C.desert,...gltfMods()])if(f)warmGet(f)}
/* the savanna's page likewise: its script and the loader modules beside app.js, then its animals' files (C.sm, the ones
   56-models.js names), which it parses from these buffers (window.__serPre) instead of requesting them once it is built */
function serPre(){const sm=C.sm||[],mob=/Mobi|iPhone|Android/i.test(navigator.userAgent),P=window.__serPre={};
  const gate=Promise.all([C.serengeti,...gltfMods()].map(f=>f&&warmGet(f)));serPre.n=1;serPre.d=0;gate.then(()=>serPre.d++);
  for(const k of sm){if(/_mobile$/.test(k))continue;const f=k+(mob?"_mobile":"");if(!sm.includes(f))continue;serPre.n++;
    P[f]=gate.then(()=>fetch(C.root+"assets/models/"+f+".glb")).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);P[f].then(()=>serPre.d++)}}
function desPre(warm){if(window.__desPre)return;const ms=C.ms||{},mob=/Mobi|iPhone|Android/i.test(navigator.userAgent),P=window.__desPre={};
  if(warm)desWarm();
  /* on a phone the downloads go a few at a time, the landscape first, so the island fills in early and the
     buffers waiting to be parsed never all sit in memory at once */
  const lim=mob?4:1e9,q=[];let n=0;const run=()=>{while(n<lim&&q.length){n++;q.shift()().then(()=>{n--;run()})}};
  const ks=Object.keys(ms).sort((a,b)=>/^(tent|saguaro|cholla|barrel)/.test(b)-/^(tent|saguaro|cholla|barrel)/.test(a));
  for(const k of ks){if(/_mobile$/.test(k)?!mob:mob&&ms[k+"_mobile"])continue;
    const e=P[k]={l:0,t:ms[k]};
    e.p=new Promise(res=>q.push(()=>{const p=fetch(C.root+"assets/models/"+k+".glb").then(r=>{if(!r.ok)return null;if(!r.body)return r.arrayBuffer();
      const rd=r.body.getReader(),ch=[];
      const pump=()=>rd.read().then(({done,value})=>{if(!done){ch.push(value);e.l+=value.length;return pump()}
        const b=new Uint8Array(e.l);let o=0;for(const c of ch){b.set(c,o);o+=c.length}return b.buffer});
      return pump()}).catch(()=>null);res(p);return p}))}
  run()}
const desPreProg=()=>{const P=window.__desPre;if(!P)return null;let l=0,t=0;for(const k in P){l+=Math.min(P[k].l,P[k].t);t+=P[k].t}return t?{p:.88*l/t,done:false}:null};
/* the number and the bar are drawn from one eased value each frame, so they never disagree and a burst of bytes that
   arrived while the main thread was busy glides in rather than jumping */
let desShow=0,desRaf=0,desI=0;
function desLoad(){const p=tp();clearTimeout(desT);cancelAnimationFrame(desRaf);clearInterval(desI);if(!p)return;
  const sp=p.querySelector("span");let last=performance.now(),txt="",gap=0;
  /* the half-minute fallback (fb) passes by the clock, also in the middle of a frame, and a frame can take seconds on a slow GPU:
     nothing clears the pill until that frame is over. So it is cleared once the fallback is nearer than the last frame took
     (at most 5 s ahead of it) */
  const near=s=>s&&s.fb>0&&performance.now()+Math.min(5e3,gap)>=s.fb;
  const end=s=>{if(!(!desWant&&cur!=="desert"||s&&(s.done||near(s))||window.__desErr))return false;
    clearInterval(desI);cancelAnimationFrame(desRaf);p.classList.remove("on");desShow=0;desT=setTimeout(()=>p.classList.remove("pr"),250);return true};
  /* a frame can take seconds while the last models are compiled and first drawn, so the end is also looked for between frames */
  desI=setInterval(()=>{const f=window.__desProg;end(f?f():desPreProg())},250);
  const tick=now=>{gap=Math.max(0,now-last);const f=window.__desProg,s=f?f():desPreProg(),dt=Math.min(.25,gap/1000);last=now;
    if(end(s))return;
    if(s){desShow=Math.max(desShow,desShow+(s.p-desShow)*(1-Math.exp(-dt*7)));const n=Math.min(99,Math.floor(desShow*100)),t="载入沙漠 · "+n+"%";
      if(t!==txt){sp.textContent=txt=t;p.style.setProperty("--p",(3+97*n/100).toFixed(1)+"%")}p.classList.add("pr")}
    else{if(txt!=="go"){sp.textContent="前往 · "+C.names.desert;txt="go"}p.classList.remove("pr")}
    p.classList.add("on");desRaf=requestAnimationFrame(tick)};
  tick(last)}
let twT=0,tnT=0;
/* the address follows the click at once, not the new yard's first frame: a reload, back or forward during a switch goes by
   the yard asked for. at: the yard in the address now (a click queued behind a running switch has pushed its entry already) */
let at=cur;
function nav(y){if(y===at)return;at=y;idx++;try{history.pushState({cy:y,i:idx},"",C.url(y))}catch{}}
async function go(y,dir,push){
  if(!Y.includes(y))return;
  if(!ready||!window.__style)return;
  if(push)nav(y);
  if(busy){pending=[y,dir,false];return}
  if(y===cur)return;
  dpGo();busy=true;
  /* not ready while a switch runs: true again once the new yard has drawn (__cySw holds its start and end) */
  window.__ready=false;const sw=window.__cySw={y,t0:performance.now(),t1:0,ph:[]},ph=k=>sw.ph.push([k,Math.round(performance.now()-sw.t0)]);
  const toD=y==="desert";desWant=toD;if(toD)desPre(1);
  const reduce=reduceM();let slow=false,dT=null;
  /* the desert turns like a page too, onto its poster, and then comes in under its cover as before. The old scene stops
     drawing at once: a frame of it on a slow GPU (software GL) is seconds, and the desert's canvas resize waits behind it. So
     the turn runs only with what is at hand at the click: the turn's context made already (made now, beside the desert's
     models streaming in, it can leave the scene canvas black in WebKit), the poster decoded (a quarter of a second is given)
     and the old page taken before the click; a fresh one (it draws the old scene once more) only where the GPU is not slow.
     Without them the cover goes up alone */
  if(toD){window.__cyHold=1;
    try{if(!reduce&&C.po&&G&&!G.fail){const pre=preOk(3e4)?PRE.p:null;PRE=null;
      const newP=await Promise.race([poster(y),sleep(250).then(()=>null)]);
      const oldS=newP&&((pre&&await pre)||(window.__cySlow&&window.__cySlow()?null:await snapLow()));
      if(oldS&&showFlat(oldS))dT=[oldS,newP]}}catch{dT=null;hideGL()}}
  /* the cover goes up at the click, under the turning page when there is one, and the canvas is hidden: the old scene's last
     frame can still be on the GPU. The steps wait on short timeouts, not frames, since a frame does not come until that GPU
     frame is done */
  const flat=toD;if(flat){window.__cyHold=1;dcP=!!dT;veil(1);cover(1,1);if(C.po&&!dT)sw.tf=performance.now()}else if(window.__cyVeil){veil(0);cover(0,1)}
  if(dT)try{ph("snap");if(dcUp()&&G.cv.previousElementSibling!==dc)G.cv.before(dc);if(window.__keepTurn)G.last=dT;
    await turn(dT[0],dT[1],dir,false,true);ph("turn");
    /* the cover under the page is the same picture: the page fades into it, and its snapshots are let go before the desert's
       models are uploaded */
    if(dcUp()){G.cv.style.transition="opacity .3s ease";G.cv.style.opacity="0";clearTimeout(tnT);tnT=setTimeout(hideGL,320)}}catch{hideGL()}
  const nx=flat?()=>sleep(40):raf;
  /* without the turn there is nothing over the panel's closing: let it finish first, as before */
  if(toD&&desBusy()){desLoad();await nx();if(!dT&&document.body.classList.contains("col")&&!reduceM())await sleep(460)}
  try{
    /* on a slow GPU the old page's snapshot draws a frame that keeps the screen still for seconds: the scene stops drawing
       (the snapshot draws its own frame) and the pill goes up first, so the click shows as soon as the GPU can show anything.
       The snapshot waits until the frames already on the GPU are done (a scene frame, seconds long early in a session), then
       two page frames: drawn sooner, it would go ahead of the pill on the GPU and hold it off the screen until it is done. The
       pill comes up without its fade: the next frame on the screen may be seconds away, and should show it whole (not for a
       scene made ready beside the last one, which has nothing to prepare: only the 1 s fallback can bring it up) */
    const rdy=(q=>!!(q&&q.warm&&q.warm[y]))(window.__cyPrep&&window.__cyPrep());
    /* the poster turn: the page turns at the click onto the new scene's picture, which stays as a still while the scene is
       made ready under it (a scene kept ready beside this one is shown under the turn already), then fades into it once the
       scene has drawn. Nothing on the way to the first frame waits on the GPU: the old page was taken before the click, the
       poster was decoded ahead (its decode is given a quarter of a second, else the switch takes the path below) */
    const newP=flat||reduce?null:await Promise.race([poster(y),sleep(250).then(()=>null)]);
    if(newP){
      const pre=preOk(3e4)?PRE.p:null;PRE=null;
      const oldS=(pre&&await pre)||await snapLow();ph("snap");
      if(oldS&&showFlat(oldS)){window.__cyTurn=1;
        if(G&&!G.fail&&window.__keepTurn)G.last=[oldS,newP];
        const sty=()=>{window.__style(y);cur=y;ph("style")};
        if(rdy)sty();
        await turn(oldS,newP,dir,false,true);ph("turn");
        if(!rdy)sty();
        {const f=window.__cyPrep&&window.__cyPrep(),d=Math.max(0,1e3-(performance.now()-sw.t0));twT=setTimeout(()=>f&&f.busy?prog(y):pill(1,y),d)}
        {const w=window.__styleWait&&window.__styleWait(y);if(w){swPend=true;try{await watch(w)}finally{swPend=false}}}ph("ready");
        document.title=title(y);document.documentElement.dataset.yard=y;
        /* the scene draws again under the poster; the fade starts once that frame is on the screen (two page frames on; on a
           slow GPU, once it is done there), and the scene holds still while the poster fades where its frames are slow */
        window.__cyTurn=0;try{window.__cyDraw&&window.__cyDraw()}catch{}await raf();await raf();ph("drawn");
        slow=sw.slow=!!(window.__cySlow&&window.__cySlow());if(slow&&window.__cyIdle)await window.__cyIdle(3e3);ph("gpu");
        clearTimeout(twT);if(!desWant)pill(0);
        sw.td=performance.now();ph("live");
        if(slow)window.__cyFade=1;G.cv.style.transition="opacity .45s ease";G.cv.style.opacity="0";await sleep(470);hideGL();
        if(slow){window.__cyFade=0;window.__cyRest&&window.__cyRest()}
        window.__turnP=1;sesCap(y);
        window.__cyHold=0;window.__cyTurn=0;busy=false;sw.t1=performance.now();window.__ready=true;
        if(pending){const p=pending;pending=null;go(...p)}else{netPre();diskPre();poWarm()}
        return}
      hideGL();window.__cyTurn=0}
    if(!flat&&window.__cySlow&&window.__cySlow()){slow=true;window.__cyTurn=1;const p=tp();if(p)p.style.transition="none";rdy||pill(1,y);if(window.__cyIdle)await window.__cyIdle(2e4);await raf().then(raf)}
    const oldS=flat?null:await snap();ph("snap");
    /* from here the turn's overlay covers the scene: app.js stops drawing it (the new page's snapshot draws its own frame),
       so a slow scene frame does not keep the turn off the screen */
    const shown=oldS?showFlat(oldS):false;window.__cyTurn=shown?1:0;
    cover(toD);
    /* the old page can stay up for seconds while the new yard builds and draws (software GL): the pill shows that the switch
       is under way, only once it has taken longer than a second (a yard kept ready beside the last one shows none) */
    await nx();await nx();
    try{window.__style(y)}finally{window.__cyHold=0}cur=y;ph("style");if(toD)unveil();
    if(!toD){const f=window.__cyPrep&&window.__cyPrep();if(f&&f.busy)twT=setTimeout(()=>prog(y),1e3);else if(shown)twT=setTimeout(()=>pill(1,y),1e3)}
    {const w=window.__styleWait&&window.__styleWait(y);if(w){swPend=true;try{await watch(w)}finally{swPend=false}}}ph("ready");
    document.title=title(y);document.documentElement.dataset.yard=y;
    await nx();await nx();
    sw.slow=slow;const newS=shown?await snap():null;ph("snap2");
    /* the copies queue on the GPU behind the new scene's frame (its first: seconds on a slow GPU, shaders compiling), and so
       would every frame of the turn: it starts once that frame is done, the old page staying up meanwhile, or after 2.5 s
       whatever the GPU (software GL can take far longer, and the page would look stuck) */
    if(newS&&window.__cyIdle){const t=performance.now();await window.__cyIdle(2500);window.__cyTW=[t,performance.now()]}ph("idle");
    /* a click on the desert while this switch finishes has already put up its loading pill: leave it */
    clearTimeout(twT);if(!toD&&!desWant)pill(0);{const p=tp();if(p)p.style.transition=""}
    if(G&&!G.fail&&window.__keepTurn)G.last=[oldS,newS];
    await turn(shown?oldS:null,newS,dir,reduce);
    window.__turnP=1;if(slow&&window.__cyRest)window.__cyRest();
  }catch{clearTimeout(twT);hideGL();if(!desWant)pill(0);const p=tp();if(p)p.style.transition=""}
  window.__cyHold=0;window.__cyTurn=0;busy=false;{const s=window.__cySw;s.t1=performance.now();s.tf=s.tf||s.t1}window.__ready=true;
  /* a switch that failed before the new yard was put up leaves the address on the yard still shown */
  if(at===y&&cur!==y){at=cur;try{history.replaceState({cy:cur,i:idx},"",C.url(cur))}catch{}}
  if(pending){const p=pending;pending=null;go(...p)}else{netPre();diskPre()}
}
/* the scripts and model files of the scenes beside this one in the panel (the sea, the desert, the savanna: app.js keeps the
   walled yards beside it built and ready) pulled into the cache while the page is idle, a few at a time and at low priority, so
   a switch to one only parses them */
function netPre(){const cn=navigator.connection||{};if(cn.saveData||/2g/.test(cn.effectiveType||""))return;
  (window.requestIdleCallback||setTimeout)(()=>{if(busy)return;const i=Y.indexOf(cur),mob=/Mobi|iPhone|Android/i.test(navigator.userAgent),q=[];
    for(const y of[Y[i+1],Y[i-1]]){if(!y||netPre[y])continue;netPre[y]=1;
      if(y==="sea"&&C.sea)q.push(C.sea);
      if(y==="desert"){desWarm();const ms=C.ms||{};if(!window.__desPre)for(const k in ms)if(/_mobile$/.test(k)?mob:!(mob&&ms[k+"_mobile"]))q.push("assets/models/"+k+".glb")}
      if(y==="serengeti"){q.push(C.serengeti,...gltfMods());const sm=C.sm||[];if(!window.__serPre)for(const k of sm){if(/_mobile$/.test(k))continue;const f=k+(mob?"_mobile":"");sm.includes(f)&&q.push("assets/models/"+f+".glb")}}}
    let n=0;const run=()=>{while(n<2&&q.length){const f=q.shift();if(!f)continue;n++;fetch(C.root+f,{priority:"low"}).then(r=>r.arrayBuffer()).catch(()=>{}).then(()=>{n--;run()})}};run()},{timeout:4e3})}
/* every model of the desert and the savanna put on the disk ahead by the worker (sw.js, one file at a time) while nobody touches
   the page, so a later switch or visit reads them from there. Asked for only where it costs the visitor nothing: a desktop-class
   line, room on the disk, the page in view and no switch running; on a phone only from the session's second switch on. Any
   input stops it until five seconds have gone by without one, a switch also drops the file in flight, and it waits while the
   scene in view is still loading its own models */
const dpM=/Mobi|iPhone|iPad|Android/i.test(navigator.userAgent),dpEv=["pointerdown","pointerup","wheel","keydown","touchstart","touchend","visibilitychange"];
let dpN=0,dpOn=false,dpEnd=false,dpL=false,dpHeld=false,dpAt=-1e9,dpG=0,dpT=0;try{dpN=+sessionStorage.getItem("cySwN")||0}catch{}
const dpSw=()=>navigator.serviceWorker&&navigator.serviceWorker.controller;
const dpPost=m=>{const c=dpSw();if(c)c.postMessage({t:"mpre",...m})};
const dpLater=ms=>{clearTimeout(dpT);dpT=setTimeout(diskPre,ms)};
const dpOk=()=>{const cn=navigator.connection||{};return!!dpSw()&&!window.__cyNoPre&&!cn.saveData&&(!cn.effectiveType||cn.effectiveType==="4g")&&cn.type!=="cellular"&&
  document.visibilityState==="visible"&&!busy&&!!(navigator.storage&&navigator.storage.estimate)&&!(dpM&&dpN<2)};
function dpIn(e){const k=e.type;if(k==="pointerdown"||k==="touchstart")dpHeld=true;else if(k==="pointerup")dpHeld=false;else if(k==="touchend")dpHeld=e.touches.length>0;
  dpAt=performance.now();dpG++;if(dpOn){dpOn=false;dpPost({on:0})}dpLater(5e3)}
function dpMsg(e){const d=e.data;if(!d||d.t!=="mpre"||!d.done)return;dpEnd=true;dpOn=false;clearTimeout(dpT);
  for(const k of dpEv)removeEventListener(k,dpIn,{capture:true});navigator.serviceWorker.removeEventListener("message",dpMsg)}
function dpGo(){dpN++;try{sessionStorage.setItem("cySwN",dpN)}catch{}dpG++;dpOn=false;dpPost({on:0,abort:1})}
async function diskPre(){if(dpEnd||!dpOk()||dpHeld)return;
  const left=dpAt+5e3-performance.now();if(left>0){dpLater(left);return}
  if(cur==="desert"?desBusy()&&!window.__desErr:cur==="serengeti"&&!window.__serMd&&performance.now()-(window.__cySw?window.__cySw.t0:0)<9e4){dpLater(5e3);return}
  const g=++dpG,s=await navigator.storage.estimate().catch(()=>null);
  if(g!==dpG||dpEnd||!dpOk()||!s||!(s.quota-s.usage>=200*1024*1024))return;
  if(!dpL){dpL=true;for(const k of dpEv)addEventListener(k,dpIn,{capture:true,passive:true});navigator.serviceWorker.addEventListener("message",dpMsg)}
  dpOn=true;dpPost({on:1,mob:dpM})}
window.__go=(y,dir=1)=>go(y,dir,true);
/* the desert is a long cold load: the panel gets out of the way at once so the progress pill and the island show */
document.addEventListener("click",e=>{const b=e.target&&e.target.closest&&e.target.closest("[data-y]");if(!b)return;e.stopImmediatePropagation();e.preventDefault();
  if(b.dataset.y==="desert"&&cur!=="desert"){document.body.classList.add("col");desPre(1);if(desBusy()){desWant=true;desLoad()}}go(b.dataset.y,1,true)},true);
addEventListener("popstate",e=>{const s=e.state;let y=s&&s.cy;if(!y){const m=location.pathname.match(/\/([a-z]+)\/?(?:index\.html)?$/);y=m&&Y.includes(m[1])?m[1]:"def"}const i=s&&typeof s.i=="number"?s.i:0;const dir=i<idx?-1:1;idx=i;at=y;go(y,dir,false)});
addEventListener("keydown",e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight"||e.metaKey||e.ctrlKey||e.altKey)return;const k=Y.indexOf(cur);go(Y[(k+(e.key==="ArrowRight"?1:Y.length-1))%Y.length],e.key==="ArrowRight"?1:-1,true)});

/* ---------- panels on narrow screens: one open at a time ---------- */
function panels(){
  const B=document.body;
  const ls=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  const shut=(c,k)=>{if(!B.classList.contains(c)){B.classList.add(c);ls(k,c==="col"?"1":"0")}};
  $("#sbtn")&&$("#sbtn").addEventListener("click",()=>{narrow()&&shut("col","cyCol")});
  $("#fab")&&$("#fab").addEventListener("click",()=>{narrow()&&shut("snc","cySoundPanel")});
  if(narrow()&&!B.classList.contains("col")&&!B.classList.contains("snc"))shut("snc","cySoundPanel");
  const on=$("#gy .on");on&&on.scrollIntoView&&on.scrollIntoView({block:"nearest",inline:"center"});
  const sync=()=>document.querySelectorAll("#gy [data-y]").forEach(b=>b.setAttribute("aria-current",b.classList.contains("on")?"page":"false"));
  new MutationObserver(sync).observe($("#gy"),{subtree:true,attributes:true,attributeFilter:["class"]});sync();
  const rows=[...document.querySelectorAll(".p .rows .g")],ov=()=>rows.forEach(r=>r.classList.toggle("ov",r.scrollWidth-r.clientWidth-r.scrollLeft>4));
  rows.forEach(r=>r.addEventListener("scroll",ov,{passive:true}));addEventListener("resize",ov);new MutationObserver(ov).observe($("#sub"),{childList:true});ov();
  const wind=$("#wind"),wp=()=>wind&&wind.style.setProperty("--p",(wind.value*100)+"%");wind&&wind.addEventListener("input",wp);wp();
}

/* what is loading, for the watchdog in boot.js: null once nothing is. "work" (the app starting up, a yard being built) is the
   main thread busy, not a stall; what can stall is a script that never runs: the app's, a yard's (sea, desert), or the
   desert's model parsing */
let swPend=false;
window.__cyLoad=()=>{if(swPend)return window.__serBusy||window.__cyPrep&&window.__cyPrep().busy?"work":"sw";if(!ready)return sceneCanvas()?"work":"boot";if(busy)return"work";if(cur!=="desert"||!desBusy())return null;
  const f=window.__desProg;if(f){const s=f();return s.parsed?"parsed":"d"+Math.round(s.p*1e3)}
  const s=desPreProg();return"p"+(s?Math.round(s.p*1e3):0)};

/* ---------- boot ---------- */
(async function wait(){if(!window.__ready){setTimeout(wait,25);return}
  const on=document.querySelector("[data-y].on");if(on&&on.dataset.y!==cur&&window.__style)window.__style(cur);
  {const w=window.__styleWait&&window.__styleWait(cur);if(w){swPend=true;try{await w}finally{swPend=false}}}
  ready=true;window.__cyIdleWarm();setTimeout(netPre,4e3);setTimeout(diskPre,4e3);setTimeout(()=>(window.requestIdleCallback||setTimeout)(poWarm),3e3);setTimeout(()=>sesCap(cur),3e3);
  document.title=title(cur);
  try{const s=history.state||{};history.replaceState({cy:cur,i:typeof s.i=="number"?s.i:0},"",C.canon&&cur===C.cur?C.canon:location.href)}catch{}
  panels();
  if(cur==="desert"){cover(1);window.__cyCheck&&window.__cyCheck();if(desBusy()){desWant=true;desLoad()}}
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    ldLift();
    const idle=window.requestIdleCallback||(f=>setTimeout(f,1200));
    /* the page-curl context is made while nothing else is happening, not inside the first scene switch, and not while the
       desert streams in: a second WebGL context made then can leave the scene canvas black on screen in WebKit */
    const pre=()=>{if(busy||G)return;if(cur==="desert"&&desBusy()){setTimeout(()=>idle(pre,{timeout:8000}),3000);return}try{initGL()}catch{}};
    setTimeout(()=>idle(pre,{timeout:8000}),5000);
    idle(()=>{
      if("serviceWorker" in navigator&&location.protocol==="https:")swReg();
      const cn=navigator.connection;if(cn&&(cn.saveData||/2g/.test(cn.effectiveType||"")))return;
      setTimeout(()=>[...Object.values(C.au||{}),C.sea].forEach(u=>u&&fetch(C.root+u,{priority:"low"}).catch(()=>{})),2500);
    },{timeout:4000});
  }));
})();
})();
