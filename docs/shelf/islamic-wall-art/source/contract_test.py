"""The files a buyer gets, held against CONTRACT.md.

  python contract_test.py [what ...] [--only 4,17] [--save] [--seen]

what: set-1 ... set-4 (a set and its three singles), 01 ... 12 (one print), bundle, texts; nothing means everything.
--save writes CONTRACT-TEST.md.  --seen notes that you have looked at every print and picture of `what`.

Limits, and the right words for every print, are read from CONTRACT.md by clause number: change a limit there and the verdict here
changes.  Prints are taken out of the ZIPs a buyer downloads, not out of the workshop.  Nothing is imported from the code that drew
them.  Needs Poppler and Chromium beside requirements.txt.  contract_damage.py proves that each measurement notices damage."""
import argparse, difflib, hashlib, io, json, os, re, shutil, subprocess, sys, tempfile, time, zipfile
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
import xml.etree.ElementTree as ET
import numpy as np, shapely, pikepdf, pymupdf, pypdfium2
from PIL import Image, ImageCms
import contract_read as R

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SVG = '{http://www.w3.org/2000/svg}'; LATIN = str.maketrans('۰۱۲۳۴۵۶۷۸۹٫٬', '0123456789.,'); PERSIAN = str.maketrans('0123456789.', '۰۱۲۳۴۵۶۷۸۹٫')
FILE = re.compile(r'(?:([\w-]+)/)?(\d\d-[\w-]+)_(\d+)x(\d+)_(\d+)x(\d+)in(?:_(\d+)dpi)?\.(pdf|svg|png)')
WHOLE = {1, 36, 37, 38, 39, 40, 41}                                 # clauses about the pack as a whole; a run on one set leaves them out
sha = lambda b: hashlib.sha256(b).hexdigest()
def read(*p):
    with open(os.path.join(*p), encoding='utf-8') as f: return f.read()

# ------------------------------------------------------------------ the contract and the listings
class Contract:
    def __init__(s, root):
        t = read(root, 'CONTRACT.md'); s.rows = {int(n): (c, cell) for n, c, cell in re.findall(r'^\| ([۰-۹]+) \| (.+?) \| (.+?) \|', t, re.M)}
        s.limits = {n: [(op, float(v.translate(LATIN).replace(',', ''))) for op, v in re.findall(r'([≥≤<>=])\s*([۰-۹٫٬]+)', cell)] for n, (_, cell) in s.rows.items()}
        assert list(s.limits) == list(range(1, len(s.limits)+1)) and all(s.limits.values()), 'CONTRACT.md: a clause without a number'
        s.words = {n: (ar, name, line) for n, ar, name, line in re.findall(r'^\| (\d\d) \| (.+?) \| (.+?) \| (.+?) \|$', t, re.M)}
        s.arabic, s.english = (dict(l.split(' | ', 1) for l in b.splitlines()) for b in re.findall(r'```text\n(.*?)\n```', t, re.S)[:2])
        s.width = int(re.search(r'پهنای ([۰-۹]+) اینچ', s.rows[12][0])[1])                                        # the small size the contract judges lines and letters at
    def verses(s, key): a = s.words[key[:2]][0]; return a.split('، ') if re.match(r'\d+:\d+', a) else []

class Listing:
    def __init__(s, root, name):
        s.name, s.dir = name, os.path.join(root, 'listings', name); s.page = read(s.dir, 'listing.md'); b = dict(re.findall(r'^## (.+?)\n\n```text\n(.*?)\n```', s.page, re.S | re.M))
        s.title, s.tags, s.text = b['عنوان'], b['برچسب‌ها'].split(', '), b['توضیح']; s.alts = dict(re.findall(r'^\| [۰-۹]+ \| `(.+?)` \| (.+?) \|$', s.page, re.M)); s.pictures = sorted(f for f in os.listdir(s.dir) if re.search(r'\.(jpe?g|png|gif|webp)$', f, re.I))
        s.zips = [os.path.normpath(os.path.join(s.dir, q)) for q in re.findall(r'`([^`]+\.zip)`', s.page)]; s.price = float(re.search(r'^\| Price \| ([\d.]+) USD \|', s.page, re.M)[1]); s.entries = []
        for z in s.zips:
            with zipfile.ZipFile(z) as f: s.entries += [(z, n) for n in f.namelist()]
        s.keys = sorted({m[2] for _, n in s.entries if (m := FILE.fullmatch(n))})
    def sizes(s):
        """{ratio: [(width, height) in inches of every size the description names]}"""
        out = {}
        for a, b, w, h, inch, cm in re.findall(r'^• (\d+):(\d+) ratio: the file is (\d+) × (\d+) in\. Also prints at (.*?) in and (.*?) cm\.', s.text, re.M):
            pair = lambda t: [tuple(map(float, p)) for p in re.findall(r'(\d+)×(\d+)', t)]; out[f'{a}x{b}'] = [(float(w), float(h))]+pair(inch)+[(x/2.54, y/2.54) for x, y in pair(cm)]
        return out

# ------------------------------------------------------------------ one print in one ratio
def picture(px): return Image.frombytes('RGB', (px.width, px.height), px.samples)
def draw_mupdf(path, dpi):
    with pymupdf.open(path) as d: return picture(d[0].get_pixmap(dpi=dpi, alpha=False))
def draw_pdfium(path, dpi): return pypdfium2.PdfDocument(path)[0].render(scale=dpi/72).to_pil().convert('RGB')
def draw_png_again(path): p = pymupdf.Pixmap(path); return picture(p if p.n == 3 else pymupdf.Pixmap(pymupdf.csRGB, p))
def draw_chromium(path, w, h):
    exe = next((p for p in (os.environ.get('CHROME'), '/opt/pw-browsers/chromium_headless_shell', *map(shutil.which, ('chromium', 'chromium-browser', 'google-chrome'))) if p and os.path.exists(p)), None); out = path+'.shot.png'; prof = tempfile.mkdtemp()
    try:
        subprocess.run([exe, '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', f'--user-data-dir={prof}', f'--window-size={w*96},{h*96}', f'--screenshot={out}', 'file://'+os.path.abspath(path)], capture_output=True, check=True, timeout=120)
        with Image.open(out) as im: return im.convert('RGB')
    finally:
        shutil.rmtree(prof, ignore_errors=True)
        if os.path.exists(out): os.remove(out)

