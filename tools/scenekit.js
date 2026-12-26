/* scenekit — صحنه‌های مصورِ تمام‌صفحه، از ردیفِ صف به MP4 (۸.۳۱).
 *
 * ══ چرا این فایل هست ══
 * ۴ اکتبر، ویدئوی درسِ ۵۹: «فقط متن بود · نقاشی کو · متن‌ها می‌رفتن و
 * می‌اومدن و صدا اصلاً هماهنگ نبود». کارت‌های cardkit متن بودند و نقاشی زیرِ
 * پرده‌ای ۶۲٪ گم می‌شد. این‌جا نقش برعکس است: **تصویر خودِ محتواست**.
 *
 * ══ سه قول، و هر سه در کد ══
 *   ۱) **بی قابِ خالی.** صحنهٔ اول از ثانیهٔ صفر، آخری تا پایانِ صوت؛ صحنه‌ای
 *      که تصویرش نیامد، زمانش را به قبلی می‌دهد — هرگز سیاهی.
 *   ۲) **بی لرزش.** zoompan و crop هر دو روی پیکسلِ درست گرد می‌کنند و حرکتِ
 *      آرام را پله‌پله می‌کنند — همان «صفحه هی می‌لرزه»ِ ۳۰ سپتامبر. این‌جا
 *      `perspective` با درون‌یابی است: حرکت زیرپیکسلی و پیوسته. سنجیده شد:
 *      اختلافِ قاب‌به‌قاب با crop پله‌ای بود (۰ ⇒ ۰٫۸ ⇒ ۰)، با این یکنواخت (~۰٫۰۳).
 *   ۳) **هم‌زمان با گفتار، و سنجیده نه ادعاشده.** مرزِ هر صحنه از زمانِ واقعیِ
 *      جمله می‌آید (موتور) و این‌جا روی نزدیک‌ترین مکث می‌نشیند؛ و پس از ساخت،
 *      از **خودِ ویدئو** قابِ وسطِ هر صحنه برداشته و با تصویرِ همان صحنه مقایسه
 *      می‌شود (`qa`). موتور ویدئویی را که این سنجش ردش کند عمومی نمی‌کند.
 *
 * مرزِ این ماژول مثلِ cardkit: **چیزی دانلود و آپلود نمی‌کند.** ورودی
 * فایل‌های محلی است؛ شبکه کارِ render.js است.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const MARK = require('./cardkit/mark.js');
const K = require('./cardkit/draw.js');
const OVL = require('./overlay.js');

const SK = {
  w: 1920, h: 1080, fps: 24,
  xf: 0.6,            // میان‌محوی میانِ دو صحنه (ثانیه)
  zoom: 0.035,        // بیشینهٔ حرکت: ۳٫۵٪ از هر لبه — آرام، نه تبلیغ
  focusZoom: 0.14,    // حرکتِ معنادار (۸.۵۱): نزدیک‌شدن به کانون — موتور با `mv.z` می‌گوید
  clipXf: 0.8,        // میان‌محوِ کلیپِ آغاز به نقاشیِ همان صحنه (ثانیه)
  loopFrom: 4,        // ۱۵.۵: کلیپِ منبعی که دست‌کم این‌قدر از صحنه کوتاه‌تر است تکرار می‌شود، نه قابِ ساکن
  clipRest: 1.5,      // کلیپ دست‌کم این‌قدر زودتر از پایانِ صحنه تمام می‌شود
  group: 10,          // صحنه در هر دستهٔ ffmpeg (حافظه به دسته بند است، نه به قسمت)
  capFrom: 0.5, capTo: 7.0, capFade: 0.45,
  capY: 820, capH: 220,   // نوارِ زیرنویس: پایینِ قاب (قرصِ زیرنویس ۸۴ پیکسل بالاتر از لبه)
  snap: 2.5,          // بیشینهٔ جابه‌جاییِ مرز تا نزدیک‌ترین مکث (ثانیه)
  minSec: 4,          // صحنهٔ کوتاه‌تر از این دیده نمی‌شود ⇒ به قبلی می‌پیوندد
  qaMad: 30,          // بیشینهٔ اختلافِ میانگینِ خاکستری (۰ تا ۲۵۵) برای «همان تصویر»
  qaBlankSd: 6,       // انحرافِ معیارِ کمتر از این ⇒ قابِ خالی
  crf: 23, audioBps: 128000, capMB: 45
};

/** صحنه‌های معتبرِ یک ردیف؛ کمتر از سه ⇒ `null` (این حالت معنا ندارد). */
function scenesOf(it) {
  const a = it && it.scenes;
  if (!Array.isArray(a)) return null;
  const out = [];
  for (const x of a) {
    const url = String((x && x.url) || '').trim();
    // file:// فقط برای آزمون است؛ موتور همیشه https می‌نویسد (`ytDlUrl_`)
    if (!/^(https?|file):\/\//i.test(url)) continue;
    out.push({ n: Number(x.n) || out.length + 1, t0: Math.max(0, Number(x.t0) || 0),
               url: url, fileId: String(x.fileId || ''), caption: String(x.caption || '').trim(),
               ov: (x.ov && typeof x.ov === 'object') ? x.ov : null,
               mv: mvOf(x.mv), clip: clipOf(x.clip),
               fb: fbOf(x.fb), beat: String(x.beat || ''), sec: Number(x.sec) || 0,
               say: String((x && x.say) || '').trim(), media: mediaOf(x.media) });
  }
  out.sort((p, q) => p.t0 - q.t0);
  return out.length >= 3 ? out : null;
}

const clamp01 = v => Math.max(0, Math.min(1, v));

/** رسانهٔ منبعِ صحنه («از همه جا»، ۸.۹۶): نوع و تکهٔ گفتارِ کلیپ. نامعقول ⇒ null. */
function mediaOf(v) {
  if (!v || typeof v !== 'object') return null;
  const k = String(v.kind || '');
  if (k !== 'video' && k !== 'photo') return null;
  /* card/outro (۹.۰۱): کاورِ قسمت — محو با نوشتهٔ برداری، یا خودِ کاور سرِ موسیقیِ پایانی. cont (۹.۰۳): ادامهٔ همان
     کلیپ از جایی که صحنهٔ پیشینِ همین رسانه ایستاد. فهرستِ پرچم‌ها = `YT_MEDIA_FLAGS` در موتور. */
  return { kind: k, quote: String(v.quote || '').trim().slice(0, 160), intro: !!v.intro, teaser: !!v.teaser,
           card: !!v.card, outro: !!v.outro, cont: !!v.cont };
}

/* ══ حرکتِ معنادار (۸.۵۱) ══
 * موتور فقط وقتی `mv` می‌فرستد که هم «چه کند» (از توصیفِ صحنه: push/reveal) و هم
 * «کجا» (از داوری که خودِ تصویر را دیده) را دارد. هر چیزِ نامعقول ⇒ null، یعنی
 * همان حرکتِ آرامِ قبلی: اشارهٔ نادرست بدتر از هیچ است. */
function mvOf(v) {
  if (!v || typeof v !== 'object') return null;
  const k = String(v.k || '');
  const x = Number(v.x), y = Number(v.y);
  if (['push', 'reveal', 'travel'].indexOf(k) === -1 || !isFinite(x) || !isFinite(y)) return null;
  const z = Number(v.z);
  return { k: k, x: clamp01(x), y: clamp01(y),
           z: isFinite(z) && z > 0 ? Math.max(0.02, Math.min(0.25, z)) : SK.focusZoom };
}

/** جعبهٔ کانون از داور (۸.۵۶): مرکز و اندازه، نسبتی از قاب. نامعقول ⇒ null. */
function fbOf(v) {
  if (!v || typeof v !== 'object') return null;
  const x = Number(v.x), y = Number(v.y), w = Number(v.w), h = Number(v.h);
  if (![x, y, w, h].every(isFinite) || w <= 0 || h <= 0 || w > 1 || h > 1) return null;
  return { x: clamp01(x), y: clamp01(y), w: w, h: h };
}

/**
 * جعبهٔ پیکسلیِ کانون برای جاگذاریِ کارت — کمی بزرگ‌تر، چون دوربین تا `SK.zoom` به آن
 * نزدیک می‌شود و لبه‌اش نباید زیرِ کارت برود.
 */
function fbBox(fb) {
  if (!fb) return null;
  const g = 1.18;
  const w = fb.w * SK.w * g, h = fb.h * SK.h * g;
  return { x: fb.x * SK.w - w / 2, y: fb.y * SK.h - h / 2, w: w, h: h };
}

/**
 * گذارِ میانِ دو صحنه (۸.۵۶) — از معنا، نه یکی برای همه. تا ۸.۵۵ همه «fade» بود و
 * همراهِ حرکتِ فقط‌بزرگ‌نمایی، او دید «جلوه‌ها صرفاً در حدِ زوم اوت و زوم این». حالا:
 * بخشِ تازهٔ درس ⇒ گذر از سیاهیِ کوتاه (فصلِ تازه)؛ لحظهٔ روایت ⇒ حل‌شدن؛ ایدهٔ تازه ⇒
 * لغزشِ نرم به جهتِ خواندنِ فارسی، یکی‌درمیان با محوِ ساده تا تکراری نشود. مدت همیشه
 * `SK.xf` است — حسابِ زمان‌بندی به آن بسته است.
 */
function xfadeOf(prev, cur, k) {
  if (!cur) return 'fade';
  /* ══ رسانهٔ منبع: گذارهای بیشتر (۸.۹۶) ══ «جلوه‌ها نه فقط زوم این و زوم اوت، خیلی بیشتر». هر
     گذار با مدتِ همان `SK.xf` (حسابِ زمان به آن بسته است). از کلیپ به کلیپ «حل‌شدن» (برشِ تند
     میانِ دو تصویرِ متحرک چشم را می‌زند)، به عکس یا از عکس چرخشی از فهرست. */
  if (cur.media) {
    if (cur.same) return 'fade';                 // ۲۳.۷: همان عکس، همان جا، همان حرکت — «دایره» و «لغزش» آن را عکسی تازه نشان می‌داد
    if (prev && prev.media && prev.media.kind === 'video' && cur.media.kind === 'video') return 'dissolve';
    const L = ['smoothright', 'circleopen', 'fade', 'wiperight', 'zoomin', 'slideright', 'radial', 'dissolve'];
    return L[k % L.length];
  }
  if (prev && cur.sec && prev.sec && cur.sec !== prev.sec) return 'fadeblack';
  if (cur.beat === 'روایت') return 'dissolve';
  return k % 2 ? 'smoothright' : 'fade';
}

/** کلیپِ آغاز (۸.۵۱): نشانی و مدتش. نامعقول ⇒ null و صحنه همان نقاشیِ ثابت است. */
function clipOf(v) {
  if (!v || typeof v !== 'object') return null;
  const url = String(v.url || '').trim();
  if (!/^(https?|file):\/\//i.test(url)) return null;
  const sec = Number(v.sec);
  return { url: url, sec: isFinite(sec) && sec > 0 ? Math.min(20, sec) : 8 };
}

/** وسطِ هر مکث در صوت — جایی که عوض‌شدنِ تصویر به چشم «سرِ جمله» می‌آید. */
function silences(ff, wav) {
  const r = spawnSync(ff, ['-hide_banner', '-nostats', '-i', wav,
    '-af', 'silencedetect=noise=-35dB:d=0.25', '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const out = [];
  let s = null;
  for (const line of String(r.stderr || '').split('\n')) {
    let m = line.match(/silence_start: (-?[0-9.]+)/);
    if (m) s = Number(m[1]);
    m = line.match(/silence_end: ([0-9.]+)/);
    if (m && s !== null) { out.push((Math.max(0, s) + Number(m[1])) / 2); s = null; }
  }
  return out;
}

/**
 * زمان‌بندی: مرزها روی مکث، بی شکاف، بی سرریز.
 * @return {Array<{i:number, t0:number, d:number}>} به ترتیب، جمعِ d = مدتِ صوت
 */
function timeline(scenes, durSec, sil) {
  const dur = Math.max(1, Number(durSec) || 1);
  const sl = (sil || []).slice().sort((a, b) => a - b);
  const near = t => {
    let best = t, bd = SK.snap + 1;
    for (const x of sl) { const d = Math.abs(x - t); if (d < bd) { bd = d; best = x; } if (x > t + SK.snap) break; }
    return bd <= SK.snap ? best : t;
  };
  const b = [0];
  for (let i = 1; i < scenes.length; i++) {
    let t = Math.min(dur, near(scenes[i].t0));
    if (t - b[b.length - 1] < SK.minSec) { b.push(null); continue; }   // خیلی کوتاه ⇒ ادغام
    b.push(t);
  }
  const out = [];
  for (let i = 0; i < scenes.length; i++) {
    if (b[i] === null) continue;
    let j = i + 1;
    while (j < scenes.length && b[j] === null) j++;
    const end = j < scenes.length ? b[j] : dur;
    if (end - b[i] > 0.05) out.push({ i: i, t0: Math.round(b[i] * 100) / 100,
                                      d: Math.round((end - b[i]) * 1000) / 1000 });
  }
  return out;
}

/* ══ پنجرهٔ بلندتر، بعد بریدن — چیزی که فقط دیدنِ کاور نشانش داد ══
   `--window-size` اندازهٔ **پنجره** است نه نمای صفحه؛ نمای صفحه کوتاه‌تر
   درمی‌آید و ته‌اش سیاه می‌مانَد. همان چیزی که cardkit با ۱۹۲۰×۱۲۰۰ دور می‌زند.
   پس پنجره بلندتر گرفته و نتیجه دقیقاً به w×h بریده می‌شود. */
function shoot(exe, html, png, w, h, ffRun) {
  const f = png + '.html';
  fs.writeFileSync(f, pinFrame(html, w, h));
  const raw = png.replace(/\.png$/, '') + '.raw.png';
  execFileSync(exe, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--window-size=' + w + ',' + (h + 240),
    '--default-background-color=00000000', '--screenshot=' + raw, 'file://' + f], { stdio: 'ignore' });
  if (ffRun) ffRun(['-i', raw, '-vf', 'crop=' + w + ':' + h + ':0:0', '-frames:v', '1', png]);
  else fs.renameSync(raw, png);
  return png;
}

/**
 * قاب را به بدنه بدوز (۸.۶۸).
 * پنجره ۲۴۰ پیکسل بلندتر از قاب است و بعد بریده می‌شود؛ هر چیزِ `position:absolute`ی که
 * نیایِ جای‌گیرنده نداشت (`bottom`، `top:50%`، `inset:0`) خودش را با **پنجره** می‌سنجید، نه با
 * قاب. نتیجه‌اش را بیننده دید: زیرنویسِ صحنه نیمه‌بریده، نامِ مجموعه روی کاورِ پلی‌لیست از پایین
 * بیرون، و تیترِ کاورِ ویدئو ۱۲۰ پیکسل پایین‌تر از وسط. بدنه با اندازهٔ دقیقِ قاب و `relative`
 * همان نیاست — یک جا، برای همهٔ صفحه‌هایی که این‌جا کشیده می‌شوند.
 */
function pinFrame(html, w, h) {
  const css = '<style>html{width:' + w + 'px;height:' + h + 'px;overflow:hidden}' +
    'body{position:relative!important;width:' + w + 'px!important;height:' + h + 'px!important;' +
    'margin:0!important;overflow:hidden!important}</style>';
  const s = String(html || '');
  const m = /<meta charset="utf-8">/i.exec(s);
  return m ? s.slice(0, m.index + m[0].length) + css + s.slice(m.index + m[0].length) : css + s;
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** زیرنویسِ کوتاهِ پایینِ قاب، روی زمینهٔ شفاف. */
function captionHtml(text) {
  return '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:' + SK.w +
    'px;height:' + SK.h + 'px;background:transparent;overflow:hidden}' +
    '.c{position:absolute;bottom:84px;left:50%;transform:translateX(-50%);direction:rtl;' +
    'font-family:' + K.FONT + ';font-size:50px;font-weight:700;color:#fff;' +
    'background:rgba(8,12,22,.66);padding:14px 38px 18px;border-radius:20px;white-space:nowrap;' +
    'box-shadow:0 6px 24px rgba(0,0,0,.25)}</style><div class="c">' + esc(text) + '</div>';
}

/** نشانِ کانال در یک گوشه، روی زمینهٔ شفاف — همان طرحِ cardkit، رنگِ روشن. */
function markHtml(mark, corner, light) {
  /* روی زمینهٔ روشن جوهرِ تیره و هالهٔ روشن؛ روی تیره برعکس (۸.۴۵). یک رنگِ
     ثابت یعنی نشانی که در نیمی از صحنه‌ها دیده نمی‌شود. */
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + SK.w + '" height="' + SK.h +
    '" viewBox="0 0 ' + SK.w + ' ' + SK.h + '" font-family="' + K.FONT.replace(/"/g, "'") + '">' +
    MARK.draw({ corner: corner, W: SK.w, H: SK.h, M: 70, handle: mark.handle, name: mark.name,
                logo: mark.logo, ink: light ? '#1C2230' : '#FFFFFF', size: 76,
                halo: light ? 0.42 : 0.45, haloColor: '#000000',
                opacity: Math.max(0.35, Number(mark.opacity) || 0.5) }) +
    '</svg>';
  return '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent;' +
    'overflow:hidden}svg{display:block}</style>' + svg;
}

/**
 * کاورِ بندانگشتی: نقاشیِ خودِ درس، تمام‌قاب، و عنوان روی سایه‌ای نرم در
 * سمتِ راست. ۱۲۸۰×۷۲۰ JPEG، زیرِ سقفِ ۲ مگابایتِ یوتیوب.
 */
function coverHtml(imgData, it) {
  const title = String(it.coverTitle || it.title || '').trim();
  const kicker = String(it.coverKicker || '').trim();
  const foot = String(it.coverFoot || '').trim();
  const fs1 = title.length > 30 ? 62 : (title.length > 20 ? 70 : 80);
  return '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:1280px;height:720px;' +
    'overflow:hidden;background:#111}' +
    '.bg{position:absolute;inset:0;background:url(' + imgData + ') center/cover no-repeat}' +
    '.sh{position:absolute;inset:0;background:linear-gradient(270deg,rgba(6,10,20,.86) 0%,' +
    'rgba(6,10,20,.62) 38%,rgba(6,10,20,0) 64%)}' +
    '.t{position:absolute;right:56px;top:50%;transform:translateY(-50%);width:560px;direction:rtl;' +
    'font-family:' + K.FONT + ';color:#fff;text-align:right}' +
    '.k{font-size:28px;font-weight:600;opacity:.88;margin-bottom:14px}' +
    '.h{font-size:' + fs1 + 'px;font-weight:800;line-height:1.28;text-shadow:0 3px 16px rgba(0,0,0,.45)}' +
    '.f{display:inline-block;margin-top:22px;font-size:30px;font-weight:700;background:#F2C14E;' +
    'color:#1b1b1b;padding:6px 22px 10px;border-radius:14px}</style>' +
    '<div class="bg"></div><div class="sh"></div><div class="t">' +
    (kicker ? '<div class="k">' + esc(kicker) + '</div>' : '') +
    '<div class="h">' + esc(title) + '</div>' +
    (foot ? '<div class="f">' + esc(foot) + '</div>' : '') + '</div>';
}

/**
 * کاورِ مربعِ پلی‌لیست (۸.۵۵) — ۱۴۰۰×۱۴۰۰، چون یوتیوب برای `playlistImages`
 * نسبتِ ۱:۱ می‌خواهد و پادکست بی آن پذیرفته نمی‌شود. اسلایدزِ موتور مربع
 * نمی‌سازد (اندازه را دور می‌ریزد)، پس این‌جا کشیده می‌شود.
 *
 * پس‌زمینه: نقاشیِ نخستین درسِ صحنه‌ایِ همان مجموعه اگر هست (`artData`)، وگرنه
 * پالتِ سبکِ مجموعه. نامِ مجموعه درشت و پایین، نامِ برنامه کوچک و بالا — در
 * اندازهٔ تمبرِ پستی همین دو خوانده می‌شوند و بس.
 */
function plCoverHtml(pc, artData) {
  const pal = (pc && pc.pal) || {};
  const bg = /^#[0-9a-fA-F]{3,8}$/.test(String(pal.bg || '')) ? pal.bg : '#0F172A';
  const fg = /^#[0-9a-fA-F]{3,8}$/.test(String(pal.fg || '')) ? pal.fg : '#F8FAFC';
  const ac = /^#[0-9a-fA-F]{3,8}$/.test(String(pal.ac || '')) ? pal.ac : '#38BDF8';
  const name = String((pc && pc.name) || '').trim();
  /* نامِ برنامه و سرتیتر فقط وقتی چیزی به نام می‌افزایند: «از همه جا از همه رنگ»
     هر سه را یکی دارد و تکرارش روی کاور یعنی همان واژه سه بار. */
  const show0 = String((pc && pc.show) || '').trim();
  const show = show0 && show0 !== name ? show0 : '';
  const kicker0 = String((pc && pc.kicker) || '').trim();
  const kicker = kicker0 && kicker0 !== name && kicker0 !== show ? kicker0 : '';
  const n = name.length;
  const fs1 = n > 46 ? 84 : (n > 30 ? 100 : (n > 18 ? 118 : 140));
  const ink = artData ? '#FFFFFF' : fg;
  return '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:1400px;height:1400px;' +
    'overflow:hidden;background:' + bg + '}' +
    (artData
      ? '.bg{position:absolute;inset:0;background:url(' + artData + ') center/cover no-repeat}' +
        '.sh{position:absolute;inset:0;background:linear-gradient(0deg,rgba(6,10,20,.90) 0%,' +
        'rgba(6,10,20,.55) 42%,rgba(6,10,20,.08) 70%,rgba(6,10,20,.30) 100%)}'
      : '.bg{position:absolute;inset:0;background:radial-gradient(circle at 78% 18%,' + ac + '40 0%,' +
        bg + ' 62%)}.sh{position:absolute;left:0;right:0;bottom:0;height:22px;background:' + ac + '}' +
        '.ring{position:absolute;width:820px;height:820px;left:-260px;top:-240px;border-radius:50%;' +
        'border:64px solid ' + ac + '26}.ring2{position:absolute;width:300px;height:300px;right:150px;' +
        'top:250px;border-radius:50%;background:' + ac + '1f}') +
    '.top{position:absolute;top:84px;right:96px;direction:rtl;text-align:right;' +
    'font-family:\'Vazirmatn\',\'Noto Sans Arabic\',sans-serif;font-size:46px;font-weight:700;color:' +
    (artData ? '#FFFFFF;background:rgba(6,10,20,.62);padding:10px 30px 16px;border-radius:18px' : ac) + ';' +
    'letter-spacing:0}' +
    '.t{position:absolute;right:96px;left:96px;bottom:140px;direction:rtl;text-align:right;' +
    'font-family:\'Vazirmatn\',\'Noto Sans Arabic\',sans-serif;color:' + ink + '}' +
    '.k{font-size:44px;font-weight:600;opacity:.88;margin-bottom:22px}' +
    '.h{font-size:' + fs1 + 'px;font-weight:800;line-height:1.25;' +
    (artData ? 'text-shadow:0 4px 22px rgba(0,0,0,.5)' : '') + '}' +
    '.bar{width:180px;height:12px;border-radius:6px;background:' + ac + ';margin-top:40px}</style>' +
    '<div class="bg"></div><div class="sh"></div>' +
    (artData ? '' : '<div class="ring"></div><div class="ring2"></div>') +
    (show ? '<div class="top">' + esc(show) + '</div>' : '') +
    '<div class="t">' + (kicker && kicker !== show ? '<div class="k">' + esc(kicker) + '</div>' : '') +
    '<div class="h">' + esc(name) + '</div><div class="bar"></div></div>';
}

/**
 * بنرِ کانال (۸.۸۸) — ۲۵۶۰×۱۴۴۰. اسلایدزِ موتور صفحهٔ بزرگ‌تر از ۹۶۰×۵۴۰ نمی‌سازد
 * و یوتیوب بنرِ زیرِ ۲۰۴۸×۱۱۵۲ را نمی‌پذیرد؛ پس این‌جا کشیده می‌شود. هر نوشته‌ای
 * درونِ **ناحیهٔ امنِ** وسط (۱۵۴۶×۴۲۳) است: گوشی فقط همان را نشان می‌دهد.
 */
function bannerHtml(bn) {
  const pal = (bn && bn.pal) || {};
  const okc = c => /^#[0-9a-fA-F]{3,8}$/.test(String(c || ''));
  const bg = okc(pal.bg) ? pal.bg : '#0F172A';
  const fg = okc(pal.fg) ? pal.fg : '#F8FAFC';
  const ac = okc(pal.ac) ? pal.ac : '#38BDF8';
  const name = String((bn && bn.name) || '').trim();
  const tag = String((bn && bn.tagline) || '').trim();
  const sp = String((bn && bn.special) || '').trim();
  const fsN = name.length > 30 ? 92 : (name.length > 20 ? 112 : 128);
  return '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:2560px;height:1440px;' +
    'overflow:hidden;background:' + bg + '}' +
    '.bg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,' + ac + '33 0%,' + bg + ' 58%)}' +
    '.r1{position:absolute;width:1300px;height:1300px;left:-420px;top:-520px;border-radius:50%;border:90px solid ' + ac + '22}' +
    '.r2{position:absolute;width:900px;height:900px;right:-260px;bottom:-420px;border-radius:50%;background:' + ac + '1a}' +
    '.bar{position:absolute;left:0;right:0;top:1238px;height:58px;background:' + ac + '}' +
    '.safe{position:absolute;left:507px;top:508px;width:1546px;height:423px;display:flex;flex-direction:column;' +
    'align-items:center;justify-content:center;direction:rtl;text-align:center;' +
    'font-family:\'Vazirmatn\',\'Noto Sans Arabic\',sans-serif;color:' + fg + '}' +
    '.n{font-size:' + fsN + 'px;font-weight:800;line-height:1.2}' +
    '.t{font-size:54px;font-weight:600;color:' + ac + ';margin-top:18px}' +
    '.s{font-size:44px;font-weight:500;opacity:.9;margin-top:22px}</style>' +
    '<div class="bg"></div><div class="r1"></div><div class="r2"></div><div class="bar"></div>' +
    '<div class="safe"><div class="n">' + esc(name) + '</div>' +
    (tag ? '<div class="t">' + esc(tag) + '</div>' : '') +
    (sp ? '<div class="s">' + esc(sp) + '</div>' : '') + '</div>';
}

/** درازیِ راهِ «travel» به نسبتِ پهنای تصویر، پس از ماندن در قاب. */
function travelPath(mv, amp) {
  const Z = Math.min(amp || mv.z, mv.z), inR = v => Math.max((1 - Z) / 2, Math.min((1 + Z) / 2, v));
  return Math.hypot(inR(mv.x) - inR(1 - mv.x), (inR(mv.y) - inR(0.5)) * 9 / 16);
}

/**
 * حرکتِ صحنهٔ g.
 * بی `mv`: حرکتِ آرامِ قبلی — بزرگ‌نمایی، کوچک‌نمایی، یا لغزشِ افقی، یکی‌درمیان.
 * با `mv` (۸.۵۱): بزرگ‌نمایی **حولِ کانون** — نقطهٔ کانون روی صفحه ثابت می‌مانَد و
 * بقیهٔ تصویر از آن دور می‌شود، پس چشم به همان چیزی می‌رود که گوینده درباره‌اش
 * حرف می‌زند. `push` = به کانون نزدیک شو؛ `reveal` = از کانون عقب برو تا کل دیده
 * شود. برشِ [px·W·s، W−(1−px)·W·s] برای هر px در [۰،۱] درونِ تصویر است، پس
 * هرگز از قاب بیرون نمی‌زند. نرم‌شدنِ آغاز و پایان (p²(3−2p)) تا حرکت «شروع» و
 * «تمام» شود، نه اینکه ناگهان بایستد. `amp` سقفِ حرکت را برای صحنهٔ نوشته‌دار
 * پایین می‌آورد: نوشته جایش را از تصویرِ ساکن گرفته است.
 */
function motion(g, N, mv, amp) {
  const p = 'min(1,(on/' + N + '))';
  const e = '(' + p + '*' + p + '*(3-2*' + p + '))';
  const rect = (L, T, Wc, Hc) => ({ x0: L, y0: T, x1: '(' + L + '+' + Wc + ')', y1: T,
                                    x2: L, y2: '(' + T + '+' + Hc + ')', x3: '(' + L + '+' + Wc + ')', y3: '(' + T + '+' + Hc + ')' });
  /* کانونِ نزدیکِ وسط راهی برای گذر ندارد (۲۲.۶: ۷۶ پیکسل در ۸۸ ثانیه) ⇒ همان کانون، با نزدیک‌شدن. */
  if (mv && mv.k === 'travel' && travelPath(mv, amp) < 0.4 * Math.min(amp || mv.z, mv.z)) mv = Object.assign({}, mv, { k: 'push' });
  if (mv && mv.k === 'travel') {
    /* ══ گذر به‌سوی کانون (۸.۵۶) ══
       دوربین از سمتِ دیگرِ تصویر راه می‌افتد و به همان عنصری می‌رسد که گوینده درباره‌اش
       حرف می‌زند — وقتی متن «از این به آن» می‌رود. بزرگ‌نماییِ ثابت، فقط جابه‌جایی؛ پنجره
       همیشه درونِ تصویر می‌مانَد.
       ۲۲.۶: پیش از این راه از بیرونِ جای ممکن شروع و همان‌جا تمام می‌شد و `max/min` آن دو سرِ راه را می‌بُرید — دوربین فقط
       وسطِ صحنه تکان می‌خورد و پیش و پس از آن ایستاده بود (special:130: صحنهٔ ۳۰ ثانیه‌ای، ۱۲٫۶ ثانیه بی‌حرکت در یک سر). حالا
       دو سرِ راه خودشان درونِ جای ممکن‌اند: همان آغاز و همان پایان، ولی پخش در کلِ صحنه. */
    const Z = Math.min(amp || mv.z, mv.z);
    const Wc = '(W*' + (1 - Z).toFixed(4) + ')', Hc = '(H*' + (1 - Z).toFixed(4) + ')';
    const inR = v => Math.max((1 - Z) / 2, Math.min((1 + Z) / 2, v)).toFixed(4);
    const c0x = inR(1 - mv.x), c0y = inR(0.5), c1x = inR(mv.x), c1y = inR(mv.y);
    const cx = '(' + c0x + '+(' + c1x + '-' + c0x + ')*' + e + ')';
    const cy = '(' + c0y + '+(' + c1y + '-' + c0y + ')*' + e + ')';
    const L = 'max(0,min(W-' + Wc + ',' + cx + '*W-' + Wc + '/2))';
    const T = 'max(0,min(H-' + Hc + ',' + cy + '*H-' + Hc + '/2))';
    return rect(L, T, Wc, Hc);
  }
  if (mv) {
    const Zf = Math.min(amp || mv.z, mv.z).toFixed(4);
    const sz = '(' + Zf + '*' + (mv.k === 'reveal' ? '(1-' + e + ')' : e) + ')';
    const px = mv.x.toFixed(4), py = mv.y.toFixed(4);
    const L = '(' + px + '*W*' + sz + ')', T = '(' + py + '*H*' + sz + ')';
    const R = '(W-(1-' + px + ')*W*' + sz + ')', B = '(H-(1-' + py + ')*H*' + sz + ')';
    return { x0: L, y0: T, x1: R, y1: T, x2: L, y2: B, x3: R, y3: B };
  }
  /* ══ بی کانون: شش حرکتِ آرام، نه دو (۸.۵۶) ══
     تا ۸.۵۵ صحنه‌ای که کانون نداشت فقط بزرگ‌نمایی، کوچک‌نمایی یا یک لغزشِ افقی می‌گرفت
     و او دید «جلوه‌ها صرفاً در حدِ زوم این و زوم اوت». حالا: نزدیک‌شدن، گذرِ راست‌به‌چپ
     (جهتِ خواندنِ فارسی)، دورشدن، پایین‌آمدن، گذرِ چپ‌به‌راست، و نزدیک‌شدنِ مورب —
     همه نرم‌آغاز و نرم‌پایان، همه درونِ تصویر. */
  const z = SK.zoom, v = g % 6;
  if (v === 1 || v === 3 || v === 4) {
    const Wc = '(W*' + (1 - 2 * z).toFixed(4) + ')', Hc = '(H*' + (1 - 2 * z).toFixed(4) + ')';
    const span = (2 * z).toFixed(4);
    if (v === 3) return rect('(W*' + z.toFixed(4) + ')', '(H*' + span + '*' + e + ')', Wc, Hc);
    const L = v === 1 ? '(W*' + span + '*(1-' + e + '))' : '(W*' + span + '*' + e + ')';
    return rect(L, '(H*' + z.toFixed(4) + ')', Wc, Hc);
  }
  if (v === 5) {
    const sz = '(' + (2 * z).toFixed(4) + '*' + e + ')';
    const L = '(0.7*W*' + sz + ')', T = '(0.3*H*' + sz + ')';
    const R = '(W-0.3*W*' + sz + ')', B = '(H-0.7*H*' + sz + ')';
    return { x0: L, y0: T, x1: R, y1: T, x2: L, y2: B, x3: R, y3: B };
  }
  const Z = v === 0 ? '(' + z.toFixed(4) + '*' + e + ')' : '(' + z.toFixed(4) + '*(1-' + e + '))';
  return { x0: Z + '*W', y0: Z + '*H', x1: 'W-' + Z + '*W', y1: Z + '*H',
           x2: Z + '*W', y2: 'H-' + Z + '*H', x3: 'W-' + Z + '*W', y3: 'H-' + Z + '*H' };
}

/** نرخِ بیتِ مجاز تا فایل زیرِ سقفِ موتور بماند. */
function vmaxFor(durSec) {
  const d = Math.max(1, Number(durSec) || 1);
  return Math.max(120000, Math.floor((SK.capMB * 1024 * 1024 * 8) / d) - SK.audioBps);
}

/**
 * ساختِ ویدئو.
 * @param ctx {ff, exe, wav, durSec, dest, dir, imgs:{n:file}, mark, notes}
 */
/** ۱۵.۵: کلیپِ منبع در صحنه — کلِ صحنه (`only`)، تکرارشونده (`loop`)، یا کلیپ و سپس آخرین قاب (کمبودِ کوچک). */
function fullPlan(len, want) {
  const only = len >= want - 0.05;
  const loop = !only && want - len >= SK.loopFrom;
  return { only: only || loop, loop: loop };
}

function build(it, ctx) {
  const scenes = scenesOf(it);
  if (!scenes) throw new Error('کمتر از سه صحنه');
  const notes = ctx.notes || [];
  // تصویری که نیامد ⇒ صحنه‌اش به قبلی می‌پیوندد (هرگز قابِ خالی)
  const have = scenes.filter(s => ctx.imgs[String(s.n)]);
  if (have.length < 3) throw new Error('کمتر از سه تصویرِ صحنه رسید');
  if (have.length < scenes.length) notes.push((scenes.length - have.length) + ' صحنه تصویر نگرفت و به قبلی پیوست');
  have[0].t0 = 0;
  /* ۲۳.۷: کارت کنارِ عکس (`render.prepMedia`): سمتش نیمهٔ خالی است و جعبهٔ عکس سدِ جاگذاری — سنجهٔ شلوغی حاشیهٔ سفیدِ صفحه را
     «جای خالی» می‌دید و کارت روی خودِ متن می‌نشست. */
  have.forEach(s => {
    const b = ctx.beside && ctx.beside[String(s.n)];
    if (ctx.same && ctx.same[String(s.n)]) s.same = true;
    if (b && s.ov) { s.ov = Object.assign({}, s.ov, { side: b.side }); s.photoBox = b.box; }
  });
  const sil = silences(ctx.ff, ctx.wav);
  const tl = timeline(have, ctx.durSec, sil);
  const snapped = tl.filter((x, k) => k && Math.abs(x.t0 - have[x.i].t0) > 0.05).length;

  /* لایه‌های شفاف: زیرنویس‌ها و نشان (هر گوشه یک بار). هر کدام **به اندازهٔ
     خودش بریده می‌شود** و همان‌جا می‌نشیند: آمیختنِ یک PNGِ تمام‌قابِ شفاف روی
     هر قاب، سنجیده شد، رندر را تقریباً دو برابر کند می‌کرد — برای چند صد
     پیکسل که واقعاً چیزی دارند. */
  const capFile = {}, markFile = {}, markPos = {};
  const crop = (src, x, y, w, h, out) => {
    ctx.ffRun(['-i', src, '-vf', 'crop=' + w + ':' + h + ':' + x + ':' + y, '-frames:v', '1', out]);
    return out;
  };
  /* ══ نوشتهٔ رویِ نقاشی (۸.۴۵) ══
     جای نوشته از خودِ تصویر و دور از گوشهٔ نشانِ همان صحنه. صحنه‌ای که نوشته
     گرفت، زیرنویسِ پایین نمی‌گیرد — دو نوشته روی یک قاب، شلوغی است نه معنا.
     تصویری که جای خالی ندارد نوشته نمی‌گیرد و **شمرده** می‌شود (`ovStat`). */
  /* ══ کلیپِ آغاز (۸.۵۱) ══
     کلیپ از روی **همان نقاشی** ساخته شده؛ پس می‌آید، و پیش از پایانش با میان‌محو به
     همان نقاشی برمی‌گردد که بقیهٔ صحنه را پر می‌کند. صحنه‌ای که برای کلیپ کوتاه است،
     کلیپ نمی‌گیرد و **گفته می‌شود** — کلیپِ بریده‌ای که وسطِ حرکت قطع شود بدتر از نقاشیِ
     ساکن است. نوشته و زیرنویس پس از کلیپ می‌آیند: روی حرکت، نوشته جایش را گم می‌کند. */
  const clipPlan = {}, clipStat = { asked: 0, used: 0, why: [] };
  /* ══ رسانهٔ منبع (۸.۹۶): کلیپ **خودِ صحنه** است، نه آغازِ آن ══
     کلیپِ آغازِ درس‌نامه چند ثانیه می‌آید و به نقاشی برمی‌گردد. کلیپِ منبعِ «از همه جا» همان چیزی
     است که گوینده درباره‌اش حرف می‌زند، پس تا پایانِ صحنه می‌ماند (`only`)؛ فقط اگر کوتاه‌تر از
     صحنه باشد، به آخرین قابِ خودش (با حرکتِ آرام) میان‌محو می‌شود. نوشته و زیرنویس روی کلیپ
     می‌نشینند (`shiftOf` صفر): کلیپِ عمودی دو حاشیهٔ تارِ ساکن دارد و جای نوشته همان‌جاست. */
  const fullOf = k => !!(ctx.full && ctx.full[String(have[tl[k].i].n)]);
  tl.forEach((x, k) => {
    const s = have[x.i];
    const full = fullOf(k);
    if (!s.clip && !full) return;
    clipStat.asked++;
    const cfile = ctx.clips && ctx.clips[String(s.n)];
    if (!cfile) { clipStat.why.push('صحنهٔ ' + s.n + ': کلیپ نرسید'); return; }
    const len = Number(mediaSeconds(ctx.ff, cfile)) || 0;
    if (full) {
      const want = x.d + (k === tl.length - 1 ? 0 : SK.xf);
      if (len < 1) { clipStat.why.push('صحنهٔ ' + s.n + ': کلیپِ منبع خوانده نشد'); return; }
      const fp = fullPlan(len, want);
      let only = fp.only;
      /* ۱۵.۵ — «فریزِ ۸۸ (۲۴۷٫۷–۲۶۸٫۳ث)»: کلیپِ منبعی که از صحنه کوتاه‌تر بود به «آخرین قابِ خودش» میان‌محو می‌شد، و برای
         رسانهٔ منبع `s.mv` نیست ⇒ آن قاب **بی هیچ حرکتی** ماند: ۲۰ ثانیه فقط پس‌زمینهٔ تار (آخرین قابِ ۸۸ پس‌زمینهٔ تنها بود)
         و سنجش «یخ زد». پرکردنِ دمِ کلیپ در mediakit فقط با `want`ِ رانر کار می‌کند، و `x.d`ِ این‌جا می‌تواند بلندتر باشد
         (صحنهٔ بعدیِ افتاده در `have`). پس این‌جا هم: کمبودِ بیش از `loopFrom` ⇒ همان کلیپ، بی‌صدا، از نو — حرکت، نه قابِ ساکن. */
      const loop = fp.loop;
      clipPlan[k] = { file: cfile, cd: Math.round(Math.min(len, want) * 1000) / 1000, full: true, only: only, loop: loop };
      if (loop) clipStat.looped = (clipStat.looped || 0) + 1;
      clipStat.used++;
      return;
    }
    const cd = Math.min(len, x.d - SK.clipRest);
    if (cd < SK.clipXf + 2) { clipStat.why.push('صحنهٔ ' + s.n + ': صحنه برای کلیپ کوتاه است'); return; }
    clipPlan[k] = { file: cfile, cd: Math.round(cd * 1000) / 1000 };
    clipStat.used++;
  });
  if (clipStat.why.length) notes.push('کلیپ: ' + clipStat.why.join(' · '));
  const shiftOf = k => clipPlan[k] && !clipPlan[k].full ? clipPlan[k].cd + 0.3 : 0;

  const ovFile = {}, ovStat = { asked: 0, placed: 0, busy: 0, failed: 0, kinds: {} };
  const ovCtx = { ff: ctx.ff, ffRun: ctx.ffRun, dir: ctx.dir, genre: ctx.genre || '',
                  shoot: (h, png) => shoot(ctx.exe, h, png, SK.w, SK.h, ctx.ffRun) };
  const avoidOf = (x, s) => {
    const avoid = [];
    if (ctx.mark && ctx.mark.handle) {
      const b = MARK.box(MARK.cornerAt(x.t0, ctx.mark.everySec), SK.w, SK.h, 70);
      avoid.push({ x: b.x - 24, y: b.y - 24, w: b.w + 48, h: b.h + 60 });
    }
    /* کارت روی همان چیزی که گوینده درباره‌اش حرف می‌زند نمی‌نشیند (۸.۵۶). */
    const fbx = fbBox(s.fb);
    if (fbx) avoid.push(fbx);
    if (s.photoBox) avoid.push(s.photoBox);
    return avoid;
  };
  const busyK = [];
  tl.forEach((x, k) => {
    const s = have[x.i];
    if (!s.ov || x.d - shiftOf(k) < 5) return;
    ovStat.asked++;
    const avoid = avoidOf(x, s);
    let r = null;
    try { r = OVL.render(ovCtx, s.ov, ctx.imgs[String(s.n)], k, avoid, { force: !!(s.media && s.media.card) }); }
    catch (e) { r = null; notes.push('نوشتهٔ صحنهٔ ' + s.n + ': ' + String(e.message).split('\n')[0].slice(0, 60)); }
    if (r && r.file) {
      ovFile[k] = r; ovStat.placed++;
      ovStat.kinds[r.kind] = (ovStat.kinds[r.kind] || 0) + 1;
      if (r.forced) ovStat.forced = (ovStat.forced || 0) + 1;
    } else if (r && r.skip === 'busy') { ovStat.busy++; busyK.push(k); }
    else ovStat.failed++;
  });
  /* ══ ۲۱.۲ — کارتِ «بی‌جا» به صحنهٔ بعدیِ همان بخش، نه به سطل ══
     special:113 تا 126: هر درس ۹ تا ۱۵ کارت (۴۰ تا ۵۰٪ِ خواسته‌ها) «بی‌جا» کنار رفت و یافتهٔ `lv-ov-thin`
     یازده بار آمد (۱۲ از کفِ ۱۳ در special:126). سدِ شلوغی/توده درست کار می‌کند — کارت نباید روی آدم و
     کانونِ نقاشی بنشیند — ولی کارتی که روی نقاشیِ **خودش** جا ندارد، روی نقاشیِ **بعدی** (چند ثانیه بعد،
     همان بخش، همان مطلب) اغلب جا دارد. فقط وقتی آن صحنه کارتِ خودش را نخواسته، رسانهٔ منبع نیست، و بخشش
     عوض نشده — کارت هرگز از مرزِ بخش رد نمی‌شود و هرگز **پیش** از جمله‌اش نمی‌آید. سدها همان‌اند. */
  busyK.forEach(k => {
    const j = k + 1;
    if (j >= tl.length || ovFile[j]) return;
    const s = have[tl[k].i], y = tl[j], sj = have[y.i];
    if (sj.ov || sj.media || s.media) return;
    if (s.sec && sj.sec && s.sec !== sj.sec) return;
    if (y.d - shiftOf(j) < 5) return;
    let r = null;
    try { r = OVL.render(ovCtx, s.ov, ctx.imgs[String(sj.n)], j, avoidOf(y, sj)); } catch (e) { r = null; }
    if (r && r.file) {
      ovFile[j] = r; ovStat.placed++; ovStat.busy--;
      ovStat.moved = (ovStat.moved || 0) + 1;
      ovStat.kinds[r.kind] = (ovStat.kinds[r.kind] || 0) + 1;
    }
  });
  tl.forEach((x, k) => {
    const s = have[x.i];
    if (ovFile[k]) return;
    if (s.caption && x.d - shiftOf(k) >= 3.5) {
      const full = shoot(ctx.exe, captionHtml(s.caption), path.join(ctx.dir, 'capf' + k + '.png'), SK.w, SK.h, ctx.ffRun);
      capFile[k] = crop(full, 0, SK.capY, SK.w, SK.capH, path.join(ctx.dir, 'cap' + k + '.png'));
    }
  });
  const corners = {};
  if (ctx.mark && ctx.mark.handle) {
    /* کلیدِ هر نشان «گوشه + روشن/تیره»ِ زیرِ همان گوشه در همان صحنه است. */
    tl.forEach((x, k) => {
      const c = MARK.cornerAt(x.t0, ctx.mark.everySec);
      let light = false;
      try {
        const an = OVL.analyze(ctx.ff, ctx.imgs[String(have[x.i].n)]);
        light = !!an && OVL.boxStats(an, MARK.box(c, SK.w, SK.h, 70)).lum > 0.62;
      } catch (e) { light = false; }
      corners[k] = c + (light ? '-l' : '-d');
    });
    for (const cl of new Set(Object.values(corners))) {
      const c = cl.split('-')[0];
      const full = shoot(ctx.exe, markHtml(ctx.mark, c, /-l$/.test(cl)), path.join(ctx.dir, 'markf-' + cl + '.png'), SK.w, SK.h, ctx.ffRun);
      const b = MARK.box(c, SK.w, SK.h, 70);
      const bx = Math.max(0, Math.round(b.x - 24)), by = Math.max(0, Math.round(b.y - 24));
      const bw = Math.min(SK.w - bx, Math.round(b.w + 48)), bh = Math.min(SK.h - by, Math.round(b.h + 60));
      markFile[cl] = crop(full, bx, by, bw, bh, path.join(ctx.dir, 'mark-' + cl + '.png'));
      markPos[cl] = { x: bx, y: by };
    }
  }

  /* ۹.۳۷: در حالتِ رسانه لحظه‌های کلیپ **پس از** این به ویدئو افزوده می‌شوند؛ بودجهٔ بایت باید روی طولِ نهایی پخش شود، نه
     طولِ صوت — ۷۳ و ۷۴ با ۵۸ و ۷۶ مگابایت از سقفِ ۵۰ِ آپلود گذشتند و هرگز منتشر نشدند. */
  const vmax = vmaxFor(Math.max(Number(ctx.durSec) || 0, Number(ctx.vmaxSec) || 0));
  const parts = [];
  let gStart = 0;
  const ovWin = {};          // پنجرهٔ دیده‌شدنِ کارتِ هر صحنه — برای مرجعِ سنجش
  const xfUsed = {};
  const still = {};          // بخشِ ساکنِ هر صحنه: از کِی و چه‌قدر — برای مرجعِ سنجش
  let mvUsed = 0;
  for (let g0 = 0; g0 < tl.length; g0 += SK.group) {
    const grp = tl.slice(g0, g0 + SK.group);
    const a = [], f = [];
    let inIdx = 0;
    grp.forEach((x, k) => {
      const gk = g0 + k;
      const s = have[x.i];
      const clip = x.d + (k === grp.length - 1 ? 0 : SK.xf);
      const cp = clipPlan[gk];
      let cur = 'b' + k;
      if (cp && cp.only) {
        /* کلیپِ منبع کلِ صحنه را پر می‌کند (۸.۹۶): نه نقاشی، نه میان‌محو — همان کلیپ، بی صدا. */
        if (cp.loop) a.push('-stream_loop', '-1');   // ۱۵.۵
        a.push('-i', cp.file);
        const ia0 = inIdx++;
        f.push('[' + ia0 + ':v]trim=duration=' + clip.toFixed(3) + ',setpts=PTS-STARTPTS,fps=' + SK.fps +
               ',scale=' + SK.w + ':' + SK.h + ':force_original_aspect_ratio=increase,crop=' + SK.w + ':' + SK.h +
               ',setsar=1,format=yuv420p,settb=1/' + SK.fps + '[b' + k + ']');
        still[gk] = { start: 0, len: clip, z: 0 };
      } else {
      const sLen = cp ? clip - cp.cd + SK.clipXf : clip;
      const N = Math.max(2, Math.round(sLen * SK.fps));
      const m = motion(gk, N, s.mv, ovFile[gk] ? SK.zoom : 0);
      if (s.mv) mvUsed++;
      still[gk] = { start: cp ? cp.cd - SK.clipXf : 0, len: sLen,
                    z: s.mv ? Math.min(ovFile[gk] ? SK.zoom : s.mv.z, s.mv.z) : 0 };
      a.push('-loop', '1', '-framerate', String(SK.fps), '-t', sLen.toFixed(3), '-i', ctx.imgs[String(s.n)]);
      const iv = inIdx++;
      let chain = '[' + iv + ':v]scale=' + SK.w + ':' + SK.h + ':flags=bicubic,' +
        "perspective=x0='" + m.x0 + "':y0='" + m.y0 + "':x1='" + m.x1 + "':y1='" + m.y1 +
        "':x2='" + m.x2 + "':y2='" + m.y2 + "':x3='" + m.x3 + "':y3='" + m.y3 +
        "':interpolation=linear:eval=frame,setsar=1[b" + k + ']';
      f.push(chain);
      }
      if (cp && !cp.only) {
        /* کلیپ (بی صدایش — صدا همان گفتارِ درس است) و بعد میان‌محو به همان نقاشی. */
        a.push('-i', cp.file);
        const ia = inIdx++;
        f.push('[' + ia + ':v]trim=duration=' + cp.cd.toFixed(3) + ',setpts=PTS-STARTPTS,fps=' + SK.fps +
               ',scale=' + SK.w + ':' + SK.h + ':force_original_aspect_ratio=increase,crop=' + SK.w + ':' + SK.h +
               ',setsar=1,format=yuv420p,settb=1/' + SK.fps + '[ca' + k + ']');
        f.push('[' + cur + ']format=yuv420p,settb=1/' + SK.fps + '[bs' + k + ']');
        f.push('[ca' + k + '][bs' + k + ']xfade=transition=fade:duration=' + SK.clipXf.toFixed(2) +
               ':offset=' + (cp.cd - SK.clipXf).toFixed(3) + '[bx' + k + ']');
        cur = 'bx' + k;
      }
      const sh = shiftOf(gk);
      if (capFile[gk]) {
        a.push('-loop', '1', '-framerate', String(SK.fps), '-t', clip.toFixed(3), '-i', capFile[gk]);
        const ic = inIdx++;
        const cst = SK.capFrom + sh;
        const end = Math.max(cst + 1, Math.min(SK.capTo + sh, x.d - 0.8));
        f.push('[' + ic + ':v]format=rgba,fade=t=in:st=' + cst.toFixed(2) + ':d=' + SK.capFade +
               ':alpha=1,fade=t=out:st=' + end.toFixed(2) + ':d=' + SK.capFade + ':alpha=1[c' + k + ']');
        f.push('[' + cur + '][c' + k + ']overlay=0:' + SK.capY + ':shortest=1[bc' + k + ']');
        cur = 'bc' + k;
      }
      if (ovFile[gk]) {
        /* ══ کارت: می‌لغزد و می‌آید، سطرهایش یکی‌یکی، و می‌رود (۸.۵۶) ══
           پنجره از `windowOf`: آن‌قدر که خوانده شود، نه تمامِ صحنه. لغزش از سمتِ خودِ
           کارت، کوتاه و نرم (توانِ سه)؛ مرحله‌ها فقط محو می‌شوند — حرکتِ دوم روی همان
           کارت شلوغی است. */
        const o = ovFile[gk];
        /* ۲۰.۳: صحنهٔ کارتِ حالتِ رسانه (`ctx.cards`) ⇒ کارت تا پایانِ صحنه؛ زیرش فقط محو است، نه نقاشی. */
        const Wn = OVL.windowOf(x.d, OVL.OV.fadeIn + sh, (o.stages || []).length, !!(ctx.cards && ctx.cards[String(s.n)]));
        a.push('-loop', '1', '-framerate', String(SK.fps), '-t', clip.toFixed(3), '-i', o.file);
        const io = inIdx++;
        f.push('[' + io + ':v]format=rgba,fade=t=in:st=' + Wn.st.toFixed(2) + ':d=' + OVL.OV.fade +
               ':alpha=1,fade=t=out:st=' + Wn.end.toFixed(2) + ':d=' + OVL.OV.fade + ':alpha=1[o' + k + ']');
        const D = OVL.OV.slideDx, S = OVL.OV.slide.toFixed(2);
        const ease = 'pow(max(0,1-(t-' + Wn.st.toFixed(2) + ')/' + S + '),3)';
        const dx = o.k === 'right' ? D : (o.k === 'left' ? -D : 0);
        const dy = dx ? 0 : (o.low ? D : -D);
        const xe = dx ? "'" + o.x + '+' + dx + '*' + ease + "'" : String(o.x);
        const ye = dy ? "'" + o.y + '+' + dy + '*' + ease + "'" : String(o.y);
        f.push('[' + cur + '][o' + k + ']overlay=x=' + xe + ':y=' + ye + ':eval=frame:shortest=1[bo' + k + ']');
        cur = 'bo' + k;
        (o.stages || []).forEach((sf, si) => {
          a.push('-loop', '1', '-framerate', String(SK.fps), '-t', clip.toFixed(3), '-i', sf);
          const is = inIdx++;
          const at = Wn.at[si];
          f.push('[' + is + ':v]format=rgba,fade=t=in:st=' + at.toFixed(2) + ':d=0.45:alpha=1,fade=t=out:st=' +
                 Wn.end.toFixed(2) + ':d=' + OVL.OV.fade + ':alpha=1[os' + k + '_' + si + ']');
          f.push('[' + cur + '][os' + k + '_' + si + ']overlay=' + o.x + ':' + o.y + ':shortest=1[bs' + k + '_' + si + ']');
          cur = 'bs' + k + '_' + si;
        });
        ovWin[gk] = Wn;
      }
      if (corners[gk] && markFile[corners[gk]]) {
        a.push('-loop', '1', '-framerate', String(SK.fps), '-t', clip.toFixed(3), '-i', markFile[corners[gk]]);
        const im = inIdx++;
        const mp = markPos[corners[gk]] || { x: 0, y: 0 };
        f.push('[' + cur + '][' + im + ':v]overlay=' + mp.x + ':' + mp.y + ':shortest=1[bm' + k + ']');
        cur = 'bm' + k;
      }
      f.push('[' + cur + ']format=yuv420p[v' + k + ']');
    });
    let prev = 'v0', off = grp[0].d;
    for (let k = 1; k < grp.length; k++) {
      const lab = k === grp.length - 1 ? 'vout' : ('x' + k);
      const tr = xfadeOf(have[grp[k - 1].i], have[grp[k].i], g0 + k);
      xfUsed[tr] = (xfUsed[tr] || 0) + 1;
      f.push('[' + prev + '][v' + k + ']xfade=transition=' + tr + ':duration=' + SK.xf.toFixed(2) +
             ':offset=' + off.toFixed(3) + '[' + lab + ']');
      prev = lab; off += grp[k].d;
    }
    const last = grp.length > 1 ? 'vout' : 'v0';
    const outp = path.join(ctx.dir, 'sc' + String(parts.length).padStart(3, '0') + '.mp4');
    /* قابِ کلیدی سرِ «لحظه»ها (۸.۹۶): ویدئو همان‌جا بی بازکدگذاری بریده و لحظه لایش گذاشته می‌شود.
       زمانِ هر دسته = جمعِ مدتِ صحنه‌هایش (میان‌محو از مدتِ ورودیِ صحنه‌ها می‌خورد، نه از خروجی). */
    const gLen = grp.reduce((p, q) => p + q.d, 0);
    const kfs = (ctx.kf || []).map(t => t - gStart).filter(t => t > 0.05 && t < gLen - 0.05);
    const kfArg = kfs.length ? ['-force_key_frames', kfs.map(t => t.toFixed(3)).join(',')] : [];
    ctx.ffRun(a.concat(['-filter_complex', f.join(';'), '-map', '[' + last + ']',
      '-c:v', 'libx264', '-preset', 'faster', '-crf', String(SK.crf),
      '-maxrate', String(vmax), '-bufsize', String(vmax * 2),
      '-pix_fmt', 'yuv420p', '-r', String(SK.fps), '-g', String(SK.fps * 10)].concat(kfArg).concat(['-an', outp])));
    parts.push(outp);
    gStart += gLen;
  }
  const lst = path.join(ctx.dir, 'scl.txt');
  fs.writeFileSync(lst, parts.map(p => "file '" + p + "'").join('\n'));
  const silent = path.join(ctx.dir, 'scall.mp4');
  ctx.ffRun(['-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', silent]);
  ctx.ffRun(['-i', silent, '-i', ctx.wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ac', '2',
             '-t', String(Math.max(1, Number(ctx.durSec) || 1)),
             '-shortest', '-movflags', '+faststart', ctx.dest]);
  for (const p of parts) { try { fs.unlinkSync(p); } catch (e) {} }
  /* ویدئوی بی‌صدا برای «لحظه»ها می‌ماند (۸.۹۶): لایش‌گذاری روی همین، بی بازکدگذاری. */
  if (!ctx.keepSilent) { try { fs.unlinkSync(silent); } catch (e) {} }
  /* مرجعِ سنجش برای صحنهٔ نوشته‌دار: همان نقاشی **با** نوشته‌اش. بی این، قابِ
     ویدئو با تصویرِ خامِ خودش مقایسه می‌شد و نوشته «صحنه سرِ جایش نیست» می‌خورد. */
  const ref = {}, ovQt = {};
  tl.forEach((x, k) => {
    if (!ovFile[k]) return;
    const o = ovFile[k], out = path.join(ctx.dir, 'ref' + k + '.jpg');
    /* مرجع = نقاشی با کارت و **همهٔ** سطرهایش، و لحظهٔ سنجش جایی که همه پیدایند و
       کارت هنوز نرفته (۸.۵۶): کارت دیگر تمامِ صحنه نمی‌مانَد، پس قابِ وسطِ صحنه شاید
       بی‌کارت باشد و با مرجعِ کارت‌دار «سرِ جایش نیست» بخورد. */
    const Wn = ovWin[k];
    if (Wn) {
      const last = Wn.at.length ? Wn.at[Wn.at.length - 1] + 0.7 : Wn.st + OVL.OV.slide + 0.7;
      ovQt[k] = Math.round(Math.min(Wn.end - 0.3, Math.max(last, Wn.st + 1.2)) * 100) / 100;
    }
    try {
      const ins = ['-y', '-i', ctx.imgs[String(have[x.i].n)], '-i', o.file];
      let fc = '[0:v]scale=' + SK.w + ':' + SK.h + '[b];[b][1:v]overlay=' + o.x + ':' + o.y + '[r0]';
      (o.stages || []).forEach((sf, si) => {
        ins.push('-i', sf);
        fc += ';[r' + si + '][' + (si + 2) + ':v]overlay=' + o.x + ':' + o.y + '[r' + (si + 1) + ']';
      });
      ctx.ffRun(ins.concat(['-filter_complex', fc, '-map', '[r' + (o.stages || []).length + ']',
                            '-q:v', '3', '-frames:v', '1', out]));
      ref[k] = out;
    } catch (e) {}
  });
  /* ══ مرجعِ سنجش برای صحنه‌های متحرک (۸.۵۱) ══
     سنجش قابِ وسطِ صحنه را با تصویرِ همان صحنه می‌سنجد. با نزدیک‌شدنِ ۱۴٪ی، آن قاب
     دیگر «کلِ تصویر» نیست و صحنهٔ درست «سرِ جایش نیست» می‌خورد — یعنی سدِ انتشار
     ویدئوی سالم را نگه می‌داشت. پس مرجع همان برشی است که **در همان لحظه** باید دیده
     شود، و برای صحنهٔ کلیپ‌دار — اگر لحظهٔ سنجش هنوز درونِ کلیپ است — قابِ همان
     ثانیه از **خودِ کلیپ**. هیچ‌کدام از خودِ خروجی گرفته نمی‌شود؛ آن سنجه را توخالی
     می‌کرد. */
  const qt = {}, refT = {}, noQa = {};
  tl.forEach((x, k) => {
    const cp = clipPlan[k], st = still[k] || { start: 0, len: x.d, z: 0 };
    let t = Math.min(x.d * 0.5, Math.max(0.3, x.d - 0.9));
    if (cp && cp.loop) {
      /* ۱۵.۵: کلیپِ تکرارشونده ⇒ مرجع قابِ همان کلیپ در دورِ نخست، بیرون از پنجرهٔ کارت اگر بتوان. */
      let tl0 = Math.max(0.3, Math.min(cp.cd - 0.5, x.d * 0.5));
      const Wl = ovWin[k];
      if (Wl && tl0 >= Wl.st - 0.4 && tl0 <= Wl.end + OVL.OV.fade + 0.4) {
        if (Wl.st - 0.4 >= 0.3) tl0 = Wl.st - 0.4; else { qt[k] = tl0; ref[k] = cp.file; refT[k] = tl0; noQa[k] = true; return; }
      }
      qt[k] = tl0; ref[k] = cp.file; refT[k] = tl0;
      return;
    }
    if (cp) {
      if (x.d - cp.cd >= 3) t = Math.min(x.d - 0.9, cp.cd + (x.d - cp.cd) / 2);
      else {
        t = Math.max(0.3, (cp.cd - SK.clipXf) * 0.5);
        /* کلیپِ منبعی که کارت رویش نشسته (۸.۹۶): مرجع خودِ کلیپ است، **بی** کارت — پس لحظهٔ سنجش
           بیرون از پنجرهٔ کارت، وگرنه ویدئوی سالم «سرِ جایش نیست» می‌خورد و سدِ انتشار نگهش می‌دارد. */
        const Wn = ovWin[k];
        if (cp.full && Wn) {
          if (Wn.end + OVL.OV.fade + 0.4 < Math.min(cp.cd, x.d) - 0.4) t = Wn.end + OVL.OV.fade + 0.4;
          else if (Wn.st - 0.4 >= 0.3) t = Wn.st - 0.4;
          else { qt[k] = t; ref[k] = cp.file; refT[k] = t; noQa[k] = true; return; }   // جایی بی کارت نیست ⇒ شمرده نمی‌شود، نه «سرِ جایش نیست»
        }
        qt[k] = t; ref[k] = cp.file; refT[k] = t;
        return;
      }
      qt[k] = t;
    }
    if (ovQt[k] !== undefined) { qt[k] = ovQt[k]; return; }
    const s = have[x.i];
    if (!s.mv || ovFile[k] || !st.z) return;
    const p = clamp01((t - st.start) / Math.max(0.1, st.len));
    const e = p * p * (3 - 2 * p);
    const sz = st.z * (s.mv.k === 'reveal' ? 1 - e : e);
    const cw = Math.max(2, Math.round(SK.w * (1 - sz))), chh = Math.max(2, Math.round(SK.h * (1 - sz)));
    const cx = Math.round(s.mv.x * SK.w * sz), cy = Math.round(s.mv.y * SK.h * sz);
    const out = path.join(ctx.dir, 'refm' + k + '.jpg');
    try {
      ctx.ffRun(['-y', '-i', ctx.imgs[String(s.n)], '-vf', 'scale=' + SK.w + ':' + SK.h + ',crop=' + cw + ':' + chh +
                 ':' + cx + ':' + cy + ',scale=' + SK.w + ':' + SK.h, '-q:v', '3', '-frames:v', '1', out]);
      ref[k] = out; qt[k] = t;
    } catch (e2) {}
  });
  return { scenes: tl.length, want: scenes.length, snapped: snapped, silences: sil.length, sil: sil,
           silent: ctx.keepSilent ? silent : '',
           groups: parts.length, vmax: vmax, ov: ovStat, mv: mvUsed, clip: clipStat, xf: xfUsed,
           tl: tl.map((x, k) => {
             const o = { n: have[x.i].n, t0: x.t0, d: x.d, img: ctx.imgs[String(have[x.i].n)], ref: ref[k] || '' };
             if (qt[k] !== undefined) o.qt = qt[k];
             if (refT[k] !== undefined) o.refT = refT[k];
             if (noQa[k]) o.noQa = true;
             return o; }) };
}

/* ══ رنگی، نه خاکستری — چیزی که آزمونِ واقعی نشانش داد ══
   نگارشِ اول قاب را خاکستری می‌سنجید و دو تصویرِ هم‌شکل با رنگِ متفاوت را
   یکی می‌دید: ۲ صحنه از ۱۲ «سرِ جایش نیست» خورد در حالی که بود. تصویرهای یک
   سری عمداً هم‌سبک‌اند، پس تفاوتشان بیشتر در رنگ و ترکیب است تا در روشنی. */
const QW = 48, QH = 27, QROWS = 21;     // ۲۱ ردیفِ بالایی: زیرنویس و پانویس بیرون

/** قابِ کوچکِ RGB از یک فایل (ویدئو در ثانیهٔ t، یا تصویر). */
function gray(ff, file, t) {
  const a = ['-hide_banner', '-loglevel', 'error'];
  if (t !== undefined) a.push('-ss', String(Math.max(0, t).toFixed(2)));
  a.push('-i', file, '-frames:v', '1',
         '-vf', 'scale=' + SK.w + ':' + SK.h + ':force_original_aspect_ratio=increase,crop=' + SK.w + ':' + SK.h +
                ',scale=' + QW + ':' + QH + ',format=rgb24', '-f', 'rawvideo', '-');
  const r = spawnSync(ff, a, { maxBuffer: 8 * 1024 * 1024 });
  const b = r.stdout;
  return (b && b.length >= QW * QH * 3) ? b.subarray(0, QW * QH * 3) : null;
}

/** میانگینِ اختلافِ پیکسل (۰ تا ۲۵۵)، روی ردیف‌های بالایی. */
function mad(a, b) {
  if (!a || !b) return 255;
  let s = 0, n = 0;
  for (let i = 0; i < QW * QROWS * 3; i++) { s += Math.abs(a[i] - b[i]); n++; }
  return s / n;
}

function sd(a) {
  if (!a) return 0;
  let m = 0;
  for (let i = 0; i < a.length; i++) m += a[i];
  m /= a.length;
  let v = 0;
  for (let i = 0; i < a.length; i++) v += (a[i] - m) * (a[i] - m);
  return Math.sqrt(v / a.length);
}

/** مدتِ واقعیِ یک فایلِ رسانه از سرآیندِ ffmpeg. */
function mediaSeconds(ff, file) {
  const r = spawnSync(ff, ['-hide_banner', '-i', file], { encoding: 'utf8' });
  const m = String(r.stderr || '').match(/Duration: (\d+):(\d+):([0-9.]+)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}

/**
 * سنجشِ ویدئوی ساخته‌شده — **از خودِ فایل**، نه از نقشه.
 * وسطِ هر صحنه یک قاب برداشته و با تصویرِ همان صحنه و دو همسایه‌اش مقایسه
 * می‌شود: باید به خودش نزدیک‌تر باشد تا به همسایه‌ها. و هیچ قابی خالی نباشد.
 */
function qa(ff, dest, tl, durSec) {
  const out = { n: tl.length, matched: 0, miss: [], blank: [], ok: false, why: '', durDiff: 0 };
  const src = {};
  /* مرجع می‌تواند قابی از یک ویدئو باشد (کلیپِ آغاز، ۸.۵۱): کلید فایل **و** ثانیه است. */
  const keyOf = x => (x.ref || x.img) + '@' + (x.refT === undefined ? '' : x.refT);
  for (const x of tl) if (!src[keyOf(x)]) src[keyOf(x)] = gray(ff, x.ref || x.img, x.refT);
  for (let k = 0; k < tl.length; k++) {
    const x = tl[k];
    if (x.noQa) { out.n--; continue; }
    const t = x.t0 + (x.qt !== undefined ? x.qt : Math.min(x.d * 0.5, Math.max(0.3, x.d - 0.9)));
    let fr = gray(ff, dest, t);
    /* یک قاب ≠ یک صحنه (۹.۵۹): «از همه جا» ۷۴ بارها «۱ قابِ خالی (صحنهٔ ۱۴)» خورد — یک قاب از وسطِ کلیپی که لحظه‌ای
       تیره می‌شد. «خالی» یعنی صحنه چیزی نشان نمی‌دهد، پس پیش از این حکم، یک‌چهارم و سه‌چهارمِ همان صحنه هم دیده می‌شود
       (`qt`ِ صریح دست نمی‌خورد — آن زمان را خودِ نقشه خواسته است). */
    if ((!fr || sd(fr) < SK.qaBlankSd) && x.qt === undefined && x.d > 1) {
      for (const f of [0.25, 0.75]) {
        const t2 = x.t0 + Math.max(0.2, Math.min(x.d - 0.2, x.d * f));
        const f2 = gray(ff, dest, t2);
        if (f2 && sd(f2) >= SK.qaBlankSd) { fr = f2; break; }
      }
    }
    let rf = src[keyOf(x)];
    /* ۲۰.۳ — «۱ قابِ خالی (صحنهٔ ۱۰)»ِ variety:98، دو ساختِ پیاپی: لحظهٔ سنجشِ صریحِ کلیپ (`qt`/`refT`) درست روی ثانیه‌ای افتاد
       که **خودِ کلیپِ منبع** سیاه بود (۱۵۱٫۰ث: گوشیِ «Recommended for You» از سیاهی وارد می‌شود). خروجی وفادار بود، سنجه «خالی»
       خواند، و چون همان کلیپ هر بار همان‌جا سیاه است، هیچ ساختِ دوباره‌ای درمانش نمی‌کرد — ۱۶ روز Unlisted. پس وقتی **مرجعِ همان
       لحظه هم** زیرِ آستانه است، تیرگی مالِ منبع است: سنجه چند دهم ثانیه آن‌سوتر، روی خروجی **و** مرجع با هم، دوباره نگاه
       می‌کند. خروجیِ سیاه با مرجعِ روشن همچنان «خالی» است (۱۲.۵-ب). */
    if ((!fr || sd(fr) < SK.qaBlankSd) && x.qt !== undefined && x.ref && x.refT !== undefined && sd(rf) < SK.qaBlankSd) {
      for (const dt of [0.6, -0.6, 1.2, -1.2]) {
        const q2 = x.qt + dt, r2t = x.refT + dt;
        if (q2 < 0.2 || q2 > x.d - 0.2 || r2t < 0) continue;
        const f2 = gray(ff, dest, x.t0 + q2), r2 = gray(ff, x.ref, r2t);
        if (f2 && sd(f2) >= SK.qaBlankSd && r2 && sd(r2) >= SK.qaBlankSd) { fr = f2; rf = r2; out.darkSrc = (out.darkSrc || []).concat([x.n]); break; }
      }
    }
    if (!fr || sd(fr) < SK.qaBlankSd) { out.blank.push(x.n); continue; }
    const own = mad(fr, rf);
    let ok = own <= SK.qaMad;
    for (const j of [k - 1, k + 1]) {
      if (j < 0 || j >= tl.length || tl[j].img === x.img) continue;
      if (mad(fr, src[keyOf(tl[j])]) < own) ok = false;
    }
    if (ok) out.matched++; else out.miss.push(x.n);
  }
  const vd = mediaSeconds(ff, dest);
  out.durDiff = Math.round(Math.abs(vd - (Number(durSec) || 0)) * 10) / 10;
  const why = [];
  if (out.blank.length) why.push(out.blank.length + ' قابِ خالی (صحنهٔ ' + out.blank.slice(0, 5).join('، ') + ')');
  if (out.matched < Math.ceil(out.n * 0.9)) why.push('فقط ' + out.matched + ' از ' + out.n + ' صحنه سرِ جای خودش دیده شد');
  if (out.durDiff > 2) why.push('مدتِ ویدئو ' + out.durDiff + ' ثانیه با صوت فرق دارد');
  out.ok = !why.length;
  out.why = why.join(' · ');
  return out;
}

module.exports = { SK, fullPlan, pinFrame, scenesOf, mediaOf, mvOf, fbOf, fbBox, xfadeOf, clipOf, silences, timeline, captionHtml, markHtml, coverHtml, plCoverHtml, bannerHtml,
                   motion, vmaxFor, build, gray, mad, sd, qa, mediaSeconds, shoot };
