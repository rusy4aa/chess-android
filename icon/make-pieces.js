// Фигуры для виджета и иконки приложения из тех же контуров и тем, что в игре: node icon/make-pieces.js
const fs = require('fs'), res = __dirname + '/../app/res/', Themes = require('../app/assets/themes.js');
const { PATH } = new Function(fs.readFileSync(__dirname + '/../app/assets/pieces.js', 'utf8') + ';return Pieces')();
const NS = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const vector = (size, box, d, fill, [x, y, k], rim = '') => `<vector ${NS} android:width="${size}dp" android:height="${size}dp" android:viewportWidth="${box}" android:viewportHeight="${box}">
  <group android:translateX="${x}" android:translateY="${y}" android:scaleX="${k}" android:scaleY="${k}">
    <path android:pathData="${d}" android:fillColor="${fill}"${rim && ` android:strokeColor="${rim}" android:strokeWidth="5"`} />
  </group>
</vector>
`;
const { wp, bp, rw, rb } = Themes.colors(Themes.BASE);
for (const [side, fill, rim] of [['w', wp, rw], ['b', bp, rb]]) for (const p in PATH) fs.writeFileSync(`${res}drawable/pc_${side}${p}.xml`, vector(48, 164, PATH[p], fill, [32, 26, 1], rim));
fs.writeFileSync(`${res}drawable/ic_note.xml`, vector(24, 164, PATH.n, '#FFFFFF', [32, 19, 1]));
// Телефон показывает середину 72 из 108 и сам вырезает форму плитки
// Номер 0 это первый вход, значок основной темы
[0, ...Themes.LIST.keys()].filter(i => !i || Themes.LIST[i]).forEach(i => {
  const [tile, knight] = Themes.icon(i || Themes.BASE);
  fs.writeFileSync(`${res}drawable/icon_fg${i}.xml`, vector(108, 108, PATH.n, knight, [38.75, 34.8, 0.305]));
  fs.writeFileSync(`${res}drawable/icon_bg${i}.xml`, `<shape ${NS}><solid android:color="${tile}" /></shape>\n`);
  fs.writeFileSync(`${res}mipmap-anydpi-v26/ic_${i}.xml`, `<adaptive-icon ${NS}>
    <background android:drawable="@drawable/icon_bg${i}" />
    <foreground android:drawable="@drawable/icon_fg${i}" />
    <monochrome android:drawable="@drawable/icon_fg${i}" />
</adaptive-icon>
`);
});
