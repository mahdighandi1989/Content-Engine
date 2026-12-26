/* ══ آزمونِ مدلِ صوتی (۸.۳۹) ══
 *
 * خواستهٔ صریح، ۴ اکتبر: «اگر این مدلِ گوینده دوباره آپدیت بشه به مدلی که
 * اخیراً نمونه‌کارش شنیدم و خوشم نیومد چی؟ … و اگر قفلش کنی و بعداً اکسپایر
 * بشه هم که یه افتضاحِ دیگه‌ست … باید ببینی این مدل‌ها چه ویژگی‌هایی دارن که
 * اگر خواست به‌روزرسانی بشه، روی مدلِ جدیدی بره که همین ویژگی‌ها رو داره.»
 *
 * مدل‌های ساختگیِ این مجموعه همان سه حالتِ واقعی‌اند، با عددهای سنجیده روی
 * فایل‌های ۴ اکتبر: سنجاق (مرجع)، جانشینِ هم‌خوان (۲٪ کندتر)، و 3.8-flash
 * (۱۵٪ تندتر و ~۲ نیم‌پرده بم‌تر) — که امتیازش از همه بالاتر است، پس بی
 * داوری همان انتخاب می‌شد.
 *
 * همهٔ سنجه‌ها از درِ تولید می‌روند: `ttsAuditionLater` (تریگرِ واقعی)،
 * `resolveModels_` و `ttsModel_` (که تولید از آن مدل می‌گیرد)،
 * `ttsModelGates_` (که `healthCheck` صدا می‌زند) — نه با ساختنِ دستیِ حالت.
 */
require('./lib/root.js');   // cwd را روی ریشهٔ ریپو می‌گذارد — پیش از هر require دیگر
const L = require('./lib/probe_r4_lib.js');
const { ok, summary } = L;

global.__PROPS[PK.API_KEY] = global.__PROPS[PK.API_KEY] || 'TEST-KEY';
const SR = 24000;
const PIN = String(CFG.TTS_MODEL_PIN);
const FIT = 'gemini-2.5-flash-preview-tts';
const BAD = 'gemini-3.8-flash-tts';

/* ── صوتِ ساختگی با تندی و زیروبمِ معلوم ── */
function synth(chunks, voicedEach, f0, gap) {
  const out = [];
  const push = (y) => { const v = Math.round(y) & 0xffff; out.push(v & 255, (v >> 8) & 255); };
  for (let c = 0; c < chunks; c++) {
    const n = Math.round(voicedEach * SR);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      push(9000 * Math.sin(2 * Math.PI * f0 * t) + 4500 * Math.sin(4 * Math.PI * f0 * t) +
           2000 * Math.sin(6 * Math.PI * f0 * t));
    }
    if (c < chunks - 1) for (let i = 0; i < Math.round(gap * SR); i++) push(0);
  }
  return out.map((b) => (b > 127 ? b - 256 : b));
}
const le32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
const asWav = (pcm) => {
  const str = (t) => Array.from(Buffer.from(t, 'latin1'));
  const fmt = str('fmt ').concat(le32(16), [1, 0, 1, 0], le32(SR), le32(SR * 2), [2, 0, 16, 0]);
  const c2 = str('C2PA').concat(le32(6014), new Array(6014).fill(65));
  const body = str('WAVE').concat(fmt, str('data'), le32(pcm.length), pcm.map((b) => b & 255), c2);
  return str('RIFF').concat(le32(body.length), body);
};

/* هر مدل چه می‌خوانَد — همان سه حالتِ واقعی */
const VOICE = {};
VOICE[PIN] = () => synth(8, 1.50, 120, 0.4);
VOICE[FIT] = () => synth(8, 1.53, 121, 0.4);       // ۲٪ کندتر — هم‌خوان
VOICE[BAD] = () => synth(8, 1.30, 105, 0.3);       // ۱۵٪ تندتر و ۲٫۳ نیم‌پرده بم‌تر (۲۳.۷: زیرِ مرزِ میانه‌ها، پس فقط تندی‌اش)
let LISTED = [PIN, FIT, BAD];
const bodies = [];
const realFetch = global.geminiFetch_;
global.geminiFetch_ = function (url, body) {
  const m = /models\/([^:]+):generateContent/.exec(url);
  if (!m) throw new Error('HTTP 404 — not found');
  const model = m[1];
  /* مثلِ گوگل: مدلی که در حساب نیست ۴۰۴ می‌دهد */
  if (LISTED.indexOf(model) === -1) throw new Error('HTTP 404 — models/' + model + ' is not found');
  bodies.push({ model, body });
  const pcm = VOICE[model] ? VOICE[model]() : synth(4, 1, 140, 0.4);
  // 3.8 مثلِ واقعیت بستهٔ WAV با C2PA می‌دهد (۸.۳۸)؛ بقیه PCMِ خام
  const data = (model === BAD) ? Buffer.from(asWav(pcm).map((b) => b & 255)).toString('base64')
                               : Buffer.from(pcm.map((b) => b & 255)).toString('base64');
  return { candidates: [{ content: { parts: [{ inlineData: {
    mimeType: model === BAD ? 'audio/wav' : 'audio/L16;codec=pcm;rate=24000', data } }] } }] };
};
const textModels = ['gemini-2.5-flash'];
global.listModels_ = function () {
  return LISTED.concat(textModels).map((id) => ({ name: 'models/' + id,
    supportedGenerationMethods: ['generateContent'] }));
};
let tgSent = [];
global.tgSend_ = function (t) { tgSent.push(String(t)); return true; };
let findings = [];
const realFind = global.logSelfFinding_;
global.logSelfFinding_ = function (hub, f) { findings.push(f); };
const reset = () => {
  for (const k of [PK.TTS_PROFILE, PK.TTS_AUDITS, PK.TTS_AUDIT_ARM, PK.TTS_PIN_TOLD, PK.MODELS,
                   PK.TTS_CUE_BAD, PK.TTS_CUE_OFF]) delete global.__PROPS[k];
  findings = []; tgSent = []; bodies.length = 0;
};
const ageAudit = (model, days) => {
  const au = JSON.parse(global.__PROPS[PK.TTS_AUDITS] || '{}');
  const d = new Date(Date.now() - days * 86400000);
  const pad = (n) => (n < 10 ? '0' : '') + n;
  au[model].at = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' 09:00';
  global.__PROPS[PK.TTS_AUDITS] = JSON.stringify(au);
};

