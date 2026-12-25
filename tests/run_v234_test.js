/* ══ آزمونِ ۲۳.۴ — هشدارهایی که از خودِ سنجه می‌آمدند، و خطاهایی که سنجه نمی‌دید ══
 * سه ایرادِ «مزمن»ِ ایمیلِ ۱۰ صبح هیچ کاری صفرشان نمی‌کرد، چون خودِ سنجه غلط می‌شمرد:
 *   «در گزارش ۳ سطر خطا ثبت شده» — ۵۳٪ِ آن سطرها در دو ماه لاگِ واقعی شکست نبود، و پنجره‌اش نیم تا هفت ساعت را می‌دید؛
 *   «۲۰ یافته بیش از یک بار تکرار شده» — ردیفِ کد که دوباره دیده می‌شد به «تازه (تکرار)» می‌رفت: صفی بی خواننده؛
 *   «موسیقیِ شنیده‌نشده: ۱» — قطعه‌ای رهاشده که دیگر هیچ‌کس قرار نبود بشنودش.
 * و دو خطای واقعی که پشتِ همان جملهٔ درهم گم بودند: رونوشتِ بی‌اسکریپتِ پشتیبان که ۶۱ شب از ۶۱ شب نشد، و سنجشِ کاور که
 * نوبتش را روی ویدئوهای خصوصیِ مالک خرج می‌کرد. همهٔ داده‌ها ساختگی‌اند. روی ۲۳.۳ سرخ است. */
require('./lib/root.js');
const fs = require('fs');
require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);
global.__PROPS['GEMINI_API_KEY'] = 'TEST';

let pass = 0;
const ok = (n, c, info) => {
  if (!c) { console.log('  ❌ ' + n + (info !== undefined ? ' — ' + info : '')); throw new Error('FAILED: ' + n); }
  pass++; console.log('  ✅ ' + n + (info !== undefined ? ' — ' + String(info).slice(0, 220) : ''));
};
const J = JSON.stringify;
const MODELS = { code: 200, json: { models: [{ name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] },
  { name: 'models/' + CFG.TTS_MODEL_PIN, supportedGenerationMethods: ['generateContent'] }] } };
global.__STUB = (url) => /models\?/.test(url) ? MODELS : { code: 200, json: { candidates: [{ content: { parts: [{ text: '{}' }] } }] } };
const hub = getHub_();
const reportSheet = () => ensureTab_(hub, CFG.REPORT_TAB, REPORT_HEADERS);
const H = 3600000, D = 24 * H;
const ago = (ms) => new Date(Date.now() - ms);

