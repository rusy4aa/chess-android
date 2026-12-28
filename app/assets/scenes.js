// Рисунок темы на фоне обычных экранов: свой у каждой темы, без растровых картинок (фигуры берёт из pieces.js). Там, где доска, его нет
const Scenes = (() => {
  // Одинаковая «случайность» при каждом запуске, чтобы рисунок не менялся
  const dice = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const n = v => +v.toFixed(1), g = (body, a) => `<g opacity="${a}">${body}</g>`;

  const piece = (p, x, y, h, fill) => `<path transform="translate(${x} ${y}) scale(${(h / 159).toFixed(3)}) translate(-50 -136)" d="${Pieces.PATH[p]}" fill="${fill}"/>`;
  const sky = (...stops) => `<linearGradient id="s" x2="0" y2="1">${stops.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join('')}</linearGradient><path fill="url(#s)" d="M0 0H400V860H0Z"/>`;
  // Диск солнца или луны и три кольца сияния вокруг
  const disc = (x, y, r, fill, ring, glow) => glow.map(([k, a]) => `<circle cx="${x}" cy="${y}" r="${n(r * k)}" fill="${ring}" opacity="${a}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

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
  const many = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');
  const mist = (id, c, a = 1) => `<linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
  // Киото: горы тают книзу, пагода в дымке, ветка клёна. Красное только у ворот
  const kyoto = () => {
    const INK = '#1d3552', RED = '#c23b2a', r = dice(77);
    const fibre = many(90, () => { const x = r() * 400, y = r() * 700, a = r() * 6.3, l = 3 + r() * 6; return `M${n(x)} ${n(y)}q${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)} ${n(Math.cos(a + 0.25) * l * 2)} ${n(Math.sin(a + 0.25) * l * 2)}`; });
    const ridge = (d, a) => `<path d="${d}V640H-10Z" fill="url(#i)" opacity="${a}"/>`;
    const roof = (y, w) => `<path d="M${-w} ${y}Q${n(-w * 0.55)} ${y - 5} ${n(-w * 0.42)} ${y - 15}H${n(w * 0.42)}Q${n(w * 0.55)} ${y - 5} ${w} ${y}Q0 ${y - 5} ${-w} ${y}Z"/><path d="M${n(-w * 0.4)} ${y - 4}h${n(w * 0.8)}v13h${n(-w * 0.8)}Z"/>`;
    const pagoda = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${INK}" opacity=".5"><path d="M-1.5-112h3v34h-3Z"/>${[-66, -46, -25, -3, 20].map((h, i) => roof(h, 25 + i * 4.5)).join('')}<path d="M-18 24h36v9h-36Z"/></g>`;
    const gate = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${RED}" opacity=".78"><path d="M-104-128Q0-108 104-128L98-108Q0-92-98-108Z"/><path d="M-82-78H82V-64H-82Z"/><path d="M-7-100H7V-76H-7Z"/><path d="M-62-104H-47L-51 0H-70ZM62-104H47L51 0H70Z"/></g>`;
    const maple = (x, y, turn, s, a) => {
      const tips = [[-128, 0.62], [-82, 0.9], [-40, 1], [0, 1.12], [40, 1], [82, 0.9], [128, 0.62]], p = (deg, l) => `${n(Math.sin(deg / 57.3) * l * 30)} ${n(-Math.cos(deg / 57.3) * l * 30)}`;
      return `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" d="M0 6${tips.map(([d, l], i) => `L${p(d - 11, l * 0.6)}L${p(d, l)}L${p(d + 11, l * 0.6)}${i < 6 ? `L${p((d + tips[i + 1][0]) / 2, 0.3)}` : ''}`).join('')}Z" fill="${INK}" opacity="${a}"/>`;
    };
    return mist('i', INK, 0.75) + `<path d="${fibre}" fill="none" stroke="${INK}" stroke-width=".9" opacity=".2"/>`
      + ridge('M-10 330C40 300 70 250 112 208C132 188 146 190 160 208C200 262 240 300 300 316S380 330 410 322', 0.42)
      + pagoda(322, 284, 0.9) + ridge('M-10 420C60 392 96 400 150 372C206 342 240 300 286 306C330 312 360 350 410 356', 0.5) + gate(96, 452, 0.72)
      + ridge('M-10 520C50 500 110 470 170 476S290 520 410 470', 0.55)
      + ridge('M-10 596C80 560 180 580 250 590S360 580 410 566', 0.6)
      + `<path d="M412 34C360 40 330 62 296 66S238 88 214 112M330 58C322 84 300 100 292 128M270 74C250 66 236 62 216 64" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".6"/>`
      + [[214, 118, 200, 1.05, 0.6], [252, 98, 160, 0.8, 0.42], [290, 136, 185, 1.1, 0.62], [318, 104, 150, 0.75, 0.42], [212, 64, 250, 0.85, 0.5], [272, 50, 20, 0.7, 0.4], [346, 86, 170, 1.05, 0.55], [372, 54, 200, 0.8, 0.45], [322, 38, 10, 0.75, 0.42], [176, 168, 130, 0.6, 0.42], [58, 214, 220, 0.5, 0.36]].map(a => maple(...a)).join('');
  };

  const path = (pts, more) => `<path d="M${pts.map(p => p.map(n).join(' ')).join('L')}${more}/>`;
  const BRONZE = '#d0a878';
  // Чёрное стекло: 0 почти чёрное, 1 самый светлый блик
  const glass = t => '#' + [[10, 58], [32, 122], [27, 98]].map(([a, b]) => Math.round(a + (b - a) * t).toString(16).padStart(2, '0')).join('');

  // Обсидиан: огранённый конь из зелёного стекла, за ним тусклая бронзовая луна
  const obsidian = () => {
    const P = { a: [186, -34], b: [206, 50], c: [246, 98], d: [274, 170], e: [284, 252], f: [276, 340], g: [298, 420], h: [52, 420], i: [78, 350], j: [126, 292], k: [158, 238], l: [118, 232], m: [70, 274], n: [36, 282], o: [6, 250], p: [16, 206], q: [72, 122], r: [112, 70], s: [152, 40], t: [122, 122], u: [160, 164], v: [172, 214], w: [206, 128], x: [220, 232], y: [192, 330], z: [146, -14], A: [262, 66], B: [300, 140], C: [312, 226], D: [304, 312] };
    const FACE = { rzs: .3, abs: .55, sbw: .3, stw: .62, srt: .88, rqt: 1, qpt: .74, ptu: .5, pon: .7, pnm: .44, pmu: .32, mlu: .18, lvu: .12, lkv: .05, twu: .4, bcw: .2, cdw: .32, dxw: .14, uwx: .24, uxv: .1, kvx: .03, kxj: .16, dex: .22, eyx: .1, efy: .17, xyj: .3, jyi: .46, iyh: .34, yhg: .12, yfg: .06, bAc: .4, cBd: .3, dCe: .22, eDf: .14 };
    const edge = (keys, w, a) => path([...keys].map(k => P[k]), `" fill="none" stroke="${BRONZE}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" opacity="${a}"`);
    return sky([0, '#0d2620'], [0.45, '#153a30'], [1, '#0d2620']) + disc(292, 206, 118, '#7d6238', '#6d5a38', [[1.7, 0.16], [1.42, 0.24], [1.18, 0.36]])
      + `<g transform="translate(22 164) scale(1.24)">${Object.entries(FACE).map(([k, t]) => path([...k].map(c => P[c]), `Z" fill="${glass(t)}" stroke="${glass(t)}" stroke-width=".7"`)).join('')}`
      + edge('srqpo', 1.7, 0.5) + edge('sabAcBdCeDf', 1.3, 0.34) + edge('jih', 1.3, 0.3) + `<path d="M100 128L128 112L120 131Z" fill="${BRONZE}" opacity=".8"/></g>`;
  };

  // Шалфей: холмы в тумане, внизу высокие стебли с крупными бархатными листьями
  const sage = () => {
    const hill = (d, c, a) => `<path d="${d}V860H-10Z" fill="${c}" opacity="${a}"/>`;
    const veil = (y, h, a) => `<path d="M0 ${y}H400V${y + h}H0Z" fill="url(#w)" opacity="${a}"/>`;
    const tree = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0V-12C-13-14-14-44 0-74C14-44 13-14 1-12V0Z" fill="#3f5b50"/>`;
    // Лист шалфея длинный, с волнистым краем и сеткой жилок
    const leaf = (turn, s, c) => `<g transform="rotate(${turn}) scale(${s})"><path d="M0 0C8-10 14-19 24-19C29-25 38-21 43-25C50-29 57-23 64-25C73-26 78-19 86-17C95-13 104-7 114 0C104 6 96 13 87 16C78 20 72 25 64 24C56 27 50 23 43 25C36 25 30 22 24 19C14 17 8 9 0 0Z" fill="${c}"/><path d="M3 0H106M22 0L33-15M40 0L52-18M58 0L70-17M76 0L87-12M22 0L33 15M40 0L52 18M58 0L70 17M76 0L87 12" stroke="#e8ece2" stroke-width="1.8" fill="none" opacity=".55"/></g>`;
    const stalk = (x, y, k, lean) => `<g transform="translate(${x} ${y}) rotate(${lean}) scale(${k})"><path d="M0 30C5-60-5-150 0-292" stroke="#4d6b5e" stroke-width="5" fill="none" stroke-linecap="round"/>`
      + [[-10, 1.2, '#55766a'], [-72, 1.02, '#5f8073'], [-128, 0.8, '#6b8c7e'], [-172, 0.56, '#789789']].map(([h, s, c], i) => `<g transform="translate(0 ${h})">${leaf(-26 - i * 6, s, c)}${leaf(206 + i * 6, s, c)}</g>`).join('')
      + many(6, i => { const h = -206 - i * 16, w = 11 - i * 1.4; return `<path d="M0 ${h}C${n(-w * 1.6)} ${h - 2} ${n(-w * 1.8)} ${n(h - w)} ${n(-w * 1.1)} ${n(h - w * 1.5)}C${n(-w * 0.4)} ${n(h - w)} 0 ${n(h - w * 0.5)} 0 ${h}C0 ${n(h - w * 0.5)} ${n(w * 0.4)} ${n(h - w)} ${n(w * 1.1)} ${n(h - w * 1.5)}C${n(w * 1.8)} ${n(h - w)} ${n(w * 1.6)} ${h - 2} 0 ${h}Z" fill="#7d86a6"/>`; }) + '</g>';
    return sky([0, '#a9b7ab'], [0.35, '#c4cec1'], [1, '#a3b3a6']) + '<linearGradient id="w" x2="0" y2="1"><stop offset="0" stop-color="#dfe5da" stop-opacity="0"/><stop offset=".6" stop-color="#dfe5da"/><stop offset="1" stop-color="#dfe5da" stop-opacity="0"/></linearGradient>'
      + disc(118, 166, 58, '#e6e8d9', '#dfe4d5', [[1.9, 0.25], [1.45, 0.4]])
      + hill('M-10 268C60 236 110 244 170 262S300 196 410 226', '#9db0a3', 1) + veil(226, 130, 0.75)
      + hill('M-10 352C50 340 120 300 196 308S330 366 410 330', '#85a092', 1) + tree(214, 312, 0.5) + tree(232, 314, 0.68) + tree(250, 320, 0.44) + veil(330, 130, 0.7)
      + hill('M-10 432C80 398 160 440 236 446S350 410 410 400', '#6f8f80', 1) + tree(52, 422, 0.9) + tree(78, 420, 0.66) + veil(430, 150, 0.6)
      + hill('M-10 560C90 520 170 540 250 556S360 540 410 520', '#7f9b8c', 1) + stalk(332, 690, 1.02, 5) + stalk(46, 716, 0.82, -7);
  };

  // Крупная ветка вереска: цветы-бубенчики по изогнутому стеблю, снизу реже, к верхушке мельче
  const BELL = '<g id="v"><path d="M0-2C7-3 12 2 12 9C12 14 9 17 8 21L4 17L0 22L-4 17L-8 21C-9 17-12 14-12 9C-12 2-7-3 0-2Z"/><path d="M0-2C4-3 7 2 6 10L4 17L0 22L-4 17L-6 10C-7 2-4-3 0-2Z" fill="#fff" opacity=".16"/></g>';
  const branch = (x, y, h, lean, k, cs) => {
    const at = t => [lean * t * t, -h * t], stem = '#4d5a4f';
    return `<g transform="translate(${x} ${y})"><path d="M0 0Q0 ${n(-h * 0.5)} ${lean} ${-h}" stroke="${stem}" stroke-width="4" fill="none" stroke-linecap="round"/>`
      + many(k, i => { const t = 0.16 + i / k * 0.84, [u, v] = at(t), m = i % 2 ? 1 : -1, s = 0.98 - t * 0.56, d = (i % 3 ? 17 : 25) * s; return `<path d="M${n(u)} ${n(v)}q${n(m * d * 0.6)} ${n(-d * 0.5)} ${n(m * d)} ${n(-d * 0.1)}" stroke="${stem}" stroke-width="2" fill="none"/><use href="#v" transform="translate(${n(u + m * d)} ${n(v - d * 0.1)}) rotate(${-m * 22}) scale(${(s).toFixed(2)})" fill="${cs[i % cs.length]}"/>`; })
      + `<use href="#v" transform="translate(${lean} ${-h - 4}) scale(.5)" fill="${cs[0]}"/>`
      + many(5, i => { const t = 0.03 + i * 0.035, [u, v] = at(t), m = i % 2 ? 1 : -1; return `<path d="M${n(u)} ${n(v)}q${m * 14}-4 ${m * 26}-20q${-m * 20} 4 ${-m * 26} 20Z" fill="${stem}"/>`; }) + '</g>';
  };
  const hill = (d, c) => `<path d="${d}V860H-10Z" fill="${c}"/>`;
  const haze = (y, h, c, a) => `<path d="M0 ${y}H400V${y + h}H0Z" fill="url(#z)" opacity="${a}"/>`;
  const HAZE = '<linearGradient id="z" x2="0" y2="1"><stop offset="0" stop-color="#a98bb4" stop-opacity="0"/><stop offset=".65" stop-color="#a98bb4"/><stop offset="1" stop-color="#a98bb4" stop-opacity="0"/></linearGradient>';
  const FLOWER = ['#986c97', '#845d82', '#a87ca5'];

  // Вереск: замок-ладья на холме перед большой луной
  const heather = () => {
    const C = '#352c43', D = '#2b2438', W = '#e8bfa6';
    const teeth = (x, y, w, k) => { const s = w / (2 * k - 1); return many(k, i => `M${n(x + i * 2 * s)} ${y}h${n(s)}v14h${n(-s)}Z`); };
    const tower = (x, y, w, h, k) => `<path d="M${x - w / 2} ${y}h${w}v${h}h${-w}ZM${n(x - w * 0.64)} ${y - 26}h${n(w * 1.28)}v18l${n(-w * 0.14)} 10h${-w}l${n(-w * 0.14)}-10Z${teeth(x - w * 0.64, y - 39, w * 1.28, k)}" fill="${C}"/><path d="M${n(x + w * 0.14)} ${y}H${x + w / 2}v${h}H${n(x + w * 0.14)}Z" fill="${D}"/>`;
    const lit = (x, y, s) => `<path d="M${x - 4 * s} ${y}v${-9 * s}a${4 * s} ${4 * s} 0 0 1 ${8 * s} 0v${9 * s}Z" fill="${W}"/>`;
    return HAZE + `<defs>${BELL}</defs>` + sky([0, '#211d2b'], [0.25, '#3a3049'], [0.5, '#5d4c6c']) + disc(262, 212, 122, '#8c789b', '#7d6a8d', [[1.75, 0.13], [1.45, 0.2], [1.2, 0.3]])
      + hill('M-10 366C60 330 120 344 180 362S330 330 410 346', '#63517a') + haze(300, 110, 0, 0.35)
      + tower(204, 306, 34, 130, 3) + tower(330, 290, 38, 140, 3) + `<path d="M204 344H330V440H204Z${teeth(214, 332, 106, 6)}" fill="${C}"/>` + tower(268, 214, 66, 220, 4) + lit(262, 262, 1.3) + lit(262, 318, 1.3) + lit(202, 340, 0.9) + lit(328, 326, 0.9) + `<path d="M252 430V392a14 14 0 0 1 28 0V430Z" fill="${D}"/>`
      + hill('M-10 470C60 452 130 432 200 410S330 396 410 424', '#4a3d5d') + haze(420, 100, 0, 0.18) + hill('M-10 520C70 480 160 500 230 512S350 490 410 476', '#3b314b') + hill('M-10 610C90 566 190 590 260 600S360 580 410 566', '#2d263a')
      + branch(52, 704, 250, 40, 27, FLOWER) + branch(18, 716, 170, -26, 19, FLOWER) + branch(360, 716, 200, -32, 22, FLOWER);
  };

  // Книзу рисунок сходит на нет: там кнопка «Начать партию» и меню
  // Рисунок, насколько он заметен, цвет (у цветных рисунков свой) и непрозрачность карточек поверх него
  // Карта: линии высот, река, роза ветров с конём и маршрут ходом коня
  const chart = () => {
    const I = '#3a4350', H = [[318, 250, 120, 1.15], [70, 470, 130, 1], [350, 610, 110, 0.9], [30, 120, 90, 0.7]], q = 16, W = 27, V = 46;
    const at = (x, y) => H.reduce((s, [a, b, r, k]) => s + k * Math.exp(-((x - a) ** 2 + ((y - b) * 0.85) ** 2) / r / r), 0) + 0.09 * Math.sin(x / 37 + y / 61) + 0.07 * Math.sin(y / 33 - x / 71);
    // Изолинии: обход клеток, отрезки сшиваются по общим сторонам
    const iso = lv => {
      const next = new Map(), pt = new Map(), key = (i, j, s) => `${i},${j},${s}`;
      const cut = (i, j, s) => { const k = key(i, j, s), [u, v] = s ? [i, j + 1] : [i + 1, j], a = at(i * q - 16, j * q - 16), b = at(u * q - 16, v * q - 16), t = (lv - a) / (b - a); pt.set(k, [(i + (u - i) * t) * q - 16, (j + (v - j) * t) * q - 16]); return k; };
      for (let j = 0; j < V; j++) for (let i = 0; i < W; i++) {
        const up = (a, b) => at(a * q - 16, b * q - 16) > lv, a = up(i, j), b = up(i + 1, j), c = up(i + 1, j + 1), d = up(i, j + 1), e = [];
        if (a !== b) e.push(cut(i, j, 0)); if (b !== c) e.push(cut(i + 1, j, 1)); if (c !== d) e.push(cut(i, j + 1, 0)); if (d !== a) e.push(cut(i, j, 1));
        for (let k = 0; k + 1 < e.length; k += 2) for (const [x, y] of [[e[k], e[k + 1]], [e[k + 1], e[k]]]) next.set(x, [...(next.get(x) || []), y]);
      }
      const seen = new Set(); let out = '';
      for (const s of [...next.keys()].sort((x, y) => next.get(x).length - next.get(y).length)) {
        if (seen.has(s)) continue;
        const line = []; let k = s;
        while (k) { seen.add(k); line.push(pt.get(k)); k = next.get(k).find(m => !seen.has(m)); }
        if (line.length < 5) continue;
        const shut = next.get(s).length > 1, p = line.filter((_, i) => i % 2 === 0), r = v => Math.round(v), mid = (a, b) => `${r((a[0] + b[0]) / 2)} ${r((a[1] + b[1]) / 2)}`, l = p.length;
        out += shut ? `M${mid(p[l - 1], p[0])}` + p.map((a, i) => `Q${a.map(r).join(' ')} ${mid(a, p[(i + 1) % l])}`).join('') + 'Z' : `M${p[0].map(r).join(' ')}` + p.slice(1, -1).map((a, i) => `Q${a.map(r).join(' ')} ${mid(a, p[i + 2])}`).join('');
      }
      return out;
    };
    const lines = (ls, w, a) => `<path d="${ls.map(iso).join('')}" fill="none" stroke="${I}" stroke-width="${w}" stroke-linejoin="round" opacity="${a}"/>`;
    const peak = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-30 0L0-46L30 0Z" fill="#eef0f2"/><path d="M0-46L30 0H6L-4-18Z" fill="${I}" opacity=".6"/><path d="M-30 0L0-46L30 0" fill="none" stroke="${I}" stroke-width="3" stroke-linejoin="round"/></g>`;
    const ray = (turn, l, w) => `<g transform="rotate(${turn})"><path d="M0 0L${-w}-${w}L0-${l}Z" fill="#eef0f2" stroke="${I}" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 0L${w}-${w}L0-${l}Z" fill="${I}"/></g>`;
    const rose = `<g transform="translate(146 262)"><circle r="104" fill="#c3c7cc" opacity=".75"/><circle r="104" fill="none" stroke="${I}" stroke-width="3"/><circle r="94" fill="none" stroke="${I}" stroke-width="1.4"/><path d="${many(72, i => { const a = i * Math.PI / 36, s = i % 6 ? 98 : 94; return `M${n(Math.cos(a) * s)} ${n(Math.sin(a) * s)}L${n(Math.cos(a) * 104)} ${n(Math.sin(a) * 104)}`; })}" stroke="${I}" stroke-width="1.6"/>${[45, 135, 225, 315].map(t => ray(t, 84, 15)).join('')}${[0, 90, 180, 270].map(t => ray(t, 128, 20)).join('')}<circle r="42" fill="#eef0f2" stroke="${I}" stroke-width="3"/>${piece('n', 0, 27, 56, I)}</g>`;
    const step = [[70, 664], [150, 624], [190, 544], [270, 504], [310, 424], [230, 384]];
    return sky([0, '#a5a8ac'], [0.4, '#b9bcc0'], [0.8, '#a5a8ac']) + `<path d="${many(9, i => `M${i * 50} 0V760`)}${many(16, i => `M0 ${i * 50}H400`)}" stroke="${I}" stroke-width="1" opacity=".13"/>`
      + lines([0.28, 0.4, 0.64, 0.76, 1, 1.12], 1.3, 0.42) + lines([0.52, 0.88], 2.4, 0.5)
      + '<path d="M236-10C220 50 262 90 246 130S262 340 218 400S176 500 214 560S180 680 196 770" fill="none" stroke="#7f8fa3" stroke-width="13" stroke-linecap="round" opacity=".75"/>' + rose
      + peak(318, 252, 0.95) + peak(352, 262, 0.7) + peak(60, 480, 0.95) + peak(94, 490, 0.65) + peak(350, 612, 0.85)
      + `<path d="M${step.map(p => p.join(' ')).join('L')}" fill="none" stroke="${I}" stroke-width="3.4" stroke-dasharray="2 9" stroke-linecap="round"/>` + step.slice(1, -1).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#eef0f2" stroke="${I}" stroke-width="3"/>`).join('') + piece('r', 70, 674, 48, I) + piece('k', 316, 414, 0.1, I) + `<path d="M222 376l16 16m0-16l-16 16" stroke="${I}" stroke-width="5" stroke-linecap="round"/>`;
  };

  // Графит: чертёж ладьи карандашом
  const draft = () => {
    const D = '#23272c', line = (d, w = 1.2, a = 1, dash = '') => `<path d="${d}" fill="none" stroke="${D}" stroke-width="${w}" opacity="${a}"${dash && ` stroke-dasharray="${dash}"`}/>`;
    const X = 214, B = 520, H = 372, k = H / 159, axis = '16 5 3 5';
    const at = (px, py) => [n(X + (px - 50) * k), n(B + (py - 136) * k)];
    let net = ''; for (let x = 0; x <= 400; x += 25) net += `M${x} 0V860`; for (let y = 10; y <= 860; y += 25) net += `M0 ${y}H400`;
    let hatch = ''; for (let i = 0; i < 90; i++) hatch += `M${X + 6} ${100 + i * 8}L${X + 150} ${n(100 + i * 8 - 96)}`;
    const arrow = (x, y, dx, dy) => `<path d="M${x} ${y}L${x + dx * 11 + dy * 3.4} ${y + dy * 11 + dx * 3.4}L${x + dx * 11 - dy * 3.4} ${y + dy * 11 - dx * 3.4}Z" fill="${D}"/>`;
    const rook = (extra) => `<path transform="translate(${X} ${B}) scale(${n(k * 1000) / 1000}) translate(-50 -136)" d="${Pieces.PATH.r}" ${extra}/>`;
    const top = B - H * 0.79, left = X - 46 * k, right = X + 46 * k, Y = 668, R = 92;
    const teeth = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4 + 0.2, b = a + 0.44, q = (v, s) => `${n(X + Math.cos(v) * s)} ${n(Y + Math.sin(v) * s)}`; return `M${q(a, R * 0.62)}L${q(a, R * 0.84)}A${n(R * 0.84)} ${n(R * 0.84)} 0 0 1 ${q(b, R * 0.84)}L${q(b, R * 0.62)}`; }).join('');
    return `<path d="M0 0H400V860H0Z" fill="#fff" opacity=".35"/>` + line(net, 0.8, 0.28)
      + `<clipPath id="r">${rook('')}</clipPath>` + rook('fill="#fff" opacity=".7"') + `<g clip-path="url(#r)">${line(hatch, 1.6, 0.55)}</g>` + rook(`fill="none" stroke="${D}" stroke-width="${n(3.2 / k)}" stroke-linejoin="round"`)
      + line(`M${X} 60V830`, 1.3, 0.8, axis) + line(`M${X - 150} ${Y}H${X + 150}`, 1.3, 0.8, axis)
      + line(`M${n(left)} ${B}V${Y}M${n(right)} ${B}V${Y}M20 ${n(top)}H${X + 130}M20 ${B}H${X + 150}`, 1, 0.55)
      + line(`M34 ${n(top)}V${B}`, 1.3, 0.9) + arrow(34, n(top), 0, 1) + arrow(34, B, 0, -1)
      + [1, 0.84, 0.62].map((q, i) => `<circle cx="${X}" cy="${Y}" r="${n(R * q)}" fill="${i ? 'none' : '#fff'}" fill-opacity=".5" stroke="${D}" stroke-width="${i ? 1.4 : 2.6}"/>`).join('') + line(teeth, 2)
      + `<circle cx="${X}" cy="${n(B - H * 0.42)}" r="${n(H * 0.46)}" fill="none" stroke="${D}" stroke-width="1" opacity=".4"/><circle cx="${X}" cy="${n(B - H * 0.62)}" r="${n(H * 0.24)}" fill="none" stroke="${D}" stroke-width="1" opacity=".4"/>`
      + `<g transform="translate(352 330) rotate(24)"><path d="M-9-190H9V60H-9Z" fill="#d9b24c"/><path d="M-9-190H-3V60H-9Z" fill="#c39a37"/><path d="M-9 60H9L0 92Z" fill="#efe3c8"/><path d="M-3.500 80H3.500L0 92Z" fill="${D}"/><path d="M-9-214H9V-190H-9Z" fill="#8d949b"/></g>`;
  };

  // Предгорье: сторожевая башня у дороги в сиреневой дымке
  const foothill = () => {
    const D = '#3f346c', M = '#655a9a', L = '#efeef8', r = dice(77);
    const mist = (id, c) => `<linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`;
    const hills = (d, c) => `<path d="${d}V860H-10Z" fill="${c}"/>`, veil = (y, h, a) => `<path d="M0 ${y}H400V${y + h}H0Z" fill="url(#w)" opacity="${a}"/>`;
    const tree = (x, y, k, c, lit) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})"><path d="M-3 2L-2-24H2L3 2Z" fill="${D}"/><path d="M-20-22C-29-32-24-48-13-49C-10-64 12-64 15-51C27-50 30-32 20-23C12-14-12-14-20-22Z" fill="${c}"/><path d="M-13-49C-10-64 12-64 15-51C6-54-4-52-8-42C-16-42-20-36-21-30C-25-38-20-48-13-49Z" fill="${lit}"/></g>`;
    const bird = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-22-6C-14-13-6-9 0 0C6-9 14-13 22-6C14-7 6-4 0 5C-6-4-14-7-22-6Z" fill="${D}" opacity=".6"/>`;
    const tower = '<path d="M276 268H344L352 452H268Z" fill="#e0ddee"/>' + `<path d="M318 268H344L352 452H322Z" fill="#aea8d0"/><path d="M266 232H354V252L342 268H278L266 252Z" fill="#edecf6"/><path d="M322 232H354V252L342 268H318Z" fill="#beb9da"/>`
      + many(4, i => `M${266 + i * 24.7} 236v-24h14v24Z`).replace(/^/, '<path fill="#edecf6" d="') + '"/>' + `<path d="M302 300a8 8 0 0 1 16 0v20h-16ZM300 372a8 8 0 0 1 16 0v22h-16Z" fill="${D}"/><path d="M296 452V428a14 14 0 0 1 28 0v24Z" fill="${D}"/>`
      + `<path d="M278 330h22M284 344h16M326 338h18M326 352h12M276 410h16M330 408h18" stroke="${M}" stroke-width="3" opacity=".45"/><path d="M310 214V148" stroke="${D}" stroke-width="4" stroke-linecap="round"/><path d="M308 148C290 140 276 158 254 148V176C276 186 290 168 308 176Z" fill="${M}"/>`;
    return sky([0, '#aca9c9'], [0.24, '#c7c4de'], [0.44, '#e7e2ee'], [0.8, '#aca9c9']) + mist('w', '#efeef8') + disc(116, 262, 54, '#faf6f4', '#f6f2f6', [[2.6, 0.16], [2, 0.2], [1.45, 0.3]])
      + bird(178, 168, 0.8) + bird(222, 142, 0.55) + bird(70, 156, 0.5)
      + hills('M-10 352C30 330 70 322 112 338S186 356 226 334S330 306 410 336', '#bdb9da') + veil(330, 90, 0.7)
      + hills('M-10 408C40 372 96 372 142 394S228 412 270 390S360 372 410 384', '#a59fcb') + veil(384, 90, 0.6)
      + hills('M-10 470C40 432 92 430 138 452S206 470 250 462S360 452 410 460', '#8d86b9') + many(11, i => tree(6 + i * 13 + r() * 6, 462 - Math.sin(i / 3.2) * 20, 0.34 + r() * 0.1, '#7269a4', '#857db3')) + veil(440, 80, 0.4)
      + hills('M-10 520C70 494 130 500 190 506S330 510 410 500', '#8179b0')
      + `<path d="M196 486C232 496 236 506 196 518C142 534 108 548 150 574C204 606 210 632 116 668C80 684 60 720 50 770H214C214 728 250 700 268 660C288 614 254 586 212 566C186 552 206 540 236 528C276 510 262 492 212 484Z" fill="${L}" opacity=".85"/><path d="M190 548q18-6 34 0M164 584q26-8 52 0M176 628q28-9 60 0M124 690q34-10 74 0" fill="none" stroke="${M}" stroke-width="3" stroke-linecap="round" opacity=".45"/>`
      + tower + `<path d="M410 440C380 436 330 440 290 446C262 450 244 462 232 486C222 506 238 520 262 532C300 552 326 590 312 640C302 680 300 720 306 770H410Z" fill="${M}"/><path d="M410 440C380 436 330 440 290 446C262 450 244 462 232 486C262 470 290 476 312 470S370 462 410 474Z" fill="#958dc2"/><path d="M232 486C222 506 238 520 262 532C300 552 326 590 312 640C302 680 300 720 306 770H346C340 700 356 650 350 610C342 560 300 540 276 520C258 506 246 494 232 486Z" fill="${D}" opacity=".45"/>`
      + `<path d="M308 456C316 478 350 484 356 506S330 540 366 566S392 620 384 660" fill="none" stroke="#c7c3e0" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 15"/>` + tree(374, 470, 0.95, '#584c8d', '#837ab4') + tree(398, 482, 1.15, D, '#6a5f9e') + tree(252, 484, 0.55, '#584c8d', '#837ab4')
      + hills('M-10 610C24 598 60 606 84 632S110 700 130 770L-10 770', D).replace('V860H-10Z', 'Z') + tree(22, 616, 1.35, '#584c8d', '#776daa') + tree(66, 628, 0.95, '#4c4180', '#776daa');
  };

  const LIST = {
    'Уголь': [coal, 0.88, '', 0.82], 'Полночь': [night, 0.145, '#b4d6f7', 1], 'Киото': [kyoto, 0.34, '', 0.78],
    'Обсидиан': [obsidian, 0.62, '', 0.84], 'Шалфей': [sage, 0.22, '', 0.78], 'Вереск': [heather, 0.42, '', 0.82],
    'Карта': [chart, 0.31, '', 0.76], 'Графит': [draft, 0.26, '', 0.78], 'Предгорье': [foothill, 0.36, '', 0.78],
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
