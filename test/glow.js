// Свечение клетки после «Бриллианта» и «Сильного» (Playwright): загорается, держится до ответа соперника и гаснет, переживает поворот доски и возврат в партию,
// уходит при отмене хода, не закрывает буквы и отметку взятия, не остаётся после ответа посреди анимации, часы, отчёт, край доски, узкий экран, без анимаций
async page => {
  const SHOT = typeof process !== 'undefined' && process.env.SHOT || '';
  const N = '6k1/5ppp/8/8/3N4/8/5PPP/6K1 w - - 0 1', CAP = '6k1/5ppp/8/2b5/8/1P6/N4PPP/6K1 w - - 0 1';
  const run = async (name, opt, work, look = 3) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...opt }), p = await ctx.newPage(), errors = [], out = {};
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => { const k = 'chess.v1'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ set: { lang: 'ru', look: 3, bot: 'timur', coords: true, hints: true, last: true, faces: 4 } })); });
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    await p.evaluate(() => {
      const real = Coach.classify; window.next = {}; Coach.classify = a => next[C.uci(a.move)] || 'good';
      // Цвет точки слоя в клетке, в долях клетки от её угла: [r, g, b, a]
      window.dot = (sq, dx = .12, dy = .5) => { const e = document.querySelector('.board > .fx:not(.over)'); if (!e) return null; const b = G.board.host, r = b.getBoundingClientRect(), q = e.getBoundingClientRect(), [x, y] = G.board.xy(C.idx(sq)), S = r.width / 8, k = e.width / q.width; return [...e.getContext('2d').getImageData((r.left + (x + dx) * S - q.left) * k, (r.top + (y + dy) * S - q.top) * k, 1, 1).data]; };
      window.see = (to, from) => { const e = document.querySelector('.board > .lit'); return { n: document.querySelectorAll('.board > .fx').length, lit: !!e, gone: !!e?.classList.contains('gone'), under: e ? e.nextElementSibling === G.board.hl : null, to: dot(to)?.join(), from: from && dot(from)?.join() }; };
      window.game = async (base, u, cls, ans, his = 'good', clock = null) => {
        closeSheet(); S.current = null; next = { [u]: cls, [ans]: his }; let free; const gate = new Promise(r => { free = r; }); window.free = free;
        Engine.botMove = async () => { await gate; return ans; };
        begin({ bot: 'lada', side: 'w', base, clock }); const g = G; await myTurn(g); g.board.onMove(C.find(cur(g), u)); while (!g.cls[0]) await wait(5); window.t0 = performance.now();
      };
      window.rest = () => wait(calm.matches ? 2700 : Marks.left(G.board) + 450);
      window.reply = async () => { const n = G.moves.length; free(); while (G.moves.length === n) await new Promise(requestAnimationFrame); };
    });
    await work(p, out); await ctx.close(); return { name, errors, out };
  };
  const live = async (p, out, shot) => {
    for (const cls of ['brilliant', 'great']) {
      const r = out[cls] = {};
      await p.evaluate(a => game(...a), [N, 'd4c6', cls, 'g8f8']);
      r.start = await p.evaluate(async () => { await wait(150); return see('c6'); });
      r.rest = await p.evaluate(async () => { await rest(); return see('c6', 'd4'); }); if (shot) await p.screenshot({ path: `${shot}-${cls}.png` });
      r.kept = await p.evaluate(async () => { await wait(1500); G.board.draw(); return see('c6', 'd4'); });
      r.turned = await p.evaluate(async () => { DO.turn(); await wait(80); const s = see('c6', 'd4'); DO.turn(); await wait(80); return s; });
      r.answer = await p.evaluate(async () => { await reply(); return see('c6'); });
      r.after = await p.evaluate(async () => { await wait(450); return see('c6'); });
      // Отмена хода и уход с экрана
      r.undo = await p.evaluate(async a => { await game(...a); await rest(); DO.undo(); await wait(60); return see('c6').n; }, [N, 'd4c6', cls, 'g8f8']);
      // Оценки остальных ходов по-прежнему гаснут сами
      r.best = await p.evaluate(async a => { await game(...a); await rest(); await wait(400); return see('c6').n; }, [N, 'd4c6', 'best', 'g8f8']);
      // Сильный ход соперника горит, пока мы не сходим
      r.his = await p.evaluate(async a => { await game(...a); await rest(); await reply(); while (!G.cls[1]) await wait(5); await rest(); const s = see('f8'); await myTurn(G); G.board.onMove(C.find(cur(G), 'g2g3')); await wait(400); return [s, see('f8').n]; }, [N, 'd4c6', 'good', 'g8f8', cls]);
      // Ходим, не дождавшись конца чужой анимации
      r.fast = await p.evaluate(async a => { await game(...a); await rest(); await reply(); while (!G.cls[1]) await wait(5); await wait(120); G.board.onMove(C.find(cur(G), 'g2g3')); await wait(4500); return see('f8').n; }, [N, 'd4c6', 'good', 'g8f8', cls]);
    }
  };
  const rest = async (p, out) => {
    // Сколько клетка горит до ответа, если соперник готов сразу
    out.time = await p.evaluate(async N => { const r = {}; for (const cls of ['brilliant', 'great']) for (const clock of [0, 1]) { await game(N, 'd4c6', cls, 'g8f8', 'good', clock ? newClock(1) : null); free(); let on = 0; while (G.moves.length < 2) { if (!on && document.querySelector('.board > .lit')) on = performance.now(); await new Promise(requestAnimationFrame); } r[cls + (clock ? ' с часами' : '')] = Math.round(performance.now() - on); } return r; }, N);
    // Отметка взятия над светящейся клеткой, буквы и цифры видны
    out.hit = await p.evaluate(async a => { await game(...a); await rest(); await reply(); while (!G.cls[1]) await wait(5); await rest(); G.board.sel = C.idx('a2'); G.board.draw(); const h = G.board.hl.querySelector('.hit'), l = document.querySelector('.board > .lit'); return [!!h, !!l, !!(h && l && l.compareDocumentPosition(h) & 4)]; }, [CAP, 'h2h3', 'good', 'c5b4', 'brilliant']);
    // Отчёт: горит на своём ходу, на следующем нет
    out.report = await p.evaluate(async () => {
      const u = 'a2a3 h7h6 h2h3 a7a6'.split(' ');
      go('report', { id: 1, bot: 'lada', side: 'w', base: C.START, moves: u, evals: Array(5).fill({ v: 0, best: null }), win: 'w', why: 'сдача', acc: 90, foe: 900 }, 'reports'); await wait(400); DO.rtab('game'); const r = []; ['great', 'good', 'brilliant', 'good'].forEach((c, i) => { R.rep.plies[i].cls = c; });
      DO.step('first'); await wait(200); for (let k = 0; k < 4; k++) { DO.step('next'); await wait(4300); r.push([R.rep.plies[R.at - 1].cls, document.querySelectorAll('.board > .lit').length, document.querySelectorAll('.board > .fx').length]); } go('play'); await wait(400); return r;
    });
    // Возврат в сохранённую партию
    await p.evaluate(a => game(...a), [N, 'd4c6', 'great', 'g8f8']); await p.evaluate(() => rest());
    out.back = await p.evaluate(async () => { go('play'); await wait(400); DO.resume(); await wait(5000); return [view.className, document.querySelectorAll('.board > .lit').length]; });
  };
  // Буквы и цифры на светящихся клетках: снимок доски со слоем .hl и без него отличается в углу клетки
  const letters = async (p, out) => {
    const lab = await p.context().newPage(), low = []; let n = 0;
    await p.evaluate(a => game(...a), [N, 'd4c6', 'good', 'g8f8']); await p.evaluate(() => rest());
    for (const t of [1, 11, 16, 17, 18, 19, 20, 21, 22]) for (const cls of ['brilliant', 'great']) for (const [from, to] of [['a4', 'b1'], ['a5', 'c1'], ['b1', 'a4'], ['c1', 'a5']]) for (const at of [from, to]) {
      await p.evaluate(([t, cls, from, to]) => { S.set.theme = t; applySettings(); Marks.stop(G.board); const pos = { ...C.parse('6k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1') }, m = { from: C.idx(from), to: C.idx(to), piece: 'N' }; pos.b = pos.b.slice(); pos.b[m.to] = 'N'; G.board.set({ pos, flip: false, last: m, badges: [{ sq: m.to, cls, ply: 0 }] }); }, [t, cls, from, to]);
      const { x, y, width } = await p.locator('#b').boundingBox(), S = width / 8, X = x + 'abcdefgh'.indexOf(at[0]) * S, Y = y + (8 - at[1]) * S, clip = at[0] === 'a' ? { x: X, y: Y, width: S * .3, height: S * .4 } : { x: X + S * .7, y: Y + S * .6, width: S * .3, height: S * .4 };
      const shot = async v => { await p.evaluate(v => document.querySelectorAll('#b .hl b').forEach(e => { e.style.visibility = v; }), v); return (await p.screenshot({ clip })).toString('base64'); };
      const a = await shot(''), b = await shot('hidden'); await shot('');
      // Наибольший контраст буквы с клеткой
      const c = await lab.evaluate(async z => { const [A, B] = await Promise.all(z.map(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; })); const L = (d, i) => [.2126, .7152, .0722].reduce((s, k, j) => { const v = d[i + j] / 255; return s + k * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0); let m = 1; for (let i = 0; i < A.length; i += 4) { const p = L(A, i), q = L(B, i); m = Math.max(m, (Math.max(p, q) + .05) / (Math.min(p, q) + .05)); } return Math.round(m * 100) / 100; }, [a, b]);
      n++; if (c < 2.5) low.push([t, cls, at, at === from ? 'откуда' : 'куда', c]);
    }
    out.letters = [n, low];
  };
  const all = [['обычный', {}, (p, o) => live(p, o, SHOT)], ['узкий', { viewport: { width: 320, height: 480 } }, (p, o) => live(p, o, SHOT && SHOT + '-320')], ['без анимаций', { reducedMotion: 'reduce' }, (p, o) => live(p, o)], ['время, взятие, отчёт', {}, rest], ['буквы', {}, letters]];
  return Promise.all(all.map(a => run(...a)));
}
