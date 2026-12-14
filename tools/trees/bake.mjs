// Bakes the courtyard trees from TreeGen Studio (MIT, https://github.com/SamG-Coder/ProcThreeTree) into compact files
// that app.js loads per yard: assets/trees/<id>.bin (wood and leaf cards, quantised; app.js thins the cards for distance)
// and /tmp/<id>.rgba (the leaf atlas; tools/trees/pack.py turns it into assets/trees/<id>.webp).
// Usage: TREEGEN=/path/to/ProcThreeTree/src node tools/trees/bake.mjs && python3 tools/trees/pack.py
// (three@0.187 must resolve from that folder)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SRC = process.env.TREEGEN || '/tmp/tg/src'
const { ThreeJSTreeGen } = await import(pathToFileURL(path.join(SRC, 'tree.js')).href)
const { createMeshLOD } = await import(pathToFileURL(path.join(SRC, 'lod.js')).href)
const { generateMaps } = await import(pathToFileURL(path.join(SRC, 'maps.js')).href)
const OUT = path.join(ROOT, 'assets/trees')
fs.mkdirSync(OUT, { recursive: true })

/* each yard's species: TreeGen presets, with the summer leaf colour set where the preset is a red or bronze cultivar */
export const TREES = {
  kr_persimmon: { species: 'American Persimmon', seed: 11 },
  kr_pine: { species: 'Japanese Black Pine', bark: '#7a5242' },
  kr_maple: { species: 'Japanese Maple', leaf: '#4c7a2c', tips: '#a3c24c' },
  cn_plum: { species: 'Japanese Cherry', seed: 5, leaf: '#4f7a2e', tips: '#8fb04a' },
  cn_crab: { species: 'Japanese Cherry', seed: 23, leaf: '#4a762c', tips: '#94b44c' },
  eu_apple: { species: 'Apple Tree' },
  eu_oak: { species: 'English Oak', seed: 52, lod: 0.013 },
  eu_birch: { species: 'Silver Birch' },
}
const LOD = 0.02, NA = 160, OFS = 0.004

const s2l = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const l2s = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
const u8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)))
const i8 = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)))
function rng(s) { let a = s >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296 } }

class W {
  constructor() { this.b = Buffer.alloc(1 << 22); this.o = 0 }
  u8(v) { this.b.writeUInt8(v, this.o++) }
  i8(v) { this.b.writeInt8(v, this.o++) }
  u16(v) { this.b.writeUInt16LE(v, this.o); this.o += 2 }
  i16(v) { this.b.writeInt16LE(v, this.o); this.o += 2 }
  u32(v) { this.b.writeUInt32LE(v, this.o); this.o += 4 }
  out() { return this.b.subarray(0, this.o) }
}

