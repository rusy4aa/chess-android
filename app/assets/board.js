// Доска: рисует позицию, принимает ход касанием или перетаскиванием
// Ход делается в момент касания, а клик от него приходит позже и попадает в то, что уже появилось под пальцем
// (окно превращения, итог игры). Поэтому клик, начатый на доске, гасим
let boardTap = false;
document.addEventListener('pointerdown', e => { boardTap = !!e.target.closest('.board') && !e.target.closest('.promo'); }, true);
document.addEventListener('click', e => { if (boardTap) { boardTap = false; e.stopPropagation(); } }, true);

class Board {
  constructor(host, onMove) {
    this.host = host;
    this.onMove = onMove;
    this.s = { pos: Chess.parse('8/8/8/8/8/8/8/8 w - - 0 1'), flip: false };
    host.className = 'board';
    host.setAttribute('role', 'img');
    host.innerHTML = '<div class="sqs">' + Array.from({ length: 64 }, (_, i) => `<i${((i >> 3) + i) % 2 ? ' class="d"' : ''}></i>`).join('') + '</div><div class="hl"></div><div class="pcs"></div><svg class="arr" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="top"></div>';
    [, this.hl, this.pcs, this.arr, this.top] = host.children;
    host.addEventListener('pointerdown', e => this.down(e));
    host.addEventListener('pointermove', e => this.drag(e));
    host.addEventListener('pointerup', e => this.up(e));
    host.addEventListener('pointercancel', () => { this.held = null; this.draw(); });
  }

  // {pos, flip, last, arrows, marks, badges: [{sq, cls, ply}], side: чьими фигурами можно ходить, anim: ход для анимации}
  set(s) {
    // Пришла только новая оценка той же позиции: выбранную фигуру и окно превращения не сбрасываем
    const same = s.pos === this.s.pos && s.side === this.s.side && s.flip === this.s.flip && !s.anim;
    this.s = { ...s };
    if (same && (this.held || this.ask)) return;
    if (!same) this.sel = this.held = this.ask = null;
    const crk = this.crk;
    this.draw();
    if (s.anim) this.slide(s.anim, crk);
  }

  xy(i) { return this.s.flip ? [7 - (i & 7), 7 - (i >> 3)] : [i & 7, i >> 3]; }
  at(e) {
    const r = this.host.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
    if (x < 0 || y < 0 || x > 7 || y > 7) return -1;
    return this.s.flip ? 63 - (y * 8 + x) : y * 8 + x;
  }
  place(i) { const [x, y] = this.xy(i); return `left:${x * 12.5}%;top:${y * 12.5}%`; }

  draw() {
    const { pos, last, marks = [], badges = [], side } = this.s, hl = [], look = {};
    const cell = (i, c) => hl.push(`<i class="${c}" style="${this.place(i)}"></i>`);
    if (last && S.set.last) { cell(last.from, 'was'); cell(last.to, 'last'); look[last.from] = 'm'; look[last.to] = 'm to'; }
    marks.forEach(m => cell(Chess.idx(m), 'mark'));
    if (S.set.chk && Chess.inCheck(pos)) cell(Chess.king(pos.b, pos.t), 'chk');
    if (this.sel !== null && this.sel !== undefined) {
      cell(this.sel, 'sel');
      look[this.sel] = 's';
      if (S.set.hints) this.legal(this.sel).forEach(m => cell(m.to, m.cap ? 'hit' : 'dot'));
    }
    for (let k = 0; k < 8; k++) {
      const f = this.s.flip ? 7 - k : k, r = this.s.flip ? k + 1 : 8 - k, at = i => look[this.s.flip ? 63 - i : i] || '';
      hl.push(`<b class="cf c${k % 2} ${at(56 + k)}" style="left:${k * 12.5}%">${'abcdefgh'[f]}</b><b class="cr c${(k + 1) % 2} ${at(k * 8)}" style="top:${k * 12.5}%">${r}</b>`);
    }
    this.hl.innerHTML = hl.join('');
    Feel.stay(this);
    // Точки ходов проявляются только у вновь выбранной фигуры
    this.hl.classList.toggle('fresh', this.sel !== this.drawn);
    this.drawn = this.sel;
    // Те же фигуры не пересоздаём, иначе новая оценка обрывает движение
    const pcs = pos.b.map((x, i) => (x ? `<div class="p" data-i="${i}" style="${this.place(i)}">${Pieces.svg(x)}</div>` : '')).join('');
    if (pcs !== this.pcsHtml || this.lifted) this.pcs.innerHTML = this.pcsHtml = pcs;
    this.lifted = false;
    Marks.sync(this);
    this.arr.innerHTML = (this.s.arrows || []).map(a => this.arrow(a)).join('');
    // Тот же значок не перерисовываем, иначе его появление проигрывается заново
    const top = badges.map(b => this.badge(b)).join('');
    if (top !== this.topHtml) this.top.innerHTML = this.topHtml = top;
    this.host.setAttribute('aria-label', `${T('Доска.')} ${T(pos.t === 'w' ? 'Ход белых.' : 'Ход чёрных.')}${side ? ' ' + T('Ваш ход.') : ''}`);
  }

