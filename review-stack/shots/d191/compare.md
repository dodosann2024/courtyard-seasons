# d191: time from the click on 沙漠 (in jp) to the first on-screen desert frame

Screencast of the page (CDP Page.startScreencast), every frame classified by pixels against the frozen jp frame and the settled desert;
no frame counts while the loading cover (#cydc, the desert's picture) is up and not lifting. main and branch alternate, fresh browser per sample.

| case | build | first desert frame, median (min–max) s | samples | first visible change (overlay), median s |
|---|---|---|---|---|
| Desktop 1280×720 | main | 13.36 (11.52–14.94) | 6 | 11.94 |
| Desktop 1280×720 | branch | 6.09 (4.93–8.10) | 6 | 0.07 |
| Phone (iPhone 13 emulation, 4× CPU, Chromium path) | main | 9.73 (5.99–15.58) | 6 | 9.03 |
| Phone (iPhone 13 emulation, 4× CPU, Chromium path) | branch | 5.80 (5.56–6.90) | 6 | 0.12 |
| Phone, WebKit path (same + navigator.vendor Apple) | main | 5 of 6 without a desert frame; measured: 52.69 (52.69–52.69) | 6 | 2.75 |
| Phone, WebKit path (same + navigator.vendor Apple) | branch | 5.32 (4.98–9.61) | 6 | 0.23 |

## Per sample

| case | build | round | first desert frame s | first change s | __desReady s | all models s |
|---|---|---|---|---|---|---|
| desk | main | 0 | 13.49 | 10.542 | 1.36 | 21.51 |
| desk | main | 1 | 14.94 | 14.208 | 1.45 | 20.52 |
| desk | main | 2 | 12.65 | 12.217 | 1.5 | 18.13 |
| desk | main | 3 | 11.52 | 11.048 | 1.38 | 16.98 |
| desk | main | 4 | 13.23 | 13.118 | 1.48 | 19.02 |
| desk | main | 5 | 14.59 | 11.671 | 1.33 | 17.27 |
| desk | branch | 0 | 6.26 | 0.215 | 1.3 | 20.99 |
| desk | branch | 1 | 8.10 | 0.065 | 2.25 | 10.96 |
| desk | branch | 2 | 6.13 | 0.098 | 2 | 16.9 |
| desk | branch | 3 | 4.93 | 0.067 | 2.13 | 20.05 |
| desk | branch | 4 | 6.05 | 0.08 | 2.31 | 22.27 |
| desk | branch | 5 | 6.04 | 0.038 | 2 | 12.71 |
| phone | main | 0 | 11.21 | 10.79 | 2.62 | 34.99 |
| phone | main | 1 | 15.58 | 14.892 | 2.88 | 25.56 |
| phone | main | 2 | 8.25 | 7.27 | 7.14 | 29.3 |
| phone | main | 3 | 11.72 | 11.537 | 2.95 | 32.15 |
| phone | main | 4 | 5.99 | 5.227 | 4.82 | 32.37 |
| phone | main | 5 | 7.77 | 6.971 | 6.56 | 33.8 |
| phone | branch | 0 | 5.95 | 0.117 | 3.37 | 20.08 |
| phone | branch | 1 | 6.25 | 0.171 | 3.58 | 25.63 |
| phone | branch | 2 | 5.64 | 0.094 | 3.01 | 26.8 |
| phone | branch | 3 | 6.90 | 0.317 | 3.57 | 25.13 |
| phone | branch | 4 | 5.56 | 0.042 | 3.03 | 25.94 |
| phone | branch | 5 | 5.59 | 0.123 | 2.97 | 23.38 |
| phonewk | main | 0 | >49.8 (cover still up at end) | 4.502 | 8.07 | 48.66 |
| phonewk | main | 1 | >60.4 (cover still up at end) | 2.042 | 5.97 | 57.17 |
| phonewk | main | 2 | >54.6 (cover still up at end) | 3.351 | 6.69 | 53.47 |
| phonewk | main | 3 | 52.69 | 2.156 | 6.29 | 51.51 |
| phonewk | main | 4 | >55.3 (cover still up at end) | 1.173 | 4.75 | 54.23 |
| phonewk | main | 5 | >58.5 (cover still up at end) | 6.486 | 9.82 | 57.19 |
| phonewk | branch | 0 | 5.29 | 0.056 | 2.32 | 43.99 |
| phonewk | branch | 1 | 5.06 | 0.242 | 2.31 | 38.86 |
| phonewk | branch | 2 | 5.36 | 0.224 | 2.24 | 36.89 |
| phonewk | branch | 3 | 9.61 | 5.047 | 6.71 | 47.74 |
| phonewk | branch | 4 | 4.98 | 0.216 | 2.33 | 38.69 |
| phonewk | branch | 5 | 8.61 | 0.272 | 2.25 | 44.38 |
