// Первый соперник и стороны доски (Playwright): новичку предложен Лёва Без Щита, у игравших выбор прежний, показательные шаги уроков не переворачивают доску
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', errors = [], out = {};
  const boot = async state => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 412, height: 860 } }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    if (state) await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', JSON.stringify(s)); }, state);
    await p.goto(URL); await p.waitForFunction(() => started);
    return [ctx, p];
  };
  const bot = async state => { const [ctx, p] = await boot(state), id = await p.evaluate(() => S.set.bot); await ctx.close(); return id; };
  // Буквы и цифры на доске сразу есть только у новых игроков
  const letters = async state => { const [ctx, p] = await boot(state), on = await p.evaluate(() => S.set.coords); await ctx.close(); return on; };
  out.coords = [await letters(null), await letters({ xp: 640, moved: true, set: { look: 3 } }), await letters({ xp: 640, moved: true, set: { look: 3, coords: false } }), await letters({ xp: 640, moved: true, set: { look: 3, coords: true } })].join();
  out.fresh = await bot(null);
  out.kept = await bot({ xp: 640, moved: true, set: { look: 3, bot: 'lada' } });
  out.noField = await bot({ xp: 640, moved: true, set: { look: 3 } });
  out.noSet = await bot({ xp: 640, moved: true });
  const [ctx, p] = await boot(null);
  out.turned = await p.evaluate(async () => {
    const list = await (await fetch('lessons.json')).json(), bad = [];
    for (const l of list) {
      go('lesson', l);
      l.steps.forEach((s, i) => {
        lessonStep(i);
        const task = l.steps.slice(i).find(x => x.line), want = C.parse((task || s).fen).t;
        if (L.side !== want || (s.line && L.side !== L.pos.t)) bad.push(`${l.id} ${i + 1}`);
      });
    }
    return bad;
  });
  out.say = await p.evaluate(() => DRILLS.map(d => { S.current = null; begin({ bot: 'titan', side: 'w', base: d.fen, drill: d.id }); return G.say === d.tip; }));
  out.copy = await p.evaluate(() => { const c = structuredClone(EMPTY); delete c.set.bot; delete c.set.coords; const { set } = Logic.unpack(Logic.pack(c), OLD, id => !!botBy(id)); return `${set.bot} ${set.coords}`; });
  await ctx.close();
  const ok = out.fresh === 'timur' && out.kept === 'lada' && out.noField === 'lada' && out.noSet === 'lada' && out.copy === 'lada false' && out.coords === 'true,false,false,true' && !out.turned.length && out.say.every(Boolean);
  return { errors, ok, out };
}
