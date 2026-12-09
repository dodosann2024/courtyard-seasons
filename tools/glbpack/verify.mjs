import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';
await MeshoptDecoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const [a,b]=await Promise.all(process.argv.slice(2,4).map(f=>io.read(f)));
const eq=(x,y)=>x.length===y.length&&Buffer.compare(Buffer.from(x.buffer,x.byteOffset,x.byteLength),Buffer.from(y.buffer,y.byteOffset,y.byteLength))===0;
let bad=0;const ra=a.getRoot(),rb=b.getRoot();
const prims=r=>r.listMeshes().flatMap(m=>m.listPrimitives());
const pa=prims(ra),pb=prims(rb);if(pa.length!==pb.length)bad++,console.log('prim count');
pa.forEach((p,i)=>{const q=pb[i];for(const s of p.listSemantics()){if(!eq(p.getAttribute(s).getArray(),q.getAttribute(s).getArray()))bad++,console.log('attr',i,s)}
 if(p.getIndices()&&!eq(p.getIndices().getArray(),q.getIndices().getArray()))bad++,console.log('idx',i)});
const an=r=>r.listAnimations().flatMap(x=>x.listSamplers());const sa=an(ra),sb=an(rb);
sa.forEach((s,i)=>{if(!eq(s.getInput().getArray(),sb[i].getInput().getArray())||!eq(s.getOutput().getArray(),sb[i].getOutput().getArray()))bad++,console.log('anim',i)});
const sk=r=>r.listSkins();sk(ra).forEach((s,i)=>{const x=s.getInverseBindMatrices(),y=sk(rb)[i].getInverseBindMatrices();if(x&&!eq(x.getArray(),y.getArray()))bad++,console.log('ibm',i)});
const tex=r=>Object.fromEntries(r.listTextures().map(t=>[t.getName()||t.getURI(),t.getImage()]));const ta=tex(ra),tb=tex(rb);
for(const k in tb)if(!eq(ta[k],tb[k]))bad++,console.log('tex',k);
console.log('textures A',Object.keys(ta),'B',Object.keys(tb));
const mj=m=>{const j={};for(const k of ['getBaseColorFactor','getEmissiveFactor','getRoughnessFactor','getMetallicFactor','getAlphaMode','getAlphaCutoff','getDoubleSided','getNormalScale'])j[k]=JSON.stringify(m[k]());
 for(const s of ['BaseColor','Normal','Emissive','Occlusion','MetallicRoughness']){const t=m['get'+s+'Texture']();j[s]=t?t.getName():null}return j};
ra.listMaterials().forEach((m,i)=>{const x=mj(m),y=mj(rb.listMaterials()[i]);for(const k in x)if(x[k]!==y[k])console.log('mat',i,k,x[k],'->',y[k])});
console.log(bad?'DIFF '+bad:'geometry, skins, clips and kept textures identical');
