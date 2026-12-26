"""Decides, from the deals and the journal of the tester, whether every protection of the robot did what the order sheet says.

python3 judge.py <folder with gc_<run>.htm and gc_<run>.log> <folder with m1_<year>.npz> [protections.json]
One run per protection; the settings of each run are in ../settings/protections. Exit code 1 if a promise was broken.
"""
import calendar, json, os, re, sys, time
import numpy as np
import model, report

folder, npz = sys.argv[1:3]
at = lambda t: time.strftime('%Y-%m-%d %H:%M', time.gmtime(t))
moment = lambda text: calendar.timegm(time.strptime(text, '%Y.%m.%d %H:%M:%S'))
day = lambda t: t // 86400
weekday = lambda t: (t // 86400 + 3) % 7                           # 0 is Monday
hour = lambda t: t // 3600 % 24
results = []


def journal(name):
    return open(f'{folder}/gc_{name}.log', encoding='utf-8').read()


def run(name):
    """(trades of the robot, its own journal lines, the lines of the tester); every line as (time, text)."""
    path, opened, trades, robot, tester = f'{folder}/gc_{name}.htm', {}, [], [], []
    for d in report.read(path)[3] if os.path.exists(path) else []:
        if d[4] == 'in':
            opened[d[2], d[3], d[5]] = d
        elif d[4] == 'out':
            o = opened.pop((d[2], 'sell' if d[3] == 'buy' else 'buy', d[5]))
            if 'somebody' not in o[12]:
                trades.append(dict(t=moment(o[0]), s=1 if o[3] == 'buy' else -1, v=float(o[5]), e=report.number(o[6]), x=moment(d[0]),
                                   p=report.number(d[6]), net=report.number(d[10]) + report.number(d[9]), why=d[12]))
    for line in journal(name).splitlines():
        m = re.match(r'\S+\t\d\t\S+\t([^\t]*)\t(\d{4}\.\d\d\.\d\d \d\d:\d\d:\d\d)   (.*)', line)
        if m:
            (robot if m[1].startswith('GoldChannel') else tester).append((moment(m[2]), m[3]))
    return sorted(trades, key=lambda a: a['t']), robot, tester


def having(lines, text):
    return [(t, x) for t, x in lines if text in x]


def entries(lines):
    """(time, volume, price, stop, stop distance, spread) of every entry the robot reports."""
    found = ((t, re.match(r'(?:buy|sell) ([\d.]+) at ([\d.]+), stop ([\d.]+), distance ([\d.]+), spread ([\d.]+)', x)) for t, x in lines)
    return [(t, *map(float, m.groups())) for t, m in found if m]


def say(name, kept, text, *numbers):
    results.append(dict(name=name, kept=bool(kept), text=text, numbers=numbers))
    print(f"{'PASS' if kept else 'FAIL'} {name:<11}{text}")


# ---------------------------------------------------------------- loss limits
T, L, J = run('dayloss')
hits = [(t, *map(float, re.findall(r'equity ([\d.]+), day started with ([\d.]+)', x)[0])) for t, x in having(L, 'daily loss limit: equity')]
later = [a for t, _, _ in hits for a in T if a['t'] > t and day(a['t']) == day(t)]
left = [a for t, _, _ in hits for a in T if a['t'] <= t and a['x'] > t + 60]
again = sum(any(day(a['t']) == day(t) + 1 for a in T) for t, _, _ in hits)
largest = max((start - equity) / start * 100 for _, equity, start in hits)
say('dayloss', len(hits) >= 20 and not later and not left and again and all(e <= s * 0.995 for _, e, s in hits),
    f'limit 0.5%: fired on {len(hits)} days, largest loss of the day at that moment {largest:.2f}%, entries later the same day {len(later)}, '
    f'positions left open {len(left)}, traded again the next day {again} times', len(hits), round(largest, 2), again)

T, L, J = run('totalloss')
hits = having(L, 'total loss limit: equity')
equity, base = map(float, re.findall(r'equity ([\d.]+), measured from ([\d.]+)', hits[0][1])[0])
after = [a for a in T if a['t'] > hits[0][0]]
refused = len(having(L, 'skipped: total loss limit'))
say('totalloss', len(hits) == 1 and not after and equity <= base * 0.95 and refused and all(a['x'] <= hits[0][0] + 60 for a in T),
    f'limit 5%: fired once at {equity:.2f} (measured from {base:.2f}), entries after it {len(after)}, signals refused after it {refused}', equity, base, refused)

# ---------------------------------------------------------------- spread, hours, weekend
T, L, J = run('spread')
E, waits, expired = entries(L), len(having(L, 'waiting: spread')), len(having(L, 'it expired; waiting: spread'))
above = [a for a in E if a[5] > a[4] * 0.04 + 1e-9]
say('spread', waits and expired and not above and len(E) == len(T) > 0,
    f'limit 4% of the stop distance: {len(E)} entries, above the limit {len(above)}; {waits} waits, {expired} signals expired while waiting', len(E), waits, expired)

T, L, J = run('wait')
E, waits = entries(L), {t // 14400 for t, _ in having(L, 'waiting: spread')}
late = [a for a in E if a[0] % 14400 >= 60 and a[0] // 14400 in waits]
above = [a for a in E if a[5] > a[4] * 0.03 + 1e-9]
say('wait', late and not above and len(E) == len(T),
    f'limit 3%, a signal lives 239 minutes: {len(late)} of {len(E)} entries came after a wait, above the limit {len(above)}', len(late), len(E))

T, L, J = run('night')
hours = sorted({hour(a['t']) for a in T})
say('night', T and set(hours) <= {22, 23, 0, 1, 2, 3, 4, 5} and 22 in hours and min(hours) < 6,
    f"entry hours 22 to 6: {len(T)} entries, only in the hours {', '.join(map(str, hours))}", len(T))

T, L, J = run('friday')
over = [a for a in T if any(weekday(q * 86400) == 5 for q in range(day(a['t']), day(a['x']) + 1))]
closed = [t for t, x in L if x == 'closing the position: weekend']
say('friday', closed and not over and all(weekday(t) == 4 and hour(t) >= 20 for t in closed),
    f'{len(closed)} positions closed on Friday from 20:00, positions held over a weekend {len(over)} of {len(T)}', len(closed), len(T))

# ---------------------------------------------------------------- break-even and target
data = model.Data(npz, range(2015, 2018))
T, L, J = run('breakeven')
E, reached, kept, exact = {a[0]: a for a in entries(L)}, 0, 0, 0
for a in T:
    risk = E[a['t']][4]
    i, j = np.searchsorted(data.t, a['t']), np.searchsorted(data.t, a['x'] // 60 * 60)      # the minutes before the minute of the exit
    best = data.h[i:j].max(initial=0) - a['e'] if a['s'] > 0 else a['e'] - (data.l[i:j] + data.sp[i:j]).min(initial=9e9)
    if best >= risk:
        reached += 1
        stop = float(re.search(r'sl ([\d.]+)', a['why'])[1]) if 'sl' in a['why'] else a['p']
        kept += (stop - a['e']) * a['s'] >= -1e-9
        exact += abs(stop - a['e']) < 1e-9
say('breakeven', reached and kept == reached and exact,
    f'{reached} positions had once been 1 risk in profit; afterwards the stop was at the entry or better in {kept}, {exact} of them ended exactly there', reached, exact)

T, L, J = run('target')
E = {a[0]: a for a in entries(L)}
hit = [a for a in T if a['why'].startswith('tp')]
off = max(abs((float(a['why'][3:]) - a['e']) * a['s'] - 2 * E[a['t']][4]) for a in hit)
say('target', hit and off < 0.011, f'{len(hit)} of {len(T)} positions closed at the target; it lies 2 stop distances away, largest deviation {off:.2f}', len(hit), len(T))

# ---------------------------------------------------------------- volume, side, small account, wrong setting
T, L, J = run('fixed')
say('fixed', T and {a['v'] for a in T} == {0.04}, f'fixed volume 0.05 with a ceiling of 0.04: {len(T)} entries, all with 0.04', len(T))
T, L, J = run('fixed5')
say('fixed5', T and {a['v'] for a in T} == {0.05}, f'fixed volume 0.05: {len(T)} entries, all with 0.05', len(T))
T, L, J = run('sell')
say('sell', T and all(a['s'] < 0 for a in T), f'sell only: {len(T)} entries, all of them sells', len(T))
T, L, J = run('tiny')
small = len(having(L, 'the risk allowed is smaller than the minimum volume'))
say('tiny', small and not T, f'deposit of 100: {small} signals skipped because the smallest volume would lose more than 1%, entries {len(T)}', small)
text = journal('bad')
say('bad', 'wrong setting: risk per trade must be between 0 and 10 percent' in text and 'market buy' not in text and 'market sell' not in text,
    'risk of 50%: the robot refuses to start and says why')

# ---------------------------------------------------------------- a broker that refuses, and one whose answer is lost
T, L, J = run('refuse')
tries, opened = {}, {a['t'] // 3600 for a in T}
for t, _ in having(L, 'order refused'):
    tries.setdefault(t // 3600, []).append(t)
gave_up = {t // 3600 for t, _ in having(L, 'skipped: the broker refused it 5 times')}
some = [h for h, v in tries.items() if len(v) < 5]
gap = min(b - a for v in tries.values() for a, b in zip(v, v[1:]))
entry_ok = (all(h in opened for h in some) and all(h in gave_up and h not in opened for h, v in tries.items() if len(v) >= 5)
            and max(map(len, tries.values())) == 5 and gap >= 15)
closings, ends = [t for t, _ in having(L, 'closing refused')], sorted(a['x'] for a in T)
closing_ok = closings and all(any(t < e <= t + 45 for e in ends) for t in closings)
stops = [(t, float(m[1])) for t, x in L for m in [re.match(r'stop ([\d.]+) refused', x)] if m]
moved = [(t, float(re.search(r'sl: ([\d.]+)', x)[1])) for t, x in having(J, 'position modified')]
stops_ok = stops and all(any(t <= u <= t + 60 and abs(v - w) < 0.5 for u, w in moved) or any(t <= e <= t + 60 for e in ends) for t, v in stops)
passed = having(L, 'while the broker refused it')
say('refuse', entry_ok and closing_ok and stops_ok and passed,
    f'entries: {len(some)} signals refused 1 to 4 times and then filled, {len(gave_up)} given up after 5, at least {gap} s between two tries; '
    f'closings: {len(closings)} refused, all closed within 45 s; stop changes: {len(stops)} refused, all repeated or the position closed within 60 s; '
    f'positions closed at once because the price had passed the stop the broker refused: {len(passed)}', len(some), len(gave_up), gap, len(closings), len(stops), len(passed))

T, L, J = run('lost')
lost = len(having(L, 'the answer was lost, but the position is open'))
double = sum(b['t'] < a['x'] for a, b in zip(T, T[1:]))
say('lost', lost == len(T) > 0 and not double, f'answer of the broker lost on all {lost} entries: {len(T)} positions, two at the same time {double}', lost)

# ---------------------------------------------------------------- restarts, money in and out, positions of somebody else
A = run('norestart')[0]
T, L, J = run('restart')
restarts = int(re.search(r'CHECK finished, (\d+) restarts', journal('restart'))[1])
say('restart', A and A == T and restarts > 1000,
    f"terminal restarted {restarts} times: {len(T)} trades, {'identical to' if A == T else 'DIFFERENT from'} the run without restarts", restarts, len(T))

# after every restart no money and no account number for 10 seconds and no price history for 20: a limit reached in that moment acts when the account is there.
# Now and then the pause button is pressed in those 10 seconds, or just before the restart; the robot must be paused when the account is back
T, L, J = run('empty')
restarts, waits = int(re.search(r'CHECK finished, (\d+) restarts', journal('empty'))[1]), min(len(having(L, 'waiting for the account')), len(having(L, 'waiting for price history')))
late = [b['x'] - a['x'] for a, b in zip(A, T)]
early, kept_early, saved, kept_saved = map(int, re.search(r'CHECK pause pressed before the account was there: (\d+), kept (\d+); pause saved before a restart: (\d+), kept (\d+)', journal('empty')).groups())
entered = [[a[k] for k in 'tsve'] for a in A] == [[a[k] for k in 'tsve'] for a in T]
say('empty', A and entered and all(0 <= s <= 10 for s in late) and waits > 1000 and not having(L, 'equity 0.00') and early == kept_early > 100 and saved == kept_saved > 100,
    f"no account for 10 seconds and no price history for 20 after each of {restarts} restarts: {len(T)} trades, entries {'identical to' if entered else 'DIFFERENT from'} the run without restarts, "
    f'{sum(s > 0 for s in late)} closings later by {max(late, default=0)} s at most; pause pressed in that time {early} times, kept {kept_early}; pause saved before a restart {saved} times, kept {kept_saved}',
    restarts, len(T), sum(s > 0 for s in late), max(late, default=0), early, saved)

T, L, J = run('money')
moved = having(L, 'account money changed')
amounts = [int(float(re.search(r'by (-?[\d.]+)', x)[1].rstrip('.'))) for _, x in moved]
alarms = [x for t, x in having(L, 'loss limit: equity') if any(day(t) == day(q) for q, _ in moved)]
after = [a for a in T if moved and a['t'] > moved[-1][0]]
say('money', amounts == [-2000, 5000] and not alarms and after,
    f'2000 taken out and 5000 paid in: both limits moved with the money, false alarms on those days {len(alarms)}, entries afterwards {len(after)}', len(after))

start, end = moment('2015.05.01 12:00:00'), moment('2015.09.01 12:00:00')
T, L, J = run('foreign')
other = having(L, 'CHECK the other position')
meanwhile = sum(start < a['t'] < end for a in T)
say('foreign', other and 'volume 0.03, stop 0.00' in other[0][1] and meanwhile,
    f'hedging account: a position of somebody else stayed untouched for four months (volume 0.03, no stop) while the robot traded {meanwhile} times', meanwhile)
T, L, J = run('netting')
other, skipped = having(L, 'CHECK the other position'), having(L, 'another position is open on this symbol')
meanwhile, after = sum(start < a['t'] < end for a in T), sum(a['t'] > end for a in T)
say('netting', not meanwhile and skipped and all(start < t < end for t, _ in skipped) and after and other and 'volume 0.03, stop 0.00' in other[0][1],
    f'netting account (simulated): {len(skipped)} signals skipped while somebody else held a position, entries in that time {meanwhile}, afterwards {after}', len(skipped), after)

# ---------------------------------------------------------------- buttons and panel
T, L, J = run('buttons')
start, end = moment('2015.04.09 00:00:00'), moment('2015.05.18 00:00:00')
paused, skipped = [a for a in T if start <= a['t'] < end], having(L, 'skipped: paused by hand')
running = [a for a in T if a['t'] < start < a['x']]
once, twice, by_hand = having(L, 'CHECK close pressed once'), having(L, 'CHECK close pressed twice'), having(L, 'closing the position: by hand')
limit, restarted = having(L, 'total loss limit: equity'), having(L, 'restarted by hand')
between = [a for a in T if limit and restarted and limit[0][0] < a['t'] < restarted[0][0]]
after = [a for a in T if restarted and a['t'] > restarted[0][0]]
say('buttons', not paused and skipped and running and once and running[0]['x'] > once[0][0] + 3600 and running[0]['why'].startswith('sl') and len(by_hand) == 1 and twice
    and by_hand[0][0] == twice[0][0] and any(a['x'] == by_hand[0][0] for a in T) and limit and restarted and not between and after,
    f"pause: {len(skipped)} signals skipped, entries {len(paused)}, the open position went on to its own stop ({at(running[0]['x']) if running else '-'}); "
    f'one press on close did nothing, two presses closed at once; after the total loss limit entries before "start again" {len(between)}, after it {len(after)}', len(skipped), len(after))

counts = [re.search(r'next decision: (\d+) bars, (\d+) differ', journal(n)) for n in ('restart', 'refuse', 'buttons', 'money', 'lost', 'foreign', 'netting')]
say('panel', all(m and int(m[2]) == 0 and int(m[1]) > 5000 for m in counts),
    f'prices on the panel against the decision taken when the bar closed: {sum(int(m[1]) for m in counts if m)} bars in {len(counts)} runs, different {sum(int(m[2]) for m in counts if m)}', sum(int(m[1]) for m in counts if m), len(counts))

good = sum(r['kept'] for r in results)
print(good, 'of', len(results), 'passed')
if len(sys.argv) > 3:
    with open(sys.argv[3], 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(r, ensure_ascii=False) for r in results) + '\n]\n')
sys.exit(good != len(results))
