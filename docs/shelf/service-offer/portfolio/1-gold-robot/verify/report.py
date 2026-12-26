"""Reads the HTML report of the MetaTrader 5 Strategy Tester."""
import calendar, html, re, time

seconds = lambda s: calendar.timegm(time.strptime(s, '%Y.%m.%d %H:%M:%S'))
number = lambda s: float(s.replace(' ', ''))


def rows(source):
    raw = source if isinstance(source, bytes) else open(source, 'rb').read()
    text = raw.decode('utf-16') if raw[:2] in (b'\xff\xfe', b'\xfe\xff') else raw.decode('utf-8', 'replace')
    clean = lambda c: html.unescape(re.sub(r'<[^>]+>', '', c)).replace('\xa0', ' ').strip()
    return [[clean(c) for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', r, re.S)] for r in re.findall(r'<tr[^>]*>(.*?)</tr>', text, re.S)]


def read(source):
    """source: path or bytes of a report. Returns summary (name -> value), inputs (list of name=value), orders and deals (rows as they stand there)."""
    summary, inputs, orders, deals, part = {}, [], [], [], ''
    for r in rows(source):
        if len(r) == 1 and r[0] in ('Orders', 'Deals', 'Settings', 'Results'):
            part = r[0]
        elif part in ('', 'Settings', 'Results') and len(r) >= 2:
            if r[0] in ('', 'Inputs:') and len(r) == 2:
                inputs.append(r[1])
            else:
                i = 0
                while i + 1 < len(r):
                    if r[i].endswith(':'):
                        summary[r[i][:-1]] = r[i + 1]
                        i += 1
                    i += 1
        elif part == 'Deals' and len(r) == 13 and r[0] != 'Time':
            deals.append(r)
        elif part == 'Orders' and len(r) >= 10 and r[0] != 'Open Time':
            orders.append(r)
    return summary, inputs, orders, deals


def trades(deals):
    """Every position from its two deals. Only for a robot that holds one position at a time."""
    out, opened, balance = [], None, None
    for d in deals:
        if d[2] == 'balance' or d[3] == 'balance':
            balance = number(d[11])
        elif d[4] == 'in':
            assert opened is None, 'two positions at the same time'
            opened, before = d, balance
        elif d[4] == 'out':
            out.append(dict(t=seconds(opened[0]), s=1 if opened[3] == 'buy' else -1, v=number(opened[5]), e=number(opened[6]),
                            x=seconds(d[0]), p=number(d[6]), gain=number(d[10]), swap=number(d[9]), fee=number(d[8]) + number(opened[8]),
                            balance=number(d[11]), before=before, why=d[12]))
            balance, opened = out[-1]['balance'], None
    assert opened is None
    return out
