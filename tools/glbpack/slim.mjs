// Slim the live models in place without touching what the scene sees: float precision nobody can see is dropped, nothing else.
// node tools/glbpack/slim.mjs [SRC_DIR [OUT_DIR]]   (both default to assets/models; then run python3 tools/build.py)
//
// The packed GLBs carry full 32-bit floats in their positions and clips, and the low mantissa bits are noise meshopt cannot
// compress. Like dropmr.py this rewrites bytes, not a document: only the views below are encoded again, every other view (images,
// normals, u16 UVs, joints, weights, indices, inverse bind matrices, key times) is copied byte for byte.
//   1. clips:     a track that never moves more than 1e-6 from its first key holds that key exactly (same keys, same times)
//   2. clips:     rotations on a 2^-20 grid
//   3. geometry:  positions, morph deltas and f32 UVs on a grid of 2^-20 of the file's extent
//   4. the views of 2 and 3 are stored through meshopt's EXPONENTIAL filter (codec v0), which keeps them f32 once decoded
// A grid takes 20 bits plus the sign, which encodeFilterExp counts: asked for 20 it would keep 19 and miss the error bounds.
// One grid per file, not per view, so vertices two meshes share still meet exactly.
// Every file is checked against its source with the site's own decoder; nothing is written unless all of them pass.
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {isDeepStrictEqual} from "node:util";
import {MeshoptEncoder} from "meshoptimizer";
import {MeshoptDecoder} from "../../src/vendor/meshopt_decoder.module.js";

const CLIPS = ["camel_v4b", "bactrian_v1", "bald_eagle_v1", "sinai_agama_v1c", "sinai_agama_v1c_blue", "gerbil_v5b", "ostrich_v2ag",
  "rattlesnake_v1i", "rattlesnake_v1i_mobile"];
// geometry only: the savanna measures walking speed from hoof motion (mdSpeed), so its clips stay as they are
const GEOMETRY = ["saguaro_v3", "cholla_v2", "scorpion_v2c",
  ...["elephant", "giraffe", "zebra", "lion_male", "lion_female", "buffalo_bull", "buffalo_cow"].flatMap(a => ["ser_" + a, `ser_${a}_mobile`])];
const STILL = 1e-6, ROT_STEP = 2 ** -20, UV_STEP = 2 ** -19, MAX_DEG = 2e-4;
const maxErr = n => /^saguaro/.test(n) ? 8e-6 : /^ser_(elephant|giraffe)/.test(n) ? 4e-6 : 1e-6; // metres
const EXT = "EXT_meshopt_compression", F32 = 5126;

const must = (ok, msg) => { if (!ok) throw new Error(msg); };
const same = (a, b) => Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;

function load(buf) {
  must(buf.readUInt32LE(0) === 0x46546C67, "not a GLB");
  const jl = buf.readUInt32LE(12), bl = buf.readUInt32LE(20 + jl);
  return {j: JSON.parse(buf.subarray(20, 20 + jl).toString("utf8")), bin: buf.subarray(28 + jl, 28 + jl + bl)};
}
function save(j, bin) {
  let js = Buffer.from(JSON.stringify(j), "utf8");
  js = Buffer.concat([js, Buffer.alloc(-js.length & 3, 32)]);
  const h = Buffer.alloc(20), b = Buffer.alloc(8);
  [0x46546C67, 2, 28 + js.length + bin.length, js.length, 0x4E4F534A].forEach((v, i) => h.writeUInt32LE(v, i * 4));
  b.writeUInt32LE(bin.length, 0); b.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([h, js, b, bin]);
}
// a view's bytes as stored, and as the page sees them
function stored({j, bin}, i) {
  const v = j.bufferViews[i], s = v.extensions?.[EXT] || v, o = s.byteOffset || 0;
  must((s.buffer || 0) === 0, `view ${i} is not in the GLB's own buffer`);
  return bin.subarray(o, o + s.byteLength);
}
function decoded(g, i) {
  const e = g.j.bufferViews[i].extensions?.[EXT], src = stored(g, i);
  if (!e) return new Uint8Array(src);
  const out = new Uint8Array(e.count * e.byteStride);
  MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, src, e.mode, e.filter);
  return out;
}

