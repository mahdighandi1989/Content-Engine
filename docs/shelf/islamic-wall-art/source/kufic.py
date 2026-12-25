"""Strap Kufic: a monoline geometric Kufic drawn for this collection.

One stroke width, 90/45 degree turns only, diamond dots - the letters are cut from the same strap as the
girih.  Every word is spelled letter by letter through GLYPHS below, so the spelling can be checked against
the source string by a machine (see `spell`).  y points UP, x grows to the right, writing runs to the left.
Stroke width = 1 unit.
"""
import math
from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union
from shapely.affinity import translate, scale as shscale

T = 1.0            # stroke
ASC = 8.6          # ascender
TOOTH = 3.05
LOOP = 2.35        # centre line height of closed counters
DESC = -2.75
CH = 0.72          # chamfer
STEP = 2.0         # tooth pitch
SLANT = 0.42       # rise of a cut terminal across one stroke

class Pen:
    def __init__(self, stretch=None):
        self.shapes = []; self.marks = []; self.log = []; self.stretch = stretch or {}
    # --- primitives
    def line(self, pts, a='flat', b='flat', mitre=2.2):
        """poly-line of stroke T.  a/b = end treatment: flat | up (slanted terminal) | left (cut parallel to '/')"""
        pts = [tuple(p) for p in pts]
        g = LineString(pts).buffer(T/2, cap_style=2, join_style=2, mitre_limit=mitre)
        self.shapes.append(g)
        for end, p, q in ((a, pts[0], pts[1]), (b, pts[-1], pts[-2])):
            if end == 'up':            # vertical terminal: right side higher
                x, y = p; h = T/2
                self.shapes.append(Polygon([(x-h, y-.02), (x+h, y-.02), (x+h, y+SLANT), (x-h, y)]))
            elif end == 'left':        # horizontal terminal running left, cut like '/'
                x, y = p; h = T/2
                self.shapes.append(Polygon([(x+.02, y+h), (x, y+h), (x-T, y-h), (x+.02, y-h)]))
            elif end == 'right':       # horizontal terminal at the right, cut like '/'
                x, y = p; h = T/2
                self.shapes.append(Polygon([(x-.02, y-h), (x, y-h), (x+T, y+h), (x-.02, y+h)]))
            elif end == 'sq':
                L = math.dist(p, q); ux, uy = (p[0]-q[0])/L*T/2, (p[1]-q[1])/L*T/2
                self.shapes.append(LineString([p, (p[0]+ux, p[1]+uy)]).buffer(T/2, cap_style=2))
    def base(self, x0, x1):
        self.shapes.append(LineString([(x0, 0), (x1, 0)]).buffer(T/2, cap_style=2))
    def dot(self, x, y, r=0.86):
        self.marks.append(Polygon([(x, y+r), (x+r, y), (x, y-r), (x-r, y)]))
    def dots(self, x, y, n):
        d = 1.06
        if n == 1: self.dot(x, y)
        elif n == 2: self.dot(x-d, y); self.dot(x+d, y)
        elif n == 3: self.dot(x-d, y); self.dot(x+d, y); self.dot(x, y+1.32)
    def ring(self, x, w=2.4, h=LOOP, tl=CH, tr=CH, bl=0, br=0):
        """closed counter whose right centre line is x; returns left centre line"""
        l = x-w; p = []
        def corner(cx, cy, dx, dy, c):
            return [(cx, cy)] if not c else [(cx+dx[0]*c, cy+dx[1]*c), (cx+dy[0]*c, cy+dy[1]*c)]
        p += corner(x, 0, (-1, 0), (0, 1), br)
        p += corner(x, h, (0, -1), (-1, 0), tr)
        p += corner(l, h, (1, 0), (0, -1), tl)
        p += corner(l, 0, (0, 1), (1, 0), bl)
        g = Polygon(p)
        self.shapes.append(g.buffer(T/2, join_style=2, mitre_limit=3).difference(g.buffer(-T/2, join_style=2, mitre_limit=3)))
        return l
    def geometry(self):
        return unary_union([s.buffer(1e-4, join_style=2) for s in self.shapes]).buffer(-1e-4, join_style=2), list(self.marks)

# ------------------------------------------------------------------ letters
# f(pen, x, joinR, joinL, k) : x = right limit available; returns x where the next letter may start
def _enter(pen, x, joinR, d=1.0):
    """baseline arriving from the previous letter"""
    if joinR: pen.base(x+0.05, x-d)
    return x-d if joinR else x-T/2

def alif(pen, x, jr, jl, k, top=ASC, hamza=False):
    if hamza: top = 7.3                                # shorter, so the hamza sits with its alif and not with the line above
    if jr:
        a = _enter(pen, x, True, 1.0+k); pen.line([(a, -T/2), (a, top)], b='up'); l = a
    else:
        a = x-1.45; pen.line([(x-0.25, 0), (a, 0), (a, top)], a='right', b='up'); l = a
    if hamza: _hamza(pen, l+0.75, top+1.05, 0.50, mark=True)
    return l-T/2

