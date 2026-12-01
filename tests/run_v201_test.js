/* ══ آزمونِ ۲۰.۱ — «ارسال ناموفق» با علت ══
 * ۳۰ نوامبر ایمیلِ قسمتِ ۱۱۸ِ «از همه جا» نرفت و `_STATUS.lastEpisode.email` فقط «ارسال ناموفق» گفت؛ علت فقط در
 * سیاهه بود و فردا از `recentLog` بیرون رفته بود. این‌جا مسیرِ واقعیِ هر دو فرستنده با MailAppی که خطا می‌دهد اجرا
 * می‌شود و می‌سنجیم علت به همان رشته‌ای می‌رسد که در ستونِ «ایمیل» و وارسیِ سلامت نوشته می‌شود. */
require('./lib/root.js');
const fs = require('fs');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const keep = {}; const stub = (n, f) => { if (!(n in keep)) keep[n] = global[n]; global[n] = f; };
stub('MailApp', { sendEmail: () => { throw new Error('Service invoked too many times for one day: email.'); },
                  getRemainingDailyQuota: () => 0 });
stub('episodeHtml_', () => '<div class="wrap">x</div>');
stub('specialHtml_', () => '<div class="wrap">x</div>');
stub('moodHtmlLine_', () => '');
stub('getHub_', () => ({ getUrl: () => 'hub' }));
const folder = { getUrl: () => 'f' };
const blob = { copyBlob: () => ({ setName: () => ({}) }) };

const r1 = sendEpisodeEmail_(118, { title: 't' }, [], 'c', [], blob, '11:32', folder);
const w1 = 'ارسال ناموفق' + mailFailWhy_();
ok('۱.۱ «از همه جا»: شکست false برمی‌گرداند', r1 === false);
ok('۱.۲ متنِ خطا کنارِ «ارسال ناموفق» می‌نشیند', w1.indexOf('too many times') !== -1, w1);
ok('۱.۳ سهمیهٔ باقیِ MailApp هم گفته می‌شود', w1.indexOf('سهمیهٔ باقیِ ایمیلِ امروز: 0') !== -1, w1);
ok('۱.۴ علت یک بار مصرف می‌شود (فراخوانِ بعد خالی)', mailFailWhy_() === '');

const r2 = sendSpecialEmail_({ ep: {}, epNum: 122, lesson: 22, seriesName: 's' }, [], blob, '24:18', folder, []);
const w2 = 'ارسال ناموفق' + mailFailWhy_();
ok('۲.۱ درس‌نامه: همان علت', r2 === false && w2.indexOf('too many times') !== -1, w2);

stub('MailApp', { sendEmail: () => {}, getRemainingDailyQuota: () => 90 });
ok('۳.۱ ارسالِ موفق علتی جا نمی‌گذارد', sendEpisodeEmail_(1, { title: 't' }, [], 'c', [], blob, '1', folder) === true && mailFailWhy_() === '');

const p03 = fs.readFileSync('src/03_Producer.gs', 'utf8'), p14 = fs.readFileSync('src/14_Special.gs', 'utf8');
ok('۴.۱ هر دو فراخواننده علت را در وضعیت می‌نویسند', /'ارسال ناموفق' \+ mailFailWhy_\(\)/.test(p03) && /'ارسال ناموفق' \+ mailFailWhy_\(\)/.test(p14));
ok('۴.۲ وارسیِ سلامتِ درس‌نامه هنوز با «ارسال شد» می‌سنجد (علتِ افزوده آن را نمی‌شکند)',
   fs.readFileSync('src/08_Health.gs', 'utf8').indexOf("indexOf('ارسال شد') === -1") !== -1);
Object.keys(keep).forEach((n) => { global[n] = keep[n]; });
summary();
