'use strict';
// ---------- heroes: eight fighters drawn after the player's own artwork (js/heroart.js holds the portraits) ----------
// Each fighter has a fixed colour scheme from its art; in a match the outline (green you, blue allies, red enemies) tells sides apart.
// Palette keys: m = dark under-armour, pl = chest plate, tr = trim, col/lt/dk = limb plates, cape/capeD = cape top/tips, eye = eye glow.
// Fields: plates: false drops limb guards, pack: back gear ('none' here; flight is on boot flames),
// jet: [outer, core] flame colours, glows: [frame 'head' | 'body', x, y, w, h, colour or key], aura: particle style, ring: ground ring colour,
// face: [x, y, size] of the head square in the portrait cell (fractions), tc: ragdoll torso key.
const HEROES = [
  {
    id: 'infernus', name: 'Infernus', title: 'The Flame Warden', blurb: 'Horned warlord wrapped in fire. The flames never go out.', tail: 'cape', tc: 'pl',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'gaunt', foot: 'sabaton', pack: 'none', shoulder: 'spike', aura: 'fire', ring: '#ff6a1a', face: [.5, .3, .6],
    jet: ['#ff6a1a', '#fff0b0'], glows: [['head', -4, -2, 16, 9, 'eye'], ['head', -22, -42, 40, 36, '#ff5a12']],
    pal: () => ({ col: '#c8282a', lt: '#ff6a4a', dk: '#5a0c12', m: '#24202a', mL: '#3e3844', mD: '#121016', pl: '#2e2830', plL: '#4e4554', plD: '#141118', tr: '#ff4a2a', gem: '#ffb03a', eye: '#ffb02a',
      cape: '#e0302a', capeD: '#3a060c', boot: '#1c1a20', bootL: '#3a3440', hand: '#2a2630', handD: '#18161c', horn: '#1e1b24', beltC: '#5a1010' }),
  },
  {
    id: 'frostbane', name: 'Frostbane', title: 'The Arctic Phantom', blurb: 'Hooded phantom in a fur-trimmed cloak. Ice follows it everywhere.', tail: 'cape', scarf: true, tc: 'm',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'gaunt', foot: 'sabaton', pack: 'none', shoulder: 'fur', aura: 'ice', ring: '#4fc8ff', face: [.5, .3, .62],
    jet: ['#3fb8ff', '#e8fbff'], glows: [['head', -4, -2, 16, 9, 'eye']],
    pal: () => ({ col: '#e8eef6', lt: '#ffffff', dk: '#8aa4c0', m: '#1e2230', mL: '#363c52', mD: '#10121a', pl: '#e8eef6', plL: '#ffffff', plD: '#94aac4', tr: '#5fd0ff', gem: '#4fc8ff', eye: '#4fd8ff',
      cape: '#f4f8fc', capeD: '#6f9cc8', boot: '#e0e8f2', bootL: '#ffffff', hand: '#e8eef6', handD: '#9fb2c8', scarf: '#2f9be8', fur: '#ffffff', furD: '#b0bed2', hood: '#f2f6fb', hoodL: '#ffffff', hoodD: '#9fb4cc', beltC: '#2a3044' }),
  },
  {
    id: 'voidreaper', name: 'Voidreaper', title: 'The Shadow Operative', blurb: 'Crescent-horned shadow with a void crystal for a crown.', tail: 'cape', scarf: true, tc: 'pl',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'gaunt', foot: 'sabaton', pack: 'none', shoulder: 'void', aura: 'void', ring: '#a45cff', face: [.5, .33, .62],
    jet: ['#a45cff', '#f0e0ff'], glows: [['head', -4, -2, 16, 9, 'eye'], ['head', 2, -20, 14, 14, '#b06aff']],
    pal: () => ({ col: '#6a32c0', lt: '#a874ff', dk: '#2e1458', m: '#221c2c', mL: '#3a3048', mD: '#100c16', pl: '#2c2438', plL: '#4a3e5e', plD: '#15101c', tr: '#a45cff', gem: '#c07aff', eye: '#c88cff',
      cape: '#2a1e3a', capeD: '#8a3cff', boot: '#1e1828', bootL: '#3a3048', hand: '#241c2e', handD: '#140f1a', scarf: '#7a2ee0', hood: '#2e2638', hoodL: '#4a3e58', hoodD: '#120e18', beltC: '#3a1e5a' }),
  },
  {
    id: 'thunderfang', name: 'Thunderfang', title: 'The Storm Vanguard', blurb: 'Storm knight in white and gold. Lightning answers when it shouts.', tail: 'cape', tc: 'pl',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'gaunt', foot: 'sabaton', pack: 'none', shoulder: 'gold', aura: 'storm', ring: '#3fc0ff', face: [.5, .32, .62],
    jet: ['#3fc0ff', '#e8fbff'], glows: [['head', -4, -2, 16, 9, 'eye'], ['head', -11, -5, 13, 13, '#3fc0ff']],
    pal: () => ({ col: '#eef0f6', lt: '#ffffff', dk: '#9aa4b8', m: '#1c1e28', mL: '#343846', mD: '#0e1016', pl: '#f2f4f8', plL: '#ffffff', plD: '#a4acc0', tr: '#e8b84a', gem: '#3fc0ff', eye: '#4fdcff',
      cape: '#f2f4f8', capeD: '#8a98b4', boot: '#eceef4', bootL: '#ffffff', hand: '#2a2c36', handD: '#181a22', gold: '#f0c050', goldD: '#a06a14', hair: '#f6f8fc', hairD: '#9eaabe', beltC: '#2a2c36' }),
  },
  {
    id: 'verdantis', name: 'Verdantis', title: 'The Nature Sentinel', blurb: 'Antlered warden of the deep woods, cloaked in living leaves.', tail: 'leafcape', tc: 'pl',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'gaunt', foot: 'sabaton', pack: 'none', shoulder: 'leaf', aura: 'leaf', ring: '#8ad03a', face: [.5, .36, .66],
    jet: ['#8ad03a', '#f0ffd0'], glows: [['head', -4, -2, 16, 9, 'eye']],
    pal: () => ({ col: '#6a4a2a', lt: '#9a7a4a', dk: '#3a2614', m: '#2a2018', mL: '#44342a', mD: '#16110c', pl: '#5a4028', plL: '#7e5e3c', plD: '#2a1c10', tr: '#8ad03a', gem: '#9bff3a', eye: '#b0ff3a',
      cape: '#86c83e', capeD: '#264a12', hood: '#4f8a2a', hoodL: '#7cb84a', hoodD: '#1c3410', antler: '#d2b88e', antlerD: '#7a6040', boot: '#3a2a1a', bootL: '#5e4630', hand: '#3a2a1c', handD: '#22180e', beltC: '#3a2614' }),
  },
  {
    id: 'nebulon', name: 'Nebulon', title: 'The Cosmic Archivist', blurb: 'Haloed keeper of the stars, trailed by tiny planets.', tail: 'starcape', tc: 'pl',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'gaunt', foot: 'sabaton', pack: 'none', shoulder: 'nebula', aura: 'cosmic', ring: '#a45cff', face: [.5, .38, .66],
    jet: ['#a45cff', '#f0e0ff'], glows: [['head', -4, -2, 16, 9, 'eye'], ['head', -16, -30, 30, 14, '#ffd24a']],
    pal: () => ({ col: '#4a3a8a', lt: '#7a6ac0', dk: '#241a4a', m: '#1e1a30', mL: '#342e4e', mD: '#100e1a', pl: '#3a2e6e', plL: '#5e4ea0', plD: '#1a1238', tr: '#f0c050', gem: '#4fb8ff', eye: '#cc80ff',
      cape: '#34287a', capeD: '#8a46ff', hood: '#5a4a9a', hoodL: '#7e6ec4', hoodD: '#241a48', gold: '#f0c050', goldD: '#9a6a14', boot: '#c8962a', bootL: '#f4cc66', hand: '#2a2440', handD: '#18142a', beltC: '#2a2050' }),
  },
  {
    id: 'crimsonhowl', name: 'Crimsonhowl', title: 'The Blood Hunter', blurb: 'White-maned wolf with war paint and a blood-red cape.', tail: 'cape', tc: 'pl',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'gaunt', foot: 'sabaton', pack: 'none', shoulder: 'fur', aura: 'blood', ring: '#ff2a2a', face: [.5, .34, .66],
    jet: ['#ff3030', '#ffd8d0'], glows: [['head', -4, -2, 16, 9, 'eye']],
    pal: () => ({ col: '#b81a24', lt: '#ff5a5a', dk: '#4a0a10', m: '#221c22', mL: '#3a3038', mD: '#110d11', pl: '#2c2228', plL: '#4a3c44', plD: '#140f12', tr: '#e8282a', gem: '#ff3a3a', eye: '#ff4a2a',
      cape: '#c81c26', capeD: '#320508', fur: '#f6f6f8', furD: '#9a9aa8', boot: '#241c22', bootL: '#3e3238', hand: '#2a2228', handD: '#171216', beltC: '#4a0a10' }),
  },
  {
    id: 'radiantex', name: 'Radiantex', title: 'The Light Exorcist', blurb: 'Winged exorcist in white and gold, crowned by a halo.', tail: 'cape', wings: 'angel', tc: 'pl',
    arm: ['m', 'mD'], leg: ['m', 'mD'], hand: 'gaunt', foot: 'sabaton', pack: 'none', shoulder: 'gold', aura: 'holy', ring: '#ffd24a', face: [.5, .37, .62],
    jet: ['#ffc83a', '#fffbe0'], glows: [['head', -4, -2, 16, 9, 'eye'], ['head', -16, -32, 30, 16, '#ffd24a']],
    pal: () => ({ col: '#f4efe2', lt: '#ffffff', dk: '#c4b088', m: '#1e1c24', mL: '#34303c', mD: '#100e14', pl: '#f6f2e8', plL: '#ffffff', plD: '#c4b48c', tr: '#f0c040', gem: '#3fb8ff', eye: '#ffc83a',
      cape: '#f6f2e8', capeD: '#d2b878', hood: '#f6f4ee', hoodL: '#ffffff', hoodD: '#b8b0a0', gold: '#f2c444', goldD: '#9a7010', boot: '#f2eee4', bootL: '#ffffff', hand: '#f2eee4', handD: '#b8ae98', beltC: '#3a3428' }),
  },
];
// trailing parts, simulated as a short rope in Player.anim. at: where it hangs from
const TAILS = {
  scarf: { at: 'neck', grav: 420, push: 160, L: 5.4, W: [6.2, 5.8, 5.4, 5, 4.6, 4.2], col: 'scarf' },
  cape: { at: 'neck', grav: 460, push: 220, L: 6.4, W: [12, 17, 21, 24, 26, 27], cape: true },
  leafcape: { at: 'neck', grav: 460, push: 220, L: 6.4, W: [12, 17, 21, 24, 26, 27], cape: true, leaves: true },
  starcape: { at: 'neck', grav: 460, push: 220, L: 6.4, W: [12, 17, 21, 24, 26, 27], cape: true, stars: true },
};
const _pal = new Map();
function heroPal(col, H, flash = 0) {
  const key = col + H.id + flash; let p = _pal.get(key); if (p) return p;
  const f = c => flash ? mix(c, '#ffffff', flash) : c;
  p = {
    col, lt: mix(col, '#ffffff', .42), dk: mix(col, '#1d1433', .34), pants: mix(col, '#1a1d2e', .55), pantsD: mix(col, '#12141f', .68),
    boot: '#2a2f42', bootL: '#4a5270', glove: '#3a4058', gloveD: '#2a2e42', metal: '#c9d1dd', metalD: '#7d889b', pack: '#4b546c', packL: '#6f7a96',
    skin: '#f1c29a', hair: '#2a1a24', white: '#ffffff', m: '#555', mL: '#888', mD: '#333', s: '#ddd', sD: '#aaa',
    eye: '#ffd23e', gold: '#f0c050', goldD: '#9a6a14', hand: '#2a2630', handD: '#18161c', beltC: '#2a2630', fur: '#ffffff', furD: '#b0bed2',
  };
  Object.assign(p, H.pal ? H.pal(col) : {});
  if (!p.scarf) p.scarf = p.col;
  for (const k in p) p[k] = f(p[k]);
  if (_pal.size > 400) _pal.clear(); _pal.set(key, p); return p;
}

