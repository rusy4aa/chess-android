// Выбор языка (Playwright): новая установка, обновление, запуск из виджета, смена языка посреди партии, сброс и копия
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', errors = [], bad = [], browser = page.context().browser();
  const is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: ${JSON.stringify(got)} вместо ${JSON.stringify(want)}`); };
  const open = async (locale, seed, at = '', kept = null) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await ctx.addInitScript(([seed, at, kept]) => {
      if (seed && !sessionStorage.seeded) localStorage.setItem('chess.v1', seed);
      const from = sessionStorage.seeded ? '' : at;
      sessionStorage.seeded = 1;
      window.said = [];
      window.Phone = { startAt: () => from, kept: k => (k === 'chess.v1' ? kept : null), lang: l => said.push(l), notifyOk: () => true, theme() {}, icon() {}, schedule() {}, widget() {}, keepOn() {} };
    }, [seed && JSON.stringify(seed), at, kept && JSON.stringify(kept)]);
    await p.goto(URL);
    await p.waitForFunction(() => started);
    return p;
  };
  const look = p => p.evaluate(() => ({ screen: Lang.open(), lang: I18N.lang, saved: S.set.lang, here }));
  const ready = async (p, act) => { await Promise.all([p.waitForNavigation(), act()]); await p.waitForFunction(() => started); };

  for (const [locale, lang, own] of [['ru-RU', 'ru', 1], ['en-GB', 'en', 1], ['de-DE', 'en', 0]]) {
    const p = await open(locale);
    is(`новый, ${locale}`, await look(p), { screen: true, lang, saved: '', here: 'play' });
    is(`подпись, ${locale}`, await p.locator('#lang small').count(), own);
    is('игра под экраном не нажимается', await p.evaluate(() => view.inert && tabs.inert), true);
    is('«Назад» закрывает приложение', await p.evaluate(() => onBack()), false);
    await p.evaluate(() => save()); await p.reload(); await p.waitForFunction(() => started);
    is('без выбора спросит снова', (await look(p)).screen, true);
    await p.click('[data-do=tongueOk]');
    is(`выбран, ${locale}`, await look(p), { screen: false, lang, saved: lang, here: 'play' });
    is('игра снова нажимается', await p.evaluate(() => view.inert || tabs.inert), false);
    await p.reload(); await p.waitForFunction(() => started);
    is('второй раз не спросит', (await look(p)).screen, false);
    await p.context().close();
  }

  let p = await open('ru-RU');
  await p.click('[data-do="tongue:en"]');
  is('заголовок по выбору', await p.locator('#lang h1').textContent(), 'Choose your language');
  await ready(p, () => p.click('[data-do=tongueOk]'));
  is('другой язык при первом входе', await look(p), { screen: false, lang: 'en', saved: 'en', here: 'play' });
  is('телефон узнал язык', await p.evaluate(() => said.includes('en')), true);
  await p.context().close();

  p = await open('en-US', { xp: 640, moved: true });
  is('обновление', await look(p), { screen: false, lang: 'ru', saved: 'ru', here: 'play' });
  await p.context().close();
  p = await open('en-US', null, '', { xp: 640, moved: true });
  is('прогресс из второй копии', await look(p), { screen: false, lang: 'ru', saved: 'ru', here: 'play' });
  await p.context().close();

  p = await open('en-US', null, 'daily');
  is('из виджета', await look(p), { screen: false, lang: 'en', saved: '', here: 'puzzle' });
  await p.reload(); await p.waitForFunction(() => started);
  is('потом спросит', (await look(p)).screen, true);
  await p.context().close();

  // Смена языка посреди партии: ходы на месте, «Назад» возвращает в партию
  p = await open('ru-RU', { moved: true, xp: 77, set: { lang: 'ru', look: 3, duo: true } });
  await p.evaluate(async () => { begin({ bot: 'duo', side: 'w', base: C.START }); G.board.onMove(C.find(cur(G), 'e2e4')); await wait(900); });
  const moves = await p.evaluate(() => G.moves.length);
  is('ход сделан', moves, 1);
  await p.evaluate(() => { DO.settings(); DO.stab('more'); });
  await ready(p, () => p.click('[data-do="lang:en"]'));
  is('после смены открыты настройки', await p.evaluate(() => [here, setTab, parent, I18N.lang, S.xp]), ['settings', 'more', 'resume', 'en', 77]);
  await p.evaluate(() => onBack());
  is('партия на месте', await p.evaluate(() => [here, G.moves.length]), ['game', moves]);

  // Сброс и чужая копия язык не меняют
  await p.evaluate(() => { DO.wipe(); document.querySelector('[data-pick="1"]').click(); });
  is('сброс', await p.evaluate(() => [S.set.lang, S.xp, Lang.open()]), ['en', 0, false]);
  const text = await p.evaluate(() => Logic.pack({ ...S, xp: 5, set: { ...S.set, lang: 'ru' } }));
  await p.evaluate(t => { onFile(t); document.querySelector('[data-pick="1"]').click(); }, text);
  await p.waitForFunction(() => S.xp === 5);
  is('копия', await p.evaluate(() => S.set.lang), 'en');
  await p.context().close();
  return { errors, ok: !bad.length, bad };
}
