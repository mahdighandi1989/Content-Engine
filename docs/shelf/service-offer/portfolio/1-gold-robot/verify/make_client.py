"""Everything the client gets: the PDFs, one zip per language, and the delivery message.

python3 make_client.py [fa|ar]      writes ../client/*.pdf, ../client/GoldChannel-<lang>.zip and ../client/message-<lang>.txt
"""
import hashlib, re, subprocess, sys, zipfile
from pathlib import Path
import client_report

HOME, TOOLS = client_report.HOME, client_report.TOOLS
sys.path.insert(0, str(TOOLS))
import guide

START = {
    'fa': '''ربات شکست کانال برای طلا (متاتریدر ۵) - نمونه‌کار

این بسته نمونه است: مشتری و سفارش فرضی‌اند، ربات و آزمون‌ها و عددها واقعی‌اند.

۱. اول report-fa.pdf. صفحهٔ اول می‌گوید این تنظیم در سال‌های دیده‌نشدهٔ ۲۰۲۱ تا ۲۰۲۶ زیان داد. با پول واقعی اجرا نشود.
۲. نصب: guide-fa.pdf، فقط روی حساب آزمایشی (دمو). فایل‌ها در پوشهٔ robot است.
۳. قاعده‌های ربات: order-sheet-fa.pdf

بقیه برای بازبینی است:
source          کد منبع کامل
tester-reports  گزارش دست‌نخوردهٔ متاتریدر (فایل htm را با مرورگر باز کنید)
results         فهرست همهٔ معامله‌ها و نتیجهٔ آزمون محافظ‌ها
design          ۶۴ حالتی که پیش از انتخاب سنجیده شد
''',
    'ar': '''روبوت كسر القناة للذهب (ميتاتريدر 5) - نموذج عمل

هذه الحزمة نموذج: العميل والطلب افتراضيان، أما الروبوت والاختبارات والأرقام فحقيقية.

1. ابدأ بـ report-ar.pdf. الصفحة الأولى تقول إن هذا الإعداد خسر في سنوات 2021 إلى 2026 التي لم تُرَ من قبل. لا تشغّله بمال حقيقي.
2. التثبيت: guide-ar.pdf، على حساب تجريبي (Demo) فقط. الملفات في المجلد robot.
3. قواعد الروبوت: order-sheet-ar.pdf

الباقي للمراجعة:
source          الكود المصدري كاملًا
tester-reports  تقارير ميتاتريدر دون تعديل (افتح ملف htm في المتصفح)
results         قائمة كل الصفقات ونتائج اختبار أدوات الحماية
design          الحالات الـ64 التي قيست قبل الاختيار
'''}

MESSAGE = {
    'fa': '''نمونه‌کار: این پیام را همراه همین بسته می‌فرستیم. مشتری و سفارش فرضی‌اند.

سلام. ربات شما آماده است و در فایل GoldChannel-fa.zip است.

کوتاه: ربات طبق برگهٔ سفارش کار می‌کند و هر محافظ در یک اجرای جدا دیده شد. ولی خود ایده در سال‌هایی که در طراحی دیده نشده بود سود نداد: {loss} درصد زیان و {dd} درصد افت از اوج. برای همین پیشنهادم این است که این تنظیم روی حساب واقعی نرود. جزئیاتش در صفحهٔ اول گزارش است.

از کجا شروع کنید:
• report-fa.pdf: نتیجهٔ هر دو دوره، سال‌های زیان و محدودیت‌ها
• guide-fa.pdf: نصب روی حساب آزمایشی
• order-sheet-fa.pdf: قاعده‌ها، همان که سفارش دادید

کد منبع هم داخل بسته است. اگر خواستید ایدهٔ دیگری را با همین محافظ‌ها و همین روش آزمون بسنجیم، بگویید.
''',
    'ar': '''نموذج عمل: نرسل هذه الرسالة مع الحزمة نفسها. العميل والطلب افتراضيان.

مرحبًا. الروبوت جاهز في الملف GoldChannel-ar.zip.

باختصار: يعمل الروبوت كما في ورقة الطلب، وظهرت كل حماية في اختبار منفصل. لكن الفكرة نفسها لم تربح في السنوات التي لم تُستخدم في التصميم: خسارة {loss}% وهبوط {dd}% من القمة. لذلك أنصح بألا يوضع هذا الإعداد على حساب حقيقي. التفاصيل في الصفحة الأولى من التقرير.

من أين تبدأ:
• report-ar.pdf: نتيجة الفترتين وسنوات الخسارة والحدود
• guide-ar.pdf: التثبيت على حساب تجريبي
• order-sheet-ar.pdf: القواعد كما طلبتها

الكود المصدري داخل الحزمة أيضًا. إذا أردت اختبار فكرة أخرى بأدوات الحماية نفسها وبالطريقة نفسها فأخبرني.
'''}