  // Метка в углу клетки, куда пришла фигура: соседние клетки она не задевает
  badge({ sq, cls, ply = '' }) {
    if (cls === 'plain') return '';
    return `<span class="spot" style="${this.place(sq)}"><span class="badge k-${cls}" data-ply="${ply}" data-sq="${sq}" style="--c:${Coach.CLASSES[cls].color}">${markOf(cls)}</span></span>`;
  }

  arrow(a) {
    const [x1, y1] = this.xy(Chess.idx(a.slice(0, 2))).map(v => v + 0.5), [x2, y2] = this.xy(Chess.idx(a.slice(2, 4))).map(v => v + 0.5);
    const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, w = 0.09, h = 0.25;
    const p = (l, s) => `${(x1 + ux * l - uy * s).toFixed(3)},${(y1 + uy * l + ux * s).toFixed(3)}`;
    return `<polygon points="${[p(0.25, w), p(d - 0.42, w), p(d - 0.42, h), p(d - 0.05, 0), p(d - 0.42, -h), p(d - 0.42, -w), p(0.25, -w)].join(' ')}"/>`;
  }

  piece(i) { return this.pcs.querySelector(`[data-i="${i}"]`); }
  glide(el, from, duration = 200) {
    if (el && !document.documentElement.classList.contains('calm')) el.animate([{ transform: from, zIndex: 5 }, { transform: 'none', zIndex: 5 }], { duration, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  slide(m, crk) {
    const go = (from, to) => { const [a, b] = this.xy(from), [c, d] = this.xy(to); this.glide(this.piece(to), `translate(${(a - c) * 100}%,${(b - d) * 100}%)`); };
    go(m.from, m.to);
    if (m.castle) m.castle === 'K' ? go(m.to + 1, m.to - 1) : go(m.to - 2, m.to + 1);
    if (!m.cap) return;
    // Взятая фигура тает под той, что её берёт
    this.pcs.insertAdjacentHTML('afterbegin', `<div class="p eaten" style="${this.place(m.ep ? m.to + (Chess.color(m.piece) === 'w' ? 8 : -8) : m.to)}">${Pieces.svg(m.cap)}</div>`);
    const e = this.pcs.firstChild;
    Marks.eaten(crk, e, m.to, m.cap);
    setTimeout(() => e.remove(), 200);
  }

  legal(i) { return Chess.moves(this.s.pos, i); }
  mine(i) { return i >= 0 && this.s.side && this.s.pos.t === this.s.side && Chess.color(this.s.pos.b[i]) === this.s.side; }

  down(e) {
    if (this.ask) return;
    const i = this.at(e);
    if (this.mine(i)) {
      this.again = this.sel === i;
      this.sel = i;
      this.draw();
      this.held = { i, x: e.clientX, y: e.clientY };
      this.host.setPointerCapture(e.pointerId);
    } else if (this.sel !== null && this.sel !== undefined) this.tryMove(this.sel, i);
  }
  drag(e) {
    if (!this.held) return;
    const dx = e.clientX - this.held.x, dy = e.clientY - this.held.y;
    if (!this.held.moved && Math.hypot(dx, dy) < 6) return;
    this.held.moved = this.lifted = true;
    const el = this.piece(this.held.i);
    el.classList.add('up');
    // Фигура крупнее и выше пальца, чтобы её было видно
    el.style.transform = `translate(${dx}px,${dy - el.offsetHeight * 0.45}px) scale(1.35)`;
  }
  up(e) {
    const h = this.held;
    this.held = null;
    if (!h) return;
    if (h.moved) {
      const a = this.piece(h.i)?.getBoundingClientRect(), to = this.at(e), ok = this.tryMove(h.i, to, true);
      if (!ok) this.draw();
      if (!a || this.ask) return;
      // Отпущенная фигура доезжает до клетки, а не прыгает в неё
      const el = this.piece(!ok ? h.i : this.s.last?.to === to ? to : -1), b = el?.getBoundingClientRect();
      if (el) this.glide(el, `translate(${a.x + a.width / 2 - b.x - b.width / 2}px,${a.y + a.height / 2 - b.y - b.height / 2}px) scale(1.35)`, 150);
    } else if (this.again) { this.sel = null; this.draw(); }
  }

  tryMove(from, to, dragged) {
    const list = this.legal(from).filter(m => m.to === to);
    if (!list.length) { if (!dragged) { this.sel = null; this.draw(); } return false; }
    if (list.length > 1) this.promote(list);
    else { this.sel = null; this.onMove(list[0], dragged); }
    return true;
  }

  promote(list) {
    this.ask = list;
    this.topHtml = null;
    this.top.innerHTML = `<div class="promo">${list.map((m, k) => `<button data-k="${k}" aria-label="${Coach.NOM[m.promo]}">${Pieces.svg(this.s.side === 'w' ? m.promo.toUpperCase() : m.promo)}</button>`).join('')}</div>`;
    this.top.firstChild.onclick = e => {
      const b = e.target.closest('button');
      this.ask = null;
      this.sel = null;
      if (b) this.onMove(list[b.dataset.k]);
      else this.draw();
    };
  }
}
