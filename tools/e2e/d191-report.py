#!/usr/bin/env python3
"""d191: proofs from a d191-first.mjs run classified by d191-classify.py: copies each sample's frames.json, the strip around its
first desert frame, and first.json into OUT, and writes OUT/compare.md (per-sample values, medians, min-max).
A sample whose recording ended with the cover still up (main on the WebKit path keeps it until every model is in) has no
desert frame in it: it is counted at its last frame as a lower bound (">"). A stuck sample (no desert within 180 s) is a failure.
Usage: python3 tools/e2e/d191-report.py /tmp/d191/fr review-stack/shots/d191
"""
import json, os, shutil, sys, statistics as S

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
R = json.load(open(os.path.join(src, "first.json")))
shutil.copy(os.path.join(src, "first.json"), os.path.join(out, "first.json"))
G = {}
for n, r in sorted(R.items()):
    c, who, i = n.rsplit("_", 2)
    d = os.path.join(out, n)
    os.makedirs(d, exist_ok=True)
    shutil.copy(os.path.join(src, n, "frames.json"), d)
    if os.path.exists(os.path.join(src, n, "desert_strip.jpg")):
        shutil.copy(os.path.join(src, n, "desert_strip.jpg"), d)
    fd = r.get("firstDesertS")
    if fd is not None:
        v, s = fd, f"{fd:.2f}"
    elif r.get("stuck"):
        v, s = None, "fail (stuck, no desert in 180 s)"
    else:
        last = max(f["t"] for f in r["frames"]) if r.get("frames") else None
        v, s = None, f">{last:.1f} (cover still up at end)" if last else "no frames"
    G.setdefault((c, who), []).append((int(i), v, s, r.get("firstChangeS"), r.get("readyS"), r.get("modelsS")))

NAMES = {"desk": "Desktop 1280×720", "phone": "Phone (iPhone 13 emulation, 4× CPU, Chromium path)", "phonewk": "Phone, WebKit path (same + navigator.vendor Apple)"}
L = ["# d191: time from the click on 沙漠 (in jp) to the first on-screen desert frame", "",
     "Screencast of the page (CDP Page.startScreencast), every frame classified by pixels against the frozen jp frame and the settled desert;",
     "no frame counts while the loading cover (#cydc, the desert's picture) is up and not lifting. main and branch alternate, fresh browser per sample.", "",
     "| case | build | first desert frame, median (min–max) s | samples | first visible change (overlay), median s |", "|---|---|---|---|---|"]
for c in ["desk", "phone", "phonewk"]:
    for who in ["main", "branch"]:
        X = sorted(G.get((c, who), []))
        if not X:
            continue
        ok = [x[1] for x in X if x[1] is not None]
        med = f"{S.median(ok):.2f} ({min(ok):.2f}–{max(ok):.2f})" if len(ok) == len(X) else (
            f"{len(X) - len(ok)} of {len(X)} without a desert frame; measured: " + (f"{S.median(ok):.2f} ({min(ok):.2f}–{max(ok):.2f})" if ok else "none"))
        ch = [x[3] for x in X if x[3] is not None]
        L.append(f"| {NAMES[c]} | {who} | {med} | {len(X)} | {S.median(ch):.2f} |" if ch else f"| {NAMES[c]} | {who} | {med} | {len(X)} | – |")
L += ["", "## Per sample", "", "| case | build | round | first desert frame s | first change s | __desReady s | all models s |", "|---|---|---|---|---|---|---|"]
for c in ["desk", "phone", "phonewk"]:
    for who in ["main", "branch"]:
        for i, v, s, ch, rd, md in sorted(G.get((c, who), [])):
            L.append(f"| {c} | {who} | {i} | {s} | {ch} | {rd} | {md} |")
open(os.path.join(out, "compare.md"), "w").write("\n".join(L) + "\n")
print("\n".join(L[:14]))
