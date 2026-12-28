// Наборы фигур: плоские силуэты
const Pieces = (() => {
  // Классика: одно основание у всех, на поле 100×162 от -26. Первый контур — силуэт, остальные — детали (глаз, прорезь, шарики)
  const PATH = {
    p: 'M50 0A23 23 0 0 1 63 42H72a6 6 0 0 1 0 12H64C65 78 73 93 88 104V112H94q6 0 6 6V130q0 6-6 6H6q-6 0-6-6V118q0-6 6-6H12V104C27 93 35 78 36 54H28a6 6 0 0 1 0-12H37A23 23 0 0 1 50 0z',
    n: 'M54-15L64 3C78 7 88 17 92 31L86 34C92 43 95 54 95 65L89 68C93 80 92 92 88 104V112H94q6 0 6 6V130q0 6-6 6H6q-6 0-6-6V118q0-6 6-6H12V104C14 90 25 83 36 73C46 64 51 57 50 47C43 53 36 55 29 56L21 66C13 69 2 63 1 54C0 46 6 41 10 33C16 19 26 9 42 4zM30 28C33 31 39 30 42 24C37 21 32 23 30 28z',
    b: 'M50-20a8.500 8.500 0 0 1 5.500 15C73 8 84 28 73 48H76a6 6 0 0 1 0 12H66C67 82 75 94 88 104V112H94q6 0 6 6V130q0 6-6 6H6q-6 0-6-6V118q0-6 6-6H12V104C25 94 33 82 34 60H24a6 6 0 0 1 0-12H27C16 28 27 8 44.500-5A8.500 8.500 0 0 1 50-20zM36 16L52 40L59.500 35L43 11z',
    r: 'M10 0H30V13H41V0H59V13H70V0H90V28q0 8-8 8H74L78 94L88 104V112H94q6 0 6 6V130q0 6-6 6H6q-6 0-6-6V118q0-6 6-6H12V104L22 94L26 36H18q-8 0-8-8z',
    q: 'M50-12L62 27L77 0L80 30L99 14L79 56a6 6 0 0 1-2 12H68C69 86 76 96 88 104V112H94q6 0 6 6V130q0 6-6 6H6q-6 0-6-6V118q0-6 6-6H12V104C24 96 31 86 32 68H23a6 6 0 0 1-2-12L1 14L20 30L23 0L38 27zM50-23a7 7 0 1 1-.1 0zM77-9a7 7 0 1 1-.1 0zM23-9a7 7 0 1 1-.1 0zM97 6a6 6 0 1 1-.1 0zM3 6a6 6 0 1 1-.1 0z',
    k: 'M43-23H57L55-14L66-16V-3L55-5V9C70 9 84 13 94 21L78 56a6 6 0 0 1-1 12H68C69 86 76 96 88 104V112H94q6 0 6 6V130q0 6-6 6H6q-6 0-6-6V118q0-6 6-6H12V104C24 96 31 86 32 68H23a6 6 0 0 1-1-12L6 21C16 13 30 9 45 9V-5L34-3V-16L45-14z',
  };
  // Сёгун, поле 100×100: шлем с рогами, веер, пагода, капля, конь, соломенная шляпа. Просветы между частями закрывает контур
  const STAND = 'M21 85H79C80 89 82 92 85 96H15C18 92 20 89 21 85z';
  const SAMURAI = {
    p: ['M50 19C57 29 70 39 85 45C77 51 64 53 50 53C36 53 23 51 15 45C30 39 43 29 50 19zM40 57H60C60 67 66 74 73 81H27C34 74 40 67 40 57z', STAND],
    r: ['M50 5C54 15 66 23 81 21C80 29 75 33 69 34H31C25 33 20 29 19 21C34 23 46 15 50 5zM35 38H65V48H35zM34 52H66C72 57 82 59 91 56C89 65 84 69 77 70H23C16 69 11 65 9 56C18 59 28 57 34 52zM29 74H71V81H29z', STAND],
    n: ['M36 81C35 66 47 59 50 47C43 52 36 51 30 56C23 60 13 55 15 46C18 37 27 32 32 22L36 7L45 17C57 20 64 31 63 47C62 60 64 72 69 81zM52 13C64 11 74 17 78 28C72 26 67 27 65 30C62 23 58 17 52 13zM67.5 33C77 32 86 39 88 50C81 46 74 46 68 49C68.5 43 68.5 38 67.5 33zM67 53C77 53 86 61 87 73C81 68 75 68 71 71C69 65 67.5 59 67 53z', STAND],
    b: ['M50 5C53 18 70 26 70 42C70 53 61 59 50 59C39 59 30 53 30 42C30 26 47 18 50 5zM27 63H73C71 69 68 71 63 71H37C32 71 29 69 27 63zM41 75H59L68 81H32z', STAND],
    q: ['M62.7 55.1L96.7 52.7Q97.8 39.5 88.0 30.4L61.3 51.6zM58.8 48.5L85.6 27.3Q78.9 15.7 65.8 13.7L55.7 46.3zM51.9 45.1L62.0 12.6Q50.0 6.8 38.0 12.6L48.1 45.1zM44.3 46.3L34.2 13.7Q21.1 15.7 14.4 27.3L41.2 48.5zM38.7 51.6L12.0 30.4Q2.2 39.5 3.3 52.7L37.3 55.1zM50 50C54 50 57 53 57 57C57 60 56 62 57 65C59 72 64 77 71 81H29C36 77 41 72 43 65C44 62 43 60 43 57C43 53 46 50 50 50z', STAND],
    k: ['M47.5 37C29 35 13 23 12 1C21 17 33 25 47.5 27zM52.5 37C71 35 87 23 88 1C79 17 67 25 52.5 27zM50 5C55 5 59 9 59 14C59 19 55 23 50 23C45 23 41 19 41 14C41 9 45 5 50 5zM26 57C26 46 36 41 50 41C64 41 74 46 74 57zM22 55C19 59 14 61 7 61C8 71 15 78 25 81H33V61H22zM78 55C81 59 86 61 93 61C92 71 85 78 75 81H67V61H78zM37 61H63V70C63 77 57 81 50 81C43 81 37 77 37 70z', STAND],
  };
  const SAMURAI_MARK = {
    k: '<path class="ln" d="M42 67L47 69M58 67L53 69" stroke-width="4.5"/>',
    n: '<path class="ln" d="M35 31C39 32 43 30 45 27M25 38L34 50" stroke-width="4.5"/>',
    b: '<path class="ln" d="M46 47L64 29.5" stroke-width="4.5"/>',
  };
  // Гвардия, контуры на поле «Классики»: король с круглой короной, крестом и щитом, ферзь с зубчатой короной и тонкой талией, башня с воротами, слон в митре, конь с гребнем, стражник в каске
  const STRAZHA_FOOT = 'M10 113H90q4 0 5 4l5 13v6H0v-6l5-13q1-4 5-4z';
  const STRAZHA = {
    p: ['M50 0L56 12C70 14 78 25 80 40H88q5 0 5 5t-5 5H12q-5 0-5-5t5-5H20C22 25 30 14 44 12z', 'M27 54H73V64C73 74 68 80 62 84C76 88 84 98 86 109H14C16 98 24 88 38 84C32 80 27 74 27 64z', STRAZHA_FOOT],
    r: ['M8-14H28V0H40V-14H60V0H72V-14H92V20L82 32H18L8 20z', 'M20 36H80L86 109H14z', STRAZHA_FOOT],
    n: ['M36-25L52-8L68-8L69 4L82 4L80 17L92 20L87 32L98 40L91 52L97 64L89 74C88 88 89 98 90 109H18C18 90 32 80 42 62C35 65 29 68 24 77L9 73C1 67-1 58 4 49L22 12C25 4 30-3 35-7z', STRAZHA_FOOT],
    b: ['M50-26C70-10 82 12 75 42H25C18 12 30-10 50-26z', 'M20 46H80V57H20z', 'M33 61H67C68 82 76 97 88 109H12C24 97 32 82 33 61z', STRAZHA_FOOT],
    q: ['M24 42L2-2L27 16L27-14L42 12L50-20L58 12L73-14L73 16L98-2L76 42z', 'M50-27a7 7 0 1 1-.1 0zM27-22a6 6 0 1 1-.1 0zM73-22a6 6 0 1 1-.1 0zM2-10a6 6 0 1 1-.1 0zM98-10a6 6 0 1 1-.1 0z', 'M24 46H76V56H24z', 'M37 60H63C61 76 65 84 72 92C78 98 84 103 88 109H12C16 103 22 98 28 92C35 84 39 76 37 60z', STRAZHA_FOOT],
    k: ['M44-27H56V-18H66V-7H56V6H44V-7H34V-18H44z', 'M22 42C0 30 2 4 26 4C38 4 46 10 50 18C54 10 62 4 74 4C98 4 100 30 78 42z', 'M20 46H80V57H20z', 'M24 61H76C88 72 93 90 94 109H6C7 90 12 72 24 61z', STRAZHA_FOOT],
  };
  const STRAZHA_MARK = {
    p: '<path d="M31 59L46 62V69H37zM69 59L54 62V69H63z" stroke="none"/><path d="M24 98H40M60 98H76" class="ln" stroke-width="5"/>',
    r: '<path d="M34 109V80Q34 62 50 62Q66 62 66 80V109z" stroke="none"/><path d="M50 62V109M34 88H66" class="own" stroke-width="5" stroke-linecap="butt"/><path d="M24 46H76" class="ln" stroke-width="5"/>',
    n: '<path d="M27 24L46 17L42 29L33 30z" stroke="none"/><path d="M14 43L33 57M56 8C49 28 50 42 58 56" class="ln" stroke-width="5"/><path d="M68 20C76 44 76 66 70 86" class="ln" stroke-width="5"/>',
    b: '<path d="M50-4V32M38 10H62" class="ln" stroke-width="7"/><path d="M50 72V100" class="ln" stroke-width="5"/>',
    q: '<path d="M50 70L56 82L50 96L44 82z" stroke="none"/>',
    k: '<path d="M33 68H67V84Q67 99 50 107Q33 99 33 84z" stroke="none"/><path d="M50 68V107M33 82H67" class="own" stroke-width="5" stroke-linecap="butt"/><path d="M50 18V38M28 16Q24 24 32 33M72 16Q76 24 68 33" class="ln" stroke-width="5"/>',
  };
  // Цитадель, контуры на поле «Классики»: стрельчатые арки, шпили, ступенчатое основание
  const GOTIKA_FOOT = 'M0 136V112L8 90L16 108H84L92 90L100 112V136H63V133Q63 124 50 116Q37 124 37 133V136H0z';
  const GOTIKA = {
    p: ['M50 6Q53 16 62 21Q66 28 64 36A17 17 0 1 1 58 66H42A17 17 0 1 1 36 36Q34 28 38 21Q47 16 50 6z', 'M24 64H76V74H69C70 88 78 98 90 108H10C22 98 30 88 31 74H24z', 'M0 136V120L10 106H90L100 120V136H0z'],
    r: ['M12 42V8L22-12L32 8V18H39V0L50-26L61 0V18H68V8L78-12L88 8V42L78 53V110H22V53z', GOTIKA_FOOT],
    n: ['M40-26L53-4L66-17L68 3L84-5L82 16L97 13L90 34L100 38L90 52C94 74 90 94 84 110H18C18 88 40 78 46 52L30 58L20 70L4 62L2 48L22 18L34 0z', GOTIKA_FOOT],
    b: ['M50-26L58-14L50-2L42-14z', 'M50-10Q58 8 72 20Q86 36 74 58H26Q14 36 28 20Q42 8 50-10z', 'M18 54H82V66H68C68 86 74 98 82 110H18C26 98 32 86 32 66H18z', GOTIKA_FOOT],
    q: ['M22 64L0 4L24 26L27-14L41 20L50-26L59 20L73-14L76 26L100 4L78 64z', 'M24 62H76V73H68C68 90 73 100 80 110H20C27 100 32 90 32 73H24z', GOTIKA_FOOT],
    k: ['M42 34L46 0L31 3V-14L46-10L42-27H58L54-10L69-14V3L54 0L58 34z', 'M20 68L1 36C1 24 12 16 21 4C36 12 44 20 50 30C56 20 64 12 79 4C88 16 99 24 99 36L80 68z', 'M24 62H76V73H68C68 90 73 100 80 110H20C27 100 32 90 32 73H24z', GOTIKA_FOOT],
  };
  const GOTIKA_MARK = {
    r: '<path d="M40 96V72Q40 62 50 54Q60 62 60 72V96z" stroke="none"/>',
    n: '<path d="M30 28L47 21L43 33z" stroke="none"/><path d="M68 24C76 42 77 60 72 80" class="ln" stroke-width="7"/>',
    b: '<path d="M45 40L58 16" class="ln" stroke-width="7"/>',
    q: '<path d="M28 52H72" class="ln" stroke-width="7"/>',
    k: '<path d="M27 54H73" class="ln" stroke-width="7"/>',
  };
  // Голем, контуры на поле «Классики»: каменные воины. Пешка со щитом, конь с трещиной, маг с посохом, живая башня, королева, король на троне.
  // Правая сторона в тени; глаза (eye) красит style.css, под капюшоном мага они свои
  const GOLEM_FOOT = ['M14 108H86L90 118H10z', 'M4 121H97L100 127V136H0V125z'], GOLEM_SHADE = '<path d="M22 121L27 128L24 135" class="ln" stroke-width="3.5"/><path d="M66 121H97L100 127V136H62z" stroke="none" opacity="0.22"/><path d="M66 108H86L90 118H64z" stroke="none" opacity="0.22"/>';
  const GOLEM = {
    p: ['M50 6L62 10L70 22L71 46L62 54L38 54L29 46L30 22L38 10z', 'M50 58L64 58L80 64L86 76L80 88L76 106L24 106L20 88L14 76L20 64L36 58z', ...GOLEM_FOOT],
    r: ['M12-16H31V-4H41V-16H59V-4H69V-16H88V16L80 28H20L12 16z', 'M22 32H78V42H93L99 50V84L88 92L83 87V105H17V87L12 92L1 84V50L7 42H22z', ...GOLEM_FOOT],
    n: ['M40 -26L52 -9L62 -17L65 -5L77 -4L78 11L88 14L88 31L97 35L95 53L89 56L92 74L86 77L88 105L16 105L19 90L35 75L47 59L44 54L33 60L24 73L10 69L1 56L6 43L18 29L26 9L35 0z', ...GOLEM_FOOT],
    b: ['M50 -27L60 -11L73 8L79 30L74 48L26 48L21 30L27 8L40 -11z', 'M50 52L70 52L82 64L82 84L88 105L12 105L18 84L18 64L30 52z', 'M95-24L105-9L99 3V105H91V3L85-9z', ...GOLEM_FOOT],
    q: ['M24 17L9 -15L30 -1L34 -22L45 -4L50 -27L55 -4L66 -22L70 -1L91 -15L76 17z', 'M31 21H69V38L59 50H41L31 38z', 'M42 54H58L78 38L88 52L69 70L62 78L75 90L88 105H12L25 90L38 78L31 70L12 52L22 38z', ...GOLEM_FOOT],
    k: ['M45-27H55V-21H62V-12H55V-5H45V-12H38V-21H45z', 'M29 18L24 -6L39 5L50 -3L61 5L76 -6L71 18z', 'M4 105V14L13-4L22 14V22H78V14L87-4L96 14V105z', ...GOLEM_FOOT],
  };
  const GOLEM_MARK = {
    p: '<path d="M54 7L62 10L70 22L71 46L62 54L56 54L58 30z" stroke="none" opacity="0.2"/><path d="M62 58L80 64L86 76L80 88L76 106L62 106L68 80z" stroke="none" opacity="0.2"/><path d="M36 30H64M50 30V44" class="ln" stroke-width="6"/><path d="M36 70H64V83Q63 95 50 102Q37 95 36 83zM50 72V98" class="ln" stroke-width="5"/>' + GOLEM_SHADE,
    r: '<path d="M69-16H88V16L80 28H64L70 12z" stroke="none" opacity="0.2"/><path d="M78 42H93L99 50V84L88 92L83 87V105H66L72 70z" stroke="none" opacity="0.2"/><path d="M27 2L45 9V17H34L27 12zM73 2L55 9V17H66L73 12z" class="eye" stroke="none"/><path d="M20 54V84M80 54V84" class="ln" stroke-width="5"/><path d="M34 48H66M50 48V60M34 62H66" class="ln" stroke-width="4"/><path d="M38 105V88Q38 76 50 72Q62 76 62 88V105z" stroke="none"/>' + GOLEM_SHADE,
    n: '<path d="M62 -17L65 -5L77 -4L78 11L88 14L88 31L97 35L95 53L89 56L92 74L86 77L88 105L66 105L74 70L68 30L58 4z" stroke="none" opacity="0.2"/><path d="M27 23L44 16L42 28L31 30z" class="eye" stroke="none"/><path d="M9 45L30 58M42-2L22 34" class="ln" stroke-width="5"/><path d="M62 34L55 48L64 58L56 72L62 86" class="ln" stroke-width="4.5"/>' + GOLEM_SHADE,
    b: '<path d="M50 -27L60 -11L73 8L79 30L74 48L62 48L66 26z" stroke="none" opacity="0.2"/><path d="M70 52L82 64L82 84L88 105L66 105L70 74z" stroke="none" opacity="0.2"/><path d="M50 0L64 18L65 34L56 44L44 44L35 34L36 18z" fill="#17130f" stroke="none"/><path d="M38 21L47 25V30L39 28zM62 21L53 25V30L61 28z" fill="#eab65a" stroke="none"/><path d="M32 62L50 78L68 62M50 78V104" class="ln" stroke-width="5"/>' + GOLEM_SHADE,
    q: '<path d="M50 -27L55 -4L66 -22L70 -1L91 -15L76 17L60 17z" stroke="none" opacity="0.2"/><path d="M62 78L75 90L88 105L62 105L56 80z" stroke="none" opacity="0.2"/><path d="M78 38L88 52L69 70L62 78L58 66z" stroke="none" opacity="0.2"/><path d="M36 28L46 31V36L38 34zM64 28L54 31V36L62 34z" class="eye" stroke="none"/><path d="M50 60L57 69L50 78L43 69z" stroke="none"/><path d="M50 86V104M34 92L28 104M66 92L72 104" class="ln" stroke-width="4"/>' + GOLEM_SHADE,
    k: '<path d="M4 105V14L13-4L22 14V105zM78 105V14L87-4L96 14V105z" stroke="none" opacity="0.3"/><path d="M22 26V104M78 26V104" class="ln" stroke-width="4"/><path d="M33 28L46 32V38H37zM67 28L54 32V38H63z" class="eye" stroke="none"/><path d="M33 46L43 43L50 47L57 43L67 46L61 64L50 76L39 64z" stroke="none" opacity="0.34"/><path d="M33 46L43 43L50 47L57 43L67 46L61 64L50 76L39 64z" class="ln" stroke-width="4"/><path d="M24 66L37 60M76 66L63 60" class="ln" stroke-width="5"/><path d="M50 84V104" class="ln" stroke-width="6"/>' + GOLEM_SHADE,
  };
  const draw = body => Object.fromEntries(Object.entries(body).map(([k, a]) => [k, a.map(d => `<path d="${d}"/>`).join('')]));
  // Название, поле рисунка (чем оно больше, тем мельче фигура в клетке), контуры, линии поверх.
  // Номер набора хранится у игрока, поэтому порядок не менять, новые только в конец
  const SETS = [
    ['Классика', '-32 -26 164 164', Object.fromEntries(Object.entries(PATH).map(([k, d]) => [k, `<path d="${d}"/>`])), {}],
    ['Сёгун', '-6 -9 112 112', draw(SAMURAI), SAMURAI_MARK],
    ['Гвардия', '-43 -35 186 186', draw(STRAZHA), STRAZHA_MARK],
    ['Цитадель', '-43 -35 186 186', draw(GOTIKA), GOTIKA_MARK],
    ['Голем', '-37 -31 174 174', draw(GOLEM), GOLEM_MARK],
  ];
  let set = 0;
  const svg = (x, k = set) => {
    const t = x.toLowerCase(), [, field, shape, mark] = SETS[k];
    return `<svg class="pc ${x === t ? 'bp' : 'wp'} set-${k}" viewBox="${field}" aria-hidden="true"><g class="rim">${shape[t]}</g><g class="body">${shape[t]}</g><g class="mark">${mark[t] || ''}</g></svg>`;
  };
  return { svg, use: k => { set = SETS[k] ? k : 0; }, PATH, SETS };
})();
