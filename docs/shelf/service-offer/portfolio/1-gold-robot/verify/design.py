"""The 64 variants on 2015-2020 and the choice between them. Later years are never opened here.

python3 design.py <folder with m1_<year>.npz> <output folder>
writes variants.csv (every variant) and design-fa.md, design-ar.md (the table with the choice explained)
"""
import calendar, csv, itertools, re, sys, time
from multiprocessing import Pool
import model
from client_text import counted

FROM, MIDDLE, TO = (calendar.timegm((y, m, 1, 0, 0, 0)) for y, m in ((2015, 4), (2018, 1), (2021, 1)))
SPACE = dict(tf=(3600, 14400), channel=(20, 40, 60, 100), trend=(0, 50), stop=(2, 3), exit=(2, 3))
data = None


def load(folder):
    global data
    data = model.Data(folder, range(2015, 2021))
    assert data.t[-1] < TO


def one(key):
    tf, channel, trend, stop, part = key
    trades, curve = model.run(data, tf, channel, round(channel / part), trend, stop, FROM, TO)
    r = model.stats(trades, curve)
    net = lambda a, b: sum(x['gain'] + x['swap'] for x in trades if a <= x['x'] < b)
    r['first'] = net(FROM, MIDDLE) / 10000
    r['second'] = net(MIDDLE, TO) / (10000 * (1 + r['first']))
    r['years'] = [round(net(calendar.timegm((y, 1, 1, 0, 0, 0)), calendar.timegm((y + 1, 1, 1, 0, 0, 0)))) for y in range(2015, 2021)]
    return key, r


def local(text, lang):
    """Numbers as the reader writes them: Persian digits, and signs that stay on the left of their number in right-to-left text."""
    if lang == 'fa':
        text = re.sub(r'(?<=\d)\.(?=\d)', '٫', text)
        text = re.sub(r'(?<![A-Z])\d', lambda m: '۰۱۲۳۴۵۶۷۸۹'[int(m[0])], text)
    return re.sub(r'(?<![\w۰-۹])[-+](?=[\d۰-۹])', lambda m: '\u200e' + m[0].replace('-', '−'), text)


def neighbours(key):
    for j, values in enumerate(SPACE.values()):
        q = values.index(key[j])
        for z in (q - 1, q + 1):
            if 0 <= z < len(values):
                yield key[:j] + (values[z],) + key[j + 1:]


