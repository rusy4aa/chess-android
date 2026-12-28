// Буквы, цифры, точки ходов и подсветка видны в живой партии (Playwright): все темы и наборы, до касания, при выборе, после снятия выбора, после оценок своего хода и хода соперника
// Смотрит не на разметку, а на экран: снимок доски со слоем .hl и без него должен отличаться там, где стоит каждый знак
async page => {
  const bad = [], errors = [], SETS = [0, 1, 2, 3, 4];
  const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }), p = await ctx.newPage(), lab = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => { const k = 'chess.v1'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ set: { lang: 'ru', look: 3, bot: 'timur', coords: true, hints: true, last: true, faces: 4 } })); });
  await p.goto('http://localhost:8321/app/assets/index.html');
  await p.addScriptTag({ url: '/test/auto.js' });
  await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
  const themes = await p.evaluate(() => {
    window.next = {}; const real = Coach.classify; Coach.classify = a => next[C.uci(a.move)] || real(a);
    return [...new Set(Array.from({ length: 24 }, (_, i) => Themes.near(i)))];
  });
  const shot = async () => { const { x, y, width, height } = await p.locator('#b').boundingBox(); return (await p.screenshot({ clip: { x, y, width, height } })).toString('base64'); };
  // Доля изменённых точек в клетке каждого знака
  const seen = async where => {
    const want = await p.evaluate(() => {
      const h = document.querySelector('#b'), hl = h.querySelector('.hl'), W = h.clientWidth;
      const list = [...hl.querySelectorAll('b')].map(b => [b.textContent, b.classList.contains('cf') ? [parseFloat(b.style.left) / 100 * W, W * .94, W / 8, W * .06] : [0, parseFloat(b.style.top) / 100 * W, W * .04, W * .05]]);
      hl.querySelectorAll('.dot,.hit,.sel,.was').forEach(i => list.push([i.className, [parseFloat(i.style.left) / 100 * W, parseFloat(i.style.top) / 100 * W, W / 8, W / 8]]));
      return { list, W };
    });
    const a = await shot(); await p.evaluate(() => { document.querySelector('#b .hl').style.visibility = 'hidden'; });
    const b = await shot(); await p.evaluate(() => { document.querySelector('#b .hl').style.visibility = ''; });
    const lost = await lab.evaluate(async ([a, b, { list, W }]) => {
      const px = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
      const A = await px(a), B = await px(b), k = A.width / W;
      return list.filter(([, [x, y, w, h]]) => { let n = 0; for (let j = Math.floor(y * k); j < Math.min(A.height, (y + h) * k); j++) for (let i = Math.floor(x * k); i < Math.min(A.width, (x + w) * k); i++) { const o = (j * A.width + i) * 4; if (Math.abs(A.data[o] - B.data[o]) + Math.abs(A.data[o + 1] - B.data[o + 1]) + Math.abs(A.data[o + 2] - B.data[o + 2]) > 30) n++; } return n < 6; }).map(x => x[0]);
    }, [a, b, want]);
    steps++; if (want.list.length < 16) bad.push([where, 'знаков в слое', want.list.length]); if (lost.length) bad.push([where, 'не видно', lost.join(' ')]);
  };
  let steps = 0;
  const tap = async sq => { const r = await p.locator('#b').boundingBox(); await p.mouse.click(r.x + ('abcdefgh'.indexOf(sq[0]) + .5) * r.width / 8, r.y + (8.5 - sq[1]) * r.height / 8); };
  const PAIR = [['best', 'mistake'], ['great', 'blunder'], ['mistake', 'best'], ['blunder', 'great'], ['forced', 'dubious'], ['brilliant', 'book']];
  for (const t of themes) for (const s of SETS) {
    const [mine, his] = PAIR[(t + s) % PAIR.length], at = `тема ${t}, набор ${s}`;
    await p.evaluate(([t, s, mine, his]) => {
      closeSheet(); S.set.theme = t; S.set.pieces = s; S.current = null; next = { f1b5: mine, a7a6: his };
      window.free = null; const gate = new Promise(r => { window.free = r; }); Engine.botMove = async () => { await gate; return 'a7a6'; };
      applySettings(); begin({ bot: 'lada', side: 'w', base: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 2' });
    }, [t, s, mine, his]);
    await p.evaluate(() => myTurn(G)); await p.waitForFunction(() => !document.querySelector('.melt')); await p.waitForTimeout(250);
    await seen(at + ', начало');
    await tap('f1'); await p.waitForTimeout(350); await seen(at + ', выбран слон');
    await tap('f1'); await p.waitForTimeout(350); await seen(at + ', выбор снят');
    await tap('f1'); await p.waitForTimeout(80); await tap('b5'); await p.waitForFunction(() => G.cls[0]); await p.evaluate(() => wait(Marks.left(G.board) + 500)); await seen(`${at}, мой ход «${mine}»`);
    await p.evaluate(async () => { free(); while (G.moves.length < 2 || !G.cls[1]) await wait(20); await wait(Marks.left(G.board) + 500); }); await seen(`${at}, ход соперника «${his}»`);
    await tap('b1'); await p.waitForTimeout(350); await seen(`${at}, выбран конь после «${his}»`);
    await tap('b1'); await p.waitForTimeout(350); await seen(`${at}, выбор снят после «${his}»`);
  }
  await ctx.close();
  return { errors, themes: themes.length, steps, bad: bad.length, first: bad.slice(0, 12) };
}
