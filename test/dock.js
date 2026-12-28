// Нижнее меню 2.2 (Playwright): порядок, фигура «Играть», жесты, прерывание, сохранение выбора, настройки из партии
async page => {
  const errors = [], ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), out = {};
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { window.deal = () => [document.querySelector('.vs').innerText, document.querySelector('.mins [aria-checked=true]').innerText, document.querySelector('[data-plus]').checked].join(' ').replace(/\s+/g, ' '); });
  const open = async () => { await p.goto('http://localhost:8321/app/assets/index.html'); await p.addScriptTag({ url: '/test/auto.js' }); await p.waitForFunction(() => PUZ.list.length && LESSONS.length); await p.waitForTimeout(400); };
  const tap = k => p.click(`[data-do="nav:${k}"]`), nav = () => p.evaluate(() => [here, S.nav, document.querySelector('#tabs [aria-current]').innerText.trim()]);
  const edge = () => p.evaluate(() => { const d = document.querySelector('#tabs .edge path').getAttribute('d'), m = /^M([\d.-]+) 0H([\d.-]+)V/.exec(d); return m ? [Math.round(m[1]), Math.round(m[2])] : d; });
  await open();
  out.order = await p.evaluate(() => [here, ...[...document.querySelectorAll('#tabs button')].map(b => b.innerText.trim())].join(' '));
  out.rest = await edge();
  await tap('settings'); await p.waitForTimeout(150); out.stretch = await edge(); await p.waitForTimeout(120);
  out.spin = await p.evaluate(() => document.querySelectorAll('.pic')[4].getAnimations({ subtree: true }).length);
  await p.waitForTimeout(500); out.settings = [await nav(), await edge()];
  // Шесть нажатий проходят полный круг, быстрые нажатия друг друга прерывают
  out.pieces = [];
  for (let i = 0; i < 6; i++) { await tap('play'); await p.waitForTimeout(i % 2 ? 60 : 700); out.pieces.push((await nav())[1]); }
  await p.waitForTimeout(700);
  out.full = await p.evaluate(() => document.querySelector('.pc-in').getAttribute('d') === Pieces.PATH['pnbrqk'[S.nav]]);
  for (const k of ['puzzles', 'lessons', 'reports', 'play']) { await tap(k); await p.waitForTimeout(30); }
  // Выбор и фигура переживают перезапуск, программный переход фигуру не меняет
  await p.evaluate(() => { go('rivals'); DO.look1('orlan'); DO.take(); DO.minutes(5); $('[data-plus]').click(); DO.side(); go('puzzles'); go('play'); });
  out.deal = await p.evaluate(() => deal()); const was = (await nav())[1];
  await open();
  out.again = [await p.evaluate(() => deal()) === out.deal, (await nav())[1] === was];
  out.start = await p.evaluate(async () => { DO.start(); await wait(300); return [G.bot, G.side, G.clock.i, tabs.hidden]; });
  // Из партии в настройки и обратно
  out.back = await p.evaluate(async () => { await myTurn(G); G.board.onMove(C.moves(cur(G))[0]); await wait(300); const n = G.moves.length; DO.settings(); await wait(100); const a = [here, tabs.hidden]; onBack(); await wait(200); return [...a, here, G.moves.length >= n]; });
  // Недавняя партия: «Продолжить» и «Новая»; неизвестный соперник не роняет экран
  out.both = await p.evaluate(async () => { go('play'); const t = document.querySelector('.start').innerText.replace(/\s+/g, ' '); S.set.bot = 'никто'; S.nav = 99; go('puzzles'); go('play'); return [t, rival().name, onBack()]; });
  // Нажатие на задание сразу открывает то, что в нём просят
  out.quests = await p.evaluate(async () => { const r = []; for (const c of ['daily', 'puzzles', 'row', 'rush', 'games', 'lessons', 'reports', 'drills']) { go('puzzles'); DO.quest(c); await wait(80); r.push(`${c}:${here}`); } onBack(); return r.concat(here).join(' '); });
  out.calm = await p.evaluate(() => { S.set.anim = false; applySettings(); S.nav = 0; DO.nav('lessons'); const b = document.getAnimations().length; DO.nav('play'); return [S.nav, b, document.querySelector('.pc-in').getAttribute('d') === Pieces.PATH.n]; });
  await ctx.close();
  return { errors, ...out };
}
