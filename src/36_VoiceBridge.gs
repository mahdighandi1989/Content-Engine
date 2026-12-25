/**
 * 36_VoiceBridge.gs — «پلِ رنگِ صدا»: صوتِ قسمت می‌رود، تبدیل می‌شود، برمی‌گردد
 *
 * ══ خواستهٔ صاحبِ برنامه، و ترتیبی که خواست ══
 *
 * «بساز این پل … بساز و بسنجش و ناظر باید همیشه حواسش بهش باشه ایراداتش
 * اصلاح کنه.» سه کار است، به همین ترتیب: ساختن، سنجیدن، و زیرِ نظر بودن.
 *
 * ══ آنچه پل هست و آنچه نیست ══
 *
 * بخشِ ۳۲ **شیوهٔ خواندن** را عوض می‌کند (مکث، کشش، ریتم) و هیچ تبدیلی
 * نمی‌کند. بخشِ ۳۳ **مدل می‌سازد**. هیچ‌کدام صدای قسمت را عوض نمی‌کنند.
 * پل این است: فایلِ WAVِ همین قسمت برود بیرون، با مدلِ گوینده تبدیل شود،
 * و برگردد در پوشهٔ همان قسمت.
 *
 * ══ چرا بیرون، و چرا **همین** بیرون ══
 *
 * Apps Script نه ffmpeg دارد، نه GPU، نه بیش از شش دقیقه وقت. این همان
 * دیواری است که بخشِ ۲۷ برای ویدئو به آن خورد — و جوابش از پیش ساخته و
 * ۱۸۰ بار آزموده شده: موتور فایل را موقتاً «هرکس با لینک» می‌کند و در
 * صف می‌گذارد؛ اکشن می‌سازد و خروجی را **release asset** می‌کند؛ موتور
 * برمی‌دارد و اشتراک را پس می‌گیرد. راهِ دومی ساختن یعنی دو جای شکست و
 * نصفِ تاریخچه در هرکدام.
 *
 * ══ و آنچه این نسخه عمداً نمی‌کند ══
 *
 * **صوتِ منتشرشده را عوض نمی‌کند.** فایلِ تبدیل‌شده کنارِ اصلی می‌نشیند با
 * نامی که خودش را معرفی می‌کند. دلیلش ترتیبی است که خودِ او خواست
 * («بساز و بسنجش») و یک واقعیت: صدای یک پادکستِ روزانه را پیش از آنکه
 * کسی شنیده باشدش عوض کنی، فردا نمی‌شود پسش گرفت — قسمت رفته، ایمیل
 * رفته، تلگرام رفته. `CFG.VBR_REPLACE` آن دکمه است و خاموش است.
 *
 * ══ و اصلِ سرتاسریِ این پرونده، اینجا هم ══
 *
 * هیچ‌چیز پاک نمی‌شود. اصلِ WAV دست‌نخورده می‌مانَد، حتی وقتی تبدیل خوب
 * درآمده باشد. اگر روزی معلوم شود تبدیل بد بوده، فایلِ اصلی همان‌جاست.
 */

/** نامِ فایلِ صف. */
function vbrFileName_() { return String(CFG.VBR_FILE || '_VOICE-RENDER.json'); }

/** صفِ فعلی — همیشه با شکلِ درست، حتی اگر فایل نباشد یا خراب باشد. */
function vbrRead_() {
  var d = null;
  try {
    var it = outFolder_().getFilesByName(vbrFileName_());
    if (it.hasNext()) d = JSON.parse(it.next().getBlob().getDataAsString('UTF-8'));
  } catch (e) { d = null; }
  if (!d || typeof d !== 'object') d = {};
  if (Object.prototype.toString.call(d.items) !== '[object Array]') d.items = [];
  return d;
}

/** ذخیرهٔ صف، و گشودنِ اشتراکش — اکشن به‌عنوانِ «هیچ‌کس» می‌آید. */
function vbrSave_(d) {
  d.rev = (Number(d.rev) || 0) + 1;
  d.at = nowStr_();
  d.engine = String(CFG.CODE_VERSION || '');
  d.note = 'صفِ پلِ رنگِ صدا. موتور (بخشِ ۳۶) می‌نویسد، گردش‌کارِ ' +
           'voice-bridge می‌خوانَد. دست‌نویس نکنید — بازنویسی می‌شود.';
  try {
    putOutJson_(vbrFileName_(), d);
    /* ══ اشتراک را خاموش نبلع — درسِ ۷٫۳۳ ══
       صفِ گویندگان چهار اجرا پشتِ‌هم مُرد چون این سه خط در یک `catch`
       خالی بودند و درایو برای فایلِ بی‌اشتراک به‌جای JSON یک صفحهٔ HTML
       می‌دهد، نه خطای ۴۰۳. */
    var it = outFolder_().getFilesByName(vbrFileName_());
    if (it.hasNext() && !driveShareOn_(it.next().getId())) {
      logLine_('اشتراکِ «' + vbrFileName_() + '» باز نشد — پل صف را نمی‌بیند.');
    }
    return true;
  } catch (e) {
    logLine_('صفِ پل نوشته نشد: ' + e.message);
    return false;
  }
}

/**
 * پوشهٔ مدل‌ها، زیرِ OUTPUT.
 *
 * ══ چرا کپی و نه اشتراکِ فایلِ اصلی ══
 * مدل در پوشهٔ «voice-models» است که **بیرونِ OUTPUT** است، و قاعدهٔ اولِ
 * این پرونده می‌گوید نوشتن فقط در OUTPUT. عوض کردنِ اشتراکِ فایلی بیرونِ
 * OUTPUT هم دست‌بردن در جایی است که اجازه‌اش را نداریم. کپی‌گرفتن اما
 * خواندنِ آنجا و نوشتن اینجاست — و سودِ جانبی‌اش این است که مدل وارد
 * همان رژیمِ پشتیبان می‌شود و به artifactی که ۱۷ اکتبر منقضی می‌شود
 * بند نیست.
 */
function vbrFolder_() {
  var name = String(CFG.VBR_FOLDER || 'مدل‌های صدا');
  var root = outFolder_();
  var it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}

/**
 * مدلِ این گوینده، آماده و گشوده — یا دلیلِ نبودنش.
 *
 * یک بار کپی می‌شود و بعد فقط پیدا. نامِ کپی کلیدِ گوینده را دارد، چون
 * دو گوینده با یک نامِ فایل همان باگی است که ۷٫۲۱ در `dsSig_` گرفت: مدلِ
 * یکی برای دیگری «موجود» شمرده می‌شود و هیچ خطایی بلند نمی‌شود.
 */
function vbrModel_(key) {
  var k = String(key || '').trim();
  var out = { ok: false, pth: '', index: '', why: '' };
  if (!k) { out.why = 'کلیدِ گوینده خالی است'; return out; }
  var fold = vbrFolder_();
  var want = { pth: k + '.pth', index: k + '.index' };
  var have = {};
  for (var kind in want) {
    if (!Object.prototype.hasOwnProperty.call(want, kind)) continue;
    var it = fold.getFilesByName(want[kind]);
    if (it.hasNext()) have[kind] = it.next();
  }
  // نبودِ کپی: از بذر بساز، اگر بذری برایش هست.
  if (!have.pth) {
    var seed = (CFG.VBR_SEED_MODELS || {})[k] || null;
    if (!seed || !seed.pth) {
      /* ══ پیامی که نگوید چه باید کرد، پیامِ ناکارآمد است (۷٫۴۵) ══
         این حالت **حالتِ عادیِ گویندهٔ دوم** است، نه یک خرابیِ نادر: مدل در
         artifactِ گیت‌هاب آموزش دیده و از آنجا بیرون نمی‌آید (artifact از
         بیرونِ Actions دانلود نمی‌شود، و `UrlFetchApp` هم سقفِ ۵۰ مگابایت
         دارد در حالی که مدل بزرگ‌تر است). یعنی راهی که موتور خودش برود
         وجود ندارد و **یک بار** باید دستی گذاشته شود. پس پیام باید نامِ
         دقیقِ دو فایل و جای دقیقشان را بگوید، وگرنه نامِ اشتباه یک شکستِ
         بی‌صدای دیگر است. */
      out.why = 'مدلِ «' + k + '» در پوشهٔ «' + (CFG.VBR_FOLDER || 'مدل‌های صدا') +
                '» نیست. یک بار دستی بگذاریدش: دو فایل با همین نام‌ها — «' +
                want.pth + '» و «' + want.index + '» — در همان پوشه زیرِ OUTPUT. ' +
                'نامِ فایل باید **دقیقاً** کلیدِ گوینده باشد، وگرنه موتور پیدایش نمی‌کند.';
      out.needFiles = [want.pth, want.index];
      out.folder = String(CFG.VBR_FOLDER || 'مدل‌های صدا');
      try { out.folderUrl = fold.getUrl(); } catch (eU) { out.folderUrl = ''; }
      return out;
    }
    try {
      have.pth = DriveApp.getFileById(String(seed.pth)).makeCopy(want.pth, fold);
      if (seed.index && !have.index) {
        have.index = DriveApp.getFileById(String(seed.index)).makeCopy(want.index, fold);
      }
      logLine_('مدلِ «' + k + '» در OUTPUT کپی شد — دیگر به artifact بند نیست.');
    } catch (e) {
      out.why = 'کپیِ مدل نشد: ' + String(e.message).slice(0, 90);
      return out;
    }
  }
  /* ایندکس اختیاری است: بی آن هم تبدیل انجام می‌شود، فقط `index_rate`
     بی‌اثر می‌ماند. نبودنش دلیلِ زمین گذاشتنِ کل کار نیست. */
  for (var kk in have) {
    if (!Object.prototype.hasOwnProperty.call(have, kk)) continue;
    try { driveShareOn_(have[kk].getId()); } catch (eS) {}
    out[kk] = ytDlUrl_(have[kk].getId());
  }
  out.ok = !!out.pth;
  if (!out.ok) out.why = 'فایلِ مدل پیدا نشد';
  return out;
}

/* ═══════════ مدلِ گویندهٔ تازه، خودکار به «مدل‌های صدا» (۸.۴۱) ═══════════
 *
 * او پرسید «یعنی من دارم چی رو بعد از سی روز از دست میدم؟». جوابِ راست:
 * مدلِ هر گویندهٔ **تازه**، تا امروز. آموزش در گیت‌هاب تمام می‌شود و مدل در
 * artifact می‌مانَد؛ artifact سی روز بعد پاک می‌شود و از Apps Script دانلود
 * نمی‌شود. `vbrModel_` تا امروز فقط می‌توانست بگوید «دستی بگذاریدش» — و این
 * پیام (۷٫۷۵) درست بود ولی کار را به او حواله می‌داد.
 *
 * حالا `voice-intake` مدل را تکه‌تکه و **موقتاً** در یک Release می‌گذارد و
 * نشانی و اثرانگشتش را در `docs/voices.json` (`modelDrop`) می‌نویسد. موتور:
 *   ۱) هر ساعت (و شبانه) می‌پرسد تحویلی منتظر هست یا نه — فقط زمان‌بندی،
 *      چون برداشتنِ ۸۰ مگابایت جای تریگرِ ساعتیِ ارزان نیست (۶٫۳۷/۷٫۸۴).
 *   ۲) در اجرای جدای خودش (`runVoiceModelFetch`) تکه‌ها را با «بارگذاریِ
 *      ازسرگیری‌پذیرِ» درایو یکی می‌کند — چون یک فایلِ ۵۵ مگابایتی از سقفِ
 *      ۵۰ مگابایتیِ هر پاسخ و هر blob بزرگ‌تر است — و **اثرانگشتِ کلِ فایل**
 *      را از خودِ درایو می‌خوانَد و با `sha256`ِ تحویل مقایسه می‌کند.
 *      ناهمخوان ⇒ فایل به سطل می‌رود؛ مدلِ خراب از مدلِ نبوده بدتر است، چون
 *      «موجود» شمرده می‌شود و هر تبدیل را بی‌صدا خراب می‌کند (درسِ RIFFِ
 *      `musicFetch_`: به چیزی که رسید نگاه کن، نه به اسمش).
 *   ۳) «رسید» را در صفِ گویندگان می‌نویسد (`models`)، و `voicemodel.py
 *      --clean` با همان تکه‌ها را از Release پاک می‌کند — قرینهٔ `dropCollected`.
 *   ۴) همان گوینده را در فهرستِ نمونهٔ خودکار می‌گذارد: داستانِ آزمون با
 *      صدای او ساخته و به تلگرام فرستاده می‌شود، بی هیچ تیکی.
 *
 * شکستِ پیاپی (`VBR_MODEL_TRY_MAX`) یافتهٔ کد است، با راهِ دستی در پیامش —
 * چون مدلِ منتظر سقفِ زمان دارد و پس از آن از Release پاک می‌شود.
 *
 * ══ ۸.۴۲: «سریع پاک نکنه … زحمات چند روزه از بین بره» ══
 * او درست نگران بود، و یک جا حق داشت که فقط نگرانی نبود: فایلی که از قبل
 * **با همان اندازه** در پوشه بود، «همان مدل» شمرده می‌شد. ولی `.pth`ِ RVC
 * اندازه‌اش را از معماری می‌گیرد، نه از داده — آموزشِ دوبارهٔ همان گوینده با
 * همان شمارِ دور تقریباً همیشه همان اندازه را دارد. یعنی مدلِ تازه هرگز بالا نمی‌رفت، مدلِ
 * قدیم سرِ جایش می‌ماند، «رسید» ثبت می‌شد و گیت‌هاب تکه‌های تازه را پاک
 * می‌کرد: کارِ چند روز آموزش، بی هیچ خطا. حالا:
 *   • هم‌اندازه فقط با **اثرانگشتِ درایو** «همان» است (`vbrDriveMeta_`).
 *   • «رسید» به گیت‌هاب فقط وقتی می‌رود که اثرانگشتِ خودِ درایو با تحویل یکی
 *     باشد (`sha: 1`). اندازهٔ درست بی اثرانگشت، مدل را قابلِ استفاده می‌کند
 *     ولی نسخهٔ گیت‌هاب را پاک‌شدنی نمی‌کند؛ ساعتِ بعد دوباره سنجیده می‌شود.
 *   • مدلِ قبلی به «پیشین» می‌رود، نه به سطل (`vbrModelAside_`).
 *   • گویندهٔ آماده‌ای که مدلش نیست در صف (`missing`) نوشته می‌شود و
 *     `voicemodel.py --redrop` همان را از artifactِ آموزش دوباره می‌فرستد —
 *     راهِ دستی دیگر تنها راه نیست.
 */
var VBR_MD_WAIT = 'منتظرِ موتور';

/** تحویل‌های منتظر در `docs/voices.json`: `[{key, name, md}]`. */
function vbrModelDrops_(doc) {
  var out = [];
  var sp = doc && doc.speakers;
  if (!sp || typeof sp !== 'object') return out;
  for (var k in sp) {
    if (!Object.prototype.hasOwnProperty.call(sp, k)) continue;
    var md = sp[k] && sp[k].modelDrop;
    if (!md || md.state !== VBR_MD_WAIT || !md.pth || !(md.pth.parts || []).length) continue;
    out.push({ key: String(k), name: String((sp[k] && sp[k].name) || k), md: md });
  }
  return out;
}

function vbrModelPk_(name) {
  try {
    var o = JSON.parse(props_().getProperty(name) || '{}');
    return (o && typeof o === 'object' && !(o instanceof Array)) ? o : {};
  } catch (e) { return {}; }
}

/**
 * تحویلی که همین موتور قبلاً برداشته — با `drop` (زمانِ همان تحویل) نه فقط کلید.
 * برداشتی که اثرانگشتش هنوز از درایو نیامده (`sha: 0`) برداشته‌شده شمرده
 * نمی‌شود: ساعتِ بعد دوباره می‌پرسد، و آن‌وقت یا یکی است (تأیید) یا نیست
 * (بارگذاریِ دوباره). بی این، یک «هم‌اندازه»ِ نسنجیده برای همیشه می‌ماند.
 */
function vbrModelTaken_(have, d) {
  var h = have && have[d.key];
  return !!(h && h.ok && h.sha !== 0 && String(h.drop || '') === String(d.md.at || ''));
}

/**
 * زمان‌بندِ ارزان. `opt.doc` اگر خواننده از قبل دارد؛ `opt.scanManual` (فقط
 * شبانه) گویندهٔ آماده‌ای را هم که مدلش **دستی** در درایو گذاشته شده، به
 * فهرستِ نمونهٔ خودکار می‌برد.
 */
function vbrModelDropDue_(opt) {
  opt = opt || {};
  var out = { pending: 0, scheduled: false, why: '' };
  if (CFG.VBR_ON === false || CFG.VBR_MODEL_AUTO === false) { out.why = 'خاموش (تصمیم)'; return out; }
  var doc = opt.doc || null;
  if (!doc) { try { doc = vintReadResult_(); } catch (eR) { doc = null; } }
  if (!doc) { out.why = 'docs/voices.json خوانده نشد'; return out; }
  if (opt.scanManual) { try { vbrSoulAutoScan_(doc); } catch (eA) {} }
  var have = vbrModelPk_('VMODEL_HAVE');
  var drops = vbrModelDrops_(doc).filter(function (d) { return !vbrModelTaken_(have, d); });
  out.pending = drops.length;
  /* ══ گویندهٔ آماده‌ای که مدلش نه در درایو است نه در راه ══
     تحویلی که پیش از برداشتن منقضی شد (موتور سه روز نتوانست)، یا گوینده‌ای
     که پیش از ۸.۴۱ آموزش دید و کسی مدلش را نیاورد. بی این شمارش، سکوت
     همان «همه‌چیز سالم است» خوانده می‌شد. فقط شبانه، چون پیمایشِ پوشه است. */
  if (opt.scanManual) { try { vbrModelMissingScan_(doc, drops); } catch (eM) {} }
  if (!drops.length) return out;
  var max = Math.max(1, Number(CFG.VBR_MODEL_TRY_DAY) || 4);
  var today = String(nowStr_()).slice(0, 10), n = 0;
  try {
    var parts = String(props_().getProperty('VMODEL_DAY') || '').split('|');
    if (parts[0] === today) n = Number(parts[1]) || 0;
  } catch (eP) {}
  if (n >= max) { out.why = 'سقفِ امروز پر شد (' + n + ')'; return out; }
  try {
    clearRetryTriggers_('runVoiceModelFetch');
    ScriptApp.newTrigger('runVoiceModelFetch').timeBased().after(60 * 1000).create();
    props_().setProperty('VMODEL_DAY', today + '|' + (n + 1));
    out.scheduled = true;
  } catch (eT) { out.why = 'زمان‌بندی نشد: ' + String((eT && eT.message) || eT).slice(0, 60); }
  return out;
}

/** گویندگانِ آماده (نه پیش‌ساخته) بی مدل در درایو و بی تحویلِ منتظر ⇒ `VMODEL_MISSING`. */
function vbrModelMissingScan_(doc, drops) {
  var sp = doc && doc.speakers, miss = {};
  if (!sp || typeof sp !== 'object') return miss;
  var wait = {};
  for (var i = 0; i < (drops || []).length; i++) wait[drops[i].key] = 1;
  var fold = null;
  for (var k in sp) {
    if (!Object.prototype.hasOwnProperty.call(sp, k)) continue;
    var s = sp[k] || {};
    if (String(s.stage || '') !== 'آماده' || s.preexisting || wait[k]) continue;
    if (!fold) fold = vbrFolder_();
    if (fold.getFilesByName(k + '.pth').hasNext()) continue;
    var md = s.modelDrop || null;
    var why = md && md.state === 'منقضی'
      ? 'تحویلش پیش از برداشتن منقضی شد (' + String(md.closedAt || md.at || '') + ')'
      : 'هیچ تحویلی برایش نیامده';
    /* آنچه گیت‌هاب در فرستادنِ دوباره دید، از همان `docs/voices.json` — تا
       خطِ روزانه بگوید راهِ خودکار هنوز باز است یا بسته شد (۸.۴۲). */
    var rf = s.modelRedropFail || null;
    var rn = Number(s.modelRedrops) || 0;
    miss[k] = { name: String(s.name || k), why: why, redrops: rn,
                gone: !!(rf && rf.gone), redropWhy: rf ? String(rf.why || '').slice(0, 160) : '' };
  }
  var prev = '';
  try { prev = String(props_().getProperty('VMODEL_MISSING') || ''); } catch (eP) {}
  var cur = JSON.stringify(miss);
  try { props_().setProperty('VMODEL_MISSING', cur); } catch (e) {}
  /* صف همین حالا، نه شبِ بعد — ولی فقط وقتی چیزی عوض شد: یک خواندن و یک
     نوشتن روی فایلی که هر ساعت هم نوشته می‌شود، نه هر شب برای هیچ. */
  if (cur !== (prev || '{}')) {
    try { vintQueueModels_(null); }
    catch (eQ) { try { logLine_('فهرستِ «مدلِ جامانده» در صفِ گویندگان نوشته نشد: ' + eQ.message); } catch (eQ2) {} }
  }
  return miss;
}

/** اجرای جدا — نامِ خودش، تا پاک‌کردنش به تریگرِ روزانه نخورد. */
function runVoiceModelFetch() {
  runEnter_('runVoiceModelFetch');
  var note = '';
  try {
    try { clearRetryTriggers_('runVoiceModelFetch'); } catch (e0) {}
    var r = vbrModelFetchAll_();
    note = r.map(function (x) { return x.key + ':' + (x.ok ? 'رسید' : 'نشد'); }).join(' ');
    return r;
  } finally { runExit_('runVoiceModelFetch', note); }
}

function vbrModelFetchAll_() {
  var res = [];
  var doc = null;
  try { doc = vintReadResult_(); } catch (eD) { doc = null; }
  if (!doc) return res;
  var have = vbrModelPk_('VMODEL_HAVE');
  var drops = vbrModelDrops_(doc).filter(function (d) { return !vbrModelTaken_(have, d); });
  var t0 = new Date().getTime();
  var budget = Math.max(60000, Number(CFG.VBR_MODEL_BUDGET_MS) || 270000);
  for (var i = 0; i < drops.length; i++) {
    /* هر گوینده دست‌کم دو دقیقه وقت می‌خواهد؛ آنچه جا نشد، ساعتِ بعد. */
    if (i > 0 && new Date().getTime() - t0 > budget - 120000) break;
    var d = drops[i], r = null;
    try { r = vbrModelFetchOne_(d); }
    catch (e) { r = { ok: false, why: String((e && e.message) || e).slice(0, 160) }; }
    r.key = d.key; r.name = d.name;
    res.push(r);
    vbrModelAfter_(d, r);
  }
  return res;
}

/** پس از هر تلاش: ثبت، خبر، صف، نمونه — یا شمارشِ شکست. */
function vbrModelAfter_(d, r) {
  var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
  var fail = vbrModelPk_('VMODEL_FAIL');
  if (r.ok) {
    var have = vbrModelPk_('VMODEL_HAVE');
    var prev = have[d.key];
    /* اولین برداشتِ **همین** تحویل خبر دارد؛ تکرارش (اثرانگشتی که ساعتِ بعد
       رسید) فقط ثبت می‌شود — دو «✅ آمد» برای یک مدل، یکی را دروغ می‌کند. */
    var first = !(prev && prev.ok && String(prev.drop || '') === String(d.md.at || ''));
    have[d.key] = { ok: 1, at: first ? nowStr_() : String(prev.at || nowStr_()),
                    drop: String(d.md.at || ''),
                    pth: Number(r.sizes && r.sizes.pth) || 0,
                    index: Number(r.sizes && r.sizes.index) || 0,
                    sha: r.verified ? 1 : 0 };
    try { props_().setProperty('VMODEL_HAVE', JSON.stringify(have)); } catch (eS) {}
    delete fail[d.key];
    try { props_().setProperty('VMODEL_FAIL', JSON.stringify(fail)); } catch (eF) {}
    /* «رسید» به صف، تا گیت‌هاب تکه‌ها را پاک کند — بی این، مدل تا سقفِ زمان
       عمومی می‌ماند. بخشِ ۳۳ پیش از این است، پس فراخوان رو به عقب است.
       `vintModelsForQueue_` برداشتِ بی‌اثرانگشت را **نمی‌نویسد** (۸.۴۲). */
    try { vintQueueModels_(have); }
    catch (eQ) { try { logLine_('«رسید»ِ مدل در صفِ گویندگان نوشته نشد: ' + eQ.message); } catch (eQ2) {} }
    if (!first) {
      if (r.verified && prev && prev.sha === 0) {
        try { logLine_('اثرانگشتِ مدلِ «' + d.key + '» حالا از درایو رسید و با تحویل یکی بود؛ ' +
                       'نسخهٔ موقتِ گیت‌هاب از این پس پاک‌شدنی است.'); } catch (eL0) {}
      }
      return;
    }
    var seeded = false;
    try { seeded = vbrSoulAutoAdd_(d.key); } catch (eA) { seeded = false; }
    var fold = String(CFG.VBR_FOLDER || 'مدل‌های صدا');
    var msg = '✅ مدلِ صدای «' + d.name + '» خودکار از گیت‌هاب به درایو آمد (پوشهٔ «' + fold + '»، ' +
              fa(Math.round((r.sizes.pth || 0) / 1048576)) + ' مگابایت' +
              (r.verified
                ? '، اثرانگشتش را خودِ درایو حساب کرد و با تحویل یکی بود).'
                : '، اندازه‌اش درست بود ولی اثرانگشتش هنوز از درایو نیامده). ' +
                  'تا آن نیامده، نسخهٔ گیت‌هاب پاک نمی‌شود؛ ساعتِ بعد دوباره سنجیده می‌شود.') +
              (r.moved && r.moved.length
                ? '\nمدلِ قبلیِ همین گوینده پاک نشد: به «' + fold + '/' +
                  String(CFG.VBR_MODEL_OLD_FOLDER || 'پیشین') + '» رفت.' : '') +
              '\nاصلِ مدل در artifactِ آموزش در گیت‌هاب هم تا ۹۰ روز می‌مانَد.' +
              (seeded ? '\nنمونهٔ آزمونش (داستانِ «ساعت‌ساز» با صدای او) در یکی دو ساعتِ آینده ' +
                        'ساخته و همین‌جا فرستاده می‌شود.' : '') +
              '\nروشن‌کردنِ ردیفش برای پادکست‌ها تصمیمِ شماست.';
    try { mailQueue_('گویندهٔ تازه', 'مدلِ «' + d.name + '» به درایو آمد', msg); } catch (eM) {}
    try { tgSend_(msg); } catch (eT) {}
    try { logLine_('مدلِ «' + d.key + '» از تحویلِ ' + d.md.at + ' در درایو نشست' +
                   (r.verified ? '' : ' (اثرانگشت هنوز نیامده)') + '.'); } catch (eL) {}
    return;
  }
  var cur = fail[d.key] && String(fail[d.key].drop) === String(d.md.at) ? fail[d.key] : { n: 0 };
  cur.n = (Number(cur.n) || 0) + 1;
  cur.why = String(r.why || 'نامعلوم').slice(0, 200);
  cur.at = nowStr_(); cur.drop = String(d.md.at || ''); cur.name = d.name;
  fail[d.key] = cur;
  try { props_().setProperty('VMODEL_FAIL', JSON.stringify(fail)); } catch (eF2) {}
  try { logLine_('مدلِ «' + d.key + '» برداشته نشد (' + cur.n + '): ' + cur.why); } catch (eL2) {}
  var max = Math.max(1, Number(CFG.VBR_MODEL_TRY_MAX) || 3);
  if (cur.n === max) {
    var hint = 'راهِ دستی تا وقتی تکه‌ها پاک نشده‌اند: از اجرای آموزشِ همین گوینده در گیت‌هاب ' +
               '(artifactِ «voice-' + d.key + '») دو فایل را بردارید و با این نام‌ها در پوشهٔ «' +
               String(CFG.VBR_FOLDER || 'مدل‌های صدا') + '» زیرِ OUTPUT بگذارید: «' + d.key +
               '.pth» و «' + d.key + '.index».';
    try {
      logSelfFinding_(getHub_(), {
        /* کلیدِ کوتاه: شناسهٔ ردیف بیش از ۲۴ نویسه را هش می‌کند، و آن‌وقت
           بستنِ ردیف با نامِ کلید در `answers` (۷٫۴۸) ممکن نیست. */
        priority: 'جدی', category: 'گویندهٔ تازه', key: 'vmodel-' + d.key,
        title: 'مدلِ «' + d.name + '» ' + cur.n + ' بار از گیت‌هاب به درایو نیامد',
        detail: 'آخرین علت: ' + cur.why + '. تحویل: ' + d.md.at + '. پس از سقفِ زمان، ' +
                'تکه‌ها از Release پاک می‌شوند.',
        instruction: 'علت را در `vbrResumableUpload_`/`vbrModelFetchOne_` پیدا کن (اسکوپِ درایو؟ ' +
                     'سقفِ اندازه؟ اثرانگشتِ ناهمخوان؟). ' + hint,
        owner: ROWNER_CODE
      });
    } catch (eF3) {}
    var m2 = '⚠️ مدلِ صدای «' + d.name + '» سه بار از گیت‌هاب به درایو نیامد. علت: ' + cur.why +
             '\n' + hint;
    try { mailQueue_('گویندهٔ تازه', 'مدلِ «' + d.name + '» به درایو نیامد', m2); } catch (eM2) {}
    try { tgSend_(m2); } catch (eT2) {}
  }
}

/**
 * یک گوینده: هر دو فایل، یکی‌یکی.
 *
 * فایلی که از قبل در پوشه هست فقط وقتی «همین مدل» است که **اثرانگشتِ
 * درایو**ش با تحویل یکی باشد — نه اندازه‌اش (۸.۴۲). `.pth`ِ RVC اندازه‌اش را
 * از معماری می‌گیرد، پس آموزشِ دوباره همان اندازه را دارد؛ با سنجهٔ اندازه،
 * مدلِ تازه هرگز بالا نمی‌رفت و نسخهٔ گیت‌هاب‌اش پس از «رسید» پاک می‌شد.
 * هم‌اندازه با اثرانگشتِ **نیامده** همان می‌مانَد ولی `verified` نمی‌گیرد —
 * بارگذاریِ دوباره برای چیزی که شاید همان است، بی‌دلیل یک فایلِ تکراری
 * می‌سازد، و ساعتِ بعد دوباره سنجیده می‌شود.
 *
 * فایلِ هم‌نامِ قدیمی فقط **پس از** وارسیِ فایلِ تازه کنار می‌رود — و به
 * «پیشین»، نه به سطل.
 */
function vbrModelFetchOne_(d) {
  var fold = vbrFolder_();
  var out = { ok: false, why: '', sizes: {}, verified: true, moved: [] };
  var kinds = ['pth', 'index'];
  for (var i = 0; i < kinds.length; i++) {
    var kind = kinds[i], spec = d.md[kind];
    if (!spec) continue;
    var name = d.key + '.' + kind;
    var size = Number(spec.size) || 0;
    var want = String(spec.sha256 || '').toLowerCase();
    var olds = [], it = fold.getFilesByName(name), same = null, sameSha = '';
    while (it.hasNext()) {
      var f = it.next();
      if (!same && size && Number(f.getSize()) === size) {
        var hs = String(vbrDriveMeta_(f.getId()).sha256Checksum || '').toLowerCase();
        if (!hs || !want || hs === want) { same = f; sameSha = hs; continue; }
      }
      olds.push(f);
    }
    if (same) {
      out.sizes[kind] = size;
      if (!(sameSha && want)) { out.verified = false; continue; }
      /* «همین» با اثرانگشت ثابت شد؛ هم‌نامِ دیگری که کنارش مانده، `getFilesByName`ِ
         پل ممکن است به‌جای آن بخوانَد — پس کنار می‌رود، نه پاک. */
      for (var j0 = 0; j0 < olds.length; j0++) {
        try { out.moved.push(vbrModelAside_(olds[j0])); } catch (eO0) {}
      }
      continue;
    }
    var up = vbrResumableUpload_(fold.getId(), name, spec);
    if (!up.ok) { out.why = name + ': ' + up.why; return out; }
    if (!up.shaChecked) out.verified = false;
    for (var j = 0; j < olds.length; j++) {
      try { out.moved.push(vbrModelAside_(olds[j])); } catch (eO) {}
    }
    out.sizes[kind] = up.size;
  }
  out.ok = !!out.sizes.pth;
  if (!out.ok && !out.why) out.why = 'فایلِ .pth در تحویل نبود';
  if (!out.ok) out.verified = false;
  return out;
}

/**
 * مدلِ قبلی به «پیشین»، با زمانِ کنار رفتن در نامش — هرگز به سطل.
 *
 * سطلِ درایو سی روز بعد خالی می‌شود، و مدلی که با آموزشِ تازه کنار رفت همان
 * است که اگر گوشِ او تازه را نپسندید باید برگردد. نامِ تازه عمداً دیگر
 * `<کلید>.pth` نیست: حتی اگر روزی کسی آن را به پوشهٔ اصلی برگرداند، پل آن را
 * با مدلِ زنده اشتباه نمی‌گیرد مگر آن‌که نامش را دستی پس بدهد.
 */
function vbrModelAside_(f) {
  var fold = vbrFolder_();
  var nm = String(CFG.VBR_MODEL_OLD_FOLDER || 'پیشین');
  var it = fold.getFoldersByName(nm);
  var sub = it.hasNext() ? it.next() : fold.createFolder(nm);
  var was = String(f.getName());
  var to = was + ' — کنار رفت ' + String(nowStr_()).slice(0, 16);
  f.setName(to);
  f.moveTo(sub);
  try { logLine_('مدلِ پیشینِ «' + was + '» به «' + nm + '» رفت (پاک نشد): ' + to); } catch (e) {}
  return to;
}

/**
 * ۱۳.۹ — مدلِ کنارگذاشتهٔ همین گوینده از «پیشین» (تازه‌ترین)، برای نمونهٔ مقایسه‌ای فقط.
 * او گفته بود مدلِ قدیمیِ گلدوز «شبیه‌تر» است (۹.۰۵)؛ بی این، مقایسه با آن فقط از حافظه بود.
 * نامِ فایل از `vbrModelAside_` می‌آید: «<کلید>.pth — کنار رفت yyyy-MM-dd HH:mm» — مرتب‌سازیِ رشته‌ای همان ترتیبِ زمان است.
 */
function vbrModelOld_(key) {
  var k = String(key || '').trim(), out = { ok: false, pth: '', index: '', ids: [], from: '', why: '' };
  if (!k) { out.why = 'کلیدِ گوینده خالی است'; return out; }
  var it = vbrFolder_().getFoldersByName(String(CFG.VBR_MODEL_OLD_FOLDER || 'پیشین'));
  if (!it.hasNext()) { out.why = 'پوشهٔ مدل‌های پیشین نیست'; return out; }
  var sub = it.next(), best = { pth: null, index: null }, nm = { pth: '', index: '' };
  var fs = sub.getFiles();
  while (fs.hasNext()) {
    var f = fs.next(), n = String(f.getName());
    for (var kind in best) {
      if (!Object.prototype.hasOwnProperty.call(best, kind)) continue;
      if (n.indexOf(k + '.' + kind + ' — کنار رفت') !== 0) continue;
      if (n > nm[kind]) { nm[kind] = n; best[kind] = f; }
    }
  }
  if (!best.pth) { out.why = 'مدلِ پیشینی برای «' + k + '» در «پیشین» نیست'; return out; }
  for (var kk in best) {
    if (!Object.prototype.hasOwnProperty.call(best, kk) || !best[kk]) continue;
    try { driveShareOn_(best[kk].getId()); } catch (eS) {}
    out[kk] = ytDlUrl_(best[kk].getId());
    out.ids.push({ id: best[kk].getId() });
  }
  out.from = nm.pth.replace(/^.*کنار رفت\s*/, '');
  out.ok = true;
  return out;
}

/** اندازه و اثرانگشتِ یک فایل از خودِ درایو — `{size, sha256Checksum}`؛ نبودنش `{}`. */
function vbrDriveMeta_(id, tok) {
  try {
    var mr = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) +
                               '?fields=size,sha256Checksum&supportsAllDrives=true',
                               { headers: { Authorization: 'Bearer ' + (tok || ScriptApp.getOAuthToken()) },
                                 muteHttpExceptions: true });
    if (mr.getResponseCode() !== 200) return {};
    return JSON.parse(mr.getContentText() || '{}') || {};
  } catch (e) { return {}; }
}

/**
 * بارگذاریِ ازسرگیری‌پذیرِ درایو، تکه‌به‌تکه از نشانی‌های تحویل.
 *
 * چرا این راه: `DriveApp.createFile` یک blob می‌خواهد و blob سقفِ ۵۰ مگابایت
 * دارد؛ مدل ۵۵ است. این API همان فایل را در چند درخواست می‌سازد و هیچ‌وقت
 * کلِ فایل در حافظه نیست. هر تکه همان `Blob`ِ پاسخِ دانلود است — به آرایهٔ
 * بایت تبدیل نمی‌شود، چون آرایهٔ ۳۲ میلیون‌عنصریِ جاوااسکریپت خودش حافظهٔ
 * اجرا را می‌خورد.
 *
 * `followRedirects: false` روی PUT حیاتی است: درایو برای «ادامه بده» کدِ
 * ۳۰۸ می‌دهد، و دنبال‌کردنش یعنی درخواستِ بعدی جای دیگری برود.
 */
function vbrResumableUpload_(folderId, name, spec) {
  var tok = ScriptApp.getOAuthToken();
  var total = Number(spec.size) || 0;
  var parts = spec.parts || [];
  if (!total || !parts.length) return { ok: false, why: 'تحویل اندازه یا تکه ندارد' };
  var sum = 0;
  for (var s0 = 0; s0 < parts.length; s0++) sum += Number(parts[s0].size) || 0;
  if (sum !== total) return { ok: false, why: 'جمعِ تکه‌ها (' + sum + ') با اندازهٔ فایل (' + total + ') نمی‌خوانَد' };
  var init = UrlFetchApp.fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true',
    { method: 'post', contentType: 'application/json; charset=UTF-8',
      payload: JSON.stringify({ name: name, parents: [String(folderId)],
                                mimeType: 'application/octet-stream' }),
      headers: { Authorization: 'Bearer ' + tok,
                 'X-Upload-Content-Type': 'application/octet-stream',
                 'X-Upload-Content-Length': String(total) },
      muteHttpExceptions: true });
  var c0 = init.getResponseCode();
  if (c0 !== 200) {
    return { ok: false, why: 'آغازِ بارگذاری: HTTP ' + c0 + ' ' +
             String(init.getContentText() || '').slice(0, 120) +
             (c0 === 403 ? ' — اسکوپِ درایو؟' : '') };
  }
  var hd = {};
  try { hd = init.getAllHeaders(); } catch (eH) { try { hd = init.getHeaders(); } catch (eH2) { hd = {}; } }
  var loc = hd.Location || hd.location || '';
  if (loc instanceof Array) loc = loc[0];
  if (!loc) return { ok: false, why: 'درایو نشانیِ نشستِ بارگذاری را نداد' };
  var off = 0, last = null;
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i] || {};
    var got = UrlFetchApp.fetch(String(p.url || ''), { muteHttpExceptions: true, followRedirects: true });
    if (got.getResponseCode() !== 200) {
      return { ok: false, why: 'تکهٔ ' + (i + 1) + ' از گیت‌هاب: HTTP ' + got.getResponseCode() };
    }
    var sz = Number(p.size) || 0;
    var end = off + sz - 1;
    var put = UrlFetchApp.fetch(String(loc), {
      method: 'put', contentType: 'application/octet-stream', payload: got.getBlob(),
      headers: { 'Content-Range': 'bytes ' + off + '-' + end + '/' + total },
      muteHttpExceptions: true, followRedirects: false });
    var c = put.getResponseCode();
    var lastPart = (i === parts.length - 1);
    if (lastPart ? (c !== 200 && c !== 201) : c !== 308) {
      return { ok: false, why: 'تکهٔ ' + (i + 1) + ' به درایو: HTTP ' + c + ' ' +
               String(put.getContentText() || '').slice(0, 100) };
    }
    off = end + 1;
    last = put;
  }
  var id = '';
  try { id = String((JSON.parse(last.getContentText() || '{}') || {}).id || ''); } catch (eJ) { id = ''; }
  if (!id) return { ok: false, why: 'درایو شناسهٔ فایلِ ساخته‌شده را نداد' };
  /* ══ اثرانگشت از خودِ درایو، نه از امید ══
     اندازهٔ درست با بایت‌های غلط هم ممکن است. `sha256Checksum` را درایو
     خودش از بایت‌هایی که نشسته حساب می‌کند. نبودنش رد نیست (گاهی دیر
     پر می‌شود) ولی گفته می‌شود؛ ناهمخوانی‌اش رد است. */
  var meta = vbrDriveMeta_(id, tok);
  var bad = '';
  if (meta.size != null && Number(meta.size) !== total) bad = 'اندازهٔ نشسته ' + meta.size + ' به‌جای ' + total;
  else if (meta.sha256Checksum && spec.sha256 &&
           String(meta.sha256Checksum).toLowerCase() !== String(spec.sha256).toLowerCase()) {
    bad = 'اثرانگشتِ نشسته با تحویل یکی نیست';
  }
  if (bad) {
    try { DriveApp.getFileById(id).setTrashed(true); } catch (eT) {}
    return { ok: false, why: bad + ' — فایل به سطل رفت' };
  }
  return { ok: true, id: id, size: total, sha: String(meta.sha256Checksum || ''),
           shaChecked: !!meta.sha256Checksum };
}

