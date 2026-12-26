#!/usr/bin/env python3
"""سنجش پک با باز کردن خود فایل‌ها.

    python3 tools/check.py

هر خط یک ردیف features.json است: نتیجه و شاهدش. ردیف‌هایی که فقط با دیدن، خواندن یا اجرای واقعی سنجیده می‌شوند
(S02، S19، S21 و بخش «دیدن» بقیه) اینجا نیستند و در SELFCHECK.md آمده‌اند.
"""
import csv, json, re, subprocess, sys, tempfile, unicodedata, urllib.parse, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent; PACK = HERE.parent; ROOT = PACK.parents[2]
sys.path.insert(0, str(HERE)); sys.dont_write_bytecode = True
import content as C, submit as S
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


def boxes(p): return S.boxes(read(p))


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
        try: x = urllib.parse.unquote(u, errors="strict")
        except UnicodeDecodeError: bad.append("لینک بریده: " + u[-40:]); continue
        if re.search(r"['\"«»\s]", u + x): bad.append("نشانهٔ اضافی در لینک: " + x[-40:])
    if "که از تحقیق خودت آمده و من ندیده‌ام" not in t: bad.append("عددهای تحقیق صاحب برنامه جدا نیست")
    row("S01", bad, f"{n} ردیف قیمت و همهٔ قانون‌ها لینک دارند؛ {len(set(urls))} لینک، هیچ‌کدام بریده نیست")


CONTACT = r"https?://\S+|www\.\S+|\S*@\S*|\b[\w-]+\.(?:com|ir|me|net|org|io|shop|link)\b\S*|\+?\d(?:[ -]?\d){7,}|تلگرام|\bایتا(?!ل)|روبیکا|واتس[ \u200c]?ا[پب]|ت[يل]+[يغج]+رام"      # هیچ راه تماسی در آگهی و پیام نباید باشد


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
            l = next((l for l in add.split("\n") if l.startswith(a["name"])), "")
            x = [f"{fa(a['percent'])} درصد قیمت بسته" if "percent" in a else f"{toman(a['price'])} تومان"]
            if a["name"] == "تحویل سریع": x.append("، ".join(f"{t['name']} {fa(t['fast'])} روز" for t in o["tiers"]))
            elif a["days"]: x.append((f"هر {fa(a['per'])} محصول " if "محصول" in a["name"] else "") + f"{fa(a['days'])} روز بیشتر")
            if any(y not in l for y in x) or not a.get("days") and a["name"] != "تحویل سریع" and "روز" in l: b4.append(f"{p}: افزودنی «{l or a['name']}»")
        q = [x for x in "\n".join(B["پرسش‌های پرتکرار"]).split("\n\n") if len(x.split("\n")) >= 2]; faqs.append(len(q))
        if len(q) < 8: b5.append(f"{p}: {len(q)} پرسش")
        for h, L in B.items():
            for x in L:
                w = re.findall(r"\S*[يك]\S*|از همه جا|درس‌نامه|" + CONTACT, x)
                w += [k for k in ("بی‌نظیر", "بهترین", "تضمینی", "صددرصد", "سال سابقه", "سال تجربه", "مشتری راضی", "پروژهٔ موفق", "حرفه‌ای‌ترین", "رتبهٔ یک") if k in x]
                if w: b6.append(f"{p} «{h}»: {w[:3]}")
        if "هوش مصنوعی" not in d: b6.append(f"{p}: کمک هوش مصنوعی گفته نشده")
    row("S03", b3, "هر دو فایل برای هر ۸ خانهٔ فرم جعبه دارند")
    row("S04", b4, "نام، شمار، قیمت، روز و اصلاح سه بسته، بودجهٔ پایه، ارتقاها، و مبلغ و روز هر افزودنی در هر دو آگهی همان offer.json است")
    row("S05", b5, " و ".join(map(str, faqs)) + " پرسش")
    row("S06", b6, "نویسهٔ عربی، راه تماس، نام برنامه‌ها و واژهٔ اغراق در هیچ جعبه‌ای نیست؛ کمک هوش مصنوعی در توضیح هر دو هست")


def labelled(f):
    return bool(re.search("نمونه|نمونۀ|نموذج|نماذج", words_in(f)))


FINAL = {"پایه": 990_000, "استاندارد": 3_900_000, "کامل": 8_900_000}      # تصمیم صاحب برنامه، ۲۶ دسامبر ۲۰۲۶؛ بی تصمیم تازه‌اش عوض نشود


