// Правила шахмат. Клетка — число 0..63, 0 = a8, 63 = h1. Позиции не меняются: play() возвращает новую.
(function (root) {
  const { en } = typeof module !== 'undefined' ? require('./i18n.js') : I18N;
  const FILES = 'abcdefgh';
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
  const N = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const B = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const R = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const K = [...B, ...R];
  const RAYS = { b: B, r: R, q: K };
  // Ход, затронувший эти клетки, лишает рокировки
  const CASTLE = { 0: 'q', 7: 'k', 4: 'kq', 56: 'Q', 63: 'K', 60: 'KQ' };

  const sq = i => FILES[i & 7] + (8 - (i >> 3));
  const idx = s => FILES.indexOf(s[0]) + (8 - s[1]) * 8;
  const color = p => (p ? (p < 'a' ? 'w' : 'b') : '');
  const other = c => (c === 'w' ? 'b' : 'w');
  const step = (i, d) => {
    const f = (i & 7) + d[0], r = (i >> 3) + d[1];
    return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 8 + f;
  };

  function parse(fen) {
    const [rows, t, c, ep, h, n] = fen.trim().split(/\s+/);
    const b = [];
    for (const ch of rows.replace(/\//g, '')) {
      if (ch >= '1' && ch <= '8') for (let k = 0; k < +ch; k++) b.push('');
      else b.push(ch);
    }
    if (b.length !== 64) throw new Error('Плохой FEN: ' + fen);
    return { b, t: t || 'w', c: !c || c === '-' ? '' : c, ep: ep && ep !== '-' ? idx(ep) : -1, h: +h || 0, n: +n || 1 };
  }

  function fen(p) {
    let s = '';
    for (let r = 0; r < 8; r++) {
      let gap = 0;
      for (let f = 0; f < 8; f++) {
        const x = p.b[r * 8 + f];
        if (!x) { gap++; continue; }
        s += (gap || '') + x;
        gap = 0;
      }
      s += (gap || '') + (r < 7 ? '/' : '');
    }
    return `${s} ${p.t} ${p.c || '-'} ${p.ep < 0 ? '-' : sq(p.ep)} ${p.h} ${p.n}`;
  }

  // Клетки, с которых цвет by бьёт клетку i
  function attackers(b, i, by) {
    const out = [], own = x => color(x) === by;
    for (const d of N) { const j = step(i, d); if (j >= 0 && own(b[j]) && b[j].toLowerCase() === 'n') out.push(j); }
    for (const d of K) {
      const diag = d[0] && d[1];
      let j = step(i, d), first = true;
      while (j >= 0) {
        if (b[j]) {
          const x = b[j].toLowerCase();
          if (own(b[j]) && (x === 'q' || x === (diag ? 'b' : 'r') || (first && x === 'k') ||
            (first && x === 'p' && diag && d[1] === (by === 'w' ? 1 : -1)))) out.push(j);
          break;
        }
        first = false;
        j = step(j, d);
      }
    }
    return out;
  }

  const king = (b, c) => b.indexOf(c === 'w' ? 'K' : 'k');
  const inCheck = (p, c = p.t) => { const k = king(p.b, c); return k >= 0 && attackers(p.b, k, other(c)).length > 0; };

  function pseudo(p, from) {
    const { b, t } = p, x = b[from].toLowerCase(), out = [];
    const add = (to, extra) => out.push({ from, to, piece: b[from], cap: b[to], ...extra });
    if (x === 'p') {
      const dir = t === 'w' ? -1 : 1, home = t === 'w' ? 6 : 1, last = t === 'w' ? 0 : 7;
      const push = (to, extra) => {
        if (to >> 3 === last) for (const promo of 'qrbn') add(to, { ...extra, promo });
        else add(to, extra);
      };
      const one = step(from, [0, dir]);
      if (one >= 0 && !b[one]) {
        push(one);
        const two = one + dir * 8;
        if (from >> 3 === home && !b[two]) add(two, { double: true });
      }
      for (const f of [-1, 1]) {
        const to = step(from, [f, dir]);
        if (to < 0) continue;
        if (b[to] && color(b[to]) !== t) push(to);
        else if (to === p.ep) add(to, { ep: true, cap: t === 'w' ? 'p' : 'P' });
      }
    } else if (x === 'n' || x === 'k') {
      for (const d of x === 'n' ? N : K) {
        const to = step(from, d);
        if (to >= 0 && color(b[to]) !== t) add(to);
      }
      if (x === 'k') {
        const foe = other(t), safe = i => !attackers(b, i, foe).length;
        const home = t === 'w' ? 60 : 4, rook = t === 'w' ? 'R' : 'r';
        if (from === home && safe(home)) {
          if (p.c.includes(t === 'w' ? 'K' : 'k') && b[home + 3] === rook && !b[home + 1] && !b[home + 2] && safe(home + 1)) add(home + 2, { castle: 'K' });
          if (p.c.includes(t === 'w' ? 'Q' : 'q') && b[home - 4] === rook && !b[home - 1] && !b[home - 2] && !b[home - 3] && safe(home - 1)) add(home - 2, { castle: 'Q' });
        }
      }
    } else {
      for (const d of RAYS[x]) {
        let to = step(from, d);
        while (to >= 0) {
          if (color(b[to]) !== t) add(to);
          if (b[to]) break;
          to = step(to, d);
        }
      }
    }
    return out;
  }

  function play(p, m) {
    const b = p.b.slice(), w = p.t === 'w';
    b[m.from] = '';
    b[m.to] = m.promo ? (w ? m.promo.toUpperCase() : m.promo) : m.piece;
    if (m.ep) b[m.to + (w ? 8 : -8)] = '';
    if (m.castle) {
      const [a, z] = m.castle === 'K' ? [m.to + 1, m.to - 1] : [m.to - 2, m.to + 1];
      b[z] = b[a];
      b[a] = '';
    }
    const lost = (CASTLE[m.from] || '') + (CASTLE[m.to] || '');
    return {
      b, t: other(p.t),
      c: [...p.c].filter(x => !lost.includes(x)).join(''),
      ep: m.double ? (m.from + m.to) / 2 : -1,
      h: m.cap || m.piece.toLowerCase() === 'p' ? 0 : p.h + 1,
      n: p.n + (w ? 0 : 1),
    };
  }

  function moves(p, from) {
    const out = [];
    for (let i = 0; i < 64; i++) {
      if ((from !== undefined && i !== from) || color(p.b[i]) !== p.t) continue;
      for (const m of pseudo(p, i)) if (!inCheck(play(p, m), p.t)) out.push(m);
    }
    return out;
  }

  const uci = m => sq(m.from) + sq(m.to) + (m.promo || '');
  const find = (p, u) => moves(p, idx(u)).find(m => uci(m) === u);

  function san(p, m) {
    const x = m.piece.toUpperCase();
    let s;
    if (m.castle) s = m.castle === 'K' ? 'O-O' : 'O-O-O';
    else if (x === 'P') s = (m.cap ? sq(m.from)[0] + 'x' : '') + sq(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
    else {
      const twins = moves(p).filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
      let from = '';
      if (twins.length) {
        const file = twins.some(o => (o.from & 7) === (m.from & 7)), rank = twins.some(o => o.from >> 3 === m.from >> 3);
        from = !file ? sq(m.from)[0] : !rank ? sq(m.from)[1] : sq(m.from);
      }
      s = x + from + (m.cap ? 'x' : '') + sq(m.to);
    }
    const next = play(p, m);
    return s + (inCheck(next) ? (moves(next).length ? '+' : '#') : '');
  }
  const RU = { K: 'Кр', Q: 'Ф', R: 'Л', B: 'С', N: 'К' };
  // Запись для показа: по-русски «Кf3», по-английски как в san
  const ru = s => en ? s : s.replace(/[KQRBN]/g, c => RU[c]).replace(/O/g, '0').replace('x', ':');

  // Ключ для троекратного повторения: взятие на проходе важно, только если оно возможно
  const key = p => fen(p.ep >= 0 && !moves(p).some(m => m.ep) ? { ...p, ep: -1 } : p).split(' ').slice(0, 4).join(' ');

  function bare(p) {
    const rest = [];
    p.b.forEach((x, i) => { if (x && x.toLowerCase() !== 'k') rest.push([x.toLowerCase(), (i + (i >> 3)) & 1]); });
    if (rest.length < 2) return rest.every(r => r[0] === 'n' || r[0] === 'b');
    return rest.every(r => r[0] === 'b' && r[1] === rest[0][1]);
  }

  // Итог позиции; keys — ключи всех позиций партии, включая текущую
  function result(p, keys = []) {
    if (!moves(p).length) return inCheck(p) ? { win: other(p.t), why: 'мат' } : { win: '', why: 'пат' };
    if (bare(p)) return { win: '', why: 'недостаточно фигур для мата' };
    if (p.h >= 100) return { win: '', why: 'правило 50 ходов' };
    const k = key(p);
    if (keys.filter(x => x === k).length >= 3) return { win: '', why: 'троекратное повторение' };
    return null;
  }

  // Выгода хода в пешках после всех разменов на его клетке
  function see(p, m) {
    let gain = (m.cap ? VAL[m.cap.toLowerCase()] : 0) + (m.promo ? VAL[m.promo] - 1 : 0);
    const next = play(p, m);
    let back = null;
    for (const r of moves(next)) {
      if (r.to === m.to && (!r.promo || r.promo === 'q') && (!back || VAL[r.piece.toLowerCase()] < VAL[back.piece.toLowerCase()])) back = r;
    }
    if (back) gain -= Math.max(0, see(next, back));
    return gain;
  }
  // Самое выгодное взятие стороны, чей ход
  function bestCapture(p) {
    let best = null;
    for (const m of moves(p)) {
      if (!m.cap) continue;
      const gain = see(p, m);
      if (gain > 0 && (!best || gain > best.gain)) best = { gain, move: m };
    }
    return best;
  }

  const api = { START, VAL, sq, idx, color, other, parse, fen, attackers, king, inCheck, moves, play, uci, find, san, ru, key, result, see, bestCapture };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Chess = api;
})(this);