console.log('=== ۱) کدام سطر خطاست ===');
{
  const NOT = ['صافیِ مجموعه‌ها: ۱۲۶ گروه وارد فهرست نشد (کمتر از کف)', 'برداشتِ ساعتیِ پل: 2 رسید (2 به تلگرام رفت)، 0 نشد',
    'برداشت: ۰ ناموفق، ۳ رسید', 'درس‌نامه 12: «خطاناپذیریِ دانشمند» نوشته شد', 'قسمتِ «چرا نشد؟» آماده است',
    'یوتیوب: ویدئوی AbC خصوصی است — عنوان و توضیح انجام نشد (۱۱.۰: ویدئوی خصوصی دست نمی‌خورد).',
    'هرس: چیزی پاک نشد', 'نقشهٔ راه: چیزی عوض نشد', 'جزوه: فصلی اضافه نشد', 'پاس وفاداری: 2 ادعا تأیید نشد و حذف شد',
    'حال‌وهوای موسیقیِ درس 9: خطای آهنگین', 'همه نشدنی‌ها کنار رفت', 'خطادار نبود', 'پرونده خوانده شد'];
  const YES = ['ارسالِ ایمیل ناموفق بود: quota', 'خطا در خواندنِ شیت', 'پشتیبانِ «الف»: رونوشت نشد (x)', 'سه مورد نوشته نشدند',
    'برداشت: 1 رسید، 2 نشد', 'برداشت: 10 نشد', 'کاورِ «چرا نشد؟» ساخته نشد: 500', 'ویدئوی AbC: انجام نشد (سهمیه)', 'خطای ۵۰۳'];
  const wrongN = NOT.filter(isErrorLine_), wrongY = YES.filter(x => !isErrorLine_(x));
  ok('۱.۱ شمارِ صفر، عنوانِ درونِ «»، «لازم نبود» و دست‌نزدن به ویدئوی خصوصی خطا نیست', wrongN.length === 0, J(wrongN));
  ok('۱.۲ و هیچ شکستِ واقعی از دست نرفت', wrongY.length === 0, J(wrongY));
  const k1 = logErrKind_('پشتیبانِ «الف»: رونوشت نشد (Couldn\'t open 1VBqPbVd0yGc2: x)؛ با رونوشتِ کامل'),
        k2 = logErrKind_('پشتیبانِ «ب»: رونوشت نشد (timeout)؛ با رونوشتِ کامل');
  ok('۱.۳ همان خطا با نام و جزئیاتِ دیگر یک گونه است', k1 === k2 && k1.length > 10, k1);
  ok('۱.۳-ب پرانتزِ تودرتو هم: ده فایلِ موسیقی با یک خطا، یک گونه', logErrKind_('شنیدنِ مدل انجام نشد (نوای شب (Vol. 2) — الف.wav): HTTP 503') ===
     logErrKind_('شنیدنِ مدل انجام نشد (زنگِ صبح.wav): HTTP 403'), logErrKind_('شنیدنِ مدل انجام نشد (نوای شب (Vol. 2) — الف.wav): HTTP 503'));
  ok('۱.۴ عدد گونه نمی‌سازد، خطای دیگر می‌سازد',
     logErrKind_('درس 12: 3 مورد نشد') === logErrKind_('درس 14: ۷ مورد نشد') && logErrKind_('درس 12: نشد') !== logErrKind_('کاور 12: نشد'));
}

