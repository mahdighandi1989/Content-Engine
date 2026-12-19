/* Version 2 tests: model auto-selection, retired-model self-healing,
   pronunciation table, and Telegram delivery. */
require('./lib/root.js');   // cwd را روی ریشهٔ ریپو می‌گذارد — پیش از هر require دیگر
const fs = require('fs');
const { Spread } = require('./lib/mock.js');
/* بدَلِ مدلِ این مجموعه برای **هر** فراخوان یک شکل برمی‌گرداند (مثلاً متنِ قسمت
   برای پرسشِ داوری)، پس صافیِ schema (۸.۲۶) پاسخ‌هایش را خالی می‌کرد. این
   **بدهی** است نه معافیت: `run_wiring_test.js` ۱۲ فهرستِ این‌ها را یک‌طرفه نگه
   می‌دارد — مجموعه‌ای که بدَلش را درست کند، این خط را برمی‌دارد. */
global.__SCHEMA_STRICT = false;
const DIR = 'src/';
const FILES = ['00_Config.gs','01_Taxonomy.gs','02_Sync.gs','03_Producer.gs','04_Mailer.gs',
               '05_Setup.gs','06_Models.gs','07_Telegram.gs','08_Health.gs','09_DateWords.gs','10_Sources.gs','11_SourceHealth.gs','12_Reports.gs','13_Series.gs','14_Special.gs','15_Board.gs','16_Curate.gs','17_Backup.gs','18_Files.gs','19_Enrich.gs','20_Voices.gs','21_SelfUpdate.gs','22_SourceScripts.gs','23_Music.gs','24_ContentAudit.gs','25_Calendar.gs','26_Handout.gs','27_YouTube.gs','28_SourceQuality.gs','29_Explain.gs','30_Recap.gs','31_Bridge.gs','32_Persona.gs', '33_VoiceIntake.gs', '34_Search.gs', '35_Embed.gs', '36_VoiceBridge.gs', '37_VarietyMedia.gs', '38_Instagram.gs', '39_MusicReview.gs'];
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync(DIR + f, 'utf8');
(0, eval)(src);

const rd = f => fs.readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l));
const vids = rd('tests/fixtures/videos.jsonl');
const phos = rd('tests/fixtures/photos.jsonl');
const VH = ['تاریخ پردازش','File ID','نام اصلی فایل','نام جدید فایل','لینک دسترسی','اشخاص شناسایی شده (JSON)',
  '🎵 تحلیل موسیقی (JSON)','اطلاعات زمانی (JSON)','متن پیاده‌سازی شده','فضا و وایب','تحلیل تخصصی',
  'مشخصات فنی (JSON)','تحلیل محتوا (JSON)','تحلیل صوتی','تحلیل بصری','نکات حرفه‌ای','خلاصه اجرایی','وضعیت'];
const PH = ['تاریخ پردازش','File ID','نام اصلی فایل','نام جدید فایل','لینک دسترسی','اطلاعات پایه تصویر (JSON)',
  'استخراج متن (JSON)','اشخاص شناسایی شده (JSON)','مکان‌های شناسایی شده (JSON)','تحلیل محتوا (JSON)',
  'تحلیل فنی (JSON)','کاربردهای توصیه شده (JSON)','فضا و وایب','خلاصه اجرایی','موارد ویژه','وضعیت'];
function mk(id, h, rows) {
  const ss = new Spread('s', id); const sh = ss.insertSheet('S1');
  sh._d.push(h.slice()); rows.forEach(r => sh._d.push(r));
  sh._max = Math.max(1000, sh._d.length + 10); global.__SS[id] = ss; return ss;
}
mk(CFG.VIDEO_SHEET_ID, VH, vids.map(v => [v.date, v.fileId,'o','n', v.link,'[]','{}','{}',
  v.transcript, v.vibe, v.expert,'{}',
  JSON.stringify({Genre:v.genre,Main_Topic:v.mainTopic,Key_Message:v.keyMessage}),'','','', v.summary, v.status]));
mk(CFG.PHOTO_SHEET_ID, PH, phos.map(p => [p.date, p.fileId,'o','n', p.link,'{}',
  JSON.stringify({Original_Text:p.text}),'[]','[]',
  JSON.stringify({Category:p.category,Main_Subject:p.mainSubject,Key_Message:p.keyMessage,Notable_Elements:p.notable}),
  '{}','[]', p.vibe, p.summary, p.special, p.status]));

// __AUTO_SOURCES__ : شیت‌های تازه در این آزمون خالی‌اند
for (const __s of CFG.SOURCES) if (!global.__SS[__s.id]) { const __ss = new Spread('s', __s.id); __ss.insertSheet('S1'); global.__SS[__s.id] = __ss; }
global.__PROPS['GEMINI_API_KEY'] = 'TEST';
global.__PROPS['TELEGRAM_BOT_TOKEN'] = '123456:FAKE';
global.__PROPS['TELEGRAM_CHAT_ID'] = '-1001234567890';

