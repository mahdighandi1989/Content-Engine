#!/usr/bin/env python3
"""نمونهٔ کامل خدمت محتوا: از سفارش تا بسته‌ای که به مشتری نشان می‌دهیم.

    python3 build.py [fa|ar]

سفارش در fa/ و ar/ است: order.json متن‌ها، client.txt حرف مشتری، job.json بستهٔ خریده‌شده، img/ شکل‌ها (drawings.py).
۱) همان سفارش، بی برچسب، با tools/pack.py بسته می‌شود؛ یعنی از همان دری می‌گذرد که سفارش پولی. گزارشش در verify/pack-<زبان>.txt می‌ماند.
۲) همان فایل‌ها با برچسب «نمونه‌کار» ساخته می‌شوند و در client/ می‌نشینند.
۳) دو نسخه خانه به خانه مقایسه می‌شوند: جز برچسب هیچ فرقی نباید باشد.
"""
import csv, html, io, json, re, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PACK = HERE.parents[1]
sys.path.insert(0, str(PACK / "tools"))
import content as C, guide, pack

T = {"fa": {"title": "سفارشی که مشتری داد", "msg": "پیام مشتری", "got": "آنچه خرید", "raw": "مشخصاتی که از کاتالوگ سازنده خواندیم", "code": "کد", "page": "صفحه", "spec": "مشخصات خام", "more": "برای متن دسته و کپشن‌ها",
            "buy": "بستهٔ «{package}»: {count}. تحویل {days} روز، {rounds} دور اصلاح.", "intro": "عددهای مشخصات از همین خط‌هاست. سرچشمهٔ هر محصول و توصیه‌های خودمان در صفحهٔ آخر products.pdf آمده است.",
            "mail": "نمونه‌کار: این پیام را همراه همین بسته می‌فرستیم. مشتری و فروشگاه فرضی‌اند."},
     "ar": {"title": "الطلب كما وصل من العميل", "msg": "رسالة العميل", "got": "ما اشتراه", "raw": "المواصفات كما قرأناها في كتالوج المصنّع", "code": "الرمز", "page": "الصفحة", "spec": "المواصفات الخام", "more": "للمنشورات",
            "buy": "الخدمة الأساسية مع ترقية المنشورات: {count}. التسليم خلال {days} أيام، ومراجعة واحدة.", "intro": "أرقام المواصفات من هذه الأسطر. ومصدر كل منتج ونصائحنا في الصفحة الأخيرة من products.pdf.",
            "mail": "نموذج عمل: نرسل هذه الرسالة مع الحزمة نفسها. العميل والمتجر افتراضيان."}}


def run(*a):
    r = subprocess.run([sys.executable, "-B", *map(str, a)], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stdout + r.stderr)
    return r.stdout


def order_pdf(lang, o, path):
    """برگهٔ سفارش: پیام مشتری، بستهٔ خریده‌شده و مشخصات خام هر محصول"""
    t, said = T[lang], (HERE / lang / "client.txt").read_text(encoding="utf-8")
    _, msg, raw, more = [x.strip().split("\n") for x in re.sub(r"\n[^\n]+\n-{5,}\n", "\n\f\n", said).split("\f")]
    want, days, rounds, _ = pack.promise(json.loads((HERE / lang / "job.json").read_text(encoding="utf-8")))
    n = pack.fa if lang == "fa" else str
    buy = t["buy"].format(package="استاندارد", count="، ".join(pack.many(lang, k, v) for k, v in want.items()), days=n(days), rounds=n(rounds))
    rows = [re.match(r"(\S+) \(ص ([^)]+)\): (?:(?:کد|الرمز) \1، )?(.*)", x).groups() for x in raw if re.match(r"\S+ \(ص ", x)]
    if len(rows) != len(o["products"]): sys.exit(f"{lang}: مشخصات {len(rows)} محصول از {len(o['products'])} در client.txt")
    E = html.escape
    s = C.head(o, t["title"]) + f"<p>{t['intro']}</p><h2>{t['msg']}</h2>" + '<div class="post">' + "".join(f"<p>{E(x)}</p>" for x in msg) + f"</div><h2>{t['got']}</h2><p>{E(buy)}</p>"
    s += f'<h2>{t["raw"]}</h2><p>{C.link(E(raw[0]))}</p><table class="src"><tr><th>{t["code"]}</th><th>{t["page"]}</th><th>{t["spec"]}</th></tr>' + "".join(f'<tr><td dir="ltr" style="width:30mm">{E(a)}</td><td style="width:16mm">{E(b)}</td><td>{E(c)}</td></tr>' for a, b, c in rows) + "</table>"
    C.pdf(s + f'<h2>{t["more"]}</h2><table class="src">' + "".join("<tr><th style='width:30mm'>{}</th><td>{}</td></tr>".format(*map(E, x.split(": ", 1))) for x in more) + "</table>", path)


