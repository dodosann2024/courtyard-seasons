# d188: phone desert fullscreen hail evenness

Phone 390x844 (iPhone 13 UA), page clock frozen, 6 captures, the same frame with the weather layer drawn and not drawn
(`tools/e2e/d186-even.mjs`, FREEZE=1 NSETS=6 DTS=0). Raw numbers: `hail_phone_6.json`.

| metric | main 648d549 | this branch |
|---|---|---|
| 8-column CV per capture | 0.202, 0.106, 0.265, 0.260, 0.153, 0.145 | 0.114, 0.116, 0.118, 0.123, 0.127, 0.113 |
| median (target <= 0.129) | **0.178** | **0.117** |
| pooled over the 6 captures | 0.062 | 0.046 |
| 12-cell CV per capture, median | 0.200 | 0.190 |

Fix: the fullscreen point layer (snow and hail) now also puts each particle of a 12-particle group in its own twelfth of the
width. The group still shares one depth and speed, with one particle per cell of the 4x3 grid. Counts unchanged; rain untouched.

## Perf (`d183-proof.mjs` perf, PY=desert,kr, 4 rounds alternating main and branch, trimmed median JS ms per frame; `perf.json`)

| case | phone main / branch / ratio | desktop 640x360 main / branch / ratio |
|---|---|---|
| desert sun scene | 10.45 / 9.85 / 0.943 | 10.75 / 10.65 / 0.991 |
| desert rain scene | 10.4 / 10.6 / 1.019 | 11.25 / 10.95 / 0.973 |
| desert rain full | 9.85 / 10.2 / 1.036 | 11.35 / 10.95 / 0.965 |
| desert snow full | 10.55 / 11.05 / 1.047 | 11.2 / 11.7 / 1.045 |
| desert hail full | 9.85 / 10.45 / 1.061 | 11.9 / 13.5 / 1.134 |
| kr rain full | 9.55 / 9.4 / 0.984 | 13.45 / 12.95 / 0.963 |
| kr snow full | 6.95 / 10.85 / 1.561 in the shared-page pass; **re-run with a fresh page per sample (perf2): 9.35 / 8.45 / 0.88** | 9.3 / 9.45 / 1.016 |

On phone, kr snow is the last case on the shared page. The fresh-page re-run (main 8.2, 10.7, 10.8, 8.5; branch 8.0, 8.9, 9.5, 7.2)
puts it at x0.88. Every case is within x1.15; the worst is desktop desert hail at x1.134.
