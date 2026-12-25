"""Five compositions of three prints.  Each function draws one print at one ratio.

The last three, geometry without lettering, are stopped: MARKET.md found no buyers for them, so copy_text.py leaves them out."""
import json, os
from shapely.geometry import box, Point
from shapely.ops import unary_union
import system as Y, pattern as P, naskh as N
from system import INK, LAPIS, TURQ, TURQ2, TIN, SAFF, SAFF2, BRICK, AUB, AUB2, SAND, lerp

QURAN = json.load(open(os.path.join(Y.HERE, 'text', 'quran.json'), encoding='utf-8'))
PINE, UMBER, PLUM = '#0f2f33', '#3a1a10', '#24142a'          # outline inks that go with turquoise, brick, aubergine
CREAM = '#f6f0e2'

def V(table, default=INK):
    """colour chooser keyed on a tile's number of corners, or on (area, corners) where two shapes share it"""
    def f(k, *a):
        v = table.get(k, table.get(k[1], default)); return v(*a) if callable(v) else v
    return f
def G(a, b): return lambda t, *r: lerp(a, b, t)              # glaze that deepens from the oculus outwards

def start(ratio, d):
    sc = Y.new_page(ratio, d['title']); r = Y.panel(sc); inner = Y.frame(sc, r, *d.get('edge', (d['line'], d['strap'])))
    Y.caption(sc, *d['caption'], r, accent=d['mark']); return sc, r, inner

def per(d, key, ratio, default=None):
    v = d.get(key, default); return v[ratio] if isinstance(v, dict) and ratio in v else v

# ---------------------------------------------------------------- I  dome
def dome_print(ratio, d):
    sc, r, inner = start(ratio, d); cx = sc.W/2; cy = (r[1]+r[3])/2; reg = box(*inner); R = 236
    sc.poly(reg, d['line'], 'ground')
    Y.dome(sc, d['pattern'], d['N'], R, cx, cy, reg, d['color'], d['strap'], d['line'], w=d.get('w', .13), y0=d.get('y0', 0.0))
    disc = lambda q: Point(cx, cy).buffer(q, quad_segs=120)
    for q, c in ((R+1.5, d['line']), (R-2.5, d['strap']), (R-14.5, d['line']), (R-18, d['oculus'])): sc.poly(disc(q), c, 'oculus')
    d['_max'] = Y.block(sc, d['rows'], cx, cy, R-18, d['ink'], d['mark'], stroke=d['stroke'], lead=d.get('lead', 13.0), stretch=d.get('stretch'), shift=d.get('shift'))
    return sc

# ---------------------------------------------------------------- II  mihrab
def niche_print(ratio, d):
    sc, r, inner = start(ratio, d); cx = sc.W/2; w = inner[2]-inner[0]; h = inner[3]-inner[1]; foot = inner[3]
    half = w*(0.5-1/7)-26; rise = Y.niche(cx, foot, half, 0)[1]; spring = inner[1]+h*0.152+rise
    body = Y.niche(cx, foot+90, half, spring)[0]; floor = box(*inner)
    arch = lambda e: (body.buffer(e, join_style=2, mitre_limit=2.6) if e else body).intersection(floor)
    sc.poly(floor, d['line'], 'ground')
    Y.field(sc, d['pattern'], floor.difference(arch(17)), (cx+d.get('side', 0)*w/7, inner[1]+d['first']), 2*w/7, d['color'], d['strap'], d['line'], sw=d.get('sw', 9.5), gp=2.6, crumb=46)
    for e, c in ((26, d['line']), (22.5, d['strap']), (9, d['line']), (5.5, d['mark']), (0, d['niche'])): sc.poly(arch(e), c, 'niche')
    st = d['stroke']; n = arch(0); mid = n.centroid.y-0.012*h
    b, ms, _ = Y.kufic_row(d['rows'][0], stretch=d.get('stretch')); ink = unary_union([b]+ms).bounds
    Y.put_row(sc, d['rows'][0], cx+d.get('dx', 0)*st, mid+(ink[1]+ink[3])/2*st, st, d['ink'], d['mark'], stretch=d.get('stretch'))
    return sc