// ---- fake model catalogue, deliberately messy -----------------------------
let MODEL_CATALOG = [
  'gemini-1.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-2.5-pro',
  'gemini-3.1-flash', 'gemini-3.1-pro-preview', 'gemini-2.5-flash-lite',
  'gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview',
  'gemini-embedding-001', 'imagen-4.0-generate', 'gemma-3-27b',
  'gemini-2.5-flash-image', 'gemini-live-2.5-flash'
];
let RETIRED = new Set();
const tgCalls = [];
let ttsCalls = 0;
let curatorSeen = 0, writerIds = 0;
const ttsStyles = [];

global.__STUB = function (url, body) {
  // models.list
  if (url.indexOf('/v1beta/models?') !== -1) {
    return { code: 200, json: { models: MODEL_CATALOG.filter(m => !RETIRED.has(m)).map(m => ({
      name: 'models/' + m,
      supportedGenerationMethods: /embedding/.test(m) ? ['embedContent'] : ['generateContent']
    })) } };
  }
  // telegram
  if (url.indexOf('api.telegram.org') !== -1) {
    const method = url.split('/').pop();
    tgCalls.push({ method, body });
    return { code: 200, json: { ok: true, result: { username: 'test_bot' } } };
  }
  // which model was addressed?
  const mm = url.match(/models\/([^:]+):generateContent/);
  const model = mm ? mm[1] : '';
  if (RETIRED.has(model)) {
    return { code: 404, json: { error: { code: 404, status: 'NOT_FOUND',
      message: 'models/' + model + ' is not found for API version v1beta' } } };
  }
  if (url.indexOf('tts') !== -1) {
    ttsCalls++;
    // قالبِ ۵٫۹: دستور یک سطرِ کوتاه است — «با صدای …، [لحن] … فقط این متن را اجرا کن:»
    ttsStyles.push(body.contents[0].parts[0].text.split('\n')[0]
      .replace(/^با صدای [^،]+، فارسیِ معیارِ تهرانی،?\s*/, '')
      .replace(/[،.]?\s*فقط این متن را اجرا کن:$/, '')
      .replace(/\.?\s*«آ» را باز و ایرانی بگو[\s\S]*$/, ''));
    const buf = Buffer.alloc(300000);
    for (let i = 0; i < buf.length; i += 2) buf.writeInt16LE(500, i);
    return { code: 200, json: { candidates: [{ content: { parts: [{ inlineData: { data: buf.toString('base64') } }] } }] } };
  }
  const promptTxt = body.contents ? body.contents[0].parts[0].text : '';
  if (promptTxt.indexOf('اعراب‌گذاریِ حداقلی') !== -1 && promptTxt.indexOf('فیلد v') !== -1) {
    const piece = promptTxt.split('\n\n').slice(1).join('\n\n').replace(/\n\nیادآوری:[\s\S]*$/, '');
    return { code: 200, json: { candidates: [{ content: { parts: [{
      text: JSON.stringify({ v: piece.replace(/([\u0622-\u064A\u066E-\u06D5])/g, '$1َ') }) }] } }] } };
  }
  // --- curator call ---
  if (promptTxt.indexOf('سردبیرِ یک برنامهٔ رادیویی') !== -1) {
    const cand = [...promptTxt.matchAll(/- id: (\S+) \|/g)].map(m => m[1]);
    curatorSeen = cand.length;
    return { code: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify({
      theme: 'یک موضوع منسجم آزمایشی',
      chosen: cand.slice(0, 11).map(id => ({ id, why: 'حرف دارد' })),
      rejected: cand.slice(11, 20).map(id => ({ id, why: 'کم‌ارزش' }))
    }) }] } }] } };
  }
  // --- episode writer ---
  const ids = [...promptTxt.matchAll(/شناسه: (\S+)/g)].map(m => m[1]);
  writerIds = ids.length;
  const tones = ['آرام و همدلانه، با مکث بیشتر','دقیق و توضیحی','سرزنده و با لبخند در صدا','خبری و بی‌طرف'];
  const secs = [];
  for (let i = 0; i < 4; i++) secs.push({ heading: 'بخش ' + (i + 1),
    narration: 'اسرائیل و مؤثر و قدر. یک جملهٔ روایی نسبتاً بلند برای آزمون. '.repeat(12).trim(),
    tone: tones[i], sourceIds: ids.slice(i, i + 2) });
  return { code: 200, json: { candidates: [{ content: { parts: [{ text: JSON.stringify({
    title: 'قسمت آزمایشی نسخهٔ دو', hook: 'قلاب آغازین.', sections: secs,
    outro: 'پایان.', summary: 'خلاصه.', tags: ['الف','ب'] }) }] } }] } };
};

