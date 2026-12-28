// Белые и чёрные фигуры рядом с доской и в выборе набора (Playwright): во всех темах и наборах белые заметно светлее чёрных,
// на светлых темах с обводкой, на тёмных без неё, вдвоём у белых белый король, фигуры на доске прежние
async page => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('chess.v1', JSON.stringify({ set: { lang: 'ru', look: 3, theme: 17, pieces: 0 } })));
  await page.goto('http://localhost:8321/app/assets/index.html');
  await page.waitForFunction(() => PUZ.list.length && LESSONS.length);
  const bad = await page.evaluate(() => {
    const bad = [], rgb = c => c.match(/[\d.]+/g).map(Number), lum = c => rgb(c).slice(0, 3).reduce((s, v, i) => s + [0.2126, 0.7152, 0.0722][i] * (v / 255 <= 0.03928 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4), 0);
    const gap = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), need = (ok, what) => { if (!ok) bad.push(what); };
    const box = document.createElement('div');
    document.body.append(box);
    for (const [t, theme] of Object.entries(Themes.LIST)) {
      Themes.apply(+t);
      Pieces.SETS.forEach((_, set) => {
        const pair = Pieces.svg('N', set) + Pieces.svg('n', set);
        box.innerHTML = `<span class="trio">${pair}</span><div class="seat"><span class="mini">${pair}</span><small class="took">${pair}</small></div><div class="board">${pair}</div>`;
        const fill = p => getComputedStyle(p.querySelector('.body')).fill, rim = p => { const s = getComputedStyle(p.querySelector('.rim')); return s.display !== 'none' && rgb(s.stroke)[3] !== 0 ? s.stroke : ''; };
        const [bw] = box.querySelectorAll('.board .wp');
        for (const at of ['.trio', '.mini', '.took']) {
          const w = box.querySelector(`${at} .wp`), b = box.querySelector(`${at} .bp`), name = `${theme[0]} ${set} ${at}`;
          need(lum(fill(w)) > lum(fill(b)) && gap(lum(fill(w)), lum(fill(b))) >= 1.7, `${name}: белую не отличить от чёрной`);
          need(fill(w) === fill(bw), `${name}: белая не того цвета, что на доске`);
          need(theme[7] ? rim(w) === rim(bw) : !rim(w), `${name}: обводка`);
          need(!rim(b), `${name}: обводка у чёрной`);
        }
      });
    }
    box.remove();
    Themes.apply(21);
    document.querySelector('#lang')?.remove();
    begin({ bot: 'duo', side: 'w', base: 'r1b1kb1r/pppp1ppp/8/8/4N3/8/PPPP1PPP/R1BQKB1R w KQkq - 0 1' });
    const seat = n => document.querySelector(`#seat${n}`);
    need(seat(1).querySelector('.mini .bp') && seat(2).querySelector('.mini .wp'), 'вдвоём: короли у имён');
    need(seat(1).querySelector('.took .wp') && seat(2).querySelector('.took .bp'), 'вдвоём: взятые фигуры');
    return bad;
  });
  return { errors, bad };
}
