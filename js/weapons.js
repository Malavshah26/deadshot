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
    tracer: '#ffffff', adsZoom: 1.0, adsSpread: 1, move: 1.1, hold: 12, muz: [31, -1], fore: [0, 1],
    snd: { f: 900, d: .1, v: .3, thump: 0 },
    art(g) { g.box(-8, -2.5, 3, 5, STEEL, 1); g.box(-5, -3, 11, 6, DARK, 2); g.box(-3, -3, 1, 6, POLY); g.box(1, -3, 1, 6, POLY); g.box(5, -6, 2.5, 12, STEEL, 1); g.poly([[7, -3], [26, -3], [32, 0], [7, 2.5]], '#c7ced8'); g.box(9, -1.6, 14, 1, '#8e98a8'); },
  },
  // ----- melee: fire to swing. reach/arc set the hit zone, cd the time between swings, windup the delay before the hit lands -----
  saber: {
    name: 'Ion Saber', kind: 'Energy blade', melee: true, dmg: 105, head: 1, rpm: 110, auto: true, mag: 1, reserve: 0, reload: 1,
    reach: 92, arc: 1.2, cd: .55, windup: .1, lunge: 230, swing: 1.5, slash: '#6ff2ff', push: 220,
    speed: 0, spread: 0, bloom: 0, bloomMax: 0, recover: 10, kick: 0, shake: 0, fall: [0, 1, 1],
    tracer: '#6ff2ff', adsZoom: 1.0, adsSpread: 1, move: 1.06, hold: 10, muz: [66, 0], fore: [-4, 1],
    snd: { f: 300, d: .2, v: .4, thump: 0, zap: true },
    art(g) { g.box(-9, -2.6, 4, 5.2, DARK, 1); g.box(-6, -3, 14, 6, '#cfd6df', 2); g.box(-3, -3.4, 2, 6.8, DARK); g.box(1, -3.4, 2, 6.8, DARK); g.box(7, -4.8, 5, 9.6, '#3a4256', 1); g.box(9, -3.4, 2, 6.8, '#1b1f2a'); g.glow(12, -2.4, 56, 4.8, '#6ff2ff'); g.glow(13, -1, 54, 2, '#eaffff'); },
  },
  cleaver: {
    name: 'Ironclad', kind: 'Greatsword', melee: true, dmg: 130, head: 1, rpm: 60, auto: true, mag: 1, reserve: 0, reload: 1,
    reach: 112, arc: 1.6, cd: .95, windup: .14, swing: 2.1, slash: '#ffc58a', push: 420, heavy: true,
    speed: 0, spread: 0, bloom: 0, bloomMax: 0, recover: 10, kick: 0, shake: 3, fall: [0, 1, 1],
    tracer: '#ffffff', adsZoom: 1.0, adsSpread: 1, move: .86, hold: 8, muz: [68, 0], fore: [-7, 1],
    snd: { f: 200, d: .2, v: .4, thump: 0 },
    art(g) { g.box(-13, -2.8, 5, 5.6, '#c9a46a', 2); g.box(-9, -2.4, 15, 4.8, '#4a3426', 1); g.box(-6, -2.8, 1.4, 5.6, '#2a1e16'); g.box(-1, -2.8, 1.4, 5.6, '#2a1e16'); g.box(5, -10, 5, 20, '#3b4456', 1); g.poly([[10, -7.5], [58, -8.5], [70, -2.5], [66, 5.5], [10, 6.5]], '#aeb8c6'); g.box(12, -6.2, 46, 2, '#e4eaf1'); g.box(14, 2.6, 42, 2, '#7d8797'); g.box(42, -3, 8, 4.5, '#1b1f2a', 1); g.box(16, -2.2, 12, 3.2, '#e8552f', 1); },
  },
  sledge: {
    name: 'Sledge', kind: 'War hammer', melee: true, dmg: 85, head: 1, rpm: 60, auto: true, mag: 1, reserve: 0, reload: 1,
    reach: 88, arc: 1.3, cd: .85, windup: .15, swing: 2.3, slash: '#f2c230', push: 520, smash: 130, smashDmg: 40, heavy: true,
    speed: 0, spread: 0, bloom: 0, bloomMax: 0, recover: 10, kick: 0, shake: 4, fall: [0, 1, 1],
    tracer: '#ffffff', adsZoom: 1.0, adsSpread: 1, move: .9, hold: 4, muz: [68, 0], fore: [-9, 1],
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
};
for (const id in WEAPONS) WEAPONS[id].id = id;
const LOOT = ['hornet', 'warden', 'breaker', 'longbow', 'goliath', 'comet', 'arclight', 'vandal', 'tempest', 'ranger', 'mauler', 'judge', 'ripper', 'viper', 'saber', 'cleaver', 'sledge', 'quarrel', 'buzz', 'swarm', 'nova', 'scorcher'];
// Gun Game: every kill moves you one step down this list; a knife kill on the last step wins
const GUN_LADDER = ['warden', 'vandal', 'goliath', 'hornet', 'breaker', 'tempest', 'mauler', 'arclight', 'ranger', 'ripper', 'longbow', 'viper', 'judge', 'kestrel', 'blade'];

