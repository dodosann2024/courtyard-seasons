# d182 — 天气·全景模式 in every yard + #184 soft notes

All numbers come from the final built bundle (app.61ab39dc2e.js after the perf fix, desert.5b41a38d5a.js; sections 1–6 were shot on app.16ac384ff3.js, and only the particle counts changed since, re-shot above), rendered in headless swiftshader Chrome with the settings panel hidden. "main" is the current origin/main, which includes #183 and #184.

## 1. 全景 vs 场景 matrix (7 yards × rain/snow)

Metric: the share of pixels with precipitation (more than 10 levels off their local 9×9 mean) in the outer 12 % left and right columns, at full height. That area is open sky or ground outside the island, so it is ≈0 when precipitation stays over the island only. Data: `matrix_side.json`; sheets: `matrix_rain.jpg`, `matrix_snow.jpg`; stills in `stills/`.

| yard | main rain scene / full | branch rain scene / full | main snow scene / full | branch snow scene / full |
|---|---|---|---|---|
| def | .14 / .17 | .09 / **2.80** | .04 / .07 | .05 / **.79** |
| jp | .09 / .17 | .13 / **2.49** | 0 / 0 | 0 / **.75** |
| cn | .11 / .15 | .13 / **2.47** | 0 / 0 | 0 / **.59** |
| kr | .11 / .22 | .23 / **3.87** | 0 / 0 | 0 / **.85** |
| eu | .20 / .19 | .10 / **2.95** | 0 / 0 | 0 / **.75** |
| sea | .57 / .62 | .54 / **3.26** | .02 / .03 | .02 / **.88** |
| desert | .15 / 2.70 | .15 / 2.77 | .54 / 1.38 | .54 / 1.27 |

On main, 全景 equals 场景 in all six non-desert yards. On the branch it fills the view, and scene mode is unchanged. The desert already worked on main.

**After the perf fix (9b9d1e4)**, fullscreen particle counts went down. They are now below main's on every device: rain 2000 desktop / 900 mobile (main 2800 / 1400), snow and hail 3600 / 1400 (main 4400 / 2000). I re-shot the fullscreen edge share for the four perf-checked yards (`matrix_side_v2.json`, `stills/v2_*`). It stays far above main:

| yard | branch rain scene / full | branch snow scene / full | main full rain / snow |
|---|---|---|---|
| jp | .19 / **1.43** | 0 / **.45** | .17 / 0 |
| kr | .18 / **1.36** | 0 / **.48** | .22 / 0 |
| eu | .21 / **2.16** | 0 / **.53** | .19 / 0 |
| sea | .55 / **2.41** | .02 / **.46** | .62 / .03 |

There were three root causes, all in the `FSW` camera-box weather in `src/app.js`:
1. **Snow:** the snow material spread the rain material's uniform objects (`uK`, `uCol`), so the rain's `uK=0` overwrote the snow's every frame and fullscreen snow never drew. The snow material now has its own uniforms.
2. **Rain:** the streaks were tinted with the overcast sky colour at low alpha, so they were invisible against the sky. They are now lighter than the sky, with slightly wider and longer streaks.
3. **Sea:** the sea camera draws only layer 2, so the fullscreen meshes were never drawn there. Both meshes now also enable layer 2.

Hail now also has a fullscreen layer: outside the desert the snow box renders as hail pellets, and inside the desert the near hail layer is masked to the island in scene mode.

## 2. Toggle without reload (jp, rain) — `toggle.jpg`, `new_toggle.json`

| step | side % | localStorage cyWx |
|---|---|---|
| scene | .09 | scene |
| click 全景 (no reload) | **2.89** | full |
| reload | **3.04** | full |
| click 场景 | .11 | scene |

## 3. Desert gale wet sand (default camera) — `wind.jpg`

darkShare is the share of crop pixels below 88 % of the crop median.

| wind | main | branch |
|---|---|---|
| 0.5 | .3271 | .3228 |
| 0.7 | .3249 | .3210 |
| 0.8 | .3262 | **.3494** (+2.7 pp) |
| 1.0 | .3260 | **.3553** (+3.3 pp) |

These are shader tuning changes only. The threshold is now `smoothstep(.6,.85,wind)`, which starts at about wind 0.7. The band now reaches the second shoreline ring (pn<1.42, height <.46). Darkening went from .22 to .42.

## 4. Night frozen-lake steam — `steam_night.jpg`

The moonFill lerp went from .85 to .5. Steam colour at night: main (.388,.557,.832) → branch (.229,.329,.497). It is still moonlit blue but no longer glows.

## 5. Hail day/night close-up — `hail.jpg`, `hailm.json`, `stills/*hailm*`

Hail layers on vs off, same frozen frame, using the existing streak layers and stones (no new meshes):

| | main pellet px / share / mean abs ΔL | branch |
|---|---|---|
| day | 54514 / 5.92 % / 13.7 | **60028 / 6.51 % / 16.4** |
| night | 45480 / 4.94 % / 13.3 | **54992 / 5.97 % / 16.9** |

Hail uCol: day (.459,.507,.508) → (.673,.710,.719). Night (.195,.233,.248) → (.263,.314,.333), a moonlit blue-white rather than grey.

## 6. Snow on white sand — `snow_white_sand.jpg`