console.log('=== ۲) سه روزِ لاگ، هر خطا با نامِ خودش ===');
const logSh = hub.getSheetByName(CFG.TAB_LOG);
const setLog = (rows) => { logSh._d = [['زمان', 'پیام']].concat(rows); logSh._max = Math.max(1000, rows.length + 10); };
const NIGHT = (n) => 'پشتیبانِ «شیتِ ' + n + '»: رونوشتِ بی‌اسکریپت نشد (Unable to load document)؛ با رونوشتِ کامل ادامه می‌دهیم.';
const CALM = 'سینک: 0 ردیف بررسی شد، 0 آیتم جدید افزوده شد. (کامل)';
const base = [];
base.push([ago(3.5 * D), 'خطای کهنهٔ سه روز و نیم پیش']);
base.push([ago(3.2 * D), 'کارتِ پایانی ساخته نشد: 500']);      // همان خطای تک‌بارِ امروز، بیرون از سه روز ⇒ «دو روزه»اش نمی‌کند
[58, 34, 10].forEach((h, i) => { base.push([ago(h * H), NIGHT(i)]); base.push([ago(h * H - 60000), NIGHT(i + 5)]); });
base.push([ago(9 * H), 'جستجوی معنایی ناموفق: تلاشِ 1']);
base.push([ago(8 * H), 'جستجوی معنایی ناموفق: تلاشِ 2']);
base.push([ago(7 * H), 'جستجوی معنایی ناموفق: تلاشِ 3']);
base.push([ago(6 * H), 'کارتِ پایانی ساخته نشد: 500']);
for (let i = 0; i < 40; i++) base.push([ago(5 * H - i * 60000), CALM]);
setLog(base);
{
  const le = logErrors_(hub), by = {}; le.kinds.forEach(k => { by[k.k.slice(0, 9)] = k; });
  const nightK = le.kinds.filter(k => /رونوشتِ/.test(k.k))[0], srch = le.kinds.filter(k => /جستجو/.test(k.k))[0], card = le.kinds.filter(k => /کارتِ/.test(k.k))[0];
  ok('۲.۱ خطای شبِ پیش زیرِ ۴۰ سطرِ عادی هم دیده می‌شود (پنجرهٔ پیشین ۲۵ سطر بود)',
     le.kinds.length === 3 && le.n === 6 && base.slice(-25).every(r => !isErrorLine_(r[1])), J(le.kinds.map(k => [k.k, k.n, k.days])));
  ok('۲.۲ «چند روز از سه روز» و «چند بار در ۲۴ ساعت» درست شمرده می‌شود',
     nightK.days === 3 && nightK.n === 2 && srch.days === 1 && srch.n === 3 && card.days === 1 && card.n === 1);
  ok('۲.۳ خطای کهنه‌تر از سه روز نمی‌آید', !le.kinds.some(k => /کهنه/.test(k.ex)));
  const L = logErrLines_(le);
  ok('۲.۴ هر خطای تکراری (چند روزه یا سه بار در روز) یک ایراد با نامِ خودش؛ تک‌بار یک یادداشت',
     L.problems.length === 2 && /رونوشتِ/.test(L.problems[0]) && /جستجوی معنایی/.test(L.problems[1]) &&
     L.notes.length === 1 && /خطاهای تک‌بارِ .*کارتِ پایانی/.test(L.notes[0]) && !/کارتِ پایانی/.test(L.problems.join()), L.problems[0]);
  /* امضای «مزمن» باید فردا هم همان باشد، با شمار و تاریخِ دیگر — وگرنه هیچ خطایی هرگز مزمن نمی‌شود. */
  const tomorrow = JSON.parse(J(le)); tomorrow.kinds.forEach(k => { k.n += 11; k.days = 2; k.last = '2026-09-01 04:44'; k.ex = 'متنی دیگر'; });
  const s1 = L.problems.map(healthSig_), s2 = logErrLines_(tomorrow).problems.slice(0, 2).map(healthSig_);
  ok('۲.۵ امضای هر خطا روز به روز ثابت است و دو خطا یک امضا ندارند', s1[0] === s2[0] && s1[1] === s2[1] && s1[0] !== s1[1], s1.join(' | '));
  setLog(base.filter(r => !isErrorLine_(r[1])));
  const z = logErrors_(hub), zl = logErrLines_(z);
  ok('۲.۶ روزِ بی‌خطا هم گفته می‌شود، با شمارِ سطرهای خوانده‌شده', z.n === 0 && zl.problems.length === 0 && /هیچ خطایی ثبت نشده/.test(zl.notes[0]), zl.notes[0]);
  ok('۲.۷ لاگی که خوانده نشد «بی‌خطا» خوانده نمی‌شود', /خوانده نشد/.test(logErrLines_(null).notes[0]) && !logErrLines_(null).problems.length);
  /* سقفِ خواندن: اگر ۲۴ ساعت هم در آن جا نشد، گفته می‌شود. */
  const keep = CFG.LOG_ERR_ROWS; CFG.LOG_ERR_ROWS = 50;
  setLog(base); for (let i = 0; i < 30; i++) logSh._d.push([ago(3 * H - i * 1000), CALM]);
  const sh50 = logErrors_(hub); CFG.LOG_ERR_ROWS = keep;
  ok('۲.۸ سقفِ خواندن پر شد ⇒ خودش گفته می‌شود', sh50.short === true && logErrLines_(sh50).notes.some(n => /LOG_ERR_ROWS/.test(n)));
  /* سقفِ سطرهای ایمیل: پنجمین خطای تکراری گم نمی‌شود، به یادداشت می‌رود. */
  const many = []; for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) many.push([ago((8 - k) * H - j * 60000), 'ماژولِ ' + 'ابپتثج'[k] + ' خطای جدی داد']);
  setLog(many); const m = logErrLines_(logErrors_(hub));
  ok('۲.۹ از سقفِ سطرها بیشتر ⇒ بقیه در یادداشت، نه گم', m.problems.length === CFG.LOG_ERR_LINES && /خطاهای دیگرِ .*۲ گونه/.test(m.notes[0]), m.notes[0]);
  setLog([]);
  ok('۲.۱۰ لاگِ خالی خطا نمی‌دهد', logErrors_(hub).n === 0);
}
{
  /* مسیرِ واقعی: _STATUS.json و وارسیِ ۱۰ صبح. */
  setLog(base);
  writeStatus_(hub, 'آزمون');
  const st = JSON.parse(global.__ROOT_FOLDER._files.find(x => x.getName() === '_STATUS.json').getBlob().getDataAsString());
  ok('۲.۱۱ `_STATUS.json` خطاها را گروه‌شده دارد', st.logErrors && st.logErrors.n === 6 && st.logErrors.kinds.length === 3 && st.recentLog.length === 25, J(st.logErrors && st.logErrors.kinds.map(k => k.ex)));
  const h = healthCheck();
  ok('۲.۱۲ و وارسیِ ۱۰ صبح همان را می‌گوید — بی جملهٔ درهمِ «N سطر خطا ثبت شده»',
     h.problems.some(p => /خطای تکراریِ موتور: پشتیبانِ/.test(p)) && !h.problems.some(p => /سطر خطا ثبت شده/.test(p)),
     h.problems.filter(p => /خطای تکراری/.test(p)).length);
}