const say = (...a) => console.log(...a);

say('=== ۱) انتخاب خودکار بالاترین مدل ===');
CFG.MODEL_POLICY = 'highest';
let m = resolveModels_(true);
say('  سیاست highest → متن:', m.text, '| صوت:', m.tts);
if (m.text !== 'gemini-3.1-pro-preview') throw new Error('❌ مدل متنی اشتباه: ' + m.text);
if (m.tts !== 'gemini-3.1-flash-tts-preview') throw new Error('❌ مدل صوتی اشتباه: ' + m.tts);
say('  ✅ بالاترین ردهٔ تازه‌ترین نسخه انتخاب شد؛ embedding/imagen/gemma/live کنار گذاشته شدند');

CFG.MODEL_POLICY = 'stable';
let ms = resolveModels_(true);
say('  سیاست stable  → متن:', ms.text, '| صوت:', ms.tts);
if (ms.text !== 'gemini-3.1-flash') throw new Error('❌ stable مدل اشتباه: ' + ms.text);
if (ms.tts !== 'gemini-3.1-flash-tts-preview') throw new Error('❌ stable صوت باید همان بماند');
say('  ✅ در حالت پایدار، پیش‌نمایش کنار رفت ولی چون همهٔ مدل‌های صوتی پیش‌نمایش‌اند، صوت حفظ شد');
CFG.MODEL_POLICY = 'highest';

say('\n=== ۲) وقتی مدل تازه‌تری منتشر شود، خودش سراغش می‌رود ===');
MODEL_CATALOG.push('gemini-4.0-pro');
m = resolveModels_(true);
say('  متن:', m.text, m.text === 'gemini-4.0-pro' ? '✅' : '❌');
if (m.text !== 'gemini-4.0-pro') throw new Error('did not upgrade');

say('\n=== ۳) وقتی مدل بازنشسته شود، بدون خطا جانشین می‌گیرد ===');
RETIRED.add('gemini-4.0-pro');
const res = geminiText_('آزمون', { type:'object', properties:{ title:{type:'string'} } }, 2048);
say('  پاسخ گرفته شد با مدل جانشین:', resolveModels_(false).text);
if (resolveModels_(false).text === 'gemini-4.0-pro') throw new Error('❌ هنوز روی مدل مرده است');
say('  ✅ بدون هیچ خطایی ادامه داد');

say('\n=== ۴) همگام‌سازی + جدول تلفظ ===');
let g = 0; while (g++ < 30) { syncCatalog(); if (parseInt(global.__PROPS['CURSOR_PHOTO']||'0',10) >= 153) break; }
const hub = getHub_();
const pron = hub.getSheetByName(CFG.TAB_PRON);
say('  تب تلفظ ساخته شد:', !!pron, '| ردیف‌های نمونه:', pron ? pron.getLastRow() - 1 : 0);
_pronCache = null;
const before = 'اسرائیل و مؤثر و قدر هستند.';
const after = applyPron_(before);
say('  پیش از اصلاح:', before);
say('  پس از اصلاح :', after);
if (after === before) throw new Error('❌ جدول تلفظ اعمال نشد');
say('  ✅ جایگزینی تلفظ کار می‌کند');

say('\n=== ۵) ستون تازهٔ «وضعیت تلگرام» به شیت موجود اضافه می‌شود ===');
const pod = hub.getSheetByName(CFG.TAB_PODCASTS);
say('  سرستون‌ها:', pod.getRange(1,1,1,PODCAST_HEADERS.length).getValues()[0].join(' | '));

say('\n=== ۶) تولید کامل + ارسال به تلگرام ===');
let r = produceEpisode();
let guard2 = 0;
while (r && r.pending && guard2++ < 40) r = produceEpisodeContinue() || r;
while (global.__PROPS['PENDING_EPISODE'] && guard2++ < 60) produceEpisodeContinue();
say('  نتیجه:', JSON.stringify(r && r.telegram ? {ok:r.ok,ep:r.episode,dur:r.duration,tg:r.telegram} : r));

const byMethod = {};
tgCalls.forEach(c => byMethod[c.method] = (byMethod[c.method]||0)+1);
say('  فراخوانی‌های تلگرام:', JSON.stringify(byMethod));
if (!byMethod.sendMessage) throw new Error('❌ هیچ پیامی به تلگرام نرفت');
if (!byMethod.sendAudio && !byMethod.sendDocument) throw new Error('❌ فایلی به تلگرام نرفت');

