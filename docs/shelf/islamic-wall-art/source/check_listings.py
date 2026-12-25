"""Reads the finished listing folders back from disk and holds them against Etsy's rules.   python check_listings.py LISTINGS

Rules, all from help.etsy.com: title up to 140 characters and fewer than 15 words; 13 tags of up to 20 characters, letters, numbers, spaces, ' and - only;
the use of AI disclosed in the description; at most 5 files of 20 MB, names of up to 70 plain characters; at most 20 pictures, 4:3 and at least 2000 px on the short side; alt text up to 250 characters."""
import os, re, sys, unicodedata, zipfile
from PIL import Image
import copy_text as T, listing_text as X, designs as D

CRAFT = r'\b(patterns?|templates?|instructions?|guides?|tutorials?|cut files?)\b'          # Etsy bans craft patterns and instructions made with AI; this is finished wall art
SOFT = 'beautiful stunning perfect amazing unique best-selling gorgeous exclusive luxury handmade handcrafted hand-drawn hand-painted free cheap'.split()
bare = lambda s: ''.join(c for c in unicodedata.normalize('NFC', s.replace('ٱ', 'ا').replace('ـ', '')) if unicodedata.category(c) != 'Mn' and c != ' ')

def blocks(t): return re.findall(r'^## (.+?)\n\n```text\n(.*?)\n```', t, re.S | re.M)

def check(root, name):
    bad = []; need = lambda ok, msg: None if ok else bad.append(msg); d = os.path.join(root, name); page = open(os.path.join(d, 'listing.md'), encoding='utf-8').read(); b = dict(blocks(page)); title, tags, text = b['عنوان'], b['برچسب‌ها'].split(', '), b['توضیح']
    need(('**وضعیت:** '+X.STATE[name in X.TRIAL]) in page, 'status')
    # title
    w = [q for q in re.findall(r"[\w:]+", title)]; need(len(title) <= 140, f'title {len(title)} characters'); need(len(w) < 15, f'title {len(w)} words'); need(not re.search(r'[%&+$^`]', title), 'title sign')
    rep = {q.lower() for q in w if len(q) > 2 and [z.lower() for z in w].count(q.lower()) > 1}; need(not rep, f'title repeats {rep}'); need('Printable' in title, 'title does not say printable')
    need(not re.search(CRAFT, title+' '+' '.join(tags), re.I), 'title or tag sounds like a craft pattern')
    # tags
    need(len(tags) == 13, f'{len(tags)} tags'); need(len(set(tags)) == len(tags), 'tag twice')
    for t in tags:
        need(len(t) <= 20, f'tag too long: {t}'); need(re.fullmatch(r"[a-z0-9][a-z0-9 '-]*", t), f'tag characters: {t}')
        try: X.evidence(t)
        except ValueError as e: need(False, str(e))
    # description
    need(re.search(r'\bcreated with the use of AI\b', text), 'no AI disclosure'); need('No parcel is sent' in text, 'does not say digital only'); first = text.split('\n')[0]; need('rintable' in first and len(first) < 260, 'first sentence')
    ks = X.keys(name); sold = title+' '+text+' '+' '.join(tags)
    for k in ks: sold = sold.replace(T.PRINTS[k][6], '')                      # the sentence about the words is not about the print
    low = re.findall(r'[a-z-]+', sold.lower()); need(not set(SOFT) & set(low), f'empty or false words {set(SOFT) & set(low)}'); need(not re.search(r'\b(guide|instructions?|tutorial)\b', text, re.I), 'mentions a guide')
    for k in ks:
        nm, ar, mean, ref, *_ = T.PRINTS[k]; need(nm in text, f'{nm} is missing')
        if ar:
            need(f'{nm}: {mean}' in text, f'meaning of {nm}'); need(bare(ar) == bare(''.join(D.DESIGNS[k]['rows'])), f'the listing spells {nm} differently from the print')
            if len(ks) == 1: need(ar in text, 'Arabic is missing')
        elif ref.startswith('Quran'): need(f'{nm}, {ref}' in text, f'reference of {nm}')
    ref = {T.PRINTS[k][3][6:] for k in ks if X.verse(k)} | ({'1:1'} if '07-bismillah' in ks else set()); said = set(re.findall(r'Quran (\d+(?::\d+(?:–\d+)?)?)', page))
    need(said <= ref | {q.split(':')[0] for q in ref}, f'verse numbers {said} but the prints hold {ref}')
    if any(X.verse(k) for k in ks): need('tanzil.net' in text and 'CC BY 3.0' in text and 'Pickthall' in text, 'sources of the Quran text')
    # pictures
    alts = dict(re.findall(r'^\| [۰-۹]+ \| `(.+?\.jpg)` \| (.+?) \|$', page, re.M)); disk = {f for f in os.listdir(d) if f.endswith('.jpg')}; need(set(alts) == disk, 'the picture list does not match the folder'); need(0 < len(disk) <= 20, 'number of pictures')
    for f in disk:
        with Image.open(os.path.join(d, f)) as im: need(min(im.size) >= 2000 and im.size[0]*3 == im.size[1]*4 and im.format == 'JPEG' and im.mode == 'RGB', f'{f} {im.size}'); im.load()
        need(20 < len(alts.get(f, '')) <= 230, f'alt text of {f}: {len(alts.get(f, ""))}'); need(os.path.getsize(os.path.join(d, f)) < 1_000_000, f'{f} is heavy')
    need(len(set(alts.values())) == len(alts), 'the same alt text twice')
    # files for sale
    z = [os.path.normpath(os.path.join(d, q)) for q in re.findall(r'`([^`]+\.zip)`', page)]; need(1 <= len(z) <= 5, f'{len(z)} files for sale'); need({f for f in os.listdir(d) if f.endswith('.zip')} == ({name+'.zip'} if name != T.BUNDLE else set()), 'ZIP in the folder'); n = []
    for q in z:
        need(os.path.getsize(q) <= 20_000_000, f'{os.path.basename(q)} is too big'); need(re.fullmatch(r'[A-Za-z0-9._-]{1,70}', os.path.basename(q)), 'ZIP name'); n += zipfile.ZipFile(q).namelist()
    want = {f'{k}_{r}' for k in ks for r in T.RATIO}
    need(len(n) == 9*len(ks) and {re.sub(r'_\d+x\d+in.*', '', os.path.basename(f)) for f in n} == want, 'the ZIPs do not hold what the text promises'); need({os.path.splitext(f)[1] for f in n} == {'.pdf', '.svg', '.png'}, 'file types')
    m = re.search(r'\*\*\$(\d+\.\d\d)\*\*', page); need(m and float(m[1]) == X.PRICE[name] and f'| Price | {X.PRICE[name]:.2f} USD |' in page, 'price')
    return bad, f'title {len(title)}/{len(w)} words, 13 tags, text {len(text)}, {len(disk)} pictures, {sum(os.path.getsize(q) for q in z)/1e6:.1f} MB'

