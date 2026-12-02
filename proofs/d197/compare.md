# d197: first switches of a fresh session on software GL

SwiftShader, desktop 1280x720, a fresh browser per sample, main and branch alternating. The page loads jp; the switches jp->cn, cn->kr, kr->eu follow, each 2 s after the one before has finished.
- **pill on screen**: the first screen frame (CDP screencast) showing the pill, which the test outlines in magenta in both builds.
- **longest still**: the longest time without a new screen frame, from the click to the end of the switch.


## Summary

- **Switch 1, click after the first scene frame (settle 12 s):** pill on screen 0.07 s median (0.07-0.10), main 9.54 s.
- **Switch 1, click 2 s after ready (settle 2 s):** pill on screen 3.0 s median (2.5-3.7), main 17.5 s; longest still 8.6 s, main 13.9 s. The pill DOM is set at 0.01 s, but the session's first scene frame (about 3.7 s of SwiftShader work, queued 0.5 s after ready) is still on the single GPU queue, and headless SwiftShader puts nothing on screen until it is done. This is the floor for a click that early; it is not the late `__cySlow`/`CYpace.T` any more.
- **Switch 2:** pill 0.08 s / 0.12 s median, every round <= 0.19 s; main had 23-38 s outliers (the first pond-reflection render in cn kept the GPU busy outside the paced frames).
- **Switch 3:** 0.15 s median, main 0.22 s.
- Longest still after the pill is up (the switch's own work) is unchanged within noise.

## Census (desert, 6 reads 4 s apart)

main [[2290, 1677744, 54], [2290, 1677744, 54], [2290, 1677744, 54], [2290, 1677744, 54], [2290, 1677744, 54], [2290, 1677744, 54]]
branch [[2289, 1677666, 54], [2289, 1677666, 54], [2289, 1677666, 54], [2289, 1677666, 54], [2289, 1677666, 54], [2289, 1677666, 54]]

Base fingerprint 2287 meshes / 1677540 verts / 54 sandfalls; the desert carries short-lived 2-3 mesh groups that come and go (the d196 census reads 2287, 2290, 2293 on main), and the one-group difference here is one of those. Sandfalls 54 in every read.

## Settle 2 s (click 2 s after ready: the session's first scene frame is still on the GPU)

| switch | build | pill on screen, s (per round) | median | longest still, s (per round) | median | switch done, s (median) |
|---|---|---|---|---|---|---|
| 1 jp->cn | main | 17.61, 17.33, 17.92, 17.95 | 17.77 | 14.1, 13.45, 14.4, 13.93 | 14.02 | 35.35 |
| 1 jp->cn | branch | 2.5, 3.67, 2.62, 3.39 | 3.0 | 8.17, 9.08, 8.35, 8.82 | 8.59 | 35.62 |
| 2 cn->kr | main | 34.97, 0.23, 0.34, 23.52 | 11.93 | 20.57, 7.37, 4.57, 12.95 | 10.16 | 23.53 |
| 2 cn->kr | branch | 0.09, 0.07, 0.07, 0.12 | 0.08 | 4.6, 4.77, 8.53, 4.78 | 4.78 | 16.72 |
| 3 kr->eu | main | 0.21, 0.11, 0.24, 0.25 | 0.22 | 1.52, 1.62, 1.58, 1.6 | 1.59 | 18.58 |
| 3 kr->eu | branch | 0.1, 0.17, 0.24, 0.13 | 0.15 | 1.75, 3.3, 2.08, 1.7 | 1.92 | 18.38 |

## Settle 12 s (click after the first scene frame)

| switch | build | pill on screen, s (per round) | median | longest still, s (per round) | median | switch done, s (median) |
|---|---|---|---|---|---|---|
| 1 jp->cn | main | 9.54, 9.52, 9.54, 9.89 | 9.54 | 9.37, 9.42, 9.43, 9.77 | 9.43 | 29.16 |
| 1 jp->cn | branch | 0.07, 0.07, 0.07, 0.1 | 0.07 | 9.83, 9.28, 9.48, 9.5 | 9.49 | 29.15 |
| 2 cn->kr | main | 0.21, 38.02, 0.23, 0.19 | 0.22 | 4.85, 22.57, 6.57, 4.43 | 5.71 | 17.25 |
| 2 cn->kr | branch | 0.19, 0.09, 0.15, 0.07 | 0.12 | 5.15, 4.72, 4.98, 5.07 | 5.03 | 16.94 |
| 3 kr->eu | main | 0.24, 0.23, 0.25, 0.23 | 0.23 | 1.88, 1.67, 1.67, 1.8 | 1.73 | 19.52 |
| 3 kr->eu | branch | 0.17, 0.15, 0.15, 0.14 | 0.15 | 1.87, 1.87, 1.82, 1.92 | 1.87 | 20.08 |

## Page flip (d195-flip, desktop)

| build | shown | click to curl start, s |
|---|---|---|
| main | 4/4 | 28.34, 18.81, 21.42, 27.96 |
| branch | 4/4 | 28.44, 20.39, 19.84, 27.07 |

## Perf (perf2: NOHOLD=1 DRAWN=1, a fresh page per sample, main and branch alternating, 4 s measured; trimmed median of the per-sample median JS ms per drawn frame; ratio branch/main)

| device | case | samples main/branch | main | branch | ratio |
|---|---|---|---|---|---|
| desktop | kr_rain_full | 4/4 | 13.45 | 13.6 | 1.011 |
| desktop | cn_rain_full | 4/3 | 27.1 | 23.2 | 0.856 |
| desktop | jp_rain_full | 2/2 | 15.15 | 12.2 | 0.805 |
| desktop | desert_hail_scene | 2/2 | 15.25 | 15.1 | 0.99 |
| desktop | desert_sun_scene | 2/2 | 16.05 | 15 | 0.935 |
| mobile | kr_rain_full | 2/2 | 17.8 | 19.2 | 1.079 |
| mobile | cn_rain_full | 2/2 | 21.7 | 21.65 | 0.998 |
| mobile | jp_rain_full | 4/4 | 14.9 | 14.2 | 0.953 |
| mobile | desert_hail_scene | 2/2 | 12.35 | 15.15 | 1.227 |
| mobile | desert_hail_full | 2/2 | 11.2 | 12.9 | 1.152 |
| mobile | desert_sun_scene | 2/2 | 12.75 | 12.5 | 0.98 |
| mobile | jp_rain_full (first run, 2 rounds; over 1.15, so taken again with 4 rounds above) | 2/2 | 10.75 | 13.25 | 1.233 |
| mobile | desert_hail_scene (first run, 2 rounds; over 1.15, so taken again with 4 rounds above) | 2/2 | 12.35 | 15.15 | 1.227 |
| mobile | desert_hail_full (first run, 2 rounds; over 1.15, so taken again with 4 rounds above) | 2/2 | 11.2 | 12.9 | 1.152 |

Filmstrips: `filmstrip_settle2/`, `filmstrip_settle12/` (round 0; main on top, branch below; tiles at -0.1, 0.1, 0.25, 0.5, 1, 2, 4, 8, 16 s after the click; the magenta outline marks the pill and is test-only CSS).
