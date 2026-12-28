// Прогресс (Playwright): копия и восстановление через окно, плохие файлы, отмена, сбой посреди записи, закрытие раньше записи на диск, перезапуск движка
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', out = {}, errors = [];
  // Вместо файлов телефона отдельные ключи file:*
  const phone = () => {
    window.Phone = {
      startAt: () => '', fresh: () => false, introShown() {}, introOver() {}, notifyOk: () => true, theme() {}, icon() {}, schedule() {}, widget() {}, keepOn() {}, open() {}, save: (n, t) => { window.file = t; },
      keep: (k, t) => localStorage.setItem('file:' + k, t), kept: k => localStorage.getItem('file:' + k), hasCopy: k => localStorage.getItem('file:' + k) !== null,
    };
    // Движки: сколько работает сейчас и сколько работало разом
    const W = window.Worker;
    window.live = window.most = 0;
    window.Worker = class extends W { constructor(u) { super(u); this.on = true; most = Math.max(most, ++live); window.last = this; } terminate() { if (this.on) { this.on = false; live--; } super.terminate(); } };
    // Адреса файлов движка: сколько создано и сколько ещё не освобождено
    window.urls = { made: 0, live: 0 };
    const make = URL.createObjectURL, free = URL.revokeObjectURL;
    URL.createObjectURL = b => { urls.made++; urls.live++; return make.call(URL, b); };
    URL.revokeObjectURL = u => { urls.live--; free.call(URL, u); };
  };
  const game = { id: 1, bot: 'lada', side: 'w', base: START, drill: null, moves: ['e2e4'], evals: [{ v: 1, best: 'e2e4' }, { v: 1, best: 'e7e5' }], win: '', why: 'ничья', acc: null };
  const run = async (name, job) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 360, height: 740 } }), p = await ctx.newPage(), own = [];
    p.on('pageerror', e => own.push(name + ': ' + e.message));
    await ctx.addInitScript(phone);
    const ready = () => p.waitForFunction(() => started);
    const seed = async (xp, games, cur = null) => {
      await p.evaluate(([xp, games, cur]) => { flushSpare(); localStorage.clear(); localStorage.setItem('chess.v1', JSON.stringify({ xp, moved: true, strict: true, elo: 912, lessons: { fork: true }, current: cur, set: { look: 3, theme: 18 } })); localStorage.setItem('chess.v1.games', JSON.stringify(games)); }, [xp, games, cur]);
      await p.reload(); await ready();
    };
    await p.goto(URL); await ready();
    try { out[name] = await job(p, seed, ready); } catch (e) { out[name] = 'СБОЙ ' + e.message.slice(0, 200); }
    errors.push(...own);
    await ctx.close();
  };
  // То, что видит человек: память страницы и запись в хранилище
  const state = p => p.evaluate(() => [S.xp, S.games.length, S.elo, S.set.theme, JSON.parse(localStorage.getItem('chess.v1')).xp, JSON.parse(localStorage.getItem('chess.v1.games')).length].join());
  const press = (p, text) => p.locator('#sheet button', { hasText: text }).click();
  const many = Array.from({ length: 40 }, (_, i) => ({ ...game, id: i + 1 }));
  await Promise.all([
    run('полный круг', async (p, seed, ready) => {
      await seed(640, [game, { ...game, id: 2 }], { ...game, id: undefined });
      await p.evaluate(() => DO.backup());
      const file = await p.evaluate(() => window.file), r = [];
      await p.evaluate(() => { S.xp = 5; S.games = []; S.elo = 100; S.set.theme = 1; S.current = null; saveGames(); });
      for (let k = 0; k < 2; k++) {
        await p.evaluate(t => onFile(t), file);
        r.push(await p.locator('#sheet .scene .act').count(), /2 партии и 640 опыта/.test(await p.textContent('#sheet')));
        await press(p, 'Восстановить'); await p.waitForFunction(() => S.xp === 640 && here === 'play');
        r.push(await state(p));
      }
      await p.reload(); await ready();
      r.push(await state(p), await p.evaluate(() => S.current.moves.join()));
      return r.join(' ') === '1 true 640,2,912,18,640,2 1 true 640,2,912,18,640,2 640,2,912,18,640,2 e2e4' || r;
    }),
    run('отмена', async (p, seed) => {
      await seed(640, [game]); const was = await p.evaluate(() => JSON.stringify([localStorage.getItem(KEY), localStorage.getItem(GAMES)]));
      await p.evaluate(() => onFile(Logic.pack({ ...structuredClone(EMPTY), xp: 7 })));
      await press(p, 'Отмена'); await p.waitForTimeout(100);
      return await p.evaluate(was => sheet.hidden && S.xp === 640 && JSON.stringify([localStorage.getItem(KEY), localStorage.getItem(GAMES)]) === was, was);
    }),
    run('плохие файлы', async (p, seed) => {
      await seed(640, [game]);
      const r = await p.evaluate(() => {
        const good = Logic.pack(S), f = s => JSON.stringify({ kind: 'chess-backup', v: 1, state: s });
        const bad = [null, '', ' ', 'привет', good.slice(0, -40), '[]', 'null', f({}), f([]), f(null), f({ xp: 'много' }), f({ xp: 5, games: 'нет' }), f({ xp: 5, puzzle: 3 }), f({ xp: 5, daily: '<img src=x>' })];
        return bad.filter(t => { onFile(t); return !sheet.hidden || S.xp !== 640 || S.games.length !== 1; }).length;
      });
      return r === 0 && await state(p) === '640,1,912,18,640,1' && await p.evaluate(() => toasts.every(t => t[1] === 'error')) || r;
    }),
    run('старая копия', async p => {
      // Копия 1.2: без новых полей и настроек, доска по-старому. Неизвестные поля и испорченные партии отбрасываются
      await p.evaluate(g => { onFile('\uFEFF' + JSON.stringify({ kind: 'chess-backup', v: 1, state: { xp: 300, elo: 850, games: [g, { ...g, moves: ['e2e5'] }], set: { bot: 'savva', board: 2, theme: 99 }, lessons: { fork: true }, 'чужое': 1 } })); }, game);
      await press(p, 'Восстановить'); await p.waitForFunction(() => here === 'play' && S.xp >= 300);
      return await p.evaluate(() => S.games.length === 1 && S.set.bot === 'savva' && !!Themes.LIST[S.set.theme] && S.puzzle.rating === 800 && !('чужое' in S) && !!document.querySelector('.vs'));
    }),
    run('нет места', async (p, seed, ready) => {
      await seed(640, [game]);
      const r = [];
      // Место кончается на первой записи, потом на второй: в обоих случаях остаётся прежний прогресс целиком
      for (const n of [0, 1]) {
        await p.evaluate(([n, games]) => {
          const real = Storage.prototype.setItem; let left = n, hit = false;
          Storage.prototype.setItem = function (k, v) { if (!hit && /^chess\.v1/.test(k) && left-- === 0) { hit = true; Storage.prototype.setItem = real; throw new DOMException('нет места', 'QuotaExceededError'); } return real.call(this, k, v); };
          onFile(Logic.pack({ ...structuredClone(EMPTY), xp: 7, games }));
        }, [n, many]);
        await press(p, 'Восстановить'); await p.waitForTimeout(300); r.push(await state(p));
      }
      await p.reload(); await ready(); r.push(await state(p));
      return r.every(x => x === '640,1,912,18,640,1') || r;
    }),
    run('сбой обработки', async (p, seed, ready) => {
      await seed(640, [game]);
      await p.evaluate(games => { onFile(Logic.pack({ ...structuredClone(EMPTY), xp: 7, games })); Logic.legal = () => { throw new Error('проверка'); }; }, many);
      await press(p, 'Восстановить'); await p.waitForTimeout(300);
      const now = await state(p); await p.reload(); await ready();
      return now === '640,1,912,18,640,1' && await state(p) === now || now;
    }),
    run('закрыли посреди восстановления', async (p, seed, ready) => {
      await seed(640, [game]);
      await p.evaluate(games => { onFile(Logic.pack({ ...structuredClone(EMPTY), xp: 7, elo: 1000, moved: true, games })); window.wait = () => new Promise(() => {}); }, many);
      await press(p, 'Восстановить'); await p.reload(); await ready();
      // Либо всё старое, либо всё новое
      const s = (await state(p)).split(',').slice(0, 3).join();
      return ['640,1,912', '7,40,1000'].includes(s) || s;
    }),
    run('запись не дошла до диска', async (p, seed, ready) => {
      await seed(640, [game]);
      // Браузер не успел записать последние секунды, а вторая копия успела
      await p.evaluate(async () => {
        const old = [localStorage.getItem(KEY), localStorage.getItem(GAMES)];
        S.xp = 700; S.games.unshift({ ...S.games[0], id: 9 }); S.current = { ...S.games[0], moves: ['d2d4'] }; saveGames(); onAway();
        localStorage.setItem(KEY, old[0]); localStorage.setItem(GAMES, old[1]);
      });
      await p.reload(); await ready();
      const a = await p.evaluate(() => [S.xp, S.games.length, S.current.moves.join(), toasts.length].join());
      // Обратный случай: вторая копия старее, она ничего не затирает
      await p.evaluate(() => { flushSpare(); S.xp = 800; save(); clearTimeout(spareTimer); for (const k in spare) delete spare[k]; });
      await p.reload(); await ready();
      const b = await p.evaluate(() => S.xp);
      // Удалённый нарочно прогресс не возвращается из старой копии
      await p.evaluate(() => { S = structuredClone(EMPTY); saveGames(); clearTimeout(spareTimer); for (const k in spare) delete spare[k]; });
      await p.reload(); await ready();
      const c = await p.evaluate(() => [S.xp, S.games.length].join());
      return a === '700,2,d2d4,0' && b === 800 && c === '0,0' || [a, b, c];
    }),
    run('последний ход', async (p, seed, ready) => {
      // Страница исчезла сразу после хода, без сворачивания: ход и настройки на месте
      await p.evaluate(async () => { begin({ bot: 'duo', side: 'w', base: C.START }); G.board.onMove(C.find(cur(G), 'e2e4')); window.onAway = () => {}; });
      await p.reload(); await ready();
      return await p.evaluate(() => S.current?.moves.join()) === 'e2e4';
    }),
    run('движок', async p => {
      const r = await p.evaluate(async () => {
        const out = [];
        const ask = () => Engine.search({ base: C.START, turn: 'w', depth: 6 });
        const boom = () => last.onerror({ message: 'проверка' });
        await Engine.start(); out.push(urls.live);
        for (let k = 0; k < 3; k++) { const job = ask(); await wait(30); boom(); out.push(!!(await job).move); }
        out.push(urls.live, live <= 1, most <= 1);
        // Запоздалая ошибка закрытого движка не мешает новому
        const old = last, late = old.onerror; boom(); const job = ask(); await wait(200); late({ message: 'поздно' }); out.push(!!(await job).move);
        // Отмена: ответ пустой, следующий поиск работает
        const gone = ask(); Engine.cancel(); out.push(await gone, !!(await ask()).move, urls.live);
        // Файл движка не прочитался: ошибка, а следующая попытка удаётся
        const f = window.fetch; boom(); window.fetch = () => Promise.reject(new Error('нет файла'));
        out.push(await ask().then(() => 'ответ', () => 'ошибка')); window.fetch = f; out.push(!!(await ask()).move, urls.live, live <= 1);
        return out;
      });
      return JSON.stringify(r) === '[0,true,true,true,0,true,true,true,null,true,0,"ошибка",true,0,true]' || r;
    }),
  ]);
  const bad = Object.keys(out).filter(k => out[k] !== true);
  return { errors, ok: !bad.length && !errors.length, out: bad.length ? Object.fromEntries(bad.map(k => [k, out[k]])) : 'верно: ' + Object.keys(out).length };
}
