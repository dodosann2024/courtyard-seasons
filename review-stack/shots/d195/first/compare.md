# d191: time from the click on 沙漠 (in jp) to the first on-screen desert frame

Screencast of the page (CDP Page.startScreencast), every frame classified by pixels against the frozen jp frame and the settled desert;
no frame counts while the loading cover (#cydc, the desert's picture) is up and not lifting. main and branch alternate, fresh browser per sample.

| case | build | first desert frame, median (min–max) s | samples | first visible change (overlay), median s |
|---|---|---|---|---|
| Desktop 1280×720 | main | 6.05 (5.23–6.29) | 6 | 0.06 |
| Desktop 1280×720 | branch | 5.84 (5.28–6.25) | 6 | 0.04 |
| Phone (iPhone 13 emulation, 4× CPU, Chromium path) | main | 5.53 (5.37–6.20) | 6 | 0.10 |
| Phone (iPhone 13 emulation, 4× CPU, Chromium path) | branch | 5.52 (5.11–6.47) | 6 | 0.12 |
| Phone, WebKit path (same + navigator.vendor Apple) | main | 4.94 (4.77–9.05) | 6 | 0.26 |
| Phone, WebKit path (same + navigator.vendor Apple) | branch | 4.96 (4.90–8.38) | 6 | 0.25 |

## Per sample

| case | build | round | first desert frame s | first change s | __desReady s | all models s |
|---|---|---|---|---|---|---|
| desk | main | 0 | 5.23 | 0.063 | 2.06 | 16.97 |
| desk | main | 1 | 6.29 | 0.053 | 2.05 | 12.8 |
| desk | main | 2 | 5.74 | 0.053 | 1.98 | 22.54 |
| desk | main | 3 | 5.98 | 0.082 | 2.03 | 13.4 |
| desk | main | 4 | 6.12 | 0.1 | 2 | 18.79 |
| desk | main | 5 | 6.25 | 0.048 | 1.98 | 13.13 |
| desk | branch | 0 | 5.28 | 0.015 | 2.16 | 5.49 |
| desk | branch | 1 | 5.82 | 0.069 | 2.1 | 8.9 |
| desk | branch | 2 | 5.87 | 0.051 | 2.01 | 5.99 |
| desk | branch | 3 | 5.71 | 0.024 | 1.99 | 8.76 |
| desk | branch | 4 | 5.90 | 0.02 | 1.98 | 5.91 |
| desk | branch | 5 | 6.25 | 0.07 | 2.05 | 6.1 |
| phone | main | 0 | 5.42 | 0.15 | 3.14 | 23.67 |
| phone | main | 1 | 5.64 | 0.087 | 2.91 | 21.76 |
| phone | main | 2 | 5.72 | 0.025 | 2.89 | 21.92 |
| phone | main | 3 | 6.20 | 4.587 | 4.34 | 25.07 |
| phone | main | 4 | 5.38 | 0.084 | 2.96 | 25.3 |
| phone | main | 5 | 5.37 | 0.117 | 2.89 | 24.25 |
| phone | branch | 0 | 5.43 | 0.114 | 3.05 | 21.72 |
| phone | branch | 1 | 5.41 | 0.19 | 3.1 | 21.67 |
| phone | branch | 2 | 5.83 | 0.135 | 2.99 | 25.44 |
| phone | branch | 3 | 6.47 | 4.525 | 4.35 | 25.71 |
| phone | branch | 4 | 5.11 | 0.09 | 3.02 | 21.42 |
| phone | branch | 5 | 5.62 | 0.083 | 2.93 | 23.48 |
| phonewk | main | 0 | 4.98 | 0.276 | 2.22 | 33.57 |
| phonewk | main | 1 | 5.39 | 0.193 | 2.21 | 41.61 |
| phonewk | main | 2 | 4.81 | 0.325 | 2.22 | 36.91 |
| phonewk | main | 3 | 9.05 | 4.664 | 6.18 | 37.85 |
| phonewk | main | 4 | 4.91 | 0.211 | 2.23 | 33.51 |
| phonewk | main | 5 | 4.77 | 0.234 | 2.18 | 37.27 |
| phonewk | branch | 0 | 4.97 | 0.258 | 2.19 | 37.02 |
| phonewk | branch | 1 | 4.94 | 0.272 | 2.21 | 40.87 |
| phonewk | branch | 2 | 4.91 | 0.241 | 2.21 | 40.29 |
| phonewk | branch | 3 | 8.38 | 4.598 | 7.82 | 46.76 |
| phonewk | branch | 4 | 5.00 | 0.052 | 2.21 | 43.3 |
| phonewk | branch | 5 | 4.90 | 0.203 | 2.23 | 39.93 |
