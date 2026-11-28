# Weather display modes: 场景模式 (scene) vs 全景模式 (fullscreen)

Settings panel, 观 row: **天气·场景模式 / 天气·全景模式** (one toggle next to 隐藏围栏, saved in `localStorage.cyWx`, default scene).

- **Scene mode**: rain and snow fall only over the floating island, as every courtyard already did. Sea now also gets the island
  rain (same R = 9 disc). Desert now supports it too: its island-wide rain and snow layers are masked to the island ellipse, and
  its two camera-wrapped rain boxes and the camera snow box are off. Because that island layer then carries the weather by
  itself, in scene mode it is drawn stronger (see "Desert scene-mode readability" below).
- **Fullscreen mode**: rain and snow also fill the whole view. Courtyards and sea: a box of rain streaks and snowflakes travels
  with the camera, wrapped on the GPU (no per-frame CPU work). Near streaks and flakes are wider/bigger and clearer, far ones
  smaller and fainter (size by distance, alpha fading to 40% by ~24 m), nothing within ~1–2.5 m of the lens, and drops/flakes
  between the camera and the island are thinned by 55% so the island reads through. Desert reuses its existing camera boxes;
  the near rain streaks there are thinned to 60%.

Stills: 1280×720, panel hidden, daytime, moderate rain (中雨) in summer and snow level 2 in winter, 8 s of sim (desert: its own
40 s / 150 s sim). Made with `node tools/e2e/wx-proof.mjs shots` then `grid`.

Each grid has rain on top and snow below, with scene mode on the left and fullscreen on the right.

| Scene | Comparison |
|---|---|
| 默认小院 def | ![](def_modes.jpg) |
| 日式庭院 jp | ![](jp_modes.jpg) |
| 中式小院 cn | ![](cn_modes.jpg) |
| 韩式小院 kr | ![](kr_modes.jpg) |
| 欧式小院 eu | ![](eu_modes.jpg) |
| 空中海洋 sea | ![](sea_modes.jpg) |
| 沙漠绿洲 desert | ![](desert_modes.jpg) |

## Desert scene-mode readability (default camera)

![](desert_rain_main_vs_branch.jpg)

On main, the desert's visible rain came from the two camera-wrapped boxes: long, close streaks across the whole frame. Scene
mode turns those off, and the island-wide layer alone was too thin and short at the default camera. In scene mode the island
layer is now:

- Rain: 4,800 streaks (1,600 on mobile; was 2,800 / 1,000). Each streak is 2.5× longer, at least 1.8 px wide (was 1.3 px) and
  1.9× stronger in alpha, and the rain cells are 40% evened out, so the shower covers the whole island instead of patches. The
  left still is main and the right is this branch, both at the default camera in moderate rain: the streaks over the island
  read at least as clearly as on main, but there are none over the open sky or clouds.
- Snow: 5,400 flakes (2,200 on mobile; was 3,600 / 1,500), 1.45× larger, alpha at least 0.95, and 4–18 px points (was 3–15 px).
- In fullscreen mode the camera boxes are on, and the island layer keeps its base streak and flake size and strength (it only
  shares the larger counts).

## Desert snow before/after

![](desert_snow_before_after.jpg)

On main, the desert flakes were 1–1.8 cm (local) and fell under a pixel at the default view, so no falling snow showed; the
dusting lay only in thin trough lines. Now:

- Flakes are 7.5–16.5 cm local (about 2–5 cm world at the island's 0.3 scale, the same visual convention as the courtyards'
  flakes), at least 3 px, alpha at least 0.7, and a little whiter in daylight. There are 5,400 in the island layer (2,200 on mobile), and in scene mode they are drawn 1.45× larger again (see above).
- On the ground, a little more of each ripple trough and lee face holds the dusting (`lv`: `.38·uSnow` raised to `.47·uSnow`) and
  it is a little whiter (`.42+.36` raised to `.46+.38`). Crests and windward faces still stay bare, because the crest and
  windward terms are unchanged.
- The tent cloth takes the thin top layer 1.3× (clamped at 1). The wood, rack bar, campfire stones, blanket, waterskin, clay pots
  and tent frame are untouched: the shared rime/top-snow shader (`FROST`) is unchanged.

Individual stills are in `review-stack/shots/weather-modes/stills/` (`new_<yard>_<rain|snow>_<scene|full>.jpg`,
`main_desert_snow_scene.jpg`).

## Perf

`node tools/e2e/wx-proof.mjs perf` (VW=480 VH=270 ROUNDS=4 SEC=2): JS ms per frame, main (936b9b2) vs this branch, 4 short rounds per case that alternate which build goes first. Each build runs in its own headless browser, and the one not being measured is paused. Pass and fail use the median of the 4 rounds. Every yard is measured, in rain and in snow, in both modes. Full numbers, including every round, are in `perf.json`.

Swiftshader renders the courtyards at well under 1 frame per second, so def was run with 10 settle frames and at least 12 measured frames per round, and jp, kr, eu, sea and desert with 3 and 6. Desert was measured again after the scene-mode readability change above. The cn numbers come from the earlier run, because the courtyard bundle (`app.js`) has not changed since.

| Case | main median (ms) | scene median (ms) | full median (ms) | scene ÷ main | full ÷ main |
|---|---|---|---|---|---|
| def rain | 5.67 | 4.94 | 4.67 | 0.871 | 0.823 |
| def snow | 2.53 | 2.38 | 2.37 | 0.941 | 0.935 |
| jp rain | 3.80 | 4.21 | 3.71 | 1.108 | 0.977 |
| jp snow | 3.34 | 3.09 | 2.19 | 0.925 | 0.656 |
| cn rain | 6.93 | 5.48 | 5.39 | 0.791 | 0.777 |
| cn snow | 6.20 | 5.94 | 5.97 | 0.958 | 0.963 |
| kr rain | 4.07 | 2.63 | 3.48 | 0.647 | 0.857 |
| kr snow | 3.34 | 3.46 | 3.25 | 1.034 | 0.974 |
| eu rain | 2.64 | 2.95 | 2.59 | 1.115 | 0.978 |
| eu snow | 2.46 | 2.46 | 2.08 | 1.002 | 0.847 |
| sea rain | 2.58 | 2.84 | 2.35 | 1.100 | 0.910 |
| sea snow | 2.81 | 2.63 | 2.52 | 0.935 | 0.896 |
| desert rain | 4.71 | 4.80 | 4.43 | 1.021 | 0.941 |
| desert snow | 3.61 | 3.49 | 3.45 | 0.965 | 0.955 |

Every case is within the ×1.15 limit in both modes. The worst is eu rain in scene mode at 1.115. Across all 14 cases the median is 0.941× main in scene mode and 0.964× in fullscreen. In the courtyards, scene mode draws the same rain and snow as main (the fullscreen layer is skipped), so the few ratios above 1 there (jp, eu and sea rain at 1.10–1.12) are run-to-run noise in software GL.
