# -*- coding: utf-8 -*-
"""پک کارلنسر را با CONTRACT.md می‌سنجد (شرط‌های ۱ تا ۱۵ و ۱۹)، با باز کردن خود فایل‌ها.

اجرا:  python3 tools/check.py      نیاز: openpyxl و pdftotext (بستهٔ poppler-utils)
خروجی غیر صفر یعنی دست‌کم یک شرط برقرار نیست.
"""
import csv
import html
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
RATE = 291_206
STEPS = {"۵ محصول": 5, "۲۰ محصول": 20, "۵۰ محصول": 50, "۱۰۰ محصول": 100, "ماهانه": 150}
LATIN = str.maketrans("۰۱۲۳۴۵۶۷۸۹", "0123456789")
fails = 0


def num(s):
    return int(re.sub(r"[٬,]", "", s).translate(LATIN))


def amounts(s):
    return [num(x) for x in re.findall(r"[۰-۹]{1,3}(?:٬[۰-۹]{3})+", s)]


def squash(s):
    """متن PDF نیم‌فاصله و شکل حرف‌ها را عوض می‌کند؛ فقط خود حرف‌ها مقایسه می‌شوند"""
    s = unicodedata.normalize("NFKC", s).replace("ي", "ی").replace("ك", "ک")
    return re.sub(r"[^\u0621-\u06cc0-9A-Za-z]", "", s.translate(LATIN))


def ok(no, cond, note):
    global fails
    fails += not cond
    print(("✅" if cond else "❌"), no, note)


def tables(md):
    out, cur = [], []
    for line in md.splitlines() + [""]:
        if line.startswith("|"):
            cur.append([c.strip().strip("*") for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))])
        elif cur:
            out.append(cur)
            cur = []
    return out


listing = (ROOT / "listing.md").read_text(encoding="utf-8")
replies = (ROOT / "replies.md").read_text(encoding="utf-8")
customer = listing.split("## عنوان", 1)[1].split("\n---\n", 1)[0]
own = listing.replace(customer, "")

# ---- آگهی
short = re.search(r"\*\*عنوان کوتاه:\*\* (.+)", customer)
ok("۱", bool(short) and len(short.group(1)) <= 50, f"عنوان کوتاه {len(short.group(1)) if short else 0} نویسه")

grid = {}
for t in tables(customer):
    head, body = t[0], {r[0]: r[1:] for r in t[2:]}
    price = next((v for k, v in body.items() if k.startswith("قیمت")), None)
    count = next((v for k, v in body.items() if k.startswith("تعداد محصول")), None)
    time = next((v for k, v in body.items() if k.startswith("زمان")), None)
    for i, name in enumerate(head[1:]):
        if not price:
            continue
        key = "ماهانه" if "ماهانه" in name else f"{count[i]} محصول" if count else name
        grid[key] = {"tier": name, "price": (amounts(price[i]) or [0])[0], "time": time[i] if time else ""}
ok("۲", set(STEPS) <= set(grid), "پله‌ها: " + "، ".join(grid))
off = {k: abs(grid[k]["price"] / (d * RATE) - 1) for k, d in STEPS.items() if k in grid}
ok("۳", len(off) == 5 and max(off.values()) < 0.02, "بیشترین فاصله با نرخ: " + (f"{max(off.values()):.1%}" if off else "–"))
first = grid.get("۵ محصول", {})
ok("۴", first.get("time") == "۲ روز" and all(v["time"] for v in grid.values()), "زمان‌ها: " + "، ".join(v["time"] for v in grid.values()))
tiers = {v["tier"]: v["price"] / RATE for v in grid.values()}
ok("۵", {"پایه", "استاندارد", "کامل"} <= set(tiers) and all(20 <= tiers.get(t, 0) <= 50 for t in ("استاندارد", "کامل")),
   "دلار هر سطح: " + "، ".join(f"{k} {v:.1f}" for k, v in tiers.items()))
start = re.search(r"\*\*شروع قیمت:\*\* ([۰-۹٬]+)", customer)
ok("۶", bool(start) and num(start.group(1)) == first.get("price"), f"شروع قیمت {start.group(1) if start else '–'}")
bad = [w for w in ("دلار", "$", "بهترین", "ارزان‌ترین", "بی‌نظیر", "تضمین") if w in customer]
ok("۷", not bad, "واژهٔ نامجاز در متن مشتری: " + ("، ".join(bad) or "هیچ"))
ok("۸", "ریسک اصلی: قیمت" in own and "BUYERS.md" in own, "ریسک قیمت بیرون از متن مشتری")

# ---- پاسخ‌ها
heads = re.findall(r"^## (.+)$", replies, flags=re.M)
need = ("انبوه", "آزمایشی", "تخفیف")
ok("۹", len(heads) >= 12 and all(any(n in h for h in heads) for n in need), f"{len(heads)} موقعیت")
free = re.sub(r"\[[^\]]*\]", "", replies)
stray = sorted(set(amounts(free)) - set(amounts(customer)))
ok("۱۰", not stray, "مبلغ بی‌پشتوانه در پاسخ‌ها: " + ("، ".join(f"{x:,}" for x in stray) or "هیچ"))

