/**
 * 14_Special.gs — «درس‌نامه»: پادکست تخصصیِ مجموعه‌های آموزشی
 *
 * تفاوت بنیادی با برنامهٔ «از همه جا از همه رنگ»:
 *   • آن‌جا امتیازِ کیفیت تعیین می‌کرد چه چیزی به آنتن برسد. این‌جا امتیاز
 *     بی‌معناست: هر چیزی که جزوِ یک مجموعهٔ آموزشی است باید پوشش داده شود.
 *   • آن‌جا از هر فایل یک خلاصه ساخته می‌شد. این‌جا متنِ خودِ قطعه‌ها خوانده
 *     می‌شود — نه ردیفِ جمع‌بندیِ پایانی — تا چیزی هرز نرود.
 *   • آن‌جا آیتمِ استفاده‌شده کنار می‌رفت. این‌جا نشانِ برنامهٔ دیگر هیچ اثری
 *     ندارد؛ نشانه‌گذاریِ درس‌نامه ستونِ جداگانهٔ خودش را دارد.
 *   • تا یک مجموعه تمام نشود، سراغ مجموعهٔ بعدی نمی‌رویم.
 */

// ------------------------------------------------------- خواندنِ متنِ قطعه‌ها

/**
 * ستون‌هایی که متنِ واقعیِ درس در آن‌هاست.
 *
 * برخلافِ نگاشتِ برنامهٔ متنوع، این‌جا «اولین ستونِ موجود» کافی نیست: هر ستونی
 * که چیزی در آن باشد باید خوانده شود. تبِ ترید مثلاً ستون Professional_Insights
 * را دارد ولی خالی می‌گذارد و نکته‌ها را در Concepts_Definitions می‌نویسد؛ با
 * منطقِ «اولین تطبیق»، همهٔ اصطلاح‌ها و تعریف‌های درس دور ریخته می‌شد.
 */
/**
 * سقفِ نویسهٔ «درس‌نامه» — از هدفِ خودش حساب می‌شود، نه از سقفِ یک فایل.
 *
 * اگر SPECIAL_ONE_FILE روشن شود، سقفِ واقعی هرکدام که کمتر است می‌شود؛ یعنی
 * روشن‌کردنِ آن کلید خودبه‌خود درس را هم کوتاه‌تر می‌کند، نه اینکه فقط علامت
 * بزند و متن همان بماند.
 */
function specialMaxChars_() {
  // نویسه در دقیقه از همان نرخِ گفتار می‌آید، نه از «۱۵۰ واژه × ۵٫۵».
  var byTarget = Math.round((Number(CFG.SPECIAL_TARGET_MINUTES) || 15) *
                            speechCps_() * 60 * 1.1);
  /* ══ «هدف» یعنی طولِ قسمتِ *تمام‌شده* (۶٫۴۳) ══
   * تا ۶٫۴۲ رزروِ مرحله‌های بعدی فقط وقتی اعمال می‌شد که «یک فایل» روشن
   * باشد. با خاموش‌شدنش، هدفِ ۱۵ دقیقه به مدل داده می‌شد و بعد غنی‌سازی و
   * عصری‌سازی تا ۴۵٪ رویش اضافه می‌کردند: قسمتِ «پانزده‌دقیقه‌ای» بیست‌ودو
   * دقیقه در می‌آمد. عددی که هیچ‌وقت طولِ واقعیِ چیزی نیست، هدف نیست.
   *
   * پس رزرو همیشه اعمال می‌شود و «یک فایل» فقط یک سقفِ *اضافه* است — دقیقاً
   * همان تفکیکی که ۵٫۹۱ خواست: یک منبعِ حقیقت، نه دو رفتار. */
  var reserved = specialReserve_(byTarget);
  if (CFG.SPECIAL_ONE_FILE === true) return Math.min(reserved, specialWriteCap_());
  return reserved;
}

/**
 * سهمی که مرحله‌های *پس از نگارش* برمی‌دارند، از یک سقفِ داده‌شده کنار
 * گذاشته می‌شود. **یک تعریف، دو مصرف** (`specialMaxChars_` و
 * `specialWriteCap_`) — دو کپی از همین حساب یعنی روزی یکی از آن دو
 * مصرف‌کننده‌ای را که تازه اضافه شده نمی‌بیند، که همان باگِ ۵٫۹۶ است.
 */
function specialReserve_(cap) {
  var pct = 0;
  if (CFG.ENRICH_ENABLED !== false) {
    var pe = Number(CFG.SPECIAL_ENRICH_RESERVE_PCT);
    if (isFinite(pe) && pe > 0) pct += pe;
  }
  if (CFG.EXPLAIN_ENABLED !== false) {
    var px = Number(CFG.EXPLAIN_PCT);
    if (isFinite(px) && px > 0) pct += px;
  }
  if (pct <= 0) return cap;
  return Math.floor(cap / (1 + pct / 100));
}

/**
 * سقفِ مطلقِ «یک فایل» برای درس‌نامه — همان چیزی که فایل واقعاً در آن جا می‌شود.
 * پس از غنی‌سازی هم باید برقرار بماند.
 */
function specialFileCap_() { return oneFileMaxChars_(); }

/**
 * سقفی که هنگام **نوشتن** به مدل داده می‌شود — یعنی سقفِ فایل منهای جایی که
 * غنی‌سازیِ اینترنتی قرار است بگیرد.
 *
 * ══ باگی که این را لازم کرد (۲۵ اوت) ══
 * ۵٫۹۰ «یک فایل» را در کد تضمین کرد: `specialCondense_` متنِ تولیدشده را تا
 * سقفِ یک فایل کوتاه می‌کند. و درست کار می‌کرد. ولی آن سقف روی متنِ **پیش از
 * غنی‌سازی** اعمال می‌شد، و `applyEnrichment_` بعد از آن اجازه دارد تا
 * `ENRICH_MAX_TOTAL_PCT` (۲۵٪) روی همان متن اضافه کند — بی آنکه چیزی دوباره
 * سقف را بسنجد.
 *
 * دادهٔ واقعیِ ۲۵ اوت: هدف ۱۰٫۸ دقیقه، خروجی ۱۴:۱۴ — یعنی ۳۲٪ بالاتر، تقریباً
 * دقیقاً همان ۲۵٪ به‌علاوهٔ سی ثانیه موسیقی. قسمت در دو فایل رفت و وارسیِ سلامت
 * هم درست گزارشش کرد؛ کسی فقط علتش را نپرسیده بود.
 *
 * سقفی که مرحلهٔ بعد بتواند رویش اضافه کند، سقف نیست. حالا سهمِ غنی‌سازی از
 * پیش کنار گذاشته می‌شود، و `applyEnrichment_` هم سقفِ مطلق را به‌عنوان مرزِ
 * سختِ خودش می‌گیرد (بندِ دوم، چون یک مرز که فقط یک نگهبان داشته باشد همان
 * الگویی است که این ریپو بارها از آن ضربه خورده).
 */
function specialWriteCap_() {
  /* ۶٫۲۱: توضیح‌دهندهٔ عصری‌سازی هم *پس از* نوشتن اضافه می‌شود، پس سهمش هم
     باید از پیش کنار برود — وگرنه همان اتفاقِ ۵٫۹۶ دوباره می‌افتد. و اگر
     خاموش باشد چیزی کنار نمی‌رود: رزروِ بی‌مصرف یعنی هر درس بی‌دلیل کوتاه‌تر.
     خودِ حساب در `specialReserve_` است — یک نسخه، دو مصرف. */
  return specialReserve_(specialFileCap_());
}

/**
 * هدفِ *مؤثرِ* طولِ درس‌نامه، به دقیقه.
 *
 * ══ باگی که این را لازم کرد (۲۳ اوت) ══
 * SPECIAL_ONE_FILE روشن بود، ولی فقط specialMaxChars_ از آن خبر داشت. پنج
 * جای دیگر هنوز «۱۵ دقیقه» می‌گفتند — و بدتر از همه، خودِ پرامپت هر دو را
 * پشتِ سرِ هم می‌گفت:
 *     «طولِ مجموع باید حدود ۲۲۵۰ واژه باشد (۱۵ دقیقه گفتار).»   ≈ ۱۲۳۷۵ نویسه
 *     «سقفِ سخت: از ۹۱۲۵ نویسه بیشتر نشود.»
 * یعنی پرامپت ۳۶٪ بلندتر از سقفِ خودش را می‌خواست. مدل وسطِ این دو نشست
 * (۱۱۰۵۶ نویسه ≈ ۱۳:۲۷) و قسمت ناگزیر دو فایل شد — هر روز، بی استثنا. حتی
 * دستورِ بازبینیِ «کوتاه ننویس» هم همان ۱۵ دقیقه را دوباره به مدل می‌گفت، و
 * وارسیِ سلامت هم چون با ۱۵ می‌سنجید اصلاً اعتراض نمی‌کرد.
 *
 * حالا همهٔ آن شش جا از همین یک تابع می‌خوانند. «یک فایل» یعنی درسِ کوتاه‌تر —
 * این را CFG هم از اول نوشته بود؛ چیزی که نبود، اعمالش در همه‌جا بود.
 */
function specialTargetMin_() {
  /* ══ همان تناقض، این بار در حالتِ دو فایل (۶٫۵۳) ══
   * با خاموش‌بودنِ «یک فایل» این تابع عددِ خامِ پیکربندی را برمی‌گرداند
   * (۱۵)، در حالی که `specialMaxChars_` رزروِ غنی‌سازی و عصری‌سازی را کم
   * کرده و سقفِ واقعیِ نوشتن ۱۱٫۴ دقیقه بود. پس پرامپت «۱۵ دقیقه بنویس»
   * می‌گفت و سقف چیزِ دیگری — دقیقاً همان شکلِ باگی که ۵٫۹۱ برایش
   * `specialTargetMin_` را ساخت، فقط در شاخهٔ دیگر. مدل وسطِ دو عدد را
   * می‌گیرد و قسمت کوتاه در می‌آید.
   *
   * حالا هدف **همیشه** از خودِ سقف حساب می‌شود: یک عدد، یک معنا. برای
   * اینکه قسمتِ تمام‌شده به هدفِ پیکربندی برسد، عددِ پیکربندی بالا رفت. */
  var byCap = specialMaxChars_() / speechCps_() / 60;
  return Math.max(1, Math.round(byCap * 10) / 10);
}

/**
 * هدفِ **قسمتِ تمام‌شده** (۱۰.۸) — هدفِ نوشتن به‌علاوهٔ سهمی که `specialReserve_` برای غنی‌سازی و عصری‌سازی کنار گذاشت.
 *
 * ══ هشداری که هر روز می‌زد و هیچ‌وقت درست نبود ══
 * «درس‌نامه ۲۱:۵۲ شد در برابرِ هدفِ ۱۶٫۱ دقیقه (۳۶٪ بلندتر)». هر دو عدد درست بودند و مقایسه غلط: ۱۶٫۱ هدفِ **نوشتن** است
 * (پس از کنار گذاشتنِ ۳۷٪)، و آن ۳۷٪ همان چیزی است که بعد اضافه می‌شود — قسمتِ ۸۳ ۱۳٬۰۸۰ نویسه با ۱۰ نویسه بر ثانیه، یعنی
 * درست همان ۲۲ دقیقه‌ای که پیکربندی (۲۰ × ۱٫۱) می‌خواهد. هشداری که برای حالتِ سالم بزند خوانده نمی‌شود، و ۴۲ دقیقهٔ ۹.۹۱ هنوز
 * با همین سنجه (۹۰٪) گرفته می‌شود. نسبت از خودِ `specialReserve_` می‌آید، نه از کپیِ دومِ درصدها.
 */
function specialFinishedMin_() {
  var big = 1000000, kept = specialReserve_(big);
  var ratio = kept > 0 ? big / kept : 1;
  return Math.max(1, Math.round(specialTargetMin_() * ratio * 10) / 10);
}

function colsAll_(headers, names) {
  var out = [], seen = {};
  for (var i = 0; i < names.length; i++) {
    for (var j = 0; j < headers.length; j++) {
      if (normHeader_(headers[j]) === normHeader_(names[i]) && !seen[j]) { seen[j] = true; out.push(j); }
    }
  }
  return out;
}

function chunkTextCols_(headers) {
  var m = srcMap_(headers);
  return {
    // متنِ خامِ گفتار یا نوشتار — قلبِ درس
    body: colsAll_(headers, ['Farsi_Transcription', 'متن پیاده‌سازی شده',
                             'Full_Transcription', 'متن کامل پیاده‌سازی شده',
                             'Full_Text_Extraction', 'Farsi_Translation', 'ترجمه فارسی',
                             'Text_Extraction', 'استخراج متن']),
    // نکته‌ها، مفهوم‌ها، اصطلاح‌ها — هر کدام که پر باشد
    points: colsAll_(headers, ['Key_Points', 'نکات کلیدی', 'Key_Insights', 'Core_Ideas',
                               'Concepts_Definitions', 'Terminology', 'Professional_Insights',
                               'Advanced_Insights', 'Educational_Analysis', 'Trading_Strategies',
                               'Indicators_Tools', 'Chart_Patterns', 'Money_Management',
                               'Trading_Psychology', 'Practical_Elements', 'Examples_Cases',
                               'Methodology', 'Claims_Made', 'Arguments_Positions',
                               'Formulas_Code', 'Formulas_Equations', 'Tables_Data',
                               'نکات حرفه‌ای', 'تحلیل تخصصی']),
    // تحلیلِ ساخت‌یافته
    content: colsAll_(headers, ['Content_Analysis', 'تحلیل محتوا', 'Main_Subject',
                                'Content_Structure', 'Chart_Analysis']),
    takeaway: colsAll_(headers, ['Audience_Takeaway', 'Real_World_Anchoring',
                                 'Operationalizable_Elements', 'Educational_Metadata',
                                 'Education_Meta']),
    // خلاصه فقط وقتی به کار می‌آید که هیچ متنِ خامی نباشد
    summary: colsAll_(headers, ['Executive_Summary', 'خلاصه اجرایی', 'Content_Summary',
                                'خلاصه محتوا', 'General_Executive_Summary']),
    // متنِ خامِ سند با سطرهای خودش — فقط برای شناختنِ نمایه و کتاب‌نامه (`backMatter_`)
    raw: colsAll_(headers, ['Full_Text_Extraction']),
    chunkNo: m.chunkNo,
    range: findAny_(headers, ['Chunk_Time_Range', 'Chunk_Range', 'Chunk_Page_Range', 'بازه زمانی']),
    status: m.status
  };
}

/**
 * متنِ یک قطعه: `{text, body, rest}`. ترتیب مهم است: اول متنِ خامِ گفتار/نوشتار، بعد نکته‌ها و
 * مفهوم‌ها. خلاصهٔ اجرایی فقط وقتی می‌آید که متنِ خامی نباشد — چون قرار نیست
 * پادکست از روی خلاصه ساخته شود.
 *
 * ══ متنِ خام سقف ندارد (۲۴.۲) ══
 * هر ستونِ متن سرِ ۱۲٬۰۰۰ نویسه بریده می‌شد، پیش از آنکه `sliceChunkText_` — که قولِ «هیچ نویسه‌ای دور ریخته
 * نمی‌شود» می‌دهد — اصلاً آن را ببیند. تکهٔ کتاب پنج صفحه است: در کتابِ آئودی ۶۳ تکه از ۸۶ و در هاسپرس ۹۶ از ۱۱۰
 * بلندتر از این بود (تا ۱۷٪ِ متنِ کتاب)، و دُمِ بریده در تکهٔ بعد هم نمی‌آمد. نگهبان یک لایه بالاتر از شکستگی بود.
 */
function chunkTextOf_(row, c, lo) {
  var bitsOf = function (idxs, cap) {
    var bits = [], seen = {};
    for (var i = 0; i < idxs.length; i++) {
      var k = idxs[i] - lo;
      if (k < 0 || k >= row.length) continue;
      var t = flatText_(row[idxs[i] - lo], cap || 0);
      if (!t || seen[t]) continue;
      seen[t] = true;
      bits.push(t);
    }
    return bits;
  };
  var grab = function (idxs, cap, label) {
    var bits = bitsOf(idxs, cap);
    return bits.length ? label + ': ' + bits.join(' · ') : '';
  };

  var body = bitsOf(c.body, 0);
  var rest = [grab(c.points, 1800, 'نکته‌ها و مفهوم‌های همین قطعه'), grab(c.content, 1500, 'تحلیل'),
              grab(c.takeaway, 900, 'آنچه مخاطب باید ببرد')].filter(String).join('\n');
  if (!body.length && !rest) body = bitsOf(c.summary, 1500);
  return { text: [body.join(' · '), rest].filter(String).join('\n'), body: body, rest: rest };
}

/** متن را به `n` سهمِ نزدیک به هم می‌بُرد، روی نزدیک‌ترین پایانِ جمله به هر مرز. هیچ نویسه‌ای گم نمی‌شود. */
function evenCut_(t, n) {
  var s = String(t || ''), out = [], from = 0;
  for (var i = 1; i < n; i++) {
    var at = Math.round(s.length * i / n), w = Math.round(s.length / n * 0.2), cut = -1, m;
    var re = /[.!?؟…]\s/g;
    re.lastIndex = Math.max(from, at - w);
    while ((m = re.exec(s)) && m.index < at + w) {
      if (cut < 0 || Math.abs(m.index + 1 - at) < Math.abs(cut - at)) cut = m.index + 1;
    }
    if (cut < 0) cut = s.indexOf(' ', Math.max(from, at));
    if (cut < 0) cut = s.length;
    out.push(s.slice(from, cut));
    from = cut;
  }
  out.push(s.slice(from));
  return out;
}

/**
 * برش‌های یک قطعه، هر کدام با شمارهٔ «واحد»ش: `[{text, unit}]` (۲۴.۲).
 *
 * واحد گذری از کتاب است که باید یک‌جا در یک درس بیاید: متن، ترجمهٔ همان متن، و نکته‌هایش. تا ۲۴.۱ مرزِ درس روی هر برشی
 * می‌افتاد و متنِ انگلیسی برشِ اول است: درسِ ۸۹ متنِ انگلیسیِ قطعهٔ ۷۷ را گرفت و درسِ ۹۰ ترجمهٔ همان پنج صفحه را — یک گذر، دو
 * درس. قطعه‌ای که کامل در یک درس جا می‌شود یک واحد است. بزرگ‌ترها به سهم‌های برابر بریده می‌شوند و هر سهم همان جای متن **و**
 * همان جای ترجمه را دارد. اندازه فقط از تنظیم می‌آید نه از بودجهٔ فراخوان: مکان‌نما شمارهٔ برش را ذخیره می‌کند، پس برش‌ها
 * در هر خواندنی باید یکی باشند.
 */
function chunkSlices_(p) {
  var room = Number(CFG.SPECIAL_SOURCE_CHARS) || 42000, out = [];
  var n = p.text.length > room * (CFG.SPECIAL_BUDGET_SLACK || 1.15) ? Math.ceil(p.text.length / room) : 1;
  var cols = n > 1 ? p.body.map(function (t) { return evenCut_(t, n); }) : [];
  for (var u = 0; u < n; u++) {
    var txt = n > 1 ? [cols.map(function (x) { return x[u].trim(); }).filter(String).join(' · '),
                       u === n - 1 ? p.rest : ''].filter(String).join('\n') : p.text;
    sliceChunkText_(txt, CFG.SPECIAL_CHUNK_CHARS || 14000).forEach(function (t) { out.push({ text: t, unit: u }); });
  }
  return out;
}

/* ══ نمایه، فهرستِ مطالب و کتاب‌نامه درس نیست (۲۴.۲) ══
 * درس‌های ۹۶ تا ۹۸ از قطعه‌های آخرِ کتابِ آئودی ساخته شد: کتاب‌شناسی و نمایه — ۸۹ دقیقه نام و شمارهٔ صفحه. متنِ قطعه پُر
 * بود و هیچ صافی‌ای نپرسید «این اصلاً درس است؟». نشانه از شکلِ سطرهاست، نه از عنوان: سطرِ نمایه به شمارهٔ صفحه ختم می‌شود؛
 * سطرِ کتاب‌نامه با نامِ نویسنده آغاز می‌شود و سالِ چاپ دارد. سهم به **نویسه** است تا فهرستِ «برای مطالعهٔ بیشتر» در تهِ یک
 * قطعهٔ درس، خودِ درس را نیندازد. سنجیده روی همهٔ قطعه‌های یازده سند: نمایه/فهرست ≥۰٫۷۲ و بقیه ≤۰٫۴۳، کتاب‌نامه ≥۰٫۹۱ و
 * بقیه ≤۰٫۳۹. رونوشتِ ویدئو و صوت هرگز به این سنجه نمی‌رسد (`raw` فقط ستونِ سند است). */
var BACK_PAGE_ = /^\[?\s*(?:page|صفحه|صفحهٔ|p\.)\s*[\divx]+.*$/i;
var BACK_INDEX_ = new RegExp('[\\p{L}_)\\]”"’\'][^=+×÷]*?[,،;؛:\\s]\\s*(?:pp?\\.?\\s*|ص\\s*\\.?\\s*)?\\d{1,4}' +
  '(?:\\s*[-–—]\\s*\\d{1,4})?(?:\\s*\\((?:nn?\\.|پاورقی|n\\s)[^)]*\\)?)?\\s*[.;,]?$', 'u');
var BACK_SEE_ = /(?:^|[^\p{L}\p{N}])see(?: also)?(?![\p{L}\p{N}]).{2,60}$|رجوع کنید|نگاه کنید به|→/iu;
var BACK_YEAR_ = /(?:^|\D)(?:1[3-9]|20)\d\d[a-z]?(?!\d)/;
var BACK_AUTHOR_ = /^(?:[-–—_]{2,}\s*[,.،]|(?:\[?\d{1,3}[\].)]\s*)?\p{L}[^\n,،]{1,40}[,،]\s)/u;

/** این متنِ خامِ سند نمایه/فهرستِ مطالب یا کتاب‌نامه است؟ نامش، یا رشتهٔ تهی. */
function backMatter_(raw) {
  var all = 0, ix = 0, ixN = 0, bib = 0, bibN = 0;
  faDigits_(raw).split('\n').forEach(function (l) {
    var x = l.trim();
    if (!x || BACK_PAGE_.test(x)) return;
    all += x.length;
    if (x.length <= 400 && /\p{L}{2}/u.test(x) && (BACK_INDEX_.test(x) || BACK_SEE_.test(x))) { ix += x.length; ixN++; }
    if (x.length <= 900 && BACK_YEAR_.test(x) && BACK_AUTHOR_.test(x)) { bib += x.length; bibN++; }
  });
  if (bibN >= 12 && bib >= all * 0.8) return 'کتاب‌نامه';      // اول این: سطرِ کتاب‌نامه هم به شمارهٔ صفحه ختم می‌شود
  if (ixN >= 20 && ix >= all * 0.65) return 'نمایه یا فهرستِ مطالب';
  return '';
}

/** «درس نشد: قطعهٔ ۸۳ و ۸۴ (کتاب‌نامه)…» — ردِ بی‌صدا نداریم؛ تهی یعنی چیزی رد نشد. */
function backNote_(back) {
  var by = {}, L = [];
  (back || []).forEach(function (b) { (by[b.kind] = by[b.kind] || []).push(b.no); });
  for (var k in by) if (Object.prototype.hasOwnProperty.call(by, k)) L.push('قطعهٔ ' + by[k].join('، ') + ' (' + k + ')');
  return L.length ? 'درس نشد: ' + L.join(' — ') : '';
}

/**
 * مکان‌نمای «مصرف‌شده تا قطعه» می‌تواند کسری باشد: عددِ صحیح یعنی قطعه‌های
 * تمام‌شده، و دو رقمِ اعشار یعنی چند «برش» از قطعهٔ بعدی مصرف شده. مثلاً
 * ۱۳٫۰۳ یعنی قطعه‌های ۱ تا ۱۳ کامل، به‌علاوهٔ سه برشِ اولِ قطعهٔ ۱۴.
 */
function spCursor_(v) {
  var x = Number(v) || 0;
  if (x <= 0) return { no: 1, slice: 1 };
  var whole = Math.floor(x + 1e-9);
  var frac = Math.round((x - whole) * 100);
  if (frac <= 0) return { no: whole + 1, slice: 1 };
  return { no: whole + 1, slice: frac + 1 };
}

/** ساختِ همان مکان‌نما از «آخرین قطعه/برشِ مصرف‌شده». */
function spCursorOf_(no, slice, slices) {
  if (!no) return 0;
  if (!slices || slice >= slices) return no;          // این قطعه کامل شد
  return (no - 1) + (slice / 100);
}

/**
 * قطعهٔ بلند را به برش‌های قابل‌هضم می‌شکند، روی مرزِ بند و بعد جمله.
 * هیچ نویسه‌ای دور ریخته نمی‌شود.
 */
