'use strict';
// ---------- weapon rarities: draws, fusing, and what each tier changes ----------
// Only rules and numbers here, no page code: server.mjs loads this same file, so the game server and the
// game always agree. Tune the economy below.
var ARS = {
  TIERS: [
    { id: 'common', name: 'Common', color: '#b9c0cc' },
    { id: 'uncommon', name: 'Uncommon', color: '#5ad16a' },
    { id: 'rare', name: 'Rare', color: '#3f9dff' },
    { id: 'epic', name: 'Epic', color: '#b468ff' },
    { id: 'legendary', name: 'Legendary', color: '#ffb52e' },
  ],
  // the weapons you can upgrade (the loadout primaries)
  GUNS: ['warden', 'vandal', 'tempest', 'mauler', 'hornet', 'viper', 'breaker', 'ripper', 'ranger', 'longbow', 'quarrel', 'buzz', 'swarm', 'scorcher', 'saber', 'cleaver', 'sledge', 'katana', 'scythe', 'thunder', 'striker', 'thumper', 'hailstorm'],
  // relative chance of each tier on one draw: 10000 : 1000 : 100 : 10 : 1 (about 90% / 9% / 0.9% / 0.09% / 0.009%)
  ODDS: [10000, 1000, 100, 10, 1],
  // copies of one tier that fuse into one of the next: 10000 Common = 1000 Uncommon = 100 Rare = 10 Epic = 1 Legendary
  FUSE: 10,
  COST: 1, // tokens per draw
  START: 300, // tokens a new arsenal starts with
  MAX_DRAW: 100, // most draws at once
  // what a tier does to the gun. Common is the plain gun. reload is a time multiplier (lower = faster)
  BOOST: [
    { dmg: 1, mag: 1, reload: 1, spread: 1 },
    { dmg: 1.04, mag: 1, reload: .95, spread: 1 },
    { dmg: 1.08, mag: 1.1, reload: .9, spread: .95 },
    { dmg: 1.12, mag: 1.2, reload: .85, spread: .9 },
    { dmg: 1.16, mag: 1.3, reload: .8, spread: .8 },
  ],
  // tokens for a finished match
  earn(kills, won, online) { return Math.min(300, Math.round((25 + 5 * Math.max(0, kills | 0) + (won ? 40 : 0)) * (online ? 1.5 : 1))); },

  fresh() { return { tickets: this.START, guns: {}, draws: 0 }; },
  clean(a) {
    const o = { tickets: Math.max(0, Math.floor(+(a && a.tickets) || 0)), guns: {}, draws: Math.max(0, Math.floor(+(a && a.draws) || 0)) };
    for (const g of this.GUNS) { const c = a && a.guns && a.guns[g]; if (Array.isArray(c)) o.guns[g] = this.TIERS.map((_, i) => Math.max(0, Math.floor(+c[i] || 0))); }
    return o;
  },
  counts(a, g) { return a.guns[g] || this.TIERS.map(() => 0); },
  // the tier a gun is used at: the best one owned (Common if none)
  tier(a, g) { const c = a.guns[g]; if (c) for (let t = this.TIERS.length - 1; t > 0; t--) if (c[t] > 0) return t; return 0; },
  tiers(a) { const o = {}; for (const g of this.GUNS) { const t = this.tier(a, g); if (t) o[g] = t; } return o; },
  roll(r) { let x = r * this.ODDS.reduce((s, v) => s + v, 0); for (let t = 0; t < this.ODDS.length; t++) { x -= this.ODDS[t]; if (x < 0) return t; } return 0; },
  // n draws for one weapon; rand() gives numbers in [0, 1). Returns the new arsenal and how many of each tier came out
  draw(a, g, n, rand) {
    n = Math.floor(+n);
    if (!this.GUNS.includes(g)) throw new Error('That weapon has no rarities');
    if (!(n >= 1 && n <= this.MAX_DRAW)) throw new Error('Draw 1 to ' + this.MAX_DRAW + ' at a time');
    if (a.tickets < n * this.COST) throw new Error('Not enough tokens');
    const b = this.clean(a), c = b.guns[g] || (b.guns[g] = this.TIERS.map(() => 0)), got = this.TIERS.map(() => 0);
    for (let i = 0; i < n; i++) { const t = this.roll(rand()); c[t]++; got[t]++; }
    b.tickets -= n * this.COST; b.draws += n;
    return { a: b, got };
  },
  // FUSE copies of tier t become one of tier t + 1. all: fuse every tier as far as the copies go, bottom up
  fuse(a, g, t, all) {
    if (!this.GUNS.includes(g)) throw new Error('That weapon has no rarities');
    const b = this.clean(a), c = b.guns[g], top = this.TIERS.length - 1, made = this.TIERS.map(() => 0);
    if (!c) throw new Error('Nothing to fuse yet');
    if (all) { for (let k = 0; k < top; k++) while (c[k] >= this.FUSE) { c[k] -= this.FUSE; c[k + 1]++; made[k + 1]++; } }
    else {
      t = Math.floor(+t); if (!(t >= 0 && t < top)) throw new Error('Legendary is the top tier');
      if (c[t] < this.FUSE) throw new Error('Fusing needs ' + this.FUSE + ' ' + this.TIERS[t].name + ' copies');
      c[t] -= this.FUSE; c[t + 1]++; made[t + 1]++;
    }
    if (!made.some(Boolean)) throw new Error('Nothing to fuse yet');
    return { a: b, made };
  },
  // tiers sent by another player: keep only real weapons and tiers
  checkTiers(o) { const r = {}; if (o && typeof o === 'object') for (const g of this.GUNS) { const t = o[g] | 0; if (t > 0 && t < this.TIERS.length) r[g] = t; } return r; },
};
