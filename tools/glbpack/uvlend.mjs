// node tools/glbpack/uvlend.mjs <scorpion_uv.glb> <out.glb>
// desert.js reads one thing from the UV-fluorescence scorpion: the first emissive map among its materials (scLoad), lent to
// the visible scorpion's cuticle for the moonlight glow. This keeps that material's emissive texture (the same KTX2 bytes,
// sampler and material) on one degenerate triangle, and drops the mesh, skin, clips and the other maps nobody reads.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {prune} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';

const [,, inp, out] = process.argv;
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder});
const doc = await io.read(inp), root = doc.getRoot();
const mat = root.listMaterials().find(m => m.getEmissiveTexture());
if (!mat) throw new Error('no emissive map');
for (const m of root.listMaterials()) if (m !== mat) m.dispose();
mat.setBaseColorTexture(null).setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null);
for (const a of root.listAnimations()) a.dispose();
for (const s of root.listSkins()) s.dispose();
for (const n of root.listNodes()) n.dispose();
for (const m of root.listMeshes()) m.dispose();
for (const a of root.listAccessors()) a.dispose();
const buf = root.listBuffers()[0];
const pos = doc.createAccessor().setType('VEC3').setArray(new Float32Array(9)).setBuffer(buf);
const prim = doc.createPrimitive().setAttribute('POSITION', pos).setMaterial(mat);
const node = doc.createNode('glow').setMesh(doc.createMesh('glow').addPrimitive(prim));
root.listScenes()[0].addChild(node);
for (const e of root.listExtensionsUsed()) if (e.extensionName === 'EXT_meshopt_compression' || e.extensionName === 'EXT_texture_webp') e.dispose();
await doc.transform(prune({keepAttributes: true, keepLeaves: false}));
await io.write(out, doc);
console.log(out, (await import('fs')).statSync(out).size);
