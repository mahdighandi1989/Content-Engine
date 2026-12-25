"""The text of every listing: LISTINGS/<listing>/listing.md, and TAGS.md.  Names, meanings and references come from copy_text.py, so no fact is typed twice."""
import glob, os, re
import copy_text as T

PRICE = {**{k: 7.00 if k[:2] in ('10', '11', '12') else 6.50 for k in T.SINGLES}, **{s: 11.00 for s in T.SETS}, T.BUNDLE: 24.00}
TRIAL = ('set-2-sabr-shukr-tawakkul', '10-ayat-al-kursi')                 # MARKET.md: at most two listings until the shop has numbers of its own; all others wait
STATE = {True: 'آزمایشی. یکی از دو آگهی‌ای که اول می‌گذارید.', False: 'در انتظار. تا نتیجهٔ دو آگهیِ آزمایشی نیامده، منتشرش نکنید.'}

TITLE = {
 '01-subhanallah':   'Subhanallah Islamic Wall Art Printable, Kufic Calligraphy, Girih Geometric Print, Blue, Digital Download',
 '02-alhamdulillah': 'Alhamdulillah Islamic Wall Art Printable, Kufic Calligraphy, Girih Geometric Print, Teal, Digital Download',
 '03-allahu-akbar':  'Allahu Akbar Islamic Wall Art Printable, Kufic Calligraphy, Girih Geometric Print, Purple, Digital Download',
 '04-sabr':          'Sabr Islamic Wall Art Printable, Patience in Arabic, Kufic Calligraphy, Navy Blue, Digital Download',
 '05-shukr':         'Shukr Islamic Wall Art Printable, Gratitude in Arabic, Kufic Calligraphy, Teal, Digital Download',
 '06-tawakkul':      'Tawakkul Islamic Wall Art Printable, Trust in Allah, Kufic Calligraphy, Purple, Digital Download',
 '07-bismillah':     'Bismillah ir Rahman ir Rahim Wall Art, Islamic Printable, Arabic Kufic Calligraphy, Digital Download',
 '08-salam':         'Assalamu Alaikum Wall Art, Islamic Printable for Entryway, Kufic Arabic Calligraphy, Digital Download',
 '09-mashallah':     'Mashallah Islamic Wall Art Printable, Kufic Arabic Calligraphy, Girih Border, Terracotta, Digital Download',
 '10-ayat-al-kursi': 'Ayatul Kursi Islamic Wall Art Printable, Quran Verse with English Translation, Digital Download',
 '11-al-ikhlas':     'Surah Al Ikhlas Islamic Wall Art Printable, Quran 112 with English Translation, Digital Download',
 '12-ash-sharh':     'With Hardship Comes Ease, Islamic Wall Art Printable, Quran 94 Verse, Arabic and English',
 'set-1-dhikr':                     'Set of 3 Islamic Wall Art Printable, Subhanallah Alhamdulillah Allahu Akbar, Kufic Girih Prints',
 'set-2-sabr-shukr-tawakkul':       'Set of 3 Islamic Wall Art Printable, Sabr Shukr Tawakkul, Kufic Calligraphy, Digital Download',
 'set-3-bismillah-salam-mashallah': 'Set of 3 Islamic Wall Art Printable, Bismillah, Salam, Mashallah, Arabic Kufic Calligraphy Prints',
 'set-4-quran-verses':              'Set of 3 Islamic Wall Art Printable, Ayatul Kursi, Surah Ikhlas, Quran Verse Prints',
 'bundle-all-12':                   'Islamic Wall Art Bundle, 12 Printable Kufic and Girih Prints, Quran Verses, Digital Download',
}

