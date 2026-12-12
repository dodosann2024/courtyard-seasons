// node tools/glbpack/serfar.mjs <in.glb> <out.glb> [--check]  -- the far levels of a packed savanna animal (serengeti.mjs, ktx.mjs, serlodm.mjs)
// At the overview an animal is 30-60 px and drawn from LODM or LOD2. Simplified for position error alone, those levels let
// the thin parts go first (horn tips, ears, the lower legs, the tail: little area, so little error) and keep only the smooth
// shading of their few triangles, so the herd read as smooth dark blobs. Each level is rebuilt here from LOD0:
// - weighted simplification: every vertex carries its normal as an attribute, scaled up where the body is thin (its shape
//   diameter, a ray cast inward, is small), so a horn, an ear or a leg costs more to collapse than the flank. A few balances
//   of the two are tried and the level keeps whichever outline (the bind pose drawn side, front and top at 64 px) is nearest
//   LOD0's, the level it had included;
// - a normal map per level, baked from LOD0 through the shared uv layout: LOD0's shaded normal (its vertex normal and its own
//   normal map) re-expressed in the far level's own tangent frame, the frame three.js derives from screen derivatives, so
//   the far level is lit as LOD0 would be. LODM's map is half LOD0's side, LOD2's a quarter;
// - every far triangle on one uv island (rechart, below), so none draws a stretch of the atlas across the body.
// LOD0, LOD1 and PROXY are written back unchanged.
// --check reports the outlines only. Triangle counts stay within 5% of the level's own. Needs ktx and toktx (KTX-Software 4.x).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {prune,compactPrimitive} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
const [,,inp,out]=process.argv,CHECK=process.argv.includes('--check');
await MeshoptEncoder.ready;await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(inp),root=doc.getRoot();
const node=n=>root.listNodes().find(x=>x.getName()===n),prim=n=>{const x=node(n);return x&&x.getMesh().listPrimitives()[0]};
const f32=a=>{const n=a.getCount(),k=a.getElementSize(),o=new Float32Array(n*k),e=[];for(let i=0;i<n;i++){a.getElement(i,e);for(let j=0;j<k;j++)o[i*k+j]=e[j]}return o};
const geo=p=>({P:f32(p.getAttribute('POSITION')),N:f32(p.getAttribute('NORMAL')),U:f32(p.getAttribute('TEXCOORD_0')),I:Uint32Array.from(p.getIndices().getArray())});
const tris=p=>p.getIndices().getCount()/3;

