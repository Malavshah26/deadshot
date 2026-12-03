'use strict';
// ---------- match rules, projectiles, pickups, camera ----------
const MODES = {
  dm: { name: 'Free-for-all', blurb: 'Everyone for themselves. First to the kill target wins.', time: 300, goal: 15 },
  tdm: { name: 'Team Clash', blurb: 'Blue against Orange. Team kills count.', time: 360, goal: 30, teams: true },
  ctf: { name: 'Capture the Flag', blurb: 'Grab the enemy flag and carry it to your base while your own flag is home. First to 3.', time: 480, goal: 3, teams: true },
  lss: { name: 'Last Standing', blurb: 'Drop in with a pistol, loot, outrun the storm. One life.', time: 0, goal: 0 },
  gun: { name: 'Gun Game', blurb: 'Every kill swaps your gun for the next one. Finish with a knife kill. Get knifed and you drop a level.', time: 420, goal: 15 },
};
const BOT_NAMES = ['Vex', 'Juno', 'Sable', 'Moth', 'Rook', 'Tansy', 'Kestrelle', 'Onyx', 'Brakk', 'Pike', 'Lumen', 'Nyx', 'Cinder', 'Oslo', 'Wren', 'Dax', 'Quill', 'Harrow'];
const ZONE = [{ wait: 22, shrink: 22, r: 1150, dps: 3 }, { wait: 18, shrink: 20, r: 650, dps: 5 }, { wait: 14, shrink: 18, r: 320, dps: 8 }, { wait: 10, shrink: 20, r: 60, dps: 13 }];

class Game {
  constructor(world, o) {
    this.world = world; this.o = o; this.mode = MODES[o.mode]; this.modeId = o.mode; this.attract = !!o.attract; this.role = o.role || 'solo'; this.ids = 1;
    this.time = 0; this.clock = this.mode.time; this.acc = 0; this.scale = 1; this.state = this.attract ? 'play' : 'count'; this.count = 2.6; this.endT = 0;
    this.players = []; this.bullets = []; this.rockets = []; this.swings = []; this.grenades = []; this.ragdolls = []; this.pickups = []; this.barrels = []; this.shocks = []; this.feed = []; this.dirs = [];
    this.teams = !!this.mode.teams; this.score = [0, 0]; this.fx = new FX(this); this.cam = { x: world.W / 2, y: 900, z: 1, kx: 0, ky: 0, rot: 0 }; this.marker = { t: 0, head: false, kill: false }; this.ann = null; this.hurtFx = 0; this.viewH = 760; this.me = null; this.zone = null; this.grace = o.mode === 'lss' ? 18 : 0; this.firstBlood = false; this.near = null;
    const roster = o.roster || makeRoster(o, this.attract ? [] : [{ name: o.name, color: o.color, helm: o.helm, cls: o.cls, primary: o.primary, tiers: o.tiers, me: true }]);
    roster.forEach((r, i) => {
      const p = new Player(this, { name: r.name, color: r.color, team: r.team, helm: r.helm, cls: r.cls, primary: r.primary, tiers: ARS.checkTiers(r.tiers), human: r.type !== 'bot', cid: r.cid, idx: i });
      p.level = 0; if (r.type === 'me') this.me = p;
      else if (this.role === 'client' || r.type === 'remote') p.puppet = true;
      else p.bot = new Bot(p, o.skill);
      this.players.push(p);
    });
    const G = o.mode === 'lss';
    if (G) world.spawns.forEach((s, i) => { if (i % 2) this.pickups.push({ x: s.x + 30, y: s.y, kind: i % 6 === 1 ? 'shield' : 'gun', id: LOOT[i % LOOT.length], on: true, t: 0 }); });
    if (o.mode !== 'gun') world.gunPads.forEach((s, i) => this.pickups.push({ x: s.x, y: s.y, kind: 'gun', id: LOOT[(i * 3 + (Math.random() * 2 | 0)) % LOOT.length], on: true, t: 0, pad: true }));
    world.itemPads.forEach((s, i) => this.pickups.push({ x: s.x, y: s.y, kind: ['med', 'shield', o.mode === 'gun' ? 'med' : 'nade', 'med', 'shield'][i % 5], on: true, t: 0, pad: true }));
    world.barrelSpots.forEach(s => this.barrels.push({ x: s.x, y: s.y - 17, hp: 36, t: 0 }));
    if (G) {
      const s = pick(world.spots.filter(q => q.x > 800 && q.x < world.W - 800)); this.zone = { x: world.W / 2, y: world.H / 2, r: 2300, tx: s.x, ty: s.y - 60, tr: ZONE[0].r, i: 0, t: ZONE[0].wait, shrinking: false, sx: 0, sy: 0, sr: 0 };
    }
    if (o.mode === 'ctf') this.setupFlags();
    if (this.role !== 'client') for (const p of this.players) this.spawnPlayer(p, true);
    const f = this.me || this.players[0]; this.cam.x = f.x; this.cam.y = f.y - 40;
  }

  hostile(a, b) { return a !== b && (!this.teams || a.team !== b.team); }
  inBush(p) { for (const b of this.world.bushes || []) if (Math.abs(p.x - b.x) < b.w / 2 - 6 && p.y > b.y - 30 && p.y < b.y + 10) return b; return null; }
  // q is hidden from viewer p: q sits in a bush, has not fired or been hit lately, and p is not right next to them (or in the same bush)
  hidden(p, q) { return !!(p && q && q.bush && p !== q && this.hostile(p, q) && q.lastFire > 1 && q.lastHit > .8 && p.bush !== q.bush && Math.hypot(p.x - q.x, p.y - q.y) > 190); }
  kit(p) {
    if (this.modeId === 'lss') return ['kestrel'];
    if (this.modeId === 'gun') return [GUN_LADDER[Math.min(p.level || 0, GUN_LADDER.length - 1)]];
    return [p.primary || pick(['warden', 'hornet', 'breaker', 'warden', 'longbow']), 'kestrel'];
  }
  spawnPlayer(p, first) {
    const W = this.world;
    if (first && this.modeId === 'lss') {
      const n = this.players.length, i = this.players.indexOf(p), lane = (W.W - 500) / n; this.dropOrder = this.dropOrder || this.players.map((_, k) => k).sort(() => Math.random() - .5);
      for (let k = 0; k < 60; k++) { const x = 250 + lane * (this.dropOrder[i] + (k < 30 ? rand(.2, .8) : rand(-2, 3))); if (x > 200 && x < W.W - 200 && !W.boxSolid(x - 20, 90, x + 20, 330)) { p.spawn(x, 180, this.kit(p)); p.prot = 3; p.shield = 50; break; } }
      if (!p.alive) { const s = pick(W.spawns); p.spawn(s.x, s.y, this.kit(p)); }
    } else {
      let best = null, bs = -1e9;
      for (const s of W.spawns) {
        let d = 1400, fr = 0; for (const q of this.players) if (q !== p && q.alive) { const k = dist(q, s); if (this.hostile(p, q)) { d = Math.min(d, k); if (k < 800 && W.los(q.sx, q.sy, s.x, s.y - 30)) d -= 500; } else fr = Math.max(fr, 500 - k * .3); }
        let sc = Math.min(d, 1100) + fr + rand(260); if (this.flags) sc -= Math.abs(s.x - this.flags[p.team].hx) * 1.4; if (sc > bs) { bs = sc; best = s; }
      }
      p.spawn(best.x, best.y, this.kit(p));
    }
    if (p.bot) p.bot.reset();
    if (p.cid != null) { p.sv = (p.sv || 0) + 1; p.netAge = 0; Net.to(p.cid, { t: 'spawn', x: Math.round(p.x), y: Math.round(p.y), kit: p.slots.filter(Boolean).map(s => s.w.id), sv: p.sv, sh: p.shield, pr: p.prot }); }
    this.fx.ring(p.x, p.y - 28, 70, p.color, .45, 5); this.fx.light(p.x, p.y - 28, 220, p.color, .4); this.fx.spark(p.x, p.y - 28, 0, Math.PI, 18, p.color, 300, .5, 0);
    if (p === this.me && !first) Sfx.respawn();
  }

