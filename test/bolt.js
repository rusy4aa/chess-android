// «Сильный», «Единственный» и след «Бриллианта» (Playwright): свои ходы и ходы соперника, часы, уход посреди анимации, все клетки у края, наборы, темы, узкий экран, без анимаций, оба языка
async page => {
  const SHOT = typeof process !== 'undefined' && process.env.SHOT || '';
  const CASES = { great: ['r3k2r/pp3ppp/8/1N6/8/8/PPP2PPP/R3K3 w Qkq - 0 1', 'b5c7', 'e8e7'], forced: ['3k4/p1p3p1/8/4K2r/1r6/6PP/8/6R1 w - - 0 1', 'e5e6', 'd8e8'], brilliant: ['rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5', 'f3e5', 'd6e5'] };
  const run = async (name, lang, opt, work) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...opt }), p = await ctx.newPage(), errors = [], out = {};
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(l => { const k = 'chess.v1'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ set: { lang: l, look: 3, bot: 'timur', faces: 4 } })); }, lang);
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    await p.evaluate(() => {
      window.fx = () => document.querySelectorAll('.board .fx').length;
      window.over = () => [...document.querySelectorAll('.board .fx')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 90) n++; return n; });
      window.real = Coach.classify;
      // mine: оценка нашего хода, his: оценка ответа
      window.game = async ([base, u, ans], mine, his = 'good', clock = null) => {
        closeSheet();
        S.current = null; Coach.classify = a => (C.uci(a.move) === u ? mine : his); let free; const gate = new Promise(r => { free = r; }); window.free = free;
        Engine.botMove = async () => { await gate; return ans; };
        begin({ bot: 'lada', side: 'w', base, clock }); const g = G; await myTurn(g); g.board.onMove(C.find(cur(g), u)); while (!g.cls[0]) await wait(5); window.t0 = performance.now();
      };
    });
    await work(p, out); await ctx.close(); return { name, errors, out };
  };
  const play = async (p, out, shot) => {
    for (const k in CASES) {
      await p.evaluate(a => game(...a), [CASES[k], k]); const r = out[k] = {};
      if (shot) for (const [n, ms] of [[1, 120], [2, 300], [3, 380]]) { await p.evaluate(ms => wait(Math.max(0, ms - (performance.now() - t0))), ms); await p.screenshot({ path: `${shot}-${k}-${n}.png` }); }
      Object.assign(r, await p.evaluate(async () => { await wait(Math.max(0, 400 - (performance.now() - t0))); const plays = fx(), left = Math.round(Marks.left(G.board)); await wait(left + 600); return { plays, left: left > 0, after: fx(), badge: document.querySelectorAll('.badge').length, wide: view.scrollWidth - view.clientWidth }; }));
      r.answered = await p.evaluate(async () => { free(); const n = G.moves.length; while (G.moves.length === n) await wait(10); return true; });
    }
  };
  const his = async (p, out) => {
    // Единственный ход соперника: только метка. Сильный: с анимацией. С часами вдвое быстрее
    out.his = {}; for (const k of ['forced', 'great']) out.his[k] = await p.evaluate(async ([c, k]) => { await game(c, 'good', k); await wait(1700); free(); while (G.moves.length < 2 || !G.cls[1]) await wait(5); await wait(200); const r = [fx(), document.querySelectorAll('.badge').length]; Marks.stop(G.board); return r; }, [CASES.great, k]);
    out.clock = await p.evaluate(async c => { const r = {}; for (const [n, k, clock] of [['сильный', 'great', null], ['сильный с часами', 'great', newClock(1)], ['единственный', 'forced', null], ['единственный с часами', 'forced', newClock(1)]]) { await game(c, k, 'good', clock); r[n] = Math.round(Marks.left(G.board) / 100) / 10; } return r; }, CASES.forced);
    out.leave = await p.evaluate(async c => { const bad = []; for (const k in c) for (const ms of [30, 250, 900]) { await game(c[k], k); await wait(ms); DO.undo(); await wait(400); if (fx() || document.querySelector('.board').style.transform) bad.push([k, ms, 'отмена', fx()]); await game(c[k], k); await wait(ms); go('play'); await wait(400); if (fx() || document.querySelector('.melt')) bad.push([k, ms, 'выход']); } return bad; }, CASES);
  };
  const more = async (p, out) => {
    // Часы: пока идёт анимация нашего хода, наше время стоит, а ответ приходит сразу после неё
    out.time = await p.evaluate(async c => { const r = {}; for (const k of ['forced', 'great']) { await game(c[k], k, 'good', newClock(1)); const g = G; g.clock.w = 60000; const w = g.clock.w; free(); while (g.moves.length < 2) await wait(5); r[k] = [Math.round((performance.now() - t0) / 100) / 10, w - g.clock.w]; await wait(100); } return r; }, CASES);
    // Меню и отмена меню посреди анимации, поворот доски
    out.menu = await p.evaluate(async c => { await game(c.forced, 'forced'); await wait(300); DO.menu(); await wait(200); const open = !sheet.hidden; closeSheet(); await wait(2200); const a = fx(); await game(c.great, 'great'); await wait(200); DO.turn(); await wait(100); return [open, a, fx()]; }, CASES);
    out.duo = await p.evaluate(async c => { S.current = null; begin({ bot: 'duo', side: 'w', base: c.forced[0] }); const g = G; await wait(200); g.board.onMove(C.find(cur(g), c.forced[1])); await wait(900); return [g.moves.length, fx(), g.flip]; }, CASES);
    // Превращение, рокировка и мат сразу с окном итога
    out.kinds = await p.evaluate(async () => {
      const r = {}; for (const [n, c, k] of [['превращение', ['7k/P5p1/7p/8/8/8/6PP/7K w - - 0 1', 'a7a8q', 'h8h7'], 'great'], ['рокировка', ['r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', 'e1g1', 'a7a6'], 'brilliant'], ['рокировка 2', ['r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', 'e1c1', 'a7a6'], 'great']]) { await game(c, k); await wait(300); const o = over(); await wait(Marks.left(G.board) + 500); r[n] = [o.every(x => x > 200), fx()]; }
      await game(['6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'a1a8', ''], 'great'); const left = Marks.left(G.board); const was = sheet.hidden; while (sheet.hidden) await wait(10); r['мат'] = [was, Math.round(left), Math.round(performance.now() - t0), fx(), !!sheet.querySelector('.duel')]; closeSheet(); return r;
    });
    // Отчёт: быстрое листание не копит слоёв, проигрывание доходит до конца
    out.report = await p.evaluate(async () => {
      const u = 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1 g8f6'.split(' '), mix = ['great', 'forced', 'brilliant']; let i = 0; Coach.classify = () => mix[i++ % 3];
      go('report', { id: 1, bot: 'lada', side: 'w', base: C.START, moves: u, evals: Array(9).fill({ v: 0, best: null }), win: 'w', why: 'сдача', acc: 90, foe: 900 }, 'reports'); await wait(400); DO.rtab('game');
      let most = 0; for (let k = 0; k < 30; k++) { DO.step(k % 5 === 4 ? 'prev' : k % 11 === 10 ? 'first' : 'next'); await wait(40); most = Math.max(most, fx()); } await wait(3500); const end = fx(); go('play'); await wait(400); return [most, end, fx()];
    });
  };
  // Все клетки, наборы и темы: рисует без ошибок и не пусто
  const grid = async (p, out, shot) => {
    out.empty = await p.evaluate(async () => {
      const bad = []; S.set.anim = true; begin({ bot: 'lada', side: 'w', base: C.START }); Marks.stop(G.board); const b = G.board, e = C.parse('8/8/8/8/8/8/8/8 w - - 0 1'); let n = 0;
      for (const cls of ['great', 'forced', 'brilliant']) for (let to = 0; to < 64; to++) { if (to % 9 && to % 7 && to > 7 && to < 56) continue; Pieces.use(n % 5); Themes.apply([1, 11, 16, 17, 18, 19, 20, 21, 22][n++ % 9]); const q = { ...e, b: e.b.slice() }; q.b[to] = 'N'; const m = { from: (to + 27) % 64, to, piece: 'N' }; b.set({ pos: q, last: m, badges: [], flip: n % 2 }); Marks.play(b, m, cls, { speed: 8 }); while (Marks.left(b) > 0 && !(over()[1] >= 200)) await wait(5); if (over().some(x => x < 200)) bad.push([cls, to, over()]); }
      Marks.stop(b); return [n, bad];
    });
    if (shot) for (let i = 0; i < 9; i++) for (const k of ['great', 'forced']) {
      await p.evaluate(async ([c, k, i]) => { S.set.theme = [1, 11, 16, 17, 18, 19, 20, 21, 22][i]; S.set.pieces = i % 5; applySettings(); await game(c, k); await wait(k === 'great' ? 240 : 380); }, [CASES[k], k, i]);
      await p.screenshot({ path: `${shot}-тема${i}-${k}.png`, clip: { x: 0, y: 60, width: 390, height: 420 } });
    }
  };
  return Promise.all([run('русский', 'ru', {}, (p, o) => play(p, o, SHOT)), run('английский', 'en', {}, (p, o) => play(p, o, SHOT && SHOT + '-en')), run('узкий', 'ru', { viewport: { width: 320, height: 480 } }, async (p, o) => { await p.addStyleTag({ content: 'html { -webkit-text-size-adjust: 130% !important; text-size-adjust: 130% !important }' }); await play(p, o, SHOT && SHOT + '-320'); }), run('без анимаций', 'ru', { reducedMotion: 'reduce' }, (p, o) => play(p, o)), run('соперник и часы', 'ru', {}, his), run('остальное', 'ru', {}, more), run('клетки и темы', 'ru', {}, (p, o) => grid(p, o, SHOT))]);
}
