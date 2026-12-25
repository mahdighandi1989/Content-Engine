"""Does contract_test.py notice damage?  Every case breaks one thing in a throwaway copy of the pack and asks only the clause that
should object.  The same copy is measured first without the damage and has to pass, otherwise the case proves nothing.

  python contract_damage.py [clause ...] [--save]"""
import argparse, hashlib, io, json, os, re, shutil, subprocess, sys, tempfile, time, zipfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np, pikepdf, shapely
from PIL import Image, ImageDraw
import contract_test as T

ROOT = T.ROOT; ONE = '4x5'; fa = lambda v: str(v).translate(T.PERSIAN); CASES = []
def case(clause, title, *use, ratios=(ONE,), only=None, ready=None, texts=False):
    """use: the listings the copy needs; ratios: which files of each print it keeps; ready: brings the copy to a state that passes"""
    def keep(f): CASES.append(dict(clause=clause, title=title, use=use or ('04-sabr',), ratios=ratios, only=only, ready=ready, texts=texts, do=f)); return f
    return keep

class Pack:
    def __init__(s, top, use, ratios):
        s.root = os.path.join(top, 'docs', 'shelf', 'pack'); os.makedirs(os.path.join(s.root, 'source')); os.makedirs(os.path.join(s.root, 'designs')); s.use = use
        for f in os.listdir(ROOT):
            if f.endswith('.md'): shutil.copy(os.path.join(ROOT, f), s.root)
        for n in use:
            shutil.copytree(os.path.join(ROOT, 'listings', n), s.at(n))
            for z in [f for f in os.listdir(s.at(n)) if f.endswith('.zip')]: s.zip(n, lambda e, b: b if not (m := T.FILE.fullmatch(e)) or f'{m[3]}x{m[4]}' in ratios else None)
            if n[:2].isdigit(): shutil.copytree(os.path.join(ROOT, 'designs', n), os.path.join(s.root, 'designs', n))
    def at(s, *p): return os.path.join(s.root, 'listings', *p)
    def text(s, name, f):
        p = os.path.join(s.root, name); old = T.read(p); new = f(old); assert new != old, name; open(p, 'w', encoding='utf-8').write(new)
    def page(s, f, n=None): s.text(os.path.join('listings', n or s.use[0], 'listing.md'), f)
    def block(s, head, f, n=None): s.page(lambda t: re.sub(rf'(## {head}\n\n```text\n)(.*?)(\n```)', lambda m: m[1]+f(m[2])+m[3], t, count=1, flags=re.S), n)
    def zip(s, n, f, add=(), comment=b''):
        """f(name, bytes) -> bytes, or None to leave the file out"""
        for z in [q for q in os.listdir(s.at(n)) if q.endswith('.zip')]:
            p = s.at(n, z); old = zipfile.ZipFile(p); new = io.BytesIO()
            with zipfile.ZipFile(new, 'w', zipfile.ZIP_DEFLATED, compresslevel=1) as o:
                for e in old.namelist(): b = f(e, old.read(e)); o.writestr(e, b) if b is not None else None
                for e, b in add: o.writestr(e, b)
                o.comment = comment
            old.close(); open(p, 'wb').write(new.getvalue())
    def file(s, ext, f, n=None): n = n or s.use[0]; s.zip(n, lambda e, b: f(b) if e.endswith('.'+ext) else b)
    def svg(s, f, n=None): s.file('svg', lambda b: f(b.decode()).encode(), n)
    def picture(s, name, f, n=None, q=88): p = s.at(n or s.use[0], name); im = Image.open(p).convert('RGB'); im.load(); f(im).save(p, quality=q)

# ---- tools for breaking an SVG
def layer(t, name, f):
    """hand every path of the layers called `name` to f(path tag) -> path tag or ''"""
    n = [0]
    def g(m):
        def h(q): n[0] += 1; r = f(q[0], n[0]-1); return q[0] if r is None else r
        return m[1]+re.sub(r'<path [^>]*/>', h, m[2])+m[3]
    out = re.sub(rf'(<g id="{name}"[^>]*>)(.*?)(</g>)', g, t, flags=re.S); assert n[0], name; return out
def shift(tag, f):
    """move every point of a path by f(x, y)"""
    return re.sub(r' d="([^"]*)"', lambda m: ' d="'+re.sub(r'(-?[\d.]+)[ ,](-?[\d.]+)', lambda q: '%.3f %.3f' % f(float(q[1]), float(q[2])), m[1])+'"', tag)