  // ---------------- main step ----------------
  update(dt) {
    dt = Math.min(dt, .1);
    this.scale = damp(this.scale, this.endT > 0 ? .25 : 1, 6, dt);
    if (this.stopT > 0) { this.stopT -= dt; dt *= .06; } // hit-stop: a melee hit freezes the action for a moment (solo only)
    for (const p of this.players) { const b = p.alive ? this.inBush(p) : null; if (b && b !== p.bush && Math.abs(p.vx) > 40) { b.rus = .5; Sfx.rustle(p.x, p.y); } if (b && Math.abs(p.vx) > 40) b.rus = Math.max(b.rus, .25); p.bush = b; }
    for (const b of this.world.bushes || []) b.rus = Math.max(0, b.rus - dt);
    for (const pd of this.world.pads || []) pd.t = Math.max(0, pd.t - dt);
    if (this.flags) for (const f of this.flags) { f.wave += dt; if (f.carrier) { f.x = f.carrier.x - f.carrier.face * 10; f.y = f.carrier.y - 20; } }
    // one step per displayed frame (split only when a frame is long) so motion lines up with the screen exactly
    if (this.role === 'client') Net.sample(this, dt);
    let left = dt * this.scale;
    while (left > 1e-5) { const h = Math.min(left, 1 / 90); this.step(h); left -= h; }
    this.camera(dt);
    this.marker.t = Math.max(0, this.marker.t - dt); this.hurtFx = Math.max(0, this.hurtFx - dt * 1.6);
    if (this.ann && (this.ann.t -= dt) <= 0) this.ann = null;
    for (const a of [this.feed, this.dirs]) for (let i = a.length - 1; i >= 0; i--) if ((a[i].t -= dt) <= 0) a.splice(i, 1);
    if (this.endT > 0 && (this.endT -= dt) <= 0 && this.onEnd) this.onEnd();
  }

