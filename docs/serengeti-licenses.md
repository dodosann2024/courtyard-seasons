# Serengeti scene — assets and licences

The Serengeti (`/serengeti/`, source in `src/serengeti/`) downloads one third-party model, the elephant. Everything else is made in code.

## Models

| Animal | Model | Author | Licence | File in this repo |
|---|---|---|---|---|
| African elephant (cow and calf) | [African Elephant Rig for Blender](https://github.com/animalanimator/african-elephant-rig-blender) | [AnimalAnimator.com](https://animalanimator.com) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | `assets/models/ser_elephant.glb`, `ser_elephant_mobile.glb` |

Required credit (the app has no in-scene credits screen, so this file is where it is given): **"African Elephant Bull 3D model by AnimalAnimator.com (https://animalanimator.com), licensed under CC BY 4.0."**

Changes made to it (CC BY 4.0 §3(a)(1)(B)): the 8K textures were downscaled to 2K/1K (desktop) and 1K/512 (mobile) and recompressed to KTX2 (Basis ETC1S); the mesh was decimated into three levels of detail plus a 1.1k-triangle shadow proxy, all bound to the original skeleton; the clips were resampled; geometry is meshopt-compressed. The packing is reproducible with `tools/glbpack/serengeti.mjs` followed by `tools/glbpack/ktx.mjs`. The same model is drawn for the calf, at a smaller scale.

All other animals are modelled and rigged in code (`src/serengeti/50-anim-core.js`, `52-species.js`). Each one is a set of signed-distance primitives meshed by surface nets, skinned to its own bone set, and animated by the gait, inverse-kinematics and behaviour code in `57-agents.js` and `58-birds.js`. The elephant's procedural body is still built and is drawn if the model fails to load. The terrain, grass, trees, kopje, pond, rain and butterflies are procedural too. No paid or AI generation service (such as Tripo) was used.

### Candidates checked and not used (yet)

Licences were read from each model's Sketchfab page / API (`license` field) on 2026-12-05.

| Model | Licence | Status |
|---|---|---|
| [Reticulated Giraffe – Rigged & Animated](https://sketchfab.com/3d-models/reticulated-giraffe-rigged-animated-b8a7cf34d2614b8c93e76d5300f9aaaa), AnimalAnimator | CC BY 4.0 — acceptable | Not included: Sketchfab only serves the download to a signed-in account (the download API answers 401 without a token), so it could not be fetched from the build machine. The giraffe stays procedural. |
| [Zebra](https://sketchfab.com/3d-models/zebra-ca72c919f935418484b4f275c149981c), kenchoo | **CC BY-NC-ND 4.0 — not acceptable** (non-commercial, no derivatives; packing it into LODs is a derivative) | Rejected. An earlier note listed it as CC BY 4.0; that was wrong. |
| [Zebra – Rigged](https://sketchfab.com/3d-models/zebra-rigged-5d6ff2749afc438b9989f91ecb242574), NoaSeller (rigging of [hendrikReyneke's "Zebra"](https://skfb.ly/osDGO), CC BY 4.0) | CC BY 4.0 — acceptable | The intended replacement for the zebra, 12.3k triangles, 17 clips. Same login wall as the giraffe; the zebras stay procedural. |

Both acceptable models can be added through the same pipeline once their GLB files are available (download from a signed-in Sketchfab account, then `tools/glbpack/serengeti.mjs` + `ktx.mjs` and an entry in `MODELS` in `src/serengeti/56-models.js`). Their credits must be added to the table above.

## Sound

| Sound | Source | Licence |
|---|---|---|
| Open-plain air, gusting wind (`dCalm`, `dWnd`) | The desert's Freesound field recordings, listed in [desert-audio.md](desert-audio.md) | CC0 1.0 |
| Rain beds, thunder (`dRn`, `dRn2`, `dTh1`–`dTh5`) | As above | CC0 1.0 |
| Crickets, frogs (`dOk1`–`dOk4`, `dOc1`–`dOc3`, `dFr1`–`dFr6`) | As above | CC0 1.0 |
| Elephant rumble, lion roar and grunts, zebra bark, wildebeest grunt, crane honk, roller call | Synthesised at runtime in `src/serengeti/92-audio.js` | Original to this project |

The recorded files are the same bundled `assets/audio/` files the desert plays. The Serengeti only references them by key and does not change them.

## Code

three.js r160 (MIT) is bundled in `src/app.js`, as it is for the other scenes. The elephant is loaded with the desert's vendored loader bundle in `assets/vendor/` (three.js r169 GLTFLoader, KTX2Loader and SkeletonUtils, MIT; meshoptimizer decoder, MIT; Basis Universal transcoder, Apache 2.0), used unchanged.
