'use strict';
// ---------- heroes: eight original fighters, each with its own head, armour, back gear and a trailing part ----------
// The armour colour you pick (or your team's colour) is always the main garment, so friend and foe still read at a glance.
// Palette keys: col/lt/dk = armour colour; m/mL/mD = the hero's own material; s/sD = a second material; see heroPal.
const HEROES = [
  {
    id: 'bulwark', name: 'Bulwark', blurb: 'Siege mech. Wheels on the shoulders, exhaust stacks on the back.',
    arm: ['m', 'mD'], leg: ['m', 'mD'], legW: 8.4, joints: true, hand: 'mech', foot: 'mech', torso: 'mech', pack: 'stacks', shoulder: 'wheel', glow: [1, -8, 16, 9, 'visor'],
    pal: col => ({ m: '#a9b4c6', mL: '#e6ecf5', mD: '#5f6a82', s: '#2c3244', sD: '#1c2030', visor: mix(col, '#c8fbff', .65) }),
  },
  {
    id: 'corvus', name: 'Corvus', blurb: 'Crow scout. Feather cloak, steel beak, sees you first.', tail: 'feathers', wings: 'crow',
    arm: ['col', 'mD'], leg: ['pants', 'pantsD'], hand: 'glove', foot: 'talon', torso: 'corvus', pack: 'jet', shoulder: 'feather', glow: [1, -7, 10, 9, 'eye'],
    pal: col => ({ m: '#2b3043', mL: '#4f5876', mD: '#181b28', s: '#9aa3ba', sD: '#566079', eye: mix(col, '#ffffff', .35), pack: '#2f3447', packL: '#4f5876', glove: '#2b3043', gloveD: '#1d2030' }),
  },
  {
    id: 'ignis', name: 'Ignis', blurb: 'Phoenix knight. Flame crest, fire wings, never stays down.', tail: 'flame', wings: 'fire',
    arm: ['col', 'dk'], leg: ['pants', 'pantsD'], hand: 'glove', foot: 'talon', torso: 'ignis', pack: 'jet', shoulder: 'flame', glow: [-16, -34, 30, 30, '#ff9a3c'],
    pal: () => ({ m: '#ff9a32', mL: '#ffe07a', mD: '#e0532a', s: '#ffd34a', sD: '#c98a1a', glove: '#b8401f', gloveD: '#8e3018', pack: '#7a3a22', packL: '#b5603a' }),
  },
  {
    id: 'ronin', name: 'Ronin', blurb: 'Masked swordsman with a wild white mane.', tail: 'mane',
    arm: ['m', 'mD'], leg: ['pants', 'pantsD'], hand: 'glove', foot: 'boot', torso: 'ronin', pack: 'jet', shoulder: 'sode',
    pal: () => ({ m: '#30333f', mL: '#4c5163', mD: '#1d1f29', s: '#eef1f7', sD: '#aab2c6', skin: '#e9b48e', glove: '#2a2c38', gloveD: '#1d1f29', boot: '#1f212b', bootL: '#2f3240' }),
  },
  {
    id: 'skarn', name: 'Skarn', blurb: 'Raider in a horned skull mask and a wolf-fur cloak.', tail: 'fur',
    arm: ['skin', 'skinD'], leg: ['pants', 'pantsD'], hand: 'wrap', foot: 'boot', torso: 'skarn', pack: 'shield', shoulder: 'steel',
    pal: () => ({ m: '#5d5048', mL: '#8a7a6c', mD: '#3a302b', s: '#f3ead8', sD: '#cbbd9f', skin: '#c99572', hair: '#7a3a22', boot: '#3b2c24', bootL: '#5a4436' }),
  },
  {
    id: 'aurum', name: 'Aurum', blurb: 'Golden knight. The visor glows when it is angry, which is always.', tail: 'cape',
    arm: ['m', 'mD'], leg: ['pants', 'pantsD'], hand: 'gold', foot: 'boot', torso: 'aurum', pack: 'jet', shoulder: 'gold', glow: [2, -6, 14, 9, '#fff2a8'],
    pal: () => ({ m: '#e7b23a', mL: '#ffe58c', mD: '#9f6914', s: '#f4ead6', sD: '#c9b994', boot: '#8a5a12', bootL: '#c48d22', pack: '#a77418', packL: '#e7b23a', glove: '#e7b23a', gloveD: '#9f6914' }),
  },
  {
    id: 'drako', name: 'Drako', blurb: 'Young dragon. Small wings, long tail, big attitude.', tail: 'dragon', wings: 'dragon',
    arm: ['col', 'dk'], leg: ['col', 'dk'], hand: 'claw', foot: 'claw', torso: 'drako', pack: 'jet', shoulder: 'spike', glow: [3, -9, 8, 8, '#ffd34a'],
    pal: col => ({ m: mix(col, '#1d1433', .5), s: '#f6d9a2', sD: '#d9ae6a', horn: '#f4ead6' }),
  },
  {
    id: 'shade', name: 'Shade', blurb: 'Hooded rogue. Quiet feet, loud guns.', tail: 'scarf',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'glove', foot: 'boot', torso: 'shade', pack: 'jet', shoulder: 'none',
    pal: col => ({ m: mix(col, '#232838', .66), mL: mix(col, '#3a4258', .45), mD: mix(col, '#12141e', .78), s: '#262b3b', skin: '#d9a47e', glove: '#262b3b', gloveD: '#1a1d29', boot: '#1f2333', bootL: '#343b50' }),
  },
];
// trailing parts, simulated as a short rope in Player.anim. at: where it hangs from
const TAILS = {
  scarf: { at: 'neck', grav: 420, push: 160, L: 5.4, W: [6.2, 5.8, 5.4, 5, 4.6, 4.2], col: 'col' },
  cape: { at: 'neck', grav: 520, push: 130, L: 5.8, W: [12, 15, 16.5, 17, 16, 13], col: 'dk', in: 'col' },
  fur: { at: 'neck', grav: 520, push: 120, L: 5.2, W: [12, 14, 14.5, 13.5, 11.5, 8], col: 'm', in: 'mL', tuft: true },
  feathers: { at: 'neck', grav: 470, push: 150, L: 5.6, W: [10, 12, 12.5, 11.5, 9, 5.5], col: 'm', in: 'mL', notch: true },
  mane: { at: 'head', grav: 280, push: 230, L: 5.2, W: [11, 10.5, 9, 7.5, 5.5, 3.2], col: 's', in: 'sD' },
  flame: { at: 'hip', grav: -200, push: 230, L: 5.4, W: [6, 8, 8.5, 7.5, 5.5, 3], flame: true },
  dragon: { at: 'hip', grav: 300, push: 200, L: 5.8, W: [8.5, 7.5, 6.4, 5.2, 4, 2.6], col: 'col', in: 'lt', spade: true },
};
const _pal = new Map();
function heroPal(col, H, flash = 0) {
  const key = col + H.id + flash; let p = _pal.get(key); if (p) return p;
  const f = c => flash ? mix(c, '#ffffff', flash) : c;
  p = {
    col, lt: mix(col, '#ffffff', .42), dk: mix(col, '#1d1433', .34), pants: mix(col, '#1a1d2e', .55), pantsD: mix(col, '#12141f', .68),
    boot: '#2a2f42', bootL: '#4a5270', glove: '#3a4058', gloveD: '#2a2e42', metal: '#c9d1dd', metalD: '#7d889b', pack: '#4b546c', packL: '#6f7a96',
    skin: '#f1c29a', hair: '#2a1a24', white: '#ffffff', m: '#555', mL: '#888', mD: '#333', s: '#ddd', sD: '#aaa',
  };
  Object.assign(p, H.pal ? H.pal(col) : {});
  if (!p.skinD) p.skinD = mix(p.skin, '#5a2a1a', .25);
  for (const k in p) p[k] = f(p[k]);
  if (_pal.size > 400) _pal.clear(); _pal.set(key, p); return p;
}

