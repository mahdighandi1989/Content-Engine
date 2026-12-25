#!/usr/bin/env python3
"""سنجش پک با باز کردن خود فایل‌ها.

    python3 tools/check.py

هر خط یک ردیف features.json است: نتیجه و شاهدش. ردیف‌هایی که فقط با دیدن، خواندن یا اجرای واقعی سنجیده می‌شوند
(S02، S19، S21 و بخش «دیدن» بقیه) اینجا نیستند و در SELFCHECK.md آمده‌اند.
"""
import csv, json, re, subprocess, sys, tempfile, unicodedata, urllib.parse
from pathlib import Path

HERE = Path(__file__).resolve().parent; PACK = HERE.parent; ROOT = PACK.parents[2]
sys.path.insert(0, str(HERE)); sys.dont_write_bytecode = True
import content as C
from pack import probe

OFFER = json.loads((PACK / "offer.json").read_text(encoding="utf-8"))
FA, EN = "۰۱۲۳۴۵۶۷۸۹", "0123456789"
fa = lambda n: str(n).translate(str.maketrans(EN, FA))
toman = lambda n: fa(f"{n:,}".replace(",", "٬"))
read = lambda p: (PACK / p).read_text(encoding="utf-8")
sh = lambda *a: subprocess.run(a, capture_output=True, text=True, cwd=ROOT)
KAR = {"content": "karlancer/1-shop-content.md", "reels": "karlancer/2-ai-reels.md"}
KHA = {"content": "khamsat/1-shop-content.md", "reels": "khamsat/2-ai-reels.md"}
OUT = []


def row(i, bad, ok):
    OUT.append((i, not bad, "؛ ".join(bad) if bad else ok))


def boxes(p):
    """سرفصل → متن جعبه‌های کپی زیر آن"""
    d, h = {}, ""
    for x in re.finditer(r"^## ([^\n]+)$|```text\n(.*?)\n```", read(p), re.M | re.S):
        if x.group(1): h = x.group(1).strip(); d.setdefault(h, [])
        else: d.setdefault(h, []).append(x.group(2))
    return d


def words_in(f):
    """متن قابل جستجوی هر فایل"""
    if f.suffix == ".pdf": return unicodedata.normalize("NFKC", sh("pdftotext", str(f), "-").stdout)
    if f.suffix == ".xlsx":
        from openpyxl import load_workbook
        return "\n".join(str(c) for ws in load_workbook(f) for r in ws.iter_rows(values_only=True) for c in r if c is not None)
    return f.read_text(encoding="utf-8-sig") if f.suffix in (".md", ".csv", ".json", ".srt", ".txt", ".py", ".js", ".css", ".sh", ".html") else ""


def s01():
    t, bad = read("evidence.md"), []
    if "۲۵ دسامبر ۲۰۲۶" not in t: bad.append("تاریخ دیدن نیست")
    n = 0
    for sec in re.findall(r"^## [^\n]*آنچه خودم دیدم$(.*?)(?=^## )", t, re.M | re.S):
        for r in re.findall(r"^\|(?! چه کاری|---)(.+)\|$", sec, re.M):
            n += 1
            if "](http" not in r: bad.append("ردیف بی لینک: " + r[:40])
    rules = re.search(r"## قانون‌های خمسات.*?$(.*?)^## ", t, re.M | re.S).group(1)
    for r in re.findall(r"^\d\. (.+)$", rules, re.M):
        if "](http" not in r and "نتیجه" not in r: bad.append("قانون بی لینک: " + r[:40])
    urls = re.findall(r"\]\((https?://[^)]+)\)", t)
    for u in urls:
        try: urllib.parse.unquote(u, errors="strict")
        except UnicodeDecodeError: bad.append("لینک بریده: " + u[-40:])
    if "که از تحقیق خودت آمده و من ندیده‌ام" not in t: bad.append("عددهای تحقیق صاحب برنامه جدا نیست")
    row("S01", bad, f"{n} ردیف قیمت و همهٔ قانون‌ها لینک دارند؛ {len(set(urls))} لینک، هیچ‌کدام بریده نیست")


