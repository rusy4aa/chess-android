// Копия прогресса целиком: сохранить, изменить, восстановить. Идёт тем же путём, что и на телефоне: файл → onFile → кнопка окна
// Порт 8321, корень сервера: папка проекта. Ответ: { errors, bad }, оба списка должны быть пустыми
async page => {
  const errors = [], bad = [], notes = {}, ok = (name, v, got) => { if (!v) bad.push(name + (got === undefined ? '' : ': ' + JSON.stringify(got))); };
  const ctx = await page.context().browser().newContext({ viewport: { width: 360, height: 740 }, acceptDownloads: true });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  const ready = async () => { await p.addScriptTag({ url: '/test/auto.js' }); await p.waitForFunction(() => PUZ.list.length && LESSONS.length); };
  await p.goto('http://localhost:8321/app/assets/index.html');
  await ready();

  // Живой прогресс: партия, начатая партия, опыт, задачи, оформление
  await p.evaluate(async () => {
    const pgn = Logic.parsePgn('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1');
    const moves = pgn.moves, evals = [...moves, 0].map(() => ({ v: 0, best: 'e2e4' }));
    S.games = [{ id: Date.now(), bot: 'lada', side: 'w', base: C.START, moves, evals, win: 'b', why: 'мат', acc: null }];
    S.xp = 345; S.elo = 910; S.hist = [800, 910]; S.set.theme = 18; S.set.pieces = 2; S.set.coords = true;
    begin({ bot: 'lada', side: 'w', base: C.START }); await myTurn(G); G.board.onMove(C.find(cur(G), 'e2e4')); await myTurn(G);
    saveGames(); await upgrade(); applySettings(); save(); go('settings');
  });
  const snap = () => p.evaluate(() => JSON.stringify(S));
  const file = async () => { const [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => DO.backup())]); let t = ''; for await (const c of await d.createReadStream()) t += c; return t; };
  const sheet = () => p.evaluate(() => !document.querySelector('#sheet').hidden && !!document.querySelector('.panel .scene svg.act'));
  const give = t => p.evaluate(x => { try { onFile(x); return ''; } catch (e) { return e.message; } }, t);
  const pick = async yes => { await p.click(`#sheet .row [data-pick="${yes ? 1 : ""}"]`); await p.waitForTimeout(700); };
  const diff = (a, b) => { a = JSON.parse(a); b = JSON.parse(b); return Object.keys({ ...a, ...b }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])); };
  const other = () => p.evaluate(() => { S = structuredClone(EMPTY); S.set.lang = 'ru'; S.xp = 5; saveGames(); applySettings(); go('settings'); });

  const was = await snap(), text = await file();
  await other();
  const mid = await snap();

  // Отмена ничего не меняет
  let err = await give(text);
  ok('окно восстановления открылось', !err && await sheet(), err);
  if (err) { await ctx.close(); return { errors, bad }; }
  await pick(0);
  ok('отмена не меняет прогресс', !diff(mid, await snap()).length, diff(mid, await snap()));

  // Восстановление, потом перезапуск
  await give(text); await pick(1);
  ok('всё вернулось', !diff(was, await snap()).length, diff(was, await snap()));
  ok('тема и набор применились', await p.evaluate(() => S.set.theme === 18 && S.set.pieces === 2 && document.documentElement.classList.contains('coords')));
  await p.reload(); await ready();
  ok('после перезапуска всё на месте', !diff(was, await snap()).length, diff(was, await snap()));

  // Тот же файл второй раз: ничего не удваивается
  await p.evaluate(() => go('settings')); await give(text); await pick(1);
  ok('повтор не удваивает', !diff(was, await snap()).length, diff(was, await snap()));

  // Негодные файлы: окна нет, прогресс прежний
  const make = f => { const o = JSON.parse(text); f(o.state, o); return JSON.stringify(o); };
  const wrong = {
    'пустой файл': '', 'пробелы': '  \n', 'обрезанный': text.slice(0, text.length >> 1), 'null': 'null', 'число': '7', 'список': '[]', 'чужой JSON': '{"a":1}',
    'state списком': make((s, o) => { o.state = []; }), 'state пустой': make((s, o) => { o.state = {}; }), 'опыт строкой': make(s => { s.xp = 'много'; }), 'опыт null': make(s => { s.xp = null; }),
    'опыт отрицательный': make(s => { s.xp = -50; }), 'партии не списком': make(s => { s.games = {}; }), 'разметка в тексте': make(s => { s.games[0].why = '<img src=x>'; }),
  };
  for (const [n, t] of Object.entries(wrong)) {
    await p.evaluate(() => go('settings'));
    const a = await snap(), e = await give(t), open = await sheet();
    ok(n + ': отказ', !e && !open, e || 'предлагает восстановить');
    if (open) await pick(0);
    ok(n + ': прогресс цел', !diff(a, await snap()).length);
  }

  // Годные, но необычные: должны открыться и не уронить экраны
  const odd = {
    'лишние поля': make(s => { s.nechto = { a: 1 }; s.set.nechto = 5; }), 'нет новых полей': make(s => { for (const k of ['own', 'stat', 'medals', 'lines', 'rep', 'today']) delete s[k]; }),
    'нет настроек': make(s => { delete s.set; }), 'несуществующие тема и набор': make(s => { s.set.theme = 99; s.set.pieces = 99; }), 'негодная партия': make(s => { s.games[0].moves = ['e2e5']; }),
    'из 2.0': make(s => { s.set = { look: 2, theme: 1, board: 3, sound: true }; }), 'с меткой BOM': '\uFEFF' + text,
  };
  for (const [n, t] of Object.entries(odd)) {
    await p.evaluate(() => go('settings'));
    const k = errors.length, e = await give(t);
    if (e || !await sheet()) { ok(n + ': открылось', false, e || 'отказ'); continue; }
    await pick(1);
    const crash = await p.evaluate(async () => { for (const s of ['play', 'puzzles', 'lessons', 'reports', 'medals', 'weak', 'settings']) try { go(s); await wait(60); } catch (x) { return s + ': ' + x.message; } return ''; });
    ok(n + ': экраны живы', !crash && errors.length === k, crash || errors.slice(k));
    await p.reload(); await ready();
    ok(n + ': запуск после', await p.evaluate(() => S.xp) === 345);
  }

  // Память кончилась посреди восстановления: старая запись на диске не должна пострадать, даже наполовину, и успех не обещаем
  for (const [n, key] of [['нет места совсем', ''], ['партии записались, остальное нет', 'chess.v1']]) {
    await other(); await p.waitForTimeout(100);
    const disk = () => p.evaluate(() => JSON.stringify([localStorage.getItem('chess.v1'), localStorage.getItem('chess.v1.games')]));
    const before = await disk();
    await p.evaluate(k => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (a, v) { if (!k || a === k) throw new DOMException('full', 'QuotaExceededError'); return __set.call(this, a, v); }; }, key);
    await give(text); await pick(1);
    const said = notes[n] = await p.evaluate(() => [...document.querySelectorAll('.toast,#toast')].map(x => x.textContent).join(' | '));
    ok(n + ': запись на диске цела', before === await disk());
    ok(n + ': не говорит «восстановлен»', !/восстановлен/.test(said), said);
    await p.evaluate(() => { Storage.prototype.setItem = __set; });
  }
  await ctx.close();
  return { errors, bad, notes };
}
