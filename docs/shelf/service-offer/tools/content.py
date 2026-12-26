#!/usr/bin/env python3
"""سفارش محتوا: order.json را به فایل‌های تحویل تبدیل می‌کند و پیش از آن می‌سنجد.

    python3 tools/content.py <پوشهٔ سفارش>             همه را می‌سازد؛ خروجی در <پوشه>/out
    python3 tools/content.py <پوشهٔ سفارش> --first 3   فقط سه محصول اول، برای تأیید مشتری: out/approval.pdf

اگر حتی یک محصول از سنجش رد شود، هیچ فایلی ساخته نمی‌شود. مهم‌ترین سنجش: هر عدد و قولی که در متن آمده
باید در facts همان محصول باشد، و هر چه در facts آمده در حرف خود مشتری (client.txt). قاعده‌اش در words.py است.
نمونهٔ order.json در پوشهٔ samples است؛ نمونه‌کار label دارد و client.txt نمی‌خواهد.
محصولی که از قبل در سایت مشتری هست "exists": true می‌گیرد و فقط در products-update.csv می‌آید.
"""
import csv, html, json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from words import client, joined, unsaid

LIM = {"fa": {"words": (300, 600), "faq": 3, "cat": (200, 300), "guide": (600, 900)},
       "ar": {"words": (120, 250), "faq": 2, "cat": (100, 220), "guide": (350, 700)}}
BAN = {"fa": ["بهترین", "بی‌نظیر", "بی نظیر", "فوق‌العاده", "معجزه", "تضمین", "درمان", "ارزان‌ترین", "صد در صد", "شگفت‌انگیز"],
       "ar": ["الأفضل", "أفضل", "مذهل", "معجزة", "مضمون", "نضمن", "علاج", "الأرخص", "100%", "خرافي"]}
T = {"fa": {"faq": "پرسش‌های پرتکرار", "google": "آنچه در گوگل دیده می‌شود", "short": "توضیح کوتاه", "desc": "توضیح کامل", "attrs": "ویژگی‌ها", "alts": "متن جایگزین تصویرها",
            "cat": "متن دسته", "guide": "راهنمای خرید", "caps": "کپشن‌ها", "tags": "هشتگ‌ها", "stories": "استوری‌ها", "cattag": "دسته و برچسب‌ها", "facts": "سرچشمهٔ عددها", "claim": "عدد یا ادعا", "src": "از کجا آمده",
            "sheet": "محصولات", "posts": "پست‌ها", "shop": "محتوای فروشگاه", "toc": "فهرست محصول‌ها", "old": "در سایت شما هست", "texts": "متن دسته و راهنما", "tcols": ["نوع", "نام", "عنوان گوگل", "توضیح گوگل", "متن", "همان متن با HTML، برای خانه‌ای که کد می‌پذیرد"], "sep": "، ", "from": "آنچه موتور نوشته است", "given": "آنچه فروشگاه داده است",
            "cols": ["کد", "نام محصول", "عنوان گوگل", "توضیح گوگل", "نامک (slug)", "کلمهٔ کلیدی", "توضیح کوتاه", "توضیح کامل", "پرسش‌ها", "ویژگی‌ها", "دسته", "برچسب‌ها", "متن تصویر ۱", "متن تصویر ۲", "متن تصویر ۳", "قیمت (خودتان پر کنید)"]},
     "ar": {"faq": "أسئلة شائعة", "google": "كما يظهر في جوجل", "short": "وصف مختصر", "desc": "الوصف الكامل", "attrs": "المواصفات", "alts": "النص البديل للصور",
            "cat": "وصف القسم", "guide": "دليل الشراء", "caps": "المنشورات", "tags": "الوسوم", "stories": "القصص", "cattag": "القسم والوسوم", "facts": "مصدر الأرقام", "claim": "الرقم أو المعلومة", "src": "المصدر",
            "sheet": "المنتجات", "posts": "المنشورات", "shop": "محتوى المتجر", "toc": "قائمة المنتجات", "old": "موجود في متجرك", "texts": "وصف الأقسام والدليل", "tcols": ["النوع", "الاسم", "عنوان جوجل", "وصف جوجل", "النص", "النص نفسه بصيغة HTML، للحقول التي تقبلها"], "sep": "، ", "from": "ما كتبه المحرك", "given": "ما قدّمه المتجر",
            "cols": ["الرمز", "اسم المنتج", "عنوان جوجل", "وصف جوجل", "الرابط المختصر", "الكلمة المفتاحية", "وصف مختصر", "الوصف الكامل", "الأسئلة", "المواصفات", "القسم", "الوسوم", "نص الصورة 1", "نص الصورة 2", "نص الصورة 3", "السعر (تضيفه أنت)"]}}
