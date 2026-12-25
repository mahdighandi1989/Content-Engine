# -*- coding: utf-8 -*-
"""از samples_data.py پوشهٔ تحویل هر فروشگاه را می‌سازد:

products-woocommerce.csv  درون‌ریزی مستقیم در ووکامرس (سرستون‌های خود ووکامرس)
products.xlsx            همان داده برای ورود دستی، دیجی‌کالا یا هر سایت‌ساز دیگر
delivery.pdf             متن کامل برای خواندن و تأیید مشتری (render.js آن را می‌سازد)
../images/*.png          کاور آگهی و کارت‌های «قبل و بعد» (render.js)

اجرا:  python3 build_delivery.py <پوشهٔ موقت>  و بعد  node render.js <پوشهٔ موقت> <پوشهٔ قلم وزیرمتن>
اگر یک محصول از کنترل رد شود، برنامه با خطا می‌ایستد و هیچ فایلی نوشته نمی‌شود.
"""
import csv
import html
import re
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

from samples_data import SHOPS

OUT = Path(__file__).resolve().parent.parent / "samples"
FA = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")
BANNED = ["بهترین", "بی‌نظیر", "بی نظیر", "فوق‌العاده", "معجزه", "تضمین", "درمان", "ارزان‌ترین", "صد در صد", "شگفت‌انگیز"]
LIMITS = {"seo_title": (25, 60), "meta": (110, 160), "words": (300, 600)}


def fa(x):
    return str(x).translate(FA)


# ---------- رندر بلوک‌ها ----------
def to_html(blocks, faq):
    out = []
    for b in blocks:
        kind = b[0]
        if kind in ("p", "h3"):
            out.append(f"<{kind}>{html.escape(b[1], quote=False)}</{kind}>")
        elif kind in ("ul", "ol"):
            out.append(f"<{kind}>" + "".join(f"<li>{html.escape(x, quote=False)}</li>" for x in b[1]) + f"</{kind}>")
        elif kind == "table":
            head = "".join(f"<th>{html.escape(x, quote=False)}</th>" for x in b[1])
            rows = "".join("<tr>" + "".join(f"<td>{html.escape(c, quote=False)}</td>" for c in r) + "</tr>" for r in b[2])
            out.append(f"<table><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table>")
    out.append("<h3>سؤال‌های متداول</h3>")
    for q, a in faq:
        out.append(f"<p><strong>{html.escape(q, quote=False)}</strong><br>{html.escape(a, quote=False)}</p>")
    return "".join(out)


def plain(p):
    t = []
    for b in p["desc"]:
        if b[0] in ("p", "h3"):
            t.append(b[1])
        elif b[0] in ("ul", "ol"):
            t += b[1]
    return " ".join(t)


def page_words(p):
    """همهٔ متنی که خریدار در صفحهٔ محصول می‌بیند: کوتاه، کامل، جدول، سؤال‌ها، مشخصات"""
    body = html.unescape(re.sub(r"<[^>]+>", " ", to_html(p["desc"], p["faq"])))
    return len(" ".join([body, *p["short"], *(f"{k} {v}" for k, v in p["attrs"])]).split())


# ---------- کنترل ----------
def everything(p):
    parts = [p["name"], p["seo_title"], p["meta"], plain(p), p["caption"]] + p["short"] + p["alts"] + p["tags"]
    parts += [x for qa in p["faq"] for x in qa] + [v for _, v in p["attrs"]]
    return "\n".join(parts)


def norm(s):
    return re.sub(r"[\s‌]+", " ", s)


def check(p):
    e, words = [], page_words(p)
    for k in ("seo_title", "meta"):
        lo, hi = LIMITS[k]
        if not lo <= len(p[k]) <= hi:
            e.append(f"{k}: {len(p[k])} نویسه، باید {lo} تا {hi}")
    if not LIMITS["words"][0] <= words <= LIMITS["words"][1]:
        e.append(f"طول متن {words} واژه")
    kw = norm(p["kw"])
    first = next(b[1] for b in p["desc"] if b[0] == "p")
    for where, txt in (("عنوان سئو", p["seo_title"]), ("متا", p["meta"]), ("بند اول", first)):
        if kw not in norm(txt):
            e.append(f"کلمهٔ کلیدی در {where} نیست")
    full = everything(p)
    e += [f"واژهٔ ممنوع: {w}" for w in BANNED if w in full and not (w == "بهترین" and "بهترین وقت" in full)]
    if re.search(r"[يكۀ]|[0-9]+(?=\s*(?:سال|ماه|وات|میلی|گرم|٪))", full):
        e.append("نویسهٔ عربی یا رقم لاتین در متن فارسی")
    if len(p["short"]) != 3 or len(p["faq"]) != 3 or len(p["alts"]) != 3:
        e.append("توضیح کوتاه، سؤال یا متن تصویر سه‌تایی نیست")
    return e, words


