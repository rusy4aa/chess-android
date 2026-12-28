// Отчёт: оценка видна у каждого хода, на графике точки цвета оценки, отличные ходы есть в ключевых моментах (Playwright)
async page => {
  const errors = [], PGN = '[White "Морфи"]\n[Black "Герцог"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0';
  const run = async (width, theme) => {
    const ctx = await page.context().browser().newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    await p.evaluate(t => { S.set.theme = t; applySettings(); DO.import(); }, theme);
    await p.fill('#pgn', PGN);
    await p.click('text=Разобрать');
    await p.waitForFunction(() => here === 'report', null, { timeout: 60000 });
    const shot = n => p.screenshot({ path: `build/shots/report-${width}-${theme}-${n}.png` });
    await p.evaluate(() => { const k = R.rep.plies.findIndex(x => x.cls === 'brilliant'); jump(k < 0 ? 31 : k + 1, true); document.querySelector('#coach').scrollIntoView(); });
    await p.waitForTimeout(700); await shot('game');
    const out = await p.evaluate(() => {
      const cls = R.rep.plies.map(x => x.cls), rgb = c => { const e = document.createElement('i'); e.style.color = c; document.body.append(e); const v = getComputedStyle(e).color; e.remove(); return v; };
      const cells = [...document.querySelectorAll('.moves button')], dots = [...document.querySelectorAll('.graph i')], box = document.querySelector('.moves').getBoundingClientRect();
      const marked = cls.filter(c => !plainMove(c));
      return {
        cls: cls.join(' '),
        list: cells.length === cls.length && cells.every((b, i) => !b.querySelector('b').innerHTML.trim() === (cls[i] === 'plain') && b.querySelector('b').classList.contains('plain') === plainMove(cls[i])),
        graph: dots.length === marked.length && dots.every(d => getComputedStyle(d).backgroundColor === rgb(Coach.CLASSES[d.className.slice(2)].color)),
        over: box.right > innerWidth + 1 || document.documentElement.scrollWidth > innerWidth || cells.some(b => b.scrollWidth > b.clientWidth),
      };
    });
    // Длинная партия с кучей ошибок не должна вытеснить бриллиант
    out.key = await p.evaluate(() => {
      const real = Coach.review;
      Coach.review = (...a) => { const r = real(...a); r.plies.forEach((x, i) => { x.cls = i === 30 ? 'brilliant' : 'blunder'; x.loss = i === 30 ? 0 : 40; }); return r; };
      go('report', R.g, 'reports');
      Coach.review = real;
      return document.querySelectorAll('#r-sum .list .k-brilliant').length === 1 && document.querySelectorAll('#r-sum .list button').length === 8;
    });
    await p.evaluate(() => { go('report', R.g, 'reports'); DO.rtab('sum'); }); await p.waitForTimeout(300); await shot('sum');
    await ctx.close();
    return { width, theme, ...out };
  };
  return { errors, runs: await Promise.all([run(390, 1), run(320, 16), run(360, 18)]) };
}
