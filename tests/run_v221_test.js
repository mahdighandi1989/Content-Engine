/* ══ آزمونِ ۲۲.۱ — ویدئوی نیمه‌کارهٔ درسِ ۱۲۹ ══
 * ۲۳ دسامبر: عنوانِ «شواهد کامل و نقد معرفت شهودی» ⇒ `ytAudioParts_` فایلِ «… — یکجا 2 از 2.wav» را «فایلِ کامل» گرفت و فقط
 * نیمهٔ دوم (۹:۳۶ از ۱۹:۱۵) رندر و منتشر شد. رانر «۳۰ از ۳۰ صحنه» گفت چون با نقشهٔ بریدهٔ خودش سنجید. */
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
const BPS = (Number(CFG.SAMPLE_RATE) || 24000) * 2;
const F = (name, sec) => ({ getName: () => name, getSize: () => 44 + Math.round(sec * BPS), getId: () => 'id-' + name });
const folderOf = files => ({ getFiles: () => { let i = 0; return { hasNext: () => i < files.length, next: () => files[i++] }; } });
const base = 'درس‌نامه — An Introduction To Philosophical Analysi — قسمت 129 — شواهد کامل و نقد معرفت شهودی';

console.log('=== ۱) گزینشِ صوت: واژهٔ عنوان ساختار را عوض نمی‌کند ===');
{
  const chunks = Array.from({ length: 10 }, (_, i) => F(base + ' — بخش ' + (i + 1) + '.wav', 115.5));
  // درایو «۲ از ۲» را اول می‌دهد — همان حالتِ ۲۳ دسامبر
  const files = [F(base + ' — یکجا 2 از 2.wav', 575.6), F(base + ' — یکجا 1 از 2.wav', 579.6)].concat(chunks);
  const a = ytAudioParts_(folderOf(files));
  ok('۱.۱ هر دو نیمه، به ترتیب (نه فقط «۲ از ۲»ای که «کامل» در عنوانش دارد)', a.parts.length === 2 &&
     /یکجا 1 از 2/.test(a.parts[0].getName()) && /یکجا 2 از 2/.test(a.parts[1].getName()) && a.kind === 'یکجا ×2', a.kind + ' · ' + a.parts.length);
  ok('۱.۲ مدتِ مستقلِ قسمت از «بخش N»ها', Math.abs(a.chunkSec - 1155) <= 1, String(a.chunkSec));
  const b = ytAudioParts_(folderOf([F('درس‌نامه — X — قسمت 5 — بخش 2 از درس — کامل.wav', 600)]));
  ok('۱.۳ فایلِ یکجای تک فقط با پسوندِ «— کامل»', b.parts.length === 1 && b.kind === 'کامل');
  const c = ytAudioParts_(folderOf([F('درس‌نامه — قسمت 7 — مرورِ کامل — بخش 1.wav', 60), F('درس‌نامه — قسمت 7 — مرورِ کامل — بخش 2.wav', 60)]));
  ok('۱.۴ «کامل» در عنوانِ تکه‌ها ⇒ همچنان تکه‌ها، به ترتیب', c.kind === 'بخش ×2' && /بخش 1\.wav$/.test(c.parts[0].getName()), c.kind);
  const d = ytAudioParts_(folderOf([F(base + ' — یکجا 2 از 2.wav', 575.6)]));
  ok('۱.۵ یکی از دو نیمه گم ⇒ هیچ (ناقص منتشر نمی‌شود)', !d.parts.length && /ناقص/.test(d.why), d.why);
}

console.log('=== ۲) دروازهٔ پیش از رندر: صوتِ برگزیده با مدتِ قسمت ===');
{
  ok('۲.۱ ۹:۳۶ در برابرِ ۱۹:۱۵ ⇒ رد', ytAudioWhole_({ chunkSec: 1155, kind: 'کامل' }, 576).ok === false);
  ok('۲.۲ ۱۹:۱۵ در برابرِ ۱۹:۱۵ ⇒ پذیرفته', ytAudioWhole_({ chunkSec: 1155 }, 1155).ok === true);
  ok('۲.۳ بی «بخش N» این سنجه چیزی نمی‌گوید (نه سد)', ytAudioWhole_({ chunkSec: 0 }, 576).ok === true);
  const yt = fs.readFileSync('src/27_YouTube.gs', 'utf8');
  ok('۲.۴ سیم: پیش از هر درخواستِ رندر، و expSec/expParts در هر سه درخواست', /var audChk = ytAudioWhole_\(aud, totalSec\);/.test(yt) &&
     (yt.match(/expSec: aud\.chunkSec \|\| totalSec, expParts: aud\.parts\.length/g) || []).length === 3, String((yt.match(/expSec: aud\.chunkSec/g) || []).length));
}

