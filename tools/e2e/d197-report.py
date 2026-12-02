#!/usr/bin/env python3
"""d197: compare.md from the first-switch runs (d197-first.mjs), the flip run (d195-flip.mjs) and perf2 (d183-proof.mjs).
Usage: d197-report.py <out.md> <label>=<first FR dir> ... [flip=<flip_desk.json>] [perf=<perf.json>]"""
import json, statistics, sys

out, args = sys.argv[1], sys.argv[2:]
L = ["# d197: first switches of a fresh session on software GL", "",
     "SwiftShader, desktop 1280x720, a fresh browser per sample, main and branch alternating. The page loads jp; the switches "
     "jp->cn, cn->kr, kr->eu follow, each 2 s after the one before has finished.",
     "- **pill on screen**: the first screen frame (CDP screencast) showing the pill, which the test outlines in magenta in both builds.",
     "- **longest still**: the longest time without a new screen frame, from the click to the end of the switch.", ""]
med = lambda v: round(statistics.median(v), 2) if v else None
for a in args:
    k, p = a.split("=", 1)
    if k == "flip":
        R = json.load(open(p))
        L += ["## Page flip (d195-flip, desktop)", "", "| build | shown | click to curl start, s |", "|---|---|---|"]
        for w in ("main", "branch"):
            v = [r for n, r in R.items() if f"_{w}_" in n]
            L.append(f"| {w} | {sum(r['shown'] for r in v)}/{len(v)} | {', '.join(str(r['turnS'][0]) for r in v if r['turnS'])} |")
        L.append("")
        continue
    if k == "perf":
        P = json.load(open(p))
        L += ["## Perf (perf2: NOHOLD=1 DRAWN=1, a fresh page per sample, main and branch alternating, 4 s measured; trimmed median of the per-sample median JS ms per drawn frame; ratio branch/main)", "",
              "| device | case | samples main/branch | main | branch | ratio |", "|---|---|---|---|---|---|"]
        for dev in ("desktop", "mobile"):
            for c, r in ((P.get(dev) or {}).get("rerun") or {}).get("cases", {}).items():
                L.append(f"| {dev} | {c} | {len(r['main'])}/{len(r['new'])} | {r.get('medMain')} | {r.get('medNew')} | {r.get('ratio')} |")
        for dev in ("desktop", "mobile"):
            for c, r in ((P.get(dev) or {}).get("rerun") or {}).get("twoRoundRuns", {}).items():
                L.append(f"| {dev} | {c} (first run, 2 rounds; over 1.15, so taken again with 4 rounds above) | {len(r['main'])}/{len(r['new'])} | {r.get('medMain')} | {r.get('medNew')} | {r.get('ratio')} |")
        L.append("")
        continue
    R = json.load(open(p + "/first_switches.json"))
    L += [f"## {k}", "", "| switch | build | pill on screen, s (per round) | median | longest still, s (per round) | median | switch done, s (median) |",
          "|---|---|---|---|---|---|---|"]
    for i in range(3):
        for w in ("main", "branch"):
            rs = [r["switches"][i] for n, r in sorted(R.items()) if n.startswith(w + "_") and len(r["switches"]) > i]
            pp = [s["pillPaintS"] for s in rs if s["pillPaintS"] is not None]
            fz = [s["freezeS"] for s in rs]
            dn = [s["doneS"] for s in rs if s["doneS"] is not None]
            nm = f"{i+1} {rs[0]['from']}->{rs[0]['to']}" if rs else str(i + 1)
            L.append(f"| {nm} | {w} | {', '.join(map(str, pp))}{' (+%d without the pill)' % (len(rs) - len(pp)) if len(pp) < len(rs) else ''} | {med(pp)} | {', '.join(map(str, fz))} | {med(fz)} | {med(dn)} |")
    L.append("")
open(out, "w").write("\n".join(L) + "\n")
print("\n".join(L))