# the first sentence says what the thing is; Google shows it under the title
OPEN = {
 '01-subhanallah':   'Printable Islamic wall art: Subhanallah, “Glory be to Allah”, in bold Kufic letters at the centre of a blue girih star design.',
 '02-alhamdulillah': 'Printable Islamic wall art: Alhamdulillah, “All praise is for Allah”, in bold Kufic letters at the centre of a teal girih star design.',
 '03-allahu-akbar':  'Printable Islamic wall art: Allahu Akbar, “Allah is the Greatest”, in bold Kufic letters at the centre of a deep purple girih star design.',
 '04-sabr':          'Printable Islamic wall art: the word Sabr, patience, in bold Kufic letters inside a deep blue mihrab arch.',
 '05-shukr':         'Printable Islamic wall art: the word Shukr, gratitude, in bold Kufic letters inside a teal mihrab arch.',
 '06-tawakkul':      'Printable Islamic wall art: the word Tawakkul, trust in Allah, in bold Kufic letters inside a deep purple mihrab arch.',
 '07-bismillah':     'Printable Islamic wall art: the Bismillah in large blue Kufic letters between two bands of girih stars.',
 '08-salam':         'Printable Islamic wall art for an entryway: As-salamu alaykum, “Peace be upon you”, in large teal Kufic letters between two bands of girih.',
 '09-mashallah':     'Printable Islamic wall art: Ma sha Allah, “What Allah has willed”, in large terracotta Kufic letters between two bands of girih stars.',
 '10-ayat-al-kursi': 'Printable Quran wall art: the whole of Ayat al-Kursi, Quran 2:255, in Arabic with every vowel mark and the English translation below, inside a blue girih border.',
 '11-al-ikhlas':     'Printable Quran wall art: Surah al-Ikhlas, Quran 112, all four verses in Arabic with the English translation below, inside a teal girih border.',
 '12-ash-sharh':     'Printable Quran wall art: “With hardship comes ease”, Quran 94:5–6, in large Arabic script with the English translation below, inside a purple girih border.',
 'set-1-dhikr':                     'Set of 3 printable Islamic wall art: Subhanallah, Alhamdulillah and Allahu Akbar in bold Kufic letters, each at the centre of its own girih star design, in blue, teal and purple.',
 'set-2-sabr-shukr-tawakkul':       'Set of 3 printable Islamic wall art: Sabr, Shukr and Tawakkul (patience, gratitude, trust in Allah) in bold Kufic letters, each inside a mihrab arch, in blue, teal and purple.',
 'set-3-bismillah-salam-mashallah': 'Set of 3 printable Islamic wall art for an entryway or a living room: Bismillah, As-salamu alaykum and Ma sha Allah in large Kufic letters between bands of girih.',
 'set-4-quran-verses':              'Set of 3 printable Quran wall art: Ayat al-Kursi, Surah al-Ikhlas and Surah ash-Sharh 94:5–6 in Arabic with every vowel mark and the English translation, in matching girih borders.',
 'bundle-all-12':                   'The whole Girih & Kufic Collection in one download: 12 printable Islamic wall art designs, nine in Kufic lettering and three Quran prints, made to hang together.',
}

DOME = '{} stars start small around the centre and grow towards the edges, like the inside of a tiled dome. {} between warm white bands.'
ARCH = 'A pointed arch, like the mihrab of a mosque, stands in a field of {} stars. {}.'
BAND = 'A band of {} stars runs above and below the words. {}, with warm white behind the letters.'
EDGE = 'A border of {} stars runs round all four sides. {}, with warm white behind the text.'
LOOK = {
 '01-subhanallah':   DOME.format('Eight-pointed', 'Lapis blue, turquoise, saffron and terracotta'),
 '02-alhamdulillah': DOME.format('Ten-pointed', 'Teal, saffron, sand and terracotta'),
 '03-allahu-akbar':  DOME.format('Twelve-pointed', 'Deep purple, mauve, saffron and terracotta'),
 '04-sabr':          ARCH.format('eight-pointed', 'Lapis blue, light turquoise, saffron, cream and terracotta'),
 '05-shukr':         ARCH.format('ten-pointed', 'Teal, light turquoise, saffron, cream and terracotta'),
 '06-tawakkul':      ARCH.format('twelve-pointed', 'Deep purple, mauve, saffron, cream and terracotta'),
 '07-bismillah':     BAND.format('eight-pointed', 'Lapis blue, turquoise, saffron and terracotta'),
 '08-salam':         BAND.format('ten-pointed', 'Teal, saffron, sand and terracotta'),
 '09-mashallah':     BAND.format('eight-pointed', 'Terracotta, sand and teal'),
 '10-ayat-al-kursi': EDGE.format('eight-pointed', 'Lapis blue, turquoise, saffron and terracotta'),
 '11-al-ikhlas':     EDGE.format('eight-pointed', 'Teal, sand and saffron'),
 '12-ash-sharh':     EDGE.format('eight-pointed', 'Deep purple, mauve and saffron'),
 'set-1-dhikr':                     'The stars start small around each word and grow towards the edges, like the inside of a tiled dome. Eight points in lapis blue, ten in teal, twelve in deep purple.',
 'set-2-sabr-shukr-tawakkul':       'Each word stands in a pointed arch, like the mihrab of a mosque, set in a field of stars. Eight points in lapis blue, ten in teal, twelve in deep purple.',
 'set-3-bismillah-salam-mashallah': 'A band of girih runs above and below the words, in lapis blue, teal and terracotta, with warm white behind the letters.',
 'set-4-quran-verses':              'A border of eight-pointed stars runs round each page, in lapis blue, teal and deep purple, with warm white behind the text.',
 'bundle-all-12':                   'Eight, ten and twelve-pointed stars in lapis blue, teal and deep purple, with saffron, terracotta and warm white. All twelve prints share one frame, one caption line and one set of colours, so any of them can hang side by side.',
}
GIRIH = 'Girih is the star-and-strap geometry of Islamic architecture. Here the bands are interlaced: each one passes over one neighbour and under the next.'

