// Builds the January social posts from posts.js, in feed and story sizes, plus the caption calendar.
// Usage: node social.js        Output: ../social/
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const posts = require('./posts.js'), out = path.join(__dirname, '..', 'social');
const css = `
.alt{background:#00d5d1}.alt header{background:#0d0d0d}
main.v{justify-content:flex-start}.v .tag{margin-bottom:auto}.v .cta{margin-top:auto}.v .src{margin-top:20px;min-height:26px}
.v h1{font-size:96px;text-wrap:balance}
.big{font:700 330px/1 Oswald;color:#00d5d1;letter-spacing:-4px;white-space:nowrap}.big.l{font-size:290px}
.say{font:600 56px/1.3 Oswald;text-wrap:balance;margin-top:34px}.sm{font-size:30px;color:#a5a5a5;margin-top:14px}
.txt{font-size:42px;line-height:1.4;color:#d8d8d8;text-wrap:balance;margin-top:26px}
.ls{margin-top:36px}.ls div{display:grid;grid-template-columns:110px 1fr;align-items:center;border-top:2px solid #3a3a3a;padding:22px 0}
.ls i{font:700 82px/1 Oswald;color:#00d5d1}.ls h2{font:600 44px/1.25 Oswald}.ls p{font-size:33px;line-height:1.35;color:#d8d8d8}
.sc{margin-top:36px;display:flex;flex-direction:column;gap:16px}.sc div{display:grid;grid-template-columns:350px 1fr;align-items:center;background:#161616;border-left:12px solid #5d6b6b;padding:24px 32px}
.sc div:nth-child(2){border-color:#5fb9b6}.sc div:nth-child(3){border-color:#00d5d1}.sc div:nth-child(3) strong{color:#00d5d1}
.sc strong{font:700 64px/1.15 Oswald;white-space:nowrap}.sc h2{font:600 42px/1.25 Oswald}.sc p{font-size:30px;line-height:1.35;color:#d8d8d8}
.alt .tag{border-color:#0d0d0d;color:#0d0d0d}.lab{font:600 32px/1 Raleway;letter-spacing:6px;color:#0d0d0d}
.q{font:700 104px/1.12 Oswald;color:#0d0d0d;text-wrap:balance;margin:18px 0 44px}
.fact{background:#0d0d0d;padding:42px 44px}.fact .lab{color:#00d5d1}.fact p{font:600 52px/1.32 Oswald;text-wrap:balance;margin-top:18px}
.alt .cta{background:#0d0d0d;color:#fff}.alt .src{color:#0d0d0d}
.alt .big,.alt .say,.alt .ls i,.alt .ls h2,.alt h1{color:#0d0d0d}.alt h1 b{color:#fff;background:#0d0d0d;display:table;padding:0 22px;margin:8px 0 0 -4px}.alt .ls div{border-color:#0d0d0d}.alt .ls p{color:#0d0d0d}
.v .cta{padding:22px 34px}.v .cta h3{font-size:42px}`;
const house = `<svg width="340" viewBox="0 0 252 252" fill="none" style="align-self:center;margin-bottom:24px;flex:none"><path d="M0 176H52M200 176H252" stroke="#a5a5a5" stroke-width="2"/><path d="M34 96 126 24l92 72" stroke="#00d5d1" stroke-width="6"/><path d="M52 84V214H200V84" stroke="#d8d8d8" stroke-width="4"/><path d="M52 150H200" stroke="#d8d8d8" stroke-width="2"/><path d="M112 72h28v28h-28zM126 72v28M112 86h28" stroke="#00d5d1" stroke-width="3"/><g fill="#00d5d1">${[[70,168,4],[92,160,3],[110,170,4],[140,164,4],[160,170,3],[183,162,4],[76,134,3],[100,126,4],[150,132,3],[178,124,3],[90,106,2.5],[162,104,2.5]].map(d => `<circle cx="${d[0]}" cy="${d[1]}" r="${d[2]}"/>`).join('')}</g><g stroke="#00d5d1" stroke-width="3"><path d="M84 244V192M77 200l7-9 7 9M126 244V182M119 190l7-9 7 9M168 244V192M161 200l7-9 7 9"/></g></svg>`;
const body = { stat: p => `<div class="big${p.big.length > 6 ? ' l' : ''}">${p.big}</div><p class="say">${p.text}</p>${p.small ? `<p class="sm">${p.small}</p>` : ''}`,
  myth: p => `<div class="lab">MYTH</div><p class="q">${p.myth}</p><div class="fact"><div class="lab">FACT</div><p>${p.fact}</p></div>`,
  list: p => `<h1>${p.head}</h1><div class="ls">${p.rows.map(([h, t], i) => `<div><i>${i + 1}</i><span><h2>${h}</h2><p>${t}</p></span></div>`).join('')}</div>`,
  scale: p => `<h1>${p.head}</h1><div class="sc">${p.rows.map(([n, h, t]) => `<div><strong>${n}</strong><span><h2>${h}</h2><p>${t}</p></span></div>`).join('')}</div>`,
  house: p => `${house}<h1>${p.head}</h1><p class="txt">${p.text}</p>` };