/* ═══ ۱) سه عدد از خودِ صوت ═══ */
{
  const letters = 600;
  const p = ttsPcmProfile_(synth(8, 1.5, 120, 0.4), SR, letters);
  ok('۱.۱ گفتارِ واقعی بی سکوت‌ها شمرده می‌شود (۸ × ۱٫۵ = ۱۲ ثانیه)',
     Math.abs(p.voiced - 12) < 0.1, JSON.stringify(p));
  ok('۱.۲ تندی = حرف بر ثانیهٔ گفتار، نه بر کلِ زمان', Math.abs(p.rate - letters / p.voiced) < 0.05 &&
     p.secs > p.voiced + 2, 'rate ' + p.rate + ' · secs ' + p.secs);
  ok('۱.۳ زیروبمِ میانه همان ۱۲۰ هرتز است (نه یک اکتاو پایین‌تر)', Math.abs(p.f0 - 120) < 3, String(p.f0));
  ok('۱.۴ هفت مکثِ ۰٫۴ ثانیه‌ای شمرده می‌شود', Math.abs(p.ppm - 7 / p.secs * 60) < 0.2,
     'ppm ' + p.ppm);
  const q = ttsPcmProfile_(synth(6, 1.0, 95, 0.4), SR, letters);
  ok('۱.۵ زیروبمِ دیگر هم درست (۹۵ هرتز)', Math.abs(q.f0 - 95) < 3, String(q.f0));
  /* ══ صدای خِرخِری: چرخه‌های یکی‌درمیان با دامنهٔ متفاوت ══
     در صدایی مثلِ رضوی، دوره‌ی دوبرابر گاهی همبستگیِ **بیشتری** از دوره‌ی
     درست دارد؛ بیشینهٔ خام آن‌وقت یک اکتاو پایین‌تر را برمی‌دارد (۶۵ به‌جای
     ۱۳۰). سدِ «نخستین قله‌ای که به ۹۰٪ِ بیشینه می‌رسد» برای همین است، و با
     سیگنالِ تمیزِ ۱.۳ هیچ‌وقت سنجیده نمی‌شد — شکستنش سبز ماند. */
  const creak = (() => {
    const out = [], f0 = 130, n = Math.round(1.2 * SR), per = SR / f0;
    for (let i = 0; i < n; i++) {
      const cyc = Math.floor(i / per), amp = (cyc % 2) ? 0.55 : 1.0;
      const t = i / SR, y = amp * (9000 * Math.sin(2 * Math.PI * f0 * t) + 4500 * Math.sin(4 * Math.PI * f0 * t));
      const v = Math.round(y) & 0xffff; out.push(v & 255, (v >> 8) & 255);
    }
    return out.map((b) => (b > 127 ? b - 256 : b));
  })();
  const cr = ttsPcmProfile_(creak, SR, letters);
  ok('۱.۷ صدای خِرخِری یک اکتاو پایین‌تر خوانده نمی‌شود (۱۳۰، نه ۶۵)', Math.abs(cr.f0 - 130) < 4, String(cr.f0));
  const z = ttsPcmProfile_(new Array(2000).fill(0), SR, letters);
  ok('۱.۶ صوتِ خالی تندیِ صفر می‌دهد، نه بی‌نهایت', z.rate === 0, JSON.stringify(z));
}

/* ═══ ۲) داوری ═══ */
{
  const p = { rate: 10, f0: 120 };
  ok('۲.۱ ۱۲٪ تندتر ⇒ ناهم‌خوان، با علتِ نام‌دار',
     ttsFitOf_({ rate: 11.2, f0: 120 }, p).fit === false && /تندتر/.test(ttsFitOf_({ rate: 11.2, f0: 120 }, p).why));
  ok('۲.۲ ۳٪ تندتر ⇒ هم‌خوان', ttsFitOf_({ rate: 10.3, f0: 121 }, p).fit === true);
  ok('۲.۳ ۴ نیم‌پرده بم‌تر ⇒ ناهم‌خوان، با علتِ نام‌دار', ttsFitOf_({ rate: 10, f0: 95 }, p).fit === false &&
     /۴ نیم‌پرده بم‌تر/.test(ttsFitOf_({ rate: 10, f0: 95 }, p).why), ttsFitOf_({ rate: 10, f0: 95 }, p).why);
  ok('۲.۳-ب ۲ نیم‌پرده درونِ پراکندگیِ خودِ مدل است (۲۳.۷)، نه ناهم‌خوانی', ttsFitOf_({ rate: 10, f0: 107 }, p).fit === true);
  ok('۲.۴ بی مرجع «نمی‌دانیم» است، نه «ناهم‌خوان»', ttsFitOf_({ rate: 13, f0: 100 }, null).fit === null);
}