def s26():
    """سه قیمت نهایی در همهٔ فایل‌ها یکی باشد و هیچ قیمت دیگری نهایی خوانده نشود"""
    bad, K, H = [], OFFER["karlancer"], OFFER["khamsat"]; T, three = K["content"]["tiers"], {toman(v) for v in FINAL.values()}
    if {t["name"]: t["price"] for t in T} != FINAL: bad.append("offer.json: سه قیمت محتوا همان تصمیم صاحب برنامه نیست")
    if K["content"].get("final") != {"tiers": "2026-12-26"} or json.dumps(OFFER).count('"final"') != 1: bad.append("offer.json: فقط سه بستهٔ محتوا باید final باشد")
    now, _, later = read("tools/pricing.md").partition("## هنوز پیشنهاد")
    want = [(t["name"], toman(t["price"]), "، ".join(f"{fa(v)} {k}" for k, v in t["gets"].items()), f"{fa(t['days'])} روز", f"{fa(t['revisions'])} دور") for t in T]
    if re.findall(r"^\| (?!بسته|---)(.+?) \| (.+?) \| (.+?) \| (.+?) \| (.+?) \|$", now, re.M) != want: bad.append("pricing.md: جدول نهایی با offer.json یکی نیست")
    bad += [f"pricing.md: ارتقا به {t['name']}" for t in T[1:] if f"به {t['name']} {toman(t['price'] - T[0]['price'])} تومان" not in now]
    add = lambda o: " · ".join(f"{a['name']}: " + (f"{fa(a['percent'])} درصد قیمت بسته" if "percent" in a else f"{toman(a['price'])} تومان") for a in o["addons"])
    def usd(o):
        b, m, u = o["base"]["price"], o["monthly"]["price"], [fa(x["price"]) for x in o["upgrades"]]
        return f"پایه: {fa(b)} دلار · ترقیه‌ها: {'، '.join(u[:-1])} و {u[-1]} دلار · ماهانه: {fa(m)} دلار ترقیه، با پایه {fa(m + b)} دلار"
    want = {"کارلنسر، افزودنی‌های محتوا": add(K["content"]), "کارلنسر، ریلز": " · ".join(f"{t['name']}: {toman(t['price'])} تومان" for t in K["reels"]["tiers"]),
            "کارلنسر، افزودنی‌های ریلز": add(K["reels"]), "خمسات، محتوا": usd(H["content"]), "خمسات، ریلز": usd(H["reels"])}
    got = dict(re.findall(r"^\| (?!کجا|---)(.+?) \| (.+?) \|$", later, re.M)); bad += [f"pricing.md: ردیف «{k}» با offer.json یکی نیست" for k in {**want, **got} if want.get(k) != got.get(k)]
    ev = dict(re.findall(r"^\| ([^|:]+?)(?::[^|]*)? \| ([^|]+?) \|", read("evidence.md").split("## چرا این قیمت‌ها")[1], re.M)); m = H["content"]["monthly"]["price"]
    want = {f"{n}، {t['name']}": w.format(toman(t["price"])) for s, n, w in (("content", "محتوا", "**{}، نهایی**"), ("reels", "ریلز", "{}")) for t in K[s]["tiers"]}
    want |= {f"خمسات، {n}": f"{fa(H[s]['base']['price'])} دلار، و " + "، ".join(fa(u["price"]) for u in H[s]["upgrades"][:3]) for s, n in (("content", "محتوا"), ("reels", "ریلز"))}
    want |= {"خمسات، ماهانه": f"{fa(m)} دلار ترقیه، با پایه {fa(m + H['content']['base']['price'])}", "افزودنی‌ها، دور اصلاح اضافه و تحویل سریع": " و ".join(fa(a["percent"]) for a in K["content"]["addons"][-2:]) + " درصد، و قیمت هر واحد"}
    bad += [f"evidence.md: ردیف «{k}» با offer.json یکی نیست" for k, v in want.items() if ev.get(k) != v]
    for f, w in ((KAR["content"], "**قیمت سه بسته نهایی است**"), ("README.md", "**قیمت محتوای فروشگاه در کارلنسر نهایی شد:**"), ("messages.md", "قیمت محتوا نهایی است:")):
        t = read(f)
        if w not in t or any(x not in t for x in three): bad.append(f"{f}: سه قیمت نهایی را نمی‌گوید")
    bad += [f"{f}: نمی‌گوید ثبت نشده است" for f in KAR.values() if "**این آگهی ثبت نشده است.** ثبت قدم جداست" not in read(f)]
    for f in sorted(PACK.rglob("*.md")):
        if "orders" in f.parts: continue
        for l in f.read_text(encoding="utf-8").split("\n"):
            if "نهایی" in l and (x := set(re.findall(r"[۰-۹]{1,3}(?:٬[۰-۹]{3})+", l)) - three): bad.append(f"{f.relative_to(PACK)}: {min(x)} نهایی خوانده شده")
    if "tools/pricing.md" not in (ROOT / "shelf/karlancer/listing.md").read_text(encoding="utf-8"): bad.append("آگهی قدیم نمی‌گوید قیمت‌هایش کهنه است")
    row("S26", bad, "، ".join(toman(v) for v in FINAL.values()) + " تومان نهایی است و در offer.json، آگهی ۱، pricing.md، evidence.md، README و messages.md یکی است؛ افزودنی‌ها، ریلز و خمسات هنوز پیشنهادند؛ هر دو آگهی کارلنسر می‌گویند ثبت نشده‌اند")


