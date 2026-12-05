// node tools/glbpack/serengeti.mjs <in.glb> <out.glb> [--mobile]  -- pack a rigged savanna animal for src/serengeti
// Every level of detail is a separate mesh bound to the one skin, so a single AnimationMixer drives them all and the scene
// only toggles which one is drawn: LOD0 (the body as delivered, or about 40 % of it on phones), LOD1 and LOD2 for the mid
// and the default overview, and PROXY, a very coarse body the shadow map and the pond's mirror draw instead. The eyes are
// kept for LOD0 only and are simplified. Then run tools/glbpack/ktx.mjs on the result to store the textures as KTX2.
// Positions stay float (as pack.mjs); normals, uvs, joints and weights are quantised; clips are resampled.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {quantize,reorder,dedup,prune,resample,weld,weldPrimitive,simplifyPrimitive,textureCompress} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
const [,,inp,out]=process.argv,MOB=process.argv.includes('--mobile');
/* triangle targets per level; the desktop LOD0 is the delivered body. Texture caps: colour / normal / roughness, eyes */
const CFG={tris:MOB?[32000,12000,3600,1100]:[0,18000,3600,1100],eye:MOB?300:700,tex:MOB?[1024,512,256,256]:[2048,1024,512,512]};
/* --lod2 N / --proxy N: a smaller animal's overview level and stand-in, so the herd's far view costs no more than the procedural one */
for(const[k,i]of[['--lod2',2],['--proxy',3]]){const a=process.argv.indexOf(k);if(a>0)CFG.tris[i]=+process.argv[a+1]}
await MeshoptEncoder.ready;await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(inp),root=doc.getRoot();
for(const e of root.listExtensionsUsed())if(e.extensionName==='KHR_materials_clearcoat')e.dispose();
await doc.transform(weld());
const tris=p=>(p.getIndices()?p.getIndices().getCount():p.getAttribute('POSITION').getCount())/3;
/* simplify toward a triangle count: raise the error bound until the target is reached (UV seams and the skin's borders hold it back) */
function toTris(prim,n){let best=null;for(const err of[.002,.005,.01,.02,.04,.08,.16,.32]){const c=prim.clone();
  simplifyPrimitive(c,{simplifier:MeshoptSimplifier,ratio:Math.min(1,n/tris(prim)),error:err,lockBorder:false});
  if(best)best.dispose();best=c;if(tris(c)<=n*1.08)break}return best}
const nodes=root.listNodes().filter(n=>n.getMesh()&&n.getSkin()),body=nodes.reduce((a,b)=>tris(b.getMesh().listPrimitives()[0])>tris(a.getMesh().listPrimitives()[0])?b:a);
const parent=body.getParentNode(),scene=root.listScenes()[0],bp=body.getMesh().listPrimitives()[0];
const add=(name,prim)=>{const m=doc.createMesh(name).addPrimitive(prim),n=doc.createNode(name).setMesh(m).setSkin(body.getSkin())
  .setTranslation(body.getTranslation()).setRotation(body.getRotation()).setScale(body.getScale());(parent||scene).addChild(n);return n};
const [t0,t1,t2,tp]=CFG.tris;
/* a level the seams hold back takes the grid-clustering simplifier; its corners keep their own uvs, so far off the coat
   only smears a little across a seam */
['LOD1','LOD2'].forEach((nm,i)=>{const n=[t1,t2][i],p=toTris(bp,n);
  if(tris(p)>n*1.08){const[ni]=MeshoptSimplifier.simplifySloppy(Uint32Array.from(p.getIndices().getArray()),p.getAttribute('POSITION').getArray(),3,null,n*3,1);
    p.getIndices().setArray(new Uint32Array(ni))}
  add(nm,p)});