const audioCalls = tgCalls.filter(c => c.method === 'sendAudio');
say('  فایل صوتی ارسالی:', audioCalls.length,
    '| هر کدام Blob واقعی:', audioCalls.every(c => c.body.audio && typeof c.body.audio.getBytes === 'function') ? '✅' : '❌');
const docs = tgCalls.filter(c => c.method === 'sendDocument');
say('  پیوست‌ها:', docs.map(d => d.body.document && d.body.document.getName()).join(' , '));

const msgs = tgCalls.filter(c => c.method === 'sendMessage');
const tooLong = msgs.filter(c => (c.body.text||'').length > 4096);
say('  پیام‌های متنی:', msgs.length, '| بلندتر از سقف ۴۰۹۶:', tooLong.length, tooLong.length ? '❌' : '✅');
if (tooLong.length) throw new Error('telegram message over limit');

const podRow = pod.getRange(pod.getLastRow(), 1, 1, PODCAST_HEADERS.length).getValues()[0];
say('  وضعیت ایمیل:', podRow[10]);
say('  وضعیت تلگرام:', podRow[12]);
if (!String(podRow[12]).length) throw new Error('❌ وضعیت تلگرام ثبت نشد');

say('\n=== ۶ب) گزینش تحریریه‌ای و لحنِ هر بخش ===');
say('  نامزدهای داده‌شده به سردبیر:', curatorSeen, curatorSeen > CFG.ITEMS_PER_EPISODE ? '✅' : '❌');
if (curatorSeen <= CFG.ITEMS_PER_EPISODE) throw new Error('curator not invoked with a real candidate pool');
say('  آیتم‌های رسیده به نویسنده:', writerIds);
const uniqStyles = [...new Set(ttsStyles.filter(Boolean))];
say('  لحن‌های متمایزِ ارسالی به گوینده:', uniqStyles.length);
uniqStyles.slice(0,6).forEach(s2 => say('    ·', s2.slice(0, 95)));
if (uniqStyles.length < 3) throw new Error('❌ لحن بخش‌ها متمایز نشد');
say('  ✅ هر بخش با دستور اجرای خودش به گوینده رفت');
// rejection counter must have been written
let rejTotal = 0;
for (const t of TAXONOMY.map(x => x.title)) {
  const sh = hub.getSheetByName(t);
  if (!sh || sh.getLastRow() < 2) continue;
  rejTotal += sh.getRange(2, COL.REJECT, sh.getLastRow()-1, 1).getValues().filter(x => Number(x[0]) > 0).length;
}
say('  آیتم‌های علامت‌خوردهٔ «رد در گزینش»:', rejTotal, rejTotal > 0 ? '✅' : '❌');
if (!rejTotal) throw new Error('rejections not recorded');

say('\n=== ۷) پیام درست وقتی قفل گرفته است ===');
const realLock = global.LockService;
global.LockService = { getScriptLock: () => ({ tryLock: () => false, releaseLock(){} }) };
const busy = produceEpisode();
say('  خروجی:', JSON.stringify(busy), busy && busy.reason === 'busy' ? '✅ علت درست گزارش شد' : '❌');
if (!busy || busy.reason !== 'busy') throw new Error('busy reason missing');
global.LockService = realLock;

