'use strict';
// Pure game logic. No Stream Deck code here, so it can be simulated.
const COLS = 6, ROWS = 4, CELLS = COLS * ROWS;
const MIN_MATCH = 8, MAX_MULT = 128, MAX_WIN_X = 5000;

// id: [spawn weight, pay at 7-8, 9-10, 11+]  (pays are x bet, before PAY_SCALE)
const SYMBOLS = {
  feather: [20, 0.2, 0.5, 1.5],
  shell:   [19, 0.25, 0.6, 2],
  boot:    [17, 0.3, 0.8, 2.5],
  frog:    [15, 0.4, 1, 4],
  brown:   [12, 0.8, 2, 8],
  green:   [10, 1.2, 4, 15],
  gold:    [7, 2.5, 8, 40],
};
const SPECIAL = { wild: 1.6, horn: 2.0, tnt: 0.7 };
const PAY_SCALE = 1.17;
const FREE_SCALE = 0.47; // pay factor inside the bonus, tuned by simulation
// Bonus tiers. start = multiplier every spot begins with, cost = bonus buy price (x bet).
const TIERS = [
  { name: 'DAWN', horns: 3, spins: 8, start: 1, cost: 48 },
  { name: 'DUSK', horns: 4, spins: 10, start: 2, cost: 140 },
  { name: 'GOLD', horns: 5, spins: 12, start: 4, cost: 345 },
];
const EXTRA_SPINS = 3, MAX_EXTRA = 12, FLOCK_CHANCE = 0.14, LAST_FLOCK_CHANCE = 0.5;

const defaultRng = () => require('node:crypto').randomInt(0, 2 ** 32) / 2 ** 32;

function draw(rng, allowHorn) {
  const table = Object.entries(SYMBOLS).map(([k, v]) => [k, v[0]]);
  for (const [k, w] of Object.entries(SPECIAL)) if (k !== 'horn' || allowHorn) table.push([k, w]);
  let r = rng() * table.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of table) if ((r -= w) < 0) return k;
  return table[0][0];
}

function findWins(grid) {
  const wilds = [];
  grid.forEach((s, i) => s === 'wild' && wilds.push(i));
  const wins = [];
  for (const [sym, def] of Object.entries(SYMBOLS)) {
    const own = [];
    grid.forEach((s, i) => s === sym && own.push(i));
    const n = own.length + wilds.length;
    if (!own.length || n < MIN_MATCH) continue;
    const pay = def[n >= 12 ? 3 : n >= 10 ? 2 : 1] * PAY_SCALE;
    wins.push({ sym, count: n, pay, cells: own.concat(wilds) });
  }
  return wins;
}

// Remove cells, let symbols above fall, refill from the top.
function collapse(grid, removed, rng) {
  const next = grid.slice();
  for (let c = 0; c < COLS; c++) {
    const keep = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      const i = r * COLS + c;
      if (!removed.has(i)) keep.push(grid[i]);
    }
    for (let r = ROWS - 1, k = 0; r >= 0; r--, k++) {
      next[r * COLS + c] = k < keep.length ? keep[k] : draw(rng, false);
    }
  }
  return next;
}

// A position is "marked" at 1 after its first hit, then doubles on every later hit.
const bump = (m) => (m === 0 ? 1 : Math.min(m * 2, MAX_MULT));

function neighbours(i) {
  const r = Math.floor(i / COLS), c = i % COLS, out = [];
  for (let y = r - 1; y <= r + 1; y++)
    for (let x = c - 1; x <= c + 1; x++)
      if (y >= 0 && y < ROWS && x >= 0 && x < COLS) out.push(y * COLS + x);
  return out;
}