CONTACT = r"https?://\S+|www\.\S+|\S*@\S*|\b[\w-]+\.(?:com|ir|me|net|org|io|shop|link)\b\S*|\+?\d(?:[ -]?\d){7,}|تلگرام|واتساپ|ایتا|روبیکا|واتس ?اب|ت[يل]+[يغج]+رام"      # هیچ راه تماسی در آگهی و پیام نباید باشد


def s03_06():
    need = ["عنوان", "دسته", "بودجهٔ پایه", "توضیح", "تحویلی‌ها", "چیزهایی که کارفرما باید بدهد", "افزودنی‌ها", "پرسش‌های پرتکرار"]
    b3, b4, b5, b6, faqs = [], [], [], [], []
    for svc, p in KAR.items():
        o, B = OFFER["karlancer"][svc], boxes(p)
        b3 += [f"{p}: «{h}» جعبه ندارد" for h in need if not B.get(h)]
        d, add, first = "\n".join(B["توضیح"]), "\n".join(B["افزودنی‌ها"]), B["بودجهٔ پایه"][0]
        for t in o["tiers"]:
            m = re.search(rf"^{t['name']}، ([۰-۹٬]+) تومان\n(.+)$", d, re.M)
            if not m: b4.append(f"{p}: بستهٔ {t['name']} نیست"); continue
            if m.group(1) != toman(t["price"]): b4.append(f"{p}: قیمت {t['name']} {m.group(1)}")
            gets = "".join(f"{fa(v)} {k}" for k, v in t["gets"].items())
            line = m.group(2).replace("کپشن اینستاگرام", "کپشن")
            if "".join(re.findall(r"[۰-۹]+ (?:محصول|متن دسته|کپشن|راهنمای خرید|ریلز)", line.replace("متن ", "").replace(" دسته", " متن دسته"))) != gets: b4.append(f"{p}: تحویلی {t['name']}: {line}")
            if f"تحویل {fa(t['days'])} روزه" not in line or f"{fa(t['revisions'])} دور اصلاح" not in line: b4.append(f"{p}: روز یا اصلاح {t['name']}")
        base = o["tiers"][0]
        if toman(base["price"]) not in first or f"{fa(base['days'])} روزه" not in first: b4.append(f"{p}: بودجهٔ پایه")
        for t in o["tiers"][1:]:
            if f"ارتقا به بستهٔ {t['name']}: {toman(t['price'] - base['price'])} تومان، {fa(t['days'] - base['days'])} روز بیشتر" not in add: b4.append(f"{p}: ارتقا به {t['name']}")
        for a in o["addons"]:
            x = f"{fa(a['percent'])} درصد" if "percent" in a else f"{toman(a['price'])} تومان"
            if not any(l.startswith(a["name"]) and x in l for l in add.split("\n")): b4.append(f"{p}: افزودنی «{a['name']}»")
        q = [x for x in "\n".join(B["پرسش‌های پرتکرار"]).split("\n\n") if len(x.split("\n")) >= 2]; faqs.append(len(q))
        if len(q) < 8: b5.append(f"{p}: {len(q)} پرسش")
        for h, L in B.items():
            for x in L:
                w = re.findall(r"\S*[يك]\S*|از همه جا|درس‌نامه|" + CONTACT, x)
                w += [k for k in ("بی‌نظیر", "بهترین", "تضمینی", "صددرصد", "سال سابقه", "سال تجربه", "مشتری راضی", "پروژهٔ موفق", "حرفه‌ای‌ترین", "رتبهٔ یک") if k in x]
                if w: b6.append(f"{p} «{h}»: {w[:3]}")
        if "هوش مصنوعی" not in d: b6.append(f"{p}: کمک هوش مصنوعی گفته نشده")
    row("S03", b3, "هر دو فایل برای هر ۸ خانهٔ فرم جعبه دارند")
    row("S04", b4, "نام، شمار، قیمت، روز و اصلاح سه بسته، بودجهٔ پایه، ارتقاها و افزودنی‌ها در هر دو آگهی همان offer.json است")
    row("S05", b5, " و ".join(map(str, faqs)) + " پرسش")
    row("S06", b6, "نویسهٔ عربی، راه تماس، نام برنامه‌ها و واژهٔ اغراق در هیچ جعبه‌ای نیست؛ کمک هوش مصنوعی در توضیح هر دو هست")