// ---- small drawing helpers ----
function vgrad(c, y0, y1, a, b, d) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(d ? .5 : 1, b); if (d) g.addColorStop(1, d); return g; }
function inked(c, fill, lw = 3.2) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); c.fillStyle = fill; c.fill(); }
// a feather / leaf / flame tongue from (x, y) pointing at angle a, length l, half-width w
function leafPath(c, x, y, l, w, a) {
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v];
  const p1 = P(l * .45, -w), p2 = P(l, 0), p3 = P(l * .45, w);
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); c.quadraticCurveTo(p3[0], p3[1], x, y); c.closePath();
}
function leaf(c, x, y, l, w, a, fill, lw = 1.6) { leafPath(c, x, y, l, w, a); inked(c, fill, lw); }
// a horn as a tapered curve through points
function horn(c, pts, w0, col, colD) {
  for (const [ex, cl] of [[3, INK], [0, col]]) {
    c.strokeStyle = cl; c.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) { c.lineWidth = w0 * (1 - (i - 1) / pts.length) + ex; c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke(); }
  }
  c.strokeStyle = colD; c.lineWidth = 1.1; c.beginPath(); for (let i = 1; i < pts.length - 1; i++) { const q = pts[i]; c.moveTo(q[0] - 1.5, q[1] - 1); c.lineTo(q[0] + 1.5, q[1] + 1); } c.stroke();
}
function xEye(c, x, y, col = INK) { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 2, y - 2); c.lineTo(x + 2, y + 2); c.moveTo(x + 2, y - 2); c.lineTo(x - 2, y + 2); c.stroke(); }
// a sharp, narrow eye (ronin, shade)
function sharpEye(c, o, x, y, s = 1, iris = INK) {
  if (o.dead) return xEye(c, x, y);
  if (o.blink || o.hurt) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 2.4, y + .4); c.lineTo(x + 2.4, y - .2); c.stroke(); return; }
  const ly = clamp(Math.sin(o.look || 0), -1, 1) * .6;
  path(c, [[x - 2.8 * s, y - 1.4], [x + 2.6 * s, y - 2.2], [x + 2.2 * s, y + 1.2], [x - 2.4 * s, y + .9]]); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
  circ(c, x + .8, y - .4 + ly, 1.45 * s, iris); circ(c, x + 1.2, y - 1 + ly, .5, '#ffffff');
}

// ---- trailing parts ----
function drawTail(c, s, H, P) {
  const T = TAILS[H.tail]; if (!T) return; const n = s.length, W = T.W;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (T.flame) { // phoenix tail: hot near the body, red at the tips
    const cols = ['#ffe680', '#ffc23e', '#ff9a32', '#ff7a2a', '#ef5a2a', '#d23f2a'];
    c.strokeStyle = INK; for (let i = 1; i < n; i++) { c.lineWidth = W[i - 1] + 3; c.beginPath(); c.moveTo(s[i - 1].x, s[i - 1].y); c.lineTo(s[i].x, s[i].y); c.stroke(); }
    for (let i = n - 1; i >= 1; i--) { c.strokeStyle = cols[i - 1]; c.lineWidth = W[i - 1]; c.beginPath(); c.moveTo(s[i - 1].x, s[i - 1].y); c.lineTo(s[i].x, s[i].y); c.stroke(); }
    const e = s[n - 1], d = s[n - 2], a = Math.atan2(e.y - d.y, e.x - d.x);
    for (const k of [-.5, .5]) leaf(c, e.x, e.y, 10, 2.6, a + k, '#ff7a2a', 1.4);
    return;
  }
  const col = P[T.col], inner = T.in ? P[T.in] : null;
  for (const [ex, cl] of [[3.4, INK], [0, col]]) { c.strokeStyle = cl; for (let i = 1; i < n; i++) { c.lineWidth = W[i - 1] + ex; c.beginPath(); c.moveTo(s[i - 1].x, s[i - 1].y); c.lineTo(s[i].x, s[i].y); c.stroke(); } }
  if (inner) { c.strokeStyle = inner; c.globalAlpha = .55; for (let i = 1; i < n; i++) { c.lineWidth = W[i - 1] * .35; c.beginPath(); c.moveTo(s[i - 1].x, s[i - 1].y - 1); c.lineTo(s[i].x, s[i].y - 1); c.stroke(); } c.globalAlpha = 1; }
  if (T.notch || T.tuft) { // feather or fur ends hanging off the edge
    for (let i = 2; i < n; i++) { const a = Math.atan2(s[i].y - s[i - 1].y, s[i].x - s[i - 1].x); leaf(c, s[i].x, s[i].y, W[i - 1] * .9, W[i - 1] * .28, a + .5, i % 2 ? P.m : P.mD, 1.2); }
  }
  if (T.spade) { const e = s[n - 1], d = s[n - 2], a = Math.atan2(e.y - d.y, e.x - d.x); leaf(c, e.x - Math.cos(a) * 2, e.y - Math.sin(a) * 2, 11, 4.4, a, P.dk, 1.6); for (let i = 1; i < n - 1; i++) leaf(c, s[i].x, s[i].y, 5, 1.8, Math.atan2(s[i + 1].y - s[i - 1].y, s[i + 1].x - s[i - 1].x) - Math.PI / 2, P.s, 1); }
  if (H.tail === 'scarf') { c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 2; for (let i = 2; i < n; i += 2) { c.beginPath(); c.moveTo(s[i].x - 2, s[i].y - 2); c.lineTo(s[i].x + 2, s[i].y + 2); c.stroke(); } }
}

