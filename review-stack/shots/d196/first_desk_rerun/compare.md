# d191: time from the click on 沙漠 (in jp) to the first on-screen desert frame

Screencast of the page (CDP Page.startScreencast), every frame classified by pixels against the frozen jp frame and the settled desert;
no frame counts while the loading cover (#cydc, the desert's picture) is up and not lifting. main and branch alternate, fresh browser per sample.

| case | build | first desert frame, median (min–max) s | samples | first visible change (overlay), median s |
|---|---|---|---|---|
| Desktop 1280×720 | main | 5.82 (4.96–6.37) | 6 | 0.04 |
| Desktop 1280×720 | branch | 5.86 (4.96–6.61) | 6 | 0.03 |

## Per sample

| case | build | round | first desert frame s | first change s | __desReady s | all models s |
|---|---|---|---|---|---|---|
| desk | main | 0 | 5.42 | 0.054 | 2.06 | 8.87 |
| desk | main | 1 | 6.22 | 0.035 | 2.01 | 6.22 |
| desk | main | 2 | 6.33 | 0.031 | 2.02 | 6.06 |
| desk | main | 3 | 4.96 | 0.064 | 2.15 | 5.19 |
| desk | main | 4 | 6.37 | 0.02 | 2.04 | 9.52 |
| desk | main | 5 | 5.11 | 0.056 | 2.01 | 5.28 |
| desk | branch | 0 | 5.41 | 0.178 | 2.14 | 5.71 |
| desk | branch | 1 | 4.96 | 0.03 | 2.2 | 5.27 |
| desk | branch | 2 | 6.40 | 0.036 | 2.04 | 9.46 |
| desk | branch | 3 | 6.28 | 0.031 | 1.97 | 6.3 |
| desk | branch | 4 | 6.61 | 0.023 | 2.04 | 6.51 |
| desk | branch | 5 | 5.43 | 0.032 | 1.98 | 5.59 |
