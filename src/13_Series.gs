/**
 * 13_Series.gs — شناساییِ «مجموعهٔ آموزشی» در شیت‌های منبع
 *
 * شیت‌های تازه یک تفاوت بنیادی با دو شیت اول دارند: آن‌جا هر ردیف یک کلیپ یا
 * یک عکسِ مستقل بود، این‌جا هر ردیف یک «قطعه» از یک فایلِ بلندِ آموزشی است، و
 * چند فایل با هم یک «دوره» می‌سازند.
 *
 * سه لایه:
 *   قطعه (chunk)  → یک ردیف در شیت منبع. مثلاً دقیقهٔ ۷ تا ۸ از ویدیو.
 *   قسمت (part)   → یک فایل. همهٔ ردیف‌هایی که یک File_ID دارند.
 *   مجموعه (series) → چند فایل که یک دوره‌اند: 01_Astrology…، 02_Astrology…
 *
 * قطعه‌ها و قسمت‌ها در شیت پراکنده‌اند و بین آن‌ها ردیفِ فایل‌های دیگر آمده.
 * این‌جا هیچ‌جا «ردیف به ردیف» جلو نمی‌رویم: اول گروه می‌کنیم، بعد مرتب.
 *
 * هیچ چیزی در شیت‌های منبع نوشته نمی‌شود. رجیستری در CONTENT-HUB ساخته می‌شود.
 */

// ------------------------------------------------- تشخیص نام و شمارهٔ قسمت

/**
 * الگوهای شمارهٔ قسمت در نام فایل. ترتیب مهم است: خاص‌ترین اول.
 * هر الگو باید دو چیز بدهد: ریشهٔ نام (نام مجموعه) و شمارهٔ قسمت.
 */
var SERIES_PATTERNS = [
  // S01E02 / s1e2
  { re: /^(.*?)[\s._-]*s(\d{1,2})[\s._-]*e(\d{1,3})[\s._-]*(.*)$/i,
    stem: function (m) { return (m[1] + ' ' + m[4]).trim(); },
    // فصل×۱۰۰۰ + قسمت. سقفِ عمومیِ ۹۹۹ برای این الگو معنا ندارد و باعث می‌شد
    // هر فایلِ S01E02 بی‌صدا رد شود و به «مجموعهٔ تک‌قسمتی» تبدیل گردد.
    max: 99999,
    seq: function (m) { return parseInt(m[2], 10) * 1000 + parseInt(m[3], 10); } },
  // پیشوندِ عددی: 01_Astrology…  ۰۲-دوره…  3. جلسه…
  { re: /^(\d{1,3})[\s._\-–)]+(.+)$/,
    stem: function (m) { return m[2]; }, seq: function (m) { return parseInt(m[1], 10); } },
  // واژهٔ قسمت/جلسه/درس/part/ep + عدد، هرجای نام
  { re: /^(.*?)[\s._-]*(?:قسمت|جلسه|درس|بخش|فصل|part|episode|ep|session|lesson|lect|lecture|lec|vol|chapter)[\s._\-#]*(\d{1,3})[\s._-]*(.*)$/i,
    stem: function (m) { return (m[1] + ' ' + m[3]).trim(); },
    seq: function (m) { return parseInt(m[2], 10); } },
  /* دو شمارهٔ پیاپی در پایان: «45Years_In_WallStreet- 16- 05» (۶٫۷۸).
     خطِ لولهٔ منبع، کتابِ بلند را دوسطحی نام می‌گذارد: «<نام>- <بخش>- <فایل>».
     تا امروز فقط *یک* شمارهٔ پایانی برداشته می‌شد، پس شمارهٔ بخش داخلِ نامِ
     مجموعه می‌ماند و یک کتاب به شانزده «مجموعهٔ» جدا تکه می‌شد: «… ۱»، «… ۲»…
     هیچ‌کدام هم آن کتاب نبودند، و صاحبِ برنامه در تخته دنبالِ نامِ واقعی
     می‌گشت و پیدا نمی‌کرد. شمارهٔ ترکیبی همان ترفندِ S01E02 است: بخش×۱۰۰۰
     به‌علاوهٔ فایل، تا ترتیبِ درونِ کتاب هم درست بماند. */
  { re: /^(.+?)[\s._\-–]+(\d{1,3})[\s._\-–]+(\d{1,3})$/,
    stem: function (m) { return m[1]; },
    max: 99999,
    seq: function (m) { return parseInt(m[2], 10) * 1000 + parseInt(m[3], 10); } },
  // پسوندِ عددی: «دورهٔ گن 04»
  { re: /^(.+?)[\s._\-–]+(\d{1,3})$/,
    stem: function (m) { return m[1]; }, seq: function (m) { return parseInt(m[2], 10); } }
];

