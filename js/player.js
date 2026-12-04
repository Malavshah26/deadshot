'use strict';
// ---------- fighters: movement, weapons, drawing ----------
const GRAV = 1350, RUN = 300, JET = 2500, MAX_UP = -400;
const COLORS = ['#ffb238', '#4fd6c4', '#ff5a4d', '#8f7bff', '#9be04f', '#ff8ad0', '#5cb8ff', '#f2e6c9'];
const TEAM_COL = ['#4fb6ff', '#ff6a45'];

class Player {
  constructor(game, o) {
    Object.assign(this, { game, name: 'Runner', color: COLORS[0], team: 0, bot: null, helm: 0, cls: 'assault' }, o); if (!CLASSES[this.cls]) this.cls = 'assault'; this.ult = 0;
    this.ctl = { mx: 0, jet: false, down: false, aimX: 0, aimY: 0, fire: false, reload: false, swap: false, nade: false, melee: false, use: false, ads: false, ult: false };
    this.kills = 0; this.deaths = 0; this.shots = 0; this.hits = 0; this.heads = 0; this.best = 0; this.dmgDone = 0;
    this.scarf = []; for (let i = 0; i < 7; i++) this.scarf.push({ x: 0, y: 0, px: 0, py: 0 });
    this.alive = false; this.respawnT = 0; this.out = false; this.x = 0; this.y = 0; this.vx = this.vy = 0; this.aim = 0; this.face = 1; this.slots = [null, null]; this.cur = 0;
  }
  spawn(x, y, kit) {
    Object.assign(this, { x, y: y - 1, vx: 0, vy: 0, hp: 100, shield: 0, fuel: 100, fuelLock: false, alive: true, onGround: false, plat: null, dropT: 0, crouch: false, crouchT: 0, fireT: .3, burstLeft: 0, reloadT: 0, bloom: 0, kickA: 0, back: 0, charge: 0, spin: 0, swapT: 0, nades: 2, nadeHold: 0, nadeCd: 0, meleeT: 0, meleeCd: 0, hitT: 0, lastHit: 9, lastFrom: null, prot: 1.6, streak: 0, multi: 0, multiT: 0, phase: 0, jetOn: false, jetLvl: 0, landT: 0, adsT: 0, lastFire: 9, lastFireWas: 9, face: x < this.game.world.W / 2 ? 1 : -1, stepI: 0, triggerHeld: false, ultT: 0, ultK: null });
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
    if (this.ultT > 0) this.ultT = Math.max(0, this.ultT - dt); else if (g.state === 'play' && !g.attract) this.addUlt(ULT.perSec * dt);
    if (c.ult) { c.ult = false; if (this.ult >= 100 && this.ultT <= 0 && g.state === 'play' && !g.grace) this.ultimate(); }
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
    const sp = RUN * w.move * lerp(1, .62, this.adsT) * (this.crouch && this.onGround ? .45 : 1) * (this.ultK === 'overdrive' && this.ultT > 0 ? 1.2 : 1) * (this.flag ? .9 : 1);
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
    this.padT = Math.max(0, (this.padT || 0) - dt);
    if (this.vy < -520 && this.padT <= 0) this.vy = damp(this.vy, -520, 5, dt);
    this.move(dt);
    if (this.onGround && world.pads) for (const pd of world.pads) if (Math.abs(this.x - pd.x) < 22 && Math.abs(this.y - pd.y) < 8) { // jump pad
      this.vy = -pd.power; this.onGround = false; this.plat = null; this.y -= 2; this.padT = .7; pd.t = .4;
      g.fx.ring(pd.x, pd.y - 6, 48, world.theme.trim, .35, 6); g.fx.spark(pd.x, pd.y - 4, -Math.PI / 2, .7, 12, world.theme.trim, 480, .35); Sfx.pad(pd.x, pd.y); break;
    }
    this.anim(dt);
    this.weapon(dt);
  }
  // someone else drives this fighter (a remote player, or anyone but us on a client): only animate it
  animate(dt) {
    if (this.vy < -700 && this.game.world.pads) for (const pd of this.game.world.pads) if (Math.abs(this.x - pd.x) < 30 && Math.abs(this.y - pd.y) < 40 && pd.t <= 0) pd.t = .4; // someone else used a jump pad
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
      const HJ = HEROES[this.helm] || HEROES[0], J = HJ.jet || ['#ff7a33', '#ffe0a0'], boots = HJ.pack !== 'jet';
      g.fx.puff({ x: this.x - this.face * (boots ? 2 : 11) + rand(-2, 2) + (boots ? rand(-5, 5) : 0), y: this.y - (boots ? 2 : 18), vx: this.vx * .25 + rand(-20, 20), vy: 190 + rand(60), r: 5, grow: 16, life: .28, color: pick([J[0], J[0], J[1]]), a: .7, add: true, drag: 3 });
      if (Math.random() < .5) g.fx.puff({ x: this.x - this.face * 11, y: this.y - 4, vx: this.vx * .1 + rand(-25, 25), vy: 120, r: 6, grow: 34, life: .8, color: '#7c7680', a: .17, drag: 2 });
    }
    // scarf, fox tail or ponytail: a short rope
    const T = TAILS[(HEROES[this.helm] || HEROES[0]).tail] || TAILS.scarf, cr = this.crouchT;
    const nx = this.x - this.face * (T.at === 'neck' ? 4 : 9), ny = this.y - (T.at === 'hip' ? lerp(25, 15, cr) : T.at === 'head' ? this.h + 4 : this.h - 15);
    this.scarf[0].x = nx; this.scarf[0].y = ny;
    const grav = T.grav, push = T.push, L = T.L;
    for (let i = 1; i < 7; i++) {
      const s = this.scarf[i], q = this.scarf[i - 1], ox = s.x, oy = s.y, wind = Math.sin(g.time * 5 + i * .9 + this.x * .01) * 90;
      const dm = Math.exp(-3.2 * dt); s.x += (s.x - s.px) * dm + (-this.face * push + wind * .4) * dt * dt; s.y += (s.y - s.py) * dm + (grav + wind) * dt * dt; s.px = ox; s.py = oy;
      const dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy) || 1; if (d > L) { s.x = q.x + dx / d * L; s.y = q.y + dy / d * L; }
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
    const od = this.ultT > 0 && this.ultK === 'overdrive', rail = this.ultT > 0 && this.ultK === 'rail' && !w.melee;
    this.fireT = 60 / w.rpm * (od ? .62 : 1); if (!od) gun.ammo--;
    if (w.burst) { this.burstLeft = this.burstLeft > 0 ? this.burstLeft - 1 : w.burst - 1; if (gun.ammo <= 0) this.burstLeft = 0; if (this.burstLeft > 0) this.fireT = w.burstGap; } this.lastFireWas = this.lastFire; this.lastFire = 0; this.prot = 0;
    const blocked = g.world.ray(this.sx, this.sy, m.x, m.y), ox = blocked ? this.sx : m.x, oy = blocked ? this.sy : m.y;
    const n = w.pellets || 1; this.shots++;
    const angs = [];
    const steady = !this.bot && this.lastFireWas > .35 && !w.pellets ? .3 : 1;
    for (let i = 0; i < n; i++) { const sp = this.spread() * steady; angs.push(a0 + (w.pellets ? (Math.random() + Math.random() - 1) * sp * 1.25 : (Math.random() + Math.random() - 1) * sp)); }
    g.fire(this, w, rail ? m.x : ox, rail ? m.y : oy, rail ? [a0] : angs, rail);
    this.bloom = Math.min(w.bloomMax, this.bloom + w.bloom * (rail ? 0 : 1)); this.kickA = Math.min(.5, this.kickA + w.kick * DEG * (1 - this.adsT * .3) * (this.bot ? 1 : .8) * rand(.8, 1.15)); this.back = Math.min(9, this.back + 2 + w.kick * .7);
    const pk = w.push * (this.onGround ? .6 : 1.5); this.vx -= Math.cos(a0) * pk; this.vy -= Math.sin(a0) * pk * .6;
    g.fx.muzzle(this, w, m.x, m.y, a0); Sfx.shot(w, m.x, m.y, this === g.me);
    if (this === g.me) { g.fx.addShake(w.shake); g.camKick(a0, w.shake); } else g.fx.addShake(w.shake * .25, this.x, this.y);
  }
  melee() {
    if (this.meleeCd > 0) return; const g = this.game, kn = this.g && this.g.w.melee ? this.g.w : null; this.meleeCd = kn ? kn.cd || .42 : .55; this.meleeT = .22; this.reloadT = 0; Sfx.melee(this.x, this.y);
    if (!kn) this.vx += Math.cos(this.aim) * 160;
    else if (this.cid == null) { // melee weapons dash: hard at an enemy in reach, or a short hop where you aim (an online player's own browser moves them)
      const t = kn.lunge ? this.lungeTarget(kn.lunge) : null, a = t ? Math.atan2(t.sy - this.sy, t.x - this.x) : this.aim;
      this.vx = Math.cos(a) * (t ? 1150 : 620); this.vy = t ? Math.sin(a) * 800 - 80 : Math.min(this.vy, Math.sin(a) * 420 - 70); this.dashT = t ? .16 : .11; this.onGround = false;
      if (this === g.me || !g.me) g.fx.puff({ x: this.x, y: this.y - 26, vx: -Math.cos(a) * 120, vy: -Math.sin(a) * 120, r: 10, grow: 40, life: .25, color: kn.slash || '#ffffff', a: .35, add: true });
    }
    if (g.role === 'client') { Net.send({ t: 'k' }); return; }
    g.swings.push({ p: this, w: kn, t: kn ? kn.windup || 0 : 0 });
  }
  addUlt(n) { if (this.ultT <= 0) this.ult = Math.min(100, this.ult + n); }
  // fire the class ultimate (runs on whichever machine drives this fighter)
  ultimate() {
    const g = this.game, U = CLASSES[this.cls].ult; this.ult = 0;
    if (U.id === 'overdrive' || U.id === 'rail') { this.ultT = 6; this.ultK = U.id; if (U.id === 'overdrive') for (const s of this.slots) if (s && !s.w.melee) s.ammo = s.w.mag; }
    const x = Math.round(this.ctl.aimX), y = Math.round(this.ctl.aimY); let pts = null;
    if (U.id === 'storm') pts = g.bladeStorm(this);
    else if (U.id === 'strike') g.airStrike(this, x, y);
    g.ultFx(this, U.id, x, y, pts);
    if (this === g.me) { g.say(U.name, CLASSES[this.cls].name + ' ultimate'); g.ann.small = true; }
    if (g.role === 'host') Net.event(['u', this.idx, U.id, x, y, pts]);
    else if (g.role === 'client' && this === g.me) Net.send({ t: 'U', k: U.id, x, y, pts });
  }
  lungeTarget(R) {
    let best = null, bd = R; const g = this.game;
    for (const q of g.players) if (q !== this && q.alive && g.hostile(this, q)) { const d = Math.hypot(q.x - this.x, q.sy - this.sy); if (d < bd && Math.abs(angDiff(this.aim, Math.atan2(q.sy - this.sy, q.x - this.x))) < .55 && !g.world.ray(this.sx, this.sy, q.sx, q.sy)) { bd = d; best = q; } }
    return best;
  }

  // ---- pose shared by drawing and ragdolls (local space, facing right) ----
  pose() {
    const f = this.face, sp = this.vx * f, run = clamp(Math.abs(this.vx) / 260, 0, 1), cr = this.crouchT, land = this.landT / .18;
    const bob = this.onGround ? Math.abs(Math.sin(this.phase)) * 2.6 * run : 0, breathe = Math.sin(this.game.time * 2.2 + this.x) * .6 * (1 - run);
    const tuck = this.onGround ? 0 : clamp(.35 + this.jetLvl * .9, 0, 1); // knees pulled up in flight
    const lean = clamp(sp / 300, -1, 1) * (this.onGround ? .16 : .26) + cr * .12 + tuck * .1;
    const hip = [0, -(27 - cr * 11 - land * 5) - bob], ch = [hip[0] + Math.sin(lean) * 16, hip[1] - Math.cos(lean) * (16 - cr * 2.5) - breathe];
    const head = [ch[0] + Math.sin(lean) * 5 + 2 + cr * 2, ch[1] - 17 + cr * 1.2 + land * 1.5];
    const foot = k => {
      if (!this.onGround) { const fr = k ? [5 - sp * .022, hip[1] + 17 + clamp(this.vy * .006, -3, 5)] : [-6 - sp * .03, hip[1] + 22 + clamp(this.vy * .006, -3, 3)], tu = k ? [7 - sp * .01, hip[1] + 14] : [-1 - sp * .015, hip[1] + 18]; return [lerp(fr[0], tu[0], tuck), lerp(fr[1], tu[1], tuck)]; }
      const p = this.phase + (k ? 0 : Math.PI);
      return [lerp(k ? 6 : -6, Math.sin(p) * 13, run) + cr * (k ? 4 : -3), -Math.max(0, Math.cos(p)) * 9 * run];
    };
    const fA = foot(0), fB = foot(1);
    return { hip, ch, head, lean, fA, fB, kA: ik(hip[0] - 2, hip[1], fA[0], fA[1] - 3, 14.5, 14.5, -1), kB: ik(hip[0] + 2, hip[1], fB[0], fB[1] - 3, 14.5, 14.5, -1) };
  }

  // soft shadow on the ground below, and a ring at the feet: green for you, blue for allies, red for enemies
  drawShadow(c) {
    const W = this.game.world; if (!W || !W.groundBelow) return;
    const gy = W.groundBelow(this.x, this.y - 4, 260), d = gy - this.y, k = clamp(1 - d / 260, 0, 1); if (k <= 0) return;
    c.globalAlpha = .34 * k; c.fillStyle = '#05060c'; c.beginPath(); c.ellipse(this.x, gy - 1, 18 * (.55 + .45 * k), 5, 0, 0, TAU); c.fill();
    if (this.ring && d < 10) { c.globalAlpha = this.ring === RING.me ? .95 : .7; c.strokeStyle = this.ring; c.lineWidth = 2.6; c.beginPath(); c.ellipse(this.x, gy - 1, 22, 6.5, 0, 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
  }

  draw(c, sprite) {
    const p = this.pose(), f = this.face, gun = this.g, w = gun.w, t = this.game.time, H = HEROES[this.helm] || HEROES[0];
    const P = heroPal(this.color, H, this.hitT > 0 ? Math.round(this.hitT / .16 * 7) / 10 : 0);
    if (!sprite) this.drawShadow(c);
    if (H.tail) drawTail(c, this.scarf, H, P);
    c.save(); c.translate(this.x, this.y); c.scale(f, 1); c.lineCap = c.lineJoin = 'round';
    const q = { t, jet: this.jetLvl, air: !this.onGround };
    if (H.aura) drawAura(c, H, P, p, t, false);
    // weapon transform
    let a = f > 0 ? this.shotAng : Math.PI - this.shotAng; a = angDiff(0, a);
    const sh = [p.ch[0], this.sy - this.y + (p.ch[1] + lerp(36, 23, this.crouchT)) * .5 + 2];
    let dip = 0, pull = 0;
    if (this.reloadT > 0) { const k = 1 - this.reloadT / w.reload; dip = Math.sin(Math.min(1, k * 1.15) * Math.PI) * .42; pull = Math.sin(clamp((k - .15) / .6, 0, 1) * Math.PI); }
    if (this.swapT > 0) dip += this.swapT / .22 * .9;
    const swingK = 1 - this.meleeT / .22; // big melee weapons sweep from raised to low; everything else jabs
    if (this.meleeT > 0) { if (w.swing) dip = lerp(-w.swing, w.swing * .6, 1 - (1 - swingK) ** 2); else dip -= Math.sin(this.meleeT / .22 * Math.PI) * 1.3; }
    const wa = a + dip, ca = Math.cos(wa), sa = Math.sin(wa), bx = w.hold - this.back + (this.meleeT > 0 ? Math.sin(this.meleeT / .22 * Math.PI) * 14 : 0), by = 4 + (w.low || 0);
    const W = (x, y) => [sh[0] + ca * (bx + x) - sa * (by + y), sh[1] + sa * (bx + x) + ca * (by + y)];
    const hr = W(0, 3), hf0 = W(w.fore[0], w.fore[1] + 2), hf = [lerp(hf0[0], p.hip[0] + 6, pull), lerp(hf0[1], p.hip[1] - 2, pull)];
    // wings, then the back arm, the pack, legs and torso
    if (H.wings) { c.save(); c.translate(p.ch[0], p.ch[1]); c.rotate(p.lean); drawWings(c, H, P, q); c.restore(); }
    const e1 = ik(sh[0] - 1, sh[1], hf[0], hf[1], 11, 12, 1), ac = P[H.arm[1]]; limb(c, [sh[0] - 1, sh[1]], e1, hf, 6.4, ac, ac); if (H.joints) circ(c, e1[0], e1[1], 2.6, P.s); else if (H.plates !== false) plate(c, e1, hf, .34, .86, 7.4, 6.6, P.dk); drawHand(c, hf, H, P, true);
    c.save(); c.translate(p.ch[0], p.ch[1]); c.rotate(p.lean); drawPack(c, H, P); c.restore();
    const lw = H.legW || 8, lb = P[H.leg[1]], lf = P[H.leg[0]];
    limb(c, [p.hip[0] - 2, p.hip[1]], p.kA, [p.fA[0], p.fA[1] - 3], lw - .2, lb, lb); drawFoot(c, p.fA, H, P, true);
    limb(c, [p.hip[0] + 2, p.hip[1]], p.kB, [p.fB[0], p.fB[1] - 3], lw + .2, lf, lf); drawFoot(c, p.fB, H, P, false);
    if (H.joints) { circ(c, p.kA[0], p.kA[1], 3.4, INK); circ(c, p.kA[0], p.kA[1], 2.2, P.s); circ(c, p.kB[0], p.kB[1], 3.6, INK); circ(c, p.kB[0], p.kB[1], 2.4, P.mL); }
    else if (H.plates !== false) { // shin guards and knee pads
      plate(c, p.kA, [p.fA[0], p.fA[1] - 3], .22, .78, lw + 1.6, lw + .6, P.dk); plate(c, p.kB, [p.fB[0], p.fB[1] - 3], .22, .78, lw + 2, lw + 1, P.col, P.lt);
      for (const [k, f, bk] of [[p.kA, p.fA, 1], [p.kB, p.fB, 0]]) { const a = Math.atan2(f[1] - k[1], f[0] - k[0]); c.save(); c.translate(k[0], k[1]); c.rotate(a); rrPath(c, -3.2, -4.4, 6.6, 8.8, 2.4); inked(c, bk ? P.dk : P.lt, 1.8); c.restore(); }
    }
    c.save(); c.translate(p.ch[0], p.ch[1]); c.rotate(p.lean); c.scale(1.1, 1.05); drawTorso(c, H, P); c.restore();
    // head
    c.save(); c.translate(p.head[0], p.head[1] - 2 - HEAD_LIFT); c.rotate(clamp(a, -.7, .7) * .32 + p.lean * .4); // big chibi heads: the painted one from the fighter's art, or the drawn one while it loads
    if (!drawPaintedHead(c, this.helm, this.hitT > 0 ? this.hitT / .16 * .6 : 0)) { c.scale(HEAD_S, HEAD_S); drawHead(c, H, P, { t, look: a, blink: ((t + (this.idx || 0) * 1.37) % 3.7) < .12, hurt: this.hitT > .04, fire: this.lastFire < .12 && !w.melee, swing: this.meleeT > 0 }); }
    c.restore();
    if (H.scarf) { c.save(); c.translate(p.ch[0], p.ch[1]); c.rotate(p.lean); c.scale(1.1, 1.05); drawScarf(c, H, P); c.restore(); }
    // gun
    c.save(); c.translate(sh[0], sh[1]); c.rotate(wa); c.translate(bx, by); drawGun(c, w); c.restore();
    if (this.meleeT > 0 && w.slash && w.swing) { // the swing's trail, and the hammer's ground shock
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; const R = bx + (w.muz[0] || 50) * .92;
      c.strokeStyle = rgba(w.slash, .65 * (1 - swingK)); c.lineWidth = 4 + 16 * (1 - swingK); c.beginPath(); c.arc(sh[0], sh[1], R, Math.min(a - w.swing, wa), Math.max(a - w.swing, wa)); c.stroke();
      c.strokeStyle = rgba('#ffffff', .7 * (1 - swingK)); c.lineWidth = 2 + 4 * (1 - swingK); c.stroke();
      if (w.smash && swingK > .55) { const k = (swingK - .55) / .45; c.strokeStyle = rgba(w.slash, .7 * (1 - k)); c.lineWidth = 4; c.beginPath(); c.ellipse(sh[0] + R * .8, -2, 20 + w.smash * k, 6 + 14 * k, 0, 0, TAU); c.stroke(); }
      c.restore();
    } else if (this.meleeT > 0 && w.melee) { // knife: a short bright stab line
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = rgba('#ffffff', .8 * (1 - swingK)); c.lineWidth = 3; c.beginPath(); c.moveTo(sh[0] + ca * (bx + 20), sh[1] + sa * (bx + 20)); c.lineTo(sh[0] + ca * (bx + 58), sh[1] + sa * (bx + 58)); c.stroke(); c.restore();
    }
    // front arm
    const e2 = ik(sh[0] + 1, sh[1] + 1, hr[0], hr[1], 10, 11, 1), af = P[H.arm[0]]; limb(c, [sh[0] + 1, sh[1] + 1], e2, hr, 6.8, af, af); if (H.joints) { circ(c, e2[0], e2[1], 3, INK); circ(c, e2[0], e2[1], 1.9, P.s); } else if (H.plates !== false) plate(c, e2, hr, .32, .86, 8.4, 7.4, P.col, P.lt); drawHand(c, hr, H, P, false);
    drawShoulder(c, H, P, sh);
    if (H.aura) drawAura(c, H, P, p, t, true);
    c.restore();
    this._gw = { sh, wa, bx, by, head: p.head, lean: p.lean, ch: p.ch, a, fA: p.fA, fB: p.fB };
  }
  drawGlow(c) { // emissive parts, after lighting
    const q = this._gw; if (!q) return; const w = this.g.w, f = this.face, t = this.game.time, H = HEROES[this.helm] || HEROES[0];
    c.save(); c.translate(this.x, this.y); c.scale(f, 1);
    c.save(); c.translate(q.sh[0], q.sh[1]); c.rotate(q.wa); c.translate(q.bx, q.by); c.globalAlpha = .8; c.drawImage(w.glowSprite, -GUN_OX, -GUN_OY, GUN_W, GUN_H); if (w.tier > 2 && this.alive) drawTierFx(c, w, t); c.restore();
    if (H.glows && this.alive) for (const [fr, gx, gy, gw, gh, gc] of H.glows) { // eyes, cores, lava seams, fire crowns
      const col = gc[0] === '#' ? gc : heroPal(this.color, H)[gc]; c.save();
      if (fr === 'head') { c.translate(q.head[0], q.head[1] - 2 - HEAD_LIFT); c.rotate(clamp(q.a, -.7, .7) * .32 + q.lean * .4); c.scale(HEAD_S, HEAD_S); } else { c.translate(q.ch[0], q.ch[1]); c.rotate(q.lean); c.scale(1.1, 1.05); }
      c.globalAlpha = .55; c.drawImage(glowSprite(col), gx, gy, gw, gh); c.restore();
    }
    if (H.aura && this.alive) drawAuraGlow(c, H, q, t, this.onGround);
    if (this.jetLvl > .05) {
      const J = H.jet || ['#ff8a3c', '#fff0c0'], l = this.jetLvl * (20 + Math.sin(t * 70 + this.x) * 5 + rand(5));
      if (H.pack === 'jet') { // twin nozzles on the pack
        c.save(); c.translate(q.ch[0], q.ch[1]); c.rotate(q.lean); c.globalAlpha = .95;
        for (const [nx, ny] of JET_NOZ) { const k = 1 + Math.sin(t * 61 + nx) * .12; c.drawImage(glowSprite(J[0], 1), nx - 4.6, ny - 2, 9.2, l * 1.45 * k); c.drawImage(glowSprite(J[1], 1), nx - 2, ny - 1, 4, l * .8 * k); }
        c.globalAlpha = .5; c.drawImage(glowSprite(J[0]), -40, 4, 50, 50); c.restore();
      } else { // flames from the boots
        c.globalAlpha = .95;
        for (const [fx, fy] of [q.fA, q.fB]) { const k = 1 + Math.sin(t * 61 + fx) * .12; c.drawImage(glowSprite(J[0], 1), fx - 4.2, fy - 4 - l * .3, 8.4, l * 1.3 * k); c.drawImage(glowSprite(J[1], 1), fx - 1.8, fy - 3 - l * .15, 3.6, l * .7 * k); }
        c.globalAlpha = .45; c.drawImage(glowSprite(J[0]), (q.fA[0] + q.fB[0]) / 2 - 25, (q.fA[1] + q.fB[1]) / 2 - 14, 50, 46);
      }
      c.globalAlpha = 1;
    }
    if (this.ultT > 0 || this.ultOn) { const col = CLASSES[this.cls] ? CLASSES[this.cls].color : '#ffd23e'; c.globalAlpha = .55 + Math.sin(t * 18) * .15; c.drawImage(glowSprite(col), -40, -78, 80, 90); c.globalAlpha = .9; c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, -2, 26 + Math.sin(t * 9) * 3, 7, 0, 0, TAU); c.stroke(); }
    if (this.prot > 0) { c.globalAlpha = .25 + Math.sin(t * 14) * .08; c.strokeStyle = this.color; c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, -31, 27, 38, 0, 0, TAU); c.stroke(); }
    if (w.melee && this.alive) { // melee guard: a shimmer in front that blocks part of incoming fire
      const k = this.meleeT > 0 ? 1 : .22; c.globalAlpha = k * (.5 + Math.sin(t * 9) * .1); c.strokeStyle = w.slash || '#cfe8ff'; c.lineWidth = this.meleeT > 0 ? 4 : 2; c.beginPath(); c.arc(-2, -30, 34, -1.05, 1.05); c.stroke();
    }
    c.restore();
    if (this.charge > 0) { const m = this.muzzle(), k = this.charge / w.charge; c.globalAlpha = .9; const r = 5 + k * 20 + rand(4); c.drawImage(glowSprite('#7df9e0', 1), m.x - r, m.y - r, r * 2, r * 2); }
    c.globalAlpha = 1;
  }
}