function sliceChunkText_(text, cap) {
  var t = String(text || '');
  if (t.length <= cap) return [t];
  var out = [], cur = '';
  var paras = t.split(/\n+/);
  for (var i = 0; i < paras.length; i++) {
    var pp = paras[i];
    while (pp.length > cap) {
      // بندِ غول‌پیکر: روی نزدیک‌ترین نقطهٔ پایانِ جمله پیش از سقف می‌بریم
      var cut = pp.lastIndexOf('. ', cap);
      if (cut < cap * 0.5) cut = pp.lastIndexOf('،', cap);
      if (cut < cap * 0.5) cut = cap;
      else cut += 1;
      if (cur) { out.push(cur); cur = ''; }
      out.push(pp.slice(0, cut));
      pp = pp.slice(cut);
    }
    if ((cur + '\n' + pp).length > cap && cur) { out.push(cur); cur = pp; }
    else cur = cur ? (cur + '\n' + pp) : pp;
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * قطعه‌های یک «قسمت» را از شمارهٔ مشخصی به بعد می‌خواند، تا سقفِ بودجهٔ متن.
 * خروجی: { chunks:[{no, range, text}], fromNo, toNo, more, chars, back:[{no, kind}], full }
 * مرزِ خروجی همیشه مرزِ یک «واحد» است (`chunkSlices_`)؛ `back` قطعه‌هایی است که درس نیستند (`backMatter_`).
 * `mayRefuse` برای قسمتِ دومِ همان پادکست است: اگر واحدِ اول در بودجهٔ مانده جا نشد، هیچ نمی‌دهد و `full` می‌گوید.
 *
 * ردیف‌های قطعه در شیت پراکنده‌اند، پس از فهرستِ ردیف‌های ثبت‌شده در رجیستری
 * استفاده می‌کنیم و ردیف‌ها را تک‌تک با شمارهٔ خودشان می‌خوانیم — نه یک بازهٔ
 * پیوسته که ردیف فایل‌های دیگر را هم بیاورد.
 */
var __hdrCache = null;

function readPartChunks_(partRec, fromNo, budget, fromSlice, minCharsOpt, mayRefuse) {
  fromSlice = fromSlice || 1;
  // کفِ طولِ متن. تولید کفِ چهل نویسه دارد (ردیفِ جمع‌بندی و متنِ نشانگر نباید
  // واردِ قسمت شود)، ولی داوری کفِ پایین‌تری می‌خواهد: مجموعه‌ای که همهٔ
  // قطعه‌هایش کوتاه‌اند باید داوری شود، نه اینکه «بی‌متن» شمرده شود و از راهِ
  // «مشکوک» واردِ نوبتِ درس‌نامه گردد.
  var minChars = Number(minCharsOpt) > 0 ? Number(minCharsOpt) : 40;
  var out = { chunks: [], fromNo: fromNo, toNo: fromNo - 1, more: false, chars: 0,
              toSlice: 0, toSlices: 0, back: [], full: false,
              total: Number(partRec.vals[SP.CHUNKS - 1]) || 0 };
  var srcTitle = String(partRec.vals[SP.SRC - 1] || '');
  var tabName = String(partRec.vals[SP.TAB - 1] || '');
  var src = null;
  for (var i = 0; i < CFG.SOURCES.length; i++) {
    if (CFG.SOURCES[i].title === srcTitle) { src = CFG.SOURCES[i]; break; }
  }
  if (!src) { out.error = 'منبع «' + srcTitle + '» پیدا نشد.'; return out; }

  var sh;
  try {
    // بازکردنِ یک شیتِ سی‌هزار‌ردیفی چند ثانیه طول می‌کشد. در یک دورِ داوری
    // پانزده بار همین کار تکرار می‌شد؛ با یک حافظهٔ کوچک در سطحِ اجرا، فقط
    // یک بار انجام می‌شود.
    var ss = openCached_(src.id);
    sh = ss.getSheetByName(tabName.split(' + ')[0]);
  } catch (e) { out.error = 'شیت باز نشد: ' + e.message; return out; }
  if (!sh) { out.error = 'تب «' + tabName + '» پیدا نشد.'; return out; }

  // سرستون‌ها و نگاشتِ ستون‌ها برای هر (شیت، تب) یک بار خوانده می‌شود.
  // بی این حافظه، یک دورِ داوریِ ۲۶۳ مجموعه‌ای نیمی از هزارویک فراخوانش را
  // خرجِ خواندنِ دوبارهٔ همان یک ردیفِ سرستون می‌کرد.
  var hk = String(src.id) + '\u0000' + String(tabName);
  if (!__hdrCache) __hdrCache = Object.create(null);
  var hit = Object.prototype.hasOwnProperty.call(__hdrCache, hk) ? __hdrCache[hk] : null;
  var width, c;
  if (hit) { width = hit.width; c = hit.cols; }
  else {
    width = Math.min(sh.getLastColumn(), 80);
    var headers = sh.getRange(1, 1, 1, width).getValues()[0];
    c = chunkTextCols_(headers);
    __hdrCache[hk] = { width: width, cols: c };
  }

  var rowNums = unpackRows_(String(partRec.vals[SP.ROWS - 1] || ''));
  if (!rowNums.length) { out.error = 'ردیفی برای این قسمت ثبت نشده.'; return out; }

  // یک خواندنِ پیوسته از کمترین تا بیشترین ردیف، بعد فقط ردیف‌های خودمان را
  // برمی‌داریم. این از صدها فراخوانیِ تک‌ردیفی خیلی سریع‌تر است.
  var minR = Math.min.apply(null, rowNums), maxR = Math.max.apply(null, rowNums);
  var span = maxR - minR + 1;
  if (span > 4000) span = 4000;
  var block = sh.getRange(minR, 1, span, width).getValues();
  var lo = 0;

  var idx = {};
  for (var r = 0; r < rowNums.length; r++) idx[rowNums[r]] = true;

  // شمارهٔ قطعه را از خودِ ردیف می‌خوانیم، نه از ترتیبِ فهرست — چون ممکن است
  // ردیف‌ها در شیت به‌هم‌ریخته باشند.
  var got = [];
  for (var b = 0; b < block.length; b++) {
    var rowNo = minR + b;
    if (!idx[rowNo]) continue;
    var no = parseInt(faDigits_(String(c.chunkNo >= 0 ? block[b][c.chunkNo] : '')), 10);
    if (!isFinite(no) || no <= 0) no = got.length + 1;
    got.push({ no: no, row: rowNo, raw: block[b] });
  }
  got.sort(function (x, y) { return x.no - y.no || x.row - y.row; });

  var hardCap = Math.round(budget * (CFG.SPECIAL_BUDGET_SLACK || 1.15));
  var stop = false;
  for (var g = 0; g < got.length && !stop; g++) {
    if (got[g].no < fromNo) continue;
    var bk = c.raw.length ? backMatter_(c.raw.map(function (k) { return String(got[g].raw[k - lo] || ''); }).join('\n')) : '';
    if (bk) { out.back.push({ no: got[g].no, kind: bk }); continue; }
    var parts = chunkTextOf_(got[g].raw, c, lo), text = parts.text;
    // ردیفِ جمع‌بندیِ پایانی («ترکیب از همه قطعات») متنِ درس نیست و عمداً
    // کنار گذاشته می‌شود: خواستهٔ صریح این بود که پادکست از دلِ خودِ قطعه‌ها
    // ساخته شود، نه از روی خلاصهٔ آخر.
    if (!text || text.length < minChars) continue;
    // صافیِ «ردیفِ نشانگر» هم کفِ هشتاد نویسه دارد؛ وقتی فراخوانَنده عمداً کفِ
    // پایین‌تری خواسته، فقط الگوهای نشانگر را می‌سنجیم نه طول را.
    if (minChars >= 40 && isStubRollup_({ body: text, summary: '', keyMessage: '' })) continue;
    if (minChars < 40 && STUB_PAT.test(text)) continue;

    var slices = chunkSlices_(parts);
    var startSlice = (got[g].no === fromNo) ? fromSlice : 1;
    if (startSlice > slices.length) continue;          // این قطعه قبلاً تمام شده
    var rng = c.range >= 0 ? String(got[g].raw[c.range] || '') : '';

    for (var si = startSlice; si <= slices.length;) {
      // واحد یا همه‌اش در این درس می‌آید یا هیچ‌چیزش (۲۴.۲) — نه متنش امروز و ترجمه‌اش فردا
      var end = si, len = 0;
      while (end <= slices.length && slices[end - 1].unit === slices[si - 1].unit) len += slices[end++ - 1].text.length;
      var haveMin = out.chunks.length >= CFG.SPECIAL_MIN_CHUNKS;
      // سقفِ سخت بر کفِ حداقلِ قطعه مقدم است، وگرنه سه قطعهٔ غول‌پیکر یک
      // پرامپتِ صدوشصت‌هزار نویسه‌ای می‌ساختند و پاسخِ مدل بریده برمی‌گشت.
      var over = out.chars + len > hardCap || (out.chars + len > budget && haveMin);
      // ته‌ماندهٔ یک قطعه به‌تنهایی درس نمی‌شود: تا وقتی دستمان خالی است، واحدِ بعدی با کمی اضافه هم می‌آید
      var poor = out.chars < budget * CFG.SPECIAL_POOR_RATIO && out.chars + len <= budget * CFG.SPECIAL_POOR_SLACK;
      if (out.chunks.length ? (over && !poor) || out.chunks.length + (end - si) > CFG.SPECIAL_MAX_CHUNKS
                            : over && mayRefuse) {
        out.more = true; out.full = !out.chunks.length; stop = true; break;
      }
      if (!out.chunks.length && out.back.length) out.fromNo = got[g].no;
      for (; si < end; si++) {
        out.chunks.push({ no: got[g].no, slice: si, slices: slices.length,
                          range: rng, text: slices[si - 1].text, row: got[g].row });
        out.chars += slices[si - 1].text.length;
        out.toNo = got[g].no; out.toSlice = si; out.toSlices = slices.length;
      }
    }
  }
  if (!out.more) {
    // پس از آخرین درس فقط نمایه و کتاب‌نامه مانده؟ پس این قسمت همین‌جا تمام است
    var isBack = {};
    out.back.forEach(function (b) { isBack[b.no] = 1; });
    for (var h = 0; h < got.length; h++) if (got[h].no > out.toNo && !isBack[got[h].no]) { out.more = true; break; }
  }
  return out;
}

// --------------------------------------------------- تعمیق از سایر شیت‌ها

/** واژه‌های کلیدیِ یک متن برای جست‌وجوی مکمل. */
function keyTerms_(text, n) {
  var t = txNorm(String(text || '')).replace(/[^؀-ۿa-z0-9 ]/g, ' ');
  var stop = { 'که': 1, 'این': 1, 'برای': 1, 'است': 1, 'های': 1, 'یک': 1, 'هست': 1,
               'هم': 1, 'ولی': 1, 'اما': 1, 'شما': 1, 'خود': 1, 'کنید': 1, 'میشه': 1,
               'میکنه': 1, 'باید': 1, 'وقتی': 1, 'چون': 1, 'اگر': 1, 'روی': 1, 'اون': 1,
               'اینجا': 1, 'دیگه': 1, 'خیلی': 1, 'الان': 1, 'قسمت': 1, 'دوره': 1 };
  var freq = Object.create(null);
  var w = t.split(/\s+/);
  for (var i = 0; i < w.length; i++) {
    var x = w[i];
    if (x.length < 4 || stop[x]) continue;
    freq[x] = (freq[x] || 0) + 1;
  }
  var arr = [];
  for (var k in freq) if (Object.prototype.hasOwnProperty.call(freq, k)) arr.push([k, freq[k]]);
  arr.sort(function (a, b) { return b[1] - a[1]; });
  return arr.slice(0, n || 18).map(function (p) { return p[0]; });
}

/**
 * جست‌وجوی مکمل در همهٔ تب‌های دسته — نه فقط ردیف‌های آخر.
 * نشانِ «استفاده در قسمت» (برنامهٔ متنوع) این‌جا هیچ اثری ندارد؛ خواستهٔ صریح
 * همین بود. نشانِ درس‌نامه هم مانع نیست: استفادهٔ دوباره برای پیوند دادن مجاز است،
 * ولی آیتمی که تازه است ترجیح داده می‌شود تا تکرار نشود.
 */
function enrichFor_(hub, terms, excludeFileIds, want) {
  var need = {}, i;
  for (i = 0; i < terms.length; i++) need[terms[i]] = true;
  var skip = Object.create(null);
  for (i = 0; i < (excludeFileIds || []).length; i++) skip[String(excludeFileIds[i])] = true;

  // نقشهٔ «کدام فایل جزوِ کدام مجموعهٔ آموزشی است». لازم است تا در متن بتوان
  // گفت این مکمل از کدام دوره آمده — خواستهٔ صریحِ بند شانزدهم.
  var ofSeries = Object.create(null);
  try {
    var pAll = readSeriesParts_(hub), rAll = readSeriesReg_(hub);
    for (var q = 0; q < pAll.rows.length; q++) {
      var k = String(pAll.rows[q].vals[SP.KEY - 1]);
      var rr = rAll.byKey[k];
      ofSeries[String(pAll.rows[q].vals[SP.FILE - 1])] =
        rr ? String(rr.vals[SC.NAME - 1] || k) : k;
    }
  } catch (eOs) {}

  var hits = [];
  var cats = TAXONOMY.map(function (t) { return t.title; }).concat([MISC_TITLE]);
  for (var ci = 0; ci < cats.length; ci++) {
    var sh = hub.getSheetByName(cats[ci]);
    if (!sh || sh.getLastRow() < 2) continue;
    var last = sh.getLastRow();
    var vals;
    try { vals = sh.getRange(2, 1, last - 1, HUB_HEADERS.length).getValues(); }
    catch (e) { continue; }
    for (var r = 0; r < vals.length; r++) {
      var v = vals[r];
      var fid = String(v[COL.ID - 1] || '');
      if (!fid || skip[fid]) continue;
      var hay = txNorm([v[COL.TOPIC - 1], v[COL.MSG - 1], v[COL.SUMMARY - 1],
                        v[COL.BODY - 1], v[COL.SUB - 1]].join(' '))
                  .replace(/[^؀-ۿa-z0-9 ]/g, ' ');
      var score = 0;
      for (var t2 = 0; t2 < terms.length; t2++) {
        if (hay.indexOf(terms[t2]) !== -1) score++;
      }
      if (score < CFG.SPECIAL_ENRICH_MIN_SCORE) continue;
      var usedSp = String(v[COL.SP_EP - 1] || '');
      hits.push({
        id: fid, cat: cats[ci], row: r + 2, score: score,
        kind: String(v[COL.KIND - 1] || 'ویدیو'),
        topic: String(v[COL.TOPIC - 1] || ''), msg: String(v[COL.MSG - 1] || ''),
        summary: String(v[COL.SUMMARY - 1] || ''), body: String(v[COL.BODY - 1] || ''),
        link: String(v[COL.LINK - 1] || ''), parts: String(v[COL.PARTS - 1] || ''),
        usedSpecial: usedSp,
        fromSeries: ofSeries[fid] || '',
        // آیتمی که قبلاً در درس‌نامه آمده کنار گذاشته نمی‌شود، فقط عقب‌تر می‌ایستد
        rank: score - (usedSp ? 1.5 : 0)
      });
    }
  }
  hits.sort(function (a, b) { return b.rank - a.rank; });
  var N = want || CFG.SPECIAL_ENRICH;
  // گذرِ اول: از هر فایل یک بار، با رعایتِ تنوعِ نوع
  var seen = {}, out = [], byKind = {}, cap = Math.ceil(N / 2);
  for (var h = 0; h < hits.length && out.length < N; h++) {
    var it = hits[h];
    if (seen[it.id]) continue;
    if ((byKind[it.kind] || 0) >= cap) continue;
    seen[it.id] = true;
    byKind[it.kind] = (byKind[it.kind] || 0) + 1;
    out.push(it);
  }
  // گذرِ دوم: اگر آرشیو یک‌نوع باشد (مثلاً همه‌اش ویدیو)، سهمیهٔ تنوع نباید
  // باعث شود نصفِ موادِ مکمل بی‌دلیل کنار بمانند.
  for (var h2 = 0; h2 < hits.length && out.length < N; h2++) {
    if (seen[hits[h2].id]) continue;
    seen[hits[h2].id] = true;
    out.push(hits[h2]);
  }
  return out;
}

/**
 * عبارت‌هایی که یعنی «این از خودِ درس نیست» — روی متنِ `txNorm`شده (بی اعراب، نیم‌فاصله ⇒ فاصله، بی نشانه).
 * وارسیِ افشا روی همین‌ها تکیه می‌کند: مدل باید هر جا از موادِ مکمل استفاده می‌کند، در همان بخش یکی از این‌ها را بگوید.
 *
 * ۲۴.۱: تا ۲۴.۰ فقط واژه‌به‌واژهٔ «خارج از درس» و چند عبارتِ ثابت شناخته می‌شد. دادهٔ نه درس (۸۵ تا ۱۳۱): نویسنده شش بار از موادِ
 * مکمل گفته و **هر شش بار اعلامش کرده بود**، و این سنجه سه تایش را «بی‌اعلام» دید — «… در دوره چگونه آن را حل کنیم خارج از **این**
 * درس» (۱۳۱)، «… در آرشیو عمومی که به درس می‌افزایم» (۱۲۸)، «این نکته را از یک ویدیوی آرشیوِ عمومی … اضافه می‌کنم» (۱۱۸). حتی
 * نمونه‌ای که خودِ پرامپت یادش می‌دهد («که بخشی از **این** درس نیست») رد می‌شد. نتیجه یافتهٔ «جدی»ِ دروغ بود، پیوستِ «موادِ مکمل»ِ
 * خالی، و موردی که گفته شده بود ولی «استفاده‌نشده» می‌ماند. (مرزِ پایانِ واژه عمدی است: «خارج از درستیِ گزاره» اعلام نیست.)
 */
var OUTSIDE_PAT = new RegExp(' (?:' + [
  '(?:خارج|بیرون) از (?:(?:این|همین|خود|متن|محتوای|اصلی) )*(?:درس|کتاب|جلسه)(?= |$)',
  '(?:در|جزو|جزء|بخشی از) (?:(?:این|همین|خود|متن) )*(?:درس|کتاب|جلسه) (?:نیامده|نیست|نبود)',
  '(?:از|در|طبق) (?:[^ ]+ ){0,5}?آرشیو',
  '(?:از|طبق) (?:یک |یکی از )?منبعی? دیگر',
  'از (?:یک )?دوره ?[ٔی]? ?دیگر',
  'به (?:این |همین )?درس (?:می ?افزا|اضافه)',
  'برای تکمیل', 'برای تعمیق', 'مدرس این را نگفته'
].join('|') + ')');

/**
 * «روخوانی» را می‌گیرد: چه سهمی از پنج‌گانه‌های واژگانیِ یک بخش، عیناً در
 * متنِ خامِ قطعه‌ها هم هست؟ نقل‌قولِ درست چند پنجره همپوشانی دارد؛ کپیِ
 * کلمه‌به‌کلمه، تقریباً همه را. سنجهٔ وفاداری این را نمی‌گرفت — آن‌جا فقط
 * «آیا این نقل‌قول در منبع هست؟» پرسیده می‌شود، و کپی همیشه هست.
 */
function verbatimRatio_(narration, sourceText) {
  var w = compactWords_(narration).split(' ').filter(Boolean);
  if (w.length < 40) return 0;
  var src = compactWords_(sourceText);
  var win = 5, total = 0, hit = 0;
  // نمونه‌برداری با گام، تا روی متنِ چندهزارواژه‌ای هم سریع بماند
  var step = Math.max(1, Math.floor((w.length - win) / 120));
  for (var i = 0; i + win <= w.length; i += step) {
    total++;
    if (src.indexOf(w.slice(i, i + win).join(' ')) !== -1) hit++;
  }
  return total ? hit / total : 0;
}

// ------------------------------------------------------------- پرامپت

var SPECIAL_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    hook: { type: 'string' },
    recap: { type: 'string' },
    goal: {
      type: 'object',
      properties: {
        problem: { type: 'string' },      // چه مشکلی را حل می‌کند
        behavior: { type: 'string' },     // چه کاری را متفاوت انجام بدهم
        message: { type: 'string' }       // پیام اصلی در یک جمله
      },
      required: ['problem', 'behavior', 'message']
    },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string' },
          narration: { type: 'string' },
          tone: { type: 'string' },
          chunkNos: { type: 'array', items: { type: 'string' } },
          enrichIds: { type: 'array', items: { type: 'string' } },
          mustSee: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                source: { type: 'string' },
                where: { type: 'string' },
                why: { type: 'string' },
                benefit: { type: 'string' }
              },
              required: ['source', 'why']
            }
          }
        },
        required: ['heading', 'narration', 'tone']
      }
    },
    outro: { type: 'string' },
    summary: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
    coverage: { type: 'string' }
  },
  required: ['title', 'hook', 'goal', 'sections', 'outro', 'summary']
};

/** برچسبِ کوتاهِ یک مادهٔ مکمل در پرامپت — «E1»، «E2»، … (۸.۵۵). */
function specialEnrichLabel_(i) { return 'E' + (Number(i) + 1); }

/**
 * `enrichIds`ِ هر بخش را از برچسب به شناسهٔ واقعی برمی‌گرداند. شناسهٔ واقعیِ آشنا
 * (پاسخی که از نسخهٔ قبلیِ پرامپت آمده) هم پذیرفته می‌شود؛ ناشناخته دور ریخته
 * می‌شود — همان قاعدهٔ `scrubSourceIds_`: شناسهٔ ساختگی جدولِ منبع را بی‌صدا خالی
 * می‌کرد.
 */
function specialEnrichIdsBack_(ep, enrich) {
  var known = Object.create(null);
  for (var k = 0; k < (enrich || []).length; k++) known[String(enrich[k].id)] = true;
  for (var i = 0; i < ((ep && ep.sections) || []).length; i++) {
    var sec = ep.sections[i] || {};
    var ids = sec.enrichIds || [], out = [];
    for (var j = 0; j < ids.length; j++) {
      var v = String(ids[j] || '').trim();
      var m = v.match(/^[Ee]\s*([0-9۰-۹]+)$/);
      if (m) {
        var n = parseInt(faDigits_(m[1]), 10);
        if (n >= 1 && n <= (enrich || []).length) v = String(enrich[n - 1].id);
        else continue;
      }
      if (known[v] && out.indexOf(v) === -1) out.push(v);
    }
    sec.enrichIds = out;
  }
  return ep;
}

/**
 * کدام بخش‌ها واقعاً از یک ارجاعِ میان‌مجموعه‌ای استفاده کرده‌اند (۸.۵۵).
 *
 * تا ۸.۵۴ ارجاعی که `atHeading`ش با هیچ سرتیتری نمی‌خواند به **همهٔ** بخش‌ها
 * اِسناد داده می‌شد («کم‌سنجیدن از پرگیری بی‌ضررتر است»). نتیجه برعکس بود: درسِ ۶۰
 * سه ارجاع داشت که هر کدام در یک بخش گفته شده بود (۰، ۳، ۴)، و داور به بخش‌های
 * ۱، ۲ و ۵ گفته شد «این بخش از ارجاع به مصباح ساخته شده» — و «پیوندِ ساختگی» زد.
 * سنجهٔ محتوا دو روز «ایرادِ مزمن» بود، برای اِسنادی که خودِ کد ساخته بود.
 *
 * حالا: بخشی که نامِ مجموعهٔ مرجع (بیشترِ واژه‌هایش) در متنش هست؛ وگرنه همان
 * سرتیتر؛ وگرنه هیچ بخشی — ارجاعِ بی‌جا، منبعِ هیچ بخشی نیست.
 *
 * ۲۳.۳: «نام» یعنی نامِ گفتاری، با همان سنجهٔ `bridgeVerify_` (`bridgeNamer_`). «Audi (2011) …» در هیچ متنِ فارسی‌ای نیست،
 * پس ارجاعِ آئودی به هیچ بخشی نمی‌چسبید. نامی که واژهٔ ویژه‌ای ندارد همان سنجهٔ پیشین را می‌گیرد. سرتیترِ ارجاعِ گفته‌شده
 * همیشه جزوِ جواب است (همان‌جا سنجیده شده)؛ `namedOnly` برای ارجاعِ نیامده است: فقط بخشی که نام می‌بَرد.
 */
function specialBridgeSecs_(ep, blg, curName, others, namedOnly) {
  var norm = function (t) {
    try { t = txNorm(stripTashkil_(String(t || ''))); } catch (e) { t = String(t || '').toLowerCase(); }
    return ' ' + t.replace(/[‌‏‎]/g, ' ').replace(/[^ء-ۿa-z0-9]+/g, ' ')
                  .replace(/\s+/g, ' ').trim() + ' ';
  };
  var shown = String((blg && blg.seriesName) || ''), says = null;
  try {
    shown = bridgeShown_(blg);
    says = bridgeNamer_(shown, curName, others, bridgeSents_(specialNarration_(ep)).n);
  } catch (eNm) { says = null; }
  var name = norm(shown);
  var toks = name.trim().split(' ').filter(function (w) { return w.length >= 3; });
  var need = Math.max(1, Math.ceil(toks.length * 0.6));
  var out = [], secs = (ep && ep.sections) || [];
  for (var i = 0; i < secs.length && toks.length; i++) {
    if (says && says.sure) {
      if (bridgeSents_(secs[i].narration).n.some(says)) out.push(i);
      continue;
    }
    var nar = norm(secs[i].narration);
    if (name.trim() && nar.indexOf(name) !== -1) { out.push(i); continue; }
    var hit = 0;
    for (var t = 0; t < toks.length; t++) if (nar.indexOf(' ' + toks[t] + ' ') !== -1) hit++;
    if (hit >= need) out.push(i);
  }
  if (!namedOnly) {
    var at = -1;
    try { at = bridgeSectionIndex_(ep, blg && blg.atHeading); } catch (eAt) { at = -1; }
    if (at >= 0 && out.indexOf(at) === -1) out.push(at);
  }
  return out;
}

/**
 * ارجاع‌های یک درس به شکلِ منبع برای سنجهٔ محتوا: `{items, bySec:{شمارهٔ بخش: [شناسه]}}` (۷٫۰۷ و ۲۳.۳؛ چرایش در
 * `produceSpecialEpisode`). ارجاعِ گفته‌شده به بخش‌هایی می‌چسبد که از آن گفته‌اند؛ ارجاعِ «نیامده» فقط به بخشی که آن مجموعه را
 * نام می‌بَرد و منبعِ گفته‌شده‌ای از آن ندارد.
 */
function specialBridgeSources_(ep, used, missed, curName) {
  var out = { items: [], bySec: Object.create(null) }, has = Object.create(null);
  var said = used || [], all = said.concat(missed || []);
  all.forEach(function (b, n) {
    var told = n < said.length, id = 'BRIDGE' + n;
    var others = all.filter(function (x) { return x.seriesName !== b.seriesName; }).map(bridgeShown_);
    var at = specialBridgeSecs_(ep, b, curName, others, !told).filter(function (s) {
      return told || !has[b.seriesName + '§' + s];
    });
    if (!at.length) return;
    out.items.push({
      id: id, topic: 'ارجاع به مجموعهٔ «' + bridgeShown_(b) + '»',
      msg: 'آن مجموعه گفته: ' + String(b.claim || ''), summary: String(b.relation || ''),
      body: (b.chapter ? 'فصل: ' + b.chapter + '\n' : '') +
            (b.quote ? 'عینِ متنِ آن کتاب: «' + b.quote + '»\n' : '') +
            'متنِ پیشنهادی به نویسنده: ' + String(b.say || '')
    });
    at.forEach(function (s) {
      if (told) has[b.seriesName + '§' + s] = 1;           // دو ارجاعِ نیامده به یک کتاب: هر دو، چون معلوم نیست حرفِ کدام است
      out.bySec[s] = (out.bySec[s] || []).concat([id]);
    });
  });
  return out;
}

