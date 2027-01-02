// Regras do General. Funções puras: recebem um jogo e devolvem outro, sem tocar na tela.

export const MAX_PLAYERS = 8;
export const NUMBERS = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];
export const SPECIALS = ['full', 'quadra', 'seguida', 'quina', 'general'];
/** Casas especiais: [simples, de mão]. De mão é acertar no primeiro lance. */
export const DEFAULT_RULES = {
  full: [20, 30],
  quadra: [30, 40],
  seguida: [40, 50],
  quina: [50, 80], // cinco iguais
  general: [60, 100], // cinco números 5
  maoVence: false, // true: General de mão encerra a partida
  duplo: false,
};
export const DUPLO_POINTS = 100;

export const houses = (rules) =>
  [...NUMBERS, ...SPECIALS, ...(rules.duplo ? ['duplo'] : [])];

export const isNumber = (house) => NUMBERS.includes(house);

/** Resultados possíveis de uma casa, sem contar o risco (0). */
export function options(rules, house) {
  if (isNumber(house)) {
    const face = Number(house[1]);
    return [1, 2, 3, 4, 5].map((count) => ({ points: face * count, count }));
  }
  if (house === 'duplo') return [{ points: DUPLO_POINTS }];
  const [normal, mao] = rules[house];
  if (house === 'general' && rules.maoVence) return [{ points: normal }];
  return [{ points: normal }, { points: mao, mao: true }];
}

export const total = (player) => Object.values(player.scores).reduce((a, b) => a + b, 0);
export const isFilled = (player, house) => player.scores[house] !== undefined;
export const openHouses = (game, player) => houses(game.rules).filter((h) => !isFilled(player, h));
export const active = (game) => game.players.filter((p) => !p.out);
export const current = (game) => game.players[game.turn];
/** O General duplo só pontua depois do General; antes disso só pode ser riscado. */
export const canScore = (player, house) => house !== 'duplo' || player.scores.general > 0;

export function newGame(players, rules = DEFAULT_RULES) {
  if (players.length < 2 || players.length > MAX_PLAYERS) throw new Error('São de 2 a 8 jogadores');
  return {
    rules: structuredClone(rules),
    players: players.map(({ id, name, monster }) => ({ id, name, monster, scores: {}, out: false })),
    turn: 0,
    ended: false,
    maoWinner: null,
    history: [],
  };
}

/** Partida salva por uma versão anterior: mantém as marcações e, se der, as regras com que ela começou. */
export function migrate(game) {
  if (!game) return game;
  if (game.rules.bocaVence !== undefined) { // primeira versão, sem Quina
    const { bocaWinner = null, ...rest } = game;
    return { ...rest, rules: structuredClone(DEFAULT_RULES), maoWinner: bocaWinner, history: [] };
  }
  if (game.rules.mao === undefined) return game;
  // segunda versão: um valor por casa e um bônus de mão igual para todas
  const convert = ({ mao, ...r }) => ({ ...r, ...Object.fromEntries(SPECIALS.map((h) => [h, [r[h], r[h] + mao]])) });
  return { ...game, rules: convert(game.rules), history: game.history.map((g) => ({ ...g, rules: convert(g.rules) })) };
}

function change(game, edit) {
  const next = structuredClone(game);
  const { history, ...snapshot } = structuredClone(game);
  next.history.push(snapshot);
  edit(next);
  return next;
}

/** Posição de quem joga depois da vez atual, ou -1 se ninguém tem casa livre. */
export function nextTurn(game) {
  const n = game.players.length;
  for (let step = 1; step <= n; step++) {
    const i = (game.turn + step) % n;
    const p = game.players[i];
    if (!p.out && openHouses(game, p).length) return i;
  }
  return -1;
}

function advance(game) {
  const i = active(game).length < 2 ? -1 : nextTurn(game);
  if (i < 0) game.ended = true; else game.turn = i;
}

function checkPoints(rules, player, house, points) {
  if (!houses(rules).includes(house)) throw new Error('Casa inexistente');
  if (points === 0) return;
  if (!options(rules, house).some((o) => o.points === points)) throw new Error('Pontuação inválida');
  if (!canScore(player, house)) throw new Error('Marque o General antes do General duplo');
}

/** Marca a casa do jogador da vez e passa a vez. Pontos 0 = riscar. */
export function mark(game, house, points) {
  if (game.ended) throw new Error('A partida acabou');
  if (isFilled(current(game), house)) throw new Error('Casa já marcada');
  checkPoints(game.rules, current(game), house, points);
  return change(game, (g) => {
    current(g).scores[house] = points;
    advance(g);
  });
}