/* ---------- silhouettes: the bind pose drawn into a small mask from three sides ---------- */
const VIEWS=[[2,1],[0,1],[0,2]],SIL=64;
function bbox(P){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<P.length;i+=3)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],P[i+k]);hi[k]=Math.max(hi[k],P[i+k])}return{lo,hi}}
function mask(g,B,[a,b]){const s=SIL/Math.max(B.hi[a]-B.lo[a],B.hi[b]-B.lo[b]),W=Math.ceil((B.hi[a]-B.lo[a])*s)+2,H=Math.ceil((B.hi[b]-B.lo[b])*s)+2,m=new Uint8Array(W*H),{P,I}=g;
  for(let t=0;t<I.length;t+=3){const q=[0,1,2].map(k=>[(P[I[t+k]*3+a]-B.lo[a])*s+1,(P[I[t+k]*3+b]-B.lo[b])*s+1]);
    const e=(p,r,x,y)=>(r[0]-p[0])*(y-p[1])-(r[1]-p[1])*(x-p[0]),ar=e(q[0],q[1],q[2][0],q[2][1]);if(Math.abs(ar)<1e-12)continue;
    const x0=Math.max(0,Math.floor(Math.min(q[0][0],q[1][0],q[2][0]))),x1=Math.min(W-1,Math.ceil(Math.max(q[0][0],q[1][0],q[2][0]))),
      y0=Math.max(0,Math.floor(Math.min(q[0][1],q[1][1],q[2][1]))),y1=Math.min(H-1,Math.ceil(Math.max(q[0][1],q[1][1],q[2][1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5;if(e(q[1],q[2],px,py)/ar>=0&&e(q[2],q[0],px,py)/ar>=0&&e(q[0],q[1],px,py)/ar>=0)m[y*W+x]=1}}
  return m}
function silScore(g0,g){const B=bbox(g0.P);return VIEWS.map(v=>{const a=mask(g0,B,v),b=mask(g,B,v);let i=0,u=0,lost=0,n=0;
  for(let k=0;k<a.length;k++){i+=a[k]&b[k];u+=a[k]|b[k];n+=a[k];lost+=a[k]&&!b[k]?1:0}return{iou:+(i/u).toFixed(3),lost:+(lost/n).toFixed(3)}})}

const g0=geo(prim('LOD0'));
const report=(tag,lv)=>{const p=prim(lv);if(!p)return;console.log(tag,lv,tris(p),JSON.stringify(silScore(g0,{...geo(p)})))};
for(const lv of['LOD1','LODM','LOD2'])report('before',lv);
if(CHECK)process.exit(0);

/* ---------- thinness: how far a ray cast inward from each vertex travels before it leaves the body ---------- */
function shapeDiameter(g,H){const{P,N,I}=g,nt=I.length/3,G=48,B=bbox(P),cs=Math.max(...[0,1,2].map(k=>B.hi[k]-B.lo[k]))/G+1e-9,cell=new Map();
  const key=(x,y,z)=>(x*G*2+y)*G*2+z;
  for(let t=0;t<nt;t++){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let k=0;k<3;k++)for(let c=0;c<3;c++){const v=P[I[t*3+k]*3+c];lo[c]=Math.min(lo[c],v);hi[c]=Math.max(hi[c],v)}
    const a=lo.map((v,c)=>Math.floor((v-B.lo[c])/cs)),b=hi.map((v,c)=>Math.floor((v-B.lo[c])/cs));
    for(let x=a[0];x<=b[0];x++)for(let y=a[1];y<=b[1];y++)for(let z=a[2];z<=b[2];z++){const k=key(x,y,z);let l=cell.get(k);if(!l)cell.set(k,l=[]);l.push(t)}}
  const nv=P.length/3,D=new Float32Array(nv),seen=new Int32Array(nt).fill(-1);
  for(let v=0;v<nv;v++){const o=[P[v*3],P[v*3+1],P[v*3+2]],d=[-N[v*3],-N[v*3+1],-N[v*3+2]],e=H*1e-4;let best=H;
    /* march the grid along the ray, testing each cell's triangles (Möller-Trumbore), until a hit is nearer than the next cell */
    for(let s=0;s*cs*.5<best&&s<G*4;s++){const px=o[0]+d[0]*s*cs*.5,py=o[1]+d[1]*s*cs*.5,pz=o[2]+d[2]*s*cs*.5;
      const l=cell.get(key(Math.floor((px-B.lo[0])/cs),Math.floor((py-B.lo[1])/cs),Math.floor((pz-B.lo[2])/cs)));if(!l)continue;
      for(const t of l){if(seen[t]===v)continue;seen[t]=v;const i0=I[t*3]*3,i1=I[t*3+1]*3,i2=I[t*3+2]*3;
        const e1=[P[i1]-P[i0],P[i1+1]-P[i0+1],P[i1+2]-P[i0+2]],e2=[P[i2]-P[i0],P[i2+1]-P[i0+1],P[i2+2]-P[i0+2]];
        const p=[d[1]*e2[2]-d[2]*e2[1],d[2]*e2[0]-d[0]*e2[2],d[0]*e2[1]-d[1]*e2[0]],det=e1[0]*p[0]+e1[1]*p[1]+e1[2]*p[2];if(Math.abs(det)<1e-14)continue;
        const tv=[o[0]-P[i0],o[1]-P[i0+1],o[2]-P[i0+2]],u=(tv[0]*p[0]+tv[1]*p[1]+tv[2]*p[2])/det;if(u<0||u>1)continue;
        const q=[tv[1]*e1[2]-tv[2]*e1[1],tv[2]*e1[0]-tv[0]*e1[2],tv[0]*e1[1]-tv[1]*e1[0]],w=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])/det;if(w<0||u+w>1)continue;
        const h=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])/det;if(h>e&&h<best)best=h}}
    D[v]=best}
  return D}
const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