/** پاک‌سازیِ نام فایل: پسوند، شناسه‌های تصادفی، و جداکننده‌های اضافه. */
function seriesStem_(name) {
  var s = String(name || '').trim();
  // نیم‌فاصله و نشانه‌های جهت و کشیده «حذف» می‌شوند، نه اینکه فاصله شوند.
  // با فاصله‌کردن، «روان‌شناسی پول» و «روانشناسی پول» دو مجموعهٔ جدا می‌شدند و
  // هر نیمه‌اش هم به‌تنهایی «فایلِ تکِ کوتاه» حساب می‌شد — یعنی یک دورهٔ کاملِ
  // واقعی از فهرست غیب می‌شد.
  s = s.replace(/[\u200C\u200D\u200E\u200F\u061C\u0640]/g, '');
  // ترتیب این دو خط حیاتی است. «_» نویسهٔ واژه‌ای است، پس مرزِ \b وسطِ
  // «proc_20251103_lect01» اصلاً وجود ندارد و مُهر زمانی و واژه‌هایی مثل
  // final هرگز پاک نمی‌شدند — نتیجه اینکه هر بار پردازشِ دوباره، یک مجموعهٔ
  // تازه می‌ساخت. اول جداکننده‌ها به فاصله تبدیل می‌شوند، بعد پاک‌سازی.
  s = s.replace(/[_\-–—.]+/g, ' ');
  s = s.replace(/\b\d{6,}\b/g, ' ');                        // مُهر زمانی/شناسهٔ عددیِ بلند
  s = s.replace(/\b(?:final|copy|new|orig(?:inal)?|hd|1080p|720p|480p|4k|mp4|mp3|pdf|processed|proc)\b/gi, ' ');
  // پسوندِ فایل این‌جا پاک نمی‌شود: هر دو فراخوانِ این تابع نامِ بی‌پسوند
  // می‌دهند، و پاک‌کردنِ دوباره آخرین واژهٔ عنوان‌های نقطه‌دار را می‌خورد —
  // «Tahlil.Bazar.Iran» و «Tahlil.Bazar.Jahan» هر دو «Tahlil Bazar» می‌شدند.
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

/** کلیدِ یکسان‌ساز: برای اینکه «Astrology Homayoon» و «astrology  homayoon» یکی شوند. */
function seriesKeyFromStem_(stem) {
  var k = txNorm(String(stem || '')).replace(/[^؀-ۿa-z0-9 ]/g, ' ')
            .replace(/\s+/g, ' ').trim();
  return k;
}

/**
 * از نام فایل، نامِ مجموعه و شمارهٔ قسمت را درمی‌آورد.
 * فایلی که هیچ الگوی شماره‌ای ندارد، خودش یک مجموعهٔ تک‌قسمتی است (مثل یک کتاب).
 */
function parseSeriesName_(fileName, fileId) {
  // رقم‌های فارسی اول به لاتین تبدیل می‌شوند. بی این، «۰۱_دوره» و «۰۲_دوره»
  // هیچ‌وقت یک مجموعه نمی‌شدند و رقم هم داخلِ نامِ مجموعه می‌ماند.
  var raw = faDigits_(String(fileName || '')).trim();
  var noExt = raw.replace(/\.[A-Za-z0-9]{2,5}$/, '');
  for (var i = 0; i < SERIES_PATTERNS.length; i++) {
    var m = noExt.match(SERIES_PATTERNS[i].re);
    if (!m) continue;
    var stem = seriesStem_(SERIES_PATTERNS[i].stem(m));
    var seq = SERIES_PATTERNS[i].seq(m);
    var cap = SERIES_PATTERNS[i].max || 999;
    if (!stem || stem.length < 3) continue;      // «01_» تنها، مجموعه نیست
    if (!isFinite(seq) || seq < 1 || seq > cap) continue;
    return { name: stem, seq: seq, multi: true };
  }
  var only = seriesStem_(noExt);
  // فایلِ بی‌نام باید مجموعهٔ خودش باشد. با یک نامِ ثابت، همهٔ فایل‌های بی‌نامِ
  // آرشیو در یک «دورهٔ» جعلی جمع می‌شدند و پشت سر هم روایت می‌شدند.
  if (!only) return { name: 'بی‌نام ' + (fileId || raw || '؟'), seq: 1, multi: false };
  return { name: only, seq: 1, multi: false };
}

// --------------------------------------------------- خواندنِ ساختار یک تب


/**
 * آیا این نام می‌تواند نامِ یک «دوره» باشد؟
 *
 * آرشیوِ واقعی پر است از فایل‌هایی با نامِ ماشینی: «1»، «892»،
 * «0efef642ff0f41a77938c9c7b1dc282712648307-360p»، «online-audio-converter_0»،
 * «WhatsApp Video 2026-01-02 at 10.11.12». این‌ها هرگز دوره نیستند و اگر وارد
 * فهرست شوند، فهرست از دستِ آدم خارج می‌شود — همان چیزی که با ۲۶۳ «مجموعه»
 * پیش آمد. این صافی ساختاری است و پیش از هر داوریِ محتوایی اعمال می‌شود.
 */
var SERIES_JUNK_PAT = new RegExp(
  'online[ _-]?audio[ _-]?converter|audio[ _-]?converter|' +
  'whatsapp|telegram|instagram|screen[ _-]?record|screenshot|' +
  'voice[ _-]?\\d|rec[ _-]?\\d|new[ _-]?recording|untitled|بدون[ _-]?نام|' +
  'video[ _-]?\\d{3,}|img[ _-]?\\d{3,}|vid[ _-]?\\d{3,}|' +
  'copy[ _-]?of|final[ _-]?cut', 'i');

/*
 * واژه‌های عامِ خروجیِ نرم‌افزار — و درسی که شش بار تکرارش کردیم (۶٫۵۰).
 *
 * این پنج واژه تا امروز داخلِ همان الگوی بالا بودند، **بی مرزِ واژه**. یعنی
 * `temp` وسطِ «Con·temp·orary» می‌افتاد، و کتابِ
 * «Audi (2011) Epistemology A Contemporary Introduction …» — که صاحبِ برنامه
 * شش بار پرسید چرا پیدا نمی‌شود — «نامِ ماشینی» تشخیص داده شد و اصلاً وارد
 * رجیستری نشد. `render` هم «Surrender» را می‌گرفت، `temp` هم «Template» و
 * «Attempt» و «Contemplation» را، و `output` هم «Input Output Analysis» را.
 * صافی‌ای که عنوانِ سالمِ آکادمیک را دور می‌ریزد، بدتر از نبودنِ صافی است.
 *
 * دو تغییر با هم، چون هیچ‌کدام به‌تنهایی کافی نیست:
 *   • مرزِ واژه، تا «Contemporary» دیگر `temp` نباشد؛
 *   • و حتی واژهٔ کامل هم فقط وقتی «ماشینی» معنا می‌دهد که نام، عنوانِ
 *     چندواژه‌ای نباشد — «export final» نامِ خروجیِ یک نرم‌افزار است،
 *     «Export Management in Emerging Markets» یک کتاب.
 */
var SERIES_JUNK_WORD_PAT = /\b(?:export|render|output|temp|tmp)\b/i;

/** آیا این یک عنوانِ آدمیزاد است؟ سه واژهٔ سه‌حرفی به بالا، یعنی جمله نه نامِ فایل. */
function seriesTitleLike_(name) {
  var w = String(name || '').split(/[^A-Za-z\u0600-\u06FF]+/);
  var n = 0;
  for (var i = 0; i < w.length; i++) if (w[i].length >= 3) n++;
  return n >= 3;
}

function seriesNameLooksReal_(name) {
  var raw = String(name || '').trim();
  if (!raw) return false;
  var n = faDigits_(raw);
  // رقم و نشانه تنها: «1»، «892»، «01 02»
  var letters = n.replace(/[^A-Za-z\u0600-\u06FF]/g, '');
  // «SQL 101» و «AI 2» نامِ واقعی‌اند؛ سه حرف کافی است.
  if (letters.length < 3) return false;
  // شناسهٔ هگزادسیمالِ بلند (نامِ فایلِ ماشینی) — پیوسته، نه پس از پاک‌کردنِ
  // بقیهٔ نویسه‌ها. با پاک‌کردن، «Fundamentals of Advanced Backend Cache Design»
  // هم یک «شناسهٔ ماشینی» حساب می‌شد و یک عنوانِ کاملاً سالم دور می‌رفت.
  if (/[0-9a-fA-F]{16,}/.test(n)) return false;
  // نامِ ابزارها و ضبط‌های خودکار
  if (SERIES_JUNK_PAT.test(n)) return false;
  if (SERIES_JUNK_WORD_PAT.test(n) && !seriesTitleLike_(n)) return false;
  // «360p»، «1080x1920»، «mp4_2» و مانند این‌ها، اگر کلِ نام همین باشد
  if (/^[\s\d._x-]*(?:p|px|fps|kbps|mb|kb)?[\s\d._x-]*$/i.test(n)) return false;
  return true;
}

/**
 * آیا این گروه واقعاً یک «دورهٔ آموزشی» است؟ (صافیِ ساختاری، پیش از داوری)
 *   • یا چند فایلِ شماره‌دار است (۰۱_…، ۰۲_…) که با هم یک دوره‌اند،
 *   • یا یک فایلِ تنهاست که به‌قدر کافی بلند است (سخنرانیِ کامل، کتاب).
 * و در هر حال نامش باید نامِ آدمیزاد باشد.
 */
function seriesQualifies_(g) {
  var fileIds = Object.keys(g.files);
  var nParts = fileIds.length;
  var maxChunks = 0, totalChunks = 0;
  for (var i = 0; i < fileIds.length; i++) {
    var c = g.files[fileIds[i]].chunks.length;
    totalChunks += c;
    if (c > maxChunks) maxChunks = c;
  }
  if (!seriesNameLooksReal_(g.name)) return { ok: false, why: 'نامِ ماشینی' };
  if (nParts >= 2) {
    if (totalChunks < CFG.SERIES_MIN_CHUNKS) return { ok: false, why: 'خیلی کوتاه' };
    return { ok: true };
  }
  // فایلِ تنها: باید واقعاً بلند باشد، وگرنه یک کلیپِ چندقطعه‌ای است نه دوره
  if (maxChunks < (CFG.SERIES_MIN_SOLO_CHUNKS || 8)) {
    return { ok: false, why: 'فایلِ تکِ کوتاه (' + maxChunks + ' قطعه)' };
  }
  return { ok: true };
}

/**
 * آیا آنچه در ستونِ «نامِ مجموعه»ی شیت نشسته، واقعاً یک نام است؟ (۶٫۷۸)
 *
 * ══ چیزی که در دادهٔ واقعی پیدا شد ══
 * کتابِ «45Years In WallStreet» دوازده ساعت پس از ورود، در تخته پیدا نمی‌شد.
 * سیاههٔ ردشده‌ها نشان داد چرا: نامِ گروهش نه «45Years In WallStreet» بود و نه
 * حتی نامِ فایل، بلکه **خودِ خروجیِ JSONِ تحلیلگر** —
 * `{"Importance Score 1 to 10": 7, "Summary": "…"}` — و چون هر ردیف کلیدهای
 * متفاوتی داشت، هر فایل یک «مجموعهٔ» جدا شد و همه به‌عنوانِ «فایلِ تکِ کوتاه»
 * افتادند.
 *
 * ریشه: کد به ستونِ Series_Name **بی‌قید** اعتماد می‌کرد. ولی آن ستون را یک
 * خطِ لولهٔ بیرونی پر می‌کند، و خطِ لولهٔ بیرونی روزی چیزِ دیگری در آن
 * می‌ریزد. همان قاعدهٔ همیشگیِ این ریپو: بیرون پیشنهاد می‌دهد، کد تصمیم
 * می‌گیرد. نامی که JSON باشد، خیلی بلند باشد، یا حرفِ آدمیزاد نداشته باشد،
 * نامِ مجموعه نیست — و آن‌وقت نامِ فایل، که همیشه بوده، جوابِ درست است.
 */
function seriesColNameOk_(v) {
  var s = String(v || '').trim();
  if (!s) return false;
  if (s.length > 120) return false;               // نامِ دوره این‌قدر بلند نیست
  if (/^[\[{]/.test(s)) return false;             // JSON
  if (/"\s*:/.test(s)) return false;              // «کلید»: — بقایای JSON
  return seriesNameLooksReal_(s);
}

/** ستون‌های لازم برای گروه‌بندی. از نگاشتِ خودکارِ 10_Sources استفاده می‌کند. */
function seriesColsOf_(headers) {
  var f = function (list, fb) {
    for (var i = 0; i < list.length; i++) {
      var idx = findAny_(headers, list[i]);
      if (idx >= 0) return idx;
    }
    return fb === undefined ? -1 : fb;
  };
  return {
    fileId:  f([['File_ID'], ['File ID'], ['شناسه فایل']], -1),
    /* ══ نامِ اصلی و نامِ تغییرکرده، دو ستونِ جدا (۶٫۳۴) ══
     * خواستهٔ صریحِ صاحبِ برنامه: «به خودِ اسمِ اصلیِ فایل توجه داره؟ همون که
     * در یه ستون هست، نه اسمی که بعداً تغییر می‌کنه… حتی همون اسمی هم که
     * تغییر می‌کنه نباید اسمِ قبلی رو حذف کرده باشه و ترتیب رو به هم بزنه.»
     *
     * تا ۶٫۳۳ این یک ستونِ واحد بود: اولین سرستونی که پیدا می‌شد. `File_Name`
     * معمولاً اول است، پس معمولاً درست کار می‌کرد — ولی وقتی سلولِ
     * `File_Name` یک ردیف **خالی** بود، نامِ آن فایل خالی می‌ماند حتی اگر
     * `New_Name` پر بود. اندازه‌گیری‌شده: فایلی با `File_Name` خالی به
     * «بی‌نام f2» تبدیل می‌شد، یعنی **مجموعهٔ تک‌قسمتیِ خودش** — از دورهٔ
     * واقعی‌اش بیرون می‌افتاد و هیچ خطایی هم نمی‌داد.
     *
     * پس دو ستون جدا نگه داشته می‌شوند و اولویت صریح است: اصلی، و تازه فقط
     * وقتی اصلی چیزی ندارد. */
    name:    f([['File_Name'], ['نام اصلی فایل']], -1),
    name2:   f([['New_Name'], ['نام جدید فایل']], -1),
    isChunk: f([['Is_Chunk'], ['آیا قطعه است']], -1),
    chunkNo: f([['Chunk_Number'], ['شماره قطعه']], -1),
    total:   f([['Total_Chunks'], ['Chunk_Total'], ['تعداد کل قطعات']], -1),
    link:    f([['File_Link'], ['Drive_Link'], ['لینک دسترسی']], -1),
    date:    f([['Timestamp'], ['تاریخ پردازش']], -1),
    seriesId:   f([['Series_ID']], -1),
    seriesName: f([['Series_Name']], -1),
    episodeSeq: f([['Episode_Seq']], -1)
  };
}

/**
 * یک تب را می‌خواند و فایل‌هایش را برمی‌گرداند.
 * خروجی: { fileId: { name, link, seq, seriesName, rows:[rowNumbers], chunks:[{no,row}] } }
 * ردیف‌ها ممکن است هر جای تب پراکنده باشند؛ همین‌جا جمع می‌شوند.
 */
function scanTabFiles_(sh, tabName, headers) {
  var last = sh.getLastRow();
  if (last < 2) return {};
  if (!headers) {
    var width = Math.min(sh.getLastColumn(), 80);
    headers = sh.getRange(1, 1, 1, width).getValues()[0];
  }
  var c = seriesColsOf_(headers);
  if (c.fileId < 0) return {};

  // فقط ستون‌های لازم خوانده می‌شوند، نه کل تب — تبِ درسی ۵۷ ستون دارد و
  // خواندنِ کاملش برای هزاران ردیف از سقفِ حافظه رد می‌شود.
  var need = [c.fileId, c.name, c.name2, c.isChunk, c.chunkNo, c.total, c.link, c.date,
              c.seriesId, c.seriesName, c.episodeSeq].filter(function (x) { return x >= 0; });
  var lo = Math.min.apply(null, need), hi = Math.max.apply(null, need);
  var vals = sh.getRange(2, lo + 1, last - 1, hi - lo + 1).getValues();
  var at = function (row, idx) { return idx < 0 ? '' : row[idx - lo]; };

  var files = Object.create(null);   // کلید از دادهٔ شیت می‌آید: نقشهٔ بی‌prototype
  for (var i = 0; i < vals.length; i++) {
    var fid = String(at(vals[i], c.fileId) || '').trim();
    if (!fid) continue;
    // نامِ اصلی؛ و اگر این سلول خالی بود، نامِ تازه. `renamed` نگه داشته
    // می‌شود تا وارسیِ ترتیب بتواند بگوید کدام فایل نامِ اصلی ندارد.
    var nmOrig = String(at(vals[i], c.name) || '').trim();
    var nmNew = c.name2 >= 0 ? String(at(vals[i], c.name2) || '').trim() : '';
    var nm = nmOrig || nmNew;
    var no = parseInt(faDigits_(String(at(vals[i], c.chunkNo) || '')), 10);
    var tot = parseInt(faDigits_(String(at(vals[i], c.total) || '')), 10);
    var f = files[fid];
    if (!f) {
      f = files[fid] = { fileId: fid, name: nm, renamed: !nmOrig && !!nmNew,
                         link: String(at(vals[i], c.link) || ''),
                         tab: tabName, chunks: [], total: 0, rollupRow: 0,
                         seriesId: String(at(vals[i], c.seriesId) || '').trim(),
                         seriesName: String(at(vals[i], c.seriesName) || '').trim(),
                         episodeSeq: parseInt(faDigits_(String(at(vals[i], c.episodeSeq) || '')), 10),
                         firstAt: String(at(vals[i], c.date) || '') };
    }
    /* نامِ اصلیِ *هر ردیف* برنده است: فایلی که در یک ردیف نامِ اصلی دارد و
       در ردیفِ دیگر ندارد، باید نامِ اصلی‌اش را نگه دارد. وگرنه یک ردیفِ
       بک‌فیلِ ناقص می‌توانست کلِ فایل را به نامِ تازه‌اش بیندازد. */
    if (nmOrig && (!f.name || f.renamed)) { f.name = nmOrig; f.renamed = false; }
    else if (!f.name && nm) f.name = nm;
    if (!f.link) f.link = String(at(vals[i], c.link) || '');
    // این ستون‌ها را خطِ لوله ممکن است بعداً پر کند، پس فقط ردیفِ اولِ فایل
    // را نگاه نمی‌کنیم — وگرنه یک بک‌فیلِ نیمه‌تمام، یک دوره را دو تکه می‌کرد.
    if (!f.seriesName) f.seriesName = String(at(vals[i], c.seriesName) || '').trim();
    if (!f.seriesId) f.seriesId = String(at(vals[i], c.seriesId) || '').trim();
    if (!isFinite(f.episodeSeq) || f.episodeSeq <= 0) {
      f.episodeSeq = parseInt(faDigits_(String(at(vals[i], c.episodeSeq) || '')), 10);
    }
    if (isFinite(tot) && tot > f.total) f.total = tot;
    if (isFinite(no) && no > 0) {
      f.chunks.push({ no: no, row: i + 2 });
    } else {
      // ردیفِ بی‌شماره: یا فایلِ تک‌تکه است یا ردیفِ جمع‌بندیِ پایانی.
      // این‌جا به‌عنوان قطعه ثبتش نمی‌کنیم. پیش‌تر اگر ردیفِ جمع‌بندی بالاتر از
      // قطعه‌های شماره‌دار می‌نشست، شمارهٔ ۱ را می‌قاپید و قطعهٔ ۱ واقعی —
      // یعنی دقیقاً آغازِ درس — بی‌صدا حذف می‌شد.
      f.rollupRow = i + 2;
    }
  }

  // ترتیبِ قطعه‌ها، و حذفِ قطعهٔ تکراری (همان شماره دو بار پردازش شده)
  for (var k in files) {
    if (!Object.prototype.hasOwnProperty.call(files, k)) continue;
    var fk = files[k];
    // فایلی که هیچ قطعهٔ شماره‌داری ندارد، خودش یک قطعه است (تبِ عکس، یا
    // فایلی که تکه نشده). ردیفِ بی‌شماره‌اش همان تک‌قطعه است.
    if (!fk.chunks.length && fk.rollupRow) fk.chunks.push({ no: 1, row: fk.rollupRow });
    var arr = fk.chunks;
    // برای شمارهٔ تکراری، ردیفِ پایین‌تر برنده است: پردازشِ دوباره همیشه
    // پایین‌تر نوشته می‌شود و نسخهٔ اصلاح‌شده است، نه نسخهٔ خرابِ قدیمی.
    arr.sort(function (a, b) { return a.no - b.no || b.row - a.row; });
    var seen = Object.create(null), uniq = [];
    for (var j = 0; j < arr.length; j++) {
      if (seen[arr[j].no]) continue;
      seen[arr[j].no] = true;
      uniq.push(arr[j]);
    }
    uniq.sort(function (a, b) { return a.no - b.no; });
    fk.chunks = uniq;
    if (!fk.total) fk.total = uniq.length;
  }
  return files;
}

// ------------------------------------------------------- ساختِ رجیستری

function ensureSeriesTabs_(hub) {
  return { reg: ensureTab_(hub, CFG.SERIES_TAB, SERIES_HEADERS),
           part: ensureTab_(hub, CFG.SERIES_PART_TAB, SPART_HEADERS) };
}

function readSeriesReg_(hub) {
  var sh = ensureTab_(hub, CFG.SERIES_TAB, SERIES_HEADERS);
  var out = { sheet: sh, byKey: Object.create(null), rows: [] };
  if (sh.getLastRow() < 2) return out;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, SERIES_HEADERS.length).getValues();
  for (var i = 0; i < v.length; i++) {
    var key = String(v[i][SC.KEY - 1] || '').trim();
    if (!key) continue;
    var rec = { row: i + 2, vals: v[i], key: key };
    out.rows.push(rec);
    out.byKey[key] = rec;
  }
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
 * وارسیِ ترتیبِ قسمت‌ها (۶٫۳۴)
 * ═══════════════════════════════════════════════════════════════════
 *
 * ══ نگرانیِ صاحبِ برنامه، عیناً ══
 * «وقتی یه مجموعه رو برای آنالیز و استخراج انتخاب می‌کنم که در شیتِ اون
 * مجموعه قسمت‌ها نامرتب قرار گرفته باشه، یا قسمتی بعد از چند قسمتِ بعدش
 * اومده باشه، یا در ردیف‌های مجموعهٔ دیگه اشتباهی ثبت شده باشه — دقیق
 * تشخیص می‌ده؟ … که اشتباهی محتوای قسمت‌های قبل‌تر نیاد در تولیداتِ بعدتر.»
 *
 * ── چه چیزی از قبل درست بود ──
 * ردیف‌های پراکندهٔ یک فایل با `File_ID` جمع می‌شوند، هر جای تب که باشند.
 * قطعه‌های داخلِ یک فایل با `Chunk_Number` مرتب می‌شوند، نه با ترتیبِ ردیف.
 * قسمت‌های یک مجموعه با `Episode_Seq` مرتب می‌شوند. تا اینجا سالم.
 *
 * ── و چه چیزی نبود ──
 * **هیچ‌کس نمی‌پرسید ترتیب اصلاً معنا دارد یا نه.** اگر دو قسمت شمارهٔ یکسان
 * بگیرند، یا هیچ‌کدام شماره نگیرند (`Episode_Seq` خالی و نامِ فایل بی‌الگو)،
 * مرتب‌سازی بی‌صدا به **ترتیبِ ردیفِ شیت** برمی‌گردد — یعنی ترتیبِ *پردازش*،
 * نه ترتیبِ *درس*. و مکان‌نمای «تا کجا خوانده شده» روی همان ترتیب جلو می‌رود.
 * نتیجه‌اش دقیقاً همان چیزی است که او می‌ترسد، و هیچ خطایی نمی‌دهد.
 *
 * این سنجه فقط **گزارش** می‌کند و هرگز تولید را متوقف نمی‌کند: پادکستِ
 * نساخته بدتر از پادکستِ بدترتیب است، و تشخیص هم قطعی نیست.
 */
function seriesOrderCheck_(hub, reg, parts) {
  var out = { series: [], bad: 0, notes: 0, checked: 0 };
  try {
    hub = hub || getHub_();
    reg = reg || readSeriesReg_(hub);
    parts = parts || readSeriesParts_(hub);
    for (var i = 0; i < (reg.rows || []).length; i++) {
      var rec = reg.rows[i], key = String(rec.key || '');
      var list = parts.byKey[key] || [];
      if (list.length < 1) continue;
      /* مجموعه‌ای که قطعاً «آموزشی نیست» هرگز تولید نمی‌شود — وارسیِ ترتیبِ
         قسمت‌هایش بی‌معناست و فقط یک هشدارِ همیشگی می‌سازد که کسی نمی‌خواندش
         (نمونهٔ واقعی: «Standard recording»، ۱۴ شبِ پیاپی در صفِ گزارش‌ها).
         منطقش عیناً همان seriesIsCourse_ است، بی‌آنکه فراخوانش کنیم — این
         بخش نباید رو به جلو (به بخشِ ۱۶) وابسته شود. */
      var manIC = String(rec.vals[SC.MANUAL - 1] || '').trim();
      var jIC = String(rec.vals[SC.IS_COURSE - 1] || '').trim();
      var isCourseIC = manIC === SMAN.YES ? true : (manIC === SMAN.NO ? false :
                       (jIC === SJ.YES ? true : (jIC === SJ.NO ? false : null)));
      if (isCourseIC === false) continue;
      out.checked++;
      var st = String(rec.vals[SC.STATUS - 1] || '');
      var live = st !== SST.DONE && st !== SST.SKIPPED;
      var name = String(rec.vals[SC.NAME - 1] || key);

      var seqs = [], byS = Object.create(null), dup = [], unnamed = 0, alien = [];
      var stems = [];
      var maxS = 0, withSeq = 0;
      for (var j = 0; j < list.length; j++) {
        var pn = String(list[j].vals[SP.NAME - 1] || '').trim();
        var sq = Number(list[j].vals[SP.SEQ - 1]) || 0;
        if (!pn || pn.indexOf('بی‌نام') === 0) unnamed++;
        if (sq > 0) { withSeq++; if (sq > maxS) maxS = sq; }
        seqs.push(sq);
        /* صفر یعنی «شماره ندارد»، نه «شمارهٔ تکراری». بی این شرط، مجموعه‌ای
           که هیچ قسمتش شماره نداشت هم «شمارهٔ تکراری ۰» گزارش می‌شد —
           یعنی یک واقعیت، دو بار و یک بارش با نامِ غلط. */
        if (sq > 0) {
          if (byS[sq]) { if (dup.indexOf(sq) === -1) dup.push(sq); } else byS[sq] = 1;
        }
        /* «در ردیف‌های مجموعهٔ دیگر ثبت شده» — سنجه‌اش **خودِ همسایه‌هاست**،
           نه کلیدِ مجموعه.

           نسخهٔ اول ریشهٔ نامِ فایل را با کلیدِ رجیستری می‌سنجید. برای
           مجموعه‌ای که کلیدش از نامِ فایل آمده درست کار می‌کرد — و برای
           مجموعه‌ای که کلیدش از ستونِ `Series_Name` آمده (که خطِ لوله پر
           می‌کند و مرجعِ معتبرتری است) **هر** قسمت را بیگانه اعلام می‌کرد.
           هشداری که برای یک قرارداد نام‌گذاریِ سالم هر شب بلند شود، همان
           هشداری است که خوانده نمی‌شود.

           چیزی که واقعاً پرسیده شده این است: «یک فایل اشتباهی این‌جا ثبت
           شده؟» یعنی فایلی که شبیهِ *برادرهایش* نیست. پس ریشه‌ها جمع
           می‌شوند و اقلیت گزارش می‌شود. */
        if (pn) {
          try {
            var pp = parseSeriesName_(pn);
            var st2 = (pp && pp.multi) ? seriesKeyFromStem_(pp.name) : '';
            stems.push({ name: pn, stem: st2, label: (pp && pp.name) || '' });
          } catch (eP) { stems.push({ name: pn, stem: '', label: '' }); }
        }
      }

      /* اکثریت در برابرِ اقلیت — و فقط وقتی اکثریتی واقعاً هست. با دو قسمت،
         «اقلیت» بی‌معناست. */
      var tally = Object.create(null), best = '', bestN = 0, named = 0;
      for (var t = 0; t < stems.length; t++) {
        if (!stems[t].stem) continue;
        named++;
        tally[stems[t].stem] = (tally[stems[t].stem] || 0) + 1;
        if (tally[stems[t].stem] > bestN) { bestN = tally[stems[t].stem]; best = stems[t].stem; }
      }
      if (named >= 3 && bestN > named / 2) {
        for (var t2 = 0; t2 < stems.length; t2++) {
          if (stems[t2].stem && stems[t2].stem !== best) {
            alien.push({ name: stems[t2].name, stem: stems[t2].label || stems[t2].stem });
          }
        }
      }

      /* «تخت» یعنی بیش از یک قسمت و هیچ شماره‌ای — مرتب‌سازی آن‌وقت به
         ترتیبِ ردیفِ شیت می‌افتد، یعنی ترتیبِ پردازش. */
      var flat = list.length > 1 && withSeq === 0;
      var gaps = [];
      if (withSeq && maxS >= list.length) {
        for (var g = 1; g <= maxS; g++) if (!byS[g]) gaps.push(g);
      }
      if (!dup.length && !flat && !gaps.length && !unnamed && !alien.length) continue;

      var item = { key: key, name: name, n: list.length, live: live,
                   dup: dup, flat: flat, gaps: gaps.slice(0, 8),
                   unnamed: unnamed, alien: alien.slice(0, 4) };
      item.severe = !!(dup.length || flat);
      out.series.push(item);
      if (item.severe) out.bad++; else out.notes++;
    }
    out.series.sort(function (a, b) {
      return (b.severe - a.severe) || (b.live - a.live) || (b.n - a.n);
    });
  } catch (e) {}
  return out;
}

/** یک سطرِ فارسیِ آماده — و یافته، فقط برای مجموعه‌ای که هنوز کار دارد. */
/** صورت‌برداریِ آخرین اسکن، برای سطرِ روزانه — قاعدهٔ ۵٫۹۰. */
function seriesInvStatus_() {
  var out = { n: 0, tabs: 0, read: 0, missed: 0, line: '' };
  try {
    var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
    var inv = JSON.parse(props_().getProperty(PK.SERIES_INV) || '[]');
    if (!(inv instanceof Array) || !inv.length) {
      out.line = 'منبع‌های مجموعه‌ها: هنوز اسکنی ثبت نشده.'; return out;
    }
    for (var i = 0; i < inv.length; i++) {
      out.n++; out.tabs += Number(inv[i].tabs) || 0; out.read += Number(inv[i].read) || 0;
      if (inv[i].skipped) out.missed++;
    }
    /* ══ عددی که نمی‌گوید «کدام‌ها» (۶٫۷۸) ══
     * «۹ تب از ۲۴ خوانده شد» سه ماه در ایمیل بود و هر بار همان شک را
     * می‌ساخت: «نکند تب‌ها را نمی‌شناسد؟» علتِ رد شدنِ *هر* تب از ۶٫۴۸ در
     * `detail` نوشته می‌شد و هیچ‌وقت خوانده نمی‌شد. عددِ بی‌نام نه صاحبِ
     * برنامه را آرام می‌کند نه ناظر را به کار می‌اندازد.
     * پس نامِ تب‌های خوانده‌نشده با علتشان می‌آید — و «خالی» و «خروجیِ
     * ترکیبی» که رد شدنشان درست است، از «نوعش شناخته نشد» که ممکن است
     * اشتباه باشد، جدا شمرده می‌شود. */
    var byWhy = {}, unknown = [];
    for (var d = 0; d < inv.length; d++) {
      var det = (inv[d] && inv[d].detail) || [];
      for (var q = 0; q < det.length; q++) {
        var w = String(det[q].why || '');
        if (!w) continue;                                   // خوانده شد
        byWhy[w] = (byWhy[w] || 0) + 1;
        if (w.indexOf('شناخته نشد') !== -1) {
          unknown.push(String(inv[d].src || '') + ' › ' + String(det[q].tab || ''));
        }
      }
    }
    var whyBits = [];
    for (var k in byWhy) if (Object.prototype.hasOwnProperty.call(byWhy, k)) {
      whyBits.push(k + ' ' + fa(byWhy[k]));
    }
    out.unknown = unknown;
    out.line = 'منبع‌های مجموعه‌ها: ' + fa(out.n) + ' شیت · ' + fa(out.read) +
               ' تب از ' + fa(out.tabs) + ' خوانده شد' +
               (whyBits.length ? ' (بقیه: ' + whyBits.join(' · ') + ')' : '') +
               (unknown.length ? ' ⚠ نوعش شناخته نشد: ' + unknown.slice(0, 4).join('، ') : '') +
               (out.missed ? ' · ⚠ ' + fa(out.missed) + ' شیت اصلاً خوانده نشد' : '') + '.';
    /* و عمداً «مسئله» علامت نمی‌خورد: تبِ ناشناخته از ۶٫۴۳ یافتهٔ خودش را
       دارد (src-tab-unknown) و در صفِ کد می‌نشیند. دو هشدار برای یک چیز،
       همان است که «سکوت یعنی سلامت» را بی‌معنا می‌کند — آزمونِ سلامت هم
       همین را گرفت. این‌جا فقط *نام* اضافه شد، نه یک زنگِ دوم. */
  } catch (e) {}
  return out;
}

/**
 * چیزهایی که اسکنِ آخر «دوره» ندانستشان — با دلیل.
 *
 * این تابع جوابِ سؤالی است که شش بار پرسیده شد و هیچ‌جا جواب نداشت: «فایلش
 * را گذاشتم، چرا در فهرست نیست؟» تا ۶٫۵۰ تنها پاسخ، خواندنِ سیاههٔ داخلی بود
 * — و صاحبِ برنامه شیت باز نمی‌کند (قاعدهٔ ۵٫۹۰). حالا در تخته می‌آید و
 * جست‌وجوی همان تخته پیدایش می‌کند.
 */
function seriesRejected_() {
  var out = { at: '', total: 0, rows: [], line: '' };
  try {
    var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
    var j = JSON.parse(props_().getProperty(PK.SERIES_REJECTED) || 'null');
    if (!j || !(j.rows instanceof Array)) return out;
    out.at = String(j.at || ''); out.total = Number(j.total) || 0; out.rows = j.rows;
    if (!out.total) return out;
    var why = {};
    for (var i = 0; i < out.rows.length; i++) {
      var w = String(out.rows[i].why || '؟').replace(/\s*\(.*$/, '');
      why[w] = (why[w] || 0) + 1;
    }
    var bits = [];
    for (var k in why) if (Object.prototype.hasOwnProperty.call(why, k)) {
      bits.push(k + ' ' + fa(why[k]));
    }
    out.line = 'وارد فهرستِ مجموعه‌ها نشد: ' + fa(out.total) + ' گروه (' +
               bits.join(' · ') + ') — در تختهٔ مجموعه‌ها با نام و دلیلشان دیده می‌شوند.';
  } catch (e) {}
  return out;
}

function seriesOrderStatus_(hub) {
  var out = { line: '', ok: true, bad: 0, notes: 0, worst: '' };
  try {
    var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
    var hb = hub || getHub_(), reg = readSeriesReg_(hb), parts = readSeriesParts_(hb);      // یک خواندن برای سنجش و برای صف
    var r = seriesOrderCheck_(hb, reg, parts);
    out.bad = r.bad; out.notes = r.notes;
    if (!r.checked) { out.line = 'ترتیبِ قسمت‌ها: هنوز مجموعه‌ای با قسمت ثبت نشده.'; return out; }
    if (!r.series.length) {
      out.nearKeys = [];
      out.line = 'ترتیبِ قسمت‌ها: ' + fa(r.checked) + ' مجموعه وارسی شد، همه مرتب.';
      return out;
    }
    var bits = [];
    for (var i = 0; i < r.series.length && i < 3; i++) {
      var x = r.series[i], w = [];
      if (x.dup.length) w.push('شمارهٔ تکراری ' + x.dup.map(fa).join('،'));
      if (x.flat) w.push('هیچ قسمتی شماره ندارد');
      if (x.gaps.length) w.push('جای خالی ' + x.gaps.map(fa).join('،'));
      if (x.unnamed) w.push(fa(x.unnamed) + ' قسمتِ بی‌نام');
      if (x.alien.length) w.push(fa(x.alien.length) + ' قسمت با نامِ مجموعهٔ دیگر');
      bits.push('«' + x.name + '»: ' + w.join(' · '));
    }
    out.worst = bits[0] || '';
    /* ══ ۱۷.۰ (chronic-db45a020): ایرادِ سلامت فقط برای مجموعه‌ای که هنوز تولید می‌شود ══
       این سطر از ۱۲ اکتبر هر روز «ایراد» بود و مزمن شد: «1 خلاق…»، «1» و یک شناسهٔ هگز — مجموعه‌هایی که یا تمام شده‌اند یا
       از فهرست بیرون رفته‌اند. یافتهٔ پایین از روزِ اول فقط برای `live` ساخته می‌شد («ترتیبِ غلط در مجموعه‌ای که تمام شده
       دیگر چیزی را خراب نمی‌کند»)، ولی `ok` همهٔ مشکوک‌ها را می‌شمرد — دو قاعده برای یک چیز. حالا هر دو یکی‌اند. و وقتی
       مجموعهٔ زنده‌ای مشکوک است، درمانش (Episode_Seq یا نامِ فایل در خطِ لوله) فقط از صاحبِ برنامه برمی‌آید — موتور ترتیب
       را حدس نمی‌زند و شیتِ منبع را نمی‌نویسد — پس سطر «⟨شما⟩» می‌گیرد (همان پیشوندِ `HY_` در بخشِ ۸؛ این‌جا لفظی، چون
       بخشِ ۱۳ نباید رو به جلو وابسته شود). */
    /* ۲۴.۳: «زنده» کافی نیست. تنها مشکوکِ زندهٔ دسامبر کارگاهی است که شمارهٔ دستی ندارد، یعنی از ۱۱.۷ موتور اصلاً نمی‌سازدش:
       هر روز سطرِ «⟨شما⟩»، خودآزمونِ سرخ و یافتهٔ «جدی» برای درسی که نوبتی ندارد. حالا فاصله از همان صفی می‌آید که درس را
       می‌سازد (`seriesQueuePlan_`) و ایراد وقتی است که تا `SERIES_ORDER_NEAR` قسمتِ دیگر نوبتش می‌شود. صف خوانده نشد ⇒ مثلِ پیش، ایراد. */
    var live = r.series.filter(function (x) { return x.severe && x.live; });
    if (live.length) {
      var from = null;
      try { from = Object.create(null); seriesQueuePlan_(hb, reg, parts).rows.forEach(function (q) { from[q.key] = q.fromDay; }); } catch (eQ) { from = null; }
      live.forEach(function (x) {
        x.wait = from ? (from[x.key] || 0) : 1;                // صفر ⇒ در صف نیست (شمارهٔ دستی ندارد): بی تصمیمِ صاحبِ برنامه ساخته نمی‌شود
        x.near = x.wait > 0 && x.wait <= Math.max(1, Number(CFG.SERIES_ORDER_NEAR) || 12);
      });
    }
    var liveBad = live.filter(function (x) { return x.near; }), far = live.filter(function (x) { return !x.near; });
    out.liveBad = liveBad.length;
    out.nearKeys = liveBad.map(function (x) { return x.key; });       // شاهدِ `seriesAskGone_`: پرسشی که این‌جا نیست پس گرفته می‌شود
    out.farBad = far.length;
    out.line = (liveBad.length ? '⟨شما⟩ ' : '') + 'ترتیبِ قسمت‌ها: ' + fa(r.checked) + ' مجموعه وارسی شد، ' +
               (r.bad ? fa(r.bad) + ' مشکوک' + (liveBad.length ? ' (' + fa(liveBad.length) + ' هنوز در نوبتِ تولید)'
                          : far.length ? ' (نوبتِ «' + far[0].name + '» ' + (far[0].wait ? 'پس از ~' + fa(far[0].wait - 1) + ' قسمتِ دیگر است' : 'با شمارهٔ دستیِ شما می‌رسد') +
                                         '؛ پیش از آن یادآوری می‌شود)'
                          : ' (هیچ‌کدام در نوبتِ تولید نیست)') : 'بی مشکلِ جدی') +
               (r.notes ? ' و ' + fa(r.notes) + ' با یادداشت' : '') + ' — ' +
               bits.join(' | ') +
               (r.series.length > 3 ? ' …' : '') + '.';
    if (liveBad.length) out.ok = false;

    /* یافته فقط برای مجموعه‌ای که **هنوز کار دارد**: ترتیبِ غلط در مجموعه‌ای
       که تمام شده، دیگر چیزی را خراب نمی‌کند و هشدارش فقط نویز است. */
    for (var k = 0; k < r.series.length; k++) {
      var y = r.series[k];
      if (!y.near || !hub) continue;
      try {
        logSelfFinding_(hub, {
          priority: 'جدی', category: 'ترتیبِ قسمت‌ها', key: 'series-order-' + y.key,
          title: 'ترتیبِ قسمت‌های «' + y.name + '» قابلِ اعتماد نیست',
          detail: (y.flat ? 'هیچ‌کدام از ' + y.n + ' قسمت شمارهٔ قسمت ندارند، پس ' +
                            'ترتیبشان از ردیفِ شیت می‌آید — یعنی ترتیبِ پردازش، ' +
                            'نه ترتیبِ درس. '
                          : '') +
                  (y.dup.length ? 'شمارهٔ ' + y.dup.join('، ') + ' بیش از یک بار ' +
                                  'به کار رفته. ' : '') +
                  (y.alien.length ? y.alien.length + ' قسمت نامی دارد که به مجموعهٔ ' +
                                    'دیگری اشاره می‌کند (' + y.alien[0].stem + '). ' : '') +
                  'این مجموعه هنوز در نوبتِ تولید است، پس ترتیبِ غلط یعنی ' +
                  'محتوای یک درس در قسمتِ درسِ دیگر.',
          instruction: 'ستونِ Episode_Seq همان تب را ببین: خالی یا تکراری است؟ ' +
                       'اگر خطِ لوله آن را پر نمی‌کند، نامِ فایل‌ها باید الگوی ' +
                       'شماره‌دار داشته باشد. موتور خودش ترتیب را حدس نمی‌زند.',
          owner: 'کاربر', episode: 0
        });
      } catch (eF) {}
      break;                                   // یک یافته در هر دور، نه سیل
    }
  } catch (e) {}
  return out;
}

function readSeriesParts_(hub) {
  var sh = ensureTab_(hub, CFG.SERIES_PART_TAB, SPART_HEADERS);
  var out = { sheet: sh, byFile: Object.create(null), byKey: Object.create(null), rows: [] };
  if (sh.getLastRow() < 2) return out;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, SPART_HEADERS.length).getValues();
  for (var i = 0; i < v.length; i++) {
    var fid = String(v[i][SP.FILE - 1] || '').trim();
    if (!fid) continue;
    var rec = { row: i + 2, vals: v[i], fileId: fid, key: String(v[i][SP.KEY - 1] || '').trim() };
    out.rows.push(rec);
    out.byFile[fid] = rec;
    (out.byKey[rec.key] = out.byKey[rec.key] || []).push(rec);
  }
  for (var k in out.byKey) {
    if (!Object.prototype.hasOwnProperty.call(out.byKey, k)) continue;
    out.byKey[k].sort(function (a, b) {
      return (Number(a.vals[SP.SEQ - 1]) || 0) - (Number(b.vals[SP.SEQ - 1]) || 0) ||
             a.row - b.row;
    });
  }
  return out;
}

/** فشرده‌کردنِ فهرست ردیف‌ها: «12-45,58,60-63» به‌جای هفتاد عدد. */
function packRows_(nums) {
  if (!nums || !nums.length) return '';
  var a = nums.slice().sort(function (x, y) { return x - y; })
                .filter(function (v, i, arr) { return i === 0 || v !== arr[i - 1]; });
  var out = [], s = a[0], p = a[0];
  for (var i = 1; i <= a.length; i++) {
    if (i < a.length && a[i] === p + 1) { p = a[i]; continue; }
    out.push(s === p ? String(s) : (s + '-' + p));
    if (i < a.length) { s = a[i]; p = a[i]; }
  }
  return out.join(',');
}

function unpackRows_(s) {
  var out = [];
  var parts = String(s || '').split(',');
  for (var i = 0; i < parts.length; i++) {
    var t = parts[i].trim();
    if (!t) continue;
    var m = t.match(/^(\d+)-(\d+)$/);
    if (m) {
      var a = parseInt(m[1], 10), b = parseInt(m[2], 10);
      for (var j = a; j <= b && j - a < 200000; j++) out.push(j);
    } else if (/^\d+$/.test(t)) out.push(parseInt(t, 10));
  }
  return out;
}

/**
 * اسکنِ کاملِ شیت‌های آموزشی و ساخت/به‌روزرسانی رجیستری.
 * این تابع فقط می‌خوانَد و فقط در CONTENT-HUB می‌نویسد.
 */
function scanSeries(force) {
  var hub = getHub_();
  var lastAt = props_().getProperty(PK.SERIES_SCAN_AT) || '';
  if (!force && lastAt) {
    var ageH = (new Date().getTime() - parseWhen_(lastAt)) / 3600000;
    if (isFinite(ageH) && ageH < CFG.SERIES_RESCAN_HOURS) return { skipped: true, at: lastAt };
  }
  // اگر اسکنِ قبلی به‌خاطر بسته‌بودنِ همهٔ منبع‌ها ناکام ماند، مُهر زمان ثبت
  // نمی‌شود (تا کور نمانیم) — ولی نباید هر بار باز کردنِ پنجره یک تلاشِ کاملِ
  // تازه بسازد. یک مهلتِ کوتاه می‌گذاریم.
  if (!force) {
    var failAt = props_().getProperty(PK.SERIES_FAIL_AT) || '';
    if (failAt) {
      var ageM = (new Date().getTime() - parseWhen_(failAt)) / 60000;
      if (isFinite(ageM) && ageM < 20) return { skipped: true, at: lastAt, backoff: true };
    }
  }

  var reg = readSeriesReg_(hub), parts = readSeriesParts_(hub);
  var found = Object.create(null);   // key → { name, kind, src, tab, parts: {fileId: fileRec} }
  var scanned = 0, tabsRead = 0, srcFail = 0, srcTried = 0, unknownTabs = [], inv = [];

  for (var s = 0; s < CFG.SOURCES.length; s++) {
    var src = CFG.SOURCES[s];
    /* فهرستِ خالی یعنی «همهٔ منبع‌ها» (۶٫۴۷). فهرستِ صریح هنوز کار می‌کند،
       ولی هر شیتی که کنار گذاشته شود **نوشته** می‌شود — دو شیتِ کامل که
       بی‌صدا نادیده گرفته می‌شدند، همین‌جا شروع شد. */
    var allow = (CFG.SERIES_SOURCES || []);
    if (allow.length && allow.indexOf(src.key) === -1) {
      inv.push({ src: src.title, tabs: 0, read: 0, skipped: true,
                 why: 'در فهرستِ SERIES_SOURCES نیست' });
      continue;
    }
    var ss;
    srcTried++;
    try { ss = SpreadsheetApp.openById(src.id); }
    catch (e) {
      srcFail++;
      inv.push({ src: src.title, tabs: 0, read: 0, why: 'باز نشد: ' + e.message });
      logLine_('مجموعه‌ها: شیت «' + src.title + '» باز نشد: ' + e.message);
      continue;
    }
    var tabs = ss.getSheets();
    var invOne = { src: src.title, tabs: tabs.length, read: 0, why: '', detail: [] };
    inv.push(invOne);
    for (var t = 0; t < tabs.length; t++) {
      var sh = tabs[t], tabName = sh.getName();
      /* ══ چرا «۲ تب از ۱۰» (۶٫۴۸) ══
       * صاحبِ برنامه این عدد را دید و نتیجه گرفت تب‌ها شناسایی نشده‌اند — و
       * حق داشت که شک کند، چون عدد بی‌علت بود. واقعیت: از ده تب، شش‌تا
       * خروجیِ ترکیبی‌اند (`Source_Files`) و **باید** رد شوند، و بعضی تب‌های
       * محتوایی هم خالی‌اند. هر سه حالت درست‌اند؛ چیزی که غلط بود، نگفتنشان
       * بود. حالا نامِ هر تب با شمارِ ردیف و علتِ رد شدنش نوشته می‌شود. */
      if (sh.getLastRow() < 2 || sh.getLastColumn() < 2) {
        invOne.detail.push({ tab: tabName, rows: Math.max(0, sh.getLastRow() - 1),
                             why: 'خالی است' });
        continue;
      }
      var kind, files, headers;
      try {
        headers = sh.getRange(1, 1, 1, Math.min(sh.getLastColumn(), 80)).getValues()[0];
        kind = srcDetect_(headers);
        if (!kind || !kind.kind) {
          var whyTab = 'نوعش شناخته نشد';
          try {
            if (srcHas_(hdrSet_(headers), 'Source_Files')) whyTab = 'خروجیِ ترکیبی (رد می‌شود)';
          } catch (eW) {}
          invOne.detail.push({ tab: tabName, rows: sh.getLastRow() - 1, why: whyTab });
          /* ══ تبی که بی‌صدا ناپدید می‌شد (۶٫۴۳) ══
           * گزارشِ صاحبِ برنامه: «در یکی از شیت‌های منبع یک سند یا کتاب را
           * محتوایش را استخراج کردم و اصلاً سینک نکرده و پیدا نکرده!!»
           *
           * `srcDetect_` امضاهای مشخصی می‌شناسد (`Document_Info`،
           * `Full_Text_Extraction`، `Visual_Analysis`، …). تبی که ستونِ
           * `File_ID` دارد — یعنی آشکارا فایل در آن ثبت شده — ولی هیچ‌کدام
           * از آن امضاها را ندارد، تا امروز با یک `continue` رد می‌شد:
           * **بی هیچ سطری در سیاهه، بی هیچ عددی، بی هیچ نشانی.** از بیرون
           * از «تبِ جانبی» فرقی نداشت.
           *
           * تبِ واقعاً جانبی هم هست (خروجیِ ترکیبی، بی `File_ID`) و آن باید
           * ساکت رد شود. مرز همین است: `File_ID` دارد یا نه. */
          /* شیتِ legacy امضای دیگری دارد و این **از پیش دانسته** است، نه
             اشتباه: گزارش‌کردنش یعنی هشدار برای چیزی که طراحی‌اش همین است —
             و هشداری که برای هیچ بلند شود، همان است که آدم یاد می‌گیرد
             نبیند. فقط تبِ ناشناخته در منبعِ `auto` واقعاً خبر است. */
          try {
            if (String(src.schema || '').indexOf('legacy') !== 0 &&
                (srcHas_(hdrSet_(headers), 'File_ID') || srcHas_(hdrSet_(headers), 'File ID'))) {
              unknownTabs.push(src.title + ' › ' + tabName);
            }
          } catch (eU) {}
          continue;
        }
        files = scanTabFiles_(sh, tabName, headers);
      } catch (eT) {
        logLine_('مجموعه‌ها: تب «' + tabName + '» خوانده نشد: ' + eT.message); continue;
      }
      tabsRead++; invOne.read++;
      invOne.detail.push({ tab: tabName, rows: sh.getLastRow() - 1,
                           why: '', kind: kind.kind });
      for (var fid in files) {
        if (!Object.prototype.hasOwnProperty.call(files, fid)) continue;
        var f = files[fid];
        scanned++;

        var nm, seq;
        if (seriesColNameOk_(f.seriesName)) {     // خودِ شیت گفته این کدام دوره است
          nm = seriesStem_(f.seriesName);
          seq = isFinite(f.episodeSeq) && f.episodeSeq > 0 ? f.episodeSeq
                                                           : parseSeriesName_(f.name).seq;
        } else if (f.seriesId && seriesColNameOk_(f.seriesId)) {
          nm = seriesStem_(f.seriesId);
          seq = isFinite(f.episodeSeq) && f.episodeSeq > 0 ? f.episodeSeq : 1;
        } else {
          var p = parseSeriesName_(f.name, fid);
          nm = p.name; seq = p.seq;
        }
        var key = seriesKeyFromStem_(nm);
        if (!key) continue;

        var g = found[key];
        if (!g) g = found[key] = { key: key, name: nm, kind: kind.kind, src: src.title,
                                   hint: src.hint || '', tab: tabName, files: {},
                                   qualifies: false };
        // یک مجموعه ممکن است در دو تب باشد (ویدیو و صدا)؛ تبِ اول ثبت می‌شود
        // و بقیه در همان کلید جمع می‌شوند.
        if (g.tab !== tabName) g.tab = g.tab + ' + ' + tabName;
        f.seq = seq;
        f.srcKey = src.key; f.srcTitle = src.title;
        g.files[fid] = f;
        // «آیا این یک مجموعهٔ آموزشی است؟» با بلندترین فایلش سنجیده می‌شود، نه
        // با تک‌تکشان. پیش‌تر صافیِ کوتاهی روی هر فایل جداگانه اعمال می‌شد و
        // درسِ کوتاهِ وسطِ یک دوره — مثلاً جمع‌بندیِ سه‌قطعه‌ای — برای همیشه از
        // دوره بیرون می‌افتاد و هیچ‌وقت پادکست نمی‌شد.
        // «آیا دوره است؟» یک بار و برای کلِ گروه، پس از جمع‌شدنِ همهٔ فایل‌ها
        // سنجیده می‌شود (پایین‌تر در writeSeriesRegistry_) — این‌جا فقط
        // نشانهٔ «دست‌کم یک فایلِ بلند دارد» را نگه می‌داریم.
        if (f.chunks.length >= CFG.SERIES_MIN_CHUNKS) g.qualifies = true;
      }
    }
  }

  var res = writeSeriesRegistry_(hub, reg, parts, found);
  // اگر هیچ منبعی باز نشد، این اسکن «انجام‌شده» حساب نمی‌شود. وگرنه یک قطعیِ
  // گذرای درایو، دوازده ساعت کورمان می‌کرد و دورهٔ تازه دیده نمی‌شد.
  if (srcTried && srcFail >= srcTried) {
    logLine_('مجموعه‌ها: هیچ شیت منبعی باز نشد؛ این اسکن ثبت نشد تا اجرای بعد دوباره تلاش کند.');
    props_().setProperty(PK.SERIES_FAIL_AT, nowStr_());
    res.sourcesFailed = srcFail;
    return res;
  }
  if (srcFail) res.sourcesFailed = srcFail;
  /* و اگر تبی فایل داشت ولی نوعش شناخته نشد، این یافته است نه سکوت. مالکش
     «کد» است: یا امضای تازه‌ای باید به `srcDetect_` اضافه شود، یا ستونی در
     آن تب کم است — و هیچ‌کدام را نمی‌شود فهمید وقتی هیچ‌جا نوشته نمی‌شود. */
  res.unknownTabs = unknownTabs;
  /* ══ صورت‌برداریِ صریح: چند شیت، چند تب، چندتا خوانده شد (۶٫۴۷) ══
     «تعدادِ شیت‌های منبع و تب‌ها رو باید اول دقیق چک کنه.» تا امروز هیچ
     عددی از این جنس هیچ‌جا نبود، پس نبودنِ دو شیتِ کامل هم دیده نمی‌شد. */
  res.inventory = inv;
  res.sourcesSeen = inv.length;
  /* شیتی که اصلاً نگاه نشده، یافته است نه یادداشت: دو شیتِ کامل ماه‌ها
     نامرئی بودند و هیچ‌جا گفته نمی‌شد. */
  /* فقط شیتی که **از روی پیکربندی** کنار گذاشته شده، نه شیتی که باز نشد:
     نشدنِ باز شدن یک خطای گذراست و مسیرِ گزارشِ خودش را دارد (`srcFail`).
     یافته‌ای که برای یک قطعیِ شبکه فیر کند، همان هشداری است که آدم یاد
     می‌گیرد نبیند. */
  var missed = inv.filter(function (x) { return !!x.skipped; });
  if (missed.length) {
    try {
      logSelfFinding_(hub, {
        priority: 'جدی', category: 'منابع', key: 'src-sheet-skipped',
        title: 'شیتِ منبعی برای مجموعه‌ها اصلاً خوانده نشد',
        detail: missed.map(function (x) { return x.src + ' — ' + x.why; }).join(' | '),
        instruction: 'اگر عمدی است، در CFG.SERIES_SOURCES بماند؛ اگر نه، آن ' +
                     'فهرست را خالی کن تا همهٔ منبع‌ها اسکن شوند (بخشِ ۱۳).',
        owner: 'کد'
      });
    } catch (eMs) {}
  }
  props_().setProperty(PK.SERIES_INV, JSON.stringify(inv.slice(0, 12)));
  logLine_('مجموعه‌ها — صورت‌برداریِ منبع‌ها: ' + inv.map(function (x) {
    return x.src + ' (' + (x.why ? x.why : x.read + ' از ' + x.tabs + ' تب') + ')';
  }).join(' · '));
  if (unknownTabs.length) {
    logLine_('مجموعه‌ها: ' + unknownTabs.length + ' تب فایل دارد ولی نوعش شناخته نشد — ' +
             unknownTabs.slice(0, 4).join('، ') + '.');
    try {
      logSelfFinding_(hub, {
        priority: 'جدی', category: 'منابع', key: 'src-tab-unknown',
        title: 'تبی در شیتِ منبع فایل دارد ولی خوانده نمی‌شود',
        detail: unknownTabs.slice(0, 6).join(' | ') +
                ' — ستونِ File_ID دارند ولی هیچ‌کدام از امضاهای srcDetect_ ' +
                '(Document_Info، Full_Text_Extraction، Visual_Analysis، ' +
                'Speaker_Diarization، Image_Basic_Info) در سرستون‌هایشان نیست.',
        instruction: 'سرستون‌های آن تب را ببین و امضایش را به srcDetect_ ' +
                     '(بخشِ ۱۰) اضافه کن، یا اگر تبِ جانبی است ستونِ ' +
                     'Source_Files را در آن بگذار تا عمداً رد شود.',
        owner: 'کد'
      });
    } catch (eUf) {}
  }
  props_().deleteProperty(PK.SERIES_FAIL_AT);
  props_().setProperty(PK.SERIES_SCAN_AT, nowStr_());
  // مجموعهٔ تازه باید همان لحظه در جایگاهِ درستِ خودش بنشیند. داوریِ محتوایی‌اش
  // بودجه می‌خواهد و در تولید انجام می‌شود؛ ولی مرتب‌سازیِ درونِ دسته ارزان است.
  if (res.added || res.reopened) { try { rankWithinCategories_(hub, readSeriesReg_(hub)); } catch (eRk) {} }
  logLine_('مجموعه‌های آموزشی: ' + tabsRead + ' تب خوانده شد، ' + scanned + ' فایلِ آموزشی، ' +
           res.series + ' مجموعه (' + res.added + ' تازه، ' + res.reopened + ' بازگشایی' +
           ((res.seqFixed || res.moved)
              ? '، ' + (res.seqFixed || 0) + ' شمارهٔ اصلاح‌شده، ' +
                (res.moved || 0) + ' قسمتِ جابه‌جا' : '') + ').');
  return res;
}

/** نوشتنِ نتیجهٔ اسکن در دو تب رجیستری، بی آنکه جای ایستادنِ تولید گم شود. */
function writeSeriesRegistry_(hub, reg, parts, found) {
  var now = nowStr_();
  var addedSeries = [], addedParts = [], reopened = 0, nSeries = 0;
  var seqFixed = 0, nameFixed = 0, moved = 0, seqEx = [], movedEx = [];
  var rejected = [], retired = 0;

  for (var key in found) {
    if (!Object.prototype.hasOwnProperty.call(found, key)) continue;
    var g = found[key];
    // کلیدی که هیچ فایلِ بلندی ندارد، مجموعهٔ آموزشی نیست: کلیپ کوتاه و عکسِ
    // تکی این‌جا جایی ندارند (آن‌ها کارِ برنامهٔ «از همه جا از همه رنگ»‌اند).
    if (!g.qualifies) continue;
    // صافیِ ساختاری: نامِ ماشینی و فایلِ تکِ کوتاه هرگز «دوره» نیستند.
    var qq = seriesQualifies_(g);
    if (!qq.ok) {
      /* ══ چیزی که رد می‌شود، باید جایی دیده شود (۶٫۵۰) ══
       * تا امروز گروهِ ردشده فقط یک خط در سیاههٔ داخلی می‌شد (آن هم چهار
       * نمونه) و **هیچ ردیفی در هیچ جدولی** نمی‌ساخت. یعنی کتابی که صافی
       * اشتباه ردش کرده بود، نه در فهرستِ زنده بود نه در «آموزشی تشخیص داده
       * نشد» — و صاحبِ برنامه شش بار پرسید «چرا پیدا نمی‌شود؟» و هیچ‌جا
       * نمی‌شد جواب را دید. اصلاحِ خودِ صافی کافی نیست: صافیِ بعدی هم روزی
       * اشتباه می‌کند. پس نامِ ردشده و **دلیلش** ثبت می‌شود و در تخته می‌آید.
       * رجیستری جایش نیست — کلیپ‌های کوتاهِ دو شیتِ بزرگ صدها ردیف می‌شوند
       * و انتخابِ تولید را شلوغ می‌کنند. */
      var rjFile = '';
      try {
        var rjIds = Object.keys(g.files);
        if (rjIds.length) rjFile = String(g.files[rjIds[0]].name || '');
      } catch (eRf) {}
      rejected.push({ name: g.name, why: qq.why, src: g.src, tab: g.tab, file: rjFile });
      continue;
    }
    nSeries++;
    var fileIds = Object.keys(g.files);
    var nChunks = 0;
    for (var i = 0; i < fileIds.length; i++) nChunks += g.files[fileIds[i]].chunks.length;

    var prev = reg.byKey[key];
    if (!prev) {
      // طولِ ردیف باید همیشه با شمارِ سرستون‌ها بخورد؛ ستون‌های تازه (داوریِ
      // محتوایی) خالی می‌مانند تا داوری پرشان کند.
      var fresh = [key, g.name, g.src, g.tab, g.kind, fileIds.length, nChunks,
                   '', '', '', SST.NEW, 0, 0, '', '', now, now, '', '', '', '',
                   seriesCatGuess_(g.name, g.kind, g.hint)];
      while (fresh.length < SERIES_HEADERS.length) fresh.push('');
      addedSeries.push(fresh);
    } else {
      var v = prev.vals;
      var oldParts = Number(v[SC.PARTS - 1]) || 0;
      var oldChunks = Number(v[SC.CHUNKS - 1]) || 0;
      var wasDone = String(v[SC.STATUS - 1]) === SST.DONE;
      v[SC.NAME - 1] = g.name; v[SC.SRC - 1] = g.src; v[SC.TAB - 1] = g.tab;
      v[SC.KIND - 1] = g.kind;
      v[SC.PARTS - 1] = fileIds.length; v[SC.CHUNKS - 1] = nChunks;
      v[SC.UPDATED - 1] = now;
      if (!String(v[SC.CAT - 1] || '').trim()) v[SC.CAT - 1] = seriesCatGuess_(g.name, g.kind, g.hint);
      // مجموعه‌ای که تمام شده بود و قسمت تازه گرفته، دوباره در نوبت می‌آید —
      // ولی به‌عنوان «ادامهٔ همان سری»، نه یک مجموعهٔ نو.
      // بازگشایی هم برای «قسمتِ تازه» و هم برای «قطعهٔ تازه در قسمتِ موجود».
      // حالت دوم عادی است: خطِ لوله هنوز مشغولِ تکه‌کردنِ یک ویدیوی بلند است و
      // اسکنِ ما زودتر رسیده. بی این شرط، آن قطعه‌ها برای همیشه یتیم می‌ماندند.
      // مجموعه‌ای که صافیِ ساختاری کنارش گذاشته بود و حالا واجدِ شرط شده،
      // باید برگردد: ویدیوی بلندی که قطعه‌هایش دیرتر رسیده، یا دوره‌ای که
      // قسمتِ دومش بعداً آمده. نشانهٔ «از فهرست بیرون رفت» یکتاست، پس
      // ردیف‌هایی که خودتان یا اسکن به دلیلِ دیگری نادیده گرفته‌اید دست نمی‌خورند.
      if (String(v[SC.STATUS - 1]) === SST.SKIPPED &&
          String(v[SC.NOTE - 1] || '').indexOf('از فهرست بیرون رفت') === 0) {
        var againQ = seriesQualifies_(g);
        if (againQ.ok) {
          v[SC.STATUS - 1] = SST.NEW;
          v[SC.NOTE - 1] = 'به فهرست برگشت (' + now + ')';
          v[SC.JUDGED - 1] = '';                 // دوباره داوری شود
          reopened++;
        }
      }
      if (wasDone && (fileIds.length > oldParts || nChunks > oldChunks)) {
        v[SC.STATUS - 1] = SST.REOPENED;
        v[SC.NOTE - 1] = (fileIds.length > oldParts
            ? 'قسمت تازه اضافه شد: ' + oldParts + ' ← ' + fileIds.length
            : 'قطعهٔ تازه اضافه شد: ' + oldChunks + ' ← ' + nChunks) + ' (' + now + ')';
        reopened++;
      }
      try { reg.sheet.getRange(prev.row, 1, 1, SERIES_HEADERS.length).setValues([v]); }
      catch (eW) {}
    }

    for (var q = 0; q < fileIds.length; q++) {
      var f = g.files[fileIds[q]];
      var rows = f.chunks.map(function (c) { return c.row; });
      var pv = parts.byFile[f.fileId];
      var packed = packRows_(rows);
      if (!pv) {
        addedParts.push([key, f.fileId, f.name, f.seq, f.srcTitle, f.tab,
                         f.chunks.length, packed, f.link || driveLink_(f.fileId), 0, '', now]);
      } else {
        var w = pv.vals;
        // کلید هم باید به‌روز شود. اگر خطِ لوله بعداً ستون Series_Name را پر
        // کند، کلیدِ مجموعه عوض می‌شود؛ بی این خط، ردیف‌های قسمت زیر کلیدِ
        // قدیمی جا می‌ماندند و ردیفِ تازهٔ رجیستری یک شبحِ بی‌قسمت می‌شد که
        // انتخاب‌کننده اول سراغش می‌رفت.
        // نامِ تب و منبع هم باید در شرطِ تغییر باشند. اگر تبی در شیت منبع
        // تغییرِ نام بدهد، ردیفِ قسمت به تبِ مرده اشاره می‌کرد و اسکنِ دوباره
        // هم درستش نمی‌کرد — یعنی آن مجموعه برای همیشه غیرقابل‌خواندن می‌شد.
        /* ══ شماره و نام هم باید در شرط باشند (۶٫۳۴) ══
         * `Episode_Seq` را خطِ لوله *بعداً* پر می‌کند — همین فایل دو جای
         * دیگر همین را می‌گوید. ولی شرطِ «تغییر کرد» فقط قطعه و ردیف و کلید
         * و تب را می‌سنجید، پس شماره‌ای که بعداً پر یا اصلاح می‌شد **هیچ‌وقت**
         * به ردیفِ قسمت نمی‌رسید و ترتیب برای همیشه غلط می‌ماند. و ترتیبِ
         * غلط دقیقاً همان چیزی است که صاحبِ برنامه از آن می‌ترسید: محتوای
         * قسمتِ قبل، در تولیدِ قسمتِ بعد. */
        var changed = Number(w[SP.CHUNKS - 1]) !== f.chunks.length ||
                      String(w[SP.ROWS - 1]) !== packed ||
                      String(w[SP.KEY - 1]) !== key ||
                      String(w[SP.TAB - 1]) !== f.tab ||
                      String(w[SP.SRC - 1]) !== f.srcTitle ||
                      (Number(w[SP.SEQ - 1]) || 0) !== (Number(f.seq) || 0) ||
                      String(w[SP.NAME - 1] || '') !== String(f.name || '');
        if (changed) {
          /* ══ اصلاحِ بی‌صدا، اصلاح نیست (۶٫۳۴) ══
           * وقتی یک قسمت شماره‌اش عوض می‌شود یا از مجموعه‌ای به مجموعهٔ دیگر
           * می‌رود، ترتیبِ تولید عوض شده — و صاحبِ برنامه باید بداند، چون
           * ممکن است قسمتی که فکر می‌کرد ساخته شده، حالا جای دیگری باشد.
           * اسکن تا اینجا فقط «چند تازه، چند بازگشایی» می‌گفت. */
          var oldKey = String(w[SP.KEY - 1] || '');
          if (oldKey && oldKey !== key) {
            moved++;
            if (movedEx.length < 4) {
              movedEx.push(String(w[SP.NAME - 1] || f.fileId) + ': «' + oldKey +
                           '» ← «' + key + '»');
            }
          }
          if ((Number(w[SP.SEQ - 1]) || 0) !== (Number(f.seq) || 0)) {
            seqFixed++;
            if (seqEx.length < 4) {
              seqEx.push(String(f.name || f.fileId) + ': ' +
                         (Number(w[SP.SEQ - 1]) || 0) + ' ← ' + (Number(f.seq) || 0));
            }
          }
          if (String(w[SP.NAME - 1] || '') !== String(f.name || '')) nameFixed++;
          w[SP.KEY - 1] = key;
          w[SP.NAME - 1] = f.name; w[SP.SEQ - 1] = f.seq; w[SP.TAB - 1] = f.tab;
          w[SP.SRC - 1] = f.srcTitle;
          w[SP.CHUNKS - 1] = f.chunks.length; w[SP.ROWS - 1] = packed;
          w[SP.UPDATED - 1] = now;
          try { parts.sheet.getRange(pv.row, 1, 1, SPART_HEADERS.length).setValues([w]); }
          catch (eP) {}
        }
      }
    }
  }

  // ردیف‌های رجیستری که هیچ قسمتی زیرشان نمانده «شبح»اند: کلیدشان عوض شده و
  // قسمت‌هایشان زیر کلیدِ تازه رفته. کنار گذاشته می‌شوند تا نه در انتخاب بیایند
  // و نه در تخته دو بار دیده شوند.
  try {
    var freshParts = readSeriesParts_(hub);
    for (var gr = 0; gr < reg.rows.length; gr++) {
      var gv = reg.rows[gr].vals;
      var gk = reg.rows[gr].key;
      if (found[gk]) continue;                                  // هنوز در اسکن دیده می‌شود
      if ((freshParts.byKey[gk] || []).length) continue;         // قسمت دارد
      if (String(gv[SC.STATUS - 1]) === SST.SKIPPED) continue;
      gv[SC.STATUS - 1] = SST.SKIPPED;
      gv[SC.NOTE - 1] = 'قسمتی زیر این کلید نماند (کلید عوض شده) — ' + now;
      gv[SC.UPDATED - 1] = now;
      try { reg.sheet.getRange(reg.rows[gr].row, 1, 1, SERIES_HEADERS.length).setValues([gv]); }
      catch (eGh) {}
    }
  } catch (eG2) {}

  if (addedSeries.length) appendBlock_(reg.sheet, addedSeries, SERIES_HEADERS.length);
  if (addedParts.length) appendBlock_(parts.sheet, addedParts, SPART_HEADERS.length);

  // ── پاک‌سازیِ فهرستِ موجود ──
  // ردیف‌هایی که با معیارِ تازه دیگر «دوره» نیستند (نامِ ماشینی، فایلِ تکِ کوتاه)
  // از فهرست بیرون می‌روند: «نادیده گرفته شد» علامت می‌خورند، پس نه در تخته
  // دیده می‌شوند و نه نوبتِ تولید می‌گیرند — ولی ردیفشان برای شفافیت می‌ماند.
  // ردیفی که قبلاً از آن قسمتی ساخته شده، هرگز کنار گذاشته نمی‌شود.
  try {
    var pinNow = null;
    try { pinNow = seriesPin_(); } catch (ePn) {}
    var pinKeyNow = (pinNow && pinNow.kind === 'series') ? String(pinNow.value) : '';
    var regNow = readSeriesReg_(hub);
    for (var rr = 0; rr < regNow.rows.length; rr++) {
      var rv = regNow.rows[rr].vals;
      var stNow = String(rv[SC.STATUS - 1] || '');
      if (stNow === SST.SKIPPED) continue;
      if (String(rv[SC.EPISODES - 1] || '').trim()) continue;      // قسمت ساخته شده
      if (String(rv[SC.MANUAL - 1] || '').trim()) continue;        // نظرِ خودتان ثبت شده
      // شماره/دستهٔ دستی یعنی «این را می‌خواهم» — صافیِ ساختاری حق ندارد
      // چیزی را که خودتان چیده‌اید، به‌خاطرِ کوتاه‌بودن یا نامِ ماشینی بیرون
      // بیندازد. بی این خط، یک اسکنِ دوره‌ای قفلِ شما را بی‌صدا می‌شکست.
      if (seriesManualLock_(rv)) continue;
      // و هرگز مجموعه‌ای که خودتان همین حالا انتخابش کرده‌اید
      if (pinKeyNow && regNow.rows[rr].key === pinKeyNow) continue;
      var nmNow = String(rv[SC.NAME - 1] || '');
      var partsNow = Number(rv[SC.PARTS - 1]) || 0;
      var chunksNow = Number(rv[SC.CHUNKS - 1]) || 0;
      var bad = '';
      if (!seriesNameLooksReal_(nmNow)) bad = 'نامِ ماشینی';
      else if (partsNow <= 1 && chunksNow < (CFG.SERIES_MIN_SOLO_CHUNKS || 8)) {
        bad = 'فایلِ تکِ کوتاه (' + chunksNow + ' قطعه)';
      } else {
        /* ردیف‌هایی که تکه‌های یک مجموعهٔ واحد بودند و حالا در آن ادغام
           شده‌اند (۶٫۷۸). بی این، اصلاحِ نام‌گذاریِ دوسطحی یک کتاب را درست
           می‌سازد و شانزده «مجموعهٔ» قدیمی را هم سرِ جایشان می‌گذارد: همان
           محتوا دو بار در نوبتِ تولید. همان سه نگهبانِ بالا این‌جا هم
           برقرارند — ردیفی که قسمت ساخته یا دستی تنظیم شده، دست نمی‌خورد. */
        var mSplit = String(regNow.rows[rr].key || '').match(/^(.+?) (\d{1,3})$/);
        if (mSplit && found && Object.prototype.hasOwnProperty.call(found, mSplit[1])) {
          bad = 'در «' + String(found[mSplit[1]].name || mSplit[1]) + '» ادغام شد';
        }
      }
      if (!bad) continue;
      rv[SC.STATUS - 1] = SST.SKIPPED;
      rv[SC.NOTE - 1] = 'از فهرست بیرون رفت: ' + bad;
      rv[SC.ORDER - 1] = '';
      rv[SC.UPDATED - 1] = now;
      retired++;
    }
    // یک نوشتنِ دسته‌ای برای کلِ جدول، نه یک فرمان برای هر ردیف. با ۳۰۰۰ ردیف،
    // حالتِ قبلی از سقفِ شش‌دقیقه‌ای رد می‌شد.
    if (retired && regNow.rows.length) {
      // با شمارهٔ ردیفِ واقعیِ هر رکورد، نه «از ردیفِ ۲ پشتِ سرِ هم». یک
      // ردیفِ بی‌کلید وسطِ جدول (یادداشتِ دستیِ شما، سلولِ خالی‌شده) در
      // readSeriesReg_ نمی‌آید؛ نوشتنِ پیوسته از ۲، همهٔ ردیف‌های بعدش را
      // یک خانه بالا می‌کشید و روی همان یادداشت می‌نوشت.
      try { writeRowsBatched_(reg.sheet, regNow.rows, SERIES_HEADERS.length); }
      catch (eBk) { logLine_('نوشتنِ دسته‌ایِ صافیِ مجموعه‌ها ناموفق: ' + eBk.message); }
    }
  } catch (eCl) {}

  // ترتیبِ درونِ دسته‌ها همان لحظهٔ اسکن بازچینی می‌شود. پیش‌تر این کار فقط
  // پس از یک دورِ موفقِ داوری انجام می‌شد — و چون داوری شکست می‌خورد، ستونِ
  // «ترتیب» صفر می‌ماند و فهرست همان تودهٔ به‌هم‌ریختهٔ روزِ اول بود.
  try { rankWithinCategories_(hub); } catch (eRk) {}

  if (rejected.length || retired) {
    logLine_('صافیِ مجموعه‌ها: ' + rejected.length + ' گروه وارد فهرست نشد' +
             (retired ? ' و ' + retired + ' ردیفِ قدیمی از فهرست بیرون رفت' : '') +
             (rejected.length ? ' — نمونه: ' + rejected.slice(0, 4).map(function (r) {
                return r.name + ' (' + r.why + ')'; }).join(' ، ') : '') + '.');
  }
  /* اصلاح‌ها هم در سیاهه می‌آیند، نه فقط در شمارنده: «کدام قسمت از کجا به
     کجا رفت» تنها چیزی است که بعداً می‌شود دنبالش را گرفت. */
  if (seqFixed || moved || nameFixed) {
    logLine_('مجموعه‌ها — اصلاحِ ترتیب: ' + seqFixed + ' شمارهٔ قسمت، ' +
             nameFixed + ' نام، ' + moved + ' جابه‌جاییِ مجموعه' +
             (seqEx.length ? ' · شماره: ' + seqEx.join(' ، ') : '') +
             (movedEx.length ? ' · جابه‌جا: ' + movedEx.join(' ، ') : '') + '.');
    try {
      props_().setProperty(PK.SERIES_FIX, JSON.stringify({
        at: nowStr_(), seq: seqFixed, name: nameFixed, moved: moved,
        seqEx: seqEx, movedEx: movedEx
      }));
    } catch (eFx) {}
  }
  /* فهرستِ ردشده‌ها یک عکسِ لحظه‌ایِ همین اسکن است، نه انباشت: اگر صافی
     اصلاح شود، ردیف باید همان اسکنِ بعد ناپدید شود. سقف دارد چون آرشیوِ
     واقعی هزاران کلیپِ کوتاه دارد و اندازهٔ Property محدود است. */
  try {
    rejected.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
    props_().setProperty(PK.SERIES_REJECTED, JSON.stringify({
      at: now, total: rejected.length, rows: rejected.slice(0, CFG.SERIES_REJ_KEEP || 250)
    }));
  } catch (eRj) {}

  return { series: nSeries, added: addedSeries.length, addedParts: addedParts.length,
           reopened: reopened, rejected: rejected.length, retired: retired,
           seqFixed: seqFixed, nameFixed: nameFixed, moved: moved };
}

function appendBlock_(sh, rows, width) {
  if (!rows.length) return;
  var start = sh.getLastRow() + 1;
  var need = (start + rows.length - 1) - sh.getMaxRows();
  if (need > 0) sh.insertRowsAfter(sh.getMaxRows(), need);
  sh.getRange(start, 1, rows.length, width).setValues(rows);
}

/**
 * حدسِ اولیهٔ دستهٔ یک مجموعه، از همان درختِ دسته‌بندیِ خودِ موتور.
 * برنامه‌ریزِ درسی بعداً می‌تواند اصلاحش کند، ولی تا آن موقع مجموعه بی‌دسته
 * نمی‌ماند و در فهرست زیر «متفرقه» آویزان نمی‌شود.
 */
function seriesCatGuess_(name, kind, hint) {
  try {
    // نامِ مجموعه اغلب لاتینِ حرف‌نویسی‌شده است («MabaniTahlilTekniki») و با
    // کلیدواژه‌های فارسی جور درنمی‌آید. پس «موضوعِ اعلام‌شدهٔ خودِ شیت منبع»
    // (فیلد hint در CFG.SOURCES) سیگنالِ اصلی است و نام، سیگنالِ کمکی.
    var r = txClassify(String(hint || ''), String(name || ''), String(hint || ''), '');
    var t = r && r.title ? String(r.title) : '';
    if (t) return t;
  } catch (e) {}
  return MISC_TITLE;
}

// ------------------------------------------- انتخاب مجموعهٔ بعدی (برنامهٔ درسی)

var CURRICULUM_SCHEMA = {
  type: 'object',
  properties: {
    plan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string' },
          order: { type: 'string' },        // رشته می‌آید و در کد به عدد تبدیل می‌شود
          level: { type: 'string' },
          topic: { type: 'string' },
          related: { type: 'string' },
          category: { type: 'string' },
          why: { type: 'string' }
        },
        required: ['key', 'order', 'level', 'topic']
      }
    }
  },
  required: ['plan']
};

/**
 * ترتیبِ آموزشیِ مجموعه‌ها را یک بار تعیین می‌کند: مقدماتی‌ها اول، بعد سطح
 * بالاتر؛ و مجموعه‌های هم‌موضوع پشت سر هم. نتیجه در رجیستری می‌ماند و تا وقتی
 * مجموعهٔ تازه‌ای نیامده دوباره از مدل پرسیده نمی‌شود.
 */
/**
 * برنامه‌ریزِ قدیمی — از روی نام و اندازه. از نسخهٔ ۵٫۲ در جریانِ اصلی صدا زده
 * نمی‌شود: دسته و سطح و موضوع از داوریِ محتوایی (16_Curate.gs) می‌آیند که متنِ
 * واقعیِ قطعه‌ها را می‌خواند، و ترتیب را rankWithinCategories_ می‌سازد. این
 * تابع فقط برای سازگاری و به‌عنوان پشتیبانِ دستی نگه داشته شده است.
 */
function planCurriculum_(hub, regOpt) {
  var reg = regOpt || readSeriesReg_(hub);
  var need = [];
  for (var i = 0; i < reg.rows.length; i++) {
    var v = reg.rows[i].vals;
    if (String(v[SC.STATUS - 1]) === SST.SKIPPED) continue;
    if (seriesManualLock_(v)) continue;   // ترتیبِ دستی: برنامه‌ریزِ مدل حق دخالت ندارد
    if (!String(v[SC.ORDER - 1] || '').toString().trim()) need.push(reg.rows[i]);
  }
  if (!need.length) return { planned: 0 };

  // پرامپت از خودِ «بی‌ترتیب‌ها» ساخته می‌شود، نه از شصت ردیفِ اولِ رجیستری.
  // پیش‌تر اگر مجموعهٔ شصت‌ویکم بی‌ترتیب بود، هیچ‌وقت در پرامپت نمی‌آمد؛ پس
  // need هرگز خالی نمی‌شد و هر اجرا یک فراخوانیِ بی‌فایدهٔ مدل خرج می‌کرد.
  var PAGE = 60;
  var page = need.slice(0, PAGE);
  // چند مجموعهٔ ترتیب‌دار هم برای زمینه می‌آید تا شماره‌ها با هم جور بمانند
  var ctxRows = [];
  for (var c0 = 0; c0 < reg.rows.length && ctxRows.length < 15; c0++) {
    if (String(reg.rows[c0].vals[SC.ORDER - 1] || '').toString().trim()) ctxRows.push(reg.rows[c0]);
  }
  var lines = [];
  var describe = function (w, tag) {
    lines.push('- key: ' + w[SC.KEY - 1] + ' | نام: ' + w[SC.NAME - 1] +
               ' | نوع: ' + w[SC.KIND - 1] + ' | قسمت: ' + w[SC.PARTS - 1] +
               ' | قطعه: ' + w[SC.CHUNKS - 1] + ' | منبع: ' + w[SC.SRC - 1] +
               (tag ? ' | ' + tag : ''));
  };
  for (var j = 0; j < page.length; j++) describe(page[j].vals, '');
  for (var j2 = 0; j2 < ctxRows.length; j2++) {
    describe(ctxRows[j2].vals, 'ترتیبِ قبلاً تعیین‌شده: ' + ctxRows[j2].vals[SC.ORDER - 1]);
  }
  var prompt =
    'این فهرست، مجموعه‌های آموزشیِ یک آرشیو شخصی است. قرار است از هر کدام یک پادکست ' +
    'آموزشی ساخته شود و باید ترتیبِ درستِ یادگیری را تعیین کنی.\n\n' +
    lines.join('\n') + '\n\n' +
    'برای هر مجموعه بگو:\n' +
    '• order: شمارهٔ ترتیب (۱ یعنی اول از همه). مقدماتی‌ترین و پایه‌ای‌ترین مجموعه اول ' +
    'بیاید، بعد سطح‌های بالاتر. مجموعه‌هایی که موضوعشان به هم نزدیک است باید پشت سر هم ' +
    'بیایند تا شنونده رشتهٔ موضوع را از دست ندهد.\n' +
    '• level: یکی از «مقدماتی» / «میانی» / «پیشرفته».\n' +
    '• topic: موضوعِ مجموعه در حداکثر پنج واژهٔ فارسی.\n' +
    '• related: کلیدِ نزدیک‌ترین مجموعهٔ هم‌موضوع (اگر هست)، وگرنه رشتهٔ خالی.\n' +
    '• category: دستهٔ این مجموعه، دقیقاً یکی از این نام‌ها و بی هیچ تغییر:\n   ' +
    seriesCatList_(reg).join(' · ') + '\n' +   // ۱۱.۹: همان فهرستِ داور

    '• why: در یک جمله بگو چرا این جایگاه را دادی.\n\n' +
    'فقط از روی نام و نوع و اندازه قضاوت کن. هیچ مجموعه‌ای را جا ننداز و هیچ ترتیبی را ' +
    'تکراری نده.';

  var out;
  try { out = geminiText_(prompt, CURRICULUM_SCHEMA, 8192); }
  catch (e) { logLine_('برنامه‌ریزی ترتیب مجموعه‌ها ناموفق: ' + e.message); return { planned: 0 }; }
  var plan = (out && out.plan) || [];
  var byKey = Object.create(null);
  for (var p = 0; p < plan.length; p++) byKey[String(plan[p].key)] = plan[p];

  var n = 0;
  for (var r = 0; r < reg.rows.length; r++) {
    var rec = reg.rows[r], pl = byKey[rec.key];
    if (!pl) continue;
    // ردیفِ قفل‌شده هرگز — حتی اگر مدل برایش نقشه «توهم» کرده باشد. صافیِ
    // ورودی (need) کافی نیست: پاسخِ مدل می‌تواند کلیدهایی بیاورد که از او
    // خواسته نشده، و این حلقه از روی پاسخ می‌گردد نه از روی درخواست.
    if (seriesManualLock_(rec.vals)) continue;
    // ردیفی که قبلاً ترتیب داشته و در این دور فقط برای زمینه فرستاده شده،
    // نباید بی‌جهت بازنویسی شود
    var wasPlanned = !!String(rec.vals[SC.ORDER - 1] || '').toString().trim();
    var inPage = false;
    for (var pg = 0; pg < page.length; pg++) if (page[pg].key === rec.key) inPage = true;
    if (wasPlanned && !inPage) continue;
    rec.vals[SC.ORDER - 1] = Number(pl.order) || 999;
    rec.vals[SC.LEVEL - 1] = String(pl.level || '');
    rec.vals[SC.TOPIC - 1] = String(pl.topic || '');
    // مدل ممکن است نامِ نمایشی برگرداند نه کلید؛ یکسان‌سازی می‌کنیم وگرنه
    // قاعدهٔ «مجموعهٔ هم‌موضوع، بعدی» بی‌صدا از کار می‌افتاد.
    rec.vals[SC.RELATED - 1] = pl.related ? seriesKeyFromStem_(seriesStem_(pl.related)) : '';
    // دسته فقط وقتی از مدل پذیرفته می‌شود که واقعاً یکی از دسته‌های خودمان باشد
    // شیءِ ساده به‌عنوان نقشه، کلیدهای Object.prototype را هم «موجود» نشان
    // می‌دهد: پاسخِ «constructor» یا «__proto__» از مدل پذیرفته می‌شد و بعد
    // کلِ تختهٔ مجموعه‌ها را می‌شکست.
    var okCats = Object.create(null);
    seriesCatList_(reg).forEach(function (t) { okCats[t] = true; });   // ۱۱.۹: همان فهرستِ داور
    var pc = String(pl.category || '').trim();
    if (Object.prototype.hasOwnProperty.call(okCats, pc)) rec.vals[SC.CAT - 1] = pc;
    else if (!String(rec.vals[SC.CAT - 1] || '').trim()) {
      rec.vals[SC.CAT - 1] = seriesCatGuess_(rec.vals[SC.NAME - 1], rec.vals[SC.KIND - 1]);
    }
    rec.vals[SC.CAT - 1] = seriesCatOf_(rec.vals);      // یکسان‌سازی و trim
    if (pl.why) rec.vals[SC.NOTE - 1] = String(pl.why).slice(0, 300);
    try { reg.sheet.getRange(rec.row, 1, 1, SERIES_HEADERS.length).setValues([rec.vals]); n++; }
    catch (eS) {}
  }
  logLine_('ترتیب آموزشی برای ' + n + ' مجموعه تعیین شد' +
           (need.length > page.length ? ' (' + (need.length - page.length) +
            ' مجموعه در نوبتِ دورِ بعد)' : '') + '.');
  return { planned: n, remaining: Math.max(0, need.length - page.length) };
}

// ------------------------------------------------- انتخابِ دستی (سنجاق)

/** انتخابِ دستیِ فعلی: {kind:'series'|'cat', value, at} یا null. */
function seriesPin_() {
  var raw = String(props_().getProperty(PK.SP_PIN) || '').trim();
  if (!raw) return null;
  var i = raw.indexOf(':');
  if (i < 1) return null;
  return { kind: raw.slice(0, i), value: raw.slice(i + 1),
           at: String(props_().getProperty(PK.SP_PIN_AT) || '') };
}

function setSeriesPin_(kind, value) {
  if (!value) return clearSeriesPin_();
  var raw = kind + ':' + value;
  // اگر همان انتخابِ قبلی دوباره فرستاده شد (کلیکِ تکراری، تحویلِ دوبارهٔ یک
  // درخواست)، زمانِ «از ...» جابه‌جا نمی‌شود؛ وگرنه بنر بی‌دلیل جلو می‌رفت.
  if (String(props_().getProperty(PK.SP_PIN) || '') === raw) return seriesPin_();
  props_().setProperty(PK.SP_PIN, raw);
  props_().setProperty(PK.SP_PIN_AT, nowStr_());
  return seriesPin_();
}

function clearSeriesPin_() {
  props_().deleteProperty(PK.SP_PIN);
  props_().deleteProperty(PK.SP_PIN_AT);
  return null;
}

/**
 * نامِ خواندنیِ انتخاب دستی. کلیدِ درونی («mabanitahlil ostad») برای نمایش
 * به کار نمی‌آید؛ هر جا سنجاق را به شما نشان می‌دهیم باید نامِ خودِ مجموعه
 * («MabaniTahlil Ostad») دیده شود. اگر ردیفِ رجیستری پیدا نشد، همان کلید
 * برمی‌گردد تا پیام بی‌نام نماند.
 */
function pinLabel_(hub, pinOpt, regOpt) {
  var pin = pinOpt !== undefined ? pinOpt : seriesPin_();
  if (!pin) return '';
  var v = String(pin.value || '');
  if (pin.kind !== 'series') return v;
  try {
    var reg = regOpt || readSeriesReg_(hub);
    var rec = reg.byKey ? reg.byKey[v] : null;
    if (rec) return String(rec.vals[SC.NAME - 1] || v);
  } catch (e) {}
  return v;
}

/**
 * دستهٔ یک ردیفِ رجیستری. هر جا دسته خوانده می‌شود باید از همین‌جا بیاید:
 * پیش‌تر تخته با trim می‌خواند و انتخاب‌کننده بی trim، و یک فاصلهٔ اضافه در
 * سلولِ دسته باعث می‌شد دکمهٔ «کار روی این دسته» بی‌صدا بی‌اثر شود و در سیاهه
 * هم دروغ نوشته شود که «انتخاب دستی تمام شد».
 */
function seriesCatOf_(vals) {
  // دستهٔ دستیِ شما همیشه بر دستهٔ خودکار مقدم است — همه‌جا: تخته، انتخابِ
  // تولید، سند و پیام‌ها همه از همین تابع می‌خوانند.
  var m = String(vals && vals[SC.MCAT - 1] !== undefined ? vals[SC.MCAT - 1] : '').trim();
  if (m) return m;
  var c = String(vals && vals[SC.CAT - 1] !== undefined ? vals[SC.CAT - 1] : '').trim();
  return c || MISC_TITLE;
}

/* ══ دستهٔ دستی، تنها دسته‌ای که تصمیم می‌سازد (۱۱.۷) ══
   `seriesCatOf_` برای نمایش و پوشه همان می‌ماند (دستی، وگرنه خودکار). هر جا دسته **تصمیم** می‌سازد — شروعِ مجموعهٔ تازه،
   سنجاقِ دسته، انتخابِ گوینده، گروهِ تخته — از این‌جا می‌خوانَد: با `SERIES_AUTO_CAT_TRUST: false` فقط دستهٔ دستی، وگرنه
   رفتارِ پیشین. */
var SERIES_NOMAN_TITLE = 'بی دستهٔ دستی (دستهٔ خودکار فقط پیشنهاد است)';
function seriesCatTrusted_(vals) {
  var m = String(vals && vals[SC.MCAT - 1] !== undefined ? vals[SC.MCAT - 1] : '').trim();
  if (m) return m;
  return CFG.SERIES_AUTO_CAT_TRUST === false ? '' : seriesCatOf_(vals);
}
/** منشأِ دستهٔ نمایش‌داده: «دستی»، «خودکار (مدل)»، «خودکار (قاعده)» یا «حدس از نام». */
function seriesCatOrigin_(vals) {
  if (String(vals && vals[SC.MCAT - 1] || '').trim()) return 'دستی';
  if (!String(vals && vals[SC.JUDGED - 1] || '').trim()) return 'حدس از نام';
  return String(vals[SC.WHY - 1] || '').indexOf(JUDGE_LOCAL_MARK) !== -1 ? 'خودکار (قاعده)' : 'خودکار (مدل)';
}

/** زیر‌دستهٔ دستی، اگر تعیین شده باشد. */
function seriesSubOf_(vals) {
  return String(vals && vals[SC.MSUB - 1] !== undefined ? vals[SC.MSUB - 1] : '').trim();
}

/** شمارهٔ دستی — NaN یعنی تعیین نشده. */
function seriesMOrder_(vals) {
  var raw = String(vals && vals[SC.MORDER - 1] !== undefined ? vals[SC.MORDER - 1] : '').trim();
  if (!raw) return NaN;
  var n = Number(faDigits_(raw));
  return isFinite(n) && n > 0 ? n : NaN;
}

/**
 * «قفلِ دستی»: شماره یا دستهٔ دستی که پر شد، دیگر هیچ ساز‌و‌کارِ خودکاری —
 * داوریِ مدل، داوریِ قاعده‌ای، مرتب‌سازِ برنامهٔ درسی — حق ندارد روی آن
 * ردیف اثر بگذارد. این خواستهٔ صریحِ کاربر است.
 */
function seriesManualLock_(vals) {
  return isFinite(seriesMOrder_(vals)) ||
         !!String(vals && vals[SC.MCAT - 1] !== undefined ? vals[SC.MCAT - 1] : '').trim();
}

/** ترتیبِ مؤثرِ تولید: شمارهٔ دستی مقدمِ مطلق، بعد ترتیبِ برنامهٔ درسی. */
function seriesEffOrder_(vals) {
  var m = seriesMOrder_(vals);
  if (isFinite(m)) return m - 1000000;    // دستی همیشه جلوتر از هر خودکاری
  return Number(vals[SC.ORDER - 1]) || 999;
}

/** بستنِ یک مجموعه: وضعیت «تمام‌شده» و زمانِ به‌روزرسانی. */
function markSeriesDone_(reg, rec) {
  if (!rec || String(rec.vals[SC.STATUS - 1]) === SST.DONE) return;
  rec.vals[SC.STATUS - 1] = SST.DONE;
  rec.vals[SC.UPDATED - 1] = nowStr_();
  try { reg.sheet.getRange(rec.row, 1, 1, SERIES_HEADERS.length).setValues([rec.vals]); }
  catch (e) {}
  logLine_('درس‌نامه: مجموعهٔ «' + rec.vals[SC.NAME - 1] + '» تمام‌شده علامت خورد.');
}

/** آیا این مجموعه کارِ ناتمام دارد؟ (قسمتی که قطعه‌های مصرف‌نشده داشته باشد) */
function seriesHasWork_(hub, key, partsOpt) {
  // partsOpt هم می‌تواند کلِ خروجیِ readSeriesParts_ باشد و هم فقط ردیف‌های
  // همین مجموعه. هر دو را می‌پذیریم؛ وگرنه یک فراخوانِ اشتباه، به جای پاسخِ
  // نادرست، کلِ اجرا را با خطا می‌خواباند.
  var list;
  if (Array.isArray(partsOpt)) list = partsOpt;
  else if (partsOpt && partsOpt.byKey) list = partsOpt.byKey[key] || [];
  else list = (readSeriesParts_(hub).byKey[key] || []);
  for (var i = 0; i < list.length; i++) {
    var v = list[i].vals;
    var n = Number(v[SP.CHUNKS - 1]) || 0;
    var d = Number(v[SP.DONE_TO - 1]) || 0;
    if (n > 0 && d < n) return true;
    if (!n) return true;                  // هنوز شمرده نشده؛ محتمل است کار داشته باشد
  }
  return false;
}

/**
 * مجموعهٔ فعلی.
 *
 * ترتیبِ انتخاب، از قوی به ضعیف:
 *   ۰) انتخابِ دستیِ شما (سنجاق) — یک مجموعهٔ مشخص یا یک دسته. تا کارش تمام
 *      نشود، هر چیز دیگری منتظر می‌ماند. همین که تمام شد، سنجاق خودش برداشته
 *      می‌شود و موتور به همان مجموعه‌ای که قبلاً رویش کار می‌کرد برمی‌گردد.
 *   ۱) مجموعهٔ نیمه‌کاره (قاعدهٔ سخت: تا تمام نشود، جابه‌جا نشو). اگر بیش از
 *      یکی نیمه‌کاره مانده — که وقتی رخ می‌دهد که سنجاق کارِ قبلی را نصفه
 *      گذاشته — تازه‌ترینی که رویش کار شده برمی‌گردد.
 *   ۲) مجموعه‌ای که تمام شده بود و قسمت یا قطعهٔ تازه گرفته.
 *   ۳) نوبتِ برنامهٔ درسی: مقدماتی اول، با هُلِ کوچکِ هم‌موضوعی.
 */
function pickSeries_(hub, regOpt, partsOpt) {
  return pickSeriesPlan_(hub, regOpt, partsOpt).rec;
}

/**
 * همان انتخاب، ولی «بی‌عارضه»: هیچ‌چیزی در شیت نمی‌نویسد و سنجاق را برنمی‌دارد.
 * فقط می‌گوید چه چیزی باید عوض شود. این تفکیک لازم است چون انتخاب‌کننده از
 * مسیرهای صرفاً خواندنی هم صدا زده می‌شود — رندرِ تخته، فایل وضعیت، وارسیِ
 * سلامت، و پیامِ پیش از تولید. پیش‌تر یک کلیکِ بی‌ضررِ «نمایش تخته» می‌توانست
 * دویست ردیف را «تمام‌شده» کند و سنجاقِ کاربر را پاک کند.
 *
 * خروجی: { rec, pinExhausted, spent: [ردیف‌هایی که دیگر کاری ندارند] }
 */
/** بزرگ‌ترین شمارهٔ قسمتی که در سلولِ «قسمت‌های پادکست» نوشته شده. */
/* ═══════ خواندنِ ستونِ «قسمت‌های پادکست» (۵٫۹۴) ═══════

   ══ چه چیزی در آن سلول است ══
   موتور شمارهٔ هر قسمت را به همان سلول می‌چسباند. ولی اگر روزی یک Date در
   آن نشسته باشد، `String(date)` کلِ تاریخ را می‌چسباند و برای همیشه
   می‌مانَد. دادهٔ واقعیِ ۲۴ اوت:

     «Fri Jan 02 2026 00:00:00 GMT+0400 (Gulf Standard Time) 3 4 5 … 15»

   شمردنِ واژه‌ها ۲۲ می‌دهد، جایی که ۱۳ شماره هست. تختهٔ مجموعه‌ها همین کار
   را می‌کرد و «۲۲ قسمتِ ساخته‌شده» نشان می‌داد؛ و ستونِ جزوه از روی همان
   «۷ درس هنوز وارد نشده» می‌گفت، در حالی که هر ۱۵ درس در جزوه بودند.

   قاعده‌ها، به‌ترتیبِ اهمیت:
     • توکنی که حرفِ لاتین دارد، شمارهٔ قسمت نیست (Fri, GMT+0400, (Gulf…).
     • ساعت (۰۰:۰۰:۰۰) نیست.
     • عددِ با صفرِ پیشرو («۰۲») نیست — موتور شماره را بی صفرِ پیشرو می‌نویسد.
     • عددِ بزرگ‌تر از SERIES_EP_MAX سال است، نه قسمت.
   هرچه ماند، شمارهٔ قسمت است. */
var SERIES_EP_MAX = 500;

function epNumsOf_(cell) {
  var t = String(cell === null || cell === undefined ? '' : cell);
  t = faDigits_(t);
  var out = [], seen = Object.create(null);
  var toks = t.split(/[\s,،]+/);
  for (var i = 0; i < toks.length; i++) {
    var x = toks[i];
    if (!x) continue;
    if (/[A-Za-z]/.test(x)) continue;              // Fri، GMT+0400، (Gulf…
    if (/\d+:\d+/.test(x)) continue;               // ۰۰:۰۰:۰۰
    if (!/^\d+$/.test(x)) continue;
    if (x.length > 1 && x.charAt(0) === '0') continue;   // «۰۲» تاریخ است
    var n = parseInt(x, 10);
    if (!isFinite(n) || n < 1 || n > SERIES_EP_MAX) continue;
    if (seen[n]) continue;
    seen[n] = 1; out.push(n);
  }
  out.sort(function (a, b) { return a - b; });
  return out;
}

/** همان سلول، تمیز و مرتب — برای نوشتنِ دوباره. */
function epNumsJoin_(nums) { return (nums || []).join(' '); }

function lastEpNo_(cell) {
  var t = faDigits_(String(cell === null || cell === undefined ? '' : cell));
  var m = t.match(/\d+/g);
  if (!m) return 0;
  var mx = 0;
  for (var i = 0; i < m.length; i++) { var n = parseInt(m[i], 10); if (n > mx) mx = n; }
  return mx;
}

/** ۱۷.۸ — دستهٔ دستیِ مجموعه‌ای که آخرین قسمت را گرفت؛ خالی ⇒ قاعدهٔ دسته بی‌اثر. */
function seriesCurCat_(reg, lastKey) {
  if (CFG.SERIES_SAME_CAT_FIRST === false) return '';
  var rec = lastKey && reg && reg.byKey ? reg.byKey[lastKey] : null;
  return rec ? String(rec.vals[SC.MCAT - 1] || '').trim() : '';
}
/** ۰ = همان دستهٔ دستی و شمارهٔ دستی دارد (اول)، ۱ = بقیه. */
function seriesSameCatRank_(vals, cat) {
  if (!cat) return 1;
  return (String(vals[SC.MCAT - 1] || '').trim() === cat && isFinite(seriesMOrder_(vals))) ? 0 : 1;
}

function pickSeriesPlan_(hub, regOpt, partsOpt, skipOpt, optsOpt) {
  var out = { rec: null, pinExhausted: false, pinBlocked: false, spent: [] };
  var reg = regOpt || readSeriesReg_(hub);
  if (!reg.rows.length) return out;
  var parts = partsOpt || readSeriesParts_(hub);
  /* ۱۱.۵: تولیدِ موازی — فقط وقتی دست‌کم یک تیک هست؛ وگرنه این شاخه هیچ کاری نمی‌کند و مسیرِ پیشین عیناً می‌رود.
     سنجاقِ دستی بالاتر از گردش است. */
  if (!(optsOpt && optsOpt.noPar) && seriesParList_(reg).length) {
    var basePlan = pickSeriesPlan_(hub, reg, parts, skipOpt, { noPar: true });
    if (seriesPin_() && basePlan.rec) return basePlan;
    var skP = skipOpt || null;
    return seriesParPick_(hub, reg, parts, basePlan, function (k) {
      return !!(skP && Object.prototype.hasOwnProperty.call(skP, k) && skP[k]);
    });
  }
  // مجموعه‌هایی که در همین اجرا خوانده نشدند. «تمام‌شده» نیستند؛ فقط امروز
  // نوبتشان نیست. پس نه بسته می‌شوند و نه دوباره انتخاب.
  var skip = skipOpt || null;
  var isSkipped = function (k) {
    return !!(skip && Object.prototype.hasOwnProperty.call(skip, k) && skip[k]);
  };

  var actives = [], reopenedRec = null, queue = [], i, v, st;

  // ── ۰) سنجاقِ دستی ──
  var pin = seriesPin_();
  if (pin) {
    var cand = [];
    for (i = 0; i < reg.rows.length; i++) {
      v = reg.rows[i].vals; st = String(v[SC.STATUS - 1]);
      if (st === SST.SKIPPED) continue;
      // اول ببین این ردیف اصلاً به سنجاق ربط دارد یا نه؛ بعد ببین امروز
      // خوانده شده یا نه. وگرنه یک دورهٔ خرابِ بی‌ربط، سنجاقِ شما را «مسدود»
      // اعلام می‌کرد و بسته‌شدنِ درستِ سنجاقِ تمام‌شده را عقب می‌انداخت.
      var matches = (pin.kind === 'series' && reg.rows[i].key === pin.value) ||
                    (pin.kind === 'cat' && seriesCatTrusted_(v) === String(pin.value).trim());   // ۱۱.۷
      if (!matches) continue;
      // سنجاقِ یک دسته، موارد غیرآموزشیِ همان دسته را برنمی‌دارد؛ ولی سنجاقِ
      // یک مجموعهٔ مشخص یعنی «همین را می‌خواهم» و داوری را کنار می‌زند.
      if (pin.kind === 'cat' && !seriesEligible_(v, reg.rows[i].key, pin)) continue;
      if (isSkipped(reg.rows[i].key)) { out.pinBlocked = true; continue; }
      cand.push(reg.rows[i]);
    }
    // در یک دستهٔ سنجاق‌شده، همان قاعدهٔ مقدماتی‌اول برقرار است
    cand.sort(function (a, b) {
      var ra = String(a.vals[SC.STATUS - 1]) === SST.ACTIVE ? 0 : 1;
      var rb = String(b.vals[SC.STATUS - 1]) === SST.ACTIVE ? 0 : 1;
      if (ra !== rb) return ra - rb;
      var oa = seriesEffOrder_(a.vals), ob = seriesEffOrder_(b.vals);
      if (oa !== ob) return oa - ob;
      return a.row - b.row;
    });
    for (i = 0; i < cand.length; i++) {
      if (seriesHasWork_(hub, cand[i].key, parts)) { out.rec = cand[i]; return out; }
    }
    // سنجاق کارِ ناتمامی ندارد → گزارش می‌کنیم که باید برداشته شود و آن
    // مجموعه‌ها بسته شوند؛ خودِ نوشتن کارِ تولیدکننده است.
    // ولی اگر تنها دلیلِ خالی‌بودن این بود که قسمت‌هایش امروز خوانده نشدند،
    // سنجاق «تمام» نشده و نباید چیزی بسته شود.
    if (!out.pinBlocked) {
      out.pinExhausted = true;
      for (i = 0; i < cand.length; i++) {
        if (String(cand[i].vals[SC.STATUS - 1]) !== SST.DONE) out.spent.push(cand[i]);
      }
    }
  }

  for (i = 0; i < reg.rows.length; i++) {
    v = reg.rows[i].vals; st = String(v[SC.STATUS - 1]);
    if (st === SST.SKIPPED) continue;
    if (isSkipped(reg.rows[i].key)) continue;
    // ── دروازهٔ محتوایی ──
    // چیزی که داوریِ محتوایی «آموزشی نیست» تشخیص داده، وارد صفِ «درس‌نامه»
    // نمی‌شود (روضه و مناسبت و کلیپ خبری و مانند این‌ها). در برنامهٔ متنوع
    // عیناً استفاده می‌شود و در تخته هم با دلیلش دیده می‌شود.
    if (!seriesEligible_(v, reg.rows[i].key, pin)) continue;
    if (st === SST.ACTIVE) actives.push(reg.rows[i]);
    else if (st === SST.REOPENED && !reopenedRec) reopenedRec = reg.rows[i];
    else if (st === SST.NEW) {
      /* ۱۱.۷/۱۱.۹: مجموعهٔ تازه فقط با **شمارهٔ دستی** شروع می‌شود. دستهٔ دستی فقط برچسب است — «می‌خواهم دسته را اصلاح کنم
         بی‌آنکه ناخواسته مجموعه‌ای وارد نوبتِ تولید شود». ترتیب = همان شماره (کوچک‌تر اول). */
      if (CFG.SERIES_AUTO_CAT_TRUST === false && !isFinite(seriesMOrder_(v))) { out.heldAuto = (out.heldAuto || 0) + 1; continue; }
      queue.push(reg.rows[i]);
    }
  }
  if (actives.length) {
    // تازه‌ترین مجموعه‌ای که رویش کار شده — یعنی همان‌جایی که سنجاق نصفه‌اش گذاشت
    actives.sort(function (a, b) {
      var ta = parseWhen_(String(a.vals[SC.LAST_EP_AT - 1] || ''));
      var tb = parseWhen_(String(b.vals[SC.LAST_EP_AT - 1] || ''));
      if (isNaN(ta)) ta = 0;
      if (isNaN(tb)) tb = 0;
      if (ta !== tb) return tb - ta;
      // زمان فقط تا «دقیقه» ثبت می‌شود؛ اگر دو مجموعه در یک دقیقه قسمت گرفته
      // باشند، بالاترین شمارهٔ قسمت تازه‌تر است — نه ترتیبِ ردیفِ شیت.
      var ea = lastEpNo_(a.vals[SC.EPISODES - 1]), eb = lastEpNo_(b.vals[SC.EPISODES - 1]);
      if (ea !== eb) return eb - ea;
      return a.row - b.row;
    });
    // مجموعهٔ «در حال تولید»ی که دیگر کاری ندارد باید بسته شود تا نوبت را
    // بی‌جهت نگه ندارد — ولی نوشتنش کارِ این تابع نیست.
    for (i = 0; i < actives.length; i++) {
      if (seriesHasWork_(hub, actives[i].key, parts)) { out.rec = actives[i]; return out; }
      out.spent.push(actives[i]);
    }
  }
  // مجموعه‌ای که تمام شده بود و قسمت تازه گرفته، بر مجموعهٔ نو مقدم است:
  // شنونده رشتهٔ همان دوره را در ذهن دارد.
  if (reopenedRec) { out.rec = reopenedRec; return out; }
  if (!queue.length) return out;

  var lastKey = props_().getProperty(PK.SP_SERIES) || '';
  var lastRelated = '';
  if (lastKey && reg.byKey[lastKey]) lastRelated = String(reg.byKey[lastKey].vals[SC.RELATED - 1] || '');

  // ترتیبِ آموزشی (مقدماتی ← پیشرفته) ستونِ فقراتِ انتخاب است و هم‌موضوع بودن
  // فقط یک هُلِ کوچک می‌دهد. پیش‌تر برعکس بود و یک دورهٔ «پیشرفته»ی هم‌موضوع
  // می‌توانست جلوی یک دورهٔ «مقدماتی» را بگیرد — یعنی از وسط شروع کنیم.
  var eff = function (r) {
    // شمارهٔ دستیِ شما مقدمِ مطلق است — از خودِ seriesEffOrder_ می‌آید
    // (منفیِ بزرگ)، پس هیچ جریمه و هُلی به گردش نمی‌رسد.
    var o = seriesEffOrder_(r.vals);
    if (isFinite(seriesMOrder_(r.vals))) return o;
    // مجموعهٔ داوری‌شده بر داوری‌نشده مقدم است: تا وقتی نمی‌دانیم چیزی آموزشی
    // هست یا نه، بهتر است اول سراغ چیزی برویم که مطمئنیم آموزشی است.
    if (seriesIsCourse_(r.vals) === null) o += 500;
    return o - (r.key === lastRelated ? 1.5 : 0);
  };
  // ترتیبِ درونِ دسته با شمارهٔ «ترتیب برنامه» تعیین می‌شود؛ ولی وقتی دو دسته
  // هر دو مجموعهٔ شمارهٔ ۱ دارند، باید یک قاعدهٔ روشن برای انتخاب بینشان باشد:
  // مقدماتی‌تر اول، و در سطحِ برابر، آن‌که داوری امتیازِ آموزشیِ بالاتری داده.
  var lvlRank = Object.create(null);
  lvlRank['مقدماتی'] = 0; lvlRank['میانی'] = 1; lvlRank['پیشرفته'] = 2;
  var lvOf = function (r) {
    var k = String(r.vals[SC.LEVEL - 1] || '').trim();
    return Object.prototype.hasOwnProperty.call(lvlRank, k) ? lvlRank[k] : 1;
  };
  /* ۱۷.۸ — «وقتی درس‌نامهٔ فعلیِ یک دسته تمام شد، اول مجموعهٔ بعدیِ همان دسته» (R-20261108-02، «بله» سه بار):
     دستهٔ دستیِ آخرین مجموعه‌ای که ساخته شد (PK.SP_SERIES) جلو می‌افتد، فقط میانِ ردیف‌هایی که شمارهٔ دستی دارند —
     دسته هیچ مجموعه‌ای را وارد نوبت نمی‌کند (R-20261025-42 سرِ جایش). درونِ هر گروه همان ترتیبِ پیشین. */
  var curCat = seriesCurCat_(reg, lastKey);
  out.curCat = curCat;
  queue.sort(function (a, b) {
    var sc = seriesSameCatRank_(a.vals, curCat) - seriesSameCatRank_(b.vals, curCat);
    if (sc) return sc;
    var d = eff(a) - eff(b);
    if (d) return d;
    var lv = lvOf(a) - lvOf(b);
    if (lv) return lv;
    var sa = Number(a.vals[SC.CSCORE - 1]) || 0, sb = Number(b.vals[SC.CSCORE - 1]) || 0;
    if (sa !== sb) return sb - sa;
    return a.row - b.row;
  });
  out.rec = queue[0];
  return out;
}

/* ═══════ تولیدِ موازی — زیرساخت، خاموش تا تیکِ او (۱۱.۵) ═══════

   ══ خواسته، عیناً ══
   «در تابلوی مجموعه‌ها ستون/تیکِ «فعال» برای هر مجموعه باشد، به‌صورتِ پیش‌فرض
   غیرفعال، و خودش هر وقت خواست فعال می‌کند. تا او فعال نکرده هیچ مجموعهٔ تازه‌ای
   تولید نشود و رفتارِ فعلی بدون تغییر بماند.»

   ══ چه می‌کند ══
   هیچ تیکی ⇒ `pickSeriesPlan_` **دقیقاً** همان مسیرِ پیشین را می‌رود؛ این تابع
   حتی صدا زده نمی‌شود که چیزی تصمیم بگیرد (`run_owner110_test` ۱۴ همین را با
   مقایسهٔ خروجی می‌سنجد).
   با تیک ⇒ هر روز یکی از این‌ها نوبت می‌گیرد: مجموعه‌ای که موتور به‌هرحال
   می‌ساخت + هر مجموعهٔ «در حال تولید» که کار دارد + مجموعه‌های تیک‌خورده. نوبت با
   «آخرین قسمت»: آنکه دیرتر از همه قسمت گرفته (یا هرگز)، امروز. هر مجموعه
   پلی‌لیستِ خودش را از قبل دارد (بخشِ ۲۷)، پس جدا منتشر می‌شوند.

   ══ چرا «در حال تولید»ها هم در گردش‌اند ══
   ردیفِ تیک‌خورده پس از نخستین قسمت «در حال تولید» می‌شود، و مسیرِ پیشین از میانِ
   چند «در حال تولید» تازه‌ترین را برمی‌دارد. بی این، فردا همان تیک‌خورده «مجموعهٔ
   پیشفرض» می‌شد و مجموعهٔ اصلی بی‌صدا از گردش بیرون می‌افتاد.

   ══ آنچه عمداً عوض نشد ══
   سنجاقِ دستی بالاتر از همه است (گردش در آن حال خاموش). ریلز همان «مجموعه به
   مجموعه» می‌ماند — تصمیمِ صاحبِ کانال. روزی یک قسمت می‌ماند؛ «موازی» یعنی
   یک‌درمیان، نه دو قسمت در روز — آن دومی سقفِ شش‌دقیقه و سهمیهٔ یوتیوب را می‌شکند و
   تصمیمش با اوست.
   ═════════════════════════════════════════════════════════════════════════ */

var SERIES_PAR_YES = 'بله';

function seriesParOn_(vals) {
  var t = String((vals || [])[SC.PAR - 1] == null ? '' : vals[SC.PAR - 1]).trim().toLowerCase();
  return t === 'بله' || t === 'فعال' || t === 'true' || t === 'yes' || t === '✓' || t === '1';
}

/** ردیف‌های تیک‌خورده، به ترتیبِ اولویتِ درسی. ⇒ [rec] */
function seriesParList_(reg) {
  var out = [];
  for (var i = 0; i < ((reg && reg.rows) || []).length; i++) {
    if (seriesParOn_(reg.rows[i].vals)) out.push(reg.rows[i]);
  }
  out.sort(function (a, b) {
    var oa = seriesEffOrder_(a.vals), ob = seriesEffOrder_(b.vals);
    return oa !== ob ? oa - ob : a.row - b.row;
  });
  var mx = Math.max(1, Number(CFG.SERIES_PAR_MAX) || 3);
  return out.slice(0, mx);
}

/**
 * گردش. `base` همان خروجیِ مسیرِ پیشین است. ⇒ همان شکل، با `rec` شاید عوض‌شده و `par` برای نمایش.
 */
function seriesParPick_(hub, reg, parts, base, isSkipped) {
  var ticked = seriesParList_(reg);
  if (!ticked.length) return base;
  var pool = [], seen = {};
  var add = function (r, why) {
    if (!r || seen[r.key]) return;
    var st = String(r.vals[SC.STATUS - 1] || '');
    if (st === SST.SKIPPED || isSkipped(r.key)) return;
    if (!seriesEligible_(r.vals, r.key, null)) return;
    if (!seriesHasWork_(hub, r.key, parts)) return;
    seen[r.key] = 1;
    pool.push({ rec: r, why: why });
  };
  if (base.rec) add(base.rec, 'نوبتِ عادی');
  for (var i = 0; i < reg.rows.length; i++) {
    if (String(reg.rows[i].vals[SC.STATUS - 1] || '') === SST.ACTIVE) add(reg.rows[i], 'در حال تولید');
  }
  for (var j = 0; j < ticked.length; j++) add(ticked[j], 'تیکِ موازی');
  if (!pool.length) return base;
  var at = function (r) { var t = parseWhen_(String(r.vals[SC.LAST_EP_AT - 1] || '')); return isNaN(t) ? 0 : t; };
  pool.sort(function (a, b) {
    var ta = at(a.rec), tb = at(b.rec);
    if (ta !== tb) return ta - tb;
    var oa = seriesEffOrder_(a.rec.vals), ob = seriesEffOrder_(b.rec.vals);
    return oa !== ob ? oa - ob : a.rec.row - b.rec.row;
  });
  base.rec = pool[0].rec;
  base.par = { pick: pool[0].rec.key, why: pool[0].why,
               pool: pool.map(function (p) { return p.rec.key; }),
               ticked: ticked.map(function (t) { return t.key; }) };
  return base;
}

/** تیک از تخته ⇒ همان ستونی که `seriesParList_` می‌خوانَد. */
function seriesParSave_(hub, key, on) {
  var reg = readSeriesReg_(hub), rec = reg.byKey[String(key || '').trim()];
  if (!rec) return { ok: false, message: 'مجموعه پیدا نشد.' };
  if (on && CFG.SERIES_AUTO_CAT_TRUST === false && !String(rec.vals[SC.MCAT - 1] || '').trim()) {
    /* ۱۱.۷: «هیچ تصمیمی روی دستهٔ خودکار» — مجموعهٔ موازی گوینده و جزوه‌اش را از دسته می‌گیرد. */
    return { ok: false, message: 'اول برای «' + String(rec.vals[SC.NAME - 1] || rec.key) + '» دستهٔ دستی بگذارید («شماره و دستهٔ دستی»)؛ ' +
                                 'دستهٔ خودکارش معتبر نیست و گوینده و جزوه از دسته می‌آیند.' };
  }
  if (on && (CFG.HANDOUT_ENABLED === false || CFG.HANDOUT_VIZ_ENABLED === false)) {
    return { ok: false, message: 'جزوه یا نمودارهای جزوه در تنظیماتِ کد خاموش است؛ تا روشن نشود تولیدِ موازی باز نمی‌شود.' };
  }
  if (on) {
    var n = seriesParList_(reg).filter(function (r) { return r.key !== rec.key; }).length;
    var mx = Math.max(1, Number(CFG.SERIES_PAR_MAX) || 3);
    if (n >= mx) return { ok: false, message: 'سقفِ تولیدِ موازی ' + mx + ' مجموعه است؛ اول تیکِ یکی دیگر را بردارید.' };
  }
  reg.sheet.getRange(rec.row, SC.PAR).setValue(on ? SERIES_PAR_YES : '');
  rec.vals[SC.PAR - 1] = on ? SERIES_PAR_YES : '';
  return { ok: true, name: String(rec.vals[SC.NAME - 1] || rec.key), on: !!on,
           ticked: seriesParList_(reg).map(function (r) { return String(r.vals[SC.NAME - 1] || r.key); }) };
}

/** برای `_STATUS.json`: فقط خواندن. */
function seriesParStatus_(hub, reg) {
  try {
    reg = reg || readSeriesReg_(hub || getHub_());
    var t = seriesParList_(reg);
    return { on: t.length > 0, ticked: t.map(function (r) { return r.key; }),
             line: t.length ? '⇄ تولیدِ موازیِ درس‌نامه روشن: ' + t.map(function (r) { return '«' + String(r.vals[SC.NAME - 1] || r.key) + '»'; }).join('، ') +
                              ' + مجموعهٔ جاری، یک‌درمیان (هر روز آنکه دیرتر قسمت گرفته).' : '' };
  } catch (e) { return { on: false, ticked: [], line: '' }; }
}

/* ═══════ بازبینیِ دسته‌ها (۱۱.۷) ═══════
   «فهرستِ همهٔ مجموعه‌ها را با دستهٔ فعلی، منشأِ دسته (دستی/خودکار) و موضوعِ واقعی بدهید تا در شیت بازبینی و اصلاح کنیم.»
   تبِ «بازبینیِ دستهٔ مجموعه‌ها» **فقط‌خواندنی** است و هر بار از نو ساخته می‌شود — اصلاح در ستونِ «دستهٔ دستی»ِ رجیستری یا
   دکمهٔ «شماره و دستهٔ دستی»ِ تخته است (همان‌جا که `seriesCatOf_` می‌خوانَد؛ و دکمه پوشهٔ درایو را هم جابه‌جا می‌کند).
   همان فهرست به تلگرام هم می‌رود: صاحبِ کانال شیت باز نمی‌کند (۵.۹۰). */
var SERIES_CAT_REVIEW_HEADERS = ['کلید', 'نامِ مجموعه', 'دستهٔ فعلی', 'منشأ', 'دستهٔ خودکار', 'دستهٔ دستی', 'موضوعِ واقعی (از محتوا)',
                                 'آموزشی؟', 'وضعیت', 'قسمت‌های ساخته‌شده', 'فعال (موازی)', 'دلیلِ داوری', 'وضعِ داوری',
                                 'دستهٔ خودکارِ قبلی', 'آموزشیِ قبلی', 'اطمینان (آموزشی / دسته)'];

/** ۱۲.۶: وضعِ داوریِ یک ردیف برای تبِ بازبینی. نشانه‌ها همان‌هایی‌اند که بخشِ ۱۶ در «دلیلِ داوری» می‌نویسد
    (این‌جا به‌شکلِ متن، چون بخشِ ۱۳ نباید به ۱۶ وابسته باشد). */
function seriesJudgeState_(v) {
  var why = String(v[SC.WHY - 1] || ''), cat = String(v[SC.CAT - 1] || '');
  if (why.indexOf('داوریِ دوبارهٔ ۱۲٫۶') !== -1) return 'پیشنهادِ داور (اعمال‌نشده؛ ردیفِ دستی)';
  /* ۱۳.۰: نادیده (به علتِ ساختاری) ولی داورِ مفهومی آموزشی دید — فقط پیشنهاد؛ وضعیت با تصمیمِ او عوض می‌شود. */
  if (String(v[SC.STATUS - 1] || '') === SST.SKIPPED && String(v[SC.IS_COURSE - 1] || '') === SJ.YES) return 'نادیده ولی آموزشی — پیشنهادِ بازگشت (تأییدِ شما)';
  if (why.indexOf('[بی‌مدل]') !== -1 || String(v[SC.ABOUT - 1] || '').indexOf('موضوع‌های پرتکرارِ متن') === 0) return 'داوریِ ناقص';
  if (why.indexOf('نیازمند بازبینی') !== -1 || cat.indexOf('نیازمند بازبینی') !== -1 ||
      String(v[SC.IS_COURSE - 1] || '') === SJ.UNSURE || !String(v[SC.IS_COURSE - 1] || '').trim()) return 'نیازمند بازبینی';
  return '';
}

function seriesCatReviewRows_(reg, logOpt) {
  var out = [];
  var lg = logOpt || (function () { try { return judgeRoundLogMap_(null); } catch (e) { return {}; } })();   // بخشِ ۱۶ پس از ۱۳ است
  for (var i = 0; i < reg.rows.length; i++) {
    var v = reg.rows[i].vals;
    out.push([reg.rows[i].key, String(v[SC.NAME - 1] || ''), seriesCatOf_(v), seriesCatOrigin_(v),
              String(v[SC.CAT - 1] || ''), String(v[SC.MCAT - 1] || ''),
              String(v[SC.ABOUT - 1] || v[SC.TOPIC - 1] || '—'), String(v[SC.IS_COURSE - 1] || ''),
              String(v[SC.STATUS - 1] || ''), epNumsOf_(v[SC.EPISODES - 1]).length, seriesParOn_(v) ? 'بله' : '',
              String(v[SC.WHY - 1] || '').slice(0, 300), seriesJudgeState_(v),
              lg[reg.rows[i].key] ? String(lg[reg.rows[i].key][4] || '') : '', lg[reg.rows[i].key] ? String(lg[reg.rows[i].key][6] || '') : '',
              lg[reg.rows[i].key] ? (String(lg[reg.rows[i].key][8] || '—') + ' / ' + String(lg[reg.rows[i].key][9] || '—')) : '']);
  }
  out.sort(function (a, b) {
    var ma = a[3] === 'دستی' ? 0 : 1, mb = b[3] === 'دستی' ? 0 : 1;
    if (ma !== mb) return ma - mb;
    return a[2] !== b[2] ? (a[2] < b[2] ? -1 : 1) : (a[1] < b[1] ? -1 : 1);
  });
  return out;
}

/** تب را از نو می‌سازد و (اگر `tg`) فهرست را به تلگرام می‌فرستد. ⇒ {n, manual, auto, sent} */
function seriesCatReview_(hub, tg) {
  hub = hub || getHub_();
  var reg = readSeriesReg_(hub), rows = seriesCatReviewRows_(reg);
  var sh = ensureTab_(hub, CFG.SERIES_CAT_REVIEW_TAB || 'بازبینیِ دستهٔ مجموعه‌ها', SERIES_CAT_REVIEW_HEADERS);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, SERIES_CAT_REVIEW_HEADERS.length).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, SERIES_CAT_REVIEW_HEADERS.length).setValues(rows);
  var man = rows.filter(function (r) { return r[3] === 'دستی'; }).length;
  var out = { n: rows.length, manual: man, auto: rows.length - man, sent: false };
  if (tg) {
    try {
      var L = ['بازبینیِ دستهٔ مجموعه‌های آموزشی — ' + nowStr_(), out.n + ' مجموعه: ' + man + ' دسته‌دستی، ' + out.auto +
               ' فقط دستهٔ خودکار (در هیچ تصمیمی به کار نمی‌رود).', 'اصلاح: تخته ← «شماره و دستهٔ دستی»، یا ستونِ «دستهٔ دستی» در «' +
               CFG.SERIES_TAB + '».', ''];
      rows.forEach(function (r, i) {
        L.push((i + 1) + ') ' + r[1] + '  [' + r[0] + ']');
        L.push('   دستهٔ فعلی: ' + r[2] + ' — ' + r[3] + (r[3] !== 'دستی' && r[4] ? '' : '') + ' · وضعیت: ' + r[8] + ' · قسمت: ' + r[9] +
               (r[10] ? ' · موازی' : ''));
        L.push('   موضوعِ واقعی: ' + r[6] + (r[12] ? '  ⚠ ' + r[12] : ''));
        if (r[13] || r[14]) L.push('   قبلی ← تازه: دسته «' + (r[13] || '—') + '» ← «' + r[4] + '» · آموزشی «' + (r[14] || '—') + '» ← «' + r[7] + '» · اطمینان ' + r[15]);
        L.push('');
      });
      /* ۱۲.۱: صفِ تولید و برآوردِ زمان، بالای همان فایل */
      try {
        var qp = seriesQueuePlan_(hub, reg);
        var Q = ['صفِ تولیدِ درس‌نامه (برآورد؛ روزی یک قسمت، «قطعه در هر درس» از درس‌های ساخته‌شدهٔ همان مجموعه — میانهٔ همه: ' + qp.medPer + '):'];
        qp.rows.forEach(function (x, i) {
          Q.push((i + 1) + ') ' + x.name + (x.morder !== null ? '  [شمارهٔ دستی ' + x.morder + ']' : '') + ' — ' + x.status +
                 ' · ' + x.left + ' قطعهٔ مانده ÷ ' + x.per + ' ⇒ ~' + x.lessons + ' درس' + (x.recaps ? ' + ' + x.recaps + ' مرور' : '') +
                 ' · روزهای ' + x.fromDay + ' تا ' + x.toDay);
        });
        Q.push('جمعاً ~' + qp.days + ' روز (~' + qp.months + ' ماه).' + (qp.held ? ' ' + qp.held + ' مجموعهٔ دیگر بی شمارهٔ دستی در صف نیستند.' : ''));
        Q.push(''); Q.push('');
        L = Q.concat(L);
      } catch (eQ) { L.unshift('(صفِ تولید ساخته نشد: ' + String(eQ.message || eQ).slice(0, 80) + ')', ''); }
      tgApi_('sendDocument', { chat_id: tgChat_(), document: Utilities.newBlob(L.join('\n'), 'text/plain', 'بازبینیِ دستهٔ مجموعه‌ها.txt'),
                               caption: '🗂 فهرستِ همهٔ ' + out.n + ' مجموعه با دستهٔ فعلی، منشأ و موضوعِ واقعی — ' + man + ' دسته‌دستی' });
      out.sent = true;
    } catch (eT) { out.why = String(eT.message || eT).slice(0, 100); }
  }
  return out;
}