TYPE = ('caption', 'translation', 'naskh', 'kufic')                 # layers that hold lettering; everything else is drawing
is_type = lambda layer: layer.startswith(TYPE)

def one_print(job):
    root, key, name, files, least, only = job; C = Contract(root); a, b, w, h = (int(v) for v in FILE.fullmatch(os.path.basename(files['png'])).groups()[2:6]); ratio = f'{a}x{b}'; place = f'{key[:2]} در {a}:{b}'.translate(PERSIAN); rows, fact = [], dict(key=key, ratio=ratio)
    want = lambda *n: only is None or bool(only & set(n))
    def add(n, *v, why=''): rows.append((n, place, v, why))
    for kind, look in (('png', lambda p: Image.open(p).load() and []), ('pdf', lambda p: pikepdf.open(p).check_pdf_syntax()), ('svg', lambda p: ET.parse(p) and [])):
        try: ill = look(files[kind])
        except Exception as e: ill = [type(e).__name__]
        if ill: add(9, 0, why=f'{kind.upper()} سالم نیست'); return rows, fact
    im = Image.open(files['png']); dpi = im.info.get('dpi', (0, 0)); W, H = im.size
    if want(4, 5):
        with pikepdf.open(files['pdf']) as pdf:
            page = pdf.pages[0]; x0, y0, x1, y1 = map(float, page.mediabox); odd = 0
            for o in pdf.objects:                                   # nothing but paths may hide anywhere in the file
                if isinstance(o, (pikepdf.Dictionary, pikepdf.Stream)): odd += str(o.get('/Type', '')) in ('/Font', '/Annot', '/Filespec', '/EmbeddedFile') or str(o.get('/Subtype', '')) in ('/Image', '/Link', '/Widget') or any(k in o for k in ('/URI', '/JS', '/Launch', '/EF', '/OpenAction', '/AA', '/AcroForm'))
            sound = len(pdf.pages) == 1 and int(page.get('/Rotate', 0)) == 0 and float(page.get('/UserUnit', 1)) == 1
        root_ = ET.parse(files['svg']).getroot(); unit = [re.fullmatch(r'([\d.]+)in', root_.get(k) or '') for k in ('width', 'height')]; vb = [float(v) for v in root_.get('viewBox').split()]
        real = [((x1-x0)/72, (y1-y0)/72), tuple(float(m[1]) if m else 0 for m in unit), (W/(dpi[0] or 1e9), H/(dpi[1] or 1e9))]
        shape = [q/p*a/b-1 if p else 1 for p, q in (*real, (vb[2], vb[3]))]; size = [p/w-1 for p, _ in real]+[q/h-1 for _, q in real]
        if want(4): add(4, 100*max(map(abs, shape+size)), why='' if sound else 'PDF بیش از یک صفحه دارد یا چرخیده است')
        if want(5):
            for tool in (['pdfimages', '-list'], ['pdffonts']): odd += max(0, len(subprocess.run([*tool, files['pdf']], capture_output=True, text=True, check=True).stdout.strip().splitlines())-2)
            add(5, odd); raw = read(files['svg']); bad = [e.tag for e in root_.iter() if e.tag not in {SVG+t for t in ('svg', 'title', 'desc', 'g', 'path')}]; bad += [v for e in root_.iter() for k, v in e.attrib.items() if 'href' in k or re.search(r'url\(|data:|script|https?:', v)]; add(5, len(bad)+len(re.findall(r'<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|@import', raw)))
    if want(6):
        same = False
        if im.info.get('icc_profile'):
            t = np.array([[255, 0, 0], [0, 255, 0], [0, 0, 255], [128, 128, 128], [200, 120, 60]], np.uint8); q = ImageCms.buildTransform(ImageCms.ImageCmsProfile(io.BytesIO(im.info['icc_profile'])), ImageCms.createProfile('LAB'), 'RGB', 'LAB', ImageCms.Intent.RELATIVE_COLORIMETRIC)
            o = np.frombuffer(ImageCms.applyTransform(Image.fromarray(t[None]), q).tobytes(), np.uint8).reshape(-1, 3).astype(float); o[:, 1:] -= 256*(o[:, 1:] > 127); o[:, 0] *= 100/255; same = np.abs(o-R.lab(t)).max() < 2
        for v in (W/w, H/h, *(round(float(d), 1) for d in dpi)): add(6, v, why='' if same else 'رنگِ sRGB اعلام نشده')
    if want(8, 7, 9, 11, 1, 28, 29):
        mm = (round(w*25.4), round(h*25.4)); fit = lambda i: np.asarray(i.resize(mm, Image.BOX), np.int16); png = im.convert('RGB')
        if want(8, 7, 9):
            pdf_, svg_ = draw_mupdf(files['pdf'], 300), draw_mupdf(files['svg'], 300); trio = [fit(i) for i in (pdf_, svg_, png)]
            d = [np.abs(trio[i]-trio[j]).max(2) for i, j in ((0, 1), (0, 2), (1, 2))]; add(8, max(float(q.max()) for q in d)/2.55)
            if pdf_.size == png.size:
                g = lambda i, x, y: np.asarray(i.crop((x, y, x+1000, y+1000)).convert('L'), np.int16); e = lambda q: float((np.diff(q, axis=0).astype(np.int32)**2).mean()+(np.diff(q, axis=1).astype(np.int32)**2).mean()); at = [(int((W-1000)*i/3), int((H-1000)*j/4)) for i in range(4) for j in range(5)]
                E = np.array([(e(g(png, *p)), e(g(pdf_, *p))) for p in at]).reshape(4, 5, 2)      # an edge between two pixels reads up to a third softer than one on their border, so each quarter of the page is judged, not each window
                Q = [E[a:a+2, b:b+3].sum((0, 1)) for a in (0, 2) for b in (0, 2)]; add(7, 100*min(p/q for p, q in Q))
            else: add(7, 0, why='تعدادِ پیکسل با PDF نمی‌خواند')
            del pdf_, svg_
        if want(9):
            for k, (kind, f) in enumerate((('pdf', lambda: draw_pdfium(files['pdf'], 96)), ('svg', lambda: draw_chromium(files['svg'], w, h)), ('png', lambda: draw_png_again(files['png'])))):
                try: q = np.abs(fit(f())-trio[k]); ok = q.mean() < .02*255 and q.max() < .45*255
                except Exception as e: ok = False
                add(9, 1+ok)                                        # the first program drew the picture that clause 8 compares
        if want(11): x0, y0, x1, y1 = im.convert('RGB').convert('L').point(lambda v: 255*(v < 250)).getbbox(); add(11, min(x0, y0, W-x1, H-y1)/W*C.width)
        png.resize((600, round(600*H/W)), Image.BOX, reducing_gap=2).save(files['png']+'.thumb.png'); fact['thumb'] = np.asarray(png.resize((40, 50), Image.BOX, reducing_gap=2), np.int16)
    if want(22):
        n = im.convert('RGB').getcolors(1 << 24) if im.mode != 'P' else [(c, tuple(im.getpalette()[3*i:3*i+3])) for i, c in enumerate(im.histogram()) if c]; share = Counter()
        for c, q in n: share['#%02x%02x%02x' % q] += c/(W*H)
        fact['colours'] = {k: v for k, v in share.items() if v > .001}
    if not want(2, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 34): return rows, fact
    # ---- the outlines
    root_ = ET.parse(files['svg']).getroot(); vb = [float(v) for v in root_.get('viewBox').split()]; U = vb[2]; layers = defaultdict(list); order = []
    for g in root_.iter(SVG+'g'):
        for p in g.findall(SVG+'path'): r = R.rings(p.get('d')); layers[g.get('id')].append(r); order.append((g.get('id'), p.get('fill'), p.get('fill-rule') or 'nonzero', r, p.get('d')))
    part = lambda *n: [r for i, *_, r, _ in order if i.startswith(n)]; mm = C.width*25.4/U; pt = C.width*72/U
    if want(16): [add(16, R.from_ink(c), why='') for c in {c for _, c, *_ in order}]
    # ---- lettering, read back from its shapes
    ar, title, line = C.words[key[:2]]; verses = C.verses(key); say = [R.face('sans').read(r) for r in part('caption')]; eng = [R.face('serif').read(r) for r in part('translation')]
    if want(20):
        add(20, sum(R.differ(x['text'], y.upper()) for x, y in zip(say, (title, line)))+100*abs(len(say)-2))
        if verses: add(20, R.differ(' '.join(x['text'] for x in eng), ' '.join(C.english[v] for v in verses if v in C.english)))
    if want(13): add(13, min(v for x in say+eng for v in x['caps'])*mm, min((v for x in eng for v in x['lows']), default=None) and min(v for x in eng for v in x['lows'])*mm)
    stretch = [x['stretch'] for x in say+eng]
    if verses:
        q = R.read_quran([C.arabic[v] for v in verses], part('naskh')); stretch += q['stretch']; fact['read'] = q['wrong'] == 0
        if want(17): add(17, q['wrong']); fact['letters'] = q['letters']
        if want(14): add(14, q['size']*pt)
    else:
        body = shapely.union_all([R.region(r, u) for i, _, u, r, _ in order if i.startswith('kufic') and 'dots' not in i]); dots = [p for i, _, u, r, _ in order if i.startswith('kufic-dots') for p in shapely.get_parts(R.region(r, u))]
        got, fact['parts'] = R.read_kufic(body, dots); n = R.kufic_wrong(ar, got); fact['read'] = n == 0
        if want(18): add(18, n)
        fact['lettering'] = sha(''.join(c+d for i, c, _, _, d in order if i.startswith('kufic')).encode())
    fact['stretch'] = [abs(s-1)*100 for s in stretch]
    # ---- geometry
    centre = None
    if (o := part('oculus')): c = o[0][0]; centre = (c.min(0)+c.max(0))/2
    fact['stars'] = Counter(R.star(r) for i, *_, rs, _ in order if '-faces' in i for r in rs); fact['stars'].pop(0, None); fact['bands'] = len({i for i, *_ in order if '-straps' in i}); fact['dirs'] = R.directions([r for i, *_, rs, _ in order if '-straps' in i for r in rs], centre, 4 if centre is None else 1)
    if want(21):
        box = lambda n: np.concatenate([r for rs in part(n) for r in rs]); fact['frame'] = {}
        for n in ('frame-outer', 'frame-inner', 'frame-line'): v = box(n); fact['frame'][n] = [*v.min(0)/U, *v.max(0)/U]
        s = box('star'); fact['frame']['caption'] = [say[0]['x0']/U, say[0]['base']/U, say[1]['x1']/U, say[1]['base']/U, *(s.min(0)+s.max(0))/2/U]
    if want(12, 15):
        area = [(i, c, R.region(r, u)) for i, c, u, r, _ in order if not is_type(i)]; cover = shapely.Polygon(); seen = []
        for i, c, g in reversed(area): seen.append((c, shapely.difference(g, cover))); cover = shapely.union(cover, g)      # what is left to see of each shape once the later ones lie on top
        zones = defaultdict(list); [zones[c].append(g) for c, g in seen]; zones = {c: shapely.buffer(shapely.buffer(shapely.union_all(g), .01), -.01) for c, g in zones.items()}
    if want(12):
        lim = C.limits[12]; need = max(lim[0][1]/pt, lim[1][1]/(least*72/U)); thin = R.slim(zones.values(), need); u, x, y = min(thin) if thin else (0, 0, 0)
        if not thin:                                                # passed; climb until the thinnest line shows, to report a number
            u = need
            for step in (1, 1.2, 1.4, 1.6, 1.8, 2, 2.4, 2.8, 3.4, 4):
                if step <= need: continue
                if (t := R.slim(zones.values(), step)): u = max(u, min(t)[0]); break
                u = step
        add(12, u*pt, u*least*72/U); rows[-1] = (12, place+(f' (نقطهٔ {x:.0f}×{y:.0f})'.translate(PERSIAN) if thin else ''), *rows[-1][2:])
    if want(15):
        for i, c, u, r, _ in order:
            if is_type(i):
                g = R.region(r, u); v = min(R.contrast(c, k) for k, z in zones.items() if k != c and z.intersects(g)) if any(z.intersects(g) for z in zones.values()) else 1
                add(15, *((None, v) if i.startswith('kufic') else (v,)))
    return rows, fact

