"""Writes every settings file of this folder from the default values in the source, so a value is never typed twice.

python3 settings.py                writes ../settings/GoldChannel.set, ../settings/protections/*.set and ../settings/stress/*.set
python3 settings.py <folder>...    writes the same files flat into each folder (for a terminal: MQL5/Profiles/Tester)
"""
import calendar, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
CODE = {'PERIOD_H1': '16385', 'PERIOD_H4': '16388', 'SIDE_BOTH': '0', 'SIDE_BUY': '1', 'SIDE_SELL': '2'}
day = lambda *a: str(calendar.timegm((*a, 0, 0, 0)))

# one run for every protection: only the named values differ from the main setting. InpCheck, InpFrom and InpUntil exist only in GoldChannel_Checks
PROTECTIONS = {
    'dayloss': dict(InpDayLoss='0.5'),
    'totalloss': dict(InpTotalLoss='5.0'),
    'spread': dict(InpMaxSpread='4.0'),
    'wait': dict(InpTF='16388', InpChannel='20', InpExitChannel='10', InpTrendDays='0', InpHourFrom='0', InpHourTo='6', InpEntryWindow='239', InpMaxSpread='3.0'),
    'night': dict(InpHourFrom='22', InpHourTo='6', InpMaxSpread='0'),
    'friday': dict(InpFridayClose='true', InpFridayHour='20'),
    'breakeven': dict(InpBreakEven='1.0'),
    'target': dict(InpTakeProfit='2.0'),
    'fixed': dict(InpFixedLot='0.05', InpMaxLot='0.04'),
    'fixed5': dict(InpFixedLot='0.05'),
    'sell': dict(InpSide='2'),
    'tiny': {},                                                    # main setting with a deposit of 100
    'bad': dict(InpRisk='50.0'),
    'norestart': dict(InpDayLoss='0.5', InpBreakEven='1.0'),
    'restart': dict(InpDayLoss='0.5', InpBreakEven='1.0', InpCheck='0'),
    'empty': dict(InpDayLoss='0.5', InpBreakEven='1.0', InpCheck='7'),
    'money': dict(InpTotalLoss='8.0', InpCheck='1', InpFrom=day(2015, 9, 1), InpUntil=day(2016, 3, 1)),
    'foreign': dict(InpCheck='2', InpFrom=day(2015, 5, 1), InpUntil=day(2015, 9, 1)),
    'netting': dict(InpCheck='3', InpFrom=day(2015, 5, 1), InpUntil=day(2015, 9, 1)),
    'refuse': dict(InpDayLoss='0.5', InpBreakEven='1.0', InpCheck='4'),
    'lost': dict(InpCheck='5'),
    'buttons': dict(InpTotalLoss='4.0', InpCheck='6', InpFrom=day(2015, 4, 9), InpUntil=day(2015, 5, 18)),
}
# every setting that is one step away in the 64 variants
STRESS = {
    'next-h4': dict(InpTF='16388'),
    'next-channel-40': dict(InpChannel='40', InpExitChannel='13'),
    'next-channel-100': dict(InpChannel='100', InpExitChannel='33'),
    'next-exit-30': dict(InpExitChannel='30'),
    'next-no-trend': dict(InpTrendDays='0'),
    'next-stop-2': dict(InpStopAtr='2.0'),
}


def defaults():
    found = []
    for line in open(HERE / '../source/GoldChannel/Lang_en.mqh', encoding='utf-8-sig'):
        m = re.match(r'input (?!group)\S+\s+(\w+)\s*=\s*([^;]+?)\s*;', line)
        if m:
            found.append((m[1], CODE.get(m[2], m[2])))
    return found


def write(path, changes):
    values = dict(defaults())
    values.update(changes)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b'\xff\xfe' + ''.join(f'{k}={v}\r\n' for k, v in values.items()).encode('utf-16-le'))   # as MetaTrader itself saves it


if __name__ == '__main__':
    flat = [Path(p) for p in sys.argv[1:]]
    for folder, group in (('', {'GoldChannel': {}}), ('protections', PROTECTIONS), ('stress', STRESS)):
        for name, changes in group.items():
            for target in [f / f'{name}.set' for f in flat] or [HERE.parent / 'settings' / folder / f'{name}.set']:
                write(target, changes)
    print(len(defaults()), 'settings,', 1 + len(PROTECTIONS) + len(STRESS), 'files')
