# Serengeti scene contract for GLB animals — as read 2026-12-07 (UTC+8)
Source: dodosann2024/courtyard-seasons @ main 7961faa4 ("Serengeti round 15: realistic buffalo…", 2026-12-07 02:43 UTC+8).
Copies of the files read are in `repo_ref/` (56-models.js, 56g-gait.js, 56f-feet.js, 52-species.js, 57-agents.js, 50-anim-core.js, tools/glbpack/*).

## 1. Loading (56-models.js)
- `MODELS` is keyed by the agent's **geo key** (`a.geo`), not the species: `elephant, giraffe, zebra, lionM, lionF`. Buffalo agents use geo keys
  **`bufB` (bull), `bufF` (cow), `bufC` (calf)** (57-agents.js `mkBuffalo`), so the dev agent must add `MODELS.bufB / bufF / bufC`.
- File: `assets/models/<file>.glb`, and `<file>_mobile.glb` on phones. Loader = three r169 GLTFLoader + **meshopt** decoder + **KTX2** textures
  (bundled `assets/vendor/des-gltf.js`). Our raw GLBs are NOT loaded directly: `tools/glbpack/serengeti.mjs` then `ktx.mjs` build the shipped files
  (`tools/glbpack/serengeti-pack.sh` lists per-animal flags). Release files are named `<animal>_v1.glb` (e.g. `lion_male_v1.glb`).
- One download per MODELS entry (no cache sharing): if `bufF` and `bufC` both name `ser_buffalo_cow`, it is fetched twice unless the dev agent shares it.
- Each model is fetched in the background; the procedural SDF body stays until the GLB arrives (12 s desktop / 20 s mobile wait), then each agent swaps to `cloneSkinned(src)`.

## 2. Required mesh structure (what mdAttach/mdFit expect)
- **One skeleton, one skin.** All levels are separate SkinnedMeshes bound to the same skin, driven by one AnimationMixer per animal.
- Mesh node names, exactly: **`LOD0`** (required — `mdFit` dereferences it; missing = crash), `LOD1`, `LOD2`, **`PROXY`** (shadow map + pond mirror only, layer 6), optional `Eye*` (LOD0 only).
- serengeti.mjs makes these from a **single delivered skinned body** (the mesh with most tris → `LOD0`; any other skinned meshes are treated as eyes).
  Desktop targets `[LOD0 as delivered, LOD1 18000, LOD2 --lod2 N, PROXY --proxy N]`; mobile `[32000, 12000, --lod2, --proxy]`. Textures capped
  desktop 2048 colour / 1024 normal / 512 roughness; mobile 1024/512/256. Packer also fills UV gutters, quantises, resamples clips (tolerance 5e-4).
  Current per-animal flags: giraffe `--lod2 3200 --proxy 1000`; zebra `2400/800`; lions `2400/700`, mobile `--lod2 1150 --proxy 430`.
- **Consequence for a 6k-tri buffalo:** LOD1 target 18000 > 6000 ⇒ the packer leaves LOD1 = a full copy of LOD0 (no saving). Suggested flags:
  `--lod2 1800 --proxy 500` (mobile `--lod2 1000 --proxy 350`), and either accept LOD1 = LOD0 or add a `--lod1` option (one-line change mirroring `--lod2`).
  I will also ship a pre-built `_lods.glb` with LOD0 ≈6k / LOD1 ≈3k / LOD2 ≈1.8k / PROXY ≈500 named as above, loadable as-is (not meshopt/KTX packed).
- LOD switching (`mdLod`, distance / animal scale): LOD0 < 16 m (hysteresis 15/17.5), LOD1 to ~38 m (36/40), LOD2 beyond; the overview camera sits at LOD2.
- Materials: standard glTF PBR; `mdMat` clamps roughness ≥ 0.6 and adds wet/rim shader; per-agent `a.tint` is multiplied into a cloned material colour
  (buffalo tints in `BUF`: e.g. `[1.08,1.06,1.04]`, `[0.92,0.92,0.94]`) — so the base colour texture should be the neutral bull/cow coat.

## 3. Scale / orientation / origin
- glTF **Y-up, +Z forward** (procedural bodies put the head at +Z; the lions/zebra/giraffe were delivered facing +Z), **metres**, **origin at the feet**.
- Absolute size barely matters: `mdFit` rescales the bind-pose LOD0 so its **total height (incl. horns) equals the procedural body's height**
  (`GEO[geo]` bbox), then centres the 4 `legs` bones under the procedural hips/shoulders (ox/oz) and puts the lowest vertex on the ground (oy).
  ⇒ bind pose must be a **standing** pose; the horn height affects the fit (tall horns ⇒ smaller body). Calf = cow model: its geo is built full size and
  shown at `s=.5`, so the cow GLB fits it automatically (tint `[...]`, no extra file needed).
- Procedural buffalo (52-species.js `SPECIES.buffalo`, quadRig): hip height 1.06 at z −0.74, shoulder 1.12 at z +0.66, hump top ≈1.43–1.47,
  head ≈1.1–1.6, nose z ≈1.4, tail to z −1.0. Agent scales: bulls 1.08 & 1.03, cows 0.93–0.99, calf 0.5. We'll model bull withers ≈1.50 m, cow ≈1.35 m.

## 4. Bones — no fixed naming; per-model lists in MODELS
Names are as three's loader leaves them (it strips `:` and `.`: `tripo::0_Left_Limb_0` → `tripo0_Left_Limb_0`). Each entry gives:
- `legs`: the 4 hip/shoulder joints (array or regex). Used to centre the body (mdFit) and as the **top of each leg's IK chain** (56f-feet.js).
- `feet`: 4 hoof bones, **hind first** (`hind:2`). mdRig walks from each foot up through parents until it hits a `legs` bone; the chain needs
  ≥ 3 bones (leg, knee, foot); the "knee" is picked automatically as the joint splitting the chain most evenly. Two-bone IK bends leg+knee only.
- `head`: the head bone (close-up camera target; muzzle tip found automatically as the front-most vertex at/above the head).
- **Neck chain = `head` and its ancestors whose names match `/Head|neck/i` (max 8).** 56g-gait.js turns these for look-around / lead-into-turn / head toss,
  and 56f-feet.js reaches the muzzle to water with them. ⇒ neck bones must contain "Head" or "neck" in their names, spine bones must not.
- Existing: lions use `legs` = `tripo{0,1}_{Left,Right}_Limb_0` (+`hindL_0` for the female's rebuilt leg), `head:"tripoHead_3"`; zebra/giraffe mix Tripo names
  with `bone_N` (because Tripo's own names are inconsistent: in the zebra `1_Right_Limb_0` is actually the tail).
- **Plan for the buffalo**: rename the Tripo rig to stable names (geometric classification, not Tripo's names):
  `root, spine_0..n` (pelvis→withers), `neck_0..k`, `Head`, (`jaw` if present), `tail_0..`, `scapFL/scapFR` (if Tripo gives a shoulder-blade bone),
  `legFL_0..legFL_N`, `legFR_*`, `legHL_*`, `legHR_*` (index 0 = humerus/femur, last = hoof). Front-leg chains re-parented to the last spine bone
  (Tripo parents them to a neck bone). MODELS entry would then be e.g.:
  ```js
  bufB:{file:"ser_buffalo_bull",clips:{idle:"idle",walk:"walk",run:"run",graze:"graze",gwalk:"walk",lie:"lie"},len:2.1,
    legs:["legFL_0","legFR_0","legHL_0","legHR_0"],feet:["legHL_<n>","legHR_<n>","legFL_<n>","legFR_<n>"],hind:2,head:"Head",
    mix:{gwalk:["graze",.5]}},   // bufF / bufC: file "ser_buffalo_cow", same keys
  ```
  (exact `<n>` written to `work/buffalo_*_riginfo.json` and the README once the Tripo rig is known). `len` ≈ 2.1 m (hip–shoulder 1.40 m; zebra 1.06→1.6, lion 0.88→1.8).

## 5. Animation: baked clips + procedural layer (not procedural gait on bones)
- **Locomotion/pose is the GLB's own baked clips**, chosen per frame by `mdClip` from behaviour and crossfaded (smoothstep, 0.45 s):
  - moving (v > 0.12·s): `walk`, or `run` when v > 1.35×walk (back below 1.2×); `gwalk` while grazing-and-drifting if defined. timeScale = v / (clip ground speed × fit) clamped 0.3–1.8 (run ≥ 0.5).
  - `rest`/`roll` and `a.down>.5` → `lie` (if present); `drink` facing the water → `lie` only for species with lie… **careful**: line `if(k==="drink"&&C.lie&&…)return["lie"]` means any model with a `lie` clip lies down to drink (lions). For the buffalo the dev agent should gate that to lions, or the buffalo will lie at the waterhole.
  - `alert` → `sit` if present (so **no `sit` clip for the buffalo**, it would kneel when alarmed); `display` → `display`; `browse`; `graze/forage/drink` → `graze`; else `idle`.
  - lie↔stand goes **via `sit`** only if a sit clip exists (lions). Without one it is a plain 0.45 s crossfade (body sinks) — acceptable, or the dev agent can add a dedicated transition key.
- Clip ground speed (`walkV/runV/gwalkV`) is **measured from the hoof bones** if not given: hooves must actually sweep back during stance (in-place clip, no root translation).
- Procedural layer on top (after the mixer, restored before next update):
  - 56f-feet.js: body lowered to lowest foot's ground + slope pitch; 2-bone IK on every leg so hooves stand on terrain and stay planted during stance;
    disabled while `lie`; muzzle-to-water reach over the neck chain when drinking.
  - 56g-gait.js: idle weight-shift roll/sway, lean into turns, neck look-around/turn-toward-lion/toss over the neck chain (skipped in graze/lie).
- Buffalo behaviour (57-agents.js `SPP.buffalo`): walk 0.9 m/s, trot 2.5 m/s (flee), lie height 0.58, graze/drink/wander/rest; bulls face a lion (alert, idle clip + head turned), cows/calves bolt (run clip). Calf follows mother.
- **Clips the buffalo needs**: `idle`, `walk` (all 4 legs keyed), `run` (trot/canter, used for flee), `graze` (head-down loop), `lie` (sternal, breathing). In-place, first = last frame, 24 fps.

## 6. Herd and budgets
- 7 animals: 2 bulls (`bufB`, s 1.08/1.03), 4 cows (`bufF`, s 0.93–0.99, tints), 1 calf (`bufC`, s 0.5, beside cow #4). Home at (5.5, −2.5), radius 6.5.
- No explicit tri budget in code; desktop LOD0 for other animals is the delivered body (lions 50–52k, zebra 48k, giraffe 50k → packer LOD1 18k).
  画图's target for the buffalo: **LOD0 ≤ 6k tris**, plus a low LOD. At ≤6k the near view will be visibly lower-poly than the lions/zebra
  (normal map carries the detail). 7 × 6k = 42k for the herd at LOD0 vs one lion at 52k.
- Proxy colour = mean of the base-colour texture (flat), so keep mud out of large areas or the shadow/mirror stand-in reads too light.