# ---- نمونه‌ها
shops = sorted((ROOT / "samples").iterdir())
problems, same, pdfs, n = [], [], [], 0
for d in shops:
    rows = list(csv.DictReader(open(d / "products-woocommerce.csv", encoding="utf-8-sig")))
    main = {r["SKU"]: r for r in rows if r["Type"] != "variation"}
    ws = load_workbook(d / "products.xlsx").worksheets[0]
    cols = [c.value for c in ws[1]]
    xl = {r[0]: dict(zip(cols, r)) for r in ws.iter_rows(min_row=2, values_only=True)}
    pdf = squash(subprocess.run(["pdftotext", str(d / "delivery.pdf"), "-"], capture_output=True, text=True, check=True).stdout)
    n += len(main)
    if set(main) != set(xl) or len(main) != 3:
        same.append(d.name)
    for sku, r in main.items():
        x = xl.get(sku, {})
        text = html.unescape(re.sub(r"<[^>]+>", " ", " ".join([r["Description"], r["Short description"]] + [f"{r.get(f'Attribute {i} name') or ''} {r.get(f'Attribute {i} value(s)') or ''}" for i in range(1, 8)])))
        t, m = r["Meta: rank_math_title"], r["Meta: rank_math_description"]
        faq = [q for q in str(x.get("سؤال‌های متداول") or "").split("\n") if q.rstrip().endswith("؟")]
        tests = {"عنوان سئو": 25 <= len(t) <= 60, "متا": 110 <= len(m) <= 160, "۳۰۰ کلمه": len(text.split()) >= 300, "جدول": "<table" in r["Description"],
                 "۳ سؤال": len(faq) == 3 and all(squash(q) in squash(text) for q in faq), "دسته": ">" in r["Categories"], "برچسب": bool(r["Tags"]),
                 "۳ متن تصویر": all(x.get(f"متن تصویر {i}") for i in "۱۲۳"), "کپشن": bool(x.get("کپشن اینستاگرام"))}
        problems += [f"{sku}: {k}" for k, v in tests.items() if not v]
        if (r["Name"], t, m) != (x.get("نام محصول"), x.get("عنوان سئو"), x.get("توضیح متا")):
            same.append(sku)
        if squash(r["Name"]) not in pdf:
            pdfs.append(sku)
    if not any(w in pdf for w in map(squash, ("ساختگی", "فرضی"))):
        pdfs.append(d.name + ": نگفته ساختگی است")
ok("۱۱", len(shops) == 3 and n == 9, f"{len(shops)} فروشگاه، {n} محصول، ۹ فایل باز شد")
ok("۱۲", not problems, "کمبود: " + ("، ".join(problems) or "هیچ"))
ok("۱۳", not same, "ناهمخوانی CSV و XLSX: " + ("، ".join(same) or "هیچ"))
ok("۱۴", not pdfs, "کمبود PDF: " + ("، ".join(pdfs) or "هیچ"))

# ---- نمایش در خط راست‌به‌چپ
FA_ = "\u0621-\u064a\u066e-\u06d3"
FLIP = (re.compile(rf"[A-Za-z][^{FA_}]*،[^{FA_}A-Za-z]*[۰-۹]+\s+[{FA_}]"), re.compile(r"[A-Za-z]\++(?!\u200e|\+|[A-Za-z0-9])"))
flips = []
for d in shops:
    cells = [c for r in csv.reader(open(d / "products-woocommerce.csv", encoding="utf-8-sig")) for c in r]
    cells += [str(c) for r in load_workbook(d / "products.xlsx").worksheets[0].iter_rows(values_only=True) for c in r if c]
    lines = [x for c in cells for x in html.unescape(re.sub(r"<[^>]+>", "\n", c)).split("\n")]
    flips += sorted({m.group(0) for x in lines for rx in FLIP for m in [rx.search(x)] if m})

# ---- بهداشت
issue = []
for f in ROOT.rglob("*.md"):
    s = f.read_text(encoding="utf-8")
    issue += [f"{f.name}: {u}" for u in re.findall(r"\]\((\.{1,2}/[^)#]+)", s) if not (f.parent / u).exists()]
    issue += [f"{f.name}: جدول" for t in tables(s) if len({len(r) for r in t}) > 1]
    issue += [f"{f.name}: خصوصی {x}" for x in re.findall(r"[\w.+-]+@[\w-]+\.\w+|\b09\d{9}\b|(?:drive|docs|mail)\.google\.com|t\.me/\w+", s)]
ok("۱۵", not issue, "لینک، جدول یا دادهٔ خصوصی: " + ("، ".join(issue) or "هیچ"))

ok("۱۹", not flips, "جابه‌جایی لاتین و عدد: " + ("، ".join(flips) or "هیچ"))

print("\nهمهٔ ۱۶ شرط برقرار است." if not fails else f"\n{fails} شرط برقرار نیست.")
sys.exit(bool(fails))