// ---- small drawing helpers ----
function vgrad(c, y0, y1, a, b, d) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(d ? .5 : 1, b); if (d) g.addColorStop(1, d); return g; }
function lgrad(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function inked(c, fill, lw = 3.2) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); c.fillStyle = fill; c.fill(); }
// a feather / leaf / flame tongue from (x, y) pointing at angle a, length l, half-width w
function leafPath(c, x, y, l, w, a) {
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v];
  const p1 = P(l * .45, -w), p2 = P(l, 0), p3 = P(l * .45, w);
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); c.quadraticCurveTo(p3[0], p3[1], x, y); c.closePath();
}
function leaf(c, x, y, l, w, a, fill, lw = 1.6) { leafPath(c, x, y, l, w, a); inked(c, fill, lw); }
// a leaf filled with a gradient along its length
function gleaf(c, x, y, l, w, a, c0, c1, lw = 1.6) { leafPath(c, x, y, l, w, a); c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); c.fillStyle = lgrad(c, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, [c0, c1]); c.fill(); }
// a tongue of fire, red at the root and pale at the tip
function fireTongue(c, x, y, l, w, a, lw = 1.7) {
  leafPath(c, x, y, l, w, a); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
  c.fillStyle = lgrad(c, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, ['#b8201a', '#ff5a1a', '#ffa02a', '#ffe27a']); c.fill();
}
// a closed shape through points, rounded except at points flagged sharp ([x, y, 1])
function blob(c, pts) {
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(pts[n - 1], pts[0]);
  c.beginPath(); c.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % n]); if (p[2]) { c.lineTo(p[0], p[1]); c.lineTo(m[0], m[1]); } else c.quadraticCurveTo(p[0], p[1], m[0], m[1]); }
  c.closePath();
}
// a horn: a tapered, pointed shape along points; fill may be a colour or a gradient
function horn(c, pts, w0, fill, ridge) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = w0 * .62 * (1 - i / (n - 1)) ** .85;
    L.push([pts[i][0] - dy / d * w, pts[i][1] + dx / d * w]); R.push([pts[i][0] + dy / d * w, pts[i][1] - dx / d * w]);
  }
  L[0][2] = R[0][2] = 1; const tip = pts[n - 1];
  blob(c, [...L.slice(0, n - 1), [tip[0], tip[1], 1], ...R.slice(0, n - 1).reverse()]); c.lineJoin = 'round'; inked(c, fill, 2.2);
  if (ridge) { c.strokeStyle = ridge; c.lineWidth = 1.1; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n - 1; i++) c.lineTo((pts[i][0] + L[i][0]) / 2, (pts[i][1] + L[i][1]) / 2); c.stroke(); }
}
// a spiky ring of fur or hair: points alternate between r and r * (1 + spike) over angles a0..a1, closed through the centre
function fluff(c, cx, cy, rx, ry, a0, a1, n, spike, fill, lw = 2.4) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), k = i % 2 ? 1 + spike : 1; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, i % 2]); }
  pts.push([cx, cy]); blob(c, pts); inked(c, fill, lw);
}
function xEye(c, x, y, col = INK) { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 2, y - 2); c.lineTo(x + 2, y + 2); c.moveTo(x + 2, y - 2); c.lineTo(x - 2, y + 2); c.stroke(); }
// a fierce glowing eye: flat angry brow sloping down toward the nose (inner = +1 when the nose is to the right)
function fierceEye(c, o, x, y, w, h, inner, col) {
  if (o.dead) return xEye(c, x, y, '#4a4f5e');
  const ly = clamp(Math.sin(o.look || 0), -1, 1) * .5;
  if (o.blink || o.hurt) { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - inner * w, y - h * .35 + ly); c.lineTo(x + inner * w, y + h * .25 + ly); c.stroke(); return; }
  c.save(); c.translate(x, y + ly);
  c.beginPath(); c.moveTo(-inner * w, -h * .7); c.lineTo(inner * w, h * .1); c.quadraticCurveTo(inner * w * .3, h * 1.25, -inner * w * .75, h * .45); c.quadraticCurveTo(-inner * w * 1.05, h * .1, -inner * w, -h * .7); c.closePath();
  c.fillStyle = col; c.fill(); c.lineWidth = .9; c.strokeStyle = rgba('#000000', .55); c.stroke();
  c.beginPath(); c.ellipse(inner * w * .12, h * .08, w * .4, h * .34, 0, 0, TAU); c.fillStyle = mix(col, '#ffffff', .8); c.fill();
  c.restore();
}
// the dark face inside a hood or helm, with a faint rim of the eye colour
function voidFace(c, x, y, rx, ry, col, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = vgrad(c, y - ry, y + ry, '#1c1a26', '#07070c'); c.fill();
  c.lineWidth = 1.2; c.strokeStyle = rgba(col, .45); c.beginPath(); c.ellipse(x, y, rx - .8, ry - .8, rot, -1.2, 1.4); c.stroke();
}
function gem(c, x, y, s, col) {
  path(c, [[x, y - s * 1.4], [x + s, y], [x, y + s * 1.2], [x - s, y]]); inked(c, lgrad(c, x - s, y - s, x + s, y + s, [mix(col, '#ffffff', .7), col, mix(col, '#000000', .45)]), 1.2);
  c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(x - s * .3, y - s * .6); c.lineTo(x, y - s * 1.1); c.lineTo(x + s * .15, y - s * .4); c.fill();
}
function halo(c, x, y, rx, ry, rot, col, colD) {
  c.lineCap = 'round'; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.strokeStyle = INK; c.lineWidth = 3.8; c.stroke(); c.strokeStyle = colD; c.lineWidth = 2.4; c.stroke(); c.strokeStyle = col; c.lineWidth = 1.3; c.stroke();
}
function sparkle(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r * .8, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r * .8, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
// glowing seams: lava cracks, lightning, runes
function glowLines(c, lines, col, lw = 1.3) {
  c.lineCap = c.lineJoin = 'round';
  for (const [w, cl] of [[lw + 1.8, 'rgba(10,4,10,.55)'], [lw, col], [lw * .4, mix(col, '#ffffff', .65)]]) {
    c.strokeStyle = cl; c.lineWidth = w; c.beginPath();
    for (const L of lines) { c.moveTo(L[0][0], L[0][1]); for (let i = 1; i < L.length; i++) c.lineTo(L[i][0], L[i][1]); }
    c.stroke();
  }
}

// ---- the cape: a filled strip along the rope with a tattered end ----
function drawTail(c, s, H, P) {
  const T = TAILS[H.tail]; if (!T) return; const n = s.length, W = T.W;
  for (const q of s) if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) return; // a rope that has not settled yet
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (!T.cape) { for (const [ex, cl] of [[3.4, INK], [0, P[T.col]]]) { c.strokeStyle = cl; for (let i = 1; i < n; i++) { c.lineWidth = W[i - 1] + ex; c.beginPath(); c.moveTo(s[i - 1].x, s[i - 1].y); c.lineTo(s[i].x, s[i].y); c.stroke(); } } return; }
  const L = [], R = [], dir = i => { const a = s[Math.max(0, i - 1)], b = s[Math.min(n - 1, i + 1)]; return Math.atan2(b.y - a.y, b.x - a.x); };
  for (let i = 0; i < n; i++) { const a = dir(i), w = (i ? W[i - 1] : W[0] * .55) / 2, nx = -Math.sin(a), ny = Math.cos(a); L.push([s[i].x + nx * w, s[i].y + ny * w]); R.push([s[i].x - nx * w, s[i].y - ny * w]); }
  const e = s[n - 1], a = dir(n - 1), ca = Math.cos(a), sa = Math.sin(a), teeth = [];
  for (let j = 1; j < 8; j++) { const k = j / 8, x = lerp(L[n - 1][0], R[n - 1][0], k), y = lerp(L[n - 1][1], R[n - 1][1], k), d = j % 2 ? 9 + (j % 3) * 2 : -1; teeth.push([x + ca * d, y + sa * d, j % 2]); }
  if (T.leaves) for (let i = 2; i < n; i++) for (const side of [L, R]) gleaf(c, side[i][0], side[i][1], 9, 2.8, dir(i) + (side === L ? .9 : -.9), P.cape, P.capeD, 1.2);
  const shape = () => blob(c, [[L[0][0], L[0][1], 1], ...L.slice(1, n - 1), [L[n - 1][0], L[n - 1][1], 1], ...teeth, [R[n - 1][0], R[n - 1][1], 1], ...R.slice(1, n - 1).reverse(), [R[0][0], R[0][1], 1]]);
  shape(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.fillStyle = lgrad(c, s[0].x, s[0].y, e.x + ca * 8, e.y + sa * 8, [P.cape, P.cape, P.capeD]); c.fill();
  c.save(); shape(); c.clip();
  c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; for (const k of [.3, .7]) { c.beginPath(); for (let i = 1; i < n; i++) { const x = lerp(L[i][0], R[i][0], k), y = lerp(L[i][1], R[i][1], k); i > 1 ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.4; c.beginPath(); for (let i = 1; i < n; i++) { const x = lerp(L[i][0], R[i][0], .12), y = lerp(L[i][1], R[i][1], .12); i > 1 ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  if (T.stars) for (let i = 0; i < 6; i++) { const q = s[1 + (i % (n - 1))], tw = .5 + .5 * Math.sin(i * 7.3 + (s[0].x + s[0].y) * .02); sparkle(c, q.x + Math.sin(i * 3.1) * 5, q.y + Math.cos(i * 2.3) * 4, 1.6 + tw, rgba('#ffffff', .5 + tw * .4)); }
  c.restore();
  if (H.id === 'thunderfang') { c.strokeStyle = P.tr; c.lineWidth = 1.4; c.beginPath(); c.moveTo(R[1][0], R[1][1]); for (let i = 2; i < n; i++) c.lineTo(R[i][0], R[i][1]); c.stroke(); }
}

// ---- wings, drawn in the torso's frame (x forward) behind everything else ----
function drawWings(c, H, P, q) {
  const s = clamp(q.jet * 1.3 + (q.air ? .25 : 0), 0, 1), flap = Math.sin(q.t * (5 + 8 * s)) * (.06 + .16 * s);
  for (const far of [1, 0]) { // two big feathered wings fanned out behind the back
    c.save(); c.translate(-9 + far * 4, -5 - far * 3); if (far) c.globalAlpha = .9;
    for (let row = 0; row < 3; row++) for (let i = 7 - row; i >= 0; i--) {
      const a = lerp(-1.25 - row * .15, -3.35 + row * .12, i / 7) - s * .2 + flap * (1 + i * .1), l = (row === 0 ? 38 : row === 1 ? 27 : 16) - Math.abs(i - 2.5) * (row ? 1.2 : 2) + s * 5;
      const c0 = far ? P.hoodD : '#ffffff', c1 = row === 0 ? (far ? P.goldD : P.gold) : far ? mix(P.hoodD, P.goldD, .3) : '#f6ead0';
      gleaf(c, 0, 0, l, row === 0 ? 4 : 4.8, a, c0, c1, 1.6);
    }
    c.restore();
  }
}

// ---- back gear (none: everyone flies on boot flames) ----
const JET_NOZ = [[-19.6, 19], [-13.4, 19]];
function drawPack() { }
// ---- a scarf wrapped up to the chin, drawn over the head's lower edge ----
function drawScarf(c, H, P) {
  const sc = P.scarf, scD = mix(sc, '#000000', .35);
  c.beginPath(); c.ellipse(1.5, -8, 11, 4.2, -.06, 0, TAU); inked(c, vgrad(c, -12, -4, mix(sc, '#ffffff', .3), sc, scD), 2.6);
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-6, -10); c.quadraticCurveTo(0, -7.6, 8, -9.6); c.moveTo(-5, -7); c.quadraticCurveTo(1, -5, 9, -6.6); c.stroke();
  gleaf(c, -8, -7, 10, 3, 2.5, sc, scD, 1.6);
}
// a strip of armour along part of a limb segment (knee pads, shin guards, bracers)
function plate(c, a, b, t0, t1, w0, w1, fill, hi) {
  const x0 = lerp(a[0], b[0], t0), y0 = lerp(a[1], b[1], t0), x1 = lerp(a[0], b[0], t1), y1 = lerp(a[1], b[1], t1), L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
  const h0 = w0 / 2, h1 = w1 / 2; c.beginPath(); c.moveTo(x0 + nx * h0, y0 + ny * h0); c.lineTo(x1 + nx * h1, y1 + ny * h1); c.lineTo(x1 - nx * h1, y1 - ny * h1); c.lineTo(x0 - nx * h0, y0 - ny * h0); c.closePath();
  c.lineJoin = 'round'; inked(c, fill, 2);
  if (hi) { c.strokeStyle = hi; c.lineWidth = 1.3; c.beginPath(); const s = ny > 0 ? -1 : 1; c.moveTo(x0 + nx * h0 * .5 * s, y0 + ny * h0 * .5 * s); c.lineTo(x1 + nx * h1 * .5 * s, y1 + ny * h1 * .5 * s); c.stroke(); }
}

// ---- torso, in its own frame: x forward, y down, about -10.5 (neck) to 15.5 (hips) ----
function drawTorso(c, H, P) {
  torsoPath(c); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke(); c.fillStyle = vgrad(c, -10, 16, P.mL, P.m, P.mD); c.fill();
  const chest = [[-1.5, -11], [12, -11], [13.6, -3], [10, 5.6], [1, 5.6], [-3, -3]];
  c.save(); torsoPath(c); c.clip();
  c.fillStyle = 'rgba(10,6,20,.3)'; c.beginPath(); c.ellipse(-11, 5, 6, 15, 0, 0, TAU); c.fill();
  path(c, chest); inked(c, vgrad(c, -11, 6, P.plL, P.pl, P.plD), 1.6);
  path(c, chest); c.strokeStyle = P.tr; c.lineWidth = .9; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(1, -8.6); c.quadraticCurveTo(7, -9.6, 11.4, -8.2); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(5.5, -10.5); c.lineTo(5.5, 5); c.moveTo(1, 8.2); c.lineTo(12, 8.2); c.stroke();
  switch (H.id) { // per-fighter detail on the chest
    case 'infernus': glowLines(c, [[[2, 1.5], [5, -1], [8, 1.5]], [[-9, -4], [-6, -1], [-8, 3]]], '#ff5a1a', .9); break;
    case 'voidreaper': c.fillStyle = rgba(P.tr, .5); c.fillRect(-12, 6.4, 25, 1.4); break;
    case 'verdantis': for (const [x, y, a] of [[1, -6, -.4], [7, -3, .3], [3, 2, -.2]]) gleaf(c, x, y, 7, 2.2, a, P.cape, P.capeD, 1); break;
    case 'nebulon': for (const [x, y] of [[2, -6], [9, -2], [4, 2]]) sparkle(c, x, y, 1.6, rgba('#ffffff', .8)); break;
  }
  c.restore();
  gem(c, 5.6, -2, 2.2, P.gem);
  c.fillStyle = INK; c.fillRect(-12, 10.4, 25, 4.4); c.fillStyle = P.beltC; c.fillRect(-11, 11.1, 23, 3); c.fillStyle = P.tr; c.fillRect(-11, 11.1, 23, .8);
  rr(c, 2.4, 9.9, 5.6, 5.4, 1.4, INK); rr(c, 3.3, 10.8, 3.8, 3.6, .8, P.tr);
  switch (H.id) { // collars and hanging pieces
    case 'infernus': for (const [x, a, l] of [[-9, -2.4, 9], [-5, -2.1, 8], [-1, -1.85, 7]]) gleaf(c, x, -9, l, 2.3, a, P.plL, P.mD, 1.3); break;
    case 'nebulon': path(c, [[-1, 13], [9, 13], [8.4, 23], [4, 20.5], [-.4, 23]]); inked(c, vgrad(c, 13, 23, P.pl, P.plD), 1.8); c.strokeStyle = P.gold; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 14); c.lineTo(.4, 21.4); c.moveTo(8, 14); c.lineTo(7.6, 21.4); c.stroke(); gem(c, 4.2, 16.5, 1.6, P.gem); break;
    case 'thunderfang': case 'radiantex': c.strokeStyle = P.gold; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-10, -9.6); c.quadraticCurveTo(1, -12, 12, -9.4); c.stroke(); break;
    case 'verdantis': for (const [x, a] of [[-10, 2.2], [-4, 1.9], [2, 1.7], [7, 1.45]]) gleaf(c, x, 13, 9, 2.6, a, P.cape, P.capeD, 1.3); break;
  }
  // the cloak off the shoulders, wrapped over the back of the body (the long cape flies out from the neck behind)
  const tr = P.gold && /thunderfang|radiantex|nebulon/.test(H.id) ? P.gold : P.tr;
  const cl = () => { c.beginPath(); c.moveTo(.5, -11.8); c.quadraticCurveTo(-11, -13, -14, -4); c.quadraticCurveTo(-15.6, 7, -13, 17.5); c.lineTo(-10.4, 14.6); c.lineTo(-8.2, 18.6); c.lineTo(-6, 14.2); c.lineTo(-4, 16.4); c.quadraticCurveTo(-5.4, 2, -.6, -6.2); c.closePath(); };
  if (H.tail) {
    if (H.id === 'verdantis') for (const [y, a] of [[-2, 2.6], [5, 2.4], [12, 2.1]]) gleaf(c, -13.5, y, 8, 2.6, a, P.cape, P.capeD, 1.2);
    cl(); c.lineJoin = 'round'; inked(c, lgrad(c, 0, -12, -9, 18, [mix(P.cape, '#ffffff', .12), P.cape, P.capeD]), 2.2);
    c.save(); cl(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-8, -8); c.quadraticCurveTo(-11, 4, -9.4, 15); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-3, -11); c.quadraticCurveTo(-11, -10, -12.6, -2); c.stroke();
    if (H.id === 'nebulon') for (const [x, y] of [[-9, -1], [-11, 8], [-7, 12]]) sparkle(c, x, y, 1.5, rgba('#ffffff', .85));
    c.restore();
    c.strokeStyle = tr; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-4.4, 15.6); c.quadraticCurveTo(-5.8, 2, -1.2, -6.6); c.stroke();
    if (H.id === 'infernus' || H.id === 'crimsonhowl') glowLines(c, [[[-12.5, 16.5], [-11.5, 10], [-12.6, 4]]], H.id === 'infernus' ? '#ff6a1a' : '#ff2a3a', .8);
  }
}

