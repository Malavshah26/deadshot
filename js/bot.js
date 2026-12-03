'use strict';
// ---------- bots: perceive -> choose goal -> follow path -> aim like a person ----------
const SKILL = {
  rookie: { name: 'Rookie', react: .55, err: .15, turn: 5, see: 720, burst: .45, lead: .4, nade: .12, dodge: .25 },
  veteran: { name: 'Veteran', react: .32, err: .085, turn: 8.5, see: 900, burst: .7, lead: .75, nade: .3, dodge: .55 },
  deadeye: { name: 'Deadeye', react: .17, err: .042, turn: 13, see: 1050, burst: .9, lead: 1, nade: .5, dodge: .85 },
};
const RANGE = { saber: 150, cleaver: 70, sledge: 64, quarrel: 640, buzz: 420, swarm: 380, nova: 460, scorcher: 200, kestrel: 330, hornet: 260, warden: 460, breaker: 130, longbow: 720, goliath: 380, comet: 420, arclight: 520, vandal: 520, tempest: 480, ranger: 640, mauler: 440, judge: 380, ripper: 110, viper: 230, blade: 34 };
const WORTH = { saber: 5, cleaver: 4, sledge: 4, quarrel: 5, buzz: 5, swarm: 6, nova: 6, scorcher: 5, kestrel: 1, hornet: 4, breaker: 4, warden: 6, longbow: 5, goliath: 6, comet: 5, arclight: 6, vandal: 6, tempest: 5, ranger: 5, mauler: 6, judge: 3, ripper: 4, viper: 3, blade: 0 };

class Bot {
  constructor(p, skill) { this.p = p; this.s = SKILL[skill]; this.reset(); this.bold = rand(.7, 1.3); }
  reset() { this.target = null; this.seenT = 0; this.mem = null; this.goal = null; this.path = null; this.pi = 0; this.repath = 0; this.think = rand(.2); this.aim = 0; this.errA = 0; this.errT = 0; this.stuck = 0; this.lx = 0; this.ly = 0; this.strafe = pick([-1, 1]); this.strafeT = 0; this.burstT = 0; this.nadeT = rand(3, 8); this.nadeHold = 0; this.jetT = 0; this.goalT = 0; this.vis = false; this.aimInit = false; }

