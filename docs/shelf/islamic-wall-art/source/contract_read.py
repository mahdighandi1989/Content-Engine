"""Eyes for contract_test.py: read type, Kufic, geometry, colour and pictures back out of finished files.

Nothing here comes from the code that drew the prints.  The fonts are used as a dictionary of letter shapes, nothing more."""
import math, os, re, unicodedata
from collections import Counter
from functools import lru_cache
import numpy as np, shapely
from PIL import Image, ImageCms
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

HERE = os.path.dirname(os.path.abspath(__file__))

# ------------------------------------------------------------------ outlines
def curve(p, c, n=8):
    t = np.linspace(0, 1, n+1)[1:, None]; u = 1-t
    if len(c) == 2: return u*u*p+2*u*t*c[0]+t*t*c[1]
    return u**3*p+3*u*u*t*c[0]+3*u*t*t*c[1]+t**3*c[2]

def rings(d):
    """path data -> closed rings; only the commands M L C Z are known, anything else is an error"""
    out, cur = [], None
    for op, a in re.findall(r'([A-Za-z])([^A-Za-z]*)', d):
        if op == 'Z':
            if cur is not None and sum(map(len, cur)) > 2: out.append(np.concatenate(cur))
            cur = None; continue
        v = np.array(a.replace(',', ' ').split(), float).reshape(-1, 2)
        if op == 'M': cur = [v]
        elif op == 'L': cur.append(v)
        elif op == 'C':
            for k in range(0, len(v), 3): cur.append(curve(cur[-1][-1], v[k:k+3]))
        else: raise ValueError('path command '+op)
    if cur is not None: raise ValueError('a path is not closed')
    return out

def region(rs, rule):
    """rings -> the area they paint"""
    P = shapely.polygons([shapely.linearrings(r) for r in rs]); P = np.where(shapely.is_valid(P), P, shapely.make_valid(P)); area = shapely.area(P)
    if rule == 'nonzero':                      # type: outer outlines turn one way, counters the other
        s = np.array([np.sign(np.sum(r[:, 0]*np.roll(r[:, 1], -1)-np.roll(r[:, 0], -1)*r[:, 1])) for r in rs]); main = s[area.argmax()]; g = shapely.union_all(P[s == main])
        return shapely.difference(g, shapely.union_all(P[s != main])) if (s != main).any() else g
    depth = np.zeros(len(P), int); a, b = shapely.STRtree(P).query(shapely.points([r[0] for r in rs]), predicate='within'); m = (a != b) & (area[b] > area[a]); np.add.at(depth, a[m], 1); g = shapely.Polygon()
    for k in range(depth.max()+1): u = shapely.union_all(P[depth == k]); g = shapely.difference(g, u) if k % 2 else shapely.union(g, u)
    return g

def feats(r):
    """what tells one outline from another: width, height, size, and where its weight lies"""
    x, y = r[:, 0], r[:, 1]; X, Y = np.roll(x, -1), np.roll(y, -1); c = x*Y-X*y; A = c.sum()/2
    if abs(A) < 1e-12: return np.array([np.ptp(x), np.ptp(y), 0, 0, 0])
    return np.array([np.ptp(x), np.ptp(y), math.sqrt(abs(A)), ((x+X)*c).sum()/(6*A)-x.min(), ((y+Y)*c).sum()/(6*A)-y.min()])

def off(a, b):
    """largest distance between two outlines"""
    f = lambda r: shapely.linestrings(np.vstack([r, r[:1]])); return float(shapely.hausdorff_distance(f(a), f(b)))

class Font:
    def __init__(s, name):
        p = os.path.join(HERE, 'fonts', name); s.face = hb.Face(hb.Blob.from_file_path(p)); s.hb = hb.Font(s.face); s.tt = TTFont(p); s.gs = s.tt.getGlyphSet(); s.order = s.tt.getGlyphOrder(); s.em = s.face.upem; s.memo = {}
    def shape(s, text, **how):
        """[(glyph, x, y, position in the text, advance)] in ems"""
        b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
        for k, v in how.items(): setattr(b, k, v)
        hb.shape(s.hb, b); x = 0; out = []
        for i, p in zip(b.glyph_infos, b.glyph_positions): out.append((i.codepoint, (x+p.x_offset)/s.em, p.y_offset/s.em, i.cluster, p.x_advance/s.em)); x += p.x_advance
        return out
    def rings(s, g):
        """outline of one glyph in ems, y down"""
        if g not in s.memo:
            pen = DecomposingRecordingPen(s.gs); s.gs[s.order[g]].draw(pen); out, cur = [], []
            for op, a in pen.value:
                if op == 'moveTo': cur = [np.array(a, float)]
                elif op == 'lineTo': cur.append(np.array(a, float))
                elif op == 'curveTo': cur.append(curve(cur[-1][-1], np.array(a, float)))
                elif op == 'qCurveTo':
                    q = [np.array(p, float) for p in a if p is not None]
                    if a[-1] is None: q.append((q[-1]+q[0])/2); cur = [q[-1][None]]
                    for j in range(len(q)-1): cur.append(curve(cur[-1][-1], [q[j], q[j+1] if j == len(q)-2 else (q[j]+q[j+1])/2]))
                else: out.append(np.concatenate(cur)/s.em*[1, -1])
            s.memo[g] = out
        return s.memo[g]