/** خطِ روزانه، و مسئله‌ای وقتی پس از مجموعهٔ جاری هیچ مجموعهٔ دسته‌دستی در نوبت نیست. ⇒ {line, problem} */
function seriesCatLine_(reg) {
  var man = 0, auto = 0, nextMan = 0, held = 0;
  for (var i = 0; i < reg.rows.length; i++) {
    var v = reg.rows[i].vals, st = String(v[SC.STATUS - 1] || '');
    if (st === SST.SKIPPED) continue;
    if (String(v[SC.MCAT - 1] || '').trim()) man++; else auto++;
    if (st === SST.NEW && seriesEligible_(v, reg.rows[i].key, null)) { if (isFinite(seriesMOrder_(v))) nextMan++; else held++; }
  }
  var trust = CFG.SERIES_AUTO_CAT_TRUST !== false;
  return {
    line: '🗂 دستهٔ مجموعه‌ها: ' + man + ' دسته‌دستی، ' + auto + ' فقط خودکار' +
          (trust ? ' (دستهٔ خودکار هم تصمیم می‌سازد — SERIES_AUTO_CAT_TRUST روشن)' : ' — دستهٔ خودکار در هیچ تصمیمی به کار نمی‌رود') +
          ' · در نوبت: ' + nextMan + ' با شمارهٔ دستی، ' + held + ' بی شماره (منتظر؛ دستهٔ دستی فقط برچسب است).',
    /* فقط وقتی چیزی واقعاً منتظر است و هیچ‌کدام دستی نیست — رجیستریِ خالی یا تمام‌شده این مسئله نیست. */
    problem: (!trust && !nextMan && held) ? '⚠️ هیچ مجموعه‌ای با «شمارهٔ دستی» در نوبت نیست: وقتی مجموعهٔ جاری تمام شود، درس‌نامهٔ تازه‌ای شروع نمی‌شود — ' +
                                     'در تخته برای مجموعهٔ بعدی «شماره و دستهٔ دستی» شماره بگذارید (یا سنجاقش کنید).' : ''
  };
}

