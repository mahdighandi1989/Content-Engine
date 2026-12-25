"""The shared design system: page, margins, glazes, caption, frame."""
import math, os
from shapely.geometry import box, Polygon, Point
from shapely.ops import unary_union, clip_by_rect
from shapely.affinity import translate, affine_transform
import scene as Sc, kufic as Q, lettering as L, pattern as P

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.environ.get('SHELF_FONTS', os.path.join(HERE, 'fonts'))
JOST = os.path.join(FONTS, 'Jost-Medium.ttf')

# glazes -----------------------------------------------------------------------------------------
INK    = '#16233f'   # outline ink, almost black lapis
LAPIS  = '#1f3d6d'
TURQ   = '#23787b'
TURQ2  = '#69b2a8'   # light turquoise
DEEP   = '#17565a'   # deep turquoise
TIN    = '#f3ecdc'   # tin-white glaze
SAFF   = '#d9a441'
SAFF2  = '#af7620'   # the same saffron, dark enough for dots on the cream grounds
BRICK  = '#a5472d'
AUB    = '#3b2540'   # manganese aubergine
AUB2   = '#7a4f73'
SAND   = '#dccaa3'
WHITE  = '#ffffff'

M, MB = 60, 106      # side/top margin and bottom margin on a 1000-unit wide page

FR = 12.2            # total thickness of the finishing bands, see frame()

def panel(sc):
    """the same panel for all prints of a ratio: its inside has exactly the proportions of the page"""
    iw = sc.W-2*M-2*FR; ih = iw*sc.H/sc.W; rest = sc.H-ih-2*FR-M          # white left under the panel
    top = M+0.25*max(0, rest-96); return (M, top, sc.W-M, top+ih+2*FR)

def new_page(ratio, title):
    sc = Sc.Scene(ratio, title); sc.rect(0, 0, sc.W, sc.H, WHITE, 'paper'); return sc

def latin(text, size, tracking=0.0, font=JOST):
    return L.shape(text, font, size, direction='ltr', script='latn', lang='en', tracking=tracking)

SERIF = os.path.join(FONTS, 'CormorantGaramond-Medium.ttf')
def serif(text, size): return L.shape(text, SERIF, size, direction='ltr', script='latn', lang='en')

def star8(cx, cy, r):
    sq = box(cx-r/1.4142, cy-r/1.4142, cx+r/1.4142, cy+r/1.4142)
    dia = Polygon([(cx, cy-r), (cx+r, cy), (cx, cy+r), (cx-r, cy)])
    return unary_union([sq, dia])

def caption(sc, left, right, rect, ink=INK, accent=SAFF2, size=13.6):
    """one quiet line under the panel: name on the left, meaning or reference on the right"""
    y = (rect[3]+sc.H)/2+size*0.42; track = 0.16; half = (rect[2]-rect[0])/2-size*1.6
    while True:                                        # a long meaning closes up a little rather than shrink
        a = latin(left.upper(), size, track); b = latin(right.upper(), size, track)
        if max(q.bounds()[2]-q.bounds()[0] for q in (a, b)) <= half: break
        track -= 0.005
        if track < 0.05: raise ValueError(f'caption too long: {left} / {right}')
    x0, _, x1, _ = a.bounds(); sc.path(a.transformed(dx=rect[0]-x0, dy=y).ops, ink, 'caption-name')
    _, _, x1b, _ = b.bounds(); sc.path(b.transformed(dx=rect[2]-x1b, dy=y).ops, ink, 'caption-meaning')
    sc.poly(star8(sc.W/2, y-size*0.36, size*0.52), accent, 'star')

def frame(sc, rect, outer, inner, a=4.2, b=5.2):
    """finishing bands on the panel edge; returns the rect left inside.  Each band is a full sheet with the next one lying
    on it, so no white paper shines through a joint"""
    into = lambda k: (rect[0]+k, rect[1]+k, rect[2]-k, rect[3]-k)
    for k, c, tag in ((0, outer, 'frame-outer'), (a, inner, 'frame-inner'), (a+b, outer, 'frame-line')): sc.poly(box(*into(k)), c, tag)
    return into(2*a+b-1.4)

# lettering blocks -------------------------------------------------------------------------------
def kufic_row(phrase, wg=1.6, stretch=None):
    """phrase -> (body, marks, spelled) with the right edge at x=0, baseline y=0, stroke = 1"""
    x = 0; gs = []; ms = []; spelled = []
    for i, w in enumerate(phrase.split(' ')):
        b, m, u = Q.word(w, (stretch or {}).get(i)); spelled.append(Q.spell(u))
        mx = b.bounds[2]; gs.append(translate(b, x-mx, 0)); ms += [translate(k, x-mx, 0) for k in m]
        x = gs[-1].bounds[0]-wg
    if ' '.join(spelled) != phrase: raise ValueError('spelling drift')
    return unary_union(gs), ms, ' '.join(spelled)