def labelled(f):
    return bool(re.search("نمونه|نمونۀ|نموذج|نماذج", words_in(f)))


def s07():
    bad, n = [], []
    for svc, (p, b) in {"content": (KAR["content"], "banner-shop-content"), "reels": (KAR["reels"], "banner-ai-reels")}.items():
        if probe(PACK / f"images/{b}.png")[:2] != (320, 200): bad.append(b + " ۳۲۰×۲۰۰ نیست")
        L = re.findall(r"^\d\. \[.+?\]\((.+?)\)", read(p).split("## بنر")[1], re.M); n.append(len(L))
        if not 3 <= len(L) <= 5: bad.append(f"{p}: {len(L)} فایل")
        for x in L:
            f = (PACK / p).parent / x
            if not f.exists(): bad.append(x + " نیست")
            elif f.suffix in (".pdf", ".xlsx") and not labelled(f): bad.append(x + " برچسب ندارد")
    row("S07", bad, f"هر دو بنر ۳۲۰×۲۰۰؛ {n[0]} و {n[1]} فایل نمونه‌کار، همه هستند و PDF و اکسل برچسب دارند (برچسب تصویر و ویدئو با چشم)")


def s08_10():
    need = ["عنوان", "وصف الخدمة", "ما أحتاجه من المشتري", "الكلمات المفتاحية", "الترقيات", "أسئلة شائعة"]
    b8, b9, b10, sums = [], [], [], []
    for svc, p in KHA.items():
        t, B, o = read(p), boxes(p), OFFER["khamsat"][svc]
        q = t.split("## عنوان")[0]
        if "**هنوز آمادهٔ ثبت نیست.**" not in q.split("\n## ")[0] or "](../evidence.md)" not in q: b8.append(f"{p}: هشدار بالای فایل نیست")
        if not B.get("پرسش از پشتیبانی") or "الذكاء الاصطناعي" not in B["پرسش از پشتیبانی"][0]: b8.append(f"{p}: پرسش عربی نیست")
        up = o["upgrades"]; tot = o["base"]["price"] + sum(u["price"] for u in up); sums.append(tot - o["base"]["price"])
        if o["base"]["price"] != 5 or len(up) > 5 or max(u["price"] for u in up) > 100 or tot > 255: b9.append(f"{svc}: از سقف فروشنده بیرون است")
        m = o["monthly"]; same = [u for u in up if any(v in m["from"] or u["price"] in (50, 100) for v in u["gets"].values())]
        if m["price"] != 150 or sum(u["price"] for u in up if u["price"] in (50, 100)) != 150: b9.append(f"{svc}: ماهانه جمع دو ترقیه نیست")
        if "مقابل 5 دولارات" not in B["وصف الخدمة"][0]: b9.append(f"{p}: پایهٔ ۵ دلار در وصف نیست")
        lines = B["الترقيات"][0].split("\n")
        if len(lines) != len(up): b9.append(f"{p}: {len(lines)} ترقیه، offer.json {len(up)}")
        for l, u in zip(lines, up):
            if not re.search(rf"· {u['price']} (?:دولارًا|دولار|دولارات)\b", l): b9.append(f"{p}: قیمت «{l}»")
            c = [v for k, v in u["gets"].items() if k in ("منتجات", "منشورات", "ريلز")]
            if c and not re.search(rf"^{c[0]}\b", l): b9.append(f"{p}: شمار «{l}»")
            days = {0: "", 1: "يوم إضافي", 2: "يومان إضافيان"}.get(u["days"], str(u["days"]) + " ")
            if days and days not in l: b9.append(f"{p}: روز «{l}»")
        b10 += [f"{p}: «{h}» جعبه ندارد" for h in need if not B.get(h)]
        for h, L in B.items():
            for x in L:
                w = re.findall(r"\S*[یکگچپژۀ۰-۹]\S*|" + CONTACT, x)
                if w: b10.append(f"{p} «{h}»: {w[:3]}")
        if "الذكاء الاصطناعي" not in B["وصف الخدمة"][0]: b10.append(f"{p}: کمک هوش مصنوعی گفته نشده")
    row("S08", b8, "هشدار، لینک شاهد و پرسش عربی بالای هر دو فایل است و هر دو «هنوز آمادهٔ ثبت نیست»اند")
    row("S09", b9, f"پایه ۵ دلار؛ ۵ ترقیه، جمع {sums[0]} و {sums[1]} دلار؛ ماهانه ۱۵۰ = ۵۰ + ۱۰۰؛ خط‌های آگهی همان offer.json")
    row("S10", b10, "هر ۶ خانه در هر دو فایل جعبه دارد؛ نویسه و رقم فارسی، لینک و راه تماس در هیچ‌کدام نیست")


