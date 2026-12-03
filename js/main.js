'use strict';
// ---------- boot, menus, main loop ----------
const $ = id => document.getElementById(id);
const PRIMARIES = ARS.GUNS; // loadout weapons: the ones with rarities
const opt = Object.assign({ mode: 'dm', map: 'ember', skill: 'rookie', players: 8, name: 'Runner', color: COLORS[0], primary: 'warden', vol: .7, quality: '', assist: 'on', netBots: 4 }, store.get('opt', {}));
opt.netBots = clamp(Math.round(+opt.netBots || 0), 0, 8);
if (!PRIMARIES.includes(opt.primary)) opt.primary = 'warden';
if (!QUALITY[opt.quality]) opt.quality = matchMedia('(pointer: coarse)').matches ? 'medium' : 'high';
let frameAvg = 0, game = null, renderer, hud, paused = false, inMatch = false, last = 0, lastWorld = null, fpsAcc = 0, fpsN = 0, slow = 0, resultShown = false, netKind = null;

const saveOpt = () => store.set('opt', opt);
function show(id) { for (const s of ['menu', 'pause', 'result', 'loading', 'help', 'online', 'lobby', 'auth', 'profile', 'board', 'install', 'armory']) $(s).hidden = s !== id; document.body.classList.toggle('playing', !id); Input.on = !id; if (id) Input.clear(); else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }
function getWorld(key) { // keep one map in memory; scorch marks are repainted only when a map is rebuilt
  if (lastWorld && lastWorld.key === key) return lastWorld.w;
  if (lastWorld) { for (const k of ['back', 'mini', 'sky']) lastWorld.w[k].width = 1; for (const t of lastWorld.w.tiles) if (t) t.c.width = 1; }
  lastWorld = null; const w = new World(MAPS[key]); lastWorld = { key, w }; return w;
}
function attract() { inMatch = false; paused = false; game = new Game(getWorld(opt.map), { mode: 'dm', attract: true, players: 6, skill: 'veteran', color: '', primary: 'warden' }); Sfx.beds(0, 0, false); }
function withLoading(text, fn) { $('loadText').textContent = text; show('loading'); const go = () => { fn(); }; setTimeout(go, 40); }

function startMatch() {
  goFull();
  if (Net.role) return netStart();
  Sfx.init(); saveOpt(); resultShown = false;
  withLoading('Building ' + MAPS[opt.map].name, () => {
    game = new Game(getWorld(opt.map), { map: opt.map, mode: opt.mode, skill: opt.skill, players: opt.mode === 'tdm' ? Math.max(2, opt.players & ~1) : opt.players, name: opt.name || 'Runner', color: opt.color, primary: opt.primary, tiers: Arsenal.tiers() });
    Arsenal.matchStart(game); game.onEnd = showResult; inMatch = true; paused = false; Input.clear(); Input.mx = innerWidth * .7; Input.my = innerHeight / 2; show(null); last = performance.now();
  });
}
function setPause(p) { if (!inMatch || resultShown) return; paused = p; $('pRestart').hidden = !!Net.role; $('pResume').textContent = Net.role ? 'Back to the fight' : 'Resume'; $('pause').querySelector('h2').textContent = Net.role ? 'Menu · match still running' : 'Paused'; if (p) { show('pause'); Sfx.beds(0, 0, false); } else { show(null); last = performance.now(); } }
function quit() { if (Net.role) Net.close(); withLoading('Returning to base', () => { attract(); buildMenu(); show('menu'); }); }
function showResult() {
  if (resultShown) return; resultShown = true; Sfx.beds(0, 0, false); const m = game.me, w = game.won;
  $('rTitle').textContent = w ? 'Victory' : w === null ? 'Draw' : game.modeId === 'tdm' ? 'Defeat' : `Finished ${game.place}${{ 1: 'st', 2: 'nd', 3: 'rd' }[game.place] || 'th'}`;
  $('result').classList.toggle('won', !!w);
  $('rSub').textContent = game.mode.name + ' · ' + game.world.def.name + (game.modeId === 'tdm' ? ` · ${game.score[0]}–${game.score[1]}` : '');
  const st = [['Kills', m.kills], ['Deaths', m.deaths], ['Damage', Math.round(m.dmgDone)], ['Accuracy', m.shots ? Math.round(m.hits / m.shots * 100) + '%' : '–'], ['Headshots', m.heads], ['Best streak', m.best]];
  $('rStats').innerHTML = ''; for (const [a, b] of st) { const d = document.createElement('div'); const v = document.createElement('b'); v.textContent = b; const s = document.createElement('span'); s.textContent = a; d.append(v, s); $('rStats').append(d); }
  const tb = $('rBoard'); tb.innerHTML = ''; for (const p of game.ranked()) { const r = document.createElement('tr'); if (p === m) r.className = 'me';[p.name, p.kills, p.deaths, Math.round(p.dmgDone)].forEach((v, i) => { const d = document.createElement('td'); d.textContent = v; if (!i) d.style.setProperty('--c', p.color); r.append(d); }); tb.append(r); }
  $('rAgain').textContent = Net.role ? 'Back to lobby' : 'Play again'; $('rMenu').textContent = Net.role ? 'Leave' : 'Menu';
  const tk = $('rTokens'), g0 = game; tk.textContent = '';
  Arsenal.matchEnd(game).then(n => { if (n && game === g0 && resultShown) tk.textContent = `+${n} tokens · ${Arsenal.a.tickets} to spend in the Armory`; }).catch(() => { });
  const sv = $('rSaved'); sv.textContent = '';
  if (Account.profile && !Net.role) { sv.textContent = 'Saving to your profile…'; Account.recordOffline(game).then(ok => { sv.textContent = ok ? 'Saved to your profile. Matches against bots don\'t count on the leaderboard.' : game.time < 30 ? 'Too short to save.' : 'Could not save this match.'; }); }
  else if (Account.profile && Net.role && Net.kind === 'server') sv.textContent = 'The server records online results for signed-in players.';
  else if (Account.sb && !Account.profile) sv.textContent = 'Sign in from the menu to keep your stats.';
  show('result'); $('rAgain').focus();
}