/* ---------- the weighted simplification ---------- */
const B0=bbox(g0.P),H0=Math.max(...[0,1,2].map(k=>B0.hi[k]-B0.lo[k])),SD=shapeDiameter(g0,H0);
const silLoss=sc=>sc.reduce((s,v)=>s+v.lost+(1-v.iou),0)/sc.length;
function simplify(n,KT,WN){const A=new Float32Array(g0.N.length);
  for(let v=0;v<SD.length;v++){const w=1+KT*(1-ss(.025*H0,.12*H0,SD[v]));for(let k=0;k<3;k++)A[v*3+k]=g0.N[v*3+k]*w}
  let best=null;for(const fl of[[],['Permissive']])for(const err of[.003,.006,.012,.025,.05,.1,.2]){
    const[ix]=MeshoptSimplifier.simplifyWithAttributes(g0.I,g0.P,3,A,3,[WN,WN,WN],null,n*3,err,fl);
    best=ix;if(ix.length/3<=n*1.05)return ix}
  return best}
/* per level: a few balances of shading against thinness, and the level as it was; the one whose outline is nearest LOD0's */
const NEW={};
for(const lv of['LODM','LOD2']){const p=prim(lv);if(!p)continue;const n=tris(p);let pick={loss:silLoss(silScore(g0,geo(p))),ix:null,tag:'kept'};
  for(const WN of[.02,.08,.25])for(const KT of[0,4,12]){const ix=simplify(n,KT,WN);if(ix.length/3>n*1.05)continue;
    const loss=silLoss(silScore(g0,{P:g0.P,I:ix}));if(loss<pick.loss)pick={loss,ix,tag:`wn ${WN} kt ${KT}`}}
  NEW[lv]=pick;console.log('after ',lv,pick.ix?pick.ix.length/3:n,pick.tag,pick.loss.toFixed(4),pick.ix?JSON.stringify(silScore(g0,{P:g0.P,I:pick.ix})):'')}

/* ---------- one uv island per triangle ----------
   A Tripo body's atlas is hundreds of small islands (on the buffalo seven vertices in ten sit on a seam), so a level held to
   its seams stops at some 5000 triangles, and the permissive collapses that reach the target leave a third of the far
   triangles spanning islands: each draws a smear of the atlas, islands and gutters, across the body (the buffalo's back a
   shattered patchwork from above). Each such triangle is put back on one island: per corner, that island's own copy of the
   vertex (a seam vertex has one on each side), or else the island's uv carried on past its edge from the island triangle
   nearest the corner (the gutters around it are filled from the island's own texels, serengeti.mjs); of the islands of its
   three corners, the one whose colour across the triangle is nearest LOD0's own there (the least stretched breaking a tie: the
   least stretched alone put a buffalo's whole face on its pale horn boss). The corners that change uv become new vertices. */
const N0=g0.P.length/3,ISL=new Int32Array(N0).fill(-1);
{const par=Int32Array.from({length:N0},(_,i)=>i),fd=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x};
  for(let t=0;t<g0.I.length;t+=3){const a=fd(g0.I[t]);par[fd(g0.I[t+1])]=a;par[fd(g0.I[t+2])]=a}for(let i=0;i<N0;i++)ISL[i]=fd(i)}
const pk=i=>`${g0.P[i*3].toFixed(5)},${g0.P[i*3+1].toFixed(5)},${g0.P[i*3+2].toFixed(5)}`,DUP=new Map();for(let i=0;i<N0;i++){const k=pk(i);(DUP.get(k)||DUP.set(k,[]).get(k)).push(i)}
const TG=(()=>{const G=40,cs=H0/G+1e-9,m=new Map(),k=(x,y,z)=>`${x},${y},${z}`;
  for(let t=0;t<g0.I.length/3;t++){const c=[0,1,2].map(d=>(g0.P[g0.I[t*3]*3+d]+g0.P[g0.I[t*3+1]*3+d]+g0.P[g0.I[t*3+2]*3+d])/3);const q=k(...c.map((v,d)=>Math.floor((v-B0.lo[d])/cs)));(m.get(q)||m.set(q,[]).get(q)).push(t)}
  return{near(p,isl){let best=-1,bd=1e9;const c=p.map((v,d)=>Math.floor((v-B0.lo[d])/cs));
    for(let r=0;r<6&&best<0;r++)for(let x=c[0]-r;x<=c[0]+r;x++)for(let y=c[1]-r;y<=c[1]+r;y++)for(let z=c[2]-r;z<=c[2]+r;z++){
      if(Math.max(Math.abs(x-c[0]),Math.abs(y-c[1]),Math.abs(z-c[2]))!==r)continue;const l=m.get(k(x,y,z));if(!l)continue;
      for(const t of l){if(isl>=0&&ISL[g0.I[t*3]]!==isl)continue;let d=0;for(const j of[0,1,2]){const v=g0.I[t*3+j];d+=Math.hypot(g0.P[v*3]-p[0],g0.P[v*3+1]-p[1],g0.P[v*3+2]-p[2])}if(d<bd){bd=d;best=t}}}
    return best}}})();