// One spin including all tumbles. `mults` is mutated. Returns animation steps.
function spin(mults, rng = defaultRng, { forceHorns = 0, allowHorn = true, scale = 1 } = {}) {
  let grid = Array.from({ length: CELLS }, () => draw(rng, allowHorn));
  if (forceHorns) {
    grid = grid.map((s) => (s === 'horn' ? 'feather' : s));
    const free = [...grid.keys()];
    for (let n = 0; n < forceHorns; n++) grid[free.splice(Math.floor(rng() * free.length), 1)[0]] = 'horn';
  }
  const steps = [{ type: 'drop', grid: grid.slice(), mults: mults.slice() }];
  let win = 0;
  for (let guard = 0; guard < 100; guard++) {
    const wins = findWins(grid);
    let removed;
    if (wins.length) {
      let stepWin = 0;
      removed = new Set();
      for (const w of wins) {
        const sum = w.cells.reduce((a, i) => a + mults[i], 0);
        w.total = w.pay * scale * Math.max(1, sum);
        stepWin += w.total;
        w.cells.forEach((i) => removed.add(i));
      }
      win += stepWin;
      steps.push({ type: 'shoot', grid: grid.slice(), mults: mults.slice(), cells: [...removed], stepWin, win });
      removed.forEach((i) => (mults[i] = bump(mults[i])));
    } else {
      const bombs = [...grid.keys()].filter((i) => grid[i] === 'tnt');
      if (!bombs.length) break;
      removed = new Set();
      bombs.forEach((b) => neighbours(b).forEach((i) => grid[i] !== 'horn' && removed.add(i)));
      steps.push({ type: 'boom', grid: grid.slice(), mults: mults.slice(), cells: [...removed], win });
      removed.forEach((i) => (mults[i] = bump(mults[i])));
    }
    grid = collapse(grid, removed, rng);
    steps.push({ type: 'fall', grid: grid.slice(), mults: mults.slice(), win });
    if (win >= MAX_WIN_X) break;
  }
  const horns = grid.filter((s) => s === 'horn').length;
  return { steps, win: Math.min(win, MAX_WIN_X), horns, grid };
}

const tierFor = (horns) => (horns >= 5 ? 2 : horns - 3);

// The golden flock: bumps 4-8 random spots before a free spin.
function flock(mults, rng) {
  const free = [...mults.keys()], cells = [];
  for (let n = 4 + Math.floor(rng() * 5); n > 0; n--) cells.push(free.splice(Math.floor(rng() * free.length), 1)[0]);
  cells.forEach((i) => (mults[i] = bump(mults[i])));
  return { cells, mults: mults.slice() };
}

// A whole paid round: base spin plus free spins if triggered (or bought: buy = tier index).
function playRound(rng = defaultRng, { buy = null } = {}) {
  const base = spin(new Array(CELLS).fill(0), rng, { forceHorns: buy === null ? 0 : TIERS[buy].horns });
  const round = { base, free: [], total: base.win, freeSpins: 0, tier: null };
  if (base.horns < 3) return round;
  round.tier = tierFor(base.horns);
  const tier = TIERS[round.tier];
  round.freeSpins = tier.spins;
  const mults = new Array(CELLS).fill(tier.start); // persists across all free spins
  let left = tier.spins, extra = 0;
  while (left > 0 && round.total < MAX_WIN_X) {
    left--;
    const event = rng() < (left === 0 ? LAST_FLOCK_CHANCE : FLOCK_CHANCE) ? flock(mults, rng) : null;
    const s = spin(mults, rng, { scale: FREE_SCALE });
    s.flock = event;
    s.extra = s.horns >= 2 && extra < MAX_EXTRA ? EXTRA_SPINS : 0;
    extra += s.extra; left += s.extra; s.left = left;
    round.total = Math.min(MAX_WIN_X, round.total + s.win);
    round.free.push(s);
  }
  return round;
}

module.exports = { COLS, ROWS, CELLS, SYMBOLS, MIN_MATCH, MAX_WIN_X, TIERS, PAY_SCALE, spin, playRound, findWins, collapse, tierFor };
