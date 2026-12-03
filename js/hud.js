'use strict';
// ---------- heads-up display, drawn on its own crisp canvas ----------
const FONT = '"Bahnschrift","DIN Alternate","Avenir Next Condensed","Roboto Condensed","Arial Narrow",sans-serif';
class Hud {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.cross = 10; this.hpShow = 100; this.resize(); }
  resize() { this.dpr = Math.min(devicePixelRatio || 1, 1.5); this.w = innerWidth; this.h = innerHeight; this.cv.width = this.w * this.dpr; this.cv.height = this.h * this.dpr; }
  f(size, weight = 600) { this.c.font = `${weight} ${Math.round(size)}px ${FONT}`; }
  txt(s, x, y, col, al = 'left', shadow = true) { const c = this.c; c.textAlign = al; if (shadow) { c.fillStyle = 'rgba(6,8,16,.7)'; c.fillText(s, x + 1, y + 1.5); } c.fillStyle = col; c.fillText(s, x, y); }
  bar(x, y, w, h, k, col, back = 'rgba(8,10,18,.62)') { const c = this.c, sk = h * .5; const q = (a, b) => { c.beginPath(); c.moveTo(a + sk, y); c.lineTo(b + sk, y); c.lineTo(b, y + h); c.lineTo(a, y + h); c.closePath(); c.fill(); }; c.fillStyle = back; q(x - 2, x + w + 2); if (k > 0) { c.fillStyle = col; q(x, x + w * clamp(k, 0, 1)); } }

  draw(g, v, dt, showScore) {
    const c = this.c, w = this.w, h = this.h, me = g.me; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, w, h); c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    if (!v || g.attract) return;
    const s = h / v.h, X = x => (x - v.l) * s, Y = y => (y - v.t) * s, u = clamp(Math.min(w / 1280, h / 720), .62, 1.25), small = h < 520;
    this.u = u;
    // name plates + health pips
    for (const p of g.players) {
      if (!p.alive || p === me) continue; const x = X(p.x), y = Y(p.y - p.h - 12); if (x < -50 || x > w + 50 || y < -20 || y > h + 20) continue;
      const ally = me && !g.hostile(me, p) && p !== me; if (!ally && me && me.alive && !g.world.los(me.sx, me.sy, p.sx, p.sy - 6)) continue;
      this.f(12 * u); this.txt(p.name, x, y - 5, ally ? '#9fd4ff' : '#fff', 'center'); if (ally || p.lastHit < 3) { this.bar(x - 20, y, 40, 4, p.hp / 100, ally ? '#4fb6ff' : '#ff5a4d'); if (p.shield > 0) this.bar(x - 20, y - 2, 40, 2, p.shield / 50, '#bfe6ff', 'transparent'); }
    }
    for (const t of g.fx.texts) { c.globalAlpha = Math.min(1, t.t * 2.4); this.f((t.big ? 24 : 17) * u, 700); this.txt(t.str, X(t.x), Y(t.y), t.color, 'center'); } c.globalAlpha = 1;
    this.top(g, w, u); this.feed(g, w, u); if (!small || w > 700) this.mini(g, v, u);
    if (me && me.alive) { this.vitals(g, me, w, h, u); this.gun(g, me, w, h, u); this.dirs(g, w, h, X, Y, me); this.crosshair(g, me, v, X, Y, dt, u); }
    else if (me && g.state !== 'end') this.dead(g, me, w, h, u);
    if (g.near && me.alive) { const k = g.near, x = X(k.x), y = Y(k.y - 60), wp = WEAPONS[k.id]; this.f(14 * u, 700); this.txt(Input.touch ? wp.name : '[E]  ' + wp.name, x, y, '#ffe2b0', 'center'); this.f(11 * u); this.txt(wp.kind, x, y + 14 * u, '#cfd6e4', 'center'); }
    if (g.state === 'count') { this.f(86 * u, 700); this.txt(Math.max(1, Math.ceil(g.count)), w / 2, h * .42, '#fff', 'center'); this.f(17 * u); this.txt(g.mode.name + (g.mode.goal ? ' · first to ' + g.mode.goal : ' · outlast everyone'), w / 2, h * .42 + 34 * u, '#ffd9a0', 'center'); }
    if (g.ann) { const a = g.ann, k = clamp(a.t * 2, 0, 1), e = clamp((2 - a.t) * 7, 0, 1); c.globalAlpha = k; const y = h * (a.small ? .25 : .23); this.f((a.small ? 25 : 46) * u * (1.25 - .25 * e), 700); this.txt(a.text, w / 2, y, '#fff', 'center'); if (a.sub) { this.f(16 * u); this.txt(a.sub, w / 2, y + 26 * u, '#ffb238', 'center'); } c.globalAlpha = 1; }
    if (g.zone && me && me.alive && Math.hypot(me.x - g.zone.x, me.y - 27 - g.zone.y) > g.zone.r) { this.f(18 * u, 700); if (Math.sin(g.time * 8) > -.4) this.txt('In the storm: get to the circle', w / 2, h * .33, '#d9a8ff', 'center'); const a = Math.atan2(g.zone.y - me.y, g.zone.x - me.x); this.arrow(w / 2 + Math.cos(a) * 120 * u, h / 2 + Math.sin(a) * 120 * u, a, '#d9a8ff', 12 * u); }
    if (Input.touch) this.touch(g, me, w, h);
    if (showScore) this.board(g, w, h, u);
  }
  arrow(x, y, a, col, r) { const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; path(c, [[r, 0], [-r * .6, r * .7], [-r * .2, 0], [-r * .6, -r * .7]]); c.fill(); c.restore(); }

  top(g, w, u) {
    const c = this.c, x = w / 2, y = 14 * u; c.textBaseline = 'alphabetic'; this.panel(x - 200 * u, y - 6 * u, 400 * u, 56 * u, null);
    const clock = t => Math.floor(Math.max(0, t) / 60) + ':' + String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0');
    if (g.modeId === 'tdm') {
      this.f(30 * u, 700); this.txt(g.score[0], x - 62 * u, y + 25 * u, TEAM_COL[0], 'right'); this.txt(g.score[1], x + 62 * u, y + 25 * u, TEAM_COL[1], 'left'); this.f(22 * u); this.txt(clock(g.clock), x, y + 23 * u, '#fff', 'center');
      this.bar(x - 180 * u, y + 34 * u, 170 * u, 5 * u, g.score[0] / g.mode.goal, TEAM_COL[0]); this.bar(x + 10 * u, y + 34 * u, 170 * u, 5 * u, g.score[1] / g.mode.goal, TEAM_COL[1]);
    } else if (g.modeId === 'dm') {
      const r = g.ranked(), me = g.me, i = r.indexOf(me), o = i === 0 ? r[1] : r[0]; this.f(22 * u); this.txt(clock(g.clock), x, y + 22 * u, g.clock < 20 ? '#ff6a4d' : '#fff', 'center');
      this.f(14 * u); this.txt(`You ${me.kills}`, x - 48 * u, y + 20 * u, '#ffb238', 'right'); if (o) this.txt(`${o.name} ${o.kills}`, x + 48 * u, y + 20 * u, '#cfd6e4', 'left'); this.f(12 * u); this.txt(`${['1st', '2nd', '3rd'][i] || (i + 1) + 'th'} of ${r.length} · target ${g.mode.goal}`, x, y + 40 * u, '#aab3c5', 'center');
    } else {
      const n = g.players.filter(p => p.alive).length, z = g.zone; this.f(24 * u, 700); this.txt(`${n} alive`, x, y + 24 * u, '#fff', 'center'); this.f(13 * u); if (g.grace > 0) this.txt(`Weapons locked ${Math.ceil(g.grace)}`, x, y + 43 * u, '#ffd9a0', 'center'); else this.txt(z.t > 900 ? 'Final circle' : `${z.shrinking ? 'Storm closing' : 'Storm moves in'} ${clock(z.t)}`, x, y + 43 * u, '#d9a8ff', 'center');
    }
  }
  feed(g, w, u) {
    let y = (Input.touch ? 64 : 26) * u; const c = this.c;
    for (const k of g.feed) {
      c.globalAlpha = clamp(k.t, 0, 1); this.f(13.5 * u, 600); const r = w - 18 * u, bw = c.measureText(k.b.name).width, aw = k.a ? c.measureText(k.a.name).width : 0, iw = k.w ? 58 * u : c.measureText(k.how).width + 4, tw = bw + aw + iw + (k.head ? 16 * u : 0) + 34 * u;
      c.fillStyle = k.a === g.me || k.b === g.me ? 'rgba(120,64,10,.72)' : 'rgba(8,10,18,.55)'; c.beginPath(); c.moveTo(r - tw, y - 15 * u); c.lineTo(r + 6 * u, y - 15 * u); c.lineTo(r, y + 6 * u); c.lineTo(r - tw - 6 * u, y + 6 * u); c.fill();
      this.txt(k.b.name, r - 8 * u, y, k.b === g.me ? '#ffd9a0' : mix(k.b.color, '#ffffff', .25), 'right', false); let x = r - 18 * u - bw;
      if (k.head) { c.strokeStyle = '#ffd23e'; c.lineWidth = 1.6; c.beginPath(); c.arc(x - 5 * u, y - 5 * u, 4 * u, 0, TAU); c.moveTo(x - 12 * u, y - 5 * u); c.lineTo(x + 2 * u, y - 5 * u); c.moveTo(x - 5 * u, y - 12 * u); c.lineTo(x - 5 * u, y + 2 * u); c.stroke(); x -= 16 * u; }
      if (k.w) { c.save(); c.translate(x - 36 * u, y - 3 * u); drawGun(c, k.w, .56 * u); c.restore(); x -= 62 * u; } else { this.txt(k.how, x, y, '#cfd6e4', 'right', false); x -= iw + 4; }
      if (k.a) this.txt(k.a.name, x - 2 * u, y, k.a === g.me ? '#ffd9a0' : mix(k.a.color, '#ffffff', .25), 'right', false);
      y += 27 * u;
    }
    c.globalAlpha = 1;
  }
  mini(g, v, u) {
    const c = this.c, W = 196 * u, H = 98 * u, x0 = 16 * u, y0 = 16 * u, sx = W / g.world.W, sy = H / g.world.H, me = g.me;
    this.panel(x0 - 4, y0 - 4, W + 8, H + 8, null); c.save(); c.beginPath(); c.rect(x0, y0, W, H); c.clip(); c.globalAlpha = .85; c.drawImage(g.world.mini, x0, y0, W, H); c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,.35)'; for (const p of g.world.plats) c.fillRect(x0 + p.x0 * sx, y0 + p.y * sy, (p.x1 - p.x0) * sx, 1);
    for (const k of g.pickups) if (k.on) { c.fillStyle = k.kind === 'gun' ? '#ffd9a0' : k.kind === 'med' ? '#7dff9a' : k.kind === 'shield' ? '#6cc8ff' : '#ffb45c'; c.globalAlpha = .65; c.fillRect(x0 + k.x * sx - 1, y0 + k.y * sy - 3, 2.4, 2.4); } c.globalAlpha = 1;
    if (g.zone) { const z = g.zone; c.beginPath(); c.rect(x0, y0, W, H); c.ellipse(x0 + z.x * sx, y0 + z.y * sy, z.r * sx, z.r * sy, 0, 0, TAU, true); c.fillStyle = 'rgba(120,50,200,.42)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.ellipse(x0 + z.tx * sx, y0 + z.ty * sy, z.tr * sx, z.tr * sy, 0, 0, TAU); c.stroke(); }
    for (const p of g.players) { if (!p.alive) continue; const foe = p !== me && g.hostile(me, p); if (foe && p.lastFire > 1.2 && !(me.alive && dist(p, me) < 620 && g.world.los(me.sx, me.sy, p.sx, p.sy))) continue; c.fillStyle = p === me ? '#fff' : foe ? '#ff4d3d' : '#4fb6ff'; c.beginPath(); c.arc(x0 + p.x * sx, y0 + (p.y - 20) * sy, (p === me ? 3.4 : 2.8) * u, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; c.strokeRect(x0 + v.l * sx, y0 + v.t * sy, v.w * sx, v.h * sy); c.restore();
  }
  // tactical panel: dark glass, hairline border, corner ticks, accent edge
  panel(x, y, w, h, accent = '#ffb238') {
    const c = this.c, k = Math.min(9, h * .18);
    c.fillStyle = 'rgba(7,10,18,.66)'; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(220,230,245,.14)'; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w - 1, h - 1);
    c.strokeStyle = 'rgba(235,240,250,.55)'; c.beginPath();
    for (const [px, py, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { c.moveTo(px + dx * k, py + .5 * dy); c.lineTo(px + .5 * dx, py + .5 * dy); c.lineTo(px + .5 * dx, py + dy * k); }
    c.stroke(); if (accent) { c.fillStyle = accent; c.fillRect(x, y, 3, h); }
  }
  label(s, x, y, col = 'rgba(205,214,230,.72)', al = 'left') { const c = this.c; this.f(10 * this.u, 700); c.save(); if ('letterSpacing' in c) c.letterSpacing = '1.5px'; this.txt(s.toUpperCase(), x, y, col, al, false); c.restore(); }
  segs(x, y, w, h, n, k, col, off = 'rgba(255,255,255,.1)') { const c = this.c, gap = Math.max(1.5, w * .012), sw = (w - gap * (n - 1)) / n; for (let i = 0; i < n; i++) { const f = clamp(k * n - i, 0, 1), sx = x + i * (sw + gap); c.fillStyle = off; c.fillRect(sx, y, sw, h); if (f > 0) { c.fillStyle = col; c.fillRect(sx, y, sw * f, h); } } }
  vitals(g, p, w, h, u) {
    this.hpShow = damp(this.hpShow, p.hp, 10, .016); const c = this.c, t = Input.touch, low = p.hp < 35;
    const W = (t ? 220 : 300) * u, H = 66 * u, x = 18 * u, y = t ? (h < 520 && w <= 700 ? 10 * u : 122 * u) : h - H - 18 * u;
    this.panel(x, y, W, H, low ? '#ff4d3d' : '#f2ead8');
    const hc = low ? (Math.sin(g.time * 9) > 0 ? '#ff4d3d' : '#c2342a') : '#eef2f7';
    this.f(30 * u, 700); this.txt(Math.ceil(p.hp), x + 14 * u, y + 38 * u, hc); this.label('health', x + 15 * u, y + 54 * u);
    const bx = x + 72 * u, bw = W - 86 * u;
    this.label('armor', bx, y + 15 * u, p.shield > 0 ? '#9fd8ff' : 'rgba(205,214,230,.35)'); this.segs(bx + 46 * u, y + 9 * u, bw - 46 * u, 5 * u, 5, p.shield / 50, '#6cc8ff');
    this.segs(bx, y + 21 * u, bw, 14 * u, 10, this.hpShow / 100, hc);
    if (p.hpShowLag === undefined || p.hp > p.hpShowLag) p.hpShowLag = p.hp; p.hpShowLag = damp(p.hpShowLag, p.hp, 2.5, .016); // recent damage, fading
    if (p.hpShowLag > this.hpShow + .5) { c.fillStyle = 'rgba(255,90,60,.45)'; c.fillRect(bx + bw * this.hpShow / 100, y + 21 * u, bw * (p.hpShowLag - this.hpShow) / 100, 14 * u); }
    this.label('jet', bx, y + 55 * u, p.fuelLock ? '#ff6a4d' : 'rgba(205,214,230,.72)'); this.segs(bx + 30 * u, y + 47 * u, bw - 30 * u, 6 * u, 20, p.fuel / 100, p.fuelLock ? '#ff5a3c' : '#ffb238');
    if (p.streak > 2) { this.f(13 * u, 700); this.txt(p.streak + ' kill streak', x, y - 8 * u, '#ffb238'); }
  }
  gun(g, p, w, h, u) {
    const c = this.c, q = p.g, wp = q.w, t = Input.touch, W = (t ? 250 : 330) * u, H = (t ? 74 : 86) * u, x = t ? w / 2 - W / 2 : w - W - 18 * u, y = h - H - (t ? 8 : 18) * u;
    this.panel(x, y, W, H);
    // weapon art + name
    c.save(); c.beginPath(); c.rect(x + 4, y + 4, W * .5, H - 8); c.clip(); c.translate(x + (t ? 38 : 52) * u, y + H * .58); c.globalAlpha = p.swapT > 0 ? 1 - p.swapT / .16 * .7 : 1; drawGun(c, wp, (t ? .95 : 1.15) * u); c.restore();
    this.label(wp.name, x + 14 * u, y + 17 * u, '#ffd9a0'); this.label(wp.kind + ' · ' + (wp.beam ? 'charge' : wp.auto ? 'auto' : 'semi'), x + 14 * u, y + H - 9 * u);
    // ammo count
    const empty = q.ammo <= 0, lowA = q.ammo <= Math.ceil(wp.mag * .25), r = x + W - 14 * u;
    this.f(13 * u, 600); const res = q.reserve === Infinity ? '∞' : String(q.reserve); this.txt(res, r, y + 42 * u, '#9aa6ba', 'right'); const rw = c.measureText(res).width;
    this.f(38 * u, 700); this.txt(q.ammo, r - rw - 10 * u, y + 44 * u, empty ? '#ff4d3d' : lowA ? '#ffb238' : '#fff', 'right');
    this.f(13 * u); this.txt('/', r - rw - 4 * u, y + 42 * u, '#6f7a8e', 'right', false);
    // magazine: one pip per round (or a strip for big mags)
    const mx = x + W * .5, mw = W * .5 - 14 * u, my = y + H - 22 * u;
    if (p.reloadT > 0) { const k = 1 - p.reloadT / wp.reload; this.segs(mx, my, mw, 6 * u, 1, k, '#ffb238'); this.label('reloading', r, my - 4 * u, '#ffb238', 'right'); }
    else if (wp.mag <= 34) this.segs(mx, my, mw, 6 * u, wp.mag, q.ammo / wp.mag, lowA ? '#ffb238' : '#e8edf5');
    else this.segs(mx, my, mw, 6 * u, 20, q.ammo / wp.mag, lowA ? '#ffb238' : '#e8edf5');
    // grenades
    for (let i = 0; i < p.nades; i++) { const gx = x + W * .5 + 6 * u + i * 13 * u, gy = y + 14 * u; c.fillStyle = '#10131c'; c.beginPath(); c.arc(gx, gy, 5 * u, 0, TAU); c.fill(); c.fillStyle = '#9ab06c'; c.beginPath(); c.arc(gx, gy, 3.8 * u, 0, TAU); c.fill(); }
    if (!t && p.nades) this.label('G', x + W * .5 + 8 * u + p.nades * 13 * u, y + 18 * u);
    // weapon slots: press 1 / 2, Q or the wheel; tap on touch
    const tw = (W - 6 * u) / 2, th = 26 * u, ty = y - th - 6 * u; Input.taps = [];
    for (let i = 0; i < 2; i++) {
      const sl = p.slots[i], sx = x + i * (tw + 6 * u), on = i === p.cur;
      c.fillStyle = on ? 'rgba(255,178,56,.2)' : 'rgba(7,10,18,.55)'; c.fillRect(sx, ty, tw, th); c.strokeStyle = on ? '#ffb238' : 'rgba(220,230,245,.16)'; c.lineWidth = on ? 1.5 : 1; c.strokeRect(sx + .5, ty + .5, tw - 1, th - 1);
      if (!t) { c.fillStyle = on ? '#ffb238' : 'rgba(220,230,245,.25)'; c.fillRect(sx + 6 * u, ty + 5 * u, 16 * u, th - 10 * u); this.f(12 * u, 700); this.txt(String(i + 1), sx + 14 * u, ty + th * .68, on ? '#17120a' : '#e8edf5', 'center', false); }
      if (sl) { this.f(12.5 * u, on ? 700 : 600); this.txt(sl.w.name, sx + (t ? 10 : 30) * u, ty + th * .68, on ? '#fff' : '#aab3c5', 'left', false); this.f(12 * u); this.txt(sl.ammo + (sl.reserve === Infinity ? '' : ' / ' + sl.reserve), sx + tw - 8 * u, ty + th * .68, sl.ammo ? (on ? '#fff' : '#aab3c5') : '#ff6a4d', 'right', false); }
      else { this.f(12 * u); this.txt('empty', sx + (t ? 10 : 30) * u, ty + th * .68, '#6f7a8e', 'left', false); }
      if (t && sl) Input.taps.push({ id: 'slot' + i, x: sx, y: ty - 8 * u, w: tw, h: th + 16 * u });
    }
    if (!t) { this.f(11 * u); this.txt('Q · wheel · 1 / 2 to swap', x + W, ty - 7 * u, 'rgba(205,214,230,.5)', 'right', false); }
  }
  dirs(g, w, h, X, Y, me) { const c = this.c, x = X(me.x), y = Y(me.sy); for (const d of g.dirs) { c.globalAlpha = d.t * .8; c.strokeStyle = '#ff4d3d'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 92, d.a - .28, d.a + .28); c.stroke(); } c.globalAlpha = 1; }
  crosshair(g, p, v, X, Y, dt, u) {
    const c = this.c, s = this.h / v.h, d = Math.hypot(p.ctl.aimX - p.sx, p.ctl.aimY - p.sy); let x, y;
    if (Input.touch) { x = X(p.sx + Math.cos(p.aim) * 300); y = Y(p.sy + Math.sin(p.aim) * 300); } else { x = Input.mx; y = Input.my; }
    this.cross = damp(this.cross, clamp(Math.tan(p.spread()) * Math.max(d, 120) * s, 5, 120), 22, dt); const r = this.cross + 4, m = g.marker, col = p.g.ammo ? '#fff' : '#ff5a3c';
    // where recoil is actually pointing the gun
    if (p.kickA > .03) { const a = p.shotAng; c.globalAlpha = .5; c.fillStyle = '#ffb238'; c.beginPath(); c.arc(X(p.sx + Math.cos(a) * d), Y(p.sy + Math.sin(a) * d), 2.4, 0, TAU); c.fill(); c.globalAlpha = 1; }
    for (const [lw, cl] of [[4, 'rgba(6,8,16,.65)'], [2, col]]) { c.strokeStyle = cl; c.lineWidth = lw; c.lineCap = 'butt'; c.beginPath(); if (p.g.w.pellets) { for (let k = 0; k < 4; k++) { c.moveTo(x + Math.cos(k * TAU / 4 + .4) * r, y + Math.sin(k * TAU / 4 + .4) * r); c.arc(x, y, r, k * TAU / 4 + .4, (k + 1) * TAU / 4 - .4); } } else for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * r, y + b * r); c.lineTo(x + a * (r + 9), y + b * (r + 9)); } c.stroke(); }
    c.fillStyle = col; c.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
    const q = p.g; if (p.reloadT <= 0 && q.ammo <= Math.ceil(q.w.mag * .25)) { this.f(12 * u, 700); const msg = q.reserve > 0 ? (Input.touch ? 'RELOAD' : '[R] RELOAD') : p.slots[1 - p.cur] ? (Input.touch ? 'SWAP WEAPON' : '[Q] SWAP WEAPON') : 'NO AMMO'; if (q.ammo === 0 || Math.sin(g.time * 7) > -.3) this.txt(msg, x, y + 46 * u, q.ammo === 0 ? '#ff6a4d' : '#ffb238', 'center'); }
    if (p.reloadT > 0) { const k = 1 - p.reloadT / p.g.w.reload; c.strokeStyle = 'rgba(6,8,16,.6)'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 24, 0, TAU); c.stroke(); c.strokeStyle = '#ffb238'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 24, -Math.PI / 2, -Math.PI / 2 + k * TAU); c.stroke(); }
    if (p.g.w.spin && p.spin > 0 && p.spin < 1) { c.strokeStyle = '#ff9d5c'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 24, -Math.PI / 2, -Math.PI / 2 + p.spin * TAU); c.stroke(); }
    if (m.t > 0) { const k = m.t / .22, o = 7 + (1 - k) * 5, l = m.kill ? 13 : 8; c.globalAlpha = k; c.strokeStyle = m.kill ? '#ff4d3d' : m.head ? '#ffd23e' : '#fff'; c.lineWidth = m.kill ? 3.4 : 2.4; c.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.moveTo(x + a * o, y + b * o); c.lineTo(x + a * (o + l), y + b * (o + l)); } c.stroke(); c.globalAlpha = 1; }
  }
  dead(g, me, w, h, u) { const y = h * .74; if (me.out) { this.f(20 * u); this.txt(`You placed ${g.place || ''}${{ 1: 'st', 2: 'nd', 3: 'rd' }[g.place] || 'th'}`, w / 2, y, '#fff', 'center'); this.f(15 * u); this.txt('Spectating' + (g.spec ? ' ' + g.spec.name : '') + (Input.touch ? ' · tap II to leave' : ' · Esc to leave'), w / 2, y + 26 * u, '#cfd6e4', 'center'); } else { this.f(22 * u); this.txt('Back in ' + Math.max(1, Math.ceil(me.respawnT)), w / 2, y, '#fff', 'center'); } }
  board(g, w, h, u) {
    const c = this.c, r = g.ranked(), W = Math.min(560 * u, w - 30), rh = 30 * u, H = rh * (r.length + 1.8), x = w / 2 - W / 2, y = h / 2 - H / 2; c.fillStyle = 'rgba(9,12,22,.88)'; c.fillRect(x, y, W, H); c.fillStyle = '#ffb238'; c.fillRect(x, y, W, 3);
    this.f(13 * u); this.txt('Fighter', x + 24 * u, y + rh * .9, '#aab3c5', 'left', false); ['Kills', 'Deaths', 'Damage'].forEach((s, i) => this.txt(s, x + W - (210 - i * 85) * u, y + rh * .9, '#aab3c5', 'right', false));
    r.forEach((p, i) => { const yy = y + rh * (i + 1.2); if (p === g.me) { c.fillStyle = 'rgba(255,178,56,.16)'; c.fillRect(x, yy, W, rh); } c.fillStyle = p.color; c.fillRect(x + 8 * u, yy + 7 * u, 5 * u, rh - 14 * u); this.f(16 * u); this.txt(p.name, x + 24 * u, yy + rh * .68, p.alive ? '#fff' : '#7d8699', 'left', false);[p.kills, p.deaths, Math.round(p.dmgDone)].forEach((s, k) => this.txt(s, x + W - (210 - k * 85) * u, yy + rh * .68, '#fff', 'right', false)); });
  }
  touch(g, me, w, h) {
    const c = this.c; Input.layout(w, h, me, g.near && me && me.alive); const S = Input.stickR;
    for (const k of ['L', 'R']) { const s = Input.sticks[k], o = s ? { x: s.ox, y: s.oy } : Input['home' + k]; c.globalAlpha = s ? .55 : .28; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(o.x, o.y, S, 0, TAU); c.stroke(); c.fillStyle = k === 'R' && s && Math.hypot(s.x - s.ox, s.y - s.oy) > S * .62 ? '#ff6a4d' : '#fff'; c.globalAlpha = s ? .7 : .25; c.beginPath(); c.arc(s ? s.x : o.x, s ? s.y : o.y, S * .42, 0, TAU); c.fill(); }
    for (const b of Input.btns) { const on = Object.values(Input.hold).includes(b.id) || (b.id === 'ads' && Input.adsToggle); c.globalAlpha = on ? .85 : .5; c.fillStyle = on ? '#ffb238' : 'rgba(10,14,24,.8)'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke(); c.globalAlpha = .95; this.f(b.r * .42, 700); this.txt(b.label, b.x, b.y + b.r * .15, '#fff', 'center', false); }
    c.globalAlpha = 1;
  }
}