TAGS = {
 '01-subhanallah':   'islamic wall art, subhanallah, dhikr wall art, kufic calligraphy, arabic calligraphy, girih, islamic geometry art, islamic printable, muslim home decor, islamic gifts, eid gift, ramadan print, muslim wall art',
 '02-alhamdulillah': 'islamic wall art, alhamdulillah, dhikr wall art, kufic art print, arabic calligraphy, girih, islamic geometry art, islamic printable, islamic home decor, muslim house gift, thankful wall art, eid gift, ramadan print',
 '03-allahu-akbar':  'islamic wall art, allahu akbar, takbir, dhikr wall art, kufic calligraphy, arabic calligraphy, girih, islamic geometry art, islamic digital art, muslim home decor, muslim gift, eid gift, ramadan print',
 '04-sabr':          'islamic wall art, sabr wall art, patience print, kufic calligraphy, arabic calligraphy, girih, mihrab, islamic printable, islamic digital art, muslim home decor, islamic gifts, eid gift, muslim wall art',
 '05-shukr':         'islamic wall art, shukr wall art, gratitude print, thankful wall art, kufic art print, arabic calligraphy, islamic geometry art, mihrab, islamic printable, islamic home decor, muslim house gift, eid gift, ramadan print',
 '06-tawakkul':      'islamic wall art, tawakkul print, trust in allah, kufic calligraphy, arabic calligraphy, girih, mihrab, islamic printable, islamic digital art, muslim home decor, muslim gift, nikah gift, eid gift',
 '07-bismillah':     'bismillah print, bismillah wall print, islamic wall art, kufic calligraphy, arabic calligraphy, girih, entryway art, islamic printable, islamic home decor, housewarming gift, muslim house gift, nikah gift, eid gift',
 '08-salam':         'assalamualaikum, assalamualaikum sign, entryway arabic sign, peace be upon you, islamic wall art, kufic calligraphy, arabic calligraphy, islamic printable, muslim home decor, housewarming gift, muslim house gift, islamic gifts, eid gift',
 '09-mashallah':     'mashallah print, masha allah art, islamic wall art, kufic art print, arabic calligraphy, girih, terracotta wall art, islamic kids room, islamic printable, islamic home decor, housewarming gift, muslim gift, eid gift',
 '10-ayat-al-kursi': 'ayatul kursi, ayatul kursi print, ayat al kursi, quran wall art, quran verse print, islamic wall art, arabic calligraphy, islamic printable, muslim home decor, housewarming gift, islamic gifts, nikah gift, ramadan print',
 '11-al-ikhlas':     'surah al ikhlas, surah ikhlas print, quran wall art, quran verse print, islamic wall art, arabic calligraphy, islamic geometry art, islamic printable, islamic home decor, islamic gifts, nikah gift, eid gift, ramadan print',
 '12-ash-sharh':     'hardship comes ease, surah as sharh, ash sharh, surah inshirah, quran quote, quran wall art, quran verse print, islamic wall art, arabic calligraphy, islamic printable, muslim home decor, islamic gifts, eid gift',
 'set-1-dhikr':                     'set of 3 islamic art, dhikr set of 3, subhanallah, alhamdulillah, allahu akbar, islamic wall art, kufic calligraphy, arabic calligraphy, islamic geometry art, gallery wall art set, muslim home decor, islamic gift set, ramadan print',
 'set-2-sabr-shukr-tawakkul':       'set of 3 islamic art, sabr shukr tawakkul, sabr shukr, patience gratitude, islamic wall art, kufic calligraphy, arabic calligraphy, islamic printable, gallery wall art set, islamic home decor, islamic gift set, muslim wall art, eid gift',
 'set-3-bismillah-salam-mashallah': 'set of 3 islamic art, bismillah print, mashallah print, assalamualaikum, entryway art, islamic wall art, kufic art print, arabic calligraphy, islamic printable, gallery wall art set, housewarming gift, muslim house gift, nikah gift',
 'set-4-quran-verses':              'set of 3 islamic art, ayatul kursi, surah al ikhlas, hardship comes ease, quran wall art, quran verse print, islamic wall art, arabic calligraphy, gallery wall art set, muslim home decor, islamic gift set, nikah gift, ramadan print',
 'bundle-all-12':                   'islamic art bundle, islamic wall art, gallery wall art set, kufic calligraphy, arabic calligraphy, quran wall art, ayatul kursi, sabr shukr tawakkul, islamic geometry art, islamic printable, muslim home decor, islamic gift set, ramadan print',
}