/* مرجع چند شب ساخته می‌شود (۲۳.۷): هر شب یک اجرا از همان درِ تولید تا کامل شود. */
const NIGHTS = Math.ceil(CFG.TTS_BASE_TAKES / CFG.TTS_AUDIT_TAKES);
const profNow = () => JSON.parse(global.__PROPS[PK.TTS_PROFILE] || 'null');
const fillBase = () => { let n = 0; while (!ttsBaseFull_(profNow()) && n < 20) { ttsAuditionLater(); n++; } return n; };

/* ═══ ۳) آزمون از درِ خودِ تریگر ═══ */
reset();
{
  const modeBefore = global.__PROPS[PK.TTS_MODE];
  const note = ttsAuditionLater();
  const prof = JSON.parse(global.__PROPS[PK.TTS_PROFILE] || 'null');
  const au = JSON.parse(global.__PROPS[PK.TTS_AUDITS] || '{}');
  ok('۳.۱ مرجع از خودِ سنجاق گرفته شد', prof && prof.model === PIN && prof.rate > 0,
     JSON.stringify(prof) + ' · ' + note);
  ok('۳.۲ هر سه مدل آزموده شدند', [PIN, FIT, BAD].every((m) => au[m] && au[m].rate > 0),
     Object.keys(au).join('، '));
  ok('۳.۳ صوتِ 3.8 (بستهٔ WAV با C2PA) باز شد و تندی‌اش ۱۵٪ بالاتر است',
     au[BAD] && Math.abs((au[BAD].rate - prof.rate) / prof.rate * 100 - 15.4) < 2,
     au[BAD] ? String(au[BAD].rate) : '—');
  const bodyTexts = bodies.map((b) => JSON.stringify(b.body));
  ok('۳.۴ هر مدل دو بار خوانده شد، بی دستورِ لحن و با متنِ ثابت (هیچ پیشوند و فیلدی)',
     bodies.length === 3 * CFG.TTS_AUDIT_TAKES && bodies.every((b) => !b.body.systemInstruction && !b.body.instructions) &&
     bodyTexts.every((t) => t.indexOf(CFG.TTS_AUDITION_TEXT.slice(0, 40)) !== -1),
     bodies.length + ' درخواست');
  ok('۳.۵ قالبِ ترجیحیِ تولید دست نخورد', global.__PROPS[PK.TTS_MODE] === modeBefore,
     String(global.__PROPS[PK.TTS_MODE]));
  ok('۳.۶ هر آزمون نمونهٔ شنیدنی دارد', [PIN, FIT, BAD].every((m) => au[m] && au[m].clip),
     [PIN, FIT, BAD].map((m) => au[m] && au[m].clip ? '✓' : '✗').join(''));

  const half = ttsModelStatus_();
  ok('۳.۶-ب پس از شبِ اول مرجع «در حالِ ساخت» است و همین گفته می‌شود — نه «مرجع»، نه «دگرگون»',
     half.base.n === CFG.TTS_AUDIT_TAKES && half.base.of === CFG.TTS_BASE_TAKES && half.base.full === false && half.ok &&
     /مرجع در حالِ ساخت/.test(half.line) && !/دگرگون/.test(half.line), half.line);
  const more = fillBase();
  ok('۳.۶-ج مرجع در پنج شب کامل شد، و جانشین‌ها در آن شب‌ها دوباره آزموده نشدند',
     more === NIGHTS - 1 && profNow().takes.length === CFG.TTS_BASE_TAKES &&
     bodies.filter((b) => b.model === PIN).length === CFG.TTS_BASE_TAKES &&
     bodies.filter((b) => b.model !== PIN).length === 2 * CFG.TTS_AUDIT_TAKES, more + ' شبِ دیگر · ' + bodies.length + ' درخواست');

  const st = ttsModelStatus_();
  ok('۳.۷ سطرِ روزانه: سنجاق، مرجع، جانشینِ هم‌خوان، و ناهم‌خوان به نام',
     st.ok && st.fitAlt[0] && st.fitAlt[0].model === FIT && st.unfit.some((u) => u.model === BAD) &&
     st.line.indexOf(FIT) !== -1 && st.line.indexOf(BAD) !== -1 && /تندتر/.test(st.line), st.line);
  ok('۳.۸ با سنجاقِ زنده، مدلِ تولید همان سنجاق است', ttsModel_() === PIN, ttsModel_());
}

