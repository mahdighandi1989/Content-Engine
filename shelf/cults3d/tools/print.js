// Turn the pages from sheets.py into guide/girih-tile-guide.pdf, images/bundle-contents.jpg and images/bundle-cover.jpg.
// Run: node print.js <build folder>
const path = require('path'), { pathToFileURL } = require('url'), { chromium } = require('playwright');
const build = path.resolve(process.argv[2]), here = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  const open = async n => { await p.goto(pathToFileURL(path.join(build, n + '.html')).href); await p.evaluate(() => document.fonts.ready); };
  await open('guide'); await p.pdf({ path: path.join(here, 'guide', 'girih-tile-guide.pdf'), preferCSSPageSize: true, printBackground: true });
  await open('contents'); await p.screenshot({ path: path.join(here, 'images', 'bundle-contents.jpg'), type: 'jpeg', quality: 90 });
  await p.setViewportSize({ width: 1200, height: 600 });
  await open('cover'); await p.screenshot({ path: path.join(here, 'images', 'bundle-cover.jpg'), type: 'jpeg', quality: 91 });
  await b.close(); console.log('✓ guide, contents, cover');
})().catch(e => { console.error(e.message); process.exit(1); });
