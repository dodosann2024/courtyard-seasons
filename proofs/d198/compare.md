# d198: clear-day long frames and desktop desert_hail_full

## 1. clear-day-perf: frames over 200 ms

Cause: the desert's pond reflection draws the scene through a camera that sees only layer 6 (PALM_LAYER). One visible point light
(intensity 0.663) is not on that layer, so the reflection pass has one point light fewer than the scene pass. In three.js the light set
is part of the lights hash: it changed twice in every reflection frame, and every lit material looked its program up again in both
passes (`getParameters_probe.txt`: 144 calls in such a frame instead of 58, the lights version moving 47/48, 49/50, ...; the 353 ms frame
there is one of them). On a phone the reflection draws every other frame; such a frame meeting a GC is the >200 ms frame
(`stall_profile_d197_6x_2cpu.log`). This predates d197: the CI history (`ci_clear_day_history.txt`) has frames over 200 ms on main samples
too (207, 213, 220, 250 ms), at the same rate as d197's (3 of 38 d197 samples, 2 of 34 of the build before). d197's code does not run on
the clear-day page (no switch: no fence, sync or extension calls).

Fix: lights the reflection leaves out join its pass at zero intensity (the image is unchanged), so the hash stays put; the lights
version is now constant over the window.

| run | build | JS mean per frame, ms | max, ms | frames over 200 ms |
|---|---|---|---|---|
| CI, merge 1357c9a (failed) | d197 | 35.5, 38.1, rerun 42.4 | 132, 284, 336 | 0, 1, 1 |
| CI, branch 6ea0011 (`ci_clear_day_6ea0011.log`) | branch | 28.6, 28.5 (main 34.5, 30.5) | 100, 122 | 0, 0 |
| local, 2 CPUs, 4 rounds (`local_clear_day_2cpu_4rounds.log`) | branch | 21.8, 17.5, 20.3, 17.4 (main 15.7, 15.0, 20.0, 22.2) | 104, 90, 103, 87 | 0, 0, 0, 0 |

CI mean: branch 28.6 vs main 32.5, limit 37.4.

## 2. desktop desert_hail_full

d197's steady path runs no code of its own (probe: no fence, sync or extension calls, the same draws, in both builds); the software-GL
renderer check now runs at the first switch instead of at load. Measured before the fix, main 88278e8 vs d197, 4 rounds: main 14.2, 8.6,
11.8, 11.3; d197 10.9, 12.0, 14.1, 14.5 -> x1.13.

Branch vs main 1357c9a, 4 rounds alternating, fresh page per sample: main 10.9, 10.2, 12.5, 8.6; branch 9.1, 10.7, 13.1, 11.5 -> **x1.052**.

## Perf (perf2, 4 rounds, branch vs main 1357c9a): `perf.md`, `perf.json`

Measured before the wrap-up: desktop desert_hail_full 1.052, desert_hail_scene 0.95, desert_sun_scene 1.00, kr_rain_full 0.869,
cn_rain_full 1.062, jp_rain_full 1.261; mobile desert_hail_full 0.991, desert_hail_scene 0.909, desert_sun_scene 1.114. Mobile kr/cn/jp
were not run (stopped at the wrap-up). jp_rain_full (main 11.5, 11.3, 7.8, 9.8; branch 9.0, 13.4, 13.3, 13.3) was not taken again; this
branch changes only the desert's reflection pass and the timing of a check made at a switch, neither of which runs in the jp yard.
