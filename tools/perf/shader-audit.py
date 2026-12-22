#!/usr/bin/env python3
"""shader-audit.mjs's and shader-replay.mjs's results as a Markdown summary: a verdict per hypothesis, the counts per scene and
window, what a program of each kind costs, and what is linked more than once.
Usage: shader-audit.py audit.json [...] [--replay replay.json ...] [--md out.md] [--full]
Files are told apart by what is in them; one that is missing or cut short is reported and skipped. --full: every take's windows
(otherwise the 8-scene take without background work is shown, the others folded).

A verdict is only given on a real GPU: on software GL, or with links made to look slow (--fake-par), the counts hold and the
times do not, so it is PENDING, with the cost per program it would take. A count of nothing is a NO-GO anywhere."""
import json
import re
import statistics
import sys

SWITCH_MS, TOUR_MS = 200, 400  # what a fix has to save, in one switch or over the 8-scene tour
SAME = 0.85                    # "about the same": at least this much of the other's time
ELEVATED = 1.25                # "elevated": at least this much more
MIN_MATCHED = 5                # programs a switch must share between its two takes to be compared
GO, NOGO, PENDING = "GO", "NO-GO", "PENDING"


def med(a):
    return statistics.median(a) if a else None


def num(x, unit=""):
    return "–" if x is None else f"{x:g}{unit}" if isinstance(x, int) else f"{x:.1f}{unit}"


def cell(s):
    return str(s).replace("|", "\\|").replace("\n", " ")


def counts(d):
    return ", ".join(f"{k} {v}" for k, v in sorted(d.items(), key=lambda kv: -kv[1])) if d else "–"


def software(d):
    # WebKit says "Apple GPU" on every machine: only its macOS build has one
    if d["browser"] == "webkit" and not d["platform"].startswith("darwin"):
        return True
    return bool(d.get("fakePar")) or bool(re.search(r"swiftshader|llvmpipe|softpipe|software", d.get("renderer") or "", re.I))


def label(d):
    return f"{d['browser']}{' mobile' if d.get('mobile') else ' desktop'}{' (software GL)' if software(d) else ''}"


def windows(t, kind=None):
    return [w for w in t["windows"] if kind is None or w["window"] == kind]


def rows(t):
    return [dict(zip(t["cols"], r)) for r in t["programs"]]


def repeats(w, cause):
    return sum(g["n"] for g in w["dupGroups"] if g["cause"].startswith(cause))


def literals(w):
    return sum(g["n"] for g in w["nearDup"] if g["cause"] == "baked literal")


def mismatches(w):
    return repeats(w, "another cache key")


def by_cost(takes, count, cost, soft):
    """GO when count x cost reaches SWITCH_MS in a switch or TOUR_MS over a whole take."""
    sw = max(((count(w), f"{t['order']}/{t['mode']} to {w['scene']}") for t in takes for w in windows(t, "switch")), default=(0, "–"))
    tour = max(((count(t["whole"]), f"{t['order']}/{t['mode']}") for t in takes), default=(0, "–"))
    visitor = max((count(w) for t in takes if t["mode"] == "default" for w in windows(t, "switch")), default=sw[0])
    also = f"; at most {visitor} in a default-mode switch" if visitor != sw[0] else ""
    txt = f"{sw[0]} in the worst switch ({sw[1]}{also}), {tour[0]} in the worst take ({tour[1]})"
    if not tour[0]:
        return NOGO, "none found"
    need = min(lim / n for lim, n in ((SWITCH_MS, sw[0]), (TOUR_MS, tour[0])) if n)
    if cost is None or soft:
        return PENDING, f"{txt}; GO needs {need:.1f} ms or more each"
    ms = (sw[0] * cost, tour[0] * cost)
    return (GO if ms[0] >= SWITCH_MS or ms[1] >= TOUR_MS else NOGO), f"{txt}; at {cost:.1f} ms each: {ms[0]:.0f} ms and {ms[1]:.0f} ms (GO from {SWITCH_MS} or {TOUR_MS})"


