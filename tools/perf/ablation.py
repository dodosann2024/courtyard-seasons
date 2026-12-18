#!/usr/bin/env python3
"""The ablation's takes (real-perf.mjs --abl) as a table per yard: each take against the mean of the plain takes before and
after it (base, base2), so the runner's drift over the takes shows as the gap between those two.
Usage: ablation.py perf-ablation.json [--md out.md]"""
import json, sys


def main():
    try:
        d = json.load(open(sys.argv[1]))
    except Exception as e:
        print(f"cannot read {sys.argv[1]}: {e}", file=sys.stderr)
        return
    out = sys.argv[sys.argv.index("--md") + 1] if "--md" in sys.argv else None
    rows = [f"### Ablation, {sys.argv[1]} ({d.get('renderer', '')})", "",
            "| yard | take | settled after (s) | p50 / p95 (ms) | drawn/s | draws per drawn | GPU per frame (ms) | composer JS (ms) | vs plain: drawn/s, GPU | detail |",
            "|---|---|---|---|---|---|---|---|---|---|"]
    by = {}
    for r in d.get("ablation", []):
        by.setdefault(r["y"], []).append(r)
    for y, L in by.items():
        plain = [r for r in L if r["v"] in ("base", "base2")]
        fps0 = sum(r["drawnFps"] for r in plain) / len(plain) if plain else 0
        gpu0 = sum(r["gpuMs"] for r in plain) / len(plain) if plain else 0
        for r in L:
            dv = "" if r["v"] in ("base", "base2") or not plain else \
                f"{r['drawnFps'] - fps0:+.1f}, {r['gpuMs'] - gpu0:+.1f} ms"
            ex = r.get("extra") or r.get("merged") or ""
            rows.append(f"| {y} | {r['v']} | {r.get('settleMs', 0) / 1000:.1f} | {r['p50']} / {r['p95']} | {r['drawnFps']} | {r['drawsPerDrawn']} | {r['gpuMs']} | {r['composerJsMs']} | {dv} | "
                        f"{json.dumps(ex) if ex else ''} |")
    text = "\n".join(rows) + "\n"
    print(text)
    if out:
        open(out, "a").write(text + "\n")


main()