// ---- menu ----
function seg(host, items, cur, on) {
  host.innerHTML = ''; for (const it of items) { const b = document.createElement('button'); b.type = 'button'; b.className = 'seg'; b.setAttribute('aria-pressed', it.k === cur()); if (it.el) b.append(it.el); const s = document.createElement('span'); s.textContent = it.t; b.append(s); b.onclick = () => { Sfx.init(); Sfx.ui(); on(it.k); for (const q of host.children) q.setAttribute('aria-pressed', q === b); saveOpt(); }; host.append(b); }
}
function gunThumb(id) { return tierThumb(id, Arsenal.tierOf(id)); }
// lobby centrepiece: the chosen weapon, large, with its numbers as bars
function fireRate(w) { return w.burst ? Math.round(w.burst * 60 / (60 / w.rpm + (w.burst - 1) * w.burstGap)) : w.rpm; }
function showcase() {
  const gun = opt.mode === 'gun' ? GUN_LADDER[0] : opt.mode === 'lss' ? 'kestrel' : opt.primary, w = tierGun(gun, Arsenal.tierOf(gun)), cv = $('mShow'), x = cv.getContext('2d');
  $('sName').textContent = w.name; $('sKind').textContent = w.kind + (w.tier ? ' · ' + ARS.TIERS[w.tier].name : ''); $('sKind').style.color = w.tier ? ARS.TIERS[w.tier].color : '';
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
  const tc = w.tier ? ARS.TIERS[w.tier].color : '#f2c230', gr = x.createRadialGradient(300, 175, 8, 300, 175, 250); gr.addColorStop(0, rgba(tc, w.tier ? .3 : .18)); gr.addColorStop(1, rgba(tc, 0)); x.fillStyle = gr; x.fillRect(0, 0, cv.width, cv.height);
  x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(60, 196, 480, 1);
  const s = 4.4; x.translate(300 - 12 * s, 118); drawGun(x, w, s);
  const rate = fireRate(w), per = w.dmg * (w.pellets || 1), range = w.pellets ? w.fall[1] * .5 : Math.min(w.fall[0], 2000);
  const rows = w.melee ? [['Damage', w.dmg / 140, Math.round(w.dmg)], ['Swings', 60 / (w.cd || .42) / 150, Math.round(60 / (w.cd || .42)) + ' / min'], ['Reach', (w.reach || 78) / 120, Math.round(w.reach || 78)], ['Mobility', (w.move - .74) / .34, Math.round(w.move * 100)], ['Lunge', (w.lunge || 0) / 240, w.lunge ? 'Yes' : 'No'], ['Special', w.smash ? 1 : w.lunge ? .8 : .5, w.smash ? 'Shockwave' : w.lunge ? 'Dash' : 'Wide arc']] : [['Damage', per / 130, w.pellets ? `${w.dmg}×${w.pellets}` : Math.round(w.dmg)], ['Fire rate', rate / 1000, rate + ' rpm'], ['Range', range / 1600, range > 1200 ? 'Long' : range > 500 ? 'Mid' : 'Short'], ['Accuracy', 1 - w.spread / 8, Math.round((1 - w.spread / 8) * 100)], ['Mobility', (w.move - .74) / .34, Math.round(w.move * 100)], ['Magazine', Math.sqrt(w.mag / 100), w.mag]];
  const host = $('mStats'); host.innerHTML = '';
  for (const [n, k, v] of rows) { const d = document.createElement('div'); d.className = 'wstat'; const a = document.createElement('span'), b = document.createElement('b'), i = document.createElement('i'); a.textContent = n; b.textContent = v; i.style.setProperty('--k', Math.round(clamp(k, .04, 1) * 100) + '%'); d.append(a, b, i); host.append(d); }
}
function buildMenu() {
  seg($('mModes'), Object.keys(MODES).map(k => ({ k, t: MODES[k].name })), () => opt.mode, k => { opt.mode = k; blurbs(); });
  seg($('mMaps'), Object.keys(MAPS).map(k => ({ k, t: MAPS[k].name })), () => opt.map, k => { if (opt.map === k) return; opt.map = k; blurbs(); withLoading('Building ' + MAPS[k].name, () => { attract(); show('menu'); }); });
  seg($('mSkill'), Object.keys(SKILL).map(k => ({ k, t: SKILL[k].name })), () => opt.skill, k => { opt.skill = k; });
  seg($('mCount'), [2, 4, 6, 8, 10].map(k => ({ k, t: String(k) })), () => opt.players, k => { opt.players = k; });
  seg($('mGun'), PRIMARIES.map(k => ({ k, t: WEAPONS[k].name, el: gunThumb(k) })), () => opt.primary, k => { opt.primary = k; blurbs(); if (Account.profile) Account.saveProfile({ primary_weapon: k }).catch(() => { }); });
  [...$('mGun').children].forEach((b, i) => { const t = Arsenal.tierOf(PRIMARIES[i]); if (t) { b.style.setProperty('--t', ARS.TIERS[t].color); b.classList.add('tiered'); b.title = ARS.TIERS[t].name; } });
  seg($('mColor'), COLORS.map(k => { const e = document.createElement('i'); e.style.background = k; return { k, t: '', el: e }; }), () => opt.color, k => { opt.color = k; if (Account.profile) Account.saveProfile({ color: k }).catch(() => { }); });
  [...$('mColor').children].forEach((b, i) => b.setAttribute('aria-label', 'Armour colour ' + (i + 1)));
  seg($('mQual'), Object.keys(QUALITY).map(k => ({ k, t: QUALITY[k].name })), () => opt.quality, k => { opt.quality = k; renderer.setQuality(k); });
  seg($('mAssist'), [{ k: 'off', t: 'Off' }, { k: 'on', t: 'On' }, { k: 'strong', t: 'Strong' }], () => opt.assist, k => { opt.assist = k; });
  $('mName').value = opt.name; $('mName').oninput = e => { opt.name = e.target.value.slice(0, 14); saveOpt(); };
  $('mVol').value = opt.vol; $('mVol').oninput = e => { opt.vol = +e.target.value; Sfx.init(); Sfx.setVol(opt.vol); saveOpt(); };
  blurbs();
}
function blurbs() { $('bMode').textContent = MODES[opt.mode].blurb; $('bMap').textContent = MAPS[opt.map].blurb; $('bGun').textContent = opt.mode === 'lss' ? 'Last Standing starts everyone with a pistol. Loot the rest.' : opt.mode === 'gun' ? `Gun Game hands out ${GUN_LADDER.length} weapons in order, ending with the knife. Your loadout is used in other modes.` : 'Your pistol is always your second weapon.'; showcase(); }

