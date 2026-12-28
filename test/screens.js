// Снимки всех экранов в двух темах и поиск обрезанных подписей (Playwright)
async page => {
  const shots = 'build/shots/', START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const game = (id, win, side = 'w') => ({ id, bot: 'lada', side, base: START, drill: null, moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], evals: [30, -40, -60, -29999, -30000].map((v, i) => ({ v, best: ['e2e4', 'e7e5', 'e2e4', 'd8h4', null][i] })), win, why: win ? 'мат' : 'пат', foe: 900, clock: '', acc: 50 });
  const run = async (w, h, theme, zoom = 100) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }), p = await ctx.newPage(), errors = [], bad = {};
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text()));
    const seed = { xp: 640, elo: 912, moved: true, hist: [800, 850, 830, 870, 912], lessons: { fork: true }, games: [game(Date.now() - 1e7, 'b'), game(Date.now() - 2e7, 'b', 'b'), game(Date.now() - 3e7, '')], puzzle: { rating: 1010, solved: 12, failed: 2, row: 0, seen: [1, 2, 3], hist: [800, 900, 870, 1010], wrong: [5, 9] }, set: { look: 3, theme, clock: 8, coords: true } };
    await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify(seed));
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addStyleTag({ content: `html { -webkit-text-size-adjust: ${zoom}% !important; }` });
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    const check = async (name, js, ms = 350) => {
      await p.evaluate(js); await p.waitForTimeout(ms);
      await p.waitForFunction(() => !view.querySelector(".fx"), null, { timeout: 8000 }).catch(() => {}); // холст анимации оценки шире доски, на экране лишнее обрезано
      const l = await p.evaluate(() => [...document.querySelectorAll('button, .vs b, .vs em, .vs .line, .pick p, h1, h2, h3, .ck, .stat, .chip, .meter span, .cls td, .who b')].filter(e => e.offsetParent && !e.closest('.strip, .times, .trek') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent.trim().slice(0, 30)).concat(view.scrollWidth > view.clientWidth + 1 ? ['ЭКРАН ШИРЕ'] : [], [...document.querySelectorAll('button, select, label')].filter(e => e.offsetParent && !e.closest('.melt')).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.5 || r.height < 43.5).map(([e, r]) => `МАЛО ${Math.round(r.width)}×${Math.round(r.height)} ${e.className} ${e.textContent.trim().slice(0, 20)}`)));
      if (l.length) bad[name] = l;
      await p.screenshot({ path: `${shots}${w}-${zoom}-${theme}-${name}.png` });
    };
    await check('play', () => go('play'), 2800);
    await check('play2', () => { view.scrollTop = 1e6; });
    await check('drills', () => go('drills'));
    await check('duo-mode', () => DO.mode('duo'));
    await check('rivals', () => { DO.mode('bot'); go('rivals'); });
    await check('puzzles', () => go('puzzles'));
    await check('puzzles2', () => { view.scrollTop = 1e6; });
    await check('lessons', () => go('lessons'));
    await check('stat', () => go('reports'));
    await check('hist', () => DO.ptab('hist'));
    await check('medals', () => go('medals'));
    await check('weak', () => go('weak'));
    await check('openings', () => go('openings'));
    await check('import', () => go('import'));
    await check('settings', () => { setTab = 'board'; go('settings'); });
    await check('settings2', () => { view.scrollTop = 1e6; });
    for (const k of ['themes', 'more']) await check('set-' + k, `DO.stab('${k}')`);
    await check('report', () => { go('report', S.games[0], 'reports'); jump(3); });
    await check('report-sum', () => DO.rtab('sum'));
    await check('lesson', () => DO.lesson('fork'));
    await check('puzzle', () => DO.solve('rated'), 1100);
    await check('rush', () => DO.solve('rush'), 1100);
    await check('game', async () => { S.current = null; begin({ bot: 'lada', side: 'w', base: C.START, clock: newClock(8) }); await myTurn(G); G.board.onMove(C.find(cur(G), 'g2g4')); await wait(300); await myTurn(G); G.board.sel = 62; G.board.draw(); });
    await check('hint', async () => { await DO.hint(); });
    await check('sheet', async () => { DO.resign(); });
    await ctx.close();
    return { w, zoom, theme, errors, bad };
  };
  return Promise.all([run(412, 860, 1), run(412, 860, 16), run(360, 640, 18), run(320, 640, 19), run(360, 760, 17, 130)]);
}