for (const [id, recipe] of Object.entries(TREES)) {
  const t = new ThreeJSTreeGen(recipe)
  const L = createMeshLOD(t, recipe.lod || LOD), wg = L.children[0].geometry, lg = L.children[1].geometry
  const box = t.bounds.clone()
  for (const g of [wg, lg]) { g.computeBoundingBox(); box.union(g.boundingBox) }
  const min = box.min, size = box.max.clone().sub(min), q = Math.max(size.x, size.y, size.z) / 65534
  const Q = (v, k) => Math.round((v - min.getComponent(k)) / q) - 32767
  const w = new W()

  /* wood: bark colour sampled per vertex from a blurred albedo, so a vertex never lands on a single dark fleck */
  const bark = generateMaps(recipe, 'bark').albedo.image, bn = bark.width
  const blur = new Float32Array(bn * bn * 3)
  for (let y = 0; y < bn; y++) for (let x = 0; x < bn; x++) for (let c = 0; c < 3; c++) {
    let s = 0
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) s += s2l(bark.data[(((y + dy + bn) % bn) * bn + ((x + dx + bn) % bn)) * 4 + c] / 255)
    blur[(y * bn + x) * 3 + c] = s / 49
  }
  {
    const p = wg.attributes.position, n = wg.attributes.normal, c = wg.attributes.color, uv = wg.attributes.uv, ix = wg.index.array
    w.u32(p.count); w.u32(ix.length)
    for (let i = 0; i < p.count; i++) {
      for (let k = 0; k < 3; k++) w.i16(Q(p.getComponent(i, k), k))
      w.i8(i8(n.getX(i))); w.i8(i8(n.getY(i))); w.i8(i8(n.getZ(i)))
      const u = ((uv.getX(i) % 1) + 1) % 1, v = ((uv.getY(i) % 1) + 1) % 1, b = (Math.floor(v * bn) * bn + Math.floor(u * bn)) * 3
      for (let k = 0; k < 3; k++) w.u8(u8(l2s(blur[b + k] * (c ? c.getComponent(i, k) : 1))))
    }
    for (const v of ix) w.u16(v)
  }

  /* leaves: a card is four consecutive vertices (uv 00,10,01,11 inside its atlas cell); corner 0 in full, the rest as 4 mm offsets */
  const p = lg.attributes.position, n = lg.attributes.normal, c = lg.attributes.color, uv = lg.attributes.uv, nc = p.count / 4
  {
    const r = rng(nc)
    w.u32(nc)
    for (let i = 0; i < nc; i++) {
      const v0 = i * 4, cell = (uv.getX(v0) >= 0.5 ? 1 : 0) + (uv.getY(v0) >= 0.5 ? 2 : 0)
      for (let k = 0; k < 3; k++) w.i16(Q(p.getComponent(v0, k), k))
      for (let j = 1; j < 4; j++) for (let k = 0; k < 3; k++) w.i8(Math.max(-127, Math.min(127, Math.round((p.getComponent(v0 + j, k) - p.getComponent(v0, k)) / OFS))))
      for (let j = 0; j < 4; j++) { w.i8(i8(n.getX(v0 + j))); w.i8(i8(n.getY(v0 + j))); w.i8(i8(n.getZ(v0 + j))) }
      for (let j = 0; j < 4; j++) w.u8(u8(c ? c.getX(v0 + j) : 1))
      w.u8(cell); w.u8(Math.floor(r() * 256))
    }
  }

  /* anchors (leaf bases with their direction) for the blossom, fruit and buds app.js adds; crown box for falling leaves */
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (let v = 0; v < p.count; v++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p.getComponent(v, k)); hi[k] = Math.max(hi[k], p.getComponent(v, k)) }
  const r = rng(7), anchors = []
  for (let i = 0; i < nc && anchors.length < NA; i++) {
    if (r() > (NA * 1.5) / nc) continue
    const v0 = i * 4, a = [0, 1, 2].map((k) => (p.getComponent(v0, k) + p.getComponent(v0 + 1, k)) / 2)
    const d = [0, 1, 2].map((k) => (p.getComponent(v0 + 2, k) + p.getComponent(v0 + 3, k)) / 2 - a[k]), l = Math.hypot(...d) || 1
    anchors.push({ p: a, d: d.map((v) => v / l) })
  }
  w.u32(anchors.length)
  for (const a of anchors) { for (let k = 0; k < 3; k++) w.i16(Q(a.p[k], k)); for (const v of a.d) w.i8(i8(v)) }

  const meta = { v: 1, species: recipe.species, min: min.toArray(), q, ofs: OFS, height: size.y, width: Math.max(size.x, size.z), crown: { min: lo, max: hi }, wood: wg.index.count / 3, leaf: nc }
  const json = Buffer.from(JSON.stringify(meta))
  const head = Buffer.alloc(8); head.write('TG1\0', 0); head.writeUInt32LE(json.length, 4)
  const bin = Buffer.concat([head, json, w.out()])
  fs.writeFileSync(path.join(OUT, id + '.bin'), bin)
  const leafMap = generateMaps(recipe, 'leaf').albedo.image
  fs.writeFileSync(path.join('/tmp', id + '.rgba'), Buffer.concat([Buffer.from(Uint32Array.of(leafMap.width).buffer), Buffer.from(leafMap.data.buffer, leafMap.data.byteOffset, leafMap.data.byteLength)]))
  console.log(id.padEnd(13), recipe.species.padEnd(20), 'wood', meta.wood, 'cards', nc, 'h', size.y.toFixed(1), 'w', meta.width.toFixed(1), 'bytes', bin.length)
}
