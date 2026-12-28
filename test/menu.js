// Меню партии (Playwright): верх свободен, «Назад» открывает и закрывает меню, часы стоят, партия сохраняется
async page => {
  const ctx = await page.context().browser().newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }), p = await ctx.newPage(), errors = [], bad = [];
  p.on('pageerror', e => errors.push(e.message));
  const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: ${JSON.stringify(got)} вместо ${JSON.stringify(want)}`); };
  await p.goto('http://localhost:8321/app/assets/index.html');
  await p.waitForFunction(() => started);
  const see = () => p.evaluate(() => [here, !sheet.hidden && sheet.className.includes('menu'), G ? G.moves.length : -1, S.current ? S.current.moves.length : -1]);
  const back = () => p.evaluate(() => onBack()), pick = async k => { await p.tap(`#sheet [data-pick="${k}"]`); await p.waitForTimeout(300); };
  const start = (o = {}) => p.evaluate(o => { closeSheet(); S.current = null; begin({ bot: 'knopka', side: 'w', base: C.START, clock: newClock(5), ...o }); }, o);
  const move = async () => { await p.evaluate(() => G.board.onMove(C.find(cur(G), 'e2e4'))); await p.waitForFunction(() => G.moves.length === 2 && !G.busy); };

  await start();
  is('верх свободен', await p.evaluate(() => [!!view.querySelector('.bar'), [...view.querySelectorAll('.tools button')].map(b => b.dataset.do)]), [false, ['undo', 'redo', 'help', 'menu']]);
  is('«Назад» открыла меню', [await back(), await see()], [true, ['game', true, 0, -1]]);
  is('«Назад» закрыла меню', [await back(), await see()], [true, ['game', false, 0, -1]]);
  // Настройки до первого хода возвращают в ту же партию, а выход её не оставляет
  await p.tap('.tools [data-do=menu]'); await p.waitForTimeout(400); await pick('settings');
  is('настройки без ходов', (await see())[0], 'settings');
  await back(); is('вернулись без ходов', await see(), ['game', false, 0, 0]);
  await back(); await pick('home'); is('вышли без ходов', await see(), ['play', false, -1, -1]);

  await start(); await move(); await back();
  const clock = () => p.evaluate(() => G.clock.w), was = await clock();
  await p.waitForTimeout(1200); is('в меню часы стоят', await clock(), was);
  await pick(''); await p.waitForTimeout(700);
  const ran = was - await clock(); is('после меню часы идут без скачка', ran > 300 && ran < 1600, true);
  // Поворот доски живёт в меню: меню закрылось, партия та же, второй раз возвращает как было
  for (const flip of [true, false]) { await back(); await pick('turn'); is('поворот доски', await p.evaluate(() => [G.flip, G.board.s.flip, sheet.hidden, G.moves.length]), [flip, flip, true, 2]); }
  await back(); await pick('settings'); await back(); is('вернулись из настроек', await see(), ['game', false, 2, 2]);
  await back(); await pick('home'); is('на главной партия сохранена', await see(), ['play', false, -1, 2]);
  is('с главной «Назад» закрывает игру', await back(), false);
  await p.evaluate(() => DO.resume()); await p.waitForTimeout(300); is('продолжили', await see(), ['game', false, 2, 2]);
  await back(); await pick('resign'); is('сдача спрашивает', await p.evaluate(() => [!sheet.hidden, !!sheet.querySelector('[data-pick="1"] .ic'), G.end]), [true, true, null]);
  await pick('1'); await p.waitForSelector('.duel'); is('итог', await p.evaluate(() => [G.end.win, S.games.length, S.current]), ['b', 1, null]);
  await back(); await back(); is('после партии «Назад» сразу на главную', (await see())[0], 'play');

  await start({ bot: 'duo', clock: null }); await back();
  is('вдвоём', await p.evaluate(() => [...sheet.querySelectorAll('small')].pop().textContent), 'Белые проиграют');
  // Вопросы «Ничья?» и «Сдаться?» тоже останавливают часы
  for (const ask of ['draw', 'resign']) {
    await start({ bot: 'duo' }); for (const m of ['e2e4', 'e7e5']) { await p.evaluate(m => G.board.onMove(C.find(cur(G), m)), m); await p.waitForTimeout(900); }
    await p.evaluate(a => DO[a](), ask); const b = await p.evaluate(() => G.clock.w); await p.waitForTimeout(900);
    is(`часы при вопросе ${ask}`, [await p.evaluate(() => G.clock.w), await p.evaluate(() => sheet.hidden)], [b, false]);
    await p.evaluate(() => closeSheet()); await p.waitForTimeout(500); is(`часы после вопроса ${ask}`, await p.evaluate(b => G.clock.w < b, b), true);
  }
  await ctx.close();
  return { errors, ok: !errors.length && !bad.length, bad };
}
