'use strict';
// ---------- the Armory: your weapon rarities, draws and fusing (rules in js/arsenal.js) ----------
// Guests keep their arsenal in this browser. Signed-in players keep theirs on the game server, which does every
// draw itself and adds tokens only for matches it has checked, so nobody can hand themselves a Legendary.
const Arsenal = {
  a: ARS.clean(store.get('arsenal', ARS.fresh())), remote: false, err: '', listeners: [], solo: null,
  on(fn) { this.listeners.push(fn); },
  emit() { for (const f of this.listeners) try { f(); } catch (e) { console.warn(e); } },
  serverSide() { return !!(Account.signedIn() && Account.cfg && Account.cfg.arsenal); },
  async api(path, body) {
    const r = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', cache: 'no-store', headers: { authorization: 'Bearer ' + Account.token(), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'The server could not do that (' + r.status + ')');
    return j;
  },
  set(a, remote) { this.a = ARS.clean(a); this.remote = remote; if (!remote) store.set('arsenal', this.a); this.emit(); },
  async sync() {
    if (!this.serverSide()) { this.err = ''; this.set(store.get('arsenal', ARS.fresh()), false); return; }
    try { const j = await this.api('arsenal'); this.err = ''; this.set(j.arsenal, true); }
    catch (e) { this.err = e.message; this.remote = true; this.a = ARS.clean({ tickets: 0 }); this.emit(); }
  },
  tiers() { return ARS.tiers(this.a); },
  tierOf(g) { return ARS.tier(this.a, g); },
  rand() { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] / 4294967296; },
  async draw(g, n) {
    if (this.remote) { const j = await this.api('arsenal/draw', { gun: g, n }); this.set(j.arsenal, true); return j.got; }
    const r = ARS.draw(this.a, g, n, () => this.rand()); this.set(r.a, false); return r.got;
  },
  async fuse(g, t, all) {
    if (this.remote) { const j = await this.api('arsenal/fuse', { gun: g, tier: t, all: !!all }); this.set(j.arsenal, true); return j.made; }
    const r = ARS.fuse(this.a, g, t, all); this.set(r.a, false); return r.made;
  },
  // the tiers to bring into an online match. Through a game server with accounts, guests fight with Common guns
  // (the server fills in signed-in players' real tiers itself)
  netTiers(kind) { return kind === 'server' && Account.cfg && Account.cfg.arsenal && !this.remote ? {} : this.tiers(); },
  // tokens for a match: guests get them here; for accounts the server checks the match and adds them
  async matchStart(g) {
    this.solo = null;
    if (this.remote && !this.err && g && g.role === 'solo' && !g.attract) try { const j = await this.api('solo/start', {}); if (game === g) this.solo = j.id; } catch (e) { }
  },
  async matchEnd(g) { // resolves to the tokens earned, or null when this match earns none
    if (!g || g.attract || !g.me) return null;
    const r = resultRow(g, g.me), online = g.role !== 'solo';
    if (!this.remote) { if (g.time < 30) return null; const n = ARS.earn(r.kills, r.won, online); this.a.tickets += n; this.set(this.a, false); return n; }
    if (!online) { const id = this.solo; this.solo = null; if (!id) return null; const j = await this.api('solo/end', { id, kills: r.kills, won: r.won }); this.set(j.arsenal, true); return j.earned; }
    if (Net.kind !== 'server') return null;
    const before = this.a.tickets; await new Promise(res => setTimeout(res, 2500)); await this.sync();
    return this.a.tickets > before ? this.a.tickets - before : null;
  },
};