def cost_of(rep, kind, cls):
    c = ((rep or {}).get("classes", {}).get(kind) or {}).get(cls)
    return c["median"] if c else None


def h1(d, rep):
    c = cost_of(rep, "bake", "repeatDrawn")
    v, why = by_cost(d["takes"], lambda w: repeats(w, "impGeo"), c, software(d))
    m = max((sum(g["syncMs"] for g in t["whole"]["dupGroups"] if g["cause"].startswith("impGeo")) for t in d["takes"]), default=0)
    return v, why + ("" if software(d) else f"; the page itself waited {m:.0f} ms on them in the worst take")


def h2(d):
    """A switch in the two modes: the programs both linked for the day in it, by what was still linking at the default one's click."""
    out, pend, seen = [], 0, 0
    for order in dict.fromkeys(t["order"] for t in d["takes"]):
        T = {t["mode"]: t for t in d["takes"] if t["order"] == order}
        if len(T) < 2:
            continue
        P = {m: rows(t) for m, t in T.items()}
        for w, w0 in zip(windows(T["default"], "switch"), windows(T["nopre"], "switch")):
            night = sum((w["link"].get("pendingByOrigin") or {}).get(o, 0) for o in ("night", "bgNight"))
            allp = w["link"]["pendingAtClick"]
            pend, seen = max(pend, night), seen + (allp is not None)

            def day(m, x):
                return {(p["v"], p["f"]): p["r"] - p["t"] for p in P[m][x["range"][0]:x["range"][1]] if p["o"] == "warm" and p["r"] is not None}
            a, b = day("default", w), day("nopre", w0)
            both = [k for k in a if k in b]
            r = None
            if len(both) >= MIN_MATCHED:
                ma, mb = med([a[k] for k in both]), med([b[k] for k in both])
                r = (ma, mb, ma / mb if mb else None)
            out.append((f"{order} to {w['scene']}", night, allp, len(both), r))
    if not seen:
        return (PENDING, "both modes are needed, and a driver that says when a link is done", out)
    if software(d):
        return PENDING, f"up to {pend} night programs still linking at a click, but how long a link takes is made up here", out
    if not pend:
        return NOGO, "no night program was still linking at any click", out
    hit = [o for o in out if o[1] and o[4] and o[4][2] and o[4][2] >= ELEVATED]
    cmpd = [o for o in out if o[1] and o[4]]
    if not cmpd:
        return PENDING, f"up to {pend} night programs still linking at a click, but no such switch shares {MIN_MATCHED} day programs with its cold take", out
    worst = max(cmpd, key=lambda o: o[4][2] or 0)
    return (GO if hit else NOGO), (f"up to {pend} night programs still linking at a click; day programs' link to ready then at most "
                                   f"{worst[4][2]:.2f}x the idle driver's ({worst[0]}: {worst[4][0]:.0f} against {worst[4][1]:.0f} ms, {worst[3]} programs; GO from {ELEVATED}x)"), out


def h3(d, rep):
    n = max((t["whole"]["novel"]["seenVsNovelFs"] for t in d["takes"]), default=0)
    txt = f"up to {n} programs a take bring a new fragment source to a vertex source already linked"
    if not n:
        return NOGO, "no vertex source is linked with a second fragment source"
    r = ((rep or {}).get("ratios") or {}).get("main")
    if not r or software(d) or software(rep):
        return PENDING, txt
    seen, shared = r["seenVsToNovel"], r["sharedVsToSeenVs"]
    same = seen >= SAME
    cost = (cost_of(rep, "main", "seenVs") or 0) * (1 - shared)
    txt += f"; such a program costs {seen:.2f}x a wholly new one (the driver gives {'little or ' if same else ''}{'no' if same else 'some'} credit for the vertex source)"
    txt += f", and {shared:.2f}x of that with the compiled vertex shader attached again: {max(0, cost):.1f} ms saved each, {max(0, cost) * n:.0f} ms a take"
    return (GO if same and cost * n >= TOUR_MS else NOGO), txt + f" (GO: about the same, from {SAME}x, and {TOUR_MS} ms to save)"


