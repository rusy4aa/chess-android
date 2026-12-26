// Сколько времени в живой партии видна оценка каждого хода (Playwright). Ходы: лучший, случайный, лучший, ...
async page => {
  const one = async (name, opt) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 412, height: 860 }, deviceScaleFactor: 1.5, ...opt }), p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    const out = await p.evaluate(async () => {
      begin({ bot: 'savva', side: 'w', base: C.START });
      const g = G, seen = {}, call = {}, STEP = 50; let n = 0;
      const t = setInterval(() => { for (const b of document.querySelectorAll('.board .badge')) { const at = b.dataset.ply ?? g.moves.length - 1; seen[at] = (seen[at] || 0) + STEP; } if (document.querySelector('.board > .over')) { const c = g.cls.at(-1); call[c] = (call[c] || 0) + STEP; } }, STEP);
      // Живой игрок думает около полутора секунд
      await Promise.race([(async () => { while (!g.over && g.moves.length < 24) { await myTurn(g); if (g.over) break; await wait(1500); const u = ++n % 2 ? g.evals[g.moves.length].best : C.uci(C.moves(cur(g))[n % 7] || C.moves(cur(g))[0]); g.board.onMove(C.find(cur(g), u)); await wait(30); } })(), wait(60000)]);
      clearInterval(t);
      return [g.cls.map((c, i) => `${i % 2 ? 'соперник' : 'я'} ${c}: ${seen[i] || 0} мс`).join(', '), call];
    });
    await ctx.close();
    return { name, errors, out };
  };
  return Promise.all([one('обычный', {}), one('без анимаций', { reducedMotion: 'reduce' })]);
}
