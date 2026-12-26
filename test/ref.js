// Снимки в положениях с образцов: выбранный ферзь, блестящий ход, анализ (Playwright)
async page => {
  const run = async (w, h, theme) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    const shot = n => p.screenshot({ path: `build/shots/ref-${w}-${theme}-${n}.png` }), info = {};
    await p.evaluate(t => { S.set.theme = t; applySettings(); go('puzzles'); }, theme);
    await p.waitForTimeout(400); await shot('home');
    // Ферзь f3 против коня f6, как на образце
    await p.evaluate(async () => { begin({ bot: 'lada', side: 'w', base: C.START }); await myTurn(G); for (const u of ['e2e4', 'e7e5', 'd1f3', 'g8f6']) push(G, u); G.clock = newClock(8); drawGame(G); drawClock(G); G.board.sel = 45; G.board.draw(); });
    await p.waitForTimeout(500); await shot('queen');
    info.tools = await p.evaluate(() => [...document.querySelectorAll('.tools button')].map(b => [b.title, b.disabled, b.getBoundingClientRect().bottom <= innerHeight]));
    // Возврат и повтор хода
    info.redo = await p.evaluate(async () => { const r = [G.moves.length]; const ck = G.clock; G.clock = null; DO.undo(); r.push(G.moves.length, G.back.length); await wait(100); DO.redo(); r.push(G.moves.length, G.back.length, G.moves.join(' ')); G.clock = ck; return r; });
    for (const c of ['brilliant', 'great', 'blunder']) { await p.evaluate(c => { G.board.sel = null; Marks.play(G.board, G.ply.at(-1), c, { stay: true }); }, c); await p.waitForTimeout(1200); await shot(c); }
    // Настоящая партия с блестящим ходом: Опера, Морфи
    await p.evaluate(() => { S.current = null; DO.import(); });
    await p.fill('#pgn', '[White "Морфи"]\n[Black "Герцог"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0');
    await p.click('text=Разобрать');
    await p.waitForFunction(() => here === 'report', null, { timeout: 120000 });
    info.cls = await p.evaluate(() => R.rep.plies.map(x => x.cls).join(' '));
    await p.evaluate(() => { const k = R.rep.plies.findIndex(x => x.cls === 'brilliant'); jump(k < 0 ? 31 : k + 1); });
    await p.waitForTimeout(1300); await shot('report');
    await p.evaluate(() => DO.rtab('sum')); await p.waitForTimeout(300); await shot('sum');
    await p.evaluate(() => { DO.rtab('game'); jump(0); DO.auto(); }); await p.waitForTimeout(3200);
    info.auto = await p.evaluate(() => [R.at, !!R.auto, (DO.auto(), !!R.auto)]);
    await ctx.close();
    return { w, theme, errors, info };
  };
  return Promise.all([run(412, 860, 0), run(412, 860, 6), run(320, 640, 0)]);
}
