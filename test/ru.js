// Готовит браузер к сценариям, которым первый вход не нужен: язык уже выбран, русский. В запускающем скрипте: require('./ru.js')(browser).
// Запись ставится последней, перед открытием страницы: если сценарий положил свою, она остаётся. Один раз: сценарий может сам стереть запись, чтобы проверить восстановление. Для test/lang.js не подключать
module.exports = browser => {
  const make = browser.newContext.bind(browser);
  const ru = () => { try { if (localStorage.getItem('test.ru')) return; localStorage.setItem('test.ru', '1'); if (!localStorage.getItem('chess.v1')) localStorage.setItem('chess.v1', '{"set":{"lang":"ru","look":3,"bot":"timur","coords":true,"faces":4}}'); } catch { /* пустая страница */ } };
  browser.newContext = async o => {
    const ctx = await make({ locale: 'ru-RU', ...o }), page = ctx.newPage.bind(ctx);
    let ready = false;
    ctx.newPage = async () => {
      const p = await page(), go = p.goto.bind(p);
      p.goto = async (...a) => { if (!ready) { ready = true; await ctx.addInitScript(ru); } return go(...a); };
      return p;
    };
    return ctx;
  };
  return browser;
};
