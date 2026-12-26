// Помощники для проверки в браузере: вставить в консоль страницы. В APK не попадают
window.myTurn = async g => { for (let k = 0; k < 300 && !g.over && (cur(g).t !== g.side || !g.evals[g.moves.length] || g.busy); k++) await wait(50); };
window.autoplay = async (pickMove = e => e.best) => {
  const g = G;
  while (G === g && !g.over) {
    await myTurn(g);
    if (g.over || G !== g) break;
    const u = pickMove(g.evals[g.moves.length], g);
    g.board.onMove(C.find(cur(g), u));
    await wait(30);
  }
  return g;
};
window.dataLoad = async () => { if (!PUZ.list.length) { PUZ = await (await fetch('puzzles.json')).json(); BOOK = await (await fetch('openings.json')).json(); } };