say('\n=== ۸) مدلِ صوتی که دستورِ لحن را رد کرده، دوباره انتخاب نمی‌شود ===');
/* ══ چرا (۷٫۴۷) ══
   ۲۳ سپتامبر، ایمیلِ سلامت: «دستورِ لحن **خاموش** — مدلِ
   gemini-3.1-flash-tts-preview قالبش را نپذیرفت». حکم درست بود، تاریخ
   داشت، یافته هم داشت — و `resolveModels_` هیچ‌وقت نگاهش نمی‌کرد، پس
   همان مدل هر بار دوباره انتخاب می‌شد و هر قسمت بی‌لحن ساخته می‌شد.
   مدلِ **متنی** همین دروازه را از قبل داشت («مدلی که داوری ردش کرده
   دوباره انتخاب نمی‌شود»)؛ مدلِ صوتی چند خط بالاتر `continue` می‌کرد و
   هرگز به آن نمی‌رسید. */
{
  /* این بخش سازوکارِ «حکم ⇒ انتخاب» را **بی سنجاق** می‌سنجد (۸.۳۸): آن
     سازوکار برای روزی است که `TTS_MODEL_PIN` خالی باشد و همچنان باید کار کند.
     سنجاق جدا در §۹ سنجیده می‌شود. */
  var pinSave8 = CFG.TTS_MODEL_PIN;
  CFG.TTS_MODEL_PIN = '';
  delete global.__PROPS[PK.TTS_CUE_BAD];
  const before = resolveModels_(true).tts;
  say('  پیش از حکم → صوت:', before, before === 'gemini-3.1-flash-tts-preview' ? '✅' : '❌');
  if (before !== 'gemini-3.1-flash-tts-preview') throw new Error('baseline tts wrong: ' + before);

  ttsCueBadAdd_(before);
  const after = resolveModels_(true).tts;
  say('  پس از حکم  → صوت:', after, after === 'gemini-2.5-flash-preview-tts' ? '✅' : '❌');
  if (after === before) throw new Error('❌ حکم به انتخابِ مدل وصل نشد: هنوز ' + after);
  if (after !== 'gemini-2.5-flash-preview-tts') throw new Error('❌ جایگزینِ اشتباه: ' + after);

  /* ترجیح است نه حذف: بی مدلِ صوتی هیچ قسمتی ساخته نمی‌شود، و آن از
     بی‌لحن بودن بسیار بدتر است. */
  ttsCueBadAdd_(after);
  const both = resolveModels_(true).tts;
  say('  وقتی هر دو رد کرده‌اند → صوت:', both, both ? '✅ باز هم یکی هست' : '❌');
  if (!both) throw new Error('❌ فهرستِ صوتی خالی شد — بی مدلِ صوتی هیچ قسمتی ساخته نمی‌شود');

  /* و پنجرهٔ امتحانِ دوباره: مدلِ preview بی عوض شدنِ نامش عوض می‌شود، پس
     «برای همیشه کنار» یعنی کنار گذاشتنِ چیزی که شاید فردا درست شده باشد. */
  const old = new Date(Date.now() - (Number(CFG.TTS_CUE_RETRY_DAYS) + 1) * 86400000);
  const pad = n => (n < 10 ? '0' : '') + n;
  ttsCueBadAdd_('gemini-3.1-flash-tts-preview',
    old.getFullYear() + '-' + pad(old.getMonth() + 1) + '-' + pad(old.getDate()) +
    ' ' + pad(old.getHours()) + ':' + pad(old.getMinutes()));
  say('  حکمِ کهنه هنوز اثر دارد؟', ttsCueBadNow_('gemini-3.1-flash-tts-preview') ? '❌ بله' : '✅ نه');
  if (ttsCueBadNow_('gemini-3.1-flash-tts-preview')) throw new Error('❌ حکم منقضی نشد');

  /* و مسیرِ بازگشت: `ttsCueSwitch_` همان چیزی است که `healthCheck` هر روز
     می‌پرسد — وگرنه کش هفت روز عمر دارد و موتور یک هفته بی‌لحن می‌مانَد. */
  delete global.__PROPS[PK.TTS_CUE_BAD];
  resolveModels_(true);
  ttsCueBadAdd_(ttsModel_());
  const sw = ttsCueSwitch_();
  say('  ttsCueSwitch_:', JSON.stringify(sw), sw.switched ? '✅ خودش رفت' : '❌');
  if (!sw.need) throw new Error('❌ نیاز تشخیص داده نشد');
  if (!sw.switched) throw new Error('❌ عوض نشد: ' + JSON.stringify(sw));
  if (!(sw.alt > 0)) throw new Error('❌ شمارشِ جایگزین‌ها غلط: ' + sw.alt);

  /* ══ ردشدنی که نسخهٔ پیشین ثبت کرده (۷٫۵۶) ══
     ۷٫۴۷ این نقشه را ساخت، و ماجرایی که برایش ساخته شده بود از قبل
     اتفاق افتاده بود: ردشدنِ ۲۳ سپتامبر در کلیدِ **تکیِ** قدیمی نشسته
     بود، پس نقشهٔ تازه خالی ماند و درمان همان ردشدنی را که برایش نوشته
     شده بود نمی‌دید. تا امتحانِ دوبارهٔ سه‌روزه، قسمت‌ها بی‌لحن. */
  delete global.__PROPS[PK.TTS_CUE_BAD];
  resolveModels_(true);
  const cur = ttsModel_();
  global.__PROPS[PK.TTS_CUE_OFF] = cur;
  global.__PROPS[PK.TTS_CUE_OFF_AT] = nowStr_();
  say('  خانهٔ تکیِ قدیمی → نقشه:', JSON.stringify(ttsCueBadMap_()));
  if (!ttsCueBadMap_()[cur]) throw new Error('❌ ردشدنِ نسخهٔ پیشین دیده نشد');
  if (!ttsCueBadNow_(cur)) throw new Error('❌ دیده شد ولی به تصمیم نرسید');
  const sw2 = ttsCueSwitch_();
  if (!sw2.need) throw new Error('❌ نیاز از خانهٔ قدیمی تشخیص داده نشد');
  say('  و تعویض راه افتاد:', JSON.stringify(sw2), '✅');

  /* ادغام سرِ **خواندن** است، نه نوشتن: خانهٔ قدیمی نه پاک می‌شود و نه در
     نقشهٔ ذخیره‌شده می‌نشیند — همان قاعدهٔ ۷٫۵۲ در همان روز. */
  const stored = JSON.parse(global.__PROPS[PK.TTS_CUE_BAD] || '{}');
  if (stored[cur]) throw new Error('❌ خانهٔ قدیمی در نقشه نوشته شد');
  if (String(global.__PROPS[PK.TTS_CUE_OFF] || '') !== cur) {
    throw new Error('❌ خانهٔ قدیمی پاک شد — مُهرِ نسخهٔ پیشین از بین می‌رود');
  }
  say('  و خانهٔ قدیمی نه پاک شد نه در نقشه نشست ✅');

  /* و مرز: نقشه بر خانهٔ قدیمی مقدم است، وگرنه تاریخِ کهنه می‌تواند
     حکمِ تازه‌تر را عقب ببرد. */
  delete global.__PROPS[PK.TTS_CUE_BAD];
  ttsCueBadAdd_(cur, '2020-01-01 00:00');
  if (ttsCueBadMap_()[cur] !== '2020-01-01 00:00') {
    throw new Error('❌ خانهٔ قدیمی روی مقدارِ نقشه نوشت');
  }
  say('  و نقشه بر خانهٔ قدیمی مقدم است ✅');

  /* ══ و `ttsCueStatus_` هم از نقشه می‌خوانَد، نه از خانهٔ تکی (۷٫۸۸) ══
     تا ۷٫۸۷ این تابع — که هم سطرِ روزانه را می‌سازد و هم سدی است که
     `runVoiceSoulTest` به آن تکیه می‌کند (۷٫۷۹) — `PK.TTS_CUE_OFF` را خام
     می‌خواند و `off === model` می‌گرفت. پس اگر مدلِ **زنده** در نقشه بود
     ولی خانهٔ تکی مدلِ دیگری را نگه می‌داشت، «سالم» می‌گفت و نمونهٔ روح با
     مدلی ساخته می‌شد که موتور خودش می‌دانست دستور را رد می‌کند. */
  {
    delete global.__PROPS[PK.TTS_CUE_BAD];
    resolveModels_(true);
    /* مدلِ **زنده** باید در نقشه باشد، و این حالت را همان‌طور می‌سازیم که
       بالاتر در همین بخش ساخته شد: وقتی همهٔ نامزدها رد کرده‌اند، صافی
       فهرست را خالی نمی‌کند (۷٫۴۷ — بی مدلِ صوتی هیچ قسمتی ساخته نمی‌شود)،
       پس مدلِ انتخاب‌شده ناچار یکی از بدهاست. هیچ بدَلی لازم نیست. */
    /* تاریخ باید **تازه** باشد نسبت به ساعتِ ماک، وگرنه `ttsCueBadNow_` با
       `age < 0` «نه» می‌گوید و حالتِ آزمون اصلاً ساخته نمی‌شود — تاریخِ
       دست‌نویسِ آینده همان بی‌باریِ خاموشی است که این پرونده بارها نوشته. */
    const badAt = nowStr_();
    let liveM = ttsModel_();
    for (let g = 0; g < 5 && !ttsCueBadNow_(liveM); g++) {
      ttsCueBadAdd_(liveM, badAt);                     // همان کاری که `ttsChunkTry_` می‌کند
      liveM = ttsModel_();
    }
    if (!ttsCueBadNow_(liveM)) {
      throw new Error('❌ حالتِ آزمون ساخته نشد: مدلِ زنده در نقشه نیست — ' + liveM);
    }
    /* و آخرین ردکننده در خانهٔ تکی **کسِ دیگری** است: این همان تفاوتی است که
       کدِ پیش از ۷٫۸۸ نمی‌دیدش. */
    global.__PROPS[PK.TTS_CUE_OFF] = 'gemini-some-other-tts';
    global.__PROPS[PK.TTS_CUE_OFF_AT] = '2020-01-01 00:00';
    const stt = ttsCueStatus_();
    say('  وضعیت با نقشه:', JSON.stringify(stt).slice(0, 140));
    /* ══ این ادعا در ۷٫۸۹ وارونه شد، و ثبتش مهم‌تر از خودِ تغییر است ══
       نگارشِ ۷٫۸۸ اینجا `ok === false` می‌خواست، و آن روز درست بود: نقشه
       یعنی «دستور اصلاً نمی‌رسد». از ۷٫۸۹ نقشه فقط یعنی «قالبِ فیلددار
       نه» و دستور از راهِ پیشوندِ متن می‌رود، پس `ok` **باید** درست باشد —
       همان سدی که ۳۰ سپتامبر نمونهٔ گویندهٔ دوم را بی‌دلیل رد کرد.

       ولی چیزی که ۷٫۸۸ واقعاً محافظت می‌کرد نباید از دست برود: سطر نباید
       وانمود کند هیچ اتفاقی نیفتاده. پس همان ادعا، از سمتِ درستش: مسیر
       باید **نام برده شود**، و نباید بگوید «بی‌لحن». */
    if (stt.ok !== true) {
      throw new Error('❌ با نقشه، دستور از راهِ پیشوند می‌رود پس ok باید true باشد: ' +
                      JSON.stringify(stt));
    }
    if (String(stt.line).indexOf('پیشوندِ متن') === -1) {
      throw new Error('❌ سطر مسیرِ تازه را نام نبرد: ' + stt.line);
    }
    if (String(stt.line).indexOf('بی‌لحن') !== -1) {
      throw new Error('❌ سطر هنوز می‌گوید بی‌لحن، در حالی که لحن می‌رسد: ' + stt.line);
    }
    if (String(stt.model) !== liveM) {
      throw new Error('❌ سطر مدلِ اشتباه را نام برد: ' + stt.model + ' ≠ ' + liveM);
    }
    /* و تاریخ از نقشه می‌آید، نه از مُهرِ سراسری — آن یکی تاریخِ ردشدنِ
       **هر** مدلی است، پس «از ۱ سپتامبر» دربارهٔ این مدل دروغ بود. */
    if (String(stt.since) !== badAt) {
      throw new Error('❌ تاریخ از مُهرِ سراسری آمد نه از نقشه: ' + stt.since +
                      ' (باید ' + badAt + ' باشد)');
    }
    say('  و تاریخ از نقشهٔ همان مدل آمد ✅');
    delete global.__PROPS[PK.TTS_CUE_OFF];
    delete global.__PROPS[PK.TTS_CUE_OFF_AT];
    delete global.__PROPS[PK.TTS_CUE_BAD];
  }

  /* ══ و روی موتورِ سالم، هیچ مدلی resolve نمی‌شود (۷٫۶۳/۷٫۶۶) ══
     `ttsCueStatus_` از `writeStatus_` صدا زده می‌شود، یعنی هر دو ساعت و سرِ
     `healthCheck`. `ttsModel_()` → `resolveModels_(false)` با کشِ کهنه یک
     فراخوانِ شبکه است. پس نقشه باید **پیش از** آن پرسیده شود و روی نقشهٔ
     خالی همان‌جا برگردد. */
  {
    delete global.__PROPS[PK.TTS_CUE_BAD];
    delete global.__PROPS[PK.TTS_CUE_OFF];
    const realRes = global.resolveModels_;
    let nRes = 0;
    global.resolveModels_ = function () { nRes++; return realRes.apply(null, arguments); };
    try {
      const clean = ttsCueStatus_();
      if (clean.ok !== true || clean.on !== true) {
        throw new Error('❌ نقشهٔ خالی «روشن» نگفت: ' + JSON.stringify(clean));
      }
      if (nRes !== 0) {
        throw new Error('❌ روی موتورِ سالم ' + nRes + ' بار resolveModels_ صدا زده شد');
      }
      say('  نقشهٔ خالی: «روشن»، و صفر بار resolveModels_ ✅');
    } finally { global.resolveModels_ = realRes; }
  }

  delete global.__PROPS[PK.TTS_CUE_OFF];
  delete global.__PROPS[PK.TTS_CUE_OFF_AT];
  delete global.__PROPS[PK.TTS_CUE_BAD];
  CFG.TTS_MODEL_PIN = pinSave8;
  resolveModels_(true);
}

