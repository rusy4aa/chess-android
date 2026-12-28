// Сценка итога партии (Playwright): исходы за обе стороны, время вышло, «Вдвоём», учебный эндшпиль, наборы, темы, узкий экран, без анимаций, быстрый уход посреди сценки
async page => {
  const SHOT = typeof process !== 'undefined' && process.env.SHOT || '';
  const run = async (name, lang, opt = {}, work) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ...opt }), p = await ctx.newPage(), errors = [], out = {};
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(l => { const k = 'chess.v1'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ set: { lang: l, look: 3, bot: 'timur', faces: 4 } })); }, lang);
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    await p.evaluate(() => {
      const e = () => sheet.querySelector('.duel canvas');
      // Сколько точек холста закрашено плотно
      window.ink = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n; };
      window.look = () => ({ kind: e().parentNode.dataset.kind, side: e().parentNode.dataset.side, late: !!e().parentNode.dataset.late, ink: ink(e()), busy: Final.busy(), title: sheet.querySelector('h2').textContent });
      // Партия, которая кончается заданным итогом
      window.end = async (opt, win, why) => { closeSheet(); S.current = null; begin({ bot: 'lada', side: 'w', base: C.START, ...opt }); const g = G; fill(g); g.end = { win, why }; finish(g); while (sheet.hidden || !e()) await wait(10); return g; };
      window.fill = g => g.pos.forEach((_, i) => (g.evals[i] ||= { v: 0 }));
      window.rest = async () => { while (Final.busy()) await wait(30); };
    });
    await work(p, out);
    await ctx.close(); return { name, errors, out };
  };
  const CASES = [['победа белыми', { side: 'w' }, 'w', 'мат', 'w', 'w'], ['победа чёрными', { side: 'b' }, 'b', 'мат', 'w', 'b'], ['поражение белыми', { side: 'w' }, 'b', 'мат', 'l', 'w'], ['поражение чёрными', { side: 'b' }, 'w', 'мат', 'l', 'b'],
    ['ничья белыми', { side: 'w' }, null, 'пат', 'd', 'w'], ['ничья чёрными', { side: 'b' }, null, 'пат', 'd', 'b'], ['время соперника', { side: 'w' }, 'w', 'время вышло', 'w', 'w'], ['своё время', { side: 'b' }, 'w', 'время вышло', 'l', 'b'],
    ['вдвоём белые', { bot: 'duo' }, 'w', 'мат', 'w', 'w'], ['вдвоём чёрные', { bot: 'duo' }, 'b', 'мат', 'w', 'b'], ['вдвоём ничья', { bot: 'duo' }, null, 'пат', 'd', 'w']];
  const all = async (p, out, shot, from = 0, to = 99) => {
    const bad = [];
    for (const [k, opt, win, why, kind, side] of CASES.slice(from, to)) {
      await p.evaluate(a => end(...a).then(() => 0), [opt, win, why]);
      await p.evaluate(() => rest()); const r = await p.evaluate(() => look());
      if (r.kind !== kind || r.side !== side || r.late !== (why === 'время вышло') || r.ink < 1500) bad.push([k, r]);
      if (shot) await (await p.$('.panel')).screenshot({ path: `${shot}-${k}.png` });
    }
    out.bad = bad;
  };
  // Все сочетания итога, набора и темы: последний кадр не пуст и рисуется без ошибок
  const mix = async (p, out, shot) => {
    out.empty = await p.evaluate(async () => {
      const bad = []; S.set.anim = false; applySettings();
      for (const [win, side] of [['w', 'w'], ['b', 'w'], [null, 'w'], ['b', 'b'], ['w', 'b'], [null, 'b']]) {
        await end({ side }, win, win ? 'мат' : 'пат');
        for (const theme of [1, 11, 16, 17, 18, 19, 20, 21, 22]) for (let set = 0; set < 4; set++) { Final.play(sheet, { set, theme }); if (look().ink < 1500 || Final.busy()) bad.push([win, side, theme, set]); }
      }
      S.set.anim = true; applySettings(); return bad;
    });
    if (shot) for (const [win, n] of [['w', 'w'], ['b', 'l'], [null, 'd']]) for (let i = 0; i < 9; i++) {
      await p.evaluate(async ([win, i]) => { S.set.theme = [1, 11, 16, 17, 18, 19, 20, 21, 22][i]; S.set.pieces = i % 4; applySettings(); await end({ side: i % 2 ? 'b' : 'w' }, win && (i % 2 ? C.other(win) : win), win ? 'мат' : 'пат'); await rest(); }, [win, i]);
      await (await p.$('.panel')).screenshot({ path: `${shot}-mix-${n}${i}.png` });
    }
  };
  // Уходы посреди сценки: ни кадров, ни слоёв не остаётся, а тающий снимок окна не пустой
  const leave = async (p, out) => {
    out.leave = await p.evaluate(async () => {
      const bad = [];
      for (const v of ['again', 'home', 'rep', '']) for (const ms of [0, 120, 700, 1300]) {
        S.current = null; await end({ side: 'w', moves: ['e2e4', 'e7e5'] }, 'w', 'мат'); await wait(ms);
        const b = sheet.querySelector(`[data-pick="${v}"]`); if (!b) { bad.push(['нет кнопки', v]); continue; }
        b.click(); const c = document.querySelector('.melt .duel canvas'); if (!c || (ms >= 700 && ink(c) < 500)) bad.push(['снимок', v, ms]);
        // Снимок тает 200 мс. Ждём конца самой анимации, а не часов: на занятом компьютере она начинается позже
        await wait(60); const drawing = Final.busy(); await Promise.all(document.getAnimations().filter(x => x.effect.target?.classList.contains('melt')).map(x => x.finished)); await wait(30);
        if (drawing || !sheet.hidden || document.querySelector('.melt')) bad.push(['осталось', v, ms, drawing, !sheet.hidden, document.querySelector('.melt')?.className]);
      }
      return bad;
    });
    // Учебный эндшпиль и повтор
    out.drill = await p.evaluate(async () => { const d = DRILLS[0]; await end({ bot: 'titan', base: d.fen, drill: d.id }, 'w', 'мат'); await rest(); const r = look(); sheet.querySelector('[data-pick=again]').click(); await wait(300); return { kind: r.kind, again: G.drill === d.id && !Final.busy() && sheet.hidden }; });
  };
  // Трещины «Зевка» ещё на доске, когда открывается итог
  const crack = async (p, out) => {
    out.crack = await p.evaluate(async () => {
      Engine.botMove = async () => new Promise(() => {}); closeSheet(); S.current = null; begin({ bot: 'lada', side: 'w', base: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2' });
      const real = Coach.classify; Coach.classify = () => 'blunder'; const g = G; await myTurn(g); g.board.onMove(C.find(cur(g), 'e1e2')); while (!document.querySelector('.board .crk')) await wait(10); await wait(900); Coach.classify = real;
      const was = document.querySelectorAll('.board .crk').length; fill(g); g.end = { win: 'b', why: 'сдача' }; finish(g); while (sheet.hidden) await wait(10); await rest();
      const r = look(); sheet.querySelector('[data-pick=home]').click(); await wait(300); return { was, kind: r.kind, ink: r.ink > 1500, left: document.querySelectorAll('.crk').length, busy: Final.busy() };
    });
  };
  const frames = async (p, out) => {
    for (const [n, win, why] of [['w', 'w', 'мат'], ['l', 'b', 'мат'], ['d', null, 'пат']]) { await p.evaluate(a => end({ side: 'w' }, ...a).then(() => 0), [win, why]); if (SHOT) for (let i = 0; i < 4; i++) { await p.waitForTimeout(450); await (await p.$('.panel')).screenshot({ path: `${SHOT}-ход-${n}${i}.png` }); } }
  };
  // Окно помещается без прокрутки
  const fit = async (p, out) => {
    out.fit = [];
    for (const [win, why] of [['w', 'мат'], ['b', 'время вышло'], [null, 'пат']]) out.fit.push(await p.evaluate(async a => { await end({ side: 'w', moves: ['e2e4', 'e7e5'] }, ...a); await rest(); const x = sheet.querySelector('.panel'), c = sheet.querySelector('.duel canvas').getBoundingClientRect(), s = sheet.querySelector('.panel').getBoundingClientRect(); return [x.scrollHeight - x.clientHeight, x.scrollWidth - x.clientWidth, Math.round(c.width - s.width)]; }, [win, why]));
    if (SHOT) await p.screenshot({ path: `${SHOT}-узкий.png` });
  };
  return Promise.all([
    run('исходы', 'ru', {}, (p, o) => all(p, o, SHOT, 0, 6)), run('исходы: время и «Вдвоём»', 'ru', {}, (p, o) => all(p, o, SHOT, 6)), run('исходы по-английски', 'en', {}, (p, o) => all(p, o, '', 2, 9)), run('без анимаций', 'ru', { reducedMotion: 'reduce' }, (p, o) => all(p, o)),
    run('наборы и темы', 'ru', {}, (p, o) => mix(p, o, SHOT)), run('уход', 'ru', {}, leave), run('трещины', 'ru', {}, crack), run('кадры', 'ru', {}, frames),
    run('узкий, 130 %', 'ru', { viewport: { width: 320, height: 480 } }, async (p, o) => { await p.addStyleTag({ content: 'html{-webkit-text-size-adjust:130%!important;text-size-adjust:130%!important}' }); await fit(p, o); }), run('узкий, английский', 'en', { viewport: { width: 320, height: 480 } }, fit),
  ]);
}