console.log('=== ۳) ردیفِ کد به صفِ کد برمی‌گردد ===');
{
  const sh = reportSheet(), when = (d) => Utilities.formatDate(ago(d * D), CFG.TIMEZONE, 'yyyy-MM-dd HH:mm');
  const F = (key, owner) => ({ priority: 'متوسط', category: owner === ROWNER_CODE ? 'سامانه' : 'پرامپت روایت', key, title: 'نشانهٔ ' + key, detail: 'شرح', instruction: 'کاری بکن', owner });
  const add = (key, owner, status, seen, days) => {
    logSelfFinding_(hub, F(key, owner)); const r = sh.getLastRow();
    sh.getRange(r, RC.STATUS).setValue(status); sh.getRange(r, RC.SEEN).setValue(seen || 1);
    if (days) { sh.getRange(r, RC.AT).setValue(when(days)); sh.getRange(r, RC.LAST_SEEN).setValue(when(days)); }
    return r;
  };
  const S = (r) => String(sh.getRange(r, RC.STATUS).getValue());
  const REP = RST.NEW + ' (تکرار)';
  const a = add('alef', ROWNER_CODE, REP, 41), b = add('be', ROWNER_CODE, RST.CLOSED, 3), c = add('jim', ROWNER_CODE, RST.INSTALLED, 5),
        e = add('he', ROWNER_ENGINE, RST.CLOSED, 2), g = add('ze', ROWNER_CODE, RST.SKIPPED, 9);
  ['alef', 'be', 'jim', 'ze'].forEach(k => logSelfFinding_(hub, F(k, ROWNER_CODE)));
  logSelfFinding_(hub, F('he', ROWNER_ENGINE));
  ok('۳.۱ ردیفِ کد که دوباره دیده شد «نیازمند تعویض کد» می‌شود — بسته، نصب‌شده، و آن‌که از پیش گم بود',
     S(a) === RST.NEEDS_CODE && S(b) === RST.NEEDS_CODE && S(c) === RST.NEEDS_CODE, [S(a), S(b), S(c)].join(' · '));
  ok('۳.۲ ردیفِ مالِ موتور مثلِ قبل «تازه (تکرار)»، و «نادیده گرفته شد» دست نمی‌خورد', S(e) === REP && S(g) === RST.SKIPPED, S(e) + ' · ' + S(g));
  const x1 = add('stuck', ROWNER_CODE, REP, 30, 5), x2 = add('stale', ROWNER_CODE, REP, 30, 60), x3 = add('mine', ROWNER_ENGINE, REP, 7, 5);
  const s0 = reportSummary_(hub);
  ok('۳.۳ پیش از کارِ شبانه هم در صفِ کد شمرده می‌شود، نه در «تکرارشده»',
     !s0.openItems.some(o => /stuck/.test(o.title)) && s0.codeItems.some(o => /stuck/.test(o.title)));
  const rs = reportStale_(hub, 21);
  ok('۳.۴ کارِ شبانه ردیفِ گم‌شده را به صف برمی‌گرداند؛ کهنه‌اش بسته می‌شود و ردیفِ موتور دست نمی‌خورد',
     rs.requeued === 1 && S(x1) === RST.NEEDS_CODE && S(x2) === RST.CLOSED && S(x3) === REP, J(rs));
  ok('۳.۵ و شبِ بعد کاری نمی‌مانَد', reportStale_(hub, 21).requeued === 0);
  const before = reportSummary_(hub), y = add('wait', ROWNER_CODE, RST.INSTALLED, 12), after = reportSummary_(hub);
  ok('۳.۶ «کد نصب شد — در انتظارِ تأیید» نه باز است نه تکرارشده؛ جدا شمرده می‌شود',
     after.installed === before.installed + 1 && after.open === before.open && after.repeated === before.repeated,
     J({ installed: after.installed, open: after.open, repeated: after.repeated }));
  ok('۳.۷ یافتهٔ موتور که واقعاً تکرار می‌شود هنوز شمرده می‌شود', after.openItems.some(o => /mine/.test(o.title) && o.seen === 7) && after.repeated >= 2);
  const hc = healthCheck(), line = hc.problems.concat(hc.notes || []).filter(p => /بیش از یک بار/.test(p))[0] || '';
  ok('۳.۸ و خطِ روزانه پرتکرارترین را به نام می‌گوید', /پرتکرارترین: «نشانهٔ mine» \(۷ بار\)|پرتکرارترین: «نشانهٔ mine» \(7 بار\)/.test(line), line.slice(-160));
}

