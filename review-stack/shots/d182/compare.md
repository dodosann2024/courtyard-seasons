# d182 — 天气·全景模式 in every yard + #184 soft notes

All numbers come from the final built bundle (app.16ac384ff3.js, desert.765e66ac4f.js), rendered in headless swiftshader Chrome with the settings panel hidden. "main" is the current origin/main, which includes #183 and #184.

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

PERF_PLACEHOLDER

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
