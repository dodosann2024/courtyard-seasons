/* the heavy builds (animal bodies, trees) run one after another, handing the main thread back between them */
const READY=(async()=>{window.__serBusy=1;
  for(const f of BUILD){try{await f()}catch(e){window.__serErr=String(e&&e.stack||e)}_yt=0;await breathe()}
  onSer(root);
  window.__serBusy=0;window.__serReady=true})();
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
