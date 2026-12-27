/* ══ آزمونِ ۲۴.۰ — تبِ «تلفظ» که خودش واژه را خراب می‌کرد، و خطای تکهٔ آخرِ هر اجرا که هرگز درمان نمی‌شد ══
 * ۲۷ دسامبر، از دادهٔ واقعی: روی متنِ ده قسمت ۹۷۹ جایگزینی شد و ۵۸۲تایش سالم بود؛ «قدرت» و «مهندسی» و «حرفه‌ای» از ردیفِ واژهٔ
 * دیگری خراب می‌شدند. و در ۵ تا ۲۶ دسامبر ۴۷ تکه از ۲۶۲ با واژهٔ بدخوانده پخش شد؛ ۱۸ از ۲۰ واژهٔ مانده در تکهٔ آخرِ اجرا بود که
 * وقتِ ساختِ دوباره نداشت. جمله‌های این‌جا ساختگی‌اند؛ ردیف‌ها همان شکلِ ردیف‌های تب را دارند. روی ۲۳.۹ سرخ. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { Spread } = require('./lib/mock.js');
const { ok, summary, quiet } = L;
const J = JSON.stringify, P = () => global.__PROPS, Z = '\u200c', ZZ = (s) => String(s).replace(/⁞/g, Z), SEE = (s) => String(s).replace(/\u200c/g, '⁞');
const hush = (f) => { const u = quiet(); try { return f(); } finally { u(); } };
const was = {}, put = (o) => { Object.keys(o).forEach((k) => { if (!(k in was)) was[k] = global[k]; global[k] = o[k]; }); };
const back = () => { Object.keys(was).forEach((k) => { global[k] = was[k]; delete was[k]; }); };
const log = [];
global.__PROPS['GEMINI_API_KEY'] = 'TEST';
const AUTO = 'خودکار — بازبینیِ بخش‌بندی پس از شنیدن — 2026-08-01 15:02';
/** تبِ «تلفظ» با این ردیف‌ها؛ `⁞` = نیم‌فاصله. ردیفِ دوخانه‌ای = ردیفِ آدم. */
const tab = (rows) => {
  const h = new Spread('هاب', 'H' + Math.random()), sh = h.insertSheet(CFG.TAB_PRON);
  sh.appendRow(['واژه یا عبارت', 'جایگزین آوایی (چطور خوانده شود)', 'فعال', 'منبعِ سطر']);
  rows.forEach((r) => sh.appendRow([ZZ(r[0]), ZZ(r[1]), r[2] || 'بله', r[3] || '']));
  put({ getHub_: () => h, logLine_: (t) => { log.push(String(t)); } }); global._pronCache = null;
  return sh;
};
const A = (a, b, on) => [a, b, on, AUTO], rowsOf = (sh) => sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues();
const say = (t) => SEE(applyPron_(ZZ(t)));

console.log('=== الف) یک ردیف، یک واژهٔ کامل ===');
{
  tab([['قدر', 'قَدر'], ['هندسی', 'هِندِسی'], ['موضوع', 'مُوضوع'], ['توجیه', 'تُوجیه'], ['موقع', 'مُوقِع'], ['موقعیت', 'مُوقِعیَّت'],
    A('توجیهی', 'تُو⁞جی⁞هی'), A('خانهای', 'خانْ⁞های'), A('تبیین', 'تَبْ⁞یی⁞نِ'), A('خُودمُتَناقِض', 'خُود⁞مُتَناقِض'), A('بی⁞دلالت', 'بیِ دلالتِ'),
    A('نایستیم', 'نَ⁞ایستیم')]);
  ok('الف.۱ ردیفِ «قدر» و «هندسی» درونِ «قدرت» و «مهندسی» نمی‌نشیند؛ روی خودِ واژه، با کسرهٔ جمله، می‌نشیند',
     say('قدرت و مُهَندِسی') === 'قدرت و مُهَندِسی' && say('قُدرِ او و هندسیِ آن') === 'قَدرِ او و هِندِسیِ آن', say('قدرت و مُهَندِسی · قُدرِ او و هندسیِ آن'));
  ok('الف.۲ ردیفِ آدم خانوادهٔ واژه را هم می‌گیرد: «موضوعیت»، «ناموضوع»، «توجیهات»، «موقعیتی»', say('موضوعیت، ناموضوع، توجیهات، موقعیتی، موقعی') ===
     'مُوضوعیت، نامُوضوع، تُوجیهات، مُوقِعیَّتی، مُوقِعی', say('موضوعیت، ناموضوع، توجیهات، موقعیتی، موقعی'));
  ok('الف.۳ هر واژه یک ردیف: ردیفِ آدم پیش از خودکار، حتی کوتاه‌ترش', say('توجیهی') === 'تُوجیهی', say('توجیهی'));
  ok('الف.۴ «خانه‌ای» و «خان‌های» یک رشتهٔ حرف‌اند و دو واژه — نیم‌فاصلهٔ متن می‌گوید کدام', say('خانه⁞ای قدیمی') === 'خانه⁞ای قدیمی' && say('خان⁞هایِ قدیم') === 'خانْ⁞هایِ قدیم',
     say('خانه⁞ای قدیمی · خان⁞هایِ قدیم'));
  ok('الف.۵ کسرهٔ جمله‌ای که ردیف از آن آموخته شد با ردیف نمی‌آید، و هجای یک‌حرفی به پیشین می‌چسبد؛ کسرهٔ همین جمله می‌مانَد',
     say('تبیین کرد') === 'تَبْ⁞یین کرد' && say('تَبیینِ او') === 'تَبْ⁞یینِ او', say('تبیین کرد · تَبیینِ او'));
  ok('الف.۶ واکه دو بار نمی‌آید: «خوُد» و «خُود» یک ضمه‌اند', say('خوُدمُتَناقِض') === 'خُود⁞مُتَناقِض', say('خوُدمُتَناقِض'));
  ok('الف.۷ پیشوند کسرهٔ اضافه نمی‌گیرد («بیِ دلالتِ» ⇒ «بی دلالت»)', say('بی⁞دلالت است') === 'بی دلالت است', say('بی⁞دلالت است'));
  ok('الف.۹ ردیفِ خودکار خانواده نمی‌گیرد: «بازتبیین» و «تبیینگر» دست نمی‌خورند، «تبیین‌ها» همان واژه است', say('بازتبیین، تبیینگر، تبیین⁞ها') === 'بازتبیین، تبیینگر، تَبْ⁞یین⁞ها', say('بازتبیین، تبیینگر، تبیین⁞ها'));
  const t = 'قدرِ تبیینِ خودمتناقضِ ما در موقعیتِ هندسی، موضوعیت دارد و ما نایستیم؛ توجیهی نیست.', once = applyPron_(t);
  ok('الف.۸ نشستنِ دوبارهٔ تب هیچ چیزی را عوض نمی‌کند، و حرفی از متن عوض نمی‌شود', once !== t && applyPron_(once) === once && speakLetters_(once) === speakLetters_(t), SEE(once));
}

