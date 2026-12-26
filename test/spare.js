// Вторая копия прогресса (Playwright): запись испорчена, пропала, стёрта нарочно, браузер внутри приложения перезапущен
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', out = {}, errors = [];
  // Вместо файлов телефона отдельные ключи file:*
  const phone = () => {
    window.Phone = {
      startAt: () => { const a = localStorage.getItem('at') || ''; localStorage.removeItem('at'); return a; }, notifyOk: () => true, theme() {}, icon() {}, schedule() {}, widget() {}, keepOn() {}, save() {}, open() {},
      keep: (k, t) => localStorage.setItem('file:' + k, t), kept: k => localStorage.getItem('file:' + k), hasCopy: k => localStorage.getItem('file:' + k) !== null,
    };
  };
  const game = { id: 1, bot: 'lada', side: 'w', base: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', drill: null, moves: ['e2e4'], evals: [{ v: 1, best: 'e2e4' }, { v: 1, best: 'e7e5' }], win: '', why: 'ничья', acc: null };
  const run = async (name, break_, look = () => [S.xp, S.games.length, rescued, here]) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 412, height: 860 } }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(name + ': ' + e.message));
    await ctx.addInitScript(phone);
    const ready = () => p.waitForFunction(() => PUZ.list.length && LESSONS.length && view.children.length);
    await p.goto(URL); await ready();
    // Партии уже есть, второй копии ещё нет: так бывает сразу после обновления
    await p.evaluate(g => { flushSpare(); localStorage.clear(); localStorage.setItem('chess.v1', JSON.stringify({ xp: 640, moved: true })); localStorage.setItem('chess.v1.games', JSON.stringify([g])); }, game);
    await p.reload(); await ready(); await p.waitForTimeout(1800);
    const seeded = await p.evaluate(() => [Phone.hasCopy(KEY), JSON.parse(Phone.kept(GAMES) || '[]').length]);
    await p.evaluate(break_);
    await p.reload(); await ready(); await p.waitForTimeout(200);
    const first = await p.evaluate(look), toast = await p.evaluate(() => /восстановлен/.test($('#toast').textContent));
    // Второй запуск: всё уже на месте, сообщения больше нет
    await p.waitForTimeout(1800); await p.reload(); await ready();
    out[name] = { seeded, first, toast, again: await p.evaluate(() => [S.xp, S.games.length, rescued]) };
    await ctx.close();
  };
  await Promise.all([
    run('обычный запуск', () => {}),
    run('запись оборвалась', () => localStorage.setItem('chess.v1', '{"xp":6')),
    run('партии оборвались', () => localStorage.setItem('chess.v1.games', '[{"id"')),
    run('хранилище очищено', () => { localStorage.removeItem('chess.v1'); localStorage.removeItem('chess.v1.games'); }),
    run('испорчены обе копии', () => { for (const k of ['chess.v1', 'file:chess.v1']) localStorage.setItem(k, '{"x'); }),
    run('прогресс удалён нарочно', () => { S = structuredClone(EMPTY); saveGames(); flushSpare(); }),
    run('возврат в партию', async () => { S.current = null; begin({ bot: 'duo', side: 'w', base: C.START }); G.board.onMove(C.find(cur(G), 'e2e4')); await wait(300); flushSpare(); localStorage.setItem('at', 'game'); }, () => [here, G && G.moves.join()]),
  ]);
  const want = { 'обычный запуск': [640, 1, false, 'play'], 'запись оборвалась': [640, 1, true, 'play'], 'партии оборвались': [640, 1, true, 'play'], 'хранилище очищено': [640, 1, true, 'play'], 'испорчены обе копии': [0, 1, false, 'play'], 'прогресс удалён нарочно': [0, 0, false, 'play'], 'возврат в партию': ['game', 'e2e4'] };
  const bad = Object.keys(want).filter(k => JSON.stringify(out[k].first) !== JSON.stringify(want[k]) || out[k].toast !== !!want[k][2] || out[k].again[2]);
  return { errors, bad, out: bad.length ? out : 'верно: ' + Object.keys(want).length };
}
