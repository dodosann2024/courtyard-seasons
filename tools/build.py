#!/usr/bin/env python3
"""Build the static site from src/ into the repo root (served by GitHub Pages).

Outputs: index.html, {jp,cn,kr,eu,sea,desert,serengeti}/index.html, sw.js and content-hashed files in assets/.
"""
import hashlib, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src")
ASSETS = os.path.join(ROOT, "assets")
YARDS = ["def", "jp", "cn", "kr", "eu", "sea", "desert", "serengeti"]
NAMES = {"def": "默认小院", "jp": "日式庭院", "cn": "中式小院", "kr": "韩式小院", "eu": "欧式小院", "sea": "空中海洋", "desert": "沙漠绿洲", "serengeti": "塞伦盖蒂草原"}
PREFETCH_AUDIO = ["loop", "pour", "clack", "fu"]
written = set()


def rd(p, mode="r"):
    with open(os.path.join(SRC, p), mode, **({} if "b" in mode else {"encoding": "utf-8"})) as f:
        return f.read()


def emit(rel_dir, stem, ext, data):
    if isinstance(data, str):
        data = data.encode("utf-8")
    h = hashlib.sha256(data).hexdigest()[:10]
    rel = f"assets/{rel_dir + '/' if rel_dir else ''}{stem}.{h}.{ext}"
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path) or open(path, "rb").read() != data:
        with open(path, "wb") as f:
            f.write(data)
    written.add(os.path.normpath(path))
    return rel


def write(rel, text):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def check_yards():
    """Every yard in YARDS must be switchable from every page: boot.js lists it (yard names and its URL list), the app's
    style switch accepts it, the page has its button, and ui.js takes its list from CY.names instead of keeping one
    (a stale copy there once made the desert button do nothing)."""
    def lists(src):
        return [re.findall(r'"(\w+)"', m) for m in re.findall(r'\[((?:"\w+",)+"\w+")\]', src) if '"def"' in m and '"jp"' in m]
    boot, app, ui, page = rd("boot.js"), rd("app.js"), rd("ui.js"), rd("page.html")
    errs = []
    for name, src in (("boot.js", boot), ("app.js", app)):
        found = lists(src)
        if not found:
            errs.append(f"{name}: no yard list found")
        errs += [f"{name}: yard list {l} is not {YARDS}" for l in found if l != YARDS]
    errs += [f"ui.js: keeps its own yard list {l}" for l in lists(ui)]
    if "Object.keys(C.names)" not in ui:
        errs.append("ui.js: the yard list is not taken from CY.names")
    m = re.search(r"C\.names=\{([^}]*)\}", boot)
    names = dict(re.findall(r'(\w+):"([^"]+)"', m.group(1))) if m else {}
    if list(names) != YARDS or any(names[y] != NAMES[y] for y in YARDS):
        errs.append(f"boot.js: C.names {names} does not match YARDS/NAMES")
    btn = re.findall(r'data-y="(\w+)"', page)
    if btn != YARDS:
        errs.append(f"page.html: yard buttons {btn} are not {YARDS}")
    if errs:
        sys.exit("yard check failed:\n  " + "\n  ".join(errs))


