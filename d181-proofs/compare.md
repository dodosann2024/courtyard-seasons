# d181 — desert snow from the sky, desert night weather, readability, mobile rain cost

All shots come from the final built bundle (`assets/desert.7e72aed2af.js`), with the settings panel hidden and the scene frozen (`debug=1`).
"main" is `5a40819`. Generated with `node tools/e2e/d181-proof.mjs night,snow,snowm,wind,clip` then `grid`, run once with `DIR=/tmp/wx-main TAG=main_` and once on the branch.

## Metrics

| Check | main | branch | Target |
|---|---|---|---|
| Scene-mode snow: where flakes spawn | 2–8 m above the sand (mid-air) | 16–84 m above the island, falling to the sand | Fall from the sky like the courtyards |
| Night snow flake colour (linear RGB) | ≈ (0.10, 0.12, 0.15), near black | ≈ (0.37, 0.43, 0.54), moonlit blue-white | Not black |
| Night sandstorm dust colour | ≈ (0.03, 0.02, 0.01), black specks | Moonlit sand tone | Not black |
| Night hail / steam | Dark grey | Moonlit | Not black |
| Snow readability at the default camera: flake pixels over white sand | 1084 (0.88 %), mean ΔL 0.23 | 3031 (2.45 %), mean ΔL 0.56 | Clearly readable |
| Rim sand darker than 88 % of the median, wind 0.5 | 19.0 % | 20.4 % (mean pixel diff 2.5/255: animals and sandfalls only) | Unchanged |
| Same, wind 0.8 | 17.3 % | 21.1 % | Breakup clearly visible |
| Same, wind 1.0 | 15.8 % | 19.6 % | Breakup clearly visible |
| Desktop JS ms/frame, desert rain (scene / full) | 5.50 | 4.60 / 4.99 (×0.84 / ×0.91) | ≤ ×1.15 |
| Desktop, desert snow (scene / full) | 3.72 | 3.61 / 3.48 (×0.97 / ×0.94) | ≤ ×1.15 |
| Mobile (iPhone 13 emulated), desert rain, 4 rounds | 4.74 | 5.20 / 4.83 (×1.10 / ×1.02) | ≤ ×1.15 |
| Mobile, desert rain, 6 rounds | 4.28 | 3.66 / 3.64 (×0.86 / ×0.85) | ≤ ×1.15 |
| Mobile, desert snow (4 / 6 rounds, scene) | 3.94 / 3.88 | ×1.05 / ×0.93 | ≤ ×1.15 |

Perf numbers are medians of alternating main/branch runs (main, branch scene, branch full, then the order reversed) on headless swiftshader Chrome, after 10 s (desktop) or 20 s (mobile) of shader warm-up per mode. Run-to-run spread on mobile is about ±20 %, which is why the 4-round and 6-round rain runs disagree; both are inside ×1.15. Raw numbers are in `perf.json`.

## What changed

- **Snow from the sky (scene mode).** Snow flakes now fall in two bands, from 84 m and from 16 m above the island, and fade in at the top. The island ellipse mask and the fade below the rim keep them over the island, as in the courtyards. Fullscreen mode is unchanged: it still fills the view.
- **Night weather.** Flakes, sandstorm dust, hail and steam now take their night colour from the moon light, so they read as moonlit blue-white instead of black. Snow cover on the sand keeps more of its brightness at night (`*mix(1.,.54+.3*snM,uNight)`). Rain, fog, overcast, clear, frozen pond and after-rain wet sand were already lit correctly at night and are unchanged.
- **Snow readability.** Flakes are larger near the camera, a little more opaque, and have a soft cool-grey rim, so they show up against the white sand without glowing.
- **Wind 0.8–1.0 breakup.** The breakup noise is coarser and its threshold lower as wind goes from 0.6 to 1, and the broken-up patches pick up a little of the wet-sand tone. Everything stays behind the existing `bk` gate, so it is off at wind ≤ 0.5, in rain, after rain, at night and when frozen.
- **Mobile rain cost.** Mobile rain uses 1100 / 1200 / 1800 drops in the far / near / mid layers (was 1600 / 2000 / 3000) and 300 splashes (was 450). Drops are slightly larger and more opaque to keep the same look.

## Images

- `night_matrix_main_vs_branch.jpg`: every desert weather at night, scene and fullscreen mode, main on the left and the branch on the right.
- `snow_before_after.jpg`: snow from the side (day and night) and from the default camera.
- `snow_readability.jpg`: 3× crop of the default camera over snow-covered sand.
- `wind_before_after.jpg`: wind 0.5 / 0.8 / 1.0 at the default camera, plus a 3× crop around the pond.
- `snow_side_night_clip.mp4`: 4 s time-lapse (4×) of night snow falling from the sky onto the island, scene mode.

## Unchanged

Ostrich (`ostrich_v2ag`), the 54 sandfall streams, wood/rackBar/campfire stones, blanket, waterskin, clay pots, tent frame, paused skipping stones, agama captions, wind-blown sand, dune change, rain, the #180/#181 mobile fixes, the #183 mode toggle and the #182 crab shuffle. No meshes were added; only weather particle shaders and colours changed.
