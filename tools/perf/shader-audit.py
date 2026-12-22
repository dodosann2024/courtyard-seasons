#!/usr/bin/env python3
"""shader-audit.mjs's and shader-replay.mjs's results as a Markdown summary: a verdict per hypothesis, the counts per scene and
window, what a program of each kind costs, and what is linked more than once.
Usage: shader-audit.py audit.json [...] [--replay replay.json ...] [--md out.md] [--full]
Files are told apart by what is in them; one that is missing or cut short is reported and skipped. --full: every take's windows
(otherwise the 8-scene take without background work is shown, the others folded).

A verdict is only given on a real GPU: on software GL, or with links made to look slow (--fake-par), the counts hold and the
times do not, so it is PENDING, with the cost per program it would take. A count of nothing is a NO-GO anywhere. The two modes get
a verdict each, over the switches only: what is linked in the background during a stay keeps nobody waiting."""
import json
import re
import statistics
import sys

SWITCH_MS, TOUR_MS = 200, 400  # what a fix has to save, in one switch or over the 8-scene tour
SAME = 0.85                    # "about the same": at least this much of the other's time
ELEVATED = 1.25                # "elevated": at least this much more
PROTECTED = ("desert", "sea")  # call sites in the protected scripts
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


def baked(w):
    """The literals a change to this repo's own open files could take out: not three.js's bloom kernels, not the protected scripts'."""
    return sum(g["n"] for g in w["nearDup"] if g["cause"] == "baked literal" and g["origin"] not in PROTECTED and "KERNEL_RADIUS" not in g["at"])


def bake_wait(w):
    return sum(g["syncMs"] for g in w["dupGroups"] if g["cause"].startswith("impGeo"))


def in_switches(takes, f):
    """(the most in one switch, where), (the most over a take's switches, which). Not in it: the boot and the stays, where the
    default mode prepares the next scene in the background and nobody waits."""
    sw = max(((f(w), f"{t['order']} to {w['scene']}") for t in takes for w in windows(t, "switch")), default=(0, "–"))
    return sw, max(((sum(f(w) for w in windows(t, "switch")), t["order"]) for t in takes), default=(0, "–"))


def by_cost(takes, count, cost, soft, wait=None):
    """GO when count x cost reaches SWITCH_MS in a switch or TOUR_MS over a take's switches; with wait (what the page itself was
    seen to wait on them) only where that reaches it too."""
    sw, tour = in_switches(takes, count)
    whole = max((count(t["whole"]) for t in takes), default=0)
    if not tour[0]:
        return NOGO, "none in a switch" + (f" (up to {whole} a take outside them)" if whole else "")
    txt = f"{sw[0]} in the worst switch ({sw[1]}), {tour[0]} over a take's switches ({tour[1]}; {whole} with the boot and the stays)"
    need = min(SWITCH_MS / sw[0], TOUR_MS / tour[0])
    if cost is None or soft:
        return PENDING, f"{txt}; GO needs {need:.1f} ms or more each" + (", and the page seen waiting as long" if wait else "")
    txt += f"; at {cost:.1f} ms each: {sw[0] * cost:.0f} ms and {tour[0] * cost:.0f} ms (GO from {SWITCH_MS} or {TOUR_MS})"
    # (the replay's ms, the page's ms, the threshold) of each switch and of each take's switches together
    ms = [(count(w) * cost, wait(w) if wait else None, SWITCH_MS) for t in takes for w in windows(t, "switch")]
    ms += [(sum(count(w) for w in windows(t, "switch")) * cost, sum(wait(w) for w in windows(t, "switch")) if wait else None, TOUR_MS) for t in takes]
    if not wait:
        return (GO if any(a >= lim for a, _, lim in ms) else NOGO), txt
    psw, ptour = in_switches(takes, wait)
    txt += f"; the page was seen to wait {psw[0]:.0f} ms and {ptour[0]:.0f} ms on them"
    if any(a >= lim and b >= lim for a, b, lim in ms):
        return GO, txt + ": both reach it"
    a, b = any(a >= lim for a, _, lim in ms), any(b >= lim for _, b, lim in ms)
    return NOGO, txt + (": the two do not agree" if a or b else "")


def cost_of(rep, kind, cls):
    c = ((rep or {}).get("classes", {}).get(kind) or {}).get(cls)
    return c["median"] if c else None


def h1(d, takes, rep):
    return by_cost(takes, lambda w: repeats(w, "impGeo"), cost_of(rep, "bake", "repeatNet"), software(d), bake_wait)


def h2(d):
    """A switch in the two modes: the programs both linked for the day in it, by what was still linking at the default one's click.
    Indicative only: the two modes hand the driver queues of different lengths, which alone moves a link's time to ready, and
    the ratio has no floor in ms."""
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
    cmpd = [o for o in out if o[1] and o[4] and o[4][2] is not None]
    if not cmpd:
        return PENDING, f"up to {pend} night programs still linking at a click, but no such switch shares {MIN_MATCHED} day programs with its cold take", out
    worst = max(cmpd, key=lambda o: o[4][2])
    return (GO if hit else NOGO), (f"up to {pend} night programs still linking at a click; day programs' link to ready then at most "
                                   f"{worst[4][2]:.2f}x the idle driver's ({worst[0]}: {worst[4][0]:.0f} against {worst[4][1]:.0f} ms, {worst[3]} programs; GO from {ELEVATED}x)"), out


