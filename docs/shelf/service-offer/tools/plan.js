#!/usr/bin/env node
/* متن و نقشهٔ نماها، یک PDF برای خریدار.
 *   node tools/plan.js <پوشهٔ ریلز>
 * پیش از ساخت: زمان‌ها تخمینی‌اند (دو واژه در ثانیه) و فایل برای تأیید مشتری است.
 * پس از ساخت: زمان‌ها و قاب‌ها از خود ویدئو می‌آیند (out/shots.json) و storyboard.jpg هم ساخته می‌شود. */
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const page = require('./page.js');
const T = {
  fa: { title: 'متن و نقشهٔ نماها', idea: 'ایده', len: 'طول', sec: 'ثانیه', hook: 'جملهٔ آغاز', cover: 'عنوان کاور', cap: 'کپشن', n: 'نما', time: 'ثانیه', say: 'گوینده می‌گوید', see: 'دیده می‌شود', move: 'حرکت و گذر',
    in: 'آرام نزدیک می‌شود', out: 'آرام دور می‌شود', end: 'کارت پایانی', ai: 'هوش مصنوعی', madeby: 'تصویر هوش مصنوعی', dot: '. ', est: 'زمان‌ها تخمینی‌اند و پس از ساخت دقیق می‌شوند.', real: 'زمان‌ها از خود ویدئوی ساخته‌شده خوانده شده‌اند.', then: 'سپس ', to: ' تا ',
    tr: { fade: 'محو', slideleft: 'لغزش به چپ', circleopen: 'باز شدن دایره‌ای', smoothup: 'بالا رفتن نرم', slideright: 'لغزش به راست', dissolve: 'درهم شدن', smoothleft: 'لغزش نرم به چپ', radial: 'چرخش عقربه‌ای', zoomin: 'فرو رفتن در تصویر', wipeleft: 'پرده به چپ', wiperight: 'پرده به راست', smoothdown: 'پایین آمدن نرم', fadeblack: 'تاریک و روشن' } },
  ar: { title: 'النص وخطة المشاهد', idea: 'الفكرة', len: 'المدة', sec: 'ثانية', hook: 'الجملة الأولى', cover: 'عنوان الغلاف', cap: 'نص المنشور', n: 'المشهد', time: 'الثواني', say: 'النص المنطوق', see: 'ما يظهر', move: 'الحركة والانتقال',
    in: 'اقتراب بطيء', out: 'ابتعاد بطيء', end: 'البطاقة الختامية', ai: 'الذكاء الاصطناعي', madeby: 'صورة بالذكاء الاصطناعي', dot: '. ', est: 'الأوقات تقديرية، وتُضبط بعد التنفيذ.', real: 'الأوقات مأخوذة من الفيديو نفسه بعد تنفيذه.', then: 'ثم ', to: ' إلى ',
    tr: { fade: 'تلاشٍ', slideleft: 'انزلاق إلى اليسار', circleopen: 'انفتاح دائري', smoothup: 'صعود ناعم', slideright: 'انزلاق إلى اليمين', dissolve: 'تداخل', smoothleft: 'انزلاق ناعم إلى اليسار', radial: 'دوران', zoomin: 'دخول في الصورة', wipeleft: 'مسح إلى اليسار', wiperight: 'مسح إلى اليمين', smoothdown: 'نزول ناعم', fadeblack: 'تعتيم' } } };
