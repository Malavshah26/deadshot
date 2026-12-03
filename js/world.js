'use strict';
// ---------- world: collision mask, navigation grid and pre-rendered scenery ----------
const CELL = 4, NAV = 32, BODY_W = 13, BODY_H = 54;

class World {
  constructor(def) {
    this.def = def; this.theme = def.theme;
    this.W = 3840; this.H = 1920;
    this.mw = this.W / CELL; this.mh = this.H / CELL;
    this.ops = []; this.metals = []; this.plats = []; this.backs = []; this.lamps = []; this.paths = [];
    this.rng = makeRng(def.seed); this.noise = makeNoise(def.seed);
    def.build(this.builder());
    this.buildMask();
    this.buildNav();
    this.placeThings();
    this.paint();
    this.paintSky();
  }

  builder() {
    const W = this.W, self = this;
    let sym = false;
    const put = (list, f) => { list.push(f(x => x, false)); if (sym) list.push(f(x => W - x, true)); };
    const rectOf = (x, y, w, h) => (fx, m) => ({ x: m ? W - x - w : x, y, w, h });
    const b = {
      sym(fn) { sym = true; fn(); sym = false; },
      ground(pts, mirror) {
        if (mirror) pts = pts.concat(pts.slice(0, -1).reverse().map(p => [W - p[0], p[1]]));
        const out = [[-20, self.H + 20], [-20, pts[0][1]]];
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
          const n = Math.max(2, Math.round((p2[0] - p1[0]) / 14));
          for (let k = 0; k < n; k++) {
            const t = k / n, t2 = t * t, t3 = t2 * t;
            const c = a => .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3);
            const x = c(0); out.push([x, c(1) + (self.noise(x / 46, 3) - .5) * 20 + (self.noise(x / 17, 9) - .5) * 7]);
          }
        }
        out.push([W + 20, pts[pts.length - 1][1]], [W + 20, self.H + 20]);
        self.ops.push({ t: 'poly', pts: out });
      },
      poly(pts) { // roughened polygon
        const out = [];
        pts.forEach((p, i) => {
          const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 22));
          for (let k = 0; k < n; k++) { const t = k / n; out.push([lerp(p[0], q[0], t) + (self.noise(i * 9 + k * .7, 21) - .5) * 14, lerp(p[1], q[1], t) + (self.noise(i * 9 + k * .7, 44) - .5) * 14]); }
        });
        put(self.ops, fx => ({ t: 'poly', pts: out.map(p => [fx(p[0]), p[1]]) }));
      },
      island(cx, y, w, h) {
        const out = [], n = Math.round(w / 10), off = self.rng() * 500;
        for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1; out.push([cx + t * w / 2, y + (self.noise(i * .35 + off, 5) - .5) * 12 + Math.pow(Math.abs(t), 6) * 16]); }
        for (let i = n; i >= 0; i--) { const t = i / n * 2 - 1, body = Math.pow(1 - Math.pow(Math.abs(t), 2.2), .8); out.push([cx + t * w / 2 * .98, y + 18 + body * h * (.55 + .75 * self.noise(i * .45 + off, 77))]); }
        put(self.ops, fx => ({ t: 'poly', pts: out.map(p => [fx(p[0]), p[1]]) }));
      },
      carve(pts, w) {
        put(self.ops, fx => ({ t: 'carve', pts: pts.map(p => [fx(p[0]), p[1]]), w }));
        put(self.paths, fx => ({ pts: pts.map(p => [fx(p[0]), p[1]]), w }));
      },
      room(x, y, w, h) { put(self.ops, (fx, m) => ({ t: 'rect', ...rectOf(x, y, w, h)(fx, m) })); put(self.backs, (fx, m) => ({ room: 1, ...rectOf(x, y, w, h)(fx, m) })); },
      fill() { self.ops.push({ t: 'poly', pts: [[-20, -20], [W + 20, -20], [W + 20, self.H + 20], [-20, self.H + 20]] }); }, // solid rock everywhere: carve the level out of it
      hole(x, y, rx, ry) { put(self.ops, fx => ({ t: 'hole', x: fx(x), y, rx, ry })); put(self.backs, fx => ({ hole: 1, x: fx(x), y, rx, ry })); },
      metal(x, y, w, h, kind) { put(self.metals, (fx, m) => ({ ...rectOf(x, y, w, h)(fx, m), kind })); },
      backRect(x, y, w, h) { put(self.backs, rectOf(x, y, w, h)); },
      plat(x0, x1, y) { put(self.plats, (fx, m) => ({ x0: m ? W - x1 : x0, x1: m ? W - x0 : x1, y })); },
      lamp(x, y) { put(self.lamps, fx => ({ x: fx(x), y, r: 230 })); },
    };
    return b;
  }

  // draw rock silhouette (white) in world units
  drawRock(g) {
    g.lineJoin = g.lineCap = 'round';
    for (const o of this.ops) {
      g.globalCompositeOperation = o.t === 'poly' ? 'source-over' : 'destination-out';
      g.fillStyle = g.strokeStyle = '#fff';
      g.beginPath();
      if (o.t === 'poly') { o.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
      else if (o.t === 'hole') { g.ellipse(o.x, o.y, o.rx, o.ry, 0, 0, TAU); g.fill(); }
      else if (o.t === 'rect') { g.rect(o.x, o.y, o.w, o.h); g.fill(); }
      else { this.tracePath(g, o.pts); g.lineWidth = o.w; g.stroke(); }
    }
    g.globalCompositeOperation = 'source-over';
  }
  tracePath(g, pts) {
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]);
  }

  buildMask() {
    const c = mkCanvas(this.mw, this.mh), g = c.getContext('2d', { willReadFrequently: true });
    g.scale(1 / CELL, 1 / CELL); this.drawRock(g);
    const d = g.getImageData(0, 0, this.mw, this.mh).data, n = this.mw * this.mh;
    this.mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) this.mask[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    for (const m of this.metals) {
      for (let y = Math.max(0, Math.round(m.y / CELL)); y < Math.min(this.mh, Math.round((m.y + m.h) / CELL)); y++)
        for (let x = Math.max(0, Math.round(m.x / CELL)); x < Math.min(this.mw, Math.round((m.x + m.w) / CELL)); x++) this.mask[y * this.mw + x] = 2;
    }
    // signed distance: >0 in air, <0 inside solids (in cells)
    const df = inside => {
      const a = new Float32Array(n).fill(1e4), w = this.mw, h = this.mh;
      for (let i = 0; i < n; i++) if ((this.mask[i] > 0) !== inside) a[i] = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; let v = a[i];
        if (x) v = Math.min(v, a[i - 1] + 1);
        if (y) { v = Math.min(v, a[i - w] + 1); if (x) v = Math.min(v, a[i - w - 1] + 1.414); if (x < w - 1) v = Math.min(v, a[i - w + 1] + 1.414); }
        a[i] = v;
      }
      for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x; let v = a[i];
        if (x < w - 1) v = Math.min(v, a[i + 1] + 1);
        if (y < h - 1) { v = Math.min(v, a[i + w] + 1); if (x) v = Math.min(v, a[i + w - 1] + 1.414); if (x < w - 1) v = Math.min(v, a[i + w + 1] + 1.414); }
        a[i] = v;
      }
      return a;
    };
    this.din = df(true); this.dout = df(false);
  }

  // ---- queries ----
  solid(x, y) {
    if (x < 0 || x >= this.W || y < 0 || y >= this.H) return 1;
    return this.mask[((y / CELL) | 0) * this.mw + ((x / CELL) | 0)];
  }
  boxSolid(l, t, r, b) {
    if (l < 0 || t < 0 || r >= this.W || b >= this.H) return true;
    const x0 = (l / CELL) | 0, x1 = (r / CELL) | 0, y0 = (t / CELL) | 0, y1 = (b / CELL) | 0, m = this.mask, w = this.mw;
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * w + x0; x <= x1; x++, i++) if (m[i]) return true;
    return false;
  }
  sdf(x, y) {
    const i = clamp((y / CELL) | 0, 0, this.mh - 1) * this.mw + clamp((x / CELL) | 0, 0, this.mw - 1);
    return this.dout[i] - this.din[i];
  }
  normal(x, y) {
    let nx = this.sdf(x + 8, y) - this.sdf(x - 8, y), ny = this.sdf(x, y + 8) - this.sdf(x, y - 8);
    const l = Math.hypot(nx, ny);
    return l < .01 ? [0, -1] : [nx / l, ny / l];
  }
  ray(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), n = Math.ceil(L / 3) || 1;
    for (let i = 1; i <= n; i++) {
      const t = i / n, m = this.solid(x0 + dx * t, y0 + dy * t);
      if (m) return { t: (i - 1) / n, x: x0 + dx * (i - 1) / n, y: y0 + dy * (i - 1) / n, m };
    }
    return null;
  }
  los(x0, y0, x1, y1) { return !this.ray(x0, y0, x1, y1); }
  platUnder(x, y0, y1, hw = 9) {
    for (const p of this.plats) if (p.y >= y0 - .01 && p.y <= y1 && x + hw > p.x0 && x - hw < p.x1) return p;
    return null;
  }
  groundBelow(x, y, max = 2000) {
    for (let k = 0; k < max; k += 2) { if (this.solid(x, y + k)) return y + k; if (this.platUnder(x, y + k, y + k + 2, 2)) return y + k; }
    return y + max;
  }

  // ---- navigation ----
  buildNav() {
    const nw = this.nw = this.W / NAV, nh = this.nh = this.H / NAV, n = nw * nh;
    this.free = new Uint8Array(n); this.air = new Uint8Array(n);
    for (let y = 1; y < nh; y++) for (let x = 0; x < nw; x++) {
      const px = x * NAV + NAV / 2, fy = (y + 1) * NAV - 2;
      if (!this.boxSolid(px - BODY_W - 1, fy - BODY_H, px + BODY_W + 1, fy)) this.free[y * nw + x] = 1;
    }
    for (let x = 0; x < nw; x++) {
      let h = 0;
      for (let y = nh - 1; y >= 0; y--) {
        const i = y * nw + x;
        if (!this.free[i]) { h = 0; continue; }
        const px = x * NAV + NAV / 2;
        if (this.platUnder(px, y * NAV, (y + 1) * NAV + 4, 4)) h = 0;
        this.air[i] = Math.min(255, h); h++;
      }
    }
    // keep only the biggest connected region
    const comp = new Int32Array(n).fill(-1); let best = -1, bestN = 0, id = 0;
    for (let s = 0; s < n; s++) {
      if (!this.free[s] || comp[s] >= 0) continue;
      const st = [s]; comp[s] = id; let cnt = 0;
      while (st.length) {
        const i = st.pop(), x = i % nw; cnt++;
        for (const j of [x ? i - 1 : -1, x < nw - 1 ? i + 1 : -1, i - nw, i + nw]) if (j >= 0 && j < n && this.free[j] && comp[j] < 0) { comp[j] = id; st.push(j); }
      }
      if (cnt > bestN) { bestN = cnt; best = id; }
      id++;
    }
    for (let i = 0; i < n; i++) if (comp[i] !== best) this.free[i] = 0;
    this.gCost = new Float32Array(n); this.stamp = new Int32Array(n); this.from = new Int32Array(n); this.closed = new Int32Array(n); this.gen = 0;
    // ground spots usable for spawns and pickups
    this.spots = [];
    for (let i = 0; i < n; i++) {
      if (!this.free[i] || this.air[i] !== 0) continue;
      const x = (i % nw) * NAV + NAV / 2, y0 = ((i / nw) | 0) * NAV, gy = this.groundBelow(x, y0 + 4, 80);
      if (gy - y0 > 78 || gy > this.H - 20 || gy < 120) continue;
      let y = gy; while (y > gy - 14 && this.boxSolid(x - BODY_W, y - BODY_H - 2, x + BODY_W, y - 1)) y -= 2;
      if (this.boxSolid(x - BODY_W, y - BODY_H - 2, x + BODY_W, y - 1)) continue;
      this.spots.push({ x, y });
    }
  }
  navCell(x, y) { // nearest free cell to a feet position
    const cx = clamp((x / NAV) | 0, 0, this.nw - 1), cy = clamp(((y - 6) / NAV) | 0, 0, this.nh - 1);
    for (let r = 0; r < 6; r++) {
      let best = -1, bd = 1e9;
      for (let yy = cy - r; yy <= cy + r; yy++) for (let xx = cx - r; xx <= cx + r; xx++) {
        if (Math.max(Math.abs(xx - cx), Math.abs(yy - cy)) !== r || xx < 0 || yy < 0 || xx >= this.nw || yy >= this.nh) continue;
        const i = yy * this.nw + xx; if (!this.free[i]) continue;
        const d = Math.hypot(xx * NAV + 16 - x, yy * NAV + 30 - y); if (d < bd) { bd = d; best = i; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  path(x0, y0, x1, y1) {
    const s = this.navCell(x0, y0), e = this.navCell(x1, y1), nw = this.nw;
    if (s < 0 || e < 0) return null;
    const gen = ++this.gen, ex = e % nw, ey = (e / nw) | 0, heap = [], F = [];
    const push = (i, f) => { let k = heap.length; heap.push(i); F.push(f); while (k) { const p = (k - 1) >> 1; if (F[p] <= F[k]) break;[heap[p], heap[k]] = [heap[k], heap[p]];[F[p], F[k]] = [F[k], F[p]]; k = p; } };
    const pop = () => {
      const r = heap[0], li = heap.pop(), lf = F.pop();
      if (heap.length) { heap[0] = li; F[0] = lf; let k = 0; for (; ;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && F[c + 1] < F[c]) c++; if (F[k] <= F[c]) break;[heap[c], heap[k]] = [heap[k], heap[c]];[F[c], F[k]] = [F[k], F[c]]; k = c; } }
      return r;
    };
    const h = i => Math.hypot(i % nw - ex, ((i / nw) | 0) - ey);
    this.gCost[s] = 0; this.stamp[s] = gen; this.from[s] = -1; push(s, h(s));
    let it = 0;
    while (heap.length && it++ < 6000) {
      const i = pop(); if (this.closed[i] === gen) continue; this.closed[i] = gen;
      if (i === e) {
        const out = []; for (let k = e; k >= 0; k = this.from[k]) out.push({ x: (k % nw) * NAV + 16, y: (((k / nw) | 0) + 1) * NAV - 2 });
        return out.reverse();
      }
      const x = i % nw, y = (i / nw) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= nw || ny >= this.nh) continue;
        const j = ny * nw + nx; if (!this.free[j] || this.closed[j] === gen) continue;
        if (dx && dy && (!this.free[y * nw + nx] || !this.free[ny * nw + x])) continue;
        const c = this.gCost[i] + (dx && dy ? 1.414 : 1) + Math.min(this.air[j], 8) * .07 + (dy < 0 ? .35 : 0);
        if (this.stamp[j] !== gen || c < this.gCost[j]) { this.gCost[j] = c; this.stamp[j] = gen; this.from[j] = i; push(j, c + h(j)); }
      }
    }
    return null;
  }

  placeThings() {
    const scatter = (gap, avoid, max, ok) => {
      const out = [], pool = this.spots.slice();
      for (let i = pool.length - 1; i > 0; i--) { const j = (this.rng() * (i + 1)) | 0;[pool[i], pool[j]] = [pool[j], pool[i]]; }
      for (const s of pool) {
        if (out.length >= max) break;
        if (ok && !ok(s)) continue;
        if (out.every(o => dist(o, s) > gap) && avoid.every(o => dist(o, s) > gap * .3)) out.push(s);
      }
      return out;
    };
    this.gunPads = scatter(440, [], 18);
    this.itemPads = scatter(480, this.gunPads, 14);
    this.spawns = scatter(330, [], 26);
    this.barrelSpots = scatter(520, this.gunPads.concat(this.itemPads), 12);
    // jump pads where there is open sky above, and bushes to hide in on flat ground
    const flat = (s, half) => [-half, -half / 2, half / 2, half].every(dx => Math.abs(this.groundBelow(s.x + dx, s.y - 30, 70) - s.y) < 8);
    const open = s => { for (let k = 70; k < 330; k += 24) if (this.boxSolid(s.x - 18, s.y - k - 24, s.x + 18, s.y - k)) return false; return true; };
    this.pads = scatter(560, this.gunPads.concat(this.itemPads, this.barrelSpots), 8, s => flat(s, 22) && open(s)).map(s => ({ x: s.x, y: s.y, power: 1100, t: 0 }));
    this.bushes = scatter(360, this.pads.concat(this.gunPads), 12, s => flat(s, 56)).map(s => this.makeBush(s.x, s.y, 120 + ((this.rng() * 50) | 0)));
    // lamps hang from the ceiling along each tunnel
    for (const p of this.paths) for (let i = 0; i < p.pts.length - 1; i++) {
      const a = p.pts[i], b = p.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 90; d < L; d += 330) {
        const x = lerp(a[0], b[0], d / L), y = lerp(a[1], b[1], d / L);
        if (this.solid(x, y)) continue;
        let cy = y; while (cy > y - 150 && !this.solid(x, cy)) cy -= 2;
        if (cy > y - 150 && this.lamps.every(l => Math.hypot(l.x - x, l.y - cy) > 180)) this.lamps.push({ x, y: cy + 12, r: 220 });
      }
    }
  }

  // a bush: chunky leaf blobs with an outline, pre-drawn once. Fighters inside are hidden from enemies (see Game.hidden)
  makeBush(x, y, w) {
    const t = this.theme, cols = t.bush || t.tuft, h = 64, pad = 22, c = mkCanvas((w + pad * 2) * 2, (h + pad + 12) * 2), g = c.getContext('2d'), r = this.rng;
    g.scale(2, 2); g.translate(pad, pad);
    const blobs = []; const n = Math.round(w / 22);
    for (let i = 0; i < n; i++) { const fx = (i + .5) / n, top = Math.sin(fx * Math.PI); blobs.push({ x: fx * w + (r() - .5) * 8, y: h - 14 - top * (h - 34) + r() * 10, r: 15 + top * 9 + r() * 5 }); }
    for (let i = 0; i < n; i++) blobs.push({ x: (i + r()) / n * w, y: h - 10 + r() * 4, r: 12 + r() * 4 });
    const all = (fill, grow, dy = 0) => { g.fillStyle = fill; g.beginPath(); for (const b of blobs) { g.moveTo(b.x + b.r + grow, b.y + dy); g.arc(b.x, b.y + dy, b.r + grow, 0, TAU); } g.fill(); };
    all('#151826', 3.2); all(cols[0], 0); all(cols[1] || cols[0], -3.5, -3);
    g.fillStyle = cols[2] || cols[1] || cols[0]; for (const b of blobs) { if (r() < .55) { g.beginPath(); g.ellipse(b.x - b.r * .3, b.y - b.r * .45, b.r * .32, b.r * .18, -.4, 0, TAU); g.fill(); } }
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-4, h - 4, w + 8, 10);
    if (t.trim && t.bushFlower) for (let i = 0; i < n; i++) { const b = blobs[i]; if (r() < .45) { g.fillStyle = t.bushFlower; g.beginPath(); g.arc(b.x + (r() - .5) * b.r, b.y - b.r * .2 + (r() - .5) * 8, 2.4, 0, TAU); g.fill(); } }
    return { x, y, w, h, c, ox: pad, oy: pad, rus: 0, ph: r() * TAU };
  }

  // ---- scenery ----
  rockTexture() {
    if (this._tex) return this._tex;
    if (this.theme.tex === 'brick') return this._tex = this.brickTexture();
    if (this.theme.tex === 'strata') return this._tex = this.strataTexture();
    const S = 512, t = this.theme, n = this.noise, c = mkCanvas(S, S), g = c.getContext('2d'), im = g.createImageData(S, S);
    const cols = t.rock.map(hexRgb), K = 9, r = makeRng(this.def.seed + 5), px = [], py = [], pv = [];
    for (let i = 0; i < K * K; i++) { px.push(r()); py.push(r()); pv.push(r()); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const wx = x + (n(x / 32, y / 32, 16) - .5) * 26, wy = y + (n(x / 32 + 40, y / 32 + 9, 16) - .5) * 26;
      const gx = wx / S * K, gy = wy / S * K * 1.35, ix = Math.floor(gx), iy = Math.floor(gy);
      let d1 = 9, d2 = 9, v = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const cx = ((ix + ox) % K + K) % K, cy = ((iy + oy) % 12 + 12) % 12, q = (cy * K + cx) % (K * K);
        const ddx = ix + ox + px[q] - gx, ddy = iy + oy + py[q] - gy, d = ddx * ddx + ddy * ddy;
        if (d < d1) { d2 = d1; d1 = d; v = pv[q] + (ddx * .35 - ddy * .35); } else if (d < d2) d2 = d;
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1), fine = n(x / 8, y / 8, 64) * .6 + n(x / 4, y / 4, 128) * .4;
      let k = clamp(v * .62 + fine * .36, 0, 1), dark = edge < .06 ? .55 + edge * 7 : 1;
      const a = k < .5 ? cols[0] : cols[1], b = k < .5 ? cols[1] : cols[2], f = k < .5 ? k * 2 : k * 2 - 1, i = (y * S + x) * 4;
      for (let ch = 0; ch < 3; ch++) im.data[i + ch] = lerp(a[ch], b[ch], f) * dark * (.9 + fine * .2);
      im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return this._tex = c;
  }
  // old stone blocks with mortar, chipped corners and the odd darker stone
  brickTexture() {
    const S = 512, t = this.theme, n = this.noise, c = mkCanvas(S, S), g = c.getContext('2d'), r = makeRng(this.def.seed + 9), cols = t.rock;
    g.fillStyle = t.mortar || '#14100f'; g.fillRect(0, 0, S, S);
    const bh = 32;
    for (let row = 0; row < S / bh; row++) {
      const off = row % 2 ? -32 : 0;
      for (let x = off; x < S; ) {
        const bw = 52 + ((r() * 3) | 0) * 12, y = row * bh, k = r();
        const base = k < .45 ? cols[1] : k < .85 ? cols[2] : cols[0];
        const gr = g.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, mix(base, '#ffffff', .1)); gr.addColorStop(1, mix(base, '#000000', .25));
        g.fillStyle = gr; g.beginPath(); g.roundRect(x + 2, y + 2, Math.min(bw, S - x + 64) - 4, bh - 4, 4); g.fill();
        g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 4, y + 3, bw - 10, 2);
        for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(0,0,0,${.08 + r() * .14})`; g.beginPath(); g.arc(x + 6 + r() * (bw - 12), y + 6 + r() * (bh - 12), 1 + r() * 3, 0, TAU); g.fill(); }
        if (r() < .2) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + r() * bw, y + 3); g.lineTo(x + r() * bw, y + bh - 3); g.stroke(); }
        x += bw;
      }
    }
    // wrap the seam: copy left edge rows already overlap thanks to the row offset
    const im = g.getImageData(0, 0, S, S), d = im.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, f = .86 + n(x / 40, y / 40, 12.8) * .28; d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; }
    g.putImageData(im, 0, 0);
    return c;
  }
  // wind-cut sandstone: soft horizontal bands with grit
  strataTexture() {
    const S = 512, t = this.theme, n = this.noise, c = mkCanvas(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), cols = t.rock.map(hexRgb);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const wob = (n(x / 90, y / 90, 512 / 90) - .5) * 30, band = (Math.sin((y + wob) / 512 * TAU * 9) + 1) / 2, grit = n(x / 3, y / 3, 512 / 3) * .5 + n(x / 9, y / 9, 512 / 9) * .5;
      const k = clamp(band * .75 + grit * .35, 0, 1), a = k < .5 ? cols[0] : cols[1], b = k < .5 ? cols[1] : cols[2], f = k < .5 ? k * 2 : k * 2 - 1, i = (y * S + x) * 4, edge = (band > .48 && band < .52) ? .82 : 1;
      for (let ch = 0; ch < 3; ch++) im.data[i + ch] = lerp(a[ch], b[ch], f) * edge * (.92 + grit * .16);
      im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  paint() {
    const { W, H, theme: t, rng } = this;
    const sil = mkCanvas(W, H), sg = sil.getContext('2d'); this.drawRock(sg);
    const map = this.map = mkCanvas(W, H), g = map.getContext('2d');
    g.drawImage(sil, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = g.createPattern(this.rockTexture(), 'repeat'); g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-atop';
    // interior darkening from the distance field
    const sh = mkCanvas(this.mw, this.mh), shg = sh.getContext('2d'), im = shg.createImageData(this.mw, this.mh), dc = hexRgb(t.deep);
    for (let i = 0; i < this.din.length; i++) {
      im.data[i * 4] = dc[0]; im.data[i * 4 + 1] = dc[1]; im.data[i * 4 + 2] = dc[2];
      im.data[i * 4 + 3] = smooth(2, 30, this.din[i]) * 225;
    }
    shg.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(sh, 0, 0, W, H);
    // rim strips: silhouette minus a shifted silhouette
    const tmp = mkCanvas(W, H), tg = tmp.getContext('2d');
    const rim = (dx, dy, col, a) => {
      tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, W, H); tg.drawImage(sil, 0, 0);
      tg.globalCompositeOperation = 'destination-out'; tg.drawImage(sil, dx, dy);
      tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, W, H);
      g.globalAlpha = a; g.drawImage(tmp, 0, 0); g.globalAlpha = 1;
    };
    rim(0, -12, t.under, .55); rim(-5, 0, t.rim, .3); rim(5, 0, t.under, .35);
    rim(0, 15, t.top, .55); rim(0, 9, t.top, .9); rim(0, 3, t.top2, 1);
    g.globalCompositeOperation = 'source-over';
    tmp.width = tmp.height = 1;

    this.metals.forEach(m => this.paintMetal(g, m));
    this.plats.forEach(p => this.paintPlat(g, p));

    // vegetation / snow tufts / hanging bits along real edges
    for (let x = 4; x < W - 4; x += 4) {
      for (let cy = 1; cy < this.mh; cy++) {
        const i = cy * this.mw + ((x / CELL) | 0), a = this.mask[i - this.mw], b = this.mask[i];
        const y = cy * CELL;
        if (!a && b === 1) {
          const slope = Math.abs(this.normal(x, y)[0]); if (slope > .85) continue;
          const k = rng() < .25 ? 2 : 1;
          for (let q = 0; q < k; q++) {
            const h = t.tuftH * (.4 + rng() * .8) * (.5 + this.noise(x / 40, 5) * .9), lean = (rng() - .5) * h * .8, bx = x + rng() * 5 - 2;
            g.fillStyle = pick(t.tuft); g.beginPath(); g.moveTo(bx - 1.6, y + 4); g.quadraticCurveTo(bx - .5, y - h * .4, bx + lean, y - h); g.quadraticCurveTo(bx + 1.2, y - h * .3, bx + 1.8, y + 4); g.fill();
          }
          if (t.bones && rng() < .006 && slope < .3) this.skull(g, x, y + 1, .8 + rng() * .5, rng() < .5);
          if (t.rocks && rng() < .02 && slope < .5) { const r0 = 3 + rng() * 6; g.fillStyle = '#10131c'; g.beginPath(); g.ellipse(x, y + 1, r0 + 1.5, r0 * .7 + 1.5, 0, Math.PI, 0); g.fill(); g.fillStyle = mix(t.rock[1], '#ffffff', .15); g.beginPath(); g.ellipse(x, y + 1, r0, r0 * .7, 0, Math.PI, 0); g.fill(); }
          if (rng() < .012 && t.tuftH > 8) { // small glowing bloom
            g.strokeStyle = t.tuft[0]; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x + 3, y - 8, x + 1, y - 17); g.stroke();
            g.fillStyle = t.trim; g.beginPath(); g.arc(x + 1, y - 18, 3, 0, TAU); g.fill(); g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(x, y - 19, 1.2, 0, TAU); g.fill();
          }
        }
        if (a === 1 && !b && t.webs && rng() < .012) this.web(g, x, y);
        if (a === 1 && !b && rng() < (t.icicles ? .16 : t.vines ? .07 : t.webs ? 0 : .02)) {
          if (t.icicles) { const h = 6 + rng() * 22; g.fillStyle = rgba('#cfeefa', .75); g.beginPath(); g.moveTo(x - 3, y - 2); g.lineTo(x, y + h); g.lineTo(x + 3, y - 2); g.fill(); }
          else {
            const h = 18 + rng() * 50; g.strokeStyle = t.tuft[0]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y - 3); g.quadraticCurveTo(x + (rng() - .5) * 18, y + h * .5, x + (rng() - .5) * 10, y + h); g.stroke();
            g.fillStyle = t.tuft[1]; for (let q = .2; q < 1; q += .2) { g.beginPath(); g.ellipse(x + (rng() - .5) * 7, y + h * q, 3, 1.6, rng() * 3, 0, TAU); g.fill(); }
          }
        }
      }
    }
    sil.width = sil.height = 1;
    this.paintBack();
    // minimap
    const mm = this.mini = mkCanvas(this.W / 16, this.H / 16), mg = mm.getContext('2d');
    mg.drawImage(map, 0, 0, mm.width, mm.height); mg.globalCompositeOperation = 'source-atop'; mg.fillStyle = rgba(t.map, .92); mg.fillRect(0, 0, mm.width, mm.height);
    this.tileUp(map);
  }
  // cut the painted terrain into tiles; empty tiles are dropped
  tileUp(map) {
    const T = this.TILE = 512, nx = Math.ceil(this.W / T), ny = Math.ceil(this.H / T); this.tiles = []; this.tnx = nx; this.tny = ny;
    const sw = Math.ceil(this.W / 16), sh = Math.ceil(this.H / 16), sc = mkCanvas(sw, sh), sg = sc.getContext('2d', { willReadFrequently: true }); sg.drawImage(map, 0, 0, sw, sh); const px = sg.getImageData(0, 0, sw, sh).data; sc.width = 1;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let any = false;
      for (let y = j * 32; y < Math.min(sh, j * 32 + 32) && !any; y++) for (let x = i * 32; x < Math.min(sw, i * 32 + 32); x++) if (px[(y * sw + x) * 4 + 3]) { any = true; break; }
      if (!any) { this.tiles.push(null); continue; }
      const t = mkCanvas(T, T), tg = t.getContext('2d'); tg.drawImage(map, i * T, j * T, T, T, 0, 0, T, T); this.tiles.push({ c: t, g: tg, x: i * T, y: j * T });
    }
    map.width = map.height = 1; this.map = map;
  }
  drawTiles(c, l, t, r, b) {
    const T = this.TILE;
    for (let j = Math.max(0, Math.floor(t / T)); j <= Math.min(this.tny - 1, Math.floor(b / T)); j++)
      for (let i = Math.max(0, Math.floor(l / T)); i <= Math.min(this.tnx - 1, Math.floor(r / T)); i++) { const q = this.tiles[j * this.tnx + i]; if (q) c.drawImage(q.c, q.x, q.y); }
  }

  // a little skull (and a bone) lying on a floor
  skull(g, x, y, s, bone) {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (bone) { g.strokeStyle = '#151826'; g.lineWidth = 4.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(6, -2); g.lineTo(20, -3); g.stroke(); g.strokeStyle = '#d9d0b8'; g.lineWidth = 2.4; g.stroke(); circ(g, 20, -3, 2.2, '#d9d0b8'); circ(g, 6, -2, 2.2, '#d9d0b8'); }
    g.fillStyle = '#151826'; g.beginPath(); g.arc(0, -7, 7.6, Math.PI * .9, Math.PI * 2.1); g.lineTo(5, 0); g.lineTo(-5, 0); g.fill();
    const gr = g.createLinearGradient(0, -14, 0, 0); gr.addColorStop(0, '#f2ead6'); gr.addColorStop(1, '#a99f86'); g.fillStyle = gr; g.beginPath(); g.arc(0, -7, 6, Math.PI * .9, Math.PI * 2.1); g.lineTo(3.8, -1); g.lineTo(-3.8, -1); g.fill();
    g.fillStyle = '#151826'; g.beginPath(); g.ellipse(-2.4, -6.6, 1.8, 2, 0, 0, TAU); g.ellipse(2.4, -6.6, 1.8, 2, 0, 0, TAU); g.fill(); g.fillRect(-.6, -4, 1.2, 1.6);
    g.restore();
  }
  web(g, x, y) {
    const r = 14 + Math.random() * 16; g.save(); g.translate(x, y); g.strokeStyle = 'rgba(230,226,214,.32)'; g.lineWidth = .9;
    for (let i = 0; i <= 4; i++) { const a = Math.PI * (.08 + i * .21); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
    for (let k = 1; k <= 3; k++) { const rr2 = r * k / 3.4; g.beginPath(); for (let i = 0; i <= 4; i++) { const a = Math.PI * (.08 + i * .21), px = Math.cos(a) * rr2, py = Math.sin(a) * rr2; i ? g.quadraticCurveTo(Math.cos(a - .1) * rr2 * .85, Math.sin(a - .1) * rr2 * .85, px, py) : g.moveTo(px, py); } g.stroke(); }
    g.restore();
  }
  paintStone(g, m) { // a carved stone tomb or block
    const t = this.theme, { x, y, w, h } = m;
    g.fillStyle = '#100d0e'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, mix(t.rock[2], '#ffffff', .18)); gr.addColorStop(1, t.rock[0]); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, w, 3); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y + h - 5, w, 5);
    if (m.kind === 'tomb') { g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 3; g.strokeRect(x + 7, y + 8, w - 14, h - 16); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + w / 2 - 2, y + 12, 4, h - 24); g.fillRect(x + w / 2 - 10, y + 18, 20, 4); }
    else for (let k = 24; k < h; k += 26) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, y + k, w, 2); }
  }
  paintBags(g, m) { // sandbag wall
    const { x, y, w, h } = m, rows = Math.max(1, Math.round(h / 14)), bh = h / rows;
    for (let r = 0; r < rows; r++) for (let bx = x + (r % 2 ? -14 : 0); bx < x + w; bx += 28) {
      const l = Math.max(x, bx), rr2 = Math.min(x + w, bx + 28), yy = y + r * bh; if (rr2 - l < 6) continue;
      g.fillStyle = '#151826'; g.beginPath(); g.roundRect(l - 1, yy - 1, rr2 - l + 2, bh + 2, 6); g.fill();
      const gr = g.createLinearGradient(0, yy, 0, yy + bh); gr.addColorStop(0, '#d9c08a'); gr.addColorStop(1, '#8f7448'); g.fillStyle = gr; g.beginPath(); g.roundRect(l + .5, yy + .5, rr2 - l - 1, bh - 1, 5); g.fill();
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(l + 4, yy + 2, rr2 - l - 8, 2); g.fillStyle = 'rgba(60,40,20,.5)'; g.fillRect(l + (rr2 - l) / 2 - 1, yy + 2, 2, bh - 4);
    }
  }
  paintMetal(g, m) {
    if (m.kind === 'stone' || m.kind === 'tomb') return this.paintStone(g, m);
    if (m.kind === 'bags') return this.paintBags(g, m);
    const t = this.theme, [c1, c2] = t.metal, { x, y, w, h } = m, crate = m.kind === 'crate';
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, crate ? mix(c1, t.trim, .32) : c1); gr.addColorStop(1, crate ? mix(c2, t.trim, .14) : c2);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    for (let i = 0; i < w * h / 260; i++) { g.fillStyle = `rgba(0,0,0,${this.rng() * .13})`; g.fillRect(x + this.rng() * w, y + this.rng() * h, 1 + this.rng() * 12, 1); }
    if (crate) {
      g.strokeStyle = 'rgba(8,10,18,.5)'; g.lineWidth = 5; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
      g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1.5; g.strokeRect(x + 10, y + 10, w - 20, h - 20);
      g.fillStyle = t.trim; g.globalAlpha = .85; g.fillRect(x + w / 2 - 10, y + h / 2 - 3, 20, 2.5); g.fillRect(x + w / 2 - 10, y + h / 2 + 2, 12, 2.5); g.globalAlpha = 1;
    } else {
      const hz = w > h; g.fillStyle = 'rgba(0,0,0,.35)';
      for (let k = 64; k < (hz ? w : h); k += 64) hz ? g.fillRect(x + k, y, 1.5, h) : g.fillRect(x, y + k, w, 1.5);
      g.fillStyle = 'rgba(255,255,255,.2)';
      for (let k = 8; k < (hz ? w : h); k += 32) hz ? (g.fillRect(x + k, y + h - 6, 2, 2)) : (g.fillRect(x + 4, y + k, 2, 2), g.fillRect(x + w - 6, y + k, 2, 2));
      if (m.kind === 'stripe') {
        g.fillStyle = '#14161f'; g.fillRect(x, y + 4, w, 7); g.fillStyle = t.trim;
        for (let k = -8; k < w; k += 20) { g.beginPath(); g.moveTo(x + k, y + 11); g.lineTo(x + k + 7, y + 4); g.lineTo(x + k + 17, y + 4); g.lineTo(x + k + 10, y + 11); g.fill(); }
      }
    }
    g.fillStyle = 'rgba(255,245,225,.38)'; g.fillRect(x, y, w, 2); g.fillStyle = 'rgba(255,245,225,.12)'; g.fillRect(x, y, 2, h);
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, y + h - 3, w, 3); g.fillRect(x + w - 2, y, 2, h);
    g.restore(); g.strokeStyle = 'rgba(8,10,16,.8)'; g.lineWidth = 1.5; g.strokeRect(x, y, w, h);
  }
  paintPlat(g, p) {
    const t = this.theme, w = p.x1 - p.x0;
    g.strokeStyle = 'rgba(8,10,16,.85)'; g.lineWidth = 2;
    for (let k = 12; k < w - 4; k += Math.max(40, w / 3)) { g.beginPath(); g.moveTo(p.x0 + k, p.y + 6); g.lineTo(p.x0 + k + 12, p.y + 16); g.lineTo(p.x0 + k + 24, p.y + 6); g.stroke(); }
    g.fillStyle = '#10131c'; g.fillRect(p.x0 - 1, p.y - 1, w + 2, 9);
    g.fillStyle = mix(t.metal[0], '#808899', .4); g.fillRect(p.x0, p.y, w, 2.5); g.fillStyle = t.metal[1]; g.fillRect(p.x0, p.y + 2.5, w, 4.5);
    g.fillStyle = 'rgba(0,0,0,.5)'; for (let k = 5; k < w - 3; k += 8) g.fillRect(p.x0 + k, p.y + 3, 4, 3);
    g.fillStyle = t.trim; g.fillRect(p.x0, p.y, 6, 7); g.fillRect(p.x1 - 6, p.y, 6, 7);
  }

  paintBack() {
    const t = this.theme, c = this.back = mkCanvas(this.W / 2, this.H / 2), g = c.getContext('2d'), rng = this.rng;
    g.scale(.5, .5); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = t.back;
    for (const p of this.paths) { g.beginPath(); this.tracePath(g, p.pts); g.lineWidth = p.w + 6; g.stroke(); }
    for (const b of this.backs) if (b.hole) { g.beginPath(); g.ellipse(b.x, b.y, b.rx + 4, b.ry + 4, 0, 0, TAU); g.fill(); } else if (b.room) g.fillRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
    // tunnels only have a back wall where there used to be rock, so shafts end flush with the surface
    const orig = mkCanvas(this.W / 2, this.H / 2), og = orig.getContext('2d'); og.scale(.5, .5); og.fillStyle = '#000';
    for (const o of this.ops) if (o.t === 'poly') { og.beginPath(); o.pts.forEach((p, i) => i ? og.lineTo(p[0], p[1]) : og.moveTo(p[0], p[1])); og.closePath(); og.fill(); }
    g.globalCompositeOperation = 'destination-in'; g.drawImage(orig, 0, 0, this.W, this.H);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = t.backTex || .3; g.fillStyle = g.createPattern(this.rockTexture(), 'repeat'); g.fillRect(0, 0, this.W, this.H); g.globalAlpha = 1;
    if (t.bones) { // burial niches with skulls in the crypt walls
      const spots = []; for (const p of this.paths) for (let i = 0; i < p.pts.length - 1; i++) { const a = p.pts[i], b2 = p.pts[i + 1], L = Math.hypot(b2[0] - a[0], b2[1] - a[1]); for (let d = 120; d < L; d += 190) spots.push([lerp(a[0], b2[0], d / L), lerp(a[1], b2[1], d / L) - 6]); }
      for (const b of this.backs) if (b.room) for (let x = b.x + 60; x < b.x + b.w - 60; x += 130) spots.push([x, b.y + b.h * .42]);
      for (const [x, y] of spots) {
        if (this.solid(x, y) || this.solid(x, y + 30) || this.solid(x, y - 30)) continue;
        g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.moveTo(x - 24, y + 18); g.lineTo(x - 24, y - 8); g.arc(x, y - 8, 24, Math.PI, 0); g.lineTo(x + 24, y + 18); g.fill();
        g.strokeStyle = 'rgba(255,240,210,.08)'; g.lineWidth = 3; g.stroke();
        g.globalAlpha = .75; this.skull(g, x - 7, y + 17, 1, false); this.skull(g, x + 8, y + 17, .85, false); g.globalAlpha = 1;
      }
    }
    // timber/steel ribs along tunnels
    if (!t.noRibs) for (const p of this.paths) for (let i = 0; i < p.pts.length - 1; i++) {
      const a = p.pts[i], b = p.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 50; d < L; d += 150) {
        const x = lerp(a[0], b[0], d / L), y = lerp(a[1], b[1], d / L);
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 9, y - p.w, 18, p.w * 2); g.fillStyle = mix(t.back, t.metal[0], .45); g.fillRect(x - 6, y - p.w, 11, p.w * 2); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x - 6, y - p.w, 2, p.w * 2);
      }
    }
    g.globalCompositeOperation = 'source-over';
    for (const b of this.backs) {
      if (b.hole) continue;
      const gr = g.createLinearGradient(0, b.y, 0, b.y + b.h); gr.addColorStop(0, mix(t.back, t.metal[1], .35)); gr.addColorStop(1, t.back);
      g.fillStyle = gr; g.globalAlpha = .93; g.fillRect(b.x, b.y, b.w, b.h); g.globalAlpha = 1;
      for (let x = b.x + 10; x + 78 < b.x + b.w; x += 92) for (let y = b.y + 34; y < b.y + b.h - 60; y += 118) {
        if (rng() < .3) continue;
        g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, 78, 82); g.fillStyle = rgba(t.trim, .05 + rng() * .06); g.fillRect(x + 4, y + 4, 70, 74);
        g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 2; g.strokeRect(x, y, 78, 82);
      }
      g.fillStyle = 'rgba(0,0,0,.3)'; for (let x = b.x; x < b.x + b.w; x += 184) g.fillRect(x, b.y, 10, b.h);
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 6; g.beginPath(); g.moveTo(b.x, b.y + 22); g.lineTo(b.x + b.w, b.y + 22); g.stroke();
    }
    // contact shadow wherever there is a back wall
    g.globalCompositeOperation = 'source-atop';
    const sh = mkCanvas(this.mw, this.mh), shg = sh.getContext('2d'), im = shg.createImageData(this.mw, this.mh);
    for (let i = 0; i < this.dout.length; i++) im.data[i * 4 + 3] = (1 - smooth(0, 13, this.dout[i])) * 150;
    shg.putImageData(im, 0, 0); g.drawImage(sh, 0, 0, this.W, this.H);
    g.globalCompositeOperation = 'source-over';
    // lamp fittings
    for (const l of this.lamps) {
      if (t.torch) { // a wall torch: bracket and wooden handle, the flame is drawn live
        g.fillStyle = '#0c0e16'; g.fillRect(l.x - 7, l.y + 10, 14, 4); g.fillStyle = '#5a3a24'; g.beginPath(); g.moveTo(l.x - 4, l.y + 2); g.lineTo(l.x + 4, l.y + 2); g.lineTo(l.x + 2, l.y + 22); g.lineTo(l.x - 2, l.y + 22); g.fill();
        g.fillStyle = '#2b2b30'; g.fillRect(l.x - 6, l.y - 2, 12, 6); continue;
      }
      g.strokeStyle = '#0c0e16'; g.lineWidth = 3; g.beginPath(); g.moveTo(l.x, l.y - 16); g.lineTo(l.x, l.y); g.stroke();
      g.fillStyle = '#1b1f2b'; g.beginPath(); g.moveTo(l.x - 10, l.y + 2); g.lineTo(l.x - 5, l.y - 6); g.lineTo(l.x + 5, l.y - 6); g.lineTo(l.x + 10, l.y + 2); g.fill();
      g.fillStyle = t.lamp; g.fillRect(l.x - 7, l.y + 2, 14, 4);
    }
  }

  // permanent scorch / bullet marks
  mark(x, y, r, a) {
    const T = this.TILE, s = glowSprite('#0a0608', 1);
    for (let j = Math.max(0, Math.floor((y - r) / T)); j <= Math.min(this.tny - 1, Math.floor((y + r) / T)); j++)
      for (let i = Math.max(0, Math.floor((x - r) / T)); i <= Math.min(this.tnx - 1, Math.floor((x + r) / T)); i++) {
        const q = this.tiles[j * this.tnx + i]; if (!q) continue; const g = q.g;
        g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.drawImage(s, x - r - q.x, y - r - q.y, r * 2, r * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
  }

  paintSky() {
    const t = this.theme, n = this.noise, LW = 2048, LH = 900;
    const sky = this.sky = mkCanvas(960, 540), g = sky.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 540);
    t.sky.forEach(s => gr.addColorStop(s[0], s[1])); g.fillStyle = gr; g.fillRect(0, 0, 960, 540);
    const r = makeRng(this.def.seed * 3);
    for (let i = 0; i < t.stars; i++) { g.fillStyle = `rgba(255,255,255,${r() * .8})`; const s = r() * 1.5 + .3; g.fillRect(r() * 960, Math.pow(r(), 1.6) * 360, s, s); }
    if (t.aurora) {
      g.globalCompositeOperation = 'lighter';
      for (const [col, oy, amp] of [['#2dffb0', 150, 60], ['#38b6ff', 110, 46], ['#b06bff', 190, 40]]) for (let x = 0; x < 960; x += 3) {
        const y = oy + Math.sin(x / 120 + oy) * amp * .6 + (n(x / 70, oy) - .5) * amp, h = 70 + n(x / 22, oy + 4) * 110, a = .03 + .13 * n(x / 12, oy + 8);
        const lg = g.createLinearGradient(0, y - h, 0, y + 14); lg.addColorStop(0, rgba(col, 0)); lg.addColorStop(.8, rgba(col, a)); lg.addColorStop(1, rgba(col, 0));
        g.fillStyle = lg; g.fillRect(x, y - h, 3, h + 14);
      }
      g.globalCompositeOperation = 'source-over';
    }
    const s = t.sun; if (s) { const sx = s.x * 960, sy = s.y * 540, R = s.r * .5;
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6; g.drawImage(glowSprite(s.halo), sx - R * 6, sy - R * 6, R * 12, R * 12); g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over'; g.fillStyle = s.color; g.beginPath(); g.arc(sx, sy, R, 0, TAU); g.fill(); }
    // streaky clouds
    for (let i = 0; i < (t.cave ? 0 : t.clouds || 26); i++) {
      const cx = r() * 960, cy = 90 + r() * 260, w = 80 + r() * 220, a = .04 + r() * .09;
      g.save(); g.translate(cx, cy); g.scale(1, .06 + r() * .06); g.globalAlpha = a; g.drawImage(glowSprite(t.sky[t.sky.length - 1][1], 0), -w, -w, w * 2, w * 2); g.restore();
    }
    this.layers = t.layers.map((L, li) => {
      const c = mkCanvas(LW, LH), q = c.getContext('2d'), P = L.f, rr = makeRng(this.def.seed + li * 17), hAt = x => {
        const u = x / LW * P;
        let v = n(u, li * 7 + 2, P) * .6 + n(u * 2, li * 7 + 3, P * 2) * .28 + n(u * 6, li * 7 + 5, P * 6) * .12;
        if (L.style === 'mesa') { const s2 = Math.floor(v * 5) / 5; v = lerp(s2, v, .22) + smooth(.7, 1, (v * 5) % 1) * .2; }
        if (L.style === 'peak') v = Math.pow(1 - Math.abs(n(u, li * 7 + 2, P) * 2 - 1), 1.3) * .72 + n(u * 4, li + 9, P * 4) * .2 + n(u * 14, li + 4, P * 14) * .08;
        if (L.style === 'hill') v += Math.abs(Math.sin(x / LW * TAU * 46)) * .035 + n(u * 22, 6, P * 22) * .06;
        if (L.style === 'dune') { const a = (u * 1.6 + n(u * .5, li, P * .5) * 2) % 1; v = n(u, li * 7 + 2, P) * .5 + Math.pow(Math.sin(a * Math.PI), 1.6) * .35; }
        return LH - L.base - v * L.amp;
      };
      if (L.style === 'tower') for (let i = 0; i < 15; i++) { // derelict rigs on the skyline
        const x = 60 + rr() * (LW - 160), y = hAt(x) + 30, w = 22 + rr() * 50, h = 90 + rr() * 220;
        q.fillStyle = L.color; q.fillRect(x, y - h, w, h + 10); q.fillRect(x - 8, y - h * .72, w + 16, 9); q.fillRect(x + w * .4, y - h - 34, 3, 36);
        if (rr() < .5) { q.fillRect(x + w, y - h * .9, 50, 5); q.fillRect(x + w + 44, y - h * .9, 3, 46); }
        q.fillStyle = rgba(t.lamp, .75); for (let k = 0; k < 7; k++) if (rr() < .5) q.fillRect(x + 5 + rr() * (w - 10), y - h + 12 + rr() * (h - 30), 3, 4);
      }
      const lg = q.createLinearGradient(0, LH - L.base - L.amp, 0, LH); lg.addColorStop(0, L.color); lg.addColorStop(1, L.foot);
      q.fillStyle = lg; q.beginPath(); q.moveTo(0, LH); for (let x = 0; x <= LW; x += 3) q.lineTo(x, hAt(x % LW)); q.lineTo(LW, LH); q.fill();
      if (L.cap) { // snow caps with a ragged lower edge
        const snow = LH - L.base - L.amp * .34, low = x => { const y = hAt(x), d = clamp(snow - y, 0, 200) * .55; return y + d * (.45 + 1.1 * n(x / LW * P * 9, 61, P * 9)); };
        q.fillStyle = rgba(L.cap, .8); q.beginPath(); for (let x = 0; x <= LW; x += 3) { const y = hAt(x % LW); x ? q.lineTo(x, y) : q.moveTo(x, y); } for (let x = LW; x >= 0; x -= 3) q.lineTo(x, low(x % LW)); q.fill();
      } else if (t.sun) { q.strokeStyle = rgba(t.sun.halo, .4); q.lineWidth = 2.5; q.beginPath(); for (let x = 0; x <= LW; x += 3) { const y = hAt(x % LW); x ? q.lineTo(x, y) : q.moveTo(x, y); } q.stroke(); }
      return { c, ...L, LW, LH };
    });
  }
}