def import_guide(lang, o, path):
    """همان راهنمای وارد کردن، با برچسب"""
    md = (PACK / "client-guide" / f"import-{lang}.md").read_text(encoding="utf-8")
    C.pdf(f'<!doctype html><html lang="{lang}" dir="rtl"><meta charset="utf-8"><link rel="stylesheet" href="{(PACK / "tools/page.css").as_uri()}"><body class="guide"><span class="label">{o["label"]}</span>{guide.convert(md, PACK / "client-guide")}', path)


def same(lang, paid, shown, label):
    """خانه به خانه: نسخهٔ پولی و نسخهٔ برچسب‌دار"""
    cells = 0
    if paid.namelist() != shown.namelist(): sys.exit(f"{lang}: فهرست فایل‌ها یکی نیست")
    for n in (x for x in paid.namelist() if x.endswith(".csv")):
        a, b = (list(csv.reader(io.StringIO(z.read(n).decode("utf-8-sig")))) for z in (paid, shown))
        if len(a) != len(b): sys.exit(f"{lang} {n}: {len(a)} و {len(b)} سطر")
        for x, y in zip(a, b):
            if len(x) != len(y) or any(p != q and q not in (label + " > " + p, label + ": " + p) for p, q in zip(x, y)): sys.exit(f"{lang} {n}: فرقی جز برچسب در {x[:3]}")
            cells += len(x)
    return cells


def build(lang):
    out, o = HERE / "client", json.loads((HERE / lang / "order.json").read_text(encoding="utf-8")); out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        paid, shown = Path(tmp) / "paid", Path(tmp) / "shown"
        for d in (paid, shown): shutil.copytree(HERE / lang, d, ignore=shutil.ignore_patterns("out"))
        (paid / "order.json").write_text(json.dumps({k: v for k, v in o.items() if k not in ("label", "note")}, ensure_ascii=False), encoding="utf-8")
        said = run(PACK / "tools/pack.py", paid); run(PACK / "tools/content.py", shown)
        import_guide(lang, o, shown / "out/import-guide.pdf")
        with zipfile.ZipFile(paid / "out/delivery.zip") as p, zipfile.ZipFile(out / f"CoffeeShop-{lang}.zip", "w", zipfile.ZIP_DEFLATED) as z:
            for n in p.namelist(): z.write(shown / "out" / n, n)
        with zipfile.ZipFile(paid / "out/delivery.zip") as p, zipfile.ZipFile(out / f"CoffeeShop-{lang}.zip") as z: cells = same(lang, p, z, o["label"])
        for n in ("products.pdf", "products.xlsx", "shop-content.pdf"): shutil.copy(shown / "out" / n, out / n.replace(".", f"-{lang}."))
        (out / f"message-{lang}.txt").write_text(T[lang]["mail"] + "\n\n" + (paid / "out/message.txt").read_text(encoding="utf-8"), encoding="utf-8")
        said = "\n".join(re.sub(r"\S*/paid", f"<{lang}>", x) for x in said.split("\n"))
        (HERE / "verify" / f"pack-{lang}.txt").write_text(said + f"مقایسه با نسخهٔ نمایشی: {cells} خانهٔ CSV، جز برچسب «{o['label']}» یکی است\n", encoding="utf-8")
    order_pdf(lang, o, out / f"order-{lang}.pdf")
    print(f"{lang}: " + "، ".join(sorted(x.name for x in out.glob(f"*{lang}.*"))) + f" · {cells} خانه یکی است")


if __name__ == "__main__":
    for x in sys.argv[1:] or ["fa", "ar"]: build(x)
