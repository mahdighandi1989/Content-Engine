"""The first picture for a portfolio page: the order on one side, what was delivered on the other.

python3 cover.py [fa|ar]      writes ../screenshots/cover-fa.jpg and ../screenshots/cover-ar.jpg

The panel is cut out of the MetaTrader screenshot, the page is page 1 of the client report, the chart and the two results are read from the tester reports.
"""
import base64, json, subprocess, sys, tempfile
from pathlib import Path
import draw, report
from client_report import A, B, ENDS, HOME, STARTS, TOOLS, measure
from client_text import TEXT

T = {
    'fa': dict(label='نمونه‌کار', title='ربات طلا برای متاتریدر ۵: از برگهٔ سفارش تا گزارش بک‌تست', order='سفارش', gave='آنچه تحویل شد',
               lines=['طلا به دلار، متاتریدر ۵، کندل یک‌ساعته', 'ورود با شکست کانال ۶۰ کندل، فقط در جهت روند روزانه', 'حد ضرر ۳ برابر ATR، همراه خود سفارش', 'ریسک هر معامله تا حد ضرر: ۱ درصد حساب', 'سقف ضرر روزانه ۳ درصد',
                      'پنل روی نمودار با دکمهٔ «توقف ورود» و «بستن معامله»', 'رد شدن سفارش و از نو شروع شدن ربات هم آزموده شود', 'کد منبع، راهنما و گزارش هر دو دوره'],
               chips=['کد منبع و فایل نصب', '{} آزمون محافظ، تنظیم و خطا', 'گزارش ۶ صفحه‌ای', 'راهنمای نصب'], result=['۲۰۱۵ تا ۲۰۲۰، دورهٔ طراحی', '۲۰۲۱ تا ۲۰۲۶، دیده‌نشده'],
               truth='با همان تنظیم، در سال‌هایی که هنگام طراحی دیده نشده بود زیان داد. گزارش این را در صفحهٔ اول می‌گوید؛ پیش از آن‌که پول واقعی وسط بیاید.',
               note='سفارش فرضی است. ربات، آزمون‌ها و عددها واقعی‌اند. این ربات برای پول واقعی پیشنهاد نمی‌شود.'),
    'ar': dict(label='نموذج عمل', title='روبوت ذهب لميتاتريدر 5: من ورقة الطلب إلى تقرير الاختبار', order='الطلب', gave='ما سلّمناه',
               lines=['الذهب مقابل الدولار، ميتاتريدر 5، شمعة الساعة', 'الدخول عند كسر قناة 60 شمعة، في الاتجاه اليومي فقط', 'وقف الخسارة 3 أضعاف ATR، ويُرسل مع الأمر نفسه', 'المخاطرة في كل صفقة حتى الوقف: 1% من الحساب', 'حد الخسارة اليومي 3%',
                      'لوحة على الرسم بزرين: «إيقاف الدخول» و«إغلاق الصفقة»', 'اختبار رفض الأمر وإعادة تشغيل الروبوت أيضًا', 'الكود المصدري والدليل وتقرير الفترتين'],
               chips=['الكود المصدري والملف الجاهز', '{} اختبارًا للحماية والإعدادات والأخطاء', 'تقرير من 6 صفحات', 'دليل التثبيت'], result=['2015 إلى 2020، فترة التصميم', '2021 إلى 2026، لم تُرَ من قبل'],
               truth='بالإعداد نفسه خسر في السنوات التي لم تُرَ عند التصميم. التقرير يقول ذلك في صفحته الأولى، قبل أن يدخل مال حقيقي.',
               note='الطلب افتراضي. الروبوت والاختبارات والأرقام حقيقية. لا ننصح بتشغيل هذا الروبوت بمال حقيقي.'),
}


