// Ходы партии в отчёте: строка под доской видна сразу, показанный ход посередине, длинная партия листается вбок (Playwright)
async page => {
  const errors = [], START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const run = async (lang, width, height, zoom) => {
    const ctx = await page.context().browser().newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }), p = await ctx.newPage(), out = { lang, width, height };
    p.on('pageerror', e => errors.push(e.message));
    await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify({ moved: true, set: { lang, look: 3, sound: false } }));
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.waitForFunction(() => started && PUZ.list.length && LESSONS.length);
    if (zoom) await p.addStyleTag({ content: `html { -webkit-text-size-adjust: ${zoom}% !important }` });
    // 160 ходов подряд: случайная, но всегда одна и та же партия
    out.n = await p.evaluate(START => {
      let q = C.parse(START), s = 5; const moves = [], evals = [], r = n => (s = (s * 16807) % 2147483647) % n;
      while (moves.length < 160 && !C.result(q)) { const l = C.moves(q), m = l[r(l.length)]; evals.push({ v: r(500) - 250, best: C.uci(l[r(l.length)]), second: 0 }); moves.push(C.uci(m)); q = C.play(q, m); }
      evals.push({ v: 0, best: null }); const g = { id: 1, bot: 'lada', side: 'w', base: START, drill: null, moves, evals, win: 'w', why: 'мат', foe: 900, clock: '', acc: 80 };
      go('report', g, 'reports'); return moves.length;
    }, START);
    await p.waitForTimeout(400);
    const look = () => p.evaluate(() => {
      const box = id => document.querySelector(id).getBoundingClientRect(), m = box('.moves'), on = document.querySelector('.moves .on')?.getBoundingClientRect(), w = box('.walk'), c = box('#coach');
      return { at: R.at, seen: m.top >= box('#b').bottom && m.bottom <= w.top, coach: c.top + 24 <= w.top, on: !on || (on.left >= 0 && on.right <= innerWidth), mid: !!on && Math.abs((on.left + on.right) / 2 - innerWidth / 2) < 2, over: view.scrollWidth > view.clientWidth, line: m.height < 80 };
    });
    const good = (x, at) => x.at === at && x.seen && x.coach && x.on && !x.over && x.line;
    out.end = await look();
    const jump1 = async i => { await p.evaluate(i => jump(i), i); await p.waitForTimeout(900); return look(); };
    out.mid = await jump1(80); out.first = await jump1(1); out.zero = await jump1(0);
    // Касание хода в строке открывает его, страница при этом не едет
    await p.locator('.moves button').nth(3).tap(); await p.waitForTimeout(700); out.tap = { ...await look(), top: await p.evaluate(() => view.scrollTop) };
    out.marks = await p.evaluate(() => [...document.querySelectorAll('.moves button')].every((b, i) => (R.rep.plies[i].cls === 'plain') === (b.querySelector('b').offsetWidth === 0)));
    await p.screenshot({ path: `build/shots/hody-${lang}-${width}-${height}.png` });
    // Партия с хода чёрных: первая клетка пустая
    out.black = await p.evaluate(() => { const base = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'; go('report', { ...R.g, base, moves: ['e7e5', 'g1f3'], evals: [1, 2, 3].map(v => ({ v, best: 'e7e5' })) }, 'reports'); return document.querySelector('.moves').textContent.replace(/\s/g, ''); });
    out.ok = out.n > 100 && good(out.end, out.n) && good(out.mid, 80) && out.mid.mid && good(out.first, 1) && good(out.zero, 0) && good(out.tap, 4) && !out.tap.top && out.marks && out.black.startsWith('1.…e5');
    await ctx.close();
    return out;
  };
  const runs = await Promise.all([run('ru', 360, 780), run('en', 360, 640), run('ru', 320, 568, 130), run('ru', 412, 915)]);
  return { ok: !errors.length && runs.every(r => r.ok), errors, runs };
}