// which views to encode again, and how; a view must hold one kind of data only
function plan(j, clips) {
  const use = new Map(), kind = new Map();
  const mark = (ai, k) => {
    const a = j.accessors[ai];
    if (a.bufferView === undefined || a.sparse) return; // sparse morphs (the gerbil's) are raw and stay
    must(!kind.has(ai) || kind.get(ai) === k, `accessor ${ai} is both ${kind.get(ai)} and ${k}`);
    kind.set(ai, k);
    if (!use.has(a.bufferView)) use.set(a.bufferView, new Set());
    use.get(a.bufferView).add(k);
  };
  for (const m of j.meshes) for (const p of m.primitives) {
    for (const [k, a] of Object.entries(p.attributes))
      mark(a, k === "POSITION" ? "pos" : k.startsWith("TEXCOORD") && j.accessors[a].componentType === F32 ? "uv" : "keep");
    if (p.indices !== undefined) mark(p.indices, "keep");
    for (const t of p.targets || []) for (const [k, a] of Object.entries(t)) mark(a, k === "POSITION" ? "pos" : "keep");
  }
  for (const s of j.skins || []) if (s.inverseBindMatrices !== undefined) mark(s.inverseBindMatrices, "keep");
  for (const an of j.animations || []) {
    for (const s of an.samplers) { mark(s.input, "keep"); must(s.interpolation !== "CUBICSPLINE", "cubic tracks are not handled"); }
    for (const c of an.channels) {
      const p = c.target.path;
      mark(an.samplers[c.sampler].output, !clips || p === "weights" ? "keep" : p === "rotation" ? "rot" : "move");
    }
  }
  const views = new Map();
  for (const [v, ks] of use) {
    if (ks.size === 1 && ks.has("keep")) continue;
    must(ks.size === 1, `view ${v} mixes ${[...ks]}`);
    const k = [...ks][0], e = j.bufferViews[v].extensions?.[EXT];
    must(e && e.mode === "ATTRIBUTES" && (!e.filter || e.filter === "NONE" || e.filter === "EXPONENTIAL"), `view ${v} (${k}) is not a plain meshopt stream`);
    must(e.byteStride === {pos: 12, uv: 8, rot: 16, move: 12}[k], `view ${v} (${k}) has stride ${e.byteStride}`);
    views.set(v, k);
  }
  return {views, kind};
}

const snap = (f, step) => f.map(v => Math.round(v / step) * step + 0); // + 0: the filter has no negative zero
// each component through the filter with as many bits as put its last one on the grid, so the filter itself loses nothing
function expFilter(f, n, step) {
  const K = f.length / n, out = new Int32Array(f.length), col = new Float32Array(n);
  for (let c = 0; c < K; c++) {
    let mx = 0;
    for (let i = 0; i < n; i++) { col[i] = f[i * K + c]; mx = Math.max(mx, Math.abs(col[i])); }
    const bits = mx ? Math.floor(Math.log2(mx)) + 2 - Math.log2(step) : 1;
    const q = new Int32Array(MeshoptEncoder.encodeFilterExp(col, n, 4, bits, "SharedComponent").buffer);
    for (let i = 0; i < n; i++) out[i * K + c] = q[i];
  }
  return out;
}

const tracks = (j, kind, f, v, K, fn) => {
  for (const [ai, k] of kind) {
    const a = j.accessors[ai];
    if (a.bufferView !== v || k !== "rot" && k !== "move") continue;
    const o = (a.byteOffset || 0) / 4; let d = 0;
    for (let i = 0; i < a.count * K; i++) d = Math.max(d, Math.abs(f[o + i] - f[o + i % K]));
    fn(o, a.count, d);
  }
};