E = lambda s: html.escape(str(s), quote=False)
num = lambda n, lang: str(n).translate(str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")) if lang == "fa" else str(n)
norm = lambda s: re.sub(r"[\s‌]+", " ", s)
whole = lambda s: s.replace(",", "\\,")      # ووکامرس ویژگی، دسته و برچسب را سر ویرگول لاتین دو تکه می‌کند: «10,000» می‌شد ۱۰ و ۰۰۰


def blocks(bs):
    """بلوک‌ها: ["p"|"h3", متن]، ["ul"|"ol", [..]]، ["table", سرستون‌ها, ردیف‌ها]"""
    o = []
    for b in bs:
        if b[0] in ("p", "h3"): o.append(f"<{b[0]}>{E(b[1])}</{b[0]}>")
        elif b[0] in ("ul", "ol"): o.append(f"<{b[0]}>" + "".join(f"<li>{E(x)}</li>" for x in b[1]) + f"</{b[0]}>")
        else: o.append("<table><thead><tr>" + "".join(f"<th>{E(x)}</th>" for x in b[1]) + "</tr></thead><tbody>" +
                       "".join("<tr>" + "".join(f"<td>{E(c)}</td>" for c in r) + "</tr>" for r in b[2]) + "</tbody></table>")
    return "".join(o)


faq_html = lambda fs: "".join(f"<p><strong>{E(q)}</strong><br>{E(a)}</p>" for q, a in fs)
short_html = lambda xs: "<ul>" + "\n".join(f"<li>{E(x)}{'' if x[-1:] in '.؟?!…' else '.'}</li>" for x in xs) + "</ul>"      # پوستهٔ پیش‌فرض وردپرس تگ‌ها را می‌اندازد؛ بی نقطه و فاصله، سه خط به هم می‌چسبند
text_of = lambda h: html.unescape(re.sub(r"<[^>]+>", " ", h))
page_html = lambda p, t: blocks(p["desc"]) + f"<h3>{t['faq']}</h3>" + faq_html(p["faq"])


def check(o):
    lang, L, t, bad = o["lang"], LIM[o["lang"]], T[o["lang"]], []
    said = "" if o.get("label") else client(o["dir"])
    if not said and not o.get("label"): return ["client.txt نیست؛ حرف مشتری را دست‌نخورده در پوشهٔ سفارش بگذار تا متن با آن سنجیده شود"]
    seen = {}
    count = {k: [p[k].strip() for p in o.get("products", [])] for k in ("sku", "seo_title")}
    for p in o.get("products", []):
        err = [] if p["sku"].strip() else ["شناسه (SKU) ندارد"]
        for k, name in (("sku", "شناسه (SKU)"), ("seo_title", "عنوان گوگل")):                        # با شناسهٔ تکراری، ووکامرس یک محصول را روی دیگری می‌نویسد
            if p[k].strip() and count[k].count(p[k].strip()) > 1: err.append(f"{name} تکراری است: {p[k]}")
        if len({k.strip() for k, _ in p["attrs"]}) < len(p["attrs"]): err.append("نام دو ویژگی یکی است؛ ووکامرس فقط یکی را نگه می‌دارد")
        body = text_of(page_html(p, t))
        full = " ".join([p["name"], p["seo_title"], p["meta"], body, *p["short"], *(f"{k} {v}" for k, v in p["attrs"]), *p["alts"], *p["tags"]])
        n = len(" ".join([body, *p["short"], *(f"{k} {v}" for k, v in p["attrs"])]).split())
        for k, (lo, hi) in (("seo_title", (25, 60)), ("meta", (110, 160))):
            if not lo <= len(p[k]) <= hi: err.append(f"{k} {len(p[k])} نویسه است، باید {lo} تا {hi}")
        if not L["words"][0] <= n <= L["words"][1]: err.append(f"{n} واژه است، باید {L['words'][0]} تا {L['words'][1]}")
        first = next(b[1] for b in p["desc"] if b[0] == "p")
        for w, x in (("عنوان گوگل", p["seo_title"]), ("توضیح گوگل", p["meta"]), ("بند اول", first)):
            if norm(p["kw"]) not in norm(x): err.append(f"کلمهٔ کلیدی در {w} نیست")
        if len(p["short"]) != 3 or len(p["alts"]) != 3 or len(p["faq"]) != L["faq"]: err.append("شمار توضیح کوتاه، متن تصویر یا پرسش درست نیست")
        if lang == "fa" and not any(b[0] == "table" for b in p["desc"]): err.append("جدول مشخصات ندارد")
        err += joined(full) + unsaid(full, p["facts"], lang) + (unsaid(p["facts"], said, lang, "facts: ") if said else [])
        err += [f"واژهٔ ممنوع: {w}" for w in BAN[lang] if w in full]
        g = norm(body).split()
        for i in range(len(g) - 7):
            s = " ".join(g[i:i + 8])
            if seen.setdefault(s, p["sku"]) != p["sku"]: err.append(f"هشت واژهٔ یکسان با {seen[s]}: {s}"); break
        bad += [f"{p['sku']}: {e}" for e in err]
        print(f"  {p['sku']}: {n} واژه، {'سالم' if not err else 'رد'}")
    for key, items in (("cat", o.get("categories", [])), ("guide", [o["guide"]] if o.get("guide") else [])):
        for c in items:
            n = len(text_of(blocks(c["text"])).split())
            if not L[key][0] <= n <= L[key][1]: bad.append(f"{c['name']}: {n} واژه است، باید {L[key][0]} تا {L[key][1]}")
            print(f"  {t[key]} «{c['name']}»: {n} واژه")
    if any(o.get(k) for k in ("categories", "guide", "captions")) and not o.get("given"): bad.append("given نیست؛ حرف مشتری را بنویس تا عددهای متن دسته، کپشن و راهنما با آن سنجیده شود")
    if o.get("given"):
        shop = " ".join([f'{c["name"]} {c.get("seo_title", "")} {c.get("meta", "")} {text_of(blocks(c["text"]))}' for c in o.get("categories", []) + ([o["guide"]] if o.get("guide") else [])] +
                        [c["text"] for c in o.get("captions", [])] + o.get("stories", []) + [x for q in o.get("faq", []) for x in q])
        given = " ".join(b for _, b in o["given"])
        bad += joined(shop) + unsaid(shop, given, lang, "محتوای فروشگاه: ") + (unsaid(given, said, lang, "given: ") if said else [])
        bad += [f"محتوای فروشگاه: واژهٔ ممنوع: {w}" for w in BAN[lang] if w in shop]
    whole = json.dumps({k: v for k, v in o.items() if k not in ("facts_table", "engine", "dir", "round")}, ensure_ascii=False)
    wrong = re.findall(r"\S*[يكۀ]\S*", whole) if lang == "fa" else re.findall(r"\S*[یکگچپژۀ۰-۹]\S*", whole)
    if wrong: bad.append("نویسهٔ زبان دیگر: " + " ".join(wrong[:4]))
    return bad


META = ["Meta: _yoast_wpseo_title", "Meta: _yoast_wpseo_metadesc", "Meta: _yoast_wpseo_focuskw", "Meta: rank_math_title", "Meta: rank_math_description", "Meta: rank_math_focus_keyword"]


def changes(o):
    """پس از اصلاح، در برابر آخرین تحویل (sent.json که pack.py می‌نویسد): محصول‌هایی که مشخصاتشان عوض شده،
    و شناسهٔ آن‌ها که تغییرشان با هیچ فایلی وارد نمی‌شود (دسته، برچسب، و مشخصات محصولی که مشتری خودش ساخته)."""
    f, now = o["dir"] / "sent.json", o.get("round", 0)
    if not now: return [], []
    sent = {int(k): v for k, v in (json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}).items() if int(k) < now}
    was = sent[max(sent)] if sent else None
    if was is None: return [p for p in o["products"] if not p.get("exists")], []                    # بی سابقه نمی‌شود فهمید چه عوض شده؛ همه
    spec = lambda p: p["sku"] in was and [list(a) for a in p["attrs"]] != was[p["sku"]][0]
    return ([p for p in o["products"] if spec(p) and not p.get("exists")],
            [p["sku"] for p in o["products"] if p["sku"] in was and ([p["cat"], p["tags"]] != was[p["sku"]][1:] or spec(p) and p.get("exists"))])


