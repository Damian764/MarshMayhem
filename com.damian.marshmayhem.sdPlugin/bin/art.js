'use strict';
// All artwork is generated here as 144x144 SVG. Basic shapes and gradients only (Stream Deck's SVG renderer is limited: no filters or clipping).
const wrap = (body) => `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">${body}</svg>`;
const rect = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const circ = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const oval = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, stroke, w, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const text = (x, y, s, size, fill = '#fff', anchor = 'middle', extra = '') =>
  `<text x="${x}" y="${y}" font-family="Arial" font-weight="bold" font-size="${size}" fill="${fill}" text-anchor="${anchor}" ${extra}>${s}</text>`;
// Text with a dark outline, drawn twice because not every renderer supports paint-order.
const title = (x, y, s, size, fill = '#fff') => text(x, y, s, size, '#1a0f08', 'middle', 'stroke="#1a0f08" stroke-width="7" stroke-linejoin="round"') + text(x, y, s, size, fill);

const stops = (cols) => cols.map((c, i) => `<stop offset="${i / (cols.length - 1)}" stop-color="${c}"/>`).join('');
const linear = (id, ...cols) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(cols)}</linearGradient></defs>`;
const radial = (id, ...cols) => `<defs><radialGradient id="${id}" cx="0.5" cy="0.42" r="0.68">${stops(cols)}</radialGradient></defs>`;
const g = (id) => `url(#${id})`;
const INK = '#1b120c';
const ink = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
const glint = (x, y, r, fill = '#fff') => path(`M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z`, fill);
const ground = (w = 44) => oval(72, 120, w, 8, '#000', 'opacity="0.38"');

// An original side-view duck. c = [body light, body dark, head light, head dark, wing light, wing dark, chest]
function duck(c, { ring = false } = {}) {
  return ground(48) +
    linear('db', c[0], c[1]) + linear('dh', c[2], c[3]) + linear('dw', c[4], c[5]) + linear('dbill', '#ffc23c', '#e06a0a') +
    path('M14 64 Q30 70 44 76 Q58 68 82 72 Q82 40 104 36 Q126 38 124 60 Q122 70 113 74 Q128 96 108 110 Q86 124 54 118 Q30 110 24 90 Z', g('db'), ink()) +
    path('M106 78 Q122 94 108 108 Q98 116 86 118 Q108 100 106 78 Z', c[6]) +
    path('M82 72 Q82 40 104 36 Q126 38 124 60 Q122 70 113 74 Q98 82 82 72 Z', g('dh'), ink()) +
    (ring ? line('M85 74 Q98 83 112 75', '#f4f1e6', 5) : '') +
    path('M121 53 Q134 54 142 63 Q140 68 132 68 Q126 72 119 68 Z', g('dbill'), ink(3)) + line('M122 62 Q130 64 139 63', '#8a3d05', 2) +
    circ(108, 53, 6, '#fff', ink(2)) + circ(109.5, 53.5, 3.4, '#120a05') + circ(111, 51.8, 1.4, '#fff') +
    path('M40 86 Q62 74 94 88 Q88 106 66 106 Q52 104 30 92 Q36 90 40 86 Z', g('dw'), ink(3)) +
    line('M52 92 Q66 98 82 94 M58 100 Q68 103 76 101', c[5], 3) +
    line('M92 44 Q100 39 110 40', '#fff', 3, 'opacity="0.55"') + line('M50 80 Q62 76 74 79', '#fff', 3, 'opacity="0.4"');
}

const frogArt = () => ground(48) + linear('fr', '#a4ea55', '#2f8f25') +
  path('M24 96 Q22 56 72 56 Q122 56 120 96 Q112 120 72 119 Q32 120 24 96 Z', g('fr'), ink()) +
  circ(46, 56, 20, g('fr'), ink()) + circ(98, 56, 20, g('fr'), ink()) +
  circ(46, 54, 12, '#fffbe8', ink(2)) + circ(98, 54, 12, '#fffbe8', ink(2)) + circ(48, 55, 6.5, '#140c05') + circ(96, 55, 6.5, '#140c05') +
  circ(50.5, 52, 2.4, '#fff') + circ(98.5, 52, 2.4, '#fff') +
  oval(72, 102, 30, 13, '#e6f6a4') + line('M46 88 Q72 105 98 88', INK, 4) + circ(37, 88, 6, '#ff8f7a', 'opacity="0.7"') + circ(107, 88, 6, '#ff8f7a', 'opacity="0.7"') +
  circ(66, 74, 2.2, INK) + circ(78, 74, 2.2, INK);

const bootArt = () => ground(46) + linear('bt', '#c08a54', '#6d4524') + linear('bc', '#f2d39c', '#b98a4e') +
  path('M44 30 H86 V76 Q94 82 108 85 Q122 90 120 108 H40 Z', g('bt'), ink()) +
  path('M38 106 H122 V114 Q122 119 116 119 H110 V114 H100 V119 H88 V114 H78 V119 H66 V114 H56 V119 H42 Q38 119 38 114 Z', '#3b2716', ink(3)) +
  rect(40, 22, 50, 16, g('bc'), 6, ink()) + line('M64 48 L84 56 M84 48 L64 56 M64 60 L84 68 M84 60 L64 68', '#f6e2b8', 3.5) +
  [48, 56, 64, 68].map((y) => circ(63, y - 2, 2.4, '#e8c25a')).join('') + line('M52 44 V90', '#fff', 5, 'opacity="0.25"') +
  line('M92 90 Q106 92 112 102', '#fff', 4, 'opacity="0.3"');

const shellArt = () => ground(34) + linear('sr', '#ff6a5c', '#a3141c') + linear('sg', '#ffe79a', '#b07d14') +
  path('M48 32 Q48 22 58 22 H86 Q96 22 96 32 V98 H48 Z', g('sr'), ink()) +
  line('M54 30 L62 24 M68 30 L74 24 M80 30 L88 25', '#7c0d14', 3) +
  rect(48, 56, 48, 24, '#f6e7c4', 0, ink(2)) + glint(72, 68, 10, '#c4282c') +
  rect(46, 94, 52, 22, g('sg'), 3, ink()) + rect(42, 112, 60, 10, g('sg'), 3, ink(3)) +
  line('M56 34 V52 M56 84 V90', '#fff', 6, 'opacity="0.55"') + line('M54 99 V108', '#fff', 5, 'opacity="0.7"');

const featherArt = () => ground(36) + linear('fe', '#e6fbff', '#4aa8dc', '#2a5f9e') +
  path('M118 20 Q76 18 52 48 Q36 70 38 104 L48 96 L46 106 Q80 104 96 84 L84 84 L104 72 Q112 58 112 50 L102 54 Q116 38 118 20 Z', g('fe'), ink()) +
  line('M24 126 Q56 84 108 30', INK, 8) + line('M24 126 Q56 84 108 30', '#fff6dc', 4) +
  line('M52 88 Q62 90 76 92 M60 74 Q74 76 92 72 M72 60 Q86 60 104 50 M52 88 Q46 76 46 64 M66 68 Q62 56 64 46 M82 52 Q78 42 82 32', '#2d6e9c', 2.5);

const wildArt = () => radial('wg', '#ffd6fa', '#d33ac6', '#5c0d70') + linear('wm', '#ffffff', '#ffb8f2') +
  circ(72, 62, 46, INK) + circ(72, 62, 42, g('wg')) + circ(72, 62, 30, 'none', `stroke="${g('wm')}" stroke-width="6"`) +
  line('M72 12 V44 M72 80 V112 M22 62 H54 M90 62 H122', INK, 12) + line('M72 12 V44 M72 80 V112 M22 62 H54 M90 62 H122', '#fff', 6) +
  circ(72, 62, 9, '#ffe45c', ink(3)) + glint(104, 30, 12) + glint(40, 90, 7);

const hornArt = () => linear('hg', '#fff1a8', '#f0b01c', '#9c6200') +
  path('M24 56 L42 52 Q84 48 116 20 V108 Q84 80 42 76 L24 70 Z', g('hg'), ink()) +
  oval(116, 64, 11, 44, g('hg'), ink()) + oval(117, 64, 6, 34, '#5a3300') +
  rect(12, 54, 14, 18, g('hg'), 3, ink(3)) + rect(50, 51, 9, 27, '#b3261e', 2, ink(3)) +
  line('M56 78 Q60 106 82 80', INK, 10) + line('M56 78 Q60 106 82 80', '#b97f12', 4) +
  line('M44 58 Q78 54 104 34', '#fff', 5, 'opacity="0.7"') + glint(34, 32, 11) + glint(92, 22, 7);

const tntArt = () => ground(48) + linear('tr', '#ff7a5a', '#c1281c', '#7d0f0c') +
  [[34, 56, 64], [86, 56, 64], [59, 48, 72]].map(([x, y, h]) => rect(x, y, 26, h, g('tr'), 6, ink()) + oval(x + 13, y + 3, 10, 4, '#f3d6a0', ink(2)) + line(`M${x + 7} ${y + 14} V${y + h - 10}`, '#fff', 4, 'opacity="0.4"')).join('') +
  rect(28, 76, 88, 24, '#2a2320', 4, ink(3)) + text(72, 95, 'TNT', 21, '#ffd54a') +
  line('M72 50 Q70 26 98 26', INK, 7) + line('M72 50 Q70 26 98 26', '#d8c49a', 3) + glint(102, 26, 15, '#ffb300') + circ(102, 26, 5, '#fff');

// [background centre, background edge, frame, art]
const SYMBOL_ART = {
  gold: ['#d89a1c', '#3d2603', '#ffd54a', duck(['#ffec8a', '#e39a00', '#fff6b8', '#f0b400', '#ffd23a', '#b97800', '#fff3a8']) + glint(30, 40, 13, '#fffbe0') + glint(66, 26, 8, '#fffbe0') + glint(128, 96, 7, '#fffbe0')],
  green: ['#2f8f77', '#082820', '#cfdbe6', duck(['#e4ded0', '#8f897a', '#4fe08c', '#0b6b3c', '#a39a86', '#5d5647', '#7c4a2a'], { ring: true })],
  brown: ['#9a6436', '#2a170a', '#cfdbe6', duck(['#c98e55', '#7b4a22', '#a76f3f', '#5a3517', '#8f5e33', '#4a2a10', '#e0b47c'])],
  frog: ['#3b7f3c', '#0b2210', '#9fb4a0', frogArt()],
  boot: ['#56648a', '#151a2b', '#8f9cb5', bootArt()],
  shell: ['#8a3a52', '#27101a', '#b48a96', shellArt()],
  feather: ['#2f6296', '#0c1b33', '#86a8cc', featherArt()],
  wild: ['#8b2aa3', '#22062e', '#ff8bec', wildArt()],
  horn: ['#d06a10', '#3a1600', '#ffd54a', hornArt()],
  tnt: ['#9a2a1e', '#240606', '#ff8a5a', tntArt()],
};
const LABEL = { wild: ['WILD', '#ffd6fa'], horn: ['BONUS', '#ffe45c'] };
const REEDS = 'M0 144 V112 Q6 124 8 134 Q8 108 14 94 Q16 116 18 134 Q24 118 30 114 Q24 130 28 144 Z M144 144 V104 Q138 118 136 132 Q136 112 128 98 Q130 120 126 134 Q122 124 114 120 Q120 132 118 144 Z';

function backdrop(centre, edge, frame) {
  return radial('bg', centre, edge) + rect(0, 0, 144, 144, g('bg')) + path(REEDS, '#000', 'opacity="0.28"') +
    line('M22 128 H58 M84 134 H116 M52 138 H70', '#fff', 2.5, 'opacity="0.16"') +
    rect(3, 3, 138, 138, 'none', 16, `stroke="${frame}" stroke-width="3" opacity="0.85"`);
}

// Small looping motion per symbol; k runs 0..1.
function motion(sym, k) {
  const s = Math.sin(k * Math.PI * 2), a = Math.abs(s);
  if (sym === 'gold' || sym === 'green' || sym === 'brown') // bob and flap
    return { t: `translate(0 ${-7 * a}) rotate(${5 * s} 72 90)`, extra: path(`M42 88 Q54 ${88 - 58 * a} 94 88 Q72 98 42 88 Z`, '#fff', `opacity="0.7" ${ink(3)}`) };
  if (sym === 'frog') return { t: `translate(0 ${-18 * a})`, extra: '' };
  if (sym === 'wild') return { t: `rotate(${k * 90} 72 62)`, extra: '' };
  if (sym === 'horn') return { t: `rotate(${9 * s} 40 64)`, extra: [0, 1].map((i) => line(`M${130 + i * 7} ${42 - i * 8} q${9 + 4 * a} 22 0 ${44 + i * 16}`, '#fff', 4)).join('') };
  if (sym === 'tnt') return { t: `translate(${3 * Math.sin(k * Math.PI * 12)} 0)`, extra: glint(102, 26, 14 + 12 * a, '#ffe45c') + circ(102, 26, 5, '#fff') };
  return { t: `rotate(${12 * s} 72 80)`, extra: '' };
}

function tile(sym, mult = 0, { hit = false, dim = false, offset = 0, phase = null, squash = 0, aim = 1, pop = 0, glow = false } = {}) {
  const [centre, edge, frame, art] = SYMBOL_ART[sym];
  const m = phase === null ? { t: '', extra: '' } : motion(sym, phase);
  const land = squash ? `translate(72 124) scale(${1 + squash} ${1 - squash}) translate(-72 -124)` : '';
  const label = LABEL[sym] ? title(72, 134, LABEL[sym][0], 27, LABEL[sym][1]) : '';
  let body = backdrop(centre, edge, frame) + `<g transform="translate(0 ${offset}) ${land}"><g transform="${m.t}">${art}${m.extra}</g>${label}</g>`;
  if (dim) body += rect(0, 0, 144, 144, '#02060a', 0, 'opacity="0.62"');
  if (hit) {
    const cross = (c, w) => circ(72, 72, 46, 'none', `stroke="${c}" stroke-width="${w}"`) + line('M72 12 V48 M72 96 V132 M12 72 H48 M96 72 H132', c, w);
    body += `<g transform="translate(72 72) scale(${aim}) translate(-72 -72)">${cross(INK, 11)}${cross('#ff4b3e', 5)}${circ(72, 72, 5, '#ff4b3e')}</g>` +
      rect(4, 4, 136, 136, 'none', 15, 'stroke="#ffe45c" stroke-width="8"') + rect(10, 10, 124, 124, 'none', 11, 'stroke="#fff" stroke-width="2" opacity="0.8"');
  }
  if (glow) body += rect(0, 0, 144, 144, '#ffd54a', 0, 'opacity="0.22"') + rect(4, 4, 136, 136, 'none', 15, 'stroke="#fff2a8" stroke-width="9"') + glint(30, 34, 20) + glint(112, 112, 15);
  const b = pop ? `<g transform="translate(112 21) scale(${1 + pop}) translate(-112 -21)">${badge(mult)}</g>` : badge(mult);
  return wrap(body + b);
}

// Multiplier badge; its colour heats up as the multiplier grows.
const badge = (m) => {
  if (m <= 0) return '';
  const c = m >= 32 ? ['#ff6ad5', '#8a0f78'] : m >= 8 ? ['#ff6b5c', '#a50f2c'] : m >= 2 ? ['#ffb02e', '#a35400'] : ['#46566a', '#141b24'];
  return linear('bd', ...c) + rect(83, 5, 56, 33, g('bd'), 11, 'stroke="#ffe9a0" stroke-width="2.5"') + title(111, 30, 'x' + m, m >= 100 ? 21 : 24, '#fff6c4');
};

const STAR = 'M72 6 L88 44 L128 26 L108 64 L140 84 L100 92 L110 134 L76 108 L46 138 L46 98 L6 94 L38 70 L18 32 L58 46 Z';
const scaled = (k, body) => `<g transform="translate(72 74) scale(${k}) translate(-72 -74)">${body}</g>`;

// Shot symbol: a muzzle flash, then feathers drifting out. k runs 0..1.
function puff(mult = 0, k = 0.5) {
  let body = k < 0.2 ? rect(0, 0, 144, 144, '#fff6c8') : backdrop('#27455c', '#08121b', '#3d5a70');
  if (k < 0.45) body += scaled(0.35 + k * 1.6, path(STAR, '#ffe45c'));
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4, d = 12 + 56 * k, x = 72 + Math.cos(a) * d, y = 72 + Math.sin(a) * d + 34 * k * k;
    body += `<g transform="translate(${x} ${y}) rotate(${i * 60 + k * 240})">` + path('M0 -17 Q13 0 0 19 Q-13 0 0 -17 Z', i % 2 ? '#fff' : '#8fd0ee', ink(2.5)) + line('M0 -12 V17', '#4a7fa0', 2) + '</g>';
  }
  return wrap(body + badge(mult));
}

