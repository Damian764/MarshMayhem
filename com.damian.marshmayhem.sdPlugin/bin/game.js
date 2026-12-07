'use strict';
// Controller: turns key presses into engine rounds and key images. Knows nothing about WebSockets.
const engine = require('./engine.js');
const art = require('./art.js');

const BETS = [20, 40, 100, 200, 500, 1000, 2000]; // in cents of play money
const START_BALANCE = 100000;
const THEMES = ['#ff9a5c', '#a77bff', '#ffd54a'];
const money = (c) => (c / 100).toFixed(c >= 100000 ? 0 : 2);

class Game {
  constructor({ draw, save, play = () => {}, delay = (ms) => new Promise((r) => setTimeout(r, ms)), rng }) {
    // During the bonus every field key gets the tier's colour.
    this.draw = (c, r, svg) => draw(c, r, this.theme && c < engine.COLS ? art.themed(svg, this.theme) : svg);
    this.save = save; this.player = play; this.delay = delay; this.rng = rng;
    this.state = { balance: START_BALANCE, bet: 2, best: 0, sound: true };
    this.grid = ['gold', 'feather', 'green', 'shell', 'horn', 'brown', 'frog', 'wild', 'boot', 'gold', 'feather', 'tnt',
      'shell', 'brown', 'green', 'frog', 'wild', 'boot', 'horn', 'gold', 'feather', 'green', 'shell', 'brown'];
    this.mults = new Array(engine.CELLS).fill(0);
    this.busy = false; this.fast = false; this.auto = 0; this.win = 0;
    this.freeLeft = null; this.infoPage = 0; this.menu = false; this.theme = null; this.tier = null;
    this.ticks = 0; this.actor = null; this.pulse = false;
  }

  load(saved) {
    if (saved && Number.isFinite(saved.balance)) Object.assign(this.state, saved);
    if (!BETS[this.state.bet]) this.state.bet = 2;
  }

  get bet() { return BETS[this.state.bet]; }

  // Can't cover the current bet (and nothing is playing): offer a refill.
  get short() { return !this.busy && this.state.balance < this.bet; }

  refill() {
    this.state.balance = START_BALANCE; this.auto = 0;
    this.save(this.state);
    this.sfx('click');
    this.paintControls();
  }

  sfx(name) { if (this.state.sound) this.player(name); }

  // Image for any of the 32 keys.
  image(col, row) {
    if (col < engine.COLS) {
      const i = row * engine.COLS + col;
      const svg = art.tile(this.grid[i], this.mults[i]);
      return this.theme ? art.themed(svg, this.theme) : svg;
    }
    return this.control(col - engine.COLS, row);
  }

  control(x, y) {
    const broke = this.short;
    switch (`${x},${y}`) {
      case '0,0': return art.panel('BALANCE', money(this.state.balance), broke ? { color: '#ff6b6b', sub: 'tap: refill' } : { sub: this.state.sound ? 'sound ON' : 'sound OFF' });
      case '1,0': return art.panel(this.tier === null ? 'WIN' : 'BONUS WIN', money(this.win), { color: this.win ? '#7dff8a' : '#fff', sub: 'best ' + money(this.state.best) });
      case '0,1': return art.panel('BET', '−', { sub: money(this.bet) });
      case '1,1': return art.panel('BET', '+', { sub: money(this.bet) });
      case '0,2':
        if (this.tier !== null) return art.panel(engine.TIERS[this.tier].name, 'HUNT', { bg: '#7a3b00', sub: 'bonus' });
        return this.menu ? art.panel('CLOSE', 'X', { bg: '#8a1f4d', sub: 'cancel' }) : art.panel('BUY', 'BONUS', { bg: '#7a3b00', sub: 'choose' });
      case '1,2': return art.panel('AUTO', this.auto ? this.auto : 'OFF', { bg: this.auto ? '#1f5f8a' : '#1c2733', sub: this.auto ? 'tap: stop' : '25 spins' });
      case '0,3': return art.panel('INFO', '?', { sub: 'paytable' });
      default:
        if (this.short) return art.panel('TAP TO', 'REFILL', { bg: '#8a1f4d', sub: money(START_BALANCE) });
        if (this.freeLeft !== null) return art.panel('FREE', this.freeLeft, { bg: '#7a3b00', color: '#ffe45c', sub: 'spins left' });
        return art.panel(this.busy ? 'TAP TO' : 'DUCK!', this.busy ? 'SKIP' : 'SPIN', { bg: this.busy ? '#55606c' : this.pulse ? '#27a34f' : '#1d7a3c', sub: money(this.bet) });
    }
  }