function buildSpecialPrompt_(ctx) {
  var L = [];
  L.push('تو نویسنده و سردبیرِ یک برنامهٔ رادیوییِ آموزشیِ فارسی به نام «' +
         CFG.SPECIAL_SHOW_NAME + '» هستی — ' + CFG.SPECIAL_TAGLINE + '.');
  L.push('این قسمت دربارهٔ مجموعهٔ آموزشیِ «' + ctx.seriesName + '» است.');
  L.push('');

  if (ctx.orders && ctx.orders.length) {
    L.push(instructionBlock_(ctx.orders,
      'اصلاح‌هایی که بازبینِ قسمتِ قبل خواسته (این‌ها قاعدهٔ سخت‌اند و بر همهٔ قاعده‌های زیر مقدم‌اند):'));
  }

  L.push('══ قاعده‌های سختِ این برنامه ══');
  L.push('۱) وفاداری مطلق به محتوای درس. حق نداری نصیحت کنی، برداشت شخصی اضافه کنی، ' +
         'یا چیزی بگویی که در متنِ قطعه‌ها نیست. اگر مدرس چیزی نگفته، تو هم نگو.');
  L.push('۲) روخوانی نکن. متنِ قطعه‌ها را کلمه‌به‌کلمه پشت سر هم نچین؛ آن‌ها را به یک ' +
         'روایتِ آموزشیِ پیوسته تبدیل کن که همان مطالب را با زبانِ گفتار می‌آموزد.');
  L.push('۳) خلاصه هم نکن. هیچ مفهوم، مثال، عدد، تعریف یا استدلالی نباید از دست برود. ' +
         'اگر مجبوری بین «کوتاه‌تر شدن» و «کامل ماندن» یکی را انتخاب کنی، کامل ماندن مقدم است.');
  L.push('۴) ترتیبِ آموزشیِ خودِ درس را حفظ کن. مفهومی را پیش از مقدمه‌اش نگو.');
  L.push('۵) عدد و اصطلاح و نامِ ابزار را دقیقاً همان‌طور که در متن است بیاور — ' +
         'مقدارشان را عوض نکن و گرد نکن. (فقط شکلِ نوشتنشان با حروف است، نه با رقم؛ ' +
         'پایین‌تر توضیح داده شده.)');
  L.push('۶) هیچ توصیهٔ مالی و سرمایه‌گذاری و سیگنالی نده، حتی اگر درس دربارهٔ بازار باشد. ' +
         'فقط مفهومِ آموزشی را منتقل کن.');
  L.push('۷) تفسیرِ بی‌مبنا ممنوع: انگیزه، احساس یا زمینه‌ای که مدرس نگفته را به او و ' +
         'به محتوا نسبت نده. توصیف از متن، نه روایتِ خودساخته.');
  L.push('۸) در متنِ گفتار هیچ لینک، شناسهٔ فایل یا نامِ فایلِ حرف‌وعددی نیاور — منبع را ' +
         'با نامِ آدم‌فهم بگو؛ شناسه فقط در فیلدهای ساخت‌یافته (chunkNos، enrichIds، ' +
         'mustSee.source) می‌نشیند.');
  L.push('۹) مشاهدهٔ ضروری: اگر جایی از درس را صوت و متن نمی‌توانند کامل منتقل کنند ' +
         '(نمودار، حرکتِ تصویری، جدول، فرمولِ روی تخته...)، در فیلد mustSee همان بخش ' +
         'ثبت کن: source شناسه یا شمارهٔ همان قطعه؛ where جای دقیق — بازهٔ زمانی یا ' +
         'صفحه — فقط از روی فیلدِ «بازه»ی خودِ همان قطعه که در سرصفحه‌اش آمده؛ بازه را ' +
         'هرگز از خودت نساز؛ why چرا دیدنش ضروری است؛ benefit دیدنش چه می‌دهد. ' +
         'و در متنِ همان بخش (یا در پایان‌بندی، هر کدام طبیعی‌تر است) با لحنِ مناسبِ یک ' +
         'مدرس، همین دعوت و دلیلش را به زبانِ گفتار بگو — بی شناسه و بی لینک. ' +
         'تا می‌شود متن را بی‌نیازکننده بنویس؛ mustSee فقط برای جایی که واقعاً نمی‌شود.');
  L.push('');

  L.push('══ آنچه باید در قسمت روشن شود (علاوه بر خودِ درس) ══');
  L.push('در فیلد goal این سه را از دلِ همین متن دربیاور و در متنِ روایت هم جایشان بده:');
  L.push('• problem — این آموزش قرار است چه مشکلی را حل کند یا چه مهارتی اضافه کند؟');
  L.push('• behavior — مدرس انتظار دارد شنونده در پایان چه کاری را متفاوت از قبل انجام بدهد؟');
  L.push('• message — ایدهٔ مرکزیِ این بخش از آموزش در یک جمله چیست؟');
  L.push('این‌ها باید از خودِ متن استخراج شوند، نه از دانشِ عمومیِ تو.');
  L.push('');

  if (ctx.recapText) {
    L.push('══ قسمت‌های قبلیِ همین مجموعه ══');
    L.push(ctx.recapText);
    L.push('در فیلد recap یک مرورِ کوتاه (سه تا پنج جمله) بنویس که شنونده رشتهٔ کار را ' +
           'گم نکند: تا اینجا چه گفته شد و امروز از کجا ادامه می‌دهیم. اگر این قسمتِ اول ' +
           'است، recap را خالی بگذار.');
    L.push('');
  } else {
    L.push('این قسمتِ اولِ این مجموعه است. فیلد recap را خالی بگذار و به‌جایش در قلاب، ' +
           'خودِ مجموعه را کوتاه معرفی کن.');
    L.push('');
  }

  L.push('══ متنِ درس — همین‌ها مادهٔ خامِ قسمت‌اند ══');
  for (var cv = 0; cv < ctx.covers.length; cv++) {
    var cvr = ctx.covers[cv];
    L.push('• قسمت ' + cvr.partSeq + 'ـمِ مجموعه («' + cvr.partName + '») — قطعهٔ ' +
           cvr.fromNo + ' تا ' + cvr.toNo + ' از ' + cvr.totalChunks +
           (cvr.more ? ' (بقیه‌اش در قسمت‌های بعد)' : ' (این قسمتِ درس همین‌جا تمام می‌شود)'));
  }
  if (ctx.covers.length > 1) {
    L.push('این قسمتِ پادکست ' + ctx.covers.length + ' قسمتِ درس را با هم پوشش می‌دهد. ' +
           'ترتیبشان را حفظ کن و در متن روشن بگو کِی از یک درس به درسِ بعدی می‌رویم.');
  }
  L.push('شماره‌ها را در chunkNos به‌شکلِ رشتهٔ رقمِ لاتین بنویس («۳» را «3»).');
  L.push('قطعه‌ها با شمارهٔ پیوستهٔ ۱ تا ' + ctx.chunks.length + ' آمده‌اند. در chunkNos ' +
         'همین شماره‌های پیوسته را بنویس، نه شمارهٔ اصلیِ قطعه.');
  L.push('');
  for (var i = 0; i < ctx.chunks.length; i++) {
    var c = ctx.chunks[i];
    L.push('--- قطعهٔ ' + c.idx +
           (ctx.covers.length > 1 ? ' | از قسمت ' + c.partSeq : '') +
           ' | شمارهٔ اصلی ' + c.no +
           (c.slices > 1 ? '، برش ' + c.slice + ' از ' + c.slices : '') +
           (c.range ? '، ' + c.range : '') + ' ---');
    // متنِ آرشیو نباید بتواند جداکنندهٔ خودِ پرامپت را جعل کند
    L.push(String(c.text).replace(/---\s*قطعهٔ/g, '— قطعهٔ').replace(/^══/gm, '=='));
    L.push('');
  }

  if (ctx.enrich && ctx.enrich.length) {
    L.push('══ مواد مکمل — خارج از درس ══');
    L.push('این‌ها از فایل‌های دیگرِ آرشیو آمده‌اند و جزوِ این درس نیستند. برای تعمیق و ' +
           'تکمیل می‌توانی از آن‌ها استفاده کنی، ولی هر جا استفاده کردی باید در همان جمله ' +
           'صریح بگویی که این توضیح خارج از درس است و برای تکمیل آمده — مثلاً: ' +
           '«این نکته در خودِ درس نیامده؛ از یک منبع دیگرِ آرشیو اضافه‌اش می‌کنم…».');
    L.push('اجباری نیست همه‌شان را به کار ببری؛ فقط آن‌هایی که واقعاً به مطلبِ همین قطعه‌ها ' +
           'مربوط‌اند. شناسهٔ هر کدام را که به کار بردی در enrichIds همان بخش بنویس.');
    /* شناسهٔ واقعیِ فایل به نویسنده نشان داده نمی‌شود (۸.۵۵): درسِ ۶۰ آن را به حروف
       خواند («با شناسهٔ نوزده ال یو»). برچسبِ کوتاهِ E1… می‌بیند و کد برمی‌گرداندش
       (`specialEnrichIdsBack_`). */
    for (var e = 0; e < ctx.enrich.length; e++) {
      var x = ctx.enrich[e];
      L.push('- شناسه: ' + specialEnrichLabel_(e) + ' | نوع: ' + x.kind + ' | دسته: ' + x.cat +
             (x.fromSeries ? ' | از مجموعهٔ آموزشیِ «' + x.fromSeries + '»' : ' | از آرشیو عمومی') +
             ' | موضوع: ' + String(x.topic).slice(0, 120) +
             ' | پیام: ' + String(x.msg).slice(0, 200) +
             ' | خلاصه: ' + String(x.summary).slice(0, 400));
    }
    L.push('اگر مکملی از یک مجموعهٔ آموزشیِ دیگر آمده، همان‌جا نامِ آن مجموعه را هم بگو: ' +
           '«این را از دورهٔ فلان می‌آورم، که بخشی از این درس نیست».');
    L.push('');
  }

  /* پیش از «ساختار خروجی»: نویسنده باید نسبت‌ها را بداند وقتی دارد بخش‌ها
     را می‌چیند، نه بعد از آنکه ساختار را بست. */
  if (ctx.bridgeBlock) { L.push(ctx.bridgeBlock); L.push(''); }
  L.push('══ ساختار خروجی ══');
  L.push('• title: عنوانِ این قسمت. نامِ مجموعه در آن نیاید (خودش جداگانه می‌آید).');
  L.push('• hook: آغازِ برنامه. با نامِ برنامه شروع کن: «' + CFG.SPECIAL_SHOW_NAME + '»، ' +
         'بعد ' + ctx.when.spoken + ' را بگو، بعد بگو امروز از کدام مجموعه و کدام قسمتش ' +
         'حرف می‌زنیم.');
  L.push('• recap: مرورِ قسمت‌های قبل (اگر هست).');
  L.push('• sections: حدود ' + CFG.SPECIAL_SECTIONS + ' بخش. هر بخش:');
  L.push('   heading (عنوان کوتاه)، narration (متنِ گفتار — بلند و کامل)، ' +
         'tone (دستور اجرا برای گوینده)، chunkNos (شمارهٔ قطعه‌هایی که این بخش از آن‌ها ' +
         'آمده)، enrichIds (شناسهٔ موادِ مکملِ به‌کاررفته).');
  /* ══ قسمتِ ۲۷: بلوکِ ارجاع در پرامپت بود و نویسنده کاملاً نادیده‌اش گرفت ══
     در کلِ متنِ نوشته‌شده نامِ مجموعهٔ مرجع یک بار هم نیامد. بلوک جای درستی
     هم داشت (پیش از «ساختار خروجی»)؛ آنچه نبود، یک خط در همان‌جایی بود که
     مدل بخش‌ها را می‌سازد. تکرارِ خواسته در محلِ اجرا، خواهشِ دوباره نیست —
     جای دیگری است. */
  if (ctx.bridgeBlock) {
    L.push('   **و اگر بالا برای این بخش ارجاعی تعیین شده، آن ارجاع باید در ' +
           'narration همین بخش بیاید** — یک بندِ کامل، با نامِ صریحِ آن مجموعه. ' +
           'بخشی که ارجاع دارد، بی ارجاع تحویل داده نمی‌شود.');
  }
  L.push('• outro: پایان. اگر قطعه‌های این قسمت تمام نشده، بگو ادامه‌اش در قسمت بعد می‌آید.');
  L.push('• summary: خلاصهٔ سه چهار جمله‌ایِ همین قسمت، برای مرورِ قسمت بعد.');
  L.push('• tags: شش تا ده برچسبِ دقیقِ فارسی برای جست‌وجو — نامِ مجموعه، موضوع، ' +
         'ابزار و مفهوم‌های اصلی. بدون علامت #.');
  L.push('• coverage: در یک جمله بگو این قسمت دقیقاً چه بخشی از مجموعه را پوشش داد.');
  L.push('');
  L.push('══ نوشتنِ متنِ گفتار ══');
  L.push('• متن باید «گفتنی» باشد، نه «خواندنی». جمله‌ها کوتاه، فعل‌ها ساده.');
  L.push('• هیچ رقمی به‌شکل عدد ننویس؛ همه را با حروفِ فارسی بنویس — ولی مقدارش را ' +
         'دقیقاً همان که در متنِ درس است نگه دار («۱۴٫۵ درصد» ← «چهارده و نیم درصد»).');
  L.push('• هیچ حرف یا واژهٔ لاتین ننویس؛ اصطلاح خارجی را با تلفظِ فارسیِ رایجش بنویس.');
  L.push('• هیچ نشانهٔ مارک‌داون، بولت، شماره‌گذاری یا عنوانِ داخل متن نگذار.');
  L.push('• کسرهٔ اضافه را در ترکیب‌های اضافی با «ـِ» بنویس تا گوینده درست بخواند.');
  L.push('• هیچ جمله‌ای بیش از ' + CFG.MAX_SENTENCE_WORDS + ' واژه نباشد.');
  L.push('• نویسه‌های عربی (ي، ك، ة) به کار نبر؛ معادل فارسی بنویس.');
  L.push('• طولِ مجموعِ متن باید حدود ' + Math.round(specialTargetMin_() * speechWpm_()) +
         ' واژه باشد (' + specialTargetMin_() + ' دقیقه گفتار).');
  // سقفِ سخت لازم است چون هدفِ واژه‌ای را مدل مرتب رد می‌کند، و متنِ بلندتر یعنی
  // هم فایلِ سنگین‌تر، هم جای بیشتر برای پُرکردن و حرفِ اضافه.
  //
  // ۶٫۷۵: خطِ قبلی «کوتاه‌تر ایرادی ندارد» می‌گفت — یعنی صریحاً اجازهٔ
  // کوتاه‌نویسی. قسمتِ ۲۵ با همین اجازه ۴۶٪ هدف درآمد. سقف و کف هر دو باید
  // گفته شوند، و هر دو در کد هم نگهبان دارند (specialCondense_/specialExpand_).
  L.push('• سقفِ سخت: از ' + specialMaxChars_() + ' نویسه بیشتر نشود — بلندتر یعنی ' +
         'درس کِش آمده است.');
  L.push('• کفِ سخت: از ' + Math.round(specialMaxChars_() *
           ((Number(CFG.SPECIAL_FLOOR_RATIO) > 0 ? Number(CFG.SPECIAL_FLOOR_RATIO) : 0.75))) +
         ' نویسه کمتر نشود. کوتاه‌تر یعنی منبع را فشرده گفته‌ای: مفهوم‌ها نام ' +
         'برده شده‌اند ولی باز نشده‌اند. هر تعریف، مثال، تمایز و گامِ استدلالی که ' +
         'در قطعه‌ها هست باید در متن هم باشد — مگر منبع واقعاً بیش از این نداشته باشد.');
  L.push('• پیوندِ میان بخش‌ها را با عبارت‌های کلیشه‌ای نساز. اگر پیوندی نیست، ساده رد شو.');
  return L.join('\n');
}

// ------------------------------------------------------------- تولید

/** پوشهٔ ریشهٔ هر برنامه، یک بار ساخته و بعد پیدا می‌شود. */
function showFolder_(name) {
  var root = DriveApp.getFolderById(CFG.OUTPUT_FOLDER_ID);
  var it = root.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return root.createFolder(name);
}

/** شمارهٔ پوشه: دو رقمی با صفرِ پیشرو، ولی ۱۰۰ به بالا کامل — «123»، نه «23». */
function seriesFolderNo_(n) {
  var x = Number(n) || 0;
  return x > 99 ? String(x) : ('00' + x).slice(-2);
}