# where the tags come from -----------------------------------------------------------------------
# searches for which Etsy itself keeps a page: etsy.com/market/<words>
PAGES = '''islamic_wall_art islamic_digital_art set_of_3_islamic_art sabr_shukr_tawakkul sabr_shukr kufic_calligraphy kufic_art_print girih islamic_geometry_art subhanallah mashallah_print
masha_allah_art muslim_home_decor islamic_home_decor islamic_gifts islamic_gift_set muslim_house_gift surah_al_ikhlas bismillah_print bismillah_wall_print assalamualaikum_sign entryway_arabic_sign
surah_as_sharh ramadan_print alhamdulillah_wall_art ayatul_kursi_wall_art subhanallah_alhamdulillah_allahu_akbar'''.split()
# titles of real listings, as the search index showed them on 25 December 2026
TITLES = {
 773514262: '4 Qul Wall Art Printable Set of 4, Arabic Calligraphy Quran English Translation, Surah Al Ikhlas, Al Falaq, an Nas, Al Kafirun, Islamic Art',
 4306205976: 'Islamic Wall Art Printable, May Allah Bless This Home, Ayatul Kursi Printable, 4 Quls Print, Printable Muslim Wall Art, Quran Verse Print',
 1648475022: 'Printable Al Fatiha Quran Wall Art, Islamic Wall Art Modern, Islamic Calligraphy, Muslim Home Decor, Islamic Wedding Gift, Muslim Art Gifts',
 1408640041: 'Islamic Printable Wall Art, Set of 6 Islamic Digital Prints, Minimalist Muslim Posters, Islamic Gifts, Sabr Shukr Tawakkul Dua Amal Iman',
 1825582180: 'Bismillah Wall Art Islamic Housewarming Gift Arabic Calligraphy Printable Muslim Wedding Decor Nikah Gift Muslim Ramadan Wall Art for Eid',
 1215865418: 'Subhanallah Alhamdulillah Allahuakbar, Dhikr, Set of 3 Prints, Arabic Calligraphy Wall Art Decor Modern Minimalist, Muslim Quotes Print',
 1865419036: 'Islamic Wall Art Dhikr Set of 3 Prints, Subhanallah Alhamdulillah Allahuakbar, Abstract Textured Canvas Poster Modern Islamic Decor Eid Gift',
 1777609494: 'Sabr Shukr Tawakkul Set of 3 Islamic Digital Art Prints, Patience Gratitude Trust Islamic Wall Frame, Minimal Digital Arabic Wall Art Gift',
 836316135: 'Set of 3 Sabr Shukr Tawakkul Quotes -inspirational Islamic Wall Art -patience Gratitude Trust Allah -printable Wall Decor- Eid Ramadan Gift',
 1316322834: 'Tawakkul Sabr Shukur Islamic Wall Art Printable, Modern Digital Wall Art Print, Arabic Calligraphy, Islamic Home Decor, Quran Verse Poster',
 1264787455: 'Islamic Assalamualaikum Entryway Art: Arabic Calligraphy Print (digital Download)',
 839827429: 'Assalamualaikum Arabic Calligraphy Print, Salam Islamic as Salaam Alaykum Assalamu Alaikum Peace Be Upon You Wall Art Printable',
 1680095706: 'Mashallah Arabic Calligraphy Wall Art for Muslim Home Decor. Islamic Modern Poster Colorful Kids Room',
 1721734891: 'Quran Verse Poster , Surah Ash-sharh , so Surely With Hardship Comes Ease. Indeed With Hardship (will Be) Ease. Islam Wall Art , Quran Quote',
 4300619531: 'Surah Ikhlas, Islamic Wall Art, 4 Kuls Print, Islamic Home Decor, Islamic Gifts, Arabic Calligraphy, A4 Prints, Muslim Gift, Quran Surah',
 1653999187: 'Arabic Tile Pattern Gallery Wall Art Set (digital Download)',
 4352666710: 'Islamic Geometric Art Print: Arabic Mandala, Moroccan Mosaic (digital Printable Art)',
}
OWN = ('thankful wall art', 'takbir', 'mihrab', 'terracotta wall art', 'ayat al kursi', 'surah inshirah', 'islamic art bundle')      # my own choice, no evidence seen
def bag(s): return {w[:-1] if len(w) > 3 and w.endswith('s') and not w.endswith('ss') else w for w in re.findall('[a-z0-9]+', s.lower())}-{'of', 'in', 'the', 'for'}
def evidence(tag):
    """('page', url) a search page of Etsy, ('title', url) a real listing whose title holds every word of the tag, ('own', '')"""
    for p in sorted(PAGES, key=len):
        if bag(tag) <= bag(p.replace('_', ' ')): return 'page', 'https://www.etsy.com/market/'+p
    for i, t in TITLES.items():
        if bag(tag) <= bag(t): return 'title', f'https://www.etsy.com/listing/{i}'
    if tag in OWN: return 'own', ''
    raise ValueError('a tag without a source: '+tag)