def s11():
    bad = []
    for n in ("content", "reels"):
        w, h, *_ = probe(PACK / f"images/khamsat-{n}-cover.jpg")
        if w < 1700 or h < 970: bad.append(f"کاور {n} {w}×{h}")
        g = [probe(f)[:2] for f in sorted((PACK / "images").glob(f"{n}-ar-*"))]
        if len(g) < 4 or any(w < 800 or h < 460 for w, h in g): bad.append(f"گالری {n}: {g}")
    v = [probe(f) for f in sorted((PACK / "samples/3-ai-reel/ar").glob("*/reel-16x9.mp4"))]
    if len(v) < 3 or any(x[0] <= x[1] or not x[3] for x in v): bad.append(f"ویدئوی افقی: {v}")
    row("S11", bad, f"دو کاور ≥ ۱۷۰۰×۹۷۰، دو گالری چهارتایی ≥ ۸۰۰×۴۶۰، {len(v)} ویدئوی افقی با صدا")


def s12_14():
    bad = []
    for l in ("fa", "ar"):
        d = PACK / f"samples/1-product-descriptions/{l}"; o = json.loads((d / "order.json").read_text(encoding="utf-8")); o["dir"] = d
        import contextlib, io
        with contextlib.redirect_stdout(io.StringIO()): bad += [f"{l}: {x}" for x in C.check(o)]
        if len(o["products"]) != 3 or len(o.get("facts_table") or []) < 4: bad.append(f"{l}: شمار محصول یا جدول سرچشمه")
    row("S12", bad, "سه محصول در هر زبان، همهٔ شرط‌های content.py برقرار، جدول سرچشمهٔ عددها هست")
    bad, src = [], {x["k"]: x for x in json.loads(read("samples/2-shop-content/engine-posts.json"))}
    for l, w in (("fa", "فرضی"), ("ar", "افتراضي")):
        o = json.loads(read(f"samples/2-shop-content/{l}/order.json"))
        with contextlib.redirect_stdout(io.StringIO()): bad += [f"{l}: {x}" for x in C.check(o)]
        if w not in o["note"]: bad.append(f"{l}: فرضی بودن فروشگاه گفته نشده")
        if l == "fa":
            for e in o["engine"]:
                if src[e["k"]]["caption"] not in e["text"] or src[e["k"]]["cover"] not in e["text"] or src[e["k"]]["hook"] not in e["text"]: bad.append(e["k"] + " با متن موتور یکی نیست")
    row("S13", bad, f"{len(src)} نوشتهٔ موتور در نسخهٔ فارسی کلمه‌به‌کلمه همان engine-posts.json است؛ هر دو نسخه فروشگاه را فرضی خوانده‌اند")
    bad, secs = [], []
    for d in [PACK / "samples/3-ai-reel/fa"] + sorted((PACK / "samples/3-ai-reel/ar").iterdir()):
        gone = [x for x in ("reel.mp4", "cover.jpg", "reel.srt", "caption.txt", "reel.json", "shot-plan.pdf", "storyboard.jpg") if not (d / x).exists()]
        if gone: bad.append(f"{d.name}: {'، '.join(gone)} نیست"); continue
        w, h, s, a, whole = probe(d / "reel.mp4"); secs.append(f"{s:.0f}")
        if (w, h) != (1080, 1920) or not a or not whole or s > 60.5: bad.append(f"{d.name}: {w}×{h}, {s:.0f} ث، صدا {a}")
        t = " ".join(words_in(d / x) for x in ("shot-plan.pdf", "reel.srt", "caption.txt", "reel.json"))
        if re.search(r"درس‌?نامه|از همه جا|@\w+", t): bad.append(d.name + ": نام یا نشان کانال")
    row("S14", bad, "ریلزها " + "، ".join(secs) + " ثانیه، ۱۰۸۰×۱۹۲۰ با صدا؛ متن، نقشهٔ نماها و استوری‌برد کنار هر کدام؛ نام کانال در هیچ متنی نیست")


