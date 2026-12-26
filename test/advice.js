// «Совет» в партии, строка новичка, кнопки «Слабых мест», счёт эндшпилей (Playwright). Нажимает настоящие кнопки
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', errors = [], out = {};
  const ctx = await page.context().browser().newContext({ viewport: { width: 412, height: 860 } }), p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => started);
  // Следующий экран встаёт сразу, снимок прежнего тает поверх, поэтому ищем только в самом экране
  const tap = async sel => { await p.click('#view ' + sel); await p.waitForTimeout(350); }, here = () => p.evaluate(() => window.eval('here'));

  await p.evaluate(() => go('play'));
  out.fits = await p.evaluate(() => $('.clocks').getBoundingClientRect().bottom < $('.start').getBoundingClientRect().top);
  await tap('.hello button'); out.lesson = await here();
  await p.evaluate(() => { onBack(); S.lessons[LESSONS[0].id] = 1; go('play'); });
  out.gone = await p.evaluate(() => !$('#view .hello') && !!$('#view .week'));

  await p.evaluate(() => { S.set.side = 'w'; DO.start(); }); await p.waitForTimeout(500);
  await tap('[data-do=help]'); out.help = await p.evaluate(() => !sheet.hidden && /Спросить тренера/.test(sheet.textContent));
  await p.evaluate(() => { closeSheet(); });

  out.weak = [];
  for (const k of ['open', 'mid', 'end']) {
    await p.evaluate(k => {
      const ph = acc => ({ n: 12, w: 12, sum: 12 * acc, bad: 1 }), at = x => ph(x === k ? 50 : 80);
      S.games = Array.from({ length: 4 }, (_, i) => ({ id: Date.now() - (i + 1) * 1000, bot: 'lada', side: 'w', base: C.START, drill: null, moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1 g8f6 d2d3 d7d6'.split(' '), evals: Array(11).fill({ v: 0 }), win: 'w', why: 'мат', foe: 900, clock: '', acc: 80, d: { kinds: {}, phase: { open: at('open'), mid: at('mid'), end: at('end') } } }));
      go('weak');
    }, k);
    await tap('.card .btn'); const to = await here(); await p.evaluate(() => onBack()); out.weak.push(to + '-' + await here());
  }
  out.drills = await p.evaluate(() => {
    const g = (drill, win, i) => ({ id: Date.now() - i, bot: 'titan', side: 'w', base: C.START, drill, moves: ['e2e4'], evals: [{ v: 0 }, { v: 0 }], win, why: win ? 'мат' : 'пат', foe: 0, clock: '', acc: null });
    S.games = [g('q', 'w', 1), g('q', 'w', 2), g('kp', '', 3), g('r', '', 4), g('rr', 'b', 5)];
    go('play');
    return $('#view [data-do=drills] small').textContent;
  });
  await ctx.close();
  const ok = out.fits && out.lesson === 'lesson' && out.gone && out.help && out.weak.join() === 'openings-weak,puzzle-puzzles,drills-weak' && out.drills === 'Пройдено 2 из 10';
  return { errors, ok, out };
}
