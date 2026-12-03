'use strict';
// ---------- fighters: movement, weapons, drawing ----------
const GRAV = 1350, RUN = 300, JET = 2500, MAX_UP = -400;
const COLORS = ['#ffb238', '#4fd6c4', '#ff5a4d', '#8f7bff', '#9be04f', '#ff8ad0', '#5cb8ff', '#f2e6c9'];
const TEAM_COL = ['#4fb6ff', '#ff6a45'];

class Player {
  constructor(game, o) {
    Object.assign(this, { game, name: 'Runner', color: COLORS[0], team: 0, bot: null, helm: 0 }, o);
    this.ctl = { mx: 0, jet: false, down: false, aimX: 0, aimY: 0, fire: false, reload: false, swap: false, nade: false, melee: false, use: false, ads: false };
    this.kills = 0; this.deaths = 0; this.shots = 0; this.hits = 0; this.heads = 0; this.best = 0; this.dmgDone = 0;
    this.scarf = []; for (let i = 0; i < 7; i++) this.scarf.push({ x: 0, y: 0, px: 0, py: 0 });
    this.alive = false; this.respawnT = 0; this.out = false; this.x = 0; this.y = 0; this.vx = this.vy = 0; this.aim = 0; this.face = 1; this.slots = [null, null]; this.cur = 0;
  }
  spawn(x, y, kit) {
    Object.assign(this, { x, y: y - 1, vx: 0, vy: 0, hp: 100, shield: 0, fuel: 100, fuelLock: false, alive: true, onGround: false, plat: null, dropT: 0, crouch: false, crouchT: 0, fireT: .3, burstLeft: 0, reloadT: 0, bloom: 0, kickA: 0, back: 0, charge: 0, spin: 0, swapT: 0, nades: 2, nadeHold: 0, nadeCd: 0, meleeT: 0, meleeCd: 0, hitT: 0, lastHit: 9, lastFrom: null, prot: 1.6, streak: 0, multi: 0, multiT: 0, phase: 0, jetOn: false, jetLvl: 0, landT: 0, adsT: 0, lastFire: 9, lastFireWas: 9, face: x < this.game.world.W / 2 ? 1 : -1, stepI: 0, triggerHeld: false });
    this.aim = this.face > 0 ? 0 : Math.PI;
    this.ctl.aimX = x + this.face * 100; this.ctl.aimY = y - 36;
    this.slots = kit.map(id => this.gun(id)); while (this.slots.length < 2) this.slots.push(null);
    if (this.game.modeId === 'gun') { this.nades = 0; for (const s of this.slots) if (s) s.reserve = s.w.melee ? 0 : Infinity; }
    this.cur = 0;
    for (const s of this.scarf) { s.x = s.px = x; s.y = s.py = y - 40; }
  }
  gun(id) { const w = this.wep(id); return { w, ammo: w.mag, reserve: w.reserve }; }
  wep(id) { return tierGun(id, this.tiers ? this.tiers[id] : 0); } // this fighter's copy of a gun, at their rarity
  get g() { return this.slots[this.cur] || this.slots[1 - this.cur]; }
  get h() { return lerp(BODY_H, 38, this.crouchT); }
  get sx() { return this.x; }
  get sy() { return this.y - lerp(36, 23, this.crouchT); }
  get shotAng() { return this.aim - this.face * this.kickA; }
  spread() { // radians
    const w = this.g.w; let s = w.spread + this.bloom;
    if (!this.onGround) s *= 1.18; s *= 1 + Math.abs(this.vx) / RUN * .25; if (this.crouch && this.onGround) s *= .75;
    return s * lerp(1, w.adsSpread, this.adsT) * DEG;
  }
  muzzle() {
    const w = this.g.w, a = this.shotAng, c = Math.cos(a), s = Math.sin(a), f = this.face, mx = w.hold + w.muz[0], my = (4 + (w.low || 0) + w.muz[1]) * f;
    return { x: this.sx + c * mx - s * my, y: this.sy + s * mx + c * my };
  }

