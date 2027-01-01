// Builds the January photo posts from posts.js and social.html, in feed and story sizes, plus the caption calendar.
// Usage: node social.js        Output: ../social/
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const posts = require('./posts.js'), out = path.join(__dirname, '..', 'social');
const file = (x, i) => `${String(i + 1).padStart(2, '0')}_${x.date.replace(' ', '-')}_${x.name}.jpg`;
(async () => {
  for (const d of ['feed', 'stories']) { fs.rmSync(path.join(out, d), { recursive: true, force: true }); fs.mkdirSync(path.join(out, d), { recursive: true }); }
  const b = await chromium.launch();
  await Promise.all([['feed', 1350], ['stories', 1920]].map(async ([d, h]) => {
    const p = await b.newPage({ viewport: { width: 1080, height: h } }), story = d === 'stories';
    for (const [i, x] of posts.entries()) {
      await p.goto('file://' + path.join(__dirname, 'social.html'));
      await p.evaluate(async ([v, story]) => {
        document.body.className = (story ? 'story ' : '') + (v.deep ? 'deep' : '');
        const bg = document.querySelector('#bg'), W = 1080, H = innerHeight, img = new Image(); img.src = `photos/${v.photo}.jpg`; await img.decode();
        bg.style.backgroundImage = `url(${img.src})`; bg.style.backgroundPosition = v.pos;
        // keep the subject in the clear part of the frame, above the words
        if (!v.full && !v.blur) { const w = v.deep ? .58 : .645; bg.style.top = (story ? 205 : 95) + 'px'; bg.style.bottom = (1 - (story ? w - .04 : w)) * 100 + '%'; }
        if (v.blur) { bg.style.filter = 'blur(14px) brightness(.55)'; bg.style.inset = '-40px'; }
        document.querySelector('main').innerHTML = v.html; document.querySelector('#src').textContent = v.src || 'Source: U.S. EPA';
        let ex = v.x || '';
        if (v.kit) ex += `<img id="kit" src="photos/kit.png" style="${v.kit.replace('{t}', v.kt[story ? 1 : 0])}">`;
        document.querySelector('#x').innerHTML = ex;
        if (v.nk) { // set the canisters on the nightstand in the photo, whatever the crop
          const bh = bg.clientHeight, s = Math.max(W / img.width, bh / img.height), [px, py] = v.pos.split(' ').map(parseFloat);
          const ox = (W - img.width * s) * px / 100, oy = (bh - img.height * s) * py / 100, k = new Image(); k.src = 'photos/kit.png'; k.id = 'kit';
          const kw = 128 * s; k.style.cssText = `width:${kw}px;left:${ox + 420 * s}px;top:${bg.offsetTop + oy + 712 * s - kw * 1.14}px;filter:drop-shadow(0 6px 6px rgba(0,0,0,.35))`;
          document.querySelector('#x').append(k); await k.decode();
        }
        await document.fonts.ready; await Promise.all([...document.images].map(q => q.decode()));
      }, [x.look, story]);
      const r = await p.evaluate(() => { const m = document.querySelector('main').getBoundingClientRect(), l = document.querySelector('#logo').getBoundingClientRect(); return { top: m.top - l.bottom, wide: Math.max(...[...document.querySelectorAll('main *, footer *')].map(e => e.getBoundingClientRect().right)) }; });
      if (r.top < 120 || r.wide > 1024) throw new Error(`${x.name} ${d} ${JSON.stringify(r)}`);
      await p.screenshot({ path: path.join(out, d, file(x, i)), type: 'jpeg', quality: 90 });
    }
  }));
  const p = await b.newPage();
  const rows = posts.map((x, i) => `<section><img src="data:image/jpeg;base64,${fs.readFileSync(path.join(out, 'feed', file(x, i))).toString('base64')}"><div><h2>${i + 1}. ${x.day}, January ${+x.date.slice(4)}</h2><p>${x.caption}</p><p class="t">${x.tags}</p></div></section>`).join('');
  await p.setContent(`<style>body{font:13.5px/1.5 Arial,sans-serif;color:#111;margin:0}h1{font-size:22px;margin:0 0 4px}section{display:flex;gap:20px;padding:14px 0;border-top:1px solid #ccc;break-inside:avoid}img{width:150px;height:187px;flex:none}h2{font-size:15px;margin:0 0 6px}p{margin:0 0 8px}.t{color:#007d7a}</style><h1>Radon Action Month social calendar</h1><p>One post every other day, January 3 to 31, 2027. Copy the caption and hashtags under each date.</p>${rows}`);
  await p.pdf({ path: path.join(out, 'Radon_Social_Calendar_and_Captions.pdf'), format: 'Letter', printBackground: true, margin: { top: '.6in', bottom: '.6in', left: '.7in', right: '.7in' } });
  await b.close(); console.log('built', posts.length);
})();