def s27():
    """برگهٔ افزودنی‌ها: عددها همان offer.json، همه پیشنهاد، و هیچ‌کدام در خانهٔ فرم"""
    import pack
    bad, K, t = [], OFFER["karlancer"]["content"], read("karlancer/addons.md"); T, (one, ten, again, fast) = K["tiers"], K["addons"]
    pct = lambda a: f"{fa(a['percent'])}٪ قیمت بسته: " + "، ".join(f"{x['name']} {toman(x['price'] * a['percent'] // 100)}" for x in T)
    want = [("محصول اضافه", f"هر محصول {toman(one['price'])}", f"هر {fa(one['per'])} محصول {fa(one['days'])} روز بیشتر"), ("ده کپشن اضافه", toman(ten["price"]), f"{fa(ten['days'])} روز بیشتر"),
            ("دور اصلاح اضافه", pct(again), f"{fa(again['days'])} روز بیشتر"), ("تحویل سریع", pct(fast), "، ".join(f"{x['name']} {fa(x['fast'])} به‌جای {fa(x['days'])}" for x in T))]
    if re.findall(r"^\| \*\*[۱-۴]\. (.+?)\*\* \| (.+?) \| [^|]{12,} \| (.+?) \|$", t, re.M) != want: bad.append("addons.md: قیمت، روز یا شرح چهار افزودنی با offer.json یکی نیست")
    each, gap = [x["price"] // x["gets"]["محصول"] // 1000 for x in T], (T[1]["price"] - T[0]["price"] - 15 * one["price"]) // 1000
    if f"هر محصول {fa(min(each))} تا {fa(max(each))} هزار" not in t or f"با ۱۵ محصول اضافه {fa(gap)} هزار" not in t: bad.append("addons.md: حساب‌های زیر جدول درست نیست")
    if "قیمت این چهار تا **هنوز پیشنهاد است**" not in t or "هیچ‌کدام در بازار ثابت نشده است" not in t: bad.append("addons.md: نمی‌گوید که پیشنهاد است و در بازار ثابت نشده")
    if (m := re.findall(r"^\d\. \*\*«(.+?)»", t, re.M)) != ["سه تای اول", "هر چهار تا", "فعلاً هیچ‌کدام"]: bad.append(f"addons.md: سه جواب آماده نیست: {m}")
    f = PACK / "karlancer/addons.pdf"; money = lambda s: sorted(re.findall(r"[۰-۹]{1,3}(?:٬[۰-۹]{3})+", s)); x = words_in(f)
    if x.count("\f") != 1 or money(x) != money(t) or "هنوز پیشنهاد است" not in x: bad.append("addons.pdf: یک صفحه نیست یا عددهایش با addons.md یکی نیست")
    form, wait = (boxes(KAR["content"])["افزودنی‌ها"] + ["", ""])[:2]
    if len(l := form.split("\n")) != 2 or any(not x.startswith("ارتقا به بستهٔ ") for x in l) or "ارتقا" in wait or "**این چهار تا هنوز پیشنهادند. تا تأیید خودت در فرم وارد نکن:**" not in read(KAR["content"]): bad.append("آگهی: افزودنی تأییدنشده در خانهٔ فرم است")
    with tempfile.TemporaryDirectory() as d:
        job = {"platform": "karlancer", "service": "content", "package": "پایه", "start": "2026-12-26"}; (Path(d) / "job.json").write_text(json.dumps(job), encoding="utf-8")
        for name, price in (("محصول", one["price"]), ("کپشن", ten["price"]), ("دور", T[0]["price"] * again["percent"] // 100), ("سریع", T[0]["price"] * fast["percent"] // 100)):
            r = sh(sys.executable, "-B", str(HERE / "pack.py"), d, "--extra", name)
            if toman(price) not in r.stdout or "پیشنهاد" in r.stdout or "هنوز پیشنهاد است" not in r.stderr or pack.approved(job, name): bad.append(f"pack.py --extra {name}: نمی‌گوید این قیمت هنوز پیشنهاد است")
    row("S27", bad, "چهار افزودنی در یک صفحه، با قیمت و روز offer.json و حساب درست؛ همه پیشنهادند، در خانهٔ فرم نیستند و pack.py پیش از فرستادن هر کدام هشدار می‌دهد")


def s28():
    """بستهٔ ثبت: هر خانه همان متن آگهی و فقط با قیمت تأییدشده، نمونه‌ها بی تکرار و بی نشانی، zip همان پوشه"""
    from PIL import Image
    D, B, T, bad = PACK / "karlancer/submit-1-shop-content", boxes(KAR["content"]), OFFER["karlancer"]["content"]["tiers"], []
    t = {f.name: f.read_text(encoding="utf-8-sig").rstrip("\n") for f in D.glob("*.txt")}
    want = {"01-title.txt": B["عنوان"][0], "01-title-short.txt": B["عنوان کوتاه"][0], "06-description.txt": B["توضیح"][0], "06-description-short.txt": B["توضیح کوتاه"][0], "07-deliverables.txt": B["تحویلی‌ها"][0],
            "08-needed-from-buyer.txt": B["چیزهایی که کارفرما باید بدهد"][0], "10-faq.txt": B["پرسش‌های پرتکرار"][0]}
    bad += [f"{k}: همان متن آگهی نیست" for k, v in want.items() if t.get(k) != v]
    if any(x not in t.get("02-category.txt", "") for x in B["دسته"]) or B["بودجهٔ پایه"][0] not in t.get("05-base-budget.txt", ""): bad.append("دسته یا شرح بودجه همان متن آگهی نیست")
    num = lambda k: re.findall(r"^(?:مبلغ، تومان|روز|روز بیشتر): (\d+)$", t.get(k, ""), re.M); base = FINAL["پایه"]
    if num("05-base-budget.txt") != [str(base), str(T[0]["days"])]: bad.append("05-base-budget.txt: مبلغ یا روز پایه")
    if num("09-addons.txt") != [str(x) for y in T[1:] for x in (FINAL[y["name"]] - base, y["days"] - T[0]["days"])]: bad.append("09-addons.txt: فقط دو ارتقا، با مبلغ و روز درست، نیست")
    t["START.html"] = re.sub(r"<(style|script).*?</\1>|<[^>]+>", " ", (D / "START.html").read_text(encoding="utf-8"), flags=re.S)
    wait, ok = t.pop("NOT-YET-addons.txt", ""), {*FINAL.values(), *(v - base for v in FINAL.values())}
    for k, x in t.items():
        n = {int(y.translate(str.maketrans(FA, EN)).replace("٬", "")) for y in re.findall(r"[۰-۹]{1,3}(?:٬[۰-۹]{3})+|\d{5,}", x)} - ok
        if n: bad.append(f"{k}: قیمت تأییدنشده {sorted(n)}")
        if w := re.findall(CONTACT, x): bad.append(f"{k}: راه تماس یا نشانی {w[:2]}")
    if not wait.startswith("هنوز پیشنهاد است. تا صاحب برنامه تأیید نکرده، هیچ‌کدام را در فرم وارد نکن."): bad.append("NOT-YET-addons.txt: نمی‌گوید هنوز پیشنهاد است")
    if "این آگهی ثبت نشده است." not in t["START.html"]: bad.append("START.html: نمی‌گوید ثبت نشده است")
    if Image.open(D / "03-banner.png").size != (320, 200) or (D / "03-banner.png").read_bytes() != (PACK / "images/banner-shop-content.png").read_bytes(): bad.append("بنر ۳۲۰×۲۰۰ یا همان بنر آگهی نیست")
    main, pics = sorted((D / "04-samples").iterdir()), sorted((D / "04-samples-images").iterdir()); src = {**S.SAMPLES, **{k: v[0] for k, v in S.IMAGES.items()}}
    if [f.name for f in main] != sorted(S.SAMPLES) or not 3 <= len(main) <= 5 or [f.name for f in pics] != sorted(S.IMAGES) or len({f.read_bytes() for f in main + pics}) != len(src): bad.append("نمونه‌ها کم، زیاد یا تکراری‌اند")
    if any(f.suffix != ".jpg" for f in pics + [x for x in main if x.name[0] in "13"]) or len(pics) != 3: bad.append("پنج نمونهٔ فقط‌تصویری کامل نیست")
    for f in main + pics:
        if src.get(f.name) and f.read_bytes() != src[f.name].read_bytes(): bad.append(f"{f.name}: همان فایل نمونه‌کار نیست")
        if f.suffix == ".pdf" and (not labelled(f) or (w := re.findall(CONTACT, words_in(f)))): bad.append(f"{f.name}: برچسب نمونه ندارد یا نشانی دارد")
    a, b = (words_in(f).split("\f") for f in (S.SHOP / "client/products-fa.pdf", D / "04-samples/2-product-pages.pdf"))
    if len(a) != len(b) or [x.replace("example.com/", "") for x in a[:-2]] != b[:-2]: bad.append("2-product-pages.pdf: جز نشانی‌ها با نمونه‌کار اصلی فرق دارد")
    files = {f"{D.name}/{f.relative_to(D)}": f.read_bytes() for f in D.rglob("*") if f.is_file()}
    with zipfile.ZipFile(D.with_suffix(".zip")) as z:
        if z.testzip() or {n: z.read(n) for n in z.namelist()} != files: bad.append("zip با پوشه یکی نیست")
    with tempfile.TemporaryDirectory() as d:
        new = S.build(Path(d) / D.name); new = {f"{D.name}/{f.relative_to(new)}": f.read_bytes() for f in new.rglob("*") if f.is_file()}
        bad += [f"{k}: با متن امروز آگهی ساخته نشده؛ submit.py را اجرا کن" for k in sorted({*new, *files}) if not k.endswith("2-product-pages.pdf") and new.get(k) != files.get(k)][:3]
    row("S28", bad, f"{fa(len(files))} فایل در پوشه و zip: متن هر خانه همان آگهی، فقط با سه قیمت نهایی و دو ارتقا؛ بنر ۳۲۰×۲۰۰؛ پنج نمونهٔ بی تکرار، برچسب‌دار و بی نشانی، و جانشین فقط‌تصویری؛ می‌گوید ثبت نشده است")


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
    need = ["عنوان", "وصف الخدمة", "ما أحتاج إليه من المشتري", "الكلمات المفتاحية", "الترقيات", "أسئلة شائعة"]
    b8, b9, b10, sums, per = [], [], [], [], []
    for svc, p in KHA.items():
        t, B, o = read(p), boxes(p), OFFER["khamsat"][svc]
        q = t.split("## عنوان")[0]
        if "**هنوز آمادهٔ ثبت نیست.**" not in q.split("\n## ")[0] or "](../evidence.md)" not in q: b8.append(f"{p}: هشدار بالای فایل نیست")
        if not B.get("پرسش از پشتیبانی") or "الذكاء الاصطناعي" not in B["پرسش از پشتیبانی"][0]: b8.append(f"{p}: پرسش عربی نیست")
        up = o["upgrades"]; tot = o["base"]["price"] + sum(u["price"] for u in up); sums.append(tot - o["base"]["price"])
        if o["base"]["price"] != 5 or len(up) > 5 or max(u["price"] for u in up) > 100 or tot > 255: b9.append(f"{svc}: از سقف فروشنده بیرون است")
        m = o["monthly"]; same = [u for u in up if any(v in m["from"] or u["price"] in (50, 100) for v in u["gets"].values())]
        if m["price"] != 150 or sum(u["price"] for u in up if u["price"] in (50, 100)) != 150: b9.append(f"{svc}: ماهانه جمع دو ترقیه نیست")
        two = [u for u in up if u["price"] in (50, 100)]; days = o["base"]["days"] + sum(u["days"] for u in two); n = sum(next(iter(x["gets"].values())) for x in two + [o["base"]])
        month = B["الترقيات"][1] if len(B["الترقيات"]) > 1 else ""; per.append(f"{n} در {days} روز")
        if not re.search(rf"\b{n} (?:منتجًا|مقطعًا)", month) or "مقابل 155 دولارًا" not in month or f"خلال {days} يومًا" not in month or f"{fa(n)} " not in t.split("**ماهانه")[1][:260] or f"در {fa(days)} روز" not in t.split("**ماهانه")[1][:260]: b9.append(f"{p}: متن ماهانه با {n} تا، ۱۵۵ دلار و {days} روز نمی‌خواند")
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
    row("S09", b9, f"پایه ۵ دلار؛ ۵ ترقیه، جمع {sums[0]} و {sums[1]} دلار؛ ماهانه ۱۵۰ = ۵۰ + ۱۰۰، با پایه ۱۵۵ برای {' و '.join(per)}؛ قیمت، شمار و روز هر خط همان offer.json")
    row("S10", b10, "هر ۶ خانه در هر دو فایل جعبه دارد؛ نویسه و رقم فارسی، لینک و راه تماس در هیچ‌کدام نیست")


def s11():
    bad, links, sizes = [], [], []
    for n in ("content", "reels"):
        w, h, *_ = probe(PACK / f"images/khamsat-{n}-cover.jpg")
        if w < 1700 or h < 970: bad.append(f"کاور {n} {w}×{h}")
        L = re.findall(r"\]\((\.\./(?:images|samples|portfolio)/[^)]+)\)", read(KHA[n]).split("## تصویرها")[1])
        g = [x for x in L if x.endswith((".jpg", ".png")) and "cover.jpg" not in x]; sizes.append(len(g))
        if not 4 <= len(g) <= 12: bad.append(f"گالری {n}: {len(g)} تصویر")
        bad += [f"گالری {n}: {Path(x).name} {a}×{b}" for x in g for a, b in [probe((PACK / "khamsat" / x).resolve())[:2]] if a < 800 or b < 460]
        if not {f.stem for f in (PACK / "images").glob(f"{n}-ar-*")} <= {Path(x).stem for x in g}: bad.append(f"گالری {n} در آگهی کامل نیامده")
        links += [x for x in L if x.endswith(".mp4")]
    v = [probe((PACK / "khamsat" / x).resolve()) for x in links]
    if len(v) < 3 or any(x[0] <= x[1] or not x[3] for x in v): bad.append(f"ویدئوی افقی: {v}")
    row("S11", bad, f"دو کاور ≥ ۱۷۰۰×۹۷۰، گالری {sizes[0]} و {sizes[1]} تصویری ≥ ۸۰۰×۴۶۰، {len(v)} ویدئوی افقی با صدا؛ همه در آگهی نشانی دارند")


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
    for d in [PACK / "samples/3-ai-reel/fa", PACK / "samples/3-ai-reel/fa-product"] + sorted((PACK / "samples/3-ai-reel/ar").iterdir()):
        gone = [x for x in ("reel.mp4", "cover.jpg", "reel.srt", "caption.txt", "reel.json", "shot-plan.pdf", "storyboard.jpg") if not (d / x).exists()]
        if gone: bad.append(f"{d.name}: {'، '.join(gone)} نیست"); continue
        w, h, s, a, whole = probe(d / "reel.mp4"); secs.append(f"{s:.0f}")
        if (w, h) != (1080, 1920) or not a or not whole or s > 60.5: bad.append(f"{d.name}: {w}×{h}, {s:.0f} ث، صدا {a}")
        t = " ".join(words_in(d / x) for x in ("shot-plan.pdf", "reel.srt", "caption.txt", "reel.json"))
        if re.search(r"درس‌?نامه|از همه جا|@\w+", t): bad.append(d.name + ": نام یا نشان کانال")
        R = json.loads((d / "reel.json").read_text(encoding="utf-8")); own = [x for x in R["images"] if not x.startswith("scene")]
        if ("lantern" in d.name or "product" in d.name) != bool(own): bad.append(f"{d.name}: عکس محصول {'نیست' if not own else 'در نمونهٔ موضوعی است'}")
        if not R.get("label") or not re.search("هوش مصنوعی|الذكاء الاصطناعي", R.get("note", "")): bad.append(d.name + ": برچسب یا جملهٔ هوش مصنوعی در نقشهٔ نماها نیست")
        if d.parent.name == "ar" and d.name[0] != "1" and s > 29: bad.append(f"{d.name}: {s:.0f} ثانیه؛ اندازهٔ خدمت ۵ دلاری نیست")
    row("S14", bad, "ریلزها " + "، ".join(secs) + " ثانیه، ۱۰۸۰×۱۹۲۰ با صدا؛ متن، نقشهٔ نماها و استوری‌برد کنار هر کدام؛ دو ریلز عکس محصول دارند؛ نام کانال در هیچ متنی نیست")


def s15_16():
    bad, n = [], 0
    for f in sorted((PACK / "samples").rglob("*")):
        if f.suffix in (".pdf", ".xlsx", ".csv", ".srt", ".txt"):
            n += 1
            if not labelled(f): bad.append(str(f.relative_to(PACK / "samples")) + " برچسب ندارد")
    t = read("samples/README.md")
    if t.count("| تکه | از کجا |") != 4: bad.append("برای هر سه نمونه و ریلز محصول نوشته نشده چه چیزی کار موتور است")
    row("S15", bad, f"{n} فایل متنی برچسب دارند؛ README چهار جدول «از کجا» دارد (برچسب تصویر و ویدئو با چشم)")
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


def portfolio():
    """سه نمونه‌کار کامل: هر چه مشتری می‌بیند در فهرست آمده و برچسب دارد، حتی درون بسته"""
    P, bad, n, raw = PACK / "portfolio", [], 0, 0
    links = set(re.findall(r"\]\(\./([^)]+)\)", read("portfolio/README.md"))); every = set(re.findall(r"^\| \[`[^`]+`\]\(\./([^)]+)\)", read("portfolio/FILES.md"), re.M))
    real = {str(f.relative_to(P)) for f in P.rglob("*") if f.is_file() and "__pycache__" not in f.parts}
    bad += [f"{x} در FILES.md {'نیست' if x in real else 'هست ولی فایلش نیست'}" for x in sorted(real ^ every)][:5]
    for f in sorted([*P.glob("*/client/*"), *P.glob("*/screenshots/*")]):
        r = str(f.relative_to(P)); n += 1
        if r not in links: bad.append(r + " در فهرست نیست")
        if f.suffix == ".mp4":
            w, h, s, a, whole = probe(f)
            if sorted((w, h)) != [1080, 1920] or not a or not whole or s > 60.5: bad.append(f"{r}: {w}×{h}، {s:.0f} ث، صدا {a}")
        elif f.suffix == ".zip" and not zipfile.is_zipfile(f): bad.append(r + " باز نمی‌شود")
        elif f.suffix == ".zip":
            with tempfile.TemporaryDirectory() as d, zipfile.ZipFile(f) as z:
                if z.testzip(): bad.append(r + " خراب است"); continue
                z.extractall(d); mine = [x for x in Path(d).rglob("*") if x.is_file() and x.suffix in (".pdf", ".xlsx", ".csv", ".srt", ".txt", ".json", ".htm", ".set", ".mq5", ".mqh")]
                no = [x for x in mine if not labelled(x)]
                keep = [x for x in no if x.relative_to(d).parts[1] in ("tester-reports", "results", "source", "robot", "design")]      # خروجی متاتریدر، کد و داده: دست‌نخورده؛ START.txt همان بسته می‌گوید نمونه است
                if keep and not any(x.name == "START.txt" and labelled(x) for x in mine): bad.append(r + ": START.txt برچسب ندارد")
                raw += len(keep); bad += [f"{r}: {x.name} برچسب ندارد" for x in no if x not in keep]
        elif f.suffix not in (".jpg", ".png") and not labelled(f): bad.append(r + " برچسب ندارد")
    row("نمونه‌کارها", bad, f"{n} فایل مشتری در سه نمونه‌کار، همه در portfolio/README.md، و هر {len(real)} فایل در FILES.md؛ هر متن، PDF، اکسل و CSV برچسب دارد، حتی درون بسته؛ {raw} فایل خام متاتریدر، کد و داده در دو بستهٔ ربات دست‌نخورده‌اند و START.txt همان‌جا برچسب دارد (تصویر و ویدئو با چشم)")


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
    bad = [f"{f} نیست" for f in set(re.findall(r"(\w+\.(?:py|js|sh))\b", re.sub(r"\[[^\]]*\]\([^)]*\)", "", r))) if not (HERE / f).exists()]      # آنچه لینک دارد در S23 سنجیده می‌شود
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
              "R.place(1000,1500,[3],'',0);if(R.place(1000,1500,[0],'',R.COVER_TOP).y<R.COVER_TOP)process.exit(1);"
              "const q=x=>K.phrasesOf([{text:R.phrases(x),t0:0,t1:5}],null).map(p=>p.text.replace(/\\u2060\\u0650/g,'').replace(/[.،؛:,]+$/,'')).join('|');"
              "if(q('در دستور سازنده، نسبت آب فقط دو عدد است: دو و چهار.')!=='در دستور سازنده|نسبت آب|فقط دو عدد است|دو و چهار'||q('ترازو را از فروشگاه ما بگیرید.')!=='ترازو را|از فروشگاه ما بگیرید')process.exit(2)")
        x = sh("node", "-e", js, str(HERE / "reel.js"), str(ROOT / "tools/reelkit.js"), f"{t}/logo.png")
        if x.returncode == 2: bad.append("عبارت‌های روی ویدئو جای بد می‌شکنند: «فقط دو | عدد است» یا «ترازو | را»؛ رندرگیر موتور عوض شده است")
        elif x.returncode: bad.append("لوگوی مشتری یا جای عکس با رندرگیر موتور نمی‌خواند: " + next((l for l in x.stderr.split("\n") if "Error:" in l), "رنگ یا شکل لوگو")[:160])
    row("ابزار", bad, "عکس گوشی درست می‌چرخد، زمینهٔ شفاف سفید می‌شود، لوگو در سه جای رندرگیر موتور شکل خودش را نگه می‌دارد و روی کاور به عکس نمی‌خورد؛ نوشتهٔ روی ویدئو وسط «دو عدد» و پیش از «را» نمی‌شکند")


def rules():
    """قاعدهٔ «هر عدد و قول از حرف مشتری» و سه فایل پس از اصلاح، روی سفارشی کوچک در پوشهٔ موقت"""
    from words import joined, unsaid
    said, bad = "آویز ۸ گرم. ساخت ۲ روز کاری. گارانتی ندارد. ضد آب.", []
    for t, s, l, no in (("آویز هشت گرم است و ساختش دو روز کاری", said, "fa", 0), ("وزن ۷۵۰ گرم", said, "fa", 1), ("دو سال ضمانت", said, "fa", 1), ("ضد خش است", said, "fa", 1), ("ارسال رایگان", said, "fa", 1),
                        ("يصلك خلال يومين، ووزنه خمسة وعشرون غرامًا", "التوصيل 2 يوم، الوزن 25 غرام", "ar", 0), ("رسم يلخّص ما مرّ", "x", "ar", 0), ("مع الخصم", "x", "ar", 1), ("مقاوم للخدش", "مقاوم للماء", "ar", 1)):
        if bool(unsaid(t, s, l)) != bool(no): bad.append(("گذشت: " if no else "بی‌دلیل رد شد: ") + t)
    for t, no in (("پارچ هاریو RISE، ۸۴۰ میلی‌لیتر", 1), ("الرمز FIC-70-B، 650 مل", 1), ("پارچ ۸۴۰ میلی‌لیتری هاریو RISE، مشکی", 0), ("Server 600، سایز ۰۲", 0)):
        if bool(joined(t)) != bool(no): bad.append(("ترتیب عدد و نام لاتین گذشت: " if no else "ترتیب درست رد شد: ") + t)
    import contextlib, io
    with tempfile.TemporaryDirectory() as d, contextlib.redirect_stdout(io.StringIO()):
        d = Path(d); o = json.loads(read("samples/1-product-descriptions/fa/order.json")); o = {k: v for k, v in o.items() if k not in ("label", "note", "facts_table")}; o["dir"] = d; A, B, X = o["products"]
        if not any("client.txt" in x for x in C.check(o)): bad.append("بی حرف مشتری پذیرفته شد")
        (d / "client.txt").write_text("\n".join(p["facts"] for p in o["products"]), encoding="utf-8"); bad += ["سفارش سالم رد شد: " + x for x in C.check(o)]
        keep = A["facts"]; A["facts"] += " ۷۷۷ عدد"; bad += [] if any("777" in x for x in C.check(o)) else ["عدد ساختگی در facts پذیرفته شد"]; A["facts"] = keep
        head = lambda k: list(csv.reader(open(d / k, encoding="utf-8-sig")))
        for k, f in (("new", "n.csv"), ("update", "u.csv"), ("specs", "s.csv")): C.write_csv(o, d / f, k)
        if not (d / "n.csv").exists() or (d / "u.csv").exists() or (d / "s.csv").exists(): bad.append("تحویل اول باید فقط products.csv داشته باشد")
        (d / "sent.json").write_text(json.dumps({"0": {p["sku"]: [p["attrs"], p["cat"], p["tags"]] for p in o["products"]}}, ensure_ascii=False), encoding="utf-8")
        o["round"] = 1; A["attrs"] = [[k, v + " تازه"] for k, v in A["attrs"]]; B["cat"] += " تازه"
        for k, f in (("update", "u.csv"), ("specs", "s.csv")): C.write_csv(o, d / f, k)
        u, s = head("u.csv"), head("s.csv")
        if len(u) != 4 or any(re.search("price|Published|Attribute|Categories", x) for x in u[0]): bad.append("products-update.csv خانه‌ای دارد که فروشگاه مشتری را عوض می‌کند")
        if [x[0] for x in s[1:]] != [A["sku"]] or any(x != "SKU" and not x.startswith("Attribute") for x in s[0]): bad.append("products-specs.csv باید فقط محصول اصلاح‌شده و ویژگی‌هایش باشد")
        if C.changes(o)[1] != [B["sku"]]: bad.append("محصولی که دسته‌اش عوض شد در پیام مشتری نمی‌آید")
    row("قاعده‌ها", bad, "عدد و قول نگفته، چه در متن چه در facts، و سفارش بی حرف مشتری رد می‌شود؛ پس از اصلاح، متن در یک فایل، ویژگی‌ها در فایل جدا و دسته در پیام می‌آید")


def s22_24():
    who = set()
    for x in sh("git", "log", "--format=%an%n%ae%n%cn%n%ce").stdout.split("\n") + [sh("git", "remote", "get-url", "origin").stdout]:
        if "content-engine-" in x or "bot" in x: continue                                       # کامیت‌های خود گردش‌کارها
        who |= {w.lower() for w in re.split(r"[^A-Za-z\u0600-\u06FF]+", x) if len(w) > 4}
    who -= {"claude", "actions", "noreply", "anthropic", "github", "users", "content", "engine", "https", "local", "proxy", "localhost"}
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


for f in (s01, s03_06, s07, s08_10, s11, s12_14, s15_16, portfolio, s17_20, client_files, rules, s22_24, s26, s27, s28):
    try: f()
    except Exception as e: OUT.append((f.__name__, False, f"خود سنجش شکست: {type(e).__name__} {e}"))
for i, ok, why in OUT: print(("✓" if ok else "✗"), i, "·", why)
print(f"\n{sum(ok for _, ok, _ in OUT)} از {len(OUT)} درست")
sys.exit(0 if all(ok for _, ok, _ in OUT) else 1)
