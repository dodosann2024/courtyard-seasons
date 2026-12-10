/* the heavy builds (animal bodies, trees) run one after another, handing the main thread back between them */
const READY=(async()=>{window.__serBusy=1;
  for(const f of BUILD){try{await f()}catch(e){window.__serErr=String(e&&e.stack||e)}_yt=0;await breathe()}
  onSer(root);
  window.__serBusy=0;window.__serReady=true})();
/* the savanna's first drawn frame linked every one of its shaders and uploaded every texture and buffer in one task: seconds
   with the loading screen frozen (tens on software GL), then the whole scene at once. The app has this done first, before it
   draws the savanna: programs made a few objects at a time between page frames, then linked one by one (with
   KHR_parallel_shader_compile the driver links them off the main thread and each is only collected once done), then the
   textures uploaded, then the buffers. Made for the scene as it is shown (its lights, fog, the composer's target), so the
   frame reuses them */
const tick=()=>Promise.race([nextFrame(),new Promise(r=>setTimeout(r,50))]);
const SHSIDE=[1,0,2];
window.__serWarm=async on=>{if(!Cn||!on())return;window.__serBusy=1;
  try{show(true);
    const rt=Ta&&Ta.readBuffer||null,P=Cn.properties,mats=new Set(),progs=new Set(),tex=new Set(),seen=new Set(),objs=[];
    /* the savanna (hidden parts too) and what else the view draws (the app's sky); the shadow pass's own materials as it
       will set them up (no fog in it); and the composer's passes, each drawn alone (no lights) into a target or the screen */
    const dk=new Set(),put=o=>{if(!o.material||seen.has(o))return;seen.add(o);objs.push([o,0]);const m=o.material;
      if(!o.castShadow||Array.isArray(m))return;let c=o.customDepthMaterial;
      if(!c){if(!T.MDM)return;const k=[m.side,m.shadowSide,!!m.map,!!m.alphaMap,m.alphaTest>0,o.isInstancedMesh,!!o.isSkinnedMesh,!!o.geometry.morphAttributes.position].join();
        if(dk.has(k))return;dk.add(k);c=new T.MDM({depthPacking:3201})}
      c.side=m.shadowSide!=null?m.shadowSide:SHSIDE[m.side];c.alphaMap=m.alphaMap;c.alphaTest=m.alphaTest;c.map=m.map;
      const q=Object.create(o);q.material=c;q.children=[];objs.push([q,1])};
    root.traverse(put);Jt.traverseVisible(o=>{if(o.layers.test(De.layers))put(o)});
    for(const[q,sc]of window.__cyPassMats?window.__cyPassMats([gradeM]):[])objs.push([q,sc?2:3]);
    const slice=async(n,f)=>{for(let i=0;i<n;){if(!on())return false;const t=performance.now(),prt=Cn.getRenderTarget(),fg=Jt.fog;Cn.setRenderTarget(rt);
      try{for(;i<n&&performance.now()-t<10;i++)f(i)}finally{Jt.fog=fg;Cn.setRenderTarget(prt)}await tick()}return on()};
    const fog=Jt.fog;
    if(!await slice(objs.length,i=>{const[o,d]=objs[i];Jt.fog=d?null:fog;if(d===2)Cn.setRenderTarget(null);
      for(const m of Cn.compile(o,De,d>1?o:Jt))mats.add(m);if(d===2)Cn.setRenderTarget(rt)}))return;
    for(const m of mats){const p=P.get(m);if(p.programs)for(const g of p.programs.values())progs.add(g);else if(p.currentProgram)progs.add(p.currentProgram)}
    const L=[...progs],t0=performance.now();
    while(L.length){if(!on())return;const t=performance.now(),late=!PAR||t-t0>(MOB?9000:6000);
      for(let i=0;i<L.length&&performance.now()-t<10;)if(late||L[i].isReady()){L[i].getUniforms();L.splice(i,1)}else i++;
      await tick()}
    const add=v=>{if(v&&v.isTexture&&!v.isRenderTargetTexture&&v.version>0&&v.image&&v.image.complete!==false)tex.add(v)};
    for(const m of mats){for(const k in m)add(m[k]);if(m.uniforms)for(const k in m.uniforms)add(m.uniforms[k]&&m.uniforms[k].value)}
    const tl=[...tex];if(!await slice(tl.length,i=>Cn.initTexture(tl[i])))return;
    /* the buffers come with a first draw: draws into a target of one pixel like the composer's (programs do not depend on its
       size or samples), the savanna's meshes some 60k vertices at a time (the rest hidden for it), then all of it with its shadows */
    if(!rt)return;const r=rt.clone();r.samples=0;r.setSize(1,1);
    const px=sh=>{const prt=Cn.getRenderTarget(),au=Cn.shadowMap.autoUpdate;Cn.shadowMap.autoUpdate=false;Cn.shadowMap.needsUpdate=sh;
      try{Cn.setRenderTarget(r);Cn.render(Jt,De)}finally{Cn.setRenderTarget(prt);Cn.shadowMap.autoUpdate=au;Cn.shadowMap.needsUpdate=false}};
    try{
    const ms=[];root.traverse(o=>{if(o.geometry&&o.visible)ms.push(o)});
    for(let i=0;i<ms.length;){if(!on())return;const t=performance.now(),j=i;
      for(;i<ms.length&&performance.now()-t<12;){let e=i,nv=0;for(;e<ms.length&&(e===i||nv<6e4);e++){const g=ms[e].geometry,a=g.attributes.position;nv+=a?a.count:0}
        const vis=ms.map(o=>o.visible);for(const o of ms)o.visible=false;for(let k=i;k<e;k++)ms[k].visible=vis[k];
        try{px(false)}finally{ms.forEach((o,k)=>o.visible=vis[k])}i=e}
      if(i>j)await tick()}
    if(!on())return;px(true)}finally{r.dispose()}
    /* the app paces its frames on the GPU (a frame over a second there holds the next ones back for three times as long): the
       first one is drawn once all this is done there */
    if(window.__cyFence)await window.__cyFence(2e4)}
  finally{window.__serBusy=0}};
const QA={Ta,Cn,De,Ce,Ct,pi,st,WX,LK,LIT,W,S,YAW,gH,pondD,POND,toW,root,skyU,SEA,GRASS,
  /* a season through the site's own control, eased in at once */
  season:i=>{window.__set&&window.__set({season:i});SEA.set=false},
  lookAt(px,py,pz,tx,ty,tz){De.position.copy(toW(px,py,pz));const t=toW(tx,ty,tz);if(Ce){Ce.minDistance=.02;Ce.target.copy(t);Ce.update()}De.lookAt(t)},
  eye(){const p=W.worldToLocal(De.position.clone());return{x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2)}},
  tod(p){st.tod=p||null;const ph=phaseNow();for(const k in LK)LK[k]=k===ph?1:0;applyLighting(0)},
  hour(h){st.hour=h==null?null:h;applyLighting(0)},
  freeze(on){st.lock=!!on},
  step(n,dt){for(let i=0;i<(n||1);i++)step(dt||1/30)},
  count(){let m=0,v=0;root.traverse(o=>{if(o.isMesh||o.isPoints){m++;const g=o.geometry;v+=(g.attributes.position?g.attributes.position.count:0)*(o.isInstancedMesh?o.count:1)}});return{meshes:m,verts:v}}};
Object.assign(QA,QX);
if(X.dbg)window.__serQA=()=>QA;
return READY}
})();