// ---- loop ----
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(), raw = clamp((now - last) / 1000, 0, .1); last = now;
  // rAF timestamps wobble by a millisecond or two; stepping by the steady average removes that micro-stutter
  if (raw > 0) { if (!frameAvg || raw > frameAvg * 1.7 || raw < frameAvg * .55) frameAvg = frameAvg ? frameAvg + (raw - frameAvg) * .1 : raw; else frameAvg += (raw - frameAvg) * .04; }
  const dt = raw > 0 && frameAvg && raw < frameAvg * 1.35 && raw > frameAvg * .7 ? frameAvg : raw;
  tick(dt);
  if (inMatch && !paused && dt > 0) { // step quality down if the device cannot keep up
    fpsAcc += dt; fpsN++; if (fpsAcc > 2) { const fps = fpsN / fpsAcc; fpsAcc = fpsN = 0; slow = fps < 48 ? slow + 1 : 0; if (slow >= 2 && opt.quality !== 'low' && !document.hidden) { opt.quality = opt.quality === 'high' ? 'medium' : 'low'; renderer.setQuality(opt.quality); slow = 0; } }
  }
}
function tick(dt) {
  if (!game) return;
  if (Input.take('Escape') || Input.take('KeyP') || Input.take('t_pause')) { if (inMatch) setPause(!paused); }
  if (inMatch && !paused) { Sfx.init(); Input.apply(game, renderer.v); }
  const live = !paused || (Net.role && game === Net.game); // an online match never stops
  if (paused && live && game.me) { const c = game.me.ctl; c.mx = 0; c.jet = c.fire = c.nade = c.melee = c.down = c.ads = false; }
  if (live) { game.update(dt); Net.tick(game, dt); }
  renderer.draw(game, live ? dt : 0);
  hud.draw(game, inMatch && !resultShown ? renderer.v : null, dt, inMatch && Input.keys.has('Tab'));
  if (Net.role && inMatch && !resultShown && game === Net.game) { const u = clamp(Math.min(innerWidth / 1280, innerHeight / 720), .62, 1.25); hud.f(12 * u); hud.txt(Net.role === 'host' ? 'Hosting · code ' + Net.code + ' · ' + Net.peers.size + ' joined' : 'Online · ping ' + Net.ping + ' ms', 16 * u, 136 * u, '#aab3c5'); }
}