/** نامِ امنِ پوشه از یک دسته (نویسه‌های ممنوعِ درایو پاک می‌شوند). */
function safeFolderName_(s) {
  return String(s || '').replace(/[\/\\:*?"<>|]/g, '·').replace(/\s+/g, ' ').trim().slice(0, 60);
}

/**
 * پوشهٔ یک دسته، زیرِ ریشهٔ «درس‌نامه»: «درس‌نامه/‏<دسته>‏».
 * دستهٔ خالی یا «متفرقه» (یعنی هنوز دسته‌ای تعیین نشده) به خودِ ریشه می‌رود تا
 * پوشه‌ها بی‌جهت جابه‌جا نشوند تا وقتی دستهٔ واقعی معلوم شود.
 */
/**
 * دستهٔ یک قسمتِ درس‌نامه برای **تصمیم** (لحنِ بخش‌ها، سبکِ تصویر، جزوه، متنِ یوتیوب) — ۱۲.۶.
 * قسمتِ ساخته‌شده از ۱۲.۶ `seriesCatT` دارد: دستهٔ دستی یا خالی، و خالی یعنی خنثی. قسمتِ پیش از آن همان عبارتِ پیشین را
 * می‌گیرد (`order`: 'sc' = seriesCat||cat، 'cs' = cat||seriesCat) — چون صدا و زمان‌بندیِ ویدئوی آن قسمت با همان دسته
 * ساخته شده و ساختِ دوبارهٔ تکه‌ها باید عیناً همان دربیاید؛ وگرنه زمان‌های تصویر از صدا جدا می‌شد.
 */
function specialCatOf_(meta, order) {
  if (!meta) return '';
  if (Object.prototype.hasOwnProperty.call(meta, 'seriesCatT')) return String(meta.seriesCatT || '');
  return String((order === 'cs' ? (meta.cat || meta.seriesCat) : (meta.seriesCat || meta.cat)) || '');
}

function seriesCatFolder_(cat) {
  var root = showFolder_(CFG.SPECIAL_FOLDER);
  var c = String(cat || '').trim();
  if (!c || c === MISC_TITLE) return root;
  var nm = safeFolderName_(c);
  if (!nm) return root;
  var it = root.getFoldersByName(nm);
  return it.hasNext() ? it.next() : root.createFolder(nm);
}

/** پوشهٔ شماره‌دارِ یک مجموعه، زیرِ دستهٔ خودش. */
function seriesFolder_(reg, rec) {
  var have = String(rec.vals[SC.FOLDER - 1] || '');
  if (have) {
    try { return DriveApp.getFolderById(have); } catch (e) {}
  }
  // زیرِ پوشهٔ دستهٔ خودش ساخته می‌شود؛ دسته و شمارهٔ دستیِ شما هر دو از
  // همان اولین ساخت اثر می‌گذارند، نه فقط در اصلاحِ بعدی.
  /* ۱۲.۶: پوشهٔ مجموعهٔ **تازه** زیرِ دستهٔ دستی (یا ریشه)، نه دستهٔ خودکار — مجموعه‌های موجود پوشه دارند و این خط به آن‌ها
     نمی‌رسد؛ جابه‌جاییِ پوشهٔ موجود فقط با تنظیمِ دستیِ خودِ او (`applyManualSeriesPast_`). */
  var root = seriesCatFolder_(seriesCatTrusted_(rec.vals));
  var moF = seriesMOrder_(rec.vals);
  var order = isFinite(moF) ? moF : (Number(rec.vals[SC.ORDER - 1]) || (reg.rows.length + 1));
  var nm = seriesFolderNo_(order) + ' — ' + String(rec.vals[SC.NAME - 1] || rec.key).slice(0, 70);
  var it = root.getFoldersByName(nm);
  var f = it.hasNext() ? it.next() : root.createFolder(nm);
  rec.vals[SC.FOLDER - 1] = f.getId();
  try { reg.sheet.getRange(rec.row, SC.FOLDER, 1, 1).setValue(f.getId()); } catch (e2) {}
  return f;
}

/** مرورِ قسمت‌های قبلیِ همین مجموعه، از ستون «داستان تا اینجا». */
function recapTextOf_(rec) {
  var story = String(rec.vals[SC.STORY - 1] || '').trim();
  if (!story) return '';
  var lines = story.split('\n').filter(String);
  return lines.slice(-CFG.SPECIAL_RECAP_EPISODES).join('\n');
}

function produceSpecialEpisode(opt) {
  /* شاهدِ اجرا (۸.۱۱): مهر **پیش از** کار، تا از کشته‌شدنِ اجرا جان
     به در ببرد — ۷.۴۴، این بار برای همهٔ تریگرها نه فقط شبانه.
     `finally` پایانِ تمیز را تضمین می‌کند؛ کشته‌شدنِ سرِ شش دقیقه را
     نه — و دقیقاً همان حالتی است که این شاهد برایش ساخته شده. */
  runEnter_('produceSpecialEpisode');
  var wg = null;            // ۲۳.۶: نگهبانِ نوشتن — قرینهٔ بخشِ ۳
  try {
  opt = opt || {};
  if (!CFG.SPECIAL_ENABLED) return { ok: false, reason: 'disabled' };
  // همان دروازهٔ «از همه جا از همه رنگ»، با کلیدِ خودش. ردیفِ این برنامه در
  // تقویم با نخستین اجرا ساخته می‌شود.
  if (!opt.manual) {
    try {
      var g = calGate_(ENRICH_SHOW_SPECIAL, CFG.SPECIAL_SHOW_NAME);
      if (g && g.ok === false) return { ok: false, reason: 'calendar', why: g.why };
    } catch (eCal) { logLine_('تقویمِ تولید وارسی نشد: ' + eCal.message); }
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) {
    logLine_('درس‌نامه: اسکریپت دیگری در حال اجراست.');
    // قرینهٔ «از ۱۰ سپتامبر» در بخشِ ۳: تسلیمِ بی‌صدا، هشت روز غنی‌سازی را بُرد.
    var againSp = busyRetry_('produceSpecialEpisodeRetry');
    return { ok: false, reason: 'busy', retry: againSp };
  }
  var tStart = new Date().getTime();
  try {
    if (props_().getProperty(PK.SP_PENDING)) {
      logLine_('درس‌نامه: قسمت قبلی هنوز در حال صداگذاری است؛ ادامه داده می‌شود.');
      lock.releaseLock();
      // این اجرا قسمتِ تازه‌ای نمی‌سازد؛ فقط صداگذاریِ قسمتِ قبلی را جلو می‌برد.
      // بی این نشانه، منو می‌گفت «درس‌نامه ۵ نوشته شد» در حالی که هیچ ردیفی
      // اضافه نشده بود و کاربر خیال می‌کرد یک قسمتِ تازه دارد.
      var pend;
      try { pend = renderSpecialAudioStep_() || {}; }
      catch (ePd) { pend = { ok: false, reason: 'audio-error', detail: ePd.message }; }
      pend.audioOnly = true;
      if (pend.reason === undefined) pend.reason = 'audio-pending';
      return pend;
    }
    /* ══ قرینهٔ همان نگهبانِ بخشِ ۳ (۷٫۴۴) ══
       `produceSpecialEpisodeRetry` هم بی‌حافظه است و همان مسیر را دارد:
       تلاشِ دوباره که پس از پایانِ درسِ امروز برسد، `SP_PENDING` را خالی
       می‌بیند و یکی از نو می‌سازد. باگی که در یکی از دو قرینه پیدا شود،
       در هر دو درست می‌شود — درسِ ۵٫۹۵. */
    if (!opt.manual && epMadeToday_(ENRICH_SHOW_SPECIAL)) {
      logLine_('درس‌نامه: امروز قسمتِ تازه ساخته شده؛ دومی ساخته نمی‌شود. ' +
               '(اجرای دستی از منو همچنان مجاز است.)');
      lock.releaseLock();
      return { ok: false, reason: 'already-today' };
    }
    if (!opt.manual) wg = epWriteGuardBegin_(ENRICH_SHOW_SPECIAL, 'produceSpecialEpisodeRetry');

    /* ۱۷.۵: کجا مُرد — قرینهٔ ۱۶.۶. آن درمان چهار مرحلهٔ «متن: …» را فقط به `produceEpisode` داد؛ مسیرِ نوشتنِ
       درس‌نامه بی شاهد ماند و ۶ نوامبر «اجرای ناتمام: prepareSpecialEpisode … مرحله‌اش ثبت نشده» آمد. */
    runStage_('متن: برداشتِ گزارش‌ها');
    var hub = getHub_();
    try { ingestReports_(hub, new Date().getTime() + 45000); } catch (eIn) {}
    var orders = [];
    try { orders = openInstructions_(hub, 0, ENRICH_SHOW_SPECIAL); } catch (eOr) { orders = []; }

    runStage_('متن: اسکن و داوریِ مجموعه‌ها');
    // رجیستری تازه؟ اگر مجموعهٔ تازه‌ای آمده یا قسمتی به مجموعهٔ تمام‌شده اضافه
    // شده، همین‌جا دیده می‌شود.
    try { scanSeries(false); } catch (eSc) { logLine_('اسکن مجموعه‌ها ناموفق: ' + eSc.message); }
    var reg = readSeriesReg_(hub);
    // داوریِ محتوایی: مجموعهٔ تازه پیش از هر تصمیمی از روی متنِ واقعی‌اش سنجیده
    // می‌شود — آموزشی هست یا نه، موضوعش چیست، ذیل کدام دسته و با کدام سطح.
    // بودجه‌دار است و اگر تمام نشود، اجرای بعد ادامه می‌دهد.
    // بودجهٔ داوری از «باقی‌ماندهٔ اجرا» حساب می‌شود، نه یک عددِ ثابت. پیش‌تر
    // داوری می‌توانست نود ثانیه بخورد و بعد پنجرهٔ ۱۲۰ ثانیه‌ایِ «تلاشِ دوباره
    // برای متنِ بریده» عملاً خالی بماند — یعنی متنِ ناقص بی‌اعتراض پذیرفته شود.
    var jBudget = Math.min(70 * 1000,
      Math.max(0, (CFG.MAX_RUNTIME_MS || 270000) - 190 * 1000 -
                  (new Date().getTime() - tStart)));
    if (jBudget > 15 * 1000) {
      try { judgeSeries(false, new Date().getTime() + jBudget, reg); } catch (eJd) {}
    }
    reg = readSeriesReg_(hub);
    // ترتیبِ درونِ دسته از خودِ داوری می‌آید (سطح + راهنماییِ مدل)، پس
    // برنامه‌ریزِ قدیمی که فقط از روی نامِ فایل حدس می‌زد دیگر صدا زده نمی‌شود.
    try { rankWithinCategories_(hub, reg); } catch (ePl) {}
    reg = readSeriesReg_(hub);

    // مجموعه و جای ایستادن. اگر مجموعهٔ جاری همین‌جا تمام شود، بی‌درنگ سراغ
    // مجموعهٔ بعدی می‌رویم — وگرنه روزی که یک دوره تمام می‌شد، هیچ قسمتی
    // ساخته نمی‌شد و یک روز بی‌خود از دست می‌رفت.
    var rec = null, seriesKey = '', seriesName = '', parts = null, list = null;
    var partRec = null, fromNo = 1, fromSlice = 1, finished = [], skipped = [];
    var seg = null, covers = [];
    var badParts = Object.create(null);   // قسمت‌هایی که در همین اجرا خوانده نشدند
    var badSeries = Object.create(null);  // مجموعه‌هایی که امروز خوانده نشدند
    var badBySeries = Object.create(null); // شمارِ قسمت‌های خوانده‌نشدهٔ هر مجموعه
    var forcedRescan = false;
    runStage_('متن: گزینشِ مجموعه و خواندنِ قطعه‌ها');
    var applyPlan = function (plan) {
      // نوشتن‌ها این‌جا انجام می‌شود، نه داخلِ انتخاب‌کننده — تا مسیرهای
      // صرفاً خواندنی (تخته، فایل وضعیت، وارسی سلامت) چیزی را عوض نکنند.
      for (var sp0 = 0; sp0 < plan.spent.length; sp0++) markSeriesDone_(reg, plan.spent[sp0]);
      if (plan.pinExhausted) {
        var oldPin = seriesPin_();
        clearSeriesPin_();
        if (oldPin) {
          logLine_('درس‌نامه: انتخابِ دستیِ «' + pinLabel_(hub, oldPin, reg) + '» تمام شد؛ ' +
                   'سنجاق برداشته شد و موتور به مجموعهٔ قبلی برمی‌گردد.');
        }
      }
      return plan.rec;
    };
    // سقفِ پرش باید از شمارِ مجموعه‌های خراب بیشتر باشد، وگرنه چند دورهٔ
    // خراب جلوی رسیدن به دورهٔ سالم را می‌گیرند.
    /* ۲۲.۰: درس‌نامهٔ استثنایی — مجموعه از شناسهٔ فایل، نه از برنامه‌ریز؛ کلِ فایل؛ و هیچ پرشی به مجموعهٔ دیگر. */
    var osRec = null, srcChars = Number(CFG.SPECIAL_SOURCE_CHARS) || 42000;
    if (opt.oneshot) {
      var osR = spOneShotResolve_(hub, reg);
      if (!osR.ok) {   // فایلِ تازه پشتِ سقفِ دوازده‌ساعتهٔ اسکن مانده باشد ⇒ یک بار به‌زور
        try { scanSeries(true); reg = readSeriesReg_(hub); } catch (eOsc) {}
        osR = spOneShotResolve_(hub, reg);
      }
      if (!osR.ok) {
        spOneShotSave_({ state: 'منتظر', why: osR.why, at: nowStr_() });
        logLine_('درس‌نامهٔ استثنایی: ' + osR.why);
        lock.releaseLock();
        return { ok: false, reason: 'oneshot-wait', why: osR.why };
      }
      osRec = osR.rec;
      srcChars = Math.max(srcChars, Number((CFG.SP_ONESHOT || {}).chars) || 400000);
    }
    for (var hop = 0; hop < 14 && !seg; hop++) {
      if (opt.oneshot && hop > 0) break;
      rec = osRec || applyPlan(pickSeriesPlan_(hub, reg, readSeriesParts_(hub), badSeries));
      // چیزی برای ساختن نیست؟ ممکن است دورهٔ تازه‌ای همین امروز اضافه شده باشد و
      // پشتِ سقفِ دوازده‌ساعته اسکن جا مانده باشد. یک بار به‌زور تازه می‌کنیم.
      if (!rec && !forcedRescan && CFG.SERIES_FORCE_ON_IDLE) {
        forcedRescan = true;
        try { scanSeries(true); } catch (eFr) {}
        reg = readSeriesReg_(hub);
        try { judgeSeries(false, new Date().getTime() + 60 * 1000, reg); } catch (eJ2) {}
        reg = readSeriesReg_(hub);
        try { rankWithinCategories_(hub, reg); reg = readSeriesReg_(hub); } catch (ePc) {}
        rec = applyPlan(pickSeriesPlan_(hub, reg, readSeriesParts_(hub), badSeries));
      }
      if (!rec) break;
      seriesKey = rec.key;
      seriesName = String(rec.vals[SC.NAME - 1] || seriesKey);
      parts = readSeriesParts_(hub);
      list = parts.byKey[seriesKey] || [];

      // جای ایستادن فقط از ستون «مصرف‌شده تا قطعه»ی خودِ هر قسمت خوانده می‌شود.
      // پیش‌تر شمارندهٔ سطحِ مجموعه هم روی آن اعمال می‌شد، ولی دو فایل می‌توانند
      // شمارهٔ قسمتِ یکسان بگیرند (مثلاً یک کتاب که دوباره با همان نام آپلود
      // شده). آن‌وقت مکان‌نمای فایلِ قبلی روی فایلِ تازه اعمال می‌شد و فایلِ
      // تازه بی‌آنکه حتی خوانده شود «تمام‌شده» علامت می‌خورد.
      partRec = null;
      for (var i = 0; i < list.length; i++) {
        var pv = list[i].vals;
        if (badParts[String(pv[SP.FILE - 1])]) continue;
        var doneTo = Number(pv[SP.DONE_TO - 1]) || 0;
        var nChunks = Number(pv[SP.CHUNKS - 1]) || 0;
        if (nChunks > 0 && doneTo >= nChunks) continue;    // این قسمت تمام شده
        var cur = spCursor_(doneTo);
        partRec = list[i]; fromNo = cur.no; fromSlice = cur.slice;
        break;
      }

      if (partRec) {
        seg = readPartChunks_(partRec, fromNo, srcChars, fromSlice);
        if (seg.error) {
          // خواندنِ این قسمت نشد (تب تغییرِ نام داده، دسترسی قطع شده…).
          // برنامه نباید بایستد: همین قسمت را کنار می‌گذاریم و سراغ قسمت یا
          // مجموعهٔ بعدی می‌رویم، و ایراد را ثبت می‌کنیم تا ناظر ببیندش.
          badParts[String(partRec.vals[SP.FILE - 1])] = true;
          badBySeries[seriesKey] = (badBySeries[seriesKey] || 0) + 1;
          skipped.push(String(partRec.vals[SP.NAME - 1]) + ': ' + seg.error);
          logLine_('درس‌نامه: قسمت «' + partRec.vals[SP.NAME - 1] + '» خوانده نشد (' +
                   seg.error + ')؛ سراغ بعدی می‌رویم.');
          seg = null; partRec = null;
          hop--;                                   // این تلاش «پرش مجموعه» نبود
          // اگر چند قسمتِ همین مجموعه پشت سر هم خوانده نشد، همین مجموعه را برای
          // این اجرا کنار می‌گذاریم و سراغ مجموعهٔ بعدی می‌رویم. پیش‌تر این‌جا
          // کلِ حلقه می‌شکست؛ یعنی با شش قسمتِ خرابِ آرشیو، مجموعه‌های سالم هم
          // هرگز نوبت نمی‌گرفتند و تولید برای همیشه صفر می‌شد.
          if ((badBySeries[seriesKey] || 0) >= 3) { badSeries[seriesKey] = true; hop++; }
          // و اگر اجرا دارد طولانی می‌شود، همین‌جا بس است؛ اجرای بعد ادامه می‌دهد.
          if (new Date().getTime() - tStart > 100000) break;
          continue;
        }
        if (!seg.chunks.length) {
          // قطعه‌های باقی‌مانده همه تهی بودند (پیاده‌سازی نشده). این قسمت را
          // تمام‌شده علامت می‌زنیم و بی‌درنگ سراغ بعدی می‌رویم — روزِ تولید
          // نباید به‌خاطر یک فایلِ خالی از دست برود.
          partRec.vals[SP.DONE_TO - 1] = Number(partRec.vals[SP.CHUNKS - 1]) || fromNo;
          partRec.vals[SP.UPDATED - 1] = nowStr_();
          try { parts.sheet.getRange(partRec.row, 1, 1, SPART_HEADERS.length)
                  .setValues([partRec.vals]); } catch (eEP) {}
          badParts[String(partRec.vals[SP.FILE - 1])] = true;
          logLine_('درس‌نامه: قطعهٔ قابل‌استفاده‌ای در «' + partRec.vals[SP.NAME - 1] +
                   '» از شمارهٔ ' + fromNo + ' به بعد نبود؛ تمام‌شده علامت خورد.' +
                   (seg.back.length ? ' ' + backNote_(seg.back) + '.' : ''));
          seg = null; partRec = null;
          hop--;
          continue;
        }
        // اگر این قسمت تمام شد و بودجه هنوز جای زیادی دارد، قسمتِ بعدیِ همان
        // مجموعه را هم به همین قسمتِ پادکست اضافه می‌کنیم. خواستهٔ صریح این بود
        // که «گاهی چندین قسمت می‌تواند تبدیل به یک پادکست بشود» — وگرنه یک
        // درسِ چهارقطعه‌ای با دوهزار نویسه متن، یک قسمتِ پانزده‌دقیقه‌ای می‌شد.
        covers = [{ rec: partRec, seg: seg }];
        var used = seg.chars;
        var startIdx = list.indexOf(partRec);
        while (!seg.more && used < srcChars * 0.55 &&
               covers.length < 3 && startIdx >= 0) {
          var nxt = null;
          for (var k2 = startIdx + 1; k2 < list.length; k2++) {
            var kv = list[k2].vals;
            if (badParts[String(kv[SP.FILE - 1])]) continue;
            var dt2 = Number(kv[SP.DONE_TO - 1]) || 0;
            var nc2 = Number(kv[SP.CHUNKS - 1]) || 0;
            if (nc2 > 0 && dt2 >= nc2) continue;
            nxt = list[k2]; startIdx = k2; break;
          }
          if (!nxt) break;
          var c2 = spCursor_(Number(nxt.vals[SP.DONE_TO - 1]) || 0);
          var seg2 = readPartChunks_(nxt, c2.no, srcChars - used, c2.slice, 0, true);
          if (seg2.full) break;          // گذرِ بعدی کامل جا نمی‌شود؛ نصفه نمی‌آید (۲۴.۲) — نوبتش درسِ بعد است
          if (seg2.error || !seg2.chunks.length) {
            badParts[String(nxt.vals[SP.FILE - 1])] = true;
            continue;
          }
          covers.push({ rec: nxt, seg: seg2 });
          used += seg2.chars;
          seg = seg2;                    // برای شرطِ حلقه: آیا این هم تمام شد؟
        }
        seg = covers[0].seg;
        break;                                     // قطعه داریم؛ کار شروع می‌شود
      }
      // این مجموعه تمام است → ببند و برو سراغ بعدی.
      // ولی اگر قسمتی از همین مجموعه در این اجرا «خوانده نشد» (تبِ منبع
      // تغییرِ نام داده، دسترسی لحظه‌ای قطع شده)، مجموعه تمام نشده — فقط امروز
      // نشد. بستنش یعنی درس‌هایش برای همیشه دور ریخته شوند، چون شمارِ قسمت و
      // قطعه دیگر رشد نمی‌کند و بازگشایی هم هرگز رخ نمی‌دهد.
      var unreadHere = false;
      for (var bi = 0; bi < list.length; bi++) {
        var bv = list[bi].vals;
        if (!badParts[String(bv[SP.FILE - 1])]) continue;
        var bn = Number(bv[SP.CHUNKS - 1]) || 0, bd = Number(bv[SP.DONE_TO - 1]) || 0;
        if (!(bn > 0 && bd >= bn)) { unreadHere = true; break; }
      }
      if (unreadHere) {
        badSeries[seriesKey] = true;
        logLine_('درس‌نامه: مجموعهٔ «' + seriesName + '» بسته نشد؛ قسمت‌هایش امروز ' +
                 'خوانده نشدند. اجرای بعد دوباره امتحان می‌شود.');
        try {
          logSelfFinding_(hub, {
            // کلید شاملِ خودِ مجموعه است: اثر انگشتِ گزارش‌ها از کلید ساخته
            // می‌شود، پس با کلیدِ مشترک، دورهٔ دوم زیرِ ردیفِ دورهٔ اول گم می‌شد.
            priority: 'جدی', category: 'مجموعه‌های آموزشی',
            key: 'sp-series-unreadable:' + seriesKey,
            // نامِ مجموعه در عنوان می‌آید تا هر مجموعهٔ خراب ردیفِ خودش را
            // بگیرد؛ وگرنه یافتهٔ دومی زیرِ یافتهٔ اولی گم می‌شد و شما هرگز
            // نمی‌فهمیدید کدام دوره مشکل دارد.
            title: 'قسمت‌های مجموعهٔ «' + seriesName + '» خوانده نشد',
            detail: 'مجموعهٔ «' + seriesName + '»: ' +
                    (skipped.length ? skipped.slice(0, 3).join(' | ') : 'خطای خواندن') +
                    '. مجموعه «تمام‌شده» علامت نخورد تا محتوایش از دست نرود.',
            instruction: 'نامِ تب و دسترسیِ شیت منبع را وارسی کن.', owner: 'موتور'
          });
        } catch (eUf) {}
        continue;
      }
      rec.vals[SC.STATUS - 1] = SST.DONE;
      rec.vals[SC.UPDATED - 1] = nowStr_();
      try { reg.sheet.getRange(rec.row, 1, 1, SERIES_HEADERS.length).setValues([rec.vals]); }
      catch (eD2) {}
      finished.push(seriesName);
      logLine_('درس‌نامه: مجموعهٔ «' + seriesName + '» تمام شد.');
      props_().setProperty(PK.SP_SERIES, seriesKey);
      reg = readSeriesReg_(hub);
    }
    if (!rec) {
      logLine_('درس‌نامه: هیچ مجموعهٔ آموزشیِ آماده‌ای نبود.');
      return { ok: false, reason: 'no-series', finished: finished };
    }
    if (!list || !list.length) {
      logLine_('درس‌نامه: مجموعهٔ «' + seriesName + '» قسمتی ندارد.');
      return { ok: false, reason: 'no-parts', series: seriesName };
    }
    if (!partRec || !seg) {
      // اگر سنجاقی فعال است و کارِ همین اجرا به هیچ‌جا نرسید، سنجاق برداشته
      // می‌شود. وگرنه مجموعه‌ای که قطعه‌هایش خوانده نمی‌شود (تبِ منبع تغییرِ
      // نام داده، دسترسی قطع شده) کلِ برنامه را برای همیشه قفل می‌کرد: هر روز
      // «چیزی پیدا نشد» و هیچ مجموعهٔ سالمی هم نوبت نمی‌گرفت.
      var stuckPin = seriesPin_();
      if (stuckPin) {
        var stuckName = pinLabel_(hub, stuckPin);
        clearSeriesPin_();
        logLine_('درس‌نامه: با انتخابِ دستیِ «' + stuckName + '» چیزی قابل تولید نبود؛ ' +
                 'سنجاق برداشته شد تا اجرای بعد مجموعه‌های دیگر بررسی شوند.');
        try {
          logSelfFinding_(hub, {
            priority: 'جدی', category: 'مجموعه‌های آموزشی', key: 'sp-pin-unproducible',
            title: 'مجموعهٔ انتخاب‌شدهٔ دستی قابل تولید نبود',
            detail: 'انتخاب دستی: ' + stuckPin.kind + ':' + stuckPin.value +
                    (stuckName && stuckName !== stuckPin.value ? ' («' + stuckName + '»)' : '') +
                    (skipped.length ? ' — ' + skipped.slice(0, 3).join(' | ') : '') +
                    '. سنجاق برداشته شد تا تولید متوقف نماند.',
            instruction: '', owner: 'موتور'
          });
        } catch (ePf) {}
      }
      logLine_('درس‌نامه: قسمتِ قابلِ تولیدی پیدا نشد' +
               (skipped.length ? ' (' + skipped.length + ' قسمت خوانده نشد)' : '') + '.');
      if (skipped.length) {
        try {
          logSelfFinding_(hub, {
            priority: 'جدی', category: 'منابع',
            key: 'sp-unreadable-part',
            title: 'قسمت‌هایی از مجموعه‌های آموزشی خوانده نمی‌شوند',
            detail: skipped.slice(0, 5).join(' | '),
            instruction: '', owner: 'موتور'
          });
        } catch (eSf) {}
      }
      return { ok: false, reason: 'all-done', finished: finished, skipped: skipped };
    }
    if (skipped.length) {
      logLine_('درس‌نامه: ' + skipped.length + ' قسمت کنار گذاشته شد: ' + skipped.join(' | '));
      try {
        logSelfFinding_(hub, {
          priority: 'متوسط', category: 'منابع', key: 'sp-unreadable-part',
          title: 'قسمت‌هایی از مجموعه‌های آموزشی خوانده نمی‌شوند',
          detail: skipped.slice(0, 5).join(' | '), instruction: '', owner: 'موتور'
        });
      } catch (eSf2) {}
    }
    if (finished.length) {
      logLine_('درس‌نامه: سراغ مجموعهٔ بعدی رفت — «' + seriesName + '».');
    }
    var pinNow = seriesPin_();
    if (pinNow) {
      logLine_('درس‌نامه: انتخاب دستیِ ' +
               (pinNow.kind === 'cat' ? 'دستهٔ' : 'مجموعهٔ') + ' «' + pinLabel_(hub, pinNow, reg) +
               '» فعال است؛ روی «' + seriesName + '» کار می‌شود.');
    }

    // یک جریانِ شماره‌دارِ واحد از همهٔ قسمت‌هایی که این قسمتِ پادکست پوشش
    // می‌دهد. مدل به همین شماره‌های پیوسته (idx) ارجاع می‌دهد، پس دو قسمت که
    // هر دو «قطعهٔ ۱» دارند با هم قاطی نمی‌شوند.
    var stream = [], ci2 = 0;
    for (var cv = 0; cv < covers.length; cv++) {
      var cs = covers[cv].seg.chunks;
      for (var cc = 0; cc < cs.length; cc++) {
        ci2++;
        stream.push({ idx: ci2, cover: cv, no: cs[cc].no, slice: cs[cc].slice,
                      slices: cs[cc].slices, range: cs[cc].range, text: cs[cc].text,
                      partSeq: Number(covers[cv].rec.vals[SP.SEQ - 1]) || 0,
                      partName: String(covers[cv].rec.vals[SP.NAME - 1] || '') });
      }
    }

    var epNum = (parseInt(props_().getProperty(PK.SP_EP_NUM) || '0', 10)) + 1;
    epMarkMade_(ENRICH_SHOW_SPECIAL, epNum);   // پیش از نوشتن — همان دلیلِ بخشِ ۳؛ با شماره (۹.۵۹)
    /* ══ شمارهٔ درس، جدا از شمارهٔ سراسری (۶٫۵۵) ══
     * شمارهٔ قسمت سراسری است و باید بماند — گزارش‌ها و مکان‌نما به آن بندند.
     * ولی درسِ اولِ یک مجموعهٔ تازه «قسمت ۲۲» خوانده می‌شد، چون مجموعهٔ
     * قبلی ۲۱ قسمت رفته بود. شمارهٔ درس = جای این قسمت در همین مجموعه،
     * پیش از افزودنِ خودش: تعدادِ قسمت‌های ثبت‌شده + ۱. در انتشار هر دو
     * می‌آیند: «قسمت ۲۲ — درس ۱» (انتخابِ صریحِ صاحبِ برنامه). */
    var lessonNo = epNumsOf_(rec.vals[SC.EPISODES - 1]).length + 1;
    var totalChars = 0;
    for (var tc = 0; tc < covers.length; tc++) totalChars += covers[tc].seg.chars;
    logLine_('درس‌نامه ' + epNum + ': «' + seriesName + '» — ' +
             covers.map(function (cv3) {
               return 'قسمت ' + cv3.rec.vals[SP.SEQ - 1] + ' قطعهٔ ' + cv3.seg.fromNo +
                      '–' + cv3.seg.toNo + (cv3.seg.back.length ? ' [' + backNote_(cv3.seg.back) + ']' : '');
             }).join(' + ') + ' (' + stream.length + ' قطعه، ' + totalChars + ' نویسه).');

    // مکمل: از همهٔ شیت‌ها، نه فقط ردیف‌های آخر
    var allText = stream.map(function (c) { return c.text; }).join(' ');
    var terms = keyTerms_(allText, 18);
    var enrich = [];
    runStage_('متن: جست‌وجوی مکمل');
    try {
      enrich = enrichFor_(hub, terms,
        list.map(function (p) { return String(p.vals[SP.FILE - 1]); }), CFG.SPECIAL_ENRICH);
    } catch (eE) { logLine_('جست‌وجوی مکمل ناموفق: ' + eE.message); }

    var when = todayWords_();
    var coverInfo = covers.map(function (cv2) {
      return { partSeq: Number(cv2.rec.vals[SP.SEQ - 1]) || 0,
               partName: String(cv2.rec.vals[SP.NAME - 1] || ''),
               partFile: String(cv2.rec.vals[SP.FILE - 1] || ''),
               fromNo: cv2.seg.fromNo, toNo: cv2.seg.toNo,
               totalChunks: cv2.seg.total, more: !!cv2.seg.more, back: backNote_(cv2.seg.back) };
    });
    var ctx = { seriesName: seriesName, partName: String(partRec.vals[SP.NAME - 1] || ''),
                partSeq: Number(partRec.vals[SP.SEQ - 1]) || 0,
                fromNo: seg.fromNo, toNo: seg.toNo, totalChunks: seg.total,
                covers: coverInfo, chunks: stream,
                enrich: enrich, when: when, orders: orders,
                recapText: recapTextOf_(rec) };

    /* ══ ارجاعِ میان‌مجموعه‌ای (بخشِ ۳۱، ۶٫۴۳) ══
     * پیش از نوشتن، چون نویسنده باید بداند کجا ارجاع می‌نشیند. فراخوانِ رو
     * به جلو است (۱۴ → ۳۱)، پس در try/catch — بارگذارهای جزئیِ tests/ ممکن
     * است بخشِ ۳۱ را نداشته باشند و آن‌وقت ReferenceError کلِ تولید را
     * می‌خواباند برای قابلیتی که فقط یک افزوده است.
     *
     * `digest` خلاصهٔ متنِ خام است، نه کلش: کاشفِ نسبت باید بداند این درس
     * دربارهٔ چیست، و برای آن چند هزار نویسه بس است — کلِ متن یعنی دو برابر
     * هزینه برای جوابی که فرق نمی‌کند. */
    try {
      /* از سراسرِ متن، نه از سرش (۶٫۸۱): با برشِ سرِ متن، نسبت‌هایی که با
         نیمهٔ دومِ درس داشتند هرگز پیدا نمی‌شدند. */
      runStage_('متن: ارجاعِ میان‌مجموعه‌ای');
      var digest = bridgeDigest_(allText, 12000);
      /* شماره و کلید برای حافظهٔ «چه گفته شده»، و `t0` تا داوری و پرسشِ دوم جای نوشتنِ درس را نگیرند (۲۳.۹). */
      var bctx = { seriesName: seriesName, partName: ctx.partName, seriesKey: seriesKey, epNum: epNum, t0: tStart,
                   digest: digest, headings: [] };
      var br = bridgeFor_(hub, reg, rec, bctx);
      ctx.bridgeBlock = br.block;
      ctx.__bridges = br.links;
      ctx.__bridgeNone = br.none;
      ctx.__bridgeDropped = br.dropped;
    } catch (eBr) { logLine_('ارجاع رد شد: ' + eBr.message); }

    var prompt = buildSpecialPrompt_(ctx);
    runStage_('متن: نوشتنِ درس‌نامهٔ ' + epNum);
    var ep = geminiText_(prompt, SPECIAL_SCHEMA, 40960);
    if (!ep || !ep.sections || !ep.sections.length) throw new Error('متن درس‌نامه بدون بخش برگشت.');
    var repaired = !!ep.__repaired;
    if (repaired || fullSections_(ep) < 3) {
      logLine_('درس‌نامه ' + epNum + ': متن ناقص آمد (' + fullSections_(ep) + ' بخش)؛ تلاش دوباره.');
      if (new Date().getTime() - tStart < 120000) {
        try {
          var ep2 = geminiText_(prompt, SPECIAL_SCHEMA, 40960);
          if (ep2 && ep2.sections && ep2.sections.length && epScore_(ep2) > epScore_(ep)) ep = ep2;
        } catch (eR) {}
      }
    }
    ep.sections = ep.sections.filter(function (x) { return x && String(x.narration || '').trim(); });
    if (!ep.sections.length) throw new Error('متن درس‌نامه بدون بخشِ کامل برگشت.');
    try { delete ep.__repaired; } catch (eD) {}
    /* برچسبِ مکمل ⇒ شناسهٔ واقعی، و شناسه‌ای که با این‌همه در متنِ گفتار آمد
       برداشته می‌شود (۸.۵۵). پیش از هر بازنویسی و هر نسخهٔ گفتاری. */
    try { specialEnrichIdsBack_(ep, enrich); } catch (eEb) {}
    try {
      var spIdsc = epIdScrub_(ep);
      if (spIdsc.n) {
        logLine_('درس‌نامه ' + epNum + ': ' + spIdsc.n + ' شناسهٔ فایل از متنِ گفتار برداشته شد.');
        logSelfFinding_(hub, {
          priority: 'متوسط', category: 'پرامپت درس‌نامه', key: 'sp-id-leak',
          title: 'نویسنده شناسهٔ فایل را در متنِ گفتار آورد (پاک شد)',
          detail: 'قسمت ' + epNum + ': ' + spIdsc.n + ' مورد، نمونه: «' + spIdsc.sample + '».',
          instruction: 'منبعِ مکمل را با نام یا نوعش بگو («در یک سخنرانیِ دیگر…»)، نه با شناسه.',
          owner: 'موتور', episode: epNum
        });
      }
    } catch (eSi) {}

    /* و قرینه‌اش: متنی که خیلی کوتاه‌تر از هدف است، یک بار با همان منبع
       عمیق‌تر نوشته می‌شود. کف هم مثل سقف باید در کد باشد نه در پرامپت. */
    var xpd = { tried: false, from: 0, to: 0, why: '' };
    try {
      xpd = specialExpand_(ep, stream, specialMaxChars_(), epNum);
      ep = xpd.ep;
    } catch (eXp) { logLine_('عمیق‌ترنویسیِ درس‌نامه رد شد: ' + eXp.message); }

    /* «یک فایل» باید در کد تضمین شود، نه در یک جملهٔ پرامپت که مدل ردش می‌کند.
     * ══ و هدفِ طول هم، در حالتِ دو فایل (۹.۹۱) ══
     * تا ۹.۹۰ این سد فقط با «یک فایل» روشن بود؛ ۶.۴۳ آن کلید را خاموش کرد و
     * از آن روز تنها چیزی که طول را نگه می‌داشت جملهٔ «سقفِ سخت» در پرامپت بود.
     * قسمتِ ۷۹: سقف ۹٬۴۵۰، متن ۱۹٬۵۷۹ نویسه، ۴۱:۴۸ دقیقه در برابرِ هدفِ ۱۶ —
     * و ۷۶ و ۷۷ هم ۲۷ و ۳۸ دقیقه. «دو فایل ایرادی ندارد» یعنی مرزِ فایل شرط
     * نیست، نه اینکه هدفِ طول هم شرط نیست. با `SPECIAL_OVER_SLACK` جا برای
     * نوسانِ عادی می‌ماند؛ فقط بیش از آن فشرده می‌شود. */
    var oneFile = CFG.SPECIAL_ONE_FILE === true;
    var overSlack = oneFile ? 1 : Math.max(1, Number(CFG.SPECIAL_OVER_SLACK) || 1.2);
    var spCap = specialMaxChars_();
    if (oneFile || specialNarration_(ep).length > spCap * overSlack) {
      try {
        runStage_('متن: فشرده‌سازی');
        var cnd = specialCondense_(ep, spCap, epNum);
        ep = cnd.ep;
        var overNow = specialNarration_(ep).length - Math.round(spCap * overSlack);
        if (oneFile ? cnd.over > 0 : overNow > 0) {
          logSelfFinding_(hub, oneFile ? {
            priority: 'متوسط', category: 'پرامپت درس‌نامه', key: 'sp-over-one-file',
            title: 'متن درس‌نامه حتی پس از فشرده‌سازی از سقفِ یک فایل بلندتر ماند',
            detail: 'قسمت ' + epNum + ': ' + cnd.over + ' نویسه بالاتر از سقفِ ' +
                    spCap + '. قسمت در دو فایل فرستاده می‌شود.',
            instruction: 'متن باید از ' + spCap + ' نویسه کوتاه‌تر باشد؛ ' +
                         'قطعه‌های کمتری در هر قسمت پوشش بده تا جا شود.',
            owner: 'موتور', episode: epNum
          } : {
            priority: 'متوسط', category: 'پرامپت درس‌نامه', key: 'sp-over-target',
            title: 'متن درس‌نامه حتی پس از فشرده‌سازی از هدفِ طول بلندتر ماند',
            detail: 'قسمت ' + epNum + ': ' + specialNarration_(ep).length + ' نویسه در برابرِ سقفِ ' +
                    spCap + ' (' + (cnd.tried ? 'فشرده‌سازی نتیجه نداد' : 'فشرده‌سازی اجرا نشد') + ').',
            instruction: 'متن باید حدود ' + spCap + ' نویسه باشد.',
            owner: 'موتور', episode: epNum
          });
        }
      } catch (eCd) { logLine_('فشرده‌سازیِ درس‌نامه رد شد: ' + eCd.message); }
    }

    // وارسی وفاداری: نقل‌قول باید در متنِ همین قطعه‌ها باشد
    // موادِ مکمل هم باید در دامنهٔ وفاداری باشند: خودِ پرامپت به مدل گفته از
    // آن‌ها نقل کند. بی این، هر قسمتِ درست یک یافتهٔ «نقل‌قولِ بی‌پشتوانه»ی
    // «جدی» می‌ساخت و قسمت بعد به مدل دستور می‌داد همان قابلیت را کنار بگذارد.
    // `whole`: این خودِ متنِ درس است — عکسِ محتوا کاملش را نگه می‌دارد (۸.۶۶).
    runStage_('متن: پاسِ وفاداری');
    var fakeItems = stream.map(function (c) {
      return { id: 'C' + c.idx, topic: '', msg: '', summary: '', body: c.text, whole: true }; });
    for (var ei = 0; ei < enrich.length; ei++) {
      fakeItems.push({ id: enrich[ei].id, topic: enrich[ei].topic, msg: enrich[ei].msg,
                       summary: enrich[ei].summary, body: enrich[ei].body });
    }
    var fid = [];
    try {
      // «درس‌نامه» هدفش ۱۵ دقیقه است و در نرخِ ۲۴ کیلوهرتز اصلاً در یک فایل جا
      // نمی‌شود (~۴۳ مگابایت در برابرِ سقفِ ۳۶). پس علامتِ «بلندتر از یک فایل»
      // برایش هشدارِ دروغ است، مگر صاحبِ برنامه صریح بخواهد یک‌فایلی شود.
      fid = fidelityCheck_({ hook: String(ep.hook || '') + ' ' + String(ep.recap || ''),
                             outro: ep.outro, sections: ep.sections }, fakeItems, when, '',
                            { expectOneFile: CFG.SPECIAL_ONE_FILE === true });
    } catch (eF) { fid = []; }
    if (fid.length) {
      var byKind = {};
      for (var z = 0; z < fid.length; z++) byKind[fid[z].kind] = (byKind[fid[z].kind] || 0) + 1;
      var bits = [];
      for (var kz in byKind) if (byKind.hasOwnProperty(kz)) bits.push(kz + ': ' + byKind[kz]);
      logLine_('پاس وفاداری درس‌نامه ' + epNum + ' — ' + fid.length + ' نشانه (' + bits.join('، ') + ').');
      try {
        logSelfFinding_(hub, {
          priority: byKind['نقل‌قول'] ? 'جدی' : 'متوسط',
          category: 'پرامپت درس‌نامه',
          key: 'sp-fidelity-' + Object.keys(byKind).sort().join('-'),
          title: 'پاس وفاداریِ درس‌نامه نشانه گرفت: ' + bits.join('، '),
          detail: fid.slice(0, 8).map(function (x) {
            return '[' + x.kind + '] ' + x.section + ': ' + x.text; }).join(' | '),
          instruction:
            (byKind['نقل‌قول'] ? 'در درس‌نامه هر نقل‌قول باید عیناً در متنِ همان قطعه‌ها باشد؛ ' +
              'اگر نیست، نقل نکن. ' : '') +
            (byKind['جملهٔ بلند'] ? 'جمله‌های بالای سی واژه را بشکن. ' : '') +
            (byKind['نویسهٔ عربی'] ? 'نویسه‌های عربی را با معادل فارسی جایگزین کن. ' : '') +
            (byKind['پیوند ساختگی'] ? 'پیوندِ کلیشه‌ای نساز. ' : '') +
            (byKind['تاریخ نیامده'] ? 'در آغاز برنامه نام برنامه و روز و تاریخ را بگو. ' : ''),
          owner: 'موتور', episode: epNum
        });
      } catch (eL) {}
    }

    /* ══ ثبت، پس از سنجشِ متنِ واقعی — نه پس از نقشه ══
     * نقشهٔ ارجاع یک *درخواست* است؛ نویسنده می‌تواند نادیده‌اش بگیرد. اگر
     * نقشه ثبت شود، سیاهه و پروندهٔ قسمت و جزوه و مرور هر چهار ادعا می‌کنند
     * ارجاعی داده شده که در صوت نیست — و چون جزوه و مرور از همین سیاهه
     * می‌خوانند، آن ادعای غلط وارد محتوای بعدی هم می‌شود.
     * «هیچ‌کس به خروجی گوش نداد؛ فقط ورودی عوض شد» — این همان جاست.
     *
     * از ۷٫۰۷ این سنجش زودتر از اینجا (پیش از عکسِ محتوا) اجرا می‌شود — نه
     * پس از آن — چون auditSnap_ به ctx.__bridgesUsed نیاز دارد تا ارجاعِ
     * واقعاً گفته‌شده را به‌عنوانِ منبع بشناسد؛ پایین‌تر ببین. */
    runStage_('متن: وارسیِ ارجاع‌ها و سنجه‌های پس از نوشتن');   // ۱۷.۶: پس از وفاداری هم مرحله
    try {
      var bv = bridgeVerify_(ep, ctx.__bridges || [], seriesName);
      ctx.__bridgesUsed = bv.used;
      ctx.__bridgesMissed = bv.missed;
      if (bv.missed.length) {
        logLine_('ارجاع: ' + bv.missed.length + ' ارجاع در متنِ نهایی نیامد (' +
                 bv.missed.map(bridgeShown_).join('، ') + ').');
      }
      /* یک ارجاعِ نیامده تصمیمِ ویراستاریِ نویسنده است؛ **همه‌شان نیامدن**
         یعنی بلوکِ ارجاع اصلاً خوانده نشده — و آن یک ایرادِ ساختاری است.
         کلید ثابت است تا تکرارش تکرار شمرده شود، نه ردیفِ تازهٔ هر شب. */
      if ((ctx.__bridges || []).length && !bv.used.length) {
        try {
          logSelfFinding_(hub, {
            priority: 'متوسط', category: 'محتوا', key: 'bridge-ignored',
            title: 'بلوکِ ارجاعِ میان‌مجموعه‌ای در متن اعمال نشد',
            detail: 'مجموعهٔ «' + seriesName + '» قسمت ' + epNum + ': ' +
                    (ctx.__bridges || []).length + ' ارجاع تأیید شده بود ولی ' +
                    'هیچ‌کدام در متنِ نوشته‌شده نیامد.',
            instruction: 'بلوکِ bridgeBlock_ در پرامپتِ بخشِ ۱۴ را ببین — ' +
                         'یا جایش در پرامپت، یا صراحتِ دستور باید عوض شود.',
            owner: 'کد'
          });
        } catch (eBf) {}
      }
    } catch (eBv) {
      // سنجش نشد؟ نقشه ثبت نمی‌شود. ادعای نسنجیده بدتر از نبودِ ثبت است.
      ctx.__bridgesUsed = []; ctx.__bridgesMissed = [];
      logLine_('سنجشِ ارجاع انجام نشد: ' + eBv.message);
    }

    /* ══ ارجاعِ استفاده‌شده، خودش یک منبع است (۷٫۰۷) ══
     * تا امروز عکسِ محتوا فقط قطعه‌های خامِ همین درس را می‌دید. وقتی نویسنده
     * از یک ارجاعِ میان‌مجموعه‌ای واقعاً استفاده می‌کرد — دقیقاً همان کاری که
     * بخشِ ۳۱ برایش ساخته شده — داورِ سنجهٔ محتوا آن مقایسه را با هیچ منبعی
     * نمی‌دید و «فراتر از خام»/«پیوندِ ساختگی» می‌زد: قسمت ۴۱، «دیدگاه قیدی
     * دربارهٔ ابژه‌های درون‌نگری‌شده» — مقایسه با معرفت‌شناسیِ مصباح داوری
     * شد که «هیچ ریشه‌ای در متنِ خام ندارد»، چون آن ریشه در متنِ *این* درس
     * نبود؛ در جزوهٔ *آن* مجموعه بود، جایی که auditSnap_ اصلاً نگاه نمی‌کرد.
     * این ادعا را «فراتر» شمردن، بازخوردی به قسمتِ بعد می‌داد که دقیقاً
     * قابلیتِ بخشِ ۳۱ را کنار بگذارد — همان تناقضی که نسخهٔ ۶٫۱۰ برای پیوندِ
     * توضیحی/مثال حل کرده بود، اینجا برای ارجاعِ میان‌مجموعه‌ای دوباره.
     *
     * هر ارجاعِ *واقعاً گفته‌شده* (ctx.__bridgesUsed) یک شناسهٔ منبع می‌گیرد
     * و به بخش‌هایی وصل می‌شود که واقعاً از آن حرف زده‌اند (`specialBridgeSecs_`).
     * تا ۸.۵۴ ارجاعِ بی‌سرتیتر به **همهٔ** بخش‌ها داده می‌شد، و همین «پرگیری»
     * بود که داور را به «پیوندِ ساختگی» در بخش‌های بی‌ارجاع رساند (درسِ ۶۰).
     *
     * ۲۳.۳: منبع، همان است که نویسنده دیده — ادعا، نسبت، عینِ کتاب و متنِ پیشنهادی؛ نه فقط ادعا. و ارجاعی که «نیامده»
     * شمرده شد هم، **فقط** به بخشی که آن مجموعه را نام می‌بَرد و منبعِ دیگری از آن ندارد: حرفی که در آن بخش به آن کتاب
     * نسبت داده شده از همین نقشه آمده، و داورِ بی‌منبع جز «فراتر از خام» جوابی ندارد. */
    var bridgeSrc = { items: [], bySec: Object.create(null) };
    try { bridgeSrc = specialBridgeSources_(ep, ctx.__bridgesUsed, ctx.__bridgesMissed, seriesName); }
    catch (eBs0) { logLine_('منبعِ ارجاع‌ها برای سنجهٔ محتوا ساخته نشد: ' + eBs0.message); }

    // عکسِ محتوا — همان کاری که «از همه جا از همه رنگ» می‌کند، با همان تابع.
    // «دسته»ی درس‌نامه نامِ مجموعه است؛ متنِ خامش قطعه‌های همان درس (fakeItems).
    // فراخوانِ رو به جلو (۱۴ → ۲۴)، پس در try/catch.
    try {
      /* ══ اینجا هرگز مرور نیست، پس چکِ recap اینجا جایی نداشت (۷٫۰۵) ══
       * مرورِ بزرگ از `runRecapEpisode` (بخشِ ۳۰) نوشته می‌شود، که خودش
       * مستقیم `writeSpecialJson_` را صدا می‌زند و هرگز به این تابع
       * (`produceSpecialEpisode`) نمی‌رسد — پس یک شرطِ «اگر این قسمت مرور
       * است» در همین‌جا از اول بی‌معنی بود. آنچه اینجا بود بدتر از بی‌معنی:
       * شرطش به متغیرِ «meta» ارجاع می‌داد که در این تابع اصلاً تعریف
       * نشده — نه پارامتر است نه محلی. هر بار که آن شرط ارزیابی می‌شد
       * اجرا می‌شد `ReferenceError: meta is not defined` پرتاب می‌شد، همان
       * try/catchِ زیرش آن را می‌بلعید و لاگ می‌کرد «عکسِ محتوای درس‌نامه
       * گرفته نشد» — و نتیجه این بود که auditSnap_ برای *هیچ* قسمتِ
       * درس‌نامه‌ای اجرا نمی‌شد، نه فقط برای مرورها. شاهدِ درایو: آخرین
       * `_AUDIT-special-*.json` مالِ قسمتِ ۱۸ (۲۷ اوت) بود، در حالی که
       * تولید تا قسمتِ ۴۰ رفته بود — بی هیچ خطای «جدی»ای، چون خودِ
       * try/catch دقیقاً برای همین نوع خطا نوشته شده بود.
       * درسِ تکراریِ همین پرونده: تحلیلی که نوشته و تست شد ولی به مسیرِ
       * اشتباه وصل شد، بی‌صدا هیچ کاری نمی‌کند. */
      /* ══ اِسناد را باید *ترجمه* کرد، نه فرض (باگِ ۲۵ اوت) ══
       * `auditSnap_` اِسنادِ هر بخش را از `sourceIds` می‌خواند — قراردادی که
       * «از همه جا از همه رنگ» رعایتش می‌کند. درس‌نامه اصلاً `sourceIds`
       * ندارد؛ همان اطلاعات را در `chunkNos` و `enrichIds` می‌نویسد و از
       * روزِ اول هم می‌نوشت. کسی این دو را به هم وصل نکرده بود.
       *
       * نتیجه‌اش یک هشدارِ دروغِ هرروزه بود: هر بخش «بی‌منبع» ثبت می‌شد،
       * اِسناد ۰٪ می‌شد، و مدل — که چیزی برای مقایسه نداشت — هر بخش را
       * «پیوندِ ساختگی» و «فراتر از خام» علامت می‌زد. دادهٔ ۲۵ اوت: قسمت ۱۵،
       * ۶ بخش از ۶، حکمِ «ضعیف»، و جمله‌ای که خودش همه‌چیز را می‌گفت:
       * «هیچ منبع خامی برای این بخش ارائه نشده است».
       *
       * این چهارمین بار در این ریپوست که تحلیلی نوشته شده و هیچ‌وقت به
       * تصمیمی وصل نشده. `chunkNos` عددِ پیوستهٔ ۱..N است، همان `idx` که
       * `fakeItems` با پیشوندِ C کلیدش کرده. */
      var snapSecs = [];
      for (var sa = 0; sa < ep.sections.length; sa++) {
        var sec3 = ep.sections[sa] || {};
        var sids = [];
        var nos3 = sec3.chunkNos || [];
        for (var na = 0; na < nos3.length; na++) {
          var tk3 = faDigits_(String(nos3[na] === null || nos3[na] === undefined
                                      ? '' : nos3[na])).trim();
          if (!/^[0-9]{1,6}$/.test(tk3)) continue;
          sids.push('C' + parseInt(tk3, 10));
        }
        var eid3 = sec3.enrichIds || [];
        for (var ea = 0; ea < eid3.length; ea++) {
          var ev3 = String(eid3[ea] || '').trim();
          if (ev3) sids.push(ev3);
        }
        sids = sids.concat(bridgeSrc.bySec[sa] || []);
        snapSecs.push({ heading: sec3.heading, narration: sec3.narration,
                        sourceIds: sids });
      }
      auditSnap_(ENRICH_SHOW_SPECIAL,
                 { showName: CFG.SPECIAL_SHOW_NAME, episode: epNum,
                   title: ep.title, category: seriesName,
                   targetMin: specialTargetMin_() },
                 { hook: ep.hook, outro: ep.outro, connection: ep.recap,
                   sections: snapSecs },
                 fakeItems.concat(bridgeSrc.items), fid);
    } catch (eSn) { logLine_('عکسِ محتوای درس‌نامه گرفته نشد: ' + eSn.message); }

    // ── وارسیِ افشای مکمل ──
    // پرامپت به مدل گفته هر جا از موادِ مکمل استفاده کرد، در همان جمله بگوید
    // که این توضیح خارج از درس است. اگر نگفت، آن مکمل «استفاده‌شده» حساب
    // نمی‌شود (پس نشانه هم نمی‌خورد) و ایراد ثبت می‌شود.
    var declared = Object.create(null), undisclosed = 0;
    for (var sd = 0; sd < ep.sections.length; sd++) {
      var ids = ep.sections[sd].enrichIds || [];
      if (!ids.length) continue;
      var nar = txNorm(String(ep.sections[sd].narration || ''));
      var told = OUTSIDE_PAT.test(nar);
      for (var di = 0; di < ids.length; di++) {
        if (told) declared[String(ids[di])] = true;
        else undisclosed++;
      }
      if (!told) ep.sections[sd].enrichIds = [];
    }
    var usedEnrich = enrich.filter(function (x) { return declared[String(x.id)]; });
    if (undisclosed) {
      logLine_('درس‌نامه ' + epNum + ': ' + undisclosed +
               ' موردِ مکمل بی‌اعلامِ «خارج از درس» به کار رفته بود؛ نشانه‌گذاری نشد.');
      try {
        logSelfFinding_(hub, {
          priority: 'جدی', category: 'پرامپت درس‌نامه', key: 'sp-enrich-undisclosed',
          title: 'موادِ مکمل بدون اعلامِ «خارج از درس» به کار رفت',
          detail: 'قسمت ' + epNum + ': ' + undisclosed + ' مورد. شنونده نمی‌فهمد کدام ' +
                  'توضیح از خودِ درس است و کدام از بیرون آمده.',
          instruction: 'هر جا از موادِ مکمل استفاده می‌کنی، در همان جمله صریح بگو که این ' +
                       'توضیح در خودِ درس نیامده و برای تکمیل اضافه شده — و اگر از یک ' +
                       'مجموعهٔ آموزشیِ دیگر است، نامش را هم بگو.',
          owner: 'موتور', episode: epNum
        });
      } catch (eUd) {}
    }

    // پوشه و فایل وضعیت
    runStage_('متن: پوشهٔ قسمت و گروهِ گویندگان');
    var folder = seriesFolder_(reg, rec).createFolder(
      'قسمت ' + ('000' + epNum).slice(-3) + ' — ' +
      Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyyMMdd') + ' — ' +
      String(ep.title || '').slice(0, 60));
    ep.__seriesKey = seriesKey; ep.__seriesName = seriesName;   // ۱۲.۵: صدای «درس‌نامه: <مجموعه>» در تبِ «صداها»
    try { ensureCast_(ep, ENRICH_SHOW_SPECIAL, epNum, seriesCatTrusted_(rec.vals)); }   // ۱۱.۷: فقط دستهٔ دستی
    catch (eCast) { logLine_('نقش‌گزینیِ درس‌نامه انجام نشد: ' + eCast.message); }

    if (opt.oneshot) {
      var vLast = 0;
      try { vLast = Number((JSON.parse(props_().getProperty(PK.EP_LAST) || '{}') || {}).episode) || 0; } catch (eVl) {}
      spOneShotSave_({ key: seriesKey, state: 'در ساخت', ep: epNum, vpos: vLast + 0.5, at: nowStr_(), why: '' });
      logLine_('درس‌نامهٔ استثنایی: «' + seriesName + '» — قسمتِ ' + epNum + '، قطعهٔ ' + seg.fromNo + ' تا ' + seg.toNo + ' از ' + seg.total + '.');
    }
    writeSpecialJson_(folder, {
      ep: ep, seriesKey: seriesKey, seriesName: seriesName, oneshot: !!opt.oneshot,
      partFile: String(partRec.vals[SP.FILE - 1]), partName: ctx.partName, partSeq: ctx.partSeq,
      covers: coverInfo,
      fromNo: seg.fromNo, toNo: seg.toNo, totalChunks: seg.total,
      // فقط پاسخِ خودِ خواننده: شمارِ قطعه نمایه و کتاب‌نامه را هم می‌شمارد و تلگرامِ آخرین درس می‌گفت «ادامه دارد» (۲۴.۲)
      more: coverInfo.some(function (x) { return x.more; }),
      chunkNos: seg.chunks.map(function (c) { return c.no; }),
      enrich: usedEnrich, enrichOffered: enrich.length,
      // دستهٔ مجموعه، تا نقش‌گزینیِ گویندگان بداند این درس از چه جنسی است
      seriesCat: seriesCatOf_(rec.vals),
      /* ۱۲.۶: دستهٔ **دستی** یا هیچ — همان که لحنِ بخش‌ها، سبکِ تصویر، جزوه و متنِ یوتیوب می‌خوانند (`specialCatOf_`).
         `seriesCat` برای نمایش و برای قسمت‌های پیش از ۱۲.۶ می‌ماند. */
      seriesCatT: seriesCatTrusted_(rec.vals),
      level: String(rec.vals[SC.LEVEL - 1] || ''),
      orders: orders, epNum: epNum, lesson: lessonNo, date: when,
      /* ارجاع‌ها در پروندهٔ خودِ قسمت هم می‌نشینند: «حتماً باید این ارجاعات
         در جایی ثبتِ دقیق و کامل بشه». سیاهه تاریخچه است، این پرونده حالِ
         همین قسمت — و ناظر و یوتیوب هر دو از همین می‌خوانند. */
      bridges: (ctx.__bridgesUsed || []).map(function (b) {
        return { series: b.seriesName, kind: b.kind, at: b.atHeading,
                 claim: b.claim, relation: b.relation, thin: !!b.thin };
      }),
      bridgesMissed: (ctx.__bridgesMissed || []).map(function (b) {
        return b.seriesName + ' (' + b.kind + ')';
      }),
      bridgeNone: String(ctx.__bridgeNone || ''),
      bridgesDropped: ctx.__bridgeDropped || []      // ۲۳.۹: چه پیشنهادی به نویسنده نرسید و چرا — تا ردِ نابه‌جا هم دیده شود
    });

    /* و در سیاههٔ مشترک، یک ردیف برای هر ارجاعی که **واقعاً گفته شد** —
       سؤالی که فردا می‌پرسی «کِی و کجا» است و فقط تاریخچه جوابش را دارد. */
    try { bridgeLog_(hub, epNum, seriesName, ctx.__bridgesUsed || [], seriesKey); }
    catch (eBl) { logLine_('سیاههٔ ارجاع نوشته نشد: ' + eBl.message); }
    /* و عکسی برای داوریِ شبانه — داوری اینجا انجام نمی‌شود چون تولید بودجهٔ
       شش‌دقیقه‌ای دارد و یک فراخوانِ مدلِ دیگر در مسیرِ بحرانی همان چیزی است
       که ۵٫۶۸ از نصبِ کد یاد گرفت. */
    try { bridgeSnap_(epNum, seriesName, ctx.__bridgesUsed || [], ep); }
    catch (eBs) { logLine_('عکسِ داوریِ ارجاع نشد: ' + eBs.message); }

    // نشانه‌گذاریِ جداگانه — ستونِ درس‌نامه، نه ستونِ برنامهٔ متنوع
    try { markSpecialUsed_(hub, usedEnrich, epNum); } catch (eM) {}

    runStage_('متن: ثبتِ قسمت در شیت‌ها');
    var sp = ensureTab_(hub, CFG.SPECIAL_TAB, SPECIAL_HEADERS);
    var tags = specialTags_(ep, seriesName, ctx.partSeq, epNum);
    var partsCell = coverInfo.map(function (x) {
      return 'قسمت ' + x.partSeq + ' (' + x.partName + ')'; }).join('  +  ');
    var chunkCell = coverInfo.map(function (x) {
      return 'قسمت ' + x.partSeq + ': قطعهٔ ' + x.fromNo + '–' + x.toNo + ' از ' + x.totalChunks +
             (x.back ? ' (' + x.back + ')' : '');
    }).join('  |  ');
    var anyMore = coverInfo.some(function (x) { return x.more; });
    sp.appendRow([epNum, nowStr_(), seriesName, String(ep.title || ''),
                  partsCell, chunkCell,
                  '—', '', '', 'در حال ساخت صدا', '', tags.join(' '),
                  usedEnrich.map(function (x) { return x.id; }).join(', '),
                  anyMore ? 'بله — ادامه در قسمت بعد' : 'خیر — این قسمت‌های درس تمام شدند', '']);

    // ── پیشرفت: فقط تا جایی که واقعاً روایت شد ──
    // مکان‌نما نباید روی چیزی که به مدل «داده شد» جلو برود، بلکه روی چیزی که
    // مدل «گفت». اگر پاسخ بریده برگردد (که geminiText_ خودش انتظارش را دارد)،
    // جلو بردنِ مکان‌نما یعنی ده‌ها قطعه از درس برای همیشه پشت سر می‌مانند.
    var narrated = {}, sec2;
    for (var s3 = 0; s3 < ep.sections.length; s3++) {
      sec2 = ep.sections[s3];
      var nos = sec2.chunkNos || [];
      // شماره‌ها می‌توانند رشته باشند (قالبِ خروجی رشته‌ای است) یا رقمِ فارسی.
      // ولی فقط «عددِ خالص» پذیرفته می‌شود: «3-5» یا «3 (رد شد)» یا «1.0» عدد
      // نیستند و پاک‌کردنِ نویسه‌های اضافه، «۳ (رد شد)» را به ۳ تبدیل می‌کرد —
      // یعنی مکان‌نما از روی درسی که مدل صریحاً گفته بود نگفته، رد می‌شد.
      for (var n3 = 0; n3 < nos.length; n3++) {
        var tok = faDigits_(String(nos[n3] === null || nos[n3] === undefined ? '' : nos[n3])).trim();
        if (!/^[0-9]{1,6}$/.test(tok)) continue;
        var nn = parseInt(tok, 10);
        if (nn > 0) narrated[nn] = true;
      }
    }
    var lastIdx = -1, narrCount = 0, contig = -1;
    for (var q2 = 0; q2 < stream.length; q2++) {
      if (!narrated[stream[q2].idx]) continue;
      lastIdx = q2;
      narrCount++;
      if (contig === q2 - 1) contig = q2;      // پیوستگی از ابتدای جریان
    }
    // چند درصدِ قطعه‌هایی که به مدل داده شد، واقعاً در chunkNos آمد؟ اگر پاسخ
    // «قطعهٔ ۱ و قطعهٔ ۱۰» را نام ببرد و هشت قطعهٔ میانی را نگوید، حق نداریم
    // مکان‌نما را تا ته ببریم؛ آن هشت درس هرگز روایت نمی‌شدند و برنمی‌گشتند.
    var covRatio = stream.length ? (narrCount / stream.length) : 0;
    var gaps = [];
    for (var q4 = 0; q4 < stream.length; q4++) {
      if (!narrated[stream[q4].idx]) {
        gaps.push('قطعهٔ ' + stream[q4].no +
                  (stream[q4].slices > 1 ? '/' + stream[q4].slice : '') +
                  ' از «' + stream[q4].partName + '»');
      }
    }
    // روخوانی: هر بخش را با متنِ قطعه‌هایی که به آن نسبت داده می‌سنجیم
    var srcAll = stream.map(function (c) { return c.text; }).join(' ');
    var vbWorst = 0, vbSec = '';
    for (var vb = 0; vb < ep.sections.length; vb++) {
      var rr2 = verbatimRatio_(ep.sections[vb].narration, srcAll);
      if (rr2 > vbWorst) { vbWorst = rr2; vbSec = String(ep.sections[vb].heading || ''); }
    }
    if (vbWorst >= 0.35) {
      logLine_('درس‌نامه ' + epNum + ': نشانهٔ روخوانی — ' + Math.round(vbWorst * 100) +
               '٪ همپوشانیِ کلمه‌به‌کلمه در بخش «' + vbSec + '».');
      try {
        logSelfFinding_(hub, {
          priority: 'جدی', category: 'پرامپت درس‌نامه', key: 'sp-verbatim',
          title: 'متن درس‌نامه روخوانیِ قطعه‌ها بود، نه بازگوییِ آموزشی',
          detail: 'قسمت ' + epNum + ': بخش «' + vbSec + '» ' + Math.round(vbWorst * 100) +
                  '٪ با متنِ خامِ قطعه‌ها همپوشانیِ کلمه‌به‌کلمه دارد.',
          instruction: 'متنِ قطعه‌ها را کلمه‌به‌کلمه پشت سر هم نچین. همان مطالب را با ' +
                       'ساختار و زبانِ خودت به‌شکلِ یک روایتِ آموزشیِ پیوسته بگو؛ نقل‌قولِ ' +
                       'مستقیم فقط برای جمله‌های کلیدی و کوتاه.',
          owner: 'موتور', episode: epNum
        });
      } catch (eVb) {}
    }

    var narrChars = specialNarration_(ep).length;
    var wantChars = Math.round(specialTargetMin_() * speechCps_() * 60 * 1.09);
    /* ۶٫۷۵: نسبت ۰٫۴ بود و قسمتِ ۷:۴۸ (۴۶٪ هدف) بی‌صدا از زیرش رد شد —
       هشداری که برای نصفِ هدف هم نمی‌زند، هشدار نیست. حالا همان کفی که
       specialExpand_ رویش کار می‌کند: اگر تلاشِ عمیق‌ترنویسی هم بالا
       نیاوردش، همان‌جا گزارش می‌شود. */
    var thinR = Number(CFG.SPECIAL_MIN_OUTPUT_RATIO);
    if (!(thinR > 0 && thinR < 1)) thinR = 0.7;
    var thin = narrChars < wantChars * thinR;

    // تا کدام نقطهٔ جریان اجازهٔ پیشرفت داریم؟
    // فقط تا آخرین قطعهٔ «پیوسته‌ای» که واقعاً روایت شد. هیچ استثنایی — نه حتی
    // «نود درصدش که گفته شد» — چون همان ده درصد، درسِ کاملی است که اگر مکان‌نما
    // از رویش رد شود دیگر هرگز برنمی‌گردد. اگر مدل قطعه‌ای را جا بیندازد، همان
    // قطعه در قسمت بعد دوباره داده می‌شود و ایرادش هم ثبت می‌شود.
    // (کوتاه‌بودنِ متن جداگانه با یافتهٔ «sp-thin-episode» گزارش می‌شود؛ این‌جا
    //  دخالتش نمی‌دهیم، وگرنه یک متنِ کوتاهِ درست هم مکان‌نما را قفل می‌کرد.)
    var upTo = (contig >= 0) ? contig : -1;
    if (upTo >= 0 && upTo < stream.length - 1 && gaps.length) {
      logLine_('درس‌نامه ' + epNum + ': ' + gaps.length + ' قطعه از ' + stream.length +
               ' در متن نیامد؛ مکان‌نما فقط تا قطعهٔ ' + (upTo + 1) + ' جلو رفت تا ' +
               'قطعه‌های نگفته در قسمت بعد بیایند.');
      try {
        logSelfFinding_(hub, {
          priority: 'متوسط', category: 'پرامپت درس‌نامه', key: 'sp-coverage-gap',
          title: 'قسمت درس‌نامه بعضی قطعه‌ها را جا انداخت',
          detail: 'قسمت ' + epNum + ': ' + narrCount + ' از ' + stream.length +
                  ' قطعه در chunkNos آمد. جا افتاده: ' + gaps.slice(0, 6).join(' ، ') +
                  '. مکان‌نما فقط تا قطعهٔ ' + (upTo + 1) + ' جلو رفت.',
          instruction: 'همهٔ قطعه‌هایی که به تو داده می‌شود باید در بخش‌ها پوشش داده شوند و ' +
                       'شمارهٔ هرکدام در chunkNos همان بخش بیاید؛ هیچ قطعه‌ای را رد نکن.',
          owner: 'موتور', episode: epNum
        });
      } catch (eGp) {}
    }

    var stuckKey = String(partRec.vals[SP.FILE - 1]);
    var stuckRaw = String(props_().getProperty(PK.SP_STUCK) || '');
    var stuckN = (stuckRaw.indexOf(stuckKey + ':') === 0)
                   ? (parseInt(stuckRaw.split(':')[1], 10) || 0) : 0;
    if (upTo < 0) {
      stuckN++;
      if (stuckN >= (CFG.SPECIAL_STUCK_LIMIT || 2)) {
        // دو بار پیاپی هیچ پیشرفتی نشد. اگر باز هم جلو نرویم، این مجموعه تا
        // ابد در جا می‌زند. پس کمینه جلو می‌رویم و ایراد را «جدی» ثبت می‌کنیم.
        upTo = Math.min(CFG.SPECIAL_MIN_CHUNKS, stream.length) - 1;
        stuckN = 0;
        logLine_('درس‌نامه: دو قسمتِ پیاپی بی‌پیشرفت؛ به‌ناچار تا قطعهٔ ' +
                 (upTo + 1) + ' جلو رفت.');
      }
      props_().setProperty(PK.SP_STUCK, stuckKey + ':' + stuckN);
      try {
        logSelfFinding_(hub, {
          priority: 'جدی', category: 'پرامپت درس‌نامه', key: 'sp-no-coverage',
          title: 'قسمت درس‌نامه هیچ قطعه‌ای را پوشش نداد',
          detail: 'قسمت ' + epNum + ': ' + stream.length + ' قطعه داده شد، ' +
                  narrChars + ' نویسه متن برگشت، و هیچ شماره‌ای در chunkNos نیامد. ' +
                  'مکان‌نما جلو نرفت تا محتوا از دست نرود.',
          instruction: 'در هر بخش، شمارهٔ قطعه‌هایی را که از آن‌ها روایت کردی حتماً در ' +
                       'chunkNos بنویس، و همهٔ قطعه‌هایی را که به تو داده می‌شود پوشش بده.',
          owner: 'موتور', episode: epNum
        });
      } catch (eNc) {}
    }
    if (upTo >= 0) {
      if (stuckN) props_().setProperty(PK.SP_STUCK, '');
      if (thin) {
        try {
          logSelfFinding_(hub, {
            priority: 'جدی', category: 'پرامپت درس‌نامه', key: 'sp-thin-episode',
            title: 'متن درس‌نامه خیلی کوتاه‌تر از هدف بود',
            detail: 'قسمت ' + epNum + ': ' + narrChars + ' نویسه در برابر هدفِ حدود ' +
                    wantChars + ' (' + Math.round(narrChars / (wantChars || 1) * 100) + '٪). ' +
                    /* «تلاش شد یا نه، و چرا نشد» باید همین‌جا باشد: بی این،
                       یافته می‌گوید کوتاه است و نمی‌گوید سدِ دوم هم رد شد. */
                    (xpd && xpd.tried
                      ? ('عمیق‌ترنویسی هم انجام شد و نتیجه نداد' +
                         (xpd.why ? ' — ' + xpd.why : '') + '. ')
                      : ('عمیق‌ترنویسی اجرا نشد' + (xpd && xpd.why ? ' — ' + xpd.why : '') + '. ')) +
                    'مکان‌نما فقط تا قطعهٔ ' + (upTo + 1) + ' از ' +
                    stream.length + ' جلو رفت.',
            instruction: 'متن هر قسمت باید حدود ' + Math.round(specialTargetMin_() * speechWpm_()) +
                         ' واژه باشد و همهٔ قطعه‌های داده‌شده را پوشش بدهد؛ کوتاه ننویس.',
            owner: 'موتور', episode: epNum
          });
        } catch (eTh) {}
      }
    }

    // مکان‌نمای هر قسمتِ پوشش‌داده‌شده جداگانه نوشته می‌شود
    var advNote = [];
    for (var cw = 0; cw < covers.length; cw++) {
      var last = null;
      for (var sx = 0; sx <= upTo && sx < stream.length; sx++) {
        if (stream[sx].cover === cw) last = stream[sx];
      }
      if (!last) continue;
      var pr2 = covers[cw].rec;
      pr2.vals[SP.DONE_TO - 1] = spCursorOf_(last.no, last.slice || 1, last.slices || 1);
      pr2.vals[SP.EPISODES - 1] = (String(pr2.vals[SP.EPISODES - 1] || '') + ' ' + epNum).trim();
      pr2.vals[SP.UPDATED - 1] = nowStr_();
      try { parts.sheet.getRange(pr2.row, 1, 1, SPART_HEADERS.length).setValues([pr2.vals]); }
      catch (e3) {}
      advNote.push('قسمت ' + pr2.vals[SP.SEQ - 1] + ' تا قطعهٔ ' + last.no);
    }

    rec.vals[SC.STATUS - 1] = SST.ACTIVE;
    var lastCov = coverInfo[coverInfo.length - 1];
    rec.vals[SC.CUR_PART - 1] = lastCov ? lastCov.partSeq : ctx.partSeq;
    rec.vals[SC.CUR_CHUNK - 1] = advNote.length
      ? Number(String(advNote[advNote.length - 1]).replace(/^.*قطعهٔ /, '')) || seg.toNo
      : 0;
    /* هنگامِ افزودن، سلول تمیز هم می‌شود: اگر تاریخی در آن نشسته باشد
       (که یک بار افتاده و برای همیشه مانده)، همین‌جا می‌رود و فقط
       شماره‌ها می‌مانند. هیچ شماره‌ای از دست نمی‌رود. */
    var epsNow = epNumsOf_(rec.vals[SC.EPISODES - 1]);
    if (epsNow.indexOf(Number(epNum)) === -1) epsNow.push(Number(epNum));
    epsNow.sort(function (a, b) { return a - b; });
    rec.vals[SC.EPISODES - 1] = epNumsJoin_(epsNow);
    rec.vals[SC.LAST_EP_AT - 1] = nowStr_();
    rec.vals[SC.UPDATED - 1] = nowStr_();
    rec.vals[SC.STORY - 1] = (String(rec.vals[SC.STORY - 1] || '') + '\n' +
      'قسمت ' + epNum + ' (' + ctx.partName + '، قطعهٔ ' + seg.fromNo + '–' + seg.toNo + '): ' +
      String(ep.summary || '').replace(/\n+/g, ' ').slice(0, 600)).trim().slice(-8000);
    var pendSp = { epNum: epNum, folderId: folder.getId(), row: sp.getLastRow(),
                   chunkIdx: 0, partNo: 1, files: [], phase: 'speak' };
    try { reg.sheet.getRange(rec.row, 1, 1, SERIES_HEADERS.length).setValues([rec.vals]); } catch (e4) {}
    /* ۲۳.۶: مکان‌نما جلو رفت ⇒ همین‌جا «در جریان»، پیش از شمارهٔ قسمت و درخواستِ غنی‌سازی (قرینهٔ بخشِ ۳). اجرایی که در آن
       فاصله کشته می‌شد، درسی را که مکان‌نما از رویش رد شده بود برای همیشه بی‌صدا می‌گذاشت. */
    props_().setProperty(PK.SP_PENDING, JSON.stringify(pendSp));
    props_().setProperty(PK.SP_SERIES, seriesKey);
    props_().setProperty(PK.SP_EP_NUM, String(epNum));

    // ── پیش از صدا: پنجرهٔ غنی‌سازیِ اینترنتی ──
    runStage_('متن: درخواستِ غنی‌سازی و ذخیرهٔ وضعیت');
    var manualNow = enrichForcePending_();
    var wantEnrich = enrichWorthWaiting_(CFG.SPECIAL_HOUR || 8);
    if (wantEnrich) {
      pendSp.phase = 'enrich';
      pendSp.enrichAt = nowStr_();
      if (!manualNow) pendSp.notBeforeHour = clampHour_(CFG.SPECIAL_HOUR, 8);
      writeEnrichRequest_(ENRICH_SHOW_SPECIAL, epNum, ep, ctx.chunks,
                          { seriesName: seriesName, partName: ctx.partName,
                            level: String(rec.vals[SC.LEVEL - 1] || ''),
                            topic: String(rec.vals[SC.TOPIC - 1] || ''),
                            about: String(rec.vals[SC.ABOUT - 1] || ''),
                            fromChunk: seg.fromNo, toChunk: seg.toNo });
    }
    props_().setProperty(PK.SP_PENDING, JSON.stringify(pendSp));
    if (!opt.oneshot) epWriteGuardDone_(ENRICH_SHOW_SPECIAL, 'produceSpecialEpisodeRetry');
    scheduleSpecialContinue_(wantEnrich ? 5 * 60 * 1000 : 45 * 1000);
    logLine_('درس‌نامه ' + epNum + ' نوشته شد؛ ' +
             (wantEnrich ? 'منتظرِ غنی‌سازیِ اینترنتی.' : 'صداگذاری در اجرای بعدی شروع می‌شود.'));
    return { ok: true, episode: epNum, series: seriesName, title: ep.title, pending: true };
  } catch (err) {
    logLine_('خطای درس‌نامه: ' + err.message);
    epWriteGuardEnd_(wg, err);
    try { lock.releaseLock(); } catch (e) {}
    throw err;
  }

  } finally { epWriteGuardEnd_(wg); runExit_('produceSpecialEpisode'); }
}

/** نشانِ درس‌نامه — عمداً در ستونِ جدا، تا با نشانِ برنامهٔ متنوع قاطی نشود. */
function markSpecialUsed_(hub, items, epNum) {
  if (!items || !items.length) return 0;
  var byCat = Object.create(null), n = 0;
  for (var i = 0; i < items.length; i++) {
    (byCat[items[i].cat] = byCat[items[i].cat] || []).push(items[i]);
  }
  var when = nowStr_();
  for (var cat in byCat) {
    if (!Object.prototype.hasOwnProperty.call(byCat, cat)) continue;
    var sh = hub.getSheetByName(cat);
    if (!sh) continue;
    var group = byCat[cat];
    var ids = {};
    for (var g = 0; g < group.length; g++) ids[String(group[g].id)] = true;
    var last = sh.getLastRow();
    if (last < 2) continue;
    var idCol = sh.getRange(2, COL.ID, last - 1, 1).getValues();
    var cur = sh.getRange(2, COL.SP_EP, last - 1, 2).getValues();
    var dirty = false;
    for (var r = 0; r < idCol.length; r++) {
      if (!ids[String(idCol[r][0] || '')]) continue;
      var prev = String(cur[r][0] || '');
      if (prev.split(/[,\s]+/).indexOf(String(epNum)) !== -1) continue;
      cur[r][0] = prev ? prev + ', ' + epNum : String(epNum);
      cur[r][1] = when;
      dirty = true; n++;
    }
    if (dirty) sh.getRange(2, COL.SP_EP, last - 1, 2).setValues(cur);
  }
  return n;
}

/**
 * ساختِ یک هشتگِ سالمِ تلگرام.
 * تلگرام هشتگ را سرِ اولین نویسهٔ غیرحرفی می‌بُرد. متنِ ما پر است از چیزهایی
 * که دقیقاً همین کار را می‌کنند و به چشم نمی‌آیند: نیم‌فاصله (U+200C) در
 * «درس‌نامه»، کسرهٔ اضافه (U+0650) در «تحلیلِ نمودار»، و همزهٔ روی «ه» در
 * «دورهٔ گن». پیش از این اصلاح، «#درس‌نامه» در تلگرام «#درس» می‌شد.
 */
function tgTag_(s) {
  var t = String(s === null || s === undefined ? '' : s).trim();
  t = t.replace(/[\u200c\u200f\u200e]/g, '_');        // نیم‌فاصله و نشانه‌های جهت
  t = t.replace(/[\u064B-\u065F\u0670]/g, '');        // اعراب و کسرهٔ اضافه
  t = t.replace(/\u0654/g, '');                        // همزهٔ روی حرف (دورهٔ)
  t = t.replace(/[#\s]+/g, '_');
  t = t.replace(/[^A-Za-z0-9_\u0621-\u064A\u066E-\u06D3\u06F0-\u06F9]/g, '');
  t = t.replace(/_+/g, '_').replace(/^_+|_+$/g, '');
  if (t.length > 60) t = t.slice(0, 60).replace(/_+$/, '');
  if (!t || t.length < 2) return '';
  if (/^[0-9\u06F0-\u06F9_]+$/.test(t)) return '';     // فقط رقم، هشتگ نیست
  return '#' + t;
}

function pushTag_(out, s, cap) {
  var t = tgTag_(s);
  if (!t) return;
  if (out.indexOf(t) !== -1) return;
  if (cap && out.length >= cap) return;
  out.push(t);
}

/** هشتگ‌های دقیق برای ردگیری در تلگرام. */
function specialTags_(ep, seriesName, partSeq, epNum) {
  var out = [];
  pushTag_(out, CFG.SPECIAL_SHOW_NAME);
  pushTag_(out, 'پادکست تخصصی');
  pushTag_(out, seriesName);
  if (partSeq) pushTag_(out, 'درس ' + partSeq);
  if (epNum) pushTag_(out, 'قسمت ' + epNum);
  var tags = (ep && ep.tags) || [];
  for (var i = 0; i < tags.length; i++) pushTag_(out, tags[i], 14);
  return out;
}

function varietyTags_(ep, cat, epNum) {
  var out = [];
  pushTag_(out, CFG.SHOW_NAME);
  pushTag_(out, cat);
  if (epNum) pushTag_(out, 'قسمت ' + epNum);
  var tags = (ep && ep.tags) || [];
  for (var i = 0; i < tags.length; i++) pushTag_(out, tags[i], 12);
  return out;
}

// ------------------------------------------------------- صداگذاری درس‌نامه

function produceSpecialContinue() {
  runEnter_('produceSpecialContinue');      // شاهدِ اجرا (۸.۵۴) — توضیح کنارِ produceEpisodeContinue
  try { return renderSpecialAudioStep_(); } finally { runExit_('produceSpecialContinue'); }
}

function clearSpecialTriggers_() {
  var ts = ScriptApp.getProjectTriggers();
  for (var i = 0; i < ts.length; i++) {
    if (ts[i].getHandlerFunction() === 'produceSpecialContinue') ScriptApp.deleteTrigger(ts[i]);
  }
}

function clearSpecialContinuation_() {
  clearSpecialTriggers_();
  try { props_().deleteProperty(PK.SP_CONT_DUE); } catch (e) {}
  epGuardDone_('special');
}

/** توضیحِ ترتیب و کارِ بندِ catch را در scheduleContinue_ بخوانید. */
function scheduleSpecialContinue_(ms) {
  epGuardDisarm_('special');
  var dueS = new Date().getTime() + ms;
  try { props_().setProperty(PK.SP_CONT_DUE, String(dueS)); } catch (e) {}
  try {
    clearSpecialTriggers_();
    trigAfterRoomy_('produceSpecialContinue', ms);
  } catch (eT) {
    try { props_().setProperty(PK.SP_CONT_DUE, String(new Date().getTime() - 60 * 60 * 1000)); } catch (e2) {}
    epTrigFailNote_('produceSpecialContinue', eT);
    throw eT;
  }
}

/** همان نگهبانِ برنامهٔ متنوع، برای درس‌نامه. توضیحش را آن‌جا بخوانید:
 *  ملاک «نوبتِ ادامه گذشته» است، نه «تریگری در فهرست هست». */
function resumeStalledSpecial_() {
  if (!props_().getProperty(PK.SP_PENDING)) return false;
  var hasTrigSp = false;
  try {
    var tsSp = ScriptApp.getProjectTriggers();
    for (var i = 0; i < tsSp.length; i++) {
      if (tsSp[i].getHandlerFunction() === 'produceSpecialContinue') { hasTrigSp = true; break; }
    }
  } catch (eT) { hasTrigSp = true; }
  var dueSp = Number(props_().getProperty(PK.SP_CONT_DUE) || 0);
  var nowSp = new Date().getTime();
  if (hasTrigSp && isFinite(dueSp) && dueSp > 0 && dueSp < nowSp + 12 * 60 * 60 * 1000 &&
      nowSp < dueSp + 12 * 60 * 1000) return false;
  scheduleSpecialContinue_(60 * 1000);
  logLine_('درس‌نامهٔ نیمه‌تمام پیدا شد و نوبتِ ادامه‌اش گذشته بود؛ صداگذاری دوباره زمان‌بندی شد.');
  return true;
}

/** بخش‌بندیِ درس‌نامه با لحن. مرورِ قسمت قبل، لحنِ خودش را دارد. */
function specialSegments_(ep, catHint) {
  var base = 'آرام، روشن و معلم‌وار. شمرده و با اطمینان، مثل مدرسی که می‌خواهد مطلب جا بیفتد. ' +
             'روی تعریف‌ها و اصطلاح‌ها تأکید کن و پیش از هر مفهوم تازه یک مکث کوتاه بگذار.';
  var segs = [];
  if (ep.hook) segs.push({ text: ep.hook, kind: 'hook', tone: '',
    style: base + ' این آغاز برنامه است: گرم و دعوت‌کننده.' });
  if (ep.recap) segs.push({ text: ep.recap, kind: 'body', tone: 'مرور',
    style: base + ' این مرورِ قسمت‌های قبل است: سریع‌تر و سبک‌تر از بدنهٔ درس.' });
  // «هدف و انتظارِ دوره» باید شنیده شود، نه فقط در سند نوشته شود — سه پرسشی
  // که کاربر صریح خواسته بود بخشی از خودِ برنامه باشند.
  var gt = goalSpeech_(ep);
  if (gt) segs.push({ text: gt, kind: 'goal', tone: '',
    style: base + ' این بخشِ «چرا این درس» است: شمرده، با تأکید، و کمی آهسته‌تر.' });
  /* بخشِ ۲۹ پایین‌تر از اینجاست، پس فراخوانش در try/catch — همان قاعدهٔ
     ۲۱→۲۲: هویستِ فایلِ سرهم‌شده این را می‌پوشاند ولی بارگذارِ جزئیِ
     آزمون‌ها نه، و درس‌نامه نباید به‌خاطرِ یک ReferenceError زمین بخورد. */
  var spotsAt = function (i, at) {
    try { return explainSpotsFor_(ep, i, at); } catch (eX) { return []; }
  };
  for (var i = 0; i < (ep.sections || []).length; i++) {
    var s = ep.sections[i];
    var t = (s.heading ? s.heading + '. ' : '') + (s.narration || '');
    if (!t.trim()) continue;
    var regS = voiceRegister_(catHint, s.tone, t);
    // «آن یک نفرِ دیگر» — پیش از بخش، اگر تحلیلِ جایگاه گفته باشد ابتدا.
    var pre = spotsAt(i, 'before');
    for (var p0 = 0; p0 < pre.length; p0++) {
      try { segs.push(explainSeg_(ep, pre[p0])); } catch (eS0) {}
    }
    segs.push({ text: t, kind: 'body', tone: String(s.tone || ''), secIndex: i,
                heading: String(s.heading || ''),
                style: base + (s.tone ? ' ' + s.tone : '') + ' ' + styleForRegister_(regS) });
    var post = spotsAt(i, 'after');
    for (var p1 = 0; p1 < post.length; p1++) {
      try { segs.push(explainSeg_(ep, post[p1])); } catch (eS1) {}
    }
  }
  if (ep.outro) segs.push({ text: ep.outro, kind: 'outro', tone: '',
    style: base + ' این پایانِ برنامه است: جمع‌بندی‌کننده و آرام.' });
  return segs;
}

/**
 * فقط **متنِ** تکه‌های گفتار، همان‌طور که گفتارساز گرفت — بی موسیقی، بی
 * نقش‌گزینی، و **بی هیچ اثرِ جانبی** (۸.۳۱).
 *
 * ══ چرا این تابع وجود دارد ══
 * تصویرِ ویدئو باید بداند هر جمله در کدام ثانیه گفته شد، و این را فقط با
 * بازسازیِ تکه‌ها و کنارِ هم گذاشتنشان با `_times.json` می‌شود فهمید. تا ۸.۳۰
 * این بازسازی با خودِ `buildSpecialChunks_` انجام می‌شد — که موسیقی هم
 * می‌چیند. دو عیبِ بی‌صدا، هر دو سنجیده روی درسِ ۵۹:
 *   ۱) تکه‌های موسیقی در تولید بودند و در بازسازی نه (۲۱ زمان، ۱۸ تکه)، و
 *      نگاشت **شماره‌به‌شماره** بود — پس پس از اولین پلِ موسیقی، هر کارت به
 *      زمانِ تکهٔ دیگری چسبید؛ پس از دومی، تا دو دقیقه زودتر. همان «متن و
 *      صدا اصلاً هماهنگ نبود».
 *   ۲) فراخوان شمارهٔ قسمت را با کلِ پروندهٔ قسمت پر می‌کرد، پس کلیدِ نقشهٔ
 *      موسیقی «special#[object Object]» می‌شد: نقشهٔ تازه از مدل، نوشتن روی
 *      حافظهٔ نقشهٔ **قسمتِ در حالِ تولید**، و «درس‌نامه [object Object]» در
 *      ایمیل.
 * متن همین‌جا ساخته می‌شود و `buildSpecialChunks_` عیناً همین زنجیره را دارد؛
 * `run_youtube_test.js` §۷۱ هر دو را کنارِ هم می‌سنجد تا از هم دور نشوند.
 */
function specialTextChunks_(ep, catHint) {
  var segs = specialSegments_(ep, catHint);
  var out = [];
  for (var i = 0; i < segs.length; i++) {
    var plainS = speakSanitize_(String(segs[i].text || ''));
    var spoken = speakSanitize_(speakTextOf_(ep, i, plainS));
    /* همان تکه‌های صداسازی، با حالت‌ها (۸.۴۰) — وگرنه شمارِ تکه‌ها با
       `_times.json` نمی‌خوانَد و کارت‌ها جابه‌جا می‌شوند. */
    var pieces = speakSegPieces_(ep, i, spoken);
    for (var j = 0; j < pieces.length; j++) {
      out.push({ text: pieces[j].t, seg: i, kind: String(segs[i].kind || 'body'),
                 secIndex: (segs[i].secIndex === undefined ? -1 : Number(segs[i].secIndex)) });
    }
  }
  return out;
}

/**
 * تکه‌های صوتیِ درس‌نامه — با نقش‌گزینی.
 * تا دیروز همهٔ درس‌نامه با یک صدای ثابت خوانده می‌شد و همان شد «تخصصی = زن».
 * حالا مثل برنامهٔ متنوع، هر قسمت گویندهٔ اصلیِ خودش را دارد و بخش‌ها بر پایهٔ
 * سرشتشان بین گویندگان تقسیم می‌شوند.
 */
function buildSpecialChunks_(ep, epNum, catHint) {
  var segs = specialSegments_(ep, catHint);
  // صدای مهمان (بخشِ ۳۲) — همان تصمیمِ ذخیره‌شده، همان اعمال.
  try {
    var perS = personaEnsure_(ep, ENRICH_SHOW_SPECIAL, epNum);
    if (perS) {
      logLine_('صدای مهمان روی ' + personaApply_(segs, perS) +
               ' بخش اعمال شد: ' + perS.name);
    }
  } catch (ePr2) { logLine_('صدای مهمان اعمال نشد: ' + ePr2.message); }
  if (CFG.TTS_CAST_ENABLED !== false) {
    try {
      var cast = ensureCast_(ep, ENRICH_SHOW_SPECIAL, epNum, catHint || '');
      assignSegmentVoices_(segs, cast, catHint || '');
      ep.__cast.note = castNote_(cast, segs);
      /* سهمِ زمانیِ هر گوینده همین‌جا ثبت می‌شود: `segs` بعد از
         صداگذاری از بین می‌رود و یوتیوب فردا فقط پروندهٔ قسمت را دارد. */
      try { castSpansRecord_(ep, segs); } catch (eSp) {}
      logLine_('نقش‌گزینیِ درس‌نامه: ' + ep.__cast.note);
    } catch (eC) { logLine_('نقش‌گزینیِ درس‌نامه انجام نشد: ' + eC.message); }
  }
  var out = [], bounds = [];
  for (var i = 0; i < segs.length; i++) {
    // همان قاعدهٔ برنامهٔ متنوع: متنِ صوتیِ اعراب‌دار + پاک‌سازی از شناسه و لینک
    var plainS = speakSanitize_(String(segs[i].text || ''));
    var spoken = speakSanitize_(speakTextOf_(ep, i, plainS));
    var pieces = speakSegPieces_(ep, i, spoken);
    // مرزِ واقعیِ هر قطعه — همان چیزی که «از همه جا از همه رنگ» هم دارد.
    // بی این، موسیقیِ میانه در درس‌نامه اصلاً پخش نمی‌شد.
    // وایب و گویندهٔ هر بخش هم با مرز می‌روند. بی این‌ها، انتخاب‌کنندهٔ
    // موسیقی فقط عنوانِ بخش را می‌دید — و «وایب» دقیقاً همان چیزی است که
    // موسیقی باید با آن بخوانَد، نه عنوان.
    // secIndex پلِ میانِ دو فضای شماره‌گذاری است: شمارهٔ بخش در ep.sections
    // و جای واقعیِ آن در فهرستِ تکه‌ها. تا ۵٫۶۴ این پل نبود و افکت با
    // شمردنِ تکه‌ها جا داده می‌شد — یعنی «بخشِ ۳» می‌شد «تکهٔ ۳»، که با
    // وجودِ hook و شکستنِ بخش‌های بلند، جای کاملاً دیگری است.
    bounds.push({ at: out.length, kind: String(segs[i].kind || 'body'),
                  secIndex: (segs[i].secIndex === undefined ? -1 : Number(segs[i].secIndex)),
                  heading: String(segs[i].heading || ''),
                  tone: String(segs[i].tone || ''),
                  voice: String(segs[i].voice || '') });
    for (var j = 0; j < pieces.length; j++) {
      out.push(speakMoodChunk_(pieces[j], segs[i].style, segs[i].voice || CFG.TTS_VOICE_SPECIAL));
    }
  }
  // موسیقی برای درس‌نامه هم، با همان سازوکار. بخشِ ۲۳ پایین‌تر است، پس
  // فراخوانش در try/catch — بارگذارِ جزئیِ آزمون‌ها نباید تولید را زمین بزند.
  try {
    var heads = ((ep && ep.sections) || []).map(function (x) { return String(x.heading || ''); })
                  .filter(Boolean).slice(0, 8).join(' · ');
    var mw = musicWrap_(out, null, {
      // «special» یعنی sfxAllow_ هر افکتی را رد می‌کند — سرشتِ درس‌نامه
      // شمرده و بی‌جلوه است و این خواستهٔ صریحِ صاحبِ برنامه بود.
      show: 'special', episode: epNum, sections: (ep && ep.sections) || [], bounds: bounds,
      // بی این trim، وقتی نامِ مجموعه خالی بود دسته «درس‌نامه — » می‌شد؛ همان
      // خطِ ناقص در _MUSIC-WISH.json نشسته بود.
      category: ('درس‌نامه — ' + String((ep && ep.series) || '')).replace(/\s*—\s*$/, ''),
      mood: 'آموزشی، شمرده',
      title: String((ep && ep.title) || ''), headings: heads,
      cast: (ep && ep.__cast && ep.__cast.note) ? String(ep.__cast.note) : '',
      plan: (ep && ep.music) || {} });
    if (mw && mw.chunks && mw.chunks.length) {
      if (mw.picks && mw.picks.length) {
        try { musicRecordOnce_(null, mw, 'special#' + epNum, 'درس‌نامه ' + epNum,
                               CFG.SPECIAL_SHOW_NAME); } catch (eU) {}
      }
      return mw.chunks;
    }
  } catch (eM) { logLine_('موسیقیِ درس‌نامه افزوده نشد: ' + eM.message); }
  return out;
}

/**
 * اگر متن از سقفِ «یک فایل» بلندتر شد، یک‌بار از مدل می‌خواهیم فشرده‌اش کند.
 *
 * ══ چرا کد، نه فقط پرامپت ══
 * سقف تا امروز فقط یک جملهٔ دستوری در پرامپت بود («از N نویسه بیشتر نشود»).
 * جمله را می‌شود نادیده گرفت و مدل هر روز نادیده می‌گرفت. خواستهٔ صاحبِ
 * برنامه «یک فایل» است، نه «به مدل گفتیم یک فایل». پس سنجه در کد است.
 *
 * ══ مرزی که رد نمی‌شود ══
 * نسخهٔ فشرده فقط وقتی پذیرفته می‌شود که *همان تعدادِ بخش* را داشته باشد و
 * هیچ بخشی خالی نباشد. فشرده‌کردن یعنی کوتاه‌تر گفتن، نه انداختنِ یک درس —
 * و یک درسِ افتاده دیگر هرگز برنمی‌گردد، چون مکان‌نما از رویش رد می‌شود.
 * اگر شرط برقرار نبود، متنِ اصلی می‌ماند و قسمت دو فایل می‌شود؛ دو فایل
 * بدتر از یک درسِ گم‌شده نیست.
 */
function specialCondense_(ep, capChars, epNum) {
  var have = specialNarration_(ep).length;
  if (!(capChars > 0) || have <= capChars) return { ep: ep, over: 0, tried: false };

  var need = Math.round(capChars * 0.93);        // کمی زیرِ سقف، نه دقیقاً رویش
  logLine_('درس‌نامه ' + epNum + ': متن ' + have + ' نویسه است و سقف ' +
           capChars + '؛ یک‌بار فشرده‌سازی خواسته شد.');

  var L = [
    'این متنِ یک قسمتِ درس‌نامهٔ فارسی است و ' + have + ' نویسه دارد.',
    'باید به حدود ' + need + ' نویسه برسد — یعنی حدود ' +
      Math.round((1 - need / have) * 100) + ' درصد کوتاه‌تر.',
    '',
    'قواعدِ سختِ فشرده‌سازی:',
    '۱) هیچ بخشی را حذف نکن. تعدادِ بخش‌ها و ترتیب و عنوان‌هایشان باید دقیقاً همان بماند.',
    '۲) هیچ مفهوم، اصطلاح، نام یا عددی را نینداز. آنچه کوتاه می‌شود، «طرزِ گفتن» است:',
    '   مثال‌های تکراری، بازگویی، مقدمه‌چینی، و جمله‌های توضیحیِ اضافه.',
    '۳) چیزِ تازه‌ای اضافه نکن.',
    '۴) همان قواعدِ نگارشی: بی رقم، بی لاتین، بی مارک‌داون، جمله‌های کوتاه.',
    '',
    'متنِ فعلی، به‌شکلِ JSON:',
    JSON.stringify({ hook: ep.hook || '', recap: ep.recap || '', outro: ep.outro || '',
                     sections: (ep.sections || []).map(function (x) {
                       return { heading: x.heading || '', narration: x.narration || '' }; }) })
  ];

  var out = null;
  try { out = geminiText_(L.join('\n'), SPECIAL_SCHEMA, 40960); } catch (e) {
    logLine_('فشرده‌سازیِ درس‌نامه انجام نشد: ' + e.message);
    return { ep: ep, over: have - capChars, tried: true };
  }

  var okShape = !!(out && out.sections &&
                   out.sections.length === (ep.sections || []).length);
  if (okShape) {
    for (var i = 0; i < out.sections.length; i++) {
      if (!String((out.sections[i] || {}).narration || '').trim()) { okShape = false; break; }
    }
  }
  if (!okShape) {
    logLine_('نسخهٔ فشرده بخشی کم داشت؛ متنِ اصلی نگه داشته شد (قسمت دو فایل می‌شود).');
    return { ep: ep, over: have - capChars, tried: true };
  }

  // چیزهایی که فشرده‌سازی به آن‌ها کاری ندارد از متنِ اصلی برداشته می‌شوند
  var merged = {};
  for (var k in ep) if (Object.prototype.hasOwnProperty.call(ep, k)) merged[k] = ep[k];
  merged.hook = out.hook || ep.hook;
  merged.recap = out.recap || ep.recap;
  merged.outro = out.outro || ep.outro;
  merged.sections = ep.sections.map(function (sec, i) {
    var n = {};
    for (var k2 in sec) if (Object.prototype.hasOwnProperty.call(sec, k2)) n[k2] = sec[k2];
    n.narration = out.sections[i].narration;
    return n;
  });

  var now = specialNarration_(merged).length;
  if (now >= have) {
    logLine_('نسخهٔ فشرده کوتاه‌تر نشد؛ متنِ اصلی نگه داشته شد.');
    return { ep: ep, over: have - capChars, tried: true };
  }
  logLine_('درس‌نامه ' + epNum + ': متن از ' + have + ' به ' + now + ' نویسه فشرده شد' +
           (now <= capChars ? ' — در یک فایل جا می‌شود.' : ' — هنوز از سقف بالاتر است.'));
  return { ep: merged, over: Math.max(0, now - capChars), tried: true };
}

/**
 * قرینهٔ فشرده‌سازی: متنی که خیلی کوتاه‌تر از هدف درآمده، **یک بار** با همان
 * قطعه‌های منبع عمیق‌تر نوشته می‌شود (۶٫۷۵).
 *
 * ══ چرا لازم شد ══
 * قسمتِ ۲۵ (۳۱ اوت) ۷:۴۸ شد در برابرِ هدفِ ۱۶ دقیقه‌ای. علت نه کمبودِ مواد
 * بود و نه خرابیِ مسیر: مدل ۴۲٬۰۰۰ نویسه منبع گرفت — کلِ بودجه، و توقفش هم
 * از سرِ تمام‌شدنِ بودجه بود نه تمام‌شدنِ متن — و ۴٬۳۰۰ نویسه نوشت. ده صفحه
 * کتاب در هفت دقیقه، و مکان‌نما از روی هر سه تکه رد شد؛ یعنی آن ده صفحه
 * دیگر برنمی‌گردد.
 *
 * دو چیز اجازه‌اش را داده بودند، و هر دو همان الگوی همیشگیِ این ریپوست:
 *   • **کفی که فقط در پرامپت گفته شود، کف نیست.** بدتر: خطِ «سقفِ سخت …
 *     کوتاه‌تر ایرادی ندارد» صراحتاً اجازهٔ کوتاه‌نویسی می‌داد.
 *   • **هشداری که آن‌قدر پایین کالیبره شده که نمی‌تواند بزند.** سدِ
 *     `sp-thin-episode` زیرِ ۴۰٪ هدف می‌زد و این قسمت ۴۶٪ بود: بی‌صدا گذشت.
 *
 * و چرا «کِش‌دادن» نیست: خواسته این است که از **خودِ منبع** عمیق‌تر گفته
 * شود — تعریف‌ها، مثال‌ها و استدلال‌هایی که در متن هست و در روایت نیامده.
 * پس منبع دوباره داده می‌شود، افزودنِ چیزِ بیرونِ منبع صریحاً ممنوع است، و
 * وارسیِ وفاداریِ همیشگی (که بعد از این اجرا می‌شود) نگهبانِ دوم است.
 * اگر منبع واقعاً بیش از این نداشت، متنِ اصلی می‌ماند — یک درسِ کوتاهِ راست
 * از یک درسِ بلندِ پُرشده بهتر است.
 */
function specialExpand_(ep, stream, capChars, epNum) {
  var out = { ep: ep, tried: false, from: 0, to: 0, why: '' };
  var have = specialNarration_(ep).length;
  out.from = have;
  out.to = have;
  if (!(capChars > 0)) { out.why = 'سقفی در کار نیست'; return out; }
  var ratio = Number(CFG.SPECIAL_FLOOR_RATIO);
  if (!(ratio > 0 && ratio < 1)) ratio = 0.75;
  var floor = Math.round(capChars * ratio);
  if (have >= floor) return out;                       // به‌اندازه هست
  var srcChars = 0;
  for (var s0 = 0; s0 < (stream || []).length; s0++) {
    srcChars += String(stream[s0].text || '').length;
  }
  /* منبعِ کم‌مایه حق دارد درسِ کوتاه بدهد. فقط وقتی می‌پرسیم که منبع
     دستِ‌کم دو برابرِ کمبود، متنِ نگفته دارد. */
  if (srcChars < (floor - have) * 2) {
    out.why = 'منبع بیش از این نداشت (' + srcChars + ' نویسه)';
    return out;
  }
  out.tried = true;
  var need = Math.round(capChars * 0.9);
  logLine_('درس‌نامه ' + epNum + ': متن ' + have + ' نویسه است و کفِ هدف ' + floor +
           '؛ یک‌بار عمیق‌ترنویسی خواسته شد.');

  var L = [
    'این متنِ یک قسمتِ درس‌نامهٔ فارسی است و ' + have + ' نویسه دارد،',
    'ولی باید حدود ' + need + ' نویسه باشد. متنِ فعلی، منبعِ زیر را خیلی',
    'فشرده گفته: مفهوم‌ها نام برده شده‌اند ولی باز نشده‌اند.',
    '',
    'کارِ تو: **همین متن را عمیق‌تر بنویس**، نه بلندتر.',
    '',
    'قواعدِ سخت:',
    '۱) تعدادِ بخش‌ها و ترتیب و عنوان‌هایشان دقیقاً همان می‌مانَد.',
    '۲) هرچه اضافه می‌شود باید **در متنِ منبعِ پایین** باشد: تعریفِ دقیق‌تر،',
    '   مثالی که در منبع آمده و تو نگفتی، گامِ استدلالی که جا افتاده،',
    '   تمایزی که منبع می‌گذارد و روایت رد شده. چیزی از بیرونِ منبع نیفزا.',
    '۳) پُرکننده ممنوع: بازگویی، مقدمه‌چینی، «همان‌طور که گفتیم»، تعریف و',
    '   تمجید از موضوع، و جمله‌ای که اگر برداری چیزی کم نمی‌شود.',
    '۴) هیچ جمله‌ای را که هست حذف نکن مگر برای بهترگفتنِ همان حرف.',
    '۵) همان قواعدِ نگارشی: بی رقم، بی لاتین، بی مارک‌داون، جمله‌های کوتاه.',
    '',
    '── متنِ فعلی (JSON) ──',
    JSON.stringify({ hook: ep.hook || '', recap: ep.recap || '', outro: ep.outro || '',
                     sections: (ep.sections || []).map(function (x) {
                       return { heading: x.heading || '', narration: x.narration || '' }; }) }),
    '',
    '── متنِ منبع ──'
  ];
  for (var i = 0; i < (stream || []).length; i++) {
    L.push('[قطعهٔ ' + (i + 1) + ']');
    L.push(String(stream[i].text || ''));
  }

  var res = null;
  try { res = geminiText_(L.join('\n'), SPECIAL_SCHEMA, 40960); }
  catch (e) {
    out.why = 'مدل جواب نداد: ' + e.message;
    logLine_('عمیق‌ترنویسیِ درس‌نامه انجام نشد: ' + e.message);
    return out;
  }
  var okShape = !!(res && res.sections &&
                   res.sections.length === (ep.sections || []).length);
  if (okShape) {
    for (var k = 0; k < res.sections.length; k++) {
      if (!String((res.sections[k] || {}).narration || '').trim()) { okShape = false; break; }
    }
  }
  if (!okShape) {
    out.why = 'نسخهٔ تازه بخشی کم داشت';
    logLine_('عمیق‌ترنویسی بخشی کم داشت؛ متنِ اصلی نگه داشته شد.');
    return out;
  }

  var merged = {};
  for (var kk in ep) if (Object.prototype.hasOwnProperty.call(ep, kk)) merged[kk] = ep[kk];
  merged.hook = res.hook || ep.hook;
  merged.recap = res.recap || ep.recap;
  merged.outro = res.outro || ep.outro;
  merged.sections = ep.sections.map(function (sec, i) {
    var n = {};
    for (var k2 in sec) if (Object.prototype.hasOwnProperty.call(sec, k2)) n[k2] = sec[k2];
    n.narration = res.sections[i].narration;
    return n;
  });
  var now = specialNarration_(merged).length;
  /* بلندتر نشد؟ همان می‌مانَد. و بالاتر از سقف هم نمی‌رود — وگرنه این
     تابع سقفی را می‌شکند که تابعِ قرینه‌اش برای رعایتش ساخته شده. */
  if (now <= have) {
    out.why = 'نسخهٔ تازه بلندتر نشد';
    logLine_('عمیق‌ترنویسی بلندتر نشد؛ متنِ اصلی نگه داشته شد.');
    return out;
  }
  if (now > capChars) {
    out.why = 'نسخهٔ تازه از سقف گذشت (' + now + ')';
    logLine_('عمیق‌ترنویسی از سقف گذشت؛ متنِ اصلی نگه داشته شد.');
    return out;
  }
  out.ep = merged; out.to = now;
  logLine_('درس‌نامه ' + epNum + ': متن از ' + have + ' به ' + now + ' نویسه عمیق‌تر شد.');
  return out;
}

/** متنِ گفتاریِ کلِ یک قسمتِ درس‌نامه — برای تشخیصِ سرشتِ کلی. */
function specialNarrationOf_(ep) {
  var L = [];
  for (var i = 0; i < ((ep && ep.sections) || []).length; i++) {
    L.push(String(ep.sections[i].narration || ''));
  }
  return L.join(' ').slice(0, 4000);
}

/** سه پرسشِ هدفِ دوره، به‌شکلِ گفتاری. */
function goalSpeech_(ep) {
  var g = (ep && ep.goal) || {};
  var L = [];
  if (g.problem) L.push('پیش از هر چیز روشن کنیم این درس به چه دردی می‌خورد. ' + g.problem);
  if (g.behavior) L.push('انتظارِ مدرس این است که بعد از این درس، این کار را متفاوت انجام بدهید. ' +
                         g.behavior);
  if (g.message) L.push('و اگر بخواهیم همهٔ این بخش را در یک جمله بگوییم: ' + g.message);
  return L.join(' ');
}

function specialNarration_(ep) {
  var L = [];
  if (ep.hook) L.push(ep.hook);
  if (ep.recap) L.push(ep.recap);
  var g2 = goalSpeech_(ep);
  if (g2) L.push(g2);
  for (var i = 0; i < (ep.sections || []).length; i++) {
    var s = ep.sections[i];
    if (s.heading) L.push(s.heading);
    if (s.narration) L.push(s.narration);
  }
  if (ep.outro) L.push(ep.outro);
  return L.join('\n\n');
}

/** نوشتن یا بازنویسیِ پروندهٔ وضعیتِ درس‌نامه (مرحلهٔ غنی‌سازی بازنویسی‌اش می‌کند). */
function writeSpecialJson_(folder, meta) {
  var body = JSON.stringify(meta);
  var it = folder.getFilesByName('_special.json');
  if (it.hasNext()) { var f = it.next(); f.setContent(body); return f; }
  return folder.createFile(Utilities.newBlob(body, 'application/json', '_special.json'));
}

function renderSpecialAudioStep_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    try { scheduleSpecialContinue_(2 * 60 * 1000); } catch (eL) {}
    return { ok: false, reason: 'locked', pending: true };
  }
  var deadline = new Date().getTime() + CFG.MAX_RUNTIME_MS;
  try {
    var raw = props_().getProperty(PK.SP_PENDING);
    if (!raw) return;
    var st = JSON.parse(raw);
    var folder = DriveApp.getFolderById(st.folderId);
    var it = folder.getFilesByName('_special.json');
    if (!it.hasNext()) { props_().deleteProperty(PK.SP_PENDING); throw new Error('فایل وضعیت درس‌نامه پیدا نشد.'); }
    var meta = JSON.parse(it.next().getBlob().getDataAsString());
    var ep = meta.ep, epNum = meta.epNum;
    /* نگهبانِ ادامه، پیش از هر کار (۸.۵۴) — توضیح کنارِ `epGuardBegin_` در بخشِ ۳. */
    var gdS = epGuardBegin_('special', epNum, st.phase || '', scheduleSpecialContinue_);
    runStage_('مرحلهٔ ' + (st.phase || '—'));
    if (gdS.killed) {
      logLine_('درس‌نامه ' + epNum + ': اجرای پیشینِ مرحلهٔ «' + (st.phase || '—') +
               '» کشته شد و نگهبان ادامه‌اش داد' +
               (gdS.armed ? '' : ' — ' + gdS.n + ' بارِ پیاپی در همین مرحله؛ نگهبان دیگر مسلح نمی‌شود') + '.');
    }

    var baseName = CFG.SPECIAL_SHOW_NAME + ' — ' + String(meta.seriesName).slice(0, 40) +
                   ' — قسمت ' + ('000' + epNum).slice(-3) + ' — ' + String(ep.title || '').slice(0, 40);

    // مرحلهٔ ناشناخته → صداگذاری. داستانش کنارِ SPEAK_PHASES_ آمده.
    if (st.phase && SPEAK_PHASES_.indexOf(st.phase) === -1) {
      logLine_('درس‌نامه ' + epNum + ': مرحلهٔ ناشناختهٔ «' + st.phase +
               '» (احتمالاً از نسخهٔ جلوتر)؛ مستقیم به صداگذاری می‌رود.');
      st.phase = 'audio';
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
    }

    // ── مرحلهٔ «انتظارِ غنی‌سازی» ──
    if (st.phase === 'enrich') {
      var g = enrichGate_(st, ENRICH_SHOW_SPECIAL, ep, epNum);
      if (!g.done) {
        scheduleSpecialContinue_(g.waitMs);
        return { ok: true, episode: epNum, pending: true, waitingEnrich: true };
      }
      meta.ep = ep;
      try { writeSpecialJson_(folder, meta); }
      catch (eW) { logLine_('ذخیرهٔ متنِ غنی‌شدهٔ درس‌نامه ناموفق: ' + eW.message); }
      st.phase = 'explain';
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      scheduleSpecialContinue_(45 * 1000);
      return { ok: true, episode: epNum, pending: true, enriched: !!g.applied };
    }

    // ── مرحلهٔ «عصری‌سازی»: آن یک نفرِ دیگر (بخشِ ۲۹) ──
    // پس از غنی‌سازی، تا متنِ نهایی را ببیند؛ و پیش از اعراب‌گذاری، تا متنش
    // هم اعراب بگیرد و هم بازبینی شود — خواستهٔ صریحِ کاربر.
    if (st.phase === 'explain') {
      var xr = { ok: false, n: 0, chars: 0, why: 'بخشِ ۲۹ در دسترس نبود' };
      try {
        if (explainOn_(ENRICH_SHOW_SPECIAL)) {
          xr = explainPlan_(ep, epNum, meta.seriesName || '');
        } else {
          xr = { ok: false, n: 0, chars: 0, why: 'خاموش است' };
        }
      } catch (eX) { xr = { ok: false, n: 0, chars: 0, why: eX.message }; }
      /* و بازبینیِ محتوایی — خواستهٔ صریحِ کاربر: «متنش … دوباره قبل از
         تولید بررسی بشه». در ۶٫۲۱ فقط از بازبینیِ *تلفظ* رد می‌شد، که
         دربارهٔ اعراب حرف می‌زند نه دربارهٔ معنا. */
      var xv = { kept: xr.n, dropped: 0, notes: [] };
      try { if (xr.ok) xv = explainReview_(ep); } catch (eXv) {}
      if (xv.dropped) {
        xr.n = xv.kept;
        logLine_('درس‌نامه ' + epNum + ': بازبینیِ عصری‌سازی ' + xv.dropped +
                 ' توضیح را انداخت — ' + xv.notes.join(' · '));
      }
      try { explainLog_(epNum, xr.n, xr.chars, xr.why); } catch (eXl) {}
      meta.ep = ep;
      try { writeSpecialJson_(folder, meta); } catch (eXw) {}
      st.phase = 'speak';
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      scheduleSpecialContinue_(45 * 1000);
      logLine_('درس‌نامه ' + epNum + ': عصری‌سازی — ' +
               (xr.n ? xr.n + ' جای توضیح‌دهنده (' + xr.chars + ' نویسه)' :
                       'بی توضیح‌دهنده' + (xr.why ? ' (' + xr.why + ')' : '')) + '.');
      return { ok: true, episode: epNum, pending: true, explained: xr.n };
    }

    // ── مرحلهٔ «متنِ صوتی» — اعراب‌گذاریِ کامل پیش از صدا (توضیح در speakStep_) ──
    if (st.phase === 'speak') {
      var segsSp = specialSegments_(ep, specialCatOf_(meta, 'sc'));
      var rsp = speakStep_(ep, segsSp, deadline, function () {
        meta.ep = ep; writeSpecialJson_(folder, meta);
      });
      if (!rsp.done) {
        scheduleSpecialContinue_(45 * 1000);
        logLine_('درس‌نامه ' + epNum + ': اعراب‌گذاریِ متنِ صوتی ادامه دارد (' +
                 speakStats_(ep, segsSp) + ').');
        return { ok: true, episode: epNum, pending: true, speaking: true };
      }
      st.speakRounds = (Number(st.speakRounds) || 0) + 1;
      if (rsp.failed && st.speakRounds < 2) {
        props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
        scheduleSpecialContinue_(60 * 1000);
        return { ok: true, episode: epNum, pending: true, speaking: true };
      }
      writeSpeakFile_(folder, baseName, ep, segsSp);
      meta.ep = ep;
      try { writeSpecialJson_(folder, meta); } catch (eWs) {}
      // فاصله، بعد بازبینی — همان ترتیبِ برنامهٔ متنوع (توضیح در speakReview_).
      /* `speak2` بازبینی **و** حالت‌ها (۸.۴۰) — قرینهٔ بخشِ ۳. */
      st.phase = (CFG.SPEAK_REVIEW === false && !speakMoodsOn_()) ? 'audio' : 'speak2';
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      scheduleSpecialContinue_((st.phase === 'speak2' && CFG.SPEAK_REVIEW !== false)
                               ? Math.max(60, (Number(CFG.SPEAK_REVIEW_MIN) || 3) * 60) * 1000
                               : 45 * 1000);
      logLine_('درس‌نامه ' + epNum + ': متنِ صوتی آماده شد — ' + speakStats_(ep, segsSp) + '.');
      return { ok: true, episode: epNum, pending: true, spoke: true };
    }

    // ── مرحلهٔ «بازبینیِ متنِ صوتی» ──
    if (st.phase === 'speak2') {
      var segsRv = specialSegments_(ep, specialCatOf_(meta, 'sc'));
      var persistRvS = function () { meta.ep = ep; writeSpecialJson_(folder, meta); };
      var rvS = { done: true, seen: 0, fixed: 0, learned: 0 };
      if (!st.revDone) {
        rvS = speakReview_(ep, segsRv, deadline, persistRvS, CFG.SPECIAL_SHOW_NAME + ' ' + epNum);
        if (!rvS.done) {
          scheduleSpecialContinue_(45 * 1000);
          logLine_('درس‌نامه ' + epNum + ': بازبینیِ متنِ صوتی ادامه دارد.');
          return { ok: true, episode: epNum, pending: true, reviewing: true };
        }
        st.revDone = true;
        props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      }
      /* حالت‌ها روی متنِ نهایی — قرینهٔ بخشِ ۳؛ قرینه‌ای که یکی‌اش وصل نباشد
         همان «قرینه‌ای که یک بار درست شد» است (۵٫۹۵). */
      var mdS = speakMoodsStep_(ep, segsRv, deadline, persistRvS, ENRICH_SHOW_SPECIAL, epNum);
      if (!mdS.done) {
        scheduleSpecialContinue_(mdS.retry ? 120 * 1000 : 45 * 1000);
        logLine_('درس‌نامه ' + epNum + ': حالت‌های لحن ادامه دارد' +
                 (mdS.retry ? ' (مدل جواب نداد؛ دوباره می‌پرسد)' : '') + '.');
        return { ok: true, episode: epNum, pending: true, moods: true };
      }
      if (mdS.plan) {
        logLine_('درس‌نامه ' + epNum + ': حالت‌ها — ' + mdS.plan.got + ' حالت در ' +
                 mdS.plan.asked + ' پرسش' + (mdS.plan.by ? '، با شیوهٔ ' + mdS.plan.by : '') +
                 ((mdS.plan.why || []).length ? ' (' + mdS.plan.why.slice(0, 2).join(' · ') + ')' : '') + '.');
      }
      writeSpeakFile_(folder, baseName, ep, segsRv);
      meta.ep = ep;
      try { writeSpecialJson_(folder, meta); } catch (eWr) {}
      st.phase = 'audio';
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      scheduleSpecialContinue_(45 * 1000);
      logLine_('درس‌نامه ' + epNum + ': بازبینیِ متنِ صوتی تمام شد — ' + rvS.seen +
               ' بخش وارسی، ' + rvS.fixed + ' اصلاح' +
               (rvS.learned ? '، ' + rvS.learned + ' واژه به تبِ تلفظ' : '') + '.');
      return { ok: true, episode: epNum, pending: true, reviewed: true };
    }

    // ── دروازهٔ «نه پیش از ساعتِ مقرر» ──
    if (st.notBeforeHour) {
      var nowH = nowHour_();
      if (isFinite(nowH) && nowH < Number(st.notBeforeHour)) {
        var waitM = Number(st.notBeforeHour) * 60 - nowMinuteOfDay_();
        scheduleSpecialContinue_(Math.max(60000, waitM * 60000));
        logLine_('درس‌نامه ' + epNum + ' آماده است؛ صداگذاری در ساعتِ ' +
                 st.notBeforeHour + ' شروع می‌شود.');
        return { ok: true, episode: epNum, pending: true, waitingClock: true };
      }
    }

    if (!st.phase || st.phase === 'audio') {
      /* ساختِ تکه‌ها پیش از پاک‌سازی — چون رانشِ شمارِ تکه‌ها خودش ممکن است
         پاک‌سازی را لازم کند. داستانش کنارِ chunkDriftReset_ آمده. */
      if (ep && meta && !ep.__seriesName && !ep.__seriesKey) { ep.__seriesName = String(meta.seriesName || ''); ep.__seriesKey = String(meta.seriesKey || ''); }
      var chunks = buildSpecialChunks_(ep, epNum, specialCatOf_(meta, 'cs'));
      chunkDriftReset_(st, chunks, 'درس‌نامه ' + epNum);
      // قرینهٔ همان خط در بخشِ ۳ — دو قرینه که یکی‌شان وصل نباشد، همان
      // عیبِ «قرینه‌ای که یک‌بار درست شد» است (۵٫۹۵).
      epDecisionsSave_(folder, meta, ep, writeSpecialJson_);

      if (st.chunkIdx === 0 && (!st.files || !st.files.length)) {
        try {
          var stale = folder.getFiles(), removed = 0;
          while (stale.hasNext()) {
            var sf = stale.next();
            // فقط تکه‌های صوتیِ خودِ همین قسمت. بی این شرط، هر فایلِ wav دیگری
            // که در این پوشه بود — مثلاً فایلی که «سامان‌دهیِ پوشه‌ها» تازه به
            // این‌جا آورده — هم پاک می‌شد؛ یعنی از دست رفتنِ صدای کاربر.
            if (/\.wav$/i.test(sf.getName()) &&
                sf.getName().indexOf(baseName) === 0) { sf.setTrashed(true); removed++; }
          }
          if (removed) logLine_('درس‌نامه: ' + removed + ' فایل صوتیِ بی‌صاحب پاک شد.');
        } catch (eC) {}
      }
      /* زمانِ واقعیِ هر تکه از اجرای پیشین ادامه پیدا می‌کند — وگرنه هر
         اجرا از صفر می‌شمرد و قسمتی که در سه اجرا ساخته شده، سه بار ثانیهٔ
         صفر می‌گرفت. `st` همان جایی است که بقیهٔ پیشرفت هم ذخیره می‌شود. */
      if (!Array.isArray(st.times)) st.times = [];
      var carry = null;                             // ۹.۴۰: مرزِ اجرا کنارِ موسیقی — همان `synthCarry_`ِ برنامهٔ متنوع
      try { carry = synthCarry_(st, chunks); } catch (eCa) { carry = null; }
      var baseFiles = carry ? st.files.slice(0, -1) : st.files.slice();
      var save = function (files, nextChunk, nextPart) {
        st.files = baseFiles.concat(files); st.chunkIdx = nextChunk; st.partNo = nextPart;
        props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      };
      var res = synthesizeStep_(chunks, baseName, folder, st.chunkIdx, st.partNo, deadline,
                                save, Number(st.secs) || 0, carry);
      st.files = baseFiles.concat(res.files);
      st.chunkIdx = res.chunkIdx; st.partNo = res.partNo;
      st.times = st.times.concat(res.times || []);
      st.secs = res.secs;
      if (!res.done) {
        props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
        scheduleSpecialContinue_(60 * 1000);
        logLine_('درس‌نامه ' + epNum + ': ' + st.chunkIdx + ' از ' + chunks.length + ' تکهٔ صوتی آماده شد.');
        return { ok: true, episode: epNum, pending: true };
      }
      try { epTimesSave_(folder, st.times, st.secs); } catch (eT) {}
      st.phase = (CFG.MERGE_AUDIO && st.files.length > 1) ? 'merge' : 'deliver';
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      scheduleSpecialContinue_(45 * 1000);
      return { ok: true, episode: epNum, pending: true };
    }

    if (st.phase === 'merge') {
      // همان دلیلِ برنامهٔ متنوع: ادغام نابخش‌پذیر است و نیمه‌کاره‌اش قابلِ
      // ادامه نیست، پس با وقتِ کم اصلاً شروع نمی‌شود.
      // شمارشِ «تلاش»، نه «موکول‌کردن»: کشته‌شدن در میانهٔ ادغام قابلِ گرفتن نیست.
      var mgSp = mergeStep_(st, baseName, folder, deadline, PK.SP_PENDING,
                            scheduleSpecialContinue_, 'درس‌نامه');
      if (!mgSp.done) {
        return { ok: true, episode: epNum, pending: true,
                 mergeLater: !mgSp.skipped, mergeSkipped: !!mgSp.skipped };
      }
      st.phase = 'deliver';
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      scheduleSpecialContinue_(30 * 1000);
      return { ok: true, episode: epNum, pending: true };
    }

    // ---- ارسال ----
    var hub = getHub_();
    var mgListSp = mergedList_(st.merged);
    // همان نکتهٔ برنامهٔ متنوع: گروهِ تک‌عضوی خودِ بخش است، پس دوباره در
    // فهرست نمی‌آید.
    var wholeIdsSp = {};
    for (var wj = 0; wj < mgListSp.length; wj++) {
      if (mgListSp[wj] && mgListSp[wj].id) wholeIdsSp[mgListSp[wj].id] = 1;
    }
    var totalBytes = 0, audioLinks = [];
    for (var f = 0; f < st.files.length; f++) {
      totalBytes += st.files[f].bytes;
      if (st.files[f].id && wholeIdsSp[st.files[f].id]) continue;
      audioLinks.push({ name: st.files[f].name, url: st.files[f].url });
    }
    var dur = mmss_(secondsOf_(totalBytes));
    // قرینهٔ همان خط در برنامهٔ ترکیبی — بی این، درس‌نامه بازهٔ گوینده نمی‌گیرد
    try { ep.__durationSec = Math.round(secondsOf_(totalBytes)); } catch (eDs) {}
    // قرینهٔ کالیبراسیونِ برنامهٔ متنوع — هر دو برنامه یک سقف دارند، پس هر دو
    // باید به همان اندازه‌گیری غذا بدهند (۶٫۲۹).
    /* ثبت‌ها **یک بار** (۸.۵۴): تحویل حالا ممکن است در دو اجرا تمام شود (پایین، پیش از
       تلگرام)، و هر کدام از این‌ها به تاریخچه‌ای می‌افزاید — دو بار یعنی آمارِ دوبرابر. */
    if (!st.recDone) {
      try { speechCalibRecord_(ep, totalBytes, 'درس‌نامه ' + epNum); } catch (eCal) {}
      try { speakSkipRecord_(ep, 'درس‌نامه ' + epNum, hub, epNum); } catch (eSk) {}
      try { speakMoodRecord_(ep, st.times, 'درس‌نامه ' + epNum); } catch (eMo) {}
      try { speakMoodFileSave_(folder, baseName, ep, st.times, 'درس‌نامه ' + epNum); } catch (eMf) {}
      st.recDone = 1;
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
    }
    for (var mj = mgListSp.length - 1; mj >= 0; mj--) {
      audioLinks.unshift({ name: mgListSp[mj].name, url: mgListSp[mj].url, whole: true });
    }

    var tags = specialTags_(ep, meta.seriesName, meta.partSeq, meta.epNum);
    var docBlob = Utilities.newBlob(specialHtml_(meta, audioLinks, dur, tags, folder),
                                    'text/html', baseName + '.html');
    var docFile = null;
    if (st.docId) { try { docFile = DriveApp.getFileById(st.docId); } catch (eD) { docFile = null; } }
    if (!docFile) {
      docFile = folder.createFile(docBlob);
      st.docId = docFile.getId();
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
    }

    var sp = ensureTab_(hub, CFG.SPECIAL_TAB, SPECIAL_HEADERS);
    sp.getRange(st.row, XC.DUR, 1, 3).setValues([[dur + ' دقیقه',
      audioLinks.map(function (x) { return x.url; }).join('\n'), docFile.getUrl()]]);

    if (!st.mailed) {
      // نشانِ «تلاش شد» پیش از خودِ ارسال ذخیره می‌شود. اگر اجرا دقیقاً بینِ
      // ارسال و ذخیرهٔ نتیجه کشته شود، اجرای بعد دوباره ایمیل نمی‌فرستد.
      if (!st.mailTried) {
        st.mailTried = nowStr_();
        props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
        var okMail = false;
        try { okMail = sendSpecialEmail_(meta, audioLinks, docBlob, dur, folder, tags); }
        catch (eMa) { logLine_('ایمیل درس‌نامه ناموفق: ' + eMa.message); mailFailNote_(eMa); }
        st.mailed = okMail ? 'ارسال شد ' + nowStr_() : 'ارسال ناموفق' + mailFailWhy_();
      } else {
        st.mailed = 'ارسال ناموفق (اجرا وسط ارسال قطع شد ' + st.mailTried + ')';
      }
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
    }
    sp.getRange(st.row, XC.MAIL).setValue(st.mailed);

    /* ══ تلگرام با وقتِ کامل، نه با ته‌ماندهٔ اجرا (۸.۵۴) ══
       تحویلِ درس‌نامه هاب را باز می‌کند، ثبت‌ها را می‌نویسد، ایمیل می‌فرستد و بعد
       دو فایلِ یکجای ۲۵ تا ۳۰ مگابایتی را به تلگرام بارگذاری می‌کند. ۶ اکتبر همین
       زنجیره پنج دقیقه طول کشید — یک دقیقه زیرِ سقفِ گوگل. وقت کم است ⇒ همین‌جا
       ذخیره و ادامه در اجرای تازه؛ هر چه پیش از این بود (ایمیل، سند، ثبت‌ها)
       نشان دارد و دوباره انجام نمی‌شود. */
    if (!st.tg && !st.tgSplit &&
        deadline - new Date().getTime() < Math.max(30000, Number(CFG.TG_MIN_MS) || 120000)) {
      st.tgSplit = 1;
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      scheduleSpecialContinue_(20 * 1000);
      logLine_('درس‌نامه ' + epNum + ': تلگرام به اجرای بعد رفت تا با وقتِ کامل بارگذاری شود.');
      return { ok: true, episode: epNum, pending: true, tgLater: true };
    }
    if (!st.tg) {
      var tgFiles = mgListSp.length ? mgListSp : st.files;
      var tg = 'تنظیم نشده';
      try { tg = sendTelegramSpecial_(meta, tgFiles, docBlob, dur, folder, tags); }
      catch (eT) { tg = 'ناموفق: ' + String(eT.message).slice(0, 150); logLine_('تلگرام درس‌نامه: ' + eT.message); }
      st.tg = tg;
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
    }
    sp.getRange(st.row, XC.TG).setValue(st.tg);

    // همان ترتیبِ برنامهٔ متنوع: نشان اول، ثبت بعد.
    if (!st.extLogged) {
      st.extLogged = true;
      props_().setProperty(PK.SP_PENDING, JSON.stringify(st));
      var nExtSp = logExtSources_(hub, ENRICH_SHOW_SPECIAL, epNum,
                                  (meta.ep && meta.ep.__extSources) || []);
      if (nExtSp) props_().setProperty(PK.ENRICH_AT, nowStr_());
    }

    try {
      markInstructionsApplied_(hub, meta.orders || [], epNum,
        'در درس‌نامه تزریق و قسمت منتشر شد');
    } catch (eI) {}

    props_().deleteProperty(PK.SP_PENDING);
    clearSpecialContinuation_();
    // شمارِ *تحویل‌شده*، نه شمارِ تکه‌های پیش از ادغام.
    //
    // ۲۳ اوت: قسمت ۱۴ در دو فایلِ «یکجا» تحویل شد، ولی هم سیاهه و هم
    // _STATUS.json «۷ فایل» نوشتند — شمارِ تکه‌های کوتاهِ پیش از ادغام. وارسیِ
    // سلامت هم بر همان بنا هشدار داد: «درس‌نامه در ۷ فایل فرستاده شد». هشداری
    // که عددش غلط است، اعتمادِ به بقیهٔ هشدارها را هم می‌بَرَد.
    var deliveredN = mgListSp.length ? mgListSp.length : st.files.length;
    logLine_('درس‌نامه ' + epNum + ' کامل شد (' + dur + '، ' + deliveredN + ' فایل صوتی' +
             (mgListSp.length && st.files.length > mgListSp.length
                ? ' — از ' + st.files.length + ' تکه چسبانده شد' : '') + ').');
    // مدت و تعدادِ فایل را نگه می‌داریم تا در _STATUS.json دیده شوند. تا امروز
    // هیچ‌کدام به فایلِ وضعیت نمی‌رسید: «از همه جا از همه رنگ» هر دو را داشت و
    // درس‌نامه هیچ‌کدام را. برای همین وقتی درس‌نامه دو تکه آمد، هیچ ناظری —
    // نه آدم نه کد — اصلاً نمی‌توانست ببیندش. سنجه شکست نخورد؛ داده وجود نداشت.
    try {
      props_().setProperty(PK.SP_LAST, JSON.stringify({
        episode: epNum, duration: dur, files: deliveredN,
        parts: st.files.length, at: nowStr_() }));
    } catch (eL) {}
    try { if (typeof calOutcome_ === 'function') calOutcome_(ENRICH_SHOW_SPECIAL, true, 'قسمتِ ' + epNum); } catch (eCo) {}   // ۲۱.۷

    /* ── جزوهٔ مجموعه ──
     * بخشِ ۲۶ جلوتر از این است، پس فراخوانش در try/catch است: در فایلِ
     * سرِهم‌شده hoisting نجاتش می‌دهد، ولی بارگذارِ جزئیِ آزمون‌ها با
     * ReferenceError می‌شکند و نباید قسمتِ تحویل‌شده را زمین بزند.
     *
     * اول **بدهی** ثبت می‌شود و بعد اگر وقت بود همان‌جا پرداخت. ترتیبش
     * مهم است: اگر اجرا وسطِ ساختِ جزوه کشته شود، بدهی سرِ جایش می‌مانَد و
     * کارِ شبانه پرداختش می‌کند. برعکسش یعنی یک درس بی‌صدا از جزوه جا
     * می‌مانَد — و هیچ‌کس هم خبردار نمی‌شود. */
    /* قسمتِ مرورِ بزرگ درسِ تازه نیست و به جزوه فصلی اضافه نمی‌کند: جزوه
       کتابِ درس‌هاست و مرور خلاصهٔ همان کتاب است. افزودنش به خودش کتاب را دو
       برابر می‌کند بی آنکه چیزی به آن بیفزاید — و بدتر، شمارشِ پوششِ جزوه
       را برای همیشه به‌هم می‌ریزد: قسمتی که هرگز فصلی ندارد، هر شب «عقب»
       شمرده می‌شود و هشدارِ handout-stuck هرگز بسته نمی‌شود. */
    /* ══ ۱۸.۱: کارِ ارزانِ مهم پیش از کارِ گرانِ اختیاری، و جزوه در اجرای خودش ══
       شاهد: ۱۲ نوامبر، `produceSpecialContinue` ۰۸:۵۸ — درس‌نامهٔ ۱۰۳ ساعتِ ۰۹:۰۱ «کامل شد» (ایمیل و تلگرام رفته)
       و اجرا با آخرین مرحلهٔ «مرحلهٔ deliver» کشته شد. بدهیِ جزوهٔ همان درس ۰۹:۲۷ با `handoutCatchUp` پرداخت شد
       («۱ درس وارد شد») ⇒ ساختِ جزوه در همین اجرا تمام نشده بود. ساختِ درجای جزوه بی بودجه صدا زده می‌شد
       («دستِ‌کم یکی همیشه») با فقط ~۹۰ ثانیه تا مهلت؛ و `ytDueAdd_` **پس از** آن بود، پس بدهیِ یوتیوب هم با
       اجرا مُرد و فقط پیمایشِ پشتیبان (`ytBackfill`) آن را برگرداند. حالا: یوتیوب اول؛ جزوه به اجرای یک‌بارهٔ
       `handoutCatchUp` با شش دقیقهٔ خودش؛ و فقط اگر آن تریگر ساخته نشد، همان ساختِ درجا با سدِ پیشین. */
    runStage_('تحویل: بدهیِ یوتیوب');
    try { ytDueAdd_(ENRICH_SHOW_SPECIAL, epNum, folder.getId(),
                    meta.seriesKey, meta.seriesName); }
    catch (eY) { logLine_('صفِ یوتیوب برای درس‌نامه ثبت نشد: ' + eY.message); }

    if (meta.recap) {
      logLine_('جزوه: قسمت ' + epNum + ' مرورِ بزرگ است، نه درسِ تازه؛ فصلی اضافه نشد.');
    } else try {
      runStage_('تحویل: جزوه');
      handoutDueAdd_(meta.seriesKey, epNum);
      var hdArmed = false;
      try { hdArmed = handoutDeferArm_(); } catch (eHa) { hdArmed = false; }
      var leftMs = deadline - new Date().getTime();
      if (hdArmed) {
        logLine_('جزوه: درسِ ' + epNum + ' در صف ماند؛ اجرای جدای جزوه یک دقیقهٔ دیگر می‌سازدش.');
      } else if (leftMs > (Number(CFG.HANDOUT_MIN_MS) || 90000)) {
        var hr = handoutRunDue_(1);
        logLine_('جزوه: ' + hr.done + ' به‌روز شد، ' + hr.left + ' در صف' +
                 (hr.notes.length ? ' — ' + hr.notes.join(' · ') : '') + '.');
      } else {
        logLine_('جزوه: وقتِ این اجرا نرسید؛ در صف ماند و کارِ شبانه می‌سازدش.');
      }
    } catch (eH) { logLine_('جزوهٔ مجموعه ساخته نشد: ' + eH.message); }

    if (meta.oneshot) { try { spOneShotDone_(hub, meta, epNum); } catch (eOs) { logLine_('درس‌نامهٔ استثنایی: بستن نشد — ' + eOs.message); } }
    runStage_('تحویل: نوشتنِ وضعیت');
    /* نوشتنِ وضعیت **آخرین** کار است (۹.۷۱)، نه پیش از بدهیِ جزوه و یوتیوب و `SP_LAST`: نوشتنی که
       ۲۰ اکتبر ۳۵۳ ثانیه شد و اجرا را کُشت، هر چه پس از خودش بود را می‌بُرد — و وقتِ ساختِ جزوه را هم می‌خورد. */
    try { statusAfterRun_(hub, 'درس‌نامه ' + epNum + ' کامل شد'); } catch (eS) {}
    return { ok: true, episode: epNum, duration: dur, telegram: st.tg, done: true };
  } catch (err) {
    logLine_('خطای صداگذاری درس‌نامه: ' + err.message);
    if (props_().getProperty(PK.SP_PENDING)) {
      try { scheduleSpecialContinue_(10 * 60 * 1000); } catch (e2) {}
    }
    throw err;
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/** نامِ جدا برای تلاشِ دوباره — داستانش کنارِ `busyRetry_` در بخشِ ۳ است. */
/* ══ درس‌نامهٔ استثنایی، تک‌قسمتی (۲۲.۰) ══
   صاحبِ برنامه: «فقط برای همین یک فایل، یک قسمت با خطِ لولهٔ کاملِ درس‌نامه … در پلی‌لیستِ «از همه جا» … در کنارِ تولیدِ
   عادیِ چهارشنبه؛ قسمتِ عادی سرِ جایش بماند.» تولیدِ موازی (`seriesPar`) این نیست — آن یک‌درمیان است و جای قسمتِ عادی را
   می‌گرفت. پس یک درِ جدا، که فقط پس از تحویلِ قسمتِ عادیِ همان روز باز می‌شود، از همان `produceSpecialEpisode` می‌رود
   (دستی ⇒ بی دروازهٔ تقویم و بی «روزی یکی»)، و پس از تحویل خودش را می‌بندد. هیچ تنظیمِ دیگری عوض نمی‌شود. */
function spOneShotCfg_() {
  var c = CFG.SP_ONESHOT;
  return (c && c.file) ? c : null;
}
function spOneShotState_() {
  try { return JSON.parse(props_().getProperty(PK.SP_ONESHOT) || '{}') || {}; } catch (e) { return {}; }
}
function spOneShotSave_(patch) {
  var o = spOneShotState_();
  for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) o[k] = patch[k];
  try { props_().setProperty(PK.SP_ONESHOT, JSON.stringify(o)); } catch (e) {}
  return o;
}
/** مجموعهٔ این فایل در رجیستری، و اینکه همهٔ قطعه‌هایش رسیده‌اند. ⇒ {ok, rec, why} */
function spOneShotResolve_(hub, reg) {
  var c = spOneShotCfg_();
  if (!c) return { ok: false, why: 'پیکربندی ندارد' };
  var parts = readSeriesParts_(hub), pr = parts.byFile[String(c.file)];
  if (!pr || !pr.key) return { ok: false, why: 'فایل هنوز در «' + CFG.SERIES_PART_TAB + '» نیست (اسکنِ مجموعه‌ها ندیده)' };
  var n = Number(pr.vals[SP.CHUNKS - 1]) || 0, need = Number(c.chunks) || 0;
  if (need && n < need) return { ok: false, why: 'فقط ' + n + ' از ' + need + ' قطعه رسیده' };
  var rec = (reg || readSeriesReg_(hub)).byKey[pr.key];
  if (!rec) return { ok: false, why: 'ردیفِ رجیستری برای «' + pr.key + '» نیست' };
  var done = Number(pr.vals[SP.DONE_TO - 1]) || 0;
  if (n && done >= n) return { ok: false, why: 'قطعه‌های این فایل پیش‌تر مصرف شده‌اند' };
  return { ok: true, rec: rec, key: pr.key, chunks: n };
}
/** ساعتی (بخشِ ۳۶، کنارِ `epCatchUp_`). ⇒ چه کرد، برای آزمون. `opt`: {today, hour} */
function spOneShotTick_(opt) {
  opt = opt || {};
  var c = spOneShotCfg_();
  if (!c) return 'خاموش';
  var st = spOneShotState_();
  if (st.state === 'تحویل شد' || st.state === 'منقضی') return st.state;
  var P = props_();
  var today = opt.today || String(nowStr_()).slice(0, 10);
  var h = (opt.hour !== undefined) ? Number(opt.hour) : Number(Utilities.formatDate(new Date(), CFG.TIMEZONE, 'H'));
  if (today < String(c.day)) return 'پیش از روز';
  if (today > String(c.until || c.day)) {
    spOneShotSave_({ state: 'منقضی', why: 'تا ' + (c.until || c.day) + ' قسمتِ عادیِ درس‌نامه تحویل نشد؛ استثنا اجرا نشد', at: nowStr_() });
    try { mailQueue_('sp-oneshot', 'درس‌نامهٔ استثنایی اجرا نشد', spOneShotState_().why); } catch (eM) {}
    return 'منقضی';
  }
  if (h < (Number(CFG.SPECIAL_HOUR) || 8) + 1 || h >= (Number(CFG.EP_CATCHUP_LAST_H) || 20)) return 'بیرون از ساعت';
  if (P.getProperty(PK.SP_PENDING)) return 'درس‌نامه در جریان';
  var tries = st.day === today ? (Number(st.tries) || 0) : 0;
  if (tries >= 3) return 'سقفِ تلاشِ امروز';
  /* تلاشی که همین تازگی راه افتاد یا وسطِ نوشتن است، فرصت دارد؛ بی این، هر ساعت یک اجرای دوم روی همان کار می‌نشست.
     ولی «در ساخت»ی که دو ساعت بی SP_PENDING مانده یعنی اجرا پیش از ثبت مُرد — دوباره، تا سقفِ روز. */
  var ageM = (Date.now() - parseWhen_(String(st.at || ''))) / 60000;
  if (st.state === 'راه افتاد' && ageM < 60) return 'راه افتاده';
  if (st.state === 'در ساخت' && ageM < 120) return 'در ساخت';
  var last = {};
  try { last = JSON.parse(P.getProperty(PK.SP_LAST) || '{}') || {}; } catch (eL) { last = {}; }
  if (String(last.at || '').slice(0, 10) !== today) return 'منتظرِ قسمتِ عادیِ امروز';   // جای قسمتِ عادی را نمی‌گیرد
  spOneShotSave_({ day: today, tries: tries + 1, state: 'راه افتاد', at: nowStr_() });
  try {
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'produceSpecialOneShot') ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('produceSpecialOneShot').timeBased().after(60000).create();
  } catch (eT) { logLine_('درس‌نامهٔ استثنایی: تریگر ساخته نشد — ' + eT.message); return 'تریگر نشد'; }
  logLine_('درس‌نامهٔ استثنایی: قسمتِ عادیِ امروز (' + (last.episode || '?') + ') تحویل شد؛ استثنا راه افتاد (تلاشِ ' + (tries + 1) + ').');
  return 'راه افتاد';
}
/** تریگرِ تک‌بارِ استثنا. */
function produceSpecialOneShot() {
  return produceSpecialEpisode({ manual: true, oneshot: true });
}
/** پس از تحویل: وضع بسته می‌شود و مجموعه «تمام‌شده» — هرگز به صفِ عادی نمی‌رسد. */
function spOneShotDone_(hub, meta, epNum) {
  var reg = readSeriesReg_(hub || getHub_()), rec = reg.byKey[String(meta.seriesKey || '')];
  if (rec) markSeriesDone_(reg, rec);
  spOneShotSave_({ state: 'تحویل شد', ep: epNum, key: String(meta.seriesKey || ''), doneAt: nowStr_(), why: '' });
  logLine_('درس‌نامهٔ استثنایی: قسمتِ ' + epNum + ' («' + String((meta.ep || {}).title || '') + '») تحویل شد؛ مجموعه بسته شد و استثنا خاموش است.');
}
/** خطِ وضعیت — همیشه، تا روزی که پیکربندی هست. */
function spOneShotStatus_() {
  var c = spOneShotCfg_();
  if (!c) return null;
  var st = spOneShotState_();
  var s = st.state || 'منتظرِ روز';
  return { file: c.file, day: c.day, state: s, ep: st.ep || null, key: st.key || '', why: st.why || '', at: st.at || '',
           line: '🎯 درس‌نامهٔ استثنایی «' + c.name + '» (' + c.day + '، پلی‌لیستِ «از همه جا»): ' + s +
                 (st.ep ? ' — قسمتِ ' + st.ep : '') + (st.why ? ' — ' + st.why : '') + '.' };
}

function produceSpecialEpisodeRetry() {
  try { clearRetryTriggers_('produceSpecialEpisodeRetry'); } catch (e) {}
  return produceSpecialEpisode();
}
