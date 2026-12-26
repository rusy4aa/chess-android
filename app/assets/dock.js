// Нижнее меню: плашка под открытым пунктом тянется «резинкой», у каждого значка свой жест, «Играть» при каждом нажатии меняет фигуру
const Dock = (() => {
  const box = document.querySelector('#tabs'), NS = 'http://www.w3.org/2000/svg', RUN = 400, PLAY = 2, ORDER = 'pnbrqk', N = 200;
  const LEFT = 'M1 2C4 2 7 2.6 9.2 4V19C7 17.6 4 17 1 17z', RIGHT = 'M19 2C16 2 13 2.6 10.8 4V19C13 17.6 16 17 19 17z', PUZZLE = 'M1 6H6.2a2.9 2.9 0 1 1 5.6 0H17V10.2a2.7 2.7 0 1 0 0 5V18.5H1z';
  const COG = 'M8.3 0H11.7L12.2 2.6L14 3.35L16.2 1.9L18.1 3.8L16.65 6L17.4 7.8L20 8.3V11.7L17.4 12.2L16.65 14L18.1 16.2L16.2 18.1L14 16.65L12.2 17.4L11.7 20H8.3L7.8 17.4L6 16.65L3.8 18.1L1.9 16.2L3.35 14L2.6 12.2L0 11.7V8.3L2.6 7.8L3.35 6L1.9 3.8L3.8 1.9L6 3.35L7.8 2.6zM10 6.5a3.5 3.5 0 1 0 .01 0z';
  const p = (d, more = '') => `<path d="${d}" ${more}/>`, svg = (x, vb = '0 0 20 20') => `<svg viewBox="${vb}" aria-hidden="true">${x}</svg>`;
  // Четыре куска пазла: выступ и вырез целые, края заходят друг на друга, чтобы в собранном виде не было швов
  const BITS = [[0, 0, 12.4, 10.4, -3.5, -3, -14], [12, 0, 8, 10.4, 4, -3.5, 18], [0, 10, 8.4, 10, -4, 3, 14], [8, 10, 12, 10, 3.5, 3.5, -12]];
  const parts = BITS.map(([x, y, w, h], j) => `<g class="bit" opacity="0"><clipPath id="bit${j}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>${p(PUZZLE, `clip-path="url(#bit${j})"`)}</g>`).join('');
  // Страница, повёрнутая на угол a: 0 — лежит справа, π — слева. Посередине край приподнят, а бумага выгнута
  const leaf = a => {
    const c = Math.cos(a), s = Math.sin(a), up = 3 * s;
    const at = (x, y, bend, lift) => `${(10 + x * c + bend * s).toFixed(2)} ${(y - lift * up).toFixed(2)}`;
    return `M${at(0.8, 4, 0, 0)}C${at(3, 2.6, 1.6, 0.3)} ${at(6, 2, 2, 0.8)} ${at(9, 2, 0, 1)}L${at(9, 17, 0, 1)}C${at(6, 17, 2, 0.8)} ${at(3, 17.6, 1.6, 0.3)} ${at(0.8, 19, 0, 0)}z`;
  };
  const kind = () => ORDER[S.nav] || 'p', piece = () => svg(p(Pieces.PATH[kind()], 'class="pc-in"') + p('', 'class="pc-ex"'), '-8 -26 116 164');
  const icons = () => [svg(p(PUZZLE, 'class="main"') + parts), svg(p(LEFT, 'class="half"') + p(RIGHT, 'class="half"') + p('', 'class="leaf"').repeat(2)), piece(), svg(p('M2 10.5H6V18.5H2z') + p('M8 2H12V18.5H8z') + p('M14 6.5H18V18.5H14z')), svg(p(COG))];

  // Точки контура на равных расстояниях, начиная от середины основания: тогда соседние фигуры перетекают без перекрута
  const shapes = {};
  function shape(k) {
    if (shapes[k]) return shapes[k];
    const [body, ...rest] = Pieces.PATH[k].match(/M[^M]*/g), el = document.createElementNS(NS, 'path');
    el.setAttribute('d', body);
    const len = el.getTotalLength(), pts = Array.from({ length: N }, (_, i) => { const q = el.getPointAtLength(len * i / N); return [q.x, q.y]; });
    const far = ([x, y]) => (x - 50) ** 2 + (y - 136) ** 2, from = pts.reduce((b, q, i) => (far(q) < far(pts[b]) ? i : b), 0);
    return (shapes[k] = { pts: [...pts.slice(from), ...pts.slice(0, from)], extra: rest.join('') });
  }

  // Какая точка одной фигуры в какую точку другой переходит: ближайшие по высоте и ширине, порядок обхода сохраняется
  const pairs = {};
  function match(from, to) {
    if (pairs[from + to]) return pairs[from + to];
    const W = N + 1, cost = new Float32Array(W * W), way = new Uint8Array(W * W);
    const flat = pts => { const ys = pts.map(q => q[1]), top = Math.min(...ys), h = Math.max(...ys) - top; return pts.map(([x, y]) => [x / 100, (y - top) / h * 1.3]); };
    const loop = k => { const { pts } = shape(k); return [...pts, pts[0]]; }, A = loop(from), B = loop(to), a = flat(A), b = flat(B);
    for (let i = 0; i < W; i++) for (let j = 0; j < W; j++) {
      const k = i * W + j, d = (a[i][0] - b[j][0]) ** 2 + (a[i][1] - b[j][1]) ** 2;
      const both = i && j ? cost[k - W - 1] : i || j ? Infinity : 0, one = i ? cost[k - W] + 0.0004 : Infinity, two = j ? cost[k - 1] + 0.0004 : Infinity, best = Math.min(both, one, two);
      cost[k] = d + best;
      way[k] = best === both ? 0 : best === one ? 1 : 2;
    }
    const list = [];
    for (let i = N, j = N; i >= 0 && j >= 0;) { list.push([A[i], B[j]]); const w = way[i * W + j]; if (w !== 2) i--; if (w !== 1) j--; }
    return (pairs[from + to] = list);
  }

  let btns, path, cur = PLAY, l, r, raf, morphing, turning, timer, shown = 'p';
  const mid = i => box.clientWidth * (i + 0.5) / 5, out = t => 1 - (1 - t) ** 3;
  function draw() {
    const w = box.clientWidth, h = box.clientHeight, half = Math.min(35, w / 10 - 1), a = l - half, b = r + half, q = 14;
    const y = 5 + Math.min(3, (r - l) / 28); // растянутая плашка чуть тоньше, как резинка
    path.setAttribute('d', `M${a + q} ${y}H${b - q}a${q} ${q} 0 0 1 ${q} ${q}V${h - y - q}a${q} ${q} 0 0 1 -${q} ${q}H${a + q}a${q} ${q} 0 0 1 -${q} -${q}V${y + q}a${q} ${q} 0 0 1 ${q} -${q}z`);
  }
  const rest = () => { cancelAnimationFrame(raf); l = r = mid(cur); draw(); };
  // Крупный текст на узком экране: подписи ряда кнопок уменьшаются, пока между соседними не останется gap точек.
  // Следим и за самими подписями: размер текста в телефоне могут сменить, не закрывая игру
  function fit(row, gap = 10) {
    const list = [...row.querySelectorAll('button > span:last-child')], size = () => {
      row.style.removeProperty('--fit');
      const wide = Math.max(...list.map(e => e.getBoundingClientRect().width)), room = list[0].parentElement.clientWidth - gap;
      if (room > 0 && wide > room) row.style.setProperty('--fit', (room / wide).toFixed(3));
    };
    const eye = new ResizeObserver(size);
    [row, ...list].forEach(e => eye.observe(e));
  }
  function settle() {
    cancelAnimationFrame(morphing);
    shown = kind();
    btns[PLAY].querySelector('svg').outerHTML = piece();
  }
  function morph(from, to) {
    const A = shape(from), B = shape(to), list = match(from, to), [body, ex] = btns[PLAY].querySelectorAll('path'), pic = body.parentNode, t0 = performance.now();
    pic.style.transformOrigin = '50% 98%';
    const step = now => {
      const t = Math.min(1, Math.max(0, now - t0) / 420), e = t * t * (3 - 2 * t);
      if (t === 1) return settle();
      body.setAttribute('d', 'M' + list.map(([a, b]) => `${(a[0] + (b[0] - a[0]) * e).toFixed(1)} ${(a[1] + (b[1] - a[1]) * e).toFixed(1)}`).join('L') + 'z');
      // Фигура приседает и выпрямляется уже новой
      const dip = t < 0.5 ? -0.14 * Math.sin(t / 0.5 * Math.PI) : 0.07 * Math.sin((t - 0.5) / 0.5 * Math.PI);
      pic.style.transform = `scale(${1 - dip * 0.6}, ${1 + dip})`;
      ex.setAttribute('d', (t < 0.5 ? A : B).extra);
      ex.classList.toggle('cut', 'nb'.includes(t < 0.5 ? from : to));
      ex.style.opacity = Math.max(0, t < 0.5 ? 1 - t * 4 : t * 4 - 3);
      morphing = requestAnimationFrame(step);
    };
    step(t0);
  }
  // Две страницы одна за другой перелистываются справа налево
  function turn(leaves) {
    const t0 = performance.now(), step = now => {
      let busy = false;
      leaves.forEach((el, j) => {
        const t = (now - t0 - j * 170) / 400;
        if (t < 1) busy = true;
        el.setAttribute('d', t > 0 && t < 1 ? leaf(Math.PI * t * t * (3 - 2 * t)) : '');
      });
      if (busy) turning = requestAnimationFrame(step);
    };
    cancelAnimationFrame(turning);
    step(t0);
  }
  function gesture(i) {
    const ic = btns[i].firstElementChild, all = s => [...ic.querySelectorAll(s)];
    const move = (el, frames, duration, origin = '10px 10px', more = {}) => { el.style.transformOrigin = origin; el.animate(frames, { duration, easing: 'ease-in-out', ...more }); };
    ic.getAnimations({ subtree: true }).forEach(a => a.cancel());
    if (i === 0) {
      // Куски расходятся из целого значка и защёлкиваются обратно. Целый значок спрятан, пока видны куски
      BITS.forEach(([, , , , x, y, a], j) => move(all('.bit')[j], [
        { opacity: 1, transform: 'none', easing: 'cubic-bezier(.3,.4,.4,1)' },
        { opacity: 1, transform: `translate(${x}px,${y}px) rotate(${a}deg)`, offset: 0.36 + j * 0.03, easing: 'cubic-bezier(.6,0,.7,1)' },
        { opacity: 1, transform: 'none', offset: 0.66 + j * 0.04 },
        { opacity: 1, transform: 'none' }], 600, undefined, { easing: 'linear' }));
      move(all('.main')[0], [{ opacity: 0 }, { opacity: 0 }], 600);
      move(ic.firstElementChild, [{ transform: 'none' }, { transform: 'none', offset: 0.76 }, { transform: 'scale(1.1)', offset: 0.87 }, { transform: 'none' }], 600, '50% 60%', { easing: 'linear' });
    } else if (i === 1) turn(all('.leaf'));
    else if (i === PLAY) morph(shown, kind());
    else if (i === 3) all('path').forEach((h, j) => move(h, [{ transform: 'none' }, { transform: 'scaleY(.3)', offset: 0.34 }, { transform: 'scaleY(1.1)', offset: 0.76 }, { transform: 'none' }], 480, '10px 18.5px', { delay: j * 60 }));
    // Полоборота с лёгким перелётом: зубцы повторяются через 45°, поэтому значок встаёт ровно как был
    else move(all('path')[0], [{ transform: 'rotate(0)' }, { transform: 'rotate(191deg)', offset: 0.72 }, { transform: 'rotate(180deg)' }], 760);
  }
  // Меню перешло к пункту i. tap — его нажали: тогда значок играет свой жест. jump — меню только что появилось
  function to(i, tap, jump) {
    const moved = i !== cur;
    clearTimeout(timer);
    if (shown !== kind()) settle();
    if (tap && i === PLAY) { S.nav = (S.nav + 1) % ORDER.length || 0; save(); }
    cur = i;
    if (calm.matches || jump) { rest(); return settle(); }
    if (!moved) return tap && gesture(i);
    cancelAnimationFrame(raf);
    // k не даёт заднему краю отстать больше чем на пункт с четвертью: иначе плашка растягивалась на всё меню
    const l0 = l, r0 = r, x = mid(i), right = x > l, k = Math.min(1, 1.25 * box.clientWidth / 5 / (0.55 * Math.abs(x - l) || 1)), t0 = performance.now();
    const step = now => {
      const t = Math.min(1, Math.max(0, now - t0) / RUN), lead = out(Math.min(1, t / 0.65)), tail = lead - (lead - out(t ** 1.8)) * k;
      l = l0 + (x - l0) * (right ? tail : lead);
      r = r0 + (x - r0) * (right ? lead : tail);
      draw();
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    if (tap) timer = setTimeout(() => gesture(i), 110);
  }
  function init(tabs) {
    const pics = icons();
    box.innerHTML = '<svg class="edge" aria-hidden="true"><path/></svg>' + Object.entries(tabs).map(([k, t], i) => `<button data-do="nav:${k}"><span class="pic">${pics[i]}</span><span>${t}</span></button>`).join('');
    btns = [...box.querySelectorAll('button')];
    path = box.querySelector('.edge path');
    shown = kind();
    new ResizeObserver(rest).observe(box);
    fit(box);
  }
  return { init, to, fit };
})();
