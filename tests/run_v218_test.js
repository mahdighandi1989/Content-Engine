/* ══ آزمونِ ۲۱.۸ — ردِ دروازه در روزِ بی‌قسمت ثبت می‌شود؛ ذخیرهٔ علمی هفتگی تازه می‌شود و شمارِ پس از دروازه را می‌گوید ══
 * گزارشِ Muse، ۱۹ دسامبر: ۱۶ و ۱۹ دسامبر همان ۱۹۰ نامزد، همان نخ‌ها و همان ردها؛ «رد در گزینش» در ۱٬۷۵۵ ردیفِ «مستند و مصاحبه» خالی.
 * علت: `bumpRejections_` فقط پس از ذخیرهٔ قسمت می‌دوید و درِ «few» پیش از آن برمی‌گشت. و `sciStock` از ۸ دسامبر تازه نشده بود. */
require('./lib/root.js');
const fs = require('fs');
require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);
global.__PROPS['GEMINI_API_KEY'] = 'TEST';

let pass = 0;
const ok = (n, c, d) => { console.log('  ' + (c ? '✅' : '❌') + ' ' + n + (d ? ' — ' + d : ''));
  if (!c) throw new Error('FAILED: ' + n); pass++; };

const hub = getHub_();
const CAT = 'مستند و مصاحبه';
const sh = hub.getSheetByName(CAT) || hub.insertSheet(CAT);
const W = COL.REJECT;
for (let r = 0; r < 6; r++) sh.appendRow(Array.from({ length: W }, (_, c) => (c === 0 ? 'h' + r : '')));
const rej = r => Number(sh.getRange(r, COL.REJECT).getValue()) || 0;

console.log('=== ۱) ردِ سردبیر و داور در روزِ بی‌قسمت ===');
{
  delete global.__PROPS[PK.VG_REJ_DAY];
  const list = [{ cat: CAT, row: 2, id: 'a' }, { cat: CAT, row: 3, id: 'b' }, { cat: CAT, row: 3, id: 'b' }];
  const n = vgRejectBump_(hub, list);
  ok('۱.۱ دو آیتمِ یکتا ثبت شد (تکراری یک بار)', n === 2 && rej(2) === 1 && rej(3) === 1, n + ' · ' + rej(2) + ',' + rej(3));
  const n2 = vgRejectBump_(hub, [{ cat: CAT, row: 2 }, { cat: CAT, row: 4 }]);
  ok('۱.۲ تلاشِ دومِ همان روز همان آیتم را دوباره جریمه نمی‌کند؛ آیتمِ تازه بله', n2 === 1 && rej(2) === 1 && rej(4) === 1, n2 + ' · ' + rej(2) + ',' + rej(4));
  const st = JSON.parse(global.__PROPS[PK.VG_REJ_DAY]);
  st.day = '2000-01-01'; global.__PROPS[PK.VG_REJ_DAY] = JSON.stringify(st);
  vgRejectBump_(hub, [{ cat: CAT, row: 2 }]);
  ok('۱.۳ روزِ تولیدِ بعد دوباره شمرده می‌شود ⇒ پس از دو روز به MAX_REJECTIONS می‌رسد', rej(2) === 2 && rej(2) >= CFG.MAX_REJECTIONS, String(rej(2)));
  ok('۱.۴ آیتمِ بی دسته یا ردیف کنار می‌رود، بی خطا', vgRejectBump_(hub, [{ id: 'x' }, null]) === 0);
  const prod = fs.readFileSync('src/03_Producer.gs', 'utf8');
  const few = prod.indexOf("return { ok: false, reason: 'few'");
  const bump = prod.lastIndexOf('vgRejectBump_(hub, rejected.concat(gateDrop))', few);
  ok('۱.۵ سیم: درِ «few» پیش از بازگشت ردها را ثبت می‌کند (ردِ داورِ بی‌نخ هم)', bump !== -1 && few - bump < 2500 &&
     /gateDrop = gateDrop\.concat\(\(jf\.dropped/.test(prod));
}

console.log('=== ۲) ذخیرهٔ علمی: شمارِ پس از دروازه، و تازه‌شدنِ هفتگی ===');
{
  delete global.__PROPS[PK.VG_POST];
  vgPostNote_('علمی و آموزشی', 3); vgPostNote_(CAT, 0);
  const keep = global.tabStats_;
  global.tabStats_ = () => ({ sheet: {}, rows: Array.from({ length: 60 }, (_, i) => ({ fresh: i < 50 })) });
  const r = sciStock_(hub);
  ok('۲.۱ خط شمارِ پس از دروازه را می‌گوید و وقتی هیچ دسته به ۴ نرسید «⚠️» است', /پس از دروازه/.test(r.line) && /هیچ دسته‌ای به ۴ عضو نرسید/.test(r.line) && r.low && /^⚠️/.test(r.line), r.line.slice(-160));
  vgPostNote_('علمی و آموزشی', 6);
  const r2 = sciStock_(hub);
  ok('۲.۲ یک دسته به ۴ رسید ⇒ هشدارِ «هیچ دسته» نیست', !/هیچ دسته‌ای به ۴/.test(r2.line), r2.line.slice(-120));
  const month = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM');
  global.__PROPS[PK.SCI_STOCK] = JSON.stringify({ month, basis: 'inflow', at: '2000-01-01 00:00', line: 'کهنه' });
  const before = JSON.parse(global.__PROPS[PK.MAIL_QUEUE] || '[]').filter(x => x.kind === 'sci-stock').length;
  const m = sciStockMonthly_(hub);
  ok('۲.۳ کهنه‌تر از ۷ روز ⇒ تازه می‌شود، بی ایمیلِ دوباره', !!m && JSON.parse(global.__PROPS[PK.SCI_STOCK]).line !== 'کهنه' &&
     JSON.parse(global.__PROPS[PK.MAIL_QUEUE] || '[]').filter(x => x.kind === 'sci-stock').length === before);
  ok('۲.۴ تازه ⇒ همان روز دوباره حساب نمی‌شود', sciStockMonthly_(hub) === null);
  CFG.SCI_STOCK_REFRESH_DAYS = 100000;
  global.__PROPS[PK.SCI_STOCK] = JSON.stringify({ month, basis: 'inflow', at: '2000-01-01 00:00', line: 'کهنه' });
  ok('۲.۵ ابطال‌پذیر: بی تازه‌سازیِ هفتگی همان «کهنه» می‌ماند', sciStockMonthly_(hub) === null && JSON.parse(global.__PROPS[PK.SCI_STOCK]).line === 'کهنه');
  CFG.SCI_STOCK_REFRESH_DAYS = 7;
  global.tabStats_ = keep;
}

console.log('\n✅ ' + pass + ' سنجه سبز');
