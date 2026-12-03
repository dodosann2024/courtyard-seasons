# Serengeti scene — assets and licences

The Serengeti (`/serengeti/`, source in `src/serengeti/`) downloads no models, textures or generated assets.

## Models

None. Every animal is modelled and rigged in code (`src/serengeti/50-anim-core.js`, `52-species.js`). Each one is a set of signed-distance primitives meshed by surface nets, skinned to its own bone set, and animated by the gait, inverse-kinematics and behaviour code in `57-agents.js` and `58-birds.js`. The terrain, grass, trees, kopje, pond, rain and butterflies are procedural too. No paid or AI generation service (such as Tripo) was used, and no third-party GLB is included.

## Sound

| Sound | Source | Licence |
|---|---|---|
| Open-plain air, gusting wind (`dCalm`, `dWnd`) | The desert's Freesound field recordings, listed in [desert-audio.md](desert-audio.md) | CC0 1.0 |
| Rain beds, thunder (`dRn`, `dRn2`, `dTh1`–`dTh5`) | As above | CC0 1.0 |
| Crickets, frogs (`dOk1`–`dOk4`, `dOc1`–`dOc3`, `dFr1`–`dFr6`) | As above | CC0 1.0 |
| Elephant rumble, lion roar and grunts, zebra bark, wildebeest grunt, crane honk, roller call | Synthesised at runtime in `src/serengeti/92-audio.js` | Original to this project |

The recorded files are the same bundled `assets/audio/` files the desert plays. The Serengeti only references them by key and does not change them.

## Code

three.js r160 (MIT) is bundled in `src/app.js`, as it is for the other scenes.
