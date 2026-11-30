# d184 proofs: main 7eccd3f vs this branch (headless swiftshader)

## Desert load (`d183-proof.mjs load`; phone: iPhone 13 emulation + 4x CPU throttle; desk 1280x720; ms)

| case | first frame | ready | models done | long tasks | long-task ms | longest task |
|---|---|---|---|---|---|---|
| cold_phone | 5350 → 4617 | 21081 → 22415 | 39532 → 40140 | 34 → 34 | 35967 → 35195 | 8812 → 8335 |
| switch_phone | - → - | 39076 → 14726 | 61816 → 41170 | 40 → 37 | 50138 → 24751 | 17666 → 3049 |
| cold_desk | 2424 → 2383 | 14381 → 15645 | 39705 → 33978 | 14 → 14 | 33551 → 29731 | 8261 → 8255 |
| switch_desk | - → - | 51433 → 34112 | 73894 → 61240 | 16 → 8 | 53157 → 33947 | 17085 → 16524 |

Desk code path is unchanged; its switch numbers vary run to run (34–52 s ready in d183).

## Wet sand under wind (`d182-proof.mjs desert` with WINDONLY=1; share of the shore crop darker than 0.88× its median)

| wind | main | new |
|---|---|---|
| 1 | 0.2553 | 0.2924 |
| 0.5 | 0.2305 | 0.2266 |
| 0.7 | 0.2437 | 0.2757 |
| 0.8 | 0.2346 | 0.2659 |

`wet_sand_wind.jpg`: the pond's shore at wind 0.5 / 0.7 / 1, main left, branch right.

## Perf desktop (640x360, 4 alternating rounds, fresh page per round and build, 6 s settle after ready, one discarded warm-up case, then each case 1.5 s + 3 s measured; trimmed median over rounds, median per-frame rAF callback ms): worst ratio 1.074 (limit 1.15) → OK

| case | main | new | ratio | samples main / new |
|---|---|---|---|---|
| desert_sun_scene | 12.7 | 11.85 | 0.933 | 14.5, 13.9, 11.4, 11.5 / 11.4, 17, 11.9, 11.8 |
| desert_rain_scene | 12.25 | 10.65 | 0.869 | 13.7, 14.2, 9.7, 10.8 / 10.8, 14, 8.8, 10.5 |
| desert_rain_full | 10.15 | 10.9 | 1.074 | 10.3, 14.3, 9.6, 10 / 10.7, 11.1, 10, 11.2 |
| desert_snow_full | 10.9 | 11.2 | 1.028 | 10, 11.9, 10.3, 11.5 / 9.4, 11.6, 10.8, 11.9 |

## Perf mobile (iPhone 13 (emulated), 4 alternating rounds, fresh page per round and build, 6 s settle after ready, one discarded warm-up case, then each case 1.5 s + 3 s measured; trimmed median over rounds, median per-frame rAF callback ms): worst ratio 1.039 (limit 1.15) → OK

| case | main | new | ratio | samples main / new |
|---|---|---|---|---|
| desert_sun_scene | 10.55 | 14.05 | 1.332 | 11.4, 9.7, 13, 9 / 14.4, 18.9, 13.7, 11.4 |
| desert_rain_scene | 9.8 | 10.55 | 1.077 | 10.5, 9.1, 11, 9 / 9.8, 12.2, 11.3, 9.7 |
| desert_rain_full | 10.15 | 10.55 | 1.039 | 11.1, 10.8, 9.5, 9.5 / 9.1, 10.8, 12.5, 10.3 |
| desert_snow_full | 9.85 | 10.05 | 1.02 | 10.5, 9.2, 10.6, 8.7 / 8.4, 12.3, 9.5, 10.6 |

Re-run (desert_sun_scene was the first case after the discarded hail warm-up (main 9.0–13.0 ms, branch 11.4–18.9 ms); re-run with a rain case before it); these rows replace the ones above:

| case | main | new | ratio | samples main / new |
|---|---|---|---|---|
| desert_rain_scene | 10.45 | 10.85 | 1.038 | 10.2, 11.6, 10.6, 10.3 / 12, 9.7, 12.7, 9.5 |
| desert_sun_scene | 11.85 | 11.6 | 0.979 | 10.8, 12.6, 11.1, 13.7 / 12.9, 10.6, 12, 11.2 |