// ---- wings, drawn in the torso's frame (x forward) behind everything else ----
function drawWings(c, H, P, q) {
  const s = clamp(q.jet * 1.3 + (q.air ? .25 : 0), 0, 1), flap = Math.sin(q.t * (8 + 8 * s)) * (.08 + .22 * s);
  if (H.wings === 'dragon') {
    const r = [-6, -9], L = [23, 28, 21], tips = L.map((l, i) => { const a = lerp(1.9 + i * .3, 2.75 + i * .42, s) + flap; return [r[0] + Math.cos(a) * l * (.75 + .25 * s), r[1] + Math.sin(a) * l * (.75 + .25 * s)]; });
    c.beginPath(); c.moveTo(r[0], r[1]); c.lineTo(tips[0][0], tips[0][1]);
    for (let i = 1; i < 3; i++) { const a = tips[i - 1], b = tips[i]; c.quadraticCurveTo((a[0] + b[0]) / 2 * .8 + r[0] * .2, (a[1] + b[1]) / 2 * .8 + r[1] * .2, b[0], b[1]); }
    c.closePath(); inked(c, mix(P.col, '#ff9a5a', .25), 2.6);
    c.save(); c.clip(); c.fillStyle = 'rgba(20,10,40,.22)'; c.fillRect(r[0] - 30, r[1], 40, 30); c.restore();
    for (const t of tips) { c.strokeStyle = INK; c.lineWidth = 3.4; c.beginPath(); c.moveTo(r[0], r[1]); c.lineTo(t[0], t[1]); c.stroke(); c.strokeStyle = P.lt; c.lineWidth = 1.5; c.stroke(); circ(c, t[0], t[1], 1.6, P.s); }
    return;
  }
  const fire = H.wings === 'fire', n = 5;
  for (let i = n - 1; i >= 0; i--) {
    const a = lerp(1.75 + i * .2, 3.3 + i * .24, s) + flap * (1 + i * .15), l = (fire ? 15 : 16) + i * 2.6 + s * 4;
    if (fire) { leafPath(c, -8, -7, l, 3.6, a); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); const g = c.createLinearGradient(-8, -7, -8 + Math.cos(a) * l, -7 + Math.sin(a) * l); g.addColorStop(0, '#ff7a2a'); g.addColorStop(.6, '#ffb83e'); g.addColorStop(1, '#fff0a0'); c.fillStyle = g; c.fill(); }
    else leaf(c, -8, -7, l, 3.4, a, i % 2 ? P.m : P.mL, 1.6);
  }
}

// ---- back gear in the torso's frame ----
function drawPack(c, H, P) {
  if (H.pack === 'stacks') { // twin exhaust stacks
    rr(c, -19, -6.5, 12, 22, 4.5, INK); rr(c, -17.4, -5, 8.8, 18.6, 3.4, P.s);
    for (const x of [-21, -14.6]) {
      rr(c, x - 1.5, -19, 7.4, 36, 2.6, INK); c.fillStyle = vgrad(c, -18, 16, P.mL, P.m, P.mD); rrPath(c, x, -17.5, 4.4, 33, 1.6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x + .8, -16, 1.1, 28); rr(c, x - 1, -20.5, 6.4, 3.4, 1.2, P.sD); rr(c, x - .5, 6, 5.4, 2.4, .8, P.col);
    }
    return;
  }
  rr(c, -19, -6.5, 12, 22, 4.5, INK); rr(c, -17.4, -5, 8.8, 18.6, 3.4, P.pack); c.fillStyle = P.packL; c.fillRect(-16.2, -3.6, 2.2, 14.5); c.fillStyle = P.col; c.fillRect(-17.4, 1.5, 8.8, 3.6); c.fillStyle = INK; c.fillRect(-16.6, 13, 7.2, 4.8);
  if (H.pack === 'shield') { // round wooden shield slung over the pack
    circ(c, -13, 1, 13.6, INK); c.fillStyle = vgrad(c, -12, 14, '#a06a3e', '#6e4426'); c.beginPath(); c.arc(-13, 1, 12, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(-13, 1, 12, 0, TAU); c.clip(); c.fillStyle = P.col; c.beginPath(); c.moveTo(-13, 1); c.arc(-13, 1, 12, -1.2, -.2); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-13, 1); c.arc(-13, 1, 12, 1.95, 2.95); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(40,20,10,.45)'; c.lineWidth = 1; c.beginPath(); for (let x = -22; x < -4; x += 4.2) { c.moveTo(x, -12); c.lineTo(x, 14); } c.stroke(); c.restore();
    c.strokeStyle = '#9aa3b5'; c.lineWidth = 2.2; c.beginPath(); c.arc(-13, 1, 11, 0, TAU); c.stroke(); circ(c, -13, 1, 4.4, INK); circ(c, -13, 1, 3.2, '#c9d1dd'); circ(c, -13.8, .2, 1, '#ffffff');
  }
}

