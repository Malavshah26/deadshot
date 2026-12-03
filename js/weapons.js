'use strict';
// ---------- weapons: numbers first, art second ----------
// spread/bloom/kick are degrees. speed px/s. reload/charge/spin seconds. fall = [full-damage range, min-damage range, min mult]
// art coordinates: (0,0) is the rear grip, +x is towards the target. `fore` = support hand, `muz` = muzzle.
const STEEL = '#59657a', DARK = '#2b3242', POLY = '#3b4456', SAND = '#c9a46a', BONE = '#d9d4c5', WOOD = '#8a5a3a';

const WEAPONS = {
  kestrel: {
    name: 'Kestrel', kind: 'Pistol', dmg: 18, head: 1.7, rpm: 400, auto: false, mag: 14, reserve: Infinity, reload: 1.05,
    speed: 2100, spread: 1.0, bloom: 1.3, bloomMax: 6, recover: 14, kick: 2.6, push: 20, shake: 1.6, fall: [420, 900, .6],
    tracer: '#ffd58a', adsZoom: 1.0, adsSpread: .5, move: 1.04, hold: 15, muz: [21, -5], fore: [2, 2],
    snd: { f: 900, d: .13, v: .5, thump: 130 },
    art(g) { g.poly([[-3, -1], [4, -1], [2, 11], [-5, 11]], DARK); g.box(-6, -9, 26, 8, STEEL, 2); g.box(6, -2, 5, 5, POLY, 1); g.box(16, -7, 5, 4, DARK, 1); g.glow(0, -6, 7, 1.6, '#ffb238'); },
  },
  hornet: {
    name: 'Hornet', kind: 'SMG', dmg: 11, head: 1.5, rpm: 920, auto: true, mag: 34, reserve: 136, reload: 1.45,
    speed: 2000, spread: 2.0, bloom: .55, bloomMax: 7, recover: 15, kick: .95, push: 9, shake: 1.3, fall: [300, 750, .5],
    tracer: '#ffe08a', adsZoom: 1.02, adsSpread: .6, move: 1.0, hold: 11, muz: [30, -5], fore: [17, 2],
    snd: { f: 1500, d: .09, v: .42, thump: 160 },
    art(g) { g.box(-18, -7, 12, 4, DARK, 1); g.box(-20, -8, 4, 11, DARK, 1); g.poly([[-3, -1], [3, -1], [1, 9], [-5, 9]], DARK); g.box(-8, -10, 30, 10, '#d08a2e', 2); g.box(-8, -4, 30, 4, POLY, 1); g.box(8, 0, 6, 16, DARK, 1); g.box(21, -8, 10, 5, STEEL, 1); g.box(14, -1, 8, 4, POLY, 1); g.glow(-4, -8, 8, 1.6, '#fff2b0'); },
  },
  warden: {
    name: 'Warden', kind: 'Assault rifle', dmg: 16, head: 1.6, rpm: 630, auto: true, mag: 30, reserve: 120, reload: 1.75,
    speed: 2500, spread: 1.1, bloom: .6, bloomMax: 6, recover: 13, kick: 1.35, push: 14, shake: 1.9, fall: [600, 1300, .65],
    tracer: '#ffc266', adsZoom: 1.15, adsSpread: .38, move: .96, hold: 10, muz: [43, -5], fore: [24, 1],
    snd: { f: 1050, d: .14, v: .55, thump: 110 },
    art(g) { g.poly([[-24, -9], [-7, -8], [-7, -2], [-16, 0], [-24, 4]], POLY); g.poly([[-3, -1], [4, -1], [1, 10], [-5, 10]], DARK); g.box(-8, -10, 28, 10, STEEL, 2); g.box(19, -9, 13, 8, POLY, 2); g.box(31, -7, 13, 4, DARK, 1); g.poly([[8, 0], [14, 0], [18, 13], [11, 14]], DARK); g.box(-3, -15, 16, 4, DARK, 1); g.box(-1, -12, 3, 3, DARK); g.box(8, -12, 3, 3, DARK); g.glow(10, -15, 3, 3, '#ff5a3c'); g.glow(21, -6, 8, 1.5, '#4fd6c4'); },
  },
  breaker: {
    name: 'Breaker', kind: 'Shotgun', dmg: 9.5, pellets: 9, head: 1.25, rpm: 78, auto: true, mag: 6, reserve: 24, reload: 2.1,
    speed: 1800, spread: 5.6, bloom: 1, bloomMax: 2, recover: 8, kick: 6.5, push: 34, shake: 6, fall: [210, 520, .28],
    tracer: '#ffb070', adsZoom: 1.0, adsSpread: .72, move: .97, hold: 9, muz: [40, -5], fore: [21, 1],
    snd: { f: 520, d: .26, v: .85, thump: 75 },
    art(g) { g.poly([[-25, -5], [-7, -9], [-6, -2], [-15, 1], [-25, 5]], WOOD); g.poly([[-4, -2], [3, -2], [0, 7], [-6, 6]], WOOD); g.box(-8, -10, 24, 9, STEEL, 2); g.box(15, -10, 26, 5, DARK, 1); g.box(15, -4, 20, 4, STEEL, 1); g.box(15, -5, 13, 7, WOOD, 2); g.box(-2, -8, 9, 3, '#e8552f', 1); },
  },
  longbow: {
    name: 'Longbow', kind: 'Sniper', dmg: 82, head: 1.9, rpm: 46, auto: false, mag: 5, reserve: 15, reload: 2.4,
    speed: 4200, spread: 2.6, bloom: 4, bloomMax: 6, recover: 7, kick: 7.5, push: 46, shake: 7, fall: [4000, 5000, 1],
    tracer: '#a8f0ff', big: true, adsZoom: 1.5, adsSpread: .02, move: .9, hold: 9, muz: [61, -5], fore: [27, 1],
    snd: { f: 700, d: .5, v: .95, thump: 60 },
    art(g) { g.poly([[-27, -10], [-7, -8], [-6, -1], [-14, 0], [-20, 5], [-27, 5]], '#5c6b4e'); g.poly([[-3, -1], [4, -1], [1, 10], [-5, 10]], DARK); g.box(-8, -10, 32, 9, '#5c6b4e', 2); g.box(23, -8, 30, 4, DARK, 1); g.box(51, -9.5, 10, 7, STEEL, 1); g.box(-4, -19, 25, 6, DARK, 2); g.box(17, -20.5, 7, 9, DARK, 2); g.box(-1, -13, 3, 4, DARK); g.box(12, -13, 3, 4, DARK); g.glow(22.5, -19, 2, 6, '#7fe9ff'); g.box(9, -1, 7, 8, DARK, 1); },
  },
  goliath: {
    name: 'Goliath', kind: 'Rotary gun', dmg: 12, head: 1.3, rpm: 960, auto: true, spin: .55, mag: 100, reserve: 100, reload: 3.4,
    speed: 2200, spread: 2.8, bloom: .12, bloomMax: 3, recover: 8, kick: .6, push: 12, shake: 2.1, fall: [500, 1100, .55],
    tracer: '#ff9d5c', adsZoom: 1.05, adsSpread: .7, move: .76, hold: 5, muz: [49, 1], fore: [13, -8], low: 7,
    snd: { f: 800, d: .12, v: .5, thump: 95 },
    art(g) { g.box(-14, -7, 32, 16, STEEL, 3); g.poly([[-5, 7], [3, 7], [1, 15], [-5, 15]], DARK); g.box(6, -12, 12, 4, DARK, 1); g.box(7, -11, 3, 6, DARK); g.box(17, -5, 6, 13, DARK, 1); g.box(22, -4, 27, 3.4, POLY, 1); g.box(22, 0, 27, 3.4, STEEL, 1); g.box(22, 4, 27, 3.4, POLY, 1); g.box(35, -5, 4, 13, DARK, 1); g.box(-10, 8, 14, 11, SAND, 2); g.glow(-8, -3, 12, 2, '#ff6b3c'); },
  },
  comet: {
    name: 'Comet', kind: 'Launcher', dmg: 95, head: 1, rpm: 70, auto: false, mag: 2, reserve: 6, reload: 2.2, rocket: true, radius: 150,
    speed: 980, spread: .5, bloom: 1, bloomMax: 2, recover: 8, kick: 5, push: 40, shake: 6, fall: [4000, 5000, 1],
    tracer: '#ffb05c', adsZoom: 1.12, adsSpread: .5, move: .88, hold: 4, muz: [38, -7], fore: [17, 0], low: -2,
    snd: { f: 380, d: .4, v: .8, thump: 60 },
    art(g) { g.box(-28, -14, 64, 13, '#7c4a45', 3); g.poly([[-28, -15], [-34, -19], [-34, 4], [-28, 0]], DARK); g.box(30, -16, 8, 17, DARK, 2); g.poly([[-4, -1], [4, -1], [1, 10], [-5, 10]], DARK); g.box(13, -1, 6, 8, DARK, 1); g.box(2, -21, 10, 6, DARK, 1); g.box(-20, -14, 5, 13, SAND); g.glow(9, -20, 3, 3, '#ff5a3c'); g.box(-8, -10, 22, 3, '#a8655c', 1); },
  },
  arclight: {
    name: 'Arclight', kind: 'Charge beam', dmg: 64, head: 1.5, rpm: 100, auto: true, charge: .5, beam: true, mag: 5, reserve: 15, reload: 2.0,
    speed: 0, spread: .15, bloom: .2, bloomMax: 1, recover: 8, kick: 4.2, push: 30, shake: 5, fall: [4000, 5000, 1],
    tracer: '#7df9e0', adsZoom: 1.25, adsSpread: .2, move: .93, hold: 8, muz: [47, -5], fore: [24, 2],
    snd: { f: 2200, d: .45, v: .7, thump: 70, zap: true },
    art(g) { g.poly([[-25, -11], [-7, -10], [-6, 0], [-25, 2]], BONE); g.poly([[-3, -1], [4, -1], [1, 10], [-5, 10]], DARK); g.box(-8, -12, 27, 13, BONE, 3); g.box(18, -12, 28, 4, POLY, 1); g.box(18, -3, 28, 4, POLY, 1); g.glow(-4, -8, 18, 5, '#4fd6c4'); g.glow(20, -7, 25, 2, '#7df9e0'); g.box(43, -13, 4, 6, DARK, 1); g.box(43, -4, 4, 6, DARK, 1); },
  },
  vandal: {
    name: 'Vandal', kind: 'Battle rifle', dmg: 24, head: 1.6, rpm: 460, auto: true, mag: 20, reserve: 100, reload: 2.0,
    speed: 2800, spread: 1.0, bloom: .9, bloomMax: 6, recover: 12, kick: 2.2, push: 18, shake: 2.6, fall: [800, 1600, .7],
    tracer: '#ffcf70', adsZoom: 1.2, adsSpread: .32, move: .94, hold: 10, muz: [49, -5], fore: [26, 1],
    snd: { f: 950, d: .17, v: .62, thump: 95 },
    art(g) { g.poly([[-25, -9], [-8, -8], [-8, -1], [-17, 1], [-25, 5]], SAND); g.poly([[-3, -1], [4, -1], [1, 10], [-5, 10]], DARK); g.box(-8, -11, 30, 11, DARK, 2); g.box(21, -10, 16, 9, SAND, 2); g.box(36, -7, 11, 4, STEEL, 1); g.box(45, -8, 4, 6, DARK, 1); g.poly([[7, 0], [14, 0], [16, 14], [9, 14]], SAND); g.box(0, -17, 13, 6, DARK, 2); g.box(2, -12, 3, 2, DARK); g.glow(11, -16, 1.5, 4, '#ff5a3c'); },
  },
  tempest: {
    name: 'Tempest', kind: 'Burst rifle', dmg: 19, head: 1.6, rpm: 230, auto: false, burst: 3, burstGap: .068, mag: 30, reserve: 120, reload: 1.9,
    speed: 2600, spread: .7, bloom: .5, bloomMax: 4, recover: 14, kick: 1.5, push: 12, shake: 1.8, fall: [650, 1400, .65],
    tracer: '#ffd27a', adsZoom: 1.15, adsSpread: .35, move: .97, hold: 10, muz: [40, -5], fore: [19, 1],
    snd: { f: 1150, d: .12, v: .52, thump: 115 },
    art(g) { g.box(-26, -10, 46, 12, '#4b5a70', 4); g.box(-28, -10, 3, 12, DARK, 1); g.poly([[-17, 2], [-10, 2], [-9, 14], [-16, 14]], DARK); g.poly([[-3, -1], [4, -1], [1, 10], [-5, 10]], DARK); g.box(-14, -14, 28, 3, DARK, 1); g.box(-4, -19, 12, 6, DARK, 2); g.glow(2, -18, 4, 2, '#4fd6c4'); g.box(20, -7, 16, 4, STEEL, 1); g.box(34, -8, 4, 6, DARK, 1); g.box(8, -5, 10, 3, '#3a475a', 1); },
  },
  ranger: {
    name: 'Ranger', kind: 'Marksman rifle', dmg: 40, head: 1.8, rpm: 220, auto: false, mag: 10, reserve: 40, reload: 2.0,
    speed: 3400, spread: .5, bloom: 2.2, bloomMax: 5, recover: 10, kick: 4, push: 26, shake: 3.6, fall: [1500, 2600, .8],
    tracer: '#d6f3ff', adsZoom: 1.32, adsSpread: .08, move: .93, hold: 9, muz: [55, -5], fore: [27, 1],
    snd: { f: 820, d: .3, v: .8, thump: 80 },
    art(g) { g.poly([[-27, -9], [-8, -8], [-7, -1], [-15, 0], [-22, 5], [-27, 5]], '#3f4a3a'); g.poly([[-3, -1], [4, -1], [1, 10], [-5, 10]], DARK); g.box(-8, -10, 30, 9, DARK, 2); g.box(21, -9, 20, 8, '#3f4a3a', 2); g.box(40, -7, 12, 3.5, STEEL, 1); g.box(50, -8, 5, 5.5, DARK, 1); g.box(6, -1, 7, 10, DARK, 1); g.box(-3, -18, 24, 5, DARK, 2); g.box(18, -19.5, 6, 8, DARK, 2); g.box(0, -13, 3, 3, DARK); g.box(12, -13, 3, 3, DARK); g.glow(21, -18.5, 2, 5, '#9fe8ff'); },
  },
  mauler: {
    name: 'Mauler', kind: 'Light machine gun', dmg: 15, head: 1.4, rpm: 700, auto: true, mag: 80, reserve: 160, reload: 3.6,
    speed: 2400, spread: 1.8, bloom: .35, bloomMax: 7, recover: 9, kick: 1.1, push: 12, shake: 2, fall: [600, 1300, .6],
    tracer: '#ffb35c', adsZoom: 1.1, adsSpread: .5, move: .84, hold: 8, muz: [52, -5], fore: [27, 2],
    snd: { f: 900, d: .15, v: .6, thump: 95 },
    art(g) { g.poly([[-27, -9], [-8, -9], [-8, 0], [-18, 2], [-27, 5]], DARK); g.poly([[-3, 0], [4, 0], [1, 11], [-5, 11]], DARK); g.box(-8, -12, 32, 13, '#4a5440', 2); g.box(2, -17, 16, 4, DARK, 1); g.box(4, -14, 2, 3, DARK); g.box(14, -14, 2, 3, DARK); g.box(23, -10, 18, 8, STEEL, 1); g.box(26, -8, 2, 3, DARK); g.box(31, -8, 2, 3, DARK); g.box(36, -8, 2, 3, DARK); g.box(40, -7, 12, 3.5, DARK, 1); g.box(1, 1, 17, 12, '#4a5440', 2); g.box(36, -2, 2, 12, DARK); g.box(40, -2, 2, 12, DARK); },
  },
  judge: {
    name: 'Judge', kind: 'Revolver', dmg: 46, head: 1.8, rpm: 130, auto: false, mag: 6, reserve: 36, reload: 2.2,
    speed: 2600, spread: .8, bloom: 3, bloomMax: 7, recover: 9, kick: 6, push: 30, shake: 4, fall: [500, 1100, .6],
    tracer: '#ffe3a8', adsZoom: 1.05, adsSpread: .4, move: 1.02, hold: 15, muz: [32, -6], fore: [2, 2],
    snd: { f: 600, d: .3, v: .85, thump: 70 },
    art(g) { g.poly([[-4, -2], [3, -2], [0, 10], [-7, 9]], WOOD); g.box(-5, -9, 14, 9, STEEL, 2); g.box(1, -10, 10, 9, '#7b8496', 3); g.box(3, -7, 6, 1, DARK); g.box(10, -9, 22, 5, STEEL, 1); g.box(10, -5, 14, 3, DARK, 1); g.box(-7, -12, 4, 4, DARK, 1); g.box(28, -11, 3, 2, DARK); },
  },
  ripper: {
    name: 'Ripper', kind: 'Double-barrel', dmg: 11, pellets: 10, head: 1.2, rpm: 210, auto: false, mag: 2, reserve: 20, reload: 1.8,
    speed: 1700, spread: 7.2, bloom: 1, bloomMax: 2, recover: 8, kick: 9, push: 48, shake: 8, fall: [160, 420, .25],
    tracer: '#ffa060', adsZoom: 1.0, adsSpread: .8, move: .99, hold: 9, muz: [41, -6], fore: [15, 1],
    snd: { f: 420, d: .34, v: .95, thump: 60 },
    art(g) { g.poly([[-26, -4], [-8, -8], [-7, -2], [-15, 2], [-26, 6]], WOOD); g.poly([[-4, -2], [3, -2], [0, 7], [-6, 6]], WOOD); g.box(-8, -9, 14, 9, STEEL, 2); g.box(5, -9, 35, 4, DARK, 1); g.box(5, -5, 35, 4, STEEL, 1); g.box(6, -2, 15, 4, WOOD, 2); g.box(38, -10, 2, 1.5, '#ffd23e'); g.box(-3, -11, 4, 3, DARK, 1); },
  },
  viper: {
    name: 'Viper', kind: 'Machine pistol', dmg: 12, head: 1.5, rpm: 1000, auto: true, mag: 24, reserve: 120, reload: 1.2,
    speed: 2000, spread: 2.4, bloom: .6, bloomMax: 8, recover: 15, kick: 1.0, push: 8, shake: 1.2, fall: [240, 620, .45],
    tracer: '#bff5ff', adsZoom: 1.0, adsSpread: .65, move: 1.04, hold: 14, muz: [24, -6], fore: [7, 3],
    snd: { f: 1700, d: .08, v: .38, thump: 170 },
    art(g) { g.box(-15, -6, 9, 3, DARK, 1); g.poly([[-3, -1], [4, -1], [2, 10], [-5, 10]], DARK); g.box(-6, -10, 22, 7, '#2f3a4c', 2); g.box(-6, -3, 20, 4, POLY, 1); g.box(15, -10, 8, 6, STEEL, 1); g.box(-4, 9, 5, 10, DARK, 1); g.box(6, 0, 5, 6, DARK, 1); g.glow(0, -8, 7, 1.4, '#7df9e0'); },
  },
  blade: {
    name: 'Combat knife', kind: 'Knife', melee: true, dmg: 120, head: 1, rpm: 110, auto: true, mag: 1, reserve: 0, reload: 1,
    speed: 0, spread: 0, bloom: 0, bloomMax: 0, recover: 10, kick: 0, push: 0, shake: 0, fall: [0, 1, 1],
    tracer: '#ffffff', adsZoom: 1.0, adsSpread: 1, move: 1.2, hold: 12, muz: [31, -1], fore: [0, 1], lunge: 170, slash: '#e8f2ff',
    snd: { f: 900, d: .1, v: .3, thump: 0 },
    art(g) { g.box(-8, -2.5, 3, 5, STEEL, 1); g.box(-5, -3, 11, 6, DARK, 2); g.box(-3, -3, 1, 6, POLY); g.box(1, -3, 1, 6, POLY); g.box(5, -6, 2.5, 12, STEEL, 1); g.poly([[7, -3], [26, -3], [32, 0], [7, 2.5]], '#c7ced8'); g.box(9, -1.6, 14, 1, '#8e98a8'); },
  },
  // ----- melee: fire to swing. reach/arc set the hit zone, cd the time between swings, windup the delay before the hit lands -----
  saber: {
    name: 'Ion Saber', kind: 'Energy blade', melee: true, dmg: 105, head: 1, rpm: 110, auto: true, mag: 1, reserve: 0, reload: 1,
    reach: 92, arc: 1.2, cd: .55, windup: .1, lunge: 230, swing: 1.5, slash: '#6ff2ff', push: 220,
    speed: 0, spread: 0, bloom: 0, bloomMax: 0, recover: 10, kick: 0, shake: 0, fall: [0, 1, 1],
    tracer: '#6ff2ff', adsZoom: 1.0, adsSpread: 1, move: 1.16, hold: 10, muz: [66, 0], fore: [-4, 1],
    snd: { f: 300, d: .2, v: .4, thump: 0, zap: true },
    art(g) { g.box(-9, -2.6, 4, 5.2, DARK, 1); g.box(-6, -3, 14, 6, '#cfd6df', 2); g.box(-3, -3.4, 2, 6.8, DARK); g.box(1, -3.4, 2, 6.8, DARK); g.box(7, -4.8, 5, 9.6, '#3a4256', 1); g.box(9, -3.4, 2, 6.8, '#1b1f2a'); g.glow(12, -2.4, 56, 4.8, '#6ff2ff'); g.glow(13, -1, 54, 2, '#eaffff'); },
  },
  cleaver: {
    name: 'Ironclad', kind: 'Greatsword', melee: true, dmg: 130, head: 1, rpm: 60, auto: true, mag: 1, reserve: 0, reload: 1,
    reach: 112, arc: 1.6, cd: .95, windup: .14, swing: 2.1, slash: '#ffc58a', push: 420, heavy: true, lunge: 190,
    speed: 0, spread: 0, bloom: 0, bloomMax: 0, recover: 10, kick: 0, shake: 3, fall: [0, 1, 1],
    tracer: '#ffffff', adsZoom: 1.0, adsSpread: 1, move: 1.0, hold: 8, muz: [68, 0], fore: [-7, 1],
    snd: { f: 200, d: .2, v: .4, thump: 0 },
    art(g) { g.box(-13, -2.8, 5, 5.6, '#c9a46a', 2); g.box(-9, -2.4, 15, 4.8, '#4a3426', 1); g.box(-6, -2.8, 1.4, 5.6, '#2a1e16'); g.box(-1, -2.8, 1.4, 5.6, '#2a1e16'); g.box(5, -10, 5, 20, '#3b4456', 1); g.poly([[10, -7.5], [58, -8.5], [70, -2.5], [66, 5.5], [10, 6.5]], '#aeb8c6'); g.box(12, -6.2, 46, 2, '#e4eaf1'); g.box(14, 2.6, 42, 2, '#7d8797'); g.box(42, -3, 8, 4.5, '#1b1f2a', 1); g.box(16, -2.2, 12, 3.2, '#e8552f', 1); },
  },
  sledge: {
    name: 'Sledge', kind: 'War hammer', melee: true, dmg: 85, head: 1, rpm: 60, auto: true, mag: 1, reserve: 0, reload: 1,
    reach: 88, arc: 1.3, cd: .85, windup: .15, swing: 2.3, slash: '#f2c230', push: 520, smash: 130, smashDmg: 40, heavy: true, lunge: 160,
    speed: 0, spread: 0, bloom: 0, bloomMax: 0, recover: 10, kick: 0, shake: 4, fall: [0, 1, 1],
    tracer: '#ffffff', adsZoom: 1.0, adsSpread: 1, move: 1.02, hold: 4, muz: [68, 0], fore: [-9, 1],
    snd: { f: 200, d: .2, v: .4, thump: 0 },
    art(g) { g.box(-15, -2.4, 66, 4.8, WOOD, 2); g.box(-11, -2.9, 3, 5.8, DARK); g.box(-5, -2.9, 3, 5.8, DARK); g.box(45, -4.5, 6, 9, STEEL, 1); g.box(50, -15, 20, 29, '#4a5263', 3); g.box(52, -13, 16, 4, '#6b7486', 1); g.box(50, -3, 20, 5, '#f2c230'); g.box(53, -3, 3, 5, '#1b1f2a'); g.box(59, -3, 3, 5, '#1b1f2a'); g.box(65, -3, 3, 5, '#1b1f2a'); },
  },
  // ----- odd projectiles: grav = bolt drop, bounce = ricochets, home = turn rate towards enemies, flame = short-lived fire -----
  quarrel: {
    name: 'Quarrel', kind: 'Crossbow', dmg: 92, head: 2, rpm: 70, auto: false, mag: 1, reserve: 20, reload: 1.15, grav: 700, bolt: true,
    speed: 1500, spread: .2, bloom: .5, bloomMax: 1, recover: 10, kick: 3, push: 18, shake: 2.4, fall: [2000, 3000, .9],
    tracer: '#efe3c4', adsZoom: 1.18, adsSpread: .3, move: .97, hold: 7, muz: [44, -10], fore: [20, 0],
    snd: { f: 260, d: .16, v: .55, thump: 90 },
    art(g) { g.poly([[-26, -4], [-8, -7], [-7, 1], [-18, 3], [-26, 6]], WOOD); g.poly([[-4, -1], [3, -1], [0, 8], [-6, 8]], DARK); g.box(-8, -7, 46, 6, '#5a4632', 2); g.box(-6, -9, 40, 2.4, STEEL, 1); g.poly([[30, -9], [36, -24], [39.5, -23], [35, -7]], '#3b4456'); g.poly([[30, -1], [36, 14], [39.5, 13], [35, -3]], '#3b4456'); g.box(36.6, -22, 1.2, 34, '#d9d4c5'); g.box(4, -11.5, 36, 2, '#efe3c4'); g.poly([[39, -13.4], [45, -10.5], [39, -7.6]], '#c7ced8'); g.box(10, -10.5, 4, 1.5, '#e8552f'); },
  },
  buzz: {
    name: 'Buzzsaw', kind: 'Disc launcher', dmg: 34, head: 1.3, rpm: 150, auto: false, mag: 6, reserve: 24, reload: 1.8, bounce: 3, disc: true,
    speed: 1050, spread: .6, bloom: 1.2, bloomMax: 3, recover: 9, kick: 2.6, push: 14, shake: 2.2, fall: [3000, 4000, 1],
    tracer: '#e6edf5', adsZoom: 1.05, adsSpread: .6, move: .96, hold: 8, muz: [40, -5], fore: [18, 1],
    snd: { f: 1300, d: .14, v: .45, thump: 110 },
    art(g) { const oct = (x, y, r) => [...Array(8)].map((_, i) => [x + Math.cos(i * Math.PI / 4 + .39) * r, y + Math.sin(i * Math.PI / 4 + .39) * r]); g.poly([[-24, -6], [-8, -9], [-7, 0], [-16, 2], [-24, 5]], POLY); g.poly([[-4, -1], [3, -1], [0, 8], [-6, 8]], DARK); g.box(-8, -10, 40, 11, '#c0563a', 3); g.box(30, -9, 10, 9, DARK, 2); g.box(32, -6, 9, 3, '#0d0f18'); g.poly(oct(10, -15, 9), '#cfd6df'); g.poly(oct(10, -15, 3.5), DARK); g.box(-6, -3, 34, 2, '#8a3a26'); g.glow(22, -8, 6, 2, '#ffe08a'); },
  },
  swarm: {
    name: 'Swarm', kind: 'Seeker SMG', dmg: 9, head: 1.2, rpm: 720, auto: true, mag: 40, reserve: 160, reload: 1.7, home: 4.5,
    speed: 950, spread: 3, bloom: .5, bloomMax: 6, recover: 14, kick: .8, push: 8, shake: 1.1, fall: [600, 1200, .7],
    tracer: '#ff6ad5', adsZoom: 1.02, adsSpread: .7, move: .99, hold: 11, muz: [38, -5], fore: [18, 2],
    snd: { f: 1900, d: .08, v: .36, thump: 140, zap: true },
    art(g) { g.poly([[-22, -5], [-8, -9], [-7, 0], [-22, 4]], '#3a2f4a'); g.poly([[-4, -1], [3, -1], [0, 9], [-6, 9]], DARK); g.box(-8, -10, 34, 10, '#5b4a78', 3); g.box(24, -8, 14, 5, DARK, 1); for (let i = 0; i < 5; i++) g.poly([[-3 + i * 6, -10], [.5 + i * 6, -18 - (i % 2) * 4], [4 + i * 6, -10]], '#ff6ad5'); g.glow(-4, -7, 26, 2, '#ff9ae6'); g.box(6, 0, 6, 9, DARK, 1); },
  },
  nova: {
    name: 'Nova', kind: 'Plasma cannon', dmg: 140, head: 1, rpm: 50, auto: false, mag: 2, reserve: 4, reload: 2.6, rocket: true, orb: true, radius: 220, zap: 150, zapDps: 45,
    speed: 560, spread: .4, bloom: 1, bloomMax: 2, recover: 8, kick: 6, push: 50, shake: 7, fall: [4000, 5000, 1],
    tracer: '#8cff6a', adsZoom: 1.1, adsSpread: .5, move: .84, hold: 4, muz: [46, -7], fore: [16, 1], low: -2,
    snd: { f: 160, d: .5, v: .85, thump: 45, zap: true },
    art(g) { g.poly([[-26, -10], [-10, -14], [-10, 4], [-26, 6]], '#2f3a2c'); g.poly([[-4, -1], [3, -1], [0, 9], [-6, 9]], DARK); g.box(-10, -18, 44, 21, '#46553f', 5); g.box(-6, -14, 22, 12, '#121a10', 3); g.glow(-4, -12, 18, 8, '#8cff6a'); g.box(32, -21, 12, 27, '#2c3528', 3); g.glow(42, -15, 3, 15, '#bfff9e'); g.box(10, 3, 8, 7, DARK, 1); g.box(16, -22, 12, 4, '#6b7d60', 1); },
  },
  scorcher: {
    name: 'Scorcher', kind: 'Flamethrower', dmg: 4.2, pellets: 2, head: 1, rpm: 900, auto: true, mag: 80, reserve: 160, reload: 2.2, flame: true, reach: 340, drag: 1.4,
    speed: 640, spread: 4.5, bloom: .1, bloomMax: 1, recover: 12, kick: .3, push: 6, shake: .6, fall: [200, 340, .5],
    tracer: '#ffa040', adsZoom: 1.0, adsSpread: .9, move: .95, hold: 9, muz: [45, -6], fore: [20, 1],
    snd: { f: 140, d: .07, v: .28, thump: 0 },
    art(g) { g.poly([[-24, -5], [-8, -8], [-7, 0], [-24, 4]], DARK); g.poly([[-4, -1], [3, -1], [0, 8], [-6, 8]], DARK); g.box(-14, 2, 30, 9, '#c23a2a', 4); g.box(-12, 4, 26, 2, '#e8735f'); g.box(-8, -9, 30, 9, STEEL, 2); g.box(22, -8, 18, 5, DARK, 1); g.box(38, -10, 6, 9, '#3b4456', 2); g.glow(43, -7, 3, 3, '#4fb6ff'); g.box(4, -11, 8, 3, '#f2c230', 1); },
  },
  // ----- newer weapons -----
  katana: {
    name: 'Katana', kind: 'Samurai sword', melee: true, dmg: 95, head: 1, rpm: 150, auto: true, mag: 1, reserve: 0, reload: 1,
    reach: 98, arc: 1.25, cd: .38, windup: .06, lunge: 240, swing: 1.7, slash: '#ff4d6d', push: 200,
    speed: 0, spread: 0, bloom: 0, bloomMax: 0, recover: 10, kick: 0, shake: 1, fall: [0, 1, 1],
    tracer: '#ff4d6d', adsZoom: 1.0, adsSpread: 1, move: 1.18, hold: 10, muz: [64, 0], fore: [-4, 1],
    snd: { f: 260, d: .16, v: .4, thump: 0 },
    art(g) { g.box(-13, -2.4, 4, 4.8, '#c9a46a', 1); g.box(-10, -2.7, 18, 5.4, '#2a2230', 2); for (let i = 0; i < 4; i++) g.poly([[-8 + i * 4, -2.7], [-6 + i * 4, 0], [-8 + i * 4, 2.7], [-10 + i * 4, 0]], '#b33a4a'); g.box(8, -6.5, 3.6, 13, '#c9a46a', 1.6); g.poly([[11.6, -2.6], [50, -3.6], [65, -1.4], [62, 1.8], [11.6, 2.4]], '#dfe6ee'); g.box(13, -3, 46, 1.2, '#ffffff'); g.box(13, .6, 44, 1, '#9aa4b4'); g.glow(14, -2.4, 48, 3, '#ff4d6d'); },
  },
  scythe: {
    name: 'Reaper', kind: 'War scythe', melee: true, dmg: 115, head: 1, rpm: 60, auto: true, mag: 1, reserve: 0, reload: 1,
    reach: 128, arc: 1.9, cd: .9, windup: .16, swing: 2.4, slash: '#b06bff', push: 380, heavy: true, lunge: 170,
    speed: 0, spread: 0, bloom: 0, bloomMax: 0, recover: 10, kick: 0, shake: 3, fall: [0, 1, 1],
    tracer: '#b06bff', adsZoom: 1.0, adsSpread: 1, move: 1.0, hold: 4, muz: [74, 0], fore: [-12, 1],
    snd: { f: 220, d: .22, v: .4, thump: 0, zap: true },
    art(g) { g.box(-22, -2.2, 86, 4.4, '#4a3426', 2); g.box(-14, -2.7, 8, 5.4, '#2a1e16', 1); g.box(6, -2.7, 8, 5.4, '#2a1e16', 1); g.box(58, -5, 8, 10, '#3b4456', 1.5); g.poly([[62, -4], [67, -13], [61, -23], [45, -29], [26, -27], [41, -20], [53, -14], [58, -6]], '#c8ccd8'); g.poly([[44, -27], [28, -26.5], [41, -21.5], [52, -16]], '#f2f4fa'); g.glow(28, -28, 34, 4, '#b06bff'); },
  },
  thunder: {
    name: 'Thunderbolt', kind: 'Anti-materiel rifle', dmg: 115, head: 1.6, rpm: 34, auto: false, mag: 4, reserve: 12, reload: 2.8,
    speed: 5000, spread: 3, bloom: 5, bloomMax: 7, recover: 6, kick: 10, push: 70, shake: 9, fall: [5000, 6000, 1],
    tracer: '#ffe36a', big: true, adsZoom: 1.6, adsSpread: .01, move: .86, hold: 8, muz: [67, -5], fore: [30, 1],
    snd: { f: 520, d: .6, v: 1, thump: 45 },
    art(g) { g.poly([[-28, -10], [-8, -9], [-7, -1], [-16, 1], [-22, 6], [-28, 6]], '#3a3f48'); g.poly([[-3, -1], [4, -1], [1, 10], [-5, 10]], DARK); g.box(-8, -11, 34, 11, '#5a6270', 2); g.box(25, -8, 34, 5, DARK, 1); g.box(57, -10.5, 10, 9, STEEL, 1.5); g.box(59, -10, 2, 8, '#0d0f18'); g.box(63, -10, 2, 8, '#0d0f18'); g.box(-4, -21, 30, 7, DARK, 2.5); g.box(22, -22.5, 8, 10, DARK, 2); g.glow(27, -21, 2, 7, '#ffe36a'); g.box(0, -14, 3, 4, DARK); g.box(15, -14, 3, 4, DARK); g.box(8, 0, 8, 10, DARK, 1); g.poly([[44, -4], [46, -4], [52, 10], [50, 10]], DARK); g.poly([[44, -4], [46, -4], [40, 10], [38, 10]], DARK); g.box(-6, -8, 10, 3, '#ffe36a', 1); },
  },
  striker: {
    name: 'Striker', kind: 'Carbine', dmg: 14, head: 1.6, rpm: 780, auto: true, mag: 32, reserve: 128, reload: 1.5,
    speed: 2600, spread: 1.3, bloom: .5, bloomMax: 6, recover: 15, kick: 1.1, push: 11, shake: 1.6, fall: [500, 1100, .6],
    tracer: '#9ff0ff', adsZoom: 1.12, adsSpread: .4, move: 1.0, hold: 11, muz: [40, -5], fore: [21, 1],
    snd: { f: 1200, d: .11, v: .48, thump: 130 },
    art(g) { g.box(-20, -7, 13, 4, DARK, 1); g.box(-21, -8, 4, 11, DARK, 1); g.poly([[-3, -1], [3, -1], [1, 9], [-5, 9]], DARK); g.box(-8, -10, 30, 10, '#2f8f8a', 2); g.box(-8, -4, 30, 4, POLY, 1); g.box(21, -9, 12, 7, '#24363f', 1.5); g.box(32, -7, 8, 4, STEEL, 1); g.poly([[7, 0], [13, 0], [15, 13], [9, 13]], DARK); g.box(0, -14, 10, 4, DARK, 1); g.glow(4, -13, 3, 2, '#9ff0ff'); g.glow(-4, -8, 10, 1.5, '#9ff0ff'); },
  },
  thumper: {
    name: 'Thumper', kind: 'Grenade launcher', dmg: 72, head: 1, rpm: 90, auto: false, mag: 4, reserve: 16, reload: 2.4, rocket: true, lob: true, grav: 900, radius: 125,
    speed: 980, spread: 1, bloom: 1, bloomMax: 2, recover: 8, kick: 4, push: 30, shake: 4, fall: [4000, 5000, 1],
    tracer: '#ffcf5c', adsZoom: 1.05, adsSpread: .5, move: .92, hold: 6, muz: [39, -6], fore: [16, 1], low: -1,
    snd: { f: 300, d: .25, v: .7, thump: 70 },
    art(g) { const oct = (x, y, r) => [...Array(8)].map((_, i) => [x + Math.cos(i * Math.PI / 4 + .39) * r, y + Math.sin(i * Math.PI / 4 + .39) * r]); g.poly([[-24, -6], [-8, -9], [-7, 0], [-24, 4]], POLY); g.poly([[-4, -1], [3, -1], [0, 9], [-6, 9]], DARK); g.box(-8, -11, 22, 12, '#7a5a2e', 3); g.poly(oct(8, 3, 8.5), '#4a5263'); g.box(12, -12, 24, 10, '#5a4a30', 3); g.box(33, -13, 6, 12, DARK, 2); g.box(14, -9, 18, 2, '#c9a46a'); g.box(0, -16, 8, 4, DARK, 1); g.glow(3, -15, 2, 2, '#ffcf5c'); },
  },
  hailstorm: {
    name: 'Hailstorm', kind: 'Auto shotgun', dmg: 8, pellets: 7, head: 1.2, rpm: 240, auto: true, mag: 12, reserve: 36, reload: 2.4,
    speed: 1800, spread: 5, bloom: 1.5, bloomMax: 4, recover: 9, kick: 4, push: 22, shake: 4, fall: [200, 480, .3],
    tracer: '#ffb070', adsZoom: 1.0, adsSpread: .75, move: .95, hold: 8, muz: [43, -5], fore: [22, 1],
    snd: { f: 560, d: .2, v: .75, thump: 80 },
    art(g) { const oct = (x, y, r) => [...Array(8)].map((_, i) => [x + Math.cos(i * Math.PI / 4 + .39) * r, y + Math.sin(i * Math.PI / 4 + .39) * r]); g.poly([[-25, -6], [-8, -9], [-7, -1], [-15, 1], [-25, 5]], DARK); g.poly([[-4, -1], [3, -1], [0, 8], [-6, 8]], DARK); g.box(-8, -11, 26, 11, '#8c3b2e', 2); g.box(17, -10, 24, 5, DARK, 1); g.box(17, -4, 20, 4, STEEL, 1); g.poly(oct(6, 5, 7.5), '#2b3242'); g.box(39, -11, 4, 7, STEEL, 1); g.box(-4, -14, 12, 3, DARK, 1); g.box(-6, -8, 8, 2.5, '#ffb070', 1); },
  },
};
for (const id in WEAPONS) WEAPONS[id].id = id;
const LOOT = ['hornet', 'warden', 'breaker', 'longbow', 'goliath', 'comet', 'arclight', 'vandal', 'tempest', 'ranger', 'mauler', 'judge', 'ripper', 'viper', 'saber', 'cleaver', 'sledge', 'quarrel', 'buzz', 'swarm', 'nova', 'scorcher', 'katana', 'scythe', 'thunder', 'striker', 'thumper', 'hailstorm'];
// Gun Game: every kill moves you one step down this list; a knife kill on the last step wins
const GUN_LADDER = ['warden', 'striker', 'vandal', 'goliath', 'hornet', 'breaker', 'hailstorm', 'tempest', 'mauler', 'arclight', 'ranger', 'ripper', 'longbow', 'viper', 'judge', 'kestrel', 'blade'];