function slim(name, buf, clips) {
  const A = load(buf), {views, kind} = plan(A.j, clips), old = new Map(), want = new Map();
  let extent = 0;
  for (const [v, k] of views) { const f = new Float32Array(decoded(A, v).buffer); old.set(v, f); if (k === "pos") for (const x of f) extent = Math.max(extent, Math.abs(x)); }
  // the relative grid, or the next finer one where a model just over 2 m would miss its error bound
  const posStep = 2 ** Math.min(Math.ceil(Math.log2(extent)) - 20, Math.floor(Math.log2(2 * maxErr(name))));
  const j = structuredClone(A.j), parts = []; let at = 0, still = 0;
  j.bufferViews.forEach((view, i) => {
    let data = stored(A, i); const k = views.get(i), e = view.extensions?.[EXT];
    if (k) {
      let f = Float32Array.from(old.get(i));
      if (k === "rot" || k === "move") tracks(j, kind, old.get(i), i, e.byteStride / 4, (o, n, d) => {
        if (!d || d > STILL) return;
        const K = e.byteStride / 4; still++;
        for (let q = K; q < n * K; q++) f[o + q] = f[o + q % K];
      });
      let raw = f;
      if (k !== "move") {
        const step = {pos: posStep, uv: UV_STEP, rot: ROT_STEP}[k];
        f = snap(f, step); raw = expFilter(f, e.count, step); e.filter = "EXPONENTIAL";
      }
      want.set(i, f);
      data = MeshoptEncoder.encodeGltfBuffer(raw, e.count, e.byteStride, e.mode, 0);
      e.byteLength = data.length;
    }
    (e || view).byteOffset = at;
    parts.push(data, Buffer.alloc(-data.length & 3)); at += data.length + (-data.length & 3);
  });
  j.buffers[0].byteLength = at;
  for (const [ai, k] of kind) {
    const a = j.accessors[ai], f = want.get(a.bufferView);
    if (!f || !a.min && !a.max) continue;
    must(k === "pos" || k === "uv", `accessor ${ai} (${k}) has bounds`);
    const K = a.type === "VEC3" ? 3 : 2, lo = Array(K).fill(Infinity), hi = Array(K).fill(-Infinity), o = (a.byteOffset || 0) / 4;
    for (let i = 0; i < a.count * K; i++) { lo[i % K] = Math.min(lo[i % K], f[o + i]); hi[i % K] = Math.max(hi[i % K], f[o + i]); }
    if (a.min) a.min = lo;
    if (a.max) a.max = hi;
  }
  const out = save(j, Buffer.concat(parts));
  return {out, rep: {still, step: `2^${Math.log2(posStep)}`, ...check(name, buf, out, views, kind, want)}};
}

