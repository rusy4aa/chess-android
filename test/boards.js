// Все темы со всеми фигурами на одном снимке: видно, где фигуры сливаются с клетками (Playwright)
async page => {
  const ctx = await page.context().browser().newContext({ viewport: { width: 1500, height: 1010 }, deviceScaleFactor: 1 }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:8321/app/assets/index.html');
  await p.waitForFunction(() => PUZ.list.length);
  await p.evaluate(() => {
    document.body.style.cssText = 'display:grid;grid-template-columns:repeat(8,1fr);gap:8px;padding:8px;overflow:auto;height:auto';
    document.body.innerHTML = '';
    const cls = ['brilliant', 'great', 'best', 'good', 'dubious', 'mistake', 'blunder', 'book'];
    for (const s of [0, 1, 2, 3, 4]) for (let b = 0; b < Themes.LIST.length; b++) {
      const wrap = document.createElement('div'), host = document.createElement('div');
      wrap.style.cssText = Themes.css(b) + ';background:var(--bg)'; wrap.append(host); document.body.append(wrap);
      Pieces.use(s);
      const bd = new Board(host, () => {});
      bd.sel = null;
      bd.set({ pos: C.parse('rnbqkbnr/pppp1ppp/8/4p3/2B1P2q/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 3'), last: { from: 3, to: 39 }, side: 'w', badges: cls.map((c, i) => ({ sq: 48 + i, cls: c })), arrows: b % 2 ? ['c4f7'] : [] });
      bd.sel = 45; bd.draw();
    }
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'build/shots/_boards.png' });
  await ctx.close();
  return errors;
}
