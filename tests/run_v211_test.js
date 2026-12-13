/* ══ آزمونِ ۲۱.۱ — «جملهٔ کوتاه»ی که ۹۸۴ ساعت در «کنار تا تلاشِ بعد» ماند، و فکرِ مدل در خطِ اینستاگرام ══
 * ۱۳ دسامبر: `_STATUS.instagram.held` = 52.9 (۳ بار، ۹۸۴ ساعت) و 118.9 (۳ بار، ۳۶۰ ساعت) — صفِ کد `chronic-77bfeb4f` هر روز.
 * و `instagram.ear.list[0].pros.q` چند هزار نویسه فکرِ مدل بود که عیناً در `instagram.line` نشست. هر دو روی ۲۱.۰ سرخ‌اند. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const H = 3600000;

/* ۱) همان وضعِ واقعیِ ۱۳ دسامبر */
const q = igQuotePart_();
const u529 = '52.' + q, u52 = '52.2';
const now = Date.now();
const mk = () => ({ fails: { [u529]: 3, [u52]: 3 }, failAt: { [u529]: now - 7 * H, [u52]: now - 7 * H },
                    firstAt: { [u529]: now - 984 * H, [u52]: now - 984 * H },
                    failWhy: { [u529]: 'جملهٔ کوتاه: جوابِ قلاب نمی‌آید، ادعای بیرون از درس', [u52]: 'تصویر نشد' } });
let st = mk();
ok('۱.۱ جملهٔ کوتاهِ ۹۸۴ساعته کنار می‌ماند (نه چرخهٔ تازه)', igFailHold_(st, u529) === true);
ok('۱.۲ و رها شده: fails = 9', st.fails[u529] === 9, String(st.fails[u529]));
ok('۱.۳ با علت در quoteDropped', st.quoteDropped && /قلاب/.test(st.quoteDropped[u529].why));
ok('۱.۴ دیگر در held نیست ⇒ یافتهٔ مزمن ساخته نمی‌شود', !igHeld_(st).some(h => String(h.ep) === u529), JSON.stringify(igHeld_(st)));
ok('۱.۵ بارِ دوم هم کنار (پایدار)', igFailHold_(st, u529) === true && st.fails[u529] === 9);

/* ۲) درسِ آموزشی هرگز رها نمی‌شود — ترتیب (۹.۳۰) */
st = mk();
ok('۲.۱ بخشِ ۲ِ همان درس پس از صبر دوباره تلاش می‌شود', igFailHold_(st, u52) === false && st.fails[u52] === 0, String(st.fails[u52]));
ok('۲.۲ و در quoteDropped نیست', !(st.quoteDropped || {})[u52]);

/* ۳) جملهٔ کوتاهِ تازه هنوز فرصتِ دوباره دارد */
st = { fails: { [u529]: 3 }, failAt: { [u529]: now - 7 * H }, firstAt: { [u529]: now - 10 * H }, failWhy: {} };
ok('۳.۱ ده ساعت از نخستین تلاش ⇒ چرخهٔ عادی (صفر و دوباره)', igFailHold_(st, u529) === false && st.fails[u529] === 0);
st = { fails: { [u529]: 3 }, failAt: { [u529]: now - 1 * H }, firstAt: { [u529]: now - 10 * H }, failWhy: {} };
ok('۳.۲ در دورهٔ صبر ⇒ کنار ولی نه رها', igFailHold_(st, u529) === true && st.fails[u529] === 3);

/* ۴) خطِ اینستاگرام رهاشده را می‌گوید */
const src = require('fs').readFileSync('src/38_Instagram.gs', 'utf8');
ok('۴.۱ خطِ وضعیت «جملهٔ کوتاهِ رهاشده» دارد', /جملهٔ کوتاهِ رهاشده/.test(src) && /st\.quoteDropped/.test(src));

/* ۵) گوشِ لحن: فکرِ مدل در رشته */
const longQ = 'صاف: پایان هر دو جملهٔ پرسشی افتان است' + ' و ادامه'.repeat(400) + '\nصبر کن، طول کل خروجی نباید زیاد شود!';
const p = ttsProsTrim_({ q: longQ, mark: 'نه', jump: 'نه', mood: 'بله' });
ok('۵.۱ q حداکثر ۱۰۰ نویسه', p.q.length <= 100, String(p.q.length));
ok('۵.۲ واژهٔ داوری (صاف) سرِ جایش', /^صاف/.test(p.q));
ok('۵.۳ بقیهٔ فیلدها دست‌نخورده', p.mark === 'نه' && p.mood === 'بله');
ok('۵.۴ ورودیِ تهی ⇒ null', ttsProsTrim_(null) === null);
global.__PROPS[PK.IG_EAR] = JSON.stringify([{ key: 'ig:special:126.2', at: '2026-12-12 12:37', failed: false, n: 0, w: [], pros: { q: longQ } }]);
const e = igEarStatus_();
ok('۵.۵ پاسخِ کهنهٔ ذخیره‌شده هم در خط کوتاه است', e.line.length < 300 && !/صبر کن/.test(e.line), String(e.line.length));

summary();
