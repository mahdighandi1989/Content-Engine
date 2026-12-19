/* ══ آزمونِ ۲۱.۷ — اعرابِ حداقلی، و «ساخته شد» در تقویم فقط پس از ساختِ واقعی ══
 * ۱) تسکِ ۱۸ دسامبر (Muse، به دستورِ صاحبِ برنامه): تشدیدِ خشن و مکثِ بد از «اعراب روی همهٔ حروف» در سه نقطه + سدِ چگالیِ ۱۲٪.
 * ۲) ۱۶ و ۱۹ دسامبر: «از همه جا» در دروازهٔ منبع لغو شد و ستونِ «آخرین تصمیم» باز «ساخته شد» بود. */
require('./lib/root.js');
const fs = require('fs');
require('./lib/mock.js');
const FILES = fs.readdirSync('src').filter(f => f.endsWith('.gs')).sort();
let src = ''; for (const f of FILES) src += '\n' + fs.readFileSync('src/' + f, 'utf8');
(0, eval)(src);
global.__PROPS['GEMINI_API_KEY'] = 'TEST';

let pass = 0;
const ok = (n, c, d) => { console.log('  ' + (c ? '✅' : '❌') + ' ' + n + (d ? ' — ' + d : ''));
  if (!c) throw new Error('FAILED: ' + n); pass++; };

console.log('=== ۱) سدِ چگالی: تشکیلِ حداقلی پذیرفته می‌شود، متنِ بی‌نشانه نه ===');
{
  const minimal = 'در این درس دربارهٔ هندسهٔ اُقلیدسی و نظریهٔ مَلِکِ فیلسوف صحبت می‌کنیم و می‌بینیم که چگونه ' +
                  'استدلالِ ریاضی از اصل‌های ساده آغاز می‌شود و به قضیه‌های بزرگ می‌رسد؛ این راه را قدم به قدم می‌رویم.';
  const plain = minimal.replace(/[\u064B-\u065F\u0670]/g, '');
  const L = (minimal.match(/[\u0621-\u064A\u066E-\u06FF]/g) || []).length;
  const M = (minimal.match(/[\u064B-\u0653\u0655-\u065F\u0670]/g) || []).length;
  ok('۱.۱ متنِ نمونه واقعاً کم‌نشانه است (زیرِ ۱۲٪)', M / L < 0.12 && M > 0, (M / L * 100).toFixed(1) + '٪');
  ok('۱.۲ hasTashkil_ تشکیلِ حداقلی را می‌پذیرد', hasTashkil_(minimal) === true);
  ok('۱.۳ متنِ بی‌هیچ نشانه همچنان رد است', hasTashkil_(plain) === false);
  ok('۱.۴ speakVowelledOk_ هم‌سو', speakVowelledOk_(plain, minimal) === true && speakVowelledOk_(plain, plain) === false);
  const keep = CFG.SPEAK_TASHKIL_MIN; CFG.SPEAK_TASHKIL_MIN = 0.12;
  ok('۱.۵ ابطال‌پذیر: با آستانهٔ قدیمِ ۱۲٪ همان متن رد می‌شد', hasTashkil_(minimal) === false);
  CFG.SPEAK_TASHKIL_MIN = keep;
}

console.log('=== ۲) هر سه نقطه همان یک قاعده را می‌خوانند ===');
{
  ok('۲.۰ قاعدهٔ مرجع: حداقلی، تشدیدِ مشروط، «نه تأکید»', /حداقلی/.test(SPEAK_MINIMAL_RULE) && /تشدید فقط وقتی/.test(SPEAK_MINIMAL_RULE) && /نه تأکید/.test(SPEAK_MINIMAL_RULE));
  const vz = String(vowelizePiece_);
  ok('۲.۱ vowelizePiece_: قاعدهٔ مرجع، بی «همهٔ حروف»', vz.indexOf('SPEAK_MINIMAL_RULE') !== -1 && !/همهٔ\*? حروف/.test(vz) && vz.indexOf('اعراب‌گذاریِ کامل') === -1);
  const fb = String(speakFillBare_);
  ok('۲.۲ speakFillBare_: قاعدهٔ مرجع در هر دو دور، بی «دست‌کم یک علامت»',
     (fb.match(/SPEAK_MINIMAL_RULE/g) || []).length >= 2 && fb.indexOf('دست‌کم یک علامت') === -1 && fb.indexOf('سکون، تشدید.') === -1);
  const en = fs.readFileSync('src/19_Enrich.gs', 'utf8');
  ok('۲.۳ درخواستِ غنی‌سازی: قاعدهٔ مرجع، بی «روی همهٔ حروف» و بی تشدیدِ «مُحَمَّد»',
     en.indexOf('SPEAK_MINIMAL_RULE') !== -1 && en.indexOf('روی همهٔ \' +\n        \'حروف') === -1 && en.indexOf('تشدید («مُحَمَّد»') === -1);
  ok('۲.۴ دام‌ها: تشدید مشروط است و «مُحَمَّد/اَوَّل» دیگر مثالِ واجب نیست',
     !SPEAK_TRAPS.some(t => /مُحَمَّد|اَوَّل/.test(t)) && SPEAK_TRAPS.some(t => /^تشدید فقط وقتی/.test(t)));
  const p21 = fs.readFileSync('docs/prompts/_PROMPT-enrich-v21.md', 'utf8');
  ok('۲.۵ پرامپتِ غنی‌سازی v21: (a) حداقلی، Shadda مشروط، سرِ فایل نسخهٔ ۲۱.۷',
     /minimal and targeted/.test(p21) && p21.indexOf('On *every* letter') === -1 && /Shadda: only where/.test(p21) && /برای نسخهٔ موتور: 21\.7/.test(p21));
}

