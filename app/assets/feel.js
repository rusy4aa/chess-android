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
    if (!still && !calm.matches) later(ms, () => pulse(board, m));
    if (m.cap && !still && !calm.matches) board.host.animate([{ transform: 'none' }, { transform: 'translateY(2.5px)', offset: 0.3 }, { transform: 'none' }], { duration: 150, delay: ms, easing: 'ease-out' });
  }

  // Шах: красный импульс бежит от шахующей фигуры к королю. При двойном шахе их два
  function pulse(board, m) {
    const { pos, last } = board.s;
    if (!S.set.chk || !board.host.isConnected || last?.from !== m.from || last.to !== m.to || !Chess.inCheck(pos)) return;
    const king = Chess.king(pos.b, pos.t), [kx, ky] = board.xy(king), lines = Chess.attackers(pos.b, king, Chess.other(pos.t)).map(i => board.xy(i));
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    e.setAttribute('viewBox', '0 0 8 8');
    e.setAttribute('class', 'pulse');
    e.setAttribute('aria-hidden', 'true');
    e.style.cssText = 'z-index:7;pointer-events:none;width:100%;height:100%';
    e.innerHTML = `<rect x="${kx}" y="${ky}" width="1" height="1" rx=".12" fill="#e5645c" opacity="0"/>` + lines.map(([x, y]) => `<line x1="${x + 0.5}" y1="${y + 0.5}" x2="${kx + 0.5}" y2="${ky + 0.5}" stroke="#e5645c" stroke-width=".16" stroke-linecap="round" opacity="0"/>`).join('');
    board.host.append(e);
    const [spot, ...rays] = e.children;
    rays.forEach((ray, i) => {
      const len = Math.hypot(kx - lines[i][0], ky - lines[i][1]), dash = len * 0.45;
      ray.setAttribute('stroke-dasharray', `${dash} ${len * 3}`);
      ray.animate([{ strokeDashoffset: dash, opacity: 1 }, { strokeDashoffset: -len, opacity: 1 }], { duration: 300, easing: 'ease-in' });
    });
    spot.animate([{ opacity: 0 }, { opacity: 0.65, offset: 0.25 }, { opacity: 0 }], { duration: 420, delay: 260 }).finished.finally(() => e.remove());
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
  return { land, lag, mark, shake, back, refuse, ending };
})();
