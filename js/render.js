'use strict';
// ---------- scene painter (canvas 2D) + post-processing (WebGL2) ----------
const QUALITY = {
  low: { name: 'Low', maxH: 540, light: true, post: false, k: .45, motes: 24 },
  medium: { name: 'Medium', maxH: 720, light: true, post: true, k: .7, motes: 40 },
  high: { name: 'High', maxH: 900, light: true, post: true, k: 1, motes: 70 },
};

class Renderer {
  constructor(out) {
    this.out = out; this.scene = mkCanvas(2, 2); this.c = this.scene.getContext('2d', { alpha: false, desynchronized: true }); this.lm = mkCanvas(2, 2); this.lc = this.lm.getContext('2d', { alpha: false });
    this.q = QUALITY.high; this.post = null; this.flat = null;
    const gl = out.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, desynchronized: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (gl) { try { this.post = new Post(gl); } catch (e) { console.warn('post-processing off:', e.message); this.flat = null; } }
    if (!this.post) { if (gl) { const n = out.cloneNode(); out.replaceWith(n); this.out = out = n; } this.flat = out.getContext('2d'); } // plain 2D fallback
    this.resize();
  }
  setQuality(k) { this.q = QUALITY[k] || QUALITY.high; this.dyn = 1; this.resize(); }
  // dyn: dynamic resolution (lowered when frames run late); menuK: the scene behind menus is drawn smaller, it is mostly covered
  setScale(d) { d = clamp(d, .5, 1); if (Math.abs(d - this.dyn) > .01) { this.dyn = d; this.resize(); } }
  setMenu(on) { const k = on ? .7 : 1; if (k !== this.menuK) { this.menuK = k; this.resize(); } }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), s = Math.min(dpr, this.q.maxH / h) * (this.dyn || 1) * (this.menuK || 1);
    this.w = Math.round(w * s); this.h = Math.round(h * s);
    this.out.width = this.scene.width = this.w; this.out.height = this.scene.height = this.h;
    this.lm.width = Math.ceil(this.w / 5); this.lm.height = Math.ceil(this.h / 5);
    Game.prototype.aspect = w / h;
    Game.prototype.baseView = h > w ? 900 : h < 520 ? 520 : 640;
  }

  draw(g, dt) {
    const c = this.c, W = g.world, th = W.theme, z = this.h / g.viewH, t = g.time, sh = g.fx.shake;
    g.fx.k = this.q.k;
    const cx = g.cam.x + g.cam.kx + (sh ? Math.sin(t * 91) * sh * .55 : 0), cy = g.cam.y + g.cam.ky + (sh ? Math.cos(t * 83) * sh * .55 : 0);
    const vw = this.w / z, vh = this.h / z, v = { l: cx - vw / 2, r: cx + vw / 2, t: cy - vh / 2, b: cy + vh / 2, w: vw, h: vh, z };
    this.v = v;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    // ---- sky + parallax ----
    const sk = Math.max(this.w / 960, this.h / 540); c.drawImage(W.sky, (this.w - 960 * sk) / 2, (this.h - 540 * sk) / 2, 960 * sk, 540 * sk);
    for (const L of W.layers) {
      const s = z * 1.15, lw = L.LW * s, y = this.h * .5 + ((1000 - cy) * L.par - L.LH + 330) * s; let x = -((cx * L.par * s) % lw); if (x > 0) x -= lw;
      for (; x < this.w; x += lw) c.drawImage(L.c, x, y, lw + 1, L.LH * s);
      if (y + L.LH * s < this.h) { c.fillStyle = L.foot; c.fillRect(0, y + L.LH * s - 1, this.w, this.h); }
    }
    c.setTransform(z, 0, 0, z, -v.l * z, -v.t * z);
    // ---- world back wall ----
    const bl = Math.max(0, v.l), bt = Math.max(0, v.t), bw = Math.min(W.W, v.r) - bl, bh = Math.min(W.H, v.b) - bt;
    if (bw > 0 && bh > 0) c.drawImage(W.back, bl / 2, bt / 2, bw / 2, bh / 2, bl, bt, bw, bh);
    // ---- props ----
    for (const k of g.pickups) this.pickup(c, k, t, g);
    for (const b of g.barrels) this.barrel(c, b);
    const me = g.me, seen = p => p.alive && p.x > v.l - 80 && p.x < v.r + 80 && p.y > v.t - 40 && p.y < v.b + 100 && !g.hidden(me, p);
    for (const n of g.grenades) { c.save(); c.translate(n.x, n.y); c.rotate(n.r); c.fillStyle = '#10131c'; c.beginPath(); c.arc(0, 0, 6.5, 0, TAU); c.fill(); c.fillStyle = '#5c6b4e'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); c.fillStyle = '#2b3242'; c.fillRect(-2, -9, 4, 4); c.restore(); }
    for (const r of g.rockets) { if (r.wait > 0) continue; if (r.w && r.w.lob) { c.save(); c.translate(r.x, r.y); c.rotate(r.a); c.fillStyle = '#10131c'; c.beginPath(); c.ellipse(0, 0, 8, 6, 0, 0, TAU); c.fill(); c.fillStyle = '#7a8a5a'; c.beginPath(); c.ellipse(0, 0, 6.2, 4.4, 0, 0, TAU); c.fill(); c.fillStyle = '#ffcf5c'; c.fillRect(-1, -4.4, 2, 8.8); c.restore(); continue; } if (r.w && r.w.orb) { const t = g.time * 9, R = 13 + Math.sin(t) * 1.5; c.save(); c.translate(r.x, r.y); c.fillStyle = rgba(r.w.tracer, .35); c.beginPath(); c.arc(0, 0, R + 6, 0, TAU); c.fill(); c.fillStyle = r.w.tracer; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.fillStyle = '#f4ffe9'; c.beginPath(); c.arc(0, 0, R * .5, 0, TAU); c.fill(); c.restore(); continue; } c.save(); c.translate(r.x, r.y); c.rotate(r.a); c.fillStyle = '#10131c'; c.fillRect(-11, -4.5, 22, 9); c.fillStyle = '#d4c7b0'; c.fillRect(-9, -3, 14, 6); c.fillStyle = '#e8552f'; path(c, [[5, -3.5], [13, 0], [5, 3.5]]); c.fill(); c.fillRect(-11, -6, 4, 12); c.restore(); }
    // ---- terrain in front ----
    W.drawTiles(c, v.l, v.t, v.r, v.b);
    c.fillStyle = th.deep; if (v.b > W.H) c.fillRect(v.l, W.H - 1, vw, v.b - W.H + 2); if (v.l < 0) c.fillRect(v.l, v.t, -v.l, vh); if (v.r > W.W) c.fillRect(W.W, v.t, v.r - W.W, vh);
    g.fx.drawSolid(c, v);
    // ---- light map ----
    this.lights(g, v, th);
    // ---- fighters, pads and bushes: drawn after the light map so their colours stay bright ----
    c.setTransform(z, 0, 0, z, -v.l * z, -v.t * z);
    for (const pd of W.pads || []) if (pd.x > v.l - 60 && pd.x < v.r + 60) this.pad(c, pd, th);
    if (g.flags) for (const f of g.flags) this.flag(c, f, t, g);
    for (const r of g.ragdolls) r.draw(c);
    for (const p of g.players) p.ring = !me || g.attract ? null : p === me ? RING.me : g.hostile(me, p) ? RING.foe : RING.ally;
    for (const p of g.players) if (seen(p) && p !== me) this.fighter(c, p, v, z);
    if (me && seen(me)) this.fighter(c, me, v, z);
    c.setTransform(z, 0, 0, z, -v.l * z, -v.t * z);
    for (const b of W.bushes || []) this.bush(c, b, t, v, me && me.alive && me.bush === b);
    // ---- emissive ----
    c.setTransform(z, 0, 0, z, -v.l * z, -v.t * z); c.globalCompositeOperation = 'lighter';
    for (const l of W.lamps) if (l.x > v.l - 90 && l.x < v.r + 90) {
      if (th.torch) { const fl = Math.sin(t * 13 + l.x) * .5 + Math.sin(t * 7.3 + l.y) * .5; c.globalAlpha = .55 + fl * .12; c.drawImage(glowSprite(th.lamp), l.x - 60, l.y - 70, 120, 120); c.globalAlpha = .95; c.drawImage(glowSprite('#ff7a2a', 1), l.x - 8, l.y - 22 - fl * 3, 16, 26 + fl * 4); c.drawImage(glowSprite('#fff0b0', 1), l.x - 4, l.y - 12 - fl * 2, 8, 14); continue; }
      c.globalAlpha = .5 + Math.sin(t * 3 + l.x) * .05; c.drawImage(glowSprite(th.lamp), l.x - 46, l.y - 40, 92, 92); c.globalAlpha = .9; c.drawImage(glowSprite('#ffffff', 1), l.x - 11, l.y - 5, 22, 16); }
    c.globalAlpha = 1;
    for (const p of g.players) if (seen(p)) p.drawGlow(c);
    for (const pd of W.pads || []) if (pd.x > v.l - 60 && pd.x < v.r + 60) for (let i = 0; i < 3; i++) { const ph = (t * 1.3 + i / 3) % 1, y = pd.y - 26 - ph * 46 - (pd.t > 0 ? 20 : 0); c.globalAlpha = Math.sin(ph * Math.PI) * (pd.t > 0 ? 1 : .55); c.strokeStyle = th.trim; c.lineWidth = 3.4; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(pd.x - 11, y + 7); c.lineTo(pd.x, y); c.lineTo(pd.x + 11, y + 7); c.stroke(); }
    c.globalAlpha = 1;
    for (const n of g.grenades) { const bl2 = Math.sin(n.t * n.t * 14) > 0 ? 1 : .25; c.globalAlpha = bl2; c.drawImage(glowSprite('#ff5a3c', 1), n.x - 10, n.y - 10, 20, 20); }
    c.globalAlpha = 1;
    for (const k of g.pickups) if (k.on) { const col = k.kind === 'gun' ? '#ffd9a0' : k.kind === 'med' ? '#7dff9a' : k.kind === 'shield' ? '#6cc8ff' : '#ffb45c'; c.globalAlpha = .3 + Math.sin(t * 3 + k.x) * .08; c.drawImage(glowSprite(col), k.x - 34, k.y - 54, 68, 68); }
    c.globalAlpha = 1;
    g.fx.drawGlow(c, v); this.motes(c, g, v, th, dt);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (g.zone) this.zone(c, g, v, t);
    this.aimHelp(c, g);
    // ---- output ----
    if (this.post && this.q.post) this.post.render(this.scene, this.w, this.h, g, v, th);
    else if (this.post) this.post.render(this.scene, this.w, this.h, g, v, th, true);
    else if (this.flat) this.flat.drawImage(this.scene, 0, 0);
  }

  lights(g, v, th) {
    const l = this.lc, W = this.lm.width, H = this.lm.height, s = W / v.w;
    l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1;
    l.fillStyle = `rgb(${th.ambient.map(a => a * 255 | 0).join(',')})`; l.fillRect(0, 0, W, H);
    l.setTransform(s, 0, 0, s, -v.l * s, -v.t * s); l.globalCompositeOperation = 'lighter';
    const put = (x, y, r, col, a) => { if (x + r < v.l || x - r > v.r || y + r < v.t || y - r > v.b) return; l.globalAlpha = Math.min(1, a); l.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2); };
    for (const q of g.world.lamps) put(q.x, q.y + 20, q.r, th.lamp, .55);
    for (const q of g.fx.lights) put(q.x, q.y, q.r, q.color, q.a * q.t / q.life);
    for (const p of g.players) if (p.alive && !g.hidden(g.me, p)) { put(p.x, p.y - 30, 110, p === g.me ? '#ffffff' : p.color, p === g.me ? .5 : .4); if (p.jetLvl > .05) put(p.x - p.face * 10, p.y - 8, 150, '#ff9a4d', .6 * p.jetLvl); }
    for (const r of g.rockets) if (!(r.wait > 0)) put(r.x, r.y, r.w && r.w.orb ? 300 : 190, r.w && r.w.orb ? r.w.tracer : '#ff9a4d', .9);
    for (const b of g.bullets) put(b.x, b.y, 46, b.w.tracer, .4);
    const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(this.lm, 0, 0, this.w, this.h); c.globalCompositeOperation = 'source-over';
  }

  pickup(c, k, t, g) {
    if (k.x < this.v.l - 60 || k.x > this.v.r + 60) return;
    if (k.pad) { c.fillStyle = '#10131c'; c.fillRect(k.x - 22, k.y - 5, 44, 6); c.fillStyle = '#4a5468'; c.fillRect(k.x - 20, k.y - 4, 40, 3); c.fillStyle = k.on ? g.world.theme.trim : '#222835'; c.fillRect(k.x - 13, k.y - 4, 26, 2); }
    if (!k.on) return;
    const y = k.y - 24 + Math.sin(t * 2.4 + k.x) * 4;
    if (k.kind === 'gun') { const w = WEAPONS[k.id]; c.save(); c.translate(k.x - (w.muz[0] - 16) / 2, y + 2); c.rotate(-.14); drawGun(c, w); c.restore(); return; }
    c.save(); c.translate(k.x, y);
    const col = k.kind === 'med' ? '#3fbf6a' : k.kind === 'shield' ? '#3f95e0' : '#8a7a4e';
    rr(c, -13, -12, 26, 24, 5, '#10131c'); rr(c, -11.5, -10.5, 23, 21, 4, mix(col, '#10131c', .25)); rr(c, -11.5, -10.5, 23, 9, 4, col);
    c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 2.4;
    if (k.kind === 'med') { c.fillRect(-2, -7, 4, 14); c.fillRect(-7, -2, 14, 4); }
    else if (k.kind === 'shield') { path(c, [[0, -8], [7, -5], [6, 3], [0, 8], [-6, 3], [-7, -5]]); c.stroke(); }
    else { c.beginPath(); c.arc(0, 1.5, 5.5, 0, TAU); c.fill(); c.fillRect(-2, -8, 4, 4); }
    c.restore();
  }
  // a fighter: shadow on the map, then the outlined, shaded sprite
  fighter(c, p, v, z) {
    c.setTransform(z, 0, 0, z, -v.l * z, -v.t * z); p.drawShadow(c);
    const L = 125, T = 138, col = p.ring || (p.game.attract ? '#151826' : RING.foe);
    c.setTransform(1, 0, 0, 1, 0, 0);
    outlineSprite(c, Math.floor((p.x - L - v.l) * z), Math.floor((p.y - T - v.t) * z), 250 * z, 182 * z, a => { a.setTransform(z, 0, 0, z, (L - p.x) * z + ((p.x - L - v.l) * z - Math.floor((p.x - L - v.l) * z)), (T - p.y) * z + ((p.y - T - v.t) * z - Math.floor((p.y - T - v.t) * z))); p.draw(a, true); }, col, Math.max(1.6, 1.7 * z), this.q.k);
  }
  // a team flag: base plate at home, a waving cloth on a pole (on the carrier's back when taken)
  flag(c, f, t, g) {
    const col = TEAM_COL[f.team], v = this.v; if (f.hx > v.l - 80 && f.hx < v.r + 80) { // the base
      c.fillStyle = '#10131c'; c.beginPath(); c.ellipse(f.hx, f.hy - 2, 40, 9, 0, 0, TAU); c.fill(); c.fillStyle = mix(col, '#10131c', .45); c.beginPath(); c.ellipse(f.hx, f.hy - 4, 36, 7, 0, 0, TAU); c.fill();
      c.strokeStyle = col; c.lineWidth = 3; c.globalAlpha = f.home ? .9 : .4 + Math.sin(t * 8) * .3; c.beginPath(); c.ellipse(f.hx, f.hy - 4, 30 + Math.sin(t * 3) * 2, 5.5, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
    }
    if (f.x < v.l - 80 || f.x > v.r + 80) return;
    const x = f.x, y = f.y - (f.carrier ? 0 : 2), H = f.carrier ? 46 : 64;
    c.fillStyle = '#10131c'; c.fillRect(x - 2.6, y - H - 2, 5.2, H + 2); c.fillStyle = '#d9dde6'; c.fillRect(x - 1.2, y - H, 2.4, H); circ(c, x, y - H - 2, 3.6, '#10131c'); circ(c, x, y - H - 2, 2.4, '#ffd23e');
    const L = f.carrier ? 26 : 36, Hh = f.carrier ? 17 : 22, dir = f.carrier ? -f.carrier.face : 1; c.beginPath();
    c.moveTo(x, y - H); for (let i = 0; i <= 8; i++) { const k = i / 8; c.lineTo(x + dir * L * k, y - H + Math.sin(f.wave * 7 - k * 4) * 3 * k); } for (let i = 8; i >= 0; i--) { const k = i / 8; c.lineTo(x + dir * L * k, y - H + Hh + Math.sin(f.wave * 7 - k * 4) * 3 * k); } c.closePath();
    c.lineWidth = 3; c.strokeStyle = '#10131c'; c.stroke(); c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + (dir > 0 ? 3 : -L + 3), y - H + 3, L * .5, 3);
  }
  pad(c, pd, th) { // a jump pad: a sprung plate in the map's trim colour
    const k = pd.t > 0 ? Math.sin(pd.t / .4 * Math.PI) : 0, x = pd.x, y = pd.y, top = y - 15 - k * 9;
    rr(c, x - 27, y - 9, 54, 11, 5.5, INK); rr(c, x - 25, y - 7.4, 50, 7, 3.5, '#3c4459'); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x - 22, y - 6.8, 44, 1.6);
    for (const [lw, col] of [[5, INK], [2.4, '#aab4c6']]) { c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - 12, y - 7); for (let i = 1; i <= 4; i++) c.lineTo(x + (i % 2 ? 12 : -12), lerp(y - 7, top + 2, i / 4)); c.stroke(); }
    rr(c, x - 22, top - 5, 44, 8.5, 4.2, INK); rr(c, x - 20.4, top - 3.6, 40.8, 5.6, 2.8, th.trim); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x - 17, top - 3, 26, 1.4);
  }
  bush(c, b, t, v, see) {
    if (b.x + b.w < v.l || b.x - b.w > v.r || b.y - 120 > v.b || b.y + 30 < v.t) return;
    const sw = Math.sin(t * 1.7 + b.ph) * .025 + (b.rus > 0 ? Math.sin(t * 40) * b.rus * .14 : 0);
    c.save(); c.translate(b.x, b.y - 6); c.transform(1, 0, sw, 1, 0, 0); c.globalAlpha = see ? .45 : 1;
    c.drawImage(b.c, -b.w / 2 - b.ox, -b.h - b.oy, b.c.width / 2, b.c.height / 2); c.restore(); c.globalAlpha = 1;
  }
  barrel(c, b) {
    b.t = Math.max(0, (b.t || 0) - .016); c.save(); c.translate(b.x + (b.t > 0 ? rand(-1.5, 1.5) : 0), b.y);
    rr(c, -13, -18, 26, 36, 4, '#10131c'); const g = c.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, '#7d241f'); g.addColorStop(.35, '#e0563a'); g.addColorStop(1, '#5c1a1c'); c.fillStyle = g; c.fillRect(-11.5, -16.5, 23, 33);
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-11.5, -7, 23, 2); c.fillRect(-11.5, 6, 23, 2); c.fillStyle = '#ffd166'; path(c, [[0, -5], [5, 4], [-5, 4]]); c.fill(); c.fillStyle = '#10131c'; c.fillRect(-.8, -2, 1.6, 3.4); c.restore();
  }
  motes(c, g, v, th, dt) {
    const n = this.q.motes, kind = th.moteKind; let m = g.fx.motes;
    if (!m || m.length !== n) { m = g.fx.motes = []; for (let i = 0; i < n; i++) m.push({ x: rand(v.w), y: rand(v.h), d: rand(.5, 1.5), p: rand(TAU) }); }
    const vy = kind === 'snow' ? 42 : kind === 'ember' ? -20 : 8, vx = kind === 'snow' ? -34 : 14, s = glowSprite(th.motes, 1);
    for (const o of m) {
      o.p += dt; o.x += (vx * o.d + Math.sin(o.p) * 12) * dt; o.y += (vy * o.d + Math.cos(o.p * .8) * 8) * dt;
      const mod = (a, b) => ((a % b) + b) % b, x = v.l - 20 + mod(o.x - v.l * o.d, v.w + 40), y = v.t - 20 + mod(o.y - v.t * o.d, v.h + 40), r = (kind === 'snow' ? 3.4 : 3) * o.d;
      c.globalAlpha = (kind === 'snow' ? .75 : .35 + Math.sin(o.p * 3) * .3) * .8; c.drawImage(s, x - r, y - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
  }
  zone(c, g, v, t) {
    const z = g.zone; c.beginPath(); c.rect(v.l - 10, v.t - 10, v.w + 20, v.h + 20); c.arc(z.x, z.y, z.r, 0, TAU, true);
    c.fillStyle = 'rgba(88,32,150,.34)'; c.fill(); c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { c.strokeStyle = ['rgba(190,110,255,.9)', 'rgba(150,70,255,.4)', 'rgba(230,190,255,.55)'][k]; c.lineWidth = [5, 22, 2][k]; c.beginPath(); c.arc(z.x, z.y, Math.max(1, z.r + Math.sin(t * 3 + k) * 3), 0, TAU); c.stroke(); }
    c.globalCompositeOperation = 'source-over';
    c.setLineDash([14, 12]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(z.tx, z.ty, z.tr, 0, TAU); c.stroke(); c.setLineDash([]);
  }
  aimHelp(c, g) {
    const p = g.me; if (!p || !p.alive) return;
    if (p.nadeHold > .12) { // throw arc
      const q = p.nadeVel(); let x = p.sx, y = p.sy - 6, vx = q[0], vy = q[1]; c.fillStyle = '#ffd9a0';
      for (let i = 0; i < 60; i++) { vy += 1050 * .03; const nx = x + vx * .03, ny = y + vy * .03; if (g.world.solid(nx, ny)) { c.globalAlpha = .9; c.strokeStyle = '#ff7a4d'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.stroke(); break; } x = nx; y = ny; c.globalAlpha = .8 - i * .012; if (i % 2) { c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); } }
      c.globalAlpha = 1;
    }
    if (!Input.touch && p.reloadT <= 0 && p.swapT <= 0 && !p.g.w.pellets && !p.g.w.melee) { // laser sight: faint from the hip, clear when scoped
      const m = p.muzzle(), cx = p.ctl.aimX, cy = p.ctl.aimY, a = Math.hypot(cx - m.x, cy - m.y) > 70 ? Math.atan2(cy - m.y, cx - m.x) - p.face * p.kickA : p.shotAng, L = p.g.w.big ? 2000 : 1100;
      const h = g.trace(p, m.x, m.y, m.x + Math.cos(a) * L, m.y + Math.sin(a) * L), t = h ? h.t : 1, ex = m.x + Math.cos(a) * L * t, ey = m.y + Math.sin(a) * L * t, k = .1 + p.adsT * (p.g.w.big ? .32 : .2);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = k; c.strokeStyle = '#ff3b30'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(ex, ey); c.stroke();
      if (h) { c.globalAlpha = Math.min(1, k * 4); c.drawImage(glowSprite('#ff3b30', 1), ex - 5, ey - 5, 10, 10); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }
}

// ---------- WebGL2: bloom, shockwave refraction, grade, vignette, grain ----------
class Post {
  constructor(gl) {
    this.gl = gl; this.w = this.h = 0;
    const VS = `#version 300 es
      out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
    const prog = (fs, names) => {
      const p = gl.createProgram();
      for (const [ty, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); gl.attachShader(p, s); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); const u = {}; names.forEach(n => u[n] = gl.getUniformLocation(p, n)); return { p, u };
    };
    this.bright = prog(`#version 300 es
      precision mediump float; in vec2 uv; uniform sampler2D t; uniform vec2 px; out vec4 o;
      void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(float(i&1)*2.-1., float(i>>1)*2.-1.); c+=texture(t,uv+d*px).rgb; } c*=.25;
        float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.78,1.02,l),1.); }`, ['t', 'px']);
    this.blur = prog(`#version 300 es
      precision mediump float; in vec2 uv; uniform sampler2D t; uniform vec2 d; out vec4 o;
      void main(){ vec3 c=texture(t,uv).rgb*.227; c+=(texture(t,uv+d*1.385).rgb+texture(t,uv-d*1.385).rgb)*.316; c+=(texture(t,uv+d*3.231).rgb+texture(t,uv-d*3.231).rgb)*.0703; o=vec4(c,1.); }`, ['t', 'd']);
    this.fin = prog(`#version 300 es
      precision highp float; in vec2 uv; uniform sampler2D t,b1,b2; uniform vec4 sh[4]; uniform float asp,hurt,low,tm,plain; uniform vec3 grade; out vec4 o;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        if(plain>.5){ o=texture(t,uv); return; }
        vec2 u=uv; float ca=0.;
        for(int i=0;i<4;i++){ if(sh[i].w<=0.) continue; vec2 d=(uv-sh[i].xy)*vec2(asp,1.); float r=length(d), q=(r-sh[i].z)/.045; float k=exp(-q*q)*sh[i].w; u-=normalize(d+1e-5)/vec2(asp,1.)*k*.03; ca+=k; }
        vec2 cc=uv-.5; float v2=dot(cc,cc); vec2 off=cc*(v2*.004+ca*.01+hurt*.012);
        vec3 c=vec3(texture(t,u+off).r,texture(t,u).g,texture(t,u-off).b);
        vec3 bl=texture(b1,u).rgb*.55+texture(b2,u).rgb*.75; c+=bl;
        c=mix(c,c*c*(3.-2.*c),.28)*grade;
        float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.1-low*.6);
        c*=1.-smoothstep(.16,.62,v2)*.55;
        c=mix(c,vec3(.75,.05,.04),clamp(smoothstep(.08,.5,v2)*(hurt*.9+low*(.35+.15*sin(tm*5.))),0.,.8));
        c+=(hash(uv*vec2(917.,613.)+fract(tm))-.5)*.022;
        o=vec4(c,1.); }`, ['t', 'b1', 'b2', 'sh', 'asp', 'hurt', 'low', 'tm', 'plain', 'grade']);
    this.src = this.tex(); this.vao = gl.createVertexArray(); this.shv = new Float32Array(16);
  }
  tex() { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; }
  target(w, h) { const gl = this.gl, t = this.tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  size(w, h) {
    const gl = this.gl; this.w = w; this.h = h; if (this.rt) for (const r of this.rt) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); }
    const a = [Math.max(1, w >> 2), Math.max(1, h >> 2)], b = [Math.max(1, w >> 4), Math.max(1, h >> 4)]; this.rt = [this.target(...a), this.target(...a), this.target(...b), this.target(...b)];
  }
  bind(unit, t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
  pass(p, dst, src, f) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : this.w, dst ? dst.h : this.h); gl.useProgram(p.p); this.bind(0, src); if (p.u.t) gl.uniform1i(p.u.t, 0); f && f(p.u); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  render(cv, w, h, g, v, th, plain) {
    const gl = this.gl; if (w !== this.w || h !== this.h) this.size(w, h);
    gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); this.bind(0, this.src); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    const [a, b, c, d] = this.rt;
    if (!plain) {
      this.pass(this.bright, a, this.src, u => gl.uniform2f(u.px, 1 / w, 1 / h));
      this.pass(this.blur, b, a.t, u => gl.uniform2f(u.d, 1 / a.w, 0)); this.pass(this.blur, a, b.t, u => gl.uniform2f(u.d, 0, 1 / a.h));
      this.pass(this.blur, c, a.t, u => gl.uniform2f(u.d, 1 / c.w, 0)); this.pass(this.blur, d, c.t, u => gl.uniform2f(u.d, 0, 1 / c.h));
      this.pass(this.blur, c, d.t, u => gl.uniform2f(u.d, 1.8 / c.w, 0)); this.pass(this.blur, d, c.t, u => gl.uniform2f(u.d, 0, 1.8 / c.h));
    }
    this.shv.fill(0);
    g.shocks.forEach((s, i) => { const k = s.t / .5; this.shv.set([(s.x - v.l) / v.w, 1 - (s.y - v.t) / v.h, s.r * k / v.h, (1 - k) * 1.2], i * 4); });
    const me = g.me, low = me && me.alive && !g.attract ? clamp((35 - me.hp) / 35, 0, 1) : 0;
    this.pass(this.fin, null, this.src, u => { this.bind(1, a.t); this.bind(2, d.t); gl.uniform1i(u.b1, 1); gl.uniform1i(u.b2, 2); gl.uniform4fv(u.sh, this.shv); gl.uniform1f(u.asp, w / h); gl.uniform1f(u.hurt, g.hurtFx); gl.uniform1f(u.low, low); gl.uniform1f(u.tm, g.time % 100); gl.uniform1f(u.plain, plain ? 1 : 0); gl.uniform3fv(u.grade, th.grade); });
  }
}