def write_csv(o, path, kind="new"):
    """new: محصول تازه، با همهٔ خانه‌ها؛ پیش‌نویس وارد می‌شود.
    update: محصولی که در سایت هست. فقط متن دارد، چون ووکامرس خانهٔ خالی را هم می‌نویسد: همان فایل کامل، قیمت محصول منتشرشده را
    پاک و خودش را پیش‌نویس می‌کند. در تحویل اول فقط محصول‌های موجود در سایت؛ پس از اصلاح همه، چون تازه‌ها هم حالا وارد شده‌اند.
    specs: پس از اصلاح، فقط محصولی که مشخصاتش عوض شده. جداست، چون وارد کردن ویژگی، رنگ و سایزی را که مشتری در سایت برای همان
    محصول ساخته از کار می‌اندازد. هر سه رفتار روی ووکامرس ۱۱.۴.۱ آزموده شد."""
    t = T[o["lang"]]
    old = [p for p in o["products"] if p.get("exists")]
    ps = {"new": [p for p in o["products"] if not p.get("exists")], "update": o["products"] if o.get("round") or o.get("label") and not old else old, "specs": changes(o)[0]}[kind]
    if not ps: return
    na = max(len(p["attrs"]) for p in ps)
    head = ["Type", "SKU", "Name", "Published", "Visibility in catalog", "Short description", "Description", "In stock?", "Regular price", "Categories", "Tags", "Images"]
    attrs = [f"Attribute {i} {x}" for i in range(1, na + 1) for x in ("name", "value(s)", "visible", "global")]
    head = {"new": head + attrs + META, "update": ["SKU", "Name", "Short description", "Description"] + META, "specs": ["SKU"] + attrs}[kind]
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, head, extrasaction="ignore"); w.writeheader()
        for p in ps:
            r = dict.fromkeys(head, "")
            r.update({"Type": "simple", "SKU": p["sku"], "Name": (o["label"] + ": " if kind == "update" and o.get("label") else "") + p["name"], "Published": "-1", "Visibility in catalog": "visible", "In stock?": "1",
                      "Short description": short_html(p["short"]), "Description": page_html(p, t),
                      "Categories": (o["label"] + " > " if o.get("label") else "") + whole(p["cat"]), "Tags": ", ".join(map(whole, p["tags"]))})
            for a, b in (("_yoast_wpseo_title", "seo_title"), ("rank_math_title", "seo_title"), ("_yoast_wpseo_metadesc", "meta"), ("rank_math_description", "meta"), ("_yoast_wpseo_focuskw", "kw"), ("rank_math_focus_keyword", "kw")):
                r["Meta: " + a] = p[b]
            for i, (k, v) in enumerate(p["attrs"], 1):
                r[f"Attribute {i} name"], r[f"Attribute {i} value(s)"], r[f"Attribute {i} visible"], r[f"Attribute {i} global"] = k, whole(v), "1", "0"
            w.writerow(r)


