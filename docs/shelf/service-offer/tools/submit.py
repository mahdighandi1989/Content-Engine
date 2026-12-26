#!/usr/bin/env python3
"""بستهٔ ثبت آگهی محتوای فروشگاه در کارلنسر، از روی متن آگهی و offer.json. چیزی ثبت نمی‌کند و جایی نمی‌فرستد.

    python3 tools/submit.py

پوشهٔ karlancer/submit-1-shop-content/ و zip همان را از نو می‌سازد. متن هر خانه همان جعبهٔ آگهی است؛ پس آن پوشه را دستی عوض نکن.
افزودنی‌ای که در offer.json تاریخ final ندارد در فرم نمی‌آید و فقط در NOT-YET-addons.txt نوشته می‌شود.
"""
import base64, html, json, re, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent; PACK = HERE.parent
sys.path.insert(0, str(HERE))
import content as C

SRC, OUT, SHOP = PACK / "karlancer/1-shop-content.md", PACK / "karlancer/submit-1-shop-content", PACK / "portfolio/2-coffee-shop"
SAMPLES = {"1-before-after.jpg": SHOP / "screenshots/cover-fa.jpg", "2-product-pages.pdf": None, "3-woocommerce-import.jpg": SHOP / "screenshots/import-fa.jpg",
           "4-category-and-captions.pdf": SHOP / "client/shop-content-fa.pdf", "5-fruit-shop.pdf": PACK / "samples/2-shop-content/fa/shop-content.pdf"}
IMAGES = {"2-category-page.jpg": (SHOP / "screenshots/category-fa.jpg", "صفحهٔ یک دسته، با متن دسته"), "4-on-phone.jpg": (SHOP / "screenshots/phone-fa.jpg", "همان متن‌ها روی گوشی"),      # با ۱ و ۳ بالا پنج تصویر می‌شود
          "5-captions.jpg": (SHOP / "screenshots/posts-fa.jpg", "سه کپشن از همان فروشگاه")}
fa = lambda n: str(n).translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹"))
toman = lambda n: fa(f"{n:,}".replace(",", "٬"))
both = lambda L: " و ".join(filter(None, ("، ".join(L[:-1]), L[-1])))
text = lambda f: subprocess.run(["pdftotext", str(f), "-"], capture_output=True, text=True).stdout


def boxes(md):
    """سرفصل → متن جعبه‌های کپی زیر آن"""
    d, h = {}, ""
    for x in re.finditer(r"^## ([^\n]+)$|```text\n(.*?)\n```", md, re.M | re.S):
        if x.group(1): h = x.group(1).strip(); d.setdefault(h, [])
        else: d.setdefault(h, []).append(x.group(2))
    return d


