"""Recomputes every trade of a tester report from the raw minutes and compares the two, trade by trade.

python3 compare.py <report.htm> <folder with m1_<year>.npz> <first year> <last year> <start yyyy-mm-dd> <end yyyy-mm-dd> [out]
writes out.csv (every trade of both) and out.json (the numbers below)
"""
import calendar, csv, json, math, statistics, sys, time
import numpy as np
import model, report

path, folder, first, last, start, end = sys.argv[1:7]
at = lambda s: calendar.timegm(time.strptime(s, '%Y-%m-%d'))
show = lambda t: time.strftime('%Y-%m-%d %H:%M', time.gmtime(t))
summary, _, _, deals = report.read(path)
A = report.trades(deals)
data = model.Data(folder, range(int(first), int(last) + 1))
B, _ = model.run(data, 3600, 60, 20, 50, 3, at(start), at(end))

hour = lambda x: x['t'] // 3600
left, right = {hour(x): x for x in A}, {hour(x): x for x in B}
only = sorted(set(left) ^ set(right))
pairs = [(left[k], right[k]) for k in sorted(set(left) & set(right))]
print(f"MetaTrader {len(A)} trades, model {len(B)} trades, matched by bar {len(pairs)}, unmatched {len(only)}")
for k in only:
    x = left.get(k) or right[k]
    print('   only in', 'MetaTrader' if k in left else 'the model', show(x['t']), 'buy' if x['s'] > 0 else 'sell', x['e'], '->', show(x['x']), x['p'])
size = lambda balance, distance: round(math.floor(balance * 0.01 / (distance * 100) / 0.01 + 1e-9) * 0.01, 2)
entry = [abs(a['e'] - b['e']) for a, b in pairs]
exit_ = [abs(a['p'] - b['p']) for a, b in pairs]
late = [(a, b) for a, b in pairs if abs(a['x'] // 60 - b['x'] // 60) > 0]
volume = [(a, b) for a, b in pairs if abs(a['v'] - size(a['before'], b['dist'])) > 1e-9]
interest = [a['swap'] - b['swap'] * a['v'] / b['v'] for a, b in pairs]
print('same side:', sum(a['s'] == b['s'] for a, b in pairs), '| entry price differs:', sum(x > 0.0051 for x in entry), f'(largest {max(entry):.2f})')
print(f'exit price: median difference {statistics.median(exit_):.3f}, largest {max(exit_):.2f}; exit in another minute: {len(late)}')
for a, b in late[:12]:
    print('   ', show(a['t']), 'exit', show(a['x']), a['p'], a['why'], '| model', show(b['x']), b['p'], b['why'])
print(f'volume not explained by the balance of MetaTrader and the 1% rule: {len(volume)}')
for a, b in volume[:12]:
    print('   ', show(a['t']), a['v'], 'expected', size(a['before'], b['dist']), 'balance', a['before'], 'distance', b['dist'])
print(f"interest: MetaTrader {sum(a['swap'] for a in A):.2f}, model with the same volumes {sum(b['swap'] * a['v'] / b['v'] for a, b in pairs):.2f}, largest difference in one trade {max(map(abs, interest)):.2f}")
print(f"net profit: MetaTrader {sum(a['gain'] + a['swap'] + a['fee'] for a in A):.2f} (report says {summary.get('Total Net Profit')}), model {sum(b['gain'] + b['swap'] for b in B):.2f}")
price = sum((a['p'] - b['p']) * a['s'] * a['v'] * 100 for a, b in pairs)
growth = sum((b['gain'] + b['swap']) * (a['v'] / b['v'] - 1) for a, b in pairs)
total = sum(a['gain'] + a['swap'] + a['fee'] for a, b in pairs) - sum(b['gain'] + b['swap'] for a, b in pairs)
print(f'the difference of {total:.2f} in the matched trades: exit prices {price:.2f}, smaller or larger volumes because the balance differs {growth:.2f}, rest {total - price - growth:.2f}')
if len(sys.argv) > 7:
    first_minute, last_minute = data.t.searchsorted(at(start)), data.t.searchsorted(at(end)) - 1
    gold = data.c[first_minute:last_minute + 1]                    # gold itself: largest fall from a former peak, by closing prices of minutes
    with open(sys.argv[7] + '.json', 'w') as f:
        json.dump(dict(metatrader=len(A), model=len(B), matched=len(pairs), unmatched=len(only), side_differs=sum(a['s'] != b['s'] for a, b in pairs),
                       entry_differs=sum(x > 0.0051 for x in entry), exit_median=statistics.median(exit_), exit_largest=max(exit_), other_minute=len(late),
                       volume_unexplained=len(volume), net=sum(a['gain'] + a['swap'] + a['fee'] for a in A), model_net=sum(b['gain'] + b['swap'] for b in B),
                       from_exits=price, from_volumes=growth, gold_first=float(data.o[first_minute]), gold_last=float(data.c[last_minute]),
                       gold_fall=float((1 - gold / np.maximum.accumulate(gold)).max() * 100)), f, indent=1)
    with open(sys.argv[7] + '.csv', 'w', newline='') as f:
        w = csv.writer(f)
        w.writerow('opened,side,volume,entry,closed,exit,result_usd,interest_usd,balance_usd,reason,model_entry,model_closed,model_exit,model_reason,exit_difference'.split(','))
        for a, b in pairs:
            w.writerow([show(a['t']), 'buy' if a['s'] > 0 else 'sell', f"{a['v']:.2f}", f"{a['e']:.2f}", show(a['x']), f"{a['p']:.2f}", f"{a['gain'] + a['swap'] + a['fee']:.2f}",
                        f"{a['swap']:.2f}", f"{a['balance']:.2f}", a['why'].split()[0] if a['why'] else 'closed', f"{b['e']:.2f}", show(b['x']), f"{b['p']:.2f}", b['why'], f"{a['p'] - b['p']:+.2f}"])