// ---- torso, in its own frame: x forward, y down, about -10.5 (neck) to 15.5 (hips) ----
function drawTorso(c, H, P) {
  const body = (top, mid, bot) => { torsoPath(c); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke(); c.fillStyle = vgrad(c, -10, 16, top, mid, bot); c.fill(); };
  const belt = (col, buckle) => { c.fillStyle = INK; c.fillRect(-12, 10.4, 25, 4.4); c.fillStyle = col; c.fillRect(-11, 11.1, 23, 3); if (buckle) { rr(c, 2.4, 9.9, 5.6, 5.4, 1.4, INK); rr(c, 3.3, 10.8, 3.8, 3.6, .8, buckle); } };
  const side = () => { c.fillStyle = 'rgba(18,8,40,.24)'; c.beginPath(); c.ellipse(-11, 5, 6, 15, 0, 0, TAU); c.fill(); };
  switch (H.torso) {
    case 'mech': {
      path(c, [[-12, -11], [11, -11], [14.5, -3], [10, 8], [9, 15.5], [-8, 15.5], [-10, 8], [-14, -3]]); inked(c, vgrad(c, -11, 16, P.mL, P.m, P.mD), 3.4);
      c.save(); c.clip();
      path(c, [[-11, -10], [12, -10], [13.5, -3.5], [1.5, 2], [-13, -3.5]]); inked(c, vgrad(c, -10, 2, P.lt, P.col, P.dk), 1.6);
      c.fillStyle = INK; c.fillRect(.6, -10, 1.4, 11.5); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-8, -8.6, 7, 1.3); c.fillRect(3.5, -8.6, 7, 1.3);
      c.fillStyle = P.s; for (const y of [5, 8.4, 11.8]) c.fillRect(-8, y, 17, 1.7);
      c.restore();
      circ(c, 1.3, 4.2, 3.4, INK); circ(c, 1.3, 4.2, 2.3, P.visor); circ(c, .7, 3.6, .8, '#ffffff');
      return;
    }
    case 'corvus': {
      body(P.lt, P.col, P.dk); c.save(); c.clip(); side(); c.restore(); belt(P.mD, P.s);
      c.strokeStyle = P.mD; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-7, -8); c.lineTo(8, 10); c.stroke();
      for (let i = 0; i < 7; i++) leaf(c, -11 + i * 3.4, -10.5 + Math.abs(i - 3) * .4, 10 - Math.abs(i - 3) * .8, 2.6, Math.PI / 2 + (i - 3) * .08, i % 2 ? P.m : P.mL, 1.3);
      return;
    }
    case 'ignis': {
      body(P.lt, P.col, P.dk); c.save(); c.clip(); side(); c.restore(); belt(P.sD, P.mL);
      path(c, [[2.5, 6], [-1.5, 1], [.5, -3], [1.6, .4], [3.2, -6], [5.6, -1.5], [6.6, -4], [8.2, 1.5], [6.6, 6]]); inked(c, vgrad(c, -6, 6, '#fff0a0', '#ffb83e', '#ff7a2a'), 1.4);
      for (let i = 0; i < 5; i++) leaf(c, -8 + i * 3.6, -9.5, 7, 2.2, -Math.PI / 2 - .5 + i * .12, i % 2 ? '#ffb83e' : '#ff7a2a', 1.2);
      return;
    }
    case 'ronin': {
      body(P.mL, P.m, P.mD);
      c.save(); torsoPath(c); c.clip(); side();
      path(c, [[-12, -12], [12, -12], [12, -3], [-12, -3]]); c.fillStyle = vgrad(c, -12, -3, P.lt, P.col); c.fill(); c.fillStyle = INK; c.fillRect(-12, -3.6, 25, 1.3);
      for (let y = 0; y < 10; y += 3.2) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(-12, y, 25, 1.1); c.fillStyle = P.col; for (let x = -9; x < 11; x += 4) c.fillRect(x, y - 1.2, 1.1, 2.4); }
      c.restore();
      c.fillStyle = INK; c.fillRect(-12, 9.6, 25, 5.4); c.fillStyle = '#ece6d8'; c.fillRect(-11, 10.3, 23, 4); c.fillStyle = P.col; c.fillRect(-11, 11.6, 23, 1.4);
      return;
    }
    case 'skarn': {
      body(P.lt, P.col, P.dk); c.save(); c.clip(); side(); c.strokeStyle = '#5a3c28'; c.lineWidth = 3; c.beginPath(); c.moveTo(-9, -9); c.lineTo(10, 11); c.moveTo(9, -9); c.lineTo(-8, 11); c.stroke(); c.restore();
      belt('#5a3c28', '#c9d1dd');
      // wolf fur over the shoulders
      const fur = []; for (let i = 0; i <= 10; i++) { const x = -15 + i * 2.9; fur.push([x, i % 2 ? -1.5 + Math.abs(i - 5) * .4 : 2 - Math.abs(i - 5) * .5]); }
      path(c, [[-15, -12], [-2, -15], [13, -12], ...fur.reverse()]); inked(c, vgrad(c, -15, 2, P.mL, P.m, P.mD), 2.6);
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1; c.beginPath(); for (let x = -12; x < 11; x += 3) { c.moveTo(x, -11); c.lineTo(x + 1.4, -4); } c.stroke();
      return;
    }
    case 'aurum': {
      body(P.mL, P.m, P.mD);
      c.save(); torsoPath(c); c.clip(); side();
      path(c, [[-3, -1], [7, -1], [8, 17], [-4, 17]]); inked(c, vgrad(c, -1, 17, P.lt, P.col, P.dk), 1.6);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-8, -6); c.quadraticCurveTo(1, -2, 10, -6); c.stroke();
      c.restore();
      path(c, [[2, 1.5], [4.2, 4.5], [2, 7.5], [-.2, 4.5]]); inked(c, P.mL, 1.3); belt(P.mD, P.mL);
      return;
    }
    case 'drako': {
      body(P.lt, P.col, P.dk);
      c.save(); torsoPath(c); c.clip(); side();
      c.beginPath(); c.ellipse(7, 4, 7, 14, 0, 0, TAU); c.fillStyle = vgrad(c, -10, 16, P.s, P.sD); c.fill(); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke();
      c.fillStyle = 'rgba(120,70,20,.35)'; for (let y = -6; y < 14; y += 3.4) c.fillRect(1, y, 14, 1);
      c.strokeStyle = 'rgba(10,5,30,.25)'; c.lineWidth = 1; for (let y = -8; y < 14; y += 4) for (let x = -11; x < 0; x += 4) { c.beginPath(); c.arc(x + (y % 8 ? 2 : 0), y, 2, 0, Math.PI); c.stroke(); }
      c.restore(); belt('#5a3c28', '#c9d1dd');
      return;
    }
    case 'shade': {
      body(P.mL, P.m, P.mD);
      c.save(); torsoPath(c); c.clip(); side();
      c.strokeStyle = P.col; c.lineWidth = 3.6; c.beginPath(); c.moveTo(-9, -9); c.lineTo(9, 10); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-2, -10); c.lineTo(5, -1); c.lineTo(10, -10); c.stroke();
      c.restore(); belt(P.col, P.mL); rr(c, -9, 8, 5, 6, 1.2, INK); rr(c, -8.2, 8.8, 3.4, 4.4, .8, '#5a3c28');
      return;
    }
  }
  body(P.lt, P.col, P.dk); belt(INK, '#ffd23e');
}