// ----- extra detail per gun: rails, vents, bolts, stripes. Coordinates are the same as in each gun's art -----
const GUN_DETAIL = {
  kestrel(g) { g.vent(-3, -8.2, 7, 5, 4, true); g.box(-5, -11, 3, 2, DARK); g.box(17, -11, 2.4, 2, DARK); g.box(5, -8, 6, 2.6, '#1b1f2a', 1); g.bolt(9, -3.5); },
  hornet(g) { g.rail(-6, -12.5, 22); g.vent(10, -8, 10, 3.6, 4, true); g.vent(9, 2, 4, 12, 4); g.bolt(-5, -6); g.bolt(19, -6); g.stripe(-7, -4, 6, 4); },
  warden(g) { g.vent(20.5, -7.6, 10, 3, 4, true); g.box(2, -8.6, 7, 3, '#1b1f2a', 1); g.vent(9.5, 2, 6, 9, 3); g.bolt(-5, -5); g.bolt(16, -5); g.box(-20, -6, 8, 2, 'rgba(0,0,0,.25)'); },
  breaker(g) { for (let i = 0; i < 3; i++) g.box(-7 + i * 3.6, -4.4, 2.6, 4.6, '#e8552f', .8); g.box(39, -12, 2, 2, '#ffd23e'); g.bolt(12, -6); g.vent(17, -9, 18, 3, 6, true); },
  longbow(g) { g.vent(25, -7.6, 22, 2.6, 7, true); g.circle(4, -1.5, 2.6, STEEL); g.box(4, -2.6, 7, 2, STEEL, 1); g.box(30, -3, 16, 2, DARK, 1); g.bolt(-4, -5); g.bolt(17, -5); g.circle(-1, -16, 1.6, '#7fe9ff'); },
  goliath(g) { g.box(28, -6, 2.4, 15, DARK, .8); g.box(44, -6, 2.4, 15, DARK, .8); g.bolt(-11, 4); g.bolt(14, 4); for (let i = 0; i < 4; i++) g.box(-8 + i * 3.2, 4.5, 2, 4, '#e8c060', .6); g.vent(-6, -6, 14, 3, 5, true); },
  comet(g) { g.stripe(22, -13.6, 8, 12.4); g.bolt(-24, -8); g.bolt(-12, -4); g.vent(-6, -13, 16, 3, 6, true); g.circle(33.5, -7.5, 2.2, '#0d0f18'); },
  arclight(g) { for (let i = 0; i < 4; i++) g.box(21 + i * 6, -13.5, 2.2, 15, DARK, .8); g.bolt(-4, -3); g.bolt(12, -3); g.vent(-22, -8, 10, 3, 3, true); },
  vandal(g) { g.vent(23, -8, 11, 3, 4, true); g.bolt(-5, -5); g.bolt(17, -5); g.box(3, -9, 7, 2.6, '#1b1f2a', 1); g.vent(10, 3, 4, 9, 3); g.stripe(-22, -5, 6, 4); },
  tempest(g) { g.vent(-22, -7, 14, 4, 5, true); g.bolt(-2, -3); g.bolt(14, -8); g.rail(-12, -15.5, 22); g.box(21, -9, 3, 7, DARK, .8); },
  ranger(g) { g.vent(23, -8, 14, 3, 5, true); g.box(4, -9, 6, 2.6, '#1b1f2a', 1); g.bolt(-4, -5); g.bolt(15, -5); g.circle(-1, -15.5, 1.5, '#9fe8ff'); g.vent(7, 1, 5, 7, 3); },
  mauler(g) { g.vent(3, 3, 13, 8, 4); g.bolt(-5, -7); g.bolt(20, -7); g.box(-24, -6, 10, 2, 'rgba(0,0,0,.25)'); g.rail(2, -19, 16); },
  judge(g) { g.box(-6, -14, 3, 4, DARK, 1); g.circle(6, -5.5, 1.4, DARK); g.bolt(-2, -5); g.box(28, -11, 3, 2.2, '#ffd23e'); },
  ripper(g) { g.box(24, -9.6, 2.2, 8.4, '#c9a46a', .6); g.box(32, -9.6, 2.2, 8.4, '#c9a46a', .6); g.bolt(-3, -5); g.box(-1, -1, 2, 4, '#ffd23e'); g.vent(-22, -3, 10, 2, 4, true); },
  viper(g) { g.vent(-3, -9, 14, 3, 5, true); g.bolt(-4, -2); g.bolt(12, -2); g.vent(-3, 10, 3, 8, 3); },
  blade(g) { for (let i = 0; i < 4; i++) g.poly([[10 + i * 3.6, -3], [11.8 + i * 3.6, -4.8], [13.6 + i * 3.6, -3]], '#aab3c0'); g.bolt(-3.5, 0); },
  saber(g) { g.box(-1, -3.8, 1.6, 7.6, '#ffd23e'); g.box(4, -3.8, 1.6, 7.6, '#ffd23e'); g.circle(9.5, 0, 1.6, '#6ff2ff'); },
  cleaver(g) { g.bolt(7.5, -7); g.bolt(7.5, 7); g.box(-12, -1, 3, 2, '#ffd23e'); g.box(30, -3, 10, 1.4, 'rgba(255,255,255,.5)'); },
  sledge(g) { g.bolt(54, -10); g.bolt(66, -10); g.bolt(54, 9); g.bolt(66, 9); g.stripe(51, 4, 18, 6); g.box(-2, -2.9, 3, 5.8, DARK); },
  quarrel(g) { g.vent(0, -6, 20, 3, 6, true); g.bolt(-4, -4); g.bolt(24, -4); g.box(18, -11.8, 3, 3, '#e8552f'); },
  buzz(g) { g.vent(-4, -8, 18, 3, 5, true); g.bolt(26, -5); g.circle(10, -15, 1.4, '#ffd23e'); g.stripe(-7, -4.5, 7, 4); },
  swarm(g) { g.vent(-4, -4, 20, 3, 6, true); g.bolt(-6, -8); g.bolt(22, -8); g.rail(-4, -12, 22); },
  nova(g) { g.bolt(-8, -16); g.bolt(30, -16); g.bolt(-8, 1); g.vent(18, -16, 12, 12, 4); g.stripe(33, 2, 10, 3); },
  katana(g) { g.box(-1, -3, 1.4, 6, '#ffd23e'); g.circle(9.8, 0, 1.4, '#ff4d6d'); },
  scythe(g) { g.bolt(62, 0); g.box(-2, -2.7, 2, 5.4, '#c9a46a'); g.box(30, -26, 12, 1.2, 'rgba(255,255,255,.5)'); },
  thunder(g) { g.vent(28, -7.6, 26, 2.6, 8, true); g.bolt(-4, -5); g.bolt(20, -5); g.rail(-2, -17, 22); g.stripe(-26, -1, 8, 5); },
  striker(g) { g.vent(22, -7.6, 9, 3, 3, true); g.bolt(-5, -6); g.bolt(18, -6); g.stripe(-7, -4, 6, 4); g.rail(-6, -12.5, 22); },
  thumper(g) { g.bolt(-6, -7); g.bolt(10, -7); g.circle(8, 3, 2.4, '#151826'); g.stripe(33.5, -12, 5, 10); },
  hailstorm(g) { g.vent(18, -9, 20, 3, 6, true); g.bolt(-5, -6); g.circle(6, 5, 2, '#151826'); g.stripe(-22, -4, 7, 4); },
  scorcher(g) { g.bolt(-11, 6.5); g.bolt(12, 6.5); g.vent(-6, -8, 22, 3, 7, true); g.stripe(-12, 8, 24, 2.4); g.box(42, -9, 2, 7, '#ffd23e'); },
};
// ----- bake each gun into a sprite (4x so it stays crisp when the camera zooms) -----
const GUN_SCALE = 4, GUN_OX = 44, GUN_OY = 30, GUN_W = 116, GUN_H = 62;
function bakeGuns() {
  for (const id in WEAPONS) {
    const w = WEAPONS[id], c = mkCanvas(GUN_W * GUN_SCALE, GUN_H * GUN_SCALE), x = c.getContext('2d');
    const gl = mkCanvas(c.width, c.height), y = gl.getContext('2d');
    for (const q of [x, y]) { q.scale(GUN_SCALE, GUN_SCALE); q.translate(GUN_OX, GUN_OY); q.lineJoin = 'round'; q.lineCap = 'round'; }
    const rr = (q, a, b, ww, h, r) => { q.beginPath(); q.roundRect ? q.roundRect(a, b, ww, h, r) : q.rect(a, b, ww, h); };
    const isHex = col => typeof col === 'string' && col[0] === '#' && col.length === 7;
    const shade = (col, top, bot) => { if (!isHex(col)) return col; const g = x.createLinearGradient(0, top, 0, bot); g.addColorStop(0, mix(col, '#ffffff', .22)); g.addColorStop(.45, col); g.addColorStop(1, mix(col, '#0b0d16', .32)); return g; };
    const prims = [], details = [];
    let into = prims;
    const pen = {
      box(a, b, ww, h, col, r = 0) { into.push({ p: () => rr(x, a, b, ww, h, r), col, top: b, bot: b + h, hl: ww > 3 && h > 2.5 ? [a + .8, b + .8, ww - 1.6] : null, bolts: into === prims && ww >= 18 && h >= 7 && isHex(col) && col !== '#c7ced8' ? [[a + 2.6, b + h / 2], [a + ww - 2.6, b + h / 2]] : null }); },
      poly(pts, col) { const ys = pts.map(q => q[1]); into.push({ p: () => { x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); }, col, top: Math.min(...ys), bot: Math.max(...ys) }); },
      glow(a, b, ww, h, col) { into.push({ glow: [a, b, ww, h, col] }); },
      // details: no thick outline
      circle(cx, cy, r, col) { details.push({ f: () => { x.fillStyle = '#10131c'; x.beginPath(); x.arc(cx, cy, r + .7, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.arc(cx - r * .3, cy - r * .35, r * .35, 0, TAU); x.fill(); } }); },
      bolt(cx, cy) { details.push({ f: () => { x.fillStyle = 'rgba(10,12,20,.7)'; x.beginPath(); x.arc(cx, cy, 1.25, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(cx - .3, cy - .35, .55, 0, TAU); x.fill(); } }); },
      vent(a, b, ww, h, n, horiz) { details.push({ f: () => { x.fillStyle = 'rgba(8,10,18,.62)'; for (let i = 0; i < n; i++) { if (horiz) { const sw = ww / n; x.fillRect(a + i * sw + sw * .2, b, sw * .5, h); } else { const sh = h / n; x.fillRect(a, b + i * sh + sh * .25, ww, sh * .45); } } x.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < n; i++) { if (horiz) { const sw = ww / n; x.fillRect(a + i * sw + sw * .7, b, sw * .12, h); } } } }); },
      rail(a, b, ww) { details.push({ f: () => { x.fillStyle = '#10131c'; x.fillRect(a - .4, b - .4, ww + .8, 3.2); x.fillStyle = '#3b4456'; x.fillRect(a, b, ww, 2.4); x.fillStyle = '#10131c'; for (let k = a + 1.2; k < a + ww - 1; k += 2.6) x.fillRect(k, b, 1.1, 1.4); } }); },
      stripe(a, b, ww, h) { details.push({ f: () => { x.save(); x.beginPath(); x.rect(a, b, ww, h); x.clip(); x.fillStyle = '#ffc93a'; x.fillRect(a, b, ww, h); x.fillStyle = '#14161f'; for (let k = a - h; k < a + ww + h; k += 4) { x.beginPath(); x.moveTo(k, b + h); x.lineTo(k + h, b); x.lineTo(k + h + 2, b); x.lineTo(k + 2, b + h); x.fill(); } x.restore(); } }); },
    };
    w.art(pen);
    if (GUN_DETAIL[id]) { into = []; GUN_DETAIL[id](pen); for (const q of into) details.push(q.glow ? { glow: q.glow } : { prim: q }); into = prims; }
    // 1: one chunky outline under everything
    x.lineWidth = 3.4; x.strokeStyle = '#10131c';
    for (const p of prims) if (p.p) { p.p(); x.stroke(); }
    // 2: shaded fills, top highlights, bolts
    for (const p of prims) {
      if (p.glow) { const [a, b, ww, h, col] = p.glow; x.fillStyle = col; x.fillRect(a, b, ww, h); y.fillStyle = col; y.fillRect(a, b, ww, h); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(a, b, ww, Math.min(h, .9)); continue; }
      p.p(); x.fillStyle = shade(p.col, p.top, p.bot); x.fill();
      x.lineWidth = .8; x.strokeStyle = 'rgba(12,14,22,.8)'; x.stroke();
      if (p.hl) { x.fillStyle = 'rgba(255,255,255,.34)'; x.fillRect(p.hl[0], p.hl[1], p.hl[2], .9); }
      if (p.bolts) for (const [bx, by] of p.bolts) { x.fillStyle = 'rgba(10,12,20,.55)'; x.beginPath(); x.arc(bx, by, 1.1, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.arc(bx - .3, by - .3, .45, 0, TAU); x.fill(); }
    }
    // 3: hand-placed details on top
    for (const d of details) {
      if (d.f) d.f();
      else if (d.glow) { const [a, b, ww, h, col] = d.glow; x.fillStyle = col; x.fillRect(a, b, ww, h); y.fillStyle = col; y.fillRect(a, b, ww, h); }
      else if (d.prim) { const p = d.prim; p.p(); x.lineWidth = 1.4; x.strokeStyle = '#10131c'; x.stroke(); x.fillStyle = shade(p.col, p.top, p.bot); x.fill(); }
    }
    // 4: a soft top light and a darker underside over the whole gun
    x.globalCompositeOperation = 'source-atop';
    const gr = x.createLinearGradient(0, -20, 0, 18);
    gr.addColorStop(0, 'rgba(255,240,215,.22)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(5,8,20,.42)');
    x.fillStyle = gr; x.fillRect(-GUN_OX, -GUN_OY, GUN_W, GUN_H);
    x.globalCompositeOperation = 'source-over';
    w.sprite = c; w.glowSprite = gl;
    const sil = mkCanvas(c.width, c.height), z = sil.getContext('2d'); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#fff'; z.fillRect(0, 0, c.width, c.height); w.sil = sil; // flat white, for the HUD
  }
}
function drawGun(ctx, w, s = 1) { ctx.drawImage(w.sprite, -GUN_OX * s, -GUN_OY * s, GUN_W * s, GUN_H * s); }
function drawSil(ctx, w, s = 1) { ctx.drawImage(w.sil, -GUN_OX * s, -GUN_OY * s, GUN_W * s, GUN_H * s); }

// ----- rarities (js/arsenal.js): every tier rebuilds the gun a little more -----
// Common: the plain gun. Uncommon: engraved trim and runes. Rare: crystal shards and glowing runes.
// Epic: filigree, a crystal cluster, an energy core, floating motes. Legendary: gold plating, a crystal crown,
// a crystal on the stock, a blazing core and shards orbiting the gun.
const TIER_FX = [null,
  { tint: .2, trim: 1, runes: 1 },
  { tint: .26, trim: 1, runes: 1, glowRunes: 1, crystals: 2 },
  { tint: .34, trim: 2, runes: 1, glowRunes: 1, crystals: 3, core: 1, filigree: 1, motes: 2 },
  { gold: 1, trim: 2, runes: 1, glowRunes: 1, crystals: 3, big: 1, core: 1, filigree: 1, stock: 1, motes: 4 }];
const TIER_GUNS = {};
function tierGun(id, t) {
  const base = WEAPONS[id]; t = t | 0;
  if (!base || t <= 0 || t >= ARS.TIERS.length || !ARS.GUNS.includes(id)) return base;
  const k = id + ':' + t; if (TIER_GUNS[k]) return TIER_GUNS[k];
  const B = ARS.BOOST[t], w = Object.create(base); // everything else (id, art, sounds) comes from the plain gun
  w.tier = t; w.dmg = base.dmg * B.dmg; w.mag = Math.round(base.mag * B.mag); w.reload = base.reload * B.reload; w.spread = base.spread * B.spread;
  if (base.reserve !== Infinity) w.reserve = Math.round(base.reserve * B.mag);
  let art = null; const make = () => art || (base.sprite ? (art = paintTier(base, t)) : null);
  Object.defineProperty(w, 'sprite', { get() { const a = make(); return a ? a.sprite : undefined; } });
  Object.defineProperty(w, 'glowSprite', { get() { const a = make(); return a ? a.glow : base.glowSprite; } });
  Object.defineProperty(w, 'tierShape', { get() { const a = make(); return a ? a.shape : null; } });
  return TIER_GUNS[k] = w;
}
// the silhouette's top and bottom edge in every column of a baked sprite
function gunShape(src) {
  if (src._shape) return src._shape;
  const W = src.width, H = src.height, d = src.getContext('2d').getImageData(0, 0, W, H).data, top = new Int16Array(W).fill(-1), bot = new Int16Array(W).fill(-1), rT = new Int16Array(W).fill(-1), rB = new Int16Array(W).fill(-1);
  let x0 = W, x1 = -1;
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 140) { top[x] = y; break; }
    if (top[x] < 0) continue; for (let y = H - 1; y >= 0; y--) if (d[(y * W + x) * 4 + 3] > 140) { bot[x] = y; break; }
    x0 = Math.min(x0, x); x1 = x;
    // the longest solid run in the column (so a scythe's blade and shaft are not one thick body)
    let best = 0, run = 0, st = 0; for (let y = top[x]; y <= bot[x] + 1; y++) { if (y <= bot[x] && d[(y * W + x) * 4 + 3] > 140) { if (!run) st = y; run++; } else { if (run > best) { best = run; rT[x] = st; rB[x] = st + run - 1; } run = 0; } }
  }
  return src._shape = { top, bot, rT, rB, x0, x1 };
}
// a crystal shard from (cx, cy) pointing at angle a
function crystal(x, cx, cy, len, wd, a, col, flat) {
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [cx + ca * u - sa * v, cy + sa * u + ca * v], S = GUN_SCALE;
  const pts = [P(0, -wd * .5), P(len * .68, -wd * .55), P(len, 0), P(len * .68, wd * .55), P(0, wd * .5)];
  const poly = q => { x.beginPath(); q.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); };
  poly(pts);
  if (flat) { x.fillStyle = col; x.fill(); return; }
  x.lineWidth = 1.3 * S; x.strokeStyle = '#10131c'; x.stroke();
  const g = x.createLinearGradient(...P(0, 0), ...P(len, 0)); g.addColorStop(0, mix(col, '#0b0d16', .25)); g.addColorStop(.55, mix(col, '#ffffff', .4)); g.addColorStop(1, '#ffffff'); x.fillStyle = g; x.fill();
  poly([P(0, 0), P(len * .68, -wd * .55), P(len, 0)]); x.fillStyle = 'rgba(255,255,255,.38)'; x.fill();
  x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = .5 * S; x.beginPath(); x.moveTo(...P(len * .1, 0)); x.lineTo(...P(len * .95, 0)); x.stroke();
}
function paintTier(base, t) {
  const src = base.sprite, F = TIER_FX[t], col = ARS.TIERS[t].color, S = GUN_SCALE, W = src.width, H = src.height, sh = gunShape(src);
  const c = mkCanvas(W, H), x = c.getContext('2d'), gl = mkCanvas(W, H), y = gl.getContext('2d');
  const L = sh.x1 - sh.x0, mid = k => (sh.rT[k] + sh.rB[k]) / 2, thick = k => sh.rT[k] < 0 ? 0 : sh.rB[k] - sh.rT[k];
  const colAt = f => clamp(Math.round(sh.x0 + L * f), sh.x0, sh.x1);
  // 1: recolour the finish (gold for Legendary), keeping the gun's own shading
  x.drawImage(src, 0, 0);
  const tint = mkCanvas(W, H), tx = tint.getContext('2d'); tx.drawImage(src, 0, 0); tx.globalCompositeOperation = 'color';
  tx.globalAlpha = F.gold ? .72 : F.tint; tx.fillStyle = F.gold ? '#f2b632' : col; tx.fillRect(0, 0, W, H);
  if (F.gold) { tx.globalCompositeOperation = 'soft-light'; tx.globalAlpha = .3; tx.fillStyle = '#fff1b8'; tx.fillRect(0, 0, W, H); }
  tx.globalCompositeOperation = 'destination-in'; tx.globalAlpha = 1; tx.drawImage(src, 0, 0); x.drawImage(tint, 0, 0);
  // 2: trim along the top (and bottom) edge, runes along the body, filigree swirls; all clipped to the gun
  const trimCol = F.gold ? '#fff0b0' : mix(col, '#ffffff', .35);
  x.globalCompositeOperation = 'source-atop';
  const edge = (arr, off) => { x.beginPath(); let on = false; for (let k = sh.x0 + 2 * S; k < sh.x1 - 2 * S; k += 2) { const v = arr[k]; if (v < 0) { on = false; continue; } const yy = v + off; if (on && Math.abs(arr[k] - arr[k - 2]) < 1.5 * S) x.lineTo(k, yy); else x.moveTo(k, yy); on = true; } x.stroke(); };
  x.lineWidth = .9 * S; x.strokeStyle = trimCol; edge(sh.top, 1.4 * S); if (F.trim > 1) { x.strokeStyle = rgba(trimCol, .8); edge(sh.bot, -1.4 * S); }
  const runes = []; for (let k = sh.x0 + 8 * S; k < sh.x1 - 10 * S; k += 11 * S) if (thick(k) > 7 * S) runes.push([k, mid(k)]);
  const rune = (q, cl, r) => { for (const [rx, ry] of runes) { q.strokeStyle = cl; q.lineWidth = .55 * S; q.beginPath(); q.moveTo(rx, ry - r); q.lineTo(rx + r * .8, ry); q.lineTo(rx, ry + r); q.lineTo(rx - r * .8, ry); q.closePath(); q.moveTo(rx - r * 1.4, ry); q.lineTo(rx + r * 1.4, ry); q.stroke(); } };
  if (F.runes) rune(x, F.glowRunes ? mix(col, '#ffffff', .55) : 'rgba(10,12,20,.55)', 1.6 * S);
  if (F.filigree) { x.strokeStyle = rgba(trimCol, .75); x.lineWidth = .6 * S; for (const f of [.3, .5, .7]) { const k = colAt(f); if (thick(k) < 5 * S) continue; const cy = mid(k); for (const d of [-1, 1]) { x.beginPath(); for (let a = 0; a < 4.2; a += .2) { const r = (.6 + a * .55) * S; x.lineTo(k + d * Math.cos(a) * r * 1.6, cy + Math.sin(a) * r); } x.stroke(); } } }
  // a sheen across the body
  const g = x.createLinearGradient(0, 0, W, H * .6); g.addColorStop(.25, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,' + (F.gold ? .42 : .14 + t * .05) + ')'); g.addColorStop(.5, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'source-over';
  // 3: the glow layer starts as the plain gun's emissive parts plus the runes
  y.drawImage(base.glowSprite, 0, 0);
  if (F.glowRunes) { y.globalAlpha = .9; rune(y, mix(col, '#ffffff', .3), 1.8 * S); y.globalAlpha = 1; }
  // 4: an energy core in the thickest part of the body
  let core = null;
  if (F.core) {
    let bk = colAt(.4); for (let k = colAt(.25); k < colAt(.6); k += 2) if (thick(k) > thick(bk)) bk = k;
    const r = Math.min(thick(bk) * .28, 4 * S), cy = mid(bk); core = [bk, cy, r];
    x.fillStyle = '#10131c'; x.beginPath(); x.arc(bk, cy, r + .9 * S, 0, TAU); x.fill();
    const rg = x.createRadialGradient(bk, cy, 0, bk, cy, r); rg.addColorStop(0, '#ffffff'); rg.addColorStop(.45, mix(col, '#ffffff', .5)); rg.addColorStop(1, col); x.fillStyle = rg; x.beginPath(); x.arc(bk, cy, r, 0, TAU); x.fill();
    x.strokeStyle = trimCol; x.lineWidth = .6 * S; x.beginPath(); x.arc(bk, cy, r + .4 * S, 0, TAU); x.stroke();
    y.globalAlpha = .55; y.fillStyle = col; y.beginPath(); y.arc(bk, cy, r * 1.15, 0, TAU); y.fill(); y.globalAlpha = .8; y.fillStyle = '#ffffff'; y.beginPath(); y.arc(bk, cy, r * .4, 0, TAU); y.fill(); y.globalAlpha = 1;
  }
  // 5: crystals on the highest point of the body (and on the stock for Legendary)
  if (F.crystals) {
    const big = F.big ? 1.45 : 1, cc = F.gold ? '#9fe8ff' : col, room = 10.5 * big * S; // the crystals must fit above the gun
    let hk = -1; for (let k = colAt(.22); k < colAt(.62); k += 2) if (sh.top[k] >= room && thick(k) > 4 * S && (hk < 0 || sh.top[k] < sh.top[hk])) hk = k;
    if (hk < 0) hk = colAt(.4);
    const by = sh.top[hk] + 1.6 * S;
    const set = [[0, 10 * big, 3.6 * big], [-.55, 6.5 * big, 2.8 * big], [.5, 6 * big, 2.6 * big]].slice(0, F.crystals);
    for (const q of [y, x]) for (let i = set.length - 1; i >= 0; i--) { const [da, l, wd] = set[i], a = -Math.PI / 2 - .32 + da; if (q === y) { y.globalAlpha = .75; crystalOn(y, hk + da * 4 * S, by, l * S * 1.08, wd * S * 1.3, a, cc, true); y.globalAlpha = 1; } else crystalOn(x, hk + da * 4 * S, by, l * S, wd * S, a, cc); }
    if (F.stock) { const k = sh.x0 + 6 * S, ty = sh.top[k] + 1.2 * S; if (sh.top[k] > 7 * S) { crystalOn(y, k, ty, 8 * S, 3.6 * S, -Math.PI * .78, cc, true); crystalOn(x, k, ty, 7 * S, 3 * S, -Math.PI * .78, cc); } }
  }
  return { sprite: c, glow: gl, shape: { cx: (sh.x0 + sh.x1) / 2 / S - GUN_OX, cy: (core ? core[1] : (mid(colAt(.4)))) / S - GUN_OY, rx: L / 2 / S * .78, top: (sh.top[colAt(.4)]) / S - GUN_OY } };
}
function crystalOn(ctx, cx, cy, len, wd, a, col, flat) { crystal(ctx, cx, cy, len, wd, a, col, flat); }
// Epic and Legendary: crystal motes orbiting the gun. Drawn in the gun's own frame, in the additive glow pass
function drawTierFx(c, w, time) {
  const t = tierOf(w), F = TIER_FX[t]; if (!F || !F.motes) return; const sh = w.tierShape; if (!sh) return;
  const col = ARS.TIERS[t].color, n = F.motes, a0 = c.globalAlpha;
  for (let i = 0; i < n; i++) {
    const a = time * (1.3 + i * .07) + i * TAU / n, x = sh.cx + Math.cos(a) * sh.rx, y = sh.cy - 4 + Math.sin(a) * 9 - 3, front = Math.sin(a) > 0, s = (F.gold ? 2.4 : 1.8) * (front ? 1.1 : .8);
    c.globalAlpha = a0 * (front ? .95 : .55); c.drawImage(glowSprite(col), x - s * 3, y - s * 3, s * 6, s * 6);
    c.save(); c.translate(x, y); c.rotate(a * 2); c.fillStyle = mix(col, '#ffffff', .6); c.beginPath(); c.moveTo(0, -s * 1.6); c.lineTo(s * .7, 0); c.lineTo(0, s * 1.6); c.lineTo(-s * .7, 0); c.closePath(); c.fill(); c.restore();
  }
  if (F.gold) { const k = (time * 2.2) % 1, sx = sh.cx + (k - .5) * sh.rx * 2; c.globalAlpha = a0 * Math.sin(k * Math.PI) * .9; c.drawImage(glowSprite('#fff4c0', 1), sx - 6, sh.top - 6, 12, 12); }
  c.globalAlpha = a0;
}
function tierOf(w) { return (w && w.tier) | 0; }
