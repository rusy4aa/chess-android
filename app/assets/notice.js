// Уведомления: сообщения сверху и окна с вопросом. Фигуры берутся из набора, выбранного в настройках, рисунок позади свой у каждой темы
const Notice = (() => {
  const W = 'var(--w)', B = 'var(--b)', INK = 'var(--ink)';
  // Как стоят и лежат фигуры каждого набора: просвет под основанием, размер, на сколько поднять и повернуть лежащую, чтобы она легла на пол
  const REST = [[0.012, 1, 0.304, 93], [0.0625, 1.1, 0.355, 85], [0.081, 1.1, 0.268, 93.5], [0.081, 1.1, 0.269, 90.5]];
  const line = (d, c, w, cls = '') => `<path class="${cls}" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  // Фигура основанием в точке x, y. Движение (move) идёт в своей вложенной группе, поэтому место и размер от него не зависят
  const piece = (p, x, y, h, fill, { turn = 0, lie = false, fade = 1, move = '' } = {}) => {
    const k = Pieces.SETS[S.set.pieces] ? S.set.pieces : 0, [, field, shape, mark] = Pieces.SETS[k], [fx, fy, fw] = field.split(' ').map(Number);
    const [gap, zoom, lift, flat] = REST[k], size = h * 1.031 * zoom;
    return `<g transform="translate(${x} ${y})" opacity="${fade}"><g class="${move}"><g class="pc set-${k}" style="--f:${fill}" transform="translate(0 ${lie ? -lift * size : 0}) rotate(${lie ? flat : turn}) scale(${size / fw}) translate(${-fx - fw / 2} ${-fy - fw * (1 - gap)})"><g class="body">${shape[p]}</g><g class="mark">${mark[p] || ''}</g></g></g></g>`;
  };
  const shade = (p, x, y, h, fill = '#14181c') => `<path transform="translate(${x} ${y}) scale(${h / 159}) translate(-50 -136)" d="${Pieces.PATH[p]}" fill="${fill}"/>`;

  // Рисунок темы, поле 160 на 72: тот же сюжет, что на фоне экранов. Номера как в Themes.LIST
  const art = () => ({
    // Палисандр: ферзь у лампы. В окнах ферзь отходит к правому краю, чтобы не стоять за фигурами сценки
    0: `<circle cx="112" cy="30" r="48" fill="#5a3a33" opacity=".35"/><circle cx="112" cy="30" r="37" fill="#5a3a33" opacity=".5"/><circle cx="112" cy="30" r="27" fill="#8a5a4c"/><g class="tall">${shade('q', 112, 84, 72, '#1a1013')}</g>`,
    // Уголь: луна за королём. В окнах перед луной стоят фигуры сценки, поэтому своего короля там нет
    1: `<circle cx="112" cy="32" r="46" fill="#3a4f68" opacity=".35"/><circle cx="112" cy="32" r="36" fill="#3a4f68" opacity=".5"/><circle cx="112" cy="32" r="26" fill="#5b7899"/><g class="tall">${shade('k', 112, 82, 74)}</g>${shade('r', 62, 82, 44)}${shade('b', 154, 82, 52)}`,
    // Небо: замок в облаках
    4: '<circle cx="110" cy="32" r="30" fill="#e6eff6" opacity=".55"/><path d="M81.5 72V38h13V72z" fill="#7f9db9"/><path d="M88 18.5L78.9 39H97.1z" fill="#7f9db9"/><path d="M125 72V36h14V72z" fill="#7f9db9"/><path d="M122.9 40V29h4.2v4h2.8v-4h4.2v4h2.8v-4h4.2V40z" fill="#7f9db9"/><path d="M101 72V26h18V72z" fill="#6384a3"/><path d="M110 -1L97.4 27H122.6z" fill="#6384a3"/><path d="M36 72a12 12 0 0 1 15-11a16 16 0 0 1 29-3a14 14 0 0 1 24 3a15 15 0 0 1 27-1a13 13 0 0 1 29 6V72Z" fill="#e6eff6"/>',
    // Песок: пирамиды
    5: '<circle cx="104" cy="26" r="24" fill="#f6dba6" opacity=".5"/><circle cx="104" cy="26" r="16" fill="#fbe6b8"/><path d="M128 16L84 72H142z" fill="#d9a56b"/><path d="M128 16L142 72H176z" fill="#b87f4b"/><path d="M76 38L46 72H86z" fill="#d9a56b"/><path d="M76 38L86 72H106z" fill="#b87f4b"/><path d="M20 72C50 58 80 62 110 67S150 62 160 60V72Z" fill="#c8935a"/>',
    // Сад: ветка
    8: '<path d="M160 4C128 12 104 26 74 64" fill="none" stroke="#4f7d5a" stroke-width="2.6" stroke-linecap="round"/><g transform="translate(136 13) rotate(28) scale(1)"><path d="M0 0C7-10 20-10 28 0C20 10 7 10 0 0Z" fill="#4f7d5a"/><path d="M3 0H23" stroke="#a5bfa6" stroke-width="1.6"/></g><g transform="translate(140 11) rotate(-158) scale(0.8)"><path d="M0 0C7-10 20-10 28 0C20 10 7 10 0 0Z" fill="#4f7d5a"/><path d="M3 0H23" stroke="#a5bfa6" stroke-width="1.6"/></g><g transform="translate(118 23) rotate(62) scale(1)"><path d="M0 0C7-10 20-10 28 0C20 10 7 10 0 0Z" fill="#4f7d5a"/><path d="M3 0H23" stroke="#a5bfa6" stroke-width="1.6"/></g><g transform="translate(117 23) rotate(-150) scale(0.9)"><path d="M0 0C7-10 20-10 28 0C20 10 7 10 0 0Z" fill="#4f7d5a"/><path d="M3 0H23" stroke="#a5bfa6" stroke-width="1.6"/></g><g transform="translate(100 37) rotate(48) scale(0.9)"><path d="M0 0C7-10 20-10 28 0C20 10 7 10 0 0Z" fill="#4f7d5a"/><path d="M3 0H23" stroke="#a5bfa6" stroke-width="1.6"/></g><g transform="translate(99 37) rotate(-164) scale(0.8)"><path d="M0 0C7-10 20-10 28 0C20 10 7 10 0 0Z" fill="#4f7d5a"/><path d="M3 0H23" stroke="#a5bfa6" stroke-width="1.6"/></g><g transform="translate(85 52) rotate(30) scale(0.8)"><path d="M0 0C7-10 20-10 28 0C20 10 7 10 0 0Z" fill="#4f7d5a"/><path d="M3 0H23" stroke="#a5bfa6" stroke-width="1.6"/></g><g transform="translate(84 52) rotate(-178) scale(0.7)"><path d="M0 0C7-10 20-10 28 0C20 10 7 10 0 0Z" fill="#4f7d5a"/><path d="M3 0H23" stroke="#a5bfa6" stroke-width="1.6"/></g>',
    // Полночь: месяц и созвездие
    11: '<path d="M126 8A20 20 0 1 0 144 36A17 17 0 0 1 126 8Z" fill="#8fc3e6" opacity=".85"/><path d="M84 8Q84 14 90 14Q84 14 84 20Q84 14 78 14Q84 14 84 8Z" fill="#b4d6f7"/><path d="M152 10Q152 14 156 14Q152 14 152 18Q152 14 148 14Q152 14 152 10Z" fill="#b4d6f7"/><path d="M62 26.5Q62 30 65.5 30Q62 30 62 33.5Q62 30 58.5 30Q62 30 62 26.5Z" fill="#b4d6f7"/><path d="M96 34Q96 38 100 38Q96 38 96 42Q96 38 92 38Q96 38 96 34Z" fill="#b4d6f7"/><path d="M40 13Q40 16 43 16Q40 16 40 19Q40 16 37 16Q40 16 40 13Z" fill="#b4d6f7"/><path d="M62 30L84 14L96 38" fill="none" stroke="#b4d6f7" stroke-width="1" stroke-linecap="round" opacity=".5"/><path d="M20 72C50 52 74 54 98 62S140 54 160 50V72Z" fill="#1d4468"/>',
  })[S.set.theme] || '';
  const back = () => `<svg class="back t${S.set.theme}" viewBox="0 0 160 72" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${art()}</svg>`;

  const flag = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${line('M0 0V-56', W, 5)}<path class="wave" d="M2-55C12-62 22-48 37-55V-31C22-24 12-38 2-31z" fill="${W}"/></g>`;
  const bin = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-19-34H19L15 0q0 3-4 3H-11q-4 0-4-3z" fill="${W}"/>${line('M-7-25L-5-7M7-25L5-7', B, 4)}<g class="lid"><path transform="translate(0 -40) rotate(-14)" d="M-23-4H-7V-9H7V-4H23V3H-23z" fill="${W}"/></g></g>`;

  // Сценки окон, поле 324 на 132, пол на высоте 120
  const SCENES = {
    resign: () => piece('k', 258, 120, 78, B) + flag(56, 120, 1.2) + piece('k', 128, 120, 82, W, { lie: true, move: 'falls' }),
    draw: () => piece('k', 94, 120, 86, W, { move: 'from-l' }) + piece('k', 230, 120, 86, B, { move: 'from-r' }) + line('M150 66H174M150 82H174', INK, 7, 'pops'),
    new: () => piece('p', 92, 120, 58, W, { fade: 0.3 }) + '<g class="late">' + line('M96 52C118 14 172 14 194 44', INK, 5, 'dots') + line('M196 28V47L178 44', INK, 5) + '</g>' + piece('p', 200, 120, 58, W, { move: 'jumps' }) + piece('n', 262, 120, 60, B, { fade: 0.5 }),
    wipe: () => bin(162, 117, 1.35) + piece('p', 208, 46, 36, B, { turn: 38, move: 'drops' }) + piece('n', 112, 50, 40, B, { turn: -34, move: 'drops d1' }) + piece('r', 164, 36, 32, B, { turn: 12, move: 'drops d2' }),
    restore: () => piece('p', 58, 120, 50, W, { fade: 0.2, move: 'grows' }) + piece('n', 108, 120, 60, W, { fade: 0.45, move: 'grows d1' }) + piece('r', 164, 120, 60, W, { fade: 0.72, move: 'grows d2' }) + piece('k', 238, 120, 80, W, { move: 'grows d3' }) + '<g class="late">' + line('M58 48C92 14 152 12 188 30', INK, 5) + line('M176 14L190 31L169 38', INK, 5) + '</g>',
  };
  const STAR = 'M48 22L52.7 32L63.5 33.2L55.4 40.5L57.7 51.2L48 45.7L38.3 51.2L40.6 40.5L32.5 33.2L43.3 32z';
  // Картинки сообщений, поле 96 на 96
  const ICONS = {
    medal: () => `<path d="M33 48L26 82L40 74L46 84L52 56zM63 48L70 82L56 74L50 84L44 56z" fill="${B}"/><circle cx="48" cy="38" r="24" fill="${W}"/><path d="${STAR}" fill="${B}"/>`,
    level: p => piece(p, 37, 78, 54, W) + line('M62 48L72 38L82 48M62 64L72 54L82 64', W, 6, 'climbs'),
    week: () => piece('p', 26, 78, 38, B) + piece('q', 63, 78, 58, W),
    quest: () => `<rect x="26" y="20" width="44" height="58" rx="7" fill="${W}"/><rect x="37" y="14" width="22" height="12" rx="5" fill="${B}"/>` + line('M36 50L45 60L61 38', B, 6.5, 'ticks'),
    lesson: () => `<path d="M46 28C38 21 26 20 14 22V70C26 68 38 69 46 76zM50 28C58 21 70 20 82 22V70C70 68 58 69 50 76z" fill="${W}"/>` + line('M58 47L65 55L75 38', B, 6, 'ticks'),
    repeat: () => line('M24 63A29 29 0 1 0 22 36', W, 6) + `<path d="M12 26L20 46L36 34z" fill="${W}"/>` + piece('n', 49, 66, 35, W),
    file: () => `<path d="M24 16H56L74 34V80H24z" fill="${W}"/><path d="M56 16V34H74z" fill="${B}"/>` + line('M49 42V66M39 57L49 67L59 57', B, 6),
    error: () => `<path d="M43 20q5-8 10 0L83 70q4 9-6 9H19q-10 0-6-9z" fill="${W}"/>` + line('M48 38V54M48 66V66.5', B, 7.5),
  };
  // Цвет пятна за рисунком: красный для потерь и ошибок, спокойный для нейтрального, цвет темы для хорошего
  const TONE = { resign: 't-bad', wipe: 't-bad', error: 't-bad', draw: 't-mid', new: 't-mid', repeat: 't-mid', file: 't-mid' };
  const tone = kind => TONE[kind] || 't-good';

  return {
    bad: kind => tone(kind) === 't-bad',
    kinds: { scene: Object.keys(SCENES), toast: Object.keys(ICONS) },
    // Нет такого рисунка: окно откроется без него. Вопрос и сообщение важнее картинки
    scene: kind => (SCENES[kind] ? `<div class="scene ${tone(kind)}" aria-hidden="true">${back()}<svg class="act" viewBox="0 0 324 132">${SCENES[kind]()}</svg></div>` : ''),
    toast: (html, kind, piece) => `${ICONS[kind] ? `<span class="emblem ${tone(kind)}" aria-hidden="true"><svg viewBox="0 0 96 96">${ICONS[kind](piece)}</svg></span>` : ''}<span class="text">${html}</span>${back()}`,
  };
})();
