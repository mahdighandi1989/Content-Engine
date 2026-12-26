#!/usr/bin/env python3
"""فهرست همهٔ فایل‌های سه نمونه‌کار، هر کدام با مسیر و کاربرد. در FILES.md می‌نویسد؛ فایلی که کاربردش اینجا نیست، خطاست.

    python3 files.py
"""
import json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
L = {"fa": "فارسی", "ar": "عربی", "en": "انگلیسی"}
names = {(l, p["sku"]): p["name"] for l in ("fa", "ar") for p in json.loads((HERE / f"2-coffee-shop/{l}/order.json").read_text(encoding="utf-8"))["products"]}
DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
GUARD = {"dayloss": "سقف زیان روزانه", "totalloss": "سقف زیان کل", "spread": "سقف اسپرد", "wait": "صبر برای اسپرد کمتر", "night": "ساعت ورود شبانه", "friday": "بستن در عصر جمعه", "breakeven": "حد ضرر به نقطهٔ ورود",
         "target": "حد سود", "fixed": "حجم ثابت با سقف حجم", "fixed5": "حجم ثابت", "sell": "فقط فروش", "tiny": "حساب ۱۰۰ دلاری", "bad": "ورودی نادرست، ربات نباید شروع کند", "norestart": "بی خاموش شدن، برای مقایسه با restart",
         "restart": "خاموش و روشن شدن وسط معامله", "money": "برداشت و واریز پول", "foreign": "معامله‌ای که مال ربات نیست", "netting": "حساب تک‌پوزیشنی", "refuse": "رد شدن سفارش به دست کارگزار", "lost": "گم شدن جواب کارگزار", "buttons": "دکمه‌های پنل", "empty": "شروع پیش از آماده شدن حساب و قیمت"}