def build(lang):
    t, r = T[lang], TEXT[lang]
    digits = str.maketrans('0123456789,.', '۰۱۲۳۴۵۶۷۸۹٬٫') if lang == 'fa' else {}
    plain = lambda v, d=0, sign=False: (f'{v:+,.{d}f}' if sign else f'{v:,.{d}f}').translate(digits).replace('-', '−')
    R, trades = {}, {}
    for p in (A, B):
        s, _, _, deals = report.read(HOME / f'tester-reports/GoldChannel-{p}.htm')
        R[p], trades[p] = measure(p, s, deals)
    checks = json.loads((HOME / 'results/protections.json').read_text(encoding='utf-8'))
    assert all(c['kept'] for c in checks)
    chart = draw.balance([(r['period'][p], STARTS[p], ENDS[p], trades[p]) for p in (A, B)], plain, dict(percent=r['percent'], digits=lambda y: str(y).translate(digits), fall=r['fall'], begin=r['begin'].format(plain(10000))))
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        run = lambda *a: subprocess.run([str(x) for x in a], check=True, capture_output=True)
        run('convert', HOME / f'screenshots/panel-{lang}.png', '-crop', '640x400+744+0', '+repage', tmp / 'panel.png')
        run('pdftoppm', '-r', 110, '-f', 1, '-l', 1, '-png', '-singlefile', HOME / f'client/report-{lang}.pdf', tmp / 'page')
        pic = lambda f: 'data:image/png;base64,' + base64.b64encode((tmp / f).read_bytes()).decode()
        tile = lambda name, p, color: f'<div class="tile"><b style="color:{color}"><bdi dir="ltr">{plain(R[p]["pct"], 0, True)}{r["percent"]}</bdi></b><span>{name}</span></div>'
        (tmp / 'c.html').write_text(f'''<!doctype html><html lang="{lang}" dir="rtl"><meta charset="utf-8"><style>*{{box-sizing:border-box}}html,body{{margin:0;width:1600px;height:1000px;overflow:hidden}}
body{{background:#ece6dc;color:#1c2430;font-family:Vazirmatn,sans-serif;padding:30px 44px}}.h{{display:flex;align-items:center;gap:20px;font-weight:900;font-size:36px;line-height:1.5}}.lab{{background:#ffe14d;border-radius:12px;padding:2px 20px;font-size:27px;font-weight:800}}
.c{{display:flex;gap:34px;margin-top:16px}}.t{{font-weight:800;font-size:26px;margin:0 0 10px;color:#134e5e}}.order{{background:#fff;border:2px dashed #b3a88f;border-radius:18px;padding:16px 26px;font-size:20px;line-height:1.75;width:440px}}.order p{{margin:0 0 12px;padding-inline-start:20px;position:relative}}.order p::before{{content:"";position:absolute;inset-inline-start:0;top:14px;width:8px;height:8px;border-radius:8px;background:#134e5e}}
.row{{display:flex;gap:20px}}.row>img{{height:400px;border-radius:14px;box-shadow:0 8px 24px #0003;display:block}}.row>img.page{{background:#fff;flex:1;min-width:0;object-fit:cover;object-position:top}}.card{{background:#fff;border-radius:14px;box-shadow:0 8px 24px #0002;padding:12px 16px 6px;width:640px}}
.tile{{display:flex;flex-direction:column;margin-bottom:10px}}.tile b{{font-size:58px;line-height:1.25;font-weight:900}}.tile span{{font-size:18px;font-weight:700;color:#5a5344}}.truth{{font-size:18.5px;line-height:1.75;font-weight:700}}
.chips{{display:flex;gap:12px;margin:18px 0}}.chips span{{background:#134e5e;color:#fff;font-weight:700;font-size:19px;border-radius:30px;padding:5px 22px}}.note{{font-size:17px;color:#5a5344;margin-top:16px;line-height:1.7}}</style>
<div class="h"><span class="lab">{t["label"]}</span><span>{t["title"]}</span></div>
<div class="c"><div><div class="t">{t["order"]}</div><div class="order">{"".join(f"<p>{x}</p>" for x in t["lines"])}</div><div class="note" style="width:440px">{t["note"]}</div></div>
<div style="flex:1"><div class="t">{t["gave"]}</div><div class="row"><img src="{pic("panel.png")}"><img class="page" src="{pic("page.png")}"></div>
<div class="chips">{"".join(f"<span>{x.format(plain(len(checks)))}</span>" for x in t["chips"])}</div>
<div class="row"><div class="card">{chart}</div><div style="flex:1">{tile(t["result"][0], A, "#1c5fae")}{tile(t["result"][1], B, "#c22f30")}<div class="truth">{t["truth"]}</div></div></div></div></div>''', encoding='utf-8')
        run('node', TOOLS / 'page.js', tmp / 'c.html', tmp / 'c.png', 1600, 1000)
        run('convert', tmp / 'c.png', '-quality', 90, HOME / f'screenshots/cover-{lang}.jpg')
    print(f'cover-{lang}.jpg', {p: round(R[p]['pct'], 1) for p in R}, len(checks), 'checks')


if __name__ == '__main__':
    for x in sys.argv[1:] or T:
        build(x)
