// Обновление (Playwright): окно на главной один раз, молчание без сети и в партии, раздел в настройках, чужой текст не становится разметкой
async page => {
  const errors = [], bad = [], is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: ${JSON.stringify(got)} вместо ${JSON.stringify(want)}`); };
  const INFO = { v: '9.3', ru: ['<img src=x onerror="window.hacked=1">', 'Вторая', 'Третья', 'Лишняя'], en: ['First'] };
  const open = async (lang = 'ru', set = {}, phone = true, at = '', more = {}) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(([lang, set, phone, at, more]) => {
      if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', JSON.stringify({ xp: 10, moved: true, set: { lang, look: 3, ...set }, ...more }));
      window.calls = [];
      const own = { checkUpdate: () => calls.push('check'), openUpdate: () => calls.push('open'), startAt: () => at, notifyOk: () => true, kept: () => null };
      if (phone) window.Phone = new Proxy(own, { get: (o, k) => (k in o ? o[k] : k === 'fresh' || k === 'hasCopy' ? undefined : () => '') });
    }, [lang, set, phone, at, more]);
    await p.goto('http://localhost:8321/app/assets/index.html'); await p.waitForFunction(() => started);
    return p;
  };
  const say = (p, s, i) => p.evaluate(([s, i]) => onUpdate(s, i), [s, i]), win = p => p.evaluate(() => !sheet.hidden && sheet.className.includes('update')), calls = p => p.evaluate(() => calls.join());
  const title = p => p.evaluate(() => document.querySelector('.upd .say b').textContent), more = p => p.evaluate(() => { setTab = 'more'; go('settings'); });

  let p = await open();
  is('спросила сама', await calls(p), 'check');
  await p.evaluate(() => begin({ bot: 'knopka', side: 'w', base: C.START }));
  await say(p, 'new', INFO); is('в партии молчит', await win(p), false);
  await p.evaluate(() => go('puzzles')); is('в задачах молчит', await win(p), false);
  await p.evaluate(() => go('play')); is('на главной показала', await win(p), true);
  is('ни одна кнопка не обведена, окно не прокручено', await p.evaluate(() => [sheet.contains(document.activeElement), !!sheet.querySelector('button:focus'), sheet.firstChild.scrollTop]), [true, false, 0]);
  is('анимация идёт', await p.evaluate(() => sheet.querySelectorAll('.shine').length), 2);
  is('до трёх строк, без разметки', await p.evaluate(() => [sheet.querySelectorAll('li').length, sheet.querySelectorAll('img').length, window.hacked || 0]), [3, 0, 0]);
  await p.waitForFunction(() => !sheet.querySelector('.shine'), null, { timeout: 9000 }); is('после анимации обычное окно', await p.evaluate(() => [sheet.querySelector('.tile').style.cssText.includes('opacity'), sheet.querySelector('.newver b').getAttribute('style') || '']), [false, '']);
  await p.evaluate(() => onBack()); is('«Назад» закрыла', [await win(p), await p.evaluate(() => here)], [false, 'play']);
  await p.evaluate(() => { go('puzzles'); go('play'); }); is('второй раз не показала', await win(p), false);
  await p.reload(); await p.waitForFunction(() => started); await p.waitForTimeout(100);
  is('после перезапуска молчит и сегодня не спрашивает', [await win(p), await calls(p)], [false, '']);
  await more(p); is('в настройках осталась', await title(p), 'Вышла версия 9.3');
  await p.tap('[data-do=news]'); is('что нового', await win(p), true);
  await p.tap('#sheet [data-pick="1"]'); is('обновить', await calls(p), 'open');
  is('нет браузера', await p.evaluate(() => { onNoBrowser(); return document.querySelector('#toast').textContent.includes('github.com/rusy4aa/chess-android'); }), true);
  await p.evaluate(() => { S.upd.info.v = VERSION; go('settings'); }); is('поставили: пропала', (await title(p)).startsWith('У Вас версия'), true);

  p = await open();
  await say(p, 'off'); is('без сети молчит и день не засчитан', [await win(p), await p.evaluate(() => S.upd.day)], [false, '']);
  await p.evaluate(() => { for (let i = 0; i < 4; i++) { onReturn(); onUpdate('off'); } }); is('сама не больше двух раз', await calls(p), 'check,check');
  await more(p); await p.tap('[data-do=check]'); is('проверяю', [await title(p), await p.evaluate(() => document.querySelector('[data-do=check]').disabled)], ['Проверяю…', true]);
  await say(p, 'off'); is('нет сети', await title(p), 'Проверить не удалось');
  await p.tap('[data-do=check]'); await say(p, 'same'); is('последняя', (await title(p)).startsWith('У Вас последняя версия'), true);
  await p.tap('[data-do=check]'); await say(p, 'new', INFO); is('нашли сами', await title(p), 'Вышла версия 9.3');
  await p.evaluate(() => go('play')); is('нашли сами: окна нет', await win(p), false);
  for (const v of ['0.9', '1.0', '<b>9', '']) { await p.evaluate(() => { S.upd.info = null; }); await say(p, 'new', { v, ru: [], en: [] }); is('не новее: ' + v, await win(p), false); }
  is('сравнение', await p.evaluate(() => [['1.10', '1.9'], ['1.2', '1.2'], ['1.2.1', '1.2'], ['1.2', '1.10']].map(([a, b]) => Update.newer(a, b))), [true, false, true, false]);

  p = await open('ru', { news: false }); await say(p, 'new', INFO);
  is('выключено: не спрашивает и окна нет', [await calls(p), await win(p)], ['', false]);
  p = await open('ru', { anim: false }); await say(p, 'new', INFO); is('анимации выключены: окно без неё', [await win(p), await p.evaluate(() => sheet.querySelectorAll('.shine').length)], [true, 0]);
  p = await open('en'); await say(p, 'new', { v: '9.3' });
  is('без списка, английский', await p.evaluate(() => [sheet.querySelector('h2').textContent, !!sheet.querySelector('ul'), [...I18N.missing]]), ['A new version is out', false, []]);
  await p.evaluate(() => closeSheet()); await more(p); for (const s of ['same', 'off', 'new']) { await p.evaluate(() => { S.upd.info = null; Update.check(); }); await say(p, s, INFO); }
  is('английский полон', await p.evaluate(() => [...I18N.missing]), []);
  // Копия прогресса: текст из сети в неё не попадает, а копию, где он уже есть, открываем
  p = await open('en'); await say(p, 'new', { v: '9.3', ru: ['a'], en: ["it's <b>&"] });
  is('копия', await p.evaluate(() => { const own = Logic.pack(S), old = JSON.parse(own); old.state.upd = S.upd; return [own, JSON.stringify(old)].map(t => { try { const u = Logic.unpack(t, OLD, id => !!botBy(id)); return [t === own && t.includes('9.3'), u.upd.info]; } catch (e) { return e.message; } }); }), [[false, null], [false, null]]);
  await p.evaluate(() => { closeSheet(); onFile(Logic.pack(S)); sheet.querySelector('[data-pick="1"]').click(); }); await p.waitForTimeout(300);
  is('после восстановления версия на месте', await p.evaluate(() => S.upd.info.v), '9.3');
  // Запуск из виджета: версия найдена раньше, но окно поверх задачи дня не встаёт
  const upd = { day: '', seen: '', info: INFO };
  p = await open('ru', {}, true, 'daily', { upd }); await p.waitForTimeout(700); is('из виджета молчит', [await win(p), await p.evaluate(() => here !== 'play')], [false, true]);
  p = await open('ru', {}, true, '', { upd }); await p.waitForTimeout(700); is('при обычном запуске показала', await win(p), true);
  p = await open('ru', {}, true, '', { upd: { ...upd, info: { v: 9.3 } } }); await more(p); is('испорченная запись', (await title(p)).startsWith('Проверяю'), true);
  p = await open('ru', {}, false); await more(p); await p.tap('[data-do=check]'); is('в браузере', await title(p), 'Проверить не удалось');
  return { errors, ok: !errors.length && !bad.length, bad };
}
