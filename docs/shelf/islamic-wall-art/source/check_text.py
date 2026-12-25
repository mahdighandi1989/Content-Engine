"""Letters.   python check_text.py

1. every Arabic word that reaches a print is, joined up again, exactly the source string (Kufic phrases and Quran verses),
   and every Kufic word carries the right number of dots
2. no character fell back to an empty 'missing glyph' box
3. on the verse pages no word touches its neighbour and no vowel or pause sign touches the line above or below"""
import itertools, sys
from concurrent.futures import ProcessPoolExecutor
import designs as D, naskh as N, kufic as K, scene as Sc, ink as I

VERSES = {'10-ayat-al-kursi': ('2:255',), '11-al-ikhlas': ('1:1', '112:1', '112:2', '112:3', '112:4'), '12-ash-sharh': ('94:5', '94:6')}
PHRASES = {'01': 'سبحان الله', '02': 'الحمد لله', '03': 'الله أكبر', '04': 'صبر', '05': 'شكر', '06': 'توكل',
           '07': 'بسم الله الرحمن الرحيم', '08': 'السلام عليكم', '09': 'ما شاء الله'}
DOTS = {'ب': 1, 'ت': 2, 'ي': 2, 'ن': 1, 'ش': 3, 'أ': 1}         # diamonds a letter carries (the hamza counts as one)
WORDS, LINES = 0.05, 0.10                                     # smallest gap allowed, in ems

def verse(key, ratio):
    lines = []; put = N.put_line
    def spy(sc, toks, cx, base, size, ink, accent):
        x = cx+N.measure(toks, size)/2; ws = []
        for i, t in enumerate(toks):
            if i: x -= N.SPACE*size
            if t == '*': x -= N.STAR*size; ws.append((t, None)); continue
            o, _, adv = N._w(t); q = size/1000; x -= adv*q; ws.append((t, I.solid(o.transformed(q, q, x, base).ops)))
        lines.append((size, ws)); return put(sc, toks, cx, base, size, ink, accent)
    N.put_line = spy; D.draw(key, ratio); N.put_line = put; bad = []
    drawn = ' '.join(t for _, ws in lines for t, _ in ws if t != '*'); want = ' '.join(D.QURAN[k] for k in VERSES[key])
    if drawn != want: bad.append('TEXT DIFFERS FROM THE SOURCE')
    lines = [(s, [(t, g) for t, g in ws if g is not None]) for s, ws in lines]
    for s, ws in lines:
        for (a, g), (b, h) in zip(ws, ws[1:]):
            if g.distance(h) < WORDS*s: bad.append(f'words {N.bare(a)} | {N.bare(b)} {g.distance(h)/s:.3f} em')
    for (s, u), (_, v) in zip(lines, lines[1:]):
        for (a, g), (b, h) in itertools.product(u, v):
            if g.distance(h) < LINES*s: bad.append(f'lines {N.bare(a)} / {N.bare(b)} {g.distance(h)/s:.3f} em')
    return f'{key} {ratio}: {len(want)} characters, {len(lines)} lines', bad

def kufic(key, ratio):
    seen = []; word = K.word
    def spy(text, *a, **k): r = word(text, *a, **k); seen.append((text, K.spell(r[2]), len(r[1]))); return r
    K.word = spy; D.draw(key, ratio); K.word = word
    want = PHRASES[key[:2]].split(' '); n = len(want); got = [s for _, s, _ in seen]
    bad = [] if ' '.join(D.DESIGNS[key]['rows']).split(' ') == want and got and len(got) % n == 0 and set(got) == set(want) and all(a == b for a, b, _ in seen) else [f'spelling {got}']
    bad += [f'{t}: {m} dots' for t, _, m in seen if m != sum(DOTS.get(c, 0) for c in t)]
    return f'{key} {ratio}: {PHRASES[key[:2]]}', bad

def one(a):
    key, ratio = a
    try: return (verse if key in VERSES else kufic)(key, ratio)
    except ValueError as e: return f'{key} {ratio}', [str(e)]       # lettering.shape raises on a missing glyph

if __name__ == '__main__':
    jobs = [(k, r) for k in D.DESIGNS if k[:2] <= '12' for r in Sc.RATIOS]; wrong = 0
    with ProcessPoolExecutor(4) as ex:
        for name, bad in ex.map(one, jobs): wrong += bool(bad); print('BAD ' if bad else 'ok  ', name, '; '.join(bad))
    print(f'{len(jobs)-wrong} of {len(jobs)} lettered prints passed'); sys.exit(bool(wrong))