def master(root):
    """LISTING.md has to name every listing with the price and the files its own page has"""
    p = os.path.join(root, '..', 'LISTING.md')
    if not os.path.exists(p): return ['LISTING.md is missing']
    rows = dict(re.findall(r'^\| \[([\w-]+)\]\(listings/\1/listing\.md\) \| .+? \| (\$.+) \|$', open(p, encoding='utf-8').read(), re.M)); own = {}
    for n in os.listdir(root):
        page = open(os.path.join(root, n, 'listing.md'), encoding='utf-8').read(); z = [os.path.join(root, n, q) for q in re.findall(r'`([^`]+\.zip)`', page)]; count = sum(len(zipfile.ZipFile(q).namelist()) for q in z)
        own[n] = re.search(r'\*\*(\$\d+\.\d\d)\*\*', page)[1]+' | '+f'{count} فایل در {len(z)} ZIP، {sum(map(os.path.getsize, z))/1e6:.1f} مگابایت'.translate(str.maketrans('0123456789.', '۰۱۲۳۴۵۶۷۸۹٫'))
    return [f'LISTING.md and the listing disagree: {n} {rows.get(n)} {own.get(n)}' for n in sorted(set(rows) | set(own)) if rows.get(n) != own.get(n)]

def main(root):
    names = sorted(os.listdir(root)); fail = 0
    for m in master(root): print('BAD '+m); fail += 1
    if set(names) != set(X.PRICE): print('BAD the folders do not match the plan', set(names) ^ set(X.PRICE)); fail += 1
    for n in names:
        bad, note = check(root, n); fail += bool(bad); print(('BAD ' if bad else 'ok  ')+n+': '+('; '.join(bad)+' | ' if bad else '')+note)
    print(f'{len(names)} listings, {fail} problems'); return fail

if __name__ == '__main__': sys.exit(1 if main(sys.argv[1]) else 0)
