// HTMLهای build_delivery.py را به delivery.pdf و تصویرهای آگهی تبدیل می‌کند.
// اجرا: node render.js <پوشهٔ موقت> <مسیر قلم وزیرمتن .woff2>   (npm i vazirmatn؛ Playwright و Chromium لازم است)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const [work, font] = process.argv.slice(2).map(p => path.resolve(p));
const out = path.join(__dirname, '..', 'samples');
(async () => {
  fs.copyFileSync(font, path.join(work, 'font.woff2'));
  fs.copyFileSync(path.join(__dirname, 'style.css'), path.join(work, 'style.css'));
  const b = await chromium.launch(), pg = await b.newPage();
  for (const f of fs.readdirSync(work).filter(f => /^\d.*\.html$/.test(f)).sort()) {
    await pg.goto('file://' + path.join(work, f));
    if (!await pg.evaluate(async () => { await document.fonts.ready; return document.fonts.check('12px Vazirmatn'); })) throw new Error('قلم بار نشد');
    const to = path.join(out, path.basename(f, '.html'), 'delivery.pdf');
    await pg.pdf({ path: to, preferCSSPageSize: true, printBackground: true });
    console.log('✓', path.relative(out, to), Math.round(fs.statSync(to).size / 1024) + 'KB');
  }
  const img = path.join(__dirname, '..', 'images');
  fs.mkdirSync(img, { recursive: true });
  const c = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 });
  await c.goto('file://' + path.join(work, 'cards.html'));
  await c.evaluate(() => document.fonts.ready);
  for (const el of await c.$$('.card')) await el.screenshot({ path: path.join(img, await el.getAttribute('id') + '.png') });
  console.log('✓', fs.readdirSync(img).join('، '));
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