  update(dt) {
    const p = this.p, g = p.game, c = p.ctl, W = g.world, s = this.s;
    c.jet = c.fire = c.down = c.ads = c.use = false; c.mx = 0;
    this.think -= dt; this.repath -= dt; this.nadeT -= dt; this.strafeT -= dt; this.goalT -= dt;
    if (this.think <= 0) { this.think = rand(.12, .22); this.perceive(); this.choose(); }
    const t = this.target && this.target.alive ? this.target : null;
    this.vis = !!t && this.seen;
    if (this.vis) this.seenT += dt; else this.seenT = Math.max(0, this.seenT - dt * 2);
    // ---- movement ----
    if (this.goal && (this.repath <= 0 || !this.path)) { this.repath = rand(.7, 1.2); this.path = W.path(p.x, p.y, this.goal.x, this.goal.y); this.pi = 0; }
    const fight = this.vis && !this.urgent && !g.grace && Math.hypot(t.x - p.x, t.y - p.y) < RANGE[p.g.w.id] * 1.25;
    if (fight) this.fightMove(dt, t); else this.follow(dt);
    // unstick
    this.stuck += dt; if (this.stuck > .9) { if (!fight && Math.hypot(p.x - this.lx, p.y - this.ly) < 14) { this.path = null; this.jetT = .5; this.strafe *= -1; this.goalT = Math.min(this.goalT, .3); } this.stuck = 0; this.lx = p.x; this.ly = p.y; }
    if (this.jetT > 0) { this.jetT -= dt; c.jet = true; c.mx = this.strafe; }
    // ---- aiming ----
    let ax, ay;
    if (t && (this.vis || this.mem)) {
      const tp = this.vis ? { x: t.x, y: t.sy, vx: t.vx, vy: t.vy } : { x: this.mem.x, y: this.mem.y, vx: 0, vy: 0 }, d = Math.hypot(tp.x - p.sx, tp.y - p.sy), v = p.g.w.rocket ? p.g.w.speed * .9 : p.g.w.speed || 1e9, tm = d / v * s.lead;
      ax = tp.x + tp.vx * tm; ay = tp.y + tp.vy * tm + (p.g.w.rocket ? 14 : s.err < .06 ? -5 : 0) - (p.g.w.grav ? .5 * p.g.w.grav * (d / p.g.w.speed) ** 2 * s.lead : 0); // aim high for bolts that drop
    } else { const q = this.path && this.path[Math.min(this.path.length - 1, this.pi + 4)]; ax = q ? q.x : p.x + p.face * 100; ay = q ? q.y - 34 : p.sy; if (Math.abs(ax - p.x) < 24) ax = p.x + p.face * 120; }
    this.errT -= dt; if (this.errT <= 0) { this.errT = rand(.16, .4); const settle = 1 / (1 + this.seenT * 1.1), mv = 1 + (t ? Math.hypot(t.vx, t.vy) / 420 : 0); this.errGoal = rand(-1, 1) * s.err * (.45 + settle) * mv; }
    this.errA = damp(this.errA, this.errGoal || 0, 6, dt);
    const want = Math.atan2(ay - p.sy, ax - p.sx) + this.errA;
    if (!this.aimInit) { this.aim = want; this.aimInit = true; }
    const df = angDiff(this.aim, want), mt = s.turn * dt * (1 + Math.abs(df) * 1.5); this.aim += clamp(df, -mt, mt);
    c.aimX = p.sx + Math.cos(this.aim) * 400; c.aimY = p.sy + Math.sin(this.aim) * 400;
    // ---- shooting ----
    if (this.vis) {
      const d = Math.hypot(t.x - p.x, t.sy - p.sy), tol = Math.max(.05, Math.atan2(26, d)) + (p.g.w.pellets ? .06 : 0), on = Math.abs(angDiff(this.aim, Math.atan2(t.sy - p.sy, t.x - p.sx))) < tol + s.err * .4;
      this.burstT -= dt; if (this.burstT < -rand(.15, .6) * (1.2 - s.burst)) this.burstT = rand(.3, 1.1) * s.burst + .15;
      const far = d > RANGE[p.g.w.id] * 2.4 && p.g.w.pellets, tooClose = p.g.w.rocket && d < (p.g.w.radius || 150) + 10;
      if (!g.grace && this.seenT > s.react && on && this.burstT > 0 && !far && !tooClose && t.prot <= 0) c.fire = p.g.w.auto || p.fireT > 0 || !p.triggerHeld;
      if (!p.g.w.auto && p.triggerHeld) c.fire = false;
      c.ads = d > 420 && p.onGround;
      if (d < 54 || (p.g.w.melee && d < (p.g.w.lunge || p.g.w.reach || 78) * .9)) c.melee = true;
      if (tooClose && p.slots[1 - p.cur]) c.swap = true;
      if (this.nadeT <= 0 && p.nades > 0 && d > 170 && d < 520 && Math.random() < s.nade) { this.nadeT = rand(5, 11); this.nadeHold = .12; } else if (this.nadeT <= 0) this.nadeT = 2;
    } else if (p.g.ammo < p.g.w.mag * .4 && this.seenT <= 0) c.reload = true;
    if (p.g.w.spin && this.seenT > s.react * .4 && this.vis) c.fire = c.fire || p.spin < 1;
    if (this.nadeHold > 0) { this.nadeHold -= dt; c.nade = true; } else c.nade = false;
    // swap off the sidearm whenever something better is loaded
    const o = p.slots[1 - p.cur]; if (o && WORTH[o.w.id] > WORTH[p.g.w.id] && o.ammo + (o.reserve === Infinity ? 99 : o.reserve) > 0 && p.swapT <= 0 && !(o.w.rocket && this.vis && Math.hypot(t.x - p.x, t.y - p.y) < 190)) c.swap = true;
  }

