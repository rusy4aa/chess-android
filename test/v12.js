// Проверка версии 1.2 в браузере (Playwright). Каждый сценарий в своём чистом контексте, все сразу
async page => {
  const errors = [], shots = 'build/shots/';
  const PGN = '[White "Анна"]\n[Black "Борис"]\n[Result "0-1"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1';
  const open = async (name, seed) => {
    const ctx = await page.context().browser().newContext({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 1.5, acceptDownloads: true });
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(name + ': ' + e.message));
    p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(name + ': ' + m.text()));
    if (seed) await ctx.addInitScript(s => { if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', s); }, JSON.stringify(seed));
    await p.goto('http://localhost:8321/app/assets/index.html');
    await p.addScriptTag({ url: '/test/auto.js' });
    await p.waitForFunction(() => PUZ.list.length && LESSONS.length);
    p.shot = n => p.screenshot({ path: shots + n + '.png' });
    return p;
  };
  const S = {
    // Загрузка партии, отчёт, перенос партий из 1.1, слабые места, свои ошибки, копия
    async games() {
      const p = await open('games'), out = {};
      await p.evaluate(() => DO.import());
      await p.fill('#pgn', '1. e4 e5 2. Ke4');
      await p.click('text=Разобрать');
      out.err = await p.textContent('#err');
      await p.fill('#pgn', PGN);
      await p.shot('import');
      await p.click('text=Разобрать');
      await p.waitForFunction(() => here === 'report', null, { timeout: 30000 });
      await p.shot('report-pgn');
      out.report = await p.evaluate(() => [document.querySelector('.bar h1').textContent, S.games[0].acc, S.own.length]);
      // Делаем из неё три партии «версии 1.1»
      await p.evaluate(() => { const g = S.games[0]; S.games = [0, 1, 2].map(i => { const { white, black, foreign, d, ...x } = structuredClone(g); return { ...x, bot: 'lada', id: g.id - i * 1000 }; }); S.own = []; S.moved = false; delete S.stat; delete S.elo; delete S.hist; localStorage.setItem(KEY, JSON.stringify(S)); });
      await p.reload();
      await p.addScriptTag({ url: '/test/auto.js' });
      await p.waitForFunction(() => PUZ.list.length);
      out.moved = await p.evaluate(() => ({ own: S.own.length, elo: S.elo, d: S.games.map(g => g.d?.kinds), moved: S.moved }));
      await p.evaluate(() => DO.weak());
      await p.shot('weak');
      out.weak = await p.evaluate(() => [...document.querySelectorAll('.fault h3')].map(x => x.textContent));
      await p.evaluate(() => go('puzzles'));
      await p.shot('puzzles');
      await p.evaluate(() => DO.solve('own'));
      await p.shot('own');
      out.own = await p.evaluate(async () => {
        const r = [], n = S.own.length, o = P.own;
        r.push(document.querySelector('#coach').textContent);
        await solveMove(C.find(P.pos, o.was));
        r.push('после ошибки: ' + P.failed, document.querySelector('#coach').textContent);
        await solveMove(C.find(P.pos, o.best));
        r.push(document.querySelector('#coach').textContent, `осталось ${S.own.length} из ${n}`);
        DO.pnext();
        // Движок мог найти в партии всего одну ошибку: тогда очередь уже пуста и открыты «Задачи»
        if (n > 1) await solveMove(C.find(P.pos, P.own.best));
        r.push(`верно сразу: ${S.own.length}`, S.own.length === Math.max(0, n - 2) && (n > 1 || here === 'puzzles') ? 'счёт сошёлся' : 'СБОЙ счёта');
        return r;
      });
      await p.evaluate(() => { go('settings'); });
      const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => DO.backup())]);
      const text = await (async () => { const st = await dl.createReadStream(); let t = ''; for await (const c of st) t += c; return t; })();
      out.backup = await p.evaluate(async t => {
        const before = JSON.stringify(S);
        S = structuredClone(EMPTY); save();
        onFile('мусор'); const bad = document.querySelector('#sheet').hidden;
        onFile(t);
        const ask = document.querySelector('.panel p').textContent;
        document.querySelector('[data-pick="1"]').click();
        const same = Object.keys(EMPTY).filter(k => JSON.stringify(S[k]) !== JSON.stringify(JSON.parse(before)[k]));
        return { bad, ask, different: same, here };
      }, text);
      return out;
    },
    async clock() {
      const p = await open('clock'), out = {};
      await p.evaluate(() => { go('rivals'); DO.look1('knopka'); DO.take(); DO.minutes(3); if (!$('[data-plus]').checked) $('[data-plus]').click(); });
      await p.shot('play');
      await p.evaluate(() => DO.start());
      out.start = await p.evaluate(async () => {
        await myTurn(G); G.board.onMove(C.find(cur(G), 'e2e4')); const w = G.clock.w;
        await myTurn(G); const a = G.clock.w; await wait(1500); const b = G.clock.w;
        const undo = document.querySelector('[data-do=undo]').disabled;
        return { afterFirst: w, ran: Math.round(a - b), undo };
      });
      await p.shot('clock');
      out.resume = await p.evaluate(async () => { const c = G.clock.w; go('puzzles'); const s = S.current.clock.w; DO.resume(); await wait(200); return [Math.round(c - s), Math.round(s - G.clock.w), G.side]; });
      out.flag = await p.evaluate(async () => { G.clock.w = 1500; await wait(700); const low = document.querySelector('#ck2').textContent + document.querySelector('#ck2').className; await wait(1200); const e = G.end; for (let k = 0; k < 100 && !G.over; k++) await wait(50); return { low, e, saved: S.games[0]?.why, cur: S.current }; });
      await p.waitForTimeout(1100);
      out.sheet = await p.textContent('.panel');
      return out;
    },
    async duo() {
      const p = await open('duo'), out = {};
      await p.evaluate(() => { go('play'); DO.mode('duo'); });
      await p.shot('play-duo');
      out.play = await p.evaluate(async () => {
        S.set.clock = 0; DO.start(); const r = [];
        for (const u of ['f2f3', 'e7e5', 'g2g4']) { G.board.onMove(C.find(cur(G), u)); await wait(600); r.push([G.flip, document.querySelector('#coach').textContent]); }
        DO.undo(); r.push([G.flip, G.moves.length]); G.board.onMove(C.find(cur(G), 'g2g4')); await wait(600);
        return r;
      });
      await p.shot('duo');
      out.end = await p.evaluate(async () => { G.board.onMove(C.find(cur(G), 'd8h4')); for (let k = 0; k < 100 && !G.over; k++) await wait(50); for (let k = 0; k < 60 && sheet.hidden; k++) await wait(50); return [document.querySelector('.panel').textContent, S.xp, S.hist.length, S.stat.brilliant]; });
      await p.evaluate(() => { closeSheet(); G.act('rep'); });
      await p.shot('duo-report');
      out.report = await p.evaluate(() => [...document.querySelectorAll('.acc span')].map(x => x.textContent));
      out.agree = await p.evaluate(async () => { closeSheet(); begin({ bot: 'duo', side: 'w', base: C.START }); G.board.onMove(C.find(cur(G), 'e2e4')); await wait(600); DO.draw(); document.querySelector('[data-pick="1"]').click(); for (let k = 0; k < 100 && !G.over; k++) await wait(50); return [S.games[0].win, S.games[0].why]; });
      return out;
    },
    async lines() {
      const p = await open('lines'), out = {};
      await p.evaluate(() => DO.openings());
      await p.shot('openings');
      // Первая линия целиком глазами ученика, остальные так же, но с ускоренным временем
      out.first = await p.evaluate(async () => {
        const run = async (id, i, mistake) => {
          DO.line(id, i); const d = D, texts = [];
          while (D === d && !d.done) {
            for (let k = 0; k < 100 && !d.done && d.pos.t !== d.o.side; k++) await wait(40);
            if (d.done) break;
            texts.push(document.querySelector('#coach').textContent);
            if (mistake) { mistake = false; lineMove(d, C.moves(d.pos).find(m => C.uci(m) !== d.moves[d.k])); }
            lineMove(d, nextMove(d));
          }
          return [texts, document.querySelector('#coach').textContent, S.lines[d.key]];
        };
        window.runLine = run;
        const a = await run('italian', 0);
        return a;
      });
      await p.evaluate(() => DO.line('sicilian', 0));
      await p.waitForTimeout(1900);
      await p.shot('line');
      out.again = [];
      for (const bad of [true, false, false, false]) out.again.push((await p.evaluate(b => runLine('italian', 0, b), bad)).slice(1));
      out.all = await p.evaluate(async () => { const r = []; await Promise.resolve(); for (const o of COURSE) for (let i = 0; i < o.lines.length; i++) { const m = Logic.sanMoves(o.lines[i][1]).moves; let q = C.parse(C.START); for (const u of m) { const t = say(q, C.find(q, u)); if (/undefined|null/.test(t)) r.push(t); q = C.play(q, C.find(q, u)); } } return r; });
      out.back = await p.evaluate(() => { const r = []; for (let k = 0; k < 4; k++) { r.push(here); onBack(); } return r; });
      return out;
    },
    async rating() {
      const p = await open('rating'), out = {};
      out.game = await p.evaluate(async () => {
        begin({ bot: 'mirror', side: 'w', base: C.START }); const g = G;
        await autoplay(); for (let k = 0; k < 60 && sheet.hidden; k++) await wait(50);
        return { foe: g.foe, end: g.end, text: document.querySelector('.panel p').textContent, elo: S.elo, hist: S.hist, medals: Object.keys(S.medals), d: S.games[0].d, stat: S.stat, plies: g.moves.length };
      });
      await p.shot('win');
      await p.evaluate(() => { closeSheet(); go('reports'); });
      await p.shot('reports');
      await p.evaluate(() => DO.medals());
      await p.shot('medals');
      out.help = await p.evaluate(async () => { begin({ bot: 'knopka', side: 'w', base: C.START }); await myTurn(G); await DO.hint(); await wait(300); return G.help; });
      return out;
    },
    // Телефон понарошку: мост Phone, запуск с виджета, файлы
    async phone() {
      const p = await open('phone', { set: { board: 0 } }), out = {};
      await p.evaluate(() => { window.log = []; window.at = ''; window.Phone = { startAt: () => { const a = at; at = ''; return a; }, notifyOk: () => true, theme() {}, schedule() {}, keepOn() {}, test() {}, askNotify() {}, save: (n, t) => log.push(['save', n, JSON.parse(t).kind]), open: () => log.push(['open']), widget: j => { window.fed = JSON.parse(j); } }; feedWidget(); });
      out.feed = await p.evaluate(() => { const k = Object.keys(fed.days), d = fed.days[k[0]]; return [k.length, k[0] === Q.day(), k[29], d.b.length, d.t, d.r, fed.solved]; });
      out.daily = await p.evaluate(() => { onPhone(); const a = here; at = 'daily'; onPhone(); return [a, here, P.run.mode]; });
      out.solved = await p.evaluate(async () => { while (!P.done) { if (P.ready && !P.lock) await solveMove(C.find(P.pos, P.line[P.k])); await wait(50); } return fed.solved === Q.day(); });
      out.files = await p.evaluate(() => { DO.settings(); DO.backup(); DO.restore(); onSaved(true); onFile(null); DO.import(); onFile('\uFEFF1. e4 e5'); return [log, document.querySelector('#pgn').value]; });
      // Виджет: те же контуры, что лежат в res/drawable
      await p.evaluate(async () => {
        const f = {}; for (const c of 'wb') for (const x of 'pnbrqk') { const d = new DOMParser().parseFromString(await (await fetch(`/app/res/drawable/pc_${c}${x}.xml`)).text(), 'text/xml'); f[c + x] = [...d.querySelectorAll('path')].map(e => { const a = k => e.getAttribute('android:' + k); return `<path d="${a('pathData')}" fill="${a('fillColor') || 'none'}" stroke="${a('strokeColor')}" stroke-width="${a('strokeWidth')}" stroke-linejoin="round" stroke-linecap="round"/>`; }).join(''); }
        const d = fed.days[Q.day()], cells = [...d.b].map((x, i) => { const at = d.t === 'b' ? 63 - i : i, X = at % 8, Y = at >> 3; return `<g transform="translate(${X * 100} ${Y * 100})"><rect width="100" height="100" fill="${(X + Y) % 2 ? '#1D2225' : '#35393C'}"/>${x === '.' ? '' : f[(x < 'a' ? 'w' : 'b') + x.toLowerCase()]}</g>`; }).join('');
        view.innerHTML = `<svg viewBox="0 0 800 800" width="400">${cells}</svg>`;
      });
      await p.shot('widget');
      return out;
    },
    async looks() {
      const p = await open('looks'), out = {};
      for (const [b, s, theme] of [[0, 0, 1], [1, 1, 3], [2, 2, 6], [3, 3, 9]]) {
        await p.evaluate(([b, s, t]) => { DO.settings(); DO.stab('themes'); DO.look('theme', t); DO.look('pieces', s); }, [b, s, theme]);
        if (b < 3) await p.shot('settings-' + b);
        await p.evaluate(async () => { go('puzzle', { mode: 'rated' }, 'puzzles'); await wait(900); });
        await p.shot('board-' + b);
      }
      out.saved = await p.evaluate(() => JSON.parse(localStorage.getItem(KEY)).set);
      // Оценка пришла, пока фигура выбрана: выбор не должен сброситься
      out.sel = await p.evaluate(async () => { begin({ bot: 'knopka', side: 'w', base: C.START }); G.board.sel = 52; G.board.draw(); const a = G.evals.length; await myTurn(G); await wait(100); return [a, G.evals.length, G.board.sel]; });
      return out;
    },
  };
  const names = Object.keys(S), res = await Promise.all(names.map(n => S[n]().catch(e => 'СБОЙ ' + e.message.slice(0, 400))));
  for (const c of page.context().browser().contexts()) if (c !== page.context()) await c.close();
  return { errors, ...Object.fromEntries(names.map((n, i) => [n, res[i]])) };
}
