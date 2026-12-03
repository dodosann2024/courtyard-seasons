# d198 perf (perf2: NOHOLD=1 DRAWN=1, a fresh page per sample, main 1357c9a and branch alternating, 4 rounds, 4 s measured; trimmed median of the per-sample median JS ms per drawn frame; ratio branch/main)

| device | case | samples main/branch | main | branch | ratio |
|---|---|---|---|---|---|
| desktop | desert_hail_full | 4/4 | 10.55 | 11.1 | 1.052 |
| desktop | desert_hail_scene | 4/4 | 13.1 | 12.45 | 0.95 |
| desktop | desert_sun_scene | 4/4 | 13.1 | 13.1 | 1 |
| desktop | kr_rain_full | 4/4 | 13.75 | 11.95 | 0.869 |
| desktop | cn_rain_full | 4/4 | 21.85 | 23.2 | 1.062 |
| desktop | jp_rain_full | 4/4 | 10.55 | 13.3 | 1.261 |
| mobile | desert_hail_full | 4/4 | 11.6 | 11.5 | 0.991 |
| mobile | desert_hail_scene | 4/4 | 11.6 | 10.55 | 0.909 |
| mobile | desert_sun_scene | 4/4 | 11.4 | 12.7 | 1.114 |
