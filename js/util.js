'use strict';
// ---------- shared helpers (classic scripts: every top-level name is visible to later files) ----------
// older Safari has no roundRect
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(+r || 0, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = a => a[(Math.random() * a.length) | 0];
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 2D value noise whose lattice wraps every `period` units, so textures tile cleanly
function makeNoise(seed) {
  const r = makeRng(seed), tab = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) tab[i] = r();
  const at = (x, y, p) => {
    x = ((x % p) + p) % p; y = ((y % p) + p) % p;
    return tab[(Math.imul(x, 374761) + Math.imul(y, 668265)) >>> 3 & 4095 ^ ((x * 31 + y * 57) & 4095)];
  };
  return (x, y, p = 4096) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(at(xi, yi, p), at(xi + 1, yi, p), fx), lerp(at(xi, yi + 1, p), at(xi + 1, yi + 1, p), fx), fy);
  };
}

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0);
  return c;
}

const _hexCache = new Map();
function hexRgb(h) {
  let v = _hexCache.get(h);
  if (!v) {
    const n = parseInt(h.slice(1), 16);
    v = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    _hexCache.set(h, v);
  }
  return v;
}
const rgba = (h, a) => { const c = hexRgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
function mix(h1, h2, t) {
  const a = hexRgb(h1), b = hexRgb(h2);
  const f = i => Math.round(lerp(a[i], b[i], t)).toString(16).padStart(2, '0');
  return '#' + f(0) + f(1) + f(2);
}

// parametric t of first hit along a segment, or -1
function segCircle(x0, y0, x1, y1, cx, cy, r) {
  const dx = x1 - x0, dy = y1 - y0, fx = x0 - cx, fy = y0 - cy;
  const c = fx * fx + fy * fy - r * r;
  if (c <= 0) return 0;
  const a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), d = b * b - 4 * a * c;
  if (d < 0 || a === 0) return -1;
  const t = (-b - Math.sqrt(d)) / (2 * a);
  return t >= 0 && t <= 1 ? t : -1;
}
function segBox(x0, y0, x1, y1, l, tp, r, b) {
  let t0 = 0, t1 = 1;
  const dx = x1 - x0, dy = y1 - y0;
  for (const [p, d, lo, hi] of [[x0, dx, l, r], [y0, dy, tp, b]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return -1; continue; }
    let a = (lo - p) / d, c = (hi - p) / d;
    if (a > c) { const q = a; a = c; c = q; }
    if (a > t0) t0 = a;
    if (c < t1) t1 = c;
    if (t0 > t1) return -1;
  }
  return t0;
}

// two-bone IK: returns the joint position
function ik(x0, y0, x1, y1, l1, l2, bend) {
  let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 0.001;
  const dd = Math.min(d, l1 + l2 - 0.01);
  const a = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1));
  const b = Math.atan2(dy, dx) + a * bend;
  return [x0 + Math.cos(b) * l1, y0 + Math.sin(b) * l1];
}

const store = {
  get(k, d) { try { const v = localStorage.getItem('deadshot.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('deadshot.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked: settings last for this visit only */ } },
};

// soft round sprites, cached per colour
const _glow = new Map();
function glowSprite(color, hard = 0) {
  const key = color + hard;
  let c = _glow.get(key);
  if (c) return c;
  c = mkCanvas(128, 128);
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, rgba(color, 1));
  gr.addColorStop(0.18 + hard * 0.3, rgba(color, 0.62 + hard * 0.3));
  gr.addColorStop(0.5 + hard * 0.25, rgba(color, 0.18));
  gr.addColorStop(1, rgba(color, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  _glow.set(key, c);
  return c;
}