def write_xlsx(o, path):
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    from openpyxl.utils import get_column_letter
    t, wb = T[o["lang"]], Workbook()
    def sheet(ws, name, cols, rows, widths):
        ws.title = name; ws.sheet_view.rightToLeft = True
        if o.get("label"): ws.append([o["label"] + ": " + o["note"]]); ws["A1"].font = Font(name="Tahoma", size=9, bold=True, color="B00020")
        ws.append(cols); h = ws.max_row
        for r in rows: ws.append(r)
        for i, x in enumerate(widths, 1): ws.column_dimensions[get_column_letter(i)].width = x
        for row in ws.iter_rows(min_row=h):                                                          # خط زیر هر ردیف: متن‌ها بلندند و بی آن، سطر دو محصول به هم می‌چسبد
            for c in row: c.alignment, c.font, c.border = Alignment(wrap_text=True, vertical="top", horizontal="right", readingOrder=2), Font(name="Tahoma", size=9), Border(bottom=Side("thin", color="9FB3BA"))
        for c in ws[h]: c.font, c.fill = Font(name="Tahoma", size=9, bold=True, color="FFFFFF"), PatternFill("solid", fgColor="134E5E")
        ws.freeze_panes = ws.cell(h + 1, 3)
    def flat(bs):
        L = []
        for b in bs: L += [b[1]] if b[0] in ("p", "h3") else ["• " + x for x in b[1]] if b[0] != "table" else [" | ".join(r) for r in [b[1]] + b[2]]
        return "\n".join(L)
    if o.get("products"):
        sheet(wb.active, t["sheet"], t["cols"], [[p["sku"], p["name"], p["seo_title"], p["meta"], p["slug"], p["kw"], "\n".join(p["short"]), flat(p["desc"]), "\n".join(f"{q}\n{a}" for q, a in p["faq"]),
              "\n".join(f"{k}: {v}" for k, v in p["attrs"]), p["cat"], t["sep"].join(p["tags"]), *p["alts"], ""] for p in o["products"]], [17, 30, 34, 44, 28, 22, 34, 70, 55, 40, 24, 30, 30, 30, 30, 18])
    if o.get("captions"):
        ws = wb.create_sheet() if o.get("products") else wb.active
        sheet(ws, t["posts"], ["#", t["caps"], t["tags"]], [[i, c["text"], " ".join("#" + x for x in c["tags"])] for i, c in enumerate(o["captions"], 1)], [6, 90, 50])
    texts = [(t["cat"], c) for c in o.get("categories", [])] + ([(t["guide"], o["guide"])] if o.get("guide") else [])
    if texts:                                                                                        # از PDF نمی‌شود فارسی را درست کپی کرد؛ متن دسته و راهنما هم باید در اکسل باشد
        ws = wb.create_sheet() if o.get("products") or o.get("captions") else wb.active
        sheet(ws, t["texts"], t["tcols"], [[k, c["name"], c.get("seo_title", ""), c.get("meta", ""), flat(c["text"]), blocks(c["text"])] for k, c in texts], [16, 30, 34, 44, 90, 60])
    wb.save(path)


