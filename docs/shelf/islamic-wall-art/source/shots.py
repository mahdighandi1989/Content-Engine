"""Listing pictures, 2800 x 2100, drawn from the finished files - no stock photo, no image model."""
import glob, io, math, os, struct, subprocess
from functools import lru_cache
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageCms, ImageFilter
import cairocffi as cairo
import lettering as L, scene as Sc, system as Y, pattern as P, designs as D, copy_text as T
Image.MAX_IMAGE_PIXELS = None

W, H, K = 2000, 1500, 1.4                                      # every picture is laid out on 2000 x 1500 and drawn K times larger: Etsy asks for 2000 px on both sides
px = lambda v: round(v*K)
PW, PH = px(W), px(H)
JOST, SERIF = Y.JOST, Y.SERIF
PAPER, INK, SOFT, GOLD = '#f6f1e6', Y.INK, '#4c5670', Y.SAFF2
rgb = lambda c: tuple(int(c[i:i+2], 16) for i in (1, 3, 5))

# ---------------------------------------------------------------- pictures of the prints
@lru_cache(maxsize=None)
def source(out, key, ratio): return Image.open(glob.glob(f'{out}/{key}/*_{ratio}_*_300dpi.png')[0]).convert('RGB')

@lru_cache(maxsize=None)
def picture(out, key, ratio, w, h): return source(out, key, ratio).resize((px(w), px(h)), Image.LANCZOS, reducing_gap=3)

def view(out, key, ratio, left, top, wide, w, h):
    """part of a print, from (left, top) and `wide` thousandths of its width across, drawn from the vector file so that it is sharp at any size"""
    u = 2*px(w)/wide; q = subprocess.run(['pdftoppm', '-r', f'{u*1000/Sc.RATIOS[ratio][2]:.4f}', '-x', str(round(left*u)), '-y', str(round(top*u)), '-W', str(2*px(w)), '-H', str(2*px(h)), glob.glob(f'{out}/{key}/*_{ratio}_*.pdf')[0]], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(q)).convert('RGB').resize((px(w), px(h)), Image.LANCZOS)