function boot() {
  bakeGuns(); renderer = new Renderer($('view')); renderer.setQuality(opt.quality); hud = new Hud($('hud')); Input.init($('hud')); Sfx.vol = opt.vol;
  addEventListener('resize', () => { renderer.resize(); hud.resize(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && paused) { setPause(false); e.preventDefault(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && inMatch) setPause(true); });
  addEventListener('blur', () => { if (inMatch && !paused && !Input.touch && !window.__noAutoPause && !Net.role) setPause(true); });
  $('play').onclick = startMatch; $('pResume').onclick = () => setPause(false); $('pRestart').onclick = startMatch; $('pQuit').onclick = quit; $('rAgain').onclick = () => Net.role ? toLobby() : startMatch(); $('rMenu').onclick = quit;
  initOnline(); initAccounts(); initApp(); initArmory();
  let from = 'menu'; for (const b of ['howBtn', 'pHow']) $(b).onclick = () => { from = b === 'howBtn' ? 'menu' : 'pause'; show('help'); }; $('helpBack').onclick = () => show(from);
  buildMenu();
  withLoading('Building ' + MAPS[opt.map].name, () => { attract(); show('menu'); last = performance.now(); requestAnimationFrame(frame); });
}
// ---- phone app: install, full screen, landscape ----
const standalone = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
function goFull() { // phones: hide the browser bars and hold landscape while playing (needs a tap, so call from a click)
  if (!Input.touch || standalone() || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { });
}
let installEvt = null;
function initApp() {
  if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]') && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { });
  const btn = $('installBtn'), ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!standalone()) btn.hidden = false; });
  addEventListener('appinstalled', () => { installEvt = null; btn.hidden = true; });
  if (ios && !standalone() && document.querySelector('link[rel=manifest]')) btn.hidden = false;
  btn.onclick = () => { Sfx.init(); Sfx.ui(); if (installEvt) { installEvt.prompt(); installEvt.userChoice.then(() => { installEvt = null; btn.hidden = true; }); } else show('install'); };
  $('installBack').onclick = () => show('menu');
}

