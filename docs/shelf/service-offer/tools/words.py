#!/usr/bin/env python3
"""هر عدد، قول و نامی که در متن می‌آید باید در حرف مشتری هم باشد.

    python3 tools/words.py <پوشهٔ ریلز>     reel.json را با حرف مشتری می‌سنجد؛ plan.js پیش از ساخت نسخهٔ تأیید همین را اجرا می‌کند

حرف مشتری یعنی client.txt در پوشهٔ سفارش و هر فایل client-*.txt، ‎.csv یا ‎.xlsx کنارش. آنچه از عکس بسته یا کاتالوگ خوانده شد
هم با نام همان عکس در client.txt نوشته می‌شود.
سه چیز سنجیده می‌شود: رقم، عددی که با حروف کنار واحد آمده («دو سال»)، و واژهٔ قول‌دار («ضمانت»، «ارسال رایگان»، «ضد آب»).
جای عدد هم سنجیده می‌شود: «هاریو RISE، ۸۴۰ میلی‌لیتر» روی صفحه «هاریو ۸۴۰ ،RISE میلی‌لیتر» دیده می‌شود.
رنگ، جنس و ویژگی‌های دیگر را کد نمی‌فهمد؛ آن‌ها با خواندن متن کنار facts سنجیده می‌شوند.
"""
import json, re, sys
from pathlib import Path

LATIN = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")
nums = lambda s: set(re.findall(r"\d+(?:[.:/]\d+)?", re.sub(r"(?<=\d)[٬,](?=\d{3})", "", s.translate(LATIN)).replace("٫", ".")))
plain = lambda s: re.sub(r"[\u064B-\u0655\u0670\u0640]", "", s.replace("ي", "ی").replace("ك", "ک").replace("ى", "ی"))
flat = lambda s: re.sub(r"[\s\u200c]+", "", plain(s.translate(LATIN)))
split = lambda s: re.findall(r"[^\W\d_]+", plain(s))
has = lambda w, s: re.search(r"[\s\u200c]*".join(map(re.escape, re.split(r"[\s\u200c]+", plain(w)))), plain(s))      # «دست‌ساز» و «دست ساز» یکی‌اند، ولی «يلخّص ما» واژهٔ «خصم» نیست

W = lambda s: {plain(x) for x in s.split()}
N = {plain(k): v for v, ks in {
    1: "یک", 2: "دو اثنان اثنين اثنتان اثنتين", 3: "سه ثلاث ثلاثة", 4: "چهار أربع أربعة", 5: "پنج خمس خمسة", 6: "شش شیش ست ستة", 7: "هفت سبع سبعة", 8: "هشت ثمان ثماني ثمانية", 9: "نه تسع تسعة", 10: "ده عشر عشرة",
    11: "یازده", 12: "دوازده", 13: "سیزده", 14: "چهارده", 15: "پانزده", 16: "شانزده", 17: "هفده", 18: "هجده", 19: "نوزده", 20: "بیست عشرون عشرين", 30: "سی ثلاثون ثلاثين", 40: "چهل أربعون أربعين",
    50: "پنجاه خمسون خمسين", 60: "شصت ستون ستين", 70: "هفتاد سبعون سبعين", 80: "هشتاد ثمانون ثمانين", 90: "نود تسعون تسعين", 100: "صد مئة مائة", 200: "دویست مئتان مئتين", 300: "سیصد", 400: "چهارصد", 500: "پانصد",
    600: "ششصد", 700: "هفتصد", 800: "هشتصد", 900: "نهصد", 1000: "هزار ألف آلاف"}.items() for k in ks.split()}
UNIT = {"fa": W("سال ساله ماه ماهه هفته روز روزه ساعت ساعته دقیقه ثانیه درصد درصدی کیلو کیلویی کیلوگرم گرم گرمی متر متری سانت سانتی سانتیمتر میلیمتر لیتر لیتری وات ولت آمپر تکه عدد عددی تایی رنگ رنگه سایز لایه جیب طبقه شعله نفر نفره بسته جفت قطعه بار مرتبه تومان دلار"),
        "ar": W("سنة سنوات عام أعوام عاما شهر أشهر شهور شهرا أسبوع أسابيع أسبوعا يوم أيام يوما ساعة ساعات دقيقة دقائق ثانية ثوان بالمئة بالمائة غرام غراما غرامات جرام جراما جرامات كيلو كيلوغرام كيلوغراما كيلوغرامات سم سنتيمتر سنتيمترا سنتيمترات متر أمتار مترا لتر لترا لترات واط فولت قطعة قطع لون ألوان لونا مقاس مقاسات طبقة طبقات مرة مرات حبة حبات علبة علب دولار دولارات دولارا ريال درهم")}
PAIR = W("سنتان سنتين عامان عامين شهران شهرين أسبوعان أسبوعين يومان يومين ساعتان ساعتين دقيقتان دقيقتين غرامان غرامين متران مترين لتران لترين قطعتان قطعتين لونان لونين مقاسان مقاسين طبقتان طبقتين مرتان مرتين")
RISK = {"fa": ["ضمانت", "گارانتی", "تخفیف", "رایگان", "مرجوع", "پس گرفتن", "بازگشت وجه", "تعویض", "مقاوم", "نسوز", "دست‌ساز", "اورجینال", "ارگانیک", "وارداتی", "ساخت ایران", "ترکیه", "آلمان", "ایتالیا", "ژاپن", "مجوز", "سیب سلامت"],
        "ar": ["ضمان", "كفالة", "خصم", "تخفيض", "مجاني", "مجانا", "استرجاع", "استرداد", "استبدال", "يدوي", "أصلي", "عضوي", "مستورد", "صنع في", "تركيا", "ألمانيا", "إيطاليا", "اليابان", "مرخص"]}