console.log('=== ۳) پوشش و ترمیم فقط واژه‌هایی را می‌شمارند که علامت لازم دارند ===');
{
  const t = 'اینجا خیلی کار داریم و هندسه را می‌خوانیم';
  const cov = speakCover_(t);
  ok('۳.۱ واژه‌های رایج («اینجا»، «خیلی»، «کار») شمرده نمی‌شوند؛ «هندسه» شمرده می‌شود', cov.words >= 1 && cov.words <= 3, JSON.stringify(cov));
  const bw = speakBareWords_(t, 60);
  ok('۳.۲ ترمیم فقط واژهٔ غیرِ رایج را می‌پرسد', bw.indexOf('هندسه') !== -1 && bw.indexOf('اینجا') === -1 && bw.indexOf('خیلی') === -1, bw.join('،'));
  CFG.SPEAK_MINIMAL = false;
  ok('۳.۳ ابطال‌پذیر: با SPEAK_MINIMAL خاموش «اینجا» هم پرسیده می‌شد', speakBareWords_(t, 60).indexOf('اینجا') !== -1);
  CFG.SPEAK_MINIMAL = true;
  ok('۳.۴ SPEAK_SPARSE هم‌چنان نشانهٔ هدفمندِ واژهٔ کمیاب و هم‌نگاشت را نگه می‌دارد',
     speakSparse_('هَندِسه') === 'هَندِسه' && speakSparse_('مَرد') === 'مَرد');
}

console.log('=== ۴) تقویم: «ساخته شد» فقط پس از ساختِ واقعی ===');
{
  const hub = getHub_();
  const sh = () => calTab_(hub);
  const lastOf = key => {
    const s = sh(), v = s.getRange(2, 1, s.getLastRow() - 1, CAL_HEADERS.length).getValues();
    for (const r of v) if (String(r[CC.KEY - 1]) === key) return String(r[CC.LAST - 1]);
    return null;
  };
  const g = calGate_(ENRICH_SHOW_VARIETY, CFG.SHOW_NAME);
  ok('۴.۱ دروازه اجازه می‌دهد ولی «ساخته شد» نمی‌نویسد', g.ok === true && lastOf(ENRICH_SHOW_VARIETY).indexOf('ساخته شد') === -1 &&
     lastOf(ENRICH_SHOW_VARIETY).indexOf('روزِ ساخت') !== -1, lastOf(ENRICH_SHOW_VARIETY));
  const w = calOutcome_(ENRICH_SHOW_VARIETY, false, 'دروازهٔ منبع: در «مستند و مصاحبه» فقط 0 آیتمِ واجد ماند');
  ok('۴.۲ لغو ⇒ «ساخته نشد — علت»', /ساخته نشد — دروازهٔ منبع/.test(lastOf(ENRICH_SHOW_VARIETY)) && w === lastOf(ENRICH_SHOW_VARIETY), lastOf(ENRICH_SHOW_VARIETY));
  calOutcome_(ENRICH_SHOW_VARIETY, true, 'قسمتِ 122');
  ok('۴.۳ تحویل ⇒ «ساخته شد — قسمتِ N»', /ساخته شد — قسمتِ 122$/.test(lastOf(ENRICH_SHOW_VARIETY)), lastOf(ENRICH_SHOW_VARIETY));
  ok('۴.۴ برنامهٔ ناشناخته: هیچ ردیفی ساخته یا عوض نمی‌شود', calOutcome_('no-such-show', true, '') === false);
  ok('۴.۵ calOffToday_ و «تعطیل» دست نخورده: روزِ ساخت تعطیل نیست', calDecide_(['v', 'n', 'بله', 'همه', '', '', ''], calToday_()).indexOf('تعطیل') !== 0);
  const prod = fs.readFileSync('src/03_Producer.gs', 'utf8'), spc = fs.readFileSync('src/14_Special.gs', 'utf8');
  ok('۴.۶ سیم‌ها: پایانِ تحویلِ هر دو برنامه و هر دو درِ لغوِ «از همه جا» نتیجه را می‌نویسند',
     (prod.match(/calOutcome_\(ENRICH_SHOW_VARIETY, true/g) || []).length === 1 &&
     (prod.match(/calOutcome_\(ENRICH_SHOW_VARIETY, false/g) || []).length === 2 &&
     (spc.match(/calOutcome_\(ENRICH_SHOW_SPECIAL, true/g) || []).length === 1);
}

console.log('\n✅ ' + pass + ' سنجه سبز');
