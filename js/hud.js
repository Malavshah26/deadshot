'use strict';
// ---------- heads-up display: thin, quiet, military. Drawn on its own crisp canvas ----------
const FONT = '"Bahnschrift","DIN Alternate","Avenir Next Condensed","Roboto Condensed","Arial Narrow",sans-serif';
const HFONT = '"Segoe UI Black","Arial Black","Helvetica Neue",system-ui,sans-serif';
const HC = { white: '#f2f1ec', dim: 'rgba(236,236,230,.62)', faint: 'rgba(236,236,230,.22)', back: 'rgba(0,0,0,.42)', glass: 'rgba(20,24,48,.66)', acc: '#f2c230', red: '#e5463c', blue: '#5aa9ff', armor: '#8fc9ff', jet: '#f0a640' };
const ord = n => n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const clockStr = t => { t = Math.max(0, t); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };

class Hud {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.cross = 10; this.hpShow = 100; this.hpLag = 100; this.u = 1; this.resize(); }
  resize() { this.dpr = Math.min(devicePixelRatio || 1, 1.5); this.w = innerWidth; this.h = innerHeight; this.cv.width = this.w * this.dpr; this.cv.height = this.h * this.dpr; }
  // bold numbers and headings use the heavy face with a dark outline, labels stay condensed
  f(size, weight = 600) { this.heavy = weight >= 700; this.fs = size; this.c.font = this.heavy ? `900 ${Math.round(size * .92)}px ${HFONT}` : `${weight} ${Math.round(size)}px ${FONT}`; }
  txt(s, x, y, col, al = 'left', shadow = true) { const c = this.c; c.textAlign = al; if (shadow) { if (this.heavy) { c.lineJoin = 'round'; c.lineWidth = Math.max(2.5, this.fs * .16); c.strokeStyle = '#0c0e1a'; c.strokeText(s, x, y + this.fs * .06); c.strokeText(s, x, y); } else { c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(s, x + 1, y + 1.2); } } c.fillStyle = col; c.fillText(s, x, y); }
  // spaced capitals, the label style used everywhere
  cap(s, x, y, size, col = HC.dim, al = 'left', weight = 600, sp = 1.6) { const c = this.c; this.f(size * this.u, weight); c.save(); if ('letterSpacing' in c) c.letterSpacing = sp + 'px'; this.txt(String(s).toUpperCase(), x, y, col, al, false); c.restore(); }
  box(x, y, w, h, fill = HC.glass, line = 'rgba(255,255,255,.1)') { const c = this.c, r = Math.min(10 * this.u, h / 2); c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); if (line) { c.strokeStyle = '#0c0e1a'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1; c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, h - 4, Math.max(0, r - 2)); c.stroke(); } }
  fillBar(x, y, w, h, k, col, back = 'rgba(0,0,0,.45)') { const c = this.c; c.fillStyle = back; c.fillRect(x, y, w, h); if (k > 0) { c.fillStyle = col; c.fillRect(x, y, w * clamp(k, 0, 1), h); } }
  segs(x, y, w, h, n, k, col, off = 'rgba(255,255,255,.12)') { const c = this.c, gap = Math.max(1.5, w * .012), sw = (w - gap * (n - 1)) / n; for (let i = 0; i < n; i++) { const f = clamp(k * n - i, 0, 1), sx = x + i * (sw + gap); c.fillStyle = off; c.fillRect(sx, y, sw, h); if (f > 0) { c.fillStyle = col; c.fillRect(sx, y, sw * f, h); } } }
  sil(w, x, y, s, alpha = 1, flip = false) { const c = this.c; c.save(); c.globalAlpha *= alpha; c.translate(x, y); if (flip) c.scale(-1, 1); drawSil(c, w, s); c.restore(); }
  arrow(x, y, a, col, r) { const c = this.c; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; path(c, [[r, 0], [-r * .6, r * .7], [-r * .2, 0], [-r * .6, -r * .7]]); c.fill(); c.restore(); }

  draw(g, v, dt, showScore) {
    const c = this.c, w = this.w, h = this.h, me = g.me; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, w, h); c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    if (!v || g.attract) return;
    const s = h / v.h, X = x => (x - v.l) * s, Y = y => (y - v.t) * s, u = clamp(Math.min(w / 1280, h / 720), .62, 1.25), small = h < 520, t = Input.touch;
    this.u = u;
    this.plates(g, me, X, Y, u);
    // damage numbers pop in big, settle, then fade
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const q of g.fx.texts) { const age = .9 - q.t, k = age < .12 ? 1.6 - age / .12 * .6 : 1, sz = (q.big ? 24 : 18) * u * k; c.globalAlpha = Math.min(1, q.t * 2.4); c.font = `900 ${Math.round(sz)}px ${HFONT}`; c.lineWidth = 4 * u; c.strokeStyle = '#0c0e1a'; c.strokeText(q.str, X(q.x), Y(q.y)); c.fillStyle = q.color; c.fillText(q.str, X(q.x), Y(q.y)); } c.globalAlpha = 1;
    if (!small || w > 700) this.mini(g, v, u);
    this.top(g, w, u); this.counters(g, w, u); this.feed(g, w, u);
    if (me && me.alive) { this.vitals(g, me, w, h, u); this.gun(g, me, w, h, u); this.dirs(g, w, h, X, Y, me); this.crosshair(g, me, v, X, Y, dt, u); }
    else if (me && g.state !== 'end') this.dead(g, me, w, h, u);
    if (g.near && me && me.alive) { const k = g.near, x = X(k.x), y = Y(k.y - 64), wp = WEAPONS[k.id]; this.box(x - 78 * u, y - 18 * u, 156 * u, 40 * u, 'rgba(0,0,0,.5)'); this.sil(wp, x - 44 * u, y + 2 * u, .42 * u, .9); this.cap(wp.name, x - 8 * u, y - 2 * u, 12, HC.white, 'left', 700); this.cap(t ? 'tap TAKE' : '[E] take', x - 8 * u, y + 14 * u, 9.5, HC.acc); }
    if (g.state === 'count') this.countdown(g, w, h, u);
    if (g.ann && !(g.ann.small && me && !me.alive)) this.announce(g, w, h, u); // the death panel already says who
    if (g.flags && me) this.flagMarks(g, me, w, h, X, Y, u);
    if (g.zone && me && me.alive && Math.hypot(me.x - g.zone.x, me.y - 27 - g.zone.y) > g.zone.r) { if (Math.sin(g.time * 8) > -.4) this.cap('Outside the safe zone', w / 2, h * .3, 15, '#d9b8ff', 'center', 700, 2.5); const a = Math.atan2(g.zone.y - me.y, g.zone.x - me.x); this.arrow(w / 2 + Math.cos(a) * 120 * u, h / 2 + Math.sin(a) * 120 * u, a, '#d9b8ff', 11 * u); }
    if (t) this.touch(g, me, w, h);
    if (showScore) this.board(g, w, h, u);
  }

  // chunky rounded bar with a dark outline
  rbar(x, y, w, h, k, col, lag) {
    const c = this.c, r = h / 2; c.fillStyle = '#0c0e1a'; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, h + 4, r + 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
    if (lag > k) { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, Math.max(h, w * clamp(lag, 0, 1)), h, r); c.fill(); }
    if (k > 0) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, Math.max(h, w * clamp(k, 0, 1)), h, r); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + r, y + 1, Math.max(0, w * clamp(k, 0, 1) - h), Math.max(1, h * .28)); }
    c.fillStyle = 'rgba(12,14,26,.55)'; for (let i = 1; i < 4; i++) c.fillRect(x + w * i / 4 - .5, y, 1, h);
  }
  // name and health over every fighter you can see: green you, blue team, red foe
  plates(g, me, X, Y, u) {
    const c = this.c, bw = 50 * u, bh = 7 * u; c.lineJoin = 'round';
    for (const p of g.players) {
      if (!p.alive) continue; if (p !== me && g.hidden(me, p)) continue; const x = X(p.x), y = Y(p.y - p.h - 34); if (x < -60 || x > this.w + 60 || y < -30 || y > this.h + 30) continue;
      const ally = me && p !== me && !g.hostile(me, p); if (p !== me && !ally && me && me.alive && !g.world.los(me.sx, me.sy, p.sx, p.sy - 6)) continue;
      const col = p === me ? RING.me : ally ? RING.ally : RING.foe;
      p.hpLag = p.hpLag == null ? p.hp : p.hpLag > p.hp ? Math.max(p.hp, p.hpLag - 60 / 60) : p.hp;
      this.rbar(x - bw / 2, y - bh, bw, bh, p.hp / 100, col, p.hpLag / 100);
      if (p.shield > 0) { c.fillStyle = '#0c0e1a'; c.beginPath(); c.roundRect(x - bw / 2 - 1, y - bh - 6 * u, bw * p.shield / 50 + 2, 4 * u, 2 * u); c.fill(); c.fillStyle = HC.armor; c.beginPath(); c.roundRect(x - bw / 2, y - bh - 5 * u, bw * p.shield / 50, 2 * u, 1 * u); c.fill(); }
      if (p !== me) { c.font = `900 ${Math.round(12 * u)}px ${HFONT}`; c.textAlign = 'center'; c.lineWidth = 3.5 * u; c.strokeStyle = '#0c0e1a'; const ny = y - bh - (p.shield > 0 ? 10 : 6) * u; c.strokeText(p.name, x, ny); c.fillStyle = ally ? '#bfe2ff' : '#fff'; c.fillText(p.name, x, ny); }
      if (g.modeId === 'gun' && p.level === GUN_LADDER.length - 1) { c.save(); c.translate(x, y - 30 * u); drawSil(c, WEAPONS.blade, .3 * u); c.restore(); }
    }
  }

  // the ultimate meter: a ring that fills, then glows and pulses when ready
  ultDial(p, x, y, r, touch) {
    if (!p || !CLASSES[p.cls]) return; const c = this.c, C = CLASSES[p.cls], k = clamp(p.ult / 100, 0, 1), on = p.ultT > 0, ready = k >= 1 && !on, t = performance.now() / 1000;
    c.save(); c.globalAlpha = 1;
    if (ready) { c.globalAlpha = .45 + Math.sin(t * 6) * .2; c.drawImage(glowSprite(C.color), x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); c.globalAlpha = 1; }
    c.fillStyle = '#0c0e1a'; c.beginPath(); c.arc(x, y, r + 3, 0, TAU); c.fill();
    c.fillStyle = ready || on ? C.color : 'rgba(30,36,64,.9)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    if (!ready && !on) { c.strokeStyle = C.color; c.lineWidth = r * .28; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r * .78, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); }
    if (on) { c.strokeStyle = '#fff'; c.lineWidth = r * .2; c.beginPath(); c.arc(x, y, r * .78, -Math.PI / 2, -Math.PI / 2 + TAU * p.ultT / 6); c.stroke(); }
    c.save(); c.translate(x - r * .42, y + r * .12); drawSil(c, WEAPONS[C.icon], r * .017); c.restore();
    this.f(r * (ready ? .5 : .42), 700); this.txt(ready ? (touch ? 'ULT' : 'X') : on ? 'ON' : Math.floor(k * 100) + '%', x, y + r + r * .62 + (touch ? 0 : 4), ready ? C.color : '#fff', 'center');
    c.restore();
  }
  // capture the flag: arrows at the screen edge for a flag that is off screen and in play
  flagMarks(g, me, w, h, X, Y, u) {
    const c = this.c;
    for (const f of g.flags) {
      if (f.carrier === me) continue; const mine = f.team === me.team; if (mine && f.home && !me.flag) continue;
      const x = X(f.x), y = Y(f.y - 40), m = 40 * u, on = x > m && x < w - m && y > m && y < h - m;
      const col = TEAM_COL[f.team], label = mine ? (f.carrier ? 'Stop the carrier' : f.home ? 'Bring it home' : 'Return your flag') : (f.carrier ? 'Escort' : 'Take the flag');
      if (on) { this.cap(label, x, y - 30 * u, 9.5, col, 'center', 700); continue; }
      const a = Math.atan2(y - h / 2, x - w / 2), ex = clamp(x, m, w - m), ey = clamp(y, m + 50 * u, h - m);
      c.fillStyle = '#0c0e1a'; c.beginPath(); c.arc(ex, ey, 16 * u, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(ex, ey, 13 * u, 0, TAU); c.fill();
      this.arrow(ex + Math.cos(a) * 22 * u, ey + Math.sin(a) * 22 * u, a, col, 8 * u); c.fillStyle = '#fff'; c.fillRect(ex - 4 * u, ey - 7 * u, 2 * u, 14 * u); c.fillRect(ex - 2 * u, ey - 7 * u, 8 * u, 6 * u);
    }
    if (me.flag && me.alive) this.cap('You have the flag · get home', w / 2, h * .22, 13, TEAM_COL[me.flag.team], 'center', 700, 2.5);
  }

  // ---- top centre: clock and the objective ----
  top(g, w, u) {
    const x = w / 2, y = 12 * u, me = g.me;
    if (g.teams) {
      const bw = 64 * u; this.box(x - bw * 2.1, y, bw * 4.2, 38 * u, HC.glass);
      this.f(24 * u, 700); this.txt(g.score[0], x - bw * 1.25, y + 27 * u, TEAM_COL[0], 'center'); this.txt(g.score[1], x + bw * 1.25, y + 27 * u, TEAM_COL[1], 'center');
      this.f(18 * u, 600); this.txt(clockStr(g.clock), x, y + 25 * u, g.clock < 20 ? HC.red : HC.white, 'center');
      this.fillBar(x - bw * 2.1, y + 38 * u, bw * 2.1 - 1, 3 * u, g.score[0] / g.mode.goal, TEAM_COL[0]); this.fillBar(x + 1, y + 38 * u, bw * 2.1 - 1, 3 * u, g.score[1] / g.mode.goal, TEAM_COL[1]);
      this.cap(g.flags ? `First to ${g.mode.goal} captures` + (g.flags[me.team] && !g.flags[me.team].home ? ' · your flag is out' : '') : `First to ${g.mode.goal}`, x, y + 56 * u, 9.5, g.flags && g.flags[me.team] && !g.flags[me.team].home ? '#ff9a7a' : HC.dim, 'center');
    } else if (g.modeId === 'dm') {
      const r = g.ranked(), i = r.indexOf(me), o = i === 0 ? r[1] : r[0];
      this.box(x - 92 * u, y, 184 * u, 38 * u, HC.glass); this.f(20 * u, 600); this.txt(clockStr(g.clock), x, y + 26 * u, g.clock < 20 ? HC.red : HC.white, 'center');
      this.cap(`${ord(i + 1)} · you ${me.kills}` + (o ? ` · ${o.name} ${o.kills}` : '') + ` · to ${g.mode.goal}`, x, y + 55 * u, 9.5, HC.dim, 'center');
    } else if (g.modeId === 'gun') {
      const L = GUN_LADDER.length, lv = Math.min(me.level || 0, L - 1), W = 330 * u; this.box(x - W / 2, y, W, 46 * u, HC.glass);
      this.cap('Level', x - W / 2 + 12 * u, y + 17 * u, 9.5); this.f(22 * u, 700); this.txt(`${lv + 1}`, x - W / 2 + 12 * u, y + 39 * u, HC.acc); const lw = this.c.measureText(String(lv + 1)).width; this.f(13 * u, 600); this.txt(`/ ${L}`, x - W / 2 + 16 * u + lw, y + 38 * u, HC.dim);
      const cur = WEAPONS[GUN_LADDER[lv]], nx = WEAPONS[GUN_LADDER[lv + 1]];
      this.sil(cur, x - 26 * u, y + 25 * u, .5 * u, 1); this.cap(cur.name, x - 2 * u, y + 41 * u, 9, HC.white, 'center', 700);
      if (nx) { this.arrow(x + 50 * u, y + 23 * u, 0, HC.faint, 6 * u); this.sil(nx, x + 92 * u, y + 25 * u, .4 * u, .5); this.cap('next', x + 104 * u, y + 41 * u, 8.5, HC.faint, 'center'); }
      this.f(13 * u, 600); this.txt(clockStr(g.clock), x + W / 2 - 10 * u, y + 20 * u, g.clock < 20 ? HC.red : HC.white, 'right');
      this.segs(x - W / 2, y + 46 * u, W, 3 * u, L, (me.level || 0) / L, HC.acc, 'rgba(255,255,255,.1)');
      const r = g.ranked(), lead = r[0] === me ? r[1] : r[0]; if (lead) this.cap(r[0] === me ? `You lead · next ${lead.name} on level ${Math.min(lead.level, L - 1) + 1}` : `Leader ${lead.name} · level ${Math.min(lead.level, L - 1) + 1}`, x, y + 64 * u, 9.5, HC.dim, 'center');
    } else {
      const z = g.zone; this.box(x - 92 * u, y, 184 * u, 38 * u, HC.glass);
      if (g.grace > 0) { this.f(18 * u, 600); this.txt(`Weapons free in ${Math.ceil(g.grace)}`, x, y + 25 * u, HC.acc, 'center'); }
      else if (z) { this.cap(z.t > 900 ? 'Final zone' : z.shrinking ? 'Zone closing' : 'Zone moves in', x, y + 15 * u, 9.5, '#d9b8ff', 'center'); this.f(17 * u, 600); this.txt(z.t > 900 ? '--:--' : clockStr(z.t), x, y + 33 * u, HC.white, 'center'); }
    }
  }
  // ---- top right: alive / kills counters ----
  counters(g, w, u) {
    const me = g.me, items = [];
    if (g.modeId === 'lss') items.push([g.players.filter(p => p.alive).length, 'Alive']);
    items.push([me ? me.kills : 0, 'Kills']);
    let x = w - (Input.touch ? 86 : 14) * u; const y = 14 * u, bh = 30 * u; // on touch, clear of the pause button
    for (let i = items.length - 1; i >= 0; i--) {
      const [n, l] = items[i]; this.f(18 * u, 700); const nw = this.c.measureText(String(n)).width; this.f(10 * u, 600); const lw = this.c.measureText(l.toUpperCase()).width + 10; const bw = nw + lw + 24 * u;
      this.box(x - bw, y, bw, bh, 'rgba(0,0,0,.45)', null); this.f(18 * u, 700); this.txt(String(n), x - bw + 9 * u, y + 22 * u, HC.white, 'left', false); this.cap(l, x - 9 * u, y + 19.5 * u, 10, HC.dim, 'right');
      x -= bw + 5 * u;
    }
  }
  feed(g, w, u) {
    let y = (Input.touch ? 104 : 62) * u; const c = this.c, r = w - 14 * u;
    for (const k of g.feed) {
      c.globalAlpha = clamp(k.t, 0, 1); this.f(12.5 * u, 600);
      const mine = k.a === g.me || k.b === g.me, bw = c.measureText(k.b.name).width, aw = k.a ? c.measureText(k.a.name).width : 0, iw = k.w ? 46 * u : c.measureText(k.how).width + 8, tw = bw + aw + iw + (k.head ? 14 * u : 0) + 30 * u;
      this.box(r - tw, y - 15 * u, tw, 21 * u, mine ? 'rgba(242,194,48,.18)' : 'rgba(0,0,0,.36)', null);
      const nameCol = p => p === g.me ? HC.acc : g.teams ? mix(p.color, '#ffffff', .35) : g.me && !g.hostile(g.me, p) ? '#a9d4ff' : HC.white;
      this.txt(k.b.name, r - 8 * u, y, k.b === g.me ? HC.red : nameCol(k.b), 'right', false); let x = r - 14 * u - bw;
      if (k.head) { c.strokeStyle = HC.acc; c.lineWidth = 1.4; c.beginPath(); c.arc(x - 5 * u, y - 5 * u, 3.6 * u, 0, TAU); c.stroke(); c.beginPath(); c.arc(x - 5 * u, y - 5 * u, 1, 0, TAU); c.fillStyle = HC.acc; c.fill(); x -= 14 * u; }
      if (k.w) { this.sil(k.w, x - 30 * u, y - 4 * u, .36 * u, .92); x -= 50 * u; } else { this.f(11.5 * u, 600); this.txt(k.how, x, y, HC.dim, 'right', false); x -= iw; }
      if (k.a) { this.f(12.5 * u, 600); this.txt(k.a.name, x - 2 * u, y, nameCol(k.a), 'right', false); }
      y += 24 * u;
    }
    c.globalAlpha = 1;
  }
  mini(g, v, u) {
    const c = this.c, W = 188 * u, H = 94 * u, x0 = 14 * u, y0 = 14 * u, sx = W / g.world.W, sy = H / g.world.H, me = g.me;
    c.save(); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x0, y0, W, H); c.beginPath(); c.rect(x0, y0, W, H); c.clip(); c.globalAlpha = .78; c.drawImage(g.world.mini, x0, y0, W, H); c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,.3)'; for (const p of g.world.plats) c.fillRect(x0 + p.x0 * sx, y0 + p.y * sy, (p.x1 - p.x0) * sx, 1);
    for (const k of g.pickups) if (k.on) { c.fillStyle = k.kind === 'gun' ? '#f2e2b8' : k.kind === 'med' ? '#8ff0a6' : k.kind === 'shield' ? HC.armor : HC.jet; c.globalAlpha = .6; c.fillRect(x0 + k.x * sx - 1, y0 + k.y * sy - 3, 2.2, 2.2); } c.globalAlpha = 1;
    if (g.zone) { const z = g.zone; c.beginPath(); c.rect(x0, y0, W, H); c.ellipse(x0 + z.x * sx, y0 + z.y * sy, z.r * sx, z.r * sy, 0, 0, TAU, true); c.fillStyle = 'rgba(110,60,190,.4)'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.ellipse(x0 + z.tx * sx, y0 + z.ty * sy, z.tr * sx, z.tr * sy, 0, 0, TAU); c.stroke(); }
    for (const p of g.players) { if (!p.alive || g.hidden(me, p)) continue; const foe = p !== me && g.hostile(me, p); if (foe && p.lastFire > 1.2 && !(me.alive && dist(p, me) < 620 && g.world.los(me.sx, me.sy, p.sx, p.sy))) continue; c.fillStyle = p === me ? HC.acc : foe ? HC.red : HC.blue; c.beginPath(); c.arc(x0 + p.x * sx, y0 + (p.y - 20) * sy, (p === me ? 3.2 : 2.6) * u, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = 1; c.strokeRect(x0 + v.l * sx, y0 + v.t * sy, v.w * sx, v.h * sy); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.strokeRect(x0 + .5, y0 + .5, W - 1, H - 1);
  }

  // ---- bottom centre: health, armour, jet ----
  vitals(g, p, w, h, u) {
    const c = this.c, t = Input.touch, low = p.hp < 35;
    this.hpShow = damp(this.hpShow, p.hp, 14, .016); if (p.hp > this.hpLag) this.hpLag = p.hp; this.hpLag = damp(this.hpLag, p.hp, 2.2, .016);
    const W = (t ? 190 : 340) * u, x = t ? 40 * u : w / 2 - W / 2, y = t ? (h < 520 && w <= 700 ? 112 * u : 120 * u) : h - 34 * u;
    if (p.streak > 2) this.cap(p.streak + ' kill streak', x + W / 2, y - 30 * u, 10, HC.acc, 'center', 700);
    // armour sits above health
    if (p.shield > 0) { this.segs(x, y - 9 * u, W * .5, 4 * u, 5, p.shield / 50, HC.armor, 'rgba(0,0,0,.4)'); this.cap('armour', x + W * .5 + 6 * u, y - 4.5 * u, 8.5, HC.armor); }
    const hc = low ? (Math.sin(g.time * 8) > 0 ? '#ff4646' : '#c22d2d') : RING.me, bh = 13 * u;
    this.rbar(x, y, W, bh, this.hpShow / 100, hc, this.hpLag / 100);
    this.f(15 * u, 700); this.txt(Math.ceil(p.hp), x - 9 * u, y + bh - 1, low ? '#ff6b6b' : HC.white, 'right');
    // jet fuel: thin strip under health
    this.rbar(x, y + bh + 6 * u, W, 4 * u, p.fuel / 100, p.fuelLock ? HC.red : HC.jet);
    if (!t) this.ultDial(p, x - 62 * u, y + 4 * u, 22 * u, false);
    if (p.fuelLock) this.cap('jet overheated', x + W, y + bh + 17 * u, 8.5, HC.red, 'right', 700);
  }

  // ---- bottom right: weapons ----
  gun(g, p, w, h, u) {
    const c = this.c, q = p.g, wp = q.w, t = Input.touch, W = (t ? 240 : 290) * u, H = 62 * u, x = t ? w / 2 - W / 2 : w - W - 16 * u, y = h - H - (t ? 8 : 16) * u;
    // active weapon
    this.box(x, y, W, H, HC.glass);
    this.sil(wp, x + 62 * u, y + 32 * u, .82 * u, p.swapT > 0 ? 1 - p.swapT / .3 * .7 : .95);
    this.cap(wp.name, x + 12 * u, y + 13 * u, 10, wp.tier ? ARS.TIERS[wp.tier].color : HC.white, 'left', 700); if (wp.tier) { c.fillStyle = ARS.TIERS[wp.tier].color; c.fillRect(x + W - 8 * u, y + 8 * u, 3 * u, H - 16 * u); } this.cap(wp.melee ? 'melee' : wp.burst ? 'burst' : wp.beam ? 'charge' : wp.auto ? 'auto' : 'single', x + 12 * u, y + H - 6 * u, 8.5, HC.dim);
    const r = x + W - 12 * u;
    if (wp.melee) { this.cap(wp.id === 'blade' ? 'knife' : 'melee', r, y + 38 * u, 16, HC.acc, 'right', 700); }
    else {
      const empty = q.ammo <= 0, lowA = q.ammo <= Math.ceil(wp.mag * .25), res = q.reserve === Infinity ? '∞' : String(q.reserve);
      this.f(13 * u, 600); this.txt(res, r, y + 39 * u, HC.dim, 'right'); const rw = c.measureText(res).width;
      this.f(13 * u, 400); this.txt('/', r - rw - 5 * u, y + 39 * u, HC.faint, 'right', false);
      this.f(34 * u, 700); this.txt(q.ammo, r - rw - 15 * u, y + 41 * u, empty ? HC.red : lowA ? HC.acc : HC.white, 'right');
      if (p.reloadT > 0) { this.fillBar(x + W * .52, y + H - 9 * u, W * .48 - 12 * u, 3 * u, 1 - p.reloadT / wp.reload, HC.acc, 'rgba(255,255,255,.12)'); this.cap('reloading', r, y + 13 * u, 9, HC.acc, 'right', 700); }
      else this.segs(x + W * .52, y + H - 9 * u, W * .48 - 12 * u, 3 * u, Math.min(wp.mag, 30), q.ammo / wp.mag, lowA ? HC.acc : 'rgba(242,241,236,.8)', 'rgba(255,255,255,.1)');
    }
    // grenades
    if (p.nades > 0) { const gx = x + W * .52, gy = y + 10 * u; for (let i = 0; i < p.nades; i++) { c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(gx + i * 11 * u, gy, 4.4 * u, 0, TAU); c.fill(); c.fillStyle = '#b9c49a'; c.beginPath(); c.arc(gx + i * 11 * u, gy, 3.2 * u, 0, TAU); c.fill(); } if (!t) this.cap('G', gx + p.nades * 11 * u, gy + 3.5 * u, 8.5, HC.dim); }
    // weapon slots (stacked above): key number, silhouette, ammo. Tap to switch on touch
    Input.taps = []; const sh = 24 * u; let sy = y - sh - 4 * u;
    if (g.modeId === 'gun') { const nx = WEAPONS[GUN_LADDER[(p.level || 0) + 1]]; if (nx) { this.box(x + W * .3, sy, W * .7, sh, 'rgba(0,0,0,.35)', null); this.cap('next', x + W * .3 + 8 * u, sy + 16 * u, 8.5, HC.faint); this.sil(nx, x + W * .3 + 70 * u, sy + 12 * u, .3 * u, .55); this.cap(nx.name, r, sy + 16 * u, 9, HC.dim, 'right'); } return; }
    for (let i = 1; i >= 0; i--) {
      const sl = p.slots[i]; if (!sl) continue; const on = i === p.cur, bx = x + W * .3, bw = W * .7;
      this.box(bx, sy, bw, sh, on ? 'rgba(242,241,236,.14)' : 'rgba(0,0,0,.35)', null); if (on) { c.fillStyle = HC.white; c.fillRect(bx, sy, 2, sh); }
      if (!t) this.cap(String(i + 1), bx + 9 * u, sy + 16 * u, 9.5, on ? HC.white : HC.faint, 'left', 700);
      this.sil(sl.w, bx + 52 * u, sy + 12 * u, .3 * u, on ? .95 : .45); this.cap(sl.w.name, bx + 86 * u, sy + 16 * u, 9, sl.w.tier ? ARS.TIERS[sl.w.tier].color : on ? HC.white : HC.dim);
      this.f(11 * u, 600); this.txt(sl.w.melee ? '' : sl.ammo + (sl.reserve === Infinity ? '' : ' / ' + sl.reserve), bx + bw - 8 * u, sy + 16 * u, sl.ammo || sl.w.melee ? (on ? HC.white : HC.dim) : HC.red, 'right', false);
      if (t) Input.taps.push({ id: 'slot' + i, x: bx, y: sy - 6 * u, w: bw, h: sh + 10 * u });
      sy -= sh + 3 * u;
    }
    if (!t && p.slots[1 - p.cur]) this.cap('Q / 1 / 2 / wheel', x + W - 2 * u, sy + sh - 6 * u, 8, HC.faint, 'right');
  }
  dirs(g, w, h, X, Y, me) { const c = this.c, x = w / 2, y = h / 2, R = Math.min(w, h) * .2; for (const d of g.dirs) { c.globalAlpha = d.t * .85; c.strokeStyle = HC.red; c.lineWidth = 5; c.beginPath(); c.arc(x, y, R, d.a - .22, d.a + .22); c.stroke(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x, y, R + 5, d.a - .14, d.a + .14); c.stroke(); } c.globalAlpha = 1; }
  crosshair(g, p, v, X, Y, dt, u) {
    const c = this.c, s = this.h / v.h, d = Math.hypot(p.ctl.aimX - p.sx, p.ctl.aimY - p.sy); let x, y;
    if (Input.touch) { x = X(p.sx + Math.cos(p.aim) * 300); y = Y(p.sy + Math.sin(p.aim) * 300); } else { x = Input.mx; y = Input.my; }
    const q = p.g, wp = q.w;
    if (wp.melee) { c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.stroke(); c.strokeStyle = HC.white; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.stroke(); }
    else {
      this.cross = damp(this.cross, clamp(Math.tan(p.spread()) * Math.max(d, 120) * s, 4, 110), 22, dt); const r = this.cross + 3, col = q.ammo ? HC.white : HC.red, L = 7 + (1 - p.adsT) * 2;
      if (p.kickA > .03) { const a = p.shotAng; c.globalAlpha = .45; c.fillStyle = HC.acc; c.beginPath(); c.arc(X(p.sx + Math.cos(a) * d), Y(p.sy + Math.sin(a) * d), 2, 0, TAU); c.fill(); c.globalAlpha = 1; }
      for (const [lw, cl] of [[3.2, 'rgba(0,0,0,.5)'], [1.5, col]]) {
        c.strokeStyle = cl; c.lineWidth = lw; c.lineCap = 'butt'; c.beginPath();
        if (wp.pellets) { c.arc(x, y, r, 0, TAU); }
        else for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (b < 0 && wp.big) continue; c.moveTo(x + a * r, y + b * r); c.lineTo(x + a * (r + L), y + b * (r + L)); }
        c.stroke();
      }
      c.fillStyle = col; c.fillRect(x - 1, y - 1, 2, 2);
    }
    if (p.reloadT <= 0 && !wp.melee && q.ammo <= Math.ceil(wp.mag * .25)) { const msg = q.reserve > 0 ? (Input.touch ? 'reload' : '[R] reload') : p.slots[1 - p.cur] ? (Input.touch ? 'swap weapon' : '[Q] swap weapon') : 'no ammo'; if (q.ammo === 0 || Math.sin(g.time * 7) > -.3) this.cap(msg, x, y + 42 * u, 10, q.ammo === 0 ? HC.red : HC.acc, 'center', 700); }
    if (p.reloadT > 0) { const k = 1 - p.reloadT / wp.reload; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 22, 0, TAU); c.stroke(); c.strokeStyle = HC.white; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + k * TAU); c.stroke(); }
    if (wp.spin && p.spin > 0 && p.spin < 1) { c.strokeStyle = HC.jet; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + p.spin * TAU); c.stroke(); }
    if (p.charge > 0 && wp.charge) { c.strokeStyle = '#7df9e0'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + p.charge / wp.charge * TAU); c.stroke(); }
    const m = g.marker; if (m.t > 0) { const k = m.t / .22, o = 6 + (1 - k) * 4, l = m.kill ? 10 : 7; c.globalAlpha = k; for (const [lw, cl] of [[3.4, 'rgba(0,0,0,.45)'], [m.kill ? 2.4 : 1.8, m.kill ? HC.red : m.head ? HC.acc : HC.white]]) { c.strokeStyle = cl; c.lineWidth = lw; c.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.moveTo(x + a * o, y + b * o); c.lineTo(x + a * (o + l), y + b * (o + l)); } c.stroke(); } c.globalAlpha = 1; }
  }
  countdown(g, w, h, u) {
    const n = Math.max(1, Math.ceil(g.count)), k = g.count % 1; this.c.globalAlpha = .35 + k * .65; this.f(72 * u, 700); this.txt(n, w / 2, h * .42, HC.white, 'center'); this.c.globalAlpha = 1;
    const obj = g.modeId === 'gun' ? `${GUN_LADDER.length} weapons · finish with the knife` : g.mode.goal ? `First to ${g.mode.goal}` : 'Last one standing wins';
    this.cap(g.mode.name, w / 2, h * .42 + 30 * u, 14, HC.acc, 'center', 700, 3); this.cap(obj, w / 2, h * .42 + 50 * u, 10, HC.dim, 'center');
  }
  announce(g, w, h, u) {
    const a = g.ann, c = this.c, k = clamp(a.t * 2, 0, 1), e = clamp((2 - a.t) * 7, 0, 1); c.globalAlpha = k;
    if (a.small) { // kill confirmations and quick notes: low and calm
      const y = h * .7; this.cap(a.text, w / 2, y, 15 * (1.12 - .12 * e), /headshot/i.test(a.text) ? HC.acc : HC.white, 'center', 700, 3);
      if (a.sub) { this.f(13 * u, 600); this.txt(a.sub, w / 2, y + 20 * u, HC.dim, 'center'); }
    } else { // match moments: big, with rules either side
      const y = h * .26, sz = 46 * u * (1.35 - .35 * e); this.f(sz, 700); const T = a.text.toUpperCase(), gr = c.createLinearGradient(0, y - sz * .8, 0, y); gr.addColorStop(0, '#fff7c2'); gr.addColorStop(.5, '#ffd23f'); gr.addColorStop(1, '#ff9f1c');
      c.save(); c.translate(w / 2, y); c.transform(1, 0, -.12, 1, 0, 0); this.txt(T, 0, 0, gr, 'center'); c.restore();
      if (a.sub) this.cap(a.sub, w / 2, y + 24 * u, 12, HC.acc, 'center', 600, 2.5);
    }
    c.globalAlpha = 1;
  }
  dead(g, me, w, h, u) {
    const y = h * (this.lift ? (h < 520 ? .36 : .46) : .7); // higher while the loadout panel is open below it
    if (me.out) { this.cap(`You placed ${ord(g.place || g.players.length)}`, w / 2, y, 18, HC.white, 'center', 700, 3); this.cap('Spectating' + (g.spec ? ' ' + g.spec.name : '') + (Input.touch ? ' · tap II to leave' : ' · Esc to leave'), w / 2, y + 22 * u, 10, HC.dim, 'center'); return; }
    const kr = me.killer; this.box(w / 2 - 150 * u, y - 30 * u, 300 * u, 66 * u, 'rgba(0,0,0,.5)', null);
    this.cap(kr ? 'Eliminated by' : 'You went down', w / 2, y - 12 * u, 9.5, HC.dim, 'center');
    if (kr) { this.f(18 * u, 700); this.txt(kr.name, w / 2, y + 8 * u, HC.red, 'center'); if (kr.g && kr.alive) this.sil(kr.g.w, w / 2 + 90 * u, y + 2 * u, .34 * u, .6); }
    this.cap('Back in ' + Math.max(1, Math.ceil(me.respawnT)), w / 2, y + 28 * u, 10, HC.white, 'center', 700);
  }
  board(g, w, h, u) {
    const c = this.c, r = g.ranked(), gun = g.modeId === 'gun', cols = gun ? ['Level', 'Kills', 'Deaths'] : ['Kills', 'Deaths', 'Damage'], W = Math.min(560 * u, w - 30), rh = 28 * u, H = rh * (r.length + 1.6), x = w / 2 - W / 2, y = h / 2 - H / 2;
    this.box(x, y, W, H, 'rgba(6,8,10,.86)'); c.fillStyle = HC.acc; c.fillRect(x, y, W, 2);
    this.cap('Fighter', x + 24 * u, y + rh * .85, 9.5); cols.forEach((s, i) => this.cap(s, x + W - (200 - i * 80) * u, y + rh * .85, 9.5, HC.dim, 'right'));
    r.forEach((p, i) => {
      const yy = y + rh * (i + 1.1); if (p === g.me) { c.fillStyle = 'rgba(242,194,48,.14)'; c.fillRect(x, yy, W, rh); }
      c.fillStyle = p.color; c.fillRect(x + 8 * u, yy + 8 * u, 4 * u, rh - 16 * u); this.f(14 * u, 600); this.txt(p.name, x + 24 * u, yy + rh * .66, p.alive ? HC.white : 'rgba(236,236,230,.4)', 'left', false);
      (gun ? [Math.min(p.level, GUN_LADDER.length - 1) + 1, p.kills, p.deaths] : [p.kills, p.deaths, Math.round(p.dmgDone)]).forEach((s, k) => this.txt(s, x + W - (200 - k * 80) * u, yy + rh * .66, HC.white, 'right', false));
    });
  }
  touch(g, me, w, h) {
    const c = this.c; Input.layout(w, h, me, g.near && me && me.alive); const S = Input.stickR;
    for (const k of ['L', 'R']) { const s = Input.sticks[k], o = s ? { x: s.ox, y: s.oy } : Input['home' + k]; c.globalAlpha = s ? .5 : .22; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(o.x, o.y, S, 0, TAU); c.stroke(); c.fillStyle = k === 'R' && s && Math.hypot(s.x - s.ox, s.y - s.oy) > S * .62 ? HC.red : '#fff'; c.globalAlpha = s ? .6 : .2; c.beginPath(); c.arc(s ? s.x : o.x, s ? s.y : o.y, S * .4, 0, TAU); c.fill(); }
    for (const b of Input.btns) { if (b.id === 'ult') { this.ultDial(me, b.x, b.y, b.r, true); continue; } const on = Object.values(Input.hold).includes(b.id) || (b.id === 'ads' && Input.adsToggle); c.globalAlpha = on ? .85 : .55; c.fillStyle = on ? 'rgba(242,194,48,.85)' : 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.2; c.stroke(); c.globalAlpha = .95; this.f(b.r * .36, 700); this.txt(b.label, b.x, b.y + b.r * .13, on ? '#111' : '#fff', 'center', false); }
    c.globalAlpha = 1;
  }
}