def justify(phrase, target, where, wg=1.6):
    """stretch a row to `target` strokes wide.  where = {(word index, letter index): share of the kashida}"""
    miss = target-row_width(phrase, wg); tot = sum(where.values()); st = {}
    if miss < -0.02: raise ValueError(f'{phrase} is already {-miss:.2f} strokes too wide')
    for (w, i), v in where.items(): st.setdefault(w, {})[i] = miss*v/tot
    if abs(row_width(phrase, wg, st)-target) > 0.02: raise ValueError(f'{phrase}: a stretch did not take')
    return st

def row_width(phrase, wg=1.6, stretch=None):
    b, m, _ = kufic_row(phrase, wg, stretch); g = b.bounds; return g[2]-g[0]

def put_row(sc, phrase, cx, base, stroke, fill, mark, wg=1.6, stretch=None, align='c', x=None):
    b, ms, _ = kufic_row(phrase, wg, stretch); x0, _, x1, _ = b.bounds
    ox = cx-(x0+x1)/2*stroke if align == 'c' else (x-x1*stroke if align == 'r' else x-x0*stroke)
    mt = [stroke, 0, 0, -stroke, ox, base]
    body = affine_transform(b, mt); marks = [affine_transform(k, mt) for k in ms]
    sc.poly(body, fill, 'kufic'); sc.poly(marks, mark, 'kufic-dots')
    return unary_union([body]+marks).bounds

def block(sc, rows, cx, cy, radius, fill, mark, stroke=None, lead=13.0, stretch=None, wg=1.6, fillr=0.86, shift=None):
    """stack of rows set inside a circle, with an even margin to the ring"""
    parts = []
    for i, t in enumerate(rows):
        b, ms, _ = kufic_row(t, wg, (stretch or {}).get(i)); x0, _, x1, _ = b.bounds
        o = -(x0+x1)/2+(shift or {}).get(i, 0); parts.append((translate(b, o, -i*lead), [translate(k, o, -i*lead) for k in ms]))
    ink = unary_union([p for p, _ in parts]+[k for _, ms in parts for k in ms])
    x0, y0, x1, y1 = ink.bounds; o = Point((x0+x1)/2, (y0+y1)/2)                      # optical centre: the middle of the ink
    rr = max(math.dist((o.x, o.y), p) for g in getattr(ink, 'geoms', [ink]) for p in g.exterior.coords)
    st = stroke or radius*fillr/rr
    if st*rr > radius*0.93: raise ValueError(f'text too big for the circle: {st*rr/radius:.2f}')
    mt = [st, 0, 0, -st, cx-o.x*st, cy+o.y*st]
    sc.poly([affine_transform(p, mt) for p, _ in parts], fill, 'kufic')
    sc.poly([affine_transform(k, mt) for _, ms in parts for k in ms], mark, 'kufic-dots'); return radius*fillr/rr

# pattern fields ---------------------------------------------------------------------------------
THIN = 1.2           # page units, 0.7 pt on a print 8 in wide: nothing tapers off narrower than this

def trim(g, clip, half, crumb=0, over=None):
    """cut g to clip and drop what the cut leaves behind: slivers thinner than 2*half, crumbs smaller than `crumb`, and
    the long tail of a piece that meets the edge at a low angle, in the part of it that the shape `over` leaves in sight"""
    r = g.intersection(clip)
    if r.is_empty or r.area > 0.999*g.area: return r
    see = r.difference(clip_by_rect(over, *r.bounds)) if over else r
    core = see.buffer(-THIN/2, join_style=2, mitre_limit=2).buffer(THIN*.51, join_style=2, mitre_limit=2)
    tail = [q for q in Sc.polys(see.difference(core)) if q.length > 8*THIN]
    if tail: r = r.difference(unary_union(tail))
    keep = [q for q in Sc.polys(r) if q.area > crumb and not q.buffer(-half).is_empty]; return unary_union(keep) if keep else Polygon()

