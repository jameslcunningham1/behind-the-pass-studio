// Builds the one social post used for every market. Usage: node social.js   Output: ../social/
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const out = path.join(__dirname, '..', 'social');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage();
  for (const [name, h] of [['Feed_1080x1350', 1350], ['Story_1080x1920', 1920]]) {
    await p.setViewportSize({ width: 1080, height: h });
    await p.goto('file://' + path.join(__dirname, 'social.html'));
    await p.evaluate(s => { document.body.className = s ? 'story' : ''; return document.fonts.ready; }, h > 1500);
    const over = await p.evaluate(() => { const m = document.querySelector('main'); return Math.max(m.scrollHeight - m.clientHeight, document.body.scrollHeight - innerHeight); });
    if (over > 0) throw new Error(`${name}: ${over}px too tall`);
    await p.screenshot({ path: path.join(out, `Silverhouse_Radon_Social_${name}.png`) }); console.log('built', name);
  }
  await b.close();
})();
