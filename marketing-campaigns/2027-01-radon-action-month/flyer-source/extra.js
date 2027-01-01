// Builds the back-pocket flyers, good for every market, in the same frame as flyer.html.
// Usage: node extra.js        Output: ../flyers/back-pocket/
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const QRCode = require('qrcode');
const URL_ = 'www.silverhouseinspections.com', PHONE = ''; // add a phone number to print it before the web address
const out = path.join(__dirname, '..', 'flyers', 'back-pocket');

const css = `
.sub{max-width:none;font-size:17px}
h1{font-size:54px}
.list{margin-top:.2in;display:flex;flex-direction:column;flex:1;justify-content:space-evenly;padding-bottom:.12in}
.row{display:grid;grid-template-columns:.62in 1fr;align-items:center;padding:.1in 0;border-top:1px solid #3a3a3a}
.row>b{font:700 40px/1 Oswald;color:var(--c)}
.row h2,.mf h2{font-size:21px}.row p{font-size:15.5px;line-height:1.45;color:var(--s);margin-top:2px}
.mf{display:grid;grid-template-columns:2.5in 1fr;gap:.3in;align-items:start;padding:.12in 0 .08in;border-top:1px solid #3a3a3a}
.mf small{display:block;font:600 11.5px/1 Raleway;letter-spacing:2px;color:#a5a5a5;margin-bottom:5px}.mf small.y{color:var(--c)}
.mf h2{text-transform:none;letter-spacing:0;color:#fff}.mf p{font-size:15.5px;line-height:1.45;color:#fff}
.lv{display:grid;grid-template-columns:2.05in 1fr;background:var(--p);border-left:8px solid var(--c)}
.lv>strong{white-space:nowrap;font:700 38px/1.15 Oswald;padding:.17in 0 .17in .25in;align-self:center}.lv>strong span{display:block;font:400 13px/1.3 Inter;color:var(--s)}
.lv>div{padding:.17in .25in;align-self:center}.lv h2{font-size:23px}.lv p{font-size:15.5px;line-height:1.45;color:var(--s);margin-top:2px}
.lv.a{border-color:#5d6b6b}.lv.b{border-color:#5fb9b6}.lv.c>strong{color:var(--c)}
.note{font-size:14.5px;line-height:1.5;color:var(--s);border-top:1px solid #3a3a3a;padding-top:.13in}.note b{color:#fff;font-weight:600}`;

