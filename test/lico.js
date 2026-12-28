// «Лицом к лицу» и «Тропа» (Playwright): нажимает настоящие кнопки, партия начинается с выбранным соперником, цветом и часами
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', errors = [], out = {};
  const ctx = await page.context().browser().newContext({ viewport: { width: 412, height: 860 } });
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const won = (bot, i) => ({ id: Date.now() - i * 1e6, bot, side: 'w', base: START, drill: null, moves: ['e2e4'], evals: [{ v: 0 }, { v: 0 }], win: 'w', why: 'мат', foe: 300, clock: '', acc: 80 });
  await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify({ moved: true, xp: 740, elo: 900, lessons: { board: 1 }, games: [won('knopka', 2), won('timur', 1)], set: { look: 3, bot: 'lada' } }));
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  const open = async () => { await p.goto(URL); await p.waitForFunction(() => started); await p.evaluate(() => go('play')); await p.waitForTimeout(350); };
  const tap = async sel => { await p.click('#view ' + sel); await p.waitForTimeout(350); }, set = k => p.evaluate(k => S.set[k], k), here = () => p.evaluate(() => window.eval('here'));
  await open();
  // Какая краска видна у каждой из двух фигур: белая, чёрная или пополам
  const paint = () => p.evaluate(() => [...document.querySelectorAll('.vs .fig')].map(f => [...f.querySelectorAll('.pc')].map(e => { const v = getComputedStyle(e).clipPath.match(/-?\d+(?=%)/g).map(Number); return v.includes(109) ? 0 : v.includes(50) ? 0.5 : 1; }).join('/')).join(' '));
  out.sides = [[await set('side'), await paint()]];
  for (let i = 0; i < 3; i++) { await tap('[data-do=side]'); await p.waitForTimeout(100); out.sides.push([await set('side'), await paint()]); }
  // Девять пар часов: минуты и добавка отдельно
  out.clock = [];
  for (const m of [0, 3, 5, 10, 15]) {
    await tap(`[data-do="minutes:${m}"]`); out.clock.push(await set('clock'));
    if (m) { await tap('.plus'); out.clock.push(await set('clock')); await tap('.plus'); }
  }
  out.lit = await p.evaluate(() => document.querySelectorAll('.mins [aria-checked=true]').length);
  // Тропа: пройденная часть, смена соперника, «Назад» ничего не меняет, «Выбрать» меняет
  await tap('.vsbtn[data-do=rivals]');
  out.trail = await p.evaluate(() => [here, document.querySelectorAll('.trek button').length, document.querySelectorAll('.trek button > i').length, document.querySelector('.trek .done').getAttribute('d').split('M').length - 1]);
  await p.evaluate(() => document.querySelector('[data-do="look1:titan"]').scrollIntoView({ block: 'center' }));
  await tap('[data-do="look1:titan"]'); out.look = await p.evaluate(() => document.querySelector('.pick h2').innerText);
  await tap('[data-do=back]'); out.back = [await here(), await set('bot')];
  await tap('.man[data-do=rivals]'); await tap('[data-do="look1:savva"]'); await tap('[data-do=take]'); out.take = [await here(), await set('bot'), await p.evaluate(() => document.querySelector('.camp + .camp b').innerText)];
  await tap('.man[data-do=ranks]'); out.ranks = await here(); await p.evaluate(() => onBack());
  // Выбор переживает перезапуск и доходит до партии
  await tap('[data-do=side]'); await tap('[data-do="minutes:5"]'); await tap('.plus'); await open();
  await tap('[data-do=start]'); out.game = await p.evaluate(() => [G.bot, G.side, G.clock.i]);
  await p.evaluate(() => { S.current = null; go('play'); }); await tap('[data-do="mode:duo"]');
  out.duo = await p.evaluate(() => [document.querySelector('.vs').innerText.trim().split(/\s+/).join(), !document.querySelector('.vsbtn, .ends-row')]);
  await ctx.close();
  // Подписи на «Тропе» не задевают друг друга и край, кого бы ни выбрали; надписи на кнопках половин читаются во всех темах
  out.trek = []; out.pale = [];
  await Promise.all([[360, 800, 'ru'], [360, 800, 'en'], [320, 568, 'ru'], [320, 568, 'en']].map(async ([width, height, lang]) => {
    const c = await page.context().browser().newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), q = await c.newPage();
    q.on('pageerror', e => errors.push(e.message));
    await c.addInitScript(l => localStorage.setItem('chess.v1', JSON.stringify({ moved: true, set: { look: 3, lang: l } })), lang);
    await q.goto(URL); await q.addStyleTag({ content: 'html { -webkit-text-size-adjust: 130% !important; }' }); await q.waitForFunction(() => started);
    // Надпись на кнопке половины не вылезает за её края
    out.trek.push(...await q.evaluate(async () => {
      const bad = [], box = e => e.getBoundingClientRect(), wide = e => e.scrollWidth > e.clientWidth || [...e.children].some(x => box(x).left < box(e).left || box(x).right > box(e).right);
      for (const s of ['w', 'b', 'r']) {
        S.set.side = s; go('play');
        // Размер надписи подбирается после первого кадра, на занятой машине он приходит не сразу
        let out = [];
        for (let i = 0; i < 25; i++) { await new Promise(r => setTimeout(r, 80)); out = [...document.querySelectorAll('#view .vsbtn')].filter(wide); if (!out.length) break; }
        bad.push(...out.map(e => `${innerWidth} ${s} ${e.innerText}`));
      }
      S.set.side = 'w';
      // Имена соперников целиком: на своей половине и в партии рядом с часами
      const past = (e, home) => box(e).left < box(home).left - 1 || box(e).right > box(home).right + 1;
      for (const r of rivals()) {
        S.set.bot = r.id; go('play');
        let out = true;
        for (let i = 0; i < 25 && out; i++) { await new Promise(r => setTimeout(r, 80)); const b = document.querySelector('#view .camp + .camp b > span'); out = past(b, b.closest('.camp')); }
        if (out) bad.push(`${innerWidth} половина: ${r.name}`);
        S.current = null; begin({ bot: r.id, side: 'w', base: C.START || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', clock: { w: 600000, b: 600000, inc: 0 } });
        out = true;
        for (let i = 0; i < 25 && out; i++) { await new Promise(r => setTimeout(r, 80)); const b = document.querySelector('#seat1 .who b'); out = past(b, b.closest('.who')); }
        if (out) bad.push(`${innerWidth} партия: ${r.name}`);
      }
      S.current = null; S.set.bot = 'lada'; go('play'); await new Promise(r => setTimeout(r, 400));
      const e = document.querySelector('.ends-row'); if (e.scrollWidth > e.clientWidth || box(e).right > innerWidth) bad.push(`${innerWidth} эндшпили`);
      return bad;
    }));
    out.trek.push(...await q.evaluate(() => { go('rivals'); const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, bad = []; for (const b of rivals()) { DO.look1(b.id); const v = view.getBoundingClientRect(), t = [...document.querySelectorAll('.trek button > span:last-child')], r = t.map(e => e.getBoundingClientRect()); r.forEach((x, i) => { if (x.left < v.left || x.right > v.right || t.some((e, j) => j !== i && (hit(x, r[j]) || hit(x, e.parentNode.getBoundingClientRect())))) bad.push(`${innerWidth} ${b.id}: ${t[i].innerText}`); }); } return bad; }));
    if (width === 360 && lang === 'ru') out.pale = await q.evaluate(async () => {
      const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), light = (...cs) => { cv.clearRect(0, 0, 1, 1); for (const c of cs) { cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); } const a = [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; }, bad = [];
      S.set.anim = false;
      for (const t in Themes.LIST) { S.set.theme = +t; applySettings(); for (const s of ['w', 'b']) { S.set.side = s; go('play'); await new Promise(r => setTimeout(r, 400)); for (const e of document.querySelectorAll('#view .vsbtn')) { const x = light(getComputedStyle(e.closest('.camp'), '::before').backgroundColor, getComputedStyle(e).backgroundColor), y = light(getComputedStyle(e).color), n = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); if (n < 4.5) bad.push(`${t} ${s} ${n.toFixed(2)}`); } } }
      return bad;
    });
    await c.close();
  }));
  const J = JSON.stringify, ok = !errors.length && !out.trek.length && !out.pale.length && J(out.sides) === J([['w', '1/0 0/1'], ['b', '0/1 1/0'], ['r', '0.5/0.5 0.5/0.5'], ['w', '1/0 0/1']]) && out.clock.join() === '0,1,2,3,4,5,6,7,8' && out.lit === 1
    && out.trail.join() === 'rivals,10,2,2' && /3000/.test(out.look) && out.back.join() === 'play,lada' && out.take.join() === 'play,savva,Тихон' && out.ranks === 'ranks' && out.game.join() === 'savva,b,4' && out.duo.join() === 'Белые,Чёрные,true';
  return { errors, ok, out };
}
