"""Turns the leaf atlases bake.mjs leaves in /tmp/<id>.rgba into assets/trees/<id>.webp (256 px, alpha kept)."""
import glob, os, struct
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", ".."))
for bin_path in sorted(glob.glob(os.path.join(ROOT, "assets", "trees", "*.bin"))):
    tid = os.path.basename(bin_path)[:-4]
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
    print(tid, os.path.getsize(p))
