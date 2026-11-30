# d186 proofs (main c1d673a, live app.ba6e947023): fullscreen snow levels, evenness, flake size, desert load

Headless Chrome, swiftshader, 4-core VM. Desktop 1280x720, phone 390x844 (iPhone 13 UA).
Weather pixels: the same frame with the fullscreen weather layer drawn and not drawn, |grey diff| > 10, page clock frozen during
the shots (`tools/e2e/d186-even.mjs`, FREEZE=1 NSETS=2) so the swaying scene is not counted. Raw numbers: `evenness_size.json`.
"main" below is the merge base before #189 (3eeabd4); "d186" is #189 as merged.

## 1. Desert fullscreen 霜冻 / 薄雪 / 小雪 (desktop, day, overcast; sheet `desert_frost_thin_small_full.jpg`)

| level | drawn (desk / phone) | look | point size | opacity | fall speed | precip px % | blob median / p90 px |
|---|---|---|---|---|---|---|---|
| 霜冻 | 120 / 72 | four-armed ice glint, ice-blue tint, twinkles | 6-11 px glint (720p), thin arms | peak 0.77, twinkle 0.3-1 (mean ~0.45) | 0.22 | 0.40 (about half is palm sway in two cells; glints ~0.2) | 2 / 7 |
| 薄雪 | 360 / 204 | soft flakes | flake size x1.3 (cap 20 px) | 0.93 | 0.7 | 1.51 | 3 / 35 |
| 小雪 | 780 / 444 | bigger, denser flakes | flake size x1.55 (cap 23 px) | 1.0 | 0.9 | 3.97 | 5 / 40 |

Before #189 the reviewer measured 0.80 % vs 0.85 % for 霜冻 vs 薄雪; now 0.40 / 1.51 / 3.97 %, and frost is a different shape.
Courtyard levels unchanged (小雪 0.8, 中雪 0.95, 大雪 1.1, 暴雪 1.15 flake size; monotonic counts, d185 sheets).

## 2. Evenness: 12-cell CV (3 rows x 4 columns), target <= 0.30

| case | main | d186 | per frame (d186) |
|---|---|---|---|
| desktop jp fullscreen rain (中雨) | 0.152 | **0.136** | 0.20, 0.12 |
| desktop desert fullscreen hail | 0.179 | **0.188** | 0.225, 0.203 |
| phone jp fullscreen rain | 0.210 | 0.247 | 0.275, 0.278 (main 0.317, 0.245) |
| phone desert fullscreen hail | 0.198 | 0.202 | 0.265, 0.202 (main 0.199, 0.307) |

Both desktop cases are within 0.30. With the clock not frozen, desktop jp rain reads 0.39-0.40 on main and d186 alike: the swaying
bamboo and tree in the four centre cells, not the rain. That is most likely what the 0.49 -> 0.55 reading was.

Phone, 8-column CV (the metric of the d185 .129 / .105 figures):

| case | d185 figure | main, this harness | d186, this harness |
|---|---|---|---|
| phone desert hail | 0.129 | 0.117 | 0.141 |
| phone jp rain | 0.105 | 0.182 | 0.146 |

The d185 figures came from an unfrozen 3-set run, so they don't compare directly; main itself reads 0.182 for jp rain here.
With the same method, jp rain improved and desert hail went from 0.117 to 0.141. With only two frame sets each, that gap is
within the frame-to-frame spread (per-frame 12-cell CV for main hail: 0.199 / 0.307). It has not been re-run with more frame sets.

## 3. Default yard vs kr fullscreen flake size (snow, moderate level; blob median / p90 px)

| view | main def | main kr | d186 def (x1.25) | d186 kr |
|---|---|---|---|---|
| desktop | 5 / 31 | 5 / 37 | 4 / 42 | 5 / 41 |
| phone | 4 / 39 | 6 / 43 | 5 / 52 | 5 / 41 |

The p90, which is the size of the near flakes people notice, now matches on desktop (42 vs 41). On phone the default yard is a
little larger than kr (52 vs 41).

## 4. Desert switch (jp -> desert button) and cold load (`tools/e2e/d186-load.mjs load`, no profiler, waits capped at 180 s)

Times in seconds from navigation (cold) or from the click (switch). ready = animals placed, models = every desert model parsed.

| case | main ready / models | d182 |
|---|---|---|
| desktop cold /desert/ | 14.1 / 36.1 (first frame 2.4) | >180 s capped |
| desktop switch jp -> desert | 34.3 / 61.0 | >180 s capped |
| phone cold /desert/ (4x CPU) | 19.2 / 37.9 (first frame 4.5) | >180 s capped |
| phone switch jp -> desert (4x CPU) | 14.6 / 37.3 | >180 s capped |

Main values are a single run each (the 30-minute budget allowed one round), so they are not medians of 3.
d182 timed out on the desktop switch in three separate attempts: the profiled harness (`d184-load.mjs`) twice, and
`d186-load.mjs` once, where the desktop cold load went 25 min without a result. It was not retried, and the d182
phone runs were not reached. In the earlier d184 round (d183-proof.mjs, busy machine) main read 51.4 s for the desktop
switch and 39.1 s for the phone switch. Raw numbers: `main_load.json`.