# ------------------------------------------------------------------ English
class Latin:
    """turns a line of outlined type back into characters without being told what it should say"""
    HOW = dict(direction='ltr', script='latn', language='en')
    def __init__(s, name):
        f = Font(name); lib = {}; cm = f.tt.getBestCmap()
        for c in map(chr, (*range(33, 127), *map(ord, '–—’‘“”…'))):
            if ord(c) in cm: g = f.shape(c, **s.HOW)[0]; lib.setdefault(g[0], (c, g[4]))
        for a in 'fTcstgy':                                        # joined pairs such as fi or Th
            for b in map(chr, range(97, 123)):
                g = f.shape(a+b, **s.HOW)
                if len(g) == 1: lib.setdefault(g[0][0], (a+b, g[0][4]))
                else: [lib.setdefault(q[0], ((a+b)[q[3]], q[4])) for q in g]
        s.lib = [(t, adv, f.rings(g)) for g, (t, adv) in lib.items() if f.rings(g)]
        s.first = np.array([feats(R[0]) for *_, R in s.lib]); s.every = np.array([feats(r) for *_, R in s.lib for r in R])
    def size(s, F):
        """type size: the scale most outlines agree on"""
        a = F[:, None, :3]/s.every[None, :, :3]; m = a.mean(2); v = np.log(m[np.ptp(a, axis=2) < .006*m])
        if not len(v): return None
        h, e = np.histogram(v, np.arange(v.min()-.01, v.max()+.01, .004)); k = h.argmax(); return float(np.exp(np.median(v[(v >= e[k]-.004) & (v <= e[k+1]+.004)])))
    def read(s, rs, tol=.008):
        F = np.array([feats(r) for r in rs]); z = s.size(F)
        if z is None: return dict(text='\ufffd'*len(rs), size=0, base=0, x0=0, x1=0, caps=[], lows=[], stretch=1)
        Q = F/z; lo = np.array([r.min(0) for r in rs])/z; base = None
        for turn in (0, 1):                                        # second turn: every letter has to stand on the line the first turn found
            i, got = 0, []
            while i < len(rs):
                best = None
                for j in np.nonzero(np.abs(s.first-Q[i]).max(1) < tol)[0]:
                    t, adv, R = s.lib[j]
                    if i+len(R) > len(rs): continue
                    o = lo[i]-R[0].min(0); e = max(off(rs[i+k]/z-o, R[k]) for k in range(len(R))); e = max(e, abs(o[1]-base)) if turn else e
                    if e < tol and (best is None or (len(R), -e) > best[0]): best = ((len(R), -e), t, adv, o, i, R)
                got.append(best[1:] if best else ('\ufffd', 0, lo[i], i, None)); i += len(best[5]) if best else 1
            base = float(np.median([g[2][1] for g in got if g[4]] or [0])) if turn == 0 else base
        got.sort(key=lambda g: g[2][0]); gap = [b[2][0]-a[2][0]-a[1] for a, b in zip(got, got[1:])]; mid = max(float(np.median(gap)) if gap else 0, 0)
        text = got[0][0]+''.join((' ' if d > mid+.12 else '')+g[0] for d, g in zip(gap, got[1:])); high = lambda cs: [np.ptp(np.concatenate(rs[g[3]:g[3]+len(g[4])])[:, 1]) for g in got if g[4] and g[0] in cs]
        W = np.array([[np.ptp(rs[g[3]+k], axis=0), np.ptp(g[4][k], axis=0)] for g in got if g[4] for k in range(len(g[4]))]).sum(0) if any(g[4] for g in got) else np.ones((2, 2))
        return dict(text=text, size=z, base=base*z, x0=min(r[:, 0].min() for r in rs), x1=max(r[:, 0].max() for r in rs), caps=high('EFHIKLNTXZ'), lows=high('xzvw'), stretch=(W[0, 0]/W[1, 0])/(W[0, 1]/W[1, 1]))

