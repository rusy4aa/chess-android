// Дебютный тренажёр: общеизвестные ходы теории, пояснения свои. side — за кого играет ученик
(function (root) {
  const COURSE = [
    { id: 'italian', name: 'Итальянская партия', side: 'w', idea: 'Слон на c4 смотрит на f7, самое слабое место чёрных. Вы быстро развиваетесь и готовите рокировку.', lines: [
      ['Тихий вариант', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O'],
      ['Защита двух коней', 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6'],
      ['Гамбит Эванса', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O']] },
    { id: 'spanish', name: 'Испанская партия', side: 'w', idea: 'Слон на b5 давит на коня, который защищает e5. Игра долгая, с упорной борьбой за центр.', lines: [
      ['Закрытый вариант', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O'],
      ['Разменный вариант', 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4 exd4 Nxd4'],
      ['Берлинская защита', 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 Re1 Nd6 Nxe5 Be7 Bf1']] },
    { id: 'scotch', name: 'Шотландская партия', side: 'w', idea: 'Вы сразу вскрываете центр ходом d4 и получаете свободу для фигур.', lines: [
      ['Главный вариант', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4'],
      ['Ответ слоном c5', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3 Nge7 Bc4']] },
    { id: 'qgambit', name: 'Ферзевый гамбит', side: 'w', idea: 'Пешка c4 отвлекает чёрную пешку d5 от центра. Взятую пешку почти всегда можно вернуть.', lines: [
      ['Отказанный гамбит', 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4'],
      ['Принятый гамбит', 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6'],
      ['Славянская защита', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4']] },
    { id: 'london', name: 'Лондонская система', side: 'w', idea: 'Одна и та же надёжная расстановка почти против любой защиты: слон f4, пешки d4, e3, c3.', lines: [
      ['Против d5', 'd4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6 Ngf3 Bd6 Bg3'],
      ['Против g6', 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3']] },
    { id: 'english', name: 'Английское начало', side: 'w', idea: 'Вы берёте под контроль d5 с фланга, а слон на g2 бьёт через всю доску.', lines: [
      ['Четыре коня', 'c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5 cxd5 Nxd5 Bg2 Nb6 O-O']] },
    { id: 'sicilian', name: 'Сицилианская защита', side: 'b', idea: 'Чёрные меняют фланговую пешку c на центральную и играют на победу с первых ходов.', lines: [
      ['Вариант Найдорфа', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'],
      ['Вариант дракона', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O'],
      ['Против c3', 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6']] },
    { id: 'french', name: 'Французская защита', side: 'b', idea: 'Крепкая пешечная цепь и давление на d4. Главная забота чёрных — слон c8.', lines: [
      ['Классический вариант', 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7'],
      ['Закрытый вариант', 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6'],
      ['Разменный вариант', 'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6']] },
    { id: 'caro', name: 'Защита Каро-Канн', side: 'b', idea: 'Так же прочно, как во французской, но слон c8 выходит на свободу.', lines: [
      ['Классический вариант', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7'],
      ['Закрытый вариант', 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5']] },
    { id: 'petroff', name: 'Русская партия', side: 'b', idea: 'Вместо защиты своей пешки чёрные сразу нападают на чужую. Важно не спешить с взятием на e4.', lines: [
      ['Главный вариант', 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3 Nc6']] },
    { id: 'kid', name: 'Староиндийская защита', side: 'b', idea: 'Белым отдают центр, чтобы потом подорвать его и атаковать короля.', lines: [
      ['Классический вариант', 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6']] },
    { id: 'nimzo', name: 'Защита Нимцовича', side: 'b', idea: 'Слон на b4 связывает коня и не даёт белым легко сыграть e4.', lines: [
      ['Вариант с e3', 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5'],
      ['Вариант с ферзём c2', 'd4 Nf6 c4 e6 Nc3 Bb4 Qc2 O-O a3 Bxc3+ Qxc3 b6']] },
  ];
  if (typeof module !== 'undefined') module.exports = COURSE;
  else root.COURSE = COURSE;
})(this);
