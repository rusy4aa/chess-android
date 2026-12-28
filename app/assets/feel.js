// Отклик игры: стук и вибрация в момент, когда фигура встала, толчок при взятии, падение короля, отказ от неверного хода
const Feel = (() => {
  // Фигура едет 200 мс, но почти весь путь проходит за первые 110. Перетащенная уже стоит у клетки
  const lag = dragged => (calm.matches ? 0 : dragged ? 50 : 110);
  const later = (ms, fn) => (ms ? setTimeout(fn, ms) : fn());
  const figure = (board, i) => board.piece(i)?.firstElementChild;

  // Ход сделан. still — фигура не едет (отчёт назад), mine — ходил человек, sound: null — без звука
  function land(board, m, { sound, dragged, mine, still, hum } = {}) {
    const ms = still ? 0 : lag(dragged);
    if (sound) Sound.play(sound, ms / 1000);
    const v = hum || (mine ? (m.cap ? 25 : 15) : 0);
    if (v) later(ms, () => buzz(v));
    if (!still && !calm.matches) { board.hit = { from: m.from, to: m.to, at: performance.now() + ms }; stay(board); later(ms, () => road(board, m)); }
    if (m.cap && !still && !calm.matches) board.host.animate([{ transform: 'none' }, { transform: 'translateY(2.5px)', offset: 0.3 }, { transform: 'none' }], { duration: 150, delay: ms, easing: 'ease-out' });
  }

  // Шах: клетки хода от шахующей фигуры до короля одна за другой загораются красным, по краям пути бегут огни,
  // потом клетки гаснут от фигуры к королю. Конь идёт буквой «Г»: две клетки прямо и одна вбок. При двойном шахе пути два
  const ROAD = { lit: 340, lights: [160, 760], fade: [560, 820], end: 1040, king: 780 };
  const cl = x => Math.max(0, Math.min(1, x)), part = (t, [a, b]) => cl((t - a) / (b - a)), soft = x => x * x * (3 - 2 * x);
  // Клетки пути и его контур в клетках доски
  function way([x, y], [kx, ky]) {
    const dx = kx - x, dy = ky - y, X = Math.sign(dx), Y = Math.sign(dy), n = Math.max(Math.abs(dx), Math.abs(dy)), cells = [], edge = [];
    if (dx && dy && Math.abs(dx) !== Math.abs(dy)) {
      const [a, b] = Math.abs(dx) > Math.abs(dy) ? [[X, 0], [0, Y]] : [[0, Y], [X, 0]];
      const at = (i, j, p, q) => [x + 0.5 + a[0] * (i + p) + b[0] * (j + q), y + 0.5 + a[1] * (i + p) + b[1] * (j + q)];
      cells.push([x, y], [x + a[0], y + a[1]], [x + 2 * a[0], y + 2 * a[1]], [kx, ky]);
      edge.push(at(0, 0, -0.5, -0.5), at(2, 0, 0.5, -0.5), at(2, 1, 0.5, 0.5), at(2, 1, -0.5, 0.5), at(2, 0, -0.5, 0.5), at(0, 0, -0.5, 0.5));
    } else {
      for (let i = 0; i <= n; i++) cells.push([x + X * i, y + Y * i]);
      const side = [[], []], ax = x + 0.5 - X / 2, ay = y + 0.5 - Y / 2;
      // Наискосок клетки касаются углами, и контур идёт лесенкой
      if (X && Y) for (let i = 0; i <= n; i++) { side[0].push([ax + X * i, ay + Y * i], [ax + X * (i + 1), ay + Y * i]); side[1].push([ax + X * i, ay + Y * i], [ax + X * i, ay + Y * (i + 1)]); }
      else for (const k of [0, 1]) for (const i of [0, n + 1]) side[k].push([ax + X * i + (k - 0.5) * Y, ay + Y * i + (k - 0.5) * X]);
      if (X && Y) side[0].push([ax + X * (n + 1), ay + Y * (n + 1)]);
      edge.push(...side[0], ...side[1].reverse());
    }
    // Линия у края доски остаётся видимой целиком
    return { cells, edge: edge.map(p => p.map(v => Math.max(0.03, Math.min(7.97, v)))), a: [x + 0.5, y + 0.5], b: [kx + 0.5, ky + 0.5] };
  }
  // Сила клетки i из n в момент t: загорается ярче, оседает, гаснет
  function glow(i, n, t) {
    const on = ROAD.lit * i / n, off = ROAD.fade[0] + (ROAD.fade[1] - ROAD.fade[0]) * i / n;
    return soft(cl((t - on) / 90)) * (0.42 + 0.16 * (1 - cl((t - on - 90) / 260))) * (1 - soft(cl((t - off) / 200)));
  }
  function rails(c, { cells, edge, a, b }, t) {
    const n = cells.length - 1, spot = -1.5 + (n + 3) * part(t, ROAD.lights), keep = 1 - part(t, [ROAD.king - 90, ROAD.king + 40]), run = u => Math.exp(-(((u - spot) / (u > spot ? 0.7 : 1.1 + n * 0.22)) ** 2));
    const along = (rgb, f) => {
      const g = c.createLinearGradient(...a, ...b);
      for (let i = 0; i <= 16; i++) { const u = n * i / 16; g.addColorStop(i / 16, `rgba(${rgb},${cl(f(u) * keep * Math.min(1, glow(u, n, t) / 0.42)).toFixed(3)})`); }
      return g;
    };
    const line = (w, paint) => { c.lineWidth = w; c.strokeStyle = paint; c.stroke(); };
    c.beginPath(); edge.forEach(p => c.lineTo(...p)); c.closePath();
    c.lineJoin = 'round';
    for (let w = 0.48; w > 0.1; w -= 0.06) line(w, along('226,80,68', u => 0.017 * (1 + 1.2 * run(u))));
    line(0.04, along('226,104,92', () => 0.45));
    line(0.13, along('240,128,112', u => 0.35 * run(u)));
    line(0.05, along('255,214,200', u => 0.75 * run(u)));
  }
  // Последняя клетка дорожки и есть подсветка короля: загорается вместе с путём и остаётся, а обводка внутри неё проступает, когда путь догорел.
  // Доска зовёт это при каждой перерисовке, поэтому отсчёт идёт от самого хода
  function stay(board) {
    const cell = board.hl.querySelector('.chk'), { hit } = board, { last } = board.s;
    if (!cell || !hit || last?.from !== hit.from || last.to !== hit.to) return;
    const go = (at, duration, frames) => { const delay = hit.at + at - performance.now(); if (delay + duration > 0) cell.animate(frames, { duration, delay, fill: 'backwards' }); };
    go(ROAD.lit, 90, [{ opacity: 0 }, { opacity: 1 }]);
    go(ROAD.king, 220, [{ boxShadow: 'inset 0 0 0 .5cqw rgba(214,66,58,0)' }, { boxShadow: 'inset 0 0 0 .5cqw rgba(214,66,58,.8)' }]);
  }
  function road(board, m) {
    const { pos, last, flip } = board.s;
    if (!S.set.chk || !board.host.isConnected || last?.from !== m.from || last.to !== m.to || !Chess.inCheck(pos)) return;
    const king = Chess.king(pos.b, pos.t), to = board.xy(king), ways = Chess.attackers(pos.b, king, Chess.other(pos.t)).map(i => way(board.xy(i), to));
    const e = document.createElement('canvas'), c = e.getContext('2d'), W = board.host.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
    e.className = 'fx road';
    e.setAttribute('aria-hidden', 'true');
    e.width = e.height = W * dpr;
    e.style.cssText = `left:0;top:0;width:${W}px;height:${W}px`;
    board.pcs.before(e);
    let t0 = 0;
    const tick = now => {
      t0 ||= now;
      const t = now - t0;
      // Сделан следующий ход, доску повернули или закрыли
      if (t >= ROAD.end || board.s.pos !== pos || board.s.flip !== flip || !board.host.isConnected) return e.remove();
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, W);
      c.scale(W / 8, W / 8);
      // Клетку короля красит сама доска. Общая клетка двух путей закрашена один раз
      const power = new Map();
      for (const { cells } of ways) cells.slice(0, -1).forEach((p, i) => power.set(p + '', Math.max(power.get(p + '') || 0, glow(i, cells.length - 1, t))));
      for (const [p, v] of power) { c.fillStyle = `rgba(206,52,44,${v.toFixed(3)})`; c.fillRect(...p.split(',').map(Number), 1, 1); }
      for (const w of ways) rails(c, w, t);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // Важная оценка своего хода
  const HUM = { brilliant: [25, 40, 25, 40, 60], great: [30, 40, 30], mistake: 45, blunder: [70, 50, 110] };
  const mark = cls => HUM[cls] && later(150, () => buzz(HUM[cls]));

  // Неверный ход: фигура на новой клетке вздрагивает
  function shake(board, i, ms = 0) {
    if (!calm.matches) figure(board, i)?.animate([0, -9, 8, -6, 4, -2, 0].map(x => ({ transform: `translateX(${x}%)` })), { duration: 330, delay: ms });
  }
  // и возвращается туда, откуда пришла
  function back(board, m) {
    const [a, b] = board.xy(m.to), [c, d] = board.xy(m.from);
    board.glide(board.piece(m.from), `translate(${(a - c) * 100}%,${(b - d) * 100}%)`, 240);
  }
  // Ход не принят и на доске не показан
  function refuse(board, m, dragged) {
    if (dragged) back(board, m);
    shake(board, m.from, dragged ? 200 : 0);
  }

  // Король падает туда, где свободно, иначе к середине доски
  function side(board, king, x) {
    const to = x < 4 ? 1 : -1, free = d => x + d >= 0 && x + d < 8 && !board.s.pos.b[king + (board.s.flip ? -d : d)];
    return !free(to) && free(-to) ? -to : to;
  }

  // Конец партии: ждём анимацию последнего хода, роняем короля. Касание сразу открывает итог
  function ending(board, king) {
    return new Promise(done => {
      const el = king >= 0 && figure(board, king), left = Marks.left(board);
      let dusk, timer, thud, at = 900;
      const end = () => { clearTimeout(timer); clearTimeout(thud); document.removeEventListener('click', skip, true); dusk?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.finally(() => dusk.remove()); done(); };
      // Кнопки под доской работают как обычно
      const skip = e => { if (e.target.closest('button')) return; e.stopPropagation(); end(); };
      if (!calm.matches) {
        at = Math.max(at, left + 150);
        if (el) {
          const wait = Math.max(450, Math.min(1100, left)), [x, y] = board.xy(king), turn = side(board, king, x), was = getComputedStyle(el).transform, base = was === 'none' ? '' : was + ' ';
          const pose = (deg, offset, easing = 'ease-out') => ({ transform: `${base}rotate(${deg * turn}deg)`, offset, easing });
          el.style.transformOrigin = '50% 86%';
          el.animate([pose(0, 0), pose(-7, 0.18, 'ease-in'), pose(84, 0.6), pose(72, 0.75, 'ease-in'), pose(84, 0.88), pose(84, 1)], { duration: 850, delay: wait, fill: 'forwards' });
          dusk = document.createElement('div');
          dusk.className = 'dusk';
          dusk.style.cssText = `z-index:6;pointer-events:none;background:radial-gradient(circle at ${x * 12.5 + 6.25}% ${y * 12.5 + 6.25}%, transparent 9%, #06080a99 32%)`;
          board.host.append(dusk);
          dusk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: wait, fill: 'both' });
          thud = setTimeout(() => { if (board.host.isConnected) { Sound.play('fall'); buzz(35); } }, wait + 510);
          at = Math.max(at, wait + 1150);
        }
      }
      timer = setTimeout(end, at);
      document.addEventListener('click', skip, true);
    });
  }
  return { land, stay, lag, mark, shake, back, refuse, ending };
})();