  update(dt) {
    if (this.puppet) return this.animate(dt);
    const c = this.ctl, g = this.game, world = g.world, gun = this.g, w = gun.w;
    this.prot = Math.max(0, this.prot - dt); this.hitT = Math.max(0, this.hitT - dt); this.lastHit += dt; this.lastFire += dt; this.landT = Math.max(0, this.landT - dt);
    this.multiT -= dt; if (this.multiT <= 0) this.multi = 0;
    // aim
    this.aim = Math.atan2(c.aimY - this.sy, c.aimX - this.sx);
    if (Math.abs(Math.cos(this.aim)) > .04) this.face = Math.cos(this.aim) >= 0 ? 1 : -1;
    this.adsT = damp(this.adsT, c.ads && this.reloadT <= 0 ? 1 : 0, 12, dt);
    // crouch
    const wantC = c.down && this.onGround && !this.plat;
    if (wantC) this.crouch = true; else if (this.crouch && !world.boxSolid(this.x - BODY_W, this.y - BODY_H, this.x + BODY_W, this.y - 34)) this.crouch = false;
    this.crouchT = damp(this.crouchT, this.crouch ? 1 : 0, 16, dt);
    if (c.down && this.plat) { this.dropT = .22; this.plat = null; this.onGround = false; }
    this.dropT = Math.max(0, this.dropT - dt);
    // run
    const sp = RUN * w.move * lerp(1, .62, this.adsT) * (this.crouch && this.onGround ? .45 : 1);
    if ((this.dashT = Math.max(0, (this.dashT || 0) - dt)) <= 0) this.vx = damp(this.vx, c.mx * sp, this.onGround ? (c.mx ? 13 : 16) : (c.mx ? 6 : 1.6), dt); // a blade lunge carries through
    // jetpack
    if (c.jet && !this.jetWas && this.onGround) { this.vy = -330; this.onGround = false; this.plat = null; }
    this.jetWas = c.jet;
    if (!c.jet) this.fuelLock = false;
    this.jetOn = c.jet && this.fuel > 0 && !this.fuelLock;
    if (this.jetOn) { this.vy -= JET * dt * (this.vy < MAX_UP ? .2 : 1); this.fuel -= 29 * dt; if (this.fuel <= 0) { this.fuel = 0; this.fuelLock = true; } }
    else this.fuel = Math.min(100, this.fuel + (this.onGround ? 46 : 20) * dt);
    this.jetLvl = damp(this.jetLvl, this.jetOn ? 1 : 0, 18, dt);
    this.vy = Math.min(this.vy + GRAV * dt, 950);
    if (this.vy < -520) this.vy = damp(this.vy, -520, 5, dt);
    this.move(dt);
    this.anim(dt);
    this.weapon(dt);
  }
  // someone else drives this fighter (a remote player, or anyone but us on a client): only animate it
  animate(dt) {
    this.prot = Math.max(0, this.prot - dt); this.hitT = Math.max(0, this.hitT - dt); this.lastHit += dt; this.lastFire += dt; this.landT = Math.max(0, this.landT - dt);
    this.swapT = Math.max(0, this.swapT - dt); this.meleeT = Math.max(0, this.meleeT - dt); this.multiT -= dt; if (this.multiT <= 0) this.multi = 0;
    this.crouchT = damp(this.crouchT, this.crouch ? 1 : 0, 16, dt); this.jetLvl = damp(this.jetLvl, this.jetOn ? 1 : 0, 18, dt); this.adsT = damp(this.adsT, this.adsOn ? 1 : 0, 12, dt);
    this.kickA = damp(this.kickA, 0, 9, dt); this.back = damp(this.back, 0, 15, dt);
    if (this.netAge !== undefined && (this.netAge += dt) < .25) { this.x += this.vx * dt; this.y += this.vy * dt; } // host: coast between packets
    if (this.reloadT > 0) this.reloadT = Math.max(0, this.reloadT - dt);
    this.anim(dt);
  }
  anim(dt) {
    const g = this.game, world = g.world;
    if (this.onGround) { this.phase += this.vx * this.face * dt * .052; const st = Math.floor(this.phase / Math.PI); if (st !== this.stepI) { this.stepI = st; if (this === g.me && Math.abs(this.vx) > 120) Sfx.step(); if (Math.abs(this.vx) > 200 && Math.random() < .4) g.fx.puff({ x: this.x, y: this.y, vx: -this.vx * .15, vy: -12, r: 3, grow: 22, life: .4, color: world.theme.rock[2], a: .22 }); } }
    if (this.jetOn && Math.random() < dt * 70 * g.fx.k) {
      g.fx.puff({ x: this.x - this.face * 11 + rand(-2, 2), y: this.y - 18, vx: this.vx * .25 + rand(-20, 20), vy: 190 + rand(60), r: 5, grow: 16, life: .28, color: pick(['#ffb04d', '#ff7a33', '#ffe0a0']), a: .7, add: true, drag: 3 });
      if (Math.random() < .5) g.fx.puff({ x: this.x - this.face * 11, y: this.y - 4, vx: this.vx * .1 + rand(-25, 25), vy: 120, r: 6, grow: 34, life: .8, color: '#7c7680', a: .17, drag: 2 });
    }
    // scarf cloth
    const nx = this.x - this.face * 3, ny = this.y - this.h + 15; this.scarf[0].x = nx; this.scarf[0].y = ny;
    for (let i = 1; i < 7; i++) {
      const s = this.scarf[i], q = this.scarf[i - 1], ox = s.x, oy = s.y, wind = Math.sin(g.time * 5 + i * .9 + this.x * .01) * 90;
      const dm = Math.exp(-3.2 * dt); s.x += (s.x - s.px) * dm + (-this.face * 160 + wind * .4) * dt * dt; s.y += (s.y - s.py) * dm + (420 + wind) * dt * dt; s.px = ox; s.py = oy;
      const dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy) || 1, L = 5.4; if (d > L) { s.x = q.x + dx / d * L; s.y = q.y + dy / d * L; }
    }
  }

  move(dt) {
    const W = this.game.world, hw = BODY_W, dx = this.vx * dt, dy = this.vy * dt, wasG = this.onGround, vyIn = this.vy;
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 3));
    const box = (x, y) => W.boxSolid(x - hw, y - this.boxH(), x + hw, y - 1);
    let landed = false;
    if (box(this.x, this.y)) for (let k = 2; k <= 24; k += 2) if (!box(this.x, this.y - k)) { this.y -= k; break; } // never stay inside rock
    for (let i = 0; i < n; i++) {
      const sx = dx / n, sy = dy / n;
      if (sx) {
        if (!box(this.x + sx, this.y)) this.x += sx;
        else {
          let ok = false;
          for (let k = 1; k <= 7; k++) if (!box(this.x + sx, this.y - k)) { this.x += sx; this.y -= k; ok = true; if (this.vy > 0) this.vy = 0; break; }
          if (!ok && !this.onGround) for (let k = 1; k <= 5; k++) if (!box(this.x + sx, this.y + k)) { this.x += sx; this.y += k; ok = true; break; } // slide under overhang
          if (!ok) { this.vx = 0; break; }
        }
      }
      if (sy) {
        if (sy > 0 && this.dropT <= 0) {
          const p = W.platUnder(this.x, this.y, this.y + sy);
          if (p) { this.y = p.y; this.plat = p; landed = true; this.vy = 0; continue; }
        }
        if (!box(this.x, this.y + sy)) { this.y += sy; }
        else { if (sy > 0) landed = true; this.vy = 0; break; }
      }
    }
    // hug slopes when walking downhill
    if (wasG && !landed && this.vy >= 0 && !this.jetOn) {
      for (let k = 1; k <= 8; k++) { if (box(this.x, this.y + k)) { this.y += k - 1; landed = true; this.vy = 0; break; } }
    }
    if (landed) { if (!this.plat || !(this.x + 9 > this.plat.x0 && this.x - 9 < this.plat.x1 && Math.abs(this.plat.y - this.y) < 2)) this.plat = W.platUnder(this.x, this.y - 1, this.y + 1); }
    else this.plat = null;
    if (landed && !wasG && vyIn > 260) {
      this.landT = .18; const k = clamp((vyIn - 260) / 600, 0, 1);
      for (let i = 0; i < 5 + k * 6; i++) this.game.fx.puff({ x: this.x + rand(-9, 9), y: this.y - 1, vx: rand(-110, 110), vy: rand(-25, 0), r: 4, grow: 30, life: .45, color: W.theme.rock[2], a: .26 });
      if (this === this.game.me) Sfx.land(k + .25);
    }
    this.onGround = landed;
  }
  boxH() { return this.crouch ? 38 : BODY_H; }

  weapon(dt) {
    const c = this.ctl, g = this.game;
    let gun = this.g, w = gun.w;
    this.fireT -= dt; this.swapT = Math.max(0, this.swapT - dt); this.nadeCd -= dt; this.meleeCd -= dt; this.meleeT = Math.max(0, this.meleeT - dt);
    this.bloom = Math.max(0, this.bloom - w.recover * dt * (this.lastFire > .12 ? 1 : .35));
    this.kickA = damp(this.kickA, 0, this.bot ? 9 : 11, dt); this.back = damp(this.back, 0, 15, dt);
    if (c.swap) { c.swap = false; if (this.slots[1 - this.cur]) { this.cur = 1 - this.cur; this.swapT = .16; this.burstLeft = 0; this.reloadT = 0; this.charge = 0; this.bloom = 0; if (this === g.me) Sfx.swap(); gun = this.g; w = gun.w; } }
    if (c.melee) { c.melee = false; this.melee(); }
    // grenade: hold to aim, release to throw
    if (c.nade && this.nades > 0 && this.nadeCd <= 0) this.nadeHold += dt;
    else if (this.nadeHold > 0) { this.nadeHold = 0; if (this.nades > 0) { this.nades--; this.nadeCd = .6; const v = this.nadeVel(); g.throwNade(this, this.sx, this.sy - 6, v[0], v[1]); Sfx.throwIt(this.x, this.y); } }
    // reload
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) { const need = Math.min(w.mag - gun.ammo, gun.reserve); gun.ammo += need; gun.reserve -= need; Sfx.reload(this.x, this.y, 1); }
      this.charge = 0; this.spin = Math.max(0, this.spin - dt * 2); return;
    }
    if (c.reload) { c.reload = false; this.startReload(); if (this.reloadT > 0) return; }
    if (w.melee) { if (c.fire && this.swapT <= 0 && this.meleeCd <= 0) this.melee(); this.triggerHeld = c.fire; this.spin = this.charge = 0; return; }
    const want = (c.fire || this.burstLeft > 0) && this.swapT <= 0 && this.meleeT <= 0;
    if (w.spin) { this.spin = clamp(this.spin + (want && gun.ammo > 0 ? dt / w.spin : -dt * 1.6), 0, 1); } else this.spin = 0;
    if (w.charge) {
      if (want && gun.ammo > 0 && this.fireT <= 0) { if (!this.charge) Sfx.charge(this.x, this.y, w.charge); this.charge += dt; if (this.charge >= w.charge) { this.charge = 0; this.shoot(); } } else this.charge = 0;
    } else if (want && this.fireT <= 0 && (w.auto || !this.triggerHeld || this.burstLeft > 0) && (!w.spin || this.spin >= 1)) {
      if (gun.ammo > 0) this.shoot(); else if (!this.triggerHeld) { if (this === g.me) Sfx.dry(); }
    }
    this.triggerHeld = c.fire;
    if (gun.ammo <= 0 && this.reloadT <= 0 && this.fireT <= 0) {
      if (gun.reserve > 0) this.startReload();
      else if (this.slots[1 - this.cur] && (this.slots[1 - this.cur].ammo > 0 || this.slots[1 - this.cur].reserve > 0)) c.swap = true;
    }
  }
  startReload() { const q = this.g; if (this.reloadT > 0 || q.ammo >= q.w.mag || q.reserve <= 0 || q.w.melee) return; this.burstLeft = 0; this.reloadT = q.w.reload; Sfx.reload(this.x, this.y, 0); }
  nadeVel() { const a = this.aim, d = clamp(Math.hypot(this.ctl.aimX - this.sx, this.ctl.aimY - this.sy), 120, 620), s = 380 + d * .85; return [Math.cos(a) * s + this.vx * .4, Math.sin(a) * s - 130 + this.vy * .25]; }

  shoot() {
    const g = this.game, gun = this.g, w = gun.w, m = this.muzzle(), c = this.ctl;
    const toAim = Math.hypot(c.aimX - m.x, c.aimY - m.y) > 70 && Math.abs(angDiff(this.aim, Math.atan2(c.aimY - m.y, c.aimX - m.x))) < .5;
    let a0 = (toAim ? Math.atan2(c.aimY - m.y, c.aimX - m.x) : this.aim) - this.face * this.kickA;
    if (this === g.me && !w.rocket) { const as = assistCfg(); if (as) { const t = assistTarget(g, this, m.x, m.y, a0, Input.touch ? as.cone : as.mcone, 1100); if (t) a0 += t.d * as.bullet; } } // bullet magnetism
    this.fireT = 60 / w.rpm; gun.ammo--;
    if (w.burst) { this.burstLeft = this.burstLeft > 0 ? this.burstLeft - 1 : w.burst - 1; if (gun.ammo <= 0) this.burstLeft = 0; if (this.burstLeft > 0) this.fireT = w.burstGap; } this.lastFireWas = this.lastFire; this.lastFire = 0; this.prot = 0;
    const blocked = g.world.ray(this.sx, this.sy, m.x, m.y), ox = blocked ? this.sx : m.x, oy = blocked ? this.sy : m.y;
    const n = w.pellets || 1; this.shots++;
    const angs = [];
    const steady = !this.bot && this.lastFireWas > .35 && !w.pellets ? .3 : 1;
    for (let i = 0; i < n; i++) { const sp = this.spread() * steady; angs.push(a0 + (w.pellets ? (Math.random() + Math.random() - 1) * sp * 1.25 : (Math.random() + Math.random() - 1) * sp)); }
    g.fire(this, w, ox, oy, angs);
    this.bloom = Math.min(w.bloomMax, this.bloom + w.bloom); this.kickA = Math.min(.5, this.kickA + w.kick * DEG * (1 - this.adsT * .3) * (this.bot ? 1 : .8) * rand(.8, 1.15)); this.back = Math.min(9, this.back + 2 + w.kick * .7);
    const pk = w.push * (this.onGround ? .6 : 1.5); this.vx -= Math.cos(a0) * pk; this.vy -= Math.sin(a0) * pk * .6;
    g.fx.muzzle(this, w, m.x, m.y, a0); Sfx.shot(w, m.x, m.y, this === g.me);
    if (this === g.me) { g.fx.addShake(w.shake); g.camKick(a0, w.shake); } else g.fx.addShake(w.shake * .25, this.x, this.y);
  }
  melee() {
    if (this.meleeCd > 0) return; const g = this.game, kn = this.g && this.g.w.melee ? this.g.w : null; this.meleeCd = kn ? kn.cd || .42 : .55; this.meleeT = .22; this.reloadT = 0; Sfx.melee(this.x, this.y); this.vx += Math.cos(this.aim) * 160;
    if (kn && kn.lunge && this.cid == null) { const t = this.lungeTarget(kn.lunge); if (t) { const a = Math.atan2(t.sy - this.sy, t.x - this.x); this.vx = Math.cos(a) * 1150; this.vy = Math.sin(a) * 800 - 80; this.dashT = .16; this.onGround = false; } } // energy blades dash at an enemy in front (an online player's own browser moves them)
    if (g.role === 'client') { Net.send({ t: 'k' }); return; }
    g.swings.push({ p: this, w: kn, t: kn ? kn.windup || 0 : 0 });
  }
  lungeTarget(R) {
    let best = null, bd = R; const g = this.game;
    for (const q of g.players) if (q !== this && q.alive && g.hostile(this, q)) { const d = Math.hypot(q.x - this.x, q.sy - this.sy); if (d < bd && Math.abs(angDiff(this.aim, Math.atan2(q.sy - this.sy, q.x - this.x))) < .55 && !g.world.ray(this.sx, this.sy, q.sx, q.sy)) { bd = d; best = q; } }
    return best;
  }

  // ---- pose shared by drawing and ragdolls (local space, facing right) ----
  pose() {
    const f = this.face, sp = this.vx * f, run = clamp(Math.abs(this.vx) / 260, 0, 1), cr = this.crouchT, land = this.landT / .18;
    const bob = this.onGround ? Math.abs(Math.sin(this.phase)) * 2.4 * run : 0, breathe = Math.sin(this.game.time * 2.2 + this.x) * .5 * (1 - run);
    const lean = clamp(sp / 300, -1, 1) * (this.onGround ? .16 : .26) + cr * .12;
    const hip = [0, -(24 - cr * 10 - land * 5) - bob], ch = [hip[0] + Math.sin(lean) * 15, hip[1] - Math.cos(lean) * (14.5 - cr * 2) - breathe];
    const head = [ch[0] + Math.sin(lean) * 5 + 1.5 + cr * 2, ch[1] - 9.6 + cr * .8];
    const foot = k => {
      if (!this.onGround) return k ? [5 - sp * .022, hip[1] + 17 + clamp(this.vy * .006, -3, 5)] : [-6 - sp * .03, hip[1] + 22 + clamp(this.vy * .006, -3, 3)];
      const p = this.phase + (k ? 0 : Math.PI);
      return [lerp(k ? 6 : -6, Math.sin(p) * 13, run) + cr * (k ? 4 : -3), -Math.max(0, Math.cos(p)) * 9 * run];
    };
    const fA = foot(0), fB = foot(1);
    return { hip, ch, head, lean, fA, fB, kA: ik(hip[0] - 2, hip[1], fA[0], fA[1] - 3, 13, 13, -1), kB: ik(hip[0] + 2, hip[1], fB[0], fB[1] - 3, 13, 13, -1) };
  }

  draw(c) {
    const p = this.pose(), f = this.face, gun = this.g, w = gun.w, t = this.game.time;
    c.globalAlpha = .34; c.globalCompositeOperation = 'lighter'; c.drawImage(glowSprite(this.color), this.x - 52, this.y - 80, 104, 104); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    drawScarf(c, this.scarf, this.color);
    c.save(); c.translate(this.x, this.y); c.scale(f, 1); c.lineCap = c.lineJoin = 'round';
    // weapon transform
    let a = f > 0 ? this.shotAng : Math.PI - this.shotAng; a = angDiff(0, a);
    const sh = [p.ch[0], this.sy - this.y + (p.ch[1] + lerp(36, 23, this.crouchT)) * .5];
    let dip = 0, pull = 0;
    if (this.reloadT > 0) { const k = 1 - this.reloadT / w.reload; dip = Math.sin(Math.min(1, k * 1.15) * Math.PI) * .42; pull = Math.sin(clamp((k - .15) / .6, 0, 1) * Math.PI); }
    if (this.swapT > 0) dip += this.swapT / .22 * .9;
    const swingK = 1 - this.meleeT / .22; // big melee weapons sweep from raised to low; everything else jabs
    if (this.meleeT > 0) { if (w.swing) dip = lerp(-w.swing, w.swing * .6, 1 - (1 - swingK) ** 2); else dip -= Math.sin(this.meleeT / .22 * Math.PI) * 1.3; }
    const wa = a + dip, ca = Math.cos(wa), sa = Math.sin(wa), bx = w.hold - this.back + (this.meleeT > 0 ? Math.sin(this.meleeT / .22 * Math.PI) * 14 : 0), by = 4 + (w.low || 0);
    const W = (x, y) => [sh[0] + ca * (bx + x) - sa * (by + y), sh[1] + sa * (bx + x) + ca * (by + y)];
    const hr = W(0, 3), hf0 = W(w.fore[0], w.fore[1] + 2), hf = [lerp(hf0[0], p.hip[0] + 6, pull), lerp(hf0[1], p.hip[1] - 2, pull)];
    const suit = '#56627c', suitD = '#3b445a', col = this.color, colD = mix(col, '#0d0f18', .42);
    // back arm
    const e1 = ik(sh[0] - 1, sh[1], hf[0], hf[1], 11, 12, 1); limb(c, [sh[0] - 1, sh[1]], e1, hf, 5.6, suitD, colD); hand(c, hf);
    // jetpack
    c.save(); c.translate(p.ch[0], p.ch[1]); c.rotate(p.lean);
    rr(c, -15, -4, 9, 19, 3, '#10131c'); rr(c, -14, -3, 7, 17, 2.5, '#59657a'); c.fillStyle = col; c.fillRect(-13.4, 2, 5.8, 3); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-13.6, -2, 1.6, 13); c.fillStyle = '#171b26'; c.fillRect(-13.5, 14, 6, 4);
    c.restore();
    // legs
    limb(c, [p.hip[0] - 2, p.hip[1]], p.kA, [p.fA[0], p.fA[1] - 3], 6.6, suitD, colD, true); drawBoot(c, p.fA, '#1c212d');
    limb(c, [p.hip[0] + 2, p.hip[1]], p.kB, [p.fB[0], p.fB[1] - 3], 7, suit, col, true); drawBoot(c, p.fB, '#3a4459');
    // torso
    c.save(); c.translate(p.ch[0], p.ch[1]); c.rotate(p.lean);
    path(c, [[-8, -4], [7, -5], [9, 3], [6, 13], [5, 17], [-6, 17], [-7, 8]]); c.fillStyle = suit; c.strokeStyle = '#10131c'; c.lineWidth = 2.4; c.stroke(); c.fill();
    path(c, [[-6, -4], [7, -5], [8.6, 3], [5, 8], [-4, 7]]); const tg = c.createLinearGradient(0, -6, 0, 9); tg.addColorStop(0, mix(col, '#ffffff', .22)); tg.addColorStop(1, colD); c.fillStyle = tg; c.fill();
    c.fillStyle = '#141823'; c.fillRect(-6.5, 12, 12, 3); c.fillStyle = '#c9a46a'; c.fillRect(1, 11.6, 3.5, 3.8); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(2, 0, 3.2, 1.4);
    c.restore();
    // head
    c.save(); c.translate(p.head[0], p.head[1]); c.rotate(clamp(a, -.7, .7) * .45 + p.lean * .4);
    if (this.helm === 1) { path(c, [[-5, -6], [-12, -14], [-1, -9]]); c.fillStyle = col; c.strokeStyle = '#10131c'; c.lineWidth = 2; c.stroke(); c.fill(); }
    if (this.helm === 2) { c.strokeStyle = '#10131c'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-5, -6); c.lineTo(-9, -17); c.stroke(); c.strokeStyle = '#8a94a8'; c.lineWidth = 1.2; c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(-9, -17, 2, 0, TAU); c.fill(); }
    path(c, [[-8, -2], [-6.5, -7.5], [0, -9.5], [6, -7.6], [8.6, -2], [8, 4], [4.5, 8], [-4, 7.6], [-7.6, 4]]); c.strokeStyle = '#10131c'; c.lineWidth = 2.4; c.stroke();
    const hg = c.createLinearGradient(0, -10, 0, 8); hg.addColorStop(0, '#a3b1c9'); hg.addColorStop(.55, '#5f6c86'); hg.addColorStop(1, '#363f54'); c.fillStyle = hg; c.fill();
    if (this.helm === 0) { path(c, [[-7, -6], [0, -9.5], [5, -8.2], [-5, -2]]); c.fillStyle = col; c.fill(); }
    if (this.helm === 3) { c.fillStyle = col; c.fillRect(-8, -3.2, 5, 6.5); }
    path(c, [[0, -4], [8.4, -3.4], [8.2, 2], [3, 2.6], [0.5, 1]]); c.fillStyle = '#0d1018'; c.fill();
    path(c, [[1.6, -2.6], [8, -2.2], [7.8, .6], [3, .9]]); c.fillStyle = mix(col, '#ffffff', .35); c.fill();
    c.strokeStyle = 'rgba(255,245,225,.45)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 8.4, -2.4, -.9); c.stroke();
    c.restore();
    // gun
    c.save(); c.translate(sh[0], sh[1]); c.rotate(wa); c.translate(bx, by); drawGun(c, w); c.restore();
    if (this.meleeT > 0 && w.slash) { // the swing's trail, and the hammer's ground shock
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; const R = bx + (w.muz[0] || 50) * .92;
      c.strokeStyle = rgba(w.slash, .6 * (1 - swingK)); c.lineWidth = 3 + 12 * (1 - swingK); c.beginPath(); c.arc(sh[0], sh[1], R, Math.min(a - w.swing, wa), Math.max(a - w.swing, wa)); c.stroke();
      if (w.smash && swingK > .55) { const k = (swingK - .55) / .45; c.strokeStyle = rgba(w.slash, .7 * (1 - k)); c.lineWidth = 4; c.beginPath(); c.ellipse(sh[0] + R * .8, -2, 20 + w.smash * k, 6 + 14 * k, 0, 0, TAU); c.stroke(); }
      c.restore();
    }
    // front arm
    const e2 = ik(sh[0] + 1, sh[1] + 1, hr[0], hr[1], 10, 11, 1); limb(c, [sh[0] + 1, sh[1] + 1], e2, hr, 6, suit, col); hand(c, hr);
    c.fillStyle = '#10131c'; c.beginPath(); c.arc(sh[0] + .5, sh[1] - .5, 5.4, 0, TAU); c.fill(); c.fillStyle = mix(col, '#ffffff', .12); c.beginPath(); c.arc(sh[0] + .5, sh[1] - .5, 4.2, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(sh[0] - .5, sh[1] - 2, 1.5, 0, TAU); c.fill();
    c.restore();
    if (this.hitT > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = this.hitT * 3; c.drawImage(glowSprite('#ff6a4d'), this.x - 34, this.y - 62, 68, 68); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    this._gw = { sh, wa, bx, by, head: p.head, lean: p.lean, ch: p.ch, a };
  }
  drawGlow(c) { // emissive parts, after lighting
    const q = this._gw; if (!q) return; const w = this.g.w, f = this.face, t = this.game.time;
    c.save(); c.translate(this.x, this.y); c.scale(f, 1);
    c.save(); c.translate(q.sh[0], q.sh[1]); c.rotate(q.wa); c.translate(q.bx, q.by); c.globalAlpha = .8; c.drawImage(w.glowSprite, -GUN_OX, -GUN_OY, GUN_W, GUN_H); c.restore();
    c.save(); c.translate(q.head[0], q.head[1]); c.rotate(clamp(q.a, -.7, .7) * .45 + q.lean * .4); c.globalAlpha = .75; c.fillStyle = this.color; path(c, [[1.6, -2.6], [8, -2.2], [7.8, .6], [3, .9]]); c.fill(); c.globalAlpha = .45; c.drawImage(glowSprite(this.color), -5, -11, 22, 20); c.restore();
    if (this.jetLvl > .05) {
      c.save(); c.translate(q.ch[0], q.ch[1]); c.rotate(q.lean); const l = this.jetLvl * (20 + Math.sin(t * 70 + this.x) * 5 + rand(5));
      c.globalAlpha = .95; c.drawImage(glowSprite('#ff8a3c', 1), -17, 10, 13, l * 1.7); c.drawImage(glowSprite('#fff0c0', 1), -13.5, 13, 6, l * .95); c.globalAlpha = .5; c.drawImage(glowSprite('#ff9d52'), -34, 0, 48, 48); c.restore();
    }
    if (this.prot > 0) { c.globalAlpha = .25 + Math.sin(t * 14) * .08; c.strokeStyle = this.color; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -27, 25, 36, 0, 0, TAU); c.stroke(); }
    c.restore();
    if (this.charge > 0) { const m = this.muzzle(), k = this.charge / w.charge; c.globalAlpha = .9; const r = 5 + k * 20 + rand(4); c.drawImage(glowSprite('#7df9e0', 1), m.x - r, m.y - r, r * 2, r * 2); }
    c.globalAlpha = 1;
  }
}