def grams(p, n=5):
    w = norm(plain(p)).split()
    return {" ".join(w[i:i + n]) for i in range(len(w) - n + 1)}


# ---------- خروجی ----------
def csv_rows(shop):
    nattr = max(len(p["attrs"]) + (1 if p["var"] else 0) for p in shop["products"])
    head = ["Type", "SKU", "Name", "Published", "Visibility in catalog", "Short description", "Description",
            "In stock?", "Weight (kg)", "Regular price", "Categories", "Tags", "Images", "Parent"]
    for i in range(1, nattr + 1):
        head += [f"Attribute {i} name", f"Attribute {i} value(s)", f"Attribute {i} visible", f"Attribute {i} global"]
    head += ["Meta: _yoast_wpseo_title", "Meta: _yoast_wpseo_metadesc", "Meta: _yoast_wpseo_focuskw",
             "Meta: rank_math_title", "Meta: rank_math_description", "Meta: rank_math_focus_keyword"]
    rows = []
    for p in shop["products"]:
        r = dict.fromkeys(head, "")
        r.update({
            "Type": "variable" if p["var"] else "simple", "SKU": p["sku"], "Name": p["name"],
            "Published": "-1", "Visibility in catalog": "visible", "In stock?": "1",
            "Short description": "<ul>" + "".join(f"<li>{html.escape(x, quote=False)}</li>" for x in p["short"]) + "</ul>",
            "Description": to_html(p["desc"], p["faq"]),
            "Weight (kg)": p.get("weight", ""), "Categories": p["cat"], "Tags": ", ".join(p["tags"]),
            "Meta: _yoast_wpseo_title": p["seo_title"], "Meta: _yoast_wpseo_metadesc": p["meta"], "Meta: _yoast_wpseo_focuskw": p["kw"],
            "Meta: rank_math_title": p["seo_title"], "Meta: rank_math_description": p["meta"], "Meta: rank_math_focus_keyword": p["kw"],
        })
        attrs = ([(p["var"][0], ", ".join(p["var"][1]))] if p["var"] else []) + p["attrs"]
        for i, (k, v) in enumerate(attrs, 1):
            r[f"Attribute {i} name"], r[f"Attribute {i} value(s)"] = k, v
            r[f"Attribute {i} visible"], r[f"Attribute {i} global"] = "1", "0"
        rows.append(r)
        if p["var"]:
            for i, v in enumerate(p["var"][1], 1):
                c = dict.fromkeys(head, "")
                c.update({"Type": "variation", "SKU": f"{p['sku']}-{i}", "Name": f"{p['name']} - {v}", "Published": "1",
                          "Visibility in catalog": "visible", "In stock?": "1", "Parent": p["sku"],
                          "Attribute 1 name": p["var"][0], "Attribute 1 value(s)": v, "Attribute 1 global": "0"})
                rows.append(c)
    return head, rows


