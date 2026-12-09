#!/usr/bin/env python3
"""Drop the metallic-roughness maps of a packed GLB whose runtime never reads them.

python3 tools/glbpack/dropmr.py IN.glb OUT.glb

desert.js paints the dromedary's coat itself (animalMats with kind.coat): it sets roughness .92 and metalness 0 and clears
roughnessMap and metalnessMap, so camel_v4b's tex_rm was downloaded and transcoded for nothing. The material keeps its factors,
the textures and images nobody references any more go, and every other buffer view (meshopt streams, the other KTX2 maps)
is copied byte for byte."""
import json, struct, sys


def load(path):
    b = open(path, "rb").read()
    jl = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    o = 20 + jl
    bl = struct.unpack("<I", b[o:o + 4])[0]
    return j, b[o + 8:o + 8 + bl]


def tex_refs(m):
    pbr = m.get("pbrMetallicRoughness", {})
    for k in ("baseColorTexture", "metallicRoughnessTexture"):
        if k in pbr: yield pbr[k]
    for k in ("normalTexture", "occlusionTexture", "emissiveTexture"):
        if k in m: yield m[k]
    for e in m.get("extensions", {}).values():
        for k, v in e.items():
            if isinstance(v, dict) and "index" in v and k.endswith("Texture"): yield v


def main():
    j, bin_ = load(sys.argv[1])
    for m in j["materials"]:
        m.get("pbrMetallicRoughness", {}).pop("metallicRoughnessTexture", None)
    src = lambda t: t.get("source", next((e["source"] for e in t.get("extensions", {}).values() if "source" in e), None))
    live_t = sorted({r["index"] for m in j["materials"] for r in tex_refs(m)})
    tmap = {o: n for n, o in enumerate(live_t)}
    live_i = sorted({src(j["textures"][t]) for t in live_t})
    imap = {o: n for n, o in enumerate(live_i)}
    for m in j["materials"]:
        for r in tex_refs(m): r["index"] = tmap[r["index"]]
    tex = []
    for o in live_t:
        t = json.loads(json.dumps(j["textures"][o]))
        if "source" in t: t["source"] = imap[t["source"]]
        for e in t.get("extensions", {}).values():
            if "source" in e: e["source"] = imap[e["source"]]
        tex.append(t)
    j["textures"] = tex
    dead = {im["bufferView"] for i, im in enumerate(j["images"]) if i not in imap}
    j["images"] = [j["images"][o] for o in live_i]
    vmap, views, data = {}, [], bytearray()
    for i, v in enumerate(j["bufferViews"]):
        if i in dead: continue
        ext = v.get("extensions", {}).get("EXT_meshopt_compression")
        nv = dict(v)
        while len(data) % 4: data.append(0)
        if ext:
            assert ext.get("buffer", 0) == 0
            es = ext.get("byteOffset", 0)
            nv["extensions"] = {"EXT_meshopt_compression": {**ext, "byteOffset": len(data)}}
            data.extend(bin_[es:es + ext["byteLength"]])
        else:
            assert v.get("buffer", 0) == 0
            s = v.get("byteOffset", 0)
            nv["byteOffset"] = len(data)
            data.extend(bin_[s:s + v["byteLength"]])
        vmap[i] = len(views); views.append(nv)
    for a in j.get("accessors", []):
        if "bufferView" in a: a["bufferView"] = vmap[a["bufferView"]]
    for im in j["images"]: im["bufferView"] = vmap[im["bufferView"]]
    j["bufferViews"] = views
    while len(data) % 4: data.append(0)
    j["buffers"][0]["byteLength"] = len(data)
    js = json.dumps(j, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(data)
    with open(sys.argv[2], "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack("<II", len(data), 0x004E4942)); f.write(data)
    print(sys.argv[2], total)


if __name__ == "__main__":
    main()
