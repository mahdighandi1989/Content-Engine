/* ══ آزمونِ ۲۱.۵ — شنونده‌ای که پاسخِ JSONِ ناتمام را «شنیده‌نشده» می‌شمرد ══
 * ۱۶ دسامبر `_STATUS.ttsListen.lastWhy` = «Unterminated string in JSON at position 4804»: مدل وسطِ رشته‌ای در `pros`
 * به سقفِ توکن خورد (MAX_TOKENS). `geminiShort_` فقط پاسخِ **خالی** را دوباره می‌پرسید، و `ttsListenCheck_` همان
 * JSONِ نیمه‌کاره را به JSON.parse می‌داد. این‌جا هر دو مسیرِ واقعی با پاسخ‌های ساختگیِ بریده اجرا می‌شوند. */
require('./lib/root.js');
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;
const keep = {}; const stub = (n, f) => { if (!(n in keep)) keep[n] = global[n]; global[n] = f; };

const cut = '{"errs":[{"word":"امتداد","heard":"ایمتداد","kind":"تلفظ","heardLat":"imtedad","rightLat":"emtedad"}],' +
            '"pros":{"q":"صاف — صبر کن، باید \\"کوتاه\\" بنویسم و';
const full = '{"errs":[],"pros":{"q":"بالا","mark":"نه","jump":"نه","mood":""}}';
const resp = (t, fr) => ({ candidates: [{ content: { parts: [{ text: t }] }, finishReason: fr }] });

// ۱) نجاتِ errs از پاسخِ بریده
const p1 = ttsListenParse_(cut);
ok('۱.۱ پاسخِ بریده null نیست', !!p1);
ok('۱.۲ errs نجات یافت با همان واژه', p1 && p1.errs.length === 1 && p1.errs[0].word === 'امتداد', JSON.stringify(p1));
ok('۱.۳ pros نیمه‌کاره ساخته نمی‌شود', p1 && !p1.pros);
ok('۱.۴ errsِ نیمه‌کاره پذیرفته نیست', ttsListenParse_('{"errs":[{"word":"الف","heard":"ب') === null);
ok('۱.۵ JSONِ سالم دست‌نخورده', JSON.stringify(ttsListenParse_(full)) === full);
ok('۱.۶ «]» درونِ رشته آرایه را نمی‌بندد', (ttsListenParse_('{"errs":[{"word":"a]b","heard":"x","kind":"اضافه"}],"pros":{"q":"x') || {}).errs[0].word === 'a]b');

// ۲) geminiShort_: پاسخِ JSONِ ناتمام با MAX_TOKENS یک بار با سقفِ بزرگ‌تر دوباره پرسیده می‌شود
let calls = [];
stub('textModel_', () => 'm');
stub('apiKey_', () => 'k');
stub('modelDrops_', () => ({ thinking: false }));
stub('geminiFetch_', (u, p) => { calls.push(p.generationConfig.maxOutputTokens); return calls.length === 1 ? resp(cut, 'MAX_TOKENS') : resp(full, 'STOP'); });
const j = geminiShort_([{ text: 'x' }], { min: 2048, think: 512, schema: { type: 'object' } });
ok('۲.۱ دو فراخوان', calls.length === 2, JSON.stringify(calls));
ok('۲.۲ سقفِ دوم بزرگ‌تر', calls[1] > calls[0], JSON.stringify(calls));
ok('۲.۳ پاسخِ کامل برگشت', extractText_(j) === full);

calls = [];
stub('geminiFetch_', (u, p) => { calls.push(1); return resp(full, 'STOP'); });
geminiShort_([{ text: 'x' }], { schema: { type: 'object' } });
ok('۲.۴ پاسخِ سالم دوباره پرسیده نمی‌شود', calls.length === 1);

calls = [];
stub('geminiFetch_', (u, p) => { calls.push(1); return resp('نیمه', 'MAX_TOKENS'); });
geminiShort_([{ text: 'x' }], {});
ok('۲.۵ بی طرح‌واره (متنِ آزاد) دوباره پرسیده نمی‌شود', calls.length === 1);

// ۳) مسیرِ کاملِ ttsListenCheck_ با پاسخی که حتی پس از تلاشِ دوم بریده است
stub('ttsWavOf_', () => 'wav');
stub('geminiFetch_', () => resp(cut, 'MAX_TOKENS'));
const r = ttsListenCheck_(Utilities.base64Encode ? Utilities.base64Encode([0, 0, 0, 0]) : 'AAAA', 'این امتداد است', '');
ok('۳.۱ تکه «شنیده» شمرده می‌شود (failed=false)', r && r.failed === false, JSON.stringify(r));
ok('۳.۲ خطای تلفظ گزارش می‌شود', r && r.errs.length === 1, JSON.stringify(r));

Object.keys(keep).forEach((n) => { global[n] = keep[n]; });
summary();
