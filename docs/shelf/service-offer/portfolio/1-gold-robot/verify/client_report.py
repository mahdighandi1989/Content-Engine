"""The client report as PDF, in Persian and Arabic. Every result in it is read from the tester reports and the files next to them.

python3 client_report.py [fa|ar]      writes ../client/report-fa.pdf and ../client/report-ar.pdf
"""
import calendar, csv, hashlib, json, re, subprocess, sys, time, zipfile
from pathlib import Path
import draw, report
from client_text import TEXT

HERE = Path(__file__).resolve().parent
HOME, TOOLS = HERE.parent, HERE.parents[2] / 'tools'
A, B = '2015-2020', '2021-2026'
STARTS = {A: draw.at(2015, 4), B: draw.at(2021)}
ENDS = {A: draw.at(2021), B: draw.at(2026, 11, 14)}
date = lambda t: time.gmtime(t)[:3]
load = lambda f: json.loads((HOME / f).read_text(encoding='utf-8'))


def money(text):
    """'1 725.03 (15.12%)' -> 1725.03, 15.12"""
    return [float(x.replace(' ', '').rstrip('.')) for x in re.findall(r'-?\d[\d ]*\.?\d*', text)]


def measure(period, summary, deals):
    """Everything the report says about one period, from its tester report."""
    T, start, end = report.trades(deals), STARTS[period], ENDS[period]
    net = [a['gain'] + a['swap'] + a['fee'] for a in T]
    assert abs(sum(net) - money(summary['Total Net Profit'])[0]) < 0.05 and len(T) == int(summary['Total Trades'])
    years, r = (end - start) / 31557600, {}
    r.update(trades=len(T), net=sum(net), end=10000 + sum(net), pct=sum(net) / 100, growth=((1 + sum(net) / 10000) ** (1 / years) - 1) * 100,
             pf=float(summary['Profit Factor']), win=sum(x > 0 for x in net) / len(net) * 100, buys=sum(x for a, x in zip(T, net) if a['s'] > 0),
             sells=sum(x for a, x in zip(T, net) if a['s'] < 0), swap=sum(a['swap'] for a in T), sharpe=float(summary['Sharpe Ratio']),
             hours=sum(a['x'] - a['t'] for a in T) / 3600 / len(T))
    r['dd_money'], r['dd'] = money(summary['Equity Drawdown Maximal'])
    r['row'], r['row_money'] = money(summary['Maximum consecutive losses ($)'])
    r['quality'], r['ticks'] = money(summary['History Quality'])[0], int(summary['Ticks'])
    # years: result of the trades closed in it, as a share of the balance it started with
    r['years'], balance = [], 10000.0
    for y in range(date(start)[0], date(end - 1)[0] + 1):
        part = [x for a, x in zip(T, net) if draw.at(y) <= a['x'] < draw.at(y + 1)]
        r['years'].append((y, len(part), sum(part), sum(part) / balance * 100))
        balance += sum(part)
    # the deepest and the longest time below a former peak, by closed trades
    peak, since, low, falls = 10000.0, start, None, []
    for a in sorted(T, key=lambda a: a['x']):
        if a['balance'] > peak:
            if low:
                falls.append((peak, since, *low, a['x']))
            peak, since, low = a['balance'], a['x'], None
        elif low is None or a['balance'] < low[0]:
            low = (a['balance'], a['x'])
    if low:
        falls.append((peak, since, *low, None))
    r['deepest'] = max(falls, key=lambda f: 1 - f[2] / f[0])
    r['longest'] = max(falls, key=lambda f: (f[4] or end) - f[1])
    top = sorted(net)[-5:]
    r['top5'], r['gross'] = sum(top), sum(x for x in net if x > 0)
    return r, T