# ---------------------------------------------------------------- III  inscription between two friezes
def frieze_print(ratio, d):
    sc, r, inner = start(ratio, d); cx = sc.W/2; w = inner[2]-inner[0]
    n = per(d, 'frieze', ratio)
    px, py = P.PATTERNS[d['pattern']][3]; period = w/n if not d.get('swap') else w/n*px/py
    f = period if d.get('swap') else w/n*py/px                       # one full period tall: every edge on a mirror line
    for k, (y0, y1) in enumerate(((inner[1], inner[1]+f), (inner[3]-f, inner[3]))):
        reg = box(inner[0], y0, inner[2], y1); sc.poly(reg, d['line'], 'ground')
        sx = cx if (n % 2 or d.get('centre')) else cx+w/n/2
        Y.field(sc, d['pattern'], reg, (sx, (y0+y1)/2), period, d['color'], d['strap'], d['line'], sw=d.get('sw', 9.5), gp=2.6, swap=d.get('swap', False))
    y0, y1 = inner[1]+f, inner[3]-f
    for e, c in ((0, d['line']), (3.5, d['strap']), (12.5, d['line']), (16, d['band'])): sc.poly(box(inner[0], y0+e, inner[2], y1-e), c, 'band')
    width = per(d, 'width', ratio); rows = d['rows']; units = d['units']; st = width/units; lead = d.get('lead', 13.4); wg = d.get('wg', 1.6)
    fit = [Y.justify(t, units, d['kashida'][i], wg) for i, t in enumerate(rows)]; blk = [Y.kufic_row(t, wg, f) for t, f in zip(rows, fit)]
    top = max([blk[0][0].bounds[3]]+[k.bounds[3] for k in blk[0][1]]); last = blk[-1]; low = min([last[0].bounds[1]]+[k.bounds[1] for k in last[1]])
    H = (top+lead*(len(rows)-1)-low)*st; base = (y0+y1)/2-H/2+top*st
    if H > y1-y0-2*44: raise ValueError(f'{ratio} text zone too tight: {H:.0f} in {y1-y0:.0f}')
    for i, t in enumerate(rows): Y.put_row(sc, t, cx, base+i*lead*st, st, d['ink'], d['mark'], wg, fit[i])
    return sc

# ---------------------------------------------------------------- IV  verse page
def verse_print(ratio, d):
    sc, r, inner = start(ratio, d); w = inner[2]-inner[0]
    n = {'2x3': 8, '3x4': 9, '4x5': 8}[ratio]; p = w/n; page = box(inner[0]+p, inner[1]+p, inner[2]-p, inner[3]-p)
    sc.poly(box(*inner), d['line'], 'ground')
    Y.field(sc, d['pattern'], box(*inner).difference(page), (inner[0]+p/2, inner[1]+p/2), p, d['color'], d['strap'], d['line'], sw=d.get('sw', 8.0), gp=2.4)
    x0, y0, x1, y1 = page.bounds
    for e, c in ((0, d['line']), (3.5, d['strap']), (11.5, d['line']), (15, d['paper'])): sc.poly(box(x0+e, y0+e, x1-e, y1-e), c, 'page')
    e = 27; sc.poly(box(x0+e, y0+e, x1-e, y1-e).difference(box(x0+e+1.6, y0+e+1.6, x1-e-1.6, y1-e-1.6)), d['mark'], 'page-rule')
    d['body'](sc, ratio, d, (x0+e, y0+e, x1-e, y1-e)); return sc

def english_lines(text, width, size):
    """balanced lines for one paragraph of the translation"""
    ws = text.split(' '); sp = Y.serif(' ', size).adv; adv = [Y.serif(t, size).adv for t in ws]
    best = [(0, 0, None)]+[(1e9, 1e18, None)]*len(ws)                 # fewest lines first, then evenest
    for j in range(1, len(ws)+1):
        for i in range(j-1, -1, -1):
            l = sum(adv[i:j])+sp*(j-i-1)
            if l > width: break
            c = (best[i][0]+1, best[i][1]+(width-l)**2, i)
            if c[:2] < best[j][:2]: best[j] = c
    out = []; j = len(ws)
    while j: i = best[j][2]; out.append(' '.join(ws[i:j])); j = i
    return out[::-1]