/* ═══ ۴) سنجاق رفت: جانشین با گوش، نه با امتیاز ═══ */
{
  LISTED = [FIT, BAD];
  /* شاهدِ اینکه داوری کار را کرد: بی مرجع، همان امتیاز 3.8 را برمی‌داشت */
  const keepProf = global.__PROPS[PK.TTS_PROFILE];
  delete global.__PROPS[PK.TTS_PROFILE];
  const blind = resolveModels_(true).tts;
  global.__PROPS[PK.TTS_PROFILE] = keepProf;
  ok('۴.۰ (پایه) بی داوری، مدلِ پرامتیاز 3.8 انتخاب می‌شد', blind === BAD, blind);

  const m = resolveModels_(true);
  ok('۴.۱ سنجاق که رفت، جانشینِ هم‌خوان نشست نه پرامتیاز', m.tts === FIT && m.ttsVet === 'هم‌خوان',
     m.tts + ' · ' + m.ttsVet);
  ok('۴.۲ و مدلِ تولید همان جانشین است', ttsModel_() === FIT, ttsModel_());
  const st = ttsModelStatus_();
  ok('۴.۳ وضعیت: «سنجاق رفته»، جانشین هم‌خوان، و پیوندِ نمونه در سطر',
     st.pinMissing && st.liveFit === true && st.ok && /⚠/.test(st.line) && /نمونه: /.test(st.line),
     st.line);
  ttsModelGates_(null, st);
  ttsModelGates_(null, ttsModelStatus_());
  const f = findings.filter((x) => x.key === 'tts-pin-missing');
  ok('۴.۴ یافتهٔ «tts-pin-missing» با مسئولِ کد', f.length >= 1 && f[0].owner === 'کد' &&
     f[0].priority === 'متوسط', JSON.stringify(f[0] || null).slice(0, 120));
  ok('۴.۵ تلگرام فقط یک بار برای همین جابه‌جایی', tgSent.length === 1, tgSent.length + ' پیام');
  const vm = selfVerifyMap_()['tts-pin-missing'];
  ok('۴.۶ سنجندهٔ یافته همان وضعیت را می‌بیند', vm && vm.still({ ttsModel: st }) === true &&
     vm.still({ ttsModel: { pinMissing: false } }) === false && vm.still({}) === null);
}

/* ═══ ۴-ب) آزمون خودش رفتنِ سنجاق را می‌فهمد ═══
   کشِ هفت‌روزه هنوز می‌گوید سنجاق هست؛ گوگل ۴۰۴ می‌دهد. بی این، نخستین خبرش
   خطای صداسازیِ قسمتِ فردا بود. */
{
  LISTED = [FIT, BAD];
  global.__PROPS[PK.MODELS] = JSON.stringify({ text: 'gemini-2.5-flash', tts: PIN, at: Date.now(),
    textAll: ['gemini-2.5-flash'], ttsAll: [PIN, FIT, BAD], ttsAvail: [PIN, FIT, BAD], pinned: PIN });
  ageAudit(PIN, 10);
  ttsAuditionLater();
  const c = JSON.parse(global.__PROPS[PK.MODELS]);
  ok('۴.۷ آزمونِ سنجاقِ رفته جانشین را همان لحظه می‌نشانَد', c.tts === FIT && c.pinMissing === PIN &&
     ttsModel_() === FIT, c.tts + ' · ' + c.pinMissing);
}

/* ═══ ۵) سنجاق رفت و فقط ناهم‌خوان ماند ═══ */
{
  LISTED = [BAD];
  findings = []; tgSent = [];
  const m = resolveModels_(true);
  ok('۵.۱ بی هیچ جانشینِ هم‌خوان، باز هم یکی هست (بی مدلِ صوتی هیچ قسمتی ساخته نمی‌شود)',
     m.tts === BAD && m.ttsVet === 'ناهم‌خوان', m.tts + ' · ' + m.ttsVet);
  const st = ttsModelStatus_();
  ok('۵.۲ و این ایراد است، نه یادداشت', st.ok === false && /ناهم‌خوان/.test(st.line), st.line);
  ttsModelGates_(null, st);
  const f = findings.filter((x) => x.key === 'tts-pin-missing');
  ok('۵.۳ یافته «جدی» است', f.length === 1 && f[0].priority === 'جدی', JSON.stringify(f[0] || null).slice(0, 80));
  ok('۵.۴ و جابه‌جاییِ تازه یک خبرِ تازه دارد', tgSent.length === 1, tgSent.length + ' پیام');
}

