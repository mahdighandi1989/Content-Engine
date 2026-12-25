# -*- coding: utf-8 -*-
"""پک گیریح را با CONTRACT.md می‌سنجد (شرط‌های ۱ تا ۱۴)، با باز کردن خود فایل‌ها.

اجرا:  python3 tools/check.py            نیاز: trimesh، pillow، pypdf و prusa-slicer (حدود یک دقیقه)
       python3 tools/check.py --quick    همان، بی شرط ۳ (برش در اسلایسر)؛ برای وسط کار، نه برای تحویل
خروجی غیر صفر یعنی دست‌کم یک شرط برقرار نیست.
"""
import json
import re
import sys
import tempfile
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image
from pypdf import PdfReader

from measure import mesh_facts, one

ROOT = Path(__file__).resolve().parent.parent
RULE = "https://cults3d.com/en/pages/filtering-ai-generated-designs"
FA = re.compile("[\u0600-\u06ff]")
read = lambda n: (ROOT / n).read_text(encoding="utf-8")
fails = 0


def ok(no, bad, note):
    """bad: فهرست ایرادها؛ خالی یعنی شرط برقرار است"""
    global fails
    fails += bool(bad)
    print("❌" if bad else "✅", no, note if not bad else "؛ ".join(map(str, bad))[:700])


def listings(md):
    out = []
    for part in md.split("**Title**")[1:]:
        title, text, tags = re.findall(r"```text\n(.*?)\n```", part, re.S)[:3]
        out.append({"title": title, "text": text, "tags": tags.split(", "), "pics": re.findall(r"\(\./images/([\w-]+)\.jpg\)", part),
                    "price": float(re.search(r"Price: \*\*\$([\d.]+)\*\*", part).group(1)), "meta": re.search(r"^Price: .*$", part, re.M).group(0)})
    return out


# ---- STL: همان‌جا باز و برش داده می‌شود
stls = sorted((ROOT / "stl").glob("*.stl"))
QUICK = "--quick" in sys.argv
with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(4) as pool:
    now = dict(pool.map(lambda f: (f.name, mesh_facts(f)) if QUICK else one(f, tmp), stls))
saved = json.loads(read("stl/specs.json"))
bundle_md, single_md, price_md, flag_md = (read(n) for n in ("01-bundle-listing.md", "02-single-listings.md", "03-pricing.md", "04-ai-flag.md"))
bundles, singles = listings(bundle_md), listings(single_md)
everything = bundles + singles

ok("۱", [n for n, r in now.items() if not r["watertight"] or r["bodies"] != 1] + ([] if len(now) == 13 else [f"{len(now)} فایل"]), "۱۳ فایل بسته و یک‌تکه")
dims = [" x ".join(f"{x:g}" for x in r["size_mm"]) + " mm" for r in now.values()]
bad = [f"بزرگ‌تر از میز: {n}" for n, r in now.items() if max(r["size_mm"][:2]) > 180]
bad += [f"اندازهٔ تکی {i + 1}" for i, (s, d) in enumerate(zip(singles, dims)) if f"- Size: {d}" not in s["text"]]
bad += [f"اندازهٔ باندل {i + 1}" for b in bundles for i, d in enumerate(dims) if not re.search(rf"^{i + 1}\. .*: {re.escape(d)}$", b["text"], re.M)]
ok("۲", bad, "اندازه‌های آگهی با فایل‌ها یکی است")
bad = ["با --quick سنجیده نشد"] if QUICK else [f"{n}: {r['warnings'] or 'ساپورت'}" for n, r in now.items() if r["supports"] or r["warnings"]]
bad += [f"{n}: گرم یا زمان با specs.json نمی‌خواند" for n, r in now.items() if not QUICK and (r["pla_g"], r["minutes"]) != (saved[n]["pla_g"], saved[n]["minutes"])]
ok("۳", bad, "۱۳ فایل بی‌خطا و بدون ساپورت برش خورد؛ گرم و زمان همان است")

# ---- متن آگهی‌ها
bad = [] if (len(bundles), len(singles)) == (2, 13) else [f"{len(bundles)} باندل و {len(singles)} تکی"]
for x in everything:
    n = x["title"][:30]
    bad += [f"{n}: عنوان {len(x['title'])}"] * (len(x["title"]) > 100) + [f"{n}: برچسب"] * (not 10 <= len(x["tags"]) <= 20 or len(set(x["tags"])) != len(x["tags"]))
    bad += [f"{n}: تصویر {p}" for p in x["pics"] if not (ROOT / "images" / f"{p}.jpg").exists()] + [f"{n}: بی‌تصویر"] * (not x["pics"])
    bad += [f"{n}: دسته یا مجوز"] * (not all(k in x["meta"] for k in ("Category:", "Licence:", "Made with AI")))
