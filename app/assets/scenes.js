// Рисунок темы на фоне обычных экранов: свой у каждой темы, без растровых картинок (фигуры берёт из pieces.js). Там, где доска, его нет
const Scenes = (() => {
  // Одинаковая «случайность» при каждом запуске, чтобы рисунок не менялся
  const dice = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const n = v => +v.toFixed(1), g = (body, a) => `<g opacity="${a}">${body}</g>`;

  const piece = (p, x, y, h, fill) => `<path transform="translate(${x} ${y}) scale(${(h / 159).toFixed(3)}) translate(-50 -136)" d="${Pieces.PATH[p]}" fill="${fill}"/>`;
  const sky = (...stops) => `<linearGradient id="s" x2="0" y2="1">${stops.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join('')}</linearGradient><path fill="url(#s)" d="M0 0H400V860H0Z"/>`;
  // Диск солнца или луны и три кольца сияния вокруг
  const disc = (x, y, r, fill, ring, glow) => glow.map(([k, a]) => `<circle cx="${x}" cy="${y}" r="${n(r * k)}" fill="${ring}" opacity="${a}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

  // Дерево: резной ферзь в полумраке, за ферзём тёплая лампа
  const wood = () => sky([0, '#21161a'], [0.5, '#291b1f'], [1, '#21161a'])
    + disc(292, 150, 92, '#4a312d', '#3d2927', [[2.5, 0.25], [1.95, 0.35], [1.45, 0.5]])
    + piece('q', 292, 560, 455, '#1f1417');
  // Уголь: огромные фигуры в тумане, за королём луна
  const coal = () => {
    const fog = (y, h, a) => `<path d="M0 ${y}H400V${y + h}H0Z" fill="url(#h)" opacity="${a}"/>`;
    return sky([0, '#14181d'], [0.35, '#1f262e'], [0.7, '#262e37'])
      + '<linearGradient id="h" x2="0" y2="1"><stop offset="0" stop-color="#2a333d" stop-opacity="0"/><stop offset=".6" stop-color="#2a333d"/><stop offset="1" stop-color="#2a333d" stop-opacity="0"/></linearGradient>'
      + disc(286, 178, 84, '#3a4c61', '#2c3a4b', [[2.26, 0.25], [1.79, 0.35], [1.38, 0.5]])
      + piece('q', 60, 440, 250, '#262e37') + piece('b', 168, 450, 210, '#262e37') + piece('r', 392, 450, 190, '#262e37') + fog(290, 250, 0.7)
      + piece('k', 286, 560, 440, '#191e24') + fog(440, 320, 0.75)
      + piece('n', 76, 690, 300, '#12161a') + piece('r', 392, 720, 220, '#12161a') + piece('p', 206, 720, 170, '#0f1215');
  };
  const spark = (x, y, r) => `<path d="M${x} ${n(y - r)}Q${x} ${y} ${n(x + r)} ${y}Q${x} ${y} ${x} ${n(y + r)}Q${x} ${y} ${n(x - r)} ${y}Q${x} ${y} ${x} ${n(y - r)}Z"/>`;
  // Полночь: месяц, россыпь звёзд, созвездие коня и холмы внизу
  const night = () => {
    const r = dice(2024), dots = [];
    for (let i = 0; i < 90; i++) dots.push(`<circle cx="${n(r() * 400)}" cy="${n(r() * 720)}" r="${n(0.5 + r() * 1.1)}" opacity="${n(0.4 + r() * 0.6)}"/>`);
    const horse = [[128, 560], [138, 505], [176, 468], [188, 434], [152, 446], [118, 462], [98, 438], [128, 398], [172, 366], [186, 338], [208, 368], [246, 408], [262, 468], [256, 520], [262, 560]];
    return `<path d="M318 62A58 58 0 1 0 372 140A47 47 0 0 1 318 62Z" opacity=".85"/>${dots.join('')}${[[60, 90, 11], [210, 150, 7], [36, 270, 8], [352, 300, 10], [340, 520, 8], [44, 540, 9]].map(s => spark(...s)).join('')}`
      + `<path d="M${horse.map(p => p.join(' ')).join('L')}Z" fill="none" stroke="#fff" stroke-width="1" opacity=".45"/>${horse.map(([x, y], i) => spark(x, y, i % 3 ? 5 : 8)).join('')}`
      + g('<path d="M0 640C70 595 130 602 200 632S330 670 400 618V860H0Z"/>', 0.28) + g('<path d="M0 700C90 655 170 685 240 697S350 690 400 675V860H0Z"/>', 0.35);
  };
  // Песок: солнце за пирамидами, дюны и пальмы
  const sand = () => {
    const pyramid = (x, y, w, h, lit, dark) => `<path d="M${x} ${y}L${x - w} ${y + h}H${n(x + w * 0.28)}Z" fill="${lit}"/><path d="M${x} ${y}L${n(x + w * 0.28)} ${y + h}H${x + w}Z" fill="${dark}"/>`;
    const palm = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="#b17e4c" stroke-linecap="round"><path d="M0 0C6-30 4-60-6-92" stroke-width="7"/><path d="M-6-92C-28-112-52-104-62-82M-6-92C-26-94-44-80-46-60M-6-92C-14-120-2-134 20-134M-6-92C16-114 42-104 50-80M-6-92C14-92 30-78 30-56M-6-92C-22-120-40-126-54-118" stroke-width="8"/></g>`;
    return sky([0, '#cfa58c'], [0.22, '#dfb08a'], [0.5, '#ebc58f']) + disc(262, 150, 78, '#f6dba6', '#f2cd98', [[2.05, 0.22], [1.65, 0.3], [1.3, 0.42]])
      + pyramid(300, 96, 190, 236, '#dfae76', '#c98f5b') + pyramid(74, 214, 120, 122, '#d9a670', '#c78e5c')
      + '<path d="M0 336C90 316 190 326 260 334S350 330 400 322V860H0Z" fill="#dcaa70"/>' + palm(30, 356, 0.62)
      + '<path d="M0 470C110 420 210 440 280 470S360 480 400 462V860H0Z" fill="#e5bb82"/><path d="M150 441C220 440 250 458 280 470S360 484 400 462V540C300 540 210 510 150 441Z" fill="#cf985f"/>'
      + pyramid(326, 560, 120, 96, '#e0b47b', '#ca935e') + '<path d="M0 640C90 606 200 640 270 652S360 650 400 640V860H0Z" fill="#d5a168"/>' + palm(372, 664, 0.8) + palm(20, 632, 0.7);
  };
  // Небо: замок на облаках, башни как ладьи, за главной солнце
  const castle = () => {
    const L = '#e6eff6', M = '#a9c0d3', C = '#c3d4e2', near = ['#7391ac', '#5f7f9d'], far = ['#8fabc4', '#7f9db9'];
    const bank = (y, a, fill) => { let d = `M-20 860V${y}`; a.forEach(r => { d += `a${r} ${n(r * 0.9)} 0 0 1 ${n(r * 1.7)} 0`; }); return `<path d="${d}V860Z" fill="${fill}"/>`; };
    const tower = (x, y, w, h, [c, dark], roof) => {
      const top = y - w * 1.5, a = n(w * 0.3), b = n(w * 0.21);
      return `<path d="M${x - w / 2} ${y}h${w}v${h}h${-w}Z" fill="${c}"/><path d="M${n(x + w * 0.12)} ${y}H${x + w / 2}v${h}H${n(x + w * 0.12)}Z" fill="${dark}"/>`
        + (roof ? `<path d="M${x} ${top}L${n(x - w * 0.68)} ${y + 2}H${n(x + w * 0.68)}Z" fill="${c}"/><path d="M${x} ${top}L${n(x + w * 0.12)} ${y + 2}H${n(x + w * 0.68)}Z" fill="${dark}"/><path d="M${x} ${top}v-20l18 6-18 7" fill="${c}" stroke="${c}" stroke-width="2"/>`
          : `<path d="M${n(x - w * 0.66)} ${y + 8}V${y - 14}h${a}v9h${b}v-9h${a}v9h${b}v-9h${a}V${y + 8}Z" fill="${c}"/>`)
        + `<path d="M${n(x - w * 0.14)} ${n(y + w * 0.75)}v-${n(w * 0.22)}a${n(w * 0.12)} ${n(w * 0.12)} 0 0 1 ${n(w * 0.24)} 0v${n(w * 0.22)}Z" fill="${near[1]}"/>`;
    };
    return sky([0, '#7fa3c4'], [0.4, '#a9c3d8'], [0.8, '#c3d4e1']) + disc(272, 170, 86, L, '#fff', [[1.9, 0.14], [1.55, 0.18], [1.25, 0.25]])
      + `<g transform="translate(-60 90) scale(.9)"><path fill="${L}" d="M14 60a24 24 0 0 1 4-47 34 34 0 0 1 60-14 42 42 0 0 1 74 10 28 28 0 0 1 32 24 14 14 0 0 1-2 27Z"/></g>`
      + tower(300, 196, 40, 190, far) + tower(346, 226, 34, 170, far, 1) + tower(196, 236, 34, 160, far, 1) + tower(256, 150, 50, 240, near, 1) + tower(222, 276, 46, 130, near) + tower(320, 268, 52, 140, near)
      + `<path d="M200 320H352V420H200Z" fill="${near[0]}"/><path d="M262 420V372a18 18 0 0 1 36 0V420Z" fill="${L}"/>` + bank(392, [46, 64, 40, 60, 50, 40], C) + bank(446, [60, 38, 66, 44, 56, 40], M)
      + tower(64, 520, 42, 140, near, 1) + tower(104, 556, 34, 110, far) + tower(356, 540, 40, 120, near) + bank(610, [40, 58, 36, 62, 46, 40], C) + bank(660, [56, 34, 60, 40, 52, 44], M);
  };
  // Сад: ветви из двух углов, листья с прожилками
  const garden = () => {
    const leaf = (x, y, turn, s, o) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${s})" opacity="${o}"><path d="M0 0C14-24 48-30 82-2C52 22 18 22 0 0Z" fill="#fff" stroke="none"/><path d="M4 0Q40-6 74-2M22-2L34-15M36-4L50-17M52-4L63-13M24-2L38 10M40-4L54 8" stroke="#7e9884" stroke-width="1.6" fill="none"/></g>`;
    const branch = (p, step, s) => {
      const [a, b, c, d] = p, at = t => [0, 1].map(k => (1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * d[k]);
      let out = `<path d="M${a}C${b} ${c} ${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`, i = 0;
      for (let t = 0.08; t < 0.99; t += step, i++) { const [x, y] = at(t), [u, v] = at(t + 0.01), turn = Math.atan2(v - y, u - x) * 57.3; out += leaf(x, y, turn + (i % 2 ? 48 : -48), s * (1.1 - t * 0.5), i % 2 ? 0.75 : 0.55); }
      const [x, y] = at(1), [u, v] = at(0.98); return out + leaf(x, y, Math.atan2(y - v, x - u) * 57.3, s * 0.6, 0.7);
    };
    return branch([[420, 20], [330, 60], [250, 90], [190, 210]], 0.105, 1) + branch([[430, 230], [370, 280], [340, 350], [345, 450]], 0.14, 0.8)
      + branch([[-20, 760], [70, 710], [130, 610], [120, 470]], 0.1, 1.05) + branch([[40, 780], [150, 750], [260, 730], [340, 630]], 0.12, 0.85);
  };
  // Книзу рисунок сходит на нет: там кнопка «Начать партию» и меню
  // Рисунок, насколько он заметен, цвет (у цветных рисунков свой) и непрозрачность карточек поверх него
  const LIST = {
    'Палисандр': [wood, 1, '', 0.86], 'Уголь': [coal, 0.88, '', 0.82], 'Полночь': [night, 0.145, '#b4d6f7', 1],
    'Песок': [sand, 0.28, '', 0.78], 'Небо': [castle, 0.34, '', 0.78], 'Сад': [garden, 0.2, '#e9f6e4', 1],
  };
  const svg = name => {
    const [draw, a, tint] = LIST[name], body = draw();
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice"><linearGradient id="f" x2="0" y2="1"><stop offset=".74" stop-color="#fff"/><stop offset=".85" stop-color="#000"/></linearGradient><mask id="m"><path fill="url(#f)" d="M0 0H400V860H0Z"/></mask><g mask="url(#m)"><g fill="${tint || 'none'}" opacity="${a}">${tint ? body.replaceAll('#fff', tint) : body}</g></g></svg>`;
  };
  const memo = {};
  const css = name => (LIST[name] ? (memo[name] ||= `url("data:image/svg+xml,${encodeURIComponent(svg(name))}")`) : 'none');
  const card = (name, up) => up + Math.round((LIST[name]?.[3] ?? 1) * 255).toString(16).padStart(2, '0');
  return { LIST, svg, css, card };
})();
if (typeof module !== 'undefined') module.exports = Scenes;