def build(lang):
    t = TEXT[lang]
    digits = str.maketrans('0123456789,.', '۰۱۲۳۴۵۶۷۸۹٬٫') if lang == 'fa' else {}
    plain = lambda v, d=0, sign=False: (f'{v:+,.{d}f}' if sign else f'{v:,.{d}f}').translate(digits).replace('-', '−')
    n = lambda v, d=0, sign=False: f'<bdi dir="ltr">{plain(v, d, sign)}</bdi>'
    pc = lambda v, d=1, sign=False: f'<bdi dir="ltr">{plain(v, d, sign)}{t["percent"]}</bdi>'
    day = lambda x: t['date'].format(d=str(date(x)[2]).translate(digits), m=t['months'][date(x)[1] - 1], y=str(date(x)[0]).translate(digits))
    year = lambda y: str(y).translate(digits)
    R, trades = {}, {}
    for p in (A, B):
        s, inputs, _, deals = report.read(HOME / f'tester-reports/GoldChannel-{p}.htm')
        R[p], trades[p] = measure(p, s, deals)
        R[p]['compare'] = load(f'results/compare-{p}.json')
        c = R[p]['compare']
        R[p]['gold'] = (c['gold_last'] / c['gold_first'] - 1) * 100
    a, b = R[A], R[B]
    stress = {}
    with zipfile.ZipFile(HOME / 'tester-reports/stress.zip') as z:
        month = {k: report.read(z.read(f'march-2026-{k}.htm')) for k in ('real-ticks', 'minutes')}
        for name in z.namelist():
            if name.endswith(('-first.htm', '-second.htm')):
                s, _, _, deals = report.read(z.read(name))
                net = money(s['Total Net Profit'])[0]
                stress[Path(name).stem] = dict(net=net, dd=money(s['Equity Drawdown Maximal'])[1], pf=float(s['Profit Factor']), trades=int(s['Total Trades']),
                                               growth=((1 + net / 10000) ** (31557600 / (ENDS[A if '-first' in name else B] - STARTS[A if '-first' in name else B])) - 1) * 100)
    protections = {p['name']: p for p in load('results/protections.json')}
    assert all(p['kept'] for p in protections.values())
    checks = re.search(r'(\d+) checks, (\d+) wrong', (HOME / 'results/unit-tests.txt').read_text(encoding='utf-8'))
    assert checks[2] == '0'
    variants = list(csv.DictReader(open(HOME / 'design/variants.csv')))
    sha = lambda f: hashlib.sha256((HOME / f).read_bytes()).hexdigest()

    f = load('results/freeze.json')
    frozen = calendar.timegm(time.strptime(f['time'], '%Y-%m-%dT%H:%M:%SZ'))
    f['when'] = f'{day(frozen)} <bdi dir="ltr">{time.strftime("%H:%M", time.gmtime(frozen)).translate(digits)}</bdi> UTC'
    month = {k: dict(net=money(s['Total Net Profit'])[0], ticks=int(s['Ticks']), quality=s['History Quality'], trades=report.trades(deals)) for k, (s, _, _, deals) in month.items()}
    values = dict(month=month, freeze=f, starts=STARTS, ends=ENDS, n=n, pc=pc, day=day, year=year, a=a, b=b, stress=stress, checks=n(int(checks[1])), P=protections, sha=sha, png=lambda f: (HOME / f).as_uri(),
                  variants=len(variants), profitable=sum(float(v['net_usd']) > 0 for v in variants), passed=sum(v['meets_all_rules'] == 'yes' for v in variants),
                  chart=draw.balance([(t['period'][p], STARTS[p], ENDS[p], trades[p]) for p in (A, B)], plain,
                                     dict(percent=t['percent'], digits=year, fall=t['fall'], begin=t['begin'].format(plain(10000)))),
                  bars=draw.years([(year(y), v) for y, _, _, v in a['years']] + [None] + [(year(y), v) for y, _, _, v in b['years']], plain, dict(percent=t['percent'])))
    values['words'] = {k: w(values) for k, w in t['words'].items()}
    body = t['body'](values)
    out = HOME / f'client/report-{lang}.pdf'
    page = out.with_suffix('.tmp.html')
    style = ('.k td:first-child, .k th:first-child{width:37%} .k td, .k th{padding-top:1.2pt;padding-bottom:1.2pt;line-height:1.62} .num{white-space:nowrap} figure{margin:8pt 0 10pt} figure img{width:78%;display:block;border:1px solid #cfd8de;border-radius:6pt} '
             'figcaption{font-size:9.4pt;color:#46525e} h1{margin-top:6pt} h2.break{margin-top:0} .k + .keep h2{margin-top:10pt} td.ok{color:#006c10;font-weight:700;text-align:center;width:9%} .long td{font-size:9.6pt;line-height:1.65} .long td:first-child{width:22%} '
             '.hash{font-family:"DejaVu Sans Mono",monospace;font-size:7.6pt;direction:ltr;text-align:left;word-break:break-all} svg{display:block;margin:2pt 0 6pt}')
    page.write_text(f'<!doctype html><html lang="{lang}" dir="rtl"><meta charset="utf-8"><title>{t["title"]}</title><link rel="stylesheet" href="{(TOOLS / "page.css").as_uri()}">'
                    f'<style>{style}</style><body>{body}', encoding='utf-8')
    subprocess.run(['node', str(TOOLS / 'page.js'), str(page), str(out)], check=True)
    page.unlink()
    print(out.name, re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', str(out)], capture_output=True, text=True).stdout)[1], 'pages')


if __name__ == '__main__':
    for lang in sys.argv[1:] or ('fa', 'ar'):
        build(lang)
