/* ══ آزمونِ ۲۰.۶ — گزارشِ ماهانهٔ ذخیرهٔ علمی («د» از نقشهٔ راهِ ۶ دسامبر) ══
 * همان شکلِ ۵ دسامبر: چهار دستهٔ قفل، تقویمِ «چهارشنبه، شنبه». شمار از tabStats_ (همان که تولید می‌خواند)، روزها از همان ردیفِ تقویم. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const P = global.__PROPS; delete P[PK.SCI_STOCK]; delete P[PK.CAT_LOCK_UI]; delete P[PK.MAIL_QUEUE];
const keep = {}; const stub = (n, f) => { keep[n] = global[n]; global[n] = f; };
const rowsOf = (n, fresh) => Array.from({ length: n }, (_, i) => ({ fresh: i < fresh }));
const DATA = { 'علمی و آموزشی': rowsOf(53, 40), 'روانشناسی و رشد فردی': rowsOf(10, 2), 'فرهنگی، تاریخی و ادبی': rowsOf(10, 0), 'مستند و مصاحبه': rowsOf(0, 0) };
stub('tabStats_', (hub, cat) => ({ sheet: {}, rows: DATA[cat] || [] }));
stub('calRowVals_', () => ['variety', 'نام', 'بله', 'چهارشنبه، شنبه', '', '', '']);
const hub = {};

const r = sciStock_(hub);
ok('۱.۱ چهار دستهٔ قفل، به ترتیبِ قفل', r.cats.map((c) => c.cat).join('|') === CFG.CAT_LOCK.join('|'), JSON.stringify(r.cats));
ok('۱.۲ جمع ۷۳ و تازهٔ «علمی و آموزشی» ۴۰', r.total === 73 && r.cats[0].fresh === 40);
ok('۱.۳ دو روزِ تولید از تقویم ⇒ ۱۲ آیتم در هفته ⇒ ۶ هفته', r.days === 2 && r.perWeek === 12 && r.weeks === 6, JSON.stringify({ d: r.days, p: r.perWeek, w: r.weeks }));
ok('۱.۴ خط می‌گوید سقفِ خوش‌بینانه است', /خوش‌بینانه/.test(r.line) && !r.low, r.line);

DATA['علمی و آموزشی'] = rowsOf(20, 3);
const r2 = sciStock_(hub);
ok('۲.۱ ذخیرهٔ کم (۴۰ ⇒ ۳ هفته) ⇒ «⚠️» و درخواستِ منبعِ تازه', r2.low && /^⚠️/.test(r2.line) && /منبعِ علمیِ تازه/.test(r2.line), r2.line);

stub('calRowVals_', () => ['variety', 'نام', 'بله', 'همه', '', '', '']);
ok('۲.۲ «همه» ⇒ ۷ روز', sciStock_(hub).days === 7);
stub('calRowVals_', () => ['variety', 'نام', 'خیر', 'همه', '', '', '']);
ok('۲.۳ برنامه خاموش ⇒ «تقویم خاموش است»، بی تقسیم بر صفر', sciStock_(hub).weeks === null);
stub('calRowVals_', () => ['variety', 'نام', 'بله', 'چهارشنبه، شنبه', '', '', '']);

// ۳) ماهی یک بار، در صفِ ایمیلِ ۱۰ صبح
const m1 = sciStockMonthly_(hub);
const q = JSON.parse(P[PK.MAIL_QUEUE] || '[]');
ok('۳.۱ بارِ اول: ساخته شد و در صفِ ایمیل نشست', !!m1 && q.some((x) => x.kind === 'sci-stock'), JSON.stringify(q.map((x) => x.kind)));
ok('۳.۲ همان ماه دوباره نه', sciStockMonthly_(hub) === null && JSON.parse(P[PK.MAIL_QUEUE] || '[]').filter((x) => x.kind === 'sci-stock').length === 1);
const old = JSON.parse(P[PK.SCI_STOCK]); old.month = '2000-01'; P[PK.SCI_STOCK] = JSON.stringify(old);
ok('۳.۳ ماهِ تازه ⇒ دوباره', !!sciStockMonthly_(hub));
ok('۳.۴ _STATUS بی خواندنِ شیت: sciStockLast_', sciStockLast_() && sciStockLast_().total === 40);

// ۴) سیم‌ها
const src = require('fs').readFileSync('src/21_SelfUpdate.gs', 'utf8');
ok('۴.۱ کارِ شبانه صدایش می‌زند، پشتِ nightHas_', /nightHas_\(\d+, 'گزارشِ ماهانهٔ ذخیرهٔ علمی'\)\) \{[^\n]*\n\s*try \{ var ss = sciStockMonthly_\(\)/.test(src));
ok('۴.۲ _STATUS کلیدِ sciStock دارد', /sciStock: \(function \(\) \{ try \{ return sciStockLast_\(\)/.test(require('fs').readFileSync('src/08_Health.gs', 'utf8')));

Object.keys(keep).forEach((n) => { global[n] = keep[n]; });
delete P[PK.SCI_STOCK]; delete P[PK.MAIL_QUEUE];
summary('۲۰.۶');
