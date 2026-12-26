/* همان گام‌هایی که راهنمای بسته به مشتری می‌گوید، با کلیک در پیشخوان وردپرس: محصولات ← درون‌ریزی ← فایل ← ادامه ← اجرا؛ بعد متن دسته از فایل اکسل، ستون HTML.
   WP_USER=… WP_PASS=… node shop.js <نشانی سایت> <پوشهٔ zip> <پوشهٔ عکس‌ها>   (پس از shop.php prep و پیش از shop.php check) */
const { chromium } = require('playwright'), path = require('path'), { execFileSync } = require('child_process');
const [, , B, zip, shots] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 860 } }); p.setDefaultTimeout(60000);
  await p.route(u => !u.href.startsWith(B), r => r.abort());
  await p.goto(B + '/wp-login.php'); await p.fill('#user_login', process.env.WP_USER); await p.fill('#user_pass', process.env.WP_PASS);
  await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.click('#wp-submit')]);
  for (const [file, update] of [['products.csv', false], ['products-update.csv', true]]) {
    await p.goto(B + '/wp-admin/edit.php?post_type=product', { waitUntil: 'domcontentloaded' });
    await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.evaluate(() => [...document.querySelectorAll('a')].find(a => a.href.includes('product_importer')).click())]);
    await p.setInputFiles('#upload', path.join(zip, file)); if (update) await p.check('#woocommerce-importer-update-existing');
    await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.click('.wc-actions button[type=submit]')]);
    const left = await p.$$eval('.wc-importer-mapping-table-wrapper tbody tr', r => r.filter(x => !x.querySelector('select').value).map(x => x.querySelector('td').innerText.trim().split('\n')[0])), n = await p.$$eval('.wc-importer-mapping-table-wrapper tbody tr', r => r.length);
    await Promise.all([p.waitForURL(/step=done/, { waitUntil: 'domcontentloaded' }), p.click('.wc-actions button[type=submit]')]);
    console.log(`${file}${update ? ' با تیک به‌روزرسانی' : ''}: ${n} ستون، ${left.length ? 'بی نگاشت: ' + left.join('، ') : 'همه خودکار شناخته شد'}\n    ${(await p.innerText('.woocommerce-importer-done')).replace(/\s+/g, ' ').replace(/ (فایل آپلود شده|تم رفع الملف):.*/, '').trim()}`);          // نام فایل موقت هر بار تصادفی است
    await p.screenshot({ path: path.join(shots, `import-${update ? 2 : 1}.png`) });
  }
  await p.setViewportSize({ width: 1340, height: 900 }); await p.goto(B + '/wp-admin/edit.php?post_type=product', { waitUntil: 'domcontentloaded' }); await p.addStyleTag({ content: 'body,td,th,a,strong{font-family:Vazirmatn}' }); await p.waitForTimeout(900); await p.locator('#wpbody-content table.wp-list-table').screenshot({ path: path.join(shots, 'admin.png') });
  const py = 'import json,sys,openpyxl; w=openpyxl.load_workbook(sys.argv[1]).worksheets; print(json.dumps([[r[1].value,r[5].value] for s in w if s.max_column==6 for r in s if str(r[5].value).startswith("<")]))';
  for (const [name, html] of JSON.parse(execFileSync('python3', ['-I', '-c', py, path.join(zip, 'products.xlsx')]))) {
    await p.goto(B + '/wp-admin/edit-tags.php?taxonomy=product_cat&post_type=product', { waitUntil: 'domcontentloaded' });
    await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.evaluate(n => [...document.querySelectorAll('a.row-title')].find(a => a.textContent.replace(/^[—\s]+/, '').trim() === n).click(), name)]); await p.waitForTimeout(1200);
    await p.evaluate(h => { for (const t of document.querySelectorAll('textarea[name=description]')) { t.value = h; const e = window.tinymce && window.tinymce.get(t.id); if (e) e.setContent(h); } }, html);
    await Promise.all([p.waitForNavigation({ waitUntil: 'domcontentloaded' }), p.click('#edittag input[type=submit], #edittag button[type=submit]')]);
    console.log(`متن دستهٔ «${name}» در خانهٔ «توضیح» گذاشته و ذخیره شد`);
  }
  await b.close();
})().catch(e => { console.error('✗ ' + e.message.slice(0, 500)); process.exit(1); });