/* ═══ ۶) دگرگونیِ خودِ سنجاق: گفته می‌شود، خودکار عوض نمی‌شود ═══
   از ۲۳.۷ داوری از میانهٔ شش برداشتِ آخر است: شبِ اولِ دگرگونی هنوز دو برداشت از شش است (فقط «شبِ مشکوک»)، شبِ دوم
   میانه می‌رود (۱)، شبِ سوم دومِ پیاپی است ⇒ هشدار. یک شبِ بد هرگز به هشدار نمی‌رسد. */
{
  LISTED = [PIN, FIT, BAD];
  resolveModels_(true);
  findings = [];
  const prof0 = profNow();
  const night = (days) => { ageAudit(PIN, days); ttsAuditionLater(); return profNow(); };
  /* یک شبِ بدِ تنها */
  VOICE[PIN] = () => synth(8, 1.28, 120, 0.4);       // همان مدل، حالا ۱۷٪ تندتر
  const p1 = night(10);
  const s1 = ttsModelStatus_();
  ok('۶.۱ یک شبِ دور هنوز دگرگونی نیست (یک شبِ بد، شبِ بد می‌مانَد) — ولی فردا دوباره سنجیده می‌شود',
     p1.drift === 0 && /تندتر/.test(p1.odd) && s1.ok === true && /فردا دوباره سنجیده می‌شود/.test(s1.line) && !/دگرگون/.test(s1.line),
     'drift ' + p1.drift + ' · ' + s1.line);
  ageAudit(PIN, 1);
  ok('۶.۱-ب … و همان فردا نوبت دارد، نه شش روزِ بعد', ttsAuditDue_() === true);
  VOICE[PIN] = () => synth(8, 1.50, 120, 0.4);
  const p1b = night(1);
  ok('۶.۱-ج شبِ بعدش که خوب بود، شک می‌رود و نوبت به شش روز برمی‌گردد', p1b.drift === 0 && p1b.odd === '' &&
     (ageAudit(PIN, 1), ttsAuditDue_() === false) && (ageAudit(PIN, 7), ttsAuditDue_() === true), JSON.stringify([p1b.drift, p1b.odd]));

  /* دگرگونیِ واقعی: شب‌به‌شب می‌مانَد */
  night(7); night(7);
  VOICE[PIN] = () => synth(8, 1.28, 120, 0.4);
  const d1 = night(7), d2 = night(1);
  ok('۶.۲ شبِ دوم میانه هم رفته: هنوز یکی از دو', d1.drift === 0 && d2.drift === 1 && ttsModelStatus_().ok === true,
     d1.drift + ' ⇒ ' + d2.drift);
  const p2 = night(1);
  const st = ttsModelStatus_();
  ok('۶.۲-ب دو میانهٔ پیاپی ⇒ ایراد با علتِ نام‌دار', p2.drift === 2 && st.ok === false &&
     /دگرگون شده\*\*: میانهٔ آزمون‌های اخیر [۰-۹٫]+٪ تندتر از مرجع/.test(st.line), st.line);
  ok('۶.۳ مرجع بی‌صدا تازه نشد — همان عددِ پسندیده ماند', p2.rate === prof0.rate && p2.at === prof0.at && p2.takes.length === CFG.TTS_BASE_TAKES,
     prof0.rate + ' ⇒ ' + p2.rate);
  ok('۶.۴ و مدلِ تولید عوض نشد: تصمیمِ گوشِ اوست', ttsModel_() === PIN, ttsModel_());
  ttsModelGates_(null, st);
  /* ۱۳.۷: صاحبش «کاربر» است — پرسشی برای گوشِ او بود که هشت بار در صفِ کد ماند و هیچ نسخه‌ای نمی‌توانست ببندَدش */
  ok('۶.۵ یافتهٔ «tts-pin-drift»', findings.some((x) => x.key === 'tts-pin-drift' && x.owner === 'کاربر' && x.instruction === ''),
     findings.map((x) => x.key).join('، '));
  const vd = selfVerifyMap_()['tts-pin-drift'];
  ok('۶.۶ سنجنده‌اش', vd && vd.still({ ttsModel: st }) === true &&
     vd.still({ ttsModel: { drift: 0 } }) === false);
  VOICE[PIN] = () => synth(8, 1.50, 120, 0.4);
  let back = 0;
  ageAudit(PIN, 1);
  const calm = ttsAuditDue_();                       // هشدار که داده شد، پرسش پیشِ اوست؛ آزمونِ هرشب لازم نیست
  do { night(7); back++; } while (profNow().drift && back < 5);
  ok('۶.۷ برگشتنِ مدل به حالتِ خودش زنجیره را می‌بُرد (دو آزمونِ عادی)',
     calm === false && profNow().drift === 0 && back === 2 && ttsModelStatus_().ok === true, back + ' آزمون');

  /* درِ آگاهانهٔ گرفتنِ دوبارهٔ مرجع */
  const keepVer = CFG.TTS_PROFILE_VER;
  CFG.TTS_PROFILE_VER = Number(keepVer) + 1;
  const sOld = ttsModelStatus_();
  ok('۶.۷-ب مرجعِ نسخهٔ پیشین هیچ داوری‌ای نمی‌کند: نه «دگرگون»، نه «جانشینِ آماده»', sOld.ok && sOld.drift === 0 &&
     !sOld.fitAlt.length && !sOld.unfit.length && /مرجعِ تازه از همین شب‌ها گرفته می‌شود/.test(sOld.line) && ttsAuditDue_() === true, sOld.line);
  VOICE[PIN] = () => synth(8, 1.40, 120, 0.4);
  fillBase();
  const p3 = profNow();
  ok('۶.۸ بالا بردنِ TTS_PROFILE_VER مرجع را از نو از سنجاق می‌گیرد',
     p3.ver === CFG.TTS_PROFILE_VER && p3.rate > prof0.rate && p3.takes.length === CFG.TTS_BASE_TAKES, prof0.rate + ' ⇒ ' + p3.rate);
  CFG.TTS_PROFILE_VER = keepVer;
  VOICE[PIN] = () => synth(8, 1.50, 120, 0.4);
}

/* ═══ ۶-ب) هشدارِ ده‌هفته‌ای که از یک برداشت آمد (۲۳.۷) ═══
   عددها همه واقعی‌اند: مرجعِ ۵ اکتبر (یک برداشت) و نُه برداشتِ ۲۴ نوامبر تا ۲۵ دسامبر که از خودِ فایل‌های آزمون با همین
   `ttsPcmProfile_` سنجیده شدند. زیروبمِ گویندهٔ درس‌نامه در همان مدت عوض نشده بود (۴۱ درس، میانه ۱۴۰ هرتز). */