def main():
    check_yards()
    # Audio never changes, so the hashed files in assets/audio are the only copy.
    audio = {}
    adir = os.path.join(ASSETS, "audio")
    # keep Tripo GLBs and the models manifest
    mdir=os.path.join(ASSETS,"models")
    if os.path.isdir(mdir):
        for fn in os.listdir(mdir):
            written.add(os.path.normpath(os.path.join(mdir,fn)))
    # scene theme songs, streamed by the app from fixed names (app.js THEMES); never inlined or prefetched
    mudir = os.path.join(ASSETS, "music")
    themes = set(re.findall(r'"music/([\w.-]+\.mp3)"', rd("app.js")))
    missing = themes - set(os.listdir(mudir) if os.path.isdir(mudir) else [])
    assert not missing, f"theme songs named in app.js but not in assets/music: {missing}"
    for fn in themes:
        written.add(os.path.normpath(os.path.join(mudir, fn)))
    # desert sky panorama (built by tools/skypano.py) and the yard trees (tools/trees/bake.mjs), fetched by fixed name
    for sub in ("tex", "trees"):
        tdir = os.path.join(ASSETS, sub)
        if os.path.isdir(tdir):
            for fn in os.listdir(tdir):
                written.add(os.path.normpath(os.path.join(tdir, fn)))
    # self-hosted three + GLTFLoader for desert Tripo GLBs (no CDN)
    vsrc=os.path.join(SRC,"vendor")
    vdst=os.path.join(ASSETS,"vendor")
    if os.path.isdir(vsrc):
        os.makedirs(vdst,exist_ok=True)
        for fn in os.listdir(vsrc):
            sp,dp=os.path.join(vsrc,fn),os.path.join(vdst,fn)
            if os.path.isfile(sp):
                shutil.copy2(sp,dp)
                written.add(os.path.normpath(dp))
    for fn in sorted(os.listdir(adir)):
        k, h, ext = fn.rsplit(".", 2)
        path = os.path.join(adir, fn)
        with open(path, "rb") as f:
            assert hashlib.sha256(f.read()).hexdigest()[:10] == h, fn
        written.add(os.path.normpath(path))
        audio[k] = f"assets/audio/{fn}"

    def audio_refs(js):
        used = set(re.findall(r'"@a:([A-Za-z0-9_$]+)"', js))
        missing = used - set(audio)
        assert not missing, missing
        return re.sub(r'"@a:([A-Za-z0-9_$]+)"', lambda m: json.dumps(audio[m.group(1)][len("assets/"):]), js)

    app_rel = emit("", "app", "js", audio_refs(rd("app.js")))
    ui_rel = emit("", "ui", "js", rd("ui.js"))
    sea_rel = emit("", "sea", "js", audio_refs(rd("sea.js")))
    desert_rel = emit("", "desert", "js", audio_refs(rd("desert.js")))
    # the savanna is written in parts (src/serengeti/NN-*.js) that share one closure; they are joined in name order
    sdir = os.path.join(SRC, "serengeti")
    ser_js = "\n".join(rd(f"serengeti/{fn}") for fn in sorted(os.listdir(sdir)) if fn.endswith(".js"))
    serengeti_rel = emit("", "serengeti", "js", audio_refs(ser_js))
    thumbs = {y: emit("thumbs", y, "webp", rd(f"thumbs/{y}.webp", "rb")) for y in YARDS}
    # each scene from its default camera, per season, portrait (p) and landscape (l): the page a switch turns to while the
    # scene is made ready (tools/e2e/posters.mjs renders them)
    pdir = os.path.join(SRC, "posters")
    posters = {fn[:-5]: emit("posters", fn[:-5], "webp", rd(f"posters/{fn}", "rb"))
               for fn in sorted(os.listdir(pdir)) if fn.endswith(".webp")} if os.path.isdir(pdir) else {}
    # each walled yard's scatter mask and height field per device class (m phone, d desktop), deflated
    # (tools/e2e/bake-fields.mjs renders them; without them the app renders and reads them back itself)
    fdir = os.path.join(SRC, "fields")
    fields = {fn[:-4]: emit("fields", fn[:-4], "bin", rd(f"fields/{fn}", "rb"))
              for fn in sorted(os.listdir(fdir)) if fn.endswith(".bin")} if os.path.isdir(fdir) else {}

    css = rd("style.css") + rd("ui.css")
    boot = rd("boot.js").strip()
    panelfit = rd("panelfit.js")
    snd = rd("snd.html")
    tpl = rd("page.html")

    # desert model sizes, so the loading indicator can show real progress. ui.js prefetches every model
    # listed here, so only the ones desert.js names are listed; older versions stay on disk but are not downloaded.
    des_js = rd("desert.js")
    msz = {fn[:-4]: os.path.getsize(os.path.join(mdir, fn)) for fn in sorted(os.listdir(mdir))
           if fn.endswith(".glb") and '"%s"' % fn[:-4] in des_js} if os.path.isdir(mdir) else {}

    # the savanna's animal files (56-models.js names each by file:"..."; phones load its _mobile twin), prefetched on its own page
    ser_files = set(re.findall(r'file:"([\w-]+)"', ser_js))
    ssm = [fn[:-4] for fn in sorted(os.listdir(mdir)) if fn.endswith(".glb") and
           (fn[:-4] in ser_files or fn[:-4].endswith("_mobile") and fn[:-11] in ser_files)] if os.path.isdir(mdir) else []

    # the live models by content for the worker's model cache (sw.js), the savanna's first: a file is kept there across releases
    # until its own hash changes
    models = {}
    for k in ssm + list(msz):
        with open(os.path.join(mdir, k + ".glb"), "rb") as f:
            models[k] = hashlib.sha256(f.read()).hexdigest()[:16]

    for y in [None] + YARDS[1:]:
        p = "" if y is None else "../"
        cy = {"p": p, "yard": y or "", "app": app_rel, "sea": sea_rel, "desert": desert_rel, "serengeti": serengeti_rel, "th": thumbs, "po": posters, "fd": fields, "ms": msz, "au": {k: audio[k] for k in PREFETCH_AUDIO}}
        if y == "serengeti":
            cy["sm"] = ssm
        title = "天空之境 | Sky Haven" if y is None else f"{NAMES[y]} · 天空之境 | Sky Haven"
        html = tpl
        for k, v in {
            "{{BOOT}}": "window.CY=" + json.dumps(cy, ensure_ascii=False, separators=(",", ":")) + ";" + boot,
            "{{CSS}}": css, "{{PANELFIT}}": panelfit, "{{SND}}": snd,
            "{{UI}}": ui_rel, "{{APP}}": app_rel, "{{TITLE}}": title,
            "{{YARD}}": y or "", **{"{{T_%s}}" % k: v for k, v in thumbs.items()},
        }.items():
            html = html.replace(k, v)
        html = html.replace("{{P}}", p)
        assert "{{" not in html, re.findall(r"\{\{\w+\}\}", html)
        write("index.html" if y is None else f"{y}/index.html", html)

    core = [app_rel, ui_rel] + list(thumbs.values())
    # textures, models and vendor files keep fixed names, so the cache version follows every file's content, not just the hashed names
    vh = hashlib.sha256()
    for p in sorted(written):
        vh.update(os.path.relpath(p, ROOT).replace(os.sep, "/").encode() + b"\0")
        with open(p, "rb") as f:
            vh.update(hashlib.sha256(f.read()).digest())
    # the cache is named after the desert bundle (the hash the panel shows) plus everything else that was written
    dh = re.search(r"desert\.(\w{6})", desert_rel).group(1)
    version = dh + "-" + vh.hexdigest()[:10]
    warm = sorted("assets/" + os.path.relpath(os.path.join(d, f), ASSETS).replace(os.sep, "/")
                  for sub in ("trees", "tex") for d, _, fs in os.walk(os.path.join(ASSETS, sub)) for f in fs) + [sea_rel, serengeti_rel] + [v for k, v in posters.items() if k.endswith("0")] + list(fields.values())
    sw = rd("sw.js").replace("{{VERSION}}", version).replace("{{CORE}}", json.dumps(core)).replace("{{WARM}}", json.dumps(warm)).replace("{{MODELS}}", json.dumps(models))
    write("sw.js", sw)

    for d, _, files in os.walk(ASSETS):
        for fn in files:
            path = os.path.normpath(os.path.join(d, fn))
            if path not in written:
                os.remove(path)
    total = sum(os.path.getsize(p) for p in written)
    print(f"built: app={app_rel} ui={ui_rel} audio={len(audio)} files, assets total {total/1e6:.2f} MB")


if __name__ == "__main__":
    main()
