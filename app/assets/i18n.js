// Язык игры. Русская строка в коде служит ключом: T('Играть'). Английские строки лежат в словарях en-*.js.
// Файл грузится первым, чтобы и названия, которые считаются при загрузке, были на нужном языке. Язык меняется с перезагрузкой страницы
const I18N = (() => {
  const KEY = 'chess.v1', BACK = 'chess.back', EN = {}, missing = new Set(), page = typeof document !== 'undefined';
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const parse = raw => { try { return JSON.parse(raw); } catch { return null; } };
  const phone = () => { try { return window.Phone?.kept?.(KEY); } catch { return null; } };
  // Точное совпадение: по нему подписываем «Язык Вашего телефона»
  const speaks = k => page && new RegExp(`^${k}\\b`, 'i').test(navigator.language || '');
  const system = !page || speaks('ru') ? 'ru' : 'en';
  // Запись есть, а языка в ней нет: игру обновили с версии, где был только русский. Пустой язык: игрок ещё не выбирал
  // Из двух копий записи берём ту же, что и игра: у более свежей номер сохранения больше
  const own = page ? parse(get(KEY)) : null, copy = page ? parse(phone()) : null, was = !own || copy && (copy.rev || 0) > (own.rev || 0) ? copy : own, kept = was ? was.set?.lang ?? 'ru' : '';
  const asked = kept === 'ru' || kept === 'en', lang = asked ? kept : system, en = lang === 'en';
  if (page) document.documentElement.lang = lang;

  // Нет перевода: останется русский текст, а строка попадёт в missing.
  // Одно русское слово с разным переводом различает пометка: T('Повторить#ход'), на экране её нет
  const plain = s => s.replace(/#[а-яё]+$/, '');
  const T = (s, v) => {
    if (en && !(s in EN)) missing.add(s);
    const t = en ? EN[s] ?? plain(s) : plain(s);
    return v ? t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m) : t;
  };
  // Три русские формы, в словаре они через черту: 'партия|партии|партий': 'game|games'
  const plural = (n, a, b, c) => {
    if (en) { const [one, many = one] = T(`${a}|${b}|${c}`).split('|'); return n === 1 ? one : many; }
    const x = n % 100, y = n % 10;
    return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c;
  };
  const add = words => Object.assign(EN, words);
  // Куда вернуться после смены языка. Читается один раз
  const leave = v => { try { localStorage.setItem(BACK, v); } catch { /* откроется «Играть» */ } };
  const back = () => { const v = get(BACK); try { localStorage.removeItem(BACK); } catch { /* хранилище недоступно */ } return v; };
  return { lang, en, asked, speaks, T, plural, add, leave, back, missing };
})();
const { T, plural } = I18N;
if (typeof module !== 'undefined') module.exports = I18N;