/** خطِ روزانهٔ مدل‌ها — فقط Script Properties، بی هیچ خواندنی (۷٫۶۳). */
function vbrModelStatus_() {
  var out = { fail: 0, recent: 0, line: '' };
  var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
  var fail = vbrModelPk_('VMODEL_FAIL'), have = vbrModelPk_('VMODEL_HAVE');
  var L = [];
  for (var k in fail) {
    if (!Object.prototype.hasOwnProperty.call(fail, k)) continue;
    out.fail++;
    L.push('⚠️ مدلِ «' + String(fail[k].name || k) + '» هنوز از گیت‌هاب به درایو نیامده (' +
           fa(fail[k].n) + ' تلاش): ' + String(fail[k].why || ''));
  }
  var miss = vbrModelPk_('VMODEL_MISSING');
  for (var mk in miss) {
    if (!Object.prototype.hasOwnProperty.call(miss, mk) || fail[mk]) continue;
    out.fail++;
    var mm = miss[mk] || {};
    var files = 'دو فایلِ «' + mk + '.pth» و «' + mk + '.index»';
    /* سه حالت و سه جملهٔ متفاوت (۸.۴۲): راهِ خودکار هنوز باز است، بسته شد
       چون artifact دیگر نیست، یا بسته شد چون بارها فرستاده شد و نرسید. جملهٔ
       یکسان برای هر سه یعنی او نمی‌فهمد کِی کارِ او شروع می‌شود. */
    var how = mm.gone
      ? 'artifactِ آموزشش هم دیگر در گیت‌هاب نیست (' + String(mm.redropWhy || '') + ') — اگر ' + files +
        ' جای دیگری هست در همان پوشه بگذارید، وگرنه این گوینده آموزشِ دوباره می‌خواهد'
      : (Number(mm.redrops) || 0) >= Math.max(1, Number(CFG.VBR_MODEL_REDROP_MAX) || 3)
        ? 'گیت‌هاب ' + fa(mm.redrops) + ' بار از artifactِ آموزش دوباره فرستاد و نرسید — علت در موتور است ' +
          '(یافتهٔ «vmodel-' + mk + '»)؛ تا آن درست شود، ' + files + ' را از artifactِ «voice-' + mk +
          '» دستی در همان پوشه بگذارید'
        : 'گیت‌هاب در نوبتِ بعدیِ گویندگان (هر ساعت) آن را خودکار از artifactِ آموزش دوباره می‌فرستد' +
          (mm.redropWhy ? ' — بارِ قبل نشد: ' + String(mm.redropWhy) : '') + '. اگر نیامد، ' + files +
          ' را از artifactِ «voice-' + mk + '» در همان پوشه بگذارید';
    L.push('⚠️ گویندهٔ «' + String(mm.name || mk) + '» آماده است ولی مدلش در «' +
           String(CFG.VBR_FOLDER || 'مدل‌های صدا') + '» نیست — ' + String(mm.why || '') + '. ' + how + '.');
  }
  var now = new Date().getTime();
  for (var h in have) {
    if (!Object.prototype.hasOwnProperty.call(have, h)) continue;
    var t = Date.parse(String(have[h].at || '').replace(' ', 'T'));
    if (isFinite(t) && now - t < 7 * 86400000) {
      out.recent++;
      L.push('مدلِ «' + h + '» خودکار به درایو آمد (' + String(have[h].at || '').slice(0, 10) + ')' +
             (have[h].sha === 0 ? '، اثرانگشتش هنوز از درایو نیامده و نسخهٔ گیت‌هاب تا آمدنش می‌مانَد' : '') + '.');
    }
  }
  out.line = L.join(' · ');
  return out;
}

/* ═══════════ نمونهٔ آزمونِ خودکار برای گویندهٔ تازه (۸.۴۱) ═══════════
 *
 * تا امروز نمونهٔ خودکار فقط برای گوینده‌هایی ساخته می‌شد که کسی دستی در
 * `VOICE_SOUL_SEED` نوشته بود — یعنی هر گویندهٔ تازه یک نسخهٔ کد می‌خواست، یا
 * تیک و دکمه. حالا هر گوینده‌ای که آماده شد **و** مدلش در «مدل‌های صدا»
 * هست، خودش به فهرست می‌آید: با تحویلِ خودکار (`vbrModelAfter_`)، یا اگر
 * مدل دستی گذاشته شد، با وارسیِ شبانه (`vbrSoulAutoScan_`). همان سدهای
 * `runVoiceSoulTest` برقرارند و هیچ‌کدام دور زده نمی‌شود.
 *
 * فهرست یک بار برای هر گوینده است و هرگز خودبه‌خود پاک نمی‌شود؛ تکرار را
 * همان سدِ صف می‌گیرد که `VOICE_SOUL_SEED` را می‌گیرد (۷٫۸۲: بی‌حالتِ تازه).
 */
var VBR_AUTO_SEED_TAG = 'نمونهٔ خودکارِ گویندهٔ تازه · مکث به اندازهٔ خودش';

function vbrSoulAutoAdd_(key) {
  if (CFG.VOICE_SOUL_AUTO === false) return false;
  var k = String(key || '').trim();
  if (!k) return false;
  var m = vbrModelPk_('VSOUL_AUTO');
  if (m[k]) return true;
  m[k] = nowStr_();
  try { props_().setProperty('VSOUL_AUTO', JSON.stringify(m)); } catch (e) { return false; }
  return true;
}

/** بذرها — یک تعریف برای زمان‌بند و انتخاب‌گر: دستیِ CFG، به‌علاوهٔ خودکار. */
function vbrSoulSeeds_() {
  /* ══ هویتِ نمونه مدل را هم دارد (۸.۴۳) ══
     نمونه با (گوینده، متن، برچسب) شناخته می‌شود (۷٫۸۶). مدلِ تازهٔ همان گوینده —
     آموزشِ دوباره — هیچ‌کدام را عوض نمی‌کند، پس نمونهٔ «ساعت‌ساز» با صدای تازه
     «قبلاً ساخته شده» حساب می‌شد و هرگز ساخته نمی‌شد؛ در حالی که خبرِ پایانِ آموزش
     همین را وعده می‌دهد. مُهرِ تحویلِ مدل (`VMODEL_HAVE`) به برچسب می‌چسبد — فقط
     وقتی اثرانگشتش تأیید شده — و بی تحویل (مدلِ دستی) برچسب همان می‌مانَد، پس
     امروز هیچ نمونهٔ تکراری‌ای ساخته نمی‌شود. همان قاعدهٔ ۷٫۸۶: «چیزی که برای
     سنجیدنِ یک پارامتر ساخته می‌شود، هویتش باید آن پارامتر را داشته باشد». */
  var have = vbrModelPk_('VMODEL_HAVE');
  var stamp = function (spk) {
    var h = have[String(spk || '').trim()];
    return (h && h.ok && h.sha !== 0 && h.drop) ? ' · مدلِ ' + String(h.drop).slice(0, 10) : '';
  };
  /* ۹.۶۳: نمونه‌ای که پایان‌های خبری‌اش بالارونده بود به او نمی‌رسد و از نو ساخته می‌شود — شمارِ بارِ ساخت به برچسب می‌چسبد
     تا هویتِ تازه داشته باشد (همان قاعدهٔ ۷٫۸۶). `tagBase` برچسبِ بی‌پسوند است: شمارنده با آن کلید می‌خورد. */
  var retry = vbrModelPk_('VSOUL_RETRY');
  var out = (CFG.VOICE_SOUL_SEED || []).map(function (sd) {
    var c = {};
    for (var k0 in sd) if (Object.prototype.hasOwnProperty.call(sd, k0)) c[k0] = sd[k0];
    var nR = Number(retry[String(sd.speaker || '').trim() + '|' + String(sd.tag || '')]) || 0;
    c.tagBase = String(sd.tag || '');
    c.tag = String(sd.tag || '') + (nR > 0 ? ' · بارِ ' + (nR + 1) : '') + stamp(sd.speaker);
    return c;
  });
  if (CFG.VOICE_SOUL_AUTO === false) return out;
  var cfg = {};
  for (var i = 0; i < out.length; i++) cfg[String((out[i] || {}).speaker || '').trim()] = 1;
  var auto = vbrModelPk_('VSOUL_AUTO');
  var keys = Object.keys(auto).sort();
  for (var j = 0; j < keys.length; j++) {
    if (cfg[keys[j]]) continue;              // دستی برنده است — برچسبش را او گذاشته
    out.push({ speaker: keys[j], show: 'آزمون', ep: 'ساعت‌ساز', text: 'ساعت‌ساز',
               tag: VBR_AUTO_SEED_TAG + stamp(keys[j]), auto: 1 });
  }
  return out;
}

/** شبانه: گویندهٔ آماده‌ای که مدلش (دستی یا خودکار) در درایو هست. */
function vbrSoulAutoScan_(doc) {
  var n = 0;
  if (CFG.VOICE_SOUL_AUTO === false) return n;
  var sp = doc && doc.speakers;
  if (!sp || typeof sp !== 'object') return n;
  var auto = vbrModelPk_('VSOUL_AUTO'), cfg = {};
  var seeds = CFG.VOICE_SOUL_SEED || [];
  for (var i = 0; i < seeds.length; i++) cfg[String((seeds[i] || {}).speaker || '').trim()] = 1;
  var fold = null;
  for (var k in sp) {
    if (!Object.prototype.hasOwnProperty.call(sp, k)) continue;
    var s = sp[k] || {};
    if (String(s.stage || '') !== 'آماده' || s.preexisting || auto[k] || cfg[k]) continue;
    if (!fold) fold = vbrFolder_();
    if (fold.getFilesByName(k + '.pth').hasNext() && vbrSoulAutoAdd_(k)) n++;
  }
  return n;
}

/** فایل‌های صوتیِ یک قسمت، مرتب — همان تعریفی که بخشِ ۲۷ دارد. */
function vbrAudio_(folderId) {
  var out = [];
  try {
    var fold = DriveApp.getFolderById(String(folderId));
    /* ══ همان تعریفِ بخشِ ۲۷، نه یک تعریفِ دوم ══
       `ytAudioParts_` ترتیب را از **نام** می‌خوانَد نه از اندازه یا ترتیبِ
       درایو، و مجموعهٔ ناقص را رد می‌کند — چون نیمِ یک قسمت که منتشر شود
       مثلِ یک قسمتِ دیرشده برگشت‌پذیر نیست (۶٫۱). ساختنِ تعریفِ دومِ
       «صوتِ کاملِ قسمت» یعنی روزی یکی از آن دو بی‌صدا کهنه می‌شود.
       کلیدش `parts` است؛ نسخهٔ اولِ همین تابع `files` خواند و هر درخواست
       با «فایلِ صوتی‌ای نیست» رد می‌شد — آزمون گرفتش. */
    var got = ytAudioParts_(fold);
    var list = (got && got.parts) || [];
    for (var i = 0; i < list.length; i++) {
      out.push({ id: list[i].getId(), name: list[i].getName() });
    }
  } catch (e) {}
  return out;
}

/**
 * این قسمت با شیوهٔ خواندنِ **همین** گوینده خوانده شده بود؟
 *
 * ══ چرا این پرسش وجود دارد (۷٫۷۳) ══
 * صاحبِ برنامه قسمتِ ۴۹ را کامل شنید و گفت «مثل کسی می‌خواند که متوجه
 * نیست چه می‌خواند و فقط صدایش مثلِ رضوی است». درست بود، و علتش ساختاری
 * است نه کیفی: RVC **رنگ** را عوض می‌کند و هیچ تصمیمی دربارهٔ مکث و کشش
 * و دامنه نمی‌گیرد. آن‌ها ورودیِ این مدل‌اند، نه خروجی‌اش (۷٫۳۴) — و از
 * خوانشِ جمینای می‌آیند، یعنی از بخشِ ۳۲.
 *
 * صوتِ قسمتِ ۴۹ ماه‌ها پیش و با خوانشِ عادی ساخته شده بود. پس پل رنگ را
 * درست گذاشت و روحی نبود که بگذارد. و تلگرام همان را «قسمت ۴۹ با صدای
 * رضوی» نامید — ادعایی که نیمی‌اش درست بود و **هیچ‌کجا گفته نشد**. همان
 * شکلِ ۷٫۲۴: ادعای کمی-نادرست از بی-ادعا بدتر است، چون کسی دوباره
 * وارسی‌اش نمی‌کند.
 *
 * ══ و «نامعلوم» ≠ «نه» ══
 * قسمت‌های پیش از ۷٫۷۳ `__persona` را در پروندهٔ خود ندارند، چون تا این
 * نسخه هیچ‌جا نوشته نمی‌شد. نبودنِ نشانه یعنی نمی‌دانیم، و هشداری که برای
 * حالتِ سالم هم بلند شود، همان هشداری است که خوانده نمی‌شود (۷٫۴۰).
 */
/**
 * برچسبِ ردیف برای نمونهٔ «رنگ و روح» — و **چرا از خودِ کار پرسیده می‌شود**.
 *
 * ══ ۷٫۷۹ ══
 * تا اینجا `soul: 'روح'` ثابت نوشته می‌شد، چون این مسیر همین حالا متن را با
 * شیوهٔ خواندنِ خودِ گوینده می‌خوانَد. ادعا درست بود **به شرطی که دستورِ لحن
 * به مدل برسد** — و ۲۷ سپتامبر نرسید: مدلِ صوتی قالبش را نپذیرفت و
 * `ttsCue.on` خاموش شد. ثابت‌نویسیِ «روح» یعنی ادعایی که هیچ ورودی ندارد،
 * و ادعای بی‌ورودی همیشه بالاخره دروغ می‌شود.
 *
 * سدِ اصلی بالاتر است (اگر لحن خاموش باشد نمونه ساخته نمی‌شود). این تابع
 * حالتِ دومی را می‌گیرد: لحن **وسطِ ساخت** خاموش شود. آن‌وقت ردیف باید
 * «رنگ‌تنها» برود، وگرنه کپشنِ تلگرام و سطرِ روزانه چیزی می‌گویند که نشد.
 */
/** مهرِ «آخرین باری که یک تکه بی‌دستور ساخته شد» — رشته، یا خالی. */
function ttsCueDropAt_() {
  try { return String(props_().getProperty(PK.TTS_CUE_DROP_AT) || ''); } catch (e) { return ''; }
}

/* ══ و شاهدِ نشانه‌ها روی **ردیف**، نه در پیامِ پنجره‌ای که کسی نمی‌بیند (۸٫۱۴) ══
   ۸٫۱۰ این را درست نوشت: «آنچه در نمونه نیست، به نام گفته می‌شود … سکوت
   این‌جا یعنی او چهار دقیقه گوش می‌دهد و خیال می‌کند دربارهٔ گیومه قضاوت
   کرده، در حالی که گیومه‌ای نبوده.» و همان جمله را در `say()` گذاشت — یعنی
   در پنجرهٔ دکمهٔ منو.

   ولی از ۷٫۸۲/۷٫۸۴ آن دکمه **دیگر راهِ اصلی نیست**: نمونه را `VOICE_SOUL_SEED`
   هر روز خودش زمان‌بندی می‌کند و هیچ انسانی پنجره‌ای باز نمی‌کند. پس آن
   جمله به هیچ‌کس نمی‌رسید — عیناً ۷٫۶۲: درمانی که روی راهی گذاشته شده که
   پیموده نمی‌شود. و شاهدش با پایانِ اجرا می‌مُرد (۷٫۴۴).

   مدرکِ واقعیِ ۱ اکتبر: ردیفِ «نمونهٔ روح — razavi · نشانه‌گذاریِ لحن:53»
   با `soul: رنگ‌تنها` بسته شد، یعنی `marks` دروغ نبود — **خالی** بود: متنِ
   نمونه‌ای که نامش «نشانه‌گذاریِ لحن» است به سقفِ `SPEAK_PROSODY_MIN` نرسید،
   و هیچ‌جا — نه ردیف، نه کپشن — این را نگفت. فایل با همان نام رفت.

   پس عدد و پوشش روی ردیف می‌نشینند و از آن‌جا به کپشنِ تلگرام می‌روند، چون
   او همان‌جا می‌شنود نه در درایو (۷٫۶۸/۵٫۹۰). و `why` دلیلِ نگرفتنِ ترمیم را
   می‌آورد تا فردا علت در صف باشد، نه در حافظهٔ یک اجرا. */
function vbrSoulTag_(cueBefore, label, dropBefore, marks, cover, rich, why) {
  var ev = {};
  if (cover) {
    ev.markHave = (cover.have && cover.have.length) ? cover.have.join(' · ') : '';
    ev.markMiss = (cover.miss && cover.miss.length) ? cover.miss.join(' · ') : '';
  }
  if (rich != null && isFinite(Number(rich))) ev.markRich = Number(rich);
  if (why) ev.markWhy = String(why);
  var fin = function (soul, soulWhy) {
    var r = { label: label, soul: soul, soulWhy: soulWhy };
    for (var k in ev) {
      if (Object.prototype.hasOwnProperty.call(ev, k)) r[k] = ev[k];
    }
    return r;
  };
  var now = null;
  try { now = ttsCueStatus_(); } catch (e) { now = null; }
  var onBefore = !(cueBefore && cueBefore.ok === false);
  var onNow = !(now && now.ok === false);
  /* ══ و شاهدِ رویداد، نه فقط پرچم (۷٫۸۹) ══
     قالبِ پیشوندی یعنی پرچم می‌تواند درست بماند در حالی که تکه‌ای واقعاً
     بی‌دستور ساخته شده. اگر مهرِ «دور انداخته شد» بینِ شروع و پایانِ همین
     ساخت عوض شده باشد، این نمونه رنگ‌تنهاست، هر چه پرچم بگوید. */
  var dropped = false;
  try { dropped = ttsCueDropAt_() !== String(dropBefore == null ? '' : dropBefore); }
  catch (eD) { dropped = false; }
  if (onBefore && onNow && !dropped) {
    return fin('روح', 'همین حالا با شیوهٔ خواندنِ خودش خوانده شد');
  }
  var how = (dropped ? 'دستورِ لحن در ساختِ دستِ‌کم یک تکه دور انداخته شد'
                    : 'دستورِ لحن وسطِ ساخت خاموش شد') +
            ((now && now.model) ? ' (مدلِ «' + now.model + '»)' : '');
  /* ══ حالتِ سوم، چون دو تا دیگر هیچ‌کدام راست نبودند (۸٫۰۹) ══
     «رنگ‌تنها» یعنی هیچ‌چیز لحن را نبرده؛ ولی اگر متن نشانهٔ لحن داشته
     باشد، لحن از همان‌جا رفته و «رنگ‌تنها» دروغ است — از آن سمتی که ۷٫۷۹
     دربارهٔ «روح» هشدار داد. و «روح» هم نیست، چون کارتِ شیوهٔ خواندن به
     مدل نرسید. پس نامِ خودش را دارد، و در کپشن هم دیده می‌شود. */
  if (marks) {
    return fin('لحن از نشانه‌ها',
               how + '؛ ولی متن نشانه‌گذاریِ لحن دارد، پس لحن از ' +
               'نشانه‌های متن می‌آید نه از کارتِ شیوهٔ خواندن');
  }
  return fin('رنگ‌تنها',
             how + '؛ بخشی از این نمونه بی شیوهٔ خواندن ساخته شده');
}

function vbrSoul_(folderId, speakerKey) {
  var out = { state: 'نامعلوم', why: 'پروندهٔ قسمت خوانده نشد' };
  var meta = null;
  try {
    meta = ytEpisodeMeta_(DriveApp.getFolderById(String(folderId)));
  } catch (e) {
    out.why = 'پوشهٔ قسمت باز نشد: ' + String((e && e.message) || e).slice(0, 60);
    return out;
  }
  if (!meta || !meta.ep) return out;
  var ep = meta.ep;
  if (typeof ep.__persona === 'undefined') {
    out.why = 'این قسمت پیش از ثبتِ شیوهٔ خواندن ساخته شده؛ معلوم نیست';
    return out;
  }
  var p = ep.__persona;
  if (!p || !String(p.key || '').trim()) {
    out.state = 'رنگ‌تنها';
    out.why = 'با خوانشِ عادی خوانده شده، نه با شیوهٔ خواندنِ او';
    return out;
  }
  if (String(p.key) === String(speakerKey || '')) {
    out.state = 'روح';
    out.why = 'با شیوهٔ خواندنِ خودش خوانده شده';
    return out;
  }
  out.state = 'رنگ‌تنها';
  out.why = 'با شیوهٔ خواندنِ «' + String(p.name || p.key) + '» خوانده شده';
  return out;
}

/**
 * یک قسمت را به صف بگذار.
 *
 * ══ سقف چه چیزی را می‌شمرد (درسِ ۶٫۳۷) ══
 * «منتظرِ ساخت» و «منتظرِ برداشت» دو چیزند. سقفی که دومی را هم بشمرد،
 * وقتی برداشت یک بار شکست بخورد **برای همیشه** صف را قفل می‌کند و از
 * بیرون همه‌چیز سالم به نظر می‌رسد. این سقف فقط ردیف‌هایی را می‌شمرد که
 * هنوز خروجی‌شان ساخته نشده.
 */
/** شمارهٔ قسمتِ واقعی (فقط رقم)، نه «۷۳-۹-نمونه» یا برچسبِ دیگر (۹.۳۶). */
function vbrRealEp_(ep) { return /^\d+$/.test(String(ep == null ? '' : ep).trim()); }

/**
 * نقشهٔ گفتار و موسیقیِ قسمت برای رانرِ پل (۹.۳۶) — از `_times.json`ِ خودِ پوشه: `[[آغاز, پایان, 't'|'m'], …]`.
 * «آهنگِ شروع با قسمتِ اصلی هم افتضاح داغون بود»: پل کلِ فایل را — موسیقی هم — از RVC می‌گذراند، و زیروبمِ ورودی را هم
 * روی کلِ فایل (موسیقی هم) می‌سنجید. رانر حالا موسیقی را دست‌نخورده برمی‌گرداند و گام را **برای هر گروهِ صدا** از همان
 * تکه‌های گفتار می‌سنجد — «از همه جا» چند گوینده دارد، زن و مرد، و یک گامِ واحد یکی را درست و دیگری را خراب می‌کرد.
 * تکه‌های گفتار جدا می‌مانند (هر تکه ممکن است گویندهٔ دیگری باشد)؛ موسیقیِ پشتِ‌هم یکی می‌شود. نبودِ `_times.json` ⇒ [] و
 * رانر همان راهِ قدیم را می‌رود (گفته می‌شود، بی‌صدا نه).
 */
function vbrSegs_(folderId) {
  var tj = null;
  try { tj = epTimesRead_(DriveApp.getFolderById(String(folderId))); } catch (e) { tj = null; }
  if (!tj) return [];
  var secs = Number(tj.secs) || 0;
  var T = (tj.times || []).slice().sort(function (a, b) { return Number(a.i) - Number(b.i); });
  var out = [];
  for (var m = 0; m < T.length; m++) {
    var a = Number(T[m].at) || 0, b = (m + 1 < T.length) ? Number(T[m + 1].at) : secs;
    if (!(b > a)) continue;
    var k = T[m].k === 'm' ? 'm' : 't';
    var last = out[out.length - 1];
    if (k === 'm' && last && last[2] === 'm' && Math.abs(last[1] - a) < 0.05) { last[1] = Math.round(b * 100) / 100; continue; }
    out.push([Math.round(a * 100) / 100, Math.round(b * 100) / 100, k]);
  }
  return out.length > 600 ? [] : out;
}

function vbrAsk_(show, epNum, folderId, speaker, title, opts) {
  if (CFG.VBR_ON === false) return { ok: false, why: 'پل خاموش است' };
  var key = String(show) + ':' + String(epNum);
  var d = vbrRead_();
  for (var i = 0; i < d.items.length; i++) {
    if (String(d.items[i].key) === key) return { ok: false, why: 'قبلاً خواسته شده' };
  }
  var map = vbrMapCached_();
  var pend = 0;
  for (var j = 0; j < d.items.length; j++) {
    var x = d.items[j];
    if (String(x.status || '') !== 'در انتظار') continue;
    if (map && map[String(x.key)] && map[String(x.key)].url) continue;   // ساخته شده
    pend++;
  }
  var cap = Math.max(1, Number(CFG.VBR_MAX) || 4);
  if (pend >= cap) return { ok: false, why: 'صف پر است (' + pend + ')' };

  var mdl = vbrModel_(speaker);
  if (!mdl.ok) return { ok: false, why: mdl.why };
  /* ══ گام، به ازای هر گوینده (۷٫۸۱) ══
     تا امروز `CFG.VBR_PITCH` سراسری بود: عددی که برای رضوی سنجیده شد، روی
     هر کسی. گلدوز با آن −۱۲ عددِ ۰٫۵۵۶ گرفت و با گامِ ۰، ۰٫۷۸۶ — یعنی
     «اصلا مثل خودش نیست» از همین یک عدد می‌آمد. `src` هم ذخیره می‌شود،
     چون «پیش‌فرض» یعنی این گام برای این آدم هرگز سنجیده نشده و ردیف باید
     بتواند همین را بگوید. یک خواندنِ شیت اینجا هزینه نیست: `vbrModel_` و
     `vbrAudio_` هر دو پوشهٔ درایو را می‌گردند و این تابع شبی چند بار
     صدا زده می‌شود، نه روی مسیرِ داغ (۷٫۶۳/۷٫۷۲). */
  var pit = personaPitch_(speaker);
  var au = vbrAudio_(folderId);
  if (!au.length) return { ok: false, why: 'فایلِ صوتی‌ای در پوشهٔ قسمت نیست' };

  var row = { key: key, show: String(show), ep: String(epNum),
              title: String(title || ''), folderId: String(folderId || ''),
              speaker: String(speaker), tries: 0, at: nowStr_(),
              status: 'در انتظار',
              model: { pth: mdl.pth, index: mdl.index },
              params: { pitch: pit.pitch,
                        /* پیش‌فرضِ اینجا باید با `CFG` یکی باشد: اگر
                           روزی آن کلید نباشد، این خط بی‌صدا همان ۱٫۰ را
                           برمی‌گرداند که ۷٫۷۰ عمداً کنارش گذاشت. دو عدد
                           در دو جا که کسی با هم نسنجیده باشد — ۷٫۳۰/۷٫۳۱. */
                        indexRate: String(CFG.VBR_INDEX_RATE || '1.0'),
                        protect: String(CFG.VBR_PROTECT || '0.33') },
              pitchSrc: pit.src,
              audio: [] };
  /* گامِ بالا پشتیبان است؛ اگر هدف هست، گردش‌کار گام را از زیروبمِ خودِ
     ورودی حساب می‌کند (۸٫۲۴). */
  if (pit.targetHz) row.params.targetHz = String(pit.targetHz);
  /* ══ و هدف از ضبط‌های خودِ گوینده، وقتی CFG چیزی نگفته (۸.۳۷) ══
     کارتِ سبک زیروبمِ او را می‌سنجد و از ۸.۳۷ در `docs/voices.json` نگه
     می‌دارد. گلدوز هفته‌ها با گامِ ثابت ساخته شد در حالی که عددش در سیاههٔ
     همان اجرا بود. دستِ او در ردیف هنوز برنده است (۷٫۸۱). */
  else if (pit.src !== 'ردیفِ خودش') {
    var hz = vbrStyleHz_(speaker);
    if (hz) {
      row.params.targetHz = hz;
      row.pitchSrc = 'خودکار، هدف ' + hz + ' هرتز (زیروبمِ ضبط‌های خودش)';
    }
  }
  for (var a = 0; a < au.length; a++) {
    try { driveShareOn_(au[a].id); } catch (eA) {}
    row.audio.push({ id: au[a].id, name: au[a].name, url: ytDlUrl_(au[a].id) });
  }
  row.shared = true;
  try { var sg = vbrSegs_(folderId); if (sg.length) row.segs = sg; } catch (eSg) {}
  var o = opts || {};
  /* ۱۵.۱۰ — مبنای گوینده (`VBR_SPK_BASE`): «نمونهٔ مقایسهٔ درسِ ۷۴ از «ب» بهتر بود — مبنای بهبودِ گلدوز همان باشد». هر چه بذرِ
     نمونه صریح نگفته، از مبنا می‌آید؛ پس قسمت‌های واقعی (وقتی VBR_EP_HOLD برداشته شود) و نمونه‌های بعدی با همان تنظیمِ ۲۷ اکتبر
     ساخته می‌شوند، نه با گامِ خودکار و بی «خ» نرم. باندِ بالای «ب» (`hb`) در مبنا نیست — او همان را کم‌تر پسندید. */
  var base = (CFG.VBR_SPK_BASE || {})[String(speaker)] || null;
  if (base) {
    o = JSON.parse(JSON.stringify(o));
    if ((o.pitchFix == null || String(o.pitchFix) === '') && base.pitchFix != null) o.pitchFix = String(base.pitchFix);
    if (!o.cueFix && base.cueFix) o.cueFix = base.cueFix;
    if (!o.hx && base.hx) o.hx = base.hx;
    if (!o.qNoRetry && base.qNoRetry) o.qNoRetry = true;
    row.base = String(base.from || 'مبنا');
  }
  /* ۱۲.۹: گامِ ثابتِ نمونه — گامِ خودکار (و هدفِ هرتز) کنار می‌رود، پس سدِ «خروجی دور از هدف» هم نیست؛ فقط از بذرِ نمونه. */
  if (o.pitchFix != null && String(o.pitchFix) !== '') {
    row.params.pitch = String(o.pitchFix);
    delete row.params.targetHz;
    row.pitchSrc = 'ثابتِ نمونه: ' + String(o.pitchFix) + ' نیم‌پرده (بی گامِ خودکار)';
    row.pitchFix = String(o.pitchFix);
  }
  if (o.cueFix) row.cueFix = String(o.cueFix).slice(0, 160);
  /* ۱۳.۱: آستانه‌های وارسیِ کیفیت (رانر می‌سنجد و یک بار با صافیِ قوی‌تر از نو می‌سازد)؛ «بی پردازش» ساختِ دوباره ندارد. */
  row.params.qCrackPerMin = String(CFG.VBR_Q_CRACK_PER_MIN || 2.5);
  row.params.qJitterSt = String(CFG.VBR_Q_JITTER_ST || 0.18);
  row.params.qShimmerDb = String(CFG.VBR_Q_SHIMMER_DB || 2.8);   // ۱۳.۲
  vbrBaseCaps_(row);                                             // ۲۳.۰
  if (o.qNoRetry) row.qNoRetry = true;
  /* ۱۳.۵: «کمی بم‌تر ولی همان گلدوز» — جابه‌جاییِ نیم‌پرده (کسری مجاز) نسبت به گامِ همین نمونه، فقط نمونه؛ رانر از همان مبدأ می‌سازد. */
  if (o.pitchAlt) row.params.pitchAlt = String(o.pitchAlt).replace(/[^0-9.,+\-]/g, '').slice(0, 40);
  /* ۱۳.۹: «Charon خام، مدلِ قدیمیِ گلدوز، بهترین نسخهٔ تازه، و بی تبدیل/تبدیلِ ملایم‌تر» — همه از همان مبدأ در همان اجرا،
     تا تفاوت از خواندنِ تازهٔ جمینای نیاید. فقط نمونه. نبودِ مدلِ پیشین ردیف را نمی‌اندازد؛ فقط آن نسخه نیست و گفته می‌شود. */
  if (o.variants) {
    row.variants = String(o.variants).replace(/[^a-z0-9.,:\/]/gi, '').slice(0, 80);
    if (/(^|,)old(,|$)/.test(row.variants)) {
      var mo = vbrModelOld_(speaker);
      if (mo.ok) row.modelOld = { pth: mo.pth, index: mo.index, from: mo.from, ids: mo.ids };
      else row.modelOldWhy = mo.why;
    }
  }
  /* برچسبِ نمایشی، وقتی این ردیف «خودِ قسمت» نیست بلکه نمونه‌ای از آن است
     (۷٫۷۴). بی آن، فایل و کپشنِ تلگرام «قسمت ۴۹ با صدای …» می‌شدند برای
     چیزی که چهار دقیقه از آن قسمت است — همان ادعای نیمه‌ای که این نسخه و
     نسخهٔ پیش هر دو دربارهٔ آن نوشته‌اند. */
  if (o.label) row.label = String(o.label);
  /* رنگ و روح، و کدامش را این ردیف می‌آورد (۷٫۷۳). اینجا سنجیده می‌شود نه
     سرِ تحویل: پروندهٔ قسمت همین حالا در دسترس است و ماه‌ها بعد ممکن است
     نباشد — و اگر سرِ تحویل خوانده شود، یک خطای گذرا ادعا را بی‌صدا به
     «نامعلوم» تنزل می‌دهد. */
  /* ══ رنگِ ضبط‌های خودِ گوینده (۹.۰۵) ══ چند ضبطِ او موقتاً «هرکس با لینک» می‌شوند — همان راهِ صوتِ
     قسمت، و همان `vbrUnshare_` پس می‌گیردشان. نبودِ مرجع ردیف را نمی‌سازد: نمونه‌ای با برچسبِ «رنگِ
     ضبط‌های قدیم» که آن رنگ را ندارد، ادعای نیمه است. */
  if (o.colour) {
    var cr = vbrColourRefs_(speaker, o.colour);
    if (!cr.length) return { ok: false, why: 'ضبطِ مرجعی برای رنگِ «' + o.colour + '» پیدا نشد' };
    row.colour = { from: String(o.colour), refs: [] };
    for (var c = 0; c < cr.length; c++) {
      try { driveShareOn_(cr[c]); } catch (eC) {}
      row.colour.refs.push({ id: cr[c], url: ytDlUrl_(cr[c]) });
    }
  }
  /* ══ شنیدنِ ورودی و خروجی، و یک تبدیلِ دوم (۹.۱۱) ══ «آنجا» aonja و «زمان» zamoan شنیده شد و از این‌جا
     نمی‌شد گفت خطا از خواندنِ جمینای است یا از تبدیل: صوتِ پیش از تبدیل بزرگ‌تر از آن است که بیرون از
     رانر خوانده شود. پس رانر خودش هر دو را می‌شنود (`voicebridge.hearCompare`) و برای نمونه یک تبدیلِ دوم با
     `index_rate`ِ پایین‌تر هم می‌سازد — تصمیمِ عدد با گوشِ صاحبِ برنامه است (۷٫۷۳)، نه با کد. */
  /* ۹.۲۳: «p0.15» = تبدیلِ دوم با `protect`ِ دیگر («ه» ⇐ «خ» از محافظِ همخوانِ بی‌واک است)، وگرنه index_rate. */
  /* ۹.۲۴: «nc» = نسخهٔ دوم همان تبدیل بی رنگ (سنجشِ «ه» ⇐ «خ» با و بی همسان‌سازیِ طیف). */
  if (o.ab) row.ab = String(o.ab) === 'nc' ? { nocolour: true } : String(o.ab) === 'uv' ? { uv: true } :
                     (/^p/.test(String(o.ab)) ? { protect: String(o.ab).slice(1) } : { indexRate: String(o.ab) });
  if (o.soul) { row.soul = String(o.soul); row.soulWhy = String(o.soulWhy || ''); }
  else {
    try {
      var sl = vbrSoul_(folderId, speaker);
      row.soul = sl.state; row.soulWhy = sl.why;
    } catch (eSl) { row.soul = 'نامعلوم'; row.soulWhy = 'سنجیده نشد'; }
  }
  /* ══ شاهدِ نشانه‌های لحن، اگر این ردیف نمونه‌ای است که آن را سنجیده (۸٫۱۴) ══
     حضورشان شرط است نه همیشگی: ردیفِ «خودِ قسمت» چنین سنجشی ندارد و نوشتنِ
     رشتهٔ خالی روی آن یعنی کپشن هر شب دربارهٔ چیزی حرف بزند که سنجیده نشده —
     و «نسنجیده» با «نبودن» یکی نیست (۸٫۰۵). */
  if (o.spanLine) row.spanLine = String(o.spanLine).slice(0, 260);
  if (o.speedLine) row.speedLine = String(o.speedLine).slice(0, 400);   // ۹.۶۳
  if (o.srcId) row.srcId = String(o.srcId);
  if (o.srcVoice) row.srcVoice = String(o.srcVoice);
  if (o.hx) row.hx = (o.hx === 'soft') ? 'soft' : true;   // ۱۳.۳: «soft» = نرم‌کردنِ «خ» در خودِ صدا، بی وصلهٔ جمینای
  /* ۱۱.۴: زیروبمِ هر تکه — آزمایشی. نمونه با پرچمِ بذر؛ قسمت‌ها فقط وقتی `VBR_SEG_PITCH` روشن شود (پیش‌فرض خاموش، تا او بشنود). */
  if (o.segPitch || CFG.VBR_SEG_PITCH === true) row.segPitch = true;
  /* ۱۲.۵: سقفِ اوج (نیم‌پرده بالای هدفِ گوینده) — فقط از بذرِ نمونه؛ هیچ قسمتی این را نمی‌گیرد. */
  if (Number(o.f0cap) > 0) row.f0cap = Number(o.f0cap);
  if (o.tagBase) row.tagBase = String(o.tagBase);
  if (o.markHave != null || o.markMiss != null) {
    row.markHave = String(o.markHave == null ? '' : o.markHave);
    row.markMiss = String(o.markMiss == null ? '' : o.markMiss);
    if (o.markRich != null) row.markRich = Number(o.markRich);
    if (o.markWhy) row.markWhy = String(o.markWhy);
  }
  d.items.push(row);
  if (!vbrSave_(d)) return { ok: false, why: 'صف ذخیره نشد' };
  /* ══ رانر همان لحظه راه می‌افتد، نه با cronِ گیت‌هاب (۹.۰۸) ══ همان درسِ ۸.۵۸ برای رندر: cronِ «هر دو
     ساعت» در عمل هر ۴ تا ۶ ساعت زد (۱۵ اکتبر: ۰۴:۲۴ و بعد هیچ تا ظهر) و نمونهٔ رنگیِ گلدوز ساعت‌ها در صف ماند. */
  try { ghKick_(String(CFG.GH_VBR_WF || 'voice-bridge.yml'), 'ردیفِ تازه در صفِ پل: ' + key); } catch (eK) {}
  return { ok: true, key: key, parts: row.audio.length };
}

