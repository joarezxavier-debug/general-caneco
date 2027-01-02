import * as G from './game.js';
import * as W from './watch.js';
import { VERSION } from './version.js';
import { MONSTERS, THEMES, THEME_SIZE, themeOf as drawnTheme, monster as drawn, FLOOD, STEAM } from './monsters.js';

/* ---------- dados no aparelho ---------- */
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(`general.${key}`)) ?? fallback; } catch { return fallback; }
};
const WATCH = W.parseLink(location.hash); // aberto pelo link de espectador: só lê, não grava nada
const write = (key, value) => {
  if (WATCH) return true;
  try { localStorage.setItem(`general.${key}`, JSON.stringify(value)); return true; } catch { return false; /* cheio ou navegação privada: joga sem salvar */ }
};

let game = WATCH ? null : G.migrate(read('game', null));
let roster = read('roster', []); // { id, name, monster, wins }
let lineup = read('lineup', []); // ids, na ordem de jogar
let rules = { ...G.DEFAULT_RULES, ...(read('rules4', null) || oldRules()) };
/** Regras salvas antes de o General simples passar de 50 para 60: só troca quem estava no padrão antigo. */
function oldRules() {
  const r = read('rules3', {});
  return String(r.general) === '50,100' ? { ...r, general: [60, 100] } : r;
}
let muted = read('muted', false);
let theme = read('theme', 0); // último tema aberto
let photos = read('photos', []); // { id: 'f…', src, t }: só neste aparelho
let live = read('live', false); // partida no modo tabela, com os pontos de todos
let board = false; // tabela aberta depois do fim
let share = WATCH ? null : read('share', null); // link de espectador ativo
let link = 'wait'; // conexão: wait | ok | offline | limit
let waiting = true; // espectador ainda sem nenhum placar
let sheet = null;
let motion = read('motion', true); // animações
let side = read('side', 'third'); // placar ao lado das casas, com o aparelho deitado: 'third', 'half' ou false
if (side === true) side = 'third';
let race = read('race', true); // corrida no lugar da faixa de nomes
let installEvent = null;
let newVersion = false; // versão nova já baixada, falta recarregar a página

const save = () => {
  write('game', game); write('roster', roster); write('lineup', lineup); write('rules4', rules); write('muted', muted); write('theme', theme); write('live', live); write('motion', motion); write('race', race); write('side', side); write('share', share);
  if (!WATCH) online.update(W.pack(game, drawingFor));
};
/** Quem usa foto aparece no link com um desenho livre. */
function drawingFor(p, g) {
  if (typeof p.monster === 'number') return p.monster;
  const used = new Set(g.players.map((q) => q.monster));
  const free = MONSTERS.map((_, i) => i).filter((i) => !used.has(i));
  return free[g.players.filter((q) => typeof q.monster === 'string').indexOf(p)];
}
const online = W.publisher((status) => { link = status; if (sheet?.type === 'share') { sheet.keep = true; renderSheet(); } });

