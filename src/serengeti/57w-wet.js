/* ---------------- wet from the waterhole ----------------
   An animal whose hooves stand in the water (or the mud at its edge) is wet up its legs to a line a little above the
   surface, higher if it splashed in at a pace; one that drinks has a wet muzzle (the elephant its trunk's end). Both dry
   over half a minute to a minute, each animal at its own rate, the line sinking as they do. The model skin (56-models.js)
   draws it darker and glossier; these are its values, in world space, set again before each animal's draw. */
const _wv=new V3();
function wetInit(a){return a.wt||(a.wt={leg:0,rel:0,mz:0,dr:rr(30,60),l:new T.V4(0,-1e4,0,1),m:new T.V4(0,-1e4,0,.01)})}
/* a hoof at (x, z) in the water or the mud at its edge (pondD under WET_M): the line from the surface (or the mud) up,
   relative to the ground under the body; on the mud only the hoof and a hand's breadth over it */
const WET_M=.45;
function wetLegs(a,x,z){const w=wetInit(a),g=gS(x,z),d=Math.max(0,POND.wy-g),inW=g<POND.wy+.03,
    rel=Math.max(g,POND.wy)+(inW?.05+(a.v>.4?.08:0):.08)*a.s+d*.5-gS(a.x,a.z);
  w.rel=w.leg>.05?Math.max(w.rel,rel):rel;w.leg=1}
UPD.push(dt=>{const sc=W.matrixWorld.getMaxScaleOnAxis();
  for(const a of AG){const D=a.md;if(!D)continue;const w=wetInit(a),R=D.rig;
    if(R&&R.w>.5){for(const f of R.feet)if(f.on&&pondD(f.L.x,f.L.z)<WET_M)wetLegs(a,f.L.x,f.L.z)}
    else{const fx=Math.sin(a.yaw),fz=Math.cos(a.yaw);for(const k of[.75,-.6]){const x=a.x+fx*a.r*k,z=a.z+fz*a.r*k;if(pondD(x,z)<WET_M)wetLegs(a,x,z)}}
    const tipB=R&&R.tr?R.trTip:D.head;
    if(R&&R.dk>.6&&tipB)w.mz=1;
    if(dt>0){w.leg=Math.max(0,w.leg-dt/w.dr);w.mz=Math.max(0,w.mz-dt/(w.dr*.7));if(w.leg>0)w.rel-=dt*.003*a.s}
    if(w.leg<=0&&w.mz<=0){w.l.x=w.l.z=0;continue}
    _wv.set(a.x,gS(a.x,a.z)+w.rel,a.z).applyMatrix4(W.matrixWorld);
    w.l.set(ss(0,.6,w.leg),_wv.y,ss(0,.6,w.mz),.035*a.s*sc);
    if(tipB&&w.mz>0){if(R.tr)_wv.setFromMatrixPosition(tipB.matrixWorld);else if(D.fit.tip)_wv.copy(D.fit.tip).applyMatrix4(tipB.matrixWorld);else _wv.setFromMatrixPosition(tipB.matrixWorld);
      w.m.set(_wv.x,_wv.y,_wv.z,(R.tr?.5:.13*D.C.len)*a.s*sc)}}});
/* debug: soak animal i (legs to h metres above its ground, and its muzzle) */
QX.wet=(i,h)=>{const a=AG[i],w=wetInit(a);w.leg=w.mz=1;w.rel=h==null?.35*a.s:h};
