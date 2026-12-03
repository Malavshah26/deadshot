'use strict';
// ---------- accounts, profiles and stats (Supabase) ----------
// Turned on when the server provides window.DEADSHOT_CONFIG (see server.mjs and README).
// Without it the game runs exactly as before, as a guest.
const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';

const Account = {
  sb: null, session: null, user: null, profile: null, recovery: false, listeners: [],
  get cfg() { return window.DEADSHOT_CONFIG || null; },
  enabled() { const c = this.cfg; return !!(c && c.supabaseUrl && c.supabaseAnonKey); },
  on(fn) { this.listeners.push(fn); },
  emit(ev) { for (const f of this.listeners) try { f(ev); } catch (e) { console.warn(e); } },
  token() { return this.session ? this.session.access_token : null; },
  signedIn() { return !!this.user; },

  async init() {
    if (!this.enabled()) return false;
    try {
      if (!window.supabase) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = SUPABASE_JS; s.onload = res; s.onerror = () => rej(new Error('Could not load the accounts library')); document.head.append(s); });
      this.sb = window.supabase.createClient(this.cfg.supabaseUrl, this.cfg.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    } catch (e) { console.warn('accounts off:', e.message); return false; }
    this.sb.auth.onAuthStateChange((ev, session) => {
      this.session = session; const was = this.user && this.user.id; this.user = session ? session.user : null;
      if (ev === 'PASSWORD_RECOVERY') this.recovery = true;
      if ((this.user && this.user.id) !== was || ev === 'PASSWORD_RECOVERY') setTimeout(() => this.loadProfile().then(() => this.emit(ev)), 0);
    });
    const { data } = await this.sb.auth.getSession(); this.session = data.session; this.user = data.session ? data.session.user : null;
    await this.loadProfile(); this.emit('INIT'); return true;
  },

  // ---- auth ----
  async signUp(email, password, callsign) {
    const { data, error } = await this.sb.auth.signUp({ email, password, options: { data: { callsign }, emailRedirectTo: location.origin + location.pathname } });
    if (error) throw error; return data.session ? 'in' : 'confirm';
  },
  async signIn(email, password) { const { error } = await this.sb.auth.signInWithPassword({ email, password }); if (error) throw error; },
  async google() { const { error } = await this.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }); if (error) throw error; },
  async resetPassword(email) { const { error } = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); if (error) throw error; },
  async newPassword(password) { const { error } = await this.sb.auth.updateUser({ password }); if (error) throw error; this.recovery = false; },
  async signOut() { await this.sb.auth.signOut(); this.session = this.user = this.profile = null; this.emit('SIGNED_OUT'); },

  // ---- profile ----
  async loadProfile() {
    if (!this.user) { this.profile = null; return null; }
    for (let i = 0; i < 4; i++) { // the profile row is made by a trigger right after sign-up
      const { data, error } = await this.sb.from('profiles').select('*').eq('id', this.user.id).maybeSingle();
      if (error) { console.warn(error.message); break; }
      if (data) { this.profile = data; return data; }
      await new Promise(r => setTimeout(r, 600));
    }
    return null;
  },
  async saveProfile(patch) {
    const { data, error } = await this.sb.from('profiles').update(patch).eq('id', this.user.id).select().single();
    if (error) throw new Error(error.code === '23505' ? 'That callsign is taken' : error.code === '23514' ? 'Callsigns are 2–14 letters, numbers, spaces, _ . -' : error.message);
    this.profile = data; this.emit('PROFILE'); return data;
  },

  // ---- stats ----
  async recordOffline(g) { // matches against bots; never counted on the leaderboard
    if (!this.user || !g || g.attract || g.role !== 'solo' || !g.me || g.time < 30) return false;
    const r = resultRow(g, g.me); r.user_id = this.user.id; r.online = false;
    const { error } = await this.sb.from('match_results').insert(r); if (error) { console.warn(error.message); return false; } return true;
  },
  async stats() { const { data } = await this.sb.from('player_stats').select('*').eq('user_id', this.user.id).maybeSingle(); return data; },
  async recent() { const { data } = await this.sb.from('match_results').select('online,mode,map,kills,deaths,won,place,created_at').eq('user_id', this.user.id).order('created_at', { ascending: false }).limit(8); return data || []; },
  async leaderboard() { const { data, error } = await this.sb.from('leaderboard').select('user_id,callsign,color,matches,wins,kills,deaths,kd').limit(50); if (error) throw error; return data || []; },
};

// one player's line for the results table (also sent by an online host to the server)
function resultRow(g, p) {
  return {
    mode: g.modeId, map: g.o.map, kills: p.kills, deaths: p.deaths, damage: Math.round(p.dmgDone), shots: p.shots, hits: p.hits, headshots: p.heads,
    best_streak: p.best, won: g.modeId === 'tdm' ? g.score[p.team] > g.score[1 - p.team] : g.modeId === 'lss' ? g.winner === p : g.ranked()[0] === p,
    place: g.modeId === 'tdm' ? null : g.ranked().indexOf(p) + 1, players: g.players.length, humans: g.players.filter(q => q.human).length,
  };
}
