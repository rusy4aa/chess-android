// Сценарии надёжности из аудита (Playwright): пустой ответ движка, хранилище, восстановление, часы, быстрые запросы
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const fresh = async (seed, init) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 412, height: 860 } });
    if (seed) await ctx.addInitScript(s => { if (!localStorage.getItem('seeded')) { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('seeded', '1'); } }, seed);
    if (init) await ctx.addInitScript(init);
    return ctx;
  };
  const open = async (ctx, errors) => {
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(URL);
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length, null, { timeout: 15000 });
    return p;
  };
  const T = {
    async 'движок ответил без вариантов'() {
      const errors = [], ctx = await fresh(null, () => { window.mute = 0; const W = window.Worker; window.Worker = class extends W { set onmessage(f) { super.onmessage = e => { const t = String(e.data); if (window.mute && t.startsWith('info')) return; if (window.mute && t.startsWith('bestmove')) window.mute--; f(e); }; } }; }), p = await open(ctx, errors);
      const out = await p.evaluate(async () => {
        begin({ bot: 'lada', side: 'w', base: C.START }); await myTurn(G);
        mute = 1; G.board.onMove(C.find(cur(G), 'e2e4')); await wait(100); await myTurn(G);
        const once = G.moves.length;
        // Слабый соперник без вариантов всё равно ходит
        mute = 2; const bot = await Engine.botMove(cur(G), G.base, G.moves, { ...botBy('lada'), slip: 0 });
        mute = 1e6; G.board.onMove(C.find(cur(G), 'd2d4')); await wait(3500);
        const said = document.querySelector('#coach').textContent, think = document.querySelector('.think').hidden; mute = 0;
        const saved = S.current.moves.length; go('puzzles'); DO.resume(); await wait(200); await myTurn(G);
        return { once, bot, said, think, saved, after: G.moves.length };
      });
      return { ok: out.once === 2 && !!out.bot && /остановился/.test(out.said) && out.think && out.after === 4, out, errors };
    },
    async 'память переполнена'() {
      const errors = [], p = await open(await fresh(), errors);
      const out = await p.evaluate(async () => {
        S.xp = 55; save(); const before = localStorage.getItem('chess.v1');
        const real = Storage.prototype.setItem; let tries = 0;
        Storage.prototype.setItem = function () { tries++; throw new DOMException('нет места', 'QuotaExceededError'); };
        begin({ bot: 'knopka', side: 'w', base: C.START }); await myTurn(G); G.board.onMove(C.find(cur(G), 'e2e4')); await wait(100); await myTurn(G);
        const r = { moves: G.moves.length, tries, toast: document.querySelector('#toast').textContent, queue: toasts.length, kept: localStorage.getItem('chess.v1') === before };
        Storage.prototype.setItem = real; save(); r.later = JSON.parse(localStorage.getItem('chess.v1')).current.moves.length; return r;
      });
      return { ok: out.moves === 2 && /не сохранился/.test(out.toast) && out.queue <= 1 && out.kept && out.later === 2, out, errors };
    },
    async 'хранилище недоступно'() {
      const errors = [], p = await open(await fresh(null, () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('запрещено', 'SecurityError'); } }); }), errors);
      return { ok: await p.evaluate(() => here === 'play' && !!document.querySelector('.rank .pc')), errors };
    },
    async 'испорченные записи'() {
      const errors = [], res = {}, good = { id: 1, bot: 'lada', side: 'w', base: START, drill: null, moves: ['e2e4'], evals: [{ v: 1, best: 'e2e4' }, { v: 1, best: 'e7e5' }], win: '', why: 'ничья', acc: null };
      const cases = {
        'обрыв записи': { 'chess.v1': '{"xp":12,"da' }, 'обрыв партий': { 'chess.v1': '{"xp":12}', 'chess.v1.games': '[{"id":1' }, 'не те поля': { 'chess.v1': JSON.stringify({ xp: 12, days: 'x', puzzle: null, set: 5, rep: [], hist: {}, current: 3, today: 'y' }) },
        'незаконный ход': { 'chess.v1': JSON.stringify({ xp: 12, current: { bot: 'lada', side: 'w', base: START, moves: ['e2e5'], evals: [] } }) }, 'плохие партии': { 'chess.v1': JSON.stringify({ xp: 12, moved: true }), 'chess.v1.games': JSON.stringify([null, 5, { ...good, moves: ['e2e5'] }, { ...good, bot: 'нет' }, { ...good, evals: [] }, good]) },
      };
      for (const k in cases) { const ctx = await fresh(cases[k]), p = await open(ctx, errors); res[k] = await p.evaluate(() => { const r = [S.xp, S.games.length, S.current, here]; for (const t of ['play', 'puzzles', 'lessons', 'reports', 'settings']) go(t); DO.ptab('hist'); return r; }); await ctx.close(); }
      return { ok: res['обрыв записи'][0] === 0 && Object.entries(res).every(([k, r]) => r[3] === 'play' && r[2] === null && (k === 'обрыв записи' || r[0] === 12)) && res['плохие партии'][1] === 1, res, errors };
    },
    async 'закрыли во время партии'() {
      const errors = [], ctx = await fresh(), p = await open(ctx, errors);
      const was = await p.evaluate(async () => { S.set.clock = 2; begin({ bot: 'savva', side: 'w', base: C.START, clock: newClock(2) }); for (const u of ['e2e4', 'd2d4']) { await myTurn(G); G.board.onMove(C.find(cur(G), u)); await wait(50); } await myTurn(G); await wait(1500); onAway(); return { moves: [...G.moves], clock: { ...G.clock } }; });
      await p.close({ runBeforeUnload: false });
      const q = await open(ctx, errors), now = await q.evaluate(async () => { const c = { ...S.current.clock }; DO.resume(); return { moves: [...G.moves], clock: c }; });
      return { ok: JSON.stringify(was.moves) === JSON.stringify(now.moves) && Math.abs(was.clock.w - now.clock.w) < 300 && was.clock.b === now.clock.b, was, now, errors };
    },
    async 'часы'() {
      const errors = [], p = await open(await fresh(), errors);
      const out = await p.evaluate(async () => {
        begin({ bot: 'savva', side: 'w', base: C.START, clock: newClock(1) }); const g = G, r = {}, c = () => [g.clock.w, g.clock.b];
        await myTurn(g); g.board.onMove(C.find(cur(g), 'e2e4')); await wait(50); await myTurn(g);
        let a = c(); await wait(1000); let b = c(); r.mine = [Math.round(a[0] - b[0]), a[1] - b[1]];
        // Ход соперника: идут только его часы, а время до хода списано с Вас
        g.board.onMove(C.find(cur(g), 'd2d4')); a = c(); await wait(400); b = c(); r.his = [a[0] - b[0], Math.round(a[1] - b[1])];
        await myTurn(g); await wait(200); onAway(); await wait(50); a = c(); await wait(2500); b = c(); r.away = [a[0] - b[0], a[1] - b[1]];
        onReturn(); await wait(500); r.back = Math.round(b[0] - g.clock.w); r.text = document.querySelector('#ck1').className + '|' + document.querySelector('#ck2').className;
        // Время вышло в миг хода: ход не засчитан, партия закончена один раз
        const n = g.moves.length; await myTurn(g); g.clock.w = 0.01; g.at = performance.now() - 50; g.board.onMove(C.find(cur(g), C.uci(C.moves(cur(g))[0]))); r.late = [g.moves.length - n, g.end && g.end.win];
        for (let k = 0; k < 100 && !g.over; k++) await wait(50); const len = g.moves.length; g.board.onMove(C.moves(cur(g))[0]); r.after = g.moves.length - len; r.games = S.games.length;
        return r;
      });
      return { ok: out.mine[0] > 850 && out.mine[0] < 1200 && out.mine[1] === 0 && out.his[0] === 0 && out.his[1] > 250 && out.away[0] === 0 && out.away[1] === 0 && out.back > 300 && out.back < 800 && out.late[0] === 0 && out.late[1] === 'b' && out.after === 0 && out.games === 1, out, errors };
    },
    async 'быстрые запросы и выход'() {
      const errors = [], p = await open(await fresh(), errors);
      const out = await p.evaluate(async () => {
        const r = {};
        for (let k = 0; k < 8; k++) { S.current = null; begin({ bot: 'vera', side: k % 2 ? 'b' : 'w', base: C.START }); await wait(k * 40); if (k % 3 === 0) go('puzzles'); }
        S.current = null; begin({ bot: 'lada', side: 'w', base: C.START }); const g = G;
        for (let k = 0; k < 6; k++) { for (let j = 0; j < 200 && cur(g).t !== 'w'; j++) await wait(30); g.board.onMove(C.moves(cur(g))[k]); await wait(k * 90); DO.undo(); DO.hint(); }
        for (let j = 0; j < 100 && /Считаю/.test(g.say); j++) await wait(50);
        await myTurn(g); r.say = g.say; r.legal = Logic.legal({ ...g, evals: [] }, () => true); r.match = g.evals.length === g.pos.length && (!g.evals[g.moves.length].best || !!C.find(cur(g), g.evals[g.moves.length].best)); r.think = document.querySelector('.think').hidden;
        // Подсказка и сразу сдача: надпись «Считаю» не остаётся
        g.board.onMove(C.find(cur(g), g.evals[g.moves.length].best)); await wait(60); await myTurn(g); DO.threat(); await wait(20); stopGame(g, { win: 'b', why: 'Вы сдались' }); await wait(1500); r.end = g.say;
        // Настройки посреди партии и назад
        closeSheet(); S.current = null; begin({ bot: 'lada', side: 'w', base: C.START }); await myTurn(G); G.board.onMove(C.find(cur(G), 'e2e4')); await wait(50); await myTurn(G); const moves = G.moves.join();
        DO.settings(); DO.stab('themes'); DO.look('theme', 5); const path = [here]; onBack(); path.push(here); r.path = path; r.same = G && G.moves.join() === moves;
        return r;
      });
      return { ok: !/Считаю/.test(out.say) && out.legal && out.match && out.think && /закончена/.test(out.end) && out.same && out.path.join() === 'settings,game', out, errors };
    },
    async 'вдвоём: пять видов поворота'() {
      const errors = [], p = await open(await fresh(), errors), out = await p.evaluate(async () => {
        const r = [];
        for (const faces of [0, 1, 2, 3, 4]) {
          S.set.faces = faces; S.current = null; begin({ bot: 'duo', side: 'w', base: C.START });
          const see = () => [G.flip, document.querySelector('.mid').classList.contains('over'), ...['.bp', '.wp'].map(x => getComputedStyle(document.querySelector('.p ' + x)).transform !== 'none')].map(Number).join('');
          G.board.onMove(C.find(cur(G), 'e2e4')); await wait(900); const black = see(); DO.undo(); await wait(500); const back = see();
          G.board.onMove(C.find(cur(G), 'e2e4')); await wait(100); DO.settings(); onBack(); await wait(400); r.push([black, back, see()].join());
        }
        return r;
      });
      return { ok: out.join(' ') === '0000,0000,0000 0111,0000,0111 0111,0000,0111 1000,0000,1000 0010,0010,0010', out, errors };
    },
    async 'снимки прежних экранов исчезают, контур вкладки едет'() {
      const errors = [], p = await open(await fresh(), errors), out = await p.evaluate(async () => {
        const x = () => document.querySelector('.ears > i').getBoundingClientRect().x, from = x(); DO.mode('duo'); const mid = x(), [ride] = document.querySelector('.ears > i').getAnimations(); await ride?.finished; const to = x();
        for (let k = 0; k < 40; k++) { go(['settings', 'puzzles', 'play', 'lessons', 'reports'][k % 5]); if (k % 4 === 0) await wait(30); }
        DO.settings(); for (let i = 0; i < 16; i++) DO.look('theme', i);
        // Проверки идут разом, и страница рисует медленно: ждём, пока снимки исчезнут, но не дольше пяти секунд
        const during = document.querySelectorAll('.melt').length; for (let k = 0; k < 100 && document.querySelector('.melt'); k++) await wait(50);
        return [!!ride && Math.abs(from - mid) < 2 && mid < to, during > 0, document.querySelectorAll('.melt').length, document.querySelectorAll('#b, #coach').length];
      });
      return { ok: out.join() === 'true,true,0,0', out, errors };
    },
    async 'повторный разбор PGN'() {
      const errors = [], p = await open(await fresh(), errors), out = [];
      for (let k = 0; k < 2; k++) { await p.evaluate(() => DO.import()); await p.fill('#pgn', '[White "O\'Brien"]\n[Black "Ждан"]\n\n1. f3 e5 2. g4 Qh4# 0-1'); await p.click('text=Разобрать'); await p.waitForFunction(() => here === 'report'); out.push(await p.evaluate(() => [S.games.length, S.own.length, S.games[0].white])); }
      await p.evaluate(() => DO.import()); await p.fill('#pgn', '1. e4 Кракозябра'); await p.click('text=Разобрать'); out.push(await p.textContent('#err'), await p.evaluate(() => S.games.length));
      await p.reload(); await p.waitForFunction(() => LESSONS.length); out.push(await p.evaluate(() => S.games.length));
      return { ok: out[0][0] === 1 && out[1][0] === 1 && out[0][1] === out[1][1] && out[0][2] === 'O’Brien' && /Не понимаю/.test(out[2]) && out[3] === 1 && out[4] === 1, out, errors };
    },
    async 'варианты движка разные'() {
      const errors = [], p = await open(await fresh(), errors), out = await p.evaluate(async () => {
        const g = '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5', { moves } = Logic.parsePgn(g); let twice = 0, few = 0, n = 0;
        // Первый поиск после запуска уходит на разогрев: за 15 мс движок успевает посмотреть одну позицию
        await Engine.search({ base: C.START, turn: 'w', movetime: 500 });
        // Движок останавливают посреди глубины, поэтому берём много коротких и разных пауз
        for (let k = 0; k <= moves.length; k++) for (const ms of [15, 40, 90, 170]) { const r = await Engine.search({ base: C.START, moves: moves.slice(0, k), turn: k % 2 ? 'b' : 'w', multipv: 3, movetime: ms }), u = r.lines.map(l => l.uci); n++; twice += new Set(u).size < u.length; few += u.length < 3; }
        return { n, twice, few };
      });
      return { ok: out.twice === 0 && out.few === 0, out, errors };
    },
    async 'обновление с 1.3'() {
      const errors = [], old = { xp: 640, elo: 912, moved: true, hist: [800, 912], days: { '2026-12-25': 40 }, set: { theme: 2, board: 5, pieces: 2, live: false, sound: false, clock: 3 } };
      const p = await open(await fresh({ 'chess.v1': JSON.stringify(old) }), errors), out = await p.evaluate(() => { save(); return [S.xp, S.elo, S.days, S.set, document.documentElement.className]; });
      return { ok: out[0] === 640 && out[3].theme === 0 && out[3].live && !out[3].sound && out[3].clock === 3, out, errors };
    },
  };
  const names = Object.keys(T), res = await Promise.all(names.map(n => T[n]().catch(e => ({ ok: false, crash: e.message.slice(0, 500) }))));
  for (const c of page.context().browser().contexts()) if (c !== page.context()) await c.close();
  // Подробности нужны только там, где что-то не так
  return names.map((n, i) => (res[i].ok && !res[i].errors.length ? `верно: ${n}` : { [n]: res[i] }));
}