say('\n=== ۹) مدلِ صوتیِ سنجاق‌شده با «دستور را نپذیرفت» عوض نمی‌شود (۸.۳۸) ===');
/* ══ چرا ══
   از ۲۷ سپتامبر هیچ مدلی دستورِ لحن را نپذیرفت و `ttsCueSwitch_` هر صبح
   مدلِ بعدی را برداشت. ۴ اکتبر او نمونهٔ صبح (3.1-flash) را «با طمأنینه» و
   نمونهٔ شب (3.8-flash، پس از تعویضِ ۱۰ صبح) را «با اضطراب و برفک» شنید.
   سنجاق یعنی مدلی که او پسندیده می‌مانَد — از هر دو در: ساختنِ کش و تعویضِ
   روزانه. */
{
  const PIN = 'gemini-3.1-flash-tts-preview';
  if (CFG.TTS_MODEL_PIN !== PIN) throw new Error('❌ ۹.۰ سنجاقِ پیکربندی: ' + CFG.TTS_MODEL_PIN);
  delete global.__PROPS[PK.TTS_CUE_BAD];

  /* ۹.۱ حکمِ «دستور را نپذیرفت» روی خودِ سنجاق، انتخاب را عوض نمی‌کند —
     همان وضعیتی که تا امروز موتور را از 3.1 به 3.8 برد. */
  ttsCueBadAdd_(PIN);
  const m1 = resolveModels_(true);
  if (m1.tts !== PIN) throw new Error('❌ ۹.۱ حکمِ لحن سنجاق را کنار زد: ' + m1.tts);
  if (m1.pinned !== PIN) throw new Error('❌ ۹.۱ `pinned` ثبت نشد: ' + JSON.stringify(m1.pinned));
  say('  ۹.۱ با حکمِ لحن روی سنجاق، انتخاب همان سنجاق ماند ✅');

  /* ۹.۲ و تعویضِ ۱۰ صبح هم دست نمی‌زند، و «نیاز» هم گزارش نمی‌شود — وگرنه
     ایمیلِ سلامت هر روز «جایگزینی پیدا نشد … این ایراد است» می‌گفت، برای
     تصمیمِ خودِ او. */
  const sw = ttsCueSwitch_();
  if (sw.switched) throw new Error('❌ ۹.۲ سنجاق عوض شد: ' + JSON.stringify(sw));
  if (sw.need) throw new Error('❌ ۹.۲ سنجاق «نیاز به تعویض» گزارش شد: ' + JSON.stringify(sw));
  if (!sw.pinned) throw new Error('❌ ۹.۲ `pinned` نیامد: ' + JSON.stringify(sw));
  if (ttsModel_() !== PIN) throw new Error('❌ ۹.۲ پس از تعویض، مدل: ' + ttsModel_());
  say('  ۹.۲ ttsCueSwitch_ سنجاق را نگه داشت و نیازی گزارش نکرد ✅');

  /* ۹.۳ کشِ پیش از ۸.۳۸ (هفت روز عمر) مدلِ دیروز را دارد و سنجاق را
     نمی‌شناسد — موتورِ واقعی امشب با همین کش بیدار می‌شود. */
  global.__PROPS[PK.MODELS] = JSON.stringify({ text: 'gemini-2.5-flash', tts: 'gemini-3.8-flash-tts',
    at: Date.now(), textAll: ['gemini-2.5-flash'], ttsAll: ['gemini-3.8-flash-tts'] });
  if (ttsModel_() !== PIN) throw new Error('❌ ۹.۳ کشِ کهنه بر سنجاق مقدم شد: ' + ttsModel_());
  say('  ۹.۳ کشِ کهنهٔ «3.8-flash» ⇒ باز هم سنجاق ✅');

  /* ۹.۴ سنجاقی که در فهرستِ حساب نیست، رها می‌شود و **گفته** می‌شود —
     مدلِ بازنشسته‌ای که سنجاق بماند یعنی هیچ قسمتی ساخته نشود. */
  CFG.TTS_MODEL_PIN = 'gemini-0.0-gone-tts';
  try {
    delete global.__PROPS[PK.TTS_CUE_BAD];
    const m4 = resolveModels_(true);
    if (m4.tts === 'gemini-0.0-gone-tts') throw new Error('❌ ۹.۴ سنجاقِ ناموجود انتخاب شد');
    if (m4.pinMissing !== 'gemini-0.0-gone-tts') throw new Error('❌ ۹.۴ نبودنِ سنجاق گفته نشد: ' + JSON.stringify(m4));
    if (ttsModel_() === 'gemini-0.0-gone-tts') throw new Error('❌ ۹.۴ ttsModel_ سنجاقِ رفته را داد');
    say('  ۹.۴ سنجاقِ ناموجود ⇒ انتخابِ خودکار «' + m4.tts + '»، و pinMissing ✅');
  } finally { CFG.TTS_MODEL_PIN = PIN; }

  /* ۹.۵ سطرِ روزانه می‌گوید ثابت است، تا کسی منتظرِ تعویضِ ۱۰ صبح نماند. */
  delete global.__PROPS[PK.TTS_CUE_BAD];
  resolveModels_(true);
  ttsCueBadAdd_(PIN);
  const st = ttsCueStatus_();
  if (!st.pinned || st.line.indexOf(PIN) === -1 || st.line.indexOf('ثابت') === -1) {
    throw new Error('❌ ۹.۵ سطرِ روزانه سنجاق را نگفت: ' + st.line);
  }
  say('  ۹.۵ سطرِ روزانه: «… ثابت است و برای دستورِ لحن عوض نمی‌شود» ✅');
  delete global.__PROPS[PK.TTS_CUE_BAD];
  resolveModels_(true);
}

say('\n✅ همهٔ آزمون‌های نسخهٔ ۲ گذشت.');
