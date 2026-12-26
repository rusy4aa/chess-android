// Проверка версии 1.3 в браузере (Playwright): перенос прогресса из 1.2.1, сбой движка, варианты, повторение, PGN
async page => {
  const errors = [], shots = 'build/shots/', URL = 'http://localhost:8321/app/assets/index.html';
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', out = {};
  const game = (id, win, side = 'w') => ({ id, bot: 'lada', side, base: START, drill: null, moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], evals: [30, -40, -60, -29999, -30000].map((v, i) => ({ v, best: ['e2e4', 'e7e5', 'e2e4', 'd8h4', null][i] })), win, why: win ? 'мат' : 'пат', foe: 900, clock: '', acc: 50 });
  // Так прогресс лежал в версии 1.2.1: партии внутри общей записи, темы нет, доска по умолчанию
  const old = { xp: 640, elo: 912, moved: true, hist: [800, 850, 912], lessons: { fork: 1 }, games: [game(Date.now() - 1e7, 'b'), game(Date.now() - 2e7, 'b', 'b')], puzzle: { rating: 1010, solved: 12, failed: 2, row: 0, seen: [1, 2, 3], hist: [800, 900, 1010], wrong: [5, 9] }, set: { board: 0, dark: false, sound: false } };
  const open = async (seed, opt = {}) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 1.5, acceptDownloads: true, ...opt }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text()));
    if (seed) await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify(seed));
    p.shot = n => p.screenshot({ path: shots + n + '.png' });
    p.ready = () => p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    await p.goto(URL);
    return p;
  };

  let p = await open(old);
  await p.ready();
  out.moved = await p.evaluate(() => ({ xp: S.xp, elo: S.elo, games: S.games.length, look: S.set.look, theme: S.set.theme, inMain: 'games' in JSON.parse(localStorage.getItem('chess.v1')), apart: JSON.parse(localStorage.getItem('chess.v1.games')).length, wrong: S.puzzle.wrong }));
  await p.shot('puzzles');
  await p.reload(); await p.ready();
  out.again = await p.evaluate(() => [S.xp, S.games.length, document.documentElement.className]);

  // Нерешённая задача решается и уходит в повторение, потом возвращается
  out.repeat = await p.evaluate(async () => {
    const solve = async () => { while (!P.done) { while (P && (!P.ready || P.lock)) await wait(40); if (P.done) break; P.board.onMove(C.find(P.pos, P.line[P.k])); await wait(60); } await wait(80); };
    const text = () => document.querySelector('#coach').textContent;
    DO.solve('wrong'); await wait(50); const i = P.i; await solve();
    const a = [structuredClone(S.rep[i]), S.puzzle.wrong.length, text()];
    S.rep[i][1] = Q.day(); go('puzzles');
    const card = [...view.querySelectorAll('.list b')].map(b => b.textContent);
    DO.solve('repeat'); await wait(50); await solve();
    return { a, card, b: [S.rep[i], text()], left: due().length };
  });
  await p.evaluate(() => go('puzzles')); await p.shot('puzzles');

  // Отчёт: варианты движка и файл PGN
  await p.evaluate(() => { go('report', S.games[0], 'reports'); jump(2); });
  await p.evaluate(() => DO.vars());
  out.vars = await p.evaluate(() => [...document.querySelectorAll('#vars button')].map(b => b.textContent));
  await p.shot('report');
  await p.click('#vars button'); await p.waitForTimeout(1900);
  out.played = await p.evaluate(() => C.fen(R.board.s.pos) !== C.fen(R.pos));
  await p.evaluate(() => DO.step('next'));
  out.back = await p.evaluate(() => [R.at, C.fen(R.board.s.pos) === C.fen(R.pos)]);
  const [file] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => DO.pgn())]);
  out.pgn = [file.suggestedFilename(), await p.evaluate(() => Logic.parsePgn(pgnOf(S.games[1])).moves.length + ' ' + /White "(.*?)"/.exec(pgnOf(S.games[1]))[1])];
  await p.evaluate(() => { go('reports'); DO.ptab('hist'); DO.shelf('w'); }); out.shelf = await p.evaluate(() => view.querySelectorAll('[data-do^="report:"]').length);
  await p.evaluate(() => DO.shelf('')); await p.shot('reports');

  // Сбой движка посреди расчёта: партия продолжается сама
  out.crash = await p.evaluate(async () => {
    const real = window.Worker; let dead = 0;
    begin({ bot: 'lada', side: 'b', base: C.START });
    await wait(100);
    const say = real.prototype.postMessage;
    real.prototype.postMessage = function (s) { if (/^go/.test(s) && !dead) { dead++; setTimeout(() => this.onerror({ message: 'проверка сбоя' }), 20); return; } return say.call(this, s); };
    for (let k = 0; k < 200 && !G.moves.length; k++) await wait(50);
    real.prototype.postMessage = say;
    return { dead, moves: G.moves.length, say: G.say };
  });
  await p.waitForTimeout(700); await p.shot('game');

  // Память: 500 партий
  out.big = await p.evaluate(async () => {
    S.current = null; go('puzzles');
    const long = Logic.sanMoves('e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3 Na5 Bc2 c5 d4 Qc7 Nbd2 cxd4 cxd4 Nc6 Nb3 a5 Be3 a4 Nbd2 Bd7 Rc1 Qb8 Nf1 Rc8 Ng3 g6').moves, moves = [...long];
    for (let k = 0; moves.length < 90; k++) moves.push(...['h1g1', 'g8h8'].slice(0, 0), ...[['g1h1', 'g8h8'], ['h1g1', 'h8g8']][k % 2]);
    const evals = Array.from({ length: moves.length + 1 }, (_, i) => ({ v: 20 + i, best: 'e2e4', second: 10 }));
    S.games = Array.from({ length: 520 }, (_, i) => ({ id: 1e12 + i, bot: 'lada', side: 'w', base: C.START, drill: null, moves, evals, win: 'w', why: 'Соперник сдался', foe: 900, clock: '', acc: 80 }));
    const t = performance.now(); saveGames(); const t1 = performance.now(); save(); const t2 = performance.now();
    const text = Logic.pack(S), t3 = performance.now(), got = Logic.unpack(text, EMPTY, id => !!botBy(id)), t4 = performance.now(); S = got; await upgrade(); const t5 = performance.now();
    return { n: S.games.length, mb: +(localStorage.getItem('chess.v1.games').length / 1e6).toFixed(2), saveGames: Math.round(t1 - t), save: Math.round(t2 - t1), unpack: Math.round(t4 - t3), digests: Math.round(t5 - t4) };
  });

  // Без анимаций темы переключаются
  await p.evaluate(() => { S.set.anim = false; save(); }); await p.reload(); await p.waitForFunction(() => PUZ.list.length); await p.waitForTimeout(60);
  out.calm = await p.evaluate(() => [document.documentElement.classList.contains('calm')]);
  for (const t of [1]) { await p.evaluate(t => { DO.settings(); DO.look('theme', t); go('puzzles'); }, t); await p.shot('puzzles-theme' + t); }
  await p.evaluate(() => { S.set.theme = 0; applySettings(); DO.settings(); }); await p.shot('settings');
  return { out, errors };
}