def h4(d, rep):
    return by_cost(d["takes"], literals, cost_of(rep, "main", "numerals"), software(d))


def h5(d, rep):
    v, why = by_cost(d["takes"], mismatches, cost_of(rep, "main", "repeat"), software(d))
    k = [t["keyCheck"] for t in d["takes"]]
    g = max((x["sameTextGroups"] for x in k), default=0)
    if v == NOGO and why == "none found":
        n = max((x["distinctKeys"] for x in k), default=0)
        covered = sorted({s for t in d["takes"] for s in t["scenes"]})
        why = f"0 texts under more than one cache key, of up to {n} keys a take, over {len(covered)} scenes ({', '.join(covered)})"
    # three numbers a shader material's text anew once nothing holds it: no other way of making the key would have kept these
    gone = max((repeats(t["whole"], "another cache key, same text (released)") for t in d["takes"]), default=0)
    return v, why + (f"; {g} text(s) under several keys, {gone} of the links after the earlier program had been released (three gives the same text a new id then: the release is the cause, not the key)" if g else "")


TITLES = {"H1": "`impGeo` bake churn (`app.js:6662-6671`): the same program linked again after `bm.dispose()`",
          "H2": "the night pass still linking under a switch (`:5725-5729`, `:5800-5809`)",
          "H3": "stage sharing (`:3623-3654`): a vertex source compiled again for each fragment source",
          "H4": "numbers baked into the text (`:5524`, `:6674`, `:4646`), expected NO-GO",
          "H5": "different cache keys, identical GLSL"}


def verdicts(audits, replays):
    per = {}
    for d in audits:
        rep = next((r for r in replays if r["browser"] == d["browser"] and software(r) == software(d)), None)
        for h, f in (("H1", h1), ("H2", lambda d, r: h2(d)[:2]), ("H3", h3), ("H4", h4), ("H5", h5)):
            per.setdefault(h, []).append((d, *f(d, rep)))
    out = ["| | hypothesis | verdict | where | why |", "|---|---|---|---|---|"]
    for h in TITLES:
        L = per.get(h, [])
        # a real GPU's word counts over software GL's, and one GO is a GO
        real = [x for x in L if not software(x[0])] or L
        vs = {x[1] for x in real}
        v = GO if GO in vs else PENDING if PENDING in vs else NOGO
        for i, (d, vv, why) in enumerate(L):
            out.append(f"| {h if not i else ''} | {TITLES[h] if not i else ''} | {f'**{v}**' if not i else ''} | {label(d)}: {vv} | {cell(why)} |")
    return out