// ---- front shoulder (over the front arm) ----
function drawShoulder(c, H, P, sh) {
  c.save(); c.translate(sh[0], sh[1]); c.scale(.8, .8); c.translate(-sh[0], -sh[1]); drawShoulder0(c, H, P, sh); c.restore();
}
function drawShoulder0(c, H, P, sh) {
  const [x, y] = sh, pad = (fill, rim) => { c.beginPath(); c.ellipse(x, y - .5, 8.4, 7, 0, Math.PI * 1.02, Math.PI * 2); c.lineTo(x + 7.8, y + 3.8); c.quadraticCurveTo(x, y + 6.4, x - 8.4, y + 3.2); c.closePath(); inked(c, fill, 2.4); if (rim) { c.strokeStyle = rim; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 7.4, y + 2.6); c.quadraticCurveTo(x, y + 5, x + 7, y + 3); c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y - .5, 6.4, 5, 0, Math.PI * 1.15, Math.PI * 1.55); c.stroke(); };
  switch (H.shoulder) {
    case 'spike':
      for (const [dx, a, l] of [[-4, -2.3, 11], [.5, -1.95, 9.5], [4, -1.6, 7]]) gleaf(c, x + dx, y - 3, l, 2.5, a, P.plL, P.mD, 1.4);
      pad(vgrad(c, y - 7, y + 6, P.plL, P.pl, P.plD), P.tr); return;
    case 'fur': pad(vgrad(c, y - 7, y + 6, P.plL, P.pl, P.plD), P.tr); fluff(c, x, y - 4, 8.6, 3.4, Math.PI * .98, Math.PI * 2.02, 9, .32, vgrad(c, y - 9, y - 2, '#ffffff', P.fur, P.furD), 1.6); return;
    case 'void': pad(vgrad(c, y - 7, y + 6, P.plL, P.pl, P.plD), P.tr); gem(c, x, y - 2.5, 2.2, P.gem); return;
    case 'gold':
      pad(vgrad(c, y - 7, y + 6, '#ffffff', P.pl, P.plD), P.gold); c.strokeStyle = P.gold; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y - .5, 8.4, 7, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); gem(c, x, y - 2.4, 1.8, P.gem); return;
    case 'leaf':
      for (const [dx, a] of [[-4, 2.4], [-1, 2.0], [3, 1.6]]) gleaf(c, x + dx, y, 10, 3, a, P.cape, P.capeD, 1.4);
      pad(vgrad(c, y - 7, y + 6, P.plL, P.pl, P.plD), P.tr); return;
    case 'nebula': pad(vgrad(c, y - 7, y + 6, P.plL, P.pl, P.plD), P.gold); sparkle(c, x - 1, y - 2.5, 2.2, '#ffe9a0'); return;
  }
  circ(c, x + .5, y - .5, 5.6, INK); circ(c, x + .5, y - .5, 4, P[H.arm[0]]);
}
function drawHand(c, p, H, P, back) {
  const [x, y] = p;
  if (H.hand === 'gaunt') { circ(c, x, y, 5, INK); c.fillStyle = vgrad(c, y - 4, y + 4, back ? P.handD : mix(P.hand, '#ffffff', .2), back ? P.handD : P.hand); c.beginPath(); c.arc(x, y, 3.6, 0, TAU); c.fill(); c.strokeStyle = P.tr; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 2.4, -1.2, 1.2); c.stroke(); return; }
  glove(c, p, P, back);
}
function drawFoot(c, f, H, P, back) {
  if (H.foot === 'sabaton') {
    rrPath(c, f[0] - 6.5, f[1] - 10, 16.5, 10.5, [4, 6, 2, 2]); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); c.fillStyle = vgrad(c, f[1] - 10, f[1], back ? P.boot : P.bootL, back ? mix(P.boot, '#000000', .3) : P.boot); c.fill();
    c.fillStyle = INK; c.fillRect(f[0] - 6, f[1] - 2.4, 15.6, 2.4); c.fillStyle = P.tr; c.fillRect(f[0] - 5.4, f[1] - 6.4, 9, 1.2);
    if (!back) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(f[0] + 2, f[1] - 8.6, 4, 1.2); }
    return;
  }
  drawBootH(c, f, P, back);
}

