#!/usr/bin/env python3
"""SSIM of each screenshot pair (shots.mjs, before and after, same renderer), plus a side-by-side (before | after | difference x4).

    python3 tools/perf/shots-ssim.py <before-dir> <after-dir> <out-dir> [--ref <before2-dir>]

SSIM on luminance (Rec. 709), 7x7 uniform windows, the usual constants (Wang et al. 2004). --ref: a second take of the
before build, whose SSIM against the first is the floor set by what the frozen clock does not hold (other bundles' own
clocks, the GPU's own rounding)."""
import json
import os
import sys

import numpy as np
from PIL import Image


def lum(p):
    a = np.asarray(Image.open(p).convert("RGB"), dtype=np.float64)
    return a[..., 0] * .2126 + a[..., 1] * .7152 + a[..., 2] * .0722


def box(a, r):
    k = 2 * r + 1
    c = np.cumsum(np.cumsum(np.pad(a, ((1, 0), (1, 0))), 0), 1)
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)


def ssim(x, y, r=3):
    c1, c2 = (.01 * 255) ** 2, (.03 * 255) ** 2
    mx, my = box(x, r), box(y, r)
    sxx, syy, sxy = box(x * x, r) - mx * mx, box(y * y, r) - my * my, box(x * y, r) - mx * my
    m = ((2 * mx * my + c1) * (2 * sxy + c2)) / ((mx * mx + my * my + c1) * (sxx + syy + c2))
    return float(m.mean())


def main():
    a, b, out = sys.argv[1:4]
    ref = sys.argv[sys.argv.index("--ref") + 1] if "--ref" in sys.argv else None
    os.makedirs(out, exist_ok=True)
    rows = []
    for f in sorted(os.listdir(a)):
        if not f.endswith(".png") or not os.path.exists(os.path.join(b, f)):
            continue
        x, y = lum(os.path.join(a, f)), lum(os.path.join(b, f))
        row = {"shot": f[:-4], "ssim": round(ssim(x, y), 4)}
        if ref and os.path.exists(os.path.join(ref, f)):
            row["floor"] = round(ssim(x, lum(os.path.join(ref, f))), 4)
        rows.append(row)
        A, B = Image.open(os.path.join(a, f)).convert("RGB"), Image.open(os.path.join(b, f)).convert("RGB")
        d = np.clip(np.abs(np.asarray(A, np.int16) - np.asarray(B, np.int16)) * 4, 0, 255).astype(np.uint8)
        w, h = A.size
        s = Image.new("RGB", (w * 3, h))
        s.paste(A, (0, 0)), s.paste(B, (w, 0)), s.paste(Image.fromarray(d), (w * 2, 0))
        s.resize((w * 3 // 2, h // 2)).save(os.path.join(out, f[:-4] + "-side.jpg"), quality=86)
        print(f"{row['shot']:16s} ssim {row['ssim']:.4f}" + (f"  floor {row['floor']:.4f}" if "floor" in row else ""))
    json.dump(rows, open(os.path.join(out, "ssim.json"), "w"), indent=1)
    if rows:
        print("min", min(r["ssim"] for r in rows), "mean", round(sum(r["ssim"] for r in rows) / len(rows), 4))


main()
