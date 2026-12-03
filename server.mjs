// Deadshot game server: serves the game and relays online matches. No dependencies.
//   node server.mjs            -> http://localhost:8080 (also reachable from your LAN)
//   PORT=3000 node server.mjs  -> pick another port (most hosts set PORT for you)
// Accounts (optional): set SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY. See README.
// Players open the page, one hosts and shares the 4-letter code, the others join with it.
import http from 'node:http';
import crypto from 'node:crypto';
import os from 'node:os';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url)), port = +process.env.PORT || +process.argv[2] || 8080;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const ALLOWED = /^\/(index\.html|style\.css|js\/[\w-]+\.js|dist\/deadshot\.html|manifest\.webmanifest|sw\.js|icons\/[\w-]+\.png)?$/;
const SB = { url: (process.env.SUPABASE_URL || '').replace(/\/$/, ''), anon: process.env.SUPABASE_ANON_KEY || '', service: process.env.SUPABASE_SERVICE_ROLE_KEY || '' };
const accounts = !!(SB.url && SB.anon);
// the page asks for this; the anon key is meant to be public (row-level security guards the data)
const configJs = 'window.DEADSHOT_CONFIG = ' + JSON.stringify(accounts ? { supabaseUrl: SB.url, supabaseAnonKey: SB.anon, google: process.env.AUTH_GOOGLE === '1' } : null) + ';\n';

const server = http.createServer(async (q, r) => {
  const url = decodeURIComponent(q.url.split('?')[0]);
  if (url === '/config.js') { r.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' }).end(configJs); return; }
  if (url === '/healthz') { r.writeHead(200).end('ok'); return; }
  if (!ALLOWED.test(url)) { r.writeHead(404).end('not found'); return; }
  const file = path.join(root, url === '/' ? 'index.html' : url);
  try { const d = await readFile(file); r.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': url.startsWith('/icons/') ? 'public, max-age=604800' : 'no-cache' }).end(d); }
  catch { r.writeHead(404).end('not found'); }
});

// ---------------- minimal WebSocket (RFC 6455) ----------------
class Sock {
  constructor(s) { this.s = s; this.buf = Buffer.alloc(0); this.frag = []; this.open = true; this.onmsg = null; this.onclose = null; s.setNoDelay(true); s.on('data', d => this.data(d)); s.on('close', () => this.end()); s.on('error', () => this.end()); }
  data(d) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    if (this.buf.length > 1 << 20) return this.kill();
    for (;;) {
      const b = this.buf; if (b.length < 2) return;
      const fin = b[0] & 0x80, op = b[0] & 15, masked = b[1] & 0x80; let len = b[1] & 127, o = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); o = 4; } else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); o = 10; }
      if (!masked || len > 1 << 18) return this.kill();
      if (b.length < o + 4 + len) return;
      const mask = b.subarray(o, o + 4), pay = Buffer.from(b.subarray(o + 4, o + 4 + len)); for (let i = 0; i < pay.length; i++) pay[i] ^= mask[i & 3];
      this.buf = b.subarray(o + 4 + len);
      if (op === 8) return this.kill();
      if (op === 9) { this.frame(10, pay); continue; }
      if (op === 10) continue;
      if (op === 0 || op === 1 || op === 2) { this.frag.push(pay); if (fin) { const m = Buffer.concat(this.frag).toString('utf8'); this.frag = []; if (this.onmsg) this.onmsg(m); } }
    }
  }
  frame(op, pay) {
    if (!this.open) return; const n = pay.length; let h;
    if (n < 126) { h = Buffer.from([0x80 | op, n]); } else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2); } else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
    if (this.s.writableLength > 4 << 20) return this.kill(); // a client that cannot keep up
    this.s.write(Buffer.concat([h, pay]));
  }
  send(str) { this.frame(1, Buffer.from(str)); }
  kill() { if (this.open) { try { this.s.end(Buffer.from([0x88, 0])); } catch { } this.s.destroy(); } this.end(); }
  end() { if (!this.open) return; this.open = false; if (this.onclose) this.onclose(); }
}

// ---------------- rooms ----------------
const rooms = new Map(); // code -> { host: Sock, clients: Map<cid, Sock>, next }
const CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => { for (;;) { let c = ''; for (let i = 0; i < 4; i++) c += CH[crypto.randomInt(CH.length)]; if (!rooms.has(c)) return c; } };
const J = o => JSON.stringify(o);

