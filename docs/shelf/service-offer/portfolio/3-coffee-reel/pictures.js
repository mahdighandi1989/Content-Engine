#!/usr/bin/env node
/* عکس اول نمونه‌کار: پیام و عکس مشتری در یک طرف، آنچه تحویل شد در طرف دیگر.   node pictures.js [fa|ar]
   قاب‌ها، کاور و کپشن از خود فایل‌های client/ برداشته می‌شوند؛ چیزی جدا طراحی نشده است. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), page = require('../../tools/page.js');
const T = { fa: { lab: 'نمونه‌کار', h: 'یک ریلز کامل برای فروشگاه ابزار قهوه', got: 'مشتری این را فرستاد', gave: 'ما این را تحویل دادیم', cut: 'فروشگاه و سفارش فرضی‌اند؛ دو عکس آزاد به‌جای عکس مشتری نشسته است.', n: s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]),
    chips: s => [`ویدئوی عمودی، ${s} ثانیه`, 'فایل زیرنویس', 'متن و نقشهٔ نماها'], sub: ['نسخهٔ افقی', 'کاور', 'کپشن و برچسب‌ها'], at: [0, 2, 4] },
  ar: { lab: 'نموذج عمل', h: 'مقطع ريلز كامل لمتجر أدوات القهوة', got: 'هذا ما أرسله العميل', gave: 'وهذا ما سلّمناه', cut: 'المتجر والطلب افتراضيان، والصورة حرة وُضعت مكان صورة العميل.', n: String,
    chips: s => [`فيديو عمودي، ${s} ثانية`, 'ملف ترجمة', 'النص وخطة المشاهد'], sub: ['النسخة الأفقية', 'الغلاف', 'نص المنشور والوسوم'], at: [0, 1, 2] } };
const url = f => 'data:image/' + (/png$/.test(f) ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64'), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (const l of process.argv[2] ? [process.argv[2]] : ['fa', 'ar']) {
  const t = T[l], at = f => path.join(__dirname, f), S = JSON.parse(fs.readFileSync(at(`verify/shots-${l}.json`), 'utf8')), R = JSON.parse(fs.readFileSync(at(`${l}/v60/reel.json`), 'utf8')), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pic-'));
  const when = t.at.map(i => { const s = S.shots[i]; return s.t0 + (Math.min(s.t1, S.endCard) - s.t0) * (i ? 0.72 : 0.5); }).concat(S.seconds - 1.2);
  const grab = (file, s, w, i) => { const f = path.join(tmp, i + '.jpg'); execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', s.toFixed(2), '-i', at(file), '-frames:v', '1', '-vf', 'scale=' + w + ':-2', '-q:v', '2', f]); return url(f); };
  const fr = when.map((s, i) => grab(`client/reel-${l}.mp4`, s, 540, i)), wide = grab(`client/reel-wide-${l}.mp4`, when[l === 'fa' ? 1 : 0], 960, 'w'), cap = fs.readFileSync(at(`client/caption-${l}.txt`), 'utf8').trim().split('\n').filter(Boolean).slice(1);
  const said = fs.readFileSync(at(`${l}/client.txt`), 'utf8').trim().split('\n').filter(Boolean), mine = R.images.filter(f => !/^(scene|card)/.test(f));
  const html = `<!doctype html><html lang="${l}" dir="rtl"><meta charset="utf-8"><style>*{box-sizing:border-box}html,body{margin:0;width:1600px;height:1000px;overflow:hidden}body{background:#ece6dc;color:#1c2430;font-family:Vazirmatn,sans-serif;padding:34px 44px}
    .h{display:flex;align-items:center;gap:20px;font-weight:900;font-size:38px;line-height:1.5}.lab{background:#ffe14d;border-radius:12px;padding:2px 20px;font-size:27px;font-weight:800}
    .c{display:flex;gap:38px;margin-top:20px}.t{font-weight:800;font-size:26px;margin:0 0 12px;color:#134e5e}.msg{background:#fff;border:2px dashed #b3a88f;border-radius:18px;padding:18px 24px;font-size:17.5px;line-height:1.85;width:470px}.msg p{margin:0 0 3px}
    .ph{display:flex;gap:12px;margin-top:14px;height:132px}.ph img{height:100%;border-radius:12px}.fr{display:flex;gap:18px}.fr img{width:241px;border-radius:20px;box-shadow:0 10px 30px #0004;display:block}
    .chips{display:flex;gap:12px;margin-top:20px}.chips span{background:#134e5e;color:#fff;font-weight:700;font-size:19px;border-radius:30px;padding:5px 22px}.m{font-size:16px;color:#5a5344;margin-top:12px}
    .two{display:flex;gap:18px;margin-top:20px}.two>div{font-weight:700;font-size:17px;color:#134e5e}.two img,.cap{height:188px;border-radius:14px;box-shadow:0 6px 18px #0003;display:block;margin-bottom:5px}.cap{background:#fff;color:#1c2430;font-weight:400;font-size:14.5px;line-height:1.72;padding:10px 18px;overflow:hidden}.cap p{margin:0}</style>
    <div class="h"><span class="lab">${t.lab}</span><span>${t.h}</span></div><div class="c"><div><div class="t">${t.got}</div><div class="msg">${said.map(x => `<p>${esc(x)}</p>`).join('')}<div class="ph">${mine.map(f => `<img src="${url(at(`${l}/v60/${f}`))}">`).join('')}</div></div></div>
    <div style="flex:1"><div class="t">${t.gave}</div><div class="fr">${fr.map(f => `<img src="${f}">`).join('')}</div><div class="chips">${t.chips(t.n(Math.round(S.seconds))).map(x => `<span>${x}</span>`).join('')}</div><div class="two"><div><img src="${wide}">${t.sub[0]}</div><div><img src="${url(at(`client/cover-${l}.jpg`))}">${t.sub[1]}</div><div style="flex:1"><div class="cap">${cap.map(x => `<p${/^#/.test(x) ? ' style="color:#257d9a"' : ''}>${esc(x)}</p>`).join('')}</div>${t.sub[2]}</div></div><div class="m">${t.cut}</div></div></div>`;
  const i = path.join(tmp, 'p.html'), png = path.join(tmp, 'p.png'); fs.writeFileSync(i, html); page(i, png, 1600, 1000);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-q:v', '2', at(`screenshots/cover-${l}.jpg`)]); fs.rmSync(tmp, { recursive: true, force: true }); console.log(`screenshots/cover-${l}.jpg`);
}