two = lambda long: "two" if long else ""      # سفارش بزرگ در دو ستون چیده می‌شود
img = lambda o, x, cls: f'<img class="{cls}" src="{(o["dir"] / x["image"]).as_uri()}">' if x.get("image") else ""


def head(o, title):
    lab = f'<span class="label">{E(o["label"])}</span>' if o.get("label") else ""
    return (f'<!doctype html><html lang="{o["lang"]}" dir="rtl"><meta charset="utf-8"><title>{E(title)}</title><link rel="stylesheet" href="{(HERE / "page.css").as_uri()}">'
            f'<body>{lab}<h1>{E(title)}</h1>' + (f'<div class="note">{E(o["note"])}</div>' if o.get("note") else ""))


def products_html(o, ps):
    t, s = T[o["lang"]], head(o, o.get("title") or T[o["lang"]]["sheet"])
    long = len(ps) >= 5                                                                             # سفارش بزرگ: فهرست لینک‌دار، و هر محصول در یک صفحه و دو ستون
    if long: s += f'<h2>{t["toc"]}</h2><table class="toc">' + "".join(f'<tr><td>{num(i, o["lang"])}</td><td><a href="#p{i}">{E(p["name"])}</a></td><td>{E(p["cat"])}</td><td dir="ltr">{E(p["sku"])}</td><td>{t["old"] if p.get("exists") else ""}</td></tr>' for i, p in enumerate(ps, 1)) + "</table>"
    for i, p in enumerate(ps):
        s += (f'<section id="p{i + 1}" class="{"product one" if long else "product" if i and o["lang"] == "fa" else ""}"><h2>{E(p["name"])}</h2>{img(o, p, "hero")}<div class="google"><div class="meta">{t["google"]}</div><div class="u">example.com/product/{E(p["slug"])}</div>'
              f'<div class="t">{E(p["seo_title"])}</div><div class="m">{E(p["meta"])}</div></div>'
              f'<h3>{t["short"]}</h3><ul>' + "".join(f"<li>{E(x)}</li>" for x in p["short"]) + "</ul>" + f'<div class="{two(long)}"><h3>{t["desc"]}</h3>' + page_html(p, t) +
              f'</div><p class="meta"><strong>{t["attrs"]}:</strong> ' + E(" · ".join(f"{k}: {v}" for k, v in p["attrs"])) +
              f'<br><strong>{t["cattag"]}:</strong> {E(p["cat"])} · {E(t["sep"].join(p["tags"]))}<br><strong>{t["alts"]}:</strong> {E(t["sep"].join(p["alts"]))}</p></section>')
    return s + facts(o)


link = lambda s: re.sub(r"(?:https?://)?((?:[a-z0-9-]+\.)+[a-z]{2,}/[\w./#=-]*\w)", r'<a href="https://\1">\1</a>', s)      # نشانی سرچشمه در PDF باز می‌شود


