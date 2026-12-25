"""Finished files -> ZIPs that Etsy accepts.   python pack.py OUT UPLOAD

A single holds one design (3 ratios x PDF, SVG, 300 dpi PNG), a set holds three designs.  The five set ZIPs together are the
full collection, so the big bundle needs no files of its own.  Nothing but design files goes into a ZIP."""
import os, re, sys, zipfile, zlib
import designs as D
from build import stem
import scene as Sc

SETS = {'set-1-subhanallah-alhamdulillah-allahu-akbar': ('01', '02', '03'), 'set-2-sabr-shukr-tawakkul': ('04', '05', '06'),
        'set-3-bismillah-salam-mashallah': ('07', '08', '09'), 'set-4-quran-verses': ('10', '11', '12'), 'set-5-girih-geometry': ('13', '14', '15')}
SINGLES = [k for k in D.DESIGNS if k[:2] <= '12']                 # the three pure patterns are sold in their set only
LIMIT = 20_000_000                                                # Etsy: five files of 20 MB each

def files(out, key):
    for r in Sc.RATIOS:
        for ext in ('.pdf', '.svg', '_300dpi.png'): yield os.path.join(out, key, stem(key, r)+ext)

def write(path, entries):
    with zipfile.ZipFile(path, 'w') as z:
        for arc, src in entries:
            i = zipfile.ZipInfo(arc, (2026, 12, 25, 0, 0, 0)); i.external_attr = 0o644 << 16; i.compress_type = zipfile.ZIP_STORED if arc.endswith('.png') else zipfile.ZIP_DEFLATED
            with open(src, 'rb') as f: z.writestr(i, f.read(), compresslevel=9)

def verify(path, entries):
    size = os.path.getsize(path); name = os.path.basename(path)
    assert size <= LIMIT, f'{name} is {size/1e6:.1f} MB'; assert re.fullmatch(r'[A-Za-z0-9._-]{1,70}', name), name
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None; assert z.namelist() == [a for a, _ in entries]
        for a, src in entries:
            assert re.fullmatch(r'[A-Za-z0-9._/-]+\.(pdf|svg|png)', a), a
            with open(src, 'rb') as f: assert zlib.crc32(f.read()) == z.getinfo(a).CRC, a
    return size

def main(out, up):
    total = 0
    for sub, items in (('singles', {k: [k] for k in SINGLES}), ('sets', {s: [k for k in D.DESIGNS if k[:2] in ns] for s, ns in SETS.items()})):
        os.makedirs(os.path.join(up, sub), exist_ok=True)
        for name, keys in items.items():
            assert len(keys) == (1 if sub == 'singles' else 3), name
            entries = [((k+'/' if sub == 'sets' else '')+os.path.basename(f), f) for k in keys for f in files(out, k)]; p = os.path.join(up, sub, name+'.zip')
            write(p, entries); n = verify(p, entries); total += n; print(f'{sub}/{name}.zip  {len(entries)} files  {n/1e6:.2f} MB')
    print(f'total {total/1e6:.1f} MB')

if __name__ == '__main__': main(*sys.argv[1:3])
