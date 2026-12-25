"""Verses in Amiri Quran.  Words are shaped one at a time from the verbatim source string, so the check
'words joined by a space == source text' is a plain string comparison."""
import os, unicodedata
from functools import lru_cache
import lettering as L, system as Y

FONT = os.path.join(Y.FONTS, 'AmiriQuran.ttf')

# Amiri Quran parks the pause signs 1.3 em above the baseline, for its own very open line spacing.  They are lowered
# to the level of the vowels, into the word space they belong to.  Text and order of the signs stay untouched.
PAUSE = {'uni06D6': (-170, -425), 'uni06D7': (-170, -425), 'uni06DA': (-170, -425)}

def is_mark(t): return all(unicodedata.category(c) in ('Mn', 'Lm') for c in t)

@lru_cache(maxsize=None)
def _w(word): 
    o = L.shape(word, FONT, 1000, direction='rtl', script='arab', lang='ar', nudge=PAUSE); return o, o.bounds(), o.adv

SPACE = 230/1000           # em
STAR = 620/1000            # room taken by a verse star

def measure(tokens, size):
    w = 0
    for i, t in enumerate(tokens):
        w += STAR*size if t == '*' else _w(t)[2]*size/1000
        if i: w += SPACE*size
    return w

def bare(t): return ''.join(c for c in unicodedata.normalize('NFD', t) if unicodedata.category(c)[0] == 'L' and unicodedata.category(c) != 'Lm').replace('\u0671', '\u0627')
LEANS = {'لا', 'ولا', 'ما', 'وما', 'بما', 'فى', 'من', 'الا', 'ذا', 'وهو', 'له', 'هو'}     # little words that lean on the next one

def break_lines(tokens, size, width, lines=None):
    """balanced line breaking (least squares of slack); a verse star never starts a line"""
    n = len(tokens); INF = 1e18
    ws = [STAR*size if t == '*' else _w(t)[2]*size/1000 for t in tokens]
    def width_of(i, j): return sum(ws[i:j])+SPACE*size*(j-i-1)
    kmax = lines or n
    f = [[INF]*(kmax+1) for _ in range(n+1)]; g = [[None]*(kmax+1) for _ in range(n+1)]; f[0][0] = 0
    for j in range(1, n+1):
        for i in range(j-1, -1, -1):
            if tokens[i] == '*': continue
            w = width_of(i, j)
            if w > width: break
            for k in range(1, kmax+1):
                if f[i][k-1] < INF:
                    c = f[i][k-1]+(width-w)**2+((0.22*width)**2 if j < n and bare(tokens[j-1]) in LEANS else 0)
                    if c < f[j][k]: f[j][k] = c; g[j][k] = i
    ks = [lines] if lines else [k for k in range(1, kmax+1) if f[n][k] < INF][:1]
    if not ks or f[n][ks[0]] >= INF: return None
    out = []; j, k = n, ks[0]
    while j: i = g[j][k]; out.append(tokens[i:j]); j, k = i, k-1
    return out[::-1]

def put_line(sc, tokens, cx, base, size, ink, accent):
    w = measure(tokens, size); x = cx+w/2; tops = []; bots = []
    for i, t in enumerate(tokens):
        if i: x -= SPACE*size
        if t == '*':
            x -= STAR*size; r = 0.21*size
            c = (x+STAR*size/2, base-0.30*size)
            sc.poly(Y.star8(*c, r).difference(Y.star8(*c, r*0.52)), accent, 'verse-star'); continue
        o, b, adv = _w(t); k = size/1000; x -= adv*k
        sc.path(o.transformed(k, k, x, base).ops, ink, 'naskh'); tops.append(base+b[1]*k); bots.append(base+b[3]*k)
    return min(tops), max(bots), w

ASC, DSC = 1.24, 0.53        # em: highest vowel above, deepest tail below the baseline

def paragraph(sc, tokens, cx, y0, y1, width, ink, accent, leading=1.9, maxsize=120):
    """largest centred paragraph that fits width and y0..y1; returns (size, lines)"""
    def trial(s):
        ls = break_lines(tokens, s, width)
        return ls if ls and (ASC+DSC+leading*(len(ls)-1))*s <= y1-y0 else None
    lo, hi = 8.0, maxsize
    for _ in range(40):
        mid = (lo+hi)/2; lo, hi = (mid, hi) if trial(mid) else (lo, mid)
    lean = lambda ls: sum(bare(l[-1]) in LEANS for l in ls[:-1])            # a slightly smaller size may break better
    size = min((lo*(1-i/200) for i in range(17)), key=lambda z: (lean(trial(z)), -z)); ls = trial(size)
    air = min(2.14, ((y1-y0)/size-ASC-DSC)/max(1, len(ls)-1))              # spare height goes between the lines
    return stack(sc, [(l, 1, air) for l in ls], cx, y0, y1, width, ink, accent, size=size)

def stack(sc, rows, cx, y0, y1, width, ink, accent, size=None):
    """rows = [(tokens, relative size, distance from the previous baseline in ems)], centred in y0..y1"""
    H = ASC*rows[0][1]+sum(r[2] for r in rows[1:])+DSC*rows[-1][1]
    s = size or min(width/max(measure(t, k) for t, k, _ in rows), (y1-y0)/H); y = (y0+y1)/2-H*s/2+ASC*rows[0][1]*s
    for i, (t, k, l) in enumerate(rows):
        if i: y += l*s
        put_line(sc, t, cx, y, k*s, ink, accent)
    return s, [t for t, _, _ in rows]