def facts(o):
    t = T[o["lang"]]
    if not o.get("facts_table"): return ""
    return f'<section class="{"break" if len(o["facts_table"]) > 7 else "keep"}"><h2>{t["facts"]}</h2><table class="{"src" if len(o["facts_table"]) > 7 else ""}"><tr><th>{t["claim"]}</th><th>{t["src"]}</th></tr>' + "".join(f"<tr><td>{E(a)}</td><td>{link(E(b))}</td></tr>" for a, b in o["facts_table"]) + "</table></section>"


def post(c, k="", img=""):
    return f'<div class="post">{img}' + (f'<div class="k">{E(k)}</div>' if k else "") + "".join(f"<p>{E(x)}</p>" for x in c["text"].split("\n")) + (f'<div class="tags">{E(" ".join("#" + x for x in c["tags"]))}</div>' if c.get("tags") else "") + "</div>"


def shop_html(o):
    t, s = T[o["lang"]], head(o, o.get("shop_title") or T[o["lang"]]["shop"])
    for i, e in enumerate(o.get("engine", [])):
        s += (f'<h2>{t["from"]}</h2><p>{E(o["engine_note"])}</p>' if not i else "") + post(e, e.get("k", ""), img(o, e, "th"))
    if o.get("given"): s += f'<section class="{"break" if o.get("engine") else ""}"><h2>{t["given"]}</h2><table>' + "".join(f"<tr><th>{E(k)}</th><td>{E(v)}</td></tr>" for k, v in o["given"]) + "</table></section>"
    for c in o.get("categories", []):
        s += f'<section class="{"break" if len(o.get("given") or []) > 8 else ""}"><h2>{t["cat"]}: {E(c["name"])}</h2><div class="google"><div class="t">{E(c["seo_title"])}</div><div class="m">{E(c["meta"])}</div></div>{blocks(c["text"])}</section>'
    if o.get("guide"): s += f'<section class="break"><h2>{t["guide"]}: {E(o["guide"]["name"])}</h2>{blocks(o["guide"]["text"])}</section>'
    if o.get("captions"): s += f'<section class="break"><h2>{t["caps"]}</h2><div class="{two(len(o["captions"]) >= 10)}">' + "".join(post(c, num(i, o["lang"])) for i, c in enumerate(o["captions"], 1)) + "</div></section>"
    if o.get("stories"): s += f'<h2>{t["stories"]}</h2><ol>' + "".join(f"<li>{E(x)}</li>" for x in o["stories"]) + "</ol>"
    if o.get("faq"): s += f'<h2>{t["faq"]}</h2>' + faq_html(o["faq"])
    return s + (facts(o) if not o.get("products") else "")


def pdf(h, path):
    tmp = path.with_suffix(".html"); tmp.write_text(h, encoding="utf-8")
    subprocess.run(["node", str(HERE / "page.js"), str(tmp), str(path)], check=True); tmp.unlink()


def main(d, first=0):
    if not (d / "order.json").exists(): print(f"{d / 'order.json'} نیست"); return 1
    o, out = json.loads((d / "order.json").read_text(encoding="utf-8")), d / "out"
    o["dir"] = d.resolve()
    if (d / "job.json").exists(): o["round"] = json.loads((d / "job.json").read_text(encoding="utf-8")).get("round", 0)
    bad = check(o)
    if bad:
        print("رد شد، چیزی ساخته نشد:\n- " + "\n- ".join(bad)); return 1
    out.mkdir(exist_ok=True)
    for x in out.glob("*"):
        if x.suffix in (".csv", ".pdf", ".xlsx") and (x.name != "approval.pdf" or first): x.unlink()
    if first:
        pdf(products_html({**o, "facts_table": None}, o["products"][:first]), out / "approval.pdf"); print("out/approval.pdf"); return 0
    if o.get("products"):
        write_csv(o, out / "products.csv"); write_csv(o, out / "products-update.csv", "update"); write_csv(o, out / "products-specs.csv", "specs"); pdf(products_html(o, o["products"]), out / "products.pdf")
        write_xlsx(o, out / "products.xlsx")
    if any(o.get(k) for k in ("categories", "guide", "captions", "stories", "faq", "engine")):
        pdf(shop_html(o), out / "shop-content.pdf")
        if not o.get("products"): write_xlsx(o, out / "posts.xlsx")
    print("ساخته شد: " + ", ".join(sorted(x.name for x in out.iterdir()))); return 0


if __name__ == "__main__":
    a = sys.argv[1:]
    sys.exit(main(Path(a[0]), int(a[a.index("--first") + 1]) if "--first" in a else 0))