console.log('=== ۴) موسیقی: «منتظر» جدا از «رهاشده» ===');
{
  const wav = (hz) => { const rate = 8000, n = rate * 9, b = Buffer.alloc(44 + n * 2);
    b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
    b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
    for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(8000 * Math.sin(i / hz)), 44 + i * 2);
    return [...b].map(x => x > 127 ? x - 256 : x); };
  const F = musicFolder_(), tab = ensureTab_(hub, CFG.MUSIC_TAB || 'موسیقی', MUSIC_HEADERS), W = MUSIC_HEADERS.length;
  const LIC = 'CC0 1.0 — public domain';
  const put = (nm, over) => {
    const f = F.createFile(Utilities.newBlob(wav(20 + tab.getLastRow()), 'audio/wav', nm));
    const r = new Array(W).fill(''); r[MC.ID - 1] = f.getId(); r[MC.NAME - 1] = nm; r[MC.KIND - 1] = 'موسیقی'; r[MC.SEC - 1] = 30; r[MC.SRC - 1] = LIC;
    for (const k in over || {}) r[MC[k] - 1] = over[k];
    tab.appendRow(r); return f;
  };
  const keep = { l: global.musicListen_, m: CFG.MUSIC_HEAR_TRY_MAX, s: global.musicScan_, a: global.musicAccept_ };
  CFG.MUSIC_HEAR_TRY_MAX = 2; global.musicScan_ = () => ({});
  global.musicAccept_ = (bytes, info, name) => { const h = global.musicListen_(name); return h ? { ok: true, sure: true, heard: h, why: h } : { ok: true, sure: false, why: 'مدل نشنید' }; };
  const HEARD = '✅ مدل شنید: آهنگ';
  put('پخش‌شدنی.wav', { HEARD });
  const off = put('رهاشده.wav');
  musicMetaWrite_('رهاشده.wav', { tries: '2', hv: String(CFG.MUSIC_HEAR_VER || ''), title: 'رهاشده' });
  const bad = put('مجوزِ رد.wav', { SRC: 'CC BY-NC 4.0' });
  const seen = []; global.musicListen_ = (n) => { seen.push(n); return ''; };
  const ids = musicBank_(hub).map(b => b.id);
  ok('۴.۰ چیدمان: ردیفِ مجوزِ رد در تب هست و در بانک نیست', ids.length === 2 && ids.indexOf(bad.getId()) === -1 && musicTabIds_(hub)[bad.getId()] === 1);

  const st0 = musicStatus_();
  ok('۴.۱ تا شاهدی نیست، رهاشده هم «شنیده‌نشده» است (چیزی پنهان نمی‌شود)', st0.unheard === 1 && st0.unheardOff === 0);
  musicRehearLater();
  const w = JSON.parse(global.__PROPS[PK.MUSIC_REHEAR_LAST]);
  ok('۴.۲ بازشنوی شناسهٔ رهاشده‌ها را در شاهد می‌نویسد، با نسخهٔ شنیدن',
     J(w.skippedIds) === J([off.getId()]) && w.hv === String(CFG.MUSIC_HEAR_VER) && w.skipped === 1, J(w));
  ok('۴.۳ فایلی که ردیفش در تب هست ولی مجوزش بانک را بسته، هر شب دوباره شنیده نمی‌شود', seen.length === 0 && w.queue === 1, J(seen));
  const st1 = musicStatus_();
  ok('۴.۴ «شنیده‌نشده» صفر می‌شود و «رهاشده» جدا گفته می‌شود',
     st1.unheard === 0 && st1.unheardOff === 1 && global.__PROPS[PK.MUSIC_UNHEARD_N] === '0' && /رهاشده: ۱/.test(st1.line) && !/شنیده‌نشده و بلااستفاده/.test(st1.line), st1.line);
  ok('۴.۵ و شناسه‌ها در `_STATUS` نمی‌آیند', st1.rehear && st1.rehear.skippedIds === undefined && w.skippedIds.length === 1);
  ok('۴.۶ هیچ یافته‌ای برای کاری که دیگر انجام نمی‌شود ساخته نمی‌شود', (() => { const f0 = findingsOf_('music').length; musicUnheardCheck_(st1); return findingsOf_('music').length === f0; })());

  /* قطعهٔ منتظرِ تازه کنارِ یک رهاشده: تا ۲۳.۳ «۲ منهای ۱» و با رهاشده‌های بیرونِ بانک حتی صفر می‌شد و زمان‌بند نمی‌ساخت. */
  put('منتظر.wav');
  const st2 = musicStatus_();
  global.__TRIGGERS.length = 0; delete global.__PROPS[PK.MUSIC_REHEAR_DAY];
  ok('۴.۷ قطعهٔ منتظر شمرده می‌شود و اجرای بازشنوی برایش زمان‌بندی می‌شود',
     st2.unheard === 1 && st2.unheardOff === 1 && musicRehearDue_() === true && global.__TRIGGERS.some(t => t.getHandlerFunction() === 'musicRehearLater'), st2.line);
  ok('۴.۸ فایلی که هنوز در تب ننشسته همچنان شنیده می‌شود', (() => {
    F.createFile(Utilities.newBlob(wav(77), 'audio/wav', 'بی‌ردیف.wav')); seen.length = 0;
    const r = musicRecheck_(hub, { onlyUnknown: true, cap: 9 }); return seen.length === 2 && r.outBank === 1; })(), J(seen));
  const kv = CFG.MUSIC_HEAR_VER; CFG.MUSIC_HEAR_VER = String(Number(kv || 1) + 1);
  const st3 = musicStatus_(); CFG.MUSIC_HEAR_VER = kv;
  ok('۴.۹ نسخهٔ تازهٔ شنیدن ⇒ رهاشده دوباره منتظر است، چون دوباره پرسیده می‌شود', st3.unheard === 2 && st3.unheardOff === 0);

  /* شبانه: شبی که فقط رهاشده در صف است هم شاهد می‌نویسد، و شمارِ کم‌شده بالا نمی‌مانَد. */
  global.__PROPS[PK.MUSIC_REHEAR_LAST] = J({ at: '2026-08-10 02:32', skipped: 12, left: 0, queue: 34 });
  const n1 = musicRehearNight_({ checked: 0, skipped: 1, queue: 1, skippedIds: [off.getId()] });
  ok('۴.۱۰ شبی که کلِ صف را دید شاهدِ کهنه را جایگزین می‌کند (۱۲ ⇒ ۱)', n1.skipped === 1 && J(n1.skippedIds) === J([off.getId()]) && n1.left === 0, J(n1));
  const n2 = musicRehearNight_({ checked: 1, tried: 1, skipped: 1, queue: 9, skippedIds: ['X'] });
  ok('۴.۱۱ شبی که بخشی را دید، رهاشده‌های قبلی را فراموش نمی‌کند', n2.skippedIds.length === 2 && n2.skipped === 1);
  ok('۴.۱۲ شبِ بی‌کار چیزی نمی‌نویسد', musicRehearNight_({ checked: 0, skipped: 0, queue: 0 }) === null && musicRehearNight_(null) === null);
  const su = fs.readFileSync('src/21_SelfUpdate.gs', 'utf8');
  ok('۴.۱۳ و کارِ شبانه همین را صدا می‌زند، درست پس از بازشنوی', /var rh = musicRecheck_\([\s\S]{0,900}musicRehearNight_\(rh\);/.test(su));

  /* تأییدِ مالک در تلگرام = پخش‌شدنی، همان قاعدهٔ musicPick_. */
  const bankWas = global.musicBank_;
  global.musicBank_ = () => [{ id: 'R', kind: 'موسیقی', heard: '', note: '', slots: '', rev: { ok: true } }, { id: 'Q', kind: 'موسیقی', heard: '', note: '', slots: '' }];
  const st4 = musicStatus_(); global.musicBank_ = bankWas;
  ok('۴.۱۴ قطعه‌ای که صاحبِ برنامه تأیید کرده «شنیده‌نشده» نیست', st4.playable === 1 && st4.unheard === 1);
  global.musicListen_ = keep.l; CFG.MUSIC_HEAR_TRY_MAX = keep.m; global.musicScan_ = keep.s; global.musicAccept_ = keep.a;
}

