// Честная оценка: тренер не подсказывает до хода, цена подсказки видна заранее, прошлая точность пересчитана (Playwright)
async page => {
  const errors = [], START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const open = async (width, zoom, seed) => {
    const ctx = await page.context().browser().newContext({ viewport: { width, height: 780 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    if (seed) await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify(seed));
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    if (zoom) await p.evaluate(z => { document.documentElement.style.webkitTextSizeAdjust = document.documentElement.style.textSizeAdjust = z + '%'; }, zoom);
    p.shot = n => p.screenshot({ path: `build/shots/fair-${n}.png` });
    return p;
  };
  // Соперник отдаёт ферзя: 1. e4 e5 2. Кf3 Фh4
  const coach = async () => {
    const p = await open(390), out = {};
    const text = () => p.evaluate(() => document.querySelector('#coach p').textContent);
    await p.evaluate(async () => { const list = ['e7e5', 'd8h4', 'a7a6']; Engine.botMove = async () => list.shift(); begin({ bot: 'lada', side: 'w', base: C.START }); await myTurn(G); });
    for (const u of ['e2e4', 'g1f3']) await p.evaluate(async u => { G.board.onMove(C.find(cur(G), u)); await wait(100); await myTurn(G); }, u);
    out.before = await text();
    out.info = await p.evaluate(() => ({ last: G.moves.at(-1), cls: G.cls.at(-1), help: !!G.help, arrows: G.arrows }));
    await p.shot('coach');
    // Взятие упущено: теперь тренер объясняет
    await p.evaluate(async () => { G.board.onMove(C.find(cur(G), 'a2a3')); while (!G.cls[4]) await wait(30); });
    out.after = await text();
    out.leak = /h4 забирает|К:h4|мат/.test(out.before) || !/К:h4/.test(out.after);
    return out;
  };
  // Обе стороны ошиблись подряд: 2. Кg5?? Ферзь не взял коня
  const both = async width => {
    const p = await open(width), out = { width };
    await p.evaluate(async () => { const list = ['e7e5', 'f7f6']; Engine.botMove = async () => list.shift(); begin({ bot: 'lada', side: 'w', base: C.START }); await myTurn(G); });
    for (const u of ['g1f3', 'f3g5']) await p.evaluate(async u => { G.board.onMove(C.find(cur(G), u)); await wait(100); await myTurn(G); }, u);
    out.cls = await p.evaluate(() => G.cls.slice(-2));
    out.text = await p.evaluate(() => document.querySelector('#coach').textContent);
    out.ok = /Сильнее было/.test(out.text) && /Соперник тоже/.test(out.text) && !/Ответ/.test(out.text);
    out.over = await p.evaluate(() => { const t = document.querySelector('.tools').getBoundingClientRect(); return t.bottom > innerHeight || document.documentElement.scrollWidth > innerWidth; });
    await p.shot('both-' + width);
    return out;
  };
  // Детский мат наоборот: книга дебютов его знает, но ошибка остаётся ошибкой
  const theory = async () => {
    const p = await open(390);
    return p.evaluate(() => { const r = review({ base: C.START, moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], evals: [30, -40, -60, -29999, -30000].map((v, i) => ({ v, best: ['e2e4', 'e7e5', 'e2e4', 'd8h4', null][i] })) }); return { cls: r.plies.map(x => x.cls), acc: r.w.acc }; });
  };
  const puzzle = async (width, zoom) => {
    const p = await open(width, zoom), out = { width };
    const btns = () => p.evaluate(() => [...document.querySelectorAll('#acts .btn')].map(b => b.innerText.replace(/\s+/g, ' ')));
    await p.evaluate(() => { S.puzzle.rating = 1010; DO.solve('rated'); });
    await p.waitForFunction(() => P?.ready);
    await p.shot('puzzle-' + width);
    out.btns = await btns();
    out.over = await p.evaluate(() => [...document.querySelectorAll('#acts .btn')].some(b => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 || b.getBoundingClientRect().right > innerWidth));
    await p.click('[data-do=phint]');
    out.after = [await p.evaluate(() => S.puzzle.rating), await p.evaluate(() => document.querySelector('#coach').textContent), ...await btns()];
    out.same = 1010 - out.after[0] === +/−(\d+)/.exec(out.btns[0])[1] && !/рейтинг/.test(out.after.slice(2).join());
    out.free = {};
    for (const mode of ['daily', 'theme:fork']) { await p.evaluate(m => DO.solve(...m.split(':')), mode); await p.waitForFunction(() => P?.ready); out.free[mode] = await btns(); }
    return out;
  };
  const past = async () => {
    const games = [1, 2].map(id => ({ id: Date.now() - id, bot: 'lada', side: 'w', base: START, drill: null, moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], evals: [30, -40, -60, -29999, -30000].map((v, i) => ({ v, best: ['e2e4', 'e7e5', 'e2e4', 'd8h4', null][i] })), win: 'b', why: 'мат', foe: 900, clock: '', acc: 40, d: { kinds: {}, phase: { open: { n: 2, sum: 80, bad: 1 } } } }));
    const p = await open(390, 0, { games, moved: true });
    return p.evaluate(() => ({ acc: S.games.map(g => g.acc), report: S.games.map(g => review(g).w.acc), w: S.games.every(g => g.d.phase.open.w > 0), strict: S.strict }));
  };
  const [talk, two, small, book, wide, narrow, old] = await Promise.all([coach(), both(390), both(320), theory(), puzzle(390), puzzle(320, 130), past()]);
  return { errors, talk, two, small, book, wide, narrow, old };
}
