# African buffalo v1: bull and cow GLBs for src/serengeti

Built on 2026-12-07 from the Tripo auto-rigged meshes (bull task bf70a63a…, cow task 4bca999e…). No further Tripo use.
Pipeline scripts: `work/` (`prep_buffalo.py` → `rebake_buffalo.py` → `anim_buffalo.py` → `qa_buffalo.py` / `sheet_buffalo.py`, `combined_buffalo.py`).

## Files

| file | what | tris |
|---|---|---|
| `buffalo_bull_v1.glb` | packer input: rig + `LOD0` only, 5 clips, 2K maps | 49,999 |
| `buffalo_bull_v1_lods.glb` | same rig/clips + `LOD1` / `LOD2` / `PROXY` (loadable as-is, not packed) | 49,999 / 5,999 / 1,795 / 500 |
| `buffalo_cow_v1.glb` | packer input (also used for the calf) | 49,998 |
| `buffalo_cow_v1_lods.glb` | with low LODs | 49,998 / 5,999 / 1,800 / 488 |

- glTF Y-up, head at +Z, metres, origin at the feet (lowest vertex y = 0 in the bind pose).
- Withers: bull 1.50 m (total height including horns 1.52 m), cow 1.35 m (1.41 m).
- Textures: 2048² basecolor (JPEG), normal (PNG) and roughness in G of `_rm` (PNG). They were re-baked from the Tripo surface onto the subdivided and decimated LOD0.
- Cow coat: darkened and desaturated from Tripo's chestnut (sat ×0.62, value ×0.86). It stays slightly browner than the bull. Mean sRGB is cow .187/.165/.150 vs bull .177/.163/.157.
- `PROXY` uses a flat mean-colour material with no UVs. It is a voxel-remeshed, closed silhouette, skinned to the same skeleton.

## Clips (24 fps, in place, no root translation, first frame = last frame)

| clip | frames | seconds | notes |
|---|---|---|---|
| idle | 120 | 5.0 | breathing, slight weight shift, tail swish |
| walk | 61 | 2.542 | Tripo quadruped walk. All 4 legs keyed; the cow's rebuilt hind-right is the left leg's motion shifted ½ cycle. Head nod. |
| run | 32 | 1.333 | trot (the scene uses `run` above 1.35× walk speed) |
| graze | 96 | 4.0 | muzzle on the grass: 3–4 cm above hoof level in the base pose, never below it, hooves grounded every frame. Grass-pulling tugs and slow neck sway. |
| lie | 96 | 4.0 | sternal: forelegs folded at the carpus, hind legs folded to the side, head up, breathing |

There is no `sit` clip, deliberately (see the code notes below).

## Skeleton (stable names, classified geometrically, not from Tripo's names)

- **Bull, 34 joints:** `root, spine_0..2, scapL, legFL_0..3, scapR, legFR_0..3, neck_0..2, Head, x_0, legHL_0..4, legHR_0..4, tail_0..4`.
- **Cow, 35 joints:** `root, spine_0..2, neck_0..1, Head, x_0, x_1, headtip_0, headtip_1, legFL_0..4, legFR_0..4, legHL_0..4, legHR_0..4, tail_0..3`.
- Leg index 0 is the humerus or femur; the last index is the hoof.
- `x_*` and `headtip_*` are Tripo's extra skull bones. Their weights were folded into `Head`, so the skull and horns are rigid. The bones remain but carry no weights.
- **Neck pivot:** Tripo hinged the neck at the top of the withers, which curled the head under the chest when grazing. `neck_0` now starts at the base of the neck, in front of the shoulder, at about 0.46 of the height.
- **Hind-leg "wedge":** the cow's hind-right leg was a truncated 2-bone stub that ended above the hock (Tripo `1_Right_Limb_0/1`). It was deleted. `legHR_*` was rebuilt as a mirror of `legHL_*`, and 4,184 vertices were re-weighted from the mirrored left leg. The bull's hind chains were complete (5 bones each) and are unchanged apart from cleanup:
  - cross-leg weights removed;
  - skin shared between the L and R legs moved to the body;
  - inner-thigh (crotch) weights faded toward `root`;
  - weights smoothed, max 4 influences.

## Suggested MODELS entries (56-models.js)

```js
bufB:{file:"ser_buffalo_bull",clips:{idle:"idle",walk:"walk",run:"run",graze:"graze",gwalk:"walk",lie:"lie"},len:2.1,
  legs:["legFL_0","legFR_0","legHL_0","legHR_0"],
  feet:["legHL_4","legHR_4","legFL_3","legFR_3"],hind:2,head:"Head",
  mix:{gwalk:["graze",.5]}},
bufF:{file:"ser_buffalo_cow",clips:{idle:"idle",walk:"walk",run:"run",graze:"graze",gwalk:"walk",lie:"lie"},len:2.1,
  legs:["legFL_0","legFR_0","legHL_0","legHR_0"],
  feet:["legHL_4","legHR_4","legFL_4","legFR_4"],hind:2,head:"Head",
  mix:{gwalk:["graze",.5]}},
bufC:null, // set to the same object as bufF (see note 4)
```
(in code: `MODELS.bufC = MODELS.bufF;` after the literal)