// ---- heads: centre (0, 0), radius about 12, facing +x ----
function drawHead(c, H, P, o) {
  const t = o.t || 0, fl = i => Math.sin(t * 9 + i * 1.7) * .08, E = (x1, y1, x2, y2, w = 2.6, h = 2) => { fierceEye(c, o, x1, y1, w, h, 1, P.eye); fierceEye(c, o, x2, y2, w * .9, h * .95, -1, P.eye); };
  const hood = (pts, g) => { blob(c, pts); inked(c, g, 3.4); };
  c.lineJoin = c.lineCap = 'round';
  switch (H.id) {
    case 'infernus': { // black horned helm, a flame-shaped red mask, fire streaming off the crown
      [[-10, -2, 17, 4.4, -2.9], [-9, -8, 24, 5.4, -2.5], [-5, -12, 28, 5.6, -2.1], [0, -13, 22, 4.8, -1.75], [5, -12, 14, 3.6, -1.4]].forEach(([x, y, l, w, a], i) => fireTongue(c, x, y, l, w, a + fl(i)));
      horn(c, [[-6, -6], [-12, -12], [-13, -20], [-9, -27]], 6.4, vgrad(c, -27, -6, '#4a4450', P.horn), 'rgba(255,90,40,.5)');
      hood([[13.5, -3], [13, 5], [8, 11.5], [-1, 12.5], [-9, 9.5], [-12.5, 2], [-11, -7], [-5, -12], [4, -12.6], [11, -9]], vgrad(c, -13, 13, P.plL, P.pl, P.plD));
      voidFace(c, 7, 2.4, 6.6, 7, P.eye);
      blob(c, [[1, -1.6, 1], [5, -2.6], [7.4, -4.4], [9.6, -2.6], [14, -1.8, 1], [13, -7], [9, -12], [7.6, -17, 1], [4.2, -12.6], [-1, -9]]); inked(c, lgrad(c, 0, -17, 4, 0, ['#ffe0a0', '#ff4a1a', '#a8141a']), 1.8);
      leafPath(c, 7.4, -3.6, 12, 2.2, -1.75 + fl(9)); c.fillStyle = lgrad(c, 7, -4, 6, -15, ['#ffffff', '#ffe27a']); c.fill();
      E(4.2, .6, 10.6, .2, 2.8, 2.1);
      horn(c, [[3, -9], [8, -15], [9, -23], [5, -30]], 6.8, vgrad(c, -30, -9, '#5a5260', P.horn), 'rgba(255,90,40,.5)');
      return;
    }
    case 'frostbane': { // tall pointed white hood, an empty face with icy eyes
      const pts = [[13.5, 1], [12.5, 9], [5, 13], [-6, 12.5], [-12.5, 6], [-13, -4], [-9.5, -12], [-5, -24, 1], [2.5, -14], [10, -9.5]];
      hood(pts, vgrad(c, -24, 13, P.hoodL, P.hood, P.hoodD));
      c.save(); blob(c, pts); c.clip();
      c.fillStyle = 'rgba(70,110,160,.25)'; c.beginPath(); c.ellipse(-8, 4, 9, 12, 0, 0, TAU); c.fill();
      c.strokeStyle = rgba(P.tr, .7); c.lineWidth = .9; c.beginPath(); c.moveTo(-5, -20); c.lineTo(-6, -13); c.lineTo(-3, -9); c.moveTo(-10, -3); c.lineTo(-7, 1); c.lineTo(-9, 5); c.stroke(); c.restore();
      voidFace(c, 7, 1.6, 7.4, 8.8, P.eye);
      c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(7, 1.6, 8.2, 9.6, 0, -2.2, 1.3); c.stroke();
      E(4.4, 0, 10.4, -.4);
      return;
    }
    case 'voidreaper': { // dark hood with a void crystal and two crescent horns
      const hg = vgrad(c, -30, -6, '#e8c4ff', '#a050ff', '#4a1a8a');
      horn(c, [[-6, -6], [-14, -11], [-17, -20], [-13, -29], [-7, -33]], 7.4, hg, 'rgba(255,255,255,.5)');
      hood([[13.5, 0], [12.5, 9], [5, 13], [-6, 12.5], [-12.5, 6], [-16, 0, 1], [-12, -5], [-12, -11], [-4, -14.5], [6, -13.5], [11, -9]], vgrad(c, -15, 13, P.hoodL, P.hood, P.hoodD));
      c.fillStyle = '#c8282a'; leafPath(c, -3, -12.5, 9, 1.6, -2.5); c.fill();
      voidFace(c, 7, 2.2, 7, 8.2, P.eye);
      E(4.4, .8, 10.4, .4);
      gem(c, 7.6, -9.6, 3, P.gem);
      horn(c, [[3, -10], [8, -16], [10, -25], [6, -33], [1, -36]], 7.4, hg, 'rgba(255,255,255,.5)');
      return;
    }
    case 'thunderfang': { // swept silver hair, a gold V crest with a blue gem, a glowing ear ring
      [[-3, -9, 22, 5, -2.55], [-7, -4, 20, 4.8, -2.85], [-9, 2, 15, 4.2, -3.1], [1, -12, 22, 5, -2.2], [5, -12.5, 17, 4.4, -1.85]].forEach(([x, y, l, w, a], i) => gleaf(c, x, y, l, w, a + Math.sin(t * 4 + i) * .03, P.hair, P.hairD, 1.8));
      hood([[13.5, -1], [13, 6], [8, 11.5], [-1, 12.5], [-9, 9.5], [-12, 2], [-10.5, -7], [-4, -11.6], [5, -12], [11, -8]], vgrad(c, -13, 13, P.hair, '#d6dce8', P.hairD));
      voidFace(c, 7.2, 2.4, 6.8, 7.4, P.eye);
      E(4.4, 1.4, 10.4, 1, 2.6, 2);
      blob(c, [[1, -3.6, 1], [7.6, -5.6], [14.2, -3.4, 1], [13.6, -6.8], [9.6, -9], [12, -18, 1], [6.4, -11], [2.6, -16, 1], [2.6, -8]]); inked(c, lgrad(c, 0, -18, 6, -3, ['#fff2b0', P.gold, P.goldD]), 1.8);
      gem(c, 7.6, -7.6, 2.4, P.gem);
      circ(c, -4, 1.5, 6.6, INK); c.fillStyle = lgrad(c, -10, -4, 2, 7, ['#fff2b0', P.gold, P.goldD]); c.beginPath(); c.arc(-4, 1.5, 5.4, 0, TAU); c.fill();
      circ(c, -4, 1.5, 3.6, '#0a1420'); { const g = c.createRadialGradient(-4, 1.5, .3, -4, 1.5, 3.2); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, P.gem); g.addColorStop(1, '#0a3a66'); c.fillStyle = g; c.beginPath(); c.arc(-4, 1.5, 3, 0, TAU); c.fill(); }
      gleaf(c, 2, -12, 14, 3.6, -1.55, P.hair, P.hairD, 1.6);
      return;
    }
    case 'verdantis': { // green hood, branching antlers, green eyes in the dark
      const ag = vgrad(c, -34, -8, '#f0dcb4', P.antler, P.antlerD), antler = (beam, tines, w) => { for (const tn of tines) horn(c, tn, w * .6, ag); horn(c, beam, w, ag, 'rgba(90,60,30,.45)'); };
      const pts = [[13.5, 1], [12.5, 9], [5, 13], [-6, 12.5], [-12.5, 6], [-13, -4], [-9, -11.5], [0, -15, 1], [6, -12.5], [11, -8.5]];
      antler([[-5, -8], [-10, -15], [-13, -23], [-11, -31]], [[[-10, -15], [-16, -18], [-21, -17]], [[-12.5, -22], [-18, -26], [-20, -31]]], 5.4);
      hood(pts, vgrad(c, -15, 13, P.hoodL, P.hood, P.hoodD));
      c.save(); blob(c, pts); c.clip(); for (const [x, y, a] of [[-8, -6, -1.2], [-10, 2, -2.2], [-4, -11, -.8]]) gleaf(c, x, y, 8, 2.4, a, P.hoodL, P.hood, 1); c.restore();
      voidFace(c, 7, 1.8, 7.2, 8.4, P.eye);
      c.strokeStyle = P.antlerD; c.lineWidth = 2; c.beginPath(); c.ellipse(7, 1.8, 8, 9.2, 0, -2.3, 1.3); c.stroke();
      E(4.4, .6, 10.4, .2);
      antler([[3, -10], [5, -18], [3, -26], [6, -33]], [[[5, -17], [11, -21], [15, -20]], [[3.6, -25], [-1, -30], [-2, -34]]], 5.6);
      return;
    }
    case 'nebulon': { // gold-trimmed cosmic hood, a halo and a star gem
      const pts = [[13.5, 1], [12.5, 9], [5, 13], [-6, 12.5], [-12.5, 6], [-13, -4], [-9, -11.5], [-2, -17, 1], [5, -13], [11, -8.5]];
      hood(pts, vgrad(c, -17, 13, P.hoodL, P.hood, P.hoodD));
      c.save(); blob(c, pts); c.clip();
      c.strokeStyle = P.gold; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-10, -2); c.lineTo(-6, -4); c.lineTo(-7, -8); c.moveTo(-4, 6); c.lineTo(-8, 8); c.moveTo(-2, -12); c.lineTo(-4, -8); c.lineTo(-1, -6); c.stroke();
      for (const [x, y] of [[-8, 3], [-3, -9]]) sparkle(c, x, y, 1.4, '#ffe9a0');
      c.restore();
      voidFace(c, 7, 1.8, 7.2, 8.4, P.eye);
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.ellipse(7, 1.8, 8.2, 9.4, 0, -2.4, 1.35); c.stroke(); c.strokeStyle = P.gold; c.lineWidth = 2.2; c.stroke();
      E(4.4, .6, 10.4, .2);
      gem(c, 8.2, -7.2, 2.2, P.gem);
      halo(c, -2, -19.5, 13, 3.6, -.22, '#fff2b0', P.gold);
      for (let i = 0; i < 3; i++) { const a = t * 1.6 + i * 2.1; sparkle(c, -2 + Math.cos(a) * 13, -19.5 + Math.sin(a) * 3.6 - 1, 1.8, '#fff6cc'); }
      return;
    }
    case 'crimsonhowl': { // white-maned wolf with war paint and red eyes
      fluff(c, -2, -1, 14, 13, Math.PI * .55, Math.PI * 1.75, 16, .45, vgrad(c, -18, 14, '#ffffff', P.fur, P.furD), 2.6);
      const ear = (b0, tip, b1) => { path(c, [b0, tip, b1]); inked(c, vgrad(c, tip[1], b0[1], '#3a3036', '#1e181c'), 2); path(c, [[lerp(b0[0], tip[0], .25), lerp(b0[1], tip[1], .25)], [lerp(tip[0], (b0[0] + b1[0]) / 2, .2), lerp(tip[1], (b0[1] + b1[1]) / 2, .2)], [lerp(b1[0], tip[0], .25), lerp(b1[1], tip[1], .25)]]); c.fillStyle = '#b81a24'; c.fill(); };
      ear([-6, -8], [-9, -24], [-1, -11]);
      blob(c, [[12, -4], [12.5, 4], [7, 10.5], [-1, 12], [-9, 9], [-12, 1], [-10, -8], [-3, -12.5], [6, -11.5]]); inked(c, vgrad(c, -12, 12, '#ffffff', '#e6e6ec', P.furD), 3.2);
      blob(c, [[5, -1], [17.5, .4], [19.6, 3], [17, 6.4], [7, 8.4], [4, 5]]); inked(c, vgrad(c, -1, 9, '#ffffff', '#cfd0d8'), 2);
      circ(c, 18.4, 1.9, 2.2, INK); circ(c, 17.8, 1.3, .7, '#5a5a66');
      if (o.fire || o.swing) { path(c, [[9, 6], [17, 5], [15, 9], [10, 9]]); inked(c, '#3a0a10', 1.2); c.fillStyle = '#ffffff'; path(c, [[11, 6], [12, 8], [13, 5.8]]); c.fill(); }
      else { c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(9, 6.6); c.quadraticCurveTo(13, 7.6, 17, 5.6); c.stroke(); }
      c.beginPath(); c.ellipse(6.6, -1.4, 7.2, 3.8, -.06, 0, TAU); c.fillStyle = '#2a242a'; c.fill();
      E(4.4, -1.2, 10, -1.6, 2.6, 1.9);
      for (const [x, a, l] of [[3, -1.75, 10], [6.4, -1.5, 9], [9.6, -1.25, 7]]) { leafPath(c, x, -5.4, l, 1.4, a); c.fillStyle = '#d4202a'; c.fill(); }
      for (const [y, a] of [[4, 2.6], [8, 2.3]]) gleaf(c, -9, y, 9, 2.4, a, '#ffffff', P.furD, 1.3);
      ear([1, -10], [3, -25], [7.4, -10.5]);
      return;
    }
    case 'radiantex': { // white hood with gold wing crests and a halo
      for (const [a, l] of [[-2.6, 20], [-2.25, 24], [-1.95, 18]]) gleaf(c, -6, -5, l, 3.8, a, '#fff8dc', P.gold, 1.6);
      hood([[13.5, 1], [12.5, 9], [5, 13], [-6, 12.5], [-12.5, 6], [-13, -4], [-9, -11.5], [-1, -15.5, 1], [6, -12.5], [11, -8.5]], vgrad(c, -16, 13, P.hoodL, P.hood, P.hoodD));
      c.strokeStyle = P.gold; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-1, -15); c.quadraticCurveTo(-5, -6, -12.5, 4); c.stroke();
      voidFace(c, 7, 1.8, 7.2, 8.4, P.eye);
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.ellipse(7, 1.8, 8.2, 9.4, 0, -2.4, 1.35); c.stroke(); c.strokeStyle = P.gold; c.lineWidth = 2.2; c.stroke();
      E(4.4, .8, 10.4, .4);
      blob(c, [[5.4, -4.6, 1], [8, -7], [10.6, -4.6, 1], [8, -16, 1]]); inked(c, lgrad(c, 8, -16, 8, -4, ['#fff2b0', P.gold, P.goldD]), 1.5);
      gem(c, 8, -6.6, 1.8, P.gem);
      for (const [a, l] of [[-1.4, 14], [-1.05, 11]]) gleaf(c, 10, -6, l, 2.8, a, '#fff8dc', P.gold, 1.4);
      halo(c, -1, -21, 12, 3.4, -.15, '#fff6cc', P.gold);
      sparkle(c, -1, -25.9, 3.4 + Math.sin(t * 5) * .6, '#fff6cc');
      return;
    }
  }
}
// ---- loose effects drawn as shapes (not light): ice shards, leaves, little planets ----
// called twice from Player.draw in the fighter's own frame: behind everything (front false) and over everything (front true)
function drawAura(c, H, P, p, t, front) {
  const hx = p.head[0], hy = p.head[1] - 6;
  switch (H.aura) {
    case 'ice': for (let i = 0; i < 4; i++) {
      const a = t * .8 + i * TAU / 4; if ((Math.sin(a) > 0) !== front) continue;
      const x = hx - 2 + Math.cos(a) * 26, y = hy + 4 + Math.sin(a * 2 + i) * 9 - i * 3, r = 3 + (i % 2) * 1.4;
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2 + i) * .4 + .3); path(c, [[0, -r * 2.2], [r * .8, 0], [0, r * 1.4], [-r * .8, 0]]); inked(c, lgrad(c, -r, -r * 2, r, r, ['#ffffff', '#8fe4ff', '#2f8fd8']), 1.3); c.restore();
    } return;
    case 'leaf': for (let i = 0; i < 4; i++) {
      const k = (t * .35 + i / 4) % 1, a = i * 2.4 + t; if ((Math.sin(a) > 0) !== front) continue;
      gleaf(c, hx - 10 + Math.cos(a) * 24 - k * 10, hy - 6 + k * 50, 7, 2.4, a * 1.3, '#a8e05a', '#3a7a1a', 1.1);
    } return;
    case 'cosmic': for (let i = 0; i < 2; i++) {
      const a = t * 1.1 + i * Math.PI; if ((Math.sin(a) > 0) !== front) continue;
      const x = hx - 3 + Math.cos(a) * 25, y = hy + 8 + Math.sin(a) * 6 - i * 4, r = i ? 3.6 : 4.4;
      circ(c, x, y, r + 1.4, INK); { const g = c.createRadialGradient(x - r * .4, y - r * .4, .4, x, y, r); g.addColorStop(0, '#f0d8ff'); g.addColorStop(.5, '#9a4cff'); g.addColorStop(1, '#2a1060'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
      if (i === 0) { c.strokeStyle = '#f0c050'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, r * 1.8, r * .5, -.35, 0, TAU); c.stroke(); }
    } return;
  }
}
// ---- light effects for Player.drawGlow (additive): embers, smoke, sparks, lightning, and a ring at the feet ----
function drawAuraGlow(c, H, p, t, onGround) {
  const hx = p.head[0], hy = p.head[1], gs = (col, x, y, s, a) => { c.globalAlpha = a; c.drawImage(glowSprite(col), x - s / 2, y - s / 2, s, s); };
  switch (H.aura) {
    case 'fire': for (let i = 0; i < 7; i++) { const k = (t * .7 + i / 7) % 1; gs(i % 2 ? '#ff7a1a' : '#ffb03a', Math.sin(i * 2.7 + t * 1.3) * 18 - 4, -4 - k * 70, 12 - k * 7, .55 * (1 - k)); } break;
    case 'ice': for (let i = 0; i < 4; i++) { const a = t * .8 + i * TAU / 4; gs('#6fd8ff', hx - 2 + Math.cos(a) * 26, hy - 2 + Math.sin(a * 2 + i) * 9 - i * 3, 16, .35); } break;
    case 'void': for (let i = 0; i < 5; i++) { const a = t * .9 + i * 1.3; gs('#8a3cff', Math.cos(a) * 20 - 4, -28 + Math.sin(a * 1.3) * 22, 26, .22); } break;
    case 'storm': {
      for (let i = 0; i < 4; i++) { const a = t * 1.2 + i * 1.6; gs('#3fc0ff', Math.cos(a) * 22 - 4, -32 + Math.sin(a) * 20, 14, .3); }
      const ph = Math.floor(t * 9); if (ph % 3) { c.globalAlpha = .85; c.strokeStyle = '#8fe8ff'; c.lineWidth = 1.6; c.beginPath(); for (let k = 0; k < 2; k++) { const sd = ph * 7.13 + k * 3.7, x0 = (Math.sin(sd) > 0 ? 1 : -1) * (18 + Math.abs(Math.sin(sd * 1.7)) * 6) - 4; let y = -58 + Math.sin(sd * 2.3) * 8; c.moveTo(x0, y); for (let j = 1; j < 5; j++) { y += 7; c.lineTo(x0 + Math.sin(sd * 9 + j * 5.1) * 5, y); } } c.stroke(); }
      break;
    }
    case 'leaf': for (let i = 0; i < 4; i++) { const k = (t * .35 + i / 4) % 1, a = i * 2.4 + t; gs('#8ad03a', hx - 10 + Math.cos(a) * 24 - k * 10, hy - 12 + k * 50, 12, .3); } break;
    case 'cosmic': for (let i = 0; i < 6; i++) { const a = t * .6 + i * 1.05, tw = .5 + .5 * Math.sin(t * 4 + i * 2); gs(i % 2 ? '#c07aff' : '#ffd24a', Math.cos(a) * 26 - 4, -34 + Math.sin(a * 1.4) * 22, 8 + tw * 6, .5 * tw); } break;
    case 'blood': for (let i = 0; i < 5; i++) { const a = t * .8 + i * 1.3; gs('#ff2030', Math.cos(a) * 21 - 6, -26 + Math.sin(a * 1.2) * 20, 24, .2); } break;
    case 'holy': for (let i = 0; i < 6; i++) { const k = (t * .4 + i / 6) % 1, tw = Math.sin(k * Math.PI); gs('#ffe27a', Math.sin(i * 3.3) * 26 - 4, -6 - k * 64, 9, .55 * tw); } break;
  }
  if (onGround && H.ring) { c.globalAlpha = .55 + Math.sin(t * 3) * .1; c.strokeStyle = H.ring; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -1, 22 + Math.sin(t * 3) * 2, 5, 0, 0, TAU); c.stroke(); c.globalAlpha = .35; c.drawImage(glowSprite(H.ring), -26, -8, 52, 14); }
  c.globalAlpha = 1;
}
function drawHeroFace(c, helm, color, x, y, s) { const H = HEROES[helm] || HEROES[0]; c.save(); c.translate(x, y); c.scale(s, s); drawHead(c, H, heroPal(color, H), { look: 0, t: 0 }); c.restore(); }
