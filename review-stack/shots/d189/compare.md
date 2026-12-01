# d189 — ice-chunk hail, faster desert load

Cloud agent model: claude-opus-5-5

## Hail crops (left: main, right: d189)

| | scene | fullscreen |
|---|---|---|
| desktop, desert | `hail_desk_desert_scene.jpg` | `hail_desk_desert_full.jpg` |
| desktop, kr | `hail_desk_kr_scene.jpg` | `hail_desk_kr_full.jpg` |
| phone, desert | `hail_phone_desert_scene.jpg` | `hail_phone_desert_full.jpg` |
| phone, kr | `hail_phone_kr_scene.jpg` | `hail_phone_kr_full.jpg` |

The phone desert scene crop uses the normal phone framing: on the phone emulation the camera is put back after the close-up
`lookAt`, so it shows the chunks falling in front of the cliff instead of a stone at arm's length. The stones' geometry and
material are the same code on desktop and phone (phones only get fewer of them).

Made with `tools/e2e/d189-hail.mjs` (device scale 2, crop ×3).

## Load times (`tools/e2e/d189-load.mjs`)

Median of 3. Main and branch are served side by side and alternated each round (main first in rounds 0 and 2). Every
sample gets a fresh browser, and both builds use the same wait conditions, each capped at 180 s. SwiftShader GL.
Desktop runs at 1280×720; phone is iPhone 13 emulation with a 4× CPU throttle. "Switch" means /jp/ reached `__ready`,
8 s more passed, then the desert button was clicked. Times are from navigation (cold) or from the click (switch).
"ready" is `__desReady` (scene up, animals placed) and "models" is `__desProg().done` (every model parsed, placed and
drawn once). No case got stuck, and main completed every case, which confirms the harness works.

| case | main ready | d189 ready | main models | d189 models |
|---|---|---|---|---|
| desktop cold | 15.0 s | **7.0 s** | 38.8 s | **29.6 s** |
| desktop switch from jp | 52.5 s | 42.6 s | 79.7 s | 70.3 s |
| phone cold | 18.8 s | **11.5 s** | 41.8 s | **38.3 s** |
| phone switch from jp | 8.9 s | 8.7 s | 39.1 s | 33.8 s |

Raw samples: `load.json`, `load.log`.

Where the gain comes from: a cold /desert/ load booted the default courtyard and drew it while the desert script came down.
That linked about 60 courtyard shader programs (~27 s of serial SwiftShader links) before the desert could start. The yard
frame is now skipped while the desert is on its way (`CYq.frame`), so none of those programs get linked.

The desktop switch is noisy, and its median gain is not reliable. Every sample is dominated by one stall: creating the
page-turn WebGL context (`ui.js initGL`) waits behind the frames jp has queued on the GPU, which took up to 39 s in a
profile. Whether that context already exists when the click lands depends on when the idle warm-up fires, so the
same build gives 34–59 s. A separate desktop-switch-only rerun gave main 34.1 / 34.6 / 34.8 s. I tried a change that
skips the page turn when its context isn't warm yet, and reverted it because it did not measurably help over 3 rounds.
That stall is the next thing to fix for the desktop switch.

## Frame time (`tools/e2e/d183-proof.mjs perf2`)

JS ms per frame (the median over frames of each frame's summed rAF callback time). Each sample gets a fresh page and a
10 s settle after ready, then one warm-up case that is thrown away, then 3 s measured. 3 rounds alternating main and
branch; the stat is a trimmed median. Limit ×1.15. No case got stuck or was skipped.

The first phone run failed on hail (kr scene ×1.40, kr fullscreen ×1.29, desert scene ×1.165; see `perf_first.json`).
Two changes fixed it: hail is back to main's sprite sizes, and the fullscreen ice chunk is now cut from six edge planes
set once per point in the vertex shader, so it needs no per-pixel trig. Then all five phone cases and the two desktop
fullscreen cases were re-measured on that build (`perf_final.json`). The other three desktop cases are from the first
run (`perf_first.json`); since then their shaders have only gotten cheaper (an early discard, a smaller size spread).

### desktop (640×360)

| case | main | d189 | ratio | run |
|---|---|---|---|---|
| desert sun, scene | 14.4 | 15.8 | 1.097 | first |
| desert hail, scene | 14.2 | 15.0 | 1.056 | first |
| desert hail, fullscreen | 13.8 | 15.4 | 1.116 | final |
| kr hail, scene | 11.8 | 12.5 | 1.059 | first |
| kr hail, fullscreen | 12.7 | 13.4 | 1.055 | final |

### phone (iPhone 13 emulation, final build)

| case | main | d189 | ratio |
|---|---|---|---|
| desert sun, scene | 14.4 | 15.0 | 1.042 |
| desert hail, scene | 14.0 | 12.0 | 0.857 |
| desert hail, fullscreen | 14.2 | 14.8 | 1.042 |
| kr hail, scene | 11.5 | 10.8 | 0.939 |
| kr hail, fullscreen | 24.4 | 20.4 | 0.836 |

Worst ratio: ×1.116 (desktop desert hail fullscreen). Every case is within ×1.15.

## CI fix

scene-panel's desert check failed on the tortoise hail line (`ttHail: [1, 0.55]`). A tortoise bedded down in its dug-out
shade hollow (`pallet`) reacted only to fear, not to hail, so it stayed half pulled in. That gap is on main too: whether
a tortoise is bedded down when the check's hail starts depends on the seeded sequence, which is why the check passed on
some commits and failed on others. A bedded-down tortoise now pulls into its shell in hail, just as a digging or walking
one already did. The hail stones also no longer draw their turn and squash from the shared seeded `rnd()`; they hash
their index instead, so the sequence the animals replay is the same as main's.