def parts(tag): return re.findall(r'M[^M]*', re.search(r' d="([^"]*)"', tag)[1])
def sew(tag, ps): return re.sub(r' d="[^"]*"', ' d="'+''.join(ps)+'"', tag)
def box(p): v = np.array(re.findall(r'-?[\d.]+', re.sub('[A-Z]', ' ', p)), float).reshape(-1, 2); return *v.min(0), *v.max(0)
def paint(tag, c): return re.sub(r'fill="#[0-9a-f]{6}"', f'fill="{c}"', tag)
def every(t, f): return re.sub(r'<path [^>]*/>', lambda m: shift(m[0], f), t)
def pdf(b, f):
    with pikepdf.open(io.BytesIO(b)) as p: f(p); o = io.BytesIO(); p.save(o); return o.getvalue()
def png(b, f, **kw): im = Image.open(io.BytesIO(b)); info = {k: im.info[k] for k in ('dpi', 'icc_profile') if k in im.info}; o = io.BytesIO(); f(im).save(o, 'PNG', compress_level=1, **{**info, **kw}); return o.getvalue()
WORDS = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen'.split()
TWELVE = tuple(sorted(os.listdir(os.path.join(ROOT, 'designs'))))

# ---- الف
@case(1, 'یکی از دوازده طرح، رونوشتِ طرحِ دیگری شد', *TWELVE, only=())
def _(p): src = zipfile.ZipFile(p.at('05-shukr', '05-shukr.zip')); p.zip('04-sabr', lambda e, b: src.read(e.replace('04-sabr', '05-shukr')))
@case(1, 'یک طرح از آگهی‌ها حذف شد', *TWELVE, only=())
def _(p): shutil.rmtree(p.at('12-ash-sharh'))
@case(2, 'هندسهٔ گیریح از یک طرح پاک شد')
def _(p): p.svg(lambda t: re.sub(r'<g id="girih[^>]*>.*?</g>', '', t, flags=re.S))
@case(2, 'نوشتهٔ عربی از یک طرح پاک شد', '12-ash-sharh')
def _(p): p.svg(lambda t: re.sub(r'<g id="naskh[^>]*>.*?</g>', '', t, flags=re.S))
@case(3, 'یک SVG از ZIP جا ماند', ratios=('2x3', '3x4', '4x5'))
def _(p): p.zip('04-sabr', lambda e, b: None if '_3x4_' in e and e.endswith('.svg') else b)
@case(3, 'فایلِ خریدار با فایلِ پوشهٔ designs یکی نیست', ratios=('2x3', '3x4', '4x5'))
def _(p): p.svg(lambda t: t.replace('</svg>', ' </svg>'))
# ---- ب
@case(4, 'صفحهٔ PDF فقط ۰٫۲٪ پهن‌تر شد')
def _(p): p.file('pdf', lambda b: pdf(b, lambda d: d.pages[0].__setattr__('mediabox', [0, 0, float(d.pages[0].mediabox[2])*1.002, d.pages[0].mediabox[3]])))
@case(4, 'اندازهٔ SVG با نامِ فایل نمی‌خواند')
def _(p): p.svg(lambda t: t.replace('height="20in"', 'height="19.9in"'))
@case(5, 'یک عکس داخلِ PDF')
def _(p): p.file('pdf', lambda b: pdf(b, lambda d: d.pages[0].Resources.__setattr__('XObject', pikepdf.Dictionary(Im=d.make_stream(bytes(12), Type=pikepdf.Name.XObject, Subtype=pikepdf.Name.Image, Width=2, Height=2, ColorSpace=pikepdf.Name.DeviceRGB, BitsPerComponent=8)))))
@case(5, 'یک فونت داخلِ PDF')
def _(p): p.file('pdf', lambda b: pdf(b, lambda d: d.pages[0].Resources.__setattr__('Font', pikepdf.Dictionary(F1=d.make_indirect(pikepdf.Dictionary(Type=pikepdf.Name.Font, Subtype=pikepdf.Name.Type1, BaseFont=pikepdf.Name.Helvetica))))))
@case(5, 'یک عکسِ بیرونی داخلِ SVG')
def _(p): p.svg(lambda t: t.replace('</svg>', '<image href="https://example.com/a.png" width="9" height="9"/></svg>'))
@case(6, 'برچسبِ PNG به ۷۲ DPI عوض شد')
def _(p): p.file('png', lambda b: png(b, lambda i: i, dpi=(72, 72)))
@case(6, 'برچسبِ رنگِ PNG پاک شد')
def _(p): p.file('png', lambda b: png(b, lambda i: i, icc_profile=None))
@case(7, 'PNG از عکسی ۱۵۰ DPI بزرگ شد')
def _(p): p.file('png', lambda b: png(b, lambda i: (r := i.convert('RGB')).resize((r.width//2, r.height//2), Image.BOX).resize(r.size, Image.BICUBIC)))
@case(7, 'فقط یک‌چهارمِ PNG از عکسِ کوچک‌تر آمده')
def _(p):
    def f(i): r = i.convert('RGB'); a = (0, 0, r.width//2, r.height//2); q = r.crop(a); r.paste(q.resize((q.width//2, q.height//2), Image.BOX).resize(q.size, Image.BICUBIC), a); return r
    p.file('png', lambda b: png(b, f))
@case(8, 'یک اعراب فقط در SVG افتاد و در PDF و PNG ماند', '12-ash-sharh')
def _(p): p.svg(lambda t: layer(t, 'naskh', lambda q, n: sew(q, parts(q)[:-1]) if n == 0 else None))
@case(9, 'PDF نیمه‌کاره ذخیره شد')
def _(p): p.file('pdf', lambda b: b[:len(b)*2//3])
@case(9, 'PNG نیمه‌کاره ذخیره شد')
def _(p): p.file('png', lambda b: b[:len(b)*2//3])
@case(9, 'یک فرمانِ غلط داخلِ SVG')
def _(p): p.svg(lambda t: t.replace('</g>', '</gg>', 1))
@case(10, 'یک نسبت ۱٪ کشیده شد', ratios=('2x3', '4x5'))
def _(p): p.zip('04-sabr', lambda e, b: every(b.decode(), lambda x, y: (x, y*1.01)).encode() if '_4x5_' in e and e.endswith('.svg') else b)
@case(10, 'نقشِ یک نسبت فقط ۰٫۲ درجه چرخید', ratios=('2x3', '4x5'))
def _(p): c, d = np.cos(np.radians(.2)), np.sin(np.radians(.2)); p.zip('04-sabr', lambda e, b: layer(b.decode(), 'girih-straps', lambda q, n: shift(q, lambda x, y: (500+(x-500)*c-(y-600)*d, 600+(x-500)*d+(y-600)*c))).encode() if '_4x5_' in e and e.endswith('.svg') else b)
@case(11, 'طرح آن‌قدر بزرگ شد که حاشیه از یک‌چهارمِ اینچ کمتر شد')
def _(p):
    def f(i): r = i.convert('RGB'); k = round(r.width*.012); return r.crop((k, k, r.width-k, r.height-k)).resize(r.size)
    p.file('png', lambda b: png(b, f))
@case(12, 'خطِ دورِ قاب به یک‌پنجمِ ضخامتش رسید')
def _(p, k=.2):
    def f(t):
        g = []; layer(t, 'ground', lambda q, n: g.append(box(parts(q)[0]))); x0, y0, x1, y1 = g[0]          # this sheet lies on the line's own sheet: what sticks out is the line
        def h(q, n): u0, v0, u1, v1 = box(parts(q)[0]); return shift(q, lambda x, y: (x0-(x0-u0)*k if x < 500 else x1+(u1-x1)*k, y0-(y0-v0)*k if y < 500 else y1+(v1-y1)*k))
        return layer(t, 'frame-line', h)
    p.svg(f)
@case(13, 'سطرِ زیرِ طرح به ۷۰٪ کوچک شد')
def _(p): p.svg(lambda t: layer(t, 'caption-[a-z]+', lambda q, n: shift(q, lambda x, y: (500+(x-500)*.7, 1205+(y-1205)*.7))))
@case(14, 'متنِ آیه‌ها به یک‌چهارم کوچک شد', '12-ash-sharh')
def _(p): p.svg(lambda t: layer(t, 'naskh[0-9-]*', lambda q, n: shift(q, lambda x, y: (500+(x-500)*.25, 500+(y-500)*.25))))
@case(15, 'سطرِ زیرِ طرح خاکستریِ روشن شد')
def _(p): p.svg(lambda t: layer(t, 'caption-[a-z]+', lambda q, n: paint(q, '#9aa0a6')))
@case(15, 'رنگِ حروفِ کوفی به زمینه نزدیک شد')
def _(p): p.svg(lambda t: layer(t, 'kufic', lambda q, n: paint(q, '#5b77a3')))
@case(16, 'یک کاشی به سبزِ نئونی رفت که چاپخانه نمی‌سازد')
def _(p): p.svg(lambda t: layer(t, 'girih-faces', lambda q, n: paint(q, '#00ff40') if n == 0 else None))
# ---- پ
@case(17, 'یک اعراب افتاد', '12-ash-sharh')
def _(p): p.svg(lambda t: layer(t, 'naskh', lambda q, n: sew(q, parts(q)[:-1]) if n == 0 else None))
def drop(tag, down):
    """the smallest stroke of a word, lowered: a vowel above becomes a vowel below"""
    ps = parts(tag); b = [box(q) for q in ps]; i = min(range(len(ps)), key=lambda k: (b[k][2]-b[k][0])*(b[k][3]-b[k][1])); ps[i] = parts(shift(f'<path d="{ps[i]}"/>', lambda x, y: (x, y+down)))[0]; return sew(tag, ps)
@case(17, 'یک اعراب از بالای حرف به پایینش رفت', '12-ash-sharh')
def _(p): p.svg(lambda t: layer(t, 'naskh', lambda q, n: drop(q, 45) if n == 0 else None))
def swap(t, name, i, j):
    """two drawn words change places"""
    b = {}; layer(t, name, lambda q, n: b.__setitem__(n, box(''.join(parts(q)))) if n in (i, j) else None); d = {i: b[j][2]-b[i][2], j: b[i][0]-b[j][0]}; return layer(t, name, lambda q, n: shift(q, lambda x, y: (x+d[n], y)) if n in d else None)
@case(17, 'دو واژهٔ آیه جابه‌جا شد', '12-ash-sharh')
def _(p): p.svg(lambda t: swap(t, 'naskh', 1, 2))
@case(17, 'یک واژهٔ آیه حذف شد', '12-ash-sharh')
def _(p): p.svg(lambda t: layer(t, 'naskh', lambda q, n: '' if n == 1 else None))
@case(18, 'نقطهٔ «ب» در صبر پاک شد')
def _(p): p.svg(lambda t: re.sub(r'<g id="kufic-dots[^>]*>.*?</g>', '', t, flags=re.S))
@case(18, 'نقطهٔ «ب» به بالای حرف رفت')
def _(p): p.svg(lambda t: layer(t, 'kufic-dots', lambda q, n: shift(q, lambda x, y: (x, y-330))))
def ring(rs): return ''.join('M'+'L'.join('%.3f %.3f' % (x, y) for x, y in r)+'Z' for r in rs)
@case(18, 'یک اتصالِ حروف بریده شد')
def _(p):
    def f(q, n):
        g = T.R.region(T.R.rings(re.search(r' d="([^"]*)"', q)[1]), 'evenodd'); x0, y0, x1, y1 = g.bounds; at = np.linspace(x0, x1, 200)[40:-40]; x = at[np.argmin([shapely.intersection(g, shapely.linestrings([[v, y0-1], [v, y1+1]])).length for v in at])]; h = shapely.difference(g, shapely.box(x-8, y0-1, x+8, y1+1))      # where the strap is thinnest
        return sew(q, [ring([list(r.coords)[:-1] for k in shapely.get_parts(h) for r in (k.exterior, *k.interiors)])])
    p.svg(lambda t: layer(t, 'kufic', f))
@case(18, 'حلقهٔ «ص» پر شد')
def _(p):
    def f(q, n): g = T.R.region(T.R.rings(re.search(r' d="([^"]*)"', q)[1]), 'evenodd'); return sew(q, [ring([list(k.exterior.coords)[:-1] for k in shapely.get_parts(g)])])
    p.svg(lambda t: layer(t, 'kufic', f))
def record(p):
    """a record in which every Kufic print of the copy was read right and every file was seen"""
    T.remember(p.root, ()); C = T.Contract(p.root); path = os.path.join(p.root, T.SEEN); d = json.loads(T.read(path)); d['blind'] = dict(answers={}); L = T.Listing(p.root, p.use[0])
    with tempfile.TemporaryDirectory() as t:
        fs = {}
        for z, e in L.entries: q = os.path.join(t, os.path.basename(e)); open(q, 'wb').write(zipfile.ZipFile(z).read(e)); fs[e.rsplit('.', 1)[1]] = q
        h = T.one_print((p.root, L.keys[0], L.name, fs, 4, {18}))[1]['lettering']
    d['blind']['answers'][L.keys[0][:2]] = dict(read=C.words[L.keys[0][:2]][0], sure=True, lettering=h); json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False)
def book(p, f): path = os.path.join(p.root, T.SEEN); d = json.loads(T.read(path)); f(d); json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False)
@case(19, 'خوانندهٔ بی‌خبر واژهٔ دیگری خوانده', ready=record)
def _(p): book(p, lambda d: d['blind']['answers']['04'].update(read='ضبر'))
@case(19, 'حروف پس از خوانده‌شدن عوض شد', ready=record)
def _(p): p.svg(lambda t: layer(t, 'kufic', lambda q, n: shift(q, lambda x, y: (x+1, y))))
@case(20, 'دو حرفِ «PATIENCE» جابه‌جا شد')
def _(p):
    def f(q, n): ps = parts(q); a, b = box(ps[3]), box(ps[4]); ps[3], ps[4] = (parts(shift(f'<path d="{v}"/>', lambda x, y, k=k: (x+k, y)))[0] for v, k in ((ps[3], b[0]-a[0]), (ps[4], a[0]-b[0]))); return sew(q, ps)
    p.svg(lambda t: layer(t, 'caption-meaning', f))
@case(20, 'یک حرف از ترجمهٔ آیه افتاد', '12-ash-sharh')
def _(p): p.svg(lambda t: layer(t, 'translation', lambda q, n: sew(q, parts(q)[:-1]) if n == 0 else None))
# ---- ت
@case(21, 'سطرِ زیرِ یک طرح ۰٫۳٪ پایین رفت', '04-sabr', '05-shukr')
def _(p): p.svg(lambda t: layer(t, 'caption-[a-z]+', lambda q, n: shift(q, lambda x, y: (x, y+3))))
@case(21, 'قابِ یک طرح کمی کوچک شد', '04-sabr', '05-shukr')
def _(p): p.svg(lambda t: layer(t, 'frame-outer', lambda q, n: shift(q, lambda x, y: (500+(x-500)*.996, y))))
def recolour(c, *box_):
    def f(i): r = i.convert('RGB'); w, h = r.size; ImageDraw.Draw(r).rectangle((round(w*.4), round(h*.4), round(w*.52), round(h*.52)), fill=c); return r
    return f
@case(22, 'رنگی آمد که در هیچ طرحِ دیگری نیست', '04-sabr', '06-tawakkul', '07-bismillah', '10-ayat-al-kursi', only=('04',))
def _(p): p.file('png', lambda b: png(b, recolour('#d01080')))
@case(23, 'عکسی پس از دیده‌شدن عوض شد', ready=record)
def _(p): p.picture('1-framed.jpg', lambda i: i.point(lambda v: min(255, v+2)))
@case(23, 'ایرادی که با چشم پیدا شده هنوز باز است', ready=record)
def _(p): book(p, lambda d: d['eyes']['open'].append(dict(where='04-sabr/1-framed.jpg', what='test')))
# ---- ث
@case(24, 'عنوان ۱۴۱ نویسه شد')
def _(p): p.block('عنوان', lambda t: t+'x'*(141-len(t)))
@case(24, 'عنوان ۱۵ واژه شد')
def _(p): p.block('عنوان', lambda t: ' '.join((t.split()+['a']*15)[:15]))
@case(25, 'برچسبِ چهاردهم')
def _(p): p.block('برچسب‌ها', lambda t: t+', one more')
@case(25, 'برچسبِ ۲۱ نویسه‌ای')
def _(p): p.block('برچسب‌ها', lambda t: ', '.join(t.split(', ')[:-1]+['x'*21]))
@case(25, 'برچسبِ تکراری')
def _(p): p.block('برچسب‌ها', lambda t: ', '.join(t.split(', ')[:-1]+[t.split(', ')[0]]))
@case(26, 'بخشِ افشای هوش مصنوعی پاک شد')
def _(p): p.block('توضیح', lambda t: '\n\n'.join(s for s in t.split('\n\n') if 'use of AI' not in s))
@case(26, 'جملهٔ افشا مبهم شد')
def _(p): p.block('توضیح', lambda t: t.replace('created with the use of AI', 'made with digital tools'))
def large(p):
    for n in p.use:
        for f in [f for f in os.listdir(p.at(n)) if f.endswith('.jpg')]: p.picture(f, lambda i: i if min(i.size) >= 2000 else i.resize((2700, 2025)), n)
@case(27, 'یک عکس ۱۹۰۰ پیکسل شد', ready=large)
def _(p): p.picture('3-ratios.jpg', lambda i: i.resize((2533, 1900)))
@case(27, 'فقط ۴ عکس ماند', ready=large)
def _(p): f = sorted(q for q in os.listdir(p.at('04-sabr')) if q.endswith('.jpg'))[-1]; os.remove(p.at('04-sabr', f)); p.page(lambda t: re.sub(rf'^\| [۰-۹]+ \| `{f}`.*\n', '', t, flags=re.M))
@case(27, 'یک عکس از ۱ مگابایت گذشت', ready=large)
def _(p): p.picture('3-ratios.jpg', lambda i: Image.fromarray(np.clip(np.asarray(i, np.int16)+np.random.default_rng(1).integers(-40, 40, (i.height, i.width, 3)), 0, 255).astype(np.uint8)), q=90)
@case(28, 'تابلو در عکسِ اول به لبه رفت و مربع آن را می‌بُرد')
def _(p):
    def f(i): r = Image.new('RGB', i.size, i.getpixel((5, 5))); r.paste(i, (-round(i.width*.17), 0)); return r
    p.picture('1-framed.jpg', f)
@case(29, 'هیچ عکسی طرحی را که فروخته می‌شود نشان نمی‌دهد', '04-sabr', '05-shukr', only=('04',))
def _(p): [shutil.copy(p.at('05-shukr', f), p.at('04-sabr', f)) for f in os.listdir(p.at('04-sabr')) if f.endswith('.jpg')]
@case(30, 'متنِ جایگزین ۲۵۱ نویسه شد')
def _(p): p.page(lambda t: re.sub(r'(\| [۰-۹]+ \| `1-framed\.jpg` \| )(.+?)( \|)', lambda m: m[1]+(m[2]+' x'*200)[:251].rstrip()+('x' if (m[2]+' x'*200)[250] == ' ' else '')+m[3], t))
@case(30, 'عکسی بی متنِ جایگزین ماند')
def _(p): p.page(lambda t: re.sub(r'^\| [۰-۹]+ \| `3-ratios\.jpg`.*\n', '', t, flags=re.M))
@case(31, 'حجمِ ZIP از ۲۰ مگابایت گذشت')
def _(p): p.zip('04-sabr', lambda e, b: b, add=[('pad.bin', np.random.default_rng(1).bytes(21_000_000))])
@case(31, 'نامِ ZIP ۷۱ نویسه شد')
def _(p): new = 'a'*67+'.zip'; os.rename(p.at('04-sabr', '04-sabr.zip'), p.at('04-sabr', new)); p.page(lambda t: t.replace('04-sabr.zip', new))
@case(32, 'یک راهنما داخلِ ZIP')
def _(p): p.zip('04-sabr', lambda e, b: b, add=[('README.txt', b'How to print')])
@case(32, 'PDFِ سه‌تایی همان PDFِ آزموده نیست', 'set-2-sabr-shukr-tawakkul', '04-sabr', '05-shukr', '06-tawakkul', only=('set-2-sabr-shukr-tawakkul',))
def _(p): p.zip('set-2-sabr-shukr-tawakkul', lambda e, b: b+b'\n' if e.endswith('.pdf') and '04-' in e else b)
@case(33, 'واژهٔ template در برچسب')
def _(p): p.block('برچسب‌ها', lambda t: ', '.join(t.split(', ')[:-1]+['wall art template']))
@case(33, 'واژهٔ hand-drawn در توضیح')
def _(p): p.block('توضیح', lambda t: t.replace('Printable', 'Hand-drawn printable', 1))
@case(34, 'توضیح می‌گوید ۱۰ فایل', ratios=('2x3', '3x4', '4x5'))
def _(p): p.block('توضیح', lambda t: t.replace('9 files', '10 files'))
@case(34, 'توضیح می‌گوید ۶۰۰ DPI', ratios=('2x3', '3x4', '4x5'))
def _(p): p.block('توضیح', lambda t: t.replace('300 dpi', '600 dpi'))
@case(34, 'توضیح می‌گوید ستارهٔ دوازده‌پر', ratios=('2x3', '3x4', '4x5'))
def _(p): p.block('توضیح', lambda t: t.replace('ight-pointed', 'x-pointed').replace('Ex-', 'Twelve-').replace('ex-', 'twelve-'))
@case(34, 'اندازه‌ای با نسبتِ دیگر در توضیح', ratios=('2x3', '3x4', '4x5'))
def _(p): p.block('توضیح', lambda t: t.replace('8×12', '8×10', 1))
@case(35, 'قیمتِ تکی ۳٫۵ دلار شد')
def _(p): [p.text(f, lambda t: t.replace('6.50 USD', '3.50 USD').replace('$6.50', '$3.50')) for f in ('listings/04-sabr/listing.md', 'LISTING.md')]
@case(35, 'سه‌تایی از سه تکی گران‌تر شد', 'set-2-sabr-shukr-tawakkul', '04-sabr', '05-shukr', '06-tawakkul', only=('set-2-sabr-shukr-tawakkul',))
def _(p): [p.text(f, lambda t: t.replace('11.00 USD', '21.00 USD').replace('$11.00', '$21.00')) for f in ('listings/set-2-sabr-shukr-tawakkul/listing.md', 'LISTING.md')]
# ---- ج
@case(36, 'پاسخِ بازگشتِ وجه پاک شد', texts=True)
def _(p): p.text('BUYER-REPLIES.md', lambda t: re.sub(r'### پولم را پس.*?(?=^##|\Z)', '', t, flags=re.S | re.M))
def ten(p):
    """ten listings with every field filled in, whatever state the real file is in"""
    p.text('MARKET.md', lambda t: re.sub(r'^#### [۰-۹]+\. .*?(?=^### )', '', t, flags=re.S | re.M)+'\n### خلأ\n\n'+''.join(f'#### {fa(k)}. Shop\n- **پیوند:** https://www.etsy.com/listing/{k}\n'+''.join(f'- **{q}:** x\n' for q in T.FIELDS)+'\n' for k in range(1, 11)))
@case(37, 'رنگِ یکی از ده آگهی نامعلوم شد', texts=True, ready=ten)
def _(p): p.text('MARKET.md', lambda t: t.replace('**رنگ:** x', '**رنگ:** نامعلوم', 1))
@case(38, 'رأیِ بازارِ یک نوع «ضعیف» شد و آگهی‌اش ماند', texts=True)
def _(p): p.text('MARKET.md', lambda t: re.sub(r'^(\| تک‌واژه.*\*\*)قوی(\*\* \|)$', r'\1ضعیف\2', t, flags=re.M))
@case(39, 'عنوانِ یک آگهیِ دیگر کپی شد', texts=True)
def _(p): q = max(re.findall(r'«([A-Za-z][^«»]{60,139})»', T.read(p.root, 'MARKET.md')), key=len); p.block('عنوان', lambda t: q.replace('Digital', 'Print'))
def clean(p):
    for f in os.listdir(p.root):
        if f.endswith('.md') and '/tmp' in T.read(p.root, f): p.text(f, lambda t: t.replace('/tmp', 'out'))
@case(40, 'یک ایمیل در متن', texts=True, ready=clean)
def _(p): p.text('LISTING.md', lambda t: t+'\n'+'@'.join(('someone', 'example.com'))+'\n')
@case(40, 'مسیرِ کامپیوتر در مشخصاتِ PDF', texts=True, ready=clean)
def _(p): p.file('pdf', lambda b: pdf(b, lambda d: d.docinfo.__setitem__('/Subject', '/'.join(('', 'home', 'someone', 'art')))))
@case(40, 'نام در مشخصاتِ عکس', texts=True, ready=clean)
def _(p): e = Image.Exif(); e[0x013b] = '\\'.join(('C:', 'Users', 'someone')); q = p.at('04-sabr', '1-framed.jpg'); im = Image.open(q); im.load(); im.save(q, exif=e)
@case(41, 'فایلی بیرون از قفسه عوض شد', texts=True)
def _(p): open(os.path.join(p.root, '..', '..', '..', 'engine.gs'), 'w').write('x')
# ---- the contract itself is what decides
@case(12, 'خودِ حد در قرارداد سخت‌تر شد: ۰٫۴ به ۲')
def _(p): p.text('CONTRACT.md', lambda t: t.replace('≥ ۰٫۴ پوینت', '≥ ۲ پوینت'))
@case(17, 'یک حرف در پیوستِ قرارداد عوض شد', '12-ash-sharh')
def _(p): p.text('CONTRACT.md', lambda t: re.sub(r'(94:6 \| )إ', r'\1أ', t))
@case(20, 'یک واژهٔ ترجمه در پیوست عوض شد', '12-ash-sharh')
def _(p): p.text('CONTRACT.md', lambda t: t.replace('94:6 | Lo! with', '94:6 | Lo! after'))

def measure(p, c):
    what = c['only'] if c['only'] is not None else ('texts',) if c['texts'] else tuple(p.use[:1])
    return T.run(p.root, what, {c['clause']}, procs=1)[1].get(c['clause'])

def prove(n):
    c = CASES[n]; t = time.time()
    with tempfile.TemporaryDirectory() as top:
        try:
            p = Pack(top, c['use'], c['ratios'])
            if c['clause'] == 41:
                for a in (['init', '-q'], ['add', '-A'], ['-c', 'user.name=t', '-c', 'user.email=t', 'commit', '-qm', 'x'], ['update-ref', 'refs/remotes/origin/main', 'HEAD']): subprocess.run(['git', '-C', top, *a], check=True, capture_output=True)
            if c['ready']: c['ready'](p)
            before = measure(p, c); c['do'](p); after = measure(p, c); why = after['bad'][:1] if after else None
            return n, bool(before and before['ok']), bool(after and not after['ok']), why, before['bad'][:2] if before else 'not measured', time.time()-t
        except Exception as e: return n, False, False, None, f'{type(e).__name__}: {e}', time.time()-t

def prints_of(root): return {os.path.relpath(os.path.join(d, f), root): hashlib.sha256(open(os.path.join(d, f), 'rb').read()).hexdigest() for d, _, fs in os.walk(root) if '__pycache__' not in d for f in fs}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('clause', nargs='*', type=int); ap.add_argument('--save', action='store_true'); a = ap.parse_args(); t = time.time(); todo = [n for n, c in enumerate(CASES) if not a.clause or c['clause'] in a.clause]; before = prints_of(ROOT)
    with ProcessPoolExecutor(4) as ex: R = sorted(ex.map(prove, sorted(todo, key=lambda n: -len(CASES[n]['use']))))
    for n, good, caught, why, was, sec in R: print('caught' if good and caught else 'MISSED' if good else 'NO CONTROL', f"{CASES[n]['clause']:3d}", CASES[n]['title'], '|', why if good and caught else (why, was), f'| {sec:.1f} s')
    ok = [n for n, g, c, *_ in R if g and c]; same = prints_of(ROOT) == before; print(f'{len(ok)} of {len(R)} caught, {len({CASES[n]["clause"] for n in ok})} clauses; the pack itself is {"untouched" if same else "CHANGED"}; {time.time()-t:.0f} s')
    if a.save and not a.clause:
        path = os.path.join(ROOT, 'CONTRACT-TEST.md'); old = T.read(path).split(T.DAMAGE)[0].rstrip('\n'); rows = [f"| {fa(CASES[n]['clause'])} | {CASES[n]['title']} | {'گرفت' if g and c else '**نگرفت**' if g else '**اجرا نشد**'} |" for n, g, c, *_ in R]
        open(path, 'w', encoding='utf-8').write('\n'.join([old, '', T.DAMAGE, '', f'آزمونی که هیچ‌وقت رد نکند چیزی را ثابت نمی‌کند. پس {fa(len(R))} بار یک چیز را در رونوشتی از پک عمداً خراب کردم و فقط همان بند را اجرا کردم. آزمون **{fa(len(ok))} تا از {fa(len(R))}** را گرفت، و هر بار همان رونوشت پیش از خرابی قبول شده بود.', '', '| بند | خرابکاری | آزمون |', '|---|---|---|', *rows, '']))
    return int(len(ok) < len(R) or not same)

if __name__ == '__main__': sys.exit(main())