function path(c, pts) { c.beginPath(); for (let i = 0; i < pts.length; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]); c.closePath(); }
function rr(c, x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); }
function limb(c, a, j, b, w, col, plate, leg) {
  c.strokeStyle = '#10131c'; c.lineWidth = w + 2.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(j[0], j[1]); c.lineTo(b[0], b[1]); c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
  c.strokeStyle = plate; c.lineWidth = w * .62; c.beginPath();
  if (leg) { c.moveTo(lerp(j[0], b[0], .12), lerp(j[1], b[1], .12)); c.lineTo(lerp(j[0], b[0], .6), lerp(j[1], b[1], .6)); } else { c.moveTo(lerp(j[0], b[0], .25), lerp(j[1], b[1], .25)); c.lineTo(lerp(j[0], b[0], .68), lerp(j[1], b[1], .68)); }
  c.stroke();
}
function hand(c, p) { c.fillStyle = '#10131c'; c.beginPath(); c.arc(p[0], p[1], 3.9, 0, TAU); c.fill(); c.fillStyle = '#4a5468'; c.beginPath(); c.arc(p[0], p[1], 2.9, 0, TAU); c.fill(); }
function drawBoot(c, f, col) { path(c, [[f[0] - 5, f[1] - 7], [f[0] + 2, f[1] - 7], [f[0] + 8, f[1] - 2.5], [f[0] + 8, f[1]], [f[0] - 5, f[1]]]); c.strokeStyle = '#10131c'; c.lineWidth = 2; c.stroke(); c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(f[0] - 4, f[1] - 6, 5, 1.4); }
function drawScarf(c, s, col) {
  const seg = (w, cl) => { c.strokeStyle = cl; c.lineCap = 'round'; for (let i = 1; i < s.length; i++) { c.lineWidth = w * (1 - i / s.length * .55); c.beginPath(); c.moveTo(s[i - 1].x, s[i - 1].y); c.lineTo(s[i].x, s[i].y); c.stroke(); } };
  seg(7.4, '#10131c'); seg(5.2, mix(col, '#0d0f18', .25));
}