// The gates. Reads both files back from their bytes; `want` is what the page should decode.
function check(name, a, b, views, kind, want) {
  const A = load(a), B = load(b), r = {pos: 0, uv: 0, deg: 0};
  // the JSON may differ in view offsets and lengths, the filter's name, position/UV bounds and the buffer's length, nowhere else
  const bare = (j, ref) => {
    j = structuredClone(j); delete j.buffers[0].byteLength;
    j.bufferViews.forEach((v, i) => {
      const e = v.extensions?.[EXT];
      if (e) { delete e.byteOffset; if (views.has(i)) { delete e.byteLength; if (views.get(i) !== "move") delete e.filter; } } else delete v.byteOffset;
    });
    for (const [ai, k] of kind) if (views.has(j.accessors[ai].bufferView) && (k === "pos" || k === "uv"))
      for (const m of ["min", "max"]) if (j.accessors[ai][m]) j.accessors[ai][m] = j.accessors[ai][m].length;
    return j;
  };
  must(isDeepStrictEqual(bare(A.j), bare(B.j)), "JSON differs outside the allowed fields");
  A.j.bufferViews.forEach((_, i) => {
    const k = views.get(i), y = decoded(B, i);
    if (!k) { must(same(stored(A, i), stored(B, i)) && same(decoded(A, i), y), `view ${i} changed`); return; }
    must(same(want.get(i), y), `view ${i} (${k}) does not decode to what was encoded`);
    must(stored(B, i)[0] === 0xa0, `view ${i} is not codec v0`);
    const f = new Float32Array(decoded(A, i).buffer), g = new Float32Array(y.buffer);
    must(f.length === g.length, `view ${i} changed length`);
    if (k === "pos" || k === "uv") { for (let q = 0; q < f.length; q++) r[k] = Math.max(r[k], Math.abs(f[q] - g[q])); return; }
    if (k === "rot") for (let q = 0; q < f.length; q += 4) {
      const la = Math.hypot(...f.subarray(q, q + 4)), lb = Math.hypot(...g.subarray(q, q + 4)); let s = 0;
      for (let c = 0; c < 4; c++) s += (f[q + c] / la - g[q + c] / lb) ** 2;
      r.deg = Math.max(r.deg, 4 * Math.asin(Math.sqrt(s) / 2) * 180 / Math.PI);
    }
    const K = k === "rot" ? 4 : 3;
    tracks(A.j, kind, f, i, K, (o, n, d) => {
      for (let q = 0; q < n * K; q++)
        if (d <= STILL) must(g[o + q] === g[o + q % K] && (k === "rot" || g[o + q] === f[o + q % K]), `still track in view ${i} is not held`);
        else if (k === "move") must(Object.is(f[o + q], g[o + q]), `moving track in view ${i} changed`);
    });
  });
  const img = g => (g.j.images || []).map(im => stored(g, im.bufferView));
  const ia = img(A), ib = img(B); must(ia.length === ib.length && ia.every((x, i) => same(x, ib[i])), "an image changed");
  const keys = g => (g.j.animations || []).flatMap(an => an.samplers.map(s => {
    const t = g.j.accessors[s.input], d = decoded(g, t.bufferView), o = t.byteOffset || 0;
    return {n: t.count, out: g.j.accessors[s.output].count, t: d.slice(o, o + t.count * 4)};
  }));
  const ka = keys(A), kb = keys(B);
  must(ka.length === kb.length && ka.every((x, i) => x.n === kb[i].n && x.out === kb[i].out && same(x.t, kb[i].t)), "key times changed");
  must(r.pos <= maxErr(name), `position error ${r.pos} > ${maxErr(name)}`);
  must(r.uv <= UV_STEP / 2, `UV error ${r.uv}`);
  must(r.deg <= MAX_DEG, `rotation error ${r.deg} deg > ${MAX_DEG}`);
  return {...r, images: ia.length, samplers: ka.length, kept: A.j.bufferViews.length - views.size, encoded: views.size};
}

await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const MODELS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../assets/models");
const src = path.resolve(process.argv[2] || MODELS), dst = path.resolve(process.argv[3] || src), done = [];
for (const n of [...CLIPS, ...GEOMETRY]) {
  const buf = fs.readFileSync(path.join(src, n + ".glb"));
  try {
    const {out, rep: r} = slim(n, buf, CLIPS.includes(n)); done.push([n, out]);
    console.log(`${n}: ${buf.length} -> ${out.length} (${(100 * (out.length / buf.length - 1)).toFixed(1)}%)  grid ${r.step}, position ${r.pos.toExponential(2)} m, ` +
      `uv ${r.uv.toExponential(2)}, rotation ${r.deg.toExponential(2)} deg, ${r.still} still tracks held; ${r.encoded} views encoded, ${r.kept} kept, ${r.images} images and ${r.samplers} key tracks identical`);
  } catch (e) { console.error(`${n}: ${e.message}; nothing written`); process.exit(1); }
}
fs.mkdirSync(dst, {recursive: true});
for (const [n, out] of done) fs.writeFileSync(path.join(dst, n + ".glb"), out);
console.log(`${done.length} files pass, written to ${dst}`);
