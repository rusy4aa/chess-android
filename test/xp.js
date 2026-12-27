// Опыт не начисляется дважды, сдача не теряется, отмена хода сходится с записью (Playwright)
async page => {
  const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 800 } }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:8321/app/assets/index.html'); await p.waitForFunction(() => started);
  const out = await p.evaluate(async () => {
    const o = {}, until = async (f, n = 100) => { while (!f() && n--) await wait(100); return !!f(); }, uci = u => C.find(P.pos, u);
    S.set.live = false; S.set.sound = false;
    // Задача дня: первый раз с наградой, повторы без неё
    const daily = async () => { DO.daily(); await until(() => P?.ready); while (P && !P.done) { if (!P.lock) solveMove(uci(P.line[P.k])); await wait(50); } };
    await daily(); const a = [S.xp, S.puzzle.solved, S.today.c.puzzles, S.today.c.row];
    await daily(); const b = [S.xp, S.puzzle.solved, S.today.c.puzzles, S.today.c.row]; o.daily = { a, b, ok: a[0] >= 35 && a.join() === b.join() };
    // Двойное нажатие на последний ход и на «Следующая»
    go('puzzle', { mode: 'rated' }, 'puzzles'); await until(() => P?.ready);
    while (!P.done) { if (!P.lock) { const m = uci(P.line[P.k]); solveMove(m); solveMove(m); } await wait(50); }
    o.twice = { xp: S.xp - b[0], solved: S.puzzle.solved - b[1], ok: S.puzzle.solved - b[1] === 1 };
    DO.pnext(); DO.pnext(); await until(() => P?.ready); o.next = P.ready && !P.done;
    // Урок: повторное прохождение без опыта
    S.lessons = {}; const L0 = LESSONS[0], end = () => { go('lesson', L0, 'lessons'); L.i = L0.steps.length - 1; DO.lstep('1'); };
    try { end(); const x = S.xp; end(); o.lesson = S.xp === x; } catch (e) { o.lesson = String(e); }
    // Новый уровень за счёт задания виден
    const key = Q.day(), q = Q.quests(key).find(q => q.c !== 'daily'); S.today = null; S.xp = 299; toasts.length = 0; toasts.push(['', '', '', '']);
    count(q.c, q.n, true); o.level = toasts.some(t => t[1] === 'level'); toasts.length = 1;
    // Неделя: бонус один раз
    S.weekBonus = ''; S.today = null; const mon = Array.from({ length: 7 }, (_, i) => Q.shift(key, i - (new Date().getDay() + 6) % 7)); for (const d of mon) S.days[d] = 5;
    const w = S.xp; xp(5); xp(5); o.week = S.xp - w === 160; toasts.length = 1;
    // Сдались и сразу вышли, пока движок считает: партия остаётся сданной
    begin({ bot: 'timur', side: 'w', base: C.START }); await until(() => G.evals[0]);
    play(G, 'e2e4'); stopGame(G, { win: 'b', why: 'Вы сдались' }); go('play'); await wait(300);
    const c = S.current; o.resign = { kept: !!c };
    if (c) { DO.resume(); await until(() => G?.over); o.resign.end = G?.end?.why || null; } o.resign.ok = o.resign.end === 'Вы сдались' || (!c && S.games[0]?.why === 'Вы сдались');
    closeSheet(); go('play');
    // Вдвоём: случайные ходы, отмена и повтор. Состояние сверяется с партией, сыгранной заново
    let bad = 0, undo = 0, redo = 0, same = 0, rnd = 12345; const r = n => (rnd = (rnd * 1103515245 + 12345) % 2147483648) % n;
    S.set.undo = true; begin({ bot: 'duo', side: 'w', base: 'r3k2r/P1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/1PPBBPPP/R3K2R w KQkq - 0 1' });
    for (let i = 0; i < 260 && !G.over; i++) {
      const k = r(10);
      if (k < 3 && G.moves.length) { DO.undo(); undo++; } else if (k < 5 && G.back.length && !G.end) { DO.redo(); redo++; } else if (!G.end) { const l = C.moves(cur(G)); play(G, C.uci(l[r(l.length)])); } else DO.undo();
      let q = C.parse(G.base); const keys = [C.key(q)]; for (const u of G.moves) { q = C.play(q, C.find(q, u)); keys.push(C.key(q)); }
      if (C.fen(q) !== C.fen(cur(G)) || keys.join() !== G.keys.join() || G.ply.length !== G.moves.length || G.evals.length > G.pos.length || C.fen(G.board.s.pos) !== C.fen(q) || S.current && S.current.moves.join() !== G.moves.join()) bad++; else same++;
      await wait(4);
    }
    o.undo = { bad, same, undo, redo, ok: !bad && same > 100 };
    return o;
  });
  await ctx.close();
  return { errors, ok: !errors.length && out.daily.ok && out.twice.ok && out.next && out.lesson === true && out.level && out.week && out.resign.ok && out.undo.ok, out };
}