reset();
{
  LISTED = [PIN, FIT];
  resolveModels_(true);
  const REAL = [[9.58, 125], [10.18, 102.6], [10.63, 117.6], [9.98, 106.7], [9.65, 127], [10.38, 119.4], [9.29, 121.2], [9.84, 131.1], [10.13, 121.2]];
  const CAND = [[9.57, 93], [9.72, 92]];             // 2.5-flash-preview: ۴٫۷ نیم‌پرده بم‌تر از صدای امروز
  const keepP = global.ttsPcmProfile_, q = {};
  let seq = [], ci = 0;
  q.pin = () => seq.shift(); q.fit = () => CAND[ci++ % 2];
  let who = PIN;
  const keepA = global.ttsAuditionPcm_;
  global.ttsAuditionPcm_ = (m) => { who = m; return { b64: 'AAAA', bytes: [0, 0] }; };
  global.ttsPcmProfile_ = () => { const v = who === PIN ? q.pin() : q.fit(); return { rate: v[0], f0: v[1], pauseShare: 0.1, ppm: 20, secs: 60, voiced: 50 }; };

  /* همان چیزی که امروز در حافظهٔ موتور است: مرجعِ تک‌برداشت، دو بار «دگرگون»، جانشینِ «آماده» */
  global.__PROPS[PK.TTS_PROFILE] = JSON.stringify({ model: PIN, ver: 1, at: '2026-10-05 02:36', rate: 9.79, f0: 100, drift: 3, driftWhy: '۳٫۳ نیم‌پرده زیرتر' });
  global.__PROPS[PK.TTS_AUDITS] = JSON.stringify({ [PIN]: { at: '2026-12-25 02:35', rate: 10.13, f0: 121.2 }, [FIT]: { at: '2026-12-05 02:35', rate: 9.72, f0: 92 } });
  const s0 = ttsModelStatus_();
  ok('۶-ب.۱ همان لحظهٔ نصب: مرجعِ کهنه نه هشدار می‌دهد نه جانشینی را «آماده» می‌نامد', s0.ok === true && s0.drift === 0 && !s0.fitAlt.length &&
     !/دگرگون شده/.test(s0.line) && !/جانشینِ آماده/.test(s0.line), s0.line);
  const vq = selfVerifyOne_('tts-pin-drift', { ttsModel: s0 });
  ok('۶-ب.۲ پرسشِ «تصمیمِ شما» همان روز پس گرفته می‌شود، با علتِ راست (مرجعِ تازه هنوز ساخته نشده)', vq.still === false && /تک‌برداشت/.test(vq.withdraw), vq.withdraw);

  /* پنج شب مرجع از همان نُه برداشتِ واقعی (دهمی، میانهٔ همان‌ها)؛ شبِ آخر عمداً بم‌ترین‌هاست، تا «میانهٔ همه» با «شبِ آخر» یکی نباشد */
  seq = [[9.98, 121.2]].concat(REAL.slice(4), REAL.slice(0, 4));
  const nn = fillBase();
  const pr = profNow();
  ok('۶-ب.۳ مرجع از برداشت‌های واقعی ۱۲۱ هرتز است، نه ۱۰۰ — نیم‌پرده‌ای دور از فایل‌هایی که پسندید', nn === NIGHTS && Math.abs(pr.f0 - 121.2) < 0.2 && Math.abs(pr.rate - 9.98) < 0.1 &&
     Math.abs(ttsModelStatus_().base.dLiked) <= 0.5, JSON.stringify([pr.f0, pr.rate, ttsModelStatus_().base.dLiked]));
  const s1 = ttsModelStatus_();
  ok('۶-ب.۴ 2.5-flash-preview جانشینِ آماده نیست: ۴٫۷ نیم‌پرده بم‌تر می‌خوانَد', !s1.fitAlt.length && s1.unfit[0] && s1.unfit[0].model === FIT &&
     /بم‌تر/.test(s1.unfit[0].why) && /هیچ جانشینِ هم‌خوانی\*\* نیست/.test(s1.line) && s1.line.indexOf('نزدیک‌ترین («' + FIT) !== -1, s1.line);
  /* نزدیک‌ترین واقعاً نزدیک‌ترین است، نه نخستینِ فهرست (3.8-flash: ۱۶٪ تندتر، عددِ واقعیِ دسامبر) */
  const keepA0 = global.__PROPS[PK.TTS_AUDITS];
  global.__PROPS[PK.TTS_AUDITS] = JSON.stringify(Object.assign({ [BAD]: { at: '2026-12-05 02:35', rate: 11.57, f0: 101.3 } }, JSON.parse(keepA0)));
  LISTED = [PIN, FIT, BAD]; resolveModels_(true);
  const s1b = ttsModelStatus_();
  ok('۶-ب.۴-ب از دو ناهم‌خوان، نزدیک‌تر اول و به‌نام گفته می‌شود', s1b.unfit.length === 2 && s1b.unfit[0].model === FIT &&
     s1b.line.indexOf('نزدیک‌ترین («' + FIT) !== -1, s1b.unfit.map((u) => u.model + ' ' + u.why).join(' | '));
  LISTED = [PIN, FIT]; resolveModels_(true);
  global.__PROPS[PK.TTS_AUDITS] = keepA0;
  const vq2 = selfVerifyOne_('tts-pin-drift', { ttsModel: s1 });
  ok('۶-ب.۵ با مرجعِ کامل، علتِ پس‌گرفتن «همان‌طور می‌خوانَد که پسندیدید» است', vq2.still === false && /همان‌طور می‌خوانَد که پسندیدید/.test(vq2.withdraw), vq2.withdraw);

  /* همان نُه برداشت، به هر ترتیبِ چرخشی، دیگر هیچ‌وقت هشدار نمی‌سازند */
  let worst = 0;
  const keepProf = global.__PROPS[PK.TTS_PROFILE], keepAu = global.__PROPS[PK.TTS_AUDITS];
  for (let sft = 0; sft < REAL.length; sft++) {
    global.__PROPS[PK.TTS_PROFILE] = keepProf; global.__PROPS[PK.TTS_AUDITS] = keepAu;
    seq = []; for (let z = 0; z < 24; z++) seq.push(REAL[(z + sft) % REAL.length]);
    for (let k = 0; k < 12; k++) { ageAudit(PIN, 7); ttsAuditionLater(); worst = Math.max(worst, ttsModelStatus_().drift); }
  }
  ok('۶-ب.۶ دوازده آزمون با برداشت‌های واقعی، از نُه نقطهٔ آغاز: هیچ «دگرگون شد»ی', worst < CFG.TTS_DRIFT_RUNS, 'بیشترین ' + worst);
  global.__PROPS[PK.TTS_PROFILE] = keepProf; global.__PROPS[PK.TTS_AUDITS] = keepAu;

  /* و صدایی که واقعاً عوض شود پنهان نمی‌ماند، حتی اگر همان وقت مرجع گرفته شود */
  seq = []; for (let z = 0; z < 8; z++) seq.push([9.98, 121.2 * Math.pow(2, 4.7 / 12)]);
  let n7 = 0; do { ageAudit(PIN, n7 ? 1 : 7); ttsAuditionLater(); n7++; } while (ttsModelStatus_().drift < 2 && n7 < 4);
  ok('۶-ب.۷ دگرگونیِ واقعی (۴٫۷ نیم‌پرده) در سه آزمونِ شب‌به‌شب هشدار می‌شود', n7 === 3 && /زیرتر/.test(ttsModelStatus_().line), n7 + ' آزمون');
  delete global.__PROPS[PK.TTS_PROFILE]; delete global.__PROPS[PK.TTS_AUDITS];
  seq = []; for (let z = 0; z < 10; z++) seq.push([9.98, 124 * Math.pow(2, 4 / 12)]);
  fillBase();
  const s2 = ttsModelStatus_();
  ok('۶-ب.۸ مرجعی که از صدای عوض‌شده گرفته شود خودش ایراد است: از فایل‌هایی که پسندید دور است', s2.ok === false && s2.drift >= 2 &&
     /دگرگون شده\*\*: ۴ نیم‌پرده زیرتر از فایل‌هایی که خودتان پسندیدید/.test(s2.line), s2.line);

  /* اجرایی که وسطِ کار بمیرد برداشت‌های همان شب را نمی‌برد */
  delete global.__PROPS[PK.TTS_PROFILE]; delete global.__PROPS[PK.TTS_AUDITS];
  seq = [[10, 121], [10, 122]];
  const keepR = global.resolveModels_;
  global.ttsAuditionPcm_ = (m) => { if (m !== PIN) throw { killed: true, get message() { throw new Error('اجرا کشته شد'); } }; who = m; return { b64: 'AAAA', bytes: [0, 0] }; };
  try { ttsAuditionRun_({}); } catch (eK) {}
  ok('۶-ب.۹ برداشت‌های سنجاق پیش از رفتن سراغِ مدلِ بعدی ذخیره شده‌اند', profNow() && profNow().takes.length === 2, JSON.stringify(profNow()));
  global.resolveModels_ = keepR;
  global.ttsAuditionPcm_ = keepA; global.ttsPcmProfile_ = keepP;
  LISTED = [PIN, FIT, BAD];
}

