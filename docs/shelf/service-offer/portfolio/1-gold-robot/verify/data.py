"""Prepares the free HistData.com files (XAU/USD) for the tests.

  python3 data.py minutes <folder with the zips> <npz folder> 2015 2016 ...     one-minute bars -> server time, checked
  python3 data.py spread  <tick zip> <year>                                     spread of a month of real ticks, by hour
  python3 data.py symbol  <npz folder> <MQL5\\Files\\gold> 2015 2016 ... [x2]     files for MakeSymbol.mq5 (x2: double cost)
  python3 data.py ticks   <tick zip> <year> <MQL5\\Files\\gold>                   a month of real ticks for MakeSymbol.mq5

Zip names: m1_xauusd_2015.zip (whole year), m1_xauusd_2026-3.zip (month of the current year), tick_xauusd_2026-3.zip.

The clock of the files was found by checking market openings and scheduled US news against them:
2015-2018 New York time, from 2019 London time minus five hours. Both are turned into New York + 7 hours, the server
time most brokers use, so a trading day has 24 hours from 00:00 and there is no Sunday bar.
"""
import io, sys, zipfile
from pathlib import Path
import numpy as np
import pandas as pd
import model


def server(t, year):
    """Text time of a HistData file -> server time."""
    if year >= 2019:
        t = (t + pd.Timedelta(hours=5)).dt.tz_localize('Europe/London').dt.tz_convert('America/New_York').dt.tz_localize(None)
    return t + pd.Timedelta(hours=7)


def read(path, sep, names, kinds):
    with zipfile.ZipFile(path) as z:
        name = [n for n in z.namelist() if n.lower().endswith('.csv')][0]
        return pd.read_csv(io.BytesIO(z.read(name)), sep=sep, header=None, names=names, usecols=range(len(names)), dtype=kinds)


def minutes(source, out, years):
    for year in map(int, years):
        whole = Path(source) / f'm1_xauusd_{year}.zip'
        files = [whole] if whole.exists() else sorted(Path(source).glob(f'm1_xauusd_{year}-*.zip'), key=lambda p: int(p.stem.split('-')[1]))
        d = pd.concat([read(f, ';', ['t', 'o', 'h', 'l', 'c'], {'t': str}) for f in files], ignore_index=True)
        raw = len(d)
        d['s'] = server(pd.to_datetime(d.pop('t'), format='%Y%m%d %H%M%S'), year)
        d = d.drop_duplicates()                                    # the October clock change repeats one hour exactly
        merged = int(d.s.duplicated().sum())                       # from June 2026 some minutes come in two pieces
        g = d.groupby('s', sort=True)
        d = pd.DataFrame({'o': g.o.first(), 'h': g.h.max(), 'l': g.l.min(), 'c': g.c.last()}).reset_index()
        days = d.groupby(d.s.dt.date).size()
        weekdays = pd.bdate_range(f'{year}-01-01', str(d.s.max().date()))
        print(f"{year}: {raw} lines -> {len(d)} minutes ({merged} merged), weekend minutes {int((d.s.dt.dayofweek >= 5).sum())}, "
              f"minutes in hour 0: {int((d.s.dt.hour == 0).sum())}, weekdays without data {sum(x.date() not in days.index for x in weekdays)}, "
              f"weekdays with fewer than 1200 minutes {sum(v < 1200 for k, v in days.items() if k.weekday() < 5)}")
        np.savez(Path(out) / f'm1_{year}.npz', t=d.s.values.astype('datetime64[s]').astype('int64'), **{k: d[k].values for k in 'ohlc'})


def ticks_of(path, year):
    d = read(path, ',', ['t', 'bid', 'ask'], {'t': str})
    hour = pd.to_datetime(d.t.str.slice(0, 11), format='%Y%m%d %H')
    unique, where = np.unique(hour.values, return_inverse=True)
    start = server(pd.Series(unique), year).values.astype('datetime64[ms]').astype('int64')
    text = d.t.str
    inside = (text.slice(11, 13).astype(int) * 60 + text.slice(13, 15).astype(int)) * 1000 + text.slice(15, 18).astype(int)
    return start[where] + inside.values, d.bid.values, d.ask.values


def spread(path, year):
    t, bid, ask = ticks_of(path, int(year))
    s, hour = ask - bid, t // 3600000 % 24
    print(f'{Path(path).stem}: {len(s)} ticks, bid {bid.min():.1f} to {bid.max():.1f}, spread mean {s.mean():.3f}, median {np.median(s):.3f}, mean in basis points {(s / bid).mean() * 1e4:.2f}')
    print('  mean by server hour: ' + ' '.join(f'{h}:{s[hour == h].mean():.2f}' for h in np.unique(hour)))


def symbol(source, out, years, cost):
    Path(out).mkdir(parents=True, exist_ok=True)
    for year in map(int, years):
        d = model.Data(source, [year])
        r = np.empty(len(d.t), dtype=[(k, '<i4') for k in ('t', 'o', 'h', 'l', 'c', 's')])
        r['t'], r['s'] = d.t, np.rint(d.sp * cost * 100)
        for k in 'ohlc':
            r[k] = np.rint(getattr(d, k) * 100)
        r.tofile(Path(out) / f"{year}{'x2' if cost == 2 else ''}.bin")
        print(year, len(r), 'minutes, spread', r['s'].min() / 100, 'to', r['s'].max() / 100, 'mean', round(r['s'].mean() / 100, 3))


def ticks(path, year, out):
    t, bid, ask = ticks_of(path, int(year))
    r = np.empty(len(t), dtype=[('t', '<i8'), ('b', '<i4'), ('a', '<i4')])
    r['t'], r['b'], r['a'] = t, np.rint(bid * 100), np.rint(ask * 100) + 7        # 7 USD per lot commission, as in the minutes
    r = r[np.argsort(r['t'], kind='stable')]
    name = Path(path).stem.split('_')[-1]
    r.tofile(Path(out) / f'ticks_{name}.bin')
    print(name, len(r), 'ticks from', *pd.to_datetime([r['t'][0], r['t'][-1]], unit='ms'))


if __name__ == '__main__':
    what, a = sys.argv[1], sys.argv[2:]
    if what == 'minutes': minutes(a[0], a[1], a[2:])
    elif what == 'spread': spread(*a)
    elif what == 'symbol': symbol(a[0], a[1], [x for x in a[2:] if x != 'x2'], 2 if 'x2' in a else 1)
    elif what == 'ticks': ticks(*a)