/**
 * شناسهٔ صف همان است که گردش‌کار دنبالش می‌گردد؟
 *
 * این تله دو بار در این مخزن افتاده (`ytQueueIdOk_`, `vintQueueIdOk_`) و
 * شکلش هر بار یکی است: فایل پاک و دوباره ساخته می‌شود، `putOutJson_`
 * شناسهٔ تازه می‌دهد، گردش‌کار همچنان کهنه را می‌خوانَد، و **هیچ خطایی
 * بلند نمی‌شود** — صف پر است و هیچ قسمتی تبدیل نمی‌شود. دو بار کافی
 * است؛ این یکی از روزِ اول وارسی می‌شود.
 *
 * «نشد» ≠ «عوض شد»: اگر پوشه خوانده نشود یا فایل هنوز ساخته نشده باشد،
 * این یک اتهام نیست.
 */
function vbrQueueIdOk_() {
  var want = String(CFG.VBR_QUEUE_ID || ''), got = '';
  if (!want) return { ok: true, want: '', got: '' };
  try {
    var it = outFolder_().getFilesByName(vbrFileName_());
    if (it.hasNext()) got = it.next().getId();
  } catch (e) { return { ok: true, want: want, got: '' }; }
  if (!got) return { ok: true, want: want, got: '' };
  return { ok: got === want, want: want, got: got };
}

/**
 * صفِ پل در درایو «هرکس با لینک» هست؟ — و اگر نیست، همین‌جا باز می‌شود.
 *
 * ══ چرا این لازم شد، یک روز بعد از اینکه قرینه‌اش را ساختم (۷٫۳۹) ══
 * ۷٫۳۳ همین را برای صفِ **گویندگان** ساخت، با این جمله در توضیحش:
 * «تشخیص و اصلاح به یک مسیرِ بسته گره خورده بودند». بخشِ ۳۶ را روزِ بعد
 * نوشتم و همان گره را دوباره ساختم — و این بار سفت‌تر:
 *
 * `vbrSave_` تنها جایی است که اشتراک را باز می‌کند، و فقط از دو راه
 * صدا زده می‌شود: `vbrAsk_` که **گویندهٔ روشن** لازم دارد، و
 * `vbrIngest_` که **ردیفِ موجود** لازم دارد. یعنی تا وقتی صاحبِ برنامه
 * ردیفی را روشن نکرده، صف هرگز باز نمی‌شود و هر اجرای گردش‌کار تا ابد
 * قرمز می‌مانَد — بی آنکه موتور جایی بگوید چرا.
 *
 * و هیچ نگهبانی نمی‌گرفتش: `vbrStuckCheck_` شرطش `waiting > 0` است و
 * صفِ خالی ساختاراً از آن دروازه رد نمی‌شود. یعنی **دقیقاً در حالتی که
 * هشدار لازم است، خاموش بود** — همان زنگِ ۷٫۲۲ و ۷٫۲۷، بارِ سوم.
 *
 * پس این وارسی از آن مسیر مستقل است، از `healthCheck` صدا زده می‌شود،
 * و **خودش باز می‌کند**: دری که آدم باید دستی بازش کند در نیست (۵٫۹۵).
 */
function vbrQueueShare_() {
  var out = { ok: true, missing: false, fixed: false, error: '' };
  var f = null;
  try {
    var it = outFolder_().getFilesByName(vbrFileName_());
    if (it.hasNext()) f = it.next();
  } catch (e) { out.error = e.message; return out; }   // نشد ≠ بسته است
  if (!f) { out.missing = true; return out; }          // هنوز ساخته نشده: تقصیر نیست
  try {
    if (String(f.getSharingAccess()) === String(DriveApp.Access.ANYONE_WITH_LINK)) return out;
  } catch (e2) { out.error = e2.message; return out; }
  out.ok = false;
  out.fixed = driveShareOn_(f.getId());
  if (!out.fixed && !out.error) out.error = 'setSharing نشد';
  return out;
}

/** نقشهٔ خروجی‌ها، از gitHub raw. یک بار در هر اجرا. */
var _vbrMapMemo = null;
function vbrMapCached_() {
  if (_vbrMapMemo !== null) return _vbrMapMemo;
  try { _vbrMapMemo = vbrMap_(); } catch (e) { _vbrMapMemo = null; }
  return _vbrMapMemo;
}