# ------------------------------------------------------------------ one listing
WORD = dict(zip('one two three four five six seven eight nine ten eleven twelve'.split(), range(1, 13))); N = r'(\d+|'+'|'.join(WORD)+')'
num = lambda s: int(s) if s.isdigit() else WORD[s.lower()]
def numbers(L, C, stars, bands):
    """numbers in the description that the files do not bear out, and numbers nobody can account for"""
    t, bad, n = L.text, [], len(L.keys); verse = [k for k in L.keys if C.verses(k)]; count = {len([v for v in C.verses(k) if v != '1:1']) for k in verse}; ratios = {(m[3], m[4]): (float(m[5]), float(m[6])) for _, e in L.entries if (m := FILE.fullmatch(e))}
    refs = {C.words[k[:2]][2][6:] for k in verse} | ({'1:1'} if any(C.words[k[:2]][0].startswith('بسم') for k in L.keys) else set())
    def rule(pattern, ok, flags=re.I):
        nonlocal t
        def f(m):
            if not ok(m): bad.append(' '.join(m[0].split()))
            return ' '
        t = re.sub(pattern, f, t, flags=flags)
    close = lambda p, q, e=.03: abs(p/q-1) <= e
    def sizes(m):
        a, b, w, h = m[1], m[2], float(m[3]), float(m[4]); more = re.findall(r'(\d+)×(\d+)', m[5]+' '+m[6]); return ratios.get((a, b)) == (w, h) and all(close(int(x)/int(y), int(a)/int(b), C.limits[4][0][1]/100) for x, y in more)
    rule(r'^• (\d+):(\d+) ratio: the file is (\d+) × (\d+) in\. Also prints at (.*?) in and (.*?) cm\.$', sizes, re.M)
    rule(r'^Other frames: for A4, A3, A2 and 50×70 cm use the 2:3 file, for 11×14 in use the 4:5 file, and print with “fit to page”', lambda m: {('2', '3'), ('4', '5')} <= set(ratios), re.M)
    rule(r'(\d+) × (\d+) in \((\d+) × (\d+) cm\)', lambda m: close(int(m[1])*2.54, int(m[3])) and close(int(m[2])*2.54, int(m[4])))
    rule(r'(\d+) dpi', lambda m: all(q[7] == m[1] for _, e in L.entries if (q := FILE.fullmatch(e)) and q[8] == 'png')); rule(r'(?:Quran|Surah [\w-]+),? (\d+(?::\d+(?:–\d+)?)?)', lambda m: m[1] in refs)
    rule(N+r' files\b', lambda m: num(m[1]) == len(L.entries)); rule(N+r' ZIPs?\b', lambda m: num(m[1]) == len(L.zips)); rule(r'one for each set of three', lambda m: n == 3*len(L.zips)); rule(r'set of '+N, lambda m: num(m[1]) == n)
    rule(r'in '+N+r' ratios', lambda m: num(m[1]) == len(ratios)); rule(N+r' Quran prints|all '+N+r' are written in a classic Naskh', lambda m: num(m[1] or m[2]) == len(verse)); rule(N+r' in Kufic', lambda m: num(m[1]) == n-len(verse)); rule(N+r' (?:printable|prints|designs)\b', lambda m: num(m[1]) == n)
    rule(N+r' (?:short )?verses', lambda m: num(m[1]) in count); rule(N+r' bands of girih', lambda m: num(m[1]) in bands); rule(r'all four sides', lambda m: True)                                    # a page has four
    points = lambda m: {num(v) for v in re.findall(N+r'\b', m[0], re.I)} <= stars; rule(rf'{N}, {N} and {N}-pointed|{N}[- ]pointed|{N} points in [\w ]+, {N} in [\w ]+, {N} in ', points)
    rule(r'translation of 1930|Koran, 1930|Uthmani text 1\.1, CC BY 3\.0', lambda m: bool(refs))
    return bad+re.findall(r'\d[\d.:×–]*|\b(?:'+'|'.join(list(WORD)[1:])+r')\b', t, re.I)