export function winByMao(game) {
  if (game.ended || !game.rules.maoVence) throw new Error('General de mão não vence agora');
  return change(game, (g) => {
    g.maoWinner = current(g).id;
    g.ended = true;
  });
}

/** Corrige uma casa já marcada; `to` diferente de `from` muda a marcação de casa. A vez não muda. */
export function correct(game, playerId, from, to, points) {
  const player = game.players.find((p) => p.id === playerId);
  if (!player || !isFilled(player, from)) throw new Error('Nada para corrigir');
  if (to !== from && isFilled(player, to)) throw new Error('Casa já marcada');
  const after = structuredClone(player);
  delete after.scores[from];
  checkPoints(game.rules, to === 'general' ? player : after, to, points);
  after.scores[to] = points;
  if (after.scores.duplo > 0 && !(after.scores.general > 0)) {
    throw new Error('Corrija primeiro o General duplo');
  }
  return change(game, (g) => {
    g.players.find((p) => p.id === playerId).scores = after.scores;
  });
}

export function leave(game, playerId) {
  return change(game, (g) => {
    const i = g.players.findIndex((p) => p.id === playerId);
    g.players[i].out = true;
    if (g.ended) return;
    if (i === g.turn || active(g).length < 2) advance(g);
  });
}

export function undo(game) {
  if (!game.history.length) return game;
  const history = game.history.slice();
  return { ...history.pop(), history };
}

/** O máximo que uma casa livre ainda pode render ao jogador. */
export function best(game, player, house) {
  if (house === 'duplo' && player.scores.general === 0) return 0;
  return Math.max(...options(game.rules, house).map((o) => o.points));
}

/** Total se o jogador acertar o máximo em todas as casas que faltam. */
export const potential = (game, player) =>
  total(player) + openHouses(game, player).reduce((sum, h) => sum + best(game, player, h), 0);

/** Classificação com empates: [{ player, points, place }]. Quem saiu não entra. */
export function ranking(game) {
  const list = active(game).map((player) => ({ player, points: total(player) }));
  const champion = (x) => x.player.id === game.maoWinner;
  list.sort((a, b) => champion(b) - champion(a) || b.points - a.points);
  list.forEach((x, i) => {
    const prev = list[i - 1];
    x.place = prev && !champion(prev) && prev.points === x.points ? prev.place : i + 1;
  });
  return list;
}

export const winners = (game) => (game.ended ? ranking(game).filter((x) => x.place === 1).map((x) => x.player) : []);

/** Reações: { lead: [ids] comemoram, last: id que chora ou null, angry: [ids] vermelhos de raiva }. */
export function spirits(game) {
  const list = ranking(game);
  const top = list[0].points;
  const bottom = list.at(-1).points;
  if (top === bottom) return { lead: [], last: null, angry: [] };
  const roundDone = list.every((x) => Object.keys(x.player.scores).length);
  const tail = list.filter((x) => x.points === bottom);
  const last = roundDone && tail.length === 1 ? tail[0].player.id : null;
  // Penúltimo fica com raiva, a não ser que tenha medalha. Empatados reagem juntos.
  const before = last ? list.at(-2).points : bottom;
  return {
    lead: list.filter((x) => x.points === top).map((x) => x.player.id),
    last,
    angry: roundDone ? list.filter((x) => x.points === before && x.place > 3).map((x) => x.player.id) : [],
  };
}

/** Rodada do jogador: jogadas feitas, contando a que está em andamento. */
export const roundOf = (game, player) =>
  Object.keys(player.scores).length + (!game.ended && !player.out && current(game).id === player.id ? 1 : 0);

/** O momento mais importante de uma marcação, ou null: bomba, general, quina, lideranca, mao. */
export function highlight(before, after, house, points) {
  if (points === 0) return 'bomba';
  if (house === 'general' || house === 'duplo') return 'general';
  if (house === 'quina') return 'quina';
  const me = current(before).id;
  const { lead } = spirits(after);
  const roundDone = active(after).every((p) => Object.keys(p.scores).length);
  const old = spirits(before).lead;
  if (roundDone && lead.length === 1 && lead[0] === me && !(old.length === 1 && old[0] === me)) return 'lideranca';
  return isMao(before.rules, house, points) ? 'mao' : null;
}

export const isMao = (rules, house, points) =>
  SPECIALS.includes(house) && points === rules[house][1] && points !== rules[house][0];