COLOUR = {'lapis blue': ('Blue', 'Gold'), 'teal': ('Turquoise، و اگر در فهرست نبود Green', 'Gold'), 'deep purple': ('Purple', 'Gold'), 'terracotta': ('Red', 'Beige')}
SECTION = {'dhikr': 'Dhikr', 'word': 'One word', 'hello': 'Welcome', 'verse': 'Quran verses', 'sets': 'Sets and bundle'}

# ---------------------------------------------------------------- the description
def keys(listing): return (listing,) if listing in T.PRINTS else T.SETS[listing][1] if listing in T.SETS else tuple(T.PRINTS)
def verse(k): return T.PRINTS[k][3].startswith('Quran')
def lettered(k): return T.PRINTS[k][1] or verse(k)

OLD = {'10-ayat-al-kursi': '“belongeth”, “knoweth”', '11-al-ikhlas': '“begetteth”, “begotten”', '12-ash-sharh': '“lo!”, “goeth”'}      # words that stand on the print
def pickthall(ks): q = [OLD[k] for k in ks if k in OLD]; return f'The English is Pickthall’s translation of 1930, with its older wording ({q[0] if len(q) == 1 else "“knoweth”, “goeth”"}).'
def words(listing):
    ks = keys(listing); out = []
    if len(ks) == 1:
        name, ar, mean, ref, _, _, note = T.PRINTS[ks[0]]
        if ar: out = ['THE WORDS', ar, f'{name}: {mean}.', note, 'The print spells it in Kufic, one of the oldest Arabic scripts. The name and the meaning are printed small under the picture.']
        else: out = ['THE WORDS', f'{name}, {ref}. {mean}.', note]+(['The surah is also known as al-Inshirah.'] if ks[0][:2] == '12' else [])+[pickthall(ks)]
    else:
        out = ['THE THREE PRINTS' if len(ks) == 3 else 'THE TWELVE PRINTS']
        for k in ks:
            name, ar, mean, ref, pat, col, _ = T.PRINTS[k]
            out.append('• '+(f'{name}: {mean}' if ar else f'{name}, {ref}: {mean[0].lower()+mean[1:] if mean.startswith("The whole") else mean}' if verse(k) else f'{name}: {pat}, {col}'))
        if any(T.PRINTS[k][1] for k in ks): out.append('The words are spelled in Kufic, one of the oldest Arabic scripts, with the name and the meaning printed small under each picture.')
        if any(verse(k) for k in ks): out.append(('The verses are' if len(ks) > 3 else 'All three are')+' written in a classic Naskh script with every vowel mark. '+pickthall(ks))
    return '\n'.join(out)

