// Personagens originais em SVG, em temas de 12. Cor E formato mudam, para não depender só da cor.
// A posição na lista fica salva no aparelho: tema novo entra no fim, sem reordenar os antigos.
// c = corpo, d = sombra, t = fundo da tela na vez do jogador.

const horn = (x, dir) => `<path d="M${x} 30 q${-4 * dir} -16 ${-14 * dir} -20 q${-3 * dir} 16 ${2 * dir} 28z" fill="#fff3d6"/>`;

const MONSTRINHOS = [
  { name: 'Foguito', c: '#f0453a', d: '#b92a2f', t: '#ffb3a6', body: 'M50 20C76 20 90 38 90 60S74 93 50 93 10 80 10 60 24 20 50 20Z', back: horn(34, 1) + horn(66, -1), eyes: [[37, 50, 9], [63, 50, 9]] },
  { name: 'Cubo', c: '#ff8a1f', d: '#cc5c0a', t: '#ffcd94', body: 'M24 24H76Q90 24 90 38V78Q90 92 76 92H24Q10 92 10 78V38Q10 24 24 24Z', back: '<path d="M50 26V11" stroke="#7a3a0c" stroke-width="5"/><circle cx="50" cy="10" r="7" fill="#29b6c8"/>', eyes: [[50, 48, 16]] },
  { name: 'Raio', c: '#ffd21f', d: '#dd9a00', t: '#ffeb94', body: 'M50 6L60 24 80 16 79 37 97 46 82 60 89 80 68 80 58 96 45 82 25 90 24 69 5 60 19 46 12 26 33 27Z', back: '', eyes: [[38, 47, 9], [62, 47, 9]] },
  { name: 'Gotinho', c: '#3fae49', d: '#23793a', t: '#b4e3ae', body: 'M50 5C58 24 86 42 86 68 86 86 72 94 50 94S14 86 14 68C14 42 42 24 50 5Z', back: '', eyes: [[30, 56, 7], [50, 48, 9], [70, 56, 7]] },
  { name: 'Polvilho', c: '#17a8a0', d: '#0c726f', t: '#a4e4de', body: 'M50 10C76 10 86 28 86 48 86 66 96 76 95 88 84 96 76 84 72 82 68 96 56 96 50 84 44 96 32 96 28 82 24 84 16 96 5 88 4 76 14 66 14 48 14 28 24 10 50 10Z', back: '', eyes: [[37, 42, 10], [63, 42, 10]] },
  { name: 'Nuvo', c: '#3b8df0', d: '#2160b8', t: '#aed3ff', body: 'M28 32C30 14 52 8 62 22 80 16 94 32 86 48 100 60 92 82 76 82 70 96 48 96 42 88 26 96 8 86 12 68 -2 56 8 34 28 32Z', back: '', eyes: [[38, 50, 8], [64, 50, 8]] },
  { name: 'Morcelo', c: '#8a4fd8', d: '#5c2d9e', t: '#d9c0fa', body: 'M12 8L36 26Q50 21 64 26L88 8Q92 34 86 46 94 92 50 93 6 92 14 46 8 34 12 8Z', back: '', eyes: [[36, 50, 10], [64, 50, 10]], fangs: 1 },
  { name: 'Pulina', c: '#f45fa5', d: '#bf3478', t: '#ffc0dc', body: 'M34 42C20 20 22 2 31 2 41 2 44 20 45 37H55C56 20 59 2 69 2 78 2 80 20 66 42 84 48 88 60 88 70 88 88 72 94 50 94S12 88 12 70C12 60 16 48 34 42Z', back: '', eyes: [[37, 61, 8], [63, 61, 8]] },
  { name: 'Ursolino', c: '#a5663a', d: '#714022', t: '#e5c4a5', body: 'M26 26C6 32 4 8 20 8 30 8 35 14 36 20Q50 15 64 20C65 14 70 8 80 8 96 8 94 32 80 28 90 40 91 52 91 60 91 82 74 93 50 93S9 82 9 60C9 48 14 36 26 26Z', back: '', eyes: [[35, 48, 7], [65, 48, 7]], tooth: 1 },
  { name: 'Fantasmim', c: '#f7f4ff', d: '#c2bbdd', t: '#dcd6f0', body: 'M50 6C74 6 86 24 86 48V92L74 82 62 94 50 82 38 94 26 82 14 92V48C14 24 26 6 50 6Z', back: '', eyes: [[37, 42, 8], [63, 42, 8]] },
  { name: 'Gatuno', c: '#4a4d5e', d: '#2b2d3a', t: '#bfc3d4', body: 'M16 10L38 27H62L84 10 88 48C90 58 82 70 74 74L80 93H20L26 74C18 70 10 58 12 48Z', back: '', eyes: [[35, 48, 10], [65, 48, 10]], iris: '#ffd21f' },
  { name: 'Sapeca', c: '#a4cf1c', d: '#6f940a', t: '#dcf09b', body: 'M28 12C42 12 44 24 45 30H55C56 24 58 12 72 12 88 12 90 28 85 38 96 46 97 58 97 64 97 84 76 92 50 92S3 84 3 64C3 58 4 46 15 38 10 28 12 12 28 12Z', back: '', eyes: [[28, 28, 11], [72, 28, 11]], mouthY: 62 },
];