# ---------------------------------------------------------------- wall, light, frame
def noise(w, h, beta, seed):
    """soft cloud noise with a 1/f**beta spectrum, zero mean, unit deviation"""
    r = np.random.default_rng(seed); fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.rfftfreq(w)[None]; f = np.hypot(fx, fy); f[0, 0] = 1
    s = (r.normal(size=(h, w//2+1))+1j*r.normal(size=(h, w//2+1)))/f**beta; s[0, 0] = 0
    n = np.fft.irfft2(s, (h, w)); return (n/n.std()).astype(np.float32)

def blur(a, r):
    h, w = a.shape; p = int(3*r)+1; q = np.pad(a, p, mode='edge'); H2, W2 = q.shape
    fy = np.fft.fftfreq(H2)[:, None]; fx = np.fft.rfftfreq(W2)[None]
    g = np.exp(-2*(math.pi*r)**2*(fx**2+fy**2)); return np.fft.irfft2(np.fft.rfft2(q)*g, (H2, W2))[p:p+h, p:p+w].astype(np.float32)

@lru_cache(maxsize=1)
def wall():
    """matt plaster, light from the upper left through a window"""
    base = np.array([226, 219, 207], np.float32)/255; y, x = np.mgrid[0:PH, 0:PW].astype(np.float32)/K
    light = 1.045-0.13*((x/W)*0.62+(y/H)*0.55)
    pane = np.zeros((PH, PW), np.float32)
    for i in range(2):
        for j in range(3):                                       # six panes, sheared as a low sun shears them
            u = x-0.42*y; pane[(u > -120+i*430) & (u < 270+i*430) & (y+0.12*x > 60+j*470) & (y+0.12*x < 485+j*470)] = 1
    light *= 1+0.052*(blur(pane, 26*K)-0.35)
    relief = noise(PW, PH, 1.15, 5); gy, gx = np.gradient(blur((relief-relief.min())/(relief.max()-relief.min()), 1.2*K)); e = gx+gy
    light *= 1+0.010*noise(PW, PH, 1.7, 3)+np.clip(-e/e.std()*0.0045, -.016, .016)
    return base[None, None]*light[..., None]

def shadow(a, box, depth=1.0):
    """soft shadows of a frame hanging on the wall, falling to the lower right"""
    x0, y0, x1, y1 = box
    for r, dx, dy, k in ((5, 3, 5, .30), (22, 13, 20, .26), (60, 30, 46, .20)):
        m = np.zeros((PH, PW), np.float32); m[max(0, int(y0+dy*depth)):int(y1+dy*depth), max(0, int(x0+dx*depth)):int(x1+dx*depth)] = 1
        a *= (1-k*blur(m, r*depth))[..., None]*np.array([1, 1, 1], np.float32)

def timber(w, h, seed):
    """a length of pale oak, grain running along x"""
    n = noise(max(64, w//14), h, .9, seed); g = np.asarray(Image.fromarray(n).resize((w, h), Image.BICUBIC))
    f = noise(w, h, .35, seed+1); f = np.asarray(Image.fromarray(f).resize((max(8, w//24), h), Image.BOX).resize((w, h), Image.BICUBIC))
    t = 0.5+0.16*g+0.10*f/max(f.std(), 1e-6)*.6; t = np.clip(t, 0, 1)[..., None]
    return np.array([176, 134, 88], np.float32)/255*(1-t)+np.array([214, 178, 130], np.float32)/255*t

def framed(a, img, x, y, f=30, seed=1):
    """print `img` with its picture area at (x, y), in a narrow oak frame of width f"""
    x, y, f = px(x), px(y), px(f); w, h = img.size; x0, y0, x1, y1 = x-f, y-f, x+w+f, y+h+f; shadow(a, (x0, y0, x1, y1), f/30)
    p = np.asarray(img, np.float32)/255; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = f*0.55
    lip = 1-.30*np.exp(-yy/(d*.55))-.20*np.exp(-xx/(d*.45))-.05*np.exp(-(h-1-yy)/(d*.25))-.05*np.exp(-(w-1-xx)/(d*.25))
    a[y:y+h, x:x+w] = p*np.clip(lip, 0, 1)[..., None]*0.985
    ow, oh = x1-x0, y1-y0; o = np.zeros((oh, ow, 3), np.float32); Yy, Xx = np.mgrid[0:oh, 0:ow]
    sides = {'t': (Yy, 1.07), 'l': (Xx, 1.03), 'b': (oh-1-Yy, .90), 'r': (ow-1-Xx, .86)}; dist = np.stack([s[0] for s in sides.values()]); which = dist.argmin(0); near = dist.min(0)
    hor = [timber(ow, f+1, seed+i) for i in (0, 2)]; ver = [timber(oh, f+1, seed+4+i).transpose(1, 0, 2) for i in (0, 2)]
    for i, (n, (_, k)) in enumerate(sides.items()):
        m = (which == i) & (near < f); r, c = np.nonzero(m); q = near[m]
        tex = hor[0][q, c] if n == 't' else hor[1][q, c] if n == 'b' else ver[0][r, q] if n == 'l' else ver[1][r, q]
        edge = 1+.10*np.exp(-q/1.6/K)-.22*np.exp(-(f-1-q)/2.0/K); o[m] = tex*(k*edge)[:, None]
    m = near < f; a[y0:y1, x0:x1][m] = o[m]

def sideboard(a, x0, x1, y0, doors=4):
    """an oak sideboard under the prints, seen from the front: it gives them their scale"""
    x0, x1, y0, t, i = px(x0), px(x1), px(y0), px(20), px(10); shadow(a, (x0, y0, x1, PH+400), 1.4)
    a[y0:y0+t, x0:x1] = timber(x1-x0, t, 71)*1.06; a[y0:y0+px(2), x0:x1] *= 1.10                                            # top, lit along its edge
    w, h = x1-x0-2*i, PH-y0-t; front = timber(w, h, 81)*(.90-.42*np.exp(-np.arange(h, dtype=np.float32)/(9*K)))[:, None, None]
    for d in range(1, doors): c = round(w*d/doors); front[:, c-px(1.6):c+px(1.6)] *= .34; front[:, c+px(1.6):c+px(2.6)] *= 1.12
    a[y0+t:, x0+i:x1-i] = front

def to_image(a, seed=9):
    g = np.random.default_rng(seed).normal(0, .0042, a.shape[:2]).astype(np.float32); return Image.fromarray((np.clip(a+g[..., None], 0, 1)*255+.5).astype(np.uint8))

def save(img, path, most=960_000):
    """the best quality that stays under the 1 MB Etsy recommends"""
    for q, sub in ((92, 0), (90, 2), (86, 2), (82, 2), (78, 2), (74, 2), (70, 2)):
        b = io.BytesIO(); img.save(b, 'JPEG', quality=q, optimize=True, progressive=True, subsampling=sub, dpi=(144, 144), icc_profile=SRGB)
        if b.tell() <= most: break
    else: raise ValueError(f'{path}: {b.tell()} bytes')
    os.makedirs(os.path.dirname(path), exist_ok=True); open(path, 'wb').write(b.getvalue()); return f'{b.tell()//1000}K q{q}'
SRGB = ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes(); SRGB = SRGB[:24]+struct.pack('>6H', 2026, 12, 25, 0, 0, 0)+SRGB[36:]      # a fixed date, so the same picture is the same file


# ---------------------------------------------------------------- type and flat panels
class Panel:
    """a cream sheet: prints are pasted into the picture, then all type is drawn on top as outlines"""
    def __init__(self, bg=PAPER): self.img = Image.new('RGB', (PW, PH), bg); self.s = cairo.ImageSurface(cairo.FORMAT_ARGB32, PW, PH); self.c = cairo.Context(self.s); self.c.scale(K, K)
    def paste(self, im, x, y, lift=1.0):
        """a print lying on the sheet with a thin shadow"""
        x, y = px(x), px(y)
        if lift:
            p = px(70); m = Image.new('L', (im.width+2*p, im.height+2*p), 0); m.paste(255, (p, p, p+im.width, p+im.height))
            for r, dx, dy, k in ((2, 0, 1, .30), (18, 6, 14, .20)):
                q = m.filter(ImageFilter.GaussianBlur(r*K)).point(lambda v, k=k*lift: int(v*k)); self.img.paste(Image.new('RGB', q.size, '#2a2118'), (x-p+px(dx), y-p+px(dy)), q)
        self.img.paste(im, (x, y))
    def _fill(self, ops, color):
        c = self.c; c.set_source_rgb(*(v/255 for v in rgb(color)))
        for op, ps in ops:
            if op == 'moveTo': c.move_to(*ps[0])
            elif op == 'lineTo': c.line_to(*ps[0])
            elif op == 'curveTo': c.curve_to(*ps[0], *ps[1], *ps[2])
            else: c.close_path()
        c.fill()
    def text(self, s, x, y, size, font=JOST, color=INK, align='l', track=0.0):
        o = Y.latin(s, size, track) if font == JOST else Y.serif(s, size); w = o.adv-track*size; self._fill(o.transformed(dx=x-{'l': 0, 'c': w/2, 'r': w}[align], dy=y).ops, color); return w
    def wrap(self, s, x, y, size, width, font=JOST, color=INK, lead=1.45, align='l'):
        for l in wrapped(s, size, width, font): self.text(l, x, y, size, font, color, align); y += size*lead
        return y
    def arabic(self, s, x, y, size, color=INK, align='r'):
        o = naskh(s, size); self._fill(o.transformed(dx=x-{'r': o.adv, 'c': o.adv/2, 'l': 0}[align], dy=y).ops, color); return o.adv
    def rule(self, x0, x1, y, color='#d8ccb4', t=2): self.c.set_source_rgb(*(v/255 for v in rgb(color))); self.c.rectangle(x0, y, x1-x0, t); self.c.fill()
    def star(self, x, y, r, color=GOLD):
        q = list(Y.star8(x, y, r).exterior.coords); self._fill([('moveTo', [q[0]])]+[('lineTo', [p]) for p in q[1:]]+[('closePath', [])], color)
    def foot(self, left='Girih & Kufic Collection', right='Digital download, nothing is shipped'):
        self.rule(100, W-100, 1404); self.text(left.upper(), 100, 1448, 21, track=.16, color=SOFT); self.text(right.upper(), W-100, 1448, 21, track=.16, color=SOFT, align='r'); self.star(W/2, 1441, 11)
    def done(self):
        self.s.flush(); a = np.frombuffer(self.s.get_data(), np.uint8).reshape(PH, self.s.get_stride()//4, 4)[:, :PW].astype(np.float32); base = np.asarray(self.img, np.float32)
        al = a[..., 3:]/255; return Image.fromarray((a[..., 2::-1]+base*(1-al)+.5).clip(0, 255).astype(np.uint8))

AMIRI = os.path.join(Y.FONTS, 'Amiri-Regular.ttf')
def naskh(s, size): return L.shape(s, AMIRI, size, direction='rtl', script='arab', lang='ar')

def wrapped(s, size, width, font=JOST):
    adv = lambda t: (Y.latin(t, size) if font == JOST else Y.serif(t, size)).adv; out = ['']
    for w in s.split(' '):
        t = (out[-1]+' '+w).strip()
        if adv(t) <= width: out[-1] = t
        else: out.append(w)
    return out

# ---------------------------------------------------------------- the pictures
def hero_single(out, key):
    a = wall().copy(); h = 1290; w = round(h*4/5); framed(a, picture(out, key, '4x5', w, h), (W-w)/2, (H-h)/2-6, 32, int(key[:2])); return to_image(a)

def hero_three(out, keys):
    """three 24 x 36 in prints in a row; all three stay whole when Etsy crops the picture to a square"""
    a = wall().copy(); sideboard(a, 300, 1700, 1190); w, h, f = 430, 645, 17; g = 40+2*f; x = (W-3*w-2*g)/2
    for i, k in enumerate(keys): framed(a, picture(out, k, '2x3', w, h), x+i*(w+g), 250, f, int(k[:2]))
    return to_image(a)

def ratios(out, key, plural=False):
    p = Panel(); p.text('Three ratios, each one redrawn', W/2, 142, 92, SERIF, align='c')
    p.text('The pattern is laid out again for every shape. Nothing is stretched and nothing is cut off.', W/2, 206, 32, color=SOFT, align='c')
    k = 26.6; x = 112; base = 1236; gap = (W-2*112-(24+18+16)*k)/2
    for r, (wi, hi) in (('2x3', (24, 36)), ('3x4', (18, 24)), ('4x5', (16, 20))):
        w, h = round(wi*k), round(hi*k); p.paste(picture(out, key, r, w, h), x, base-h); name, inch, cm, more, cms = T.RATIO[r]
        p.text(name, x, base+66, 50, SERIF); p.text(f'{inch}  /  {cm}', x+112, base+62, 27); p.text('Also '+', '.join(more)+' in', x, base+110, 23.5, color=SOFT)
        x += w+gap
    p.foot(); return p.done()

CROP = {'dome': ('2x3', .478, .60), 'niche': ('2x3', .555, .70), 'frieze': ('4x5', 0, 0), '10': ('2x3', .33, .80), '11': ('2x3', .347, .90), '12': ('2x3', .402, .90)}      # ratio, middle, width (0: the whole panel); no line of a verse is cut
def kind(key): return ('dome', 'niche', 'frieze', 'verse')[(int(key[:2])-1)//3]

def facts(key):
    """what the buyer gets with this print; it names no other print, because the others may not be on sale yet"""
    *_, pat, col, _ = T.PRINTS[key]; return (('Colour', col.capitalize()), ('Pattern', pat.capitalize()), ('Files', 'PDF, PNG and SVG in three ratios'))

def meaning(out, key):
    name, ar, mean, ref, _, _, note = T.PRINTS[key]; p = Panel(); s = 1130; x0, y0 = 100, 134; kd = kind(key); r, cy, span = CROP.get(key[:2]) or CROP[kd]; src = source(out, key, r); e = 500*span; cy *= 1000*src.height/src.width
    a, b, c, d = (500-e, cy-e, 500+e, cy+e) if span else Y.panel(Y.new_page(r, '')); wide = s if span else s*(c-a)/(d-b); im = src.crop([round(q*src.width/1000) for q in (a, b, c, d)]).resize((px(wide), px(s)), Image.LANCZOS, reducing_gap=3); p.paste(im, x0, y0, .7)
    x = x0+wide+84; w = W-100-x; y = y0+20
    if ref.startswith('Quran'): p.text(ref, x, y+10, 31, color=GOLD); y += 106
    else: y += 48
    size = 96
    while len(wrapped(name, size, w, SERIF)) > (1 if ar else 2) or max(Y.serif(l, size).adv for l in wrapped(name, size, w, SERIF)) > w: size -= 2
    y = p.wrap(name, x, y, size, w, SERIF, lead=1.0)-size*.35
    if ar:
        t = ar.split(' '); z = {1: 150, 2: 124}.get(len(t), 104); rows = [ar] if len(t) < 3 or naskh(ar, z).adv <= w else [' '.join(t[:2]), ' '.join(t[2:])]
        while max(naskh(l, z).adv for l in rows) > w: z -= 2
        for l in rows: p.arabic(l, x, y+z*1.12, z, '#1b3157', 'l'); y += z*1.55
        y += 66+22*(len(t) > 3)                                    # the low vowel marks of the long phrase need more air below
    else: y += 50
    y = p.wrap(mean, x, y, 50, w, SERIF, lead=1.14)+18; y = p.wrap(note, x, y, 30, w, color=SOFT, lead=1.42)
    small = ['The print spells it in Kufic, one of the oldest Arabic scripts. The same words are written above with vowel marks.'] if ar else ['Arabic: letter for letter from the Tanzil Project\u2019s Uthmani text.', 'English: Pickthall, The Meaning of the Glorious Koran, 1930.']
    y += 10
    for q in small: y = p.wrap(q, x, y, 25, w, color=SOFT, lead=1.44)+8
    q = y0+s-3*62+18; assert y < q-20, (key, y, q); p.rule(x, x+w, q-62)
    for a, b in facts(key): p.text(a.upper(), x, q-16, 20, track=.14, color=GOLD); p.wrap(b, x+176, q-15, 25, w-176); q += 62
    p.foot(); return p.done()

SPOT = {'dome': (300, 315), 'niche': (220, 240)}                                          # left and top on the 2:3 page
VERSE = {'10': (800, 210, 470), '11': (816, 408, 470), '12': (858, 465, 528)}          # reading sample: top; one-line strip: top, height in the picture
def frieze(out, key, w, h, air):
    """the upper frieze of an inscription print"""
    d = D.DESIGNS[key]; _, _, (x0, y0, x1, _) = D.start('2x3', d); px_, py_ = P.PATTERNS[d['pattern']][3]; f = (x1-x0)/D.per(d, 'frieze', '2x3')*py_/px_
    high = f*(1+2*air)+26; wide = high*w/h; return view(out, key, '2x3', 500-wide/2, y0-8-air*f, wide, w, h)

def tag(img, text):
    p = Panel(); p.img = img; w = Y.latin(text, 28).adv+72; p.c.set_source_rgb(*(v/255 for v in rgb(PAPER))); p.c.rectangle(0, H-150, w, 84); p.c.fill(); p.text(text, 36, H-98, 28); return p.done()

WOVEN, MARKS = 'Each band passes over, then under.', 'Every vowel and pause mark is there.'
def detail(out, key):
    k = kind(key); wide = W/7.2                                                            # 1 : 1 with the 24 x 36 in file
    if k == 'verse': return tag(view(out, key, '2x3', 190, VERSE[key[:2]][0], 620, W, H), 'Detail from the 24 × 36 in file. '+MARKS)
    return tag(frieze(out, key, W, H, .06) if k == 'frieze' else view(out, key, '2x3', *SPOT[k], wide, W, H), 'Detail from the 24 × 36 in file. '+WOVEN)

def detail_three(out, keys):
    """three upright crops, or three strips one above the other where a crop would cut through words"""
    im = Image.new('RGB', (PW, PH), PAPER); k = kind(keys[0]); g = 16; w, h = (W-2*g)/3, (H-2*g)/3
    for i, q in enumerate(keys):
        if k == 'frieze': im.paste(frieze(out, q, W, h, .02), (0, px(i*(h+g))))
        elif k == 'verse': _, top, hi = VERSE[q[:2]]; im.paste(view(out, q, '2x3', 180, top, 640, W, hi), (0, px(i*(470+g))))
        else: im.paste(view(out, q, '2x3', *SPOT[k], w/7.2, w, H), (px(i*(w+g)), 0))
    return im if k == 'verse' else tag(im, 'Details from the 24 × 36 in files. '+WOVEN)

def three(out, keys):
    y = (1404-_three(out, keys, 0)[1])/2+6; return _three(out, keys, y)[0]

def _three(out, keys, y):
    w = 560 if T.PRINTS[keys[0]][1] else 580; h = w*5//4; g = (W-200-3*w)/2; p = Panel(); low = 0
    for i, k in enumerate(keys):
        name, ar, mean, ref, *_ = T.PRINTS[k]; x = 100+i*(w+g); c = x+w/2; p.paste(picture(out, k, '4x5', w, h), x, y); q = y+h+104
        p.text(name, c, q, 68, SERIF, align='c')
        if ar:
            z = 78
            while naskh(ar, z).adv > w-10: z -= 1
            p.arabic(ar, c, q+132, z, '#1b3157', 'c'); q += 232
        else: q += 78
        for l in wrapped(mean, 43, w-24, SERIF): p.text(l, c, q, 43, SERIF, align='c', color='#33405c'); q += 50
        if ref.startswith('Quran') and not ar: p.text(ref, c, q+20, 30, color=GOLD, align='c'); q += 60
        low = max(low, q-34); assert q < 1400, (k, q)
    p.foot(); return p.done(), low

def files(out, keys):
    n = len(keys); p = Panel(); p.text('What you download', 100, 206, 108, SERIF)
    what = {1: '1 design, 3 ratios, 3 formats: 9 files in one ZIP', 3: '3 designs, 3 ratios, 3 formats: 27 files in one ZIP', 12: '12 designs, 3 ratios, 3 formats: 108 files in four ZIPs'}[n]
    p.text(what, 102, 276, 35, color=SOFT); y = 398; cw = 560
    for i, (f, a, b) in enumerate((('PDF', 'Vector, true size', 'Best for a print shop. Sharp at any size.'), ('PNG', '300 dpi, sRGB', 'For photo counters and online labs that ask for a picture file.'), ('SVG', 'Vector, named layers', 'For design software.'))):
        x = 100+i*(cw+60); p.rule(x, x+cw, y-44, GOLD, 3); p.text(f, x, y+34, 74, SERIF); p.text(a, x, y+90, 30); p.wrap(b, x, y+136, 27, cw-30, color=SOFT)
    y = 736; p.rule(100, W-100, y-40)
    for i, (h, xx) in enumerate((('Ratio', 100), ('File size', 300), ('Other inch sizes', 700), ('Other centimetre sizes', 1420))): p.text(h.upper(), xx, y+8, 21, track=.14, color=GOLD)
    y += 76
    for r in T.RATIO.values(): p.text(r[0], 100, y, 44, SERIF); p.text(r[1], 300, y-2, 29); p.text(', '.join(r[3]), 700, y-2, 29); p.text(', '.join((r[2].replace(' cm', '').replace(' ', ''), *r[4])), 1420, y-2, 29); p.rule(100, W-100, y+28); y += 82
    y += 36; lines = (('No parcel is sent.', 'You get digital files to print at home, online or at a print shop. Frames and furniture are not included.'),
                      ('Other frames.', 'Use the 2:3 file for A4, A3, A2 and 50 × 70 cm, the 4:5 file for 11 × 14 in, with “fit to page”.'),
                      ('Best from 8 × 10 in up.', 'The small lettering stays easy to read at 8 × 10 in (20 × 25 cm) and larger.'), ('Created with the use of AI.', 'Drawn as vector art by computer code written with AI. More in the description.'))
    for a, b in lines: p.star(110, y-11, 10); w = p.text(a, 140, y, 30); assert 140+w+16+p.text(b, 140+w+16, y, 30, color=SOFT) < W-100; y += 60
    p.foot(); return p.done()

def grid(out):
    """all twelve, whole also in a square crop"""
    p = Panel('#ece4d3'); w, h, g = 350, 437.5, 22; x0 = (W-4*w-3*g)/2; y0 = (H-3*h-2*g)/2
    for i, (_, ks) in enumerate(T.SETS.values()):
        for j, k in enumerate(ks): p.paste(picture(out, k, '4x5', w, h), x0+i*(w+g), y0+j*(h+g), .8)
    return p.done()

def index(out):
    p = Panel(); p.text('Twelve prints, four sets of three', 100, 178, 88, SERIF); y = 270
    for t, (_, ks) in zip(('Dhikr', 'One word', 'Welcome', 'Verses'), T.SETS.values()):
        p.rule(100, W-100, y-18); p.text(t.upper(), 100, y+34, 22, track=.14, color=GOLD)
        for i, k in enumerate(ks):
            name, ar, mean, ref, *_ = T.PRINTS[k]; x = 330+i*530; p.paste(picture(out, k, '4x5', 180, 225), x, y+10, .5); p.wrap(name, x+206, y+66, 38, 310, SERIF, lead=1.0); two = len(wrapped(name, 38, 310, SERIF)) > 1
            q = mean if k != '11-al-ikhlas' else 'The whole surah'; yy = p.wrap(q, x+206, y+(148 if two else 110), 24, 310, color=SOFT, lead=1.3)
            if ref.startswith('Quran'): p.text(ref, x+206, yy+4, 24, color=GOLD)
        y += 277
    p.foot(); return p.done()

def plan(listing):
    """file name -> function, in the order they go into the listing"""
    if listing in T.PRINTS: k = listing; return [('1-framed', lambda o: hero_single(o, k)), ('2-meaning', lambda o: meaning(o, k)), ('3-ratios', lambda o: ratios(o, k)), ('4-detail', lambda o: detail(o, k)), ('5-files', lambda o: files(o, [k]))]
    if listing in T.SETS: ks = T.SETS[listing][1]; return [('1-framed', lambda o: hero_three(o, ks)), ('2-meanings', lambda o: three(o, ks)), ('3-ratios', lambda o: ratios(o, ks[0])), ('4-details', lambda o: detail_three(o, ks)), ('5-files', lambda o: files(o, ks))]
    sets = [(f'{i+2}-{s}', lambda o, ks=ks: hero_three(o, ks)) for i, (s, (_, ks)) in enumerate(T.SETS.items())]
    return [('1-all-twelve', grid)]+sets+[('6-list', index), ('7-ratios', lambda o: ratios(o, '01-subhanallah')), ('8-files', lambda o: files(o, list(T.PRINTS)))]

def one(a):
    out, dst, listing = a; r = [f'{name} {save(f(out), f"{dst}/{listing}/{name}.jpg")}' for name, f in plan(listing)]
    source.cache_clear(); picture.cache_clear(); return listing+': '+', '.join(r)

def main(out, dst, pre=('',)):
    with ProcessPoolExecutor(min(4, os.cpu_count() or 1)) as ex:
        for m in ex.map(one, [(out, dst, l) for l in (*T.SINGLES, *T.SETS, T.BUNDLE) if l.startswith(pre)]): print(m, flush=True)