@lru_cache(maxsize=None)
def face(kind): return Latin({'sans': 'Jost-Medium.ttf', 'serif': 'CormorantGaramond-Medium.ttf'}[kind])

def differ(a, b):
    """characters to change to turn a into b"""
    p = list(range(len(b)+1))
    for i, c in enumerate(a, 1):
        q = [i]
        for j, d in enumerate(b, 1): q.append(min(p[j]+1, q[-1]+1, p[j-1]+(c != d)))
        p = q
    return p[-1]

# ------------------------------------------------------------------ Quran text
PAUSE = set('\u06d6\u06d7\u06d8\u06d9\u06da\u06db')                 # small high signs that tell a reader where to stop
@lru_cache(maxsize=None)
def quran(): return Font('AmiriQuran.ttf')

def quran_words(verses):
    out = []
    for v in verses:
        for w in v.split(' '):
            if set(w) <= PAUSE: out[-1] += ' '+w                   # a pause sign belongs to the word before it
            else: out.append(w)
    return out

def quran_word(text, rs):
    """letters and marks of `text` that are not drawn where the font puts them, plus strokes that belong to nothing"""
    F = quran(); G = [(c, r+[x, -y]) for g, x, y, c, _ in F.shape(text, direction='rtl', script='arab', language='ar') for r in F.rings(g)]
    a = np.array([feats(r) for _, r in G]); b = np.array([feats(r) for r in rs]); lo = np.array([r.min(0) for r in rs]); i, j = a[:, 2].argmax(), b[:, 2].argmax()
    z = b[j, 2]/a[i, 2]; o = lo[j]-G[i][1].min(0)*z; left = set(range(len(rs))); bad = set(); pair = []; tol = .012*z
    for n, (c, r) in enumerate(G):
        t = r*z+o; e = np.abs(np.c_[lo, b[:, :2]]-np.r_[t.min(0), a[n, :2]*z]).max(1); m = int(e.argmin())
        if e[m] < tol and m in left and off(t, rs[m]) < tol: left.discard(m); pair.append((r, rs[m])); continue
        if text[c] in PAUSE | {' '}:                               # it may hang lower than the font puts it, but above the line and over the same gap
            k = [m for m in left if np.abs(b[m]-a[n]*z).max() < tol and off(r-r.min(0), (rs[m]-lo[m])/z) < .012 and abs(lo[m][0]-t.min(0)[0]) < .5*z and 0 <= lo[m][1]-t.min(0)[1] < .6*z and rs[m][:, 1].max() < o[1]]
            if k: left.discard(k[0]); continue
        bad.add(c)
    s = 1.0
    if len(pair) > 1:
        A = np.array([q for r, _ in pair for q in (r.min(0), r.max(0))]); B = np.array([q for _, r in pair for q in (r.min(0), r.max(0))]); s = np.polyfit(A[:, 0], B[:, 0], 1)[0]/np.polyfit(A[:, 1], B[:, 1], 1)[0]
    return dict(wrong=len(bad)+len(left), size=z, x=o[0], base=o[1], stretch=s)

def read_quran(verses, paths):
    """paths: the rings of each drawn word.  -> characters that differ, type sizes, worst stretch"""
    want = quran_words(verses); R = [quran_word(w, p) for w, p in zip(want, paths)]; wrong = sum(r['wrong'] for r in R)+sum(len(w) for w in want[len(paths):])+sum(map(len, paths[len(want):])); rows = []
    for n, r in sorted(enumerate(R), key=lambda q: q[1]['base']):   # the order an eye meets them: line by line, right to left
        if not rows or r['base']-rows[-1][0] > .3*r['size']: rows.append((r['base'], []))
        rows[-1][1].append((r['x'], n))
    seen = [n for _, l in rows for _, n in sorted(l, reverse=True)]; wrong += sum(len(want[n]) for k, n in enumerate(seen) if n != k)
    return dict(wrong=wrong, letters=sum(len(w.replace(' ', '')) for w in want), size=min((r['size'] for r in R), default=0), stretch=[r['stretch'] for r in R])