/* the proxy is only ever seen as a shadow or blurred in the pond: without its uvs the seams weld shut and it simplifies
   much further, and it is drawn flat in the coat's mean colour */
{const c=bp.clone();for(const s of c.listSemantics())if(/^(TEXCOORD|TANGENT)/.test(s))c.setAttribute(s,null);weldPrimitive(c);
  let p=toTris(c,tp);
  /* hard normal seams hold some bodies back as well: weld those shut too and give the result smooth normals again */
  if(tris(p)>tp*1.08){p.dispose();c.setAttribute('NORMAL',null);weldPrimitive(c);p=toTris(c,tp);
    /* and a body made of many loose shells still won't collapse: the proxy then takes the grid-clustering simplifier */
    if(tris(p)>tp*1.08){const[ni]=MeshoptSimplifier.simplifySloppy(Uint32Array.from(p.getIndices().getArray()),p.getAttribute('POSITION').getArray(),3,null,tp*3,1);
      p.getIndices().setArray(new Uint32Array(ni))}
    const P=p.getAttribute('POSITION'),I=p.getIndices(),N=new Float32Array(P.getCount()*3),a=[0,0,0],b=[0,0,0],d=[0,0,0];
    for(let i=0;i<I.getCount();i+=3){const[i0,i1,i2]=[I.getScalar(i),I.getScalar(i+1),I.getScalar(i+2)];P.getElement(i0,a);P.getElement(i1,b);P.getElement(i2,d);
      const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      for(const k of[i0,i1,i2])for(let j=0;j<3;j++)N[k*3+j]+=n[j]}
    for(let k=0;k<N.length;k+=3){const l=Math.hypot(N[k],N[k+1],N[k+2])||1;N[k]/=l;N[k+1]/=l;N[k+2]/=l}
    p.setAttribute('NORMAL',doc.createAccessor().setType('VEC3').setArray(N).setBuffer(root.listBuffers()[0]))}
  c.dispose();const st=await sharp(Buffer.from(bp.getMaterial().getBaseColorTexture().getImage())).resize(64,64).stats();
  p.setMaterial(doc.createMaterial('PROXY').setBaseColorFactor([...st.channels.slice(0,3).map(ch=>(ch.mean/255)**2.2),1]).setRoughnessFactor(.9).setMetallicFactor(0));
  add('PROXY',p)}
if(t0){const p=toTris(bp,t0);body.getMesh().removePrimitive(bp);bp.dispose();body.getMesh().addPrimitive(p)}
body.setName('LOD0');body.getMesh().setName('LOD0');
for(const n of nodes)if(n!==body){const p=n.getMesh().listPrimitives()[0],s=toTris(p,CFG.eye);n.getMesh().removePrimitive(p);p.dispose();n.getMesh().addPrimitive(s)}
/* the gutters between the coat's uv islands are a flat dark fill: shrunk and mipmapped, it bleeds into every seam (a dark
   seam line across the far herd). Fill them push-pull from the islands' own texels, colour and normal map alike */