const rows = a => `<div class="list">${a.map(([h, p], i) => `<div class="row"><b>${i + 1}</b><div><h2>${h}</h2><p>${p}</p></div></div>`).join('')}</div>`;
const flyers = {
  Home_Buyers: {
    h1: 'Buying a home? <b>Test for radon first.</b>',
    sub: 'You can’t see it or smell it, and it won’t show up in a listing. Find out before closing, while you still have options.',
    body: rows([
      ['Ask for past results', 'Has the home been tested? When, where in the home, and has anything been remodeled since?'],
      ['Test during your inspection period', 'A test runs at least 48 hours, so book it with your home inspection, not after it.'],
      ['Know your number', 'EPA says fix the home at 4.0 pCi/L or higher, and consider it from 2.0 to 4.0.'],
      ['Don’t walk away from a good house', 'High radon can be fixed in most homes, for about the cost of other common repairs. Talk to your agent about who handles it.']]),
    offer: 'Don’t guess on radon.\nHave a Silverhouse inspector test it right.', how: 'We set the test, control the conditions, and walk you through your results and next steps.',
    add: 'Add a 48-hour radon test to your home inspection.' },
  For_Agents: {
    h1: 'Radon questions? <b>Here are your answers.</b>',
    sub: 'Four common questions, with answers you can share with your clients.',
    body: rows([
      ['“Do we really need to test?”', 'EPA recommends testing every home, whatever its age, style or county. It’s the only way to know.'],
      ['“Will it slow down the deal?”', 'A test runs at least 48 hours. Book it with the home inspection so it starts as early as possible.'],
      ['“What if it comes back high?”', 'At 4.0 pCi/L or higher, EPA says fix it. A radon contractor can vent it outside, then the home is retested.'],
      ['“Does high radon kill the sale?”', 'It doesn’t have to. It’s a known problem with a known fix, and costs about the same as other common home repairs.']]),
    offer: 'Radon question?\nSend your client to Silverhouse.', how: 'We set the test, control the conditions, and walk your client through the results and next steps.',
    add: 'Add a 48-hour radon test to any home inspection.' },
  Myths: {
    h1: 'Radon myths <b>that put families at risk</b>',
    sub: 'EPA estimates radon is linked to about 21,000 lung cancer deaths a year in the U.S.',
    body: `<div class="list">${[
      ['“It’s a new house, so we’re fine.”', 'Any home can have a radon problem: new or old, drafty or well sealed.'],
      ['“We don’t have a basement.”', 'Homes on slabs and crawl spaces can have high radon too. It comes up from the soil under any home.'],
      ['“My neighbor’s test was low.”', 'Radon changes from house to house. Your neighbor’s result can’t tell you yours.'],
      ['“We’re in a low-risk county.”', 'High levels have been found in counties of every risk level. EPA says test no matter where you live.'],
      ['“If it’s high, we’re stuck.”', 'Most homes can be fixed for about the cost of other common home repairs.']]
      .map(([m, f]) => `<div class="mf"><div><small>MYTH</small><h2>${m}</h2></div><div><small class="y">FACT</small><p>${f}</p></div></div>`).join('')}</div>`,
    offer: 'Don’t guess on radon.\nHave a Silverhouse inspector test it right.', how: 'We set the test, control the conditions, and walk you through your results and next steps.',
    add: 'Book a 48-hour radon test for your home.' },
  Know_Your_Number: {
    h1: 'Got your radon result? <b>Here’s what it means.</b>',
    sub: 'Radon is measured in picocuries per liter of air, or pCi/L. Find your number below.',
    body: `<div class="list">${[
      ['a', 'Under 2.0', 'Lower risk', 'No fix needed right now. Keep your report, and test again after any major remodel.'],
      ['b', '2.0 to 3.9', 'Think about fixing it', 'This is below EPA’s action level, but there is still some risk. EPA says consider lowering it.'],
      ['c', '4.0 and up', 'Fix it', 'This is EPA’s action level. A qualified radon contractor can vent the gas outside. Test again afterward to make sure it worked.']]
      .map(([c, n, h, p]) => `<div class="lv ${c}"><strong>${n}<span>pCi/L</span></strong><div><h2>${h}</h2><p>${p}</p></div></div>`).join('')}
      <p class="note"><b>When to test again:</b> after a fix, at least every two years once a radon system is in, and after any major remodel. Remodeling can change the radon level in any home.</p></div>`,
    offer: 'Don’t have a number yet?\nHave a Silverhouse inspector test it right.', how: 'We set the test, control the conditions, and walk you through your results and next steps.',
    add: 'Book a 48-hour radon test for your home.' },
};

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 816, height: 1056 }, deviceScaleFactor: 2 });
  const qr = await QRCode.toString('https://' + URL_, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
  for (const [name, f] of Object.entries(flyers)) for (const press of [false, true]) {
    await page.goto('file://' + path.join(__dirname, 'flyer.html'));
    await page.addStyleTag({ content: css });
    await page.evaluate(([f, qr, press, url]) => {
      document.body.className = press ? 'press' : '';
      const $ = s => document.querySelector(s);
      $('.hero').outerHTML = `<h1 style="margin-top:.13in">${f.h1}</h1><p class="sub">${f.sub}</p>${f.body}`;
      for (const s of ['.stats', '.local', '.steps']) $(s).remove();
      $('#offer').textContent = f.offer; $('.cta .how').textContent = f.how; $('#add').textContent = f.add; $('#url').textContent = url;
      $('#qr').innerHTML = qr;
      $('footer').innerHTML = '<div class="f">Source: U.S. EPA. pCi/L = picocuries per liter of air.</div>';
    }, [f, qr, press, (PHONE ? PHONE + '   ' : '') + URL_]);
    await page.evaluate(() => document.fonts.ready);
    const over = await page.evaluate(() => { const p = document.querySelector('#page'), l = document.querySelector('.list'); return Math.max(p.scrollHeight - p.clientHeight, l.scrollHeight - l.clientHeight); });
    if (over > 0) throw new Error(`${name}: content is ${over}px too tall`);
    const base = path.join(out, `Silverhouse_Radon_${name}_8.5x11`);
    await page.pdf({ path: `${base}_${press ? 'PRESS' : 'PROOF'}.pdf`, printBackground: true, width: press ? '9.25in' : '8.5in', height: press ? '11.75in' : '11in', pageRanges: '1' });
    if (!press) { await page.screenshot({ path: `${base}.png` }); console.log('built', name); }
  }
  await browser.close();
})();