console.log('=== ب) ردیفِ خودکاری که نباید بنشیند ===');
{
  const bad = [A('قطعه', 'قِطْعِهٔ'), A('درس⁞نامه است', 'دَرْسْ⁞نا⁞مِهاَسْتْ'), A('سطح سوم', 'سَطْحْسِوُّمْ'), A('فلسفه', 'فَلْ⁞سَ⁞فِه'), A('نسبت', 'نِسْ⁞بَتْ'),
    A('کشتی', 'کِشْ⁞تی'), A('بیافریند', 'بِ⁞یافَرینَد'), A('بالفعل', 'بِ⁞اِلْ⁞فِعْل'), A('استنتاجی', 'اِسْتِنْتاجی')];
  const good = [A('نایستیم', 'نَ⁞ایستیم'), A('پرطمطراق', 'پُرْ⁞طُمْ⁞طُ⁞راق'), A('بایستید', 'بِ⁞ایستید')];
  tab(bad.concat(good, [A('پژوهش', 'پَ⁞ژو⁞هِ⁞ش', 'خیر'), ['قدر', 'قَدر']]));
  const t = 'یک قِطعه از دَرس⁞نامه است، در سطح سوم، فلسفه و نسبتِ آن، کُشتی گرفتند، بیافریند و بالفعل، راهِ استِنتاجی.';
  ok('ب.۱ فقط‌اعراب، فاصلهٔ خورده‌شده، واژهٔ رایج، هم‌نگاشت، «بِ‌یا…» و «بِ‌اَل…» نمی‌نشینند', say(t) === t, say(t));
  ok('ب.۲ و آنچه اعراب درمانش نمی‌کند می‌نشیند — «بایستید» هم، گرچه رایج است', say('نایستیم با واژهٔ پرطمطراق؛ بایستید') === 'نَ⁞ایستیم با واژهٔ پُرْ⁞طُمْ⁞طُ⁞راق؛ بِ⁞ایستید', say('نایستیم با واژهٔ پرطمطراق؛ بایستید'));
  ok('ب.۳ شمار: ۱ ردیفِ آدم، ۳ خودکارِ در کار، ۹ نادیده — ردیفِ «خیر» در هیچ‌کدام نیست', J(PRON_STAT_) === J({ man: 1, auto: 3, off: 9 }), J(PRON_STAT_));
  const R = speakHardRows_(ZZ('تبیین => تَبْ⁞یی⁞نِ\nفلسفه => فَلْ⁞سَ⁞فِه\nبیاید => بِ⁞یایَد\nنایستند => نَ⁞ایستند'), 9);
  ok('ب.۴ آموختن از همان صافی می‌گذرد: شکلِ پاک‌شده نوشته می‌شود و رایج‌ها نه', SEE(J(R)) === J([['تبیین', 'تَبْ⁞یین'], ['نایستند', 'نَ⁞ایستند']]), SEE(J(R)));
}
{
  const sh = tab([A('تبیین', 'تَبْ⁞یی⁞نِ', 'خیر'), A('استنتاجی', 'اِس⁞تِن⁞تا⁞جی', 'خیر'), ['پژوهش', 'پِژوهِش', 'خیر'], A('فلسفه', 'فَلْ⁞سَ⁞فِه'), A('خودکوشی', 'خُودْ⁞کُو⁞شِی')]), n0 = sh.getLastRow();
  const learn = (a, b) => speakLearn_([[ZZ(a), ZZ(b)]], 'آزمون');
  ok('ب.۵ ردیفِ کنارگذاشته راهِ شکلِ دیگر را نمی‌بندد؛ همان شکل — حتی با نوشتهٔ دیگرش — دوباره نوشته نمی‌شود',
     learn('تبیین', 'تَبْ⁞یین') === 0 && learn('استنتاجی', 'اِستِن⁞تاجی') === 1 && learn('فلسفه', 'فَلسَ⁞فه') === 1 && sh.getLastRow() === n0 + 2, SEE(J(rowsOf(sh).slice(-2))));
  ok('ب.۶ ردیفِ آدم — خاموشش هم — و ردیفِ خودکارِ در کار جلودارند', learn('پژوهش', 'پَ⁞ژوهِش') === 0 && learn('خودکوشی', 'خُود⁞کوشی') === 0 && sh.getLastRow() === n0 + 2);
}

