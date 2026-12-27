// Сценка в окне итога партии: победа, поражение, ничья. Рисует на одном холсте королями из набора и цветами темы, в конце замирает.
// Final.html(kind, side, late) — разметка, Final.play(root) — запуск. kind: w, l, d. side — чей король свой. late — у проигравшего кончилось время, его никто не рубил
const Final = (() => {
  const { piece, star, glow, foot, unit, rgba, blend } = Intro, { ONE, PART } = Marks.crack;
  const cl = x => (x < 0 ? 0 : x > 1 ? 1 : x), seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
  const out = k => 1 - (1 - k) ** 3, io = k => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), back = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
  // Пружина: перелетает и возвращается
  const spring = k => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6.2 * k) * Math.cos(9.4 * k) * (1 - k));
  const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const H = 132, FLOOR = 119, TOP = PART.mistake[0][0], LOW = PART.mistake[1][0], RED = '#E8453A';
  // Секунда, с которой всё неподвижно
  const END = { w: 3.4, l: 3.2, d: 2.9 };
  const size = (o, p) => p * (o.set > 1 ? 1.1 : o.set ? 0.94 : 1);

  function king(c, o, x, y, p, col, sx = 1, sy = 1, a = 1) {
    c.save(); c.globalAlpha *= a; c.translate(x, y); c.scale(sx, sy); piece(c, o.set, 'k', 0, 0, size(o, p), col, o.up); c.restore();
  }
  // Поле рисунка фигуры, в котором заданы линии излома. У «Самурая» оно ниже
  function field(c, o, p) {
    const k = size(o, p) / unit(o.set), f = foot(o.set);
    c.scale(k, k); c.translate(-50, -f);
    if (o.set === 1) { c.scale(1, f / 162); c.translate(0, 26); }
  }
  const line = (c, pts) => { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); };
  // Кусок короля по контуру излома
  function chunk(c, o, poly, p, col) {
    c.save(); c.save(); field(c, o, p); line(c, poly); c.closePath(); c.restore(); c.clip();
    piece(c, o.set, 'k', 0, 0, size(o, p), col, o.up); c.restore();
  }
  // На сколько упавшая верхняя половина выступает вниз от своей середины: один раз меряем по точкам
  const lies = {};
  function lieOf(o, p, turn, mid) {
    if (lies[o.set]) return lies[o.set];
    const k = document.createElement('canvas'), c = k.getContext('2d'); k.width = k.height = 300;
    c.translate(150, 150); c.rotate(turn); c.translate(0, mid); chunk(c, o, TOP, p, '#000000');
    const d = c.getImageData(0, 0, 300, 300).data; let low = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 60) low = Math.floor(i / 1200);
    return (lies[o.set] = Math.max(1, low - 150));
  }
  function floor(c, o, x, w, a, col = o.ink) {
    c.save(); c.translate(x, FLOOR + 3); c.scale(1, 0.12);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, rgba(col, 0.34 * a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(-w, -w, 2 * w, 2 * w); c.restore();
  }
  function dust(c, o, x, d, n, far) {
    if (d < 0 || d > 0.7) return;
    c.fillStyle = blend(o.ink, o.up, 0.65);
    for (let i = 0; i < n; i++) {
      const k = d / (0.4 + rnd(i) * 0.3); if (k >= 1) continue;
      c.save(); c.globalAlpha *= 0.8 * (1 - k); c.beginPath();
      c.arc(x + (i % 2 ? 1 : -1) * (16 + out(k) * far * (0.4 + rnd(i + 4) * 0.8)), FLOOR - 2 - rnd(i + 8) * 14 * out(k), (4.2 - rnd(i + 2) * 2) * (1 - k * 0.6), 0, 7); c.fill(); c.restore();
    }
  }
  function confetti(c, x, y, d, n, far, cols) {
    if (d < 0 || d > 1.7) return;
    for (let i = 0; i < n; i++) {
      const k = d / (0.8 + rnd(i) * 0.85); if (k >= 1) continue;
      const a = -Math.PI * (0.04 + 0.92 * rnd(i + 9)), v = far * (0.45 + rnd(i + 40) * 0.9) * out(k), r = (2.2 + rnd(i + 70) * 3) * (1 - k * k * 0.7);
      c.save(); c.globalAlpha *= 1 - k ** 4; c.translate(x + Math.cos(a) * v * 1.35, y + Math.sin(a) * v + 95 * k * k); c.rotate(a + d * (i % 2 ? 8 : -8)); c.scale(1, Math.cos(d * 9 + i) * 0.5 + 0.6);
      c.fillStyle = cols[i % cols.length]; c.fillRect(-r, -r * 0.65, r * 2, r * 1.3); c.restore();
    }
  }

  // Победа: свой король падает сверху, соперник разлетается, за королём лучи, вокруг растёт лавровый венок
  const HIT = 0.62;
  function win(c, t, o) {
    const d = t - HIT, X = o.W / 2, { gold } = o, jolt = d > 0 ? 5 * (1 - cl(d / 0.3)) ** 2 : 0, far = 210 * out(seg(d, 0, 0.5));
    c.translate(Math.sin(t * 95) * jolt * 0.6, Math.cos(t * 80) * jolt);
    if (d > 0) {
      for (let i = 0; i < 14; i++) {
        const q = t * 0.16 + i / 14 * 6.2832, g = c.createRadialGradient(X, 72, 8, X, 72, far + 9);
        g.addColorStop(0, rgba(gold, 0.42)); g.addColorStop(1, rgba(gold, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(X, 72); c.arc(X, 72, far, q, q + 0.24); c.closePath(); c.fill();
      }
      glow(c, X, 70, 110, gold, 0.35 * far / 210);
      const g = c.createLinearGradient(0, 92, 0, H); g.addColorStop(0, rgba(o.bg, 0)); g.addColorStop(1, o.bg); c.fillStyle = g; c.fillRect(-10, 92, o.W + 20, H);
    }
    floor(c, o, X, 150, 1);
    if (o.late) {
      const k = io(seg(t, 0.25, 0.6)); king(c, o, X - 98 * k + Math.sin(t * 70) * 1.3 * (1 - k), FLOOR, 66, o.foe, 1, 1, 1 - 0.62 * k);
    } else if (d < 0) {
      const w = seg(t, 0.3, 0.6); floor(c, o, X, 46 * w + 1, w * 1.4, '#000000'); king(c, o, X + Math.sin(t * 70) * 1.3 * w, FLOOR, 66, o.foe, 1 + 0.04 * w, 1 - 0.06 * w);
    } else if (d < 1.3) PART.blunder.forEach(([poly], i) => {
      const to = i < 3 ? -1 : 1, k = d / (0.75 + 0.1 * i), a = cl((1 - k) / 0.45); if (a <= 0) return;
      c.save(); c.globalAlpha *= a; c.translate(X + to * (62 + rnd(i + 3) * 70) * out(cl(k)), Math.min(FLOOR - 8, FLOOR - 26 - (76 + rnd(i + 6) * 92) * k + 150 * k * k)); c.rotate(to * k * (2.4 + rnd(i) * 2)); c.translate(0, 26); chunk(c, o, poly, 66, o.foe); c.restore();
    });
    if (d > 0.28) for (const to of [-1, 1]) {
      const at = k => { const a = 1.45 - k * 2.35; return [X + to * Math.cos(a) * 63, 64 + Math.sin(a) * 55]; }, grown = seg(d, 0.28, 0.95);
      c.strokeStyle = gold; c.lineWidth = 2.2; c.lineCap = c.lineJoin = 'round'; line(c, Array.from({ length: 25 }, (_, i) => at(i / 24 * grown))); c.stroke();
      for (let i = 0; i < 9; i++) {
        const k = (i + 0.8) / 9, q = seg(d, 0.32 + k * 0.62, 0.55 + k * 0.62); if (!q) continue;
        const [x, y] = at(k), [x2, y2] = at(k + 0.02), a = Math.atan2(y2 - y, x2 - x);
        for (const s of i === 8 ? [0] : [-1, 1]) {
          c.save(); c.translate(x, y); c.rotate(a + s * 0.72); c.scale(back(q), back(q)); c.fillStyle = s === to ? gold : o.leaf;
          c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(7, -6, 17, 0); c.quadraticCurveTo(7, 6, 0, 0); c.fill(); c.restore();
        }
      }
    }
    const y = d < 0 ? mix(-190, FLOOR, seg(t, HIT - 0.2, HIT) ** 2) : FLOOR - 9 * Math.sin(seg(d, 1.15, 1.5) * Math.PI), sq = d > 0 ? Math.sin(cl(d / 0.22) * Math.PI) * 0.2 + Math.sin(seg(d, 1.5, 1.66) * Math.PI) * 0.06 : 0;
    if (d < 0 && y > 0) { c.fillStyle = rgba(o.own, 0.35); for (const k of [-16, 0, 16]) c.fillRect(X + k - 1.5, 0, 3, Math.max(0, y - 96)); }
    king(c, o, X, y, 98, o.own, 1 + sq, 1 - sq);
    dust(c, o, X, d, 14, 90); dust(c, o, X, d - 1.5, 6, 34);
    if (d > 0 && d < 0.45) { c.strokeStyle = rgba(gold, 1 - d / 0.45); c.lineWidth = 5 * (1 - d / 0.45); c.beginPath(); c.ellipse(X, FLOOR, 150 * out(d / 0.45), 16 * out(d / 0.45), 0, 0, 7); c.stroke(); }
    confetti(c, X, 86, d, 40, 112, [gold, o.own, o.mark, '#FF6B57']);
    for (const [x, sy, a] of [[-52, 18, 1.35], [58, 30, 1.6], [34, 8, 1.9], [-70, 62, 2.15]]) star(c, X + x, sy, 9 * Math.sin(seg(d, a, a + 0.5) * Math.PI), 1, '#ffffff');
  }

  // Поражение: по своему королю идёт трещина, верх соскальзывает и падает. Время вышло: король цел, но гаснет
  const SNAP = 0.55, SLIP = 0.95, FALL = 1.5, TURN = 1.72;
  function lose(c, t, o) {
    const X = o.W / 2 - 6, p = 94, mid = size(o, p) * 0.55, dark = seg(t, SNAP, FALL + 0.3), win = io(seg(t, 1.9, 2.6));
    const jolt = o.late ? 0 : t > FALL ? 4 * (1 - cl((t - FALL) / 0.28)) ** 2 : t > SNAP ? 2 * (1 - cl((t - SNAP) / 0.2)) ** 2 : 0;
    c.translate(Math.sin(t * 95) * jolt, Math.cos(t * 83) * jolt * 0.6);
    glow(c, X, 70, 130, o.light ? o.sel : o.ink, 0.2 * (1 - dark)); glow(c, X + 10, 100, 150, RED, 0.2 * dark * (1 - 0.45 * seg(t, 2.2, 3.2))); floor(c, o, X, 150, 1 - 0.35 * dark);
    king(c, o, o.W / 2 - 98, FLOOR, mix(64, 72, win), o.foe, 1, 1, 0.45 + 0.4 * win);
    const shake = Math.sin(t * 88) * 1.2 * seg(t, SNAP, SNAP + 0.01) * (1 - seg(t, SNAP, SLIP));
    if (o.late) return king(c, o, X + shake * 1.6, FLOOR, p, o.own, 1, 1 - 0.05 * dark, 1 - 0.6 * dark);
    c.save(); c.translate(X + shake, FLOOR);
    if (t < SLIP) {
      king(c, o, 0, 0, p, o.own);
      const k = seg(t, SNAP, SNAP + 0.26);
      if (k) { c.save(); field(c, o, p); c.beginPath(); c.rect(0, -60, 100 * k, 240); c.clip(); c.strokeStyle = o.up; c.lineWidth = 7; line(c, ONE); c.stroke(); c.restore(); }
    } else {
      chunk(c, o, LOW, p, o.own);
      const slide = io(seg(t, SLIP, SLIP + 0.22)), f = seg(t, SLIP + 0.2, FALL), rest = seg(t, FALL, FALL + 0.5);
      const hop = Math.abs(Math.sin(rest * Math.PI * 2)) * (1 - rest) * 9, roll = -0.16 * Math.sin(rest * Math.PI * 2) * (1 - rest);
      c.translate(9 * slide + 72 * f, mix(4 * slide - mid, -lieOf(o, p, TURN, mid), f * f) - 26 * Math.sin(f * Math.PI) * (1 - f) - hop);
      c.rotate(0.12 * slide + (TURN - 0.12) * (f * f * 0.45 + f * 0.55) + roll); c.translate(0, mid); chunk(c, o, TOP, p, o.own);
    }
    c.restore();
    dust(c, o, X + 72, t - FALL, 12, 56);
    for (let i = 0; i < 14; i++) {
      const q = (t - (i < 6 ? SNAP + 0.05 : SLIP + 0.1)) / (0.6 + rnd(i) * 0.4), r = 1.6 + rnd(i + 9) * 2.6; if (q <= 0 || q >= 1) continue;
      c.save(); c.globalAlpha *= 1 - q ** 3; c.translate(X + (rnd(i + 2) - 0.3) * 70 * q + (rnd(i + 5) - 0.5) * 30, Math.min(FLOOR - 2, 76 - 20 * q * rnd(i + 7) + 90 * q * q)); c.rotate(q * 6 * (i % 2 ? 1 : -1));
      c.fillStyle = i % 3 ? o.own : RED; line(c, [[-r, r], [r, r * 0.6], [0, -r * 1.2]]); c.fill(); c.restore();
    }
  }

  // Ничья: короли встают на качели, те качаются и замирают ровно
  function even(c, t, o) {
    const X = o.W / 2, A = 0.4, B = 0.8, Y = 101, lean = 0.125, d = t - B, calm = seg(t, 2.2, 2.6), bar = blend(o.up, o.ink, 0.62), leg = blend(o.up, o.ink, 0.38);
    const tilt = d < 0 ? -lean * spring(seg(t, A, A + 0.4)) : -lean * Math.exp(-1.9 * d) * Math.cos(6.2 * d) * (1 - seg(d, 1.5, 2.1));
    glow(c, X, 70, 150, o.mark, 0.13 + 0.17 * calm); floor(c, o, X, 160, 1);
    c.fillStyle = leg; line(c, [[X, Y + 1], [X - 15, FLOOR + 2], [X + 15, FLOOR + 2]]); c.fill();
    c.save(); c.translate(X, Y); c.rotate(tilt); c.fillStyle = bar; c.beginPath(); c.roundRect(-122, -3.5, 244, 7, 3.5); c.fill();
    c.fillStyle = blend(leg, o.mark, calm); c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill();
    for (const [to, at, col] of [[-1, A, o.own], [1, B, o.foe]]) {
      const f = seg(t, at - 0.2, at), sq = Math.sin(cl((t - at) / 0.2) * Math.PI) * 0.17, up = to < 0 ? 7 * Math.sin(cl(d / 0.26) * Math.PI) : 0;
      if (f) king(c, o, to * 86, mix(-153, -3.5, f * f) - up, 80, col, 1 + sq, 1 - sq);
    }
    c.restore();
    dust(c, o, X - 86, t - A, 8, 26); dust(c, o, X + 86, t - B, 8, 26);
    const k = seg(t, 1.75, 2.15);
    if (k) { c.save(); c.translate(X, 58); c.scale(spring(k), spring(k)); c.globalAlpha *= cl(k * 4); c.font = '800 28px Manrope, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.ink; c.fillText('½ : ½', 0, 0); c.restore(); }
    if (calm && calm < 1) { c.strokeStyle = rgba(o.mark, 1 - calm); c.lineWidth = 3 * (1 - calm); c.beginPath(); for (const to of [-1, 1]) { c.moveTo(X + to * 10, Y); c.lineTo(X + to * (10 + 130 * out(calm)), Y); } c.stroke(); }
  }

  const DRAW = { w: win, l: lose, d: even };
  const html = (kind, side, late) => `<div class="duel" data-kind="${kind}" data-side="${side}"${late ? ' data-late="1"' : ''}><canvas aria-hidden="true"></canvas></div>`;
  let raf = 0;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  function play(root, { set, theme }) {
    stop();
    const box = root.querySelector('.duel'); if (!box) return;
    const e = box.firstChild, { kind, side, late } = box.dataset, W = box.clientWidth, dpr = Math.min(3, devicePixelRatio || 1), v = Themes.colors(Themes.near(theme)), light = !!Themes.LIST[Themes.near(theme)][7], gold = light ? '#8A5708' : '#F2C24B';
    const o = { W, set: Pieces.SETS[set] ? set : 0, light, gold, leaf: blend(gold, light ? '#5a3600' : '#fff3cf', 0.3), own: side === 'w' ? v.tw : v.tk, foe: side === 'w' ? v.tk : v.tw, late: !!late, bg: v.bg, up: v.up, ink: v.ink, mark: v.mark, sel: v.sel };
    e.width = W * dpr; e.height = H * dpr;
    const c = e.getContext('2d'), frame = t => { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.save(); DRAW[kind](c, t, o); c.restore(); };
    if (document.documentElement.classList.contains('calm')) return frame(END[kind]);
    let t0 = 0;
    // Окно закрыли или открыли другое: рисовать больше нечего
    const tick = now => {
      t0 ||= now; raf = 0;
      if (!e.isConnected || !e.offsetParent) return;
      const t = Math.min(END[kind], (now - t0) / 1000);
      frame(t); if (t < END[kind]) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  return { html, play, stop, busy: () => !!raf };
})();
