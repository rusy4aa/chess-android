// Первый запуск с 500 старыми партиями (Playwright): видна надпись, экран не замирает, виджет во время пересчёта не теряется
async page => {
  const URL = 'http://localhost:8321/app/assets/index.html', ctx = await page.context().browser().newContext({ viewport: { width: 412, height: 860 } }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => started);
  await p.evaluate(() => {
    const line = 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8'.split(' '), g = k => ({ id: Date.now() - k * 1000, bot: 'lada', side: 'w', base: C.START, drill: null, moves: [...line, ...line.slice(0, 0)], evals: [...line, 0].map((u, i) => ({ v: i * 7, best: u || 'c1g5' })), win: 'w', why: 'мат', acc: 99, foe: '', clock: '' });
    onAway(); localStorage.clear(); localStorage.setItem('chess.v1', JSON.stringify({ xp: 640, moved: true })); localStorage.setItem('chess.v1.games', JSON.stringify(Array.from({ length: 500 }, (_, k) => g(k))));
  });
  await ctx.addInitScript(() => {
    let at = 'daily'; window.seen = []; window.gap = 0; let last = performance.now();
    window.Phone = { startAt: () => { const a = at; at = ''; return a; }, notifyOk: () => true, theme() {}, icon() {}, schedule() {}, widget() {}, keepOn() {} };
    setInterval(() => { const n = performance.now(), v = document.querySelector('#view')?.textContent || ''; if (/Обновляю/.test(v)) { seen.push(v); gap = Math.max(gap, n - last); window.onPhone?.(); } last = n; }, 5);
  });
  await p.reload(); await p.waitForFunction(() => started, null, { timeout: 60000 });
  const out = await p.evaluate(() => ({ seen: new Set(seen).size, first: seen[0], gap: Math.round(gap), screen: here, games: S.games.length, strict: S.strict, counted: S.games.every(g => g.d) }));
  await p.reload(); await p.waitForFunction(() => started); out.again = await p.evaluate(() => seen.length);
  await ctx.close();
  return { errors, ok: out.seen > 0 && out.screen === 'puzzle' && out.games === 500 && out.strict && out.counted && out.again === 0, out };
}