def download(listing):
    n = len(keys(listing)); what = {1: 'One ZIP with 9 files: this design in three ratios, each as PDF, PNG and SVG.', 3: 'One ZIP with 27 files: each of the three designs in three ratios, as PDF, PNG and SVG.', 12: 'Four ZIPs, one for each set of three, 108 files in all: every design in three ratios, as PDF, PNG and SVG.'}[n]
    return '\n'.join(['WHAT YOU DOWNLOAD', what, '• PDF: vector, at its true size. Best for a print shop.', '• PNG: 300 dpi, sRGB. For photo counters and online labs that ask for a picture file.', '• SVG: vector, in named layers. For design software.'])

def sizes():
    out = ['SIZES']
    for r, inch, cm, more, cms in T.RATIO.values(): out.append(f'• {r} ratio: the file is {inch}. Also prints at {", ".join(more)} in and {", ".join((*cms, cm.replace(" cm", "").replace(" ", "")))} cm.')
    return '\n'.join(out+['The design is laid out again for each ratio, so nothing is stretched or cut off.',
        'Other frames: for A4, A3, A2 and 50×70 cm use the 2:3 file, for 11×14 in use the 4:5 file, and print with “fit to page”. The border is white, so it only gets a little wider.', 'The small lettering reads best at 8 × 10 in (20 × 25 cm) and larger.'])

def made(listing):
    ks = keys(listing); one = len(ks) == 1; q = f'{"This design was" if one else "These designs were"} created with the use of AI. {"It is" if one else "They are"} vector art drawn by computer code, and the code was written with an AI assistant, to my brief. No picture generator was used.'
    if any(verse(k) for k in ks): q += ' The words of the Quran were not generated: the Arabic is copied letter for letter from the Tanzil Project, and the English is Pickthall’s translation of 1930.'
    return 'CREATED WITH THE USE OF AI\n'+q

def source(listing):
    ks = keys(listing)
    if any(verse(k) for k in ks): return 'SOURCES\nArabic text: Tanzil Project, tanzil.net, Uthmani text 1.1, CC BY 3.0. English: Marmaduke Pickthall, The Meaning of the Glorious Koran, 1930.'
    if '07-bismillah' in ks: return 'SOURCES\nThe Bismillah is Quran 1:1. Arabic with vowel marks: Tanzil Project, tanzil.net, Uthmani text 1.1, CC BY 3.0. English: Marmaduke Pickthall, The Meaning of the Glorious Koran, 1930.'

def know(listing):
    one = len(keys(listing)) == 1
    return '\n'.join(['GOOD TO KNOW', '• This is a digital download. No parcel is sent, and the frames and furniture in the pictures are not included.', '• The pictures are computer renderings made from the files you download.', '• Colours can look a little different on a screen, on matt paper and on glossy paper.',
        f'• For personal use: print {"it" if one else "them"} for your home or as a gift, as often as you like. Please do not resell or share the files.'])

def family(listing):
    if listing == T.BUNDLE: return None
    return 'Part of the Girih & Kufic Collection: prints that share one frame, one caption line and one set of colours.'      # no numbers and no names: the others may not be on sale yet

def description(listing):
    return '\n\n'.join(p for p in (OPEN[listing], words(listing), 'THE GEOMETRY\n'+GIRIH+'\n'+LOOK[listing], download(listing), sizes(), made(listing), source(listing), know(listing), family(listing)) if p)

# ---------------------------------------------------------------- the pictures in words, for people who cannot see them
def hue(k): return T.PRINTS[k][5].removeprefix('lapis ')
def place(k):
    n = (int(k[:2])-1)//3; c = hue(k)
    return (f'in {c} Kufic letters inside a round frame of {c} girih stars', f'in white Kufic letters inside a {c} mihrab arch', f'in large {c} Kufic letters between two bands of girih', f'in Arabic with its English translation inside a {c} girih border')[n]

