# Weather display modes: 场景模式 (scene) vs 全景模式 (fullscreen)

Settings panel, 观 row: **天气·场景模式 / 天气·全景模式** (one toggle next to 隐藏围栏, saved in `localStorage.cyWx`, default scene).

- **Scene mode**: rain and snow fall only over the floating island, as every courtyard already did. Sea now also gets the island
  rain (same R = 9 disc). Desert now supports it too: its island-wide rain and snow layers are masked to the island ellipse, and
  its two camera-wrapped rain boxes and the camera snow box are off.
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

## Desert snow before/after

![](desert_snow_before_after.jpg)

On main, the desert flakes were 1–1.8 cm (local) and fell under a pixel at the default view, so no falling snow showed; the
dusting lay only in thin trough lines. Now:

- Flakes are 7.5–16.5 cm local (about 2–5 cm world at the island's 0.3 scale, the same visual convention as the courtyards'
  flakes), at least 3 px, alpha at least 0.7, and a little whiter in daylight. There are 3,600 in the island layer (1,500 on mobile).
- On the ground, a little more of each ripple trough and lee face holds the dusting (`lv`: `.38·uSnow` raised to `.47·uSnow`) and
  it is a little whiter (`.42+.36` raised to `.46+.38`). Crests and windward faces still stay bare, because the crest and
  windward terms are unchanged.
- The tent cloth takes the thin top layer 1.3× (clamped at 1). The wood, rack bar, campfire stones, blanket, waterskin, clay pots
  and tent frame are untouched: the shared rime/top-snow shader (`FROST`) is unchanged.

Individual stills are in `review-stack/shots/weather-modes/stills/` (`new_<yard>_<rain|snow>_<scene|full>.jpg`,
`main_desert_snow_scene.jpg`).

## Perf

`node tools/e2e/wx-proof.mjs perf` (VW=480 VH=270 SCENES=cn,desert ROUNDS=4 SEC=2): JS ms per frame, main vs this branch rebased on #182, 4 rounds alternating which build goes first. Each build runs in its own headless browser, and the one not being measured is paused. cn stands for the courtyards (they share one weather code path); sea uses the same layer. Full numbers are in `perf.json`.

| Case | main median (ms) | scene median (ms) | full median (ms) | scene ÷ main | full ÷ main |
|---|---|---|---|---|---|
| cn_rain | 6.932 | 5.482 | 5.386 | 0.791 | 0.777 |
| cn_snow | 6.204 | 5.943 | 5.975 | 0.958 | 0.963 |
| desert_rain | 4.713 | 3.227 | 3.373 | 0.685 | 0.716 |
| desert_snow | 3.514 | 3.427 | 3.02 | 0.975 | 0.859 |

Worst median ratio is 0.975, within the ×1.15 limit in both modes. Desert rain is cheaper in scene mode because the two camera rain boxes are not drawn. Main's desert-snow mean is skewed by one 142.7 ms sample (its snow material being built), which is why the medians are used.
