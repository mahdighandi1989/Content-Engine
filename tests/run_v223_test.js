/* ══ آزمونِ ۲۲.۳ — عکسِ سلامتی که پس از تحویل هم «نیمه‌تمام» می‌گفت ══
 * ۲۳ دسامبر ۲۰:۱۶: `_STATUS.special` می‌گفت ۱۳۰ تحویل شد (ایمیل ۱۰:۵۳، تلگرام ۱۰ مورد، pending تهی) و همان فایل در
 * `health.problems` «قسمت درس‌نامهٔ 130 در مرحلهٔ «speak2» نیمه‌تمام مانده است» و «ایمیل … نرفته (در حال ساخت صدا)» داشت —
 * عکسِ وارسیِ سلامتِ ۱۰:۰۸ که هر نوشتنِ بعدی عیناً رونویسی می‌کرد. */
require('./lib/root.js');
const fs = require('fs');
require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);

let pass = 0;
const ok = (n, c, d) => { console.log('  ' + (c ? '✅' : '❌') + ' ' + n + (d ? ' — ' + d : ''));
  if (!c) throw new Error('FAILED: ' + n); pass++; };

const health = { checkedAt: '2026-12-23 10:08', problemCount: 5, problems: [
  'قسمت درس‌نامهٔ 130 در مرحلهٔ «speak2» نیمه‌تمام مانده است.',
  'ایمیل آخرین قسمت درس‌نامه نرفته است (وضعیت: در حال ساخت صدا).',
  'قسمت 122 نیمه‌تمام مانده و زمان‌بندیِ دوباره نشد.',
  'آخرین قسمت 270 ساعت پیش ساخته شده.',
  'موسیقی — شنیده‌نشده: ۱'] };

console.log('=== ۱) وضعیتِ تازه نقض می‌کند ⇒ بیرون ===');
{
  const st = { special: { pending: null, lastMail: 'ارسال شد 2026-12-23 10:53' }, pendingEpisode: null };
  const h = healthReconcile_(health, st);
  ok('۱.۱ «۱۳۰ در speak2» و «ایمیل نرفته» و «۱۲۲ نیمه‌تمام» بیرون؛ دو ایرادِ دیگر سرِ جا', h.problems.length === 2 &&
     !h.problems.some(p => /speak2|ایمیل آخرین|قسمت 122 نیمه/.test(p)) && h.problems.some(p => /270 ساعت/.test(p)), JSON.stringify(h.problems));
  ok('۱.۲ شمار هم کم شد و کنارگذاشتن شمرده و گفته شد، نه بی‌صدا', h.problemCount === 2 && h.reconciled.dropped === 3 && /10:08/.test(h.reconciled.why));
  ok('۱.۳ عکسِ اصلی دست نخورد (نوشتنِ بعدی هم از همان می‌سنجد)', health.problems.length === 5);
}

console.log('=== ۲) هنوز در جریان ⇒ می‌ماند ===');
{
  const st = { special: { pending: { episode: 130, phase: 'speak2' }, lastMail: 'در حال ساخت صدا' }, pendingEpisode: { episode: 122 } };
  const h = healthReconcile_(health, st);
  ok('۲.۱ همان قسمت هنوز pending ⇒ ایراد می‌ماند (هشدارِ واقعی خاموش نمی‌شود)', h === health && h.problems.length === 5);
  const h2 = healthReconcile_(health, { special: { pending: { episode: 131, phase: 'audio' }, lastMail: 'ارسال شد' }, pendingEpisode: null });
  ok('۲.۲ قسمتِ دیگری در جریان ⇒ ایرادِ ۱۳۰ کهنه است و می‌رود', !h2.problems.some(p => /130 در مرحلهٔ/.test(p)));
}

console.log('=== ۳) سیم ===');
{
  const h = fs.readFileSync('src/08_Health.gs', 'utf8');
  ok('۳.۱ writeStatus_ پیش از نوشتنِ فایل همسازی می‌کند', /status\.health = healthReconcile_\(status\.health, status\);[\s\S]{0,400}status\.capabilities/.test(h));
}

console.log('\n✅ ' + pass + ' سنجه سبز');