/* ═══ ۷) زمان‌بندی: یک بار در روز، و فقط وقتی لازم است ═══ */
reset();
{
  global.__TRIGGERS.length = 0;
  ok('۷.۱ کشِ پیش از ۸.۳۹ (بی ttsAvail) ⇒ آزمون لازم است', ttsAuditDue_() === true);
  const a1 = ttsAuditArm_();
  const a2 = ttsAuditArm_();
  const n = global.__TRIGGERS.filter((t) => t.getHandlerFunction() === 'ttsAuditionLater').length;
  ok('۷.۲ یک تریگرِ یک‌باره، و بارِ دوم در همان روز هیچ', a1 === true && a2 === false && n === 1,
     a1 + ' / ' + a2 + ' · ' + n);
  ttsAuditionLater();
  ok('۷.۳ مرجع که هنوز کامل نیست، فردا هم نوبت دارد', ttsAuditDue_() === true);
  fillBase();
  ok('۷.۳-ب پس از مرجعِ کامل، فردا کاری نیست', ttsAuditDue_() === false);
  ok('۷.۴ تریگرِ یک‌باره خودش را پاک کرد',
     !global.__TRIGGERS.some((t) => t.getHandlerFunction() === 'ttsAuditionLater'));
}

/* ═══ ۸) وضعیت بی شبکه ═══ */
{
  let calls = 0;
  const f0 = global.geminiFetch_, u0 = global.UrlFetchApp.fetch;
  global.geminiFetch_ = function () { calls++; return f0.apply(null, arguments); };
  global.UrlFetchApp.fetch = function () { calls++; return u0.apply(global.UrlFetchApp, arguments); };
  try { ttsModelStatus_(); ttsAuditDue_(); }
  finally { global.geminiFetch_ = f0; global.UrlFetchApp.fetch = u0; }
  ok('۸.۱ سطرِ وضعیت و وارسیِ «لازم است؟» هیچ فراخوانِ شبکه ندارند (۷٫۶۳)', calls === 0, calls + ' فراخوان');
}

/* ═══ ۹) درِ ۱۰ صبح ═══ */
{
  const src = require('fs').readFileSync('src/08_Health.gs', 'utf8');
  const i = src.indexOf('function healthCheck()');
  let d = 0, j = src.indexOf('{', i), e = j;
  for (; e < src.length; e++) { if (src[e] === '{') d++; else if (src[e] === '}' && --d === 0) break; }
  const body = src.slice(i, e);
  ok('۹.۱ healthCheck سطر را می‌گوید، یافته را می‌سازد و آزمون را زمان‌بندی می‌کند',
     /ttsModelStatus_\(\)/.test(body) && /ttsModelGates_\(hub, tmS\)/.test(body) && /ttsAuditArm_\(\)/.test(body));
  const night = require('fs').readFileSync('src/21_SelfUpdate.gs', 'utf8');
  const k = night.indexOf('function selfUpdateDaily()');
  ok('۹.۲ و کارِ شبانه درِ دوم است', night.indexOf('ttsAuditArm_()', k) > k);
}

