"""Put finished prints on the shelf: designs/, and for each listing its pictures, ZIP and text.

  python release.py OUT [listing prefixes]      OUT is what build.py wrote      python release.py out set-1,01,02,03"""
import os, shutil, sys
from build import stem
import copy_text as T, listing_text as X, pack as Z, shots as S

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

if __name__ == '__main__':
    out = sys.argv[1]; pre = tuple(sys.argv[2].split(',')) if len(sys.argv) > 2 else ('',); shelf = os.path.join(ROOT, 'listings')
    for k in (k for k in T.PRINTS if k.startswith(pre)):
        d = os.path.join(ROOT, 'designs', k); os.makedirs(d, exist_ok=True)
        for r in T.RATIO:
            for ext in ('.pdf', '.svg'): shutil.copyfile(os.path.join(out, k, stem(k, r)+ext), os.path.join(d, stem(k, r)+ext))
    S.main(out, shelf, pre); Z.main(out, shelf, pre); X.main(shelf, pre)