  paintControls() { for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) this.draw(engine.COLS + x, y, this.control(x, y)); }
  paintGrid(fn) { for (let i = 0; i < engine.CELLS; i++) this.draw(i % engine.COLS, Math.floor(i / engine.COLS), fn(i)); }
  paintAll() { for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) this.draw(x, y, this.image(x, y)); }
  idle() { this.paintGrid((i) => art.tile(this.grid[i], this.mults[i])); }
  wait(ms) { return this.delay(this.fast ? Math.min(ms, 60) : ms); }

  drawCell(i, svg) { this.draw(i % engine.COLS, Math.floor(i / engine.COLS), svg); }

  // Runs fn(0..1] over a number of frames. Skipping jumps straight to the last frame.
  // Keeps to about 10 updates a second per key, which is what Elgato recommends.
  async tween(frames, ms, fn) {
    const n = Math.max(2, Math.round((frames * ms) / 100));
    for (let f = 1; f <= n; f++) {
      if (this.fast && f < n) continue;
      fn(f / n);
      await this.wait((frames * ms) / n);
    }
  }

  // Idle life, called about 8 times a second: one random symbol moves at a time, SPIN breathes.
  tick() {
    if (this.busy || this.infoPage || this.menu) { this.actor = null; return; }
    this.ticks++;
    if (this.ticks % 7 === 0) { this.pulse = !this.pulse; this.draw(engine.COLS + 1, 3, this.control(1, 3)); }
    if (!this.actor && this.ticks % 5 === 0) this.actor = { i: Math.floor(Math.random() * engine.CELLS), f: 0 };
    if (!this.actor) return;
    const { i } = this.actor, f = ++this.actor.f, done = f >= 12;
    this.drawCell(i, art.tile(this.grid[i], this.mults[i], done ? {} : { phase: f / 12 }));
    if (done) this.actor = null;
  }

  async press(col, row) {
    if (col < engine.COLS) { // tapping the field spins, closes the paytable or picks a bonus
      if (this.menu && !this.busy) return this.pickBonus(row);
      if (this.infoPage) { this.infoPage = 0; this.idle(); return; }
      if (this.short) return this.refill();
      return this.busy ? void (this.fast = true) : this.play();
    }
    const key = `${col - engine.COLS},${row}`;
    if (this.busy) {
      if (key === '1,3') this.fast = true;
      if (key === '1,2') { this.auto = 0; this.paintControls(); }
      return;
    }
    this.sfx('click');
    if (key !== '0,2' && this.menu) { this.menu = false; this.idle(); }
    if (key !== '0,3' && this.infoPage) { this.infoPage = 0; this.idle(); }
    switch (key) {
      case '0,0': // refill when short, otherwise mute / unmute
        if (this.short) return this.refill();
        else { this.state.sound = !this.state.sound; this.sfx('click'); }
        this.save(this.state);
        break;
      case '0,1': this.state.bet = Math.max(0, this.state.bet - 1); this.save(this.state); break;
      case '1,1': this.state.bet = Math.min(BETS.length - 1, this.state.bet + 1); this.save(this.state); break;
      case '0,2':
        this.menu = !this.menu;
        if (this.menu) this.showMenu(); else this.idle();
        break;
      case '1,2': this.auto = 25; return this.play();
      case '0,3': this.showInfo(); break;
      case '1,3': return this.short ? this.refill() : this.play();
    }
    this.paintControls();
  }

  // Bonus buy menu: one tier per row, bottom row cancels.
  showMenu() {
    const cards = engine.TIERS.flatMap((t) => {
      const price = this.bet * t.cost, ok = this.state.balance >= price;
      return [art.tile('horn'), art.panel(t.name, 'HUNT', { bg: '#7a3b00' }), art.panel('SPINS', t.spins), art.panel('START', 'x' + t.start),
        art.panel('PRICE', money(price), { color: ok ? '#fff' : '#ff6b6b' }), art.panel('TAP', ok ? 'BUY' : '---', { bg: ok ? '#1d7a3c' : '#55606c' })];
    });
    this.paintGrid((i) => cards[i] || art.panel('', 'X', { bg: '#8a1f4d', sub: 'cancel' }));
  }

  async pickBonus(row) {
    const tier = engine.TIERS[row];
    if (tier && this.state.balance < this.bet * tier.cost) return;
    this.menu = false;
    this.sfx('click');
    if (!tier) { this.idle(); this.paintControls(); return; }
    return this.play({ buy: row });
  }

  // Pages 1-2: paytable, one symbol per row. Page 3: rules. Page 0: back to the game.
  showInfo() {
    this.infoPage = (this.infoPage + 1) % 4;
    if (!this.infoPage) return this.idle();
    const f = (v) => +(v * engine.PAY_SCALE).toFixed(2) + 'x';
    let cards;
    if (this.infoPage < 3) {
      const rows = Object.entries(engine.SYMBOLS).reverse().slice((this.infoPage - 1) * 4, this.infoPage * 4);
      cards = rows.flatMap(([sym, d]) => [art.tile(sym), art.panel('8-9', f(d[1])), art.panel('10-11', f(d[2])), art.panel('12+', f(d[3])), art.empty(), art.empty()]);
    } else {
      cards = [art.panel('WIN', '8+', { sub: 'anywhere' }), art.panel('SHOT', 'FALL', { sub: 'new drop' }), art.panel('REPEAT', 'x2', { sub: 'same spot' }),
        art.panel('SPOTS', 'ADD', { sub: 'up to x128' }), art.panel('MAX WIN', engine.MAX_WIN_X + 'x'), art.empty(),
        art.tile('wild'), art.panel('WILD', 'ANY', { sub: 'symbol' }), art.empty(), art.tile('tnt'), art.panel('TNT', '3x3', { sub: 'if no win' }), art.empty(),
        art.tile('horn'), art.panel('3/4/5+', '8/10/12', { sub: 'spins' }), art.panel('START', 'x1/2/4', { sub: 'by tier' }), art.panel('2 HORNS', '+3', { sub: 'in bonus' }),
        art.panel('FLOCK', 'x2', { sub: 'surprise' })];
    }
    this.paintGrid((i) => cards[i] || art.empty());
  }

  async play({ buy = null } = {}) {
    if (this.busy) return;
    const bet = this.bet;
    const cost = buy === null ? bet : bet * engine.TIERS[buy].cost;
    if (this.state.balance < cost) { this.auto = 0; this.paintControls(); return; }
    this.busy = true; this.fast = false; this.win = 0; this.infoPage = 0; this.menu = false;
    if (this.auto) this.auto--;
    // The round is decided and paid up front, so unplugging mid-animation loses nothing.
    const round = engine.playRound(this.rng, { buy });
    const payout = Math.round(round.total * bet);
    this.state.balance += payout - cost;
    this.state.best = Math.max(this.state.best, payout);
    this.save(this.state);
    const shownBalance = this.state.balance - payout;
    const real = this.state.balance;
    this.state.balance = shownBalance;
    try {
      this.paintControls();
      await this.animate(round.base, 0, bet, { suspense: true });
      if (round.freeSpins) await this.bonus(round, bet);
      this.win = payout;
      if (!round.freeSpins && round.total >= 20) {
        this.fast = false;
        await this.banner(round.total >= 200 ? 'HUGE!!' : 'BIG!!!');
        this.idle();
      }
    } finally {
      this.state.balance = real;
      this.freeLeft = null; this.tier = null; this.theme = null; this.busy = false;
      this.paintControls();
    }
    if (this.auto > 0) { await this.delay(350); if (this.auto > 0 && !this.busy) await this.play(); }
  }

  async bonus(round, bet) {
    const tier = engine.TIERS[round.tier];
    this.fast = false;
    // 1. the horns that triggered it blare
    const horns = [...this.grid.keys()].filter((i) => this.grid[i] === 'horn');
    this.sfx('bonus');
    await this.tween(18, 80, (k) => { for (const i of horns) this.drawCell(i, art.tile('horn', this.mults[i], { phase: (k * 3) % 1, glow: true })); });
    // 2. title card
    this.tier = round.tier; this.theme = THEMES[round.tier]; this.freeLeft = round.freeSpins;
    this.paintControls();
    this.paintGrid((i) => art.coins(0, i));
    await this.banner(tier.name + '!!', { row: 1, sound: 'flock' });
    await this.banner(`${tier.spins}${tier.spins < 10 ? ' ' : ''}FREE`, { row: 2, sound: 'retrigger', fly: false });
    this.mults = new Array(engine.CELLS).fill(tier.start);
    this.idle();
    await this.wait(500);
    // 3. free spins
    let sofar = round.base.win;
    this.win = Math.round(sofar * bet);
    for (const s of round.free) {
      this.fast = false;
      const last = s === round.free[round.free.length - 1] && s.extra === 0;
      if (last) await this.banner('LAST!!', { row: 1, sound: 'heart', fly: false });
      this.freeLeft = s.left - s.extra;
      this.draw(engine.COLS + 1, 3, this.control(1, 3));
      if (s.flock) await this.flock(s.flock);
      await this.animate(s, sofar, bet);
      sofar = Math.min(engine.MAX_WIN_X, sofar + s.win);
      if (s.extra) {
        this.freeLeft = s.left;
        this.draw(engine.COLS + 1, 3, this.control(1, 3));
        await this.banner(`+${s.extra}MORE`, { row: 1, sound: 'retrigger', fly: false });
        this.idle();
      }
    }
    await this.finale(round.total, bet);
  }

  // A golden flock sweeps the field and doubles the spots it hits.
  async flock({ cells, mults }) {
    this.sfx('flock');
    await this.tween(16, 75, (k) => {
      for (let c = 0; c < engine.COLS; c++)
        for (let r = 0; r < engine.ROWS; r++) {
          const x = (k * 9 - c - (r % 2) * 1.2 - 0.5) * 144;
          const i = r * engine.COLS + c;
          this.draw(c, r, Math.abs(x) < 150 ? art.flyer(Math.round(x), (k * 5) % 1) : art.tile(this.grid[i], this.mults[i]));
        }
    });
    this.mults = mults;
    this.idle();
    await this.tween(9, 80, (k) => { for (const i of cells) this.drawCell(i, art.tile(this.grid[i], mults[i], { glow: true, pop: 0.6 * Math.abs(Math.sin(k * Math.PI * 3)) })); });
    await this.wait(300);
  }

  // Full-screen total: rating on top, amount counting up underneath, coins raining.
  async finale(total, bet) {
    this.fast = false;
    const word = total >= 500 ? 'EPIC!!' : total >= 150 ? 'HUGE!!' : total >= 50 ? 'BIG!!!' : total >= 20 ? 'NICE!!' : 'TOTAL:';
    const payout = Math.round(total * bet);
    const frames = total >= 150 ? 45 : total >= 20 ? 32 : 20;
    this.theme = null;
    this.sfx(total >= 20 ? 'bigwin' : 'retrigger');
    await this.tween(frames, 100, (k) => {
      const amount = money(Math.round(payout * Math.min(1, k * 1.35))).slice(0, 6);
      const shown = amount.padStart(Math.ceil((6 + amount.length) / 2), ' ').padEnd(6, ' ');
      for (let c = 0; c < engine.COLS; c++) {
        this.draw(c, 0, art.coins(k * 3, c));
        this.draw(c, 1, art.party(word[c] || ' ', (k * 4 + c / 6) % 1));
        this.draw(c, 2, shown[c] === ' ' ? art.coins(k * 3, c + 11) : art.letter(shown[c], '#0d2417', '#8dff9a'));
        this.draw(c, 3, art.coins(k * 3, c + 5));
      }
      this.win = Math.round(payout * Math.min(1, k * 1.35));
      this.draw(engine.COLS + 1, 0, this.control(1, 0));
    });
    await this.wait(2200);
    this.idle();
  }

  async banner(word, { row = 1, sound, fly = true } = {}) {
    const letters = word.slice(0, engine.COLS).split('');
    this.sfx(sound || 'bigwin');
    // a duck flies across the row, leaving the letters behind it
    for (let c = 0; c < engine.COLS; c++) {
      if (fly) await this.tween(3, 45, (k) => this.draw(c, row, art.flyer(-110 + 220 * k, k)));
      this.draw(c, row, art.party(letters[c] || ' ', 0));
    }
    await this.tween(10, 90, (k) => letters.forEach((ch, c) => this.draw(c, row, art.party(ch, (k * 2 + c / 6) % 1))));
    await this.wait(250);
  }

  // Counts the WIN key up to its new value.
  async countUp(to) {
    const from = this.win;
    await this.tween(6, 55, (k) => { this.win = Math.round(from + (to - from) * k); this.draw(engine.COLS + 1, 0, this.control(1, 0)); });
  }

  // Symbols that moved or are new slide down into place, then squash on landing.
  async fall(grid, mults, removed) {
    const moves = []; // [cell, rows travelled]
    for (let c = 0; c < engine.COLS; c++) {
      let gap = 0;
      const total = [...removed].filter((i) => i % engine.COLS === c).length;
      const dist = new Array(engine.ROWS).fill(total);
      let target = engine.ROWS - 1;
      for (let r = engine.ROWS - 1; r >= 0; r--) {
        if (removed.has(r * engine.COLS + c)) gap++;
        else dist[target--] = gap;
      }
      dist.forEach((d, r) => d && moves.push([r * engine.COLS + c, d]));
    }
    // clear leftover effects on cells that stayed put
    const moving = new Set(moves.map(([i]) => i));
    this.paintGrid((i) => (moving.has(i) ? art.empty(mults[i]) : art.tile(grid[i], mults[i])));
    await this.tween(5, 55, (k) => {
      for (const [i, d] of moves) this.drawCell(i, art.tile(grid[i], mults[i], { offset: Math.round(-144 * Math.min(d, 2) * (1 - k * k)) }));
    });
    await this.tween(3, 50, (k) => {
      for (const [i] of moves) this.drawCell(i, art.tile(grid[i], mults[i], { squash: k < 1 ? 0.18 * (1 - k) : 0, pop: k < 1 ? 0.5 * (1 - k) : 0 }));
    });
  }

  // Columns fall one after another. With two horns showing, the rest arrive one at a time.
  async drop(grid, mults, suspense) {
    const FALL = 275, start = [];
    let horns = 0, slowFrom = engine.COLS;
    for (let c = 0; c < engine.COLS; c++) {
      if (suspense && horns >= 2 && slowFrom === engine.COLS) slowFrom = c;
      start[c] = c === 0 ? 0 : start[c - 1] + (c >= slowFrom ? 650 : 55);
      for (let r = 0; r < engine.ROWS; r++) if (grid[r * engine.COLS + c] === 'horn') horns++;
    }
    const total = start[engine.COLS - 1] + FALL;
    this.sfx(slowFrom < engine.COLS ? 'heart' : 'drop');
    this.paintGrid((i) => art.empty(mults[i]));
    await this.tween(Math.ceil(total / 55), total / Math.ceil(total / 55), (k) => {
      for (let i = 0; i < engine.CELLS; i++) {
        const c = i % engine.COLS, t = Math.min(1, Math.max(0, (k * total - start[c]) / FALL));
        let svg;
        if (t > 0) svg = art.tile(grid[i], mults[i], { offset: Math.round(-150 * (1 - t * t)), glow: t === 1 && c >= slowFrom - 1 && grid[i] === 'horn' });
        else svg = c >= slowFrom && k * total > start[c] - 650 ? art.waiting(k * total / 1000) : art.empty(mults[i]);
        this.drawCell(i, svg);
      }
    });
  }

  async animate(result, sofar, bet, { suspense = false } = {}) {
    let removed = new Set();
    for (const step of result.steps) {
      this.grid = step.grid; this.mults = step.mults;
      if (step.type === 'drop') {
        await this.drop(step.grid, step.mults, suspense);
        await this.wait(160);
      } else if (step.type === 'shoot') {
        removed = new Set(step.cells);
        this.paintGrid((i) => art.tile(step.grid[i], step.mults[i], removed.has(i) ? {} : { dim: true }));
        // crosshairs zoom in while the targets wriggle
        this.sfx('aim');
        await this.tween(6, 70, (k) => { for (const i of removed) this.drawCell(i, art.tile(step.grid[i], step.mults[i], { hit: true, aim: 2.4 - 1.4 * k, phase: k })); });
        await this.countUp(Math.round((sofar + step.win) * bet));
        await this.wait(180);
        this.sfx('shot');
        await this.tween(7, 60, (k) => { for (const i of removed) this.drawCell(i, art.puff(step.mults[i], k)); });
      } else if (step.type === 'boom') {
        removed = new Set(step.cells);
        const bombs = step.cells.filter((i) => step.grid[i] === 'tnt');
        this.sfx('fuse');
        await this.tween(8, 70, (k) => { for (const i of bombs) this.drawCell(i, art.tile('tnt', step.mults[i], { phase: k })); });
        this.sfx('boom');
        await this.tween(8, 60, (k) => { for (const i of removed) this.drawCell(i, art.blast(step.mults[i], k)); });
      } else {
        this.sfx('fall');
        await this.fall(step.grid, step.mults, removed);
        await this.wait(120);
      }
    }
    this.grid = result.grid;
    this.mults = result.steps[result.steps.length - 1].mults;
    await this.wait(250);
  }
}

module.exports = { Game, BETS, START_BALANCE };
