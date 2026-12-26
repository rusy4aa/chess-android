// Значки соперников: у каждой темы свой рисунок и свои цвета, соперника отличают фигура и оттенок плитки
const Faces = (() => {
  const mix = (a, b, p) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('');
  const leaf = (x, y, turn, size) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size})"><path d="M0 0C6-8 16-8 22 0C16 8 6 8 0 0Z"/><path d="M2 0H18" stroke="var(--tile)" stroke-width="1.4"/></g>`;
  const star = (x, y, r) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;
  // По названию темы, а не по номеру: плитка, узор, фигура, светлая ли плитка, рисунок в поле 48×48
  const ART = {
    'Палисандр': ['#7a443f', '#a8685d', '#fff6ec', 0, `<g fill="none" stroke="var(--art)" stroke-width="2.6">${[6, 13, 20, 27, 34, 41, 48].map(r => `<ellipse cx="6" cy="42" rx="${r * 1.15}" ry="${r}" transform="rotate(-32 6 42)"/>`).join('')}</g>`],
    'Уголь': ['#46515c', '#6b7986', '#ffffff', 0, '<path d="M0 0H22L10 16Z"/><path d="M22 0H48L36 14Z" opacity=".45"/><path d="M48 0V24L36 14Z" opacity=".9"/><path d="M0 24L10 16L14 34L0 48Z" opacity=".5"/><path d="M48 24V48H30L38 32Z" opacity=".55"/><path d="M0 48L14 34L30 48Z"/>'],
    'Песок': ['#e2b57f', '#c78a52', '#33291f', 1, '<circle cx="38" cy="10" r="6.5" fill="#fbe9c8"/><path d="M0 26C10 16 18 18 26 25S42 32 48 24V48H0Z" opacity=".45"/><path d="M0 37C12 27 24 38 34 36S44 32 48 33V48H0Z"/>'],
    'Небо': ['#8fc6f3', '#ffffff', '#0a2258', 1, '<path d="M-4 18a5 5 0 0 1 5-6a7 7 0 0 1 13-1a5 5 0 0 1 3 9H-2Z" opacity=".9"/><path d="M30 12a4 4 0 0 1 4-4a6 6 0 0 1 11 0a4 4 0 0 1 6 5H31Z" opacity=".6"/><path d="M-3 48V40a7 7 0 0 1 10-3a9 9 0 0 1 16 2a7 7 0 0 1 10-1a9 9 0 0 1 17 0V48Z" opacity=".85"/>'],
    'Полночь': ['#173a5e', '#8fc3e6', '#f0f4f8', 0, `<path d="M9 4A8 8 0 1 0 18 13A7 7 0 0 1 9 4Z"/>${star(38, 9, 5)}${star(42, 24, 3)}${star(6, 31, 3.4)}${star(28, 5, 2.4)}${star(41, 40, 3.4)}`],
    'Сад': ['#2f5d3b', '#6fa877', '#ffffff', 0, leaf(-2, 12, -28, 0.9) + leaf(2, 30, -75, 0.7) + leaf(49, 16, 215, 0.85) + leaf(50, 34, 190, 0.75) + leaf(4, 49, -20, 0.8) + leaf(46, 50, 215, 0.75)],
  };
  const look = (theme, tile) => {
    const [base, art, piece, light] = ART[theme] || ART['Палисандр'], own = mix(base, mix(tile, '#ffffff', light ? 0.42 : 0.86), 0.64);
    return { tile: own, art: mix(art, own, light ? 0.8 : 0.62), piece };
  };
  const html = (theme, tile, piece) => {
    const c = look(theme, tile);
    return `<span class="mini face" style="--tile:${c.tile};--art:${c.art};--tw:${c.piece}"><svg class="art" viewBox="0 0 48 48" aria-hidden="true">${(ART[theme] || ART['Палисандр'])[4]}</svg>${piece}</span>`;
  };
  return { ART, look, html };
})();
if (typeof module !== 'undefined') module.exports = Faces;