// ---------- looks: shared drawing bits (the heroes themselves are in heroes.js) ----------
const INK = '#151826', HEAD_S = 1.3, HEAD_LIFT = 4; // chibi heads: drawn larger and a little higher than the body's neck point
const RING = { me: '#7dff5a', ally: '#4fb6ff', foe: '#ff4646' };
function path(c, pts) { c.beginPath(); for (let i = 0; i < pts.length; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]); c.closePath(); }
function rrPath(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
function rr(c, x, y, w, h, r, col) { c.fillStyle = col; rrPath(c, x, y, w, h, r); c.fill(); }
function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function limb(c, a, j, b, w, up, low) {
  c.strokeStyle = INK; c.lineWidth = w + 3.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(j[0], j[1]); c.lineTo(b[0], b[1]); c.stroke();
  c.lineWidth = w; c.strokeStyle = low; c.beginPath(); c.moveTo(j[0], j[1]); c.lineTo(b[0], b[1]); c.stroke();
  c.strokeStyle = up; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(j[0], j[1]); c.stroke();
}
function glove(c, p, P, back) { circ(c, p[0], p[1], 4.6, INK); circ(c, p[0], p[1], 3.2, back ? P.gloveD : P.glove); circ(c, p[0] - .8, p[1] - .9, 1, 'rgba(255,255,255,.35)'); }
function drawBootH(c, f, P, back) {
  rrPath(c, f[0] - 5.5, f[1] - 8, 14.5, 8.5, 3.4); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.fillStyle = back ? P.boot : P.bootL; c.fill();
  c.fillStyle = INK; c.fillRect(f[0] - 5, f[1] - 2.2, 13.5, 2.2); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(f[0] - 3.5, f[1] - 6.6, 6, 1.6);
}
// a painted head from js/heroart.js, eyes placed at HEAD_EYE in the head's frame; false until the image has loaded
const HEAD_EYE = [4, 3];
function drawPaintedHead(c, i, flash) {
  const D = typeof HERO_HEADS === 'object' && HERO_HEADS, im = D && D.img, r = D && D.rects[i]; if (!r || !im.complete || !im.naturalWidth) return false;
  const k = D.k, [sx, sy, sw, sh, ax, ay] = r;
  c.save(); c.translate(HEAD_EYE[0], HEAD_EYE[1]); c.scale(-1, 1); // the art looks out to its right; mirror it so it faces forward
  c.drawImage(im, sx, sy, sw, sh, -ax * k, -ay * k, sw * k, sh * k);
  if (flash > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, flash); c.drawImage(im, sx, sy, sw, sh, -ax * k, -ay * k, sw * k, sh * k); }
  c.restore(); return true;
}
function torsoPath(c) { c.beginPath(); c.moveTo(-8.5, -7.5); c.quadraticCurveTo(0, -11.5, 9, -8); c.quadraticCurveTo(13, 3, 8.5, 15.5); c.lineTo(-7.5, 15.5); c.quadraticCurveTo(-12.5, 3, -8.5, -7.5); c.closePath(); }
// a hero for menus and portraits: draws a fighter standing still at (x, y), scale s
function drawHeroCard(c, o) {
  const fake = drawHeroCard.g || (drawHeroCard.g = { time: 0, world: { W: 4000, theme: { rock: ['#000', '#000', '#000'] }, groundBelow: (x, y) => y + 4 }, fx: { puff() { }, k: 1 }, me: null, players: [] });
  fake.time = o.t || 0;
  let p = drawHeroCard.p;
  if (!p) { p = drawHeroCard.p = new Player(fake, {}); p.spawn(0, 0, ['warden']); p.aim = -.12; p.ctl.aimX = 100; p.ctl.aimY = -50; }
  p.color = o.color; p.helm = o.helm; p.tiers = o.tiers || null; p.alive = true; p.face = 1; p.onGround = true; p.ring = null; p.idx = 0;
  if (!p.slots[0] || p.slots[0].w.id !== o.gun || (p.slots[0].w.tier | 0) !== (o.tier | 0)) p.slots = [{ w: tierGun(o.gun, o.tier | 0), ammo: 1, reserve: 0 }, null];
  p.cur = 0; p.x = 0; p.y = 0; p.vx = 0; p.vy = 0; p.hitT = 0; p.meleeT = 0; p.reloadT = 0; p.swapT = 0; p.lastFire = 9; p.jetLvl = 0; p.prot = 0;
  if (o.fly) { p.onGround = false; p.jetLvl = 1; p.vx = 140; p.vy = -60; }
  p.aim = -.12 + Math.sin(fake.time * .8) * .06;
  if (o.dt) p.anim(o.dt);
  p.x = 0; p.y = 0; const s = o.s, L = 120, T = 135;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(5,6,12,.35)'; c.beginPath(); c.ellipse(o.x, o.y, 22 * s, 6 * s, 0, 0, TAU); c.fill();
  outlineSprite(c, o.x - L * s, o.y - T * s, 250 * s, 175 * s, a => { a.setTransform(s, 0, 0, s, L * s, T * s); p.draw(a, true); }, '#151826', 2.4 * s / 2.2, 1);
  c.translate(o.x, o.y); c.scale(s, s); c.globalCompositeOperation = 'lighter'; p.drawGlow(c); c.restore();
}
// ---------- fighter sprites: drawn alone, shaded for volume, then outlined so they never melt into the map ----------
const _spr = {};
function sprCanvas(k, w, h) { let c = _spr[k]; if (!c) c = _spr[k] = mkCanvas(w, h); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } return c; }
// paint(ctx) draws into a fresh w x h canvas; the result lands on target at (x, y) in target pixels
function outlineSprite(target, x, y, w, h, paint, col, r, q = 1) {
  w = Math.ceil(w); h = Math.ceil(h); if (w < 2 || h < 2) return;
  const A = sprCanvas('a', w, h), B = sprCanvas('b', w, h), a = A.getContext('2d'), b = B.getContext('2d');
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1; a.clearRect(0, 0, w + 2, h + 2);
  a.save(); paint(a); a.restore();
  a.setTransform(1, 0, 0, 1, 0, 0); a.globalAlpha = 1;
  if (q >= .7) { // rim light along the top-left edges
    b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, w + 2, h + 2); b.drawImage(A, 0, 0);
    b.globalCompositeOperation = 'source-in'; b.fillStyle = '#fff8e8'; b.fillRect(0, 0, w, h);
    b.globalCompositeOperation = 'destination-out'; const o = Math.max(1.5, r * .9); b.drawImage(A, o, o);
    a.globalCompositeOperation = 'source-atop'; a.globalAlpha = .38; a.drawImage(B, 0, 0); a.globalAlpha = 1;
  }
  // volume: light from above, shade towards the feet
  a.globalCompositeOperation = 'source-atop'; const lg = a.createLinearGradient(0, 0, 0, h); lg.addColorStop(0, 'rgba(255,255,255,.12)'); lg.addColorStop(.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(14,6,40,.32)'); a.fillStyle = lg; a.fillRect(0, 0, w, h);
  a.globalCompositeOperation = 'source-over';
  // outline: the silhouette, tinted, stamped around the fighter
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, w + 2, h + 2); b.drawImage(A, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = col; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'source-over';
  const n = q >= .7 ? 8 : 4;
  for (let i = 0; i < n; i++) { const ang = i / n * TAU + (n === 4 ? Math.PI / 4 : 0); target.drawImage(B, 0, 0, w, h, x + Math.cos(ang) * r, y + Math.sin(ang) * r, w, h); }
  target.drawImage(A, 0, 0, w, h, x, y, w, h);
}
// ---------- ragdoll: a handful of verlet points ----------
class Ragdoll {
  constructor(p, imp) {
    const q = p.pose(), f = p.face, W = a => ({ x: p.x + a[0] * f, y: p.y + a[1] });
    this.p = p; this.f = f; this.t = 6; this.color = p.color; this.gun = p.g.w; this.gx = p.x; this.gy = p.sy; this.gvx = p.vx + imp[0] * .6; this.gvy = p.vy - 160; this.ga = p.shotAng; this.gr = rand(-9, 9); this.helm = p.helm;
    const names = { head: q.head, ch: q.ch, hip: q.hip, kA: q.kA, fA: q.fA, kB: q.kB, fB: q.fB, eA: [q.ch[0] - 8, q.ch[1] + 8], hA: [q.ch[0] - 4, q.ch[1] + 17], eB: [q.ch[0] + 8, q.ch[1] + 8], hB: [q.ch[0] + 14, q.ch[1] + 14] };
    this.n = {}; this.list = [];
    for (const k in names) { const o = W(names[k]), up = k === 'head' || k === 'ch' ? 1 : .55; o.px = o.x - (p.vx + imp[0] * up + rand(-40, 40)) / 120; o.py = o.y - (p.vy + imp[1] * up - 60 + rand(-40, 40)) / 120; this.n[k] = o; this.list.push(o); }
    this.con = [['head', 'ch', 12], ['ch', 'hip', 15], ['hip', 'kA', 12], ['kA', 'fA', 12], ['hip', 'kB', 12], ['kB', 'fB', 12], ['ch', 'eA', 11], ['eA', 'hA', 11], ['ch', 'eB', 11], ['eB', 'hB', 11], ['head', 'hip', 26]].map(a => [this.n[a[0]], this.n[a[1]], a[2]]);
    this.scarf = p.scarf.map(s => ({ ...s }));
  }
  update(dt, W) {
    this.t -= dt;
    const solve = o => { if (W.solid(o.x, o.y)) { const nm = W.normal(o.x, o.y); for (let k = 0; k < 5 && W.solid(o.x, o.y); k++) { o.x += nm[0] * 2.5; o.y += nm[1] * 2.5; } o.px = lerp(o.px, o.x, .5); o.py = lerp(o.py, o.y, .7); } };
    for (const o of this.list) { const vx = (o.x - o.px) * .995, vy = (o.y - o.py) * .995; o.px = o.x; o.py = o.y; o.x += vx; o.y += vy + GRAV * dt * dt; solve(o); }
    for (let k = 0; k < 3; k++) for (const [a, b, L] of this.con) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, m = (d - L) / d * .5; a.x += dx * m; a.y += dy * m; b.x -= dx * m; b.y -= dy * m; }
    this.gvy += GRAV * dt; const nx = this.gx + this.gvx * dt, ny = this.gy + this.gvy * dt;
    if (W.solid(nx, ny + 4)) { this.gvy *= -.3; this.gvx *= .5; this.gr *= .3; } else { this.gx = nx; this.gy = ny; this.ga += this.gr * dt; }
    const H = HEROES[this.helm] || HEROES[0], T = TAILS[H.tail] || TAILS.scarf, a0 = T.at === 'hip' ? this.n.hip : T.at === 'head' ? this.n.head : this.n.ch;
    this.scarf[0].x = a0.x; this.scarf[0].y = a0.y - 3;
    for (let i = 1; i < 7; i++) { const s = this.scarf[i], q = this.scarf[i - 1]; s.y += 90 * dt; const dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy) || 1; if (d > 5.4) { s.x = q.x + dx / d * 5.4; s.y = q.y + dy / d * 5.4; } if (W.solid(s.x, s.y)) s.y -= 90 * dt; }
  }
  draw(c) {
    const n = this.n; if (!Number.isFinite(n.ch.x + n.ch.y + n.hip.x + n.head.x)) return;
    const P = k => [n[k].x, n[k].y], H = HEROES[this.helm] || HEROES[0], pal = heroPal(this.color, H); c.globalAlpha = clamp(this.t, 0, 1); c.lineCap = c.lineJoin = 'round';
    if (H.tail) drawTail(c, this.scarf, H, pal);
    const ab = pal[H.arm[1]], af = pal[H.arm[0]], lb = pal[H.leg[1]], lf = pal[H.leg[0]], tc = pal[H.tc || 'col'];
    limb(c, P('ch'), P('eA'), P('hA'), 6.4, ab, ab); drawHand(c, P('hA'), H, pal, true);
    limb(c, P('hip'), P('kA'), P('fA'), 7.2, lb, lb); limb(c, P('hip'), P('kB'), P('fB'), 7.6, lf, lf);
    c.strokeStyle = INK; c.lineWidth = 21; c.beginPath(); c.moveTo(n.ch.x, n.ch.y); c.lineTo(n.hip.x, n.hip.y); c.stroke(); c.strokeStyle = tc; c.lineWidth = 17.4; c.stroke();
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(lerp(n.ch.x, n.hip.x, .8), lerp(n.ch.y, n.hip.y, .8)); c.lineTo(lerp(n.ch.x, n.hip.x, .82) + 1, lerp(n.ch.y, n.hip.y, .82) + 1); c.stroke();
    limb(c, P('ch'), P('eB'), P('hB'), 6.8, af, af); drawHand(c, P('hB'), H, pal, false);
    const a = Math.atan2(n.head.y - n.ch.y, n.head.x - n.ch.x) + Math.PI / 2; c.save(); c.translate(n.head.x, n.head.y); c.rotate(a); c.scale(this.f, 1); if (!drawPaintedHead(c, this.helm, 0)) { c.scale(HEAD_S, HEAD_S); drawHead(c, H, pal, { dead: true }); } c.restore();
    c.globalAlpha = 1;
  }
}