// ----- bake each gun into a sprite (4x so it stays crisp when the camera zooms) -----
const GUN_SCALE = 4, GUN_OX = 44, GUN_OY = 30, GUN_W = 116, GUN_H = 62;
function bakeGuns() {
  for (const id in WEAPONS) {
    const w = WEAPONS[id], c = mkCanvas(GUN_W * GUN_SCALE, GUN_H * GUN_SCALE), x = c.getContext('2d');
    const gl = mkCanvas(c.width, c.height), y = gl.getContext('2d');
    for (const q of [x, y]) { q.scale(GUN_SCALE, GUN_SCALE); q.translate(GUN_OX, GUN_OY); q.lineJoin = 'round'; }
    const rr = (q, a, b, ww, h, r) => { q.beginPath(); q.roundRect ? q.roundRect(a, b, ww, h, r) : q.rect(a, b, ww, h); };
    const prims = [];
    const pen = {
      box(a, b, ww, h, col, r = 0) { prims.push({ p: () => rr(x, a, b, ww, h, r), col, hl: [a + .8, b + 1, ww - 1.6] }); },
      poly(pts, col) { prims.push({ p: () => { x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); }, col }); },
      glow(a, b, ww, h, col) { prims.push({ glow: [a, b, ww, h, col] }); },
    };
    w.art(pen);
    x.lineWidth = 2.6; x.strokeStyle = '#10131c';
    for (const p of prims) if (p.p) { p.p(); x.stroke(); }
    for (const p of prims) {
      if (p.glow) { const [a, b, ww, h, col] = p.glow; x.fillStyle = col; x.fillRect(a, b, ww, h); y.fillStyle = col; y.fillRect(a, b, ww, h); continue; }
      p.p(); x.fillStyle = p.col; x.fill();
      x.lineWidth = .7; x.strokeStyle = 'rgba(12,14,22,.75)'; x.stroke();
      if (p.hl) { x.fillStyle = 'rgba(255,255,255,.28)'; x.fillRect(p.hl[0], p.hl[1], p.hl[2], .9); }
    }
    x.globalCompositeOperation = 'source-atop';
    const gr = x.createLinearGradient(0, -20, 0, 18);
    gr.addColorStop(0, 'rgba(255,240,215,.25)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(5,8,20,.5)');
    x.fillStyle = gr; x.fillRect(-GUN_OX, -GUN_OY, GUN_W, GUN_H);
    w.sprite = c; w.glowSprite = gl;
    const sil = mkCanvas(c.width, c.height), z = sil.getContext('2d'); z.drawImage(c, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = '#fff'; z.fillRect(0, 0, c.width, c.height); w.sil = sil; // flat white, for the HUD
  }
}
function drawGun(ctx, w, s = 1) { ctx.drawImage(w.sprite, -GUN_OX * s, -GUN_OY * s, GUN_W * s, GUN_H * s); }
function drawSil(ctx, w, s = 1) { ctx.drawImage(w.sil, -GUN_OX * s, -GUN_OY * s, GUN_W * s, GUN_H * s); }

// ----- rarities (js/arsenal.js): Common is the plain gun; higher tiers are upgraded copies with a coloured finish -----
const TIER_GUNS = {};
function tierGun(id, t) {
  const base = WEAPONS[id]; t = t | 0;
  if (!base || t <= 0 || t >= ARS.TIERS.length || !ARS.GUNS.includes(id)) return base;
  const k = id + ':' + t; if (TIER_GUNS[k]) return TIER_GUNS[k];
  const B = ARS.BOOST[t], w = Object.create(base); // everything else (id, art, sounds) comes from the plain gun
  w.tier = t; w.dmg = base.dmg * B.dmg; w.mag = Math.round(base.mag * B.mag); w.reload = base.reload * B.reload; w.spread = base.spread * B.spread;
  if (base.reserve !== Infinity) w.reserve = Math.round(base.reserve * B.mag);
  let sp = null; Object.defineProperty(w, 'sprite', { get() { return sp || (base.sprite ? (sp = paintTier(base.sprite, t)) : undefined); } });
  return TIER_GUNS[k] = w;
}
// the plain sprite with the tier's colour worked into the finish; Epic and Legendary also glow
function paintTier(src, t) {
  const col = ARS.TIERS[t].color, c = mkCanvas(src.width, src.height), x = c.getContext('2d');
  if (t >= 3) { x.shadowColor = col; x.shadowBlur = t === 4 ? 26 : 16; x.drawImage(src, 0, 0); x.shadowBlur = 0; }
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.globalAlpha = [0, .2, .26, .32, .36][t]; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1;
  if (t >= 2) { // a bright sheen across the body
    const g = x.createLinearGradient(0, 0, c.width, c.height * .6);
    g.addColorStop(.25, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,' + (t === 4 ? .45 : .25) + ')'); g.addColorStop(.5, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  }
  return c;
}
function tierOf(w) { return (w && w.tier) | 0; }
