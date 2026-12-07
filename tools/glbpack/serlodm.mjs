// node tools/glbpack/serlodm.mjs <in.glb> <out.glb> <tris>  -- add LODM to a packed savanna animal (serengeti.mjs + ktx.mjs output)
// LOD1 (about 18k triangles) to LOD2 (2-4k) was one step of six or seven: the overview drew every animal at LOD2 even where it
// stands a hundred pixels tall, and the step itself popped. LODM sits between them, simplified from LOD1 and bound to the
// same skin, so the scene's mixer drives it with the rest. Textures (KTX2) and clips pass through untouched.
import fs from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {simplifyPrimitive,prune,reorder} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
const [,,inp,out,nT]=process.argv,N=+nT;
await MeshoptEncoder.ready;await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(inp),root=doc.getRoot();
const tris=p=>(p.getIndices()?p.getIndices().getCount():p.getAttribute('POSITION').getCount())/3;
const byName=n=>root.listNodes().find(x=>x.getName()===n);
const old=byName('LODM');if(old){old.getMesh().dispose();old.dispose()}
const src=byName('LOD1');if(!src)throw new Error('no LOD1 in '+inp);
const bp=src.getMesh().listPrimitives()[0];
/* the error bound is raised until the target is met; LOD1's seams are already loose, so few bodies need the sloppy fallback */
let best=null;for(const err of[.004,.008,.015,.03,.06,.12]){const c=bp.clone();
  simplifyPrimitive(c,{simplifier:MeshoptSimplifier,ratio:Math.min(1,N/tris(bp)),error:err,lockBorder:false});
  if(best)best.dispose();best=c;if(tris(c)<=N*1.08)break}
if(tris(best)>N*1.08){const[ni]=MeshoptSimplifier.simplifySloppy(Uint32Array.from(best.getIndices().getArray()),best.getAttribute('POSITION').getArray(),3,null,N*3,1);
  best.getIndices().setArray(new Uint32Array(ni))}
const m=doc.createMesh('LODM').addPrimitive(best),n=doc.createNode('LODM').setMesh(m).setSkin(src.getSkin())
  .setTranslation(src.getTranslation()).setRotation(src.getRotation()).setScale(src.getScale());
(src.getParentNode()||root.listScenes()[0]).addChild(n);
await doc.transform(prune(),reorder({encoder:MeshoptEncoder,target:'size'}));
if(!root.listExtensionsUsed().some(e=>e.extensionName==='EXT_meshopt_compression'))
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
/* always a .glb, whatever the name (the pack script writes to <file>.tmp and moves it over) */
fs.writeFileSync(out,await io.writeBinary(doc));
for(const x of root.listNodes())if(x.getMesh())console.log(x.getName(),tris(x.getMesh().listPrimitives()[0]));