const E = s => String(s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function main(dir) {
  const R = JSON.parse(fs.readFileSync(path.join(dir, 'reel.json'), 'utf8')), t = T[R.lang], out = path.join(dir, 'out');
  const num = s => R.lang === 'fa' ? String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]).replace(/\./g, '٫') : String(s);
  page.words(dir); fs.mkdirSync(out, { recursive: true });
  const f = path.join(out, 'shots.json');
  let D = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
  const now = page.src(dir, R);
  const small = R.images.map(x => path.resolve(dir, x)).filter(x => fs.existsSync(x)).map(x => { const s = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', x], { encoding: 'utf8' })).streams[0];
    return Math.min(s.width, s.height) < 600 ? path.basename(x) + ' ' + s.width + '×' + s.height : ''; }).filter(Boolean);
  if (small.length) console.log('عکس کوچک است و تار می‌شود؛ بزرگ‌ترش را بخواه: ' + small.join('، '));
  const done = !!D && (!D.src || D.src === now);              // متن پس از ساخت عوض شده باشد، دوباره نسخهٔ تأیید است
  if (!done) {                                                     // هنوز ساخته نشده: جمله‌های پشت هم با یک عکس = یک نما
    let at = 0; const shots = [];
    R.lines.forEach(l => { const d = l.text.split(/\s+/).length / 2, last = shots[shots.length - 1];
      if (last && last.img === l.img) { last.t1 = at + d; last.text.push(l.text); } else shots.push({ img: l.img, t0: at, t1: at + d, text: [l.text] }); at += d; });
    D = { seconds: Math.round(at + (R.tail === undefined ? 3.2 : R.tail)), endCard: Math.round(at), shots: shots.map((s, k) => ({ n: k + 1, t0: Math.round(s.t0), t1: Math.round(s.t1), text: s.text, img: s.img, move: k % 3 ? 'out' : 'in', trans: '' })) };
  }
  const scene = s => { const i = s.img !== undefined ? s.img : R.images.findIndex(x => path.basename(x) === s.image), x = (R.scenes || [])[i] || '';      // مشتری باید بداند کدام صحنه ساختگی است
    return page.isScene(R.images[i]) && !x.includes(t.ai) ? x + (x ? t.dot : '') + t.madeby : x; };
  const rows = D.shots.map((s, i) => {
    const end = i === D.shots.length - 1 && D.endCard ? D.endCard : s.t1;
    return '<tr><td>' + num(s.n) + '</td><td class="n">' + num(s.t0) + t.to + num(end) + '</td><td>' + s.text.map(E).join('<br>') + '</td><td>' + E(scene(s)) + '</td><td>' + t[s.move] + (s.trans ? (R.lang === 'fa' ? '؛ ' : '، ') + t.then + (t.tr[s.trans] || s.trans) : '') + '</td></tr>'; }).join('') +
    (D.endCard ? '<tr><td></td><td class="n">' + num(D.endCard) + t.to + num(D.seconds) + '</td><td>–</td><td>' + t.end + ': ' + [(R.end || {}).l1, (R.end || {}).l2].filter(Boolean).map(E).join('، ') + '</td><td>–</td></tr>' : '');
  const frames = done ? '<div class="shots">' + D.shots.map(s => '<div><img src="' + s.frame + '"><div class="c">' + t.n + ' ' + num(s.n) + '</div></div>').join('') + '</div>' : '';
  const html = '<!doctype html><html lang="' + R.lang + '" dir="rtl"><meta charset="utf-8"><title>' + E(R.title || t.title) + '</title><link rel="stylesheet" href="file://' + path.join(__dirname, 'page.css') + '"><body>' +
    (R.label ? '<span class="label">' + E(R.label) + '</span>' : '') + '<h1>' + E(R.title || t.title) + '</h1>' + (R.note ? '<div class="note">' + E(R.note) + '</div>' : '') + frames +
    '<table><tr><th>' + t.idea + '</th><td>' + E(R.idea) + '</td></tr><tr><th>' + t.len + '</th><td>' + num(D.seconds) + ' ' + t.sec + '</td></tr><tr><th>' + t.hook + '</th><td>' + E(R.hook) + '</td></tr><tr><th>' + t.cover + '</th><td>' + E(R.coverTitle) + '</td></tr></table>' +
    '<table class="long"><tr><th>' + [t.n, t.time, t.say, t.see, t.move].join('</th><th>') + '</th></tr>' + rows + '</table><p class="meta">' + (done ? t.real : t.est) + '</p>' +
    (R.caption ? '<h3>' + t.cap + '</h3><div class="post">' + R.caption.split('\n').map(x => '<p>' + E(x) + '</p>').join('') + '<div class="tags">' + E((R.tags || []).map(x => '#' + x).join(' ')) + '</div></div>' : '');
  const tmp = path.join(out, 'plan.html'); fs.writeFileSync(tmp, html);
  page(tmp, path.join(out, 'shot-plan.pdf')); fs.unlinkSync(tmp);
  if (done) {
    const fr = D.shots.slice(0, 6), a = []; fr.forEach(s => a.push('-i', path.join(out, s.frame)));
    const n = fr.length, w = 270, h = 480, g = 20, W = n * w + (n + 1) * g;
    execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error'].concat(a, ['-filter_complex',
      fr.map((s, i) => '[' + i + ':v]scale=' + w + ':' + h + '[f' + i + ']').join(';') + ';color=c=0xF4F6F7:s=' + W + 'x' + (h + 2 * g) + ':d=1[b0];' +
      fr.map((s, i) => '[b' + i + '][f' + i + ']overlay=' + (g + i * (w + g)) + ':' + g + '[b' + (i + 1) + ']').join(';'), '-map', '[b' + n + ']', '-frames:v', '1', '-q:v', '3', path.join(out, 'storyboard.jpg')]));
  }
  if (R.caption) fs.writeFileSync(path.join(out, 'caption.txt'), (R.label ? R.label + '\n\n' : '') + R.caption + '\n\n' + (R.tags || []).map(x => '#' + x).join(' ') + '\n');
  console.log((done ? 'پس از ساخت' : 'برای تأیید') + ': ' + path.join(out, 'shot-plan.pdf'));
}
main(path.resolve(process.argv[2]));
