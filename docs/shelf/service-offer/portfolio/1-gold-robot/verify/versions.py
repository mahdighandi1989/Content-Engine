"""Version 1.01 was made after the second period had been seen. Did it change a trade? And do the Persian and the Arabic build trade like the English one?

python3 versions.py [commit that holds the reports of 1.00]      writes ../results/version-1.01.csv; needs the full git history, not a shallow clone
Every order and every deal of two tester reports is compared row by row: time, side, volume, price, stop, target, swap, profit, balance and comment.
The two runs with a random delay are never the same twice, because MetaTrader draws a new delay each time; there only the hour and the side of every entry are compared.
"""
import csv, io, subprocess, sys, zipfile
from pathlib import Path
import report

HOME = Path(__file__).resolve().parent.parent
FROZEN = sys.argv[1] if len(sys.argv) > 1 else '89f223ee39719070982a25119b20750d04ff4136'
MAIN = ['GoldChannel-2015-2020', 'GoldChannel-2021-2026']


def reports(read):
    """name -> bytes of every report, from the folder tester-reports; read(name of a file) gives its bytes or None"""
    found = {n: read(n + '.htm') for n in MAIN}
    for pack in ('protections', 'stress', 'languages'):
        raw = read(pack + '.zip')
        if raw:
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                found.update({Path(n).stem: z.read(n) for n in z.namelist() if n.endswith('.htm')})
    return found


def committed(name):
    return subprocess.run(['git', 'show', f'{FROZEN}:./tester-reports/{name}'], cwd=HOME, capture_output=True).stdout or None


def present(name):
    f = HOME / 'tester-reports' / name
    return f.read_bytes() if f.exists() else None


old, new = reports(committed), reports(present)
assert all(old[n] for n in MAIN), 'the reports of 1.00 are not in this clone; fetch the full history'
pairs = [(n, 'version 1.00', old[n], new[n]) for n in new if n in old]
pairs += [(f'lang-{lang}-{part}', 'the English build', new[main], new[f'lang-{lang}-{part}']) for lang in ('fa', 'ar') for part, main in zip(('first', 'second'), MAIN)]
missing = sorted(set(old) - set(new))
signals = lambda deals: [(d[0][:13], d[3]) for d in deals if d[4] == 'in']
rows = []
for name, against, a, b in pairs:
    (_, _, o1, d1), (_, _, o2, d2) = report.read(a), report.read(b)
    if name.startswith('delay-random'):
        kept = 'same entries, random seconds' if signals(d1) == signals(d2) and len(d1) == len(d2) else 'DIFFERENT'
        rows.append([name, against, len(o1), len(o2), kept, len(d1), len(d2), kept])
    else:
        rows.append([name, against, len(o1), len(o2), 'same' if o1 == o2 else 'DIFFERENT', len(d1), len(d2), 'same' if d1 == d2 else 'DIFFERENT'])
with open(HOME / 'results/version-1.01.csv', 'w', newline='', encoding='utf-8') as f:
    csv.writer(f, lineterminator='\n').writerows([['report', 'compared with', 'orders before', 'orders now', 'orders', 'deals before', 'deals now', 'deals']] + rows)
wrong = [r for r in rows if 'DIFFERENT' in r]
print(f"{len(rows)} reports compared, {sum(r[4] == r[7] == 'same' for r in rows)} the same in every order and deal, "
      f"{sum('random' in r[4] for r in rows)} with a random delay and the same entries, {len(wrong)} different, {len(missing)} missing {missing}; "
      f'new in 1.01: {sorted(set(new) - set(old))}')
for r in wrong:
    print(' ', *r)
sys.exit(1 if wrong or missing else 0)
