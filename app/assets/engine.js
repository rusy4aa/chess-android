// Обёртка над Stockfish: одна очередь, один поиск за раз.
(function (root) {
  const C = root.Chess;
  let worker, onLine, onCrash, chain = Promise.resolve(), ready, epoch = 0;
  const HANG = 20000; // самый долгий поиск длится пару секунд, дольше ждать нечего

  function start() {
    // Файлы передаём воркеру через blob: так движок грузится одинаково в приложении и в браузере
    if (ready) return ready;
    const urls = [];
    let timer;
    ready = Promise.all(['js', 'wasm'].map(async ext => {
      const r = await fetch('stockfish-19-lite-single.' + ext);
      return new Blob([await r.arrayBuffer()], { type: ext === 'js' ? 'text/javascript' : 'application/wasm' });
    })).then(files => new Promise((ok, fail) => {
      for (const f of files) urls.push(URL.createObjectURL(f));
      const w = worker = new Worker(urls[0] + '#' + encodeURIComponent(urls[1]));
      onCrash = fail;
      // Запоздалая ошибка закрытого движка не должна остановить новый
      w.onerror = e => w === worker && crash(e.message);
      onLine = l => l === 'uciok' && ok();
      w.onmessage = e => w === worker && onLine(String(e.data));
      timer = setTimeout(() => crash(T('Движок не запустился')), HANG);
      w.postMessage('uci');
    })).catch(e => { ready = null; throw e; }).finally(() => {
      // Движок загружен или не запустился: файлы в памяти больше не нужны
      clearTimeout(timer);
      urls.forEach(URL.revokeObjectURL);
    });
    return ready;
  }
  // Движок упал или замолчал: закрываем его, следующий поиск запустит новый
  function crash(why) {
    if (worker) worker.terminate();
    worker = ready = null;
    onCrash(new Error(why || T('Движок остановился')));
  }

  // base — FEN начала, moves — ходы в UCI. Ответ: {move, lines: [{uci, v, pv}]}, v с точки зрения белых, pv — весь вариант
  function run({ base, moves = [], turn, multipv = 1, depth, movetime, elo }) {
    return new Promise((ok, fail) => {
      const lines = [], sign = turn === 'w' ? 1 : -1, timer = setTimeout(() => crash(T('Движок не отвечает')), HANG);
      onCrash = e => { clearTimeout(timer); fail(e); };
      onLine = l => {
        if (l.startsWith('bestmove')) { clearTimeout(timer); return ok({ move: l.split(' ')[1], lines: lines.filter(Boolean) }); }
        const m = / multipv (\d+) .*score (cp|mate) (-?\d+).* pv (.+)/.exec(l);
        if (!m) return;
        const n = +m[3], v = m[2] === 'cp' ? n : (n > 0 ? 1 : -1) * (30000 - Math.abs(n));
        const pv = m[4].trim().split(' ');
        // Приблизительная оценка нужна, только если на этом месте уже другой ход: иначе старый останется и попадёт в список дважды
        const i = m[1] - 1;
        if (/ (upper|lower)bound/.test(l) && lines[i]?.uci === pv[0]) return;
        lines[i] = { uci: pv[0], v: sign * v, pv };
      };
      const say = s => worker.postMessage(s);
      say(`setoption name MultiPV value ${multipv}`);
      say(`setoption name UCI_LimitStrength value ${!!elo}`);
      if (elo) say(`setoption name UCI_Elo value ${elo}`);
      say(`position fen ${base}${moves.length ? ' moves ' + moves.join(' ') : ''}`);
      say('go' + (depth ? ' depth ' + depth : '') + (movetime ? ' movetime ' + movetime : ''));
    });
  }

  // Отменённый через cancel() поиск возвращает null
  function search(opts) {
    const my = epoch;
    const job = chain.then(async () => {
      if (my !== epoch) return null;
      let r;
      try { await start(); if (my !== epoch) return null; r = await run(opts); } catch (e) {
        // Одна новая попытка: чаще всего сбой разовый (системе не хватило памяти)
        if (my !== epoch) return null;
        console.warn(e);
        await start();
        r = await run(opts);
      }
      // Поиск оборвался раньше первой строки с вариантом: пробуем ещё раз
      if (my === epoch && !r.lines.length) r = await run(opts);
      return my === epoch ? r : null;
    });
    chain = job.catch(() => {});
    return job;
  }
  function cancel() { epoch++; if (worker) worker.postMessage('stop'); }

  // Оценка позиции для разбора: {v, best, second, pv}
  async function analyse(pos, base, moves, movetime) {
    const end = C.result(pos);
    if (end) return { v: end.win === 'w' ? 30000 : end.win === 'b' ? -30000 : 0, best: null };
    const r = await search({ base, moves, turn: pos.t, multipv: 2, movetime });
    if (!r) return null;
    if (!r.lines.length) throw new Error(T('Движок не дал оценку'));
    const [x, y] = r.lines;
    return { v: x.v, best: x.uci, second: y && y.v };
  }

  // slip — доля случайных ходов, soft — насколько соперник терпит потерю (в сотых пешки)
  async function botMove(pos, base, moves, bot, fast) {
    if (bot.elo >= 1320 || bot.max) {
      const r = await search({ base, moves, turn: pos.t, movetime: fast ? 150 : bot.max ? 1500 : 500, elo: bot.max ? 0 : bot.elo });
      return r && r.move;
    }
    const legal = C.moves(pos);
    if (Math.random() < bot.slip) return C.uci(legal[Math.floor(Math.random() * legal.length)]);
    const r = await search({ base, moves, turn: pos.t, multipv: 12, depth: bot.depth });
    if (!r) return null;
    if (!r.lines.length) return r.move;
    const s = pos.t === 'w' ? 1 : -1, top = r.lines[0].v * s;
    const w = r.lines.map(l => Math.exp((l.v * s - top) / bot.soft));
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    return r.lines[w.findIndex(k => (x -= k) <= 0)]?.uci || r.move;
  }

  root.Engine = { start, search, cancel, analyse, botMove };
})(this);