// ---- front shoulder (over the front arm) ----
function drawShoulder(c, H, P, sh) {
  const [x, y] = sh;
  switch (H.shoulder) {
    case 'wheel': {
      circ(c, x - .5, y - 1, 8.6, INK); circ(c, x - .5, y - 1, 7.2, '#262a36');
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1.6; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.moveTo(x - .5 + Math.cos(a) * 5.4, y - 1 + Math.sin(a) * 5.4); c.lineTo(x - .5 + Math.cos(a) * 7, y - 1 + Math.sin(a) * 7); c.stroke(); }
      circ(c, x - .5, y - 1, 4.6, P.mL); circ(c, x - .5, y - 1, 3, P.col); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; circ(c, x - .5 + Math.cos(a) * 3.8, y - 1 + Math.sin(a) * 3.8, .7, INK); } circ(c, x - 1.3, y - 1.9, .9, '#ffffff');
      return;
    }
    case 'gold': {
      c.beginPath(); c.ellipse(x, y - .5, 9, 7.5, 0, Math.PI * 1.02, Math.PI * 2.0); c.lineTo(x + 8, y + 4); c.quadraticCurveTo(x, y + 6.5, x - 9, y + 3); c.closePath(); inked(c, vgrad(c, y - 8, y + 6, P.mL, P.m, P.mD), 2.6);
      c.strokeStyle = 'rgba(80,40,0,.55)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x - 7.5, y + .5); c.quadraticCurveTo(x, y + 2.8, x + 7.5, y + .8); c.stroke(); circ(c, x - 2, y - 4, 1.2, '#fff6c8');
      return;
    }
    case 'steel': {
      for (let i = 2; i >= 0; i--) { rrPath(c, x - 7.5 + i * .4, y - 6 + i * 3.6, 14, 6, 3); inked(c, vgrad(c, y - 6 + i * 3.6, y + i * 3.6, '#dfe5ee', '#8d97aa'), 1.8); }
      circ(c, x + 3, y - 3.5, .9, INK);
      return;
    }
    case 'sode': {
      rrPath(c, x - 6.5, y - 4, 12.5, 12, 2.2); inked(c, vgrad(c, y - 4, y + 8, P.mL, P.m), 2.2);
      c.fillStyle = P.col; for (let yy = y - 1; yy < y + 8; yy += 3) { c.fillRect(x - 5.6, yy, 10.8, 1); } circ(c, x, y - 3.5, 3, INK); circ(c, x, y - 3.5, 1.8, P.col);
      return;
    }
    case 'feather': {
      for (let i = 0; i < 3; i++) leaf(c, x + 2 - i * 2.2, y - 3 + i, 11 - i, 2.8, Math.PI / 2 + .35 + i * .22, i % 2 ? P.mL : P.m, 1.3);
      circ(c, x + .5, y - .5, 5, INK); circ(c, x + .5, y - .5, 3.6, P.m);
      return;
    }
    case 'flame': {
      for (let i = 0; i < 2; i++) leaf(c, x - 1, y - 2, 10 - i * 2, 2.6, -Math.PI / 2 - .9 - i * .4, i ? '#ffb83e' : '#ff7a2a', 1.3);
      c.beginPath(); c.ellipse(x, y - .5, 7, 5.6, 0, Math.PI, TAU); c.closePath(); inked(c, vgrad(c, y - 6, y, '#ffe58c', '#d39a2a'), 2.2);
      return;
    }
    case 'spike': {
      for (const dx of [-3, 2]) { path(c, [[x + dx - 2, y - 4], [x + dx - 1, y - 11], [x + dx + 2.4, y - 4]]); inked(c, P.horn, 1.4); }
      c.beginPath(); c.ellipse(x, y - .5, 7.4, 6, 0, 0, TAU); inked(c, vgrad(c, y - 6, y + 5, P.lt, P.col, P.dk), 2.4);
      return;
    }
  }
  circ(c, x + .5, y - .5, 5.6, INK); circ(c, x + .5, y - .5, 4, P[H.arm[0]]); circ(c, x - .4, y - 1.8, 1.4, 'rgba(255,255,255,.4)');
}
function drawHand(c, p, H, P, back) {
  const [x, y] = p;
  switch (H.hand) {
    case 'mech': rr(c, x - 5, y - 5, 10, 10, 2.8, INK); rr(c, x - 3.6, y - 3.6, 7.2, 7.2, 1.8, back ? P.mD : P.m); c.fillStyle = INK; c.fillRect(x - 3.6, y - .4, 7.2, 1); return;
    case 'gold': circ(c, x, y, 5, INK); circ(c, x, y, 3.6, back ? P.mD : P.m); circ(c, x - .9, y - 1, 1.1, '#fff6c8'); return;
    case 'claw': circ(c, x, y, 4.8, INK); circ(c, x, y, 3.4, back ? P.dk : P.col); c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x + 2, y + 1); c.lineTo(x + 5, y + 3); c.stroke(); c.strokeStyle = P.horn; c.lineWidth = 1.3; c.stroke(); return;
    case 'wrap': circ(c, x, y, 4.6, INK); circ(c, x, y, 3.2, back ? P.skinD : P.skin); c.strokeStyle = '#ece4d0'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 3, y - 1); c.lineTo(x + 3, y + 1); c.moveTo(x - 3, y + 1.6); c.lineTo(x + 2, y + 3); c.stroke(); return;
  }
  glove(c, p, P, back);
}
function drawFoot(c, f, H, P, back) {
  switch (H.foot) {
    case 'mech': {
      rrPath(c, f[0] - 7, f[1] - 10, 18, 10.5, 3); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.fillStyle = back ? P.mD : P.m; c.fill();
      c.fillStyle = back ? P.dk : P.col; c.fillRect(f[0] + 4, f[1] - 8.5, 5.5, 4.5); c.fillStyle = INK; c.fillRect(f[0] - 6.5, f[1] - 2.4, 17, 2.4); return;
    }
    case 'talon': {
      c.lineCap = 'round';
      for (const [ex, cl] of [[2.6, INK], [0, back ? P.sD : P.s]]) { c.strokeStyle = cl; c.lineWidth = 2.4 + ex; c.beginPath(); c.moveTo(f[0], f[1] - 4); c.lineTo(f[0] + 8, f[1] - .6); c.moveTo(f[0], f[1] - 4); c.lineTo(f[0] + 4, f[1]); c.moveTo(f[0], f[1] - 4); c.lineTo(f[0] - 4.5, f[1] - .4); c.stroke(); }
      circ(c, f[0], f[1] - 5, 4.4, INK); circ(c, f[0], f[1] - 5, 3, back ? P.pantsD : P.pants); return;
    }
    case 'claw': {
      c.beginPath(); c.ellipse(f[0] + 2, f[1] - 3.6, 7.6, 4.4, 0, 0, TAU); inked(c, back ? P.dk : P.col, 2.4);
      for (const dx of [5, 8.4]) { path(c, [[f[0] + dx, f[1] - 2.6], [f[0] + dx + 3.6, f[1] - .4], [f[0] + dx, f[1] - .2]]); inked(c, P.horn, 1); } return;
    }
  }
  drawBootH(c, f, P, back);
}

