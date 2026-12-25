"""Independent checks on the finished files.   python check.py OUT [ratios]

Nothing here trusts the code that drew the prints: every number is read back from the files on disk."""
import os, re, sys, io, struct, subprocess, zlib
import xml.etree.ElementTree as ET
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); SIZE = {'2x3': (24, 36), '3x4': (18, 24), '4x5': (16, 20)}

def chunks(path):
    with open(path, 'rb') as f:
        assert f.read(8) == b'\x89PNG\r\n\x1a\n', 'not a PNG'
        while True:
            n, t = struct.unpack('>I4s', f.read(8)); d = f.read(n) if t in (b'IHDR', b'pHYs', b'iCCP', b'iTXt') else f.seek(n, 1) and b''
            crc = struct.unpack('>I', f.read(4))[0]
            if d: assert zlib.crc32(t+d) == crc, 'damaged chunk'
            yield t.decode(), d
            if t == b'IEND': return

def one(a):
    out, key, ratio = a; w, h = SIZE[ratio]; f = os.path.join(out, key, f'{key}_{ratio}_{w}x{h}in'); bad = []
    def need(ok, msg):
        if not ok: bad.append(msg)
    # PDF: one page of the exact size, only vector paths
    import pikepdf
    with pikepdf.open(f+'.pdf') as pdf:
        need(len(pdf.pages) == 1, 'pages'); p = pdf.pages[0]; box = [float(v) for v in p.mediabox]
        need([round(v, 2) for v in box] == [0, 0, w*72, h*72], f'page box {box}')
        for o in pdf.objects:                                        # nothing but paths may hide anywhere in the file
            if isinstance(o, (pikepdf.Dictionary, pikepdf.Stream)):
                st = str(o.get('/Subtype', '')); need(st not in ('/Image', '/Type1', '/TrueType', '/Type0', '/Type3', '/CIDFontType0', '/CIDFontType2'), 'contains '+st)
                need('/JS' not in o and '/JavaScript' not in o, 'script')
        def ops(obj):
            for operands, op in pikepdf.parse_content_stream(obj): yield str(op), operands
            res = obj.get('/Resources', None)
            for x in (res.get('/XObject', {}).values() if res is not None else []): yield from ops(x)
        seen = {}
        for op, _ in ops(p): seen[op] = seen.get(op, 0)+1
        need(not set(seen) & {'Tj', 'TJ', 'BI', 'Do_img', 'sh'}, 'text, image or shading operators'); fills = sum(seen.get(k, 0) for k in ('f', 'f*', 'F')); need(fills > 5, 'almost empty')
    # SVG: well formed, only shapes, exact size, no outside references
    root = ET.parse(f+'.svg').getroot(); ns = '{http://www.w3.org/2000/svg}'; tags = {e.tag.replace(ns, '') for e in root.iter()}
    need(tags <= {'svg', 'title', 'desc', 'g', 'path'}, f'svg tags {tags}'); need((root.get('width'), root.get('height')) == (f'{w}in', f'{h}in'), 'svg size')
    vb = [float(v) for v in root.get('viewBox').split()]; need(abs(vb[3]/vb[2]-h/w) < 1e-5, 'svg proportions')
    ids = [e.get('id') for e in root.iter() if e.get('id')]; need(len(ids) == len(set(ids)), 'repeated ids'); raw = open(f+'.svg', encoding='utf-8').read(); need(not re.search(r'nan|inf(?!o)|href|<image|<text|<script', raw), 'svg content')
    # PNG: exact pixels, 300 dpi, sRGB
    ch = dict(chunks(f+'_300dpi.png')); W, H, depth, ctype = struct.unpack('>IIBB', ch['IHDR'][:10]); need((W, H) == (w*300, h*300), f'pixels {W}x{H}'); need((depth, ctype) == (8, 3), 'png type')
    x, y, u = struct.unpack('>IIB', ch['pHYs']); need(u == 1 and x == y and round(x*0.0254) == 300, 'dpi'); need('iCCP' in ch, 'no colour profile')
    # all three show the same picture
    import cairosvg
    small = (w*10, h*10)                 # 150 and 300 dpi both divide evenly by 10
    S = Image.open(io.BytesIO(cairosvg.svg2png(url=f+'.svg', output_width=w*150, output_height=h*150))).convert('RGB').resize(small, Image.BOX)
    r = subprocess.run(['pdftoppm', '-r', '150', f+'.pdf'], capture_output=True, check=True).stdout; P = Image.open(io.BytesIO(r)).convert('RGB').resize(small, Image.BOX)
    im = Image.open(f+'_300dpi.png'); im.load(); need(im.size == (W, H), 'png decode'); N = im.convert('RGB').resize(small, Image.BOX)
    A = [np.asarray(i, np.int16) for i in (S, P, N)]; d = [float(np.abs(A[0]-A[1]).mean()), float(np.abs(A[1]-A[2]).mean())]; m = [int(np.abs(A[0]-A[1]).max()), int(np.abs(A[1]-A[2]).max())]
    need(max(d) < 0.7 and max(m) < 25, f'the formats differ: {d} {m}')
    # white margin all round, so nothing important sits under a frame edge or a trim
    a = np.asarray(im); pal = np.array(im.getpalette()).reshape(-1, 3); white = [i for i, c in enumerate(pal) if tuple(c) == (255, 255, 255)]; ink = ~np.isin(a, white); ys = np.nonzero(ink.any(1))[0]; xs = np.nonzero(ink.any(0))[0]
    mg = (xs[0]/300, (W-1-xs[-1])/300, ys[0]/300, (H-1-ys[-1])/300); need(min(mg[:3]) >= 0.055*w and mg[3] >= 0.036*w, f'margin {mg}'); need(abs(mg[0]-mg[1]) < 0.02, 'panel not centred')
    return key, ratio, bad, f'fills {fills} | mean/largest difference svg-pdf {d[0]:.2f}/{m[0]}, pdf-png {d[1]:.2f}/{m[1]} of 255 | margins in {mg[0]:.2f} {mg[2]:.2f} {mg[3]:.2f}'

def main(out, ratios):
    keys = sorted(os.listdir(out)); jobs = [(out, k, r) for r in ratios for k in keys]; n = 0
    with ProcessPoolExecutor(4) as ex:
        for key, ratio, bad, note in ex.map(one, jobs):
            n += bool(bad); print(('BAD ' if bad else 'ok  ')+f'{key} {ratio} '+('; '.join(bad)+' | ' if bad else '')+note, flush=True)
    print(f'{len(jobs)-n} of {len(jobs)} prints passed'); return n

if __name__ == '__main__': sys.exit(1 if main(sys.argv[1], sys.argv[2].split(',') if len(sys.argv) > 2 else list(SIZE)) else 0)