/* ═══════ صفِ تولیدِ درس‌نامه و برآوردِ زمان (۱۲.۱) ═══════
   «بگویید ترتیبِ نهاییِ صف دقیقاً چیست و چند ماه تولید را می‌پوشاند.» همان قاعده‌های `pickSeriesPlan_`، بی نوشتنِ چیزی:
   ۱) «در حال تولید» با کار (تازه‌ترین اول — همان که فردا ساخته می‌شود) ۲) «قسمتِ تازه اضافه شد» ۳) «در نوبت» فقط با شمارهٔ
   دستی، به ترتیبِ شماره. برآوردِ درس از قطعه‌های مانده تقسیم بر «قطعه در هر درس»ِ خودِ همان مجموعه (از درس‌های ساخته‌شده‌اش)،
   وگرنه میانهٔ همهٔ مجموعه‌ها؛ به‌اضافهٔ مرورِ بزرگ هر چند درس؛ روزی یک قسمت. برآورد است، نه قول — و عددهایش کنارش چاپ می‌شود. */
function seriesQueuePlan_(hub, regOpt, partsOpt) {
  hub = hub || getHub_();
  var reg = regOpt || readSeriesReg_(hub), parts = partsOpt || readSeriesParts_(hub);
  var rowsOf = function (r) {
    var list = parts.byKey[r.key] || [], tot = 0, done = 0;
    for (var i = 0; i < list.length; i++) {
      var n = Number(list[i].vals[SP.CHUNKS - 1]) || 0, d = Math.min(n, Math.max(0, Number(list[i].vals[SP.DONE_TO - 1]) || 0));
      tot += n; done += d;
    }
    return { tot: tot, done: done, left: Math.max(0, tot - done), eps: epNumsOf_(r.vals[SC.EPISODES - 1]).length };
  };
  var perEp = [];
  reg.rows.forEach(function (r) { var c = rowsOf(r); if (c.eps >= 2 && c.done > 0) perEp.push(c.done / c.eps); });
  perEp.sort(function (a, b) { return a - b; });
  var medPer = perEp.length ? perEp[Math.floor(perEp.length / 2)] : 3;
  var act = [], reo = [], que = [], held = 0;
  reg.rows.forEach(function (r) {
    var st = String(r.vals[SC.STATUS - 1] || '');
    if (st === SST.SKIPPED || !seriesEligible_(r.vals, r.key, null)) return;
    var c = rowsOf(r);
    if (!c.left) return;
    if (st === SST.ACTIVE) act.push(r);
    else if (st === SST.REOPENED) reo.push(r);
    else if (st === SST.NEW) { if (CFG.SERIES_AUTO_CAT_TRUST === false && !isFinite(seriesMOrder_(r.vals))) held++; else que.push(r); }
  });
  var at = function (r) { var t = parseWhen_(String(r.vals[SC.LAST_EP_AT - 1] || '')); return isNaN(t) ? 0 : t; };
  act.sort(function (a, b) { return at(b) - at(a); });
  /* ۱۲.۵: همان گره‌گشاییِ `pickSeriesPlan_` — شمارهٔ برابر (مثلاً آئودی ۲ و خداشناسی ۲) ⇒ مقدماتی‌تر، بعد امتیازِ آموزشیِ بالاتر،
     بعد ردیف. پیش‌بینی‌ای که گره را جورِ دیگری باز کند، ترتیبی می‌گوید که موتور نمی‌سازد. */
  var lvR = { 'مقدماتی': 0, 'میانی': 1, 'پیشرفته': 2 };
  var lvO = function (r) { var k = String(r.vals[SC.LEVEL - 1] || '').trim(); return Object.prototype.hasOwnProperty.call(lvR, k) ? lvR[k] : 1; };
  var curCatQ = seriesCurCat_(reg, (function () { try { return props_().getProperty(PK.SP_SERIES) || ''; } catch (eK) { return ''; } })());
  que.sort(function (a, b) {
    return seriesSameCatRank_(a.vals, curCatQ) - seriesSameCatRank_(b.vals, curCatQ) ||   // ۱۷.۸: همان قاعدهٔ pickSeriesPlan_
           seriesEffOrder_(a.vals) - seriesEffOrder_(b.vals) || lvO(a) - lvO(b) ||
           (Number(b.vals[SC.CSCORE - 1]) || 0) - (Number(a.vals[SC.CSCORE - 1]) || 0) || a.row - b.row;
  });
  var order = act.concat(reo, que), out = { rows: [], days: 0, held: held, medPer: Math.round(medPer * 10) / 10 }, day = 0;
  order.forEach(function (r) {
    var c = rowsOf(r);
    var per = (c.eps >= 2 && c.done > 0) ? c.done / c.eps : medPer;
    var lessons = Math.max(1, Math.ceil(c.left / Math.max(0.5, per)));
    var every = 0;
    try { var ev = recapEveryOf_(r.vals); every = ev.off ? 0 : ev.n; } catch (eR) { every = Number(CFG.RECAP_EVERY) || 15; }
    var recaps = every ? Math.floor((c.eps + lessons) / every) - Math.floor(c.eps / every) : 0;
    var n = lessons + recaps;
    out.rows.push({ key: r.key, name: String(r.vals[SC.NAME - 1] || r.key), status: String(r.vals[SC.STATUS - 1] || ''),
                    morder: isFinite(seriesMOrder_(r.vals)) ? seriesMOrder_(r.vals) : null, cat: seriesCatOf_(r.vals),
                    left: Math.round(c.left), per: Math.round(per * 10) / 10, lessons: lessons, recaps: recaps,
                    fromDay: day + 1, toDay: day + n });
    day += n;
  });
  out.days = day;
  out.months = Math.round(day / 30.4 * 10) / 10;
  out.line = '🗓 صفِ درس‌نامه: ' + (out.rows.length ? out.rows.map(function (x, i) {
    return (i + 1) + ') «' + x.name + '»' + (x.morder !== null ? ' [#' + x.morder + ']' : '') + ' ~' + (x.lessons + x.recaps) + ' قسمت';
  }).join(' ← ') + ' — جمعاً ~' + out.days + ' روز (~' + out.months + ' ماه، روزی یک قسمت)' : 'هیچ مجموعه‌ای با کارِ مانده در صف نیست') +
    (held ? ' · ' + held + ' مجموعهٔ دیگر بی شمارهٔ دستی منتظر است' : '') + '.';
  return out;
}
