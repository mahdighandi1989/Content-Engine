"""Independent model of the gold robot, in Python, on one-minute bars.

It shares no code with the MQL5 robot. It was written from the order sheet and is used twice: to compare the 64
design variants on 2015-2020, and to recompute every trade of the MetaTrader reports (compare.py).
Times are server times (New York + 7 hours) as seconds since 1970. Prices are bid prices; a buy opens and a sell
closes at bid + spread.
"""
import math
import numpy as np

DAY = 86400
# spread by server hour, relative to the average: the largest ratio found in four months of real ticks
HOUR = np.ones(24)
for h, v in {0: 2.3, 1: 1.6, 2: 1.25, 3: 1.12, 4: 1.05, 7: 1.12, 13: 1.07, 14: 1.14, 23: 1.19}.items():
    HOUR[h] = v


class Data:
    """One-minute bars of the given years, with the spread every minute is charged."""

    def __init__(self, folder, years):
        z = [np.load(f'{folder}/m1_{y}.npz') for y in years]
        join = lambda k: np.concatenate([a[k] for a in z])
        cents = lambda k: np.rint(join(k) * 100) / 100
        self.t = join('t')
        self.o, self.c = cents('o'), cents('c')
        self.h = np.maximum.reduce([cents('h'), self.o, self.c])
        self.l = np.minimum.reduce([cents('l'), self.o, self.c])
        # 0.35 USD or 1.8 basis points, whichever is larger, times the hour factor, plus 7 USD per lot commission
        self.sp = np.ceil(100 * np.maximum(0.35, 1.8e-4 * join('c')) * HOUR[(self.t // 3600) % 24] + 7) / 100
        self._bars = {}

    def bars(self, seconds, spread):
        """Bars of a longer timeframe; ha is the highest ask inside the bar."""
        if seconds not in self._bars:
            k = self.t // seconds
            first = np.flatnonzero(np.r_[True, k[1:] != k[:-1]])
            last = np.r_[first[1:], len(k)]
            self._bars[seconds] = dict(t=k[first] * seconds, first=first, last=last, o=self.o[first], c=self.c[last - 1],
                                       h=np.maximum.reduceat(self.h, first), l=np.minimum.reduceat(self.l, first))
        b = dict(self._bars[seconds])
        b['ha'] = np.maximum.reduceat(self.h + spread, b['first'])
        return b


def rolling(a, n, f):
    """f over the n values that end at each position."""
    out = np.full(len(a), np.nan)
    if len(a) >= n:
        out[n - 1:] = f(np.lib.stride_tricks.sliding_window_view(a, n), axis=1)
    return out


def run(d, seconds, channel, exit_channel, trend_days, stop_atr, start, end, *, atr=14, risk=1.0, hours=(8, 21),
        max_spread=0.10, day_loss=3.0, deposit=10000.0, window=10, cost=1.0, swap=(6.5, 2.5)):
    """Returns the trades and the equity at the end of every bar."""
    sp = d.sp * cost
    b = d.bars(seconds, sp)
    T, H, L, C, first, last, HA = b['t'], b['h'], b['l'], b['c'], b['first'], b['last'], b['ha']
    before = np.r_[np.nan, C[:-1]]
    true_range = np.fmax(H - L, np.fmax(abs(H - before), abs(L - before)))
    true_range[0] = np.nan
    ATR = rolling(true_range, atr, np.mean)
    top = np.r_[np.nan, rolling(H, channel, np.max)[:-1]]          # the signal bar itself is left out
    bottom = np.r_[np.nan, rolling(L, channel, np.min)[:-1]]
    exit_low, exit_high = rolling(L, exit_channel, np.min), rolling(H, exit_channel, np.max)
    average = None
    if trend_days:                                                 # known when the next bar opens: finished days only
        day = d.bars(DAY, sp)
        mean = rolling(day['c'], trend_days, np.mean)
        j = np.searchsorted(day['t'], np.r_[T[1:], T[-1] + seconds] // DAY * DAY) - 1
        average = np.where(j >= 0, mean[np.maximum(j, 0)], np.nan)

    balance, pos, trades, curve, today, day_equity, blocked = deposit, None, [], [], None, deposit, False
    value = lambda price: (price - pos['e']) * pos['s'] * pos['v'] * 100 + pos['swap'] if pos else 0.0

    def rollover(when, price):                                     # interest for one night, three nights on Wednesday
        weekday = (when // DAY + 3) % 7
        rate = swap[0] if pos['s'] > 0 else swap[1]
        return 0.0 if weekday > 4 else -rate / 100 / 360 * price * pos['v'] * 100 * (3 if weekday == 2 else 1)

    def close(minute, price, why):
        nonlocal balance, pos
        gain = (price - pos['e']) * pos['s'] * pos['v'] * 100
        balance += gain + pos['swap']
        trades.append(dict(t=pos['t'], s=pos['s'], v=pos['v'], e=pos['e'], dist=pos['dist'], x=int(d.t[minute]), p=float(price),
                           gain=gain, swap=pos['swap'], balance=balance, bar=pos['bar'], why=why, before=pos['before']))
        pos = None

    i, stop = max(int(np.searchsorted(T, start)), 1), int(np.searchsorted(T, end))
    while i < stop:
        p, a = i - 1, first[i]                                     # p: the bar that has just finished, a: first minute of this one
        date = int(d.t[a]) // DAY * DAY
        if date != today:
            if pos and today is not None:
                for q in range(today, date, DAY):
                    pos['swap'] += rollover(q, C[p])
            today, blocked = date, False
            day_equity = balance + value(d.o[a] if not pos or pos['s'] > 0 else d.o[a] + sp[a])
        if pos:                                                    # the stop follows the exit channel, only in favour of the position
            if pos['s'] > 0 and pos['sl'] < exit_low[p] < d.o[a]:
                pos['sl'] = float(exit_low[p])
            level = round(exit_high[p] + float(sp[a]), 2)
            if pos['s'] < 0 and d.o[a] + sp[a] < level < pos['sl']:
                pos['sl'] = level
        elif not blocked and not np.isnan(ATR[p]) and not np.isnan(top[p]):
            side = 1 if C[p] > top[p] else -1 if C[p] < bottom[p] else 0
            if side and average is not None and not (C[p] - average[p]) * side > 0:
                side = 0
            distance = round(stop_atr * ATR[p], 2)
            for m in range(a, last[i]) if side else ():
                if d.t[m] >= T[i] + window * 60:
                    break
                if d.t[m] % DAY < 61 * 60 or not hours[0] <= d.t[m] // 3600 % 24 < hours[1] or sp[m] > max_spread * distance:
                    continue                                       # trading opens at 01:01
                volume = math.floor(balance * risk / 100 / (distance * 100) / 0.01 + 1e-9) * 0.01
                if volume < 0.01:
                    break
                price = d.o[m] + sp[m] if side > 0 else d.o[m]
                pos = dict(s=side, e=float(price), sl=round(price - side * distance, 2), v=round(volume, 2), t=int(d.t[m]), m=m,
                           swap=0.0, dist=distance, bar=int(T[p]), before=balance)
                break
        if pos:                                                    # the stop or the daily limit, whichever price comes first
            limit = pos['e'] + (day_equity * (1 - day_loss / 100) - balance - pos['swap']) / (pos['s'] * pos['v'] * 100)
            buy, daily = pos['s'] > 0, day_loss > 0 and (limit > pos['sl'] if pos['s'] > 0 else limit < pos['sl'])
            level = limit if daily else pos['sl']
            if (L[i] <= level) if buy else (HA[i] >= level):
                m0 = max(a, pos['m'])
                hit = np.flatnonzero(d.l[m0:last[i]] <= level if buy else d.h[m0:last[i]] + sp[m0:last[i]] >= level)
                if len(hit):
                    m = m0 + int(hit[0])
                    opened = d.o[m] if buy else d.o[m] + sp[m]
                    price = level if m == pos['m'] else min(level, opened) if buy else max(level, opened)
                    blocked = blocked or daily
                    close(m, round(price, 2), 'daily limit' if daily else 'stop')
        z = last[i] - 1
        curve.append((int(T[i]), balance + value(C[i] if not pos or pos['s'] > 0 else C[i] + sp[z])))
        i += 1
    if pos:
        z = last[stop - 1] - 1
        close(z, d.c[z] if pos['s'] > 0 else d.c[z] + sp[z], 'end of test')
    return trades, curve


def stats(trades, curve, deposit=10000.0):
    equity = np.array([y for _, y in curve])
    peak = np.maximum.accumulate(np.r_[deposit, equity])[1:]
    drawdown = float(((peak - equity) / peak).max())
    net = [a['gain'] + a['swap'] for a in trades]
    won, lost = sum(x for x in net if x > 0), -sum(x for x in net if x <= 0)
    years = (curve[-1][0] - curve[0][0]) / 31557600
    growth = (max(deposit + sum(net), 1) / deposit) ** (1 / years) - 1
    return dict(trades=len(net), net=sum(net), pf=won / lost if lost else math.inf, win=sum(x > 0 for x in net) / max(len(net), 1),
                drawdown=drawdown, growth=growth, ratio=growth / drawdown if drawdown else 0.0, swap=sum(a['swap'] for a in trades))