console.log('=== پ) شنونده چه می‌خوانَد، و اصلاح کجا می‌نشیند ===');
const pcm = (n, v) => Utilities.base64Encode(new Array(n).fill(v || 0));
let ears = [], heardText = [], built = [], forms = [], sylAsk = [], asked = 0;
const err = (word, heard, o) => Object.assign({ word: ZZ(word), heard: ZZ(heard), kind: 'تلفظ' }, o || {}, o && o.fix ? { fix: ZZ(o.fix) } : {});
const studio = () => put({
  geminiShort_: (parts) => { heardText.push(String(parts[0].text).split('\nمتن:\n')[1]); const a = ears.shift(); if (a === null) return {};
    return { candidates: [{ content: { parts: [{ text: J({ errs: a || [] }) }] } }] }; },
  geminiText_: (p) => { sylAsk.push(p); return { forms: forms.map((f) => ({ word: ZZ(f[0]), form: ZZ(f[1]) })) }; },
  ttsChunkTry_: (t) => { built.push(t); return pcm(4800 + 6 * built.length, 1); },
  ttsGuarded_: (t) => { built.push(t); return pcm(4800 + 6 * built.length, 1); }, logSelfFinding_: () => {} });
const fresh = () => { ears = []; heardText = []; built = []; forms = []; sylAsk = []; asked = 0; delete P()[PK.TTS_LISTEN]; global.TTS_DEFER_OK_ = false; global.TTS_DEFERRED_ = false; };
const guard = (text, raw, secs) => { global.TTS_LB_DEADLINE_ = Date.now() + (secs || 600) * 1000; try { return hush(() => ttsListenGuard_(pcm(4800), ZZ(text), '', 'Kore', raw === undefined ? undefined : ZZ(raw))); } finally { global.TTS_LB_DEADLINE_ = 0; } };
const st = () => ttsListenStatus_() || {};
{
  tab([A('تبیین', 'تَبْ⁞یی⁞نِ'), A('پرطمطراق', 'پُرْ⁞طُمْ⁞طُ⁞راق'), A('غیر⁞انسانی', 'غِیر⁞اِن⁞سانی')]); studio(); fresh();
  ears = [[]]; guard(applyPron_('این تَبیینِ پُرطُمطُراق کافی است.'));
  ok('پ.۱ شنونده املای طبیعی را می‌بیند، نه «تب‌یین» و «پر‌طم‌ط‌راق» را — و نیم‌فاصلهٔ خودِ متن می‌مانَد', heardText[0] === 'این تبیین پرطمطراق کافی است.' &&
     (ears = [[]], guard(applyPron_(ZZ('می⁞گوید غیر⁞انسانی'))), heardText[1] === ZZ('می⁞گوید غیر⁞انسانی')), SEE(heardText.join(' · ')));
  const at = (s, w) => ttsWordAt_(ZZ(s), ZZ(w)).map((x) => SEE(ZZ(s).slice(x.a, x.b))).join('|');
  ok('پ.۲ واژهٔ دوتکه («درس‌نامه است») پیدا می‌شود، با اعراب هم؛ ولی نه از روی نشانهٔ جمله، و نه درونِ واژهٔ دیگر',
     at('این دَرس⁞نامه اَست. آن درس⁞نامه، است.', 'درس⁞نامه است') === 'دَرس⁞نامه اَست' && at('ماه و ماهِ مهر و ماهی', 'ماه') === 'ماه|ماهِ' && at('هیچ', 'ماه') === '',
     at('این دَرس⁞نامه اَست. آن درس⁞نامه، است.', 'درس⁞نامه است'));
  const fix = (s, w, f, lat) => { const e = { word: w, kind: 'تلفظ', fix: ZZ(f), lat: lat }; return [SEE(ttsListenApplyFix_(ZZ(s), [e])), e.put]; };
  ok('پ.۳ کسرهٔ اضافهٔ جمله وقتی می‌مانَد که شنونده هم آن را درست می‌داند؛ وقتی نمی‌داند می‌افتد', J(fix('تَبیینِ او', 'تبیین', 'تَب⁞یین', 'tabyin-e')) === J(['تَب⁞یینِ او', 1]) &&
     J(fix('دو ماهِ جدا', 'ماه', 'ماه', 'māh')) === J(['دو ماه جدا', 1]) && J(fix('شیوهٔ او', 'شیوه', 'شیوِه', 'shive-ye')) === J(['شیوِهٔ او', 1]) && fix('هیچ', 'ماه', 'ماه', '')[1] === 0,
     J([fix('تَبیینِ او', 'تبیین', 'تَب⁞یین', 'tabyin-e'), fix('دو ماهِ جدا', 'ماه', 'ماه', 'māh')]));
  ok('پ.۴ پس از «ه»، «e»ِ تنها خودِ واژه است نه اضافه («نامهِ» با nāme ⇒ بی کسره؛ با nāme-ye می‌مانَد)', fix('نامهِ بلند', 'نامه', 'نامه', 'nāme')[0] === 'نامه بلند' && fix('نامهٔ او', 'نامه', 'نا⁞مه', 'nāme-ye')[0] === 'نا⁞مهٔ او',
     J([fix('نامهِ بلند', 'نامه', 'نامه', 'nāme'), fix('نامهٔ او', 'نامه', 'نا⁞مه', 'nāme-ye')]));
  const ez = (a, b) => ttsEzafeOnly_({ hl: a, lat: b });
  ok('پ.۵ خطای فقط‌اضافه شناخته می‌شود («ketāb»/«ketāb-e»، «xāne»/«xāne-ye»)، و واکهٔ درونِ واژه نه', ez('ketāb', 'ketāb-e') && ez('xāne-ye', 'xāne') && ez('ketāb-e', 'ketābi') && !ez('madrasa', 'madrese') && !ez('', 'x') && !ez('ketāb', 'ketāb'));
}

