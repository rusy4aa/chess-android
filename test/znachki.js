// Обычный ход идёт без значка, анимации и слов об оценке. «По теории» стоит один раз, на ходе, с которого у дебюта есть имя (Playwright)
async page => {
  const errors = [], START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  // Итальянская партия: 1. e4 e5 2. Кf3 Кc6 3. Сc4 Сc5 4. h3 a6. Последние ходы вне книги
  const moves = 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 h2h3 a7a6'.split(' '), evals = [30, 28, 30, 27, 30, 28, 32, 8, 20].map(v => ({ v, best: 'a2a4', second: v }));
  const run = async (lang, width, zoom) => {
    const ctx = await page.context().browser().newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }), p = await ctx.newPage(), out = { lang, width };
    p.on('pageerror', e => errors.push(e.message));
    // Партия сохранена прежней версией: оценок в записи нет, они считаются при открытии отчёта
    await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify({ moved: true, xp: 640, set: { lang, look: 3, theme: 11, sound: false }, games: [{ id: 1, bot: 'lada', side: 'w', base: START, drill: null, moves, evals, win: 'w', why: 'мат', foe: 900, clock: '', acc: 95 }] }));
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => started && PUZ.list.length && LESSONS.length);
    if (zoom) await p.addStyleTag({ content: `html { -webkit-text-size-adjust: ${zoom}% !important }` });
    const shot = n => p.screenshot({ path: `build/shots/znachki-${lang}-${width}-${n}.png` });
    out.report = await p.evaluate(async () => {
      go('report', S.games[0], 'reports'); const r = [];
      for (let k = 1; k <= R.n; k++) { jump(k); await wait(60); r.push([R.rep.plies[k - 1].cls, document.querySelectorAll('.badge').length, document.querySelectorAll('.board > canvas').length, document.querySelector('#coach .chip') ? 1 : 0, document.querySelector('#coach p').textContent]); }
      return r;
    });
    await shot('plain');
    await p.evaluate(() => jump(5)); await p.waitForTimeout(1500); await shot('book');
    await p.evaluate(() => { document.querySelector('.moves').scrollIntoView(); }); await p.waitForTimeout(200); await shot('moves');
    await p.evaluate(() => { DO.rtab('sum'); document.querySelector('table.cls').scrollIntoView(); }); await p.waitForTimeout(300); await shot('table');
    out.rows = await p.evaluate(() => [...document.querySelectorAll('table.cls tr')].slice(1).map(t => t.innerText.replace(/\s+/g, ' ').trim()).join(' | '));
    out.over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    // Живая партия: ход в книге, но без имени
    out.live = await p.evaluate(async () => {
      const list = ['e7e5', 'b8c6'], r = []; Engine.botMove = async () => list.shift() || new Promise(() => {});
      Engine.analyse = async (q, b, m) => ({ v: 30, best: C.uci(C.moves(q)[0]), second: 30 }); Quips.pick = () => '';
      go('play'); await wait(600); begin({ bot: 'lada', side: 'w', base: C.START }); await myTurn(G);
      for (const u of ['e2e4', 'g1f3', 'f1c4']) { const i = G.moves.length; G.board.onMove(C.find(cur(G), u)); while (!G.cls[i]) await wait(10); await wait(50); r.push([u, G.cls[i], G.board.host.querySelectorAll('.badge').length, G.board.host.querySelectorAll('canvas').length, document.querySelector('#coach').innerText.trim()]); if (u !== 'f1c4') await myTurn(G); }
      return r;
    });
    await p.waitForTimeout(3000); await shot('live');
    const cls = out.report.map(x => x[0]).join(' ');
    out.ok = cls === 'plain plain book plain book plain plain plain' && out.report.every(([c, badge, layer, chip, text]) => (c === 'plain' ? !badge && !layer && !chip : badge && layer && chip) && text.trim())
      && out.live.every(([, c, n, layer, text]) => (c === 'plain' ? !n && !layer : n && layer) && text) && out.live.map(x => x[1]).join(' ') === 'plain book book' && !out.over;
    await ctx.close();
    return out;
  };
  const runs = await Promise.all([run('ru', 360), run('ru', 320, 130), run('en', 360)]);
  return { ok: !errors.length && runs.every(r => r.ok), errors, runs };
}