def pdf(lang, source, out, wide=False):
    """a Markdown file as PDF; the long table of the design log gets a landscape page and small print"""
    source, out = HOME / source, HOME / 'client' / out
    text, page = source.read_text(encoding='utf-8'), out.with_suffix('.tmp.html')
    style = '@page{size:A4 landscape;margin:9mm 12mm} .guide{line-height:1.6} .guide h1{font-size:14pt} .guide p{margin-bottom:2pt} .guide table{font-size:7.6pt;break-inside:auto;margin-bottom:0} .guide tr{break-inside:avoid} .guide th,.guide td{padding:0 4pt;line-height:1.52}' if wide else '.guide figure img{width:64%}'
    page.write_text(f'<!doctype html><html lang="{lang}" dir="rtl"><meta charset="utf-8"><title>{re.search("# (.*)", text)[1]}</title><link rel="stylesheet" href="{(TOOLS / "page.css").as_uri()}">'
                    f'<style>{style}</style><body class="guide">{guide.convert(text, source.parent)}', encoding='utf-8')
    subprocess.run(['node', str(TOOLS / 'page.js'), str(page), str(out)], check=True)
    page.unlink()
    print(out.name, re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', str(out)], capture_output=True, text=True).stdout)[1], 'pages')


def make(lang):
    client_report.build(lang)
    pdf(lang, f'docs/guide-{lang}.md', f'guide-{lang}.pdf')
    pdf(lang, f'docs/order-sheet-{lang}.md', f'order-sheet-{lang}.pdf')
    pdf(lang, f'design/design-{lang}.md', f'design-{lang}.pdf', wide=True)
    files = {f'{n}-{lang}.pdf': HOME / f'client/{n}-{lang}.pdf' for n in ('report', 'guide', 'order-sheet')}
    files[f'design/design-{lang}.pdf'] = HOME / f'client/design-{lang}.pdf'
    files['design/variants.csv'] = HOME / 'design/variants.csv'
    for f in [*sorted((HOME / 'robot').glob('*.ex5')), HOME / 'settings/GoldChannel.set']:
        files['robot/' + f.name] = f
    for folder in ('source', 'tester-reports', 'results'):
        for f in sorted((HOME / folder).rglob('*')):
            if f.is_file():
                files[str(f.relative_to(HOME))] = f
    out = HOME / f'client/GoldChannel-{lang}.zip'
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr(f'GoldChannel-{lang}/START.txt', '\ufeff' + START[lang].replace('\n', '\r\n'))          # Notepad reads it right with the mark in front
        for name, f in files.items():
            z.write(f, f'GoldChannel-{lang}/{name}')
    # what the guide promises must be inside, and the robot must be the tested one
    with zipfile.ZipFile(out) as z:
        assert z.testzip() is None
        inside = {n.split('/', 1)[1] for n in z.namelist()}
        for name in re.findall(r'^\| `([^`]+)`', (HOME / f'docs/guide-{lang}.md').read_text(encoding='utf-8').split('\n## ')[1], re.M):
            name = name.replace('\\', '/')
            assert name in inside or any(n.startswith(name + '/') for n in inside), name
        sums = dict(line.split()[::-1] for line in (HOME / 'robot/SHA256SUMS').read_text().splitlines())
        for name, right in sums.items():
            assert hashlib.sha256(z.read(f'GoldChannel-{lang}/robot/{Path(name).name}')).hexdigest() == right, name
    print(out.name, len(inside), 'files', round(out.stat().st_size / 1048576, 1), 'MB')
    summary, _, _, _ = client_report.report.read(HOME / f'tester-reports/GoldChannel-{client_report.B}.htm')
    digits = str.maketrans('0123456789.', '۰۱۲۳۴۵۶۷۸۹٫') if lang == 'fa' else {}
    loss, fall = client_report.money(summary['Total Net Profit'])[0] / 100, client_report.money(summary['Equity Drawdown Maximal'])[1]
    assert loss < 0
    (HOME / f'client/message-{lang}.txt').write_text(MESSAGE[lang].format(loss=f'{-loss:.0f}'.translate(digits), dd=f'{fall:.0f}'.translate(digits)), encoding='utf-8')


if __name__ == '__main__':
    for lang in sys.argv[1:] or ('fa', 'ar'):
        make(lang)