console.log('=== ت) واژه‌ای که ردیفِ تب خرابش کرده ===');
{
  const sh = tab([A('پژوهش', 'پَ⁞ژو⁞هِ⁞شِ'), ['موضوع', 'مُوضوع']]); studio(); fresh();
  const raw = 'این پِژوهِشِ تازه را ببین.', t = applyPron_(raw);
  ears = [[err('پژوهش', 'پژو هش', { heardLat: 'pa-zhu-hesh', rightLat: 'pezhuhesh' })], []];
  const r = guard(t, raw), row = rowsOf(sh)[0];
  ok('ت.۱ شنونده شکلی نداد و ردیفِ خودکار روی واژه بود ⇒ ساختِ دوباره با املای خودِ متن، نه همان شکل', SEE(t).indexOf('پَ⁞ژو⁞هِشِ') !== -1 && built[0] === raw && r !== pcm(4800), SEE(J(built)));
  ok('ت.۲ و چون بی آن شکل درست شنیده شد، همان ردیف «خیر» می‌شود و علتش کنارش؛ چیزی آموخته نمی‌شود', row[2] === 'خیر' && row[3].indexOf(AUTO) === 0 && /کنار رفت .*«پژوهش» با این شکل/.test(row[3]) &&
     sh.getLastRow() === 3 && st().gone[0].w === 'پژوهش' && st().fixed === 1 && !st().learned && st().pron.auto === 0, row.slice(2).join(' | '));
  ok('ت.۳ از همان لحظه تب دیگر روی آن واژه نمی‌نشیند', applyPron_(raw) === raw && P() && pronMap_().length === 1);

  const sh2 = tab([A('پژوهش', 'پَ⁞ژو⁞هِ⁞شِ')]); fresh();
  ears = [[err('پژوهش', 'پژو هش', { fix: 'پِژو⁞هِش', heardLat: 'pa-zhu-hesh-e', rightLat: 'pezhuhesh-e' })], []]; guard(applyPron_(raw), raw);
  const R2 = rowsOf(sh2).map((x) => [SEE(x[1]), x[2]]);
  ok('ت.۴ شنونده شکلِ دیگری داد و همان درست شنیده شد ⇒ ردیفِ کهنه کنار، شکلِ تازه نوشته', J(R2) === J([['پَ⁞ژو⁞هِ⁞شِ', 'خیر'], ['پِژو⁞هِش', 'بله']]) && st().learned === 1 && st().pron.auto === 1 && SEE(built[0]) === 'این پِژو⁞هِشِ تازه را ببین.', J(R2) + SEE(built[0]));

  const sh3 = tab([['موضوع', 'مُوضوع'], A('تبیین', 'تَبْ⁞یی⁞نِ')]); fresh();
  ears = [[err('موضوع', 'مو ضوع', { fix: 'مُو⁞ضوع' }), err('تبیین', 'تبیین', { fix: 'تَب⁞یین', heardLat: 'tabyin', rightLat: 'tabyin-e' })], []];
  guard(applyPron_('موضوعِ تبیین'), 'موضوعِ تبیین');
  ok('ت.۵ ردیفِ آدم هرگز دست نمی‌خورد؛ و خطایی که فقط کسرهٔ اضافه است گناهِ هیچ ردیفی نیست و چیزی نمی‌آموزد', rowsOf(sh3).every((x) => x[2] === 'بله') && sh3.getLastRow() === 3 && !(st().gone || []).length, SEE(J(rowsOf(sh3))));

  const sh4 = tab([]); fresh();
  ears = [[err('درس⁞نامه', 'درس نا مه', { fix: 'دَرس⁞نا⁞مه' }), err('استنتاجی', 'استن تاجی', { fix: 'اِستِن⁞تاجی' }), err('طمطراق', 'تمتاراک', { fix: 'طُم⁞طُراق' })], [err('استنتاجی', 'استن تاجی')]];
  forms = [];
  guard('یک درس⁞نامهٔ استنتاجیِ پرطمطراق');
  ok('ت.۶ فقط شکلی آموخته می‌شود که گفته شد (نه «طمطراق» که درونِ «پرطمطراق» بود) و دیگر خطا نبود', sh4.getLastRow() === 2 && rowsOf(sh4)[0][0] === ZZ('درس⁞نامه'), SEE(J(rowsOf(sh4))));

  const sh5 = tab([]); fresh();
  ears = [[err('استنتاجی', 'استن تاجی', { fix: 'اِستِن⁞تاجی' }), err('پرطمطراق', 'پورتومترق', { fix: 'پُرطُمطُراق' })], [err('پرطمطراق', 'پورتومترق', { heardLat: 'portomtaraq', rightLat: 'portomtoraq' })], []];
  forms = [['پرطمطراق', 'پُرْ⁞طُمْ⁞طُ⁞راق']];
  guard('استدلالِ استنتاجی و پرطمطراق');
  ok('ت.۷ ساختِ سوم روی بهترین متن است: واژه‌ای که در ساختِ دوم درست شد با شکلِ درستش می‌مانَد', built.length === 2 && SEE(built[1]) === 'استدلالِ اِستِن⁞تاجی و پُرْ⁞طُمْ⁞طُ⁞راق' && st().syl === 1 && st().learned === 2 && sh5.getLastRow() === 3,
     SEE(J(built)));
  const sh6 = tab([A('استنتاجی', 'اِس⁞تِن⁞تا⁞جی')]); fresh();
  ears = [[err('استنتاجی', 'استن تاجی')], [err('استنتاجی', 'استن تاجی')], []]; forms = [['استنتاجی', 'اِسْ⁞تِنْ⁞تا⁞جی']];
  guard(applyPron_('راهِ استنتاجی'), 'راهِ استنتاجی');
  ok('ت.۹ شکلی که در ساختِ آخر درست شنیده شد همان شکلِ ردیف است ⇒ ردیف کنار نمی‌رود و دوباره نوشته نمی‌شود', built[0] === 'راهِ استنتاجی' && rowsOf(sh6)[0][2] === 'بله' && sh6.getLastRow() === 2 && !(st().gone || []).length && st().syl === 1, SEE(J([built, rowsOf(sh6)])));
  const sh7 = tab([]); fresh();
  ears = [[err('درس⁞نامه', 'درس نا مه', { fix: 'دَرس⁞نا⁞مه' }), err('استنتاجی', 'استن تاجی')], [err('درس⁞نامه است', 'درس نا مهست')]];
  guard('این درس⁞نامه است و استنتاجی');
  ok('ت.۱۰ «درس‌نامه است» هنوز بد شنیده می‌شود ⇒ شکلِ «درس‌نامه» درست شمرده و آموخته نمی‌شود', sh7.getLastRow() === 1, 'سطر ' + sh7.getLastRow());
  const sh8 = tab([A('استنتاجی', 'اِس⁞تِن⁞تا⁞جی')]); fresh();
  ears = [[err('استنتاجی', 'استن تاجی', { fix: 'اِسْ⁞تِن⁞تا⁞جی' })], []];
  guard(applyPron_('راهِ استنتاجی'), 'راهِ استنتاجی');
  ok('ت.۱۱ شنونده همان شکلی را پیشنهاد کرد که بد شنیده شد (فرق فقط سکون) ⇒ باز هم املای خودِ متن', built[0] === 'راهِ استنتاجی' && rowsOf(sh8)[0][2] === 'خیر', SEE(J([built, rowsOf(sh8)])));
  const sh9 = tab([A('استنتاجی', 'اَس⁞تِن⁞تا⁞جی')]); fresh();
  ears = [[err('استنتاجی', 'اَستن تاجی', { fix: 'اِس⁞تِن⁞تا⁞جی' })], []]; guard(applyPron_('راهِ استنتاجی'), 'راهِ استنتاجی');
  ok('ت.۱۲ همان جداکننده‌ها ولی واکهٔ دیگر («اَس» ⇒ «اِس») شکلِ دیگری است ⇒ ردیفِ کهنه کنار و شکلِ درست نوشته', J(rowsOf(sh9).map((x) => [SEE(x[1]), x[2]])) === J([['اَس⁞تِن⁞تا⁞جی', 'خیر'], ['اِس⁞تِن⁞تا⁞جی', 'بله']]), SEE(J(rowsOf(sh9))));
  const sh10 = tab([A('قانع کننده', 'قانِع⁞کُنَنده'), A('دادوستد', 'داد وُ سِتَد')]); fresh();
  ears = [[err('قانع⁞کننده', 'قان ع کننده'), err('ستد', 'سِ تد')], []]; const t10 = applyPron_('دلیلِ قانع کننده در دادوستد');
  guard(t10, 'دلیلِ قانع کننده در دادوستد');
  ok('ت.۱۳ ردیفی که فاصله را عوض می‌کند هم شناخته می‌شود («قانع کننده» ⇒ «قانِع‌کُنَنده»، «دادوستد» ⇒ «داد وُ سِتَد»)', SEE(t10) === 'دلیلِ قانِع⁞کُنَنده در داد وُ سِتَد' && SEE(built[0]) === 'دلیلِ قانع کننده در داد وُ ستد' && rowsOf(sh10).every((x) => x[2] === 'خیر'), SEE(J([built, rowsOf(sh10)])));
  const sh11 = tab([A('استنتاجی', 'اَس⁞تِن⁞تا⁞جی')]); fresh();
  ears = [[err('استنتاجی', 'اَستن تاجی'), err('ساده', 'سا')], [err('استنتاجی', 'استن تاجی')], []]; forms = [['استنتاجی', 'اِس⁞تِن⁞تاجی']];
  guard(applyPron_('راهِ استنتاجیِ ساده'), 'راهِ استنتاجیِ ساده');
  ok('ت.۱۴ ردیفی که در شنیدنِ اول بد شنیده شد، در پلهٔ سوم هم کنار می‌رود — گرچه ساختِ دوم آن را نداشت', built.length === 2 && J(rowsOf(sh11).map((x) => [SEE(x[1]), x[2]])) === J([['اَس⁞تِن⁞تا⁞جی', 'خیر'], ['اِس⁞تِن⁞تاجی', 'بله']]), SEE(J([built, rowsOf(sh11)])));
  const sh12 = tab([A('استنتاجی', 'اِس⁞تِن⁞تا⁞جی')]); fresh();
  ears = [[err('استنتاجی', 'اَستن تاجی'), err('ساده', 'سا')], [err('استنتاجی', 'استن تاجی')], []]; forms = [['استنتاجی', 'اِسْ⁞تِنْ⁞تا⁞جی']];
  guard(applyPron_('راهِ استنتاجیِ ساده'), 'راهِ استنتاجیِ ساده');
  ok('ت.۱۵ و اگر در پلهٔ سوم خودِ همان شکل درست شنیده شد، ردیف می‌مانَد — بدشنیدنِ اول تصادف بود', built.length === 2 && rowsOf(sh12)[0][2] === 'بله' && sh12.getLastRow() === 2 && st().syl === 1 && !(st().gone || []).length, SEE(J([built, rowsOf(sh12)])));
  const F = (w, form) => { fresh(); forms = [[w, form]]; return hush(() => ttsSyllableForms_([{ word: ZZ(w) }])); };
  ok('ت.۸ فاصلهٔ خودِ واژه در شکلِ هجایی فاصله می‌مانَد؛ فاصله‌ای که مدل میانِ هجاها گذاشته نیم‌فاصله می‌شود',
     SEE(J(F('درس⁞نامه است', 'دَرس نا مه اَست'))) === J({ 'درس⁞نامه است': 'دَرس⁞نا⁞مه اَست' }) && SEE(J(F('استنتاجی', 'اِس تِن تا جی'))) === J({ 'استنتاجی': 'اِس⁞تِن⁞تا⁞جی' }),
     SEE(J([F('درس⁞نامه است', 'دَرس نا مه اَست'), F('استنتاجی', 'اِس تِن تا جی')])));
}