def verse_page(sc, d, b, arabic, paras, es, leading=1.36, foot=30, gap=24):
    """Arabic fills whatever the translation leaves; everything hangs on one centre line"""
    cx = (b[0]+b[2])/2; w = b[2]-b[0]
    ls = [l for p in paras for l in english_lines(p, w-64, es)]; H = leading*es*len(ls)
    y = b[3]-foot-H; d['_en'] = ls
    for i, l in enumerate(ls):
        o = Y.serif(l, es); x0, _, x1, _ = o.bounds()
        sc.path(o.transformed(dx=cx-(x0+x1)/2, dy=y+(i+0.74)*leading*es).ops, d['soft'], 'translation')
    rule = y-gap; divider(sc, cx, rule, 86, d['mark']); d['_size'] = arabic(b[1]+26, rule-gap, cx, w-52)[0]

def divider(sc, cx, y, half, color):
    for s in (-1, 1): sc.poly(box(min(cx+s*16, cx+s*half), y-0.8, max(cx+s*16, cx+s*half), y+0.8), color, 'divider')
    sc.poly(Y.star8(cx, y, 7), color, 'divider')

def tokens(*keys):
    out = []
    for k in keys:
        for t in QURAN[k].split(' '):
            if out and N.is_mark(t): out[-1] += ' '+t         # a pause sign belongs to the word before it
            else: out.append(t)
        if k != '1:1': out.append('*')
    return out

def kursi(sc, ratio, d, b):
    verse_page(sc, d, b, lambda y0, y1, cx, w: N.paragraph(sc, tokens('2:255'), cx, y0, y1, w, d['ink'], d['mark'], leading=2.02), d['english'], d['en'][ratio], leading=1.3, gap=20)

def ikhlas(sc, ratio, d, b):
    rows = [(tokens('1:1'), .70, 0), (tokens('112:1'), 1, 2.15)]+[(tokens(k), 1, 1.98) for k in ('112:2', '112:3', '112:4')]
    verse_page(sc, d, b, lambda y0, y1, cx, w: N.stack(sc, rows, cx, y0, y1, w, d['ink'], d['mark']), d['english'], d['en'][ratio], foot=40)

def sharh(sc, ratio, d, b):
    a, c = tokens('94:5'), tokens('94:6'); rows = [(a[:2], 1, 0), (a[2:], 1, 1.9), (c[:2], 1, 2.1), (c[2:], 1, 1.9)]
    verse_page(sc, d, b, lambda y0, y1, cx, w: N.stack(sc, rows, cx, y0+24, y1-20, w*0.86, d['ink'], d['mark']), d['english'], d['en'][ratio], foot=48)

# ---------------------------------------------------------------- V  wall
def wall_print(ratio, d):
    sc, r, inner = start(ratio, d); cx = sc.W/2; cy = (r[1]+r[3])/2; reg = box(*inner); w = inner[2]-inner[0]
    sc.poly(reg, d['line'], 'ground')
    Y.field(sc, d['pattern'], reg, (cx, cy), w/per(d, 'across', ratio), d['color'], d['strap'], d['line'], sw=d.get('sw', 12.5), gp=2.9, swap=per(d, 'swap', ratio, False))
    return sc