/* ═══ ۱۰) «چرا veo مثلِ بقیهٔ مدل‌ها خودکار به‌روز نشد؟» (۱۰.۸) ═══ */
{
  reset();
  const keepL = global.listModels_;
  const live = (ids) => { global.listModels_ = () => ids.map((x) => ({ name: 'models/' + x.id, supportedGenerationMethods: x.m })); };
  /* فهرستِ واقعیِ پس از ۲۲ اکتبر: lite رفته، fast و کامل مانده‌اند. */
  live([{ id: 'gemini-2.5-flash', m: ['generateContent'] }, { id: PIN, m: ['generateContent'] }, { id: CFG.FALLBACK_TTS_MODEL, m: ['generateContent'] },
        { id: 'veo-3.1-fast-generate-preview', m: ['predictLongRunning'] }, { id: 'veo-3.1-generate-preview', m: ['predictLongRunning'] },
        { id: 'gemini-embedding-001', m: ['embedContent'] }, { id: 'gemini-3.1-flash-lite-image', m: ['generateContent'] }]);
  const r = resolveModels_(true);
  ok('۱۰.۱ فهرستِ زنده همهٔ مدل‌ها را نگه می‌دارد، veo هم — نه فقط متن و صوت', r.all.indexOf('veo-3.1-fast-generate-preview') !== -1 &&
     r.veo.length === 2 && r.all.indexOf('gemini-embedding-001') !== -1, JSON.stringify({ all: r.all, veo: r.veo }));
  const keepCM = CFG.LV_CLIP_MODEL;
  CFG.LV_CLIP_MODEL = 'veo-3.1-lite-generate-preview';
  const cm = lvClipModel_();
  ok('۱۰.۲ مدلِ کلیپی که رفته ⇒ ارزان‌ترین veoِ زنده (fast، نه کامل)، با علت', cm.id === 'veo-3.1-fast-generate-preview' && /دیگر در فهرستِ گوگل نیست/.test(cm.why), JSON.stringify(cm));
  CFG.LV_CLIP_MODEL = 'veo-3.1-generate-preview';
  ok('۱۰.۳ مدلِ کلیپی که زنده است همان می‌ماند', lvClipModel_().id === 'veo-3.1-generate-preview');
  CFG.LV_CLIP_MODEL = 'veo-3.1-lite-generate-preview';
  const fw = fixedModelsWatch_();
  ok('۱۰.۴ مدلِ ثابتِ رفته در خطِ روزانه گفته می‌شود — با جانشینش؛ چون جانشین دارد «ایراد» نیست',
     fw.ok === true && fw.gone.some((g) => g.key === 'LV_CLIP_MODEL') && /veo-3\.1-lite-generate-preview/.test(fw.line) && /جانشینِ خودکار/.test(fw.line), fw.line);
  const keepE = CFG.EMB_MODEL; CFG.EMB_MODEL = 'gemini-embedding-000';
  const fw2 = fixedModelsWatch_();
  const ms = modelStatus_();
  ok('۱۰.۵ مدلی که جانشینِ خودکار ندارد (اثرِ انگشت) ⇒ ایراد در وارسیِ سلامت، نه یادداشت', fw2.ok === false && ms.ok === false && /جانشینِ خودکار ندارد/.test(ms.line), ms.line.slice(-200));
  CFG.EMB_MODEL = keepE;
  delete global.__PROPS[PK.MODELS];
  ok('۱۰.۶ «نمی‌دانیم» (فهرست نخوانده) هرگز «رفته» خوانده نمی‌شود', liveHas_('veo-3.1-lite-generate-preview') === null && fixedModelsWatch_().ok === true);
  resolveModels_(true);
  const keepOn = CFG.LV_CLIP_ON; CFG.LV_CLIP_ON = false;
  const cs = lvClipStatus_();
  ok('۱۰.۷ کلیپِ خاموش هم می‌گوید چرا خاموش است و کدام مدل برای روشن‌کردن آماده است',
     /خاموش/.test(cs.line) && /مدلِ آماده برای روشن‌کردن: veo-3\.1-fast-generate-preview/.test(cs.line) && /LV_CLIP_ON/.test(cs.line), cs.line);
  CFG.LV_CLIP_ON = keepOn; CFG.LV_CLIP_MODEL = keepCM;
  const pr = require('fs').readFileSync('src/03_Producer.gs', 'utf8');
  ok('۱۰.۸ نظرِ دومِ اعراب با مدلِ رفته بی‌صدا از کار نمی‌افتد', /if \(mdl && liveHas_\(mdl\) === false\) mdl = '';/.test(pr));
  ok('۱۰.۹ پیکربندی: کلیپ به خواستِ او خاموش، با علت ثبت‌شده', CFG.LV_CLIP_ON === false && /خواستِ شما/.test(String(CFG.LV_CLIP_OFF_WHY || '')));
  global.listModels_ = keepL;
  reset();
}

global.geminiFetch_ = realFetch;
global.logSelfFinding_ = realFind;
process.exit(summary('آزمونِ مدلِ صوتی (۸.۳۹)') ? 1 : 0);
