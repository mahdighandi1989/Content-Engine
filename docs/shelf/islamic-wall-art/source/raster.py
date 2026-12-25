"""PDF -> 300 dpi PNG with at most 256 colours.  Every flat glaze keeps its exact value; only the in-between shades of
smoothed edges are merged with their nearest neighbour, so the file stays small without JPEG noise."""
import subprocess, os, struct
import numpy as np
from PIL import Image, ImageCms, PngImagePlugin
Image.MAX_IMAGE_PIXELS = None
SRGB = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes(); SRGB = SRGB[:24]+struct.pack('>6H', 2026, 12, 25, 0, 0, 0)+SRGB[36:]      # a fixed date, so the same picture is the same file

def rgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))

def raster(pdf, out, fills, dpi=300, text=None):
    tmp = out[:-4]+'.tmp'; subprocess.run(['pdftoppm', '-r', str(dpi), '-singlefile', pdf, tmp], check=True)
    a = np.asarray(Image.open(tmp+'.ppm')); os.remove(tmp+'.ppm'); h, w, _ = a.shape
    v = (a[..., 0].astype(np.uint32) << 16) | (a[..., 1].astype(np.uint32) << 8) | a[..., 2]
    flat = v.ravel(); count = np.bincount(flat, minlength=1 << 24); used = np.nonzero(count)[0]
    base = [(r << 16)+(g << 8)+b for r, g, b in map(rgb, dict.fromkeys(fills))]
    U = np.stack([used >> 16, (used >> 8) & 255, used & 255], 1).astype(np.int32); P = np.array([[c >> 16, (c >> 8) & 255, c & 255] for c in base], np.int32)
    near = lambda q: ((U-q)**2).sum(1)
    d = np.min([near(q) for q in P], 0)
    for c in used[np.argsort(-count[used])][:140]:              # the shades that cover most ink ...
        q = np.array([c >> 16, (c >> 8) & 255, c & 255]); n = near(q)
        if len(P) < 200 and d[np.searchsorted(used, c)] > 0: P = np.vstack([P, q]); d = np.minimum(d, n)
    while len(P) < 256 and d.max() > 0: q = U[d.argmax()]; P = np.vstack([P, q]); d = np.minimum(d, near(q))   # ... then whatever is still furthest off
    lut = np.zeros(1 << 24, np.uint8); lut[used] = ((U[:, None, :]-P[None, :, :])**2).sum(2).argmin(1); worst = float(np.sqrt(d.max()))
    im = Image.fromarray(lut[v]); im.putpalette(P.astype(np.uint8).tobytes()); im.info.clear(); info = PngImagePlugin.PngInfo()
    for k, t in (text or {}).items(): info.add_itxt(k, t)
    im.save(out, optimize=True, dpi=(dpi, dpi), icc_profile=SRGB, pnginfo=info)
    return dict(px=(w, h), colours=len(used), kept=len(P), worst=round(worst, 1), bytes=os.path.getsize(out))