def lam(pen, x, jr, jl, k):
    a = _enter(pen, x, jr, 1.0)
    if jl:
        pen.line([(a, 0), (a, ASC)], b='up'); pen.base(a+T/2, a-1.0-k); return a-1.0-k
    pen.line([(a, ASC), (a, DESC+CH), (a-CH, DESC), (a-3.3+CH, DESC), (a-3.3, DESC+CH), (a-3.3, DESC+1.75)], a='up', b='up')
    return a-3.8

def tooth(pen, x, jr, jl, k, above=0, below=0, top=TOOTH):
    a = _enter(pen, x, jr, 1.0); pen.line([(a, 0), (a, top)], b='up'); pen.base(a+T/2, a-1.0-k)
    if above: pen.dots(a, top+1.75, above)
    if below: pen.dots(a, -1.95, below)
    return a-1.0-k

def sin(pen, x, jr, jl, k, dots=0):
    a = _enter(pen, x, jr, 1.0)
    for i in range(3): pen.line([(a-STEP*i, 0), (a-STEP*i, TOOTH)], b='up')
    l = a-2*STEP; pen.base(a+T/2, l-1.0-k)
    if dots: pen.dots(a-STEP, TOOTH+1.75, dots)
    return l-1.0-k

def hah(pen, x, jr, jl, k):
    h = 3.35
    if jr: a = x-1.0; pen.base(x+.05, a-h-1.0-k)
    else:
        a = x-1.15; pen.line([(a, 0), (a-h-1.0-k, 0)], a='right')
    pen.line([(a-0.15, 0), (a-0.15-h, h)], b='flat')
    return a-h-1.0-k

def mim(pen, x, jr, jl, k):
    a = _enter(pen, x, jr, 1.0); l = pen.ring(a)
    if jl: pen.base(l+T/2, l-1.0-k); return l-1.0-k
    pen.line([(l, 0), (l-1.55-k, 0)], b='left'); return l-1.55-k-T

def ha_final(pen, x, jr, jl, k):
    a = _enter(pen, x, jr, 1.0); l = pen.ring(a, w=2.5+k, tr=0, tl=CH, bl=0)
    pen.line([(a, 0), (a, LOOP+1.55)], b='up'); return l-T/2

def _flag_bar(pen, a, w, m, r):
    """right post, top bar running left, then a flag folding back up to the right (kaf).
    The fold is cut plumb instead of running out to a long spike."""
    l = a-w; h = T/2; q = math.sqrt(2)/2
    pen.line([(a, 0), (a, m-CH), (a-CH, m), (l+0.6, m)])
    pen.shapes.append(Polygon([(l+h+q, m-h), (l-h, m-h), (l-h, m-h+q), (l+r-q/2, m+r+q/2), (l+r+q/2, m+r-q/2), (l+h+q, m+h)]))

def dal(pen, x, jr, jl, k):
    """two parallel bars on one post.  No flag: the flag belongs to the kaf"""
    a = _enter(pen, x, jr, 1.0); l = a-2.6-k; m = LOOP+0.05
    pen.line([(a, 0), (a, m-CH), (a-CH, m), (l, m)], b='left'); pen.line([(a+T/2, 0), (l, 0)], b='left')
    return l-T

def ra(pen, x, jr, jl, k):
    a = _enter(pen, x, jr, 1.0)
    pts = [(a, DESC+CH), (a-CH, DESC), (a-2.1-k, DESC)]
    if jr: pen.line([(a, T/2)]+pts, b='left')
    else: pen.line([(a, TOOTH-0.9)]+pts, a='up', b='left')
    return a-T/2-0.35                                  # next letter may sit above the tail

def nun_final(pen, x, jr, jl, k):
    a = _enter(pen, x, jr, 1.0); w = 3.5
    pen.line([(a, TOOTH-0.1), (a, DESC+CH), (a-CH, DESC), (a-w+CH, DESC), (a-w, DESC+CH), (a-w, DESC+2.55)], a='up', b='up')
    pen.dots(a-w/2, 0.55, 1); return a-w-T/2

def waw(pen, x, jr, jl, k):
    a = _enter(pen, x, jr, 1.0); l = pen.ring(a, tr=CH, tl=CH, bl=CH)
    pen.line([(a, T/2), (a, DESC+CH), (a-CH, DESC), (a-2.5, DESC)], b='left'); return l-T/2

def kaf(pen, x, jr, jl, k):
    a = _enter(pen, x, jr, 1.0); w = 3.5+k; m = LOOP+0.25
    _flag_bar(pen, a, w, m, 3.35)
    pen.base(a+T/2, a-w-1.35); return a-w-1.35