// ---- accounts ----
let authMode = 'in', pfColor = null;
function initAccounts() {
  Account.on(ev => { acctChanged(ev); if (ev !== 'PROFILE') Arsenal.sync(); });
  Account.init().then(ok => { if (ok) { $('acct').hidden = false; acctChanged('INIT'); } });
  $('acctMain').onclick = () => { Sfx.init(); Sfx.ui(); Account.profile ? openProfile() : openAuth('in'); };
  $('acctBoard').onclick = () => { Sfx.init(); Sfx.ui(); openBoard(); };
  for (const b of $('aTabs').children) b.onclick = () => openAuth(b.dataset.m);
  $('aForgot').onclick = () => openAuth('forgot');
  $('aBack').onclick = () => { Account.recovery = false; show('menu'); };
  $('aGoogle').onclick = async () => { try { await Account.google(); } catch (e) { $('aStatus').textContent = niceErr(e); } };
  $('authForm').onsubmit = async e => {
    e.preventDefault(); const em = $('aEmail').value.trim(), pw = $('aPass').value, cs = $('aCall').value.trim(), st = t => { $('aStatus').textContent = t; };
    $('aGo').disabled = true;
    try {
      if (authMode !== 'recover' && !/^\S+@\S+\.\S+$/.test(em)) throw new Error('Enter your email address');
      if (authMode === 'in') { st('Signing in…'); await Account.signIn(em, pw); $('aPass').value = ''; show('menu'); }
      else if (authMode === 'up') {
        if (!/^[A-Za-z0-9 _.-]{2,14}$/.test(cs)) throw new Error('Callsigns are 2–14 letters, numbers, spaces, _ . -');
        if (pw.length < 6) throw new Error('Use at least 6 characters for the password');
        st('Creating your account…'); const r = await Account.signUp(em, pw, cs); $('aPass').value = '';
        if (r === 'confirm') st('Almost done: open the link we emailed to ' + em + ', then sign in.'); else show('menu');
      }
      else if (authMode === 'forgot') { st('Sending…'); await Account.resetPassword(em); st('If that email has an account, a reset link is on its way.'); }
      else { if (pw.length < 6) throw new Error('Use at least 6 characters for the password'); await Account.newPassword(pw); $('aPass').value = ''; st('Password saved.'); setTimeout(() => show('menu'), 900); }
    } catch (err) { st(niceErr(err)); } finally { $('aGo').disabled = false; }
  };
  $('pfBack').onclick = () => show('menu'); $('lbBack').onclick = () => show('menu');
  $('pfOut').onclick = async () => { await Account.signOut(); show('menu'); };
  $('pfSave').onclick = async () => {
    const cs = $('pfCall').value.trim(), st = t => { $('pfStatus').textContent = t; };
    if (!/^[A-Za-z0-9 _.-]{2,14}$/.test(cs)) { st('Callsigns are 2–14 letters, numbers, spaces, _ . -'); return; }
    try { st('Saving…'); await Account.saveProfile({ callsign: cs, color: pfColor }); $('pfName').textContent = cs; st('Saved.'); } catch (e) { st(e.message); }
  };
}
function niceErr(e) {
  const m = (e && e.message) || String(e);
  if (/invalid login credentials/i.test(m)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(m)) return 'Confirm your email first: open the link we sent you.';
  if (/already registered/i.test(m)) return 'There is already an account with that email. Sign in instead.';
  if (/rate limit/i.test(m)) return 'Too many tries. Wait a minute and try again.';
  if (/failed to fetch|network/i.test(m)) return 'Could not reach the account service. Check your connection.';
  return m;
}
function acctChanged(ev) {
  if (!Account.sb) return; const p = Account.profile;
  $('acctName').textContent = p ? p.callsign : 'Guest'; $('acctDot').style.background = p ? p.color : '#6f7a8e'; $('acctHint').textContent = p ? 'Profile' : 'Sign in';
  if (p) {
    opt.name = p.callsign; opt.color = p.color; if ((ev === 'INIT' || ev === 'SIGNED_IN') && PRIMARIES.includes(p.primary_weapon)) opt.primary = p.primary_weapon;
    saveOpt(); if (!inMatch) buildMenu();
  }
  $('mName').disabled = !!p; $('mName').title = p ? 'Change your callsign on your profile' : '';
  if (Account.recovery && ev === 'PASSWORD_RECOVERY') openAuth('recover');
}
function openAuth(m) {
  authMode = m; const up = m === 'up', fg = m === 'forgot', rc = m === 'recover';
  $('aTitle').textContent = { in: 'Sign in', up: 'Create account', forgot: 'Reset password', recover: 'Choose a new password' }[m];
  $('fCall').hidden = !up; $('fEmail').hidden = rc; $('fPass').hidden = fg; $('aTabs').hidden = fg || rc; $('aForgot').hidden = m !== 'in';
  $('aGoogle').hidden = !(Account.cfg && Account.cfg.google) || fg || rc;
  $('aGo').textContent = { in: 'Sign in', up: 'Create account', forgot: 'Send reset link', recover: 'Save password' }[m];
  $('aPass').autocomplete = up || rc ? 'new-password' : 'current-password';
  for (const b of $('aTabs').children) b.setAttribute('aria-pressed', b.dataset.m === m);
  $('aStatus').textContent = ''; show('auth'); (up ? $('aCall') : rc ? $('aPass') : $('aEmail')).focus();
}
function statCells(el, pairs) { el.innerHTML = ''; for (const [a, b] of pairs) { const d = document.createElement('div'), v = document.createElement('b'), s = document.createElement('span'); v.textContent = b; s.textContent = a; d.append(v, s); el.append(d); } }
async function openProfile() {
  const p = Account.profile; if (!p) { openAuth('in'); return; }
  show('profile'); $('pfName').textContent = p.callsign; $('pfEmail').textContent = 'Signed in as ' + (Account.user.email || 'your account'); $('pfCall').value = p.callsign; pfColor = p.color;
  seg($('pfColor'), COLORS.map(k => { const e = document.createElement('i'); e.style.background = k; return { k, t: '', el: e }; }), () => pfColor, k => { pfColor = k; });
  [...$('pfColor').children].forEach((b, i) => b.setAttribute('aria-label', 'Armour colour ' + (i + 1)));
  $('pfStatus').textContent = 'Loading your stats…'; statCells($('pfOnline'), []); statCells($('pfAll'), []); $('pfRecent').innerHTML = '';
  try {
    const [s, rec] = await Promise.all([Account.stats(), Account.recent()]), z = s || {}, kd = (k, d) => (k / Math.max(1, d)).toFixed(2), pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
    statCells($('pfOnline'), [['Matches', z.online_matches || 0], ['Wins', z.online_wins || 0], ['Win rate', pct(z.online_wins || 0, z.online_matches || 0)], ['Kills', z.online_kills || 0], ['Deaths', z.online_deaths || 0], ['K/D', kd(z.online_kills || 0, z.online_deaths || 0)]]);
    statCells($('pfAll'), [['Matches', z.matches || 0], ['Wins', z.wins || 0], ['Kills', z.kills || 0], ['K/D', kd(z.kills || 0, z.deaths || 0)], ['Accuracy', pct(z.hits || 0, z.shots || 0)], ['Best streak', z.best_streak || 0]]);
    const tb = $('pfRecent');
    for (const r of rec) { const tr = document.createElement('tr'); [(r.online ? 'Online · ' : 'Bots · ') + (MODES[r.mode] ? MODES[r.mode].name : r.mode) + ' · ' + (MAPS[r.map] ? MAPS[r.map].name : r.map), r.won ? 'Won' : r.place ? 'Place ' + r.place : 'Lost', r.kills, r.deaths, new Date(r.created_at).toLocaleDateString()].forEach((v, i) => { const td = document.createElement('td'); td.textContent = v; if (!i) td.style.setProperty('--c', r.online ? '#ffb238' : '#56627c'); tr.append(td); }); tb.append(tr); }
    $('pfStatus').textContent = rec.length ? '' : 'No matches yet. Finish a match while signed in and it shows up here.';
  } catch (e) { $('pfStatus').textContent = 'Could not load your stats.'; }
}
async function openBoard() {
  show('board'); const tb = $('lbBody'); tb.innerHTML = '';
  if (!Account.sb) { $('lbStatus').textContent = 'Accounts are not set up on this server.'; return; }
  $('lbStatus').textContent = 'Loading…';
  try {
    const rows = await Account.leaderboard(), me = Account.user && Account.user.id;
    rows.forEach((r, i) => { const tr = document.createElement('tr'); if (r.user_id === me) tr.className = 'me'; [(i + 1) + '. ' + r.callsign, r.wins, r.kills, (+r.kd).toFixed(2), r.matches].forEach((v, k) => { const td = document.createElement('td'); td.textContent = v; if (!k) td.style.setProperty('--c', r.color); tr.append(td); }); tb.append(tr); });
    $('lbStatus').textContent = rows.length ? '' : 'No online matches recorded yet. Win one on the game server to take first place.';
  } catch (e) { $('lbStatus').textContent = 'Could not load the leaderboard.'; }
}