// ---- heads: centre (0, 0), radius about 12, facing +x ----
function drawHead(c, H, P, o) {
  const R = 12, ring = r => { c.beginPath(); c.arc(0, 0, r, 0, TAU); }, t = o.t || 0;
  c.lineJoin = c.lineCap = 'round';
  switch (H.id) {
    case 'bulwark': {
      path(c, [[-10, -6], [-13, -22], [-11, -22.5], [-6, -9]]); inked(c, P.mD, 2.6); path(c, [[-6.5, -9], [-8.5, -25], [-6, -25.5], [-2, -11]]); inked(c, P.m, 2.6); circ(c, -7.2, -25.4, 2.4, INK); circ(c, -7.2, -25.4, 1.4, P.visor);
      path(c, [[-12.5, -6], [-8, -13], [7, -13.5], [12.5, -7.5], [13.5, 4], [9.5, 11.5], [-6, 12], [-12.5, 6]]); inked(c, vgrad(c, -14, 12, P.lt, P.col, P.dk), 3.4);
      path(c, [[-5, -13.2], [5, -13.4], [3.4, -9], [-3.4, -9]]); c.fillStyle = P.lt; c.fill();
      path(c, [[.5, -6.5], [13.6, -6.5], [13.6, 4], [10, 11], [.5, 11], [-1.5, 3]]); inked(c, vgrad(c, -6, 11, P.mL, P.m, P.mD), 2);
      path(c, [[1, -6.8], [14, -6.8], [14, -1.4], [2, -.8]]); c.fillStyle = '#0b111e'; c.fill();
      if (o.dead) { xEye(c, 5, -3.8, P.mL); xEye(c, 10.5, -3.8, P.mL); }
      else { const ly = clamp(Math.sin(o.look || 0), -1, 1) * .6, hh = o.blink || o.hurt ? 1 : 2.6; rr(c, 3, -4.8 + ly, 4.4, hh, 1, P.visor); rr(c, 9, -4.8 + ly, 4, hh, 1, P.visor); }
      c.fillStyle = o.fire ? P.visor : P.s; for (let i = 0; i < 4; i++) c.fillRect(3.4 + i * 2.3, 3, 1.2, 5);
      circ(c, -5, 1.5, 5, INK); circ(c, -5, 1.5, 3.7, P.m); circ(c, -5, 1.5, 1.8, P.col); circ(c, -5.8, .6, .8, '#ffffff');
      return;
    }
    case 'corvus': {
      for (const [x, y, a, l] of [[-7, -8, -2.3, 13], [-9, -4, -2.75, 14], [-10, 1, -3.05, 11]]) leaf(c, x, y, l, 3.1, a, P.mD, 2);
      ring(R); inked(c, vgrad(c, -12, 12, P.mL, P.m, P.mD), 3.4);
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; for (const [x, y] of [[-5, -6], [-7, 0], [-3, 4]]) { c.beginPath(); c.arc(x, y, 3, .3, 2.2); c.stroke(); }
      const open = o.fire || o.swing ? .28 : 0;
      c.save(); c.translate(7, 2.6); c.rotate(open); path(c, [[0, 0], [12, -.2], [0, 3]]); inked(c, P.sD, 2.2); c.restore();
      path(c, [[5.5, -5], [24, 1.2], [7.5, 2.8]]); inked(c, vgrad(c, -5, 3, P.s, P.sD), 2.4);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(9, -3.3); c.lineTo(20, .3); c.stroke();
      if (o.dead) xEye(c, 4.6, -2.4, P.s);
      else if (o.blink || o.hurt) { c.strokeStyle = P.eye; c.lineWidth = 1.6; c.beginPath(); c.moveTo(2.4, -2.2); c.lineTo(7, -2.6); c.stroke(); }
      else { circ(c, 4.6, -2.6, 3.4, INK); circ(c, 4.6, -2.6, 2.4, P.eye); circ(c, 5.2, -3.3, .8, '#ffffff'); }
      c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.moveTo(.5, -7); c.lineTo(9, -4.6); c.stroke();
      path(c, [[-10, 7], [-7, 14], [-4, 9], [-.5, 14.5], [2.5, 9.5], [6, 13], [6, 7]]); inked(c, P.m, 1.6);
      return;
    }
    case 'ignis': {
      for (let k = 0; k < 4; k++) { const [x, y, l, a] = [[-8, -3, 13, -2.95], [-7, -8, 16, -2.45], [-3, -11, 18, -2.05], [2, -11.5, 13, -1.7]][k], w = a + Math.sin(t * 9 + k * 1.7) * .1;
        leafPath(c, x, y, l, 3.8, w); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); const g = c.createLinearGradient(x, y, x + Math.cos(w) * l, y + Math.sin(w) * l); g.addColorStop(0, '#ff6a2a'); g.addColorStop(.55, '#ffb83e'); g.addColorStop(1, '#fff2a0'); c.fillStyle = g; c.fill(); }
      ring(R); inked(c, vgrad(c, -12, 12, P.mL, P.m, P.mD), 3.4);
      path(c, [[2, 1.2], [9, 2], [3.5, 5.4]]); c.fillStyle = '#c93a2a'; c.fill();
      path(c, [[8, -3.2], [17.5, -1], [18.6, 3], [15.4, 1.4], [8.6, 3.6]]); inked(c, vgrad(c, -3, 4, P.s, P.sD), 2.2);
      if (o.dead) xEye(c, 5, -2.4);
      else if (o.blink || o.hurt) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(2.4, -2); c.lineTo(7.6, -2.4); c.stroke(); }
      else { c.beginPath(); c.ellipse(5, -2.4, 3.2, 2.6, -.15, 0, TAU); inked(c, '#ffffff', 1.4); circ(c, 5.8, -2.4 + clamp(Math.sin(o.look || 0), -1, 1) * .5, 1.5, INK); circ(c, 6.2, -3, .5, '#ffffff'); }
      c.strokeStyle = '#a8321f'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(1.5, -6.4); c.quadraticCurveTo(5, -7.2, 8.6, -5); c.stroke();
      return;
    }
    case 'ronin': {
      path(c, [[3, -12], [-3, -20], [-5, -13.5], [-13, -18], [-11.5, -10.5], [-20, -9.5], [-13.5, -4.5], [-20, 1.5], [-12, 2.5], [-15.5, 9], [-7.5, 6.5], [-4, 0]]); inked(c, vgrad(c, -20, 9, '#ffffff', P.s, P.sD), 3);
      ring(R); inked(c, P.skin, 3.4);
      c.save(); ring(R); c.clip(); c.fillStyle = 'rgba(90,40,20,.16)'; c.beginPath(); c.arc(-7, 3, 9, 0, TAU); c.fill();
      path(c, [[-1, .8], [14, -.4], [14, 14], [-3, 14]]); c.fillStyle = vgrad(c, 0, 14, P.mL, P.m); c.fill(); c.fillStyle = INK; path(c, [[-1, .8], [14, -.4], [14, .9], [-1, 2.1]]); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.beginPath(); for (let x = 2; x < 13; x += 2.6) { c.moveTo(x, 4); c.lineTo(x, 9); } c.stroke();
      c.fillStyle = P.col; c.fillRect(-14, -8.4, 28, 3.6); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-14, -8.4, 28, .9);
      c.restore();
      path(c, [[-6, -10], [8, -12.5], [11.5, -7.5], [7.5, -8.4], [5.5, -5.2], [2, -8], [-1, -5.5], [-3, -9]]); inked(c, P.s, 1.4);
      for (const [a, l] of [[2.6, 9], [2.95, 8]]) leaf(c, -11.5, -6.5, l, 2, a, P.col, 1.3);
      sharpEye(c, o, 4, -2.2, .9, '#c2242f'); sharpEye(c, o, 9.4, -2.6, 1, '#c2242f');
      c.strokeStyle = P.s; c.lineWidth = 2; c.beginPath(); c.moveTo(1.2, -5.2); c.lineTo(6.2, -4.2); c.moveTo(7.2, -4.4); c.lineTo(12.2, -5.8); c.stroke();
      return;
    }
    case 'skarn': {
      c.beginPath(); c.ellipse(-6, 3, 8.5, 11, .2, 0, TAU); inked(c, P.hair, 3);
      c.strokeStyle = INK; c.lineWidth = 4.6; c.beginPath(); c.moveTo(-9, 8); c.quadraticCurveTo(-13, 14, -10, 19); c.stroke(); c.strokeStyle = P.hair; c.lineWidth = 2.6; c.stroke();
      horn(c, [[-4, -9], [-11, -14], [-15, -21], [-13, -27], [-9, -29]], 6.4, P.sD, 'rgba(80,60,30,.5)');
      ring(R); inked(c, vgrad(c, -12, 12, '#ffffff', P.s, P.sD), 3.4);
      c.save(); ring(R); c.clip(); c.fillStyle = 'rgba(90,70,40,.18)'; c.beginPath(); c.arc(-8, 4, 9, 0, TAU); c.fill(); c.restore();
      c.beginPath(); c.ellipse(5.8, -2.2, 3.6, 3.9, .2, 0, TAU); c.fillStyle = '#1b1410'; c.fill();
      if (!o.dead && !o.blink) { circ(c, 6.2, -2 + clamp(Math.sin(o.look || 0), -1, 1) * .5, 1.5, o.hurt ? '#ffffff' : '#ff8a3c'); }
      path(c, [[10.6, 1.6], [12.4, 4.2], [9.4, 4.4]]); c.fillStyle = '#1b1410'; c.fill();
      c.strokeStyle = '#4a3a28'; c.lineWidth = 1; c.beginPath(); c.moveTo(-1, -10); c.lineTo(1.5, -6); c.lineTo(.4, -3); c.stroke();
      path(c, [[1, 8.4], [12.6, 7], [10, 15], [5, 19], [1.5, 15]]); inked(c, P.hair, 2);
      c.fillStyle = P.s; c.fillRect(3, 5.4, 9, 3); c.strokeStyle = INK; c.lineWidth = 1; c.beginPath(); c.rect(3, 5.4, 9, 3); for (let x = 4.8; x < 12; x += 1.8) { c.moveTo(x, 5.4); c.lineTo(x, 8.4); } c.stroke();
      if (o.fire || o.swing) { c.fillStyle = '#1b1410'; c.fillRect(3.2, 8.4, 8.6, 1.6); }
      horn(c, [[3, -10], [8, -16], [9, -23], [6.5, -28], [2.5, -29.5]], 6.4, P.s, 'rgba(80,60,30,.5)');
      return;
    }
    case 'aurum': {
      horn(c, [[-6, -8], [-11, -13], [-13, -19], [-11, -24]], 5.2, P.sD, 'rgba(80,60,30,.4)');
      ring(R + 1); inked(c, vgrad(c, -13, 13, P.mL, P.m, P.mD), 3.4);
      c.save(); ring(R + 1); c.clip(); c.fillStyle = 'rgba(90,50,0,.25)'; c.beginPath(); c.arc(-8, 4, 10, 0, TAU); c.fill(); c.restore();
      rr(c, -2.4, -14.5, 5.4, 8, 2, INK); rr(c, -1.4, -13.5, 3.4, 6.2, 1.4, P.col);
      path(c, [[1.6, -4.2], [14, -4.2], [14, -1], [9.8, -1], [9.6, 7], [7.4, 7], [7.2, -1], [1.6, -1]]); c.fillStyle = '#160f05'; c.fill();
      if (o.dead) { c.strokeStyle = '#4a3410'; c.lineWidth = 1; c.stroke(); }
      else { const k = o.blink || o.hurt ? .45 : 1; c.globalAlpha = k; rr(c, 2.6, -3.4, 10.6, 1.6, .8, '#fff2a8'); rr(c, 8, -1.4, 1.2, 7, .6, '#ffd96a'); c.globalAlpha = 1; }
      circ(c, -6.5, 0, 1.1, P.mD); circ(c, -6.5, 5, 1.1, P.mD); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, 0, R - 2, Math.PI * 1.15, Math.PI * 1.55); c.stroke();
      horn(c, [[4, -9], [9, -14], [11.5, -20], [10, -25]], 5.2, P.s, 'rgba(80,60,30,.4)');
      return;
    }
    case 'drako': {
      for (const [x, y] of [[-11, -3], [-11.5, 3], [-9, 8.5]]) { path(c, [[x + 1, y - 3], [x - 6, y], [x + 1, y + 3]]); inked(c, P.m, 1.6); }
      horn(c, [[-4, -9], [-10, -14], [-16, -16], [-19, -14]], 5, P.horn, 'rgba(80,60,30,.4)');
      c.beginPath(); c.ellipse(-1, -1, 11.5, 11, 0, 0, TAU); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke(); rrPath(c, 2, -5.5, 17.5, 12, 5.6); c.stroke();
      c.fillStyle = vgrad(c, -12, 10, P.lt, P.col, P.dk); c.beginPath(); c.ellipse(-1, -1, 11.5, 11, 0, 0, TAU); c.fill(); rrPath(c, 2, -5.5, 17.5, 12, 5.6); c.fill();
      const open = o.fire || o.swing;
      path(c, [[3, 3.4], [19, 2.6], [18, 6.6], [4, 8.4]]); c.fillStyle = P.s; c.fill();
      if (open) { path(c, [[6, 3], [19.5, 2.4], [19, 5]]); c.fillStyle = '#3a0f14'; c.fill(); c.fillStyle = '#ffffff'; for (const x of [9, 12.5, 16]) { path(c, [[x, 2.8], [x + 1.4, 4.6], [x + 2.4, 2.6]]); c.fill(); } }
      c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4, 3.4); c.lineTo(19, 2.8); c.stroke();
      circ(c, 16.4, -2.2, 1.1, INK);
      path(c, [[1.5, -8.6], [9.5, -7.4], [8, -5.2], [2, -6.2]]); c.fillStyle = P.dk; c.fill();
      if (o.dead) xEye(c, 5.4, -3.2);
      else if (o.blink || o.hurt) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(2.6, -3); c.lineTo(8, -3.4); c.stroke(); }
      else { c.beginPath(); c.ellipse(5.4, -3.2, 3, 3.3, 0, 0, TAU); inked(c, '#ffd34a', 1.4); rr(c, 5.2, -5.8 + clamp(Math.sin(o.look || 0), -1, 1) * .4, 1.2, 5.2, .6, INK); circ(c, 6.4, -4.4, .6, '#ffffff'); }
      horn(c, [[0, -10.5], [-4, -17], [-10, -21], [-14, -20.5]], 5, P.horn, 'rgba(80,60,30,.4)');
      return;
    }
    case 'shade': {
      path(c, [[-7, -11], [-20, -4], [-10, 3]]); inked(c, P.mD, 3);
      ring(R + 1.6); inked(c, vgrad(c, -14, 14, P.mL, P.m, P.mD), 3.4);
      c.save(); c.beginPath(); c.ellipse(6, .6, 7.6, 9, 0, 0, TAU); c.clip();
      c.fillStyle = P.skin; c.fillRect(-2, -9, 16, 20); c.fillStyle = vgrad(c, 1, 11, P.s, '#11141e'); c.fillRect(-2, 1.4, 16, 10); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(-2, 1.4, 16, .9);
      c.restore(); c.beginPath(); c.ellipse(6, .6, 7.6, 9, 0, 0, TAU); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
      c.save(); ring(R + 1.6); c.clip(); c.fillStyle = INK; c.fillRect(-16, -8.4, 32, 4.4); c.fillStyle = P.col; c.fillRect(-16, -7.6, 32, 2.8); rr(c, 4.5, -7.6, 4, 2.8, .6, '#c9d1dd'); c.restore();
      sharpEye(c, o, 3.8, -1.6, .9); sharpEye(c, o, 9, -1.9, 1);
      c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.moveTo(1, -4.2); c.lineTo(5.8, -3.6); c.moveTo(7, -3.8); c.lineTo(11.6, -4.8); c.stroke();
      return;
    }
  }
}
function drawHeroFace(c, helm, color, x, y, s) { const H = HEROES[helm] || HEROES[0]; c.save(); c.translate(x, y); c.scale(s, s); drawHead(c, H, heroPal(color, H), { look: 0, t: 0 }); c.restore(); }
