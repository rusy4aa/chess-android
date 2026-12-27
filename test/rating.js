// Рейтинг задач и тем, счётчик своих ошибок, серия «3 подряд», запись хода (Playwright)
async page => {
  const errors = [], browser = page.context().browser(), key = 'chess.v1';
  const open = async (width, zoom, seed = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await ctx.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [key, JSON.stringify({ moved: true, puzzle: { rating: 1010, solved: 30, failed: 5, seen: [], hist: [800, 900, 1010], wrong: [] }, ...seed })]);
    p.ready = async () => {
      await p.waitForFunction(() => started && PUZ.list.length);
      if (zoom) await p.addStyleTag({ content: `html { -webkit-text-size-adjust: ${zoom}% !important }` });
      await p.evaluate(() => {
        S.set.live = false; S.set.sound = false;
        window.free = async () => { while (!P?.ready || P.lock) await wait(30); };
        window.text = () => (document.querySelector('#coach')?.textContent || '');
        window.miss = async () => { await free(); const bad = C.moves(P.pos).find(m => C.uci(m) !== P.line[P.k] && !P.own && C.result(C.play(P.pos, m))?.why !== 'мат'); await solveMove(bad); await free(); };
        window.solve = async () => { while (!P.done) { await free(); if (!P.done) await solveMove(C.find(P.pos, P.line[P.k])); await wait(30); } };
        window.over = () => document.documentElement.scrollWidth > innerWidth || document.querySelector('#acts').getBoundingClientRect().bottom > innerHeight || [...document.querySelectorAll('.bar h1, #stat, #acts .btn')].some(b => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > innerWidth);
      });
    };
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.ready();
    return p;
  };
  const rules = async (width, zoom, mode) => {
    const p = await open(width, zoom), out = {}, shot = n => p.screenshot({ path: `build/shots/rating-${mode[0]}-${width}-${n}.png` });
    const start = () => p.evaluate(async m => { DO.solve(...m); await free(); return { was: S.puzzle.rating, fee: P.fee, gain: P.gain }; }, mode);
    const now = () => p.evaluate(() => ({ r: S.puzzle.rating, debt: S.puzzle.debt, text: text(), stat: document.querySelector('#stat')?.textContent, over: !!P && over() }));
    const step = async (name, f, want) => {
      const a = await start(), mid = await p.evaluate(f), b = await now(), change = b.r - a.was;
      out[name] = { ok: change === want(a) && !b.debt && !b.over && !mid?.over && (mid?.same ?? true), change, fee: a.fee, stat: b.stat, text: b.text, mid };
      await shot(name);
    };
    await step('сразу', async () => { await solve(); }, a => a.gain);
    await step('одна ошибка', async () => { const was = S.puzzle.rating; await miss(); const r = { text: text(), same: S.puzzle.rating === was, over: over() }; await solve(); return r; }, () => 0);
    await step('две ошибки', async () => { const was = S.puzzle.rating; await miss(); await miss(); const r = { text: text(), same: S.puzzle.rating === was, over: over(), btns: document.querySelector('#acts').textContent }; await solve(); return r; }, a => -a.fee);
    await step('подсказка', async () => { const was = S.puzzle.rating; DO.phint(); const r = { text: text(), same: S.puzzle.rating === was - P.fee, over: over() }; await solve(); return r; }, a => -a.fee);
    await step('ошибка и подсказка', async () => { await miss(); DO.phint(); DO.phint(); await solve(); }, a => -a.fee);
    await step('ошибка и решение', async () => { await miss(); await DO.pshow(); }, a => -a.fee);
    await step('решение', async () => { await DO.pshow(); }, a => -a.fee);
    // Выход без хода ничего не стоит, после ошибки стоит как подсказка, и закрытие приложения не спасает
    let a = await start(); await p.evaluate(() => go('puzzles')); out.exit = (await now()).r === a.was;
    a = await start(); await p.evaluate(async () => { await miss(); go('puzzles'); }); out.left = (await now()).r === a.was - a.fee && await p.evaluate(() => document.querySelector('#toast').textContent);
    a = await start(); await p.evaluate(async () => { await miss(); }); await p.reload(); await p.ready(); await p.evaluate(() => go('puzzles')); out.killed = (await now()).r === a.was - a.fee;
    // Знакомая задача рейтинг не меняет
    out.known = await p.evaluate(async m => { S.puzzle.seen = PUZ.list.map((_, i) => i); const was = S.puzzle.rating; DO.solve(...m); await free(); const t = text(), n = document.querySelector('#acts').textContent; await solve(); return { t, n, ok: S.puzzle.rating === was && /не изменится/.test(t) && !/−/.test(n) }; }, mode);
    out.ok = Object.values(out).every(v => v && v.ok !== false);
    return out;
  };
  const fen = 'rnbqk1nr/1p1pbppp/4p3/p1P5/4P3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 5';
  const own = async (width, zoom) => {
    const mk = (was, i) => ({ id: Date.now() - i, bot: 'lada', side: 'w', fen, was, best: 'b1c3', v: 60 });
    const p = await open(width, zoom, { own: ['g2g3', 'b2b3', 'f3e5', 'a2a3', 'h2h3'].map(mk) }), out = await p.evaluate(async () => {
      const o = {}, left = () => document.querySelector('#stat').textContent;
      DO.solve('own'); o.ask = text(); o.first = left();
      await solveMove(C.find(P.pos, 'g2g3')); await free(); await solve(); o.second = { left: left(), text: text(), xp: S.xp, row: S.today.c.row };
      DO.pnext(); o.next = left(); await solve(); o.third = { left: left(), text: text(), row: S.today.c.row };
      DO.pnext(); o.knight = text(); DO.phint(); await solve(); o.hint = { left: left(), text: text(), row: S.today.c.row };
      DO.pnext(); await DO.pshow(); await wait(50); o.shown = { left: left(), text: text() }; o.over = over();
      o.special = [['r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1'], ['8/P6k/8/8/8/8/8/K7 w - - 0 1', 'a7a8n']].map(([f, u]) => told(C.find(C.parse(f), u)));
      return o;
    });
    await p.screenshot({ path: `build/shots/rating-own-${width}.png` });
    await p.evaluate(() => { DO.solve('own'); }); await p.screenshot({ path: `build/shots/rating-ask-${width}.png` });
    out.ok = /сыграли: пешка g2\u00a0→\u00a0g3/.test(out.ask) && /5/.test(out.first) && /4/.test(out.second.left) && out.second.row === 0 && /3/.test(out.third.left) && out.third.row === 1 && /3/.test(out.hint.left) && /Вернёмся/.test(out.hint.text) && out.hint.row === 0 && /3/.test(out.shown.left) && !out.over;
    return out;
  };
  // Задание «3 подряд»: идёт из любого режима, ошибка начинает серию заново, повтор задачи дня не считается
  const row = async () => {
    const mk = i => ({ id: Date.now() - i, bot: 'lada', side: 'w', fen, was: 'g2g3', best: 'b1c3', v: 60 });
    const p = await open(390, 0, { own: [1, 2].map(mk) });
    return p.evaluate(async () => {
      let d = Q.day(); while (!Q.quests(d).some(q => q.id === 'row3')) d = Q.shift(d, 1);
      const [y, m, k] = d.split('-').map(Number), Real = Date, off = new Date(y, m - 1, k, 12) - Date.now();
      window.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(Real.now() + off); } static now() { return Real.now() + off; } };
      const o = {}, shown = () => { go('puzzles'); const b = view.querySelector('[data-do="quest:row"]'); return b.className === 'ok' ? 'готово' : b.querySelector('small').textContent; };
      DO.solve('rated'); await solve(); DO.solve('theme', 'fork'); await solve(); o.two = shown();
      DO.solve('rated'); await miss(); await solve(); o.reset = shown();
      DO.daily(); await solve(); o.daily = shown(); DO.daily(); await solve(); o.replay = [text(), shown()];
      DO.solve('own'); await solve(); o.own = shown(); const x = S.xp; DO.solve('own'); await solve(); o.done = shown(); o.xp = S.xp - x;
      DO.solve('rated'); await miss(); o.after = shown();
      o.ok = /^2/.test(o.two) && /^0/.test(o.reset) && /^1/.test(o.daily) && /^1/.test(o.replay[1]) && /^2/.test(o.own) && o.done === 'готово' && o.after === 'готово' && o.xp >= 50;
      return o;
    });
  };
  const [rated, theme, ask, small, streak] = await Promise.all([rules(360, 0, ['rated']), rules(320, 130, ['theme', 'mateIn2']), own(360), own(320, 130), row()]);
  return { ok: !errors.length && rated.ok && theme.ok && ask.ok && small.ok && streak.ok, errors, rated, theme, ask, small, streak };
}
