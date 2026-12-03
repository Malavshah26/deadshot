'use strict';
// ---------- every sound is synthesised; there are no audio files ----------
const Sfx = {
  ctx: null, vol: 0.7, lx: 0, ly: 0, voices: 0,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = this.vol;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = .002; comp.release.value = .16;
    this.master.connect(comp); comp.connect(c.destination);
    const n = c.sampleRate * 2, b = this.noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    // short generated echo gives the shots some room
    const rl = (c.sampleRate * 1.1) | 0, ir = c.createBuffer(2, rl, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); for (let i = 0; i < rl; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2); }
    this.verb = c.createConvolver(); this.verb.buffer = ir;
    const vg = c.createGain(); vg.gain.value = .28; this.verb.connect(vg); vg.connect(this.master);
    // looping beds: jetpack and wind
    const loop = (type, f, q) => {
      const s = c.createBufferSource(); s.buffer = b; s.loop = true;
      const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.master); s.start();
      return { g: g.gain, f: fl.frequency };
    };
    this.jetBed = loop('bandpass', 420, .7); this.windBed = loop('lowpass', 260, .4); this.windBed.g.value = .035;
    this.spinBed = loop('bandpass', 900, 6);
  },
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; },
  beds(jet, spin, on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.jetBed.g.setTargetAtTime(on ? jet * .2 : 0, t, .05);
    this.jetBed.f.setTargetAtTime(340 + jet * 260, t, .08);
    this.spinBed.g.setTargetAtTime(on ? spin * .1 : 0, t, .05);
    this.spinBed.f.setTargetAtTime(400 + spin * 900, t, .05);
    this.windBed.g.setTargetAtTime(on ? .035 : 0, t, .3);
  },
  out(x, y, v, far = 1500) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.voices > 54) return null;
    let g = v, pan = 0, lp = 18000;
    if (x !== undefined && x !== null) {
      const dx = x - this.lx, d = Math.hypot(dx, y - this.ly);
      if (d > far) return null;
      const f = 1 - d / far; g *= f * f; pan = clamp(dx / 800, -.85, .85); lp = 900 + 17000 * f * f;
    }
    const gn = c.createGain(); gn.gain.value = g;
    const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; fl.connect(gn);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; gn.connect(p); p.connect(this.master); p.connect(this.verb); } else gn.connect(this.master);
    return fl;
  },
  hold(node, len) { this.voices++; node.onended = () => { this.voices--; }; node.stop(this.ctx.currentTime + len); },
  nz(o, f, d, v, type = 'lowpass', f2 = f * .3, q = .7) {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(fl); fl.connect(g); g.connect(o); s.start(t, Math.random()); this.hold(s, d + .02);
  },
  tone(o, f, f2, d, v, type = 'sine', delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, s = c.createOscillator(), g = c.createGain();
    s.type = type; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(g); g.connect(o); s.start(t); this.hold(s, delay + d + .02);
  },
  shot(w, x, y, mine) {
    const o = this.out(x, y, w.snd.v * (mine ? 1 : .8), 1900); if (!o) return;
    const s = w.snd, j = rand(.93, 1.07);
    this.nz(o, s.f * 5 * j, s.d * .35, .9, 'highpass', s.f * 3);      // crack
    this.nz(o, s.f * 2.2 * j, s.d, 1, 'lowpass', s.f * .25);          // body
    this.tone(o, s.thump * 2 * j, s.thump * .45, s.d * .9, .9);       // weight
    if (s.zap) { this.tone(o, 2600, 180, .35, .35, 'sawtooth'); this.tone(o, 1300, 90, .4, .3, 'square'); }
  },
  boom(x, y, k = 1) {
    const o = this.out(x, y, 1.1 * k, 2600); if (!o) return;
    this.nz(o, 2400, .12, .8, 'highpass', 900); this.nz(o, 1100, .9, 1.1, 'lowpass', 60); this.tone(o, 110, 24, .8, 1.2);
  },
  impact(x, y, metal) { const o = this.out(x, y, .16, 800); if (!o) return; if (metal) this.tone(o, rand(1800, 3200), 900, .08, .5, 'triangle'); this.nz(o, 2600, .06, .8, 'bandpass', 900); },
  hit(head) {
    const o = this.out(null, null, .5); if (!o) return;
    if (head) { this.tone(o, 1900, 1850, .16, .45, 'triangle'); this.tone(o, 2850, 2800, .2, .3, 'sine', .02); } else this.tone(o, 900, 620, .05, .5, 'square');
  },
  kill() { const o = this.out(null, null, .5); if (!o) return; this.tone(o, 520, 520, .09, .4, 'triangle'); this.tone(o, 780, 780, .1, .4, 'triangle', .08); this.tone(o, 1170, 1160, .2, .4, 'triangle', .16); },
  hurt() { const o = this.out(null, null, .6); if (!o) return; this.nz(o, 500, .12, .8); this.tone(o, 160, 70, .14, .7); },
  reload(x, y, stage) { const o = this.out(x, y, .3, 700); if (!o) return; this.nz(o, stage ? 3200 : 1900, .05, 1, 'bandpass', 1200, 3); this.tone(o, stage ? 420 : 260, 160, .05, .4, 'square'); },
  dry() { const o = this.out(null, null, .25); if (o) this.nz(o, 2600, .03, 1, 'bandpass', 2000, 4); },
  pickup(good) { const o = this.out(null, null, .35); if (!o) return; this.tone(o, good ? 520 : 380, good ? 900 : 560, .12, .5, 'triangle'); this.tone(o, good ? 900 : 560, good ? 1200 : 640, .12, .4, 'triangle', .07); },
  swap() { const o = this.out(null, null, .22); if (o) this.nz(o, 1400, .07, 1, 'bandpass', 2600, 2); },
  throwIt(x, y) { const o = this.out(x, y, .25, 700); if (o) this.nz(o, 600, .16, 1, 'bandpass', 1600, 1); },
  melee(x, y) { const o = this.out(x, y, .4, 700); if (o) this.nz(o, 900, .14, 1, 'bandpass', 2800, 1.2); },
  bounce(x, y) { const o = this.out(x, y, .2, 800); if (o) this.tone(o, 700, 420, .06, .6, 'triangle'); },
  charge(x, y, d) { const o = this.out(x, y, .3, 900); if (o) this.tone(o, 220, 1500, d, .35, 'sawtooth'); },
  land(v) { const o = this.out(null, null, clamp(v, 0, 1) * .4); if (o) { this.nz(o, 500, .09, 1); this.tone(o, 110, 50, .1, .6); } },
  step() { const o = this.out(null, null, .07); if (o) this.nz(o, rand(700, 1000), .05, 1); },
  tick() { const o = this.out(null, null, .25); if (o) this.tone(o, 880, 880, .06, .5, 'triangle'); },
  horn() { const o = this.out(null, null, .4); if (!o) return; this.tone(o, 220, 220, .5, .4, 'sawtooth'); this.tone(o, 330, 330, .5, .3, 'sawtooth'); this.tone(o, 440, 440, .7, .25, 'sawtooth', .1); },
  respawn() { const o = this.out(null, null, .3); if (o) { this.tone(o, 300, 1100, .3, .4, 'sine'); this.nz(o, 1200, .3, .3, 'bandpass', 4000, 2); } },
  ui() { const o = this.out(null, null, .18); if (o) this.tone(o, 640, 760, .05, .6, 'triangle'); },
  pad(x, y) { const o = this.out(x, y, .45, 1000); if (!o) return; this.tone(o, 180, 900, .22, .6, 'triangle'); this.tone(o, 360, 1500, .18, .3, 'sine', .03); this.nz(o, 900, .12, .6, 'bandpass', 2400, 1); },
  parry(x, y) { const o = this.out(x, y, .5, 1000); if (!o) return; this.tone(o, 2600, 2400, .18, .5, 'triangle'); this.tone(o, 3900, 3700, .12, .25, 'sine', .01); this.nz(o, 5000, .05, .8, 'highpass', 3000); },
  smack(x, y, heavy) { const o = this.out(x, y, heavy ? .75 : .55, 1000); if (!o) return; this.nz(o, heavy ? 900 : 1600, heavy ? .2 : .12, 1, 'lowpass', 120); this.tone(o, heavy ? 120 : 220, 50, heavy ? .22 : .12, .9); },
  rustle(x, y) { const o = this.out(x, y, .12, 600); if (o) this.nz(o, 3200, .18, .7, 'bandpass', 1800, .8); },
};