def s15_16():
    bad, n = [], 0
    for f in sorted((PACK / "samples").rglob("*")):
        if f.suffix in (".pdf", ".xlsx", ".csv", ".srt", ".txt"):
            n += 1
            if not labelled(f): bad.append(str(f.relative_to(PACK / "samples")) + " برچسب ندارد")
    t = read("samples/README.md")
    if t.count("| تکه | از کجا |") != 3: bad.append("برای هر سه نمونه نوشته نشده چه چیزی کار موتور است")
    row("S15", bad, f"{n} فایل متنی برچسب دارند؛ README سه جدول «از کجا» دارد (برچسب تصویر و ویدئو با چشم)")
    bad, n = [], 0
    for f in sorted((PACK / "samples").rglob("*")):
        if f.suffix == ".csv":
            r = list(csv.DictReader(open(f, encoding="utf-8-sig"))); n += 1
            if len(r) != 3 or not {"SKU", "Name", "Description"} <= set(r[0]) or any(not x["Description"].strip() for x in r): bad.append(f.name)
        elif f.suffix == ".xlsx": n += 1; words_in(f) or bad.append(f.name)
        elif f.suffix == ".pdf": n += 1; "Pages:" in sh("pdfinfo", str(f)).stdout or bad.append(f.name)
        elif f.suffix == ".mp4": n += 1; probe(f)[4] or bad.append(f"{f.parent.name}/{f.name} ناقص است")
        elif f.suffix == ".srt":
            n += 1; x = [[sum(float(a) * b for a, b in zip(re.split("[:,]", y), (3600, 60, 1, .001))) for y in z] for z in re.findall(r"(\d\d:\d\d:\d\d,\d{3}) --> (\d\d:\d\d:\d\d,\d{3})", f.read_text(encoding="utf-8"))]
            if len(x) < 3 or any(a >= b for a, b in x) or any(p[1] > q[0] + .01 for p, q in zip(x, x[1:])): bad.append(f"{f.parent.name}/{f.name}: ترتیب زمان")
    row("S16", bad, f"{n} فایل CSV، اکسل، PDF، MP4 و SRT باز شد و شکل درست دارد")