def write_xlsx(shop, path):
    wb = Workbook()
    ws = wb.active
    ws.title = "محصولات"
    ws.sheet_view.rightToLeft = True
    cols = ["کد", "نام محصول", "عنوان سئو", "توضیح متا", "نامک (slug)", "کلمهٔ کلیدی", "توضیح کوتاه", "توضیح کامل", "سؤال‌های متداول",
            "مشخصات", "گزینه‌ها", "دسته", "برچسب‌ها", "متن تصویر ۱", "متن تصویر ۲", "متن تصویر ۳", "کپشن اینستاگرام", "قیمت (خالی؛ با فروشگاه)"]
    ws.append(cols)
    for p in shop["products"]:
        body = []
        for b in p["desc"]:
            if b[0] in ("p", "h3"):
                body.append(b[1])
            elif b[0] in ("ul", "ol"):
                body += [f"• {x}" for x in b[1]]
            else:
                body += [" | ".join(b[1])] + [" | ".join(r) for r in b[2]]
        ws.append([p["sku"], p["name"], p["seo_title"], p["meta"], p["slug"], p["kw"], "\n".join(p["short"]), "\n".join(body),
                   "\n".join(f"{q}\n{a}" for q, a in p["faq"]), "\n".join(f"{k}: {v}" for k, v in p["attrs"]),
                   f"{p['var'][0]}: " + "، ".join(p["var"][1]) if p["var"] else "", p["cat"], "، ".join(p["tags"]), *p["alts"], p["caption"], ""])
    for i, w in enumerate([9, 32, 34, 44, 30, 22, 34, 70, 60, 40, 26, 26, 30, 30, 30, 30, 40, 18], 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    for c in ws[1]:
        c.font, c.fill = Font(bold=True, color="FFFFFF"), PatternFill("solid", fgColor="1F4E5F")
    for row in ws.iter_rows():
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top", horizontal="left" if c.column == 5 and c.row > 1 else "right", readingOrder=2)
    ws.freeze_panes = "C2"
    wb.save(path)


def google(title, meta, slug):
    return (f'<div class="g"><div class="gu">example.com › product › {slug}</div><div class="gt">{html.escape(title)}</div>'
            f'<div class="gm">{html.escape(meta)}</div></div>')


def write_html(shop, report, path):
    e = html.escape
    row = lambda *c: "<tr>" + "".join(f"<td>{x}</td>" for x in c) + "</tr>"
    L = ['<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><link rel="stylesheet" href="style.css"><body>',
         f'<header><p class="k">نمونهٔ تحویل</p><h1>محتوای محصول برای فروشگاه {e(shop["title"])}</h1>',
         '<p class="note">این یک نمونه‌کار است. فروشگاه، جواب‌هایش و مشخصات محصول‌ها فرضی‌اند؛ قالب و فایل‌ها همان است که شما می‌گیرید.</p>',
         '<table class="f"><tbody>' + row("<b>products-woocommerce.csv</b>", "درون‌ریزی مستقیم در ووکامرس؛ محصول‌ها پیش‌نویس می‌آیند")
         + row("<b>products.xlsx</b>", "برای ورود دستی، دیجی‌کالا یا هر سایت‌ساز دیگر؛ نامک و متن تصویرها هم اینجاست")
         + row("<b>delivery.pdf</b>", "همین فایل؛ برای خواندن و تأیید") + "</tbody></table></header>"]
    for p in shop["products"]:
        L += [f'<section><p class="k">{p["sku"]}</p><h2>{e(p["name"])}</h2>',
              f'<div class="in"><h4>آنچه فروشگاه فرستاد</h4><p class="raw">{e(p["raw"])}</p><table><tbody>'
              + "".join(row(e(q), e(a)) for q, a in p["asked"]) + "</tbody></table>"]
        if p["missing"]:
            L.append(f'<p class="miss"><b>هنوز نرسیده:</b> {e("، ".join(p["missing"]))}. حدس نزدیم و در صفحه ننوشتیم.</p>')
        L += ['</div><h4 class="out">آنچه تحویل گرفت</h4>', google(p["seo_title"], p["meta"], p["slug"]),
              "<ul class='short'>" + "".join(f"<li>{e(x)}</li>" for x in p["short"]) + "</ul>",
              '<div class="body">' + to_html(p["desc"], p["faq"]) + "</div>",
              "<h3>مشخصات</h3><table class='spec'><tbody>"
              + (row(e(p["var"][0]) + " (قابل انتخاب)", e("، ".join(p["var"][1]))) if p["var"] else "")
              + "".join(row(e(k), e(v)) for k, v in p["attrs"]) + "</tbody></table>",
              '<div class="extra"><h3>متن تصویرها، کپشن و دسته‌بندی</h3><ol>' + "".join(f"<li>{e(x)}</li>" for x in p["alts"]) + "</ol>",
              f'<p class="cap">{e(p["caption"]).replace(chr(10), "<br>")}</p>',
              f'<p class="small">دسته: {e(p["cat"])}<br>برچسب‌ها: {e("، ".join(p["tags"]))}<br>کلمهٔ کلیدی: {e(p["kw"])}</p></div></section>']
    c = shop["category"]
    L += [f'<section><p class="k">صفحهٔ دسته</p><h2>{e(c["name"])}</h2>', google(c["seo_title"], c["meta"], "category"),
          '<div class="body">' + "".join(f"<p>{e(x)}</p>" for x in c["text"]) + "</div>",
          "<h3>کنترل پیش از تحویل</h3><table class='spec'><thead><tr><th>کد</th><th>عنوان سئو (نویسه)</th><th>متا (نویسه)</th><th>متن صفحه (کلمه)</th></tr></thead><tbody>"
          + "".join(row(s, fa(a), fa(b), fa(w)) for s, a, b, w in report["rows"]) + "</tbody></table>",
          "<p class='small'>کلمهٔ کلیدی در عنوان، متا و بند اول هر محصول هست. هیچ عبارت پنج‌کلمه‌ای بین دو محصول تکرار نشده است.</p></section></body></html>"]
    path.write_text("".join(L), encoding="utf-8")


def write_cards(path):
    """کاور آگهی و سه کارت «قبل و بعد»؛ render.js هر .card را به PNG تبدیل می‌کند"""
    e, cards = html.escape, []
    files = ('<div class="files"><span><b>CSV</b> درون‌ریزی در ووکامرس</span><span><b>XLSX</b> دیجی‌کالا و سایت‌های دیگر</span>'
             '<span><b>PDF</b> خواندن و تأیید</span></div>')
    for name, title, tag, i, j in (("cover", "محتوای محصول، آمادهٔ درون‌ریزی در ووکامرس", "متن، سئو، جدول، سؤال‌ها", 0, 0),
                                   ("sample-1-kids-clothing", "پوشاک کودک", "نمونه‌کار", 0, 2),
                                   ("sample-2-mobile-accessories", "لوازم جانبی موبایل", "نمونه‌کار", 1, 2),
                                   ("sample-3-skin-care", "آرایشی و بهداشتی", "نمونه‌کار", 2, 0)):
        p = SHOPS[i]["products"][j]
        text = [b for b in p["desc"] if b[0] == "p"]
        data = [b for b in p["desc"] if b[0] in ("table", "ol")]
        body = to_html(text[:1] + data[:1] + text[1:3], []).replace("<h3>سؤال‌های متداول</h3>", "")
        side = files if name == "cover" else "".join(f'<p class="ask">{e(q)} <b>{e(a)}</b></p>' for q, a in p["asked"])
        cards.append(f'<div class="card" id="{name}"><header><h1>{title}</h1><span class="tag">{tag}</span></header>'
                     f'<div class="side"><h4>شما این را می‌فرستید</h4><div class="chat">{e(p["raw"])}</div>{side}</div>'
                     f'<div class="side"><h4>این را تحویل می‌گیرید</h4><div class="pg"><h2>{e(p["name"])}</h2><ul class="short">' + "".join(f"<li>{e(x)}</li>" for x in p["short"]) + f"</ul>{body}</div></div></div>")
    path.write_text('<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><link rel="stylesheet" href="style.css"><body class="cards">'
                    + "".join(cards) + "</body></html>", encoding="utf-8")


def main():
    work = Path(sys.argv[1] if len(sys.argv) > 1 else "build")
    bad, jobs = 0, []
    for shop in SHOPS:
        rows, ps, c = [], shop["products"], shop["category"]
        for p in ps:
            errs, w = check(p)
            for x in errs:
                print(f"✗ {p['sku']}: {x}")
            bad += len(errs)
            rows.append((p["sku"], len(p["seo_title"]), len(p["meta"]), w))
        overlap = max(len(grams(a) & grams(b)) for i, a in enumerate(ps) for b in ps[i + 1:])
        if overlap:
            print(f"✗ {shop['dir']}: {overlap} عبارت مشترک بین دو محصول")
            bad += 1
        for k in ("seo_title", "meta"):
            lo, hi = LIMITS[k]
            if not lo <= len(c[k]) <= hi:
                print(f"✗ {shop['dir']} دسته، {k}: {len(c[k])} نویسه")
                bad += 1
        jobs.append((shop, rows))
    if bad:
        sys.exit(f"{bad} ایراد؛ هیچ فایلی نوشته نشد.")
    work.mkdir(parents=True, exist_ok=True)
    write_cards(work / "cards.html")
    for shop, rows in jobs:
        d = OUT / shop["dir"]
        d.mkdir(parents=True, exist_ok=True)
        head, data = csv_rows(shop)
        with open(d / "products-woocommerce.csv", "w", encoding="utf-8-sig", newline="") as f:
            wr = csv.DictWriter(f, head)
            wr.writeheader()
            wr.writerows(data)
        write_xlsx(shop, d / "products.xlsx")
        write_html(shop, {"rows": rows}, work / f"{shop['dir']}.html")
        print(f"✓ {shop['dir']}: {len(rows)} محصول، {len(data)} ردیف CSV، کلمه در هر صفحه {[r[3] for r in rows]}")


if __name__ == "__main__":
    main()