TILES = {'01': 'blue, gold and terracotta', '02': 'teal, gold and terracotta', '03': 'purple, gold and terracotta', '07': 'blue, gold and turquoise', '08': 'teal, gold and sand-coloured', '09': 'terracotta and sand-coloured'}

def alt(listing, pic):
    p = pic.split('-', 1)[1]; ks = keys(listing); nm = [T.PRINTS[k][0] for k in ks]; ratio = 'The same print redrawn in three shapes: 2:3 at 24 × 36 in, 3:4 at 18 × 24 in and 4:5 at 16 × 20 in.'
    if p == 'framed' and len(ks) == 1: return f'{nm[0]} {place(ks[0])}, shown in an oak frame on a light plaster wall.'
    if p == 'framed': return {'1': 'Three oak frames in a row above an oak sideboard: Subhanallah, Alhamdulillah and Allahu Akbar in Kufic, each in a round frame of girih stars, in blue, teal and deep purple.',
        '2': 'Three oak frames in a row above an oak sideboard: Sabr, Shukr and Tawakkul in white Kufic letters inside blue, teal and deep purple mihrab arches.', '3': 'Three oak frames in a row above an oak sideboard: Bismillah in blue, As-salamu alaykum in teal and Ma sha Allah in terracotta Kufic, between bands of girih.',
        '4': 'Three oak frames in a row above an oak sideboard: Ayat al-Kursi, Surah al-Ikhlas and Surah ash-Sharh in Arabic with English, in blue, teal and purple girih borders.'}[listing[4]]
    if p == 'meaning': return f'Close view of the {nm[0]} print. Beside it the name, '+(f'the words with vowel marks and the meaning: {T.PRINTS[ks[0]][2]}.' if T.PRINTS[ks[0]][1] else f'the reference {T.PRINTS[ks[0]][3]} and the sources of the Arabic and English text.')
    if p == 'meanings': return 'The three prints side by side with their names and meanings: '+', '.join(nm)+'.'
    if p in ('ratios',): return ratio
    if p == 'detail': k = ks[0]; return ('Detail of the last Arabic line with its vowel marks, and the English translation below it.' if verse(k) else f'Detail of the woven pattern: light bands pass over and under each other between {TILES[k[:2]]} tiles.' if k[:2] not in ('04', '05', '06') else f'Detail of the edge of the arch: {hue(k)} bands pass over and under each other beside a thin gold line.')
    if p == 'details': return {'3': 'The girih bands of the three prints one above the other, in blue, teal and terracotta. Each strap passes over one neighbour and under the next.', '4': 'One line from each print, enlarged: Arabic script with every vowel and pause mark, in blue, teal and deep purple.'}.get(listing[4], 'Details of the three patterns side by side, in blue, teal and deep purple. Each band passes over one neighbour and under the next.')
    if p == 'files': return 'What is in the download: PDF, PNG and SVG files, a table of print sizes for the three ratios, and a note that the art was created with the use of AI.'
    if p == 'all-twelve': return 'All twelve prints in a grid: nine in Kufic lettering and three Quran prints, in blue, teal, purple and terracotta.'
    if p == 'list': return 'A list of the twelve prints in four groups, Dhikr, One word, Welcome and Verses, each with a small picture, its name and its meaning.'
    return alt(p, '1-framed')                                       # the four sets inside the bundle

def attributes(listing):
    ks = keys(listing); c = COLOUR[T.PRINTS[ks[0]][5]] if len(ks) == 1 else ('Blue', 'Turquoise، و اگر در فهرست نبود Green'); n = (int(ks[0][:2])-1)//3
    return c, SECTION[('dhikr', 'word', 'hello', 'verse')[n] if len(ks) == 1 else 'sets']