/* the uv of point p carried on from triangle t's own affine map (p dropped onto its plane, barycentrics not clamped) */
function uvFrom(t,p){const[a,b,c]=[0,1,2].map(j=>g0.I[t*3+j]),A=[0,1,2].map(d=>g0.P[a*3+d]),e1=[0,1,2].map(d=>g0.P[b*3+d]-A[d]),e2=[0,1,2].map(d=>g0.P[c*3+d]-A[d]),q=p.map((v,d)=>v-A[d]);
  const g11=dot(e1,e1),g12=dot(e1,e2),g22=dot(e2,e2),det=g11*g22-g12*g12||1e-20,q1=dot(q,e1),q2=dot(q,e2),v=(q1*g22-q2*g12)/det,w=(q2*g11-q1*g12)/det;
  return[0,1].map(s=>g0.U[a*2+s]+(g0.U[b*2+s]-g0.U[a*2+s])*v+(g0.U[c*2+s]-g0.U[a*2+s])*w)}
const pos=i=>[g0.P[i*3],g0.P[i*3+1],g0.P[i*3+2]];
function stretch(cs){let pl=0,ul=0;for(let k=0;k<3;k++){const a=cs[k],b=cs[(k+1)%3];pl+=Math.hypot(...[0,1,2].map(d=>a.p[d]-b.p[d]));ul+=Math.hypot(a.uv[0]-b.uv[0],a.uv[1]-b.uv[1])}return ul/(pl||1e-9)}
/* the base colour, at the size a far level samples it, and LOD0's own colour nearest a point on the body */
let CT=null,CW=0,CH=0;
async function loadCol(tmp){const t=root.listMaterials().length&&prim('LOD0').getMaterial().getBaseColorTexture();fs.writeFileSync(path.join(tmp,'c.ktx2'),t.getImage());
  execFileSync('ktx',['extract','--transcode','rgba8',path.join(tmp,'c.ktx2'),path.join(tmp,'c.png')],{stdio:'pipe'});
  const m=await sharp(path.join(tmp,'c.png')).metadata();CW=Math.max(64,m.width>>3);CH=Math.max(64,m.height>>3);
  CT=await sharp(path.join(tmp,'c.png')).resize(CW,CH,{kernel:'cubic'}).removeAlpha().raw().toBuffer()}
const col=uv=>{const x=Math.min(CW-1,Math.max(0,Math.floor(uv[0]*CW))),y=Math.min(CH-1,Math.max(0,Math.floor(uv[1]*CH))),i=(y*CW+x)*3;return[CT[i],CT[i+1],CT[i+2]]};
function trueCol(p){const t=TG.near(p,-1);if(t<0)return[0,0,0];const[a,b,c]=[0,1,2].map(j=>g0.I[t*3+j]);
  const uv=uvFrom(t,p),l=[g0.U.slice(a*2,a*2+2),g0.U.slice(b*2,b*2+2),g0.U.slice(c*2,c*2+2)];
  /* held inside triangle t: past its edge the uv may run into another island */
  const lo=[0,1].map(k=>Math.min(l[0][k],l[1][k],l[2][k])),hi=[0,1].map(k=>Math.max(l[0][k],l[1][k],l[2][k]));return col(uv.map((u,k)=>Math.min(hi[k],Math.max(lo[k],u))))}
/* how far, per channel on 0-255, a triangle's colour as drawn is from LOD0's at the same points, summed over SAMP */
function cerr(cs){let e=0;for(const w of SAMP){const q=[0,1,2].map(d=>w[0]*cs[0].p[d]+w[1]*cs[1].p[d]+w[2]*cs[2].p[d]),c=col([0,1].map(k=>w[0]*cs[0].uv[k]+w[1]*cs[1].uv[k]+w[2]*cs[2].uv[k])),r=trueCol(q);
  e+=Math.abs(c[0]-r[0])+Math.abs(c[1]-r[1])+Math.abs(c[2]-r[2])}return e}