def one_listing(job):
    root, name, tested, thumbs, stars, bands, only = job; C, L = Contract(root), Listing(root, name); rows = []; want = lambda *n: only is None or bool(only & set(n))
    def add(n, *v, why=''): rows.append((n, name, v, why))
    if want(24): add(24, len(L.title), len(L.title.split()))
    if want(25): odd = [t for t in L.tags if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 '-]*", t)]; add(25, len(L.tags), max(map(len, L.tags)), why='برچسبِ تکراری' if len({t.lower() for t in L.tags}) < len(L.tags) else 'نویسهٔ غیرمجاز در برچسب' if odd else '')
    if want(26): add(26, sum(bool(re.match(r'[A-Z ]*\bAI\b[A-Z ]*\n', s) and re.search(r'\bcreated with the use of AI\b', s)) for s in L.text.split('\n\n')))
    pics = [Image.open(os.path.join(L.dir, f)) for f in L.pictures] if want(27, 28, 29) else []
    if want(27): [p.load() for p in pics]; add(27, len(pics), min(min(p.size) for p in pics), max(os.path.getsize(os.path.join(L.dir, f)) for f in L.pictures)/1e6)
    if want(28, 29):
        shown = {k: {r: Image.open(p) for r, p in t.items() if os.path.exists(p)} for k, t in thumbs.items()}; prints = {k: {r: i.convert('L') for r, i in shown[k].items()} for k in L.keys}; missing = set(L.keys); hint = None
        flat = lambda i: (q := np.asarray(i.convert('RGB').resize((60, 80), Image.BOX), float)-128)-q.mean((0, 1)); alike = lambda a, b: (a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum()+1e-9)
        def is_it(k, ratio, box, p):                                # the place found has to look more like this print than like any other one in the pack
            q = flat(p.crop([round(v) for v in box])); like = {j: alike(q, flat(t[ratio])) for j, t in shown.items() if ratio in t}; return max(like, key=like.get) == k
        for n, p in enumerate(pics):
            if n and not missing: break
            F, cut = R.Finder(p), 0
            for k in (L.keys if n == 0 else sorted(missing)):
                r, ratio, (x0, y0, x1, y1), at = F.find(prints[k], hint)
                if r < .8 or not is_it(k, ratio, (x0, y0, x1, y1), p): continue
                hint = at; missing -= {k} if min(x0, y0) > -2 and x1 < p.width+2 and y1 < p.height+2 else set(); f = .045*(x1-x0); s = min(p.size)/2; cut += x0-f < p.width/2-s or x1+f > p.width/2+s or y0-f < p.height/2-s or y1+f > p.height/2+s          # with its frame
            if n == 0 and want(28): add(28, cut, why='هیچ تابلویی در عکسِ اول پیدا نشد' if len(missing) == len(L.keys) else '')
        if want(29): add(29, len(missing))
    if want(30): add(30, max((len(a) for a in L.alts.values()), default=0), why='' if set(L.alts) == set(L.pictures) and min(map(len, L.alts.values())) > 20 else 'عکسی بی متنِ جایگزین')
    if want(31): add(31, len(L.zips), max(os.path.getsize(z) for z in L.zips)/1e6, max(len(os.path.basename(z)) for z in L.zips), why='' if all(re.fullmatch(r'[A-Za-z0-9._-]+', os.path.basename(z)) for z in L.zips) else 'نویسهٔ غیرمجاز در نامِ فایل')
    if want(32):
        extra = 0
        for z in L.zips:
            with zipfile.ZipFile(z) as f: extra += bool(f.comment)+sum(tested.get(os.path.basename(i.filename)) != sha(f.read(i)) or bool(i.comment) or not FILE.fullmatch(i.filename) for i in f.infolist())
        add(32, extra)
    if want(33): add(33, len(re.findall(r'\b(?:patterns?|templates?|guides?|instructions?)\b', ' '.join([L.title, *L.tags]), re.I))+len(re.findall(r'\bhand[- ]?(?:made|crafted|drawn|painted|lettered|written|cut|inked)\b|\bby hand\b|\bartisan', ' '.join([L.title, *L.tags, L.text]), re.I)))
    if want(34): b = numbers(L, C, stars, bands); add(34, len(b)); rows[-1] = (34, name+(': '+'، '.join(b[:4]) if b else ''), *rows[-1][2:])
    if want(35): head = re.search(r'\*\*\$([\d.]+)\*\*', L.page); shelf = re.search(rf'\]\(listings/{name}/listing\.md\) \|[^|]+\| \$([\d.]+) \|', read(root, 'LISTING.md')); add(35, *((L.price, L.price) if len(L.keys) == 1 else (None, None)), why='' if head and shelf and float(head[1]) == float(shelf[1]) == L.price else 'قیمت در سه جا یکی نیست')
    return rows

# ------------------------------------------------------------------ the pack as a whole
KIND = {'سبحان الله': 'سه ذکر', 'الحمد لله': 'سه ذکر', 'الله أكبر': 'سه ذکر'}
def kind(C, key):
    """which of the market's five kinds a print belongs to"""
    if key[:2] not in C.words: return 'گیریحِ بی‌نوشته'
    ar = C.words[key[:2]][0]; return 'آیه' if C.verses(key) else KIND.get(ar) or ('خانه و خوش‌آمد' if ' ' in ar else 'تک‌واژه')

TOPICS = {'ارسال': 'پست می‌شود|ارسال', 'قاب و اندازه': 'قاب', 'انتخابِ فایل': 'کدام فایل', 'بازنشدنِ فایل': 'باز نمی‌شود', 'هوش مصنوعی': 'هوش مصنوعی', 'درستیِ متنِ عربی': 'متنِ عربی', 'استفادهٔ تجاری': 'بفروشم|تجاری', 'بازگشتِ وجه': 'پولم|بازگشتِ وجه'}
FIELDS = ('سبک', 'ترکیب‌بندی', 'رنگ', 'اندازه', 'قیمت', 'عنوان', 'برچسب')

def pack(root, names, only):
    C = Contract(root); LS = [Listing(root, n) for n in names]; rows = []; want = lambda *n: only is None or bool(only & set(n)); add = lambda n, *v, why='', at='کلِ پک': rows.append((n, at, v, why)); market = read(root, 'MARKET.md')
    if want(36):
        qa = [(q, a) for q, a in re.findall(r'^### (.+?)\n(.*?)(?=^##|\Z)', read(root, 'BUYER-REPLIES.md'), re.S | re.M) if re.search(r'```text\n(?:[^`]*?[A-Za-z]{2,}[^`]*?){5,}```', a)]; lost = [t for t, p in TOPICS.items() if not any(re.search(p, q) for q, _ in qa)]
        add(36, len(qa), why='بی پاسخ: '+'، '.join(lost) if lost else '')
    if want(37):
        full = 0
        for s in re.findall(r'^#### [۰-۹]+\. (.*?)(?=^#|\Z)', market, re.S | re.M):
            got = {f: v for f, v in re.findall(r'^- \*\*([^*:]+):\*\* (.+)$', s, re.M)}; full += 'etsy.com/listing/' in s and all(got.get(f) and not re.match(r'(نامعلوم|دیده نشد)', got[f]) for f in FIELDS)
        add(37, full, why='' if re.search(r'^#+ .*خلأ', market, re.M) and re.search(r'^## رأی', market, re.M) and 'داورِ جدا' in market else 'بخشِ خلأ یا رأیِ داور نیست')
    if want(38):
        weak = {k for k, v in re.findall(r'^\| ([^|:]+?)(?::[^|]*)? \|.*\| \*\*(قوی|متوسط|ضعیف)\*\* \|$', market, re.M) if v == 'ضعیف'}; trial = sum('**وضعیت:** آزمایشی' in L.page for L in LS); known = len(re.findall(r'\| \*\*(?:قوی|متوسط|ضعیف)\*\* \|$', market, re.M))
        add(38, sum(any(kind(C, k) in weak for k in L.keys) for L in LS), why='جدولِ رأی پنج نوع ندارد' if known != 5 else 'بیش از دو آگهیِ آزمایشی' if trial > 2 else '')
    if want(39):
        other = {q for q in re.findall(r'«([^«»]+)»', market) if len(re.findall(r'[A-Za-z]{2,}', q)) > 3}; low = lambda t: re.findall(r'[a-z0-9]+', t.lower())
        for L in LS: v, q = max((100*max(difflib.SequenceMatcher(None, L.title.lower(), o.lower(), autojunk=False).ratio(), difflib.SequenceMatcher(None, low(L.title), low(o), autojunk=False).ratio()), o) for o in other); add(39, v, at=L.name)
    if want(40): found = secrets(root); add(40, len(found), at='، '.join(dict.fromkeys(f.split(': ')[0] for f in found[:4])) or 'کلِ پک')      # the file only: a report that quoted the address would hold it too
    if want(41):
        git = lambda *a: subprocess.run(['git', '-C', root, *a], capture_output=True, text=True, check=True).stdout.split('\n')
        try: base = git('merge-base', 'HEAD', 'origin/main')[0]; new = {l for l in git('diff', '--name-only', base, 'HEAD') if l} | {l[3:] for l in git('status', '--porcelain') if l}; add(41, len([f for f in new if not f.strip('"').startswith('docs/shelf/')]), at='، '.join(sorted(f for f in new if not f.strip('"').startswith('docs/shelf/'))[:3]) or 'کلِ پک')
        except (OSError, subprocess.CalledProcessError): pass          # a copy without git or without origin/main: not measured, and that is not a pass
    return rows

def secrets(root):
    """names, addresses and computer paths, in text and in the hidden fields of pictures, PDFs and ZIPs"""
    def ask(*a): return subprocess.run(['git', '-C', root, *a], capture_output=True, text=True).stdout.strip()
    who = {ask('config', 'user.name'), ask('config', 'user.email'), ask('config', '--get', 'remote.origin.url').rstrip('/').split('/')[-2:-1][0] if '/' in ask('config', '--get', 'remote.origin.url') else ''}-{'', 'Claude'}; pat = re.compile('|'.join([r'[\w.+-]+@[\w-]+\.[a-z]{2,}', r'/(?:home|root|tmp|Users)/\w', r'\b[A-Z]:\\\\?\w', *map(re.escape, who)]), re.I); out = []
    def look(name, text): out.extend(f'{name}: {m}' for m in {q for q in pat.findall(text)})
    def file(name, b):
        ext = name.rsplit('.', 1)[-1].lower()
        if ext == 'zip':
            with zipfile.ZipFile(io.BytesIO(b)) as z: look(name, z.comment.decode('latin1')+' '.join(z.namelist())); [file(f'{name}/{n}', z.read(n)) for n in z.namelist()]
        elif ext == 'pdf':
            with pikepdf.open(io.BytesIO(b)) as p: look(name, ' '.join(map(str, p.docinfo.values() if p.docinfo else []))+(p.Root.Metadata.read_bytes().decode('utf-8', 'ignore') if '/Metadata' in p.Root else ''))
        elif ext in ('png', 'jpg', 'jpeg'):
            with Image.open(io.BytesIO(b)) as i: look(name, ' '.join(str(v) for k, v in {**i.info, **i.getexif()}.items() if isinstance(v, (str, bytes)) and k != 'icc_profile'))
        elif ext not in ('ttf', 'icc'): look(name, b.decode('utf-8', 'ignore') if ext != 'svg' else re.sub(r' d="[^"]*"', '', b.decode()))
    for d, sub, fs in os.walk(root):
        sub[:] = [s for s in sub if s not in ('__pycache__', '.git')]
        for f in fs: file(os.path.relpath(os.path.join(d, f), root), open(os.path.join(d, f), 'rb').read())
    return sorted(set(out))

# ------------------------------------------------------------------ run
def scope(L, what):
    """listings meant by `what`: nothing means all of them; a set brings its three singles along"""
    if not what: return set(L)
    out = set()
    for w in what:
        hit = {n for n in L if n == w or n.startswith(w+'-')}; assert hit or w == 'texts', f'nothing is called {w}'; out |= hit
        out |= {m for n in hit if len(L[n].keys) == 3 for m in L if len(L[m].keys) == 1 and L[m].keys[0] in L[n].keys}
    return out

def run(root=ROOT, what=(), only=None, procs=4):
    """-> (contract, {clause: verdict}, summary)"""
    C = Contract(root); names = sorted(os.listdir(os.path.join(root, 'listings'))); L = {n: Listing(root, n) for n in names}; every = sorted({k for l in L.values() for k in l.keys}); single = {l.keys[0]: n for n, l in L.items() if len(l.keys) == 1}; full = not what; lists = scope(L, what); keys = {k for n in lists for k in L[n].keys}
    texts = full or 'texts' in what; near = {21, 22} if full or lists else set(); tmp = tempfile.mkdtemp(); rows = []; want = lambda *n: only is None or bool(only & set(n))
    try:
        jobs, tested, count, thumbs = [], {}, Counter(), defaultdict(dict)
        for k in every:
            src = L[single[k]] if k in single else next(l for l in L.values() if k in l.keys); d = os.path.join(tmp, k); os.makedirs(d); by = defaultdict(dict)
            for z, e in src.entries:
                m = FILE.fullmatch(e)
                if not m or m[2] != k: continue
                with zipfile.ZipFile(z) as f: b = f.read(e)
                p = os.path.join(d, os.path.basename(e)); open(p, 'wb').write(b); tested[os.path.basename(e)] = sha(b); by[f'{m[3]}x{m[4]}'][m[8]] = p; count[k] += 1; shop = os.path.join(root, 'designs', k, os.path.basename(e))
                if k in keys and want(3) and m[8] != 'png' and not (os.path.exists(shop) and sha(open(shop, 'rb').read()) == sha(b)): rows.append((3, k, (), 'فایلِ پوشهٔ designs با فایلِ خریدار یکی نیست'))
            for r, fs in by.items():
                if set(fs) < {'pdf', 'svg', 'png'}: continue
                thumbs[k][r] = fs['png']+'.thumb.png'; low = min(w for l in L.values() if k in l.keys for w, _ in l.sizes().get(r, [(C.width, 0)])); mine = only if k in keys else ({1, *near, 28, 29, 34} if only is None else only) & {1, 21, 22, 28, 29, 34}; jobs.append((-os.path.getsize(fs['svg']), (root, k, src.name, fs, low, mine))) if mine is None or mine else None
        with ProcessPoolExecutor(procs) as ex:
            facts = defaultdict(dict)
            for rs, f in ex.map(one_print, [j for _, j in sorted(jobs, key=lambda q: q[0])]): rows += rs; facts[f['key']][f['ratio']] = f
            star = lambda l: {n for k in l.keys for f in facts[k].values() for n in f.get('stars', ())}; band = lambda l: {f.get('bands') for k in l.keys for f in facts[k].values()}
            for rs in ex.map(one_listing, [(root, n, tested, thumbs, star(L[n]), band(L[n]), only) for n in sorted(lists, key=lambda n: -len(L[n].keys))]): rows += rs
            if texts: rows += ex.submit(pack, root, names, only).result()
    finally: shutil.rmtree(tmp, ignore_errors=True)
    rows = [r for r in rows+across(C, root, L, facts, keys, lists, every, count, full or texts, near) if want(r[0])]
    return C, judge(C, rows), dict(prints=len(keys), listings=len(lists), full=full, letters=sum(f['4x5'].get('letters', 0) for f in facts.values() if '4x5' in f), stars={k[:2]: sorted(f['4x5']['stars']) for k, f in facts.items() if '4x5' in f and 'stars' in f['4x5']})

def girih(f):
    """whole stars of eight points or more, and straps that keep to the directions of that star"""
    s = f['stars']; n = max(s, key=s.get) if s else 0; q = 180/n if n else 1; return n >= 8 and sum(v for d, v in f['dirs'].items() if R.turn(d, round(d/q)*q) < .1) > .9

def across(C, root, L, facts, keys, lists, every, count, whole, near):
    """measurements that need several files at once"""
    out = []; have = [k for k in every if facts.get(k)]; ok = lambda k, *f: len(facts[k]) and all(x in v for v in facts[k].values() for x in f)
    if whole and all(ok(k, 'thumb') for k in have) and have:
        T = {k: facts[k][sorted(facts[k])[-1]]['thumb'] for k in have}; twin = [k for i, k in enumerate(have) if any((np.abs(T[k]-T[j]).max(2) > 25).mean() < .1 for j in have[:i])]; out.append((1, '، '.join(twin) or 'کلِ پک', (len(have)-len(twin),), ''))
    mine = sorted(keys); both = [k for k in mine if ok(k, 'read', 'stars') and all(v['read'] and girih(v) for v in facts[k].values())]
    if mine and all(ok(k, 'read', 'stars') for k in mine): out.append((2, '، '.join(sorted(set(mine)-set(both))) or 'همه', (100*len(both)/len(mine),), ''))
    out += [(3, k, (count[k],), '') for k in mine]
    for k in mine:
        if not ok(k, 'dirs', 'stretch'): continue
        f = facts[k]; bend = max((min((R.turn(d, e) for e in f[q]['dirs']), default=90) for p in f for q in f for d, v in f[p]['dirs'].items() if v > .04), default=90); s = [v for r in f.values() for v in r['stretch']]
        if ok(k, 'parts'): A = [[(b[2]-b[0])/(b[3]-b[1]) for b in r['parts']] for r in f.values()]; s += [100*abs(x/y-1) for a in A for b in A for x, y in zip(a, b)]
        out.append((10, k, (bend, max(s, default=0)), ''))
    book = os.path.join(root, 'source', 'looked_at.json'); seen = json.loads(read(book)) if os.path.exists(book) else {}
    kufic = [k for k in mine if not C.verses(k) and ok(k, 'lettering')]
    if kufic:
        blind = seen.get('blind', {}).get('answers', {}); bare = lambda t: t.replace(' ', ''); miss = [k for k in kufic if not (a := blind.get(k[:2])) or bare(a['read']) != bare(C.words[k[:2]][0]) or not a['sure'] or a['lettering'] != facts[k]['4x5']['lettering']]; out.append((19, '، '.join(miss) or 'همه', (C.limits[19][0][1]-len(miss),), ''))
    if lists or keys:
        eyes = seen.get('eyes', {}); now = {f'{n}/{f}': sha(open(os.path.join(L[n].dir, f), 'rb').read()) for n in lists for f in L[n].pictures}
        for k in mine:
            for z, e in next(l for l in L.values() if k in l.keys).entries:
                if e.endswith('.png') and k in e: now[os.path.basename(e)] = sha(zipfile.ZipFile(z).read(e))
        new = [n for n, h in now.items() if h not in eyes.get('files', {}).values()]; part = lambda o: any(q in o['where'] for q in (*lists, *mine)); out.append((23, '، '.join(new[:3]) or 'همه', (sum(part(o) for o in eyes.get('open', [])),), f'{len(new)} فایل هنوز دیده نشده'.translate(PERSIAN) if new else ''))
    if near:
        group = defaultdict(dict)
        for k in have:
            for r, f in facts[k].items():
                for n, v in f.get('frame', {}).items(): group[r, n][k] = v
        for (r, n), v in group.items(): a = np.array(list(v.values())); out.append((21, f'{n} {r}', (100*float(np.ptp(a, axis=0).max()),), ''))
        if have and all(ok(k, 'colours') for k in have):
            tint = {k: {c: max(f['colours'].get(c, 0) for f in facts[k].values()) for c in {c for f in facts[k].values() for c in f['colours']}} for k in have}; same = C.limits[16][0][1]     # one colour, as far as the contract lets a press move it
            for k in mine: rest = R.lab([R.rgb(c) for j in have if j != k for c in tint[j]]); lone = [c for c, v in tint[k].items() if v >= .01 and R.de2000(rest, R.lab(R.rgb(c))).min() > same]; out.append((22, k+(': '+'، '.join(lone[:5]) if lone else ''), (len(lone),), ''))
    price = {n: l.price/len(l.keys) for n, l in L.items()}
    for n in lists:
        dear = [m for m, l in L.items() if len(l.keys) < len(L[n].keys) and set(l.keys) < set(L[n].keys) and price[m] <= price[n]]
        if dear: out.append((35, n, (), 'هر طرح در این بسته ارزان‌تر نیست'))
    return out

def judge(C, rows):
    test = {'≥': lambda v, l: v >= l, '≤': lambda v, l: v <= l, '<': lambda v, l: v < l, '>': lambda v, l: v > l, '=': lambda v, l: abs(v-l) < 1e-6}; out = {}
    for n, lim in C.limits.items():
        rs = [r for r in rows if r[0] == n]
        if not rs: continue
        worst, bad = [], [(p, why) for _, p, _, why in rs if why]
        for k, (op, l) in enumerate(lim):
            v = [(r[2][k], r[1]) for r in rs if len(r[2]) > k and r[2][k] is not None]; far = {'≥': lambda q: q[0], '>': lambda q: q[0], '=': lambda q: -abs(q[0]-l)}.get(op, lambda q: -q[0]); worst.append(min(v, key=far) if v else None); bad += [(p, f'{x:g} {op} {l:g}') for x, p in v if not test[op](x+(1e-9 if op == '≥' else -1e-9 if op == '≤' else 0), l)]
        out[n] = dict(worst=worst, bad=bad, ok=not bad, count=len(rs))
    return out

SEEN = os.path.join('source', 'looked_at.json')
def remember(root, what):
    """note that every print and picture of `what` was looked at, by content: a file that changes later counts as unseen"""
    path = os.path.join(root, SEEN); book = json.loads(read(path)) if os.path.exists(path) else {}; eyes = book.setdefault('eyes', {}); files = eyes.setdefault('files', {}); eyes.setdefault('open', []); L = {n: Listing(root, n) for n in os.listdir(os.path.join(root, 'listings'))}; new = {}
    for n in scope(L, what):
        for f in L[n].pictures: new[f'{n}/{f}'] = sha(open(os.path.join(L[n].dir, f), 'rb').read())
        for z, e in L[n].entries if len(L[n].keys) == 1 else ():
            if e.endswith('.png'): new[os.path.basename(e)] = sha(zipfile.ZipFile(z).read(e))
    files.update(new)
    with open(path, 'w', encoding='utf-8') as f: json.dump(book, f, ensure_ascii=False, indent=1, sort_keys=True); f.write('\n')
    return len(new)

DAMAGE = '## خرابکاریِ عمدی'
def shown(cell, worst):
    """the measured numbers, in the units of the limit beside them"""
    out = []
    for part, w in zip(cell.split(' · '), worst):
        unit = re.sub(r'^[≥≤<>=]\s*[۰-۹٫٬]+', '', part); v = w and w[0]; out.append('–' if w is None else (f'{v:.0f}' if abs(v-round(v)) < 1e-9 else f'{v:.3g}').translate(PERSIAN).replace('e-', '×۱۰⁻')+unit)
    return ' · '.join(out)

def report(root, C, out, info, seconds):
    bad = [n for n in C.limits if n in out and not out[n]['ok']]; lost = [n for n in C.limits if n not in out]; fa = lambda v: str(v).translate(PERSIAN); t = time.gmtime(); month = 'ژانویه فوریه مارس آوریل مهٔ ژوئن ژوئیهٔ اوت سپتامبر اکتبر نوامبر دسامبر'.split()[t.tm_mon-1]; path = os.path.join(root, 'CONTRACT-TEST.md'); old = read(path) if os.path.exists(path) else ''
    row = lambda n: f"| {fa(n)} | {C.rows[n][0]} | {C.rows[n][1]} | {shown(C.rows[n][1], out[n]['worst'])} |"
    text = ['# نتیجهٔ آزمونِ قرارداد', '', f"**{fa(len(out)-len(bad))} بند از {fa(len(C.limits))} قبول شد"+(f"، {fa(len(bad))} بند رد شد" if bad else '')+(f"، {fa(len(lost))} بند سنجیده نشد" if lost else '')+'.**', '',
            f"این صفحه را خودِ آزمون نوشته است ({fa(t.tm_mday)} {month} {fa(t.tm_year)}، {fa(info['prints'])} طرح و {fa(info['listings'])} آگهی). فایل‌ها از داخلِ ZIPهایی درآمده‌اند که خریدار دانلود می‌کند، و حدها از [CONTRACT.md](CONTRACT.md) خوانده شده‌اند.", '']
    if bad: text += ['## رد شد', '', '| بند | شرط | حد | اندازهٔ دیده‌شده | کجا |', '|---|---|---|---|---|', *(row(n)+' '+' ؛ '.join(dict.fromkeys(p+(f' ({w})' if re.search('[آ-ی]', w) else '') for p, w in out[n]['bad'][:4]))+(f" و {fa(len(out[n]['bad'])-4)} جای دیگر" if len(out[n]['bad']) > 4 else '')+' |' for n in bad), '']
    text += ['## همهٔ بندها', '', '«بدترین اندازه» یعنی بدترین عددی که در میانِ همهٔ طرح‌ها و آگهی‌ها دیده شد.', '', '| بند | شرط | حد | بدترین اندازه | نتیجه |', '|---|---|---|---|---|', *(row(n)+(' قبول |' if out[n]['ok'] else ' **رد** |') for n in C.limits if n in out), '',
             '## چه چیزی را این آزمون نمی‌گوید', '', '- **چاپ روی کاغذ.** رنگ و نازکیِ خط با عدد سنجیده شده، نه با کاغذ.', '- **Illustrator و Acrobat.** این‌جا نیستند. PDF با MuPDF و PDFium، SVG با MuPDF و Chromium، و PNG با Pillow و MuPDF باز شد.', '- **بارگذاری در Etsy.** حدها از راهنمای Etsy است؛ هیچ فایلی بالا نرفته.', '- **نیمهٔ اولِ بندِ ۴۱.** برای «منتشر نشده و خریده نشده» اندازهٔ ماشینی وجود ندارد. آزمون فقط می‌بیند که بیرون از `docs/shelf/` فایلی عوض نشده است.', '- **دو بندِ خودتان** (خواندنِ متنِ عربی و یک چاپِ کاغذی) در این شمارش نیست.', '']
    if DAMAGE in old: text.append(old[old.index(DAMAGE):].rstrip('\n')); text.append('')
    with open(path, 'w', encoding='utf-8') as f: f.write('\n'.join(text))

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument('what', nargs='*'); ap.add_argument('--only', help='clause numbers, such as 4,17'); ap.add_argument('--save', action='store_true', help='write CONTRACT-TEST.md (whole pack only)'); ap.add_argument('--seen', action='store_true', help='note that you have looked at every print and picture of this set'); ap.add_argument('--root', default=ROOT); a = ap.parse_args(); t = time.time()
    if a.seen: print(remember(a.root, a.what), 'files noted as seen'); return 0
    C, out, info = run(a.root, a.what, {int(v) for v in a.only.split(',')} if a.only else None); need = set(C.limits)-(set() if info['full'] else WHOLE); lost = sorted(need-set(out)) if not a.only else []
    for n, r in out.items(): print(('ok  ' if r['ok'] else 'FAIL'), f'{n:2d}', C.rows[n][1], '| worst', '; '.join(f'{w[0]:.4g} @ {w[1]}' if w else '-' for w in r['worst']), '| '+str(r['count'])+' measured', '' if r['ok'] else '| '+' ; '.join(f'{p}: {w}' for p, w in r['bad'][:6])+(f' … {len(r["bad"])} in all' if len(r['bad']) > 6 else ''))
    bad = [n for n, r in out.items() if not r['ok']]; print(f'{len(out)-len(bad)} of {len(out)} clauses passed, {len(bad)} failed {bad or ""}, not measured {lost or "none"}; {info["prints"]} prints, {info["listings"]} listings, {time.time()-t:.0f} s')
    if a.save and info['full'] and not a.only: report(a.root, C, out, info, time.time()-t)
    return int(bool(bad or lost))

if __name__ == '__main__': sys.exit(main())