// ---------- Armory screen ----------
let arGun = null, arBusy = false, arBack = 'menu';
const TIER_BOOST_TEXT = (t, melee) => {
  if (!t) return melee ? 'The plain weapon' : 'The plain gun';
  const B = ARS.BOOST[t], out = [];
  if (B.dmg !== 1) out.push('+' + Math.round((B.dmg - 1) * 100) + '% damage');
  if (melee) return out.join(' · ');
  if (B.reload !== 1) out.push(Math.round((1 - B.reload) * 100) + '% faster reload');
  if (B.mag !== 1) out.push('+' + Math.round((B.mag - 1) * 100) + '% magazine');
  if (B.spread !== 1) out.push(Math.round((1 - B.spread) * 100) + '% tighter spread');
  return out.join(' · ');
};
const pct = v => { const s = v * 100; return (s >= 1 ? s.toFixed(s >= 10 ? 0 : 1) : s >= .1 ? s.toFixed(2) : s.toFixed(3)).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') + '%'; };
function tierThumb(id, t, wd = 128, ht = 50, s = 1.05) { const c = mkCanvas(wd, ht); c.className = 'gun'; const x = c.getContext('2d'); x.translate(wd * .39, ht * .6); drawGun(x, tierGun(id, t), s); return c; }

function openArmory(from) {
  arBack = from || 'menu'; if (!ARS.GUNS.includes(arGun)) arGun = ARS.GUNS.includes(opt.primary) ? opt.primary : ARS.GUNS[0];
  $('arPull').innerHTML = ''; $('arPull').className = 'arpull'; arPeek = -1; show('armory'); drawArmory();
  if (Arsenal.serverSide()) Arsenal.sync();
}
let arPeek = -1, arPeekOf = '', arShowGun = null, arRaf = 0;
// the big preview: the gun, its glow and (Epic and up) the crystals orbiting it, animated while the Armory is open
function arPaint(now) {
  const cv = $('arShow'), x = cv.getContext('2d'), w = arShowGun; if (!w) return;
  const t = (now || performance.now()) / 1000, T = ARS.TIERS[tierOf(w)], k = tierOf(w);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
  x.save(); x.translate(300, 100); x.scale(1, .33); const gr = x.createRadialGradient(0, 0, 8, 0, 0, 290); gr.addColorStop(0, rgba(T.color, k ? .22 + k * .05 : .14)); gr.addColorStop(1, rgba(T.color, 0)); x.fillStyle = gr; x.fillRect(-300, -300, 600, 600); x.restore();
  const s = 4, bob = k ? Math.sin(t * 1.6) * 1.2 : 0; x.translate(300 - 12 * s, 104 + bob);
  drawGun(x, w, s);
  if (k) { x.save(); x.globalCompositeOperation = 'lighter'; x.scale(s, s); x.globalAlpha = .35 + k * .08 + Math.sin(t * 2.4) * .08; x.drawImage(w.glowSprite, -GUN_OX, -GUN_OY, GUN_W, GUN_H); x.globalAlpha = 1; if (k > 2) drawTierFx(x, w, t); x.restore(); }
}
function arAnim() {
  if (arRaf || !arShowGun || tierOf(arShowGun) < 1) return;
  const step = now => { arRaf = 0; if ($('armory').hidden || !arShowGun || tierOf(arShowGun) < 1) return; arPaint(now); arRaf = requestAnimationFrame(step); };
  arRaf = requestAnimationFrame(step);
}
function drawArmory() {
  if ($('armory').hidden) return;
  const a = Arsenal.a, c = ARS.counts(a, arGun), tier = ARS.tier(a, arGun), T = ARS.TIERS[tier], w = tierGun(arGun, tier);
  $('arTokens').textContent = a.tickets;
  // weapon list
  const list = $('arList'); list.innerHTML = '';
  for (const g of ARS.GUNS) {
    const t = ARS.tier(a, g), b = document.createElement('button'); b.type = 'button'; b.className = 'seg argun'; b.setAttribute('aria-pressed', g === arGun); b.style.setProperty('--t', ARS.TIERS[t].color);
    const nm = document.createElement('span'), tg = document.createElement('small'); nm.textContent = WEAPONS[g].name; tg.textContent = ARS.TIERS[t].name;
    b.append(tierThumb(g, t), nm, tg); b.onclick = () => { Sfx.init(); Sfx.ui(); arGun = g; arPeek = -1; $('arPull').innerHTML = ''; drawArmory(); }; list.append(b);
  }
  // the chosen gun, large, in its rarity's light (click a tier below to preview it)
  if (arPeekOf !== arGun + ':' + tier || arPeek < 0 || arPeek >= ARS.TIERS.length) { if (arPeekOf !== arGun + ':' + tier) arPeek = tier; arPeekOf = arGun + ':' + tier; if (arPeek < 0) arPeek = tier; }
  const PT = ARS.TIERS[arPeek];
  $('arName').textContent = WEAPONS[arGun].name; $('arTier').textContent = PT.name + (arPeek === tier ? '' : ' · preview'); $('arTier').style.color = PT.color;
  $('armory').style.setProperty('--t', PT.color);
  arShowGun = tierGun(arGun, arPeek); arPaint(); arAnim();
  // tiers: copies owned, what each does, fusing
  const host = $('arTiers'); host.innerHTML = '';
  ARS.TIERS.forEach((tt, t) => {
    const row = document.createElement('div'); row.className = 'artier' + (t === tier ? ' on' : '') + (t === arPeek ? ' peek' : ''); row.style.setProperty('--t', tt.color);
    row.title = 'Preview ' + tt.name; row.onclick = e => { if (e.target.closest('button')) return; Sfx.init(); Sfx.ui(); arPeek = t; drawArmory(); };
    const nm = document.createElement('b'), cnt = document.createElement('span'), bo = document.createElement('small');
    nm.textContent = tt.name; cnt.className = 'cnt'; cnt.textContent = '×' + c[t]; bo.textContent = (t === tier ? 'In use · ' : '') + TIER_BOOST_TEXT(t, WEAPONS[arGun].melee);
    row.append(tierThumb(arGun, t, 100, 40, .84), nm, cnt, bo);
    if (t < ARS.TIERS.length - 1) {
      const f = document.createElement('button'); f.type = 'button'; f.className = 'ghost small'; f.textContent = 'Fuse ' + ARS.FUSE + ' → 1 ' + ARS.TIERS[t + 1].name;
      f.disabled = arBusy || c[t] < ARS.FUSE; f.onclick = () => arFuse(t, false); row.append(f);
    } else row.append(document.createElement('span'));
    host.append(row);
  });
  $('arFuseAll').disabled = arBusy || !c.some((n, t) => t < ARS.TIERS.length - 1 && n >= ARS.FUSE);
  for (const [id, n] of [['arD1', 1], ['arD10', 10], ['arD100', 100]]) { const b = $(id); b.disabled = arBusy || a.tickets < n * ARS.COST || !!Arsenal.err; b.querySelector('small').textContent = n * ARS.COST + ' token' + (n * ARS.COST === 1 ? '' : 's'); }
  const tot = ARS.ODDS.reduce((s, v) => s + v, 0);
  $('arOdds').textContent = 'Each draw gives one ' + WEAPONS[arGun].name + ': ' + ARS.TIERS.map((tt, t) => tt.name + ' ' + pct(ARS.ODDS[t] / tot)).join(', ') + '. ' + ARS.FUSE + ' copies of a tier fuse into 1 of the next, so 10000 Common make 1 Legendary. Your best tier is used in matches.';
  $('arEarn').textContent = 'Earn tokens by finishing matches (at least 30 seconds): 10, plus 2 a kill, plus 15 for a win; online matches pay 1.5×, up to 100 a match.';
  $('arStatus').textContent = Arsenal.err ? 'Armory unavailable: ' + Arsenal.err : Arsenal.remote ? 'Saved to your account.' : Account.sb && Account.cfg && Account.cfg.arsenal ? 'Saved in this browser. Sign in to keep your Armory on your account (a guest Armory is used for solo and peer-to-peer play).' : 'Saved in this browser.';
}
async function arDraw(n) {
  if (arBusy) return; arBusy = true; drawArmory(); Sfx.init(); Sfx.ui();
  const pull = $('arPull'); pull.innerHTML = ''; pull.className = 'arpull';
  try {
    const got = await Arsenal.draw(arGun, n), best = got.reduce((b, v, t) => v ? t : b, 0), T = ARS.TIERS[best];
    if (n <= 10) { // one card per draw, best first
      for (let t = got.length - 1; t >= 0; t--) for (let i = 0; i < got[t]; i++) { const d = document.createElement('div'); d.className = 'arcard'; d.style.setProperty('--t', ARS.TIERS[t].color); d.style.animationDelay = (pull.children.length * 45) + 'ms'; const l = document.createElement('small'); l.textContent = ARS.TIERS[t].name; d.append(tierThumb(arGun, t, 96, 40, .8), l); pull.append(d); }
    } else for (let t = got.length - 1; t >= 0; t--) if (got[t]) { const d = document.createElement('div'); d.className = 'arcard sum'; d.style.setProperty('--t', ARS.TIERS[t].color); const b = document.createElement('b'), l = document.createElement('small'); b.textContent = '×' + got[t]; l.textContent = ARS.TIERS[t].name; d.append(b, l); pull.append(d); }
    if (best >= 2) { pull.classList.add('hit'); pull.style.setProperty('--t', T.color); const h = document.createElement('p'); h.className = 'arhit'; h.textContent = T.name + '!'; pull.prepend(h); }
    Sfx.pickup(best >= 2);
  } catch (e) { arBusy = false; drawArmory(); $('arStatus').textContent = e.message; return; }
  arBusy = false; drawArmory();
}
async function arFuse(t, all) {
  if (arBusy) return; arBusy = true; drawArmory(); Sfx.init();
  try {
    const made = await Arsenal.fuse(arGun, t, all), pull = $('arPull'); pull.innerHTML = ''; pull.className = 'arpull hit';
    const best = made.reduce((b, v, k) => v ? k : b, 0); pull.style.setProperty('--t', ARS.TIERS[best].color);
    const h = document.createElement('p'); h.className = 'arhit'; h.textContent = 'Fused: ' + made.map((v, k) => v ? v + ' ' + ARS.TIERS[k].name : '').filter(Boolean).join(', '); pull.append(h);
    Sfx.pickup(true);
  } catch (e) { arBusy = false; drawArmory(); $('arStatus').textContent = e.message; return; }
  arBusy = false; drawArmory();
}
function initArmory() {
  $('armoryBtn').onclick = () => { Sfx.init(); Sfx.ui(); openArmory('menu'); };
  $('arBack').onclick = () => { Sfx.ui(); show(arBack); if (arBack === 'menu') buildMenu(); };
  $('arD1').onclick = () => arDraw(1); $('arD10').onclick = () => arDraw(10); $('arD100').onclick = () => arDraw(100);
  $('arFuseAll').onclick = () => arFuse(0, true);
  Arsenal.on(() => { drawArmory(); armoryBadge(); if (!inMatch && !$('menu').hidden) buildMenu(); });
  armoryBadge();
}
function armoryBadge() { $('armoryTok').textContent = Arsenal.a.tickets; }