ok("۴", bad, "۲ باندل و ۱۳ تکی، کامل")
ok("۵", [x["title"][:30] for x in everything if FA.search(x["title"] + x["text"] + "".join(x["tags"]))], "جعبه‌های کپی فقط انگلیسی")
cut = max([int(d.translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹", "0123456789"))) for d in re.findall(r"([۰-۹]+)٪ تخفیف شروع", price_md)] or [0])
ok("۶", [f"{b['price']}" for b in bundles if not 20 <= b["price"] <= 50 or b["price"] * (1 - cut / 100) < 20] + ["تخفیف شروع پیدا نشد"] * (not cut),
   f"باندل‌ها {bundles[0]['price']:g} و {bundles[1]['price']:g} دلار؛ با {cut}٪ تخفیف {bundles[0]['price'] * (1 - cut / 100):.2f}")
ok("۷", [b["title"][-14:] for b in bundles if not ("any two" in b["text"].split("\n\n")[0] and "guide" in b["text"].split("\n\n")[0])], "تمایز در بند اول باندل")
say = ("Parametric design in code", "AI assistant", "renders of the actual STL", "not photos")
ok("۸", [f"{x['title'][:30]}: {s}" for x in everything for s in say if s not in x["text"]], "افشای کد، دستیار AI و رندر در هر ۱۵ متن")
ok("۹", [n for n, md in (("01", bundle_md), ("02", single_md)) for top in [md.split("```", 1)[0]] if not ("ریسک فیلتر" in top and "No AI" in top and RULE in top)], "ریسک فیلتر بالای هر دو فایل")
claim = re.compile(r"\b(authentic|guarantee\w*|best|perfect\w*|test(ed)?[- ]print\w*|print[- ]tested|handmade|historic\w*|bestsell\w*)\b", re.I)
ok("۱۰", [f"{x['title'][:30]}: {m.group(0)}" for x in everything for m in [claim.search(x["title"] + " " + x["text"])] if m], "بی ادعای بی‌شاهد")

# ---- پرچم و قیمت
ok("۱۱", [w for w in ("روشن نکرده", "پیشنهاد") if w not in flag_md.split("\n## ", 2)[1]], "«روشن نکرده» و «پیشنهاد» در جواب کوتاه")
lines = [l for l in flag_md.splitlines() if "pages/no-ai" in l]
ok("۱۲", ["صفحهٔ no-ai نیامده"] * (not lines) + [l[:60] for l in lines if "اسکرپ" not in l or RULE in l] + ["لینک قانون افشا"] * (RULE not in flag_md), "no-ai فقط ضد اسکرپینگ")
ok("۱۳", [w for w in ("حجمی", "آگهی اصلی", "۰٫۶ تا ۱۴ دلار", "۸ تا ۱۸۰ دلار") if w not in price_md], "بازار حجمی، باندل اصلی، برآورد با عدد")

# ---- راهنما، تصویر، بهداشت
guide, bad = ROOT / "guide" / "girih-tile-guide.pdf", []
pages = len(PdfReader(guide).pages)
with zipfile.ZipFile(ROOT / "guide" / "girih-tile-guide.zip") as z:
    bad += ["ZIP خراب"] * bool(z.testzip()) + ["PDF داخل ZIP فرق دارد"] * (z.read("girih-tile-guide.pdf") != guide.read_bytes())
pics = sorted((ROOT / "images").glob("*.jpg"))
for p in pics:
    im = Image.open(p)
    im.load()
    bad += [f"{p.name}: {im.width} پیکسل"] * (im.width < 1200)
bad += [f"{len(pics)} تصویر"] * (len(pics) != 25)
for f in ROOT.rglob("*.md"):
    s = f.read_text(encoding="utf-8")
    bad += [f"{f.name}: {u}" for u in re.findall(r"\]\((\.{1,2}/[^)#]+)", s) if not (f.parent / u).exists()]
    rows = [(i, len(re.split(r"(?<!\\)\|", l))) for i, l in enumerate(s.splitlines()) if l.startswith("|")]
    bad += [f"{f.name}: جدول، خط {i + 1}" for (h, a), (i, b) in zip(rows, rows[1:]) if i == h + 1 and a != b]
    bad += [f"{f.name}: خصوصی" for _ in re.findall(r"[\w.+-]+@[\w-]+\.\w+|\b09\d{9}\b|(?:drive|docs|mail)\.google\.com", s)]
ok("۱۴", bad, f"راهنما {pages} صفحه، {len(pics)} تصویر، لینک‌ها و جدول‌ها سالم")

print("\nهمهٔ ۱۴ شرط برقرار است." if not fails else f"\n{fails} شرط برقرار نیست.")
sys.exit(bool(fails))
