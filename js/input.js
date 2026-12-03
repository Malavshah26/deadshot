'use strict';
// ---------- keyboard + mouse, and twin-stick touch ----------
// aim assist strength, from the menu setting
const ASSIST = { on: { cone: .2, pull: .35, stick: .6, mcone: .045, bullet: .7 }, strong: { cone: .3, pull: .55, stick: .9, mcone: .08, bullet: 1 } };
function assistCfg() { return typeof opt !== 'undefined' ? ASSIST[opt.assist] || null : ASSIST.on; }
function assistTarget(g, p, x, y, a, cone, range) {
  let best = null, bd = cone;
  for (const q of g.players) {
    if (q === p || !q.alive || !g.hostile(p, q) || q.prot > 0 || g.hidden(p, q)) continue; const dx = q.sx - x, dy = q.sy - y, r = Math.hypot(dx, dy); if (r > range || r < 20) continue;
    const ta = Math.atan2(dy, dx), d = angDiff(a, ta), k = Math.abs(d) * (.6 + r / range * .4); // nearer targets win ties
    if (k < bd && g.world.los(x, y, q.sx, q.sy)) { bd = k; best = { q, d, a: ta }; }
  }
  return best;
}
const Input = {
  keys: new Set(), taps: [], mx: 0, my: 0, lmb: false, rmb: false, pressed: {}, touch: false, sticks: { L: null, R: null }, aimDir: { x: 1, y: 0 }, aimMag: 0, btns: [], hold: {}, adsToggle: false, on: false,
  init(el) {
    const K = this.keys;
    addEventListener('keydown', e => {
      if (!this.on || e.target.tagName === 'INPUT') return;
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed[e.code] = true; K.add(e.code);
    });
    addEventListener('keyup', e => K.delete(e.code));
    addEventListener('blur', () => { K.clear(); this.lmb = this.rmb = false; });
    el.addEventListener('mousemove', e => { this.mx = e.clientX; this.my = e.clientY; this.touch = false; });
    el.addEventListener('mousedown', e => { this.mx = e.clientX; this.my = e.clientY; if (e.button === 0) this.lmb = true; if (e.button === 2) this.rmb = true; if (e.button === 1) this.pressed.KeyF = true; if (e.button === 3 || e.button === 4) this.pressed.KeyQ = true; this.touch = false; e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
    addEventListener('mouseup', e => { if (e.button === 0) this.lmb = false; if (e.button === 2) this.rmb = false; });
    el.addEventListener('contextmenu', e => e.preventDefault());
    let wheelT = 0; // one swap per flick, even from trackpads that send dozens of wheel events
    el.addEventListener('wheel', e => { const now = performance.now(); if (this.on && Math.abs(e.deltaY) + Math.abs(e.deltaX) > 2 && now - wheelT > 260) { this.pressed.KeyQ = true; wheelT = now; } e.preventDefault(); }, { passive: false });
    const opt = { passive: false };
    el.addEventListener('touchstart', e => { this.touch = true; for (const t of e.changedTouches) this.down(t); e.preventDefault(); }, opt);
    el.addEventListener('touchmove', e => { for (const t of e.changedTouches) this.move(t); e.preventDefault(); }, opt);
    const up = e => { for (const t of e.changedTouches) this.up(t); e.preventDefault(); };
    el.addEventListener('touchend', up, opt); el.addEventListener('touchcancel', up, opt);
  },
  layout(w, h, me, near) { // touch buttons, in css px
    const r = clamp(Math.min(w, h) * .062, 22, 34), b = [];
    const add = (id, label, x, y, k = 1) => b.push({ id, label, x, y, r: r * k });
    add('nade', 'NADE', w - r * 7.4, h - r * 1.7); add('reload', 'LOAD', w - r * 7.8, h - r * 4.2, .9); add('swap', 'SWAP', w - r * 5.9, h - r * 6.1, .9); add('ads', 'SCOPE', w - r * 3.3, h - r * 7.1, .9); add('melee', 'HIT', w - r * 1.4, h - r * 7.6, .85);
    if (near) add('use', 'TAKE', w / 2, h - r * 3.2, 1.15);
    add('ult', 'ULT', w - r * 9.6, h - r * 6.4, 1.05);
    add('pause', 'II', w - r * 1.3, r * 1.3, .7);
    this.btns = b; this.stickR = r * 2.1; this.homeL = { x: r * 3.4, y: h - r * 3.4 }; this.homeR = { x: w - r * 3.5, y: h - r * 3.4 };
  },
  down(t) {
    const x = t.clientX, y = t.clientY;
    if (!this.on) return;
    for (const r of this.taps) if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) { this.pressed['t_' + r.id] = true; return; }
    for (const b of this.btns) if (Math.hypot(b.x - x, b.y - y) < b.r * 1.25) { this.hold[t.identifier] = b.id; if (b.id === 'ads') this.adsToggle = !this.adsToggle; else if (b.id !== 'nade') this.pressed['t_' + b.id] = true; return; }
    if (x < innerWidth * .45) { if (!this.sticks.L) this.sticks.L = { id: t.identifier, ox: x, oy: y, x, y }; } else if (!this.sticks.R) this.sticks.R = { id: t.identifier, ox: x, oy: y, x, y };
  },
  move(t) { for (const k of ['L', 'R']) { const s = this.sticks[k]; if (s && s.id === t.identifier) { s.x = t.clientX; s.y = t.clientY; const d = Math.hypot(s.x - s.ox, s.y - s.oy), m = this.stickR * 1.25; if (d > m) { s.ox = s.x - (s.x - s.ox) / d * m; s.oy = s.y - (s.y - s.oy) / d * m; } } } },
  up(t) { delete this.hold[t.identifier]; for (const k of ['L', 'R']) if (this.sticks[k] && this.sticks[k].id === t.identifier) this.sticks[k] = null; },
  take(c) { const v = this.pressed[c]; this.pressed[c] = false; return v; },
  clear() { this.keys.clear(); for (const k in this.pressed) this.pressed[k] = false; this.lmb = this.rmb = false; this.sticks.L = this.sticks.R = null; this.hold = {}; this.adsToggle = false; },

  apply(g, v) {
    const p = g.me; if (!p) return; const c = p.ctl, K = this.keys;
    if (this.touch) {
      const L = this.sticks.L, R = this.sticks.R, S = this.stickR || 60;
      const lx = L ? clamp((L.x - L.ox) / S, -1, 1) : 0, ly = L ? clamp((L.y - L.oy) / S, -1, 1) : 0;
      c.mx = Math.abs(lx) > .18 ? lx : 0; c.jet = ly < -.38; c.down = ly > .62;
      let mag = 0;
      if (R) { const dx = (R.x - R.ox) / S, dy = (R.y - R.oy) / S; mag = Math.hypot(dx, dy); if (mag > .16) this.aimDir = { x: dx / mag, y: dy / mag }; }
      else if (c.mx && !R) { if (this.aimIdle > .6) this.aimDir = { x: Math.sign(c.mx), y: 0 }; this.aimIdle = (this.aimIdle || 0) + .016; }
      if (R) this.aimIdle = 0;
      let a = Math.atan2(this.aimDir.y, this.aimDir.x);
      const as = assistCfg();
      if (R && as) { // aim assist: pull towards the nearest enemy in a small cone, and stay on them as they move
        const t = assistTarget(g, p, p.sx, p.sy, a, as.cone, 950);
        if (t) { a += t.d * as.pull; if (this.lockOn === t.q && this.lockA != null) a += angDiff(this.lockA, t.a) * as.stick; this.lockOn = t.q; this.lockA = t.a; } else this.lockOn = null;
        this.aimDir = { x: Math.cos(a), y: Math.sin(a) };
      } else this.lockOn = null;
      const reach = 180 + Math.min(1, mag) * 260; c.aimX = p.sx + Math.cos(a) * reach; c.aimY = p.sy + Math.sin(a) * reach;
      c.fire = mag > .62; c.ads = this.adsToggle; c.nade = Object.values(this.hold).includes('nade');
      if (this.take('t_reload')) c.reload = true; if (this.take('t_ult')) c.ult = true; if (this.take('t_swap')) c.swap = true; if (this.take('t_melee')) c.melee = true; if (this.take('t_use')) c.use = true;
      if (this.take('t_slot0') && p.cur !== 0) c.swap = true; if (this.take('t_slot1') && p.cur !== 1) c.swap = true;
      return;
    }
    c.mx = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0);
    c.jet = K.has('KeyW') || K.has('Space') || K.has('ArrowUp'); c.down = K.has('KeyS') || K.has('ArrowDown');
    if (v) { const s = v.h / innerHeight; c.aimX = v.l + this.mx * s; c.aimY = v.t + this.my * s; }
    c.fire = this.lmb; c.ads = this.rmb; c.nade = K.has('KeyG');
    if (this.take('KeyR')) c.reload = true; if (this.take('KeyX')) c.ult = true; if (this.take('KeyQ')) c.swap = true; if (this.take('KeyF')) c.melee = true; if (this.take('KeyE')) c.use = true;
    if (this.take('Digit1') && p.cur !== 0) c.swap = true; if (this.take('Digit2') && p.cur !== 1) c.swap = true;
  },
};
