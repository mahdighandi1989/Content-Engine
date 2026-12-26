#!/usr/bin/env node
/* کارت‌های دستور V60 برای همین ریلز: چهار تصویر، بی مدل و بی هزینه.   node cards.js
   عددها همان‌هایی است که گوینده می‌گوید و در client.txt هست؛ جمع‌ها: ۳۰، ۹۰، ۱۵۰، ۲۱۰. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), page = require('../../tools/page.js');
const I = { bean: '<ellipse cx="50" cy="50" rx="27" ry="38" transform="rotate(28 50 50)"/><path d="M63 17c-14 14 6 26-8 38-9 8-15 14-18 27"/>', drop: '<path d="M50 12c17 23 28 36 28 51a28 28 0 0 1-56 0c0-15 11-28 28-51z"/><path d="M36 66a15 15 0 0 0 13 13"/>',
  clock: '<circle cx="50" cy="55" r="33"/><path d="M50 36v20l13 9M41 10h18M50 10v12"/>' };
const svg = (k, n) => `<svg viewBox="0 0 100 100" width="${n}" height="${n}" fill="none" stroke="#134e5e" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${I[k]}</svg>`;
const CSS = `<meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;background:#f7f1e6;color:#16222e;font-family:Vazirmatn,sans-serif;direction:rtl;overflow:hidden}
 .p{display:inline-block;background:#134e5e;color:#fff;font-weight:800;font-size:58px;line-height:1.5;padding:6px 44px;border-radius:60px} .t{background:#ffd84a;color:#16222e;font-weight:800;font-size:44px;line-height:1.5;padding:4px 28px;border-radius:40px;white-space:nowrap}
 .r{display:flex;align-items:center;gap:34px;border-bottom:3px solid #e6dac4} .r:last-child{border:0} .b{font-weight:900;font-size:170px;line-height:1.1;min-width:230px;text-align:center} .u{font-weight:700;font-size:62px;line-height:1.45;white-space:nowrap}</style>`;
const row = (h, icon, big, unit, tag, w) => `<div class="r" style="height:${h}px">${svg(icon, 130)}<div class="b" style="min-width:${w || 230}px">${big}</div><div class="u">${unit}</div>${tag ? `<div class="t" style="margin-inline-start:auto">${tag}</div>` : ''}</div>`;
/** دریپر از بالا: بستر قهوه، حلقهٔ کاغذ و مسیر مارپیچ آب از وسط */
function top() {
  const X = 540, Y = 566, pts = []; for (let a = 0; a <= 360 * 2.72; a += 6) { const r = 24 + 208 * a / (360 * 2.72), k = (a - 90) * Math.PI / 180; pts.push([X + r * Math.cos(k), Y + r * Math.sin(k)]); }
  const [p, q] = pts.slice(-3).filter((_, i) => i !== 1), ang = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, ring = Array.from({ length: 40 }, (_, i) => `<line x1="${X}" y1="${Y - 286}" x2="${X}" y2="${Y - 362}" transform="rotate(${i * 9} ${X} ${Y})"/>`).join('');
  return `<svg viewBox="0 0 1080 1080" width="1080" height="1080"><circle cx="${X}" cy="${Y}" r="398" fill="#e59a1c"/><circle cx="${X}" cy="${Y}" r="370" fill="#fdfaf2"/><g stroke="#dccfb6" stroke-width="4">${ring}</g>
    <circle cx="${X}" cy="${Y}" r="284" fill="#5b3a22"/><circle cx="${X}" cy="${Y}" r="262" fill="#6f4a2d"/>
    <path d="M${pts.map(z => z.map(n => n.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#9fe3f5" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="24" fill="#fff"/>
    <path d="M-10 -40L52 0L-10 40Z" fill="#9fe3f5" transform="translate(${q[0]} ${q[1]}) rotate(${ang})"/></svg>
    <div style="position:absolute;top:28px;left:0;right:0;text-align:center"><span class="p" style="background:#f7f1e6;color:#134e5e">مارپیچ، از وسط</span></div>
    <div style="position:absolute;right:44px;bottom:44px;background:#fff;color:#b3261e;font-weight:800;font-size:48px;line-height:1.4;padding:10px 30px;border-radius:40px">روی کاغذ نه</div>
    <div style="position:absolute;left:44px;bottom:44px;background:#ffd84a;font-weight:800;font-size:48px;line-height:1.4;padding:10px 30px;border-radius:40px">حداکثر ۳ دقیقه</div>`;
}
const C = {
  'fa/v60/card-1.png': [1080, 1080, `<div style="padding:52px 64px"><div style="text-align:center"><span class="p">نوبت اول</span></div>${row(300, 'bean', '۱۵', 'گرم قهوه')}${row(300, 'drop', '۳۰', 'میلی‌لیتر<br>آب داغ', '۲ برابر')}${row(300, 'clock', '۳۰', 'ثانیه صبر')}</div>`],
  'fa/v60/card-2.png': [1200, 800, `<div style="padding:44px 56px;text-align:center"><span class="p">سه نوبت بعد</span> <span class="t" style="display:inline-block;margin-inline-start:18px">هر بار ۴ برابر</span>
    <div style="display:flex;gap:26px;margin-top:38px">${['۹۰', '۱۵۰', '۲۱۰'].map(s => `<div style="flex:1;background:#fff;border-radius:34px;padding:26px 10px 22px">${svg('drop', 108)}<div style="font-weight:900;font-size:176px;line-height:1.15">۶۰</div><div style="font-weight:700;font-size:50px">میلی‌لیتر</div><div style="margin-top:14px;border-top:3px solid #e6dac4;padding-top:10px;font-weight:700;font-size:44px;color:#134e5e">روی هم ${s}</div></div>`).join('')}</div></div>`],
  'fa/v60/card-3.png': [1080, 1080, `<div style="background:#123f4d;height:1080px;position:relative">${top()}</div>`],
  'ar/v60/card-1.png': [1080, 1080, `<div style="padding:36px 60px"><div style="text-align:center"><span class="p">وصفة V60</span></div>${row(228, 'bean', '15', 'غرامًا<br>من القهوة', '', 312)}${row(228, 'drop', '30', 'مل<br>ماء ساخن', 'ضعفان', 312)}${row(228, 'clock', '30', 'ثانية<br>انتظار', '', 312)}${row(228, 'drop', '60<span style="font-size:96px;font-weight:800;color:#134e5e"> ×3</span>', 'مل', 'أربعة أضعاف', 312)}</div>`],
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cards-'));
for (const [f, [w, h, body]] of Object.entries(C)) { const i = path.join(tmp, 'c.html'); fs.writeFileSync(i, '<!doctype html>' + CSS + body); page(i, path.join(__dirname, f), w, h); console.log(f, w + 'x' + h); }
fs.rmSync(tmp, { recursive: true, force: true });
