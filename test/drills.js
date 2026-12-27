// Эндшпили и темы (Playwright): ничья засчитывается там, где она цель, советы помещаются, новые темы открываются
async page => {
  const ctx = await page.context().browser().newContext({ viewport: { width: 360, height: 640 } }), p = await ctx.newPage(), errors = [], out = {};
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('http://localhost:8321/app/assets/index.html'); await p.waitForFunction(() => started && PUZ.list.length);
  const end = (id, win, why) => p.evaluate(async ([id, win, why]) => {
    S.current = null; S.games = []; S.xp = 0; Q.today(S).got = Q.quests(Q.day()).map(q => q.id); // задания дня дали бы лишний опыт
    begin({ bot: 'titan', side: 'w', base: DRILLS.find(x => x.id === id).fen, drill: id });
    const g = G; for (let k = 0; k < 200 && (g.busy || !g.evals[0]); k++) await wait(50); play(g, C.uci(C.moves(cur(g))[0])); await wait(100);
    stopGame(g, { win, why });
    for (let k = 0; k < 200 && !(g.over && !sheet.hidden); k++) await wait(50);
    const text = sheet.textContent, xp = S.xp;
    closeSheet(); go('drills');
    return { xp, goal: /Цель достигнута/.test(text), tick: document.querySelector(`[data-do="drill:${id}"]`).innerHTML.includes(ICON.check.match(/ d="[^"]+"/)[0]) };
  }, [id, win, why]);
  out.held = await end('rd', '', 'ничья');
  out.lost = await end('rd', 'b', 'мат');
  out.notWon = await end('qp', '', 'пат');
  out.won = await end('qp', 'w', 'мат');
  await p.waitForTimeout(500); await p.screenshot({ path: 'build/shots/drills.png' });
  out.rows = await p.evaluate(() => [...document.querySelectorAll('[data-do^="drill:"]')].map(x => x.textContent.trim()));
  out.themes = await p.evaluate(async () => {
    const r = {};
    for (const t of ['mateIn4', 'intermezzo', 'interference', 'enPassant']) { go('puzzles'); const b = document.querySelector(`[data-do="solve:theme:${t}"]`); b.click(); await wait(50); r[t] = [b.textContent, here, PUZ.list[P.i][3].includes(PUZ.themes.indexOf(t))]; }
    return r;
  });
  out.tips = await p.evaluate(async () => { const r = []; for (const d of DRILLS) { S.current = null; begin({ bot: 'titan', side: 'w', base: d.fen, drill: d.id }); await wait(60); const c = document.querySelector('#coach'); if (c.scrollHeight > c.clientHeight + 1 || c.querySelector('p').getClientRects()[0].height > 45) r.push(d.id); } return r; });
  await p.evaluate(() => { S.current = null; const d = DRILLS.find(x => x.id === 'rd'); begin({ bot: 'titan', side: 'w', base: d.fen, drill: d.id }); }); await p.waitForTimeout(500);
  await p.screenshot({ path: 'build/shots/drill-game.png' });
  await p.evaluate(() => go('puzzles')); await p.waitForTimeout(500); await p.evaluate(() => { document.querySelector('.themes').scrollIntoView(); });
  await p.screenshot({ path: 'build/shots/drill-themes.png' });
  await ctx.close();
  const good = x => x.xp === 20 && x.tick, bad = x => x.xp === 0 && !x.tick && !x.goal;
  const ok = good(out.held) && out.held.goal && good(out.won) && !out.won.goal && bad(out.lost) && bad(out.notWon) && out.rows.length === 10 && !out.tips.length && Object.values(out.themes).every(x => x[1] === 'puzzle' && x[2]);
  return { errors, ok, out };
}