# ------------------------------------------------------------------ Kufic
APART = set('اأإآدذرزوؤءةى')                                        # letters that never join the next one
LOOPS = {c: 1 for c in ('م', 'ه', 'و', 'ص', 'ض', 'ط', 'ظ', 'ف', 'ق', 'لا')}; TALL = {'ا': 1, 'أ': 1, 'إ': 1, 'ل': 1, 'لا': 2, 'ط': 1, 'ظ': 1}
OVER = dict(ت=2, ث=3, ش=3, ن=1, أ=1, خ=1, ذ=1, ز=1, ض=1, ظ=1, غ=1, ف=1, ق=2); UNDER = dict(ب=1, ي=2, ج=1, إ=1)          # dots and hamza a letter carries

def joined(text):
    """groups of letters that Arabic writes in one stroke"""
    out = []
    for w in text.split(' '):
        u, cur = re.findall('لا|.', w), []
        for n, c in enumerate(u):
            cur.append(c)
            if c[-1] in APART or n == len(u)-1 or u[n+1] == 'ء': out.append(cur); cur = []
    return out

def spans(g, y):
    x0, _, x1, _ = g.bounds; return [p.length for p in shapely.get_parts(shapely.intersection(g, shapely.linestrings([[x0-1, y], [x1+1, y]]))) if p.length > 0]

def read_kufic(body, dots):
    """[(loops, tall strokes, dots above, dots below) of every joined part, in reading order], and the shape of every part"""
    y0, y1 = body.bounds[1::2]; w = [l for y in np.linspace(y0, y1, 160)[1:-1] for l in spans(body, y)]; h, e = np.histogram(w, np.arange(0, max(w)+.5, .25)); t = float(np.median([v for v in w if abs(v-e[h.argmax()]-.125) < .4]))      # stroke: the commonest width across the uprights
    whole = shapely.buffer(shapely.buffer(body, .2*t, join_style='mitre'), -.2*t, join_style='mitre'); parts = [p for p in shapely.get_parts(whole) if p.area > .5*t*t]; rows, out = [], []                         # closes the cut where one strap dives under another
    for p in sorted(parts, key=lambda p: p.bounds[1]):
        b = p.bounds
        if rows and b[1] < rows[-1][1]-.2*t: rows[-1][0].append(p); rows[-1][1] = max(rows[-1][1], b[3])
        else: rows.append([[p], b[3]])
    for ps, _ in rows:
        u = shapely.union_all(ps); ys = np.linspace(u.bounds[1], u.bounds[3], 300)[1:-1]; cov = np.array([sum(spans(u, y)) for y in ys]); base = float(np.median(ys[cov > .93*cov.max()]))                     # the line the letters stand on
        out += [[p, base, [0, 0]] for p in sorted(ps, key=lambda p: -p.bounds[2])]
    for d in dots:
        c = d.centroid; n = min(range(len(out)), key=lambda k: out[k][0].distance(d) if out[k][0].bounds[0]-t < c.x < out[k][0].bounds[2]+t else 1e9); out[n][2][int(c.y > out[n][1])] += 1
    return [(sum(len(q.interiors) for q in shapely.get_parts(p)), len(spans(p, base-6.6*t)) if p.bounds[1] < base-6.6*t else 0, *k) for p, base, k in out], [p.bounds for p, *_ in out]

def kufic_wrong(text, got):
    want = [(sum(LOOPS.get(c, 0) for c in g), sum(TALL.get(c, 0) for c in g), sum(OVER.get(c, 0) for c in g), sum(UNDER.get(c, 0) for c in g)) for g in joined(text)]
    return sum(abs(a-b) for p, q in zip(want, got) for a, b in zip(p, q))+4*abs(len(want)-len(got))

# ------------------------------------------------------------------ geometry
def star(r):
    """points of a star-shaped tile: its corners turn out and in by turns; 0 for any other tile"""
    q = np.array(shapely.simplify(shapely.polygons(r), .35).exterior.coords)[:-1]
    if len(q) < 16: return 0
    a, b = q-np.roll(q, 1, 0), np.roll(q, -1, 0)-q; t = np.degrees(np.arctan2(a[:, 0]*b[:, 1]-a[:, 1]*b[:, 0], (a*b).sum(1))); t = t[np.abs(t) > 12]; n = len(t)
    return n//2 if n >= 16 and n % 2 == 0 and (t[:-1]*t[1:] < 0).all() else 0

