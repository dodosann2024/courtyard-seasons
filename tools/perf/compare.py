#!/usr/bin/env python3
"""Before/after table from two real-perf.mjs results taken in the same job (main, then this build).
Usage: compare.py perf-main-webkit.json perf-webkit.json [--md out.md]"""
import json, sys


def load(p):
    try:
        return json.load(open(p))
    except Exception as e:
        print(f"cannot read {p}: {e}", file=sys.stderr)
        return None


def by(d, k, key):
    return {r[key] if isinstance(key, str) else key(r): r for r in (d or {}).get(k, [])}


def f(v, unit=""):
    return "-" if v is None else f"{v:.0f}{unit}" if isinstance(v, (int, float)) else str(v)


def rl(r):
    x = r.get("rl")
    if not x:
        return "-"
    return f"{f(x.get('total'))}: {f(x.get('gpuWait'))}, {f(x.get('afterGpu'))}; {'yes' if x.get('slow') else 'no'}"


def main():
    a, b = load(sys.argv[1]), load(sys.argv[2])
    out = sys.argv[sys.argv.index("--md") + 1] if "--md" in sys.argv else None
    la, lb = sys.argv[sys.argv.index("--labels") + 1].split(",") if "--labels" in sys.argv else ("main", "this build")
    rows = [f"### {sys.argv[2]} against {sys.argv[1]} ({(b or a or {}).get('renderer', '')})", "",
            f"| | {la} | {lb} |", "|---|---|---|"]
    for k, lab in (("first", "first visit"), ("cold", "cold")):
        A, B = by(a, k, "y"), by(b, k, "y")
        for y in B or A:
            ra, rb = A.get(y, {}), B.get(y, {})
            rows.append(f"| {lab} {y}: first frame / interactive (ms) | {f(ra.get('firstFrame'))} / {f(ra.get('interactive'))} | "
                        f"{f(rb.get('firstFrame'))} / {f(rb.get('interactive'))} |")
    A, B = by(a, "switches", lambda r: r["from"] + ">" + r["y"]), by(b, "switches", lambda r: r["from"] + ">" + r["y"])
    for k in B or A:
        ra, rb = A.get(k, {}), B.get(k, {})
        fa, fb = ra.get("frames", {}) or {}, rb.get("frames", {}) or {}
        rows.append(f"| switch {k}: live (ms), frames over 50 ms | {f(ra.get('live'))}, {f(fa.get('over50'))} | {f(rb.get('live'))}, {f(fb.get('over50'))} |")
        if ra.get("rl") or rb.get("rl"):
            rows.append(f"| switch {k}: ready to live (ms): GPU wait, after it; slow | {rl(ra)} | {rl(rb)} |")
        if rb.get("pipe"):
            p = rb["pipe"]
            rows.append(f"| switch {k}: pipeline pre-draw (ms, groups x targets, programs made) | | {f(p.get('ms'))}, {f(p.get('groups'))} x {f(p.get('targets'))}, +{f(p.get('newProgs'))} |")
    A, B = by(a, "orbits", "y"), by(b, "orbits", "y")
    for y in B or A:
        fa, fb = (A.get(y) or {}).get("frames", {}) or {}, (B.get(y) or {}).get("frames", {}) or {}
        rows.append(f"| orbit {y}: p50 / p95 / p99 (ms), over 33 ms | {f(fa.get('p50'))} / {f(fa.get('p95'))} / {f(fa.get('p99'))}, {f(fa.get('over33'))}/{f(fa.get('n'))} | "
                    f"{f(fb.get('p50'))} / {f(fb.get('p95'))} / {f(fb.get('p99'))}, {f(fb.get('over33'))}/{f(fb.get('n'))} |")
    for d, lab in ((a, la), (b, lb)):
        sw = (d or {}).get("switches", [])
        if sw:
            t = [s.get("mem", {}).get("tex") for s in sw if isinstance(s.get("mem"), dict)]
            rows.append(f"| texture MB over the switches, {lab} | {', '.join(f(x) for x in t)} | |")
    text = "\n".join(rows) + "\n"
    print(text)
    if out:
        open(out, "a").write(text + "\n")


main()