const SAMP=[[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5],[.7,.15,.15],[.15,.7,.15],[.15,.15,.7]];
/* ix: a level's triangles as LOD0 vertices. Returns its triangles over LOD0's vertices and new ones (base vertex, uv) */
function rechart(ix){const out=new Uint32Array(ix.length),xtra=[],xk=new Map();let moved=0,ce=0;
  for(let t=0;t<ix.length;t+=3){const v=[ix[t],ix[t+1],ix[t+2]],il=v.map(i=>ISL[i]);
    if(il[0]===il[1]&&il[1]===il[2]){out.set(v,t);ce+=cerr(v.map(i=>({p:pos(i),uv:[g0.U[i*2],g0.U[i*2+1]]})));continue}
    let best=null;for(const I of new Set(il)){const cs=v.map(i=>{if(ISL[i]===I)return{i,p:pos(i),uv:[g0.U[i*2],g0.U[i*2+1]]};
        const d=DUP.get(pk(i)).find(j=>ISL[j]===I);if(d!=null)return{i:d,p:pos(d),uv:[g0.U[d*2],g0.U[d*2+1]]};
        const nt=TG.near(pos(i),I);return{i,p:pos(i),uv:nt<0?[g0.U[i*2],g0.U[i*2+1]]:uvFrom(nt,pos(i)),x:1}});
      const e=cerr(cs),s=e+1e-3*stretch(cs);if(!best||s<best.s)best={s,e,cs}}
    ce+=best.e;
    moved++;best.cs.forEach((c,k)=>{if(!c.x){out[t+k]=c.i;return}const key=`${c.i},${c.uv[0].toFixed(5)},${c.uv[1].toFixed(5)}`;let id=xk.get(key);
      if(id==null){id=N0+xtra.length;xtra.push({i:c.i,uv:c.uv.map(u=>Math.min(1,Math.max(0,u)))});xk.set(key,id)}out[t+k]=id})}
  return{ix:out,xtra,moved,ce:ce/(ix.length/3)/SAMP.length/3}}
/* a kept level's own vertices as LOD0's (the same position, the nearest uv among its copies); null for one built from other
   vertices (serlodm's, from LOD1), which is left as it is */
function toLod0(p){const g=geo(p),o=new Uint32Array(g.I.length);
  for(let n=0;n<g.I.length;n++){const i=g.I[n],l=DUP.get(`${g.P[i*3].toFixed(5)},${g.P[i*3+1].toFixed(5)},${g.P[i*3+2].toFixed(5)}`);if(!l)return null;
    let b=l[0],bd=1e9;for(const j of l){const d=Math.hypot(g0.U[j*2]-g.U[i*2],g0.U[j*2+1]-g.U[i*2+1]);if(d<bd){bd=d;b=j}}o[n]=b}
  return o}

/* ---------- normal bake, in uv space ---------- */
/* three.js (no tangents) shades a normal map in the cotangent frame: T along the surface gradient of u, B along that of v, both
   taken perpendicular to the interpolated normal and scaled together so the longer is 1; GLTFLoader flips the map's y */
function frames(g){const{P,U,I}=g,nt=I.length/3,F=new Float32Array(nt*6);
  for(let t=0;t<nt;t++){const a=I[t*3],b=I[t*3+1],c=I[t*3+2],e1=[0,1,2].map(k=>P[b*3+k]-P[a*3+k]),e2=[0,1,2].map(k=>P[c*3+k]-P[a*3+k]);
    const g11=dot(e1,e1),g12=dot(e1,e2),g22=dot(e2,e2),det=g11*g22-g12*g12;if(Math.abs(det)<1e-20)continue;
    for(let s=0;s<2;s++){const d1=U[b*2+s]-U[a*2+s],d2=U[c*2+s]-U[a*2+s],x=(d1*g22-d2*g12)/det,y=(d2*g11-d1*g12)/det;
      for(let k=0;k<3;k++)F[t*6+s*3+k]=x*e1[k]+y*e2[k]}}
  return F}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
function basis(F,t,N){const T=[F[t*6],F[t*6+1],F[t*6+2]],B=[F[t*6+3],F[t*6+4],F[t*6+5]],tn=dot(T,N),bn=dot(B,N);
  for(let k=0;k<3;k++){T[k]-=N[k]*tn;B[k]-=N[k]*bn}const m=Math.sqrt(Math.max(dot(T,T),dot(B,B)))||1;return[T.map(v=>v/m),B.map(v=>v/m)]}