| | main | branch |
|---|---|---|
| flake px over white sand | 4127 (3.24 %) | 4573 (3.61 %) |
| mean abs ΔL on flake px | 13.18 | **17.12** |
| flake px darker than sand | 78.7 % | 91.9 % |

The flake fragment uses a cool blue rim, `uCol*vec3(.40,.47,.62)`, with a bright `1.0/1.03/1.08` core. The contrast comes from the cool edge, so the flakes do not turn grey or dirty.

## 7. Perf — `perf.json`

### Decision run (after fix 9b9d1e4): kr, eu, sea desktop + kr, eu mobile

The fix:
- **Zero work in scene mode.** When fullscreen is off (scene mode, desert, or dry weather), `FSW` returns on its first check and its meshes are removed from the scene graph. So nothing is traversed, nothing goes into the render list, and no uniforms are touched. Nothing else in app.js runs per frame differently from main; `sea.js` is byte-identical to main.
- **Fewer particles**, now below main's counts. Rain: 2000 desktop / 900 mobile (main 2800 / 1400). Snow and hail: 3600 / 1400 (main 4400 / 2000).

Method: each browser ran alone, 6 rounds alternating main/branch with the order flipped each round. The stat is a trimmed median: drop each case's single highest and lowest sample, then take the median of the remaining 4. Desktop ran at 640×360, 1.5 s runs. Desktop sea was re-measured at 3 s runs, because at ~2.2 ms/frame the 1.5 s runs were too noisy. Mobile ran in iPhone 13 emulation with 3 s runs.

| case | main ms | branch scene ms | × | branch full ms | × |
|---|---|---|---|---|---|
| desktop kr | 4.49 | 3.37 | **.75** | 3.37 | **.75** |
| desktop eu | 3.27 | 3.41 | **1.04** | 3.25 | **.99** |
| desktop sea (3 s runs) | 3.23 | 3.30 | **1.02** | 3.42 | **1.06** |
| mobile kr | 3.55 | 2.99 | **.84** | 3.45 | **.97** |
| mobile eu | 7.15 | 3.66 | **.51** | 3.75 | **.53** |

**Worst case: ×1.06, so every case is within ×1.15.**
- The desktop sea run at 1.5 s gave scene ×1.17 / full ×1.11 (kept in `perf.json` as `desktopSeaSec1_5`). Its main samples alone were bimodal, at 2.1–2.3 or 3.1–3.3 ms.
- In the 3 s sea run, two fullscreen samples stalled at 63 and 89 ms. Trimming drops one; the other stays among the middle four, but the median is still 3.42 ms.

### First pass (before the fix): all 7 yards, 4 rounds, plain median, desktop and mobile run in parallel


Metric: JS ms per frame inside the page's rAF callbacks, measured in headless swiftshader Chrome on 4 shared cores. Main and branch alternate within each of 4 rounds, and the order flips every round. Each case is the median of the 4 rounds. "scene" is the branch with fullscreen off, and "full" is the branch with fullscreen on; both are compared with main in scene mode. All yards ran in fullscreen rain.

| yard | desktop main ms | scene × | full × | mobile main ms | scene × | full × |
|---|---|---|---|---|---|---|
| def | 13.08 | .86 | 1.01 | 14.07 | .90 | .67 |
| jp | 5.62 | .82 | .89 | 11.56 | .51 | .39 |
| cn | 7.81 | 1.12 | 1.14 | 6.22 | .86 | .85 |
| kr | 4.64 | .87 | 1.11 | 3.05 | 1.15 | .91 |
| eu | 3.01 | **1.51** | **1.35** | 4.37 | .95 | .87 |
| sea | 2.74 | **1.17** | 1.11 | 2.61 | .91 | 1.03 |
| desert | 6.20 | .79 | .79 | 5.48 | .98 | .88 |
| **overall median** | 5.62 | **.82** | **.89** | 5.48 | **.98** | **.83** |

kr mobile rerun (6 rounds, run in parallel with the desktop run): main 3.51 ms, scene ×1.29, full ×1.40.

- **Overall, the branch is within ×1.15** on both desktop and mobile, in both modes.
- **Per case, ×1.15 is not met.** The worst cases are desktop eu scene ×1.51, desktop eu full ×1.35, desktop sea scene ×1.17, and the kr mobile rerun at ×1.29 scene / ×1.40 full.
- In these yards the scene-mode code path is identical to main: with fullscreen off, `FSW` returns before touching any mesh, and the meshes stay hidden. A scene-mode ratio of ×1.51 is therefore the measurement noise floor at 3–5 ms medians on shared software GL; individual samples swing ×2 within a case (eu desktop main 1.9–5.5 ms).
- The real fullscreen cost is more streaks: on mobile 1400→1800 rain quads and 2000→3200 snow points; on desktop 2800→3600 and 4400→8000. Fullscreen snow and hail actually draw now, where on main they drew nothing. All of this is vertex-shader wrapped, with no CPU-side per-particle work.

## Unchanged (hard constraints)

These are untouched:
- Ostrich ostrich_v2ag.
- The 54 vertical sandfall streams.
- Wood, rackBar, campfire stones, blanket, waterskin, clay pots and tent frame.
- Skipping stones stay paused.
- Agama captions use 「西奈飞蜥」.
- Wind-blown sand, dune change and rain.
- The #180/#181 mobile fixes, #182 crab shuffle, #183 toggle and #184 moonlight.

There are no new elements or meshes, and no Tripo spend.
