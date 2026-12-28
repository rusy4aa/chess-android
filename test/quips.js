// Реплики соперника (Playwright): облачко на своём месте, доску и часы не трогает, где надо молчит
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', A = ['e2e4', 'e7e5', 'g1f3', 'b8c6'];
  const run = async (width, height, zoom, lang, theme) => {
    const ctx = await page.context().browser().newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    // Запись из прежней версии: ни heard, ни настройки реплик в ней нет
    await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify({ xp: 640, elo: 912, moved: true, set: { look: 3, theme, lang } }));
    await p.goto(URL); await p.waitForFunction(() => started);
    await p.addStyleTag({ content: `html { -webkit-text-size-adjust: ${zoom}% !important; }` });
    const out = await p.evaluate(async A => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), bad = [], ok = (name, x) => { if (!x) bad.push(name); }, rect = s => { const r = $(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); };
      ok('настройка включена', S.set.quips === true); ok('память есть', JSON.stringify(S.heard) === '{}');
      Engine.analyse = () => new Promise(() => {}); Engine.botMove = () => new Promise(() => {});
      for (const turned of [false, true]) for (const clock of [null, newClock(5)]) for (const bot in Quips.TEXT) {
        S.current = null; begin({ bot, side: 'w', base: C.START, moves: A, clock }); if (turned) { Quips.show('Хм'); DO.turn(); ok('поворот убирает облачко', !$('.quip')); } await wait(0);
        const was = [rect('.arena'), rect('.side'), rect('#coach')].join('|');
        for (const kind in Quips.TEXT[bot]) for (const t of Quips.TEXT[bot][kind]) {
          Quips.show(t);
          const e = $('.quip'); e.style.animation = 'none';
          const q = e.getBoundingClientRect(), a = $('.arena').getBoundingClientRect(), c = $(turned ? '#ck2' : '#ck1'), edge = clock ? c.getBoundingClientRect().left : innerWidth;
          if ($('.quoted .seat').id !== (turned ? 'seat2' : 'seat1')) bad.push('не у соперника: ' + t);
          if ((turned ? q.top < a.bottom - 0.5 || q.bottom > $('#coach').getBoundingClientRect().top + 0.5 : q.bottom > a.top + 0.5) || q.top < -0.5 || q.right > edge || e.scrollWidth > e.clientWidth + 1) bad.push(`${bot}: ${t}`);
          if ([rect('.arena'), rect('.side'), rect('#coach')].join('|') !== was) bad.push('сдвиг: ' + t);
        }
        Quips.hide(); ok('имя вернулось', !$('.quip') && !$('.quoted'));
      }
      // Настоящий путь: ход, оценка, реплика
      const say = async ({ cls = 'brilliant', live = true, on = true, clock = null, ...more }) => {
        S.set.live = live; S.set.quips = on; S.current = null; S.heard = {};
        const old = Coach.classify, time = Marks.time; Coach.classify = () => cls; Marks.time = () => 0; Math.random = () => 0.1;
        begin({ bot: 'lada', side: 'w', base: C.START, moves: A, clock, ...more }); const g = G; g.busy = true; g.evals = A.concat(0).map(() => ({ v: 20, best: 'f1c4' }));
        push(g, 'f1c4'); g.evals.push({ v: 20, best: 'f8c5' }); judge(g, 4); await wait(60);
        const t = $('.quip')?.textContent || ''; Coach.classify = old; Marks.time = time; Quips.hide(); return t;
      };
      ok('бриллиант', await say({})); ok('ошибка с оценками', await say({ cls: 'blunder' }));
      ok('ошибка без оценок', !await say({ cls: 'blunder', live: false })); ok('выключено', !await say({ on: false }));
      ok('мало времени', !await say({ clock: { ...newClock(5), w: 9000 } })); ok('вдвоём', !await say({ bot: 'duo' })); ok('эндшпиль', !await say({ drill: 'x' }));
      ok('память пишется', await say({}) && Object.keys(S.heard).join() === 'lada.brilliant');
      S.set.quips = true;
      // Итог: последнее слово помещается, окно не прокручивается
      const evals = Array.from({ length: 13 }, () => ({ v: 0, best: 'e2e4' })), long = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'd2d3', 'f8c5', 'c2c3', 'd7d6', 'e1g1', 'e8g8'];
      const res = [];
      for (const win of ['w', 'b']) { S.current = null; Feel.ending = async () => {}; begin({ bot: 'vera', side: 'w', base: C.START, moves: long, evals }); const g = G; g.busy = true; g.end = { win, why: win === 'w' ? 'чёрные сдались' : 'белые сдались' }; finish(g); await wait(450); const w = $('.lastword'), n = sheet.querySelector('.panel'); res.push([w && getComputedStyle(w).display, w?.textContent, n.scrollHeight - n.clientHeight]); ok('слово в итоге', w); if (w && w.scrollWidth > w.clientWidth + 1) bad.push('итог широк'); closeSheet(); }
      return { bad: [...new Set(bad)].slice(0, 12), res, missing: [...I18N.missing] };
    }, A);
    await ctx.close();
    return { size: [width, height, zoom, lang].join(' '), errors, ...out };
  };
  const all = await Promise.all([run(360, 640, 100, 'ru', 1), run(360, 640, 130, 'en', 16), run(360, 800, 130, 'ru', 18), run(360, 800, 100, 'en', 17), run(320, 568, 100, 'ru', 19)]);
  return { errors: all.flatMap(x => x.errors), ok: all.every(x => !x.errors.length && !x.bad.length && !x.missing.length), all };
}