def directions(rs, centre=None, least=4.0):
    """{angle: share of the length} the straps run in; seen from `centre`, a dome has straight directions too"""
    A, L = [], []
    for r in rs:
        n = np.roll(r, -1, 0); e = n-r; l = np.hypot(*e.T); a = np.degrees(np.arctan2(e[:, 1], e[:, 0]))
        if centre is not None: m = (n+r)/2-centre; a = a-np.degrees(np.arctan2(m[:, 1], m[:, 0]))
        k = l > least; A.append(a[k] % 180); L.append(l[k])
    if not sum(map(len, A)): return {}
    a, l = np.concatenate(A), np.concatenate(L); h = np.histogram(a, np.arange(0, 181), weights=l)[0]/l.sum(); s = h+np.roll(h, 1)+np.roll(h, -1); out = {}
    for k in np.argsort(-s):
        if s[k] < .01: break
        c = k+.5
        if any(min(abs(c-q), 180-abs(c-q)) < 3.5 for q in out): continue
        d = (a-c+90) % 180-90; m = np.abs(d) < 2.2; o = np.argsort(d[m]); w = np.cumsum(l[m][o]); out[float((c+d[m][o][np.searchsorted(w, w[-1]/2)]) % 180)] = float(l[m].sum()/l.sum())
    return out

def turn(a, b): d = abs(a-b) % 180; return min(d, 180-d)

def slim(zones, limit):
    """lines thinner than `limit`: places where a zone of one colour breaks when it is worn away by half of it.  A line is
    at least five times as long as the limit, so the tip of a corner does not count.  -> [(thickness, x, y)]"""
    r = limit/2; out = []
    for g in zones:
        core = shapely.buffer(shapely.buffer(g, -r, quad_segs=4, join_style='mitre', mitre_limit=2), r*1.02, quad_segs=4, join_style='mitre', mitre_limit=2)
        for p in shapely.get_parts(shapely.difference(g, core)):
            if p.area > limit*limit and (p.length/2 > 5*limit): out.append((2*p.area/p.length, *p.centroid.coords[0]))
    return out

# ------------------------------------------------------------------ colour
def lab(c):
    """sRGB 0..255 -> CIE Lab under D50"""
    v = np.asarray(c, float)/255; v = np.where(v <= .04045, v/12.92, ((v+.055)/1.055)**2.4); x = np.dot(v, np.array([[.4360747, .3850649, .1430804], [.2225045, .7168786, .0606169], [.0139322, .0971045, .7141733]]).T)/np.array([.96422, 1, .82521])
    f = np.where(x > 216/24389, np.cbrt(x), (24389/27*x+16)/116); return np.stack([116*f[..., 1]-16, 500*(f[..., 0]-f[..., 1]), 200*(f[..., 1]-f[..., 2])], -1)

def de2000(p, q):
    (L1, a1, b1), (L2, a2, b2) = np.moveaxis(np.asarray(p, float), -1, 0), np.moveaxis(np.asarray(q, float), -1, 0); C = (np.hypot(a1, b1)+np.hypot(a2, b2))/2; G = 1.5-.5*np.sqrt(C**7/(C**7+25.**7)); a1, a2 = G*a1, G*a2; C1, C2 = np.hypot(a1, b1), np.hypot(a2, b2)
    h1, h2 = np.degrees(np.arctan2(b1, a1)) % 360, np.degrees(np.arctan2(b2, a2)) % 360; none = C1*C2 == 0; dh = np.where(none, 0, (h2-h1+180) % 360-180); dH = 2*np.sqrt(C1*C2)*np.sin(np.radians(dh)/2); L, C = (L1+L2)/2, (C1+C2)/2
    h = np.where(none, h1+h2, np.where(np.abs(h1-h2) > 180, (h1+h2+360)/2, (h1+h2)/2)); T = 1-.17*np.cos(np.radians(h-30))+.24*np.cos(np.radians(2*h))+.32*np.cos(np.radians(3*h+6))-.2*np.cos(np.radians(4*h-63))
    l, c, k = (L2-L1)/(1+.015*(L-50)**2/np.sqrt(20+(L-50)**2)), (C2-C1)/(1+.045*C), dH/(1+.015*C*T); R = -2*np.sqrt(C**7/(C**7+25.**7))*np.sin(np.radians(60*np.exp(-((h-275)/25)**2)))
    return np.sqrt(l*l+c*c+k*k+R*c*k)

def rgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))
def contrast(a, b):
    """WCAG contrast of two colours"""
    f = lambda c: sum(w*(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4) for w, v in zip((.2126, .7152, .0722), (k/255 for k in rgb(c)))); x, y = sorted((f(a), f(b))); return (y+.05)/(x+.05)

INK = 300                                                          # percent: the most ink, all four together, that a sheet-fed press takes
@lru_cache(maxsize=1)
def press():
    """ink percentages -> Lab as they come off an offset press (CGATS TR 001, the profile in source/icc)"""
    p = ImageCms.ImageCmsProfile(os.path.join(HERE, 'icc', 'CGATS001Compat-v2-micro.icc')); t = ImageCms.buildTransform(p, ImageCms.createProfile('LAB'), 'CMYK', 'LAB', ImageCms.Intent.RELATIVE_COLORIMETRIC)
    def f(c):
        a = np.clip(np.round(np.asarray(c)*2.55), 0, 255).astype(np.uint8); o = np.frombuffer(ImageCms.applyTransform(Image.frombytes('CMYK', (len(a), 1), a.tobytes()), t).tobytes(), np.uint8).reshape(-1, 3).astype(float); o[:, 1:] -= 256*(o[:, 1:] > 127); o[:, 0] *= 100/255; return o
    g = np.arange(0, 101, 5); G = np.stack(np.meshgrid(g, g, g, g, indexing='ij'), -1).reshape(-1, 4); G = G[G.sum(1) <= INK]; return f, G, f(G)

def from_ink(c):
    """how far a colour is from the nearest one four inks can print"""
    f, G, L = press(); q = lab(rgb(c)); k = np.argpartition(((L-q)**2).sum(1), 400)[:400]; e = de2000(L[k], q); s = np.arange(-4, 5, 2)
    N = np.clip(G[k[e.argmin()]]+np.stack(np.meshgrid(s, s, s, s, indexing='ij'), -1).reshape(-1, 4), 0, 100); N = N[N.sum(1) <= INK]; return min(float(e.min()), float(de2000(f(N), q).min()))

# ------------------------------------------------------------------ pictures
class Finder:
    """where in a picture does a print hang?  normalised correlation, coarse to fine, over ratio and size"""
    def __init__(s, pic, wide=400): s.k = wide/pic.width; s.im = pic.convert('L').resize((wide, round(pic.height*s.k)), Image.BOX); s.memo = {}
    def level(s, q):
        if q not in s.memo:
            a = np.asarray(s.im if q == 1 else s.im.resize((round(s.im.width*q), round(s.im.height*q)), Image.BOX), float); S = [2**math.ceil(math.log2(v*1.5)) for v in a.shape]; c = [np.pad(v.cumsum(0).cumsum(1), ((1, 0), (1, 0))) for v in (a, a*a)]; s.memo[q] = a.shape, np.fft.rfft2(a, S), S, c
        return s.memo[q]
    def at(s, prints, ratio, w, q):
        (H, W), F, S, c = s.level(q); im = prints[ratio]; h = round(w*im.height/im.width)
        if min(w, h) < 8 or h > H or w > W: return None
        t = np.asarray(im.resize((w, h), Image.BOX), float); t = t-t.mean(); n = np.fft.irfft2(F*np.conj(np.fft.rfft2(t, S)), S)[:H-h+1, :W-w+1]; a, b = (v[h:, w:]-v[:-h, w:]-v[h:, :-w]+v[:-h, :-w] for v in c)
        r = n/np.sqrt(np.maximum(b-a*a/(h*w), 1e-3)*(t*t).sum()+1e-9); y, x = divmod(int(r.argmax()), r.shape[1]); return float(r[y, x]), ratio, x/q, y/q, w/q, h/q
    def find(s, prints, hint=None):
        """prints: {ratio: grey thumbnail} -> (likeness 0..1, ratio, box in pixels of the picture, hint for the next print)"""
        best = s.at(prints, *hint, 1) if hint else None
        if not best or best[0] < .9:
            tries, W = [], s.im.width*.5
            for ratio in prints:
                w = 24.
                while w < W: tries.append(s.at(prints, ratio, round(w), .5)); w *= 1.05
            tries = sorted((t for t in tries if t), reverse=True)[:3]; best = max((b for t in tries for w in range(int(t[4]*.95), int(t[4]*1.05)+2) if (b := s.at(prints, t[1], w, 1))), default=(0, '', 0, 0, 1, 1))
        r, ratio, x, y, w, h = best; return r, ratio, [v/s.k for v in (x, y, x+w, y+h)], (ratio, round(w))
