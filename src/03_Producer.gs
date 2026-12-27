/**
 * 03_Producer.gs — تولید قسمت پادکست
 *
 * انتخاب آیتم‌ها از CONTENT-HUB (تلفیق ویدیو + عکس) → نگارش متن با Gemini →
 * تبدیل به گفتار فارسی → ذخیره در OUTPUT → ثبت در تب «پادکست‌ها» → ایمیل.
 */

// ------------------------------------------------------------ تماس با Gemini

/* ══ کنتور: مصرفِ واقعیِ جمینای، روز به روز، از شمارشِ خودِ گوگل (۱۹.۹) ══
 * صاحبِ برنامه پس از ۱۹.۷: «اجرایی ببین نه حدسی — آیا مصرف واقعاً پایین می‌آید؟» تا امروز تنها عددِ روزانهٔ موتور شمارِ
 * تصویر بود؛ توکنِ متن و صدا هیچ‌جا شمرده نمی‌شد، پس «کمتر شد» فقط از صورت‌حسابِ ماهِ بعد معلوم می‌شد. هر پاسخِ
 * generateContent خودش `usageMetadata` دارد (همان عددی که گوگل پولش را می‌گیرد)؛ این‌جا تنها گلوگاهِ متن، صدا و تصویر
 * است (`geminiText_`، `geminiShort_`، TTS و `lvGenOne_` همه از `geminiFetch_` می‌گذرند). کنار هر روز تصمیمِ تقویمِ همان
 * روز هم نشسته (`gemUseCal_`)، تا «روزِ تولید» و «روزِ تعطیل» با عددِ واقعی مقایسه شوند.
 * هرگز فراخوان را نمی‌کُشد: هر خطا بلعیده می‌شود. ⇒ {d: {'yyyy-MM-dd': {m: {model: [فراخوان، ورودی، خروجی]}, cal: {show: 1|0}}}} */
function gemUseDay_() { return Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd'); }
function gemUseLoad_() {
  try { var o = JSON.parse(props_().getProperty(PK.GEM_USE) || '{}') || {}; if (!o.d) o.d = {}; return o; }
  catch (e) { return { d: {} }; }
}
function gemUseSave_(o) {
  var today = gemUseDay_();
  var ks = Object.keys(o.d).filter(function (k) { return k !== today; }).sort();   // امروز هرگز بریده نمی‌شود، به هر ترتیبی
  while (ks.length > (Number(CFG.GEM_USE_KEEP_DAYS) || 14) - 1) delete o.d[ks.shift()];
  /* سقفِ هر مقدار در Properties ۹ کیلوبایت است (۱۵.۴: دفتری که از آن رد شد، بی‌صدا یخ زد). قدیمی‌ترین روز اول می‌رود؛
     امروز هرگز. */
  var t = JSON.stringify(o);
  while (t.length > 8000 && ks.length) { delete o.d[ks.shift()]; t = JSON.stringify(o); }
  props_().setProperty(PK.GEM_USE, t);
}
function gemMeter_(url, j) {
  try {
    var mm = String(url || '').match(/\/models\/([^:?\/]+)/), model = mm ? mm[1] : 'other';
    var u = (j && j.usageMetadata) || {};
    var inT = Number(u.promptTokenCount) || 0;
    var outT = (Number(u.candidatesTokenCount) || 0) + (Number(u.thoughtsTokenCount) || 0);
    var o = gemUseLoad_(), day = gemUseDay_();
    var rec = o.d[day] || (o.d[day] = { m: {} });
    if (!rec.m) rec.m = {};
    var a = rec.m[model] || (rec.m[model] = [0, 0, 0]);
    a[0] += 1; a[1] += inT; a[2] += outT;
    gemUseSave_(o);
  } catch (e) {}
}
/** تصمیمِ تقویم کنارِ مصرفِ همان روز (از `calDecRemember_`). */
function gemUseCal_(key, iso, ok) {
  try {
    var o = gemUseLoad_();
    var rec = o.d[iso] || (o.d[iso] = { m: {} });
    if (!rec.cal) rec.cal = {};
    rec.cal[String(key)] = ok ? 1 : 0;
    gemUseSave_(o);
  } catch (e) {}
}
/**
 * برای `_STATUS.gemUse` و یادداشتِ ایمیلِ ۱۰: هر روزِ کامل (نه امروزِ نیمه‌کاره) یکی از سه دسته است — «تولید» (دست‌کم یک
 * برنامه ساخته شد)، «تعطیل» (هر دو تعطیل) یا «نامعلوم» (تصمیمی ثبت نشده). میانگینِ دو دستهٔ اول کنارِ هم: همان سنجه‌ای که
 * کاهشِ مصرف را نشان می‌دهد یا نمی‌دهد. عددِ تصویر = فراخوانِ مدل‌هایی که نامشان «image» دارد.
 */
function gemUseStatus_() {
  var o = gemUseLoad_(), today = gemUseDay_(), out = { days: [], line: '' };
  var ks = Object.keys(o.d).sort();
  var agg = { on: { n: 0, tok: 0, img: 0, calls: 0 }, off: { n: 0, tok: 0, img: 0, calls: 0 } };
  for (var i = 0; i < ks.length; i++) {
    var rec = o.d[ks[i]] || {}, m = rec.m || {}, tok = 0, img = 0, calls = 0;
    for (var md in m) {
      var a = m[md] || [0, 0, 0];
      calls += a[0]; tok += a[1] + a[2];
      if (/image/i.test(md)) img += a[0];
    }
    var cal = rec.cal || {}, vals = Object.keys(cal).map(function (k) { return cal[k]; });
    var kind = !vals.length ? 'نامعلوم' : (vals.indexOf(1) !== -1 ? 'تولید' : 'تعطیل');
    out.days.push({ day: ks[i], kind: kind, calls: calls, tok: tok, img: img, cal: cal, m: m });
    if (ks[i] === today || kind === 'نامعلوم') continue;
    var g = kind === 'تولید' ? agg.on : agg.off;
    g.n++; g.tok += tok; g.img += img; g.calls += calls;
  }
  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (e) { return String(n); } };
  var kt = function (n) { return fa(Math.round(n / 1000)) + ' هزار توکن'; };
  var avg = function (g) { return g.n ? { tok: g.tok / g.n, img: g.img / g.n, calls: g.calls / g.n } : null; };
  out.onAvg = avg(agg.on); out.offAvg = avg(agg.off); out.onDays = agg.on.n; out.offDays = agg.off.n;
  var t = out.days.length ? out.days[out.days.length - 1] : null;
  var L = ['📊 مصرفِ جمینای (شمارشِ خودِ گوگل در پاسخ‌ها):'];
  if (t && t.day === today) L.push('امروز تا این ساعت ' + kt(t.tok) + '، ' + fa(t.img) + ' تصویر، ' + fa(t.calls) + ' فراخوان');
  if (out.onAvg) L.push('روزِ تولید (' + fa(agg.on.n) + ' روز) میانگین ' + kt(out.onAvg.tok) + ' و ' + fa(Math.round(out.onAvg.img)) + ' تصویر');
  if (out.offAvg) L.push('روزِ تعطیل (' + fa(agg.off.n) + ' روز) میانگین ' + kt(out.offAvg.tok) + ' و ' + fa(Math.round(out.offAvg.img)) + ' تصویر');
  if (out.onAvg && out.offAvg && out.onAvg.tok > 0) {
    out.offPct = Math.round(100 * (1 - out.offAvg.tok / out.onAvg.tok));
    L.push('روزِ تعطیل ' + fa(out.offPct) + '٪ کمتر از روزِ تولید');
  } else if (!out.offAvg) L.push('هنوز هیچ روزِ تعطیلِ کاملی شمرده نشده');
  out.line = L.join(' · ');
  return out;
}

/* ══ ۲۰.۲ — «حسابِ پرداخت بدهی دارد»: کاری که فقط از صاحبِ برنامه برمی‌آید، و همان لحظه ══
 * ۲ دسامبر هر دو پادکست ساخته نشدند: هر فراخوانِ جمینای 403 گرفت با «There are issues with your billing account, please
 * resolve / pay your outstanding balance». موتور سه بار جبران کرد (بی‌فایده — بدهی با تلاشِ دوباره پاک نمی‌شود) و تنها شاهد
 * یک سطر میانِ ۴۹ سطرِ ایمیلِ ۱۰ بود: «در گزارش ۸ سطر خطا ثبت شده» — بی «⟨شما⟩» و بی گفتنِ اینکه کار چیست.
 * این تنها گلوگاهِ همهٔ فراخوان‌هاست، پس همین‌جا شناخته می‌شود: روزی یک بار تلگرام و ایمیلِ **فوری** (مثلِ پشتیبانِ
 * شکسته — تا ۱۰ صبح نمی‌شود صبر کرد، پادکستِ ۷ صبح همین الان نیامده)، و سطرِ «⟨شما⟩» در سلامت تا ۲۴ ساعت پس از
 * آخرین 403. هرگز فراخوان را عوض نمی‌کند و هرگز پرتاب نمی‌کند. */
function gemBillingIs_(txt) { return /billing account|outstanding balance|BILLING_DISABLED|billing (is )?(not )?(enabled|disabled)/i.test(String(txt || '')); }
function gemBillingLoad_() {
  try { return JSON.parse(props_().getProperty(PK.GEM_BILLING) || '{}') || {}; } catch (e) { return {}; }
}
function gemBillingHit_(txt) {
  if (!gemBillingIs_(txt)) return false;
  var o = gemBillingLoad_(), now = nowStr_(), day = gemUseDay_();
  var proj = (String(txt).match(/projects\/(\d+)/) || [])[1] || '';
  if (o.day !== day) { o.first = now; o.n = 0; }
  o.day = day; o.last = now; o.n = (Number(o.n) || 0) + 1; o.proj = proj;
  var tell = o.told !== day;
  if (tell) o.told = day;
  props_().setProperty(PK.GEM_BILLING, JSON.stringify(o));
  if (!tell) return true;
  var msg = 'جمینای همهٔ درخواست‌ها را با 403 رد می‌کند: «حسابِ پرداختِ Google Cloud' + (proj ? ' (پروژهٔ ' + proj + ')' : '') +
            ' بدهی یا ایراد دارد». تا تسویه نشود هیچ پادکست، تصویر یا تحلیلی ساخته نمی‌شود. کارِ شما: Google Cloud Console ⇒ ' +
            'Billing ⇒ پرداختِ بدهی. پس از آن کاری لازم نیست — جبرانِ خودکارِ موتور قسمتِ امروز را دوباره می‌سازد.';
  try { if (tgEnabled_()) tgSend_('⛔️ <b>صورت‌حسابِ جمینای</b>\n' + tgEsc_(msg) + '\n🕒 ' + tgEsc_(now)); } catch (e1) {}
  try {
    MailApp.sendEmail({ to: CFG.EMAIL_TO, subject: 'موتور محتوا — جمینای به‌خاطرِ صورت‌حساب متوقف است (کارِ شما)',
      htmlBody: '<div dir="rtl" style="font-family:Tahoma">' + msg + '<br>🕒 ' + now + '</div>' });
  } catch (e2) {}
  try { logLine_('⛔ صورت‌حسابِ جمینای: ' + msg); } catch (e3) {}
  return true;
}
/** سطرِ سلامت: تا ۲۴ ساعت پس از آخرین 403ِ صورت‌حساب ⇒ «⟨شما⟩»؛ وگرنه null. */
function gemBillingLine_() {
  var o = gemBillingLoad_();
  if (!o.last) return null;
  var t = new Date(String(o.last).replace(' ', 'T') + ':00').getTime();
  if (!isFinite(t) || Date.now() - t > 24 * 3600 * 1000 + 4 * 3600 * 1000) return null;
  return 'جمینای به‌خاطرِ صورت‌حساب متوقف است: ' + (Number(o.n) || 0) + ' درخواست امروز با 403 رد شد (از ' + o.first +
         ' تا ' + o.last + (o.proj ? '، پروژهٔ ' + o.proj : '') + '). بدهیِ Google Cloud Billing را تسویه کنید؛ بقیه خودکار است.';
}

function geminiFetch_(url, payload) {
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  var txt = res.getContentText();
  if (code !== 200) {
    if (code === 403) try { gemBillingHit_(txt); } catch (eB) {}
    throw new Error('Gemini HTTP ' + code + ': ' + txt.slice(0, 500));
  }
  // پوستهٔ پاسخ هم گاهی ناقص می‌رسد (اتصال وسط کار بریده می‌شود). بدون این
  // محافظ، خطای خامِ JSON.parse تا بالا می‌رفت و کلِ مرحله دور ریخته می‌شد —
  // همان چیزی که در قسمت اول، گزینش تحریریه‌ای را انداخت.
  /* ۱۹.۹: کنتور روی **همان** parse — پاسخِ صدا و تصویر چند مگابایت base64 است و دو بار parse وقت و حافظه می‌خورد. */
  try { var jOk = JSON.parse(txt); gemMeter_(url, jOk); return jOk; } catch (e) {
    var salvaged = repairJson_(txt, e.message);
    if (salvaged) {
      gemMeter_(url, salvaged);
      logLine_('پاسخ ناقصِ API ترمیم شد (' + String(e.message).slice(0, 80) + ').');
      return salvaged;
    }
    throw new Error('پاسخ API ناقص برگشت: ' + e.message);
  }
}

/**
 * فراخوانِ کوتاه (شنیدن، داوری، رونویسی) — **یک تعریف** برای سقفِ توکن (۸.۳۲).
 *
 * ══ چرا ══
 * مدل‌های متنیِ امروز پیش از جواب «فکر» می‌کنند، و فکر از **همان**
 * `maxOutputTokens` می‌خورد. `musicListen_` سقفِ ۴۸ داشت: مدل ۴۸ توکن فکر کرد
 * و جوابی نماند — «شنیدنِ مدل نتیجه نداد: جوابِ خام «»». هفته‌ها، هر شب، و
 * ۷۱ قطعه بی‌داوری ماند. همان دام در `ttsCueLeaked_` (۲۵۶) هم بود.
 * `geminiText_` از این دام جان به در می‌بَرد (پاسخِ بریده را با سقفِ چهاربرابر
 * دوباره می‌پرسد)؛ فراخوان‌های خامِ `geminiFetch_` این حلقه را ندارند.
 *
 * پس سقف هرگز کمتر از `min` (۱۰۲۴) نیست، فکر بودجهٔ کوچکِ جدا دارد، و مدلی
 * که `thinkingConfig` را نپذیرد یک بار بی آن پرسیده می‌شود — و این ردّ
 * به خاطر سپرده می‌شود (`rememberDrop_`)، همان حافظه‌ای که `geminiText_` دارد.
 * پاسخی که باز هم بی‌متن بیاید، **علتش** را با خود دارد (`_why`)، چون
 * «جوابِ خام «»» به‌تنهایی هیچ‌چیز نمی‌گوید.
 */
function geminiShort_(parts, opt) {
  opt = opt || {};
  var model = opt.model || textModel_();
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
            model + ':generateContent?key=' + encodeURIComponent(apiKey_());
  var gen = { temperature: 0,
              /* کف ساختاری است، نه پیش‌فرض: `min` کمتر از ۱۰۲۴ نادیده گرفته می‌شود. */
              maxOutputTokens: Math.max(1024, Number(opt.min) || 0, Number(opt.max) || 0),
              thinkingConfig: { thinkingBudget: Math.max(0, Number(opt.think) || 128) } };
  if (opt.schema) { gen.responseMimeType = 'application/json'; gen.responseSchema = opt.schema; }
  var dropped = { thinking: false };
  try { dropped = modelDrops_(model); } catch (eD) {}
  if (dropped.thinking) delete gen.thinkingConfig;
  var payload = { contents: [{ role: 'user', parts: parts }], generationConfig: gen };
  var j;
  try { j = geminiFetch_(url, payload); }
  catch (e) {
    var m = String(e.message || '');
    if (!gen.thinkingConfig || !/HTTP 400/.test(m) || !/think/i.test(m)) throw e;
    delete gen.thinkingConfig;
    try { rememberDrop_(model, 'thinking'); } catch (eR) {}
    j = geminiFetch_(url, payload);
  }
  /* پاسخِ بریده (سقف) یک بار با سقفِ بزرگ‌تر و بی فکر — همان پلهٔ آخرِ
     `geminiText_`، نه همهٔ نردبانش: این فراخوان‌ها کوتاه‌اند و ارزان باید بمانند. */
  try {
    /* ۲۱.۵: پاسخِ JSONِ **نیمه‌کاره** هم بریده است. تا ۲۱.۴ فقط پاسخِ خالی دوباره پرسیده می‌شد؛ شنوندهٔ صدا
       (`ttsListenCheck_`) ۱۶ دسامبر «Unterminated string in JSON at position 4804» گرفت — متن بود، ولی وسطِ
       رشته‌ای بریده (MAX_TOKENS) — و آن تکه «شنیده‌نشده» شمرده شد. همان پلهٔ یک‌باره، برای همین حالت. */
    var tx0 = String(extractText_(j) || '').trim();
    if (tx0 && opt.schema && emptyWhy_(j).truncated) {
      var okJ = true;
      try { JSON.parse(tx0); } catch (eJ) { okJ = false; }
      if (!okJ) {
        gen.maxOutputTokens = Math.max(4096, gen.maxOutputTokens * 4);
        delete gen.thinkingConfig;
        var j2 = geminiFetch_(url, payload);
        if (String(extractText_(j2) || '').trim()) j = j2;
      }
    }
    if (!String(extractText_(j) || '').trim()) {
      var w = emptyWhy_(j);
      if (w && w.truncated && !w.blocked) {
        gen.maxOutputTokens = Math.max(4096, gen.maxOutputTokens * 4);
        delete gen.thinkingConfig;
        j = geminiFetch_(url, payload);
        if (!String(extractText_(j) || '').trim()) j._why = (emptyWhy_(j) || {}).reason || w.reason;
      } else if (w) {
        j._why = w.reason + (w.detail ? ' · ' + w.detail : '');
      }
    }
  } catch (eW) {}
  return j;
}

/**
 * چه چیزهایی را این مدل قبلاً نپذیرفته است.
 * در ویژگی‌های اسکریپت می‌ماند تا هر فراخوانِ بعدی از همان‌جا شروع کند و
 * درخواست‌های ۴۰۰ تکرار نشوند. با عوض‌شدنِ مدل، حافظه‌اش هم عوض می‌شود.
 */
function modelDrops_(model) {
  var out = { thinking: false, schema: false, mime: false };
  try {
    var raw = props_().getProperty('MODEL_DROPS_' + String(model).replace(/[^A-Za-z0-9.-]/g, '_'));
    if (!raw) return out;
    var parts = String(raw).split(',');
    for (var i = 0; i < parts.length; i++) {
      if (parts[i] === 'thinking') out.thinking = true;
      if (parts[i] === 'schema') out.schema = true;
      if (parts[i] === 'mime') out.mime = true;
    }
  } catch (e) {}
  return out;
}

/**
 * کفِ سقفِ توکنِ خروجی که این مدل عملاً لازم دارد.
 * وقتی یک بار فهمیدیم که مدل با سقفِ کوچک هیچ متنی برنمی‌گرداند (چون بودجه را
 * «فکر»ش می‌خورد)، دیگر لازم نیست هر فراخوان یک درخواستِ بی‌فایده خرج کند تا
 * دوباره همان را بفهمد. بالا بردنِ این سقف هزینه‌ای ندارد: بابتِ توکنی که
 * تولید نشود چیزی حساب نمی‌شود.
 */
function modelTokFloor_(model) {
  try {
    var v = props_().getProperty('MODEL_MINTOK_' + String(model).replace(/[^A-Za-z0-9.-]/g, '_'));
    var n = Number(v);
    // سقف‌گذاری لازم است: یک مقدارِ خراب («1e99») بی این خط، هر فراخوانِ بعدی
    // را با عددی می‌فرستاد که API ردش می‌کند — و آن ردِ ۴۰۰ به گردنِ قالبِ
    // خروجی نوشته می‌شد و موتور برای همیشه بی‌قالب می‌ماند.
    return isFinite(n) && n > 0 ? Math.min(65536, Math.floor(n)) : 0;
  } catch (e) { return 0; }
}

function rememberTokFloor_(model, tokens) {
  try {
    var k = 'MODEL_MINTOK_' + String(model).replace(/[^A-Za-z0-9.-]/g, '_');
    if (modelTokFloor_(model) >= tokens) return;
    props_().setProperty(k, String(tokens));
  } catch (e) {}
}

function forgetTokFloor_(model) {
  try {
    props_().deleteProperty('MODEL_MINTOK_' + String(model).replace(/[^A-Za-z0-9.-]/g, '_'));
  } catch (e) {}
}

function rememberDrop_(model, what) {
  try {
    var k = 'MODEL_DROPS_' + String(model).replace(/[^A-Za-z0-9.-]/g, '_');
    var cur = String(props_().getProperty(k) || '');
    if (cur.split(',').indexOf(what) !== -1) return;
    props_().setProperty(k, cur ? cur + ',' + what : what);
  } catch (e) {}
}

/**
 * چرا پاسخ هیچ متنی نداشت.
 *
 * درسِ گران: پاسخِ «۲۰۰ ولی بی‌متن» تا امروز فقط یک پیامِ کلی می‌داد — «Gemini
 * پاسخ متنی برنگرداند» — و چهار تلاشِ بعدی هم با همان پیکربندی همان نتیجه را
 * می‌گرفتند. یعنی داوریِ محتوایی سه بار پشت سر هم شکست خورد و هیچ‌کس نفهمید
 * چرا. دلیل درست‌ همیشه در خودِ پاسخ هست: یا سقفِ توکنِ خروجی را «فکرکردنِ»
 * مدل خورده، یا محتوا از صافیِ ایمنی رد نشده. این تابع همان را بیرون می‌کشد
 * تا هم در سیاهه بیاید و هم بشود واکنشِ درست را انتخاب کرد.
 */
function emptyWhy_(j) {
  var w = { reason: '', blocked: false, truncated: false, detail: '' };
  try {
    var pf = j && (j.promptFeedback || j.prompt_feedback);
    if (pf && (pf.blockReason || pf.block_reason)) {
      w.reason = String(pf.blockReason || pf.block_reason);
      w.blocked = true;
    }
    var c = j && j.candidates && j.candidates[0];
    var fr = c ? String(c.finishReason || c.finish_reason || '') : '';
    if (!w.reason && fr) w.reason = fr;
    if (/MAX_TOKENS/i.test(fr)) w.truncated = true;
    if (/SAFETY|RECITATION|PROHIBITED|BLOCK|SPII|IMAGE_SAFETY/i.test(fr)) w.blocked = true;
    var um = j && (j.usageMetadata || j.usage_metadata);
    if (um) {
      var th = Number(um.thoughtsTokenCount || um.thoughts_token_count || 0) || 0;
      var ca = Number(um.candidatesTokenCount || um.candidates_token_count || 0) || 0;
      w.detail = 'فکر=' + th + ' توکن · متن=' + ca + ' توکن';
      // بودجهٔ خروجی را «فکر» خورده و برای متن چیزی نمانده — همان حالتی که
      // با یک سقفِ کوچک (۸۱۹۲) و پرامپتِ بزرگ هر بار تکرار می‌شود.
      if (th > 0 && ca === 0) w.truncated = true;
    }
    if (!c && !w.reason) w.reason = 'بی‌کاندیدا';
  } catch (e) {}
  if (!w.reason) w.reason = 'نامعلوم';
  return w;
}

function geminiText_(prompt, schema, maxTokens, opt) {
  /* `opt.model` (۹.۰۰): نظرِ دوم از مدلِ دیگر — اعرابِ دو مدلِ هم‌خانواده خطای هم‌جنس دارد. */
  var model = (opt && opt.model) || textModel_();
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
            model + ':generateContent?key=' + encodeURIComponent(apiKey_());
  var gen = {
    temperature: 0.85,
    maxOutputTokens: maxTokens || 32768,
    responseMimeType: 'application/json',
    // مدل‌های ۲٫۵ به‌طور پیش‌فرض «فکر» می‌کنند و توکن خروجی را مصرف می‌کنند؛
    // بودجه را محدود می‌کنیم تا سهم متن قسمت باقی بماند.
    thinkingConfig: { thinkingBudget: 2048 }
  };
  if (schema) gen.responseSchema = schema;
  // آنچه این مدل قبلاً نپذیرفته را همان اول کنار می‌گذاریم. بی این حافظه، هر
  // فراخوان دو درخواستِ ۴۰۰ خرج می‌کرد و همان پرامپتِ بزرگ را دوباره می‌فرستاد.
  var dropped = modelDrops_(model);
  if (dropped.thinking) delete gen.thinkingConfig;
  if (dropped.schema) delete gen.responseSchema;
  if (dropped.mime) delete gen.responseMimeType;
  // و اگر قبلاً فهمیده‌ایم این مدل سقفِ بالاتری لازم دارد، از همان اول بالا برو.
  // ولی نه روی فراخوان‌های عمداً کوچک: آن‌ها متنِ کوتاه می‌خواهند و بالا بردنِ
  // سقفشان فقط ریسکِ ردِ ۴۰۰ را می‌آورد.
  /* `opt.exact` (۸.۳۴): سقفی که فراخوانَنده **عمداً** گذاشته تا یک جوابِ
     افسارگسیخته وقتش را نخورد، با کفِ به‌خاطرسپرده بالا نمی‌رود. ۴ اکتبر شش
     فراخوانِ تصویرِ درسِ ۶۰ هر کدام ۸۸ تا ۱۴۵ هزار نویسه «جواب» دادند — رشته‌ای
     که هرگز بسته نشد — هر کدام نزدیکِ یک دقیقه، و `ytPublishTick` سرِ سقفِ
     شش‌دقیقه کشته شد. سقفِ بالاتر آن‌جا یعنی فقط دقیقهٔ بیشتر برای همان بیهودگی. */
  var floor = (opt && opt.exact) ? 0 : modelTokFloor_(model);
  if (floor > (Number(gen.maxOutputTokens) || 0) && (Number(gen.maxOutputTokens) || 0) >= 4096) {
    gen.maxOutputTokens = floor;
  }

  var payload = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: gen };

  var out = '';
  var lastEmpty = null, blockedReason = '', emptyPlain = 0, hardTries = 0;
  // سقفی که خودِ مدل اعلام کرده. بی این، دو پلهٔ نردبان با هم می‌جنگیدند:
  // «پاسخ بی‌متن است، سقف را بالا ببر» و «۴۰۰: سقف بیش از حد است، پایین بیاور»
  // — و فراخوان بین ۸۱۹۲ و ۳۲۷۶۸ نوسان می‌کرد تا مهلت تمام شود، بی آنکه هرگز
  // به پلهٔ «فکرکردن را خاموش کن» برسد. یعنی برای حساب‌هایی که سقفِ مدلشان
  // ۸۱۹۲ است، ساختِ قسمت هم می‌مرد.
  var hardCap = 65536;
  for (var attempt = 0; attempt < 6; attempt++) {
    try {
      var j = geminiFetch_(url, payload);
      out = extractText_(j);
      if (out && out.trim()) break;
      // ───────── پاسخ آمد (۲۰۰) ولی متنی در آن نبود ─────────
      // این‌جا هیچ استثنایی پرتاب نشده، پس شاخهٔ catch اجرا نمی‌شود و تا امروز
      // همان درخواستِ بی‌فایده سه بار دیگر تکرار می‌شد. حالا از دلیلِ واقعی
      // پیکربندی را عوض می‌کنیم.
      var w = emptyWhy_(j);
      lastEmpty = w;
      if (w.blocked) {
        // صافیِ محتوا. تکرارِ همان درخواست بی‌فایده است؛ بیرون می‌رویم تا
        // فراخوانَنده بتواند دسته را کوچک کند یا راهِ بی‌مدل را برود.
        // این آزمون باید پیش از آزمونِ «سقفِ توکن» باشد: پاسخِ مسدود هم
        // usageMetadata دارد و اگر اول سقف را بالا ببریم، دو فراخوانِ بی‌فایده
        // خرج شده و یک سقفِ بزرگِ بی‌دلیل هم برای همیشه به‌خاطر می‌ماند.
        blockedReason = w.reason + (w.detail ? ' · ' + w.detail : '');
        break;
      }
      if (w.truncated) {
        // اولْ سقفِ توکن؛ چون «فکرکردن» کیفیت را بالا می‌برد و خاموش‌کردنش
        // آخرین چاره است، نه اولین.
        var cur = Number(payload.generationConfig.maxOutputTokens) || 8192;
        if (cur < hardCap) {
          payload.generationConfig.maxOutputTokens = Math.min(hardCap, cur * 4);
          rememberTokFloor_(model, payload.generationConfig.maxOutputTokens);
          logLine_('پاسخِ مدل بی‌متن بود (' + w.reason +
                   (w.detail ? ' · ' + w.detail : '') + ')؛ سقفِ توکنِ خروجی به ' +
                   payload.generationConfig.maxOutputTokens + ' رسید و دوباره تلاش شد.');
          continue;
        }
        if (payload.generationConfig.thinkingConfig) {
          delete payload.generationConfig.thinkingConfig;
          logLine_('پاسخِ مدل بی‌متن بود (سقفِ توکن)؛ «فکرکردن» خاموش شد و دوباره تلاش شد.');
          continue;
        }
      }
      // دلیلِ نامعلوم: پیکربندی را ساده‌تر کن — ولی فقط برای همین فراخوان.
      // «به‌خاطر سپردن» را این‌جا عمداً انجام نمی‌دهیم: پاسخِ بی‌متن هزار دلیل
      // دارد و اگر یک‌بارش را به حسابِ «این مدل قالبِ خروجی را نمی‌پذیرد»
      // بگذاریم، از آن پس همهٔ فراخوان‌ها — از جمله ساختِ خودِ قسمت‌ها — بی‌قالب
      // و بی‌فکر اجرا می‌شوند و کیفیت بی‌صدا پایین می‌آید. فقط ردِ صریحِ ۴۰۰ در
      // شاخهٔ catch به حافظه می‌رود.
      if (payload.generationConfig.responseSchema) {
        delete payload.generationConfig.responseSchema;
        logLine_('پاسخِ مدل بی‌متن بود (' + w.reason + ')؛ همین یک بار بی‌قالبِ خروجی تلاش شد.');
        continue;
      }
      if (payload.generationConfig.thinkingConfig) {
        delete payload.generationConfig.thinkingConfig;
        continue;
      }
      // هیچ اهرمی برای ساده‌کردن نماند. یک تلاشِ دیگر برای پاسخِ خالیِ گذرا
      // بس است؛ تکرارِ بیشتر فقط چند ثانیه خواب و چند فراخوانِ بی‌فایده است و
      // مهلتِ اجرا را می‌خورد — همان چیزی که یک قابلیت را «کُند» می‌کند حتی
      // وقتی درست کار می‌کند.
      if (emptyPlain++ >= 1) break;
      Utilities.sleep(1500);
    } catch (e) {
      var msg = String(e.message || '');
      // ── مدل چیزی را در «پیکربندیِ خروجی» نپذیرفت ──
      // مدل‌ها سلیقه‌ای‌اند: یکی thinkingConfig را نمی‌شناسد، دیگری قالبِ
      // خروجی (responseSchema) را رد می‌کند. تا امروز چنین ردی یعنی مرگِ
      // خاموشِ کلِ آن قابلیت — چون هر چهار تلاش با همان پیکربندی تکرار می‌شد.
      // حالا پله‌پله ساده‌تر می‌کنیم: اول thinkingConfig، بعد قالبِ خروجی.
      // پرامپت خودش شکلِ دقیقِ JSON را گفته است، پس بی‌قالب هم جواب می‌گیریم.
      // ── ردِ ۴۰۰ که دربارهٔ «سقفِ توکنِ خروجی» است ──
      // این را باید پیش از هر چیز جدا کرد. حسابی که بهترین مدلش سقفِ ۸۱۹۲ دارد،
      // با بالا بردنِ سقف یک ۴۰۰ می‌گیرد؛ و اگر آن ۴۰۰ را به حسابِ «مدل قالبِ
      // خروجی را نمی‌پذیرد» بگذاریم، آن حکم برای همیشه در ویژگی‌ها می‌نشیند و
      // از آن پس همهٔ فراخوان‌ها — از جمله نوشتنِ خودِ قسمت‌ها — با سقفِ غلط و
      // بی‌قالب اجرا می‌شوند. یعنی موتور خودش را برای همیشه خراب می‌کند.
      if (/max_?output_?tokens/i.test(msg)) {
        var capM = msg.match(/(?:<=|less than or equal to|at most)\s*([0-9]+)/i);
        var curT = Number(payload.generationConfig.maxOutputTokens) || 8192;
        var newT = capM ? Math.max(256, parseInt(capM[1], 10)) : Math.max(256, Math.floor(curT / 2));
        hardCap = Math.min(hardCap, newT);
        forgetTokFloor_(model);
        if (newT < curT) {
          payload.generationConfig.maxOutputTokens = newT;
          logLine_('سقفِ توکنِ خروجی را مدل «' + model + '» نپذیرفت؛ به ' + newT + ' کم شد.');
          continue;
        }
      }
      var argErr = msg.indexOf('Unknown name') !== -1 || msg.indexOf('thinking') !== -1 ||
                   msg.indexOf('invalid argument') !== -1 ||
                   msg.indexOf('INVALID_ARGUMENT') !== -1 ||
                   msg.indexOf('response_schema') !== -1 ||
                   msg.indexOf('responseSchema') !== -1 || msg.indexOf('HTTP 400') !== -1;
      if (argErr && payload.generationConfig.thinkingConfig) {
        delete payload.generationConfig.thinkingConfig;
        continue;
      }
      if (argErr && payload.generationConfig.thinkingConfig === undefined &&
          !dropped.thinking) { rememberDrop_(model, 'thinking'); }
      if (argErr && payload.generationConfig.responseSchema) {
        delete payload.generationConfig.responseSchema;
        rememberDrop_(model, 'schema');
        logLine_('قالبِ خروجی (responseSchema) را مدل «' + model + '» نپذیرفت؛ ' +
                 'بی‌قالب دوباره تلاش شد. پیام: ' + msg.slice(0, 160));
        continue;
      }
      // آخرین پله: حتی «نوعِ خروجیِ JSON» را هم بعضی مدل‌ها رد می‌کنند.
      if (argErr && payload.generationConfig.responseMimeType) {
        delete payload.generationConfig.responseMimeType;
        rememberDrop_(model, 'mime');
        logLine_('نوعِ خروجیِ JSON را مدل «' + model + '» نپذیرفت؛ بی آن تلاش شد.');
        continue;
      }
      // مدل بازنشسته شده؟ فهرست را تازه کن و با جانشینش ادامه بده
      if (isModelGoneError_(msg)) {
        var fresh = resolveModels_(true).text;
        logLine_('مدل «' + model + '» دیگر در دسترس نیست؛ جانشین: ' + fresh);
        model = fresh;
        url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
              model + ':generateContent?key=' + encodeURIComponent(apiKey_());
        continue;
      }
      // سقف سهمیه؟ یک رده پایین‌تر برو
      if (isQuotaError_(msg) && attempt < 2) {
        demoteFor24h_();
        var lower = textModel_();
        if (lower && lower !== model) {
          model = lower;
          url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
                model + ':generateContent?key=' + encodeURIComponent(apiKey_());
        }
        Utilities.sleep(5000);
        continue;
      }
      // خطاهای واقعی (۵۰۰، ۵۰۳، شبکه) با شش تلاش فقط وقت می‌سوزانند؛ سه تلاش
      // بس است. پله‌های «ساده‌کردنِ پیکربندی» در این شمارش نمی‌آیند، چون آن‌ها
      // درخواستِ متفاوتی می‌فرستند و ارزشِ امتحان دارند.
      hardTries++;
      if (hardTries >= 3 || attempt >= 5) throw e;
      // نردبانِ ۲+۴+۶+۸+۱۰ ثانیه سی ثانیه خواب بود. با یک مدلِ «۵۰۳ شلوغ»،
      // سه فراخوانِ ناموفقِ داوری نود ثانیه از مهلتِ هفتادثانیه‌ایِ تولید
      // می‌خورد و مرحلهٔ پشتیبانِ بی‌مدل — که کلِ فایدهٔ این نسخه است — هرگز
      // نوبت نمی‌گرفت. سقفِ چهار ثانیه برای هر خواب کافی است.
      Utilities.sleep(Math.min(4000, 1500 * (attempt + 1)));
    }
  }
  if (!out) {
    // پیام باید دلیل را بگوید. «پاسخ متنی برنگرداند»ِ خالی، سه بار پشت سر هم
    // در سیاهه نشست و هیچ سرنخی نداد.
    var why = blockedReason ? 'محتوا پذیرفته نشد (' + blockedReason + ')'
                : (lastEmpty ? lastEmpty.reason + (lastEmpty.detail ? ' · ' + lastEmpty.detail : '')
                             : 'نامعلوم');
    var eE = new Error('Gemini پاسخ متنی برنگرداند — دلیل: ' + why + '.');
    eE.geminiEmpty = true;
    if (blockedReason) eE.geminiBlocked = true;
    throw eE;
  }
  var firstErr = '';
  try { return JSON.parse(out); } catch (e) { firstErr = e.message; }
  // بی‌قالب، مدل ممکن است جواب را داخل ```json بگذارد یا جلوش توضیح بنویسد.
  // الگوی حریصانهٔ قبلی از اولین «{» تا آخرین «}» می‌گرفت و با یک آکولادِ
  // پرت در متن، کلِ پاسخ دور می‌رفت. این‌جا از هر «{» جلو می‌رویم و اولین
  // شیءِ «متوازن» را برمی‌داریم — با احترام به آکولادِ داخلِ رشته‌ها.
  var bal = balancedJson_(out);
  if (bal) { try { return JSON.parse(bal); } catch (e2) { firstErr = firstErr || e2.message; } }
  var fixed = repairJson_(out, firstErr);
  if (fixed) {
    // ترمیم یعنی پاسخ بریده بوده. بی‌صدا رد شدن از این‌جا خطرناک است: قسمتی
    // با نصفِ بخش‌ها ساخته می‌شد و هیچ‌کس خبردار نمی‌شد. پس ثبت می‌شود تا هم
    // در سیاهه بماند و هم ناظر روزانه ببیندش.
    var nSec = (fixed.sections && fixed.sections.length) ? fixed.sections.length : 0;
    logLine_('هشدار: پاسخ مدل «' + model + '» ناقص برگشت و ترمیم شد (' +
             out.length + ' نویسه' + (nSec ? '، ' + nSec + ' بخش سالم' : '') +
             '). خطا: ' + String(firstErr).slice(0, 120));
    fixed.__repaired = true;
    return fixed;
  }
  throw new Error('پاسخ Gemini JSON معتبر نبود: ' + firstErr + ' | ' + out.slice(0, 200));
}

/**
 * اولین شیءِ JSONِ «متوازن» در یک متن. آکولادهای داخلِ رشته و نویسهٔ فرار را
 * می‌شناسد، پس با متنِ فارسیِ حاوی { یا } گمراه نمی‌شود.
 */
function balancedJson_(txt) {
  var s = String(txt || '');
  var trimmed = s.trim();
  var best = '';
  var tries = 0;
  for (var start = s.indexOf('{'); start !== -1 && tries < 40; start = s.indexOf('{', start + 1)) {
    tries++;
    var depth = 0, inStr = false, esc = false;
    for (var i = start; i < s.length; i++) {
      var ch = s.charAt(i);
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          var cand = s.slice(start, i + 1);
          try { JSON.parse(cand); if (cand.length > best.length) best = cand; } catch (e) {}
          break;
        }
      }
    }
  }
  // نکتهٔ حیاتی: پاسخِ «بریده» هم چند شیءِ متوازنِ کوچک در دلِ خود دارد (مثلاً
  // یک عضوِ آرایه). اگر آن تکهٔ کوچک را برگردانیم، ترمیم‌کنندهٔ پاسخِ بریده
  // هرگز صدا زده نمی‌شود و قسمت با یک شیءِ بی‌ربط ساخته می‌شود.
  // معیارِ تشخیص: در پاسخِ سالم، بعد از بدنهٔ اصلی چیزی جز فاصله و نرده و یک
  // توضیحِ کوتاه نمی‌ماند؛ در پاسخِ بریده، دنبالهٔ آن پر از JSONِ نیمه‌کاره است.
  if (!best) return '';
  var tail = trimmed.slice(trimmed.lastIndexOf(best) + best.length)
                    .replace(/```/g, '').trim();
  if (tail.length > 200) return '';
  if (/[{}\[\]]/.test(tail)) return '';
  return best;
}

/**
 * ترمیم JSON بریده.
 * وقتی مدل به سقف توکن خروجی می‌خورد، پاسخ وسط یک آرایه قطع می‌شود و JSON.parse
 * شکست می‌خورد — حتی اگر نود درصد جوابِ مفید آمده باشد. این تابع تا آخرین عنصرِ
 * کاملِ آرایه عقب می‌آید و پرانتزهای باز را می‌بندد تا همان بخشِ سالم قابل استفاده شود.
 */
function repairJson_(txt, errMsg) {
  var s = String(txt || '');
  var start = s.indexOf('{');
  if (start === -1) return null;
  s = s.slice(start);

  // اگر پیام خطا جای دقیقِ خرابی را می‌گوید، از همان‌جا عقب برو.
  // بدونش، وقتی خرابی وسطِ متن بود (نه در انتها) بریدن از انتها هیچ‌وقت به
  // نقطهٔ سالم نمی‌رسید و کلِ گزینش تحریریه‌ای دور ریخته می‌شد — همان اتفاقی
  // که در قسمت اول افتاد: «Expected ',' or ']' … at position 4034».
  var from = s.length;
  var pm = String(errMsg || '').match(/position\s+(\d+)/);
  if (pm) {
    var pos = parseInt(pm[1], 10) - start;
    if (pos > 20 && pos < from) from = pos;
  }

  for (var cut = from; cut > 20; cut = s.lastIndexOf(',', cut - 1)) {
    var head = s.slice(0, cut).replace(/,\s*$/, '');
    // شمارش براکت‌های باز، با نادیده‌گرفتن آنچه داخل رشته است
    var depth = [], inStr = false, esc = false, ok = true;
    for (var i = 0; i < head.length; i++) {
      var c = head.charAt(i);
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if (c === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (c === '{' || c === '[') depth.push(c);
      else if (c === '}' || c === ']') {
        var open = depth.pop();
        if ((c === '}' && open !== '{') || (c === ']' && open !== '[')) { ok = false; break; }
      }
    }
    if (!ok || inStr) continue;
    var close = '';
    for (var d = depth.length - 1; d >= 0; d--) close += (depth[d] === '{' ? '}' : ']');
    try { return JSON.parse(head + close); } catch (e) { /* یک عنصر عقب‌تر برو */ }
    if (cut <= 0) break;
  }
  return null;
}

function extractText_(j) {
  try {
    var parts = j.candidates[0].content.parts, s = '';
    for (var i = 0; i < parts.length; i++) if (parts[i].text) s += parts[i].text;
    if (s) return s;
  } catch (e) {}
  if (j.output_text) return j.output_text;
  if (j.outputText) return j.outputText;
  return '';
}

// --------------------------------------------------------------- گفتارسازی

/** پیدا کردن دادهٔ صوتی base64 در پاسخ، مستقل از شکل API — همیشه PCMِ خام (۸.۳۸). */
function extractAudioB64_(j) {
  try {
    var parts = j.candidates[0].content.parts;
    for (var i = 0; i < parts.length; i++) {
      var inl = parts[i].inlineData || parts[i].inline_data;
      if (inl && inl.data) return ttsPcmB64_(inl.data, inl.mimeType || inl.mime_type);
    }
  } catch (e) {
    /* خطای قالبِ صوت (WAVِ بی data، ۸ بیتی، …) باید بالا برود، نه اینکه به
       جست‌وجوی عمقی بیفتد و همان بایت‌ها را خام برگرداند. */
    if (e && e.ttsFormat) throw e;
  }
  var paths = [
    function (o) { return o.output_audio && o.output_audio.data; },
    function (o) { return o.outputAudio && o.outputAudio.data; },
    function (o) { return o.interaction && o.interaction.output_audio && o.interaction.output_audio.data; },
    function (o) { return o.audio && o.audio.data; }
  ];
  for (var p = 0; p < paths.length; p++) {
    var v = null;
    try { v = paths[p](j); } catch (e) {}
    if (v) return ttsPcmB64_(v, '');
  }
  // جست‌وجوی عمقی به‌عنوان آخرین راه
  var found = null;
  (function walk(o, d) {
    if (found || !o || d > 6) return;
    if (typeof o === 'string') { if (o.length > 2000 && /^[A-Za-z0-9+/=\s]+$/.test(o)) found = o; return; }
    if (typeof o !== 'object') return;
    for (var k in o) { if (o.hasOwnProperty(k)) { walk(o[k], d + 1); if (found) return; } }
  })(j, 0);
  if (found) return ttsPcmB64_(found, '');
  throw new Error('دادهٔ صوتی در پاسخ Gemini پیدا نشد.');
}

/**
 * جوابِ گفتارساز را به PCMِ خامِ همین موتور برمی‌گرداند — ۱۶ بیت، تک‌کاناله،
 * `CFG.SAMPLE_RATE`.
 *
 * ══ برفکِ «یک‌ثانیه‌ای میانِ جمله‌ها» صدا نبود؛ داده بود (۸.۳۸) ══
 * ۴ اکتبر او در هر دو نمونهٔ شب «میانِ اکثرِ جمله‌ها یک صدای برفکِ
 * تلویزیون» شنید، و همان را چند روز در بعضی پادکست‌ها. بایت‌های همان لحظه
 * در فایلِ مبدأ خوانده شد: `C2PA~\x17\0\0…jumb…jumdc2pa`. یعنی **برچسبِ
 * اعتبارِ محتوا** (C2PA) که گوگل در فایلِ صوتیِ ساختهٔ هوش مصنوعی می‌گذارد،
 * ۶۰۱۴ بایت = ۰٫۱۲۵ ثانیه، با بلندیِ ~۴− dBFS، یعنی ۱۷ دسی‌بل بلندتر از
 * گفتار. مدلِ `gemini-3.8-flash-tts` به‌جای PCMِ خام یک **فایلِ WAVِ کامل**
 * می‌دهد (RIFF → fmt → data → C2PA)، و این موتور از روزِ اول هر جوابی را
 * PCM فرض می‌کرد: سرآیند یک «تیک» می‌شد و برچسبِ آخرِ فایل یک برفک، در
 * انتهای هر تکه، یعنی دقیقاً «میانِ جمله‌ها». مدلی که صبح با آن ساخته شد
 * (`gemini-3.1-flash-tts-preview`) PCMِ خام می‌دهد و برای همین آن دو نمونه
 * پاک بودند.
 *
 * چانک‌به‌چانک پیموده می‌شود، نه «از بایتِ ۴۴»: برچسب می‌تواند پیش یا پس از
 * data بنشیند (همان درسِ `wavInfo_` در بخشِ ۲۳، که اینجا صدا زده نمی‌شود چون
 * وابستگیِ رو به جلو است). و نرخ/کانالِ دیگر **تبدیل** می‌شود، نه بی‌صدا
 * چسبانده — صوتِ ۴۸ کیلوهرتزی که ۲۴ فرض شود، دو برابر کُند و بم پخش می‌شود.
 *
 * پاسخِ PCMِ خام (نخستین بایت‌ها «RIFF» نیستند و mime نرخِ دیگری نمی‌گوید)
 * **عیناً** برمی‌گردد، بی رمزگشایی — هزینه‌ای روی مسیرِ سالم ندارد.
 */
function ttsPcmB64_(b64, mime) {
  var s = String(b64 || '');
  var m = String(mime || '').toLowerCase();
  var sr = Number(CFG.SAMPLE_RATE) || 24000;
  var head = s.slice(0, 16).replace(/\s+/g, '');
  var bad = function (msg) { var e = new Error(msg); e.ttsFormat = true; return e; };
  if (head.indexOf('UklGR') !== 0) {
    /* PCMِ خام با نرخی که mime صریح می‌گوید و با موتور نمی‌خوانَد */
    var mr = /rate=(\d+)/.exec(m);
    var rate = mr ? Number(mr[1]) : sr;
    if (!rate || rate === sr) return s;
    var rb = Utilities.base64Decode(s);
    TTS_WRAP_LAST_ = { tags: [], rate: rate, channels: 1 };
    return Utilities.base64Encode(pcmConvert_(rb, 1, rate, sr));
  }
  var b = Utilities.base64Decode(s);
  var u8 = function (i) { return b[i] < 0 ? b[i] + 256 : b[i]; };
  var u16 = function (i) { return u8(i) | (u8(i + 1) << 8); };
  var u32 = function (i) { return (u8(i) | (u8(i + 1) << 8) | (u8(i + 2) << 16)) + u8(i + 3) * 16777216; };
  var tag = function (i) { return String.fromCharCode(u8(i), u8(i + 1), u8(i + 2), u8(i + 3)); };
  if (b.length < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') return s;
  var pos = 12, fmt = null, data = null, tags = [];
  while (pos + 8 <= b.length) {
    var id = tag(pos), sz = u32(pos + 4);
    tags.push(id);
    if (id === 'fmt ') {
      fmt = { format: u16(pos + 8), channels: u16(pos + 10), rate: u32(pos + 12), bits: u16(pos + 22) };
      if (fmt.format === 65534 && sz >= 40) fmt.format = u16(pos + 8 + 24);
    } else if (id === 'data') {
      /* اندازهٔ «نامعلوم» (0xFFFFFFFF در WAVِ جریانی) یعنی تا انتهای فایل */
      data = { at: pos + 8, len: Math.min(sz, b.length - pos - 8) };
    }
    if (sz > b.length) break;
    pos += 8 + sz + (sz % 2);           // چانک‌ها روی مرزِ زوج می‌نشینند
  }
  if (!fmt || !data) throw bad('صوتِ گفتارساز WAV است ولی ' + (fmt ? 'چانکِ data' : 'چانکِ fmt') +
                               ' ندارد (چانک‌ها: ' + tags.join('، ') + ')');
  if (fmt.format !== 1 || fmt.bits !== 16) {
    throw bad('صوتِ گفتارساز WAVِ ' + fmt.bits + ' بیتی با قالبِ ' + fmt.format +
              ' است؛ این موتور فقط PCMِ ۱۶ بیتی را می‌چسبانَد');
  }
  var len = data.len - (data.len % (2 * (fmt.channels || 1)));
  var pcm = b.slice(data.at, data.at + len);
  TTS_WRAP_LAST_ = { tags: tags, rate: fmt.rate, channels: fmt.channels };
  if (fmt.channels !== 1 || fmt.rate !== sr) pcm = pcmConvert_(pcm, fmt.channels || 1, fmt.rate, sr);
  return Utilities.base64Encode(pcm);
}

/** آخرین بسته‌ای که `ttsPcmB64_` باز کرد — شاهدِ `ttsChunkTry_`، نه حالتِ ماندگار. */
var TTS_WRAP_LAST_ = null;

/**
 * شاهدِ «کدام مدل صوت را در بسته می‌دهد» — در Script Properties، روزی یک بار
 * برای هر مدل، نه یک نوشتن برای هر تکه. سیاهه نمی‌نویسد: `logLine_` یعنی
 * هاب، و این روی مسیرِ هر تکهٔ صداسازی است (۷٫۸۴). `ttsCueStatus_` و ناظر
 * از همین می‌خوانند که برفکِ ۴ اکتبر از کدام مدل آمد و آیا هنوز باز می‌شود.
 */
function ttsWrapNote_(model, w) {
  try {
    var day = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd');
    var mp = {};
    try { mp = JSON.parse(props_().getProperty(PK.TTS_WRAP) || '{}') || {}; } catch (eP) { mp = {}; }
    var k = String(model || '?');
    var tags = (w.tags || []).join(',');
    if (mp[k] && mp[k].day === day && mp[k].tags === tags) return;
    mp[k] = { day: day, tags: tags, rate: w.rate, channels: w.channels };
    props_().setProperty(PK.TTS_WRAP, JSON.stringify(mp));
  } catch (e) {}
}

/**
 * PCMِ ۱۶ بیتی ⇒ تک‌کاناله با نرخِ `to`. کانال‌ها میانگین، نرخ با درون‌یابیِ
 * خطی — همان کاری که بخشِ ۲۳ برای موسیقی می‌کند. بایت‌ها علامت‌دارند، پس
 * بایتِ پایین **ماسک** می‌شود؛ بی آن نمونه‌های منفی بی‌معنا می‌شوند.
 */
function pcmConvert_(bytes, channels, from, to) {
  var ch = Math.max(1, channels | 0);
  var frames = Math.floor(bytes.length / (2 * ch));
  var mono = new Array(frames);
  for (var f = 0; f < frames; f++) {
    var acc = 0;
    for (var c = 0; c < ch; c++) {
      var k = (f * ch + c) * 2;
      var v = (bytes[k] & 255) | (bytes[k + 1] << 8);
      acc += v;
    }
    mono[f] = acc / ch;
  }
  var n = (from && to && from !== to) ? Math.floor(frames * to / from) : frames;
  var out = new Array(n * 2);
  for (var i = 0; i < n; i++) {
    var x = (from && to && from !== to) ? i * from / to : i;
    var i0 = Math.floor(x), fr = x - i0;
    var a = mono[Math.min(i0, frames - 1)] || 0, bb = mono[Math.min(i0 + 1, frames - 1)] || 0;
    var y = Math.round(a + (bb - a) * fr);
    if (y > 32767) y = 32767; else if (y < -32768) y = -32768;
    var lo = y & 255, hi = (y >> 8) & 255;
    out[2 * i] = lo > 127 ? lo - 256 : lo;
    out[2 * i + 1] = hi > 127 ? hi - 256 : hi;
  }
  return out;
}

/**
 * آیا این متن اعراب‌گذاری شده است؟ ملاک، چگالیِ نشانه‌هاست نه وجودشان:
 * یک «مِلَل» وسطِ متنِ هزارکلمه‌ای، متن را «اعراب‌دار» نمی‌کند.
 */
function hasTashkil_(t) {
  var s = String(t || '');
  // فقط نشانه‌های واقعیِ اعراب — نه رقم‌های عربیِ همان بازهٔ یونیکد
  var marks = (s.match(/[\u064B-\u0653\u0655-\u065F\u0670]/g) || []).length;
  var letters = (s.match(/[\u0621-\u064A\u066E-\u06FF]/g) || []).length;
  /* ۲۱.۷: آستانه از ۱۲٪ به `SPEAK_TASHKIL_MIN` (پیش‌فرض ۲٪) — تشکیلِ حداقلی که فقط سرِ دام‌ها نشانه دارد ۱۲٪ نمی‌شود
     و تا امروز رد می‌شد و موتور به اعراب‌گذارِ کاملِ خودش برمی‌گشت. متنِ بی‌نشانه همچنان رد است. */
  var min = Number(CFG.SPEAK_TASHKIL_MIN);
  if (!(min > 0)) min = 0.02;
  return letters > 20 && marks / letters >= min;
}

/**
 * پذیرشِ نسخهٔ اعراب‌دار، به‌اندازهٔ متن. برای متنِ بلند، چگالیِ hasTashkil_
 * ملاک است؛ ولی برای متنِ خیلی کوتاه («پایان.») همان آستانه غیرممکن می‌شد و
 * اعرابِ کاملاً درست دور می‌رفت — چهار فراخوانِ محکوم‌به‌شکست خرج می‌شد و
 * بخشِ کوتاه همیشه با متنِ ساده خوانده می‌شد.
 */
/**
 * **پوششِ واژه‌ای اعراب** — عددی که تا ۸.۰۲ هیچ‌جا سنجیده نمی‌شد.
 *
 * `speakVowelledOk_` می‌پرسد «اصلاً اعرابی هست؟» و `speakSkip` می‌شمارد
 * «چند **بخش** بی‌اعراب خوانده شد». هر دو درست‌اند و هر دو ساختاری: یک بخش
 * می‌تواند ۸۷٪ پوشیده باشد و باز هم دویست واژه‌اش هیچ علامتی نداشته باشند.
 *
 * سنجیده شد روی درس‌نامهٔ ۵۶: گزارشِ موتور «۱ بخش از ۹۵ بی‌اعراب (۱٪)» بود،
 * و عددِ واقعی **۲۰۷ واژه از ۱۵۸۴ (۱۳٫۱٪)** — از جمله «پی‌ریزی» که صاحبِ
 * برنامه با گوشش شنید غلط خوانده شد. دو عدد دربارهٔ دو چیز، و فقط آنکه
 * خوشایندتر بود گزارش می‌شد.
 *
 * واژه‌های کوتاه‌تر از سه حرف شمرده نمی‌شوند: «را»، «به»، «که» بی‌اعراب هم
 * درست خوانده می‌شوند و واردکردنشان عدد را بی‌معنا می‌کند.
 */
function speakCover_(v) {
  var H = '\u064B-\u0652\u0670';
  var out = { words: 0, bare: 0, pct: 0 };
  try {
    var ws = String(v || '').match(new RegExp('[\u0621-\u064A\u066E-\u06FF\u200c' + H + ']+', 'g')) || [];
    for (var i = 0; i < ws.length; i++) {
      var letters = ws[i].replace(new RegExp('[' + H + '\u200c]', 'g'), '');
      if (letters.length < 3) continue;
      /* ۲۱.۷: اعرابِ حداقلی — واژهٔ رایج بی‌علامت درست است و شمرده نمی‌شود؛ پوشش فقط روی واژه‌هایی که علامت لازم دارند. */
      if (CFG.SPEAK_MINIMAL !== false && faCommon_(speakWordKey_(letters))) continue;
      out.words++;
      if (!(new RegExp('[' + H + ']')).test(ws[i])) out.bare++;
    }
    out.pct = out.words ? Math.round(out.bare / out.words * 1000) / 10 : 0;
  } catch (e) {}
  return out;
}

function speakVowelledOk_(plain, v) {
  if (hasTashkil_(v)) return true;
  var letters = (String(plain || '').match(/[\u0621-\u064A\u066E-\u06FF]/g) || []).length;
  return letters <= 20 && /[\u064B-\u0653\u0655-\u065F\u0670]/.test(String(v || ''));
}

/**
 * پاک‌سازیِ گفتار: چیزی که «گفتنی» نیست از متنِ صوت برداشته می‌شود.
 *
 * چرا: در یک قسمتِ واقعی، گوینده شناسهٔ کاملِ یک فایل — رشتهٔ درهمِ حرف و
 * عدد — را بلند خواند و کلاسِ کار را پایین آورد. شناسه و لینک مالِ سند و
 * جدولِ منابع‌اند؛ در گوش هیچ معنایی ندارند. متنِ نوشتاری دست نمی‌خورد،
 * فقط نسخهٔ صوتی پاک می‌شود.
 */
function speakSanitize_(t) {
  var s = String(t || '');
  // لینک‌ها
  s = s.replace(/https?:\/\/[^\s)»«]+/gi, 'نشانی‌اش در سندِ همین قسمت آمده');
  // ایمیل — الگوی ASCIIِ کران‌دار. الگوی «هر چیزی جز فاصله»ی قبلی روی متنِ
  // بلندِ بی‌@ در هر نقطهٔ شروع کلِ باقیِ رشته را می‌بلعید و پس می‌داد
  // (O(n²))؛ یک پیشنهادِ دومگابایتیِ خصمانه، اجرای سالم را دقیقه‌ها قفل می‌کرد.
  s = s.replace(/[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9.\-]{1,190}\.[a-z]{2,}/g, '');
  // «فایل/شناسه/… + رشتهٔ ماشینی» — با هر شکلِ اضافه (کسرهٔ چسبیده، هٔ، ‌ی)
  // و حتی اگر خودِ واژه اعراب گرفته باشد (متنِ صوتی اعراب‌دار است!).
  // جایگزین دستوری سالم می‌ماند: «فایلی که…»، «شناسه‌ای که…».
  s = s.replace(speakKwIdRe_(), function (m, kw) {
    var bare = String(kw || '').replace(speakMarksRe_(), '');
    // یای نکره، درست‌ساخت: «سندی»، «شناسه‌ای»، «ویدیویی»
    var ez = /ه$/.test(bare) ? '‌ای' : (/[او]$/.test(bare) ? 'یی' : (/ی$/.test(bare) ? '‌ای' : 'ی'));
    return bare + ez + ' که نشانی‌اش در سندِ قسمت آمده';
  });
  // نامِ فایل با پسوند: «lecture01_final.mp4»
  s = s.replace(/[A-Za-z0-9_\-]{3,}\.(mp4|mp3|wav|pdf|docx?|xlsx?|pptx?|jpe?g|png|webm|mkv|m4a|txt)\b/gi,
                'همان فایل');
  // رشتهٔ ماشینی: بلندتر از ۱۳ نویسه بی‌قید؛ و ۸ تا ۱۳ نویسه فقط اگر هم رقم
  // داشته باشد هم حرف (شناسهٔ یوتیوب‌مانندِ «dQw4w9WgXcQ»). واژهٔ انگلیسیِ
  // سالم رقم ندارد و دست نمی‌خورد.
  s = s.replace(/[A-Za-z0-9_\-]{14,}/g, '');
  s = s.replace(/[A-Za-z0-9_\-]{8,13}/g, function (m2) {
    if (!/[0-9]/.test(m2) || !/[A-Za-z]/.test(m2)) return m2;
    var runs = (m2.match(/[0-9]+/g) || []).length;
    // «dQw4w9WgXcQ» دو دستهٔ رقم دارد، «IMG_2024» جداکننده+رقم؛
    // «iPhone15Pro» هیچ‌کدام — نامِ محصول است، شناسه نیست.
    return (runs >= 2 || /[_\-]/.test(m2)) ? '' : m2;
  });
  return s.replace(/[ \t]{2,}/g, ' ').replace(/ ([.،؛!؟])/g, '$1');
}

/** کلاسِ اعرابِ احتمالی وسط/تهِ واژه — یک‌جا تا دو نسخه نشود. */
function speakMarksRe_() { return /[ً-ٰٟ]/g; }

var _speakKwRe = null;
/**
 * «واژهٔ منبع + شناسهٔ ماشینی»، اعراب‌تحمل. با رشته ساخته می‌شود چون باید
 * بعد از هر حرفِ فارسیِ واژه، جای اعراب باز بگذاریم؛ و چون از رشته ساخته
 * می‌شود، هر بک‌اسلش دوتاست — «\\s» در رشته یعنی همان s خالی، دامی که یک
 * بار همین تابع را بی‌صدا از کار انداخت.
 */
function speakKwIdRe_() {
  if (_speakKwRe) return _speakKwRe;
  var M = '[\\u064B-\\u065F\\u0670]*';
  var words = ['فایل', 'شناسه', 'کد', 'سند', 'ویدیو', 'ویدئو', 'صوت', 'عکس', 'تصویر', 'کلیپ'];
  var alts = [];
  for (var w = 0; w < words.length; w++) {
    var out = '';
    for (var c = 0; c < words[w].length; c++) out += words[w].charAt(c) + M;
    alts.push(out);
  }
  _speakKwRe = new RegExp('(' + alts.join('|') + ')' +
    '(?:\\u0654|\\u200C\\u06CC|\\u200C\\u0627\\u06CC|\\u0650|\\u06CC)?' + M +
    '[\\u200C\\s\\u060C]+' +
    '[A-Za-z0-9_\\-]{6,}(?:\\.[A-Za-z0-9]{2,4})?', 'g');
  return _speakKwRe;
}

/**
 * سطرِ دستورِ گفتار — عمداً یک سطرِ کوتاه.
 *
 * داستانش را در 00_Config کنارِ TTS_STYLE_BASE بخوانید: دستورِ بلندِ قبلی
 * دو بار در صوتِ واقعی «خودش» خوانده شد. قاعدهٔ این‌جا سه چیز است:
 * یک سطر، بی هیچ سرِ خط؛ کوتاه‌تر از TTS_CUE_MAX؛ و پایان‌یافته با «:» تا
 * مرزِ دستور و متن برای مدل روشن باشد.
 */
/**
 * لحنِ بخش را در جای باقی‌مانده جا بده — از **سر** بینداز، نه از ته.
 *
 * ══ چرا این تابع هست ══
 * بریدنِ سادهٔ ته، در عمل کلِ نظامِ لحن را یک‌دست می‌کرد. لحنِ هر بخش
 * `base + ' ' + جملهٔ متمایز` ساخته می‌شود (بخشِ ۱۴: «این آغاز برنامه است»،
 * «این مرورِ قسمت‌های قبل است»، «این پایانِ برنامه است»، و خروجیِ
 * `styleForRegister_`). یعنی آن‌چه این بخش را از بقیه جدا می‌کند **همیشه در
 * انتهاست** — و بریدنِ ته دقیقاً همان را می‌خورد. اندازه‌گیریِ واقعی روی یک
 * درس‌نامه: چهار لحنِ متمایز به **یک** دستور فرو می‌ریخت، و «بی لحنِ
 * معلم‌وار»ِ بخشِ توضیح‌دهنده (بخشِ ۲۹) — که قید است نه سلیقه — می‌افتاد.
 *
 * و برش روی مرزِ واژه می‌افتد. بریدنِ وسطِ واژه در ۶۰ ترکیبِ واقعی ۴۲ بار رخ
 * می‌داد و چهار بار روی یک نفی تمام می‌شد («بدون هیجان و بدون لحنِ»)، که
 * همان شکلِ نقصی است که یک نسخه پیش‌تر برای خودِ یادآور بسته شد.
 */
function styleFit_(style, room) {
  var s = String(style || '');
  if (room <= 0) return '';
  if (s.length <= room) return s;
  // اول جمله‌به‌جمله از سر بینداز — پایهٔ مشترک همان اول است.
  var guard = 0;
  while (s.length > room && guard++ < 40) {
    var m = /[.؛]\s+/.exec(s);
    if (!m) break;
    s = s.slice(m.index + m[0].length);
  }
  // و اگر یک جملهٔ تنها هم بلند بود، از سر ببر و روی مرزِ واژه بنشین.
  if (s.length > room) {
    s = s.slice(s.length - room);
    var sp = s.indexOf(' ');
    if (sp > 0 && sp < s.length - 1) s = s.slice(sp + 1);
  }
  return s.replace(/^[،؛:.\s]+/, '').replace(/[،؛:.\s]+$/, '');
}

// یک بار در هر اجرا، نه در هر تکه: هشداری که ده بار تکرار شود، سیاهه را
// پر می‌کند و خودش را بی‌اثر می‌کند.
var _styleFitWarned = false;

/**
 * پرچمِ موقتِ «نمونهٔ سبک» — با تاریخِ انقضا، نه یک بله/خیر.
 *
 * `runStyleProbe` این را می‌گذارد و در `finally` برمی‌دارد. ولی Apps Script
 * اجرا را سرِ شش دقیقه **بی هیچ خطایی** می‌کُشد و آن `finally` هرگز اجرا
 * نمی‌شود — یعنی پرچم می‌مانْد و از آن ساعت به بعد هر دو پادکست با سبکی
 * خوانده می‌شدند که هیچ‌کس روشنش نکرده، و چون `SPEAK_STYLE_ON` هنوز false
 * است هیچ‌جا هم نوشته نبود چرا. این دقیقاً همان «قابلیتی که خودش را روشن
 * می‌کند و کسی نمی‌فهمد» است که این مخزن بارها تاوانش را داده.
 *
 * پس پرچم خودش می‌میرد: مقدارش زمان است نه «۱»، و کهنه‌تر از
 * `STYLE_PROBE_TTL_MIN` دقیقه یعنی نبودن. `finally` نظافت است؛ این سدّ است.
 */
function styleProbeOn_() {
  /* ══ سه حالت، نه دو ══
   * وقتی `SPEAK_STYLE_ON` خاموش بود، «پرچم نیست» و «پرچم خاموش» یکی بودند.
   * با روشن شدنِ تنظیم (۲۰ سپتامبر، پس از داوریِ گوش) دیگر یکی نیستند:
   * نمونهٔ **شاهد** باید سبک را صریح خاموش کند، وگرنه هر دو نمونه یکسان
   * درمی‌آیند و `runStyleProbe` — درست — امتناع می‌کند. یعنی ابزارِ مقایسه
   * دقیقاً وقتی بی‌اثر می‌شد که قابلیت روشن شده بود.
   * پس `null` = «چیزی نگفته»، `true` = روشن، `false` = **صریح** خاموش. */
  try {
    var v = String(props_().getProperty(PK.STYLE_PROBE) || '');
    if (!v) return null;
    var forced = v.indexOf('off:') === 0;
    var t = Number(forced ? v.slice(4) : v);
    if (!isFinite(t) || t <= 0) return null;
    var ttl = (Number(CFG.STYLE_PROBE_TTL_MIN) || 15) * 60 * 1000;
    // حدِ **پایین** هم لازم است: مهرِ زمانیِ آینده (ساعتِ سرور، یا مقداری که
    // دستی در Script Properties نشسته) اختلافِ منفی می‌دهد و «منفی < ttl»
    // یعنی پرچمی که هرگز نمی‌میرد — دقیقاً عکسِ کاری که این تابع برایش هست.
    var age = new Date().getTime() - t;
    if (!(age >= 0 && age < ttl)) return null;
    return !forced;
  } catch (e) { return null; }
}

/** `true` = روشن · `false` = صریح خاموش (نمونهٔ شاهد) · هر چیزِ دیگر = برداشتن. */
function styleProbeSet_(on) {
  var now = String(new Date().getTime());
  if (on === true) props_().setProperty(PK.STYLE_PROBE, now);
  else if (on === false) props_().setProperty(PK.STYLE_PROBE, 'off:' + now);
  else props_().deleteProperty(PK.STYLE_PROBE);
}

/** ۹.۵۴: خاموش‌کنِ یادآورِ سبکِ سراسری برای یک ساخت (نمونهٔ «آرام»)؛ صدازننده در finally برش می‌گرداند. */
var TTS_DEEP_OFF_ = false;

function ttsCue_(sectionStyle, text) {
  var cap = Number(CFG.TTS_CUE_MAX) || 300;
  // نقطهٔ پایانیِ لحن برداشته می‌شود: کد خودش «. » می‌گذارد و لحنی که به
  // نقطه ختم شود «..» می‌سازد — در رشته‌ای که این مخزن سرِ «مدل خودِ دستور
  // را خواند» تاوانش را داده، آشغالِ نگارشی آشغالِ بی‌هزینه نیست.
  var style = String(sectionStyle || '').replace(/\s+/g, ' ')
                .replace(/[.،؛:]+$/, '').trim();
  var cue = 'با صدای ' + CFG.TTS_STYLE_BASE;
  if (style) cue += '، ' + style;
  // متنِ بی‌اعراب یک یادآورِ کوتاهِ تلفظ می‌گیرد؛ متنِ اعراب‌دار نه — آن‌جا
  // خودِ متن راهنمای تلفظ است.
  // ══ «روحِ خواندن» جای «مکث فقط جای نشانه‌ها» می‌نشیند، نه کنارش ══
  // داستانِ کامل در 00_Config کنارِ SPEAK_STYLE_HINT است. خلاصه: اندازه‌گیریِ
  // صدای واقعیِ او می‌گوید ۶۲٪ مکث‌هایش **درونِ** جمله است، و دستورِ فعلی
  // عکسش را می‌خواهد. دو تا با هم فرستادن، هم بودجه را می‌شکند و هم دو
  // دستورِ متناقض می‌دهد.
  var styleOn = false;
  try {
    var pr = styleProbeOn_();
    styleOn = (pr === null) ? !!CFG.SPEAK_STYLE_ON : pr;
  } catch (eS) {}
  /* ۹.۵۴: نمونهٔ «آرام» یادآورِ «مکث درونِ جمله» را نمی‌خواهد — همان که جمله را وسطش می‌شکست و پایانِ تکه را بالا
     رها می‌کرد («جملهٔ خبری را جوری می‌خواند که انگار سؤالیه»). */
  var deep = (styleOn && CFG.SPEAK_STYLE_HINT && !TTS_DEEP_OFF_) ? String(CFG.SPEAK_STYLE_HINT) : '';
  // «سبک روشن است» با «یادآورِ سبک واقعاً در دستور نشست» یکی نیست، و همین
  // تفاوت یک باگِ جدی می‌ساخت: در شاخهٔ بی‌اعراب عمداً یادآورِ تلفظ انتخاب
  // می‌شود و `deep` کنار گذاشته می‌شود — ولی بلوکِ بازسازیِ پایین اگر به
  // «روشن بودن» نگاه کند، همان تصمیم را بی‌صدا لغو می‌کند، یادآورِ تلفظ را
  // می‌اندازد، و چون نتیجه باز از سقف بلندتر می‌شود بریدنِ ته خودِ یادآورِ
  // سبک را هم نصفه می‌کند. آن‌وقت چیزی که به مدل می‌رسد این است:
  // «مکث‌ها را بیشتر درونِ جمله بگذار نه، فقط این متن را اجرا کن:» —
  // جمله‌ای بریده روی حرفِ نفی، یعنی عکسِ آن‌چه خواسته بودیم. پس نگهبانِ
  // بازسازی این پرچم است، نه `deep`.
  var deepUsed = false;

  if (!speakVowelledOk_(text, text)) {
    if (CFG.TTS_PRON_HINT) cue += '. ' + CFG.TTS_PRON_HINT;
  } else if (deep) {
    cue += '. ' + deep;
    deepUsed = true;
  } else if (CFG.TTS_FLOW_HINT) {
    // و برعکسش: متنِ پُرنشانه همان جایی است که مدل واژه‌به‌واژه می‌خوانَد.
    cue += '. ' + CFG.TTS_FLOW_HINT;
  }
  cue = cue.replace(/\s+/g, ' ').trim();
  // ══ بریدن از ته، و چیزی که نباید قربانیِ آن شود ══
  // یادآور در **انتهای** رشته است، پس بریدنِ ساده اول همان را می‌خورَد —
  // یعنی یک لحنِ بخشِ بلند می‌توانست دستورِ سنجیده را بی‌صدا حذف کند و
  // هیچ‌کس نمی‌فهمید. همان شکلِ «قابلیتی که خودش را خاموش می‌کند» که این
  // مخزن بارها تاوانش را داده. پس وقتی سبک روشن است، **لحنِ بخش** کوتاه
  // می‌شود نه یادآور: لحنِ بخش هر قسمت عوض می‌شود، یادآور امضای اوست.
  if (cue.length > cap && deepUsed) {
    var room = cap - ('با صدای ' + CFG.TTS_STYLE_BASE + '، ' + '. ' + deep).length;
    var st2 = styleFit_(style, room);
    cue = 'با صدای ' + CFG.TTS_STYLE_BASE + (st2 ? '، ' + st2 : '') +
          '. ' + deep;
    cue = cue.replace(/\s+/g, ' ').trim();
    // ══ کفِ محافظ: نصفِ یک دستور، دستور نیست ══
    // حساب بالا دقیق است ولی حدِ پایین ندارد: اگر روزی خودِ یادآور بلندتر
    // از جایِ باقی‌مانده شود (کارت ۲۰۲۱ بایت است و فقط یک بندش برداشته
    // شده، پس بلندتر شدنش پیش‌بینی‌شده است)، بریدنِ ته آن را نصفه می‌کند و
    // چیزی به مدل می‌رسد که می‌تواند روی حرفِ نفی تمام شود. پس یا کامل، یا
    // اصلاً — و طبقِ قاعدهٔ ۵٫۹۶، وقتی جا به صفر می‌رسد دلیلش نوشته می‌شود.
    if (cue.length > cap || cue.indexOf(deep) === -1) {
      cue = ('با صدای ' + CFG.TTS_STYLE_BASE).replace(/\s+/g, ' ').trim();
      deepUsed = false;
      if (!_styleFitWarned) {
        _styleFitWarned = true;
        try {
          logLine_('یادآورِ سبک در سقفِ دستور جا نشد (' + deep.length +
                   ' نویسه، سقف ' + cap + ')؛ بی یادآور فرستاده شد.');
        } catch (eW) {}
      }
    }
  }
  if (cue.length > cap) {
    cue = cue.slice(0, cap);
    var sp = cue.lastIndexOf(' ');
    if (sp > cap * 0.6) cue = cue.slice(0, sp);
  }
  cue = cue.replace(/[،.؛:\s]+$/, '');
  return cue + '، فقط این متن را اجرا کن:';
}

/**
 * آیا این تکه باید دستورِ لحن را هم بگیرد؟
 *
 * در حالتِ perSection فقط نخستین تکهٔ هر لحن. لحن که عوض شود دوباره فرستاده
 * می‌شود، پس اجرای هر بخش همان‌طور که نویسنده خواسته شروع می‌شود.
 * تکهٔ نخست همیشه دستور می‌گیرد — حتی وقتی ادامهٔ اجرای قبلی است — چون هر
 * فراخوانِ گفتارسازی مستقل است و چیزی از تکهٔ قبل به یاد نمی‌آورد.
 */
function ttsCueWanted_(chunks, i) {
  var mode = String(CFG.TTS_CUE_MODE || 'perSection');
  // «off» تنها حالتِ ساختاراً امن است: دستوری فرستاده نمی‌شود، پس چیزی هم
  // برای اشتباه‌خواندن نمی‌ماند. پیشتر این حالت وجود نداشت و هر مقدارِ
  // ناشناخته‌ای «همیشه دستور بده» معنا می‌شد — یعنی برعکسِ چیزی که نامش
  // می‌گفت.
  if (mode === 'off') return false;
  if (mode !== 'perSection') return true;
  if (i <= 0) return true;
  // تکهٔ موسیقی لحن ندارد؛ برای مقایسه باید از رویش پرید، وگرنه هر قطعهٔ
  // موسیقی یک دستورِ اضافه به تکهٔ بعدی تحمیل می‌کند.
  var j = i - 1;
  while (j > 0 && chunks[j] && chunks[j].pcm) j--;
  if (chunks[j] && chunks[j].pcm) return true;
  var prev = chunks[j] || {}, cur = chunks[i] || {};
  if (String(prev.style || '') !== String(cur.style || '')) return true;
  if (String(prev.voice || '') !== String(cur.voice || '')) return true;
  return false;
}

/**
 * ══ چرا این تابع بازنویسی شد (۵٫۵۹) ══
 * تا امروز دستورِ لحن و متنِ گفتار *یک رشته* بودند:
 *     'با صدای …، فقط این متن را اجرا کن:\n' + متن
 * یعنی مدل باید حدس می‌زد کدام سطر دستور است و کدام متن. گاهی حدس نمی‌زد و
 * دستور را بلند می‌خواند. این باگ چند بار گزارش شد و هر بار با عوض‌کردنِ
 * *عبارتِ* دستور «حل» شد — که حل نبود: عبارت هرچه باشد، تشخیصْ حدس می‌ماند.
 *
 * حالا دستور در systemInstruction می‌نشیند و متن در contents. این یک مرزِ
 * ساختاری است، نه یک خواهش. و اگر API این قالب را نپذیرد، به «بی‌دستور»
 * برمی‌گردیم — هرگز به چسباندنِ دوباره. لحنِ خنثی بی‌ضرر است؛ خواندنِ دستور نه.
 */
/**
 * آیا دستورِ لحن برای این مدل **همین الان** خاموش است؟
 *
 * یک تعریف، چون سه جا می‌پرسند (`ttsPayloads_`، `ttsCueStatus_`، و خودِ
 * حکم‌دهنده) و سه نسخه یعنی سه جا برای واگرا شدن.
 *
 * و جواب تاریخ دارد: حکمِ «این مدل نمی‌پذیرد» پس از `TTS_CUE_RETRY_DAYS`
 * روز منقضی می‌شود تا یک بار دیگر امتحان شود. داستانش کنارِ همان تنظیم در
 * 00_Config است؛ خلاصه: مدلِ preview رفتارش بی عوض شدنِ نامش عوض می‌شود،
 * پس «تا وقتی مدل عوض نشود دیگر امتحان نمی‌شود» برایش یعنی «هرگز».
 */
/* ══ یک حکم، یا فهرستی از حکم‌ها (۷٫۴۷) ══
 * `PK.TTS_CUE_OFF` یک رشته است: «آخرین مدلی که رد کرد». برای پاسخ به
 * «کدام مدل‌ها را انتخاب نکن» یک مقدارِ تکی کافی نیست — همین که مدلِ دوم
 * رد کند، اولی فراموش می‌شود و دوباره انتخاب‌شدنی است. پس نقشه، با تاریخ.
 *
 * و انقضا همان `TTS_CUE_RETRY_DAYS` است: مدلِ preview بی عوض شدنِ نامش
 * رفتارش عوض می‌شود، پس «برای همیشه کنار» یعنی کنار گذاشتنِ چیزی که شاید
 * فردا درست شده باشد.
 */
function ttsCueBadMap_() {
  var o = {};
  try {
    var raw = String(props_().getProperty(PK.TTS_CUE_BAD) || '');
    var p = raw ? JSON.parse(raw) : null;
    if (p && typeof p === 'object' &&
        Object.prototype.toString.call(p) !== '[object Array]') o = p;
  } catch (e) { o = {}; }
  /* ══ خانهٔ تکیِ نسخه‌های پیشین، **خوانده** می‌شود (۷٫۵۶) ══
     ۷٫۴۷ این نقشه را ساخت تا «کدام مدل‌ها را دور بزنم» جوابِ درست بگیرد،
     و همان روز ماجرایی که برایش ساخته شده بود از قبل اتفاق افتاده بود:
     `gemini-3.1-flash-tts-preview` در ۲۳ سپتامبر ۰۷:۰۱ قالبِ دستور را رد
     کرد و آن ردشدن در کلیدِ **تکیِ** قدیمی (`PK.TTS_CUE_OFF`) ثبت شد.
     نقشهٔ تازه خالی ماند، پس `ttsCueBadNow_` «نه» می‌گفت، `ttsCueSwitch_`
     هیچ نیازی نمی‌دید، و صافیِ `resolveModels_` همان مدل را دوباره
     برمی‌داشت — **یعنی درمانی که برای این ردشدن نوشته شده بود، همین
     ردشدن را نمی‌دید.** تا امتحانِ دوبارهٔ سه‌روزه، قسمت‌ها بی‌لحن.
     همان شکلِ ۷٫۵۲ در همان روز: سازوکارِ تازه حالتی را که سازوکارِ کهنه
     ثبت کرده نمی‌بیند. و مثلِ آنجا، **ادغام سرِ خواندن است، نه نوشتن** —
     خانهٔ قدیمی نه پاک می‌شود و نه در نقشه می‌نشیند؛ فقط دیده می‌شود. */
  try {
    var one = String(props_().getProperty(PK.TTS_CUE_OFF) || '').trim();
    if (one && !o[one]) {
      var at = String(props_().getProperty(PK.TTS_CUE_OFF_AT) || '').trim();
      o[one] = at || nowStr_();
    }
  } catch (e2) {}
  return o;
}

function ttsCueBadAdd_(model, at) {
  if (!model) return false;
  try {
    var m = ttsCueBadMap_();
    m[String(model)] = String(at || nowStr_());
    props_().setProperty(PK.TTS_CUE_BAD, JSON.stringify(m));
    return true;
  } catch (e) { return false; }
}

/** این مدلِ صوتی همین حالا «دستور را نمی‌پذیرد» است؟ (با پنجرهٔ امتحانِ دوباره) */
function ttsCueBadNow_(model) {
  if (!model) return false;
  var at = '';
  try { at = String(ttsCueBadMap_()[String(model)] || ''); } catch (e) { return false; }
  if (!at) return false;
  var days = Number(CFG.TTS_CUE_RETRY_DAYS);
  if (!isFinite(days) || days <= 0) return true;          // صفر یعنی «هرگز دوباره»
  var t = Date.parse(String(at).replace(' ', 'T'));
  if (!isFinite(t)) return true;                          // تاریخ نداریم؛ محافظه‌کار
  var age = new Date().getTime() - t;
  return age >= 0 && age < days * 86400000;
}

function ttsCueOffNow_(model) {
  if (!model) return false;
  var off = '';
  try { off = String(props_().getProperty(PK.TTS_CUE_OFF) || ''); } catch (e) { return false; }
  if (off !== String(model)) return false;
  var days = Number(CFG.TTS_CUE_RETRY_DAYS);
  if (!isFinite(days) || days <= 0) return true;          // صفر یعنی «هرگز دوباره»
  var at = '';
  try { at = String(props_().getProperty(PK.TTS_CUE_OFF_AT) || ''); } catch (e2) {}
  var t = at ? Date.parse(at.replace(' ', 'T')) : NaN;
  if (!isFinite(t)) return true;   // تاریخ نداریم؛ محافظه‌کارانه خاموش بمان
  var age = new Date().getTime() - t;
  return age >= 0 && age < days * 86400000;
}

function ttsPayloads_(text, modelOverride, sectionStyle, voice, withCue) {
  var model = modelOverride || ttsModel_();
  var vc = voice || CFG.TTS_VOICE;
  // مدلی که یک بار این قالب را رد کرده، دوباره امتحان نمی‌شود.
  // `!!model` لازم است: بی آن، مدلِ ناشناخته (null) با کلیدِ خالیِ خاصیت
  // (null) برابر می‌شد و دستور برای همه خاموش می‌ماند — سدی که همیشه بسته
  // است، همان اشتباهی است که ۵٫۶۵ کرد.
  /* ══ «فیلدِ دستور را نمی‌پذیرد» ≠ «لحن نمی‌گیرد» (۷٫۸۹) ══
     تا امروز این دو یکی گرفته می‌شدند: مدلی که در نقشهٔ بدها بود، اصلاً
     دستوری نمی‌گرفت و تکه‌ها صاف ساخته می‌شدند. ولی راهِ **مستندِ خودِ**
     Gemini TTS برای هدایتِ خواندن اصلاً یک فیلدِ جدا نیست — پیشوندی است
     در متنِ همان درخواست. پس نقشهٔ بدها از این پس فقط یک چیز می‌گوید:
     «دو قالبِ فیلددار را امتحان نکن»، نه «لحن را بینداز دور».

     سه مدل پشتِ‌هم (۲۷ و ۲۹ سپتامبر و ۳۰) هر دو قالبِ فیلددار را رد
     کردند با پیامِ «Developer instruction is not enabled for this model».
     یعنی این یک **قابلیتِ مدل** است، نه باگِ ما، و گشتن به دنبالِ مدلی که
     بپذیرد ممکن است هیچ‌وقت تمام نشود. */
  var fieldOff = false;
  try { fieldOff = ttsCueBadNow_(model) || ttsCueOffNow_(model); } catch (eC) {}
  var cue = (withCue === false) ? '' : ttsCue_(sectionStyle, text);

  var gc = {
    contents: [{ parts: [{ text: text }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: vc } } }
    }
  };
  if (cue && !fieldOff) gc.systemInstruction = { parts: [{ text: cue }] };

  var ix = {
    model: model,
    input: text,
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice: vc }] }
  };
  if (cue && !fieldOff) ix.instructions = cue;

  /* ══ قالبِ سوم: دستور به‌صورتِ پیشوندِ متن (۷٫۸۹) ══
     شکلِ مستندِ Gemini TTS: «<دستور>: <متن>» — مدل فقط آنچه پس از دونقطه
     است را می‌خوانَد. این **همان کارِ ۵٫۵۹ نیست**: آنجا دستور و متن خام به
     هم چسبانده می‌شدند و مدل باید حدس می‌زد کدام کدام است؛ اینجا دونقطه
     همان مرزی است که این خانوادهٔ مدل رویش آموزش دیده.

     و ضمانتش حرف نیست: `ttsGuarded_` شش ثانیهٔ **خروجی** را به مدل
     می‌دهد و می‌پرسد چه شنیدی؛ اگر واژه‌های دستور در صدا بود و در متن
     نبود، همان تکه بی‌دستور از نو ساخته می‌شود. آن نگهبان پیش از این
     قالب نوشته شده بود و دقیقاً برای همین خطر است.

     پسوندِ نگارشیِ ته دستور برداشته می‌شود وگرنه «…بخوان.:» می‌شود. */
  var lead = String(cue || '').replace(/[.،؛:\s]+$/, '');
  var pr = {
    contents: [{ parts: [{ text: (cue ? lead + ':\n' : '') + text }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: vc } } }
    }
  };

  return {
    generateContent: {
      url: 'https://generativelanguage.googleapis.com/v1beta/models/' + model +
           ':generateContent?key=' + encodeURIComponent(apiKey_()),
      body: gc
    },
    interactions: {
      url: 'https://generativelanguage.googleapis.com/v1beta/interactions?key=' +
           encodeURIComponent(apiKey_()),
      body: ix
    },
    prompted: {
      url: 'https://generativelanguage.googleapis.com/v1beta/models/' + model +
           ':generateContent?key=' + encodeURIComponent(apiKey_()),
      body: pr
    }
  };
}

/* ═══════ نگهبانِ «گوینده دستور را نخواند» (۵٫۵۹) ═══════

   ══ چرا نگهبان لازم است، با وجودِ جداکردنِ ساختاری ══
   جداکردنِ دستور از متن کارِ درست است، ولی ضمانت نیست: نمی‌دانیم این مدل
   systemInstruction را چطور تعبیر می‌کند، و رفتارش می‌تواند با نسخهٔ بعدیِ
   مدل عوض شود. این باگ چند بار «حل» اعلام شده و هر بار برگشته، دقیقاً چون
   هیچ‌وقت کسی به خروجی گوش نداده بود — فقط ورودی عوض شده بود.

   ══ تنها راهِ فهمیدن ══
   شش ثانیهٔ اولِ خودِ صدا به مدل داده می‌شود: «چه می‌شنوی؟». اگر واژه‌های
   دستور در آن باشد و در متنِ گفتار نباشد، دستور خوانده شده. آن‌وقت همان تکه
   بی‌دستور دوباره ساخته می‌شود.

   ══ هزینه ══
   فقط تکه‌هایی که دستور گرفته‌اند سنجیده می‌شوند — یعنی سرِ هر بخش، نه هر
   تکه. برای یک قسمتِ معمولی سه تا هشت فراخوانِ کوچک. با CFG.TTS_CUE_VERIFY
   می‌شود خاموشش کرد، و با TTS_CUE_MODE='off' اصلاً دستور نفرستاد.
   ═════════════════════════════════════════════════════════════════════════ */

/** واژه‌های امضاداری که فقط در دستور می‌آیند، نه در روایتِ یک پادکست. */
var CUE_MARKERS = ['فقط این متن را اجرا کن', 'با صدای', 'گویندهٔ حرفه‌ای',
                   'گوینده حرفه‌ای', 'زیر و زبر', 'فارسیِ معیار', 'فارسی معیار'];

/** PCMِ خام (۲۴ کیلوهرتز، ۱۶ بیت، تک‌کاناله) → WAVِ base64 برای شنیدنِ مدل. */
function ttsWavOf_(pcmB64, secs) {
  var raw = Utilities.base64Decode(pcmB64);
  var want = Math.max(1, Number(secs) || 6);
  var n = Math.min(raw.length, Math.round(want * (CFG.SAMPLE_RATE || 24000)) * 2);
  var body = raw.slice(0, n - (n % 2));
  var h = wavHeader54_(body.length);
  return Utilities.base64Encode(h.concat(Array.prototype.slice.call(body)));
}

/**
 * آیا در این صدا دستورِ لحن خوانده شده؟
 * برمی‌گرداند {leaked, heard} — و leaked فقط وقتی true است که واقعاً شنیده
 * شده باشد. نشنیدن (خطا، مدلِ در دسترس نبودن) leaked نمی‌سازد، ولی لاگ
 * می‌شود؛ وگرنه هر نبودِ مدل کلِ قسمت را دوباره می‌ساخت.
 */
function ttsCueLeaked_(pcmB64, cueText, spokenText) {
  try {
    if (!pcmB64 || !cueText) return { leaked: false, heard: '' };
    var b64 = ttsWavOf_(pcmB64, Number(CFG.TTS_CUE_VERIFY_SEC) || 6);
    /* سقفِ ۲۵۶ با مدلِ فکرکننده همان دامِ ۴۸ توکنیِ `musicListen_` بود:
       فکر همه را می‌خورد و «نشنیدم» برمی‌گشت — یعنی نگهبانی که هرگز
       نمی‌شنید (۸.۳۲). `geminiShort_` تنها تعریفِ سقفِ فراخوانِ کوتاه است. */
    var j = geminiShort_([
      { text: 'دقیقاً بنویس در این صدا چه گفته می‌شود. فقط خودِ واژه‌ها، ' +
              'بی هیچ توضیح یا نشانه‌گذاریِ اضافه.' },
      { inlineData: { mimeType: 'audio/wav', data: b64 } }
    ], { min: 1024 });

    var heard = String(extractAudioText_(j) || '').replace(/\s+/g, ' ').trim();
    if (!heard) return { leaked: false, heard: '' };

    var body = String(spokenText || '').replace(/\s+/g, ' ');

    /* ══ نشانه‌ها از **خودِ دستور** هم می‌آیند، نه فقط از فهرستِ دستی (۸.۰۷) ══
       `CUE_MARKERS` هفت عبارتِ دست‌نویس است — همان شکلی که این پرونده دربارهٔ
       `removeTriggers` نوشته: «فهرستِ دستیِ آنچه کد می‌کند، کهنه می‌شود». و
       این‌جا کهنه شدنش ساختاری است: از ۷٫۳۴ متنِ دستور برای هر گوینده
       **اندازه‌گیری** می‌شود (کارتِ سبک)، پس واژه‌هایش از پیش معلوم نیست.

       ══ و شاهد **سه واژهٔ پیاپی** است، نه یک واژه ══
       نگارشِ اول هر واژهٔ ۵حرفیِ دستور را نشانه گرفت. `run_reports_test.js`
       همان لحظه سرخ شد: متنِ شنیده‌شدهٔ کاملاً سالمِ «متنِ سالمِ برنامه» با
       دستور یک واژهٔ معمولی مشترک داشت و «لو رفته» اعلام شد. پیامدش دقیقاً
       عکسِ هدفِ این نسخه بود — هر تکه بی‌دستور از نو ساخته می‌شد، یعنی **هر
       قسمت صاف**.
       «دستور خوانده شد» یعنی جمله‌اش **گفته** شده، و جمله سه واژهٔ پیاپی
       دارد؛ اشتراکِ تصادفیِ یک واژه ندارد. پس واحدِ شاهد، سه‌گانه است. */
    var marks = CUE_MARKERS.slice(0);
    try {
      var cw = String(cueText || '').replace(/[.،؛:!؟«»]/g, ' ')
                 .split(/\s+/).filter(function (x) { return x; });
      var seenG = {};
      for (var w = 0; w + 2 < cw.length && marks.length < CUE_MARKERS.length + 24; w++) {
        var g = cw[w] + ' ' + cw[w + 1] + ' ' + cw[w + 2];
        if (seenG[g]) continue;
        seenG[g] = true;
        /* کوتاه‌کننده است، نه سد: سدِ واقعی همان شرطِ حلقهٔ بعدی است
           (`body.indexOf(mk) === -1`). */
        if (body.indexOf(g) !== -1) continue;
        marks.push(g);
      }
    } catch (eM) {}

    for (var i = 0; i < marks.length; i++) {
      var mk = marks[i];
      // نشانه فقط وقتی معنا دارد که در خودِ متنِ گفتار نباشد — وگرنه یک
      // قسمتِ رادیویی که واقعاً دربارهٔ «صدای گوینده» حرف می‌زند، هر بار
      // بی‌دلیل دوباره ساخته می‌شد.
      if (heard.indexOf(mk) !== -1 && body.indexOf(mk) === -1) {
        return { leaked: true, heard: heard.slice(0, 120) };
      }
    }
    return { leaked: false, heard: heard.slice(0, 120) };
  } catch (e) {
    logLine_('وارسیِ «دستور خوانده نشد» انجام نشد: ' + e.message);
    return { leaked: false, heard: '', failed: true };
  }
}

/** متنِ پاسخ، برای وارسیِ شنیداری. extractText_ برای پاسخِ JSON است. */
function extractAudioText_(j) {
  try {
    var parts = j.candidates[0].content.parts;
    for (var i = 0; i < parts.length; i++) if (parts[i].text) return parts[i].text;
  } catch (e) {}
  return '';
}

/**
 * یک تکه متن → base64 خام PCM. sectionStyle می‌گوید این تکه چطور اجرا شود. `raw` (فقط در ساختِ قسمت) همان متن پیش از تبِ
 * «تلفظ» است — املای طبیعیِ واژه‌ای که ردیفش بد شنیده شد از آن می‌آید (۲۴.۰).
 */
function ttsChunk_(text, sectionStyle, voice, withCue, raw) {
  try { return ttsListenGuard_(ttsGuarded_(text, sectionStyle, voice, withCue), text, sectionStyle, voice, raw); }
  catch (e) {
    // نامِ صدا را API می‌تواند نپذیرد (نامِ تازه، نامِ بازنشسته، غلطِ تایپی در
    // جدول). آن‌وقت نباید کلِ قسمت زمین بخورد: با صدای پشتیبان ادامه می‌دهیم و
    // آن نام را برای اجراهای بعد کنار می‌گذاریم.
    var msg = String(e.message || '');
    var badVoice = voice && voice !== CFG.TTS_VOICE &&
                   (/voice/i.test(msg) || /HTTP 400/.test(msg) || /invalid/i.test(msg));
    if (!badVoice) throw e;
    logLine_('صدای «' + voice + '» پذیرفته نشد؛ با صدای پشتیبان خوانده شد. پیام: ' +
             msg.slice(0, 120));
    try {
      var cur = String(props_().getProperty(PK.VOICE_BLOCK) || '');
      if (cur.split(',').indexOf(voice) === -1) {
        props_().setProperty(PK.VOICE_BLOCK, cur ? cur + ',' + voice : voice);
      }
    } catch (eB) {}
    return ttsChunkTry_(text, sectionStyle, CFG.TTS_VOICE, withCue);
  }
}

/**
 * ساخت، و بعد گوش‌دادن. اگر دستور خوانده شده باشد، بی‌دستور از نو.
 * این تنها جایی است که خروجی — نه ورودی — سنجیده می‌شود.
 */
var TTS_LAST_PROMPTED_ = false;

/* ══ «دستورِ همین تکه رسید یا نه» — شاهدِ تکه‌به‌تکه (۸.۲۷) ══
 * مهرِ `TTS_CUE_DROP_AT` دقیقه‌ای است و برای **کلِ** یک نمونه ساخته شد
 * (۷٫۸۹): بینِ آغاز و پایانِ ساخت عوض شد یا نه. برای یک تکه کافی نیست —
 * دو تکه در یک دقیقه یک مهر می‌گیرند. و پرسشِ تازه دقیقاً تکه‌ای است:
 * «حالتِ این جمله به گفتارساز رسید؟» ۳ اکتبر صاحبِ برنامه شنید که حالت‌ها
 * اجرا نشدند در حالی که کپشن جای هر نُه را با ثانیه نوشته بود — چون
 * حالت‌ها روی همان دستورِ لحن سوار بودند و دستور به این مدل‌ها نمی‌رسد.
 * این پرچم را فقط همان چهار جایی می‌زنند که دستور واقعاً دور انداخته
 * می‌شود؛ پس یک تعریف دارد، نه دو. */
var TTS_CUE_DROPPED_ = false;

function ttsCueDropMark_() {
  TTS_CUE_DROPPED_ = true;
  try { props_().setProperty(PK.TTS_CUE_DROP_AT, nowStr_()); } catch (e) {}
}

function ttsGuarded_(text, sectionStyle, voice, withCue) {
  TTS_LAST_PROMPTED_ = false;
  TTS_CUE_DROPPED_ = false;
  var b64 = ttsChunkTry_(text, sectionStyle, voice, withCue);
  if (withCue === false || CFG.TTS_CUE_VERIFY === false || !b64) return b64;
  /* ══ دستوری که نرفت، لو نمی‌رود (۸.۴۰) ══
     مدلی که فیلدِ دستور را نمی‌پذیرد تکه را **بی‌دستور** می‌سازد و همان‌جا
     مُهرِ «انداخته شد» می‌خورد. شنیدنِ شش ثانیهٔ آن تکه دنبالِ دستوری
     می‌گشت که در بسته نبود: یک فراخوانِ مدلِ شنونده برای هیچ، سرِ هر بخش —
     و از ۸.۴۰ سرِ هر حالت هم، چون حالت سبکِ تکه را عوض می‌کند. */
  if (TTS_CUE_DROPPED_) return b64;
  var byPrefix = TTS_LAST_PROMPTED_;

  runStage_('صدا: وارسیِ دستورِ لحن');
  var v = ttsCueLeaked_(b64, ttsCue_(sectionStyle, text), text);

  /* ══ نشنیدن، تأییدِ خاموش نیست — ولی فقط آن‌جا که خطر واقعی است (۸.۰۷) ══
     `ttsCueLeaked_` وقتی مدلِ شنونده در دسترس نباشد `failed` برمی‌گرداند و
     تا امروز همان یعنی «لو نرفته» ⇒ تکهٔ وارسی‌نشده منتشر می‌شد. این همان
     شکلِ ۷٫۶۸ است: «مدل نشنید» را تأیید خواندن.
     ولی جوابش برای دو قالب یکی نیست، و همین مرز هزینه را صفر می‌کند:
     • دستور در **فیلد** ⇒ ساختاراً خوانده نمی‌شود، پس نشنیدن بی‌خطر است و
       تکه می‌مانَد. بستنِ این‌جا یعنی روزی که مدلِ متن قطع است، **هر قسمت
       صاف** شود — هزینه‌ای بی هیچ خطرِ متناظر.
     • دستور در **متنِ خودِ درخواست** (پیشوند) ⇒ همین است که صاحبِ برنامه
       شنید. این‌جا دیگر ریسک نمی‌کنیم: بی‌دستور از نو، و مهرش می‌خورَد تا
       برچسب «روح» نشود. افت به سمتِ سکوت. */
  if (!v.leaked && v.failed && byPrefix) {
    logLine_('وارسیِ شنیداری انجام نشد و دستور از راهِ متن رفته بود؛ همین تکه ' +
             'بی‌دستور از نو ساخته شد — نشنیدن تأیید نیست.');
    ttsCueDropMark_();
    var safe = ttsChunkTry_(text, sectionStyle, voice, false);
    return safe || b64;
  }
  if (!v.leaked) return b64;

  logLine_('⚠️ گوینده دستورِ لحن را خواند؛ همین تکه بی‌دستور از نو ساخته شد. ' +
           'شنیده‌شده: «' + v.heard + '»');
  /* ══ مهرِ «دستور انداخته شد» این‌جا هم می‌خورَد (۸.۰۷) ══
     تا امروز فقط جایی مهر می‌خورد که مدل قالب را رد می‌کرد. ولی تکه‌ای که
     لو داده و **بی‌دستور از نو ساخته شده** هم دقیقاً همان است: لحنی به آن
     نرسیده. بی این مهر، `vbrSoulTag_` همان فایل را «روح» برچسب می‌زد —
     همان دروغی که ۷٫۷۹ و ۷٫۸۹ برای جلوگیری از آن نوشته شدند، از درِ سوم. */
  ttsCueDropMark_();
  try {
    logSelfFinding_(getHub_(), {
      priority: 'جدی', category: 'گفتارسازی', key: 'tts-cue-leak',
      title: 'گوینده دستورِ لحن را به‌جای متن خواند',
      detail: 'شنیده‌شده: «' + v.heard + '». تکه بی‌دستور دوباره ساخته شد و ' +
              'صدای منتشرشده سالم است.',
      instruction: 'اگر تکرار شد، CFG.TTS_CUE_MODE را روی «off» بگذارید: ' +
                   'هیچ دستوری فرستاده نمی‌شود، پس ساختاراً ممکن نیست خوانده شود. ' +
                   'بهایش لحنِ خنثی‌تر است.',
      owner: ROWNER_CODE
    });
  } catch (eF) {}

  var clean = ttsChunkTry_(text, sectionStyle, voice, false);
  return clean || b64;
}

/* ══════════════════════════════════════════════════════════════════════════
   گوش‌دادنِ دوباره به هر تکه (۸.۸۲) — خروجی سنجیده می‌شود، نه ورودی

   صاحبِ برنامه: «هر دو نمونه درست می‌خواندند … ولی در درس‌نامه‌های طولانی گاهی
   اشتباه هست … حتی یکی‌دوتایش به کلِ کارِ حرفه‌ای آسیب می‌زند». آزمونِ کورِ
   ۸.۷۹ همین را نشان داد: اعراب لازم است ولی کافی نیست، چون گفتارساز در هر
   ساخت کمی متفاوت می‌خوانَد (نمونه‌برداریِ تصادفی) و خطا در تکه‌های بلند
   **گاهی** پیدا می‌شود — نه همیشه، نه در یک واژهٔ ثابت. هیچ سنجه‌ای روی متن
   این را نمی‌بیند؛ تنها راه شنیدنِ خودِ صداست.

   پس هر تکهٔ ساخته‌شده (در ساختِ قسمت، نه نمونه‌ها) به مدلِ شنونده می‌رود،
   همراهِ متنی که باید گفته می‌شد، و مدل فقط **ناهمخوانیِ آشکار** را می‌گوید:
   واژه‌ای که چیزِ دیگری شنیده شد، جاافتاده یا افزوده. اگر بود:
     ۱. همان تکه یک بار دوباره ساخته می‌شود — اگر مدل برای واژه شکلِ
        نوشتاریِ روشن‌تری داد (همان حروف، با اعراب/نیم‌فاصله)، با آن شکل؛
     ۲. نسخهٔ دوم هم شنیده می‌شود و **کم‌خطاتر** می‌مانَد — نسخهٔ تازه
        فقط وقتی جای قبلی را می‌گیرد که واقعاً بهتر باشد؛
     ۳. اصلاحِ ساختاری (نیم‌فاصله، نه فقط اعراب) به تبِ «تلفظ» می‌رود، با
        همان سدِ `speakHardRows_` — تا بار بعد از اول درست خوانده شود.
   نشنیدن تأیید نیست، ولی دلیلِ دوباره‌ساختن هم نیست: شمرده و گزارش می‌شود.
   وقت از مهلتِ همان اجرا گرفته می‌شود؛ تکه‌ای که وقتِ شنیدن ندارد شنیده
   نمی‌شود و این هم شمرده می‌شود («بی‌وقت») — سکوت نیست.
   ══════════════════════════════════════════════════════════════════════════ */
var TTS_LB_DEADLINE_ = 0;

var TTS_LB_SCHEMA_ = {
  type: 'object',
  properties: {
    errs: { type: 'array', items: { type: 'object', properties: {
      word: { type: 'string' }, heard: { type: 'string' },
      kind: { type: 'string' }, fix: { type: 'string' },
      heardLat: { type: 'string' }, rightLat: { type: 'string' } },
      required: ['word', 'heard', 'kind'] } },
    /* ۱۳.۷: گوشِ موتور برای لحن — همان فراخوان، بی هزینهٔ تازه. فقط شمرده و گزارش می‌شود؛ هیچ تکه‌ای به خاطرش از نو
       ساخته نمی‌شود (درمانِ لحن تصمیمِ دیگری است و این‌جا فقط «شنیدن» کم بود). همه رشته — قاعدهٔ طرح‌واره. */
    pros: { type: 'object', properties: {
      q: { type: 'string' }, mark: { type: 'string' }, jump: { type: 'string' }, mood: { type: 'string' } } }
  },
  required: ['errs']
};

/**
 * پاسخِ گوشِ لحن ⇒ هر فیلد یک سطر و حداکثر ۱۰۰ نویسه (۲۱.۱). ۱۲ دسامبر مدل فکرِ خودش را درونِ رشتهٔ `q` نوشت
 * («… صبر کن، طولِ کلِ خروجی نباید زیاد شود! …») و همان چند هزار نویسه عیناً در `instagram.line` و ایمیلِ ده صبح
 * نشست. داوری فقط از واژهٔ اول می‌آید («صاف»، «بالا»، «نه»)؛ دنبالهٔ بلند چیزی به آن نمی‌افزاید.
 */
function ttsProsTrim_(p) {
  if (!p || typeof p !== 'object') return null;
  var out = {};
  ['q', 'mark', 'jump', 'mood'].forEach(function (k) {
    if (p[k] == null) return;
    var v = String(p[k]).split(/\n/)[0].trim();
    out[k] = v.length > 100 ? v.slice(0, 99) + '…' : v;
  });
  return out;
}

/**
 * پاسخِ شنونده ⇒ شیء، یا null (۲۱.۵). اگر JSON کامل نیست، `errs` — که پیش از `pros` می‌آید و کوتاه است — نجات
 * داده می‌شود: ۲۱.۱ دید مدل فکرش را درونِ رشته‌های `pros` می‌نویسد، و همان پرحرفی سقف را پر می‌کند و JSON را
 * وسطِ `pros` می‌بُرد. داوریِ تلفظ نباید فدای یادداشتِ لحن شود؛ `pros` در این حالت دور ریخته می‌شود.
 * و هرگز `errs`ِ نیمه‌کاره ساخته نمی‌شود: فقط آرایه‌ای که با `]` بسته شده پذیرفته است.
 */
function ttsListenParse_(t) {
  t = String(t || '');
  try { return JSON.parse(t); } catch (e0) {}
  var m = /"errs"\s*:\s*\[/.exec(t);
  if (!m) return null;
  var i = m.index + m[0].length - 1, depth = 0, inStr = false, esc = false;
  for (var k = i; k < t.length; k++) {
    var c = t.charAt(k);
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '[') depth++;
    else if (c === ']') { depth--; if (depth === 0) {
      try { return { errs: JSON.parse(t.slice(i, k + 1)), salvaged: true }; } catch (e1) { return null; }
    } }
  }
  return null;
}

/** شنیدنِ یک تکه در برابرِ متنش ⇒ {errs:[{word,heard,kind,fix}], failed}. */
function ttsListenCheck_(pcmB64, text, mood) {
  try {
    var raw = Utilities.base64Decode(pcmB64);
    var secs = raw.length / (2 * (CFG.SAMPLE_RATE || 24000));
    var wav = ttsWavOf_(pcmB64, Math.ceil(secs) + 1);
    raw = null;
    var j = geminiShort_([
      /* ══ گوشِ مستقل، نه مقایسه با اعرابِ خودمان (۹.۰۷) ══ تا ۹.۰۶ شنونده متنِ **اعراب‌دار** را می‌گرفت و
         می‌پرسید «صدا همین را خواند؟». اعرابِ غلط («دو ماهِ جُدا»، «بِیرونی») را گفتارساز وفادارانه می‌خوانَد و
         شنونده می‌گفت «درست» — سنجه‌ای که مرجعش خودِ خطاست. حالا متن **بی اعراب** است و پرسش این است که یک
         فارسی‌زبانِ تهرانی همین جمله را همین‌طور می‌گوید یا نه: واکه، کسرهٔ اضافه، جای تکیه، از معنای جمله. */
      { text: 'این صدا متنِ فارسیِ زیر را می‌خوانَد. متن عمداً **بی اعراب** است.\n' +
              'مثلِ یک فارسی‌زبانِ تهرانیِ تحصیل‌کرده گوش کن: هر واژه همان‌طور گفته شد که **در همین جمله و با همین ' +
              'معنا** باید گفته شود؟ واکه‌ها، کسرهٔ اضافه (جایی که نباید آمده یا جایی که باید نیامده)، و بخش‌بندیِ واژه.\n' +
              'فقط ناهمخوانی‌های **آشکار** را فهرست کن:\n' +
              '• «تلفظ»: واژه‌ای که نادرست گفته شد (مثلاً «بایستیم» که «با ایستیم» خوانده شود، «جُدا» به‌جای «جدا» با ' +
              'کسرهٔ اضافهٔ بی‌جا پیش از آن، یا مصوتی که معنا را عوض می‌کند)؛\n• «جاافتاده»: واژه‌ای که گفته نشد؛\n' +
              '• «اضافه»: واژه‌ای که در متن نیست.\n' +
              'لهجه، لحن، سرعت و مکث را **نگو**. اگر مطمئن نیستی، نگو. اگر همه درست بود، errs خالی.\n' +
              'word = خودِ واژه همان‌طور که در متن آمده؛ heard = آنچه شنیدی؛ kind = یکی از «تلفظ/جاافتاده/اضافه»؛ ' +
              'fix (اختیاری، فقط برای «تلفظ») = همان واژه با همان حروف، با اعراب و نیم‌فاصله‌ای که خطا را ناممکن کند.\n' +
              /* ══ خطِ فارسی واکهٔ کوتاه ندارد (۹.۱۶) ══ «مدرسه» در قسمتِ ۷۴ madrasa گفته شد و شنونده نگفت: اگر
                 هم شنیده بود، heard را «مدرسه» می‌نوشت — همان حروف — و «همان را شنیدم» دور ریخته می‌شد. خطایی که
                 در خطِ فارسی نوشتنی نیست، با خطِ فارسی گزارش‌شدنی هم نیست. */
              'برای «تلفظ» دو فیلدِ لاتین هم **الزامی** است، چون خطِ فارسی واکهٔ کوتاه را نمی‌نویسد («مدرسه» هم ' +
              'madrese است هم madrasa): heardLat = آنچه **از صدا** شنیدی با همهٔ واکه‌ها (مثلاً madrasa)، و rightLat = ' +
              'تلفظِ درستِ تهرانی در همین جمله (مثلاً madrese). واکه‌ها را از **صدا** بنویس، نه از املایی که می‌شناسی؛ ' +
              'به‌ویژه واژه‌های آشنا را — گوش آن‌ها را درست «می‌شنود» حتی وقتی غلط گفته شده‌اند.\n\n' +
              /* ۱۳.۷: وارسی‌های «شنیده شد»ِ ناظر (§۴٫۱۴، §۴٫۱۶) هر روز «نشد» می‌خوردند چون سشنِ ناظر گوش ندارد؛ این
                 شنونده دارد و همین حالا همین صدا را می‌شنود. پس همان‌جا، جدا از errs: */
              '\nجدا از errs، در pros (هر کدام یک واژه، و فقط اگر واقعاً شنیدی بعدش یک توضیحِ کوتاه):\n' +
              '• q: اگر متن «؟» دارد، آهنگِ پایانِ پرسش «بالا» رفت یا «صاف» ماند؟ اگر متن پرسش ندارد، خالی.\n' +
              '• mark: نشانه‌ای (گیومه، پرانتز، علامتِ سؤال، خط‌تیره…) **به‌صورتِ واژه** خوانده شد؟ «نه» یا «بله: …».\n' +
              '• jump: پرشِ ناگهانیِ زیروبم یا بلندی وسطِ جمله؟ «نه» یا «بله: …».\n' +
              (mood ? '• mood: حالتِ خواسته‌شده برای این تکه «' + String(mood).slice(0, 80) + '» بود — شنیده می‌شود؟ «بله» یا «نه: …».\n'
                    : '• mood: خالی.\n') +
              '\nمتن:\n' + stripTashkil_(pronPlain_(text)) },
      { inlineData: { mimeType: 'audio/wav', data: wav } }
    ], { min: 2048, think: 512, schema: TTS_LB_SCHEMA_ });
    wav = null;
    var t = String(extractText_(j) || '').trim();
    if (!t) return { errs: [], failed: true, why: String(j && j._why || 'پاسخ خالی') };
    var o = ttsListenParse_(t);
    if (!o) return { errs: [], failed: true, why: 'پاسخِ JSONِ ناتمام (' + t.length + ' نویسه) — errs هم نجات نیافت' };
    return { errs: ttsListenTrim_(o && o.errs, text), failed: false, pros: ttsProsTrim_(o && o.pros) };
  } catch (e) {
    return { errs: [], failed: true, why: String(e.message || e).slice(0, 100) };
  }
}

/** فقط ناهمخوانی‌ای که به متنِ همین تکه بند است — واژهٔ ساختگیِ مدل دور ریخته می‌شود. */
function ttsListenTrim_(errs, text) {
  var out = [], seen = {}, kinds = ['تلفظ', 'جاافتاده', 'اضافه'];
  var bone = speakLetters_(String(text || ''));
  for (var i = 0; errs && i < errs.length && out.length < 12; i++) {
    var e = errs[i] || {};
    var w = String(e.word || '').trim(), h = String(e.heard || '').trim();
    var k = String(e.kind || '').trim(), f = String(e.fix || '').trim();
    var hL = ttsLatKey_(e.heardLat), rL = ttsLatKey_(e.rightLat);
    var latDiff = !!(hL && rL && hL !== rL);          // ۹.۱۶: واکه‌ای که در خطِ فارسی پیدا نیست
    if (kinds.indexOf(k) === -1) continue;
    if (k !== 'اضافه') {
      var wl = speakLetters_(w);
      if (!wl || bone.indexOf(wl) === -1) continue;      // در متن نیست ⇒ ساختگی
      if (k === 'تلفظ' && hL && rL && !latDiff) continue; // آوانگاری می‌گوید همان است
      if (k === 'تلفظ' && !latDiff && (!h || h === w)) continue;  // «همان را شنیدم» خطا نیست
      /* هم‌آوا خطا نیست (۸.۹۱): شنونده صدا را «می‌نویسد» و برای «تَحدید» می‌نویسد «تهدید» — در فارسی هر دو
         یک صدایند. ۱۴ اکتبر از ۸ «خطای مانده» دستِ‌کم دو تا همین بود («نقض/نقص»، «تحدید/تهدید») و هر کدام یک
         بار ساختِ دوباره خرج کرده بود. حروفِ یکسان با اعرابِ دیگر (توجیه/تُوجیه) خطای واقعی است و می‌ماند. */
      if (k === 'تلفظ' && !latDiff && h && speakLetters_(h) !== wl && ttsSoundKey_(h) === ttsSoundKey_(w)) continue;
    } else if (!h) continue;
    if (f && speakLetters_(f) !== speakLetters_(w)) f = '';   // اصلاح باید همان حروف باشد
    var key = k + '|' + w;
    if (seen[key]) continue;
    seen[key] = 1;
    /* heard در خطِ فارسی برای «madrasa» همان «مدرسه» است؛ پس جایی که فرق فقط در واکه است، آوانگاری کنارش. */
    if (latDiff) h = (h && h !== w ? h + ' ' : '') + String(e.heardLat).trim().slice(0, 24) +
                     ' ≠ ' + String(e.rightLat).trim().slice(0, 24);
    out.push({ word: w.slice(0, 40), heard: h.slice(0, 60), kind: k, fix: f.slice(0, 60),
               lat: String(e.rightLat || '').trim().slice(0, 30), hl: String(e.heardLat || '').trim().slice(0, 30) });
  }
  return out;
}

/** آوانگاریِ لاتین ⇒ کلیدِ مقایسه: کوچک، بی فاصله/خط‌تیره/آپاستروف، و ā/â/á یکی با a. */
function ttsLatKey_(t) {
  return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '');
}

/** کلیدِ صدا: حروفی که در فارسی یک صدا دارند یکی می‌شوند — برای بازشناختنِ هم‌آواها، نه برای مقایسهٔ متن. */
function ttsSoundKey_(t) {
  return speakLetters_(t).replace(/[ح]/g, 'ه').replace(/[ثص]/g, 'س').replace(/[ذضظ]/g, 'ز')
    .replace(/[ط]/g, 'ت').replace(/[غ]/g, 'ق').replace(/[عءأإآئ]/g, 'ا').replace(/[ة]/g, 'ه')
    .replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک');
}

/**
 * جای یک واژه — یا چند واژهٔ پشتِ هم — در متن، با **حروفش** ⇒ [{a, b}]. شنونده متنِ بی‌اعراب دیده (۹.۰۷)، پس `word` در متنِ
 * اعراب‌دار عیناً نیست؛ و جست‌وجوی زیررشته («ماه» درونِ «ماهِ») همان واژهٔ غلط را دست‌نخورده می‌گذاشت. چند واژه فقط با
 * فاصلهٔ خالی میانشان: نشانهٔ جمله نباید با اصلاح از دست برود. تا ۲۳.۹ واژهٔ دوتکه («درس‌نامه است») هرگز پیدا نمی‌شد.
 */
function ttsWordAt_(s, word) {
  var wl = speakLetters_(word), out = [], tk = [], m, re = /[^\s،؛:.!؟?«»()\-—…]+/g;
  if (!wl) return out;
  while ((m = re.exec(s))) tk.push({ a: m.index, b: m.index + m[0].length, l: speakLetters_(m[0]) });
  for (var i = 0; i < tk.length; i++) {
    for (var j = i, l = ''; j < tk.length && l.length < wl.length; j++) {
      if (j > i && !/^\s+$/.test(s.slice(tk[j - 1].b, tk[j].a))) break;
      l += tk[j].l;
      if (l === wl) { out.push({ a: tk[i].a, b: tk[j].b }); i = j; break; }
    }
  }
  return out;
}

/**
 * متنِ تکه با شکلِ روشن‌ترِ واژه‌های بدخوانده — فقط جایی که حروف یکی است. `e.put` می‌گوید چند جا واقعاً نشست: «در شنیدنِ دوم
 * درست بود» فقط دربارهٔ شکلی چیزی می‌گوید که گفته شده باشد (۲۴.۰).
 */
function ttsListenApplyFix_(text, errs) {
  var s = String(text || '');
  for (var i = 0; i < errs.length; i++) {
    var e = errs[i];
    if (e.kind !== 'تلفظ' || !e.fix) continue;    // fix برابرِ word یعنی «بی‌اعراب بخوان» — اصلاحِ واقعی است
    var at = ttsWordAt_(s, e.word), lat = ttsLatKey_(e.lat);
    e.put = at.length;
    for (var j = at.length - 1; j >= 0; j--) {
      var was = s.slice(at[j].a, at[j].b), now = String(e.fix);
      /* کسرهٔ اضافهٔ جمله: شنونده تلفظِ درست را با آن گفته («tabyīn-e»، پس از «ه» «nāme-ye») ولی در اصلاحش ننوشته ⇒
         می‌مانَد. «e»ِ تنها پس از «ه» خودِ واژه است، نه اضافه. */
      var ez = /ه$/.test(speakLetters_(was)) ? /ye$/ : /e$/;
      if (/[\u0650\u0654]$/.test(was) && !/[\u064B-\u0650\u0654]$/.test(now) && ez.test(lat)) {
        now = now.replace(/\u0652$/, '') + was.charAt(was.length - 1);
      }
      s = s.slice(0, at[j].a) + now + s.slice(at[j].b);
    }
  }
  return s;
}

/** تنها فرقِ شنیده و درست، کسرهٔ اضافهٔ پایانی است؟ آن مالِ جمله است؛ ردیفِ تب گناهی ندارد و چیزی هم نمی‌آموزد. */
function ttsEzafeOnly_(e) {
  var a = ttsLatKey_(e && e.hl), b = ttsLatKey_(e && e.lat), t = /(?:ye|e|i|y)$/;
  if (!a || !b || a === b) return false;
  return a.replace(t, '') === b.replace(t, '') || a + 'ye' === b || b + 'ye' === a;       // «xāne» / «xāne-ye»
}

/** روی این واژه چه گفته شد (`e.was`) و کدام ردیفِ خودکار آن را ساخت (`e.row`) ⇒ املای خودِ جمله، یا ''. */
function ttsRowOn_(text, e, raw) {
  var at = ttsWordAt_(text, e.word)[0], u = null;
  e.was = at ? pronCore_(String(text).slice(at.a, at.b)) : '';
  try { u = pronUsed_(text, e.word, raw); } catch (eU) { u = null; }
  e.row = u ? u.c : null;
  return u ? u.plain : '';
}

/**
 * اصلاحِ هر واژه پیش از ساختِ دوباره (۲۴.۰). شکلی که شنونده داد اول است. ولی اگر ردیفِ **خودکارِ** تب روی همین واژه نشسته و
 * شنونده شکلی نداد — یا همان را گفت که همین حالا بد شنیده شد — واژه بی آن شکل، با املای خودِ جمله، گفته می‌شود: ساختِ
 * دوباره با همان متن فقط یک تاسِ دیگر است.
 */
function ttsFixPlan_(text, errs, raw) {
  for (var i = 0; i < errs.length; i++) {
    if (errs[i].kind !== 'تلفظ') continue;
    var plain = ttsRowOn_(text, errs[i], raw);
    if (plain && (!errs[i].fix || pronCore_(errs[i].fix) === errs[i].was)) errs[i].fix = plain;
  }
  return errs;
}

/**
 * کدام واژه‌ها در این شنیدن دیگر خطا نیستند — با حروف، نه با نوشته: شنونده همان واژه را یک بار «راه» می‌نویسد و یک بار «راهِ»،
 * و یک بار «درس‌نامه» و یک بار «درس‌نامه است».
 */
function ttsHealedOf_(errs, after) {
  var bad = {}, key = function (w) {
    return String(w || '').split(/\s+/).concat([w]).map(speakLetters_).filter(function (x) { return !!x; });
  };
  (after || []).forEach(function (e) { key(e.word).forEach(function (k) { bad[k] = 1; }); });
  return errs.filter(function (e) {
    return e.kind === 'تلفظ' && e.fix && e.put > 0 && !key(e.word).some(function (k) { return bad[k] === 1; });
  });
}

/**
 * از واژه‌هایی که با شکلِ تازه درست شنیده شدند (`ttsHealedOf_`: فقط شکلی که واقعاً گفته شد): ردیفِ خودکاری که شکلش بد
 * شنیده شده بود کنار می‌رود — مگر همان شکل این بار درست شنیده شده باشد — و شکلِ تازه، اگر چیزی جز اعراب دارد، به تب
 * می‌رود. کسرهٔ اضافه هرگز: آن مالِ جمله است.
 */
function ttsHealed_(errs, label, acc) {
  var rows = [];
  for (var i = 0; i < errs.length; i++) {
    var e = errs[i], fx = String(e.fix || '');
    if (ttsEzafeOnly_(e)) continue;
    if (e.row && pronCore_(fx) !== e.was &&
        pronRetire_(e.row, '«' + e.word + '» با این شکل «' + String(e.heard || '').slice(0, 40) + '» شنیده شد و با «' + fx + '» درست')) {
      acc.gone.push(e.word);
    }
    /* اصلاحی که فقط کسرهٔ پایانی را برمی‌دارد یا می‌گذارد، یا اعرابی ندارد، به تب نمی‌رود — آن تب همه‌جا اعمال می‌شود (۹.۰۷). */
    if (/[\u064B-\u0652]/.test(fx.replace(/[\u0650\u0652]$/, ''))) rows.push(e.word + ' => ' + fx);
  }
  if (rows.length) acc.learned += speakLearn_(speakHardRows_(rows.join('\n'), 5), label);
  return acc;
}

/* ══ تکهٔ خطادارِ آخرِ یک اجرا به اجرای بعد می‌رود (۲۴.۰) ══
   تکه تا ۱۱۰ ثانیه مانده به پایانِ اجرا شروع می‌شود و ساختِ دوباره ۱۲۰ ثانیه می‌خواهد؛ پس خطای تکهٔ آخرِ هر اجرا هرگز درمان
   نمی‌شد و همان نسخهٔ غلط پخش می‌شد: ۱۸ از ۲۰ واژهٔ ماندهٔ ۵ تا ۲۶ دسامبر، ۴۷ تکه از ۲۶۲. حالا آن تکه نگه داشته نمی‌شود و اجرای
   بعد با **کلِ** وقتش از همان آغاز می‌کند. اجازه را `synthesizeStep_` می‌دهد و فقط برای تکه‌ای که اولین تکهٔ اجرا نیست —
   پس هر اجرا دست‌کم یک تکه جلو می‌رود و هیچ تکه‌ای دو بار پیاپی به تعویق نمی‌افتد. */
var TTS_DEFER_OK_ = false, TTS_DEFERRED_ = false;
function ttsDefer_(bad, ev) {
  if (!bad || !TTS_DEFER_OK_ ||
      new Date().getTime() <= TTS_LB_DEADLINE_ - (Number(CFG.TTS_LISTEN_RETRY_MS) || 60000)) return false;
  TTS_DEFERRED_ = true;
  ev = ev || {};
  ttsListenNote_({ what: 'deferred', learned: ev.learned, gone: ev.gone });
  return true;
}

/** شمارش و شاهد — `_STATUS.json` → `ttsListen`. */
function ttsListenNote_(ev) {
  try {
    var day = Utilities.formatDate(new Date(), CFG.TIMEZONE || 'Asia/Dubai', 'yyyy-MM-dd');
    var st = {};
    try { st = JSON.parse(props_().getProperty(PK.TTS_LISTEN) || '{}') || {}; } catch (e0) { st = {}; }
    if (st.day !== day) st = { day: day, prev: st.day ? { day: st.day, chunks: st.chunks, clean: st.clean,
                                                          fixed: st.fixed, residual: st.residual, failed: st.failed,
                                                          skipped: st.skipped, deferred: st.deferred || 0 } : (st.prev || null),
                               chunks: 0, clean: 0, fixed: 0, residual: 0, failed: 0, skipped: 0, deferred: 0, learned: 0,
                               words: (st.words || []), gone: (st.gone || []) };
    st[ev.what] = (Number(st[ev.what]) || 0) + 1;
    /* تکهٔ به‌تعویق‌افتاده در اجرای بعد دوباره شنیده و همان‌جا شمرده می‌شود؛ این‌جا فقط «چند بار» (۲۴.۰). */
    if (ev.what !== 'skipped' && ev.what !== 'deferred') st.chunks = (Number(st.chunks) || 0) + 1;
    if (ev.learned) st.learned = (Number(st.learned) || 0) + ev.learned;
    if (ev.syl) st.syl = (Number(st.syl) || 0) + ev.syl;
    if (ev.gone && ev.gone.length) {
      st.gone = ev.gone.map(function (w) { return { w: w, at: nowStr_() }; }).concat(st.gone || []).slice(0, 10);
    }
    pronMap_();                                                  // پس از آموختن/کنارگذاشتن، شمارِ تازه — نه شمارِ پیش از آن
    if (PRON_STAT_) st.pron = { man: PRON_STAT_.man, auto: PRON_STAT_.auto, off: PRON_STAT_.off };
    if (ev.errs && ev.errs.length) {
      for (var i = 0; i < ev.errs.length; i++) {
        var we = { w: ev.errs[i].word, h: ev.errs[i].heard, k: ev.errs[i].kind, r: ev.what, at: nowStr_() };
        if (ev.what === 'residual' && ev.why) we.y = ev.why;          // چرا مانْد — کنارِ خودِ واژه، نه فقط آخرین علت
        st.words.unshift(we);
      }
      st.words = st.words.slice(0, 30);
    }
    if (ev.why) st.lastWhy = ev.why;
    st.at = nowStr_();
    props_().setProperty(PK.TTS_LISTEN, JSON.stringify(st));
    /* خطای باقی‌مانده دیده می‌شود، نه فقط شمرده: روزی یک یافته، کلیدش ثابت تا
       تکرار تکرار دیده شود (نه ردیفِ تازه هر شب). */
    if (ev.what === 'residual' && Number(st.residual) === 1) {
      try {
        logSelfFinding_(getHub_(), {
          priority: 'متوسط', category: 'تلفظ', key: 'tts-listen-residual',
          title: 'گفتارساز واژه‌ای را حتی پس از ساختِ دوباره نادرست خواند',
          detail: (ev.errs || []).map(function (x) { return '«' + x.word + '» ← شنیده: «' + x.heard + '» (' + x.kind + ')'; })
                    .join('، ').slice(0, 400) + (ev.why ? ' · ' + ev.why : ''),
          instruction: 'اگر همان واژه تکرار شد، شکلِ درستش را (همان حروف، با نیم‌فاصله) در تبِ «تلفظ» بنویسید.',
          owner: ROWNER_ENGINE
        });
      } catch (eF) {}
    }
    return st;
  } catch (e) { return null; }
}

/**
 * گوشِ لحن (۱۳.۷) — شمارِ روز و چند نمونه، در `_STATUS.json` → `ttsListen.pros`. «پرسشِ صاف» فقط از تکه‌ای شمرده می‌شود
 * که متنش واقعاً «؟» دارد: مدلی که برای جملهٔ خبری «صاف» بگوید، چیزی نگفته است.
 */
function ttsProsNote_(p, text, mood) {
  if (!p || typeof p !== 'object') return null;
  var day = Utilities.formatDate(new Date(), CFG.TIMEZONE || 'Asia/Dubai', 'yyyy-MM-dd');
  var st = {};
  try { st = JSON.parse(props_().getProperty(PK.TTS_PROS) || '{}') || {}; } catch (e0) { st = {}; }
  if (st.day !== day) st = { day: day, prev: st.day ? { day: st.day, n: st.n, qAsk: st.qAsk, qFlat: st.qFlat, mark: st.mark,
                                                       jump: st.jump, moodN: st.moodN, moodNo: st.moodNo } : (st.prev || null),
                             n: 0, qAsk: 0, qFlat: 0, mark: 0, jump: 0, moodN: 0, moodNo: 0, ex: [] };
  var yes = function (v) { return /^\s*(بله|آری|yes)/i.test(String(v || '')); };
  var t = String(text || ''), ex = null;
  st.n++;
  if (/[؟?]/.test(t)) {
    st.qAsk++;
    if (/صاف|flat/i.test(String(p.q || ''))) { st.qFlat++; ex = 'پرسشِ صاف'; }
  }
  if (yes(p.mark)) { st.mark++; ex = 'نشانه خوانده شد: ' + String(p.mark).replace(/^\s*بله\s*:?\s*/, ''); }
  if (yes(p.jump)) { st.jump++; ex = 'پرش: ' + String(p.jump).replace(/^\s*بله\s*:?\s*/, ''); }
  if (mood && String(p.mood || '').trim()) {
    st.moodN++;
    if (/^\s*نه/.test(String(p.mood))) { st.moodNo++; ex = ex || ('حالتِ «' + String(mood).slice(0, 30) + '» شنیده نشد'); }
  }
  if (ex) {
    st.ex = [{ at: nowStr_(), w: ex.slice(0, 80), t: stripTashkil_(t).replace(/\s+/g, ' ').slice(0, 70) }].concat(st.ex || []).slice(0, 6);
  }
  st.at = nowStr_();
  try { props_().setProperty(PK.TTS_PROS, JSON.stringify(st)); } catch (e1) {}
  return st;
}

/** خطِ گوشِ لحن — همان چیزی که ناظر برای «شنیده شد» می‌آورد. */
function ttsProsLine_(st) {
  if (!st || !st.n) return 'گوشِ موتور برای لحن: امروز هنوز تکه‌ای شنیده نشده.';
  var fa = function (x) { try { return faDigitsOut_(String(x)); } catch (e) { return String(x); } };
  return 'گوشِ موتور برای لحن (' + st.day + '): ' + fa(st.n) + ' تکه شنیده شد — ' +
    (st.qAsk ? fa(st.qAsk - st.qFlat) + ' از ' + fa(st.qAsk) + ' پرسش با آهنگِ بالارونده' : 'پرسشی نبود') +
    '، نشانهٔ خوانده‌شده ' + fa(st.mark) + '، پرشِ ناگهانی ' + fa(st.jump) +
    (st.moodN ? '، حالتِ خواسته‌شده ' + fa(st.moodN - st.moodNo) + ' از ' + fa(st.moodN) + ' شنیده شد' : '') +
    ((st.ex || []).length ? ' · نمونه: ' + st.ex.slice(0, 2).map(function (x) { return x.w + ' («' + x.t + '»)'; }).join(' · ') : '') + '.';
}

/** خطِ شنیدنِ تلفظ (۲۴.۰): چند تکه، چه درمان شد، چه با کدام علت ماند، و حالِ تبِ «تلفظ» — تا شمردنِ رکورد کارِ خواننده نباشد. */
function ttsListenLine_(st) {
  if (!st || !(Number(st.chunks) > 0)) return 'شنیدنِ تکه‌های گفتار: هنوز تکه‌ای شنیده نشده.';
  var fa = function (x) { try { return faDigitsOut_(String(Number(x) || 0)); } catch (e) { return String(Number(x) || 0); } };
  var bad = (st.words || []).filter(function (w) { return w.r === 'residual' && String(w.at || '').slice(0, 10) === st.day; });
  var P = st.pron || null;
  return 'شنیدنِ تکه‌های گفتار (' + st.day + '): ' + fa(st.chunks) + ' تکه — ' + fa(st.clean) + ' از اول درست، ' +
    fa(st.fixed) + ' پس از ساختِ دوباره درست، ' + fa(st.residual) + ' با واژهٔ بدخوانده پخش شد' +
    (bad.length ? ' (' + bad.slice(0, 4).map(function (w) {
      return '«' + w.w + '» ← ' + w.h + (w.y ? ' — ' + w.y : ''); }).join('؛ ') + ')' : '') +
    (st.failed ? '، ' + fa(st.failed) + ' شنیده نشد' : '') + (st.skipped ? '، ' + fa(st.skipped) + ' بی‌وقت' : '') +
    (st.deferred ? '؛ ' + fa(st.deferred) + ' تکهٔ خطادار به اجرای بعد رفت تا وقتِ ساختِ دوباره باشد' : '') +
    (P ? '. تبِ «تلفظ»: ' + fa(P.man) + ' ردیفِ شما و ' + fa(P.auto) + ' ردیفِ خودکار در کار، ' + fa(P.off) + ' خودکار نادیده' : '') +
    ((st.gone || []).length ? '؛ کنار رفته: ' + st.gone.slice(0, 4).map(function (g) { return '«' + g.w + '»'; }).join('، ') : '') + '.';
}

/** برای `_STATUS.json` — فقط Properties. */
function ttsListenStatus_() {
  var st = null;
  try { st = JSON.parse(props_().getProperty(PK.TTS_LISTEN) || 'null'); } catch (e) { st = null; }
  try { if (st) st.line = ttsListenLine_(st); } catch (eL) {}
  try {
    var pr = JSON.parse(props_().getProperty(PK.TTS_PROS) || 'null');
    if (pr) { st = st || {}; st.pros = pr; st.prosLine = ttsProsLine_(pr); }
  } catch (eP) {}
  return st;
}

/** تکهٔ ساخته‌شده ⇒ شنیدن ⇒ در صورتِ خطا یک بار دوباره ⇒ کم‌خطاتر. */
function ttsListenGuard_(b64, text, sectionStyle, voice, raw) {
  if (!b64 || CFG.TTS_LISTEN_ON === false || !TTS_LB_DEADLINE_) return b64;
  var now = new Date().getTime();
  if (now > TTS_LB_DEADLINE_ - (Number(CFG.TTS_LISTEN_MIN_MS) || 5000)) {
    ttsListenNote_({ what: 'skipped' });
    return b64;
  }
  runStage_('صدا: شنیدنِ دوبارهٔ تکه');
  var v1 = ttsListenCheck_(b64, text, sectionStyle);
  if (v1.failed) { ttsListenNote_({ what: 'failed', why: v1.why }); return b64; }
  if (ttsDefer_(v1.errs.length)) return b64;                    // ۲۴.۰: با وقتِ کامل، در اجرای بعد
  try { ttsProsNote_(v1.pros, text, sectionStyle); } catch (ePr) {}
  if (!v1.errs.length) { ttsListenNote_({ what: 'clean' }); return b64; }

  if (new Date().getTime() > TTS_LB_DEADLINE_ - (Number(CFG.TTS_LISTEN_RETRY_MS) || 60000)) {
    ttsListenNote_({ what: 'residual', errs: v1.errs, why: 'وقتِ ساختِ دوباره نماند' });
    return b64;
  }
  /* دوباره بی‌دستور: دستورِ لحن یک متغیرِ دیگر است و این‌جا فقط درستیِ خواندن
     مهم است؛ مهرش می‌خورَد تا حالت از راهِ صدا/نشانه بنشیند، نه «دستور». */
  runStage_('صدا: ساختِ دوبارهٔ تکهٔ خطادار');
  var t2 = ttsListenApplyFix_(text, ttsFixPlan_(text, v1.errs, raw)), b2 = null;
  try { ttsCueDropMark_(); b2 = ttsChunkTry_(t2, sectionStyle, voice, false); } catch (eT) { b2 = null; }
  if (!b2) { ttsListenNote_({ what: 'residual', errs: v1.errs, why: 'ساختِ دوباره نشد' }); return b64; }
  var v2 = ttsListenCheck_(b2, text);
  /* آموختن و کنارگذاشتن: فقط از واژه‌ای که در شنیدنِ دوم دیگر خطا نیست (`ttsHealed_`). */
  var acc = { learned: 0, gone: [] };
  try {
    if (!v2.failed) {
      ttsHealed_(ttsHealedOf_(v1.errs, v2.errs), 'شنیدنِ دوباره', acc);
    }
  } catch (eL) { logLine_('آموختن از شنیدنِ دوباره ناموفق: ' + eL.message); }
  var better2 = !v2.failed && v2.errs.length < v1.errs.length;
  var bestB = better2 ? b2 : b64, bestE = better2 ? v2.errs : v1.errs;
  /* ══ پلهٔ سوم: بخش‌بندی، وقتی اعراب کافی نبود (۹.۲۳) ══
     «پُرطُمطُراق» درست اعراب داشت و باز «پورتومترق» گفته شد؛ اصلاحِ شنونده هم اعراب بود، پس نسخهٔ دوم همان شد و
     واژه «مانده» ثبت شد و هیچ کارِ دیگری نشد — ۱۵ اکتبر ۷ تکه از ۳۸. اعرابِ درست را گفتارساز گاهی نمی‌خوانَد؛
     ابزاری که کار کرده بود نیم‌فاصله بود («بِ‌ایستیم»). حالا هر واژه‌ای که پس از دو ساخت هنوز غلط است، با **همان
     حروف**، اعرابِ کامل با سکون و نیم‌فاصله میانِ هجاها ساخته می‌شود (هجاها از آوانگاریِ خودِ شنونده)، تکه دوباره
     ساخته و شنیده می‌شود، کم‌خطاترین می‌مانَد، و شکلی که واقعاً درست خوانده شد به تبِ «تلفظ» می‌رود — تا آن واژه
     از این پس همه‌جا از اول درست خوانده شود. فهرستی از واژه‌ها نیست؛ هر واژه‌ای که گوش غلط شنید، همین راه را می‌رود. */
  var syl = 0;
  var still3 = bestE.filter(function (e) { return e.kind === 'تلفظ'; });
  if (CFG.TTS_LISTEN_SYL !== false && ttsDefer_(still3.length, acc)) return b64;      // ۲۴.۰: پلهٔ سوم هم وقت می‌خواهد
  var why3 = '';
  if (still3.length && CFG.TTS_LISTEN_SYL !== false &&
      new Date().getTime() < TTS_LB_DEADLINE_ - (Number(CFG.TTS_LISTEN_RETRY_MS) || 60000)) {
    runStage_('صدا: بخش‌بندیِ واژهٔ بدخوانده');
    var forms = {};
    try { forms = ttsSyllableForms_(still3); } catch (eF) { forms = {}; }
    /* روی متنی که بهترین نسخه از آن ساخته شد: وگرنه واژه‌ای که در پلهٔ دوم درست شده بود با شکلِ قدیمش برمی‌گشت. */
    var errs3 = [], base = better2 ? t2 : text;
    still3.forEach(function (e) {
      if (!forms[e.word]) return;
      var x = { word: e.word, kind: 'تلفظ', fix: forms[e.word], heard: e.heard, lat: e.lat, hl: e.hl };
      ttsRowOn_(base, x, raw);
      /* شکلی که در شنیدنِ **اول** بد شنیده شد، گرچه ساختِ دوم نداشتش: ردیف با همان سنجیده می‌شود، نه با املای خودِ جمله. */
      v1.errs.forEach(function (o) { if (o.row && speakLetters_(o.word) === speakLetters_(e.word)) x.was = o.was; });
      errs3.push(x);
    });
    if (errs3.length) {
      var t3 = ttsListenApplyFix_(base, errs3), b3 = null;
      try { ttsCueDropMark_(); b3 = ttsChunkTry_(t3, sectionStyle, voice, false); } catch (eT3) { b3 = null; }
      var v3 = b3 ? ttsListenCheck_(b3, text) : { failed: true, errs: [] };
      if (!v3.failed && v3.errs.length < bestE.length) {
        var well = ttsHealedOf_(errs3, v3.errs);
        syl = well.length;
        try { ttsHealed_(well, 'بخش‌بندی پس از شنیدن', acc); } catch (eL3) { logLine_('آموختن از بخش‌بندی ناموفق: ' + eL3.message); }
        bestB = b3; bestE = v3.errs;
      }
    }
  } else if (still3.length) why3 = 'وقتِ بخش‌بندی نماند';
  if (bestB !== b64) {
    ttsListenNote_({ what: bestE.length ? 'residual' : 'fixed', errs: bestE.length ? bestE : v1.errs, learned: acc.learned, syl: syl,
                     gone: acc.gone, why: bestE.length ? (why3 || 'تا ساختِ آخر درست نشد') : '' });
    return bestB;
  }
  ttsListenNote_({ what: 'residual', errs: v1.errs, learned: acc.learned, syl: syl, gone: acc.gone,
                   why: v2.failed ? 'شنیدنِ دوم نشد' : (why3 || 'نسخهٔ دوم و سوم بهتر نبودند') });
  return b64;
}

var TTS_SYL_SCHEMA_ = { type: 'object', properties: { forms: { type: 'array', items: { type: 'object', properties: {
  word: { type: 'string' }, form: { type: 'string' } }, required: ['word', 'form'] } } }, required: ['forms'] };

/**
 * واژه‌هایی که گفتارساز با اعرابِ درست هم غلط خواند ⇒ شکلِ بخش‌بندی‌شده: **همان حروف**، اعرابِ کامل (سکونِ هجای
 * بسته هم)، و نیم‌فاصله میانِ هجاها — از روی آوانگاریِ درستی که خودِ شنونده داد (`lat`). سدِ هویتِ حروف: شکلی که
 * حرفش فرق کند یا نیم‌فاصله و سکون نیاورد، دور ریخته می‌شود. ⇒ { word: form }
 */
function ttsSyllableForms_(errs) {
  var L = ['این واژه‌های فارسی را گفتارساز **با اعرابِ درست هم** غلط خواند. برای هر کدام شکلی بنویس که خواندنِ غلط',
           'را ناممکن کند — با این قاعده‌ها:',
           '• **حروف دقیقاً همان**: نه حرفی اضافه، نه کم، نه عوض. «ی» و «ک» فارسی.',
           '• اعرابِ کامل: فتحه/کسره/ضمه روی هر حرفِ دارای واکه، و **سکون** روی هر حرفِ بی‌واکه.',
           '• میانِ هجاها نیم‌فاصله (U+200C) بگذار، تا گوینده هجا را از هجا جدا بخوانَد.',
           '• هجاها را از تلفظِ درستِ داده‌شده (لاتین) بگیر، نه از حدس.',
           'نمونه‌ها: بایستیم (be-istim) ⇒ بِ‌ایسْ‌تیم · طمطراق (tom-to-rāq) ⇒ طُمْ‌طُ‌راق · مدرسه (mad-re-se) ⇒ مَدْ‌رِ‌سِه',
           ''];
  for (var i = 0; i < errs.length && i < 12; i++) {
    L.push((i + 1) + ') ' + errs[i].word + (errs[i].lat ? ' — تلفظِ درست: ' + errs[i].lat : '') +
           (errs[i].heard ? ' — غلط خوانده شد: ' + errs[i].heard : ''));
  }
  var r = geminiText_(L.join('\n'), TTS_SYL_SCHEMA_, 4096);
  var out = {}, want = {};
  for (var w = 0; w < errs.length; w++) want[speakLetters_(errs[w].word)] = errs[w].word;
  ((r && r.forms) || []).forEach(function (x) {
    var F = pronParse_(pronNorm_((x && x.form) || '')), word = want[speakLetters_(F.L.join(''))];
    if (!word || out[word]) return;                         // حروفِ دیگر ⇒ کنار
    /* فاصله‌ای که مدل میانِ هجاها گذاشته نیم‌فاصله می‌شود؛ فاصلهٔ خودِ واژه («درس‌نامه است») همان فاصله می‌مانَد (۲۴.۰). */
    var A = pronParse_(word);
    for (var g = 1; g < F.L.length; g++) F.G[g] = /\s/.test(A.G[g] || '') ? ' ' : (F.G[g] ? '\u200c' : '');
    var fm = pronForm_(F);
    if (fm.indexOf('\u200c') === -1 && !/\u0652/.test(fm)) return;   // نه هجا جدا شد، نه سکون ⇒ همان شکلِ پیشین
    out[word] = fm;
  });
  return out;
}

/** آیا این خطا دربارهٔ خودِ فیلدِ دستور است، یا چیزِ دیگری در همان بسته؟ */
function ttsCueRejected_(msg) {
  var m = String(msg || '');
  if (m.indexOf('systemInstruction') !== -1 ||
      m.indexOf('system_instruction') !== -1 ||
      m.indexOf('instructions') !== -1) return true;
  /* ══ گوگل این را با واژه‌های خودش می‌گوید، و هیچ‌کدام از سه الگوی بالا
     در آن نیست (۶٫۹۸) ══

     پیامِ واقعیِ سرور، هر شب، در هر قسمت:

         «Developer instruction is not enabled for this model»

     نه `systemInstruction`، نه `system_instruction`، نه `instructions`.
     پس `ttsCueRejected_` می‌گفت «این خطا دربارهٔ قالبِ دستور نبود»، حکمِ
     مدل در PK.TTS_CUE_OFF ذخیره نمی‌شد، و همان مسیرِ «یک بار یاد بگیر، نه
     سیزده بار» که ۵٫۸۴ ساخته بود دوباره سیزده‌باره شد: قسمتِ ۳۳ هفت
     فراخوانِ دورانداختنی داد، سرِ هر بخش یکی.

     و بدتر از هدررفتِ فراخوان، این است که کلِ کارِ ۵٫۵۹ — بردنِ دستور به
     `systemInstruction` تا مدل مجبور به حدس نباشد — عملاً هرگز اجرا نشده:
     این مدل آن قالب را نمی‌پذیرد، پس هر تکه بی‌لحن ساخته می‌شود. هفته‌ها.
     تنها ردش یک سطر در سیاههٔ چرخشیِ ۲۵ ردیفی بود که نیم‌ساعته پاک می‌شود.

     الگو عمداً تنگ است — «دستورِ توسعه‌دهنده/سامانه» و نه هر جمله‌ای که
     واژهٔ instruction در آن باشد — چون نامِ صدای نامعتبر هم ۴۰۰ می‌دهد و
     خاموش‌کردنِ لحن به‌خاطرِ آن، همان اشتباهی است که `run_voices_test.js` ۶
     جلویش را می‌گیرد. */
  return /(developer|system)[ _-]?instruction/i.test(m);
}

/**
 * حکمِ «این مدل دستورِ لحن را نمی‌پذیرد» — یک یافته، نه فقط یک سطرِ سیاهه.
 *
 * قابلیتی که خودش را بی‌صدا خاموش کند، همان است که بانکِ موسیقی را هفته‌ها
 * خالی نگه داشت. خاموشی درست است (سقوط به سمتِ امن)، ولی باید دیده شود —
 * و سطرِ سیاهه دیده نمی‌شود. `ttsCueStatus_` هر روز در ایمیلِ سلامت می‌گوید
 * که خاموش است، و این یافته یک‌بار می‌گوید که چه باید بررسی شود.
 */
function ttsCueOffFinding_(model, why) {
  try {
    logSelfFinding_(null, {
      priority: 'جدی', category: 'کد', key: 'tts-cue-unsupported',
      title: 'مدلِ گفتارساز دستورِ لحن را نمی‌پذیرد؛ لحن خاموش شد',
      detail: 'مدل «' + model + '» به هر دو قالب (systemInstruction و ' +
              'interactions.instructions) پاسخِ ۴۰۰ داد: ' +
              String(why || '').replace(/\s+/g, ' ').slice(0, 180) +
              ' — از این پس تکه‌ها بی‌لحن ساخته می‌شوند.',
      instruction: 'خاموشیْ سقوطِ امن است (بی‌لحن، نه بی‌مرز) و نباید به ' +
                   'چسباندنِ دستور به متن برگردد — آن باگِ خواندنِ دستور با ' +
                   'صدای بلند است. از ۷٫۰۲ هر دو قالب (`generateContent` و ' +
                   '`interactions`) پیش از این حکم خودکار امتحان شده‌اند، پس ' +
                   'راهِ بازمانده یکی است: مدلِ گفتارسازِ دیگری که ' +
                   'systemInstruction/instructions را بپذیرد. تا وقتی چنین ' +
                   'مدلی نیامده، این ردیف را SKIPPED کن تا هر روز تکرار نشود.',
      owner: 'کد'
    });
  } catch (e) {}
}

/**
 * وضعیتِ دستورِ لحن — روشن یا خاموش، و برای کدام مدل.
 *
 * یافته یک‌بار می‌آید و می‌تواند بسته شود؛ این خط هر روز می‌آید. تفاوتش
 * همان تفاوتی است که ۵٫۴۸ دربارهٔ بدهیِ پرامپت آموخت: هشداری که یک بار
 * بگوید و ساکت شود، همان است که ۵٫۴۶ را با پرامپتِ کهنه فرستاد.
 */
function ttsCueStatus_() {
  var out = { on: true, model: '', since: '', ok: true, line: '' };
  /* ══ `ok` یعنی «با این ساخت دستوری می‌رود»، و باید ورودی داشته باشد ══
     پس از ۷٫۸۹ دستور از سه راه می‌تواند برود، پس ردشدنِ فیلد دیگر `ok` را
     نمی‌خوابانَد. اگر همین‌جا هم `true` بماند، `ok` **هیچ‌وقت** نادرست
     نمی‌شود — یعنی پرچمی بی‌ورودی، و سدِ ۷٫۷۹ که چهار دقیقه خرج را پشتش
     نگه داشته بود عملاً برداشته می‌شود.

     و این تنها حالتی است که واقعاً «دستوری نمی‌رود»: خواستهٔ خودِ صاحبِ
     برنامه. پس سد درست عمل می‌کند — نمونهٔ «روح» با لحنِ خاموش ساختن،
     همان چهار دقیقهٔ دورریز است — و سطر می‌گوید این یک تصمیم است نه
     خرابی، تا هشداری برای حالتِ سالم زده نشود. */
  if (String(CFG.TTS_CUE_MODE || '') === 'off') {
    out.on = false; out.ok = false;
    out.line = 'دستورِ لحن: با تنظیمِ TTS_CUE_MODE خاموش است (خواسته) — ' +
               'تکه‌ها بی‌لحن ساخته می‌شوند تا خودتان روشنش کنید.';
    return out;
  }
  /* ══ نقشه، نه خانهٔ تکی — آخرین خوانندهٔ بازماندهٔ پیش از ۷٫۴۷ (۷٫۸۸) ══
     ۷٫۴۷ پرسشِ «کدام مدل‌ها را انتخاب نکن» را به نقشه برد و در همین پرونده
     نوشت که **یک رشته نمی‌تواند جوابش را بدهد**: همین که مدلِ دوم رد کند،
     اولی فراموش می‌شود. صافیِ `resolveModels_` و `ttsCueSwitch_` هر دو از
     همان روز `ttsCueBadNow_` (نقشه) را می‌خوانند — و این تابع، که هم سطرِ
     روزانه را می‌سازد و هم **سدی است که `runVoiceSoulTest` به آن تکیه
     می‌کند** (۷٫۷۹)، هنوز `PK.TTS_CUE_OFF` را خام می‌خواند.

     سوراخش رسیدنی بود، نه نظری: اگر مدلِ زنده در نقشه باشد ولی خانهٔ تکی
     مدلِ **دیگری** را نگه دارد (آخرین ردکننده)، `ttsCueOffNow_` «نه»
     می‌گفت، `ok` درست می‌شد، و نمونهٔ روح با مدلی ساخته می‌شد که موتور خودش
     می‌دانست دستور را رد می‌کند — همان چیزی که ۷٫۷۹ برای جلوگیری از آن
     نوشته شد، از درِ دیگر. و پنجره‌اش همان پنجرهٔ ۲۹ سپتامبر است: نقشه
     ۰۷:۰۱ پر می‌شود و کشِ مدل تا تعویضِ ۱۰:۰۰ همان مدل را می‌دهد.

     ترتیب عمدی است: نقشه **پیش از** `ttsModel_()` خوانده می‌شود. روی موتورِ
     سالم نقشه خالی است و همان‌جا برمی‌گردیم، پس `resolveModels_` — که با
     کشِ کهنه یک فراخوانِ شبکه است — در مسیرِ `writeStatus_` نمی‌افتد
     (۷٫۶۳/۷٫۶۶). */
  var bad = {};
  try { bad = ttsCueBadMap_() || {}; } catch (eB) { bad = {}; }
  var known = [];
  for (var bk in bad) {
    if (Object.prototype.hasOwnProperty.call(bad, bk) && bk) known.push(bk);
  }
  if (!known.length) {
    out.line = 'دستورِ لحن: روشن — هر بخش با لحنِ خودش خوانده می‌شود.';
    return out;
  }
  // ══ «خاموش» و «منتظرِ امتحانِ دوباره» یکی نیستند ══
  // خطی که هر روز می‌آید باید بگوید کِی خودش دوباره امتحان می‌کند، وگرنه
  // خواننده فرض می‌کند هیچ‌وقت — و همان فرض بود که ده روز طول کشید.
  var live = '';
  try { live = ttsModel_(); } catch (eM) {}
  var liveBad = false;
  try { liveBad = !!(live && ttsCueBadNow_(live)); } catch (eL) { liveBad = false; }
  if (!liveBad) {
    out.on = true; out.ok = true; out.model = known.join(' · ');
    out.line = 'دستورِ لحن: در نوبتِ امتحانِ دوباره — ' +
               (known.length > 1
                  ? faDigitsOut_(String(known.length)) + ' مدل پیشتر نپذیرفته بودند'
                  : 'مدلِ «' + known[0] + '» پیشتر نپذیرفته بود') +
               '؛ مدلِ فعلی «' + (live || '—') + '» می‌پذیرد، پس تکهٔ بعدی ' +
               'دوباره با دستور فرستاده می‌شود.';
    return out;
  }
  /* تاریخ از **نقشه** می‌آید نه از `TTS_CUE_OFF_AT`: آن یکی تاریخِ آخرین
     ردشدنِ هر مدلی است، نه ردشدنِ همین مدل. */
  out.model = live;
  out.since = String(bad[live] || '');
  if (!out.since) {
    try { out.since = String(props_().getProperty(PK.TTS_CUE_OFF_AT) || ''); } catch (e2) {}
  }
  /* ══ «فیلد را نپذیرفت» دیگر یعنی «قالبِ دیگری می‌رود»، نه «لحن نرفت» (۷٫۸۹) ══
     تا ۷٫۸۸ همین‌جا `ok=false` می‌نشست، و `ok` همان سدی است که
     `runVoiceSoulTest` پیش از خرجِ چهار دقیقه می‌پرسد (۷٫۷۹). نتیجه‌اش ۳۰
     سپتامبر دیده شد: نمونهٔ گویندهٔ دوم اصلاً ساخته نشد، در حالی که ایرادی
     در آن گوینده نبود.

     حالا دستور از راهِ پیشوندِ متن می‌رود، پس لحن **می‌رسد** و `ok` درست
     است. آنچه عوض شده مسیر است، نه توانایی — و سطر همین را می‌گوید، نه
     بیشتر: ادعای «همه‌چیز خوب است» روی مسیری که هنوز روی قسمتِ واقعی
     شنیده نشده، همان ادعای بی‌ورودی است که این پرونده بارها تاوانش را
     داده. پس «خاموش» نمی‌گوید و «سنجیده شد» هم نمی‌گوید. */
  out.on = true; out.ok = true;
  out.line = 'دستورِ لحن: روشن، از راهِ پیشوندِ متن — مدلِ «' + live +
             '» قالبِ فیلددار را نپذیرفت' +
             (out.since ? ' (از ' + out.since + ')' : '') +
             '، پس دستور در خودِ متن فرستاده می‌شود و نگهبانِ «گوینده دستور ' +
             'را نخواند» روی خروجی می‌دود.';
  /* سنجاق گفته می‌شود، وگرنه خواننده منتظرِ «تعویضِ ۱۰ صبح» می‌مانَد که
     از ۸.۳۸ عمداً رخ نمی‌دهد. */
  if (live && live === String(CFG.TTS_MODEL_PIN || '').trim()) {
    out.pinned = true;
    out.line += ' مدلِ صوتی به انتخابِ گوشِ شما روی «' + live + '» ثابت است و ' +
                'برای دستورِ لحن عوض نمی‌شود؛ لحن از نشانه‌های متن می‌آید.';
  }
  return out;
}

function ttsChunkTry_(text, sectionStyle, voice, withCue) {
  var model = ttsModel_();
  var modes = ttsPayloads_(text, model, sectionStyle, voice, withCue);
  var pref = props_().getProperty(PK.TTS_MODE);
  var fields = (pref === 'interactions') ? ['interactions', 'generateContent']
                                         : ['generateContent', 'interactions'];
  /* ══ ترتیب: اول قالب‌های فیلددار، آخر پیشوندِ متن (۷٫۸۹) ══
     دو قالبِ اول **ساختاراً** نمی‌توانند خوانده شوند، پس امن‌ترند و همیشه
     جلوترند. پیشوند آخرین راه است، نه اولین — و اگر مدل از قبل ثابت کرده
     که فیلد را نمی‌پذیرد، مستقیم سراغِ همان می‌رویم تا فراخوانِ دورریز
     ندهیم (۵٫۸۴: یک بار یاد بگیر، نه سیزده بار).

     و `prompted` هرگز به‌عنوانِ «قالبِ ترجیحی» ذخیره نمی‌شود: روزی که
     مدلی فیلد را بپذیرد باید همان اول امتحان شود، نه پس از پیشوند. */
  var fieldOff2 = false;
  try { fieldOff2 = ttsCueBadNow_(model) || ttsCueOffNow_(model); } catch (eF0) {}
  /* ══ پیشوند یک گزینه است، نه یک راه (۸.۰۷) ══
     صاحبِ برنامه شنید که گوینده دستور را بلند می‌خوانَد. پس وقتی
     `TTS_CUE_PREFIX` خاموش است، این قالب در هیچ ترتیبی نمی‌آید — و مدلی که
     فیلد را رد کرده، تکه‌اش **بی‌دستور** ساخته می‌شود، که همان سقوطِ امنِ
     ۵٫۵۹ است: افت به سمتِ سکوت، نه به سمتِ چسباندن. */
  var preOn = CFG.TTS_CUE_PREFIX === true;
  var order;
  if (withCue === false) order = fields;
  else if (fieldOff2) order = preOn ? ['prompted'] : [];
  else order = preOn ? fields.concat(['prompted']) : fields;
  /* ترتیبِ خالی یعنی «این مدل فیلد را نمی‌پذیرد و پیشوند هم خاموش است» ⇒
     مستقیم بی‌دستور، بی یک فراخوانِ دورریز. و مهرِ انداختنِ دستور همان‌جا
     می‌خورَد که واقعاً انداخته می‌شود (۷٫۸۹) تا برچسبِ «روح» دروغ نشود. */
  if (!order.length) {
    ttsCueDropMark_();
    return ttsChunkTry_(text, sectionStyle, voice, false);
  }
  var lastFieldIdx = -1;
  for (var q = 0; q < order.length; q++) if (order[q] !== 'prompted') lastFieldIdx = q;
  var lastErr = null, refreshed = false;

  for (var i = 0; i < order.length; i++) {
    var mode = order[i];
    for (var attempt = 0; attempt < 3; attempt++) {
      var cfg = modes[mode];
      try {
        var j = geminiFetch_(cfg.url, cfg.body);
        TTS_WRAP_LAST_ = null;
        var b64 = extractAudioB64_(j);
        if (TTS_WRAP_LAST_) ttsWrapNote_(model, TTS_WRAP_LAST_);
        if (mode !== 'prompted') props_().setProperty(PK.TTS_MODE, mode);
        /* ══ کدام قالب ساختش، برای نگهبانِ شنیداری (۸.۰۷) ══
           فرقش را `ttsGuarded_` لازم دارد: دستوری که در **فیلد** رفته
           ساختاراً خوانده نمی‌شود (کلِ حرفِ ۵٫۵۹)، ولی دستوری که در
           **متن** رفته می‌تواند. پس وقتی وارسیِ شنیداری نتواند اجرا شود،
           جوابِ درست برای این دو یکی نیست. */
        TTS_LAST_PROMPTED_ = (mode === 'prompted');
        return b64;
      } catch (e) {
        /* قالبِ صوتی که نمی‌شود چسباند، با تکرارِ همان درخواست درست نمی‌شود؛
           سه فراخوانِ دیگر فقط خرج است (۸.۳۸). */
        if (e && e.ttsFormat) throw e;
        lastErr = e;
        var m = String(e.message || '');
        // مدل صوتی بازنشسته شده؟ یک‌بار فهرست را تازه کن و با جانشین ادامه بده
        if (isModelGoneError_(m) && !refreshed) {
          refreshed = true;
          var fresh = resolveModels_(true).tts;
          logLine_('مدل صوتی «' + model + '» در دسترس نیست؛ جانشین: ' + fresh);
          model = fresh;
          modes = ttsPayloads_(text, model, sectionStyle, voice, withCue);
          continue;
        }
        if (m.indexOf('HTTP 4') !== -1 && m.indexOf('429') === -1) {
          // اگر ایرادِ ساختاری از خودِ قالبِ دستور باشد، یک‌بار بی‌دستور
          // امتحان می‌کنیم. سقوط همیشه به سمتِ امن است: بی‌لحن، نه بی‌مرز.
          if (withCue !== false) {
            /* ── یک بار یاد بگیر، نه سیزده بار (۵٫۸۴) ──
               در قسمتِ ۱۸ این خط **هشت بار** نوشته شد: هر تکه‌ای که سرِ یک
               بخش بود، یک فراخوانِ ردشده می‌داد و بعد بی‌دستور دوباره
               ساخته می‌شد. یعنی هشت رفت‌وبرگشتِ دورانداختنی و یک سیاههٔ
               پر از تکرار — و در میانِ آن تکرار، دیده نمی‌شد که قابلیتِ
               «دستورِ لحن» عملاً مرده است.
               حکمِ مدل برای همان مدل ذخیره می‌شود و تا وقتی مدل عوض نشود
               دیگر امتحان نمی‌شود. سقوط همچنان به سمتِ امن است: بی‌لحن،
               نه بی‌مرز. */
            /* ولی فقط وقتی خطا **واقعاً** دربارهٔ همین قالب باشد.
               هر ۴xx دلیلِ خاموش‌کردنِ دستور نیست: نامِ صدای نامعتبر هم ۴۰۰
               می‌دهد، و اگر آن را «قالب را نپذیرفت» بخوانیم، یک اسمِ اشتباهِ
               گذرا لحنِ همهٔ قسمت‌ها را برای همیشه خاموش می‌کند.
               `run_voices_test.js` ۶ دقیقاً همین حالت را می‌سازد. */
            if (ttsCueRejected_(m)) {
              /* ══ مودِ دیگر هم دستور دارد — امتحانش کن، بعد تسلیم شو (۷٫۰۲) ══
                 `modes` از همان اول هر دو قالب را با یک `cue` ساخته
                 (`ttsPayloads_`): هم `generateContent.systemInstruction`
                 هم `interactions.instructions`. تا امروز اگر مودِ اول رد
                 می‌کرد، حکمِ «این مدل دستور نمی‌پذیرد» بی‌آنکه مودِ دوم
                 حتی یک‌بار امتحان شود صادر می‌شد — یعنی مسیرِ Interactions
                 که ۵٫۵۹/۶٫۹۸ برایش دستور را جدا کردند، برای دستورِ لحن
                 عملاً هرگز به کار نمی‌رفت. حالا فقط وقتی که **هر دو** قالب
                 رد کردند، مدل واقعاً «نمی‌پذیرد» است. */
              /* آخرین قالبِ **فیلددار** است که حکم می‌دهد، نه آخرین قالبِ
                 ترتیب — چون آخری از ۷٫۸۹ پیشوندِ متن است و ردشدنش اصلاً
                 دربارهٔ فیلدِ دستور نیست. سنجیدنِ چیزِ دیگری به‌جای چیزی که
                 ادعا می‌کنیم، همان شکلی است که این پرونده بارها ثبت کرده. */
              if (i < lastFieldIdx) {
                logLine_('قالبِ «' + mode + '» دستورِ لحن را نپذیرفت؛ ' +
                         'قالبِ دیگر با همان دستور امتحان می‌شود.');
                break;
              }
              try {
                var again = props_().getProperty(PK.TTS_CUE_OFF) === model;
                props_().setProperty(PK.TTS_CUE_OFF, model);
                // ══ تاریخ **همیشه** تازه می‌شود، حتی در ردِ دوباره ══
                // بی این، امتحانِ دوبارهٔ هر چند روز به یک امتحانِ **هر تکه**
                // تبدیل می‌شد: تاریخ کهنه می‌مانْد، پس هر فراخوان دوباره
                // دستور می‌فرستاد و دوباره رد می‌شد. یک پنجره که پس از
                // شکست بسته نشود، پنجره نیست.
                try { props_().setProperty(PK.TTS_CUE_OFF_AT, nowStr_()); } catch (eA) {}
                // و در نقشه هم ثبت شود، وگرنه انتخابِ مدل هرگز از آن خبر
                // ندارد و همین مدل فردا دوباره انتخاب می‌شود (۷٫۴۷).
                try { ttsCueBadAdd_(model); } catch (eM) {}
                if (!again) {
                  logLine_('قالبِ دستورِ لحن را مدل «' + model + '» در هر دو مسیرِ ' +
                           'فیلددار (generateContent و interactions) نپذیرفت؛ از ' +
                           'این پس دستور به‌صورتِ پیشوندِ متن فرستاده می‌شود ' +
                           '(راهِ مستندِ همین خانواده مدل).');
                  ttsCueOffFinding_(model, m);
                } else {
                  logLine_('امتحانِ دوبارهٔ دستورِ لحن: مدل «' + model +
                           '» باز هم نپذیرفت؛ ' + (Number(CFG.TTS_CUE_RETRY_DAYS) || 0) +
                           ' روزِ دیگر دوباره امتحان می‌شود.');
                }
              } catch (eP) {}
              /* ══ حکم ثبت شد — ولی لحن دور انداخته نمی‌شود (۷٫۸۹) ══
                 پیش از این، همین‌جا `return ttsChunkTry_(…, false)` بود:
                 یعنی همان لحظه‌ای که می‌فهمیدیم فیلد پذیرفته نمی‌شود، کلِ
                 لحن را می‌انداختیم. حالا قالبِ پیشوندی هنوز امتحان نشده،
                 پس سقوط یک پله است نه تا ته. */
              if (i < order.length - 1) break;
            } else {
              /* اینجا یعنی خطا **دربارهٔ قالبِ دستور نبود** — پس گفتنِ «قالبِ
                 دستور پذیرفته نشد» دروغ است و علتِ واقعی را پنهان می‌کند.
                 یک تکه که بی‌صدا بی‌لحن ساخته شود ایرادِ بزرگی نیست؛ ولی
                 خطایی که هیچ‌جا نوشته نشود، دفعهٔ بعد هم قابلِ تشخیص نیست.
                 (۲۵ اوت: قسمت ۱۶ یک بار همین را داد و متنِ خطا هیچ‌جا نماند.) */
              logLine_('صداسازیِ یک تکه رد شد؛ بی‌دستور دوباره ساخته می‌شود — ' +
                       m.replace(/\s+/g, ' ').slice(0, 180));
            }
            /* این تنها جایی است که دستورِ خواسته‌شده واقعاً دور انداخته
               می‌شود. مهرش اینجاست، نه جای دیگر (۷٫۸۹). */
            if (withCue !== false) {
              ttsCueDropMark_();
            }
            return ttsChunkTry_(text, sectionStyle, voice, false);
          }
          break;   // خطای ساختاری: مود بعدی
        }
        Utilities.sleep(3000 * (attempt + 1));
      }
    }
  }
  throw new Error('تبدیل متن به گفتار ناموفق بود: ' + (lastErr && lastErr.message));
}

// --------------------------------------------- متنِ صوتی با اعراب‌گذاریِ کامل

/**
 * ══ دو نسخه از هر متن ══
 *
 * از این نسخه هر قسمت دو متن دارد:
 *   • متنِ خواندنی — همان که در ایمیل و تلگرام و سند می‌آید؛ بی‌اعراب و تمیز.
 *   • متنِ صوتی — همان جمله‌ها، واژه‌به‌واژه، ولی با اعراب‌گذاریِ کامل
 *     (فتحه، کسره، ضمه، سکون، تشدید) بر پایهٔ تلفظِ فارسیِ معیارِ تهران.
 *     این متن به گفتارساز می‌رود و در پوشهٔ قسمت هم ذخیره می‌شود.
 *
 * چرا: درست‌خوانی را نمی‌شود با «دستور» تضمین کرد (داستانِ TTS_STYLE_BASE را
 * در 00_Config بخوانید) — ولی می‌شود با خودِ متن تضمین کرد. مدلِ گفتار
 * «مَرد» را غلط نمی‌خواند؛ «مرد» را غلط می‌خواند.
 *
 * اعراب‌گذاری را در درجهٔ اول Cowork هنگامِ غنی‌سازی انجام می‌دهد و در پاسخش
 * می‌فرستد. ولی هیچ اعرابی — نه از Cowork و نه حتی اعرابی که از قبل در متن
 * بوده — «به اعتماد» پذیرفته نمی‌شود: پوستهٔ بی‌اعرابِ هر دو نسخه باید
 * واژه‌به‌واژه یکی باشد (verifySpeak_)، وگرنه موتور خودش از نو اعراب می‌گذارد.
 */

var SPEAK_SCHEMA = { type: 'object', properties: { v: { type: 'string' } }, required: ['v'] };

/**
 * همهٔ نام‌های مرحله‌ای که هر دو خطِ تولید می‌شناسند — یک فهرست، نه دو.
 *
 * هر دو برنامه از همین می‌خوانند و «ناشناخته» را به صداگذاری می‌فرستند.
 * فهرست عمداً یکی است حتی با اینکه enrich/explain فقط در درس‌نامه‌اند و sfx
 * فقط در برنامهٔ متنوع: دو فهرست یعنی روزی یکی مرحلهٔ تازه را می‌گیرد و
 * آن‌یکی نه، و آن‌وقت نگهبانِ حلقهٔ بی‌پایان خودش می‌شود سازندهٔ آن.
 * اضافه‌کردنِ نامِ تازه به این فهرست، بخشی از افزودنِ هر مرحلهٔ تازه است.
 */
var SPEAK_PHASES_ = ['enrich', 'explain', 'speak', 'speak2', 'audio', 'merge', 'deliver'];

/**
 * برداشتنِ اعراب — برای مقایسهٔ «واژه‌به‌واژه یکی است؟».
 *
 * دامنهٔ نشانه‌ها باید «فقط» نشانه باشد. نسخهٔ اول بازهٔ U+064B تا U+0670 را
 * یکجا برمی‌داشت که وسطش رقم‌های عربی (٠۱٢…)، درصد و ممیزِ عربی هم هست —
 * یعنی «سالِ ١٣٥٧» و «سالِ ١٩٧٩» بعد از پوست‌کندن یکی می‌شدند و وارسیِ
 * «واژه‌به‌واژه» می‌توانست تغییرِ عدد را نبیند. عدد واژه است؛ پوست نیست.
 * همزهٔ روی ها («خانهٔ») هم نگه داشته می‌شود: افتادنش یعنی افتادنِ کسرهٔ
 * اضافه از گفتار، و آن هم تغییرِ متن است نه تغییرِ اعراب.
 */
function stripTashkil_(t) {
  // فقط نشانه‌های اعراب: فتحه/کسره/ضمه/تنوین/سکون/تشدید (064B–0653، 0655–065F)،
  // الفِ خنجری (0670) و نشانه‌های قرآنی (06D6–06ED). رقم‌های عربیِ ٠–٩
  // (0660–0669) و درصد/ممیز (066A–066D) عمداً بیرون‌اند: عدد واژه است، پوست
  // نیست — نسخهٔ قبلی این‌ها را هم می‌کند و وارسی، تغییرِ «۱۳۵۷ به ۱۹۷۹» را
  // نمی‌دید. همزهٔ رویِ ها (0654) هم بیرون است: افتادنش یعنی افتادنِ کسرهٔ
  // اضافه از «خانهٔ» — تغییرِ متن، نه تغییرِ اعراب.
  return String(t || '')
    .replace(/[\u064B-\u0653\u0655-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED]/g, '')
    .replace(/\u0640/g, '');
}

/** پوستهٔ مقایسه: بی‌اعراب، بی‌نیم‌فاصله، با فاصله‌ها و رقم‌های یک‌دست. */
function speakCmp_(t) {
  var s = String(t || '');
  // «ۀ» و «هٔ» یک چیزند؛ پیش از پوست‌کندن یک‌دست می‌شوند.
  s = s.replace(/\u06C0/g, '\u0647\u0654');
  s = stripTashkil_(s);
  // رقمِ فارسی و عربی و لاتین یک‌دست می‌شوند: «۱۴۰۰» و «١٤٠٠» یک عددند،
  // ولی «۱۴۰۰» و «۱۹۷۹» هرگز.
  s = s.replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x6F0); });
  s = s.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x660); });
  /* «همان حرف با کدِ دیگر» تفاوت نیست (۶٫۷۶) — ی/ي، ک/ك، ه/ة یکی‌اند و
     کشیده آرایشِ چاپی است. speakGraft_ حرفِ اصل را برمی‌گرداند، ولی سد هم
     باید خودش این را بداند: مرزی که یک نگهبان داشته باشد، مرزی است که
     نگهبانِ بعدی فراموشش می‌کند. */
  s = s.replace(/[\u064A\u0649\u06CD]/g, '\u06CC')
       .replace(/[\u0643\u06AA]/g, '\u06A9')
       .replace(/\u0629/g, '\u0647')
       .replace(/\u0640/g, '');
  /* ══ نیم‌فاصله دیگر نامرئی نیست (۶٫۲۶) ══
   * تا ۶٫۲۵ کلِ بازهٔ U+200B..U+200F برداشته می‌شد و نیم‌فاصله (U+200C) هم
   * تویش بود. یعنی مدل می‌توانست **وسطِ هر واژه‌ای** نیم‌فاصله بگذارد و
   * وارسی هیچ‌وقت نفهمد — «مد‌رسه» از هر دو سد رد می‌شد و گفتارساز آن را
   * دوتکه می‌خواند. تا وقتی کسی از مدل نیم‌فاصله نخواسته بود این نادر بود؛
   * ۶٫۲۰ صریحاً خواستش و تلفظ از همیشه بدتر شد.
   * نیم‌فاصله جزوِ املای واژه است، نه آرایشِ آن. پس در مقایسه می‌مانَد و
   * افزودن یا برداشتنش تغییرِ متن حساب می‌شود. */
  return s
    .replace(/[\u200B\u200D-\u200F\u061C]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([.،؛:!؟…])\s*/g, '$1')
    .trim();
}

/**
 * پوستهٔ «استخوان»: همان speakCmp_ ولی بی نشانه‌های *عبارت‌بندی*.
 *
 * ══ چرا این دومی لازم شد ══
 * کاربر خواست متنِ صوتی «فقط اعراب‌گذاری نباشد، بلکه با نشانه‌گذاری‌ها و
 * سایر موارد به مدل حالی کند» — یعنی ویرگول و سه‌نقطه و خط‌تیره برای
 * عبارت‌بندی. ولی speakCmp_ نشانه‌ها را نگه می‌دارد، پس هر ویرگولی که مدل
 * می‌افزود verifySpeak_ را می‌شکست و آن بخش با متنِ *بی‌اعراب* خوانده می‌شد.
 * یعنی خواستهٔ «بهتر بخوان» نتیجه‌اش «بدتر بخوان» بود، بی هیچ خطایی.
 *
 * پس مقایسه دو لایه شد. نقطه و علامتِ تعجب و پرسش عمداً بیرونِ فهرستِ
 * برداشتنی‌اند: مرزِ جمله معنا دارد و مدل حق ندارد جمله‌ها را به هم بدوزد یا
 * بشکند. رقم و حرف هم که سرِ جایشان می‌مانند — این هنوز همان وارسیِ
 * «واژه‌به‌واژه» است، فقط دربارهٔ ویرگول سخت‌گیری نمی‌کند.
 */
function speakBone_(t) {
  // نشانه با «فاصله» جایگزین می‌شود، نه با هیچ. speakCmp_ فاصلهٔ دو طرفِ
  // نشانه را می‌خورد («بایستیم، و» ← «بایستیم،و»)، پس برداشتنِ خودِ نشانه
  // دو واژه را به هم می‌چسباند و متنِ ویرگول‌دار دیگر با متنِ بی‌ویرگول
  // یکی نمی‌شود — یعنی دقیقاً همان چیزی که این پوسته برای حلش ساخته شد.
  // و فاصله‌ای که کنارِ نیم‌فاصله بنشیند هم برداشته می‌شود: «واژه، نیم‌فاصله»
  // پس از حذفِ ویرگول یک فاصله جا می‌گذارد و آن فاصله متنِ اصل را — که فقط
  // نیم‌فاصله داشت — ناهمسان می‌کند.
  /* ══ نشانه‌گذاری **همه** کنار می‌رود، نه فقط نیمی از آن (۸.۰۸) ══
   * تا امروز `،؛:—–…` برداشته می‌شد ولی `.!؟` می‌مانْد، با این استدلال که
   * «مرزِ جمله مالِ مدل نیست». استدلال درست بود، پیاده‌سازی‌اش غلط:
   * **هر نشانهٔ گویایی که صاحبِ برنامه می‌خواهد، جای یک نقطه می‌نشیند.**
   * «بود. تو» ← «بود… تو» یعنی نقطه رفت و سه‌نقطه آمد؛ پوستهٔ قبلی سه‌نقطه
   * را برمی‌داشت و نقطه را نگه می‌داشت، پس دو متن یکی نمی‌شدند و آن بخش
   * **بی‌اعراب** خوانده می‌شد — همان باگِ ۶٫۲۰، این بار برای لحن.
   * سنجیده شد: از سیزده نشانهٔ جدولِ او فقط **دو تا** (`،` و `—`) می‌گذشتند.
   *
   * پس این پوسته از این پس فقط **هویتِ واژه‌ها** را می‌سنجد، و مرزِ جمله
   * جداگانه با `speakSentOk_` نگهبانی می‌شود — دو نگرانیِ متفاوت، دو سد.
   * یک سد که دو کار بکند، یکی از آن دو را بد انجام می‌دهد. */
  return speakCmp_(t).replace(/[،؛:—–…«»()\[\]{}!؟?.\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s*\u200C\s*/g, '\u200C').trim();
}

/**
 * ══ مرزِ جمله: مدل می‌تواند **رنگش** را عوض کند، نه شمارش را کم کند ══
 *
 * «بود.» ← «بود!» یا «بود؟» یا «بود…» تغییرِ **لحن** است، نه تغییرِ ساختار:
 * جمله همان‌جا تمام می‌شود، فقط با حالِ دیگری. این باید مجاز باشد — کلِ
 * خواستهٔ صاحبِ برنامه همین است.
 *
 * ولی **کم‌کردن** مجاز نیست: برداشتنِ یک پایان‌بندی دو جمله را به هم
 * می‌چسبانَد و متن را بازنویسی می‌کند. زیادشدن بی‌خطر است (تعلیق و جملهٔ
 * کوتاه هر دو انتخابِ گویایی‌اند و هیچ واژه‌ای را نمی‌برند)، ولی بی‌کران هم
 * نباید باشد، وگرنه متنی که هر سه واژه‌اش یک جمله شده هم می‌گذرد.
 */
function speakSentCount_(t) {
  /* `؛` هم پایان‌بندی است، نه نشانهٔ میانِ جمله: جدولِ خودِ صاحبِ برنامه
     می‌گویدش «مکثِ متوسط، طولانی‌تر از ویرگول».
     **و `؛` عمداً این‌جا نیست** — این را سنجش گفت، نه استدلال: متنِ نمونه‌ای
     که خودم با لحن نوشتم از وارسی رد شد، چون یک «،» را به «؛» ارتقا داده
     بودم و شمارِ جمله یکی بالا رفته بود. نقطه‌ویرگول **جایِ ویرگول**
     می‌نشیند نه جای نقطه: جمله‌ها را به هم می‌چسبانَد، پس اگر مرزِ جمله
     شمرده شود، ارتقای یک ویرگول «جملهٔ تازه» حساب می‌شود و ترمیمِ درست رد
     می‌شود. و در جهتِ دیگر هم درست است: «نقطه ← ؛» واقعاً دو جمله را یکی
     می‌کند و باید رد شود. */
  var m = String(t || '').match(/[.!؟?…]+/g);
  return m ? m.length : 0;
}

function speakSentOk_(plain, vowelled) {
  /* ══ شمارش **برابر**، نه «کم نشود» ══
     نگارشِ اول زیادشدن را مجاز می‌دانست، با این استدلال که شکستنِ جمله هیچ
     واژه‌ای را نمی‌بَرد. سنجهٔ ۳٫۵ همان لحظه سرخ شد و حق داشت: «بایستیم. و
     نگاه کنیم.» فارسیِ بدی است و **بازنویسیِ ساختار** است، که کلِ چیزی است
     که وارسی جلویش را می‌گیرد. مدل رنگِ مرز را عوض می‌کند، نه جایش را.
     بهایش یکی است و صریح گفته می‌شود: سه‌نقطهٔ **میانِ** جمله رد می‌شود —
     برای تعلیقِ میانی باید «—» یا «،» به کار برود. */
  var a = speakSentCount_(plain), b = speakSentCount_(vowelled);
  if (!a) return b === 0;
  return a === b;
}

/** فقط حرف و رقم — برای سنجشِ «این جایگزین همان واژه است یا واژهٔ دیگری؟» */
function speakLetters_(t) {
  return speakCmp_(t).replace(/[^ء-يٮ-ۿ0-9A-Za-z]/g, '');
}

/** آیا این نویسه «معنادار» است — حرف یا رقم؟ (اعراب و نشانه و فاصله نه) */
/**
 * ══ «قطعه‌ها ۰ تا ۰ از ۰» (۶٫۲۹) ══
 * قسمتِ «مرورِ بزرگ» از هیچ قطعه‌ای ساخته نمی‌شود — ورودی‌اش جزوهٔ مجموعه
 * است. پس جدولِ پوشش، که برای درسِ عادی نوشته شده بود، سه صفر نشان می‌داد و
 * صاحبِ برنامه پرسید «نمی‌دانم تا کدام قسمت پوشش داده». جوابش در همان پرونده
 * بود (`recapChapters`, `recapParts`) و فقط جایی برای گفتنش نداشت.
 * یک خانهٔ خالی بهتر از سه صفر است، ولی جوابِ درست از هر دو بهتر.
 */
function coverPartText_(meta, cx) {
  if (meta && meta.recap) return 'مرورِ بزرگ — پایانِ مجموعه';
  return 'قسمت ' + cx.partSeq + ' — ' + cx.partName;
}

/** همان چیز، در یک خط — برای تلگرام و متنِ ساده. */
function coverShortText_(meta) {
  if (meta && meta.recap) return 'مرورِ بزرگ — ' + coverRangeText_(meta, meta);
  return 'قسمت ' + meta.partSeq + ' — قطعهٔ ' + meta.fromNo + ' تا ' +
         meta.toNo + ' از ' + meta.totalChunks;
}

function coverRangeText_(meta, cx) {
  if (meta && meta.recap) {
    var ch = Number(meta.recapChapters) || 0, pr = Number(meta.recapParts) || 0;
    var all = Number(meta.recapChaptersAll) || ch;
    if (!ch && !pr) return 'همهٔ درس‌های تولیدشدهٔ این مجموعه';
    /* «از» می‌آید چون عدد اندازه‌گیری‌شده است، نه ادعا: فصلی که هیچ واژهٔ
       شاخصش در متنِ مرور نباشد، پوشش‌داده شمرده نمی‌شود (۶٫۳۳). */
    /* ══ واژهٔ «جزوه» از اینجا برداشته شد (۶٫۴۰) ══
       صاحبِ برنامه: «چه ربطی به جزوه داشت؟ مرور برای تولیدِ پادکسته.»
       حق داشت: جزوه فقط انبارِ متنِ درس‌های گذشته است — جایی که مرور از آن
       می‌خوانَد — و اسمِ انبار به کارِ کسی نمی‌آید که یک قسمتِ پادکست
       می‌خواهد. «مبحث» همان اندازه‌گیری است، بی واژه‌ای که توضیحِ تازه بخواهد. */
    var sc = String(meta.recapScope || '');
    return pr + ' درسِ تولیدشده · ' + ch + ' مبحث از ' + all +
           (all > ch ? ' (' + (all - ch) + ' مبحث نیامده)' : '') +
           (meta.recapMode && meta.recapMode !== 'all' && sc ? ' · دامنه: ' + sc : '');
  }
  return cx.fromNo + ' تا ' + cx.toNo + ' از ' + cx.totalChunks;
}

function speakSigCh_(ch) {
  return /[\u0621-\u064A\u066E-\u06D3\u06D5\u06E5\u06E6\u06EE-\u06FF0-9A-Za-z]/.test(ch);
}

/**
 * شکلِ متعارفِ یک حرف — «همان حرف، نوشته‌شده با کدِ دیگر» (۶٫۷۶).
 *
 * ══ چرا لازم شد ══
 * `speakSkip` سه هفته `ok:false` بود: در ده قسمتِ اخیر ۴۲ بخش از ۸۸ (۴۸٪)
 * بی‌اعراب خوانده شد و علتِ همه‌شان یک چیز: «واژه‌ها ناهم‌خوان». ولی
 * نیم‌فاصله از ۶٫۲۹ تعمیر می‌شود، پس آن نبود. آنچه می‌مانَد، حرف است — و
 * یک اعراب‌گذار که با ابزارِ عربی کار می‌کند، طبیعی‌ترین کارِ ممکن را
 * می‌کند: «ی» را «ي» می‌نویسد، «ک» را «ك»، و لای واژه کشیده (ـ) می‌گذارد.
 * هیچ‌کدام واژه را عوض نمی‌کنند؛ هر کدام کلِ بخش را می‌انداختند.
 *
 * این‌ها را «تفاوت» شمردن یعنی همان اشتباهِ ۶٫۲۹ در لباسِ تازه: سدی که برای
 * عیبی که خودش تعمیرکردنی است، کلِ کار را دور می‌ریزد. پس مثل نیم‌فاصله،
 * حرفِ اصل جای حرفِ مدل می‌نشیند و اعراب — که کارِ مدل است — می‌مانَد.
 */
function speakCanon_(ch) {
  switch (ch) {
    case 'ي': case 'ى': case 'ۍ': return 'ی';  // ي ى ۍ → ی
    case 'ك': return 'ک';                                 // ك → ک
    case 'ة': return 'ه';                                 // ة → ه
    case 'ڪ': return 'ک';                                 // ڪ → ک
    /* ۹.۱۷ — «قسمت‌های» ← «قسمت‌ھای»: هِ دوچشمِ عربی (U+06BE) و هِ اردو (U+06C1) شکلِ دیگرِ «ه»اند. در ۱۰ قسمتِ
       تا ۱۶ اکتبر ۱۸ بخش از ۹۲ برای همین بی‌اعراب رفت، و نوشته‌شده همیشه حرفِ اصل است، پس چیزی عوض نمی‌شود. */
    case 'ھ': case 'ہ': return 'ه';
    default: return ch;
  }
}

/**
 * ══ نیم‌فاصله و شکلِ حرف را *تعمیر* می‌کنیم، نه اینکه بخش را دور بیندازیم ══
 * (۶٫۲۹ برای نیم‌فاصله، ۶٫۷۶ برای شکلِ حرف و کشیده)
 *
 * ۶٫۲۰ از مدل نیم‌فاصله خواست و مدل آن را وسطِ واژه‌های سالم هم گذاشت
 * («مد‌رسه»)؛ چون speakCmp_ نیم‌فاصله را نامرئی می‌گرفت، هیچ سدی نفهمید.
 * ۶٫۲۶ نیم‌فاصله را در مقایسه *دیدنی* کرد — و در همان حال پرامپت هنوز
 * می‌گفت «با نیم‌فاصله به هم ببندشان». نتیجه‌اش را در قسمت ۱۹ اندازه گرفتیم:
 * از ۱۳ بخش، ۸ تا `skip:true` شدند و `__speakFails` روی ۱۸ ایستاد — یعنی
 * ۶۲٪ از قسمت **بی هیچ اعرابی** خوانده شد. دو نسخهٔ پیاپی، هر دو با نیتِ
 * «تلفظ بهتر»، تلفظ را بدتر کردند.
 *
 * ریشهٔ هر دو یکی است: سدی که برای *یک* عیبِ قابلِ تعمیر، *کلِ* کار را ردّ
 * می‌کند. نیم‌فاصله جزوِ املای واژه است و املا دستِ مدل نیست — پس به‌جای ردّ،
 * الگوی نیم‌فاصلهٔ متنِ اصل روی خروجیِ مدل نشانده می‌شود: هر نیم‌فاصله‌ای که
 * مدل افزوده برداشته می‌شود و هر کدام که در اصل بوده سرِ جایش برمی‌گردد.
 * اعراب و نشانه‌گذاری — که *باید* دستِ مدل باشند — دست‌نخورده می‌مانند.
 *
 * هم‌ترازی روی نویسه‌های معنادار (حرف و رقم) انجام می‌شود. اگر هم‌ترازی
 * بشکند یعنی مدل واژه‌ای را عوض کرده؛ آن دیگر کارِ این تابع نیست و متن
 * دست‌نخورده به سدِ وارسی سپرده می‌شود تا خودش ردّش کند.
 */
function speakGraft_(plain, vowelled) {
  var Z = '\u200C', TAT = '\u0640';
  var p = String(plain || ''), v = String(vowelled || '');
  if (!v) return v;

  // نقشهٔ اصل: برای هر نویسهٔ معنادار، جداکنندهٔ پیش از آن ('z' | ' ' | '')
  var sig = [], sep = '';
  for (var a = 0; a < p.length; a++) {
    var ca = p.charAt(a);
    if (speakSigCh_(ca)) { sig.push({ c: ca, s: sep }); sep = ''; }
    else if (ca === Z) sep = 'z';
    else if (/\s/.test(ca)) { if (sep !== 'z') sep = ' '; }
  }
  if (!sig.length) return v;

  var out = [], k = 0;
  for (var b = 0; b < v.length; b++) {
    var cb = v.charAt(b);
    if (cb === Z) continue;                       // هر نیم‌فاصلهٔ مدل برداشته می‌شود
    if (cb === TAT) continue;                     // کشیده آرایش است، نه حرف
    if (!speakSigCh_(cb)) { out.push(cb); continue; }
    // هم‌ترازی روی شکلِ متعارف؛ آنچه نوشته می‌شود، حرفِ *اصل* است.
    if (k >= sig.length ||
        speakCanon_(sig[k].c) !== speakCanon_(cb)) return vowelled;   // هم‌ترازی شکست
    cb = sig[k].c;
    var want = sig[k].s;
    if (want === 'z') {
      while (out.length && /\s/.test(out[out.length - 1])) out.pop();
      out.push(Z);
    } else if (want === ' ') {
      var has = false;
      for (var t = out.length - 1; t >= 0; t--) {
        if (speakSigCh_(out[t])) break;
        if (/\s/.test(out[t])) { has = true; break; }
      }
      if (!has && out.length) out.push(' ');
    } else {
      // اصل هیچ جداکننده‌ای نداشت — فاصله‌ای که مدل وسطِ واژه انداخته می‌رود
      while (out.length && /\s/.test(out[out.length - 1])) out.pop();
    }
    out.push(cb); k++;
  }
  if (k !== sig.length) return vowelled;          // چیزی از اصل جا مانده
  return out.join('');
}

/**
 * ══ کسرهٔ اضافه‌ای که *افزوده* شده، تغییرِ متن نیست — مگر متنِ خام خودش
 * قبلاً همزه داشته باشد (۶٫۷۸) ══
 *
 * سه هفته `speakSkip` روی ۴۸-۴۹٪ ایستاد و علتِ غالب همیشه یک چیز بود:
 * «واژه‌ها ناهم‌خوان»، با نمونه‌هایی از جنسِ «پنج‌گانه» ← «پنج‌گانهٔ». این
 * دقیقاً همان چیزی است که SPEAK_TRAPS به مدل دستور می‌دهد: «کسرهٔ اضافه در
 * همهٔ ترکیب‌های اضافی و وصفی» را بگذارد. متنِ خامِ نوشته‌شده — مثلِ تقریباً
 * هر نثرِ فارسی — این کسره را هرگز از پیش نمی‌نویسد؛ نوشتنش کارِ
 * اعراب‌گذار است، نه تغییرِ واژه. سدِ وارسی داشت دقیقاً همان کاری را که از
 * مدل خواسته بودیم، رد می‌کرد.
 *
 * ولی `stripTashkil_` عمداً همزهٔ رویِ «ه» (۰٦٥٤) را نگه می‌دارد، چون
 * SPEAK_TRAPS خودش هم می‌گوید «هٔ را هرگز به ه ساده نکن» — یعنی اگر متنِ
 * خام از پیش «هٔ» داشته، افتادنش هنوز افتِ متن است. پس بخشش فقط یک‌طرفه
 * است: وقتی متنِ خام هرگز از این همزه استفاده نکرده، وجودش در نسخهٔ
 * اعراب‌دار نادیده گرفته می‌شود؛ همان لحظه که متنِ خام خودش یک «هٔ» دارد،
 * سخت‌گیریِ کامل برمی‌گردد.
 *
 * ══ رسمِ *دیگرِ* همین کسره: «ه‌ی» به‌جای «هٔ» (۶٫۸۵) ══
 * ۶٫۷۸ فقط یک رسمِ نوشتاری را بخشید. سه هفتهٔ بعد `speakSkip` باز روی ۵۰٪
 * ایستاد و نمونه‌اش رسمِ *دیگرِ* همان کسرهٔ اضافه بود: «زمینه» ← «زمینه‌ی» —
 * نیم‌فاصله+ی، رسمِ رایج‌ترِ کسرهٔ اضافه پس از «ه»ی ساکن در نثرِ امروزی
 * («خانه‌ی من» = «خانهٔ من»). چون «ی» حرفِ معنادار است نه اعراب، این افزوده
 * را `speakGraft_` هم‌ترازیِ حرف‌به‌حرف می‌بیند و می‌شکند — دقیقاً همان
 * بیماری که ۶٫۷۸ برای رسمِ اول درمان کرد، این‌بار در لباسِ رسمِ دوم.
 *
 * بخشش اینجا هم یک‌طرفه و مستقل از رسمِ همزه است: متنِ خامی که خودش جایی
 * از «ه‌ی» استفاده کرده، آن مورد را دیگر نمی‌بخشد. `(?!ی)` عمداً هست —
 * «ه‌یی»/«ه‌یا» ادامهٔ واژه‌اند، نه کسرهٔ اضافه، و نباید بریده شوند.
 */
function speakEzafePrep_(plain, vowelled) {
  var p = String(plain || ''), v = String(vowelled || '');
  /* ══ همزهٔ اضافه: «افزودن» آزاد، «انداختن» نه (۸.۳۳) ══
     تا ۸.۳۲ قاعده این بود: اگر متنِ خام **جایی** «ٔ» داشت، سخت‌گیری **همه‌جا**
     کامل می‌شد. و پیش‌درآمدِ غنی‌سازیِ خودِ موتور — «یک نکتهٔ تکمیلی…» — همزه
     دارد. پس در هر بخشی که غنی‌سازیِ بیرونی گرفت، هر «هٔ»ِ درستی که اعراب‌گذار
     جای دیگری گذاشت («ابلاغیهٔ الکترونیکی») حرفِ اضافه شمرده شد، بخش از
     وارسی افتاد، و ترمیمِ واژه‌های بی‌علامت هم — که فقط با وارسیِ کلِ بخش
     می‌نشیند — دور ریخته شد. این را دادهٔ واقعیِ قسمتِ ۶۲ نشان داد، نه
     استدلال: دو بخشِ ۳۱٪ و ۱۷٪ بی‌اعراب، هر دو با همین یک نشانه ناهم‌خوان.
     همزهٔ اضافه حرف نیست؛ نشانهٔ تلفظ است، مثلِ کسرهٔ اضافه. پس افزودنش
     آزاد است — ولی **انداختنِ** همزه‌ای که متنِ خام داشت هنوز رد می‌شود
     (شمارش)، چون آن یعنی اضافه‌ای که نویسنده خواسته بود گم شد. */
  var pc = (p.match(/ٔ/g) || []).length, vc = (v.match(/ٔ/g) || []).length;
  if (vc >= pc) {
    p = p.replace(/ٔ/g, ''); v = v.replace(/ٔ/g, '');
  }
  // میانِ «ه» و نیم‌فاصله ممکن است اعرابِ خودِ مدل نشسته باشد (مثلاً فتحه) —
  // آن‌ها اعرابند، نه بخشی از الگو، پس با [ً-ْ]* رد می‌شوند. و هر بار
  // regex‌ِ تازه: نمونهٔ globalِ مشترک با test()+replace() پیاپی lastIndex
  // را جا می‌گذارد و مسابقهٔ اولِ خودش را می‌پرد.
  var EZ_YE_RE = /(ه)[ً-ٕٓ-ٰٟ]*‌ی(?!ی)/;
  if (!EZ_YE_RE.test(p)) {
    v = v.replace(new RegExp(EZ_YE_RE.source, 'g'), '$1');
  }
  return { p: p, v: v };
}

function verifySpeak_(plain, vowelled) {
  if (!vowelled) return false;
  var ez = speakEzafePrep_(plain, vowelled);
  if (speakCmp_(ez.p) === speakCmp_(ez.v)) return true;
  // لایهٔ دوم فقط وقتی باز است که نشانه‌گذاریِ آوایی روشن باشد؛ خاموشش که
  // کنی، دقیقاً همان سخت‌گیریِ پیشین برمی‌گردد.
  if (CFG.SPEAK_MARKS === false) return false;
  /* دو سد، دو نگرانی (۸.۰۸): پوسته **هویتِ واژه‌ها** را می‌سنجد و از این پس
     به نشانه‌گذاری کاری ندارد؛ `speakSentOk_` مرزِ جمله را نگه می‌دارد. پیش
     از این یک سد هر دو کار را می‌کرد و نتیجه‌اش این بود که عوض‌کردنِ نقطه
     به «!» یا «؟» رد می‌شد — یعنی همان لحنی که خواسته شده بود. */
  if (!speakSentOk_(ez.p, ez.v)) return false;
  return speakBone_(ez.p) === speakBone_(ez.v);
}

// ------------------------------------------------- دام‌های تلفظ (فهرستِ یکجا)

/**
 * ══ چرا فهرست، و چرا در کد ══
 * گزارشِ کاربر یک واژه بود — «بایستیم» که «با» خوانده شد — ولی خواستش صریح
 * بود: «این یه نمونه‌ست … تعمیم بدی به بسیاری موارد دیگر». یک واژه را می‌شود
 * در تبِ تلفظ نوشت؛ یک *دسته* را باید به کسی که اعراب می‌گذارد یاد داد.
 *
 * این فهرست دو مصرف دارد و باید یک نسخه بماند: پرامپتِ نوشتن و پرامپتِ
 * بازبینی. دو نسخه یعنی روزی یکی جلو می‌افتد و آن‌یکی بی‌صدا کهنه می‌شود —
 * شکلی که این ریپو بارها دیده.
 *
 * ══ ابزارِ مدل دو تاست، نه سه تا (اصلاحِ ۶٫۲۹) ══
 *   ۱) اعراب — «مِلَل»، «قَدر». آزاد؛ در مقایسه برداشته می‌شود.
 *   ۲) نشانه‌گذاریِ عبارت‌بندی — «،» «…» «—» «:». آزاد وقتی SPEAK_MARKS
 *      روشن است؛ speakBone_ آن‌ها را می‌بیند و نادیده می‌گیرد. مرزِ جمله
 *      (نقطه و پرسش و تعجب) هرگز آزاد نیست.
 *   ۳) نیم‌فاصله — **دستِ مدل نیست.** جزوِ املای واژه است.
 *
 * این سه‌گانه تا ۶٫۲۸ می‌گفت «هر سه از سدِ وارسی رد می‌شوند» و از ۶٫۲۶ دیگر
 * درست نبود: speakCmp_ نیم‌فاصله را می‌بیند. یک جملهٔ راهنما که از حقیقتش
 * جا مانده باشد، بدتر از نبودنش است — سه بخش از این فهرست هنوز به مدل
 * نیم‌فاصله یاد می‌داد در حالی که هر نیم‌فاصله بخش را از دور خارج می‌کرد.
 * «بایستیم» حالا از راهِ درستش حل می‌شود: کسرهٔ پیشوند در اعراب، و ردیفِ
 * ثابت در تبِ «تلفظ» که *پس از* وارسی اعمال می‌شود.
 */
/* ══ اعراب‌گذاریِ حداقلی و هدفمند — یک متن برای هر سه نقطه (۲۱.۷) ══
   صاحبِ برنامه ماه‌ها شنید که تشدیدها خشن و اغراق‌شده ادا می‌شوند و گفتار مکث‌های بد دارد. گفتارساز دستورِ سیستمی نمی‌گیرد؛
   هرچه می‌خوانَد همین متنِ نشانه‌دار است. و سه جای موتور — اعراب‌گذارِ خودش (`vowelizePiece_`)، درخواستِ تشکیل از غنی‌سازی
   (`19_Enrich`) و پرکردنِ واژه‌های بی‌اعراب (`speakFillBare_`) — «اعرابِ کامل روی همهٔ حروف» می‌خواستند، تشدید هم پیش‌فرض.
   حالا هر سه همین یک متن را می‌خوانند؛ دو نسخه یعنی روزی یکی بی‌صدا کهنه می‌شود. */
var SPEAK_MINIMAL_RULE =
  'اعراب‌گذاریِ حداقلی و هدفمند: فقط جایی نشانه بگذار که نبودنش غلط‌خوانیِ واقعی می‌سازد — هم‌نگاشت‌ها، ' +
  'واژه‌های کمیاب و نام‌های خاص، کسرهٔ اضافه، و دام‌های نیم‌فاصله‌ای (مثلِ پیشوندِ فعل روی ستاکِ الف‌آغاز). ' +
  'تشدید فقط وقتی بیاید که تلفظِ درستِ واژه به آن بسته است و نبودنش خوانش را عوض می‌کند. بقیهٔ متن بی‌اعراب ' +
  'بماند تا گفتار طبیعی و روان خوانده شود. اعراب راهنمای تلفظ است، نه تأکید — هیچ نشانه‌ای نباید با تأکیدِ ' +
  'اغراق‌شده یا مکث خوانده شود.';

var SPEAK_TRAPS = [
  'پیشوندِ فعل + ستاکِ الف‌آغاز. «بایستیم» (از ایستادن) را مدل «با» می‌خواند، ' +
  'چون ب به الف چسبیده. **کسرهٔ پیشوند را بگذار** — «بِایستیم» — ولی ' +
  'نیم‌فاصله اضافه نکن؛ آن کار جای دیگری انجام می‌شود. همین برای ' +
  'بـ+افتادن، بـ+انداختن، بـ+آوردن، نـ+ایستادن.',

  'هم‌نگاشت‌ها. یک املا، چند خوانش: «کرم/کِرم/کَرَم»، «مرد/مَرد/مُرد»، ' +
  '«سرد/سَرد/سُرد»، «گل/گُل/گِل»، «ملک/مَلِک/مُلک/مِلک»، «شکر/شِکَر/شُکر»، ' +
  '«بره/بَره/بُرِه»، «کشت/کِشت/کُشت»، «رشته/رِشته»، «نظر/نَظَر»، «قدر/قَدر». ' +
  'اینجا اعراب واجب است، نه اختیاری — بی آن مدل باید حدس بزند.',

  'کسرهٔ اضافه در همهٔ ترکیب‌های اضافی و وصفی. «کتابِ من»، «راهِ درست»، ' +
  '«خانهٔ بزرگ». افتادنش، معنا و آهنگِ جمله هر دو را می‌شکند.',

  'واوِ عطف که /o/ خوانده می‌شود نه /va/: «آب و هوا»، «شب و روز»، ' +
  '«خوب و بد». ضمه‌اش را بگذار — «وُ» — تا پیوسته و کوتاه ادا شود.',

  /* ۷٫۶۹ — گزارشِ صاحبِ برنامه، با مثالِ خودش: «توجیه» را گوینده
     `tawjih` می‌خواند و «موضوع» را `maowzoo`. درستشان `tojih` و
     `mozu` است. این «واوِ عطف» نیست — واوِ **داخلِ** واژه است، و
     ریشه‌اش عربی‌خوانی است: دوگانه‌واکهٔ عربیِ «اَو» در فارسیِ معیار
     وجود ندارد و به /o/ (یا /u/) تبدیل شده. بندِ «لهجه» همین را کلی
     گفته بود («نه عربی‌خوانیِ واژه‌های عربی‌تبار») و این دقیق‌ترین و
     پرتکرارترین مصداقش است — کلی گفتن کافی نبود. */
  'واوِ داخلِ واژه در وام‌واژهٔ عربی‌تبار — پرتکرارترین خطای این گوینده. ' +
  'دوگانه‌واکهٔ «اَو» در فارسیِ معیار **نیست**: «توجیه» = تُوجیه (نه ' +
  '«تَوجیه» که `tawjih` شنیده می‌شود)، «موضوع» = مُوضوع (نه `maowzoo`). ' +
  'همین برای تُوضیح، تُولید، تُوحید، مُورِد، مُوقِع، مُوقِعیَّت، مُوجود. ' +
  '**ولی هر واوی این‌طور نیست:** جایی که پس از واو تشدید بیاید، واو ' +
  'همخوانِ /v/ است و حرفِ اول فتحه می‌گیرد — «تَوَجُّه»، «تَوَسُّط»، ' +
  '«تَوَقُّف»، «تَوَرُّم»، «مُوَفَّق». قاعده: تشدید داری؟ واو /v/ است. ' +
  'نداری؟ واو واکه است و حرفِ اول ضمه می‌گیرد. اشتباهِ این دو با هم، ' +
  'واژه را از آن‌که بود بدتر می‌کند، پس اول بشمار بعد اعراب بگذار.',

  'نیم‌فاصله‌ها را همان‌طور که در متن هست بگذار و باش — نه اضافه، نه کم. ' +
  'یک نیم‌فاصلهٔ نابه‌جا واژه را دوتکه می‌کند.',

  /* ۲۱.۷: تشدید مشروط است، نه پیش‌فرض — تشدیدِ واژهٔ آشنا را گفتارساز با تأکیدِ خشن می‌خوانَد. */
  'تشدید فقط وقتی که نبودنش واژه را واژهٔ دیگری می‌کند یا خوانش را عوض می‌کند (مثلِ «بَنّا» در برابرِ «بنا»). ' +
  'روی واژه‌های آشنا («اول»، «محمد»، «حتی»، «معلم») تشدید نگذار — گفتارساز بلدشان است و تشدیدِ اضافه را ' +
  'با تأکیدِ خشن می‌خوانَد.',

  'همزه و الفِ میانی: «مسئله/مَسئَله»، «مؤثر»، «رأی»، «جزئی». و «هٔ» را ' +
  'هرگز به «ه» ساده نکن — کسرهٔ اضافه با آن می‌رود.',

  'وامواژه و نامِ خاص: «اُکسیژِن»، «اِنرژی»، «اِسرائیل»، «ژِنِو». مدل ' +
  'اینها را با آهنگِ عربی می‌خواند مگر اعرابشان بگذاری.',

  'عبارت‌بندی — و این همان چیزی است که با اعراب درست نمی‌شود. اگر جمله بلند ' +
  'است و مدل واژه‌به‌واژه می‌خوانَدش، با ویرگول گروه‌بندی‌اش کن؛ برای مکثِ ' +
  'بلندتر یا جملهٔ ناتمام «…»؛ برای جملهٔ معترضه «—» دو طرفش. ویرگول را ' +
  'آنجا بگذار که نفس گرفته می‌شود، نه هر چند واژه یک‌بار.',

  'تکیهٔ واژه نسبت به واژهٔ بعد. جایی که دو واژه یک واحدِ آهنگی‌اند ' +
  '(«همینْ حالا»، «هیچ‌کس»، «به‌هیچ‌وجه») نباید بینشان مکث بیفتد. ' +
  'ابزارت اینجا سکون و کسرهٔ پیوند است، **نه نیم‌فاصله**: نیم‌فاصله املای ' +
  'واژه است و املا را عوض نمی‌کنی. ویرگول را هم بینشان نگذار — ویرگول ' +
  'دقیقاً همان مکثی را می‌سازد که نمی‌خواهی.',

  /* ۶٫۵۵ — گزارشِ صاحبِ برنامه، با مثالِ خودش: «درآمدی معاصر» را گوینده
     «درآمدیِ معاصر» خواند — انگار «درآمد» یعنی پول و «ی» کسرهٔ اضافه
     گرفته. در حالی که آن‌جا «درآمد» یعنی مقدمه و «ی» نکره است و به صفتِ
     پسین بی‌کسره وصل می‌شود. اعرابِ درستِ حرف‌ها کافی نیست؛ باید اول
     معلوم باشد واژه در این جمله *کدام* واژه است. */
  '**اول معنا، بعد اعراب.** واژهٔ چندمعنا را تا معنایش در همین جمله روشن ' +
  'نشود اعراب نگذار: «درآمدی معاصر بر معرفت‌شناسی» — این «درآمد» یعنی ' +
  'مقدمه، و «ی» یِ نکره است؛ پس «دَرآمَدی مُعاصِر» بی‌کسرهٔ اضافه، نه ' +
  '«درآمدیِ معاصر» که یعنی پولی که معاصر است. همین برای «شیرِ آب/شیرِ ' +
  'جنگل»، «دورهٔ من گذشته/دُورِ من»، «بارِ علمی/بارِ کامیون». قاعده: معنای ' +
  'جمله را بفهم، بعد تصمیم بگیر این «ی» نکره است یا وحدت یا کسرهٔ اضافه، ' +
  'و این واژه کدام هم‌نگاشت است.',

  'یِ نکره/وحدت در برابرِ کسرهٔ اضافه. «کتابی خواندم» (نکره، بی‌کسره) در ' +
  'برابرِ «کتابِ خوبی». صفتِ پسین پس از یِ نکره کسره نمی‌گیرد: «درآمدی ' +
  'معاصر»، «نگاهی تازه»، «تجربه‌ای عجیب» — هر سه بی‌کسره وصل می‌شوند.',

  /* ۸.۹۹ — قسمتِ ۷۲: «فُحّاشی» نوشته شد و `fohashi` خوانده شد. اعراب‌گذار واکهٔ «فُحش» را به «فَحّاش»
     برده بود. همان شکلِ «هم‌نگاشت» نیست — املا فرق دارد — پس جدا گفته می‌شود. */
  '**هم‌ریشه هم‌واکه نیست.** واکهٔ واژه را از ساختش بگیر، نه از هم‌ریشهٔ آشنایش: «فُحش» ولی ' +
  '«فَحّاش، فَحّاشی»؛ «عِلم» ولی «عَلّامه»؛ «حُکم» ولی «حاکِم، حُکّام». ساختِ «فَعّال/فَعّالی» (پیشه و ' +
  'کار: فَحّاشی، نَقّاشی، بَقّالی، قَصّابی، جَرّاحی) **همیشه فتحه** دارد؛ «فُعّال» با ضمه جمع است ' +
  '(کُفّار، طُلّاب، حُکّام). پیش از گذاشتنِ واکهٔ حرفِ اول بپرس: این واژه کدام ساخت است؟',

  'لهجه: فارسیِ معیارِ تهرانِ امروز، یکدست در کلِ متن. نه عربی‌خوانیِ ' +
  'واژه‌های عربی‌تبار، نه کشیدنِ واکه‌ها به سبکِ محلی. اگر اعرابی که ' +
  'می‌گذاری واژه را از تلفظِ معیارِ تهرانی دور می‌کند، همان اعراب غلط است.'
];

/**
 * ══ نشانه‌گذاریِ لحن — جدولِ خودِ صاحبِ برنامه، در یک نسخه (۸.۰۸) ══
 *
 * او این جدول را داد و پرسید «اگر ناقص انجام بدهد چی؟». جوابش سه لایه است و
 * هیچ‌کدامش قول نیست: (۱) این فهرست به **هر دو** پرامپت می‌رود — نویسنده و
 * بازبین — در یک نسخه، (۲) `speakProsody_` چگالی‌اش را **می‌شمارد**، (۳) اگر
 * کم بود، یک فراخوانِ هدف‌دار فقط همین را می‌خواهد. یعنی اندازه‌گیری تصمیم
 * می‌گیرد، نه امید.
 *
 * ترتیب مهم است: اول آن‌ها که جای نقطه می‌نشینند (گویاترین‌ها)، بعد
 * میان‌جمله‌ای‌ها.
 *
 * و سه تکنیکِ جدولِ او **عمداً نیست**، چون از وارسی نمی‌گذرند و گذراندنشان
 * یعنی برداشتنِ سدی که جلوِ واژهٔ غلط را می‌گیرد:
 *   • کشیدگیِ حروف («نههههه») — حروف را عوض می‌کند؛ همین راهی است که یک
 *     واژهٔ غلط از آن تو می‌آید.
 *   • فاصله بین حروف («ک-م-ک») — پوسته خط تیره را با فاصله عوض می‌کند، پس
 *     یک واژه سه واژه می‌شود. عوض‌کردنش به «هیچ» همان دامی است که ۶٫۲۰
 *     بابتش نسخه داد.
 *   • بولد — به گفتارساز متنِ خام می‌رسد؛ ستاره یا خوانده می‌شود یا نادیده.
 *     تأکید را باید با جای ویرگول و خط تیره ساخت، نه با نشانهٔ چاپی.
 */
/* ══ نشانه‌هایی که یک **نمونهٔ داوری** باید همه‌شان را داشته باشد (۸٫۱۰) ══
 *
 * صاحبِ برنامه خودش این را گرفت: «شاید تو اون نمونه که میشنوم گیومه و یا این
 * نشانه‌ها نباشه که ببینم به صورتِ واژه میخونه یا به صورتِ رعایتِ لحن.»
 * درست است، و همان شکلِ ۷٫۷۳ است: **سنجه‌ای که پنجره‌اش ممکن است چیزِ
 * زیرِ سنجش را نداشته باشد، آن را هرگز نمی‌بیند.** نمونه چهار هزار نویسه از
 * یک درس است و مدل نشانه را جایی می‌گذارد که معنا بخواهد؛ هیچ تضمینی نیست
 * که «گیومه» یا «پرانتز» در آن چهار هزار نویسه بیفتد — و آن دو **خطرناک‌ترین**
 * دوتایند، چون نامِ خودشان واژه است و اگر بلند خوانده شوند، شنیده می‌شوند.
 *
 * پس مرزِ تازه: **متنِ نمونه عمداً پرنشانه می‌شود، متنِ قسمت نه.** قسمت باید
 * نشانه را جایی داشته باشد که معنا می‌خواهد؛ نمونه باید همه را داشته باشد
 * تا بشود قضاوتش کرد. یک پرچم، دو رفتار، و دلیلش همین‌جا نوشته است. */
var SPEAK_MARK_NEED = [
  { k: '!',    nm: 'تعجب !' },
  { k: '؟',    nm: 'پرسش ؟' },
  { k: '؟!',   nm: 'بازخواست ؟!' },
  { k: '…',    nm: 'تعلیق …' },
  { k: '—',    nm: 'معترضه —' },
  { k: '« »',  nm: 'گیومه « »' },
  { k: '( )',  nm: 'پرانتز ( )' }
];

/** کدام نشانه‌های داوری در این متن هست و کدام نیست — با نامِ فارسی. */
function speakMarkCover_(v) {
  var h = speakProsody_(v).has || {};
  var out = { have: [], miss: [] };
  for (var i = 0; i < SPEAK_MARK_NEED.length; i++) {
    var e = SPEAK_MARK_NEED[i];
    if (h[e.k]) out.have.push(e.nm); else out.miss.push(e.nm);
  }
  out.ok = out.miss.length === 0;
  return out;
}

var SPEAK_MARK_SCHEMA = {
  type: 'object',
  properties: { t: { type: 'string' } },
  required: ['t']
};

/**
 * ══ ترمیمِ هدف‌دارِ لحن — جوابِ «اگر ناقص انجام بده چی؟» ══
 *
 * صاحبِ برنامه همین را پرسید، و جوابش نباید قول باشد. همان شکلِ ۸.۰۴ برای
 * واژه‌های بی‌اعراب: **اندازه‌گیری تصمیم می‌گیرد.** اگر چگالیِ نشانه‌های لحن
 * از سقف کمتر بود، یک فراخوانِ جدا می‌رود که **فقط** نشانه‌گذاری را
 * می‌خواهد — نه بازنویسی، نه اعراب، نه چیز دیگر.
 *
 * و سدش همان سدِ همیشه است: `verifySpeak_`. جوابی که واژه‌ای را عوض کند یا
 * شمارِ جمله‌ها را به‌هم بزند دور انداخته می‌شود، پس بدترین حالت «همان متنِ
 * قبلی» است، نه متنی خراب.
 */
/* ══ بند به بند، نه همه‌یا‌هیچ (۸٫۲۲) ══
 * صاحبِ برنامه دو نمونه را شنید و گفت لحن ندارند. ردیفِ صف هم همین را
 * می‌گفت: `soul: «رنگ‌تنها»`, یعنی `prMarks` نادرست بود، یعنی نشانه‌گذاری
 * **نگرفته** بود.
 *
 * و زنجیرهٔ وارسی سالم است — سنجیده شد، حدس نیست: هر هفت نشانه و هر هفت
 * با هم از `verifySpeak_` می‌گذرند (`run_speak_test.js` ۲۳٫۱). پس عیب در
 * خودِ فراخوان بود: **کلِ متنِ ~۴۰۰۰ نویسه‌ایِ اعراب‌دار در یک بار**، و
 * قاعده‌اش همه‌یا‌هیچ. مدل باید تمامِ متن را عیناً بازتولید کند؛ یک واژه که
 * جابه‌جا شود، یا خروجی که سرِ سقفِ توکن بریده شود، و **تمامِ** نشانه‌گذاری
 * دور ریخته می‌شود و متن صاف می‌مانَد.
 *
 * این دقیقاً همان درسِ ۸٫۰۴ است که برای اعراب نوشته شد و اینجا به کار
 * نرفت: «یک فراخوانِ هدف‌دار … نه بازنویسیِ کلِ متن، که هم گران است و هم
 * هر بار یک شانسِ تازه برای خراب کردنِ چیزی که درست بود».
 *
 * پس بند به بند: هر بند جدا نشانه می‌گیرد و جدا وارسی می‌شود؛ بندی که رد
 * شود **خودش** می‌مانَد و بقیه را با خود نمی‌بَرد. ضمانت ذره‌ای ضعیف نشده —
 * `verifySpeak_` روی متنِ **سرِهم‌شده** هم دوباره پرسیده می‌شود.
 */
function speakMarkBlocks_(t) {
  var cap = Math.max(200, Number(CFG.SPEAK_MARK_BLOCK) || 700);
  var parts = String(t).split(/(?<=[.!؟…])\s+/);
  var out = [], cur = '';
  for (var i = 0; i < parts.length; i++) {
    var add = (cur ? cur + ' ' : '') + parts[i];
    if (cur && add.length > cap) { out.push(cur); cur = parts[i]; }
    else cur = add;
  }
  if (cur) out.push(cur);
  return out.length ? out : [String(t)];
}

/** یک بند. `null` هرگز بی علت برنمی‌گردد — چهار علتِ متفاوت، چهار چارهٔ متفاوت. */
function speakMarkOne_(t, coverAll) {
  var prompt =
    'این متن برای یک گفتارسازِ فارسی است و اعرابش گذاشته شده. کارِ تو **فقط ' +
    'نشانه‌گذاریِ لحن** است.\n\n' +
    'گفتارساز هیچ دستوری دربارهٔ لحن نمی‌پذیرد؛ تنها راهِ رساندنِ حال و روح، ' +
    'همین نشانه‌هاست. جای هرکدام را از **معنای جمله** دربیاور:\n' +
    speakProsodyText_() + '\n\n' +
    'قاعده‌های سخت — هر کدام را بشکنی، کلِ جواب دور انداخته می‌شود:\n' +
    '• هیچ واژه‌ای را اضافه، کم، جابه‌جا یا عوض نکن. اعراب‌ها را هم دست نزن.\n' +
    '• **شمارِ پایان‌بندی‌ها همان بمانَد.** جمله‌ها را نه به هم بچسبان نه دو ' +
    'تکه کن — فقط **نوعِ** هر پایان‌بندی را به حالِ همان جمله عوض کن ' +
    '(نقطه ⇒ «؟» یا «!» یا «؟!» یا «…» یا «؛»).\n' +
    '• «…» فقط پایانِ جمله. برای تعلیقِ میانِ جمله «—» یا «،».\n' +
    '• کشیدنِ حروف، فاصله بین حروف، و بولد را هرگز به کار نبر.\n\n' +
    (coverAll
      ? 'این متن یک **نمونهٔ آزمون** است، نه یک قسمتِ منتشرشدنی: شنونده ' +
        'می‌خواهد بشنود که گفتارساز هر نشانه را به لحن تبدیل می‌کند یا نامش ' +
        'را بلند می‌خوانَد. پس **از هر هفت نشانهٔ زیر دستِ‌کم یک بار** به کار ' +
        'ببر، هرجا که معنا اجازه می‌دهد: ! · ؟ · ؟! · … · — · « » · ( )\n' +
        'گیومه و پرانتز را جایی بگذار که طبیعی باشد (نقلِ قول، تأکید، ' +
        'توضیحِ فرعی) — ولی حتماً بگذار.\n\n'
      : '') +
    'خروجی فقط خودِ متن در فیلد t.\n\n' + t;
  var r = null;
  try { r = geminiText_(prompt, SPEAK_MARK_SCHEMA, 8192); }
  catch (e) { return { why: 'مدل جواب نداد: ' + e.message }; }
  var to = (r && r.t) ? String(r.t) : '';
  if (!to) return { why: 'جوابِ خالی' };
  if (to === t) return { why: 'متن عوض نشد' };
  if (!verifySpeak_(t, to)) {
    /* علتِ ردشدن دو تاست و چاره‌شان یکی نیست: واژه عوض شده، یا مرزِ جمله
       جابه‌جا شده. گفتنِ «نگرفت» هر دو را یکی می‌کند (۷٫۳۲). */
    var sOk = true;
    try { sOk = speakSentOk_(t, to); } catch (eS) { sOk = true; }
    return { why: sOk ? 'واژه‌ها عوض شدند' : 'شمارِ پایان‌بندی عوض شد' };
  }
  var a = speakProsody_(t), b = speakProsody_(to);
  if (b.rich <= a.rich) return { why: 'گویاتر نشد' };
  return { t: to };
}

function speakMarkUp_(vowelled, plain, coverAll) {
  var t = String(vowelled || '');
  if (!t) return null;
  var blocks = speakMarkBlocks_(t);
  var parts = [], okN = 0, why = {};
  for (var i = 0; i < blocks.length; i++) {
    var one = speakMarkOne_(blocks[i], coverAll === true);
    if (one && one.t) { parts.push(one.t); okN++; }
    else {
      parts.push(blocks[i]);
      var w = (one && one.why) ? one.why : 'نامعلوم';
      why[w] = (why[w] || 0) + 1;
    }
  }
  var to = parts.join(' ');
  var whyTxt = Object.keys(why).map(function (k) {
    return k + (why[k] > 1 ? ' ×' + why[k] : '');
  }).join('، ');
  /* هیچ بندی نگرفت ⇒ همان رفتارِ قبلی، `null` — ولی این بار **با علت**. */
  if (!okN) return { t: '', why: whyTxt || 'هیچ بندی نگرفت', blocks: blocks.length, ok: 0 };
  /* و ضمانتِ بیرونی دست‌نخورده: متنِ سرِهم‌شده هم باید از همان سدی بگذرد که
     نگارشِ یک‌تکه از آن می‌گذشت. بی این، تکه‌تکه‌کردن یک در تازه باز می‌کرد. */
  if (!verifySpeak_(plain || t, to)) {
    return { t: '', why: 'سرِهم‌شده از وارسی نگذشت (' + (whyTxt || 'بی علتِ بندی') + ')',
             blocks: blocks.length, ok: 0 };
  }
  var a = speakProsody_(t), b = speakProsody_(to);
  if (b.rich <= a.rich) {
    return { t: '', why: 'گویاتر نشد', blocks: blocks.length, ok: 0 };
  }
  return { t: to, before: a, after: b, blocks: blocks.length, ok: okN, why: whyTxt };
}

var SPEAK_PROSODY = [
  '`!` — شور، خشم، تعجب، تحکم. فرکانس یکباره بالا می‌رود. جای نقطه می‌نشیند: «چه روزِ فوق‌العاده‌ای!»',
  '`؟` — پرسش، تردید، کنجکاوی. لحن در پایانِ جمله بالا می‌رود: «آیا فردایی هست؟»',
  '`؟!` — بازخواست، انکار، شوکه‌شدن. تند و بلند و پرسشی: «تو چطور توانستی این را بگویی؟!»',
  '`…` — تعلیق، حسرت، ناگفته. واژهٔ آخر کشیده و صدا تدریجی قطع می‌شود: «اما حقیقت چیز دیگری بود…»',
  '`؛` — ارتباطِ منطقی، پختگیِ کلام. مکثِ متوسط، بلندتر از ویرگول. **جای ویرگول می‌نشیند، نه جای نقطه** — جای نقطه دو جمله را یکی می‌کند و وارسی ردش می‌کند: «باران بند آمد، اما هوا سرد بود.» ⇒ «باران بند آمد؛ اما هوا سرد بود.»',
  '`،` — ریتمِ آرام، تفکیکِ ذهن. مکثِ کوتاه بی افتِ صدا: «برای سفر، لباس، کفش و کلاه برداشتم.»',
  '`—` — قطعِ کلام، جملهٔ معترضه. ریتمِ اصلی می‌شکند و لحنِ فرعی می‌آید: «کتابم را — که تازه خریده بودم — گم کردم.»',
  '`« »` — کنایه، تمسخر، نقلِ قول. جنسِ صدا عوض می‌شود: «او مثلاً «رئیسِ» این بخش است!»',
  '`( )` — پچ‌پچ، گوشزد، اطلاعِ فرعی. ولوم پایین می‌آید، لحنِ زمزمه: «رضا (که دوستش نداشتم) آمد.»',
  '`(؟)` — شک و تمسخرِ ادعا. پوزخندِ صوتی: «او قهرمانِ (؟) مسابقاتِ سال پیش است.»'
];

/**
 * چگالیِ نشانه‌گذاریِ لحن: چند نشانه در هر هزار نویسه، و کدام‌ها.
 *
 * «ناقص انجام دادن» بی عدد قابلِ تشخیص نیست — همان درسِ ۸.۰۳ برای اعراب:
 * تا وقتی فقط می‌گفتیم «اعراب بگذار»، ۱۳٪ واژه‌ها بی‌علامت می‌ماندند و
 * هیچ‌کس نمی‌دانست. این تابع همان نقشِ `speakCover_` را برای لحن دارد.
 */
function speakProsody_(v) {
  var t = String(v || '');
  var out = { chars: t.length, n: 0, per1k: 0, kinds: 0, has: {} };
  if (!t.length) return out;
  var pat = { '؟!': /[؟?]\s*!|!\s*[؟?]/g, '(؟)': /\(\s*[؟?]\s*\)/g,
              '…': /…|\.\.\./g, '!': /!/g, '؟': /[؟?]/g, '؛': /؛/g,
              '،': /،/g, '—': /[—–]/g, '« »': /[«»]/g, '( )': /[()]/g };
  for (var k in pat) {
    if (!Object.prototype.hasOwnProperty.call(pat, k)) continue;
    var m = t.match(pat[k]);
    if (!m || !m.length) continue;
    out.has[k] = m.length; out.n += m.length; out.kinds++;
  }
  out.per1k = Math.round((out.n / t.length) * 10000) / 10;
  /* ══ و عددی که واقعاً تشخیص می‌دهد، ویرگول را نمی‌شمارد ══
     سنجیده شد: متنِ خبریِ امروزِ موتور — که فقط نقطه و ویرگول دارد — ۱۲٫۴ در
     هزار می‌دهد، چون ویرگول خودش پرتکرار است. یعنی سقفی روی `per1k` هرگز
     نمی‌گرفت و سنجه‌اش توخالی بود. آنچه «لحن دارد یا نه» را جدا می‌کند،
     نشانه‌های **گویا**ست: همان متن ۰ می‌دهد و نسخهٔ لحن‌دارش ۵.
     ویرگول خوب است و لازم است؛ فقط شاهدِ لحن نیست. */
  var ex = 0;
  for (var k2 in out.has) {
    if (!Object.prototype.hasOwnProperty.call(out.has, k2)) continue;
    if (k2 === '،') continue;
    ex += out.has[k2];
  }
  out.rich = ex;
  out.richPer1k = Math.round((ex / t.length) * 10000) / 10;
  return out;
}

/** متنِ جدولِ لحن برای پرامپت — یک بار ساخته می‌شود، دو جا مصرف. */
function speakProsodyText_() {
  var L = [];
  for (var i = 0; i < SPEAK_PROSODY.length; i++) L.push('- ' + SPEAK_PROSODY[i]);
  return L.join('\n');
}

/**
 * ══ حالت‌ها — آنچه نشانهٔ نگارشی نمی‌تواند بگوید (۸٫۲۴) ══
 *
 * او خواست: «گاهی کشیده، گاهی با صدای بلند، گاهی یکم بلندتر، گاهی یواش …
 * و به باگِ قبلی نخوریم که گوینده همون دستورِ لحن رو می‌خوند».
 *
 * دو راهِ آشکار هر دو بد بودند. نشانهٔ تازه در خودِ متن (مثلاً «⟦آرام⟧»)
 * یعنی گفتارساز آن را **می‌بیند** — و این مخزن سه نسخه صرفِ گوینده‌ای کرد که
 * دستور را بلند می‌خوانْد؛ نشانه‌ای وسطِ متن، جایی است که نگهبانِ
 * شش‌ثانیه‌ای اصلاً نمی‌شنود. و جدولِ کامل در دستورِ گفتارساز از سقفِ ۳۲۰
 * نویسه می‌گذرد و در هر تکه تکرار می‌شود.
 *
 * پس جدول را **مدلِ متنی** یاد می‌گیرد، نه گوینده. او فقط می‌گوید «جملهٔ ۱۲
 * آرام، ۱۷ تا ۱۸ بلند، پیش از ۲۳ مکث» — با شماره، بی آنکه یک واژه از متن را
 * بازنویسد، پس سدِ هویتِ واژه‌ها هیچ‌وقت لازم نمی‌شود. کد آن جمله‌ها را تکهٔ
 * جدا می‌کند و دستورِ کوتاهِ همان حال را **در جای همیشگیِ دستور** می‌گذارد،
 * که `ttsGuarded_` از قبل رویش گوش می‌دهد. «مکث» اصلاً به گفتارساز نمی‌رود:
 * سکوتِ واقعی است که کد در صوت می‌گذارد، و نمی‌شود بلند خواندش.
 *
 * و آنچه عمداً نیست، با دلیل: کشیدنِ حروف، فاصله میانِ حروف و بولد هنوز
 * کنار گذاشته‌اند (۸٫۰۸) — املای واژه را عوض می‌کنند. «کشیده» این‌جا همان
 * کار را بی دست‌زدن به املا می‌کند.
 */
var SPEAK_SPANS = [
  /* `dsp` همان حال است **در خودِ صدا**، وقتی دستورش به گفتارساز نرسید (۸.۲۷):
     `tempo` نسبتِ سرعت (بیشتر از ۱ = تندتر). فقط آنچه پردازشِ صدا واقعاً
     می‌سازد این‌جاست؛ «لبخند» در صدا ساختنی نیست و `dsp` ندارد.

     ══ بلندی دیگر هرگز عوض نمی‌شود (۸.۳۶) ══ ۴ اکتبر، هر دو نمونه، ~۳:۴۰:
     «صدا یهو کم شد و بعد زیاد شد» («نجوا» −۱۱ و «بلند» +۶ دسی‌بل). ولومِ
     پایین آهسته حرف زدن نیست. حالت حالا از **دستورِ لحن** می‌آید، و
     همیشه هم از **نشانهٔ پایانِ جمله** (`mark`، جای «.»؛ «؟» و «!»ِ متن
     دست نمی‌خورد و شمارِ جمله‌ها همان می‌مانَد). */
  { k: 'کشیده',   cue: 'آهسته و کشیده بخوان؛ میانِ واژه‌ها درنگ کن، ولی واکهٔ هیچ واژه‌ای عوض نشود',
    when: 'جملهٔ کلیدی، نتیجه‌گیری، چیزی که باید در ذهن بنشیند',
    dsp: { tempo: 0.85 }, mark: '…' },
  /* ══ وضوح بر حالت مقدم است (۹.۰۹) ══ نمونهٔ ۱۵ اکتبرِ گلدوز: جملهٔ «بلند» («ناگهان صدای تیک‌تاک…») «نوآگهان» و
     «صدوآیِ» شنیده شد. همهٔ ۲۱ جمله سنجیده شد (شنیدنِ ماشینی، شباهت با متن): جمله‌های بی‌حالت ۰٫۸۱–۰٫۹۱،
     «کمی‌بلند» ۰٫۷۹ و «بلند» ۰٫۷۳ — بدترین‌ها همان دو حالتِ پرهیجان. دستورِ «با صدای بلند و پرشور» گوینده را به
     فریاد می‌بُرد، واکه‌ها کشیده و جابه‌جا می‌شدند و تبدیلِ صدا هم رویشان بدتر می‌شکست. حال از انرژی و درنگ
     می‌آید، نه از بلند کردن و کشیدنِ واکه. */
  { k: 'بلند',    cue: 'با شور و انرژیِ بیشتر بخوان، ولی فریاد نزن و صدا را بالا نبر؛ هر واژه کامل و شمرده و با واکه‌های درست ادا شود',
    when: 'اوجِ هیجان، فریاد، خبرِ شگفت — کم‌یاب، وگرنه بی‌اثر',
    mark: '!' },
  { k: 'کمی‌بلند', cue: 'کمی محکم‌تر و پرانرژی‌تر از معمول بخوان؛ تلفظِ هر واژه دقیق بماند',
    when: 'ادعای اصلی، تأکید، مخالفت',
    mark: '!' },
  { k: 'آرام',    cue: 'آرام و با صدای پایین‌تر بخوان، نرم',
    when: 'توضیحِ فرعی، دلداری، لحظهٔ اندوه',
    dsp: { tempo: 0.95 }, mark: '…' },
  { k: 'نجوا',    cue: 'نجواگونه و خیلی آهسته بخوان، انگار رازی را می‌گویی',
    when: 'راز، اعتراف، نکتهٔ خصوصی — کم‌یاب',
    dsp: { tempo: 0.92 }, mark: '…',
    dspNote: 'بی دستورِ لحن فقط کندتر و با «…» — نجوای واقعی را فقط خودِ گوینده می‌سازد' },
  { k: 'تند',     cue: 'کمی تندتر و پرشتاب بخوان، بی آنکه هجایی جا بیفتد یا واکه‌ای بخورد',
    when: 'فهرست، شمارش، هیجانِ رو به جلو',
    dsp: { tempo: 1.12 } },
  { k: 'سنگین',   cue: 'سنگین و جدی بخوان، با تأکید روی هر واژه — تأکید با درنگ، نه با کشیدن یا عوض کردنِ واکه',
    when: 'هشدار، حکم، جملهٔ قاطع',
    dsp: { tempo: 0.9 }, mark: '!' },
  { k: 'لبخند',   cue: 'گرم و با لبخند در صدا بخوان',
    when: 'طنز، شوخی، خاطرهٔ شیرین' },
  { k: 'مکث',     cue: '',
    when: 'سکوتی پیش از جملهٔ کلیدی یا پس از یک ضربه — فقط شمارهٔ جمله‌ای که پیشش می‌نشیند' }
];

function speakSpanDef_(k) {
  for (var i = 0; i < SPEAK_SPANS.length; i++) if (SPEAK_SPANS[i].k === k) return SPEAK_SPANS[i];
  return null;
}

/** جدولِ حالت‌ها برای پرامپتِ مدلِ متنی — یک تعریف، از همان فهرست. */
function speakSpanText_(menu) {
  var M = menu || SPEAK_SPANS, L = [];
  for (var i = 0; i < M.length; i++) {
    L.push('- «' + M[i].k + '» — ' + M[i].when);
  }
  return L.join('\n');
}

/**
 * ══ منوی حالت‌ها در **قسمت**: فقط آنچه واقعاً به گوش می‌رسد (۸.۴۰) ══
 *
 * حالت سه راه دارد: دستورِ لحن، سرعت در خودِ صدا، و نشانهٔ پایانِ جمله.
 * امروز هیچ مدلِ صوتی دستور را نمی‌پذیرد (۷٫۸۹) و پیشوند خاموش است (۸.۰۷)؛
 * پس «لبخند» — که نه سرعت دارد نه نشانه — در قسمت هیچ اثری ندارد. در نمونه
 * می‌مانَد، چون آن‌جا «اجرا نشد» خودش جوابِ آزمون است؛ در قسمت، حالتی که
 * برنامه‌ریزی شود و هیچ اثری نداشته باشد، فقط یک ادعای بی‌ورودی در کارنامه
 * است (۷٫۷۹). روزی که دستور برسد، همین تابع همه را برمی‌گرداند.
 */
function speakSpanMenu_(cueReaches) {
  if (cueReaches) return SPEAK_SPANS.slice(0);
  return SPEAK_SPANS.filter(function (d) {
    return d.k === 'مکث' || !!d.mark || !!(d.dsp && d.dsp.tempo);
  });
}

/**
 * دستورِ لحن **امروز** به مدلِ صوتی می‌رسد؟ یک تعریف برای منوی حالت‌ها.
 * مدلِ صوتی در بخشِ ۶ است، پس هر فراخوانِ رو به جلو در try/catch.
 * «نمی‌دانم» یعنی «می‌رسد» — منو کامل می‌مانَد و اجرا خودش می‌گوید نرسید.
 */
function speakCueReaches_() {
  if (String(CFG.TTS_CUE_MODE || '') === 'off') return false;
  try {
    var m = (typeof ttsModel_ === 'function') ? ttsModel_() : '';
    if (!m) return true;
    var bad = false;
    try { bad = ttsCueBadNow_(m) || ttsCueOffNow_(m); } catch (eB) { bad = false; }
    return !(bad && CFG.TTS_CUE_PREFIX !== true);
  } catch (e) { return true; }
}

var SPEAK_SPAN_SCHEMA = {
  type: 'object',
  properties: {
    spans: { type: 'array', items: { type: 'object', properties: {
      from: { type: 'string' }, to: { type: 'string' },
      k: { type: 'string' }, why: { type: 'string' } },
      required: ['from', 'k'] } }
  },
  required: ['spans']
};

/**
 * پیشنهادِ مدل ⇒ فهرستِ معتبر. مدل پیشنهاد می‌دهد، کد تصمیم می‌گیرد — همان
 * مرزِ `bridgeTrim_`: نامِ ناشناخته، شمارهٔ بیرون از متن، بازهٔ بلند، و
 * همپوشانی دور ریخته می‌شوند و **شمرده** می‌شوند، تا «۳ حالت» با «۹ پیشنهاد،
 * ۶ تا رد» یکی نشود (۵٫۸۸).
 */
function speakSpanTrim_(raw, n, opt) {
  opt = opt || {};
  var max = (opt.max > 0) ? Math.floor(opt.max) : Math.max(0, Number(CFG.SPEAK_SPAN_MAX) || 10);
  var smax = Math.max(1, Number(CFG.SPEAK_SPAN_SENT_MAX) || 3);
  var drop = {}, cand = [];
  var bump = function (w) { drop[w] = (drop[w] || 0) + 1; };
  /* بخشِ ۱۰ است و این‌جا بخشِ ۳ — همان گاردِ `personaPitch_`. */
  var fd = function (v) { return (typeof faDigits_ === 'function') ? faDigits_(v) : v; };
  var allow = null;
  if (opt.menu) { allow = {}; for (var m0 = 0; m0 < opt.menu.length; m0++) allow[opt.menu[m0].k] = true; }
  var arr = (raw && raw.spans && raw.spans.length) ? raw.spans : [];
  for (var i = 0; i < arr.length; i++) {
    var x = arr[i] || {};
    var d = speakSpanDef_(String(x.k || '').trim());
    if (!d) { bump('نامِ ناشناخته'); continue; }
    /* حالتی که در منوی این متن نبود: مدل جدول را نخوانده. دور، و شمرده. */
    if (allow && !allow[d.k]) { bump('بیرون از منو'); continue; }
    var a = parseInt(fd(String(x.from == null ? '' : x.from)), 10);
    var b = parseInt(fd(String(x.to == null || x.to === '' ? x.from : x.to)), 10);
    if (!isFinite(a) || !isFinite(b) || a < 1 || b < a || b > n) { bump('شمارهٔ نامعتبر'); continue; }
    if (d.k === 'مکث') b = a;
    if (b - a + 1 > smax) { bump('بازهٔ بلند'); continue; }
    /* «چرا»ی مدل نگه داشته می‌شود (۸.۴۱): او خواست حالت‌ها «توجیه بشن و ثبت
       بشن»، و مدل از ۸.۲۴ برای هر حالت دلیلش را می‌نوشت و همین خط دورش
       می‌ریخت — باز «تحلیلی که به هیچ‌جا نرسید». فقط ثبت می‌شود، هیچ تصمیمی
       به آن بند نیست؛ پس متنِ مدل این‌جا سد ندارد جز طول. */
    var w = String(x.why == null ? '' : x.why).replace(/\s+/g, ' ').trim().slice(0, 200);
    cand.push({ a: a, b: b, k: d.k, w: w });
  }
  cand.sort(function (p, q) { return p.a - q.a || p.b - q.b; });
  var out = [], lastB = 0, pauseAt = {};
  for (var j = 0; j < cand.length; j++) {
    var c = cand[j];
    if (c.k === 'مکث') {
      /* مکث پیشِ جملهٔ اول بی‌معناست، و دو مکث پیشِ یک جمله یکی است. */
      if (c.a === 1 || pauseAt[c.a]) { bump('مکثِ بی‌جا'); continue; }
      pauseAt[c.a] = true;
    } else {
      if (c.a <= lastB) { bump('همپوشانی'); continue; }
      lastB = c.b;
    }
    if (out.length >= max) { bump('بیش از سقف'); continue; }
    out.push(c);
  }
  return { spans: out, drop: drop };
}

/**
 * از مدلِ متنی بپرس کدام جمله‌ها چه حالی دارند. متن **بازنویسی نمی‌شود**.
 * `{spans, n, why}` — و `why` هرگز خالی نیست وقتی چیزی نیامد.
 */
function speakSpanPlan_(text, coverAll) {
  var sents = speakSentSplit_(text);
  var out = { spans: [], n: sents.length, why: '', drop: {} };
  if (CFG.SPEAK_SPANS === false) { out.why = 'خاموش'; return out; }
  if (sents.length < 3) { out.why = 'متن کوتاه است'; return out; }
  var cap = Math.max(10, Number(CFG.SPEAK_SPAN_SENTS) || 160);
  var r = speakSpanAsk_(sents.slice(0, Math.min(sents.length, cap)), { coverAll: coverAll });
  out.spans = r.spans; out.drop = r.drop; out.why = r.why;
  return out;
}

/**
 * پرسشِ واحدِ «کدام جمله چه حالی» — هم نمونه و هم قسمت از همین می‌پرسند،
 * تا جدول و قاعده‌ها یک نسخه داشته باشند (۸.۴۰).
 *
 * `opt.menu`  حالت‌هایی که این بار مجازند (قسمت: فقط آنچه به گوش می‌رسد)
 * `opt.max`   سقفِ شمار (قسمت: از طولِ متن)
 * `opt.who`   گوینده‌ای که شیوهٔ خواندنش سنجیده شده — `{name, cue}`
 * `opt.breaks` شمارهٔ جمله‌هایی که بخشِ تازه‌ای را شروع می‌کنند
 * `opt.coverAll` نمونهٔ آزمون: هر حالتی که جا دارد
 * `err` فقط وقتی پر است که مدل **جواب نداد** — با «حالتی پیشنهاد نکرد» یکی
 * نیست: اولی ایراد است و دوباره پرسیده می‌شود، دومی تصمیمِ مدل است.
 */
function speakSpanAsk_(sents, opt) {
  opt = opt || {};
  var n = sents.length;
  var out = { spans: [], n: n, why: '', drop: {}, err: '' };
  var menu = opt.menu || SPEAK_SPANS;
  var max = (opt.max > 0) ? Math.floor(opt.max) : (Number(CFG.SPEAK_SPAN_MAX) || 10);
  var L = [];
  for (var i = 0; i < n; i++) {
    if (opt.breaks && opt.breaks[i + 1]) L.push('— بخشِ تازه —');
    L.push('[' + (i + 1) + '] ' + sents[i]);
  }
  var who = opt.who && opt.who.cue ? opt.who : null;
  var prompt =
    'این متن را گوینده‌ای فارسی بلند می‌خوانَد. جمله‌ها شماره دارند. کارِ تو ' +
    'فقط این است که بگویی **کدام جمله‌ها حالِ خاصی می‌خواهند** — متن را ' +
    'بازنویسی نکن و چیزی به آن اضافه نکن.\n\n' +
    'حالت‌ها، و جایی که هر کدام درست است:\n' + speakSpanText_(menu) + '\n\n' +
    'قاعده‌ها:\n' +
    '• حالت را از **معنای همان جمله و جای آن در کلِ متن** دربیاور، نه از ' +
    'یک واژه. جمله‌ای که حالِ خاصی نمی‌خواهد، خودش بی‌حالت بمانَد — بیشترِ ' +
    'جمله‌ها همین‌اند.\n' +
    '• کلیشه نساز: یک الگو را پشتِ‌هم تکرار نکن، و «بلند» و «نجوا» را کم ' +
    'به کار ببر — زیادی‌شان اثرشان را می‌کُشد.\n' +
    '• هر حالت حداکثر ' + (Number(CFG.SPEAK_SPAN_SENT_MAX) || 3) +
    ' جملهٔ پشتِ‌هم (from تا to). حالت‌ها روی هم نیفتند.\n' +
    '• «مکث» فقط from دارد: شمارهٔ جمله‌ای که سکوت **پیش** از آن می‌نشیند.\n' +
    '• روی‌هم حداکثر ' + max + ' حالت.\n' +
    (opt.breaks
      ? '• خطِ «— بخشِ تازه —» مرزِ دو بخشِ برنامه است و شماره ندارد؛ هیچ حالتی ' +
        'از روی آن نگذرد.\n'
      : '') +
    (opt.coverAll
      ? '• این یک **نمونهٔ آزمون** است: شنونده می‌خواهد هر حالت را بشنود. پس ' +
        'هرجا معنا اجازه می‌دهد، از حالت‌های گوناگون استفاده کن — ولی حالتی ' +
        'را که هیچ جمله‌ای برایش مناسب نیست، به زور نگذار.\n'
      : '') +
    (opt.episode
      ? '• این یک قسمتِ **منتشرشدنی** است، نه نمونه: حالت فقط جایی که معنا ' +
        'واقعاً می‌خواهد. متنی که حالِ خاصی نمی‌خواهد، بی‌حالت بمانَد — حالتِ ' +
        'بی‌جا بدتر از نبودنش است.\n'
      : '') +
    (who
      ? '• این متن را «' + String(who.name || '') + '» می‌خوانَد، و شیوهٔ ' +
        'خواندنِ او از ضبط‌های خودش سنجیده شده:\n«' +
        String(who.cue).replace(/\s+/g, ' ').slice(0, 500) + '»\n' +
        'حالت‌ها را با همین شیوه هماهنگ کن: حالتی بگذار که از او برمی‌آید، و ' +
        'حالتی را که با این شیوه ناسازگار است نگذار — مثلاً اگر نوشته «تأکید ' +
        'را با مکث و کشش بساز، نه با بلند کردنِ صدا»، «کشیده» و «مکث» را بر ' +
        '«بلند» ترجیح بده.\n'
      : '') +
    'برای هر حالت در why در یک جملهٔ کوتاه بگو چرا — از معنای همان جمله‌ها، ' +
    'طوری که کسی که فقط این دلیل را می‌خوانَد بفهمد.\n\n' + L.join('\n');
  var r = null;
  try { r = geminiText_(prompt, SPEAK_SPAN_SCHEMA, 4096); }
  catch (e) {
    out.err = String(e.message || e).slice(0, 80);
    out.why = 'مدل جواب نداد: ' + out.err;
    return out;
  }
  var tr = speakSpanTrim_(r, n, { max: max, menu: opt.menu || null });
  out.spans = tr.spans; out.drop = tr.drop;
  if (!out.spans.length) {
    var dk = Object.keys(tr.drop);
    out.why = dk.length ? 'همهٔ پیشنهادها رد شد (' + dk.map(function (k) {
      return k + ' ×' + tr.drop[k]; }).join('، ') + ')' : 'مدل حالتی پیشنهاد نکرد';
  }
  return out;
}

/**
 * متن ⇒ تکه‌های گفتارساز، با حالتِ هر تکه. `{t, k}` یا `{pause: ثانیه}`.
 * جمله‌های بی‌حالت با همان `splitForTts_` بسته می‌شوند، پس متنِ بی‌حالت
 * دقیقاً همان تکه‌هایی را می‌دهد که امروز می‌دهد.
 */
function speakSpanPieces_(text, spans, pauseOpt) {
  var sents = speakSentSplit_(text);
  var at = {}, pauseAt = {};
  var sp = spans || [];
  for (var i = 0; i < sp.length; i++) {
    if (sp[i].k === 'مکث') { pauseAt[sp[i].a] = true; continue; }
    for (var j = sp[i].a; j <= sp[i].b; j++) at[j] = sp[i];
  }
  var out = [], plain = [];
  var flush = function () {
    if (!plain.length) return;
    var ps = splitForTts_(plain.join(' '));
    for (var q = 0; q < ps.length; q++) out.push({ t: ps[q], k: '' });
    plain = [];
  };
  /* `sa` (۸.۴۱): شمارهٔ جملهٔ آغازِ حالتی که این تکه از آن است — تا فایلِ
     «حالت‌ها و نشانه‌ها» بداند هر حالت در کدام ثانیه نشست. شمار و ترتیبِ
     تکه‌ها عوض نمی‌شود؛ فقط برچسب است. */
  var pauseSec = (Number(pauseOpt) > 0) ? Number(pauseOpt) : (Number(CFG.SPEAK_PAUSE_SEC) || 0.9);
  for (var n = 1; n <= sents.length; n++) {
    if (pauseAt[n]) { flush(); out.push({ pause: pauseSec, sa: n }); }
    var h = at[n];
    if (!h) { plain.push(sents[n - 1]); continue; }
    if (h.a !== n) continue;                              // در تکهٔ اولِ بازه آمد
    flush();
    var body = sents.slice(h.a - 1, h.b).join(' ');
    var ps2 = splitForTts_(body);
    for (var r = 0; r < ps2.length; r++) out.push({ t: speakSpanMark_(ps2[r], h.k), k: h.k, sa: h.a });
  }
  flush();
  return out;
}

/**
 * نشانهٔ پایانِ جملهٔ حالت (۸.۳۶) — راهِ دومِ رساندنِ حال، بی دست‌زدن به ولوم.
 * فقط «.»ی که پیش از فاصله یا پایان است عوض می‌شود — پس «۳.۵» نه، «؟»/«!»ِ متن
 * نه، و «...»ِ خودِ متن هم نه (نقطهٔ آخرش پس از نقطه است) — و شمارِ جمله‌ها همان.
 */
function speakSpanMark_(t, k) {
  var d = speakSpanDef_(k);
  var mk = d && d.mark;
  if (!mk) return String(t || '');
  return String(t || '').replace(/\.(?=\s|$)/g, function (m0, at, all) {
    return all.charAt(at - 1) === '.' ? m0 : mk;
  });
}

/**
 * دستورِ تکه: کارتِ گوینده، و **در انتها** حالِ همین تکه. انتها عمدی است:
 * `styleFit_` اگر جا کم باشد از **سر** می‌اندازد، چون آنچه یک تکه را از
 * بقیه جدا می‌کند همیشه در انتهاست — پس حال هرگز قربانیِ کارت نمی‌شود.
 */
function speakSpanStyle_(k, card) {
  var d = speakSpanDef_(k);
  var c = String(card || '').replace(/[.،؛:\s]+$/, '');
  if (!d || !d.cue) return c;
  return (c ? c + '. ' : '') + d.cue;
}

/* ═══════════ حالت در خودِ صدا، وقتی دستورش نرسید (۸.۲۷) ═══════════
 *
 * ۳ اکتبر، نمونهٔ رضوی روی متنِ آزمون: «یه سری حالت‌ها رو اصلاً رعایت
 * نکرد … دیدم تو کپشن نوشته بودی ولی رعایت نشده بود». درست شنیده بود. ردیفِ
 * صف برچسبِ «لحن از نشانه‌ها» داشت — یعنی دستورِ لحن به مدل نرسید — و
 * حالت‌ها **روی همان دستور** سوار بودند (`speakSpanStyle_`). پس جز «مکث» که
 * سکوتِ واقعی در PCM است، هیچ حالتی به گفتارساز نرسید؛ و کپشن جای هر نُه را
 * با ثانیه نوشت. ادعایی بی ورودی — شکلِ ۷٫۷۹، از درِ ۸٫۲۴.
 *
 * این خانوادهٔ مدل هیچ فیلدِ دستوری نمی‌پذیرد (۷٫۸۹) و پیشوند خوانده
 * می‌شود (۸٫۰۷) — صاحبِ برنامه گفت «به باگِ قبلی نخوریم». پس راهِ سوم نه
 * متن است نه دستور: **خودِ صدا**. سرعت با WSOLA — پردازشِ واقعیِ سیگنال،
 * که چیزی برای خواندن به گفتارساز نمی‌دهد. (تا ۸.۳۶ بلندی هم با ضریب عوض
 * می‌شد، و همان «یهو کم شد و زیاد شد» بود که او شنید؛ حالا هرگز.)
 *
 * و مرز: فقط وقتی دستورِ **همین تکه** دور انداخته شد (`TTS_CUE_DROPPED_`).
 * روزی که مدلی دستور را بپذیرد، حال از خودِ گفتارساز می‌آید و پردازش روی
 * آن دوبار حساب می‌شد. «لبخند» در صدا ساختنی نیست و `null` برمی‌گردد. */

/** WSOLA: سرعت عوض می‌شود و زیروبم نه. `rate` > ۱ یعنی کوتاه‌تر و تندتر. */
function speakWsola_(x, rate) {
  var r = Number(rate) || 1;
  if (Math.abs(r - 1) < 0.005 || !x || x.length < 4000) return x;
  var N = 960, Hs = 480, L = N - Hs, tol = 240;       // ۴۰ میلی‌ثانیه، نیم‌هم‌پوشانی
  var n = x.length, outLen = Math.floor(n / r);
  var y = new Float32Array(outLen + N), w = new Float32Array(outLen + N);
  var win = new Float32Array(N);
  for (var i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  var prev = 0, last = 0;
  for (var k = 0; ; k++) {
    var op = k * Hs;
    if (op >= outLen) break;
    var pos = 0;
    if (k > 0) {
      var tgt = prev + Hs;                               // ادامهٔ طبیعیِ قابِ قبلی
      var nom = Math.round(k * Hs * r);
      var lo = Math.max(0, nom - tol), hi = Math.min(n - N, nom + tol);
      if (hi < lo || tgt + L > n) break;
      var best = lo, bestC = -Infinity;
      for (var p = lo; p <= hi; p += 2) {
        var c = 0;
        for (var j = 0; j < L; j += 4) c += x[p + j] * x[tgt + j];
        if (c > bestC) { bestC = c; best = p; }
      }
      pos = best;
    }
    if (pos + N > n) break;
    for (var q = 0; q < N; q++) { y[op + q] += x[pos + q] * win[q]; w[op + q] += win[q]; }
    prev = pos; last = op + N;
  }
  var m = Math.min(outLen, last);
  var out = new Float32Array(m);
  for (var t = 0; t < m; t++) out[t] = w[t] > 1e-3 ? y[t] / w[t] : 0;
  return out;
}

/**
 * base64ِ PCMِ ۱۶ بیتیِ تک‌کاناله ⇒ همان، با حالتِ `k` در خودِ صدا.
 * `null` یعنی این حالت در صدا ساختنی نیست (یا تکه کوتاه‌تر از آن است).
 */
function speakMoodDsp_(b64, k) {
  var d = speakSpanDef_(k);
  var dsp = d && d.dsp;
  /* فقط سرعت (۸.۳۶): بلندی در این تابع دیگر عوض نمی‌شود، حتی اگر کسی `gain`
     را به جدول برگرداند — ولومِ پایین‌آمده «آرام حرف زدن» نیست. */
  if (!dsp || !dsp.tempo) return null;
  var bytes = Utilities.base64Decode(alignB64_(b64));
  var n = Math.floor(bytes.length / 2);
  if (n < 2400) return null;
  var x = new Float32Array(n);
  for (var i = 0; i < n; i++) {
    /* بایت در Apps Script علامت‌دار است: بایتِ بالا **ماسک** می‌شود و علامت
       از خودِ عددِ ۱۶ بیتی می‌آید — همان خطی که بخشِ ۲۳ نگه می‌دارد. */
    var v = ((bytes[2 * i + 1] & 255) << 8) | (bytes[2 * i] & 255);
    if (v >= 32768) v -= 65536;
    x[i] = v / 32768;
  }
  x = speakWsola_(x, dsp.tempo);
  /* محدودکنندهٔ نرمِ ۸.۲۷ هم رفت: فقط برای بلندکردن لازم بود، و بی بلندکردن
     تنها کارش فشردنِ قله‌های گفتارِ خودِ گوینده بود — باز یعنی تغییرِ بلندی. */
  var m = x.length - (x.length % 3);                   // مضربِ ۶ بایت، برای `alignB64_`
  var out = new Array(m * 2);
  for (var t = 0; t < m; t++) {
    var iv = Math.max(-32768, Math.min(32767, Math.round(x[t] * 32767)));
    var lo = iv & 255, hi = (iv >> 8) & 255;
    out[2 * t] = lo > 127 ? lo - 256 : lo;
    out[2 * t + 1] = hi > 127 ? hi - 256 : hi;
  }
  return Utilities.base64Encode(out);
}

/** سکوتِ PCM به base64 — صفرها، طولِ مضربِ ۶ بایت تا با `alignB64_` جفت شود. */
function speakSilenceB64_(sec) {
  var sr = Number(CFG.SAMPLE_RATE) || 24000;
  var bytes = Math.round(Math.max(0, Number(sec) || 0) * sr * 2 / 6) * 6;
  return new Array(bytes / 3 + 1).join('AAAA');
}

/* ═══════════ سبکِ مکثِ گوینده روی **کلِ** خوانش (۸.۴۱) ═══════════
 *
 * او پرسید آن «حالتِ خواندنِ» رضوی و گلدوز که از ضبط‌هایشان درآمد، الان اثر
 * دارد یا نه. جوابِ راست «بخشی» بود: کارت فقط حالت‌ها را انتخاب می‌کرد و طولِ
 * «مکث» را می‌داد؛ **ریتمِ کلِ خواندن** هنوز مالِ جمینای بود، چون متنِ کارت به
 * هیچ مدلِ صوتی نمی‌رسد (۷٫۸۹).
 *
 * ولی بخشی از کارت **عدد** است، و عدد را لازم نیست به مدل گفت؛ می‌شود خودمان
 * در صدا ساختش: «در دلِ جمله 0.30 ثانیه، میانِ دو جمله 0.60، و میانِ بندها
 * 1.1». پس هر مکثی که گفتارساز گذاشته و از اندازهٔ او **کوتاه‌تر** است، با
 * سکوتِ واقعی تا اندازهٔ او کشیده می‌شود — در دلِ تکه، و در مرزِ دو تکه.
 *
 * سه مرز، هر کدام درسی که این پرونده از قبل دارد:
 * ۱) **هرگز کوتاه نمی‌کند.** بریدنِ صدا یعنی شاید نیمِ یک هجا برود؛ افزودنِ
 *    سکوت وسطِ یک سکوت، هیچ چیزی از گفتار برنمی‌دارد.
 * ۲) **مکثِ تازه نمی‌سازد.** فقط جایی که گوینده خودش ایستاده کشیده می‌شود؛
 *    شکستنِ جمله در جای بی‌مکث کارِ گوش است، نه عدد.
 * ۳) **سقف دارد** (`SPEAK_STYLE_GAP_CAP`): تشخیصِ اشتباهِ سکوت نباید یک تکه را
 *    دو برابر کند. و هر عدد فقط وقتی در کارت باشد و در بازهٔ معقول.
 *
 * بی کارت (صدای پیش‌فرض) هیچ‌کدام اجرا نمی‌شود: صدای امروزِ برنامه‌ها
 * **عیناً** همان می‌مانَد.
 */

/** عددهای مکثِ کارتِ گوینده — هر کدام فقط اگر در کارت باشد. `null` یعنی هیچ. */
function speakStyleGaps_(per) {
  if (CFG.SPEAK_STYLE_GAPS === false) return null;
  var c = String((per && per.cue) || '');
  if (!c) return null;
  var lat = c.replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x6F0); })
             .replace(/٫/g, '.');
  var num = function (re, lo, hi) {
    var m = lat.match(re);
    if (!m) return 0;
    var v = parseFloat(m[1]);
    return (v >= lo && v <= hi) ? Math.round(v * 100) / 100 : 0;
  };
  var N = '(?:حدودِ?\\s*)?\\*{0,2}([0-9]+(?:\\.[0-9]+)?)';
  var g = {
    inS: num(new RegExp('در\\s*دلِ?\\s*جمله\\s*' + N), 0.15, 0.8),
    sent: num(new RegExp('میانِ?\\s*دو\\s*جمله\\s*' + N), 0.25, 1.5),
    para: 0,
    talk: num(/([0-9]+(?:\.[0-9]+)?)\s*درصدِ?\s*(?:از\s*)?زمان/, 40, 98)
  };
  /* «میانِ بندها» یک تعریف دارد: همان که طولِ حالتِ «مکث» را می‌دهد. */
  var pz = speakMoodPause_(per);
  if (pz && pz.src !== 'پیش‌فرض') g.para = pz.sec;
  if (!g.inS && !g.sent && !g.para) return null;
  g.src = String((per && (per.name || per.key)) || 'گوینده');
  return g;
}

/** نمونه‌های ۱۶ بیتیِ یک base64ِ هم‌تراز ⇒ RMSِ قاب‌های ۱۰ میلی‌ثانیه‌ای (۰ تا ۱). */
function speakFrameRms_(b64) {
  var bytes = Utilities.base64Decode(alignB64_(b64));
  var sr = Number(CFG.SAMPLE_RATE) || 24000;
  var F = Math.max(1, Math.round(sr / 100));
  var n = Math.floor(bytes.length / 2), nf = Math.floor(n / F);
  var rms = new Float32Array(nf);
  for (var f = 0; f < nf; f++) {
    var acc = 0, o = f * F;
    for (var j = 0; j < F; j++) {
      /* بایتِ بالا ماسک می‌شود — همان خطِ `speakMoodDsp_` و بخشِ ۲۳. */
      var v = ((bytes[2 * (o + j) + 1] & 255) << 8) | (bytes[2 * (o + j)] & 255);
      if (v >= 32768) v -= 65536;
      acc += v * v;
    }
    rms[f] = Math.sqrt(acc / F) / 32768;
  }
  return { rms: rms, F: F, sr: sr, n: n };
}

/** آستانهٔ سکوتِ یک تکه: نسبت به بلندیِ خودِ همان تکه، با کفِ مطلق. */
function speakSilThr_(rms) {
  var a = Array.prototype.slice.call(rms).sort(function (x, y) { return x - y; });
  var p90 = a.length ? a[Math.min(a.length - 1, Math.floor(a.length * 0.9))] : 0;
  return Math.max(0.004, p90 * 0.06);
}

/**
 * مکث‌های **درونِ** یک تکه را به اندازهٔ گوینده می‌رساند. `nSent` شمارِ جمله‌های
 * تکه است: بلندترین `nSent − 1` سکوت مرزِ جمله‌اند و بقیه مکثِ درونِ جمله.
 * `{b64, add, n, v, t}` — `v`/`t` قاب‌های گفتار/کل پیش از افزودن، برای سنجشِ
 * «سهمِ گفتار». `null` یعنی چیزی برای کشیدن نبود.
 */
function speakGapStretch_(b64, g, nSent) {
  if (!g || !(g.inS > 0 || g.sent > 0)) return null;
  var src = alignB64_(b64);
  var A = speakFrameRms_(src), rms = A.rms, nf = rms.length;
  if (nf < 50) return null;
  var thr = speakSilThr_(rms);
  var runs = [], st = -1, voiced = 0;
  for (var f = 0; f < nf; f++) {
    if (rms[f] < thr) { if (st < 0) st = f; }
    else {
      voiced++;
      if (st >= 0) { runs.push({ a: st, b: f }); st = -1; }
    }
  }
  /* سکوتِ سر و تهِ تکه مالِ مرز است، نه درونِ تکه (`speakGapEdge_`). */
  var minF = Math.max(3, Number(CFG.SPEAK_STYLE_GAP_MIN_F) || 12);
  var inner = runs.filter(function (r) { return r.a > 0 && r.b - r.a >= minF; });
  var out = { b64: src, add: 0, n: 0, v: voiced, t: nf };
  if (!inner.length) return out;
  var kS = Math.max(0, (Number(nSent) || 1) - 1);
  var byLen = inner.slice().sort(function (p, q) { return (q.b - q.a) - (p.b - p.a); });
  for (var j = 0; j < byLen.length; j++) byLen[j].sent = j < kS;
  var total = 0;
  for (var r0 = 0; r0 < inner.length; r0++) {
    var R = inner[r0], cur = (R.b - R.a) / 100;
    var tgt = R.sent ? (Number(g.sent) || 0) : (Number(g.inS) || 0);
    R.add = tgt > cur ? tgt - cur : 0;
    total += R.add;
  }
  var dur = A.n / A.sr;
  var cap = dur * Math.max(0, Number(CFG.SPEAK_STYLE_GAP_CAP) || 0.25);
  /* ══ و هرگز کندتر از خودِ او ══
     کارت «سهمِ گفتار»ِ او را هم دارد («حدودِ 79 درصدِ زمان حرف بزن»). اگر
     کشیدنِ مکث‌ها سهمِ گفتارِ این تکه را زیرِ عددِ خودش ببرد، دیگر «به اندازهٔ
     او» نیست، کش‌دارتر از اوست. نخستین اجرای آزمونِ همین نسخه درست همین را
     نشان داد: ۹۴٪ ⇒ ۷۶٪، در برابرِ ۷۹ِ خودش. */
  var talk = Number(g.talk) || 0;
  if (talk > 0) {
    var voicedSec = voiced / 100;
    cap = Math.min(cap, Math.max(0, voicedSec * 100 / talk - dur));
  }
  var scale = total > cap && total > 0 ? cap / total : 1;
  /* درج روی خودِ base64: هر ۳ نمونه = ۶ بایت = ۸ نویسه، و سکوتِ
     `speakSilenceB64_` هم مضربِ ۶ بایت است — پس نه رمزگشاییِ دوباره، نه
     جابه‌جاییِ یک نمونه. وسطِ سکوت، تا لبهٔ هیچ هجایی نزدیکِ درز نباشد. */
  var parts = [], pos = 0;
  for (var r1 = 0; r1 < inner.length; r1++) {
    var Q = inner[r1], add = Q.add * scale;
    if (add < 0.02) continue;
    var mid = Math.floor((Q.a + Q.b) / 2) * A.F;
    var ip = Math.floor(mid / 3) * 3, cp = (ip / 3) * 8;
    if (cp <= pos || cp >= src.length) continue;
    var sil = speakSilenceB64_(add);
    if (!sil) continue;
    parts.push(src.substring(pos, cp), sil);
    pos = cp;
    out.add += b64Sec_(sil.length);
    out.n++;
  }
  if (!out.n) return out;
  parts.push(src.substring(pos));
  out.b64 = parts.join('');
  out.add = Math.round(out.add * 100) / 100;
  return out;
}

/** سکوتِ سر (`atEnd` نادرست) یا تهِ (`atEnd` درست) یک base64، به ثانیه. */
function speakEdgeSil_(b64, atEnd, maxSec) {
  var sr = Number(CFG.SAMPLE_RATE) || 24000;
  var bytes = Math.floor((Number(maxSec) || 3) * sr * 2 / 6) * 6;
  var chars = (bytes / 6) * 8;
  /* بُرش پیش از هم‌ترازی: ورودی (بافرِ چنددقیقه‌ای) هم‌تراز است، و پیمودنِ
     کلِ آن برای خواندنِ سه ثانیهٔ آخر هزینهٔ بی‌دلیل است. */
  var s0 = String(b64 || '');
  if (!s0) return 0;
  if (s0.length % 8) s0 = alignB64_(s0);
  var piece = s0.length <= chars ? s0 : (atEnd ? s0.substring(s0.length - chars) : s0.substring(0, chars));
  var A = speakFrameRms_(piece), rms = A.rms, nf = rms.length;
  var thr = 0.006, k = 0;
  if (atEnd) { for (var i = nf - 1; i >= 0 && rms[i] < thr; i--) k++; }
  else { for (var j = 0; j < nf && rms[j] < thr; j++) k++; }
  return k / 100;
}

/**
 * مرزِ دو تکه: سکوتِ تهِ قبلی + سرِ این، در برابرِ اندازهٔ گوینده. کمبود را
 * برمی‌گرداند (ثانیه) — هرگز منفی، هرگز بیش از خودِ هدف.
 */
function speakGapEdge_(prevB64, b64, target) {
  var t = Number(target) || 0;
  if (!(t > 0) || !prevB64 || !b64) return 0;
  var have = speakEdgeSil_(prevB64, true, t + 0.5) + speakEdgeSil_(b64, false, t + 0.5);
  var need = t - have;
  return need >= 0.03 ? Math.round(Math.min(need, t) * 100) / 100 : 0;
}

/* ═══════════ بلندیِ یکنواختِ گفتار (۲۳.۲) ═══════════
 *
 * ۴ اکتبر او گفت «صدا یهو کم شد و بعد زیاد شد»، و ۸.۳۶ ضریبِ بلندیِ حالت‌ها را برداشت. ولی درِ دیگری باز بود که هیچ
 * سنجه‌ای نمی‌دید: **خودِ گفتارساز**. ۲۵ دسامبر ۷۹۸ تکهٔ گفتار از ۲۸ قسمتِ اخیر سنجیده شد: هر تکه با قلهٔ خودش تنظیم شده،
 * نه با بلندیِ گفتار، و هرچه تکه بلندتر، ته‌اش ضعیف‌تر — در تکه‌های بالای ۸۰ ثانیه میانهٔ افت ۲٫۸ دسی‌بل —
 * و تکهٔ بعد دوباره از بلندیِ کامل شروع می‌شود. ۸۰ مرز از ۶۶۰ پرشِ ۴ دسی‌بل به بالا داشت و ۱۳ قسمت از ۲۸ دستِ‌کم یک پرشِ
 * ۶ به بالا (درسِ ۱۲۹ سرِ ۴:۲۳: ۱۱٫۷). در ویدئوی منتشرشدهٔ ۱۳۰ هم همین است؛ پس مالِ پلِ صدا نیست.
 *
 * درمان **یک خط** برای هر تکه است، نه لولرِ پویا («گینِ ثابت، نه پویا»، ۸.۳۶): بلندیِ گفتار در پنجره‌های پنج‌ثانیه‌ای
 * سنجیده می‌شود، یک خطِ راست رویش می‌نشیند، و وارونهٔ همان خط روی تکه زده می‌شود تا گفتار همه‌جا به یک مبنا برسد
 * (`SPEAK_LEVEL_DB`). روی همان ۲۸ قسمت: پرشِ ۴ به بالا ۸۰ ⇒ ۰، بدترین افتِ درونِ تکه ۷٫۶ ⇒ ۲٫۲، و تندترین تغییرِ گین
 * ۰٫۱۶ دسی‌بل در ثانیه — شنیدنی نیست. بلند و آرامِ خودِ جمله‌ها می‌مانَد، چون خط آن‌ها را نمی‌بیند. تکه‌ای که همه‌جایش
 * کنارِ مبناست بیت‌به‌بیت دست نمی‌خورد.
 *
 * مبنا **ثابت** است، نه نسبت به تکهٔ پیشین: هر اجرا به‌تنهایی به همان جواب می‌رسد و ازسرگیری پله نمی‌سازد. و هر خطا
 * یعنی تکه همان تکهٔ گفتارساز می‌مانَد. شاهد کنارِ پیشرفتِ قسمت (`st.times`) نوشته نمی‌شود — آن ویژگی سقفِ ۹ کیلوبایت
 * دارد و پرشدنش تولید را می‌ایستانَد — بلکه در `PK.SPEAK_LV`.
 */

/** بلندیِ گفتار (دسی‌بل) در قاب‌های a تا b، فقط از قاب‌های بالای آستانهٔ سکوت. کمتر از `min` قاب ⇒ null. */
function speakLevDb_(rms, a, b, thr, min) {
  var s = 0, n = 0;
  for (var f = Math.max(0, a); f < b && f < rms.length; f++) {
    if (rms[f] >= thr) { s += rms[f] * rms[f]; n++; }
  }
  return (n >= (Number(min) || 1) && s > 0) ? 10 * Math.log(s / n) / Math.LN10 : null;
}

/** خطِ بلندیِ یک تکه: در جای x (۰ تا ۱) بلندی `c0 + c1·x` است. تکهٔ کوتاه شیب نمی‌گیرد؛ فقط یک عدد. */
function speakLevelLine_(rms, thr) {
  var nf = rms.length, whole = speakLevDb_(rms, 0, nf, thr, 50);
  if (whole === null) return null;
  var W = Math.max(1, Number(CFG.SPEAK_LEVEL_WIN_SEC) || 5) * 100;
  var need = Math.max(3, Number(CFG.SPEAK_LEVEL_LINE_MIN) || 6);
  var K = Math.round(nf / W), m = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (var i = 0; K >= need && i < K; i++) {
    var a = Math.floor(i * nf / K), b = Math.floor((i + 1) * nf / K);
    var l = speakLevDb_(rms, a, b, thr, 60);
    if (l === null) continue;                         // پنجره‌ای که بیشترش مکث است چیزی از بلندی نمی‌گوید
    var x = (a + b) / 2 / nf;
    m++; sx += x; sy += l; sxx += x * x; sxy += x * l;
  }
  var den = m * sxx - sx * sx;
  if (m < need || !(den > 1e-9)) return { c0: whole, c1: 0 };
  var c1 = (m * sxy - sx * sy) / den;
  return { c0: (sy - c1 * sx) / m, c1: c1 };
}

/**
 * یک تکهٔ گفتار (base64ِ PCM) ⇒ همان، هم‌سطح با مبنا.
 * {b64, ch, ov, lv:[سر پیش، ته پیش، سر پس، ته پس]} — `ch` صفر یعنی همان ورودی، دست‌نخورده. `null` یعنی سنجیدنی نبود.
 */
function speakLevel_(b64) {
  var src = alignB64_(b64), sr = Number(CFG.SAMPLE_RATE) || 24000, F = Math.max(1, Math.round(sr / 100));
  var n = src.length / 8 * 3, nf = Math.floor(n / F);   // هر ۸ نویسه = ۶ بایت = ۳ نمونه
  if (nf < 100) return null;
  /* ده ثانیه ده ثانیه: بایت‌های یک تکهٔ صدثانیه‌ای پنج میلیون عدد است؛ این‌طور هر بار فقط یک‌دهمش آرایه است. */
  var SL = Math.max(1, Math.floor(sr * 10 / 3)) * 8;
  var x = new Int16Array(n), w = 0, p, j;
  for (p = 0; p < src.length; p += SL) {
    var by = Utilities.base64Decode(src.substring(p, p + SL));
    /* بایت در Apps Script علامت‌دار است: بایتِ پایین **ماسک** می‌شود؛ علامت را `Int16Array` خودش می‌سازد. */
    for (j = 0; j + 1 < by.length; j += 2) x[w++] = ((by[j + 1] & 255) << 8) | (by[j] & 255);
  }
  if (w !== n) return null;
  var envOf = function () {
    var r = new Float32Array(nf);
    for (var g = 0; g < nf; g++) {
      var s = 0, o = g * F;
      for (var q = 0; q < F; q++) s += x[o + q] * x[o + q];
      r[g] = Math.sqrt(s / F) / 32768;
    }
    return r;
  };
  var E = Math.min(nf, 1200);                            // «سر» و «ته»: دوازده ثانیه
  var ends = function (r, t) { return [speakLevDb_(r, 0, E, t, 30), speakLevDb_(r, nf - E, nf, t, 30)]; };
  var rms = envOf(), thr = speakSilThr_(rms), ln = speakLevelLine_(rms, thr);
  if (!ln) return null;
  var T = Number(CFG.SPEAK_LEVEL_DB);
  if (!(T >= -40 && T <= -6)) T = -19;
  var up = Math.max(0, Number(CFG.SPEAK_LEVEL_UP_DB) || 9), dn = Math.max(0, Number(CFG.SPEAK_LEVEL_DOWN_DB) || 6);
  var gain = function (fr) { return Math.max(-dn, Math.min(up, T - (ln.c0 + ln.c1 * (fr + 0.5) / nf))); };
  var b0 = ends(rms, thr);
  var out = { b64: src, ch: 0, ov: 0, lv: [b0[0], b0[1], b0[0], b0[1]] };
  /* گینِ خطی بیشترینش را در یکی از دو سر دارد. */
  if (Math.max(Math.abs(gain(0)), Math.abs(gain(nf - 1))) < (Number(CFG.SPEAK_LEVEL_MIN_DB) || 0.5)) return out;
  var knee = Number(CFG.MUSIC_LIMIT_KNEE) || 28000, step = SL / 8 * 3, parts = [];
  for (p = 0; p < n; p += step) {
    var e = Math.min(n, p + step), o2 = new Array((e - p) * 2), k = 0;
    for (j = p; j < e;) {
      /* گین در هر قابِ ۱۰ میلی‌ثانیه‌ای ثابت است: پلهٔ میانِ دو قاب کمتر از ۰٫۰۰۵ دسی‌بل. */
      var fr = Math.min(nf - 1, Math.floor(j / F)), mul = Math.pow(10, gain(fr) / 20);
      var je = fr === nf - 1 ? e : Math.min(e, (fr + 1) * F);
      for (; j < je; j++) {
        var v = x[j] * mul;
        if (v > knee || v < -knee) { v = pcmSoft_(v); out.ov++; } else v = Math.round(v);
        x[j] = v;
        var lo = v & 255, hi = (v >> 8) & 255;
        o2[k++] = lo > 127 ? lo - 256 : lo;
        o2[k++] = hi > 127 ? hi - 256 : hi;
      }
    }
    parts.push(Utilities.base64Encode(o2));
  }
  var res = parts.join('');
  if (res.length !== src.length) return null;            // طول عوض شد ⇒ چیزی غلط است؛ تکهٔ خام می‌مانَد
  var r2 = envOf(), b1 = ends(r2, speakSilThr_(r2));     // از خودِ خروجی، نه از نقشهٔ گین
  out.b64 = res; out.ch = 1; out.lv = [b0[0], b0[1], b1[0], b1[1]];
  return out;
}

function speakLevelNote_() { return { m: {}, late: 0, none: 0, err: 0, ms: 0, ov: 0, why: '' }; }

/**
 * همان، برای تکهٔ `i`ِ قسمت، با شمارش. هرگز صداسازی را نمی‌شکند: خطا، تکهٔ ناسنجیدنی یا وقتِ تمام‌شده یعنی همان تکهٔ
 * خام — و شمرده می‌شود، تا «روشن است» با «کار کرد» یکی گرفته نشود.
 */
function speakLevelChunk_(b64, i, note, deadline) {
  if (!b64 || CFG.SPEAK_LEVEL === false) return b64;
  var t0 = new Date().getTime();
  /* مهلت گذشته ⇒ نه: پس از این تکه هنوز نوشتنِ یک یا دو فایلِ ۱۰ مگابایتی مانده و سقفِ شش دقیقه سخت است. */
  if (deadline && t0 > Number(deadline)) { note.late++; return b64; }
  try {
    runStage_('صدا: هم‌سطح‌کردنِ بلندیِ تکه');
    var r = speakLevel_(b64);
    note.ms += new Date().getTime() - t0;
    if (!r) {                                            // زیرِ دو ثانیه شاید نیم ثانیه گفتار هم نداشته باشد: ایراد نیست
      if (b64Sec_(alignB64_(b64).length) >= 2) note.none++;
      return b64;
    }
    note.ov += r.ov;
    note.m[i] = r.lv.map(function (v) { return v === null ? null : Math.round(v * 10); }).concat([r.ch]);
    return r.b64;
  } catch (e) {
    note.err++; note.why = String((e && e.message) || e).slice(0, 80);
    return b64;
  }
}

function speakLevelLoad_() {
  var o = null;
  try { o = JSON.parse(props_().getProperty(PK.SPEAK_LV) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object') o = {};
  if (!(o.log instanceof Array)) o.log = [];
  if (!(o.cur instanceof Array)) o.cur = [];
  return o;
}

/** با هر بخشی که در درایو نشست: تکه‌های تازه کنارِ قبلی‌های همین قسمت؛ قسمت که تمام شد، یک ردیفِ کارنامه. */
function speakLevelSave_(base, note, first, done) {
  try {
    if (CFG.SPEAK_LEVEL === false) return null;
    var o = speakLevelLoad_(), b = String(base), c = null, rec = null;
    /* دو برنامه هم‌زمان در راه‌اند («از همه جا» ادامه دارد و درس‌نامه شروع شده): هر قسمت دفترِ خودش را دارد. */
    o.cur = o.cur.filter(function (q) { if (q && q.b === b) { c = q; return false; } return !!q; });
    if (first || !c) { c = speakLevelNote_(); c.b = b; }
    for (var k in note.m) if (Object.prototype.hasOwnProperty.call(note.m, k)) c.m[k] = note.m[k];
    c.late += note.late; c.none += note.none; c.err += note.err; c.ms += note.ms; c.ov += note.ov;
    if (note.why) c.why = note.why;
    if (done) {
      rec = speakLevelSum_(c);
      o.log = o.log.filter(function (r) { return r && r.l !== rec.l; }).concat([rec]).slice(-8);
    } else o.cur = o.cur.concat([c]).slice(-2);
    var s = JSON.stringify(o);
    /* سقفِ هر ویژگی ۹ کیلوبایت است و هر نویسهٔ فارسی دو بایت: ردیف‌های کهنه کم می‌شوند، نه قسمتِ در راه. */
    while (o.log.length > 1 && s.length + (s.match(/[^\x00-\x7f]/g) || []).length > 8500) { o.log.shift(); s = JSON.stringify(o); }
    props_().setProperty(PK.SPEAK_LV, s);
    return rec;
  } catch (e) { return null; }
}

/** جمعِ یک قسمت: چند تکه، چند اصلاح، بدترین افتِ درونِ تکه و بدترین پرشِ مرزِ دو گفتار — پیش از اصلاح و پس از آن. */
function speakLevelSum_(c) {
  var K = Object.keys(c.m).map(Number).sort(function (a, b) { return a - b; });
  var lab = String(c.b || ''), mm = lab.match(/^[\s\S]*?قسمت\s*[0-9۰-۹]+/);
  var r = { at: nowStr_(), s: lab.split(' — ')[0].slice(0, 40), l: (mm ? mm[0] : lab).slice(0, 90), n: K.length, c: 0,
            f0: 0, f1: 0, j0: 0, j1: 0, b: 0, b4: 0, a4: 0,
            late: c.late, none: c.none, err: c.err, sec: Math.round(c.ms / 1000), ov: c.ov, why: String(c.why || '') };
  var ab = function (p, q) { return (typeof p === 'number' && typeof q === 'number') ? Math.abs(p - q) / 10 : 0; };
  for (var i = 0; i < K.length; i++) {
    var a = c.m[K[i]], z = c.m[K[i] + 1];
    if (a[4]) r.c++;
    r.f0 = Math.max(r.f0, ab(a[0], a[1])); r.f1 = Math.max(r.f1, ab(a[2], a[3]));
    if (!z) continue;                                    // پس از این تکه موسیقی است، یا پایانِ قسمت
    var d0 = ab(a[1], z[0]), d1 = ab(a[3], z[2]);
    r.b++; r.j0 = Math.max(r.j0, d0); r.j1 = Math.max(r.j1, d1);
    if (d0 >= 4) r.b4++;
    if (d1 >= 4) r.a4++;
  }
  var miss = r.late + r.none + r.err;
  r.fault = ((!r.n && miss) || miss > Math.max(2, r.n / 3) || r.j1 >= (Number(CFG.SPEAK_LEVEL_JUMP_DB) || 4)) ? 1 : 0;
  return r;
}

/** خطِ روزانهٔ بلندیِ گفتار: همهٔ قسمت‌های آخرین روزِ تولید، هر روز، حتی وقتی سالم است (۵٫۹۰). فقط Script Properties. */
function speakLevelStatus_() {
  var on = CFG.SPEAK_LEVEL !== false, L = speakLevelLoad_().log, last = L.length ? L[L.length - 1] : null;
  var out = { ok: true, on: on, last: last, eps: L.length, faults: 0, line: '' };
  var fa = function (n) { try { return faDigitsOut_(String(n)).replace('.', '٫'); } catch (x) { return String(n); } };
  for (var i = 0; i < L.length; i++) if (L[i].fault) out.faults++;
  if (!on) { out.line = 'بلندیِ یکنواختِ گفتار: خاموش (تصمیم)'; return out; }
  if (!last) { out.line = 'بلندیِ یکنواختِ گفتار: روشن — هنوز هیچ قسمتی با آن ساخته نشده'; return out; }
  var day = L.filter(function (r) { return String(r.at).slice(0, 10) === String(last.at).slice(0, 10); });
  out.line = 'بلندیِ گفتار: ' + day.map(function (r) {
    var miss = [];
    if (r.late) miss.push(fa(r.late) + ' تکه بی‌وقت');
    if (r.none) miss.push(fa(r.none) + ' تکه ناسنجیدنی');
    if (r.err) miss.push(fa(r.err) + ' خطا' + (r.why ? ' («' + r.why + '»)' : ''));
    if (r.fault) out.ok = false;
    return '«' + r.l + '» ' + fa(r.c) + ' از ' + fa(r.n) + ' تکه هم‌سطح شد، بیشترین پرش سرِ مرزِ دو تکه ' + fa(r.j0) + ' ⇒ ' +
      fa(r.j1) + ' دسی‌بل، بیشترین افتِ درونِ تکه ' + fa(r.f0) + ' ⇒ ' + fa(r.f1) + ' (' + fa(r.sec) + ' ثانیه کار)' +
      (miss.length ? '، دست‌نخورده ماند: ' + miss.join('، ') : '') + (r.fault ? ' — یکنواخت نشد' : '');
  }).join(' · ');
  if (!out.ok) out.line = '⚠️ ' + out.line;
  return out;
}

/** دو قسمتِ پیاپیِ **یک برنامه** با ایراد ⇒ یافتهٔ کد؛ یک شبِ بد، شبِ بد می‌مانَد (۷٫۴۰). */
function speakLevelGates_(hub, st) {
  var n = 0;
  try {
    if (!st || !st.on) return 0;
    var by = {};
    speakLevelLoad_().log.forEach(function (r) { (by[r.s] = by[r.s] || []).push(r); });
    Object.keys(by).forEach(function (s) {
      var two = by[s].slice(-2);
      if (two.length < 2 || !two[0].fault || !two[1].fault) return;
      logSelfFinding_(hub || null, {
        priority: 'جدی', category: 'گفتارسازی', key: 'speak-level-fault:' + s,
        title: 'بلندیِ گفتارِ «' + s + '» در دو قسمتِ پیاپی یکنواخت نشد',
        detail: two.map(function (r) {
          return '«' + r.l + '»: ' + r.c + ' از ' + r.n + ' تکه، پرش ' + r.j0 + ' ⇒ ' + r.j1 + ' دسی‌بل، بی‌وقت ' + r.late +
                 '، ناسنجیدنی ' + r.none + '، خطا ' + r.err + (r.why ? ' («' + r.why + '»)' : '');
        }).join(' · '),
        instruction: '`speakLevel_` در src/03. بی‌وقت زیاد است ⇒ `sec` در `_STATUS.speakLevel.last` را ببین: این گام چند ' +
                     'ثانیه می‌بَرد؟ خطا ⇒ `why`. پرشِ «پس از» بالای ۴ ⇒ فایلِ صوتیِ همان قسمت را بردار و پوشِ بلندیِ دو ' +
                     'تکهٔ دو سوی مرز را بسنج؛ شاید افت دیگر خطی نیست (مدلِ صوتیِ تازه؟).',
        owner: ROWNER_CODE
      });
      n++;
    });
  } catch (e) {}
  return n;
}

/** «آرام ۰:۴۲ · بلند ۱:۱۰ …» — جای هر حالت در فایل، تا گوش بداند کجا را بسنجد. */
/**
 * «آرام ۰:۴۲ · بلند ۱:۱۰ …» — جای هر حالت در فایل، تا گوش بداند کجا را بسنجد.
 *
 * ══ و **چطور** اجرا شد، نه فقط کجا (۸.۲۷) ══
 * `how` روی هر ردیف: «دستور» (گفتارساز خودش)، «صدا» (پردازشِ صدا، چون دستور
 * نرسید)، «نشد» (نه دستور رسید نه در صدا ساختنی است). حالتی که اجرا نشده
 * **در فهرستِ جاها نمی‌آید**؛ جدا نام برده می‌شود. ۳ اکتبر کپشن جای «لبخند»
 * را با ثانیه نوشت و او همان ثانیه را گوش داد و چیزی نشنید.
 */
function speakSpanWhere_(at) {
  if (!at || !at.length) return '';
  var fa = function (x) {
    try { return faDigitsOut_(String(x)); } catch (e) { return String(x); }
  };
  var tm = function (sec) {
    var m = Math.floor(sec / 60), s2 = sec % 60;
    return fa(m + ':' + (s2 < 10 ? '0' : '') + s2);
  };
  var L = [], miss = [], viaDsp = 0, notes = {};
  for (var i = 0; i < at.length; i++) {
    var h = String(at[i].how || '');
    if (h === 'نشد') { miss.push(at[i].k + ' ' + tm(at[i].s)); continue; }
    var tag = '';
    if (h === 'صدا') { viaDsp++; tag = ' (در صدا)'; }
    else if (h === 'نشانه') tag = ' (فقط با نشانه)';
    else if (h === 'بخشی') tag = ' (بخشی)';
    var d = speakSpanDef_(at[i].k);
    if (h === 'صدا' && d && d.dspNote) notes[d.k] = d.dspNote;
    L.push(at[i].k + ' ' + tm(at[i].s) + tag);
  }
  var out = 'حالت‌ها: ' + (L.length ? L.join(' · ') : 'هیچ');
  if (viaDsp) {
    out += '\n«در صدا» یعنی دستورِ لحن به این مدلِ صوتی نرسید و فقط سرعت ' +
           'در خودِ صدا عوض شد، به‌علاوهٔ نشانهٔ پایانِ جمله — بلندی هرگز.';
    for (var nk in notes) {
      if (Object.prototype.hasOwnProperty.call(notes, nk)) out += '\n' + nk + ': ' + notes[nk] + '.';
    }
  }
  if (miss.length) {
    out += '\nاجرا نشد (دستورِ لحن نرسید و نه در صدا ساختنی است نه با نشانه): ' + miss.join(' · ');
  }
  return out;
}

/* ═══════════ حالت‌ها در **هر** قسمت (۸.۴۰) ═══════════
 *
 * او نمونه‌های ۸.۳۸ را شنید و گفت «صداها از نظرم اوکی بودن» — و بعد پرسید
 * متنِ پادکست‌ها چه می‌شود: «همه متن‌ها نشانه‌گذاری بشن، حالت‌ها توجیه بشن،
 * و ثبت بشن، و اعراب‌گذاری هم سرِ جایش باشه … نه فقط برای این گوینده‌ها، حتی
 * برای گوینده‌های فعلی». تا امروز حالت‌ها فقط در مسیرِ **نمونه** سیم‌کشی
 * شده بودند؛ `SPEAK_SPANS_EP` در CFG بود و **هیچ‌جا خوانده نمی‌شد** — کلیدی
 * که نامش می‌گفت «حالت در قسمت» و به هیچ کدی وصل نبود.
 *
 * سه قاعده، هر کدام درسی که این پرونده از قبل دارد:
 *
 * ۱) **یک بار حساب، همیشه خوانده** (درسِ `musicWrap_`). صداسازی در چند اجرا
 *    ادامه می‌یابد و تکه‌ها را هر بار از نو می‌سازد؛ نقشه‌ای که هر بار پرسیده
 *    شود، شمارهٔ تکه‌ها را جابه‌جا می‌کند — تکهٔ جاافتاده یا تکراری، بی خطا.
 *    پس نقشه در مرحلهٔ متن (`speak2`) ساخته و در پروندهٔ قسمت نوشته می‌شود،
 *    با امضای متن؛ متنی که عوض شود، نقشهٔ کهنه را نمی‌گیرد.
 * ۲) **«کجا» از معنای متن است، «چطور» از گوینده.** جای «آرام» و «مکث» از خودِ
 *    جمله می‌آید و برای هر گوینده‌ای همان است؛ نشانه و اعراب هم مالِ متن‌اند.
 *    ولی وقتی گوینده‌ای با کارتِ سنجیده (رضوی، گلدوز، …) قسمت را می‌خوانَد،
 *    همان کارت به پرسشِ حالت می‌رود («تأکید را با مکث و کشش بساز، نه با بلند
 *    کردنِ صدا» ⇒ «کشیده» بر «بلند») و طولِ «مکث» از مکثِ میانِ بندهای خودِ او
 *    گرفته می‌شود. این تنها جایی است که کارتِ سبک امروز واقعاً اثر دارد: خودِ
 *    کارت به گفتارساز نمی‌رسد (۷٫۸۹).
 * ۳) **«برنامه‌ریزی شد» با «نشست» یکی نیست** (۷٫۷۹، ۸.۲۷). هر حالت پس از
 *    ساختِ صدا ثبت می‌شود با **چطور**ش (دستور / در صدا / با نشانه / نشد)، و
 *    کارنامه همان را می‌گوید، نه نقشه را.
 */

/** حالت‌ها در قسمت روشن است؟ یک تعریف برای مرحلهٔ متن، صداسازی و گزارش. */
function speakMoodsOn_() {
  return CFG.SPEAK_SPANS !== false && CFG.SPEAK_SPANS_EP !== false;
}

/**
 * طولِ «مکث» برای این قسمت. پیش‌فرض `SPEAK_PAUSE_SEC`؛ اگر گوینده‌ای با کارتِ
 * سنجیده قسمت را می‌خوانَد، مکثِ **میانِ بندهای خودِ او** («میانِ بندها 1.1»)
 * — همان عددی که `stylecard.py` از ضبط‌هایش درآورد. عددِ پرت (بیرونِ ۰٫۴ تا
 * ۲) هدف نمی‌سازد، همان مرزِ `vbrStyleHz_`.
 */
function speakMoodPause_(per) {
  var dflt = Number(CFG.SPEAK_PAUSE_SEC) || 0.9;
  var out = { sec: dflt, src: 'پیش‌فرض' };
  var c = String((per && per.cue) || '');
  if (!c) return out;
  var lat = c.replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x6F0); })
             .replace(/٫/g, '.');
  var m = lat.match(/میانِ?\s*بندها\s*(?:حدودِ?\s*)?\*{0,2}([0-9]+(?:\.[0-9]+)?)/);
  if (!m) return out;
  var v = parseFloat(m[1]);
  if (!(v >= 0.4 && v <= 2)) return out;
  out.sec = Math.round(v * 100) / 100;
  out.src = 'کارتِ ' + String(per.name || per.key || 'گوینده');
  return out;
}

/**
 * مرحلهٔ «حالت‌ها» — در `speak2`، پس از بازبینیِ اعراب، چون متن باید **نهایی**
 * باشد. ادامه‌پذیر: هر بندِ پرسش جدا ذخیره می‌شود و اجرای کشته‌شده از همان
 * بند ادامه می‌دهد.
 *
 * ep.__moods = { sig, segs:[{h, n, s:[{a,b,k}]}], blocks, bi, done, by, pause,
 *                asked, got, drop, why, tries, cue }
 */
function speakMoodsStep_(ep, segs, deadline, persist, show, epNum) {
  if (!speakMoodsOn_()) return { done: true, off: true };
  if (!ep || !segs || !segs.length) return { done: true };
  /* متنی که واقعاً خوانده می‌شود — همان زنجیرهٔ `buildChunks_`، پیش از جدولِ
     تلفظ (که در صداسازی اعمال می‌شود و آن‌جا شمارِ جمله دوباره سنجیده می‌شود). */
  var texts = [], hs = [];
  for (var i = 0; i < segs.length; i++) {
    var plain = speakSanitize_(String(segs[i].text || ''));
    var sp = speakSanitize_(speakTextOf_(ep, i, plain));
    texts.push(sp);
    hs.push(sp.trim() ? speakHash_(sp) : '');
  }
  var sig = speakHash_(hs.join('|'));
  var M = ep.__moods;
  /* میان‌بُر است، نه سد: نقشهٔ تمام‌شده بی آن هم دوباره پرسیده نمی‌شود، چون
     `bi` به آخر رسیده است. فقط ساختنِ دوبارهٔ جمله‌ها را صرفه می‌کند (۷٫۷۱). */
  if (M && M.sig === sig && M.done) return { done: true, plan: M };
  /* جمله‌های کلِ قسمت با شمارهٔ سراسری، و بندهای پرسش — هر دو از خودِ متن
     **دوباره** ساخته می‌شوند، نه ذخیره: متن با امضای `sig` همان است، پس
     جواب همان است، و پرونده سبک می‌مانَد. */
  var Gs = [], counts = [];
  for (var s0 = 0; s0 < texts.length; s0++) {
    var ss = texts[s0].trim() ? speakSentSplit_(texts[s0]) : [];
    counts.push(ss.length);
    for (var j0 = 0; j0 < ss.length; j0++) Gs.push({ seg: s0, j: j0, t: ss[j0] });
  }
  var B = Math.max(20, Number(CFG.SPEAK_SPAN_EP_BLOCK) || 120);
  var blocks = [], st0 = 0;
  while (st0 < Gs.length) {
    var en = Math.min(Gs.length, st0 + B);
    /* مرزِ بند ترجیحاً سرِ مرزِ بخش؛ حالتی که از بند بگذرد بریده می‌شود. */
    if (en < Gs.length) {
      var k0 = en;
      while (k0 > st0 + Math.floor(B / 2) && Gs[k0].seg === Gs[k0 - 1].seg) k0--;
      if (k0 > st0 + Math.floor(B / 2)) en = k0;
    }
    blocks.push([st0, en]);
    st0 = en;
  }
  if (!M || M.sig !== sig) {
    var per = null;
    /* گوینده همین‌جا تصمیم گرفته و در پرونده می‌مانَد؛ صداسازی همان را می‌خوانَد
       (`personaEnsure_` یک بار در هر قسمت). بخشِ ۳۲ پایین‌تر است. */
    try { if (typeof personaEnsure_ === 'function') per = personaEnsure_(ep, show, epNum); }
    catch (eP) { per = null; }
    var pz = speakMoodPause_(per);
    var reach = speakCueReaches_();
    M = ep.__moods = {
      v: 1, sig: sig, segs: [], nb: blocks.length, bi: 0, done: false,
      by: per ? String(per.name || per.key || '') : '', byKey: per ? String(per.key || '') : '',
      pause: pz.sec, pauseSrc: pz.src, cue: reach ? 1 : 0,
      /* سبکِ مکثِ گوینده (۸.۴۱) — همین‌جا یک بار، کنارِ تصمیمِ گوینده، تا
         صداسازیِ ادامه‌پذیر هر بار همان عدد را بخوانَد (درسِ `musicWrap_`). */
      gaps: speakStyleGaps_(per),
      asked: 0, got: 0, drop: {}, why: [], tries: 0, at: ''
    };
    for (var c0 = 0; c0 < texts.length; c0++) M.segs.push({ h: hs[c0], n: counts[c0], s: [] });
  }
  var menu = speakSpanMenu_(!!M.cue);
  var every = Math.max(3, Number(CFG.SPEAK_SPAN_EP_EVERY) || 10);
  var minN = Math.max(3, Number(CFG.SPEAK_SPAN_EP_MIN) || 6);
  var tryMax = Math.max(1, Number(CFG.SPEAK_SPAN_TRY_MAX) || 2);
  var whoP = null;
  try {
    if (M.byKey && ep.__persona && ep.__persona.cue) whoP = { name: M.by, cue: ep.__persona.cue };
  } catch (eW) { whoP = null; }
  var touched = 0;
  while (M.bi < blocks.length) {
    if (touched > 0 && new Date().getTime() > deadline - 40000) {
      try { persist(); } catch (eP1) {}
      return { done: false, plan: M };
    }
    var bl = blocks[M.bi], a0 = bl[0], b0 = bl[1], n = b0 - a0;
    if (n < minN) { M.why.push('بندِ ' + (M.bi + 1) + ': کوتاه'); M.bi++; continue; }
    var sents = [], breaks = {};
    for (var g = a0; g < b0; g++) {
      sents.push(Gs[g].t);
      if (g > a0 && Gs[g].j === 0) breaks[g - a0 + 1] = true;
    }
    touched++;
    var r = speakSpanAsk_(sents, {
      menu: menu, max: Math.max(1, Math.min(16, Math.round(n / every))),
      who: whoP, breaks: breaks, episode: true });
    if (r.err) {
      M.tries = (Number(M.tries) || 0) + 1;
      if (M.tries < tryMax) {
        /* پرسشِ ناموفق دوباره پرسیده می‌شود — در اجرای بعد، نه همین حالا. */
        try { persist(); } catch (eP2) {}
        return { done: false, plan: M, retry: true };
      }
      M.why.push('بندِ ' + (M.bi + 1) + ': ' + r.why);
      M.tries = 0; M.bi++;
      try { persist(); } catch (eP3) {}
      continue;
    }
    M.tries = 0; M.asked++;
    for (var dk in r.drop) {
      if (Object.prototype.hasOwnProperty.call(r.drop, dk)) M.drop[dk] = (M.drop[dk] || 0) + r.drop[dk];
    }
    if (!r.spans.length && r.why) M.why.push('بندِ ' + (M.bi + 1) + ': ' + r.why);
    for (var q = 0; q < r.spans.length; q++) {
      var x = r.spans[q];
      var ga = a0 + x.a - 1, gb = a0 + x.b - 1;
      var seg = Gs[ga].seg;
      while (gb > ga && Gs[gb].seg !== seg) gb--;       // از مرزِ بخش نمی‌گذرد
      /* `t` و `w` (۸.۴۱): خودِ جمله و «چرا»ی مدل، برای فایلِ خوانای «حالت‌ها و
         نشانه‌ها». متنِ جمله همان است که خوانده می‌شود؛ کوتاه، چون پرونده
         در هر ادامه دوباره نوشته می‌شود. */
      var tx = [];
      for (var gq = ga; gq <= gb; gq++) tx.push(Gs[gq].t);
      M.segs[seg].s.push({ a: Gs[ga].j + 1, b: Gs[gb].j + 1, k: x.k,
                           t: tx.join(' ').slice(0, 240), w: String(x.w || '') });
      M.got++;
    }
    M.bi++;
    try { persist(); } catch (eP4) {}
  }
  M.done = true;
  M.at = nowStr_();
  try { persist(); } catch (eP5) {}
  return { done: true, plan: M };
}

/**
 * تکه‌های متن برای تصویرِ قسمتی که صدایش **از پیش** ساخته شده (۲۴.۰). `cut` در `_times.json` یعنی صدا با ترتیبِ تازه ساخته شد:
 * متن اول شکسته شد و تبِ «تلفظ» روی هر تکه نشست. بی آن، قسمت پیش از ۲۴.۰ است و متنش باید **به روشِ همان روز** شکسته شود،
 * وگرنه مرزِ تکه‌ها با زمان‌های ثبت‌شده نمی‌خوانَد: روی ده قسمتِ واقعی با زمان‌های خودشان، ترتیبِ تازه درسِ ۱۳۰ را ۲۹ تکه داد
 * در برابرِ ۳۰ زمان — یعنی ویدئوی بی‌تصویر — و در سه درسِ دیگر جمله‌ها را یک تکه جابه‌جا کرد؛ به روشِ همان روز هر ده تا می‌خوانَد.
 */
var SPEAK_CUT_OLD_ = false;
function speakTextAs_(build, tj) {
  if (tj && Number(tj.cut) >= 2) return build();
  SPEAK_CUT_OLD_ = true;
  try { return build(); } finally { SPEAK_CUT_OLD_ = false; }
}

/**
 * تکه‌های یک بخش، با حالتِ هر تکه — **یک تعریف** برای صداسازیِ هر دو برنامه و
 * برای بازسازیِ متنِ ویدئو (`specialTextChunks_`). دو نسخه یعنی روزی شمارِ
 * تکه‌های ویدئو با صدا نخوانَد و کارت‌ها جابه‌جا شوند (۸.۳۱).
 * `{t, k, pre}` — `pre` سکوتِ پیش از تکه (حالتِ «مکث»)، به ثانیه.
 */
function speakSegPieces_(ep, i, spoken) {
  /* ══ مرزِ تکه‌ها از متنِ ذخیره‌شده، واژه‌ها از تبِ همین لحظه (۲۴.۰) ══
     تا ۲۳.۹ تبِ «تلفظ» **پیش از** شکستنِ متن می‌نشست. ردیفی که وسطِ صداسازی آموخته می‌شد چند نویسه می‌افزود و مرزِ تکه‌ها را
     جابه‌جا می‌کرد، در حالی که `chunkIdx` از آرایهٔ اجرای پیش بود. روی ده قسمتِ واقعی و هر ردیفِ آموخته: ۲ بار شمارِ تکه‌ها عوض
     شد (که `chunkDriftReset_` می‌دید و صدا را از صفر می‌ساخت) و ۱۷ بار فقط مرز — جمله‌ای دو بار، یا هیچ‌بار، بی هیچ خطا.
     حالا متن اول شکسته می‌شود و تب روی هر تکه می‌نشیند؛ `raw` متنِ پیش از تب است تا صداسازی همان لحظه از نو بنشاند. */
  var txt = SPEAK_CUT_OLD_ ? pronAsBefore24_(spoken) : String(spoken || '');
  var word = function (o) { if (!SPEAK_CUT_OLD_) { o.raw = o.t; o.t = applyPron_(o.t); } return o; };
  var M = ep && ep.__moods;
  /* سبکِ مکثِ گوینده (۸.۴۱) — مستقل از اینکه این بخش حالتی دارد یا نه، و از
     همان نقشه‌ای که یک بار ساخته شد. `edge` مکثِ پیش از تکه است: سرِ هر بخش
     «میانِ بندها»، بقیه «میانِ دو جمله». تکهٔ اولِ قسمت مرز ندارد. */
  var G = (speakMoodsOn_() && M && M.done && M.gaps) ? M.gaps : null;
  var deco = function (arr) {
    if (!G) return arr;
    for (var q = 0; q < arr.length; q++) {
      var sent = Number(G.sent) || 0;
      arr[q].gaps = { inS: Number(G.inS) || 0, sent: sent,
                      edge: q === 0 ? (i > 0 ? (Number(G.para) || sent) : 0) : sent };
      arr[q].ns = speakSentSplit_(arr[q].t).length;
    }
    return arr;
  };
  var plain = function () {
    return deco(splitForTts_(txt).map(function (t) { return word({ t: t, k: '', pre: 0 }); }));
  };
  if (!speakMoodsOn_()) return plain();
  var m = M && M.done && M.segs && M.segs[i];
  if (!m || !m.s || !m.s.length || !m.h || m.h !== speakHash_(spoken)) return plain();
  /* شمارِ جمله‌ها با نقشه نخوانَد، «آرام» روی جملهٔ کناری می‌نشیند — پس بی‌حالت، و کارنامه کمبودش را می‌شمارد. (جدولِ تلفظ
     از ۲۴.۰ پس از جاگذاری می‌نشیند و دیگر نمی‌تواند این شمار را عوض کند.) */
  if (speakSentSplit_(txt).length !== Number(m.n)) return plain();
  var ps = speakSpanPieces_(txt, m.s, Number(M.pause) || 0);
  var out = [], pre = 0, pa = 0;
  for (var q = 0; q < ps.length; q++) {
    if (ps[q].pause) { pre += ps[q].pause; pa = ps[q].sa || pa; continue; }
    var o = word({ t: ps[q].t, k: ps[q].k || '', pre: pre });
    /* نشانیِ حالت در نقشه («بخش:جمله») — فقط برچسب، برای فایلِ «حالت‌ها و
       نشانه‌ها»؛ شمار و ترتیبِ تکه‌ها را عوض نمی‌کند (۸.۴۱). */
    if (o.k && ps[q].sa) o.mref = i + ':' + ps[q].sa;
    if (pre > 0 && pa) o.pref = i + ':' + pa;
    out.push(o);
    pre = 0; pa = 0;
  }
  return deco(out);
}

/** تکهٔ آمادهٔ گفتارساز از یک تکهٔ `speakSegPieces_` — یک تعریف برای هر دو برنامه. */
function speakMoodChunk_(pc, style, voice) {
  var ch = { text: pc.t, style: style, voice: voice };
  if (pc.raw != null) ch.raw = pc.raw;
  if (pc.k) { ch.mood = pc.k; ch.style = speakSpanStyle_(pc.k, style); }
  if (Number(pc.pre) > 0) ch.pre = Number(pc.pre);
  if (pc.mref) ch.mref = pc.mref;
  if (pc.pref) ch.pref = pc.pref;
  if (pc.gaps) { ch.gaps = pc.gaps; ch.ns = Number(pc.ns) || 1; }
  return ch;
}

/**
 * پس از ساختِ صدا: هر حالت **کجا نشست و چطور** — از `times`ِ همان صداسازی، نه
 * از نقشه. یک ردیف برای هر قسمت در `PK.SPEAK_MOODS` (ده تای آخر)؛ همان برچسب
 * دوباره بیاید (ارسالِ دوباره) جایگزین می‌شود نه افزوده.
 */
function speakMoodRecord_(ep, times, label) {
  try {
    var M = (ep && ep.__moods) || null;
    var planned = 0;
    if (M && M.segs) for (var i = 0; i < M.segs.length; i++) planned += (M.segs[i].s || []).length;
    var T = (times || []).slice().sort(function (a, b) { return Number(a.i) - Number(b.i); });
    var at = [], how = {}, lastK = '', lastI = -9;
    /* سبکِ مکث (۸.۴۱): چند جا، چند ثانیه، و سهمِ گفتار پیش و پس — از خودِ
       صداسازی، نه از نقشه. */
    var gy = { n: 0, add: 0, v: 0, t: 0 };
    for (var t = 0; t < T.length; t++) {
      var x = T[t] || {};
      var s0 = (Number(x.at) || 0) + (Number(x.g) || 0);
      if (Number(x.g) > 0) { gy.n++; gy.add += Number(x.g); }
      if (Number(x.gs) > 0) { gy.n++; gy.add += Number(x.gs); }
      if (x.gv && x.gv.length === 2) { gy.v += Number(x.gv[0]) || 0; gy.t += Number(x.gv[1]) || 0; }
      if (Number(x.p) > 0) {
        at.push({ k: 'مکث', s: Math.round(s0), how: 'سکوت' });
        how['سکوت'] = (how['سکوت'] || 0) + 1;
      }
      if (x.mo) {
        var hw = String(x.h || '');
        var last = at[at.length - 1];
        if (x.mo === lastK && Number(x.i) === lastI + 1 && last && last.k === x.mo) {
          if (last.how !== hw) last.how = 'بخشی';
        } else {
          at.push({ k: String(x.mo), s: Math.round(s0 + (Number(x.p) || 0)), how: hw });
          how[hw || '؟'] = (how[hw || '؟'] || 0) + 1;
        }
        lastK = String(x.mo); lastI = Number(x.i);
      } else { lastK = ''; lastI = -9; }
    }
    var on = speakMoodsOn_();
    var why = '';
    if (!M) why = on ? 'نقشه‌ای ساخته نشد (قسمت پیش از ۸.۴۰ به صداسازی رسیده بود، یا مرحلهٔ متن رد شد)' : 'خاموش';
    else if (!M.done) why = 'نقشه ناتمام ماند';
    else if (!planned) why = (M.why || []).join(' · ').slice(0, 200) || 'مدل حالتی پیشنهاد نکرد';
    var fault = !!(on && (!M || !M.done ||
                  (!planned && /جواب نداد|رد شد/.test(why)) ||
                  (planned && at.length < Math.ceil(planned * 2 / 3))));
    var rec = {
      at: nowStr_(), l: String(label || ''), on: on ? 1 : 0,
      plan: planned, got: at.length, how: how,
      lost: Math.max(0, planned - at.length),
      by: M ? String(M.by || '') : '', pz: M ? Number(M.pause) || 0 : 0,
      pzs: M ? String(M.pauseSrc || '') : '',
      cue: M ? Number(M.cue) || 0 : 0,
      sty: speakStyleSum_(M, gy),
      drop: (M && M.drop) || {}, why: why, fault: fault ? 1 : 0,
      line: speakSpanWhere_(at).slice(0, 700)
    };
    var raw = props_().getProperty(PK.SPEAK_MOODS);
    var L = [];
    try { L = raw ? JSON.parse(raw) : []; } catch (eJ) { L = []; }
    if (!(L instanceof Array)) L = [];
    L = L.filter(function (r) { return r && r.l !== rec.l; });
    L.push(rec);
    while (L.length > 10) L.shift();
    props_().setProperty(PK.SPEAK_MOODS, JSON.stringify(L));
    /* برای ایمیل و تلگرامِ همین قسمت: او آن‌جا می‌شنود، نه در درایو (۷٫۶۸). */
    try { ep.__moodLine = speakMoodShort_(rec); } catch (eL) {}
    return rec;
  } catch (e) { return null; }
}

/**
 * ══ فایلِ خوانای «حالت‌ها و نشانه‌ها» در پوشهٔ هر قسمت (۸.۴۱) ══
 *
 * او پرسید «کجا در فولدرِ هر پادکست می‌تونم ببینم … روی همون فایلی که اعراب
 * گذاری شده خودشو نشون میده؟» — و جوابِ راست «نه» بود: اعراب و نشانه‌ها در
 * «متن صوتی» بودند، ولی حالت‌ها فقط در سطرِ ایمیل و در `_times.json` (که برای
 * ماشین است). و «چرا»ی هر حالت که مدل می‌نوشت، دور ریخته می‌شد.
 *
 * فایلِ «متن صوتی» عمداً دست نخورد: همان متنی است که به گفتارساز می‌رود، و
 * هر برچسبی در آن یعنی روزی خوانده شود (۵٫۵۹). پس فایلِ جدا، کنارش.
 *
 * زمانِ هر حالت از **رویدادِ صداسازی** است (`ms`/`ps` در `times`)، نه از
 * نقشه؛ حالتی که برنامه‌ریزی شد و ننشست، جدا و با نام می‌آید (۷٫۷۹).
 * بی نقشه هم نوشته می‌شود و همین را می‌گوید — نبودنِ فایل با «حالتی نبود»
 * یکی نیست.
 */
function speakMoodFileName_(baseName) {
  return String(baseName || 'قسمت') + ' — حالت‌ها و نشانه‌ها.txt';
}

function speakMoodFileText_(ep, times, label) {
  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
  var tm = function (sec) {
    var v = Math.max(0, Math.round(Number(sec) || 0));
    var m = Math.floor(v / 60), s2 = v % 60;
    return fa(m + ':' + (s2 < 10 ? '0' : '') + s2);
  };
  var M = (ep && ep.__moods) || null;
  var T = (times || []).slice().sort(function (a, b) { return Number(a.i) - Number(b.i); });
  var byM = {}, byP = {};
  for (var t = 0; t < T.length; t++) {
    var x = T[t] || {};
    if (x.ms && !byM[x.ms]) byM[x.ms] = x;
    if (x.ps && !byP[x.ps]) byP[x.ps] = x;
  }
  var howFa = { 'دستور': 'گفتارساز خودش (دستور رسید)', 'صدا': 'در خودِ صدا — سرعت عوض شد، و نشانهٔ پایانِ جمله',
                'نشانه': 'فقط با نشانهٔ پایانِ جمله', 'نشد': 'ساخته نشد', 'بخشی': 'بخشی', 'سکوت': 'سکوتِ واقعی' };
  var L = [];
  L.push('حالت‌ها و نشانه‌های لحن — ' + String(label || ''));
  L.push('نوشته‌شده: ' + nowStr_());
  L.push('');
  L.push('این فایل را موتور می‌نویسد تا بشود دید هر حالت کجای صداست، چرا انتخاب شد و چطور ساخته شد.');
  L.push('هیچ دستوری به گوینده نمی‌رسد: هیچ مدلِ صوتیِ امروز دستورِ لحن نمی‌پذیرد، و دستوری که در متن ' +
         'نوشته شود بلند خوانده می‌شود. پس حالت با سه چیز ساخته می‌شود — نشانهٔ پایانِ جمله («…» یا «!»)، ' +
         'سرعتِ خودِ صدا (بی عوض‌شدنِ زیروبم و بی عوض‌شدنِ بلندی)، و سکوتِ واقعی.');
  L.push('«لبخند» و «خنده» امروز با هیچ‌کدام ساختنی نیستند، پس برنامه‌ریزی نمی‌شوند.');
  L.push('اعراب و نشانه‌های لحنِ کلِ متن در فایلِ «… — متن صوتی (اعراب‌گذاری کامل).txt» در همین پوشه است.');
  L.push('');
  if (!M) {
    L.push('این قسمت نقشهٔ حالت ندارد' + (speakMoodsOn_()
      ? ' — پیش از ۸.۴۰ به صداسازی رسیده بود، یا مرحلهٔ متن رد شد.' : ' — حالت‌ها در قسمت‌ها خاموش است (تصمیم).'));
    return L.join('\n');
  }
  L.push('گوینده: ' + (M.by ? M.by + ' (با کارتِ سبکِ سنجیده از ضبط‌های خودش)' : 'صدای پیش‌فرضِ برنامه') +
         ' · طولِ «مکث»: ' + fa(Number(M.pause) || 0) + ' ثانیه (' + String(M.pauseSrc || 'پیش‌فرض') + ')');
  var gy = { n: 0, add: 0, v: 0, t: 0 };
  for (var t2 = 0; t2 < T.length; t2++) {
    var y = T[t2] || {};
    if (Number(y.g) > 0) { gy.n++; gy.add += Number(y.g); }
    if (Number(y.gs) > 0) { gy.n++; gy.add += Number(y.gs); }
    if (y.gv && y.gv.length === 2) { gy.v += Number(y.gv[0]) || 0; gy.t += Number(y.gv[1]) || 0; }
  }
  var sty = speakStyleSum_(M, gy);
  if (sty) {
    L.push('سبکِ مکثِ ' + sty.by + ' (از کارتش): ' +
           [sty.inS ? 'در دلِ جمله ' + fa(sty.inS) : '', sty.sent ? 'میانِ دو جمله ' + fa(sty.sent) : '',
            sty.para ? 'میانِ بخش‌ها ' + fa(sty.para) : ''].filter(String).join('، ') + ' ثانیه.');
    L.push(speakStyleLine_(sty) + '.');
    L.push('فقط مکثی کشیده می‌شود که گوینده خودش گذاشته و از اندازهٔ او کوتاه‌تر است؛ هیچ مکثی کوتاه نمی‌شود.');
  }
  L.push('');
  var rows = [], lost = [];
  var segs = M.segs || [];
  for (var i = 0; i < segs.length; i++) {
    var S = (segs[i] && segs[i].s) || [];
    for (var j = 0; j < S.length; j++) {
      var sp = S[j], key = i + ':' + sp.a;
      var hit = sp.k === 'مکث' ? byP[key] : byM[key];
      var d = speakSpanDef_(sp.k);
      var r = { k: sp.k, t: String(sp.t || ''), w: String(sp.w || ''), seg: i + 1 };
      if (!hit) { lost.push(r); continue; }
      r.s = sp.k === 'مکث' ? Number(hit.at) || 0
                           : (Number(hit.at) || 0) + (Number(hit.p) || 0) + (Number(hit.g) || 0);
      r.how = sp.k === 'مکث' ? 'سکوت' : String(hit.h || '');
      r.mark = d && d.mark ? d.mark : '';
      rows.push(r);
    }
  }
  rows.sort(function (a, b) { return a.s - b.s; });
  L.push('— ' + fa(rows.length) + ' حالت در صدا —');
  if (!rows.length) {
    L.push(M.done ? ('هیچ حالتی ننشست' + ((M.why || []).length ? ': ' + M.why.join(' · ').slice(0, 300) : '.'))
                  : 'نقشهٔ حالت تمام نشد.');
  }
  for (var q = 0; q < rows.length; q++) {
    var R = rows[q];
    L.push('');
    L.push(fa(q + 1) + ') ' + tm(R.s) + ' · ' + R.k + (R.k === 'مکث' ? ' (پیش از این جمله)' : '') +
           ' · بخشِ ' + fa(R.seg));
    if (R.t) L.push('   «' + R.t + (R.t.length >= 240 ? '…' : '') + '»');
    L.push('   چرا: ' + (R.w || 'مدل دلیلی ننوشت'));
    L.push('   چطور: ' + (howFa[R.how] || R.how || 'نامعلوم') +
           (R.mark && R.how !== 'نشد' && R.k !== 'مکث' ? ' («' + R.mark + '» آخرِ جمله)' : ''));
  }
  if (lost.length) {
    L.push('');
    L.push('— ' + fa(lost.length) + ' حالتِ برنامه‌ریزی‌شده که در صدا ننشست —');
    L.push('(معمولاً یعنی جدولِ تلفظ شمارِ جمله‌های آن بخش را عوض کرد و آن بخش بی‌حالت خوانده شد، ' +
           'تا حالت روی جملهٔ کناری ننشیند.)');
    for (var u = 0; u < lost.length; u++) {
      L.push('• ' + lost[u].k + ' · بخشِ ' + fa(lost[u].seg) + ' — «' + lost[u].t.slice(0, 120) + '»' +
             (lost[u].w ? ' — چرا: ' + lost[u].w : ''));
    }
  }
  return L.join('\n');
}

/** نوشتن یا بازنویسیِ همان فایل — ارسالِ دوباره دومی نمی‌سازد. */
function speakMoodFileSave_(folder, baseName, ep, times, label) {
  try {
    if (!folder || CFG.SPEAK_MOOD_FILE === false) return false;
    var nm = speakMoodFileName_(baseName);
    var body = speakMoodFileText_(ep, times, label || baseName);
    var it = folder.getFilesByName(nm);
    if (it.hasNext()) { it.next().setContent(body); return true; }
    folder.createFile(Utilities.newBlob(body, 'text/plain', nm));
    return true;
  } catch (e) {
    try { logLine_('فایلِ «حالت‌ها و نشانه‌ها» نوشته نشد: ' + String(e.message || e).slice(0, 120)); } catch (e2) {}
    return false;
  }
}

/**
 * خلاصهٔ سبکِ مکث برای کارنامه: `{by, n, add, t0, t1, his}` — درصدها گرد،
 * `null` وقتی گوینده‌ای با کارتِ سنجیده نخوانده. «سهمِ گفتار» از قاب‌هایی که
 * واقعاً سنجیده شدند (`gv`)، پیش و پس از سکوتِ افزوده.
 */
function speakStyleSum_(M, gy) {
  if (!M || !M.gaps) return null;
  var g = M.gaps, out = { by: String(g.src || M.by || ''), n: gy.n,
                          add: Math.round(gy.add * 10) / 10, t0: 0, t1: 0,
                          his: Number(g.talk) || 0,
                          inS: Number(g.inS) || 0, sent: Number(g.sent) || 0,
                          para: Number(g.para) || 0 };
  if (gy.t > 0) {
    out.t0 = Math.round(gy.v * 100 / gy.t);
    out.t1 = Math.round(gy.v * 100 / (gy.t + gy.add * 100));
  }
  return out;
}

/** «مکث‌ها به اندازهٔ گلدوز: … سهمِ گفتار ۸۶٪ ⇒ ۸۱٪ (خودش ۷۹٪)» — یک سطر. */
function speakStyleLine_(sty) {
  if (!sty) return '';
  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
  var L = 'مکث‌ها به اندازهٔ ' + sty.by + ': ' +
          (sty.n ? fa(sty.n) + ' جا، ' + fa(sty.add) + ' ثانیه سکوت افزوده شد'
                 : 'هیچ مکثی کوتاه‌تر از اندازهٔ او نبود');
  if (sty.t0) {
    L += '؛ سهمِ گفتار ' + fa(sty.t0) + '٪' + (sty.n ? ' ⇒ ' + fa(sty.t1) + '٪' : '') +
         (sty.his ? ' (خودش ' + fa(sty.his) + '٪)' : '');
  }
  return L;
}

/** «۹ حالت: آرام ۱:۲۰ · …» — کوتاه، برای سرِ ایمیل و کپشن. */
function speakMoodShort_(rec) {
  if (!rec) return '';
  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
  if (!rec.on) return '';
  if (!rec.got) {
    var sl0 = speakStyleLine_(rec.sty);
    return 'حالت‌ها: هیچ — ' + String(rec.why || 'نامعلوم') + (sl0 ? ' · ' + sl0 : '');
  }
  var line = String(rec.line || '').split('\n')[0].replace(/^حالت‌ها:\s*/, '');
  var sl = speakStyleLine_(rec.sty);
  return 'حالت‌ها (' + fa(rec.got) + '): ' + line.slice(0, 300) +
         (rec.by ? ' · با شیوهٔ ' + rec.by : '') + (sl ? ' · ' + sl : '');
}

/**
 * خطِ روزانهٔ «لحن»: حالت‌ها و نشانه‌ها با هم، چون هر دو یک پرسش‌اند —
 * «متن آن‌طور که باید خوانده شد؟». **هر روز**، حتی وقتی سالم است (۵٫۹۰).
 * فقط Script Properties — هیچ خواندنی از هاب (۷٫۶۳/۷٫۷۲).
 */
function speakMoodStatus_() {
  var out = { ok: true, on: speakMoodsOn_(), line: '', last: null, eps: 0,
              plan: 0, got: 0, lost: 0, faults: 0, pr: null, prOk: true };
  var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
  var L = [];
  try { L = JSON.parse(props_().getProperty(PK.SPEAK_MOODS) || '[]'); } catch (e) { L = []; }
  if (!(L instanceof Array)) L = [];
  for (var i = 0; i < L.length; i++) {
    out.eps++; out.plan += Number(L[i].plan) || 0; out.got += Number(L[i].got) || 0;
    out.lost += Number(L[i].lost) || 0; if (L[i].fault) out.faults++;
  }
  var last = L.length ? L[L.length - 1] : null;
  out.last = last;
  /* نشانه‌های لحن از کارنامهٔ اعراب (`speakSkipRecord_` همان متن را دارد). */
  var need = Number(CFG.SPEAK_PROSODY_MIN);
  if (!isFinite(need) || need <= 0) need = 3;
  try {
    var S = JSON.parse(props_().getProperty(PK.SPEAK_SKIP) || '[]');
    var sl = (S instanceof Array && S.length) ? S[S.length - 1] : null;
    if (sl && typeof sl.pr === 'number') {
      out.pr = sl.pr; out.prKinds = Number(sl.pk) || 0; out.prLabel = String(sl.l || '');
      out.prOk = sl.pr >= need;
    }
  } catch (eS) {}
  var parts = [];
  if (!out.on) parts.push('حالت‌ها در قسمت‌ها: خاموش (تصمیم)');
  else if (!last) parts.push('حالت‌ها در قسمت‌ها: روشن — هنوز هیچ قسمتی با آن ساخته نشده');
  else {
    var hw = last.how || {}, hl = [];
    for (var k in hw) if (Object.prototype.hasOwnProperty.call(hw, k)) hl.push(fa(hw[k]) + ' ' + k);
    parts.push('حالت‌ها، قسمتِ آخر («' + last.l + '»): ' +
               (last.got ? fa(last.got) + ' حالت نشست' + (hl.length ? ' (' + hl.join('، ') + ')' : '')
                         : 'هیچ — ' + String(last.why || '')) +
               (last.lost ? '؛ ' + fa(last.lost) + ' حالتِ برنامه‌ریزی‌شده ننشست' : '') +
               (last.by ? '؛ با شیوهٔ ' + last.by + ' (مکث ' + fa(last.pz) + ' ثانیه از ' + last.pzs + ')' : ''));
    if (last.sty) parts.push(speakStyleLine_(last.sty));
    if (last.fault) out.ok = false;
  }
  if (out.pr !== null) {
    parts.push('نشانه‌های لحن در «' + out.prLabel + '»: ' + fa(out.pr) + ' در هزار نویسه' +
               ' (' + fa(out.prKinds) + ' نوع؛ کف ' + fa(need) + ')');
    if (!out.prOk) out.ok = false;
  }
  out.line = parts.join(' · ');
  if (!out.ok) {
    out.line = '⚠️ ' + out.line + ' — ' +
      (last && last.fault ? 'حالت‌ها کامل اجرا نشد: ' + String(last.why || (last.lost + ' گم شد')) : '') +
      (!out.prOk ? (last && last.fault ? '؛ ' : '') + 'نشانه‌گذاریِ لحن زیرِ کف ماند' : '');
  }
  return out;
}

/**
 * یافته‌ای که می‌مانَد — جمله‌ای در ایمیل فردا جایش را به جملهٔ دیگری می‌دهد.
 * دو قسمتِ پیاپی با ایراد ⇒ یافتهٔ کد در صفِ نسخهٔ بعد. یک قسمت هیچ: یک شبِ
 * بد باید شبِ بد بمانَد (۷٫۴۰).
 */
function speakMoodGates_(hub, st) {
  try {
    var L = JSON.parse(props_().getProperty(PK.SPEAK_MOODS) || '[]');
    if (!(L instanceof Array) || L.length < 2) return false;
    var a = L[L.length - 1], b = L[L.length - 2];
    if (!(a && b && a.fault && b.fault)) return false;
    logSelfFinding_(hub || null, {
      priority: 'جدی', category: 'تلفظ', key: 'speak-moods-fault',
      title: 'حالت‌های لحن در دو قسمتِ پیاپی کامل اجرا نشد',
      detail: '«' + a.l + '»: ' + (a.why || (a.lost + ' از ' + a.plan + ' نشست')) +
              ' · «' + b.l + '»: ' + (b.why || (b.lost + ' از ' + b.plan + ' نشست')),
      instruction: 'سه جا را به ترتیب ببین: (۱) `ep.__moods` در `_episode.json`ِ همان ' +
                   'قسمت — نقشه ساخته شد؟ `why` چه می‌گوید؟ (۲) اگر ساخته شد و نشست، ' +
                   'شمارِ جمله‌ها پس از جدولِ تلفظ عوض شده (`speakSegPieces_`)، یا ' +
                   '`_times.json` فیلدِ `mo` ندارد. (۳) اگر مدل جواب نداد، `geminiText_`. ' +
                   'دوباره ثبت کردنِ همین یافته جواب نیست.',
      owner: ROWNER_CODE
    });
    return true;
  } catch (e) { return false; }
}

/** متنِ قاعده‌ها برای پرامپت — یک بار ساخته می‌شود، دو جا مصرف. */
function speakTrapText_() {
  var L = [];
  for (var i = 0; i < SPEAK_TRAPS.length; i++) L.push('- ' + SPEAK_TRAPS[i]);
  return L.join('\n');
}

/** امضای یک متن، برای اینکه نسخهٔ صوتی به متنِ عوض‌شده نچسبد. */
function speakHash_(t) {
  var s = speakCmp_(t), h = 5381;
  for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36) + ':' + s.length;
}

/**
 * جمله‌های یک متن، بر پایهٔ نشانه‌های پایانِ جمله. یک نسخه، چند مصرف.
 *
 * ══ «…» مرزِ جمله نیست (اصلاحِ ۶٫۳۰) ══
 * `speakBone_` سه‌نقطه را جزوِ نشانه‌های *عبارت‌بندی* می‌داند و در مقایسه
 * برمی‌داردش — یعنی مدل حق دارد اضافه‌اش کند. و پرامپت هم صریح یادش می‌دهد:
 * «برای مکثِ بلندتر یا جملهٔ ناتمام «…»».
 *
 * ولی این تابع سه‌نقطه را مرزِ جمله می‌شمرد. نتیجه‌اش تا ۶٫۲۹: هر متنی که
 * مدل در آن یک «…» می‌گذاشت، در نسخهٔ علامت‌دار یک جملهٔ بیشتر داشت،
 * `speakPair_` شمارها را ناهم‌خوان می‌دید و کلِ متن را **یکجا** به بازبین
 * می‌داد. یعنی همان مسیرِ جمله‌به‌جملهٔ تازه‌ساخته، دوباره مرده — و بی هیچ
 * خطایی، چون سقوط به «یکجا» یک رفتارِ مجازِ اعلام‌شده است.
 *
 * دو تعریف از «مرزِ جمله» در یک فایل یعنی روزی یکی‌شان بی‌صدا برنده می‌شود.
 * تعریف یکی است: `.!؟?` مرز است، `،؛:—–…` عبارت‌بندی.
 */
function speakSentences_(text) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return [];
  var parts = [], buf = '';
  for (var i = 0; i < t.length; i++) {
    buf += t.charAt(i);
    if ('.!؟?'.indexOf(t.charAt(i)) !== -1 &&
        (i + 1 >= t.length || t.charAt(i + 1) === ' ')) { parts.push(buf.trim()); buf = ''; }
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

/** بریدنِ متن به تکه‌های جمله‌مرزِ حداکثر n نویسه‌ای، برای اعراب‌گذاریِ تکه‌تکه. */
function speakPieces_(text, cap) {
  var t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return [];
  if (t.length <= cap) return [t];
  var out = [], cur = '';
  var parts = speakSentences_(t);
  for (var j = 0; j < parts.length; j++) {
    var s = parts[j];
    if (!s) continue;
    if (cur && (cur + ' ' + s).length > cap) { out.push(cur); cur = s; }
    else cur = cur ? cur + ' ' + s : s;
    while (cur.length > cap) {                       // جملهٔ غول‌آسا: روی فاصله ببُر
      var cut = cur.lastIndexOf(' ', cap);
      if (cut < cap * 0.5) cut = cap;
      out.push(cur.slice(0, cut).trim());
      cur = cur.slice(cut).trim();
    }
  }
  if (cur) out.push(cur);
  return out;
}

var SPEAK_SALVAGE_ = { pieces: 0, kept: 0, dropped: 0 };
/* شاهدِ آخرین ترمیمِ واژه‌های بی‌اعراب (۸.۳۲): چند واژه پرسیده شد، چند
   پذیرفته، چند به‌خاطرِ تغییرِ حروف رد. `speakReview_` روی پروندهٔ قسمت
   (`__fill`) جمعش می‌کند تا از اجرای بعد هم دیده شود. */
var SPEAK_FILL_LAST_ = null;

/**
 * ══ یک واژهٔ خراب نباید هشتاد‌وهفت واژهٔ سالم را با خود ببرد (۶٫۸۹) ══
 *
 * این پنجمین حمله به یک عددِ واحد است: «۴۲٪ بخش‌ها بی‌اعراب خوانده شد».
 * ۶٫۲۹ نیم‌فاصله را بخشید، ۶٫۷۶ شکلِ حرف را، ۶٫۷۸ و ۶٫۸۵ دو رسمِ کسرهٔ
 * اضافه را. هر چهار تا درست بودند و عدد از ۴۸٪ به ۴۲٪ آمد و ایستاد.
 *
 * چون هر چهار تا یک سؤال می‌پرسیدند: «آیا این تفاوت واقعی است؟» و این بار
 * جواب **بله** است. نمونهٔ گزارشِ امروز را محلی بازتولید کردم و همان
 * رشته درآمد: («می‌خورد.ابهام» ← «می‌خرد.ابهام»). مدل یک «و» را انداخته.
 * ردکردنش درست است.
 *
 * غلط، *اندازهٔ* ردکردن است. آن بخش هشتادوهشت واژه دارد و یکی‌شان خراب
 * است؛ ما هر هشتادوهشت را بی‌اعراب می‌خوانیم. آزمونِ محلی: چهار جمله، فقط
 * چهارمی خراب — کلِ بخش رد می‌شود، در حالی که سه جملهٔ اول جداگانه از
 * همین سد رد می‌شوند.
 *
 * پس همان اصلی که speakGraft_ از ۶٫۲۹ دارد — «تعمیر کن، دور نریز» — یک
 * پله بالاتر: جملهٔ خراب متنِ خام می‌مانَد، بقیه اعرابشان را نگه می‌دارند.
 *
 * سه مرزِ سخت:
 *  • مرزِ جمله دستِ مدل نیست. اگر شمارِ جمله‌ها یکی نباشد، هم‌ترازی
 *    نامعلوم است و نامعلوم یعنی نه — دست‌نخورده برمی‌گردد.
 *  • خروجی هرگز از ورودی تهی‌تر نمی‌شود: اگر هیچ جمله‌ای نجات نیافت، ''
 *    برمی‌گردد و مسیرِ فعلی همان کارِ قبلی را می‌کند.
 *  • غلظتِ اعراب همچنان روی کلِ تکه سنجیده می‌شود، نه جمله‌به‌جمله: روی
 *    یک جملهٔ پنج‌واژه‌ای آن سنجه نویز است، نه سنجه.
 */
function speakSalvage_(piece, vowelled) {
  /* جفت‌سازی از `speakPair_` می‌آید، نه از یک بریدنِ تازه. اولین کاری که
     اینجا کردم همین بود — یک `speakSentences_` دومِ خودم نوشتم — و کامنتِ
     بالای همان تابع دقیقاً همین را ممنوع کرده بود: «دو تعریف از مرزِ جمله
     در یک فایل یعنی روزی یکی‌شان بی‌صدا برنده می‌شود.» بدتر: تعریفِ من در
     فایل پایین‌تر بود، پس مسیرِ بازبینیِ speak2 هم بی هیچ خطایی عوض می‌شد.
     `cap: 1` یعنی هر جمله یک جفت، و شمارِ ناهم‌خوان را هم خودش با
     برگرداندنِ یک جفتِ «یکجا» اعلام می‌کند. */
  var pairs = speakPair_(piece, vowelled, 1);
  if (pairs.length < 2) return '';
  var out = [], kept = 0, dropped = 0;
  for (var i = 0; i < pairs.length; i++) {
    var g = speakGraft_(pairs[i][0], pairs[i][1]);
    if (g && verifySpeak_(pairs[i][0], g)) { out.push(g); kept++; }
    else { out.push(pairs[i][0]); dropped++; }
  }
  if (!kept) return '';
  var joined = out.join(' ');
  // سدِ غلظت سرِ جای خودش می‌مانَد؛ فقط دیگر همه‌یا‌هیچ نیست.
  if (!speakVowelledOk_(piece, joined)) return '';
  SPEAK_SALVAGE_.pieces++;
  SPEAK_SALVAGE_.kept += kept;
  SPEAK_SALVAGE_.dropped += dropped;
  return joined;
}

/**
 * اعراب‌گذاریِ یک تکه با مدل. برمی‌گرداند متنِ اعراب‌دار یا '' (شکست).
 * قاعدهٔ سختِ پرامپت: «هیچ چیزی جز افزودنِ اعراب». نتیجه همین‌جا وارسی
 * می‌شود؛ اگر مدل واژه‌ای را عوض کرده باشد، جواب دور انداخته می‌شود.
 */
/* آخرین علتِ ردِ اعراب — برای اینکه «۵۰٪ رد شد» بشود «کدام سد رد کرد».
   ایمیلِ ۲۹–۳۰ اوت دو روزِ پیاپی گفت «سدِ وارسی دارد کارِ اعراب‌گذار را دور
   می‌ریزد» و هیچ‌کس — نه ناظر، نه ما — نمی‌توانست بگوید کدام سد: مدل جواب
   نمی‌دهد؟ واژه عوض می‌کند؟ اعراب کم می‌گذارد؟ عددِ بی‌تشخیص، اقدام‌پذیر
   نیست؛ همین نبودِ تشخیص بود که آن هشدار را دو روز بی‌جواب گذاشت. */
var VOWEL_LAST_WHY_ = '';
/* آیا جوابِ ردشده **نزدیک** به متن بود (همان واژه‌ها، یک ناهم‌خوانیِ ریز) یا
   بی‌ربط؟ (۸.۳۳) — مدارشکن فقط دومی را «در دسترس نیست» می‌شمارد. */
var VOWEL_LAST_NEAR_ = false;
function speakOverlap_(plain, v) {
  try {
    var ez = speakEzafePrep_(plain, v);
    var A = speakBone_(ez.p).split(' ').filter(Boolean);
    var B = speakBone_(ez.v).split(' ').filter(Boolean);
    if (!A.length) return 0;
    var bag = Object.create(null), hit = 0;
    for (var i = 0; i < B.length; i++) bag[B[i]] = (bag[B[i]] || 0) + 1;
    for (var j = 0; j < A.length; j++) if (bag[A[j]] > 0) { bag[A[j]]--; hit++; }
    return hit / A.length;
  } catch (e) { return 0; }
}
function vowelWhyOf_(piece, v) {
  VOWEL_LAST_NEAR_ = false;
  if (!v || !String(v).trim()) return 'مدل جواب نداد';
  if (!verifySpeak_(piece, v)) {
    VOWEL_LAST_NEAR_ = speakOverlap_(piece, v) >= 0.6;
    return 'واژه‌ها ناهم‌خوان' + speakDiff_(piece, v);
  }
  /* اعرابِ کم یعنی مدل جواب داده و واژه‌ها همان‌اند — «در دسترس نیست» نیست.
     ولی جوابی که **هیچ** اعرابی ندارد کارِ اعراب‌گذار را نکرده و همان «در
     دسترس نیست» است؛ ادامه‌دادن با آن فقط فراخوان می‌سوزاند. */
  if (!speakVowelledOk_(piece, v)) {
    VOWEL_LAST_NEAR_ = /[\u064B-\u0653\u0655-\u065F\u0670]/.test(String(v));
    return 'اعرابِ ناکافی';
  }
  return '';
}

/**
 * نخستین واژه‌ای که فرق کرده — کوتاه، برای نوشتن کنارِ علتِ رد (۶٫۷۶).
 *
 * ══ چرا این پیش از هر اصلاحِ دیگری لازم بود ══
 * سه هفته «۴۸٪ بخش‌ها بی‌اعراب» گزارش می‌شد و علت همیشه یک جمله بود:
 * «واژه‌ها ناهم‌خوان». کدام واژه؟ هیچ‌جا نوشته نمی‌شد. پس تشخیص فقط از راهِ
 * حدس ممکن بود، و حدس همان چیزی است که این ریپو بارها بابتش نسخه سوزانده.
 * حالا هر رد، شاهدِ خودش را با خود می‌آورد — همان درسِ حلقهٔ نمودارها (۶٫۶۵).
 */
function speakDiff_(plain, vowelled) {
  try {
    var ez = speakEzafePrep_(plain, vowelled);
    var A = speakBone_(ez.p).split(' ');
    var B = speakBone_(ez.v).split(' ');
    for (var i = 0; i < Math.max(A.length, B.length); i++) {
      if (A[i] === B[i]) continue;
      var a = A[i] === undefined ? '—' : A[i];
      var b = B[i] === undefined ? '—' : B[i];
      return ' («' + a.slice(0, 24) + '» ← «' + b.slice(0, 24) + '»' +
             (A.length !== B.length
               ? '، ' + A.length + '↔' + B.length + ' واژه' : '') + ')';
    }
    return A.length === B.length ? ' (فقط نشانه‌گذاری)' : '';
  } catch (e) { return ''; }
}

function vowelizePiece_(piece, opt) {
  var marks = CFG.SPEAK_MARKS !== false;
  var prompt =
    'کارِ تو: اعراب‌گذاریِ حداقلی و نشانه‌گذاریِ آواییِ این متن.\n' +
    'این متن قرار است به یک مدلِ گفتارساز داده شود تا با صدای بلند خوانده شود. ' +
    'باید طوری علامت‌گذاری‌اش کنی که هیچ واژه‌ای غلط خوانده نشود ' +
    'و جمله‌ها روان و عبارت‌به‌عبارت خوانده شوند — نه واژه‌به‌واژه.\n' +
    '**اول هر جمله را بفهم، بعد اعراب بگذار**: واژهٔ چندمعنا اعرابش را از ' +
    'معنایش در همین جمله می‌گیرد، نه از شکلِ آشناترش.\n' +
    'ابزارهایت:\n' +
    '۱) اعراب، بر پایهٔ تلفظِ فارسیِ معیارِ ایران (لهجهٔ تهرانی). ' + SPEAK_MINIMAL_RULE + '\n' +
    '۲) و بس. نیم‌فاصله‌ها را **همان‌طور که هست** بگذار و باش: نه یکی اضافه کن، ' +
    'نه یکی کم. نیم‌فاصلهٔ نابه‌جا وسطِ یک واژه، آن واژه را دوتکه می‌کند و ' +
    'بدتر از نبودِ اعراب است.\n' +
    // پیشگیری، در کنارِ تعمیرِ speakGraft_: عادتِ ابزارهای عربی همین است.
    '۲-ب) حرف‌ها را فارسی بنویس: «ی» و «ک» (نه «ي» و «ك»)، «ه» (نه «ة»)، ' +
    'و هیچ کشیده‌ای (ـ) لای واژه نگذار.\n' +
    (marks
      ? '۳) **نشانه‌گذاریِ لحن — این نیمهٔ دومِ کار است، نه تزئین.** گفتارساز ' +
        'دستورِ لحن را نمی‌پذیرد، پس تنها راهِ رساندنِ حال و روح، خودِ نشانه‌هاست. ' +
        'از این جدول استفاده کن و جای هر نشانه را از **معنای جمله** دربیاور، ' +
        'نه از روی شمارش:\n' + speakProsodyText_() + '\n' +
        '  • پایان‌بندیِ هر جمله را به حالِ همان جمله عوض کن: پرسش ⇒ «؟»، ' +
        'شور یا تحکم ⇒ «!»، بازخواست ⇒ «؟!»، ناگفته و معلق ⇒ «…». نقطهٔ ساده ' +
        'فقط برای جمله‌های خبریِ خنثی بماند.\n' +
        '  • «…» فقط **پایانِ** جمله، جای نقطه. برای تعلیقِ میانِ جمله «—» یا ' +
        '«،» به کار ببر — سه‌نقطهٔ میانی شمارِ جمله‌ها را عوض می‌کند و رد می‌شود.\n' +
        '  • این سه را **هرگز** به کار نبر: کشیدنِ حروف («نههههه»)، فاصله بین ' +
        'حروف («ک-م-ک»)، و بولد. هر سه املای واژه را عوض می‌کنند و وارسی ردشان ' +
        'می‌کند، و آن‌وقت کلِ این بخش بی‌اعراب خوانده می‌شود.\n'
      : '۳) نشانه‌گذاری و فاصله‌ها را هم دست نزن — نه ویرگولی اضافه کن، نه کم.\n') +
    'دام‌هایی که باید بگردی و ببندی:\n' + speakTrapText_() + '\n' +
    'قاعدهٔ سخت: هیچ واژه‌ای را اضافه، کم، جابه‌جا یا اصلاح نکن. ' +
    'هیچ عدد یا نامی را عوض نکن. ' +
    /* ══ این دستور از ۸.۰۸ برگشت ══
       پیش از این می‌گفت «نقطه و علامتِ پرسش و تعجب همان‌جا بمانند» — یعنی
       دقیقاً همان لحنی را قدغن می‌کرد که صاحبِ برنامه خواسته. مرزِ جمله
       همان‌جا می‌مانَد (شمارش کم نمی‌شود، و `speakSentOk_` نگهبانش است)،
       ولی **رنگِ** آن مرز مالِ مدل است. */
    (marks ? 'جمله‌ها را به هم نچسبان و دو تکه نکن — شمارِ پایان‌بندی‌ها همان بمانَد؛ ' +
             'ولی **نوعِ** هر پایان‌بندی را به حالِ همان جمله عوض کن. '
           : 'فاصله‌ها و نشانه‌ها همان بمانند. ') +
    'خروجی فقط خودِ متنِ علامت‌گذاری‌شده در فیلد v.\n\n' + piece;
  try {
    var r = geminiText_(prompt, SPEAK_SCHEMA, 8192, opt && opt.model ? { model: opt.model } : undefined);
    // تعمیرِ نیم‌فاصله *پیش از* سد، نه بعدش: عیبی که قابلِ تعمیر است نباید
    // به قیمتِ افتادنِ کلِ اعرابِ این بخش تمام شود (۶٫۲۹).
    var v = speakGraft_(piece, r && r.v ? String(r.v) : '');
    VOWEL_LAST_WHY_ = vowelWhyOf_(piece, v);
    if (!VOWEL_LAST_WHY_) return v;
    // جوابِ اول نگه داشته می‌شود: اگر تلاشِ دوم هم رد شد، شاید جمله‌های
    // سالمِ همین یکی بیشتر باشند. دور انداختنش هزینه‌ای ندارد جز یک متغیر.
    var v1 = v;
    // یک تلاشِ دوم با دمای صفر ذهنی: همان پرامپت، شاید ایندفعه وفادار بماند
    r = geminiText_(prompt + '\n\nیادآوری: خروجی باید واژه‌به‌واژه همین متن باشد، فقط با اعراب و نشانه.',
                    SPEAK_SCHEMA, 8192, opt && opt.model ? { model: opt.model } : undefined);
    v = speakGraft_(piece, r && r.v ? String(r.v) : '');
    VOWEL_LAST_WHY_ = vowelWhyOf_(piece, v);
    if (!VOWEL_LAST_WHY_) return v;
    // هر دو تلاش رد شد. پیش از دورانداختنِ کلِ تکه، جمله‌به‌جمله نجات:
    // آنچه سالم است می‌مانَد، خرابْ خام خوانده می‌شود.
    var sv = speakSalvage_(piece, v) || speakSalvage_(piece, v1);
    if (sv) {
      VOWEL_LAST_WHY_ = '';
      return sv;
    }
    /* ══ نجاتِ واژه‌به‌واژه (۹.۰۶) ══ قسمتِ ۷۳ دو بخش از شش را **بی اعراب** خواند: مدل یک واژهٔ محاوره را
       «درست» کرده بود («بیان» ← «بیاین») و دیگری یک نیم‌فاصله گذاشته بود («راهروهای» ← «راهروها‌ی»)، و
       برای یک واژه کلِ بخش رفت. اعرابِ همان جواب روی حروفِ **خودِ متن** منتقل می‌شود (`speakTransfer_`،
       همان راهِ ۹.۰۰ برای Cowork): حرف‌ها هرگز عوض نمی‌شوند، پس وارسی ساختاراً می‌گذرد، و فقط واژه‌ای که
       مدل دستکاری کرد بی‌اعراب می‌ماند — نه کلِ بخش. */
    var tw = speakTransfer_(piece, v), tw1 = v1 ? speakTransfer_(piece, v1) : { cov: -1 };
    var tb = tw.cov >= tw1.cov ? tw : tw1;
    if (tb.cov >= (Number(CFG.SPEAK_XCHECK_COVER) || 0.6) && verifySpeak_(piece, tb.t) && speakVowelledOk_(piece, tb.t)) {
      VOWEL_LAST_WHY_ = '';
      return tb.t;
    }
  } catch (e) { if (!VOWEL_LAST_WHY_) VOWEL_LAST_WHY_ = 'خطا: ' + String(e.message || e).slice(0, 60); }
  return '';
}

// --------------------------------------------------- بازبینیِ دومِ متنِ صوتی

/**
 * ══ چرا یک پاسِ دوم، و چرا «دقایقی بعد» ══
 * خواستهٔ کاربر عیناً: «بعد از یک بار نوشته حتماً دقایقی بعدش مجدد بررسی بشه
 * ببینه درست نوشته شده همه چیز تا اگر لازم شد اصلاح بشه … این بررسی مجدد
 * خیلی مهمه». و دلیلِ فنی‌اش از خودِ خواسته هم قوی‌تر است:
 *
 * تا ۶٫۱۹ هیچ سدی معنایی نبود. verifySpeak_ می‌گوید «همان واژه‌هاست»،
 * speakVowelledOk_ می‌گوید «نشانه کم نیست». هیچ‌کدام نمی‌گویند «نشانه‌ها
 * درست‌اند». «بایستیم» با فتحه روی ب از هر دو رد می‌شود — و در گوش «با» است.
 *
 * نوشتن و بازبینی دو فراخوانِ جدا با دو کارِ جدایند: اولی می‌نویسد، دومی
 * *قضاوت* می‌کند. یک فراخوان که هم بنویسد هم قضاوت کند، جوابِ خودش را
 * تأیید می‌کند — و همان است که سه نسخه پیاپی «درست شد» گفت و نشده بود.
 */
var SPEAK_REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    v: { type: 'string' },      // متنِ اصلاح‌شده (کاملِ همان تکه)
    n: { type: 'string' },      // چند مورد اصلاح شد
    note: { type: 'string' },   // یک سطر: چه چیزی غلط بود
    hard: { type: 'string' }    // «واژه => املای آوایی» در سطرهای جدا
  },
  required: ['v']
};

/**
 * بازبینیِ یک تکه. برمی‌گرداند { t, n, note, hard } یا null (بی‌تغییر/ناموفق).
 * متنِ ساده هم داده می‌شود، چون بازبین باید بتواند بگوید «این اعراب با آن
 * واژه نمی‌خوانَد» — با دیدنِ فقط نسخهٔ اعراب‌دار، غلط را طبیعی می‌بیند.
 */

/**
 * ══ واژه‌هایی که هیچ علامتی نگرفته‌اند ══
 *
 * `speakCover_` شمارشان را می‌دهد؛ این خودشان را. و همین تفاوت، تفاوتِ
 * «گزارش» با «اصلاح» است: تا وقتی فقط درصد را می‌دانیم، تنها کاری که از
 * دستمان برمی‌آید نوشتنِ چند واژه در یک جدول است — که ریشه را نمی‌بندد،
 * چون فردا واژهٔ دیگری بی‌علامت می‌مانَد.
 */
function speakBareWords_(v, cap) {
  var H = 'ً-ْٰ';
  var seen = {}, out = [];
  try {
    var ws = String(v || '').match(new RegExp('[ء-يٮ-ۿ‌' + H + ']+', 'g')) || [];
    for (var i = 0; i < ws.length && out.length < (cap || 60); i++) {
      var w = ws[i];
      if (w.replace(new RegExp('[' + H + '‌]', 'g'), '').length < 3) continue;
      if ((new RegExp('[' + H + ']')).test(w)) continue;
      if (CFG.SPEAK_MINIMAL !== false && faCommon_(speakWordKey_(w))) continue;   // ۲۱.۷: واژهٔ رایج پرسیده نمی‌شود
      if (seen[w]) continue;
      seen[w] = true; out.push(w);
    }
  } catch (e) {}
  return out;
}

var SPEAK_FILL_SCHEMA = {
  type: 'object',
  properties: { w: { type: 'array', items: { type: 'string' } } },
  required: ['w']
};

/**
 * ══ ترمیمِ هدف‌دار: فقط واژه‌های بی‌علامت ══
 *
 * چرا این و نه «دوباره بنویس»: نوشتنِ دوبارهٔ کلِ متن هم گران است و هم هر
 * بار یک شانسِ تازه برای خرابیِ چیزی که درست بود. این‌جا فقط فهرستِ
 * واژه‌های بی‌علامت می‌رود و فقط همان‌ها برمی‌گردند.
 *
 * و **سدِ هویتِ حروف** همان سدِ تبِ «تلفظ» است: اگر حروفِ جوابِ مدل با
 * حروفِ واژه یکی نباشد، آن واژه دور انداخته می‌شود. یعنی بدترین حالتِ یک
 * جوابِ بد «همان واژهٔ بی‌علامتِ قبلی» است، نه یک واژهٔ عوض‌شده — که پس از
 * وارسی می‌نشیند و هیچ سدی پشتش نیست.
 *
 * برمی‌گرداند { t, filled } یا `null` اگر کاری نشد.
 */
function speakFillBare_(vowelled, words) {
  if (!words || !words.length) return null;
  var H = new RegExp('[ً-ْٰ]', 'g');
  var bare = function (t) { return String(t || '').replace(H, ''); };
  var prompt =
    'این واژه‌های فارسی هیچ اعرابی ندارند و قرار است بلند خوانده شوند.\n' +
    'برای هر کدام **همان واژه** را با اعرابِ لازم برای خوانشِ درست در فارسیِ معیارِ ایران ' +
    '(لهجهٔ تهرانی) برگردان. ' + SPEAK_MINIMAL_RULE + '\n\n' +
    'قاعدهٔ سخت — هر کدام را بشکنی، آن واژه دور انداخته می‌شود:\n' +
    '• حروف دقیقاً همان بمانند. نه حرفی اضافه، نه کم، نه عوض.\n' +
    '• نیم‌فاصله همان‌جا که هست بماند.\n' +
    '• «ی» و «ک» فارسی بنویس، نه «ي» و «ك».\n' +
    '• فقط اعراب اضافه کن: فتحه، کسره، ضمه، سکون — تشدید فقط جایی که نبودنش خوانش را عوض می‌کند.\n' +
    '• ترتیب و شمارِ فهرست را نگه دار: به‌ازای هر ورودی دقیقاً یک خروجی.\n\n' +
    'فهرست:\n' + words.join('\n');
  /* ══ شاهد، چون ۱۲٪ ماند و هیچ‌جا نگفت چرا (۸.۳۲) ══
     از ۸.۰۴ این ترمیم هست و پوششِ واژه‌ای ۱۲ تا ۱۳ درصد ماند. سه علتِ
     ممکن با سه درمانِ متفاوت — مدل جواب نداد، جواب داد و سدِ حروف ردش کرد،
     یا پذیرفته شد و جایش در متن پیدا نشد — و هیچ‌کدام شمرده نمی‌شد. */
  var stat = { a: words.length, g: 0, k: 0, r: 0, x: '', s: 0, s2: 0 };
  SPEAK_FILL_LAST_ = stat;
  var map = {};
  /* یک دور: پاسخ را با فهرست جفت می‌کند و آنچه بی‌تغییر برگشت را برمی‌گرداند. */
  var take = function (ws, got) {
    var same = [];
    for (var i = 0; i < ws.length && i < got.length; i++) {
      /* «ي/ك» عربی، کشیده و همزهٔ اضافه حرف نیستند و جوابِ درست را نباید
         بی‌جهت رد کنند؛ همزهٔ اضافه هم **برداشته** می‌شود، چون واژه بی بافت
         پرسیده شده و اضافهٔ درست را از این‌جا نمی‌شود دانست. و نشانهٔ غیرعربی
         (عبری U+0591–U+05C7، ترکیبیِ لاتین U+0300–U+036F) هم برداشته می‌شود:
         «روشن ⇒ روֹشَن» به‌خاطرِ یک حولمِ عبری کاملاً رد می‌شد (۸.۷۲) و آن نشانه
         در گفتارساز هم معنایی ندارد. */
      var to = String(got[i] || '').trim()
        .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u0640\u0654\u0591-\u05C7\u0300-\u036F]/g, '');
      if (!to) continue;
      if (to === ws[i]) { same.push(ws[i]); continue; }
      if (bare(to) !== ws[i]) {                  // حروف عوض شده ⇒ دور
        stat.r++;
        if (!stat.x) stat.x = ws[i] + ' ⇒ ' + to.slice(0, 30);
        continue;
      }
      stat.k++;
      /* سدِ «جوابِ بی‌اعراب» این‌جا لازم نیست: `ws` همیشه بی‌علامت می‌آید، پس جوابی
         که هم حروفش یکی مانده و هم با خودِ واژه یکی نیست، ناچار علامت دارد. */
      map[ws[i]] = to;
    }
    return same;
  };
  var r = null;
  try { r = geminiText_(prompt, SPEAK_FILL_SCHEMA, 4096); } catch (e) { return null; }
  var got = (r && r.w) || [];
  stat.g = got.length;
  if (!got.length) return null;
  var same = take(words, got);
  stat.s = same.length;
  /* ══ دورِ دوم برای آنچه بی‌تغییر برگشت (۸.۷۲) ══
     در ده قسمتِ تا ۱۱ اکتبر از ۱۱۴۲ واژهٔ پرسیده ۴۸۷ تا **عیناً بی‌علامت** برگشتند
     («این»، «بیست»، «آغاز») — مدل آن‌ها را بدیهی دید — و بی‌صدا کنار می‌رفتند. پوششِ
     واژه‌ای از همین‌جا بالای سقف ماند. یک پرسشِ کوچکِ دوم فقط برای همان‌ها، با قاعدهٔ
     صریحِ «بدیهی هم علامت می‌گیرد». */
  if (same.length) {
    /* ۲۱.۷: دیگر «حتی بدیهی هم علامت می‌گیرد» نیست — واژهٔ بدیهی بی‌علامت می‌ماند؛ این دور فقط برای واژه‌ای است که
       بی علامت واقعاً غلط خوانده می‌شود، و برگرداندنِ بی‌تغییرِ بقیه جوابِ درست است. */
    var p2 = 'این واژه‌های فارسی را **بی هیچ علامتی** برگرداندی. یک بارِ دیگر نگاه کن: اگر واژه‌ای بی علامت ' +
             'واقعاً غلط خوانده می‌شود (هم‌نگاشت، کمیاب، نامِ خاص)، کمترین نشانه‌ای را که خوانشش را درست می‌کند بگذار. ' +
             'واژهٔ رایج و بدیهی را **بی‌تغییر** برگردان. ' + SPEAK_MINIMAL_RULE + '\n' +
             'حروف، نیم‌فاصله و ترتیب دقیقاً همان؛ فقط نشانهٔ عربیِ اعراب (ً ٌ ٍ َ ُ ِ ّ ْ).\n\n' +
             'فهرست:\n' + same.join('\n');
    var r2 = null;
    try { r2 = geminiText_(p2, SPEAK_FILL_SCHEMA, 4096); } catch (e2) { r2 = null; }
    var got2 = (r2 && r2.w) || [];
    if (got2.length) stat.s2 = same.length - take(same, got2).length;
  }
  var keys = [];
  for (var k in map) if (Object.prototype.hasOwnProperty.call(map, k)) keys.push(k);
  if (!keys.length) return null;

  /* بلندترین اول، وگرنه «هندسه» داخلِ «مهندسه» هم عوض می‌شود. و مرزِ واژه
     با نگاه به نویسهٔ قبل و بعد سنجیده می‌شود، چون فارسی \b ندارد. */
  keys.sort(function (a, b) { return b.length - a.length; });
  var t = String(vowelled || ''), filled = 0;
  var LETTER = /[ء-يٮ-ۿ‌ً-ْٰ]/;
  for (var q = 0; q < keys.length; q++) {
    var w = keys[q], at = 0, n = 0;
    while (true) {
      var p = t.indexOf(w, at);
      if (p < 0) break;
      var before = p > 0 ? t.charAt(p - 1) : '';
      var after = t.charAt(p + w.length);
      if ((!before || !LETTER.test(before)) && (!after || !LETTER.test(after))) {
        t = t.slice(0, p) + map[w] + t.slice(p + w.length);
        at = p + map[w].length; n++;
      } else { at = p + w.length; }
    }
    if (n) filled++;
  }
  return filled ? { t: t, filled: filled } : null;
}

function speakReviewPiece_(plain, vowelled) {
  var prompt =
    'کارِ تو: بازبینیِ نشانه‌گذاریِ متنِ صوتی.\n' +
    'دو متن می‌بینی: «اصل» و «علامت‌گذاری‌شده». دومی قرار است به یک گفتارساز ' +
    'داده شود. کارِ تو نوشتنِ دوباره نیست — *بازبینی* است: بگرد دنبالِ جایی که ' +
    'علامت‌گذاری غلط است یا نیست و باید باشد، و همان‌جا را درست کن.\n\n' +
    'مخصوصاً این دام‌ها را وارسی کن:\n' + speakTrapText_() + '\n\n' +
    /* همان فهرست، همان یک نسخه — دو کپی یعنی روزی یکی کهنه می‌شود. */
    '**و نشانه‌گذاریِ لحن را هم بسنج**، چون گفتارساز دستورِ لحن را نمی‌پذیرد و ' +
    'تنها راهِ رساندنِ حال همین است. هر جمله‌ای که پرسشی یا پرشور یا معلق است و ' +
    'نقطهٔ ساده دارد، پایان‌بندی‌اش غلط است:\n' + speakProsodyText_() + '\n\n' +
    'و دو چیز را جمله‌به‌جمله بسنج، چون پرتکرارترین شکایتِ شنونده همین‌هاست:\n' +
    '- **کسرهٔ اضافهٔ نابه‌جا روی یِ نکره** («درآمدی معاصر» نباید «درآمدیِ ' +
    'معاصر» شود) و برعکس، کسرهٔ اضافهٔ جاافتاده؛\n' +
    '- **هم‌نگاشتی که با معنای جمله نمی‌خواند** — اول بفهم جمله چه می‌گوید، ' +
    'بعد ببین اعرابِ گذاشته‌شده همان واژه است یا واژهٔ دیگری با همین املا.\n\n' +
    'واژه‌ها، فاصله‌ها و نیم‌فاصله‌ها را دست نزن — نیم‌فاصله املای واژه است و ' +
    'اگر تغییرش بدهی تعمیر می‌شود، پس بی‌فایده است. ابزارِ تو اعراب است و ' +
    '(اگر لازم بود) ویرگول و سه‌نقطه و خط‌تیره برای عبارت‌بندی. ' +
    'همچنین: هر جا که با اعرابِ درست هم باز خوانشِ غلط محتمل است، در فیلد hard ' +
    'سطری به شکلِ «واژه => املای آوایی» بنویس (مثال: «بایستیم => بِ‌ایستیم»). ' +
    'حروفِ املای آوایی باید همان حروفِ واژه باشد؛ فقط اعراب و فاصله و ' +
    'نیم‌فاصله فرق کند.\n\n' +
    'قاعدهٔ سخت: واژه‌ها و عددها و مرزِ جمله‌ها عوض نمی‌شوند. اگر چیزی برای ' +
    'اصلاح نبود، همان متنِ علامت‌گذاری‌شده را بی‌تغییر در v برگردان و n را «۰» بگذار.\n\n' +
    '── اصل ──\n' + plain + '\n\n── علامت‌گذاری‌شده ──\n' + vowelled;
  try {
    var r = geminiText_(prompt, SPEAK_REVIEW_SCHEMA, 8192);
    if (!r) return null;
    var v = speakGraft_(plain, r.v ? String(r.v) : '');
    if (!v) return null;
    // همان دو سدِ همیشگی روی خروجیِ بازبین هم — بازبین هم یک مدل است.
    if (!verifySpeak_(plain, v) || !speakVowelledOk_(plain, v)) return null;
    var changed = speakCmp_(v) !== speakCmp_(vowelled) || v !== vowelled;
    return { t: v, changed: changed, n: String(r.n || ''),
             note: String(r.note || ''), hard: String(r.hard || '') };
  } catch (e) { return null; }
}

/**
 * جفت‌کردنِ متنِ ساده و متنِ علامت‌گذاری‌شده، جمله‌به‌جمله.
 *
 * ══ چرا بریدنِ جداگانه جواب نمی‌داد ══
 * نسخهٔ اول هر متن را جداگانه با speakPieces_ می‌بُرید و اگر شمارِ تکه‌ها
 * یکی نبود، کلِ متن را یکجا می‌فرستاد. اندازه‌گیریِ واقعی نشان داد اعراب
 * متن را **۱٫۷۵ برابر** می‌کند، پس شمارِ تکه‌ها تقریباً *هرگز* یکی
 * نمی‌شد: مسیرِ تکه‌تکه کدِ مرده بود و هر بازبینی یکجا می‌رفت — درست همان
 * شکلی که این ریپو هفت بار دیده («تحلیلی نوشته شد و به تصمیمی وصل نشد»)،
 * این بار در کدِ تازهٔ خودم.
 *
 * جمله مرزِ مشترکِ دو متن است: speakBone_ نقطه و پرسش و تعجب را نگه
 * می‌دارد و verifySpeak_ هنگام ذخیرهٔ متن همین را تضمین کرده. پس شمارِ
 * جمله‌ها یکی است و جفت‌کردن روی همان انجام می‌شود؛ گروه‌بندی هم بر پایهٔ
 * طولِ نسخهٔ *اعراب‌دار* است، چون همان است که باید در خروجیِ مدل جا شود.
 */
function speakPair_(plain, vowelled, cap) {
  var ps = speakSentences_(plain), vs = speakSentences_(vowelled);
  // شمارِ جمله‌ها که نخواند، یعنی فرضِ بالا برقرار نیست — یکجا، و صادقانه.
  if (!ps.length || ps.length !== vs.length) return [[plain, vowelled]];
  var out = [], curP = '', curV = '';
  for (var i = 0; i < ps.length; i++) {
    if (curV && (curV.length + vs[i].length + 1) > cap) {
      out.push([curP, curV]); curP = ''; curV = '';
    }
    curP = curP ? curP + ' ' + ps[i] : ps[i];
    curV = curV ? curV + ' ' + vs[i] : vs[i];
  }
  if (curV) out.push([curP, curV]);
  return out;
}

/** بازبینیِ یک متنِ کامل، تکه‌تکه. برمی‌گرداند { t, fixed, notes, hard }. */
function speakReviewText_(plain, vowelled) {
  var pairs = speakPair_(plain, vowelled, 2200);
  var pp = [], vp = [];
  for (var k = 0; k < pairs.length; k++) { pp.push(pairs[k][0]); vp.push(pairs[k][1]); }
  var out = [], fixed = 0, notes = [], hard = [];
  for (var i = 0; i < pp.length; i++) {
    var r = speakReviewPiece_(pp[i], vp[i]);
    if (!r) { out.push(vp[i]); continue; }
    out.push(r.t);
    if (r.changed) {
      fixed++;
      if (r.note) notes.push(r.note.replace(/\s+/g, ' ').trim().slice(0, 160));
    }
    if (r.hard) hard.push(r.hard);
  }
  var t = out.join(' ');

  /* ══ و بعد از بازبینی، **اندازه بگیر و اگر لازم بود ترمیم کن** (۸.۰۴) ══
   *
   * ریشهٔ شکایتِ «پی‌ریزی را pirizi خواند» این نبود که آن واژه در جدولی
   * نبود؛ این بود که **۱۳٪ واژه‌ها اصلاً علامت نمی‌خوردند** و هیچ سازوکاری
   * نه اندازه‌اش می‌گرفت نه اصلاحش می‌کرد. افزودنِ چند واژه به تبِ تلفظ
   * همان چند واژه را می‌بندد و فردا واژهٔ دیگری بی‌علامت می‌مانَد.
   *
   * پس حلقه این‌جا بسته می‌شود: بشمار، و اگر از سقف گذشت، **فقط همان
   * واژه‌ها** را دوباره بپرس. نه بازنویسیِ کلِ متن (گران، و هر بار یک شانسِ
   * تازه برای خراب‌کردنِ چیزی که درست بود) — فقط فهرستِ بی‌علامت‌ها.
   * و اگر ترمیم نشد، متنِ قبلی دست‌نخورده می‌مانَد: بدترین حالت «همان که
   * بود» است، نه بدتر. */
  var filled = 0;
  try {
    var cov = speakCover_(t);
    var floor = Math.max(1, Number(CFG.SPEAK_BARE_MAX_PCT) || 8);
    /* ۲۱.۷: زیرِ اعرابِ حداقلی فقط واژه‌های غیرِ رایج شمرده می‌شوند — چهل‌تایشان در یک بخش کم پیش می‌آید و ترمیم عملاً
       خاموش می‌شد. ده واژهٔ کمیاب برای سنجیدنِ درصد بس است. */
    var minW = CFG.SPEAK_MINIMAL !== false ? 10 : 40;
    if (cov.words >= minW && cov.pct > floor) {
      var bw = speakBareWords_(t, Math.max(10, Number(CFG.SPEAK_FILL_MAX) || 60));
      var fr = speakFillBare_(t, bw);
      /* `verifySpeak_` این‌جا کمربندِ دوم است، نه سدِ اصلی: چون ترمیم فقط
         علامت اضافه می‌کند، امروز راهی نیست که این وارسی سرخ شود. عمداً
         می‌مانَد (سد سرِ در است، نه سرِ یکی از راه‌ها) و عمداً سنجه‌ای
         ندارد — سنجه‌ای که نمی‌تواند سرخ شود، از نبودنش بدتر است. */
      if (fr && fr.t && verifySpeak_(plain, fr.t)) {
        t = fr.t; filled = fr.filled;
        notes.push('ترمیمِ واژه‌های بی‌اعراب: ' + filled + ' از ' + bw.length);
      }
    }
  } catch (eFb) {}

  /* ══ و نیمهٔ دوم: لحن (۸.۰۸) ══
     «اگر ناقص انجام بده چی؟» — این‌جا جوابش است. چگالیِ نشانه‌های لحن
     شمرده می‌شود و اگر از سقف کمتر بود، یک فراخوانِ هدف‌دار **فقط** همین
     را می‌خواهد. مثلِ ۸.۰۴، اندازه‌گیری تصمیم می‌گیرد نه امید. */
  try {
    if (CFG.SPEAK_MARKS !== false) {
      var pr0 = speakProsody_(t);
      var need = Number(CFG.SPEAK_PROSODY_MIN);
      if (!isFinite(need) || need <= 0) need = 3;
      if (pr0.chars >= 300 && pr0.richPer1k < need) {
        /* `.t` سنجیده می‌شود نه خودِ شیء: از ۸٫۲۲ این تابع **همیشه** شیء
           برمی‌گردانَد تا علت را با خود بیاورد، پس `if (mk)` همیشه درست
           می‌شد و متنِ خالی می‌نشست. */
        var mk = speakMarkUp_(t, plain);
        if (mk && mk.t) {
          t = mk.t;
          notes.push('نشانه‌گذاریِ لحن: ' + mk.before.richPer1k + ' ⇒ ' +
                     mk.after.richPer1k + ' نشانهٔ گویا در هزار نویسه (' +
                     mk.after.kinds + ' نوع)' +
                     (mk.ok < mk.blocks ? ' · ' + mk.ok + ' از ' + mk.blocks +
                                          ' بند (' + (mk.why || '') + ')' : ''));
        } else {
          notes.push('نشانه‌گذاریِ لحن کم مانْد (' + pr0.richPer1k +
                     ' نشانهٔ گویا در هزار) و ترمیمش نگرفت' +
                     ((mk && mk.why) ? ': ' + mk.why : '') + '.');
        }
      }
    }
  } catch (ePr) {}

  return { t: t, fixed: fixed, filled: filled, notes: notes, hard: hard.join('\n') };
}

/**
 * «واژه => املای آوایی» را به سطرهای امن تبدیل می‌کند.
 *
 * تنها سدِ اینجا این است: حروفِ جایگزین باید *دقیقاً* حروفِ واژه باشد. تبِ
 * تلفظ پس از وارسی اعمال می‌شود — یعنی هرچه اینجا برود، دیگر هیچ سدی
 * ندارد و برای همیشه روی هر قسمت می‌نشیند. یک سطرِ غلطِ خودکار بدتر از
 * نبودنِ سطر است، پس جایگزینی که *واژهٔ دیگری* باشد رد می‌شود.
 */
function speakHardRows_(hard, cap) {
  var lines = String(hard || '').split(/[\n\r]+/);
  var out = [], seen = {};
  for (var i = 0; i < lines.length && out.length < cap; i++) {
    var m = lines[i].split(/=>|<=|→|—>/);
    if (m.length < 2) continue;
    var a = m[0].replace(/^[\s«"'\-•*]+|[\s»"']+$/g, '').trim();
    var b = m[1].replace(/^[\s«"'\-•*]+|[\s»"']+$/g, '').trim();
    if (!a || !b || a === b) continue;
    if (a.length > 40 || b.length > 60) continue;
    if (speakLetters_(a) !== speakLetters_(b)) continue;   // همان واژه، نه واژهٔ دیگر
    if (!speakLetters_(a)) continue;
    /* ══ سدِ دوم، و مهم‌ترینِ این تابع: تفاوت باید *ساختاری* باشد ══
     *
     * تبِ تلفظ **پس از** وارسی اعمال می‌شود و جهانی و همیشگی است: هرچه
     * اینجا برود، در هر قسمتِ آینده روی هر جمله‌ای می‌نشیند و هیچ سدی
     * پشتش نیست. پس سطری که تفاوتش «فقط اعراب» باشد دو عیب دارد:
     *
     *   • بی‌مصرف است — لایهٔ اعراب‌گذاری همان کار را با دیدنِ *جمله*
     *     انجام می‌دهد، و درست‌تر.
     *   • خطرناک است — «مرد => مَرد» درست به‌نظر می‌رسد و «پدربزرگم پارسال
     *     مُرد» را برای همیشه «مَرد» می‌خوانَد. همین‌طور «کرم»، «گل»،
     *     «ملک»، «شکر». هم‌نگاشت را باید در جمله حل کرد، نه در جدول.
     *
     * آنچه اعراب *نمی‌تواند* حل کند، همان چیزی است که این سطرها برایش‌اند:
     * چسبیدنِ حروف («بایستیم» ← «بِ‌ایستیم»). یعنی جایگزینِ درست همیشه یک
     * نیم‌فاصله یا فاصلهٔ تازه دارد. اگر ندارد، اینجا جایش نیست.
     * (سطرِ دستیِ آدم از این سد رد نمی‌شود؛ فقط سطرِ خودکار.) */
    if (stripTashkil_(a) === stripTashkil_(b)) continue;
    // و واژهٔ کوتاه، واژهٔ پرکاربرد است: «را»، «گل»، «بد». خطرِ یک سطرِ
    // جهانی روی آن‌ها بیش از سودش است، و این دسته همیشه فعل است و بلند.
    if (speakLetters_(a).length < 4) continue;
    if (seen[a]) continue;
    /* همان صافیِ خواندن (۲۴.۰): آنچه هنگامِ کار کنار می‌رفت، از اول نوشته نمی‌شود — و آنچه نوشته می‌شود همان است که می‌نشیند. */
    var cr = pronComp_([a, b, true]);
    if (!cr) continue;
    seen[a] = 1;
    out.push([a, cr.to]);
  }
  return out;
}

/** کلیدِ یک واژه در تب: بی اعراب، بی نیم‌فاصله، بی نشانهٔ دو سر. */
function pronKey_(w) {
  return pronNorm_(pronStrip_(String(w || '')).text).replace(/^[\s،؛:.!؟?«»()]+|[\s،؛:.!؟?«»()]+$/g, '');
}

/**
 * افزودنِ سطرهای آموخته به تبِ «تلفظ» — فقط افزودن.
 *
 * سطرِ آدمی هرگز بازنویسی نمی‌شود و واژه‌ای که از قبل هست دوباره نوشته
 * نمی‌شود؛ همان قاعده‌ای که اسکنِ موسیقی دربارهٔ ستون‌های سلیقهٔ کاربر دارد.
 * ستونِ چهارم می‌گوید این سطر را آدم ننوشته — «حدس» و «تصمیم» نباید یک شکل
 * دیده شوند.
 */
function speakLearn_(rows, epLabel) {
  if (!rows || !rows.length || CFG.SPEAK_LEARN === false) return 0;
  try {
    var sh = getHub_().getSheetByName(CFG.TAB_PRON);
    if (!sh) return 0;
    var have = {}, last = sh.getLastRow();
    if (last > 1) {
      var cur = sh.getRange(2, 1, last - 1, 4).getValues();
      for (var i = 0; i < cur.length; i++) {
        var k = pronKey_(cur[i][0]);
        if (!k) continue;
        /* سطرِ آدم — روشن یا خاموش — همیشه جلودار است. سطرِ خودکار فقط تا وقتی کار می‌کند (۲۴.۰): آن‌که کنار رفته راهِ
           شکلِ درست را نمی‌بندد؛ فقط خودِ همان شکل — چنان که می‌نشست، نه چنان که نوشته بود — دوباره نوشته نمی‌شود. */
        var tk = String(cur[i][1] || '').trim(), auto = pronIsAuto_(cur[i][3]);
        var cc = auto ? pronComp_([String(cur[i][0]).trim(), tk, true]) : null;
        if (!auto || (cc && pronOn_(cur[i][2]))) have[k] = 1;
        else have[k + '⇒' + (cc ? cc.to : tk)] = 1;
      }
    }
    var add = [];
    for (var j = 0; j < rows.length; j++) {
      var key = pronKey_(rows[j][0]);
      if (!key || have[key] || have[key + '⇒' + rows[j][1]]) continue;
      have[key] = 1;
      add.push([rows[j][0], rows[j][1], 'بله',
                'خودکار — بازبینیِ ' + epLabel + ' — ' + nowStr_()]);
    }
    if (!add.length) return 0;
    if (!String(sh.getRange(1, 4).getValue() || '').trim()) {
      sh.getRange(1, 4).setValue('منبعِ سطر');
    }
    sh.getRange(sh.getLastRow() + 1, 1, add.length, 4).setValues(add);
    _pronCache = null;                 // ← وگرنه همین قسمت از آموخته‌اش بی‌بهره می‌ماند
    return add.length;
  } catch (e) {
    logLine_('افزودنِ واژه‌های آموخته به تبِ تلفظ ناموفق: ' + e.message);
    return 0;
  }
}

/**
 * مرحلهٔ بازبینی: روی بخش‌هایی که متنِ اعراب‌دار گرفته‌اند، یک بار و فقط یک بار.
 * `r:1` روی هر بخش می‌نشیند تا اجرای بعدی دوباره‌کاری نکند.
 */
function speakReview_(ep, segs, deadline, persist, epLabel) {
  if (CFG.SPEAK_REVIEW === false || CFG.TASHKIL_ENABLED === false) {
    return { done: true, seen: 0, fixed: 0, learned: 0 };
  }
  var seen = 0, fixed = 0, notes = [], hardAll = [], touched = 0;
  var cap = Number(CFG.SPEAK_REVIEW_MAX) || 14;
  for (var i = 0; i < segs.length && seen < cap; i++) {
    var plain = speakSanitize_(String(segs[i].text || ''));
    if (!plain.trim()) continue;
    var e = ep.__speakSegs && ep.__speakSegs[i];
    if (!e || !e.t || e.h !== speakHash_(plain)) continue;   // بی‌اعراب یا کهنه
    if (e.r) continue;                                        // بازبینی‌شده
    if (touched > 0 && new Date().getTime() > deadline - 40000) {
      try { persist(); } catch (eP) {}
      return { done: false, seen: seen, fixed: fixed, learned: 0 };
    }
    touched++; seen++;
    SPEAK_FILL_LAST_ = null;
    var r = speakReviewText_(plain, e.t);
    if (SPEAK_FILL_LAST_) {
      var fl = ep.__fill || { a: 0, g: 0, k: 0, r: 0, x: '' };
      fl.a += SPEAK_FILL_LAST_.a; fl.g += SPEAK_FILL_LAST_.g;
      fl.k += SPEAK_FILL_LAST_.k; fl.r += SPEAK_FILL_LAST_.r;
      if (!fl.x && SPEAK_FILL_LAST_.x) fl.x = SPEAK_FILL_LAST_.x;
      ep.__fill = fl;
    }
    if (r && r.t) {
      e.t = r.t;
      if (r.fixed) { fixed += r.fixed; notes = notes.concat(r.notes); }
      if (r.hard) hardAll.push(r.hard);
    }
    e.r = 1;
    try { persist(); } catch (eP2) {}
  }
  var learned = speakLearn_(speakHardRows_(hardAll.join('\n'),
                                           Number(CFG.SPEAK_LEARN_MAX) || 6), epLabel);
  speakRevLog_(epLabel, seen, fixed, learned, notes);
  return { done: true, seen: seen, fixed: fixed, learned: learned, notes: notes };
}

/**
 * کارنامهٔ بازبینی — ده قسمتِ آخر.
 *
 * بی این، «بازبینی اجرا شد و ایرادی نبود» از «بازبینی هرگز اجرا نشد» قابلِ
 * تشخیص نبود. این ریپو هفت بار همین شکل را دیده: تحلیلی نوشته شد و هیچ
 * تصمیمی به آن وصل نشد. اینجا تصمیمْ هشدارِ speakReviewStatus_ است.
 */
function speakRevLog_(epLabel, seen, fixed, learned, notes) {
  try {
    var raw = props_().getProperty(PK.SPEAK_REV);
    var L = raw ? JSON.parse(raw) : [];
    if (!(L instanceof Array)) L = [];
    L.unshift({ at: new Date().toISOString(), ep: String(epLabel || ''),
                seen: seen, fixed: fixed, learned: learned,
                why: (notes || []).slice(0, 3) });
    props_().setProperty(PK.SPEAK_REV, JSON.stringify(L.slice(0, 10)));
  } catch (e) {}
}

/** یک سطرِ فارسیِ آماده دربارهٔ بازبینی — هر روز، حتی وقتی همه‌چیز خوب است. */
/**
 * ══ «چند بخش بی‌اعراب خوانده شد» را کسی نمی‌پرسید (۶٫۲۹) ══
 *
 * `__speakFails` از همان اول روی پرونده نوشته می‌شد و `skip:true` روی هر
 * بخشی که دو بار شکست خورده بود. هر دو درست کار می‌کردند و هیچ‌کدام به هیچ
 * تصمیمی وصل نبودند: نه خطی در ایمیل، نه یافته‌ای در صف، نه حتی یک سطر در
 * سیاهه. قسمت ۱۹ با ۶۲٪ بخشِ بی‌اعراب منتشر شد و تنها کسی که فهمید، شنونده
 * بود — که همان صاحبِ برنامه است.
 *
 * این هشتمین بار در این ریپوست که تحلیلی نوشته شده و به تصمیمی وصل نشده.
 * پس اینجا سه کار می‌شود: ثبت در کارنامه، یک خط در گزارشِ روزانه (حتی وقتی
 * همه‌چیز خوب است)، و یافتهٔ «جدی» وقتی نسبت از یک سومِ بخش‌ها بگذرد.
 *
 * چرا یک سوم و نه «هر شکستی»: یک بخشِ شکست‌خورده در قسمتی که مدل یک بار
 * قطع شده طبیعی است و هشدارِ هر شب همان هشداری است که خوانده نمی‌شود.
 */
function speakSkipRecord_(ep, label, hub, epNum) {
  try {
    var S = (ep && ep.__speakSegs) || [];
    var total = 0, skipped = 0;
    var examples = [];
    for (var i = 0; i < S.length; i++) {
      if (!S[i] || !S[i].h) continue;
      total++;
      if (!S[i].t) {                   // skip:true یا تلاشِ ناتمام — هر دو بی‌اعراب خوانده شدند
        skipped++;
        if (S[i].skip && S[i].p && examples.length < 3) {
          examples.push((S[i].lbl ? S[i].lbl + ': ' : '') + S[i].p);
        }
      }
    }
    if (!total) return null;
    var why = {};
    for (var w = 0; w < S.length; w++) {
      /* شاهدِ هر رد (واژهٔ ناهم‌خوان) در خودِ `why` هست و باید بماند، ولی
         شمارش باید روی *نوعِ* علت باشد؛ وگرنه هر رد یک خانهٔ تازه می‌سازد و
         سطرِ «علتِ ردها» به فهرستی از یکان‌ها بدل می‌شود (۶٫۷۶). */
      if (S[w] && S[w].skip && S[w].why) {
        var kw = String(S[w].why).split(' (')[0];
        why[kw] = (why[kw] || 0) + 1;
      }
    }
    /* یک شاهدِ واقعی هم با خودِ کارنامه می‌ماند (۶٫۷۷): درصد می‌گوید «بد
       است» و شاهد می‌گوید «چه چیزی». بی دومی، خطِ روزانه سه هفته خوانده شد
       و هیچ‌کس نتوانست کاری بکند. */
    var ev = '';
    for (var v2 = 0; v2 < S.length && !ev; v2++) {
      if (S[v2] && S[v2].skip && S[v2].why && S[v2].why.indexOf(' (') !== -1) {
        ev = String(S[v2].why).slice(S[v2].why.indexOf(' (') + 1).slice(0, 80);
      }
    }
    /* نجاتِ جمله‌ای هم ثبت می‌شود (۶٫۸۹). بی این، اثرِ اصلاح نامرئی است:
       درصدِ «بی‌اعراب» پایین می‌آید و هیچ‌کس نمی‌داند از کجا — و اگر روزی
       بالا برود، نمی‌شود گفت نجات از کار افتاده یا مدل بدتر شده. */
    /* ══ پوششِ واژه‌ای، در همان رکورد (۸.۰۳) ══
       عددِ `s/n` می‌گوید چند **بخش** بی‌اعراب رفت؛ این می‌گوید داخلِ بخش‌هایی
       که اعراب خوردند، چند **واژه** هیچ علامتی ندارند. دو چیزِ متفاوت، و تا
       امروز فقط اولی گزارش می‌شد — درس‌نامهٔ ۵۶ با «۱٪» گزارش شد در حالی که
       ۱۳٫۱٪ واژه‌هایش بی‌اعراب بود، و صاحبِ برنامه یکی‌شان را با گوشش شنید. */
    var cw = 0, cb = 0;
    for (var c0 = 0; c0 < S.length; c0++) {
      if (!S[c0] || !S[c0].t) continue;
      try { var cv = speakCover_(S[c0].t); cw += cv.words; cb += cv.bare; } catch (eCv) {}
    }
    /* و **کدام** واژه‌ها بی‌علامت ماندند (۸.۳۲) — «۷۰۱ واژه» اقدام‌پذیر
       نیست، «پی‌ریزی، هندسه، …» هست. */
    var bwx = [];
    try {
      var allT = [];
      for (var b0 = 0; b0 < S.length; b0++) if (S[b0] && S[b0].t) allT.push(S[b0].t);
      bwx = speakBareWords_(allT.join(' '), 8);
    } catch (eBw) {}
    var fl0 = (ep && ep.__fill) || {};
    /* ══ نظرِ دوم و داوری (۹.۰۰) ══ چند بخش دو نسخه داشتند، چند واژه سرشان اختلاف بود و داور کدام را برد. */
    var xs = { n: 0, cw: 0, d: 0, b: 0, c: 0, ex: [] };
    for (var x0 = 0; x0 < S.length; x0++) {
      var xx = S[x0] && S[x0].x;
      if (!xx) continue;
      xs.n++; if (xx.src === 'cowork') xs.cw++;
      xs.d += Number(xx.dis) || 0; xs.b += Number(xx.b) || 0; xs.c += Number(xx.c) || 0;
      if (xx.ex && xx.ex.length && xs.ex.length < 4) xs.ex = xs.ex.concat(xx.ex.slice(0, 4 - xs.ex.length));
    }
    /* ══ نشانه‌های لحنِ همین قسمت (۸.۴۰) ══ تا امروز هیچ‌جا ثبت نمی‌شد: ترمیم
       زیرِ کف می‌رفت و چگالیِ نهایی با پایانِ اجرا گم می‌شد. «همهٔ متن‌ها
       نشانه‌گذاری بشن» بی این عدد قابلِ وارسی نیست. */
    var prN = null, prK = 0;
    try {
      var allP = [];
      for (var pp = 0; pp < S.length; pp++) if (S[pp] && S[pp].t) allP.push(S[pp].t);
      if (allP.length) { var prA = speakProsody_(allP.join(' ')); prN = prA.richPer1k; prK = prA.kinds; }
    } catch (ePr) {}
    /* ══ چند واژهٔ اعراب‌دار بی‌اعراب به گوینده رفت (۹.۱۶) ══ «کم‌کردن» بی عدد قابلِ وارسی نیست. */
    var spS = { marked: 0, bared: 0 };
    try { for (var sq = 0; sq < S.length; sq++) if (S[sq] && S[sq].t) speakSparse_(S[sq].t, spS); } catch (eSp) {}
    var rec = { at: Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd'),
                pr: prN, pk: prK,
                l: String(label || ''), n: total, s: skipped, w: why, ex: ev,
                cw: cw, cb: cb, bw: bwx,
                fa: Number(fl0.a) || 0, fg: Number(fl0.g) || 0, fk: Number(fl0.k) || 0,
                fr: Number(fl0.r) || 0, fx: String(fl0.x || '').slice(0, 60),
                sv: Number(SPEAK_SALVAGE_.pieces) || 0,
                sk: Number(SPEAK_SALVAGE_.kept) || 0,
                sd: Number(SPEAK_SALVAGE_.dropped) || 0,
                f: Number(ep && ep.__speakFails) || 0, x: xs,
                sp: CFG.SPEAK_SPARSE === false ? null : { m: spS.marked, b: spS.bared } };
    SPEAK_SALVAGE_ = { pieces: 0, kept: 0, dropped: 0 };
    var raw = props_().getProperty(PK.SPEAK_SKIP);
    var L = [];
    try { L = raw ? JSON.parse(raw) : []; } catch (eJ) { L = []; }
    if (!(L instanceof Array)) L = [];
    L.push(rec);
    while (L.length > 10) L.shift();
    props_().setProperty(PK.SPEAK_SKIP, JSON.stringify(L));

    if (skipped) {
      logLine_(label + ': ' + skipped + ' بخش از ' + total + ' بی‌اعراب خوانده شد.');
    }
    /* ══ کدام شکست «ایرادِ کد» است و کدام نیست ══
     * شکستِ *همهٔ* بخش‌ها یعنی اعراب‌گذار اصلاً در دسترس نبوده (سهمیه، قطعی،
     * مدارشکنِ خودِ speakStep_). آن مشکلِ دسترسی است و صاحبِ هشدارش
     * `modelStatus_` است، نه صفِ کد.
     * شکستِ *بخشی* داستانِ دیگری است و دقیقاً همان چیزی که ۶٫۲۶ ساخت: مدل
     * کار می‌کند، چند بخش می‌گیرد و چند بخش را سد دور می‌ریزد. این ایرادِ
     * کد است و باید در صفِ کد بنشیند.
     * هشداری که برای هر دو حالت یک صدا داشته باشد، همان هشداری است که
     * خوانده نمی‌شود. */
    if (hub && skipped && skipped < total && skipped * 3 > total) {
      logSelfFinding_(hub, {
        priority: 'جدی', category: 'تلفظ', key: 'speak-skipped',
        title: 'بخشِ بزرگی از قسمت بی‌اعراب خوانده شد',
        detail: label + ': ' + skipped + ' بخش از ' + total +
                ' اعراب نگرفت (' + rec.f + ' شکستِ اعراب‌گذاری). ' +
                'یعنی آن بخش‌ها با متنِ خام به گفتارساز رفتند.' +
                (examples.length ? ' نمونهٔ متنی که سد دو بار دور ریخت: «' +
                 examples.join('» · «') + '»' : ''),
        instruction: 'علتِ ردّ شدنِ خروجیِ اعراب‌گذار را پیدا کن: یا پرامپت چیزی ' +
                     'می‌خواهد که سدِ وارسی نمی‌پذیرد، یا مدل در دسترس نیست. ' +
                     'وارسی نباید برای عیبی که تعمیرپذیر است کلِ بخش را دور بیندازد.',
        owner: 'کد', episode: epNum || 0
      });
    }
    return rec;
  } catch (e) { return null; }
}

/** خطِ روزانهٔ «چند بخش بی‌اعراب رفت» — حتی وقتی صفر است. */
function speakSkipStatus_() {
  var out = { line: '', ok: true, eps: 0, segs: 0, skipped: 0,
              saved: 0, savedSents: 0, rawSents: 0,
              words: 0, bare: 0, barePct: 0 };
  try {
    var raw = props_().getProperty(PK.SPEAK_SKIP);
    var L = raw ? JSON.parse(raw) : [];
    if (!(L instanceof Array) || !L.length) {
      out.line = 'اعراب‌گذاری: هنوز هیچ قسمتی ثبت نشده.';
      return out;
    }
    var whyAll = {};
    for (var i = 0; i < L.length; i++) {
      out.eps++; out.segs += Number(L[i].n) || 0; out.skipped += Number(L[i].s) || 0;
      out.saved += Number(L[i].sv) || 0;
      out.savedSents += Number(L[i].sk) || 0;
      out.rawSents += Number(L[i].sd) || 0;
      out.words += Number(L[i].cw) || 0;
      out.bare += Number(L[i].cb) || 0;
      out.fillAsked = (out.fillAsked || 0) + (Number(L[i].fa) || 0);
      out.fillGot = (out.fillGot || 0) + (Number(L[i].fg) || 0);
      out.fillKept = (out.fillKept || 0) + (Number(L[i].fk) || 0);
      out.fillRej = (out.fillRej || 0) + (Number(L[i].fr) || 0);
      if (L[i].fx) out.fillEx = String(L[i].fx);
      if (L[i].bw && L[i].bw.length) out.bareEx = L[i].bw.slice(0, 8);
      var w0 = L[i].w || {};
      for (var k0 in w0) if (Object.prototype.hasOwnProperty.call(w0, k0)) {
        whyAll[k0] = (whyAll[k0] || 0) + (Number(w0[k0]) || 0);
      }
    }
    out.barePct = out.words ? Math.round(out.bare * 1000 / out.words) / 10 : 0;
    var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
    var pct = out.segs ? Math.round(out.skipped * 100 / out.segs) : 0;
    out.line = 'اعراب‌گذاری: در ' + fa(out.eps) + ' قسمتِ اخیر، ' + fa(out.skipped) +
               ' بخش از ' + fa(out.segs) + ' بی‌اعراب خوانده شد (' + fa(pct) + '٪).';
    /* ══ دو منبع و داوری (۹.۰۰) — همیشه گفته می‌شود، حتی صفر: «نسنجیده» با «بی‌اختلاف» یکی نیست ══ */
    var xL = L[L.length - 1] && L[L.length - 1].x;
    out.xcheck = xL || null;
    if (xL) {
      out.line += ' نظرِ دوم در قسمتِ آخر: ' + fa(xL.n) + ' بخش دو نسخه داشت (' + fa(xL.cw) + ' از Cowork)، ' +
                  fa(xL.d) + ' واژه سرِ اعراب اختلاف داشت؛ داور ' + fa(xL.b) + ' را به نسخهٔ دوم و ' + fa(xL.c) +
                  ' را به املای سوم داد' + (xL.ex && xL.ex.length ? ' (نمونه: ' + xL.ex.join('، ') + ')' : '') + '.';
    } else {
      out.line += ' نظرِ دوم: قسمتِ آخر شاهدی ندارد (پیش از ۹.۰۰ یا اجرا نشد).';
    }
    /* ══ اعرابِ کم (۹.۱۶) — همیشه گفته می‌شود: «خاموش» و «پیش از ۹.۱۶» با «صفر» یکی نیستند ══ */
    var spL = L[L.length - 1] && L[L.length - 1].sp;
    out.sparse = spL || null;
    if (CFG.SPEAK_SPARSE === false) out.line += ' اعرابِ کم: خاموش (SPEAK_SPARSE) — همهٔ واژه‌ها با اعراب می‌روند.';
    else if (spL) out.line += ' اعرابِ کم: از ' + fa(spL.m) + ' واژهٔ اعراب‌دار در قسمتِ آخر، ' + fa(spL.b) +
                              ' واژهٔ رایج بی‌اعراب به گوینده رفت و بقیه (کمیاب و هم‌نگاشت) با اعراب.';
    else out.line += ' اعرابِ کم: قسمتِ آخر شاهدی ندارد (پیش از ۹.۱۶).';
    /* و آنچه *نجات یافت* — چون همین‌جا بود که سه هفته نامرئی ماند: عدد
       می‌گفت چند بخش افتاد و هیچ‌جا نمی‌گفت چند تا نزدیک بود بیفتد و نیفتاد. */
    if (out.saved) {
      out.line += ' ' + fa(out.saved) + ' بخش جمله‌به‌جمله نجات یافت (' +
                  fa(out.savedSents) + ' جمله با اعراب، ' + fa(out.rawSents) + ' جمله خام).';
    }
    /* ══ و عددی که تا ۸.۰۲ هیچ‌جا گفته نمی‌شد (۸.۰۳) ══
       «۱ بخش از ۹۵ بی‌اعراب» و «۲۰۷ واژه از ۱۵۸۴ بی‌اعراب» دو چیزِ متفاوت‌اند،
       و فقط اولی گزارش می‌شد. صاحبِ برنامه «پی‌ریزی» را با گوشش شنید که غلط
       خوانده شد؛ آن واژه در دستهٔ دوم بود، یعنی در گزارش اصلاً دیده نمی‌شد.
       این خط **همیشه** می‌آید، حتی وقتی عدد خوب است: نبودش از «خوب بود»
       قابلِ تشخیص نیست. */
    if (out.words) {
      out.line += ' پوششِ واژه‌ای: ' + fa(out.bare) + ' واژه از ' + fa(out.words) +
                  ' هیچ اعرابی ندارد (' + fa(out.barePct) + '٪).';
    }
    /* و از سقفی به بالا، **ایرادِ کد** است نه یادداشت: مدل دارد کار می‌کند و
       بخش‌ها اعراب می‌خورند، ولی داخلشان یک‌هفتمِ واژه‌ها علامت نمی‌گیرند —
       و هر کدامشان یک «پی‌ریزی»ِ بالقوه است. */
    var bareMax = Math.max(1, Number(CFG.SPEAK_BARE_MAX_PCT) || 8);
    if (out.words >= (CFG.SPEAK_MINIMAL !== false ? 100 : 300) && out.barePct > bareMax) {   // ۲۱.۷: فقط واژه‌های غیرِ رایج شمرده می‌شوند
      out.ok = false;
      out.line += ' — بیش از سقفِ ' + fa(bareMax) + '٪.';
      /* ══ و چرا (۸.۳۲) ══ — سه علتِ ممکن، سه درمانِ متفاوت. بی این سطر،
         ۱ تا ۳ اکتبر سه ایمیلِ پیاپی «بیش از سقف» گفتند و هیچ‌کس نتوانست
         بگوید از کجا. قسمتِ پیش از ۸.۳۲ شاهد ندارد و «ثبت نشده» می‌گیرد،
         نه صفر: نسنجیده با سالم یکی نیست. */
      var fA = Number(out.fillAsked) || 0;
      if (fA) {
        out.line += ' ترمیم: ' + fa(fA) + ' واژه پرسیده شد، ' + fa(out.fillGot || 0) +
                    ' جواب آمد، ' + fa(out.fillKept || 0) + ' پذیرفته، ' + fa(out.fillRej || 0) +
                    ' به‌خاطرِ تغییرِ حروف رد' + (out.fillEx ? ' (نمونه: ' + out.fillEx + ')' : '') + '.';
      } else {
        out.line += ' ترمیم: شاهدی ثبت نشده (قسمت‌های پیش از ۸.۳۲، یا ترمیم اجرا نشد).';
      }
      if (out.bareEx && out.bareEx.length) {
        out.line += ' واژه‌های بی‌علامتِ قسمتِ آخر: ' + out.bareEx.join('، ') + '.';
      }
      try {
        /* ⚠️ `null` عمدی است: امضا `(hub, f)` است و تا ۸٫۲۰ این فراخوان یک
           آرگومانی بود، پس شیءِ یافته در جای `hub` می‌نشست و `f` می‌شد
           `undefined` — و `reportFp_` روی آن می‌ترکید. هر دو `catch` هم
           خاموشش می‌کردند، پس **این یافته هرگز ثبت نشد**. */
        logSelfFinding_(null, {
          key: 'speak-bare-words', priority: 'جدی', category: 'اعراب‌گذاری',
          title: 'یک‌هفتمِ واژه‌ها اعراب نمی‌گیرند',
          detail: out.bare + ' واژه از ' + out.words + ' در ' + out.eps +
                  ' قسمتِ اخیر هیچ علامتی ندارند (' + out.barePct + '٪، سقف ' +
                  bareMax + '٪). بخش‌ها اعراب می‌خورند، پس سدِ ساختاری سبز است؛ ' +
                  'ایراد داخلِ بخش است.',
          instruction: 'متنِ `__speakSegs` یک قسمتِ تازه را باز کن و واژه‌های ' +
                       'بی‌علامت را ببین. اگر دسته‌ای‌اند (ترکیب‌ها، واژه‌های ' +
                       'فرنگی، عددها) بندِ SPEAK_TRAPS برایشان بنویس؛ اگر پراکنده‌اند، ' +
                       'دستورِ نویسنده باید صریح بگوید «هر واژهٔ سه‌حرفی به بالا علامت بگیرد».',
          owner: 'کد'
        });
      } catch (eF) {}
    }
    // همان مرزِ speakSkipRecord_: «هیچ بخشی نگرفت» مسئلهٔ دسترسی است،
    // «بعضی گرفتند و بعضی نه» مسئلهٔ سد است. سه قسمتِ پیاپیِ کاملاً بی‌اعراب
    // دیگر بی‌صدا نمی‌ماند، ولی یکی دو تا هنوز یادداشت است نه هشدار.
    var okSegs = out.segs - out.skipped;
    if (pct >= 20 && okSegs > 0) {
      out.ok = false;
      /* «کدام سد» را هم بگو — عددِ بی‌تشخیص دو روز بی‌جواب ماند. */
      var wb = [];
      for (var kw in whyAll) if (Object.prototype.hasOwnProperty.call(whyAll, kw)) {
        wb.push(kw + ' ' + fa(whyAll[kw]));
      }
      // و یک نمونهٔ واقعیِ تازه، تا «۴۸٪» به چیزی اقدام‌پذیر بدل شود
      var exOne = '';
      for (var e2 = L.length - 1; e2 >= 0 && !exOne; e2--) {
        if (L[e2] && L[e2].ex) exOne = String(L[e2].ex);
      }
      out.line += ' این نسبت بالاست — سدِ وارسی دارد کارِ اعراب‌گذار را دور می‌ریزد' +
                  (wb.length ? ' (علتِ ردها: ' + wb.join(' · ') + ')' : '') +
                  (exOne ? ' نمونه: ' + exOne : '') + '.';
    } else if (!okSegs && out.eps >= 3) {
      out.ok = false;
      out.line += ' هیچ بخشی اعراب نگرفت — اعراب‌گذار در دسترس نبوده است.';
    } else if (!okSegs) {
      out.line += ' (اعراب‌گذار در این قسمت‌ها در دسترس نبوده)';
    }
  } catch (e) {}
  return out;
}

function speakReviewStatus_() {
  var out = { line: '', ok: true, runs: 0, fixed: 0, learned: 0 };
  try {
    var raw = props_().getProperty(PK.SPEAK_REV);
    var L = raw ? JSON.parse(raw) : [];
    if (!(L instanceof Array) || !L.length) {
      out.line = 'بازبینیِ متنِ صوتی: هنوز هیچ قسمتی بازبینی نشده.';
      return out;
    }
    var seen = 0;
    for (var i = 0; i < L.length; i++) {
      out.runs++; seen += Number(L[i].seen) || 0;
      out.fixed += Number(L[i].fixed) || 0;
      out.learned += Number(L[i].learned) || 0;
    }
    var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
    out.line = 'بازبینیِ متنِ صوتی: ' + fa(out.runs) + ' قسمتِ اخیر، ' + fa(seen) +
               ' بخش وارسی شد، ' + fa(out.fixed) + ' مورد اصلاح' +
               (out.learned ? '، ' + fa(out.learned) + ' واژه به تبِ تلفظ افزوده شد' : '') + '.';
    // «هیچ‌وقت هیچ ایرادی پیدا نمی‌کند» یعنی یا بازبین کار نمی‌کند یا سدِ
    // وارسی همیشه جوابش را دور می‌ریزد. هر دو خرابی‌اند، فقط بی‌صدا.
    if (out.runs >= 5 && out.fixed === 0) {
      out.ok = false;
      out.line += ' هیچ اصلاحی در پنج قسمتِ اخیر ثبت نشده — بازبینی احتمالاً بی‌اثر است.';
    }
  } catch (e) {}
  return out;
}

/** اعراب‌گذاریِ یک متنِ کامل (چندجمله‌ای)، تکه‌تکه و با وارسی. '' یعنی نشد. */
function vowelizeText_(text, opt) {
  var pieces = speakPieces_(text, 1500);
  if (!pieces.length) return '';
  var out = [];
  for (var i = 0; i < pieces.length; i++) {
    var v = vowelizePiece_(pieces[i], opt);
    if (!v) return '';
    out.push(v);
  }
  return out.join(' ');
}

/* ═══════════ اعرابِ دو منبعِ مستقل، و داوری فقط روی اختلاف (۹.۰۰) ═══════════
 *
 * صاحبِ برنامه در قسمتِ ۷۲ (۹:۰۱) شنید `fohashi`. ریشه‌یابی روی دادهٔ همان قسمت، نه حدس:
 *
 * ۱) **اعرابِ درست وجود داشت و دور ریخته شد.** تسکِ غنی‌سازی (Cowork، مدلی دیگر) برای هر پنج بخش اعرابِ
 *    کامل فرستاده بود و «فَحّاشی‌ها» را **درست** نوشته بود. هر پنج بخش رد شد — `verifySpeak_` واژه‌به‌واژه
 *    برابری می‌خواهد و آن متن (الف) عنوانِ بخش را اولش داشت و (ب) روی پیش‌نویسِ پیش از ویرایشِ نهایی
 *    نوشته شده بود (۱۵۸ در برابرِ ۱۹۹ واژه). یعنی این راه عملاً هرگز به کار نمی‌رفت.
 * ۲) **یک مدل، هر حرف.** پس موتور خودش اعراب گذاشت: یک مدل، روی «همهٔ حروف»، با دمای ۰٫۸۵. واکهٔ «فُحش»
 *    به «فَحّاش» رفت.
 * ۳) **بازبین از همان خانواده بود و همه‌چیز را یکجا می‌دید.** ۲۲۰۰ نویسهٔ تمام‌اعراب، با چهارده قاعده، و
 *    دستورِ «کلِ متن را برگردان». خطایی که نویسنده باورش دارد، بازبینِ هم‌مدل هم باور دارد.
 *
 * و یک عدد که همهٔ این‌ها را خلاصه می‌کند: روی همان قسمت، دو نسخهٔ مستقل در **۴۴ از ۶۲۲ واژه (۷٪)**
 * اختلاف داشتند — و در اختلاف‌ها هر کدام جایی درست بود و جایی غلط (موتور: فُحّاشی، تِرانه؛ Cowork:
 * مَورد، وَ). یعنی خطا جای مشخصی ندارد که با فهرستِ واژه بسته شود؛ **جای اختلافِ دو منبعِ مستقل** است.
 *
 * پس: (الف) اعرابِ Cowork واژه‌به‌واژه روی متنِ نهایی منتقل می‌شود (`speakTransfer_`) — عنوان و واژه‌های
 * عوض‌شده مانع نیستند؛ (ب) اگر نبود، نظرِ دوم از مدلِ دیگر؛ (ج) فقط واژه‌هایی که دو نسخه سرشان اختلاف دارند،
 * **هر کدام با جملهٔ خودش**، به داوری می‌روند (`speakAdjudicate_`) — پرسشی کوچک و مشخص به‌جای «همه را
 * بازبینی کن». حروفِ واژه هرگز عوض نمی‌شود: فقط اعراب از نسخهٔ برگزیده روی حروفِ متن می‌نشیند.
 * هر دو برنامه و هر برنامهٔ آینده از همین `speakStep_` می‌گذرند.
 */
var SPEAK_MRK_ = 'ًٌٍَُِّْٰ';
function speakIsMrk_(c) { return SPEAK_MRK_.indexOf(c) !== -1; }

/** واژه‌های یک متن با جای‌شان: {s, e, w, b} — b حروفِ متعارف بی اعراب و نیم‌فاصله و کشیده. */
function speakTok_(t) {
  var out = [], re = /[ء-يٮ-ۿ‌ًٌٍَُِّْٰـ]+/g, m;
  t = String(t || '');
  while ((m = re.exec(t)) !== null) {
    var w = m[0], b = '';
    for (var i = 0; i < w.length; i++) {
      var c = w.charAt(i);
      if (speakIsMrk_(c) || c === '‌' || c === 'ـ') continue;
      b += speakCanon_(c);
    }
    if (b) out.push({ s: m.index, e: m.index + w.length, w: w, b: b });
  }
  return out;
}

/** اعرابِ واژهٔ `src` روی حروفِ واژهٔ `dst` (همان حروف) — املای `dst` (نیم‌فاصله‌اش) دست نمی‌خورد. */
function speakMarkMove_(dst, src) {
  var marks = [], cur = -1, i;
  for (i = 0; i < src.length; i++) {
    var c = src.charAt(i);
    if (speakIsMrk_(c)) { if (cur >= 0) marks[cur] = (marks[cur] || '') + c; continue; }
    if (c === '‌' || c === 'ـ') continue;
    cur++;
  }
  var out = '', k = -1;
  for (i = 0; i < dst.length; i++) {
    var d = dst.charAt(i);
    if (speakIsMrk_(d)) continue;
    out += d;
    if (d === '‌' || d === 'ـ') continue;
    k++;
    if (marks[k]) out += marks[k];
  }
  return out;
}

/** هم‌ترازیِ دو دنبالهٔ واژه (بزرگ‌ترین زیردنبالهٔ مشترک روی حروف). جفت‌های [i, j]. */
function speakAlign_(A, B) {
  var n = A.length, m = B.length;
  if (!n || !m || n * m > 400000) return [];
  var L = [], i, j;
  for (i = 0; i <= n; i++) { L.push(new Array(m + 1)); for (j = 0; j <= m; j++) L[i][j] = 0; }
  for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) {
    L[i][j] = A[i].b === B[j].b ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  }
  var out = [];
  i = 0; j = 0;
  while (i < n && j < m) {
    if (A[i].b === B[j].b) { out.push([i, j]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  return out;
}

/**
 * اعرابِ متنِ دیگری (پیشنهادِ Cowork) روی متنِ ساده، واژه‌به‌واژه.
 * عنوانِ اولِ آن متن، واژه‌های عوض‌شده و نشانه‌گذاریِ متفاوت مانع نیستند — فقط واژه‌های هم‌حرف جفت می‌شوند.
 * برمی‌گرداند { t, cov } — cov سهمِ واژه‌های متنِ ساده که اعراب گرفتند.
 */
function speakTransfer_(plain, other) {
  var p = String(plain || '');
  var A = speakTok_(p), B = speakTok_(other);
  if (!A.length || !B.length) return { t: p, cov: 0 };
  var pairs = speakAlign_(A, B), got = 0, out = p;
  for (var k = pairs.length - 1; k >= 0; k--) {
    var a = A[pairs[k][0]], b = B[pairs[k][1]];
    if (!/[ًٌٍَُِّْٰ]/.test(b.w)) continue;
    out = out.slice(0, a.s) + speakMarkMove_(a.w, b.w) + out.slice(a.e);
    got++;
  }
  return { t: out, cov: got / A.length };
}

/** اعرابِ هر حرفِ واژه: آرایهٔ {ch, v} — v واکه‌ی کوتاه (َ ُ ِ) یا '' ، sh تشدید. */
function speakLetterMarks_(w) {
  var out = [];
  for (var i = 0; i < w.length; i++) {
    var c = w.charAt(i);
    if (c === '‌' || c === 'ـ') continue;
    if (speakIsMrk_(c)) {
      if (!out.length) continue;
      var L = out[out.length - 1];
      if ('َُِ'.indexOf(c) !== -1) L.v = c;
      else if (c === 'ّ') L.sh = true;
      continue;
    }
    out.push({ ch: speakCanon_(c), v: '', sh: false });
  }
  return out;
}

/**
 * آیا دو اعرابِ یک واژه **تلفظِ متفاوت** می‌سازند؟ فقط تعارضِ واقعی شمرده می‌شود:
 * - حرفی که در **هر دو** واکه دارد و واکه‌ها فرق دارند (فُحّاشی / فَحّاشی، پَیرو / پِیرو)؛
 * - کسرهٔ اضافهٔ حرفِ آخر در یکی و نبودنش در دیگری (مَسیر / مَسیرِ) — مگر حرفِ آخر «هِ»ی بی‌صدا باشد.
 * علامتِ نبوده در یک طرف تعارض نیست («اَصلی» / «اصلی»)، و سکون و فتحهٔ پیش از «ا» هم نه — اختلافِ
 * نگارش، نه تلفظ؛ داوری‌شان فقط هزینه است.
 */
function speakConflict_(a, b) {
  var A = speakLetterMarks_(a), B = speakLetterMarks_(b);
  if (A.length !== B.length || !A.length) return false;
  var n = A.length;
  for (var k = 0; k < n - 1; k++) {
    if (A[k].ch === 'ا' || A[k].ch === 'آ') continue;
    if (k + 1 < n && A[k + 1].ch === 'ا' && (A[k].v === 'َ' || B[k].v === 'َ') && (!A[k].v || !B[k].v || A[k].v === B[k].v)) continue;
    if (A[k].v && B[k].v && A[k].v !== B[k].v) return true;
  }
  var la = A[n - 1], lb = B[n - 1];
  if (la.ch === 'ه' || la.ch === 'و' || la.ch === 'ا') return false;
  return (la.v === 'ِ') !== (lb.v === 'ِ') && (!!la.v || !!lb.v);
}

/** واژه‌هایی که دو نسخه سرِ اعرابشان اختلاف دارند: [{i, a, b, sent}] — i جای واژه در `va`. */
function speakDisagree_(va, vb) {
  var A = speakTok_(va), B = speakTok_(vb);
  var pairs = speakAlign_(A, B), out = [];
  var sents = speakSentences_(va), bounds = [], acc = 0, z;
  /* جملهٔ هر واژه — داور باید معنا را ببیند، نه واژهٔ تنها. */
  for (z = 0; z < sents.length; z++) { var at = va.indexOf(sents[z], acc); bounds.push([at, at + sents[z].length]); acc = Math.max(acc, at + sents[z].length); }
  for (var k = 0; k < pairs.length; k++) {
    var a = A[pairs[k][0]], b = B[pairs[k][1]];
    if (a.b === 'و') continue;
    if (!/[ًٌٍَُِّٰ]/.test(a.w) || !/[ًٌٍَُِّٰ]/.test(b.w)) continue;
    if (!speakConflict_(a.w, speakMarkMove_(a.w, b.w))) continue;
    var sent = '';
    for (z = 0; z < bounds.length; z++) if (a.s >= bounds[z][0] && a.s < bounds[z][1]) { sent = sents[z]; break; }
    out.push({ i: pairs[k][0], s: a.s, e: a.e, a: a.w, b: speakMarkMove_(a.w, b.w), base: a.b, sent: sent || va.slice(Math.max(0, a.s - 80), a.e + 80) });
  }
  return out;
}

var SPEAK_ADJ_SCHEMA = {
  type: 'object',
  properties: { picks: { type: 'array', items: { type: 'object',
    properties: { n: { type: 'string' }, pick: { type: 'string' }, w: { type: 'string' } }, required: ['n', 'pick'] } } },
  required: ['picks']
};

/**
 * داوری روی اختلاف‌ها — **فقط** همان واژه‌ها، هر کدام با جملهٔ خودش. پرسشِ کوچک و مشخص: «در این
 * جمله، کدام تلفظِ معیارِ تهرانی است؟». پاسخِ «۳» یعنی هیچ‌کدام — با املای اعراب‌دارِ درست؛ حروفش باید
 * همان حروف باشد وگرنه کنار می‌رود. نشد ⇒ نسخهٔ اول (همان که بود) — بدتر از امروز نمی‌شود.
 */
function speakAdjudicate_(dis, model) {
  if (!dis.length) return [];
  var L = [
    'کارِ تو: داوریِ تلفظ. دو اعراب‌گذارِ مستقل سرِ اعرابِ این واژه‌ها اختلاف دارند. برای هر مورد،',
    'جمله را بخوان، معنای واژه را در **همین جمله** بفهم، و بگو کدام اعراب تلفظِ فارسیِ معیارِ امروزِ تهران است.',
    'از روی ساختِ واژه تصمیم بگیر، نه از هم‌ریشه‌اش («فُحش» ولی «فَحّاشی»؛ «حُکم» ولی «حُکّام»).',
    'pick: «1» یا «2»؛ اگر هر دو غلط‌اند «3» و در w املای اعراب‌دارِ درست را بنویس — **با همان حروف**.',
    'کسرهٔ اضافه هم بخشی از داوری است: اگر واژه در این جمله به واژهٔ بعد اضافه شده، کسره لازم است.',
    ''
  ];
  for (var i = 0; i < dis.length; i++) {
    L.push((i + 1) + ') جمله: «' + String(dis[i].sent).slice(0, 260) + '»');
    L.push('   واژه: ' + dis[i].base + ' · گزینهٔ ۱: ' + dis[i].a + ' · گزینهٔ ۲: ' + dis[i].b);
  }
  var res = null;
  try { res = geminiText_(L.join('\n'), SPEAK_ADJ_SCHEMA, 8192, model ? { model: model } : undefined); } catch (e) { res = null; }
  var picks = (res && res.picks) || [], out = [];
  for (var k = 0; k < picks.length; k++) {
    var n = parseInt(String(picks[k].n || '').replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }), 10) - 1;
    if (!(n >= 0 && n < dis.length)) continue;
    var pk = String(picks[k].pick || '').replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }).trim();
    var w = pk === '2' ? dis[n].b : (pk === '3' ? String(picks[k].w || '') : dis[n].a);
    if (pk === '3') {
      var tw = speakTok_(w);
      if (tw.length !== 1 || tw[0].b !== dis[n].base) continue;     // حروفِ دیگر ⇒ کنار
      w = speakMarkMove_(dis[n].a, tw[0].w);
    }
    out.push({ n: n, pick: pk, w: w });
  }
  return out;
}

/**
 * نظرِ دوم + داوری. `va` اعرابِ برگزیدهٔ فعلی؛ `other` اعرابِ منبعِ دیگر (Cowork، خام) یا ''. اگر پوششِ
 * انتقال کمتر از `SPEAK_XCHECK_COVER` بود، نظرِ دوم از مدلِ دیگر (`SPEAK_XCHECK_MODEL`).
 * برمی‌گرداند { t, src, cov, dis, a, b, c, ex } یا null (کاری نشد).
 */
function speakXcheck_(plain, va, other, deadline) {
  if (CFG.SPEAK_XCHECK === false || !va) return null;
  var src = '', vb = '', cov = 0;
  if (other) {
    var tr = speakTransfer_(plain, other);
    cov = tr.cov;
    if (cov >= (Number(CFG.SPEAK_XCHECK_COVER) || 0.6)) { vb = tr.t; src = 'cowork'; }
  }
  if (!vb) {
    if (deadline && new Date().getTime() > deadline - 90000) return null;
    var mdl = String(CFG.SPEAK_XCHECK_MODEL || '');
    /* ۱۰.۸: مدلِ نظرِ دوم اگر از فهرستِ زندهٔ گوگل رفته باشد، نظرِ دوم با مدلِ اصلی می‌ماند — نه اینکه بی‌صدا از کار بیفتد.
       «نمی‌دانیم» (فهرست نخوانده) همان تنظیم را نگه می‌دارد. */
    try { if (mdl && liveHas_(mdl) === false) mdl = ''; } catch (eLh) {}
    if (mdl && mdl === textModel_()) mdl = '';
    vb = vowelizeText_(plain, mdl ? { model: mdl } : null);
    src = mdl ? 'model:' + mdl : 'model';
    if (!vb) return null;
  }
  var dis = speakDisagree_(va, vb);
  var rep = { t: va, src: src, cov: Math.round(cov * 100) / 100, dis: dis.length, a: 0, b: 0, c: 0, ex: [] };
  if (!dis.length) return rep;
  var cap = Math.max(5, Number(CFG.SPEAK_XCHECK_MAX) || 60);
  var todo = dis.slice(0, cap);
  if (deadline && new Date().getTime() > deadline - 60000) return rep;
  var picks = speakAdjudicate_(todo, String(CFG.SPEAK_XCHECK_JUDGE_MODEL || '') || null);
  var t = va;
  picks.sort(function (x, y) { return todo[y.n].s - todo[x.n].s; });
  for (var k = 0; k < picks.length; k++) {
    var d = todo[picks[k].n];
    if (picks[k].pick === '2') rep.b++; else if (picks[k].pick === '3') rep.c++; else rep.a++;
    if (picks[k].w === d.a) continue;
    t = t.slice(0, d.s) + picks[k].w + t.slice(d.e);
    if (rep.ex.length < 6) rep.ex.push(d.a + ' ⇒ ' + picks[k].w);
  }
  rep.t = t;
  return rep;
}

/**
 * مرحلهٔ «متنِ صوتی»: برای هر بخشِ گفتنیِ قسمت، نسخهٔ اعراب‌دار آماده می‌شود.
 *
 * ep.__speakSegs آرایه‌ای هم‌ترازِ بخش‌هاست: { h: امضای متنِ ساده, t: اعراب‌دار }.
 * اول پیشنهادِ Cowork (ep.__ctashkil، از پاسخِ غنی‌سازی) وارسی می‌شود؛ اگر
 * نبود یا وارسی نشد، مدل خودش اعراب می‌گذارد. هر بخش که تمام شد ذخیره
 * می‌شود تا اجرای قطع‌شده از همان‌جا ادامه بدهد.
 *
 * برمی‌گرداند: { done, did, failed } — done=false یعنی وقت تمام شد، ادامه در
 * اجرای بعد.
 */
function speakStep_(ep, segs, deadline, persist) {
  if (CFG.TASHKIL_ENABLED === false) return { done: true, did: 0, failed: 0 };
  if (!ep.__speakSegs) ep.__speakSegs = [];
  var ct = ep.__ctashkil || null;
  var did = 0, failed = 0, touched = 0;
  // شمارِ بخش‌هایی که تا حالا موفق اعراب گرفته‌اند — برای مدارشکن
  var okSoFar = 0;
  for (var c0 = 0; c0 < ep.__speakSegs.length; c0++) {
    if (ep.__speakSegs[c0] && ep.__speakSegs[c0].t) okSoFar++;
  }
  for (var i = 0; i < segs.length; i++) {
    // پاک‌سازی «پیش» از اعراب‌گذاری. اگر بعدش باشد، اعرابِ نشسته وسطِ
    // «فایلِ» قاعدهٔ واژه+شناسه را کور می‌کرد و شناسه از سدِ دوم هم — اگر
    // کوتاه بود — رد می‌شد و به گوش می‌رسید؛ ضمناً شناسه‌ها بی‌جهت به
    // اعراب‌گذار هم فرستاده می‌شدند.
    var plain = speakSanitize_(String(segs[i].text || ''));
    if (!plain.trim()) continue;
    var h = speakHash_(plain);
    var have = ep.__speakSegs[i];
    if (have && have.h === h && (have.t || have.skip)) continue;
    // دستِ‌کم یک بخش در هر اجرا پیش می‌رود، هر قدر هم وقت کم باشد؛ وگرنه
    // اجرایی که همیشه با وقتِ کم می‌رسد، این مرحله را تا ابد می‌چرخاند.
    if (touched > 0 && new Date().getTime() > deadline - 40000) {
      try { persist(); } catch (eP) {}
      return { done: false, did: did, failed: failed };
    }
    touched++;
    var v = '', candRaw = '', fromCt = false;
    // ── پیشنهادِ Cowork — با وارسی، هرگز به اعتماد ──
    if (ct) {
      var cand = '';
      if (segs[i].kind === 'hook' && ct.hook) cand = String(ct.hook);
      else if (segs[i].kind === 'outro' && ct.outro) cand = String(ct.outro);
      else if (segs[i].tone === 'مرور' && ct.recap) cand = String(ct.recap);
      else if (segs[i].secIndex !== undefined && ct.sections &&
               ct.sections[String(segs[i].secIndex)] !== undefined) {
        cand = String(ct.sections[String(segs[i].secIndex)]);
      }
      if (cand) cand = speakSanitize_(cand);
      candRaw = cand;
      if (cand && verifySpeak_(plain, cand) && speakVowelledOk_(plain, cand)) { v = cand; fromCt = true; }
    }
    // ── حتی متنی که از قبل اعراب‌دار به نظر می‌رسد دوباره ساخته می‌شود ──
    // «اعراب‌دار بودن» دلیلِ «درست بودن» نیست؛ قاعدهٔ کاربر صریح است.
    if (!v) v = vowelizeText_(plain);
    /* ── بخشی که اعراب‌گذارِ موتور ردش کرد، دیگر بی‌اعراب خوانده نمی‌شود اگر Cowork دارد (۹.۰۰) ──
       در ده قسمتِ اخیر ۱۷٪ بخش‌ها (۱۶ از ۹۲) با متنِ خام رفتند؛ قسمتِ ۷۲ بخشِ دومش را برای «جستجوی ←
       جست‌وجوی» از دست داد، در حالی که اعرابِ Cowork برای همان بخش آماده بود. */
    if (!v && candRaw) {
      var trF = speakTransfer_(plain, candRaw);
      if (trF.cov >= (Number(CFG.SPEAK_XCHECK_COVER) || 0.6) && verifySpeak_(plain, trF.t) && speakVowelledOk_(plain, trF.t)) {
        v = trF.t; fromCt = true;
      }
    }
    /* ── نظرِ دوم و داوری روی اختلاف (۹.۰۰) ── اگر v خودش از Cowork آمد، نظرِ دوم از مدل است. */
    var xc = null;
    if (v) {
      try { xc = speakXcheck_(plain, v, fromCt ? '' : candRaw, deadline); } catch (eX) { xc = null; }
      if (xc && xc.t && xc.t !== v && verifySpeak_(plain, xc.t)) v = xc.t;
    }
    if (v) {
      ep.__speakSegs[i] = { h: h, t: v };
      if (xc) ep.__speakSegs[i].x = { src: xc.src, cov: xc.cov, dis: xc.dis, a: xc.a, b: xc.b, c: xc.c, ex: xc.ex };
      did++; okSoFar++;
    }
    else {
      // دو بارِ پیاپی شکست یعنی بس است؛ این بخش با متنِ ساده خوانده می‌شود
      var tries = (have && have.h === h ? Number(have.tries) || 0 : 0) + 1;
      if (tries >= 2) {
        // نمونهٔ متنِ ردشده را نگه می‌داریم تا یافتهٔ speak-skipped برای اولین‌بار
        // بگوید *کدام* بخش و *چه متنی* — بی این، «سدِ وارسی رد کرد» فقط ادعا بود.
        var lbl = segs[i].kind === 'body' ? String(segs[i].heading || '')
                 : (segs[i].kind === 'hook' ? 'قلاب' : 'ختم');
        ep.__speakSegs[i] = { h: h, skip: true, lbl: lbl, p: plain.slice(0, 160),
                              why: VOWEL_LAST_WHY_ || '' };
      } else {
        ep.__speakSegs[i] = { h: h, tries: tries };
      }
      failed++;
      // ── مدارشکن ──
      // سه شکست بی حتی یک موفقیت یعنی مدلِ اعراب‌گذاری الان در دسترس نیست
      // (سهمیه، قطعی، حسابِ محدود). ادامه‌دادن فقط فراخوان می‌سوزاند و
      // پادکست را عقب می‌اندازد؛ بقیهٔ بخش‌ها با متنِ ساده می‌روند.
      /* ══ «رد شد» با «جواب نداد» یکی نیست (۸.۳۳) ══
         مدارشکن برای وقتی است که اعراب‌گذار **در دسترس نیست**. ولی تا ۸.۳۲
         هر شکستی شمرده می‌شد — حتی وقتی مدل جواب داده و فقط وارسی ردش کرده
         بود. قسمتِ ۶۱ همین شد: سه بخشِ اول رد شدند (به احتمالِ زیاد همان
         قاعدهٔ غلطِ همزهٔ اضافه که در قسمت‌های ۶۰ و ۶۲ به داده دیده شد)، مدارشکن
         «در دسترس نیست» خواند، و **کلِ قسمت** بی‌اعراب رفت. ردِ **نزدیک**
         جدا شمرده می‌شود (`__speakRejects`) و مدارشکن را نمی‌زند. */
      /* «جواب نداد» یا جوابِ **بی‌ربط** (کمتر از ۶۰٪ همان واژه‌ها) ⇒ در دسترس
         نیست؛ ردِ نزدیک ⇒ فقط همین بخش. */
      var noAnswer = /^(مدل جواب نداد|خطا)/.test(String(VOWEL_LAST_WHY_ || '')) || !VOWEL_LAST_NEAR_;
      if (noAnswer) ep.__speakFails = (Number(ep.__speakFails) || 0) + 1;
      else ep.__speakRejects = (Number(ep.__speakRejects) || 0) + 1;
      if (noAnswer && !okSoFar && !did && ep.__speakFails >= 3) {
        for (var z = 0; z < segs.length; z++) {
          var pz = String(segs[z].text || '');
          if (!pz.trim()) continue;
          var hz = speakHash_(pz);
          var ez = ep.__speakSegs[z];
          if (!(ez && ez.h === hz && ez.t)) ep.__speakSegs[z] = { h: hz, skip: true };
        }
        try { persist(); } catch (eP3) {}
        logLine_('اعراب‌گذاری فعلاً در دسترس نیست (سه شکستِ پیاپی)؛ این قسمت با متنِ ساده خوانده می‌شود.');
        return { done: true, did: did, failed: failed, dead: true };
      }
    }
    try { persist(); } catch (eP2) {}
  }
  return { done: true, did: did, failed: failed };
}

/**
 * ══ رانشِ شمارِ تکه‌ها بینِ دو اجرا ══
 *
 * `renderAudioStep_` روی مرزِ شش‌دقیقه‌ای از سر گرفته می‌شود و هر بار
 * `buildChunks_` را از نو می‌سازد — ولی `synthesizeStep_` از `chunkIdx`ی
 * ادامه می‌دهد که در برابرِ آرایهٔ *قبلی* گرفته شده. اگر آرایه یک تکه کم یا
 * زیاد شود، هر تکه یک خانه می‌لغزد: تکه‌هایی جا می‌افتند و تکه‌هایی دوباره
 * خوانده می‌شوند. **هیچ خطایی نمی‌دهد و فقط شنیده می‌شود.**
 *
 * این ریپو یک بار این را با `musicWrap_` دیده و با کش‌کردنِ نقشه حلش کرده؛
 * عصری‌سازی هم از همان روز کش‌شده آمد. ولی هیچ‌وقت *سنجه‌ای* نداشت — و
 * راه‌های تازه‌ای هست که آرایه را عوض می‌کند: بازگشتِ کد به نسخه‌ای که
 * بخشِ ۲۹ را ندارد، پر شدنِ بانکِ موسیقی وسطِ قسمت، عوض‌شدنِ یک تنظیم.
 *
 * درمان همان کاری است که کد از قبل برای «اجرای کشته‌شده» می‌کند: از صفر
 * شروع کن. تکه‌های نیمه‌کاره را همان پاک‌سازیِ موجود می‌بَرد، چون شرطش
 * (`chunkIdx===0 && !files.length`) پس از این بازنشانی برقرار می‌شود.
 * بهایش چند فراخوانِ گفتارسازیِ دوباره است؛ بهای ندادنش، قسمتی است که
 * وسطش جمله جا افتاده و کسی هم نمی‌فهمد چرا.
 */
function chunkDriftReset_(st, chunks, label) {
  var was = Number(st.chunkTotal);
  var now = (chunks || []).length;
  if (!isFinite(was) || !was || was === now || !(Number(st.chunkIdx) > 0)) {
    st.chunkTotal = now;
    return false;
  }
  logLine_(label + ': شمارِ تکه‌های صوتی از ' + was + ' به ' + now +
           ' تغییر کرد وسطِ صداگذاری؛ برای جلوگیری از جابه‌جاییِ تکه‌ها، صدا از نو ساخته می‌شود.');
  try {
    logSelfFinding_(getHub_(), {
      priority: 'جدی', category: 'صداگذاری', key: 'chunk-drift',
      title: 'شمارِ تکه‌های صوتی وسطِ صداگذاری عوض شد — ' + label,
      detail: 'پیش از از سرگیری ' + was + ' تکه بود و پس از آن ' + now +
              '. اگر بی‌اعتنا ادامه می‌داد، هر تکه یک خانه می‌لغزید: جمله‌هایی ' +
              'جا می‌افتاد و جمله‌هایی دوباره خوانده می‌شد، بی هیچ خطایی.',
      instruction: 'هر چیزی که در buildChunks_/buildSpecialChunks_ سهم دارد باید ' +
                   'بینِ دو اجرا ثابت بماند — نقشه‌اش یک بار حساب و در پروندهٔ ' +
                   'قسمت ذخیره شود، نه اینکه هر بار از نو پرسیده شود.',
      owner: ROWNER_CODE
    });
  } catch (e) {}
  st.chunkIdx = 0;
  st.partNo = 1;
  st.files = [];
  st.chunkTotal = now;
  return true;
}

/** متنِ صوتیِ یک بخش: اعراب‌دارِ وارسی‌شده اگر هست، وگرنه همان متنِ ساده. */
function speakTextOf_(ep, segIdx, plain) {
  try {
    var e = ep && ep.__speakSegs && ep.__speakSegs[segIdx];
    if (e && e.t && e.h === speakHash_(plain)) return speakSparse_(e.t);
  } catch (x) {}
  return plain;
}

/* ══ اعراب فقط جایی که لازم است (۹.۱۶) ══
   «مدرسه» در قسمتِ ۷۴ madrasa خوانده شد چون متنِ صوتی «مَدرَسِه» داشت. گفتارساز اعراب را وفادارانه
   می‌خوانَد، پس هر اعرابِ غلط یک غلطِ قطعی است — و اعراب‌گذارِ ما روی واژه‌های رایج هم غلط دارد: «تُوجیه»،
   «مُضحَکِه»، «بُگْذارید»، «مُوقِعیَّتی»، همه در شنونده یا داوری دیده شدند. بی‌اعراب همان واژه‌ها را
   گفتارساز از هزاران بار شنیدن بلد است؛ «دیگران بی اعراب درست می‌سازند» همین است. پس «همهٔ حروف» (۸.۰۴/
   ۸.۷۲) روی واژهٔ رایج سود نداشت و فقط ریسک بود. واژهٔ کمیاب («هندسه» که بی‌اعراب handese شد) و هم‌نگاشت
   («مرد»، «کشتی») اعرابشان را نگه می‌دارند. نقطهٔ اعمال همین تابع است، چون **همهٔ** راه‌ها به گفتارساز
   (و `_times.json` و فایلِ متنِ صوتی) از این‌جا می‌گذرند؛ آمارِ پوشش و داوری بالادست دست نمی‌خورد.
   قطعی و بی‌مدل: بازسازیِ تکه‌ها در ازسرگیری باید همان متن را بدهد. */
var SPEAK_HOMOGRAPHS = ['مرد', 'کشتی', 'گل', 'کرم', 'شکر', 'کشت', 'سحر', 'ملک', 'مهر', 'قدر', 'حکم', 'علم',
                        'بعد', 'دین', 'پر', 'کرد', 'خرد', 'سم', 'جرم', 'رب', 'صرف', 'عرض', 'کره'];
var FA_COMMON_SET_ = null;
function speakWordKey_(w) {
  return String(w || '').replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200C\u0640\u064B-\u065F\u0670]/g, '');
}
function faCommon_(key) {
  if (!FA_COMMON_SET_) {
    FA_COMMON_SET_ = {};
    var L = FA_COMMON_.split('|');
    for (var i = 0; i < L.length; i++) FA_COMMON_SET_[L[i]] = 1;
    for (var h = 0; h < SPEAK_HOMOGRAPHS.length; h++) delete FA_COMMON_SET_[SPEAK_HOMOGRAPHS[h]];
  }
  return FA_COMMON_SET_[key] === 1;
}
/** متنِ اعراب‌دار ⇒ همان، با واژه‌های رایج بی‌اعراب. همزهٔ «ـهٔ» (U+0654) املاست، نه اعراب، و می‌ماند. */
function speakSparse_(t, stat) {
  if (CFG.SPEAK_SPARSE === false) return String(t || '');
  return String(t || '').replace(/[\u0621-\u065F\u0670\u067E\u0686\u0698\u06A9\u06AF\u06CC\u200C]+/g, function (tok) {
    if (!/[\u064B-\u0653\u0655-\u065F\u0670]/.test(tok)) return tok;
    if (stat) stat.marked = (stat.marked || 0) + 1;
    var M = /[\u064B-\u0653\u0655-\u065F\u0670]/g;
    /* کسرهٔ پایانی (اضافه) می‌ماند: آن مالِ جمله است نه واژه (۹.۰۷)، و غلط‌های دیده‌شده همه واکهٔ **درونِ**
       واژه بودند. «مُدیرِ مَدرَسِه» ⇒ «مدیرِ مدرسه»، نه «مدیر مدرسه». */
    var bare = function (w) {
      var ez = /\u0650[\u064B-\u065F\u0670]*$/.test(w);
      return w.replace(M, '') + (ez ? '\u0650' : '');
    };
    if (faCommon_(speakWordKey_(tok))) {
      if (stat) stat.bared = (stat.bared || 0) + 1;
      return bare(tok);
    }
    /* «مَدرَسِه‌اَش» کلش در فهرست نیست ولی «مدرسه» و «اش» هستند: هر تکهٔ نیم‌فاصله جدا سنجیده می‌شود. */
    var parts = tok.split('\u200C'), any = false;
    if (parts.length < 2) return tok;
    for (var i = 0; i < parts.length; i++) {
      if (faCommon_(speakWordKey_(parts[i]))) { var bp = bare(parts[i]); if (bp !== parts[i]) any = true; parts[i] = bp; }
    }
    if (any && stat) stat.bared = (stat.bared || 0) + 1;
    return parts.join('\u200C');
  });
}

/** فایلِ «متنِ صوتی» در پوشهٔ قسمت — همان که به گفتارساز داده می‌شود. */
function writeSpeakFile_(folder, baseName, ep, segs) {
  try {
    var L = [];
    for (var i = 0; i < segs.length; i++) {
      var t = speakTextOf_(ep, i, speakSanitize_(String(segs[i].text || '')));
      if (t.trim()) L.push(t);
    }
    if (!L.length) return null;
    var body = L.join('\n\n');
    var name = baseName + ' — متن صوتی (اعراب‌گذاری کامل).txt';
    var it = folder.getFilesByName(name);
    if (it.hasNext()) { var f = it.next(); f.setContent(body); return f; }
    return folder.createFile(Utilities.newBlob(body, 'text/plain', name));
  } catch (e) {
    logLine_('ذخیرهٔ متنِ صوتی ناموفق: ' + e.message);
    return null;
  }
}

/** آمارِ مرحلهٔ متنِ صوتی برای سیاهه. */
function speakStats_(ep, segs) {
  var ok = 0, plain = 0, rev = 0;
  for (var i = 0; i < segs.length; i++) {
    var e = ep.__speakSegs && ep.__speakSegs[i];
    if (e && e.t) { ok++; if (e.r) rev++; } else plain++;
  }
  return ok + ' بخش اعراب‌دار' + (plain ? '، ' + plain + ' بخش با متنِ ساده' : '') +
         (rev ? '، ' + rev + ' بخش بازبینی‌شده' : '');
}

// ------------------------------------------------- بخش‌بندی با لحنِ متناسب

/**
 * قسمت را به بخش‌هایی با «دستور اجرا»ی مخصوص خودش می‌شکند.
 * گوینده یکی است، ولی بخش علمی با بیان علمی و بخش احساسی با بیان احساسی خوانده می‌شود.
 * لحنِ پایه از دستهٔ قسمت می‌آید و لحنِ دقیق‌تر را نویسنده برای هر بخش تعیین کرده است.
 */
function episodeSegments_(ep, cat) {
  var base = TONE_BY_CAT[cat] || TONE_BY_CAT['متفرقه'] || '';
  /* ۹.۱۴: قالبِ ژانر (`ep.mode`) سرشتِ صدا را می‌گذارد، نه واژه‌های متن — بخشِ طنزِ «نشستِ خبری … بحران»
     رجیسترِ «هشدار / خبری» می‌گرفت. لحنِ نویسنده فقط وقتی می‌ماند که با همان ژانر بخوانَد. */
  var vm = (ep && ep.mode && VARIETY_MODES[ep.mode]) || null;
  var toneFits = function (tn) {
    if (!vm || !tn) return !!tn;
    if (ep.mode === 'comedy') return /سرخوش|بازیگوش|شوخ|طنز|لبخند|بامزه|شاد|سرزنده|خنده|تند/.test(tn) && !/رسمی|تحلیل|خبری|تأمل|جدی|سنگین|حزن/.test(tn);
    return true;
  };
  var segs = [];
  if (ep.hook) {
    segs.push({ text: ep.hook, kind: 'hook', tone: '',
                style: base + ' این آغاز برنامه است: دعوت‌کننده و گیرا، کمی پرانرژی‌تر از بقیه. ' +
                       'نامِ برنامه را با تأکید و کمی کشیده بگو، مثل معرفیِ یک برنامهٔ رادیویی.' });
  }
  for (var i = 0; i < (ep.sections || []).length; i++) {
    var sec = ep.sections[i];
    var t = (sec.heading ? sec.heading + '. ' : '') + (sec.narration || '');
    if (!t.trim()) continue;
    // لحن از سرشتِ خودِ همین بخش می‌آید، نه فقط از دستهٔ کلِ قسمت: یک بندِ سوگ
    // در یک قسمتِ علمی هم باید مثلِ سوگ خوانده شود.
    var reg = vm ? vm.reg : voiceRegister_(cat, sec.tone, t);
    var secTone = toneFits(String(sec.tone || '')) ? String(sec.tone || '') : (vm ? vm.tone : '');
    // عنوانِ بخش همراهِ قطعه می‌ماند تا موسیقیِ میانه بداند بینِ کدام دو بخش
    // می‌نشیند. بی این، جای موسیقی فقط شمارهٔ تکهٔ صوتی بود.
    segs.push({ text: t, kind: 'body', tone: secTone, secIndex: i,
                heading: String(sec.heading || ''),
                style: base + (secTone ? ' ' + secTone : '') + ' ' + styleForRegister_(reg) });
  }
  if (ep.outro) {
    segs.push({ text: ep.outro, kind: 'outro', tone: '',
                style: base + ' ' + (vm ? vm.outro : 'این پایانِ برنامه است: آرام‌تر، جمع‌بندی‌کننده و ماندگار.') });
  }
  return segs;
}

/** بخش‌ها → تکه‌های آمادهٔ ارسال به TTS، با حفظ لحن و گویندهٔ هر بخش */
function buildChunks_(ep, cat, epNum) {
  var segs = episodeSegments_(ep, cat);
  // صدای مهمان (بخشِ ۳۲): شیوهٔ خواندن، نه رنگِ صدا. تصمیمش یک بار
  // گرفته و در پروندهٔ قسمت ذخیره می‌شود تا از سرگیری عوضش نکند.
  try {
    var per = personaEnsure_(ep, ENRICH_SHOW_VARIETY, epNum);
    if (per) {
      logLine_('صدای مهمان روی ' + personaApply_(segs, per) +
               ' بخش اعمال شد: ' + per.name);
    }
  } catch (ePr) { logLine_('صدای مهمان اعمال نشد: ' + ePr.message); }
  if (CFG.TTS_CAST_ENABLED !== false) {
    try {
      // نقش‌گزینی یک بار انجام می‌شود و در پروندهٔ قسمت می‌مانَد؛ اجراهای بعدیِ
      // صداگذاری همان را می‌خوانند. وگرنه گویندهٔ وسطِ فایل عوض می‌شود.
      var cast = ensureCast_(ep, ENRICH_SHOW_VARIETY, epNum, cat);
      assignSegmentVoices_(segs, cast, cat);
      ep.__cast.note = castNote_(cast, segs);
      /* سهمِ زمانیِ هر گوینده همین‌جا ثبت می‌شود: `segs` بعد از
         صداگذاری از بین می‌رود و یوتیوب فردا فقط پروندهٔ قسمت را دارد. */
      try { castSpansRecord_(ep, segs); } catch (eSp) {}
      logLine_('نقش‌گزینیِ قسمت: ' + ep.__cast.note);
    } catch (eC) { logLine_('نقش‌گزینیِ گویندگان انجام نشد: ' + eC.message); }
  }
  var out = [], bounds = [];
  for (var i = 0; i < segs.length; i++) {
    // متنِ صوتی: نسخهٔ اعراب‌دارِ وارسی‌شده (اگر آماده شده)، پاک‌شده از هر
    // شناسه و لینکی که «گفتنی» نیست. متنِ خواندنیِ سند دست نمی‌خورد.
    var plainS = speakSanitize_(String(segs[i].text || ''));
    var spoken = speakSanitize_(speakTextOf_(ep, i, plainS));
    /* با حالت‌هایی که مرحلهٔ متن یک بار ساخت (۸.۴۰)؛ بی نقشه همان تکه‌های دیروز. */
    var pieces = speakSegPieces_(ep, i, spoken);
    // مرزِ واقعیِ این قطعه در فهرستِ تکه‌ها. موسیقیِ میانه فقط اینجاها
    // می‌نشیند، وگرنه وسطِ روایتِ یک بخش می‌افتاد.
    // وایب و گویندهٔ هر بخش هم با مرز می‌روند. بی این‌ها، انتخاب‌کنندهٔ
    // موسیقی فقط عنوانِ بخش را می‌دید — و «وایب» دقیقاً همان چیزی است که
    // موسیقی باید با آن بخوانَد، نه عنوان.
    // secIndex پلِ میانِ دو فضای شماره‌گذاری است: شمارهٔ بخش در ep.sections
    // و جای واقعیِ آن در فهرستِ تکه‌ها. تا ۵٫۶۴ این پل نبود و افکت با
    // شمردنِ تکه‌ها جا داده می‌شد — یعنی «بخشِ ۳» می‌شد «تکهٔ ۳»، که با
    // وجودِ hook و شکستنِ بخش‌های بلند، جای کاملاً دیگری است.
    bounds.push({ at: out.length, kind: String(segs[i].kind || 'section'),
                  secIndex: (segs[i].secIndex === undefined ? -1 : Number(segs[i].secIndex)),
                  heading: String(segs[i].heading || ''),
                  tone: String(segs[i].tone || ''),
                  voice: String(segs[i].voice || '') });
    for (var j = 0; j < pieces.length; j++) {
      out.push(speakMoodChunk_(pieces[j], segs[i].style, segs[i].voice));
    }
  }
  // موسیقی لای تکه‌ها می‌نشیند. بخشِ ۲۳ پایین‌تر از این است، پس فراخوانش در
  // try/catch است: در فایلِ سرِهم‌شده hoisting نجاتش می‌دهد، ولی بارگذارِ جزئیِ
  // آزمون‌ها با ReferenceError می‌شکند و نباید تولید را زمین بزند.
  try {
    var heads = ((ep && ep.sections) || []).map(function (x) { return String(x.heading || ''); })
                  .filter(Boolean).slice(0, 8).join(' · ');
    var castTxt = (ep && ep.__cast && ep.__cast.note) ? String(ep.__cast.note) : '';
    var mw = musicWrap_(out, null, {
      show: 'variety', episode: epNum, sections: (ep && ep.sections) || [], bounds: bounds,
      category: cat, mood: cat, title: String((ep && ep.title) || ''),
      genre: (ep && ep.mode && VARIETY_MODES[ep.mode]) ? VARIETY_MODES[ep.mode].name + ' — ' + VARIETY_MODES[ep.mode].music : '',
      headings: heads, cast: castTxt, plan: (ep && ep.music) || {} });
    if (mw && mw.chunks && mw.chunks.length) {
      if (mw.picks && mw.picks.length) {
        // یک بار در هر قسمت، نه یک بار در هر از سرگیری — وگرنه شمارندهٔ
        // «بارِ استفاده» سه‌برابر می‌شود و حافظهٔ «قسمتِ قبل» انتخابِ
        // همین قسمت را عوض می‌کند.
        try { musicRecordOnce_(null, mw, 'variety#' + epNum, 'قسمت ' + epNum, CFG.SHOW_NAME); } catch (eU) {}
      }
      return mw.chunks;
    }
  } catch (eM) { logLine_('موسیقیِ قسمت افزوده نشد: ' + eM.message); }
  return out;
}

// ------------------------------------------------------ اصلاح تلفظ پیش از صدا

var _pronCache = null, _pronAll = null;
/* کارنامهٔ تب در همین اجرا: ردیف‌های آدم، ردیف‌های خودکارِ در کار، و خودکارهای کنارگذاشته (۲۴.۰). */
var PRON_STAT_ = null;

/** ⇒ [واژه، شکل، خودکار است؟، شمارهٔ سطر]. ردیفِ دوخانه‌ای یعنی ردیفِ آدم. */
function pronMap_() {
  if (_pronCache) return _pronCache;
  _pronCache = []; _pronAll = [];
  PRON_STAT_ = { man: 0, auto: 0, off: 0 };
  try {
    var sh = getHub_().getSheetByName(CFG.TAB_PRON);
    if (sh && sh.getLastRow() > 1) {
      var v = sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues();
      for (var i = 0; i < v.length; i++) {
        var from = String(v[i][0] || '').trim();
        var to = String(v[i][1] || '').trim();
        if (!from || !to) continue;
        if (pronOn_(v[i][2]) || String(v[i][3] || '').indexOf(PRON_GONE_) !== -1) _pronAll.push([from, to]);
        if (!pronOn_(v[i][2])) continue;
        var row = [from, to, pronIsAuto_(v[i][3]), i + 2];
        if (!pronComp_(row)) { PRON_STAT_.off++; continue; }
        PRON_STAT_[row[2] ? 'auto' : 'man']++;
        _pronCache.push(row);
      }
    }
  } catch (e) { /* نبود جدول نباید تولید را متوقف کند */ }
  return _pronCache;
}

function pronOn_(v) {
  return ['خیر', 'نه', 'no', 'false', '0', 'off'].indexOf(String(v || '').trim().toLowerCase()) === -1;
}

/* نشانهٔ ردیفی که خودِ موتور کنارش گذاشت (`pronRetire_`)، در ستونِ «منبعِ سطر». */
var PRON_GONE_ = ' — کنار رفت ';

/** سطری که خودِ موتور آموخته (ستونِ «منبعِ سطر» با «خودکار» آغاز می‌شود). */
function pronIsAuto_(v) { return /^\s*خودکار/.test(String(v || '')); }

/* نویسه‌هایی که در جست‌وجوی واژه باید نادیده گرفته شوند: اعراب، کشیده، و
   نیم‌فاصله. اینها «شکلِ» واژه‌اند نه خودش. */
var PRON_MARKS = 'ًٌٍَُِّْ' +
                 'ٰٕٓٔـ‌';
function pronIsMark_(c) { return PRON_MARKS.indexOf(c) !== -1; }

/** متن بی‌علامت، به‌همراهِ نقشهٔ برگشت به جای اصلیِ هر نویسه. */
function pronStrip_(s) {
  var out = '', idx = [];
  for (var i = 0; i < s.length; i++) {
    var c = s.charAt(i);
    if (pronIsMark_(c)) continue;
    out += c; idx.push(i);
  }
  return { text: out, idx: idx };
}

/* ══ یک ردیف، یک واژهٔ کامل، و آنچه از جملهٔ دیگری آمده کنار (۲۴.۰) ══
   تا ۲۳.۹ هر ردیف به‌صورتِ **زیررشته** می‌نشست و با همان شکلی که در یک جمله آموخته شده بود. روی متنِ ده قسمتِ
   واقعی (۲۴٬۷۹۱ واژه) ۹۷۹ جایگزینی شد و فقط ۵۸۲تایش سالم بود: «قدرت» ⇒ «قَدرت» و «مهندسی» ⇒ «مُهِندِسی» (ردیفِ
   «قدر» و «هندسی» درونِ واژهٔ دیگر)، «حرفه‌ای» ⇒ «حَرْفْ‌هایِ»، «شیوه‌های» ⇒ «شی‌وِ‌هِٔ‌های»، «قطعه» همیشه با کسرهٔ
   جمله‌ای که از آن آموخته شد، «پژوهشگر» ⇒ «پَ‌ژو‌هِ‌شِگر». شنونده هم متنِ همین شکل‌ها را می‌گرفت و ردیفِ تازه روی
   ردیفِ کهنه آموخته می‌شد؛ در ۵ تا ۲۶ دسامبر ۱۲ واژهٔ بدخوانده همین شکل‌ها بودند و ۹تایشان همان‌طور پخش شد. حالا:
   • ردیف فقط روی **واژهٔ کامل** می‌نشیند (لبه = فاصله، نشانه یا نیم‌فاصله؛ یا پسوندِ چسبیدهٔ «ها/های/ات/ی»)؛
   • هر واژه حداکثر **یک** ردیف می‌گیرد: ردیفِ آدم پیش از خودکار، بلندتر پیش از کوتاه‌تر؛
   • ردیفِ **خودکار** پیش از کار پاک می‌شود (`pronComp_`)؛ ردیفِ آدم همان است که نوشته شده. */
var PRON_LET_ = /[\u0621-\u063A\u0641-\u064A\u066E\u066F\u0671-\u06D3\u06D5\u06EE-\u06FF0-9A-Za-z]/;
/* پسوندی که چسبیده هم بیاید، واژه همان واژه است: «باورها»، «باورهای»، «توضیحات»، «توجیهی». «ت»، «ه» و «گر» نه:
   «قدرت»، «خاطره» و «پژوهشگر» واژهٔ دیگرند. */
var PRON_SFX_ = /^(?:ها(?:ی(?:ی|م|ت|ش|مان|تان|شان)?)?|ات|ی)$/;
/* و آنچه فقط ردیفِ **آدم** (چهار حرف به بالا) با خود می‌پذیرد: او «توجیه» و «موضوع» را نامِ یک خانواده گفت (۷.۶۹) —
   «ناموجود»، «بازتولید»، «توضیحش»، «موضوعیت»، «تولیدکننده». «م»ِ پیشوند نه: «مهندسی» از «هندسی» نیست. */
var PRON_PRE_MAN_ = /^(?:نا|باز|خود|بی|هم|پیش|غیر|پر|کم|به)$/;
var PRON_SFX_MAN_ = /^(?:ه|اتی|یت(?:ی|ها(?:ی|یی)?)?|(?:ها|ات|ی|یت)?(?:ش|م|ت|مان|تان|شان|اش|ام|اند|یم|ید|ند|ست|است)|(?:کنند|شد|گر|پذیر|مند|محور|ناپذیر)[^\s]*)$/;

/** «ي/ك»ِ عربی همان «ی/ک» است — یک‌به‌یک، پس نقشهٔ جاها عوض نمی‌شود. */
function pronNorm_(s) { return String(s || '').replace(/[\u064A\u0649]/g, '\u06CC').replace(/\u0643/g, '\u06A9'); }

/** رشته ⇒ حرف‌ها، نشانه‌های هر حرف، و آنچه پیش از هر حرف آمده (نیم‌فاصله، فاصله، نشانهٔ جمله). */
function pronParse_(s) {
  var o = { L: [], M: [], G: [] }, gap = '';
  s = String(s || '');
  for (var i = 0; i < s.length; i++) {
    var c = s.charAt(i);
    if (c === '\u0640') continue;
    if (c !== '\u200C' && pronIsMark_(c)) { if (o.L.length) o.M[o.L.length - 1] += c; continue; }
    if (PRON_LET_.test(c)) { o.G.push(o.L.length ? gap : ''); o.L.push(c); o.M.push(''); gap = ''; }
    else gap += c;
  }
  for (var k = 1; k < o.G.length; k++) {
    o.G[k] = /\s/.test(o.G[k]) ? o.G[k].replace(/\u200C/g, '').replace(/\s+/g, ' ') : o.G[k].replace(/\u200C+/g, '\u200C');
  }
  return o;
}

function pronForm_(P) {
  var out = '';
  for (var k = 0; k < P.L.length; k++) out += (k ? P.G[k] : '') + P.L[k] + P.M[k];
  return out;
}

/**
 * یک ردیف ⇒ کلید و شکلِ آمادهٔ کار؛ ردیفِ خودکاری که نباید بنشیند ⇒ null.
 *
 * ردیفِ خودکار از **یک** بدخوانی در **یک** جمله آمده، ولی همه‌جا و همیشه می‌نشیند. پس فقط آنچه مالِ خودِ واژه است
 * می‌مانَد:
 *   • کسرهٔ اضافهٔ پایانی مالِ جمله است (۹.۰۷) ⇒ برداشته می‌شود؛ و هجای پایانی‌ای که با رفتنش یک حرفِ تنها شد به هجای
 *     پیشین می‌چسبد («تَبْ‌یی‌نِ» ⇒ «تَبْ‌یین»)؛
 *   • «ه»ی ناملفوظ سکون نمی‌گیرد («تا‌زِهْ» را «تازِه» با «ه»ی شنیدنی می‌خواندند)؛
 *   • اگر چیزی جز اعراب نمانْد (نه نیم‌فاصله‌ای، نه فاصله‌ای)، ردیف کنار می‌رود — همان سدِ `speakHardRows_`؛
 *   • اگر فاصلهٔ دو واژه را خورده باشد («درس‌نامه است» ⇒ «دَرْسْ‌نا‌مِهاَسْتْ»)، کنار می‌رود؛
 *   • واژهٔ رایج را گفتارساز از هزاران بار شنیدن بلد است (۹.۱۶) و یک بار بدخوانده شدنش تصادف است: بخش‌بندیِ هجایی‌اش
 *     («فَلْ‌سَ‌فِه»، «نِسْ‌بَتْ») همیشگی نمی‌شود. هم‌نگاشت («کشتی») هم همین‌طور: خوانشش را جمله می‌داند، نه جدول.
 *     استثنا «ب/ن» پیش از «ا/آ» است («بِ‌ایستیم»)، که اعراب درمانش نمی‌کند؛
 *   • «بِ‌یا…» («بِ‌یایَد»، «بِ‌یُفته») معیار نیست — «بیاید» را «biyāyad» می‌گوییم، و املای خودش همین را می‌دهد؛ «بِ‌ال…»
 *     هم («بِ‌اَل‌اَخَرِه»، «بِ‌اِلْ‌فِعْل»)، که الفش اصلاً خوانده نمی‌شود: «بِالاَخَرِه»؛
 *   • پیشوند کسرهٔ اضافه نمی‌گیرد («بی‌دلالت» ⇒ «بیِ دلالت»).
 */
function pronComp_(row) {
  if (row.c !== undefined) return row.c;
  row.c = null;
  var A = pronParse_(pronNorm_(row[0])), B = pronParse_(pronNorm_(row[1])), n = B.L.length, k;
  var same = n > 0 && A.L.join('') === B.L.join('');
  var sep = {};
  for (k = 1; k < A.G.length; k++) if (A.G[k]) sep[k] = 1;
  if (!row[2] || !same) {                       // ردیفِ آدم: همان که نوشته
    if (same) for (k = 1; k < n; k++) if (B.G[k]) sep[k] = 1;
    var hk = pronNorm_(pronStrip_(String(row[0])).text);
    if (hk) row.c = { key: hk, auto: false, to: String(row[1]), A: A, B: same ? B : null, sep: sep, row: row };
    return row.c;
  }
  var ZW = '\u200C', key = '', fresh = false;
  for (k = 0; k < n; k++) {
    if (k) {
      if (/\s/.test(A.G[k]) && !/[\s\u200C]/.test(B.G[k])) return null;
      if (B.G[k]) sep[k] = 1;
    }
    key += (k ? A.G[k].replace(/\u200C/g, '') : '') + A.L[k];
  }
  B.M[n - 1] = B.M[n - 1].replace(/[\u0650\u0654]/g, '');
  var part = '';
  for (k = 0; k < n; k++) {
    part = (k && B.G[k] ? '' : part) + B.L[k];
    var end = k === n - 1 || !!B.G[k + 1];
    if (k && end && B.L[k] === 'ه' && /\u0650/.test(B.M[k - 1])) B.M[k] = B.M[k].replace(/\u0652/g, '');
    if (end && /^(?:بی|می|نمی|هم|نا)$/.test(part)) B.M[k] = B.M[k].replace(/[\u0650\u0654]/g, '');
  }
  if (n > 1 && B.G[n - 1] === ZW && A.G[n - 1] !== ZW && !/[\u064B-\u0650\u0670]/.test(B.M[n - 1]) &&
      'اویآ'.indexOf(B.L[n - 1]) === -1) B.G[n - 1] = '';
  for (k = 1; k < n; k++) if (B.G[k] && B.G[k] !== A.G[k]) fresh = true;
  if (!fresh) return null;
  if (n > 2 && B.L[0] === 'ب' && B.G[1] && (B.L[1] === 'ی' || (B.L[1] === 'ا' && B.L[2] === 'ل'))) return null;
  if (key.indexOf(' ') === -1 && (faCommon_(key) || SPEAK_HOMOGRAPHS.indexOf(key) !== -1) &&
      !(n > 1 && /[بن]/.test(B.L[0]) && B.G[1] && /[اآ]/.test(B.L[1]))) return null;
  row.c = { key: key, auto: true, to: pronForm_(B), A: A, B: B, sep: sep, row: row };
  return row.c;
}

/**
 * ردیف‌هایی که در این متن واقعاً می‌نشینند ⇒ [{a, b, c, sfx}] به ترتیبِ جا، بی هم‌پوشانی. `a..b` جای واژه در خودِ
 * متن است، تا آخرین نشانهٔ حرفِ پایانی. نیم‌فاصلهٔ متن درونِ واژه فقط جایی پذیرفته است که خودِ ردیف هم آن‌جا جدا
 * می‌کند: «حرف‌های» و «حرفه‌ای» یک رشتهٔ حرف‌اند و دو واژه.
 */
function pronFind_(s) {
  var m = pronMap_(), H = [], st = pronStrip_(s), T = pronNorm_(st.text), i, j;
  if (!m.length || !T) return [];
  var zw = function (x) {
    return x > 0 && x < T.length && s.slice(st.idx[x - 1] + 1, st.idx[x]).indexOf('\u200C') !== -1;
  };
  var edge = function (x) {
    return x <= 0 || x >= T.length || !PRON_LET_.test(T.charAt(x - 1)) || !PRON_LET_.test(T.charAt(x)) || zw(x);
  };
  for (i = 0; i < m.length; i++) {
    var c = pronComp_(m[i]);
    if (!c || !c.key) continue;
    for (var at = T.indexOf(c.key); at !== -1; at = T.indexOf(c.key, at + 1)) {
      var end = at + c.key.length, sfx = false, okIn = true, li = 0, e = 0, x = '';
      var kin = !c.auto && c.key.length > 3;              // خانوادهٔ واژه فقط برای ردیفِ آدم
      if (!edge(at)) {
        if (!kin) continue;
        for (e = at; !edge(e); ) e--;
        if (!PRON_PRE_MAN_.test(T.slice(e, at))) continue;
      }
      if (!edge(end)) {
        for (e = end; !edge(e); ) e++;
        x = T.slice(end, e);
        if (!PRON_SFX_.test(x) && !(kin && PRON_SFX_MAN_.test(x))) continue;
        sfx = true;
      }
      for (j = at; j < end; j++) {
        if (!PRON_LET_.test(T.charAt(j))) continue;
        if (li && zw(j) && !c.sep[li]) { okIn = false; break; }
        li++;
      }
      if (okIn) H.push({ at: at, end: end, c: c, i: i, sfx: sfx });
    }
  }
  H.sort(function (x, y) {
    return (x.c.auto ? 1 : 0) - (y.c.auto ? 1 : 0) || (y.end - y.at) - (x.end - x.at) || x.i - y.i || x.at - y.at;
  });
  var out = [];
  for (i = 0; i < H.length; i++) {
    var h = H[i], free = true;
    for (j = 0; j < out.length; j++) if (h.at < out[j].end && out[j].at < h.end) { free = false; break; }
    if (!free) continue;
    h.a = st.idx[h.at];
    h.b = st.idx[h.end - 1] + 1;
    while (h.b < s.length && s.charAt(h.b) !== '\u200C' && pronIsMark_(s.charAt(h.b))) h.b++;
    out.push(h);
  }
  return out.sort(function (x, y) { return x.a - y.a; });
}

/** نشانه‌های یک حرف از دو منبع: `p` اول، `q` فقط جای خالی را پر می‌کند. هرگز دو واکه، هرگز «سکون با تشدید». */
function pronMarks_(p, q) {
  var V = /[\u064B-\u0650\u0652\u0670]/g, h = '';
  var vp = (p.match(V) || []).join(''), vq = (q.match(V) || []).join(''), v = vp || vq;
  var sh = /\u0651/.test(p + q) ? '\u0651' : '';
  if (sh && v === '\u0652') v = vq !== '\u0652' ? vq : '';
  (p + q).replace(/[\u0653-\u0655]/g, function (x) { if (h.indexOf(x) === -1) h += x; return x; });
  return h + sh + v;
}

/**
 * واکهٔ این حرف را ردیف از پیش روی همسایه‌اش گذاشته؟ یک نویسنده «خُود» می‌نویسد و دیگری «خوُد»؛ تلفیقِ حرف‌به‌حرفِ این
 * دو «خُوُد» می‌شد — دو ضمهٔ پشتِ هم برای یک واکه، که گفتارساز «خُوُد» می‌خوانَد.
 */
function pronTwin_(B, k) {
  var V = /[\u064E-\u0650]/, W = 'ویا';
  if (k && !B.G[k] && W.indexOf(B.L[k]) !== -1 && V.test(B.M[k - 1])) return true;
  return k + 1 < B.L.length && !B.G[k + 1] && W.indexOf(B.L[k + 1]) !== -1 && V.test(B.M[k + 1]);
}

/**
 * شکلِ یک ردیف روی همین واژهٔ متن. نشانهٔ حرفِ پایانی — کسرهٔ اضافه — همیشه مالِ جمله است. در ردیفِ خودکار جداکننده و
 * اعرابِ درونی از ردیف می‌آید (از شنیدنِ همان واژه است) و جمله فقط جای خالی را پر می‌کند.
 */
function pronPut_(seg, h) {
  var c = h.c, k, T = pronParse_(seg);
  if (!c.auto) {
    var tail = /[\u064B-\u0655\u0670]*$/, tm = tail.exec(seg)[0], m1 = tail.exec(c.to)[0];
    var body = c.to.slice(0, c.to.length - m1.length);
    if (h.sfx) m1 = m1.replace(/\u0652/g, '');
    return body + (tm ? pronMarks_(tm, m1) : m1);
  }
  var B = c.B, n = B.L.length, out = '';
  if (T.L.length !== n) return seg;
  for (k = 0; k < n; k++) {
    var rm = B.M[k], tk = T.M[k], last = k === n - 1;
    if (last && h.sfx) rm = rm.replace(/\u0652/g, '');
    if (!last && pronTwin_(B, k)) tk = tk.replace(/[\u064E-\u0650]/g, '');
    out += (k ? (B.G[k] || T.G[k]) : '') + T.L[k] + (last ? pronMarks_(tk, rm) : pronMarks_(rm, tk));
  }
  return out;
}

/**
 * همان متن با املای طبیعیِ واژه‌ها — برای شنونده (۲۴.۰). نیم‌فاصله‌ای که ردیف میانِ هجاها گذاشته برای گفتارساز است؛
 * شنونده‌ای که «تب‌یین» یا «درس‌نام‌هاست» را بخواند، درست را غلط می‌شمرد و ردیفِ تازه را روی همان شکل می‌آموخت.
 */
function pronPlain_(text) {
  var s = String(text || ''), H = pronFind_(s);
  for (var i = H.length - 1; i >= 0; i--) {
    var c = H[i].c, T = pronParse_(s.slice(H[i].a, H[i].b));
    if (!c.B || T.L.length !== c.B.L.length) continue;
    for (var k = 1; k < T.L.length; k++) if (c.B.G[k] === '\u200C' && !c.A.G[k] && T.G[k] === '\u200C') T.G[k] = '';
    s = s.slice(0, H[i].a) + pronForm_(T) + s.slice(H[i].b);
  }
  return s;
}

/** شکلِ یک واژه بی سکون و بی نشانهٔ حرفِ پایانی — «همان شکل است؟» را این می‌گوید؛ کسرهٔ اضافه و سکون شکلِ دیگری نمی‌سازد. */
function pronCore_(f) {
  return pronForm_(pronParse_(pronNorm_(f))).replace(/\u0652/g, '').replace(/[\u064B-\u0655\u0670]+$/, '');
}

/**
 * ردیفِ خودکاری که روی این واژهٔ متن نشسته، و املای خودِ جمله برای همان واژه ⇒ {c, plain} یا null. جا با **شمارِ حرف** پیدا
 * می‌شود: تب حرف را عوض نمی‌کند ولی فاصله را چرا («قانع کننده» ⇒ «قانِع‌کُنَنده»، «دادوستد» ⇒ «داد وُ سِتَد»)، و جست‌وجوی خودِ ردیف
 * در متنِ پس از تب ۲۸ ردیف از ۱۱۳ را نمی‌دید. `raw` متنِ پیش از تب است.
 */
function pronUsed_(text, word, raw) {
  var s = String(text || ''), r = raw != null ? String(raw) : pronPlain_(s), at = ttsWordAt_(s, word), H = at.length ? pronFind_(r) : [];
  var n = function (t) { return pronParse_(t).L.length; };
  for (var i = 0; i < at.length; i++) {
    var a = n(s.slice(0, at[i].a)), b = a + n(s.slice(at[i].a, at[i].b));
    for (var j = 0; j < H.length; j++) {
      var x = n(r.slice(0, H[j].a)), y = x + n(r.slice(H[j].a, H[j].b));
      if (!H[j].c.auto || x >= b || a >= y) continue;
      var P = pronParse_(r), plain = '';
      for (var k = a; k < b && k < P.L.length; k++) plain += (k > a ? P.G[k] : '') + P.L[k] + P.M[k];
      if (speakLetters_(plain) === speakLetters_(word)) return { c: H[j].c, plain: plain };
    }
  }
  return null;
}

/**
 * ردیفِ خودکاری که با شکلش بد شنیده شد و بی آن شکل درست، کنار می‌رود — «فعال» می‌شود «خیر» و علتش کنارِ منبع. فقط سطرِ
 * خودِ موتور، و فقط اگر همان سطر هنوز همان است. تا ۲۳.۹ ردیفِ غلط برای همیشه می‌ماند: «بگذارید» ۹ دسامبر با شکلِ ردیف
 * بد شنیده شد و با شکلِ دیگر درست؛ چون «در تب هست»، چیزی عوض نشد و ۱۶ دسامبر همان خطا پخش شد.
 */
function pronRetire_(c, why) {
  try {
    var n = c && c.auto && c.row ? Number(c.row[3]) : 0;
    if (!(n > 1)) return false;
    var sh = getHub_().getSheetByName(CFG.TAB_PRON);
    if (!sh) return false;
    var r = sh.getRange(n, 1, 1, 4).getValues()[0];
    if (String(r[0] || '').trim() !== c.row[0] || String(r[1] || '').trim() !== c.row[1] || !pronIsAuto_(r[3])) return false;
    sh.getRange(n, 3, 1, 2).setValues([['خیر', String(r[3]) + PRON_GONE_ + nowStr_() + ': ' + why]]);
    _pronCache = null;
    return true;
  } catch (e) {
    logLine_('کنارگذاشتنِ ردیفِ تلفظ ناموفق: ' + e.message);
    return false;
  }
}

/**
 * جدولِ تلفظ را روی متن اعمال می‌کند — بی‌اعتنا به اعراب.
 *
 * ══ چرا بازنویسی شد ══
 * نسخهٔ قبل یک split/join سادهٔ رشته‌ای بود. تا وقتی متنِ صوتی بی‌اعراب بود
 * کار می‌کرد؛ ولی از نسخه‌ای که متنِ اعراب‌دار مبنای صداگذاری شد، «هدایت» در
 * متن به‌صورتِ «هِدایَت» نوشته می‌شود و جست‌وجوی رشته‌ایِ «هدایت» دیگر هرگز
 * پیدایش نمی‌کند. یعنی جدولِ تلفظ بی‌صدا از کار افتاد: کاربر واژه‌ها را
 * می‌نوشت، هیچ خطایی هم نمی‌آمد، و هیچ‌کدام اعمال نمی‌شد.
 *
 * حالا جست‌وجو روی متنِ بی‌علامت انجام می‌شود و جایگزینی روی متنِ اصلی —
 * با همان نقشهٔ برگشت. کسرهٔ اضافه («هدایتِ او») نشانهٔ دستور زبان است نه بخشی از
 * واژه، پس نشانهٔ حرفِ پایانی همان می‌ماند که جمله گذاشته. «کجا می‌نشیند و کدام ردیف»
 * در `pronFind_` است (۲۴.۰)، نه این‌جا.
 */
/**
 * الگوی «فَعّالی» — اسمِ پیشه یا کار (۸.۹۹).
 *
 * «فحاشی» در قسمتِ ۷۲ `fohashi` خوانده شد چون متنِ صوتی «فُحّاشی» داشت: اعراب‌گذار واکهٔ «فُحش» را از
 * هم‌ریشه‌اش قرض گرفته بود، و بازبینِ مرحلهٔ دوم — که «همه‌چیز» را می‌سنجد — از آن گذشت. سطرِ تبِ
 * «تلفظ» همان یک واژه را می‌گیرد؛ این یکی کلِ خانواده را: هر واژهٔ «حرف + ضمه + حرف + تشدید + ا + حرف
 * + ی» به فتحه برمی‌گردد — فَحّاشی، نَقّاشی، بَقّالی، قَصّابی، حَمّالی، رَمّالی، جَرّاحی. ساختِ «فُعّال»
 * با ضمه جمعِ مکسّر است (کُفّار، طُلّاب، حُکّام…) و با «ی» تقریباً هرگز پیشه نمی‌شود؛ ریشهٔ آن‌ها
 * جداگانه کنار گذاشته می‌شود تا قاعده چیزِ درستی را خراب نکند، همراهِ چند مفردِ ضمه‌دار (دُکّان، رُمّان، زُنّار، دُرّاج). فقط ضمه عوض می‌شود — حروف، تشدید و
 * کسرهٔ اضافهٔ پس از واژه همان می‌مانند.
 */
var SPEAK_FUAAL_KEEP = ['کفار', 'طلاب', 'حکام', 'تجار', 'عمال', 'زوار', 'حجاج', 'کتاب', 'سکان', 'جهال', 'عشاق', 'نواب', 'دکان', 'رمان', 'زنار', 'دراج'];
function speakPatternFix_(text) {
  var L = '\u0621-\u063A\u0641-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC';
  var M = '\u064B-\u0652\u0670';
  var re = new RegExp('(^|[^' + L + M + '])([' + L + '])\u064F([' + L + '])(\u0651\u064E?|\u064E\u0651)' +
                      '\u0627([' + L + '])([' + M + ']*)\u06CC(?=[' + M + ']*(?:$|[^' + L + M + ']))', 'g');
  return String(text).replace(re, function (all, pre, a, b, sh, c, cm) {
    if (SPEAK_FUAAL_KEEP.indexOf(a + b + 'ا' + c) !== -1) return all;
    return pre + a + '\u064E' + b + sh + 'ا' + c + cm + 'ی';
  });
}

function applyPron_(text) {
  var s = speakPatternFix_(String(text));
  var H = pronFind_(s);
  // از آخر به اول، تا جاهای پیدا‌شده جابه‌جا نشوند.
  for (var h = H.length - 1; h >= 0; h--) {
    s = s.slice(0, H[h].a) + pronPut_(s.slice(H[h].a, H[h].b), H[h]) + s.slice(H[h].b);
  }
  return s;
}

/**
 * تب به روشِ پیش از ۲۴.۰ — هر ردیف، هرجا که همان حرف‌ها بیاید، درونِ واژهٔ دیگر هم. **فقط** برای بازسازیِ متنِ قسمتی که صدایش
 * همان روزها ساخته شد (`speakTextAs_`)؛ به گفتارساز نمی‌رسد. ردیفی که موتور بعداً کنار گذاشت هم هست: آن روز در کار بود.
 */
function pronAsBefore24_(text) {
  var s = speakPatternFix_(String(text || ''));
  pronMap_();
  (_pronAll || []).forEach(function (r) {
    var needle = pronStrip_(r[0]).text, st = pronStrip_(s), hits = [];
    if (!needle) return;
    for (var at = st.text.indexOf(needle); at !== -1; at = st.text.indexOf(needle, at + needle.length)) hits.push(at);
    for (var h = hits.length - 1; h >= 0; h--) {
      s = s.slice(0, st.idx[hits[h]]) + r[1] + s.slice(st.idx[hits[h] + needle.length - 1] + 1);
    }
  });
  return s;
}

/**
 * چند واژه از جدولِ تلفظ واقعاً در این متن پیدا شد.
 *
 * جدول یک بار درست کار می‌کرد و بعد از تغییرِ متنِ صوتی به نسخهٔ اعراب‌دار از کار
 * افتاد — بی هیچ خطایی، بی هیچ سطری در سیاهه. تنها نشانه‌اش این بود که کاربر در
 * صدا می‌شنید.
 *
 * وسوسه شدم از این عدد یک هشدار بسازم («جدول پر است ولی چیزی نخورد») و پس
 * گرفتم: بیشترِ قسمت‌ها بی‌آنکه ایرادی داشته باشند هیچ‌کدام از آن واژه‌ها را
 * ندارند، پس آن هشدار هر روز شلیک می‌شد. هشدارِ دروغ، هشدارهای واقعی را هم
 * بی‌اثر می‌کند. درستیِ خودِ سازوکار را آزمون‌ها نگه می‌دارند، نه هشدار.
 */
/** همهٔ متنِ گفتنیِ یک قسمت، یکجا. */
function allTextForPron_(ep) {
  var t = String((ep && ep.hook) || '') + ' ' + String((ep && ep.outro) || '');
  var secs = (ep && ep.sections) || [];
  for (var i = 0; i < secs.length; i++) t += ' ' + String((secs[i] || {}).narration || '');
  return t;
}

function pronHits_(text) {
  return { rules: pronMap_().length, hits: pronFind_(String(text)).length };
}

/**
 * هم‌ترازسازی base64 تا بتوان رشته‌ها را مستقیم به هم چسباند.
 * هر گروه ۴ نویسه = ۳ بایت. برای هم‌ترازی نمونه‌های ۱۶ بیتی، تعداد گروه‌ها باید زوج
 * باشد تا طول بایت مضربی از ۶ شود. حداکثر ۵ بایت (~۰٫۱ میلی‌ثانیه) حذف می‌شود.
 */
/* ═════════ هم‌پوشانیِ نرمِ موسیقی و گفتار (۵٫۸۰) ═════════

   ══ چه چیزی غیرحرفه‌ای بود ══
   تکه‌ها **پشتِ سرِ هم** چسبانده می‌شدند: موسیقی تمام می‌شد، بعد گوینده
   شروع می‌کرد. صاحبِ برنامه گفت «یهو اون قطع شه و این شروع بشه… باید
   ثانیه‌های آخرِ موسیقی و ابتداییِ صدای گوینده کمی در هم تلفیق بشن.»

   ══ چرا شدنی است، با اینکه «بسترِ موسیقی زیرِ کلِ روایت» نیست ══
   بسترِ سراسری یعنی جمعِ نمونه‌به‌نمونه روی ~۱۴ میلیون نمونه — مهلتِ
   شش‌دقیقه‌ای گوگل اجازه نمی‌دهد. ولی هم‌پوشانی فقط **دو ثانیه سرِ هر
   اتصال** است: ۴۸ هزار نمونه، و در هر قسمت شش‌هفت اتصال. کلِ کار کمتر از
   نیم‌میلیون عمل است.

   ══ ترفندِ مرزِ امن ══
   هر نمونه ۲ بایت است و هر گروهِ base64 سه بایت. پس تنها جایی که هم روی
   مرزِ نمونه است و هم روی مرزِ گروه، مضربِ ۶ بایت (= ۳ نمونه = ۸ نویسه)
   است. با این مرز، برشِ رشته هیچ نمونه‌ای را نصف نمی‌کند و لازم نیست کلِ
   تکه رمزگشایی شود — فقط همان دو ثانیهٔ لبه.
*/

/** خواندنِ یک نمونهٔ ۱۶بیتیِ علامت‌دار. بایت‌های Apps Script علامت‌دارند. */
/**
 * سکوتِ آغازِ یک تکهٔ PCM (base64، ۱۶ بیتی) را برمی‌دارد و `keepSec` از آن را نگه می‌دارد (۹.۰۱).
 * فقط سه ثانیهٔ اول وارسی می‌شود؛ اگر در آن هیچ صدایی نبود، تکه دست‌نخورده برمی‌گردد — حرفی که دیر شروع
 * می‌شود بهتر از حرفی است که به‌اشتباه بریده شود. برش روی مرزِ سه نمونه (۶ بایت = ۸ نویسهٔ base64).
 */
function pcmLeadTrim_(b64, keepSec, thr) {
  var sr = CFG.SAMPLE_RATE || 24000;
  var th = Number(thr) || 700;
  if (!b64 || b64.length < 16) return b64;
  var scan = Math.floor(Math.min(b64.length, Math.floor(sr * 3 / 3) * 8) / 8) * 8;
  var bytes = Utilities.base64Decode(b64.slice(0, scan));
  var first = -1;
  for (var k = 0; k + 1 < bytes.length; k += 2) {
    var v = rd16_(bytes, k);
    if (v > th || v < -th) { first = k / 2; break; }
  }
  if (first < 0) return b64;
  var cut = first - Math.floor((Number(keepSec) || 0) * sr);
  if (cut < 3) return b64;
  return b64.slice(Math.floor(cut / 3) * 8);
}

function rd16_(b, i) {
  var u = function (k) { return b[k] < 0 ? b[k] + 256 : b[k]; };
  var v = u(i) | (u(i + 1) << 8);
  return (v & 0x8000) ? v - 65536 : v;
}

/* ═══════ شکلِ گذر — و چرا شکلش مهم‌تر از وجودش است (۵٫۸۴) ═══════

   ۵٫۸۰ هم‌پوشانی را ساخت و همان‌جا ایستاد: هر دو طرف با شیبِ **خطی**.
   برای دو صدای بی‌ربط (موسیقی و گفتار) این غلط است — توان با مجذورِ
   دامنه می‌رود، پس وسطِ گذر که هر دو روی ۰٫۵ هستند، توانِ کل ۰٫۵ است نه
   ۱: افتِ ۳ تا ۶ دسی‌بل، که گوش آن را «چاله» می‌شنود. شیبِ هم‌توان
   (cos برای رونده، sin برای آینده) مجموعِ مجذورها را ثابت نگه می‌دارد.

   ولی هم‌توانِ متقارن هم برای اینجا کافی نیست، چون دو طرفِ این اتصال
   هم‌ارز نیستند: یکی حرف است و یکی موسیقی، و **حرف نباید محو شود.**
   پس دو شکلِ متفاوت، بسته به اینکه کدام طرف موسیقی است:

     موسیقی → گفتار   گوینده با بلندیِ کامل وارد می‌شود؛ موسیقی در
                      MUSIC_TALKUP_DUCK_SEC تا MUSIC_TALKUP_BED پایین می‌رود و
                      زیرِ حرف آرام محو می‌شود (۹.۴۰؛ پیش‌تر کفِ گوینده
                      MUSIC_DUCK_FLOOR بود و موسیقی زود می‌مُرد). «duck» یعنی
                      موسیقی کنار می‌رود، نه اینکه بمیرد و بعد حرف شروع شود.

     گفتار → موسیقی   واژه‌های پایانی تا MUSIC_XFADE_HOLD **دست نمی‌خورند**
                      (اگر گوینده وسطِ جمله محو شود، فاجعه است)، و
                      موسیقی زیرشان بالا می‌آید و بعد از رفتنِ صدا به
                      بلندیِ کامل می‌رسد.

   و جمع، نرم فشرده می‌شود نه بریده: دو صدای هم‌زمان می‌توانند از سقفِ
   ۱۶بیتی رد شوند، و بریدنِ خشک صدای خش می‌دهد.

   ۶٫۷۰ شکلِ شیب را یک پله جلوتر برد: cos/sinِ هم‌توان در لحظهٔ رسیدن به
   صفر شیبِ تند دارند و همان لحظه «شنیده» می‌شود — صاحبِ برنامه: «یهو قطع
   نشه؛ با شیبِ ملایم‌تری محو بشه.» حالا همهٔ شیب‌ها S هستند (xfRc_؛ در هر
   دو سر شیبِ صفر). چون گوینده در این گذرها هیچ‌وقت به صفر نمی‌رسد (کف و
   hold سرِ جای‌شان‌اند)، توانِ گذر همچنان جایی نمی‌افتد — سنجهٔ ۳۲٫۷ همین
   را روی خودِ نمونه‌ها می‌سنجد. و «outro» حالتِ چهارم است: بسترِ پایانی،
   که موسیقی‌اش شیب را در خودِ قطعه دارد و گفتارش فقط دنباله‌اش می‌نشیند.
*/

/* ── شیبِ S (۶٫۷۰) ──
   صاحبِ برنامه، بعدِ چند قسمتِ واقعاً موسیقی‌دار: «فید شدنش باید حرفه‌ای‌تر
   بشه و یهو قطع نشه؛ با شیبِ ملایم‌تری محو بشه.» و حق داشت: cos ساده در
   لحظهٔ رسیدن به صفر شیبِ تند دارد (−π/2)، پس لحظهٔ خاموشی «شنیده» می‌شود —
   قطع، نه محو. کسینوسیِ بالابرده در **هر دو سرش** شیبِ صفر دارد: نه ورودش
   تلنگر می‌زند، نه فرودش. این همان S-curve میزهای تدوین است. */
function xfRc_(t) { return (1 - Math.cos(t * Math.PI)) / 2; }

/** فشردنِ نرمِ بالای زانو — به‌جای بریدنِ خشک در ±۳۲۷۶۷. */
function pcmSoft_(v) {
  var knee = Number(CFG.MUSIC_LIMIT_KNEE) || 28000;
  var top = 32767;
  var a = v < 0 ? -v : v;
  if (a <= knee) return Math.round(v);
  var over = a - knee, room = top - knee;
  var out = knee + room * (over / (over + room));
  return Math.round(v < 0 ? -out : out);
}

/**
 * دو تکهٔ base64 را با هم‌پوشانی در هم می‌بَرد.
 *
 * @param {string} prevB64  تکهٔ پیشین (آخرش کوتاه می‌شود و بازنویسی)
 * @param {string} nextB64  تکهٔ پسین (اولش برداشته می‌شود)
 * @param {number} secs     طولِ خواسته‌شدهٔ هم‌پوشانی
 * @param {boolean} prevIsMusic  کدام طرف موسیقی است — شکلِ گذر را همین
 *                               تعیین می‌کند، نه فقط طولش
 * @param {string=} mode  «outro» یعنی بسترِ پایانی (۶٫۷۰): موسیقی شیبش را
 *                        در خودِ قطعه دارد (bedIn) و اینجا فقط زیرِ
 *                        آخرین جمله‌ها می‌نشیند — دوباره شیب‌دادن همان
 *                        «ضربِ دو شیب» ۵٫۸۴ است.
 * @return {Array|null} [تکهٔ اولِ تازه، تکهٔ دومِ تازه]، یا null اگر حتی
 *                      کوتاه‌ترین هم‌پوشانی هم جا نشد
 */
function pcmXfade_(prevB64, nextB64, secs, prevIsMusic, mode) {
  var sr = CFG.SAMPLE_RATE || 24000;
  if (!prevB64 || !nextB64) return null;

  /* ── طولِ سازگار، نه «یا همه یا هیچ» ──
     تا ۵٫۸۳ اگر یکی از دو طرف کمتر از دو برابرِ هم‌پوشانی صدا داشت،
     null برمی‌گشت و همان‌جا یک بُرشِ خشک می‌ماند — بی هیچ سیاهه‌ای. و
     تکهٔ گفتارِ کوتاه (یک جملهٔ پایانِ بخش) دقیقاً همان‌جایی است که
     موسیقیِ میانه می‌آید، پس این حالت نادر نبود؛ قاعده بود. */
  var wantChars = Math.floor(Math.floor((Number(secs) || 0) * sr) * 2 / 6) * 6 / 3 * 4;
  /* «زیرِ گفتار» (۹.۸۴): بازه‌ای که صاحبِ برنامه خودش تا پایانش زده، کامل پخش می‌شود — بیش از آنچه جای موسیقیِ تنهاست،
     کم‌صدا زیرِ حرفِ گوینده. هم‌پوشانی دیگر به نیمِ هر طرف محدود نیست؛ به کلِ موسیقی و کلِ تکهٔ گفتار. */
  var underMode = (mode === 'under' && prevIsMusic === true);
  var room = underMode ? Math.min(prevB64.length - 8, nextB64.length - 8)
                       : Math.min(Math.floor(prevB64.length / 2), Math.floor(nextB64.length / 2));
  var chars = Math.min(wantChars, room);
  chars = Math.floor(chars / 8) * 8;          // مرزِ نمونه × مرزِ گروهِ base64
  var minChars = Math.floor(
    Math.floor((Number(CFG.MUSIC_XFADE_MIN_SEC) || 0.15) * sr) * 2 / 6) * 6 / 3 * 4;
  if (chars < Math.max(8, minChars)) return null;

  var a, b;
  try {
    a = Utilities.base64Decode(prevB64.slice(prevB64.length - chars));
    b = Utilities.base64Decode(nextB64.slice(0, chars));
  } catch (e) { return null; }

  var cnt = Math.floor(Math.min(a.length, b.length) / 2);
  if (cnt < 3) return null;

  var under = Number(CFG.MUSIC_DUCK_UNDER); if (!(under >= 0)) under = 0.5;
  var hold = Number(CFG.MUSIC_XFADE_HOLD); if (!(hold >= 0 && hold < 1)) hold = 0.5;

  /* بستر (پایان، و از ۹.۴۰ هر پل): دنبالهٔ گفتار فقط در ۸۰ میلی‌ثانیهٔ آخر — ضدِ تلنگر. تا ۹.۳۹ این ۱٫۲ ثانیه بود و
     واژهٔ آخر را می‌خورد؛ تکهٔ گفتار خودش با سکوت تمام می‌شود و جملهٔ آخر حقِ محو شدن ندارد. */
  var bedMode = (mode === 'outro' || mode === 'bed');
  var tailN = bedMode
      ? Math.max(1, Math.min(Math.floor(sr * 0.08), Math.floor(cnt / 4))) : 0;
  /* موسیقی → گفتار (۹.۴۰): «موسیقی داره پخش میشه یهو همه‌چیز قطع میشه و گوینده حرف میزنه … باید یه حالتِ ملایمی بگیره
     برای قطع شدن در حالتی که گوینده هنوز داره حرف میزنه». گوینده با بلندیِ کامل وارد می‌شود (تا ۹.۳۹ از کفِ ۰٫۵۵ — هجای
     اولش زیرِ موسیقی گم بود)، موسیقی در `duckN` نرم تا «بستر» پایین می‌رود و **زیرِ حرف** آرام محو می‌شود. تا ۹.۳۹ در یک
     ثالثِ گذر نصف می‌شد و پیش از جا افتادنِ صدا مرده بود — سنجیده روی درس‌نامهٔ ۷۴: سکوتِ دیجیتال در دو ثانیهٔ اولِ گفتار. */
  var tuBed = Number(CFG.MUSIC_TALKUP_BED); if (!(tuBed > 0 && tuBed < 1)) tuBed = 0.4;
  var duckN = Math.max(1, Math.min(Math.floor(cnt * 0.3),
                                   Math.floor(sr * (Number(CFG.MUSIC_TALKUP_DUCK_SEC) || 0.6))));

  var ubed = Number(CFG.MUSIC_UNDER_BED); if (!(ubed > 0 && ubed < 1)) ubed = 0.22;
  var uDuck = Math.max(1, Math.min(Math.floor(cnt * 0.2), Math.floor(sr * 0.8)));
  var uFade = Math.max(1, Math.min(Math.floor(cnt * 0.3), Math.floor(sr * 3)));
  var out = [];
  for (var k = 0; k < cnt; k++) {
    var i2 = k * 2, t = k / cnt, ga, gb;
    if (underMode) {
      // موسیقی زیرِ حرف: در ۰٫۸ ثانیه تا بستر، همان‌جا می‌ماند، و در سه ثانیهٔ آخر با شیبِ S تا صفر؛ گوینده کامل.
      ga = k < uDuck ? 1 - (1 - ubed) * xfRc_(k / uDuck)
         : k > cnt - uFade ? ubed * xfRc_((cnt - k) / uFade) : ubed;
      gb = 1;
    } else if (bedMode && prevIsMusic === false) {
      // بسترِ پایانی (۶٫۷۰): موسیقی از پیش در خودِ قطعه شکل گرفته (bedIn)
      // و همین‌طور که هست زیرِ آخرین جمله‌ها می‌نشیند؛ گفتار تا نزدیکِ
      // انتها دست‌نخورده می‌مانَد و فقط دنباله‌اش با شیبِ S فرود می‌آید.
      ga = k < cnt - tailN ? 1 : xfRc_((cnt - k) / tailN);
      gb = 1;
    } else if (prevIsMusic === false) {
      // گفتار → موسیقی: حرف تا `hold` دست‌نخورده، بعد با شیبِ S می‌رود؛
      // موسیقی زیرش با شیبِ S بالا می‌آید و پس از رفتنِ حرف کامل می‌شود.
      var u = t <= hold ? 0 : (t - hold) / (1 - hold);
      ga = t <= hold ? 1 : xfRc_(1 - u);
      gb = xfRc_(t) * (under + (1 - under) * u);
    } else {
      // موسیقی → گفتار (۹.۴۰): پایین تا بستر در duckN، بعد زیرِ حرف با شیبِ S تا صفر؛ گوینده کامل.
      ga = k < duckN ? 1 - (1 - tuBed) * xfRc_(k / duckN)
                     : tuBed * xfRc_(1 - (k - duckN) / Math.max(1, cnt - duckN));
      gb = 1;
    }
    var v = pcmSoft_(rd16_(a, i2) * ga + rd16_(b, i2) * gb);
    if (v > 32767) v = 32767; else if (v < -32768) v = -32768;
    if (v < 0) v += 65536;
    var lo = v & 255, hi = (v >>> 8) & 255;
    out.push(lo > 127 ? lo - 256 : lo, hi > 127 ? hi - 256 : hi);
  }
  return [prevB64.slice(0, prevB64.length - chars) + Utilities.base64Encode(out),
          nextB64.slice(chars)];
}

function alignB64_(b64) {
  b64 = String(b64).replace(/\s+/g, '').replace(/=+$/, '');
  var g = Math.floor(b64.length / 4);
  if (g % 2 === 1) g -= 1;
  return b64.substring(0, g * 4);
}

/**
 * هدر WAV با طول دقیقاً ۵۴ بایت (مضرب ۶) تا در فضای base64 قابل الحاق باشد.
 * چیدمان: RIFF/WAVE → fmt → JUNK(۲ بایت لایی) → data
 */
function wavHeader54_(dataLen) {
  var h = [];
  function str(s) { for (var i = 0; i < s.length; i++) h.push(s.charCodeAt(i)); }
  function u32(v) { h.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255); }
  function u16(v) { h.push(v & 255, (v >>> 8) & 255); }

  var ch = 1, bits = 16, sr = CFG.SAMPLE_RATE;
  str('RIFF'); u32(46 + dataLen); str('WAVE');                       // ۱۲
  str('fmt '); u32(16); u16(1); u16(ch); u32(sr);
  u32(sr * ch * bits / 8); u16(ch * bits / 8); u16(bits);            // ۲۴ → ۳۶
  str('JUNK'); u32(2); h.push(0, 0);                                 // ۱۰ → ۴۶
  str('data'); u32(dataLen);                                         // ۸  → ۵۴

  for (var i = 0; i < h.length; i++) if (h[i] > 127) h[i] -= 256;    // بایت علامت‌دار
  return h;
}

/**
 * جمله‌های یک متن، همان‌طور که `splitForTts_` می‌شکند — یک تعریف، دو مصرف
 * (۸٫۲۴). حالت‌ها با **شمارهٔ جمله** گفته می‌شوند؛ اگر شمارش این‌جا با شکستنِ
 * گفتارساز فرق کند، حالتِ «آرام» روی جملهٔ کناری می‌نشیند و هیچ خطایی هم
 * نمی‌دهد.
 */
function speakSentSplit_(text) {
  var t = String(text).replace(/\s+/g, ' ').trim();
  var sentences = [], cur = '';
  for (var i = 0; i < t.length; i++) {
    cur += t.charAt(i);
    if ('.!?؟…'.indexOf(t.charAt(i)) !== -1) {
      if (i + 1 >= t.length || t.charAt(i + 1) === ' ') { sentences.push(cur.trim()); cur = ''; }
    }
  }
  if (cur.trim()) sentences.push(cur.trim());
  return sentences;
}

/** شکستن متن به تکه‌های امن روی مرز جمله (بدون lookbehind، برای سازگاری کامل) */
function splitForTts_(text) {
  var sentences = speakSentSplit_(text);

  var out = [], acc = '';
  for (var j = 0; j < sentences.length; j++) {
    var s = sentences[j];
    if (!s) continue;
    if (s.length > CFG.TTS_CHUNK_CHARS) {          // جملهٔ بسیار بلند: روی فاصله بشکن
      if (acc) { out.push(acc.trim()); acc = ''; }
      var w = s.split(' '), line = '';
      for (var k = 0; k < w.length; k++) {
        if ((line + ' ' + w[k]).length > CFG.TTS_CHUNK_CHARS && line) { out.push(line.trim()); line = w[k]; }
        else line = (line ? line + ' ' : '') + w[k];
      }
      if (line) acc = line;
      continue;
    }
    if ((acc + ' ' + s).trim().length > CFG.TTS_CHUNK_CHARS && acc) { out.push(acc.trim()); acc = s; }
    else acc = (acc ? acc + ' ' : '') + s;
  }
  if (acc.trim()) out.push(acc.trim());
  return out;
}

/** بستن یک گروه از تکه‌های base64 به یک فایل WAV و نوشتنش در درایو */

/**
 * طولِ base64 ⇒ ثانیه. **یک تعریف**، چون این عدد جای دیگری هم لازم می‌شود و
 * دو تعریفِ کمی متفاوت همان باگی است که این پرونده بارها ثبت کرده.
 * base64 هر ۴ نویسه = ۳ بایت؛ PCMِ ۱۶ بیتیِ تک‌کاناله هر نمونه ۲ بایت.
 */
function b64Sec_(len) {
  var sr = Number(CFG.SAMPLE_RATE) || 24000;
  return ((Number(len) || 0) / 4 * 3) / 2 / sr;
}


/**
 * زمانِ واقعیِ تکه‌ها را کنارِ خودِ قسمت می‌نویسد.
 *
 * چرا فایلِ جدا و نه داخلِ `_episode.json`: آن پرونده در فازِ `audio` نوشته
 * می‌شود و `__decAt` یک‌بار بیشتر نمی‌گذارد بنویسدش، در حالی که زمان‌ها تازه
 * **در پایانِ** ساختِ صدا کامل‌اند. دو نویسنده روی یک فایل با دو زمان‌بندیِ
 * متفاوت، همان شکلی است که این مخزن بارها خورده.
 *
 * و نبودش خطا نیست: قسمت‌های پیش از ۸.۰۱ این فایل را ندارند و بخشِ ۲۷ باید
 * همان‌طور که امروز کار می‌کند کار کند.
 */
function epTimesSave_(folder, times, secs) {
  try {
    if (!folder || !Array.isArray(times) || !times.length) return false;
    /* `cut` (۲۴.۰): متن پیش از نشستنِ تبِ «تلفظ» شکسته شد — `speakTextAs_` از همین می‌فهمد متن را چطور بازبسازد. */
    var body = JSON.stringify({ v: 1, cut: 2, at: nowStr_(), secs: Number(secs) || 0,
                                sr: Number(CFG.SAMPLE_RATE) || 24000, times: times });
    var it = folder.getFilesByName(CFG.EP_TIMES_FILE || '_times.json');
    if (it.hasNext()) { it.next().setContent(body); return true; }
    folder.createFile(Utilities.newBlob(body, 'application/json',
                                        CFG.EP_TIMES_FILE || '_times.json'));
    return true;
  } catch (e) { try { logLine_('زمانِ تکه‌ها نوشته نشد: ' + e.message); } catch (e2) {} return false; }
}

/** و خواندنش. نبودش `null` است، نه خطا. */
function epTimesRead_(folder) {
  try {
    var it = folder.getFilesByName(CFG.EP_TIMES_FILE || '_times.json');
    if (!it.hasNext()) return null;
    var o = JSON.parse(it.next().getBlob().getDataAsString());
    return (o && Array.isArray(o.times) && o.times.length) ? o : null;
  } catch (e) { return null; }
}

function writeWavPart_(parts, baseName, partNo, folder) {
  var b64 = parts.join('');
  if (!b64) return null;
  var dataLen = (b64.length / 4) * 3;
  var head = Utilities.base64Encode(wavHeader54_(dataLen));
  var bytes = Utilities.base64Decode(head + b64);
  var name = baseName + ' — بخش ' + partNo + '.wav';
  var file = folder.createFile(Utilities.newBlob(bytes, 'audio/wav', name));
  return { id: file.getId(), name: file.getName(), url: file.getUrl(), bytes: dataLen };
}

/**
 * مرزِ دو اجرا که کنارِ موسیقی افتاده: بخشِ پیشین برمی‌گردد تا تلفیق رویش بیفتد (۹.۴۰).
 *
 * «فید شدنِ موسیقی … واقعاً هنوز افتضاحه … موسیقی داره پخش میشه یهو همه‌چیز قطع میشه و گوینده حرف میزنه.»
 * سنجیده روی درس‌نامهٔ ۷۴: «بخش ۱» فقط موسیقیِ آغاز بود (۱۸٫۰ ثانیه) و «بخش ۸» فقط موسیقیِ پایان، و مرزهای دیگرِ بخش‌ها
 * هم دقیقاً روی ۱۹۰٫۶۶ و ۳۶۰٫۷۳ — لبه‌های موسیقی. `buf` و `prevMusic` در هر اجرا از نو شروع می‌شدند، پس سرِ این چهار مرز
 * هیچ تلفیقی نبود: سکوتِ دیجیتال (‎−۲۷۰ دسی‌بل) در دو ثانیهٔ اولِ گفتار. و اجرای اول تقریباً همیشه کنارِ موسیقیِ آغاز تمام
 * می‌شود، چون وقتش صرفِ آماده‌کردنِ موسیقی شده. پس نه «گاهی»، که آغاز و پایانِ **هر** قسمت.
 *
 * ⇒ {file, b64, prevMusic, prevXf} یا null. فایل در `st.files` می‌مانَد تا جانشینش نوشته شود؛ اجرا اگر پیش از آن بمیرد،
 * حالتِ ذخیره‌شده همان قبلی است و اجرای بعد دوباره همین را می‌کند.
 */
function synthCarry_(st, chunks) {
  if (CFG.MUSIC_XFADE === false || !st || !Array.isArray(chunks)) return null;
  var i = Number(st.chunkIdx) || 0;
  var files = st.files || [];
  if (i <= 0 || i >= chunks.length || !files.length) return null;
  var a = !!(chunks[i - 1] && chunks[i - 1].pcm), b = !!(chunks[i] && chunks[i].pcm);
  if (a === b) return null;                       // دو گفتار: مرزِ بی‌موسیقی همان بُرشِ قدیم است و بی‌خطر
  var last = files[files.length - 1];
  if (!last || !last.id) return null;
  var bytes = DriveApp.getFileById(last.id).getBlob().getBytes();
  if (!bytes || bytes.length <= 54 + 6) return null;
  var b64 = alignB64_(Utilities.base64Encode(bytes.slice(54)));   // سرِ ۵۴ بایتیِ wavHeader54_
  if (!b64) return null;
  return { file: last, b64: b64, prevMusic: a, prevXf: Number(chunks[i - 1] && chunks[i - 1].xfade) || 0,
           prevXfOut: Number(chunks[i - 1] && chunks[i - 1].xfadeOut) || 0, prevXmOut: String((chunks[i - 1] && chunks[i - 1].xmodeOut) || '') };
}

/**
 * ساخت صدا به‌صورت «ادامه‌پذیر».
 * هر بخش به‌محض آماده‌شدن در درایو نوشته می‌شود، پس اگر اجرا به سقف شش دقیقه‌ای
 * Apps Script بخورد، هیچ کاری هدر نمی‌رود و اجرای بعدی دقیقاً از همان تکه ادامه می‌دهد.
 * @return {{done:boolean, chunkIdx:number, partNo:number, files:Array}}
 */
function synthesizeStep_(chunks, baseName, folder, startChunk, startPart, deadline, onPart, t0, carry) {
  var maxB64 = Math.floor(CFG.MAX_WAV_BYTES / 3) * 4;
  var buf = [], bufChars = 0, files = [];
  var partNo = startPart, i = startChunk;

  // وقتِ لازم برای «یک تکهٔ دیگر». یک فراخوانِ گفتارسازی می‌تواند بیش از یک
  // دقیقه طول بکشد، پس سنجیدنِ «آیا مهلت تمام شده؟» کافی نیست؛ باید پرسید
  // «آیا وقتِ تمام‌کردنِ تکهٔ بعدی هم هست؟». همین یک خط، فرقِ «ادامه در اجرای
  // بعد» با «Exceeded maximum execution time» است.
  var reserve = Number(CFG.TTS_RESERVE_MS) > 0 ? Number(CFG.TTS_RESERVE_MS) : 110000;
  // نوعِ آخرین تکه‌ای که واقعاً در بافر نشست — نه chunks[i-1]، چون تکه‌ای
  // که b64 خالی داد اصلاً اضافه نشده و مرزِ واقعی جای دیگری است.
  var prevMusic = null;
  // …و طولِ تلفیقی که آن تکه اعلام کرده بود. `chunks[i-1]` جوابِ درستی
  // نیست: تکه‌ای که b64ِ خالی داد اصلاً وارد بافر نشده، پس طولش هم مالِ
  // این اتصال نیست.
  var prevXf = 0;
  /* و خروجِ موسیقی، اگر جدا اعلام شده (۹.۸۴: بازهٔ بلندِ صاحبِ برنامه ⇒ «زیرِ گفتار»). */
  var prevXfOut = 0, prevXmOut = '';
  /* ══ مرزِ دو اجرا کنارِ موسیقی (۹.۴۰) ══ — `synthCarry_` بخشِ پیشین را برگردانده؛ همین‌جا ادامه‌اش می‌دهیم تا تلفیق
     رویش بیفتد. فایلِ کهنه فقط **پس از** نوشتنِ جانشینش به سطل می‌رود. */
  var carryOld = '';
  if (carry && carry.b64) {
    buf.push(carry.b64); bufChars = carry.b64.length;
    prevMusic = !!carry.prevMusic; prevXf = Number(carry.prevXf) || 0;
    prevXfOut = Number(carry.prevXfOut) || 0; prevXmOut = String(carry.prevXmOut || '');
    carryOld = carry.file && carry.file.id ? String(carry.file.id) : '';
  }
  var carryDrop = function () {
    if (!carryOld) return;
    try { DriveApp.getFileById(carryOld).setTrashed(true); } catch (eCd) {}
    carryOld = '';
  };
  /* ══ ثانیهٔ شروعِ هر تکه — رایگان، و همان چیزی که نبودش تصویر را از گفتار
     جدا کرده بود ══
     تا ۸.۰۰ هیچ‌جای این خط تولید نمی‌دانست کدام جمله در کدام ثانیه گفته
     می‌شود، پس تصویرها به‌تساوی روی مدت پخش می‌شدند و در یک سنجشِ واقعی پنج
     کارت از شش، متنی را نشان می‌دادند که ۱۱ تا ۸۰ ثانیه **قبل** گفته شده بود.
     این عدد از بایت‌هایی می‌آید که همین‌جا شمرده می‌شوند: نه فراخوانِ تازه،
     نه مدل، نه حدس. `t0` مجموعِ اجراهای پیشین است، چون این تابع از وسط
     ادامه می‌دهد و بی آن هر اجرا از صفر می‌شمرد. */
  var tAcc = Number(t0) || 0;
  var times = [];
  TTS_LB_DEADLINE_ = Number(deadline) || 0;   // ۸.۸۲: شنیدنِ دوباره فقط در ساختِ قسمت
  TTS_DEFER_OK_ = false; TTS_DEFERRED_ = false;
  /* ۲۳.۲: بلندیِ هر تکه. همراهِ هر بخش ذخیره می‌شود تا اجرای کشته‌شده کارنامه را نصفه نگذارد. فقط برای قسمت — «نمونه
     صدا»ی آزمونِ اتصال `onPart` ندارد. */
  var lvNote = speakLevelNote_(), lvFirst = startChunk === 0;
  var lvFlush = function (done) {
    if (!onPart) return;
    speakLevelSave_(baseName, lvNote, lvFirst, done);
    lvNote = speakLevelNote_(); lvFirst = false;
  };
  for (; i < chunks.length; i++) {
    // همیشه دست‌کم یک تکه در هر اجرا ساخته می‌شود، وگرنه اگر اجرا با وقتِ تمام‌شده
    // شروع شود، بی‌آنکه پیشرفتی بکند دوباره خودش را زمان‌بندی می‌کند و گیر می‌افتد.
    if (i > startChunk && new Date().getTime() > deadline - reserve) break;
    // دستورِ لحن فقط وقتی همراه می‌شود که لحن تازه باشد. تکهٔ دوم به بعدِ یک
    // بخش، متنِ خالی می‌گیرد؛ صدا از voiceConfig می‌آید نه از دستور، پس گوینده
    // همان است و فقط شانسِ «دستور را بخواند» از بین می‌رود.
    // تکهٔ موسیقی از پیش صدا دارد و به مدل فرستاده نمی‌شود — نه هزینه‌ای
    // دارد، نه شانسی برای اشتباه‌خواندن.
    var b64, moodK = '', moodHow = '', preSec = 0, gapIn = 0, gapEdge = 0, gapV = null;
    if (chunks[i] && chunks[i].pcm) {
      b64 = alignB64_(chunks[i].pcm);
    } else {
      runStage_('صدا: تکهٔ ' + (i + 1) + ' از ' + chunks.length);      // ۸.۸۵: کجا مُرد
      var withCue = ttsCueWanted_(chunks, i);
      /* تب همین لحظه می‌نشیند (۲۴.۰): آنچه در تکهٔ پیش آموخته یا کنار گذاشته شد از همین تکه اثر دارد. */
      var tx = chunks[i].raw != null ? applyPron_(chunks[i].raw) : chunks[i].text;
      TTS_DEFER_OK_ = i > startChunk;
      b64 = alignB64_(ttsChunk_(tx, chunks[i].style, chunks[i].voice, withCue, chunks[i].raw));
      TTS_DEFER_OK_ = false;
      if (TTS_DEFERRED_) {
        TTS_DEFERRED_ = false;
        logLine_('تکهٔ ' + (i + 1) + ' واژهٔ بدخوانده داشت و وقتِ ساختِ دوباره نبود؛ اجرای بعد از همین تکه آغاز می‌کند.');
        break;
      }
      /* بلندیِ یکنواخت (۲۳.۲) — روی خامِ گفتارساز، پیش از هر سکوت و سرعتی که پایین‌تر افزوده می‌شود. */
      b64 = speakLevelChunk_(b64, i, lvNote, deadline);
      /* ══ حالتِ این تکه رسید یا نه — از رویدادِ همین تکه (۸.۲۷، در قسمت از ۸.۴۰) ══
         دستور فقط وقتی رسیده که همراهِ همین تکه رفته و دور انداخته نشده باشد.
         تکهٔ دومِ یک حالت دستور نمی‌گیرد (`ttsCueWanted_`)، پس آن هم «نرسید» است.
         نرسید ⇒ سرعت در خودِ صدا (بلندی هرگز، ۸.۳۶)، وگرنه نشانهٔ پایانِ جمله
         که از قبل در متن نشسته، وگرنه «نشد» — و همین «چطور» ثبت می‌شود. */
      moodK = (chunks[i] && chunks[i].mood) ? String(chunks[i].mood) : '';
      if (b64 && moodK) {
        if (withCue && !TTS_CUE_DROPPED_) moodHow = 'دستور';
        else {
          var dz = null;
          try { dz = speakMoodDsp_(b64, moodK); } catch (eDz) { dz = null; }
          var dd = speakSpanDef_(moodK);
          if (dz) { b64 = alignB64_(dz); moodHow = 'صدا'; }
          else moodHow = (dd && dd.mark) ? 'نشانه' : 'نشد';
        }
      }
      /* ══ سبکِ مکثِ گوینده (۸.۴۱) ══
         مکث‌های درونِ تکه تا اندازهٔ او کشیده می‌شوند — **پیش** از سکوتِ «مکث»،
         وگرنه همان سکوت سرِ تکه می‌نشست و مرز شمرده می‌شد. بی کارت، `gaps`
         وجود ندارد و این خط هیچ کاری نمی‌کند. شکستش بی‌صداست ولی بی‌خطر:
         تکه همان تکهٔ گفتارساز می‌مانَد. */
      if (b64 && chunks[i] && chunks[i].gaps) {
        try {
          var gst = speakGapStretch_(b64, chunks[i].gaps, chunks[i].ns);
          if (gst) { b64 = gst.b64; gapIn = gst.add; gapV = [gst.v, gst.t]; }
        } catch (eGs) { gapIn = 0; }
      }
      /* «مکث» سکوتِ واقعی است پیش از جمله — به گفتارساز نمی‌رود، پس خواندنی نیست. */
      preSec = Number(chunks[i] && chunks[i].pre) || 0;
      if (b64 && preSec > 0) b64 = speakSilenceB64_(preSec) + b64;
      /* و مرزِ دو تکه: فقط میانِ دو گفتار در همان فایل. پس از موسیقی، تلفیق
         کارش را می‌کند؛ پس از «مکث»، سکوت از قبل بلندتر است. */
      else if (b64 && chunks[i] && chunks[i].gaps && chunks[i].gaps.edge > 0 &&
               buf.length && prevMusic === false) {
        try { gapEdge = speakGapEdge_(buf[buf.length - 1], b64, chunks[i].gaps.edge); }
        catch (eGe) { gapEdge = 0; }
        if (gapEdge > 0) b64 = speakSilenceB64_(gapEdge) + b64;
      }
    }
    if (!b64) continue;

    /* ── تلفیقِ لبه‌ها ──
     * جایی که یک طرف موسیقی/افکت است و طرفِ دیگر گفتار، دو ثانیهٔ آخرِ
     * یکی و دو ثانیهٔ اولِ دیگری روی هم می‌افتند: یکی محو می‌شود و دیگری
     * بالا می‌آید. اگر بافر تازه خالی شده باشد (مرزِ فایل) از این اتصال
     * می‌گذریم — دو فایلِ جدا را نمی‌شود در هم برد. */
    var curMusic = !!(chunks[i] && chunks[i].pcm);
    /* موسیقی → گفتار: سکوتِ آغازِ گفتار برداشته می‌شود (۹.۰۱). نمونهٔ چهارمِ قسمتِ ۷۲ سرِ ۵۷ ثانیه: موسیقی در
       نیم‌ثانیه از ‎−۲۷ به ‎−۷۶ دسی‌بل افتاد و بعد نیم‌ثانیه سکوت و بعد گوینده — تلفیق روی **سکوتِ** سرِ تکهٔ گفتار
       (مکثِ پیش از جمله + سکوتِ خودِ گفتارساز) افتاده بود، پس موسیقی زیرِ هیچ محو می‌شد و «یهو قطع» شنیده شد.
       پس از موسیقی مکث لازم نیست؛ خودِ موسیقی مکث است. */
    if (!curMusic && prevMusic === true && CFG.MUSIC_XFADE !== false) {
      try { b64 = pcmLeadTrim_(b64, Number(CFG.MUSIC_SPEECH_LEAD_SEC) || 0.12); } catch (eLt) {}
    }
    if (CFG.MUSIC_XFADE !== false && buf.length && prevMusic !== null &&
        prevMusic !== curMusic) {
      var xs = curMusic ? Number(chunks[i] && chunks[i].xfade) : (prevXfOut > 0 ? prevXfOut : prevXf);
      if (!(xs > 0)) xs = Number(CFG.MUSIC_XFADE_SEC) || 0;
      try {
        // شکلِ گذر به این بستگی دارد که کدام طرف موسیقی است — گفتار
        // هرگز مثل موسیقی محو نمی‌شود. تکهٔ موسیقی می‌تواند حالتِ خودش را
        // اعلام کند (xmode='outro' → بسترِ پایانی زیرِ آخرین جمله‌ها).
        var xm = curMusic ? String((chunks[i] && chunks[i].xmode) || '') : prevXmOut;
        var mix = pcmXfade_(buf[buf.length - 1], b64, xs, !curMusic, xm);
        if (mix) {
          bufChars += mix[0].length - buf[buf.length - 1].length;
          buf[buf.length - 1] = mix[0];
          b64 = mix[1];
        }
      } catch (eX) { logLine_('تلفیقِ لبه انجام نشد: ' + eX.message); }
    }
    prevMusic = curMusic;
    prevXf = Number(chunks[i] && chunks[i].xfade) || 0;
    prevXfOut = Number(chunks[i] && chunks[i].xfadeOut) || 0; prevXmOut = String((chunks[i] && chunks[i].xmodeOut) || '');

    if (bufChars + b64.length > maxB64 && buf.length) {
      var f = writeWavPart_(buf, baseName, partNo, folder);
      if (f) {
        files.push(f); partNo++;
        // پیشرفت را همین‌جا ذخیره کن. اگر اجرا وسط تکهٔ بعدی کشته شود، فقط همان
        // یک تکه از دست می‌رود، نه همهٔ بخش‌هایی که تا اینجا ساخته شده‌اند.
        if (onPart) onPart(files, i, partNo);
        lvFlush(false);
        carryDrop();
      }
      buf = []; bufChars = 0;
    }
    /* `k` (۸.۳۱): «t» گفتار، «m» موسیقی. بی آن، بازسازیِ بعدی نمی‌داند کدام
       زمان مالِ کدام تکهٔ متن است و باید با مدت‌ها حدس بزند (`lvAlignTimes_`). */
    var tEnt = { i: i, at: Math.round(tAcc * 100) / 100,
                 k: (chunks[i] && chunks[i].pcm) ? 'm' : 't' };
    /* `mo`/`h`/`p` (۸.۴۰): حالت، چطور نشست، و سکوتِ پیش از آن — شاهدِ کارنامه.
       `k` همان «t» می‌مانَد تا `lvAlignTimes_` تکه‌های متن را همان‌طور بشمارد. */
    if (moodK) { tEnt.mo = moodK; tEnt.h = moodHow; }
    if (preSec > 0) tEnt.p = preSec;
    /* `ms`/`ps` نشانیِ حالت و «مکث» در نقشه؛ `g` سکوتِ افزوده پیش از تکه و
       `gs` درونِ آن؛ `gv` قاب‌های گفتار/کل **پیش از** افزودن — شاهدِ «سهمِ
       گفتار» در برابرِ عددِ خودِ گوینده (۸.۴۱). `at` آغازِ سکوت است، پس
       گفتار در `at + p + g` می‌آید. */
    if (moodK && chunks[i].mref) tEnt.ms = chunks[i].mref;
    if (preSec > 0 && chunks[i].pref) tEnt.ps = chunks[i].pref;
    if (gapEdge > 0) tEnt.g = gapEdge;
    if (gapIn > 0) tEnt.gs = gapIn;
    if (gapV) tEnt.gv = gapV;
    times.push(tEnt);
    tAcc += b64Sec_(b64.length);
    buf.push(b64); bufChars += b64.length;
    Utilities.sleep(400);          // ملایمت با سهمیهٔ API
  }
  if (buf.length) {
    var g = writeWavPart_(buf, baseName, partNo, folder);
    if (g) { files.push(g); partNo++; if (onPart) onPart(files, i, partNo); carryDrop(); }
  }
  lvFlush(i >= chunks.length);
  TTS_LB_DEADLINE_ = 0;
  return { done: i >= chunks.length, chunkIdx: i, partNo: partNo, files: files,
           times: times, secs: Math.round(tAcc * 100) / 100 };
}

/**
 * چسباندن بخش‌های آمادهٔ WAV به یک فایل واحد.
 *
 * ترفند: هدرِ ما دقیقاً ۵۴ بایت است و ۵۴ مضربِ ۳ است، پس base64 آن دقیقاً
 * ۷۲ نویسه بی‌هیچ padding می‌شود. یعنی می‌توان کل فایل را با یک فراخوانیِ بومی
 * base64 کرد، ۷۲ نویسهٔ اول را برداشت، رشته‌ها را به هم چسباند و یک‌بار برگرداند.
 * این‌طور هیچ‌وقت میلیون‌ها بایت در جاوااسکریپت پیمایش نمی‌شود.
 * صحتش با ffmpeg سنجیده شده: صفر انحراف در طول و صفر خطای رمزگشایی.
 */
function mergeOne_(files, outName, folder) {
  if (!files || !files.length) return null;
  var chunks = [];
  for (var i = 0; i < files.length; i++) {
    var b64 = Utilities.base64Encode(DriveApp.getFileById(files[i].id).getBlob().getBytes());
    chunks.push(alignB64_(b64.substring(72)));      // ۷۲ نویسه = همان هدر ۵۴ بایتی
  }
  var joined = chunks.join('');
  var dataLen = (joined.length / 4) * 3;
  var head = Utilities.base64Encode(wavHeader54_(dataLen));
  var blob = Utilities.newBlob(Utilities.base64Decode(head + joined), 'audio/wav', outName + '.wav');
  var file = folder.createFile(blob);
  logLine_('فایل صوتی یکجا ساخته شد: «' + file.getName() + '» — ' +
           Math.round(dataLen / 1048576) + ' مگابایت.');
  return { id: file.getId(), name: file.getName(), url: file.getUrl(), bytes: dataLen };
}

/**
 * چسباندنِ بخش‌ها به «کم‌ترین شمارِ فایلِ ممکن» — نه لزوماً یک فایل.
 *
 * چرا یک فایل همیشه ممکن نیست: صدای خامِ بیست‌وچهار کیلوهرتز دقیقه‌ای حدود سه
 * مگابایت است و تلگرام فایلِ بزرگ‌تر از پنجاه مگابایت را نمی‌پذیرد. یعنی هر
 * قسمتِ بلندتر از حدود شانزده دقیقه در یک فایل جا نمی‌شود. تا امروز در این
 * حالت ادغام *کلاً* کنار می‌رفت و پنج تکهٔ سه‌دقیقه‌ای به تلگرام می‌رفت — همان
 * چیزی که دیدید. حالا همان قسمت دو فایلِ هشت‌دقیقه‌ای می‌شود: کم‌ترین تعدادی که
 * هم زیرِ سقف بماند و هم هیچ ثانیه‌ای از دست نرود.
 *
 * برمی‌گرداند: آرایه‌ای از فایل‌های «یکجا» (یک عضو در حالت عادی)، یا null.
 */
function mergeGroups_(files, baseName, folder) {
  runStage_('صدا: چسباندنِ فایل‌ها');
  var plan = planGroups_(files);
  if (!plan) return null;
  var out = [];
  for (var g = 0; g < plan.length; g++) {
    var one = mergeGroupOne_(files, plan, g, baseName, folder);
    if (one) out.push(one);
  }
  if (plan.length > 1) {
    logLine_('قسمت بلندتر از سقفِ یک فایل بود؛ در ' + plan.length +
             ' فایلِ یکجا چسبانده شد (به‌جای ' + files.length + ' تکهٔ کوتاه).');
  }
  return out.length ? out : null;
}

/**
 * نقشهٔ ادغام: بخش‌ها به کم‌ترین شمارِ گروهِ متوازن تقسیم می‌شوند و *شمارهٔ*
 * هر بخش برگردانده می‌شود، نه خودش.
 *
 * چرا شماره و نه خودِ شیء: از این نسخه ادغام گروه‌به‌گروه و در چند اجرا انجام
 * می‌شود، پس نقشه باید در PropertiesService ذخیره شود و بعد از یک اجرای
 * کشته‌شده دوباره خوانده شود. نقشهٔ عددی، هم کوچک است هم بی‌ابهام.
 *
 * برمی‌گرداند: [[0,1,2],[3,4]] یا null اگر ادغام بی‌معنی باشد.
 */
function planGroups_(files) {
  if (!files || files.length < 2) return null;
  var cap = Number(CFG.MERGE_MAX_BYTES) || 33000000;

  // حجم‌ها را یک بار پاک‌سازی می‌کنیم. یک عضوِ null یا یک bytesِ NaN نباید
  // کلِ نقشه را با استثنا زمین بزند؛ بدترین حالتش این است که آن بخش «صفر
  // بایت» حساب شود و همچنان سرِ جای خودش در ترتیب بماند.
  var b = [], total = 0, maxOne = 0;
  for (var t = 0; t < files.length; t++) {
    var x = Number(files[t] && files[t].bytes);
    if (!isFinite(x) || x < 0) x = 0;
    b.push(x); total += x; if (x > maxOne) maxOne = x;
  }

  // پرکردنِ ترتیبی تا سقفِ داده‌شده. کم‌ترین شمارِ گروهِ ممکن با همین به دست
  // می‌آید (برای تقسیمِ ترتیبی، حریصانه بهینه است).
  var packBy = function (limit) {
    var gs = [], cur = [], sum = 0;
    for (var i = 0; i < b.length; i++) {
      if (cur.length && sum + b[i] > limit) { gs.push(cur); cur = []; sum = 0; }
      cur.push(i); sum += b[i];
    }
    if (cur.length) gs.push(cur);
    return gs;
  };

  // ── گامِ ۱: کم‌ترین شمارِ فایل ──
  var need = packBy(cap).length;

  // ── گامِ ۲: متوازن‌ترین تقسیم *با همان شمار* ──
  // چرا این گام لازم شد: نسخهٔ قبل سقفِ هر گروه را از روی «بایتِ باقی‌مانده
  // تقسیم بر گروهِ باقی‌مانده» حدس می‌زد و آن حدس را بعد از هر گروه از نو
  // می‌ساخت. نتیجه‌اش در آزمونِ بیست‌هزار ترکیبِ واقعی: در ۱۳٪ موارد یک فایلِ
  // اضافه می‌ساخت (سه فایل، جایی که دو فایل جا می‌شد) و در ۱۲٪ موارد تقسیم
  // تا چهار برابر لنگ می‌شد. حالا کوچک‌ترین سقفی را پیدا می‌کنیم که هنوز
  // همان need گروه بدهد.
  var lo = 1, hi = cap, best = cap;
  while (lo <= hi) {
    var mid = Math.floor((lo + hi) / 2);
    if (packBy(mid).length <= need) { best = mid; hi = mid - 1; } else lo = mid + 1;
  }

  // ── گامِ ۳: پخشِ نرم درون همان سقف ──
  // «پر کن تا best» ته‌ماندهٔ تک‌عضوی می‌سازد (۳+۳+۳+۳+۱ به‌جای ۳+۳+۳+۲+۲).
  // گروهِ تک‌عضوی یعنی یک بخشِ خام که به‌عنوان «فایلِ کامل» فرستاده می‌شود؛
  // بهتر است اصلاً پیش نیاید.
  var groups = balancedPlan_(b, need, best, cap);
  if (!groups) groups = packBy(best);

  if (groups.length === 1 && groups[0].length < 2) return null;
  return groups;
}

/**
 * تقسیمِ ترتیبی به دقیقاً `need` گروه، با سقفِ سختِ `cap`، و توزیعِ تا حدِ
 * ممکن یکنواخت. اگر نتیجه به هر دلیل معتبر نبود null برمی‌گرداند تا
 * فراخوان به روشِ مطمئنِ «پر کن تا سقف» برگردد — هرگز یک نقشهٔ خرابِ
 * از-سقف-گذشته تحویل نمی‌دهد.
 */
function balancedPlan_(b, need, limit, cap) {
  var groups = [], i = 0, left = 0, leftG = need;
  for (var k = 0; k < b.length; k++) left += b[k];
  while (i < b.length && leftG > 0) {
    var target = Math.ceil(left / leftG);
    var mustLeave = leftG - 1;          // برای هر گروهِ بعدی دستِ کم یک بخش
    var cur = [], sum = 0;
    while (i < b.length) {
      if (b.length - i <= mustLeave) break;
      if (cur.length && sum + b[i] > limit) break;
      // نزدیک‌تر به هدف کدام است: با این بخش، یا بی آن؟
      if (cur.length && Math.abs(sum + b[i] - target) > Math.abs(sum - target)) break;
      cur.push(i); sum += b[i]; i++;
    }
    if (!cur.length) { cur.push(i); sum += b[i]; i++; }
    groups.push(cur); left -= sum; leftG--;
  }
  if (i < b.length) return null;                 // بخشی جا ماند
  if (groups.length !== need) return null;
  for (var g = 0; g < groups.length; g++) {
    var s = 0, single = groups[g].length === 1;
    for (var m = 0; m < groups[g].length; m++) s += b[groups[g][m]];
    // یک بخشِ تنها که خودش از سقف بزرگ‌تر است، ناگزیر است؛ غیر از آن، هیچ
    // گروهی حق ندارد از سقف بگذرد.
    if (s > cap && !single) return null;
  }
  return groups;
}

/** نامِ فایلِ یکجای گروهِ g. جدا شد تا پیش از ساختن هم بشود سراغش را گرفت. */
function mergeLabel_(baseName, g, count) {
  return count > 1 ? baseName + ' — یکجا ' + (g + 1) + ' از ' + count
                   : baseName + ' — کامل';
}

/** یک گروه از نقشه را می‌چسباند و رکوردِ فایلِ «یکجا» را برمی‌گرداند. */
function mergeGroupOne_(files, plan, g, baseName, folder) {
  var ids = plan[g] || [];
  var members = [];
  for (var k = 0; k < ids.length; k++) if (files[ids[k]]) members.push(files[ids[k]]);
  // نقشه‌ای که به بخشِ نبوده اشاره می‌کند یعنی حالتِ ذخیره‌شده خراب است. تا
  // دیروز این‌جا بی‌صدا هرچه بود چسبانده می‌شد و «موفق» گزارش می‌شد — یعنی
  // دقایقی از قسمت در سکوت گم می‌شد. حالا شکست می‌خورد تا ادغام کنار برود
  // و بخش‌ها سالم و جداگانه بروند.
  if (!members.length || members.length !== ids.length) return null;
  // گروهِ تک‌عضوی خودش یک فایلِ سالمِ کامل است؛ رونوشتِ بی‌فایده نمی‌سازیم.
  if (members.length === 1) {
    // reused یعنی «این فایلِ تازه‌ای نیست، خودِ همان بخش است» — اگر ادغام
    // نیمه‌کاره رها شود و نیم‌ساخته‌ها پاک شوند، این یکی نباید پاک شود.
    return { id: members[0].id, name: members[0].name, url: members[0].url,
             bytes: members[0].bytes, whole: true, reused: true,
             part: g + 1, parts: plan.length };
  }
  var label = mergeLabel_(baseName, g, plan.length);
  // اگر اجرای قبلی درست بعد از ساختنِ فایل و پیش از ذخیرهٔ پیشرفت کشته شده
  // باشد، یک فایلِ هم‌نام در پوشه مانده که در هیچ فهرستی نیست. بی این
  // پاک‌سازی، پوشهٔ قسمت دو «یکجا ۱ از ۲» می‌گرفت و یکی‌شان تا ابد یتیم می‌ماند.
  try {
    if (folder && typeof folder.getFilesByName === 'function') {
      var old = folder.getFilesByName(label + '.wav'), n = 0;
      while (old.hasNext()) { old.next().setTrashed(true); n++; }
      if (n) logLine_('فایلِ یکجای نیمه‌کارهٔ اجرای قبل پاک شد: «' + label + '».');
    }
  } catch (eOld) {}
  var m = mergeOne_(members, label, folder);
  if (!m) return null;
  m.whole = true; m.part = g + 1; m.parts = plan.length;
  return m;
}

/**
 * یک گامِ ادغام — مشترکِ برنامهٔ متنوع و درس‌نامه.
 *
 * ══ چرا این تابع هست ══
 *
 * صبحِ ۱۲ مرداد، برنامهٔ متنوع هفت بخشِ صوتی ساخت (روی‌هم ۴۱٫۷ مگابایت)، وارد
 * مرحلهٔ ادغام شد، و بعد هیچ. نه فایلِ یکجایی ساخته شد، نه پیامی رفت، نه حتی
 * یک سطر در سیاهه که بگوید چه شد. علتش این بود: کلِ ۴۱٫۷ مگابایت در *یک*
 * اجرا و *یک* رشتهٔ base64ِ پنجاه‌وپنج‌میلیون‌نویسه‌ای چسبانده می‌شد، و
 * Apps Script اجرا را وسطِ کار کشت. کشته‌شدن استثنا نمی‌دهد؛ پس نه catch
 * کاری می‌کرد، نه تریگرِ ادامه‌ای ساخته می‌شد.
 *
 * درمان سه لایه دارد:
 *   ۱. سقفِ هر فایلِ یکجا پایین آمد (به CFG.MERGE_MAX_BYTES نگاه کنید).
 *   ۲. در هر اجرا فقط *یک* گروه چسبانده می‌شود، نه همه؛ پس هر گروه مهلتِ
 *      کاملِ خودش را دارد و نقشهٔ ادغام بینِ اجراها ذخیره می‌ماند.
 *   ۳. تریگرِ ادامه *پیش از* کارِ سنگین مسلح می‌شود، نه بعدش. اگر اجرا وسطِ
 *      چسباندن کشته شود، تریگر سرِ جایش است و رشته پاره نمی‌شود.
 *
 * و اگر یک گروه دو بار پیاپی نیمه‌کاره ماند، کلِ ادغام کنار می‌رود و قسمت
 * تکه‌تکه فرستاده می‌شود: انتشار هرگز گروگانِ ادغام نمی‌ماند.
 *
 * برمی‌گرداند: { done, skipped } — done=false یعنی اجرای بعد ادامه می‌دهد.
 */
function mergeStep_(st, baseName, folder, deadline, pkey, sched, label) {
  var save = function () { props_().setProperty(pkey, JSON.stringify(st)); };
  var giveUp = function (why) {
    // فایل‌های یکجای نیم‌ساخته را جا نمی‌گذاریم؛ وگرنه در پوشهٔ قسمت
    // فایل‌هایی می‌مانند که در هیچ فهرستی نیستند.
    var made = st.mergeOut || [];
    // «کدام شناسه‌ها بخشِ اصلی‌اند» را از خودِ فهرستِ بخش‌ها می‌گیریم، نه فقط
    // از پرچمِ reused. اگر آن پرچم روزی در رفت‌وبرگشتِ JSON گم شود، این
    // پاک‌سازی صدای واقعیِ قسمت را پاک می‌کرد.
    var isPart = {};
    for (var p = 0; p < (st.files || []).length; p++) {
      if (st.files[p] && st.files[p].id) isPart[st.files[p].id] = 1;
    }
    for (var q = 0; q < made.length; q++) {
      if (!made[q] || !made[q].id || made[q].reused || isPart[made[q].id]) continue;
      try { DriveApp.getFileById(made[q].id).setTrashed(true); } catch (eT) {}
    }
    st.merged = null; st.mergePlan = null; st.mergeOut = []; st.mergeIdx = 0;
    st.mergeAt = -1; st.mergeTry = 0; st.mergeWaits = 0; st.mergeOff = true;
    save();
    logLine_(label + ': ادغام صدا کنار گذاشته شد (' + why + ')؛ بخش‌ها جداگانه فرستاده می‌شوند.');
    return { done: true, skipped: true };
  };

  // یک بار که ادغام کنار گذاشته شد، دیگر از نو نقشه کشیده نمی‌شود. بی این
  // نشانه، giveUp نقشه را پاک می‌کرد، مرحله هنوز 'merge' بود، و اجرای بعد
  // دوباره از صفر شروع می‌کرد — حلقه.
  if (st.mergeOff) { st.merged = null; return { done: true, skipped: true }; }

  if (!st.mergePlan) {
    var plan = null;
    try { plan = planGroups_(st.files); } catch (ePl) { plan = null; }
    if (!plan) { st.merged = null; save(); return { done: true }; }
    st.mergePlan = plan; st.mergeIdx = 0; st.mergeOut = [];
    if (plan.length > 1) {
      logLine_(label + ': قسمت بلندتر از سقفِ یک فایل است؛ در ' + plan.length +
               ' فایلِ یکجا چسبانده می‌شود (به‌جای ' + st.files.length + ' تکهٔ کوتاه).');
    }
  }
  if (st.mergeIdx >= st.mergePlan.length) {
    st.merged = (st.mergeOut && st.mergeOut.length) ? st.mergeOut : null;
    save();
    return { done: true };
  }

  var gi = st.mergeIdx;
  // شمارنده *پیش از* تلاش بالا می‌رود، چون کشته‌شدنِ اجرا هیچ فرصتی برای
  // ثبتِ شکست نمی‌دهد. اگر همین گروه بار دوم هم ناتمام ماند، بس است.
  if (Number(st.mergeAt) === gi) st.mergeTry = (Number(st.mergeTry) || 0) + 1;
  else { st.mergeAt = gi; st.mergeTry = 1; }
  if (Number(st.mergeTry) > 2) return giveUp('دو تلاشِ ناتمام روی فایلِ ' + (gi + 1));

  if (new Date().getTime() > deadline - (CFG.MERGE_RESERVE_MS || 150000)) {
    // این «تلاش» نبود، فقط وقتِ کم بود؛ پس به پای گروه نوشته نمی‌شود.
    st.mergeTry = Math.max(0, Number(st.mergeTry) - 1);
    st.mergeWaits = (Number(st.mergeWaits) || 0) + 1;
    save();
    if (st.mergeWaits > 3) return giveUp('وقتِ کافی نرسید');
    sched(30 * 1000);
    logLine_(label + ': ادغام صدا به اجرای بعد موکول شد (وقتِ این اجرا کم بود).');
    return { done: false };
  }
  save();
  // ── مسلح‌کردنِ تریگر پیش از کارِ سنگین ──
  try { sched(6 * 60 * 1000); } catch (eS) {}

  var one = null, why = '';
  runStage_('صدا: چسباندنِ گروهِ ' + (gi + 1));
  try { one = mergeGroupOne_(st.files, st.mergePlan, gi, baseName, folder); }
  catch (eM) { why = eM.message; }
  if (!one) {
    // ادغامِ نیمه‌کاره بدتر از بی‌ادغام است (اگر یکی از فایل‌های یکجا نباشد،
    // دقایقی از قسمت در ارسال گم می‌شود)، پس یا همه یا هیچ. ولی «هیچ» را با
    // یک خطای گذرا نمی‌پذیریم: یک تایم‌اوتِ درایو روی خواندنِ بیست مگابایت
    // چیزِ نادری نیست و نباید شنونده را به هفت تکهٔ کوتاه محکوم کند. همان
    // شمارندهٔ دو-تلاش این‌جا هم کار می‌کند.
    if (Number(st.mergeTry) >= 2) {
      return giveUp('چسباندنِ فایلِ ' + (gi + 1) + ' ناموفق' + (why ? ': ' + why : ''));
    }
    save();
    sched(60 * 1000);
    logLine_(label + ': چسباندنِ فایلِ ' + (gi + 1) + ' ناموفق' + (why ? ' (' + why + ')' : '') +
             '؛ یک بار دیگر تلاش می‌شود.');
    return { done: false };
  }

  st.mergeOut = (st.mergeOut || []).concat([one]);
  st.mergeIdx = gi + 1;
  // شمارنده‌ها با هر گروهِ موفق صفر می‌شوند. «مهلتِ کم» یک ویژگیِ اجراست نه
  // ویژگیِ قسمت؛ اگر بودجه‌اش بین گروه‌ها انباشته شود، چهارمین موکول‌کردن
  // سه فایلِ آمادهٔ هشتاد مگابایتی را دور می‌ریزد.
  st.mergeAt = -1; st.mergeTry = 0; st.mergeWaits = 0;
  save();
  if (st.mergeIdx < st.mergePlan.length) {
    sched(20 * 1000);
    logLine_(label + ': فایلِ یکجای ' + st.mergeIdx + ' از ' + st.mergePlan.length +
             ' ساخته شد؛ ادامه در اجرای بعد.');
    return { done: false };
  }
  st.merged = st.mergeOut.length ? st.mergeOut : null;
  save();
  return { done: true };
}

/** سازگاری با کدِ قدیم و آزمون‌ها: همان ادغامِ یک‌فایلی. */
function mergeParts_(files, baseName, folder) {
  var list = mergeGroups_(files, baseName, folder);
  return (list && list.length === 1) ? list[0] : (list || null);
}

/** فهرستِ فایل‌های «یکجا» را از حالتِ ذخیره‌شده بیرون می‌کشد — چه آرایه باشد چه
 *  یک شیءِ تنها (وضعیتِ نیمه‌تمامی که با نسخهٔ قبلی نوشته شده). */
function mergedList_(m) {
  if (!m) return [];
  if (Array.isArray(m)) return m.filter(function (x) { return x && x.url; });
  return m.url ? [m] : [];
}

function secondsOf_(bytes) { return Math.round(bytes / (CFG.SAMPLE_RATE * 2)); }
function mmss_(sec) {
  var m = Math.floor(sec / 60), s = sec % 60;
  return m + ':' + (s < 10 ? '0' : '') + s;
}

// -------------------------------------------------------------- انتخاب محتوا

/**
 * آمار سبک یک تب: فقط ستون‌های باریک (نوع، امتیاز، وضعیت استفاده) خوانده می‌شوند،
 * نه متن‌های بلند. بدون این کار، خواندن یک آرشیو ده‌هزارتایی حافظه را پر می‌کرد.
 */
/**
 * آستانهٔ ورود، وابسته به نوع. عکس بارِ متنیِ سبک‌تری دارد پس آستانهٔ کمتری
 * می‌خواهد؛ صدا و سند برعکس، متنِ بسیار غنی دارند و با آستانهٔ کامل سنجیده می‌شوند.
 */
function floorFor_(kind, base) {
  if (kind === 'عکس') return Math.min(base, CFG.MIN_PRIORITY_PHOTO);
  return base;
}

function tabStats_(hub, title, minScore, wantUsed) {
  var sh = hub.getSheetByName(title);
  if (!sh || sh.getLastRow() < 2) return { sheet: null, rows: [] };
  var n = sh.getLastRow() - 1;
  var head = sh.getRange(2, COL.KIND, n, 2).getValues();      // نوع، تاریخ منبع
  // امتیاز، لینک، قسمت، تاریخ استفاده، وضعیت لینک، رد در گزینش، تاریخ افزوده‌شدن
  var meta = sh.getRange(2, COL.SCORE, n, COL.REFS - COL.SCORE + 1).getValues();
  var IX_USED = COL.USED_EP - COL.SCORE, IX_REJ = COL.REJECT - COL.SCORE,
      IX_ADD = COL.ADDED - COL.SCORE, IX_REF = COL.REFS - COL.SCORE;
  var now = new Date().getTime();
  var rows = [];
  for (var i = 0; i < n; i++) {
    var score = Number(meta[i][0]) || 0;
    var isUsed = !!meta[i][IX_USED];
    if (wantUsed) {
      // فهرست ارجاع: فقط آیتم‌های استفاده‌شده‌ای که زیادی ارجاع نخورده‌اند
      if (!isUsed) continue;
      if ((Number(meta[i][IX_REF]) || 0) >= CFG.MAX_REFS_PER_ITEM) continue;
    } else {
      if (isUsed) continue;                                   // قبلاً استفاده شده
      if ((Number(meta[i][IX_REJ]) || 0) >= CFG.MAX_REJECTIONS) continue;  // چند بار رد شده
    }
    if (score < floorFor_(head[i][0], minScore)) continue;
    // ردیف‌هایی که با نسخه‌های قبلی افزوده شده‌اند ستون «تاریخ افزوده‌شدن» ندارند؛
    // برای آن‌ها تاریخِ پردازشِ منبع ملاک تازگی است.
    var when = parseWhen_(meta[i][IX_ADD]);
    if (isNaN(when)) when = parseWhen_(head[i][1]);
    var ageDays = isNaN(when) ? 9999 : Math.max(0, (now - when) / 86400000);
    rows.push({ row: i + 2, kind: head[i][0], score: score, ageDays: ageDays,
                fresh: ageDays <= CFG.FRESH_WINDOW_DAYS, used: isUsed,
                refs: Number(meta[i][IX_REF]) || 0 });
  }
  return { sheet: sh, rows: rows };
}

/** واکشی کامل فقط ردیف‌های انتخاب‌شده (نه کل تب) */
function fetchRows_(sh, title, rowNums) {
  var out = [];
  for (var i = 0; i < rowNums.length; i++) {
    var v = sh.getRange(rowNums[i], 1, 1, HUB_HEADERS.length).getValues()[0];
    if (!v[COL.ID - 1]) continue;
    out.push({
      row: rowNums[i], cat: title, id: v[COL.ID - 1], kind: v[COL.KIND - 1],
      date: v[COL.DATE - 1], sub: v[COL.SUB - 1], topic: v[COL.TOPIC - 1],
      msg: v[COL.MSG - 1], summary: v[COL.SUMMARY - 1], body: v[COL.BODY - 1],
      vibe: v[COL.VIBE - 1], score: Number(v[COL.SCORE - 1]) || 0,
      link: v[COL.LINK - 1], used: v[COL.USED_EP - 1], flag: v[COL.FLAG - 1],
      refs: Number(v[COL.REFS - 1]) || 0, parts: v[COL.PARTS - 1] || ''
    });
  }
  return out;
}

/** خواندن داشبورد به‌عنوان فهرست کاری (چهارده ردیف، نه چهل‌ودو هزار) */
function readIndex_(hub) {
  var sh = hub.getSheetByName(CFG.TAB_INDEX);
  if (!sh || sh.getLastRow() < 3) return null;
  var vals = sh.getRange(2, 1, sh.getLastRow() - 1, INDEX_HEADERS.length).getValues();
  // فقط نام‌های واقعیِ دسته پذیرفته می‌شوند. ردیف «جمع کل» و سطرِ مُهرِ زمانی که
  // پایین داشبورد نوشته می‌شود، وگرنه به‌عنوان دستهٔ جعلی وارد گزارش وضعیت می‌شدند.
  var valid = {};
  for (var t2 = 0; t2 < TAXONOMY.length; t2++) valid[TAXONOMY[t2].title] = true;
  valid[MISC_TITLE] = true;

  var rows = [];
  for (var i = 0; i < vals.length; i++) {
    var name = String(vals[i][IX.CAT] || '').trim();
    if (!name || !valid[name]) continue;
    rows.push({
      name: name,
      elig: Number(vals[i][IX.ELIG]) || 0,
      fresh: Number(vals[i][IX.FRESH]) || 0,
      nV: Number(vals[i][IX.V]) || 0,
      nP: Number(vals[i][IX.P]) || 0,
      nA: Number(vals[i][IX.A]) || 0,
      nD: Number(vals[i][IX.D]) || 0,
      used: Number(vals[i][IX.USED]) || 0,       // ۱۱.۳: برای پنلِ دسته‌های تخته
      left: Number(vals[i][IX.LEFT]) || 0
    });
  }
  return rows.length ? rows : null;
}

/**
 * فهرست نامزدها را با دو سهمیه می‌سازد: تازه در برابر انباشته، و ویدیو در برابر عکس.
 * سهمیهٔ نوع لازم است چون ویدیوها ذاتاً امتیاز بالاتری می‌گیرند (متن گفتار بلندتر
 * دارند و شش امتیاز پاداش نوع)، پس انتخاب صرفاً بر پایهٔ امتیاز، فهرستی تقریباً
 * تماماً ویدیویی می‌سازد و تضمین تلفیق چیزی برای برداشتن پیدا نمی‌کند.
 */
function buildCandidates_(rows) {
  var byScore = function (a, b) { return b.score - a.score; };
  var pool = {}, k, i;
  for (i = 0; i < KINDS.length; i++) pool[KINDS[i]] = [];
  for (i = 0; i < rows.length; i++) {
    k = rows[i].kind;
    if (!pool[k]) k = 'عکس';                       // نوعِ ناشناخته
    pool[k].push(rows[i]);
  }
  for (i = 0; i < KINDS.length; i++) pool[KINDS[i]].sort(byScore);

  var N = CFG.CANDIDATES;

  // درون هر نوع، سهم تازه‌ها رعایت می‌شود؛ کمبودِ یکی از تازه یا انباشته
  // از همان نوع جبران می‌شود، نه از نوع دیگر — وگرنه سهمیهٔ نوع می‌شکند.
  function pickType(list, want, skip) {
    if (want <= 0 || !list.length) return [];
    var fresh = [], old = [];
    for (var z = skip || 0; z < list.length; z++) (list[z].fresh ? fresh : old).push(list[z]);
    var wf = Math.min(fresh.length, Math.round(want * CFG.FRESH_SHARE));
    var sel = fresh.slice(0, wf);
    sel = sel.concat(old.slice(0, want - sel.length));
    if (sel.length < want) sel = sel.concat(fresh.slice(wf, wf + (want - sel.length)));
    return sel;
  }

  // سهمیهٔ اولیه از KIND_SHARE، بعد بازتوزیعِ کمبود میان نوع‌هایی که ذخیره دارند
  var want = {}, took = {}, taken = {}, total = 0;
  for (i = 0; i < KINDS.length; i++) {
    k = KINDS[i];
    want[k] = Math.round(N * (CFG.KIND_SHARE[k] || 0));
    took[k] = pickType(pool[k], want[k], 0);
    taken[k] = took[k].length;
    total += took[k].length;
  }
  // کمبود را بین نوع‌های دارا پخش کن (چند دور، چون هر دور ممکن است ته بکشد)
  for (var round = 0; round < KINDS.length && total < N; round++) {
    var gap = N - total, moved = 0;
    for (i = 0; i < KINDS.length && gap > 0; i++) {
      k = KINDS[i];
      var spare = pool[k].length - taken[k];
      if (spare <= 0) continue;
      var add = pickType(pool[k], Math.min(spare, gap), taken[k]);
      took[k] = took[k].concat(add);
      taken[k] += add.length; total += add.length; gap -= add.length; moved += add.length;
    }
    if (!moved) break;
  }

  // درهم‌بافتن نوع‌ها تا سردبیر به‌خاطر ترتیب سوگیری نکند
  var mixed = [], idx = {}, remaining = true;
  for (i = 0; i < KINDS.length; i++) idx[KINDS[i]] = 0;
  while (remaining) {
    remaining = false;
    for (i = 0; i < KINDS.length; i++) {
      k = KINDS[i];
      if (idx[k] < took[k].length) { mixed.push(took[k][idx[k]++]); remaining = true; }
    }
  }
  return mixed;
}

/* ══ درِ دروازهٔ منبعِ «از همه جا» (۱۳.۴، بخشِ ۳۷) ══ وابستگیِ رو به جلو، پس پشتِ typeof و try: بارگذارِ آزمونی که بخشِ ۳۷ را
   ندارد نباید ReferenceError بخورد. شکستِ دروازه ⇒ همه «بی‌مجموعه»، یعنی فقط با «بله»ی داور — نه «همه مجاز». */
function vgApply_(hub, items, where) {
  if (CFG.VG_ON === false || typeof vgFilter_ !== 'function') return items || [];
  try { return vgFilter_(hub, items || [], where); }
  catch (e) {
    logLine_('دروازهٔ منبع نشد (' + where + '): ' + e.message + ' — همه فقط با داور.');
    (items || []).forEach(function (x) { if (x) x.vgLoose = true; });
    return items || [];
  }
}
function vgSkipNow_() { try { return typeof vgSkipToday_ === 'function' ? vgSkipToday_() : []; } catch (e) { return []; } }

/**
 * انتخاب دسته. رتبه‌بندی از روی داشبورد انجام می‌شود و فقط تبِ برنده کامل خوانده
 * می‌شود — وگرنه پیش از تولید هر قسمت باید کل آرشیو اسکن می‌شد.
 */
function pickCategory_(hub) {
  var recent = (props_().getProperty(PK.LAST_CATS) || '').split('|').filter(String);
  var idx = readIndex_(hub);
  if (!idx) { rebuildIndex_(hub); idx = readIndex_(hub); }
  if (!idx) return null;

  var ranked = [];
  for (var i = 0; i < idx.length; i++) {
    var r = idx[i];
    if (r.name === 'بایگانی فنی و اسکرین‌شات') continue;   // ارزش تحریریه‌ای ندارد
    if (r.elig < 5) continue;
    var penalty = recent.indexOf(r.name);
    // سهم انباشته سقف دارد تا دستهٔ بزرگ صرفاً به‌خاطر بزرگی همیشه برنده نشود
    var s = Math.min(r.elig, 300) + r.fresh * 8 - (penalty === -1 ? 0 : (penalty + 1) * 60);
    ranked.push({ name: r.name, s: s });
  }
  ranked.sort(function (a, b) { return b.s - a.s; });
  if (!ranked.length) {
    for (var f = 0; f < idx.length; f++) if (idx[f].elig >= 3) ranked.push({ name: idx[f].name, s: 0 });
  }
  if (!ranked.length) return null;

  /* ══ قفلِ دسته‌های علمی (۱۱.۰) ══ بی چرخش: ترتیبِ `CAT_LOCK` همان ترتیبِ رفتن است و جریمهٔ «اخیراً» این‌جا معنا ندارد.
     دسته‌های قفل همه امتحان می‌شوند (نه فقط سه‌تای اول)، پس دستهٔ بعدی فقط وقتی می‌آید که قبلی واقعاً قسمت نمی‌سازد. */
  var lock = catLockOrder_(idx);
  if (lock.length) {
    var lockRes = pickCategoryFrom_(hub, lock, true);
    if (lockRes) {
      catLockNote_(lockRes.title, lockRes.title === lock[0].name ? '' :
                   '«' + lock[0].name + '» دیگر محتوای کافی نداشت؛ دستهٔ علمیِ بعدی');
      return lockRes;
    }
    /* ۱۷.۱ — تصمیمِ صاحبِ کانال: وقتی هیچ دستهٔ علمیِ تنها چهار نامزد ندارد، دسته‌های علمی با هم یک قسمت می‌سازند — فقط
       دسته‌های قفل، و هر نامزد از همان دروازهٔ منبع (نویسندگی/زبان‌آموزی بیرون). پیش از افتادن به رتبه‌بندیِ همهٔ دسته‌ها. */
    if (CFG.VG_SCI_COMBINE !== false) {
      var comb = null;
      try { comb = sciCombine_(hub, lock); } catch (eCb) { logLine_('ترکیبِ دسته‌های علمی نشد: ' + eCb.message); }
      if (comb) {
        catLockNote_(comb.title, 'هیچ دستهٔ علمیِ تنها چهار نامزد نداشت؛ ترکیبِ ' + comb.members.join('، '));
        return comb;
      }
    }
    catLockNote_('', 'هیچ دستهٔ علمی محتوای کافی نداشت — این قسمت از رتبه‌بندیِ همهٔ دسته‌ها');
    logLine_('قفلِ دسته: دسته‌های علمی (' + lock.map(function (x) { return x.name; }).join('، ') +
             ') هیچ‌کدام قسمت نمی‌سازند؛ رتبه‌بندیِ عادی.');
  }
  return pickCategoryFrom_(hub, ranked, false);
}

/** کلیدِ «امروز کنار» برای ترکیب — جدا از نامِ هر دسته، تا ترکیبی که امروز نساخت دوباره امتحان نشود. */
var SCI_COMBINE_KEY = 'ترکیبِ دسته‌های علمی';

/**
 * ۱۷.۱ — نامزدهای همهٔ دسته‌های علمیِ قفل، هر کدام از همان دروازهٔ منبع، با هم. ⇒ همان شکلِ `pickCategoryFrom_` یا null.
 * `title` نامِ واقعیِ دسته‌ای است که بیشترین نامزد را داد (هر جای پایین‌دست که با نامِ دسته کار می‌کند، نامِ واقعی ببیند)؛
 * `combined`/`members` می‌گویند که ترکیب است. هر آیتم `cat`ِ خودش را دارد، پس «استفاده‌شده» در تبِ خودش می‌نشیند.
 */
function sciCombine_(hub, lock) {
  if (vgSkipNow_().indexOf(SCI_COMBINE_KEY) !== -1) return null;
  var items = [], members = [], counts = {}, fresh = 0, firstSt = null;
  for (var i = 0; i < (lock || []).length; i++) {
    var name = lock[i].name;
    try {
      var st = tabStats_(hub, name, CFG.MIN_PRIORITY);
      if (!st.rows.length) continue;
      for (var z = 0; z < st.rows.length; z++) if (st.rows[z].fresh) fresh++;
      var got = vgApply_(hub, fetchRows_(st.sheet, name, buildCandidates_(st.rows).map(function (x) { return x.row; })), '«' + name + '»');
      if (!got.length) continue;
      if (!firstSt) firstSt = st;
      items = items.concat(got); counts[name] = got.length; members.push(name + ' (' + got.length + ')');
    } catch (e) { logLine_('ترکیبِ علمی: «' + name + '» خوانده نشد — ' + e.message); }
  }
  items = dedupeById_(items);
  var min = Math.max(1, Number(CFG.VG_SCI_COMBINE_MIN) || 4);
  if (items.length < min || members.length < 2) {
    logLine_('ترکیبِ دسته‌های علمی: ' + items.length + ' نامزد از ' + members.length + ' دسته — کافی نبود.');
    return null;
  }
  var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })[0];
  logLine_('ترکیبِ دسته‌های علمی: ' + items.length + ' نامزد از ' + members.join('، ') + '.');
  return { title: top, stats: firstSt, items: items, refs: [], freshCount: fresh, others: [],
           combined: true, members: members };
}

/** ترتیبِ قفل (۱۱.۰): فقط دسته‌هایی از `CAT_LOCK` که در داشبورد هستند و دست‌کم ۵ ردیفِ واجد دارند. خاموش ⇒ []. */
function catLockOrder_(idx) {
  if (!catLockOn_()) return [];
  var want = catLockList_(), out = [];
  for (var w = 0; w < want.length; w++) {
    for (var i = 0; i < (idx || []).length; i++) {
      if (String(idx[i].name) === String(want[w]) && Number(idx[i].elig) >= 5) { out.push({ name: idx[i].name, s: 0 }); break; }
    }
  }
  return out;
}

/**
 * فهرستِ زندهٔ قفل (۱۱.۳) — «هر تیک باید واقعاً روی روند اثر بگذارد». تیک‌های پنلِ «دسته‌های از همه جا» در تختهٔ مجموعه‌ها
 * در `PK.CAT_LOCK_UI` می‌نشینند و این‌جا بر `CFG.CAT_LOCK` مقدم‌اند؛ هیچ تیکی ثبت نشده ⇒ همان پیکربندی. یک در برای خواندن،
 * که هم `pickCategory_` و هم پنل و هم خطِ روزانه از آن می‌خوانند — دو نسخه یعنی پنلی که چیزی نشان می‌دهد و موتوری که
 * کارِ دیگری می‌کند.
 */
function catLockUi_() {
  try { var u = JSON.parse(props_().getProperty(PK.CAT_LOCK_UI) || 'null'); return (u && Array.isArray(u.list)) ? u : null; }
  catch (e) { return null; }
}
function catLockList_() { var u = catLockUi_(); return u ? u.list.slice() : (CFG.CAT_LOCK || []).slice(); }
function catLockOn_() { var u = catLockUi_(); return u && typeof u.on === 'boolean' ? u.on : CFG.CAT_LOCK_ON !== false; }

/** ذخیرهٔ پنل (۱۱.۳): فقط نام‌های واقعیِ دسته، به همان ترتیبِ تیک‌خورده. ⇒ {on, list, dropped[]} */
function catLockSave_(on, list) {
  var valid = {};
  for (var t = 0; t < TAXONOMY.length; t++) valid[TAXONOMY[t].title] = true;
  valid[MISC_TITLE] = true;
  var out = [], dropped = [];
  (list || []).forEach(function (n) {
    n = String(n || '').trim();
    if (!n) return;
    if (!valid[n]) { dropped.push(n); return; }
    if (out.indexOf(n) === -1) out.push(n);
  });
  var rec = { on: !!on && out.length > 0, list: out, at: nowStr_() };
  props_().setProperty(PK.CAT_LOCK_UI, JSON.stringify(rec));
  return { on: rec.on, list: out, dropped: dropped, note: on && !out.length ? 'هیچ دسته‌ای تیک نخورد؛ قفل خاموش شد (چرخشِ عادی)' : '' };
}

/** تصمیمِ قفل برای خطِ روزانه (بی هاب). */
function catLockNote_(cat, why) {
  try { props_().setProperty(PK.CAT_LOCK_LAST, JSON.stringify({ cat: String(cat || ''), why: String(why || ''), at: nowStr_() })); } catch (e) {}
}

/**
 * ══ گزارشِ ماهانهٔ ذخیرهٔ علمی (۲۰.۶) ══
 * ۵ دسامبر «از همه جا» ساخته نشد: «علمی و آموزشی» پس از دروازه و داور ۳ آیتمِ پذیرفتنی داشت و کف ۴ است، و سه دستهٔ علمیِ دیگر هم
 * صفر. هیچ‌جا گفته نمی‌شد ذخیره رو به پایان است تا صاحبِ برنامه منبعِ تازه بدهد. ⇒ برای هر دستهٔ قفل (همان `catLockList_`)
 * شمارِ آیتمِ استفاده‌نشده و تازه، و برآوردِ «چند هفته» با شمارِ روزهای بازِ تقویمِ «از همه جا». شمار پیش از دروازه و داور است،
 * پس سقفِ خوش‌بینانه است و این را خودِ خط می‌گوید. فقط شیت‌های هاب خوانده می‌شود — هیچ فراخوانِ مدلی.
 */
function sciStock_(hub) {
  hub = hub || getHub_();
  var per = Number(CFG.SCI_ITEMS_PER_EP) || 6, days = 7;
  try {
    if (typeof calRowVals_ === 'function') {      // بخشِ ۲۵؛ وابستگیِ رو‌به‌جلو پشتِ try
      var v = calRowVals_(hub, 'variety');
      if (v) {
        if (!calOn_(v[CC.ON - 1])) days = 0;
        else { var set = calDaySet_(v[CC.DAYS - 1]); days = set ? Object.keys(set).length : 7; }
      }
    }
  } catch (eCal) { days = 7; }
  var cats = [], total = 0;
  catLockList_().forEach(function (cat) {
    var st = { rows: [] };
    try { st = tabStats_(hub, cat, CFG.MIN_PRIORITY); } catch (e) {}
    var fresh = 0;
    for (var i = 0; i < st.rows.length; i++) if (st.rows[i].fresh) fresh++;
    cats.push({ cat: cat, unused: st.rows.length, fresh: fresh });
    total += st.rows.length;
  });
  /* ۲۰.۷: نخستین گزارش (۷ دسامبر) «حداکثر ~۸۹۸ هفته» گفت — از ۱۰٬۷۸۵ ردیفِ استفاده‌نشده. آن عدد دروغ نبود ولی به هیچ تصمیمی نمی‌خورد:
     ۵ دسامبر با همین بایگانی قسمت ساخته نشد، چون تولید از ۵۴ نامزدِ برتر می‌چیند و داور بیشترشان را رد کرد. پرسشِ صاحبِ برنامه
     «منبعِ تازه بدهم یا نه» است، و جوابش **ورودیِ تازه در برابرِ مصرف** است: «تازه» یعنی در FRESH_WINDOW_DAYS روزِ اخیر آمده. */
  var perWeek = days * per;
  var fresh = 0;
  cats.forEach(function (c) { fresh += c.fresh; });
  var win = Number(CFG.FRESH_WINDOW_DAYS) || 21;
  var inWeek = Math.round(fresh * 7 / win);
  var low = perWeek > 0 && inWeek < perWeek;
  var weeks = null;
  var line = (low ? '⚠️ ' : '') + '🔬 منابعِ علمیِ «از همه جا»: ورودیِ تازه ~' + inWeek + ' آیتم در هفته (' + fresh + ' در ' + win +
    ' روزِ اخیر) در برابرِ مصرفِ ~' + perWeek + ' (' + days + ' روزِ تولید × ' + per + ') — ' +
    cats.map(function (c) { return '«' + c.cat + '» تازه ' + c.fresh; }).join(' · ') +
    '؛ بایگانیِ استفاده‌نشده ' + total + ' (قدیمی‌تر؛ داور بیشترِ آن‌ها را برای قسمت نمی‌پذیرد).' +
    (perWeek === 0 ? ' تقویمِ «از همه جا» خاموش است.' : low ? ' ورودی از مصرف کمتر است — منبعِ علمیِ تازه به شیت‌های منبع برسد.' : ' ورودی از مصرف بیشتر است.');
  /* ۲۱.۸: شمارِ بالا **پیش از** دروازهٔ منبع است و ۱۶ و ۱۹ دسامبر «ورودی بیشتر» گفت در حالی که هیچ دسته‌ای قسمت نساخت.
     عددِ تعیین‌کننده آن است که پس از سردبیر و داور ماند (کمتر از ۴ ⇒ قسمت نیست) — آخرین تلاشِ هر دسته. */
  var post = null;
  try { post = JSON.parse(props_().getProperty(PK.VG_POST) || 'null'); } catch (ePo) { post = null; }
  if (post && Object.keys(post).length) {
    var pk = Object.keys(post), short = pk.filter(function (k) { return (Number(post[k].n) || 0) < 4; });
    line += ' پس از دروازه (آخرین تلاش): ' + pk.map(function (k) { return '«' + k + '» ' + post[k].n + ' (' + String(post[k].at).slice(0, 10) + ')'; }).join(' · ') +
            (short.length === pk.length ? ' — ⚠️ هیچ دسته‌ای به ۴ عضو نرسید.' : '.');
    if (short.length === pk.length) low = true;
  }
  if (low && line.indexOf('⚠️') !== 0) line = '⚠️ ' + line;
  return { at: nowStr_(), month: Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM'), basis: 'inflow',
           cats: cats, total: total, fresh: fresh, inWeek: inWeek, days: days, perWeek: perWeek, weeks: weeks, low: low, line: line, post: post };
}

/** شبانه، ماهی یک بار (و بارِ اول پس از نصب): گزارش در ایمیلِ ۱۰ صبح و `_STATUS.sciStock`. ⇒ گزارش یا null */
function sciStockMonthly_(hub) {
  var month = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM');
  var prev = null;
  try { prev = JSON.parse(props_().getProperty(PK.SCI_STOCK) || 'null'); } catch (e) { prev = null; }
  /* ۲۱.۸: ایمیل ماهی یک بار، ولی عدد هفته‌ای یک بار تازه می‌شود — `_STATUS.sciStock` از ۸ تا ۱۹ دسامبر یازده روز کهنه ماند. */
  if (prev && prev.month === month && prev.basis === 'inflow') {
    var ageD = (Date.now() - new Date(String(prev.at || '').replace(' ', 'T')).getTime()) / 86400000;
    if (!(ageD >= (Number(CFG.SCI_STOCK_REFRESH_DAYS) || 7))) return null;
    var rr = sciStock_(hub);
    props_().setProperty(PK.SCI_STOCK, JSON.stringify(rr));
    return rr;
  }
  var r = sciStock_(hub);
  props_().setProperty(PK.SCI_STOCK, JSON.stringify(r));
  var queued = mailQueue_('sci-stock', 'ذخیرهٔ منابعِ علمی — ' + month, r.line);
  if (!queued) logLine_('گزارشِ ذخیرهٔ علمی در صفِ ایمیل ننشست: ' + r.line);
  return r;
}

/** آخرین گزارشِ ذخیره، بی خواندنِ شیت — برای _STATUS. */
function sciStockLast_() {
  try { return JSON.parse(props_().getProperty(PK.SCI_STOCK) || 'null'); } catch (e) { return null; }
}

/** خطِ روزانهٔ قفل — همیشه، حتی وقتی همه‌چیز سرِ جایش است (سکوت با «قفل کار نکرد» یکی است). */
function catLockLine_() {
  if (!catLockOn_()) return '📚 قفلِ دسته‌های علمی: خاموش' + (catLockUi_() ? ' (از تختهٔ مجموعه‌ها)' : ' (CAT_LOCK_ON)') + ' — چرخشِ عادی میانِ همهٔ دسته‌ها.';
  var r = null;
  try { r = JSON.parse(props_().getProperty(PK.CAT_LOCK_LAST) || 'null'); } catch (e) { r = null; }
  var head = '📚 قفلِ دسته‌های علمی: روشن (به ترتیب: ' + catLockList_().join(' ← ') + (catLockUi_() ? ' — از تختهٔ مجموعه‌ها' : '') + ')';
  if (!r) return head + ' — هنوز قسمتی با آن ساخته نشده.';
  return head + ' — آخرین قسمت (' + r.at + '): ' + (r.cat ? '«' + r.cat + '»' : 'بیرون از قفل') + (r.why ? ' · ' + r.why : '') + '.';
}

/**
 * از فهرستِ رتبه‌بندی‌شده، نخستین دسته‌ای که قسمت می‌سازد. `all` ⇒ همهٔ فهرست امتحان می‌شود (قفل)؛ وگرنه سه‌تای اول،
 * با جابه‌جاییِ تلفیق (۸.۷۲) — همان رفتارِ پیش از ۱۱.۰.
 */
function pickCategoryFrom_(hub, ranked, all) {

  /* ══ تلفیق از همان انتخابِ دسته (۸.۷۲) ══
     قسمتِ ۶۹ (۱۱ اکتبر) ۱۲ عکس و صفر ویدیو بود: دستهٔ برنده ویدیوی استفاده‌نشده نداشت
     (تحلیلگرِ ویدیو از ۲۳ سپتامبر ردیفِ تازه ننوشته) و `enforceMix_` فقط از همان دسته
     می‌تواند پر کند. پس دستهٔ برنده‌ای که فقط یک نوع دارد، جایش را به نفرِ بعدیِ سه‌تای
     اول می‌دهد اگر او تلفیق دارد؛ اگر هیچ‌کدام نداشت، همان برنده می‌ماند. */
  var mixOk = function (rows) {
    var c = {};
    for (var q = 0; q < rows.length; q++) { var kk = String(rows[q].kind || ''); c[kk] = (c[kk] || 0) + 1; }
    var kinds = 0;
    for (var kq in c) if (Object.prototype.hasOwnProperty.call(c, kq) && c[kq] >= 3) kinds++;
    return kinds >= 2;
  };
  var order = [], firstSt = null;
  for (var t0 = 0; t0 < (all ? ranked.length : Math.min(3, ranked.length)); t0++) order.push(t0);
  var stCache = {};
  /* قفل (۱۱.۰): جابه‌جاییِ تلفیق نه — «فقط وقتی منابعِ علمی تمام شد به دستهٔ بعدی». */
  if (!all && CFG.CAT_PREFER_MIX !== false && order.length > 1) {
    var s0 = tabStats_(hub, ranked[0].name, CFG.MIN_PRIORITY);
    stCache[0] = s0;
    if (s0.rows.length >= 5 && !mixOk(s0.rows)) {
      for (var t1 = 1; t1 < order.length; t1++) {
        var s1 = tabStats_(hub, ranked[t1].name, CFG.MIN_PRIORITY);
        stCache[t1] = s1;
        if (s1.rows.length >= 5 && mixOk(s1.rows)) {
          logLine_('انتخابِ دسته: «' + ranked[0].name + '» فقط یک نوع داشت؛ «' + ranked[t1].name +
                   '» برای تلفیقِ نوع‌ها برگزیده شد.');
          order = [t1].concat(order.filter(function (x) { return x !== t1; }));
          break;
        }
      }
    }
  }
  void firstSt;

  // فقط تبِ برنده خوانده می‌شود؛ اگر خالی از آب درآمد، سراغ بعدی
  for (var oi = 0; oi < order.length; oi++) {
    var t = order[oi];
    /* ۱۳.۴: دسته‌ای که امروز پس از دروازهٔ منبع قسمت نساخت، در جبرانِ امروز دوباره امتحان نمی‌شود. */
    if (vgSkipNow_().indexOf(ranked[t].name) !== -1) continue;
    var st = stCache[t] || tabStats_(hub, ranked[t].name, CFG.MIN_PRIORITY);
    if (st.rows.length < 5) continue;
    var picked = buildCandidates_(st.rows);
    var items = fetchRows_(st.sheet, ranked[t].name, picked.map(function (x) { return x.row; }));
    items = vgApply_(hub, items, '«' + ranked[t].name + '»');
    if (items.length < 4) { if (CFG.VG_ON !== false) logLine_('«' + ranked[t].name + '» پس از دروازهٔ منبع ' + items.length + ' نامزد داشت؛ دستهٔ بعدی.'); continue; }
    var freshN = 0;
    for (var z = 0; z < st.rows.length; z++) if (st.rows[z].fresh) freshN++;

    // فهرست ارجاع: آیتم‌های قبلاً استفاده‌شدهٔ همین دسته، برای بستنِ پیوند با گذشته
    var refs = [];
    try {
      var used = tabStats_(hub, ranked[t].name, 0, true);
      if (used.rows.length) {
        used.rows.sort(function (a, b) {
          if (a.refs !== b.refs) return a.refs - b.refs;      // کم‌ارجاع‌ترها اول
          return b.score - a.score;
        });
        refs = fetchRows_(used.sheet, ranked[t].name,
                 used.rows.slice(0, CFG.REF_CANDIDATES).map(function (x) { return x.row; }));
        /* ارجاع هم از همان دروازه. بی‌مجموعه‌اش می‌ماند تا اگر عضوِ کامل شد داور بسنجدش؛ ارجاعِ صرف (بی داور) فقط از
           مجموعه‌دار — پایینِ `curateItems_` در همین تابعِ تولید. */
        refs = vgApply_(hub, refs, 'ارجاع');
      }
    } catch (eRef) { logLine_('ساخت فهرست ارجاع ناموفق: ' + eRef.message); }

    return { title: ranked[t].name, stats: st, items: items, refs: refs, freshCount: freshN,
             others: ranked.filter(function (x, ix) { return ix !== t; }).map(function (x) { return x.name; }) };
  }
  return null;
}

/**
 * نامزد از چند دستهٔ بعدی هم (۸.۹۹). سیر از معنا می‌آید، نه از برچسبِ بایگانی: «طنزِ سانسور» ممکن است
 * نیمی در «طنز و سرگرمی» باشد و نیمی در «اجتماعی». فقط `CROSS_TABS` دستهٔ بعدی از رتبه‌بندیِ داشبورد —
 * خواندنِ همهٔ تب‌ها همان چیزی بود که اجرا را از سقفِ شش دقیقه رد می‌کرد (`run_scale_test` B).
 */
function crossCandidates_(hub, picked) {
  var out = [];
  var names = (picked && picked.others) || [];
  var n = Math.max(0, Number(CFG.CROSS_TABS) || 0), per = Math.max(1, Number(CFG.CROSS_TAB_CANDIDATES) || 10);
  for (var i = 0; i < names.length && i < n; i++) {
    try {
      var st = tabStats_(hub, names[i], CFG.MIN_PRIORITY);
      if (!st.sheet || st.rows.length < 3) continue;
      var rows = st.rows.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, per);
      out = out.concat(vgApply_(hub, fetchRows_(st.sheet, names[i], rows.map(function (x) { return x.row; })), '«' + names[i] + '»'));
    } catch (e) { logLine_('نامزدِ دستهٔ «' + names[i] + '» خوانده نشد: ' + e.message); }
  }
  return out;
}

// --------------------------------------------------- یکتاسازی و تضمین تلفیق

/**
 * یک فایل فقط یک بار. شیت منبعِ عکس بعضی فایل‌ها را چندین بار پردازش کرده و
 * ردیف‌های تقریباً یکسان ساخته؛ بهترین ردیفِ هر فایل نگه داشته می‌شود.
 */
function dedupeById_(items) {
  var uniq = [], seen = {};
  for (var i = 0; i < items.length; i++) {
    var fid = String(items[i].id);
    if (seen[fid]) continue;
    seen[fid] = true;
    uniq.push(items[i]);
  }
  return uniq;
}

/**
 * «اثر انگشتِ متنی» یک آیتم: مجموعهٔ چهارتایی‌های واژگانی (shingle).
 * چرا چهارتایی و نه تک‌واژه: دو سخنرانیِ متفاوت دربارهٔ یک موضوع، واژه‌های
 * مشترکِ فراوان دارند و با معیارِ تک‌واژه به‌غلط «یکی» شمرده می‌شوند. ولی
 * دنبالهٔ چهار واژهٔ پشت‌سرهم تقریباً هیچ‌وقت تصادفی تکرار نمی‌شود — مگر آنکه
 * واقعاً همان متن باشد.
 */
function itemTokens_(x) {
  var w = txNorm([x.topic, x.msg, x.summary, x.body].join(' '))
            .replace(/[^؀-ۿa-z0-9 ]/g, ' ').split(/\s+/)
            .filter(function (t) { return t.length > 1; });
  var set = {}, n = 0;
  for (var i = 0; i + 4 <= w.length && n < 600; i++) {
    var sh = w[i] + ' ' + w[i + 1] + ' ' + w[i + 2] + ' ' + w[i + 3];
    if (!set[sh]) { set[sh] = true; n++; }
  }
  return { set: set, size: n };
}

/**
 * حذف تکراریِ محتوایی.
 * دو فایلِ متفاوت می‌توانند رونوشتِ یک سخنرانیِ واحد باشند — همان اتفاقی که در
 * قسمت اول افتاد: دو ویدیو با دو شناسهٔ متفاوت، هر دو «ما با یهود دو جنگ
 * داریم…»، و هر دو در یک بخش استناد شدند. حذف تکراری بر پایهٔ شناسهٔ فایل
 * این را نمی‌گیرد؛ همپوشانیِ واژگانی می‌گیرد.
 */
function dedupeSimilar_(items, threshold) {
  threshold = threshold || CFG.DUP_TOKEN_OVERLAP || 0.6;
  var keep = [], toks = [];
  for (var i = 0; i < items.length; i++) {
    var ti = itemTokens_(items[i]);
    var dup = -1;
    if (ti.size >= 20) {
      for (var j = 0; j < keep.length; j++) {
        if (toks[j].size < 20) continue;
        var hit = 0;
        for (var w in ti.set) if (ti.set.hasOwnProperty(w) && toks[j].set[w]) hit++;
        // ژاکار (اشتراک بر اجتماع)، نه اشتراک بر کوچک‌تر: با معیارِ دوم، یک
        // آیتمِ کوتاه که تکه‌ای از یک آیتم بلند است صددرصد شبیه شمرده می‌شد.
        var ratio = hit / (ti.size + toks[j].size - hit);
        if (ratio >= threshold) { dup = j; break; }
      }
    }
    if (dup === -1) { keep.push(items[i]); toks.push(ti); continue; }
    // نسخهٔ پرامتیازتر می‌ماند
    if ((items[i].score || 0) > (keep[dup].score || 0)) { keep[dup] = items[i]; toks[dup] = ti; }
  }
  return keep;
}

/** نوعِ یک آیتم، همیشه یکی از چهار نوعِ شناخته‌شده. */
function kindOf_(x) {
  var k = x && x.kind ? String(x.kind) : '';
  return KINDS.indexOf(k) === -1 ? 'عکس' : k;
}

/** شمارِ هر نوع در یک فهرست. */
function kindCount_(list) {
  var c = {};
  KINDS.forEach(function (k) { c[k] = 0; });
  (list || []).forEach(function (x) { c[kindOf_(x)]++; });
  return c;
}

/**
 * تضمین تلفیقِ چهار نوع و محدودکردن به تعداد هدف.
 * حداقلِ هر نوع فقط وقتی اعمال می‌شود که آن نوع در فهرست نامزدهای همین دسته
 * واقعاً موجود باشد؛ دسته‌ای که سند ندارد نباید به‌خاطرش ناقص شود.
 */
function enforceMix_(list, pool, N) {
  list = dedupeById_(list);
  var inList = {}, i, k;
  for (i = 0; i < list.length; i++) inList[String(list[i].id)] = true;

  function count(kind) {
    var c = 0;
    for (var j = 0; j < list.length; j++) if (kindOf_(list[j]) === kind) c++;
    return c;
  }
  function availableIn(kind) {
    for (var j = 0; j < pool.length; j++) if (kindOf_(pool[j]) === kind) return true;
    return false;
  }
  function topUp(kind, need) {
    for (var j = 0; j < pool.length && need > 0; j++) {
      var x = pool[j];
      if (inList[String(x.id)]) continue;
      if (kindOf_(x) !== kind) continue;
      list.push(x); inList[String(x.id)] = true; need--;
    }
  }

  var minK = {
    'ویدیو': CFG.MIN_KIND_ITEMS && CFG.MIN_KIND_ITEMS['ویدیو'] !== undefined
             ? CFG.MIN_KIND_ITEMS['ویدیو'] : CFG.MIN_VIDEO_ITEMS,
    'عکس':  CFG.MIN_KIND_ITEMS && CFG.MIN_KIND_ITEMS['عکس'] !== undefined
             ? CFG.MIN_KIND_ITEMS['عکس'] : CFG.MIN_PHOTO_ITEMS,
    'صدا':  (CFG.MIN_KIND_ITEMS || {})['صدا'] || 0,
    'سند':  (CFG.MIN_KIND_ITEMS || {})['سند'] || 0
  };
  for (i = 0; i < KINDS.length; i++) {
    k = KINDS[i];
    if (!minK[k] || !availableIn(k)) continue;
    topUp(k, minK[k] - count(k));
  }

  if (list.length > N) {
    // اگر لازم شد کوتاه کنیم، اول حداقلِ هر نوعِ موجود را بردار، بعد بقیه را
    // به ترتیبِ فهرست پر کن — این‌طور هیچ نوعی به‌خاطر بریدن حذف نمی‌شود.
    var byKind = {}, keep = [], kept = {};
    for (i = 0; i < KINDS.length; i++) byKind[KINDS[i]] = [];
    for (i = 0; i < list.length; i++) byKind[kindOf_(list[i])].push(list[i]);
    for (i = 0; i < KINDS.length; i++) {
      k = KINDS[i];
      var q = Math.min(byKind[k].length, minK[k] || 0);
      for (var z = 0; z < q && keep.length < N; z++) {
        keep.push(byKind[k][z]); kept[String(byKind[k][z].id)] = true;
      }
    }
    for (i = 0; i < list.length && keep.length < N; i++) {
      if (kept[String(list[i].id)]) continue;
      keep.push(list[i]); kept[String(list[i].id)] = true;
    }
    list = keep;
  }
  return list;
}

/** انتخاب صرفاً بر پایهٔ امتیاز — پشتیبانِ زمانی که گزینشِ تحریریه‌ای در دسترس نباشد */
function selectItems_(items) {
  var sorted = dedupeById_(items.slice().sort(function (a, b) { return b.score - a.score; }));
  return enforceMix_(sorted.slice(0, CFG.ITEMS_PER_EPISODE), sorted, CFG.ITEMS_PER_EPISODE);
}

// ------------------------------------------------------- گزینش تحریریه‌ای

var CURATE_SCHEMA = {
  type: 'object',
  properties: {
    threads: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          thread: { type: 'string' },
          strength: { type: 'string' },
          memberIds: { type: 'array', items: { type: 'string' } }
        },
        required: ['thread', 'memberIds']
      }
    },
    theme: { type: 'string' },
    connection: { type: 'string' },
    route: { type: 'string' },
    chosen: {
      type: 'array',
      items: { type: 'object',
               properties: { id: { type: 'string' }, role: { type: 'string' },
                             genre: { type: 'string' }, reading: { type: 'string' } },
               required: ['id'] }
    },
    referenceIds: { type: 'array', items: { type: 'string' } },
    rejected: { type: 'array', items: { type: 'string' } }
  },
  required: ['theme', 'connection', 'chosen']
};

/** ژانرهایی که خوانشِ آیتم با آن‌ها گفته می‌شود — یک فهرست برای سردبیر، داور و نویسنده. */
var CURATE_GENRES = ['طنز', 'هجو', 'جدی', 'خبری', 'تراژیک', 'ترسناک', 'احساسی', 'آموزشی', 'مذهبی', 'عجیب'];

/** توصیفِ یک آیتم برای سردبیر و داور. ۸.۹۹: پیش‌تر ۱۷۰ نویسه از هر فیلد و **بی «حال‌وهوا»** — یعنی
 *  سردبیر طنز را از جدی تشخیص نمی‌داد و از روی برچسب می‌چید. حالا عمیق‌تر، با حال‌وهوا و دسته‌اش. */
function curateDescribe_(list, tag) {
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var c = list[i];
    out.push('- id: ' + c.id + ' | ' + tag + ' | نوع: ' + c.kind + ' | دسته: ' + (c.cat || '') +
      (c.vgSeries ? ' | از مجموعهٔ علمیِ «' + String(c.vgSeries.name || '').slice(0, 60) + '»' : (c.vgLoose ? ' | بی‌مجموعه' : '')) +
      (c.used ? ' | پیش‌تر در قسمتِ ' + c.used + ' آمده' : '') +
      '\n  موضوع: ' + String(c.topic || '').slice(0, 300) +
      '\n  پیام: ' + String(c.msg || '').slice(0, 300) +
      (c.summary ? '\n  خلاصه: ' + String(c.summary).slice(0, 420) : '') +
      (c.body ? '\n  از متن/گفتارِ خودِ فایل: ' + String(c.body).slice(0, 480) : '') +
      (c.vibe ? '\n  حال‌وهوا: ' + String(c.vibe).slice(0, 140) : ''));
  }
  return out.join('\n');
}

/**
 * سردبیر — «سیر» را اول پیدا می‌کند، بعد اعضایش را برمی‌دارد.
 *
 * ۸.۹۹: سه چیز عوض شد، هر سه از شکایتِ صاحبِ برنامه پس از یک ماه گوش‌دادن («درکِ درستی از محتوای
 * اصلی نداره … طنز رو فضای معنوی و اجتماعی تفسیر می‌کنه … محتواها هیچ ارتباطِ معنایی ندارن»):
 * ۱) **اول بفهم، بعد بچین.** برای هر عضو، `genre` و `reading` — این آیتم واقعاً چیست و اگر طنز است
 *    شوخی‌اش کجاست. همین خوانش به نویسنده می‌رسد؛ نویسنده دیگر طنز را از روی برچسبِ دسته نمی‌خوانَد.
 * ۲) **سیر، نه فهرست.** `route` ترتیبِ رفتن از یکی به بعدی است، با دلیلِ هر گام از دلِ محتوا.
 * ۳) **کم ولی هم‌خانواده.** حداقلِ اعضا `CURATE_MIN` است، نه «دوازده منهای چهار» — آن عدد سردبیر را
 *    وادار می‌کرد چیزِ بی‌ربط بردارد. و آیتمِ پخش‌شده هم می‌تواند عضوِ کامل باشد (معماریِ خودِ او)،
 *    تا `REUSE_FULL_MAX`، و در ستونِ ارجاع ثبت می‌شود.
 */
function curateItems_(cat, candidates, refPool, orders) {
  var minN = Math.max(3, Number(CFG.CURATE_MIN) || 5);
  var reuseMax = Math.max(0, Number(CFG.REUSE_FULL_MAX) || 0);
  var prompt = [
    'تو سردبیرِ یک برنامهٔ رادیوییِ فارسی هستی. کارَت این نیست که چند آیتمِ خوب انتخاب کنی؛',
    'کارَت این است که یک «سیرِ معنایی» پیدا کنی و فقط آیتم‌هایی را برداری که واقعاً در آن‌اند.',
    '',
    'دستهٔ اصلیِ امروز: «' + cat + '» — ولی دسته فقط برچسبِ بایگانی است. نامزدها از چند دسته‌اند؛',
    'سیر از معنا می‌آید، نه از برچسب.',
    '',
    instructionBlock_(filterOrders_(orders, ['گزینش', 'محتوا', 'تنوع', 'تکرار']),
      'اصلاح‌های خواسته‌شده از بازبینیِ قسمت قبل — این‌ها بر قاعده‌های زیر مقدم‌اند:'),
    'مرحله به مرحله:',
    '',
    '۰) **اول هر آیتم را بفهم.** پیش از هر انتخابی، برای خودت روشن کن هر آیتم واقعاً چیست:',
    '   طنز؟ هجو؟ خبرِ جدی؟ تراژدی؟ خاطرهٔ ترسناک؟ «حال‌وهوا» و «متنِ خودِ فایل» را بخوان، نه فقط',
    '   برچسب را. طنز طنز است: شوخی‌اش کجاست؟ چه چیزی خنده‌دار است؟ اگر نمی‌توانی بگویی شوخی کجاست،',
    '   آن را نفهمیده‌ای — برش ندار.',
    '',
    '۱) در threads، دو تا چهار سیرِ ممکن بنویس. سیر یعنی چیزی که چند آیتم را واقعاً به هم می‌بندد:',
    '   یک پرسشِ مشترک، یک سوژهٔ مشترک، یک تضادِ آشکار، یک سیرِ زمانی، یک نامِ مشترک.',
    '   **هم‌ژانری بخشی از هم‌خانوادگی است:** ده کلیپِ طنز و یک خبرِ مرگ هم‌خانواده نیستند، حتی اگر',
    '   هر دو دربارهٔ «سیاست» باشند — مگر خودِ سیر دربارهٔ همان تضاد باشد و آن را صریح بگوید.',
    '',
    /* ۹.۰۰ — سیرِ قسمتِ ۷۲ این بود: «هجوِ خطوطِ قرمز (سیاست، امنیت، مناسکِ مذهبی، مرگ و تابوهای اجتماعی)».
       چتری که هر چیزی زیرش جا می‌شود سیر نیست؛ هیچ آیتمی را رد نمی‌کند — و همان‌طور یک خبرِ مرگ وسطِ
       طنزها نشست. */
    '   **سیرِ چتری ممنوع.** اگر سیرت را فقط با کنارِ هم گذاشتنِ چند حوزهٔ جدا می‌شود گفت («سیاست، مذهب،',
    '   مرگ و تابوها»)، یا آن‌قدر کلی است که نیمی از نامزدها زیرش جا می‌شوند، سیر نیست؛ یکی از آن حوزه‌ها را',
    '   بردار و فقط اعضای همان را. آزمون: سیر باید دست‌کم نیمی از نامزدها را **بیرون** بگذارد.',
    '۲) قوی‌ترین سیر را در theme بنویس. در connection دقیقاً بگو پیوند از کجا می‌آید — کدام واژه،',
    '   کدام نام، کدام سوژه؟ اگر در یک جملهٔ مشخص نمی‌شود گفت، سیر واقعی نیست؛ دیگری را بردار.',
    '   در route ترتیبِ رفتن را بنویس: «اول … چون …؛ بعد … چون …» — هر گام با دلیلی از دلِ محتوا.',
    '',
    '۳) در chosen فقط اعضای همان سیر: دست‌کم ' + minN + ' و حداکثر ' + (CFG.ITEMS_PER_EPISODE + 2) + '.',
    '   **' + minN + ' آیتمِ واقعاً هم‌خانواده از دوازده آیتمِ چسب‌خورده بهتر است.** عدد را با آیتمِ',
    '   بی‌ربط پر نکن. برای هر کدام:',
    '   - role: نقشش در سیر («نقطهٔ شروع»، «اوج»، «مثالِ مخالف»، «جمع‌بندی»)؛',
    '   - genre: یکی از ' + CURATE_GENRES.join('، ') + '؛',
    '   - reading: یک تا دو جمله — این آیتم واقعاً چه می‌گوید/نشان می‌دهد، و اگر طنز است شوخی‌اش',
    '     دقیقاً چیست. این خوانش به نویسنده می‌رسد؛ پس از روی متنِ خودِ آیتم بنویس، نه از روی دسته.',
    '   اگر نوع‌ها (ویدیو، عکس، صدا، سند) تلفیق شوند خوب است، ولی تلفیق هرگز دلیلِ برداشتنِ آیتمِ',
    '   بی‌ربط نیست.',
    '',
    '۴) آیتم‌های فهرستِ «قبلاً پخش‌شده» را هم می‌توانی بیاوری — این برنامه عمداً اجازه می‌دهد محتوا',
    '   در چند قسمت به کار برود:',
    '   - اگر کاملاً در همین سیر است و بی آن سیر ناقص می‌ماند، شناسه‌اش را مثلِ بقیه در chosen بگذار',
    '     (حداکثر ' + reuseMax + ' تا)؛',
    '   - اگر فقط برای یک اشارهٔ کوتاه به گذشته به کار می‌آید، در referenceIds (حداکثر ' +
         CFG.MAX_REFS_IN_EPISODE + ').',
    '',
    '۵) در rejected شناسهٔ آیتم‌های تازه‌ای که کنار گذاشتی را بیاور، بدون توضیح.',
    '',
    'قاعدهٔ سخت — این مهم‌ترین دستور است:',
    'پیوند را نساز؛ پیدا کن. «و از سوی دیگر» و «این ما را می‌رساند به» پیوند نیستند. آیتمی که در سیر',
    'جا نمی‌شود را رد کن، حتی اگر خودش خوب باشد — روزِ دیگری در سیرِ خودش می‌آید.',
    '',
    'قاطعانه رد کن: اسکرین‌شات رابط کاربری و فهرست فایل، صفحهٔ پروفایل و اطلاعات تماس،',
    'تبلیغ محصول، آیتمی که تحلیلش برای فهمیدنش کافی نیست، و آیتمی که با دیگری تقریباً یکی است.',
    /* ۱۳.۴ — قسمتِ ۸۴ با «بازخورد به شرکت‌کنندگانِ دوره … نتایج را اعلام خواهد کرد» شروع شد. */
    '**فقط محتوای علمی و آموزشیِ واقعی.** این برنامه از این پس فقط دانش منتشر می‌کند: بخشِ اداری یا مقدماتیِ یک کلاس',
    '(خوش‌آمد، اعلامِ نتایج، تکلیف، ثبت‌نام، زمانِ جلسهٔ بعد، روندِ دوره) محتوا نیست — برش ندار. آیتمِ «بی‌مجموعه» را فقط',
    'وقتی بردار که خودش دانشی روشن می‌دهد؛ سرگرمیِ صرف، تبلیغ و حرفِ روزمره نه. داورِ بعدی هر «بی‌مجموعه» را جدا می‌سنجد.',
    '',
    'شناسه‌ها را عیناً و بدون تغییر برگردان.',
    '',
    '--- آیتم‌های تازه (نامزدِ عضویت) ---',
    curateDescribe_(candidates, 'نامزد'),
    '',
    '--- آیتم‌های قبلاً پخش‌شده ---',
    (refPool && refPool.length ? curateDescribe_(refPool, 'پخش‌شده') : '(موردی نیست)')
  ].join('\n');

  var res = geminiText_(prompt, CURATE_SCHEMA, 32768);

  var byId = {}, refById = {};
  for (var b = 0; b < candidates.length; b++) byId[String(candidates[b].id)] = candidates[b];
  for (var q = 0; q < (refPool || []).length; q++) refById[String(refPool[q].id)] = refPool[q];

  var chosen = [], seen = {}, reused = [];
  var ch = res.chosen || [];
  for (var k = 0; k < ch.length; k++) {
    var id = String(ch[k].id || '').trim();
    if (seen[id]) continue;
    var it = byId[id];
    if (!it && refById[id] && reused.length < reuseMax) { it = refById[id]; it.reused = true; reused.push(it); }
    if (!it) continue;                             // شناسهٔ ساختگی را نپذیر
    seen[id] = true;
    it.role = ch[k].role || '';
    it.genre = CURATE_GENRES.indexOf(String(ch[k].genre || '').trim()) !== -1 ? String(ch[k].genre).trim() : '';
    it.reading = String(ch[k].reading || '').trim().slice(0, 400);
    chosen.push(it);
  }

  var references = [];
  var rf = res.referenceIds || [];
  for (var m = 0; m < rf.length && references.length < CFG.MAX_REFS_IN_EPISODE; m++) {
    var rid = String(rf[m] || '').trim();
    if (refById[rid] && !seen[rid]) { seen[rid] = true; references.push(refById[rid]); }
  }

  var rejected = [];
  var rj = res.rejected || [];
  for (var z = 0; z < rj.length; z++) {
    var xid = String(typeof rj[z] === 'string' ? rj[z] : (rj[z] && rj[z].id) || '').trim();
    if (byId[xid] && !seen[xid]) rejected.push(byId[xid]);
  }

  /* اعضای همان سیر — تنها جایی که «حداقلِ هر نوع» اجازه دارد از آن پر کند (۸.۹۹). سیری که بیشترین
     هم‌پوشانی را با chosen دارد، همان سیرِ برگزیده است. */
  var members = [], best = -1;
  var thr = res.threads || [];
  for (var t = 0; t < thr.length; t++) {
    var ids = (thr[t] && thr[t].memberIds) || [], ov = 0;
    for (var u = 0; u < ids.length; u++) if (seen[String(ids[u]).trim()]) ov++;
    if (ov > best) {
      best = ov;
      members = ids.map(function (x) { return byId[String(x).trim()]; }).filter(Boolean);
    }
  }

  return { theme: res.theme || '', connection: res.connection || '', route: String(res.route || ''),
           threads: thr, chosen: chosen, members: members, reused: reused,
           references: references, rejected: rejected };
}

var CURATE_JUDGE_SCHEMA = {
  type: 'object',
  properties: {
    verdicts: { type: 'array', items: { type: 'object',
      properties: { id: { type: 'string' }, belongs: { type: 'string' }, science: { type: 'string' }, why: { type: 'string' } },
      required: ['id', 'belongs'] } }
  },
  required: ['verdicts']
};

/**
 * داورِ جدا (۸.۹۹): هر عضو واقعاً در همین سیر است؟
 *
 * همان قاعدهٔ همیشگیِ این پرونده: یک تماس که هم می‌چیند و هم داوری می‌کند، جوابِ خودش را تأیید می‌کند —
 * همان شکلی که سه نسخه پشتِ‌هم «درست شد» گفت و نشده بود. داور فقط سیر و خوانش و خودِ آیتم را می‌بیند
 * و «خیر» می‌گوید یا «بله». «خیر»ها کنار می‌روند، مگر کمتر از سه بماند — آن‌وقت قوی‌ترین‌ها می‌مانند و
 * علت در سیاهه می‌آید. نشدنِ داوری یعنی بی‌داوری ادامه، نه افتادنِ قسمت.
 */
function curateJudge_(theme, connection, route, chosen, refs) {
  var r = curateJudge0_(theme, connection, route, chosen, CFG.VG_ON === false ? [] : (refs || []).filter(function (x) { return x && x.vgLoose; }));
  if (CFG.VG_ON === false) return r;
  /* ۱۳.۴ — صاحبِ کانال: «ردیف‌های بی‌مجموعه را داورِ سیرِ قسمت با همان قاعدهٔ علمی و محتوایی تصمیم بگیرد، و اگر داور
     مطمئن نبود، بیرون بماند». پس «بله»ی صریح لازم است؛ داوری‌ای که نشد یا جواب نداد، «مطمئن نبود» است. این سخت‌تر از
     قاعدهٔ «کمتر از سه نماند» است، عمداً: آن قاعده دربارهٔ سیر است، این دربارهٔ اینکه چه چیزی اصلاً منتشر شود. */
  var keep = [], drop = (r.dropped || []).slice();
  for (var i = 0; i < (r.keep || []).length; i++) {
    var c = r.keep[i];
    if (c && c.vgLoose && !c.vgSci) drop.push({ item: c, why: r.ran ? 'بی‌مجموعه؛ داور «علمی و محتوایی» را تأیید نکرد' : 'بی‌مجموعه؛ داوری انجام نشد' });
    else keep.push(c);
  }
  r.keep = keep; r.dropped = drop;
  return r;
}

function curateJudge0_(theme, connection, route, chosen, refsJ) {
  if (CFG.CURATE_JUDGE === false || !chosen || chosen.length < 4) return { keep: chosen, dropped: [], ran: false };
  var lines = [];
  for (var i = 0; i < chosen.length; i++) {
    var c = chosen[i];
    lines.push('- id: ' + c.id + ' | نوع: ' + c.kind + (c.vgLoose ? ' | بی‌مجموعه' : '') + (c.genre ? ' | ژانر به گفتهٔ سردبیر: ' + c.genre : '') +
      (c.reading ? '\n  خوانشِ سردبیر: ' + c.reading : '') +
      '\n  موضوع: ' + String(c.topic || '').slice(0, 260) +
      '\n  پیام: ' + String(c.msg || '').slice(0, 260) +
      (c.body ? '\n  از متنِ خودِ فایل: ' + String(c.body).slice(0, 360) : '') +
      (c.vibe ? '\n  حال‌وهوا: ' + String(c.vibe).slice(0, 120) : ''));
  }
  var prompt = [
    'تو داورِ سردبیریِ یک برنامهٔ رادیوییِ فارسی هستی. کسی دیگر این آیتم‌ها را برای یک قسمت چیده.',
    'کارِ تو فقط این است: برای **هر** آیتم بگو واقعاً عضوِ همین سیر است یا نه.',
    '',
    'سیر: «' + theme + '»',
    'پیوند به گفتهٔ سردبیر: ' + connection,
    route ? 'ترتیبِ رفتن: ' + route : '',
    '',
    'belongs = «بله» فقط اگر آیتم از دلِ محتوای خودش به همین سیر تعلق دارد — هم‌سوژه یا هم‌پرسش، و با',
    'حال‌وهوایی که در کنارِ بقیه معنا دارد (یک خبرِ مرگ وسطِ چند طنز «بله» نیست مگر سیر صریحاً دربارهٔ',
    'همان تضاد باشد). «خیر» اگر فقط با جمله‌ای ساختگی وصل می‌شود، یا اگر خوانشِ سردبیر با متنِ خودِ آیتم',
    'نمی‌خواند (مثلاً طنزی که جدی خوانده شده). why: یک جمله.',
    'خودت آیتم را بخوان، نه برچسبش: «حال‌وهوا» را تحلیل‌گرِ منبع نوشته و گاهی غلط است — قسمتِ ۷۲ یک خبرِ',
    'مرگ را «طنزآمیز» برچسب زده بود. اگر سیر چتری است (چند حوزهٔ جدا کنارِ هم)، فقط اعضای هسته‌ای‌ترین',
    'حوزه «بله»اند.',
    '',
    /* ۱۳.۴ */
    'بخشِ اداری یا مقدماتیِ یک کلاس (خوش‌آمد، اعلامِ نتایج، تکلیف، ثبت‌نام، زمانِ جلسه، روندِ دوره) عضوِ هیچ سیری نیست:',
    'belongs = «خیر».',
    'science — فقط برای آیتمِ «بی‌مجموعه» (برای بقیه خالی بگذار): «بله» فقط اگر مطمئنی محتوای علمی یا آموزشیِ واقعی است',
    '(دانشی روشن می‌دهد؛ نه سرگرمیِ صرف، نه تبلیغ، نه اداری)؛ «خیر» اگر نیست؛ «نامطمئن» اگر مطمئن نیستی. نامطمئن یعنی بیرون.',
    '',
    lines.join('\n'),
    /* ۱۳.۴: ارجاعِ بی‌مجموعه هم فقط با «بله»ی علمی — عضوِ سیر نیست، پس belongs برایش معنا ندارد. */
    (refsJ && refsJ.length ? '\n--- ارجاع‌های کوتاه به قسمت‌های پیشین (عضوِ سیر نیستند؛ belongs را «بله» بگذار و فقط science بده) ---\n' +
      refsJ.map(function (c) { return '- id: ' + c.id + ' | نوع: ' + c.kind + ' | بی‌مجموعه\n  موضوع: ' + String(c.topic || '').slice(0, 200) +
        '\n  پیام: ' + String(c.msg || '').slice(0, 200); }).join('\n') : '')
  ].join('\n');
  var res = null;
  try { res = geminiText_(prompt, CURATE_JUDGE_SCHEMA, 4096); } catch (e) { res = null; }
  if (!res || !res.verdicts) return { keep: chosen, dropped: [], ran: false };
  var no = {}, why = {}, byIdJ = {};
  for (var bj = 0; bj < chosen.length; bj++) byIdJ[String(chosen[bj].id)] = chosen[bj];
  for (var bj2 = 0; bj2 < (refsJ || []).length; bj2++) if (!byIdJ[String(refsJ[bj2].id)]) byIdJ[String(refsJ[bj2].id)] = refsJ[bj2];
  for (var v = 0; v < res.verdicts.length; v++) {
    var x = res.verdicts[v] || {};
    var cj = byIdJ[String(x.id || '').trim()];
    if (cj && cj.vgLoose) cj.vgSci = /^\s*(بله|آری|yes)(?![\u0600-\u06FFa-z])/i.test(String(x.science || ''));
    /* `\b` در JS فقط حرفِ لاتین را «حرف» می‌شمارد — «خیر» با آن هرگز جور نمی‌شد و هر «خیر» بی‌صدا
       نادیده می‌ماند (سنجهٔ ۳.۱ همین را گرفت). */
    if (/^\s*(خیر|نه|no)(?![\u0600-\u06FFa-z])/i.test(String(x.belongs || ''))) { no[String(x.id).trim()] = true; why[String(x.id).trim()] = String(x.why || ''); }
  }
  var keep = chosen.filter(function (c) { return !no[String(c.id)]; });
  var dropped = chosen.filter(function (c) { return no[String(c.id)]; });
  if (keep.length < 3) return { keep: chosen, dropped: [], ran: true, overruled: dropped.length,
                                why: 'داور ' + dropped.length + ' را رد کرد و کمتر از سه می‌ماند؛ همه ماندند' };
  return { keep: keep, dropped: dropped.map(function (c) { return { item: c, why: why[String(c.id)] || '' }; }), ran: true };
}

/** شمارندهٔ ارجاع: آیتمی که به‌عنوان حلقهٔ اتصال آمده، «استفاده‌شده» دوباره نمی‌شود
 *  ولی شمارشش بالا می‌رود تا برای همیشه تکرار نشود. */
function bumpRefs_(hub, refs) {
  if (!refs || !refs.length) return;
  var byCat = Object.create(null);
  for (var i = 0; i < refs.length; i++) (byCat[refs[i].cat] = byCat[refs[i].cat] || []).push(refs[i]);
  for (var cat in byCat) {
    if (!Object.prototype.hasOwnProperty.call(byCat, cat)) continue;
    var sh = hub.getSheetByName(cat);
    if (!sh || sh.getLastRow() < 2) continue;
    var n = sh.getLastRow() - 1;
    var col = sh.getRange(2, COL.REFS, n, 1).getValues();
    var touched = false, list = byCat[cat];
    for (var j = 0; j < list.length; j++) {
      var idx = list[j].row - 2;
      if (idx < 0 || idx >= n) continue;
      col[idx][0] = (Number(col[idx][0]) || 0) + 1;
      touched = true;
    }
    if (touched) sh.getRange(2, COL.REFS, n, 1).setValues(col);
  }
}

/** ۲۱.۸: ردِ سردبیر/داور در روزِ بی‌قسمت — هر آیتم روزی یک بار (کلید: دسته|ردیف). ⇒ شمارِ ثبت‌شده */
function vgRejectBump_(hub, list) {
  if (!list || !list.length) return 0;
  var P = props_(), today = String(nowStr_()).slice(0, 10), st = null;
  try { st = JSON.parse(P.getProperty(PK.VG_REJ_DAY) || 'null'); } catch (e0) { st = null; }
  if (!st || st.day !== today) st = { day: today, k: [] };
  var seen = {}, out = [];
  for (var i = 0; i < st.k.length; i++) seen[st.k[i]] = 1;
  for (var j = 0; j < list.length; j++) {
    var it = list[j];
    if (!it || !it.cat || !it.row) continue;
    var key = it.cat + '|' + it.row;
    if (seen[key]) continue;
    seen[key] = 1; st.k.push(key); out.push(it);
  }
  if (!out.length) return 0;
  bumpRejections_(hub, out);
  if (st.k.length > 600) st.k = st.k.slice(-600);
  P.setProperty(PK.VG_REJ_DAY, JSON.stringify(st));
  logLine_('دروازهٔ منبع: ردِ ' + out.length + ' نامزد در «رد در گزینش» ثبت شد (روزِ بی‌قسمت؛ هر آیتم روزی یک بار).');
  return out.length;
}

/** ۲۱.۸: چند عضو **پس از** دروازه ماند — آخرین تلاشِ هر دسته، برای خطِ ذخیرهٔ علمی. */
function vgPostNote_(cat, n) {
  var P = props_(), m = {};
  try { m = JSON.parse(P.getProperty(PK.VG_POST) || '{}') || {}; } catch (e) { m = {}; }
  m[String(cat)] = { n: Number(n) || 0, at: nowStr_() };
  P.setProperty(PK.VG_POST, JSON.stringify(m));
}

/** شمارندهٔ ردشدن را برای آیتم‌هایی که سردبیر کنار گذاشت، یکی بالا می‌برد. */
function bumpRejections_(hub, rejected) {
  if (!rejected || !rejected.length) return;
  var byCat = Object.create(null);
  for (var i = 0; i < rejected.length; i++) {
    (byCat[rejected[i].cat] = byCat[rejected[i].cat] || []).push(rejected[i]);
  }
  for (var cat in byCat) {
    if (!Object.prototype.hasOwnProperty.call(byCat, cat)) continue;
    var sh = hub.getSheetByName(cat);
    if (!sh || sh.getLastRow() < 2) continue;
    var list = byCat[cat];
    // یک خواندن و یک نوشتن برای کل ستون، به‌جای دو تماس به ازای هر آیتم
    var n = sh.getLastRow() - 1;
    var col = sh.getRange(2, COL.REJECT, n, 1).getValues();
    var touched = false;
    for (var j = 0; j < list.length; j++) {
      var idx = list[j].row - 2;
      if (idx < 0 || idx >= n) continue;
      col[idx][0] = (Number(col[idx][0]) || 0) + 1;
      touched = true;
    }
    if (touched) sh.getRange(2, COL.REJECT, n, 1).setValues(col);
  }
}

// ------------------------------------------------------------------ نگارش

var EPISODE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    hook: { type: 'string' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string' },
          narration: { type: 'string' },
          tone: { type: 'string' },
          sourceIds: { type: 'array', items: { type: 'string' } },
          // «مشاهدهٔ ضروری»: جایی که صوت و متن نمی‌توانند منبع را کامل منتقل
          // کنند و بیننده باید خودش ببیند. همهٔ فیلدها رشته‌اند (قاعدهٔ
          // responseSchema این حساب: نوعِ غیررشته‌ای با HTTP 400 رد می‌شود).
          mustSee: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                source: { type: 'string' },   // شناسهٔ همان آیتمِ منبع
                where: { type: 'string' },    // بازهٔ دقیق، فقط اگر در دادهٔ منبع آمده
                why: { type: 'string' },      // چرا دیدنش ضروری است
                benefit: { type: 'string' }   // دیدنش چه می‌دهد
              },
              required: ['source', 'why']
            }
          }
        },
        required: ['heading', 'narration', 'tone', 'sourceIds']
      }
    },
    outro: { type: 'string' },
    summary: { type: 'string' },
    tags: { type: 'array', items: { type: 'string' } },
    // ۶٫۲۱ — آیتمی که در دستهٔ غلط نشسته. نویسنده تنها کسی است که *همهٔ* متنِ
    // آیتم را می‌خوانَد، پس تنها کسی است که می‌تواند بگوید برچسبِ بایگانی با
    // محتوا نمی‌خوانَد. این یک فراخوانِ تازه نمی‌خواهد — همان‌جا که دارد
    // می‌خوانَد، می‌نویسدش.
    misfiled: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },       // شناسهٔ آیتم
          should: { type: 'string' },   // دسته‌ای که به‌نظرش درست است
          why: { type: 'string' }
        },
        required: ['id', 'should']
      }
    }
  },
  required: ['title', 'hook', 'sections', 'outro', 'summary']
};

/* ══ شناسه‌ای که بلند خوانده شد (۸.۵۵) ══
 *
 * درس‌نامهٔ ۶۰، بخشِ دوم، عیناً: «از یک منبعِ دیگرِ آرشیو **با شناسهٔ نوزده ال یو**
 * اضافه می‌کنم». شناسهٔ فایلِ درایو (`19elyu-5Abe…`) به حروف خوانده شد و در یک درسِ
 * منتشرشده رفت. قاعدهٔ ۸ِ پرامپت («در متنِ گفتار هیچ … شناسهٔ فایل نیاور») از اول
 * بود؛ «سقفی که فقط در پرامپت گفته شود سقف نیست» — این‌جا مرز در کد است.
 *
 * دو لایه: (۱) نویسنده دیگر شناسهٔ واقعی را نمی‌بیند (درس‌نامه: «E1» به‌جایش، و
 * کد برمی‌گرداندش)؛ (۲) این پاک‌کن روی متنِ نهایی: عبارتِ «با شناسهٔ …» با هر
 * دنباله‌ای از حرف/رقمِ لاتین، عددِ به‌حروف یا نامِ حرفِ لاتین، و هر رشتهٔ
 * حرف‌وعددیِ بلند (شکلِ شناسهٔ درایو). جملهٔ بی‌شناسه همان جمله است: «از یک منبعِ
 * دیگرِ آرشیو اضافه می‌کنم».
 */
var NARR_ID_WORDS_ = ['صفر', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه', 'ده',
  'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'هیجده', 'نوزده',
  'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود', 'صد', 'دویست', 'سیصد', 'هزار',
  'ای', 'بی', 'سی', 'دی', 'اف', 'جی', 'اچ', 'آی', 'کی', 'ال', 'ام', 'ان', 'او', 'پی', 'کیو',
  'آر', 'اس', 'تی', 'یو', 'وی', 'دبلیو', 'اکس', 'وای', 'زد', 'خط‌تیره', 'زیرخط'];

function narrIdScrub_(text) {
  var t = String(text == null ? '' : text), n = 0;
  if (!t) return { t: t, n: 0 };
  var end = '(?=$|[\\s،.؛:!؟()«»\\-])';
  var tok = '(?:[A-Za-z0-9_\\-]+|' + NARR_ID_WORDS_.join('|') + ')' + end;
  var re = new RegExp('\\s*(?:(?:با|به)\\s+)?شناسه(?:ٔ|‌ی|ی)?\\s+' + tok +
                      '(?:\\s+(?:و\\s+)?' + tok + '){0,8}', 'g');
  t = t.replace(re, function () { n++; return ''; });
  /* رشتهٔ حرف‌وعددیِ بلند — شکلِ شناسهٔ درایو — با پرانتزِ دورش، اگر هست. */
  t = t.replace(/\s*\(?\b[A-Za-z0-9_\-]{25,}\b\)?/g, function () { n++; return ''; });
  if (n) t = t.replace(/[ \t]{2,}/g, ' ').replace(/\s+([،.؛:!؟])/g, '$1');
  return { t: t, n: n };
}

/** همهٔ متنِ یک قسمت. برمی‌گرداند شمارِ برداشته‌ها و نمونه‌ای از متنِ اصلی. */
function epIdScrub_(ep) {
  var out = { n: 0, sample: '' };
  if (!ep) return out;
  var one = function (obj, k) {
    if (!obj || typeof obj[k] !== 'string') return;
    var r = narrIdScrub_(obj[k]);
    if (r.n) {
      if (!out.sample) {
        var m = String(obj[k]).match(/[^.!؟]*شناسه[^.!؟]*[.!؟]?/);
        out.sample = String(m ? m[0] : obj[k]).trim().slice(0, 160);
      }
      out.n += r.n; obj[k] = r.t;
    }
  };
  ['hook', 'outro', 'recap', 'connection', 'summary'].forEach(function (k) { one(ep, k); });
  for (var i = 0; i < (ep.sections || []).length; i++) one(ep.sections[i], 'narration');
  return out;
}

/**
 * وارسی شناسه‌های منبع در متنِ نوشته‌شده.
 * مدل گاهی شناسه‌ای می‌سازد که در فهرست نبوده. اگر دست‌نخورده بماند، جدولِ
 * «منبع این بخش» در ایمیل بی‌صدا خالی می‌ماند و ما هم هرگز نمی‌فهمیم.
 * این‌جا شناسه‌های ناشناخته حذف و در گزارش ثبت می‌شوند.
 */
function scrubSourceIds_(ep, items, refs) {
  var known = {}, i, j;
  for (i = 0; i < (items || []).length; i++) known[String(items[i].id)] = true;
  for (i = 0; i < (refs || []).length; i++) known[String(refs[i].id)] = true;

  var bad = [], empties = 0;
  for (i = 0; i < ep.sections.length; i++) {
    var ids = ep.sections[i].sourceIds || [], keep = [];
    for (j = 0; j < ids.length; j++) {
      var id = String(ids[j]).trim();
      if (known[id]) keep.push(id);
      else if (id) bad.push(id);
    }
    ep.sections[i].sourceIds = keep;
    if (!keep.length) empties++;
    // mustSee هم باید به منبعِ واقعی اشاره کند؛ شناسهٔ خیالی یعنی جعبهٔ
    // «مشاهدهٔ ضروری» به هیچ‌جا لینک می‌شد و اعتماد را می‌سوزاند.
    var ms = ep.sections[i].mustSee;
    if (ms && ms.length) {
      var keepMs = [];
      for (j = 0; j < ms.length; j++) {
        var m = ms[j] || {};
        if (m && known[String(m.source || '').trim()]) keepMs.push(m);
        else if (m && m.source) bad.push('mustSee:' + m.source);
      }
      ep.sections[i].mustSee = keepMs;
    }
  }
  if (bad.length) {
    logLine_('هشدار وفاداری: ' + bad.length + ' شناسهٔ منبع در متن قسمت وجود خارجی نداشت و ' +
             'حذف شد (' + bad.slice(0, 3).join('، ') + (bad.length > 3 ? ' و…' : '') + ').');
  }
  if (empties) {
    logLine_('هشدار وفاداری: ' + empties + ' بخش از قسمت بدون هیچ منبعِ معتبری ماند.');
  }
  return { invalid: bad.length, sectionsWithoutSource: empties };
}

/**
 * آیتم‌هایی که نویسنده گفت در دستهٔ غلط نشسته‌اند → یافته، نه فقط سیاهه.
 *
 * ══ چرا این راه ══
 * گزارشِ کاربر: خاطره‌ای ترسناک (پیرزنی که جایش را در تاکسی می‌خواهد و
 * آخرش معلوم می‌شود اصلاً نبوده) به‌عنوان «کمکِ اجتماعی» خوانده شد. حدسِ
 * خودش هم درست بود: «شاید چون محتواها در شیت‌ها در دسته‌های اشتباه رفتن،
 * مدل بر اساس آن دسته می‌بیند و محتوا را درست درک نمی‌کند».
 *
 * نویسنده تنها کسی است که *کلِ* متنِ هر آیتم را می‌خوانَد — سردبیر خلاصه
 * می‌بیند و اسکریپتِ منبع فقط یک بار، موقعِ دسته‌بندی. پس ارزان‌ترین جای
 * ممکن برای این تشخیص، همان فراخوانی است که همین حالا دارد انجام می‌شود.
 *
 * و عمداً فقط *گزارش* می‌شود: جابه‌جاییِ سطر بین تب‌ها یعنی حذف و درج، و
 * قاعدهٔ صریحِ صاحبِ برنامه این است که تحلیل‌های قبلی به هیچ وجه خراب و پاک
 * نشوند. یافته‌ای که ناظر ببیند، امن‌تر از جابه‌جاییِ خودکاری است که یک بار
 * غلط بزند و ردیفِ تحلیل‌شده را ببرد.
 */
function misfiledReport_(hub, ep, epNum, cat, items) {
  var list = (ep && ep.misfiled) || [];
  if (!list.length) return 0;
  var known = {};
  for (var k = 0; k < (items || []).length; k++) known[String(items[k].id)] = true;
  var rows = [], n = 0;
  for (var i = 0; i < list.length && rows.length < 8; i++) {
    var m = list[i] || {};
    var id = String(m.id || '').trim();
    var should = String(m.should || '').trim();
    // شناسه‌ای که در آیتم‌های همین قسمت نبوده، حدسِ مدل است نه مشاهده‌اش.
    if (!id || !should || !known[id]) continue;
    if (should === cat) continue;                 // «همین دسته درست است» خبر نیست
    rows.push(id + ' → «' + should + '»' +
              (m.why ? ' (' + String(m.why).replace(/\s+/g, ' ').slice(0, 120) + ')' : ''));
    n++;
  }
  if (!rows.length) return 0;
  try {
    logSelfFinding_(hub, {
      priority: 'متوسط',
      category: 'دسته‌بندیِ محتوا',
      // کلید بر پایهٔ *دسته* است نه قسمت: تکرارِ یک اشتباه در یک دسته همان
      // چیزی است که باید دیده شود، و ردیفِ تازه به‌ازای هر قسمت آن تکرار را
      // پنهان می‌کند — همان درسِ «خانوادهٔ نامِ فایل» در ۵٫۹۶.
      key: 'misfiled-' + cat,
      title: 'دستهٔ «' + cat + '»: ' + rows.length + ' آیتم به‌نظرِ نویسنده جای دیگری است',
      detail: 'قسمت ' + epNum + ' — ' + rows.join(' · '),
      instruction: 'این ردیف‌ها را در تبِ دسته ببین و اگر واقعاً جابه‌جا شده‌اند، ' +
                   'دسته‌شان را درست کن. ردیفِ تحلیل‌شده را پاک نکن — فقط دسته‌اش ' +
                   'را اصلاح کن. اگر یک دسته مرتب همین اشتباه را دارد، ایراد در ' +
                   'اسکریپتِ منبعِ همان دسته است، نه در تک‌تکِ ردیف‌ها.',
      owner: ROWNER_ENGINE, episode: epNum
    });
  } catch (e) { return 0; }
  logLine_('دسته‌بندی: ' + n + ' آیتم در دستهٔ «' + cat + '» به‌نظرِ نویسنده جای دیگری است.');
  return n;
}

/**
 * بیشترین نویسه‌ای که هنوز در یک فایلِ صوتی جا می‌شود.
 *
 * حدس نیست: از سقفِ ادغام (که خودش از حافظهٔ Apps Script آمده) و نرخِ گفتار
 * حساب می‌شود. اگر روزی سقفِ ادغام عوض شود، این هم خودبه‌خود عوض می‌شود.
 */
/**
 * ══ سقف را دیگر حدس نمی‌زنیم؛ اندازه می‌گیریم (۶٫۲۹) ══
 *
 * `oneFileMaxChars_` تنها از `SPEECH_CHARS_PER_SEC` می‌آمد — عددی که از یک
 * حسابِ سرانگشتی (۱۵۰ واژه در دقیقه × ۵٫۵ نویسه) درآمده بود و هرگز با
 * خروجیِ واقعی سنجیده نشد. اندازه‌گیریِ قسمت ۱۹ درس‌نامه: ۷٬۲۹۷ نویسهٔ گفتنی
 * → ۳۶٬۱۶۱٬۶۰۴ بایت صدا. یعنی ۴۹۵۵ بایت بر نویسه، در حالی که سقفِ ۸۸۹۸
 * نویسه‌ای یعنی فرضِ ۴۰۴۶ — ۲۲٪ خوش‌بینانه. قسمت ۳٫۴ ثانیه از سقفِ ادغام رد
 * شد و دو فایل شد.
 *
 * سه نسخه پیاپی این را از سمتِ *متن* بستند (فشرده‌سازی، رزروِ غنی‌سازی، رزروِ
 * عصری‌سازی) و هر سه درست کار کردند — چون خطا در متن نبود، در واحدِ تبدیل
 * بود. هر سه سقف را با همان ضریبِ غلط حساب می‌کردند.
 *
 * حالا واحدِ تبدیل از خروجیِ خودِ قسمت‌ها می‌آید: بایتِ نهاییِ صدا تقسیم بر
 * نویسهٔ متنِ گفتنی. **بایت، نه ثانیه** — چون چیزی که سقف دارد بایت است، و
 * این تعریف موسیقی و مکث و هر چیز دیگری را که در فایل می‌نشیند خودبه‌خود
 * درون خودش دارد. میانه گرفته می‌شود نه میانگین: یک قسمتِ ناقص نباید سقفِ
 * فردا را جابه‌جا کند.
 */
function speechCalibList_() {
  try {
    var raw = props_().getProperty(PK.SPEECH_CAL);
    var L = raw ? JSON.parse(raw) : [];
    return (L instanceof Array) ? L : [];
  } catch (e) { return []; }
}

/**
 * شمارِ نویسه‌های *گفتنیِ* یک قسمت — و **به همان واحدی که سقف با آن می‌سنجد**.
 *
 * ══ چرا نه از روی امضای بخش‌های صوتی ══
 * نسخهٔ اول این تابع طول را از `ep.__speakSegs[i].h` می‌خواند، چون آن آرایه
 * «دقیقاً همان چیزی است که خوانده شد». درست بود و به همین دلیل هم غلط بود:
 * آن عدد طولِ *پوستهٔ مقایسه* است (`speakCmp_`)، که فاصله‌های دو طرفِ نشانه
 * را می‌خورد. یعنی همان متن، در آن واحد کوتاه‌تر شمرده می‌شود — و اندازه‌گیریِ
 * «بایت بر نویسه» بزرگ‌تر درمی‌آید، پس سقف کوچک‌تر از آنچه باید.
 *
 * اندازه‌گیری روی نمونهٔ پرنشانه: خام ۶۲۳، از امضا ۴۶۵ — ۲۵٪ اختلاف. روی
 * نثرِ عادی کمتر است، ولی «کمتر» تضمین نیست و به تراکمِ ویرگولِ هر قسمت بند
 * است. سقفی که به چیزی بی‌ربط بند باشد، همان سقفِ حدسی است با ظاهرِ دیگر.
 *
 * پس شمارش دقیقاً از همان‌جایی می‌آید که `specialCondense_` و
 * `explainBudget_` و `fidelityCheck_` می‌شمرند: **متنِ خامِ خودِ قسمت** —
 * به‌علاوهٔ تیکه‌های عصری‌سازی، که پس از نوشتن اضافه می‌شوند ولی خوانده
 * می‌شوند و باید در سقف بیایند.
 */
function speechChars_(ep) {
  var n = 0;
  var add = function (t) { n += String(t || '').length; };
  add(ep && ep.hook); add(ep && ep.intro); add(ep && ep.recap); add(ep && ep.outro);
  // «هدف و انتظار» فقط در درس‌نامه گفته می‌شود؛ بخشِ ۱۴ جلوتر است، پس try.
  try { add(goalSpeech_(ep)); } catch (eG) {}
  var S = (ep && ep.sections) || [];
  for (var i = 0; i < S.length; i++) {
    add(S[i] && S[i].heading); add(S[i] && S[i].narration);
  }
  var X = (ep && ep.__explain && ep.__explain.spots) || [];
  for (var j = 0; j < X.length; j++) add(X[j] && X[j].text);
  return n;
}

/** بایتِ صدا به ازای هر نویسه — اندازه‌گیری‌شده، یا ۰ اگر هنوز نمی‌دانیم. */
function speechBpc_() {
  if (CFG.SPEECH_CALIB === false) return 0;
  var L = speechCalibList_(), v = [];
  for (var i = 0; i < L.length; i++) {
    var x = Number(L[i] && L[i].bpc);
    if (isFinite(x) && x >= (Number(CFG.SPEECH_BPC_MIN) || 2000) &&
        x <= (Number(CFG.SPEECH_BPC_MAX) || 9000)) v.push(x);
  }
  if (v.length < (Number(CFG.SPEECH_CALIB_MIN) || 2)) return 0;
  v.sort(function (a, b) { return a - b; });
  var m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/** نرخِ گفتار به نویسه بر ثانیه — اندازه‌گیری‌شده، وگرنه دانهٔ CFG. */
function speechCps_() {
  var bpc = speechBpc_();
  if (bpc > 0) return (((Number(CFG.SAMPLE_RATE) || 24000) * 2) / bpc);
  return Number(CFG.SPEECH_CHARS_PER_SEC) || 13.7;
}

/**
 * و همان نرخ، به **واژه بر دقیقه** — چون پرامپت با واژه حرف می‌زند.
 *
 * ══ چرا این هم باید از یک جا بیاید (۶٫۲۹) ══
 * شش جا در این کد `دقیقه × ۱۵۰` می‌نوشتند و سقف‌ها `نویسه ÷ نرخ`. تا وقتی
 * نرخ ۱۳٫۷ بود این دو تصادفاً یکی درمی‌آمدند (۱۳٫۷ × ۶۰ ≈ ۱۵۰ × ۵٫۵) و
 * هیچ‌کس نفهمید که دو ثابتِ مستقل‌اند. با اصلاحِ نرخ، همان تناقضِ ۵٫۹۰
 * دوباره سر باز کرد: پرامپت ۷٬۱۷۷ نویسه می‌خواست و سقفِ خودش ۵٬۲۴۷ بود.
 * «۱۵۰ واژه در دقیقه» فرضِ گویندهٔ انسانی است، نه اندازه‌گیریِ این گفتارساز.
 */
function speechWpm_() {
  var cw = Number(CFG.CHARS_PER_WORD) || 5.5;
  return Math.max(60, Math.round(speechCps_() * 60 / cw));
}

/**
 * هدفِ *مؤثرِ* «از همه جا از همه رنگ»، به دقیقه — قرینهٔ specialTargetMin_.
 *
 * قسمت ۲۱ این برنامه ۱۲:۴۹ درآمد در برابرِ هدفِ ۱۰ دقیقه و در دو فایل رفت.
 * علتش همان بود: پرامپت ۸٬۲۵۰ نویسه می‌خواست («۱۰ دقیقه × ۱۵۰ واژه») در
 * حالی که یک فایل کمتر از آن جا می‌دهد. برنامهٔ تخصصی از ۵٫۹۰ این نگهبان را
 * داشت و برنامهٔ متنوع نداشت — قرینهٔ نصفه، همان الگویی که ۵٫۹۵ هم دیدیم.
 */
function varietyTargetMin_() {
  var base = Number(CFG.TARGET_MINUTES) || 10;
  var oneFileMin = oneFileMaxChars_() / speechCps_() / 60;
  return Math.max(1, Math.round(Math.min(base, oneFileMin) * 10) / 10);
}

/**
 * ثبتِ اندازه‌گیریِ یک قسمت. بعد از ادغام صدا صدا زده می‌شود، جایی که هم
 * بایتِ واقعی در دست است هم متن.
 *
 * هرگز خطا بالا نمی‌دهد و هرگز مسیرِ انتشار را نگه نمی‌دارد: کالیبراسیون
 * آسایشِ فرداست، نه شرطِ امروز.
 */
function speechCalibRecord_(ep, bytes, label) {
  try {
    if (CFG.SPEECH_CALIB === false) return null;
    var chars = speechChars_(ep), b = Number(bytes) || 0;
    // قسمتِ خیلی کوتاه یا نیمه‌کاره نمونهٔ معتبری نیست.
    if (!(chars > 1500) || !(b > 1000000)) return null;
    var bpc = b / chars;
    if (!isFinite(bpc) || bpc < (Number(CFG.SPEECH_BPC_MIN) || 2000) ||
        bpc > (Number(CFG.SPEECH_BPC_MAX) || 9000)) {
      logLine_('کالیبراسیونِ گفتار رد شد (' + label + '): ' +
               Math.round(bpc) + ' بایت بر نویسه، بیرون از بازهٔ معقول.');
      return null;
    }
    var L = speechCalibList_();
    L.push({ at: Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyy-MM-dd'),
             l: String(label || ''), c: chars, b: b, bpc: Math.round(bpc) });
    var keep = Number(CFG.SPEECH_CALIB_KEEP) || 8;
    while (L.length > keep) L.shift();
    props_().setProperty(PK.SPEECH_CAL, JSON.stringify(L));
    return { chars: chars, bytes: b, bpc: Math.round(bpc) };
  } catch (e) { return null; }
}

/** خطِ روزانهٔ کالیبراسیون — چون چیزی که فقط در Properties بماند دیده نمی‌شود. */
function speechCalibStatus_() {
  var out = { line: '', ok: true, bpc: 0, samples: 0, chars: 0 };
  try {
    var L = speechCalibList_();
    out.samples = L.length;
    out.bpc = Math.round(speechBpc_());
    out.chars = oneFileMaxChars_();
    var fa = function (n) { try { return faDigitsOut_(String(n)); } catch (x) { return String(n); } };
    if (!out.bpc) {
      out.line = 'سقفِ یک فایل: ' + fa(out.chars) + ' نویسه — هنوز از فرمولِ تخمینی، ' +
                 fa(out.samples) + ' اندازه‌گیری ثبت شده.';
      return out;
    }
    out.line = 'سقفِ یک فایل: ' + fa(out.chars) + ' نویسه، از اندازه‌گیریِ ' +
               fa(out.samples) + ' قسمتِ اخیر (' + fa(out.bpc) + ' بایت بر نویسه).';
  } catch (e) {}
  return out;
}

/**
 * ۱۷.۷ — قرینهٔ specialCondense_ برای «از همه جا از همه رنگ».
 *
 * قسمت‌های ۹۴، ۹۵ و ۹۶ (۶ تا ۸ نوامبر) ۱۷:۳۳، ۱۴:۰۵ و ۱۴:۵۹ شدند در برابرِ هدفِ ۱۰ دقیقه، و هر سه
 * در چند فایل رفتند — سه روزِ پشتِ‌هم. پاسِ وفاداری هر بار «بلندتر از یک فایل: ۱» را **می‌دید** و
 * فقط علامت می‌زد؛ درس‌نامه از ۵٫۹۰ فشرده‌سازی در کد داشت و این برنامه نداشت. همان شکلِ «قرینهٔ
 * نصفه» که varietyTargetMin_ هم یک بار داشت، و همان درسِ «سقفی که فقط در پرامپت گفته شود سقف نیست».
 *
 * مرزها همان‌اند: هیچ بخشی نمی‌افتد (همان تعداد، هیچ روایتِ خالی)، شناسه‌ها و رسانه‌ها و لحن از
 * متنِ اصلی می‌مانند و فقط «طرزِ گفتن» عوض می‌شود. اگر نسخهٔ فشرده شرط را نداشت یا کوتاه‌تر نشد،
 * متنِ اصلی می‌ماند — دو فایل بدتر از یک کلیپِ گم‌شده نیست.
 */
function varietyLen_(ep, connection) {
  var t = String(ep.hook || '') + ' \n ' + String(connection || '') + ' \n ' +
          String(ep.intro || '') + ' \n ' + String(ep.outro || '');
  for (var i = 0; i < (ep.sections || []).length; i++) t += ' ' + String((ep.sections[i] || {}).narration || '');
  return t.length;
}
function varietyCondense_(ep, connection, capChars, epNum, gen) {
  var res = { ep: ep, tried: false, from: 0, to: 0 };
  var have = varietyLen_(ep, connection);
  res.from = have; res.to = have;
  if (CFG.VG_CONDENSE === false || !(capChars > 0) || have <= capChars) return res;
  var need = Math.round(capChars * 0.93);
  res.tried = true;
  logLine_('قسمت ' + epNum + ': متن ' + have + ' نویسه است و سقفِ یک فایل ' + capChars +
           '؛ یک‌بار فشرده‌سازی خواسته شد.');
  var L = [
    'این متنِ یک قسمتِ برنامهٔ فارسیِ «' + CFG.SHOW_NAME + '» است و ' + have + ' نویسه دارد.',
    'باید به حدود ' + need + ' نویسه برسد — یعنی حدود ' + Math.round((1 - need / have) * 100) + ' درصد کوتاه‌تر.',
    '',
    'قواعدِ سختِ فشرده‌سازی:',
    '۱) هیچ بخشی را حذف نکن. تعدادِ بخش‌ها و ترتیب و عنوان‌هایشان دقیقاً همان بماند.',
    '۲) هیچ کلیپ، عکس، نام، عدد یا نقل‌قولی را نینداز و نقل‌قول را عیناً نگه دار. آنچه کوتاه می‌شود «طرزِ گفتن» است:',
    '   توضیحِ تکراری، مقدمه‌چینی، جمع‌بندیِ دوباره و جمله‌های پرکننده.',
    '۳) نامِ برنامه، روزِ هفته و تاریخ در قلاب بمانند.',
    '۴) چیزِ تازه‌ای اضافه نکن. همان قواعدِ نگارشی: بی رقم، بی لاتین، بی مارک‌داون، جمله‌های کوتاه.',
    '',
    'متنِ فعلی، به‌شکلِ JSON:',
    JSON.stringify({ title: ep.title || '', hook: ep.hook || '', outro: ep.outro || '', summary: ep.summary || '',
                     sections: (ep.sections || []).map(function (x) {
                       return { heading: x.heading || '', narration: x.narration || '', tone: x.tone || '',
                                sourceIds: x.sourceIds || [] }; }) })
  ];
  var out = null;
  try { out = (gen || geminiText_)(L.join('\n'), EPISODE_SCHEMA); }
  catch (e) { logLine_('فشرده‌سازیِ قسمت ' + epNum + ' انجام نشد: ' + e.message); return res; }
  var ok = !!(out && out.sections && out.sections.length === (ep.sections || []).length);
  if (ok) for (var i = 0; i < out.sections.length; i++) {
    if (!String((out.sections[i] || {}).narration || '').trim()) { ok = false; break; }
  }
  if (!ok) { logLine_('قسمت ' + epNum + ': نسخهٔ فشرده بخشی کم داشت؛ متنِ اصلی نگه داشته شد.'); return res; }
  var m = {};
  for (var k in ep) if (Object.prototype.hasOwnProperty.call(ep, k)) m[k] = ep[k];
  if (String(out.hook || '').trim()) m.hook = out.hook;
  if (String(out.outro || '').trim()) m.outro = out.outro;
  m.sections = ep.sections.map(function (sec, j) {
    var n = {};
    for (var k2 in sec) if (Object.prototype.hasOwnProperty.call(sec, k2)) n[k2] = sec[k2];
    n.narration = out.sections[j].narration;
    return n;
  });
  var now = varietyLen_(m, connection);
  if (now >= have) { logLine_('قسمت ' + epNum + ': نسخهٔ فشرده کوتاه‌تر نشد؛ متنِ اصلی نگه داشته شد.'); return res; }
  logLine_('قسمت ' + epNum + ': متن از ' + have + ' به ' + now + ' نویسه فشرده شد' +
           (now <= capChars ? ' — در یک فایل جا می‌شود.' : ' — هنوز از سقف بالاتر است.'));
  res.ep = m; res.to = now;
  return res;
}

function oneFileMaxChars_() {
  var capB = Number(CFG.MERGE_MAX_BYTES) || 33000000;
  // ── مسیرِ اندازه‌گیری‌شده ──
  // بایت بر نویسه از خروجیِ واقعیِ قسمت‌های اخیر می‌آید و موسیقی و مکث را
  // درونِ خودش دارد، پس هیچ کسرِ جداگانه‌ای لازم نیست.
  var bpc = speechBpc_();
  if (bpc > 0) {
    var mg = Number(CFG.ONE_FILE_MARGIN);
    if (!isFinite(mg) || mg <= 0 || mg > 1) mg = 0.94;
    return Math.max(600, Math.floor(capB * mg / bpc));
  }
  var bytesPerSec = (Number(CFG.SAMPLE_RATE) || 24000) * 2;      // ۱۶ بیت، تک‌کاناله
  var seconds = capB / bytesPerSec;
  // جای موسیقی صریح کنار گذاشته می‌شود.
  //
  // تا پیش از این، سقف فقط از روی گفتار حساب می‌شد و موسیقی روی آن سوار
  // می‌شد. اتفاقاً جا می‌شد — حاشیهٔ ۸ درصدی از پسِ نزدیک به سی ثانیه موسیقی
  // برمی‌آمد. ولی «اتفاقاً جا می‌شود» تضمین نیست: کافی بود طولِ آغاز یا فاصلهٔ
  // میانه‌ها عوض شود تا قسمت بی‌صدا دو تکه شود، و دلیلش هم پیدا نبود.
  seconds -= musicBudgetSec_();
  var cps = Number(CFG.SPEECH_CHARS_PER_SEC) || 13.7;   // دانه، نه اندازه‌گیری
  // ۸٪ حاشیه برای مکث‌ها و نفس‌ها، که در نویسه نمی‌آیند ولی وقت می‌گیرند
  return Math.floor(Math.max(seconds, 60) * cps * 0.92);
}

/** بیشترین ثانیه‌ای که موسیقیِ یک قسمت می‌تواند بگیرد. */
function musicBudgetSec_() {
  if (CFG.MUSIC_ENABLED === false) return 0;
  var intro = Number(CFG.MUSIC_INTRO_SEC) || 0;
  var outro = Number(CFG.MUSIC_OUTRO_SEC) || 0;
  var every = Number(CFG.MUSIC_BRIDGE_EVERY) || 0;
  var bSec = Number(CFG.MUSIC_BRIDGE_SEC) || 0;
  var bridges = 0;
  if (every > 0) {
    // تخمینِ شمارِ تکه‌ها از روی سقفِ خامِ گفتار — دقیق نیست و لازم هم نیست،
    // فقط باید دست‌بالا باشد تا بودجه کم نیاید.
    var rawSec = (Number(CFG.MERGE_MAX_BYTES) || 33000000) / (((Number(CFG.SAMPLE_RATE) || 24000) * 2));
    var chunks = Math.ceil((rawSec * (Number(CFG.SPEECH_CHARS_PER_SEC) || 13.7)) /
                           (Number(CFG.TTS_CHUNK_CHARS) || 1100));
    bridges = Math.max(0, Math.floor(chunks / every));
  }
  return intro + outro + bridges * bSec;
}

/** تخمینِ ثانیهٔ گفتار برای یک متن. */
function speechSeconds_(text) {
  var n = String(text || '').length;
  // همان واحدِ تبدیلِ اندازه‌گیری‌شده، وگرنه تخمینِ دقیقه‌ها هم به همان اندازهٔ
  // سقف خوش‌بین می‌ماند و هر گزارشی «کوتاه‌تر از واقع» می‌شود.
  return Math.round(n / speechCps_());
}

/**
 * پاسِ وفاداری، پیش از صداگذاری.
 *
 * روایت را با متنِ منابعِ همان بخش می‌سنجد و هر عبارتِ نقل‌قول‌مانندی را که در
 * هیچ منبعی نیست علامت می‌زند. این دقیقاً همان چیزی است که در قسمت اول لازم
 * بود: کلمهٔ «هدایت» داخل حدیثِ امیرالمؤمنین (ع) گذاشته شده بود در حالی که
 * منبع «هدیه» داشت، و ترکیبِ بی‌معنیِ «فتنه مِلَل» ساخته شده بود.
 *
 * سنجه محافظه‌کارانه است: فقط عبارت‌های داخلِ گیومه و پنج‌کلمه‌ای‌های بلند را
 * می‌بیند، تا هر جملهٔ عادیِ روایت را «دراوردی» اعلام نکند.
 */
/**
 * عبارت‌های «ماستمالی»: قالب‌های آماده‌ای که پیوندِ ساختگی می‌سازند بی آنکه
 * چیزی از خودِ محتواها بگویند. کاربر صریح خواسته بود پیوندِ میان کلیپ‌ها
 * واقعی باشد، نه «به‌زور با عبارات من‌درآوردی».
 */
var FILLER_PAT = [
  /جالب(?:ه|\s+است)\s+که\s+هر\s+دو/,
  /چه\s+ارتباطی\s+دارند؟?\s*شاید/,
  /(?:به\s*نوعی|به\s+نحوی|یه\s*جورایی|یک\s*جورهایی)\s+(?:می\s*شود\s+گفت|میشه\s+گفت|مرتبط)/,
  /در\s+نگاه\s+اول\s+بی\s*ربط\s+(?:به\s*نظر\s+)?(?:می\s*رسند|میان|می\s*آیند)/,
  /اما\s+اگر\s+(?:خوب\s+)?(?:دقت|فکر)\s+کنیم\s*،?\s*(?:هر\s+دو|همه)/,
  /نخِ?\s+نامرئی/,
  /(?:همه\s*ی|همهٔ)\s+این\s*ها\s+در\s+نهایت\s+به\s+یک\s+چیز\s+(?:بر\s*می\s*گردد|برمی\s*گردند)/,
  /سرنخ(?:ی)?\s+که\s+شاید\s+از\s+نظرتان\s+دور\s+مانده\s+باشد/,
  /در\s+دنیای\s+امروز(?=\s)/,
  /بی\s*شک\s+(?:همه\s*ی|همهٔ)\s+ما/
];

/**
 * عبارت‌های «نصیحت‌گری و تفسیرِ بی‌مبنا».
 *
 * شکایتِ صریحِ صاحبِ برنامه: «حس تفسیرگری و نصیحت‌گری دارد و وفادار به دادهٔ
 * خودِ عکس‌ها نیست». FILLER_PAT پیوندِ ساختگی را می‌گرفت، ولی این یکی جنسِ
 * دیگری است: جمله‌ای که از توصیف به پند می‌پرد («درسی که می‌گیریم…»)، یا از
 * یک عکس، حکمی دربارهٔ جامعه و انسان درمی‌آورد («این نشان می‌دهد که ما…»).
 *
 * هیچ‌کدام از این‌ها در دادهٔ منبع نیست — همه افزودهٔ نویسنده‌اند.
 */
var PREACH_PAT = [
  /درس(?:ی)?\s+که\s+(?:می\s*(?:گیریم|توان\s+گرفت)|باید\s+گرفت)/,
  /(?:به\s+)?ما\s+می\s*آموزد/,
  /یاد(?:مان|ت)\s+باشد\s+که/,
  /(?:این|همین)\s+(?:نشان\s+می\s*دهد|یادآورِ?)\s+(?:که\s+)?(?:ما|جامعه|انسان|بشر)/,
  /(?:بیایید|بیاییم)\s+(?:کمی\s+)?(?:فکر\s+کنیم|بیندیشیم|تأمل\s+کنیم|درنگ\s+کنیم)/,
  /(?:باید|بهتر\s+است)\s+(?:بیاموزیم|یاد\s+بگیریم|قدر\s+بدانیم)/,
  /پیامِ?\s+(?:این|همین)\s+(?:تصویر|عکس|ویدیو|کلیپ)\s+(?:این\s+است|روشن\s+است)/,
  /در\s+(?:دنیای|جهانِ?)\s+(?:پرشتابِ?|شلوغِ?|امروزیِ?)\s+(?:ما|امروز)/,
  /(?:شاید|بی\s*شک)\s+(?:همهٔ?|همه\s*ی)\s+ما\s+(?:هم\s+)?(?:روزی|گاهی|زمانی)/,
  /چیزی\s+که\s+(?:اینجا|در\s+این\s+تصویر)\s+می\s*بینیم\s*،?\s*فقط\s+.{0,20}\s*نیست/,
  /(?:حکایتِ?|قصهٔ?)\s+(?:همهٔ?|همه\s*ی)\s+ماست/,
  /به\s+ما\s+یادآوری\s+می\s*کند\s+که/
];

/** همان سنجه، برای جمله‌های پندآموز. */
function preachHits_(text) {
  var t = txNorm(String(text || ''));
  var out = [];
  for (var i = 0; i < PREACH_PAT.length; i++) {
    var m = t.match(PREACH_PAT[i]);
    if (m) out.push(m[0]);
  }
  return out;
}

function fillerHits_(text) {
  var t = txNorm(String(text || ''));
  var out = [];
  for (var i = 0; i < FILLER_PAT.length; i++) {
    var m = t.match(FILLER_PAT[i]);
    if (m) out.push(m[0]);
  }
  return out;
}

/** بخش‌هایی که واقعاً روایت دارند (تهِ بریدهٔ یک پاسخِ ترمیم‌شده شمرده نمی‌شود). */
function fullSections_(ep) {
  var n = 0, ss = (ep && ep.sections) || [];
  for (var i = 0; i < ss.length; i++) if (ss[i] && String(ss[i].narration || '').trim()) n++;
  return n;
}

/** امتیازِ کاملیِ یک متنِ قسمت — برای انتخاب میان تلاش اول و دوم. */
function epScore_(ep) {
  if (!ep) return -1;
  return fullSections_(ep) * 10 +
         (String(ep.outro || '').trim() ? 3 : 0) +
         (String(ep.summary || '').trim() ? 2 : 0) +
         (String(ep.hook || '').trim() ? 1 : 0) -
         (ep.__repaired ? 6 : 0);
}

/* ══ زمین‌گیریِ متنِ «از همه جا» پیش از صدا (۹.۱۱) ══
 * صاحبِ برنامه پس از قسمتِ ۷۳: «باز هم تفسیرهای بیخودی و الکی و دروغی که درکِ درستی گوینده از کلیپ
 * نداشته». متنِ قسمت با رونوشتِ خودِ کلیپ‌ها سنجیده شد: گفت‌وگوها درست بازگو شده بودند؛ آنچه ساختگی بود
 * سه شکل داشت — توصیفِ تصویری که نویسنده هرگز ندیده («این حرکتِ بدنی و لمسِ مداومِ هندزفری دقیقاً همان
 * تصویری است که باید دید»)، پندی که روی طنز چسبانده شد («شکافِ عمیق میانِ صورتِ رسمی و حقیقتِ درون…
 * زندگی به صحنهٔ یک نمایشِ مضحک تبدیل می‌شود»)، و کلیپِ قسمتِ پیشین که «قبلاً در یک کلیپ دیدیم» خوانده شد.
 * **هر سه از پیش در پرامپت ممنوع بود** (۸-چ، ۸-خ، ۱۷، و همان جملهٔ «نه قبلاً در یک کلیپ دیدیم»).
 * قاعده‌ای که فقط در پرامپت است، قاعده نیست؛ و پاسِ وفاداری فقط گزارش می‌داد تا «قسمتِ بعد» درست شود.
 * پس این دروازه **پیش از صدا** است: یک داورِ جدا هر جمله را کنارِ متنِ کاملِ منبعِ همان بخش می‌گذارد و
 * جمله‌های ساختگی **حذف** می‌شوند — هرگز بازنویسی نمی‌شوند، چون بازنویسی دوباره چیزی می‌سازد. هیچ بخشی
 * خالی نمی‌شود، بیش از سهمِ `GROUND_MAX_CUT` از یک بخش نمی‌رود، و نام/تاریخ/خداحافظی دست نمی‌خورد.
 * مدل در دسترس نبود ⇒ متن همان می‌ماند و گفته می‌شود (باز، نه بسته: بی‌صدا ماندنِ قسمت بدتر است).
 */
var GROUND_SCHEMA = {
  type: 'OBJECT',
  properties: { bad: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
    id: { type: 'STRING' }, kind: { type: 'STRING' }, why: { type: 'STRING' } }, required: ['id', 'kind'] } } },
  required: ['bad']
};

function groundSplit_(t) {
  return (String(t || '').match(/[^.!؟?…]+[.!؟?…]*\s*/g) || []).map(function (x) { return x; })
    .filter(function (x) { return x.trim(); });
}

function groundProtected_(sent) {
  var t = String(sent || '');
  return t.indexOf(String(CFG.SHOW_NAME || '###')) >= 0 || /سلام|خدا\s*نگه|تا\s*فردا|برنامهٔ?\s*دیگر|امروز\s+\S+\s+\d|۱۴۰\d|۲۰\d\d/.test(t);
}

/** «قبلاً در یک کلیپ دیدیم» ⇒ «در یکی از قسمت‌های پیشینِ همین برنامه دیده بودیم» — بی مدل. */
function groundPastRef_(t) {
  return String(t || '').replace(/قبلاً\s*(?:هم\s*)?(?:در|توی)\s*(?:یک|یه|همین|این)?\s*(?:کلیپ|ویدئو|ویدیو|فیلم)(?:ی)?\s*(?:دیگر|دیگری)?\s*(دیدیم|دیده‌ایم|دیده بودیم|شنیدیم)/g,
    'در یکی از قسمت‌های پیشینِ همین برنامه $1');
}

function groundEpisode_(ep, items, opt) {
  opt = opt || {};
  var out = { ok: true, judged: false, removed: 0, pastRef: 0, kinds: {}, samples: [], why: '' };
  if (!ep || !ep.sections) return out;
  var byId = {};
  (items || []).forEach(function (it) {
    // ۲۳.۳: هرگز کمتر از آنچه نویسنده از همین منبع دید (۲۶۰۰ بود)
    byId[String(it.id)] = '[' + it.id + '] ' + [it.topic, it.msg, it.summary, it.body].filter(String).join(' · ')
      .slice(0, ITEM_SEEN_.topic + ITEM_SEEN_.msg + ITEM_SEEN_.summary + ITEM_SEEN_.body + 20);
  });
  var allSrc = Object.keys(byId).map(function (k) { return byId[k]; }).join('\n');
  // ۱) ارجاعِ گذشته — قطعی
  ['hook', 'outro'].forEach(function (k) {
    var b = String(ep[k] || ''), a = groundPastRef_(b);
    if (a !== b) { out.pastRef++; ep[k] = a; }
  });
  ep.sections.forEach(function (sec) {
    var b = String(sec.narration || ''), a = groundPastRef_(b);
    if (a !== b) { out.pastRef++; sec.narration = a; }
  });
  // ۲) داوریِ جمله‌به‌جمله
  var units = [];                       // {id, where, si, k, text}
  var L = [];
  L.push('تو داورِ وفاداریِ متنِ یک پادکستِ فارسی هستی. نویسنده **هیچ کلیپی را ندیده**؛ تنها چیزی که از هر');
  L.push('رسانه دارد همین «منبع» است (خلاصه و گفتارِ داخلِ آن). هر جمله را با منبعِ بخشِ خودش بسنج و فقط این‌ها را');
  L.push('در bad بیاور:');
  L.push('— «تصویر»: جمله‌ای که چیزی دیدنی را توصیف یا تفسیر می‌کند (حرکت، اشاره، چهره، لباس، صحنه، «همان تصویری که باید دید»)');
  L.push('  که در منبع نیامده.');
  L.push('— «پند»: نتیجهٔ اخلاقی، درسِ زندگی، تعمیمِ فلسفی یا تشخیصِ اجتماعی که در منبع نیست — به‌ویژه روی محتوای طنز.');
  L.push('— «ادعا»: واقعیت، انگیزه، احساس یا علتی که در منبع نیست.');
  var story = opt.mode === 'comedy' || opt.mode === 'eerie';
  if (story) {
    /* ۹.۱۴: در قسمتِ طنز/رازآلود، «تفسیر» خودش خطاست — قسمتِ ۷۳ را همین خراب کرد. */
    L.push('— «تفسیر»: این قسمت ' + (opt.mode === 'comedy' ? 'طنز' : 'رازآلود') + ' است. جمله‌ای که شوخی (یا چرخش) را توضیح');
    L.push('  می‌دهد، آن را به مفهوم یا «منطق» تبدیل می‌کند، آیتم‌ها را زیرِ یک مفهوم جمع می‌کند («همین منطق … تکرار');
    L.push('  می‌شود»، «شکافِ میانِ صورت و حقیقت»)، یا لحنِ گزارشِ اجتماعی به آن می‌دهد.');
    L.push('بازگوییِ گفت‌وگوها، معرفیِ کلیپ و گذارِ ساده بد **نیست**؛ جمع‌بندیِ مفهومی بد است. در تردید، بد نیست.');
    L.push('kind فقط یکی از: تصویر | پند | ادعا | تفسیر. why: یک عبارتِ کوتاه.');
  } else {
    L.push('بازگوییِ گفت‌وگوها، معرفیِ کلیپ، گذار به بخشِ بعد، و جمع‌بندیِ «آنچه دیدیم» بد **نیست**. در تردید، بد نیست.');
    L.push('kind فقط یکی از: تصویر | پند | ادعا. why: یک عبارتِ کوتاه.');
  }
  L.push('');
  var addSent = function (where, si, txt, src) {
    var ss = groundSplit_(txt);
    for (var k = 0; k < ss.length; k++) {
      var id = where.charAt(0) + si + '.' + k;
      units.push({ id: id, where: where, si: si, k: k, text: ss[k] });
      L.push(id + ') ' + ss[k].trim().slice(0, 400));
    }
    return ss.length;
  };
  ep.sections.forEach(function (sec, si) {
    var src = (sec.sourceIds || []).map(function (x) { return byId[String(x)] || ''; }).filter(String).join('\n') || allSrc;
    L.push('### بخش ' + (si + 1) + ' — منبع:');
    /* ۲۳.۳: ۵۰۰۰ بود. بخشِ سه‌چهارمنبعی از آن بلندتر است (قسمت‌های ۱۱۰ و ۱۲۱: ۵٬۶۳۵ و ۵٬۸۵۲ نویسه)، و داوری که تهِ منبعِ
       آخر را ندیده، جملهٔ وفادار را «ادعا» می‌خوانَد — و این‌جا «ادعا» یعنی جمله **حذف می‌شود**. */
    L.push(src.slice(0, Math.max(5000, Number(CFG.GROUND_SRC_CHARS) || 24000)));
    L.push('جمله‌ها:');
    addSent('s', si, sec.narration, src);
    L.push('');
  });
  L.push('### پایانِ برنامه — منبع: همهٔ منبع‌های بالا. جمله‌ها:');
  addSent('outro', 0, ep.outro, allSrc);
  var r = null;
  try { r = (opt.judge || geminiText_)(L.join('\n'), GROUND_SCHEMA, 4096); }
  catch (e) { out.why = 'داور جواب نداد: ' + String(e.message || e).slice(0, 80); return out; }
  out.judged = true;
  var bad = {};
  ((r && r.bad) || []).forEach(function (b) {
    var k = String(b.kind || '').trim();
    if (['تصویر', 'پند', 'ادعا'].concat(story ? ['تفسیر'] : []).indexOf(k) < 0) return;
    bad[String(b.id || '').trim()] = { kind: k, why: String(b.why || '').slice(0, 80) };
  });
  var cutMax = Math.max(0, Math.min(0.6, Number(CFG.GROUND_MAX_CUT) || 0.4));
  var apply = function (where, si, setter, txt) {
    var us = units.filter(function (u) { return u.where === where && u.si === si; });
    if (!us.length) return;
    var flagged = us.filter(function (u) { return bad[u.id] && !groundProtected_(u.text); });
    var limit = Math.floor(us.length * cutMax);
    if (where === 'outro') limit = Math.max(limit, us.length - 1);   // پایان: هرچه پند بود برود، دست‌کم یک جمله بماند
    if (!flagged.length) return;
    flagged = flagged.slice(0, Math.max(0, Math.min(limit, us.length - 1)));
    if (!flagged.length) return;
    var drop = {};
    flagged.forEach(function (u) {
      drop[u.k] = 1; out.removed++;
      out.kinds[bad[u.id].kind] = (out.kinds[bad[u.id].kind] || 0) + 1;
      if (out.samples.length < 6) out.samples.push('[' + bad[u.id].kind + '] ' + u.text.trim().slice(0, 140));
    });
    setter(us.filter(function (u) { return !drop[u.k]; }).map(function (u) { return u.text; }).join('').trim());
  };
  ep.sections.forEach(function (sec, si) { apply('s', si, function (t) { sec.narration = t; }); });
  apply('outro', 0, function (t) { ep.outro = t; });
  return out;
}

function fidelityCheck_(ep, items, when, showName, opt) {
  opt = opt || {};
  var byId = {}, allText = '';
  for (var i = 0; i < items.length; i++) {
    var t = txNorm([items[i].topic, items[i].msg, items[i].summary, items[i].body].join(' '));
    byId[String(items[i].id)] = t;
    allText += ' ' + t;
  }
  var flags = [];

  for (var s = 0; s < ep.sections.length; s++) {
    var sec = ep.sections[s];
    var ids = sec.sourceIds || [];
    var scope = '';
    for (var k = 0; k < ids.length; k++) scope += ' ' + (byId[String(ids[k])] || '');
    if (!scope.trim()) scope = allText;      // بخشِ بی‌منبع: با همهٔ منابع بسنج

    var nar = String(sec.narration || '');
    // ۱) عبارت‌های داخل گیومه — یعنی چیزی که به‌عنوان نقل‌قول ارائه شده
    var quoted = nar.match(/[«"']([^»"']{12,220})[»"']/g) || [];
    for (var q = 0; q < quoted.length; q++) {
      var inner = txNorm(quoted[q].replace(/^[«"']|[»"']$/g, ''));
      if (!inner || inner.length < 12) continue;
      if (!phraseSupported_(inner, scope) && !phraseSupported_(inner, allText)) {
        flags.push({ section: sec.heading, kind: 'نقل‌قول', text: inner.slice(0, 160) });
      }
    }
    // ۲) واژه‌های بلندِ غیرفارسی‌نویس یا نویسه‌های عربیِ ناهمخوان
    var arabic = nar.match(/[يكة]/g);
    if (arabic && arabic.length) {
      flags.push({ section: sec.heading, kind: 'نویسهٔ عربی',
                   text: 'در متن ' + arabic.length + ' نویسهٔ عربی (ي/ك/ة) هست که فارسی خوانده نمی‌شود' });
    }
    // ۳) جمله‌های خیلی بلند
    var sents = nar.split(/[.!؟?]+/);
    for (var z = 0; z < sents.length; z++) {
      var wc = sents[z].trim().split(/\s+/).filter(Boolean).length;
      if (wc > CFG.MAX_SENTENCE_WORDS) {
        flags.push({ section: sec.heading, kind: 'جملهٔ بلند',
                     text: wc + ' کلمه: ' + sents[z].trim().slice(0, 120) });
      }
    }
    // ۴) پیوندِ ساختگی با عبارت‌های آماده
    var fl = fillerHits_(nar);
    for (var y = 0; y < fl.length; y++) {
      flags.push({ section: sec.heading, kind: 'پیوند ساختگی', text: fl[y].slice(0, 120) });
    }
    // ۴-ب) پند و تفسیرِ بی‌مبنا — جمله‌ای که از توصیف به نصیحت می‌پرد
    var pr = preachHits_(nar);
    for (var w2 = 0; w2 < pr.length; w2++) {
      flags.push({ section: sec.heading, kind: 'نصیحت‌گری', text: pr[w2].slice(0, 120) });
    }
  }

  // ۵) قلاب و پیوند هم نباید ماستمالی باشند
  // ep.intro / ep.connection در طرحوارهٔ قسمت نیستند؛ جملهٔ پیوندِ سردبیر از
  // بیرون به همین‌جا داده می‌شود تا آن هم وارسی شود.
  var joint = String(ep.hook || '') + ' \n ' + String(ep.connection || '') + ' \n ' +
              String(ep.intro || '') + ' \n ' + String(ep.outro || '');
  var fj = fillerHits_(joint);
  for (var g = 0; g < fj.length; g++) {
    flags.push({ section: 'قلاب/پیوند', kind: 'پیوند ساختگی', text: fj[g].slice(0, 120) });
  }
  var pj = preachHits_(joint);
  for (var g2 = 0; g2 < pj.length; g2++) {
    flags.push({ section: 'قلاب/پیوند', kind: 'نصیحت‌گری', text: pj[g2].slice(0, 120) });
  }

  // ۵-ب) طولِ کل: قسمتی که از سقف بگذرد ناگزیر دو فایل می‌شود.
  // این را همین‌جا علامت می‌زنیم چون تنها جایی است که کلِ متن یکجا در دست است.
  // «انتظارِ یک فایل» برای هر برنامه فرق دارد: «از همه جا از همه رنگ» هدفش ۱۰
  // دقیقه است و باید در یک فایل جا شود؛ «درس‌نامه» هدفش ۱۵ دقیقه است و در این
  // نرخِ نمونه‌برداری اصلاً نمی‌تواند — علامت‌زدنش هر روز، هشدارِ دروغ است.
  if (CFG.ONE_FILE_STRICT !== false && opt.expectOneFile !== false) {
    var allText = String(joint || '');
    for (var q2 = 0; q2 < (ep.sections || []).length; q2++) {
      allText += ' ' + String((ep.sections[q2] || {}).narration || '');
    }
    var capC = oneFileMaxChars_();
    if (allText.length > capC) {
      flags.push({ section: 'کلِ قسمت', kind: 'بلندتر از یک فایل',
                   text: allText.length + ' نویسه در برابرِ سقفِ ' + capC +
                         ' (~' + Math.round(speechSeconds_(allText) / 60) + ' دقیقه) — ' +
                         'صدا در یک فایل جا نمی‌شود و قسمت دو تکه خواهد شد.' });
    }
  }

  // ۶) نامِ برنامه باید در آغاز گفته شود — مثل هر برنامهٔ رادیوییِ واقعی.
  if (showName) {
    var hookOnly = txNorm(String(ep.hook || '') + ' ' + String(ep.intro || ''))
                     .replace(/\u0654/g, '');
    var want = txNorm(String(showName)).replace(/\u0654/g, '');
    // نیم‌فاصله در نامِ برنامه ممکن است در خروجی فاصلهٔ ساده شده باشد
    var loose = function (x) { return String(x).replace(/[\s\u200c]+/g, ''); };
    if (hookOnly.indexOf(want) === -1 && loose(hookOnly).indexOf(loose(want)) === -1) {
      flags.push({ section: 'قلاب/پیوند', kind: 'نام برنامه نیامده',
                   text: 'نامِ «' + showName + '» در آغاز برنامه گفته نشده است' });
    }
  }

  // ۷) تاریخ و روز هفته باید گفته شود (خواستهٔ صریح کاربر). سرِ برنامه را
  // می‌سنجیم، نه کلِ متن — چون قرار بود همان اول شنیده شود.
  if (when && (when.weekday || when.jalali)) {
    // «هٔ» اضافه (دوشنبهٔ نوزدهم) را برمی‌داریم، وگرنه شکلِ درست و رایجِ فارسی
    // «گفته نشده» شمرده می‌شد. txNorm این نویسه (U+0654) را پاک نمی‌کند.
    var deHamza = function (x) { return String(x || '').replace(/\u0654/g, ''); };
    var head = deHamza(txNorm(String(ep.hook || '') + ' ' + String(ep.intro || '') + ' ' +
               ((ep.sections && ep.sections[0]) ? String(ep.sections[0].narration || '') : '')));
    var miss = [];
    if (when.weekday && head.indexOf(deHamza(txNorm(when.weekday))) === -1) miss.push('روز هفته');
    if (when.jalali) {
      // فقط «روز» و «ماه» سنجیده می‌شوند. سال در todayWords_ با حروف نوشته
      // می‌شود («هزار و چهارصد و پنج») و اجبار به گفتنِ کاملِ آن، هر قلابِ
      // درستی را هم علامت می‌زد. واژه‌های یک‌دوحرفی («و») هم کنار می‌روند.
      var jp = deHamza(txNorm(when.jalali)).split(/\s+/)
                 .filter(function (x) { return x.length > 2 && x !== 'و'; }).slice(0, 2);
      var jHit = 0;
      for (var jj = 0; jj < jp.length; jj++) if (head.indexOf(jp[jj]) !== -1) jHit++;
      if (jp.length && jHit < jp.length) miss.push('تاریخ شمسی');
    }
    if (miss.length) {
      flags.push({ section: 'قلاب/پیوند', kind: 'تاریخ نیامده',
                   text: miss.join(' و ') + ' در آغاز برنامه نیامده است (' +
                         String(when.spoken || '').slice(0, 80) + ')' });
    }
  }
  return flags;
}

/**
 * فشرده‌سازیِ یکسانِ متن: واژه‌های کوتاه («را»، «به»، «و») حذف می‌شوند.
 * هر دو طرفِ مقایسه باید از همین صافی رد شوند، وگرنه پنجره‌های پنج‌کلمه‌ایِ
 * نقل‌قول هیچ‌وقت با متنِ منبع جور درنمی‌آیند و هر نقل‌قولِ درستی هم
 * «بی‌پشتوانه» اعلام می‌شود.
 */
function compactWords_(s) {
  return txNorm(String(s || '')).replace(/[^؀-ۿa-z0-9 ]/g, ' ')
    .split(/\s+/).filter(function (x) { return x.length > 2; }).join(' ');
}

/** آیا این عبارت در متنِ منابع پشتیبانی می‌شود؟ (پوششِ پنجره‌های پنج‌کلمه‌ای) */
function phraseSupported_(phrase, scope) {
  var cs = compactWords_(scope);
  var w = compactWords_(phrase).split(' ').filter(Boolean);
  if (w.length < 5) return w.length ? cs.indexOf(w.join(' ')) !== -1 : true;
  var win = 5, total = 0, hit = 0;
  for (var i = 0; i + win <= w.length; i++) {
    total++;
    if (cs.indexOf(w.slice(i, i + win).join(' ')) !== -1) hit++;
  }
  if (!total) return true;
  return (hit / total) >= (CFG.QUOTE_SUPPORT_RATIO || 0.6);
}

/**
 * دستورهای بازِ گزارش را برای یک مرحلهٔ خاص فیلتر می‌کند.
 * سردبیر فقط دستورهای مربوط به گزینش را می‌بیند و نویسنده همه را — چون
 * ریختنِ همهٔ دستورها در هر دو پرامپت، هم طولانی است و هم گیج‌کننده.
 */
function filterOrders_(orders, cats) {
  if (!orders || !orders.length) return [];
  if (!cats) return orders;
  var out = [];
  for (var i = 0; i < orders.length; i++) {
    var c = String(orders[i].cat || '');
    for (var j = 0; j < cats.length; j++) {
      if (c.indexOf(cats[j]) !== -1) { out.push(orders[i]); break; }
    }
  }
  return out;
}

/** «۵ ویدیو، ۴ عکس، ۲ فایل صوتی، ۱ سند» — برای اینکه نویسنده ترکیب را بداند. */
function kindBreakdown_(items) {
  var c = { 'ویدیو': 0, 'عکس': 0, 'صدا': 0, 'سند': 0 };
  for (var i = 0; i < items.length; i++) c[kindOf_(items[i])]++;
  var lbl = { 'ویدیو': 'ویدیو', 'عکس': 'عکس', 'صدا': 'فایل صوتی', 'سند': 'سند' };
  var out = [];
  for (var k in c) if (c.hasOwnProperty(k) && c[k]) out.push(c[k] + ' ' + lbl[k]);
  return out.length ? out.join('، ') : 'بدون منبع';
}

/* ══ ژانر، قالب را می‌سازد — نه یک خط در میانِ چهل قاعده (۹.۱۴) ══
 * صاحبِ برنامه پس از نمونهٔ سومِ ۷۳: «گوینده می‌زند تو ذوقِ آدم — مثلِ کسی که برایش جوک تعریف می‌کنی و با
 * سؤال‌های فلسفی موشکافی‌اش می‌کند … گویا اصلاً درک نمی‌شود چه نوع محتوایی بیان می‌شود … هم نوعِ گویندگی،
 * هم متن، هم موسیقی». ریشه‌یابی روی خودِ قسمتِ ۷۳ (هر پنج آیتم «طنز و سرگرمی»، خوانشِ سردبیر طنز):
 *   ۱) **قالبِ نوشتن یکی بود برای همهٔ ژانرها** — یک مقاله: «روایت را حولِ همین نخ بساز»، پیوندِ معنایی
 *      میانِ هر دو آیتم، پنج بخشِ هم‌وزن، و «جمع‌بندی». ۸-ر («طنز را طنز بخوان») یک خط بود و قالب بر آن
 *      غالب شد: عنوان «قالب‌های جدی در آیینهٔ شوخی»، پل‌های «همین منطقِ عجیب … تکرار می‌شود»، و بخشِ پنجمی
 *      سراسر تفسیر («شکافِ عمیقِ میانِ صورتِ رسمی و حقیقتِ درونِ آن»). و برای پر کردنِ شمارِ واژه، هر
 *      دیالوگ خط‌به‌خط با صحنه‌آرایی بازگو شد — شوخیِ توضیح‌داده‌شده.
 *   ۲) **سرشتِ صدا از واژه‌های متن حدس زده می‌شد** (`voiceRegister_`): بخشِ «نشستِ خبری … بحرانِ کم‌آبی …
 *      خانواده» رجیسترِ «هشدار / خبری / اجتماعی» گرفت — طنز با صدای گزارشِ اجتماعی.
 *   ۳) **پایانِ همهٔ قسمت‌ها** «آرام‌تر، جمع‌بندی‌کننده و ماندگار» خوانده می‌شد، و موسیقی ژانر را نمی‌دانست.
 * حالا ژانرِ غالبِ آیتم‌ها (از خوانشِ خودِ سردبیر) **قالب** را انتخاب می‌کند: ساختِ متن، سرشتِ صدا، لحنِ
 * پایان، و موسیقی — یک تعریف در `VARIETY_MODES`، خوانده از چهار جا. */
var VARIETY_MODES = {
  comedy: { genres: ['طنز', 'هجو'], name: 'طنز',
            tone: 'سرخوش و بازیگوش، با لبخند در صدا؛ ضرب‌آهنگِ تندتر و مکثِ کوتاه پیش از پانچ‌لاین',
            reg: ['طنز', 'سرزنده', 'سبک'],
            outro: 'این پایانِ برنامه است: سبک و خندان، با همان حالِ شوخی — نه جمع‌بندیِ جدی و نه لحنِ پندآموز.',
            music: 'بازیگوش، شاد و کمیک — نه حماسی، نه غمگین، نه رازآلود' },
  eerie:  { genres: ['ترسناک', 'عجیب'], name: 'رازآلود',
            tone: 'آهسته و رازآلود، مثلِ قصه‌گوی شب؛ پیش از چرخشِ پایانی مکث کن',
            reg: ['روایت', 'آرام'],
            outro: 'این پایانِ برنامه است: آرام و رازآلود، بی پند و بی توضیحِ آنچه گفته شد.',
            music: 'تعلیقی و رازآلود، کم‌نور — نه شاد' },
  tender: { genres: ['تراژیک', 'احساسی'], name: 'احساسی',
            tone: 'نرم و آهسته، محترمانه؛ بی شوخی و بی اغراق',
            reg: ['احساسی', 'آرام', 'ملایم'],
            outro: 'این پایانِ برنامه است: آرام و محترمانه، بی پند.',
            music: 'آرام و احساسی، کم‌حجم' }
};

/** ژانرِ غالب: سهمِ ≥۶۰٪ از آیتم‌های ژانردار؛ بی ژانر، از برچسبِ دسته (فقط طنز). وگرنه «mixed». */
function varietyMode_(items, cat) {
  var n = 0, cnt = {};
  (items || []).forEach(function (it) {
    var g = String((it && it.genre) || '').trim();
    if (!g) return;
    n++;
    for (var k in VARIETY_MODES) {
      if (Object.prototype.hasOwnProperty.call(VARIETY_MODES, k) && VARIETY_MODES[k].genres.indexOf(g) !== -1) cnt[k] = (cnt[k] || 0) + 1;
    }
  });
  var share = Math.max(0.5, Math.min(1, Number(CFG.VARIETY_MODE_SHARE) || 0.6));
  if (n >= 2) {
    for (var m in cnt) if (Object.prototype.hasOwnProperty.call(cnt, m) && cnt[m] / n >= share) return m;
    return 'mixed';
  }
  return /طنز|سرگرمی|کمدی/.test(String(cat || '')) ? 'comedy' : 'mixed';
}

/** قالبِ نوشتن برای هر ژانر — در بالای پرامپت، پیش از قاعده‌های عمومی، چون قالب است نه سلیقه. */
function varietyFormatLines_(mode) {
  if (mode === 'comedy') {
    return [
      '══ قالبِ این قسمت: بستهٔ طنز — مهم‌تر از هر قاعدهٔ دیگری ══',
      'آیتم‌های امروز طنزند. برنامه را مثلِ دوستی اجرا کن که کلیپ‌های بامزه را برای جمع تعریف می‌کند — نه مثلِ',
      'مجری‌ای که دربارهٔ آن‌ها گزارشِ تحلیلی می‌دهد. شنونده برای خندیدن آمده؛ کارِ تو این است که خنده را خراب نکنی.',
      '• هر بخش یک آیتم (یا دو آیتمِ خیلی کوتاه): یکی دو جمله موقعیت را می‌چیند، بعد خودِ شوخی با ضرب‌آهنگ؛',
      '  پانچ‌لاین را جلوتر لو نده و پس از آن توضیحش نده.',
      '• دیالوگ را خط‌به‌خط با صحنه‌آرایی («زن داد می‌زند… مرد گوشش را می‌گیرد و می‌گوید…») بازگو نکن؛ دو سه',
      '  تکهٔ کلیدیِ همان دیالوگ را عیناً نقل کن و بس. شوخیِ تعریف‌شده‌ی کامل، شوخیِ کشته‌شده است.',
      '• هیچ جمله‌ای که شوخی را به «مفهوم» تبدیل کند. نمونه‌های واقعی از قسمتِ ۷۳ که دقیقاً همین را خراب کردند و',
      '  نباید تکرار شوند: عنوانِ «قالب‌های جدی در آیینهٔ شوخی»؛ «همین منطقِ عجیب در راهروهای شرکت‌ها هم تکرار',
      '  می‌شود»؛ «این حرکت … تضادِ تلخ و خنده‌دارش را آشکار می‌کند»؛ «شکافِ عمیقِ میانِ صورتِ رسمی و حقیقتِ درونِ',
      '  آن»؛ «زندگی به صحنهٔ یک نمایشِ مضحک تبدیل می‌شود».',
      '• نخِ سردبیر فقط ترتیبِ چیدن است — آن را بلند نگو، تفسیرش نکن، از آن نتیجه نگیر.',
      '• گذار میانِ آیتم‌ها: یک جملهٔ کوتاه و بامزه، یا ساده («و اما کلیپِ بعدی…»). پیوندِ مفهومی نساز.',
      '• هیچ بخشِ «جمع‌بندی» یا «بسته‌بندی» نساز؛ همهٔ بخش‌ها آیتم‌اند. outro یکی دو جمله: برگشت به یکی از',
      '  شوخی‌ها و خداحافظی.',
      '• title: بامزه و از دلِ یکی از شوخی‌ها — نه یک عنوانِ مفهومی.',
      '• tone هر بخش: لحنِ اجرای کمدی، مثلاً «سرخوش و بازیگوش، مکثِ کوتاه پیش از پانچ‌لاین» یا «دستپاچه و',
      '  بامزه، تند». «رسمی»، «تحلیلی»، «خبری» یا «تأمل‌برانگیز» برای بخشِ طنز ممنوع.',
      ''];
  }
  if (mode === 'eerie') {
    return [
      '══ قالبِ این قسمت: قصه‌های رازآلود — مهم‌تر از هر قاعدهٔ دیگری ══',
      'مثلِ قصه‌گوی شب تعریف کن: موقعیت، تعلیق، و چرخشِ پایانی دست‌نخورده. چرخش را لو نده و پس از آن توضیحش نده.',
      'هیچ تفسیر، تحلیل یا پندی. گذارها ساده. بخشِ جمع‌بندیِ مفهومی نساز.', ''];
  }
  if (mode === 'tender') {
    return [
      '══ قالبِ این قسمت: روایتِ احساسی — مهم‌تر از هر قاعدهٔ دیگری ══',
      'آرام و محترمانه روایت کن؛ نقل‌ها را عیناً بیاور و بگذار خودشان اثر کنند. شوخی ممنوع، پند ممنوع،',
      'و احساسی که در منبع نیست نساز.', ''];
  }
  return [
    '══ ژانرِ هر آیتم، قالبِ بخشِ همان آیتم است ══',
    'آیتم‌های امروز ژانرهای گوناگون دارند («ژانر» و «خوانشِ سردبیر» را ببین). هر بخش را با حالِ ژانرِ آیتمِ',
    'خودش بنویس و tone آن بخش را هم از همان بگیر: طنز با ضرب‌آهنگِ شوخی و بی تفسیر، ماجرای رازآلود با تعلیق،',
    'خبر خبری، و تلخ با احترام. یک قالبِ تحلیلی روی همه نکش.', ''];
}

/* ══ آنچه نویسنده از هر آیتم می‌بیند — یک تعریف، دو خواننده (۲۳.۳) ══
 * داورِ شبانه («سنجهٔ محتوا»، بخشِ ۲۴) متنِ نهایی را با منبع می‌سنجد، ولی از هر منبع فقط ۹۰۰ نویسه می‌دید، در حالی که
 * نویسنده از همان آیتم تا ۳۷۰۰ نویسه دیده بود. نتیجه ۳۵ روز «فراتر از خام» بود برای جزئیاتی که در خودِ فایل بودند
 * (سنجیده روی یازده قسمتِ واقعی: داور ۱۹ تا ۴۲ درصدِ متنِ فایل را می‌دید)، و هر روز دستوری به نویسنده که کمتر بگوید.
 * حالا هر دو از همین تابع می‌خوانند: سقفِ نویسنده عوض شود، عکسِ داور هم با آن عوض می‌شود. */
var ITEM_SEEN_ = { topic: 500, msg: 500, summary: 900, body: 1600, vibe: 200 };

function itemSeenText_(it) {
  it = it || {};
  var cut = function (k) { return String(it[k] === null || it[k] === undefined ? '' : it[k]).slice(0, ITEM_SEEN_[k]); };
  return 'نوع: ' + it.kind + '\n' +
    // فایل‌های بلند تکه‌تکه تحلیل شده‌اند و این خلاصه از سراسرشان جمع شده،
    // نه از ابتدایشان. نویسنده باید بداند با یک اثرِ بلند طرف است.
    (it.parts ? 'حجم منبع: ' + it.parts + ' (خلاصه از سراسر فایل)\n' : '') +
    (it.role ? 'نقش در روایت: ' + it.role + '\n' : '') +
    /* خوانشِ سردبیر (۸.۹۹) — این آیتم واقعاً چیست و اگر طنز است شوخی‌اش کجاست. نویسنده پیش‌تر
       فقط برچسبِ دسته را داشت و طنز را با عینکِ «اجتماعی» و «معنوی» می‌خواند. */
    (it.genre ? 'ژانر: ' + it.genre + '\n' : '') +
    (it.reading ? 'خوانشِ سردبیر: ' + it.reading + '\n' : '') +
    (it.reused ? 'این آیتم پیش‌تر در قسمتِ ' + it.used + ' آمده؛ این‌جا عضوِ کاملِ سیر است.\n' : '') +
    'تاریخ: ' + (it.date === null || it.date === undefined ? '' : it.date) + '\n' +
    'موضوع: ' + cut('topic') + '\n' +
    'پیام کلیدی: ' + cut('msg') + '\n' +
    'خلاصه: ' + cut('summary') + '\n' +
    /* ۹.۱۱: از ۷۰۰ — گفتارِ یک کلیپِ یک‌دقیقه‌ای بیش از ۷۰۰ نویسه است و نیمهٔ بریده را نویسنده حدس می‌زد. */
    (it.body ? 'متن/گفتار داخل فایل: ' + cut('body') + '\n' : '') +
    (it.vibe ? 'حال‌وهوا: ' + cut('vibe') + '\n' : '');
}

function buildPrompt_(cat, items, theme, connection, refs, when, orders, route, mode) {
  mode = mode || varietyMode_(items, cat);
  var comedy = mode === 'comedy', story = comedy || mode === 'eerie';
  function block(list, label) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      out.push('### ' + label + ' ' + (i + 1) + '\n' + 'شناسه: ' + list[i].id + '\n' + itemSeenText_(list[i]));
    }
    return out.join('\n');
  }

  var targetMin = varietyTargetMin_();
  var words = Math.round(targetMin * speechWpm_());
  /* طنزِ پرشده با بازگوییِ خط‌به‌خطِ دیالوگ، طنزِ کشته‌شده است: هدفِ کوتاه‌تر، نه سقفِ کوتاه‌تر. */
  if (story) words = Math.round(words * Math.max(0.5, Math.min(1, Number(CFG.VARIETY_STORY_LEN) || 0.8)));
  var capChars = oneFileMaxChars_();
  var L = [
    'تو نویسندهٔ برنامهٔ رادیوییِ فارسیِ «' + CFG.SHOW_NAME + '» هستی — ' + CFG.SHOW_TAGLINE + '.',
    'یک قسمت بنویس که یک گویندهٔ حرفه‌ای قرار است آن را اجرا کند. این متن قرار نیست خوانده',
    'شود؛ قرار است شنیده شود. اسمِ برنامه گویای کارش است: در هر قسمت از دسته‌ها و نوع‌های',
    'گوناگون کنار هم حرف می‌زنیم — کلیپ و صدا و عکس و سند.',
    '',
    // دستورهای بازِ بازبینی، پیش از هر قاعدهٔ دیگری — چون همین‌ها ایرادهایی‌اند
    // که در قسمتِ قبل واقعاً رخ داده‌اند.
    instructionBlock_(orders,
      'مهم‌ترین بخش: اصلاح‌هایی که بازبینِ قسمتِ قبل خواسته. این‌ها بر همهٔ قاعده‌های ' +
      'زیر مقدم‌اند و رعایتشان اجباری است:'),
    'تاریخ امروز: ' + when.spoken,
    'دستهٔ این قسمت: «' + cat + '»',
    'تعداد منابع اصلی: ' + items.length + ' (' + kindBreakdown_(items) + ')' +
      (refs && refs.length ? ' به‌علاوهٔ ' + refs.length + ' ارجاع به قسمت‌های گذشته' : ''),
    ''
  ];

  L = L.concat(varietyFormatLines_(mode));
  if (theme) {
    L.push('نخِ مشترکی که سردبیر پیدا کرده: «' + theme + '»');
    if (connection && !story) L.push('پیوند از این‌جا می‌آید: ' + connection);
    if (route) L.push('ترتیبِ رفتن به پیشنهادِ سردبیر: ' + route);
    if (story) {
      L.push('این نخ فقط ترتیبِ چیدن است: آن را در متن نگو و از آن مفهوم و نتیجه نساز.');
    } else {
      L.push('روایت را حولِ همین نخ بساز. این نخ از دلِ خودِ محتوا بیرون آمده، پس');
      L.push('لازم نیست چیزی به آن اضافه کنی تا به هم وصل شود.');
    }
    L.push('');
  }

  L = L.concat([
    'قواعد سخت‌گیرانه:',
    '۱) فقط و فقط از اطلاعات آیتم‌های زیر استفاده کن. هیچ واقعیت، آمار، نام یا نقل‌قولی از خودت اضافه نکن.',
    '۲) اگر دربارهٔ چیزی مطمئن نیستی، دربارهٔ آن حرف نزن. حدس و گمان ممنوع.',
    '   اگر منبع جنسیت، شغل، مکان یا زمانِ کسی را نگفته، تو هم نگو.',
    '۳) نوع‌های مختلف منبع — ویدیو، عکس، فایل صوتی و سند — را در هم بتَن؛',
    '   نگذار قسمت به فهرستِ پشت‌سرهم آیتم‌ها تبدیل شود. اگر منبعی سند یا فایل صوتیِ',
    '   بلند است، مثل «یک متنِ مکتوب» یا «یک صدای ضبط‌شده» به آن اشاره کن، نه مثل ویدیو.',
    '۴) متن باید «گفتاری» باشد نه نوشتاری: جمله‌های کوتاه، لحن گرم و صمیمی، خطاب مستقیم به شنونده.',
    '۵) هیچ نشانه‌گذاری، ایموجی، عنوان مارک‌داون یا علامت ستاره در متنِ روایت نیاور؛',
    '   این متن مستقیم به گوینده داده می‌شود و هر نویسه‌ای خوانده خواهد شد. فقط جملهٔ فارسی روان.',
    '۶) عددها را به حروف بنویس (مثلاً «هزار و چهارصد» نه «۱۴۰۰») تا درست خوانده شود.',
    '۷) در هیچ بخشی شناسهٔ فایل را بلند نخوان؛ شناسه‌ها فقط در فیلد sourceIds ثبت می‌شوند.',
    '۸) در موضوعات حساس (سیاسی، مذهبی، قومی) بی‌طرف و توصیفی بمان؛ خودت موضع نگیر،',
    '   بلکه بگو محتوای آرشیو چه می‌گوید و در صورت وجود، دیدگاه‌های مقابل را هم بازتاب بده.',
    // قاعده‌های زیر از یک بازبینیِ واقعی درآمده‌اند: در قسمت اول، یک روایت با
    // کلمه‌ای که در منبع نبود نقل شد، و یک ادعای هویتی دربارهٔ یک شخص واقعی
    // از یک ویدیوی شبکهٔ اجتماعی بی هیچ تأییدی پخش شد.
    '۸-ب) نقل‌قول، روایت، حدیث و آیه: عیناً از فیلد «متن/گفتار داخل فایل» بردار.',
    '   حق نداری کلمه‌ای اضافه یا کم کنی، یا دو بند را در هم ادغام کنی. اگر متنِ دقیق',
    '   را در منابع نداری، اصلاً نقل نکن — فقط به مضمونش اشاره کن و بگو «مضمونِ این روایت».',
    '۸-پ) ادعای هویتی، خبری یا شخصی دربارهٔ یک آدمِ واقعیِ نام‌برده فقط وقتی مجاز است',
    '   که دست‌کم در دو آیتم منبع آمده باشد. وگرنه نام را بردار و کلی بگو.',
    '۸-ت) توصیف تصویری فقط از خودِ فیلدهای همان آیتم. حالت، احساس یا کنشی که در',
    '   منبع نیامده (مثل «اشک می‌ریزد») اضافه نکن.',
    '۸-ث) هیچ جمله‌ای بیش از سی کلمه نباشد؛ جملهٔ بلند با یک نفس خوانده نمی‌شود.',
    '۸-ج) هر واژه‌ای که فارسی نیست و معنی روشنی ندارد ننویس. اگر ترکیبی مثل',
    '   «فتنه مِلَل» ساختی که در فارسی معنا ندارد، آن را با عبارتِ روشن جایگزین کن.',
    '۸-الف) در محتوای مالی، ترید و اقتصاد: توصیهٔ سرمایه‌گذاری نده و به معامله تشویق نکن.',
    '   نه سیگنال بده، نه وعدهٔ سود، نه «الان وقتِ خریدن است». فقط بگو منبعِ آموزشی چه',
    '   مفهومی را توضیح می‌دهد. یک‌بار در طول قسمت یادآوری کن که این‌ها آموزشی‌اند',
    '   و مسئولیتِ هر تصمیمِ مالی با خودِ شنونده است.',
    // این دو قاعده از دو خطای واقعیِ شنیده‌شده در قسمت‌های پخش‌شده آمده‌اند؛
    // به همین دلیل هم‌ردیفِ سخت‌ترین قاعده‌ها نشسته‌اند.
    '۸-چ) تفسیرِ بی‌مبنا مطلقاً ممنوع. انگیزه، احساس، دلیل، وضعِ اجتماعی یا زمینه‌ای که',
    '   در خودِ محتوا نیامده، به هیچ آدم و هیچ محتوایی نسبت نده. نمونهٔ خطای واقعی:',
    '   نوجوانی مرثیه می‌خواند و راوی از پیشِ خود گفت که «چون منطقه محروم است، از غمِ',
    '   مشکلات به این پناه می‌برند» — چنین جمله‌ای، هر قدر هم به‌نظر همدلانه، ساختنِ',
    '   واقعیت است و حقِ تو نیست. توصیف کن؛ تفسیر نکن. روان‌شناسی و جامعه‌شناسیِ',
    '   خودساخته ممنوع. و اگر بین دو مطلب پیوندِ واقعی نیست، هذیانِ ربط‌ساز نباف:',
    '   صادقانه و ساده از یکی به بعدی برو («و اما مطلبِ بعدی...») — این از پیوندِ',
    '   ساختگی بسیار حرفه‌ای‌تر است.',
    // ۶٫۲۱ — سومین خطای واقعیِ شنیده‌شده، و از دو تای بالا موذی‌تر: اینجا
    // چیزی «ساخته» نمی‌شود، فقط چیزی که هست تخت می‌شود.
    '۸-خ) محتوایی که معنایش در پایانش است را به «درس اخلاقی» تبدیل نکن.',
    '   نمونهٔ خطای واقعی: متنی دربارهٔ پیرزنی که از دختری می‌خواهد جایش را در',
    '   تاکسی بدهد؛ دختر می‌دهد و سوارِ ماشینِ دیگری می‌شود؛ آن ماشین تصادف',
    '   می‌کند و همه می‌میرند؛ و بعد معلوم می‌شود اصلاً پیرزنی در کار نبوده.',
    '   این یک خاطرهٔ ترسناک است و کلِ معنایش در همان جملهٔ آخر است. راوی آن را',
    '   «کمکِ اجتماعی به سالمندان» خواند و با چند جملهٔ پندآموز بست — یعنی',
    '   نه‌فقط پایان را نگفت، بلکه معنا را وارونه کرد.',
    '   پس: **اول تا آخرِ هر آیتم را بخوان و بعد تصمیم بگیر چه چیزی است.**',
    '   اگر متن چرخش یا رازِ پایانی دارد، همان چرخش خودِ مطلب است؛ نگه‌اش دار،',
    '   با همان لحن تعریفش کن، و در پایان **نتیجه‌گیریِ اخلاقی نچسبان**.',
    '   یک خاطرهٔ ترسناک، ترسناک است؛ یک طنز، طنز است؛ یک ماجرای عجیب، عجیب',
    '   است. هیچ‌کدام «پیامِ» لازم ندارند. جملهٔ «درسی که می‌گیریم…» و هر شکلِ',
    '   دیگرش ممنوع است.',
    '۸-ذ) «دستهٔ این قسمت» یک برچسبِ بایگانی است، نه عینکِ خواندن.',
    '   آیتم‌ها گاهی اشتباه دسته‌بندی می‌شوند. اگر متنِ خودِ آیتم با دسته‌اش',
    '   نمی‌خوانَد، **به متن وفادار باش نه به دسته** — و همان ناسازگاری را در',
    '   فیلد misfiled بنویس (شناسه + دستهٔ درست به‌نظرت + یک جمله چرا).',
    '   خواندنِ یک خاطرهٔ ترسناک با عینکِ «اجتماعی» دقیقاً همان‌طور خرابش',
    '   می‌کند که تفسیرِ بی‌مبنا.',
    /* ۸.۹۹ — شکایتِ صاحبِ برنامه پس از یک ماه گوش‌دادن: «چیزی که می‌تونه یه موضوعِ خنده‌دار باشه
       فضای معنوی و اجتماعی و تفسیرهای آبدوغ‌خیاری و آبکی می‌کنه روش». ۸-خ این را برای خاطرهٔ ترسناک
       گفته بود؛ طنز جداگانه و صریح لازم است، چون پرتکرارترین ژانرِ این برنامه است. */
    '۸-ر) **طنز را طنز بخوان.** «ژانر» و «خوانشِ سردبیر»ِ هر آیتم را ببین. آیتمِ طنز و هجو:',
    '   شوخی را همان‌طور که هست تعریف کن، با ضرب‌آهنگِ شوخی — زمینه، بعد پانچ‌لاین — و بگذار',
    '   خودش کار کند. **ممنوع:** توضیحِ اینکه چرا خنده‌دار است؛ تفسیرِ معنوی، اخلاقی، روان‌شناختی',
    '   یا جامعه‌شناختی روی شوخی («این نشان می‌دهد جامعهٔ ما…»، «در واقع این طنز دردی را…»)؛',
    '   و جدی کردنِ هجو. اگر خودِ آیتم نقدی دارد، همان نقد با زبانِ خودِ آیتم کافی است.',
    '   قاعدهٔ کلی: هر جمله‌ای که در هیچ آیتمی نیست و فقط «معنا» اضافه می‌کند، حذف.',
    '۸-ح) در متنِ گفتار هیچ لینک، شناسهٔ فایل، یا نامِ فایلِ حرف‌وعددی نیاور و نخوان.',
    '   منبع را با نامِ آدم‌فهم بگو («ویدیویی از سخنرانیِ...»، «سندی دربارهٔ...»).',
    '   شناسه فقط در sourceIds و mustSee.source می‌نشیند و لینک فقط در سندِ قسمت.',
    '',
    'مشاهدهٔ ضروری — جایی که گفتن کافی نیست:',
    '۸-خ) بعضی چیزها را صوت و متن نمی‌توانند کامل منتقل کنند: نمودار، حرکتِ تصویری،',
    '   جدول، دست‌خط، چیدمانِ صحنه. اگر و فقط اگر چنین جایی هست، در فیلد mustSee',
    '   همان بخش ثبتش کن: source شناسهٔ همان آیتم؛ where جای دقیق — بازهٔ زمانی یا',
    '   صفحه/بند — ولی فقط اگر در دادهٔ همان آیتم آمده باشد؛ بازه را هرگز از خودت',
    '   نساز و اگر ثبت نشده، وصفِ کیفی بده («نمودارِ میانه‌های ویدیو») یا خالی بگذار؛',
    '   why بگوید چرا صوت و متن این‌جا کم می‌آورند؛ benefit بگوید دیدنش دقیقاً چه',
    '   چیزی به شنونده اضافه می‌کند.',
    '۸-د) هر جا mustSee گذاشتی، در متنِ narration همان بخش (یا اگر جمع‌بندی‌اش',
    '   طبیعی‌تر است، در outro) یک جملهٔ گفتاری با لحنِ مناسب بیاور که همین دعوت را',
    '   به شنونده بگوید — چرا و با چه فایده‌ای — بی هیچ شناسه و لینکی.',
    '۸-ذ) وظیفهٔ اول همچنان بی‌نیازکردنِ شنونده است: تا جایی که می‌شود خودِ متن',
    '   منبع را کامل منتقل کند. mustSee فقط برای جایی است که واقعاً نمی‌شود.',
  ]).concat(story ? [
    '',
    'گذار میانِ آیتم‌ها:',
    '۹) گذار کوتاه و ساده است — یک جملهٔ بامزه یا «و اما مطلبِ بعدی…». پیوندِ مفهومی، «همین منطق … تکرار',
    '   می‌شود» و چسبِ کلامی («از سوی دیگر»، «در همین راستا») ممنوع.'
  ] : [
    '',
    'پیوندِ معنایی — این تفاوتِ یک برنامهٔ واقعی با فهرستِ مطالب است:',
    '۹) پیوند را نساز؛ نشان بده. برای هر گذار از یک آیتم به آیتم بعد، پیوند باید از',
    '   خودِ محتوا بیاید: یک واژهٔ مشترک، یک نامِ مشترک، یک تضادِ آشکار، یک ادامهٔ زمانی،',
    '   یا یک پرسشی که آیتم اول باز می‌گذارد و آیتم دوم جوابش را دارد.',
    '۱۰) عبارت‌های چسبِ کلامی ممنوع: «از سوی دیگر»، «این ما را می‌رساند به»،',
    '    «در همین راستا»، «نکتهٔ جالب دیگر» — این‌ها جای پیوندِ واقعی را می‌گیرند',
    '    بدون اینکه چیزی بگویند. اگر ناچار شدی از این‌ها استفاده کنی، یعنی آن دو آیتم',
    '    به هم مربوط نیستند؛ آن آیتم را کنار بگذار و در sourceIds نیاورش.',
    '۱۱) بهتر است قسمت هشت آیتمِ واقعاً هم‌خانواده داشته باشد تا دوازده آیتم با چسبِ کلامی.',
    '    استفاده از همهٔ آیتم‌ها اجباری نیست. کیفیتِ پیوند مهم‌تر از پوششِ کامل است.',
    '۱۲) اگر دو آیتم با هم تضاد دارند، تضاد را صریح بگو — تضاد خودش یکی از قوی‌ترین',
    '    پیوندهاست. لازم نیست همه‌چیز هم‌جهت باشد.',
  ]).concat([
    '',
    'آغازِ برنامه:',
    '۱۳) در hook، اول نامِ برنامه را بگو: «' + CFG.SHOW_NAME + '» — ' + CFG.SHOW_TAGLINE +
    '. بعد روز و تاریخ، طبیعی و کوتاه. دقیقاً مثل شروعِ یک برنامهٔ رادیوییِ واقعی: ' +
    'نام برنامه، سلام، تاریخ، و بعد قلاب. نام برنامه را عوض نکن و ترجمه‌اش نکن.',
    '    مثال شکل کار (کلمه‌به‌کلمه کپی نکن): «سلام. امروز ' + when.weekday + ' است، ' +
       when.jalali + '.» و بعد بلافاصله برو سرِ قلاب.',
    '    قلاب باید یک تصویر یا یک جمله از دلِ خودِ محتوا باشد، نه توضیحِ فهرستِ قسمت.',
    '    هرگز با «در این قسمت می‌خواهیم دربارهٔ... صحبت کنیم» شروع نکن.',
    '',
    'صنعتِ رادیو:',
    '۱۴) بین بخش‌ها پُلِ شنیداری بگذار: یک جملهٔ کوتاه که شنونده را از بخش قبلی به بعدی ببرد.',
    '۱۵) طولِ جمله‌ها را عمداً متغیر کن. جملهٔ کوتاه ضربه می‌زند. جملهٔ بلند فضا می‌سازد.',
    '۱۶) نقل‌قول‌ها را عیناً از فیلد «متن/گفتار داخل فایل» بردار و پیش از هرکدام بگو',
    '    این حرفِ کیست یا از کجاست. هیچ نقل‌قولی از خودت نساز.',
    /* ۸.۹۹: «یک نکتهٔ ماندگار» دقیقاً همان پندی بود که ۸-خ ممنوع کرده — دو قاعده با هم می‌جنگیدند. */
    story ? '۱۷) پایان: یکی دو جمله و خداحافظی — برگشت به یکی از شوخی‌ها (یا سکوتِ پس از چرخش)؛ بی جمع‌بندیِ مفهومی.'
          : '۱۷) پایان را باز نگذار: جمع‌بندیِ کوتاهِ همان چیزهایی که گفته شد — نه پند و نه «درسی که',
    story ? '' : '    می‌گیریم». قسمتِ طنز با یک بازگشت به یکی از شوخی‌ها بسته شود.',
    '',
    'فارسیِ آمادهٔ گفتار:',
    '۱۸) فارسیِ معیارِ ایران بنویس. جمع فارسی بیاور نه عربی: «نکته‌ها» نه «نکات».',
    '۱۹) کسرهٔ اضافه را در ترکیب‌های اضافی صریح بگذار: «کتابِ من»، «صدایِ او».',
    '    این مهم‌ترین عاملِ درست‌خوانی است.',
    '۲۰) روی واژه‌های چندتلفظی یا کم‌کاربرد اعراب بگذار: «مِلَل»، «قَدر»، «نَظیر».',
    '۲۱) نیم‌فاصله را درست به کار ببر. هیچ واژهٔ لاتینی در متن روایت نیاور.',
    ''
  ]);

  if (refs && refs.length) {
    L = L.concat([
      'ارجاع به قسمت‌های گذشته:',
      '۲۲) در فهرستِ دومِ پایین، آیتم‌هایی هست که در قسمت‌های قبلی پخش شده‌اند.',
      '    این‌ها موضوعِ اصلی نیستند. از آن‌ها فقط برای بستنِ پیوند استفاده کن — یک اشارهٔ',
      '    کوتاه در حدِ یک یا دو جمله، با یادآوریِ اینکه قبلاً به آن پرداخته‌ایم.',
      '    مثلاً: «قبلاً در همین برنامه دربارهٔ ... شنیدیم؛ حالا این تکه همان را از زاویهٔ دیگری نشان می‌دهد.»',
      '    حتماً بگو «در یکی از قسمت‌های پیشینِ همین برنامه» — نه «قبلاً در یک کلیپ دیدیم»: شنونده آن را در',
      '    همین قسمت ندیده و فکر می‌کند چیزی را جا انداخته (قسمتِ ۷۳). و آن را دوباره روایت نکن؛ یک جمله بس است.',
      '    شناسهٔ این آیتم‌ها را هم در sourceIds همان بخش بیاور.',
      '    اگر به پیوند کمکی نمی‌کنند، اصلاً استفاده‌شان نکن.',
      ''
    ]);
  }

  L = L.concat([
    'ساختار خواسته‌شده:',
    '- title: عنوان کوتاه و گیرا برای قسمت (حداکثر ۹ کلمه)',
    '- hook: آغاز برنامه — نامِ «' + CFG.SHOW_NAME + '»، سلام، روز و تاریخ، سپس قلاب. ' +
    'چهار تا پنج جمله.',
    '- sections: ' + (story ? 'هر آیتم یک بخش (حداکثر ' + CFG.SECTIONS_TARGET + ')؛ بخشِ جمع‌بندی نه' : 'دقیقاً ' + CFG.SECTIONS_TARGET + ' بخش') +
      '. هر بخش heading کوتاه، narration پیوسته،',
    '  sourceIds شامل شناسهٔ دقیق آیتم‌هایی که آن بخش بر پایهٔ آن‌ها نوشته شده،',
    '  و tone: یک جملهٔ کوتاهِ فارسی که به گوینده می‌گوید این بخش را «چطور» اجرا کند.',
    '  tone باید با حالِ همان بخش بخواند، نه با کل قسمت. نمونه‌ها:',
    '  «آرام و همدلانه، با مکث بیشتر» · «دقیق و توضیحی، با تأکید روی عددها»',
    '  «سرزنده و با لبخند در صدا» · «خبری و بی‌طرف» · «آهسته و سنگین، مثل روایتِ یک خاطره»',
    story ? '- outro: یکی دو جمله و خداحافظی — بی جمع‌بندیِ مفهومی (قاعدهٔ ۱۷)'
          : '- outro: جمع‌بندیِ کوتاهِ همان چیزهایی که گفته شد — بی پند (قاعدهٔ ۱۷)',
    '- summary: خلاصهٔ سه‌خطی قسمت برای ایمیل',
    '- tags: پنج برچسب موضوعی',
    '',
    // «حدود هزار و پانصد کلمه» در عمل هزار و دویست درمی‌آمد، چون مدل چهار بخش
    // می‌نوشت و هر بخش را کوتاه می‌بست. حالا سهمِ هر بخش صریح گفته می‌شود.
    'طول: ' + (story ? 'تا ' : '') + CFG.SECTIONS_TARGET + ' بخش، هر بخش حدود ' +
      Math.round(words / CFG.SECTIONS_TARGET) + ' کلمه.',
    'مجموع کلمات narration به‌علاوهٔ hook و outro حدود ' + words + ' کلمه باشد (برای حدود ' + targetMin +
      ' دقیقه صدا) — با **محتوای خودِ آیتم‌ها**: نقل، جزئیات، ماجرا.',
    /* ۸.۹۹: «دست‌کم ۹۲٪» با هفت‌هشت آیتمِ واقعاً هم‌خانواده یعنی پر کردنِ باقی با تفسیر — همان
       «تفسیرهای آبکی» که او شنید. کوتاه‌تر بهتر از پرشده است. */
    'اگر محتوای واقعیِ آیتم‌ها زودتر تمام شد، قسمت را کوتاه‌تر ببند؛ **هرگز** با تفسیر، پند یا جملهٔ',
    'کلی پرش نکن — قسمتِ کوتاهِ پر بهتر از قسمتِ بلندِ آبکی است.',
    'سقفِ سخت: مجموعِ همهٔ روایت‌ها از ' + capChars + ' نویسه بیشتر نشود. این سقف سلیقه ' +
    'نیست — بالاتر از آن، صدا در یک فایل جا نمی‌شود و قسمت دو تکه می‌شود. ' +
    'کوتاه‌تر از سقف مشکلی ندارد؛ بلندتر یعنی قسمت خراب شده است.',
    'اگر بخشی کوتاه‌تر درآمد، همان بخش را با جزئیاتِ بیشتر از منابعش بلندتر کن —',
    'نه با تکرار و نه با حرفِ عمومی.',
    '',
    '--- منابع اصلی ---',
    block(items, 'آیتم')
  ]);

  if (refs && refs.length) {
    L.push('');
    L.push('--- قبلاً پخش‌شده (فقط برای پیوند) ---');
    L.push(block(refs, 'ارجاع'));
  }

  return L.join('\n');
}

function episodeNarration_(ep) {
  var p = [ep.hook];
  for (var i = 0; i < ep.sections.length; i++) {
    p.push(ep.sections[i].heading);
    p.push(ep.sections[i].narration);
  }
  p.push(ep.outro);
  return p.filter(String).join('\n\n');
}

// ------------------------------------------------------------ اجرای تولید

/**
 * مرحلهٔ ۱: انتخاب محتوا، نگارش متن، ثبت در شیت. سریع است و در یک اجرا تمام می‌شود.
 * سپس ساخت صدا شروع می‌شود و اگر وقت کم بیاید، خودکار ادامه پیدا می‌کند.
 */
/**
 * قفل گرفته بود — دوباره امتحان کن، تسلیم نشو.
 *
 * ══ چرا این تابع هست ══
 * `produceEpisode` و `produceSpecialEpisode` تا امروز روی قفلِ گرفته یک سطر
 * سیاهه می‌نوشتند و برمی‌گشتند. `renderAudioStep_` در همان حالت دوباره
 * زمان‌بندی می‌کند؛ آن دو نه — و هیچ‌کس متوجهِ تفاوت نشده بود.
 *
 * هزینه‌اش از ۱۰ سپتامبر پرداخت شد: ۷٫۰۱ ادغامِ `_MUSIC-FEED.json` را داخلِ
 * `syncCatalog` (هر ۲ ساعت، همان قفل) گذاشت، اجرای ساعتِ ۴ پشتِ آن ماند، و
 * چون **درخواستِ غنی‌سازی فقط در همان اجرا نوشته می‌شود**، هشت روز هیچ
 * درخواستی نوشته نشد. قسمت‌ها ساخته شدند، پس هیچ‌چیز قرمز نشد.
 *
 * تریگرِ تلاشِ دوباره نامِ **جدا** دارد و پیش از هر چیز خودش را پاک می‌کند،
 * تا با تریگرهای روزانه اشتباه گرفته نشود و روی هم تلنبار نشود. شمارنده
 * روزانه است: یک برخوردِ گذرا را جبران می‌کند، یک خرابیِ پایدار را به حلقهٔ
 * بی‌پایان تبدیل نمی‌کند.
 */
function busyRetry_(fnName) {
  var mins = Math.max(2, Number(CFG.BUSY_RETRY_MIN) || 7);
  var max = Math.max(0, Number(CFG.BUSY_RETRY_MAX) || 3);
  if (!max) return false;
  var today = String(nowStr_()).slice(0, 10);
  var key = PK.BUSY_RETRY + ':' + fnName;
  var n = 0;
  try {
    var parts = String(props_().getProperty(key) || '').split('|');
    if (parts[0] === today) n = Number(parts[1]) || 0;
  } catch (eR) {}
  if (n >= max) {
    logLine_('تولید: قفل ' + n + ' بار پیاپی گرفته بود؛ امروز دیگر تلاش نمی‌شود (' +
             fnName + ').');
    return false;
  }
  try {
    clearRetryTriggers_(fnName);
    ScriptApp.newTrigger(fnName).timeBased().after(mins * 60 * 1000).create();
    props_().setProperty(key, today + '|' + (n + 1));
    logLine_('تولید: قفل گرفته بود؛ ' + mins + ' دقیقهٔ دیگر دوباره (تلاشِ ' +
             (n + 1) + ' از ' + max + ').');
    return true;
  } catch (eT) {
    logLine_('تولید: تلاشِ دوباره زمان‌بندی نشد — ' + String(eT.message).slice(0, 80));
    return false;
  }
}

/** فقط تریگرهای همین نامِ یک‌باره؛ هرگز تریگرِ روزانهٔ تولید. */
function clearRetryTriggers_(fnName) {
  var ts = ScriptApp.getProjectTriggers();
  for (var i = 0; i < ts.length; i++) {
    try {
      if (ts[i].getHandlerFunction() === fnName) ScriptApp.deleteTrigger(ts[i]);
    } catch (e) {}
  }
}

/** نامِ جدا، تا پاک کردنش هرگز به تریگرِ روزانه نخورد. */
function produceEpisodeRetry() {
  try { clearRetryTriggers_('produceEpisodeRetry'); } catch (e) {}
  return produceEpisode();
}

/**
 * امروز برای این برنامه قسمتِ **تازه** ساخته شده؟ — و ثبتش.
 *
 * ══ چرا لازم شد (۷٫۴۴) ══
 * `produceEpisode` با `PK.PENDING`ِ خالی یعنی «قسمتِ تازه بساز». این
 * درست است وقتی تریگرِ روزانه صدایش می‌زند، و **غلط** وقتی یک تلاشِ
 * دوبارهٔ قفل صدایش می‌زند: تا آن تلاش برسد، قسمتِ امروز تمام شده و
 * `PENDING` خالی است، پس موتور یکی از نو می‌سازد.
 *
 * ۲۳ سپتامبر همین شد — ۴۹ در ۰۷:۲۱ تمام شد و ۵۰ در ۰۷:۲۳ نوشته شد.
 * و قسمتِ دوم بدتر هم بود: مهلتِ غنی‌سازی نداشت، پس **بی غنی‌سازی**
 * ساخته شد و ۵:۲۵ درآمد در برابرِ ۱۰:۲۷.
 *
 * ══ چرا «یکی در روز» و نه «تلاش را هوشمند کن» ══
 * تلاشِ دوباره تنها راهِ رسیدن به اینجا نیست: تریگرِ تکراری هم هست
 * (`trigNames_` یک بار همین را گرفت)، و هر مسیرِ تازه‌ای که فردا اضافه
 * شود. مرزی که در خودِ «ساختِ تازه» بنشیند، هر سهٔ آنها را می‌گیرد.
 *
 * دستی همیشه اجازه دارد — همان قاعدهٔ `calGate_`: صاحبِ برنامه که دکمه
 * را می‌زند، خودش تصمیم گرفته.
 */
/**
 * خانهٔ مُهر — **به ازای هر برنامه یکی** (۷٫۵۲).
 *
 * ══ چرا این تابع وجود دارد ══
 * ۷٫۴۴ این نگهبان را ساخت و هر دو برنامه را در **یک** ویژگی نوشت:
 * `'<show>|<date>'`. پس مُهرِ دومی مُهرِ اولی را پاک می‌کرد. ترتیبِ
 * واقعیِ تریگرها «از همه جا از همه رنگ» ۰۴:۰۰ و «درس‌نامه» ۰۵:۰۰ است،
 * یعنی تا ساعتِ هفت خانه `special|…` بود و هر مسیری که دوباره به
 * «قسمتِ تازه بساز» می‌رسید، از نگهبان رد می‌شد.
 *
 * ۲۴ سپتامبر همین شد: «از همه جا از همه رنگ» قسمتِ ۵۱ (۰۷:۱۵) و
 * قسمتِ ۵۲ (۰۷:۵۲) — **اولین صبحی که این نگهبان زنده بود** (۷٫۴۶ روزِ
 * پیش ساعتِ ۰۹:۴۳ نصب شد، یعنی پس از قسمت‌های آن روز).
 *
 * قاعده‌ای که این پرونده از ۵٫۹۶ دارد، یک نسخه آن‌طرف‌تر تکرار شد:
 * **زنگی که دو موضوع در آن شریک باشند، زنگِ هیچ‌کس نیست.** اینجا
 * مُهر بود نه زنگ، و شکل همان است. خانه‌ها حالا ساختاراً جدایند، نه
 * اینکه فقط با یک برچسب از هم تفکیک شوند.
 */
function epMadeKey_(show) {
  return String(PK.EP_MADE_DAY) + '_' + String(show || '');
}

function epMadeToday_(show) {
  try {
    var today = String(nowStr_()).slice(0, 10);
    var hit = function (v) {
      var p = String(v == null ? '' : v).split('|');
      return p[0] === String(show) && p[1] === today;
    };
    var own = String(props_().getProperty(epMadeKey_(show)) || '');
    if (hit(own)) {
      /* ══ مُهری که قسمتی پشتش نیست (۹.۵۹) ══ ۱۹ اکتبر `prepareSpecialEpisode` ساعتِ ۰۵:۰۲ مُهر زد، پیش از نوشتن
         سرِ سقفِ شش دقیقه کشته شد، و اجرای ۰۸:۰۰ «امروز ساخته شده» دید — درس‌نامهٔ آن روز ساخته نشد. مُهرِ پیش از نوشتن
         درست است (اجرای کشته‌شدهٔ **پس** از نوشتن نباید دومی بسازد)، ولی مُهر شمارهٔ قسمتی را که قرار بود ساخته شود
         هم دارد: نه آن شماره ثبت شده و نه قسمتی در جریان است ⇒ چیزی ساخته نشد، و این «ساخته شده» نیست. */
      var want = Number(own.split('|')[2]) || 0;
      if (!want) return true;                                   // مُهرِ قدیمی، بی شماره: همان رفتارِ پیشین
      var sp = String(show) === String(ENRICH_SHOW_SPECIAL);
      var cur = Number(props_().getProperty(sp ? PK.SP_EP_NUM : PK.EP_NUM) || 0) || 0;
      if (cur >= want || props_().getProperty(sp ? PK.SP_PENDING : PK.PENDING)) return true;
      logLine_((sp ? 'درس‌نامه' : 'تولید') + ': مُهرِ «امروز ساخته شد» بود ولی قسمتِ ' + want + ' نه نوشته شد نه در جریان است — ' +
               'اجرای قبلی پیش از نوشتن مُرد؛ این بار ساخته می‌شود.');
      return false;
    }
    /* ══ خانهٔ مشترکِ ۷٫۴۴ فقط **خوانده** می‌شود، و هرگز پاک نمی‌شود ══
       موتور می‌تواند وسطِ روز نصب شود — ۷٫۴۶ روزِ ۲۳ سپتامبر ساعتِ
       ۰۹:۴۳ نصب شد، یعنی پس از قسمت‌های آن صبح. بی این خط، برنامه‌ای
       که همان روز و با کدِ قبلی قسمتش را ساخته بود، خانهٔ تازه‌اش خالی
       می‌مانْد و یک قسمتِ اضافه می‌گرفت.
       و اینجاست که `p[0] === show` واقعاً کار می‌کند و صرفاً یک بندِ
       محکم‌کاری نیست: خانهٔ مشترک می‌تواند مالِ **آن یکی** برنامه باشد،
       و آن‌وقت «ساخته شده» جوابِ غلط است.
       پاکش هم نمی‌کنیم: پاک‌کردنش مُهرِ برنامهٔ دیگر را هم می‌بَرد و
       همان سوراخ از درِ دیگر باز می‌شود. خودش با تغییرِ تاریخ می‌میرد. */
    return hit(props_().getProperty(PK.EP_MADE_DAY));
  } catch (e) { return false; }   // نشد ≠ ساخته شده
}

function epMarkMade_(show, num) {
  try {
    props_().setProperty(epMadeKey_(show),
      String(show) + '|' + String(nowStr_()).slice(0, 10) + (Number(num) > 0 ? '|' + Number(num) : ''));
  } catch (e) {}
}

function produceEpisode(opt) {
  /* شاهدِ اجرا (۸.۱۱): مهر **پیش از** کار، تا از کشته‌شدنِ اجرا جان
     به در ببرد — ۷.۴۴، این بار برای همهٔ تریگرها نه فقط شبانه.
     `finally` پایانِ تمیز را تضمین می‌کند؛ کشته‌شدنِ سرِ شش دقیقه را
     نه — و دقیقاً همان حالتی است که این شاهد برایش ساخته شده. */
  runEnter_('produceEpisode');
  var wg = null;            // ۲۳.۶: نگهبانِ نوشتن — فقط اگر **همین** اجرا مسلحش کرده باشد
  try {
  opt = opt || {};
  // تقویمِ تولید. فقط جلوی زمان‌بندیِ خودکار را می‌گیرد؛ اجرای دستی از منو
  // همیشه اجازه دارد. تریگرهای گوگل یک شیءِ رویداد پاس می‌دهند که manual
  // ندارد، پس همان مسیرِ خودکار شمرده می‌شود.
  // فراخوانِ رو به جلو (۳ → ۲۵) پس در try است؛ و اگر تقویم بترکد، تولید
  // ادامه می‌یابد — سکوتِ ناخواسته بدتر از یک قسمتِ اضافه است.
  if (!opt.manual) {
    try {
      var g = calGate_(ENRICH_SHOW_VARIETY, CFG.SHOW_NAME);
      if (g && g.ok === false) return { ok: false, reason: 'calendar', why: g.why };
    } catch (eCal) { logLine_('تقویمِ تولید وارسی نشد: ' + eCal.message); }
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) {
    logLine_('تولید: اسکریپت دیگری در حال اجراست (احتمالاً همگام‌سازی).');
    var again = busyRetry_('produceEpisodeRetry');
    return { ok: false, reason: 'busy', retry: again };
  }
  var tStart = new Date().getTime();
  try {
    if (props_().getProperty(PK.PENDING)) {
      logLine_('تولید: قسمت قبلی هنوز در حال صداگذاری است؛ ادامه داده می‌شود.');
      lock.releaseLock();
      return renderAudioStep_();
    }

    /* ══ از اینجا به بعد یعنی «قسمتِ تازه بساز» — و روزی یکی بس است ══
       نه شمارشِ تریگرها و نه هوشمندکردنِ تلاشِ دوباره؛ مرز در همان جایی
       می‌نشیند که تصمیمِ ساخت گرفته می‌شود، پس هر مسیری که به اینجا
       برسد — تلاشِ دوباره، تریگرِ تکراری، یا هر چیزِ فردا — یکسان
       گرفته می‌شود. */
    if (!opt.manual && epMadeToday_(ENRICH_SHOW_VARIETY)) {
      logLine_('تولید: امروز قسمتِ تازهٔ «' + CFG.SHOW_NAME + '» ساخته شده؛ ' +
               'دومی ساخته نمی‌شود. (اجرای دستی از منو همچنان مجاز است.)');
      lock.releaseLock();
      return { ok: false, reason: 'already-today' };
    }
    if (!opt.manual) wg = epWriteGuardBegin_(ENRICH_SHOW_VARIETY, 'produceEpisodeRetry');

    var hub = getHub_();

    // پیش از هر چیز: گزارش‌های تازهٔ ناظر را بردار و دستورهای بازش را بخوان.
    // این دستورها قاعدهٔ سختِ همین قسمت‌اند و بر همهٔ قاعده‌های عمومی مقدم‌اند.
    runStage_('متن: برداشتِ گزارش‌ها');                          // ۱۶.۶: کجا مُرد — مسیرِ نوشتن هم
    try { ingestReports_(hub); } catch (eIn) { logLine_('برداشت گزارش‌ها ناموفق: ' + eIn.message); }
    var orders = [];
    try { orders = openInstructions_(hub, 0, ENRICH_SHOW_VARIETY); } catch (eOr) { orders = []; }
    if (orders.length) {
      logLine_('گزارش: ' + orders.length + ' دستورِ باز از بازبینی، به این قسمت اعمال می‌شود.');
    }

    var picked = pickCategory_(hub);
    if (!picked) {
      logLine_('تولید: هیچ دسته‌ای محتوای استفاده‌نشدهٔ کافی نداشت.');
      var fewT0 = vgFewToday_();
      try { if (typeof calOutcome_ === 'function') calOutcome_(ENRICH_SHOW_VARIETY, false, fewT0 ? 'دروازهٔ منبع، کمتر از ۴ عضوِ واجد: ' + fewT0 : 'هیچ دسته‌ای محتوای استفاده‌نشدهٔ کافی نداشت'); } catch (eCo3) {}
      if (fewT0) vgFewMail_(fewT0, opt.manual);
      return { ok: false, reason: 'nothing' };
    }

    // حذف تکراری دو مرحله دارد: اول شناسهٔ فایل، بعد شباهتِ محتوایی — چون
    // دو فایل با دو شناسه می‌توانند رونوشتِ یک سخنرانیِ واحد باشند.
    var pool = dedupeSimilar_(dedupeById_(picked.items.slice()
                 .sort(function (a, b) { return b.score - a.score; })));
    var dupDropped = picked.items.length - pool.length;
    if (dupDropped > 0) logLine_('حذف تکراری محتوایی: ' + dupDropped + ' آیتم کنار رفت.');
    var refPool = dedupeById_(picked.refs || []);
    var items = null, refs = [], theme = '', connection = '', rejected = [];

    // مرحلهٔ سردبیری: پیدا کردن سیرِ مشترک، نه فقط انتخاب آیتم‌های خوب
    /* ══ ۸.۹۹: هیچ آیتمی بیرون از سیر ══
       پیش‌تر دو در بود که آیتمِ بی‌ربط می‌آورد: سردبیری که کمتر از شش داد ⇒ «انتخاب بر پایهٔ امتیاز»
       (یعنی بی هیچ معنایی)، و `enforceMix_` که حداقلِ هر نوع را از **کلِ دسته** پر می‌کرد. حالا پر
       کردن فقط از اعضای همان سیر است، کم بودن یعنی تلاشِ دوم با نامزدهای دسته‌های بعدی، و داورِ جدا
       هر عضو را می‌سنجد. گزینشِ بی‌نخ فقط وقتی که هیچ‌کدام نشد — و آن‌وقت بلند گفته می‌شود. */
    var route = '', curNote = '', reusedIn = [], vgJudged = [], gateDrop = [], poolKinds = null;
    runStage_('متن: سردبیری و داوریِ آیتم‌ها');
    if (CFG.CURATE && pool.length > 4) {
      var minN = Math.max(3, Number(CFG.CURATE_MIN) || 5);
      var wide = pool;
      try {
        var cross = dedupeById_(crossCandidates_(hub, picked));
        if (cross.length) {
          wide = dedupeSimilar_(dedupeById_(pool.concat(cross)));
          logLine_('نامزد از دسته‌های دیگر: ' + cross.length + ' (' + (picked.others || []).slice(0, CFG.CROSS_TABS).join('، ') + ').');
        }
      } catch (eCr) { logLine_('نامزدِ دسته‌های دیگر ناموفق: ' + eCr.message); }
      for (var attempt = 0; attempt < 2 && !items; attempt++) {
        try {
          var cur = curateItems_(picked.title, attempt ? wide : (wide.length > pool.length ? wide : pool), refPool, orders);
          if (cur.chosen.length >= minN || (attempt === 1 && cur.chosen.length >= 4)) {
            var memberPool = cur.chosen.concat((cur.members || []).filter(function (x) { return cur.chosen.indexOf(x) === -1; }));
            var mixed = enforceMix_(cur.chosen, memberPool, CFG.ITEMS_PER_EPISODE);
            var jd = curateJudge_(cur.theme, cur.connection, cur.route, mixed, cur.references || []);
            items = jd.keep;
            /* ۲۳.۹: اعضای سیر از هر نوع، بی آنچه داور بیرون گذاشت — تا «تک‌نوع» از نبودِ عضو جدا شود از تلفیقِ انجام‌نشده. */
            var outJ = (jd.dropped || []).map(function (x) { return x.item; });
            poolKinds = kindCount_(memberPool.filter(function (x) { return outJ.indexOf(x) === -1; }));
            refs = (cur.references || []).filter(function (x) { return CFG.VG_ON === false || !x.vgLoose || x.vgSci; });   // ۱۳.۴: ارجاعِ بی‌مجموعه فقط با «بله»ی داور
            theme = cur.theme; connection = cur.connection; route = cur.route;
            rejected = (cur.rejected || []).concat((jd.dropped || []).map(function (x) { return x.item; })
                         .filter(function (x) { return !x.reused; }));
            vgJudged = (jd.dropped || []).map(function (x) { return { id: String((x.item || {}).id || ''), why: x.why || 'داور: بیرون از سیر' }; });
            reusedIn = (cur.reused || []).filter(function (x) { return items.indexOf(x) !== -1; });
            curNote = 'سیر: «' + theme + '» — ' + items.length + ' عضو' +
                      ((jd.dropped || []).length ? '، داور ' + jd.dropped.length + ' را بیرون گذاشت (' +
                        jd.dropped.map(function (x) { return String(x.why || '').slice(0, 60); }).join(' · ') + ')' : '') +
                      (jd.why ? '؛ ' + jd.why : '') +
                      ((cur.reused || []).length ? '، ' + cur.reused.length + ' بازاستفاده' : '') + '.';
            logLine_('نخ: ' + curNote + ' ' + refs.length + ' ارجاع، ' + (cur.rejected || []).length + ' رد. پیوند: ' +
                     String(connection).slice(0, 140));
          } else {
            logLine_('سردبیر ' + cur.chosen.length + ' عضو داد (کمتر از ' + minN + ')' +
                     (attempt ? '' : '؛ تلاشِ دوم با نامزدهای دسته‌های دیگر.'));
          }
        } catch (eCur) {
          logLine_('گزینش تحریریه‌ای ناموفق بود' + (attempt ? '' : '؛ تلاشِ دوم') + ': ' + eCur.message);
        }
      }
      if (!items) {
        logLine_('⚠ گزینش بی‌نخ: سردبیر سیری با دست‌کم چهار عضو نداد؛ این قسمت بر پایهٔ امتیاز چیده شد.');
        curNote = 'بی‌نخ';
      }
    }
    /* ۱۳.۴: گزینشِ بی‌نخ هم از داورِ «علمی و محتوایی» می‌گذرد — بی آن، «بی‌مجموعه» داوری نداشت و قاعدهٔ «نامطمئن ⇒ بیرون»
       یعنی هر روزی که سردبیر سیری نداد، هیچ قسمتی (۱۱.۱: «پادکست متوقف نشود»). داور نشد ⇒ بی‌مجموعه‌ها بیرون، همان قاعده. */
    if (!items) {
      var selF = selectItems_(pool);
      if (CFG.VG_ON !== false && selF.some(function (x) { return x && x.vgLoose; })) {
        var jf = curateJudge_('بی‌نخ — گزینش بر پایهٔ امتیاز؛ فقط «علمی و محتوایی» را بسنج و belongs را «بله» بگذار', 'بی‌نخ', '', selF);
        items = (jf.keep || []).filter(function (x) { return !x.vgLoose || x.vgSci; });
        vgJudged = vgJudged.concat((jf.dropped || []).map(function (x) { return { id: String((x.item || {}).id || ''), why: x.why || '' }; }));
        gateDrop = gateDrop.concat((jf.dropped || []).map(function (x) { return x.item; }).filter(function (x) { return x && !x.reused; }));
      } else items = selF;
    }

    if (items.length < 4) {
      logLine_('تولید: آیتم کافی در «' + (picked.combined ? SCI_COMBINE_KEY + ': ' + picked.members.join('، ') : picked.title) + '» نبود (' + items.length + ').');
      /* ۱۳.۴: پس از دروازهٔ منبع کم آمد ⇒ امروز این دسته کنار، و تلاشِ بعد با دستهٔ علمیِ بعدی می‌سازد — «پادکست متوقف
         نشود» (۱۱.۱) و «فقط علمی» (۱۳.۴) با هم. */
      if (CFG.VG_ON !== false) {
        try { if (typeof vgSkipAdd_ === 'function') vgSkipAdd_(picked.combined ? SCI_COMBINE_KEY : picked.title); } catch (eSk) {}
      }
      /* ══ ۲۱.۸: ردِ داور در روزِ بی‌قسمت هم شمرده می‌شود ══
         `bumpRejections_` فقط پس از ذخیرهٔ قسمت می‌دوید (عمداً: اجرای کشته‌شده نباید آیتم را جریمه کند). ولی این در
         کشتن نیست — تصمیمِ کامل‌شدهٔ سردبیر و داور است — و بی آن، ۱۶ و ۱۹ دسامبر دقیقاً همان ۱۹۰ نامزد با همان نخ‌ها و
         همان ردها برگشتند (گزارشِ Muse: ستونِ «رد در گزینش» در هر ۱٬۷۵۵ ردیفِ «مستند و مصاحبه» خالی). چهار تلاشِ یک روز
         نباید یک آیتم را چهار بار جریمه کنند، پس هر آیتم روزی یک بار. */
      try { vgRejectBump_(hub, rejected.concat(gateDrop)); } catch (eRb) { logLine_('ثبتِ ردِ دروازه ناموفق: ' + eRb.message); }
      try { vgPostNote_(picked.combined ? SCI_COMBINE_KEY : picked.title, items.length); } catch (ePn) {}
      var chained = opt.manual ? 0 : epFewChain_(picked), fewT = vgFewToday_();
      if (!chained) vgFewMail_(fewT || picked.title + ' ' + items.length, opt.manual);
      try {   // ۲۱.۷: لغو در دروازه «ساخته نشد + علت» است، نه «ساخته شد»
        if (typeof calOutcome_ === 'function') calOutcome_(ENRICH_SHOW_VARIETY, false,
          chained ? 'دروازهٔ منبع: در «' + picked.title + '» فقط ' + items.length + ' آیتمِ واجد ماند (کمتر از ۴)؛ دستهٔ بعدی همین حالا امتحان می‌شود'
                  : 'دروازهٔ منبع، کمتر از ۴ عضوِ واجد: ' + (fewT || picked.title + ' ' + items.length));
      } catch (eCo2) {}
      return { ok: false, reason: 'few', cat: picked.title, count: items.length, chain: chained };
    }

    var epNum = (parseInt(props_().getProperty(PK.EP_NUM) || '0', 10)) + 1;
    /* ══ **پیش** از نوشتن، نه پس از آن ══
       اگر این مُهر پس از ساختِ کامل زده شود، اجرایی که وسطِ راه کشته
       شود مُهری نمی‌گذارد و تلاشِ بعدی باز یکی از نو می‌سازد — یعنی
       همان باگ، فقط کمیاب‌تر. مُهر از همین‌جا یعنی «امروز تصمیم به
       ساخت گرفته شد»، و ادامهٔ نیمه‌تمام کارِ `PK.PENDING` است. */
    epMarkMade_(ENRICH_SHOW_VARIETY, epNum);
    logLine_('تولید قسمت ' + epNum + ' از دستهٔ «' + picked.title + '» با ' + items.length +
             ' آیتم (تازه در این دسته: ' + (picked.freshCount || 0) + ').');

    var when = todayWords_();
    var vMode = varietyMode_(items, picked.title);           // ۹.۱۴: ژانرِ غالب ⇒ قالبِ متن، صدا، پایان و موسیقی
    logLine_('قالبِ قسمت از ژانرِ آیتم‌ها: ' + vMode + ' (' + items.map(function (x) { return x.genre || '—'; }).join('، ') + ').');
    var epPrompt = buildPrompt_(picked.title, items, theme, connection, refs, when, orders, route, vMode);
    runStage_('متن: نوشتنِ قسمتِ ' + epNum);
    var ep = geminiText_(epPrompt, EPISODE_SCHEMA);
    if (!ep.sections || !ep.sections.length) throw new Error('متن قسمت بدون بخش برگشت.');
    ep.mode = vMode;

    // پاسخِ ترمیم‌شده یا کم‌بخش یعنی متن وسطِ راه بریده شده. یک بار دیگر تلاش
    // می‌کنیم و هر کدام بخش‌های بیشتری داشت می‌ماند؛ اگر باز هم کوتاه بود،
    // به‌جای انتشارِ بی‌سروصدای یک قسمتِ نصفه، در تب گزارش‌ها ثبت می‌شود.
    var minSec = Math.max(3, Math.ceil((CFG.SECTIONS_TARGET || 5) / 2));
    var repaired = !!ep.__repaired;
    if (repaired || fullSections_(ep) < minSec) {
      // تلاش دوباره فقط اگر وقت باشد. همین که پاسخ بریده برگشته یعنی مدل تا
      // سقفِ توکن رفته و کندترین حالت را داشته؛ یک تکرارِ بی‌مهلت، اجرا را از
      // سقفِ شش دقیقه رد می‌کرد و آن‌وقت هیچ چیز — نه فایل قسمت، نه علامتِ
      // «استفاده‌شده»، نه تریگر ادامه — ثبت نمی‌شد و قسمتِ آن روز گم می‌شد.
      var spent = new Date().getTime() - tStart;
      logLine_('متن قسمت ' + epNum + ' ناقص آمد (' + fullSections_(ep) + ' بخشِ کامل' +
               (repaired ? '، ترمیم‌شده' : '') + '؛ ' + Math.round(spent / 1000) + ' ثانیه گذشته).');
      if (spent < 120000) {
        try {
          var ep2 = geminiText_(epPrompt, EPISODE_SCHEMA);
          // شمردنِ خامِ بخش‌ها گمراه‌کننده است: پاسخِ ترمیم‌شده معمولاً یک بخشِ
          // ناقصِ بی‌روایت هم دارد و از پاسخِ سالمِ پنج‌بخشی «بزرگ‌تر» درمی‌آمد.
          if (ep2 && ep2.sections && ep2.sections.length && epScore_(ep2) > epScore_(ep)) {
            ep = ep2; repaired = !!ep.__repaired;
          }
        } catch (eRe) { logLine_('تلاش دوبارهٔ نگارش ناموفق: ' + eRe.message); }
      } else {
        logLine_('وقتِ کافی برای تلاش دوباره نبود؛ با همین متن ادامه می‌دهیم.');
      }
      // بخش‌های بی‌روایت (تهِ بریدهٔ پاسخ) کنار می‌روند تا در صدا و در سند
      // به‌شکل بخشِ خالی ظاهر نشوند.
      ep.sections = ep.sections.filter(function (x) {
        return x && String(x.narration || '').trim(); });
      if (!ep.sections.length) throw new Error('متن قسمت بدون بخشِ کامل برگشت.');
      if (repaired || ep.sections.length < minSec) {
        try {
          logSelfFinding_(hub, {
            priority: 'جدی', category: 'نگارش قسمت',
            key: 'truncated-episode',
            title: 'متن قسمت ناقص برگشت و ترمیم شد',
            detail: 'قسمت ' + epNum + ' با ' + ep.sections.length + ' بخش ساخته شد؛ ' +
                    'هدف ' + (CFG.SECTIONS_TARGET || 5) + ' بخش است. ' +
                    'نشانهٔ رسیدن به سقف توکنِ خروجی یا فکر کردنِ بیش از اندازهٔ مدل.',
            instruction: 'متن را جمع‌وجورتر بنویس: تعداد بخش‌ها را رعایت کن و هر بخش را ' +
                         'کوتاه‌تر و متمرکزتر بیاور تا پاسخ به سقف طول نخورد.',
            owner: 'موتور', episode: epNum
          });
        } catch (eL2) {}
      }
    }
    try { delete ep.__repaired; } catch (eD) { ep.__repaired = undefined; }
    scrubSourceIds_(ep, items, refs);
    /* شناسهٔ بلندخوانده‌شده در متنِ گفتار — مرز در کد (۸.۵۵). */
    try {
      var idsc = epIdScrub_(ep);
      if (idsc.n) {
        logLine_('قسمت ' + epNum + ': ' + idsc.n + ' شناسهٔ فایل از متنِ گفتار برداشته شد.');
        logSelfFinding_(hub, {
          priority: 'متوسط', category: 'پرامپت', key: 'narr-id-leak',
          title: 'نویسنده شناسهٔ فایل را در متنِ گفتار آورد (پاک شد)',
          detail: 'قسمت ' + epNum + ': ' + idsc.n + ' مورد، نمونه: «' + idsc.sample + '».',
          instruction: 'شناسه فقط در sourceIds می‌نشیند؛ منبع را با نامِ آدم‌فهم بگو.',
          owner: 'موتور', episode: epNum
        });
      }
    } catch (eIs) {}
    // آیتمی که نویسنده گفت در دستهٔ غلط نشسته — گزارش می‌شود، جابه‌جا نمی‌شود.
    try { misfiledReport_(hub, ep, epNum, picked.title, items); } catch (eMf) {}

    // پاسِ وفاداری: پیش از اینکه متن به صدا تبدیل شود، نقل‌قول‌های بی‌پشتوانه،
    // نویسه‌های عربیِ ناخوانا و جمله‌های بیش از حد بلند علامت می‌خورند و
    // به‌عنوان یافتهٔ خودِ موتور در تب گزارش‌ها ثبت می‌شوند، تا قسمت بعد
    // همان‌ها به‌شکل دستور به پرامپت برگردند.
    /* ۱۷.۷ — سقفِ یک فایل در کد، نه فقط علامتِ پاسِ وفاداری (قسمت‌های ۹۴–۹۶). پیش از وفاداری، تا وفاداری
       متنِ نهایی را بسنجد؛ فقط وقتی وقت هست — یک فراخوانِ اضافه نباید اجرا را از سقفِ شش دقیقه رد کند. */
    try {
      if (new Date().getTime() - tStart < (Number(CFG.VG_CONDENSE_MAX_SPENT_MS) || 200000)) {
        runStage_('متن: فشرده‌سازی تا سقفِ یک فایل');
        var vcd = varietyCondense_(ep, connection, oneFileMaxChars_(), epNum);
        if (vcd.ep !== ep) ep = vcd.ep;
      } else if (varietyLen_(ep, connection) > oneFileMaxChars_()) {
        logLine_('قسمت ' + epNum + ': بلندتر از یک فایل است ولی وقتِ فشرده‌سازی نماند (' +
                 Math.round((new Date().getTime() - tStart) / 1000) + ' ثانیه گذشته).');
      }
    } catch (eVc) { logLine_('فشرده‌سازیِ قسمت ' + epNum + ' نشد: ' + eVc.message); }

    runStage_('متن: پاسِ وفاداری و زمین‌گیری');
    var fid = [];
    try {
      fid = fidelityCheck_({ hook: ep.hook, outro: ep.outro, sections: ep.sections,
                             connection: connection }, items, when, CFG.SHOW_NAME,
                            { expectOneFile: true });
    } catch (eF) { fid = []; }
    if (fid.length) {
      var byKind = {};
      for (var fz = 0; fz < fid.length; fz++) {
        byKind[fid[fz].kind] = (byKind[fid[fz].kind] || 0) + 1;
      }
      var parts = [];
      for (var kz in byKind) if (byKind.hasOwnProperty(kz)) parts.push(kz + ': ' + byKind[kz]);
      logLine_('پاس وفاداری قسمت ' + epNum + ' — ' + fid.length + ' نشانه (' + parts.join('، ') + ').');
      try {
        logSelfFinding_(hub, {
          priority: (byKind['نقل‌قول'] || byKind['تاریخ نیامده'] ||
                     byKind['نام برنامه نیامده']) ? 'جدی' : 'متوسط',
          category: 'پرامپت روایت',
          key: 'fidelity-' + Object.keys(byKind).sort().join('-'),
          title: 'پاس وفاداری در قسمت ' + epNum + ' نشانه گرفت: ' + parts.join('، '),
          detail: fid.slice(0, 8).map(function (x) {
            return '[' + x.kind + '] بخش «' + x.section + '»: ' + x.text; }).join(' | '),
          instruction: (byKind['نقل‌قول']
            ? 'در قسمت قبل نقل‌قولی آوردی که عیناً در منابع نبود. هر روایت، حدیث، آیه یا ' +
              'نقل‌قول را کلمه‌به‌کلمه از فیلد «متن/گفتار داخل فایل» بردار؛ اگر نداری، نقل نکن. '
            : '') +
            (byKind['جملهٔ بلند'] ? 'جمله‌های بالای سی کلمه را بشکن. ' : '') +
            (byKind['نویسهٔ عربی'] ? 'نویسه‌های عربی (ي، ك، ة) را با معادل فارسی جایگزین کن. ' : '') +
            (byKind['پیوند ساختگی']
              ? 'پیوندِ میان کلیپ‌ها را با عبارت‌های آمادهٔ کلیشه‌ای («جالب است که هر دو…»، ' +
                '«در نگاه اول بی‌ربط به نظر می‌رسند…»، «نخ نامرئی») نساز. اگر پیوندِ واقعی و ' +
                'قابل‌نشان‌دادن میان دو محتوا نیست، همان را صریح بگو و به تفکیک روایتشان کن. ' : '') +
            (byKind['تاریخ نیامده']
              ? 'در همان جمله‌های اولِ برنامه، روز هفته و تاریخ شمسی را کامل بگو. ' : '') +
            (byKind['نام برنامه نیامده']
              ? 'قلاب را با نامِ برنامه شروع کن: «' + CFG.SHOW_NAME + '». نامش را عوض نکن. ' : ''),
          owner: 'موتور', episode: epNum
        });
      } catch (eL) {}
    }

    // ۹.۱۱: دروازهٔ زمین‌گیری — جمله‌های ساختگی پیش از صدا حذف می‌شوند، نه «تا قسمتِ بعد» گزارش.
    try {
      var gr = groundEpisode_(ep, items.concat(refs), { mode: vMode });
      ep.__ground = gr;
      logLine_('زمین‌گیریِ قسمت ' + epNum + ': ' + (gr.judged ? gr.removed + ' جملهٔ ساختگی حذف شد' : 'داوری نشد — ' + gr.why) +
               (gr.pastRef ? ' · ' + gr.pastRef + ' ارجاعِ گذشته اصلاح شد' : ''));
      try { props_().setProperty(PK.GROUND_LAST, JSON.stringify({ ep: epNum, at: nowStr_(), judged: gr.judged, removed: gr.removed,
                                                                   kinds: gr.kinds, pastRef: gr.pastRef, why: gr.why, samples: gr.samples }).slice(0, 3000)); } catch (eGp) {}
    } catch (eGr) { logLine_('زمین‌گیری انجام نشد: ' + eGr.message); }

    // عکسِ محتوا: همین‌جا و نه جای دیگر، چون فقط در این نقطه متنِ نهایی و
    // متن‌های خام هر دو در حافظه‌اند. داوریِ معناییِ آن‌ها فردا انجام می‌شود
    // (بخش ۲۴) — وسطِ تولید نه وقتش هست نه جایش.
    // فراخوانِ رو به جلو (۳ → ۲۴) عمداً در try/catch است: در فایلِ سرِهم‌شده
    // بالا‌بردنِ تعریف‌ها مشکلی نمی‌سازد، ولی بارگذارهای جزئیِ tests/ می‌شکنند.
    // scrubSourceIds_ بالاتر هر شناسه‌ای از items و همچنین refs (ارجاع به
    // قسمت‌های گذشته) را «معتبر» می‌شمارد. اگر اینجا فقط items داده شود، بخشی
    // که به‌درستی به یک refs اِسناد داده «شکسته» شمرده می‌شود — دقیقاً همان
    // چیزی که در قسمت ۱۵ و ۱۶ دیده شد. items+refs باید همان استخری باشد که
    // scrubSourceIds_ برایش «شناخته‌شده» را تعریف کرده.
    try {
      auditSnap_(ENRICH_SHOW_VARIETY,
                 // picked.title نامِ «دسته» است، نه عنوانِ قسمت — همان‌طور که
                 // ستونِ چهارمِ تبِ پادکست‌ها هم همین را می‌گیرد.
                 { showName: CFG.SHOW_NAME, episode: epNum, title: ep.title,
                   category: picked.title, targetMin: varietyTargetMin_() },
                 { hook: ep.hook, outro: ep.outro, connection: connection,
                   sections: ep.sections },
                 items.concat(refs), fid);
    } catch (eSn) { logLine_('عکسِ محتوا گرفته نشد: ' + eSn.message); }

    runStage_('متن: پوشهٔ قسمت و گروهِ گویندگان');   // ۱۷.۶: پس از وفاداری هم مرحله (قرینهٔ درس‌نامه)
    var pad = ('0000' + epNum).slice(-4);
    var stamp = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'yyyyMMdd');
    // پوشهٔ اختصاصیِ همین برنامه، تا با قسمت‌های درس‌نامه قاطی نشود
    var folder = showFolder_(CFG.VARIETY_FOLDER)
                   .createFolder('قسمت ' + pad + ' — ' + stamp + ' — ' + picked.title);

    // نقش‌گزینیِ گویندگان همین‌جا انجام و ذخیره می‌شود — یک بار، برای همیشهٔ همین
    // قسمت. اگر به اجرای صداگذاری واگذارش کنیم، هر اجرا از نو نقش می‌گزیند و
    // گویندهٔ وسطِ فایل عوض می‌شود.
    try { ensureCast_(ep, ENRICH_SHOW_VARIETY, epNum, picked.title); }
    catch (eCast) { logLine_('نقش‌گزینی انجام نشد: ' + eCast.message); }

    // متن و آیتم‌ها را در پوشهٔ قسمت ذخیره می‌کنیم تا اجرای بعدی بتواند ادامه دهد
    writeEpisodeJson_(folder, { ep: ep, items: items, refs: refs, cat: picked.title,
                       epNum: epNum, theme: theme, connection: connection, route: route, curate: curNote, date: when,
                       // دستورهای تزریق‌شده همراه قسمت ذخیره می‌شوند تا بستنشان
                       // به بعد از انتشار موکول شود، نه همین‌جا.
                       orders: orders });

    markUsed_(hub, items, epNum);
    try { vgPostNote_(picked.combined ? SCI_COMBINE_KEY : picked.title, items.length); } catch (ePn2) {}   // ۲۱.۸
    bumpRefs_(hub, refs.concat(reusedIn));   // بازاستفادهٔ کامل هم در ستونِ ارجاع ثبت می‌شود (۸.۹۹)
    // شمارندهٔ «رد در گزینش» تازه این‌جا بالا می‌رود — بعد از اینکه فایل قسمت
    // ذخیره شد. پیش‌تر بلافاصله بعدِ گزینش نوشته می‌شد و اگر اجرا وسطِ نگارش
    // کشته می‌شد، آیتم‌های ردشده امتیازِ منفی‌شان را نگه می‌داشتند بی آنکه
    // قسمتی ساخته شده باشد؛ دو بار که تکرار می‌شد، برای همیشه کنار می‌رفتند.
    if (rejected.length) { try { bumpRejections_(hub, rejected); } catch (eBr) {} }

    var cnt = kindCount_(items);

    runStage_('متن: ثبتِ قسمت در شیت‌ها');
    var pod = ensureTab_(hub, CFG.TAB_PODCASTS, PODCAST_HEADERS);
    pod.appendRow([epNum, nowStr_(), ep.title, picked.title, cnt['ویدیو'], cnt['عکس'],
                   '—', '', '', '', 'در حال ساخت صدا',
                   items.map(function (x) { return x.id; }).join(', '),
                   '', cnt['صدا'], cnt['سند']]);
    /* ۱۳.۴ (ج): منبع و قطعه‌های همین قسمت — ایمیلِ ۱۰ و تلگرام. شکستِ گزارش قسمت را نمی‌اندازد. */
    try { if (CFG.VG_ON !== false && typeof vgReport_ === 'function') vgReport_(epNum, ep.title, items, vgJudged, poolKinds); }
    catch (eVr) { logLine_('گزارشِ منبعِ قسمت نوشته نشد: ' + eVr.message); }

    // دستورهای بازبینی این‌جا بسته نمی‌شوند. اگر صداگذاری یا ارسال شکست بخورد،
    // قسمت اصلاً منتشر نشده و بستنِ دستور یعنی اصلاح برای همیشه گم می‌شود.
    // بستن، در پایانِ مرحلهٔ «ارسال» انجام می‌شود (renderAudioStep_).

    /* ۲۳.۶: «در جریان» **پیش از** شمارهٔ قسمت. میانِ این دو نوشتنِ درخواستِ غنی‌سازی بود؛ اجرایی که همان‌جا کشته می‌شد
       شماره‌ای ثبت‌شده و هیچ قسمتِ در جریانی می‌گذاشت، و `epMadeToday_` تا فردا «ساخته شده» می‌گفت. */
    var pend = { epNum: epNum, folderId: folder.getId(), podRow: pod.getLastRow(),
                 chunkIdx: 0, partNo: 1, files: [], phase: 'speak' };
    props_().setProperty(PK.PENDING, JSON.stringify(pend));
    props_().setProperty(PK.EP_NUM, String(epNum));
    var recent = (props_().getProperty(PK.LAST_CATS) || '').split('|').filter(String);
    recent.push(picked.title);
    props_().setProperty(PK.LAST_CATS, recent.slice(-4).join('|'));

    // ── پیش از صدا: پنجرهٔ غنی‌سازیِ اینترنتی ──
    // متن حالا آماده است. اگر وقت هست، پیش از صداگذاری یک نوبت برای Cowork
    // گذاشته می‌شود تا با جست‌وجوی وب تکمیل و تعمیقش کند. «اگر وقت هست» شرطِ
    // مهمی است: انتظار نباید ساعتِ رسیدنِ پادکست را عقب بیندازد.
    // ترتیب مهم است: نشانهٔ دستی درونِ همین فراخوان مصرف می‌شود، پس پیش از آن
    // می‌پرسیم که آیا دستی بوده — تا دروازهٔ ساعت را برایش نگذاریم.
    runStage_('متن: درخواستِ غنی‌سازی و ذخیرهٔ وضعیت');
    var manualNow = enrichForcePending_();
    var wantEnrich = enrichWorthWaiting_(CFG.EPISODE_HOUR || 7);
    if (wantEnrich) {
      pend.phase = 'enrich';
      pend.enrichAt = nowStr_();
      // در تولیدِ دستی، «نه پیش از ساعتِ هفت» بی‌معنی است: کاربر منتظرِ همین
      // قسمت است، نه منتظرِ فردا صبح.
      if (!manualNow) pend.notBeforeHour = clampHour_(CFG.EPISODE_HOUR, 7);
      writeEnrichRequest_(ENRICH_SHOW_VARIETY, epNum, ep, items,
                          { category: picked.title });
    }
    props_().setProperty(PK.PENDING, JSON.stringify(pend));
    epWriteGuardDone_(ENRICH_SHOW_VARIETY, 'produceEpisodeRetry');
    try { if (typeof mailQueueDrop_ === 'function') mailQueueDrop_('variety-few'); } catch (eMd) {}   // «ساخته نشد»ِ صبح دیگر راست نیست

    // صداگذاری در همین اجرا شروع نمی‌شود. آماده‌سازی بالا (اسکن تب، گزینش، نگارش)
    // خودش چند دقیقه می‌برد؛ اگر صدا هم همین‌جا شروع شود، مجموع از سقف شش‌دقیقه‌ای
    // Apps Script رد می‌شود و اجرا وسط کار کشته می‌شود. پس صدا اجرای تازهٔ خودش را می‌گیرد.
    scheduleContinue_(wantEnrich ? 5 * 60 * 1000 : 45 * 1000);
    logLine_('قسمت ' + epNum + ' نوشته شد؛ ' +
             (wantEnrich ? 'منتظرِ غنی‌سازیِ اینترنتی.' : 'صداگذاری در اجرای بعدی شروع می‌شود.'));
    return { ok: true, episode: epNum, title: ep.title, duration: 'در حال ساخت', pending: true };
  } catch (err) {
    logLine_('خطای تولید: ' + err.message);
    epWriteGuardEnd_(wg, err);      // ۲۳.۶: تلاشِ دوبارهٔ هفت‌دقیقه‌ای سرِ جایش می‌ماند
    try { lock.releaseLock(); } catch (e) {}
    throw err;
  }

  } finally { epWriteGuardEnd_(wg); runExit_('produceEpisode'); }
}

function produceEpisodeContinue() {
  /* شاهدِ اجرا (۸.۵۴): تا امروز ادامه‌ها هیچ شاهدی نداشتند، پس ادامهٔ کشته‌شده
     در `runs` هم دیده نمی‌شد. */
  runEnter_('produceEpisodeContinue');
  try { return renderAudioStep_(); } finally { runExit_('produceEpisodeContinue'); }
}

/**
 * نگهبان. اگر اجرایی وسط صداگذاری کشته شود، تریگرِ ادامه ساخته نمی‌شود و قسمت
 * تا اجرای روز بعد معلق می‌ماند. این تابع از دل همگام‌سازی صدا زده می‌شود و
 * هر قسمتِ نیمه‌تمامِ بی‌صاحب را دوباره به راه می‌اندازد.
 */
function resumeStalledEpisode_() {
  if (!props_().getProperty(PK.PENDING)) return false;
  // چرا دیگر «آیا تریگری هست» را نمی‌پرسیم: تریگرِ یک‌بارمصرفِ after() پس از
  // زدن هم در getProjectTriggers() می‌ماند. صبح ۱۲ مرداد دقیقاً همین شد —
  // اجرای ادغام کشته شد، تریگرِ زده‌شده هنوز در فهرست بود، نگهبان گفت «پس
  // زمان‌بندی شده» و قسمت ۴ تا ساعت‌ها بعد مرده ماند. حالا ملاک ساعت است:
  // اگر نوبتِ ادامه گذشته و خبری نشده، رشته پاره شده است.
  // «رها شده» یعنی یکی از این دو: یا راننده‌ای در کار نیست (هیچ تریگرِ
  // ادامه‌ای در فهرست نمانده — مثلاً کسی «نصب زمان‌بندی» را دوباره زده و
  // تریگرها پاک شده‌اند)، یا نوبتش گذشته و خبری نشده.
  //
  // هیچ‌کدام به‌تنهایی کافی نیست. «تریگر هست» به‌تنهایی همان اشتباهِ نسخهٔ ۵٫۷
  // بود که قسمت ۴ را کشت (تریگرِ زده‌شده هم در فهرست می‌ماند). «نوبت گذشته»
  // به‌تنهایی هم قسمتی را که تریگرش پاک شده تا ساعت‌ها بعد به خواب می‌برد.
  var hasTrig = false;
  try {
    var ts = ScriptApp.getProjectTriggers();
    for (var i = 0; i < ts.length; i++) {
      if (ts[i].getHandlerFunction() === 'produceEpisodeContinue') { hasTrig = true; break; }
    }
  } catch (eT) { hasTrig = true; }   // فهرست را نتوانستیم بخوانیم؟ سخت‌گیری نکن
  var due = Number(props_().getProperty(PK.CONT_DUE) || 0);
  var now = new Date().getTime();
  var GRACE = 12 * 60 * 1000;   // مجالِ صف و تأخیرِ خودِ تریگرهای Apps Script
  // سقفِ بالا هم لازم است. بلندترین انتظارِ مشروعِ موتور چند ساعت است
  // (دروازهٔ ساعت از آماده‌سازیِ ۴ صبح تا انتشارِ ۷ صبح، به‌علاوهٔ ۹۰ دقیقه
  // غنی‌سازی). یک «نوبت»ِ سالِ ۲۰۹۹ — از پرشِ ساعتِ سرور، از ویرایشِ دستی، از
  // هر چه — نباید قسمت را تا آن سال قفل کند. بیدارکردنِ زودهنگام ارزان است
  // (دروازهٔ ساعت دوباره پارکش می‌کند)؛ نخوابیدنِ ابدی گران.
  var MAXWAIT = 12 * 60 * 60 * 1000;
  if (hasTrig && isFinite(due) && due > 0 && due < now + MAXWAIT &&
      now < due + GRACE) return false;
  scheduleContinue_(60 * 1000);
  logLine_('قسمت نیمه‌تمام پیدا شد و نوبتِ ادامه‌اش گذشته بود؛ صداگذاری دوباره زمان‌بندی شد.');
  return true;
}

function clearAudioTriggers_() {
  var ts = ScriptApp.getProjectTriggers();
  for (var i = 0; i < ts.length; i++) {
    if (ts[i].getHandlerFunction() === 'produceEpisodeContinue') ScriptApp.deleteTrigger(ts[i]);
  }
}

/** پایانِ کار: هم تریگرها، هم «نوبتِ ادامه». */
function clearAudioContinuation_() {
  clearAudioTriggers_();
  try { props_().deleteProperty(PK.CONT_DUE); } catch (e) {}
  epGuardDone_('variety');
}

/**
 * ══ نگهبانِ ادامهٔ قسمت (۸.۵۴) — همان نگهبانِ شبانهٔ ۸.۵۳، برای ساختِ قسمت ══
 *
 * ۶ اکتبر درس‌نامهٔ ۶۲ (درسِ ۴۰) ساعتِ ۰۸:۳۳ فایلِ دومش را ساخت و ادامهٔ
 * «تحویل» را زمان‌بندی کرد — و تا ۱۰:۰۷ هیچ اتفاقی نیفتاد. وارسیِ سلامت پیدایش
 * کرد و تحویل ۱۰:۱۲ تمام شد: ۹۵ دقیقه تأخیر، بی هیچ خطا. تنها جاهایی که «ادامه»
 * را می‌سازند خودِ اجراها هستند؛ اجرایی که سرِ شش دقیقه کشته شود هیچ ادامه‌ای
 * نمی‌سازد، و نگهبانِ «نوبت گذشته» فقط وقتی صدا زده می‌شد که همگام‌سازی (هر دو
 * ساعت) یا وارسیِ سلامت (۱۰ صبح) دویدند.
 *
 * پس هر اجرای ادامه، **پیش از هر کاری**، ادامه‌ای برای `EP_GUARD_MS` بعد
 * می‌گذارد (بیش از سقفِ شش دقیقهٔ گوگل). اجرای سالم آن را با ادامهٔ عادیِ
 * خودش عوض می‌کند (`scheduleContinue_` نگهبان را برمی‌دارد) یا در پایان پاکش
 * می‌کند. رسیدن به این‌جا با نگهبانِ هنوز-مسلح یعنی اجرای پیشین کشته شد — و
 * شمرده می‌شود: همان مرحلهٔ همان قسمت بیش از `EP_GUARD_MAX` بار ⇒ نگهبان دیگر
 * مسلح نمی‌شود (حلقهٔ کشته‌شدن هر هفت دقیقه پول و سهمیه می‌خورد) و همان نگهبانِ
 * قدیمیِ «نوبت گذشته» می‌مانَد.
 *
 * شاهد در Script Properties است، نه در سیاهه (۸.۱۱): همان سرویسی که کُشت،
 * نمی‌تواند شاهد را بنویسد.
 */
function epGuardMap_() {
  try {
    var m = JSON.parse(props_().getProperty(PK.EP_GUARD) || '{}');
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  } catch (e) { return {}; }
}
function epGuardSave_(m) {
  try { props_().setProperty(PK.EP_GUARD, JSON.stringify(m || {})); } catch (e) {}
}

/** `was` (فقط نگهبانِ نوشتن): {at, phase}ِ همان اجرای پیشین. @return {{killed:boolean, armed:boolean, n:number}} */
function epGuardBegin_(show, ep, phase, sched, was) {
  var out = { killed: false, armed: false, n: 0 };
  if (CFG.EP_GUARD_ON === false) return out;
  var m = epGuardMap_(), g = m[show] || {};
  var same = String(g.ep) === String(ep) && String(g.phase) === String(phase || '');
  if (g.armed) {
    g.n = same ? (Number(g.n) || 0) + 1 : (was ? 0 : 1);      // نوشتن: هر روز شمارِ خودش
    if (g.err) g.fail = g.err;                                // با خطا ایستاد — کشته نشد
    else {
      out.killed = true;
      g.kill = { at: (was && was.at) || nowStr_(), ep: String(ep), phase: String((was && was.phase) || g.phase || '') };
    }
  } else if (!same) {
    g.n = 0;
  }
  delete g.err;
  out.n = Number(g.n) || 0;
  var max = Math.max(1, Number(CFG.EP_GUARD_MAX) || 3);
  g.ep = String(ep); g.phase = String(phase || '');
  if (out.n >= max) {
    g.armed = 0; g.gaveUp = nowStr_();
    m[show] = g; epGuardSave_(m);
    return out;
  }
  try {
    sched(Math.max(400000, Number(CFG.EP_GUARD_MS) || 420000));
    g.armed = new Date().getTime();
    out.armed = true;
  } catch (eS) { g.armed = 0; }
  m[show] = g; epGuardSave_(m);
  return out;
}

/**
 * ساختنِ تریگرِ ادامه شکست خورد (۸.۵۴) — شاهد در Properties. تا امروز این خطا فقط
 * پرتاب می‌شد و راهِ «قفل گرفته بود» آن را در `catch (eL) {}` می‌بلعید: زنجیره پاره
 * می‌شد و هیچ‌جا گفته نمی‌شد چرا. علتِ رایجش سقفِ بیست تریگرِ Apps Script است، و
 * آن را فقط پیامِ خودِ خطا می‌گوید.
 */
function epTrigFailNote_(fn, e) {
  try {
    props_().setProperty(PK.EP_TRIG_FAIL, JSON.stringify({ at: nowStr_(), fn: String(fn),
      msg: String((e && e.message) || e || '').slice(0, 160),
      n: (function () { try { return ScriptApp.getProjectTriggers().length; } catch (eN) { return -1; } })() }));
  } catch (eS) {}
}

/**
 * جا باز کردن زیرِ سقفِ بیست تریگر (۱۷.۳). ۵ نوامبر ۰۲:۴۷ ساختنِ تریگرِ ادامهٔ درس‌نامه با
 * «too many triggers» شکست خورد (۲۱ تریگر) و قسمت ۹۶ دقیقه بی‌راننده ماند تا درِ ساعتی.
 * علت: تریگرِ یک‌بارمصرفِ `after()` پس از شلیک از فهرست بیرون نمی‌رود؛ `afterCodeSwap` هرگز
 * تریگرِ خودش را پاک نمی‌کرد (و راهِ «هنوز ننشسته» یکی دیگر می‌افزود) و `sfxBulkRun` دوتایی ماند.
 * فقط همین دستِ یک‌بارمصرف‌ها پاک می‌شود — تریگرهای زمان‌بندیِ روزانه هرگز —
 * و `afterCodeSwap` تا وقتی تعویضی در راه است (`SELFUP_PENDING`) دست نمی‌خورد.
 * خروجی: شمارِ پاک‌شده‌ها.
 */
var TRIG_DISPOSABLE_ = ['afterCodeSwap', 'sfxBulkRun'];
function trigMakeRoom_() {
  var freed = 0, seen = {}, swapPending = false;
  try { swapPending = !!props_().getProperty(PK.SELFUP_PENDING); } catch (eP) { swapPending = true; }
  var ts = [];
  try { ts = ScriptApp.getProjectTriggers(); } catch (eT) { return 0; }
  for (var i = 0; i < ts.length; i++) {
    var fn = '';
    try { fn = ts[i].getHandlerFunction(); } catch (eF) { continue; }
    if (TRIG_DISPOSABLE_.indexOf(fn) < 0) continue;
    if (fn === 'afterCodeSwap' && swapPending) continue;
    var keep = fn !== 'afterCodeSwap' && !seen[fn];
    seen[fn] = true;
    if (keep) continue;
    try { ScriptApp.deleteTrigger(ts[i]); freed++; } catch (eD) {}
  }
  if (freed) { try { logLine_('سقفِ تریگر: ' + freed + ' تریگرِ یک‌بارمصرفِ جامانده پاک شد.'); } catch (eL) {} }
  return freed;
}

/** تریگرِ ادامه را بساز؛ اگر سقف پر بود، یک بار جا باز کن و دوباره بساز (۱۷.۳). */
function trigAfterRoomy_(fn, ms) {
  try { return ScriptApp.newTrigger(fn).timeBased().after(ms).create(); }
  catch (e1) {
    if (trigMakeRoom_() > 0) return ScriptApp.newTrigger(fn).timeBased().after(ms).create();
    throw e1;
  }
}

/** ادامهٔ عادی یا پایان: نگهبان برداشته می‌شود — کشته‌نشدن یعنی همین. */
function epGuardDisarm_(show) {
  try {
    var m = epGuardMap_();
    if (m[show] && m[show].armed) { m[show].armed = 0; epGuardSave_(m); }
  } catch (e) {}
}

/** قسمتِ تمام‌شده: شمارش هم پاک می‌شود، فقط آخرین کشته‌شدن برای گزارش می‌مانَد. */
function epGuardDone_(show) {
  try {
    var m = epGuardMap_();
    if (m[show]) { m[show] = { kill: m[show].kill || null, fail: m[show].fail || null, armed: 0, n: 0 }; epGuardSave_(m); }
  } catch (e) {}
}

/**
 * ══ نگهبانِ **نوشتن** (۲۳.۶) ══
 * نگهبانِ ۸.۵۴ فقط اجراهای ادامه را می‌پایید. اجرای اول — گزینش، نوشتن، فشرده‌سازی — اگر سرِ شش دقیقه کشته می‌شد، تا ساعتِ
 * انتشار هیچ‌چیز دوباره راهش نمی‌انداخت. ۲۶ دسامبر درس‌نامهٔ ۱۳۱ ساعتِ ۰۵:۰۸ مُرد و ۰۸:۰۲ از نو نوشته شد: دیر، و بی غنی‌سازی
 * (درخواستش فقط پیش از ۰۶:۳۰ معنا دارد). از ۱ نوامبر هفت بار همین شد و هر هفت بار اجرای دوباره در چند دقیقه درست رفت؛ و خطِ
 * همین نگهبان همان روزها «هیچ اجرایی کشته نشد» می‌گفت.
 *
 * پس همان کار، برای نوشتن: پیش از کار، تلاشِ دوباره برای هفت دقیقهٔ بعد (همان تابعِ `…Retry`، پس تقویم و «روزی یکی» همچنان
 * تصمیم می‌گیرند). نوشته شد، یا بی خطا «امروز چیزی نیست» گفت ⇒ برداشته می‌شود. با **خطا** ایستاد ⇒ می‌ماند، و «کشته» شمرده
 * نمی‌شود. فقط اجرای خودکار؛ سقفش همان `EP_GUARD_MAX` در روز.
 */
function epWriteFns_(show) {
  return String(show) === String(ENRICH_SHOW_SPECIAL) ? ['prepareSpecialEpisode', 'produceSpecialEpisode'] : ['prepareEpisode', 'produceEpisode'];
}

/** ⇒ دستگیرهٔ همین اجرا برای `epWriteGuardEnd_`، یا null اگر مسلح نشد. */
function epWriteGuardBegin_(show, fn) {
  try {
    var key = show + ':write', old = epGuardMap_()[key] || {}, was = {};
    if (old.armed && !old.err) {
      var st = runLastStage_(epWriteFns_(show), old.armed);
      was.at = (st && st.at) || Utilities.formatDate(new Date(Number(old.armed)), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm');
      if (st) was.phase = st.st.replace(/^متن: /, '');
    }
    var g = epGuardBegin_(key, String(nowStr_()).slice(0, 10), 'نوشتن',
                          function (ms) { clearRetryTriggers_(fn); trigAfterRoomy_(fn, ms); }, was);
    if (g.killed) {
      var a = epKills_();
      a.push({ at: was.at, show: String(show), phase: was.phase || '' });
      props_().setProperty(PK.EP_KILLS, JSON.stringify(a.slice(-20)));
    }
    return g.armed ? { key: key, fn: fn } : null;
  } catch (e) { return null; }
}

/** پایانِ اجرایی که قسمت ننوشت. بی خطا ⇒ برداشته؛ با خطا ⇒ می‌ماند تا هفت دقیقه بعد دوباره برود. */
function epWriteGuardEnd_(wg, err) {
  if (!wg) return;
  try {
    var m = epGuardMap_(), g = m[wg.key];
    if (!g || !g.armed || g.err) return;
    if (err) g.err = { at: nowStr_(), msg: String((err && err.message) || err).slice(0, 160) };
    else { g.armed = 0; clearRetryTriggers_(wg.fn); }
    epGuardSave_(m);
  } catch (e) {}
}

/** قسمت نوشته شد: نگهبان، تریگرش، و مهرِ «ناتمام»ِ اجرای کشته‌شدهٔ پیشین. */
function epWriteGuardDone_(show, fn) {
  epGuardDone_(show + ':write');
  try { clearRetryTriggers_(fn); } catch (e) {}
  runSuperseded_(epWriteFns_(show));
}

function epKills_() {
  try { var a = JSON.parse(props_().getProperty(PK.EP_KILLS) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}

/**
 * ══ «کم آمد» ⇒ دستهٔ بعدی همین حالا (۲۳.۶) ══
 * هر تلاش یک دسته را می‌سنجد (حدودِ یک دقیقه)، و دستهٔ بعدی تا ۲۳.۵ منتظرِ ساعتِ انتشار و درِ ساعتی می‌ماند: ۲۶ دسامبر
 * ۰۴:۰۸، ۰۷:۰۷، ۰۸:۴۱ — و ۲۳ دسامبر ۱۰:۳۶، پس از پنج تلاش. از نُه روزِ تولیدِ دسامبر شش روز تلاشِ اول کم آورد؛ یعنی بیشترِ
 * روزها دیر، و بی غنی‌سازی. همان تلاش‌ها، همان دروازه‌ها و همان قاعدهٔ چهار عضو، فقط پشتِ سرِ هم.
 *
 * شمارنده همان شمارندهٔ درِ ساعتی (`epCatchUp_`) است، و هر تلاشِ زنجیره پشتش یک دستهٔ تازه‌کنارگذاشته دارد؛ پس جمعِ تلاش‌های
 * روز عوض نمی‌شود و آن در همان دو نوبتِ خودش را نگه می‌دارد. زنجیره فقط میانِ دسته‌های علمی است: ترکیب آخرین حلقه است، و
 * دستهٔ بیرون از قفل اصلاً زنجیره نمی‌سازد. ⇒ شمارِ تلاش، یا ۰.
 */
function epFewChain_(picked) {
  if (CFG.EP_FEW_CHAIN === false || CFG.VG_ON === false || !picked || picked.combined) return 0;
  if (catLockOn_() && catLockList_().indexOf(picked.title) === -1) return 0;
  try {
    var today = String(nowStr_()).slice(0, 10), key = PK.EP_MADE_DAY + '_cu_' + ENRICH_SHOW_VARIETY;
    var tp = String(props_().getProperty(key) || '').split('|'), n = tp[0] === today ? (Number(tp[1]) || 0) : 0;
    if (n >= Math.min(vgSkipNow_().length, Math.max(1, (CFG.CAT_LOCK || []).length || 4))) return 0;
    clearRetryTriggers_('produceEpisodeRetry');
    trigAfterRoomy_('produceEpisodeRetry', 60000);
    epGuardDisarm_(ENRICH_SHOW_VARIETY + ':write');           // تریگرِ بالا جای نگهبان نشست
    props_().setProperty(key, today + '|' + (n + 1));
    logLine_('تولید: دستهٔ بعدی یک دقیقهٔ دیگر امتحان می‌شود (تلاشِ ' + (n + 1) + ').');
    return n + 1;
  } catch (e) { logLine_('تولید: تلاش با دستهٔ بعدی زمان‌بندی نشد — ' + String(e.message).slice(0, 100)); return 0; }
}

/** امروز هر دسته پس از دروازه چند عضو داد: «علمی و آموزشی 2 · …»؛ هیچ ⇒ ''. */
function vgFewToday_() {
  try {
    var m = JSON.parse(props_().getProperty(PK.VG_POST) || '{}') || {}, today = String(nowStr_()).slice(0, 10), out = [];
    for (var k in m) if (Object.prototype.hasOwnProperty.call(m, k) && String((m[k] || {}).at || '').slice(0, 10) === today && Number(m[k].n) < 4) out.push(k + ' ' + (Number(m[k].n) || 0));
    return out.join(' · ');
  } catch (e) { return ''; }
}

/** ۲۳.۶: «امروز ساخته نشد» در ایمیلِ روزانه — یک خبر وقتی زنجیره تمام شد، جای خبرِ پیشین؛ نه برای هر دسته یکی. */
function vgFewMail_(fewT, manual) {
  if (CFG.VG_ON === false) return false;
  try {
    return mailQueue_('variety-few', '«' + CFG.SHOW_NAME + '»: امروز هیچ‌یک از دسته‌های آزموده به چهار عضوِ واجد نرسید',
                      'پس از دروازهٔ منبع (فقط مجموعه‌های علمیِ مطمئن، بی‌مجموعه با «بله»ی داور): ' + fewT + '.' +
                      (manual ? '' : ' درِ ساعتی تا سقفِ تلاش‌های امروز باز هم امتحان می‌کند.'), true);
  } catch (e) { return false; }
}

/**
 * درِ دوم، ساعتی (۸.۵۴): ادامه‌ای که هرگز زده نشد (تریگرِ یک‌باره‌ای که گوگل نزد، یا
 * اجرایی که پیش از رسیدن به نگهبان مرد). فقط Properties و فهرستِ تریگرها — بی هاب،
 * بی سیاهه، چون روی تریگرِ ساعتی است (۷٫۶۳/۷٫۸۴). اگر نگهبانِ همان مرحله دست
 * کشیده، این در هم دست می‌کشد؛ وگرنه حلقهٔ هفت‌دقیقه‌ای را ساعتی ادامه می‌داد.
 */
/**
 * ══ قسمتی که امروز ساخته نشد، خودش جبران می‌شود (۹.۶۰) ══
 * ۱۹ اکتبر درس‌نامه ساخته نشد (اجرای ۰۵:۰۲ پیش از نوشتن مُرد و مُهرش ماند)، و تنها چیزی که پیش آمد پیامِ ناظر بود:
 * «برای امروز دکمهٔ ساختِ درس‌نامه را از منو بزنید». او: «هر بار باید یه سورپرایز داشته باشم … پس کی این اتوماسیون
 * درست کار می‌کنه». کاری که موتور می‌تواند، کارِ او نیست. ۹.۵۹ مُهرِ بی‌قسمت را در آینده نمی‌پذیرد؛ این‌جا، ساعتی، هر
 * برنامه‌ای که ساعتش گذشته، چیزی در جریان ندارد و **قسمتِ تحویل‌شده‌ای با تاریخِ امروز** ندارد (`EP_LAST`/`SP_LAST` — شاهدِ واقعیِ ساخت، نه مُهر)،
 * یک بار دیگر راه می‌افتد — از همان درِ تلاشِ دوبارهٔ همیشگی، پس تقویم همچنان تصمیم می‌گیرد. مُهرِ امروزِ همان برنامه
 * که پشتش قسمتی نیست برداشته می‌شود؛ سقف `EP_CATCHUP_MAX` تلاش در روز، تا اجرایی که هر بار می‌میرد چرخه نشود.
 * `opt` فقط برای آزمون: {hour, today}.
 */
function epCatchUp_(opt) {
  opt = opt || {};
  var out = [];
  if (CFG.EP_CATCHUP === false) return out;
  var P = props_();
  var today = opt.today || String(nowStr_()).slice(0, 10);
  var h = (opt.hour !== undefined) ? Number(opt.hour)
        : Number(Utilities.formatDate(new Date(), CFG.TIMEZONE, 'H'));
  var shows = [
    { show: ENRICH_SHOW_VARIETY, hour: Number(CFG.EPISODE_HOUR) || 7, pend: PK.PENDING, fn: 'produceEpisodeRetry',
      last: PK.EP_LAST, name: CFG.SHOW_NAME },
    { show: ENRICH_SHOW_SPECIAL, hour: Number(CFG.SPECIAL_HOUR) || 8, pend: PK.SP_PENDING, fn: 'produceSpecialEpisodeRetry',
      last: PK.SP_LAST, name: CFG.SPECIAL_SHOW_NAME }];
  for (var i = 0; i < shows.length; i++) {
    var s = shows[i];
    if (h < s.hour + 1 || h >= (Number(CFG.EP_CATCHUP_LAST_H) || 20)) continue;
    if (P.getProperty(s.pend)) continue;                                   // در جریان ⇒ کارِ epStallKick_
    var okKey = PK.EP_MADE_DAY + '_ok_' + s.show;
    if (String(P.getProperty(okKey) || '') === today) continue;           // امروز یک بار دیده شد ⇒ بی خواندنِ هاب
    /* ۱۹.۷: روزِ تعطیلِ تقویم «ساخته‌نشده» نیست — دروازه امروز پرسیده شده و «تعطیل» گفته. بی این، هر روزِ تعطیل هر ساعت
       تلاش و «جبرانِ خودکار» ایمیل می‌شد. اگر دروازه امروز اصلاً پرسیده نشده (تریگر نزده)، این‌جا چیزی نمی‌داند و جبران مثلِ قبل می‌رود. */
    try { if (calOffToday_(s.show, today)) { P.setProperty(okKey, today); continue; } } catch (eCal) {}
    var tryKey = PK.EP_MADE_DAY + '_cu_' + s.show, tp = String(P.getProperty(tryKey) || '').split('|');
    var n = tp[0] === today ? (Number(tp[1]) || 0) : 0;
    /* ══ ۱۷.۰: هر دستهٔ علمی یک نوبت، نه دو تلاش برای چهار دسته ══
       ۴ نوامبر: «از همه جا» ساخته نشد. هر تلاش فقط **یک** دسته را امتحان می‌کند و اگر پس از دروازهٔ منبع کم آمد، همان دسته
       را به `vgSkipAdd_` می‌دهد تا تلاشِ بعد سراغِ دستهٔ بعدی برود — ولی سقفِ روزانه ۲ بود و قفلِ دسته چهار دسته دارد. سه دسته
       «کم» خوردند، تلاش‌ها تمام شد، و «مستند و مصاحبه» هرگز امتحان نشد: «پادکست متوقف نشود» (۱۱.۱) با یک عدد شکست.
       پس هر دسته‌ای که امروز کنار رفت یک تلاشِ اضافه می‌دهد — این پیشرفت است، نه حلقه: هر نوبت یک دسته را برای همیشهٔ امروز
       می‌بندد — و سقفش طولِ قفل است، پس شمار محدود می‌ماند. اجرایی که می‌میرد هیچ دسته‌ای نمی‌بندد و همان سقفِ ۲ را دارد. */
    var cuMax = Math.max(1, Number(CFG.EP_CATCHUP_MAX) || 2);
    if (s.show === ENRICH_SHOW_VARIETY) {
      var skN = 0;
      try { skN = vgSkipNow_().length; } catch (eSk) { skN = 0; }
      cuMax += Math.min(skN, Math.max(1, (CFG.CAT_LOCK || []).length || 4));
    }
    if (n >= cuMax) continue;
    /* شاهد از Properties، نه هاب: این ساعتی است و هابِ ۲۹ مگابایتی را باز نمی‌کند (۷٫۶۳؛ `run_bridge_voice_test` ۲۶.۳ همین
       را گرفت). `EP_LAST`/`SP_LAST` را پایانِ هر قسمتِ تحویل‌شده می‌نویسد — از کدهای قدیم هم، پس روزِ نصب هم درست است. */
    var lastRaw = P.getProperty(s.last);
    if (!lastRaw) continue;                                               // هیچ قسمتِ تحویل‌شده‌ای ثبت نیست ⇒ داوری ممکن نیست
    var made = false;
    try {
      var last = JSON.parse(lastRaw || 'null');
      made = !!(last && String(last.at || '').slice(0, 10) === today);
    } catch (eH) { continue; }                                            // نخواندن ≠ ساخته نشد؛ دورِ بعد
    if (made) { P.setProperty(okKey, today); continue; }
    var stamped = epMadeToday_(s.show);
    if (stamped) {
      try { P.deleteProperty(epMadeKey_(s.show)); } catch (eD) {}
      var sharedV = String(P.getProperty(PK.EP_MADE_DAY) || '');
      if (sharedV === String(s.show) + '|' + today) { try { P.deleteProperty(PK.EP_MADE_DAY); } catch (eD2) {} }
    }
    P.setProperty(tryKey, today + '|' + (n + 1));
    try { clearRetryTriggers_(s.fn); ScriptApp.newTrigger(s.fn).timeBased().after(60000).create(); }
    catch (eT) { logLine_('جبرانِ «' + s.name + '»: تریگر ساخته نشد — ' + eT.message); continue; }
    var why = '«' + s.name + '» امروز ساخته نشده بود' + (stamped ? ' (مُهرِ «ساخته شد» بود ولی هیچ ردیفی با تاریخِ امروز نه)' : '') +
              '؛ موتور خودش دوباره راهش انداخت (تلاشِ ' + (n + 1) + ').';
    logLine_('جبران: ' + why);
    try { mailQueue_('ep-catchup-' + s.show, 'جبرانِ خودکار: ' + s.name, why); } catch (eM) {}
    out.push({ show: s.show, stamped: stamped, n: n + 1 });
  }
  return out;
}

function epStallKick_() {
  var out = [];
  var specs = [
    { show: 'variety', pend: PK.PENDING, due: PK.CONT_DUE, fn: 'produceEpisodeContinue',
      sched: function (ms) { scheduleContinue_(ms); } },
    { show: 'special', pend: PK.SP_PENDING, due: PK.SP_CONT_DUE, fn: 'produceSpecialContinue',
      sched: function (ms) { scheduleSpecialContinue_(ms); } }
  ];
  var ts = null;
  for (var i = 0; i < specs.length; i++) {
    var s = specs[i];
    try {
      var raw = props_().getProperty(s.pend);
      if (!raw) continue;
      var g = epGuardMap_()[s.show] || {};
      if (g.gaveUp && (Number(g.n) || 0) >= Math.max(1, Number(CFG.EP_GUARD_MAX) || 3)) continue;
      var due = Number(props_().getProperty(s.due) || 0), now = new Date().getTime();
      var grace = Math.max(8, Number(CFG.EP_STALL_GRACE_MIN) || 15) * 60000;
      if (due > 0 && now < due + grace) continue;
      if (ts === null) ts = ScriptApp.getProjectTriggers();
      var has = false;
      for (var t = 0; t < ts.length; t++) if (ts[t].getHandlerFunction() === s.fn) { has = true; break; }
      /* تریگرِ زده‌شده هم در فهرست می‌مانَد (۵٫۷)، پس «هست» کافی نیست؛ ملاکِ اصلی
         «نوبت گذشته» است. ولی نوبتی که بیش از ۱۲ ساعت جلوتر است هم سالم نیست. */
      s.sched(60 * 1000);
      out.push(s.show + (has ? ' (تریگر بود ولی نزد)' : ' (بی تریگر)'));
      try {
        props_().setProperty(PK.EP_KICK_LAST, JSON.stringify({ at: nowStr_(), show: s.show,
                             late: due ? Math.round((now - due) / 60000) : -1 }));
      } catch (eK) {}
    } catch (e) {}
  }
  return out;
}

/**
 * خطِ روزانهٔ نگهبان (۸.۵۴) — فقط Properties. «کشته شد و ادامه یافت» ایراد نیست
 * (`ok` می‌مانَد)، ولی گفته می‌شود: سه بار در یک هفته یعنی مرحله‌ای که جا نمی‌شود.
 * «دست کشید» ایراد است، چون آن قسمت دوباره به نگهبانِ کُندِ قدیمی سپرده شد.
 */
function epGuardStatus_() {
  var out = { ok: true, line: '', kills: [], fails: [], gaveUp: [], kills30: 0, kick: null };
  try {
    var m = epGuardMap_(), now = new Date().getTime();
    var nm = { variety: CFG.SHOW_NAME, special: CFG.SPECIAL_SHOW_NAME };
    var near = function (at) { var t = at ? parseWhen_(String(at)) : NaN; return !isNaN(t) && now - t < 48 * 3600000; };
    for (var k in m) {
      if (!Object.prototype.hasOwnProperty.call(m, k)) continue;
      var g = m[k] || {}, wr = /:write$/.test(k), who = wr ? 'نوشتنِ «' + (nm[k.replace(/:write$/, '')] || k) + '»' : (nm[k] || k);
      if (g.kill && near(g.kill.at)) {
        out.kills.push(who + (wr ? '' : ' ' + g.kill.ep) + ' در مرحلهٔ «' + (g.kill.phase || '—') + '» (' + g.kill.at + ')');
      }
      if (g.fail && near(g.fail.at)) out.fails.push(who + ' (' + g.fail.at + '): ' + g.fail.msg);
      if (g.gaveUp && (Number(g.n) || 0) >= Math.max(1, Number(CFG.EP_GUARD_MAX) || 3) && (!wr || near(g.gaveUp))) {
        out.ok = false;
        out.gaveUp.push(wr ? who + ' ' + g.n + ' بار پیاپی ناتمام ماند'
                           : who + ' ' + g.ep + ' — مرحلهٔ «' + (g.phase || '—') + '» ' + g.n + ' بار پیاپی کشته شد');
      }
    }
    /* ۲۳.۶: هر بار جبران شد، ولی چند بار؟ کشته‌شدنی که خودش جبران می‌شود اگر شمرده نشود، پنهان می‌شود. */
    var kl = epKills_().filter(function (x) { var t = parseWhen_(String((x || {}).at || '')); return !isNaN(t) && now - t < 30 * 86400000; });
    out.kills30 = kl.length;
    try { out.kick = JSON.parse(props_().getProperty(PK.EP_KICK_LAST) || 'null'); } catch (eK) {}
    try {
      var tf = JSON.parse(props_().getProperty(PK.EP_TRIG_FAIL) || 'null');
      var tft = tf && tf.at ? parseWhen_(String(tf.at)) : NaN;
      if (!isNaN(tft) && now - tft < 48 * 3600000) { out.trigFail = tf; out.ok = false; }
    } catch (eTf) {}
    var L = [];
    if (out.trigFail) {
      L.push('❌ ساختنِ تریگرِ ادامه شکست خورد (' + out.trigFail.fn + '، ' + out.trigFail.at +
             (Number(out.trigFail.n) >= 0 ? '، ' + out.trigFail.n + ' تریگر در پروژه' : '') + '): ' +
             out.trigFail.msg + ' — زنجیرهٔ قسمت تا درِ ساعتی پاره ماند.');
    }
    if (out.gaveUp.length) L.push('❌ نگهبانِ ادامه دست کشید: ' + out.gaveUp.join(' · ') + ' — علتِ کشته‌شدن را پیدا کن.');
    if (out.kills30 >= Math.max(2, Number(CFG.EP_KILLS_MANY) || 4)) {
      var byP = {}, topP = '';
      kl.forEach(function (x) { var p = String(x.phase || '—'); byP[p] = (byP[p] || 0) + 1; if (!topP || byP[p] > byP[topP]) topP = p; });
      out.ok = false;
      L.push('❌ نوشتنِ قسمت در ۳۰ روزِ گذشته ' + out.kills30 + ' بار سرِ سقفِ شش دقیقه کشته شد — هر بار خودش دوباره رفت، ولی این‌قدر زیاد یعنی آن مرحله جا نمی‌شود (بیشتر در «' + topP + '»).');
    }
    if (out.kills.length) L.push('اجرای کشته‌شدهٔ قسمت که نگهبان ادامه‌اش داد: ' + out.kills.join(' · ') + '.' +
                                 (out.kills30 && out.ok ? ' (نوشتن: ' + out.kills30 + ' بار در ۳۰ روز)' : ''));
    if (out.fails.length) L.push('اجرایی که با خطا ایستاد و نگهبان دوباره راهش انداخت: ' + out.fails.join(' · ') + '.');
    var kt2 = out.kick && out.kick.at ? parseWhen_(String(out.kick.at)) : NaN;
    if (!isNaN(kt2) && now - kt2 < 48 * 3600000) {
      L.push('درِ ساعتی یک قسمتِ گیرکرده را راه انداخت (' + (nm[out.kick.show] || out.kick.show) + '، ' +
             out.kick.at + (Number(out.kick.late) > 0 ? '، ' + out.kick.late + ' دقیقه پس از نوبت' : '') + ').');
    }
    out.line = L.length ? L.join(' ') : 'نگهبانِ نوشتن و ادامهٔ قسمت‌ها: در ۴۸ ساعتِ اخیر هیچ اجرایی کشته نشد.';
  } catch (e) { out.line = 'نگهبانِ نوشتن و ادامهٔ قسمت‌ها: وضعیت خوانده نشد.'; }
  return out;
}

function scheduleContinue_(ms) {
  epGuardDisarm_('variety');
  // ترتیب مهم است. اگر اول پاک کنیم و بعد بنویسیم، در آن شکافِ کوتاه
  // «نوبتِ ادامه» وجود ندارد؛ وارسیِ سلامت — که قفل نمی‌گیرد — می‌تواند
  // درست همان‌جا بیفتد، قسمتی را که تازه برای شش ساعت بعد پارک شده «رها‌شده»
  // ببیند و بی‌جهت از نو راهش بیندازد. پس اول نوبتِ تازه نوشته می‌شود.
  var due = new Date().getTime() + ms;
  try { props_().setProperty(PK.CONT_DUE, String(due)); } catch (e) {}
  try {
    clearAudioTriggers_();
    trigAfterRoomy_('produceEpisodeContinue', ms);
  } catch (eT) {
    // ساختنِ تریگر شکست خورد (سقفِ بیست‌تاییِ Apps Script؟) و حالا قسمت
    // بی‌راننده مانده. «نوبت» را به گذشته می‌بریم تا نگهبانِ دورِ بعد حتماً
    // دوباره تلاش کند — وگرنه یک خطای گذرا قسمت را برای همیشه می‌کشت.
    try { props_().setProperty(PK.CONT_DUE, String(new Date().getTime() - 60 * 60 * 1000)); } catch (e2) {}
    epTrigFailNote_('produceEpisodeContinue', eT);
    throw eT;
  }
}

/** مرحلهٔ ۲: صداگذاری ادامه‌پذیر. هر اجرا تا سقف امن پیش می‌رود و بقیه را می‌سپارد به اجرای بعد. */
/**
 * تصمیم‌های «یک‌بار-برای-همیشه»ی این قسمت را در پروندهٔ خودش بنویس.
 *
 * ══ ادعایی که نوشته شده بود و کد عکسش را می‌کرد (۷٫۷۳) ══
 * `ensureCast_` می‌گوید «نقش‌گزینی یک بار انجام می‌شود و در پروندهٔ قسمت
 * می‌مانَد؛ اجراهای بعدیِ صداگذاری همان را می‌خوانند. وگرنه گویندهٔ وسطِ
 * فایل عوض می‌شود.» `personaEnsure_` همین را دربارهٔ شیوهٔ خواندن می‌گوید.
 * **هیچ‌کدام نوشته نمی‌شد.** `writeEpisodeJson_` آخرین بار در فازهای
 * `speak`/`speak2` صدا زده می‌شود و این دو تصمیم در فازِ `audio` — بعدش —
 * ساخته می‌شوند. پس هر از سرگیری `_episode.json` را بی آن‌ها می‌خواند،
 * `buildChunks_` از نو نقش می‌گزید و از نو شیت را می‌خواند. خطایی بلند
 * نمی‌شد؛ فقط شنیدنی بود — همان شکلِ `musicWrap_`.
 *
 * و `castSpansRecord_` در مستندِ خودش می‌گوید «یوتیوب فردا فقط
 * `_episode.json` را دارد»، پس سهمِ گویندگان همان‌جا ثبت می‌شود. ثبت
 * نمی‌شد: `ytEpisodeMeta_` هر شب `castSpans: []` تحویل می‌گرفت، و
 * `castTimeline_` در ایمیلِ قسمت هم همان. تحلیلی که نوشته شد و به تصمیم
 * وصل نبود — چندمین بار در این پرونده.
 *
 * `null` هم یک تصمیم است و باید بمانَد («امروز صدای مهمانی نبود»).
 * `undefined` را JSON دور می‌ریزد و `personaEnsure_` دقیقاً همان را
 * «تصمیم گرفته نشده» می‌خوانَد، پس دور ریختنش یعنی از نو خواندنِ شیت.
 *
 * یک بار در هر قسمت نوشته می‌شود، نه در هر اجرا: `__decAt` خودش هم ذخیره
 * می‌شود، پس اجرای بعد می‌بیند که نوشته شده. بی این، هر از سرگیری یک
 * نوشتنِ درایوی روی پروندهٔ قسمت بود برای داده‌ای که عوض نشده.
 */
function epDecisionsSave_(folder, meta, ep, writer) {
  if (!folder || !meta || !ep || typeof writer !== 'function') return false;
  if (ep.__decAt) return false;                       // قبلاً نوشته شده
  var has = !!ep.__cast || (typeof ep.__persona !== 'undefined');
  if (!has) return false;                             // چیزی برای نوشتن نیست
  try {
    ep.__decAt = nowStr_();
    meta.ep = ep;
    writer(folder, meta);
    return true;
  } catch (e) {
    // نوشته نشد ⇒ نشانه هم نباید بمانَد، وگرنه اجرای بعد فکر می‌کند نوشته
    // شده و هرگز دوباره تلاش نمی‌کند.
    try { delete ep.__decAt; } catch (e2) { ep.__decAt = ''; }
    try { logLine_('تصمیم‌های قسمت در پرونده ذخیره نشد: ' + e.message); } catch (e3) {}
    return false;
  }
}

/* ══ چرا این تابع در بخشِ ۳ است و نه کنارِ `castSpansRecord_` در بخشِ ۲۰ ══
   بخش‌ها نباید به جلو وابسته باشند. `writeEpisodeJson_` همین‌جاست و
   `writeSpecialJson_` در بخشِ ۱۴ — یعنی هر دو فراخوان (۳ و ۱۴) به عقب
   نگاه می‌کنند. اگر این تابع در بخشِ ۲۰ می‌مانْد، بخشِ ۳ به جلو وابسته
   می‌شد و هر بارکنندهٔ ناقص در `tests/` با ReferenceError می‌شکست — همان
   چیزی که CLAUDE.md دربارهٔ ۲۱ → ۲۲ نوشته. */

/**
 * نوشتن (یا بازنویسیِ) پروندهٔ وضعیتِ قسمت در پوشهٔ خودش.
 * بازنویسی لازم شد چون مرحلهٔ غنی‌سازی متنِ ادغام‌شده را برمی‌گرداند و اگر
 * ذخیره نشود، اجرای بعدی همان متنِ خام را صداگذاری می‌کند و همهٔ زحمتِ
 * جست‌وجو بی‌صدا دور می‌رود.
 */
function writeEpisodeJson_(folder, meta) {
  var body = JSON.stringify(meta);
  var it = folder.getFilesByName('_episode.json');
  if (it.hasNext()) { var f = it.next(); f.setContent(body); return f; }
  return folder.createFile(Utilities.newBlob(body, 'application/json', '_episode.json'));
}

function renderAudioStep_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    // برخوردِ قفل با همگام‌سازی یا وارسیِ سلامت. تا دیروز این‌جا بی‌صدا
    // برمی‌گشتیم و زنجیرهٔ «ادامه» پاره می‌شد: قسمت تا اجرای فردا معلق می‌ماند.
    // با پنجرهٔ سه‌ساعتهٔ غنی‌سازی، شمارِ این برخوردها چند برابر شده است.
    try { scheduleContinue_(2 * 60 * 1000); } catch (eL) {}
    return { ok: false, reason: 'locked', pending: true };
  }
  var deadline = new Date().getTime() + CFG.MAX_RUNTIME_MS;
  try {
    var raw = props_().getProperty(PK.PENDING);
    if (!raw) return;
    var st = JSON.parse(raw);

    var folder = DriveApp.getFolderById(st.folderId);
    var it = folder.getFilesByName('_episode.json');
    if (!it.hasNext()) {
      // ردیفِ شیت نباید تا ابد بگوید «در حال ساخت صدا» درحالی‌که هیچ‌کس دیگر
      // سراغش نمی‌رود.
      try {
        var podX = ensureTab_(getHub_(), CFG.TAB_PODCASTS, PODCAST_HEADERS);
        if (st.podRow) podX.getRange(st.podRow, 11).setValue('ناموفق — فایل وضعیت گم شد');
      } catch (eR) {}
      props_().deleteProperty(PK.PENDING);
      throw new Error('فایل وضعیت قسمت پیدا نشد.');
    }
    var meta = JSON.parse(it.next().getBlob().getDataAsString());
    var ep = meta.ep, items = meta.items, cat = meta.cat, epNum = meta.epNum;
    /* نگهبانِ ادامه، پیش از هر کار (۸.۵۴) — توضیح کنارِ `epGuardBegin_`. */
    var gdV = epGuardBegin_('variety', epNum, st.phase || '', scheduleContinue_);
    runStage_('مرحلهٔ ' + (st.phase || '—'));
    if (gdV.killed) {
      logLine_('قسمت ' + epNum + ': اجرای پیشینِ مرحلهٔ «' + (st.phase || '—') +
               '» کشته شد و نگهبان ادامه‌اش داد' +
               (gdV.armed ? '' : ' — ' + gdV.n + ' بارِ پیاپی در همین مرحله؛ نگهبان دیگر مسلح نمی‌شود') + '.');
    }

    var pad = ('0000' + epNum).slice(-4);
    // نام فایل با نامِ برنامه شروع می‌شود تا در درایو و در تلگرام هرگز با
    // فایل‌های درس‌نامه اشتباه گرفته نشود.
    var baseName = CFG.SHOW_NAME + ' — قسمت ' + pad + ' — ' + String(ep.title || '').slice(0, 60);

    /* ── پیش از صدا: افکتِ همین قسمت ──
     * متن آماده است و صداگذاری هنوز شروع نشده. تا ۵٫۷۴ افکت شبِ قبل و
     * بی‌خبر از این متن گشته می‌شد، پس صدا همیشه برای قسمتِ *بعدی* می‌رسید.
     * حالا همین‌جا از مدل پرسیده می‌شود این متن چه صدایی می‌خواهد، و اگر
     * بانک نداشت، همان لحظه گشته و آورده می‌شود.
     *
     * در اجرای خودش انجام می‌شود (بعدش scheduleContinue) تا به مهلتِ
     * شش‌دقیقه‌ایِ صداگذاری اضافه نشود، و پرچمِ sfxDone می‌گذارد تا با هر
     * از سرگیری دوباره تکرار نشود. هر شکستی بی‌صداست: نبودِ افکت هرگز
     * نباید جلوی ساختِ قسمت را بگیرد. */
    /* ── مرحلهٔ ناشناخته: همیشه رو به جلو، هرگز در جا ──
     * زنجیرهٔ مرحله‌ها با هر نسخه یکی دو تا بلندتر می‌شود (speak2 در ۶٫۲۰،
     * explain در ۶٫۲۱). اگر کد **عقب** برود — و بازگشتِ خودکار و دکمهٔ
     * بازگشت هر دو واقعی‌اند — قسمتی که وسطِ راه با نامِ مرحلهٔ تازه ذخیره
     * شده، از هیچ شرطی رد نمی‌شود، تابع بی‌مقدار برمی‌گردد، و
     * resumeStalled_ فقط دوباره زمان‌بندی‌اش می‌کند: حلقه‌ای بی‌پایان و
     * بی‌خطا، که تنها نشانه‌اش نرسیدنِ پادکست است.
     * نامِ ناشناخته یعنی «از این مرحله چیزی نمی‌دانم»، و امن‌ترین کارِ ممکن
     * رفتن به صداگذاری است — متن همان‌جاست و بدترین حالت، قسمتی است که یک
     * پالایشِ اختیاری را ندیده. */
    if (st.phase && SPEAK_PHASES_.indexOf(st.phase) === -1) {
      logLine_('قسمت ' + epNum + ': مرحلهٔ ناشناختهٔ «' + st.phase +
               '» (احتمالاً از نسخهٔ جلوتر)؛ مستقیم به صداگذاری می‌رود.');
      st.phase = 'audio';
      props_().setProperty(PK.PENDING, JSON.stringify(st));
    }

    if (st.phase === 'speak' && !st.sfxDone) {
      st.sfxDone = 1;
      props_().setProperty(PK.PENDING, JSON.stringify(st));
      /* سیاهه **همیشه** نوشته می‌شود، حتی وقتی جواب «هیچ» است.
         تا ۵٫۸۳ شرطش `pf.asked || pf.got` بود، پس وقتی مدل می‌گفت این
         قسمت صدایی نمی‌خواهد — که جوابِ درستی است و اغلبِ قسمت‌ها همین‌اند
         — هیچ خطی نوشته نمی‌شد. نتیجه‌اش این بود که صاحبِ برنامه بعد از
         چند روز می‌پرسید «تا الان که افکتی نشنیدم» و هیچ‌جا نمی‌شد فهمید
         کدام است: مدل گفته لازم نیست، یا زنجیره اصلاً اجرا نشده. آن دو تا
         زمین تا آسمان فرق دارند و از بیرون یک‌شکل بودند. */
      try {
        var pf = sfxPrefetch_(ep, 'variety', epNum);
        logLine_('افکتِ پیش از صدا: ' + ((pf && pf.asked) || 0) + ' خواسته، ' +
                 ((pf && pf.need) || 0) + ' نبود، ' + ((pf && pf.got) || 0) +
                 ' آورده شد.' +
                 (pf && pf.notes && pf.notes.length ? ' — ' + pf.notes.join(' · ') : ''));
      } catch (ePf) { logLine_('پیش‌آوردنِ افکت انجام نشد: ' + ePf.message); }
      scheduleContinue_(5 * 1000);
      return { ok: true, episode: epNum, pending: true, sfxPrefetch: true };
    }

    // ── مرحلهٔ «انتظارِ غنی‌سازی» ──
    if (st.phase === 'enrich') {
      var g = enrichGate_(st, ENRICH_SHOW_VARIETY, ep, epNum);
      if (!g.done) {
        scheduleContinue_(g.waitMs);
        return { ok: true, episode: epNum, pending: true, waitingEnrich: true };
      }
      // متنِ ادغام‌شده باید ذخیره شود، وگرنه اجرای بعدی همان متنِ خام را می‌خواند
      meta.ep = ep;
      try { writeEpisodeJson_(folder, meta); }
      catch (eW) { logLine_('ذخیرهٔ متنِ غنی‌شده ناموفق: ' + eW.message); }
      st.phase = 'speak';
      props_().setProperty(PK.PENDING, JSON.stringify(st));
      scheduleContinue_(45 * 1000);
      return { ok: true, episode: epNum, pending: true, enriched: !!g.applied };
    }

    // ── مرحلهٔ «متنِ صوتی»: اعراب‌گذاریِ کامل پیش از صدا ──
    // بینِ غنی‌سازی و صداگذاری می‌نشیند؛ داستانش بالای speakStep_ آمده.
    if (st.phase === 'speak') {
      var segsSpk = episodeSegments_(ep, cat);
      var rs = speakStep_(ep, segsSpk, deadline, function () {
        meta.ep = ep; writeEpisodeJson_(folder, meta);
      });
      if (!rs.done) {
        scheduleContinue_(45 * 1000);
        logLine_('قسمت ' + epNum + ': اعراب‌گذاریِ متنِ صوتی ادامه دارد (' +
                 speakStats_(ep, segsSpk) + ').');
        return { ok: true, episode: epNum, pending: true, speaking: true };
      }
      // یک دورِ جبرانی برای بخش‌هایی که بارِ اول نشدند — نه بیشتر
      st.speakRounds = (Number(st.speakRounds) || 0) + 1;
      if (rs.failed && st.speakRounds < 2) {
        props_().setProperty(PK.PENDING, JSON.stringify(st));
        scheduleContinue_(60 * 1000);
        return { ok: true, episode: epNum, pending: true, speaking: true };
      }
      writeSpeakFile_(folder, baseName, ep, segsSpk);
      meta.ep = ep;
      try { writeEpisodeJson_(folder, meta); } catch (eWs) {}
      // نوشتن تمام شد؛ حالا فاصله، بعد بازبینی. فاصله تزئینی نیست: نوشتن و
      // قضاوت باید دو فراخوانِ جدا باشند، وگرنه مدل جوابِ خودش را تأیید
      // می‌کند — و دقیقاً همین شکل بود که سه نسخه پیاپی «درست شد» گفت.
      /* `speak2` حالا دو کار دارد: بازبینی، و حالت‌ها (۸.۴۰). یکی که روشن باشد،
         مرحله لازم است — وگرنه خاموش‌کردنِ بازبینی حالت‌ها را هم بی‌صدا می‌کُشت. */
      st.phase = (CFG.SPEAK_REVIEW === false && !speakMoodsOn_()) ? 'audio' : 'speak2';
      props_().setProperty(PK.PENDING, JSON.stringify(st));
      scheduleContinue_((st.phase === 'speak2' && CFG.SPEAK_REVIEW !== false)
                        ? Math.max(60, (Number(CFG.SPEAK_REVIEW_MIN) || 3) * 60) * 1000
                        : 45 * 1000);
      logLine_('قسمت ' + epNum + ': متنِ صوتی آماده شد — ' + speakStats_(ep, segsSpk) + '.');
      return { ok: true, episode: epNum, pending: true, spoke: true };
    }

    // ── مرحلهٔ «بازبینیِ متنِ صوتی» ──
    if (st.phase === 'speak2') {
      var segsRev = episodeSegments_(ep, cat);
      var persistRv = function () { meta.ep = ep; writeEpisodeJson_(folder, meta); };
      /* بازبینی یک بار؛ اگر حالت‌ها اجرای بعدی خواستند، بازبینی دوباره ثبت نمی‌شود
         (`speakRevLog_` هر بار یک ردیف می‌نوشت و «۰ بخش وارسی» دروغ بود). */
      var rv = { done: true, seen: 0, fixed: 0, learned: 0 };
      if (!st.revDone) {
        rv = speakReview_(ep, segsRev, deadline, persistRv, CFG.SHOW_NAME + ' ' + epNum);
        if (!rv.done) {
          scheduleContinue_(45 * 1000);
          logLine_('قسمت ' + epNum + ': بازبینیِ متنِ صوتی ادامه دارد.');
          return { ok: true, episode: epNum, pending: true, reviewing: true };
        }
        st.revDone = true;
        props_().setProperty(PK.PENDING, JSON.stringify(st));
      }
      /* ══ حالت‌ها، روی متنِ نهایی (۸.۴۰) ══ یک بار ساخته و در پرونده نوشته
         می‌شود؛ صداسازی فقط همان را می‌خوانَد. */
      var md = speakMoodsStep_(ep, segsRev, deadline, persistRv, ENRICH_SHOW_VARIETY, epNum);
      if (!md.done) {
        scheduleContinue_(md.retry ? 120 * 1000 : 45 * 1000);
        logLine_('قسمت ' + epNum + ': حالت‌های لحن ادامه دارد' +
                 (md.retry ? ' (مدل جواب نداد؛ دوباره می‌پرسد)' : '') + '.');
        return { ok: true, episode: epNum, pending: true, moods: true };
      }
      if (md.plan) {
        logLine_('قسمت ' + epNum + ': حالت‌ها — ' + md.plan.got + ' حالت در ' +
                 md.plan.asked + ' پرسش' + (md.plan.by ? '، با شیوهٔ ' + md.plan.by : '') +
                 ((md.plan.why || []).length ? ' (' + md.plan.why.slice(0, 2).join(' · ') + ')' : '') + '.');
      }
      writeSpeakFile_(folder, baseName, ep, segsRev);
      meta.ep = ep;
      try { writeEpisodeJson_(folder, meta); } catch (eWr) {}
      st.phase = 'audio';
      props_().setProperty(PK.PENDING, JSON.stringify(st));
      scheduleContinue_(45 * 1000);
      logLine_('قسمت ' + epNum + ': بازبینیِ متنِ صوتی تمام شد — ' + rv.seen +
               ' بخش وارسی، ' + rv.fixed + ' اصلاح' +
               (rv.learned ? '، ' + rv.learned + ' واژه به تبِ تلفظ' : '') + '.');
      return { ok: true, episode: epNum, pending: true, reviewed: true };
    }

    // ── دروازهٔ «نه پیش از ساعتِ مقرر» ──
    // غنی‌سازی می‌تواند زود تمام شود؛ ولی ساعتِ رسیدنِ پادکست عادتِ شماست و
    // نباید عوض شود. پس صدا پیش از ساعتِ مقرر شروع نمی‌شود.
    if (st.notBeforeHour) {
      var nowH = nowHour_();
      if (isFinite(nowH) && nowH < Number(st.notBeforeHour)) {
        var mins = Number(st.notBeforeHour) * 60 - nowMinuteOfDay_();
        scheduleContinue_(Math.max(60000, mins * 60000));
        logLine_('قسمت ' + epNum + ' آماده است؛ صداگذاری در ساعتِ ' +
                 st.notBeforeHour + ' شروع می‌شود.');
        return { ok: true, episode: epNum, pending: true, waitingClock: true };
      }
    }

    // مرحله‌ها: audio → merge → deliver. شرط باید «فقط audio» باشد؛
    // اگر «هرچه غیر از deliver» بگذاریم، مرحلهٔ merge دوباره وارد بلوک صدا می‌شود
    // و بی‌پایان خودش را زمان‌بندی می‌کند.
    if (!st.phase || st.phase === 'audio') {
      // جدول «تلفظ» اعمال می‌شود و هر تکه لحنِ بخشِ خودش را با خود می‌برد.
      // ساختِ تکه‌ها پیش از پاک‌سازی آمد تا رانشِ شمارِ تکه‌ها — که ممکن است
      // خودش پاک‌سازی را لازم کند — پیش از آن سنجیده شود.
      var chunks = buildChunks_(ep, cat, epNum);
      chunkDriftReset_(st, chunks, 'قسمت ' + epNum);
      // نقش‌گزینی و شیوهٔ خواندن همین‌جا تصمیم گرفته شدند؛ تا در پرونده
      // نوشته نشوند، از سرگیریِ بعدی از نو تصمیم می‌گیرد (۷٫۷۳).
      epDecisionsSave_(folder, meta, ep, writeEpisodeJson_);

      // شروعِ از صفر با پوشه‌ای که فایل صوتی دارد یعنی اجرای قبلی وسط کار کشته شده
      // و بخش‌هایش بی‌صاحب مانده‌اند؛ پاکشان کن تا نام‌ها تکراری نشوند.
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
          if (removed) logLine_('پاک‌سازی ' + removed + ' فایل صوتیِ بی‌صاحب از اجرای قطع‌شدهٔ قبلی.');
        } catch (eClean) {}
      }

      /* زمانِ واقعیِ هر تکه از اجرای پیشین ادامه پیدا می‌کند — وگرنه هر
         اجرا از صفر می‌شمرد و قسمتی که در سه اجرا ساخته شده، سه بار ثانیهٔ
         صفر می‌گرفت. `st` همان جایی است که بقیهٔ پیشرفت هم ذخیره می‌شود. */
      if (!Array.isArray(st.times)) st.times = [];
      var carry = null;
      try { carry = synthCarry_(st, chunks); } catch (eCa) { carry = null; }
      var baseFiles = carry ? st.files.slice(0, -1) : st.files.slice();
      var saveProgress = function (files, nextChunk, nextPart) {
        st.files = baseFiles.concat(files);
        st.chunkIdx = nextChunk;
        st.partNo = nextPart;
        props_().setProperty(PK.PENDING, JSON.stringify(st));
      };
      var res = synthesizeStep_(chunks, baseName, folder, st.chunkIdx, st.partNo,
                                deadline, saveProgress, Number(st.secs) || 0, carry);
      st.files = baseFiles.concat(res.files);
      st.chunkIdx = res.chunkIdx;
      st.partNo = res.partNo;
      st.times = st.times.concat(res.times || []);
      st.secs = res.secs;

      if (!res.done) {
        props_().setProperty(PK.PENDING, JSON.stringify(st));
        scheduleContinue_(60 * 1000);
        logLine_('قسمت ' + epNum + ': ' + st.chunkIdx + ' از ' + chunks.length +
                 ' تکهٔ صوتی آماده شد؛ ادامه در اجرای بعد.');
        return { ok: true, episode: epNum, title: ep.title, duration: 'در حال ساخت', pending: true };
      }

      // صدا تمام شد. مرحلهٔ بعد (ادغام) روی ده‌ها مگابایت کار می‌کند و مرحلهٔ
      // بعدترش (ایمیل و تلگرام) هم وقت می‌برد؛ هر کدام اجرای خودش را می‌گیرد.
      try { epTimesSave_(folder, st.times, st.secs); } catch (eT) {}
      st.phase = (CFG.MERGE_AUDIO && st.files.length > 1) ? 'merge' : 'deliver';
      props_().setProperty(PK.PENDING, JSON.stringify(st));
      scheduleContinue_(45 * 1000);
      logLine_('قسمت ' + epNum + ': صدا کامل شد (' + st.files.length + ' بخش)؛ ' +
               (st.phase === 'merge' ? 'ادغام' : 'ارسال') + ' در اجرای بعد.');
      return { ok: true, episode: epNum, title: ep.title,
               duration: st.phase === 'merge' ? 'در حال ادغام' : 'در حال ارسال', pending: true };
    }

    if (st.phase === 'merge') {
      // ادغام یک عملیاتِ نابخش‌پذیر است: اگر وسطش مهلت تمام شود اجرا کشته
      // می‌شود و هیچ پیشرفتی ذخیره نمی‌شود. پس اگر وقتِ کافی نمانده، به اجرای
      // تازه‌ای موکول می‌شود که مهلتِ کاملش را دارد.
      // موکول‌کردن باید کرانه داشته باشد. بی این شمارنده، اجرایی که همیشه با
      // وقتِ کم شروع می‌شود (یا سقفِ زمانِ پایین) تا ابد ادغام را عقب می‌انداخت
      // و قسمت هرگز ارسال نمی‌شد — ادغام یک آسایشِ اضافه است، نه شرطِ انتشار.
      // شمارنده باید *پیش از* تلاش بالا برود، نه بعدش. کشته‌شدنِ اجرا در میانهٔ
      // ادغام هیچ استثنایی نمی‌دهد که بشود گرفت؛ با شمارشِ «موکول‌کردن» به‌جای
      // «تلاش»، یک ادغامِ سنگین می‌توانست تا ابد اجرا را بکشد و قسمت هرگز
      // فرستاده نشود. انتشار هرگز گروگانِ ادغام نمی‌ماند.
      var mg = mergeStep_(st, baseName, folder, deadline, PK.PENDING, scheduleContinue_, 'قسمت');
      if (!mg.done) {
        return { ok: true, episode: epNum, pending: true,
                 mergeLater: !mg.skipped, mergeSkipped: !!mg.skipped };
      }
      st.phase = 'deliver';
      props_().setProperty(PK.PENDING, JSON.stringify(st));
      scheduleContinue_(30 * 1000);
      return { ok: true, episode: epNum, title: ep.title, duration: 'در حال ارسال', pending: true };
    }

    // ---- پایان: جمع‌بندی، ثبت در شیت و ایمیل ----
    var hub = getHub_();
    var mgList = mergedList_(st.merged);
    // گروهِ تک‌عضوی همان بخشِ اصلی است، نه رونوشتش. اگر این‌جا حواسمان نباشد،
    // آن بخش دو بار در فهرست می‌نشیند: یک بار به‌عنوان «بخش ۱» و یک بار
    // به‌عنوان «کل قسمت در یک فایل» — هم در شیت، هم در سند، هم در ایمیل.
    var wholeIds = {};
    for (var wi = 0; wi < mgList.length; wi++) {
      if (mgList[wi] && mgList[wi].id) wholeIds[mgList[wi].id] = 1;
    }
    var totalBytes = 0, audioLinks = [];
    for (var f = 0; f < st.files.length; f++) {
      totalBytes += st.files[f].bytes;          // مدت از روی بخش‌ها، همیشه کامل
      if (st.files[f].id && wholeIds[st.files[f].id]) continue;
      audioLinks.push({ name: st.files[f].name, url: st.files[f].url });
    }
    var dur = mmss_(secondsOf_(totalBytes));
    /* مدت به‌ثانیه روی خودِ قسمت می‌نشیند: بازهٔ زمانیِ گویندگان بی آن حساب
       نمی‌شود، و این تنها جایی است که مدت واقعاً معلوم است. */
    try { ep.__durationSec = Math.round(secondsOf_(totalBytes)); } catch (eDs) {}
    /* اینجا — و فقط اینجا — هم بایتِ واقعیِ صدا در دست است هم متنِ گفته‌شده.
       سقفِ «یک فایل» فردا از همین اندازه‌گیری می‌آید (۶٫۲۹). */
    /* ثبت‌ها یک بار (۸.۵۴) — تحویل ممکن است در دو اجرا تمام شود (پیش از تلگرام). */
    if (!st.recDone) {
      try { speechCalibRecord_(ep, totalBytes, CFG.SHOW_NAME + ' ' + epNum); } catch (eCal) {}
      try { speakSkipRecord_(ep, CFG.SHOW_NAME + ' ' + epNum, hub, epNum); } catch (eSk) {}
      /* حالت‌ها: کجا نشست و چطور، از `times`ِ خودِ صداسازی (۸.۴۰). */
      try { speakMoodRecord_(ep, st.times, CFG.SHOW_NAME + ' ' + epNum); } catch (eMo) {}
      /* و همان، خوانا، در پوشهٔ قسمت — کنارِ «متن صوتی»، نه درونش (۸.۴۱). */
      try { speakMoodFileSave_(folder, baseName, ep, st.times, CFG.SHOW_NAME + ' ' + epNum); } catch (eMf) {}
      st.recDone = 1;
      props_().setProperty(PK.PENDING, JSON.stringify(st));
    }

    // فایل یکجا، اگر ساخته شد، اولِ فهرست می‌آید
    for (var mi = mgList.length - 1; mi >= 0; mi--) {
      audioLinks.unshift({ name: mgList[mi].name, url: mgList[mi].url, whole: true });
    }

    // آیتم‌های ارجاعی هم در جدول منابع می‌آیند، با نشانِ «ارجاع به قسمت گذشته»
    var refItems = (meta.refs || []).map(function (r) { r.isRef = true; return r; });
    var allItems = items.concat(refItems);

    var docBlob = Utilities.newBlob(episodeHtml_(epNum, ep, allItems, cat, audioLinks),
                                    'text/html', baseName + '.html');
    // مرحلهٔ ارسال ممکن است دوباره اجرا شود (اگر ایمیل یا تلگرام خطا بدهد،
    // ده دقیقه بعد همین بلوک از نو اجرا می‌شود). پس هر گام یک بار انجام
    // می‌شود و نتیجه‌اش در وضعیتِ قسمت می‌ماند — وگرنه کاربر دو ایمیل و دو
    // پست تلگرام و دو فایل HTML می‌گرفت.
    var docFile = null;
    if (st.docId) { try { docFile = DriveApp.getFileById(st.docId); } catch (eDf) { docFile = null; } }
    if (!docFile) {
      docFile = folder.createFile(docBlob);
      st.docId = docFile.getId();
      props_().setProperty(PK.PENDING, JSON.stringify(st));
    }

    // چند فایلِ «کلِ قسمت» تحویل داده شد.
    //
    // ستونِ لینک‌ها برای این کار به درد نمی‌خورد: هم فایلِ یکجا در آن است هم
    // بخش‌های خام. یک قسمتِ تک‌فایلی که از پنج بخش ساخته شده، شش لینک دارد.
    // سنجه‌ای که روی شمارِ لینک‌ها بنشیند، هر روز بی‌خود شلیک می‌کند.
    try {
      props_().setProperty(PK.EP_LAST, JSON.stringify({
        episode: epNum, duration: dur + ' دقیقه',
        files: mgList.length || st.files.length, parts: st.files.length,
        at: nowStr_() }));
    } catch (eEL) {}
    try { if (typeof calOutcome_ === 'function') calOutcome_(ENRICH_SHOW_VARIETY, true, 'قسمتِ ' + epNum); } catch (eCo) {}   // ۲۱.۷

    var pod = ensureTab_(hub, CFG.TAB_PODCASTS, PODCAST_HEADERS);
    pod.getRange(st.podRow, 7, 1, 3).setValues([[dur + ' دقیقه',
      audioLinks.map(function (x) { return x.url; }).join('\n'), docFile.getUrl()]]);

    if (!st.mailed) {
      var mailed = sendEpisodeEmail_(epNum, ep, allItems, cat, audioLinks, docBlob, dur, folder);
      st.mailed = mailed ? 'ارسال شد ' + nowStr_() : 'ارسال ناموفق' + mailFailWhy_();
      props_().setProperty(PK.PENDING, JSON.stringify(st));
    }
    pod.getRange(st.podRow, 11).setValue(st.mailed);

    /* تلگرام با وقتِ کامل (۸.۵۴) — توضیح کنارِ همین بند در درس‌نامه (بخشِ ۱۴). */
    if (!st.tg && !st.tgSplit &&
        deadline - new Date().getTime() < Math.max(30000, Number(CFG.TG_MIN_MS) || 120000)) {
      st.tgSplit = 1;
      props_().setProperty(PK.PENDING, JSON.stringify(st));
      scheduleContinue_(20 * 1000);
      logLine_('قسمت ' + epNum + ': تلگرام به اجرای بعد رفت تا با وقتِ کامل بارگذاری شود.');
      return { ok: true, episode: epNum, title: ep.title, duration: 'در حال ارسال', pending: true, tgLater: true };
    }
    // تلگرام: اگر فایل یکجا داریم، فقط همان یکی می‌رود
    if (!st.tg) {
      // به تلگرام فایلِ یکجا می‌رود، نه تکه‌های کوتاه؛ و اگر قسمت بلندتر از سقفِ
      // یک فایل بود، همان دو-سه فایلِ یکجا — نه پنج تکهٔ سه‌دقیقه‌ای.
      var tgFiles = mgList.length ? mgList : st.files;
      var tg = 'تنظیم نشده';
      try {
        tg = sendTelegramEpisode_(epNum, ep, allItems, cat, tgFiles, docBlob, dur, folder);
      } catch (eTg) { tg = 'ناموفق: ' + String(eTg.message).slice(0, 150); logLine_('تلگرام: ' + eTg.message); }
      st.tg = tg;
      props_().setProperty(PK.PENDING, JSON.stringify(st));
    }
    pod.getRange(st.podRow, 13).setValue(st.tg);

    // منابعِ بیرونی در تبِ خودشان ثبت می‌شوند — با عنوانِ کامل و لینکِ دقیق،
    // بی خلاصه‌کاری. یک بار، و فقط پس از انتشار.
    // نشانِ «ثبت شد» پیش از خودِ ثبت ذخیره می‌شود. مرحلهٔ «ارسال» سنگین‌ترین
    // مرحله است (بارگذاری، ایمیل، فایل‌های تلگرام) و بیشترین احتمالِ کشته‌شدن را
    // دارد؛ با ترتیبِ برعکس، هر اجرای دوباره همهٔ منابع را یک بار دیگر در تب
    // می‌نوشت و دفترِ ارجاعاتِ کاربر پر از ردیفِ تکراری می‌شد.
    if (!st.extLogged) {
      st.extLogged = true;
      props_().setProperty(PK.PENDING, JSON.stringify(st));
      var nExt = logExtSources_(hub, ENRICH_SHOW_VARIETY, epNum, ep.__extSources || []);
      if (nExt) props_().setProperty(PK.ENRICH_AT, nowStr_());
    }

    // حالا که قسمت واقعاً منتشر شده، دستورهای بازبینی بسته می‌شوند.
    try {
      markInstructionsApplied_(hub, meta.orders || [], epNum,
        'به‌عنوان قاعدهٔ سخت به پرامپت گزینش و نگارش تزریق و قسمت منتشر شد');
    } catch (eMk) { logLine_('بستن دستورهای گزارش ناموفق: ' + eMk.message); }

    props_().deleteProperty(PK.PENDING);
    clearAudioContinuation_();
    rebuildIndex_(hub);
    logLine_('قسمت ' + epNum + ' کامل شد (' + dur + '، ' + st.files.length + ' فایل صوتی).');
    /* یوتیوب: فقط بدهی ثبت می‌شود؛ آپلود کارِ شبانه است.
       (فراخوانِ رو به جلو ۳ ← ۲۷، پس در try/catch — بارگذارِ جزئیِ آزمون‌ها
       وگرنه با ReferenceError می‌شکند و قسمتِ تحویل‌شده را زمین می‌زند.) */
    try { ytDueAdd_(ENRICH_SHOW_VARIETY, epNum, folder.getId()); }
    catch (eYq) { logLine_('صفِ یوتیوب ثبت نشد: ' + eYq.message); }
    /* نوشتنِ وضعیت **آخرین** کار است (۹.۷۱): ۲۰ اکتبر همین اجرا وسطِ آن کشته شد و هر چه پس از آن بود —
       بدهیِ یوتیوب — فقط با پیمایشِ پشتیبان به صف رسید. بدهی پیش از کارِ سنگین، همان قاعدهٔ جزوه. */
    try { statusAfterRun_(hub, 'قسمت ' + epNum + ' کامل شد'); } catch (eS) {}
    return { ok: true, episode: epNum, title: ep.title, duration: dur, telegram: st.tg };
  } catch (err) {
    logLine_('خطای صداگذاری: ' + err.message);
    // اگر قسمتی نیمه‌کاره مانده، برای تلاش دوباره زمان‌بندی کن تا معلق نماند
    if (props_().getProperty(PK.PENDING)) {
      try {
        scheduleContinue_(10 * 60 * 1000);
        logLine_('تلاش دوباره برای صداگذاری تا ده دقیقهٔ دیگر زمان‌بندی شد.');
      } catch (e2) {}
    }
    throw err;
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/**
 * علامت‌گذاری آیتم‌های استفاده‌شده. همهٔ ردیف‌هایی که همان شناسهٔ فایل را دارند
 * علامت می‌خورند، نه فقط ردیف انتخاب‌شده — وگرنه نسخه‌های تکراریِ همان فایل
 * در قسمت‌های بعدی دوباره روایت می‌شدند.
 */
function markUsed_(hub, items, epNum) {
  var when = nowStr_();
  var byCat = Object.create(null);
  for (var i = 0; i < items.length; i++) (byCat[items[i].cat] = byCat[items[i].cat] || []).push(items[i]);

  for (var cat in byCat) {
    if (!Object.prototype.hasOwnProperty.call(byCat, cat)) continue;
    var sh = hub.getSheetByName(cat);
    if (!sh || sh.getLastRow() < 2) continue;
    var wanted = {};
    for (var w = 0; w < byCat[cat].length; w++) wanted[String(byCat[cat][w].id)] = true;

    var n = sh.getLastRow() - 1;
    var ids = sh.getRange(2, COL.ID, n, 1).getValues();
    var used = sh.getRange(2, COL.USED_EP, n, 2).getValues();
    var touched = false;
    for (var r = 0; r < n; r++) {
      if (wanted[String(ids[r][0])] && !used[r][0]) { used[r][0] = epNum; used[r][1] = when; touched = true; }
    }
    if (touched) sh.getRange(2, COL.USED_EP, n, 2).setValues(used);
  }
}

/* ══ واژه‌های رایجِ فارسی برای speakSparse_ (۹.۱۶) ══
   ساختهٔ tools/facommon.py از FrequencyWords (Hermit Dave، content/2018/fa/fa_50k.txt — بسامد در زیرنویس‌های
   OpenSubtitles؛ محتوا CC-BY-SA-4.0، https://github.com/hermitdave/FrequencyWords). بسامدِ ۱۵۰ به بالا،
   بی اعراب و نیم‌فاصله. دستی ویرایش نکن؛ دوباره بساز. */
/* FA_COMMON:BEGIN */
var FA_COMMON_ = 'که|رو|من|به|و|تو|از|اون|این|یه|می|با|در|نه|ما|هم|بود|کنم|باشه|تا|ها|چی|باید|خیلی|فکر|آره|برای|خب|فقط|کن|شما|همه|اگه|داره|دیگه|شده|دارم|کار|اینجا|نیست|چه|پس|اما|ی|نمی|چرا|خوب|کنه|کردم|چیزی|کنی|حالا|ولی|الان|توی|هر|اونا|ای|های|داری|شد|یک|اوه|منو|میشه|بهت|بچه|هست|بهم|مثل|بهش|وقتی|دوست|دست|میکنم|بده|کرد|حرف|خونه|یا|کنیم|واسه|بله|کرده|سلام|کردن|خوبه|چون|برو|را|چیه|اینکه|هیچ|اونجا|بعد|بودم|انجام|درست|همین|هستم|پیدا|دو|داشته|میکنی|وقت|است|هی|بشه|یکی|بیا|نداره|خودت|هنوز|منم|سر|میخوام|کردی|روز|میکنه|بیرون|کجا|مورد|درسته|کسی|ممنون|واقعا|کی|تمام|راه|باش|پیش|میدونی|تنها|مرد|داریم|شاید|چند|خودم|نظر|چیز|بوده|کاری|سال|کمک|بدم|بریم|روی|دوباره|میاد|زندگی|گفتم|میخوای|بگو|چطور|بگم|نگاه|اونو|هستی|گفت|گوش|اینه|صحبت|پسر|قبل|آدم|برم|دارن|اینو|شروع|کنید|هستن|دونم|خوام|همیشه|بر|خانم|قرار|ام|حال|بی|تموم|پول|کنن|شدم|داشتم|خدا|نفر|بار|میدونم|بیشتر|ببین|آقای|باشم|صبر|درباره|همون|تونم|خاطر|امروز|شدن|وجود|قربان|شب|ازش|دختر|اگر|استفاده|داشت|باشی|ممکنه|خودش|مردم|بدون|البته|چیکار|ه|سه|مگه|ساعت|باز|بزرگ|چقدر|حتی|بازی|ندارم|بودن|برات|خواهش|خوش|باهاش|خوبی|بدی|دنبال|اسم|نکن|کم|شو|نبود|پدر|بالا|متاسفم|آماده|ازت|زنگ|بذار|زنده|بابا|بخاطر|لعنتی|عزیزم|میتونم|اول|داد|جا|مامان|میتونی|زن|کجاست|نمیدونم|او|کنار|دور|بعدش|میگم|ست|داده|اونها|زود|تر|برام|خبر|بهتر|زمان|ببخشید|منه|شهر|اتفاق|بودی|میدم|باعث|اجازه|بزن|یعنی|منظورم|طرف|نشون|لطفا|دکتر|نگه|ببینم|نیستم|بهتره|نمیتونم|آروم|مهم|سعی|اصلا|لحظه|حالت|خدای|اش|دادم|بری|جواب|قراره|پشت|فرار|آب|خون|نجات|صبح|ماشین|هفته|مال|کردیم|کنین|رفته|کارو|لازم|باور|بزنم|هیچی|بین|احساس|میده|جایی|ادامه|بد|بره|اتاق|دونی|داخل|گفتی|اشتباه|شدی|نگران|خانواده|مشکل|نمیشه|میکنیم|سمت|تونی|هیچوقت|امشب|چطوری|اومده|وارد|اومد|اتفاقی|انتخاب|ازدواج|گرفته|آه|زیادی|میخواد|برنامه|خوای|جای|میگی|باهات|چطوره|نیاز|بهشون|میتونه|اینا|پلیس|نباید|گفته|دادن|دقیقه|بکنم|دنیا|اره|ماه|حق|یالا|فردا|اندازه|دار|حمله|بشم|زیاد|زمین|کدوم|یاد|پایین|شه|متوجه|مطمئن|رفت|مرگ|میرم|نقشه|عوض|اعتماد|میکنن|قول|تازه|جنگ|هستند|تماس|افتاده|ممنونم|انگار|بگی|حرکت|حس|میکردم|موقع|مادر|آن|کارت|دروغ|میگه|گم|لباس|جور|گرفتم|بیاد|رفیق|عشق|تونه|اولین|همچین|هرگز|جان|قبول|مرده|افتاد|دیدم|موضوع|ازم|براش|عنوان|خود|هستیم|بهترین|حتما|بهتون|مشکلی|مجبور|بقیه|شماره|منظورت|خواهد|منتظر|کننده|زده|عالیه|اومدم|گروه|نشده|جمع|عاشق|احمق|نیستی|اینکارو|بگیر|گذشته|روش|کاملا|پرونده|کل|مدرسه|خوشحالم|بدیم|بلند|پر|ده|اونم|رد|اسلحه|آقا|سخت|دادی|باشن|هایی|مطمئنم|نمیخوام|باشیم|عقب|نمیاد|زیر|داستان|مون|ات|میتونیم|نباش|خواد|انجامش|هستش|مدت|آخرین|درد|چشم|میره|خواستم|جدید|کنند|فراموش|دلار|رفتن|راست|رئیس|خارج|بکنی|حقیقت|سوال|همش|بشی|قبلا|توئه|نداری|کس|بسیار|نزدیک|جدی|راجع|همینطور|خودمون|خوشحال|بدن|غذا|بعضی|ش|فیلم|بخش|دفعه|خفه|خوشم|قضیه|کشته|جون|یکم|طول|صورت|بهمون|زدن|شبیه|ترک|بزار|قدرت|افراد|عالی|شرکت|داشتی|پنج|اه|توسط|دلم|اینطوری|کنترل|نمیتونی|غیر|تحت|بس|دوتا|خواب|راستش|بتونم|شانس|بگیرم|کیه|عکس|شلیک|پدرم|برادر|اومدی|مراقب|اینقدر|آخر|بخیر|زد|حساب|طور|نمیکنم|بدونم|اینجاست|بزنی|اسمش|درک|خورده|موفق|زدم|واقعی|نکنم|گفتن|راحت|جلوی|داشتن|نکردم|مبارزه|زمانی|سریع|حداقل|خوبم|قتل|دیوونه|شون|انسان|بازم|میریم|دیدی|پسرم|گرفتن|جدا|اینجوری|کتاب|توجه|صدا|لعنت|چهار|محافظت|بودیم|کافی|نامه|فوق|میگن|تون|تصمیم|اطلاعات|ملاقات|بسته|دوستت|شماها|رابطه|باشید|باهم|کوچولو|پیداش|بنظر|دارین|بزنه|آنها|میری|گرفت|وایسا|گیر|میدی|وای|برید|تغییر|مونده|امیدوارم|میشم|تلفن|زندان|یادت|همینه|میخواستم|رفتار|تیم|پدرت|معذرت|شنیدم|احتیاج|دارید|دختره|میام|بالاخره|علاقه|ترین|شکست|نابود|هدف|العاده|سگ|آیا|توش|تونیم|خسته|جلو|صدای|قسمت|رفتم|احتمالا|واقع|یارو|افتخار|دقیقا|هزار|مواد|خراب|چیزیه|تکون|جک|اینطور|خداحافظ|هنوزم|پا|باهام|میشی|میکرد|نداریم|ساله|بگیری|هات|میشن|اوضاع|دیده|آزاد|نوشته|نظرت|عجله|کامل|قابل|دلیل|همدیگه|پرواز|بکنه|مسخره|عمل|بیام|بمون|بشین|مادرم|خط|نام|بیار|ماست|هاش|قانون|معلومه|پادشاه|امتحان|کمکم|زودباش|بشن|خواست|فرصت|نباشه|خودتون|روشن|میزنم|خطر|کشور|چکار|بیای|سوار|دستور|قلب|آخه|بیخیال|شام|اس|م|بدست|لذت|یادم|اند|تلاش|فهمیدم|ت|برگرد|کشتی|نزن|مادرت|شرمنده|همراه|کمکت|سرت|نکرده|فشار|دیر|مهمه|تورو|گزارش|اینم|ترجمه|کلی|سری|داشتیم|نمیتونه|حاضر|خبره|خودتو|چندتا|خانوم|خودشون|انتظار|جمهور|میان|هیچکس|نداشتم|بزنیم|شدیم|جوری|بخوای|بگیره|حدس|هام|تنگ|گرفتی|ان|خدایا|ناراحت|مامور|بدین|بکش|معامله|کلمه|بتونه|بکن|تبدیل|دم|خوبیه|اونوقت|بیاین|حل|روح|برنده|نفس|دونه|ببینی|ببر|آینده|کند|سفر|نداشته|مردی|آتش|پیشنهاد|شوخی|سرم|قهوه|قاتل|ارزش|شرط|مواظب|ول|مشروب|جشن|منطقه|مخفی|بکشه|نمیکنه|متأسفم|کشتن|کردند|نگو|درمورد|بگه|جو|قطع|میرسه|میزنی|صدمه|مسابقه|ساده|طبقه|مارو|حالش|اومدن|سخته|حرومزاده|شش|چک|جز|ثابت|وسط|باشین|بشیم|زنم|ارتش|بعدی|سکس|خوشت|بیدار|عوضی|داداش|کمی|کارم|تمومش|نداشت|اینکار|خودشه|مطمئنی|بیارم|دستت|قسم|نبوده|بینی|مراقبت|قدم|ضربه|هوا|اداره|دوم|دفتر|چیزا|سیاه|درخواست|مراسم|هستید|هان|بابت|براتون|بدونی|بعدا|مرسی|کوچیک|بمونه|چیزایی|انقدر|گذاشته|خنده|مسئله|نبودم|توضیح|بسه|خواهم|زدی|متشکرم|برین|تصور|بکنیم|دستم|بگیریم|اونجاست|سم|بدید|راهی|دارند|کارش|برا|روزی|همونطور|میزنه|محل|وگرنه|سرش|ولش|ذره|عجب|ببینیم|استراحت|نظرم|قدیمی|فرمانده|صحنه|دیشب|احترام|آشنا|میدونه|احمقانه|جناب|برسه|آوردم|دستگاه|بودند|بمب|بردار|محض|بخور|برابر|وقته|خواهر|میخوایم|سازمان|سالم|خیال|الو|خواهی|بحث|بیشتری|امکان|هستین|برده|حد|باد|اهمیت|نوع|دی|ارتباط|ساخته|تشکر|فک|فاصله|گلوله|اطراف|بخواد|دادگاه|بیمارستان|همینجا|تونستم|هرچی|دیدن|سی|همشون|ملکه|مربوط|دردسر|مقدار|ممکن|زنی|میلیون|هفت|بپرسم|پاک|شک|قهرمان|کله|میخوان|مرکز|بخوام|ساکت|سنگ|تخت|باورم|تحمل|آهنگ|پخش|مک|جهنم|دنبالش|کردین|نسبت|امن|خورد|میدن|اونه|جهان|قوی|جاده|ازشون|باقی|دید|عجیب|ستاره|میبینی|کلاس|خانه|خیابون|واست|تمومه|میدیم|سرعت|اینها|معنی|گذاشتم|عصبانی|سرورم|دخترم|برگردم|خودمو|نمیکنی|خواسته|گرم|میشد|زودتر|بتونی|قرمز|آدما|بتونیم|نور|جلسه|کارا|تفنگ|دستش|پایان|نمایش|گل|باهاشون|ایشون|جاش|لازمه|خالی|جنده|شود|دونستم|بدتر|جعبه|سراغ|بمونم|مکان|حدود|ببینه|بررسی|موردش|رنگ|بجنب|هتل|طوری|فرق|کمتر|شم|ازتون|دولت|گریه|رقص|فهمیدی|دارد|زنه|جورایی|تام|ندارن|بزرگی|برد|چونکه|پرت|خوشگل|تقریبا|شکل|قصد|میای|دانشگاه|چپ|وقتشه|خوردن|دفاع|نیستن|تنهایی|تقصیر|گوشت|نمیتونیم|بن|اینجام|واو|دنیای|متوقف|اسب|وضعیت|آسیب|نکنه|دعوت|شدند|دلت|نگهش|گذشت|رسید|هاست|اثر|برن|کافیه|آوردی|ثانیه|سفید|شماست|نگفتم|فرانک|خودشو|ترس|چنین|آمریکا|رسیده|جوان|برامون|صد|تجربه|سارا|اصلی|هاشون|عمو|سیستم|تک|شاه|دشمن|شغل|درس|میکنید|زندگیم|میخواست|قطار|ایده|بذارم|بیاری|فرستاده|میکردی|نمیخوای|درمان|پسره|هارو|جنگل|بنداز|شنیدی|دریافت|تیکه|بکشم|چجوری|میبینم|باشد|جی|موقعیت|برش|میشیم|روزنامه|لطف|جالب|دل|جریان|دوستش|خدمت|مونه|واسم|حالم|اشاره|نصف|میمونه|مشت|پوست|زودی|آزمایش|درستش|نیازی|نشد|نتیجه|آشغال|حلقه|نده|گه|همسر|نقش|میکشه|هشت|استاد|پارک|نیروی|ساختمون|دخترا|جرم|والتر|بینم|بکشی|اضافه|توپ|متنفرم|طبق|اهل|خوشش|میدونستم|نمیخواد|شاهزاده|خواستی|رفتی|مسئول|سرباز|مسیر|مست|مهمونی|بخورم|تیر|پنجره|مو|گاز|کاپیتان|نکردی|دادیم|کاش|اجرا|خیله|بعنوان|درجه|آورده|مقابل|آقایون|گنده|نمیده|گند|اسمت|بمونی|تمرین|س|پسش|شگفت|پای|چارلی|دوستم|اونقدر|بانک|اعتراف|گربه|ماهی|هدیه|دسته|پیتر|مقدس|بوی|نمونه|مجبورم|میگیرم|دعا|هامون|جسد|افته|نوشیدنی|میبینمت|سلاح|بفرما|پرداخت|محکم|شمال|بنابراین|نقطه|آدمای|گیری|برخورد|هنری|برادرم|برق|کردید|همچنین|نیویورک|دوستان|گمونم|اونی|قربانی|چیزای|میگیره|مثلا|پرنده|مغز|حسابی|حفظ|جالبه|بیان|شی|خلاص|حرفه|الآن|ارباب|بیست|تاریخ|نتونستم|خاموش|شکر|تره|سختی|ببینید|سن|اعتقاد|وقتا|زیبا|پی|کارمون|ایجاد|بیماری|دوربین|دعوا|نیستیم|خواهیم|بلکه|هواپیما|بخوره|دوره|مسیح|شخص|پیاده|درخت|خوردم|بدونه|ببره|متاسفانه|یادته|دیگر|رم|کلاه|اعلام|هممون|ببند|همگی|فرد|دلیلی|قدر|فهمم|میز|چیزهایی|ولم|هاتون|ساحل|شراب|خوان|عادت|ربطی|شوهر|دیوید|تکرار|عصر|عروسی|شخصی|دیروز|حرفی|همونجا|بفهمم|برگرده|افسر|عزیز|ببرم|مکس|سینه|قفل|اینجایی|گردن|نکرد|خواهند|تمیز|حواست|لیست|نمیدونی|آوردن|پیر|گناه|مایک|ترجیح|بزنن|نشان|مشخص|جوون|معلوم|ایه|ژنرال|منفجر|دیوار|دستگیر|آورد|امنیت|میکنند|نشه|خیانت|بیاید|امضا|نخور|مادرش|ملحق|پدرش|مامانم|باهوش|تخم|شیطان|هشدار|مایکل|اشکالی|ماجرا|شرایط|صاحب|کوتاه|درون|مرغ|لی|دارو|خداوند|خونواده|بذاری|خبری|رستوران|رها|ذهن|مغازه|کشت|عضو|دریایی|اشتباهی|رییس|نوبت|بیش|باری|آنچه|میدونیم|شاهد|راس|تعداد|کارهای|واحد|بیاره|فروش|امید|شکار|مثه|براشون|مصرف|سوم|باره|کوچک|بیفته|ثبت|بالای|بابام|بشنوم|عملیات|تمرکز|گذاشتن|برگشت|آموزش|آرامش|مبارک|شنبه|میخواین|لندن|میارم|مناسب|میرن|میکنین|نگهبان|ا|تونن|نشو|لو|آتیش|همتون|کمکی|زندانی|استخدام|میاره|آخرش|وکیل|گذاشت|نمیدم|چوب|طولانی|چهره|خاک|علیه|هیجان|چاقو|بامزه|تصادف|چیزها|نا|میفته|نیم|برگشته|بو|درصد|دنبالم|ایم|نکنی|غلطی|قشنگ|سرنوشت|قانونی|اف|آی|قایق|سلامتی|بخواب|حقوق|خاص|مشکلات|بهتری|بخوری|نشونه|موقعی|بدو|بزرگترین|آزادی|کلید|انتقام|مگر|شن|خجالت|بلایی|اوقات|سوراخ|میتونن|زبان|امنه|صلح|انگلیسی|مریض|جین|تولد|پسرت|الکس|بردن|کارها|نخواهد|بمیره|کجایی|بزرگتر|اتوبوس|وسیله|مردن|بینمت|فرشته|جزیره|همینطوره|آشام|سقوط|پیغام|موسیقی|منی|عجیبه|عذر|جنوب|گی|برادرت|باحال|شکسته|راز|دروازه|رانندگی|همسرم|اخراج|مدرک|خرج|دزدی|میخوره|کسایی|میخورم|عادی|تسلیم|نقاشی|ضد|علامت|شانسی|خاصی|تاحالا|فرض|اونجایی|مری|میگفت|نیک|برگردی|آبی|بگیرش|دهنده|فرانسه|قوانین|مارک|صندلی|بفهمه|رسه|گردم|زندگیت|ندیده|احتمال|تعریف|آمریکایی|سطح|سیگار|هری|میخواستی|ایستگاه|باهاتون|مدل|انگیزه|مامانت|سفارش|پل|باشند|ویژه|گذاشتی|کون|باب|غرق|ری|معرفی|حسی|راننده|گمشو|پسرا|بابات|موش|اولش|زخم|واقعیت|برقرار|دنبالت|افسانه|اهمیتی|تعجب|آرزو|میشناسم|تونست|موجود|عبور|تونستی|کاره|ببری|کشه|فصل|برگشتم|نرو|پاره|وظیفه|احساسی|اومدیم|صفحه|بفرمایید|شدید|قایم|تماشا|حالی|نگاهی|عالمه|جیمز|چراغ|بزرگه|شیر|بگید|پاشو|آنا|کره|دوران|برگردیم|چیزهای|دزد|دانش|خیر|مستقیم|غذای|تهدید|یخ|راجب|خوشگله|نکته|بیچاره|نیمه|ته|بخوریم|معمولا|ظاهرا|راهه|مزه|جیمی|نگفتی|ماموریت|خطرناک|قلبم|گرفتیم|تاثیر|قشنگه|بگیم|منظور|نمیدونستم|میدونید|انگشت|ترتیب|حمل|میتونید|کشیده|داغون|دیوانه|کجان|دربارش|مرتبه|قطعا|جورج|بازش|کیف|آمد|اطمینان|صبرکن|حرفم|مشغول|فکری|مخصوص|کردنش|مدیر|ندیدم|بهشت|پست|سرزمین|اصل|گرسنه|نشدم|پنهان|فاحشه|وسایل|بگیرید|خوایم|حامله|بیل|زاده|سبز|آسون|مرحله|معلم|دخترت|پوشش|امنیتی|میتونستم|تبریک|درو|گری|ناپدید|میشناسی|متفاوت|فراموشش|تلف|خواهرم|چیزو|نشسته|قیافه|میفهمی|کت|میدونستی|سنت|ساخت|موندن|وحشتناک|خورشید|بند|جمله|اطلاع|حمایت|آفرین|خوک|سرد|بانو|خرید|تحویل|بخوابم|جایزه|گرگ|عین|نگفته|واسش|برمیگردم|رسیدیم|اونور|صداش|دختری|حضور|شناسایی|بیاریم|برمی|همینطوری|لبخند|متهم|بندازم|اخبار|بیمار|خاطره|گیرم|شبکه|نفوذ|ور|اونارو|رسیدن|ناهار|مسائل|تویی|حادثه|آبجو|وضع|اساس|وصل|تعقیب|ورود|لرد|بگین|ادم|قلعه|دچار|چاره|فرو|خوره|تقدیم|فعلا|اقای|رخ|آدمی|حکم|تاریکی|وقتش|تلویزیون|عهده|جادوگر|میکردیم|دقت|رفتیم|لوله|شمشیر|پزشکی|فروشگاه|الینا|معمولی|کشید|ارائه|خطرناکه|مت|وحشت|گوشه|روبرو|نذار|روانی|نظامی|بخشی|فعال|دن|میبره|معروف|حالتون|هرزه|بلد|گروهبان|زور|درگیر|متنفر|مصاحبه|پروژه|برسم|نبودی|شان|مدارک|دونیم|نو|بذارید|دراز|موتور|وانمود|دستشویی|صدات|آم|شین|توافق|آپارتمان|تله|سازی|ابد|مهمون|تی|راستی|عقل|ستوان|ون|کفش|ضبط|غم|راحتی|انبار|میکردن|اتفاقات|شنا|زیرنویس|دهن|چارلز|جادو|جرات|شناسی|همینجوری|جانی|عمر|صندوق|همینو|منتقل|سرویس|هرکاری|بازرس|ذهنم|خوندم|مزرعه|بارون|پرتاب|سابقه|برگشتی|مطمئنا|تست|ریزی|زیبایی|مقاومت|نشانه|دزدیده|جلب|تجاوز|کارل|پولی|کیک|کمکتون|واضح|قرض|جامعه|دیدیم|چرت|نمیخواستم|دهنت|نکنید|بندی|کثافت|هاوس|زیاده|فوت|کلانتر|نمیگم|شناسم|قیمت|پرستار|پله|سرمایه|کمکش|مایل|احساسات|کثیف|بذارین|درواقع|گونه|بدش|فرود|ببخش|توماس|خورم|نگاش|کوه|فایده|عصبی|سابق|کارتون|اشکال|پروفسور|شایدم|شوهرم|صرف|طرز|شیشه|سریعتر|قرص|زحمت|درش|انفجار|هزینه|انگیز|کاریه|برداری|مزخرف|بودین|بازار|پیچیده|امیدوار|طریق|زمینی|کارای|نرم|شامل|کسانی|نمیشم|رشد|نمونده|محله|اسکات|هزاران|مدتی|بذاریم|متحده|ساز|برج|ظهر|صدام|خصوصی|آغاز|بکنن|غریبه|ظاهر|شدت|فرودگاه|ماده|مانند|اونایی|بزنید|تری|سو|میومد|گاهی|باحاله|وحشی|طلسم|تشخیص|حقه|انتقال|دنی|طلا|بدنش|بفهمی|طبیعی|روم|آدرس|نیروهای|طوفان|بشید|رنج|راضی|اذیت|مزاحم|خودته|دوش|اطلاعاتی|ال|چندین|مختلف|زبون|خشک|کاراگاه|میزنیم|سفینه|سرخ|دلش|اومدین|بگیرن|تن|ایمان|هرچیزی|انرژی|پیام|خواهرت|دریا|جنازه|تکه|سرطان|مردان|برسیم|اعضای|شلوغه|برداشت|قرارداد|کشف|گذاری|رفقا|گیره|دیدنت|دیدمش|خوردی|فهمی|نسخه|سالها|جذاب|اسمم|کلیسا|دیمن|خاطرات|بمیرم|حفاظت|روزه|تونید|اماده|نمیکردم|بغل|گاو|تایید|کف|چینی|میدونین|گوشی|عمرم|معجزه|همونی|زخمی|عدالت|میگیری|مجازات|شخصیت|نبرد|چاک|رودخونه|حرفت|بلیط|بگیرین|شیم|گرده|رای|یادمه|فوتبال|هوش|اجاره|انجمن|وایستا|خدافظ|بطور|تحقیق|مهمی|دسترسی|دیگری|مسئولیت|خر|رابرت|میشنوی|سایه|خوشمزه|آرتور|بمونیم|آخ|جیم|اینجور|دین|نگفت|قضاوت|میگذره|بدترین|توانایی|بپرس|قرن|ریچارد|موفقیت|نکردن|هسته|متعلق|پاریس|حواسم|ببریم|وجه|جدیدی|بذاره|رمز|عاشقش|فیل|پسرش|نمیدونه|میزنن|همکاری|صورتت|جفت|دیگران|شکنجه|نوار|دام|سلول|بهرحال|بنظرم|رهبر|افتادم|فرقی|فرانسوی|میل|فضا|جراحی|انداخته|بالاتر|بانوی|دوستام|قاضی|داغ|غرب|بفهمیم|موافقم|کشیدن|خاله|مرز|زنت|گیج|دندون|ترسم|نوعی|سؤال|مالی|جلوش|منبع|تجارت|کلاوس|حافظه|ریخته|میفهمم|کش|ن|سالن|زدیم|کریسمس|ملی|شناخته|موافقت|بوجود|وزیر|بردم|اسباب|ببینمش|دوستی|شر|نداده|هند|خدایان|مایه|طلاق|مزخرفه|آفتاب|تولید|نگرانی|شهردار|بابی|سرهنگ|شلوار|بال|انداخت|مخدر|پنجاه|گشت|آدمایی|آشپزخونه|بودید|هوایی|کارآگاه|مظنون|اوکی|الانم|بستگی|قاطی|سیاره|آواز|آها|مردها|رز|ضعیف|کلارک|مرا|دفن|نابغه|حرفا|جات|هوای|تعلق|نره|خشونت|همسایه|بندازه|مقصر|بگذره|پیشرفت|قبوله|مشتری|بزودی|قبلش|جهت|درستی|سالی|میداد|کانال|نسل|نشونت|لب|کیت|ریچل|متر|همکار|ضمن|خودمم|معنیش|خواهید|مثله|تحقیقات|لخت|میخوری|جبران|عرض|ندادم|آزمایشگاه|کاخ|کاغذ|پیروزی|نکنیم|تامی|ماری|ترسناک|هاروی|آسمان|هیچکدوم|رحم|بانی|زانو|جویی|بازداشت|تند|نون|میدونن|آلمان|کد|میذارم|میگردم|ببینین|برگشتن|بخونم|مهربون|بندازی|محکوم|ظرف|دخترش|استعداد|تاج|دانم|محافظ|کول|تصویر|جنس|آنجلس|همان|علاوه|بجز|گن|آهان|خرس|شید|باورت|حموم|فهمید|قلبت|بمیری|میتونین|شعر|دهد|بردارم|بتونن|تولدت|رسیدم|چیزه|حروم|بیلی|مسابقات|قلبش|عمومی|تاکسی|ساختمان|ازمون|طرح|فروشی|اختیار|دوستای|وی|شرق|جنسی|پات|محلی|آرام|ایالت|گول|نکردیم|آور|زندگیش|بکشن|ره|کیم|جمعه|شوند|جنگی|دهه|جستجو|میخواید|نجاتش|شنیده|ندیدی|شجاع|کشی|سبک|فرا|شاد|عجیبی|سوخت|کمپ|مرتب|بیارین|طراحی|میترسم|متولد|نقل|رسمی|خونی|کشیش|عیسی|گور|صدامو|ذهنت|کارهایی|موج|کشتم|تیراندازی|ایول|عروس|محرمانه|بزارم|هدر|میگفتم|ویل|کاترین|کارایی|خونریزی|لس|شمالی|بلا|میتونست|نبودن|صاف|پام|درموردش|واکنش|هرکسی|سرزنش|ادوارد|نهایت|سناتور|پارتی|توقف|نشونم|سیب|خروج|عمیق|نمیتونن|شدین|اصرار|طی|مث|مسلح|واقعیه|میاری|آوره|چای|توهم|مجله|خداحافظی|میزد|بخرم|اوهوم|بدنت|متخصص|قبلی|التماس|روزا|پاسخ|نمیرم|دوری|شهادت|رسیدگی|ببینمت|داگ|هنر|منظورش|مترجم|اونطرف|اینجاییم|شیرینی|هروقت|افرادی|کامیون|موندم|دکمه|کسب|خواستن|نمیفهمم|کارشون|خودتم|روت|جونز|دوستات|روزها|آسمون|نمیدی|حلش|چیو|امیلی|کتک|زنش|آ|انسانی|چین|خوندن|امان|هوم|استیو|اژدها|فدرال|انداختن|نداد|مقاله|تنظیم|دخالت|بندم|مطالعه|پرده|شریک|زنان|برمیگرده|ماهواره|میمیره|کلمات|غول|مار|سروان|درحال|د|طناب|کوچولوی|اندی|نترس|داشتنی|پولدار|نامزد|چاق|سواری|بعلاوه|نمیری|عمه|چهارم|مخصوصا|قادر|صادقانه|معاون|لوک|میگیریم|تهیه|دان|آلوده|گروگان|تپه|مهارت|بوم|سخنرانی|شونه|جهانی|معبد|لیوان|خواین|خلاف|قطعه|ساختن|اشتباهه|مأمور|تمامی|همچنان|تعطیلات|دبیرستان|فضایی|قصر|ر|جاسوس|انداختم|شمارو|پاول|ایی|پیدات|حکومت|اید|باغ|میکند|سرقت|همجنس|خیابان|هیولا|عاشقتم|کیسه|کارتر|امتیاز|ببینن|پاش|بنده|بدبخت|چشمات|هارولد|سقف|دخترها|محموله|مشخصه|بگن|خونش|بیایید|شکایت|موشک|چرخ|لمس|زشت|تاریک|ربکا|میوفته|جیسون|اکنون|تد|ترسیده|نیومده|فرستادم|کارول|افتادن|داشتند|نمیره|وزن|متقاعد|جرمی|دووم|ببرش|شلوغ|هو|چت|ملت|دقیق|برگزار|بخوابی|مجلس|مونم|میبندم|اونجوری|کمکمون|توام|دیو|هیئت|نویسنده|صورتش|بیارید|بابایی|متحد|حیوون|خوابم|ساعته|دادند|پاپ|واضحه|سکسی|لحاظ|شلدون|سکه|ویروس|تونل|هرحال|پایگاه|مذاکره|دود|لیلی|اعدام|باشگاه|بندازیم|فرمان|پیروز|صف|بزنین|جلوشو|ارواح|بازنده|فرستاد|فورا|نشدی|حبس|میکشم|منابع|بفرست|دستورات|نقره|خوری|معرکه|نداشتی|قشنگی|مشترک|مشاور|امسال|نیستند|میکرده|بدجوری|افزایش|فرستادن|نزدم|جنوبی|زمینه|جام|خشم|فکرش|چگونه|شکلات|آهای|نمیشی|انگلستان|آمده|تنهام|ماله|ویلیام|میدونست|نیستش|قلبی|بای|کلا|خوشحالی|باهامون|میبرم|بلدم|جوجه|آلن|بودش|استیفن|موجودات|نکنین|شیرین|خلبان|هه|موافق|سود|بازه|مرتکب|سیم|نمیکنن|پیشت|دوس|پولش|فکرشو|بعدشم|ایالات|دوازده|باند|لوسی|کور|واشنگتن|دره|عذاب|وان|ریم|اسمشو|لطفی|بیمه|بذارش|پیشش|منطقی|فراری|اقیانوس|میمونم|فلش|گمون|کجاس|صبحونه|میگفتی|همم|ریسک|آلمانی|پوشیده|بندازش|نمیتونستم|مرگش|امتحانش|سوزان|هدایت|برسی|نفرت|گمشده|همسرش|بپر|خودکشی|جسی|نظری|الیور|همسرت|نوشتم|سان|برداشته|فریاد|مگی|کارخونه|چهل|بمن|دونید|تظاهر|خارجی|سلامت|گرفتمش|پادشاهی|چجور|عالیجناب|برت|آهن|زنها|سالشه|عشقم|لاک|لئونارد|یهو|بروس|بطری|بدونن|مشهور|خونم|دونست|بردی|اولیه|حاضرم|فارغ|راستشو|توست|ببرید|بلدی|استفن|مارکوس|سریال|میدادم|اثبات|دوچرخه|خشن|علم|قانع|سکوت|تواند|خان|داخلی|حضرت|منتظرم|مقام|نیومد|ورزش|کری|ارتباطی|ادعا|ضعف|نمیدونیم|دونن|اریک|آنجا|مساله|موند|گشتم|جیغ|ناراحتی|رقابت|دوسش|میایم|تابستون|الیزابت|مانع|بازجویی|آوری|نگیر|ارشد|اینارو|سرو|نفرین|اخطار|بخون|خوابیده|نرفته|مجوز|محدوده|بوس|سنگین|انداختی|آدام|کریس|بخشش|محاکمه|میمون|پناه|اونطوری|رام|قدرتمند|یادتون|جذب|هردومون|مجرم|تور|حوصله|جفتمون|اصلاح|گندش|اومدید|ریک|زیباست|برگه|هیچکی|اروم|خوشی|بالاست|احمقی|پرسیدم|دوبار|منظورتون|خوششون|شادی|یادش|نمیگی|شبه|دیدمت|دونستی|برف|اروپا|جرج|خدمتکار|دستات|تخته|تقسیم|خطا|آزار|میندازه|کمال|عاشقانه|شوهرت|منصفانه|یکبار|بکنید|عروسک|اینجان|نیس|نداشتیم|یهودی|ماسک|سوء|حیوانات|جزئیات|دستی|نتونست|صبحانه|شکلی|صادق|منتظره|پرنسس|نقد|الماس|خدمه|تونسته|بپرسی|پوند|مارتین|پشتیبانی|خواننده|ختم|ندادی|توالت|بزرگیه|کامپیوتر|آمبولانس|یو|خودمه|بابای|چنده|فراهم|کرم|فرماندار|راهم|عذرخواهی|نظرتون|نمیکنیم|بارها|همونطوری|سوالی|هنک|دستمون|ندارین|ورودی|نیز|کوفتی|مربی|انداز|بازگشت|دوشنبه|تفاوت|میگیم|داشتین|سرکار|خرد|وحشتناکه|وقتیکه|اوم|نداشتن|شرقی|متأسفانه|نوشتن|کردنه|راک|پایه|ادی|عادلانه|بیایم|غروب|پناهگاه|توهین|نماینده|سرمون|ارزشش|نیرو|زوج|رسیدی|مثبت|ماهه|وقتها|شرم|طرفدار|میزدم|رودخانه|صورتی|کسیه|خبرا|غلط|امریکا|غربی|ندارید|دریاچه|نفره|اردوگاه|بفهمن|طاقت|صورتم|جزو|برعکس|شهری|میشدم|زرد|کو|حرفش|میگیرن|اعلیحضرت|هرچند|آوردیم|وو|جلوتر|بیارش|خدمات|میشود|طلایی|شوهرش|جکسون|بشنوی|خرده|فاجعه|اسکار|نفری|بیوفته|نگرانم|پزشک|ردیف|جیک|فرانسیس|کایل|بارت|عموم|محاصره|نفع|بکشیم|اضطراری|نورمن|بخوان|میدان|بازیگر|خائن|عرق|نباشم|مطلب|جادویی|قسمتی|کوین|میتونستی|رسانه|استعفا|ویکتور|جنایت|فرزند|سرده|تخلیه|یکیشون|برسونه|حذف|الهام|تایلر|داخلش|ایست|جونم|کابوس|پری|آقایان|استخوان|ک|دادین|خلاصه|توصیه|سالمه|هویت|سهام|نمک|ریس|حسش|پیشم|بت|نیاد|فراتر|پیداشون|قد|هانا|حله|موهای|منتشر|مجسمه|درود|چشمام|کیر|جن|دلیلش|بدونیم|نتونم|صدها|کاهش|چاپ|مارشال|الکل|جاییه|اطاعت|میمونی|جری|شجاعت|پسرها|نوه|سیاست|آمیز|هاوارد|کشیدم|جمهوری|اینترنت|بمونید|کارن|هک|بزاری|فردی|سام|سرشون|رویا|پنی|مثال|بنظرت|بوسیله|خوشبختم|آمدید|بدجور|نقص|شبی|برسونم|کشم|خرگوش|بل|مهمان|لاس|استرس|جمعیت|رشته|حرفای|اگرچه|شیطانی|سمی|کپی|کوپر|تشکیل|نتونه|بدنم|سرگرم|خرابه|ربط|طلوع|تویه|غریب|ناخدا|کین|آسانسور|شورش|بصورت|بشینید|سالش|بشینم|ارتفاع|ندارد|غذایی|ترسو|خیره|خم|راهنمایی|روان|فاسد|آرزوی|تزریق|آلیس|روبراهه|قشنگیه|مسافرت|ب|شخصا|بکشش|خوابه|پیرمرد|تصادفی|مجموعه|شبانه|بشر|خریدم|مقداری|اولیویا|میگرده|نظارت|فعالیت|راهش|هلن|معدن|نمیای|میافته|منحرف|تونین|میذاره|مشکلت|روابط|دنیل|جلوگیری|نمیرسه|کمه|انتخابات|کنگره|وین|بوسه|نمیذارم|دوشیزه|ناامید|خنجر|دروغگو|سهم|قصه|سراسر|عسل|قبر|پسری|محوطه|استخر|اجتماعی|دانا|مرخصی|حمام|شارلوت|مادربزرگ|راهرو|سزار|داروی|صفر|شکم|سپس|ندارند|مقامات|عیبی|مغزی|گرچه|تعیین|سفت|نظریه|مشکوک|هاتو|اعصاب|گرد|گزینه|نخواهم|پرسی|داشتید|برگردین|رسم|هال|ببرن|بخاطرش|اعتراض|وزارت|پرچم|برادرش|اب|زجر|خاموشش|امکانش|خطره|برگ|خلق|مردا|مقابله|شکارچی|مخالف|نگرانش|میکشی|یکمی|طبیعت|ران|اقدام|برگردون|دخترای|میشنوم|برگردید|کالج|سلطنتی|آماندا|عاشقشم|طعمه|میرفت|منتظرت|نگهداری|دومون|میذاری|فریب|بوستون|ماشینم|رشوه|بخونی|بخوایم|موبایل|خل|برداشتم|خیس|بزنش|میبینه|بپوش|شنوم|حاضری|افتادی|استارک|ساندویچ|منفی|خانمها|دوک|دیدین|خوشگلی|تعطیل|چندلر|نشینی|بدرد|تضمین|نهایی|برگردونم|راب|رادیو|برادران|پائین|بیارن|اتفاقا|ترسیدم|طرفه|عفونت|بجای|هماهنگ|مرکزی|ژاپن|مواجه|بک|میخام|گرفتمت|بستنی|حزب|حواس|اشک|گفتند|بمونن|جوش|موزه|قفسه|میدین|بیافته|جف|تونستیم|افرادت|پنجم|ژاپنی|تب|سرنخ|وفادار|لغو|برسن|گله|احتیاط|مدام|سرتون|وابسته|چشماش|مواقع|بشنوه|گذاشتیم|مد|لوس|گره|آدمهای|جالبی|گذره|نزده|سیاسی|جسیکا|آسیبی|میوه|هنگام|چقدره|رایان|میرفتم|نشدن|شنیدن|خارق|هومر|آر|بگذار|الکی|هندی|فرماندهی|رویای|ماشه|جایگاه|روزهای|عامل|نخورده|شاو|روسیه|یادداشت|اجرای|کلیر|داوطلب|گفتش|لین|کوچیکه|بشینی|علت|ولز|گروهی|اد|هاه|آغوش|کشیدی|پنیر|توطئه|گناهکار|ضربان|جیب|دنده|راجر|روستا|اعتبار|تاد|پیچ|سوزی|درمانی|دهنتو|طلب|برسون|مغزت|استیون|شور|مورگان|سرپرست|گرون|لا|کونی|دادید|لگد|تابحال|دانشکده|رابین|انکار|روغن|حرفو|سرما|ساک|نکش|هل|میبینیم|اخیر|احتیاجی|دستشون|صادر|مشاهده|الانشم|مدرکی|رزرو|توانم|کانر|سالگی|اختراع|هاشو|عدم|برایان|هرچه|دستتو|کنفرانس|نمره|افرادم|رگ|کافه|رهبری|دومین|سوخته|مغزش|خاندان|منظره|قفس|بزارید|شوک|شعله|خودکار|خونت|یافته|سوپ|والت|نگرفتم|نمیخوره|هامو|کنت|ناشناس|بایستی|دوی|پیت|زامبی|پولو|بینیم|فینچ|ببرین|اثری|گر|باورش|ریه|پشتی|همزمان|محسوب|نشنیدم|تلفنی|خونده|مجبوری|صخره|زنیم|آسونه|انسانها|چشمای|نمیزنم|کنسل|فهمیده|باباش|اساسی|فرم|بهانه|چنگ|لوئیس|ذارم|متوجهم|میخای|سرور|مردمی|بفرستم|مجانی|مه|دهم|مسموم|یکشنبه|کنارش|اتاقم|دیدیش|ترسی|کوچه|موهات|ابزار|اسمی|خوشبختانه|ویکی|نیومدم|امی|کنترلش|محدود|معتاد|قمار|ایستاده|گسترش|کارولاین|صداتو|قائل|محبوب|نادیده|قلمرو|بیرونه|جدیده|کارتو|بکنین|دایره|میگین|بکشید|پارسال|آدمها|آینه|افکار|ایمیل|صحیح|احمقم|گفتنش|میارن|میخواهی|سینگ|کوهستان|سکته|بسیارخب|روده|اتهام|شوالیه|خفن|ستون|هنگ|جس|اونموقع|بازیه|له|گیرش|نژاد|جزء|عاشقت|جابجا|گو|دیم|مالکوم|گمان|راج|میاریم|سوی|اکثر|نیکی|دلاری|دوستانه|الن|نباشی|میمیرم|موارد|کلوچه|سطل|مرگته|احتمالش|متنفره|عام|آلبرت|خوردیم|کوسه|اولی|سرگرمی|مانده|بخوابه|دستمال|امور|پولت|ماها|بهونه|سرگرد|وعده|بدنیا|مطرح|وام|میبری|اغلب|لبه|گردی|مارسل|دهنش|ساعتی|دستیار|میگردی|مجبورش|بنزین|مترو|مناسبی|نمیدن|پولم|فکرکنم|هردو|اینور|نفرو|وحشتناکی|انگلیس|مالیات|علی|نیل|علمی|تای|بنویسم|فرصتی|وقتت|مراقبش|خوشبخت|مجبوریم|ساختم|ماریا|بپوشم|شنوی|جنی|نباشید|نظم|راحته|عوضش|مند|تعمیر|نجاتت|اوناست|بنا|نصفه|دسترس|خوبن|وال|کیلومتر|نزد|موکل|هواپیمای|اتاقت|غافلگیر|قبولش|لحظات|ترسیدی|ملک|والا|ارزشی|سراغش|میرسی|احضار|مشاوره|خاطرش|عمرت|همانطور|تروریست|ضرب|روراست|پیروی|نشونش|خطوط|جلوه|نیستید|سیگنال|کلوب|باهوشی|کلوپ|میداره|جاهای|روشنه|بخری|دونستن|دفترم|اووه|ببخشین|یادآوری|تحریک|دیدار|بیایی|بخونه|نخست|دونین|فروخته|نابودی|معرض|کلر|سایمون|والدین|رود|مذهبی|مهمتر|پاداش|پروانه|هرجا|دانلود|میخواهم|نمیزنه|گرمه|خانوادگی|سایت|عدد|گیریم|رید|ترور|نفهمیدم|اخیرا|چقد|خروجی|سئوال|پیتزا|پشیمون|بگرد|معمول|میخواستن|دادستان|تکنولوژی|بلده|سس|دیونه|گلن|نمیشن|سید|بمونین|روسی|گوری|آرون|بحران|لیاقت|مونی|داستانش|اورژانس|میرسیم|ببرمت|هیشکی|فروشنده|کونت|حرفات|آلفا|دزدیدن|بازرسی|کاسه|پابلو|کارمند|غار|بازیکن|اواخر|اسکن|نیار|کلبه|مربوطه|دیدنتون|هوشمندانه|بوش|همشو|کارشو|توان|علائم|ایران|جونت|ذخیره|چشمم|روند|محمد|محیط|دلایل|همسرتون|ببینیش|مخالفت|درب|گفتید|پرسید|اسمیت|اینجارو|شیش|هیس|فنجون|مبارز|گردیم|ایوان|دارمش|تحسین|تیپ|زندگیه|چکش|نگرفته|گذار|سینما|مقایسه|صدایی|خواهشا|روبه|نمرده|آلفرد|هرکی|میدید|خرابش|جایگزین|احترامی|اینی|بلک|باهمدیگه|نیا|لباست|بینه|کمد|گارد|جوک|گیرت|مادرجنده|کوتوله|واسمون|گرفتند|بودجه|گردش|پیشه|بگردم|جاسوسی|همونه|جولیا|لیلا|سربازان|تلگرام|پلیسا|حین|مزخرفات|عمرا|زیرزمین|پسرتون|عیب|موسسه|قرارمون|پنجه|اینطرف|گفتین|ردینگتون|حاضره|درها|معتقدم|بزرگم|هزارتا|گمش|بدبختی|قاچاق|بخواین|درگیری|پیک|مدال|موجب|نفت|ویلسون|ادب|تابلو|خدانگهدار|بست|آلت|موزیک|احساساتی|افتضاح|گنج|برگردن|بلاخره|محترم|خری|اندازی|المللی|غیرقابل|مرگت|نمیام|دستبند|آژانس|میدارم|وفاداری|بستن|اوردم|خوندی|حساس|هرچقدر|نصب|شواهد|گرفتار|الی|حرفمو|چطوریه|اتحاد|حشره|گرفتین|آنی|خانوادت|دولتی|لیزا|چایی|شهروند|آشپز|گریس|ایتالیایی|داستانی|نمیشد|رقاص|پدربزرگ|قطب|ریخت|توله|مسافر|نابودش|مدیریت|شمارش|میکشن|ردیابی|مارگارت|گوه|کوچیکی|برمیگردیم|آشنایی|اراده|نزدیکی|سوابق|پرسم|وایت|دهنم|باکره|شاخ|شایعه|تاب|فیبی|مکالمه|سالته|مشتاق|ماشینت|زل|شیکاگو|کسل|شوخیت|اعظم|دنیایی|نشستم|اینطوریه|چرخه|کدومشون|میترسی|پلاک|کمپانی|آمین|دلقک|میفرستم|خودتی|ضرر|عراق|زندون|بلوک|مگان|بدهی|پیمان|نخواستم|نخ|کردنت|ثروت|اضافی|نظام|شمع|بهبود|افتخاره|متصل|ارسال|کتابخونه|دفترچه|خانوما|بایست|شکستن|شوکه|اسناد|ششم|خانوادم|تئاتر|متوقفش|بسازم|اسرار|آد|گیل|مونرو|قدیم|نمیبینم|عملی|پیوند|جنگجو|واکر|پاهات|جمجمه|نرفتم|شهرت|ممنوع|خودمونو|دنبالشون|محصول|سوزن|کنده|ار|حرفام|مریضی|شدنش|نمیتونید|نشستن|شرلوک|خالیه|یواش|میزان|ولت|کهنه|امواج|بیگناه|غرور|خصوص|وقتم|شناس|تنبیه|معشوقه|بیهوش|افسرده|نگا|بخورن|کباب|لکه|اونچه|دریچه|محو|میپرسم|ابر|استخون|زنن|نوک|استون|آموز|دروغه|تف|اونکارو|سوفی|اکسیژن|ترم|بذارن|دانشمند|نیستین|باران|ناحیه|یی|جت|نمیکرد|شایسته|روشنایی|جر|بیشترین|مدار|طوره|قطره|ماند|انقلاب|بخره|بزرگش|اخرین|اتفاقاتی|اونطور|آشکار|سوگند|بکار|عرضه|سوپر|دیدید|کارمو|عاقلانه|علف|کلیه|سورپرایز|بث|برداره|ردش|مزاحمت|جلوشون|ترکیب|منصفه|خاکستر|همراهی|نشی|اینهمه|مارتی|میمیری|گردنش|یانگ|آنجلا|ناراحتم|مرتیکه|وگاس|کیو|ورق|لوکاس|ندی|فضای|مین|نهار|کلک|سرانجام|توو|ببندم|دستاتو|پو|بگردیم|بازنشسته|جهش|منتظرش|مجبورت|مامانی|بکشمت|گاراژ|گردونم|وادار|فهمیدن|طبیعیه|تشویق|میزدی|شاخه|دستای|نمیگه|خبردار|گلف|سادگی|خداست|توسعه|ارث|روحی|میگید|برخلاف|جانسون|بسیاری|میلی|بنت|لیو|گفتیم|اسپارتاکوس|قهرمانی|حواستون|رفتند|اتاقش|خونسرد|عده|پاتریک|تقلب|نشنیدی|فکرم|بیشتره|اختلال|خنک|استن|بگذارید|آشپزی|نمیشناسم|ناز|گودال|اسپانیایی|سرتو|همینجاست|مشابه|لورا|خوشتون|ممنوعه|ایناهاش|دنباله|مفید|فوری|دهکده|ببندی|منشی|میخواستیم|بینید|میرین|مان|ممم|خریده|بدونید|کشتار|پلیسی|عقیده|نزار|فنی|دانی|وار|متیو|درآمد|تنش|دستان|فاش|کنارم|تابوت|فنا|بفرسته|مأموریت|مالک|رفتنه|اخر|واستا|مهمترین|درخشان|تشریف|بگذریم|کجام|دردی|نصیحت|دون|زنا|نزدیکه|ابی|پاپوش|زمانیکه|تشنه|اهدا|اقامت|روبات|شکاف|تنفس|خوابیدی|جفتتون|لعنتت|میگردیم|روحش|مناطق|چاله|فهمیدیم|خطری|لااقل|سوت|تجهیزات|راهب|قلم|بدیه|بنام|جوزف|دهند|ایرادی|غلبه|جزئی|مونیکا|چندان|کوفتیه|پرش|دورش|خواهرش|گشتن|بابتش|موی|جسم|تسخیر|بیخیالش|کودکان|میشین|فرهنگ|دلال|زک|نجاتم|رختخواب|رک|برگردونه|رسوند|نمیکشه|متن|متفاوتی|بهار|ترسناکه|پذیر|مارتا|کارگر|وا|عمرش|ماشینو|مرموز|حوله|اینجاس|کنسرت|چادر|امر|پارچه|مستقر|زمانش|بالایی|ذهنش|استار|جوابش|ناگهانی|کارکنان|مخفیانه|گوشم|دارایی|اسکاتلند|لری|اقا|ندیدمش|همدیگرو|بودنش|اعمال|همدیگر|ناگهان|هرکس|دوام|گیاه|بغلم|وود|تصورش|ندادن|وست|مهر|شهره|نشست|گرسنگی|سگه|جنایی|جونش|مطلع|همیشگی|احمقه|خالص|نیت|کنارت|پدرتون|نتایج|ایمنی|فکرشم|میخواسته|گوردون|آویزون|شدنه|کیتی|نخیر|ریشه|شیمیایی|همو|مى|راشل|کینگ|گرفتید|هلیکوپتر|حیاط|بزرگراه|جرأت|میندازی|مقصد|میلر|یجورایی|بندر|اوج|حالیکه|میشید|معده|تفریح|نان|میدادی|سراغت|بلندش|چشمان|لیز|مفهوم|نظرش|نمیخوایم|طعم|خوشوقتم|میرسم|نگهدار|بخورید|نزدیکتر|کریستین|نمیفهمی|میون|پوشیدی|تگزاس|میامی|دیدنش|لئو|لوییس|وسوسه|عشقی|ایزابل|امریکایی|تومور|برمیاد|دوستاش|تصاویر|زندگیمون|رتبه|کاریش|لهجه|ویسکی|هوس|برگشتیم|گا|بخت|محبت|اسیر|ایا|دنبالمون|نازی|اعماق|مادام|ندید|دماغ|قدرتی|مشورت|لوازم|نکنن|نمیتونست|انها|آشفته|روزانه|میمیرن|سرتاسر|پرورش|تانک|خسارت|پشتش|قدیمیه|زوده|بزاریم|ارزون|نزدی|تقاضای|چاه|حیات|چشماتو|فدا|پاهام|ند|شرایطی|پارکینگ|فیزیکی|ماشینش|جادوی|بسازه|ساول|نشین|فلج|نتونستی|آنتن|حرکات|نگی|اعداد|بکشین|مبلغ|شناختم|میرید|افتادیم|افرادش|سیر|خوابت|نتونی|نگرانت|پشتت|الهه|میزارم|راجبش|جذابه|همینم|انگیزی|پیشرفته|منزل|حالشون|مریضه|بچرخ|منفجره|منجر|بالغ|روس|نبودیم|اشغال|اتاقی|معنای|توقع|چالش|تئوری|جارو|ثروتمند|مهمات|باهوشه|فورد|پرسیدی|تالار|سپتامبر|کشنده|نوشابه|حواسش|فهمه|اذیتت|واستون|شاگرد|مجرد|نینا|حوزه|عمق|نمیتونین|مصنوعی|قدرتش|هنرمند|هالی|جاست|میبینمتون|روحت|جلوت|دخترتون|قبیله|هرکول|رقت|ریش|مکزیک|میخورن|پرسه|الکساندر|بیگانه|عفو|پاتو|نمیزنی|خال|سوفیا|نمیخواست|کال|تجدید|یازده|خلوت|چهارتا|شکوه|کوئین|بزارین|دادنش|مور|گاه|بکشمش|امیر|اتحادیه|خواستیم|ننه|خالکوبی|تازگی|لرزه|آفریقا|سومین|بپوشی|تامین|بندازین|زیادیه|انتخابی|روشون|کمبود|تأثیر|لانگ|ماهیگیری|بیایین|مخلوط|براساس|کنگ|اونجان|داماد|جراح|بخشه|تحقیر|هرکدوم|وجدان|شنیدیم|تغذیه|مایلی|میدون|گرما|مبل|دکستر|گویی|سفارت|رابط|کارلوس|پمپ|بگذرونم|تونستن|نخواهی|حرفهای|شیطون|منظوری|ایندفعه|هیچکسی|نشم|آثار|سیا|عرشه|چیس|فیلیپ|بافت|بسازیم|بزرگت|امیدی|اندرو|روبراه|ذهنی|جهنمی|امپراطور|حملات|چته|برس|میخونه|تاپ|بدهکارم|گفتگو|حدی|دزدیدی|دوستشون|نما|برلین|میکشمت|تیرانداز|زنجیر|مهندس|جنگیدن|مستی|العمل|شل|خوراک|جسدش|فایل|نگاهش|شهروندان|عشقه|دورتر|ناجور|تنفر|میشناسه|برمیگردی|نرسیده|منحصر|خوابیدن|عهد|عظیم|موهام|ترمز|صلیب|مایع|گریم|میکی|برداشتی|سیتی|برودی|هرج|نت|تیره|خواید|امم|برند|شصت|دلمون|قیمتی|بخورین|وحش|زره|نگهبانی|گردنبند|بهره|دشمنان|دنیاست|کودک|جوابی|دستگیرش|موهاش|بنویس|بش|رالف|بفرمایین|مرتبط|موندی|آنتونی|خبرنگار|اعتباری|مرور|لوگان|بنویسی|تجاری|خراش|جودی|پوش|ز|خوبیم|حرکتی|لوسیفر|زباله|ربات|دنیس|دزدید|ضروری|رسما|اونقدرا|نگم|الانش|حقیقتش|برتر|کندی|بجنبین|جیگر|خارجه|تدی|روحیه|مهره|جولی|پلیسه|ببرمش|فرنگی|آید|کیسی|ویکتوریا|پیانو|جولیت|هفتم|ریاست|دائم|فرقه|بعله|نی|منن|اینجوریه|توجهی|هردوتون|هممم|چمدون|کانگ|ذرت|نوشت|مصر|تصمیمی|بزاره|آهسته|جنگه|چهارشنبه|بجاش|جاناتان|کمربند|قدش|سپر|بارم|نقض|مدرن|بلافاصله|اخلاق|روشنش|یخورده|لولا|تعدادی|ترکش|کلیسای|پاکت|پولشو|دایی|حسن|ازین|جکی|میخوریم|شبا|مدیره|اوردی|مطابقت|جستجوی|جاذبه|استوارت|مرلین|افتضاحه|بشکه|میگفتن|شیوه|آل|اسمتون|نیو|بنی|لورنزو|چشمت|افزار|ماشینی|راهمون|مردونه|اردک|بوق|دیره|تارا|تاسف|لوری|جبار|اصول|برچسب|اوناهاش|مجدد|حماقت|الله|فهرست|پره|لپ|محشره|زنجیره|کنجکاو|شامپاین|ابتدا|بنگ|ترانه|پاهاش|عبارت|گذروندم|ناپذیر|همراهش|تلفنت|همراهم|سپری|خیریه|پوله|رضای|دستا|شغلی|مخ|رومی|تعهد|نقاط|رضایت|حسادت|بشقاب|راسل|فیلمی|آمار|پیشنهادی|ارتباطات|مسکن|بخر|گهی|تروریستی|صمیمی|کا|بدونین|تاخیر|سوالات|شرح|چشمه|ندم|نرفت|بپا|بدتره|کیلو|تلاشم|کمیته|مشخصات|آمدی|ایان|یتیم|کرک|معنیه|شورا|خودشونو|کوره|شکی|شپرد|دریای|جبهه|خدایی|معکوس|قراری|پاکستان|آگاه|گوزن|دربار|تیمی|گاس|کادو|دسر|حاصل|ایمی|گردون|بستم|دهان|حقیقی|مچ|شرت|میمونیم|وارث|دارویی|بعدازظهر|لاغر|امپراطوری|باک|آزادش|کالیفرنیا|ساحره|سالت|دستتون|کارگردان|بجنگم|آلبوم|عطر|مادرتون|تخمی|موقعیتی|مایلز|درضمن|مغزم|بحال|رعد|کارسون|دستکش|کدام|مارج|میتونستیم|رسد|سالاد|اصطلاح|کونم|نیزه|خوابی|سد|وقتمون|مشکلش|میذاریم|شعبده|افغانستان|بازسازی|زودباشین|فرستادی|برداشتن|نیومدی|مکزیکی|بمیرن|ابله|جاهایی|نپرس|حداکثر|تغییرات|جدیدت|خوابش|برخی|توت|خاتمه|بدهکار|قوه|برگردونی|راهنما|اچ|قسمتش|زدنت|دورگه|مردگان|دیوونگیه|میرسن|پاسپورت|ایالتی|حساسیت|راهو|تصرف|نمیبینی|مرخص|میگردن|زوم|همشونو|گیرن|لیسا|کنندست|بندازن|جاها|برسونی|صلاح|اختلاف|فن|شارژ|بندازید|املاک|التحصیل|شناخت|نوشتی|گردنت|عشقت|دومی|بمیر|دارک|اظهار|فحش|تنبل|بخار|معنا|میله|قولی|ببریمش|مورفی|نمیریم|نشستی|کامرون|اهداف|بهمین|میلیارد|تحملش|غیرقانونی|غش|جاشون|شوم|وایسین|ماساژ|بگردی|دستام|یخچال|نیگا|نگام|خبرهای|نخوره|آرایش|سند|شیاطین|شناسه|احساسش|اصن|آزاده|تکامل|گاوصندوق|اسکله|پولا|نتونسته|صبور|عینک|زندست|اخلاقی|لیام|هیل|تیز|متفاوته|اورده|عقلت|خودخواه|برشون|دویست|مختصات|خوار|نگرفتی|رقم|دوبرابر|عموی|وجودم|بشینیم|قارچ|باخبر|ژاکت|اشعه|اولویت|صداقت|خوشبختی|سفیر|ضمانت|پوسته|دارای|خودتونو|نمیشناسی|پذیرایی|راهت|رن|بینمتون|حیوان|بریز|ایتالیا|روپیه|هرجایی|هیتلر|بچگی|متاسف|بهترم|درمانش|تقاضا|تیا|میبینید|شیفت|برایه|میپرسی|زمانه|مستقل|نمیومد|پترسون|شغلت|فرکانس|پودر|گاتهام|بدزده|چسب|وینسنت|دستمو|آدمو|نمیمونه|بلندتر|کیا|برگردونیم|تیلور|تعادل|اوراق|سالگرد|ریختن|همراهت|کادی|شرمندم|کلاب|حیف|پیشخدمت|تقدیر|ارل|کارگاه|بروک|برقصم|ترافیک|تابستان|وجودت|همونیه|کما|نشنیده|جوانی|قویه|توده|پارکر|ناشناخته|باستان|مقر|العادست|خنثی|چیزیو|پارو|مسدود|بردیم|فکرت|اتهامات|میبریم|آزمون|فساد|تاک|بودنت|اقتصاد|پاهای|فورمن|ایوا|امون|ترفیع|چندش|راند|محفظه|بیشاپ|قاشق|میرسید|هکتور|پشتم|عاقل|پیدام|جلوم|ترتیبش|وب|نمیارم|متوسط|جنبه|ساکن|علوم|تغییری|دفاعی|سازه|زیبای|حرفتو|ارتشی|نکشتم|امروزه|لایه|براون|کانادا|نزنی|بارنی|شق|دخترهای|حرفها|مندی|اندام|گوسفند|گرفتنش|آلیسون|همکارم|کیری|اسامی|توصیف|چشه|کشن|شطرنج|نمیدونن|احمقا|دوستتون|یونان|نماد|جواهرات|دردناک|مخزن|غیرممکنه|پانزده|بفرستیم|دکترها|جوخه|شکلیه|ارزه|انزو|تمایل|شیمی|همبرگر|کورا|لایق|عادیه|توشه|هوپ|مرج|خرچنگ|رانی|میندازم|مواظبت|جنگجوی|دوستیم|پایینه|سیدنی|باحالی|حقیقته|جفتشون|تنت|تلویزیونی|شورشی|سنتی|خریدی|اینکارا|پچ|فین|میدیدم|جوانا|کبد|نخوردم|بتونید|عسلم|توجیه|نیفتاده|فاضلاب|بزارش|رایلی|موسی|پتی|اندرسون|خور|سلطنت|شرش|والاس|کارخانه|ذات|مورچه|قوطی|خونمون|برداریم|شوهرتون|دستورالعمل|زرنگ|عصبانیت|دستگیری|فلورانس|انجیل|برگردوندن|خاکستری|شبها|بفروشم|باله|همونجایی|رده|میذارن|هنگامی|آسونی|برقص|عنکبوت|جنون|قابلی|روهان|رویایی|مزاحمتون|تنهاش|مایا|خامه|میرسونه|سربازها|زهر|غمگین|شانسم|فامیل|کابل|میگشتم|واسشون|ازای|داغه|جوراب|لباسم|تقاطع|کوله|گرگینه|مسلما|متعجب|آرومتر|ببخشی|رسوندن|همینکارو|خوابیدم|بروز|میومدم|لیندا|جعل|پایتخت|میمیریم|ادای|ماهر|یون|اونجام|هریسون|ورزشی|واگن|سلطان|شناور|بدهکاری|سریعا|کشمت|اجتناب|تاشون|جینی|میفهمه|شغلم|تلفات|اقتصادی|بشریت|نتونیم|چنتا|اوترد|تنهات|یواشکی|مرگه|هشتاد|امپراتور|ولگرد|تق|بادی|مهربان|دونالد|شرف|جوی|چوبی|بخواه|چنگال|اجساد|ناراحته|درکش|نرفتی|پرید|رفتارت|نود|جواهر|شنیدین|افسوس|نزنه|ناله|مطبوعات|نمایشگاه|دیک|کلام|حصار|منطق|غارت|مترجمین|لامپ|طولش|دلشون|دوستمون|سوکی|وانت|عقاب|ملل|حاله|گرین|بازمانده|کای|تاریخی|خرابکاری|اینحال|محصولات|اشتراک|عالم|مانی|کرایه|مدافع|زمستون|ونسا|کمان|نجیب|قله|امضاء|زدین|رکورد|سالهاست|نمیفته|برنج|کالسکه|مجاز|میسون|ادا|مامانش|بخورش|نورا|سونگ|پالمر|بز|رنگی|ویلی|پن|هاروارد|حقوقی|مغرور|میکردند|جدیه|شلاق|ریز|حسودی|نتونستن|بریده|اسنو|راکی|ماشینه|آمادگی|پذیرش|تایی|نگهشون|رازی|مم|سرجوخه|جاستین|تکونش|کدومش|باشکوه|ترش|بابابزرگ|ابدی|ژان|والی|فرستم|لازمش|اشون|وایساده|تار|بفرستی|ملاحظه|دردت|لخته|متنفری|بترسی|کونگ|سامانتا|غر|تمدن|نمیخورم|خطه|خیالی|بشو|میزبان|آخری|برون|چتر|آدمه|خوشتیپ|الکلی|معطل|فو|کتی|ترکت|تاوان|تقویت|بارنز|بمیریم|ویر|چمن|آزادم|یهویی|تاجر|باطل|یکیش|واتسون|اشتباهات|نمیخوان|ببندید|ناخن|زر|معنایی|بیسبال|میخونی|مناسبه|نتونستیم|الانه|جوریه|بفرمائید|انا|کینه|عموت|خایه|پاپا|خانوادش|اتمام|طرفی|مهربونی|منهتن|کاندوم|کج|پسرای|قرمزه|پاتر|نمیذاره|کردنشون|لنگ|بان|واگذار|افسون|تفاهم|ننگ|پرنس|سختیه|جردن|چنان|ناوگان|آدمکش|بسیارخوب|متمرکز|حیرت|زاویه|پسرمون|همونجوری|فیونا|گیتار|استاندارد|رفع|خام|رمان|فکرو|معتقد|جوونی|جریمه|دلتون|پاکسازی|کشتنش|بخریم|پرتش|بالاترین|جوابم|کات|خوشحاله|ابراز|وقف|میمونن|کوکائین|لنس|حفره|دندان|ازون|تخصص|صحرا|صومعه|بیس|عملیاتی|حدودا|بتمن|آوردین|تونند|اینصورت|بیتس|خونتون|فالز|میشدی|قالب|زویی|باربارا|اوردن|برآورده|بهوش|بیفت|بام|رسونده|مونن|یان|حقایق|هیلی|بخصوص|هفتاد|نحوه|کر|خلیج|مهاجرت|زنیکه|فلز|آشوب|بردارید|ساختی|هواتو|قضایا|بدستش|فلوریدا|بسازی|فرش|یونانی|مبادله|رومن|دلایلی|ذوب|پال|لقب|اموال|کجاش|قابلیت|زندگیمو|سندی|زنبور|ماجرای|خورن|گوجه|گسترده|مسکو|جاه|سخن|برقصیم|آنتی|برفی|پاس|بجنگیم|شمام|غذاهای|اخه|انتهای|دفترش|میایی|اینطوره|تحلیل|گانه|تیغ|داروها|تبر|گرو|ناشی|سیزده|افرادمون|تلافی|دیوارها|رادیویی|بردارین|یافت|میخواهید|نمیاره|لینکلن|اسمشون|برجسته|جوابت|شفاف|اسپانیا|بوکس|بخشنده|موقت|آمدن|میریزه|زمزمه|پارسی|ایکس|فقیر|رعایت|الکتریکی|مشکله|واسطه|نیش|هالیوود|خطرناکی|قدردانی|اندوه|دمت|رگنار|حقم|بیوه|استقبال|خبرای|احتمالی|راهبه|فلفل|سانی|بریزم|صنعت|نباشین|میفرسته|چو|اکتبر|شلوارت|نارنجک|اشلی|کجای|مسیحی|دشمنی|رون|ذاره|فرودو|یونگ|نوری|ریتا|ننداز|وودی|خزانه|حرفاش|بدل|مادری|رژیم|چن|میخ|دکترا|اسکارلت|قورباغه|ندیدیم|وید|کامله|علاقمند|بعضیا|دزدان|خبرم|درونت|دانیل|مطلق|رفتارش|خدارو|میبرن|تأیید|زشته|تبرئه|تصویری|بم|اهنگ|قطعی|آزمایشات|سنگینی|بشنون|اونجاس|لطفأ|کشتمش|قبرستون|اعلی|مشخصا|دختران|شیک|پوشی|پاشنه|وسایلت|کمترین|ریاضی|ریموند|انعام|چشمش|گرفتیش|نشانی|الیس|روباه|روال|مادربزرگم|نمیگیره|هشتم|ضمنا|بعداز|آمادست|بدجنس|ماهیچه|مستقیما|فداکاری|اصیل|ارزیابی|جلسات|کهکشان|چشمهای|بینمون|ماجراجویی|فرزندم|ستارگان|شرور|موز|ادرار|دوتون|زدند|بگرده|هرجور|میشناسیش|سیرک|اساسا|شوخ|عاقبت|ساختار|چهارده|شهوت|شهاب|بیهوده|زمستان|فرمون|چان|مونیم|تردید|ساحلی|نوش|نشدیم|زیست|هیولای|مشروط|جعلی|تنهاست|جدول|بریتانیا|تهوع|وارن|نمیکردی|هرروز|دخل|فیزیک|میخونم|سرسخت|بزدل|جنا|سره|الایژا|بخواید|گناهان|بیارمش|فرستنده|همونجور|شفا|لای|میاین|اسکای|افشا|شنود|بهای|مریم|آشغالی|آهنی|حواسمون|استفان|سابقم|برسونیم|سردرد|گزارشات|روحم|گروهان|بشکنه|ایرلندی|بشناسم|اثرات|رسیم|گورتو|قلاب|پدرمه|بگیرند|ببوس|برنمی|فیلمبرداری|کوتاهی|اینبار|گشتی|دلاره|بفروشه|بجنبید|تلخ|اتش|گمراه|برادرزاده|ترن|رأی|پریده|یارویی|برطرف|باتری|نگهبانان|بگذرونیم|ترکم|بپرسیم|مسخرست|سبد|سوژه|سرحال|درکت|فراست|قطعات|وحشیانه|سنترال|مراحل|ئه|ردیفه|سرفه|توه|جادوگری|دیزی|آنان|شایعات|خوبش|الیسون|بدت|مهلت|نخواد|وقتتون|سحر|کلنل|دانه|جدیدترین|بردنش|میسوزه|بجنگی|چرخش|پسران|وقفه|لابد|اهرم|کالی|بهر|دهید|کریستینا|فلینت|جدیدم|قرنطینه|تکیه|کتابی|الاغ|صداشو|اورد|الف|استفراغ|ناکس|کوبا|قدیما|کودن|غیب|ترسیدن|نمیگیرم|جیل|بشینین|گذاشتمش|گردان|سیندی|نویس|ایو|وسن|خلافکار|کجاییم|سنا|اونهایی|نوجوون|عید|غریبی|پیشگویی|رایانه|باسن|میخواهیم|ببندیم|حراست|دلیله|واکسن|نمیشیم|جاسپر|تربیت|دردسری|میرفتیم|تصاحب|فرانکی|رئیست|رابی|بگذرونی|انواع|بادوم|دامن|عاشقم|بتونین|پونزده|مواظبش|پتو|جولیان|مینویسم|الهی|مدیون|بعید|حرفایی|بفرستید|قانونه|ژن|بیهوشی|تبلیغات|محشر|مقتول|دادا|شنیدید|مردای|تراشه|گرا|بارش|ترسه|جولای|صحبتی|دکتری|مبتلا|متاهل|انقد|شورت|میبرمت|همچون|بخوابیم|میخوایی|بتی|دیوونگی|کونش|زیرش|گواهینامه|عواقب|ریختم|داغونه|هدفی|توانید|مارکو|معما|سوءاستفاده|ندیدمت|رونی|هندوستان|مفت|توانند|نری|تحصیل|بهمراه|الا|شتاب|گردنم|نخواهیم|رنگش|تولدم|گلوریا|اقدامات|اتصال|مجروح|میشدن|گشنه|نورما|پخته|زئوس|ریچ|مگس|میشل|دمای|آگوست|کلفت|یکسان|موردت|ببندین|نصفش|اونجارو|گپ|فاکس|مسواک|فرزندان|باستانی|مهمانی|سرآشپز|جامون|شرافت|رویاهای|میبینن|آگهی|سرشو|رمزی|نمیکنید|نمیدیم|ضایع|تیک|نشونتون|ارزشمند|حقش|ناسا|موثر|جانب|گام|برکت|متری|گریسون|آزمایشی|نر|بیانیه|ستاد|صداها|جوره|بلنده|اسقف|لازمت|امبر|کیرم|بلوند|بانکی|سراغم|تراویس|لیگ|روانشناس|راهنمای|داروهای|تعارف|کناره|تقلبی|پورتلند|نویسی|اعزام|طراح|مردهای|اسپنسر|صداشون|کنجکاوم|خونگی|صوتی|تبعید|حیاتی|کمکشون|چاقوی|خوابگاه|چیزیش|موردی|بزرگتره|لوح|ژنتیکی|بخیه|تنه|مکانی|وایسی|خودشم|احساساتت|کروز|میشوند|بودمش|دزدکی|بیکار|جیکوب|پائول|رادار|دوقلو|فرمول|ردیاب|لیزی|خرم|سوپرمن|نمیان|داخله|نمیدونست|نانسی|مرگبار|دریک|رفتاری|گوی|اقرار|مهمیه|درختان|قضایی|گواهی|معلق|اجرایی|اعصابم|فشارش|جاز|زندانه|عمارت|هوک|شکستش|دیل|هردوشون|میدهد|آبنبات|تلوزیون|نکردین|جنبش|برقی|لباسش|روانپزشک|تان|جنرال|توئم|مرگم|تنگه|میخرم|نمیتونستی|میسازه|داش|استراتژی|نوامبر|هانت|روشی|خواستین|طولانیه|مفهومه|خطاب|کمر|ریدم|خودمونه|لعنتیت|تبلیغ|توبی|شرطی|تماشای|تلفنم|تنم|زندگیشون|مینی|گشنمه|دانشمندان|عصبانیه|پدری|خنگ|موریس|نامرئی|شاعر|میرفتی|پرسیدن|برقصی|حروف|ماریان|بخاطره|هارپر|انتظارش|منظم|استلا|براى|هوی|مگ|آباد|راهیه|شجاعانه|حرارت|بفرستش|بسکتبال|بوقلمون|میزاری|مریخ|وسایلم|الیوت|بومی|حالشو|دبی|آفتابی|سنگی|غصه|کشورم|انجا|محاسبه|طعنه|وقوع|فرضیه|هورا|نخواهند|نزنم|میگرفت|مشکی|بخوابید|دیرم|پت|اذیتم|دری|مستعار|استیک|دهلی|آدامس|النا|بگیریدش|چش|بجنگه|نرسه|زنانه|مصمم|تریسی|تروی|جمعی|ورم|تلفنش|اسکاتی|محاله|هرگونه|وایسید|ببینند|کلاغ|رزمی|بزرگتری|کوچکترین|لستر|گنجینه|براوو|فاز|قانونیه|تفکر|چونه|شنل|باج|صداتون|مذهب|کریستوفر|میشناختم|صابون|جست|مضطرب|لنی|تعقیبش|صفت|شبح|کشوری|موجودی|نامزدی|رهبران|سوسک|منافع|ادبی|سپرده|گراهام|مخابره|اماندا|فلسفه|کدومتون|پوشیدن|ریکی|نقاش|طبل|یکیه|بفرستین|نیکول|منتظرن|بودا|لونه|نظیر|شنید|ملاقاتش|مدته|شباهت|زننده|نباشن|اینده|ناراحتت|مداخله|هلمز|سعید|زیباترین|بگیرینش|داشتنیه|زی|دعوتش|ضعیفه|بیسیم|باس|قصاب|کنترله|ببخشه|پدربزرگم|تمیزش|بدر|شکمش|سزاوار|لنگر|بالش|چربی|نزنید|غده|گشتیم|کامپیوتری|سربازا|جانم|ارزشه|سپاه|چکمه|خاصه|پایانی|نوزاد|دستکاری|خشکی|شخصیه|تفنگدار|چندبار|تنهامون|برنارد|مزخرفی|آبراهام|محروم|ببریدش|دردم|سونیا|قاتله|تعلیم|خره|جانشین|تشنج|خوریم|رندی|نگهبانا|مودب|گستاخ|خبرش|راسته|خواه|وقتیه|ازاد|گذر|سانتا|خو|جرقه|مایکی|اوو|نمیترسم|فیشر|سلیقه|بوید|کپسول|داناوان|بروکلین|مشکلاتی|برادری|دستاش|مسافرخونه|لامصب|اولا|ازدست|بنوش|کان|پیرزن|سمتش|همدردی|اگرم|میگرفتم|منع|برسونمت|حوادث|لاتین|خوشکل|جلیقه|جلویی|قبض|میترسه|ریچی|پولمو|پوپ|پلیسها|بینمش|کاروان|روستایی|سازنده|دستمزد|خوشحالیم|پورتر|سپاسگزارم|شیلا|بزنند|قفله|کورت|سوپرایز|اتم|بلوط|نکردنیه|جونیور|خریدن|سانگ|شرمن|خوند|پنجشنبه|دانکن|جنیفر|امضاش|رویه|بچسب|اتمی|نقاب|دعوای|دوسته|فلیسیتی|محدودیت|توضیحی|دالاس|موم|مجبوره|بازدید|دانشجو|کویین|دوشون|اشتیاق|مردند|شکستم|قدرتت|میشناسیم|دوستمه|آدمهایی|حریف|رقصیدن|بنویسه|صدف|حاجی|ضربت|رئیسم|سواحل|استریت|بمبئی|میزدیم|همونقدر|جدیدش|گاییدمت|نگفتن|هدفش|جنین|میدادن|میچ|چیست|بشنویم|احساساتم|لورن|تخریب|تعجبی|جائی|تپش|ریزه|شدنت|وندی|اکس|وفق|عملکرد|گابریل|جاشوا|بغلش|عوارض|معروفه|درمانگاه|ناتالی|کلینیک|زنونه|توقیف|انسانه|بلیک|اضطراب|آشغالا|بورن|قورت|فطرت|پز|زدید|هنرپیشه|مطمئنید|رفیقت|رسونه|اونجور|سالهای|جونگ|زیرا|وطن|کیفیت|احاطه|چشمک|برتری|کوچولوت|دخترمون|هاس|انداختیم|جاتون|بودنه|نقشی|نم|جرئت|سوختن|معاینه|رخت|الگو|شوی|تدارکات|سرکوب|رسوندم|کشاورز|بیداری|آوردنش|مختلفی|پیغامی|میرا|عضله|یخی|دردش|سواره|فتح|ریختی|کاشکی|لیس|رقیب|برمیدارم|هانتر|قویتر|رجینا|عبادت|سیمپسون|اسرائیل|استثنایی|سنگینه|کاتولیک|راحتم|ستایش|دوستانم|گیم|دانشجوی|سقط|قاره|گرنه|شوید|اجتماع|تاس|باروت|بگردین|کردنم|شانسه|سیصد|پوچ|بابانوئل|افتخاری|سوارش|ورا|بوث|همیم|زا|بکا|انگشتت|نگاهت|همکارت|پستی|آری|باخت|گندی|چجوریه|آیریس|رینگ|گلوش|دلفین|حسین|حراج|پیرس|تکان|ببرینش|گوشش|تختت|عکسی|ویدیو|داداشم|زنهای|شعاع|سرپرستی|تلفظ|لکسی|حسابش|انتشار|کلم|کنایه|التماست|موضوعی|بشینه|سومی|ولف|خوشامد|سون|کلاسیک|داداشت|مقدم|جالبیه|منتظرته|افسردگی|فهمیدین|ندرت|مطابق|تینا|اسمتو|گناهه|دفترت|کرولاین|جدایی|درونش|اعتیاد|میچل|سرهم|سابقت|نمیزارم|سیلی|قرون|وضعیتی|لغت|بخشید|خطور|کمرون|کمین|اسپری|همدست|واژه|شعبه|مجهز|صاحبش|ثبات|جاری|کالبد|میکشیم|هفده|متنفرن|دیویس|جفری|نفهمیدی|تکمیل|لورل|موندیم|کارتل|جابه|کابین|ترسوندی|اسکی|سگم|خواستگاری|قیمتش|جوهر|بریزه|بمباران|غیبش|خیلى|میکردین|غیبت|الک|میخورد|پیری|آزادانه|خیابونا|وجودش|طفره|حومه|حالمو|آشغاله|واقعآ|ولشون|دوتامون|میشناسمش|متحرک|گرونه|گردونه|نگرفت|نذاشتم|میزنید|خوانده|ادغام|میفهمیم|انسانیت|وضعش|ووو|برپا|ببندش|واحدها|خیابونی|نوشیدن|پوشه|رسی|واقعن|گوگل|بون|بلو|کیفم|زبونت|قند|خودشان|نوح|بستی|لباسی|سرپیچی|آنکه|لاشی|عضوی|دستپاچه|اومدند|قطعش|لباسهای|پشتیبان|بلندی|لینا|زندگیتو|هجوم|لیاقتش|پسربچه|پرتقال|دستها|منتها|پولها|دونات|ناقص|بولینگ|ملاقاتی|بخدا|ترنر|رکس|عقده|شانه|فی|قوم|وکیلم|دوتاشون|مرض|واقعأ|فروختم|عمد|سگها|جم|سوسیس|گناهی|دزده|آنقدر|باختی|میارمش|نکشته|آسونتر|پامو|پسرمه|جنت|اسیب|جادوگرا|شلوارم|کشورمون|عتیقه|پاچه|ربوده|برمیگردن|چرند|کاردینال|میخاد|بازیگری|متروکه|پوستش|حداقلش|هدفت|آواتار|نیتن|منصرف|چانگ|نهنگ|انی|خوشگلم|ودکا|آندره|بجنگ|اطاق|چى|رسلر|آموزشی|تندتر|سیمون|هربار|بپرسه|برگردوند|بخند|درآوردن|میزنین|بگیرمش|ویژگی|گرنت|هریس|ذرات|رفتین|کوچکی|پ|خونشون|واقعیش|اسکایلر|انگاری|ندیدین|هاوایی|اداری|باورنکردنیه|نمیذاری|سرشار|راجبه|کمیسیون|رومئو|حقیقتو|خواهان|درازی|حریم|سالواتوره|طرفش|لیدیا|کاترینا|مهندسی|نمیدونستی|بشند|واقعه|مراجعه|نمایشی|مصیبت|وصیت|دعوتت|پهن|نگهت|بدرود|بفهم|دیدنم|بفروشی|لایحه|جاییکه|سبزه|آبه|نذاشتی|سوزه|شناختی|مارس|خواندن|وضوح|بگردن|آرمان|میزدن|دربیاری|سایز|ماسه|بخوابین|زغال|دورو|روزیه|پورن|شورای|میداری|اتفاقیه|واردش|یکیو|درونم|نهم|بفرستن|پدرو|معجون|راکت|میشند|خستگی|پاها|تولدش|تفنگت|کوک|تهمت|اسکوبار|مستحق|اى|نبودند|پدرمون|بکنند|اینچ|جانبی|دانید|خواستار|خانمان|بیرونی|جد|سگی|پرس|پادزهر|مروارید|جونور|داستانت|رژه|بشدت|ملوان|شات|صبحه|روزگار|پروردگار|قاچاقچی|منطقیه|لنیستر|دربرابر|فرصتش|غسل|دا|شارون|اطرافت|عه|اشنا|کچل|مبنی|روحانی|ساختیم|حاکم|توبه|جاودانه|هاتونو|اممم|پروتکل|ارزششو|میترسیدم|هانس|هارت|کوری|صورتحساب|بپره|میلاد|میتونند|سنجاب|بدنه|حتا|تایمز|سرنخی|درحالی|کالینز|راهول|لوئیز|تختخواب|رامون|حیله|تدریس|خیالش|پنگوئن|جلومو|فاستر|بگیریش|اونیه|کمونیست|بهترینه|ساشا|شونو|رحمت|چیزیم|ببنده|دائمی|دماغت|رهاش|هایش|دزموند|نگار|هیوز|جوونه|ندیم|دفنش|گذاشتین|دب|سرته|نشن|تاکر|شویی|نمیگیری|شیره|هیون|گیرمون|بهداشت|انگل|ارابه|دستهای|ملاقاتتون|اطلاعت|والدینم|لوکا|بشناسه|مسأله|لباسای|تنیس|وصله|تماسی|درمیاد|چسبیده|پلاستیک|ردی|دسامبر|شوروی|بکی|آشناست|پخت|مردمش|بدشانسی|زشتی|کریستال|بویی|شکلاتی|تفریحی|همینجور|ناامیدی|اتاقه|ربایی|نذاشته|لارا|حرفشو|نجاتشون|ف|مساوی|ایراد|کارلا|کارات|پدرمو|پاکش|اتون|فرانکلین|نوازنده|پرست|روستای|چرنده|میا|رابطمون|جنابعالی|نولان|عنصر|روبی|پلیسم|دستته|باغچه|نخوای|جانگ|انتظاری|لئون|خفاش|شدیدی|نیوجرسی|شدیدا|پشه|چشام|مخمصه|طمع|ویلا|پخشش|احمد|جلد|پاکه|نمیاری|اونقدری|استنلی|نمیخواستی|بسازن|میدونستن|توشون|ربع|مضنون|ببریش|ارمغان|بپرم|نیمی|نعمت|بجا|پذیرفته|برهنه|ماهم|بدنبال|سیسکو|تشریفات|ناک|ویلیامز|رمی|گوشواره|قائلم|کشونده|اونقدرها|دیروقت|جنگنده|گذرگاه|بخشیده|کریستی|دوسال|فولاد|آلود|ماندن|دویدن|دعای|بردند|چل|کاکا|خواهران|صب|دنبالتون|بینن|زلزله|میشناسید|پوکر|استخراج|تعظیم|فرمانروایی|ذکر|ضروریه|اسپرم|دیلان|بدمش|میومدی|موعظه|گشاد|عملا|مونت|هاکی|خواستند|ازدواجمون|درز|عصب|تخفیف|بنفش|کماندار|فانوس|گوریه|مونا|بستر|احتمالات|نکردید|بیفتی|پسرمو|شکوفه|اردو|هیچکاری|سنگر|مودبانه|ایشان|تحقیقاتی|میخندی|ثابتش|انتخابش|پوشیدم|روزت|کشتیش|آپریل|برنگشته|ماموران|واسا|دوستامون|اونشب|محتاط|جذابی|خبرچین|بشناسی|ژوئن|اسید|نرخ|هیچکدومشون|دربیار|موضع|پیراهن|نازک|عوضیه|نگرانه|درسی|فورت|دستگیرت|فروخت|مادرشون|فروختن|سنج|دستبرد|غریزه|فهمیم|پلنگ|کلمبیا|حباب|پسند|آگاهی|دخترمه|سربازهای|دونا|میزاره|خودی|چرب|لشکر|استرید|خودمان|اوضاعت|شلی|جوردن|ایرانی|پیدامون|نویسم|قدمی|تقلا|زایمان|زدنش|پراکنده|یافتن|هجده|بایستید|ژنراتور|تئو|برندون|دونگ|لعنتش|قبال|گردونیم|توئی|شکستی|سرجاش|کوزه|شعار|بغلت|نرمال|عکسش|پشته|نمیفهمه|بریزی|دستوره|استو|حشرات|آذوقه|خاکی|فهم|بکشیش|بوته|یار|ولنتاین|دینا|نمیخوری|قهرمانان|درنظر|نفست|شناسمش|کثیفی|شانست|سیل|اهالی|چیپ|کاناپه|جولز|جاشو|شهرو|فضولی|لنگرگاه|چ|پک|آپارتمانش|خرت|داگلاس|خبرها|تشکیلات|صرفه|بعدم|فلزی|آنلاین|بورس|حامی|اسکیتر|ویجی|میراندا|خواستید|مدتها|سرپا|کازینو|دکتره|هایه|کانجی|آرومی|امضای|مادرمه|هنرهای|جراحت|دونفر|ویتنام|گلها|حاظر|ظالم|اونهاست|حواسشون|نرسید|اونام|صاعقه|خطی|قسر|نخوردی|سیاهه|اشراف|آژیر|نیکیتا|رودی|زیرزمینی|چیزیت|رنگین|میشناسمت|مرزی|هواپیمایی|ویدئو|افتد|ملافه|لوتر|محفل|روزای|بیگ|حافظ|اخراجش|مایلم|درنده|پرستاری|شروعش|اوووه|راگنار|تلاشت|ل|عکاس|دلتا|کلویی|خوایی|بینیش|استودیو|متوجهی|تمامش|دانته|نمیگن|تعدادشون|زنند|جانور|متل|اولم|امنی|بگذرونه|امد|یجور|بنشینید|پیگیری|گرسنمه|سباستین|اخراجت|پوستت|مهار|شکمت|جه|جابجایی|ادعای|بدنی|یدونه|مایی|پیج|وایسادی|دربیارم|میشناسین|بپیچ|فنگ|باختم|آتلانتا|دونسته|هیولایی|منفعت|درونی|اعتصاب|بشنو|کارمن|گندم|میراث|هابز|اتان|درحالیکه|لعنتیه|درهای|کشورهای|عصبانیم|جدیدمون|پسرهای|همانند|برادرمه|بکستر|نریم|مداد|شاهدخت|دیمین|دستشه|ایپ|بایگانی|دراکولا|اتو|ترحم|زیرکانه|تکنیک|درآورد|نکردند|ومن|میدونستیم|شدنی|تغییرش|گرت|مهاجم|هادسون|شیخ|سروصدا|میخوابم|گیلبرت|ج|بگردید|سرخپوست|برایم|مداوم|شکمم|جول|بدک|چطورن|نمیداد|غلطه|تاون|دهی|مستند|رول|همونجاست|والدینش|اوایل|آمریکای|بادبان|لارنس|تائید|تختش|کرن|برتون|پرفسور|دخترونه|یکدیگر|برونو|تماشاگر|رفتنت|ویک|بگا|موهبت|ارضا|ازینجا|اخراجی|دیگو|بپوشه|نازه|بودنم|زین|معالجه|پلی|خانما|نظرات|باریه|مهربونه|شتر|ساموئل|خداروشکر|صلاحیت|ایمن|برنمیاد|اختصاص|خودتونه|میکردید|فرقش|نخوام|تجزیه|نمایشنامه|ویرجینیا|سرعتش|احساست|کندن|بپرسید|ساختگی|راجرز|رزی|عکسا|اوت|هارد|هوگو|فشنگ|برنگرد|صددرصد|لاشه|ابریشم|لجن|هیکل|التحصیلی|گذروندن|محافظه|طاعون|ارون|آوردید|ماچ|مسلط|بستری|بغیر|آرک|درکار|میشنوه|گذرونی|جنگیم|میکشید|موافقی|میبینین|هس|شغلش|التهاب|وسکس|ملاقاتت|قید|رسوندی|کشتش|جاشه|باورنکردنی|کتابت|سیاهی|غیرعادی|وارده|نمیخواین|مردمو|ایستادم|کنندگان|سرعتی|کوچولوم|عقلتو|یورو|کیلومتری|حاضرن|نتونن|روث|والدینت|جلوتو|خوشمون|احمقانست|میتواند|اسکیت|تورم|مادرمون|بلی|سبزیجات|گان|ترنت|ذوق|دماغم|وکالت|چندتایی|شکن|برادرتون|میداریم|اونکه|عوامل|بازپرس|تاثیری|تانگ|میستیک|رندال|دوز|همسن|امانه|اسمه|فرزندی|شربت|فوریه|دارمت|کرو|لنگه|ترو|لقمه|مغناطیسی|نیروها|امکانات|زمونه|منهم|هروئین|بریدن|نارنجی|گای|ورشکسته|شوخیه|سفره|تقلید|کلیدی|جمال|بازنشستگی|مردمم|مردمت|دردناکه|نباشیم|سوالم|بساز|بخونیم|بوک|پنبه|یادشون|عقلش|لال|بامن|نزنیم|روزم|استرالیا|نمیکنند|اجداد|برمت|مادربزرگت|درخواستی|محقق|اصابت|کریکسوس|درآورده|چپی|فهمیدید|ندین|میندازیم|سوک|فیلمنامه|هپی|پدرته|حالتو|گیرنده|قوت|پاندا|چپت|ابدا|حساسه|تسویه|دانمارکی|درآوردم|سایر|خیالت|فعلی|شاش|مردمان|آخرالزمان|انگشتر|کمتری|درهم|ترتیبشو|دکترم|گیتا|دویل|پسرک|بخواهی|آمدم|زندگیتون|هورمون|آرین|تاش|ششش|آوردمش|استیسی|یادتونه|خستم|مارا|دزدیدم|باارزش|گورت|فراموشی|احساسم|نشونمون|تندی|بررسیش|بعهده|آوردند|یادگاری|لابی|هونگ|ساقدوش|کاراش|میرسونم|رند|دیوانگی|میزنند|هاشونو|جانت|وصلش|آلودگی|پریم|کاپتان|پلاستیکی|شبو|همجنسگرا|خلع|مدارس|آلترا|خرابی|وانگ|روبروی|هرطور|ممه|دیواره|جلوشونو|جولین|ردیفش|بینشون|نئشه|انگشتش|اینجایید|بیفتیم|مبهم|سلسله|معاملات|کودکی|جوابشو|سرود|نشونشون|چطورین|زیردریایی|باردار|سودی|ارین|کربن|بدترش|چشمی|حرفتون|کتابم|منفیه|ذاری|نمای|اجاق|خندیدن|رسوایی|بیخود|منظورمو|پیشمون|سانسا|پولتو|نشیم|ورشکست|منجمد|برویلز|اینترنتی|فرسته|تصمیمش|حرکته|بیشترش|خانمی|ظلم|مدی|هیتمن|وثیقه|پروسه|مزایده|تائه|دیوان|آمادم|عناصر|تفاوتی|آیند|وسواس|میذاشتم|عشقش|دستاتون|مامورین|پستون|میندازن|بسمت|عمدا|ناخواسته|هولدن|متعهد|پنهون|قیچی|لوبیا|طریقی|دستشو|درام|نیاوردم|شخصیتی|استدلال|ویتامین|میشده|مقبره|اشخاص|جوانان|کاهن|اذیتش|بلاک|بنوشیم|رحمانه|غیرممکن|داک|خجالتی|مسافران|بدهکاره|افسران|اخراجم|کراوات|کراولی|برندا|پسرته|بدند|میکروفون|چیزش|آرنولد|اغراق|کارهات|مادرمو|هرشب|کاسبی|سامر|بخونش|شاهدی|اژدهای|کوتاهه|چیپس|گیلاس|سرگردان|هلی|صفحات|اپل|معصوم|پرسنل|مرجع|جماعت|وقتمو|کیب|یونیفرم|هماهنگی|بیدارم|رضا|نگاهم|اشفنی|دفع|ملیسا|مختصر|نخوری|نلسون|پرو|ایزی|توکیو|کاکاسیاه|اجباری|لویس|اوله|آرومه|میشناسن|حالمون|بشکنم|زودباشید|پیشروی|استر|دروغگوی|رویاها|هدفمون|یکدفعه|راستت|بدا|استقلال|پرتی|گفتگوی|سلاحی|پذیری|برگردونده|ترکیبی|آشتی|جوابمو|میترسن|طرفم|کبوتر|گرمای|نشید|کلود|تختم|کنراد|فروشه|بنابر|بخوبی|اکو|غذات|لارل|چرندیات|مات|انعطاف|نادر|سواله|آنرا|استعدادی|پیاز|فلین|دریل|قدمت|دیدگاه|میدیدی|ادما|بیماران|حسابدار|ظالمانه|ویرایش|کالا|مقررات|مدارکی|تجسس|پیامک|کنجکاوی|هیولاها|وظایف|اسد|میچرخه|سوان|ولر|حاملگی|حقیقتا|اعتقادی|آتشین|خشمگین|کلوین|پیشتون|آدالیند|برقصه|پهلو|استنیس|درگاه|لکس|هلو|ماما|تاریخچه|دزدها|آدرسش|خریدار|مونو|ریل|قلابی|نبات|فرنک|آلی|سعیمو|معتبر|ترسید|زبانان|پازل|سربازی|قولم|پریش|اسطوره|میسن|پنتاگون|بالکن|شیفته|تقاص|کالین|حامل|یابی|جونشون|ظهور|بشورم|چیکاره|بگویم|جکس|نمیکنین|پذیره|نیازه|خواهرزاده|برنت|دلربا|شلبی|تس|رمانتیک|هدفم|شنوه|موضوعات|شری|ساندرا|وینی|شویم|تاسیسات|عصا|شاهکار|فرعون|تصویب|وقایع|تئودور|مخالفم|مسلحانه|پیرهن|کشمش|روانشناسی|بکشند|خودتان|افتخارمه|ادگار|دخترو|ناکجا|طرفا|میانه|شرک|زدمش|رخنه|فریبنده|چیش|مدیونم|تشییع|بپری|گاوچرون|جنگید|وایسم|سا|کشیدیم|فروختی|لینک|ماساچوست|تعویض|امیدواریم|شجاعی|سفیده|نزنین|پارس|سفیدپوست|بلوغ|جینا|حلی|تسلیت|سیگاری|نرده|تکلیف|سلطه|حقی|فاسکو|نوئل|روشه|طلبی|تورن|پوارو|میدارن|کوپتر|بیاریش|پروتئین|گذاشتند|ناجی|عجیبیه|فهمن|امتحانی|خمیر|کارهاش|میشدیم|بیشترشون|بیخودی|میک|کبیر|نمایشه|برگذار|بیوتیک|نیای|جمعش|مارکس|کلاری|نامزدم|قدرتم|زنگوله|نخواست|پلک|مربع|دایانا|تصفیه|کلت|اوا|داوطلبانه|خیل|سعیم|ننوشته|هضم|بیدارش|شاپ|پدرشون|سردخونه|امانی|پنهانی|مردانه|ترومن|متصدی|مدعی|رهایی|نبرده|سامورایی|خداوندا|فانی|سرنگ|تدارک|شکرت|کلاهبرداری|دیکی|پوستی|حسابت|آخره|عقلم|ناو|نشستیم|اووم|نپرسیدم|پدربزرگت|روشنی|شمار|دشوار|اتومبیل|توانست|کسخل|ویران|دما|استراحتی|واوو|معادله|مرسدس|تامپسون|نکشید|سپاسگذارم|جدای|سانت|تصمیمات|خونوادم|آواره|توروخدا|حالیت|باتیاتوس|خوراکی|کدو|بدنشون|پم|یورک|شدش|بیدارت|مخفیش|ابرها|صندوقچه|مشخصی|جسارت|آکادمی|مردانی|الگوی|النور|گالری|بازو|پوستم|بلیت|توزیع|مخت|شرارت|شکافی|شاهین|گایوس|مردک|لمسش|میشینم|مفقود|تهویه|اطرافش|جنگم|گیاهان|جرارد|آوردیش|بلوف|فینال|دارسی|مادرتو|مارلی|باورتون|گذرونده|درختا|مزدور|ساعات|داور|بیابون|پیامبر|مفصل|میبینمش|پیامی|موردشون|دارت|رجب|آزادت|نزدیکم|اوون|باکتری|بخونن|تعطیله|مل|پدره|غذاها|میبرد|برنگشت|راجا|نزدیکترین|سل|کلانتری|مسیری|ببخشم|رافائل|جفرسون|هوشیار|خدمتتون|انتخاباتی|صدراعظم|شناسید|رقصنده|کرت|شهرهای|مجبورشون|ژله|دادخواست|گرفتگی|شال|اعضا|نکشه|پورت|دکر|آهنگی|سربازای|کشورت|درشون|ببینش|غیره|کفایت|مخارج|هالو|آنتون|مشارکت|چیزیکه|دربیاره|لویی|دانشگاهی|پدرتو|بشاشم|تخیلی|سئول|بدهید|حقت|دهیم|ممنونیم|شناسیش|جونمو|اومدنت|یادمون|کوچکتر|نمیوفته|سؤالی|جوب|مدفوع|تابلوی|شیرجه|بزارن|شدنم|آسیایی|آنجلی|دستمه|جوناس|پوزش|دروغی|نمیشناسه|چز|بچرخون|نزدیکش|کاریم|فرستادیم|گنبد|میلیونها|گچ|اسلام|میزاریم|میخواهد|شناسیم|ژانویه|شخصه|چاشنی|دلسوزی|کلارا|پونصد|جنایتکار|خطرات|اورژانسی|چرچ|عمده|فیلمهای|الکترونیکی|آپولو|آکسفورد|لحن|مردیه|آزمایشگاهی|وتو|افق|آدامز|خانگی|کید|بدهم|بجنگن|دوستانت|ضامن|آدری|کشاورزی|میفرستن|باکس|عرب|کتابهای|نقشت|بازیت|سازگار|هولمز|زند|المپیک|ندار|ذارن|کارآموز|نداشتند|ببرند|حرامزاده|گلوی|منتظرتون|سالانه|تدفین|مچکرم|توفان|بحرانی|احوال|انتها|طلای|کریشنا|تلاشمون|نمیشنوم|جناح|لئوناردو|پایی|ببرشون|خونین|درخشش|نمیبینه|بنجامین|صنعتی|پرندگان|نادرست|جلق|کمرم|بیضه|شعور|عزت|انتقاد|برگزیده|بدنام|پرسش|صدر|خوبین|دیرمون|ارتقا|شریف|بماند|آدمیه|کوچیکت|گذرنامه|هکر|بدزدم|اخرش|کانی|اربابان|چیزم|نشیمن|لانا|ناخودآگاه|سیاتل|توضیحش|انتظارشو|اپرا|مفتخر|پریدن|عازم|کریکت|میبرمش|شکننده|جنگجویان|نگاشون|بطرف|عاطفی|وزنش|شرکتی|فلورا|فامیلی|دایان|ماس|صداهای|کشش|ابتدایی|ازینکه|گویند|کلیدها|اسکورت|همواره|کاملی|اجبار|قاب|دادنه|خشاب|پدرخوانده|بینین|رقصه|سفری|هیج|استثنا|رسن|ضعیفی|لاستیک|آموزان|سلولی|ندونم|مهربانی|کمتره|آبشار|چیا|گلو|اعلان|بربیاد|دعوتنامه|شکستگی|خبرت|فشرده|سادست|کارام|پیشرفتی|لباسات|رفتید|مجذوب|مسمومیت|بادام|صنایع|گلد|خریه|تصورات|موری|داستانه|میفرستیم|جداگانه|شهامت|فشاری|سروکله|هول|اینقد|نش|همینطورم|مسن|اونهم|نوازش|آرامی|گران|سابقش|تصمیمت|آمدین|روزگاری|هیات|سوپرگرل|بذارمش|بگذرون|تلاشمو|آپارتمانم|آداب|اموزش|سمیر|ایستاد|مقدمه|بینگو|گویا|نیومدیم|گرفتیمش|میدادیم|گیرد|فریزر|پاییز|دیوارهای|رجی|برگر|زار|دیرتر|لباساتو|نقلیه|اسپنس|مارسی|بریزیم|زو|عطا|گزارشگر|کستل|میفهمن|کانون|برمیداره|برسونن|میتونسته|یاغی|اطلاعی|رسوم|بیمارستانه|محرک|قدری|طوریه|شکنی|خاصیت|وسائل|بردش|سرکش|انفرادی|مادره|آمیزه|افتتاحیه|فلک|یوگا|ندونه|مریضم|رابینسون|لایونل|فلان|بازهم|درمیاره|قیافت|سیخ|نفرات|همینجام|گیاهی|اخاذی|اروپایی|نیازمند|پشم|پایدار|بسوزه|اونکار|میخوابه|متقاعدش|نورث|جیبت|اسکاتلندی|معدنی|شانسمون|کوفته|نذاشت|دشت|السا|مراتب|اینجایین|ناظر|جونتو|اوضاعش|تنفسی|یادبود|اجراش|بوریس|زندگیشو|مارتینز|محاسبات|باطری|خونوادت|جیبم|معناست|پرم|ببوسی|حاوی|ناسو|آشامی|دلیلیه|سرپوش|بدزدی|فلچر|حسود|رفیقم|برسید|نجاتمون|پشیمونی|اگنس|ناجوره|دادش|آت|سیبل|وایسادم|محبوبم|تلگراف|مسلسل|مافوق|تعقیبم|شنیدنش|دخترمو|نخود|گرفتش|اراذل|سنش|نفرن|متاسفی|امثال|مستم|دشمنت|جورجیا|رایگان|فضانورد|دراومده|مسافت|ایکاش|گرمی|اظهارات|خیالم|آسان|نوکر|زیادم|رستگاری|ماهیت|بیفتم|ترسونه|هارلی|متقلب|وینترفل|زوئی|استوار|ژست|عکسها|آجر|علیاحضرت|ایستادی|سپاس|تعمیرش|بگذارم|میخوردم|میهن|توضیحات|توانی|لرزش|قفلش|شا|امده|لاکی|متعجبم|یارد|زنگی|تظاهرات|برنمیگرده|پوشک|دماغش|پادشاهان|جذابیت|خواند|لوید|فقر|سرگروهبان|کونتو|دعوتم|اوک|آفریقایی|پیشنهادت|بهترینی|منتخب|واشنگتون|رفقای|بدشون|متوجهش|گازت|ورقه|ناسلامتی|مثلث|نمیخام|میتونستن|رفتنم|قایمش|خروس|آلکس|پیوسته|خدمتم|محکمه|گندت|دژ|ویکرام|انگور|کیتلین|اهانت|لیزر|جونشو|برمیام|افت|سکسیه|مجنون|بترسم|واین|میشینه|بکشیمش|لهستان|کثیفه|متجاوز|خالق|کشیم|کمیاب|بترسونه|ترسن|کیفت|اقبال|جرمه|برکارد|فهمیدنش|ظاهرش|سارق|نخورید|معمولیه|بستیم|دموکراسی|فرانسیسکو|نسبتا|بیارینش|تبلیغاتی|وضعیتش|نمیبره|معتقده|مورده|گذروندیم|نیاوردی|سطحی|آریزونا|بالقوه|طرد|استعاره|متقابل|ازدواجم|سرمو|تورا|حجم|ازاش|کنترلم|هود|واقعیم|مردیت|موقتی|وینس|مکعب|میزه|خیمه|فنجان|همینقدر|مسیو|زارا|بوچ|لباسا|سردسته|تنهای|ریون|پشمالو|رال|میسازیم|بغلی|توانیم|چال|کاپوا|خوزه|پاپی|وگا|اقایون|خانومه|شهرم|صعود|تلاشی|چراغها|بونز|بگیریمش|بیاریمش|عضلات|دراین|اکشن|شیلد|دونستیم|تجویز|باعثش|وقتتو|محکمی|فارست|میباشد|کولی|لوسیا|لاری|فراموشت|اونروز|گشته|نبر|بازداشتگاه|اشام|انجامشون|راده|بچم|مجردی|چستر|احساساتش|میترسونه|گراز|بخوابن|وسایلش|میشکنه|میگشت|ناپلئون|بزور|موس|کوچولویی|نگات|کافر|شناختن|آنجل|جافری|شهرمون|فیلادلفیا|کیرت|موانع|تیمارستان|لباستو|رونالد|مقدسه|عظمت|بریتانیایی|گازش|نفعته|تمرینات|بدهد|شلوارش|ساحر|موهاتو|دارش|هاى|مارچ|مینویسی|ببینمشون|چیزارو|کنون|دیگ|ایستادن|کاریو|دبرا|مخفیگاه|جورش|رازه|آف|کتابا|قربانیان|بردمش|تابستونی|تهدیدی|نفسم|مهمتره|دهاتی|دادرسی|بکنش|دخترته|طرفت|آشپزخانه|قدرتمندی|لطیف|بشکن|قاتلی|چول|دونند|شسته|ممتاز|میخره|براق|اوی|فر|کاراته|مبارکه|نخوابیدم|بدهند|سلولهای|تحویلش|ترمیم|نایت|منقرض|حک|مدیچی|تصحیح|رازهای|بردگی|تشعشعات|ادمای|دیسک|اختصاصی|پیداتون|اوهایو|کاران|یجوری|افتضاحی|فولر|آپارتمانت|بدوم|نظرشون|سرعتت|برانگیز|نشدنی|نبینم|تهش|قرارش|ملایم|حسودیم|چاقالو|راهشون|واتر|حواستو|دهنشو|ورونیکا|برنسون|مصادره|جریانه|معقول|کوچیکم|سوزوندن|نمایندگی|کریگ|میاید|خوردنه|مناسبت|برونم|ساکته|جشنواره|لورین|شانزده|اسپاک|بایدم|سانتی|موبایلت|رین|روسها|ندادیم|انقلابی|پانصد|والاحضرت|قولت|حشری|رحمی|آرزوهای|قبلیت|مسته|داوینچی|نخواستی|زدنه|لختی|کدوممون|مردمه|اتوماتیک|مخفف|عقاید|انفجاری|پولتون|تایپ|گرانت|رفتنش|آمستردام|ندونی|پیره|نشت|موبایلم|طهماسبی|اتفاقایی|مختل|کتابها|نمیتونند|لند|سولو|گیرند|خودرو|میومدن|گیب|طلاها|پولمون|نیمکت|برایت|وینستون|نیافتاده|آستانه|خرسه|اسون|نزدن|نوزده|مقدمات|آسیا|خوابید|ایرلند|میپرسه|زخمت|گروهش|یوجین|پیپ|بازشون|نگیری|گردد|بتا|گوهی|متلاشی|شکاری|سبزی|نچ|ماجراها|خصوصیه|فراز|نمیدونید|آرچر|خواهرمه|دوتاتون|روزمره|خرجش|داوینا|نظاره|لونا|گزارشی|گارسون|گاندولف|گردباد|آندروود|جلومون|خیلیا|شوت|میدونسته|اصلیه|گستاخی|ورزشکار|گوساله|داریش|کشورش|همن|وارونه|اینجاها|برنی|یام|ازدواجت|بوفالو|قاعده|کبریت|هوارد|انگشتم|روانیه|نگاری|کلیدا|الیاس|هواپیماهای|آمپول|کوچیکش|گردونی|دیوانگیه|فری|دوما|پنگ|چراغا|کادوی|قبلیم|بردارن|شکایتی|دوروتی|سوختگی|ساختمونه|لیموزین|نبض|تعقیبت|حفاری|رسیدند|دروغگویی|محکمتر|نموند|کارشناس|ریو|نصیب|بانمک|پیشی|لک|آمریکاست|سهیم|کتابو|مقابلش|چپش|میشناختی|قال|شکرگزاری|اوباش|درمیارم|رنارد|خودخواهی|درآوردی|واقعیته|دامنه|مجلل|دورن|کریستن|خوشحالت|فیلیکس|ادموند|موبایلش|جنگلی|گوشتی|وس|ندیدن|دنبالشه|قهرمانه|داستانهای|کشوره|تبادل|سگت|معاوضه|میگو|سنی|میسازم|پاتون|قولش|آخرشه|تجسم|خیز|موقعش|بشور|جزایر|اومدش|اطرافم|چاو|بگیرد|میشیگان|چیزى|حرفاست|هیلاری|هرم|آرنا|سالیوان|جلال|ادویه|نیکلاوس|ظرفیت|میفروشه|خوردند|کارهام|نخورد|کسیکه|نخواسته|ناتوان|کراس|شیطانه|ربا|شانسش|میگیرند|پیکر|میجنگیم|بخونید|مهمونا|بدتری|بات|شرافتمندانه|رسونم|راهزن|پوک|دافو|دادگستری|متشکر|کلکسیون|کاه|مدتیه|رویاهام|سبیل|حیوونا|راش|آونی|گذارم|عکسای|نهفته|پایینی|میرند|کارمندان|کرین|دستوری|هایدرا|پیششون|میدونند|چشات|پولشون|ناندو|اولت|موهامو|بودمت|هوات|آریان|کارگران|شست|قرارت|کشتند|مملو|سبب|خارش|سانتیاگو|اتاقک|سلاخی|حرفیه|کتت|فراوان|هرموقع|پاهاتو|برنز|اینشتین|دخترایی|فلوت|آمدند|شیپور|نیگاه|نفرشون|داغونش|پرسیده|نذارم|چشمهات|کشوند|استخدامش|عمدی|آرزوش|استروئید|تخمم|کیلب|اطلس|دهانه|نیومدن|بربیام|بیرونش|درت|مراکز|منزجر|یقه|اسپید|نیفتاد|عاشقشی|پرستش|برنادت|هوراس|کام|برقراری|فیبز|گوید|داستانو|کسه|تحصیلی|حقیقتی|پناهنده|طوفانی|دیگست|سوریه|منصوب|روحه|موکلم|اجیر|پگی|درختی|محترمانه|میکشمش|توازن|آستین|بیاریدش|پین|خصوصیات|مورفین|تونستید|فرینج|اسکاچ|گردهمایی|راکون|ساید|قرمزی|مبارزات|سمتت|دومه|ماییم|خطرناکیه|روزن|پرته|ازاین|میگیرمش|نهایتا|نمیذارن|پرتو|پرتگاه|آبرو|دوخته|هردوی|سرگیجه|نوا|گذاشتید|برادرها|جفتش|نظافت|لطفآ|مورگانا|دخترک|جودا|مبادا|لیپ|شهرها|اسکلت|رسیدین|برود|وارگاس|کلش|میزم|شهرداری|بالتیمور|قبله|چهارمین|صدامون|بکشیدش|بفروشیم|جیس|ناصر|انصاف|زرق|راههای|مشعل|ضرری|تأمین|اسبها|نوجوان|مثبته|داون|سوالت|تونو|دوستهای|نمیزنیم|ناچیز|طرفداران|کبدی|قدرته|نمیکشم|باحالیه|الملل|جانبه|مقیاس|کتابخانه|پینگ|موهینی|سگش|خوشکله|مملکت|پوشم|امتناع|شستن|نگرفتن|دادمش|مینویسه|فیلمه|عموش|شوق|انعکاس|بهشته|شارپ|حاشیه|ریا|بها|قوا|ببینیمش|اها|وزنه|سربه|پیشکش|نذارین|عواقبش|ارامش|وخیم|بوسیدن|کاغذی|تاست|بروم|بحساب|مافیا|عاطفه|دودی|مرطوب|شپش|مارتینی|دوتایی|مخش|کانزاس|نوبل|لم|تطابق|سنجاق|صدتا|دقه|سواستفاده|برمیای|رویاهات|بکت|ثمر|مظنونین|دادرس|شلوغی|ماروین|پردازش|نیوفتاده|انحراف|بسپار|اسممو|گلوت|منکه|افراطی|اوست|بفهمید|بارو|جونمون|بنیان|شیرینه|گلگر|مجموع|نمیزنن|اولیش|نابودشون|امتداد|پدیده|تمیزه|شکستت|سوئیس|دالتون|جزییات|هوو|کیرا|دامبلدور|جنگیدم|توریست|حفاظ|افتتاح|زمانیه|ماریون|چاقه|رومانتیک|میخوابی|کابوی|فقدان|بزنمش|همراهتون|باختن|پروا|دوستانش|چهارصد|اثرش|آرومم|آسیاب|منحل|تونستین|چرم|آرومش|تسلط|هیو|دوستته|قدرتمنده|پریا|زبونم|رفتارم|روکش|زنای|جویس|مانیکا|برسین|ایتان|زنید|زبونش|لیمو|بعدیش|سرزنشت|قرعه|دپارتمان|نیوتن|پوستا|بدبختانه|دیمیتری|گوستاو|نزدیم|غواصی|مالکیت|بفروش|وسطی|کارارو|هوشمند|نامناسب|حسرت|غذاش|امداد|خوردش|مبدل|همونایی|آبله|عربی|گلوم|فرهنگی|جنیس|مسافرا|مووی|فلیکس|گمشون|آبروی|ادرس|نمیزاره|دنبالشم|اینگونه|حلزون|تنر|یکه|وسطه|حیوانی|باتلاق|پف|جغد|دکل|متحمل|جاسازی|آپلود|نفتی|کدومه|هلش|جار|گلهای|هایم|پاسگاه|کتابه|گیس|تاریکه|جرائم|باریک|خبرایی|نخواهید|ابتکار|امپراتوری|موافقه|بخطر|مشغوله|شهریه|نگیره|شمشیرت|سوشی|میاورد|ریتم|عن|حسابم|ازمایش|گذروندی|تعلیق|سگا|بیاییم|نیاورده|نخورین|درمیاری|مارگو|تابلوئه|گذشتن|کارلو|توری|نفوذی|ناخوشایند|افسار|نمیرن|آآه|خاموشه|همچی|جسمی|همینا|خارجش|بیرونن|هرچیز|بوت|مرداب|فروشم|مسئولیتش|قوزک|گنجه|فقرا|کوچیکتر|اولیور|کاشف|نابودت|عیار|مضحکه|بخشم|تامون|فرعی|وینگ|کوش|چشمها|شناسمت|برمش|ارنست|ایس|مانور|معاشرت|چطورید|آتشفشان|تیغه|انقراض|احیا|حرفامو|قر|کشو|حرفاتو|شایستگی|برایش|خونست|مس|گ|موادی|سکونت|بقا|گلی|بشکنی|خفنه|عکست|منتظرتم|گیرشون|اعلامیه|ماهری|پوستر|نظیره|حرفهایی|فرمانروای|کبود|ظریف|برسند|هلنا|کهن|سرطانی|فرشتگان|وسطش|برونی|سازم|دوبل|نرید|تخمین|شراکت|بهاری|بهشتی|برگردونید|داند|غذاخوری|قصدی|رت|بروید|برک|ایش|بونگ|مشترکی|مرگشون|لحظاتی|نیرویی|مداوا|انجی|بیرونم|میرفتن|سینتیا|کانا|سالمندان|بریدی|بهاش|حلال|میس|لیش|مکانیک|سردمه|حرص|انجل|اوف|بترسه|منتهی|باتو|جوکر|اسارت|دنبالشیم|میگیرید|لباسام|شدست|رازت|صورتشو|برملا|رگه|پلید|قائم|مطمئنین|کوکو|صحرایی|مفتخرم|حرکتش|شکسپیر|فیلد|مممم|تفنگم|دوجین|مهاجر|یهودیان|شامه|میدهم|ویور|یوری|خودداری|تقویم|گناهکاره|سروکار|ذهنتون|بازداشتش|بما|خورشیدی|کبودی|گانگستر|خوشایند|بفهمند|تمساح|دستهات|دیترویت|هاله|فرصته|دنور|پرورشگاه|برابرش|کارلی|امت|شایعاتی|عقرب|السلطنه|خانومها|بایسته|افتم|کیپ|اونورتر|نگیرم|اختلالات|مجری|دینی|المثل|سپیده|ین|والری|اسنارت|موجوده|برکنار|استنفورد|زاری|رویداد|تغییراتی|فکرمیکنی|پرل|فیس|دوقلوها|نق|سرچشمه|اتیش|بقیش|آرم|نکبت|ء|یاری|شهرستان|اعطا|غاز|چلاق|ناقوس|تدوین|نبردی|جدیدا|رومان|بادکنک|لگن|لزومی|مته|سریعترین|شاکی|سفیدبرفی|پدیدار|خریداری|کودی|تبدیلش|علیکم|تابه|انکارش|نذارید|دائما|تحمیل|لباسها|سرینا|تفنگو|پدرتم|مردو|اشباح|فرآیند|کشتیم|بازرگانی|کسیو|همینکه|سکو|واس|داروخونه|سلامی|ناپذیره|عاشقه|قیام|بازداشتی|هریت|آبیه|بهترش|آرگوس|سربلند|هایشان|دورف|یکسری|توپی|ندیدیش|احمقها|داربی|مذاکرات|حالتی|مشتاقانه|روزولت|جوونتر|داشتنش|خاورمیانه|داروین|میخوندم|اور|رسانی|اتوبان|جولیانو|آبمیوه|خوبت|ترکیه|برزخ|میفتن|هلند|گوز|متاسفیم|احمقن|میگردونم|اریکا|مشتاقم|رفتش|نبودش|قوانینی|اصلیش|بازتاب|بلدن|قلبمو|رئیسه|غرامت|والر|چیکارش|تریپ|نحو|سفرت|زاک|روفوس|اونهمه|قبرستان|کنى|پاشه|زنو|باقیمانده|بعیده|نگهبانها|کمرت|شاعرانه|دستگیرم|مراقبم|صرفا|دورا|دیواری|نخند|آسوده|فوران|نسیم|سای|برعلیه|اولگ|پیشگو|معادن|اسکناس|فکرمی|نرمه|خویش|ببوسمت|خطای|تخصصی|نفهمه|خندی|مطمئنیم|عبرت|مضحک|بچش|رپ|تبهکار|پرستی|تباه|کوچولوئه|بروی|بحثی|قحبه|ترسوندن|هواست|خدافظی|استادیوم|نرفتن|ترسوند|نفسی|شاتگان|سامون|علتش|باهاتم|برزیل|آو|دایناسور|بپرسین|خوشحالن|وایستین|ناموفق|رنه|رقصی|گین|بخرن|مستخدم|هیپنوتیزم|مجبورن|نگیریم|آخریش|دلخور|اقامتگاه|بغداد|واکنشی|فکس|کلیک|آسایشگاه|بندازمش|میدهند|افزاری|همزاد|دانگ|یاب|منفجرش|جایگاهی|جوئل|استخدامت|پادگان|رنجر|قهرمانانه|جسدها|هاپ|لطمه|مدلی|آزاردهنده|انباری|برشته|شنونده|نمیکشی|سریعه|فرایند|حیوونی|بلندشو|سراغمون|الاریک|عکسهای|نشدند|فرستادمش|بیفتین|آریا|ناهنجاری|هیجانی|هالووین|سرجات|تیت|مسئوله|میگرفتی|عطش|بدزد|سخاوتمندانه|تصدیق|هامونو|زیتون|گاردنر|متی|جبرانش|تراژدی|نکشتی|فندک|طاق|نذاری|خار|تعمیرات|مهیا|مصالحه|سخنان|تایلند|نظرتو|کسیدی|جداش|صحت|کانادایی|سانحه|مادرته|زهره|بدزدن|پسشون|عکاسی|قدیمیت|مایوس|زیادن|جنسیت|نشئه|قتله|ماکارونی|مهمونیه|هیش|بایستم|نات|آسمانی|لعنتیم|محیطی|خصوصا|علامتی|یادگیری|بینگ|بنوشم|استوری|فرستن|ادبیات|دردسره|جرسی|خردل|انگشتی|دادستانی|وابستگی|نکردنی|کندرا|اجناس|اغوا|کمدی|نیکو|مامورای|تشک|عاشقی|بداخلاق|میرقصه|بازیش|دومینیک|لاین|آوریل|تانیا|اخته|جریانات|معنوی|فلوید|چماق|تنباکو|امیدواری|مشکلاتت|دستامو|نمیتونستیم|نادیا|مجمع|کنترلت|دربارت|کیل|بزنمت|قراردادی|شانتی|رودز|وفا|نباشد|فکرکردم|گازم|ترزا|توپخانه|میبندی|مقاوم|وایستاده|حدودی|امروزی|واعظ|کومار|نامشروع|اینگار|نگید|گریز|نگذشته|پودینگ|میریزم|آشامها|وون|میلز|بخونمش|ضمیر|انتخابت|اثاثیه|ارزو|غافلگیری|نیکولاس|فردریک|آنگاه|خاموشی|وقتایی|غبار|برندی|لنز|نردبون|بویکا|ماشا|ارزشمنده|منتظرمه|نخورم|میگذرونه|علاقت|راهروی|القدس|براین|دستگیره|هابیت|دوا|اعصابت|داونتون|تعویق|درازه|حول|آرزوم|آیین|ذاریم|خاطرت|تجمع|چروک|نامزدت|طویله|جنتلمن|گوئن|زوزه|اهریمن|تفسیر|خواهرتون|چوی|بیلبو|فرداست|پشیمانی|مالیاتی|منظومه|کلاید|آشفتگی|بهداشتی|تمامه|گروهت|نخواه|منتظریم|درمقابل|بخواهید|رامونا|مردیم|جادوگره|مشق|همسری|میگیرین|چا|بشناسیم|شماری|درستیه|پوجا|معشوق|دربیاریم|آقایی|بومن|دیدند|اتاقتون|بیت|برخوردم|چشمهاش|عظیمی|وول|قشنگن|تهاجم|دبیرستانی|میبینیش|ابراهیم|آبجوی|خرگوشه|مکنزی|تنوع|اقل|ادام|تلفنو|سریالی|شگفتی|عمرمون|نوازی|هلندی|کشورها|زیرو|دموکرات|امانت|موردم|رغم|تلقی|آنجلو|ویروسی|عقد|شلوغش|میترسونی|گولم|آشیانه|یکسال|جینجر|کاندید|ستیسی|جونا|جائه|وایسه|چنته|مسایل|اخم|مامورهای|تفاله|آزمایی|ذغال|اونهارو|دوئل|کسیم|دیقه|مامانه|حلق|نگین|شارما|ورلد|هرمن|میداده|میندی|وادارش|دورت|کمربندت|شوگر|لانه|دنبالشی|ارتشش|لقت|پوتین|تصادفا|میلیونر|چپم|مسلمان|جما|آسایش|کلاهبردار|ببوسم|اصطبل|ایر|نخستین|ایگور|میزارن|ادل|وکیلی|ورن|نرسیدیم|متمدن|تعمید|پائولا|مزارع|اوان|میذاشت|چشماتون|برندن|سمبل|ماشینتون|آمازون|حریص|فریا|مهمتری|کلاهت|فسقلی|خاطراتم|پنکیک|زیستی|لینگ|همجنسباز|مایر|مینگ|اسهال|میر|سث|چوپان|قدردان|پیرو|تماشاچی|سست|میونه|معمار|جریحه|مطمئنه|متعادل|امین|آفریقای|قبلنا|سوئیت|برادرمو|برادرته|سرک|قطبی|ابن|دوستانی|عقبه|ماشینها|میانی|کمپین|وضعی|سالمی|برنگشتم|استیفلر|آملیا|گراند|ندازه|حوالی|مشاجره|سرزنشش|استانبول|پنجابی|سودا|رقصم|تاسفه|همپتون|آیوی|حقوقت|شنی|قرارم|پارلمان|گوشیت|پردازی|ریده|اسبی|املت|سیمونز|جنگیدی|میفتاد|گید|کشمکش|مسیرش|نردبان|کلین|کجاها|برگردوندی|گوین|نبینه|سرزده|موها|اسنک|آدریان|مسئولین|اطرافه|کلاهک|خفت|نگرانتم|گنگ|جلاد|زندونی|بازوت|مرین|غنیمت|بیگناهه|عزاداری|میخوامش|کارساز|آنتوان|پولداره|اندازم|کردش|گهواره|خوده|خاکسپاری|قراضه|زانوهات|اوخ|انگشتات|موتورها|نحوی|درنگ|بوگ|مردهایی|مدیسون|یارم|مرسیا|حضانت|هورن|ترول|جادوگرها|چشمانم|اثباتش|درایو|آذرخش|بازوی|خوناشام|لارس|نامعلوم|ترقه|نمى|چویی|بازیابی|میفهمیدم|کشند|میسی|اعدامش|کاباره|ولیعهد|میریزن|گوشیم|یانکی|کریک|خزنده|دزدای|اضطراریه|میترسید|آسا|بیارشون|تمرینی|گذاره|ببریمت|سوزانا|بندرگاه|جاکش|شناسن|دفاتر|آلرژی|تعطیلی|گلر|میپره|خانوادمون|بلندگو|نیکسون|دادگاهی|گردند|ساعتها|نمیمونم|مطالب|قلمروی|سوزوند|کناری|شناختمش|زخمش|یوهان|داخلشه|میخواستین|امتحانم|سگهای|پختن|موجوداتی|میسازن|اعتمادی|دریاسالار|سوزونده|سراغشون|آشاما|مطبوعاتی|کروگر|مهرا|سختش|نبوغ|قانعش|ایدز|رقاصه|آهو|حضار|خریدیم|بیستم|لالا|کالوین|دنت|تکرارش|مونث|خاخام|چشمامو|مجانیه|کارمونو|مادی|مجبورمون|لایت|داغونم|وقتشو|سلولش|میدانی|بریک|ادمی|نفهم|فارسی|خوابن|تطبیق|آیینه|نیفته|بساط|دوازدهم|جنایات|دخلش|قدیمیم|میگند|چرخی|تفنگتو|آرمسترانگ|نظمی|بدونند|تلاشش|لیموناد|کود|سول|هیکس|بارونی|مردایی|نمیدونین|واترز|تیموتی|میلتون|هیلز|میپوشه|گائیدمت|آلاسکا|میخواستید|خیلیم|مهتاب|تاوانش|کوچولوها|میلان|سوءتفاهم|بازیم|ندیدید|قبلیش|ارکستر|ضربات|محضه|اعتراضی|عفونی|مکزیکو|اسبه|سخنگو|جق|ارنی|کتکش|کفر|سیندرلا|دینگ|وستروس|اولشه|وکلا|پاشون|روسو|کیش|شکنه|خودمی|هوشی|مسجد|شرلی|پرتغال|ساکسون|خلال|پیوستن|شیری|مقدر|نمیافته|کشتنت|بروند|آلات|مشکوکه|ابو|ایتن|خرفت|قضا|لیدی|سازش|نصیحتی|هانی|پریدم|آنتونیو|دیانا|وسیع|فواره|گلادیاتور|ووه|درکه|گرفتاری|چونگ|افتن|برداشتیم|واتیکان|بانکدار|نمود|ترسناکی|هردفعه|میاوردم|نفله|هافمن|فواد|کاریت|خفنی|موشه|سرنوشتت|مغلوب|میرسد|آهنگو|گراد|ساکنین|دیدینش|شکستشون|بوردن|زبونی|یای|لشگر|ندن|نیاری|نظره|گذشتم|بگویید|عطسه|وبسایت|دلتنگ|قلو|توتو|سیسیل|جینگ|غیرفعال|آبش|سرپناه|رایت|ساختمش|همونا|عربستان|گرور|لورنس|نفریم|کارولین|شکه|خونن|مطالعات|باهوشم|ولمون|پنت|دورم|طرفیم|مارنی|وکیلش|چیکارا|میو|زرنگی|همیلتون|خیابونه|لیا|ورد|گاییدم|برسونید|ضربدر|آهنین|تسلیحات|شینی|آدرنالین|خاطراتت|بخندم|اژدر|مفهومی|مشکوکی|آجای|موتورش|دستگاهی|خوشه|جسدی|عدالتی|مورف|ارقام|نوچ|کروات|دالی|خ|پیشنهادم|دوتاش|بتو|نفسش|آرد|برانگیزه|هندوستانی|ناتان|مسئولیتی|کوهن|ازمن|اسمو|گاوها|آتلانتیک|ماکو|باستر|رائول|تحویلم|درنیار|گنگستر|برگشتین|سکان|قلاده|تأسف|هواپیماها|میفهمید|برنمیگردم|انسانهای|بدیش|اندکی|تراز|بزرگان|تیتر|بوگندو|صمیم|سرنوشتم|فیسبوک|انداختمش|وضعت|آنالیز|بازیهای|قصدم|ترشح|چشاتو|دیدش|خرخره|بترسونی|نامزدش|هایت|بنگاه|بانگ|زودیاک|سواد|فیلمو|ید|نفرستاده|بترسن|دریغ|سفرم|دونده|رزومه|بیکاری|سوری|رزالی|عصاره|نائب|خاطرم|کاپور|گرامی|سیلویا|اشمیت|بکشنش|لزلی|بیمارستانی|جواز|بدزدیم|دیلی|هدفشون|استفانی|بدها|آغشته|جیپ|نذاره|دختربچه|هویج|راستم|دانست';
/* FA_COMMON:END */