def h3(d, takes, rep):
    n = in_switches(takes, lambda w: w["novel"]["seenVsNovelFs"])[1][0]
    if not n:
        return NOGO, "no switch links a new fragment source with a vertex source already linked"
    txt = f"up to {n} programs over a take's switches bring a new fragment source to a vertex source already linked"
    r = ((rep or {}).get("ratios") or {}).get("main") or {}
    seen, shared, each = r.get("seenVsToNovel"), r.get("sharedVsToSeenVs"), cost_of(rep, "main", "seenVs")
    if software(d) or None in (seen, shared, each):
        return PENDING, txt
    same, cost = seen >= SAME, max(0, each * (1 - shared))
    txt += f"; such a program costs {seen:.2f}x a wholly new one (the driver gives {'little or ' if same else ''}{'no' if same else 'some'} credit for the vertex source)"
    txt += f", and {shared:.2f}x of that with the compiled vertex shader attached again: {cost:.1f} ms saved each, {cost * n:.0f} ms a take"
    return (GO if same and cost * n >= TOUR_MS else NOGO), txt + f" (GO: about the same, from {SAME}x, and {TOUR_MS} ms to save)"


def h4(d, takes, rep):
    v, why = by_cost(takes, baked, cost_of(rep, "main", "numerals"), software(d))
    out = max((literals(t["whole"]) - baked(t["whole"]) for t in takes), default=0)
    return v, why + (f"; {out} more a take left out, not ours to change (three.js's bloom kernels, the protected scripts)" if out else "")


def h5(d, takes, rep):
    v, why = by_cost(takes, mismatches, cost_of(rep, "main", "repeat"), software(d))
    k = [t["keyCheck"] for t in takes]
    g = max((x["sameTextGroups"] for x in k), default=0)
    if not g:
        n = max((x["distinctKeys"] for x in k), default=0)
        covered = sorted({w["scene"] for t in takes for w in t["windows"]})
        return v, f"0 texts under more than one cache key, of up to {n} keys a take, over {len(covered)} scenes ({', '.join(covered)})"
    # three numbers a shader material's text anew once nothing holds it: no other way of making the key would have kept these
    gone = max((repeats(t["whole"], "another cache key, same text (released)") for t in takes), default=0)
    return v, f"{why}; {g} text(s) under several keys, {gone} of the links after the earlier program had been released (three gives the same text a new id then: the release is the cause, not the key)"


TITLES = {"H1": "`impGeo` bake churn (`app.js:6662-6671`): the same program linked again after `bm.dispose()`",
          "H2": "the night pass still linking under a switch (`:5725-5729`, `:5800-5809`)",
          "H3": "stage sharing (`:3623-3654`): a vertex source compiled again for each fragment source",
          "H4": "numbers baked into the text (`:5524`, `:6674`, `:4646`), expected NO-GO",
          "H5": "different cache keys, identical GLSL"}


MODES = {"default": "a visitor's switches", "nopre": "every switch cold"}


def verdicts(audits, replays):
    """Each mode by itself: what a visitor meets, and what a switch costs when nothing was prepared."""
    per = {}
    for d in audits:
        rep = next((r for r in replays if r["browser"] == d["browser"] and software(r) == software(d)), None)
        for m in MODES:
            T = [t for t in d["takes"] if t["mode"] == m]
            for h, f in (("H1", h1), ("H3", h3), ("H4", h4), ("H5", h5)):
                per.setdefault((h, m), []).append((d, *(f(d, T, rep) if T else (PENDING, "this mode was not taken"))))
        per.setdefault(("H2", "default"), []).append((d, *h2(d)[:2]))

    def overall(L):
        # a real GPU's word counts over software GL's, and one GO is a GO
        vs = {x[1] for x in ([x for x in L if not software(x[0])] or L)}
        return GO if GO in vs else PENDING if PENDING in vs else NOGO
    out = ["| | hypothesis | " + " | ".join(f"{m}: {t}" for m, t in MODES.items()) + " |", "|---|---|---|---|"]
    for h in TITLES:
        c = [f"**{overall(per[h, m])}**" + (" (indicative only)" if h == "H2" else "") if (h, m) in per else "(what default is held against)" for m in MODES]
        out.append(f"| {h} | {TITLES[h]} | {' | '.join(c)} |")
    out += ["", "H2 is indicative only, whichever way it falls: the two modes hand the driver queues of different lengths, which alone moves a program's link to ready, and the ratio has no floor in ms.",
            "", "| | mode | where | why |", "|---|---|---|---|"]
    for h in TITLES:
        for m in MODES:
            out += [f"| {h} | {m} | {label(d)}: {v}{' (indicative only)' if h == 'H2' else ''} | {cell(why)} |" for d, v, why in per.get((h, m), [])]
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
    out = ["| browser | programs | new | exact repeat | one number changed | new fs, seen vs | new fs, vs object shared | bake, new + drawn | bake, repeat + drawn | bake, drawn again | bake, repeat alone |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    for r in R:
        for k, c in r["classes"].items():
            v = [f"{c[x]['median']:.1f} (p90 {c[x]['p90']:.1f})" if x in c else "–" for x in ("novel", "repeat", "numerals", "seenVs", "sharedVs", "novelDrawn", "repeatDrawn", "warmDraw", "repeatNet")]
            out.append(f"| {r['browser']}{' (software GL)' if software(r) else ''} | {k} (n={c['novel']['n']}) | " + " | ".join(v) + " |")
        if r["batch"]:
            out.append(f"| {r['browser']} | {r['batch'][0]['n']} new at once | {', '.join(num(float(b['perProgramMs'])) for b in r['batch'])} each | | | | | | | | |")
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
                if d.get("cut"):
                    notes.append(f"{x}: cut short ({d['cut']})")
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