console.log('=== ۵) سنجشِ کاورِ عمومی، بی ویدئوهای خصوصی ===');
{
  const jpg = [0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xFF, 0xC0, 0, 17, 8, 2, 208, 5, 0, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xFF, 0xD9];
  const keep = {}; ['ytSvc_', 'ytPublished_', 'ytVidPrivacy_'].forEach(f => { keep[f] = global[f]; });
  const kS = global.__STUB, kM = global._ytMapMemo;
  global.ytSvc_ = () => ({});
  const vids = { 'variety:11': 'PRIV_A', 'variety:12': 'PRIV_B', 'variety:13': 'LIVE_P', 'special:21': 'PUB_1', 'special:22': 'PUB_2' };
  const pub = {}, map = {}; for (const k in vids) { pub[k] = { videoId: vids[k] }; map[k] = { thumb: 'https://example.test/' + vids[k] + '.jpg' }; }
  global.ytPublished_ = () => pub; global._ytMapMemo = map;
  delete global.__PROPS[PK.YT_THUMB_AUDIT];
  for (const k in vids) ytThumbPaintSet_(k, map[k].thumb);
  ytOwnerPrivSet_('PRIV_A', true); ytOwnerPrivSet_('PRIV_B', true);
  const asked = []; global.ytVidPrivacy_ = (v) => { asked.push(v); return v === 'LIVE_P' ? 'private' : 'public'; };
  const got = [];
  global.__STUB = (url, body, opt) => {
    if (/example\.test/.test(url) || /ytimg\.com\/vi\/PUB_/.test(url)) { got.push(url); return { code: 200, bytes: jpg, mime: 'image/jpeg' }; }
    if (/ytimg\.com/.test(url)) { got.push(url); return { code: 404, text: 'x' }; }
    if (/models\?/.test(url)) return { code: 200, json: { models: [{ name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] }] } };
    return { code: 200, json: { candidates: [{ content: { parts: [{ text: 'بله' }] } }] } };
  };
  const r = ytThumbAudit_(60000);
  ok('۵.۱ هر دو جای دور به ویدئوی عمومی می‌رسد، نه به خصوصی‌های مالک', r.checked === 2 && r.same === 2 && (r.unsure || 0) === 0, J(r));
  ok('۵.۲ برای ویدئوی خصوصیِ شناخته‌شده هیچ درخواستی نمی‌رود', !got.some(u => /PRIV_/.test(u)), got.length);
  ok('۵.۳ ویدئویی که تازه خصوصی شده با وضعیتِ زنده شناخته و به فهرستِ خصوصی‌ها افزوده می‌شود — نه «خوانده نشد»',
     J(asked) === J(['LIVE_P']) && ytOwnerPrivList_().indexOf('LIVE_P') !== -1 && r.priv === 3, J({ asked, priv: r.priv }));
  for (const f in keep) global[f] = keep[f];
  global.__STUB = kS; global._ytMapMemo = kM;
}

