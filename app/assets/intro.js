// Заставка при запуске со значка: конь со значка ходит буквой «Г», вокруг него собирается алмаз, и сквозь алмаз открывается экран «Играть».
// Первый кадр повторяет системную заставку Android. Файл рисует сразу, ещё до загрузки игры, а время идёт после Intro.go()
const Intro = (() => {
  const cl = x => (x < 0 ? 0 : x > 1 ? 1 : x), seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
  const ease = k => 1 - (1 - k) ** 3, io = k => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
  const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), rgba = (c, a) => `rgba(${rgb(c)},${a})`;
  const blend = (a, b, k) => '#' + rgb(a).map((v, i) => Math.round(mix(v, rgb(b)[i], k)).toString(16).padStart(2, '0')).join('');
  const INK = '#101214', GOLD = '#ffdf9a';

  // Фигура набора: контуры и линии из pieces.js. foot — низ основания, unit — ширина клетки в единицах рисунка
  const cache = {};
  const shape = (set, p) => (cache[set + p] ||= {
    body: [...Pieces.SETS[set][2][p].matchAll(/ d="([^"]+)"/g)].map(m => new Path2D(m[1])),
    mark: [...(Pieces.SETS[set][3][p] || '').matchAll(/<path[^>]+>/g)].map(([s]) => ({ d: new Path2D(/ d="([^"]+)"/.exec(s)[1]), ln: /class="(ln|own)"/.exec(s)?.[1], w: +(/stroke-width="([\d.]+)"/.exec(s)?.[1] || 0), own: / fill="(#\w+)"/.exec(s)?.[1], a: +(/ opacity="([\d.]+)"/.exec(s)?.[1] || 1) })),
  });
  const foot = set => (set === 1 ? 96 : 136), unit = set => [164, 112, 186, 186, 174][set];
  // size — сторона клетки, (x, y) — середина основания
  function piece(c, set, p, x, y, size, fill, line) {
    const k = size / unit(set), s = shape(set, p);
    c.save(); c.translate(x, y); c.scale(k, k); c.translate(-50, -foot(set)); c.lineCap = c.lineJoin = 'round';
    c.fillStyle = fill; s.body.forEach(d => c.fill(d));
    const seen = c.globalAlpha;
    s.mark.forEach(m => { c.globalAlpha = seen * m.a; c.fillStyle = m.own || line; c.strokeStyle = m.ln === 'own' ? fill : line; c.lineWidth = m.w; if (m.ln) c.stroke(m.d); else c.fill(m.d); });
    c.restore();
  }
  function star(c, x, y, r, a, col) {
    if (r <= 0 || a <= 0) return;
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.fillStyle = col; c.beginPath(); c.moveTo(0, -r);
    c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r); c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r); c.fill(); c.restore();
  }
  function glow(c, x, y, r, col, a) {
    if (a <= 0 || r <= 0) return;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(0.45, rgba(col, a * 0.3)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const ring = (c, x, y, r, w, col, a) => { if (a <= 0) return; c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore(); };
  const sparks = (c, x, y, t, t0, R, n, a, b) => { for (let i = 0; i < n; i++) { const k = seg(t, t0 + rnd(i) * 60, t0 + 480 + rnd(i + 40) * 380); if (k <= 0 || k >= 1) continue; const q = i / n * 6.283 + rnd(i + 9) * 0.5, d = R * (0.35 + ease(k) * (0.7 + rnd(i + 70))); star(c, x + Math.cos(q) * d, y + Math.sin(q) * d + R * 0.35 * k * k, R * (0.07 + rnd(i + 20) * 0.09) * (1 - k * 0.6), 1 - k * k, i % 3 ? a : b); } };

  // Общее начало: плитка значка разрастается в фон темы. Возвращает, насколько она раскрылась
  function open(c, t, o) {
    c.fillStyle = INK; c.fillRect(0, 0, o.W, o.H);
    const k = io(seg(t, 60, 420));
    c.fillStyle = blend(o.icon[0], o.bg, seg(t, 120, 420)); c.beginPath(); c.arc(o.x, o.y, mix(96, Math.hypot(o.W, o.H) / 2 + 4, k), 0, 7); c.fill();
    return k;
  }
  // Конь значка: рисунок «Классики», на вспышке меняется на набор игрока
  const KNIGHT = 164 * 0.305 * 288 / 108;
  const hero = (c, o, t, x, foot, size, swap) => {
    const k = seg(t, swap - 60, swap + 60), a = c.globalAlpha;
    if (k < 1) { c.globalAlpha = a * (1 - k); piece(c, 0, 'n', x, foot, size, blend(o.icon[1], o.tw, seg(t, 60, 300)), o.bg); }
    if (k > 0) { c.globalAlpha = a * (o.set ? k : 1); piece(c, o.set, 'n', x, foot, size * (o.set === 1 ? 0.86 : 1), o.tw, o.bg); }
    c.globalAlpha = a;
  };

  const edge = (c, set, p, size, col) => { const k = size / unit(set); c.save(); c.scale(k, k); c.translate(-50, -foot(set)); c.strokeStyle = col; c.lineWidth = set === 1 ? 5 : 9; c.lineJoin = 'round'; shape(set, p).body.forEach(d => c.stroke(d)); c.restore(); };

  const P = { a: [-0.55, -0.62], b: [0, -0.62], c: [0.55, -0.62], d: [-1, -0.2], e: [-0.42, -0.2], f: [0.42, -0.2], g: [1, -0.2], h: [0, 0.95] };
  // Грани и насколько каждая светлее или темнее цвета темы
  const FACETS = [['ade', 0.55], ['abe', 0.2], ['bef', 0.8], ['bcf', 0.1], ['cfg', -0.25], ['deh', 0.05], ['efh', 0.4], ['fgh', -0.4]];
  const poly = (c, p) => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.closePath(); };
  const cut = (c, r) => poly(c, [...'acghd'].map(q => P[q].map(v => v * r)));

  // Когда что происходит, мс. На HOLD ждём, если игра ещё не загрузилась
  const HIT = 730, GEM = 780, SET = 1200, HOLD = 1400, END = 1980;
  function frame(c, t, o) {
    const { x, y, W, H } = o, S = Math.min(W / 5, 96), R = Math.min(W * 0.4, 170), pan = io(seg(t, GEM, SET)), tx = 1, ty = -2;
    const fly = seg(t, HOLD, END), z = (1 - 0.1 * Math.sin(seg(t, HOLD - 80, HOLD + 80) * Math.PI)) * (1 + 11 * fly ** 2.2);
    open(c, t, o);
    // Доска. Когда алмаз собирается, взгляд переезжает на клетку с конём
    const bx = x - tx * S * pan, by = y - ty * S * pan, X = bx + tx * S, Y = by + ty * S, cols = Math.ceil(W / 2 / S - 0.5) + 1, rows = Math.ceil(Math.max(y, H - y) / S) + 2;
    for (let j = -rows; j <= rows; j++) for (let i = -cols; i <= cols; i++) {
      const far = Math.hypot(i, j), k = ease(seg(t, 130 + far * 34, 350 + far * 34)); if (!k) continue;
      const s = S * k + 0.6; c.globalAlpha = k; c.fillStyle = (i + j) & 1 ? o.dk : o.sq; c.fillRect(bx + i * S - s / 2, by + j * S - s / 2, s, s);
    }
    c.globalAlpha = 1;
    if (pan) { c.fillStyle = `rgba(8,10,12,${0.45 * pan})`; c.fillRect(0, 0, W, H); }
    // Ход буквой «Г» со следом
    const m = seg(t, 420, HIT), side = seg(m, 0.62, 1), rise = io(seg(m, 0, 0.7)), fade = 1 - seg(t, HIT + 60, HIT + 320);
    if (m && fade) {
      c.save(); c.globalAlpha = 0.4 * fade; c.fillStyle = GOLD; c.fillRect(bx - S / 2, by - S / 2, S, S); c.globalAlpha = 0.8 * fade;
      c.strokeStyle = GOLD; c.lineWidth = S * 0.2; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by + ty * S * rise); if (side) c.lineTo(bx + tx * S * ease(side), Y); c.stroke(); c.restore();
    }
    const hit = seg(t, HIT, HIT + 120);
    if (hit) {
      glow(c, X, Y, S * 1.9, o.spark, 0.6 * hit * (1 - fly));
      const g = c.createLinearGradient(X - S / 2, Y - S / 2, X + S / 2, Y + S / 2); g.addColorStop(0, GOLD); g.addColorStop(1, '#cf963e');
      c.save(); c.globalAlpha = hit; c.fillStyle = g; c.fillRect(X - S / 2, Y - S / 2, S, S); c.strokeStyle = o.spark; c.lineWidth = 3; c.strokeRect(X - S / 2, Y - S / 2, S, S); c.restore();
      glow(c, X, Y, S * 2, '#ffffff', 0.7 * hit * (1 - seg(t, HIT + 60, HIT + 260)));
    }
    // Алмаз собирается из граней, по нему пробегает блик
    const kx = m < 1 ? bx + tx * S * ease(side) : X, ky = mix(by, Y, rise) - Math.sin(m * Math.PI) * S * 0.35;
    c.save(); c.translate(X, Y); c.scale(z, z);
    if (t > GEM) glow(c, 0, 0, R * 1.9, o.sel, 0.6 * pan * (1 - fly));
    FACETS.forEach(([ids, l], i) => {
      const p = [...ids].map(q => P[q]), mx = (p[0][0] + p[1][0] + p[2][0]) / 3, my = (p[0][1] + p[1][1] + p[2][1]) / 3, L = Math.hypot(mx, my) || 1;
      const q = cl(seg(t, GEM, SET) * 1.5 - i * 0.065), e = ease(q), d = (1 - e) * 2; if (!q) return;
      c.save(); c.globalAlpha = cl(q * 2.5); c.translate((mx + mx / L * d) * R, (my + my / L * d) * R); c.rotate((1 - e) * (i % 2 ? 2.4 : -2.4));
      poly(c, p.map(v => [(v[0] - mx) * R, (v[1] - my) * R])); c.fillStyle = c.strokeStyle = l > 0 ? blend(o.sel, '#ffffff', l) : blend(o.sel, '#0d1113', -l); c.lineWidth = R * 0.012; c.lineJoin = 'round'; c.fill(); c.stroke(); c.restore();
    });
    const sh = seg(t, SET - 20, HOLD + 20);
    if (sh > 0 && sh < 1) {
      c.save(); cut(c, R); c.clip(); c.rotate(0.45);
      const gx = mix(-1.7, 1.7, sh) * R, g = c.createLinearGradient(gx - R * 0.4, 0, gx + R * 0.4, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(-2 * R, -2 * R, 4 * R, 4 * R); c.restore();
    }
    c.restore();
    // Конь: со значка на клетку, потом в середину алмаза. Обводка держит его видным на светлом
    const small = io(seg(t, 120, 400)), size = mix(mix(KNIGHT, S * 1.02, small), R * 0.86, pan), low = mix(mix(59.4, S * 0.38, small), R * 0.42, pan), rim = seg(t, 160, 380);
    const lift = 1 + Math.sin(m * Math.PI) * 0.25, sq = Math.sin(seg(t, HIT, HIT + 200) * Math.PI) * 0.12, shade = blend(o.rim, blend(o.sel, '#0d1113', 0.65), pan);
    c.save(); c.globalAlpha = 1 - seg(t, HOLD + 20, HOLD + 160); c.translate(kx, ky); c.scale(z, z); c.translate(0, low); c.scale((1 + sq) * lift, (1 - sq) * lift);
    if (rim) { const a = c.globalAlpha; c.globalAlpha = a * rim; edge(c, t < 300 ? 0 : o.set, 'n', size * (o.set === 1 ? 0.86 : 1), shade); c.globalAlpha = a; }
    hero(c, { ...o, tw: blend(o.tw, o.wp, rim), bg: blend(o.bg, shade, rim) }, t, 0, 0, size, 300); c.restore();
    // Удар и блёстки
    for (const [t0, r0, r1] of [[HIT, S * 0.5, S * 1.8], [HIT + 120, S * 0.5, S * 1.8], [SET, R * 0.9, R * 1.3]]) { const r = seg(t, t0, t0 + 560); if (r > 0 && r < 1) ring(c, X, Y, r0 + r1 * ease(r), 7 * (1 - r) + 0.5, o.spark, (1 - r) * 0.9 * (1 - fly)); }
    sparks(c, X, Y, t, HIT, S * 1.7, 20, o.spark, GOLD); sparks(c, X, Y, t, SET - 40, R * 1.3, 16, o.spark, GOLD);
    [[0.8, -0.75, SET], [-0.9, -0.45, SET + 70], [0.45, 0.55, SET + 130]].forEach(([a, b, s]) => { const q = seg(t, s, s + 300); if (q > 0 && q < 1) star(c, X + a * R * z, Y + b * R * z, R * 0.24 * Math.sin(q * Math.PI), 1, '#ffffff'); });
    // Середина алмаза прозрачная: сквозь неё виден экран «Играть»
    const hole = seg(t, HOLD + 100, HOLD + 460);
    if (hole) { c.save(); c.translate(X, Y); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; cut(c, R * z * mix(0.12, 0.97, io(hole))); c.fill(); c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#ffffff'; c.globalAlpha = 0.8 * (1 - hole * 0.6); c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); c.restore(); }
  }
  function setup(W, H, set, y = H / 2) {
    const i = Themes.near(set.theme), v = Themes.colors(i), dim = col => blend(col, '#0a0c0e', 0.4);
    return { W, H, x: W / 2, y, set: Pieces.SETS[set.pieces] ? set.pieces : 0, icon: set.icon === false ? Themes.icon(0) : Themes.icon(i), bg: v.bg, tw: v.tw, wp: v.wp, sq: dim(v.sq), dk: dim(v.dk), sel: v.sel, rim: blend(v.bg, '#0a0c0e', 0.75), spark: blend(v.sel, '#ffffff', 0.55) };
  }

  // Показ. Phone.fresh() отвечает «да» один раз и только при запуске со значка: не из виджета, напоминания или после сбоя
  let box = null, run = false, bars = false;
  const phone = window.Phone?.fresh ? Phone : null;
  const paintBars = () => { if (!bars) { bars = true; phone?.introOver(); } };
  function stop() { paintBars(); run = false; box?.remove(); box = null; }
  function leave() { if (!box) return; run = false; paintBars(); const b = box; box = null; b.style.pointerEvents = 'none'; b.animate([{ opacity: 1 }, { opacity: 0 }], 160).onfinish = () => b.remove(); }
  let c, o, skip = false;
  function show(set, middle) {
    const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
    box = document.createElement('canvas'); box.id = 'intro'; box.setAttribute('aria-hidden', 'true'); box.width = W * d; box.height = H * d;
    c = box.getContext('2d'); c.scale(d, d); o = setup(W, H, set, middle > 0 ? middle : H / 2);
    box.addEventListener('pointerdown', () => { skip = true; });
    // Холст уходит раньше, чем палец отпущен: без этого нажалась бы кнопка под ним
    box.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
    document.addEventListener('visibilitychange', () => { if (document.hidden) skip = true; }, { once: true });
    document.body.append(box); frame(c, 0, o); phone.introShown();
  }
  // ready() — загрузилась ли игра. Долгий кадр не съедает движение: время идёт не больше чем по 34 мс
  function go(ready) {
    if (!box) return;
    run = true; let t = 0, was = 0;
    requestAnimationFrame(function step(now) {
      if (!run || !box) return;
      if (skip && ready()) return leave();
      t += was ? Math.min(now - was, 34) : 0; was = now;
      if (t > HOLD && !ready()) t = HOLD;
      if (t > 440) paintBars();
      if (t >= END) return stop();
      c.clearRect(0, 0, o.W, o.H); frame(c, t, o); requestAnimationFrame(step);
    });
  }
  if (phone) {
    let set = { theme: Themes.BASE, pieces: 0 };
    try { const s = JSON.parse(localStorage.getItem('chess.v1')).set; if (s.look === 3) set = { ...set, ...s }; } catch { /* первый запуск */ }
    if (phone.fresh() && set.anim !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches) show(set, phone.middle()); else paintBars();
  }
  return { go, stop, frame, setup, END, piece, star, glow, foot, unit, rgba, blend };
})();