  step(dt) {
    this.time += dt;
    const play = this.state === 'play';
    if (this.role === 'client') return this.clientStep(dt);
    if (this.state === 'count') { const a = Math.ceil(this.count); this.count -= dt; if (Math.ceil(this.count) !== a && this.count > 0) Sfx.tick(); if (this.count <= 0) { this.state = 'play'; this.say(this.modeId === 'lss' ? 'Loot up' : 'Fight', this.modeId === 'lss' ? 'Weapons are locked for ' + Math.ceil(this.grace) + ' seconds' : this.mode.name, true); Sfx.horn(); } }
    if (play && this.grace > 0) { const a = Math.ceil(this.grace); this.grace -= dt; if (this.grace <= 0) { this.grace = 0; this.say('Weapons free', 'Last one standing wins', true); Sfx.horn(); } else if (a !== Math.ceil(this.grace) && a <= 4) Sfx.tick(); }
    if (play && this.mode.time && !this.attract) { const c = Math.ceil(this.clock); this.clock -= dt; if (this.clock < 6 && Math.ceil(this.clock) !== c && this.clock > 0) Sfx.tick(); if (this.clock <= 0) { this.clock = 0; this.finish(); } }
    for (let i = this.swings.length - 1; i >= 0; i--) { const s = this.swings[i]; if ((s.t -= dt) <= 0) { this.swings.splice(i, 1); this.swing(s.p, s.w); } }
    for (const p of this.players) {
      if (p.alive) {
        if (this.state === 'count' && this.modeId !== 'lss') { const c = p.ctl; c.mx = 0; c.jet = c.fire = c.nade = c.melee = c.down = false; if (p.bot) { c.aimX = p.x + p.face * 100; c.aimY = p.sy; } }
        else if (p.bot) p.bot.update(dt);
        p.update(dt);
        if (p.alive && p.y > this.world.H - 6) this.damage(p, 999, null, { how: 'the fall', ang: 0, x: p.x, y: p.y });
      } else if (!p.out && this.state !== 'end' && (p.respawnT -= dt) <= 0) this.spawnPlayer(p);
    }
    this.separate(dt);
    this.stepBullets(dt); this.stepRockets(dt); this.stepGrenades(dt); this.stepPickups(dt); if (this.zone && play) this.stepZone(dt); if (this.flags && play) this.stepFlags(dt);
    for (let i = this.barrels.length - 1; i >= 0; i--) { const b = this.barrels[i]; if (b.fuse > 0 && (b.fuse -= dt) <= 0) { this.barrels.splice(i, 1); this.explode(b.x, b.y, 165, 92, b.by, 'Barrel'); } }
    for (let i = this.ragdolls.length - 1; i >= 0; i--) { const r = this.ragdolls[i]; r.update(dt, this.world); if (r.t <= 0) this.ragdolls.splice(i, 1); }
    for (let i = this.shocks.length - 1; i >= 0; i--) if ((this.shocks[i].t += dt) > .5) this.shocks.splice(i, 1);
    this.fx.update(dt);
  }
  clientStep(dt) { // a client simulates only its own fighter; the host decides everything else
    const me = this.me;
    for (const p of this.players) if (p.alive) {
      if (p === me && this.state === 'count' && this.modeId !== 'lss') { const c = p.ctl; c.mx = 0; c.jet = c.fire = c.nade = c.melee = c.down = false; }
      p.update(dt);
    }
    if (me && !me.alive && me.respawnT > 0) me.respawnT -= dt;
    for (const r of this.rockets) { r.x += r.vx * dt; r.y += r.vy * dt; }
    for (const n of this.grenades) { n.vy += 1050 * dt; n.x += n.vx * dt; n.y += n.vy * dt; n.t -= dt; n.r += n.vx * dt * .03; if (this.world.solid(n.x, n.y)) { n.x -= n.vx * dt; n.y -= n.vy * dt; n.vx *= .5; n.vy = 0; } }
    this.stepBullets(dt); this.stepRockets(dt); this.stepPickups(dt);
    for (let i = this.ragdolls.length - 1; i >= 0; i--) { const r = this.ragdolls[i]; r.update(dt, this.world); if (r.t <= 0) this.ragdolls.splice(i, 1); }
    for (let i = this.shocks.length - 1; i >= 0; i--) if ((this.shocks[i].t += dt) > .5) this.shocks.splice(i, 1);
    this.fx.update(dt);
  }
  separate(dt) {
    const a = this.players;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j]; if (p.alive && q.alive && Math.abs(p.x - q.x) < 22 && Math.abs(p.y - q.y) < 40) { const s = (p.x < q.x ? -1 : 1) * 500 * dt; p.vx += s; q.vx -= s; } }
  }

  // ---------------- projectiles ----------------
  bodyHit(p, x0, y0, x1, y1) {
    const cr = p.crouchT, hx = p.x + p.face * (2 + cr * 4), hy = p.y - lerp(54, 39, cr), th = segCircle(x0, y0, x1, y1, hx, hy, 13.5);
    const tb = segBox(x0, y0, x1, y1, p.x - 12, p.y - lerp(40, 25, cr), p.x + 12, p.y);
    if (th >= 0 && (tb < 0 || th <= tb + .02)) return { t: th, head: true };
    return tb >= 0 ? { t: tb, head: false } : null;
  }
  trace(owner, x0, y0, x1, y1) { // first thing hit along a segment
    let best = null; const wr = this.world.ray(x0, y0, x1, y1); let lim = wr ? wr.t : 1.0001;
    for (const p of this.players) {
      if (p === owner || !p.alive || !this.hostile(owner, p)) continue;
      const mx = Math.max(x0, x1) + 24, mn = Math.min(x0, x1) - 24; if (p.x > mx || p.x < mn) continue;
      const h = this.bodyHit(p, x0, y0, x1, y1); if (h && h.t < lim) { lim = h.t; best = { p, t: h.t, head: h.head }; }
    }
    for (const b of this.barrels) { const t = segBox(x0, y0, x1, y1, b.x - 12, b.y - 17, b.x + 12, b.y + 17); if (t >= 0 && t < lim) { lim = t; best = { b, t }; } }
    if (best) return best;
    return wr ? { w: wr, t: wr.t } : null;
  }
  // a melee hit, after the weapon's windup. kn: the melee weapon held (null: a rifle butt)
  swing(p, kn) {
    if (!p.alive) return;
    const reach = (kn ? kn.reach || 78 : 62) + (kn && kn.lunge ? 30 + (p.cid != null ? 50 : 0) : 0), arc = kn ? kn.arc || 1.1 : 1.1, hit = new Set();
    for (const q of this.players) if (q !== p && q.alive && this.hostile(p, q) && dist(p, q) < reach && Math.abs(angDiff(p.aim, Math.atan2(q.sy - p.sy, q.sx - p.sx))) < arc) { hit.add(q); this.damage(q, kn ? kn.dmg : 48, p, { ang: p.aim, x: q.x, y: q.sy, how: 'Melee', push: kn ? kn.push || 140 : 260, w: kn || undefined }); }
    if (kn && kn.smash) { // the hammer's shockwave knocks back everyone close to where it lands
      const x = p.x + Math.cos(p.aim) * 44, y = p.y; this.fx.ring(x, y - 6, kn.smash, kn.slash, .4, 6); this.fx.addShake(kn.shake, x, y); this.fx.spark(x, y, -Math.PI / 2, 1.4, 14, '#ffe2a0', 380, .4); Sfx.impact(x, y, true);
      for (const q of this.players) if (!hit.has(q) && q !== p && q.alive && this.hostile(p, q) && Math.hypot(q.x - x, q.y - y) < kn.smash) this.damage(q, kn.smashDmg, p, { ang: Math.atan2(q.sy - y - 40, q.x - x), x: q.x, y: q.sy, how: 'Melee', push: 380, w: kn });
    }
    if (kn && hit.size && kn.shake) this.fx.addShake(kn.shake * .5, p.x, p.y);
    for (const b of this.barrels) if (dist(p, b) < reach - 10) this.hitBarrel(b, kn ? 60 : 30, p);
  }
  parries(q, b) { const w = q.g && q.g.w; return !!(w && w.melee && q.meleeT > 0 && !b.w.flame && Math.abs(angDiff(q.aim, Math.atan2(-b.vy, -b.vx))) < 1.25); }
  // seeker rounds turn towards the closest enemy ahead of them
  steer(b, dt) {
    let best = null, bd = 700; const a = Math.atan2(b.vy, b.vx);
    for (const q of this.players) if (q.alive && q !== b.owner && this.hostile(b.owner, q)) { const d = Math.hypot(q.x - b.x, q.sy - b.y); if (d < bd && Math.abs(angDiff(a, Math.atan2(q.sy - b.y, q.x - b.x))) < 1.1) { bd = d; best = q; } }
    if (!best) return; const t = b.w.home * dt, na = a + clamp(angDiff(a, Math.atan2(best.sy - b.y, best.x - b.x)), -t, t), s = Math.hypot(b.vx, b.vy); b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s;
  }
  stepBullets(dt) {
    let j = 0;
    for (const b of this.bullets) {
      const bw = b.w;
      if (bw.grav) b.vy += bw.grav * dt;
      if (bw.drag) { const k = Math.max(0, 1 - bw.drag * dt); b.vx *= k; b.vy *= k; }
      if (bw.home && b.d > 40) this.steer(b, dt);
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt, h = this.trace(b.owner, b.x, b.y, nx, ny), t = h ? h.t : 1, ex = lerp(b.x, nx, t), ey = lerp(b.y, ny, t);
      if (bw.flame) { if (Math.random() < .6) this.fx.puff({ x: ex, y: ey, vx: b.vx * .2, vy: b.vy * .2 - 20, r: 5 + b.d * .035, grow: 40, life: .3, color: pick(['#ff9a2e', '#ff6a1e', '#ffc04a']), a: .3, add: true, rise: 60 }); if (Math.random() < .06) this.fx.light(ex, ey, 110, '#ff8a3a', .12, .55); }
      else { const lf = bw.big ? .34 : bw.disc || bw.home ? .14 : .075; this.fx.trails.push({ x0: b.x, y0: b.y, x1: ex, y1: ey, t: lf, life: lf, color: bw.tracer, w: bw.big ? 4.5 : bw.disc ? 7 : bw.bolt ? 3.6 : bw.pellets ? 2.2 : 3, a: .95 }); if ((bw.disc || bw.home) && Math.random() < .4) this.fx.light(ex, ey, 70, bw.tracer, .08, .6); }
      const me = this.me; // near-miss crack
      if (me && me.alive && b.owner !== me && !b.near && Math.abs(ex - me.x) < 60 && Math.abs(ey - me.sy) < 60) { b.near = true; this.fx.addShake(.8); }
      if (h) {
        const a = Math.atan2(b.vy, b.vx), d = b.d + Math.hypot(ex - b.x, ey - b.y);
        const real = this.role !== 'client' && !b.ghost, claim = this.role === 'client' && b.owner === this.me;
        if (h.p && this.parries(h.p, b)) {
          const q = h.p, s = Math.hypot(b.vx, b.vy), na = q.aim + rand(-.05, .05);
          b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s; b.owner = q; b.volley = { id: this.ids++ }; b.ghost = !!q.puppet; b.x = ex + Math.cos(na) * 8; b.y = ey + Math.sin(na) * 8; b.d = 0; b.near = true;
          this.fx.spark(ex, ey, na, .8, 12, q.g.w.slash || '#ffffff', 560, .28); this.fx.ring(ex, ey, 26, '#ffffff', .2, 3); this.fx.light(ex, ey, 120, q.g.w.slash || '#ffffff', .12, .9); Sfx.parry(ex, ey);
          if (q === this.me) this.fx.text(q.x, q.y - 78, 'Parry', '#9ff3ff', false);
          this.bullets[j++] = b; continue;
        }
        if (h.p) {
          const f = b.w.fall, m = lerp(1, f[2], clamp((d - f[0]) / (f[1] - f[0]), 0, 1)), dmg = b.w.dmg * m * (h.head ? b.w.head : 1);
          if (real) this.damage(h.p, dmg, b.owner, { ang: a, x: ex, y: ey, head: h.head, w: b.w, volley: b.volley, push: b.w.push * 2.2 }); else this.fx.blood(ex, ey, a, h.p.color, h.head ? 14 : 7);
          if (claim) Net.send({ t: 'h', i: h.p.idx, d: +dmg.toFixed(2), h: h.head ? 1 : 0, a: +a.toFixed(3), x: Math.round(ex), y: Math.round(ey), w: WIDX[b.w.id], v: b.volley.id });
        }
        else if (h.b) { if (real) this.hitBarrel(h.b, b.w.dmg, b.owner); if (claim) Net.send({ t: 'hb', x: h.b.x, y: h.b.y, d: b.w.dmg }); this.fx.spark(ex, ey, a + Math.PI, .9, 7, '#ffd9a0'); Sfx.impact(ex, ey, true); }
        else {
          const n = this.world.normal(ex, ey);
          if (bw.bounce && (b.bn | 0) < bw.bounce) { // ricochet off the wall and keep going
            const dv = b.vx * n[0] + b.vy * n[1]; b.vx -= 2 * dv * n[0]; b.vy -= 2 * dv * n[1]; b.x = ex + n[0] * 3; b.y = ey + n[1] * 3; b.bn = (b.bn | 0) + 1; b.d = d;
            this.fx.spark(ex, ey, Math.atan2(n[1], n[0]), .9, 6, '#e8eef6', 360, .25); Sfx.impact(ex, ey, true); this.bullets[j++] = b; continue;
          }
          if (bw.flame) this.fx.puff({ x: ex, y: ey, vx: n[0] * 40, vy: n[1] * 40 - 30, r: 10, grow: 30, life: .35, color: '#ff8a3a', a: .6, add: true, rise: 50 });
          else this.fx.impact(ex, ey, n[0], n[1], b.w, h.w.m === 2);
        }
        continue;
      }
      b.x = nx; b.y = ny; b.d += Math.hypot(b.vx, b.vy) * dt; if (b.d < (bw.reach || 3800)) this.bullets[j++] = b;
    }
    this.bullets.length = j;
  }
  fire(p, w, ox, oy, angs, rail) {
    const client = this.role === 'client', volley = { id: this.ids++ };
    for (const a of angs) {
      if (rail) this.fireRail(p, w, ox, oy, a);
      else if (w.beam) this.fireBeam(p, w, ox, oy, a, volley);
      else if (w.rocket) { if (!client) this.rockets.push({ x: ox, y: oy, vx: Math.cos(a) * w.speed * (w.lob ? 1 : .55), vy: Math.sin(a) * w.speed * (w.lob ? 1 : .55), a, owner: p, w, t: 3 }); }
      else { const s = w.speed * (w.pellets ? rand(.9, 1.08) : 1); this.bullets.push({ x: ox, y: oy, sx: ox, sy: oy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, w, owner: p, d: 0, volley, near: false, ghost: !!p.puppet }); }
    }
    if (client && p === this.me) Net.send({ t: 'f', w: WIDX[w.id], x: +ox.toFixed(1), y: +oy.toFixed(1), a: angs.map(a => +a.toFixed(4)), u: rail ? 1 : 0 });
    else if (this.role === 'host') Net.event(['f', p.idx, WIDX[w.id], +ox.toFixed(1), +oy.toFixed(1), angs.map(a => +a.toFixed(4)), rail ? 1 : 0]);
  }
  // Deadeye: a rail that goes through walls and every enemy on the line
  fireRail(p, w, x, y, a) {
    const L = 2600, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L, col = '#ffe36a';
    this.fx.beams.push({ x0: x, y0: y, x1: ex, y1: ey, t: .4, life: .4, color: col }); this.fx.beams.push({ x0: x, y0: y, x1: ex, y1: ey, t: .18, life: .18, color: '#ffffff' });
    for (let k = 0; k < 8; k++) this.fx.light(lerp(x, ex, k / 14), lerp(y, ey, k / 14), 150, col, .2, .8);
    const real = this.role !== 'client' && !p.puppet, claim = this.role === 'client' && p === this.me, d0 = railDmg(w);
    for (const q of this.players) if (q.alive && this.hostile(p, q)) {
      const h = this.bodyHit(q, x, y, ex, ey); if (!h) continue; const d = d0 * (h.head ? 1.25 : 1), hx = lerp(x, ex, h.t), hy = lerp(y, ey, h.t);
      this.fx.spark(hx, hy, a, .6, 10, col, 500, .3);
      if (real) this.damage(q, d, p, { ang: a, x: hx, y: hy, head: h.head, w, push: 220 }); else this.fx.blood(hx, hy, a, q.color, 9);
      if (claim) Net.send({ t: 'h', i: q.idx, d: +Math.min(200, d).toFixed(2), h: h.head ? 1 : 0, a: +a.toFixed(3), x: Math.round(hx), y: Math.round(hy), w: WIDX[w.id], v: 0 });
    }
  }
  // ---- ultimates that act on the world ----
  // Blade Storm: chain to up to 4 enemies nearby; the owner's machine moves the fighter and claims the hits
  bladeStorm(p) {
    const pts = [[Math.round(p.x), Math.round(p.sy)]], hit = []; let cx = p.x, cy = p.sy;
    for (let n = 0; n < 4; n++) {
      let best = null, bd = 650;
      for (const q of this.players) if (q.alive && this.hostile(p, q) && !hit.includes(q) && !this.hidden(p, q)) { const d = Math.hypot(q.x - cx, q.sy - cy); if (d < bd && this.world.los(cx, cy, q.sx, q.sy)) { bd = d; best = q; } }
      if (!best) break; hit.push(best); cx = best.x; cy = best.sy; pts.push([Math.round(cx), Math.round(cy)]);
      const a = Math.atan2(best.sy - pts[pts.length - 2][1], best.x - pts[pts.length - 2][0]), kw = WEAPONS.katana;
      if (this.role !== 'client') this.damage(best, 100, p, { ang: a, x: best.x, y: best.sy, how: 'Blade Storm', push: 320, w: kw });
      else Net.send({ t: 'h', i: best.idx, d: 100, h: 0, a: +a.toFixed(3), x: Math.round(best.x), y: Math.round(best.sy), w: WIDX.katana, v: 0 });
    }
    if (hit.length) { const l = hit[hit.length - 1], dir = l.x >= p.x ? 1 : -1; let nx = l.x + dir * 34; if (this.world.boxSolid(nx - BODY_W, l.y - BODY_H, nx + BODY_W, l.y - 1)) nx = l.x; p.x = nx; p.y = l.y; p.vx = dir * 200; p.vy = -260; p.prot = Math.max(p.prot, .5); }
    else { p.vx = p.face * 900; p.vy = -200; p.dashT = .2; }
    this.stormFx(pts); return pts;
  }
  stormFx(pts) {
    if (!Array.isArray(pts) || pts.length > 6) return;
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; this.fx.beams.push({ x0, y0, x1, y1, t: .45, life: .45, color: '#ff4d6d' }); this.fx.spark(x1, y1, Math.atan2(y1 - y0, x1 - x0), 1.2, 16, '#ffd1da', 620, .35); this.fx.ring(x1, y1, 40, '#ff4d6d', .3, 5); Sfx.smack(x1, y1, true); }
    const l = pts[pts.length - 1]; this.fx.light(l[0], l[1], 220, '#ff4d6d', .3, .8);
  }
  // Airstrike: rockets fall on the target one after another (the host spawns them)
  airStrike(p, tx, ty) {
    const a = Math.atan2(ty - p.sy, tx - p.x), d = Math.min(1000, Math.hypot(tx - p.x, ty - p.sy)); tx = clamp(p.x + Math.cos(a) * d, 60, this.world.W - 60); ty = clamp(p.sy + Math.sin(a) * d, 60, this.world.H - 60);
    if (this.role === 'client') return;
    for (let i = 0; i < 7; i++) { const x = tx + (i - 3) * 52 + rand(-18, 18); this.rockets.push({ x, y: ty - 900, vx: rand(-30, 30), vy: 900, a: Math.PI / 2, owner: p, w: STRIKE_W, t: 4, wait: .35 + i * .13, sky: ty - 60 }); }
  }
  ultFx(p, k, x, y, pts) {
    const col = CLASSES[p.cls] ? CLASSES[p.cls].color : '#ffd23e';
    this.fx.ring(p.x, p.y - 28, 80, col, .45, 7); this.fx.light(p.x, p.y - 28, 260, col, .45, .9); this.fx.spark(p.x, p.y - 28, 0, Math.PI, 22, col, 420, .5, 0); Sfx.pad(p.x, p.y);
    if (k === 'strike' && x != null) for (let i = 0; i < 3; i++) this.fx.ring(x, y, 60 + i * 50, '#ff5a3c', .9 + i * .25, 4);
    if (k === 'storm' && pts && p !== this.me && this.role === 'client') this.stormFx(pts);
  }
  // a shot someone else fired: bullets plus the look and sound of it
  remoteFire(p, wi, ox, oy, angs, rail) {
    const w = WEAPONS[WIDS[wi]] && p.wep(WIDS[wi]); if (!w || !Array.isArray(angs) || !angs.length || angs.length > 12) return;
    this.fire(p, w, ox, oy, rail ? angs.slice(0, 1) : angs, !!rail); p.lastFire = 0; p.back = Math.min(9, p.back + 2 + w.kick * .7); p.kickA = Math.min(.5, p.kickA + w.kick * DEG * .8);
    this.fx.muzzle(p, w, ox, oy, angs[0]); Sfx.shot(w, ox, oy, false); this.fx.addShake(w.shake * .25, p.x, p.y);
  }
  throwNade(p, x, y, vx, vy) {
    if (this.role === 'client') { Net.send({ t: 'g', x: +x.toFixed(1), y: +y.toFixed(1), vx: +vx.toFixed(1), vy: +vy.toFixed(1) }); return; }
    this.grenades.push({ x, y, vx, vy, t: 1.9, owner: p, r: 0 });
  }
  fireBeam(p, w, x, y, a) {
    const L = 2400, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L, wr = this.world.ray(x, y, ex, ey), t = wr ? wr.t : 1, tx = lerp(x, ex, t), ty = lerp(y, ey, t);
    this.fx.beams.push({ x0: x, y0: y, x1: tx, y1: ty, t: .3, life: .3, color: w.tracer });
    for (let k = 0; k < 6; k++) this.fx.light(lerp(x, tx, k / 5), lerp(y, ty, k / 5), 170, w.tracer, .2, .8);
    const real = this.role !== 'client' && !p.puppet, claim = this.role === 'client' && p === this.me;
    for (const q of this.players) if (q.alive && this.hostile(p, q)) {
      const h = this.bodyHit(q, x, y, tx, ty); if (!h) continue; const d = w.dmg * (h.head ? w.head : 1), hx = lerp(x, tx, h.t), hy = lerp(y, ty, h.t);
      if (real) this.damage(q, d, p, { ang: a, x: hx, y: hy, head: h.head, w, push: 160 }); else this.fx.blood(hx, hy, a, q.color, 7);
      if (claim) Net.send({ t: 'h', i: q.idx, d: +d.toFixed(2), h: h.head ? 1 : 0, a: +a.toFixed(3), x: Math.round(hx), y: Math.round(hy), w: WIDX[w.id], v: 0 });
    }
    for (const b of this.barrels) if (segBox(x, y, tx, ty, b.x - 12, b.y - 17, b.x + 12, b.y + 17) >= 0) { if (real) this.hitBarrel(b, w.dmg, p); if (claim) Net.send({ t: 'hb', x: b.x, y: b.y, d: w.dmg }); }
    if (wr) { const n = this.world.normal(tx, ty); this.fx.impact(tx, ty, n[0], n[1], w, true); this.fx.spark(tx, ty, Math.atan2(n[1], n[0]), 1, 16, w.tracer, 600, .4); this.world.mark(tx, ty, 18, .7); }
  }
  stepRockets(dt) {
    let j = 0;
    if (this.role === 'client') { for (const r of this.rockets) { if (r.w.lob) { if (Math.random() < .5) this.fx.puff({ x: r.x, y: r.y, vx: 0, vy: 0, r: 4, grow: 14, life: .4, color: '#8d8790', a: .3 }); continue; } if (r.w.orb) { this.orbFx(r); continue; } if (Math.random() < .8) this.fx.puff({ x: r.x, y: r.y, vx: rand(-20, 20), vy: rand(-20, 20), r: 6, grow: 26, life: .75, color: '#8d8790', a: .36, rise: 14 }); this.fx.puff({ x: r.x - Math.cos(r.a) * 12, y: r.y - Math.sin(r.a) * 12, vx: 0, vy: 0, r: 7, grow: 10, life: .1, color: '#ffa04d', a: .9, add: true }); } return; }
    for (const r of this.rockets) {
      if (r.wait > 0) { r.wait -= dt; this.rockets[j++] = r; continue; }
      r.t -= dt;
      if (r.w.lob) { r.vy += r.w.grav * dt; r.a = Math.atan2(r.vy, r.vx); }
      else { const sp = Math.min(r.w.speed, Math.hypot(r.vx, r.vy) + 1500 * dt); r.vx = Math.cos(r.a) * sp; r.vy = Math.sin(r.a) * sp; }
      const nx = r.x + r.vx * dt, ny = r.y + r.vy * dt, h = r.sky && ny < r.sky ? null : this.trace(r.owner, r.x, r.y, nx, ny);
      if (r.w.orb) { this.orbFx(r); if (r.w.zap && (r.zt = (r.zt || 0) - dt) <= 0) { r.zt = .2; this.zap(r); } }
      else { if (Math.random() < .8) this.fx.puff({ x: r.x, y: r.y, vx: rand(-20, 20), vy: rand(-20, 20), r: 6, grow: 26, life: .75, color: '#8d8790', a: .36, rise: 14 });
      this.fx.puff({ x: r.x - Math.cos(r.a) * 12, y: r.y - Math.sin(r.a) * 12, vx: -r.vx * .1, vy: -r.vy * .1, r: 7, grow: 10, life: .1, color: '#ffa04d', a: .9, add: true }); }
      if (h || r.t <= 0) { const t = h ? h.t : 1; this.explode(lerp(r.x, nx, t), lerp(r.y, ny, t), r.w.radius, r.w.dmg, r.owner, r.w.name, h && h.p, r.w); continue; }
      r.x = nx; r.y = ny; this.rockets[j++] = r;
    }
    this.rockets.length = j;
  }
  orbFx(r) { this.fx.puff({ x: r.x + rand(-6, 6), y: r.y + rand(-6, 6), vx: rand(-30, 30), vy: rand(-30, 30), r: 9, grow: 22, life: .35, color: r.w.tracer, a: .55, add: true }); }
  zap(r) { // a plasma orb shocks enemies it passes near
    for (const q of this.players) if (q.alive && this.hostile(r.owner, q) && Math.hypot(q.x - r.x, q.sy - r.y) < r.w.zap && !this.world.ray(r.x, r.y, q.sx, q.sy)) {
      this.damage(q, r.w.zapDps * .2, r.owner, { ang: Math.atan2(q.sy - r.y, q.x - r.x), x: q.x, y: q.sy, how: r.w.name, w: r.w, push: 30 });
      this.fx.beams.push({ x0: r.x, y0: r.y, x1: q.x, y1: q.sy, t: .14, life: .14, color: r.w.tracer });
    }
  }
  stepGrenades(dt) {
    let j = 0; const W = this.world;
    for (const n of this.grenades) {
      n.t -= dt; n.vy += 1050 * dt; n.r += n.vx * dt * .03; const nx = n.x + n.vx * dt, ny = n.y + n.vy * dt;
      let pl = null; if (n.vy > 0) pl = W.platUnder(n.x, n.y + 4, ny + 4, 3);
      if (pl) { n.vy *= -.4; n.vx *= .75; }
      else if (W.solid(nx, ny)) { const q = W.normal(nx, ny), d = n.vx * q[0] + n.vy * q[1]; if (d < 0) { if (d < -120) Sfx.bounce(n.x, n.y); n.vx = (n.vx - 1.48 * d * q[0]) * .82; n.vy = (n.vy - 1.48 * d * q[1]) * .82; } else { n.x += q[0] * 2; n.y += q[1] * 2; } }
      else { n.x = nx; n.y = ny; }
      if (n.t <= 0) { this.explode(n.x, n.y, 160, 104, n.owner, 'Grenade'); continue; }
      this.grenades[j++] = n;
    }
    this.grenades.length = j;
  }
  explode(x, y, R, dmg, owner, how, direct, cw) {
    this.fx.boom(x, y, R); if (this.role === 'host') Net.event(['b', Math.round(x), Math.round(y), R]);
    for (const p of this.players) {
      if (!p.alive) continue; const d = Math.max(0, Math.hypot(p.x - x, p.y - 27 - y) - 14);
      if (d > R) continue; if (p !== direct && !this.world.los(x, y, p.x, p.y - 30) && !this.world.los(x, y, p.x, p.y - 8)) continue;
      const k = 1 - d / R, a = Math.atan2(p.y - 34 - y, p.x - x), pvx = Math.cos(a) * 620 * k, pvy = Math.sin(a) * 560 * k - 120 * k; p.vx += pvx; p.vy += pvy; p.onGround = false;
      if (p.cid != null) Net.to(p.cid, { t: 'push', vx: Math.round(pvx), vy: Math.round(pvy) });
      if (owner && p !== owner && !this.hostile(owner, p)) continue;
      this.damage(p, dmg * Math.pow(k, .7) * (p === owner ? .55 : 1), owner, { ang: a, x: p.x, y: p.y - 27, how, push: 0, blast: true, cw });
    }
    for (const b of this.barrels) if (Math.hypot(b.x - x, b.y - y) < R && !b.fuse) { b.fuse = rand(.06, .18); b.by = owner; }
  }
  hitBarrel(b, d, by) { b.hp -= d; b.t = .12; if (b.hp <= 0 && !b.fuse) { b.fuse = .05; b.by = by; } }

  // ---------------- damage / scoring ----------------
  damage(p, dmg, from, o) {
    if (this.role === 'client') { if (!o.zone) this.fx.blood(o.x, o.y, o.ang, p.color, o.head ? 14 : 7); return; }
    if (!p.alive || this.state === 'end' || (p.prot > 0 && from) || (this.grace > 0 && !o.zone)) return;
    if (from && from !== p) { const cw = o.cw || o.w; if (cw && from.cls && CLASS_OF[cw.id] === from.cls) dmg *= CLASS_BONUS; if (from.bot && p.human && from.bot.s.dmg) dmg *= from.bot.s.dmg; }
    const gw = p.g && p.g.w; if (gw && gw.melee && o.w && !o.w.melee && !o.blast && !o.zone && Math.cos(o.ang) * p.face < -.2) { dmg *= .65; if (Math.random() < .5) this.fx.spark(o.x, o.y, o.ang + Math.PI, .6, 4, gw.slash || '#cfe8ff', 300, .2); } // guard
    let d = dmg; const sh = Math.min(p.shield, d * .7); p.shield -= sh; d -= sh; p.hp -= d; p.hitT = .16; p.lastHit = 0; if (from && from !== p) p.lastFrom = from;
    if (o.push) { p.vx += Math.cos(o.ang) * o.push; p.vy += Math.sin(o.ang) * o.push * .5; }
    if (o.how === 'Melee' && from && from !== p) { // melee: heal the attacker, big hit feedback
      if (from.alive) from.hp = Math.min(100, from.hp + d * .35);
      const heavy = o.w && o.w.heavy; this.fx.ring(o.x, o.y, heavy ? 44 : 32, '#ffffff', .2, heavy ? 6 : 4); this.fx.spark(o.x, o.y, o.ang, .9, heavy ? 18 : 12, (o.w && o.w.slash) || '#ffffff', 620, .3); this.fx.light(o.x, o.y, 160, '#ffffff', .1, .8); Sfx.smack(o.x, o.y, heavy);
      if (from === this.me || p === this.me) { this.fx.addShake(heavy ? 10 : 6); if (!this.role) this.stopT = heavy ? .09 : .06; }
    }
    if (!o.zone) this.fx.blood(o.x, o.y, o.ang, p.color, o.head ? 14 : 7);
    if (from && from !== p) {
      from.dmgDone += dmg; if (from.cid == null && !from.puppet) from.addUlt(dmg * ULT.perDmg);
      const v = o.volley; if (o.w && (!v || !v.hit)) { if (v) v.hit = true; from.hits++; } if (o.head && o.w && !(v && v.hs)) { if (v) v.hs = true; from.heads++; }
      if (from === this.me) {
        this.marker = { t: .22, head: !!o.head, kill: p.hp <= 0 }; Sfx.hit(o.head);
        const k = v && v['t' + p.name]; if (k && k.t > .3) { k.n += dmg; k.str = String(Math.round(k.n)); k.t = .9; } else { const t = { x: o.x, y: o.y - 16, n: dmg, str: String(Math.round(dmg)), color: o.head ? '#ffd23e' : '#ffffff', big: !!o.head, t: .9, vy: -80 }; this.fx.texts.push(t); if (v) v['t' + p.name] = t; }
      }
    }
    if (from && from !== p && from.cid != null) Net.to(from.cid, { t: 'hit', x: Math.round(o.x), y: Math.round(o.y), d: +dmg.toFixed(1), h: o.head ? 1 : 0, k: p.hp <= 0 ? 1 : 0, n: p.name });
    if (p.cid != null) Net.to(p.cid, { t: 'hurt', d: +d.toFixed(1), z: o.zone ? 1 : 0, a: from && from !== p ? +Math.atan2(from.sy - p.sy, from.x - p.x).toFixed(2) : null, px: o.push ? Math.round(Math.cos(o.ang) * o.push) : 0, py: o.push ? Math.round(Math.sin(o.ang) * o.push * .5) : 0 });
    if (p === this.me) { this.hurtFx = Math.min(1, this.hurtFx + .2 + d / 60); if (!o.zone || Math.random() < .02) Sfx.hurt(); this.fx.addShake(o.zone ? 0 : 2 + d * .12); if (from && from !== p) this.dirs.push({ a: Math.atan2(from.sy - p.sy, from.x - p.x), t: 1 }); }
    if (p.hp <= 0) this.kill(p, from, o);
  }
  kill(p, from, o) {
    if (p.flag) this.dropFlag(p);
    if (from && from !== p && from.cid == null && !from.puppet) from.addUlt(ULT.perKill);
    p.alive = false; p.hp = 0; p.deaths++; p.respawnT = 3; p.killer = from && from !== p ? from : null; p.deathT = this.time;
    const s = o.blast ? 520 : 240; this.ragdolls.push(new Ragdoll(p, [Math.cos(o.ang) * s, Math.sin(o.ang) * s])); if (this.ragdolls.length > 10) this.ragdolls.shift();
    this.fx.blood(p.x, p.y - 30, o.ang, p.color, 24); this.fx.ring(p.x, p.y - 28, 55, p.color, .3, 4); this.fx.smoke(p.x, p.y - 20, 5, {});
    if (this.role === 'host') Net.event(['x', p.idx, p.killer ? p.killer.idx : -1, o.w ? WIDX[o.w.id] : -1, o.how || '', o.head ? 1 : 0, +(o.ang || 0).toFixed(2), o.blast ? 1 : 0]);
    if (this.role !== 'client' && this.modeId !== 'gun') for (const g of p.slots) if (g && g.w.id !== 'kestrel' && (g.ammo + g.reserve > 0)) this.pickups.push({ x: p.x + rand(-14, 14), y: p.y - 20, vy: -160, kind: 'gun', id: g.w.id, ammo: g.ammo, reserve: g.reserve, on: true, life: 24, fall: true });
    if (this.modeId === 'lss') { if (p === this.me) this.place = this.players.filter(q => q.alive).length + 1; if (this.role !== 'client') this.pickups.push({ x: p.x, y: p.y - 24, vy: -200, kind: Math.random() < .5 ? 'med' : 'shield', on: true, life: 40, fall: true }); p.out = true; }
    const how = o.w ? o.w.name : o.how || '';
    this.feed.push({ a: from && from !== p ? from : null, b: p, how, w: o.w, head: o.head, t: 6 }); if (this.feed.length > 5) this.feed.shift();
    if (from && from !== p) {
      from.kills++; from.streak++; from.best = Math.max(from.best, from.streak); from.multi++; from.multiT = 4.2;
      if (this.modeId === 'tdm') this.score[from.team]++;
      if (from === this.me) {
        Sfx.kill();
        const m = ['', '', 'Double', 'Triple', 'Quad', 'Wipeout'][Math.min(5, from.multi)], st = { 5: 'On a tear', 8: 'Untouchable', 12: 'Deadshot' }[from.streak];
        this.say(st || m || (o.head ? 'Headshot' : 'Eliminated'), p.name); if (!st && !m) this.ann.small = true;
      }
      if (!this.firstBlood) { this.firstBlood = true; if (from !== this.me && !this.attract) { this.say('First strike', from.name); this.ann.small = true; } }
    } else { if (this.modeId !== 'lss') p.kills = Math.max(0, p.kills - 1); }
    if (p === this.me) { this.say(p.killer ? 'Taken out by ' + p.killer.name : 'You went down', how); this.ann.small = true; this.fx.addShake(12); }
    if (this.modeId === 'gun' && this.role !== 'client') this.gunKill(p, from, o);
    if (this.role !== 'client') this.checkWin();
  }
  // ---- Gun Game ladder ----
  gunKill(p, from, o) {
    const L = GUN_LADDER.length;
    if (from && from !== p) {
      if (o.how === 'Melee' && p.level > 0) { p.level--; if (p === this.me) { this.say('Set back a level', 'Knifed by ' + from.name); this.ann.small = true; } }
      if (this.state === 'end') return;
      from.level++;
      if (from.level >= L) { from.level = L; this.winner = from; this.finish(); return; }
      this.giveLevel(from);
    } else if (p.level > 0) p.level--; // falling or blowing yourself up costs a level
  }
  giveLevel(p) {
    const w = p.wep(GUN_LADDER[p.level]);
    p.slots = [{ w, ammo: w.mag, reserve: w.melee ? 0 : Infinity }, null]; p.cur = 0; p.swapT = .3; p.reloadT = 0; p.charge = 0; p.spin = 0; p.burstLeft = 0; p.bloom = 0;
    if (p.cid != null) { p.iv = (p.iv || 0) + 1; Net.to(p.cid, { t: 'inv', iv: p.iv, s: [[WIDX[w.id], w.mag, w.melee ? 0 : -1], null], c: 0, n: p.nades, hp: Math.ceil(p.hp), sh: Math.ceil(p.shield), kind: 'lvl', id: w.id, lv: p.level, x: Math.round(p.x), y: Math.round(p.y) }); }
    if (p === this.me) { Sfx.swap(); this.fx.text(p.x, p.y - 84, 'Level ' + (p.level + 1) + ' · ' + w.name, '#ffd23e', true); }
    if (p.level === GUN_LADDER.length - 1) this.say(p.name + ' has the knife', 'One knife kill wins', true, true);
  }
  checkWin() {
    if (this.attract || this.state === 'end') return;
    if (this.modeId === 'dm' && this.players.some(p => p.kills >= this.mode.goal)) this.finish();
    if (this.teams && this.score.some(s => s >= this.mode.goal)) this.finish();
    if (this.modeId === 'lss') { const a = this.players.filter(p => p.alive); if (a.length <= 1) { this.winner = a[0]; this.finish(); }  }
  }
  finish() {
    if (this.state === 'end') return; this.state = 'end'; this.endT = 2.6;
    let win; const me = this.me;
    if (this.teams) { win = this.score[0] === this.score[1] ? null : this.score[me.team] > this.score[1 - me.team]; }
    else if (this.modeId === 'lss') { win = this.winner === me; if (win) this.place = 1; }
    else { const r = this.ranked(); win = r[0] === me; this.place = r.indexOf(me) + 1; }
    if (this.role === 'host') setTimeout(() => Net.report(this), 0);
    if (this.role === 'host') Net.event(['end', this.ranked().map(p => p.idx), this.winner ? this.winner.idx : -1, this.score, this.players.map(p => [p.kills, p.deaths, Math.round(p.dmgDone), p.hits, p.heads, p.best, p.shots])]);
    this.won = win; this.say(win ? 'Victory' : win === null ? 'Draw' : this.modeId === 'lss' ? 'Match over' : 'Defeat', this.modeId === 'lss' && this.winner && !win ? this.winner.name + ' survived' : ''); this.ann.t = 4; Sfx.horn();
  }
  ranked() { if (this.rankOrder) return this.rankOrder.map(i => this.players[i]).filter(Boolean); return this.players.slice().sort((a, b) => this.modeId === 'lss' ? (b.alive - a.alive) || ((b.deathT || 0) - (a.deathT || 0)) : this.modeId === 'gun' ? (b.level - a.level) || b.kills - a.kills || a.deaths - b.deaths : b.kills - a.kills || a.deaths - b.deaths); }
  say(t, sub, all, small) { this.ann = { text: t, sub: sub || '', t: 2, small: !!small }; if (all && this.role === 'host') Net.event(['a', t, sub || '', small ? 1 : 0, 1]); }

  // ---------------- pickups ----------------
  stepPickups(dt) {
    this.near = null; let nd = 64;
    if (this.role === 'client') {
      const me = this.me;
      if (me && me.alive) for (const k of this.pickups) if (k.on && k.kind === 'gun' && Math.abs(me.x - k.x) < 40 && Math.abs(me.y - 24 - (k.y - 18)) < 48 && !me.slots.some(s => s && s.w.id === k.id) && !me.slots.includes(null)) { const d = Math.hypot(me.x - k.x, me.y - k.y); if (d < nd) { nd = d; this.near = k; } }
      if (me && me.ctl.use) { me.ctl.use = false; if (this.near) Net.send({ t: 'u' }); }
      return;
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i];
      if (!k.on) { if ((k.t -= dt) <= 0) { k.on = true; if (k.kind === 'gun') k.id = pick(LOOT); this.fx.ring(k.x, k.y - 20, 34, '#ffffff', .3, 3); } continue; }
      if (k.fall) { k.vy += 900 * dt; const ny = k.y + k.vy * dt; if (k.vy > 0 && (this.world.solid(k.x, ny + 2) || this.world.platUnder(k.x, k.y, ny, 4))) { k.fall = false; } else if (this.world.solid(k.x, ny - 8) && k.vy < 0) k.vy = 0; else k.y = ny; }
      if (k.life !== undefined && (k.life -= dt) <= 0) { this.pickups.splice(i, 1); continue; }
      for (const p of this.players) {
        if (!p.alive || Math.abs(p.x - k.x) > 40 || Math.abs(p.y - 24 - (k.y - 18)) > 48) continue;
        if (this.tryTake(p, k)) { this.taken(p, k, i); break; }
        if (p === this.me && k.kind === 'gun') { const d = Math.hypot(p.x - k.x, p.y - k.y); if (d < nd) { nd = d; this.near = k; } }
      }
    }
    const me = this.me;
    if (me && me.ctl.use) { me.ctl.use = false; if (me.alive && this.near) { const k = this.near, i = this.pickups.indexOf(k); this.swapGun(me, k); this.taken(me, k, i); } }
  }
  tryTake(p, k) {
    if (k.kind === 'med') { if (p.hp >= 100) return false; p.hp = Math.min(100, p.hp + 50); return true; }
    if (k.kind === 'shield') { if (p.shield >= 50) return false; p.shield = 50; return true; }
    if (k.kind === 'nade') { if (p.nades >= 4) return false; p.nades = Math.min(4, p.nades + 2); return true; }
    const own = p.slots.find(s => s && s.w.id === k.id), w = p.wep(k.id);
    if (own) { const cap = w.reserve * 1.5; if (own.reserve >= cap) return false; own.reserve = Math.min(cap, own.reserve + (k.ammo !== undefined ? k.ammo + k.reserve : w.mag * 2)); return true; }
    const e = p.slots.indexOf(null); if (e >= 0) { p.slots[e] = { w, ammo: k.ammo !== undefined ? k.ammo : w.mag, reserve: k.reserve !== undefined ? k.reserve : w.reserve }; p.cur = e; p.swapT = .22; p.reloadT = 0; return true; }
    if (p.bot) { const i = p.slots.findIndex(s => WORTH[s.w.id] < WORTH[k.id] || s.ammo + s.reserve <= 0); if (i >= 0) { p.cur = i; this.swapGun(p, k); return true; } }
    return false;
  }
  swapGun(p, k) {
    const old = p.slots[p.cur], w = p.wep(k.id); p.slots[p.cur] = { w, ammo: k.ammo !== undefined ? k.ammo : w.mag, reserve: k.reserve !== undefined ? k.reserve : w.reserve }; p.swapT = .25; p.reloadT = 0; p.charge = 0; p.bloom = 0;
    if (old && old.w.id !== 'kestrel') this.pickups.push({ x: p.x, y: p.y - 22, vy: -120, kind: 'gun', id: old.w.id, ammo: old.ammo, reserve: old.reserve, on: true, life: 20, fall: true });
  }
  // a remote player asked to swap for the weapon at their feet
  useFor(p) {
    let best = null, bd = 64;
    for (const k of this.pickups) if (k.on && k.kind === 'gun' && Math.abs(p.x - k.x) < 40 && Math.abs(p.y - 24 - (k.y - 18)) < 48) { const d = Math.hypot(p.x - k.x, p.y - k.y); if (d < bd) { bd = d; best = k; } }
    if (best && p.alive && !p.slots.some(s => s && s.w.id === best.id)) { this.swapGun(p, best); this.taken(p, best, this.pickups.indexOf(best)); }
  }
  taken(p, k, i) {
    if (p.cid != null) { p.iv = (p.iv || 0) + 1; Net.to(p.cid, { t: 'inv', iv: p.iv, s: p.slots.map(s => s && [WIDX[s.w.id], s.ammo, s.reserve === Infinity ? -1 : s.reserve]), c: p.cur, n: p.nades, hp: Math.ceil(p.hp), sh: Math.ceil(p.shield), kind: k.kind, id: k.kind === 'gun' ? k.id : '', x: Math.round(k.x), y: Math.round(k.y) }); }
    if (this.role === 'host') Net.event(['t', Math.round(k.x), Math.round(k.y), k.kind]);
    const col = { med: '#7dff9a', shield: '#6cc8ff', nade: '#ffb45c', gun: '#ffffff' }[k.kind];
    this.fx.ring(k.x, k.y - 20, 46, col, .35, 4); this.fx.spark(k.x, k.y - 20, -Math.PI / 2, 1.2, 12, col, 240, .5, 100);
    if (p === this.me) { Sfx.pickup(k.kind !== 'gun'); this.fx.text(k.x, k.y - 44, k.kind === 'gun' ? WEAPONS[k.id].name : { med: '+50 health', shield: 'Shield', nade: '+2 grenades' }[k.kind], col, false); }
    if (k.pad && this.modeId !== 'lss') { k.on = false; k.t = k.kind === 'gun' ? 18 : 14; } else this.pickups.splice(this.pickups.indexOf(k), 1);
  }

  // ---------------- capture the flag ----------------
  setupFlags() {
    const W = this.world, open = s => { let k = 0; for (; k < 240; k += 20) if (W.boxSolid(s.x - 20, s.y - 60 - k - 20, s.x + 20, s.y - 60 - k)) break; return k; };
    const left = W.spots.filter(s => s.x < W.W * .2 && s.x > 120).sort((a, b) => a.x - b.x).slice(0, 30);
    const h0 = left.sort((a, b) => open(b) - open(a) + (a.x - b.x) * .2)[0] || W.spots[0];
    const h1 = W.spots.reduce((b, s) => Math.hypot(s.x - (W.W - h0.x), s.y - h0.y) < Math.hypot(b.x - (W.W - h0.x), b.y - h0.y) ? s : b, W.spots[0]);
    this.flags = [h0, h1].map((h, team) => ({ team, hx: h.x, hy: h.y, x: h.x, y: h.y, carrier: null, home: true, t: 0, wave: team }));
  }
  stepFlags(dt) {
    for (const f of this.flags) {
      if (f.carrier) { if (!f.carrier.alive) this.dropFlag(f.carrier); continue; }
      if (!f.home && (f.t -= dt) <= 0) { this.flagHome(f); this.say('Flag returned', (f.team ? 'Orange' : 'Blue') + ' flag is back at base', true, true); continue; }
      for (const p of this.players) {
        if (!p.alive || Math.abs(p.x - f.x) > 30 || p.y < f.y - 40 || p.y > f.y + 60) continue;
        if (p.team !== f.team && !p.flag) { f.carrier = p; p.flag = f; f.home = false; p.shield = Math.max(p.shield, 50); this.say(p.name + ' has the flag', (p.team ? 'Orange' : 'Blue') + ' is carrying it', true, true); this.fx.ring(f.x, f.y - 30, 60, TEAM_COL[f.team], .4, 5); Sfx.pickup(true); break; }
        if (p.team === f.team && !f.home) { this.flagHome(f); this.say('Flag returned', p.name + ' brought it home', true, true); break; }
      }
    }
    for (const p of this.players) {
      const f = p.flag, own = this.flags[p.team]; if (!f || !p.alive || !own.home) continue;
      if (Math.abs(p.x - own.hx) < 44 && Math.abs(p.y - own.hy) < 60) {
        this.score[p.team]++; p.flag = null; this.flagHome(f); p.caps = (p.caps || 0) + 1; p.addUlt(30);
        this.say('Flag captured', p.name + ' scores for ' + (p.team ? 'Orange' : 'Blue'), true); Sfx.horn(); this.fx.ring(own.hx, own.hy - 30, 120, TEAM_COL[p.team], .6, 8); this.fx.spark(own.hx, own.hy - 40, -Math.PI / 2, 1.3, 30, TEAM_COL[p.team], 520, .7, 100);
        this.checkWin();
      }
    }
  }
  dropFlag(p) { const f = p.flag; if (!f) return; p.flag = null; f.carrier = null; f.home = false; f.t = 15; f.x = p.x; f.y = Math.min(this.world.groundBelow(p.x, p.y - 20, 600), this.world.H - 30); if (this.role !== 'client') this.say('Flag dropped', 'It returns in 15 seconds', true, true); }
  flagHome(f) { if (f.carrier) f.carrier.flag = null; f.carrier = null; f.home = true; f.x = f.hx; f.y = f.hy; f.t = 0; }

  // ---------------- storm ----------------
  stepZone(dt) {
    const z = this.zone; z.t -= dt;
    if (z.shrinking) { const k = 1 - clamp(z.t / ZONE[z.i].shrink, 0, 1); z.x = lerp(z.sx, z.tx, k); z.y = lerp(z.sy, z.ty, k); z.r = lerp(z.sr, z.tr, k); }
    if (z.t <= 0) {
      if (!z.shrinking) { z.shrinking = true; z.sx = z.x; z.sy = z.y; z.sr = z.r; z.t = ZONE[z.i].shrink; this.say('Storm closing', 'Move to the white circle', true, true); Sfx.horn(); }
      else if (z.i < ZONE.length - 1) { z.shrinking = false; z.i++; z.t = ZONE[z.i].wait; z.tr = ZONE[z.i].r; const c = this.world.spots.filter(s => Math.hypot(s.x - z.x, s.y - z.y) < Math.max(60, z.r - z.tr * .6)); const s = c.length ? pick(c) : z; z.tx = s.x; z.ty = s.y - 40; }
      else z.t = 999;
    }
    for (const p of this.players) if (p.alive && Math.hypot(p.x - z.x, p.y - 27 - z.y) > z.r) { this.damage(p, ZONE[z.i].dps * dt, null, { zone: true, ang: 0, x: p.x, y: p.y - 27, how: 'the storm' }); if (Math.random() < dt * 14) this.fx.spark(p.x, p.y - 30, -1.5, 2, 2, '#c58bff', 160, .4, 0); }
  }

  // ---------------- camera ----------------
  shock(x, y, r) { this.shocks.push({ x, y, r, t: 0 }); if (this.shocks.length > 4) this.shocks.shift(); }
  camKick(a, s) { this.cam.kx -= Math.cos(a) * s * .8; this.cam.ky -= Math.sin(a) * s * .8; }
  camera(dt) {
    const c = this.cam; let f = this.me;
    if (!f || !f.alive) { // spectate
      if (f && f.killer && f.killer.alive && this.time - f.deathT > .9) f = f.killer;
      else if (!f || (f.out && this.time - f.deathT > 1)) { if (!this.spec || !this.spec.alive || (this.specT = (this.specT || 0) - dt) < 0) { const a = this.players.filter(p => p.alive); this.spec = a.sort((p, q) => p.lastFire - q.lastFire)[0] || f; this.specT = 7; } f = this.spec || f; }
    }
    if (!f) return;
    const ads = f === this.me && f.alive ? f.adsT : 0, w = f.g ? f.g.w : WEAPONS.kestrel;
    const want = this.baseView * lerp(1, w.adsZoom, ads) * (this.attract ? .95 : 1); this.viewH = damp(this.viewH, want, 7, dt);
    let lx = 0, ly = 0;
    if (f === this.me && f.alive) { const k = lerp(.16, .42, ads); lx = (f.ctl.aimX - f.x) * k; ly = (f.ctl.aimY - f.sy) * k; const m = this.viewH * lerp(.3, .55, ads), d = Math.hypot(lx, ly); if (d > m) { lx *= m / d; ly *= m / d; } }
    else { lx = f.vx * .25; ly = f.vy * .08; }
    c.x = damp(c.x, f.x + lx, f === this.me ? 13 : 4, dt); c.y = damp(c.y, f.y - 34 + ly, f === this.me ? 13 : 4, dt);
    c.kx = damp(c.kx, 0, 14, dt); c.ky = damp(c.ky, 0, 14, dt);
    const hw = this.viewH * this.aspect / 2, hh = this.viewH / 2;
    c.x = clamp(c.x, hw, this.world.W - hw); c.y = clamp(c.y, hh - 60, this.world.H - hh);
    if (hw * 2 > this.world.W) c.x = this.world.W / 2;
    Sfx.lx = c.x; Sfx.ly = c.y;
    if (this.me) Sfx.beds(this.me.alive ? this.me.jetLvl : 0, this.me.alive ? this.me.spin || 0 : 0, true);
  }
}
// fighters for a match: the humans given, then bots up to the requested count (max 10)
function makeRoster(o, humans) {
  // online: o.bots is exactly how many bots to add (0-8); solo: o.players is the total and bots fill it
  let n = o.bots != null ? clamp(humans.length + o.bots, Math.max(1, humans.length), 10) : clamp(Math.max(o.players || 2, humans.length), 2, 10); if (o.bots == null && MODES[o.mode] && MODES[o.mode].teams && n % 2) n = n < 10 ? n + 1 : n - 1;
  const names = BOT_NAMES.filter(b => !humans.some(h => h.name === b)).sort(() => Math.random() - .5), used = new Set(humans.map(h => h.color)), cols = COLORS.filter(c => !used.has(c));
  const out = [];
  for (let i = 0; i < n; i++) {
    const h = humans[i], tm = MODES[o.mode] && MODES[o.mode].teams, team = tm ? i % 2 : i, bc = CLASS_IDS[(i * 3 + 1) % CLASS_IDS.length];
    out.push({ name: h ? (h.name || 'Runner').slice(0, 14) : names[i % names.length], cls: h ? (CLASSES[h.cls] ? h.cls : 'assault') : bc, color: tm ? TEAM_COL[team] : h ? h.color || COLORS[i % COLORS.length] : cols[i % cols.length] || COLORS[i % COLORS.length], team, helm: h ? clamp(h.helm | 0, 0, HEROES.length - 1) : (i * 5 + 1) % HEROES.length, primary: h ? h.primary : o.mode === 'lss' || o.mode === 'gun' ? null : BOT_KIT[bc][(Math.random() * BOT_KIT[bc].length) | 0], tiers: h ? ARS.checkTiers(h.tiers) : null, type: h ? (h.me ? 'me' : 'remote') : 'bot', cid: h ? h.cid : undefined });
  }
  return out;
}
const WIDS = Object.keys(WEAPONS), WIDX = Object.fromEntries(WIDS.map((k, i) => [k, i]));
Game.prototype.baseView = 640; Game.prototype.aspect = 16 / 9;
