# d190: switching from jp into the desert, before (main) and after

Both builds were served from frozen copies: main is `origin/main` 4e3b60c (after #192), and the branch is 34e41a9 (`app.8c5ef06838.js`).
- Each sample uses a fresh headless Chrome with SwiftShader WebGL2.
- Main and branch alternate, with the order flipped every round.
- A case stuck for more than 3 minutes is recorded as skipped. None were.
- "Ready" is the time from the click (or navigation) until the desert's first frame is up. "Models" is the time until every desert model has loaded.
- Medians are true medians: the mean of the two middle samples when the count is even.

Harness: `tools/e2e/d189-load.mjs`. Raw data is in `raw/load_switch7.*` and `raw/load_cold7.*`.

## Switch from jp into the desert (6 samples each)

| | main median (min–max) | branch median (min–max) |
|---|---|---|
| desktop, ready | **37.15 s** (34.0–50.6) | **1.4 s** (1.3–1.5) |
| desktop, models | 64.35 s (60.8–72.7) | 20.05 s (19.7–20.6) |
| phone, ready | **14.4 s** (8.4–19.7) | **8.65 s** (8.1–8.8) |
| phone, models | 38.4 s (33.6–44.2) | 33.8 s (26.5–36.2) |

Samples, in round order:
- **Desktop ready.** Main: 42.1, 40.1, 34.2, 34.0, 34.0, 50.6. Branch: 1.5, 1.3, 1.3, 1.4, 1.4, 1.4.
- **Phone ready.** Main: 19.7, 14.1, 8.4, 8.9, 14.9, 14.7. Branch: 8.7, 8.1, 8.8, 8.7, 8.1, 8.6.

Main's phone switch is still bimodal (about 8.5 s or 14–20 s), depending on how many jp frames are queued on the GPU at the click. The branch lands in the fast mode every time, within a 0.7 s spread. On the desktop, main waits for the whole GPU backlog (34–50 s). The branch shows the desert's cover after 1.4 s and has the models in about 20 s.

## Cold open of /desert/ (re-check, 4 samples each)

| | main median (min–max) | branch median (min–max) |
|---|---|---|
| desktop, ready | 6.9 s (6.8–7.0) | 6.9 s (6.8–7.1) |
| desktop, models | 28.1 s (24.1–37.9) | 26.05 s (23.1–34.0) |
| phone, ready | 10.45 s (10.3–10.5) | 10.35 s (10.2–10.5) |
| phone, models | 30.25 s (29.9–31.3) | 34.4 s (29.4–35.9) |

Cold ready is unchanged. Models-loaded is noisy at ±5 s per sample. The previous build (b6) has the same cold desert path, since pacing is off on the desert's own page. That build measured phone models at 31.75 s on main and 29.5 s on the branch (`load_cold2`). The phone models row is the only one where the branch median is higher this time.

## Perf (JS ms per drawn frame, trimmed median, main → branch)

Protocol (`d183-proof.mjs perf2`, with DRAWN=1):
- Each sample uses a fresh page, a 10 s settle after ready, and one discarded warm-up case, then 3 s measured.
- The median is taken only over frames that issued draw calls. With pacing, frames that only step the scene aren't counted.
- The budget is ×1.15, and every case is within it. No case was stuck or skipped.

Raw logs: `raw/perf_desk.log`, `raw/perf_mob.log`, `raw/perf.json`.

| case | desktop | phone |
|---|---|---|
| kr_hail_scene | 12.55 → 7.1 (×0.566) | 9.95 → 10.4 (×1.045) |
| kr_hail_full | 12.25 → 5.9 (×0.482) | 10.0 → 8.75 (×0.875) |
| desert_hail_scene | n/a | 12.1 → 10.6 (×0.876) |
| desert_hail_full | n/a | 11.5 → 12.1 (×1.052) |
| desert_sun_scene | 14.5 → 13.6 (×0.938) | 15.5 → 13.45 (×0.868) |

The first pacing version skipped the whole loop callback while a frame was still on the GPU. Desktop `kr_hail_full` then came out at ×1.32 over 3 rounds and ×1.19 over 6 (`raw/perf_desk_kr_hail_full_before_fix.log`). The same build with pacing patched out came out ×1.20 faster (`raw/perf_desk_kr_hail_full_pacing_skip_vs_none.log`), so the skip was the cause: the next drawn frame did a skipped frame's worth of catch-up work. Pacing now skips only the draw, and the scene steps every frame. The 6-round re-run gives 11.8 → 5.8 (×0.492, `raw/perf_desk_kr_hail_full_6rounds.log`).

## Ice chunks on the desert ground (same camera, `tools/e2e/d190-hail.mjs`)

Setup, identical in both builds:
- Scene mode, hail cell, 40 s with the camera 3 m off a flat patch of open sand at (1.4, 7.5). The nearest grass tuft is 1.44 m away, and there's no rock.
- The shot camera sits 0.45 m off the patch at eye (1.67, 0.03, 7.71), looking at (1.4, −0.277, 7.5).
- Stones fall differently in each run, so six of the lying stones are set down at the same spots, sizes (6–11 mm) and rotations in both builds. Their shape and drawn size come from each build.

`hail_desk_desert_ground.jpg` (desktop; the control, since its stone geometry is unchanged): the frames are the same.

`hail_phone_desert_ground.jpg` (phone): main draws the small rounded 80-face lump. The branch draws a 20-face chunk, 1.3× larger, whose flat facets and edges read at phone size. Particle and stone counts are unchanged, and the cost is in the perf table above.