// TNT explosion: grows, then turns to smoke. k runs 0..1.
function blast(mult = 0, k = 0.4) {
  let body = rect(0, 0, 144, 144, k < 0.2 ? '#fff' : '#241008');
  if (k < 0.7) body += scaled(0.3 + k * 1.4, path(STAR, '#ff8a1f') + circ(74, 76, 28, '#ffe45c'));
  else for (const [x, y, r] of [[44, 60, 30], [92, 50, 26], [80, 96, 34], [40, 102, 22]]) body += circ(x, y - (k - 0.7) * 60, r * (1.6 - k), '#8b8b8b');
  return wrap(body + badge(mult));
}

// Banner letter with spinning rays behind it.
function party(ch, k) {
  let rays = '';
  for (let i = 0; i < 6; i++) rays += `<path d="M72 72 L62 -30 L82 -30 Z" fill="#ffb300" opacity="0.55" transform="rotate(${i * 60 + k * 60} 72 72)"/>`;
  return wrap(radial('pt', '#c42c8c', '#36062c') + rect(0, 0, 144, 144, g('pt')) + rays + rect(4, 4, 136, 136, 'none', 16, 'stroke="#ffd54a" stroke-width="5"') + scaled(1 + 0.12 * Math.sin(k * Math.PI * 4), title(72, 102, ch, 86, '#ffe45c')));
}

