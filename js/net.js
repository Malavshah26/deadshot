'use strict';
// ---------- online play ----------
// The host runs the real match (bots, pickups, damage, scoring) and streams snapshots.
// Each client moves its own fighter locally, so controls feel instant, and reports
// position, shots and hits to the host. Two ways to connect:
//   'server': the WebSocket relay in server.mjs (LAN, or deploy it anywhere)
//   'p2p':    WebRTC through the public PeerJS broker (no server of your own needed)
const NET_RATE = 1 / 30, INTERP = .1, KINDS = ['gun', 'med', 'shield', 'nade'];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

const Net = {
  role: null, link: null, code: '', kind: 'server', game: null, peers: new Map(), ev: [], acc: 0, snapN: 0,
  st: 0, ping: 0, pingT: 0, queue: [], name: '', on: {},

  // ---- sending (all no-ops when not connected) ----
  send(m) { if (this.role === 'client' && this.link) this.link.send(m); },
  to(cid, m) { if (this.role === 'host' && this.link) this.link.to(cid, m); },
  all(m) { if (this.role === 'host' && this.link) this.link.all(m); },
  event(e) { if (this.role === 'host' && this.game) this.ev.push(e); },

  // ---- connect ----
  serverUrl() { return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'; },
  canServer() { return /^https?:$/.test(location.protocol); },
  newCode() { let s = ''; for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.random() * CODE_CHARS.length | 0]; return s; },
  async host(kind, me) {
    this.close(); this.kind = kind; this.role = 'host'; this.me = me; this.peers.clear();
    const cb = {
      ready: code => { this.code = code; this.lobby(); },
      join: cid => { this.peers.set(cid, { cid, name: 'Joining…', color: COLORS[1], primary: 'warden', ping: 0, ready: false }); },
      leave: cid => this.dropPeer(cid),
      msg: (cid, m) => this.hostMsg(cid, m),
      fail: why => this.fail(why), closed: why => this.fail(why),
    };
    this.link = kind === 'p2p' ? await p2pLink('host', null, cb) : wsLink(this.serverUrl(), 'host', null, cb);
  },
  async join(kind, code, me) {
    this.close(); this.kind = kind; this.role = 'client'; this.me = me; this.code = code.toUpperCase();
    const cb = {
      ready: () => { this.send({ t: 'me', name: me.name, color: me.color, helm: me.helm, cls: me.cls, primary: me.primary, tiers: me.tiers }); this.pingT = 0; },
      msg: (_, m) => this.clientMsg(m),
      fail: why => this.fail(why), closed: why => this.fail(why),
    };
    this.link = kind === 'p2p' ? await p2pLink('join', this.code, cb) : wsLink(this.serverUrl(), 'join', this.code, cb);
  },
  close() {
    if (this.link) { try { if (this.role === 'host') this.link.all({ t: 'bye' }); this.link.close(); } catch (e) { } }
    this.link = null; this.role = null; this.game = null; this.code = ''; this.peers.clear(); this.ev = []; this.queue = [];
  },
  fail(why) { const was = this.role; this.close(); if (was && this.on.fail) this.on.fail(why); },

  // ---- lobby (host) ----
  lobbyList() { return [{ name: this.me.name, color: this.me.color, host: true }, ...[...this.peers.values()].filter(p => p.ready).map(p => ({ name: p.name, color: p.color, ping: p.ping }))]; },
  lobby() { const l = { t: 'lobby', code: this.code, list: this.lobbyList(), inGame: !!this.game, bots: typeof opt !== 'undefined' ? opt.netBots : 0 }; this.all(l); if (this.on.lobby) this.on.lobby(l); },
  dropPeer(cid) {
    const was = this.peers.get(cid); this.peers.delete(cid);
    const g = this.game, p = g && g.players.find(q => q.cid === cid);
    if (p && g.o.bots === 0) { p.cid = undefined; p.human = false; p.alive = false; p.out = true; g.feed.push({ a: null, b: p, how: 'left the match', t: 5 }); if (g.role === 'host' && g.modeId === 'lss') g.checkWin(); } // no bots: the fighter just leaves
    else if (p) { p.cid = undefined; p.puppet = false; p.netAge = undefined; p.human = false; p.bot = new Bot(p, g.o.skill); p.bot.reset(); g.feed.push({ a: null, b: p, how: 'left · a bot takes over', t: 5 }); }
    if (was) this.lobby();
  },
  // everyone in the lobby plays; bots fill the rest
  startMatch(o) {
    const humans = [{ name: this.me.name, color: this.me.color, helm: this.me.helm, cls: this.me.cls, primary: this.me.primary, tiers: this.me.tiers, me: true }, ...[...this.peers.values()].filter(p => p.ready).map(p => ({ name: p.name, color: p.color, helm: p.helm, cls: p.cls, primary: p.primary, tiers: p.tiers, cid: p.cid }))];
    const roster = makeRoster(o, humans);
    for (const p of this.peers.values()) if (p.ready) this.to(p.cid, { t: 'start', map: o.map, seed: o.seed, mode: o.mode, skill: o.skill, roster: roster.map(r => ({ ...r, type: r.cid === p.cid ? 'me' : r.type === 'bot' ? 'bot' : 'remote', cid: undefined })) });
    return roster;
  },

  // ---- results (game server only): the server checks the match and saves stats for signed-in players ----
  matchStart(o) { if (this.role === 'host' && this.link && this.link.ctl) this.link.ctl({ t: 'match', mode: o.mode, map: o.map }); },
  report(g) {
    if (this.role !== 'host' || !this.link || !this.link.ctl || g !== this.game) return;
    const players = g.players.filter(p => p === g.me || p.cid != null).map(p => ({ cid: p === g.me ? 0 : p.cid, ...resultRow(g, p) }));
    this.link.ctl({ t: 'result', players });
  },

  // ---- per-frame ----
  tick(g, dt) {
    if (!this.link || !g || g !== this.game) return;
    this.acc += dt; if (this.acc < NET_RATE) return; this.acc = Math.min(this.acc - NET_RATE, NET_RATE);
    if (this.role === 'host') { this.all(this.snapshot(g)); return; }
    const p = g.me;
    if (p && p.alive) this.send({ t: 's', x: +p.x.toFixed(1), y: +p.y.toFixed(1), vx: Math.round(p.vx), vy: Math.round(p.vy), a: +p.aim.toFixed(3), f: flags(p), c: p.cur, sv: p.sv, iv: p.iv, am: p.slots.map(s => s ? [s.ammo, s.reserve === Infinity ? -1 : s.reserve] : 0), n: p.nades });
    if ((this.pingT -= NET_RATE) <= 0) { this.pingT = 2; this.send({ t: 'p', c: performance.now() }); }
  },
  snapshot(g) {
    const m = {
      t: 'S', T: +(performance.now() / 1000).toFixed(3), st: g.state, c: +g.count.toFixed(2), cl: +g.clock.toFixed(1), gr: +g.grace.toFixed(1), sc: g.score,
      P: g.players.map(p => [Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy), Math.round(p.aim * 1000), flags(p), Math.ceil(p.hp || 0), Math.ceil(p.shield || 0), p.alive && p.g ? WIDX[p.g.w.id] : -1, p.kills, p.deaths, p.alive ? 0 : +Math.max(0, p.respawnT).toFixed(1), p.level || 0]),
      R: g.rockets.filter(r => !(r.wait > 0)).map(r => [Math.round(r.x), Math.round(r.y), Math.round(r.vx), Math.round(r.vy), +r.a.toFixed(2), WIDX[r.w.id]]),
      G: g.grenades.map(n => [Math.round(n.x), Math.round(n.y), Math.round(n.vx), Math.round(n.vy), +n.t.toFixed(2)]),
    };
    if (g.flags) m.F = g.flags.map(f => [Math.round(f.x), Math.round(f.y), f.carrier ? f.carrier.idx : -1, f.home ? 1 : 0]);
    const z = g.zone; if (z) m.z = [z.x, z.y, z.r, z.tx, z.ty, z.tr, z.i, z.t, z.shrinking ? 1 : 0].map(v => Math.round(v * 10) / 10);
    if (this.snapN++ % 3 === 0) {
      m.K = g.pickups.map(k => [Math.round(k.x), Math.round(k.y), KINDS.indexOf(k.kind), k.kind === 'gun' ? WIDX[k.id] : -1, k.on ? 1 : 0, k.pad ? 1 : 0]);
      m.B = g.barrels.map(b => [Math.round(b.x), Math.round(b.y)]);
    }
    if (this.ev.length) { m.e = this.ev; this.ev = []; }
    return m;
  },

  // ---- host: messages from clients ----
  hostMsg(cid, m) {
    const peer = this.peers.get(cid); if (!peer || !m) return;
    if (m.t === 'me') { peer.name = String(m.name || 'Runner').slice(0, 14); peer.color = COLORS.includes(m.color) ? m.color : COLORS[1]; peer.primary = ARS.GUNS.includes(m.primary) ? m.primary : 'warden'; peer.helm = clamp(m.helm | 0, 0, HEROES.length - 1); peer.cls = CLASSES[m.cls] ? m.cls : 'assault'; peer.tiers = ARS.checkTiers(m.tiers); peer.ready = true; this.lobby(); return; }
    if (m.t === 'p') { this.to(cid, { t: 'P', c: m.c }); return; }
    if (m.t === 'pp') { peer.ping = m.ms | 0; return; }
    const g = this.game, p = g && g.players.find(q => q.cid === cid); if (!p) return;
    switch (m.t) {
      case 's': {
        if (!p.alive || m.sv !== p.sv || !isFinite(m.x) || !isFinite(m.y)) return;
        p.x = clamp(m.x, 0, g.world.W); p.y = clamp(m.y, 0, g.world.H); p.vx = clamp(m.vx || 0, -1500, 1500); p.vy = clamp(m.vy || 0, -1500, 1500); p.aim = +m.a || 0; p.netAge = 0;
        unflags(p, m.f | 0); p.cur = m.c ? 1 : 0; if (!p.slots[p.cur]) p.cur = 1 - p.cur;
        if (m.iv === p.iv && Array.isArray(m.am)) m.am.forEach((a, i) => { const s = p.slots[i]; if (s && Array.isArray(a)) { s.ammo = clamp(a[0] | 0, 0, s.w.mag); s.reserve = a[1] < 0 ? Infinity : a[1] | 0; } });
        if (m.iv === p.iv && m.n >= 0) p.nades = Math.min(p.nades, m.n | 0);
        p.ctl.aimX = p.x + Math.cos(p.aim) * 200; p.ctl.aimY = p.sy + Math.sin(p.aim) * 200;
        break;
      }
      case 'f': if (p.alive && g.state !== 'end') { p.shots++; p.prot = 0; g.remoteFire(p, m.w, +m.x, +m.y, m.a, m.u && (p.ultOn || p.cls === 'sniper')); } break;
      case 'U': { // a remote player fired their ultimate
        if (!p.alive || g.state !== 'play' || g.time - (p.ultNet || -99) < 12 || !CLASSES[p.cls] || CLASSES[p.cls].ult.id !== m.k) return; p.ultNet = g.time;
        const x = +m.x || p.x, y = +m.y || p.y, pts = Array.isArray(m.pts) ? m.pts.slice(0, 6).map(q => [+q[0] || 0, +q[1] || 0]) : null;
        if (m.k === 'strike') g.airStrike(p, x, y); if (m.k === 'storm' && pts) g.stormFx(pts);
        g.ultFx(p, m.k, x, y, null); this.event(['u', p.idx, m.k, x, y, pts]); break;
      }
      case 'h': {
        const q = g.players[m.i]; if (!q || !q.alive || !g.hostile(p, q) || !(p.alive || g.time - p.deathT < .4)) return;
        if (Math.hypot(q.x - m.x, q.y - 28 - m.y) > 150) return; // claim must be near where the host sees the target
        const w = WEAPONS[WIDS[m.w]]; if (!w) return;
        let v; if (m.v) { p.vm = p.vm || new Map(); v = p.vm.get(m.v); if (!v) { p.vm.set(m.v, v = { id: m.v }); if (p.vm.size > 40) p.vm.delete(p.vm.keys().next().value); } }
        g.damage(q, clamp(+m.d || 0, 0, 200), p, { ang: +m.a || 0, x: +m.x, y: +m.y, head: !!m.h, w, volley: v, push: w.beam ? 160 : w.push * 2.2 });
        break;
      }
      case 'hb': { const b = g.barrels.find(b => Math.abs(b.x - m.x) < 30 && Math.abs(b.y - m.y) < 30); if (b) g.hitBarrel(b, clamp(+m.d || 0, 0, 100), p); break; }
      case 'g': if (p.alive && p.nades > 0) { p.nades--; g.throwNade(p, +m.x, +m.y, clamp(+m.vx, -1500, 1500), clamp(+m.vy, -1500, 1500)); Sfx.throwIt(p.x, p.y); } break;
      case 'k': if (p.alive) { p.meleeCd = 0; p.melee(); } break;
      case 'u': g.useFor(p); break;
      case 'K': { // a new class / primary for the next life, chosen while dead
        if (!CLASSES[m.cls] || !ARS.GUNS.includes(m.primary) || (p.alive && g.time - (p.deathT || -99) > 5)) return;
        p.cls = peer.cls = m.cls; p.primary = peer.primary = m.primary; this.event(['k', p.idx, m.cls]); break;
      }
    }
  },

  // ---- client: messages from the host ----
  clientMsg(m) {
    if (!m) return;
    if (m.t === 'lobby') { if (this.on.lobby) this.on.lobby(m); return; }
    if (m.t === 'bye') { this.fail('The host closed the game'); return; }
    if (m.t === 'P') { this.ping = Math.round(performance.now() - m.c); this.send({ t: 'pp', ms: this.ping }); return; }
    if (m.t === 'start') { this.game = null; this.queue = []; this.st = 0; if (this.on.start) this.on.start(m); return; }
    if (!this.game) { if (this.queue.length < 400) this.queue.push(m); return; } // still building the map
    this.apply(this.game, m);
  },
  ready(g) { this.game = g; this.acc = 0; const q = this.queue; this.queue = []; if (this.role === 'client') for (const m of q) this.apply(g, m); },
  apply(g, m) {
    const me = g.me;
    switch (m.t) {
      case 'S': return this.applySnap(g, m);
      case 'spawn': {
        me.spawn(m.x, m.y, m.kit.filter(k => WEAPONS[k])); me.sv = m.sv; me.shield = m.sh; me.prot = m.pr; me.out = false;
        g.fx.ring(me.x, me.y - 28, 70, me.color, .45, 5); g.fx.light(me.x, me.y - 28, 220, me.color, .4); if (g.time > 1) Sfx.respawn();
        if (g.time < 1) { g.cam.x = me.x; g.cam.y = me.y - 40; }
        break;
      }
      case 'inv': {
        me.iv = m.iv; me.slots = m.s.map(s => s && WEAPONS[WIDS[s[0]]] ? { w: me.wep(WIDS[s[0]]), ammo: s[1], reserve: s[2] < 0 ? Infinity : s[2] } : null); while (me.slots.length < 2) me.slots.push(null);
        const was = me.cur; me.cur = m.c; if (!me.slots[me.cur]) me.cur = 1 - me.cur; if (m.kind === 'gun' || m.kind === 'lvl' || was !== me.cur) { me.swapT = .22; me.burstLeft = 0; me.reloadT = 0; me.charge = 0; }
        me.nades = m.n; me.hp = m.hp; me.shield = m.sh;
        if (m.kind === 'lvl') { me.level = m.lv; Sfx.swap(); if (WEAPONS[m.id]) g.fx.text(me.x, me.y - 84, 'Level ' + (m.lv + 1) + ' · ' + WEAPONS[m.id].name, '#ffd23e', true); break; }
        const col = { med: '#7dff9a', shield: '#6cc8ff', nade: '#ffb45c', gun: '#ffffff' }[m.kind];
        Sfx.pickup(m.kind !== 'gun'); g.fx.text(m.x, m.y - 44, m.kind === 'gun' ? WEAPONS[m.id].name : { med: '+50 health', shield: 'Shield', nade: '+2 grenades' }[m.kind], col, false);
        break;
      }
      case 'push': me.vx += m.vx; me.vy += m.vy; me.onGround = false; break;
      case 'hit': {
        g.marker = { t: .22, head: !!m.h, kill: !!m.k }; Sfx.hit(m.h); me.addUlt((+m.d || 0) * ULT.perDmg + (m.k ? ULT.perKill : 0));
        g.fx.texts.push({ x: m.x, y: m.y - 16, n: m.d, str: String(Math.round(m.d)), color: m.h ? '#ffd23e' : '#ffffff', big: !!m.h, t: .9, vy: -80 });
        break;
      }
      case 'hurt': {
        g.hurtFx = Math.min(1, g.hurtFx + .2 + m.d / 60); if (!m.z || Math.random() < .02) Sfx.hurt(); g.fx.addShake(m.z ? 0 : 2 + m.d * .12);
        if (m.a !== null && m.a !== undefined) g.dirs.push({ a: m.a, t: 1 }); if (m.px || m.py) { me.vx += m.px; me.vy += m.py; }
        break;
      }
    }
  },
  applySnap(g, m) {
    if (!this.st || Math.abs(m.T - this.st) > .3) this.st = m.T; else this.st += (m.T - this.st) * .1;
    if (m.e) for (const e of m.e) this.applyEvent(g, e);
    if (g.state !== 'end' && m.st !== 'end') g.state = m.st;
    g.count = m.c; g.clock = m.cl; g.grace = m.gr; g.score = m.sc;
    m.P.forEach((a, i) => {
      const p = g.players[i]; if (!p) return; const fl = a[5], alive = !!(fl & 1);
      if (p !== g.me) {
        if (alive && !p.alive) { p.spawn(a[0], a[1], [WIDS[a[8]] || 'kestrel']); p.nb = []; p.out = false; }
        else if (!alive && p.alive) p.alive = false;
      }
      p.hp = a[6]; p.shield = a[7]; p.kills = a[9]; p.deaths = a[10]; p.level = a[12] || 0; p.out = !!(fl & 128);
      if (p === g.me) { if (!p.alive) p.respawnT = a[11]; return; }
      if (!alive) return;
      const id = WIDS[a[8]]; if (id && (!p.g || p.g.w.id !== id)) { p.slots = [p.gun(id), null]; p.cur = 0; p.swapT = .22; }
      unflags(p, fl);
      p.nb.push({ T: m.T, x: a[0], y: a[1], vx: a[2], vy: a[3], aim: a[4] / 1000 }); if (p.nb.length > 16) p.nb.shift();
    });
    g.rockets = m.R.map(r => ({ x: r[0], y: r[1], vx: r[2], vy: r[3], a: r[4], w: WEAPONS[WIDS[r[5]]] || WEAPONS.comet }));
    const old = g.grenades; g.grenades = m.G.map((n, i) => ({ x: n[0], y: n[1], vx: n[2], vy: n[3], t: n[4], r: old[i] ? old[i].r : 0 }));
    if (m.z) { const z = g.zone || (g.zone = {}); [z.x, z.y, z.r, z.tx, z.ty, z.tr, z.i, z.t] = m.z; z.shrinking = !!m.z[8]; }
    if (m.K) g.pickups = m.K.map(k => ({ x: k[0], y: k[1], kind: KINDS[k[2]], id: WIDS[k[3]], on: !!k[4], pad: !!k[5], t: 0 }));
    if (m.F && g.flags) m.F.forEach((a, i) => { const f = g.flags[i]; if (!f) return; const c = a[2] >= 0 ? g.players[a[2]] : null; if (f.carrier && f.carrier !== c) f.carrier.flag = null; f.carrier = c; if (c) c.flag = f; else { f.x = a[0]; f.y = a[1]; } f.home = !!a[3]; });
    if (m.B) { const ob = g.barrels; g.barrels = m.B.map(b => ob.find(o => o.x === b[0] && o.y === b[1]) || { x: b[0], y: b[1], hp: 36, t: 0 }); }
  },
  applyEvent(g, e) {
    const P = i => i >= 0 ? g.players[i] : null;
    switch (e[0]) {
      case 'f': { const p = P(e[1]); if (p && p !== g.me && p.alive) g.remoteFire(p, e[2], e[3], e[4], e[5], e[6]); break; }
      case 'u': { const p = P(e[1]); if (p && p !== g.me) g.ultFx(p, e[2], e[3], e[4], e[5]); break; }
      case 'b': g.fx.boom(e[1], e[2], e[3]); break;
      case 'k': { const p = P(e[1]); if (p && p !== g.me && CLASSES[e[2]]) p.cls = e[2]; break; }
      case 'x': { const p = P(e[1]); if (!p) return; p.alive = true; g.kill(p, P(e[2]), { w: e[3] >= 0 ? WEAPONS[WIDS[e[3]]] : null, how: e[4], head: !!e[5], ang: e[6], blast: !!e[7] }); break; }
      case 'a': g.say(e[1], e[2], false, !!e[3]); if (e[4]) Sfx.horn(); break;
      case 't': { const col = { med: '#7dff9a', shield: '#6cc8ff', nade: '#ffb45c', gun: '#ffffff' }[e[3]] || '#fff'; g.fx.ring(e[1], e[2] - 20, 46, col, .35, 4); g.fx.spark(e[1], e[2] - 20, -Math.PI / 2, 1.2, 12, col, 240, .5, 100); break; }
      case 'end': {
        g.rankOrder = e[1]; g.winner = P(e[2]); g.score = e[3];
        e[4].forEach((s, i) => { const p = g.players[i]; if (p) [p.kills, p.deaths, p.dmgDone, p.hits, p.heads, p.best, p.shots] = s; });
        g.finish(); break;
      }
    }
  },
  // client: place everyone else where the host saw them a moment ago (smooth, even with jittery packets)
  sample(g, dt) {
    if (!this.st) return; this.st += dt; const rt = this.st - INTERP;
    for (const p of g.players) {
      if (p === g.me || !p.alive || !p.nb || !p.nb.length) continue;
      const b = p.nb; let j = -1; for (let i = b.length - 1; i >= 0; i--) if (b[i].T <= rt) { j = i; break; }
      let x, y, aim, vx, vy;
      if (j < 0) ({ x, y, aim, vx, vy } = b[0]);
      else if (j === b.length - 1) { const q = b[j], e = Math.min(rt - q.T, .12); x = q.x + q.vx * e; y = q.y + q.vy * e; aim = q.aim; vx = q.vx; vy = q.vy; }
      else { const q = b[j], r = b[j + 1], k = clamp((rt - q.T) / Math.max(1e-3, r.T - q.T), 0, 1); x = lerp(q.x, r.x, k); y = lerp(q.y, r.y, k); aim = q.aim + angDiff(q.aim, r.aim) * k; vx = lerp(q.vx, r.vx, k); vy = lerp(q.vy, r.vy, k); }
      if (Math.hypot(x - p.x, y - p.y) > 300) for (const s of p.scarf) { s.x = s.px = x; s.y = s.py = y - 40; }
      p.x = x; p.y = y; p.aim = aim; p.vx = vx; p.vy = vy;
    }
  },
};

