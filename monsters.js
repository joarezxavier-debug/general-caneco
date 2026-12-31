// 12 monstrinhos originais em SVG. Cor E formato mudam, para não depender só da cor.
// c = corpo, d = sombra, t = fundo da tela na vez do jogador.

const horn = (x, dir) => `<path d="M${x} 30 q${-4 * dir} -16 ${-14 * dir} -20 q${-3 * dir} 16 ${2 * dir} 28z" fill="#fff3d6"/>`;

export const MONSTERS = [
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

let uid = 0;

/** mood: 'normal' | 'happy' | 'sad' */
export function monster(i, mood = 'normal') {
  const m = MONSTERS[i];
  const id = `m${uid++}`;
  const ink = '#2a1714';
  const eyes = m.eyes.map(([x, y, r]) => {
    if (mood === 'happy') return `<path d="M${x - r} ${y + 3}Q${x} ${y - r * 1.5} ${x + r} ${y + 3}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`;
    const eye = `<circle cx="${x}" cy="${y}" r="${r}" fill="${m.iris || '#fff'}" stroke="${ink}" stroke-width="2"/><circle cx="${x}" cy="${y + (mood === 'sad' ? r * 0.35 : 0)}" r="${r * 0.52}" fill="${ink}"/><circle cx="${x - r * 0.2}" cy="${y - r * 0.2}" r="${r * 0.18}" fill="#fff"/>`;
    if (mood !== 'sad') return eye;
    const s = x === 50 ? 0 : x < 50 ? 1 : -1;
    return `${eye}<path d="M${x - r - 1} ${y - r * 0.7 + 4 * s}L${x + r + 1} ${y - r * 0.7 - 4 * s}" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`;
  }).join('');
  const y = m.mouthY || Math.max(...m.eyes.map((e) => e[1] + e[2])) + 8;
  const mouth = mood === 'sad'
    ? `<path d="M40 ${y + 8}Q50 ${y - 2} 60 ${y + 8}" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`
    : mood === 'happy'
      ? `<path d="M35 ${y - 1}H65Q63 ${y + 17} 50 ${y + 17}T35 ${y - 1}Z" fill="${ink}"/><path d="M43 ${y + 13}Q50 ${y + 6} 57 ${y + 13} 50 ${y + 19} 43 ${y + 13}Z" fill="#ff7d8c"/>`
      : `<path d="M39 ${y}Q50 ${y + 11} 61 ${y}" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`;
  const teeth = mood === 'sad' ? '' : m.fangs ? `<path d="M42 ${y + 2}l3 8 4-6zM58 ${y + 2}l-3 8-4-6z" fill="#fff"/>` : m.tooth ? `<path d="M46 ${y + 3}h8v7h-8z" fill="#fff"/>` : '';
  return `<svg class="monster" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="${id}"><path d="${m.body}"/></clipPath></defs>${m.back}<path d="${m.body}" fill="${m.d}"/><g clip-path="url(#${id})"><path d="${m.body}" fill="${m.c}" transform="translate(-7 -6)"/></g>${eyes}${mouth}${teeth}</svg>`;
}