// A duck crossing one key; x is its horizontal offset, k drives the wings.
const flyer = (x, k, bg = '#163450') => wrap(rect(0, 0, 144, 144, bg) + `<g transform="translate(${x} 0)">${SYMBOL_ART.gold[1]}${motion('gold', k).extra}</g>`);

const empty = (mult = 0) => wrap(backdrop('#1d3547', '#08111a', '#2c4357') + badge(mult));

const TINTS = { '#1c2733': ['#3a5068', '#15202e'], '#7a3b00': ['#e58a1c', '#6b2c00'], '#8a1f4d': ['#e03a7c', '#5e0c33'], '#1f5f8a': ['#33a0dc', '#0e3a5c'],
  '#1d7a3c': ['#35b85c', '#0c5225'], '#27a34f': ['#58e07f', '#128038'], '#55606c': ['#7c8895', '#333c47'] };

function panel(label, value, { bg = '#1c2733', color = '#fff', sub = '' } = {}) {
  const v = String(value);
  const size = v.length > 8 ? 24 : v.length > 6 ? 29 : v.length > 4 ? 36 : 46;
  const [top, bottom] = TINTS[bg] || [bg, bg];
  return wrap(rect(0, 0, 144, 144, '#05090e') + linear('pn', top, bottom) + linear('rim', '#f3d68a', '#7a5a1c') +
    rect(5, 5, 134, 134, g('pn'), 20, `stroke="${g('rim')}" stroke-width="4"`) + rect(11, 10, 122, 40, '#fff', 15, 'opacity="0.1"') +
    text(72, 38, label, 22, '#f1e3bd') + title(72, 91, v, size, color) + (sub ? text(72, 124, sub, 19, '#e3ebf3') : ''));
}

