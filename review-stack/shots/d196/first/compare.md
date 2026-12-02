# d191: time from the click on 沙漠 (in jp) to the first on-screen desert frame

Screencast of the page (CDP Page.startScreencast), every frame classified by pixels against the frozen jp frame and the settled desert;
no frame counts while the loading cover (#cydc, the desert's picture) is up and not lifting. main and branch alternate, fresh browser per sample.

| case | build | first desert frame, median (min–max) s | samples | first visible change (overlay), median s |
|---|---|---|---|---|
| Desktop 1280×720 | main | 5.26 (4.79–6.13) | 6 | 0.05 |
| Desktop 1280×720 | branch | 6.07 (5.75–6.43) | 6 | 0.05 |
| Phone (iPhone 13 emulation, 4× CPU, Chromium path) | main | 5.63 (5.04–6.38) | 6 | 0.12 |
| Phone (iPhone 13 emulation, 4× CPU, Chromium path) | branch | 5.53 (5.06–6.24) | 6 | 0.11 |
| Phone, WebKit path (same + navigator.vendor Apple) | main | 4.95 (4.71–9.89) | 6 | 0.24 |
| Phone, WebKit path (same + navigator.vendor Apple) | branch | 5.04 (4.93–7.99) | 6 | 0.22 |

## Per sample

| case | build | round | first desert frame s | first change s | __desReady s | all models s |
|---|---|---|---|---|---|---|
| desk | main | 0 | 4.79 | 0.087 | 2.17 | 5.28 |
| desk | main | 1 | 5.38 | 0.051 | 2.05 | 8.66 |
| desk | main | 2 | 5.56 | 0.062 | 2.04 | 8.83 |
| desk | main | 3 | 5.14 | 0.025 | 2.12 | 5.3 |
| desk | main | 4 | 5.10 | 0.047 | 2.11 | 8.59 |
| desk | main | 5 | 6.13 | 0.05 | 2.02 | 6.04 |
| desk | branch | 0 | 6.10 | 0.185 | 1.32 | 6.27 |
| desk | branch | 1 | 6.43 | 0.043 | 2.04 | 9.43 |
| desk | branch | 2 | 6.03 | 0.096 | 2.04 | 6.05 |
| desk | branch | 3 | 6.32 | 0.036 | 2.04 | 6.3 |
| desk | branch | 4 | 5.82 | 0.051 | 2.04 | 5.88 |
| desk | branch | 5 | 5.75 | 0.053 | 1.99 | 5.82 |
| phone | main | 0 | 5.48 | 0.093 | 2.99 | 25.43 |
| phone | main | 1 | 5.78 | 0.149 | 2.95 | 23.88 |
| phone | main | 2 | 5.44 | 0.09 | 2.96 | 22.21 |
| phone | main | 3 | 6.38 | 4.599 | 4.42 | 22.87 |
| phone | main | 4 | 5.04 | 0.136 | 3.07 | 21.75 |
| phone | main | 5 | 5.96 | 0.095 | 3.36 | 20.62 |
| phone | branch | 0 | 5.48 | 0.128 | 3.11 | 22.53 |
| phone | branch | 1 | 5.82 | 0.086 | 2.93 | 24.54 |
| phone | branch | 2 | 5.57 | 0.089 | 2.97 | 23.98 |
| phone | branch | 3 | 6.24 | 4.49 | 4.32 | 19.26 |
| phone | branch | 4 | 5.06 | 0.198 | 3.14 | 26.43 |
| phone | branch | 5 | 5.29 | 0.092 | 3.21 | 26.82 |
| phonewk | main | 0 | 5.02 | 0.234 | 2.27 | 40.43 |
| phonewk | main | 1 | 4.71 | 0.239 | 2.2 | 32.59 |
| phonewk | main | 2 | 5.08 | 0.278 | 2.34 | 39.11 |
| phonewk | main | 3 | 9.89 | 4.07 | 5.6 | 41 |
| phonewk | main | 4 | 4.85 | 0.048 | 2.23 | 40.67 |
| phonewk | main | 5 | 4.88 | 0.251 | 2.32 | 42.68 |
| phonewk | branch | 0 | 4.96 | 0.163 | 2.22 | 39.15 |
| phonewk | branch | 1 | 4.93 | 0.262 | 2.23 | 40.37 |
| phonewk | branch | 2 | 5.10 | 0.302 | 2.22 | 43.99 |
| phonewk | branch | 3 | 7.99 | 3.877 | 5.43 | 39.59 |
| phonewk | branch | 4 | 4.98 | 0.067 | 2.21 | 38.81 |
| phonewk | branch | 5 | 5.32 | 0.174 | 2.39 | 35.06 |