console.log('=== ث) تکهٔ خطادارِ آخرِ اجرا به اجرای بعد می‌رود ===');
{
  const sh = tab([]); studio(); fresh();
  const bad = err('استنتاجی', 'استن تاجی', { fix: 'اِستِن⁞تاجی' }), T = ['یکِ سالم.', 'دوِ استنتاجی.', 'سهِ سالم.'];
  const chunks = T.map((t) => ({ text: t, raw: t, style: '', voice: 'Kore' })), realReserve = CFG.TTS_RESERVE_MS; CFG.TTS_RESERVE_MS = 1000; let fn = 0;
  put({ ttsCueWanted_: () => false }); const lvl = CFG.SPEAK_LEVEL; CFG.SPEAK_LEVEL = false;
  const run = (secs, i, p, s) => hush(() => synthesizeStep_(chunks, 'درس‌نامه — نمونه — قسمت 9', fold, i, p, Date.now() + secs * 1000, () => {}, s || 0, null));
  let fold = DriveApp.getFolderById('nope').createFolder('d' + (++fn));
  ears = [[], [bad], []];
  const a = run(100, 0, 1), sa = st(), na = built.length;
  ok('ث.۱ خطا در تکهٔ دوم و وقتِ ساختِ دوباره نیست ⇒ تکه نگه داشته نمی‌شود: اجرا همان‌جا می‌ایستد و از همان تکه آغاز می‌کند', !a.done && a.chunkIdx === 1 && a.times.length === 1 && na === 2 && sa.deferred === 1, J({ i: a.chunkIdx, t: a.times.length, na }));
  ok('ث.۲ تکهٔ به‌تعویق‌افتاده در شمارِ «شنیده‌شده» نمی‌آید — در اجرای بعد شمرده می‌شود', sa.chunks === 1 && sa.clean === 1 && !sa.residual && log.some((x) => /تکهٔ 2 واژهٔ بدخوانده داشت/.test(x)), J(sa));
  ears = [[bad], [], []];
  const b = run(600, a.chunkIdx, a.partNo, a.secs), sb = st();
  ok('ث.۳ اجرای بعد با وقتِ کامل: همان تکه از نو، با شکلِ درست، و قسمت تمام می‌شود', b.done && SEE(built[3]) === 'دوِ اِستِن⁞تاجی.' && sb.fixed === 1 && sb.chunks === 3 && sb.clean === 2 && !sb.residual && a.times.concat(b.times).map((x) => x.i).join() === '0,1,2',
     J({ i: b.times.map((x) => x.i), built: built.map(SEE), sb }));

  fresh(); fold = DriveApp.getFolderById('nope').createFolder('d' + (++fn)); ears = [[bad], []];
  const c = run(100, 1, 1), sc = st();
  ok('ث.۴ اولین تکهٔ یک اجرا هرگز به تعویق نمی‌افتد — وگرنه قسمتی هرگز تمام نمی‌شد', c.done && !sc.deferred && sc.residual === 1 && sc.words[0].y === 'وقتِ ساختِ دوباره نماند', J(sc));
  fresh(); fold = DriveApp.getFolderById('nope').createFolder('d' + (++fn)); ears = [[], [], []];
  const d = run(100, 0, 1);
  ok('ث.۵ تکهٔ سالم به تعویق نمی‌افتد، هرقدر هم وقت کم باشد؛ و اجازه پس از هر تکه پس گرفته می‌شود', d.done && !st().deferred && st().clean === 3 && TTS_DEFER_OK_ === false);

  /* وقت میانِ ساختِ دوم و سوم تمام می‌شود: یکی درست شد و آموخته شد، دیگری هنوز غلط است */
  fresh(); fold = DriveApp.getFolderById('nope').createFolder('d' + (++fn));
  const sh2 = tab([]), b2 = err('پرطمطراق', 'پورتومترق', { fix: 'پُرطُمطُراق' }), realNow = Date.now; let shift = 0;
  T[1] = 'دوِ استنتاجی و پرطمطراق.'; chunks[1].text = chunks[1].raw = T[1];
  put({ ttsChunkTry_: (t) => { built.push(t); shift = 500000; return pcm(4800 + 6 * built.length, 1); }, ttsGuarded_: (t) => { built.push(t); return pcm(4800 + 6 * built.length, 1); } });
  const RD = Date; class D2 extends RD { constructor(...x) { if (x.length) super(...x); else super(RD.now() + shift); } static now() { return RD.now() + shift; } }
  global.Date = D2; let e1;
  try { ears = [[], [bad, b2], [b2]]; e1 = run(600, 0, 1); } finally { global.Date = RD; }
  ok('ث.۶ پلهٔ سوم هم وقت می‌خواهد: ساختِ دوم کافی نبود و وقت نماند ⇒ به تعویق، نه پخشِ غلط؛ و آنچه آموخته شد می‌مانَد', !e1.done && e1.chunkIdx === 1 && st().deferred === 1 && !st().residual && st().learned === 1 && sh2.getLastRow() === 2,
     J({ i: e1.chunkIdx, s: st() }));

  fresh(); global.TTS_LB_DEADLINE_ = Date.now() + 60000; ears = [[bad]]; studio();
  const g = hush(() => ttsListenGuard_(pcm(4800), T[1], '', 'Kore')); global.TTS_LB_DEADLINE_ = 0;
  ok('ث.۷ بیرون از حلقهٔ صداسازیِ قسمت هیچ تکه‌ای به تعویق نمی‌افتد', g === pcm(4800) && st().residual === 1 && !st().deferred && TTS_DEFERRED_ === false);
  CFG.TTS_RESERVE_MS = realReserve; CFG.SPEAK_LEVEL = lvl;
}