const main = p => `<div class="tag">${p.tag ? p.tag + '  |  RADON ACTION MONTH' : 'NATIONAL RADON ACTION MONTH'}</div>${body[p.type](p)}<div class="cta"><h3>Don’t guess on radon.</h3><p>www.silverhouseinspections.com</p></div><p class="src">Source: ${p.src || 'U.S. EPA'}${p.type === 'scale' || /pCi/.test(JSON.stringify(p.rows || '')) ? '. pCi/L = picocuries per liter of air.' : ''}</p>`;
(async () => {
  for (const d of ['feed', 'stories']) { fs.rmSync(path.join(out, d), { recursive: true, force: true }); fs.mkdirSync(path.join(out, d), { recursive: true }); }
  const b = await chromium.launch(), p = await b.newPage();
  for (const [i, x] of posts.entries()) for (const [d, h] of [['feed', 1350], ['stories', 1920]]) {
    await p.setViewportSize({ width: 1080, height: h });
    await p.goto('file://' + path.join(__dirname, 'social.html'));
    if (x.type) { await p.addStyleTag({ content: css }); await p.evaluate(m => { const e = document.querySelector('main'); e.className = 'v'; e.innerHTML = m; }, main(x)); }
    await p.evaluate(c => { document.body.className = c; return document.fonts.ready; }, (h > 1500 ? 'story ' : '') + (x.alt ? 'alt' : ''));
    const bad = await p.evaluate(() => { const m = document.querySelector('main'), c = [...m.children]; let gap = 1e9; for (let i = 1; i < c.length; i++) gap = Math.min(gap, c[i].getBoundingClientRect().top - c[i - 1].getBoundingClientRect().bottom);
      return { over: Math.max(m.scrollHeight - m.clientHeight, 0), wide: Math.max(...[...m.querySelectorAll('*')].map(e => e.getBoundingClientRect().right)), gap }; });
    if (bad.over > 0 || bad.wide > 1030) throw new Error(x.name + ' ' + d + ' ' + JSON.stringify(bad));
    await p.screenshot({ path: path.join(out, d, `${String(i + 1).padStart(2, '0')}_${x.date.replace(' ', '-')}_${x.name}.png`) });
  }
  // caption calendar
  const rows = posts.map((x, i) => { const n = String(i + 1).padStart(2, '0'), img = fs.readFileSync(path.join(out, 'feed', `${n}_${x.date.replace(' ', '-')}_${x.name}.png`)).toString('base64');
    return `<section><img src="data:image/png;base64,${img}"><div><h2>${i + 1}. ${x.day}, January ${+x.date.slice(4)}</h2><p>${x.caption}</p><p class="t">${x.tags}</p></div></section>`; }).join('');
  await p.setContent(`<style>body{font:13.5px/1.5 Arial,sans-serif;color:#111;margin:0}h1{font-size:22px;margin:0 0 4px}section{display:flex;gap:20px;padding:14px 0;border-top:1px solid #ccc;break-inside:avoid}img{width:150px;height:187px;flex:none}h2{font-size:15px;margin:0 0 6px}p{margin:0 0 8px}.t{color:#007d7a}</style><h1>Radon Action Month social calendar</h1><p>One post every other day, January 3 to 31, 2027. Copy the caption and hashtags under each date.</p>${rows}`);
  await p.pdf({ path: path.join(out, 'Radon_Social_Calendar_and_Captions.pdf'), format: 'Letter', printBackground: true, margin: { top: '.6in', bottom: '.6in', left: '.7in', right: '.7in' } });
  await b.close(); console.log('built', posts.length);
})();