function flags(p) { return (p.alive ? 1 : 0) | (p.onGround ? 2 : 0) | (p.crouch ? 4 : 0) | (p.jetOn ? 8 : 0) | ((p.adsOn !== undefined ? p.adsOn : p.ctl.ads && p.adsT > .3) ? 16 : 0) | (p.reloadT > 0 ? 32 : 0) | (p.face < 0 ? 64 : 0) | (p.out ? 128 : 0) | (p.meleeT > 0 ? 256 : 0) | (p.ultT > 0 ? 512 : 0); }
function unflags(p, f) {
  p.onGround = !!(f & 2); p.crouch = !!(f & 4); p.jetOn = !!(f & 8); p.adsOn = !!(f & 16); p.face = f & 64 ? -1 : 1;
  if (f & 32) { if (p.reloadT <= 0 && p.g) p.reloadT = p.g.w.reload; } else p.reloadT = 0;
  if (f & 256 && !p.meleeOn && p !== (p.game && p.game.me)) p.meleeT = .22; p.meleeOn = !!(f & 256); p.ultOn = !!(f & 512); // show other fighters' swings
}

// ---- transport: our own relay (server.mjs) ----
function wsLink(url, mode, code, cb) {
  const ws = new WebSocket(url); let open = false;
  const put = o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  ws.onopen = () => { open = true; const token = Account.token(); put(mode === 'host' ? { t: 'host', token } : { t: 'join', code, token }); };
  ws.onmessage = e => {
    let m; try { m = JSON.parse(e.data); } catch (_) { return; }
    if (m.t === 'room') cb.ready(m.code);
    else if (m.t === 'ok') cb.ready(code);
    else if (m.t === 'joined') cb.join && cb.join(m.cid);
    else if (m.t === 'left') cb.leave && cb.leave(m.cid);
    else if (m.t === 'm') cb.msg(m.from, m.m);
    else if (m.t === 'err') { ws.onclose = null; ws.close(); cb.fail(m.msg); }
    else if (m.t === 'closed') { ws.onclose = null; ws.close(); cb.closed('The host left'); }
  };
  ws.onclose = () => cb.closed(open ? 'Lost connection to the server' : 'Could not reach the game server');
  return { send: m => put({ t: 'up', m }), to: (cid, m) => put({ t: 'to', cid, m }), all: m => put({ t: 'all', m }), ctl: m => put(m), close() { ws.onclose = null; ws.close(); } };
}