if __name__ == '__main__':
    folder, out = sys.argv[1:3]
    with Pool(4, load, (folder,)) as pool:
        R = dict(pool.map(one, itertools.product(*SPACE.values()), chunksize=4))
    for key, r in R.items():
        n = [R[k]['net'] > 0 for k in neighbours(key)]
        r['near'], r['near_of'] = sum(n), len(n)
        r['ok'] = bool(r['trades'] >= 200 and r['first'] > 0 and r['second'] > 0 and all(n))
    ranked = sorted(R.items(), key=lambda x: (-x[1]['ok'], -x[1]['ratio']))
    assert ranked[0][1]['ok']
    cells = lambda k, r: ['H1' if k[0] == 3600 else 'H4', k[1], round(k[1] / k[4]), k[2], k[3], r['trades'], f"{r['net']:.0f}", f"{r['pf']:.2f}",
                          f"{r['win'] * 100:.0f}", f"{r['drawdown'] * 100:.1f}", f"{r['growth'] * 100:.1f}", f"{r['ratio']:.2f}",
                          f"{r['first'] * 100:.1f}", f"{r['second'] * 100:.1f}", f"{r['near']}/{r['near_of']}"]
    with open(f'{out}/variants.csv', 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow('timeframe,channel,exit_channel,trend_days,stop_atr,trades,net_usd,profit_factor,win_pct,max_drawdown_pct,growth_pct_per_year,ratio,'
                   'first_half_pct,second_half_pct,profitable_neighbours,meets_all_rules,2015,2016,2017,2018,2019,2020'.split(','))
        for k, r in ranked:
            w.writerow(cells(k, r) + ['yes' if r['ok'] else 'no'] + r['years'])
    T = {
        'fa': ('# دفتر طراحی: ۶۴ حالت و یک انتخاب', '> نمونه‌کار. فقط با دادهٔ آوریل ۲۰۱۵ تا پایان ۲۰۲۰. سال‌های ۲۰۲۱ به بعد تا قفل شدن کد و تنظیم‌ها باز نشد، جز اسپرد دو ماه (آوریل ۲۰۲۳ و مارس ۲۰۲۶) که برای ساختن هزینهٔ آزمون لازم بود.',
               'فضای جست‌وجو و قاعدهٔ انتخاب پیش از اولین نتیجه نوشته و کامیت شد: دست‌کم ۲۰۰ معامله، سود پس از هزینه در هر دو نیمهٔ ۲۰۱۵–۲۰۱۷ و ۲۰۱۸–۲۰۲۰، سود در همهٔ همسایه‌های یک‌قدمی؛ و بین آن‌ها بیشترین نسبت «رشد سالانه به بزرگ‌ترین افت».',
               'از {n} حالت، {p} حالت سودده بود و فقط {k} حالت همهٔ شرط‌ها را داشت. حالت انتخاب‌شده: {c}.',
               'این یعنی انتخاب از بین ۶۴ حالت انجام شده و بخشی از نتیجهٔ ۲۰۱۵ تا ۲۰۲۰ می‌تواند شانس همین انتخاب باشد. داور واقعی، دورهٔ ۲۰۲۱ تا ۲۰۲۶ در گزارش است.',
               'حالت انتخاب‌شده، سال به سال (به دلار، با شروع ۱۰٬۰۰۰): {y}. بیشتر سود این دوره از یک سال، ۲۰۲۰، آمده است.',
               ['تایم‌فریم', 'کانال ورود', 'کانال خروج', 'میانگین روزانه', 'حد ضرر (ATR)', 'معامله', 'سود خالص', 'فاکتور سود', 'برد ٪', 'بیشترین افت ٪', 'رشد سالانه ٪', 'نسبت', 'نیمهٔ اول ٪', 'نیمهٔ دوم ٪', 'همسایهٔ سودده', 'همهٔ شرط‌ها'], 'بله', lambda y, v: f'{y}: {abs(v):,} دلار {"سود" if v > 0 else "زیان"}'.replace(',', '٬'), 'همهٔ ۶۴ حالت، از بهترین به بدترین (اول حالت‌هایی که همهٔ شرط‌ها را دارند). عددها از مدل پایتون است؛ حالت انتخاب‌شده در خود متاتریدر ۶٬۲۸۵ دلار سود داد و دلیل فرق در گزارش آمده است:', '{} با کانال {}، خروج {}، میانگین {} روزه و حد ضرر {} برابر ATR'),
        'ar': ('# سجل التصميم: 64 حالة واختيار واحد', '> نموذج عمل. ببيانات أبريل 2015 حتى نهاية 2020 فقط. لم تُفتح بيانات 2021 وما بعدها قبل تثبيت الكود والإعدادات، ما عدا سبريد شهرين (أبريل 2023 ومارس 2026) لحساب تكلفة الاختبار.',
               'كُتب نطاق البحث وقاعدة الاختيار قبل أول نتيجة: 200 صفقة على الأقل، وربح بعد التكاليف في نصفي الفترة 2015–2017 و2018–2020، وربح في كل الحالات المجاورة بخطوة واحدة؛ ثم أعلى نسبة بين النمو السنوي وأكبر هبوط.',
               'من بين {n} حالة كانت {p} رابحة، و{k} فقط استوفت كل الشروط. الحالة المختارة: {c}.',
               'هذا يعني أن الاختيار جرى من بين 64 حالة، وقد يكون جزء من نتيجة 2015–2020 حظ هذا الاختيار. الحكم الحقيقي هو فترة 2021–2026 في التقرير.',
               'الحالة المختارة سنة بسنة (بالدولار، برصيد أولي 10,000): {y}. جاء معظم ربح هذه الفترة من سنة واحدة هي 2020.',
               ['الإطار', 'قناة الدخول', 'قناة الخروج', 'المتوسط اليومي', 'الوقف (ATR)', 'الصفقات', 'صافي الربح', 'معامل الربح', 'الرابحة %', 'أكبر هبوط %', 'النمو السنوي %', 'النسبة', 'النصف الأول %', 'النصف الثاني %', 'مجاورات رابحة', 'كل الشروط'], 'نعم', lambda y, v: f'{y}: {"ربح" if v > 0 else "خسارة"} {counted(v, f"{abs(v):,}", "دولارات", "دولارًا", "دولار")}', 'الحالات الـ64 من الأفضل إلى الأسوأ (أولًا ما استوفى كل الشروط). الأرقام من نموذج بايثون؛ أما في ميتاتريدر نفسه فربحت الحالة المختارة 6,285 دولارًا، وسبب الفرق في التقرير:', '{} بقناة {} وخروج {} ومتوسط {} يومًا ووقف {} أضعاف ATR')}
    k0, r0 = ranked[0]
    for lang, (title, note, rule, result, luck, years, head, yes, said, all_, name) in T.items():
        c = cells(k0, r0)
        lines = [title, '', note, '', rule, '', result.format(n=len(R), p=sum(r['net'] > 0 for r in R.values()), k=sum(r['ok'] for r in R.values()), c=name.format(*c[:5])), '',
                 years.format(y='؛ '.join(said(y, v) for y, v in zip(range(2015, 2021), r0['years']))), '', luck, '', all_, '', '| ' + ' | '.join(head) + ' |', '|' + '---|' * len(head)]
        lines += ['| ' + ' | '.join(map(str, cells(k, r) + [yes if r['ok'] else '—'])) + ' |' for k, r in ranked]
        open(f'{out}/design-{lang}.md', 'w', encoding='utf-8').write(local('\n'.join(lines), lang) + '\n')
    print(len(R), 'variants,', sum(r['net'] > 0 for r in R.values()), 'profitable,', sum(r['ok'] for r in R.values()), 'meet every rule; chosen', cells(k0, r0), r0['years'])