  perceive() {
    const p = this.p, g = p.game; let best = null, bs = 1e9;
    for (const q of g.players) {
      if (!q.alive || !g.hostile(p, q)) continue;
      const d = dist(p, q); if (d > this.s.see * (this.looting ? .45 : g.modeId === 'lss' ? .72 : 1)) continue;
      if (!g.world.los(p.sx, p.sy, q.sx, q.sy - 4)) continue;
      const sc = d + (q === this.target ? -140 : 0) + q.hp * 1.5 + (q === p.lastFrom && p.lastHit < 2 ? -220 : 0); if (sc < bs) { bs = sc; best = q; }
    }
    if (best) { if (best !== this.target) this.seenT = Math.min(this.seenT, .05); this.target = best; this.seen = true; this.mem = { x: best.x, y: best.sy, t: g.time }; }
    else { this.seen = false; if (this.mem && g.time - this.mem.t > 3.5) { this.mem = null; this.target = null; } }
    if (!best && p.lastHit < .3 && p.lastFrom && p.lastFrom.alive) { this.target = p.lastFrom; this.mem = { x: p.lastFrom.x, y: p.lastFrom.sy, t: g.time }; this.goalT = 0; }
  }

  choose() {
    const p = this.p, g = p.game; this.urgent = false;
    const z = g.zone;
    if (z && Math.hypot(p.x - z.x, p.y - z.y) > z.r * .9) {
      this.urgent = true; if (this.goalT <= 0 || !this.zoneGoal) { const s = g.world.spots, inR = []; for (let i = 0; i < 40; i++) { const q = pick(s); if (Math.hypot(q.x - z.tx, q.y - z.ty) < Math.max(80, z.tr * .7)) inR.push(q); } this.goal = inR.length ? inR.sort((a, b) => dist(a, p) - dist(b, p))[0] : { x: z.tx, y: z.ty }; this.goalT = 3; this.zoneGoal = true; this.path = null; } return;
    }
    this.zoneGoal = false;
    const near = (f, max) => { let b = null, bd = max; for (const k of g.pickups) { if (!k.on || !f(k)) continue; if (z && Math.hypot(k.x - z.x, k.y - z.y) > z.r) continue; const d = dist(p, k) * (k === this.goal ? .7 : 1); if (d < bd) { bd = d; b = k; } } return b; };
    if (p.hp < 45) { const k = near(k => k.kind === 'med', 1300); if (k) { this.goal = k; this.urgent = p.hp < 28; return; } }
    const bestW = Math.max(...p.slots.map(s => s && s.ammo + s.reserve > 0 ? WORTH[s.w.id] : 0));
    this.looting = g.modeId === 'lss' && (g.grace > 0 || (bestW < 4 && g.time < 70));
    if (bestW < 4 && !(this.vis && dist(p, this.target) < 300)) { const k = near(k => k.kind === 'gun' && WORTH[k.id] > bestW, this.looting ? 2600 : 1500); if (k) { this.goal = k; return; } }
    if (this.vis && !g.grace) { this.goal = this.target; return; }
    if (g.grace) { const k = near(k => k.kind === 'gun' || (k.kind === 'shield' && p.shield < 50), 3000); if (k) { this.goal = k; return; } }
    if (this.mem && this.target && this.bold > (g.modeId === 'lss' ? 1.15 : .8)) { this.goal = { x: this.mem.x, y: this.mem.y + 36 }; return; }
    const small = near(k => (k.kind === 'shield' && p.shield < 30) || (k.kind === 'nade' && p.nades < 2) || (k.kind === 'gun' && WORTH[k.id] > bestW), 520);
    if (small) { this.goal = small; return; }
    if (this.goalT <= 0 || !this.goal || dist(p, this.goal) < 50 || this.goal.alive === false) {
      this.goalT = rand(4, 8);
      const foes = g.players.filter(q => q.alive && g.hostile(p, q));
      if (foes.length && Math.random() < (g.modeId === 'lss' ? .2 + clamp(1 - g.players.filter(q => q.alive).length / 6, 0, .6) : .72)) { const q = foes.sort((a, b) => dist(a, p) - dist(b, p))[Math.random() < .7 ? 0 : (Math.random() * foes.length) | 0]; this.goal = { x: q.x + rand(-120, 120), y: q.y }; }
      else { let s = pick(g.world.spots); if (z) for (let i = 0; i < 20 && Math.hypot(s.x - z.x, s.y - z.y) > z.r * .8; i++) s = pick(g.world.spots); this.goal = s; }
      this.path = null;
    }
  }

