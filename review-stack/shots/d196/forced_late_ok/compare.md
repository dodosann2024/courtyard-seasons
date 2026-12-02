# d191: time from the click on 沙漠 (in jp) to the first on-screen desert frame

Screencast of the page (CDP Page.startScreencast), every frame classified by pixels against the frozen jp frame and the settled desert;
no frame counts while the loading cover (#cydc, the desert's picture) is up and not lifting. main and branch alternate, fresh browser per sample.

| case | build | first desert frame, median (min–max) s | samples | first visible change (overlay), median s |
|---|---|---|---|---|
| Phone, WebKit path (same + navigator.vendor Apple) | main | 8.74 (7.74–12.27) | 6 | 0.23 |
| Phone, WebKit path (same + navigator.vendor Apple) | branch | 8.03 (7.54–11.33) | 6 | 0.22 |

## Per sample

| case | build | round | first desert frame s | first change s | __desReady s | all models s |
|---|---|---|---|---|---|---|
| phonewk | main | 0 | 8.82 | 0.169 | 2.32 | 36.31 |
| phonewk | main | 1 | 8.62 | 0.259 | 2.22 | 38.88 |
| phonewk | main | 2 | 7.74 | 0.225 | 2.28 | 43.66 |
| phonewk | main | 3 | 12.27 | 3.672 | 5.48 | 50.1 |
| phonewk | main | 4 | 8.65 | 0.152 | 2.28 | 38.25 |
| phonewk | main | 5 | 8.84 | 0.226 | 2.27 | 40.17 |
| phonewk | branch | 0 | 7.66 | 0.208 | 2.23 | 41.83 |
| phonewk | branch | 1 | 7.86 | 0.279 | 2.27 | 34.84 |
| phonewk | branch | 2 | 7.54 | 0.241 | 2.21 | 32.79 |
| phonewk | branch | 3 | 11.33 | 3.984 | 5.5 | 39.02 |
| phonewk | branch | 4 | 8.20 | 0.17 | 2.32 | 51.06 |
| phonewk | branch | 5 | 8.19 | 0.171 | 2.37 | 36.73 |
