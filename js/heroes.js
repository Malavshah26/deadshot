'use strict';
// ---------- heroes: eight original fighters, each with its own head, armour, back gear and a trailing part ----------
// The armour colour you pick (or your team's colour) is always the main garment, so friend and foe still read at a glance.
// Palette keys: col/lt/dk = armour colour; m/mL/mD = the hero's own material; s/sD = a second material; see heroPal.
const HEROES = [
  {
    id: 'bulwark', name: 'Bulwark', blurb: 'Siege mech. Wheels on the shoulders, exhaust stacks on the back.',
    arm: ['m', 'mD'], leg: ['m', 'mD'], legW: 8.4, joints: true, rig: false, hand: 'mech', foot: 'mech', torso: 'mech', pack: 'stacks', shoulder: 'wheel', glow: [1, -8, 16, 9, 'visor'],
    pal: col => ({ m: '#a9b4c6', mL: '#e6ecf5', mD: '#5f6a82', s: '#2c3244', sD: '#1c2030', visor: mix(col, '#c8fbff', .65) }),
  },
  {
    id: 'corvus', name: 'Corvus', blurb: 'Crow scout. Swept-back crest, a targeting visor, sees you first.', tail: 'feathers', wings: 'crow', scarf: true, vest: true,
    arm: ['col', 'mD'], leg: ['pants', 'pantsD'], hand: 'glove', foot: 'talon', torso: 'corvus', pack: 'jet', shoulder: 'feather', glow: [-1, -9, 13, 9, 'eye'],
    pal: () => ({ m: '#283046', mL: '#4a5679', mD: '#151a29', s: '#9aa3ba', sD: '#566079', eye: '#5ff2ff', beak: '#8a93a8', beakD: '#3a404f', scarf: '#2f62c8', pack: '#2c313c', packL: '#4a5160', glove: '#2b3043', gloveD: '#1d2030', gear: '#2f3a42', gearL: '#4a5864', gearD: '#1d252c', web: '#1a1f27' }),
  },
  {
    id: 'ignis', name: 'Ignis', blurb: 'Phoenix flyer. Flame crest, flight goggles, never stays down.', tail: 'flame', wings: 'fire', scarf: true, vest: true,
    arm: ['col', 'dk'], leg: ['pants', 'pantsD'], hand: 'glove', foot: 'talon', torso: 'ignis', pack: 'jet', shoulder: 'flame', glow: [-18, -38, 34, 32, '#ff9a3c'],
    pal: () => ({ m: '#ff8a2a', mL: '#ffc04a', mD: '#cf3f1d', s: '#ffd34a', sD: '#c98a1a', scarf: '#b8302a', glove: '#3a2a22', gloveD: '#2a1d17', pack: '#4a3a30', packL: '#6e5a4a', gear: '#6b4a2e', gearL: '#8e6640', gearD: '#4a321f', web: '#3a2618' }),
  },
  {
    id: 'ronin', name: 'Ronin', blurb: 'Masked swordsman with a wild white mane.', tail: 'mane',
    arm: ['m', 'mD'], leg: ['pants', 'pantsD'], hand: 'glove', foot: 'boot', torso: 'ronin', pack: 'jet', shoulder: 'sode',
    pal: () => ({ m: '#30333f', mL: '#4c5163', mD: '#1d1f29', s: '#eef1f7', sD: '#aab2c6', skin: '#e9b48e', glove: '#2a2c38', gloveD: '#1d1f29', boot: '#1f212b', bootL: '#2f3240', gear: '#3b3436', gearL: '#564c4e', gearD: '#262123', web: '#1d1a1c' }),
  },
  {
    id: 'skarn', name: 'Skarn', blurb: 'Horned snow owl in olive field kit. Big horns, bigger stare.', tail: 'scarf', scarf: true, vest: true,
    arm: ['col', 'dk'], leg: ['pants', 'pantsD'], hand: 'glove', foot: 'talon', torso: 'skarn', pack: 'jet', shoulder: 'steel', glow: [2, -7, 8, 8, '#ff8f1f'],
    pal: () => ({ m: '#ece6da', mL: '#ffffff', mD: '#b9b1a3', s: '#3a3530', sD: '#24201d', scarf: '#66763a', glove: '#3d3a2c', gloveD: '#2b291f', boot: '#4a4430', bootL: '#6a6248', pack: '#4a4a3a', packL: '#6a6a54', gear: '#5d6440', gearL: '#7b8458', gearD: '#40462c', web: '#30331f' }),
  },
  {
    id: 'aurum', name: 'Aurum', blurb: 'Golden knight. The visor glows when it is angry, which is always.', tail: 'cape',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'gold', foot: 'boot', torso: 'aurum', pack: 'reactor', shoulder: 'gold', glow: [1, -7, 16, 9, '#ffa63a'],
    pal: () => ({ m: '#e7b23a', mL: '#ffe58c', mD: '#9f6914', s: '#f4ead6', sD: '#c9b994', boot: '#8a5a12', bootL: '#c48d22', pack: '#3a3440', packL: '#5a5266', glove: '#e7b23a', gloveD: '#9f6914', gear: '#3a3328', gearL: '#5a4e3a', gearD: '#26211a', web: '#1f1a14' }),
  },
  {
    id: 'drako', name: 'Drako', blurb: 'Young dragon. Small wings, long tail, big attitude.', tail: 'dragon', wings: 'dragon',
    arm: ['col', 'dk'], leg: ['col', 'dk'], hand: 'claw', foot: 'claw', torso: 'drako', pack: 'jet', shoulder: 'spike', glow: [3, -9, 8, 8, '#ffd34a'],
    pal: col => ({ m: mix(col, '#1d1433', .5), s: '#f6d9a2', sD: '#d9ae6a', horn: '#f4ead6', fin: mix(mix(col, '#ffffff', .3), '#d08cff', .3), gear: '#34323f', gearL: '#4d4a5c', gearD: '#22212b', web: '#1a1922' }),
  },
  {
    id: 'shade', name: 'Shade', blurb: 'Hooded rogue. Quiet feet, loud guns.', tail: 'scarf',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'glove', foot: 'boot', torso: 'shade', pack: 'jet', shoulder: 'none',
    pal: col => ({ m: mix(col, '#232838', .66), mL: mix(col, '#3a4258', .45), mD: mix(col, '#12141e', .78), s: '#262b3b', skin: '#d9a47e', glove: '#262b3b', gloveD: '#1a1d29', boot: '#1f2333', bootL: '#343b50' }),
  },
];
// trailing parts, simulated as a short rope in Player.anim. at: where it hangs from
const TAILS = {
  scarf: { at: 'neck', grav: 420, push: 160, L: 5.4, W: [6.2, 5.8, 5.4, 5, 4.6, 4.2], col: 'scarf' },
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
    gear: '#3d4356', gearL: '#565d74', gearD: '#262a37', web: '#1f2330', beak: '#565d70', beakD: '#22262f',
  };
  Object.assign(p, H.pal ? H.pal(col) : {});
  if (!p.scarf) p.scarf = p.col;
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
// nozzle centres of the jetpack, for the flames in Player.drawGlow
const JET_NOZ = [[-19.6, 19], [-13.4, 19]];
function drawPack(c, H, P) {
  if (H.pack === 'stacks') { // twin exhaust stacks
    rr(c, -19, -6.5, 12, 22, 4.5, INK); rr(c, -17.4, -5, 8.8, 18.6, 3.4, P.s);
    for (const x of [-21, -14.6]) {
      rr(c, x - 1.5, -19, 7.4, 36, 2.6, INK); c.fillStyle = vgrad(c, -18, 16, P.mL, P.m, P.mD); rrPath(c, x, -17.5, 4.4, 33, 1.6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x + .8, -16, 1.1, 28); rr(c, x - 1, -20.5, 6.4, 3.4, 1.2, P.sD); rr(c, x - .5, 6, 5.4, 2.4, .8, P.col);
    }
    return;
  }
  const pk = P.pack, pkL = P.packL, pkD = mix(pk, '#000000', .38);
  // twin nozzles under the pack
  for (const [nx] of JET_NOZ) { path(c, [[nx - 2.6, 12.5], [nx + 2.6, 12.5], [nx + 3.4, 19], [nx - 3.4, 19]]); inked(c, vgrad(c, 12.5, 19, '#8a92a6', '#4a5062', '#2a2e3a'), 2.2); c.fillStyle = '#ff9a3c'; c.fillRect(nx - 2.8, 17.8, 5.6, 1.2); }
  // fuel tank on the far side
  rrPath(c, -27, -5, 6.4, 17, 3.2); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); { const g = c.createLinearGradient(-27, 0, -20.6, 0); g.addColorStop(0, pkD); g.addColorStop(.45, pkL); g.addColorStop(1, pk); c.fillStyle = g; c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-27, 1, 6.4, 1.2); c.fillRect(-27, 6, 6.4, 1.2);
  // the pack body
  rrPath(c, -24, -10.5, 15.6, 24, 4.2); inked(c, vgrad(c, -10.5, 13.5, pkL, pk, pkD), 3);
  rr(c, -20.5, -13, 8.6, 3.6, 1.4, INK); rr(c, -19.6, -12.2, 6.8, 2, .8, pkL); // handle
  c.save(); rrPath(c, -24, -10.5, 15.6, 24, 4.2); c.clip();
  c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-23, -9.6, 2, 21);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(-24, 2.6, 16, 1.2); for (let y = 5.5; y < 12; y += 2.2) c.fillRect(-21.4, y, 9.6, 1); // vents
  c.restore();
  if (H.pack === 'reactor') { // a glowing turbine on the side of the pack
    circ(c, -16.4, -2.4, 7.4, INK); { const g = c.createRadialGradient(-16.4, -2.4, 1, -16.4, -2.4, 6.4); g.addColorStop(0, '#ffd2ef'); g.addColorStop(.35, '#ff4fb4'); g.addColorStop(.75, '#7a1e5a'); g.addColorStop(1, '#2a1424'); c.fillStyle = g; c.beginPath(); c.arc(-16.4, -2.4, 6.2, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.beginPath(); c.moveTo(-16.4 + Math.cos(a) * 2, -2.4 + Math.sin(a) * 2); c.lineTo(-16.4 + Math.cos(a + .5) * 5.6, -2.4 + Math.sin(a + .5) * 5.6); c.stroke(); }
    c.strokeStyle = '#b9a07a'; c.lineWidth = 1.4; c.beginPath(); c.arc(-16.4, -2.4, 6.6, 0, TAU); c.stroke();
  } else { rr(c, -18.6, -7.6, 5, 3.2, 1, INK); rr(c, -18, -7, 3.8, 2, .6, P.col); } // status light
}
// ---- tactical rig over the torso: pack strap, vest, pouches (same frame as drawTorso) ----
function drawRig(c, H, P) {
  if (H.rig === false) return;
  const pouch = (x, y, w, h) => { rrPath(c, x, y, w, h, 1.6); inked(c, vgrad(c, y, y + h, P.gearL, P.gear, P.gearD), 1.5); c.fillStyle = P.gearD; c.fillRect(x + .5, y + 2.3, w - 1, 1.1); rr(c, x + w / 2 - .8, y + 2.8, 1.6, 1.8, .4, INK); };
  if (H.vest) { c.save(); torsoPath(c); c.clip(); path(c, [[-1.5, -12], [15, -12], [15, 11], [-.5, 11]]); c.fillStyle = vgrad(c, -12, 11, P.gearL, P.gear, P.gearD); c.fill(); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-1.5, -12, 1.4, 23); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(.2, -9, 12, 1); c.restore(); }
  c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 5.4; c.beginPath(); c.moveTo(-8.5, -10); c.quadraticCurveTo(1, -8.5, 3.6, -1.2); c.stroke(); c.strokeStyle = P.web; c.lineWidth = 3; c.stroke();
  rr(c, 1.6, -3.4, 4.4, 3.4, 1, INK); rr(c, 2.3, -2.7, 3, 2, .6, '#9aa1b2');
  pouch(-.8, 1.6, 5.6, 7.4); pouch(5.2, 1.3, 5.6, 7.4);
  pouch(-12, 9.6, 7.6, 8.6);
  rr(c, -7, -9.5, 3.4, 5, 1, INK); circ(c, -5.3, -8.4, .9, P.col); // radio
}
// ---- a scarf wrapped up to the chin, drawn over the head's lower edge ----
function drawScarf(c, H, P) {
  const sc = P.scarf, scD = mix(sc, '#000000', .35);
  c.beginPath(); c.ellipse(1.5, -8, 10.6, 4, -.06, 0, TAU); inked(c, vgrad(c, -12, -4, mix(sc, '#ffffff', .25), sc, scD), 2.6);
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-6, -10); c.quadraticCurveTo(0, -7.6, 8, -9.6); c.moveTo(-5, -7); c.quadraticCurveTo(1, -5, 9, -6.6); c.stroke();
  leaf(c, -8, -7, 8, 2.8, 2.5, scD, 1.6);
}
// a strip of armour along part of a limb segment (knee pads, shin guards, bracers)
function plate(c, a, b, t0, t1, w0, w1, fill, hi) { // a flat, slightly tapered guard from t0 to t1 along a -> b
  const x0 = lerp(a[0], b[0], t0), y0 = lerp(a[1], b[1], t0), x1 = lerp(a[0], b[0], t1), y1 = lerp(a[1], b[1], t1), L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
  const h0 = w0 / 2, h1 = w1 / 2; c.beginPath(); c.moveTo(x0 + nx * h0, y0 + ny * h0); c.lineTo(x1 + nx * h1, y1 + ny * h1); c.lineTo(x1 - nx * h1, y1 - ny * h1); c.lineTo(x0 - nx * h0, y0 - ny * h0); c.closePath();
  c.lineJoin = 'round'; inked(c, fill, 2);
  if (hi) { c.strokeStyle = hi; c.lineWidth = 1.3; c.beginPath(); const s = ny > 0 ? -1 : 1; c.moveTo(x0 + nx * h0 * .5 * s, y0 + ny * h0 * .5 * s); c.lineTo(x1 + nx * h1 * .5 * s, y1 + ny * h1 * .5 * s); c.stroke(); }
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
      body(P.lt, P.col, P.dk); c.save(); c.clip(); side(); c.restore(); belt('#3a3a28', '#c9d1dd');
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
    case 'corvus': { // crow: swept-back crest, long beak, a targeting visor
      [[-3, -10, -1.95, 15], [-6.5, -8.6, -2.25, 19], [-9.5, -6.4, -2.55, 21], [-11.4, -3, -2.8, 18], [-12, 1, -3.02, 15], [-11, 5, -3.25, 11]].forEach(([x, y, a, l], i) => {
        const w = a + Math.sin(t * 3 + i) * .04; leafPath(c, x, y, l, 3.3, w); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.fillStyle = i % 2 ? P.m : P.mD; c.fill();
        c.strokeStyle = 'rgba(120,150,255,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(w) * l * .8, y + Math.sin(w) * l * .8); c.stroke(); });
      c.beginPath(); c.ellipse(-.5, 0, 12.4, 11.6, 0, 0, TAU); inked(c, vgrad(c, -12, 12, P.mL, P.m, P.mD), 3.4);
      c.save(); c.beginPath(); c.ellipse(-.5, 0, 12.4, 11.6, 0, 0, TAU); c.clip();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(-7, 6, 9, 7, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(140,165,255,.22)'; c.lineWidth = 1; for (const [x, y] of [[-8, -5], [-4, -1], [-9, 2], [-6, 5.5], [-2, 7.5], [-3, -6.5], [-10, -1.5], [1, 4]]) { c.beginPath(); c.arc(x, y, 3, .2, 1.9); c.stroke(); }
      c.restore();
      const open = o.fire || o.swing ? .3 : 0;
      c.save(); c.translate(7, 3); c.rotate(open); path(c, [[0, -.5], [13, .4], [0, 3.2]]); inked(c, P.beakD, 2); c.restore();
      c.beginPath(); c.moveTo(4.5, -5.6); c.quadraticCurveTo(16, -4.6, 24.5, 1.2); c.quadraticCurveTo(25.6, 3.5, 23, 3.4); c.quadraticCurveTo(15, 2.6, 6.5, 3.4); c.closePath(); inked(c, vgrad(c, -5, 4, P.beak, P.beakD), 2.4);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(8.5, -4); c.quadraticCurveTo(16, -3, 22, .6); c.stroke(); circ(c, 10, -2.4, .7, INK);
      // visor: strap round the head, then the lens
      c.strokeStyle = INK; c.lineWidth = 4.4; c.beginPath(); c.moveTo(-11.8, -2.5); c.quadraticCurveTo(-5, -7, .5, -4.6); c.stroke(); c.strokeStyle = '#2c313f'; c.lineWidth = 2.4; c.stroke();
      rrPath(c, -.8, -8, 11, 7.8, 3.2); inked(c, vgrad(c, -8, 0, '#5a6276', '#2e3442'), 2.2);
      const lit = o.dead ? .12 : o.blink || o.hurt ? .45 : 1;
      rrPath(c, 1, -6.6, 7.6, 4.8, 2.2); c.fillStyle = vgrad(c, -6.6, -1.8, mix('#0a2a33', mix(P.eye, '#ffffff', .55), lit), mix('#06161c', P.eye, lit)); c.fill();
      if (!o.dead) { c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(2.2, -5.8, 2.6, 1); circ(c, 5.6 + clamp(Math.sin(o.look || 0), -1, 1) * .3, -4.2, .9, rgba('#ffffff', .8 * lit)); } else xEye(c, 4.8, -4.2, '#5a6276');
      circ(c, -1.6, -4.4, 1.1, '#9aa3b8');
      path(c, [[-10, 6], [-7, 13], [-4, 9], [-1, 14], [2, 9.5], [5.5, 12.5], [6, 7]]); inked(c, P.m, 1.6);
      return;
    }
    case 'ignis': { // phoenix: a crest of flame feathers, hooked beak, flight goggles pushed up
      const fl = (x, y, l, w, a) => { leafPath(c, x, y, l, w, a); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); const g = c.createLinearGradient(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l); g.addColorStop(0, '#d8341f'); g.addColorStop(.45, '#ff7a22'); g.addColorStop(.8, '#ffc23e'); g.addColorStop(1, '#fff3a8'); c.fillStyle = g; c.fill(); };
      [[-10.5, 3, 12, 3.4, -3.08], [-10.5, -2, 16, 3.8, -2.82], [-8.6, -6.5, 21, 4.2, -2.52], [-5.5, -9.6, 24, 4.4, -2.2], [-1.5, -11.2, 21, 4.2, -1.9], [2.6, -11, 15, 3.6, -1.6]].forEach(([x, y, l, w, a], i) => fl(x, y, l, w, a + Math.sin(t * 8 + i * 1.3) * .07));
      c.beginPath(); c.ellipse(-.5, 0, 12, 11.4, 0, 0, TAU); inked(c, vgrad(c, -12, 12, P.mL, P.m, P.mD), 3.4);
      c.save(); c.beginPath(); c.ellipse(-.5, 0, 12, 11.4, 0, 0, TAU); c.clip();
      c.fillStyle = 'rgba(120,20,10,.28)'; c.beginPath(); c.ellipse(-7.5, 5, 9, 8, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,220,120,.45)'; c.beginPath(); c.ellipse(4, 5.5, 6, 4, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(150,30,10,.35)'; c.lineWidth = 1; for (const [x, y] of [[-8, -3], [-5, 1], [-9, 4], [-4, 6], [-1, -4], [-6, -6.5]]) { c.beginPath(); c.arc(x, y, 2.8, .2, 1.9); c.stroke(); }
      c.restore();
      for (const [y, l] of [[3.5, 9], [7.5, 8]]) leaf(c, -9.5, y, l, 2.4, 2.95, '#ffb23a', 1.3);
      path(c, [[-.5, -6.6], [11.5, -5.4], [12, -3], [1, -3.6]]); inked(c, P.mD, 1.4);
      if (o.dead) xEye(c, 6, -1.4);
      else if (o.blink || o.hurt) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(3.4, -1.4); c.lineTo(8.6, -1.6); c.stroke(); }
      else { c.beginPath(); c.ellipse(6, -1.3, 2.9, 2.3, -.1, 0, TAU); inked(c, '#ffd23e', 1.2); circ(c, 6.9, -1.2 + clamp(Math.sin(o.look || 0), -1, 1) * .4, 1.25, INK); circ(c, 7.2, -1.8, .45, '#ffffff'); }
      const open = o.fire || o.swing ? .32 : 0;
      c.save(); c.translate(9.4, 3.2); c.rotate(open); path(c, [[0, 0], [5.6, -.2], [1.4, 3.4]]); inked(c, '#b8791a', 1.6); c.restore();
      c.beginPath(); c.moveTo(8.2, -3.8); c.quadraticCurveTo(15.6, -4.2, 18.6, 1); c.quadraticCurveTo(19.6, 4.8, 16.4, 6.6); c.quadraticCurveTo(16.6, 3.5, 14.6, 2.7); c.lineTo(9, 3.3); c.closePath(); inked(c, vgrad(c, -4, 6, '#ffe27a', '#d89a22'), 2.2);
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(10, -2.6); c.quadraticCurveTo(15, -2.6, 17, .6); c.stroke();
      // goggles on the forehead
      c.strokeStyle = INK; c.lineWidth = 4.2; c.beginPath(); c.moveTo(-10.5, -6.5); c.quadraticCurveTo(-2, -12.8, 10.5, -9.6); c.stroke(); c.strokeStyle = '#5a3a22'; c.lineWidth = 2.4; c.stroke();
      for (const [x, y] of [[1.2, -11.4], [8, -10.2]]) { circ(c, x, y, 4, INK); circ(c, x, y, 3.1, '#a3a9b5'); const g = c.createRadialGradient(x - .8, y - .8, .3, x, y, 2.3); g.addColorStop(0, '#e8fbff'); g.addColorStop(.5, '#6fb3cf'); g.addColorStop(1, '#2a4a66'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); }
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
    case 'skarn': { // horned snow owl
      horn(c, [[-6, -6], [-10, -10], [-14.5, -10.5], [-17, -7], [-16, -3]], 6.4, '#b9a688', 'rgba(80,60,30,.55)');
      const fluff = (r0, r1, n) => { c.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = Math.cos(a) * r0 - .5, y = Math.sin(a) * r0 * .96; if (!i) c.moveTo(x, y); else { const pa = (i - .5) / n * TAU; c.quadraticCurveTo(Math.cos(pa) * r1 - .5, Math.sin(pa) * r1 * .96, x, y); } } c.closePath(); };
      fluff(12, 14.2, 16); inked(c, vgrad(c, -13, 13, P.mL, P.m, P.mD), 3);
      c.save(); fluff(12, 14.2, 16); c.clip();
      c.fillStyle = 'rgba(90,80,60,.22)'; c.beginPath(); c.ellipse(-7.5, 6, 9, 8, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(120,110,95,.4)'; c.lineWidth = 1; for (const [x, y] of [[-8, -4], [-5, 0], [-9, 3], [-4, 6.5], [-1, -6], [-6, -8], [-10, -1]]) { c.beginPath(); c.moveTo(x - 1.6, y - 1.2); c.lineTo(x, y + .6); c.lineTo(x + 1.6, y - 1.2); c.stroke(); }
      c.restore();
      c.beginPath(); c.ellipse(4.8, -.6, 7.4, 8.4, 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); c.strokeStyle = 'rgba(150,140,120,.55)'; c.lineWidth = 1; c.stroke();
      if (o.dead) xEye(c, 5.8, -2);
      else if (o.blink || o.hurt) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(2.8, -1.8); c.lineTo(8.8, -2); c.stroke(); }
      else { circ(c, 5.8, -2, 4.1, '#2a2420'); const g = c.createRadialGradient(5.6, -2.4, .4, 5.8, -2, 3.1); g.addColorStop(0, '#ffd27a'); g.addColorStop(1, '#ff7f12'); c.fillStyle = g; c.beginPath(); c.arc(5.8, -2, 3.1, 0, TAU); c.fill(); circ(c, 6.5, -2 + clamp(Math.sin(o.look || 0), -1, 1) * .5, 1.45, INK); circ(c, 6.9, -2.8, .6, '#ffffff'); }
      path(c, [[-.5, -7.4], [11, -6.6], [12.6, -3.6], [2, -4.6]]); inked(c, '#ddd5c6', 1.2);
      c.beginPath(); c.moveTo(9.6, .2); c.quadraticCurveTo(14.4, 1, 13.6, 5.8); c.quadraticCurveTo(11.8, 4.2, 9.6, 4.6); c.closePath(); inked(c, vgrad(c, 0, 6, '#6a625a', '#2e2a26'), 1.6);
      horn(c, [[0, -10], [-2.5, -15.5], [-7.5, -18.2], [-12.6, -16.6], [-14.6, -12.2], [-12.6, -8.6], [-9.6, -8.8]], 7.2, '#ece0c4', 'rgba(80,60,30,.55)');
      return;
    }
    case 'aurum': { // golden helmet with a glowing visor and horns
      horn(c, [[-6, -7], [-12, -11], [-15, -18], [-13, -24]], 5, '#cdbf9f', 'rgba(80,60,30,.4)');
      c.beginPath(); c.ellipse(0, -.5, 13.2, 12.6, 0, 0, TAU); inked(c, vgrad(c, -13, 13, P.mL, P.m, P.mD), 3.4);
      c.save(); c.beginPath(); c.ellipse(0, -.5, 13.2, 12.6, 0, 0, TAU); c.clip();
      c.fillStyle = 'rgba(90,50,0,.3)'; c.beginPath(); c.arc(-9, 5, 11, 0, TAU); c.fill();
      rr(c, -3.4, -15, 5.4, 15, 2, P.mD); rr(c, -2.6, -15, 3.6, 14, 1.6, P.mL);
      c.strokeStyle = 'rgba(80,40,0,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-13, -2); c.quadraticCurveTo(-4, -4, .5, -6); c.stroke();
      c.restore();
      circ(c, -5.6, 2, 4.4, INK); circ(c, -5.6, 2, 3.3, P.mD); circ(c, -5.6, 2, 1.7, P.m);
      c.beginPath(); c.moveTo(.4, -6.4); c.quadraticCurveTo(9, -8, 13.8, -4.6); c.quadraticCurveTo(14.8, 0, 13, 3.4); c.quadraticCurveTo(7, 2.4, 1.2, 3.6); c.closePath(); inked(c, '#120c06', 2);
      if (!o.dead) { const k = o.blink || o.hurt ? .45 : 1, g = c.createLinearGradient(2, 0, 14, 0); g.addColorStop(0, rgba('#ff6a12', k)); g.addColorStop(1, rgba('#ffd98a', k)); c.fillStyle = g; rrPath(c, 2.4, -3.6, 11, 2.8, 1.4); c.fill(); }
      else { c.strokeStyle = '#4a3410'; c.lineWidth = 1; c.beginPath(); c.moveTo(3, -2); c.lineTo(12, -2.4); c.stroke(); }
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(2, -5.4); c.quadraticCurveTo(8, -6.6, 12.6, -4.2); c.stroke();
      path(c, [[1.6, 4.6], [12.4, 3.8], [10.8, 9.6], [3, 10.4]]); inked(c, vgrad(c, 4, 10, P.m, P.mD), 1.6); c.fillStyle = INK; for (const x of [4.4, 6.8, 9.2]) c.fillRect(x, 5.8, 1, 3);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -.5, 10.6, Math.PI * 1.12, Math.PI * 1.52); c.stroke();
      horn(c, [[3, -10], [7, -16], [8.5, -22], [6, -27]], 5.2, '#efe4cc', 'rgba(80,60,30,.4)');
      return;
    }
    case 'drako': { // young dragon: webbed frills, swept horns, a big amber eye
      const sw = Math.sin(t * 4) * .05;
      const fin = (bx, by, angs, lens) => { const tips = angs.map((a, i) => [bx + Math.cos(a + sw) * lens[i], by + Math.sin(a + sw) * lens[i]]);
        c.beginPath(); c.moveTo(bx, by); tips.forEach((p, i) => { if (!i) c.lineTo(p[0], p[1]); else { const q = tips[i - 1]; c.quadraticCurveTo((q[0] + p[0]) / 2 * .82 + bx * .18, (q[1] + p[1]) / 2 * .82 + by * .18, p[0], p[1]); } }); c.closePath(); inked(c, P.fin, 2);
        for (const p of tips) { c.strokeStyle = INK; c.lineWidth = 2.8; c.beginPath(); c.moveTo(bx, by); c.lineTo(p[0], p[1]); c.stroke(); c.strokeStyle = P.lt; c.lineWidth = 1.2; c.stroke(); } };
      fin(-9, -1, [-2.55, -2.85, -3.15, -3.45], [13, 16, 15, 10]);
      fin(-5, 5, [2.55, 2.9], [9, 10.5]);
      horn(c, [[-4, -8], [-11, -12], [-17, -12], [-20.5, -9]], 4.6, mix(P.horn, '#8a7a5a', .3), 'rgba(80,60,30,.4)');
      fin(-3, -8, [-1.6, -1.95, -2.3], [13, 17, 14]);
      c.beginPath(); c.ellipse(-1.5, -1, 11.4, 10.8, 0, 0, TAU); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke(); rrPath(c, 2, -5.6, 16.5, 11.4, 5.6); c.stroke();
      c.fillStyle = vgrad(c, -12, 10, P.lt, P.col, P.dk); c.beginPath(); c.ellipse(-1.5, -1, 11.4, 10.8, 0, 0, TAU); c.fill(); rrPath(c, 2, -5.6, 16.5, 11.4, 5.6); c.fill();
      c.globalAlpha = .45; for (const [x, y, r] of [[-6, -6, 1.5], [-8.5, -2, 1.2], [-4, -3.5, 1], [-9, 3, 1.3], [-5.5, 1, .9]]) circ(c, x, y, r, P.lt); c.globalAlpha = 1;
      const open = o.fire || o.swing;
      path(c, [[3, 3.4], [19, 2.6], [18, 6.6], [4, 8.4]]); c.fillStyle = P.s; c.fill();
      if (open) { path(c, [[6, 3], [19.5, 2.4], [19, 5]]); c.fillStyle = '#3a0f14'; c.fill(); c.fillStyle = '#ffffff'; for (const x of [9, 12.5, 16]) { path(c, [[x, 2.8], [x + 1.4, 4.6], [x + 2.4, 2.6]]); c.fill(); } }
      c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4, 3.4); c.lineTo(19, 2.8); c.stroke();
      circ(c, 16.4, -2.2, 1.1, INK);
      path(c, [[.5, -9.4], [10.5, -7.8], [9.4, -5.4], [1.6, -6.6]]); c.fillStyle = P.dk; c.fill();
      if (o.dead) xEye(c, 5.4, -2.8);
      else if (o.blink || o.hurt) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(2.2, -2.6); c.lineTo(8.6, -3); c.stroke(); }
      else { c.beginPath(); c.ellipse(5.4, -2.8, 3.7, 3.9, 0, 0, TAU); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke(); { const g = c.createRadialGradient(5, -3.4, .4, 5.4, -2.8, 3.7); g.addColorStop(0, '#ffe27a'); g.addColorStop(1, '#ff8f12'); c.fillStyle = g; c.fill(); }
        rr(c, 4.8, -5.9 + clamp(Math.sin(o.look || 0), -1, 1) * .4, 1.4, 6.2, .7, INK); circ(c, 6.7, -4.4, .8, '#ffffff'); }
      horn(c, [[0, -10], [-5, -16], [-11, -19], [-15.5, -18]], 4.8, P.horn, 'rgba(80,60,30,.4)');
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