def s17_20():
    t, bad = read("workflow.md"), []
    pages = re.search(r"Pages:\s+(\d+)", sh("pdfinfo", str(PACK / "workflow.pdf")).stdout)
    if not pages or pages.group(1) != "1": bad.append("workflow.pdf یک صفحه نیست")
    bad += [f"«{w}» نیست" for w in ("گرفتن سفارش", "تولید", "تحویل", "سقف اصلاح", "نوبت") if w not in t]
    if re.search(r"TIMING|\{\w+\}", t): bad.append("جای خالی مانده")
    row("S17", bad, "یک صفحه؛ گرفتن سفارش، تولید، تحویل، سقف اصلاح و شمار نوبت‌های کار دستی هست")
    bad = []
    if sh("git", "check-ignore", "-q", str(PACK / "orders/1/order.json")).returncode: bad.append("orders/ در گیت دیده می‌شود")
    if sh("git", "ls-files", str(PACK / "orders")).stdout.strip(): bad.append("سفارشی کامیت شده")
    bad += [f"گردش‌کار «{w}» را نگفته" for w in ("می‌کند:", "نمی‌کند:", "صف رندر") if w not in t]
    row("S18", bad, "orders/ بیرون از گیت است؛ گردش‌کار جدا می‌گوید موتور چه می‌کند و چه نمی‌کند")
    r = read("RUN.md"); T = re.findall(r"^\| (?!قول|---)(.+?) \| (.+?) \|$", r.split("## هر قول")[1], re.M)
    bad = [f"{f} نیست" for f in set(re.findall(r"(\w+\.(?:py|js|sh))\b", r)) if not (HERE / f).exists()]
    if len(T) < 12: bad.append(f"فقط {len(T)} ردیف")
    row("S20", bad, f"{len(T)} قول، هر کدام با نگه‌دارنده‌اش؛ همهٔ ابزارهای نام‌برده هستند (کامل بودن با خواندن)")
    m, bad = read("messages.md"), []
    for p in ("karlancer", "khamsat"):
        for s in ("content", "reels"):
            for k in ("start", "approve", "deliver", "revised", "extra") + (("missing",) if s == "content" else ()) + (("proposal",) if p == "karlancer" else ()):
                x = re.search(rf"<!-- {p}/{s}/{k} -->\s*```text\n(.*?)\n```", m, re.S)
                if not x: bad.append(f"پیام {p}/{s}/{k} نیست"); continue
                w = re.findall((r"[يك]|" if p == "karlancer" else r"[یکگچپژۀ۰-۹]|") + CONTACT, x.group(1).replace("example.com", ""))
                if w: bad.append(f"پیام {p}/{s}/{k}: نویسهٔ زبان دیگر یا راه تماس: {w[:3]}")
    row("پیام‌ها", bad, "۲۲ پیام و دو پیشنهاد، هر کدام به زبان همان پلتفرم و بی راه تماس")


def client_files():
    """عکس و لوگوی مشتری با همان ابزار ریلز، و هماهنگی با رندرگیر موتور که هر روز ممکن است عوض شود"""
    from PIL import Image
    bad = []
    with tempfile.TemporaryDirectory() as t:
        turned = Image.Exif(); turned[0x0112] = 6
        Image.new("RGB", (400, 300), "red").save(f"{t}/a.jpg", exif=turned); Image.new("RGBA", (400, 300), (0, 0, 0, 0)).save(f"{t}/b.png")
        Image.new("RGBA", (900, 300), (20, 60, 70, 255)).save(f"{t}/logo.png")
        r = json.loads(sh(sys.executable, str(HERE / "ai.py"), "photos", t, f"{t}/a.jpg", f"{t}/b.png").stdout or "[]")
        if [(x["w"], x["h"]) for x in r] != [(300, 400), (400, 300)]: bad.append("عکس چرخیدهٔ گوشی درست نمی‌شود")
        elif Image.open(r[1]["file"]).getpixel((5, 5)) != (255, 255, 255): bad.append("زمینهٔ شفاف سفید نمی‌شود")
        js = ("const R=require(process.argv[1]),K=require(process.argv[2]),L=R.ownLogo(process.argv[3]),m={logo:L.data};"
              "for(const h of [K.hookHtml('x','',m,[]),K.endHtml({l1:'x'},m,''),K.coverHtml('x','',m,'')]) if(!h.includes(L.data)||/mix-blend/.test(L.fix(h))) process.exit(1);"
              "R.place(1000,1500,[3],'',false)")
        x = sh("node", "-e", js, str(HERE / "reel.js"), str(ROOT / "tools/reelkit.js"), f"{t}/logo.png")
        if x.returncode: bad.append("لوگوی مشتری یا جای عکس با رندرگیر موتور نمی‌خواند: " + next((l for l in x.stderr.split("\n") if "Error:" in l), "رنگ یا شکل لوگو")[:160])
    row("ابزار", bad, "عکس گوشی درست می‌چرخد، زمینهٔ شفاف سفید می‌شود، لوگو در سه جای رندرگیر موتور شکل خودش را نگه می‌دارد")