console.log('=== ۶) پشتیبانِ شیتی که برای رونوشتِ تب‌به‌تب بزرگ است ===');
{
  const logs = [], kl = global.logLine_; global.logLine_ = (m) => { logs.push(m); };
  const mk = (id, tabs) => { const ss = new (SpreadsheetApp.create('x').constructor)('SRC', id);
    tabs.forEach(([n, rows, max]) => { const s = ss.insertSheet(n); s._d = rows; if (max) s._max = max; }); global.__SS[id] = ss; return ss; };
  const folder = DriveApp.__register('BAK234', 'BAK'), id = CFG.SOURCE_SCRIPTS[0].sheetId;
  const big = mk(id, [['RESULT', [['a']], 11677], ['Log', [['x']], 50]]);
  let copies = 0; big._s.forEach(s => { const c = s.copyTo; s.copyTo = function () { copies++; return c.apply(this, arguments); }; });
  const mkWas = SpreadsheetApp.create; let made = 0; SpreadsheetApp.create = function () { made++; return mkWas.apply(this, arguments); };
  const rec = {}, f = backupCopyOf_({ id, title: 'بزرگ' }, 'بزرگ — پشتیبان', folder, rec);
  ok('۶.۱ تبِ ۳۰۳٬۶۰۲ خانه‌ای مستقیم رونوشتِ کامل می‌گیرد', f._copyOf === id && /^makeCopy \(تبِ 303602 خانه/.test(rec.how), rec.how);
  ok('۶.۲ بی تلاشِ بیهوده، بی شیتِ خالیِ دورریخته، بی سطرِ خطا', copies === 0 && made === 0 && !logs.some(isErrorLine_), J(logs));
  mk(id, [['RESULT', [['a']], 11538]]);
  const rec2 = {}; backupCopyOf_({ id, title: 'کوچک' }, 'کوچک — پشتیبان', folder, rec2);
  ok('۶.۳ زیرِ حد همان راهِ بی‌اسکریپت (تب‌به‌تب)', rec2.how === 'tabs:1', rec2.how);
  SpreadsheetApp.create = mkWas; global.logLine_ = kl;
}

/** ردیف‌های گزارشی که کلید یا عنوانشان این تکه را دارد. */
function findingsOf_(part) {
  const sh = reportSheet(); if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, REPORT_HEADERS.length).getValues().filter(v => (String(v[RC.ID - 1]) + v[RC.TITLE - 1]).indexOf(part) !== -1);
}
console.log('\n✅ همهٔ ' + pass + ' سنجهٔ ۲۳.۴ گذشت.');
