// Проверка настоящими касаниями (Playwright, CDP). Клик после касания приходит туда, что оказалось под пальцем
async page => {
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('http://localhost:8321/app/assets/index.html');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const tap = async (x, y) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await page.waitForTimeout(60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const square = i => page.evaluate(i => { const b = document.querySelector('#b').getBoundingClientRect(), f = document.querySelector('.cf').textContent === 'h' ? 63 - i : i; return [b.x + ((f & 7) + 0.5) * b.width / 8, b.y + ((f >> 3) + 0.5) * b.height / 8]; }, i);
  const move = async (from, to) => { await tap(...await square(from)); await tap(...await square(to)); };
  const out = {};
  await page.waitForFunction(() => PUZ.list.length && LESSONS.length);

  // Три ошибки в режиме на время
  await page.evaluate(() => DO.solve('rush'));
  for (let k = 0; k < 3; k++) {
    await page.waitForFunction(() => P && P.last && !P.lock && !P.done);
    await page.waitForTimeout(150);
    const m = await page.evaluate(() => { const w = C.moves(P.pos).find(m => C.uci(m) !== P.line[P.k] && !m.promo && !C.result(C.play(P.pos, m))); return [w.from, w.to]; });
    await move(...m);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1500);
  out.rushEnd = await page.evaluate(() => ({ screen: here, miss: P && P.run.miss, buttons: [...document.querySelectorAll('#view .btn')].map(b => b.textContent) }));

  // Превращение: окно выбора не должно закрыться от того же касания
  await page.evaluate(() => { closeSheet(); go('play'); begin({ bot: 'knopka', side: 'w', base: '7k/3P4/8/8/8/8/8/K7 w - - 0 1' }); });
  await page.waitForTimeout(1200);
  await move(11, 3);
  await page.waitForTimeout(300);
  out.promoOpen = await page.evaluate(() => document.querySelectorAll('.promo button').length);
  out.promoMoves = await page.evaluate(() => G.moves);
  if (out.promoOpen) {
    const b = await page.locator('.promo button').first().boundingBox();
    await tap(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(200);
    out.promoted = await page.evaluate(() => G.moves[0]);
  }
  await page.evaluate(() => { S.current = null; go('puzzles'); localStorage.clear(); });
  return out;
}