Packer (`tools/glbpack/serengeti.mjs`), mirroring the other animals:
- desktop `--lod2 1800 --proxy 500` (LOD1 is the packer's 18,000 default, below the 50k LOD0)
- mobile `--lod2 1000 --proxy 350`
- input: `buffalo_bull_v1.glb` → `ser_buffalo_bull`; `buffalo_cow_v1.glb` → `ser_buffalo_cow`

## Code notes for the dev agent

1. **Drink → lie gate.** `if(k==="drink"&&C.lie&&…)return["lie"]` would make the buffalo lie down at the waterhole. Gate it to lions (or to species with `lie` used for drinking). The buffalo should drink with `graze`, and 56f-feet.js reaches the muzzle to water.
2. **No `sit` clip.** `alert` would map to `sit`. With no sit, alert falls back to `idle` plus the procedural head turn, which matches the bulls-face-the-lion behaviour. lie↔stand is the plain 0.45 s crossfade.
3. **Muzzle detection.** 56f-feet.js takes the muzzle as the front-most vertex at or above the head. On the bull's bind pose, the front-most vertices are the **forward-hooked horn tips**, not the nose (the bull carries its face low). Drinking reach would then aim a horn tip at the water. Pick the front-most vertex within about 8 cm of the midline, or the lowest head vertex near the midline (what `anim_buffalo.py` uses), or add a muzzle offset.
4. **Calf.** `bufC` uses the cow file, shown at s = .5 by the existing geo, with its own tint. If `bufF` and `bufC` are separate entries naming the same file, it is downloaded twice; share the entry or object (`MODELS.bufC = MODELS.bufF`) or add a cache by `file`.
5. **Tint.** The base colour is a neutral dark coat. `BUF` tints multiply it.
6. **mdFit** uses the bind-pose height including horns: bull 1.52 m (withers 1.50), cow 1.41 m (withers 1.35). The cow's bind pose carries the head high, with a horn tip as the top point. Clips never show that pose. It only makes the fitted body a few percent smaller than a withers-based fit would.
7. **Neck chain** (`/Head|neck/i`):
   - bull: `Head, neck_2, neck_1, neck_0`
   - cow: `Head, neck_1, neck_0`

   Spine bones are `spine_*` and do not match. The look-around turns `neck_0` about the new low pivot, which reads as the whole neck turning.

## QA (`work/<animal>_qa.json`)

**Loops and ground.**
- Every clip loops exactly: loop error 0.0, first frame = last frame.
- The lowest vertex never goes below 0 in any clip (no ground penetration).
- Standing clips keep it at 0–5 mm, except run, where all hooves are briefly airborne (up to 7–9 cm).

**Max edge stretch**, ratio on the shortest crease edges:

| animal | idle | walk | run | graze | lie |
|---|---|---|---|---|---|
| bull | 2.0 | 20.6 | 15.4 | 16.1 | 15.1 |
| cow | 1.7 | 7.9 | 9.9 | 14.5 | 12.0 |

The worst bull edge is an 8 mm edge in the left armpit in walk frame 36, coming from Tripo's own walk swing of `legFL`. Values are in the range of the delivered lions (about 16–18).

**Previews**
- `previews/buffalo_v1_combined.png`: bull + cow, 3/4 view, Cycles, idle.
- `previews/buffalo_{bull,cow}_clips_az90.jpg` and `_az35.jpg`: rows graze / idle / lie / run / walk, 6 frames each.

## Known weaknesses

- The cow's graze needs a steep neck bend (124° summed over the neck), which leaves a visible crease at the top of the neck base. The bull's graze uses 84°.
- The walk is Tripo's preset with its asymmetric swings: the bull's FR swings more than FL. The cow's hind-right is synthesised. The 56f-feet.js IK and planting cover the rest.
- Run is a procedural trot, not a gallop. Fleeing cows use it at 2.5 m/s, scaled by the mixer.
- Tripo's mesh has about 440 open or non-manifold edges (small holes around the eyes and mouth). They are invisible in the render, but they are why `PROXY` is voxel-remeshed.
- LOD0 is about 50k tris per animal. Herds should rely on the packer's LOD1 (18k) and LOD2 (1.8k) distances.

## Checksums (md5)

| file | bytes | md5 |
|---|---|---|
| buffalo_bull_v1.glb | 8,027,004 | 5b027c8f5e485c398274b97840222952 |
| buffalo_bull_v1_lods.glb | 8,625,696 | 6c2d353567710e7b41384b6100ca92a9 |
| buffalo_cow_v1.glb | 8,099,320 | 90f3894d7f9fafe110041e245022fb02 |
| buffalo_cow_v1_lods.glb | 8,714,912 | 6b9dc9c3b4f37776ceb85e0718ea4465 |