/* ---------- utilidades ---------- */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const byId = (id) => roster.find((p) => p.id === id);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
// Personagem é um número (desenho) ou o id de uma foto cadastrada ('f…').
const PHOTOS = THEMES.length; // posição da aba Fotos
const MAX_PHOTOS = 24;
const photoOf = (m) => photos.find((f) => f.id === m);
const themeOf = (m) => (typeof m === 'string' ? PHOTOS : drawnTheme(m));
const ground = (m) => (photoOf(m) || MONSTERS[m] || MONSTERS[0]).t;
const tint = (m) => `style="--t:${ground(m)}"`;
let clip = 0;
function monster(m, mood) {
  const f = photoOf(m);
  if (!f) return drawn(MONSTERS[m] ? m : 0, mood);
  const id = `f${clip++}`;
  const extra = mood === 'happy' ? '<path d="M14 2l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM87 62l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffc629" stroke="#2a1714" stroke-width="2"/>'
    : mood === 'cry' ? FLOOD
    : mood === 'rage' ? `<circle cx="50" cy="50" r="46" fill="#e3120b" opacity=".5"/><path d="M22 34l20 9M78 34l-20 9" stroke="#2a1714" stroke-width="6" stroke-linecap="round"/>${STEAM}`
    : mood === 'sad' ? '<path d="M72 50q-12 18 0 23 12-5 0-23z" fill="#4db4ff" stroke="#2a1714" stroke-width="2"/>' : '';
  return `<svg class="monster" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="46"/></clipPath></defs><image href="${esc(f.src)}" x="4" y="4" width="92" height="92" clip-path="url(#${id})"${mood === 'sad' ? ' style="filter:grayscale(1)"' : ''}/><circle cx="50" cy="50" r="46" fill="none" stroke="#2a1714" stroke-width="4"/>${extra}</svg>`;
}
const NAMES = { seguida: 'Seguida', full: 'Fula', quadra: 'Quadra', quina: 'Quina', general: 'General', duplo: 'General duplo' };
const SHORT = { seguida: 'Seg.', full: 'Fula', quadra: 'Quad.', quina: 'Quina', general: 'Gen.', duplo: 'Duplo' };
const houseName = (h) => NAMES[h] || `Casa do ${h[1]}`;
const EXAMPLE = { seguida: [1, 2, 3, 4, 5], full: [3, 3, 3, 5, 5], quadra: [4, 4, 4, 4, 2], quina: [2, 2, 2, 2, 2], general: [5, 5, 5, 5, 5], duplo: [5, 5, 5, 5, 5] };
const HELP = {
  seguida: 'Cinco números em ordem: 1 a 5 ou 2 a 6.',
  full: 'Três dados iguais e mais dois iguais.',
  quadra: 'Quatro dados iguais.',
  quina: 'Os cinco dados iguais.',
  general: 'Os cinco dados com o número 5.',
  duplo: 'Cinco números 5 pela segunda vez.',
};
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const die = (n) => `<i><svg class="die" viewBox="0 0 60 60" aria-hidden="true"><rect x="2" y="2" width="56" height="56" rx="13" fill="#fff" stroke="#2a1714" stroke-width="4"/>${PIPS[n].map((p) => `<circle cx="${15 + (p % 3) * 15}" cy="${15 + Math.floor(p / 3) * 15}" r="6" fill="${Number(n) === 1 ? '#d62f2b' : '#2a1714'}"/>`).join('')}</svg></i>`;
const BOMB = '<i class="bomb"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M38 17Q42 6 51 10" fill="none" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/><path d="M52 1l2 6 6 1-5 4 2 6-5-3-5 3 1-6-4-4 6-1z" fill="#ffb400" stroke="#d62f2b" stroke-width="1.5"/><path d="M31 14l11 5-4 8-11-5z" fill="#4a4d5e"/><circle cx="26" cy="37" r="21" fill="#2b2d3a"/><path d="M11 35Q12 24 22 21" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/></svg></i>';
const points = (v) => (v === 0 ? `${BOMB}<span class="sr">0</span>` : v);
const dice = (list) => `<span class="dice">${list.map(die).join('')}</span>`;
const face = (m, mood) => `<i>${monster(m, mood)}</i>`;
const icon = (d) => `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = {
  undo: icon('M9 5L4 10l5 5M4 10h10a5 5 0 010 10h-3'),
  turn: icon('M20 5v6h-6M20 11a8 8 0 10-2 6'),
  up: icon('M12 20V5M5 12l7-7 7 7'),
  down: icon('M12 4v15M5 12l7 7 7-7'),
  close: icon('M6 6l12 12M18 6L6 18'),
  menu: icon('M4 7h16M4 12h16M4 17h16'),
};

/* ---------- som ---------- */
let audio;
function notes(list, type = 'triangle') {
  if (muted) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    list.forEach((f, i) => {
      const o = audio.createOscillator(); const g = audio.createGain();
      const t = audio.currentTime + i * 0.09;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.22);
    });
  } catch { /* sem áudio */ }
}
function boom() {
  if (muted) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    const t = audio.currentTime + 0.45; // junto com a explosão na tela
    const noise = audio.createBuffer(1, audio.sampleRate * 0.9, audio.sampleRate);
    noise.getChannelData(0).forEach((_, i, a) => { a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 3; });
    const src = audio.createBufferSource(); src.buffer = noise;
    const low = audio.createBiquadFilter(); low.type = 'lowpass'; low.frequency.setValueAtTime(900, t); low.frequency.exponentialRampToValueAtTime(60, t + 0.8);
    const g = audio.createGain(); g.gain.value = 0.7;
    src.connect(low).connect(g).connect(audio.destination); src.start(t);
  } catch { /* sem áudio */ }
}
const SOUND = {
  boom, party: () => notes([523, 659, 784, 1047, 784, 1047, 1319, 1568]),
  mark: () => notes([523, 659]), big: () => notes([523, 659, 784, 1047]),
  sad: () => notes([150, 95, 60, 45], 'sawtooth'), win: () => notes([523, 523, 659, 784, 659, 784, 1047]), undo: () => notes([440, 349]),
};

function pop(html, cls = '') {
  $('#cheer').innerHTML = `<div class="pop ${cls}">${html}</div>`;
  $('.pop').addEventListener('animationend', (e) => e.target.remove());
}
const say = (text) => { $('#live').textContent = text; };
function confetti() {
  const colors = MONSTERS.map((m) => m.c);
  $('#cheer').innerHTML = Array.from({ length: 46 }, (_, i) =>
    `<div class="conf" style="left:${Math.random() * 100}%;background:${colors[i % 12]};--x:${Math.random() * 120 - 60}px;animation-delay:${Math.random()}s"></div>`).join('');
  setTimeout(() => $('#cheer').querySelectorAll('.conf').forEach((e) => e.remove()), 4200);
}

/* ---------- animações ---------- */
const lively = () => motion && !matchMedia('(prefers-reduced-motion:reduce)').matches;
const medal = (place) => {
  const [c, d] = [['#ffc629', '#b97c00'], ['#dfe4ec', '#7f8a9c'], ['#e59a5b', '#94501c']][place - 1];
  return `<svg class="medal" viewBox="0 0 40 52" aria-hidden="true"><path d="M8 0h10l6 20H14zM32 0H22l-6 20h10z" fill="#d62f2b"/><circle cx="20" cy="33" r="17" fill="${c}" stroke="${d}" stroke-width="3"/><text x="20" y="41" text-anchor="middle" font-size="23" font-weight="700" fill="#2a1714">${place}</text></svg>`;
};
const placeMark = (place) => (place > 3 ? `<em>${place}º</em>` : place ? medal(place) : '');
const CROWN = '<svg class="crown" viewBox="0 0 60 40" aria-hidden="true"><path d="M5 36L2 9 17 20 30 3 43 20 58 9 55 36Z" fill="#ffc629" stroke="#2a1714" stroke-width="3" stroke-linejoin="round"/><circle cx="30" cy="27" r="4" fill="#d62f2b"/></svg>';

/** Rosto conforme a colocação: primeiro comemora, último chora, penúltimo fica com raiva. */
function feel(p, spirits) {
  const mood = p.out ? 'normal' : spirits.lead.includes(p.id) ? 'happy' : spirits.last === p.id ? 'cry' : spirits.angry.includes(p.id) ? 'rage' : 'normal';
  return `<i class="feel ${mood}" data-face="${p.id}" style="--d:-${(game.players.indexOf(p) * 1.3) % 4}s">${monster(p.monster, mood)}${mood === 'happy' ? CROWN : ''}</i>`;
}

/** Desliza cada jogador da posição antiga para a nova depois que a tela é redesenhada. */
function slide(draw) {
  const spots = () => new Map([...document.querySelectorAll('[data-slide]')].map((e) => [e.dataset.slide, e]));
  const old = new Map([...spots()].map(([k, e]) => [k, e.getBoundingClientRect()]));
  draw();
  if (!lively() || !old.size) return;
  const lanes = spots();
  lanes.forEach((e, k) => {
    const a = old.get(k); const b = e.getBoundingClientRect();
    if (!a) return;
    let x = a.left - b.left; let y = a.top - b.top;
    if (k.startsWith('run-')) { // o corredor já vai junto com a raia
      const lane = `lane-${k.slice(4)}`;
      if (!old.has(lane)) return;
      x -= old.get(lane).left - lanes.get(lane).getBoundingClientRect().left; y = 0;
    }
    if (x || y) e.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.3,1.3,.5,1)' });
  });
}

const BANG = `<svg class="bang" viewBox="-100 -100 200 200" aria-hidden="true">${[['#d62f2b', 98, 62], ['#ff8a1f', 80, 50], ['#ffe14d', 58, 36]].map(([fill, out, inn]) => `<polygon fill="${fill}" points="${Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; const q = i % 2 ? inn : out; return `${(q * Math.sin(a)).toFixed(1)},${(-q * Math.cos(a)).toFixed(1)}`; }).join(' ')}"/>`).join('')}</svg>`;
let showTimer;
const endShow = () => { clearTimeout(showTimer); document.querySelector('.show')?.remove(); };

/** Momento de tela cheia: até 2 segundos, não segura o toque. */
function show(kind, p, h, points) {
  const name = esc(p.name);
  const mao = G.isMao(game.rules, h, points);
  const [title, text, mood] = {
    bomba: ['BUM!', `${name} zerou ${houseName(h)}`, 'cry'],
    general: [`${NAMES[h]}!`, `${name} fez +${points}${mao ? ' de mão' : ''}`, 'happy'],
    quina: ['Quina!', `${name} fez +${points}${mao ? ' de mão' : ''}`, 'happy'],
    lideranca: ['Na frente!', `${name} assumiu a liderança`, 'happy'],
    mao: ['De mão!', `${name} fez +${points} com ${NAMES[h]}`, 'happy'],
  }[kind];
  const party = kind === 'general' || kind === 'quina';
  if (party) confetti(); else $('#cheer').innerHTML = '';
  $('#cheer').insertAdjacentHTML('afterbegin', `<div class="show ${kind}" ${tint(p.monster)}>${party ? '<div class="rays"></div>' : ''}<div class="hero-face">${kind === 'bomba' ? `${BOMB}${BANG}` : ''}<div class="star">${monster(p.monster, mood)}${kind === 'lideranca' ? CROWN : ''}</div></div><h2>${title}</h2><p>${text}</p></div>`);
  clearTimeout(showTimer);
  showTimer = setTimeout(endShow, 2000);
  (kind === 'bomba' ? SOUND.boom : party ? SOUND.party : SOUND.big)();
}
document.addEventListener('pointerdown', endShow);

/* ---------- telas ---------- */
const HERO = (() => {
  const at = (m, x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><svg width="${s}" height="${s}" viewBox="0 0 100 100" overflow="visible">${monster(m, 'happy')}</svg></g>`;
  const d = (n, x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="4" y="7" width="${s}" height="${s}" rx="${s / 4}" fill="#8f1d22"/><svg width="${s}" height="${s}">${die(n).replace(/<\/?i>/g, '')}</svg></g>`;
  return `<div class="hero"><svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <path d="M-2000 0H2400V240H-2000z" fill="#d62f2b"/><path d="M-2000 178H-400Q200 140 800 178H2400V240H-2000z" fill="#a82228"/>
  ${at(6, 18, 78, 92, -6)}${at(4, 292, 70, 98, 6)}
  <g transform="rotate(-9 200 130)"><ellipse cx="206" cy="212" rx="70" ry="11" fill="#7d171d"/>
  ${at(2, 160, 0, 88)}
  <path d="M136 62H264L250 200Q200 220 150 200z" fill="#7a4323"/><path d="M136 62H212L204 212Q172 211 150 200z" fill="#a5633a"/>
  <path d="M130 56Q200 80 270 56L268 80Q200 102 132 80z" fill="#c98552"/><path d="M143 152Q200 172 256 152L254 166Q200 186 145 166z" fill="#ffc629"/>
  <path d="M146 92Q200 110 256 92" fill="none" stroke="#ffe2b5" stroke-width="3" stroke-dasharray="7 6"/></g>
  ${d(5, 94, 180, 44, -14)}${d(1, 268, 176, 40, 18)}${d(6, 330, 188, 36, -8)}
  </svg></div>`;
})();

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function installHint() {
  if (standalone()) return '';
  if (installEvent) return '<div class="hint">Instale o jogo para abrir sem internet e guardar melhor as vitórias.<button class="btn" data-act="install">Instalar no celular</button></div>';
  if (isIOS) return '<div class="hint">No iPhone, toque em Compartilhar e depois em "Adicionar à Tela de Início". Sem isso, o Safari pode apagar as vitórias depois de uns dias sem jogar. Os dados não passam do Safari para o app, então instale antes de cadastrar todo mundo.</div>';
  return '';
}

const wins = (n) => (n ? `${n} vitória${n > 1 ? 's' : ''}` : 'estreante');

function homeView() {
  const people = lineup.map(byId);
  const known = roster.filter((p) => !lineup.includes(p.id));
  const room = people.length < G.MAX_PLAYERS;
  return `<div class="wrap home">${HERO}
  <h1>General</h1><p class="lead">Quem vai jogar? De 2 a 8 pessoas.</p>
  <div class="people">${people.map((p, i) => `<button class="person" ${tint(p.monster)} data-act="edit" data-id="${p.id}" aria-label="Mudar ${esc(p.name)}, ${i + 1}º a jogar"><em>${i + 1}º</em>${face(p.monster)}<span>${esc(p.name)}</span><small>${wins(p.wins)}</small></button>`).join('')}
  ${room ? '<button class="person add" data-act="add"><b>+</b>Jogador</button>' : ''}</div>
  <div class="row">${people.length > 1 ? '<button class="btn" data-act="order">Ordem de jogar</button>' : ''}<button class="btn" data-act="rules">Regras</button><button class="btn" data-act="gallery">Fotos</button><button class="btn" data-act="values">Quanto vale?</button></div>
  ${known.length && room ? `<section class="known"><h2>Já jogaram antes</h2><div class="chips">${known.map((p) => `<button class="chip" data-act="join" data-id="${p.id}">${face(p.monster)}<span>${esc(p.name)}<small>${wins(p.wins)}</small></span></button>`).join('')}</div></section>` : ''}
  ${installHint()}<p class="version">Versão ${VERSION}</p></div>
  <div class="bar"><div><button class="btn go" data-act="start" ${people.length < 2 ? 'disabled' : ''}>${people.length < 2 ? `Falta${people.length ? ' 1 jogador' : 'm 2 jogadores'}` : 'Jogar'}</button></div></div>`;
}

function houseButton(p, h) {
  const v = p.scores[h];
  const done = v !== undefined;
  const cls = ['house', !G.isNumber(h) && 'wide', h === 'general' && !game.rules.duplo && 'full', done && 'done', v === 0 && 'zero'].filter(Boolean).join(' ');
  const art = G.isNumber(h) ? die(h[1]) : `<span>${NAMES[h]}</span>${dice(EXAMPLE[h])}`;
  const label = `${houseName(h)}, ${done ? (v ? `${v} pontos` : 'zerada') : 'livre'}`;
  return `<button class="${cls}" data-act="house" data-h="${h}" aria-label="${label}">${art}${done ? `<b>${points(v)}</b>` : ''}</button>`;
}

function playView() {
  const p = G.current(game);
  const n = game.players.length;
  // Do primeiro ao último em pontos; empatados ficam na ordem de jogar, e quem saiu vai para o fim.
  const rank = G.ranking(game);
  const scored = rank[0].points > 0;
  const standing = [...rank.map((x) => ({ ...x, place: scored && x.place })), ...game.players.filter((q) => q.out).map((player) => ({ player }))];
  const after = game.players[G.nextTurn(game)];
  const spirits = G.spirits(game);
  const label = (q, place) => `data-act="peek" data-id="${q.id}" aria-label="Ver ${esc(q.name)}: ${place ? `${place}º lugar, ` : ''}${G.total(q)} pontos, rodada ${G.roundOf(game, q)}"`;
  const turns = (q) => `<small class="rd">${G.roundOf(game, q)}/${G.houses(game.rules).length}</small>`;
  const title = (q, place) => `<span>${placeMark(place)}<u>${esc(q.name)}</u>${race ? turns(q) : ''}</span><b>${G.total(q)}</b>`;
  const finish = Math.max(200, rank[0].points * 1.08); // a pista cresce com o líder
  const standings = race
    ? `<div class="race" style="--n:${n}">${standing.map(({ player: q, place }) => `<button class="lane ${q === p ? 'now' : ''} ${q.out ? 'out' : ''}" ${tint(q.monster)} data-slide="lane-${q.id}" ${label(q, place)}>${title(q, place)}<div class="track"><div class="runner" data-slide="run-${q.id}" style="--at:${(G.total(q) / finish).toFixed(3)}">${feel(q, spirits)}</div></div></button>`).join('')}</div>`
    : `<div class="strip" style="--n:${n > 4 ? Math.ceil(n / 2) : n}">${standing.map(({ player: q, place }) => `<button class="mini ${q === p ? 'now' : ''} ${q.out ? 'out' : ''}" data-slide="lane-${q.id}" ${label(q, place)}>${feel(q, spirits)}${title(q, place)}</button>`).join('')}</div>`;
  const trio = side && sideRoom.matches;
  return `<div class="wrap play ${trio ? 'trio' : ''} ${trio && side === 'half' && halfRoom.matches ? 'half' : ''}">${standings}
  <div class="turn">${feel(p, spirits)}<div><p>É a vez de</p><h1>${esc(p.name)} ${turns(p)}</h1>${after && after !== p ? `<p class="after">Depois: ${esc(after.name)}</p>` : ''}</div><strong>${G.total(p)}<small>pontos</small></strong></div>
  <div class="board">${G.houses(game.rules).map((h) => houseButton(p, h)).join('')}</div>
  ${trio ? `<div class="side score live" style="--n:${n}">${scoreTable(true, false)}</div>` : ''}
  <button class="btn values" data-act="values">Quanto vale?</button></div>
  <div class="bar"><div><button class="btn" data-act="undo" ${game.history.length ? '' : 'disabled'}>${ICON.undo}Desfazer</button><button class="btn" data-act="board">Placar ao vivo</button><button class="btn icon" data-act="menu" aria-label="Menu">${ICON.menu}</button></div></div>`;
}

const wideTable = matchMedia('(orientation:landscape) and (max-height:620px)');
const sideRoom = matchMedia('(min-width:560px) and (orientation:landscape)');
const halfRoom = matchMedia('(min-width:800px) and (orientation:landscape)'); // em tela estreita os botões ficariam pequenos
[wideTable, sideRoom, halfRoom].forEach((m) => m.addEventListener('change', () => { if (game) render(); }));

/** Tabela com todos. Durante a partida ela também marca: a coluna da vez tem as casas livres tocáveis. */
function scoreTable(readOnly, flip) {
  const ps = game.players;
  const now = game.ended ? null : G.current(game);
  const best = Math.max(...G.active(game).map(G.total));
  const col = (p, extra = '') => `class="${[p.out && 'gone', p === now && 'now', extra].filter(Boolean).join(' ')}"`;
  const cell = (p, h) => {
    const v = p.scores[h];
    if (readOnly) return v === undefined ? '' : `<div class="val ${v ? '' : 'zero'}" ${tint(p.monster)}>${points(v)}</div>`;
    if (v !== undefined) return `<button class="${v ? '' : 'zero'}" ${tint(p.monster)} data-act="fix" data-id="${p.id}" data-h="${h}" aria-label="Corrigir ${houseName(h)} de ${esc(p.name)}: ${v}">${points(v)}</button>`;
    return p === now ? `<button class="free" data-act="house" data-h="${h}" aria-label="Marcar ${houseName(h)} para ${esc(p.name)}">+</button>` : '';
  };
  const label = (h) => {
    const text = G.isNumber(h) ? `${die(h[1])}<span class="sr">${houseName(h)}</span>` : SHORT[h];
    return now && !readOnly && !G.isFilled(now, h) ? `<button data-act="house" data-h="${h}">${text}</button>` : now && !readOnly ? `<div class="used">${text}</div>` : text;
  };
  const who = (p) => `<button data-act="peek" data-id="${p.id}" aria-label="Ver ${esc(p.name)}">${face(p.monster)}<span>${esc(p.name)}</span></button>`;
  const sum = (p) => `<td ${col(p, `sum-cell ${!p.out && best > 0 && G.total(p) === best ? 'best' : ''}`)}>${G.total(p)}</td>`;
  const list = G.houses(game.rules);
  const upright = `<table class="${now ? 'playing' : ''}" style="--f:${ps.length > 6 ? 'min(21px,5.2vw)' : ps.length > 4 ? '27px' : '32px'}"><thead><tr><th><span class="sr">Casa</span></th>${ps.map((p) => `<th ${col(p)}>${who(p)}</th>`).join('')}</tr></thead>
  <tbody>${list.map((h) => `<tr><th>${label(h)}</th>${ps.map((p) => `<td ${col(p)}>${cell(p, h)}</td>`).join('')}</tr>`).join('')}</tbody>
  <tfoot><tr><th>Total</th>${ps.map(sum).join('')}</tr></tfoot></table>`;
  // Deitado falta altura e sobra largura: jogadores viram linhas e casas viram colunas.
  const flipped = `<table class="flip ${now ? 'playing' : ''}" style="--n:${ps.length}"><thead><tr><th><span class="sr">Jogador</span></th>${list.map((h) => `<th>${label(h)}</th>`).join('')}<th>Total</th></tr></thead>
  <tbody>${ps.map((p) => `<tr><th ${col(p)}>${who(p)}</th>${list.map((h) => `<td ${col(p)}>${cell(p, h)}</td>`).join('')}${sum(p)}</tr>`).join('')}</tbody></table>`;
  return flip ? flipped : upright;
}

function boardView() {
  const now = game.ended ? null : G.current(game);
  return `<div class="wrap score ${now || WATCH ? 'live' : ''}">${now ? `<div class="turn">${face(now.monster)}<div><p>É a vez de</p><h1>${esc(now.name)}</h1></div><strong>${G.total(now)}<small>pontos</small></strong></div>` : WATCH ? `<div class="turn">${face(G.winners(game)[0].monster, 'happy')}<div><p>Fim da partida</p><h1>${esc(winnerNames())} ${G.winners(game).length > 1 ? 'venceram!' : 'venceu!'}</h1></div></div>` : '<h2 class="sr">Placar</h2>'}
  ${scoreTable(!!WATCH, wideTable.matches)}
  <p class="note">${WATCH ? 'Toque em um jogador para ver o que falta.' : now ? 'Toque no + para marcar ou em um número para corrigir.' : 'Errou? Toque no número para corrigir.'}</p></div>
  ${WATCH ? watchBar() : `<div class="bar"><div><button class="btn" data-act="undo" ${game.history.length ? '' : 'disabled'}>${ICON.undo}Desfazer</button><button class="btn" data-act="close-board">${now ? (race ? 'Corrida' : 'Cartela') : 'Voltar'}</button>${now ? `<button class="btn icon" data-act="menu" aria-label="Menu">${ICON.menu}</button>` : ''}</div></div>`}`;
}

const winnerNames = () => new Intl.ListFormat('pt-BR').format(G.winners(game).map((p) => p.name));
const watchBar = () => `<div class="bar"><div><p class="seeing ${link}" role="status">${link === 'ok' ? 'Assistindo ao vivo' : 'Reconectando…'}</p>${game ? '<button class="btn" data-act="values">Quanto vale?</button>' : ''}</div></div>`;
const waitView = () => `<div class="wrap home">${HERO}<h1>General</h1><p class="lead">${waiting ? 'Procurando a partida… Se demorar, peça um link novo para quem está marcando.' : 'Esperando a próxima partida começar.'}</p></div>${watchBar()}`;

function endView() {
  const rank = G.ranking(game);
  const champs = G.winners(game);
  const names = winnerNames();
  const pod = rank.slice(0, 3);
  const order = pod.length === 3 ? [pod[1], pod[0], pod[2]] : pod;
  return `<div class="wrap end"><h1>${esc(names)} ${champs.length > 1 ? 'venceram!' : 'venceu!'}</h1>
  <p>${game.maoWinner ? 'Com um General de mão!' : champs.length > 1 ? 'Empate: vitória dividida.' : `Com ${rank[0].points} pontos.`}</p>
  <div class="podium">${order.map((x) => `<div class="p${x.place}">${face(x.player.monster, x.place === 1 ? 'happy' : 'normal')}<span>${esc(x.player.name)}</span><p>${medal(x.place)}<small>${x.points} pontos</small></p></div>`).join('')}</div>
  <ol class="rank">${rank.slice(3).map((x) => `<li><b>${x.place}º</b>${face(x.player.monster)}<span>${esc(x.player.name)}</span><b>${x.points}</b></li>`).join('')}</ol>
  <div class="row"><button class="btn" data-act="undo">${ICON.undo}Desfazer</button><button class="btn" data-act="board">Ver placar</button><button class="btn" data-act="finish">Mudar jogadores</button></div></div>
  <div class="bar"><div><button class="btn go" data-act="rematch">Jogar de novo</button></div></div>`;
}

function render() {
  if (refresh()) return;
  const view = WATCH ? (game ? boardView : waitView) : !game ? homeView : (game.ended ? board : live) ? boardView : game.ended ? endView : playView;
  const color = !game || (game.ended && board && !WATCH) ? '#ffc629' : ground((game.ended ? G.winners(game)[0] : G.current(game)).monster);
  document.documentElement.style.setProperty('--bg', color);
  $('meta[name=theme-color]').content = color;
  document.body.classList.toggle('still', !motion);
  slide(() => { $('#app').innerHTML = view(); });
  renderSheet();
  keepAwake();
}

/* ---------- folhas ---------- */
const head = (title, text, m) => `<header>${m === undefined ? '' : face(m)}<div><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}</div><button type="button" class="x" data-act="close" aria-label="Fechar">${ICON.close}</button></header>`;

const SHEETS = {
  // Escolher o resultado de uma casa (marcação nova ou correção).
  score({ id, h, from }) {
    const p = game.players.find((q) => q.id === id);
    const num = G.isNumber(h);
    const free = G.canScore(p, h);
    const title = from ? `Corrigir: ${houseName(h)}` : houseName(h);
    const help = num ? `Quantos dados com o número ${h[1]}?` : free ? HELP[h] : 'Só vale depois de marcar o General.';
    const opts = free ? G.options(game.rules, h).map((o) => `<button class="opt" ${tint(p.monster)} data-act="points" data-v="${o.points}" aria-label="${num ? `${o.count} dado${o.count > 1 ? 's' : ''}, ` : o.mao ? 'De mão, ' : ''}${o.points} pontos">${
      num ? dice(Array(o.count).fill(h[1])) : `<span>${o.mao ? 'De mão<small>Saiu no primeiro lance</small>' : `${houseName(h)}<small>Marcação simples</small>`}</span>`}<b>${o.points}</b></button>`).join('') : '';
    const mao = h === 'general' && !from && game.rules.maoVence ? '<button class="btn mao" data-act="mao">Saiu de mão! Vence na hora</button>' : '';
    const move = from && from === h && G.openHouses(game, p).length ? '<button class="btn" data-act="move">Era em outra casa</button>' : '';
    return `${head(title, help, p.monster)}${opts}${mao}${move}<button class="btn danger scratch" data-act="scratch">${BOMB}Zerar</button>`;
  },
  scratch: ({ h, id }) => `${head(`Zerar ${houseName(h)}?`, 'Essa casa vai valer 0 e não dá para usar de novo.')}<div>${sad(id)}</div><button class="btn danger" data-act="points" data-v="0">${BOMB}Sim, zerar</button><button class="btn" data-act="back">Não, voltar</button>`,
  confirmFix: ({ from, h, v, id }) => {
    const p = game.players.find((q) => q.id === id);
    const old = p.scores[from];
    return `${head('Trocar a marcação?', `${esc(p.name)}: ${houseName(from)} com ${old} vira ${houseName(h)} com ${v}.`, p.monster)}<button class="btn go" data-act="apply-fix">Sim, trocar</button><button class="btn" data-act="close">Não</button>`;
  },
  move: ({ id }) => {
    const p = game.players.find((q) => q.id === id);
    return `${head('Qual era a casa certa?', '', p.monster)}<div class="moves" ${tint(p.monster)}>${G.openHouses(game, p).map((h) => `<button class="btn" data-act="move-to" data-h="${h}">${houseName(h)}</button>`).join('')}</div>`;
  },
  mao: () => `${head('General de mão?', 'Cinco números 5 no primeiro lance. A partida acaba agora.', G.current(game).monster)}<button class="btn go" data-act="mao-yes">Sim, ${esc(G.current(game).name)} venceu!</button><button class="btn" data-act="close">Não, voltar</button>`,
  peek: ({ id }) => {
    const p = game.players.find((q) => q.id === id);
    const rank = G.ranking(game);
    const mine = rank.find((x) => x.player.id === id);
    const gap = mine && rank[0].points - mine.points;
    const lead = rank.filter((x) => x.points === rank[0].points).length;
    const place = !mine ? 'Saiu da partida' : gap > 0 ? `${mine.place}º lugar, ${gap} ponto${gap > 1 ? 's' : ''} atrás` : lead > 1 ? 'Empate na frente' : 'Está na frente!';
    const open = G.openHouses(game, p);
    const item = (h, value) => `<li>${G.isNumber(h) ? die(h[1]) : ''}<span>${G.isNumber(h) ? '<span class="sr">' + houseName(h) + '</span>' : NAMES[h]}</span><b>${value}</b></li>`;
    const done = G.houses(game.rules).filter((h) => G.isFilled(p, h));
    return `<div class="faces" role="group" aria-label="Escolha o jogador">${game.players.map((q) => `<button ${tint(q.monster)} data-act="peek" data-id="${q.id}" aria-pressed="${q === p}" aria-label="${esc(q.name)}">${monster(q.monster)}</button>`).join('')}</div>
    ${head(esc(p.name), place)}
    <div class="sum" ${tint(p.monster)}><p><b>${G.total(p)}</b>pontos</p>${open.length && !p.out ? `<p><b>${G.potential(game, p)}</b>se acertar tudo</p>` : ''}</div>
    ${open.length && !p.out ? `<h3>Falta${open.length > 1 ? 'm' : ''} ${open.length} casa${open.length > 1 ? 's' : ''}</h3><ul class="left">${open.map((h) => item(h, `até ${G.best(game, p, h)}`)).join('')}</ul>` : ''}
    ${done.length ? `<h3>Já marcou</h3><ul class="left got">${done.map((h) => item(h, points(p.scores[h]))).join('')}</ul>` : ''}
    <button class="btn go" data-act="close">${WATCH ? 'Ver todos' : 'Voltar ao jogo'}</button>${p.out || game.ended || WATCH ? '' : '<button class="btn danger" data-act="player">Sair da partida</button>'}`;
  },
  player: ({ id }) => {
    const p = game.players.find((q) => q.id === id);
    if (p.out) return `${head(esc(p.name), 'Saiu da partida. Para voltar, use Desfazer.', p.monster)}<button class="btn" data-act="close">Entendi</button>`;
    const last = !game.ended && G.active(game).length === 2;
    return `${head(`${esc(p.name)} vai sair?`, last ? 'Só sobra uma pessoa, então a partida acaba.' : 'Os outros continuam jogando.', p.monster)}<button class="btn danger" data-act="leave">Sim, sair da partida</button><button class="btn" data-act="close">Não, continuar</button>`;
  },
  menu: () => `${head('Menu', 'Alguém vai sair? Toque no personagem dele, no topo.')}<button class="btn" data-act="share">Link para acompanhar${share ? ' (ligado)' : ''}</button><button class="btn" data-act="values">Quanto vale cada casa?</button><button class="btn" data-act="race">${race ? 'Trocar a corrida pela faixa de nomes' : 'Mostrar a corrida'}</button>${sideRoom.matches ? `<div class="tabs" role="group" aria-label="Placar ao lado">${[['', 'Sem placar'], ['third', 'Placar 1/3'], ...(halfRoom.matches ? [['half', 'Placar 1/2']] : [])].map(([v, t]) => `<button data-act="side" data-v="${v}" aria-pressed="${(side || '') === v}">${t}</button>`).join('')}</div>` : ''}<button class="btn" data-act="motion">${motion ? 'Desligar as animações' : 'Ligar as animações'}</button><button class="btn" data-act="mute">${muted ? 'Ligar o som' : 'Desligar o som'}</button>${newVersion ? '<button class="btn" data-act="refresh">Atualizar o app agora</button>' : ''}<button class="btn danger" data-act="quit">Encerrar a partida</button><p class="version">Versão ${VERSION}</p>`,
  quit: () => `${head('Encerrar a partida?', 'As marcações serão apagadas e ninguém ganha.')}<button class="btn danger" data-act="quit-yes">Sim, encerrar</button><button class="btn" data-act="close">Não, continuar</button>`,
  forget: ({ id }) => `${head(`Apagar ${esc(byId(id).name)}?`, 'O nome e as vitórias serão apagados deste aparelho.', byId(id).monster)}<button class="btn danger" data-act="forget-yes">Sim, apagar</button><button class="btn" data-act="close">Não</button>`,
  person: (s) => `<form class="sheet" style="padding:0" data-form="person">${head(s.id ? 'Mudar jogador' : 'Novo jogador')}
    <label class="field">Nome<input id="name" name="name" maxlength="12" autocomplete="off" autocapitalize="words" enterkeyhint="done" value="${esc(s.name)}"></label>
    ${s.err ? `<p class="err" role="alert">${s.err}</p>` : ''}
    <div class="tabs" role="group" aria-label="Tema dos personagens">${[...THEMES, { name: 'Fotos' }].map((t, n) => `<button type="button" data-act="theme" data-n="${n}" aria-pressed="${n === theme}">${t.name}</button>`).join('')}</div>
    <div class="pick" role="group" aria-label="Escolha o personagem">${theme === PHOTOS ? photos.map((f, i) => `<button type="button" ${tint(f.id)} data-act="pick" data-m="${f.id}" aria-label="Foto ${i + 1}" aria-pressed="${f.id === s.monster}" ${taken(s.id).has(f.id) ? 'disabled' : ''}>${monster(f.id)}</button>`).join('') + addPhoto() : MONSTERS.map((m, i) => (themeOf(i) !== theme ? '' : `<button type="button" ${tint(i)} data-act="pick" data-m="${i}" aria-label="${m.name}" aria-pressed="${i === s.monster}" ${taken(s.id).has(i) ? 'disabled' : ''}>${monster(i, i === s.monster ? 'happy' : 'normal')}</button>`)).join('')}</div>
    <button class="btn go">Pronto</button>
    ${s.id ? '<div class="row"><button type="button" class="btn" data-act="bench">Não vai jogar</button><button type="button" class="btn danger" data-act="forget">Apagar</button></div>' : ''}</form>`,
  values: () => {
    const r = game ? game.rules : rules;
    const row = (h) => {
      const [normal, mao] = G.options(r, h);
      const hand = mao ? mao.points : h === 'general' && r.maoVence ? 'Vence!' : '–';
      return `<tr><th scope="row">${NAMES[h]}${dice(EXAMPLE[h])}<small>${HELP[h]}</small></th><td>${normal.points}</td><td>${hand}</td></tr>`;
    };
    return `${head('Quanto vale cada casa', 'De mão é quando sai no primeiro lance.')}<table class="pts"><thead><tr><th>Casa</th><th>Simples</th><th>De mão</th></tr></thead><tbody>
    <tr><th scope="row">1 a 6${dice([4, 4, 4])}<small>Some só os dados daquele número. Três dados 4 valem 12.</small></th><td colspan="2">Soma</td></tr>
    ${G.houses(r).filter((h) => !G.isNumber(h)).map(row).join('')}</tbody></table><button class="btn go" data-act="close">Entendi</button>`;
  },
  order: () => `${head('Ordem de jogar', 'Use as setas para subir ou descer.')}<ol class="order">${lineup.map(byId).map((p, i) => {
    const arrow = (by, word) => `<button class="x" data-act="shift" data-id="${p.id}" data-by="${by}" aria-label="${word} ${esc(p.name)}" ${lineup[i + by] ? '' : 'disabled'}>${by < 0 ? ICON.up : ICON.down}</button>`;
    return `<li ${tint(p.monster)}><b>${i + 1}º</b>${face(p.monster)}<span>${esc(p.name)}</span>${arrow(-1, 'Subir')}${arrow(1, 'Descer')}</li>`;
  }).join('')}</ol><button class="btn" data-act="shuffle">Sortear</button><button class="btn go" data-act="close">Pronto</button>`,
  share: (s) => {
    if (!share) return `${head('Link para acompanhar', 'Cada pessoa vê o placar no próprio celular, sem poder mudar nada.')}<p>Os nomes e pontos passam pela internet embaralhados, e só abre quem tem o link. As fotos não são enviadas.</p>${s.err ? `<p class="err" role="alert">${s.err}</p>` : ''}<button class="btn go" data-act="share-on">Criar link</button>`;
    const text = { wait: 'Conectando…', ok: 'Funcionando', offline: 'Sem conexão. O jogo continua, e o placar será enviado quando a internet voltar.', limit: 'O serviço gratuito atingiu o limite. Vou tentar de novo sozinho; o jogo continua normal.' }[link];
    return `${head('Link para acompanhar', 'Aponte a câmera do outro celular.')}<div class="qr">${s.qr || ''}</div><p class="seeing ${link}" role="status">${text}</p>
    <button class="btn go" data-act="share-send">${navigator.share ? 'Enviar link' : 'Copiar link'}</button>${s.copied ? '<p role="status">Link copiado!</p>' : ''}<button class="btn danger" data-act="share-off">Desligar link</button>`;
  },
  gallery: () => `${head('Fotos', 'Viram personagens do jogo. Ficam só neste aparelho.')}<div class="pick">${photos.map((f, i) => `<button ${tint(f.id)} data-act="photo" data-id="${f.id}" aria-label="Foto ${i + 1}, apagar">${monster(f.id)}</button>`).join('')}${addPhoto()}</div>${photos.length ? '<p class="note">Toque em uma foto para apagar.</p>' : ''}<button class="btn go" data-act="close">Pronto</button>`,
  photo: ({ id }) => `${head('Apagar esta foto?', roster.some((p) => p.monster === id) ? 'Quem usa esta foto vai ganhar outro personagem.' : 'Ela sai só do jogo, não da sua galeria.')}<div style="width:150px;margin:auto">${monster(id)}</div><button class="btn danger" data-act="photo-yes">Sim, apagar</button><button class="btn" data-act="gallery">Não</button>`,
  crop: (s) => `${head('Ajuste a foto', `Arraste para centralizar.${s.queue.length ? ` Depois, mais ${s.queue.length}.` : ''}`)}<canvas id="crop" width="256" height="256" role="img" aria-label="Prévia da foto"></canvas>
    <label class="field">Tamanho<input id="zoom" type="range" min="1" max="4" step="0.05" value="${s.zoom}"></label><button class="btn" data-act="turn">${ICON.turn}Girar</button><button class="btn go" data-act="crop-ok">Usar foto</button>`,
  rules: () => {
    const step = (k, i) => {
      const what = `${NAMES[k]} ${i ? 'de mão' : 'simples'}`;
      return `<span class="step"><button data-act="step" data-k="${k}" data-i="${i}" data-by="-5" aria-label="Diminuir ${what}">−</button><span>${rules[k][i]}</span><button data-act="step" data-k="${k}" data-i="${i}" data-by="5" aria-label="Aumentar ${what}">+</button></span>`;
    };
    const row = (k) => `<div class="rule two"><span>${NAMES[k]}</span>${step(k, 0)}${step(k, 1)}</div>`;
    const sw = (k, title, text) => `<button class="rule switch" role="switch" aria-checked="${rules[k]}" data-act="toggle" data-k="${k}"><span>${title}<small>${text}</small></span></button>`;
    return `${head('Regras', 'Combine antes de começar. Durante a partida elas não mudam.')}<div><div class="rule two titles"><span></span><span>Simples</span><span>De mão</span></div>${G.SPECIALS.map(row).join('')}
    ${sw('maoVence', 'General de mão vence na hora', 'Se ligar, a partida acaba quando ele sair.')}${sw('duplo', 'General duplo', 'Uma casa a mais, de 100 pontos.')}</div>
    <button class="btn go" data-act="close">Pronto</button><button class="btn" data-act="reset-rules">Voltar aos valores padrão</button>`;
  },
};
const sad = (id) => `<div style="width:120px;margin:auto">${monster(game.players.find((q) => q.id === id).monster, 'sad')}</div>`;
const taken = (exceptId) => new Set(lineup.filter((id) => id !== exceptId).map((id) => byId(id).monster));
const addPhoto = () => (photos.length < MAX_PHOTOS ? '<label class="addphoto"><b>+</b>Foto<input id="file" type="file" accept="image/*" multiple></label>' : '');
function freeMonster(id, n = theme) {
  const used = taken(id);
  const list = n === PHOTOS ? photos.map((f) => f.id) : Array.from({ length: THEME_SIZE }, (_, i) => THEMES[n].from + i);
  return list.find((m) => !used.has(m)) ?? freeMonster(id, 0);
}

function renderSheet() {
  const d = $('#sheet');
  if (WATCH && sheet?.type === 'peek' && !game?.players.some((p) => p.id === sheet.id)) sheet = null;
  if (!sheet) { if (d.open) d.close(); return; }
  const top = d.scrollTop;
  d.innerHTML = `<div class="sheet">${SHEETS[sheet.type](sheet)}</div>`;
  if (!d.open) d.showModal();
  if (sheet.type === 'crop') drawCrop();
  d.scrollTop = sheet.keep ? top : 0;
}
const open = (type, data = {}) => { sheet = { type, ...data }; renderSheet(); };
const close = () => { sheet = null; renderSheet(); };

/* ---------- fotos ---------- */
/** Abre um arquivo e reduz para no máximo 1024 px, para o ajuste ficar leve. */
async function openImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1024 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

async function nextPhoto(queue, back) {
  let failed = false;
  while (queue.length && photos.length < MAX_PHOTOS) {
    const file = queue.shift();
    try {
      const img = await openImage(file);
      open('crop', { img, queue, back, zoom: 1, x: 0.5, y: 0.5 });
      if (failed) pop('Uma imagem não abriu.', 'msg');
      return;
    } catch { failed = true; }
  }
  sheet = back; renderSheet();
  const msg = failed ? 'Não deu para abrir essa imagem.' : queue.length ? `Cabem ${MAX_PHOTOS} fotos. Apague alguma.` : '';
  if (msg) notice(msg);
}

/** Aviso dentro da folha: a folha fica por cima das animações da tela. */
function notice(msg) {
  const p = document.createElement('p');
  p.className = 'err'; p.setAttribute('role', 'alert'); p.textContent = msg;
  $('.sheet header').after(p);
}

function drawCrop() {
  const { img, zoom } = sheet;
  const side = Math.min(img.width, img.height) / zoom;
  const keep = (v, size) => Math.min(1 - side / size / 2, Math.max(side / size / 2, v));
  sheet.x = keep(sheet.x, img.width); sheet.y = keep(sheet.y, img.height);
  sheet.side = side;
  const g = $('#crop').getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  g.drawImage(img, sheet.x * img.width - side / 2, sheet.y * img.height - side / 2, side, side, 0, 0, 256, 256);
}

/** Gira um quarto de volta para a direita, mantendo o mesmo ponto no centro. */
function turnPhoto() {
  const { img, x, y } = sheet;
  const c = document.createElement('canvas');
  c.width = img.height; c.height = img.width;
  const g = c.getContext('2d');
  g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(img, 0, 0);
  Object.assign(sheet, { img: c, x: 1 - y, y: x });
  drawCrop();
}

function savePhoto() {
  const { back, queue } = sheet;
  const photo = { id: `f${newId()}`, src: $('#crop').toDataURL('image/jpeg', 0.82), t: MONSTERS[(photos.length * 5) % 12].t };
  if (!write('photos', [...photos, photo])) { notice('Sem espaço neste aparelho. Apague alguma foto.'); return; }
  photos = [...photos, photo];
  if (back.type === 'person') back.monster = photo.id;
  nextPhoto(queue, back);
}

let drag = null;
document.addEventListener('pointerdown', (e) => {
  if (e.target.id !== 'crop') return;
  drag = { x: e.clientX, y: e.clientY };
  e.target.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove', (e) => {
  if (!drag || sheet?.type !== 'crop') return;
  const k = sheet.side / $('#crop').clientWidth;
  sheet.x -= ((e.clientX - drag.x) * k) / sheet.img.width;
  sheet.y -= ((e.clientY - drag.y) * k) / sheet.img.height;
  drag = { x: e.clientX, y: e.clientY };
  drawCrop();
});
for (const end of ['pointerup', 'pointercancel']) document.addEventListener(end, () => { drag = null; });
document.addEventListener('input', (e) => { if (e.target.id === 'zoom') { sheet.zoom = Number(e.target.value); drawCrop(); } });
document.addEventListener('change', (e) => {
  if (e.target.id !== 'file' || !e.target.files.length) return;
  if (sheet.type === 'person') sheet.name = $('#name').value;
  nextPhoto([...e.target.files], sheet);
});

/* ---------- ações ---------- */
function update(next) {
  const justEnded = next.ended && !game.ended;
  game = next;
  sheet = null;
  if (justEnded) board = false;
  save(); render();
  if (justEnded) { scrollTo(0, 0); SOUND.win(); confetti(); say('Fim da partida'); }
  return justEnded;
}

function score(points) {
  const { h, from, id } = sheet;
  if (from) { open('confirmFix', { h, from, id, v: points }); return; }
  const p = G.current(game);
  const before = game;
  const after = G.mark(game, h, points);
  if (update(after)) return;
  if (!live) scrollTo(0, 0);
  say(`${p.name}: ${points} pontos. Agora é a vez de ${G.current(game).name}.`);
  const kind = lively() && G.highlight(before, after, h, points);
  if (kind) { show(kind, p, h, points); return; }
  const big = points >= 20;
  pop(`${face(p.monster, points ? 'happy' : 'sad')}${points ? `+${points}` : BOMB}`);
  (points === 0 ? SOUND.sad : big ? SOUND.big : SOUND.mark)();
}

/** Grava as vitórias só ao sair da tela final, para que desfazer nunca conte em dobro. */
function closeGame() {
  if (game.ended) G.winners(game).forEach((w) => { const p = byId(w.id); if (p) p.wins++; });
  game = null; board = false; sheet = null;
  $('#cheer').innerHTML = '';
}

function start() {
  game = G.newGame(lineup.map(byId), rules);
  board = false; sheet = null;
  navigator.storage?.persist?.().catch(() => {});
  save(); render(); scrollTo(0, 0); SOUND.mark();
}

function submitPerson() {
  const name = $('#name').value.trim().replace(/\s+/g, ' ');
  const same = roster.find((p) => p.id !== sheet.id && p.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'));
  sheet.name = name;
  sheet.err = !name ? 'Escreva um nome.' : same ? (lineup.includes(same.id) ? 'Já tem alguém com esse nome.' : 'Esse nome já jogou antes. Escolha na lista ou use outro nome.') : '';
  if (sheet.err) { renderSheet(); $('#name').focus(); return; }
  if (sheet.id) Object.assign(byId(sheet.id), { name, monster: sheet.monster });
  else {
    const id = newId();
    roster.push({ id, name, monster: sheet.monster, wins: 0 });
    lineup.push(id);
  }
  sheet = null; save(); render();
}

const ACTIONS = {
  close: () => { if (sheet?.type === 'crop') { sheet = sheet.back; renderSheet(); } else close(); }, back: () => open('score', sheet.prev),
  add: () => { const m = freeMonster(); theme = themeOf(m); open('person', { name: '', monster: m }); $('#name').focus(); },
  edit: ({ id }) => { theme = themeOf(byId(id).monster); open('person', { ...byId(id) }); },
  theme: ({ n }) => { sheet.name = $('#name').value; theme = Number(n); if (themeOf(sheet.monster) !== theme) sheet.monster = freeMonster(sheet.id); sheet.keep = true; save(); renderSheet(); $(`[data-n="${n}"]`).focus(); },
  pick: ({ m }) => { sheet.name = $('#name').value; sheet.monster = photoOf(m) ? m : Number(m); sheet.keep = true; renderSheet(); $(`[data-m="${m}"]`).focus(); },
  bench: () => { lineup = lineup.filter((id) => id !== sheet.id); sheet = null; save(); render(); },
  forget: () => open('forget', { id: sheet.id }),
  'forget-yes': () => { const { id } = sheet; sheet = null; lineup = lineup.filter((x) => x !== id); roster = roster.filter((p) => p.id !== id); save(); render(); },
  join: ({ id }) => { const p = byId(id); if (taken(id).has(p.monster)) p.monster = freeMonster(id, themeOf(p.monster)); lineup.push(id); save(); render(); },
  shuffle: () => {
    for (let i = lineup.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lineup[i], lineup[j]] = [lineup[j], lineup[i]]; }
    save(); render(); SOUND.big(); say(`${byId(lineup[0]).name} começa`);
  },
  values: () => open('values'),
  share: async () => {
    open('share');
    if (!share) return;
    const { default: qrcode } = await import('./vendor/qrcode.js');
    const qr = qrcode(0, 'M');
    qr.addData(W.linkOf(share)); qr.make();
    if (sheet?.type === 'share') { sheet.qr = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); renderSheet(); }
  },
  'share-on': async () => {
    try { share = await W.newShare(); } catch { sheet.err = 'Este navegador não consegue criar o link.'; renderSheet(); return; }
    link = 'wait'; save(); online.start(share); render(); ACTIONS.share();
  },
  'share-off': () => { online.stop(); share = null; sheet = null; save(); render(); pop('Link desligado', 'msg'); },
  'share-send': async () => {
    const url = W.linkOf(share);
    try {
      if (navigator.share) await navigator.share({ title: 'General', text: 'Acompanhe o placar do General', url });
      else { await navigator.clipboard.writeText(url); sheet.copied = true; renderSheet(); }
    } catch { /* a pessoa fechou a janela de envio */ }
  },
  order: () => open('order', { keep: true }),
  shift: ({ id, by }) => {
    const i = lineup.indexOf(id); const j = i + Number(by);
    if (j < 0 || j >= lineup.length) return;
    [lineup[i], lineup[j]] = [lineup[j], lineup[i]];
    save(); render(); say(`${byId(id).name} é ${j + 1}º`);
    const again = $(`[data-act=shift][data-id="${id}"][data-by="${by}"]`);
    (again.disabled ? $(`[data-act=shift][data-id="${id}"][data-by="${-by}"]`) : again).focus();
  },
  gallery: () => open('gallery'),
  photo: ({ id }) => open('photo', { id }),
  'photo-yes': () => {
    const { id } = sheet;
    photos = photos.filter((f) => f.id !== id);
    write('photos', photos);
    roster.forEach((p) => { if (p.monster === id) p.monster = freeMonster(p.id, 0); });
    sheet = { type: 'gallery' }; save(); render();
  },
  turn: turnPhoto,
  'crop-ok': savePhoto,
  rules: () => open('rules', { keep: true }),
  step: ({ k, i, by }) => {
    rules = { ...rules, [k]: rules[k].map((v, n) => (n === Number(i) ? Math.min(200, Math.max(5, v + Number(by))) : v)) };
    save(); renderSheet(); $(`[data-k="${k}"][data-i="${i}"][data-by="${by}"]`).focus();
  },
  toggle: ({ k }) => { rules = { ...rules, [k]: !rules[k] }; save(); renderSheet(); $(`[data-act=toggle][data-k="${k}"]`).focus(); },
  'reset-rules': () => { rules = structuredClone(G.DEFAULT_RULES); save(); renderSheet(); },
  start, rematch: () => { closeGame(); start(); },
  finish: () => { closeGame(); save(); render(); scrollTo(0, 0); },
  install: async () => { const e = installEvent; installEvent = null; await e.prompt(); render(); },

  house: ({ h }) => { const p = G.current(game); open('score', { id: p.id, h, from: G.isFilled(p, h) ? h : undefined }); },
  fix: ({ id, h }) => open('score', { id, h, from: h }),
  points: ({ v }) => score(Number(v)),
  scratch: () => { const { id, h, from } = sheet; open('scratch', { id, h, from, prev: { id, h, from } }); },
  move: () => open('move', { id: sheet.id, from: sheet.from }),
  'move-to': ({ h }) => open('score', { id: sheet.id, from: sheet.from, h }),
  'apply-fix': () => {
    const { id, from, h, v } = sheet;
    try { update(G.correct(game, id, from, h, v)); SOUND.mark(); pop('Corrigido!', 'msg'); say('Corrigido'); } catch (e) { close(); pop(esc(e.message), 'msg'); say(e.message); }
  },
  mao: () => open('mao'), 'mao-yes': () => update(G.winByMao(game)),
  undo: () => { game = G.undo(game); sheet = null; $('#cheer').innerHTML = ''; save(); render(); SOUND.undo(); pop('Desfeito!', 'msg'); say('Última marcação desfeita'); },
  board: () => { if (game.ended) board = true; else live = true; save(); render(); scrollTo(0, 0); },
  'close-board': () => { if (game.ended) board = false; else live = false; save(); render(); scrollTo(0, 0); },
  peek: ({ id }) => { open('peek', { id, keep: true }); $('.faces [aria-pressed=true]').focus(); },
  player: () => open('player', { id: sheet.id }),
  leave: () => update(G.leave(game, sheet.id)),
  menu: () => open('menu'),
  refresh: () => location.reload(),
  mute: () => { muted = !muted; save(); close(); SOUND.mark(); pop(muted ? 'Som desligado' : 'Som ligado', 'msg'); },
  side: ({ v }) => { side = v || false; live = false; sheet = null; save(); render(); },
  race: () => { race = !race; live = false; sheet = null; save(); render(); scrollTo(0, 0); },
  motion: () => { motion = !motion; sheet = null; save(); render(); pop(motion ? 'Animações ligadas' : 'Animações desligadas', 'msg'); },
  quit: () => open('quit'), 'quit-yes': () => { closeGame(); save(); render(); scrollTo(0, 0); },
};

document.addEventListener('click', (e) => {
  if (e.target.id === 'sheet') { if (sheet?.type !== 'crop') close(); return; } // toque fora da folha
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled && (!WATCH || ['peek', 'close', 'values'].includes(b.dataset.act))) ACTIONS[b.dataset.act](b.dataset);
});
document.addEventListener('submit', (e) => { e.preventDefault(); submitPerson(); });
$('#sheet').addEventListener('cancel', () => { sheet = null; });

/* ---------- aparelho ---------- */
let lock = null;
async function keepAwake() {
  try {
    if (game && !game.ended) { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } else { lock?.release(); lock = null; }
  } catch { /* sem suporte ou bateria fraca */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; if (!game && !sheet) render(); });
/** Recarrega para a versão nova sem atrapalhar: fora da partida, ou com o app em segundo plano. */
function refresh() {
  if (!newVersion || sheet || (game && !document.hidden)) return false;
  newVersion = false;
  location.reload();
  return true;
}
const sw = navigator.serviceWorker;
if (sw) {
  const hadOne = !!sw.controller; // na primeira visita não há o que atualizar
  sw.addEventListener('controllerchange', () => { if (hadOne) { newVersion = true; refresh(); } });
  sw.register('sw.js', { updateViaCache: 'none' }).then((r) => {
    document.addEventListener('visibilitychange', () => { if (document.hidden) refresh(); else r.update().catch(() => {}); });
  }).catch(() => {});
}
addEventListener('hashchange', () => { if (W.parseLink(location.hash) || WATCH) location.reload(); });

if (WATCH) {
  document.title = 'General ao vivo';
  W.watch(WATCH, (next) => { game = next; waiting = false; render(); }, (status) => { link = status; render(); });
} else {
  online.update(W.pack(game, drawingFor));
  if (share) online.start(share);
}
render();