def rows(o):
    """ردیف‌های افزودنی، به شکل فرم: خدمت، مبلغ، روز، تأیید شده؟ درصدی‌ها برای بستهٔ پایه حساب می‌شود. تحویل سریع روز را کم می‌کند و راهنمای سایت برایش جایی نگفته، پس ردیف ندارد."""
    (base, *more), A = o["tiers"], o["addons"]
    has = lambda t: "، ".join([f"متن {fa(n)} دسته" if k == "متن دسته" else f"{fa(n)} {k}" for k, n in t["gets"].items()] + [f"{fa(t['revisions'])} دور اصلاح"])
    up = [(f"ارتقا به بستهٔ {t['name']}: جمعاً {has(t)}", t["price"] - base["price"], t["days"] - base["days"], True) for t in more]
    say = {"هر محصول اضافه": "یک محصول اضافه، با همان اقلام بسته", "ده کپشن اضافه": "ده کپشن اینستاگرام اضافه، با هشتگ", "دور اصلاح اضافه": "یک دور اصلاح اضافه برای بستهٔ پایه"}
    return up + [(say[a["name"]], a["price"] if "price" in a else base["price"] * a["percent"] // 100, a["days"], bool(a.get("final"))) for a in A if a["name"] in say]


def waiting(o):
    """متن افزودنی‌های تأییدنشده؛ خالی یعنی همه تأیید شده‌اند"""
    T, L = o["tiers"], [f"خدمت: {n}\nمبلغ: {p}\nروز بیشتر: {d}" for n, p, d, ok in rows(o) if not ok]
    by = lambda a, days="": "، ".join(f"{t['name']}{' ' + fa(t['fast']) + ' روزه' if days else ''} {toman(t['price'] * a['percent'] // 100)}" for t in T)
    again, fast = o["addons"][-2:]
    if not again.get("final"): L[-1] += f"\nبرای بسته‌های دیگر در پیام بگو: {by(again)} تومان"
    if not fast.get("final"): L.append(f"تحویل سریع: ردیف فرم ندارد، چون سایت روز افزودنی را به پایه اضافه می‌کند. در پیام بگو: {by(fast, 1)} تومان")
    return "هنوز پیشنهاد است. تا صاحب برنامه تأیید نکرده، هیچ‌کدام را در فرم وارد نکن.\n\n" + "\n\n".join(L) if L else ""


def fields(B, o):
    """نام فایل → متنش"""
    base, form = o["tiers"][0], [r for r in rows(o) if r[3]]
    f = {"01-title.txt": B["عنوان"][0], "01-title-short.txt": B["عنوان کوتاه"][0], "02-category.txt": "\n".join(["اول این: " + B["دسته"][0], "اگر نبود: " + B["دسته"][1]]),
         "05-base-budget.txt": f"مبلغ، تومان: {base['price']}\nروز: {base['days']}\nشرح: {B['بودجهٔ پایه'][0]}", "06-description.txt": B["توضیح"][0], "06-description-short.txt": B["توضیح کوتاه"][0],
         "07-deliverables.txt": B["تحویلی‌ها"][0], "08-needed-from-buyer.txt": B["چیزهایی که کارفرما باید بدهد"][0],
         "09-addons.txt": "\n\n".join(f"خدمت: {n}\nمبلغ، تومان: {p}\nروز بیشتر: {d}" for n, p, d, _ in form), "10-faq.txt": B["پرسش‌های پرتکرار"][0]}
    return {**f, **({"NOT-YET-addons.txt": waiting(o)} if waiting(o) else {})}


def names(md):
    """نام پنج نمونه، از فهرست پایین آگهی"""
    return {Path(u).name: n for n, u in re.findall(r"^\d\. \[(.+?)\]\((.+?)\)", md, re.M)}


def page(B, o, md):
    E, n, base, form, off = html.escape, [0], o["tiers"][0], [r for r in rows(o) if r[3]], [a["name"].removeprefix("هر ") for a in o["addons"] if not a.get("final")]
    def box(s, k="", num=False):
        n[0] += 1
        return f'<div class="box{" num" if num else ""}">' + (f'<span class="k">{k}</span>' if k else "") + f'<pre id="t{n[0]}">{E(str(s))}</pre><button type="button" data-copy="t{n[0]}">کپی</button></div>'
    card = lambda i, title, *body: f'<section class="card"><label><input type="checkbox" id="f{i}"><h3>{fa(i)}. {title}</h3></label>\n' + "\n".join(body) + "\n</section>"
    hint, pic = lambda s: f'<p class="hint">{s}</p>', base64.b64encode((PACK / "images/banner-shop-content.png").read_bytes()).decode()
    files = lambda d, L: "".join(box(t, f"<code>{f}</code>") for f, t in L.items())
    faq = [x.split("\n", 1) for x in B["پرسش‌های پرتکرار"][0].split("\n\n")]
    F = [card(1, "عنوان", hint("در فرم: «من می‌توانم چه خدمتی کنم؟»"), box(B["عنوان"][0]), hint("اگر جا نشد:"), box(B["عنوان کوتاه"][0])),
         card(2, "دسته و زیردسته", box(B["دسته"][0]), hint("اگر در فهرست نبود:"), box(B["دسته"][1])),
         card(3, "بنر", hint("فایل <code>03-banner.png</code>، ۳۲۰×۲۰۰:"), f'<img alt="بنر آگهی" src="data:image/png;base64,{pic}">'),
         card(4, "نمونه‌کار", hint("هر پنج فایل پوشهٔ <code>04-samples</code>، به همین ترتیب. نوشتهٔ کنار هر فایل برای وقتی است که فرم نام نمونه را بخواهد."), files("", names(md)),
              hint("اگر فرم فقط تصویر پذیرفت، ۱ و ۳ را با این سه از پوشهٔ <code>04-samples-images</code> بگذار:"), files("", {k: v[1] for k, v in IMAGES.items()})),
         card(5, "بودجهٔ پایه", box(base["price"], "مبلغ، تومان", True), box(base["days"], "روز", True), box(B["بودجهٔ پایه"][0], "شرح")),
         card(6, "توضیح", box(B["توضیح"][0]), hint("اگر جا نشد:"), box(B["توضیح کوتاه"][0])),
         card(7, "تحویلی‌ها", box(B["تحویلی‌ها"][0])), card(8, "آنچه از کارفرما می‌خواهی", box(B["چیزهایی که کارفرما باید بدهد"][0])),
         card(9, "افزودنی‌ها", hint(f"{fa(len(form))} ردیف. مبلغ و روز هر کدام به بستهٔ پایه اضافه می‌شود."), "<hr>".join(box(t, "خدمت") + box(p, "مبلغ، تومان", True) + box(d, "روز بیشتر", True) for t, p, d, _ in form)),
         card(10, "پرسش و پاسخ", hint("راهنمای سایت از این خانه حرفی نزده است. اگر فرم داشت، پر کن؛ اگر نداشت، برای جواب پیام‌ها نگه دار."),
              f"<details><summary>{fa(len(faq))} پرسش</summary>" + "".join(f"<p><b>{E(q)}</b></p>" + box(a) for q, a in faq) + "</details>")]
    decide = (f"<b>تصمیم افزودنی‌ها.</b> قیمت {both(off)} هنوز پیشنهاد است و در فرم نمی‌آید. اگر در آگهی می‌خواهی، پیش از ثبت تصمیم بگیر: عددها در <code>NOT-YET-addons.txt</code>، توضیح در <code>addons.pdf</code>. بعد از ثبت، هر ویرایش دوباره در صف تأیید می‌رود.") if off else "<b>افزودنی‌ها</b> تأیید شده و در خانهٔ ۹ آمده‌اند."
    only = "افزودنی‌ها فقط همین‌هاست: " + both([toman(p) for _, p, _, _ in form]) + " تومان."
    s = (HERE / "submit.html").read_text(encoding="utf-8")
    for k, v in {"profile": box(B["پروفایل، اگر خالی است"][0], "عنوان") + box(B["پروفایل، اگر خالی است"][1], "دربارهٔ من"), "days": "، ".join(fa(t["days"]) for t in o["tiers"][:-1]) + " و " + fa(o["tiers"][-1]["days"]),
                 "decide": decide, "fields": "\n".join(F), "base": toman(base["price"]), "only": only}.items(): s = s.replace("{{" + k + "}}", v)
    return s


def product_pdf(path):
    """همان PDF بیست محصول، بی نشانی سایت: راهنمای کارلنسر راه تماس را در نمونه منع کرده و بازبین شاید نشانی سایت را هم همان بداند"""
    o = json.loads((SHOP / "fa/order.json").read_text(encoding="utf-8")); o["dir"] = SHOP / "fa"
    h = C.products_html(o, o["products"]).replace("example.com/product/", "product/")
    C.pdf(re.sub(r'<a href="https://[^"]*">[^<]*</a>', "سایت رسمی هاریو", h), path)


def build(out=OUT):
    md = SRC.read_text(encoding="utf-8"); B, o = boxes(md), json.loads((PACK / "offer.json").read_text(encoding="utf-8"))["karlancer"]["content"]
    with tempfile.TemporaryDirectory() as tmp:
        new, old = Path(tmp) / "p.pdf", out / "04-samples/2-product-pages.pdf"; product_pdf(new)
        if old.exists() and text(old) == text(new): shutil.copy(old, new)      # متن همان است؛ فایل را بی‌دلیل عوض نکن
        if out.exists(): shutil.rmtree(out)
        for d in ("04-samples", "04-samples-images"): (out / d).mkdir(parents=True)
        for n, f in SAMPLES.items(): shutil.copyfile(f or new, out / "04-samples" / n)
    for n, (f, _) in IMAGES.items(): shutil.copyfile(f, out / "04-samples-images" / n)
    shutil.copyfile(PACK / "images/banner-shop-content.png", out / "03-banner.png")
    for n, s in fields(B, o).items(): (out / n).write_text(s + "\n", encoding="utf-8-sig")      # با BOM، تا گوشی هم فارسی را درست باز کند
    (out / "START.html").write_text(page(B, o, md), encoding="utf-8")
    with zipfile.ZipFile(out.with_suffix(".zip"), "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(x for x in out.rglob("*") if x.is_file()):
            i = zipfile.ZipInfo(f"{out.name}/{f.relative_to(out)}", (2026, 12, 26, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16; z.writestr(i, f.read_bytes())
    return out


if __name__ == "__main__":
    out = build(); z = out.with_suffix(".zip")
    print(f"ساخته شد: {out.relative_to(PACK)}، {sum(f.is_file() for f in out.rglob('*'))} فایل · {z.relative_to(PACK)}، {z.stat().st_size / 1048576:.1f} مگابایت. هیچ چیزی ثبت نشد.")
