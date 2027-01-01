// Builds every flyer from markets.json. Needs: npm i playwright qrcode
// Usage: node build.js        Output: ../flyers/
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const QRCode = require('qrcode');
const out = path.join(__dirname, '..', 'flyers');
(async () => {
  const markets = JSON.parse(fs.readFileSync(path.join(__dirname, 'markets.json'), 'utf8'));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 2 });
  for (const [name, m] of Object.entries(markets)) {
    const qr = await QRCode.toString('https://' + m.url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
    for (const press of [false, true]) {
      await page.goto('file://' + path.join(__dirname, 'flyer.html'));
      await page.evaluate(([m, qr, press]) => fill(m, qr, press), [m, qr, press]);
      await page.evaluate(() => document.fonts.ready);
      const over = await page.evaluate(() => document.querySelector('#page').scrollHeight - document.querySelector('#page').clientHeight);
      if (over > 0) throw new Error(`${name}: content is ${over}px too tall`);
      const base = path.join(out, `Silverhouse_Radon_Flyer_${name}_8.5x11`);
      await page.pdf({ path: `${base}_${press ? 'PRESS' : 'PROOF'}.pdf`, printBackground: true,
        width: press ? '9.25in' : '8.5in', height: press ? '11.75in' : '11in', pageRanges: '1' });
      if (!press) await page.screenshot({ path: `${base}.png` });
    }
    console.log('built', name);
  }
  await browser.close();
})();