/* every texel centre a triangle covers (uv 0,0 is the top-left texel: glTF does not flip), with the interpolated normal */
function raster(g,W,H,cb){const{N,U,I}=g;
  for(let t=0;t<I.length/3;t++){const q=[0,1,2].map(k=>[U[I[t*3+k]*2]*W,U[I[t*3+k]*2+1]*H]);
    const e=(p,r,x,y)=>(r[0]-p[0])*(y-p[1])-(r[1]-p[1])*(x-p[0]),ar=e(q[0],q[1],q[2][0],q[2][1]);if(Math.abs(ar)<1e-12)continue;
    const x0=Math.max(0,Math.floor(Math.min(q[0][0],q[1][0],q[2][0]))),x1=Math.min(W-1,Math.ceil(Math.max(q[0][0],q[1][0],q[2][0]))),
      y0=Math.max(0,Math.floor(Math.min(q[0][1],q[1][1],q[2][1]))),y1=Math.min(H-1,Math.ceil(Math.max(q[0][1],q[1][1],q[2][1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5,w0=e(q[1],q[2],px,py)/ar,w1=e(q[2],q[0],px,py)/ar,w2=1-w0-w1;
      if(w0<-1e-6||w1<-1e-6||w2<-1e-6)continue;
      const n=nrm([0,1,2].map(k=>w0*N[I[t*3]*3+k]+w1*N[I[t*3+1]*3+k]+w2*N[I[t*3+2]*3+k]));cb(y*W+x,t,n)}}}
/* grow covered texels into their empty neighbours, so a texel just outside a chart (and the mips) still reads the chart */
function dilate(V,M,W,H,n){for(let it=0;it<n;it++){const add=[];
  for(let i=0;i<W*H;i++){if(M[i])continue;const x=i%W,y=(i/W)|0,s=[0,0,0];let c=0;
    for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X;if(M[j]){for(let k=0;k<3;k++)s[k]+=V[j*3+k];c++}}
    if(c)add.push([i,nrm(s)])}
  for(const[i,v]of add){V.set(v,i*3);M[i]=1}}}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'serfar-'));
const mat0=prim('LOD0').getMaterial(),ntex=mat0.getNormalTexture(),NS=mat0.getNormalScale();
fs.writeFileSync(path.join(tmp,'n.ktx2'),ntex.getImage());
execFileSync('ktx',['extract','--transcode','rgba8',path.join(tmp,'n.ktx2'),path.join(tmp,'n.png')],{stdio:'pipe'});
const {data:NT,info:NI}=await sharp(path.join(tmp,'n.png')).raw().toBuffer({resolveWithObject:true}),W0=NI.width,H0t=NI.height;
/* LOD0's shaded normal per texel of its own map */
const F0=frames(g0),SH=new Float32Array(W0*H0t*3),SM=new Uint8Array(W0*H0t);
raster(g0,W0,H0t,(i,t,n)=>{const[T,B]=basis(F0,t,n),m=[0,1,2].map(k=>NT[i*NI.channels+k]/127.5-1);m[0]*=NS;m[1]*=-NS;
  SH.set(nrm([0,1,2].map(k=>T[k]*m[0]+B[k]*m[1]+n[k]*m[2])),i*3);SM[i]=1});
const SM0=SM.slice();dilate(SH,SM,W0,H0t,6);
/* the map that gives level g LOD0's shading: LOD0's normal re-expressed in g's own frame */
function bake(g,W,H){const F=frames(g),O=new Float32Array(W*H*3),M=new Uint8Array(W*H),sx=W0/W,sy=H0t/H;
  raster(g,W,H,(i,t,n)=>{const x=i%W,y=(i/W)|0,j=Math.min(H0t-1,Math.floor((y+.5)*sy))*W0+Math.min(W0-1,Math.floor((x+.5)*sx));
    if(!SM[j]){O.set([0,0,1],i*3);M[i]=1;return}
    const f=[SH[j*3],SH[j*3+1],SH[j*3+2]],[T,B]=basis(F,t,n),tt=dot(T,T),tb=dot(T,B),bb=dot(B,B),d=tt*bb-tb*tb,ft=dot(f,T),fb=dot(f,B);
    let X=0,Y=0;if(Math.abs(d)>1e-8){X=(ft*bb-fb*tb)/d;Y=(fb*tt-ft*tb)/d}
    O.set(nrm([X/NS,-Y/NS,Math.max(.05,dot(f,n))]),i*3);M[i]=1});
  dilate(O,M,W,H,8);
  const px=Buffer.alloc(W*H*3);for(let i=0;i<W*H;i++){const v=M[i]?[O[i*3],O[i*3+1],O[i*3+2]]:[0,0,1];for(let k=0;k<3;k++)px[i*3+k]=Math.round((v[k]*.5+.5)*255)}
  return px}