AGAINST = {"ضد", "مضاد", "مضادة", "مقاوم", "مقاومة"}      # همراه واژهٔ بعدش: «ضد آب»، «مقاوم للماء». «مقاوم» فارسی در فهرست بالاست


def spelled(s, lang, unit=True):
    """عددهای نوشته‌شده با حروف. unit=True فقط آنکه واحد دارد؛ «یک» و «نه»ی تنها شمرده نمی‌شوند، چون بیشتر وقت‌ها عدد نیستند."""
    ws, out, i = [], set(), 0
    for w in split(re.sub(r"\d+", " x ", s)):                                                          # رقم میان دو واژه فاصله است: «دو و چهار. ۱۵ گرم» شش گرم نیست
        glued = next((n for n in N if w.startswith(n) and w[len(n):] in UNIT[lang]), None)      # چهارتایی
        ws += [glued, w[len(glued):]] if glued else ["و", w[1:]] if lang == "ar" and w[0] == "و" and w[1:] in N else [w]
    while i < len(ws):
        if ws[i] in PAIR: out.add("2")
        if ws[i] not in N: i += 1; continue
        total = cur = 0; j = i
        while j < len(ws):
            if ws[j] in N:
                v = N[ws[j]]
                if v == 1000: total += max(cur, 1) * 1000; cur = 0
                else: cur = cur * 100 if v == 100 and 0 < cur < 10 else cur + v
            elif not (ws[j] == "و" and j + 1 < len(ws) and ws[j + 1] in N): break
            j += 1
        total += cur
        if not unit or (total not in (1, 9) and j < len(ws) and ws[j] in UNIT[lang]): out.add(str(total))
        i = max(j, i + 1)
    return out


def client(d):
    """حرف مشتری: client.txt و هر client-*.txt، ‎.csv یا ‎.xlsx"""
    out = []
    for f in sorted(Path(d).glob("client*")):
        if f.suffix in (".txt", ".csv"):
            try: out.append(f.read_text(encoding="utf-8-sig"))
            except UnicodeDecodeError: out.append(f.read_text(encoding="cp1256"))                  # خروجی اکسل ویندوز فارسی و عربی
        elif f.suffix == ".xlsx":
            from openpyxl import load_workbook
            out += [f"{c:g}" if isinstance(c, float) else str(c) for ws in load_workbook(f, data_only=True) for r in ws.iter_rows(values_only=True) for c in r if c is not None]
    return "\n".join(out).strip()


def unsaid(text, said, lang, what=""):
    """آنچه در text هست و مشتری نگفته"""
    have, out = nums(said) | spelled(said, lang, False), []
    x = (nums(text) | spelled(text, lang)) - have
    if x: out.append(f"{what}عددی که مشتری نگفته: " + "، ".join(sorted(x)))
    y, ws, had = [w for w in RISK[lang] if has(w, text) and not has(w, said)], split(text), flat(said)
    y += dict.fromkeys(f"{a} {b}" for a, b in zip(ws, ws[1:]) if a in AGAINST and (lang == "ar" or a == "ضد") and a + b not in had)
    if y: out.append(f"{what}قولی که مشتری نداده: " + "، ".join(y))
    return out



JOINED = re.compile(r"[A-Za-z][A-Za-z0-9.\-]*(?: \d+)*[)»]? ?[،؛:.] ?[(«]?\d+")


def joined(text):
    """عددی که فقط یک نشانه از واژهٔ لاتین جدایش کرده؛ مرورگر، ووکامرس و اکسل هر دو را یک تکهٔ چپ‌به‌راست نشان می‌دهند"""
    x = list(dict.fromkeys(m[0] for line in re.split(r"[\n؟!]", text) if re.search(r"[\u0621-\u064A]", line) for m in JOINED.finditer(line)))
    return ["عدد پس از واژهٔ لاتین جابه‌جا دیده می‌شود، پیش از نام بیاورش یا میانشان واژه‌ای بگذار: " + " | ".join(x)] if x else []


def reel(r):
    """ریلز: متن، کاور، کپشن و کارت پایانی"""
    R, said = json.loads((Path(r) / "reel.json").read_text(encoding="utf-8")), client(Path(r).parent)
    order = joined("\n".join([R.get("coverTitle", ""), R.get("caption", ""), *(l["text"] for l in R["lines"])]))
    if R.get("label"): return order                                                               # نمونه‌کار خودمان
    if not said: return ["client.txt نیست؛ حرف مشتری را دست‌نخورده در پوشهٔ سفارش بگذار"]
    end = R.get("end") or {}
    out = order + unsaid(" ".join([R.get("hook", ""), R.get("kicker") or "", R.get("coverTitle", ""), R.get("caption", ""), *R.get("tags", []), *(l["text"] for l in R["lines"])]), said, R["lang"])
    return out + [f"کارت پایانی: «{x}» در حرف مشتری نیست" for x in (end.get("l1"), end.get("l2")) if x and flat(x) not in flat(said)]


if __name__ == "__main__":
    bad = reel(Path(sys.argv[1]).resolve())
    if bad: print("- " + "\n- ".join(bad))
    sys.exit(1 if bad else 0)
