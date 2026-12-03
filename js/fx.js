'use strict';
// ---------- particles, lights, tracers ----------
class FX {
  constructor(game) { this.g = game; this.clear(); this.shake = 0; this.k = 1; }
  clear() { this.sparks = []; this.puffs = []; this.debris = []; this.lights = []; this.trails = []; this.beams = []; this.rings = []; this.texts = []; this.motes = null; }
  addShake(v, x, y) {
    if (x !== undefined) { const d = Math.hypot(x - this.g.cam.x, y - this.g.cam.y); v *= clamp(1.2 - d / 1000, 0, 1); }
    this.shake = Math.min(26, this.shake + v);
  }
  light(x, y, r, color, life, a = 1) { if (this.lights.length < 60) this.lights.push({ x, y, r, color, t: life, life, a }); }
  spark(x, y, ang, spread, n, color, sp = 420, life = .32, grav = 700) {
    n = Math.ceil(n * this.k);
    for (let i = 0; i < n && this.sparks.length < 700; i++) {
      const a = ang + rand(-spread, spread), s = sp * rand(.25, 1);
      this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: life * rand(.5, 1), life, color, grav, w: rand(1, 2.2) });
    }
  }
  puff(o) { if (this.puffs.length < 420) this.puffs.push(Object.assign({ vx: 0, vy: 0, r: 10, grow: 30, life: .6, t: o.life || .6, color: '#8a8f9c', a: .4, add: false, drag: 2, rise: 0 }, o)); }
  smoke(x, y, n, o = {}) { n = Math.ceil(n * this.k); for (let i = 0; i < n; i++) this.puff({ x: x + rand(-6, 6), y: y + rand(-6, 6), vx: rand(-40, 40), vy: rand(-50, 10), r: rand(6, 14), grow: rand(18, 46), life: rand(.5, 1.1), color: '#6f6a74', a: .32, rise: 40, ...o }); }
  chunk(x, y, vx, vy, color, size, life = 2, shell = false) { if (this.debris.length < 160) this.debris.push({ x, y, vx, vy, color, s: size, t: life, r: rand(TAU), vr: rand(-16, 16), shell, rest: false }); }
  ring(x, y, r, color, life = .35, w = 5) { this.rings.push({ x, y, r, color, t: life, life, w }); }
  text(x, y, str, color, big) { if (this.texts.length < 40) this.texts.push({ x: x + rand(-8, 8), y, str, color, big, t: .9, vy: -70 }); }

  muzzle(p, w, x, y, a) {
    const big = w.pellets || w.big || w.rocket;
    this.light(x, y, big ? 270 : 180, w.tracer, .075, 1);
    this.puffs.push({ x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6, vx: p.vx, vy: p.vy, r: big ? 24 : 15, grow: 60, life: .06, t: .06, color: w.tracer, a: 1, add: true, drag: 0, rise: 0, flash: a, len: big ? 2.6 : 2 });
    this.spark(x, y, a, .35, big ? 9 : 3, w.tracer, 520, .14, 200);
    this.puff({ x, y, vx: Math.cos(a) * 60 + p.vx * .3, vy: Math.sin(a) * 60, r: 5, grow: 34, life: .45, color: '#b5b0ac', a: .16, rise: 30 });
    if (!w.rocket && !w.beam) this.chunk(x - Math.cos(a) * (w.muz[0] - 4), y - Math.sin(a) * (w.muz[0] - 4) - 3, -Math.cos(a) * 70 - p.face * rand(40, 90) + p.vx, -rand(150, 240), w.pellets ? '#c8422f' : '#d9a441', w.pellets || w.big ? 4 : 2.8, 1.6, true);
  }
  impact(x, y, nx, ny, w, metal) {
    const a = Math.atan2(ny, nx), th = this.g.world.theme;
    this.spark(x, y, a, 1.1, metal ? 8 : 4, metal ? '#ffd9a0' : w.tracer, 420, .28);
    this.puff({ x: x + nx * 4, y: y + ny * 4, vx: nx * 70, vy: ny * 70, r: 5, grow: 42, life: .5, color: metal ? '#9aa0ac' : th.rock[2], a: .36 });
    if (!metal) for (let i = 0; i < 2; i++) this.chunk(x, y, nx * 120 + rand(-90, 90), ny * 120 + rand(-120, 20), th.rock[1], rand(1.5, 3.4), .9);
    this.light(x, y, 60, w.tracer, .06, .7);
    this.g.world.mark(x - nx * 3, y - ny * 3, rand(4, 7), .55);
    Sfx.impact(x, y, metal);
  }
  blood(x, y, a, color, n) { // suit coolant spray, tinted per fighter
    this.spark(x, y, a, .5, n, color, 480, .4, 900); this.spark(x, y, a + Math.PI, .8, n * .4, '#ffffff', 260, .2, 300);
    this.puff({ x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, r: 6, grow: 50, life: .35, color, a: .45 });
  }
  boom(x, y, R) {
    const th = this.g.world.theme;
    this.light(x, y, R * 4.2, '#ffb45c', .4, 1.2); this.light(x, y, R * 2, '#fff2cc', .12, 1);
    this.ring(x, y, R * 1.25, '#ffdca0', .32, 7);
    const n = Math.ceil(16 * this.k);
    for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(30, 330); this.puff({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rand(14, 30), grow: 70, life: rand(.22, .5), color: pick(['#ff7a2e', '#ffb347', '#ffe3a0', '#ff5126']), a: .95, add: true, drag: 5, rise: 60 }); }
    for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(20, 240); this.puff({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, r: rand(14, 34), grow: 54, life: rand(.8, 1.9), color: pick(['#2e2a31', '#453d42', '#5d5350']), a: .5, drag: 3, rise: 70 }); }
    this.spark(x, y, 0, Math.PI, 34, '#ffc266', 900, .6, 900);
    for (let i = 0; i < 12 * this.k; i++) { const a = rand(TAU), s = rand(120, 520); this.chunk(x, y, Math.cos(a) * s, Math.sin(a) * s - 160, pick(th.rock), rand(2, 6), 2.2); }
    this.g.world.mark(x, y, R * .55, .6); this.addShake(22, x, y); this.g.shock(x, y, R * 2.2); Sfx.boom(x, y);
  }

  update(dt) {
    const w = this.g.world;
    this.shake = Math.max(0, this.shake - (this.shake * 7 + 3) * dt);
    const cull = (a, f) => { let j = 0; for (let i = 0; i < a.length; i++) { const o = a[i]; o.t -= dt; if (o.t > 0 && f(o) !== false) a[j++] = o; } a.length = j; };
    cull(this.sparks, s => {
      s.vy += s.grav * dt; const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt;
      if (w.solid(nx, ny)) { const n = w.normal(nx, ny), d = s.vx * n[0] + s.vy * n[1]; s.vx = (s.vx - 2 * d * n[0]) * .45; s.vy = (s.vy - 2 * d * n[1]) * .45; } else { s.x = nx; s.y = ny; }
    });
    cull(this.puffs, p => { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k - p.rise * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt; });
    cull(this.debris, d => {
      if (d.rest) return;
      d.vy += 1200 * dt; const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt;
      if (w.solid(nx, ny)) { const n = w.normal(nx, ny), q = d.vx * n[0] + d.vy * n[1]; d.vx = (d.vx - 1.5 * q * n[0]) * .6; d.vy = (d.vy - 1.5 * q * n[1]) * .6; d.vr *= .5; if (Math.hypot(d.vx, d.vy) < 40) d.rest = true; } else { d.x = nx; d.y = ny; d.r += d.vr * dt; }
    });
    const none = () => true;
    cull(this.lights, none); cull(this.trails, none); cull(this.beams, none); cull(this.rings, none);
    cull(this.texts, t => { t.y += t.vy * dt; t.vy *= Math.exp(-3 * dt); });
  }

  drawSolid(c, v) { // lit layer
    for (const d of this.debris) { if (d.x < v.l || d.x > v.r || d.y < v.t || d.y > v.b) continue; c.save(); c.translate(d.x, d.y); c.rotate(d.r); c.globalAlpha = Math.min(1, d.t * 3); c.fillStyle = d.color; d.shell ? c.fillRect(-d.s, -d.s * .4, d.s * 2, d.s * .8) : c.fillRect(-d.s, -d.s * .8, d.s * 2, d.s * 1.6); c.restore(); }
    for (const p of this.puffs) { if (p.add || p.x < v.l - 80 || p.x > v.r + 80) continue; c.globalAlpha = p.a * Math.min(1, p.t / p.life * 1.4); c.drawImage(glowSprite(p.color, 1), p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }
    c.globalAlpha = 1;
  }
  drawGlow(c, v) { // additive layer
    for (const p of this.puffs) {
      if (!p.add || p.x < v.l - 80 || p.x > v.r + 80) continue;
      c.globalAlpha = p.a * Math.min(1, p.t / p.life * 1.2);
      if (p.flash !== undefined) { c.save(); c.translate(p.x, p.y); c.rotate(p.flash); c.drawImage(glowSprite(p.color, 1), -p.r * .6, -p.r * .55, p.r * 1.2 * p.len, p.r * 1.1); c.drawImage(glowSprite('#ffffff', 1), -p.r * .4, -p.r * .25, p.r * p.len, p.r * .5); c.restore(); }
      else c.drawImage(glowSprite(p.color), p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    c.globalAlpha = 1; c.lineCap = 'round';
    for (const t of this.trails) { const a = t.t / t.life; c.globalAlpha = a * t.a; c.strokeStyle = t.color; c.lineWidth = t.w * (.4 + a * .6); c.beginPath(); c.moveTo(t.x0, t.y0); c.lineTo(t.x1, t.y1); c.stroke(); }
    for (const b of this.beams) {
      const a = b.t / b.life; c.globalAlpha = a; c.strokeStyle = b.color; c.lineWidth = 11 * a; c.beginPath(); c.moveTo(b.x0, b.y0); c.lineTo(b.x1, b.y1); c.stroke();
      c.strokeStyle = '#ffffff'; c.lineWidth = 4 * a; c.stroke();
      const L = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), n = Math.max(2, L / 28 | 0); c.lineWidth = 1.6; c.strokeStyle = b.color; c.beginPath(); c.moveTo(b.x0, b.y0);
      for (let i = 1; i < n; i++) c.lineTo(lerp(b.x0, b.x1, i / n) + rand(-9, 9), lerp(b.y0, b.y1, i / n) + rand(-9, 9)); c.lineTo(b.x1, b.y1); c.stroke();
    }
    // sparks: one stroke per colour / fade level / width instead of one per spark
    const bk = this.bk || (this.bk = new Map()); for (const l of bk.values()) l.length = 0;
    for (const s of this.sparks) { if (s.x < v.l || s.x > v.r || s.y < v.t || s.y > v.b) continue; const k = s.color + '|' + Math.min(4, Math.ceil(s.t / s.life * 6.4)) + '|' + Math.round(s.w * 2); let l = bk.get(k); if (!l) bk.set(k, l = []); l.push(s); }
    for (const [k, l] of bk) { if (!l.length) continue; const [col, a, w] = k.split('|'); c.globalAlpha = a / 4; c.strokeStyle = col; c.lineWidth = w / 2; c.beginPath(); for (const s of l) { c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * .018, s.y - s.vy * .018); } c.stroke(); }
    if (bk.size > 64) bk.clear();
    for (const r of this.rings) { const k = 1 - r.t / r.life; c.globalAlpha = 1 - k; c.strokeStyle = r.color; c.lineWidth = r.w * (1 - k) + .5; c.beginPath(); c.arc(r.x, r.y, r.r * (1 - Math.pow(1 - k, 3)), 0, TAU); c.stroke(); }
    c.globalAlpha = 1;
  }
}
