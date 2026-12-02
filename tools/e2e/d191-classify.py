#!/usr/bin/env python3
"""d191: time to the first on-screen desert frame, from the screencasts d191-first.mjs saved.

The middle of every frame (where the island sits) is scaled to 32x18 RGB (ffmpeg) and compared, as the mean absolute difference per channel, with two references
of the same sample: J, the last jp frame before the click, and E, the last frame (the desert settled, every model in, 3 s
later). A frame is the desert when it is much nearer E than J (dE < 0.6 dJ) and near E (dE < 40 of 255), or when the island
patch alone is (iE < 40, iE < 0.65 iJ, and at least 0.8 of E's brightness there: the island drawn while the sky is still
coming in); the frozen jp and the empty page are not, and
no frame counts while the loading cover (the desert's picture, #cydc) is up and not yet lifting (frames.json "cover", from the
page itself), so the time is the live scene's. The first frame that is the desert and
whose next frame is too gives the time; the lift gap is that time less the end of the last cover span before it, and
the fade gap the longest wait between screen frames from that lift through its 0.6 s ease fade (and on to the next frame
when the last one in it came before 0.55 s, the cover still showing), and the after-fade gap the longest in the 2.5 s after. Each sample also gets a strip of the frames around it (desert_strip.jpg).
Usage: python3 tools/e2e/d191-classify.py /tmp/d191/fr [out.json]
"""
import json, os, subprocess, sys, statistics as S

W, H = 32, 18


def isl(f):
    """the island itself: 40-60% across, 45-60% down (it sits there in both layouts), at 16x8"""
    return subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f, "-vf", "crop=iw/5:ih*3/20:iw*2/5:ih*9/20,scale=16:8:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                          capture_output=True, check=True).stdout


def px(f):
    """the middle of the frame (half its width, from 30% to 80% of its height: where the island is in both layouts) at 32x18"""
    r = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f, "-vf", f"crop=iw/2:ih/2:iw/4:ih*3/10,scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                       capture_output=True, check=True).stdout
    return r


def lum(a):
    return sum(a) / len(a)


def dist(a, b):
    return sum(abs(x - y) for x, y in zip(a, b)) / len(a)


def classify(d):
    meta = json.load(open(os.path.join(d, "frames.json")))
    fr = meta.get("frames", [])
    if not fr or meta.get("stuck"):
        return {**{k: v for k, v in meta.items() if k != "frames"}, "firstDesertS": None, "note": "stuck or no frames"}
    P = {f["k"]: px(os.path.join(d, f["k"] + ".jpg")) for f in fr}
    I = {f["k"]: isl(os.path.join(d, f["k"] + ".jpg")) for f in fr}
    pre = [f for f in fr if f["t"] < 0]
    kJ, kE = (pre[-1] if pre else fr[0])["k"], fr[-1]["k"]
    J, E, IJ, IE = P[kJ], P[kE], I[kJ], I[kE]
    rows, first = [], None
    post = [f for f in fr if f["t"] >= 0]
    isd = []
    for f in post:
        dJ, dE, iJ, iE = dist(P[f["k"]], J), dist(P[f["k"]], E), dist(I[f["k"]], IJ), dist(I[f["k"]], IE)
        isd.append(dE < 0.6 * dJ and dE < 40 or iE < 40 and iE < 0.65 * iJ and lum(I[f["k"]]) > 0.8 * lum(IE))
        rows.append({"k": f["k"], "t": f["t"], "dJ": round(dJ, 1), "dE": round(dE, 1), "iJ": round(iJ, 1), "iE": round(iE, 1)})
    cv = meta.get("cover") or []
    under = lambda t: any(a <= t and (b is None or t < b) for a, b in cv)
    for i, f in enumerate(post):
        rows[i]["cover"] = under(f["t"])
        isd[i] = isd[i] and not rows[i]["cover"]
    for i, f in enumerate(post):
        if isd[i] and (i + 1 == len(post) or isd[i + 1]):
            first = f
            break
    firstVisible = next((f for f in post if dist(P[f["k"]], J) > 6), None)
    out = {k: v for k, v in meta.items() if k != "frames"}
    lift = max((b for a, b in cv if b is not None and first and b <= first["t"]), default=None)
    fade = out_after = None
    if lift is not None:
        pts = [lift] + [f["t"] for f in post if lift < f["t"] <= lift + 0.6]
        nxt = [f["t"] for f in post if f["t"] > lift + 0.6][:1]
        if nxt and pts[-1] < lift + 0.55:
            pts += nxt
        fade = round(max((q - p for p, q in zip(pts, pts[1:])), default=0), 3)
        after = [f["t"] for f in post if lift + 0.55 <= f["t"] <= lift + 3]
        out_after = round(max((q - p for p, q in zip(after, after[1:])), default=0), 3)
    out.update({"firstDesertS": first["t"] if first else None, "firstChangeS": firstVisible["t"] if firstVisible else None,
                "coverLiftS": lift, "fadeGapS": fade, "afterFadeGapS": out_after, "liftGapS": round(first["t"] - lift, 2) if lift is not None else None, "frames": rows})
    if first:
        i = post.index(first)
        sel = post[max(0, i - 2):i + 2]
        ins = sum([["-i", os.path.join(d, f["k"] + ".jpg")] for f in sel], [])
        lab = ";".join(f"[{j}]scale=320:-2,drawtext=fontfile=/usr/share/fonts/truetype/wqy/wqy-microhei.ttc:text='{f['t']:.2f} s':x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.6[v{j}]" for j, f in enumerate(sel))
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *ins, "-filter_complex", lab + ";" + "".join(f"[v{j}]" for j in range(len(sel))) + f"hstack=inputs={len(sel)}",
                        os.path.join(d, "desert_strip.jpg")], check=True)
    return out


def main():
    root = sys.argv[1]
    res = {}
    for n in sorted(os.listdir(root)):
        d = os.path.join(root, n)
        if "_paused" not in n and os.path.isfile(os.path.join(d, "frames.json")):
            res[n] = classify(d)
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(root, "first.json")
    json.dump(res, open(out, "w"), indent=1)
    groups = {}
    for n, r in res.items():
        c, who, i = n.rsplit("_", 2)
        groups.setdefault((c, who), []).append((int(i), r))
    for (c, who), L in sorted(groups.items()):
        L.sort()
        v = [r["firstDesertS"] for _, r in L]
        ok = [x for x in v if x is not None]
        print(c, who, "first desert frame s:", v, "median", round(S.median(ok), 2) if ok else None, "min-max", (min(ok), max(ok)) if ok else None,
              "| first change s:", [r.get("firstChangeS") for _, r in L], "| cover:", [r.get("cover") for _, r in L])
        g = [r["liftGapS"] for _, r in L if r.get("liftGapS") is not None]
        print("   cover lift -> first desert frame s:", [r.get("liftGapS") for _, r in L], "max", max(g) if g else None)
        fg = [r["fadeGapS"] for _, r in L if r.get("fadeGapS") is not None]
        print("   max frame gap during the cover fade s:", [r.get("fadeGapS") for _, r in L], "max", max(fg) if fg else None)
        ag = [r["afterFadeGapS"] for _, r in L if r.get("afterFadeGapS") is not None]
        print("   max frame gap in the 2.5 s after the fade s:", [r.get("afterFadeGapS") for _, r in L], "max", max(ag) if ag else None)


if __name__ == "__main__":
    main()
