// Что игрок видит на доске (Playwright): буквы и цифры, точки ходов, прошлый ход, шах. Шесть тем, четыре набора фигур, три размера экрана.
// Сравнивает снимки, а не разметку: в 1.2 слой доски был в разметке, но стиль чужого окна сжал его, и на экране ничего не было
async page => {
  const errors = [], bad = [], seen = { shots: 0 };
  const run = async (size, looks) => {
    const ctx = await page.context().browser().newContext({ viewport: size, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(() => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', JSON.stringify({ xp: 10, moved: true, set: { lang: 'ru', look: 3, anim: false } })); });
    await p.goto('http://localhost:8321/app/assets/index.html'); await p.waitForFunction(() => started && !document.querySelector('#intro'));
    const box = sq => p.evaluate(sq => { const r = G.board.host.getBoundingClientRect(), s = r.width / 8, [x, y] = G.board.xy(Chess.idx(sq)); return { x: r.x + x * s, y: r.y + y * s, width: s, height: s }; }, sq);
    // Снимок клетки, когда она перестала меняться
    const shot = async sq => {
      const clip = await box(sq);
      for (let was = '', i = 0; i < 40; i++) { const now = (await p.screenshot({ clip })).toString('base64'); seen.shots++; if (now === was) return now; was = now; await p.waitForTimeout(40); }
      return bad.push(sq + ' не успокоилась');
    };
    const set = v => p.evaluate(v => { Object.assign(S.set, v); applySettings(); G.board.draw(); }, v), tap = async sq => { const r = await box(sq); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); };
    for (const [theme, pieces] of looks) for (const side of ['w', 'b']) {
      const at = `${size.width}×${size.height}, тема ${theme}, фигуры ${pieces}, за ${side}: `;
      // Включили и выключили: каждая из клеток обязана измениться
      const differ = async (name, sqs, on, off) => { await on(); const a = []; for (const s of sqs) a.push(await shot(s)); await off(); for (let i = 0; i < sqs.length; i++) if (a[i] === await shot(sqs[i])) bad.push(`${at}${name}, ${sqs[i]} не видно`); };
      const edge = side === 'w' ? ['a1', 'e1', 'a8', 'a4'] : ['h8', 'd8', 'h1', 'h5'], coords = when => differ('буквы и цифры ' + when, edge, () => set({ coords: true }), () => set({ coords: false }));
      await p.evaluate(([theme, pieces]) => { Object.assign(S.set, { theme, pieces, coords: true, hints: true, last: true, chk: true }); applySettings(); }, [theme, pieces]);
      // Вдвоём доска стоит за белых, повёрнутую смотрим в партии с соперником: за чёрных начальная позиция после хода белых
      await p.evaluate(side => { Engine.cancel(); begin({ bot: 'lada', side, base: side === 'w' ? C.START : C.START.replace(' w ', ' b ') }); }, side); await p.waitForTimeout(250);
      const [a, b, c, n, n1, n2] = side === 'w' ? ['e2', 'e3', 'e4', 'g1', 'f3', 'h3'] : ['e7', 'e6', 'e5', 'g8', 'f6', 'h6'], none = () => p.evaluate(() => { G.board.sel = null; G.board.draw(); });
      await coords('в начале'); await set({ coords: true });
      // Шкала перевеса одинакова за белых и за чёрных: класс поворота чужой стиль однажды уже растянул
      const ev = await p.evaluate(() => { S.set.bar = true; G.ver++; drawGame(G); $('#ev').classList.remove('off'); $('#ev').classList.toggle('flip', G.side === 'b'); const e = $('#ev'), r = [e.offsetHeight, getComputedStyle(e).backgroundColor]; S.set.bar = false; drawGame(G); $('#ev').classList.add('off'); return r; });
      if (ev[0] !== 20 || ev[1] !== 'rgba(0, 0, 0, 0)') bad.push(`${at}шкала перевеса ${ev}`);
      await differ('первое касание', [a, b, c], () => tap(a), none);
      await differ('другая фигура', [n, n1, n2], async () => { await tap(a); await tap(n); }, none);
      await coords('после касаний'); await set({ coords: true });
      await p.evaluate(([a, c]) => { G.board.set({ ...G.board.s, last: { from: Chess.idx(a), to: Chess.idx(c) } }); }, [a, c]);
      await differ('прошлый ход', [a, c], () => set({ last: true }), () => set({ last: false }));
      await p.evaluate(() => G.board.set({ ...G.board.s, pos: Chess.parse('4k3/8/8/8/8/8/4q3/4K3 w - - 0 1'), last: null, side: 'w' }));
      await differ('шах', ['e1'], () => set({ chk: true }), () => set({ chk: false }));
    }
    // Слои лежат ровно на доске в задачах и уроках
    for (const go of ['DO.daily()', 'DO.lesson(LESSONS[0].id)']) {
      await p.evaluate(go).catch(e => bad.push(go + ' ' + e.message)); await p.waitForTimeout(500);
      const got = await p.evaluate(() => { const all = [...document.querySelectorAll('.board')].filter(b => !b.closest('.melt')); return { n: all.length, off: all.flatMap(b => { const r = b.getBoundingClientRect(); return [...b.children].filter(c => !c.matches('.fx')).filter(c => { const q = c.getBoundingClientRect(); return ['x', 'y', 'width', 'height'].some(k => Math.abs(q[k] - r[k]) > 1); }).map(c => c.getAttribute('class')); }) }; });
      if (!got.n || got.off.length) bad.push(`${size.width} ${go}: досок ${got.n}, слои не на месте: ${got.off}`);
    }
    await ctx.close();
  };
  const themes = await (async () => { await page.goto('http://localhost:8321/app/assets/index.html'); return page.evaluate(() => Object.keys(Themes.LIST).filter(i => Themes.LIST[i]).map(Number)); })(), all = themes.flatMap(t => [0, 1, 2, 3, 4].map(n => [t, n]));
  const third = Math.ceil(all.length / 3);
  await Promise.all([run({ width: 412, height: 915 }, all.slice(0, third)), run({ width: 360, height: 640 }, all.slice(third, 2 * third)), run({ width: 320, height: 480 }, all.slice(2 * third))]);
  return { errors, themes, looks: all.length, shots: seen.shots, ok: !errors.length && !bad.length, bad };
}