/* self-test: LOD0 baked onto itself gives back its own map (mean angle over covered texels) */
{const px=bake(g0,W0,H0t);let s=0,c=0;for(let i=0;i<W0*H0t;i++){if(!SM0[i])continue;const a=nrm([0,1,2].map(k=>px[i*3+k]/127.5-1)),b=nrm([0,1,2].map(k=>NT[i*NI.channels+k]/127.5-1));
  s+=Math.acos(Math.min(1,dot(a,b)));c++}console.log('self-bake mean error',(s/c*180/Math.PI).toFixed(2),'deg over',c,'texels')}

/* ---------- write: the rebuilt levels from LOD0's vertices, each with its baked map ---------- */
const p0=prim('LOD0');await loadCol(tmp);
for(const[lv,div]of[['LODM',2],['LOD2',4]]){const n=node(lv);if(!n)continue;const mesh=n.getMesh(),old=mesh.listPrimitives()[0];let p=old;
  const L0=NEW[lv].ix||toLod0(old);
  if(L0){const rc=rechart(L0),buf=root.listBuffers()[0];p=p0.clone();
    for(const s of p0.listSemantics()){const a=p0.getAttribute(s),k=a.getElementSize(),uv=s==='TEXCOORD_0',src=uv?f32(a):a.getArray(),
        o=new(uv?Float32Array:src.constructor)((N0+rc.xtra.length)*k);o.set(src);
      rc.xtra.forEach((x,j)=>{for(let c=0;c<k;c++)o[(N0+j)*k+c]=uv?x.uv[c]:src[x.i*k+c]});
      p.setAttribute(s,doc.createAccessor().setType(a.getType()).setArray(o).setNormalized(!uv&&a.getNormalized()).setBuffer(buf))}
    p.setIndices(doc.createAccessor().setType('SCALAR').setArray(rc.ix).setBuffer(buf));
    compactPrimitive(p);mesh.removePrimitive(old);mesh.addPrimitive(p);
    console.log('rechart',lv,`${rc.moved} of ${rc.ix.length/3} triangles onto one island, ${rc.xtra.length} new vertices, colour off LOD0's by ${rc.ce.toFixed(1)} of 255`)}
  const W=Math.max(64,W0/div),H=Math.max(64,H0t/div),png=path.join(tmp,lv+'.png'),ktx=path.join(tmp,lv+'.ktx2');
  await sharp(bake(geo(p),W,H),{raw:{width:W,height:H,channels:3}}).png().toFile(png);
  execFileSync('toktx',['--t2','--genmipmap','--assign_oetf','linear','--assign_primaries','none','--encode','etc1s','--clevel','2','--qlevel','255',ktx,png],{stdio:'pipe'});
  const tex=doc.createTexture(ntex.getName()+'_'+lv.toLowerCase()).setMimeType('image/ktx2').setImage(new Uint8Array(fs.readFileSync(ktx)));
  const m=mat0.clone().setName(mat0.getName()+'_'+lv.toLowerCase()).setNormalTexture(tex);
  m.getNormalTextureInfo().copy(mat0.getNormalTextureInfo());p.setMaterial(m);
  if(process.env.KEEP)fs.copyFileSync(png,`${process.env.KEEP}/${path.basename(out,'.glb')}_${lv}.png`)}
fs.rmSync(tmp,{recursive:true,force:true});
/* no reorder: it would renumber LOD0's vertices too, and the lion's mane is rooted on them by index (56m-mane.js) */
await doc.transform(prune());
fs.writeFileSync(out,await io.writeBinary(doc));
for(const x of root.listNodes())if(x.getMesh())console.log(x.getName(),tris(x.getMesh().listPrimitives()[0]),x.getMesh().listPrimitives()[0].getMaterial()?.getName());
