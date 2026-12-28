// Знаки характера соперников: рисунок за фигурой на главном экране и в карточке «Тропы».
// Одна краска currentColor, поле 200×200. Середину закрывает фигура, поэтому всё главное по краям и сверху
const Signs = (() => {
  const n = v => +v.toFixed(1), many = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');
  const pt = (r, deg, y = 100) => `${n(100 + r * Math.cos(deg * Math.PI / 180))} ${n(y + r * Math.sin(deg * Math.PI / 180))}`;
  const fill = (d, o) => `<path d="${d}" fill="currentColor" opacity="${o}"/>`;
  const line = (d, w, o, cap = 'round') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round" opacity="${o}"/>`;
  const box = (x, y, s) => `M${x} ${y}h${s}v${s}h${-s}z`;
  const arc = (r, a, b, y) => `M${pt(r, a, y)}A${r} ${r} 0 0 1 ${pt(r, b, y)}`;
  const web = (rays, rings, r0, step) => many(rays, i => `M100 92L${pt(86, i * 360 / rays + 22.5, 92)}`)
    + many(rings, k => many(rays, i => { const r = r0 + k * step, a = i * 360 / rays + 22.5, s = 360 / rays; return `M${pt(r, a, 92)}Q${pt(r * .74, a + s / 2, 92)} ${pt(r, a + s, 92)}`; }));
  // Один контур с зубьями и отверстие, части не накладываются
  const gear = (teeth, w) => 'M' + many(teeth, i => { const a = i * 360 / teeth - 90; return `${i ? 'L' : ''}${pt(68, a - w - 3)}L${pt(86, a - w)}L${pt(86, a + w)}L${pt(68, a + w + 3)}`; }) + 'zM100 56a44 44 0 1 0 .1 0z';
  const wedges = (k, from, to, w, r = 100) => many(k, i => { const a = from + i * (to - from) / (k - 1); return `M100 112L${pt(r, a - w, 112)}L${pt(r, a + w, 112)}z`; });

  const SIGN = {
    // Вы: спокойный круг, чтобы характер был у соперника
    you: fill('M100 20a74 74 0 1 1-.1 0z', .15) + line('M100 20a74 74 0 1 1-.1 0z', 4, .3),
    // Гоша учится ходить конём: ход буквой «Г» и две клетки мимо
    knopka: fill(box(14, 100, 42) + box(14, 54, 42) + box(14, 8, 42) + box(60, 8, 42), .34) + fill(box(144, 60, 42) + box(144, 152, 42), .13),
    // Лёва Без Щита любит шахи: волны от фигуры в обе стороны
    timur: [46, 62, 78].map((r, i) => line(arc(r, 140, 220, 92) + arc(r, -40, 40, 92), 8, [.2, .3, .4][i])).join(''),
    // Рыжий Всадник прыгает в пекло: пламя
    lada: fill('M14 200V112C14 92 24 84 24 58C40 70 46 84 46 98C58 74 54 44 66 18C78 30 84 40 86 52C96 38 100 20 98 0C118 14 128 34 128 56C136 48 140 38 140 26C156 48 154 76 158 96C164 86 168 76 166 60C180 78 186 96 186 118V200z', .22) + fill('M32 200C22 170 30 148 40 128C46 142 52 146 54 156C66 130 66 104 82 84C92 104 108 98 116 78C130 104 134 128 146 154C150 146 156 142 160 130C172 150 178 172 168 200z', .24),
    // Тихон играет просто и аккуратно: ровные ряды
    savva: fill(many(25, i => `M${24 + i % 5 * 38} ${15 + (i / 5 | 0) * 38}a9 9 0 1 1-.1 0z`), .36),
    // Маркиза ценит длинные диагонали
    vera: line('M26 174L174 26', 26, .36) + line('M22 116L116 22M84 178L178 84', 11, .24) + line('M20 66L66 20M134 180L180 134', 6, .18),
    // Старый Лис ждёт ошибки: паутина
    grach: line(web(8, 4, 26, 18), 3.6, .38),
    // Каменная Леди захватывает открытые линии: колонны доски
    dinara: fill('M14 74h38v126H14z', .2) + fill('M56 26h42v174H56z', .36) + fill('M102 8h42v192h-42z', .28) + fill('M148 50h38v150h-38z', .4),
    // Палач атакует короля: клинья сходятся в одну точку
    orlan: fill(wedges(5, -162, -18, 7, 90), .38) + fill(wedges(4, -144, -36, 4, 74), .2) + fill('M14 134L92 122L14 152zM186 134L108 122L186 152z', .3),
    // Гроссмейстер Ноль, движок в полную силу: шестерня
    titan: `<path fill-rule="evenodd" d="${gear(12, 7)}" fill="currentColor" opacity=".34"/>`,
    // Двойник подстраивается под Вас: зеркало и отражение
    mirror: fill('M96 6V190L34 150L14 72z', .34) + fill('M104 6V190L166 150L186 72z', .15) + line('M36 78L62 44M42 104L60 80', 7, .4),
  };
  const svg = body => `<svg viewBox="0 0 200 200" aria-hidden="true">${body}</svg>`;
  return id => svg(SIGN[id] || SIGN.you);
})();