console.log('=== ج) واژه‌ای که وسطِ قسمت آموخته می‌شود مرزِ تکه‌ها را جابه‌جا نمی‌کند ===');
{
  const S = 'این استدلالِ استنتاجی از دو گزارهٔ ساده به نتیجه می‌رسد و هیچ گامی را پنهان نمی‌گذارد. ';
  const text = ZZ(S.repeat(60)).trim(), ep = { __moods: null };
  tab([]); const p0 = speakSegPieces_(ep, 0, text);
  tab([A('استنتاجی', 'اِس⁞تِن⁞تا⁞جی')]); const p1 = speakSegPieces_(ep, 0, text), old = splitForTts_(applyPron_(text));
  ok('ج.۱ مرزِ تکه‌ها با ردیف و بی ردیف یکی است؛ متنِ هر تکه شکلِ تب را دارد (روی ترتیبِ ۲۳.۹ مرز جابه‌جا می‌شد)', p0.length > 2 && J(p0.map((x) => x.raw)) === J(p1.map((x) => x.raw)) && p1.every((x) => x.t === applyPron_(x.raw) && x.t !== x.raw) &&
     J(old.map(speakLetters_)) !== J(p1.map((x) => speakLetters_(x.t))), p0.length + ' / ' + p1.length + ' / ' + old.length);
  const ch = speakMoodChunk_(p1[0], 'س', 'Kore', 0, 0);
  ok('ج.۲ تکهٔ صداسازی متنِ پیش از تب را هم دارد', ch.raw === p1[0].raw && ch.text === p1[0].t, J(Object.keys(ch)));

  studio(); fresh(); const lvl = CFG.SPEAK_LEVEL; CFG.SPEAK_LEVEL = false; put({ ttsCueWanted_: () => false });
  tab([]); const T = ['یکِ استنتاجی.', 'دوِ استنتاجی.'], chunks = T.map((t) => ({ text: t, raw: t, style: '', voice: 'Kore' })), rawSeen = [];
  const realTts = global.ttsChunk_; put({ ttsChunk_: (t, s, v, c, raw) => { rawSeen.push(raw); return realTts(t, s, v, c, raw); } });
  ears = [[err('استنتاجی', 'استن تاجی', { fix: 'اِستِن⁞تاجی' })], [], []];
  hush(() => synthesizeStep_(chunks, 'درس‌نامه — نمونه — قسمت 9', DriveApp.getFolderById('nope').createFolder('j'), 0, 1, Date.now() + 600000, () => {}, 0, null));
  ok('ج.۳ آنچه در تکهٔ اول آموخته شد از همان تکهٔ دومِ همین قسمت اثر دارد', SEE(built[2]) === 'دوِ اِستِن⁞تاجی.' && rawSeen[1] === T[1], J(built.map(SEE)));
  CFG.SPEAK_LEVEL = lvl;

  /* قسمتی که صدایش پیش از ۲۴.۰ ساخته شد: هر ردیف، هرجا که همان حرف‌ها بیاید، و پیش از شکستنِ متن */
  const T2 = ZZ('فلسفه از قدرتِ استنتاجی و تبیین و نظمِ آن می⁞گوید و هیچ گامی را پنهان نمی⁞گذارد. '.repeat(60)).trim();
  const rowsOld = [A('استنتاجی', 'اِس⁞تِن⁞تا⁞جی'), A('نتاج', 'نِ⁞تاج'), A('فلسفه', 'فَلْ⁞سَ⁞فِه'), A('تبیین', 'تَبْ⁞یی⁞نِ'), ['قدر', 'قَ⁞دْر']];
  /* همان که ۲۳.۹ می‌ساخت، با دست نوشته: «نتاج» درونِ شکلِ «استنتاجی» هم می‌نشست، و «قدر» درونِ «قدرت» */
  const byHand = (w) => splitForTts_([['استنتاجی', w], ['فلسفه', 'فَلْ⁞سَ⁞فِه'], ['تبیین', 'تَبْ⁞یی⁞نِ'], ['قدر', 'قَ⁞دْر']].reduce((t, x) => t.split(x[0]).join(ZZ(x[1])), T2)), hand = byHand('اِس⁞تِنِ⁞تاجی');
  const build = () => speakSegPieces_(ep, 0, T2).map((x) => ({ text: x.t })), txts = (a) => a.map((x) => x.text);
  tab(rowsOld); const nw = build();
  ok('ج.۴ متنِ قسمتِ پیش از ۲۴.۰ (زمان‌هایش `cut` ندارد) به روشِ همان روز بازساخته می‌شود — با ردیف‌هایی که امروز نمی‌نشینند هم', hand.length !== nw.length && J(txts(speakTextAs_(build, { times: [] }))) === J(hand) && J(txts(speakTextAs_(build, null))) === J(hand),
     hand.length + ' / ' + nw.length);
  ok('ج.۵ و قسمتِ تازه با ترتیبِ تازه؛ پس از هر بازسازی همه‌چیز به حالِ خود برمی‌گردد', J(txts(speakTextAs_(build, { cut: 2, times: [] }))) === J(txts(nw)) && J(txts(build())) === J(txts(nw)) && SPEAK_CUT_OLD_ === false);
  const sh = tab(rowsOld.map((r, i) => i ? r : [r[0], r[1], 'خیر', AUTO + ' — کنار رفت 2026-12-30 05:10: «x»'])), hOff = byHand('استنِ⁞تاجی');
  const gone = J(txts(speakTextAs_(build, {}))) === J(hand); tab(rowsOld.map((r, i) => i ? r : [r[0], r[1], 'خیر', AUTO]));
  ok('ج.۶ ردیفی که موتور بعداً کنار گذاشت، برای قسمتِ آن روزها هنوز هست؛ ردیفی که آدم خاموش کرد نه', gone && J(txts(speakTextAs_(build, {}))) === J(hOff) && J(hOff) !== J(hand), sh.getLastRow() + ' سطر');
  const fT = DriveApp.getFolderById('nope').createFolder('t' + Math.random()); epTimesSave_(fT, [{ i: 0, at: 0, k: 't' }], 9);
  ok('ج.۷ زمان‌های قسمتِ تازه می‌گویند با کدام ترتیب ساخته شد', epTimesRead_(fT).cut === 2 && epTimesRead_(fT).secs === 9);
  tab(rowsOld);
  const E1 = { title: 'ت', hook: 'سلام.', sections: [{ heading: 'یک', narration: T2 }], outro: 'پایان.' }, len = (f, tj) => speakTextAs_(f, tj).length, lesson = () => specialTextChunks_(E1, ''), vari = () => varietyTextChunks_(E1, '');
  const n = { so: len(lesson, {}), sn: len(lesson, { cut: 2 }), vo: len(vari, {}), vn: len(vari, { cut: 2 }) }; let tj = null; put({ epTimesRead_: () => tj });
  const got = (k, cut, f) => { tj = { secs: k * 9, cut: cut, times: new Array(k).fill(0).map((_, i) => ({ i, at: i * 9, k: 't' })) }; const r = f(); return r.chunks.length + ' ' + r.how; };
  ok('ج.۸ هر دو بازسازیِ ویدئو (درس‌نامه و «از همه جا») قسمتِ قدیمی و تازه را تکه‌به‌تکه با زمان‌های خودشان می‌خوانند', n.so !== n.sn && n.vo !== n.vn && got(n.so, 0, () => lvReplayChunks_({}, { ep: E1 }, 'special')) === n.so + ' نوع' && got(n.sn, 2, () => lvReplayChunks_({}, { ep: E1 }, 'special')) === n.sn + ' نوع' &&
     got(n.vo, 0, () => vmReplay_({}, { ep: E1 })) === n.vo + ' نوع' && got(n.vn, 2, () => vmReplay_({}, { ep: E1 })) === n.vn + ' نوع' && got(n.vo, 0, () => lvReplayChunks_({}, { ep: E1 }, ENRICH_SHOW_VARIETY)) === n.vo + ' نوع', J(n));
}