console.log('=== ۳) دروازهٔ سخت پیش از برداشت/انتشار — با قسمت، نه با نقشهٔ رانر ===');
{
  const row = { key: 'special:129', expParts: 2, expSec: 1155, audio: [{}, {}] };
  const bad = ytRenderVerify_(row, { parts: 1, seconds: 576, scenes: 30, want: 57, mode: 'scenes' });
  ok('۳.۱ ویدئوی ۱۲۹ِ ۲۳ دسامبر ⇒ رد، با هر سه علت', !bad.ok && /بخش/.test(bad.why) && /9:36|۹:۳۶/.test(bad.why) && /30 از 57/.test(bad.why), bad.why);
  ok('۳.۲ ۱۲۸ (۲ بخش، ۱۱۹۵ث، ۴۸/۴۸) ⇒ پذیرفته', ytRenderVerify_({ expParts: 2, expSec: 1190 }, { parts: 2, seconds: 1195, scenes: 48, want: 48, mode: 'scenes' }).ok);
  ok('۳.۳ special:95 (۶۳ از ۶۴) ⇒ پذیرفته — یکی دو صحنه کمتر از مرزِ مکث طبیعی است', ytRenderVerify_({ expParts: 3 }, { parts: 3, seconds: 1613, scenes: 63, want: 64, mode: 'scenes' }).ok);
  ok('۳.۴ ردیفِ پیش از ۲۲.۱ (بی expSec) با شمارِ audio سنجیده می‌شود', !ytRenderVerify_({ audio: [{}, {}] }, { parts: 1, seconds: 576 }).ok);
  const yt = fs.readFileSync('src/27_YouTube.gs', 'utf8');
  ok('۳.۵ سیم: ytRenderCollect_ پیش از ytRenderFetch_ می‌سنجد', /var gv = ytRenderVerify_\(pend\[i\], rec\);[\s\S]{0,900}var r = ytRenderFetch_\(pend\[i\], rec\.url\);/.test(yt));
  const rj = fs.readFileSync('tools/render.js', 'utf8');
  ok('۳.۶ رانر هم پیش از ساختن با expSec/expParts می‌سنجد', /Number\(it\.expParts\) && wavs\.length !== Number\(it\.expParts\)/.test(rj) && /Number\(it\.expSec\) && Math\.abs\(durSec/.test(rj));
}

console.log('=== ۴) نگه‌داشتن و ساختِ دوبارهٔ ۱۲۹ ===');
{
  ok('۴.۱ ۲۲.۴: همه آزاد (۱۲۹ از ۲۲.۲، ۱۳۰ و ۱۲۲ از ۲۲.۴)؛ سازوکار سرِ جا', ytHoldOf_({ key: 'special:130' }) === '' && ytHoldOf_({ show: 'variety', ep: 122 }) === '' &&
     (() => { CFG.YT_HOLD = { 'special:130': 'همه' }; const r = ytHoldOf_({ key: 'special:130' }) === 'همه'; CFG.YT_HOLD = {}; return r; })() &&
     ytHoldOf_({ key: 'special:129' }) === '' && ytHoldOf_({ key: 'special:128' }) === '');   // ۲۲.۲: ۱۲۹ آزاد شد
  const yt = fs.readFileSync('src/27_YouTube.gs', 'utf8');
  ok('۴.۲ سیم: «همه» پیش از نقشه و رندر؛ «انتشار» پس از رسیدنِ ویدئو و پیش از آپلود', /if \(hold === 'همه'\) \{ res\.waiting = true;/.test(yt) &&
     /if \(video && hold === 'انتشار'\) \{ res\.waiting = true;/.test(yt));
  const rp = JSON.parse(fs.readFileSync('docs/yt-replace.json', 'utf8'));
  ok('۴.۳ ساختِ دوبارهٔ ۱۲۹ در صفِ جایگزینی (ویدئوی موجود تا عمومی‌شدنِ تازه سرِ جایش؛ انتشار نگه داشته)', rp.items['special:129'] && rp.items['special:129'].tag === 'r1-22.1');
}

console.log('=== ۵) ۲۲.۲ — ویدئوی معیوبِ ۱۲۹ را مالک خصوصی کرد: دست نمی‌خورد ===');
{
  ok('۵.۱ ytHandsOff_ بی خواندنِ زنده و حتی با محافظِ خاموش', (() => { const k = CFG.YT_PRIVATE_HANDS_OFF; CFG.YT_PRIVATE_HANDS_OFF = false;
     const r = ytHandsOff_('7xHfw8hlglM', 'آزمون'); CFG.YT_PRIVATE_HANDS_OFF = k; return r === true; })());
  const yt = fs.readFileSync('src/27_YouTube.gs', 'utf8');
  ok('۵.۲ جایگزینی: قبلیِ مالک از پلی‌لیست بیرون نمی‌آید و Videos.update نمی‌گیرد', /if \(oldOff && its\[q\]\.videoId === cur\.oldVid\) continue;/.test(yt) &&
     /if \(!oldOff\) \{\s*if \(!ytQuotaTake_\(YT_COST\.videosUpdate/.test(yt));
  ok('۵.۳ ترتیبِ شبانه آن را نمی‌شناسد ⇒ جابه‌جا نمی‌شود', /YT_OWNER_PRIVATE \|\| \[\]\)\.indexOf\(vid\) !== -1\) continue;/.test(yt));
  const rp5 = JSON.parse(fs.readFileSync('docs/yt-replace.json', 'utf8')).items['special:129'] || {};
  ok('۵.۴ نسخهٔ کاملِ ۱۲۹ از درِ جایگزینیِ صریح (نه خودکار) بالا می‌رود — تنها دری که قسمتِ خصوصی را دوباره بالا می‌برد',
     rp5.tag === 'r1-22.1' && !rp5.auto && /!ytReplaceExplicit_\(item\) && ytHandsOff_\(prevRec\.videoId/.test(yt));
}

console.log('\n✅ ' + pass + ' سنجه سبز');
