import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../game.js';

const people = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `J${i}`, monster: i }));
const rules = (extra = {}) => ({ ...G.DEFAULT_RULES, ...extra });
const playAll = (g, points) => {
  while (!g.ended) {
    const h = G.openHouses(g, G.current(g))[0];
    g = G.mark(g, h, points(g, h));
  }
  return g;
};

test('aceita só de 2 a 8 jogadores', () => {
  assert.throws(() => G.newGame(people(1)));
  assert.throws(() => G.newGame(people(9)));
  assert.equal(G.newGame(people(8)).players.length, 8);
});

test('valores de cada casa', () => {
  const pts = (h, r = rules()) => G.options(r, h).map((o) => o.points);
  assert.deepEqual(pts('n4'), [4, 8, 12, 16, 20]);
  assert.deepEqual(pts('full'), [20, 30]);
  assert.deepEqual(pts('quadra'), [30, 40]);
  assert.deepEqual(pts('seguida'), [40, 50]);
  assert.deepEqual(pts('quina'), [50, 80]);
  assert.deepEqual(pts('general'), [60, 100]);
  assert.deepEqual(pts('general', rules({ maoVence: true })), [60]);
});

test('marcar soma e passa a vez; recusa valor impossível', () => {
  let g = G.newGame(people(2));
  assert.throws(() => G.mark(g, 'n4', 5));
  g = G.mark(g, 'n4', 12);
  assert.equal(G.total(g.players[0]), 12);
  assert.equal(g.turn, 1);
  g = G.mark(g, 'full', 0);
  assert.throws(() => G.mark(g, 'n4', 4), /já marcada/);
});

test('partida de 8 jogadores termina em 88 marcações e empate divide a vitória', () => {
  const g = playAll(G.newGame(people(8)), (_, h) => G.options(rules(), h)[0].points);
  assert.equal(g.history.length, 88);
  assert.equal(G.winners(g).length, 8);
});

test('colocações com empate no meio', () => {
  const g = G.newGame(people(4));
  [50, 20, 20, 5].forEach((v, i) => { g.players[i].scores = { x: v }; });
  assert.deepEqual(G.ranking(g).map((x) => x.place), [1, 2, 2, 4]);
});

test('se ligado, General de mão vence mesmo com menos pontos, e pode ser desfeito', () => {
  let g = G.mark(G.newGame(people(2), rules({ maoVence: true })), 'general', 60);
  const before = g;
  g = G.winByMao(g);
  assert.deepEqual(G.winners(g).map((p) => p.id), ['p1']);
  assert.deepEqual(G.undo(g), before);
  assert.throws(() => G.winByMao(G.newGame(people(2))));
});

test('General duplo só pontua depois do General', () => {
  let g = G.newGame(people(2), rules({ duplo: true }));
  assert.throws(() => G.mark(g, 'duplo', 100));
  assert.equal(G.mark(g, 'duplo', 0).players[0].scores.duplo, 0);
  g = G.mark(G.mark(g, 'general', 60), 'n1', 1);
  g = G.mark(g, 'duplo', 100);
  assert.equal(G.total(g.players[0]), 160);
  assert.throws(() => G.correct(g, 'p0', 'general', 'general', 0), /duplo/);
});

test('corrigir valor ou casa não muda a vez', () => {
  let g = G.mark(G.newGame(people(2)), 'n4', 12);
  g = G.correct(g, 'p0', 'n4', 'n4', 16);
  assert.equal(G.total(g.players[0]), 16);
  g = G.correct(g, 'p0', 'n4', 'n3', 9);
  assert.deepEqual(g.players[0].scores, { n3: 9 });
  assert.equal(g.turn, 1);
});

test('corrigir depois do fim refaz a classificação', () => {
  let g = playAll(G.newGame(people(2)), () => 0);
  g = G.correct(g, 'p1', 'n6', 'n6', 30);
  assert.deepEqual(G.winners(g).map((p) => p.id), ['p1']);
});

test('quem sai é pulado e não vence; sobrar um encerra', () => {
  let g = G.mark(G.newGame(people(3)), 'general', 60);
  g = G.leave(g, 'p1');
  assert.equal(g.turn, 2);
  g = G.mark(g, 'n1', 1);
  assert.equal(g.turn, 0);
  g = G.leave(g, 'p0');
  assert.equal(g.ended, true);
  assert.deepEqual(G.winners(g).map((p) => p.id), ['p2']);
});

test('desfazer tudo volta ao início', () => {
  const start = G.newGame(people(3));
  let g = playAll(start, () => 0);
  while (g.history.length) g = G.undo(g);
  assert.deepEqual(g, start);
});