  steer(tx, ty) {
    const p = this.p, c = p.ctl, dx = tx - p.x, up = p.y - ty;
    if (Math.abs(dx) > 7) c.mx = clamp(dx / 26, -1, 1);
    if (up > 10) { if (p.fuel > (this.resting ? 45 : 2)) { c.jet = true; this.resting = false; } else if (p.onGround) this.resting = true; if (p.vy < -330 && up < 60) c.jet = false; }
    else if (!p.onGround && up > -18 && p.vy > 60 && p.fuel > 6) c.jet = true;             // hover over gaps
    else if (!p.onGround && p.vy > 620) c.jet = true;
    if (up < -24 && p.plat) c.down = true;
  }
  follow() {
    const p = this.p, P = this.path;
    if (!P || !P.length) { if (this.goal) this.steer(this.goal.x, p.y); return; }
    // advance to the furthest waypoint we are already close to
    for (let k = Math.min(P.length - 1, this.pi + 5); k > this.pi; k--) if (Math.abs(P[k].x - p.x) < 24 && Math.abs(P[k].y - p.y) < 40) { this.pi = k; break; }
    let w = P[this.pi];
    if (Math.abs(w.x - p.x) < 20 && Math.abs(w.y - p.y) < 34) { if (this.pi < P.length - 1) w = P[++this.pi]; else { this.path = null; if (this.goal) this.steer(this.goal.x, this.goal.y); return; } }
    const a = P[Math.min(P.length - 1, this.pi + 1)];
    this.steer(Math.abs(w.x - p.x) < 14 ? a.x : w.x, Math.min(w.y, Math.max(w.y - 26, a.y)));
  }
  fightMove(dt, t) {
    const p = this.p, c = p.ctl, W = p.game.world, d = Math.hypot(t.x - p.x, t.y - p.y), r = RANGE[p.g.w.id];
    if (this.strafeT <= 0) { this.strafeT = rand(.35, 1.1); this.strafe = Math.random() < .5 ? -1 : 1; if (Math.random() < this.s.dodge && p.fuel > 30) this.hop = rand(.15, .55); }
    const dir = Math.sign(t.x - p.x) || 1;
    c.mx = d > r * 1.05 ? dir : d < r * .5 ? -dir : this.strafe * .8;
    if (this.hop > 0) { this.hop -= dt; c.jet = true; }
    if (t.y < p.y - 130 && p.fuel > 20) c.jet = true;
    if (p.onGround && this.p.reloadT > 0 && Math.random() < this.s.dodge * dt * 4) this.hop = .4;
    // do not walk into walls
    if (c.mx && W.boxSolid(p.x + Math.sign(c.mx) * 18 - 4, p.y - 40, p.x + Math.sign(c.mx) * 18 + 4, p.y - 12)) { if (p.fuel > 30 && d > r) c.jet = true; else { this.strafe *= -1; c.mx *= -1; } }
    if (!p.onGround && p.vy > 520) c.jet = true;
  }
}