async function fillGutters(prim){const UV=prim.getAttribute('TEXCOORD_0'),I=prim.getIndices(),mt=prim.getMaterial();if(!UV||!I||!mt)return;
  for(const tex of new Set([mt.getBaseColorTexture(),mt.getNormalTexture()].filter(Boolean))){
    const{data,info}=await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({resolveWithObject:true}),W=info.width,H=info.height,mask=new Uint8Array(W*H);
    const a=[0,0],b=[0,0],c=[0,0],ix=I.getArray();
    for(let t=0;t<ix.length;t+=3){UV.getElement(ix[t],a);UV.getElement(ix[t+1],b);UV.getElement(ix[t+2],c);const P=[a,b,c].map(q=>[q[0]*W,q[1]*H]);
      const e=(p,q,x,y)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]),ar=e(P[0],P[1],P[2][0],P[2][1]);if(Math.abs(ar)<1e-9)continue;
      const x0=Math.max(0,Math.floor(Math.min(P[0][0],P[1][0],P[2][0]))-1),x1=Math.min(W-1,Math.ceil(Math.max(P[0][0],P[1][0],P[2][0]))+1),
        y0=Math.max(0,Math.floor(Math.min(P[0][1],P[1][1],P[2][1]))-1),y1=Math.min(H-1,Math.ceil(Math.max(P[0][1],P[1][1],P[2][1]))+1);
      /* a texel counts if the triangle reaches within about a texel of its centre: the islands' rims keep their own colour */
      const tol=1.5/Math.max(1,Math.abs(ar)/Math.max(Math.hypot(P[1][0]-P[0][0],P[1][1]-P[0][1]),Math.hypot(P[2][0]-P[1][0],P[2][1]-P[1][1]),Math.hypot(P[0][0]-P[2][0],P[0][1]-P[2][1]),1e-6));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5,py=y+.5;if(e(P[1],P[2],px,py)/ar>=-tol&&e(P[2],P[0],px,py)/ar>=-tol&&e(P[0],P[1],px,py)/ar>=-tol)mask[y*W+x]=1}}
    /* push: average the covered texels down a pyramid; pull: each uncovered texel takes the first level above that has colour */
    const lv=[{w:W,h:H,c:Float32Array.from(data,(v,i)=>mask[(i/3)|0]?v:0),n:Float32Array.from(mask)}];
    while(lv[lv.length-1].w>1||lv[lv.length-1].h>1){const p=lv[lv.length-1],w=Math.max(1,p.w>>1),h=Math.max(1,p.h>>1),cc=new Float32Array(w*h*3),nn=new Float32Array(w*h);
      for(let y=0;y<p.h;y++)for(let x=0;x<p.w;x++){const s=y*p.w+x,d=Math.min(h-1,y>>1)*w+Math.min(w-1,x>>1);nn[d]+=p.n[s];for(let k=0;k<3;k++)cc[d*3+k]+=p.c[s*3+k]}
      lv.push({w,h,c:cc,n:nn})}
    const col=(L,x,y,k)=>{for(;L<lv.length;L++,x>>=1,y>>=1){const q=lv[L],i=Math.min(q.h-1,y)*q.w+Math.min(q.w-1,x);if(q.n[i]>0)return q.c[i*3+k]/q.n[i]}return 0};
    let filled=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(mask[i])continue;filled++;for(let k=0;k<3;k++)data[i*3+k]=Math.round(col(1,x>>1,y>>1,k))}
    tex.setImage(new Uint8Array(await sharp(data,{raw:{width:W,height:H,channels:3}}).png().toBuffer())).setMimeType('image/png');
    console.log('gutter fill',tex.getName()||tex.getURI()||'tex',W+'x'+H,'filled',(filled/W/H*100).toFixed(1)+'%')}}
await fillGutters(body.getMesh().listPrimitives()[0]);
const [cB,cN,cR,cE]=CFG.tex,eyeTex=new Set(nodes.filter(n=>n!==body).map(n=>n.getMesh().listPrimitives()[0].getMaterial().getBaseColorTexture()).filter(Boolean));
await doc.transform(
  textureCompress({encoder:sharp,targetFormat:'png',resize:[cB,cB],slots:/baseColor/,pattern:/^(?!eye)/i}),
  textureCompress({encoder:sharp,targetFormat:'png',resize:[cN,cN],slots:/normal/}),
  textureCompress({encoder:sharp,targetFormat:'png',resize:[cR,cR],slots:/metallicRoughness|occlusion/}),
  resample({tolerance:5e-4}),prune(),dedup(),reorder({encoder:MeshoptEncoder,target:'size'}),
  quantize({pattern:/^(NORMAL|TANGENT|TEXCOORD_\d+|JOINTS_\d+|WEIGHTS_\d+|COLOR_\d+)$/,quantizeNormal:10,quantizeTexcoord:14,quantizeWeight:8,patternTargets:/^$/}));
for(const t of eyeTex){const img=sharp(Buffer.from(t.getImage())),m=await img.metadata();if(m.width>cE)t.setImage(new Uint8Array(await img.resize(cE,cE).png().toBuffer())).setMimeType('image/png')}
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
await io.write(out,doc);
for(const n of root.listNodes())if(n.getMesh())console.log(n.getName(),tris(n.getMesh().listPrimitives()[0]));
