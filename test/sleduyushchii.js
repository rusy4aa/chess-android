// После победы с рейтингом выбран следующий по силе соперник (Playwright)
async page => {
  const run = async lang => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 360, height: 640 } }), p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify({ xp: 640, elo: 912, moved: true, set: { look: 3, theme: 1, lang } }));
    await p.goto('http://localhost:8321/app/assets/index.html'); await p.waitForFunction(() => started);
    const out = await p.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), bad = [], long = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3', 'f8c5', 'c2c3', 'd7d6', 'e1g1', 'e8g8'], evals = Array.from({ length: 13 }, () => ({ v: 0, best: 'e2e4' }));
      Feel.ending = async () => {}; Engine.analyse = () => new Promise(() => {}); Engine.botMove = () => new Promise(() => {});
      const play = async (bot, win, { chosen = bot, moves = long, ...more } = {}) => {
        S.set.bot = bot; S.current = null; begin({ bot, side: 'w', base: C.START, moves, evals: evals.slice(0, moves.length + 1), ...more });
        const g = G; g.busy = true; S.set.bot = chosen; g.end = { win, why: !win ? 'ничья по согласию' : win === 'w' ? 'чёрные сдались' : 'белые сдались' }; finish(g); await wait(200);
        const panel = sheet.querySelector('.panel'), note = panel?.querySelector('.note')?.textContent || '', over = panel ? panel.scrollHeight - panel.clientHeight : 0;
        closeSheet(); return { bot: S.set.bot, kept: JSON.parse(localStorage.getItem('chess.v1')).set.bot, note, over };
      };
      const is = (name, r, want, note) => { if (r.bot !== want || r.kept !== want || !!r.note !== note || r.over > 0) bad.push([name, r]); };
      for (let i = 0; i < BOTS.length - 1; i++) { const r = await play(BOTS[i].id, 'w'); is('победа ' + BOTS[i].id, r, BOTS[i + 1].id, true); if (!r.note.includes(BOTS[i + 1].name)) bad.push(['имя', r]); }
      is('последний', await play('titan', 'w'), 'titan', false);
      is('двойник', await play('mirror', 'w'), 'mirror', false);
      is('ничья', await play('lada', ''), 'lada', false);
      is('поражение', await play('lada', 'b'), 'lada', false);
      is('с подсказками', await play('lada', 'w', { help: true }), 'lada', true);
      is('меньше пяти ходов', await play('lada', 'w', { moves: long.slice(0, 4) }), 'lada', true);
      is('выбран другой', await play('lada', 'w', { chosen: 'orlan' }), 'orlan', false);
      await play('knopka', 'w'); go('play'); await wait(100);
      const home = document.querySelector('.vs').textContent.replace(/\s+/g, ' ').includes(BOTS[1].name) || document.querySelector('.vs').innerHTML.includes(BOTS[1].name);
      go('rivals'); await wait(100); const trail = document.querySelector('.trek [aria-checked=true]').dataset.do;
      if (!home || trail !== 'look1:timur') bad.push(['экраны', home, trail]);
      return { bad, missing: [...I18N.missing] };
    });
    await ctx.close(); return { lang, errors, ...out };
  };
  const all = await Promise.all([run('ru'), run('en')]);
  return { errors: all.flatMap(x => x.errors), ok: all.every(x => !x.errors.length && !x.bad.length && !x.missing.length), all };
}