# ---------------------------------------------------------------- one file per listing
fa = lambda s: str(s).translate(str.maketrans('0123456789.', '۰۱۲۳۴۵۶۷۸۹٫'))
def page(listing, folder):
    pics = sorted((os.path.basename(p) for p in glob.glob(os.path.join(folder, '*.jpg'))), key=lambda s: int(s.split('-')[0])); t = TITLE[listing]; (c1, c2), sec = attributes(listing); mb = lambda p: fa(f'{os.path.getsize(p)/1e6:.1f}')
    zips = [f'`{listing}.zip` ({mb(os.path.join(folder, listing+".zip"))} مگابایت)'] if listing != T.BUNDLE else [f'`../{s}/{s}.zip` ({mb(os.path.join(folder, "..", s, s+".zip"))} مگابایت)' for s in T.SETS]
    kind = 'تکی' if listing in T.PRINTS else 'سه‌تایی' if listing in T.SETS else 'باندلِ کامل'
    rows = '\n'.join(f'| {fa(i+1)} | `{p}` | {alt(listing, p[:-4])} |' for i, p in enumerate(pics))
    return f'''# {listing}

آگهیِ {kind} · قیمتِ پیشنهادی **${PRICE[listing]:.2f}**

**وضعیت:** {STATE[listing in TRIAL]} دلیلش در [MARKET.md](../../MARKET.md) است.

فایلِ فروش که در «Digital files» بارگذاری می‌شود: {"، ".join(zips)}

بقیهٔ خانه‌های فرم در همهٔ آگهی‌ها یکی است و در [LISTING.md](../../LISTING.md) آمده.

## عنوان

```text
{t}
```

## برچسب‌ها

```text
{TAGS[listing]}
```

## توضیح

```text
{description(listing)}
```

## عکس‌ها به همین ترتیب

| # | فایل | متنِ جایگزین (Alt text) |
|---|---|---|
{rows}

## خانه‌هایی که در هر آگهی فرق دارد

| خانه | مقدار |
|---|---|
| Price | {PRICE[listing]:.2f} USD |
| Shop section | {sec} |
| Primary color | {c1} |
| Secondary color | {c2} |
'''

def tag_page():
    """TAGS.md: what stands behind each tag"""
    use = {}
    for l, v in TAGS.items():
        for t in v.split(', '): use.setdefault(t, []).append(l)
    rows = {'page': [], 'title': [], 'own': []}
    for t in sorted(use, key=lambda t: (-len(use[t]), t)): k, u = evidence(t); rows[k].append((t, len(use[t]), u))
    n = {k: fa(len(v)) for k, v in rows.items()}; line = lambda t, c, u: f'| {t} | {fa(c)} | '+(f'[{u.split("/")[-1]}]({u}) |' if u else '|')
    return f'''# شاهدِ برچسب‌ها

در {fa(len(TAGS))} آگهی {fa(len(use))} برچسبِ متفاوت به کار رفته است. برچسبِ آگهی‌های دیگران در داده دیده نمی‌شد، پس شاهدها این‌ها هستند:

- **{n["page"]} برچسب:** Etsy برای همین عبارت (یا عبارتی که همهٔ واژه‌هایش را دارد) صفحهٔ جست‌وجوی جدا ساخته است.
- **{n["title"]} برچسب:** همهٔ واژه‌هایش در عنوانِ یک آگهیِ واقعی هست.
- **{n["own"]} برچسب:** انتخابِ من است و شاهدی برایش ندیدم. اگر در آمارِ فروشگاه بازدید نیاوردند، اول این‌ها را عوض کنید.

هیچ‌کدام از این شاهدها **حجمِ جست‌وجو** را نشان نمی‌دهد؛ فقط نشان می‌دهد عبارت در این بازار به کار می‌رود.
دادهٔ واقعی را بعد از انتشار در Shop Manager، بخشِ Search Analytics ببینید.

## صفحهٔ جست‌وجوی Etsy

| برچسب | در چند آگهی | صفحه |
|---|---|---|
'''+'\n'.join(line(*r) for r in rows['page'])+'''

## عنوانِ آگهی‌های واقعی

| برچسب | در چند آگهی | آگهی |
|---|---|---|
'''+'\n'.join(line(*r) for r in rows['title'])+'''

## انتخابِ من، بی شاهد

| برچسب | در چند آگهی | |
|---|---|---|
'''+'\n'.join(line(*r) for r in rows['own'])+'\n'

def main(dst, pre=('',)):
    for l in (l for l in PRICE if l.startswith(pre)):
        d = os.path.join(dst, l)
        text = page(l, d); open(os.path.join(d, 'listing.md'), 'w', encoding='utf-8').write(text)      # written only when the whole page came out right
    with open(os.path.join(dst, '..', 'TAGS.md'), 'w', encoding='utf-8') as f: f.write(tag_page())
