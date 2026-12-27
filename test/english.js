// Обход экранов на английском (Playwright): ни одной русской буквы, ни одной строки без перевода
async page => {
  const ctx = await page.context().browser().newContext({ viewport: { width: 320, height: 568 } }), p = await ctx.newPage(), errors = [], bad = {};
  p.on('pageerror', e => errors.push(e.message));
  const g = (k, win, why, bot = 'lada') => ({ id: Date.now() - k * 864e5, bot, side: 'w', base: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', drill: null, moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], evals: [30, -40, -60, -29999, -30000].map((v, i) => ({ v, best: ['e2e4', 'e7e5', 'e2e4', 'd8h4', null][i] })), win, why, acc: 40 + k, clock: k % 2 ? '5 мин' : '' });
  await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify({ xp: 2640, elo: 912, moved: true, hist: [800, 850, 912], games: [g(1, 'b', 'мат'), g(2, '', 'ничья по согласию'), g(3, 'w', 'чёрные сдались', 'duo'), g(4, 'w', 'время вышло')], puzzle: { rating: 1010, solved: 12, failed: 2, row: 0, seen: [1], hist: [800, 900, 1010], wrong: [5, 9] }, rep: { 5: [0, '2020-01-01'] }, rush: 4, set: { lang: 'en', look: 3, bot: 'lada' } }));
  await p.goto('http://localhost:8321/app/assets/index.html');
  await p.waitForFunction(() => started);
  const steps = {
    'Играть': () => go('play'), 'Вдвоём': () => { S.set.duo = true; go('play'); }, 'Задачи': () => { S.set.duo = false; go('puzzles'); }, 'Уроки': () => go('lessons'),
    'Статистика': () => go('reports'), 'История': () => DO.ptab('hist'), 'Доска': () => { setTab = 'board'; go('settings'); }, 'Темы': () => DO.stab('themes'), 'Ещё': () => DO.stab('more'), 'Лицензии': () => DO.licenses(),
    'Эндшпили': () => go('drills'), 'Слабые места': () => go('weak'), 'Достижения': () => go('medals'), 'Ранги': () => go('ranks'), 'Чужая партия': () => go('import'), 'Дебюты': () => go('openings'), 'Линия': () => DO.line('italian', 0),
    'Отчёт': () => go('report', S.games[0]), 'Урок': () => DO.lesson(LESSONS[3].id), 'Задача': () => DO.solve('rated'), 'Своя ошибка': () => { S.own = [{ id: Date.now(), bot: 'lada', side: 'w', fen: C.START, best: 'e2e4', was: 'f2f3', v: 30 }]; DO.solve('own'); }, 'Тема': () => DO.solve('theme', 'fork'), 'На время': () => DO.solve('rush'),
    'Партия': () => begin({ bot: 'lada', side: 'w', base: C.START }), 'Меню': () => DO.menu(), 'Сдаться': () => DO.resign(), 'Итог': () => document.querySelector('[data-pick="1"]').click(), 'Сброс': () => { closeSheet(); go('settings'); DO.wipe(); },
  };
  for (const [name, step] of Object.entries(steps)) {
    await p.evaluate(step);
    await p.waitForTimeout(name === 'Итог' ? 900 : 300);
    const left = await p.evaluate(() => {
      const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), ru = s => /[а-яё]/i.test(s || '');
      for (let n; (n = w.nextNode());) if (ru(n.data) && !n.parentElement.closest('.tongue, script, style, .melt')) out.push(n.data.trim());
      for (const e of document.querySelectorAll('[aria-label], [title], [placeholder]')) if (!e.closest('.tongue, .melt')) for (const a of ['aria-label', 'title', 'placeholder']) if (ru(e.getAttribute(a))) out.push(e.getAttribute(a));
      return out;
    });
    if (left.length) bad[name] = left;
  }
  const missing = await p.evaluate(() => [...I18N.missing]);
  await ctx.close();
  return { errors, ok: !errors.length && !missing.length && !Object.keys(bad).length, bad, missing };
}
