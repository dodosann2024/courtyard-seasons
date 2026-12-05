// node tools/glbpack/mirrorleg.mjs <in.glb> <out.glb> --dst a,b,c --src a,b,c --ref left0,right0
// Rebuilds a leg a clip leaves frozen (its chain has no motion while the leg beside it walks) from that leg, mirrored across
// the body's midplane (x = 0; the files face +Z) and shifted in time. The shift is the one the other pair of legs shows in
// the same clip (--ref: the first joint of its +x and its -x leg), so a walk keeps its lateral sequence and a gallop its lead.
// Both chains must hang from the same parent joint. Only clips where --dst is still and --src moves are touched.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
const A=process.argv,[,,inp,out]=A,arg=k=>{const i=A.indexOf(k);return i>0?A[i+1].split(','):null};
const DST=arg('--dst'),SRC=arg('--src'),REF=arg('--ref');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),doc=await io.read(inp),root=doc.getRoot();
const node=n=>{const x=root.listNodes().find(o=>o.getName()===n);if(!x)throw new Error('no joint '+n);return x};
const dst=DST.map(node),src=SRC.map(node),ref=REF.map(node);
if(dst.length!==src.length||dst[0].getParentNode()!==src[0].getParentNode())throw new Error('chains must match and share a parent');
/* quaternions [x,y,z,w] */
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qi=a=>[-a[0],-a[1],-a[2],a[3]],qn=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const slerp=(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];if(d<0){b=b.map(v=>-v);d=-d}
  if(d>.9995)return qn(a.map((v,i)=>v+(b[i]-v)*t));const th=Math.acos(d),s=Math.sin(th);return a.map((v,i)=>(v*Math.sin((1-t)*th)+b[i]*Math.sin(t*th))/s)};
/* the world rotation of a joint at rest (its parents' rest rotations down from the scene) */
const restW=n=>{let q=[0,0,0,1];for(let p=n;p;p=p.getParentNode())q=qm(p.getRotation(),q);return q};
const parW=restW(dst[0].getParentNode());
/* reflection through x = 0 of a rotation given in model axes, applied to one given in the shared parent's rest frame */
const mir=q=>{const m=qm(qm(parW,q),qi(parW)),r=[m[0],-m[1],-m[2],m[3]];return qm(qm(qi(parW),r),parW)};
let fixed=0;
for(const an of root.listAnimations()){
  const ch=n=>an.listChannels().find(c=>c.getTargetNode()===n&&c.getTargetPath()==='rotation');
  const track=n=>{const c=ch(n);if(!c)return null;const s=c.getSampler(),T=s.getInput().getArray(),O=s.getOutput().getArray();
    return{c,s,T,q:i=>[O[i*4],O[i*4+1],O[i*4+2],O[i*4+3]]}};
  const span=t=>{let m=0;for(let i=1;i<t.T.length;i++){const a=t.q(0),b=t.q(i);m=Math.max(m,1-Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]))}return m};
  const S=src.map(track),D=dst.map(track);
  if(S.some(t=>!t)||D.some(t=>!t)||D.some(t=>span(t)>1e-6)||span(S[0])<1e-4)continue;
  const T=S[0].T,dur=T[T.length-1]-T[0],t0=T[0];
  /* sample a looping track at any time */
  const at=(t,tm)=>{tm=t0+((tm-t0)%dur+dur)%dur;let i=0;while(i<t.T.length-2&&t.T[i+1]<tm)i++;const u=(tm-t.T[i])/((t.T[i+1]-t.T[i])||1);return slerp(t.q(i),t.q(i+1),Math.min(1,Math.max(0,u)))};
  /* the other pair's lag: how far the -x hoof's fore-and-aft swing runs ahead of the +x one's (both posed from the scene down) */
  const tip=n=>{while(n.listChildren().length)n=n.listChildren()[0];return n};
  const rot=(n,tm)=>{const t=track(n);return t?at(t,tm):n.getRotation()};
  const zAt=(n,tm)=>{const up=[];for(let p=n;p;p=p.getParentNode())up.unshift(p);let R=[0,0,0,1],P=[0,0,0];
    for(const p of up){const v=p.getTranslation(),q=qm(qm(R,[...v,0]),qi(R));P=[P[0]+q[0],P[1]+q[1],P[2]+q[2]];R=qm(R,rot(p,tm))}return P[2]};
  const H=ref.map(tip),zs=H.map(h=>Array.from({length:48},(_,j)=>zAt(h,t0+dur*j/48)));
  let ph=dur/2,best=-1e9;const mz=zs.map(z=>z.reduce((s,v)=>s+v,0)/z.length);
  for(let k=0;k<96;k++){const f=k/96;let c=0;for(let j=0;j<48;j++)c+=(zs[0][j]-mz[0])*(zs[1][Math.round(j+f*48)%48]-mz[1]);if(c>best){best=c;ph=f*dur}}
  const restS=src.map(n=>n.getRotation()),restD=dst.map(n=>n.getRotation());
  const outs=dst.map(()=>new Float32Array(T.length*4));
  for(let i=0;i<T.length;i++){let ps=[0,0,0,1],pr=[0,0,0,1],pd=[0,0,0,1],pdPrev=[0,0,0,1];
    for(let j=0;j<src.length;j++){
      /* the source joint in the parent's frame now and at rest; the change, mirrored, is put onto the destination's rest */
      ps=qm(ps,at(S[j],T[i]+ph));pr=qm(pr,restS[j]);const dl=mir(qm(ps,qi(pr)));
      pdPrev=pd;let rd=[0,0,0,1];for(let k=0;k<=j;k++)rd=qm(rd,restD[k]);pd=qm(dl,rd);
      const loc=qn(qm(qi(pdPrev),pd));outs[j].set(loc,i*4)}}
  dst.forEach((n,j)=>{const c=D[j].c,sm=doc.createAnimationSampler().setInput(S[0].s.getInput()).setInterpolation('LINEAR')
    .setOutput(doc.createAccessor().setType('VEC4').setArray(outs[j]).setBuffer(root.listBuffers()[0]));an.addSampler(sm);c.setSampler(sm)});
  console.log(an.getName(),'rebuilt',DST.join(','),'from',SRC.join(','),'lag',(ph/dur).toFixed(2));fixed++}
await io.write(out,doc);console.log(fixed,'clip(s) fixed');