def field(sc, name, clip, star, period, color, strap, line, sw=10.5, gp=2.7, swap=False, crumb=0, lap=None, tag='girih'):
    """flat pattern inside clip.  star = page position of one star centre, period = page length of the
    pattern's first period, sw/gp = strap and outline thickness in page units (the same on every print).  lap = where a
    strap that is cut at the edge runs on over a frame line of its own colour, so nothing lighter shows between the two"""
    px, py = P.PATTERNS[name][3]; u = period/px; x0, y0, x1, y1 = clip.bounds; sx, sy = star
    lo = ((x0-sx)/u, (y0-sy)/u); hi = ((x1-sx)/u, (y1-sy)/u)
    if swap: lo, hi = lo[::-1], hi[::-1]
    q = lambda v, f: f(v*4)/4                                  # snap the window so equal fields share one build
    pt = P.get(name, (q(lo[0], math.floor), q(lo[1], math.floor), q(hi[0], math.ceil), q(hi[1], math.ceil)), round(sw/u, 4), round(gp/u, 4))
    mt = [0, u, u, 0, sx, sy] if swap else [u, 0, 0, u, sx, sy]
    by = {}
    for g, k in pt.faces:
        r = trim(affine_transform(g, mt), clip, 2.1)
        if not r.is_empty: by.setdefault(color(k), []).append(r)
    for c, gs in by.items(): sc.poly(gs, c, tag+'-faces')
    sc.poly(unary_union([affine_transform(g, mt) for g in pt.shadow]).intersection(clip), line, tag+'-line')
    def run_on(g):
        r = trim(g, clip, 1.1, crumb); return unary_union([r]+[q for q in Sc.polys(g.intersection(lap)) if q.intersection(r).length > .5]) if lap and not r.is_empty else r
    sc.poly([run_on(affine_transform(g, mt)) for g in pt.straps], strap, tag+'-straps')

# dome -------------------------------------------------------------------------------------------
def _dense(ring, step):
    out = []; cs = list(ring.coords)
    for a, b in zip(cs, cs[1:]):
        n = max(1, math.ceil(math.dist(a, b)/step)); out += [(a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    return out

def dome(sc, name, N, r0, cx, cy, region, color, strap, line, w=0.13, gap=0.033, y0=0.0, step=0.14):
    """wrap a strip of pattern (N periods round) onto a plane as seen from under a dome: angle = x,
    log(radius) = y, so every star keeps its shape and shrinks towards the oculus"""
    px, py = P.PATTERNS[name][3]; k = 2*math.pi/(N*px)
    R = max(math.dist((cx, cy), p) for p in region.exterior.coords); ymax = math.log(R/r0)/k
    pt = P.get(name, (0, round(y0, 4), round(2*px, 4), round(y0+ymax+.3, 4)), w, gap)
    ann = region.difference(Point(cx, cy).buffer(r0, quad_segs=90)); e = 0.013*px
    keep = lambda g: 0.5*px-e <= g.centroid.x < 1.5*px-e
    def f(p):
        r = r0*math.exp(k*(p[1]-y0)); a = k*p[0]; return (cx+r*math.sin(a), cy-r*math.cos(a))
    def rep(g, half, over=None):
        ext = _dense(g.exterior, step); holes = [_dense(r, step) for r in g.interiors]
        for i in range(N):
            d = i*px; q = Polygon([f((x+d, y)) for x, y in ext], [[f((x+d, y)) for x, y in h] for h in holes])
            if not q.is_valid: q = q.buffer(0)
            q = trim(q, ann, half, over=over)
            if not q.is_empty: yield q
    by, sh, st = {}, [], []
    for a, b in zip(pt.shadow, pt.straps):
        if keep(b): sh += list(rep(a, 0.4)); st += list(rep(b, 0.9))
    sh = unary_union(sh)
    for g, c in pt.faces:
        if keep(g): by.setdefault(color(c), []).extend(rep(g, 1.9, sh))
    for c, gs in by.items(): sc.poly(gs, c, 'dome-faces')
    sc.poly(sh, line, 'dome-line'); sc.poly(st, strap, 'dome-straps')

# niche ------------------------------------------------------------------------------------------
def niche(cx, foot, half, spring, r1=0.56, th=57, r2=10.0, n=70):
    """four-centred Persian arch: a tight arc at the shoulder runs without a kink into a long, almost straight keel"""
    a = half; r = r1*a; R = r2*a; t = math.radians(th); J = (a-r+r*math.cos(t), r*math.sin(t))
    c = (J[0]-R*math.cos(t), J[1]-R*math.sin(t)); f = math.acos(-c[0]/R)
    right = [(a-r+r*math.cos(t*i/n), r*math.sin(t*i/n)) for i in range(n+1)]
    right += [(c[0]+R*math.cos(t+(f-t)*i/n), c[1]+R*math.sin(t+(f-t)*i/n)) for i in range(1, n+1)]
    right[-1] = (0.0, right[-1][1]); left = [(-x, y) for x, y in right[::-1][1:]]
    return Polygon([(cx+a, foot)]+[(cx+x, spring-y) for x, y in right+left]+[(cx-a, foot)]), right[-1][1]