// ---- transport: peer-to-peer (WebRTC via the public PeerJS broker) ----
function loadPeer() {
  if (window.Peer) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load the peer-to-peer library (are you offline?)')); document.head.append(s); });
}
async function p2pLink(mode, code, cb) {
  await loadPeer();
  const conns = new Map(); let nextId = 1, peer, host = null, dead = false;
  const out = {
    send: m => { if (host && host.open) host.send(m); },
    to: (cid, m) => { const c = conns.get(cid); if (c && c.open) c.send(m); },
    all: m => { for (const c of conns.values()) if (c.open) c.send(m); },
    close() { dead = true; try { peer && peer.destroy(); } catch (e) { } },
    ctl() { }, // peer-to-peer matches have no server to record results
  };
  if (mode === 'host') {
    const tryOpen = (tries) => {
      const c = Net.newCode(); peer = new Peer('deadshot-' + c.toLowerCase());
      peer.on('open', () => cb.ready(c));
      peer.on('error', e => { if (dead) return; if (e.type === 'unavailable-id' && tries < 4) { peer.destroy(); tryOpen(tries + 1); } else if (!['peer-unavailable', 'network'].includes(e.type) || !peer.open) cb.fail('Peer-to-peer error: ' + e.type); });
      peer.on('connection', c2 => {
        const cid = nextId++;
        c2.on('open', () => { conns.set(cid, c2); cb.join(cid); });
        c2.on('data', d => cb.msg(cid, d));
        c2.on('close', () => { if (conns.delete(cid)) cb.leave(cid); });
        c2.on('error', () => { if (conns.delete(cid)) cb.leave(cid); });
      });
    };
    tryOpen(0);
  } else {
    peer = new Peer();
    peer.on('open', () => {
      host = peer.connect('deadshot-' + code.toLowerCase(), { reliable: true, serialization: 'json' });
      host.on('open', () => cb.ready(code));
      host.on('data', d => cb.msg('host', d));
      host.on('close', () => { if (!dead) cb.closed('The host left'); });
    });
    peer.on('error', e => { if (!dead) cb.fail(e.type === 'peer-unavailable' ? 'No game with code ' + code : 'Peer-to-peer error: ' + e.type); });
  }
  return out;
}