// Banner text split over several keys of one row.
const letter = (ch, bg = '#101820', color = '#ffe45c') => wrap(rect(0, 0, 144, 144, bg) + text(72, 100, ch, 82, color));

// Coloured rim and tint laid over a field key during the bonus.
const themed = (svg, color) => svg.replace('</svg>', rect(0, 0, 144, 144, color, 0, 'opacity="0.1"') + rect(2, 2, 140, 140, 'none', 16, `stroke="${color}" stroke-width="5"`) + '</svg>');

// A column still to land while two horns are already showing.
function waiting(k) {
  const a = Math.abs(Math.sin(k * Math.PI * 6));
  return wrap(radial('wt', '#ffb21c', '#3a1600') + rect(0, 0, 144, 144, g('wt'), 0, `opacity="${0.35 + 0.65 * a}"`) +
    rect(4, 4, 136, 136, 'none', 16, 'stroke="#ffe45c" stroke-width="7"') + title(72, 100, '?', 80 + 12 * a, '#fff6c4'));
}

// Falling coins; seed keeps neighbouring keys out of step.
function coins(k, seed) {
  let body = radial('cb', '#5a2a78', '#12051f') + rect(0, 0, 144, 144, g('cb'));
  for (let i = 0; i < 4; i++) {
    const x = 22 + ((seed * 37 + i * 53) % 100), y = ((k * 2 + i * 0.27 + seed * 0.13) % 1) * 190 - 22, w = 4 + 14 * Math.abs(Math.sin(k * 9 + i + seed));
    body += oval(x, y, w, 18, '#ffcf33', ink(3)) + oval(x, y, w * 0.45, 9, '#fff0a0');
  }
  return wrap(body);
}

const dataUrl = (svg) => 'data:image/svg+xml,' + encodeURIComponent(svg);

module.exports = { themed, waiting, coins, tile, puff, party, flyer, blast, empty, panel, letter, dataUrl, SYMBOL_ART };
