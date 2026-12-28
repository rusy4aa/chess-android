// Отклик (Playwright): падение короля и итог, пропуск касанием, стук после остановки, задачи и уроки, без анимаций
async page => {
  const run = async (name, opt) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, ...opt }), p = await ctx.newPage(), errors = [], out = {};
    p.on('pageerror', e => errors.push(e.message));
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    await p.evaluate(() => {
      window.log = []; const s = Sound.play, grade = Sound.grade, v = navigator.vibrate;
      Sound.play = (n, a = 0) => { log.push([n, Math.round(a * 1000)]); s(n, a); };
      Sound.grade = (cls, speed, now) => { log.push(['оценка ' + cls, speed]); grade(cls, speed, now); };
      navigator.vibrate = x => { log.push(['вибрация', x]); return true; };
      // Мат в один ход: сколько мс до итога
      window.mate = async tap => {
        S.current = null; log.length = 0;
        begin({ bot: 'lada', side: 'w', base: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1' });
        const g = G; await myTurn(g); const t = performance.now(); g.board.onMove(C.find(cur(g), 'a1a8'));
        while (!g.over) await wait(10);
        if (tap) { await wait(250); document.querySelector('.who').click(); }
        let fell = 0; while (sheet.hidden) { fell ||= !!document.querySelector('.dusk'); await wait(10); }
        const r = { ms: Math.round(performance.now() - t), fell: !!fell, title: sheet.querySelector('h2').textContent, center: sheet.classList.contains('result'), left: await wait(300).then(() => document.querySelectorAll('.dusk').length), log: JSON.stringify(log) };
        closeSheet(); return r;
      };
    });
    out.mate = await p.evaluate(() => mate(false));
    out.tap = await p.evaluate(() => mate(true));
    out.quit = await p.evaluate(async () => { S.current = null; begin({ bot: 'lada', side: 'w', base: C.START }); const g = G; await myTurn(g); g.board.onMove(C.find(cur(g), 'e2e4')); await myTurn(g); log.length = 0; stopGame(g, { win: 'b', why: 'сдача' }); while (sheet.hidden) await wait(10); const r = [sheet.querySelector('h2').textContent, JSON.stringify(log)]; closeSheet(); go('play'); return r; });
    // Шах: сколько импульсов видно и остаётся. Слон, конь, двойной шах за чёрных, ход без шаха, выключенная подсветка шаха
    out.check = await p.evaluate(async () => {
      const r = {};
      for (const [k, fen, u, side, chk] of [['слон', '4k3/5p2/8/8/2B5/8/8/4K3 w - - 0 1', 'c4b5', 'w', true], ['конь', '4k3/8/8/3N4/8/8/8/4K3 w - - 0 1', 'd5c7', 'w', true], ['двойной', '4r1k1/8/8/8/8/4n3/8/4K3 b - - 0 1', 'e3c2', 'b', true], ['нет', '4k3/8/8/8/2B5/8/8/4K3 w - - 0 1', 'c4d3', 'w', true], ['выключен', '4k3/8/8/3N4/8/8/8/4K3 w - - 0 1', 'd5c7', 'w', false]]) {
        S.current = null; S.set.chk = chk; begin({ bot: 'lada', side, base: fen }); const g = G; g.busy = true; play(g, u); await wait(170); const dim = () => { const e = g.board.hl.querySelector('.chk'); return e ? +getComputedStyle(e).opacity : null; }, early = [dim()]; drawGame(g); early.push(dim());
        const seen = document.querySelectorAll('.board > .road').length; await wait(1300); r[k] = [seen, document.querySelectorAll('.road').length, document.querySelectorAll('.hl .chk').length, ...early, dim()];
      }
      S.set.chk = true; go('play'); return r;
    });
    // Важные ходы: есть ли плашка, время до конца анимации, звук. С часами вдвое быстрее
    out.marks = await p.evaluate(async () => {
      const r = { loud: Object.keys(Marks.LOUD).join(' ') }, real = Coach.classify;
      for (const [k, cls, clock] of [['сомнительный', 'dubious', null], ['зевок', 'blunder', null], ['зевок с часами', 'blunder', 8]]) {
        S.current = null; begin({ bot: 'lada', side: 'w', base: C.START, clock: clock && newClock(clock) }); const g = G; await myTurn(g); g.busy = true;
        play(g, 'g2g4'); g.evals[1] = { v: 0, best: null }; log.length = 0; Coach.classify = () => cls; judge(g, 0); Coach.classify = real; drawGame(g);
        const t = performance.now(); while (document.querySelector('.board > .over')) await wait(5);
        r[k] = [Math.round((performance.now() - t) / 100) / 10, JSON.stringify(log)];
      }
      S.current = null; go('play'); return r;
    });
    out.puzzle = await p.evaluate(async () => {
      const r = {}; go('puzzle', { mode: 'rated' }); while (!P?.ready) await wait(20); await wait(300);
      const bad = C.moves(P.pos).find(m => C.uci(m) !== P.line[P.k] && C.result(C.play(P.pos, m))?.why !== 'мат'), at = P.pos;
      log.length = 0; solveMove(bad); await wait(30); r.shake = P.board.piece(bad.to).firstElementChild.getAnimations().length; await wait(700); r.back = P.pos === at && !P.lock; r.wrong = JSON.stringify(log);
      go('puzzle', { mode: 'rated' }); await wait(50); while (!P?.ready) await wait(20); await wait(300); log.length = 0;
      while (!P.done) { solveMove(C.find(P.pos, P.line[P.k])); await wait(60); r.star ||= document.querySelectorAll('.board > .over').length; await wait(600); }
      r.right = JSON.stringify(log); await wait(1000); r.clean = document.querySelectorAll('.fx').length; return r;
    });
    await ctx.close();
    return { name, errors, out };
  };
  return Promise.all([run('обычный', {}), run('без анимаций', { reducedMotion: 'reduce' })]);
}
