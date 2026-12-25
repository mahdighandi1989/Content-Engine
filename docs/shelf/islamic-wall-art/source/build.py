"""Draw the collection.

  python build.py OUT [ratios] [key prefixes]      python build.py out 2x3,3x4,4x5 01,02

Every print is drawn once as flat shapes and written three times from the same numbers: PDF at its true size, SVG, and a
300 dpi PNG made from that PDF."""
import os, sys, time
from concurrent.futures import ProcessPoolExecutor
import copy_text as T, designs as D, scene as Sc, raster as R

def stem(key, ratio): _, _, w, h = Sc.RATIOS[ratio]; return f'{key}_{ratio}_{w}x{h}in'

def one(a):
    out, key, ratio = a; t = time.time(); sc = D.draw(key, ratio); d = os.path.join(out, key); os.makedirs(d, exist_ok=True); f = os.path.join(d, stem(key, ratio))
    with open(f+'.svg', 'w', encoding='utf-8') as fh: fh.write(sc.svg())
    sc.pdf(f+'.pdf'); r = R.raster(f+'.pdf', f+'_300dpi.png', [i[2] for i in sc.items], text={'Title': sc.title, 'Description': sc.desc})
    mb = lambda e: os.path.getsize(f+e)/1e6
    return f'{key} {ratio} {r["px"][0]}x{r["px"][1]} colours {r["colours"]}->{r["kept"]} worst {r["worst"]} | pdf {mb(".pdf"):.2f} svg {mb(".svg"):.2f} png {mb("_300dpi.png"):.2f} MB | {time.time()-t:.0f}s'

if __name__ == '__main__':
    out = sys.argv[1]; ratios = sys.argv[2].split(',') if len(sys.argv) > 2 else list(Sc.RATIOS); pre = tuple(sys.argv[3].split(',')) if len(sys.argv) > 3 else ('',)
    jobs = [(out, k, r) for r in ratios for k in T.PRINTS if k.startswith(pre)]       # designs.py also holds three stopped prints
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as ex:
        for m in ex.map(one, jobs): print(m, flush=True)