// ---------- ragdoll: a handful of verlet points ----------
class Ragdoll {
  constructor(p, imp) {
    const q = p.pose(), f = p.face, W = a => ({ x: p.x + a[0] * f, y: p.y + a[1] });
    this.p = p; this.f = f; this.t = 6; this.color = p.color; this.gun = p.g.w; this.gx = p.x; this.gy = p.sy; this.gvx = p.vx + imp[0] * .6; this.gvy = p.vy - 160; this.ga = p.shotAng; this.gr = rand(-9, 9); this.helm = p.helm;
    const names = { head: q.head, ch: q.ch, hip: q.hip, kA: q.kA, fA: q.fA, kB: q.kB, fB: q.fB, eA: [q.ch[0] - 8, q.ch[1] + 8], hA: [q.ch[0] - 4, q.ch[1] + 17], eB: [q.ch[0] + 8, q.ch[1] + 8], hB: [q.ch[0] + 14, q.ch[1] + 14] };
    this.n = {}; this.list = [];
    for (const k in names) { const o = W(names[k]), up = k === 'head' || k === 'ch' ? 1 : .55; o.px = o.x - (p.vx + imp[0] * up + rand(-40, 40)) / 120; o.py = o.y - (p.vy + imp[1] * up - 60 + rand(-40, 40)) / 120; this.n[k] = o; this.list.push(o); }
    this.con = [['head', 'ch', 10], ['ch', 'hip', 15], ['hip', 'kA', 12], ['kA', 'fA', 12], ['hip', 'kB', 12], ['kB', 'fB', 12], ['ch', 'eA', 11], ['eA', 'hA', 11], ['ch', 'eB', 11], ['eB', 'hB', 11], ['head', 'hip', 24]].map(a => [this.n[a[0]], this.n[a[1]], a[2]]);
    this.scarf = p.scarf.map(s => ({ ...s }));
  }
  update(dt, W) {
    this.t -= dt;
    const solve = o => { if (W.solid(o.x, o.y)) { const nm = W.normal(o.x, o.y); for (let k = 0; k < 5 && W.solid(o.x, o.y); k++) { o.x += nm[0] * 2.5; o.y += nm[1] * 2.5; } o.px = lerp(o.px, o.x, .5); o.py = lerp(o.py, o.y, .7); } };
    for (const o of this.list) { const vx = (o.x - o.px) * .995, vy = (o.y - o.py) * .995; o.px = o.x; o.py = o.y; o.x += vx; o.y += vy + GRAV * dt * dt; solve(o); }
    for (let k = 0; k < 3; k++) for (const [a, b, L] of this.con) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, m = (d - L) / d * .5; a.x += dx * m; a.y += dy * m; b.x -= dx * m; b.y -= dy * m; }
    this.gvy += GRAV * dt; const nx = this.gx + this.gvx * dt, ny = this.gy + this.gvy * dt;
    if (W.solid(nx, ny + 4)) { this.gvy *= -.3; this.gvx *= .5; this.gr *= .3; } else { this.gx = nx; this.gy = ny; this.ga += this.gr * dt; }
    this.scarf[0].x = this.n.ch.x; this.scarf[0].y = this.n.ch.y - 3;
    for (let i = 1; i < 7; i++) { const s = this.scarf[i], q = this.scarf[i - 1]; s.y += 90 * dt; const dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy) || 1; if (d > 5.4) { s.x = q.x + dx / d * 5.4; s.y = q.y + dy / d * 5.4; } if (W.solid(s.x, s.y)) s.y -= 90 * dt; }
  }
  draw(c) {
    const n = this.n, P = k => [n[k].x, n[k].y], col = this.color, colD = mix(col, '#0d0f18', .45); c.globalAlpha = clamp(this.t, 0, 1); c.lineCap = c.lineJoin = 'round';
    drawScarf(c, this.scarf, col);
    limb(c, P('ch'), P('eA'), P('hA'), 5.6, '#3b445a', colD); limb(c, P('hip'), P('kA'), P('fA'), 6.6, '#3b445a', colD, true); limb(c, P('hip'), P('kB'), P('fB'), 7, '#56627c', col, true);
    c.strokeStyle = '#10131c'; c.lineWidth = 17; c.beginPath(); c.moveTo(n.ch.x, n.ch.y); c.lineTo(n.hip.x, n.hip.y); c.stroke(); c.strokeStyle = '#56627c'; c.lineWidth = 14; c.stroke();
    c.strokeStyle = col; c.lineWidth = 10; c.beginPath(); c.moveTo(n.ch.x, n.ch.y); c.lineTo(lerp(n.ch.x, n.hip.x, .45), lerp(n.ch.y, n.hip.y, .45)); c.stroke();
    limb(c, P('ch'), P('eB'), P('hB'), 6, '#56627c', col);
    c.fillStyle = '#10131c'; c.beginPath(); c.arc(n.head.x, n.head.y, 9.6, 0, TAU); c.fill(); c.fillStyle = '#4a556b'; c.beginPath(); c.arc(n.head.x, n.head.y, 8.2, 0, TAU); c.fill();
    const a = Math.atan2(n.head.y - n.ch.y, n.head.x - n.ch.x) + Math.PI / 2; c.save(); c.translate(n.head.x, n.head.y); c.rotate(a); c.scale(this.f, 1); c.fillStyle = '#0d1018'; path(c, [[0, -4], [8.4, -3.4], [8.2, 2], [1, 2]]); c.fill(); c.restore();
    c.globalAlpha = 1;
  }
}
