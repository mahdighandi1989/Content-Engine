/* ══ آزمونِ ۲۰.۵ — «رهاشده»ای که بیرون از انتشار است ══
 * variety:71 از ۱۳ اکتبر سه بار «نشد: هیچ فایلِ صوتی در پوشهٔ قسمت نیست» خورد. ۷۱ زیرِ کفِ `YT_SHOW_MIN_EP` (۸۴) است و صف از
 * ۱۱.۲ آن را کنار گذاشته — هرگز دوباره امتحان نمی‌شود — ولی `ytStatus_` آن را «رهاشده» می‌شمرد و سلامت هر روز می‌نوشت «هفته‌ای
 * یک بار خودش دوباره امتحان می‌کند»: ایرادِ مزمنِ ۱۸روزه (`chronic-b448323e`) برای کاری که عمداً انجام نمی‌شود.
 * این سنجه همان ردیف‌های تب را از راهِ خودِ `ytStatus_` می‌گذراند. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;

const keep = { pub: global.ytPublished_, hub: global.getHub_, priv: global.ytOwnerPrivList_ };
let PUB = {};
global.ytPublished_ = () => PUB;
global.ytOwnerPrivList_ = () => [];
const FAIL = (at) => ({ tries: 3, videoId: '', at, result: 'نشد', note: 'هیچ فایلِ صوتی در پوشهٔ قسمت نیست' });

const floorSaved = CFG.YT_SHOW_MIN_EP;
CFG.YT_SHOW_MIN_EP = { variety: 84 };

// ۱) همان دادهٔ واقعی: variety:71 زیرِ کف
PUB = { 'variety:71': FAIL('2026-10-13 05:18') };
let st = ytStatus_();
ok('۱.۱ variety:71 (زیرِ کفِ ۸۴) «رهاشده» شمرده نمی‌شود', st.failed === 0, JSON.stringify({ f: st.failed, k: st.failedKeys }));
ok('۱.۲ جدا شمرده می‌شود، با نام', st.failedOff === 1 && (st.failedOffKeys || [])[0] === 'variety:71', JSON.stringify(st.failedOffKeys));

// ۲) ابطال: قسمتِ بالای کف و درس‌نامه همچنان «رهاشده»اند — سد فقط همان در است
PUB = { 'variety:71': FAIL('2026-10-13 05:18'), 'variety:90': FAIL('2026-11-01 05:00'), 'special:40': FAIL('2026-11-02 05:00') };
st = ytStatus_();
ok('۲.۱ variety:90 (بالای کف) و special:40 همچنان رهاشده', st.failed === 2 &&
   st.failedKeys.map((x) => x.key).sort().join(',') === 'special:40,variety:90', JSON.stringify(st.failedKeys));
ok('۲.۲ علت در failedKeys می‌ماند', /هیچ فایلِ صوتی/.test(st.failedKeys[0].why));

// ۳) ابطال در جهتِ دیگر: بی کف، ۷۱ دوباره «رهاشده» است (پس ۱.۱ از کف می‌آید، نه از جای دیگر)
CFG.YT_SHOW_MIN_EP = {};
PUB = { 'variety:71': FAIL('2026-10-13 05:18') };
st = ytStatus_();
ok('۳.۱ بی کف ⇒ همان رفتارِ پیشین (رهاشده ۱)', st.failed === 1 && !st.failedOff, JSON.stringify(st));

// ۴) نامِ نمایشیِ برنامه در ستونِ تب (ytShowKey_ کلید را می‌سازد) هم همان کلید را می‌دهد
CFG.YT_SHOW_MIN_EP = { variety: 84 };
PUB = {}; PUB[ytShowKey_(CFG.SHOW_NAME) + ':71'] = FAIL('2026-10-13 05:18');
st = ytStatus_();
ok('۴.۱ کلید از نامِ نمایشی ⇒ همان variety:71، بیرون از رهاشده‌ها', st.failed === 0 && st.failedOff === 1);

CFG.YT_SHOW_MIN_EP = floorSaved;
global.ytPublished_ = keep.pub; global.getHub_ = keep.hub; global.ytOwnerPrivList_ = keep.priv;
summary('۲۰.۵');
