#!/usr/bin/env python3
"""d197: filmstrips of the first switches of a fresh session, main above branch, one strip per switch.
Each tile is the screen at a time after the click (the last frame shown by then; the frame before the click until the first one
after it). Usage: d197-strip.py <FR dir> <round> <out dir>"""
import json, os, subprocess, sys

FR, RND, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
TIMES = [-0.1, 0.1, 0.25, 0.5, 1, 2, 4, 8, 16]
FONT = "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc"
os.makedirs(OUT, exist_ok=True)
runs = {w: json.load(open(os.path.join(FR, f"{w}_{RND}", "first.json"))) for w in ("main", "branch")}
for i in range(3):
    rows = []
    for w in ("main", "branch"):
        sw = runs[w]["switches"][i]
        fr = sw["frames"]
        pre = str(int(fr[0][0]) - 1).zfill(4) if fr else None
        tiles = []
        for t in TIMES:
            k = pre
            for f in fr:
                if f[1] <= t: k = f[0]
            tiles.append(k)
        rows.append((w, sw, tiles))
    args, flt = [], []
    n = 0
    for r, (w, sw, tiles) in enumerate(rows):
        for c, k in enumerate(tiles):
            args += ["-i", os.path.join(FR, f"{w}_{RND}", f"{k}.jpg")]
            lab = f"{w}  t={TIMES[c]:+g}s" if c == 0 else f"t={TIMES[c]:+g}s"
            flt.append(f"[{n}]scale=320:180,drawtext=fontfile={FONT}:text='{lab}':x=6:y=6:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.55[t{n}]")
            n += 1
    lay = "|".join(f"{c*320}_{r*180}" for r in range(2) for c in range(len(TIMES)))
    flt.append("".join(f"[t{j}]" for j in range(n)) + f"xstack=inputs={n}:layout={lay}[s]")
    head = "   ".join(f"{w} - pill on screen {sw['pillPaintS']} s, longest still {sw['freezeS']} s" for w, sw, _ in rows).replace(",", "\\,")
    flt.append(f"[s]pad=iw:ih+34:0:34:color=0x202020,drawtext=fontfile={FONT}:text='switch {i+1} {rows[0][1]['from']}->{rows[0][1]['to']}   {head}':x=8:y=8:fontsize=17:fontcolor=white[o]")
    dst = os.path.join(OUT, f"switch{i+1}_{rows[0][1]['from']}-{rows[0][1]['to']}_round{RND}.jpg")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *args, "-filter_complex", ";".join(flt), "-map", "[o]", "-q:v", "4", dst], check=True)
    print(dst)