test('partida salva na primeira versão continua com a Quina disponível', () => {
  const old = { ...G.newGame(people(2)), rules: { seguida: [20, 25], full: [30, 35], quadra: [40, 45], general: 50, bocaVence: true, duplo: false }, bocaWinner: null, history: [{}] };
  delete old.maoWinner;
  old.players[0].scores = { full: 35 };
  const g = G.migrate(old);
  assert.equal(G.total(g.players[0]), 35);
  assert.equal(G.mark(g, 'quina', 50).players[0].scores.quina, 50);
  assert.equal(G.migrate(g), g);
});

test('pontos que ainda dá para fazer', () => {
  let g = G.newGame(people(2));
  // 1 a 6 com cinco dados (105) + especiais de mão (30 + 40 + 50 + 80 + 100)
  assert.equal(G.potential(g, g.players[0]), 405);
  g = G.mark(g, 'general', 0);
  assert.equal(G.potential(g, g.players[0]), 305);
  let d = G.newGame(people(2), rules({ duplo: true }));
  assert.equal(G.potential(d, d.players[0]), 505);
  d = G.mark(d, 'general', 0);
  assert.equal(G.potential(d, d.players[0]), 305);
});

test('partida da segunda versão continua com os valores com que começou', () => {
  const v2 = { seguida: 20, full: 30, quadra: 40, quina: 50, general: 60, mao: 10, maoVence: false, duplo: false };
  const start = { ...G.newGame(people(2)), rules: v2 };
  const { history, ...before } = structuredClone(start);
  const old = { ...start, turn: 1, history: [before] };
  old.players[0].scores = { full: 40 };
  const g = G.migrate(old);
  assert.deepEqual(G.options(g.rules, 'general').map((o) => o.points), [60, 70]);
  assert.equal(G.mark(g, 'full', 40).players[1].scores.full, 40);
  assert.deepEqual(G.undo(g).rules.seguida, [20, 30]);
});

test('primeiro comemora e último sofre só depois da primeira rodada', () => {
  let g = G.newGame(people(3));
  assert.deepEqual(G.spirits(g), { lead: [], last: null, angry: [] });
  g = G.mark(g, 'n6', 30);
  assert.deepEqual(G.spirits(g), { lead: ['p0'], last: null, angry: [] });
  g = G.mark(G.mark(g, 'n6', 30), 'n1', 1);
  assert.deepEqual(G.spirits(g), { lead: ['p0', 'p1'], last: 'p2', angry: [] });
  g.players[1].scores = { n1: 1 };
  assert.equal(G.spirits(g).last, null); // empate em último: ninguém chora
});

test('momento de tela cheia segue a prioridade combinada', () => {
  const play = (g, h, v) => [G.highlight(g, G.mark(g, h, v), h, v), G.mark(g, h, v)];
  let g = G.newGame(people(2)); let k;
  [k, g] = play(g, 'full', 30); assert.equal(k, 'mao'); // ainda não há liderança na primeira rodada
  [k, g] = play(g, 'seguida', 40); assert.equal(k, 'lideranca');
  [k, g] = play(g, 'general', 0); assert.equal(k, 'bomba');
  [k, g] = play(g, 'full', 30); assert.equal(k, 'mao'); // já liderava
  [k, g] = play(g, 'quina', 80); assert.equal(k, 'quina'); // vale mais que a liderança
  [k, g] = play(g, 'n1', 2); assert.equal(k, null);
  [k] = play(g, 'n2', 2); assert.equal(k, null);
  [k] = play(G.newGame(people(2)), 'general', 100); assert.equal(k, 'general');
});

test('penúltimo fica com raiva só se não tiver medalha', () => {
  const g = G.newGame(people(5));
  [50, 40, 30, 20, 10].forEach((v, i) => { g.players[i].scores = { n6: v }; });
  assert.deepEqual(G.spirits(g), { lead: ['p0'], last: 'p4', angry: ['p3'] });
  g.players[3].scores = { n6: 10 }; // empate em último: os dois com raiva, ninguém chora
  assert.deepEqual(G.spirits(g), { lead: ['p0'], last: null, angry: ['p3', 'p4'] });
});

test('rodada conta a jogada em andamento de quem está na vez', () => {
  const g = G.mark(G.newGame(people(2)), 'n1', 1);
  assert.deepEqual(g.players.map((p) => G.roundOf(g, p)), [1, 1]);
  assert.equal(G.roundOf(G.newGame(people(2)), people(2)[1] && G.newGame(people(2)).players[1]), 0);
});
