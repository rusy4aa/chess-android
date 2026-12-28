// Трещины на фигуре (Playwright): появились, держатся до ответа соперника, срослись или ушли с доски вместе с фигурой, отмена хода, поворот доски, все наборы, оба языка
async page => {
  const SHOT = typeof process !== 'undefined' && process.env.SHOT || '';
  const run = async (name, lang, opt = {}, shot) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...opt }), p = await ctx.newPage(), errors = [], out = {};
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(l => { const k = 'chess.v1'; if (!localStorage.getItem(k + l)) { localStorage.setItem(k + l, 1); localStorage.setItem(k, JSON.stringify({ set: { lang: l, look: 3, bot: 'timur', coords: true, faces: 4 } })); } }, lang);
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    await p.evaluate(() => {
      window.see = () => ({ crk: document.querySelectorAll('.board .p .crk').length, sq: document.querySelector('.board .p .crk')?.parentNode.dataset.i, still: !!document.querySelector('.crk.still'), heal: !!document.querySelector('.crk.heal'), eaten: !!document.querySelector('.eaten .crk'), fx: document.querySelectorAll('.board > .fx').length, badge: document.querySelectorAll('.board .badge').length });
      const real = Coach.classify; window.next = [];
      Coach.classify = a => { const k = next.find(x => x[0] === C.uci(a.move)); return k ? k[1] : 'good'; };
      window.game = async (base, u, cls, answer) => {
        S.current = null; next = [[u, cls]]; let let_go; window.free = new Promise(r => let_go = r); window.let_go = let_go;
        Engine.botMove = async () => { await free; return answer; };
        begin({ bot: 'lada', side: 'w', base }); const g = G; await myTurn(g); g.board.onMove(C.find(cur(g), u));
        while (!g.cls[0]) await wait(5); window.t0 = performance.now();
      };
      window.at = ms => wait(Math.max(0, ms - (performance.now() - t0)));
    });
    const N = 'rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', Q = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3', K = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    for (const [k, fen, u, cls, ans] of [['зевок, не взяли', N, 'f3e5', 'blunder', 'g8f6'], ['зевок, взяли', Q, 'h5f7', 'blunder', 'e8f7'], ['ошибка', K, 'e1e2', 'mistake', 'b8c6']]) {
      await p.evaluate(a => game(...a), [fen, u, cls, ans]);
      const r = out[k] = {};
      await p.evaluate(() => at(1100)); if (shot) await p.screenshot({ path: `${shot}-${k}-1.png` }); r.now = await p.evaluate(() => see());
      await p.evaluate(() => at(3200)); if (shot) await p.screenshot({ path: `${shot}-${k}-2.png` }); r.kept = await p.evaluate(() => see());
      if (k === 'ошибка') { r.turned = await p.evaluate(async () => { DO.turn(); await wait(50); const s = see(); DO.turn(); await wait(50); return s; }); }
      r.answer = await p.evaluate(async () => { const n = G.moves.length; let_go(); while (G.moves.length === n) await new Promise(requestAnimationFrame); await wait(30); return see(); });
      await p.evaluate(() => wait(700)); r.after = await p.evaluate(() => see());
      r.undo = await p.evaluate(async () => { DO.undo(); await wait(500); return see(); });
    }
    // До трещин фигура своего цвета: переход от цвета темы к color-mix в новых Chromium давал ярко-жёлтый
    out.paint = await p.evaluate(async ([fen, u]) => { await game(fen, u, 'blunder', 'g8f6'); const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), e = document.querySelector('.crk .shard .body'); c.fillStyle = getComputedStyle(e).fill; c.fillRect(0, 0, 1, 1); let_go(); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).join(); }, [N, 'f3e5']);
    // Все наборы и все фигуры: рисунок после трещин возвращается прежним
    out.sets = await p.evaluate(async () => {
      let bad = 0; const box = document.createElement('div'); box.className = 'board'; box.style.width = '360px'; document.querySelector('.view').append(box);
      const b = new Board(box, () => {});
      for (const cls of ['mistake', 'blunder']) for (let k = 0; k < Pieces.SETS.length; k++) for (const x of 'pnbrqkPNBRQK') {
        Pieces.use(k); const pos = C.parse('8/8/8/8/8/8/8/8 w - - 0 1'); pos.b[35] = x; const m = { from: 43, to: 35, piece: x }; b.set({ pos, last: m, badges: [] });
        const svg = b.piece(35).firstElementChild, was = svg.outerHTML; Marks.play(b, m, cls, { stay: true }); if (!svg.classList.contains('crk')) bad++;
        const nxt = C.parse('8/8/8/8/8/8/8/8 w - - 0 1'); nxt.b[35] = x; nxt.b[0] = 'k'; b.set({ pos: nxt, last: { from: 1, to: 0 }, badges: [] }); await wait(5);
        const heal = b.piece(35).firstElementChild; if (!document.documentElement.classList.contains('calm') && !heal.classList.contains('heal')) bad++;
        await wait(460); const now = heal.outerHTML.replace(/ style="[^"]*"/, ''); if (now !== was) bad++;
      }
      Pieces.use(0); box.remove(); return bad;
    });
    await ctx.close(); return { name, errors, out };
  };
  return Promise.all([run('обычный', 'ru', {}, SHOT), run('английский', 'en', {}, SHOT && SHOT + '-en'), run('без анимаций', 'ru', { reducedMotion: 'reduce' })]);
}