def sad(pen, x, jr, jl, k):
    """long counter that runs out to the base like a leaf, then its own short tooth.  The tooth stays well below the
    counter (as does a tooth that follows, see `word`): level with it, readers took the pair for lams"""
    a = _enter(pen, x, jr, 1.0); l = a-5.8-k; h = 2.75; t = l-1.12
    g = Polygon([(a, 0), (a, h-CH), (a-CH, h), (l+h, h), (l, 0)])
    pen.shapes.append(g.buffer(T/2, join_style=2, mitre_limit=1.6).difference(g.buffer(-T/2, join_style=2, mitre_limit=5)))
    pen.line([(t, 0), (t, 1.6)], b='up'); pen.base(l+T/2, t-1.0); return t-1.0

def _ain_head(x, y, s):
    return [(x+0.15*s, y+3.45*s), (x-1.25*s, y+3.45*s), (x-2.05*s, y+2.65*s), (x-2.05*s, y+2.05*s), (x, y)]

def ain(pen, x, jr, jl, k):
    a = x-1.15; pen.line(_ain_head(a, 0, 1.0), a='right'); pen.line([(a, 0), (a-2.05-1.0-k, 0)], a='right')
    return a-2.05-1.0-k

def _hamza(pen, x, y, s, mark=False):
    p = Pen()
    p.line([(0.1, 3.05), (-1.15, 3.05), (-1.95, 2.25), (-1.95, 1.85), (-0.1, 0)]); p.line([(0.35, 0), (-2.6, 0)], a='right', b='left')
    g, _ = p.geometry(); g = translate(shscale(g, s, s, origin=(0, 0)), x, y)
    (pen.marks if mark else pen.shapes).append(g)

def hamza(pen, x, jr, jl, k):
    _hamza(pen, x-1.2, 0, 0.86); return x-4.4

def lamalif(pen, x, jr, jl, k, gap=0.24):
    """the two uprights change places over the base, one passing over the other (plaited Kufic)"""
    a = _enter(pen, x, jr, 1.0); w = 4.0; l = a-w; y0 = 0.3; y1 = y0+w
    lamp = [(a, ASC), (a, y1), (l, y0), (l, 0)]; alifp = [(l, ASC), (l, y1), (a, y0), (a, 0)]
    over = LineString(lamp).buffer(T/2, cap_style=2, join_style=2); under = LineString(alifp).buffer(T/2, cap_style=2, join_style=2)
    c = (a+l)/2; yc = (y0+y1)/2; r = 1.35
    band = LineString([(c+r, yc+r), (c-r, yc-r)]).buffer(T/2+gap, cap_style=2)
    pen.shapes += [over, under.difference(band)]
    for xx in (a, l): pen.shapes.append(Polygon([(xx-.5, ASC-.02), (xx+.5, ASC-.02), (xx+.5, ASC+SLANT), (xx-.5, ASC)]))
    pen.base(a+T/2, l-T/2); return l-T/2

# char -> (function, kwargs, joins to the left?)
GLYPHS = {
 'ا': (alif, {}, False), 'أ': (alif, {'hamza': True}, False), 'ب': (tooth, {'below': 1}, True), 'ت': (tooth, {'above': 2}, True),
 'ي': (tooth, {'below': 2}, True), 'س': (sin, {}, True), 'ش': (sin, {'dots': 3}, True), 'ص': (sad, {}, True), 'ح': (hah, {}, True),
 'م': (mim, {}, True), 'د': (dal, {}, False), 'ر': (ra, {}, False), 'ن': (nun_final, {}, True), 'و': (waw, {}, False),
 'ك': (kaf, {}, True), 'ل': (lam, {}, True), 'ه': (ha_final, {}, True), 'ع': (ain, {}, True), 'ء': (hamza, {}, False), 'لا': (lamalif, {}, False)}
FINAL_ONLY = {'ن', 'ه'}

def word(text, stretch=None, gap=1.15):
    """returns (body geometry, [marks], width, spelled letters).  stretch: {letter index: extra kashida}"""
    pen = Pen(); stretch = stretch or {}; x = 0.0; i = 0; jr = False; used = []
    units = []
    while i < len(text):
        u = 'لا' if text[i:i+2] == 'لا' else text[i]; units.append(u); i += len(u)
    for n, u in enumerate(units):
        f, kw, joins = GLYPHS[u]; last = n == len(units)-1; jl = joins and not last and units[n+1] != 'ء'
        if n and units[n-1] == 'ص' and f is tooth: kw = {**kw, 'top': 2.05}
        if u in FINAL_ONLY and not last: raise ValueError(f'no medial form drawn for {u}')
        x = f(pen, x, jr, jl, stretch.get(n, 0.0), **kw); used.append(u)
        if not jl and not last: x -= {'ر': gap*0.55, 'و': gap*0.9}.get(u, gap)
        jr = jl
    body, marks = pen.geometry()
    return body, marks, used

def spell(used): return ''.join(used)