server.on('upgrade', (q, s) => {
  if (q.url !== '/ws' || (q.headers.upgrade || '').toLowerCase() !== 'websocket' || !q.headers['sec-websocket-key']) { s.destroy(); return; }
  const acc = crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  const ws = new Sock(s); let room = null, cid = 0, isHost = false;
  ws.onmsg = str => {
    let m; try { m = JSON.parse(str); } catch { return; }
    if (!room) {
      if (m.token) verify(m.token).then(uid => { ws.uid = uid; });
      if (m.t === 'host') { const code = newCode(); room = { code, host: ws, clients: new Map(), next: 1 }; rooms.set(code, room); isHost = true; ws.send(J({ t: 'room', code })); log('room ' + code + ' opened'); }
      else if (m.t === 'join') {
        const r = rooms.get(String(m.code || '').toUpperCase());
        if (!r) { ws.send(J({ t: 'err', msg: 'No game with code ' + String(m.code || '').toUpperCase().slice(0, 6) })); return; }
        if (r.clients.size >= 9) { ws.send(J({ t: 'err', msg: 'That game is full' })); return; }
        room = r; cid = r.next++; r.clients.set(cid, ws); r.host.send(J({ t: 'joined', cid })); ws.send(J({ t: 'ok', cid }));
      }
      return;
    }
    if (isHost) {
      if (m.t === 'match') { room.match = { at: Date.now(), mode: String(m.mode), map: String(m.map), done: false }; return; }
      if (m.t === 'result') { record(room, m.players).catch(e => log('stats not saved: ' + e.message)); return; }
      if (m.t === 'to') { const c = room.clients.get(m.cid); if (c) c.send(J({ t: 'm', from: 0, m: m.m })); }
      else if (m.t === 'all') { const s2 = J({ t: 'm', from: 0, m: m.m }); for (const c of room.clients.values()) c.send(s2); }
    } else if (m.t === 'up') room.host.send(J({ t: 'm', from: cid, m: m.m }));
  };
  ws.onclose = () => {
    if (!room) return;
    if (isHost) { for (const c of room.clients.values()) { c.send(J({ t: 'closed' })); c.kill(); } rooms.delete(room.code); log('room ' + room.code + ' closed'); }
    else { room.clients.delete(cid); room.host.send(J({ t: 'left', cid })); }
  };
});

// ---------------- accounts: who is playing, and saving online results ----------------
async function verify(token) {
  if (!accounts || typeof token !== 'string' || token.length > 4096) return null;
  try { const r = await fetch(SB.url + '/auth/v1/user', { headers: { apikey: SB.anon, authorization: 'Bearer ' + token } }); if (!r.ok) return null; const u = await r.json(); return typeof u.id === 'string' ? u.id : null; }
  catch { return null; }
}
const MODES = ['dm', 'tdm', 'lss', 'gun'], MAPS = ['ember', 'glacier', 'verdant'];
async function record(room, players) {
  const mt = room.match; if (!SB.service || !mt || mt.done || !Array.isArray(players)) return;
  const secs = (Date.now() - mt.at) / 1000; mt.done = true;
  if (secs < (+process.env.MIN_MATCH_SECONDS || 45) || secs > 1500 || !MODES.includes(mt.mode) || !MAPS.includes(mt.map)) return log('room ' + room.code + ': result ignored (' + Math.round(secs) + ' s)');
  const humans = players.filter(p => p && Number.isInteger(p.cid)); if (humans.length < 2) return; // only real matches between people count
  const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+v || 0))), cap = Math.ceil(secs / 2), seen = new Set(), rows = [];
  for (const p of humans.slice(0, 10)) {
    const sock = p.cid === 0 ? room.host : room.clients.get(p.cid), uid = sock && sock.uid; if (!uid || seen.has(uid)) continue; seen.add(uid);
    const shots = int(p.shots, 0, 20000);
    rows.push({ user_id: uid, online: true, mode: mt.mode, map: mt.map, kills: int(p.kills, 0, cap), deaths: int(p.deaths, 0, cap), damage: int(p.damage, 0, 100000), shots, hits: int(p.hits, 0, shots), headshots: int(p.headshots, 0, shots), best_streak: int(p.best_streak, 0, cap), won: !!p.won, place: p.place == null ? null : int(p.place, 1, 10), players: int(p.players, 1, 10), humans: humans.length });
  }
  if (!rows.length) return;
  const r = await fetch(SB.url + '/rest/v1/match_results', { method: 'POST', headers: { apikey: SB.service, authorization: 'Bearer ' + SB.service, 'content-type': 'application/json', prefer: 'return=minimal' }, body: JSON.stringify(rows) });
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 200));
  log('room ' + room.code + ': saved ' + rows.length + ' result(s)');
}

const log = s => console.log(new Date().toISOString().slice(11, 19), s);
server.listen(port, '0.0.0.0', () => {
  console.log('Deadshot server running' + (accounts ? ' with accounts' + (SB.service ? '' : ' (online stats off: no SUPABASE_SERVICE_ROLE_KEY)') : ' (accounts off)') + '.\n  On this computer:  http://localhost:' + port);
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log('  On your network:   http://' + a.address + ':' + port);
});
