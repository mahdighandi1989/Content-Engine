"""Finished files -> the ZIP each listing hands to its buyer.   python pack.py OUT LISTINGS

A single holds one design (three ratios as PDF, SVG and 300 dpi PNG), a set holds three designs.  The bundle hands over the
five set ZIPs, so it needs no file of its own.  Nothing but design files goes into a ZIP: Etsy bans instructions made with AI."""
import os, re, sys, zipfile, zlib
from build import stem
import copy_text as T

LIMIT = 20_000_000                                                # Etsy: at most five files of 20 MB each
WHAT = {**{k: (k,) for k in T.SINGLES}, **{s: keys for s, (_, keys) in T.SETS.items()}}

def files(out, key):
    for r in T.RATIO:
        for ext in ('.pdf', '.svg', '_300dpi.png'): yield os.path.join(out, key, stem(key, r)+ext)

def entries(out, name): return [((k+'/' if len(WHAT[name]) > 1 else '')+os.path.basename(f), f) for k in WHAT[name] for f in files(out, k)]

def write(path, items):
    with zipfile.ZipFile(path, 'w') as z:
        for arc, src in items:
            i = zipfile.ZipInfo(arc, (2026, 12, 25, 0, 0, 0)); i.external_attr = 0o644 << 16; i.compress_type = zipfile.ZIP_STORED if arc.endswith('.png') else zipfile.ZIP_DEFLATED
            with open(src, 'rb') as f: z.writestr(i, f.read(), compresslevel=9)

def verify(path, items):
    size = os.path.getsize(path); name = os.path.basename(path)
    assert size <= LIMIT, f'{name} is {size/1e6:.1f} MB'; assert re.fullmatch(r'[A-Za-z0-9._-]{1,70}', name), name
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None; assert z.namelist() == [a for a, _ in items]
        for a, src in items:
            assert re.fullmatch(r'[A-Za-z0-9._/-]+\.(pdf|svg|png)', a), a
            with open(src, 'rb') as f: assert zlib.crc32(f.read()) == z.getinfo(a).CRC, a
    return size

def main(out, listings):
    total = 0
    for name in WHAT:
        d = os.path.join(listings, name); os.makedirs(d, exist_ok=True); p = os.path.join(d, name+'.zip'); items = entries(out, name)
        assert len(items) == 9*len(WHAT[name]); write(p, items); n = verify(p, items); total += n; print(f'{name}.zip  {len(items)} files  {n/1e6:.2f} MB')
    print(f'{len(WHAT)} ZIPs, {total/1e6:.1f} MB')

if __name__ == '__main__': main(*sys.argv[1:3])