HEAD = ["| window | scene | ms | links | new pairs (vs / fs) | repeats: bake / other key / other | numerals only: baked / state | state variants | by call site | link step (ms) | ready p50 / p95 (ms) | pending at the click | linked ahead / first use |",
        "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]


def row(w, name, scene, ms):
    nv, k, near = w["novel"], w["link"], sum(g["n"] for g in w["nearDup"])
    b, m = repeats(w, "impGeo"), mismatches(w)
    p = "–" if k["pendingAtClick"] is None else f"{k['pendingAtClick']}" + (f" ({counts(k['pendingByOrigin'])})" if k.get("pendingByOrigin") else "")
    r = k["perProgramReadyMs"]
    return (f"| {name} | {scene} | {num(ms)} | {w['links']} | {nv['pair']} ({nv['vs']} / {nv['fs']}) | {b} / {m} / {w['dup']['n'] - b - m} | {literals(w)} / {near - literals(w)} | {w['stateVariants']['extra']} | {counts(w['byOrigin'])} | "
            f"{num(k['stepMs'])} | {num(r['p50'])} / {num(r['p95'])} | {p} | {w['coverage']['warmed']} / {w['coverage']['firstUseMiss']} |")


def take(t):
    out = list(HEAD)
    for w in t["windows"]:
        out.append(row(w, w["window"] + ("" if w.get("done", True) else " (not done)"), f"{w['from']} → {w['scene']}" if w["window"] == "switch" else w["scene"], w["ms"]))
    out.append(row(t["whole"], "**whole take**", "", None))
    if t["errors"]:
        out += ["", f"Errors ({len(t['errors'])}): " + "; ".join(cell(e)[:160] for e in t["errors"][:4])]
    return out


def details(t):
    w, k, out = t["whole"], t["keyCheck"], []
    if w["dupGroups"]:
        out += ["", "Linked again with exactly the same text:", "", "| times | why | from | program | kB | page waited (ms) |", "|---|---|---|---|---|---|"]
        out += [f"| {g['n']} | {g['cause']} | {g['origin']} | {cell(g['name'])} | {g['kB']} | {g['syncMs']} |" for g in w["dupGroups"][:10]]
    if w["nearDup"]:
        out += ["", "The same but for numbers:", "", "| programs | kind | from | program | numbers | in |", "|---|---|---|---|---|---|"]
        out += [f"| {g['n']} | {g['cause']} | {g['origin']} | {cell(g['name'])} | {cell(', '.join(' → '.join(v) for v in g['values']))} | `{cell(g['at']).replace('`', '')}` |" for g in w["nearDup"][:14]]
    if w["stateVariants"]["byField"]:
        out += ["", "The same material for another state of the scene, by what differs: " + counts(w["stateVariants"]["byField"]) + "."]
    out += ["", f"Cache keys: {k['distinctKeys']} keys and {k['distinctPairs']} texts among {k['keyed']} of three's links ({k['unkeyed']} not three's); {k['sameTextGroups']} texts under more than one key"
            + (f" (+{k['extraKeys']}: by scene {counts(k['byScene'])}; by field {counts(k['byFields'])})" if k["extraKeys"] else "") + "."]
    if t["otherStacks"]:
        out += ["", "Links from a call site without a name: " + "; ".join(f"{s['n']} x `{s['stack'][:200]}`" for s in t["otherStacks"][:5])]
    return out


def h5_table(audits):
    """The key check scene by scene (the 8-scene takes): keys whose text another key already had."""
    out = []
    for d in audits:
        for t in d["takes"]:
            if len(t["scenes"]) < 8:
                continue
            c = {y: [0, 0] for y in t["scenes"]}
            for w in t["windows"]:
                c[w["scene"]][0] += w["links"]
                c[w["scene"]][1] += mismatches(w)
            if not out:
                out = ["| identical GLSL under another key / links | " + " | ".join(t["scenes"]) + " | all |", "|---|" + "---|" * (len(c) + 1)]
            out.append(f"| {label(d)}, {t['mode']} | " + " | ".join(f"{m} / {n}" for n, m in c.values()) + f" | {sum(m for _, m in c.values())} / {t['whole']['links']} |")
    return out


def replay_table(R):
    out = ["| browser | programs | new | exact repeat | one number changed | new fs, seen vs | new fs, vs object shared | bake, new + drawn | bake, repeat + drawn |", "|---|---|---|---|---|---|---|---|---|"]
    for r in R:
        for k, c in r["classes"].items():
            v = [f"{c[x]['median']:.1f} (p90 {c[x]['p90']:.1f})" if x in c else "–" for x in ("novel", "repeat", "numerals", "seenVs", "sharedVs", "novelDrawn", "repeatDrawn")]
            out.append(f"| {r['browser']}{' (software GL)' if software(r) else ''} | {k} (n={c['novel']['n']}) | " + " | ".join(v) + " |")
        if r["batch"]:
            out.append(f"| {r['browser']} | {r['batch'][0]['n']} new at once | {', '.join(num(float(b['perProgramMs'])) for b in r['batch'])} each | | | | | | |")
    return out


def fyi(audits):
    """The rain chain's keys: "jpw"+code.length+frag.length runs two lengths together, "jpd"+toFixed(2) rounds a height the text has to 3 places."""
    keys, clash = {}, []
    for d in audits:
        for t in d["takes"]:
            for k, n in t["keyCheck"]["jpwKeys"].items():
                keys[k] = max(keys.get(k, 0), n)
            clash += [c for c in t["keyCheck"]["sameKeyOtherText"] if c["custom"] not in {x["custom"] for x in clash}]
    out = []
    if keys:
        out.append(f"- The rain chain's cache keys seen: {', '.join(f'`{k}`' for k in sorted(keys))}. `\"jpw\"+code.length+frag.length` (`app.js:5516`) is made of the two texts' lengths run together, not of the texts, "
                   "and `\"jpd\"+fallH.toFixed(2)` (`:5524`) rounds a number the text holds to three places: two different shaders could get one key, and the second would be drawn with the first's program. "
                   + ("" if clash else "No key was seen with two texts. (Two that share a key at once cannot be seen here, as three never makes the second.)"))
    for c in clash[:6]:
        out.append(f"- One cache key, {c['texts']} texts: `{cell(c['custom'])}` ({cell(c['name'])}).")
    return out


def main():
    a, audits, replays, notes, md, full = sys.argv[1:], [], [], [], None, False
    while a:
        x = a.pop(0)
        if x == "--md":
            md = a.pop(0)
        elif x == "--full":
            full = True
        elif x != "--replay":
            try:
                d = json.load(open(x, encoding="utf-8"))
            except Exception as e:
                notes.append(f"{x}: not read ({e})")
                continue
            if d.get("tool") == "shader-replay":
                replays.append(d)
            elif d.get("tool") == "shader-audit":
                for t in d["takes"]:
                    if "whole" not in t:
                        notes.append(f"{x}: {t['order']}/{t['mode']} was not finished ({'; '.join(t['errors'])[:200]})")
                d["takes"] = [t for t in d["takes"] if "whole" in t]
                notes += [f"{x}: {e}" for e in d["errors"]]
                (audits if d["takes"] else notes).append(d if d["takes"] else f"{x}: no take finished")
            else:
                notes.append(f"{x}: neither an audit nor a replay")
    out = ["## Shader audit", ""]
    if not audits:
        out.append("Nothing was measured.")
    else:
        out += verdicts(audits, replays)
        if any(software(d) for d in audits):
            out += ["", "On software GL the counts are the app's; every time in the tables is that machine's, and with `--fake-par` a link's 400 ms are made up."]
        T = h5_table(audits)
        if T:
            out += ["", "### Cache keys against texts, per scene", ""] + T
        for d in audits:
            real = [o for o in h2(d)[2] if o[4] or o[1]]
            if real and not software(d):
                out += ["", f"### Day programs' link to ready, {label(d)}: a visitor's switch against a cold one on an idle driver", "",
                        "| switch | night / all pending at the click | programs in both | default p50 (ms) | cold p50 (ms) | ratio |", "|---|---|---|---|---|---|"]
                out += [f"| {n} | {p} / {q} | {m} | " + (f"{r[0]:.0f} | {r[1]:.0f} | {r[2]:.2f} |" if r and r[2] else "– | – | – |") for n, p, q, m, r in real]
    if replays:
        out += ["", "### What one program costs (median, ms)", ""] + replay_table(replays)
    for d in audits:
        out += ["", f"### {label(d)}: {cell(d['renderer'])}"]
        for t in sorted(d["takes"], key=lambda t: (len(t["scenes"]) < 8, t["mode"] != "nopre")):
            head = f"{t['order']} ({' → '.join(t['scenes'])}), {t['mode']}"
            body = take(t) + details(t)
            if full or (len(t["scenes"]) >= 8 and t["mode"] == "nopre"):
                out += ["", f"**{head}**", ""] + body
            else:
                out += ["", f"<details><summary>{head}: {t['whole']['links']} links, {t['whole']['unique']['pair']} texts</summary>", ""] + body + ["", "</details>"]
    f = fyi(audits)
    if f:
        out += ["", "### FYI", ""] + f
    if notes:
        out += ["", "### Not complete", ""] + [f"- {cell(n)}" for n in notes]
    text = "\n".join(out) + "\n"
    print(text)
    if md:
        with open(md, "a", encoding="utf-8") as fh:
            fh.write(text + "\n")


main()