// ---- online ----
function initOnline() {
  const kinds = [{ k: 'server', t: 'Game server' }, { k: 'p2p', t: 'Peer-to-peer' }];
  netKind = store.get('netKind', Net.canServer() ? 'server' : 'p2p'); if (netKind === 'server' && !Net.canServer()) netKind = 'p2p';
  const kindBlurb = () => { $('bKind').textContent = netKind === 'server' ? (Net.canServer() ? 'Through the server this page came from (' + location.host + '). Use this on a home network, or when the game is hosted online.' : 'Only works when the game is opened from server.mjs. Use peer-to-peer instead, or run: node server.mjs') : 'Direct connection between browsers over the internet. Needs internet access; a free public broker (PeerJS) introduces the players.'; };
  seg($('oKind'), kinds, () => netKind, k => { netKind = k; store.set('netKind', k); kindBlurb(); }); kindBlurb();
  const status = (t, el = 'oStatus') => { $(el).textContent = t; };
  const me = () => ({ name: opt.name || 'Runner', color: opt.color, primary: opt.primary, tiers: Arsenal.netTiers(netKind) });
  const busy = b => { for (const id of ['oHost', 'oJoin']) $(id).disabled = b; };
  $('onlineBtn').onclick = () => { Sfx.init(); Sfx.ui(); status(''); show('online'); $('oCode').focus(); };
  $('oBack').onclick = () => { Net.close(); busy(false); show('menu'); };
  $('oCode').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); };
  $('oCode').onkeydown = e => { if (e.key === 'Enter') $('oJoin').click(); };
  $('oHost').onclick = async () => {
    goFull();
    if (netKind === 'server' && !Net.canServer()) { status('Open the game from server.mjs to use the game server, or pick peer-to-peer.'); return; }
    busy(true); status('Opening a game…'); saveOpt();
    try { await Net.host(netKind, me()); } catch (e) { status(e.message); busy(false); }
  };
  $('oJoin').onclick = async () => {
    goFull();
    const code = $('oCode').value.trim(); if (code.length !== 4) { status('Enter the 4-letter code from the host.'); return; }
    if (netKind === 'server' && !Net.canServer()) { status('Open the game from server.mjs to use the game server, or pick peer-to-peer.'); return; }
    busy(true); status('Joining ' + code + '…'); saveOpt();
    try { await Net.join(netKind, code, me()); } catch (e) { status(e.message); busy(false); }
  };
  $('lLeave').onclick = () => { Net.close(); busy(false); status(''); if (inMatch) quit(); else show('online'); };
  $('lCopy').onclick = () => { try { navigator.clipboard.writeText(Net.code); $('lCopy').textContent = 'Copied'; setTimeout(() => $('lCopy').textContent = 'Copy', 1500); } catch (e) { } };
  $('lStart').onclick = () => { if (Net.role === 'host') netStart(); };
  Net.on.lobby = l => {
    busy(false);
    $('lCode').textContent = l.code; $('lCopy').hidden = !navigator.clipboard;
    const host = Net.role === 'host', n = l.list.length;
    $('lInfo').textContent = host ? `${MODES[opt.mode].name} on ${MAPS[opt.map].name}, ${SKILL[opt.skill].name.toLowerCase()} bots. Change these in the main menu before hosting.` : 'The host picks the mode, map and bots.';
    const bots = host ? opt.netBots : l.bots | 0, total = Math.min(10, n + bots);
    if (host) seg($('lBots'), [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => ({ k, t: String(k) })), () => opt.netBots, k => { opt.netBots = k; Net.lobby(); });
    $('lBots').hidden = !host;
    $('bBots').textContent = (bots === 0 ? 'No bots: only players. ' : `${bots} bot${bots > 1 ? 's' : ''} join the match. `) + `${total} fighter${total === 1 ? '' : 's'} in all` + (n + bots > 10 ? ' (10 at most)' : '') + '.' + (host && bots === 0 ? ' If a player leaves mid-match, their fighter leaves too.' : '');
    $('lStart').disabled = host && n + bots < 2;
    const ul = $('lList'); ul.innerHTML = '';
    for (const p of l.list) { const li = document.createElement('li'); li.style.setProperty('--c', p.color); const s = document.createElement('span'); s.textContent = p.name; const sm = document.createElement('small'); sm.textContent = p.host ? 'host' : p.ping ? p.ping + ' ms' : ''; li.append(s, sm); ul.append(li); }
    $('lStart').hidden = !host;
    status(host ? (n < 2 ? (opt.netBots ? 'Waiting for players. Share the code, or start now to play against bots.' : 'Waiting for players. With no bots, someone needs to join before you can start.') : '') : l.inGame ? 'A match is in progress. You will join the next one.' : 'Waiting for the host to start…', 'lStatus');
    const cur = ['online', 'lobby'].find(id => !$(id).hidden);
    if (cur === 'online' || (cur === 'lobby')) show('lobby');
  };
  Net.on.start = m => {
    if (!MAPS[m.map] || !MODES[m.mode]) return;
    Sfx.init(); resultShown = false; paused = false;
    withLoading('Building ' + MAPS[m.map].name, () => {
      if (!Net.role) { quit(); return; }
      game = new Game(getWorld(m.map), { map: m.map, mode: m.mode, skill: m.skill, roster: m.roster, role: 'client' }); Net.ready(game);
      game.onEnd = showResult; inMatch = true; Input.clear(); Input.mx = innerWidth * .7; Input.my = innerHeight / 2; show(null); last = performance.now(); bgTicker();
    });
  };
  Net.on.fail = why => {
    busy(false); const was = inMatch;
    if (was) { quit(); setTimeout(() => { show('online'); status(why); }, 120); } else { show('online'); status(why); }
  };
}
function netStart() {
  Sfx.init(); saveOpt(); resultShown = false; paused = false;
  withLoading('Building ' + MAPS[opt.map].name, () => {
    if (Net.role !== 'host') { quit(); return; }
    const o = { mode: opt.mode, map: opt.map, skill: opt.skill, players: opt.players, bots: opt.netBots };
    const roster = Net.startMatch(o);
    game = new Game(getWorld(opt.map), { map: opt.map, mode: opt.mode, skill: opt.skill, bots: o.bots, roster, role: 'host', name: opt.name, color: opt.color, primary: opt.primary });
    Net.ready(game); Net.lobby(); Net.matchStart(o);
    game.onEnd = showResult; inMatch = true; Input.clear(); Input.mx = innerWidth * .7; Input.my = innerHeight / 2; show(null); last = performance.now(); bgTicker();
  });
}
function toLobby() {
  inMatch = false; paused = false; resultShown = false;
  if (Net.role === 'host') { Net.game = null; Net.lobby(); }
  attract(); show('lobby'); if (Net.role === 'host') Net.lobby();
}
// hidden tabs get no animation frames; keep an online match ticking from a worker timer instead
let bgWorker = null;
function bgTicker() {
  if (bgWorker) return;
  try {
    bgWorker = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' })));
    bgWorker.onmessage = () => { if (!document.hidden || !Net.role || !game || game !== Net.game) return; const now = performance.now(), dt = clamp((now - last) / 1000, 0, .1); last = now; game.update(dt); Net.tick(game, dt); };
  } catch (e) { bgWorker = null; }
}

// test hooks: advance the simulation without a visible window
window.__ds = { arsenal: Arsenal, get game() { return game; }, get renderer() { return renderer; }, opt, start: startMatch, net: Net, toLobby, advance(sec) { for (let t = 0; t < sec; t += 1 / 60) { if (game) game.update(1 / 60); } renderer.draw(game, 1 / 60); hud.draw(game, inMatch && !resultShown ? renderer.v : null, 1 / 60); } };
boot();
