#!/usr/bin/env node
/* HTML به PDF یا تصویر، با همان مرورگری که موتور برای کارت‌ها به کار می‌برد.
 *   node page.js in.html out.pdf            node page.js in.html out.png <پهنا> <بلندا> [مقیاس]   */
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const CK = require(path.resolve(__dirname, '../../../../tools/cardkit/index.js'));

function page(input, out, w, h, scale) {
  const url = 'file://' + path.resolve(input);
  const base = ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=4000'];
  const args = /\.pdf$/.test(out) ? base.concat(['--no-pdf-header-footer', '--print-to-pdf=' + path.resolve(out), url])
    : base.concat(['--force-device-scale-factor=' + (scale || 1), '--window-size=' + w + ',' + h, '--screenshot=' + path.resolve(out), url]);
  if (fs.existsSync(out)) fs.unlinkSync(out);
  execFileSync(CK.chromeExe(), args, { stdio: ['ignore', 'ignore', 'ignore'], timeout: 60000 });
  if (!fs.existsSync(out)) throw new Error('ساخته نشد: ' + out);
}
/** اثر انگشت هرچه ریلز از آن ساخته می‌شود: reel.json، عکس‌ها، لوگو و صدا. reel.js می‌نویسد؛ plan.js و pack.py دوباره حساب می‌کنند. */
page.src = (dir, R) => { const sha = x => require('crypto').createHash('sha1').update(x).digest('hex'), of = f => { const p = path.resolve(dir, f); return fs.existsSync(p) ? sha(fs.readFileSync(p)) : '-'; };
  return sha(['reel.json'].concat(R.images, R.logo || [], (R.voice && R.voice.file) || 'voice.wav').map(of).join('')); };
/** صحنهٔ هوش مصنوعی: نام فایلش با scene شروع می‌شود (ai.py با نام دیگری نمی‌سازد). هر عکس دیگری مال مشتری است و کامل نشان داده می‌شود. */
page.isScene = f => /^scene/.test(path.basename(f));
/** کارت عدد یا نوشته که خودمان ساخته‌ایم: مثل عکس مشتری کامل روی کارت می‌نشیند، ولی عکس مشتری حساب نمی‌شود. */
page.isCard = f => /^card/.test(path.basename(f));
/** عدد، قول و نام فروشگاه باید در حرف مشتری باشد (words.py)؛ نباشد، پیش از هر ساختن و خرج کردنی می‌ایستد. */
page.words = dir => { try { execFileSync(process.env.PYTHON || 'python3', [path.join(__dirname, 'words.py'), dir], { stdio: ['ignore', 'pipe', 'inherit'] }); }
  catch (e) { console.error('با حرف مشتری نمی‌خواند:\n' + e.stdout); process.exit(1); } };
module.exports = page;
if (require.main === module) { const [i, o, w, h, s] = process.argv.slice(2); page(i, o, w, h, s); }