GOLD = G('#e7bb66', '#d0962f')
DESIGNS = {
 # ---- I  looking up into a dome
 '01-subhanallah': dict(fn=dome_print, title='Subhanallah', caption=('Subhanallah', 'Glory be to Allah'), rows=['سبحان', 'الله'], stroke=13.5, lead=12.9,
    pattern='khatam8', N=16, strap=TIN, line=INK, oculus=TIN, ink=LAPIS, mark=SAFF2,
    color=V({16: GOLD, 6: G('#4a7eb3', '#1c3764'), 4: G('#7cc0b4', '#2a7f82'), 8: BRICK})),
 '02-alhamdulillah': dict(fn=dome_print, title='Alhamdulillah', caption=('Alhamdulillah', 'All praise is for Allah'), rows=['الحمد', 'لله'], stroke=13.5, lead=12.6,
    pattern='dah10', N=10, strap=TIN, line=PINE, oculus=TIN, ink='#17565a', mark=BRICK,
    color=V({20: GOLD, (1.28, 6): G('#c2603f', '#94402a'), (0.92, 6): G('#5fa9a3', '#175a5e'), 4: G('#f0e2bd', '#dcc48e'), 5: TIN})),
 '03-allahu-akbar': dict(fn=dome_print, title='Allahu Akbar', caption=('Allahu Akbar', 'Allah is the Greatest'), rows=['الله', 'أكبر'], stroke=13.5, lead=12.7,
    pattern='davaz12', N=12, strap=TIN, line=PLUM, oculus=TIN, ink=AUB, mark=SAFF2,
    color=V({24: GOLD, 6: G('#8d6488', '#3b2540'), 12: '#b5533a', 4: G('#cfa8b4', '#8a5a78'), 8: TIN})),
 # ---- II  one word in a niche
 '04-sabr': dict(fn=niche_print, title='Sabr', caption=('Sabr', 'Patience'), rows=['صبر'], stroke=25.5, stretch={0: {0: 0.6, 1: 1.9}},
    pattern='khatam8', side=1, first=122.2, edge=(LAPIS, TIN), strap=LAPIS, line=TIN, niche=LAPIS, ink=TIN, mark=SAFF, color=V({16: SAFF, 6: '#efe3c8', 4: TURQ2, 8: BRICK})),
 '05-shukr': dict(fn=niche_print, title='Shukr', caption=('Shukr', 'Gratitude'), rows=['شكر'], stroke=25.5, stretch={0: {1: 1.1}},
    pattern='dah10', first=88.8, edge=(TURQ, TIN), strap=TURQ, line=TIN, niche=TURQ, ink=TIN, mark=SAFF, color=V({20: SAFF, (1.28, 6): BRICK, (0.92, 6): '#efe3c8', 4: '#a9cfc4', 5: TURQ})),
 '06-tawakkul': dict(fn=niche_print, title='Tawakkul', caption=('Tawakkul', 'Trust in Allah'), rows=['توكل'], stroke=25.5,
    pattern='davaz12', first=88, edge=(AUB, TIN), strap=AUB, line=TIN, niche=AUB, ink=TIN, mark=SAFF, color=V({24: SAFF, 6: '#efe3c8', 12: BRICK, 4: '#cbb3bd', 8: AUB})),
 # ---- III  inscription
 '07-bismillah': dict(fn=frieze_print, title='Bismillah', caption=('Bismillah', 'In the name of Allah, the Beneficent, the Merciful'), rows=['بسم الله', 'الرحمن', 'الرحيم'],
    units=27.6, lead=13.0, width={'2x3': 672, '3x4': 600, '4x5': 552}, kashida=[{(0, 1): 1}, {(0, 3): 1}, {(0, 3): 1}],
    pattern='khatam8', frieze={'2x3': 8, '3x4': 9, '4x5': 9}, sw=8.4, strap=TIN, line=INK, band=CREAM, ink=LAPIS, mark=SAFF2, color=V({16: SAFF, 6: LAPIS, 4: TURQ2, 8: BRICK})),
 '08-salam': dict(fn=frieze_print, title='As-salamu alaykum', caption=('As-salamu alaykum', 'Peace be upon you'), rows=['السلام', 'عليكم'],
    units=25.0, width={'2x3': 672, '3x4': 600, '4x5': 552}, kashida=[{(0, 2): 1}, {(0, 0): 1, (0, 2): 1}],
    pattern='dah10m', frieze={'2x3': 4, '3x4': 5, '4x5': 5}, sw=8.4, strap=TIN, line=PINE, band=CREAM, ink=TURQ, mark=BRICK, color=V({20: TURQ, 8: SAFF, 5: SAND, 4: BRICK})),
 '09-mashallah': dict(fn=frieze_print, title='Ma sha Allah', caption=('Ma sha Allah', 'What Allah has willed'), rows=['ما شاء', 'الله'],
    units=20.4, wg=2.2, width={'2x3': 672, '3x4': 600, '4x5': 552}, kashida=[{(1, 0): 1}, {(0, 2): 1}],
    pattern='star8', frieze={'2x3': 6, '3x4': 7, '4x5': 7}, strap=TIN, line=UMBER, band=CREAM, ink=BRICK, mark=TURQ, color=V({16: BRICK, 6: SAND, 8: TURQ})),
 # ---- IV  verses
 '10-ayat-al-kursi': dict(fn=verse_print, body=kursi, title='Ayat al-Kursi', caption=('Ayat al-Kursi', 'Quran 2:255'),
    english=['Allah! There is no God save Him, the Alive, the Eternal. Neither slumber nor sleep overtaketh Him. Unto Him belongeth whatsoever is in the heavens and whatsoever is in the earth. Who is he that intercedeth with Him save by His leave? He knoweth that which is in front of them and that which is behind them, while they encompass nothing of His knowledge save what He will. His throne includeth the heavens and the earth, and He is never weary of preserving them. He is the Sublime, the Tremendous.'],
    en={'2x3': 20.5, '3x4': 18.6, '4x5': 17.0},
    pattern='khatam8', strap=TIN, line=INK, paper=CREAM, ink='#1b3157', soft='#3a4a68', mark=SAFF2, color=V({16: SAFF, 6: LAPIS, 4: TURQ2, 8: BRICK})),
 '11-al-ikhlas': dict(fn=verse_print, body=ikhlas, title='Al-Ikhlas', caption=('Surah al-Ikhlas', 'Quran 112'),
    english=['Say: He is Allah, the One!', 'Allah, the eternally Besought of all!', 'He begetteth not nor was begotten.', 'And there is none comparable unto Him.'],
    en={'2x3': 25, '3x4': 23, '4x5': 21.5},
    pattern='star8', strap=TIN, line=PINE, paper=CREAM, ink='#134a4e', soft='#355c5f', mark=BRICK, color=V({16: TURQ, 6: SAND, 8: SAFF})),
 '12-ash-sharh': dict(fn=verse_print, body=sharh, title='With hardship comes ease', caption=('Surah ash-Sharh', 'Quran 94:5\u20136'),
    english=['But lo! with hardship goeth ease,', 'Lo! with hardship goeth ease.'],
    en={'2x3': 29, '3x4': 27, '4x5': 25},
    pattern='square8', strap=TIN, line=PLUM, paper=CREAM, ink=AUB, soft='#5b4460', mark=SAFF2, color=V({16: AUB, 4: SAFF, 5: '#c9a9b4'})),
 # ---- V  geometry alone
 '13-eightfold': dict(fn=wall_print, title='Eightfold', caption=('Eightfold', 'Girih of the eight-pointed star'), pattern='khatam8', across={'2x3': 2, '3x4': 3, '4x5': 2}, strap=TIN, line=INK, mark=SAFF2,
    color=V({16: SAFF, 6: LAPIS, 4: TURQ2, 8: BRICK})),
 '14-tenfold': dict(fn=wall_print, title='Tenfold', caption=('Tenfold', 'Girih of the ten-pointed star'), pattern='dah10', across=2, strap=TIN, line=PINE, mark=BRICK,
    color=V({20: SAFF, (1.28, 6): BRICK, (0.92, 6): TURQ, 4: SAND, 5: TIN})),
 '15-twelvefold': dict(fn=wall_print, title='Twelvefold', caption=('Twelvefold', 'Girih of the twelve-pointed star'), pattern='davaz12', across=2, strap=TIN, line=PLUM, mark=SAFF2,
    color=V({24: SAFF, 6: AUB, 12: BRICK, 4: AUB2, 8: TIN})),
}

TANZIL = 'Arabic text: Tanzil Project (tanzil.net), Uthmani text 1.1, CC BY 3.0.'
PICKTHALL = 'English: M. M. Pickthall, The Meaning of the Glorious Koran, 1930, public domain.'

def draw(key, ratio):
    d = dict(DESIGNS[key]); sc = d['fn'](ratio, d); name, sub = d['caption']; sc.title = name
    verse = d['fn'] is verse_print
    sc.desc = ' '.join([sub+'.']+([TANZIL, PICKTHALL] if verse else [])+['Created with the use of AI.']); return sc