// Tema Fofinhos: cabeça larga, olhos ovais e bochechas. back = atrás da cabeça, front = por cima.
const HEAD = 'M50 25C77 25 92 40 92 60 92 80 74 92 50 92S8 80 8 60C8 40 23 25 50 25Z';
const pair = (svg) => `${svg}<g transform="matrix(-1 0 0 1 100 0)">${svg}</g>`;
const flower = (x, y, r, petal, core) => [0, 72, 144, 216, 288].map((a) => `<circle cx="${x + r * Math.sin(a * Math.PI / 180)}" cy="${y - r * Math.cos(a * Math.PI / 180)}" r="${r * 0.72}" fill="${petal}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="${core}"/>`;
const muzzle = (fill) => `<ellipse cx="50" cy="72" rx="18" ry="13" fill="${fill}"/>`;
const nose = (fill = '#4a2a2a') => `<ellipse cx="50" cy="67" rx="4.5" ry="3.2" fill="${fill}"/>`;

const FOFINHOS = [
  { name: 'Gatinha Canela', c: '#f7a55a', d: '#d97f36', t: '#ffdcb8',
    back: pair('<path d="M12 48L14 10Q28 12 42 30z" fill="#d97f36"/><path d="M19 34L20 19Q27 21 34 30z" fill="#ffd3c2"/>'),
    front: `<path d="M50 27v13M40 29l2 9M60 29l-2 9" stroke="#c4682a" stroke-width="5" stroke-linecap="round"/>${pair('<path d="M4 66l11 2M5 78l11-3" stroke="#a65a28" stroke-width="2.5" stroke-linecap="round"/>')}${nose('#d6506a')}${flower(80, 28, 8, '#fff', '#ffc629')}` },
  { name: 'Coelha Lilás', c: '#c9aef2', d: '#a283d6', t: '#e9dcff',
    back: pair('<path d="M20 38C10 10 18-2 26 0 36 2 40 20 42 34z" fill="#a283d6"/><path d="M26 28C21 12 23 6 27 7 31 9 34 20 35 28z" fill="#ffc9dd"/>'),
    front: `${pair('<circle cx="31" cy="57" r="14" fill="#ffffff70" stroke="#5c2d9e" stroke-width="4"/>')}<path d="M45 56q5-4 10 0" fill="none" stroke="#5c2d9e" stroke-width="4"/>${nose('#e0608f')}` },
  { name: 'Dog Biscoito', c: '#f6e3c4', d: '#d9bd90', t: '#d9dfa8',
    back: '', front: `${pair('<path d="M24 30C6 26-4 48 4 68 8 78 20 74 21 60z" fill="#8f5a34"/>')}<ellipse cx="68" cy="56" rx="15" ry="17" fill="#c58a56"/>${muzzle('#fffaf0')}${nose()}<path d="M22 88Q50 100 78 88L52 106z" fill="#2f8fe0"/>` },
  { name: 'Pinguim Neve', c: '#5bb6e8', d: '#3389bd', t: '#c3e8fb',
    back: '', front: `<path d="M50 48C58 36 84 38 84 62 84 80 68 90 50 90S16 80 16 62C16 38 42 36 50 48Z" fill="#fff"/><path d="M12 50Q12 14 50 14T88 50" fill="none" stroke="#f0453a" stroke-width="6"/>${pair('<circle cx="11" cy="54" r="11" fill="#f0453a"/><circle cx="9" cy="51" r="5" fill="#ff8a80"/>')}<path d="M43 65h14l-7 7z" fill="#ff9d1f"/>` },
  { name: 'Raposa Folha', c: '#ff7d5c', d: '#d95737', t: '#ffcabb',
    back: pair('<path d="M9 50L8 8Q28 12 44 30z" fill="#d95737"/><path d="M15 34L15 18Q25 21 33 30z" fill="#4a2a2a"/>'),
    front: `<path d="M8 62Q26 60 38 70 50 76 62 70 74 60 92 62 90 92 50 92 10 92 8 62Z" fill="#fff4e6"/>${nose()}<path d="M50 28C44 14 54 6 68 6 68 20 62 28 50 28Z" fill="#3fae49"/><path d="M50 28L62 12" stroke="#23793a" stroke-width="2.5"/>` },
  { name: 'Ursa Moranga', c: '#b9835a', d: '#935f3a', t: '#e9cdb6',
    back: pair('<circle cx="18" cy="32" r="14" fill="#935f3a"/><circle cx="18" cy="33" r="7" fill="#efc3a4"/>'),
    front: `${muzzle('#f3d9c0')}${nose()}<path d="M22 36Q24 4 50 4T78 36Q50 26 22 36Z" fill="#e8364f"/><path d="M35 19v3M50 15v3M65 19v3M42 25v2M58 25v2" stroke="#ffe08a" stroke-width="3.5" stroke-linecap="round"/><path d="M34 8L50 11 66 8 57-1 50 3 43-1z" fill="#3fae49"/>` },
  { name: 'Panda Estrela', c: '#ffffff', d: '#cfd3e2', t: '#d5dbee',
    back: pair('<circle cx="17" cy="30" r="14" fill="#33364a"/>'),
    front: `${pair('<ellipse cx="31" cy="58" rx="14" ry="16" transform="rotate(24 31 58)" fill="#33364a"/>')}${nose()}<path d="M50 9l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z" fill="#ffc629" stroke="#dd9a00" stroke-width="2"/>`, light: 1 },
  { name: 'Porca Cereja', c: '#ffa9c0', d: '#e67f9c', t: '#ffd6e1',
    back: pair('<path d="M12 46Q4 18 14 16 30 18 40 32z" fill="#e67f9c"/>'),
    front: '<ellipse cx="50" cy="69" rx="13" ry="9" fill="#f0819f"/><ellipse cx="45" cy="69" rx="2.6" ry="4" fill="#a83c5c"/><ellipse cx="55" cy="69" rx="2.6" ry="4" fill="#a83c5c"/><path d="M42 24Q46 8 62 3 62 14 66 22" fill="none" stroke="#3fae49" stroke-width="3.5"/><circle cx="41" cy="27" r="8" fill="#d62f2b"/><circle cx="66" cy="26" r="8" fill="#d62f2b"/><circle cx="38" cy="24" r="2.4" fill="#fff"/><circle cx="63" cy="23" r="2.4" fill="#fff"/>', mouthY: 81 },
  { name: 'Ovelha Nuvem', c: '#6b5a72', d: '#4c3e54', t: '#d6cde0',
    back: pair('<ellipse cx="6" cy="54" rx="12" ry="7" transform="rotate(24 6 54)" fill="#4c3e54"/>'),
    front: `${[[16, 40, 13], [28, 26, 14], [44, 18, 14], [61, 19, 14], [75, 28, 13], [85, 41, 12], [50, 31, 15], [34, 34, 11], [67, 34, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff8ea"/>`).join('')}${flower(74, 22, 7, '#59a9f5', '#ffe08a')}${nose('#f3b9c6')}`, light: 1 },
  { name: 'Dino Menta', c: '#6fd3ae', d: '#42a884', t: '#c8f2e2',
    back: '<path d="M22 34L20 16 36 22 42 4 54 18 68 6 68 24 84 20 78 40z" fill="#ff8a5c"/>',
    front: `${pair('<circle cx="45" cy="69" r="2" fill="#23725a"/>')}${pair('<circle cx="20" cy="42" r="4" fill="#42a884"/><circle cx="30" cy="35" r="3" fill="#42a884"/>')}` },
  { name: 'Coala Coração', c: '#a9b4c6', d: '#8290a6', t: '#dae1ec',
    back: pair('<circle cx="12" cy="42" r="19" fill="#8290a6"/><circle cx="12" cy="43" r="11" fill="#ffd0dc"/>'),
    front: '<ellipse cx="50" cy="66" rx="8" ry="11" fill="#3c4458"/><ellipse cx="47" cy="61" rx="2.4" ry="3.4" fill="#8290a6"/><path d="M66 36C52 26 56 14 66 20 76 14 80 26 66 36Z" fill="#e8364f"/>', mouthY: 81 },
  { name: 'Pintinho Hélice', c: '#ffdf5c', d: '#e6b422', t: '#fff0ad',
    back: '', front: '<path d="M24 34Q28 12 50 12T76 34Q50 26 24 34Z" fill="#2f8fe0"/><path d="M41 28Q42 14 50 12 58 14 59 28 50 26 41 28Z" fill="#fff"/><path d="M50 12V4" stroke="#2a1714" stroke-width="3"/><ellipse cx="38" cy="4" rx="12" ry="4" fill="#f0453a"/><ellipse cx="62" cy="4" rx="12" ry="4" fill="#3fae49"/><path d="M41 67Q50 60 59 67 50 76 41 67Z" fill="#ff8a1f"/>', mouthY: 79 },
].map((m) => ({ ...m, cute: 1, body: HEAD }));

export const MONSTERS = [...MONSTRINHOS, ...FOFINHOS];
export const THEMES = [{ name: 'Monstrinhos', from: 0 }, { name: 'Fofinhos', from: 12 }];
export const THEME_SIZE = 12;
export const themeOf = (i) => Math.floor(i / THEME_SIZE);

let uid = 0;

function cuteFace(m, mood) {
  const ink = '#2a1714';
  const line = m.name === 'Ovelha Nuvem' ? '#fff' : ink;
  const eye = (x, s) => {
    const col = m.light ? '#fff' : ink;
    if (mood === 'happy') return `<path d="M${x - 7} 61Q${x} 49 ${x + 7} 61" fill="none" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/>`;
    if (mood === 'cry') return `<path d="M${x - 7} 55Q${x} 66 ${x + 7} 55" fill="none" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/>${tear(x, 62)}`;
    const dot = `<ellipse cx="${x}" cy="58" rx="5.6" ry="7.2" fill="${col}"/>${m.light ? `<ellipse cx="${x}" cy="59" rx="3.6" ry="5" fill="${ink}"/>` : ''}<circle cx="${x - 1.6}" cy="55" r="2" fill="#fff"/>`;
    if (mood === 'rage') return `<ellipse cx="${x}" cy="58" rx="8" ry="8" fill="#fff" stroke="${ink}" stroke-width="2"/><circle cx="${x}" cy="59" r="3.2" fill="${ink}"/><path d="M${x - 8} ${46 - 5 * s}L${x + 9} ${50 + 5 * s}" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`;
    return mood === 'sad' ? `${dot}<path d="M${x - 7} ${46 + 3 * s}L${x + 7} ${46 - 3 * s}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/><path d="M${x + 6 * -s} 66q-5 8 0 10 5-2 0-10z" fill="#4db4ff"/>` : dot;
  };
  const y = m.mouthY || 74;
  const mouth = mood === 'happy' ? `<path d="M42 ${y - 1}H58Q57 ${y + 11} 50 ${y + 11}T42 ${y - 1}Z" fill="#8a2238"/><path d="M46 ${y + 8}q4-4 8 0-4 5-8 0z" fill="#ff8fa0"/>`
    : mood === 'cry' ? wail(y, 0.8) : mood === 'rage' ? gnash(y, 0.8) : mood === 'sad' ? `<path d="M43 ${y + 6}Q50 ${y - 2} 57 ${y + 6}" fill="none" stroke="${line}" stroke-width="3.2" stroke-linecap="round"/>`
      : `<path d="M41 ${y}Q45.500 ${y + 7} 50 ${y} 54.500 ${y + 7} 59 ${y}" fill="none" stroke="${line}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `${pair('<ellipse cx="19" cy="71" rx="7" ry="4.500" fill="#ff6f91" opacity=".6"/>')}<g class="eyes">${eye(31, 1)}${eye(69, -1)}</g>${mouth}`;
}

const gnash = (y, s = 1) => `<rect x="${50 - 15 * s}" y="${y - 2}" width="${30 * s}" height="${13 * s}" rx="4" fill="#fff" stroke="#2a1714" stroke-width="3"/><path d="M${50 - 7 * s} ${y - 1}v${11 * s}M50 ${y - 1}v${11 * s}M${50 + 7 * s} ${y - 1}v${11 * s}M${50 - 14 * s} ${y - 2 + 6.5 * s}h${28 * s}" stroke="#2a1714" stroke-width="2"/>`;
/** Exageros por cima do rosto, usados também nas fotos. */
export const FLOOD = '<ellipse class="puddle" cx="50" cy="97" rx="50" ry="8" fill="#4db4ff"/><path class="gush" d="M28 56Q6 40-10 84" /><path class="gush" d="M72 56Q94 40 110 84"/>';
export const STEAM = '<g class="steam" fill="#fff" stroke="#2a1714" stroke-width="2"><path d="M8 26q-16-2-13-14 3-10 13-7 7-9 14 0 8 6 0 15-6 8-14 6z"/><path d="M92 26q16-2 13-14-3-10-13-7-7-9-14 0-8 6 0 15 6 8 14 6z"/></g>';
const fury = (m, id) => `<path d="${m.body}" clip-path="url(#${id})" fill="#ea1a10" opacity=".82"/>`;
const over = (mood) => (mood === 'cry' ? FLOOD : mood === 'rage' ? STEAM : '');
const tear = (x, y) => `<path class="tear" d="M${x} ${y}q-7 10 0 13 7-3 0-13z" fill="#4db4ff" stroke="#1b6fb5" stroke-width="1"/>`;
const wail = (y, s = 1) => `<path d="M${50 - 13 * s} ${y + 15 * s}Q${50 - 14 * s} ${y - 2} 50 ${y - 2}T${50 + 13 * s} ${y + 15 * s}Q50 ${y + 9 * s} ${50 - 13 * s} ${y + 15 * s}Z" fill="#8a2238" stroke="#2a1714" stroke-width="2"/>`;

/** mood: 'normal' | 'happy' | 'sad' | 'rage' (vermelho de raiva) | 'cry' (chorando) */
export function monster(i, mood = 'normal') {
  const m = MONSTERS[i];
  const id = `m${uid++}`;
  if (m.cute) return svg(m, id, m.front + (mood === 'rage' ? fury(m, id) : '') + cuteFace(m, mood) + over(mood));
  const ink = '#2a1714';
  const eyes = m.eyes.map(([x, y, r]) => {
    if (mood === 'happy') return `<path d="M${x - r} ${y + 3}Q${x} ${y - r * 1.5} ${x + r} ${y + 3}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`;
    if (mood === 'cry') return `<path d="M${x - r} ${y - 2}Q${x} ${y + r * 1.2} ${x + r} ${y - 2}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>${tear(x, y + 6)}`;
    const eye = `<circle cx="${x}" cy="${y}" r="${r}" fill="${m.iris || '#fff'}" stroke="${ink}" stroke-width="2"/><circle cx="${x}" cy="${y + (mood === 'sad' ? r * 0.35 : 0)}" r="${r * 0.52}" fill="${ink}"/><circle cx="${x - r * 0.2}" cy="${y - r * 0.2}" r="${r * 0.18}" fill="#fff"/>`;
    if (mood !== 'sad' && mood !== 'rage') return eye;
    const s = (x === 50 ? 0 : x < 50 ? 1 : -1) * (mood === 'rage' ? -1.2 : 1);
    return `${eye}<path d="M${x - r - 1} ${y - r * 0.7 + 4 * s}L${x + r + 1} ${y - r * 0.7 - 4 * s}" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`;
  }).join('');
  const y = m.mouthY || Math.max(...m.eyes.map((e) => e[1] + e[2])) + 8;
  const mouth = mood === 'cry' ? wail(y) : mood === 'rage' ? gnash(y) : mood === 'sad'
    ? `<path d="M40 ${y + 8}Q50 ${y - 2} 60 ${y + 8}" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`
    : mood === 'happy'
      ? `<path d="M35 ${y - 1}H65Q63 ${y + 17} 50 ${y + 17}T35 ${y - 1}Z" fill="${ink}"/><path d="M43 ${y + 13}Q50 ${y + 6} 57 ${y + 13} 50 ${y + 19} 43 ${y + 13}Z" fill="#ff7d8c"/>`
      : `<path d="M39 ${y}Q50 ${y + 11} 61 ${y}" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`;
  const teeth = ['sad', 'rage', 'cry'].includes(mood) ? '' : m.fangs ? `<path d="M42 ${y + 2}l3 8 4-6zM58 ${y + 2}l-3 8-4-6z" fill="#fff"/>` : m.tooth ? `<path d="M46 ${y + 3}h8v7h-8z" fill="#fff"/>` : '';
  return svg(m, id, `${mood === 'rage' ? fury(m, id) : ''}<g class="eyes">${eyes}</g>${mouth}${teeth}${over(mood)}`);
}

const svg = (m, id, face) => `<svg class="monster" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><path d="${m.body}"/></clipPath></defs>${m.back}<path d="${m.body}" fill="${m.d}"/><g clip-path="url(#${id})"><path d="${m.body}" fill="${m.c}" transform="translate(-7 -6)"/></g>${face}</svg>`;