NEXT = {"next-h4": "نمودار چهارساعته", "next-channel-40": "کانال ۴۰، خروج ۱۳", "next-channel-100": "کانال ۱۰۰، خروج ۳۳", "next-exit-30": "کانال خروج ۳۰", "next-no-trend": "بی شرط روند", "next-stop-2": "حد ضرر دو برابر ATR"}
PART = {"": "منحنی موجودی و سرمایه", "-hst": "ساعت، روز و ماه ورودها", "-mfemae": "بیشترین سود و زیان هر معامله در راه", "-holding": "مدت نگه‌داری"}
G, S, E = "1-gold-robot/", "2-coffee-shop/", "3-coffee-reel/"
RULES = [
    ("README.md", "صفحهٔ اول: هر نمونه چیست و به مشتری چه بدهید"), ("FILES.md", "همین فهرست"), ("files.py", "این فهرست را می‌سازد"), ("CONTRACT.md", "«تمام‌شده» یعنی چه؛ پیش از تولید نوشته شد"), ("features.json", "۲۵ شرط با شاهد هر کدام"), ("SELFCHECK.md", "خودآزمایی روی رونوشت تازه از گیت‌هاب"),
    (G + r"client/GoldChannel-(fa|ar)\.zip", "**بستهٔ کامل تحویل**، {0}"), (r"\d-[\w-]+/client/message-(fa|ar)\.txt", "پیام تحویل، {0}"), (G + r"client/report-(fa|ar)\.pdf", "گزارش بک‌تست، {0}"), (G + r"client/guide-(fa|ar)\.pdf", "راهنمای نصب و استفاده، {0}"),
    (G + r"client/order-sheet-(fa|ar)\.pdf", "برگهٔ سفارش و قاعده‌های ربات، {0}"), (G + r"client/design-(fa|ar)\.pdf", "دفتر ۶۴ حالت سنجیده‌شده، {0}"), (G + r"screenshots/panel-(fa|ar|en)\.png", "پنل ربات در آزمون تصویری متاتریدر، {0}"),
    (G + r"screenshots/buttons-(fa|ar|en)\.png", "دکمه‌ها پیش و پس از کلیک، {0}"), (G + r"screenshots/tester-window-fa\.png", "پنجرهٔ کامل آزمون تصویری"),
    (G + r"source/GoldChannel_(fa|ar|en)\.mq5", "کد منبع ربات، {0}؛ این فایل را کامپایل کنید"), (G + r"source/GoldChannel_Tests\.mq5", "آزمون واحد تابع‌ها"), (G + r"source/GoldChannel_Checks\.mq5", "همان ربات با مزاحمت ساختگی، برای آزمون محافظ‌ها"),
    (G + r"source/GoldChannel/Core\.mqh", "تابع‌های حساب: سیگنال، حجم، حد ضرر، ساعت"), (G + r"source/GoldChannel/Main\.mqh", "منطق ورود، خروج و محافظ‌ها"), (G + r"source/GoldChannel/Panel\.mqh", "پنل روی نمودار"), (G + r"source/GoldChannel/Lang_(fa|ar|en)\.mqh", "نام ورودی‌ها و نوشته‌های پنل، {0}"),
    (G + r"robot/GoldChannel_(fa|ar|en)\.ex5", "ربات آمادهٔ نصب، {0}"), (G + "robot/SHA256SUMS", "اثر انگشت سه ربات و فایل تنظیم؛ در همان پوشه با sha256sum -c سنجیده می‌شود"), (G + r"settings/GoldChannel\.set", "تنظیم اصلی"),
    (G + r"settings/protections/(\w+)\.set", lambda m: "تنظیم آزمون: " + GUARD[m[1]]), (G + r"settings/stress/([\w-]+)\.set", lambda m: "تنظیم همسایه: " + NEXT[m[1]]),
    (G + r"tester-reports/GoldChannel-(\d{4})-(\d{4})\.htm", "گزارش دست‌نخوردهٔ متاتریدر، {1} تا {2}؛ با مرورگر باز کنید"), (G + r"tester-reports/GoldChannel-(\d{4})-(\d{4})(-\w+)?\.png", lambda m: f"نمودار همان گزارش، {m[1]} تا {m[2]}: " + PART[m[3] or ""]),
    (G + r"tester-reports/protections\.zip", "گزارش و سیاههٔ متاتریدر برای هر آزمون محافظ"), (G + r"tester-reports/languages\.zip", "همان دو دوره با نسخهٔ فارسی و عربی ربات"), (G + r"tester-reports/stress\.zip", "گزارش‌های فشار: هزینهٔ دو برابر، تأخیر، تنظیم‌های همسایه، تیک واقعی"),
    (G + r"results/compare-(\d{4})-(\d{4})\.csv", "تک‌تک معامله‌ها کنار محاسبهٔ جدای پایتون، {1} تا {2}"), (G + r"results/compare-(\d{4})-(\d{4})\.json", "خلاصهٔ همان مقایسه، {1} تا {2}"), (G + r"results/freeze\.json", "کد کی قفل شد، پیش از دیدن دورهٔ دوم"),
    (G + r"results/protections\.json", "نتیجهٔ هر آزمون محافظ"), (G + r"results/version-1\.01\.csv", "نسخهٔ ۱٫۰۱ کنار نسخهٔ ۱٫۰۰، گزارش به گزارش"), (G + r"results/unit-tests\.txt", "خروجی آزمون واحد"), (G + r"design/design-(fa|ar)\.md", "متن دفتر ۶۴ حالت، {0}"), (G + r"design/variants\.csv", "همان ۶۴ حالت برای اکسل"),
    (G + r"docs/guide-(fa|ar)\.md", "متن ویرایش‌پذیر راهنما، {0}"), (G + r"docs/order-sheet-(fa|ar)\.md", "متن ویرایش‌پذیر برگهٔ سفارش، {0}"), (r"\d-[\w-]+/verify/README\.md", "راه تکرار آزمون‌ها، قدم به قدم"),
    *[(G + "verify/" + re.escape(k), v) for k, v in {"MakeSymbol.mq5": "نماد آزمون را در متاتریدر می‌سازد", "tester.ini": "تنظیم متاتریدر برای اجرای اصلی", "data.py": "دادهٔ خام را به قالب متاتریدر می‌برد", "design.py": "۶۴ حالت را می‌سنجد و یکی را با قاعدهٔ قرارداد انتخاب می‌کند", "model.py": "حساب جدای معامله‌ها در پایتون",
      "settings.py": "همهٔ فایل‌های تنظیم را از روی کد می‌نویسد", "judge.py": "محافظ‌ها را از روی گزارش متاتریدر داوری می‌کند", "compare.py": "معامله‌های متاتریدر را با پایتون می‌سنجد", "versions.py": "گزارش‌های دو نسخهٔ ربات را معامله به معامله می‌سنجد", "report.py": "گزارش متاتریدر را می‌خواند", "draw.py": "نمودارهای گزارش مشتری", "client_text.py": "متن گزارش مشتری", "client_report.py": "گزارش مشتری را می‌سازد", "cover.py": "عکس اول نمونه‌کار را از گزارش متاتریدر می‌سازد", "make_client.py": "بستهٔ مشتری را می‌سازد"}.items()],
    (S + r"client/CoffeeShop-(fa|ar)\.zip", "**بستهٔ کامل تحویل**، {0}"), (S + r"client/products-(fa|ar)\.pdf", "همهٔ محصول‌ها برای خواندن، {0}"), (S + r"client/products-(fa|ar)\.xlsx", "همان متن‌ها در اکسل، {0}"), (S + r"client/shop-content-fa\.pdf", "متن دسته و ۱۰ کپشن، فارسی"), (S + r"client/shop-content-ar\.pdf", "۱۰ منشور، عربی"),
    (r"\d-[\w-]+/client/order-(fa|ar)\.pdf", "سفارش، همان‌طور که از مشتری می‌رسد، {0}"), (r"\d-[\w-]+/screenshots/cover-(fa|ar)\.jpg", "**عکس اول نمونه‌کار**، {0}"),
    *[(S + rf"screenshots/{k}-(fa|ar)\.jpg", v + "، {0}") for k, v in {"shop": "صفحهٔ فروشگاه، پس از وارد کردن همان فایل‌ها", "product": "یک صفحهٔ محصول، کامل", "phone": "همان متن روی گوشی", "category": "صفحهٔ دسته با متنش", "posts": "سه پست با کپشن بسته", "import": "پیشخوان ووکامرس، درست پس از وارد کردن"}.items()],
    (S + r"(fa|ar)/order\.json", "متن اصلی همهٔ محصول‌ها، {0}؛ هر ویرایش این‌جاست"), (S + r"(fa|ar)/client\.txt", "پیام مشتری و مشخصات خام محصول‌ها، {0}"), (E + r"(fa|ar)/client\.txt", "پیام مشتری، {0}"), (r"\d-[\w-]+/(fa|ar)/job\.json", "بستهٔ خریداری‌شده، {0}"), (S + r"(fa|ar)/img/(.+)\.jpg", lambda m: f"شکل ساده‌شدهٔ «{names[m[1], m[2]]}»، {L[m[1]]}"),
    (S + r"build\.py", "بسته و PDFها را از نو می‌سازد"), (S + r"drawings\.py", "شکل محصول‌ها را از اندازه‌های کاتالوگ می‌کشد"), (S + r"ar-skus\.json", "کد پنج محصول نسخهٔ عربی"), (S + r"photos/CREDITS\.md", "سه عکس آزاد با پروانه و لینک؛ و آنچه نیاوردیم"), (S + r"photos/.+\.jpg", "عکس آزاد پست‌ها"),
    *[(S + "verify/" + re.escape(k), v) for k, v in {"sources.csv": "سرچشمهٔ هر عدد: کاتالوگ یا سایت سازنده", "check_sources.py": "عددهای متن را با همان جدول می‌سنجد", "import-fa.txt": "نتیجهٔ وارد کردن در ووکامرس، فارسی", "import-ar.txt": "نتیجهٔ وارد کردن در ووکامرس، عربی", "shop.php": "فایل‌ها را در ووکامرس وارد و خانه به خانه مقایسه می‌کند", "shop.js": "عکس صفحه‌های فروشگاه را می‌گیرد", "photos.js": "عکس اول و پست‌ها را می‌چیند"}.items()],
    (r"\d-[\w-]+/verify/pack-(fa|ar)\.txt", "همین سفارش، بی برچسب، از راه سفارش پولی گذشت؛ {0}"),
    (E + r"client/CoffeeReel-(fa|ar)\.zip", "**بستهٔ کامل تحویل**، {0}"), (E + r"client/reel-(fa|ar)\.mp4", "ویدئوی عمودی، {0}"), (E + r"client/reel-wide-(fa|ar)\.mp4", "نسخهٔ افقی، {0}"), (E + r"client/cover-(fa|ar)\.jpg", "کاور، {0}"), (E + r"client/subtitles-(fa|ar)\.srt", "زیرنویس جدا، {0}"),
    (E + r"client/caption-(fa|ar)\.txt", "کپشن و برچسب‌ها، {0}"), (E + r"client/shot-plan-(fa|ar)\.pdf", "متن و نقشهٔ نماها، {0}"), (E + r"screenshots/storyboard-(fa|ar)\.jpg", "نماها در یک ردیف، {0}"),
    (E + r"(fa|ar)/v60/reel\.json", "متن اصلی ریلز، {0}؛ هر ویرایش این‌جاست"), (E + r"(fa|ar)/v60/voice\.wav", "صدای خام، {0}؛ بی آن، ساخت دوباره درخواست پولی می‌خواهد"), (E + r"(fa|ar)/v60/scene1\.jpg", "صحنهٔ اول، ساختهٔ هوش مصنوعی"), (E + r"(fa|ar)/v60/photo-.+\.jpg", "عکس آزاد، به‌جای عکس مشتری"), (E + r"(fa|ar)/v60/card-\d\.png", "کارت دستور، ساختهٔ خودمان، {0}"),
    (E + r"JUDGE\.md", "داوری شش ریلز قبلی"), (E + r"CREDITS\.md", "سرچشمهٔ عکس‌ها، صدا و هر عدد دستور"), (E + r"build\.py", "همه را از نو می‌سازد، بی درخواست پولی"), (E + r"cards\.js", "کارت‌های دستور را می‌کشد"), (E + r"pictures\.js", "عکس اول نمونه‌کار را می‌چیند"),
    *[(E + "verify/" + re.escape(k), v) for k, v in {"check.py": "همهٔ فایل‌ها را باز می‌کند و می‌سنجد", "measure.py": "هر هشت ریلز را اندازه می‌گیرد", "measures.csv": "همان اندازه‌ها", "end-cards.jpg": "کارت پایانی شش ریلز قبلی، پیش و پس از اصلاح ابزار"}.items()],
    (E + r"verify/heard-(fa|ar)\.txt", "آنچه مدل شنونده از صدا نوشت، {0}"), (E + r"verify/shots-(fa|ar)\.json", "ثانیه و تصویر هر نما، {0}"), (E + r"verify/approval-(fa|ar)\.pdf", "نقشه‌ای که پیش از ساخت برای تأیید می‌رود، {0}"),
]


