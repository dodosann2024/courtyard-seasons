// node tools/glbpack/uvspan.mjs <file.glb> ... -- per level of detail, the triangles whose uvs span far more of the atlas than
// their size on the body asks for (a simplifier that collapsed across a uv seam): the share of them, and of the body's area
// they cover. The texel density is the level's own median (uv length per metre).
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f), out = [];
  for (const n of doc.getRoot().listNodes()) {const me = n.getMesh();if (!me || !/^LOD/.test(n.getName())) continue;
    const p = me.listPrimitives()[0], P = p.getAttribute('POSITION'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices();if (!U) continue;
    const a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], ua = [0, 0], ub = [0, 0], uc = [0, 0], r = [], A = [];
    for (let i = 0; i < I.getCount(); i += 3) {const i0 = I.getScalar(i), i1 = I.getScalar(i + 1), i2 = I.getScalar(i + 2);
      P.getElement(i0, a);P.getElement(i1, b);P.getElement(i2, c);U.getElement(i0, ua);U.getElement(i1, ub);U.getElement(i2, uc);
      const pl = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) + Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]) + Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      const ul = Math.hypot(ua[0] - ub[0], ua[1] - ub[1]) + Math.hypot(ub[0] - uc[0], ub[1] - uc[1]) + Math.hypot(uc[0] - ua[0], uc[1] - ua[1]);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      A.push(Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2);r.push(pl > 1e-9 ? ul / pl : 0)}
    const s = [...r].sort((x, y) => x - y), med = s[s.length >> 1];let bad = 0, ba = 0, ta = 0;
    r.forEach((x, i) => {ta += A[i];if (x > med * 4) {bad++;ba += A[i]}});
    out.push(`${n.getName()} ${r.length} tris: ${(100 * bad / r.length).toFixed(1)}% span (${(100 * ba / ta).toFixed(1)}% of area)`)}
  console.log(f.split('/').pop(), '|', out.join(' | '));
}