def s22_24():
    who = set()
    for x in sh("git", "log", "--format=%an%n%ae%n%cn%n%ce").stdout.split("\n") + [sh("git", "remote", "get-url", "origin").stdout]:
        if "content-engine-" in x or "bot" in x: continue                                       # کامیت‌های خود گردش‌کارها
        who |= {w.lower() for w in re.split(r"[^A-Za-z\u0600-\u06FF]+", x) if len(w) > 4}
    who -= {"claude", "noreply", "anthropic", "github", "users", "content", "engine", "https", "local", "proxy", "localhost"}
    bad, n = [], 0
    pat = re.compile(r"[\w.+-]+@[\w-]+\.\w{2,}|(?<!\d)(?:\+98|0098|\+971|09)\d{8,10}(?!\d)|(?:drive|docs|mail)\.google\.com|\b1[A-Za-z0-9_-]{32}\b")
    for f in sorted(PACK.rglob("*")):
        if not f.is_file() or "orders" in f.parts or "__pycache__" in f.parts: continue
        n += 1; t = words_in(f)
        if f.suffix in (".jpg", ".png", ".mp4", ".pdf", ".xlsx"): t += " " + " ".join(re.findall(r"[ -~]{6,}", f.read_bytes()[:65536].decode("latin-1"))) if f.suffix != ".mp4" else sh("ffprobe", "-v", "error", "-show_entries", "format_tags", str(f)).stdout
        if f.name != "check.py": bad += [f"{f.relative_to(PACK)}: {m.group(0)[:20]}" for m in pat.finditer(t)][:3]
        low = t.lower(); bad += [f"{f.relative_to(PACK)}: نام صاحب ریپو" for w in who if w in low][:1]
    row("S22", bad, f"{n} فایل، با فراداده‌شان: ایمیل، شماره، لینک یا شناسهٔ درایو و نام صاحب ریپو نیست")
    bad, n = [], 0
    for f in list(PACK.rglob("*.md")) + [ROOT / "shelf/README.md", ROOT / "shelf/FEATURES.md", ROOT / "shelf/karlancer/listing.md"]:
        if "orders" in f.parts: continue
        for u in re.findall(r"\]\(([^)#\s]+)(?:#[^)]*)?\)", f.read_text(encoding="utf-8")):
            if u.startswith(("http", "mailto")): continue
            n += 1
            if not (f.parent / urllib.parse.unquote(u)).exists(): bad.append(f"{f.name} → {u}")
    row("S23", bad, f"{n} لینک داخلی، همه باز می‌شوند")
    t = (ROOT / "shelf/README.md").read_text(encoding="utf-8") + (ROOT / "shelf/FEATURES.md").read_text(encoding="utf-8")
    bad = [f"فهرست قفسه «{w}» ندارد" for w in ("docs/shelf/service-offer", "ناتمام", "لغو") if w not in t]
    if "docs/shelf/service-offer" not in (ROOT / "shelf/karlancer/listing.md").read_text(encoding="utf-8"): bad.append("آگهی قدیم کارلنسر به پک تازه نشانی نمی‌دهد")
    row("S24", bad, "فهرست قفسه پک تازه، موج دوم ناتمام و پک چاپی لغو را دارد؛ آگهی قدیم به پک تازه نشانی می‌دهد")


for f in (s01, s03_06, s07, s08_10, s11, s12_14, s15_16, s17_20, client_files, s22_24):
    try: f()
    except Exception as e: OUT.append((f.__name__, False, f"خود سنجش شکست: {type(e).__name__} {e}"))
for i, ok, why in OUT: print(("✓" if ok else "✗"), i, "·", why)
print(f"\n{sum(ok for _, ok, _ in OUT)} از {len(OUT)} درست")
sys.exit(0 if all(ok for _, ok, _ in OUT) else 1)
