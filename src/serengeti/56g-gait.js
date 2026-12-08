/* ---------------- animals VII: the body language round the clips ----------------
   The clips walk, run and stand on the spot, the same loop for every animal of a species. Round them, for each model nearer
   than its far level: standing, the weight shifts slowly from leg to leg (the body rolls and sways a little over feet the
   planting pass keeps on the ground), the head looks about, now and then tosses, and turns toward a lion it is wary of;
   walking, the body leans into a turn and the head leads it, the neck taking the bend. Each animal idles at its own pace,
   so a herd standing together does not breathe in step. Bones are bent after the mixer and the feet, and put back with them. */
const _gq=new Q4(),_gp=new Q4(),_gw=new Q4(),_gA=new V3(),_gU=new V3(0,1,0);
function gaitInit(a,D){return D.gt||(D.gt={look:0,lt:rr(1,4),tgt:0,toss:0,tt:rr(6,16),roll:0,sw:rnd()*TAU,lead:0,f:rr(.75,1.25)})}
/* before the feet: the body's lean (into a turn) and its weight shift (standing), so the planted feet stay where they are */
function mdGaitBody(a,D,dt){const g=gaitInit(a,D),idle=D.r.cur==="idle"&&!a.path&&a.v<.12*a.s;
  g.sw+=dt*(.35+.15*g.f);const ws=idle?Math.sin(g.sw)*.022+Math.sin(g.sw*.37+1.3)*.012:0;
  const bank=-cl(a.w*a.v*.07,-.11,.11);g.roll+=(bank+ws-g.roll)*Math.min(1,dt*3);
  D.G.rotation.z+=g.roll;if(idle){const sx=Math.sin(g.sw)*.012*D.C.len*a.s;D.G.position.x+=Math.cos(a.yaw)*sx;D.G.position.z-=Math.sin(a.yaw)*sx}}
/* after the feet: the neck turned about the vertical through each of its joints, a share of the angle per bone, and the toss
   as a nod about the body's own side axis */
function mdGaitHead(a,D,dt){const g=gaitInit(a,D),R=D.rig;if(!R||!R.nk||R.dk>.02||D.lv>1)return;
  const A=a.act,k=A&&A.k,cur=D.r.cur,idle=cur==="idle"&&!a.path,walk=cur==="walk"||cur==="gwalk"||cur==="run"||D.lc&&D.lc.w>.5;
  if(cur==="lie"||cur==="sit"&&!(k==="alert")||cur==="graze"||cur==="browse"||cur==="roar"||D.via){g.look+=(0-g.look)*Math.min(1,dt*3);g.lead=0;g.toss=0}
  else{
    if(idle&&(g.lt-=dt)<0){g.lt=rr(2.5,7)/g.f;g.tgt=rnd()<.3?0:rr(-.75,.75)}
    if(walk)g.tgt=0;
    /* wary of a lion: the head turned toward it, as far as the neck goes */
    if(k==="alert"&&A.from){const d=wrapA(Math.atan2(A.from.x-a.x,A.from.z-a.z)-a.yaw);g.tgt=cl(d,-1.1,1.1)}
    g.look+=(g.tgt-g.look)*Math.min(1,dt*(k==="alert"?2.4:1.1));
    g.lead+=(cl(a.w*.45,-.5,.5)*(walk?1:0)-g.lead)*Math.min(1,dt*3);
    if(idle&&(g.tt-=dt)<0){g.tt=rr(7,18);g.toss=1}g.toss=Math.max(0,g.toss-dt*1.4)}
  const yaw=g.look+g.lead,nod=g.toss>0?Math.sin((1-g.toss)*Math.PI*2)*.16*g.toss:0;if(Math.abs(yaw)<1e-3&&!nod)return;
  const ch=R.nk,n=ch.length;_gA.set(Math.cos(a.yaw),0,-Math.sin(a.yaw)).transformDirection(W.matrixWorld);_gU.set(0,1,0).transformDirection(W.matrixWorld);
  for(let i=0;i<n;i++){const b=ch[i],sh=(i+1)/(n*(n+1)/2);
    _gq.setFromAxisAngle(_gU,yaw*sh);if(nod&&i>=n-2)_gq.multiply(_gw.setFromAxisAngle(_gA,nod*.5));
    b.parent.updateMatrixWorld(true);_kwq(b.parent,_gp);_kwq(b,_gw);_kSave(R,b);
    b.quaternion.copy(_gp.invert()).multiply(_gq.multiply(_gw));b.updateMatrixWorld(true)}}