function vbrMap_() {
  try {
    var res = UrlFetchApp.fetch(githubRawUrl_(CFG.VBR_MAP || 'docs/voice-renders.json'),
                { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) return null;
    var d = JSON.parse(res.getContentText());
    var m = (d && d.items) || null;
    return (m && typeof m === 'object' &&
            Object.prototype.toString.call(m) !== '[object Array]') ? m : null;
  } catch (e) { return null; }
}

/**
 * بایت‌هایی که رسیدند واقعاً WAV هستند یا نه.
 *
 * همان قاعدهٔ `musicFetch_` و `ytMp4Ok_`: نه پسوند، نه `Content-Type` —
 * سرآیندِ خودِ فایل. صفحهٔ خطای گیت‌هاب هم بایت برمی‌گرداند، و فایلِ
 * خرابی که در پوشهٔ قسمت بنشیند یک روز پخش می‌شود.
 */
function vbrWavOk_(blob) {
  var b = null;
  try { b = blob.getBytes(); } catch (e) { return { ok: false, why: 'بایت‌ها خوانده نشدند' }; }
  var min = Math.max(1000, Number(CFG.VBR_MIN_BYTES) || 200000);
  if (!b || b.length < min) {
    return { ok: false, why: 'فایل بسیار کوچک است (' + (b ? b.length : 0) + ' بایت)' };
  }
  var riff = '', wave = '';
  for (var i = 0; i < 4; i++) riff += String.fromCharCode(b[i] & 0xFF);
  for (var j = 8; j < 12; j++) wave += String.fromCharCode(b[j] & 0xFF);
  if (riff !== 'RIFF' || wave !== 'WAVE') {
    return { ok: false, why: 'WAV نیست — سرآیندِ RIFF/WAVE ندارد' };
  }
  return { ok: true, why: '' };
}

/** نامِ فایلِ تبدیل‌شده — خودش را معرفی می‌کند، تا با اصل اشتباه نشود. */
function vbrOutName_(item, speakerName) {
  var base = String((item && item.label) || ('قسمت ' + String(item.ep)));
  return base + String(CFG.VBR_SUFFIX || ' — با صدای ') +
         String(speakerName || item.speaker) + '.wav';
}

/**
 * نامِ یک تکه. تکِ تنها همان نامِ قبلی را دارد؛ چندتایی «۱ از ۲» می‌گیرد.
 *
 * همان قاعدهٔ نام‌گذاریِ `ytAudioParts_` در بخشِ ۲۷: ترتیب از **نام**
 * خوانده می‌شود، نه از حجم و نه از ترتیبِ گشتنِ درایو.
 */
function vbrPieceName_(item, speakerName, i, n) {
  var nm = vbrOutName_(item, speakerName);
  if (Number(n) <= 1) return nm;
  var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
  return nm.replace(/\.wav$/, '') + ' ' + fa(i + 1) + ' از ' + fa(n) + '.wav';
}

/**
 * تکه‌های یک خروجی، به ترتیب — و **هرگز نیمی از یک مجموعه**.
 *
 * ══ چرا نقشه دو شکل دارد ══
 * تا ۷٫۶۵ نقشه یک `url` داشت. اولین خروجیِ واقعی ۷۰٫۹ مگابایت شد و
 * `UrlFetchApp` سقفِ ۵۰ مگابایتی دارد، پس از ۷٫۶۶ گردش‌کار خروجی را
 * تکه‌تکه می‌کند و `urls` می‌نویسد. `url` فقط وقتی نوشته می‌شود که
 * **یک** تکه باشد — عمدی: موتورِ قدیمی‌تر که `urls` را نمی‌شناسد، در
 * حالتِ چندتکه هیچ چیز برنمی‌دارد و منتظر می‌مانَد، به‌جای اینکه نیمی از
 * قسمت را کنارِ اصل بگذارد. همان امتناعِ `ytAudioParts_` از انتشارِ
 * مجموعهٔ ناقص؛ نیمهٔ یک قسمت از تأخیرِ یک قسمت بدتر است.
 */
function vbrHitPieces_(hit) {
  var out = [];
  if (!hit) return out;
  var us = hit.urls;
  if (us && Object.prototype.toString.call(us) === '[object Array]' && us.length) {
    var bs = (Object.prototype.toString.call(hit.pieceBytes) === '[object Array]')
      ? hit.pieceBytes : [];
    for (var i = 0; i < us.length; i++) {
      if (!us[i]) return [];                 // یک نشانیِ غایب ⇒ مجموعه ناقص است
      out.push({ url: String(us[i]), bytes: Number(bs[i]) || 0 });
    }
    return out;
  }
  if (hit.url) out.push({ url: String(hit.url), bytes: Number(hit.bytes) || 0 });
  return out;
}

/** یک تکه را بردار و کنارِ اصل بگذار. اصل دست نمی‌خورد. */
function vbrFetchOne_(item, piece, nm) {
  /* ══ سقف پیش از دانلود سنجیده می‌شود، نه بعدش (۷٫۶۶) ══
     نقشه خودش حجم را نوشته، پس این سنجش **هیچ فراخوانِ شبکه‌ای ندارد** —
     و مهم‌تر: خطای «پاسخ بزرگ‌تر از حد» چیزی است که هیچ تلاشِ دوباره‌ای
     حلش نمی‌کند، پس نباید به‌عنوانِ تلاشِ ناموفق شمرده شود. `hard` همین
     را می‌گوید. */
  var cap = Math.max(1000000, Number(CFG.VBR_MAX_BYTES) || 45000000);
  if (piece.bytes && piece.bytes > cap) {
    return { ok: false, hard: true,
             why: 'تکه ' + Math.round(piece.bytes / 1000000) + ' مگابایت است و ' +
                  'سقفِ برداشتِ ما ' + Math.round(cap / 1000000) +
                  ' مگابایت — گردش‌کار باید ریزتر تکه کند' };
  }
  var res = null;
  try {
    res = UrlFetchApp.fetch(String(piece.url), { muteHttpExceptions: true, followRedirects: true });
  } catch (e) { return { ok: false, why: 'دانلود نشد: ' + String(e.message).slice(0, 80) }; }
  if (res.getResponseCode() !== 200) return { ok: false, why: 'کدِ ' + res.getResponseCode() };
  var blob = null;
  try { blob = res.getBlob(); } catch (e2) { return { ok: false, why: 'بایت‌ها خوانده نشدند' }; }
  var chk = vbrWavOk_(blob);
  if (!chk.ok) return { ok: false, why: chk.why };
  try {
    var fold = DriveApp.getFolderById(String(item.folderId));
    // هم‌نامِ قبلی؟ جایگزین می‌شود، ولی **اصل** هرگز دست نمی‌خورد.
    var old = fold.getFilesByName(nm);
    while (old.hasNext()) { try { old.next().setTrashed(true); } catch (eT) {} }
    var f = fold.createFile(blob.setName(nm));
    return { ok: true, why: '', id: f.getId(), name: nm,
             bytes: (blob.getBytes() || []).length };
  } catch (e3) { return { ok: false, why: 'در پوشه ننشست: ' + String(e3.message).slice(0, 80) }; }
}

/**
 * کلِ خروجی را بردار — همه‌اش یا هیچ‌اش.
 *
 * تکه‌ای که نشست و بعد تکهٔ بعدی نیامد، **پاک می‌شود**: مجموعهٔ نیمه در
 * پوشهٔ قسمت همان چیزی است که بخشِ ۲۷ از انتشارش امتناع می‌کند، و اینجا
 * بدتر هم هست چون نامش می‌گوید «با صدای فلانی» و کسی که بشنود فکر
 * می‌کند قسمت همین‌قدر بوده.
 */
function vbrFetch_(item, hit, speakerName) {
  var ps = vbrHitPieces_(hit);
  if (!ps.length) return { ok: false, why: 'نقشه نشانیِ کاملی ندارد' };
  var made = [], bytes = 0, names = [];
  for (var i = 0; i < ps.length; i++) {
    var nm = vbrPieceName_(item, speakerName, i, ps.length);
    var r = vbrFetchOne_(item, ps[i], nm);
    if (!r.ok) {
      for (var j = 0; j < made.length; j++) {
        try { DriveApp.getFileById(made[j]).setTrashed(true); } catch (eT) {}
      }
      return { ok: false, hard: r.hard === true,
               why: (ps.length > 1 ? 'تکهٔ ' + (i + 1) + ' از ' + ps.length + ': ' : '') + r.why };
    }
    made.push(r.id); names.push(r.name); bytes += Number(r.bytes) || 0;
  }
  return { ok: true, why: '', id: made[0], ids: made,
           name: names.join(' + '), bytes: bytes, pieces: ps.length };
}

/**
 * ضبط‌های مرجعِ رنگ (۹.۰۵): `prev` = ضبط‌های آموزشِ پیشینِ او (همان صدایی که صاحبِ برنامه از او
 * می‌شناسد)، `self` = ضبط‌های آموزشِ فعلی. از `docs/voices.json` — همان سیاهه‌ای که گردش‌کار می‌نویسد.
 */
function vbrColourRefs_(speaker, from) {
  var doc = null;
  try { doc = vintReadResult_(); } catch (e) { doc = null; }
  var s = doc && doc.speakers && doc.speakers[String(speaker)];
  if (!s) return [];
  var ids = String(from) === 'prev' ? ((s.prev && s.prev.fileIds) || []) : (s.fileIds || []);
  return ids.slice(0, Math.max(1, Number(CFG.VBR_COLOUR_REFS) || 3)).map(String);
}

/** اشتراکِ موقتِ یک ردیف را پس بگیر — پیش از بستنِ ردیف، نه بعدش. */
function vbrUnshare_(item) {
  var n = 0;
  var au = ((item && item.audio) || []).concat((item && item.colour && item.colour.refs) || [])
             .concat((item && item.modelOld && item.modelOld.ids) || []);   // ۱۳.۹
  /* ۱۸.۰: همان قاعدهٔ ۹.۰۲ از این سو — فایلی که ردیفِ در انتظارِ رندرِ یوتیوب یا ردیفِ دیگرِ پل (نمونه‌ها یک صوت دارند)
     لازمش دارد بسته نمی‌شود. خودِ این ردیف استثناست: در فایل هنوز «در انتظار» است چون ذخیره پس از این می‌آید. */
  var keep = {};
  try { keep = ytShareKeep_(ytRenderRead_(), '', item && item.key) || {}; } catch (eK) { keep = {}; }
  for (var i = 0; i < au.length; i++) {
    if (au[i] && keep[String(au[i].id)]) continue;
    try { if (driveShareOff_(au[i].id)) n++; } catch (e) {}
  }
  return n;
}

/**
 * ردیفِ در انتظاری که صوتش بسته شده، دوباره باز می‌شود (۱۸.۰).
 *
 * رانر فایلِ بسته را «فایل نبود» می‌بیند و فقط قرمز می‌شود؛ هیچ شکستی به صف برنمی‌گردد، پس `tries` صفر می‌ماند و ردیف
 * هرگز «رهاشده» هم نمی‌شود — گیرِ بی‌پایان (variety:93، از ۶ نوامبر). `driveShareOn_` بی‌اثر است اگر باز باشد.
 * ⇒ شمارِ فایل‌هایی که باز شدند.
 */
function vbrShareHeal_() {
  var d = vbrRead_(), n = 0;
  for (var i = 0; i < d.items.length; i++) {
    var it = d.items[i];
    if (String(it.status || '') !== 'در انتظار') continue;
    var au = it.audio || [];
    for (var a = 0; a < au.length; a++) {
      if (!au[a] || !au[a].id) continue;
      try {
        var f = DriveApp.getFileById(String(au[a].id));
        if (f.getSharingAccess() === DriveApp.Access.ANYONE_WITH_LINK) continue;
        if (driveShareOn_(au[a].id)) n++;
      } catch (eS) {}
    }
  }
  if (n) {
    try { logLine_('پل: ' + n + ' صوتِ ردیفِ در انتظار بسته شده بود و دوباره باز شد.'); } catch (eL) {}
    /* ۲۲.۷: و همان لحظه رانر — وگرنه ردیفِ بازشده منتظرِ cronِ گیت‌هاب می‌مانَد. */
    try { ghKick_(String(CFG.GH_VBR_WF || 'voice-bridge.yml'), 'صوتِ ردیفِ در انتظار دوباره باز شد: ' + n); } catch (eK) {}
  }
  return n;
}

/**
 * پاسخ‌ها را بردار و ردیف‌ها را ببند.
 *
 * ردیفی که خروجی‌اش نیامده دست نمی‌خورد؛ ردیفی که آمده و برداشته شد
 * «رسید» می‌شود و اشتراکش پس گرفته می‌شود. تلاشِ ناموفق شمرده می‌شود و
 * پس از `VBR_TRY_MAX` ردیف «رهاشده» می‌شود — **جدا از «در انتظار»
 * شمرده می‌شود**، چون «در انتظار» یعنی هنوز قرار است اتفاقی بیفتد و
 * گزارشِ چیزی که هرگز نمی‌افتد به‌عنوانِ «در انتظار» همان است که هشدار
 * را به نویز تبدیل می‌کند (۵٫۸۸).
 */
/**
 * خروجی‌ای که با چیدنِ ناهم‌ترازِ ۹.۳۶ تا ۹.۴۳ ساخته شد (۹.۴۴).
 *
 * «صوت‌های رضوی و گلدوز رو شنیدم حالم به هم خورد … مثلِ وقتی نوار جمع می‌کنه». سنجیده روی قسمتِ ۷۵: گفتارِ تبدیل ۰٫۸۵
 * ثانیه جلوتر از ورودی بود و `assemble` هر تکه را با ثانیه‌های ورودی می‌برید — همبستگیِ پوشِ گفتارِ تحویل‌شده با ورودی ۰٫۰۲.
 * رانر از ۹.۴۴ هم‌تراز می‌کند و `mix.alignCorr` می‌نویسد؛ خروجیِ `mix`دارِ بی `alignCorr` همان دستورِ پختِ کهنه است.
 */
function vbrHitStale_(hit) {
  return !!(hit && hit.mix && typeof hit.mix === 'object' && hit.mix.alignCorr == null);
}

/**
 * ردیف‌های «رسید» که خروجی‌شان کهنه است یک بار به صف برمی‌گردند (۹.۴۴): اشتراکِ صوت دوباره باز، فایلِ کهنه با نامِ
 * «چیدنِ نادرست» کنار (پاک نمی‌شود)، و رانر صدا زده می‌شود. `redo` نمی‌گذارد حلقه شود. ⇒ شمارِ برگشته‌ها.
 */
function vbrRedoStale_(mapIn) {
  var map = mapIn || vbrMapCached_();
  if (!map) return 0;
  var d = vbrRead_(), n = 0;
  for (var i = 0; i < d.items.length; i++) {
    var it = d.items[i];
    if (String(it.status || '') !== 'رسید' || it.redo === 'align') continue;
    if (!vbrHitStale_(map[String(it.key)])) continue;
    var au = it.audio || [];
    for (var a = 0; a < au.length; a++) { try { driveShareOn_(au[a].id); } catch (eS) {} }
    it.shared = true;
    var olds = (it.outIds && it.outIds.length) ? it.outIds : (it.outId ? [it.outId] : []);
    for (var o = 0; o < olds.length; o++) {
      try { var f = DriveApp.getFileById(olds[o]); f.setName(f.getName().replace(/\.wav$/i, '') + ' — چیدنِ نادرست، کنار رفت (۹.۴۴).wav'); } catch (eR) {}
    }
    it.status = 'در انتظار'; it.redo = 'align'; it.tries = 0; it.redoAt = nowStr_();
    n++;
  }
  if (n) {
    vbrSave_(d);
    try { logLine_('پل: ' + n + ' خروجیِ چیدنِ ناهم‌تراز (۹.۳۶–۹.۴۳) دوباره در صف رفت.'); } catch (eL) {}
    try { ghKick_(String(CFG.GH_VBR_WF || 'voice-bridge.yml'), 'دوباره‌سازیِ چیدنِ ناهم‌تراز: ' + n); } catch (eK) {}
  }
  return n;
}

/**
 * سقفِ وارسیِ کیفیت از مبنای گوینده (۲۳.۰) — فقط تا وقتی فایل **جانبی** است. اگر روزی `VBR_REPLACE` روشن شود (خروجی جای صدای
 * منتشرشده)، سقفِ عمومیِ سخت‌گیر می‌ماند.
 */
function vbrBaseCaps_(row) {
  var base = (CFG.VBR_SPK_BASE || {})[String(row && row.speaker)] || null;
  if (!base || !row.params || CFG.VBR_REPLACE === true) return false;
  if (base.qCrackPerMin) row.params.qCrackPerMin = String(base.qCrackPerMin);
  if (base.qShimmerDb) row.params.qShimmerDb = String(base.qShimmerDb);
  return !!(base.qCrackPerMin || base.qShimmerDb);
}

/**
 * خروجی‌ای که ساخته شد ولی «قسمت با صدای …» نیست (۲۳.۰) ⇒ 'half' | 'music' | ''.
 *   • half — طولش کمتر از ۹۰٪ قسمت است: درسِ ۱۲۹ پیش از ۲۲.۱ فقط با «یکجا ۲ از ۲» به صف رفت و ۵۷۶ ثانیه از ۱۱۵۵ ثانیه به تلگرام رسید.
 *   • music — قسمت موسیقی دارد و خروجی `mix` ندارد: آهنگ هم از تبدیلِ صدا گذشته (۱۸-ج). مبنای گلدوز گامِ ثابت است و رانر نقشهٔ موسیقی
 *     را فقط با هدفِ هرتزی می‌خواند؛ هر ۳۱ فایلِ «از همه جا»ی او از ۵ نوامبر همین بود.
 */
function vbrBadOut_(it, hit) {
  var segs = (it && it.segs) || [], end = 0, mus = false;
  for (var i = 0; i < segs.length; i++) {
    end = Math.max(end, Number(segs[i][1]) || 0);
    if (segs[i][2] === 'm') mus = true;
  }
  var sec = Number(it && it.seconds) || 0;
  if (end && sec && sec < end * 0.9) return 'half';
  if (mus && hit && !hit.mix) return 'music';
  return '';
}

/**
 * خروجیِ معیوبِ **تازه** یک بار به صف برمی‌گردد (۲۳.۰) — همان الگوی `vbrRedoStale_`: صوت دوباره باز، فایلِ پیشین با نامِ گویا کنار
 * (پاک نمی‌شود)، و رانر صدا زده می‌شود. `redoAfter` (UTC) نمی‌گذارد رانر یا برداشت همان خروجیِ کهنهٔ نقشه را «تازه» بگیرد؛ `redo`
 * نمی‌گذارد حلقه شود. فقط `VBR_REDO_DAYS` روزِ آخر: سی فایلِ قدیمی یک‌جا به تلگرامِ او نمی‌رود. ⇒ شمارِ برگشته‌ها.
 */
function vbrRedoBad_(mapIn) {
  var map = mapIn || vbrMapCached_();
  if (!map) return 0;
  var d = vbrRead_(), keys = [], now = new Date().getTime();
  var win = Math.max(1, Number(CFG.VBR_REDO_DAYS) || 4) * 86400000;
  for (var i = 0; i < d.items.length; i++) {
    var it = d.items[i], st = String(it.status || '');
    if ((st !== 'رسید' && st !== 'ردِ کیفیت') || it.redo || !vbrRealEp_(it.ep)) continue;
    var t = parseWhen_(String(it.doneAt || ''));
    if (isNaN(t) || now - t > win) continue;
    var why = vbrBadOut_(it, map[String(it.key)]);
    if (!why) continue;
    var au = it.audio || [];
    if (why === 'half') {
      /* فهرستِ صوت از نو، با همان تعریفِ بخشِ ۲۷ (که از ۲۲.۱ هر دو نیمه را می‌بیند). هنوز کامل نیست ⇒ همین ردیف ساعتِ بعد دوباره. */
      var full = vbrAudio_(it.folderId);
      if (full.length <= au.length) continue;
      au = full.map(function (f) { return { id: f.id, name: f.name, url: ytDlUrl_(f.id) }; });
      it.redoNote = 'این نسخهٔ کاملِ قسمت است؛ فایلی که ' + String(it.doneAt || '').slice(0, 10) + ' رسید فقط نیمی از آن بود.';
    }
    for (var a = 0; a < au.length; a++) { try { driveShareOn_(au[a].id); } catch (eS) {} }
    it.audio = au; it.shared = true;
    var olds = (it.outIds && it.outIds.length) ? it.outIds : (it.outId ? [it.outId] : []);
    var tail = why === 'half' ? ' — ناقص، کنار رفت (۲۳.۰).wav' : ' — موسیقی هم تبدیل شده، کنار رفت (۲۳.۰).wav';
    for (var o = 0; o < olds.length; o++) {
      try { var f0 = DriveApp.getFileById(olds[o]); f0.setName(f0.getName().replace(/\.wav$/i, '') + tail); } catch (eR) {}
    }
    vbrBaseCaps_(it);
    it.redoFrom = st + (it.qualityWhy ? ' — ' + it.qualityWhy : '');
    delete it.qualityWhy; delete it.told; delete it.toldWhy;
    it.status = 'در انتظار'; it.redo = why; it.tries = 0; it.redoAt = nowStr_();
    it.redoAfter = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    keys.push(it.key + (why === 'half' ? ' (نیمهٔ قسمت)' : ' (موسیقیِ تبدیل‌شده)'));
  }
  if (keys.length) {
    vbrSave_(d);
    try { logLine_('پل: ' + keys.length + ' خروجیِ معیوب دوباره در صف رفت — ' + keys.join('، ')); } catch (eL) {}
    try { ghKick_(String(CFG.GH_VBR_WF || 'voice-bridge.yml'), 'دوباره‌سازیِ خروجیِ معیوب: ' + keys.length); } catch (eK) {}
  }
  return keys.length;
}

function vbrIngest_(hub) {
  var out = { got: [], failed: [], unshared: 0, abandoned: 0, told: 0, tooBig: 0 };
  if (CFG.VBR_ON === false) return out;
  var map = vbrMapCached_();
  if (!map) return out;
  var d = vbrRead_(), changed = false;
  var names = {};
  try { names = vbrSpeakerNames_(); } catch (eN) { names = {}; }
  for (var i = 0; i < d.items.length; i++) {
    var it = d.items[i];
    if (String(it.status || '') !== 'در انتظار') continue;
    var hit = map[String(it.key)];
    if (!hit || !vbrHitPieces_(hit).length) continue;
    if (vbrHitStale_(hit)) continue;                 // ۹.۴۴: خروجیِ چیدنِ ناهم‌تراز دوباره برداشته نمی‌شود — تازه‌اش در راه است
    if (it.redoAfter && String(hit.at || '') < String(it.redoAfter)) continue;   // ۲۳.۰: خروجیِ پیش از برگشت به صف؛ تازه‌اش در راه است
    var r = vbrFetch_(it, hit, names[String(it.speaker)] || it.speaker);
    if (r.ok) {
      it.status = 'رسید'; it.doneAt = nowStr_(); it.outId = r.id;
      if (it.hardWhy) delete it.hardWhy;
      it.outName = r.name; it.bytes = r.bytes;
      it.seconds = Number(hit.seconds) || 0;
      it.pieces = Number(r.pieces) || 1;
      if (r.ids && r.ids.length > 1) it.outIds = r.ids;
      it.jobMinutes = Number(hit.minutes) || 0;
      /* گام و زیروبمِ خروجی، از گزارشِ خودِ گردش‌کار (۸٫۲۴) — تا کپشن عددی
         را بگوید که پیش از گوشِ او سنجیده شد، نه یک ادعا. */
      if (hit.pitch != null) it.pitchUsed = String(hit.pitch);
      if (hit.pitchAuto) it.pitchAuto = hit.pitchAuto;
      if (hit.f0Out) it.f0Out = hit.f0Out;
      if (hit.f0Warn) it.f0Warn = String(hit.f0Warn);
      if (hit.loud) it.loud = hit.loud;          // بلندیِ پیش و پس (۸.۳۷)
      if (hit.colour) it.colourOut = hit.colour; // ۹.۰۵
      if (hit.hear) it.hearOut = hit.hear;       // ۹.۱۱
      if (hit.ab) it.abOut = hit.ab;
      if (hit.riseEnd) it.riseEnd = hit.riseEnd;  // ۹.۶۳
      if (hit.hx) it.hxOut = hit.hx;
      if (hit.segPitch) it.segPOut = hit.segPitch;   // ۱۱.۴
      if (hit.f0cap) it.f0capOut = hit.f0cap;        // ۱۲.۵
      if (hit.quality) it.qualityOut = hit.quality;  // ۱۳.۱: شکستن، لرزش، مرزها
      if (hit.crackle) it.crackleOut = hit.crackle;  // ۱۳.۵: خشِ افزوده در هر مرحله
      if (hit.pitchAlt) it.pitchAltOut = hit.pitchAlt;   // ۱۳.۵: نمونه‌های بم‌تر
      if (hit.variants) it.variantsOut = hit.variants;   // ۱۳.۹: خام / مدلِ پیشین / ملایم
      if (hit.fric) it.fricOut = hit.fric;               // ۱۳.۹: سایشی‌ها در هر مرحله
      if (hit.musicConverted) it.musicConv = true; else delete it.musicConv;   // ۲۳.۰: در کپشن گفته می‌شود
      if (hit.f0Out) it.f0Out = hit.f0Out;
      out.unshared += vbrUnshare_(it);
      /* ══ سدِ پایانِ بالارونده (۹.۶۳) ══ «جمله‌های خبری را جوری تموم می‌کرد که اصلاً مناسب نبود» — اندازه‌اش (۴۳٪ گلدوز)
         در رکورد بود و هیچ تصمیمی رویش نبود. نمونه‌ای که از `VBR_RISE_MAX` بیشتر دارد به او نمی‌رسد و از نو ساخته
         می‌شود، تا `VBR_RISE_RETRY` بار؛ بعد با همان عدد می‌رود — نمونه‌ای که هرگز نرسد بدتر از نمونهٔ بد است. */
      var rh = vbrRiseHold_(it);
      if (rh.hold) {
        vbrLog_(hub, it, 'رسید', r.name + ' · نگه داشته شد: ' + rh.why);
        out.got.push({ key: it.key, name: r.name, bytes: r.bytes, seconds: it.seconds, minutes: it.jobMinutes,
                       told: false, how: 'نگه داشته شد — ' + rh.why });
        changed = true;
        continue;
      }
      /* ══ سدِ کیفیت (۱۳.۱) ══ «قطعهٔ خراب دوباره ساخته شود، نه اینکه واردِ قسمت شود.» رانر یک بار با صافیِ قوی‌تر از نو ساخته
         است؛ اگر باز رد شد، صوتِ **قسمت** جای اصلی نمی‌نشیند — اصلی می‌ماند و علت ثبت می‌شود. نمونه با گزارشش می‌رود: او باید بشنود. */
      /* ══ ۲۳.۰ — سدی که برای «جای اصلی ننشیند» بود، فایلِ جانبی را هم نگه می‌داشت ══
         از ۵ نوامبر خروجی جای هیچ‌چیز نمی‌نشیند (`VBR_REPLACE` خاموش): یک MP3ِ جداست، فقط در تلگرام، و «ایراد کیفیت را بشود گفت»
         خواستهٔ خودِ او بود. ولی همین سطرها ۳۰ فایل از ۳۱ فایلِ گلدوز را بی‌صدا نگه داشتند و هیچ‌کدام به او نرسید. حالا فایل می‌رود و
         ایرادِ سنجیده در کپشن می‌نشیند؛ فقط وقتی خروجی واقعاً جای صدای منتشرشده را بگیرد، رد یعنی نرفتن. */
      if (hit.qualityFail && !/^نمونه/.test(String(it.key || ''))) it.qualityWhy = String(hit.qualityFail).slice(0, 200);
      else delete it.qualityWhy;
      if (it.qualityWhy && CFG.VBR_REPLACE === true) {
        it.status = 'ردِ کیفیت'; it.told = false; it.toldWhy = 'ردِ کیفیت';
        vbrLog_(hub, it, 'ردِ کیفیت', r.name + ' · ' + it.qualityWhy + ' — صدای اصلیِ قسمت می‌ماند');
        out.got.push({ key: it.key, name: r.name, bytes: r.bytes, seconds: it.seconds, minutes: it.jobMinutes,
                       told: false, how: 'ردِ کیفیت — ' + it.qualityWhy });
        changed = true;
        continue;
      }
      /* خبر در تلگرام، **پس از** بسته‌شدنِ ردیف و داخلِ try: یک قطعیِ
         تلگرام نباید ردیفی را که واقعاً رسیده ناموفق کند. */
      var tell = { sent: false, how: '', why: 'صدا زده نشد' };
      try { if (hit.mp3 && r) r.mp3 = hit.mp3; tell = vbrTgTell_(it, names[String(it.speaker)] || it.speaker, r); }
      catch (eT) { tell = { sent: false, how: '', why: eT.message }; }
      if (tell.sent) out.told = (Number(out.told) || 0) + 1;
      it.told = tell.sent === true; it.toldWhy = tell.sent ? '' : String(tell.why || '').slice(0, 120);   // ۲۳.۰: رسیدِ تحویل، روی خودِ ردیف
      out.got.push({ key: it.key, name: r.name, bytes: r.bytes,
                     seconds: it.seconds, minutes: it.jobMinutes,
                     told: tell.sent, how: tell.sent ? tell.how : it.toldWhy });
      vbrLog_(hub, it, 'رسید', r.name +
              (tell.sent ? ' · تلگرام: ' + tell.how : ' · تلگرام نرفت: ' + tell.why) +
              (it.qualityWhy ? ' · وارسیِ کیفیت: ' + it.qualityWhy : '') + (it.musicConv ? ' · موسیقی هم تبدیل شده' : ''));
    } else if (r.hard) {
      /* ══ سقف، تلاشِ ناموفق نیست (۷٫۶۶) ══
         تلاش شمردن یعنی پس از `VBR_TRY_MAX` ردیف «رهاشده» می‌شود — و
         «رهاشده» یعنی «دیگر اتفاقی نمی‌افتد»، که برای خرابیِ خودِ ما
         دروغ است: خروجی آمده، فقط ریزتر تکه نشده. شبانه هم هر شب تلاش
         می‌کند، پس بی این تفکیک قسمتِ ۴۹ سه شب بعد خودبه‌خود رها می‌شد.
         همان قاعدهٔ «رهاشده جدا از عقب‌مانده» (۵٫۸۸) و «هشدار با موضوعِ
         غلط» (۷٫۱۸/۷٫۳۲).

         و ردیف در کارنامه فقط وقتی نوشته می‌شود که **دلیل عوض شده** —
         وگرنه هر شب یک ردیفِ تکراری، که کارنامه را بی‌مصرف می‌کند. */
      var was = String(it.hardWhy || '');
      it.lastWhy = r.why; it.hardWhy = r.why;
      out.tooBig++;
      if (was !== r.why) vbrLog_(hub, it, 'برداشته نشد', r.why);
      out.failed.push({ key: it.key, why: r.why, tries: Number(it.tries) || 0, hard: true });
      changed = changed || (was !== r.why);
      continue;
    } else {
      it.tries = (Number(it.tries) || 0) + 1;
      it.lastWhy = r.why;
      /* شکستِ نرم یعنی سقف دیگر مانع نیست (گردش‌کار ریزتر تکه کرده) — پس
         شاهدِ سقف پاک می‌شود، وگرنه یک حالتِ رفع‌شده تا ابد گزارش می‌شود. */
      if (it.hardWhy) delete it.hardWhy;
      var max = Math.max(1, Number(CFG.VBR_TRY_MAX) || 3);
      if (it.tries >= max) {
        it.status = 'رهاشده'; it.doneAt = nowStr_();
        out.unshared += vbrUnshare_(it);
        out.abandoned++;
        vbrLog_(hub, it, 'رهاشده', r.why);
      } else {
        vbrLog_(hub, it, 'ناموفق', r.why);
      }
      out.failed.push({ key: it.key, why: r.why, tries: it.tries });
    }
    changed = true;
  }
  if (changed) vbrSave_(d);
  return out;
}

/**
 * فایلِ تبدیل‌شده رسید ⇒ همان‌جا در تلگرام بگو (۷٫۵۳).
 *
 * ══ چرا لازم شد ══
 * خواستهٔ صریحِ صاحبِ برنامه: «همین صوتِ قدیمی که با صدای رضوی یا هرکسِ
 * دیگه‌ست تو تلگرامم ارسال کنه که یادم بمونه گوشش بدم».
 *
 * و دلیلِ عمیق‌ترش همان قاعدهٔ همیشگیِ این پرونده است: **صاحبِ برنامه
 * درایو را باز نمی‌کند.** فایلی که فقط در یک پوشه بنشیند، عملاً ساخته
 * نشده — و کلِ این بخش برای یک قضاوت ساخته شده که فقط او می‌تواند
 * بکند: «شبیهِ اوست؟». قضاوتی که به یادآوری بند باشد، همان قضاوتی است
 * که انجام نمی‌شود.
 *
 * ══ سه پله، چون اندازه دستِ ما نیست ══
 * تلگرام برای ربات سقفِ حجم دارد و صوتِ یک قسمت WAV است، نه MP3 — یعنی
 * یک قسمتِ بلند می‌تواند از سقف رد شود. پس: اول `sendAudio` (که همان‌جا
 * قابلِ پخش است و بهترین حالت است)، بعد `sendDocument`، و اگر هیچ‌کدام
 * نشد **دستِ‌کم یک پیام با لینک**. سقوط به سمتِ «کمتر راحت» است، نه به
 * سمتِ سکوت — چون سکوت یعنی او هرگز نمی‌فهمد فایلی آمده.
 * همان پلهٔ `sendAudio` → `sendDocument` را بخشِ ۷ از روزِ اول دارد؛
 * الگوی دومی ساخته نشد.
 *
 * ══ و هرگز کارِ اصلی را نمی‌شکند ══
 * فراخوانش در `vbrIngest_` داخلِ try است و نتیجه‌اش فقط گزارش می‌شود.
 * یک قطعیِ تلگرام نباید ردیفی را که واقعاً «رسید» است ناموفق کند.
 */
/**
 * یک سطرِ کوتاه دربارهٔ گام و زیروبمِ خروجی — یا هیچ (۸٫۲۴).
 * «−۱۲ ثابت» تا امروز هیچ‌جا گفته نمی‌شد، و همان بود که رضوی را یک اکتاو
 * زیرِ خودش می‌نشاند. عددی که گوش را از پیش خبر می‌کند، در کپشن می‌آید.
 */
function vbrPitchLine_(item, faD) {
  var f = faD || function (x) { return String(x); };
  if (!item) return '';
  var a = item.pitchAuto, o = item.f0Out, out = '';
  if (a && a.srcHz && a.targetHz) {
    out = 'گامِ خودکار ' + f(a.pitch) + ' نیم‌پرده (ورودی ' + f(Math.round(a.srcHz)) +
          ' ⇒ هدف ' + f(Math.round(a.targetHz)) + ' هرتز)';
  } else if (item.pitchUsed != null && String(item.pitchUsed) !== '') {
    out = 'گام ' + f(item.pitchUsed) + ' نیم‌پرده';
  }
  if (o && o.medianHz) {
    out += (out ? ' · ' : '') + 'خروجی ' + f(Math.round(o.medianHz)) + ' هرتز';
  }
  /* بلندی هم سنجیده و گفته می‌شود (۸.۳۷): «صدا و حجمش پایینه» تا امروز هیچ
     عددی پشتش نداشت، چون هیچ مرحله‌ای بلندیِ خروجی را نمی‌سنجید. */
  var L = item.loud;
  if (L && L.rawLufs != null && L.lufs != null) {
    out += (out ? ' · ' : '') + 'بلندی ' + f(Number(L.rawLufs).toFixed(1)) + ' ⇒ ' +
           f(Number(L.lufs).toFixed(1)) + ' LUFS';
  }
  if (item.f0Warn) out += (out ? ' · ' : '') + '⚠️ ' + String(item.f0Warn);
  var co = item.colourOut;
  if (co && co.ok && co.before != null) {
    out += (out ? ' · ' : '') + 'رنگِ ضبط‌های ' + (co.from === 'prev' ? 'قدیمِ ' : '') + 'خودش: فاصلهٔ طیف ' +
           f(Number(co.before).toFixed(1)) + ' ⇒ ' + f(Number(co.after).toFixed(1)) + ' دسی‌بل';
  }
  var hr = item.hearOut;
  if (hr && hr.srcOut != null) {
    out += (out ? ' · ' : '') + 'شنیدن: خروجی با ورودی ' + f(Math.round(Number(hr.srcOut) * 100) + '٪') + ' هم‌خوان' +
           (hr.alt != null ? '، تبدیلِ دوم ' + f(Math.round(Number(hr.alt) * 100) + '٪') : '') +
           (hr.worst && hr.worst.length ? ' — بدترین: «' + String(hr.worst[0].src || '').slice(0, 30) + '» ⇐ «' + String(hr.worst[0].out || '').slice(0, 30) + '»' : '');
  }
  var ab = item.abOut;
  if (hr && hr.khOut != null) {
    out += (out ? ' · ' : '') + '«خ»ِ افزوده از تبدیل (مثلِ «هم» ⇐ «خم»): ' + f(String(hr.khOut)) +
           (hr.khAlt != null ? '، تبدیلِ دوم ' + f(String(hr.khAlt)) : '');
  }
  if (ab && ab.url) out += (out ? '\n' : '') + 'تبدیلِ دوم (' + (ab.nocolour ? 'همان تبدیل، بی رنگ' : ab.uv ? 'همان تبدیل، همخوانِ بی‌واک از ورودی' : (ab.protect ? 'protect ' + f(String(ab.protect)) : 'index_rate ' + f(String(ab.indexRate)))) + '): ' + String(ab.url);
  return out ? '\n🎚 ' + tgEsc_(out) : '';
}

/**
 * آخرین نمونهٔ «رنگ و روحِ» هر گوینده، یک بار به ازای هر نشانه (۹.۶۱) ⇒ شمارِ فرستاده‌ها، یا -1 اگر قبلاً رفته بود.
 * «گلدوز و رضوی هم آخرین نمونه‌هاش بفرست نظر بدم» — نمونه‌ها ساخته و یک بار فرستاده شده بودند و در گفت‌وگوی تلگرام گم؛
 * فهرست از نامِ خودِ فایل‌ها («… — با صدای <نام>.wav»)، نه فهرستی دستی که با نمونهٔ بعدی کهنه شود.
 */
function vbrResendLatest_(tag) {
  var key = 'VBR_RESEND_' + String(tag || '');
  var P = props_();
  if (P.getProperty(key)) return -1;
  if (!tgEnabled_()) return 0;
  P.setProperty(key, nowStr_());                       // پیش از فرستادن: اجرای کشته‌شده دو بار نفرستد
  var best = {}, it = DriveApp.searchFiles("title contains 'نمونهٔ رنگ و روح' and title contains 'با صدای' and trashed = false");
  while (it.hasNext()) {
    var f = it.next(), nm = String(f.getName() || ''), m = nm.match(/با صدای\s+(.+?)\.wav$/i);
    if (!m) continue;
    var who = m[1].trim(), t = f.getDateCreated().getTime();
    if (!best[who] || best[who].t < t) best[who] = { f: f, t: t, nm: nm };
  }
  var n = 0;
  Object.keys(best).forEach(function (who) {
    var b = best[who], cap = '🎙 <b>آخرین نمونهٔ ' + tgEsc_(who) + '</b> (' +
      tgEsc_(Utilities.formatDate(new Date(b.t), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm')) + ')\n' +
      tgEsc_(b.nm.replace(/^نمونهٔ رنگ و روح —\s*/, '').replace(/\s*— با صدای.+$/, '')).slice(0, 700) +
      '\n\nنظرتان را بگویید: «ه» هنوز «خ» است؟ پایانِ جمله‌ها سؤالی است؟ «آ» درست است؟';
    try {
      try { tgApi_('sendAudio', { chat_id: tgChat_(), audio: b.f.getBlob(), caption: cap, parse_mode: 'HTML', title: 'نمونهٔ ' + who }); }
      catch (eA) { tgApi_('sendDocument', { chat_id: tgChat_(), document: b.f.getBlob(), caption: cap, parse_mode: 'HTML' }); }
      n++;
    } catch (eD) {
      try { tgSend_(cap.replace(/<[^>]+>/g, '') + '\n' + driveLink_(b.f.getId())); n++; } catch (eL) {}
    }
  });
  return n;
}

/**
 * ۱۵.۸ — «دو نمونهٔ ب و نمونهٔ مقایسهٔ گلدوز را دوباره بفرست؛ او دریافتشان نکرده … بنویس چه ساعتی و با چه نام فایلی رفت
 * و اگر تلگرام خطا داد علتش را بگو». vbrResendLatest_ فقط «آخرین نمونهٔ هر گوینده» را می‌شناسد و نسخه‌های جانبی (فقط
 * سایشی‌ها / همه‌جا) نشانیِ ریلیزند، نه فایلِ درایو. پس فهرستِ صریح در `CFG.VBR_RESEND_SET` ({tag, items:[{name, url}]})،
 * یک بار برای هر tag، و **رسیدِ هر فایل** (ساعت، نام، روش، علتِ خطا) در `PK.VBR_RESEND_LOG` و سیاهه و ایمیلِ ۱۰ صبح —
 * «فرستاده شد» بی رسید همان ادعایی است که این بار دروغ از آب درآمد.
 */
function vbrResendSet_() {
  var set = CFG.VBR_RESEND_SET || null;
  if (!set || !set.tag || !(set.items || []).length) return null;
  var P = props_(), log = {};
  try { log = JSON.parse(P.getProperty(PK.VBR_RESEND_LOG) || '{}') || {}; } catch (e0) { log = {}; }
  if (log.tag === set.tag && log.done) return null;
  if (!tgEnabled_()) { log = { tag: set.tag, done: false, why: 'تلگرام تنظیم نشده', at: nowStr_() }; P.setProperty(PK.VBR_RESEND_LOG, JSON.stringify(log)); return log; }
  if (log.tag !== set.tag) log = { tag: set.tag, items: [] };
  log.items = log.items || [];
  var t0 = new Date().getTime();
  for (var i = 0; i < set.items.length; i++) {
    var it = set.items[i];
    if (log.items.some(function (x) { return x.name === it.name && x.ok; })) continue;
    if (new Date().getTime() - t0 > 150000) break;          // باقی در نوبتِ ساعتیِ بعد
    var r = { name: it.name, at: nowStr_(), ok: false, how: '', why: '' };
    /* ۱۵.۱۰ — «فایل ۲۲٫۳ مگابایتیِ نمونهٔ ب در تلگرام دانلود/پخش نشد؛ سبک‌تر بفرست». Apps Script MP3 نمی‌سازد؛ رانر می‌سازد
       (همان راهِ پیش‌نمایشِ کارت‌های موسیقی، ۹.۸۶). پس: اشتراکِ با‌پیوند ⇒ صفِ پیش‌نمایش ⇒ وقتی نشانیِ MP3 آمد، همان فرستاده
       می‌شود و اشتراک بسته. تا آن وقت ردیف «منتظر» است، نه «فرستاده»؛ و پیوندِ جایگزین فقط پس از سه شکستِ رانر. */
    if (it.mp3 && it.driveId) {
      var mp = {}, pv = null;
      try { mp = (ytRenderDocFetch_() || {}).musicPrev || {}; } catch (eM) { mp = {}; }
      pv = mp[it.driveId] || null;
      if (!(pv && pv.url) && !(pv && (Number(pv.tries) || 0) >= 3)) {
        try { DriveApp.getFileById(it.driveId).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (eSh) {}
        try { if (typeof mrPrevWant_ === 'function') mrPrevWant_([it.driveId]); } catch (eW) {}
        r.why = 'منتظرِ MP3ِ رانر' + (pv && pv.err ? ' (' + String(pv.err).slice(0, 80) + ')' : '');
        log.items = log.items.filter(function (x) { return x.name !== it.name; }).concat([r]);
        P.setProperty(PK.VBR_RESEND_LOG, JSON.stringify(log));
        continue;
      }
      if (pv && pv.url) {
        try {
          var rm = UrlFetchApp.fetch(pv.url, { muteHttpExceptions: true, followRedirects: true });
          if (rm.getResponseCode() !== 200) throw new Error('MP3 از ریلیز: HTTP ' + rm.getResponseCode());
          tgApi_('sendAudio', { chat_id: tgChat_(), audio: rm.getBlob().setName(it.name), caption: '🎙 ' + tgEsc_(it.caption || it.name),
                                parse_mode: 'HTML', title: it.name, performer: 'موتور محتوا' });
          r.ok = true; r.how = 'sendAudio (MP3، ' + Math.round((Number(pv.bytes) || rm.getBlob().getBytes().length) / 104857.6) / 10 + ' مگابایت)';
          try { DriveApp.getFileById(it.driveId).setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (eUn) {}
        } catch (eP) { r.why = String(eP.message).slice(0, 160); }
        log.items = log.items.filter(function (x) { return x.name !== it.name; }).concat([r]);
        P.setProperty(PK.VBR_RESEND_LOG, JSON.stringify(log));
        continue;
      }
      r.why = 'رانر سه بار MP3 نساخت: ' + String((pv && pv.err) || '').slice(0, 100) + ' — ';   // ⇒ همان راهِ قبلی (WAV، بعد پیوند)
    }
    try {
      var blob;
      if (it.driveId) blob = DriveApp.getFileById(it.driveId).getBlob().setName(it.name);   // نشانیِ ریلیزِ برخی‌شان دیگر نیست (۴۰۴)
      else {
        var res = UrlFetchApp.fetch(it.url, { muteHttpExceptions: true, followRedirects: true });
        if (res.getResponseCode() !== 200) throw new Error('دانلود از ریلیز: HTTP ' + res.getResponseCode());
        blob = res.getBlob().setName(it.name);
      }
      var cap = '🎙 ' + tgEsc_(it.caption || it.name);
      try { tgApi_('sendAudio', { chat_id: tgChat_(), audio: blob, caption: cap, parse_mode: 'HTML', title: it.name, performer: 'موتور محتوا' }); r.how = 'sendAudio'; }
      catch (eA) {
        r.why = 'sendAudio: ' + String(eA.message).slice(0, 120);
        tgApi_('sendDocument', { chat_id: tgChat_(), document: blob, caption: cap, parse_mode: 'HTML' }); r.how = 'sendDocument';
      }
      r.ok = true;
    } catch (e) {
      r.why = (r.why ? r.why + ' · ' : '') + String(e.message).slice(0, 160);
      try { tgSend_('🎙 ' + (it.caption || it.name) + '\n' + (it.url || driveLink_(it.driveId))); r.how = 'پیوند'; r.ok = true; } catch (eL) { r.why += ' · پیوند هم نرفت: ' + String(eL.message).slice(0, 80); }
    }
    log.items = log.items.filter(function (x) { return x.name !== it.name; }).concat([r]);
    P.setProperty(PK.VBR_RESEND_LOG, JSON.stringify(log));
  }
  log.done = set.items.every(function (it2) { return log.items.some(function (x) { return x.name === it2.name && x.ok; }); });
  log.at = nowStr_();
  P.setProperty(PK.VBR_RESEND_LOG, JSON.stringify(log));
  var line = 'تلگرام — ارسالِ دوبارهٔ نمونه‌ها (' + set.tag + '): ' + log.items.map(function (x) {
    return x.name + ' · ' + x.at + ' · ' + (x.ok ? x.how : 'نرفت') + (x.why ? ' (' + x.why + ')' : ''); }).join(' | ');
  /* فقط Properties — نه سیاههٔ هاب: این در ساعتی است و خواندنِ هابِ ۲۹ مگابایتی در آن همان هزینه‌ای است که ۷.۶۳ از آن مُرد
     (`run_bridge_voice_test` ۲۶.۳). رسید در `_STATUS.tgResend` و ایمیلِ ۱۰ (صفِ ایمیل هم Properties است). */
  try { mailQueue_('تلگرام', log.done ? 'نمونه‌ها دوباره فرستاده شد' : 'ارسالِ دوبارهٔ نمونه‌ها — ناتمام', line); } catch (eQ) {}
  return log;
}

/** آنچه وارسیِ خودکار دربارهٔ همین فایل می‌داند، در کپشنِ خودش (۲۳.۰) — یا هیچ. */
function vbrNoteLine_(item, faD) {
  var f = faD || function (x) { return String(x); }, out = '';
  if (item && item.redoNote) out += '\n\n♻️ ' + tgEsc_(f(String(item.redoNote)));
  if (item && item.musicConv) out += '\n\n⚠️ موسیقیِ این فایل هم از تبدیلِ صدا گذشته است.';
  if (item && item.qualityWhy) {
    out += '\n\n⚠️ <b>وارسیِ خودکار:</b> ' + tgEsc_(f(String(item.qualityWhy))) +
           '. اگر جایی بد شنیده شد، قسمت و دقیقه را در تبِ «صداها»، ستونِ «ایرادِ فایلِ جانبی» بنویسید.';
  }
  return out;
}

function vbrTgTell_(item, speakerName, got) {
  var out = { sent: false, how: '', why: '' };
  try {
    if (CFG.VBR_TELL === false) { out.why = 'خاموش'; return out; }
    if (!tgEnabled_()) { out.why = 'تلگرام تنظیم نشده'; return out; }
  } catch (e0) { out.why = 'تلگرام در دسترس نیست'; return out; }

  var who = String(speakerName || (item && item.speaker) || '—');
  var ep = String((item && item.ep) || '—');
  var title = String((item && item.title) || '');
  var link = '';
  try { link = driveLink_((got && got.id) || item.outId || ''); } catch (eL) { link = ''; }

  /* متن کوتاه می‌مانَد چون caption در تلگرام سقف دارد و این پیام قرار
     است **در گوشی** خوانده شود، نه روی صفحهٔ بزرگ. */
  /* ══ رنگ، یا رنگ و روح (۷٫۷۳) ══
     «قسمت ۴۹ با صدای رضوی» ادعایی بود که نیمی‌اش درست بود: رنگ عوض شده
     بود و شیوهٔ خواندن نه. حالا همان‌جا که ادعا می‌شود، گفته می‌شود — چون
     او از تلگرام می‌شنود، نه از درایو. و «نامعلوم» ساکت می‌مانَد: هشداری
     که برای حالتِ سالم هم بلند شود، خوانده نمی‌شود. */
  var soul = String((item && item.soul) || '');
  var soulLine = '';
  if (soul === 'روح') {
    soulLine = '\n\n🎨 <b>رنگ و روح، هر دو</b> — این قسمت با شیوهٔ خواندنِ خودش ' +
               'خوانده و بعد تبدیل شده.';
  } else if (soul === 'لحن از نشانه‌ها') {
    soulLine = '\n\n🎨 <b>رنگ، و لحن از نشانه‌های متن</b> — ' +
               tgEsc_(String((item && item.soulWhy) || '')) +
               '. یعنی تعجب و پرسش و تعلیق از نشانه‌های خودِ متن می‌آید.';
  } else if (soul === 'رنگ‌تنها') {
    soulLine = '\n\n⚠️ <b>فقط رنگ</b> — ' +
               tgEsc_(String((item && item.soulWhy) || '')) +
               '. پس مکث و کشش و دامنه از او نیست؛ تبدیل رنگ را عوض می‌کند، ' +
               'شیوهٔ خواندن را نه.';
  }
  /* ══ و آنچه در این نمونه **نیست**، همان‌جا که می‌شنود (۸٫۱۴) ══
     ۸٫۱۰ این جمله را ساخت و در `say()` گذاشت، یعنی در پنجرهٔ دکمهٔ منو — و
     از ۷٫۸۲/۷٫۸۴ نمونه را بذر می‌سازد و هیچ‌کس آن پنجره را باز نمی‌کند. پس
     جمله‌ای که ساخته شد تا او اشتباهی قضاوت نکند، به او نمی‌رسید.
     «نسنجیده» با «سالم» یکی نیست، و اگر نشانه‌ای در متن نباشد، شنیدنِ
     چهار دقیقه دربارهٔ آن نشانه **هیچ** جوابی نمی‌دهد. */
  var markLine = '';
  /* `faDigitsOut_` در بخشِ ۲۵ است و بارکنندهٔ جزئیِ آزمون‌ها ممکن است آن را
     نداشته باشد — همان گاردی که `faP` چند خط پایین‌تر دارد. */
  var faD = function (x) {
    try { return faDigitsOut_(String(x)); } catch (eF) { return String(x); }
  };
  if (item && item.markHave != null) {
    var mr = (item.markRich == null) ? '' :
             (' (' + tgEsc_(faD(item.markRich)) + ' در هزار نویسه)');
    markLine = '\n\n🎵 <b>نشانه‌های لحن در این نمونه</b>' + mr + ': ' +
               tgEsc_(String(item.markHave || '—'));
    if (String(item.markMiss || '')) {
      markLine += '\n⚠️ <b>در این نمونه نیست، پس دربارهٔ این‌ها قضاوت نکنید:</b> ' +
                  tgEsc_(String(item.markMiss));
    } else {
      markLine += '\n✅ هر هفت نشانه هست — هر هفت را می‌توانید بسنجید.';
    }
    if (String(item.markWhy || '')) {
      markLine += '\n' + tgEsc_(String(item.markWhy));
    }
  }
  /* ══ گام و حالت‌ها، کوتاه (۸٫۲۴) ══
     caption سقفِ ۱۰۲۴ نویسه دارد و از قبل پر است؛ پس این دو سطر فقط وقتی
     می‌نشینند که جا باشد — بلندترشدن یعنی شکستنِ کلِ ارسال، که بدتر از
     نگفتنِ دو عدد است. */
  var pitchLine = vbrPitchLine_(item, faD);
  var spanLine = (item && item.spanLine) ? '\n🎭 ' + tgEsc_(String(item.spanLine)) : '';
  var head = String((item && item.label) || ('قسمت ' + ep));
  var capOf = function (extra) {
    return '🎙 <b>' + tgEsc_(head) + ' با صدای ' + tgEsc_(who) + '</b>' +
           (title ? '\n' + tgEsc_(title) : '') +
           '\n\nاین <b>آزمایشی</b> است و کنارِ فایلِ اصلی نشسته — ' +
           'صوتی که منتشر و ایمیل شد عوض نشده.' + soulLine + markLine + extra +
           '\n\nتنها چیزی که هیچ کدی جوابش را نمی‌دهد: <b>شبیهِ اوست؟</b>';
  };
  var capLen = function (c) { return String(c).replace(/<[^>]+>/g, '').length; };
  var noteLine = vbrNoteLine_(item, faD);                       // ۲۳.۰: اول ایراد، بعد عددها — در کوتاه‌شدن همین می‌مانَد
  var cap = capOf(noteLine + pitchLine + spanLine);
  if (capLen(cap) > 1000) cap = capOf(noteLine + pitchLine);
  if (capLen(cap) > 1000) cap = capOf(noteLine);

  /* ══ چند تکه ⇒ چند پیام، و هر کدام شمارهٔ خودش را دارد (۷٫۶۶) ══
     تا ۷٫۶۵ فقط `got.id` فرستاده می‌شد. با خروجیِ چندتکه آن یعنی نیمِ
     قسمت زیرِ عنوانِ «قسمت ۴۹ با صدای رضوی» — همان ادعای نیمه‌ای که
     همین نسخه در پوشهٔ درایو جلوش را گرفت. مرز در دو جا لازم است، چون
     او از تلگرام می‌شنود، نه از درایو. */
  /* ══ ۱۶.۸ — یک MP3ِ سبک، مثلِ نمونهٔ «ب» ══
     WAVِ چندتکه در خودِ تلگرام پخش نمی‌شد (۹.۹۲، «باید دانلود کنم»). رانر از ۱۶.۸ کنارِ تکه‌های WAV یک MP3ِ تک
     (تک‌کاناله، ۱۲۸k) هم می‌گذارد — قسمتِ ۱۸ دقیقه‌ای ~۱۷ مگابایت، زیرِ سقفِ ۵۰ مگابایتیِ هم UrlFetch و هم ربات.
     نشد ⇒ همان پله‌های قبلی (WAV، فایل، لینک)؛ سقوط به سمتِ کم‌راحت‌تر، نه سکوت. */
  var mp3 = (got && got.mp3 && got.mp3.url) ? got.mp3 : null;
  if (mp3 && (Number(mp3.bytes) || 0) < Number(CFG.VBR_MP3_MAX_BYTES || 48000000)) {
    try {
      var mr0 = UrlFetchApp.fetch(String(mp3.url), { muteHttpExceptions: true, followRedirects: true });
      if (mr0.getResponseCode() === 200) {
        var mb = mr0.getBlob().setName(head + ' — ' + who + '.mp3').setContentType('audio/mpeg');
        var mbN = mb.getBytes().length;
        tgApi_('sendAudio', { chat_id: tgChat_(), audio: mb, caption: cap, parse_mode: 'HTML',
                              title: head + ' — ' + who, performer: who });
        out.sent = true; out.how = 'MP3 (' + (Math.round(mbN / 104857.6) / 10) + ' مگابایت)';
        try { vbrTgMeasure_(item, who); } catch (eMs0) {}
        return out;
      }
      out.why = 'MP3: HTTP ' + mr0.getResponseCode();
    } catch (eMp) { out.why = 'MP3: ' + String(eMp && eMp.message || eMp).slice(0, 80); }
  }
  var ids = (got && got.ids && got.ids.length) ? got.ids
            : [String((got && got.id) || item.outId || '')];
  var faP = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
  var okAny = false;
  for (var pi = 0; pi < ids.length; pi++) {
    var blob = null;
    try { blob = DriveApp.getFileById(String(ids[pi])).getBlob(); }
    catch (eB) { blob = null; }
    if (!blob) continue;
    var capP = cap + (ids.length > 1
      ? '\n\n<b>تکهٔ ' + faP(pi + 1) + ' از ' + faP(ids.length) + '</b>' : '');
    var ttl = (item && item.label ? String(item.label) : 'قسمت ' + ep) + ' — ' + who +
              (ids.length > 1 ? ' (' + (pi + 1) + '/' + ids.length + ')' : '');
    var done = false;
    try {
      tgApi_('sendAudio', { chat_id: tgChat_(), audio: blob, caption: capP,
                            parse_mode: 'HTML', title: ttl, performer: who });
      out.how = 'صوت'; done = true;
    } catch (e1) { out.why = String(e1 && e1.message || e1).slice(0, 80); }
    if (!done) {
      try {
        tgApi_('sendDocument', { chat_id: tgChat_(), document: blob,
                                 caption: capP, parse_mode: 'HTML' });
        out.how = 'فایل'; done = true;
      } catch (e2) { out.why = String(e2 && e2.message || e2).slice(0, 80); }
    }
    if (done) okAny = true;
    /* یک تکهٔ نرفته یعنی مجموعه ناقص رسیده — پس به پلهٔ لینک سقوط
       می‌کنیم، نه اینکه «رفت» بگوییم. */
    else { okAny = false; break; }
  }
  if (okAny) { out.sent = true; try { vbrTgMeasure_(item, who); } catch (eMs) {} return out; }

  /* آخرین پله: حجم از سقف رد شده یا بایت‌ها خوانده نشدند. لینک همیشه
     می‌رود، وگرنه او اصلاً خبردار نمی‌شود که فایلی آمده. */
  try {
    tgSend_(cap + (link ? '\n\n' + link : '') +
            '\n<i>(حجمش برای تلگرام زیاد بود؛ از لینک بردارید.)</i>');
    out.sent = true; out.how = 'لینک'; return out;
  } catch (e3) { out.why = String(e3 && e3.message || e3).slice(0, 80); }
  return out;
}

/**
 * سرعتِ تکه‌ها در یک سطر (۹.۶۳) — میانهٔ نویسه بر ثانیه، تکه‌هایی که ۲۵٪ تندتر یا کندتر از میانه‌اند با ثانیهٔ شروعشان،
 * تکه‌هایی که دستورِ لحنشان دور افتاد، و اگر مدل وسطِ کار عوض شد. «بعد از دقیقهٔ ۴ تند شد» دیگر حدس نمی‌ماند.
 */
function vbrSpeedLine_(pst) {
  var P = (pst || []).filter(function (x) { return x && x.s > 0.5 && x.c > 0; });
  if (!P.length) return '';
  var r = P.map(function (x) { return x.c / x.s; }).sort(function (a, b) { return a - b; });
  var med = r[Math.floor(r.length / 2)], fast = [], slow = [], drop = [], mods = {};
  var mm = function (s) { var m = Math.floor(s / 60), ss = Math.round(s % 60); return m + ':' + (ss < 10 ? '0' : '') + ss; };
  P.forEach(function (x) {
    var v = x.c / x.s;
    if (v > med * 1.25) fast.push(mm(x.at) + ' (' + Math.round(v / med * 100) + '٪)');
    else if (v < med * 0.75) slow.push(mm(x.at) + ' (' + Math.round(v / med * 100) + '٪)');
    if (x.d) drop.push(mm(x.at));
    if (x.m) mods[x.m] = 1;
  });
  var mk = Object.keys(mods);
  return 'سرعت: میانه ' + (Math.round(med * 10) / 10) + ' نویسه در ثانیه در ' + P.length + ' تکه' +
         (fast.length ? ' · تندتر: ' + fast.slice(0, 6).join('، ') : '') +
         (slow.length ? ' · کندتر: ' + slow.slice(0, 6).join('، ') : '') +
         (drop.length ? ' · بی دستورِ لحن: ' + drop.slice(0, 6).join('، ') : '') +
         (mk.length > 1 ? ' · مدل وسطِ کار عوض شد: ' + mk.join(' ⇐ ') : '');
}

/** ⇒ {hold, why}. نگه می‌دارد و بارِ بعد را می‌شمارد (۹.۶۳). فقط نمونه‌ها؛ قسمتِ واقعی هرگز. */
function vbrRiseHold_(it) {
  var out = { hold: false, why: '' };
  var re = it && it.riseEnd, max = Number(CFG.VBR_RISE_MAX) || 0;
  if (!re || !(max > 0) || !/^نمونه/.test(String(it.key || '')) || !it.tagBase) return out;
  if (!(Number(re.pct) > max)) return out;
  var k = String(it.speaker || '').trim() + '|' + String(it.tagBase);
  var mp = vbrModelPk_('VSOUL_RETRY'), n = Number(mp[k]) || 0;
  if (n >= Math.max(0, Number(CFG.VBR_RISE_RETRY) || 0)) {
    it.riseWarn = 'پایانِ بالارونده ' + re.pct + '٪ (سقف ' + max + '٪) — پس از ' + (n + 1) + ' بار ساخت همین ماند';
    return out;
  }
  mp[k] = n + 1;
  try { props_().setProperty('VSOUL_RETRY', JSON.stringify(mp)); } catch (e) { return out; }
  out.hold = true;
  out.why = 'پایانِ جمله‌ها ' + re.pct + '٪ بالارونده (سقف ' + max + '٪) — بارِ ' + (n + 2) + ' ساخته می‌شود';
  return out;
}

/**
 * پس از صوتِ نمونه (۹.۶۳): سنجش‌ها در یک پیامِ جدا — کپشن سقفِ ۱۰۲۴ نویسه دارد و همین عددها اول بریده می‌شدند — و
 * صدای جمینای **پیش از تبدیل**: «آ» را «آو» می‌گوید یا نه، یک بار شنیدن جواب می‌دهد کار از خواندن است یا از تبدیل.
 */
function vbrTgMeasure_(item, who) {
  if (!item || !/^نمونه/.test(String(item.key || ''))) return false;
  var L = [], h = item.hearOut || {}, x = item.hxOut || {};
  if (item.speedLine) L.push('⏱ ' + item.speedLine);
  if (item.riseEnd) L.push('📈 پایانِ جمله‌ها: ' + item.riseEnd.rise + ' از ' + item.riseEnd.pauses + ' بالارونده (' + item.riseEnd.pct + '٪)' +
                           (item.riseWarn ? ' — ' + item.riseWarn : ''));
  if (h.khOut != null) L.push('«خ»ِ افزوده از تبدیل: ' + h.khOut + (h.khAlt != null ? (item.hx ? ' (پیش از درمان ' + h.khAlt + ')' : ' · تبدیلِ دوم ' + h.khAlt) : '') +
                              (x.ok ? ' · درمان ' + x.frames + ' قاب (' + x.pct + '٪)' : (x.why ? ' · درمان نشد: ' + x.why : '')));
  if (item.srcVoice) L.push('صدای مبدأِ جمینای: ' + item.srcVoice);
  /* ۱۳.۱: وارسیِ کیفیت — همان «لرزش» و «خروسی» که او می‌شنود، به عدد و با جا. */
  var qo = item.qualityOut || null;
  if (qo && qo.sec) {
    L.push('🔬 کیفیت: شکستنِ صدا ' + qo.crackPerMin + ' بار در دقیقه (' + (qo.cracks || []).length + ' جا' +
           ((qo.cracks || []).length ? '، نخستین‌ها: ' + qo.cracks.slice(0, 5).map(function (c) { return c.t + 'ث ' + c.fromHz + '⇐' + c.toHz; }).join('، ') : '') +
           ') · لرزش ' + qo.jitterSt + ' نیم‌پرده' + (qo.shimmerDb != null ? ' · لرزشِ بلندی ' + qo.shimmerDb + ' دسی‌بل' : '') + ((qo.bounds || []).length ? ' · مرزِ ناهموار ' + qo.bounds.length : '') +
           (qo.bad ? ' — ❌ ' + qo.bad : ' — سالم') +
           (qo.retry ? ' · ساختِ دوباره (صافی ' + qo.retry.filterRadius + '): شکستن ' + qo.retry.crackPerMin + '، لرزش ' + qo.retry.jitterSt + (qo.retry.kept ? ' ⇐ همین ماند' : ' ⇐ اولی ماند') : ''));
  }
  /* ۱۳.۵: «خش و خراش مثلِ نوارِ قدیمی» — در کدام مرحله افزوده شد (هر مرحله نسبت به فایلِ پیش از خودش، در همان لحظه). */
  var ck = item.crackleOut || null;
  if (ck && ck.conv) {
    var cv = function (o) { return o && o.addedPerMin != null ? String(o.addedPerMin) : '—'; };
    L.push('📼 خشِ افزوده (ضربه در دقیقهٔ گفتار): تبدیل ' + cv(ck.conv) +
           (ck.conv.nearBound != null ? ' (کنارِ مرزِ تکه‌ها ' + ck.conv.nearBound + '، دور از مرز ' + ck.conv.farBound + ')' : '') +
           ' · رنگ ' + cv(ck.colour) + ' · بلندی ' + cv(ck.loud) + ' · نرم‌کردنِ «خ» ' + cv(ck.soft) +
           (ck.conv.added && ck.conv.added.length ? ' — جاهای تبدیل: ' + ck.conv.added.slice(0, 6).join('، ') + 'ث' : ''));
  }
  /* ۱۳.۵: «کمی بم‌تر، در همان مفهوم» — نمونه‌های مقایسه از همان مبدأ. */
  (item.pitchAltOut || []).forEach(function (a) {
    L.push('🎚 گامِ ' + a.pitch + ' (' + a.delta + ' نیم‌پرده)' + (a.url ? ': ' + a.url : '') +
           (a.medianHz != null ? ' · میانه ' + a.medianHz + ' هرتز' : '') + (a.crackPerMin != null ? ' · شکستن ' + a.crackPerMin + '/دقیقه' : '') +
           (a.crackle != null ? ' · خشِ تبدیل ' + a.crackle : '') + (a.why ? ' — نشد: ' + a.why : ''));
  });
  /* ۱۳.۹: سایشی‌ها (س ش چ ج / ه خ) در هر مرحله — مرحله‌ای که تیزی را بیش از همه پایین آورد، مقصر نامیده می‌شود. */
  var fr = item.fricOut || null;
  if (fr && fr.stages) {
    L.push('🔬 سایشی‌ها (۳ تا ۱۲ کیلوهرتز، ' + (fr.nSib || 0) + ' قابِ «س/ش/چ/ج» و ' + (fr.nH || 0) + ' قابِ «ه/خ» در مبدأ):');
    fr.stages.forEach(function (s) {
      L.push('  · ' + s.name + ': مرکزِ طیف ' + (s.sibCentroid != null ? s.sibCentroid : '—') + ' هرتز · تیزی ' +
             (s.sibSharpDb != null ? s.sibSharpDb : '—') + ' دسی‌بل · «خ‌شدگیِ ه» ' + (s.hKhDb != null ? s.hKhDb : '—') + ' دسی‌بل' +
             (s.dSharp != null ? ' (تیزی ' + (s.dSharp > 0 ? '+' : '') + s.dSharp + ' نسبت به مرحلهٔ قبل)' : ''));
    });
    if (fr.guiltySib) L.push('  ⇐ بیشترین کُندشدنِ «س/ش»: ' + fr.guiltySib + (fr.guiltyH ? ' · بیشترین «خ»شدنِ «ه»: ' + fr.guiltyH : ''));
  }
  (item.variantsOut || []).forEach(function (a) {
    L.push('🆚 ' + a.label + (a.url ? ': ' + a.url : '') + (a.medianHz != null ? ' · میانه ' + a.medianHz + ' هرتز' : '') +
           (a.fric && a.fric.sibSharpDb != null ? ' · تیزیِ «س» ' + a.fric.sibSharpDb + ' · «خ‌شدگیِ ه» ' + a.fric.hKhDb : '') +
           (a.why ? ' — نشد: ' + a.why : ''));
  });
  if (item.modelOldWhy) L.push('🆚 مدلِ پیشین: ' + item.modelOldWhy);
  /* ۱۲.۵: سنجهٔ اوج — همان «ناگهان زیر» که او می‌شنود، به عدد. */
  var fo = item.f0Out || {}, fc = item.f0capOut || null;
  if (fo.p95Hz != null) L.push('📈 اوجِ زیروبم: میانه ' + fo.medianHz + ' هرتز · ۹۵٪ زیرِ ' + fo.p95Hz + ' هرتز · ' +
                               (fo.highPct != null ? fo.highPct + '٪ قاب‌ها بیش از ۴ نیم‌پرده بالای میانه' : '') +
                               (fo.overPct != null ? ' · ' + fo.overPct + '٪ بالای سقفِ ' + fo.capHz + ' هرتز' : ''));
  if (fc) L.push(fc.why ? '🧢 سقفِ اوج نشد: ' + fc.why
                        : '🧢 سقفِ اوج (' + fc.capSt + ' نیم‌پرده بالای ' + fc.targetHz + ' = ' + fc.capHz + ' هرتز): ' + fc.regions + ' جا، ' +
                          fc.sec + ' ثانیه با گامِ ' + fc.pitch + ' جایگزین شد · پیش ' + fc.overBefore + '٪ ⇒ پس ' + fc.overAfter + '٪ بالای سقف');
  if (item.segPOut) L.push('🎚 زیروبمِ هر تکه (آزمایشی): ' + item.segPOut.moved + ' از ' + item.segPOut.of + ' تکه برگردانده شد — بیشترین فاصلهٔ تکه با صدای گوینده ' +
                          item.segPOut.maxDev + ' نیم‌پرده؛ تا ' + item.segPOut.tol + ' دست نخورد، بیشترش با سقفِ ' + item.segPOut.cap + ' جبران شد.');
  if (L.length) tgSend_('🔬 سنجشِ همین نمونه (' + who + ')\n' + L.join('\n'));
  if (item.srcId) {
    var b = null;
    try { b = DriveApp.getFileById(String(item.srcId)).getBlob(); } catch (eB) { b = null; }
    if (b) {
      var cap = '🎧 همان متن، صدای جمینای (' + String(item.srcVoice || '') + ') **پیش از تبدیل** — اگر «آ» این‌جا هم «آو» است، از گویندهٔ جمیناست، نه از تبدیل.';
      try { tgApi_('sendAudio', { chat_id: tgChat_(), audio: b, caption: cap.replace(/\*\*/g, ''), title: 'پیش از تبدیل — ' + who }); }
      catch (eA) { try { tgApi_('sendDocument', { chat_id: tgChat_(), document: b, caption: cap.replace(/\*\*/g, '') }); } catch (eD) {} }
    }
  }
  return true;
}

/** نامِ فارسیِ هر گوینده، از همان `docs/voices.json` که بخشِ ۳۳ می‌خوانَد. */
/** زیروبمِ میانهٔ ضبط‌های خودِ گوینده از کارتِ سبک، یا '' (۸.۳۷). */
function vbrStyleHz_(speaker) {
  try {
    var doc = vintReadResult_();
    var sp = doc && doc.speakers && doc.speakers[String(speaker)];
    var hz = Number(sp && sp.style && sp.style.medianHz);
    return (isFinite(hz) && hz >= 60 && hz <= 350) ? String(Math.round(hz * 10) / 10) : '';
  } catch (e) { return ''; }
}

function vbrSpeakerNames_() {
  var out = {};
  try {
    var doc = vintReadResult_();
    var sp = (doc && doc.speakers) || null;
    if (!sp || typeof sp !== 'object') return out;
    for (var k in sp) {
      if (!Object.prototype.hasOwnProperty.call(sp, k)) continue;
      if (sp[k] && sp[k].name) out[k] = String(sp[k].name);
    }
  } catch (e) {}
  return out;
}

var VBR_TAB = 'کارنامهٔ پلِ صدا';
var VBR_HEADERS = ['زمان', 'قسمت', 'گوینده', 'نتیجه', 'توضیح', 'ثانیه', 'دقیقهٔ کار'];

/**
 * یک ردیف در تاریخچه — موفق و ناموفق، هر دو.
 *
 * `_STATUS.json` جوابِ «الان چند تا» را می‌دهد؛ سؤالی که وقتی چیزی خراب
 * می‌شود واقعاً می‌پرسی «از کِی» است، و جوابش فقط از تاریخچه درمی‌آید.
 * همان دلیلی که تبِ «کاربردِ جزوه» برایش ساخته شد.
 */
function vbrLog_(hub, item, result, note) {
  try {
    var h = hub || getHub_();
    var sh = h.getSheetByName(VBR_TAB);
    if (!sh) {
      sh = h.insertSheet(VBR_TAB);
      sh.appendRow(VBR_HEADERS);
    }
    sh.appendRow([nowStr_(), String(item.key || ''), String(item.speaker || ''),
                  String(result || ''), String(note || '').slice(0, 300),
                  Number(item.seconds) || '', Number(item.jobMinutes) || '']);
  } catch (e) {
    try { logLine_('کارنامهٔ پل نوشته نشد: ' + e.message); } catch (e2) {}
  }
}

/** چند روز است قدیمی‌ترین درخواستِ بی‌جواب مانده. */
function vbrStuckDays_() {
  var d = vbrRead_(), worst = 0, now = new Date().getTime();
  for (var i = 0; i < d.items.length; i++) {
    if (String(d.items[i].status || '') !== 'در انتظار') continue;
    var t = parseWhen_(String(d.items[i].redoAt || d.items[i].at || ''));   // ۲۳.۰: برگشته به صف، از همان برگشت
    if (isNaN(t)) continue;
    var days = Math.floor((now - t) / 86400000);
    if (days > worst) worst = days;
  }
  return worst;
}

/**
 * آنچه از فایل‌های جانبیِ هر گوینده **واقعاً به او رسید** (۲۳.۰).
 *
 * سطرِ روزانه از ۵ نوامبر می‌گفت «ساخته‌شده: ۹۸ · رهاشده: ۱» و `ok: true` بود، در حالی که از ۳۱ فایلِ گلدوز هیچ‌کدام به تلگرام نرسیده
 * بود: «ردِ کیفیت» اصلاً شمرده نمی‌شد. شاهدِ تحویل روی خودِ ردیف است (`told`)؛ ردیف‌های پیش از ۲۳.۰ آن را ندارند و از وضعیتشان خوانده
 * می‌شوند. بی هیچ فراخوانِ شبکه و بی خواندنِ تازه: همان صف و همان ردیف‌های «صداها» که بالا خوانده شده‌اند.
 * ⇒ [{ speaker, name, last, lastAt, fails, why, stuck, line }] فقط برای گویندهٔ روشن که کلیدِ فایلِ جانبی‌اش «خیر» نیست.
 */
function vbrSide_(items, rows) {
  var out = [], now = new Date().getTime();
  if (CFG.VBR_TELL === false) return out;                       // فرستادن خاموش است ⇒ «نرسید» ایراد نیست
  var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
  var need = Math.max(1, Number(CFG.VBR_SIDE_FAILS) || 3), win = Math.max(1, Number(CFG.VBR_SIDE_DAYS) || 14) * 86400000;
  for (var r = 0; r < (rows || []).length; r++) {
    var key = String(rows[r][PC.KEY - 1] || '').trim();
    if (!key || !personaOn_(rows[r][PC.ON - 1]) || vbrSideOff_(rows[r])) continue;
    var mine = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], st = String(it.status || '');
      if (String(it.speaker) !== key || !vbrRealEp_(it.ep) || st === 'در انتظار' || !st) continue;
      mine.push({ key: String(it.key), at: String(it.doneAt || ''), t: parseWhen_(String(it.doneAt || '')) || 0,
                  got: st === 'رسید' && it.told !== false,
                  why: String(it.toldWhy || it.qualityWhy || it.lastWhy || st) });
    }
    if (!mine.length) continue;
    mine.sort(function (a, b) { return b.t - a.t; });
    var o = { speaker: key, name: String(rows[r][PC.NAME - 1] || key), last: '', lastAt: '', fails: 0, why: '', stuck: false, line: '' };
    for (var m = 0; m < mine.length; m++) {
      if (mine[m].got) { o.last = mine[m].key; o.lastAt = mine[m].at; break; }
      if (!o.fails) o.why = mine[m].why;
      o.fails++;
    }
    o.stuck = o.fails >= need && (now - mine[0].t) < win;
    var lp = o.last.split(':');
    o.line = (o.stuck ? '⚠️ ' : '') + 'آخرین فایلِ «' + o.name + '» در تلگرام: ' +
             (o.last ? (lp[0] === 'special' ? 'درسِ ' : 'قسمتِ ') + fa(lp[1]) + ' (' + fa(o.lastAt.slice(0, 10)) + ')' : 'هنوز هیچ‌کدام') +
             (o.fails ? '؛ ' + fa(o.fails) + ' فایلِ پس از آن نرسیده' + (o.stuck ? ' — ' + fa(o.why) : '') : '');
    out.push(o);
  }
  return out;
}

/**
 * وضعیتِ روزانه — سطری که **هر روز** هست، حتی وقتی خبری نیست.
 *
 * سطرِ خالی نه خبر است نه هشدار؛ فقط شبیهِ سلامت است. همان درسی که
 * `voiceIntake.line` و `handoutStatus_().line` از آن آمدند.
 */
function vbrStatus_() {
  var out = { on: CFG.VBR_ON !== false, replace: CFG.VBR_REPLACE === true,
              waiting: 0, done: 0, abandoned: 0, stuckDays: 0, ok: true, line: '',
              answered: 0, tooBig: 0, tooBigWhy: '',
              colourOnly: 0, colourWhy: '', rejected: 0, side: [], sideStuck: 0 };
  try {
    var d = vbrRead_();
    /* ══ «هرگز نوشته نشده» ≠ «نوشته شد و خالی بود» ══
       همان تفکیکی که `voicebridge.py` سرِ `rev < 1` می‌گذارد — ولی آن‌جا
       فقط گردش‌کار را قرمز می‌کند، و گردش‌کار را صاحبِ برنامه نمی‌بیند.
       سمتِ موتور هم باید همین را بگوید، وگرنه «هنوز هیچ قسمتی تبدیل
       نشده» شبیهِ سلامت خوانده می‌شود در حالی که یعنی کارِ شبانه اصلاً
       به این بخش نرسیده.

       و **بلافاصله** پس از `vbrRead_` خوانده می‌شود، نه پایین‌تر: اگر
       یکی از فراخوانی‌های بعدی پرت کند، `everWritten` نامقدار می‌مانَد و
       سطرِ روزانه کارِ شبانه را به چیزی متهم می‌کند که نکرده. اتهام باید
       از جایی بیاید که نمی‌تواند به‌خطا بیفتد. */
    out.rev = Number(d.rev) || 0;
    out.everWritten = out.rev >= 1;
    /* ══ «بی‌پاسخ» با «پاسخ آمد و برداشته نشد» یکی نیست (۷٫۶۶) ══
       تا ۷٫۶۵ هر ردیفِ «در انتظار» بی‌پاسخ حساب می‌شد، پس یک خروجیِ
       بزرگ‌ترازِ سقف سه روز بعد یافتهٔ `voice-bridge-stuck` می‌ساخت با
       جملهٔ «هیچ خروجی‌ای ننشسته» — که **دروغ** بود: نشسته بود، ما
       نمی‌توانستیم برش داریم. همان «متهم کردنِ طرفِ اشتباه» (۷٫۱۸/۷٫۳۲).

       ══ و چرا از خودِ ردیف خوانده می‌شود، نه از نقشه ══
       نسخهٔ اولِ همین بند `vbrMapCached_()` را صدا می‌زد. ولی `vbrStatus_`
       را `writeStatus_` صدا می‌زند — یعنی سرِ `healthCheck` و هر
       `syncCatalog` — پس یک فراخوانِ شبکه به داغ‌ترین تابعِ موتور اضافه
       می‌شد. این **عیناً** اشتباهِ ۷٫۶۳ است: هزینه گذاشتن روی همان تابعی
       که تازه از هزینه مُرده بود. و سه مجموعهٔ آزمون هم همان‌جا شکستند،
       چون پاسخ‌های ماک‌شدهٔ مدل یکی جابه‌جا شد.
       شاهد همان‌جایی نوشته می‌شود که حادثه رخ داده: `vbrIngest_` روی ردیف
       `hardWhy` می‌زند. پس این شمارش **هیچ خواندنِ تازه‌ای ندارد** — همان
       شرطِ `selfVerifyMap_`. */
    for (var i = 0; i < d.items.length; i++) {
      var itS = d.items[i];
      var st = String(itS.status || '');
      if (st === 'در انتظار') {
        out.waiting++;
        var hw = String(itS.hardWhy || '');
        /* «پاسخ آمد» یعنی یا سقف جلویش را گرفت، یا دستِ‌کم یک تلاش شده —
           هر دو فقط وقتی ممکن‌اند که نقشه نشانی داشته باشد. ردیفی که
           هیچ‌کدام را ندارد، واقعاً بی‌پاسخ است. */
        if (hw || (Number(itS.tries) || 0) > 0) out.answered++;
        if (hw) {
          out.tooBig++;
          if (!out.tooBigWhy) out.tooBigWhy = String(itS.key) + ' — ' + hw;
        }
        /* ══ رنگ بی روح، گفته می‌شود پیش از رسیدن (۷٫۷۳) ══
           «نامعلوم» شمرده نمی‌شود: نبودِ نشانه یعنی نمی‌دانیم، و هشداری
           برای حالتی که ممکن است سالم باشد، هشداری است که خوانده نمی‌شود
           (۷٫۴۰). ولی «رنگ‌تنها» را **می‌دانیم**، و دانستنش پیش از شنیدنِ
           پانزده دقیقه صرفه‌جویی است. */
        if (String(itS.soul || '') === 'رنگ‌تنها') {
          out.colourOnly++;
          if (!out.colourWhy) {
            out.colourWhy = String(itS.key) + ' — ' + String(itS.soulWhy || '');
          }
        }
      }
      else if (st === 'رسید') out.done++;
      else if (st === 'رهاشده') out.abandoned++;
      else if (st === 'ردِ کیفیت') out.rejected++;                // ۲۳.۰: تا این نسخه هیچ‌جا شمرده نمی‌شد
    }
    out.stuckDays = vbrStuckDays_();
    var prows = vbrSpeakerRows_();          // یک بار، برای هر دو پرسش
    out.speaker = vbrSpeakerOn_(prows);
    out.onceKeys = vbrSpeakerOnce_(prows);
    try { out.pickedKeys = vbrSpeakerPicked_(prows); } catch (ePk) { out.pickedKeys = []; }
    try { out.side = vbrSide_(d.items, prows); } catch (eSd) { out.side = []; }
    for (var sd = 0; sd < out.side.length; sd++) if (out.side[sd].stuck) out.sideStuck++;
    /* مشکلِ دوم به سطر **اضافه** می‌شود، نه اینکه جایش را بگیرد — ۷٫۲۲
       اینجا `return` می‌کرد و شمارشِ گیرکردن را هم کور می‌کرد. */
    var qi = vbrQueueIdOk_();
    if (!qi.ok) out.queueId = qi;
    var qs = vbrQueueShare_();
    if (!qs.ok) out.queueShare = qs;
  } catch (e) { out.error = e.message; }

  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (e) { return String(n); } };
  if (!out.on) {
    out.line = 'پلِ رنگِ صدا: خاموش است.';
    return out;
  }
  var bits = [];
  if (out.done) bits.push('ساخته‌شده: ' + fa(out.done));
  if (out.waiting) bits.push('در انتظار: ' + fa(out.waiting));
  if (out.abandoned) bits.push('رهاشده: ' + fa(out.abandoned));
  /* هر گوینده با آخرین فایلی که **به تلگرام رسید** (۲۳.۰) — عددِ «ساخته‌شده» جوابِ «به من رسید؟» نیست. */
  for (var sx = 0; sx < out.side.length; sx++) bits.push(out.side[sx].line);
  if (out.sideStuck) out.ok = false;
  /* این جدا از «در انتظار» گفته می‌شود، چون علتش جای دیگری است و راهِ
     حلش هم: گردش‌کار باید ریزتر تکه کند، نه اینکه صبر کنیم. */
  if (out.tooBig) {
    out.ok = false;
    bits.push('برداشته نشد (حجم): ' + fa(out.tooBig) +
              (out.tooBigWhy ? ' — ' + out.tooBigWhy : ''));
  }
  /* ══ «هرگز نوشته نشده» را **همیشه** بگو (۷٫۴۶) ══
     تا ۷٫۴۵ این جمله زیرِ شرطِ «گوینده‌ای روشن است» بود، پس دقیقاً در
     حالتِ شروع — که هیچ گوینده‌ای روشن نیست — هرگز نمی‌آمد. و همان حالت
     است که گردش‌کارِ voice-bridge را چهار بار پشتِ هم قرمز کرد با جملهٔ
     «موتور هرگز رویش ننوشته (rev 0)»، در حالی که سطرِ روزانه می‌گفت
     «هیچ گویندهٔ روشنی نیست» — که سالم به نظر می‌رسد.

     این دو یک چیز نیستند: «گوینده‌ای انتخاب نشده» تصمیمِ صاحبِ برنامه
     است، ولی «صف یک بار هم نوشته نشده» یعنی **کارِ شبانه هرگز به بخشِ ۳۶
     نرسیده** — و آن، هر کسی که روشن باشد یا نباشد، ایراد است. زنگی که در
     همان حالتی که برایش ساخته شده به صدا در نیاید، زنگ نیست (۷٫۲۲/۷٫۲۷/۷٫۳۹). */
  if (!out.everWritten) {
    out.ok = false;
    bits.push('صف یک بار هم نوشته نشده — یعنی کارِ شبانه هرگز به این بخش ' +
              'نرسیده' + (out.speaker ? '؛ و گویندهٔ «' + out.speaker + '» روشن است' : ''));
  }
  /* این ایراد نیست و `ok` را پایین نمی‌آورد: تبدیل درست کار کرده. ولی
     نتیجه‌اش نیمهٔ کار است و اگر گفته نشود، او پانزده دقیقه گوش می‌دهد تا
     خودش کشفش کند — همان چیزی که یک بار شد. */
  if (out.colourOnly) {
    bits.push('فقط رنگ (بی شیوهٔ خواندنِ او): ' + fa(out.colourOnly) +
              (out.colourWhy ? ' — ' + out.colourWhy : '') +
              '؛ برای «رنگ و روح» ردیفِ گوینده باید پیش از تولیدِ قسمت روشن باشد');
  }
  if (!bits.length) {
    /* ══ حالت‌های خالی، و کدامشان ایراد است ══
       «هیچ گوینده‌ای روشن نیست» سالم است و انتخابِ صاحبِ برنامه — و گفتنش
       همان کاری است که باید بکند: می‌گوید دقیقاً چه چیزی لازم است.
       هشداری که برای حالتِ سالم بزند، همان هشداری است که یاد می‌گیرند
       نادیده بگیرند. */
    if (!out.speaker && (out.pickedKeys || []).length) {
      /* ۷٫۶۲: همان منطق، برای ستونِ تیکِ قسمت‌های تولیدشده. صاحبِ برنامه
         ۲۴ سپتامبر درس‌نامه ۴۹ را تیک زد و سطرِ روزانه گفت «هیچ گویندهٔ
         روشنی نیست» — که سالم به نظر می‌رسد در حالی که کارِ تیک‌خورده‌اش
         اصلاً به صف نمی‌رسید. سطری که حالتِ زنده را سالم نشان بدهد، همان
         سطری است که خوانده شدنش را از دست می‌دهد. */
      bits.push('هیچ ردیفی روشن نیست، ولی «' + out.pickedKeys.join('» و «') +
                '» قسمتِ تولیدشده تیک خورده — همان‌ها تبدیل می‌شوند');
    } else if (!out.speaker && (out.onceKeys || []).length) {
      /* حالتی که تا ۷٫۴۵ اصلاً وجود نداشت و حالا باید نامش برده شود:
         ردیف خاموش است ولی قسمت‌های موردی دارد. گفتنِ «هیچ گویندهٔ روشنی
         نیست» اینجا دروغ نیست ولی گمراه‌کننده است — کاری هست که قرار است
         بشود. */
      bits.push('هیچ ردیفی روشن نیست، ولی «' + out.onceKeys.join('» و «') +
                '» قسمت‌های موردی دارد — همان‌ها تبدیل می‌شوند و بس');
    } else if (!out.speaker) {
      bits.push('هیچ گویندهٔ روشنی در «صداها» نیست — تا ردیفی روشن نشود ' +
                '(یا شمارهٔ قسمتی در «قسمت‌های موردی» نوشته نشود) ' +
                'قسمتی برای تبدیل انتخاب نمی‌شود');
    } else {
      bits.push('هنوز هیچ قسمتی تبدیل نشده');
    }
  }
  out.line = 'پلِ رنگِ صدا — ' + bits.join(' · ');
  /* این جمله هر روز می‌آید و عمدی است: تا وقتی جای صوتِ منتشرشده را
     نگرفته، نبودِ این جمله می‌تواند به‌معنای «پس گرفت» خوانده شود. */
  out.line += out.replace
    ? ' · ⚠️ صوتِ منتشرشده **با همین** ساخته می‌شود.'
    : ' · فایلِ تبدیل‌شده کنارِ اصل می‌نشیند؛ صوتِ منتشرشده عوض نشده.';
  var days = Math.max(1, Number(CFG.VBR_STUCK_DAYS) || 3);
  if ((out.waiting - out.answered) > 0 && out.stuckDays >= days) {
    out.ok = false;
    out.line += ' — و ' + fa(out.stuckDays) + ' روز است پاسخی از گردش‌کارِ پل نرسیده.';
  }
  if (out.queueShare) {
    out.line += out.queueShare.fixed
      ? ' ⚠️ اشتراکِ «' + vbrFileName_() + '» بسته بود و باز شد — تا این ' +
        'لحظه گردش‌کار به‌جای صف یک صفحهٔ HTML می‌گرفت و قرمز می‌شد.'
      : ' ⚠️ اشتراکِ «' + vbrFileName_() + '» بسته است و باز نشد (' +
        (out.queueShare.error || '—') + ') — تا باز نشود هیچ قسمتی تبدیل نمی‌شود.';
    if (!out.queueShare.fixed) out.ok = false;
  }
  if (out.queueId) {
    out.ok = false;
    out.line += ' ⚠️ شناسهٔ «' + vbrFileName_() + '» عوض شده — گردش‌کار دنبالِ ' +
                out.queueId.want + ' می‌گردد ولی فایل حالا ' + out.queueId.got +
                ' است. تا به‌روز نشدنِ VBR_QUEUE_ID هیچ قسمتی تبدیل نمی‌شود.';
  }
  /* مدل‌های تحویلی (۸.۴۱) — فقط وقتی چیزی هست: شکست، یا رسیدنِ این هفته. */
  try {
    var ms = vbrModelStatus_();
    out.models = ms;
    if (ms.line) out.line += ' · ' + ms.line;
    if (ms.fail) out.ok = false;
  } catch (eMs) {}
  return out;
}

/**
 * درخواستی که بی‌پاسخ بماند، **خودش** یافته است.
 *
 * درسِ بانکِ موسیقی (هفت هفته سکوت، صفر فایل) از روزِ اول اعمال می‌شود،
 * نه پس از آن. و یک شبِ بد یافته نمی‌سازد.
 */
function vbrStuckCheck_(hub, st) {
  try {
    var days = Math.max(1, Number(CFG.VBR_STUCK_DAYS) || 3);
    /* ردیفی که نقشه جوابش را دارد بی‌پاسخ نیست — حتی اگر برداشته نشده
       باشد. آن یکی موضوعِ دیگری است و یافتهٔ خودش را دارد (۷٫۶۶). */
    if (!st || st.stuckDays < days) return false;
    if ((Number(st.waiting) || 0) - (Number(st.answered) || 0) <= 0) return false;
    logSelfFinding_(hub || getHub_(), {
      priority: 'جدی', category: 'پلِ صدا', key: 'voice-bridge-stuck',
      title: 'صفِ پلِ رنگِ صدا ' + st.stuckDays + ' روز است بی‌پاسخ مانده',
      detail: st.waiting + ' قسمت در «' + vbrFileName_() + '» منتظرند و هیچ ' +
              'خروجی‌ای در ' + (CFG.VBR_MAP || 'docs/voice-renders.json') +
              ' ننشسته. یعنی تبدیل انجام نمی‌شود.',
      instruction: 'در گیت‌هاب تبِ Actions را ببین: گردش‌کارِ `voice-bridge` ' +
                   'اجرا شده؟ قرمز است؟ صفِ درایو «هرکس با لینک» هست؟ ' +
                   'اگر اجرا سبز است ولی نقشه عوض نشده، مرحلهٔ آپلودِ ' +
                   'release asset را نگاه کن. پس از اصلاح، فردا وارسی کن ' +
                   'که ردیفِ تازه‌ای در «' + VBR_TAB + '» نشسته باشد.',
      owner: ROWNER_CODE
    });
    return true;
  } catch (e) { return false; }
}

/**
 * گوینده‌ای که چند فایلِ پیاپی‌اش به تلگرام نرسید، **خودش** یافته است (۲۳.۰).
 *
 * خواستهٔ ۵ نوامبر («برای هر قسمت جدید یک MP3 جدا») هفت هفته برای گلدوز اجرا نشد و هیچ سنجه‌ای نگفت: گردش‌کار سبز بود، صف خالی
 * می‌شد، و «ردِ کیفیت» فقط در کارنامهٔ پل نوشته می‌شد که او باز نمی‌کند.
 */
function vbrSideCheck_(hub, st) {
  try {
    if (!st || !(Number(st.sideStuck) || 0)) return false;
    var bad = (st.side || []).filter(function (s) { return s.stuck; });
    logSelfFinding_(hub || getHub_(), {
      priority: 'جدی', category: 'پلِ صدا', key: 'voice-side-undelivered',
      title: 'فایلِ جانبیِ ' + bad.map(function (s) { return '«' + s.name + '»'; }).join(' و ') + ' به تلگرام نمی‌رسد',
      detail: bad.map(function (s) {
        return s.name + ': ' + s.fails + ' فایلِ پیاپی نرسید (آخرین رسیده: ' + (s.last || 'هیچ') + ')؛ علتِ آخری: ' + s.why;
      }).join(' · '),
      instruction: 'صاحبِ کانال برای هر قسمتِ تازه یک MP3ِ جدا می‌خواهد (R-20261105-02). ستونِ «نتیجه» و «توضیح» در «' + VBR_TAB +
                   '» و فیلدهای told/toldWhy/qualityWhy ردیف‌های آخر در «' + vbrFileName_() + '» را ببین؛ علت را در رانر یا در ' +
                   '`vbrIngest_` درست کن، نه با بالا بردنِ سقف.',
      owner: ROWNER_CODE
    });
    return true;
  } catch (e) { return false; }
}

/**
 * خروجی‌ای که آمد و در سقفِ دانلود جا نشد، **خودش** یافته است — و
 * موضوعش با «بی‌پاسخ ماندن» یکی نیست.
 *
 * ══ چرا یافته و نه یک جملهٔ دیگر در ایمیل ══
 * یک جمله در ایمیلِ فردا جایش را به جملهٔ دیگری می‌دهد؛ یافته نه. و
 * این وضع تا نسخهٔ تازهٔ کد (یا گردش‌کار) عوض نشود خودبه‌خود حل نمی‌شود،
 * پس صفِ `NEEDS_CODE` جای درستش است. بدونِ این، ردیف در «در انتظار»
 * می‌مانَد و سه روز بعد `voice-bridge-stuck` گردش‌کار را به کاری متهم
 * می‌کند که کرده است.
 *
 * یک شبِ بد یافته نمی‌سازد لازم نیست اینجا: این حالت گذرا نیست — حجمِ
 * فایل فردا کوچک‌تر نمی‌شود.
 *
 * ══ و چرا درِ دومی روی `healthCheck` گذاشته نشد ══
 * قاعدهٔ ۷٫۳۹/۷٫۴۶ می‌گوید وارسی را روی مسیرِ مستقل هم بگذار. ولی ۷٫۶۳
 * بهایش را داد: شش درِ دومِ مستقل روی همان یک تابعِ روزانه سوار شده بود
 * و هیچ‌کس جمعشان را با سقف نسنجیده بود — و آن تابع مُرد. اینجا کانالِ
 * مستقل از قبل هست و هزینه‌ای ندارد: `vbrStatus_().line` هر روز در
 * ایمیلِ ۱۰:۰۰ می‌آید و خودش این وضع را با نام می‌گوید. یافته حافظهٔ
 * دیرپاست، سطرِ روزانه چشمِ هر روز.
 */
function vbrBigCheck_(hub, st) {
  try {
    if (!st || !(Number(st.tooBig) || 0)) return false;
    logSelfFinding_(hub || getHub_(), {
      priority: 'جدی', category: 'پلِ صدا', key: 'voice-bridge-toobig',
      title: 'خروجیِ پل آمد ولی از سقفِ دانلودِ Apps Script بزرگ‌تر است',
      detail: st.tooBig + ' قسمت در «' + vbrFileName_() + '» خروجی دارند و ' +
              'برداشته نمی‌شوند' + (st.tooBigWhy ? ' (' + st.tooBigWhy + ')' : '') +
              '. `UrlFetchApp` پاسخِ بزرگ‌تر از ۵۰ مگابایت را نمی‌گیرد، پس ' +
              'هیچ تلاشِ دوباره‌ای این را حل نمی‌کند — و همین است که این ' +
              'ردیف‌ها «رهاشده» نمی‌شوند.',
      instruction: 'گردش‌کارِ `voice-bridge` باید خروجی را ریزتر تکه کند: ' +
                   '`tools/voicebridge.py` تکه‌ها را زیرِ VBR_PIECE_MB نگه ' +
                   'می‌دارد و `urls` می‌نویسد. اگر نقشه هنوز `url` تکی دارد، ' +
                   'یعنی گردش‌کار با نسخهٔ قدیمی اجرا شده — دوباره اجرا شود. ' +
                   'پاسخ را با کلیدِ همین یافته در manifest بنویس.',
      owner: ROWNER_CODE
    });
    return true;
  } catch (e) { return false; }
}

/**
 * دورِ شبانهٔ پل.
 *
 * ترتیب عمدی است: اول برداشتِ پاسخ‌ها (تا صف باز شود)، بعد درخواستِ تازه.
 * برعکسش یعنی سقفِ صف با ردیف‌هایی پر می‌ماند که جوابشان همین حالا
 * آماده بود.
 */
/**
 * صف را بنویس، حتی وقتی چیزی برای نوشتن نیست.
 *
 * ══ چرا لازم است (۷٫۴۰) ══
 * `voicebridge.py` هر صفِ `rev < 1` را رد می‌کند و این عمدی است: «هرگز
 * نوشته نشده» با «نوشته شد و خالی بود» یکی نیست، و سبزِ «۰ قسمت» روی
 * فایلی که موتور هرگز ندیده، یک سبزِ دروغ است (۷٫۳۳).
 *
 * ولی تا پیش از این، موتور صف را فقط وقتی می‌نوشت که **کاری** داشت —
 * یعنی گوینده‌ای روشن بود. پس تا وقتی صاحبِ برنامه ردیفی را روشن نکرده،
 * گردش‌کار هر شش ساعت قرمز می‌شد، برای حالتی که اصلاً ایراد نیست.
 * **هشداری که برای حالتِ سالم بزند، همان هشداری است که یاد می‌گیرند
 * نادیده‌اش بگیرند** — و این پرونده همین یک جمله را بارها نوشته.
 *
 * قرینه‌اش در بخشِ ۳۳ از روزِ اول همین بود: `vintQueue_` بی‌قید می‌نویسد،
 * پس `rev ≥ 1` یعنی «موتور زنده است و نگاه کرد» و `at` یعنی «کِی نگاه
 * کرد». دلیلِ خالی بودن جای دیگری گفته می‌شود — در سطرِ روزانه، همان‌جا
 * که او می‌خوانَد، نه در تبِ Actions که به‌تصادف بازش می‌کند.
 *
 * و یک سودِ جانبی که اتفاقی نیست: `vbrSave_` اشتراک را هم باز می‌کند،
 * پس شبی که کارِ شبانه به این بخش برسد، درِ بسته هم باز می‌شود.
 */
/**
 * برداشتنِ خروجی، ساعتی — دری که نه به کارِ شبانه بند است و نه به سلامت.
 *
 * ══ چرا لازم شد (۷٫۷۸) ══
 * ۷٫۷۷ تبدیل را تند کرد (چند ردیف در یک اجرا، cronِ دوساعته) و تنگنا
 * جابه‌جا شد: خروجی حالا زیرِ دو ساعت آماده است ولی موتور روزی **دو بار**
 * سراغش می‌رود — ۰۲:۳۰ و ۱۰:۰۰. صاحبِ برنامه‌ای که ۱۱ صبح تیک بزند، تا
 * ۰۲:۳۰ِ فردا چیزی نمی‌بیند: پانزده ساعت برای کاری که ده دقیقه پیش تمام
 * شده بود.
 *
 * ══ چرا تریگرِ خودش، و نه مهمانِ یک تابعِ دیگر ══
 * وسوسه این بود که به `syncCatalog` (هر دو ساعت) اضافه شود. آن دقیقاً
 * ۷٫۶۳/۷٫۷۲ است: هزینه گذاشتن روی مسیری که کسی رویش ایستاده — و
 * `syncCatalog` خودش `writeStatus_` را صدا می‌زند، همان جایی که ۷٫۶۶ یک
 * فراخوانیِ شبکه را اشتباهی گذاشت و سه مجموعه قرمز شد. مهمانی که مهمانِ
 * دیگری بود، روزی که میزبان گرسنه بمانَد گرسنه می‌مانَد (۶٫۳۷، یوتیوب).
 *
 * ══ و چرا ارزان است ══
 * وقتی جوابی نیامده باشد: یک خواندنِ `_VOICE-RENDER.json` و یک fetchِ
 * کوچکِ `docs/voice-renders.json`. هابِ ۲۹ مگابایتی **فقط** وقتی خوانده
 * می‌شود که چیزی واقعاً رسیده باشد و یک ردیفِ کارنامه لازم شود — پس
 * `hub` عمداً پاس داده نمی‌شود.
 */
/**
 * نمونهٔ «روح» را خودِ موتور بخواهد — بی هیچ دکمه‌ای (۷٫۸۴).
 *
 * ══ چرا تریگرِ خودش، و نه همین‌جا ══
 * ساختِ این نمونه ~چهار دقیقه فراخوانِ TTS است و سقفِ Apps Script شش
 * دقیقه. روی تریگرِ ساعتی — که کارش برداشتِ ارزانِ خروجی است — یعنی
 * خوردنِ کلِ اجرا و گرسنه گذاشتنِ برداشت (۶٫۳۷: مهمان، وقتی میزبان کم
 * بیاورد، گرسنه می‌مانَد). پس این تابع فقط **زمان‌بندی** می‌کند و کارِ
 * سنگین در اجرای خودش می‌افتد — همان الگوی `busyRetry_`.
 *
 * ══ و سقفِ روزانه، چون سه سد می‌توانند ردش کنند ══
 * `runVoiceSoulTest` سه جا امتناع می‌کند: شیوهٔ خواندنِ خالی، مدلِ نبوده،
 * و دستورِ لحنِ خاموش (۷٫۷۹). هیچ‌کدام دور زده نمی‌شود — ولی اگر یکی‌شان
 * پایدار باشد، زمان‌بندیِ بی‌سقف یعنی ساعتی یک تریگرِ تازه تا ابد. سقف
 * روزانه است: برخوردِ گذرا جبران می‌شود، خرابیِ پایدار حلقه نمی‌شود.
 *
 * ══ فقط بذر ══
 * تیکِ او دست‌نخورده می‌مانَد: `vbrSoulPick_` می‌گوید انتخابش از بذر بود یا
 * از تیک، و تیک همان معنای ۷٫۷۴ را دارد — «دکمه را که زدم».
 */
function vbrSoulSeedDue_() {
  var out = { scheduled: false, why: '' };
  /* دستی + خودکار (۸.۴۱) — همان تعریفی که `vbrSoulPick_` می‌خوانَد. */
  var list = vbrSoulSeeds_();
  if (!list.length) return out;

  /* ══ زمان‌بند باید ارزان بماند — و نگارشِ اولم نبود ══
     نخست `vbrSoulPick_()` را همین‌جا صدا می‌زدم، و آن `personaTab_()` →
     `getHub_()` است: یک پاسِ تعمیرِ تب روی هابِ ۲۹ مگابایتی، ساعتی یک بار،
     روی همان تریگری که کارش برداشتِ ارزان است. `run_bridge_voice_test.js`
     ۲۶٫۳ گرفتش — همان درسِ ۷٫۶۳/۷٫۷۲/۷٫۸۲ برای بارِ چهارم، این بار نه روی
     `healthCheck` بلکه روی تریگرِ ساعتی.

     پس اینجا فقط سه چیزِ ارزان پرسیده می‌شود: فهرستِ بذر (مفت)، صف (یک
     خواندنِ کوچک که این تابع از قبل می‌کند)، و شمارندهٔ روز (Script
     Properties). سه سدِ واقعی — شیوهٔ خواندن، مدل، و دستورِ لحن — داخلِ
     **اجرای خودش** می‌افتند، که جای درستشان هم همان است: `runVoiceSoulTest`
     پیش از خرجِ ~چهار دقیقه هر سه را می‌سنجد (۷٫۷۹) و تمیز امتناع می‌کند.
     بهای این کار یک اجرای بی‌حاصل است در بدترین حالت، و سقفِ روزانه
     بسته‌اش می‌کند.

     و اثرِ جانبی‌اش بهتر از نگارشِ اول است: این تابع دیگر **هیچ** چیزی از
     ستونِ تیک نمی‌دانَد، پس تیکِ او ساختاراً نمی‌تواند کارِ خودکار راه
     بیندازد — معنای ۷٫۷۴ آن ستون دست‌نخورده می‌مانَد. */
  /* ══ شمارندهٔ روز **پیش از** انتخاب خوانده می‌شود (۷٫۸۷) ══
     چون نوبت را همین عدد می‌چرخانَد — پایین‌تر. و صرفه‌جویی‌اش هم واقعی
     است: روزی که سقف پر شده، صف هم خوانده نمی‌شود. */
  var max = Math.max(1, Number(CFG.VOICE_SOUL_SEED_MAX_DAY) || 2);
  var today = String(nowStr_()).slice(0, 10);
  var pkey = 'VSOUL_SEED_DAY';
  var n = 0;
  /* ══ سقفِ روز مالِ همین فهرستِ بذر است، نه هر فهرستی (۹.۷۲) ══
     ۲۰ اکتبر بذرهای «گامِ دقیق»ِ ۹.۶۸ ساعتِ ۱۰:۱۲ نصب شدند و هیچ‌کدام نوبت نگرفت: نمونه‌های بامدادِ همان روز
     (بذرهای ۹.۶۳) سقف را پر کرده بودند، پس او که «منتظرم نمونهٔ بعدی» گفته بود تا فردا بامداد بی‌خبر می‌ماند.
     سقف برای این است که بذرِ ناکام حلقه نشود؛ فهرستِ تازه ناکامیِ قبلی را به ارث نمی‌برد. */
  var sig = vbrSeedSig_(list);
  try {
    var parts = String(props_().getProperty(pkey) || '').split('|');
    if (parts[0] === today && String(parts[2] || '') === sig) n = Number(parts[1]) || 0;
  } catch (eP) {}
  if (n >= max) { out.why = 'سقفِ امروز پر شد (' + n + ')'; return out; }

  var pend = null;
  try {
    var q = vbrRead_();
    var have = {};
    for (var z = 0; z < (q.items || []).length; z++) have[String(q.items[z].key)] = 1;
    var wait = [];
    for (var i = 0; i < list.length; i++) {
      var se = list[i] || {};
      var sp = String(se.speaker || '').trim();
      if (!sp || !se.show || !se.ep) {
        /* ردیفِ ناقص نام برده می‌شود، بی‌صدا رد نمی‌شود (۷٫۴۱). */
        out.why = 'ردیفِ ناقص در VOICE_SOUL_SEED: ' + JSON.stringify(se);
        return out;
      }
      /* شناسه از `vbrSoulShow_` می‌آید، نه دستی — وگرنه این خط و خطِ
         قرینه‌اش در `vbrSoulPick_` دو تعریف می‌شوند و یکی‌شان بی‌صدا
         کهنه می‌شود (۷٫۸۶). */
      if (have[vbrSoulShow_(sp, se.tag) + ':' + String(se.ep)]) continue;
      wait.push(se);
    }
    /* ══ نوبت می‌چرخد، وگرنه نفرِ دوم هرگز نوبت نمی‌گیرد (۷٫۸۷) ══
       نگارشِ ۷٫۸۶ همیشه **اولین** بذرِ در انتظار را برمی‌داشت. اگر آن یکی
       نتواند وارد صف شود — صف پر باشد، مدلش نباشد، دستورِ لحن خاموش شود —
       در `have` هم نمی‌نشیند، پس فراخوانِ بعدی دوباره همان را برمی‌دارد و
       سقفِ روز با یک بذرِ ناکام پر می‌شود. نفرِ دوم هیچ‌وقت نوبت نمی‌گیرد.
       عیناً ۷٫۷۵، این بار در زمان‌بند به‌جای دکمه.

       چرخش از **همان شمارنده‌ای** می‌آید که از قبل بود، پس هیچ حالتِ تازه‌ای
       ذخیره نمی‌شود (۷٫۸۲): اجرای اولِ روز بذرِ ۰، اجرای دوم بذرِ ۱. */
    if (wait.length) pend = wait[n % wait.length];
  } catch (e) {
    out.why = 'صفِ پل خوانده نشد: ' + String((e && e.message) || e).slice(0, 60);
    return out;
  }
  if (!pend) { out.why = 'برای همهٔ بذرها نمونه ساخته شده'; return out; }

  try {
    clearRetryTriggers_('runVoiceSoulSeed');
    ScriptApp.newTrigger('runVoiceSoulSeed').timeBased().after(60 * 1000).create();
    props_().setProperty(pkey, today + '|' + (n + 1) + '|' + sig);
    out.scheduled = true;
    out.speaker = String(pend.speaker);
    out.ep = String(pend.ep);
    /* ══ و اینجا `logLine_` صدا زده **نمی‌شود** ══
       نگارشِ اول می‌زد، و `run_bridge_voice_test.js` ۲۶٫۳ قرمز شد: `logLine_`
       خودش سیاهه را در هاب می‌نویسد، یعنی `getHub_()`، یعنی یک پاسِ تعمیرِ
       تب روی ۲۹ مگابایت — دقیقاً همان هزینه‌ای که ۷٫۶۳ از آن مُرد، این بار
       نه در منطق بلکه در **گزارش دادن**. هزینه‌ای که شبیهِ مفت است.
       و از دست نمی‌رود: یک دقیقهٔ دیگر خودِ `runVoiceSoulTest` سطرش را
       می‌نویسد — چه بسازد چه امتناع کند — و ردیفِ صف و تلگرام نتیجه را
       دارند. سطرِ «یک اجرا زمان‌بندی شد» ارزشش کمتر از یک خواندنِ هاب است. */
  } catch (eT) {
    out.why = 'زمان‌بندی نشد: ' + String((eT && eT.message) || eT).slice(0, 60);
  }
  return out;
}


/** امضای کوتاهِ فهرستِ بذر — گوینده، قسمت و برچسب؛ همان سه‌تایی که کلیدِ صف را می‌سازد. */
function vbrSeedSig_(list) {
  var t = (list || []).map(function (se) {
    se = se || {};
    return String(se.speaker || '') + '/' + String(se.ep || '') + '/' + String(se.tag || '');
  }).join('\n');
  var h = 0;
  for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}


/** نامِ جدا، تا پاک کردنش هرگز به تریگرِ روزانه نخورد — قرینهٔ `produceEpisodeRetry`. */
function runVoiceSoulSeed() {
  try { clearRetryTriggers_('runVoiceSoulSeed'); } catch (e) {}
  return runVoiceSoulTest();
}


function vbrCollectHourly() {
  /* شاهدِ اجرا (۸.۱۱): مهر **پیش از** کار، تا از کشته‌شدنِ اجرا جان
     به در ببرد — ۷.۴۴، این بار برای همهٔ تریگرها نه فقط شبانه.
     `finally` پایانِ تمیز را تضمین می‌کند؛ کشته‌شدنِ سرِ شش دقیقه را
     نه — و دقیقاً همان حالتی است که این شاهد برایش ساخته شده. */
  runEnter_('vbrCollectHourly');
  try {
  /* ══ آموزشِ گویندگان زیرِ نظر، پیش از سدِ پل (۸.۴۳) ══
     آموزش به روشن‌بودنِ پل ربطی ندارد؛ پشتِ `VBR_ON` بودنش یعنی روزی که پل
     خاموش است، چند روز آموزش بی هیچ خبری بماند. همان یک خواندنِ
     `docs/voices.json` به زمان‌بندِ مدل هم داده می‌شود — دو خواندن برای یک
     فایل در یک اجرا هزینهٔ بی‌دلیل است. */
  var vdoc = null;
  try { vdoc = vintReadResult_(); } catch (eVd) { vdoc = null; }
  try { vintTrainWatch_(vdoc); } catch (eTw) {}
  /* صفِ گویندگان که شبانه نوشته نشد — فقط زمان‌بندی، بی هاب (۸.۵۳). پیش از
     سدِ پل، به همان دلیلِ بالا: گوینده به پل ربطی ندارد. */
  try { vintQueueDue_(); } catch (eQd) {}
  /* بازشنویِ بانکِ موسیقی (۸.۵۴) — همان شکل: فقط Properties، و کار در اجرای
     جدای خودش. بخشِ ۲۳ پیش از این بخش است، پس فراخوانِ مستقیم وابستگیِ رو به
     جلو نیست. پیش از سدِ `VBR_ON`، چون موسیقی به پل ربطی ندارد. */
  try { musicRehearDue_(); } catch (eMr) {}
  try { sfxBulkArm_(); } catch (eSb) {}           // ۹.۷۹: بانکِ افکت تا بیش از هزار، در اجرای جدا
  /* و قسمتی که اجرایش کشته شد و نگهبانش هم نرسید (۸.۵۴) — فقط Properties و
     فهرستِ تریگرها؛ سیاهه را خودِ ادامه می‌نویسد، نه این‌جا (۷٫۸۴). */
  try { epStallKick_(); } catch (eSk) {}
  /* و قسمتی که امروز اصلاً ساخته نشد (۹.۶۰) — ساعتی، با شاهدِ ردیفِ امروز، نه مُهر. */
  try { epCatchUp_(); } catch (eCu) {}
  try { spOneShotTick_(); } catch (eOs) {}       // ۲۲.۰: درس‌نامهٔ استثنایی، پس از تحویلِ قسمتِ عادیِ همان روز
  /* و یک بار (۹.۶۱): آخرین نمونهٔ هر گوینده دوباره در تلگرام — «آخرین نمونه‌هاش بفرست نظر بدم». */
  try { vbrResendLatest_('961'); } catch (eRs) {}
  try { vbrResendSet_(); } catch (eRs2) {}        // ۱۵.۸: فهرستِ نام‌بردهٔ نمونه‌ها، یک بار برای هر tag، با رسیدِ هر فایل
  /* و رانرِ ویدئو، وقتی کاری برایش نوشته شده و هنوز برداشته نشده (۸.۵۸) — فقط
     Properties و یک POSTِ کوچک؛ پیش از سدِ پل، چون ویدئو به پل ربطی ندارد. */
  try { ghRenderKickDue_(); } catch (eGk) {}
  try { ytSoonCheck_(); } catch (eYs) {}          // ۲۲.۵: صفِ یوتیوب که کارِ زنده دارد و ادامه‌ای برایش گذاشته نشده
  /* نصبِ کدِ تازه و جبرانِ جزوه — هر دو ساعتی، نه فقط شبانه (۸.۷۶). پیش از سدِ پل، چون هیچ‌کدام به پل ربطی ندارد. */
  try { selfUpdateHourly_(); } catch (eSu) {}
  try { vmSampleTick_(); } catch (eVs) {}        // ۸.۹۷: نمونهٔ یک‌بارهٔ «از همه جا» با رسانه‌های منبع (بخشِ ۳۷ پس از این بخش ⇒ try)
  try { handoutCatchUpArm_(); } catch (eHc) {}
  try { speakAbArm_(); } catch (eAb) {}
  try { igArm_(); } catch (eIg) {}             // ۹.۲۱: ریلزِ اینستاگرام — اجرای جدا (بخشِ ۳۸ پس از این بخش ⇒ try)
  try { srchProbeArm_(); } catch (ePr) {}        // ۸.۸۱: کاوشِ کاملِ عبارت، یک بار برای هر برچسب         // ۸.۷۹: آزمونِ شنیداریِ با/بی اعراب، یک بار
  if (CFG.VBR_ON === false) return null;
  /* ══ درِ دومِ درخواستِ بذر — اینجا، نه روی `healthCheck` (۷٫۸۲) ══
     بذر در کارِ شبانه هم هست، ولی آن بلوک پشتِ `nightHas_` است و شبی که
     وقت کم بیاید دقیقاً شبی است که این نمونه لازم است (۷٫۴۶/۷٫۶۲). نگارشِ
     اول درِ دوم را روی `healthCheck` گذاشت و **غلط بود**: مسیرِ رسیدن به
     سدِ تکرار از `vbrMapCached_()` می‌گذرد که یک فراخوانِ شبکه است، یعنی
     هزینه روی همان تابعی که ۷٫۶۳ نوشت از هزینه مُرده — و در آزمون هم یک
     پاسخِ ماک را می‌خورد و همه‌چیزِ بعدش را جابه‌جا می‌کرد (۷٫۶۶؛
     `run_health_test.js` گرفتش).
     اینجا جای درستش است: تریگرِ ساعتیِ خودش، ارزان، و **دوازده برابر**
     بیشتر از یک بار در روز. */
  try { vbrSeedAsk_(); } catch (eSd) {
    try { logLine_('درخواستِ بذرِ پل ناموفق: ' + eSd.message); } catch (eSdb) {}
  }
  /* و نمونهٔ «روح» — فقط **زمان‌بندی** می‌شود، کارِ سنگین اینجا نمی‌افتد. */
  try { vbrSoulSeedDue_(); } catch (eSs) {
    try { logLine_('بذرِ نمونهٔ روح ناموفق: ' + eSs.message); } catch (eSsb) {}
  }
  /* مدلِ گویندهٔ تازه (۸.۴۱): فقط زمان‌بندی — یک خواندنِ کوچکِ gitHub raw،
     بی هاب. هر ساعت، چون هر ساعتِ انتظار یعنی یک ساعتِ دیگر مدل روی
     لینکِ عمومی. */
  try { vbrDayAskDue_(); } catch (eDa) {
    try { logLine_('درخواستِ روزانهٔ پل ناموفق: ' + eDa.message); } catch (eDab) {}
  }
  try { vbrModelDropDue_(vdoc ? { doc: vdoc } : null); } catch (eMd) {
    try { logLine_('وارسیِ مدلِ تحویلی ناموفق: ' + eMd.message); } catch (eMdb) {}
  }
  try { vbrRedoBad_(null); } catch (eRb) {           // ۲۳.۰: نیمهٔ قسمت، یا موسیقیِ تبدیل‌شده
    try { logLine_('برگرداندنِ خروجیِ معیوب به صف ناموفق: ' + eRb.message); } catch (eRbb) {}
  }
  try { vbrRedoStale_(null); } catch (eRs) {
    try { logLine_('دوباره‌سازیِ چیدنِ ناهم‌تراز ناموفق: ' + eRs.message); } catch (eRsb) {}
  }
  var r = null;
  try {
    r = vbrIngest_(null);
    /* سیاهه فقط وقتی چیزی شد — سطرِ «۰ برداشته شد» ساعتی یک بار، یعنی
       سیاهه‌ای که کسی نمی‌خوانَد (قاعدهٔ همین پرونده دربارهٔ هشدارِ
       بی‌موضوع). */
    if (r && ((r.got && r.got.length) || (r.failed && r.failed.length))) {
      try {
        logLine_('برداشتِ ساعتیِ پل: ' + (r.got || []).length + ' رسید (' + (Number(r.told) || 0) + ' به تلگرام رفت)، ' +
                 (r.failed || []).length + ' نشد');
      } catch (eL) {}
    }
  } catch (e) {
    r = null;
    try { logLine_('برداشتِ ساعتیِ پل ناموفق: ' + e.message); } catch (e2) {}
  }
  /* ۲۲.۷: بازکردنِ صوتِ بسته‌شده تا این نسخه فقط ۰۲:۳۰ می‌دوید؛ ردیفی که ظهر گیر می‌کرد تا سحر می‌ماند. پس از برداشت، نه پیش از آن:
     صوتِ ردیفی که همین حالا «رسید» شد بیهوده باز نمی‌شود. */
  try { vbrShareHeal_(); } catch (eHl) {
    try { logLine_('بازکردنِ اشتراکِ صفِ پل ناموفق: ' + eHl.message); } catch (eHlb) {}
  }
  return r;

  } finally { runExit_('vbrCollectHourly'); }
}

function vbrQueueEnsure_() {
  return vbrSave_(vbrRead_());
}

/**
 * درخواست‌هایی که **خودِ موتور** می‌زند، از `CFG.VBR_SEED_ASKS` (۷٫۸۲).
 *
 * چرا لازم شد: تا امروز نمونهٔ یک گوینده فقط از دکمهٔ منو در صف می‌نشست.
 * یعنی برای سنجیدنِ گامِ یک گوینده — کاری که ۷٫۸۱ تازه ضروری‌اش کرد — یک
 * ضربهٔ دستِ صاحبِ برنامه لازم بود. ۷٫۶۴: «موتور باید خودش را بسنجد؛ صاحبِ
 * برنامه ابزارِ سنجش نیست»، و سنجشی که به کارِ دستی بند باشد همان سنجشی
 * است که انجام نمی‌شود.
 *
 * ══ بی هیچ حالتِ ذخیره‌شده ══
 * `vbrAsk_` خودش کلیدِ تکراری را «قبلاً خواسته شده» رد می‌کند، و نقشه هم
 * کلیدِ ساخته‌شده را نگه می‌دارد. پس این تابع می‌تواند هر شب و هر ۱۰ صبح
 * اجرا شود و هیچ‌جا پرچمی نمی‌نشیند — نه پرچمی که انسان نتواند بازش کند
 * (۵٫۹۵)، نه شمارنده‌ای که نویسنده‌اش صفرش کند (۷٫۲۲).
 *
 * ══ گام اینجا نوشته نمی‌شود ══
 * `vbrAsk_` خودش `personaPitch_` را می‌پرسد. نوشتنِ گام در این فهرست یعنی
 * دو تعریف برای «گامِ این گوینده»، و دو تعریف همان است که یکی‌شان روزی
 * بی‌صدا کهنه می‌مانَد.
 *
 * ردیفِ گوینده روشن نمی‌شود و صدای دائمِ هیچ قسمتی عوض نمی‌شود — مرزِ
 * «موردی» در ۷٫۴۱، عیناً.
 */
function vbrSeedAsk_() {
  var out = { asked: [], skipped: [], notes: [] };
  var list = CFG.VBR_SEED_ASKS || [];
  if (!list.length) return out;
  /* ══ کلیدهای موجود، **یک** خواندن، پیش از هر `vbrAsk_` ══
     `vbrAsk_` خودش کلیدِ تکراری را رد می‌کند و آن سدِ پشتیبان سرِ جایش
     می‌مانَد — ولی برای رسیدن به آن، `vbrMapCached_()` را می‌پرسد و آن یک
     **فراخوانِ شبکه** است. این تابع از `healthCheck` هم صدا زده می‌شود، و
     ۷٫۶۳/۷٫۶۶ دقیقاً همین بودند: به تابعی که تازه از هزینه مُرده هزینه
     اضافه نکن. پس در روزِ عادی — که همهٔ بذرها از قبل در صف‌اند — این تابع
     یک خواندنِ کوچکِ صف است و صفر فراخوانِ شبکه.
     (و در آزمون‌ها همان فراخوان یک پاسخِ ماک را می‌خورد و هرچه بعدش است
     را جابه‌جا می‌کند — `run_health_test.js` همین را گرفت.) */
  var have = {};
  try {
    var d0 = vbrRead_();
    for (var q = 0; q < (d0.items || []).length; q++) have[String(d0.items[q].key)] = true;
  } catch (eR) {
    out.notes.push('صفِ پل خوانده نشد: ' + eR.message);
    return out;
  }
  for (var i = 0; i < list.length; i++) {
    var sd = list[i] || {};
    if (!sd.show || !sd.ep || !sd.speaker || !sd.folderId) {
      /* ردیفِ ناقص **نام برده می‌شود**، نه بی‌صدا رد: این فهرست دستی نوشته
         می‌شود و غلطِ تایپی در آن یعنی نمونه‌ای که هرگز نمی‌آید و هیچ‌کس
         نمی‌فهمد چرا (۷٫۴۱). */
      out.notes.push('ردیفِ ناقص در VBR_SEED_ASKS: ' + JSON.stringify(sd));
      continue;
    }
    var kk = String(sd.show) + ':' + String(sd.ep);
    if (have[kk]) { out.skipped.push(kk + ' — از قبل در صف است'); continue; }
    try {
      var r = vbrAsk_(String(sd.show), String(sd.ep), String(sd.folderId),
                      String(sd.speaker), String(sd.title || ''),
                      { label: String(sd.label || '') });
      if (r && r.ok !== false) out.asked.push(String(sd.speaker) + ':' + String(sd.ep));
      else out.skipped.push(String(sd.speaker) + ':' + String(sd.ep) + ' — ' + (r && r.why));
    } catch (e) {
      /* ══ پرتاب «نمی‌دانیم» است، نه «خراب است» (۷٫۶۳/۷٫۴۰) ══
         نگارشِ اول این را در `notes` می‌ریخت و `healthCheck` هم `notes` را
         «ایراد» حساب می‌کرد — یعنی یک تپقِ گذرای درایو، ایمیلِ هشدارِ روز
         را می‌فرستاد. `run_health_test.js` («سکوت یعنی سلامت») همین را
         گرفت. ایرادِ قطعی فقط ردیفِ ناقص است، که یک غلطِ تایپیِ دستی و
         تکرارشونده است؛ بقیه خبر است، نه هشدار. */
      out.skipped.push(String(sd.speaker) + ':' + String(sd.ep) +
                       ' — پرتاب: ' + e.message);
    }
  }
  return out;
}


/**
 * قسمتِ امروز، امروز به پل می‌رود — نه فردا ساعتِ ۰۲:۳۰ (۹.۴۲).
 *
 * «گلدوز و رضوی … برای پادکست‌های امروز کی میاد؟» جوابِ راست تا ۹.۴۱: فردا سحر. `vbrAskDue_` فقط در کارِ شبانه بود
 * و هر دو قسمتِ روز (۰۷:۰۰ و ۰۸:۰۰) **پس از** آن ساخته می‌شوند، پس تبدیلِ قسمتِ امروز همیشه یک شب عقب بود. حالا از
 * `VBR_DAY_ASK_HOUR` به بعد، روزی یک بار، **فقط تازه‌ترین قسمتِ هر برنامه** خواسته می‌شود (`newestOnly`) — جاروبِ قسمت‌های
 * کهنه همان کارِ شبانه می‌مانَد، و تکراری با «قبلاً خواسته شده» ِ `vbrAsk_` کنار می‌رود. تا وقتی چیزی خواسته نشده (ردیفِ
 * رندرِ قسمت هنوز نیامده) هر ساعت دوباره نگاه می‌کند، تا `VBR_DAY_ASK_LAST`؛ بعدش روز بسته است.
 */
function vbrDayAskDue_() {
  var hr = Number(Utilities.formatDate(new Date(), CFG.TIMEZONE || 'Asia/Dubai', 'H'));
  var from = Number(CFG.VBR_DAY_ASK_HOUR); if (!(from >= 0)) from = 10;
  var last = Number(CFG.VBR_DAY_ASK_LAST); if (!(last >= 0)) last = 20;
  if (hr < from) return null;
  var day = Utilities.formatDate(new Date(), CFG.TIMEZONE || 'Asia/Dubai', 'yyyy-MM-dd');
  var P = props_();
  if (P.getProperty(PK.VBR_DAY_ASK) === day) return null;
  var n = vbrAskDue_(null, { newestOnly: true });
  if (n > 0 || hr >= last) P.setProperty(PK.VBR_DAY_ASK, day);
  if (n > 0) { try { logLine_('پل: قسمتِ امروز همین امروز خواسته شد (' + n + ').'); } catch (eL) {} }
  return n;
}

function vbrNightly_(hub) {
  var out = { on: CFG.VBR_ON !== false, wrote: false, ingest: null, asked: 0, seeded: null, status: null };
  if (!out.on) { out.status = vbrStatus_(); return out; }
  var h = hub || null;
  try { if (!h) h = getHub_(); } catch (eH) {}
  /* پیش از هر کارِ دیگر: صف نوشته شود، حتی خالی. بعدش هم `vbrAsk_` و
     `vbrIngest_` ممکن است دوباره بنویسند — بالا رفتنِ دوبارهٔ rev در یک
     شب بی‌ضرر است؛ ننوشتنِ اصلاً نیست. */
  try { out.wrote = vbrQueueEnsure_(); }
  catch (eQ) { try { logLine_('صفِ پل نوشته نشد: ' + eQ.message); } catch (eQb) {} }
  try { out.ingest = vbrIngest_(h); }
  catch (e1) { try { logLine_('برداشتِ پل ناموفق: ' + e1.message); } catch (e1b) {} }
  try { out.healed = vbrShareHeal_(); }
  catch (eHl) { try { logLine_('بازکردنِ اشتراکِ صفِ پل ناموفق: ' + eHl.message); } catch (eHl2) {} }
  /* پیش از `vbrAskDue_`: درخواستِ صریح باید جلوتر از جاروبِ خودکار بنشیند،
     همان ترتیبی که ۷٫۵۹ برای تیک‌ها گذاشت — وگرنه چیزی که خواسته شده پشتِ
     قسمت‌هایی می‌مانَد که کسی انتخابشان نکرده. */
  try { out.seeded = vbrSeedAsk_(); }
  catch (eS) { try { logLine_('درخواستِ بذرِ پل ناموفق: ' + eS.message); } catch (eSb) {} }
  try { out.sideNotes = vbrSideNotes_(); } catch (eSn) { try { logLine_('ایرادهای فایلِ جانبی خوانده نشد: ' + eSn.message); } catch (eSn2) {} }
  try { out.asked = vbrAskDue_(h); }
  catch (e2) { try { logLine_('درخواستِ پل نوشته نشد: ' + e2.message); } catch (e2b) {} }
  /* مدلِ تحویلی، و گویندهٔ آماده‌ای که مدلش دستی آمد (۸.۴۱). */
  try { out.models = vbrModelDropDue_({ scanManual: true }); }
  catch (eMd) { try { logLine_('وارسیِ مدلِ تحویلی ناموفق: ' + eMd.message); } catch (eMdb) {} }
  try {
    out.status = vbrStatus_();
    vbrStuckCheck_(h, out.status);
    vbrBigCheck_(h, out.status);
    vbrSideCheck_(h, out.status);                    // ۲۳.۰
  } catch (e3) {}
  return out;
}

/**
 * کدام قسمت‌ها نوبتشان است.
 *
 * از همان صفِ یوتیوب برداشته می‌شود، چون آنجا دقیقاً «قسمت‌هایی که
 * صوتشان کامل در پوشه هست» فهرست شده‌اند — و ساختنِ یک تعریفِ دومِ
 * «قسمتِ آماده» یعنی روزی یکی از آن دو بی‌صدا کهنه می‌شود.
 *
 * گویندهٔ پیش‌فرض از تبِ «صداها» می‌آید: ردیفی که **روشن** باشد. اگر
 * هیچ ردیفی روشن نباشد، پل کاری ندارد — و این درست است، چون انتخابِ
 * گوینده کارِ صاحبِ برنامه است نه حدسِ کد.
 */
function vbrAskDue_(hub, opt) {
  opt = opt || {};
  var rows = vbrSpeakerRows_();
  if (!vbrSpeakerAny_(rows)) return 0;
  var n = 0;
  var seenShow = {};                                    // `newestOnly` (۹.۴۲): فقط تازه‌ترین قسمتِ هر برنامه
  /* ══ تیک‌های صریح **اول**، پیش از تازه‌ترین‌ها (۷٫۵۹) ══
     ستونِ «قسمت‌های تولیدشده» یعنی او خودش این قسمت را انتخاب کرده.
     انتخابِ صریح بر «تازه‌ترین» مقدم است، وگرنه دو تبدیلِ هر شب را
     ردیف‌های خودکار می‌خورند و چیزی که او تیک زده هفته‌ها در نوبت
     می‌ماند — یعنی دکمه‌ای که کار می‌کند ولی نتیجه‌اش نمی‌آید. */
  if (!opt.newestOnly) { try { n += vbrAskPicked_(rows); } catch (eP) {} }
  if (n >= 2) return n;
  if (CFG.VBR_EP_HOLD) return n;                        // ۹.۴۵: تا تأییدِ نمونهٔ درسِ ۷۴، قسمتِ خودکار نه — تیکِ او بالا رفت
  try {
    var d = ytRenderRead_();
    /* ══ از آخر، یعنی از تازه‌ترین ══
       صف به ترتیبِ ورود پر می‌شود و ردیف‌های رسیده هم در آن می‌مانند، پس
       ابتدایش قدیمی‌ترین قسمت‌هاست. پیمایش از ابتدا یعنی اولین چیزی که
       صاحبِ برنامه می‌شنود قسمتی از هفته‌ها پیش است — قسمتی که یادش
       نیست چطور بود، پس نمی‌تواند مقایسه‌اش کند.
       و کلِ این نسخه برای همان یک قضاوت ساخته شده: «شبیهِ اوست یا نه؟»
       نمونه‌ای که نشود با چیزی مقایسه‌اش کرد، آن قضاوت را ممکن نمی‌کند. */
    for (var i = d.items.length - 1; i >= 0; i--) {
      var it = d.items[i];
      if (!it.folderId) continue;
      /* ۹.۳۶: فقط قسمتِ واقعی. ردیف‌های «۷۳-۹-نمونه» هم در همین صف‌اند و از همه تازه‌ترند، پس ۱۷ اکتبر هر دو نوبتِ شب
         به نمونه‌های ویدئوی «از همه جا» رسید — «من کی قسمت ۷۳ را خواسته بودم؟». */
      if (!vbrRealEp_(it.ep)) continue;
      /* ۱۶.۸ — کفِ شماره: دورِ خودکار فقط قسمتِ تازه می‌سازد، نه ۱۷۸ ردیفِ قدیمیِ صف (تیکِ ستونِ K از این کف رد می‌شود). */
      if (!vbrEpFloorOk_(it.show, it.ep)) continue;
      if (opt.newestOnly) { if (seenShow[it.show]) continue; seenShow[it.show] = 1; }
      /* گوینده **به ازای هر قسمت** انتخاب می‌شود، نه یک بار برای همه:
         «موردی» دربارهٔ همین یک قسمت است (۷٫۴۵). */
      var pick = vbrSpeakerPick_(rows, it.show, it.ep, it.show === ENRICH_SHOW_SPECIAL ? personaSeriesOf_(it.series, it.seriesKey) : null);
      if (!pick.key) continue;
      var r = vbrAsk_(it.show, it.ep, it.folderId, pick.key, it.title);
      if (r.ok) n++;
      if (n >= 2) break;         // دو تا در هر شب؛ رانرِ رایگان بی‌انتها نیست
    }
  } catch (e) {}
  return n;
}

/** ۱۶.۸ — آیا این قسمت از کفِ `VBR_EP_FLOOR` (به ازای برنامه) تازه‌تر است؟ کفِ نانوشته یعنی بی‌کف. */
function vbrEpFloorOk_(show, ep) {
  var F = CFG.VBR_EP_FLOOR || {};
  var f = Number(F[String(show)]);
  if (!(f > 0)) return true;
  var n = parseInt(String(typeof faDigits_ === 'function' ? faDigits_(String(ep)) : ep).replace(/[^0-9]/g, ''), 10);
  return n >= f;
}

/**
 * قسمت‌هایی که خودش در تخته تیک زده — پیش از هر چیزِ خودکار.
 *
 * فهرست از همان `_YT-RENDER.json` خوانده می‌شود که `vbrAskDue_` می‌خوانَد:
 * شناسهٔ پوشه فقط آنجاست، و دو راه برای یک چیز یعنی دو جای خرابی و نصفِ
 * تاریخچه در هرکدام. قسمتی که پوشه‌اش نباشد رد می‌شود — و تخته از اول
 * تیکش را نمی‌دهد، پس این حالت نباید پیش بیاید؛ اگر آمد، بی‌صدا نمی‌ماند.
 */
function vbrAskPicked_(rowsOpt) {
  var rows = rowsOpt || vbrSpeakerRows_();
  var n = 0;
  var map = null;
  for (var i = 0; i < rows.length; i++) {
    var key = String(rows[i][PC.KEY - 1] || '').trim();
    if (!key) continue;
    var cell = String(rows[i][PC.PICK - 1] == null ? '' : rows[i][PC.PICK - 1]).trim();
    if (!cell) continue;
    var set;
    try { set = personaPickSet_(cell, rows[i][PC.SHOWS - 1]); } catch (eS) { continue; }
    if (!map) {
      map = {};
      try {
        var d = ytRenderRead_();
        for (var q = 0; q < d.items.length; q++) {
          var it = d.items[q];
          if (!it.folderId) continue;
          map[String(it.show) + ':' + String(it.ep)] = it;
        }
      } catch (eR) { map = {}; }
    }
    for (var k in set) {
      if (!Object.prototype.hasOwnProperty.call(set, k)) continue;
      var item = map[k];
      if (!item) {
        vbrLog_(null, { key: k, show: '', ep: '', speaker: key }, 'رد',
                'پوشهٔ این قسمت شناخته نیست');
        continue;
      }
      /* ══ یک تیکِ خراب نباید تیک‌های سالم را با خود ببرد ══
         تنها فراخوانندهٔ این تابع `vbrAskDue_` است و آنجا در `catch` خالی
         نشسته — پس هر پرتابی اینجا یعنی **همهٔ** تیک‌های این ردیف بی‌صدا
         دور ریخته می‌شوند و او هیچ‌وقت نمی‌فهمد چرا قسمتی که تیک زده
         نیامد. `if (!item)` حالتِ شناخته را می‌گیرد؛ این یکی برای آن
         چیزی است که هنوز نمی‌دانیم. */
      var r;
      try { r = vbrAsk_(item.show, item.ep, item.folderId, key, item.title); }
      catch (eA) {
        vbrLog_(null, { key: k, show: item.show, ep: item.ep, speaker: key },
                'رد', 'درخواست ساخته نشد: ' + eA.message);
        continue;
      }
      if (r && r.ok) n++;
      /* «قبلاً خواسته شده» خطا نیست: تیک می‌مانَد و هر شب دوباره دیده
         می‌شود، پس صف نباید هر شب از آن پر شود. */
      if (n >= 2) return n;
    }
  }
  return n;
}

/** ردیف‌های تبِ «صداها» — یک بار خوانده می‌شود، نه یک بار به ازای هر قسمت. */
function vbrSpeakerRows_() {
  try { return personaRows_(personaTab_()); } catch (e) { return []; }
}

/** کلیدِ گویندهٔ روشن در تبِ «صداها» — بالاترین ردیف، همان قاعدهٔ بخشِ ۳۲. */
function vbrSpeakerOn_(rows) {
  var rs = rows || vbrSpeakerRows_();
  for (var i = 0; i < rs.length; i++) {
    var k = String(rs[i][PC.KEY - 1] || '').trim();
    if (!k) continue;
    if (personaOn_(rs[i][PC.ON - 1])) return k;
  }
  return '';
}

/**
 * کلیدهایی که «قسمت‌های موردی» دارند — بی توجه به روشن/خاموش.
 *
 * ══ نیمهٔ گم‌شدهٔ ۷٫۴۱، یک بخش آن‌طرف‌تر (۷٫۴۵) ══
 * صاحبِ برنامه ۲۰ سپتامبر در یک جمله خواست «چه به صورتِ **دائم یا
 * موردی** از صدایی که استفاده کردیم استفاده کنم». ۷٫۴۱ «موردی» را
 * ساخت — ولی فقط برای **شیوهٔ خواندن** (بخشِ ۳۲). پلِ رنگِ صدا که یک
 * نسخه جلوتر ساخته شد، هنوز فقط `فعال = بله` را می‌دید. یعنی «این یک
 * قسمت را با رنگِ صدای او بساز» هیچ راهی نداشت: برای گرفتنِ رنگ باید
 * ردیف را روشن می‌کردی، و روشن کردن یعنی دائم — دقیقاً همان چیزی که
 * او نمی‌خواست.
 *
 * پس همان مرزِ ۷٫۴۱ عیناً تکرار می‌شود: «موردی» از «فعال» **عبور
 * می‌کند**، وگرنه «موردی» فقط نامِ دیگری برای «دائم» است.
 */
function vbrSpeakerOnce_(rows) {
  var rs = rows || vbrSpeakerRows_(), out = [];
  for (var i = 0; i < rs.length; i++) {
    var k = String(rs[i][PC.KEY - 1] || '').trim();
    if (!k) continue;
    try {
      if (personaOnceParse_(rs[i][PC.ONCE - 1]).items.length) out.push(k);
    } catch (e) {}
  }
  return out;
}

/**
 * گویندگانی که **قسمتِ تولیدشده‌ای تیک خورده‌اند** (۷٫۶۲).
 *
 * قرینهٔ `vbrSpeakerOnce_`، برای ستونی که ۷٫۵۹ افزود. بدونِ این،
 * `vbrSpeakerAny_` فقط «روشن» و «موردی» را می‌دید و `vbrAskDue_` پیش از
 * رسیدن به `vbrAskPicked_` برمی‌گشت — یعنی **درمانی روی راهی که هرگز
 * پیموده نمی‌شود** (۷٫۴۶، در کدی که پس از خواندنِ همان درس نوشته شد).
 */
function vbrSpeakerPicked_(rows) {
  var rs = rows || vbrSpeakerRows_(), out = [];
  for (var i = 0; i < rs.length; i++) {
    var k = String(rs[i][PC.KEY - 1] || '').trim();
    if (!k) continue;
    try {
      if (personaOnceParse_(rs[i][PC.PICK - 1]).items.length) out.push(k);
    } catch (e) {}
  }
  return out;
}

/** آیا اصلاً کسی هست؟ — دروازهٔ ارزان، پیش از خواندنِ صفِ یوتیوب. */
function vbrSpeakerAny_(rows) {
  var rs = rows || vbrSpeakerRows_();
  /* هر سه راهی که کار می‌سازند. هر ستونِ تازه‌ای که کار بسازد باید
     **همین‌جا** هم بیاید، وگرنه سازوکارش پشتِ این دروازه می‌مانَد و
     هیچ خطایی هم نمی‌دهد (۷٫۶۲). */
  return !!(vbrSpeakerOn_(rs) || vbrSpeakerOnce_(rs).length ||
            vbrSpeakerPicked_(rs).length);
}

/**
 * گویندهٔ **این** قسمت — دو پاس، همان ترتیبِ `personaFor_`.
 *
 * «موردی» بر «دائم» می‌چربد چون دربارهٔ همین یک قسمت است و آن دیگری
 * دربارهٔ همه — و قسمتِ بعدی باز همان گویندهٔ دائم را می‌گیرد.
 */
function vbrSpeakerPick_(rows, show, epRaw, seriesOpt) {
  var rs = rows || vbrSpeakerRows_();
  var e = String(epRaw == null ? '' : epRaw);
  try { if (typeof faDigits_ === 'function') e = faDigits_(e); } catch (eD) {}
  for (var i = 0; i < rs.length; i++) {
    var k = String(rs[i][PC.KEY - 1] || '').trim();
    if (!k) continue;
    if (vbrSideOff_(rs[i])) continue;                   // ۱۷.۲: «فایلِ جانبیِ تلگرام = خیر»
    try {
      if (personaOnceHit_(rs[i][PC.ONCE - 1], rs[i][PC.SHOWS - 1], show, k, e)) {
        return { key: k, why: 'موردی' };
      }
    } catch (eH) {}
  }
  /* ══ دائم: همان چهار شرطِ `personaFor_` — روشن، برنامه، نوبت، کارت (۹.۲۸) ══
     تا ۹.۲۷ این‌جا «بالاترین ردیفِ روشن» بود و «برنامه‌ها» و «هر چند قسمت» دیده
     نمی‌شد. با رضوی «هر ۳» بالای گلدوز «هر ۱»، قسمتی که با شیوهٔ خواندنِ **گلدوز**
     ساخته شده بود با رنگِ صدای **رضوی** تبدیل می‌شد، و رنگِ گلدوز هرگز روی هیچ
     قسمتی نمی‌نشست — دو بخش، دو قاعده برای یک تصمیم. صاحبِ برنامه پیش از روشن
     کردنِ هر دو ردیف پرسید «جایی به تناقض نمی‌خوره؟» — همین‌جا می‌خورد. */
  /* ۱۲.۵: ردیفِ همین مجموعه پیش از ردیفِ برنامه — همان ترتیبِ `personaFor_`، وگرنه رنگ و شیوهٔ خواندن از دو ردیف می‌آمد (۹.۲۸). */
  for (var j0 = 0; j0 < rs.length; j0++) {
    var k0 = String(rs[j0][PC.KEY - 1] || '').trim();
    if (!k0 || !personaOn_(rs[j0][PC.ON - 1]) || vbrSideOff_(rs[j0])) continue;
    if (personaShowOk_(rs[j0][PC.SHOWS - 1], show, show, seriesOpt) !== 2) continue;
    if (!personaTurn_(rs[j0][PC.EVERY - 1], e)) continue;
    if (!String(rs[j0][PC.STYLE - 1] || '').trim()) continue;
    return { key: k0, why: 'دائم (همین مجموعه)' };
  }
  for (var j = 0; j < rs.length; j++) {
    var kj = String(rs[j][PC.KEY - 1] || '').trim();
    if (!kj || !personaOn_(rs[j][PC.ON - 1]) || vbrSideOff_(rs[j])) continue;
    if (!personaShowOk_(rs[j][PC.SHOWS - 1], show, show, seriesOpt)) continue;
    if (!personaTurn_(rs[j][PC.EVERY - 1], e)) continue;
    if (!String(rs[j][PC.STYLE - 1] || '').trim()) continue;
    return { key: kj, why: 'دائم' };
  }
  return { key: '', why: '' };
}

/**
 * ۱۷.۲ — کلیدِ تلگرامیِ هر گوینده در تبِ «صداها». «خیر» ⇒ هیچ فایلِ جانبیِ **خودکار** برای او ساخته نمی‌شود؛ شیوهٔ
 * خواندنِ قسمتِ اصلی (ستونِ «فعال») دست نمی‌خورد. خالی یا «بله» ⇒ روشن. تیکِ ستونِ «قسمت‌های تولیدشده» انتخابِ صریح است و
 * از این کلید هم رد می‌شود — همان قاعدهٔ ۷٫۴۱ که «موردی» از «فعال» عبور می‌کند.
 */
function vbrSideOff_(row) {
  var v = String((row && row[PC.SIDE - 1]) == null ? '' : row[PC.SIDE - 1]).trim();
  if (!v) return false;
  return personaOn_(v) === false;
}

/**
 * ۱۷.۲ — ستونِ «ایرادِ فایلِ جانبی»: هر متنِ تازه یک یافتهٔ «کد» می‌شود (صفِ NEEDS_CODE، همان دری که ناظر از آن نسخه می‌سازد)،
 * یک خط در سیاهه، و یک پیامِ «دریافت شد» در تلگرام. هر متن فقط یک بار (اثرِ انگشتِ گوینده+متن). خانهٔ او **هرگز** بازنویسی نمی‌شود.
 * و سرستون‌ها یادداشتِ راهنما می‌گیرند — چون «توضیح در تب» خواستهٔ صاحبِ کانال بود.
 */
function vbrSideNotes_(rowsOpt, shOpt) {
  var out = { seen: 0, fresh: 0 };
  var rows = rowsOpt || vbrSpeakerRows_();
  var P = props_(), seen = {};
  try { seen = JSON.parse(P.getProperty(PK.VBR_SIDE_NOTES) || '{}') || {}; } catch (e) { seen = {}; }
  for (var i = 0; i < rows.length; i++) {
    var key = String(rows[i][PC.KEY - 1] || '').trim();
    var txt = String(rows[i][PC.SIDE_NOTE - 1] == null ? '' : rows[i][PC.SIDE_NOTE - 1]).trim();
    if (!key || !txt) continue;
    out.seen++;
    var hh = 5381; for (var c = 0; c < txt.length; c++) hh = ((hh * 33) ^ txt.charCodeAt(c)) >>> 0;
    var fp = key + ':' + hh.toString(36) + ':' + txt.length;
    if (seen[fp]) continue;
    seen[fp] = nowStr_();
    out.fresh++;
    var who = String(rows[i][PC.NAME - 1] || key);
    try {
      logSelfFinding_(null, {
        priority: 'متوسط', category: 'کد', key: 'vbr-side-note-' + fp.replace(/[^A-Za-z0-9_-]/g, ''),
        title: 'ایرادِ فایلِ جانبیِ تلگرام — ' + who + ' (از تبِ «صداها»)',
        detail: txt.slice(0, 600),
        instruction: 'صاحبِ کانال این را دربارهٔ فایلِ جانبیِ ' + who + ' شنیده. تلفظ ⇒ تبِ «تلفظ» یا SPEAK_TRAPS؛ کیفیتِ تبدیل ⇒ ' +
                     'VBR_SPK_BASE/گامِ همان گوینده؛ با همان قسمت بازتولید کن و نتیجه را بگو. صوتِ اصلی و یوتیوب دست نخورند.',
        owner: 'کد'
      });
    } catch (eF) {}
    try { logLine_('ایرادِ فایلِ جانبی (' + who + '): ' + txt.slice(0, 160)); } catch (eL) {}
    try { if (tgEnabled_()) tgSend_('📝 ایرادِ فایلِ جانبیِ ' + who + ' دریافت و در صفِ اصلاح ثبت شد:\n' + txt.slice(0, 500)); } catch (eT) {}
  }
  try { P.setProperty(PK.VBR_SIDE_NOTES, JSON.stringify(seen)); } catch (eP) {}
  try {
    var sh = shOpt || personaTab_();
    sh.getRange(1, PC.SIDE).setNote('بله یا خالی = برای قسمت‌های تازهٔ این گوینده یک MP3ِ جدا فقط در تلگرام می‌آید.\n' +
      'خیر = دیگر ساخته نمی‌شود (درخواست‌های در راه هنوز می‌رسند). شیوهٔ خواندنِ قسمتِ اصلی با ستونِ «فعال» است، نه این.\n' +
      'برای خاموش‌کردنِ همه: در هر دو ردیف «خیر». تیکِ «قسمت‌های تولیدشده» یک درخواستِ صریح است و از این کلید رد می‌شود.');
    sh.getRange(1, PC.SIDE_NOTE).setNote('هر ایرادِ کیفیت/تلفظ/خطای گفتاریِ فایلِ جانبی را این‌جا بنویسید: شمارهٔ قسمت، دقیقه، و چه شنیدید.\n' +
      'شبانه خوانده می‌شود، در صفِ اصلاح («گزارش‌های نظارت») ثبت می‌شود و در تلگرام «دریافت شد» می‌آید. هر متنِ تازه یک بار.');
  } catch (eN) {}
  return out;
}

/** منو: «🌉 پلِ رنگِ صدا — تبدیلِ آخرین قسمت». */
/**
 * گویندهٔ نمونهٔ «رنگ و روح» و قسمتی که او تیک زده.
 *
 * از همان دو ستونی خوانده می‌شود که `vbrAskPicked_` و `personaFor_`
 * می‌خوانند — «قسمت‌های تولیدشده» و «قسمت‌های موردی». **کنترلِ تازه‌ای
 * ساخته نشد**، چون کنترلی که جایی جز کارِ خودش بنشیند پیدا نمی‌شود (۵٫۶۱)
 * و او همین دو ستون را از ۷٫۵۹ بلد است.
 *
 * ردیف باید «شیوهٔ خواندن» داشته باشد، وگرنه روحی برای گذاشتن نیست و این
 * تابع همان کارِ پل را دوباره می‌کرد. «فعال» شرط نیست: تیک از «فعال» رد
 * می‌شود (۷٫۴۱) و این کار عمداً یک نمونه است، نه تولید.
 */
/**
 * نامِ «برنامه»یِ یک نمونهٔ روح در صف — **یک تعریف، چهار خواننده**.
 *
 * ══ چرا این لازم شد (۷٫۸۶) ══
 * شناسهٔ یک نمونهٔ روح تا امروز (گوینده، قسمت) بود و هیچ چیزِ دیگری. آن روزی
 * درست بود که تنها پرسش «آیا یک بار ساخته شد؟» باشد. ولی نمونه برای
 * **داوریِ پارامتر** ساخته می‌شود، و ۷٫۸۱/۷٫۸۵ گامِ گلدوز را از −۱۲ به ۰ و
 * بعد به −۲ بردند. پس دقیقاً چیزی که نمونه برای سنجیدنش وجود دارد عوض شد و
 * شناسه همان ماند: ردیفِ «نمونهٔ روح — spk-1g0r95d:53» با وضعیتِ «رسید» در صف
 * نشسته بود — ساختهٔ ۲۷ سپتامبر، با گامِ −۱۲ و بی دستورِ لحن — و هم
 * `vbrSoulSeedDue_` و هم `vbrSoulPick_` روی آن می‌گفتند «ساخته شده».
 * یعنی بذرِ ۷٫۸۴ هرگز چیزی نمی‌ساخت و پیامش «برای همهٔ بذرها نمونه ساخته
 * شده» بود: سالم به نظر می‌رسید و هیچ نبود. **همان شکلِ ۷٫۴۶/۷٫۶۲** — درمانی
 * روی راهی که هرگز طی نمی‌شود — این بار در خودِ شناسه.
 *
 * `tag` همان `EMB_TEXT_VER`ِ ۷٫۲۷ است: یک واژهٔ کوتاه در بذر که می‌گوید «این
 * سنجشِ تازه‌ای است». عوضش کن، نمونهٔ تازه ساخته می‌شود؛ عوضش نکن، هیچ.
 * **هیچ حالتِ تازه‌ای هم ذخیره نمی‌شود** (۷٫۸۲): بی‌تکراری از همان سدِ صف
 * می‌آید که از قبل بود.
 *
 * و عمداً یک **برچسب** است نه یک تنظیم: گامِ واقعی از `personaPitch_` می‌آید
 * و از هیچ‌جای دیگر (۷٫۳۰/۷٫۳۱ — دو عدد در دو جا که کسی با هم نسنجیده).
 * گامِ این نمونه را همان‌جا باید عوض کرد، نه اینجا.
 *
 * ولی چرا از `personaPitch_` خوانده نمی‌شود تا خودکار باشد؟ چون
 * `vbrSoulSeedDue_` باید **ارزان** بماند: `personaPitch_` بی ردیف‌های آماده
 * `personaTab_()` → `getHub_()` است، یعنی یک پاسِ تعمیرِ تب روی هابِ ۲۹
 * مگابایتی، ساعتی یک بار — همان هزینه‌ای که ۷٫۶۳ از آن مُرد و ۳۱٫۳-ب برایش
 * قرمز می‌شود. دو تعریفِ متفاوت برای یک شناسه هم بدتر است: زمان‌بند هر شب
 * زمان‌بندی می‌کرد و انتخاب‌کننده هر شب رد می‌کرد.
 *
 * پیشوندِ خالی (`vbrSoulShow_('', '')`) همان چیزی است که پویشِ صف با آن
 * ردیف‌های روح را می‌شناسد — پس آن هم از همین یک تعریف می‌آید.
 */
function vbrSoulShow_(speakerKey, tag) {
  var t = String(tag == null ? '' : tag).trim();
  return 'نمونهٔ روح — ' + String(speakerKey == null ? '' : speakerKey) +
         (t ? ' · ' + t : '');
}


/**
 * ══ متنِ آزمونِ گویندگان (۸٫۲۵) ══
 *
 * او خواست برای سنجیدنِ رضوی و گلدوز متنی باشد «خارج از درس‌نامه … که تمام
 * مواردِ نگارشی داخلش بگنجه و دستوراتِ جدید رو هم بتونن انجام بدن». درسِ
 * معرفت‌شناسی جایی برای نجوا یا لبخند ندارد؛ و نشانه یا حالتی که در نمونه
 * نیست، سنجیده نمی‌شود — فقط خیال می‌کنی سنجیده شد (۸٫۱۰).
 *
 * پس یک داستانِ کوتاه، با دو قاعده:
 * - **هر ده نشانه و هر نُه حالت، جایی که معنا خودش می‌خواهد** — نه پشتِ‌هم
 *   برای شمارش. نشانه‌ای که به‌زور بنشیند، خودش لحنِ غلط می‌سازد.
 * - **جای حالت‌ها ثابت است، نه انتخابِ مدل.** این آزمونِ گوینده است، نه آزمونِ
 *   انتخاب‌گر: اگر هر بار مدل جای دیگری را «آرام» کند، دو گوینده روی دو چیزِ
 *   متفاوت سنجیده می‌شوند. انتخابِ خودِ مدل در قسمت‌ها سنجیده می‌شود.
 *
 * و یک تلهٔ شکستنِ جمله که باید نوشته شود: پایان‌بندی **درونِ** گیومه یا
 * پرانتز («… دارد؟») مرزِ جمله نیست — `speakSentSplit_` پس از نشانه فاصله
 * می‌خواهد و «»» نشانهٔ پایان نیست — پس دو جمله یکی می‌شوند و همهٔ شماره‌های
 * بعد یکی جابه‌جا. گیومه و پرانتز این‌جا فقط وسطِ جمله‌اند.
 *
 * `ver` را هر بار متن عوض شد بالا ببر: نسخهٔ اعراب‌دارِ ذخیره‌شده به همین
 * گره خورده، و متنِ تازه با اعرابِ متنِ کهنه یعنی واژه‌هایی که با هم نمی‌خوانند.
 */
var VOICE_TEST_TEXTS = {
  'ساعت‌ساز': {
    ver: '1',
    title: 'ساعت‌سازِ کوچهٔ باریک',
    blocks: [
      { k: '', t: 'در کوچه‌ای باریک، پشتِ بازارِ قدیمیِ شهر، پیرمردی ساعت‌ساز زندگی می‌کرد که همه «استاد رحیم» صدایش می‌کردند. مغازه‌اش کوچک بود؛ اما هر کس یک بار پا به آن‌جا می‌گذاشت، دیگر هرگز فراموشش نمی‌کرد.' },
      { k: '', t: 'دیوارها پر بود از ساعت: ساعت‌های دیواری، ساعت‌های جیبی، ساعت‌های شماطه‌دار — و حتی یک ساعتِ آفتابی، که هیچ‌کس نمی‌دانست در مغازه‌ای سرپوشیده چه می‌کند. خودش می‌گفت آن ساعتِ آفتابی دقیق‌ترین ساعتِ مغازه است (البته فقط روزهای آفتابی).' },
      { k: '', t: 'بوی روغن و چوبِ کهنه همیشه در هوا بود، و صدای تیک‌تاکِ صدها ساعت با هم، مثلِ نفس‌کشیدنِ آرامِ یک موجودِ زنده، فضا را پر می‌کرد. مشتری‌ها می‌گفتند آن‌جا زمان آهسته‌تر می‌گذرد؛ و شاید راست می‌گفتند.' },
      { k: 'لبخند', t: 'همسایه‌ها هم با خنده می‌گفتند استاد رحیم بهترین (؟) ساعت‌سازِ شهر است، چون خودش هیچ‌وقت سرِ وقت در مغازه را باز نمی‌کرد.' },
      { k: '', t: 'یک روزِ پاییزی، پسرکی ده‌ساله در را باز کرد و آهسته جلو آمد. دستانش می‌لرزید. ساعتِ جیبیِ کهنه‌ای را روی پیشخوان گذاشت؛ شیشه‌اش ترک خورده بود و عقربه‌هایش روی هفت و ده دقیقه ایستاده بودند.' },
      { k: 'مکث' },
      { k: '', t: 'استاد رحیم عینکش را روی بینی جابه‌جا کرد، ساعت را برداشت و مدتی بی‌صدا نگاهش کرد. بعد پرسید: می‌دانی این ساعت چند سال دارد؟' },
      { k: '', t: 'پسرک سرش را تکان داد. پیرمرد گفت این ساعت از خودِ او هم پیرتر است. پسرک با تعجب گفت: از شما هم پیرتر؟!' },
      { k: 'آرام', t: 'بعد آهسته‌تر گفت که ساعت مالِ پدربزرگش بوده است. پدربزرگی که پارسال، در یک شبِ زمستانی، برای همیشه رفته بود…' },
      { k: '', t: 'استاد رحیم چیزی نگفت. فقط سر تکان داد، چراغِ کوچکِ میزِ کارش را روشن کرد و جعبهٔ ابزارش را جلو کشید.' },
      { k: '', t: 'سال‌ها بود که کسی چنین ساعتی برایش نیاورده بود. ساختنش به روزگاری برمی‌گشت که هنوز در شهر برق نبود، و هر چرخ‌دنده‌اش را با دست تراشیده بودند.' },
      { k: 'تند', t: 'یکی‌یکی بیرونشان آورد: پیچ‌گوشتیِ ریز، ذره‌بین، موچینِ نقره‌ای، روغن‌دانِ کوچک، فنرهای یدکی، و دفترچه‌ای جلدچرمی که همهٔ رازهای کارش را در آن نوشته بود.' },
      { k: 'سنگین', t: 'پیش از آنکه درِ ساعت را باز کند، رو به پسرک کرد و گفت: اگر عجله کنی، این چرخ‌دنده‌های ظریف برای همیشه می‌شکنند. در این کار، هیچ‌چیز جای صبر را نمی‌گیرد.' },
      { k: '', t: 'ساعت‌ها گذشت. پسرک روی چهارپایهٔ چوبی نشسته بود و نگاه می‌کرد؛ گاهی به دستانِ پیرمرد، گاهی به عقربه‌های بی‌حرکت، و گاهی به کوچه، که کم‌کم تاریک می‌شد.' },
      { k: '', t: 'یک بار پرسید: چرا این‌قدر طول می‌کشد؟ استاد بی آنکه سر بلند کند جواب داد که ساعتی که هفتاد سال کار کرده، حق دارد چند ساعتی هم برای خودش وقت بخواهد.' },
      { k: 'نجوا', t: 'وسطِ کار، استاد خم شد و طوری که انگار رازی را می‌گوید، زیرِ لب گفت که «قلبِ هر ساعتی همین فنرِ کوچک است»، نه آن عقربه‌هایی که همه نگاهشان می‌کنند.' },
      { k: '', t: 'بعد قطره‌ای روغن روی محور چکاند، پیچِ آخر را بست، و ساعت را آرام کنارِ گوشش برد.' },
      { k: 'مکث' },
      { k: 'بلند', t: 'ناگهان صدای تیک‌تاک در مغازه پیچید! ساعت دوباره زنده شده بود!' },
      { k: 'کمی‌بلند', t: 'پسرک از جا پرید و گفت: این همان صدایی است که هر شب از اتاقِ پدربزرگ می‌شنیدم!' },
      { k: '', t: 'پیرمرد ساعت را در دستِ کوچکِ پسرک گذاشت و دستش را رویش بست. پسرک کیفِ پولش را درآورد؛ اما استاد سرش را به نشانهٔ نه تکان داد. پسرک پرسید: پس چرا پول نمی‌گیرید؟' },
      { k: 'کشیده', t: 'استاد رحیم لبخندی زد و گفت: بعضی چیزها را نمی‌شود با پول اندازه گرفت؛ مثلِ صدای کسی که دیگر نیست.' },
      { k: '', t: 'آن روز پسرک فهمید که ساعت‌ها فقط زمان را نشان نمی‌دهند — گاهی آدم‌ها را هم به یاد می‌آورند. و شاید برای همین است که هنوز، در آن کوچهٔ باریک، صدای تیک‌تاک از پشتِ شیشه‌ها شنیده می‌شود.' }
    ]
  }
};

function vtestDef_(id) {
  var d = VOICE_TEST_TEXTS[String(id == null ? '' : id)];
  return (d && d.blocks && d.blocks.length) ? d : null;
}

/**
 * بلوک‌ها ⇒ متنِ ساده و حالت‌ها با **شمارهٔ جمله**. شمارش با همان
 * `speakSentSplit_` است که گفتارساز با آن تکه می‌کند — تعریفِ دوم یعنی روزی
 * «آرام» روی جملهٔ کناری می‌نشیند و هیچ خطایی نمی‌دهد (۸٫۲۴).
 */
function vtestPlain_(def) {
  var parts = [], spans = [], n = 0, pauseNext = false;
  for (var i = 0; i < def.blocks.length; i++) {
    var b = def.blocks[i] || {};
    var k = String(b.k || '');
    var t = String(b.t || '').replace(/\s+/g, ' ').trim();
    if (k === 'مکث' && !t) { pauseNext = true; continue; }
    if (!t) continue;
    var c = speakSentSplit_(t).length;
    if (pauseNext) { spans.push({ from: String(n + 1), k: 'مکث' }); pauseNext = false; }
    if (k) spans.push({ from: String(n + 1), to: String(n + c), k: k });
    parts.push(t);
    n += c;
  }
  return { text: parts.join(' '), spans: spans, n: n };
}

/** پوشهٔ نمونه‌های رنگ و روح در OUTPUT — یک تعریف برای سازنده و متنِ آزمون. */
function vbrSoulFolder_() {
  var root = outFolder_();
  var pName = CFG.VBR_SOUL_FOLDER || 'نمونهٔ رنگ و روح';
  var it = root.getFoldersByName(pName);
  return it.hasNext() ? it.next() : root.createFolder(pName);
}

function vtestMarksSame_(a, b) {
  var ha = speakProsody_(a).has || {}, hb = speakProsody_(b).has || {};
  var keys = {};
  var k;
  for (k in ha) if (Object.prototype.hasOwnProperty.call(ha, k)) keys[k] = 1;
  for (k in hb) if (Object.prototype.hasOwnProperty.call(hb, k)) keys[k] = 1;
  for (k in keys) {
    if (!Object.prototype.hasOwnProperty.call(keys, k)) continue;
    if ((ha[k] || 0) !== (hb[k] || 0)) return false;
  }
  return true;
}

/**
 * متنِ آزمونِ اعراب‌دار — **یک بار** ساخته و ذخیره، برای هر دو گوینده.
 *
 * ══ چرا ذخیره، نه هر بار از نو ══
 * اعراب‌گذاری کارِ مدل است و دو بار پرسیدن دو جوابِ کمی متفاوت می‌دهد؛ آن‌وقت
 * رضوی و گلدوز روی دو متنِ متفاوت سنجیده می‌شوند — همان چیزی که این متن
 * برای از بین بردنش ساخته شد. و سقفِ شش‌دقیقه: اعراب (~یک دقیقه) و صداسازی
 * (~چهار دقیقه) با هم در یک اجرا جا نمی‌شوند، پس اولی اجرای خودش را دارد.
 *
 * ══ و نشانه‌ها دست نمی‌خورند ══
 * اعراب‌گذارِ قسمت‌ها نشانه‌گذاریِ لحن هم می‌کند — «.» را «!» می‌کند. این‌جا
 * نشانه‌ها را خودم گذاشته‌ام و جایشان طراحی شده، پس اعراب‌گذار با
 * `SPEAK_MARKS: false` پرسیده می‌شود («نشانه‌ها همان بمانند»)، و هر تکه‌ای که
 * باز هم نشانه‌ای را عوض کند یا شمارِ جمله را، **متنِ ساده‌اش** می‌مانَد —
 * بی‌اعراب بهتر از نشانهٔ گمشده، چون آزمون دربارهٔ همان نشانه‌هاست.
 *
 * `{ok, t, spans, title, fresh, vowelled, pieces, why}`
 */
function vtestText_(id) {
  var def = vtestDef_(id);
  if (!def) return { ok: false, why: 'متنِ آزمونِ «' + id + '» تعریف نشده' };
  var p = vtestPlain_(def);
  var tr = speakSpanTrim_({ spans: p.spans }, p.n);
  var out = { ok: true, t: '', spans: tr.spans, title: def.title, fresh: false,
              vowelled: 0, pieces: 0, why: '', n: p.n };
  var dk = Object.keys(tr.drop || {});
  if (dk.length) out.why = 'حالتِ ردشده در متنِ آزمون: ' + dk.join('، ');

  var fname = 'متنِ آزمونِ گویندگان — ' + id + ' — نسخهٔ ' + def.ver + '.json';
  var h = speakHash_(p.text);
  var par = vbrSoulFolder_();
  try {
    var itF = par.getFilesByName(fname);
    if (itF.hasNext()) {
      var c = JSON.parse(itF.next().getBlob().getDataAsString());
      if (c && c.h === h && c.t &&
          speakSentSplit_(String(c.t)).length === p.n) {
        out.t = String(c.t);
        out.vowelled = Number(c.vowelled) || 0;
        out.pieces = Number(c.pieces) || 0;
        return out;
      }
    }
  } catch (eR) {}

  var pcs = speakPieces_(p.text, 1500);
  var acc = [], notes = {};
  var keep = CFG.SPEAK_MARKS;
  for (var i = 0; i < pcs.length; i++) {
    var v = '';
    CFG.SPEAK_MARKS = false;
    try { v = vowelizePiece_(pcs[i]); }
    catch (eV) { v = ''; }
    finally { CFG.SPEAK_MARKS = keep; }
    var w = '';
    if (!v) w = 'اعراب نگرفت';
    else if (speakSentSplit_(v).length !== speakSentSplit_(pcs[i]).length) w = 'شمارِ جمله عوض شد';
    else if (!vtestMarksSame_(pcs[i], v)) w = 'نشانه عوض شد';
    if (w) { acc.push(pcs[i]); notes[w] = (notes[w] || 0) + 1; }
    else { acc.push(v); out.vowelled++; }
  }
  out.pieces = pcs.length;
  var t = acc.join(' ');
  /* و سدِ بیرونی: اگر سرِهم‌شده شمارِ جمله‌ها را نگه ندارد، همهٔ حالت‌ها
     جابه‌جا می‌نشینند — پس کلِ متنِ ساده، نه متنی که شماره‌هایش دروغ است. */
  if (speakSentSplit_(t).length !== p.n) { t = p.text; out.vowelled = 0; notes['سرِهم‌شده جابه‌جا شد'] = 1; }
  out.t = t;
  out.fresh = true;
  var nk = Object.keys(notes);
  if (nk.length) {
    out.why = (out.why ? out.why + ' · ' : '') + nk.map(function (k) {
      return k + (notes[k] > 1 ? ' ×' + notes[k] : '');
    }).join('، ');
  }
  try {
    var old = par.getFilesByName(fname);
    while (old.hasNext()) old.next().setTrashed(true);
    par.createFile(Utilities.newBlob(JSON.stringify({
      id: id, ver: def.ver, h: h, t: t, vowelled: out.vowelled,
      pieces: out.pieces, why: out.why, at: nowStr_()
    }), 'application/json', fname));
  } catch (eW) {
    out.why = (out.why ? out.why + ' · ' : '') + 'ذخیره نشد: ' + String(eW.message || eW).slice(0, 60);
  }
  return out;
}

/** ۱۴.۱: آموزشِ دوبارهٔ `tag` برای این گوینده تمام شده؟ از `docs/voices.json` (`retrainDone`). خوانده‌نشده ⇒ نه. */
function vbrRetrainDone_(key, tag) {
  if (!VBR_RT_DOC_) { try { VBR_RT_DOC_ = { d: vintReadResult_() }; } catch (e) { VBR_RT_DOC_ = { d: null }; } }
  var sp = VBR_RT_DOC_.d && VBR_RT_DOC_.d.speakers && VBR_RT_DOC_.d.speakers[key];
  return !!(sp && String(sp.retrainDone || '') === String(tag));
}
var VBR_RT_DOC_ = null;

function vbrSoulPick_() {
  var out = { ok: false, why: '' };
  var rows = [];
  try { rows = vbrSpeakerRows_(); } catch (e) {
    out.why = 'تبِ «صداها» خوانده نشد: ' + String((e && e.message) || e).slice(0, 60);
    return out;
  }
  /* ══ آنچه یک بار ساخته شد، نوبتِ بعدی را نمی‌گیرد (۷٫۷۵) ══
     نگارشِ ۷٫۷۴ همیشه **اولین** ردیفِ واجدِ شرط را برمی‌داشت. صاحبِ برنامه
     دو گوینده دارد و پرسید «برای هر دو چطور؟» — و جواب این بود که با تیکِ
     هر دو، هر بار فشار دادن سراغِ ردیفِ اول می‌رفت و `vbrAsk_` با «قبلاً
     خواسته شده» ردش می‌کرد، پس نفرِ دوم **هرگز** نوبت نمی‌گرفت. دکمه‌ای که
     بارِ دوم کار نکند، برای کسی که دو گوینده دارد یعنی نصفِ قابلیت.
     پس جفتِ (گوینده، قسمت)ی که از قبل در صف است رد می‌شود و فشارِ دوم
     خودش می‌رود سرِ بعدی. */
  var already = {};
  try {
    var q0 = vbrRead_();
    for (var z = 0; z < q0.items.length; z++) {
      var k0 = String(q0.items[z].key || '');
      if (k0.indexOf(vbrSoulShow_('', '')) === 0) already[k0] = 1;
    }
  } catch (eQ) { already = {}; }

  var map = null, noCue = [], done = [];
  for (var i = 0; i < rows.length; i++) {
    var key = String(rows[i][PC.KEY - 1] || '').trim();
    if (!key) continue;
    var name = String(rows[i][PC.NAME - 1] || '').trim() || key;
    var cue = String(rows[i][PC.STYLE - 1] || '').trim();
    /* ══ فقط ستونِ «قسمت‌های تولیدشده»، عمداً ══
       ۷٫۵۹ این دو ستون را از هم جدا کرد و جداییِ درستی بود: «تولیدشده»
       یعنی صوتش همین حالا هست، «موردی» یعنی قسمتی که هنوز ساخته نشده.
       این نمونه از **متنِ خودِ قسمت** ساخته می‌شود، پس قسمتِ نساخته
       متنی هم ندارد. خواندنِ «موردی» اینجا یعنی وعده‌ای که همیشه رد
       می‌شود — و بی‌صدا. */
    var cell = String(rows[i][PC.PICK - 1] == null ? '' : rows[i][PC.PICK - 1]).trim();
    var set = {};
    var seeded = {};
    var seedTag = {};
    var seedColour = {};
    var seedAb = {};
    var seedPlain = {};
    var seedNoSpans = {};
    var seedCalm = {};
    var seedVoice = {};
    var seedHx = {}, seedSegP = {}, seedF0cap = {}, seedPitchFix = {}, seedCueFix = {}, seedQNo = {}, seedPAlt = {}, seedVariants = {};
    var seedBase = {};
    var seedItem = {};
    /* ══ بذرِ موتور، کنارِ تیکِ او — نه به‌جایش (۷٫۸۴) ══
       تیک یعنی «دکمه را که زدم، این را بساز» و ۷٫۷۴ همین را تعریف کرد؛
       اگر موتور خودش روی تیک عمل کند، معنای آن ستون بی‌خبر عوض می‌شود.
       پس بذر مجموعهٔ **جداگانه**ای است و ردیفِ برگشتی می‌گوید کدام بود:
       فقط بذر به‌طور خودکار ساخته می‌شود. */
    var sd = vbrSoulSeeds_();
    for (var sdi = 0; sdi < sd.length; sdi++) {
      var se = sd[sdi] || {};
      if (String(se.speaker || '').trim() !== key) continue;
      if (!se.show || !se.ep) continue;
      /* ۱۴.۱: بذری که منتظرِ پایانِ یک آموزشِ دوباره است (`afterRetrain`) تا آن آموزش «آماده» نشده ساخته نمی‌شود —
         وگرنه نمونهٔ «پس از بازآموزی» با مدلِ پیش از آن ساخته و اسمش دروغ می‌شد. */
      if (se.afterRetrain && !vbrRetrainDone_(key, String(se.afterRetrain))) continue;
      /* ۹.۶۳: کلیدِ هر بذر جدا (`#شماره`) — پیش از این دو بذرِ یک گوینده روی یک قسمت یکی می‌شدند و فقط آخری
         ساخته می‌شد؛ مقایسهٔ دو صدای مبدأ روی یک متن ممکن نبود. */
      var sk = String(se.show) + ':' + String(se.ep) + '#' + sdi;
      set[sk] = 1; seeded[sk] = 1;
      if (se.voice) seedVoice[sk] = String(se.voice);   // ۹.۶۳: صدای مبدأِ جمینای برای همین نمونه
      if (se.hx) seedHx[sk] = se.hx === 'soft' ? 'soft' : true;   // ۹.۶۳: «خ»ی که تبدیل افزود؛ ۱۳.۳: «soft» در خودِ صدا
      if (se.segPitch) seedSegP[sk] = true;             // ۱۱.۴: زیروبمِ هر تکه
      if (se.f0cap) seedF0cap[sk] = Number(se.f0cap) || 3;   // ۱۲.۵: سقفِ اوجِ زیروبم، فقط نمونه
      if (se.pitchFix != null && se.pitchFix !== '') seedPitchFix[sk] = String(se.pitchFix);   // ۱۲.۹: گامِ ثابت (مثلاً «0»)، بی گامِ خودکار — فقط نمونه
      if (se.cueFix) seedCueFix[sk] = String(se.cueFix);   // ۱۲.۹: دستورِ سبکِ آماده، به‌جای کارتِ سبکِ گوینده — فقط نمونه
      if (se.qNoRetry) seedQNo[sk] = true;                // ۱۳.۱: بی ساختِ دوبارهٔ کیفیت (نمونهٔ خام)
      if (se.pitchAlt) seedPAlt[sk] = String(se.pitchAlt);   // ۱۳.۵: نمونه‌های «کمی بم‌تر» از همان مبدأ، در همان اجرا
      if (se.variants) seedVariants[sk] = String(se.variants);   // ۱۳.۹: خام / مدلِ پیشین / تبدیلِ ملایم، از همان مبدأ
      seedBase[sk] = String(se.tagBase == null ? (se.tag || '') : se.tagBase);
      seedTag[sk] = String(se.tag == null ? '' : se.tag).trim();
      if (se.colour) seedColour[sk] = String(se.colour);
      if (se.ab) seedAb[sk] = String(se.ab);           // ۹.۱۱: تبدیلِ دوم با index_rateِ دیگر، فقط برای نمونه
      if (se.plain) seedPlain[sk] = true;
      if (se.nospans) seedNoSpans[sk] = true;
      if (se.calm) seedCalm[sk] = true;                 // ۹.۵۴: پایانِ خبری فرود، بی شکستنِ جمله از وسط           // ۹.۵۳: لحن و اعراب و مکث سرِ جا، فقط بی حالت‌های هیجانی              // ۹.۵۰: خوانشِ ساده — بی دستورِ لحن، بی نشانه‌گذاری، بی حالت، بی کششِ مکث
      /* متنِ آزمون پوشهٔ قسمت ندارد و در `_YT-RENDER.json` نیست (۸٫۲۵)؛
         شیءِ خودش را می‌سازد. */
      if (se.text) {
        var vd = vtestDef_(se.text);
        if (vd) seedItem[sk] = { show: String(se.show), ep: String(se.ep),
                                 title: vd.title, text: String(se.text) };
      }
    }
    if (cell) {
      try {
        var tset = personaPickSet_(cell, rows[i][PC.SHOWS - 1]) || {};
        for (var tk in tset) {
          if (Object.prototype.hasOwnProperty.call(tset, tk)) set[tk] = 1;
        }
      } catch (eS) {}
    }
    var any = false;
    for (var kk in set) { if (Object.prototype.hasOwnProperty.call(set, kk)) { any = true; break; } }
    if (!any) continue;
    /* ردیفی که تیک دارد و شیوهٔ خواندن ندارد **نام‌برده** می‌شود، نه بی‌صدا
       رد. او تیک زده و منتظرِ چیزی است؛ سکوت یعنی هرگز نمی‌فهمد چرا نیامد
       (همان قاعدهٔ `personaOnceParse_`، ۷٫۴۱). */
    if (!cue) { noCue.push(name); continue; }
    if (!map) {
      map = {};
      try {
        var d = ytRenderRead_();
        for (var q = 0; q < d.items.length; q++) {
          var it = d.items[q];
          if (!it.folderId) continue;
          map[String(it.show) + ':' + String(it.ep)] = it;
        }
      } catch (eR) { map = {}; }
    }
    for (var k in set) {
      if (!Object.prototype.hasOwnProperty.call(set, k)) continue;
      var item = seedItem[k] || map[String(k).split('#')[0]];
      if (!item) continue;                       // پوشه‌اش شناخته نیست
      /* برچسبِ بذر بخشی از شناسه است (۷٫۸۶): نمونه‌ای که با گامِ دیگری
         ساخته شده، «همان نمونه» نیست. تیکِ او برچسب ندارد، پس رفتارش
         عیناً همان ۷٫۷۵ می‌مانَد. */
      var tg = seedTag[k] || '';
      if (already[vbrSoulShow_(key, tg) + ':' + String(item.ep)]) {
        done.push(name + ' — قسمت ' + String(item.ep) +
                  (tg ? ' · ' + tg : ''));
        continue;                                // این یکی ساخته شده
      }
      return { ok: true, key: key, name: name, cue: cue, item: item,
               seeded: !!seeded[k], tag: tg, colour: seedColour[k] || '', ab: seedAb[k] || '', plain: !!seedPlain[k], nospans: !!seedNoSpans[k], calm: !!seedCalm[k],
               voice: seedVoice[k] || '', hx: seedHx[k] === 'soft' ? 'soft' : !!seedHx[k], segPitch: !!seedSegP[k], f0cap: seedF0cap[k] || 0, tagBase: seedBase[k] || '',
               pitchFix: seedPitchFix[k] != null ? seedPitchFix[k] : '', cueFix: seedCueFix[k] || '', qNoRetry: !!seedQNo[k], pitchAlt: seedPAlt[k] || '', variants: seedVariants[k] || '' };
    }
  }
  /* «همه‌اش ساخته شده» با «چیزی تیک نخورده» یکی نیست، و گفتنِ دومی به‌جای
     اولی یعنی او فکر می‌کند تیکش گم شده. */
  if (done.length) {
    out.done = done;
    out.why = 'برای همهٔ تیک‌ها نمونه ساخته شده: ' + done.join(' · ') +
              '. برای نمونهٔ تازه، قسمتِ دیگری را تیک بزنید';
    return out;
  }
  /* «تیک خورده» گفته نمی‌شود، چون ممکن است از بذرِ موتور آمده باشد نه از
     دستِ او (۷٫۸۴). نسبت دادنِ کاری که نکرده، همان دستورِ غلطی است که این
     پرونده می‌گوید از نبودِ دستور بدتر است. */
  out.why = noCue.length
    ? ('برای ردیفِ «' + noCue.join('» و «') + '» قسمتی در نوبت است ولی ستونِ ' +
       '«شیوهٔ خواندن»ش خالی است — بی آن روحی برای گذاشتن نیست')
    : 'هیچ قسمتی در ستونِ «قسمت‌های تولیدشده» تیک نخورده';
  return out;
}

/**
 * ۹.۵۴ — «جمله‌ای که باید با نقطه تموم شه … جوری می‌خونه که انگار سؤالیه یا تعجبیه». کارتِ سبکِ گوینده می‌گوید «جمله را
 * وسطش بشکن و همان‌جا نگه دار — این چیزی است که به روایت تعلیق می‌دهد»، و یادآورِ سراسری «مکث‌ها را بیشتر درونِ
 * جمله». گفتارساز پیش از مکثِ وسطِ جمله صدا را بالا نگه می‌دارد (ادامه دارد…)، و کششِ همان مکث آن بالا ماندن را
 * پرسش می‌کند. نسخهٔ «آرام»: هر جمله‌ای از دستور که شکستن یا تعلیقِ میانِ جمله می‌خواهد کنار می‌رود و قاعدهٔ پایانِ
 * خبری **اول** می‌آید (تا بریدنِ سقفِ دستور نخوردش). اندازه‌اش `riseScan` در رانر است، نه حدس.
 */
var VBR_CALM_LINE = 'جملهٔ خبری را با فرودِ آرامِ صدا تمام کن؛ آهنگِ پرسشی فقط جای «؟» و تعجبی فقط جای «!»؛ مکث سرِ نشانه‌ها، نه وسطِ جمله';
function vbrCalmCue_(cue) {
  var parts = String(cue || '').split(/(?<=[.؛\n])\s*|\s*[-•]\s+/);
  var keep = parts.filter(function (t) {
    return t && t.trim() && !/(دلِ?\s*جمله|درونِ?\s*جمله|وسطش|وسطِ?\s*جمله|تعلیق|بشکن)/.test(t);
  });
  return VBR_CALM_LINE + (keep.length ? '. ' + keep.join(' ').replace(/\s+/g, ' ').trim() : '');
}

/**
 * «رنگ و روح» روی یک قسمتِ **ساخته‌شده** — یک نمونهٔ بلند، نه کلِ قسمت.
 *
 * ══ چرا این تابع لازم شد (۷٫۷۴) ══
 * پل صوتِ موجودِ قسمت را تبدیل می‌کند، و خوانش در آن صوت **پخته** است.
 * پس روی قسمتی که ماه‌ها پیش با خوانشِ عادی ساخته شده، پل ساختاراً فقط
 * می‌تواند رنگ بگذارد — همان چیزی که ۷٫۷۳ نوشت و صاحبِ برنامه پیشش شنید.
 * جوابِ «برای گلدوز هم همین کار را بکنم، ولی رنگ و روح با هم؟» تا دیروز
 * این بود: «نه، مگر قسمتِ تازه‌ای تولید شود».
 *
 * این تابع راهِ سومی می‌سازد که نه تولیدِ دوبارهٔ کلِ قسمت است و نه نمونهٔ
 * ساختگی: **متنِ خودِ آن قسمت** (اعراب‌دار، از `__speakSegs`) با **شیوهٔ
 * خواندنِ همان گوینده** خوانده می‌شود، و همان فایل از راهِ عادیِ پل
 * می‌گذرد تا رنگ هم بگیرد. خروجی در تلگرام می‌آید، مثل هر تبدیلِ دیگر.
 *
 * ══ و چرا ~چهار دقیقه و نه پانزده ══
 * سقفِ شش‌دقیقه‌ایِ Apps Script. پانزده دقیقه صدا یعنی ~۱۵ فراخوانِ TTS و
 * یک ماشینِ ادامه‌پذیر — که همان `renderAudioStep_` است و تنها بخشی از این
 * مخزن که بی‌دلیل نباید دست بخورد. چهار دقیقه از بیست ثانیه بی‌نهایت
 * بهتر است و امروز شدنی است؛ پانزده دقیقه از راهِ تولیدِ قسمتِ تازه با
 * ردیفِ روشن می‌آید. هر دو راه گفته می‌شوند، نه یکی.
 */
function runVoiceSoulTest() {
  var ui = ui_();
  var say = function (m) {
    logLine_('نمونهٔ رنگ و روح: ' + String(m).replace(/\n+/g, ' ').slice(0, 200));
    if (ui) ui.alert('نمونهٔ بلند با رنگ و روح', m, ui.ButtonSet.OK); else console.log(m);
  };
  var pick = vbrSoulPick_();
  if (!pick.ok) {
    say('⚠️ ' + pick.why + '.\n\nراهش: منو ← «🎚 شیوهٔ خواندنِ گویندگان» ← ' +
        'ردیفِ گوینده ← یک قسمتِ تولیدشده را تیک بزنید (ستونِ «شیوهٔ خواندن» ' +
        'هم باید پر باشد)، بعد همین دکمه.');
    /* «همه ساخته شده» کاری بود که لازم نبود، نه شکست (۱۴.۶؛ همان قاعدهٔ ۸.۸۴): منو آن را پنج بار «❌ خطا»
       ثبت کرده بود و ایمیلِ ۱۰ هر روز نشانش می‌داد. */
    return { ok: false, why: pick.why, benign: !!(pick.done && pick.done.length) };
  }
  /* مدل پیش از ساختنِ صدا سنجیده می‌شود، نه بعدش: ~چهار دقیقه فراخوانِ TTS
     خرج کردن و بعد سرِ صف فهمیدن که مدلی نیست، هم هزینه است هم پیامِ
     دیرهنگام. و او همین حالا جلوی پنجره ایستاده، پس این تنها جایی است که
     جملهٔ «چه باید بکنی» واقعاً خوانده می‌شود. */
  var mdlChk = null;
  try { mdlChk = vbrModel_(pick.key); } catch (eM) { mdlChk = null; }
  if (mdlChk && !mdlChk.ok) {
    say('⚠️ ' + String(mdlChk.why || 'مدلِ این گوینده آماده نیست') +
        (mdlChk.folderUrl ? '\n\n' + mdlChk.folderUrl : '') +
        '\n\nتا مدل سرِ جایش نباشد، رنگِ صدا گذاشته نمی‌شود — پس نمونه هم ' +
        'ساخته نمی‌شود، که بهتر از ساختنِ چهار دقیقه صوتِ بی‌رنگ است.');
    return { ok: false, why: String(mdlChk.why || 'مدل نیست'), speaker: pick.key };
  }
  /* ══ متن و نشانه‌گذاری **پیش از** سدِ دستورِ لحن (۸٫۰۹) ══
     ۸٫۰۸ کارِ لحن را به نشانه‌های خودِ متن سپرد، و سدِ ۷٫۷۹ از دنیایی مانده
     بود که در آن لحن **فقط** از فیلدِ دستور می‌آمد: با خاموش‌بودنِ دستور،
     نمونه رد می‌شد. یعنی دقیقاً نمونه‌ای که برای سنجشِ نشانه‌ها ساخته
     می‌شود، هرگز ساخته نمی‌شد — سدی که برای دنیای قبل درست بود و جلوِ
     درمانِ دنیای بعد را می‌گرفت.
     پس ترتیب عوض شد: اول متن خوانده و نشانه‌گذاری می‌شود، بعد سد تصمیم
     می‌گیرد. بهایش یک فراخوانِ **متنی** روی مسیرِ ردشدن است — در برابرِ
     چهار دقیقه TTS که سد جلویش را می‌گیرد، ارزان؛ و بی آن، تصمیم ممکن
     نیست. */
  var txt = '';
  /* ══ متنِ آزمون (۸٫۲۵) ══
     اعراب یک بار ساخته می‌شود و اجرای خودش را دارد: با صداسازی در یک اجرا
     از شش دقیقه می‌گذرد. اجرای بعدی یک دقیقه بعد خودش زمان‌بندی می‌شود —
     یک بار در عمرِ هر نسخهٔ متن، چون بعد از آن از پرونده خوانده می‌شود. */
  var vtest = null;
  if (pick.item && pick.item.text) {
    try { vtest = vtestText_(pick.item.text); }
    catch (eVt) { vtest = { ok: false, why: String((eVt && eVt.message) || eVt).slice(0, 100) }; }
    if (!vtest.ok) {
      say('⚠️ متنِ آزمون آماده نشد: ' + vtest.why);
      return { ok: false, why: vtest.why, speaker: pick.key };
    }
    if (vtest.fresh) {
      try {
        clearRetryTriggers_('runVoiceSoulSeed');
        ScriptApp.newTrigger('runVoiceSoulSeed').timeBased().after(60 * 1000).create();
      } catch (eSch) {}
      say('✅ متنِ آزمونِ «' + vtest.title + '» اعراب گرفت (' + vtest.vowelled + ' از ' +
          vtest.pieces + ' تکه)' + (vtest.why ? ' — ' + vtest.why : '') +
          ' و ذخیره شد. ساختِ صدا یک دقیقهٔ دیگر در اجرای جدا شروع می‌شود؛ ' +
          'هر دو با هم در سقفِ شش‌دقیقه جا نمی‌شوند.');
      return { ok: false, why: 'متنِ آزمون آماده شد؛ ساخت در اجرای بعد',
               pending: true, speaker: pick.key };
    }
    txt = vtest.t;
  }
  if (!vtest) { try { txt = epSpeakText_(pick.item.folderId); } catch (eT) { txt = ''; } }
  if (!txt) {
    var w = 'متنِ اعراب‌دارِ قسمت ' + String(pick.item.ep) + ' در پروندهٔ خودش نیست ' +
            '(قسمت‌های قدیمی `__speakSegs` ندارند)';
    say('⚠️ ' + w + '.\n\nیک قسمتِ تازه‌تر را تیک بزنید.');
    return { ok: false, why: w };
  }

  /* ══ و نشانه‌گذاریِ لحن، پیش از خواندن (۸٫۰۸) ══
     صاحبِ برنامه گفت «اونجایی که باید مثل با تعجب یا سوالی بگه چی؟». این
     نمونه از متنِ **ذخیره‌شدهٔ** قسمت ساخته می‌شود، و قسمت‌های پیش از ۸٫۰۸
     آن نشانه‌ها را ندارند — چون تا دیروز از `verifySpeak_` نمی‌گذشتند. پس
     نمونه‌ای که برای داوریِ **لحن** ساخته شود و متنش بی‌نشانه باشد، چیزی را
     که نامش را دارد نمی‌سنجد: ۷٫۸۶ عیناً، «چیزی که برای سنجشِ یک پارامتر
     ساخته می‌شود باید آن پارامتر را در خودش داشته باشد».

     سدها همان سدهای همیشه‌اند — `speakMarkUp_` جوابش را از `verifySpeak_`
     می‌گذرانَد و اگر گویاتر نشد `null` می‌دهد — پس بدترین حالت همان متنِ
     قبلی است و نمونه ساخته می‌شود، فقط بی لحنِ تازه. و عدد در پیام می‌آید
     نه یک برچسب: اگر نگرفت باید دیده شود (۷٫۷۹). */
  /* `prRich` و `prWhy` از ۸٫۱۴: عدد و دلیل باید از این اجرا **بیرون** بروند،
     وگرنه با پایانِ اجرا می‌مانند و فردا کسی نمی‌داند ترمیم گرفت یا نه. */
  var prMsg = '', prMarks = false, prCover = null, prRich = null, prWhy = '';
  try {
    var needP = Number(CFG.SPEAK_PROSODY_MIN);
    if (!isFinite(needP) || needP <= 0) needP = 3;
    /* ۹.۵۰: نمونهٔ «ساده» عمداً هیچ لایه‌ای روی خوانش نمی‌گذارد — تا معلوم شود «خیلی زیر شدن» و «قطع بینِ واژه‌ها»ی
       رضوی از تبدیل است یا از دستورهای لحن/حالت/کششِ مکث. */
    if (!pick.plain && CFG.SPEAK_MARKS !== false && typeof speakMarkUp_ === 'function') {
      var pA = speakProsody_(txt);
      /* ══ سقف این‌جا چگالی نیست، **پوشش** است (۸٫۱۰) ══
         در قسمت، نشانه جایی می‌نشیند که معنا بخواهد و چگالی سنجهٔ درستی است.
         در نمونه، پرسش این است: «گفتارساز گیومه را لحن می‌کند یا بلند
         می‌خوانَد؟» — و آن پرسش روی متنی که گیومه ندارد **بی‌جواب** می‌مانَد.
         پس ترمیم وقتی می‌رود که نشانه‌ای **کم** باشد، نه وقتی چگالی کم باشد. */
      var cv0 = speakMarkCover_(txt);
      if (!cv0.ok || pA.richPer1k < needP) {
        var mkS = speakMarkUp_(txt, txt, true);
        if (mkS && mkS.t) {
          txt = mkS.t;
          prMsg = 'نشانه‌گذاریِ لحن: ' + pA.richPer1k + ' ⇒ ' + mkS.after.richPer1k +
                  ' نشانهٔ گویا در هزار نویسه (' + mkS.after.kinds + ' نوع)' +
                  ' · ' + mkS.ok + ' از ' + mkS.blocks + ' بند' +
                  (mkS.why ? ' (' + mkS.why + ')' : '');
        } else {
          /* **علت** می‌آید، نه «نگرفت» (۸٫۲۲): «واژه‌ها عوض شدند»، «شمارِ
             پایان‌بندی عوض شد»، «مدل جواب نداد» و «گویاتر نشد» چهار چارهٔ
             کاملاً متفاوت دارند، و تا امروز هر چهار یک جمله می‌شدند. */
          prMsg = 'نشانه‌گذاریِ لحن نگرفت (' + pA.richPer1k +
                  ' نشانهٔ گویا در هزار مانْد' +
                  ((mkS && mkS.why) ? ' — ' + mkS.why : '') +
                  ') — متنِ قسمت همان‌طور خوانده می‌شود';
          /* فقط همین حالت دلیل دارد: ترمیم **خواسته شد و نگرفت**. دو حالتِ
             دیگر خبرِ خوب‌اند و تکرارشان در کپشن همان هشداری است که یاد
             می‌گیرند نخوانند (۷٫۴۰/۸٫۰۵). */
          prWhy = 'ℹ️ ترمیمِ نشانه‌گذاری نگرفت؛ متنِ قسمت همان‌طور خوانده شد.';
        }
      } else {
        prMsg = 'متنِ قسمت از قبل هر هفت نشانه را دارد (' + pA.richPer1k + ' در هزار)';
      }
      /* ══ و آنچه در نمونه **نیست** باید نام برده شود ══
         سکوت این‌جا یعنی او چهار دقیقه گوش می‌دهد و بعد خیال می‌کند دربارهٔ
         گیومه قضاوت کرده، در حالی که گیومه‌ای نبوده. «نسنجیده» با «سالم» یکی
         نیست — همان مرزِ «نامعلومِ» ۸٫۰۵. */
      prCover = speakMarkCover_(txt);
      prMsg += '\nنشانه‌های موجود در این نمونه: ' +
               (prCover.have.length ? prCover.have.join(' · ') : '—') +
               (prCover.miss.length
                 ? '\n⚠️ در این نمونه نیست، پس دربارهٔ این‌ها قضاوت نکنید: ' +
                   prCover.miss.join(' · ')
                 : '\n✅ هر هفت نشانه در متن هست — هر هفت را می‌توانید بسنجید.');
    }
    /* ══ شاهد، از **متنی که واقعاً خوانده می‌شود** ══
       نه از «ترمیم گرفت یا نه» و نه از پرچمی که خودمان بالا برده باشیم: اگر
       جوابِ مدل رد شد، متن همان متنِ قبلی است و باید همان سنجیده شود. و اگر
       متن از قبل نشانه داشت، ترمیمی در کار نبوده و شاهد باز هم هست. این
       تفاوت همان چیزی است که ۷٫۷۹ از آن درس گرفت: برچسب از رویداد بیاید،
       نه از امید. */
    prRich = speakProsody_(txt).richPer1k;
    prMarks = prRich >= needP;
  } catch (ePm) { prMsg = ''; prMarks = false; prRich = null; }

  /* ══ و دستورِ لحن، پیش از خرجِ چهار دقیقه (۷٫۷۹) ══
     صاحبِ برنامه هر دو نمونه را شنید و گفت آن ویژگیِ صدای رضوی هنوز در
     همهٔ کلمات هست. حق داشت، و علتش در `_STATUS.json`ِ خودِ موتور نوشته
     بود: `ttsCue.on = false` از ۲۷ سپتامبر ۱۹:۳۳، چون مدلِ صوتی قالبِ
     دستور را نپذیرفت — «تکه‌ها بی‌لحن ساخته می‌شوند». هر دو نمونه صبحِ
     بعد ساخته شدند، یعنی **بی شیوهٔ خواندن**. پس برچسبِ «روح» روی آن
     ردیف‌ها دروغ بود و من همان را دو بار به او گفتم.

     `vbrSoul_` نمی‌توانست بگیردش: ۷٫۷۳ آن را ساخت که `ep.__persona` را
     بخوانَد، یعنی «آیا شیوهٔ خواندن **انتخاب** شد» — نه «آیا به مدل
     **رسید**». شاهدی که خودِ خرابی را نمی‌بیند. دو شاهد در یک سامانه که
     هر روز با هم مخالف بودند و هیچ‌وقت کنارِ هم گذاشته نشدند (۷٫۵۷).

     و امتناع درست‌تر از ساختن است: کلِ کارِ این دکمه داوریِ **روح** است.
     چهار دقیقه فراخوانِ TTS خرج کردن تا فایلی بدهد که همان «رنگ‌تنها»ی
     دیروز است، هم هزینه است هم یک ادعای نادرستِ دیگر. */
  /* ══ حالت‌ها (۸٫۲۴) ══
     کشیده، بلند، کمی بلندتر، آرام، نجوا … — آنچه نشانهٔ نگارشی نمی‌تواند
     بگوید. مدلِ متنی جدول را می‌خوانَد و فقط **شمارهٔ جمله** می‌دهد؛ گوینده
     هرگز نشانه‌ای نمی‌بیند. پس از نشانه‌گذاری، چون شمارش روی متنی است که
     واقعاً خوانده می‌شود. */
  var spanPlan = { spans: [], why: 'خاموش' };
  try {
    /* متنِ آزمون جای حالت‌هایش را خودش دارد: این آزمونِ گوینده است، نه
       آزمونِ انتخاب‌گر — دو گوینده باید روی **همان** جاها سنجیده شوند. */
    if (pick.plain) spanPlan = { spans: [], why: 'خوانشِ ساده (۹.۵۰)' };
    /* ۹.۵۳: خوانشِ ساده زیرشدن را برد (۱۰۵ هرتز به‌جای ۱۳۵) ولی «تند و بی‌روح» شد — دستورِ لحن، اعراب و مکث با هم رفته
       بودند. این بار فقط حالت‌های جمله‌به‌جمله (کشیده/بلند/هیجان) کنار می‌روند و بقیه برمی‌گردند. */
    else if (pick.nospans) spanPlan = { spans: [], why: 'بی حالت‌های جمله‌به‌جمله (۹.۵۳)' };
    else if (vtest) spanPlan = { spans: vtest.spans || [], why: 'متنِ آزمون حالتی ندارد' };
    else if (CFG.SPEAK_SPANS !== false && typeof speakSpanPlan_ === 'function') {
      spanPlan = speakSpanPlan_(txt, true);
    }
  } catch (eSp) { spanPlan = { spans: [], why: 'سنجیده نشد: ' + String(eSp.message || eSp).slice(0, 60) }; }
  var cueChk = null;
  try { cueChk = ttsCueStatus_(); } catch (eC) { cueChk = null; }
  /* مهر **پیش از** ساخت برداشته می‌شود؛ مقایسه‌اش پس از ساخت می‌گوید در
     همین نمونه تکه‌ای بی‌دستور ساخته شد یا نه (۷٫۸۹). */
  var dropChk = '';
  try { dropChk = ttsCueDropAt_(); } catch (eD0) { dropChk = ''; }
  /* ══ و سد فقط وقتی می‌بندد که **هیچ‌چیز** لحن را نبرد (۸٫۰۹) ══
     دو راه برای رسیدنِ لحن هست: فیلدِ دستور، و نشانه‌های خودِ متن. اگر متن
     نشانه دارد، خاموش‌بودنِ دستور یعنی «نیمی از راه»، نه «هیچ راهی» — و
     نمونه ساخته می‌شود، با برچسبی که راستش را می‌گوید. اگر هیچ‌کدام نیست،
     امتناع همان‌قدر درست است که در ۷٫۷۹ بود: چهار دقیقه خرج کردن برای
     فایلی که دیروز هم همان بود. */
  if (cueChk && cueChk.ok === false && !prMarks && !pick.plain) {
    say('⚠️ الان **شیوهٔ خواندن به مدل نمی‌رسد** و متنِ این قسمت هم نشانهٔ ' +
        'لحن ندارد، پس این نمونه فقط رنگِ صدا می‌گرفت — همان چیزی که دیروز ' +
        'گرفتید.\n\n' + String(cueChk.line || '') +
        '\n\nخودش درست می‌شود: وارسیِ سلامتِ ۱۰:۰۰ دبی یک مدلِ صوتیِ دیگر ' +
        'را امتحان می‌کند (`ttsCueSwitch_`). وقتی سطرِ «دستورِ لحن» در نامهٔ ' +
        '۱۰ صبح گفت «روشن»، همین دکمه را بزنید و نمونه هر دو را خواهد داشت.' +
        '\n\nتیکِ شما سرِ جایش می‌مانَد؛ چیزی گم نشد.');
    return { ok: false, why: 'دستورِ لحن خاموش است: ' + String(cueChk.model || ''),
             speaker: pick.key, cueOff: true };
  }
  /* ══ قفل، چون این کار پرچمِ سبک را عوض می‌کند ══
     عیناً دلیلِ `runStyleProbe`: اگر وسطِ صداگذاریِ یک قسمتِ منتشرشدنی
     زده شود، نیمی از تکه‌های آن قسمت یادآورِ سبک می‌گیرند و نیمی نه. */
  var lock = null, got = false;
  try { lock = LockService.getScriptLock(); got = lock.tryLock(20000); }
  catch (eLk) { got = false; }
  if (!got) {
    say('⚠️ الان اسکریپتِ دیگری در حال اجراست (احتمالاً صداگذاریِ قسمت). ' +
        'چند دقیقهٔ دیگر دوباره بزنید.');
    return { ok: false, why: 'busy' };
  }

  var res = { ok: false, why: '' }, made = null, sec = 0, cut = 0, spanLine = '';
  var deadline = new Date().getTime() +
                 (Number(CFG.STYLE_PROBE_BUDGET_MS) || 240000);
  try {
    /* سبکِ مکثِ همین گوینده (۸.۴۱) — همان تعریفِ قسمت‌ها: «مکث» به اندازهٔ
       «میانِ بندها»ی خودش، و هر مکثی که گفتارساز کوتاه‌تر از اندازهٔ او
       گذاشت، کشیده. تا او همان چیزی را بشنود که قسمتِ واقعی خواهد داشت. */
    var perS = { cue: pick.cue, name: pick.name, key: pick.key };
    var pzS = null, gapsS = null;
    var cueUse = pick.cueFix ? pick.cueFix : (pick.plain ? '' : (pick.calm ? vbrCalmCue_(pick.cue) : pick.cue));
    /* ۱۲.۹: «بی پردازشِ اضافه» — با دستورِ آماده، کششِ مکث و مکثِ حالتِ کارتِ سبک هم نیست. */
    if (!pick.plain && !pick.cueFix) {
      try { pzS = speakMoodPause_(perS); } catch (ePz) { pzS = null; }
      try { gapsS = speakStyleGaps_(perS); } catch (eGp) { gapsS = null; }
      if (pick.calm && gapsS) gapsS.inS = 0;          // ۹.۵۴: مکثِ درونِ جمله کش نمی‌آید
    }
    if (pick.calm) TTS_DEEP_OFF_ = true;
    var pieces = (spanPlan.spans && spanPlan.spans.length)
      ? speakSpanPieces_(txt, spanPlan.spans, pzS && pzS.src !== 'پیش‌فرض' ? pzS.sec : 0)
      : splitForTts_(txt).map(function (x) { return { t: x, k: '' }; });
    var accB64 = '', spanAt = [], bps = (Number(CFG.SAMPLE_RATE) || 24000) * 2;
    var gy = { n: 0, add: 0, v: 0, t: 0 }, prevSpeech = false;
    var srcVoice = pick.voice || ttsVoiceFree_(CFG.TTS_VOICE), pst = [];
    for (var i = 0; i < pieces.length; i++) {
      if (new Date().getTime() > deadline) { cut = pieces.length - i; break; }
      var atSec = Math.round(((alignB64_(accB64).length / 4) * 3) / bps);
      /* «مکث» به گفتارساز نمی‌رود: سکوتِ واقعی، که نمی‌شود بلند خواندش. */
      if (pieces[i].pause) {
        accB64 += speakSilenceB64_(pieces[i].pause);
        spanAt.push({ k: 'مکث', s: atSec });
        prevSpeech = false;
        continue;
      }
      if (pieces[i].k && (!i || pieces[i - 1].k !== pieces[i].k)) {
        spanAt.push({ k: pieces[i].k, s: atSec });
      }
      /* مهرِ تازه پیش از هر تکه: `STYLE_PROBE_TTL_MIN` پنج دقیقه است و
         انقضای وسطِ کار یعنی نیمهٔ دومِ نمونه بی روح ساخته می‌شود، بی هیچ
         خطایی — همان تلهٔ ۷٫۷۳ در `runStyleProbe`. */
      styleProbeSet_(true);
      /* ══ همان نگهبانی که قسمتِ منتشرشده دارد (۸.۰۷) ══
         تا امروز این‌جا `ttsChunkTry_` بود — یعنی **بی هیچ نگهبانی**. مسیرِ
         قسمتِ واقعی از `ttsChunk_` می‌رود و `ttsGuarded_` شش ثانیهٔ خروجی را
         می‌شنود و تکهٔ لو‌داده را بی‌دستور از نو می‌سازد؛ این مسیر از آن رد
         نمی‌شد. نتیجه: ۱ اکتبر صاحبِ برنامه در نمونهٔ ۶دقیقه‌ایِ قسمتِ ۵۳
         شنید که گوینده دستور را **در چند جا** می‌خوانَد، و هیچ‌جا صدا
         درنیامد — چون نگهبان روی این راه نبود.
         و نمونه‌ای که برای **داوری** ساخته می‌شود باید دستِ‌کم همان‌قدر
         نگهبان داشته باشد که چیزی که منتشر می‌شود؛ وگرنه عیبی که در
         تولید گرفته می‌شود، در همان فایلی که قرار است قضاوت شود می‌مانَد. */
      var b1 = ttsChunk_(pieces[i].t,
                         pieces[i].k ? speakSpanStyle_(pieces[i].k, cueUse) : cueUse,
                         srcVoice);
      if (!b1) { cut = pieces.length - i; break; }
      /* ۹.۶۳: «۴ دقیقهٔ اول خوب، بعد تند و بد» — از این‌جا دیده نمی‌شد چرا. هر تکه با سرعت، دستورِ دورافتاده و مدل. */
      try {
        var mdlP = ''; try { mdlP = String(ttsModel_() || ''); } catch (eMd) {}
        pst.push({ at: atSec, c: String(pieces[i].t || '').replace(/\s+/g, '').length,
                   s: Math.round(((alignB64_(b1).length / 4) * 3) / bps * 10) / 10, d: !!TTS_CUE_DROPPED_, m: mdlP });
      } catch (ePs) {}
      /* ══ حالت رسید یا نه — از رویدادِ همین تکه، نه از امید (۸.۲۷) ══
         حالت روی دستورِ لحن سوار است؛ اگر دستورِ **همین تکه** دور انداخته شد،
         بلندی و سرعتش در خودِ صدا ساخته می‌شود، و آنچه در صدا ساختنی نیست
         «نشد» ثبت می‌شود تا کپشن جایش را با ثانیه ادعا نکند. */
      if (pieces[i].k) {
        var how = 'دستور';
        if (TTS_CUE_DROPPED_ || (cueChk && cueChk.ok === false)) {
          var dsp = null;
          try { dsp = speakMoodDsp_(b1, pieces[i].k); } catch (eDsp) { dsp = null; }
          /* بی سرعت، نشانهٔ پایانِ جمله هنوز در متن نشسته است (۸.۳۶) — «نشد» نیست. */
          var dfn = speakSpanDef_(pieces[i].k);
          if (dsp) { b1 = dsp; how = 'صدا'; } else how = (dfn && dfn.mark) ? 'نشانه' : 'نشد';
        }
        var lastAt = spanAt[spanAt.length - 1];
        if (lastAt && lastAt.k === pieces[i].k) {
          lastAt.how = (!lastAt.how || lastAt.how === how) ? how : 'بخشی';
        }
      }
      if (gapsS) {
        try {
          var gst = speakGapStretch_(b1, gapsS, speakSentSplit_(pieces[i].t).length);
          if (gst) {
            b1 = gst.b64; gy.v += gst.v; gy.t += gst.t;
            if (gst.n) { gy.n += gst.n; gy.add += gst.add; }
          }
        } catch (eGs) {}
        if (prevSpeech && gapsS.sent > 0) {
          var ge = 0;
          try { ge = speakGapEdge_(accB64, b1, gapsS.sent); } catch (eGe) { ge = 0; }
          if (ge > 0) { accB64 += speakSilenceB64_(ge); gy.n++; gy.add += ge; }
        }
      }
      accB64 += alignB64_(b1);
      prevSpeech = true;
    }
    if (!accB64) { res.why = 'پاسخِ صوتیِ خالی'; throw new Error(res.why); }
    var bytes = Utilities.base64Decode(
      Utilities.base64Encode(wavHeader54_((alignB64_(accB64).length / 4) * 3)) +
      alignB64_(accB64));
    sec = Math.round((bytes.length - 54) / ((Number(CFG.SAMPLE_RATE) || 24000) * 2));

    /* پوشهٔ خودش، و نامی که «کامل» دارد: `vbrAudio_` از همان
       `ytAudioParts_`ِ بخشِ ۲۷ می‌گذرد و تعریفِ دومِ «صوتِ کاملِ قسمت»
       ساختن یعنی روزی یکی از آن دو کهنه می‌شود. */
    var par = vbrSoulFolder_();
    /* برچسب هم باید بگوید کدام سنجش است: دو فایل به نامِ «نمونهٔ رنگ و
       روح — قسمت ۵۳» در تلگرام از هم تشخیص داده نمی‌شوند، و او همان‌جا
       می‌شنود نه در درایو (۷٫۸۶). */
    var label = (vtest ? 'نمونهٔ رنگ و روح — متنِ آزمونِ «' + vtest.title + '»'
                       : 'نمونهٔ رنگ و روح — قسمت ' + String(pick.item.ep)) +
                (pick.tag ? ' · ' + pick.tag : '');
    var subNm = label + ' — ' + pick.name;
    var it1 = par.getFoldersByName(subNm);
    var sub = it1.hasNext() ? it1.next() : par.createFolder(subNm);
    var fnm = subNm + ' — کامل.wav';
    var old = sub.getFilesByName(fnm);
    while (old.hasNext()) old.next().setTrashed(true);
    made = sub.createFile(Utilities.newBlob(bytes, 'audio/wav', fnm));

    /* و از همین‌جا به راهِ عادیِ پل. `soul` صریح داده می‌شود چون این پوشه
       `_episode.json` ندارد و `vbrSoul_` درست می‌گفت «نامعلوم» — ولی ما
       **می‌دانیم**: همین حالا با شیوهٔ خواندنِ خودش خوانده شد. */
    var tagO = vbrSoulTag_(cueChk, label, dropChk, prMarks, prCover, prRich, prWhy);
    /* جای هر حالت در فایل، تا گوش بداند کجا را بسنجد — همان درسِ ۸٫۱۰: آنچه
       شنونده نداند کجاست، قضاوت نمی‌شود. */
    spanLine = speakSpanWhere_(spanAt) ||
               ('حالت‌ها: هیچ — ' + String(spanPlan.why || 'نامعلوم'));
    if (gapsS) {
      try {
        var styS = speakStyleSum_({ gaps: gapsS, by: pick.name }, gy);
        var slS = speakStyleLine_(styS);
        if (slS) spanLine += '\n' + slS;
      } catch (eSl) {}
    }
    tagO.spanLine = spanLine;
    tagO.speedLine = vbrSpeedLine_(pst);                 // ۹.۶۳
    tagO.srcId = made.getId();                           // ۹.۶۳: صدای جمینای پیش از تبدیل — برای جدا کردنِ «آو»
    tagO.srcVoice = srcVoice;
    if (pick.hx) tagO.hx = pick.hx === 'soft' ? 'soft' : true;
    if (pick.segPitch) tagO.segPitch = true;            // ۱۱.۴
    if (pick.f0cap) tagO.f0cap = pick.f0cap;            // ۱۲.۵
    if (pick.pitchFix !== '' && pick.pitchFix != null) tagO.pitchFix = pick.pitchFix;   // ۱۲.۹
    if (pick.cueFix) tagO.cueFix = pick.cueFix;          // ۱۲.۹: برای کپشن
    if (pick.qNoRetry) tagO.qNoRetry = true;              // ۱۳.۱
    if (pick.pitchAlt) tagO.pitchAlt = pick.pitchAlt;      // ۱۳.۵
    if (pick.variants) tagO.variants = pick.variants;      // ۱۳.۹
    if (pick.tagBase) tagO.tagBase = pick.tagBase;
    if (pick.colour) tagO.colour = pick.colour;          // ۹.۰۵
    if (pick.ab) tagO.ab = pick.ab;                      // ۹.۱۱
    var r = vbrAsk_(vbrSoulShow_(pick.key, pick.tag), pick.item.ep, sub.getId(), pick.key,
                    String(pick.item.title || ''), tagO);
    res.ok = !!(r && r.ok);
    res.why = (r && r.why) || '';
  } catch (e) {
    res.why = res.why || String((e && e.message) || e).slice(0, 150);
  } finally {
    TTS_DEEP_OFF_ = false;                           // ۹.۵۴: فقط برای همین ساخت
    try { styleProbeSet_(null); } catch (eD) {}      // برداشتن، نه خاموشِ صریح
    try { if (lock) lock.releaseLock(); } catch (eL) {}
  }

  var dur = (typeof castClock_ === 'function') ? castClock_(sec) : String(sec) + 'ث';
  var m = (res.ok ? '✅ نمونه ساخته شد و به صفِ پل رفت.' : '⚠️ ناقص.') +
          '\n\nگوینده: ' + pick.name +
          (vtest ? '\nمتن از: متنِ آزمونِ «' + vtest.title + '» — همان متن برای هر دو گوینده'
                 : '\nمتن از: قسمت ' + String(pick.item.ep)) +
          '\nطولِ ساخته‌شده: ' + dur +
          (prMsg ? '\n' + prMsg : '') +
          (spanLine ? '\n🎭 ' + spanLine : '') +
          (tagO && tagO.speedLine ? '\n⏱ ' + tagO.speedLine : '') +
          (cut ? '\n⚠️ ' + faDigitsOut_(String(cut)) + ' تکه ساخته نشد (وقت یا مدل).' : '') +
          (made ? '\n' + made.getUrl() : '') +
          (res.why ? '\nپیام: ' + res.why : '') +
          /* ══ جمله‌ای که او را ترساند، و ترسش بی‌جا بود (۷٫۷۶) ══
             نگارشِ ۷٫۷۴ می‌گفت «این فایل روحِ خواندنِ او را دارد و هنوز
             رنگش را نه» — که دربارهٔ **فایلِ میانی** درست بود، ولی او
             خواند «پس نتیجه‌ای که می‌گیرم ناقص است» و پرسید. جمله‌ای که
             خبرِ خوب را بد بفهماند، همان‌قدر بد است که خبرِ بد را خوب
             (۷٫۴۰، از طرفِ دیگر). حالا هر دو مرحله با هم گفته می‌شوند. */
          '\n\n✅ **نتیجه‌ای که می‌گیرید رنگ و روح، هر دو را دارد.**' +
          '\nفایلی که همین حالا در درایو نشست، مرحلهٔ **اول** است: خوانشِ ' +
          'او (روح)، هنوز بی رنگِ صدا. گردش‌کارِ پل رنگ را رویش می‌گذارد و ' +
          /* «چند ساعت» از روزِ تبدیلِ شش‌ساعته مانده بود (۸.۳۹). */
          '**همان کاملش** به تلگرام می‌آید. پل هر دو ساعت می‌دود و موتور هر ' +
          'ساعت برمی‌دارد، پس معمولاً یک تا سه ساعت.' +
          '\n\nو برای پانزده دقیقهٔ کامل: ردیفِ او را **پیش از تولیدِ قسمتِ بعدی** ' +
          'روشن کنید؛ آن قسمت از اول با شیوهٔ خواندنِ او ساخته می‌شود و پل رنگش را ' +
          'می‌گذارد. روی قسمتی که قبلاً ساخته شده، خوانش پخته است و تغییرش یعنی ' +
          'ساختنِ دوبارهٔ کلِ صوت.';
  say(m);
  return { ok: res.ok, why: res.why, seconds: sec, cut: cut,
           speaker: pick.key, ep: String(pick.item.ep),
           url: made ? made.getUrl() : '' };
}

/** پلِ رنگِ صدا: صوتِ یک قسمت را برای تبدیل به صدای گویندهٔ آموزش‌دیده به گیت‌هاب می‌فرستد و نتیجه را برمی‌دارد. */
function runVoiceBridge() {
  var ui = ui_();
  var r = vbrNightly_(null);
  var st = r.status || vbrStatus_();
  var msg = st.line + '\n\n';
  if (r.ingest && r.ingest.got.length) {
    msg += 'برداشته شد:\n';
    for (var i = 0; i < r.ingest.got.length; i++) {
      var g = r.ingest.got[i];
      msg += '• ' + g.key + ' — ' + g.name + '\n';
    }
    msg += '\n';
  }
  if (r.asked) msg += 'درخواستِ تازه: ' + r.asked + ' قسمت.\n';
  /* ══ سه راه، نه دو (۷٫۶۳) ══
     این متن دو راه را نام می‌بُرد و ۷٫۵۹ راهِ سوم را ساخته بود: تیکِ
     قسمت‌های تولیدشده. همان تیکی که ۷٫۶۲ دروازهٔ شبانه را بابتش درست
     کرد — یعنی دقیقاً راهی که او استفاده می‌کند، در راهنماییِ همین
     دکمه غایب بود. دستورِ نیمه‌کامل از دستورِ نبوده بدتر است: خواننده
     نتیجه می‌گیرد راهِ سوم وجود ندارد. */
  if (!vbrSpeakerAny_()) {
    msg += '\n⚠️ نه ردیفی در تبِ «صداها» روشن است، نه جایی شمارهٔ قسمتی ' +
           'در «قسمت‌های موردی» نوشته شده، و نه قسمتی تیک خورده — پس پل ' +
           'نمی‌داند با صدای چه کسی تبدیل کند. از منو ' +
           '«🎚 شیوهٔ خواندنِ گویندگان» را باز کنید و یکی از این سه را ' +
           'انجام دهید: ردیف را روشن کنید (دائم)، یا شمارهٔ قسمتی که هنوز ' +
           'ساخته نشده را بنویسید (موردی)، یا از فهرستِ قسمت‌های ' +
           'تولیدشده هر چند تا که می‌خواهید تیک بزنید.';
  }
  if (!ui) { console.log(msg); return msg; }
  ui.alert('پلِ رنگِ صدا', msg, ui.ButtonSet.OK);
  return msg;
}

/* ══════════════════════════════════════════════════════════════════════════
   آزمونِ شنیداریِ «با اعراب / بی اعراب» (۸.۷۹)

   صاحبِ برنامه پرسید چرا NotebookLM بی هیچ اعرابی درست می‌خوانَد و ما با اعراب‌گذاری
   غلط داریم. جوابِ راست این است که نمی‌دانیم اعراب کمک می‌کند یا آسیب: گفتارساز با
   فارسیِ بی‌اعراب آموزش دیده، و اعرابِ ناقص یا غلط می‌تواند گیجش کند. این را استدلال
   حل نمی‌کند، گوش حل می‌کند. پس یک بندِ واقعی از تازه‌ترین «متن صوتی (اعراب‌گذاری کامل)»
   دو بار با همان مدل و همان صدا ساخته می‌شود — یک بار عیناً، یک بار با اعرابِ برداشته — و
   هر دو **کور** (نمونهٔ ۱ و ۲، به ترتیبِ تصادفی) به تلگرام می‌روند؛ کلید زیرِ اسپویلر است.
   یک بار برای هر برچسب (`SPEAK_AB_TAG`)؛ تریگرِ ساعتی مسلحش می‌کند، اجرا جداست.
   ══════════════════════════════════════════════════════════════════════════ */

/** حرکه‌ها و تنوین و سکون و الفِ کوچک — نیم‌فاصله و حروف دست نمی‌خورند. */
function speakAbStrip_(t) {
  return String(t || '').replace(/[ً-ْٰٕٔ]/g, '');
}

/** بندی از وسطِ متن که هم اعراب دارد و هم اندازه‌اش برای یک نمونهٔ ~۴۰ ثانیه‌ای مناسب است. */
function speakAbPick_(body) {
  var paras = String(body || '').split(/\n\s*\n/), best = '', bestN = -1;
  var max = Number(CFG.SPEAK_AB_CHARS) || 650;
  for (var i = 0; i < paras.length; i++) {
    var p = paras[i].trim();
    if (p.length < 200) continue;
    if (p.length > max) {
      var cut = p.lastIndexOf('.', max);
      p = p.slice(0, cut > 200 ? cut + 1 : max);
    }
    var n = (p.match(/[ً-ْ]/g) || []).length;
    var mid = Math.abs(i - paras.length / 2);
    var score = n - mid * 3;
    if (score > bestN) { bestN = score; best = p; }
  }
  return best;
}

/** تازه‌ترین «متن صوتی (اعراب‌گذاری کامل)» در درایو. */
function speakAbSource_() {
  var it = DriveApp.searchFiles('title contains "متن صوتی (اعراب‌گذاری کامل)" and trashed = false');
  var best = null, bt = 0, n = 0;
  while (it.hasNext() && n++ < 60) {
    var f = it.next(), t = f.getLastUpdated().getTime();
    if (t > bt) { bt = t; best = f; }
  }
  return best;
}

/** تریگرِ ساعتی: یک بار برای هر برچسب، اجرای جدا مسلح می‌شود. */
function speakAbArm_() {
  var tag = String(CFG.SPEAK_AB_TAG || '');
  if (!tag || CFG.SPEAK_AB_ON === false) return false;
  var st = {};
  try { st = JSON.parse(props_().getProperty(PK.SPEAK_AB) || '{}') || {}; } catch (e) { st = {}; }
  if (st.tag === tag && (st.sent || (Number(st.tries) || 0) >= 3)) return false;
  if (st.tag === tag && st.armedAt && new Date().getTime() - Number(st.armedAt) < 50 * 60000) return false;
  if (engineBusyForSwap_()) return false;
  st = st.tag === tag ? st : { tag: tag, tries: 0 };
  st.armedAt = new Date().getTime();
  props_().setProperty(PK.SPEAK_AB, JSON.stringify(st));
  clearRetryTriggers_('speakAbTest');
  ScriptApp.newTrigger('speakAbTest').timeBased().after(60000).create();
  return true;
}

/** اجرای یک‌باره: دو نمونه، کور، به تلگرام. */
function speakAbTest() {
  runEnter_('speakAbTest');
  var note = '';
  var st = {};
  try { st = JSON.parse(props_().getProperty(PK.SPEAK_AB) || '{}') || {}; } catch (e0) { st = {}; }
  st.tag = String(CFG.SPEAK_AB_TAG || st.tag || '');
  st.tries = (Number(st.tries) || 0) + 1;
  try {
    try { clearRetryTriggers_('speakAbTest'); } catch (eC) {}
    if (!tgEnabled_()) throw new Error('تلگرام وصل نیست');
    var src = speakAbSource_();
    if (!src) throw new Error('هیچ «متن صوتی (اعراب‌گذاری کامل)» پیدا نشد');
    var withMarks = speakAbPick_(src.getBlob().getDataAsString('UTF-8'));
    if (!withMarks) throw new Error('بندِ مناسبی در «' + src.getName() + '» نبود');
    var bare = speakAbStrip_(withMarks);
    var marks = withMarks.length - bare.length;
    var sides = [{ k: 'با اعراب', t: withMarks }, { k: 'بی اعراب', t: bare }];
    if (Math.random() < 0.5) sides.reverse();
    var model = ttsModel_();
    var cap = '🎧 آزمونِ تلفظ — همان بند، همان صدا (' + tgEsc_(model) + ')، دو بار.\n' +
              'بی آنکه بدانی کدام کدام است، گوش کن و بگو کدام درست‌تر خواند.\n' +
              'منبع: ' + tgEsc_(src.getName());
    tgApi_('sendMessage', { chat_id: tgChat_(), text: cap, parse_mode: 'HTML' });
    for (var i = 0; i < sides.length; i++) {
      var b64 = ttsChunkTry_(sides[i].t, '', ttsVoiceFree_(CFG.TTS_VOICE), false);
      var raw = Utilities.base64Decode(b64);
      var wav = Utilities.newBlob(wavHeader54_(raw.length).concat(Array.prototype.slice.call(raw)),
                                  'audio/wav', 'نمونهٔ ' + (i + 1) + '.wav');
      try {
        tgApi_('sendAudio', { chat_id: tgChat_(), audio: wav, caption: 'نمونهٔ ' + (i + 1),
                              title: 'آزمونِ تلفظ — نمونهٔ ' + (i + 1), performer: 'موتور محتوا' });
      } catch (eA) {
        tgApi_('sendDocument', { chat_id: tgChat_(), document: wav, caption: 'نمونهٔ ' + (i + 1) });
      }
      Utilities.sleep(1200);
    }
    tgApi_('sendMessage', { chat_id: tgChat_(), parse_mode: 'HTML',
      text: '🔑 کلید (اول گوش کن، بعد باز کن): <tg-spoiler>نمونهٔ ۱ = ' + sides[0].k +
            ' · نمونهٔ ۲ = ' + sides[1].k + '</tg-spoiler>\n📝 متنِ بند:\n' + tgEsc_(withMarks) });
    st.sent = nowStr_(); st.order = sides[0].k + ' / ' + sides[1].k; st.src = src.getName();
    st.marks = marks; st.why = '';
    note = 'آزمونِ تلفظ فرستاده شد (' + st.order + ', ' + marks + ' نشانه)';
  } catch (e) {
    st.why = String((e && e.message) || e).slice(0, 160);
    note = 'آزمونِ تلفظ نشد: ' + st.why;
  } finally {
    try { props_().setProperty(PK.SPEAK_AB, JSON.stringify(st)); } catch (eP) {}
    try { logLine_(note); } catch (eL) {}
    runExit_('speakAbTest', note);
  }
  return note;
}