def use(path):
    for pat, text in RULES:
        m = re.fullmatch(pat, path)
        if m: return (text(m) if callable(text) else text.format(L.get(m[1], m[1]) if m.groups() else "", *m.groups())).translate(DIGITS if "20" in path and "tester-reports" in path or "compare" in path else {})
    sys.exit(path + ": کاربردش در files.py نیست")


def files():
    """آنچه در گیت هست یا می‌آید؛ نه فایل‌های کنارگذاشته"""
    out = subprocess.run(["git", "ls-files", "-z", "-c", "-o", "--exclude-standard"], cwd=HERE, capture_output=True, text=True, check=True).stdout
    return sorted({x for x in out.split("\0") if x and (HERE / x).exists()} | {"FILES.md"}, key=lambda x: (x.count("/") > 0, str(Path(x).parent), x))


if __name__ == "__main__":
    rows, last = [], None
    for x in files():
        d = str(Path(x).parent)
        if d != last: rows += ["", f"## `docs/shelf/service-offer/portfolio/{'' if d == '.' else d + '/'}`", "", "| فایل | کاربرد |", "|---|---|"]; last = d
        rows.append(f"| [`{Path(x).name}`](./{x}) | {use(x)} |")
    n = sum(x.startswith("| [") for x in rows)
    (HERE / "FILES.md").write_text(f"# فهرست همهٔ فایل‌ها، با مسیر و کاربرد\n\n{n} فایل. آنچه به مشتری می‌دهید در پوشه‌های `client/` و `screenshots/` است؛ بقیه پشت صحنه. این صفحه را [`files.py`](./files.py) می‌سازد." + "\n" + "\n".join(rows) + "\n", encoding="utf-8")
    print(n, "فایل")
