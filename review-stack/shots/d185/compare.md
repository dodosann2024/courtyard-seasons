# d185 proofs (headless swiftshader)

## Fullscreen levels, jp / cn / kr / eu / sea (`d184-levels.mjs`, SMALL=1 640x360)

Each cell: scene-mode precipitation pixels % / fullscreen precipitation pixels % / particles the fullscreen layer draws. Sheets: `levels_<yard>.jpg`.

| yard | 小雨 | 中雨 | 大雨 | 雷雨 | 小雪 | 中雪 | 大雪 | 暴雪 | 冰雹 |
|---|---|---|---|---|---|---|---|---|---|
| jp | 4.59 / 5.826 / 176 | 12.02 / 9.966 / 464 | 20.726 / 14.479 / 800 | 21.062 / 17.303 / 800 | 4.368 / 2.814 / 281 | 7.645 / 3.681 / 700 | 9.98 / 5.811 / 1189 | 11 / 7.207 / 1399 | 6.712 / 12.957 / 1496 |
| cn | 3.696 / 6.22 / 176 | 11.651 / 10.403 / 464 | 19.584 / 14.859 / 800 | 19.661 / 17.898 / 800 | 4.497 / 3.052 / 281 | 6.885 / 4.668 / 700 | 9.312 / 6.876 / 1189 | 9.745 / 8.309 / 1400 | 6.568 / 13.102 / 1496 |
| kr | 1.926 / 2.925 / 176 | 10.022 / 7.109 / 464 | 19.564 / 11.921 / 800 | 19.361 / 14.616 / 800 | 3.16 / 0.934 / 281 | 6.237 / 2.134 / 700 | 8.929 / 4.268 / 1190 | 9.996 / 5.514 / 1400 | 4.217 / 9.985 / 1496 |
| eu | 3.283 / 4.495 / 176 | 10.906 / 8.093 / 464 | 19.729 / 12.635 / 800 | 20.002 / 15.692 / 800 | 3.528 / 0.962 / 281 | 6.993 / 2.467 / 700 | 10.387 / 5.028 / 1190 | 11.474 / 6.325 / 1400 | 5.199 / 11.319 / 1496 |
| sea | 7.3 / 9.001 / 176 | 14.212 / 11.349 / 464 | 23.506 / 16.119 / 800 | 22.506 / 17.994 / 800 | 11.623 / 11.128 / 281 | 13.63 / 15.794 / 700 | 18.128 / 21.693 / 1189 | 18.444 / 24.034 / 1400 | 5.992 / 14.079 / 1496 |

Fullscreen pixels and particles rise with every level in every yard. Storm keeps heavy rain's count, with 1.25x wider streaks. Scene-mode 小雪 in sea (and the first snow row in any yard) includes the season change still repainting the ground.

## Night overcast (`d183-proof.mjs light`, desk 960x540, mean frame luminance)

| case | d183 | main (#187) | this branch |
|---|---|---|---|
| def_night_sun | 44.11 | 43.62 | 43.62 |
| def_night_rain | 57.55 | 48.76 | 48.76 |
| def_night_snow | 68.54 | 58.43 | 58.43 |
| def_night_hail | 57.76 | 48.08 | 48.08 |
| desert_night_sun | 41.06 | 41.07 | 41.05 |
| desert_night_rain | 32.84 | 30.34 | 27.57 |
| desert_night_snow | 39.89 | 37.29 | 34.67 |
| desert_night_hail | 36.94 | 34.81 | 32.05 |

The default yard path is unchanged since #187. `desert_night_rain_vs_clear.jpg`: this branch's desert, night rain (left) and clear night (right).

## Fullscreen evenness and flake size, phone 390x844 (weather layer drawn vs not drawn in the same frame; 8 column bands)

| case | depth-tested (before #187) | not depth-tested (main) |
|---|---|---|
| desert hail | CV 0.061, edge 1.04, blob med/p90 8/156 px | CV 0.129, edge 0.92, blob med/p90 7/152 px |
| jp rain | CV 0.086, edge 0.95, blob med/p90 4/86 px | CV 0.105, edge 0.93, blob med/p90 4/87 px |
| def snow | - | CV 0.149, edge 0.86, blob med/p90 3/32 px |
| kr snow | - | CV 0.149, edge 1.09, blob med/p90 4/41 px |

## Perf desktop (640x360, perf3: 4 alternating rounds, fresh page per round; base main 8c53739)

| case | main | new | ratio |
|---|---|---|---|
| desert_rain_scene | 13.35 | 12.8 | 0.959 |
| desert_rain_full | 13.95 | 11.9 | 0.853 |
| desert_snow_full | 14.85 | 12.25 | 0.825 |

worst ratio 0.959 (limit 1.15)