console.log('=== چ) خطِ آماده ===');
{
  tab([['قدر', 'قَدر'], A('نایستیم', 'نَ⁞ایستیم'), A('فلسفه', 'فَلْ⁞سَ⁞فِه')]); studio(); fresh(); pronMap_();
  ears = [[]]; guard('سالم.'); ears = [[err('ماه', 'ما', {})], [err('ماه', 'ما', {})]]; guard('ماه.'); ears = [null]; guard('نشنیده.');
  const l = st().line;
  ok('چ.۱ خط می‌گوید چند تکه، چه ماند و چرا، و حالِ تب', /۳ تکه — ۱ از اول درست، ۰ پس از ساختِ دوباره درست، ۱ با واژهٔ بدخوانده پخش شد \(«ماه» ← ما — /.test(l) && /۱ شنیده نشد/.test(l) &&
     /۱ ردیفِ شما و ۱ ردیفِ خودکار در کار، ۱ خودکار نادیده/.test(l), l);
  const S = JSON.parse(P()[PK.TTS_LISTEN]); S.words.unshift({ w: 'دیروزی', h: 'x', k: 'تلفظ', r: 'residual', at: '2020-01-01 08:00' }); S.deferred = 2; S.gone = [{ w: 'پژوهش', at: 'x' }]; P()[PK.TTS_LISTEN] = J(S);
  ok('چ.۲ واژهٔ روزِ دیگر در خطِ امروز نیست؛ به‌تعویق‌افتاده‌ها و ردیف‌های کنارگذاشته هستند', st().line.indexOf('دیروزی') === -1 && /۲ تکهٔ خطادار به اجرای بعد رفت/.test(st().line) && /کنار رفته: «پژوهش»/.test(st().line), st().line);
  delete P()[PK.TTS_LISTEN]; ok('چ.۳ هنوز چیزی شنیده نشده ⇒ وضعیت همان «هیچ»، نه خطا', ttsListenStatus_() === null || /هنوز تکه‌ای شنیده نشده/.test(st().line || 'هنوز تکه‌ای شنیده نشده'));
}
back(); global._pronCache = null;

summary('۲۴.۰');
