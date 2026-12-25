"""Every fact and sentence the listings use, in one place: the listing texts and the listing pictures both read it."""
import json, os
QURAN = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'text', 'quran.json'), encoding='utf-8'))

# key: name, Arabic, meaning, reference or where the words come from, pattern, colour, one plain sentence about the words
PRINTS = {
 '01-subhanallah':    ('Subhanallah', 'سُبْحَانَ ٱللَّهِ', 'Glory be to Allah', 'Dhikr', 'eight-pointed stars', 'lapis blue', 'Said in tasbih after prayer, and whenever something beautiful stops you.'),
 '02-alhamdulillah':  ('Alhamdulillah', 'ٱلْحَمْدُ لِلَّهِ', 'All praise is for Allah', 'Dhikr', 'ten-pointed stars', 'turquoise', 'The words of thanks said after prayer, after a meal, after good news.'),
 '03-allahu-akbar':   ('Allahu Akbar', 'ٱللَّهُ أَكْبَرُ', 'Allah is the Greatest', 'Dhikr', 'twelve-pointed stars', 'aubergine', 'The takbir: the words that open every prayer and carry the Eid mornings.'),
 '04-sabr':           ('Sabr', 'صَبْر', 'Patience', 'One word', 'eight-pointed stars', 'lapis blue', 'Steadiness when things are hard.'),
 '05-shukr':          ('Shukr', 'شُكْر', 'Gratitude', 'One word', 'ten-pointed stars', 'turquoise', 'Thankfulness for what is already here.'),
 '06-tawakkul':       ('Tawakkul', 'تَوَكُّل', 'Trust in Allah', 'One word', 'twelve-pointed stars', 'aubergine', 'Do your part, then leave the outcome to Allah.'),
 '07-bismillah':      ('Bismillah', QURAN['1:1'], 'In the name of Allah, the Beneficent, the Merciful', 'Opening words of the Quran, 1:1', 'eight-pointed stars', 'lapis blue', 'The words said before starting anything.'),
 '08-salam':          ('As-salamu alaykum', 'ٱلسَّلَامُ عَلَيْكُمْ', 'Peace be upon you', 'Greeting', 'ten-pointed stars', 'turquoise', 'The greeting at the door, made for an entrance or a hallway.'),
 '09-mashallah':      ('Ma sha Allah', 'مَا شَاءَ ٱللَّهُ', 'What Allah has willed', 'Said over a blessing', 'eight-pointed stars', 'brick red', 'Said when you see something good, over a home, a child, good news.'),
 '10-ayat-al-kursi':  ('Ayat al-Kursi', None, 'The Throne Verse', 'Quran 2:255', 'eight-pointed stars', 'lapis blue', 'The whole verse with every vowel mark, and the English translation below it.'),
 '11-al-ikhlas':      ('Surah al-Ikhlas', None, 'The whole surah, with the Bismillah above it', 'Quran 112', 'eight-pointed stars', 'turquoise', 'All four verses, each on its own line, with the English translation below.'),
 '12-ash-sharh':      ('Surah ash-Sharh', None, 'With hardship comes ease', 'Quran 94:5\u20136', 'eight-pointed stars', 'aubergine', 'Two short verses that repeat one promise, with the English translation below.'),
 '13-eightfold':      ('Eightfold', None, 'Girih of the eight-pointed star', 'Pattern only, no lettering', 'eight-pointed stars', 'lapis blue', ''),
 '14-tenfold':        ('Tenfold', None, 'Girih of the ten-pointed star', 'Pattern only, no lettering', 'ten-pointed stars', 'turquoise', ''),
 '15-twelvefold':     ('Twelvefold', None, 'Girih of the twelve-pointed star', 'Pattern only, no lettering', 'twelve-pointed stars', 'aubergine', ''),
}
SETS = {
 'set-1-dhikr':                   ('Subhanallah, Alhamdulillah, Allahu Akbar', ('01-subhanallah', '02-alhamdulillah', '03-allahu-akbar')),
 'set-2-sabr-shukr-tawakkul':     ('Sabr, Shukr, Tawakkul', ('04-sabr', '05-shukr', '06-tawakkul')),
 'set-3-bismillah-salam-mashallah': ('Bismillah, As-salamu alaykum, Ma sha Allah', ('07-bismillah', '08-salam', '09-mashallah')),
 'set-4-quran-verses':            ('Ayat al-Kursi, Surah al-Ikhlas, Surah ash-Sharh 94:5\u20136', ('10-ayat-al-kursi', '11-al-ikhlas', '12-ash-sharh')),
 'set-5-girih-geometry':          ('Eightfold, Tenfold, Twelvefold', ('13-eightfold', '14-tenfold', '15-twelvefold')),
}
SINGLES = [k for k in PRINTS if k[:2] <= '12']
BUNDLE = 'bundle-all-15'

# ratio: ratio as printed, inches of the file, centimetres of the file, other sizes it fits without cropping
RATIO = {'2x3': ('2:3', '24 × 36 in', '60 × 90 cm', ['4×6', '8×12', '12×18', '16×24', '20×30'], ['20×30', '40×60']),
         '3x4': ('3:4', '18 × 24 in', '45 × 60 cm', ['6×8', '9×12', '12×16'], ['30×40']),
         '4x5': ('4:5', '16 × 20 in', '40 × 50 cm', ['4×5', '8×10'], ['20×25'])}
