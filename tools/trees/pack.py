"""Turns the maps bake.mjs leaves in /tmp into assets/trees/<id>.webp (leaf atlas, alpha kept) and <id>_bark.webp, both 256 px."""
import glob, os, struct

ONLY = [t for t in os.environ.get("ONLY", "").split(",") if t]
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", ".."))
for bin_path in sorted(glob.glob(os.path.join(ROOT, "assets", "trees", "*.bin"))):
    tid = os.path.basename(bin_path)[:-4]
    if ONLY and tid not in ONLY:
        continue
    with open(f"/tmp/{tid}.rgba", "rb") as f:
        n = struct.unpack("<I", f.read(4))[0]
        im = Image.frombytes("RGBA", (n, n), f.read(n * n * 4))
    # premultiply-safe downscale: spread colour into transparent texels first so cutout edges stay leaf-coloured
    rgb = im.convert("RGB").resize((n // 8, n // 8), Image.BOX).resize((n, n), Image.BILINEAR)
    a = im.getchannel("A")
    filled = Image.composite(im.convert("RGB"), rgb, a.point(lambda v: 255 if v > 8 else 0))
    out = filled.convert("RGBA")
    out.putalpha(a)
    out = out.resize((256, 256), Image.LANCZOS)
    p = os.path.join(ROOT, "assets", "trees", tid + ".webp")
    out.save(p, "WEBP", quality=82, method=6)
    with open(f"/tmp/{tid}_bark.rgba", "rb") as f:
        n = struct.unpack("<I", f.read(4))[0]
        bark = Image.frombytes("RGBA", (n, n), f.read(n * n * 4)).convert("RGB").resize((256, 256), Image.LANCZOS)
    pb = os.path.join(ROOT, "assets", "trees", tid + "_bark.webp")
    bark.save(pb, "WEBP", quality=80, method=6)
    print(tid, os.path.getsize(p), os.path.getsize(pb))
