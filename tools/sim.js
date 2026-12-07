const e = require('../com.damian.marshmayhem.sdPlugin/bin/engine.js');
let a = Number(process.argv[3] || 1);
const rng = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const N = Number(process.argv[2] || 200000);
for (const buy of [null, 0, 1, 2]) {
  const n = buy === null ? N : N / 10;
  let sum = 0, base = 0, hit = 0, bonus = 0, max = 0, sq = 0, med = [];
  for (let i = 0; i < n; i++) {
    const r = e.playRound(rng, { buy });
    sum += r.total; base += r.base.win; sq += r.total ** 2; if (r.total > 0) hit++; if (r.freeSpins) { bonus++; if (med.length < 20000) med.push(r.total); } max = Math.max(max, r.total);
  }
  const cost = buy === null ? 1 : e.TIERS[buy].cost, mean = sum / n;
  med.sort((a, b) => a - b);
  console.log(buy === null ? 'SPIN' : e.TIERS[buy].name, 'RTP', (mean / cost * 100).toFixed(1) + '%', '±', (Math.sqrt(sq / n - mean ** 2) / Math.sqrt(n) / cost * 196).toFixed(1), 'base', (base / n / cost * 100).toFixed(1), 'bonus 1 in', (n / bonus).toFixed(0), 'mean', mean.toFixed(1), 'median bonus', med[med.length >> 1]?.toFixed(1), 'max', max.toFixed(0));
}
