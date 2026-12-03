'use strict';
// ---------- map layouts + art themes. Layouts are drawn with a small builder; see world.js ----------
const MAPS = {
  ember: {
    name: 'Ember Canyon', blurb: 'Floating mesas over a mined-out canyon. Long sightlines up top, tight tunnels below.', seed: 11,
    theme: {
      sky: [[0, '#1a1c48'], [.34, '#5a2f6e'], [.6, '#c9505c'], [.8, '#ff9a5a'], [1, '#ffd9a0']],
      sun: { x: .66, y: .6, r: 120, color: '#fff0c4', halo: '#ff9d52' }, stars: 70,
      layers: [
        { style: 'mesa', color: '#c4586a', foot: '#f29a6b', par: .05, amp: 230, base: 300, f: 5 },
        { style: 'tower', color: '#96456a', foot: '#d06f66', par: .1, amp: 200, base: 220, f: 7 },
        { style: 'mesa', color: '#6b3561', foot: '#a14f63', par: .17, amp: 200, base: 110, f: 7 },
      ],
      rock: ['#4a2a3d', '#6d3b45', '#93534b'], deep: '#160c1c', rim: '#e39a6a', under: '#2a1430', top: '#2f9a86', top2: '#7be0b4', tuft: ['#2a8577', '#3fb896', '#8fe6b8'], tuftH: 11, bush: ['#23806f', '#36b496', '#9af0c4'], bushFlower: '#ffb238',
      metal: ['#3c4256', '#2a2e40'], trim: '#ffb238', back: '#2c1730', ambient: [.88, .80, .86], lamp: '#ffb45c', motes: '#ffc98a', moteKind: 'ember',
      grade: [1.05, .99, .96], map: '#c9725f',
    },
    build(b) {
      b.ground([[0, 1160], [240, 1240], [520, 1470], [860, 1520], [1120, 1400], [1400, 1450], [1660, 1590], [1920, 1610]], true);
      b.sym(() => {
        b.poly([[0, 0], [120, 0], [70, 260], [130, 560], [60, 860], [110, 1200], [0, 1300]]);
        b.carve([[350, 1700], [700, 1745], [1100, 1650], [1500, 1765], [1930, 1785]], 142);
        b.carve([[350, 1700], [430, 1380]], 112); b.carve([[1100, 1650], [1120, 1360]], 104);
        b.island(620, 1080, 420, 130); b.island(1230, 1130, 280, 100); b.island(1150, 720, 400, 120); b.island(410, 660, 260, 100);
        b.plat(850, 1070, 1072); b.plat(1470, 1640, 1010); b.plat(880, 1010, 850); b.plat(570, 780, 860); b.plat(1440, 1660, 560);
        b.metal(660, 1440, 96, 96, 'crate'); b.metal(756, 1476, 64, 64, 'crate'); b.metal(1300, 1390, 70, 70, 'crate');
        b.metal(560, 1022, 60, 60, 'crate'); b.metal(1060, 584, 190, 18, 'stripe'); b.metal(1060, 600, 22, 40); b.metal(1228, 600, 22, 40); b.backRect(1066, 600, 178, 122);
      });
      b.carve([[1920, 1790], [1920, 1560]], 150);
      b.island(1920, 1200, 460, 120); b.island(1920, 430, 360, 110);
      b.metal(1735, 1030, 370, 24, 'stripe'); b.metal(1735, 1054, 24, 74); b.metal(2081, 1054, 24, 74); b.backRect(1740, 1040, 360, 170);
      b.plat(1800, 2040, 900); b.metal(1880, 360, 80, 72, 'crate');
      b.plat(1700, 1850, 1400); b.plat(1990, 2140, 1400); b.lamp(1920, 1062); b.lamp(1155, 610); b.lamp(2685, 610);
    },
  },
  glacier: {
    name: 'Glacier Rift', blurb: 'A hollow peak under the aurora. Hold the summit or ambush in the ice chambers.', seed: 47,
    theme: {
      sky: [[0, '#050b1f'], [.4, '#0c2747'], [.75, '#1d5a78'], [1, '#6fb7bf']],
      sun: { x: .3, y: .22, r: 56, color: '#eef7ff', halo: '#8fc4ff' }, stars: 220, aurora: true,
      layers: [
        { style: 'peak', color: '#3d7690', foot: '#69a7b4', par: .05, amp: 330, base: 290, f: 6, cap: '#d6f1f5' },
        { style: 'peak', color: '#22516e', foot: '#3c7c92', par: .1, amp: 290, base: 190, f: 8, cap: '#8fc9d6' },
        { style: 'peak', color: '#143450', foot: '#235773', par: .17, amp: 220, base: 110, f: 9, cap: '#4f8ba3' },
      ],
      rock: ['#1d3350', '#2d4e70', '#426d8c'], deep: '#060d1c', rim: '#8fd4ea', under: '#0d1d36', top: '#d9eef5', top2: '#ffffff', tuft: ['#e8f6fa', '#c5e4ef'], tuftH: 4, icicles: true, bush: ['#2a6d78', '#3f96a0', '#eefafd'],
      metal: ['#39475c', '#222c3d'], trim: '#59e0ff', back: '#0d1b30', ambient: [.76, .84, .95], lamp: '#ff9a4a', motes: '#ffffff', moteKind: 'snow',
      grade: [.96, 1.0, 1.06], map: '#6fa9c4',
    },
    build(b) {
      b.ground([[0, 980], [280, 1050], [560, 1340], [880, 1590], [1180, 1560], [1480, 1220], [1740, 920], [1920, 870]], true);
      b.sym(() => {
        b.poly([[0, 0], [90, 0], [130, 300], [60, 640], [120, 1010], [0, 1100]]);
        b.carve([[1290, 1560], [1620, 1500], [1930, 1540]], 180); b.carve([[1440, 1140], [1700, 1150], [1930, 1120]], 136);
        b.carve([[590, 1330], [330, 1370], [210, 1520], [430, 1660], [860, 1680], [1200, 1690], [1400, 1580]], 136);
        b.carve([[210, 1520], [230, 1000]], 112);
        b.island(1010, 1230, 300, 110); b.island(690, 830, 380, 120); b.island(1260, 580, 340, 110); b.island(330, 520, 260, 100);
        b.plat(900, 1060, 1000); b.plat(1180, 1300, 960); b.plat(440, 520, 1000); b.plat(1500, 1640, 720); b.plat(830, 960, 560); b.plat(1650, 1760, 1480);
        b.metal(620, 770, 70, 64, 'crate'); b.metal(1150, 1510, 80, 80, 'crate'); b.metal(1230, 520, 20, 64); b.metal(1230, 506, 130, 16, 'stripe');
      });
      b.hole(1920, 1500, 290, 165); b.carve([[1920, 1500], [1920, 800]], 136);
      b.island(1920, 470, 440, 120);
      b.plat(1850, 1990, 1330); b.plat(1852, 1988, 1060); b.plat(1850, 1990, 905); b.plat(1840, 2000, 680);
      b.metal(1880, 1580, 80, 60, 'crate'); b.lamp(1800, 1390); b.lamp(2040, 1390);
    },
  },
  verdant: {
    name: 'Verdant Works', blurb: 'A flooded botany plant swallowed by jungle. Rooftops, floors and close-quarters corridors.', seed: 83,
    theme: {
      sky: [[0, '#2f7f95'], [.4, '#79bfb4'], [.75, '#d8e6b4'], [1, '#fff1c2']],
      sun: { x: .5, y: .42, r: 90, color: '#fffbe0', halo: '#ffe9a0' }, stars: 0,
      layers: [
        { style: 'hill', color: '#86bda6', foot: '#b9d9b4', par: .05, amp: 230, base: 300, f: 5 },
        { style: 'tower', color: '#5a9a8c', foot: '#86b89c', par: .1, amp: 220, base: 210, f: 6 },
        { style: 'hill', color: '#33705f', foot: '#558e72', par: .17, amp: 190, base: 120, f: 9 },
      ],
      rock: ['#2b3a3b', '#40514a', '#5c6a55'], deep: '#0b1414', rim: '#b9c48a', under: '#14201f', top: '#5f9a3a', top2: '#b4dd5c', tuft: ['#4c8a34', '#73b343', '#b9e064'], tuftH: 15, vines: true, bush: ['#3f8a2c', '#66b83c', '#c2ea6a'], bushFlower: '#ff7aa8',
      metal: ['#c9c4ae', '#8d8f80'], trim: '#e8662f', back: '#1f332f', ambient: [.92, .93, .88], lamp: '#fff0a8', motes: '#f6ffc4', moteKind: 'pollen',
      grade: [1.02, 1.02, .97], map: '#6f9c78',
    },
    build(b) {
      b.ground([[0, 1300], [200, 1380], [420, 1560], [900, 1600], [1300, 1560], [1560, 1640], [1920, 1660]], true);
      b.sym(() => {
        b.poly([[0, 0], [70, 0], [100, 400], [50, 800], [90, 1400], [0, 1500]]);
        b.backRect(480, 1010, 760, 580); b.backRect(620, 700, 470, 320);
        b.metal(480, 1000, 300, 24, 'stripe'); b.metal(900, 1000, 340, 24, 'stripe');          // building A roof
        b.metal(480, 1290, 130, 22); b.metal(740, 1290, 500, 22);                               // first floor
        b.metal(480, 1024, 24, 120); b.metal(480, 1240, 24, 160); b.metal(1216, 1024, 24, 130); b.metal(1216, 1250, 24, 150);
        b.metal(620, 690, 190, 22, 'stripe'); b.metal(930, 690, 160, 22, 'stripe'); b.metal(620, 712, 22, 160); b.metal(1068, 712, 22, 150);
        b.plat(780, 900, 1006); b.plat(610, 740, 1296); b.plat(810, 930, 696); b.plat(700, 980, 860); b.plat(860, 1100, 1150); b.plat(560, 700, 1450); b.plat(960, 1140, 1440);
        b.metal(1100, 1226, 64, 64, 'crate'); b.metal(560, 1230, 60, 60, 'crate'); b.metal(780, 1500, 90, 110, 'crate');
        b.island(230, 900, 220, 90); b.island(360, 480, 280, 100); b.island(1420, 840, 260, 100); b.island(1400, 420, 300, 100);
        b.plat(1300, 1420, 1180); b.plat(1480, 1640, 1010); b.plat(1600, 1740, 620); b.plat(150, 320, 1200);
        b.carve([[900, 1740], [1300, 1760], [1920, 1790]], 132); b.carve([[900, 1740], [820, 1540]], 110); b.carve([[1300, 1760], [1370, 1520]], 110);
        b.lamp(700, 1034); b.lamp(1000, 1034); b.lamp(650, 1322); b.lamp(1050, 1322); b.lamp(760, 722);
      });
      b.metal(1790, 860, 260, 26, 'stripe'); b.metal(1790, 1180, 260, 24); b.backRect(1790, 860, 260, 800);
      b.metal(1790, 886, 24, 120); b.metal(2026, 886, 24, 120); b.metal(1790, 1420, 100, 22); b.metal(1950, 1420, 100, 22); b.plat(1890, 1950, 1426);
      b.island(1920, 520, 300, 110); b.lamp(1920, 896); b.lamp(1920, 1214);
    },
  },
  catacombs: {
    name: 'Catacombs', blurb: 'Torch-lit crypts under the old city. Narrow halls, tomb chambers, nowhere to hide from a blade.', seed: 131,
    theme: {
      tex: 'brick', mortar: '#120d0c', backTex: .6, cave: true, noRibs: true, torch: true, bones: true, webs: true, clouds: 0,
      sky: [[0, '#0b0809'], [1, '#1b1314']], sun: null, stars: 0,
      layers: [{ style: 'mesa', color: '#1f1718', foot: '#160f10', par: .05, amp: 120, base: 200, f: 5 }],
      rock: ['#3b302b', '#5a4a3f', '#75634f'], deep: '#0a0707', rim: '#c9a57a', under: '#1a1110', top: '#7a6a58', top2: '#a8967c', tuft: ['#6d6250', '#8f846c', '#bfb39a'], tuftH: 4, bush: ['#3a4a30', '#55683e', '#93a35e'], bushFlower: '#e0d6b8',
      metal: ['#4a4038', '#2e2722'], trim: '#ff9a3c', back: '#211816', ambient: [.52, .45, .48], lamp: '#ff9a3c', motes: '#ffb066', moteKind: 'ember',
      grade: [1.06, .98, .9], map: '#8a6a50',
    },
    build(b) {
      b.fill();
      b.sym(() => {
        b.room(110, 1360, 560, 400); b.room(160, 330, 600, 330); b.room(800, 860, 560, 360);
        b.carve([[560, 1690], [900, 1705], [1250, 1680], [1600, 1700], [1960, 1700]], 130);
        b.carve([[620, 1430], [830, 1190]], 120); b.carve([[300, 640], [300, 1380]], 118);
        b.carve([[740, 560], [960, 640], [1060, 880]], 120); b.carve([[740, 420], [1150, 360], [1560, 330], [1960, 330]], 118);
        b.carve([[1340, 1000], [1580, 985]], 120); b.carve([[1700, 350], [1660, 640]], 110);
        b.plat(180, 330, 1590); b.plat(450, 620, 1500); b.plat(220, 380, 560); b.plat(520, 700, 500); b.plat(860, 1020, 1100); b.plat(1140, 1300, 1040); b.plat(980, 1180, 960);
        b.metal(250, 1712, 110, 48, 'tomb'); b.metal(900, 1172, 110, 48, 'tomb'); b.metal(560, 612, 90, 48, 'tomb'); b.metal(1180, 1640, 70, 60, 'stone');
        b.lamp(200, 1420); b.lamp(590, 1420); b.lamp(250, 390); b.lamp(690, 390); b.lamp(870, 920); b.lamp(1290, 920);
      });
      b.room(1560, 600, 720, 600); b.room(1700, 1520, 440, 260); b.carve([[1920, 1180], [1920, 1540]], 120);
      b.plat(1620, 1800, 1040); b.plat(2040, 2220, 1040); b.plat(1830, 2010, 880); b.plat(1640, 1780, 760); b.plat(2060, 2200, 760); b.plat(1800, 2040, 1640);
      b.metal(1860, 1152, 120, 48, 'tomb'); b.lamp(1620, 660); b.lamp(2220, 660); b.lamp(1920, 640); b.lamp(1760, 1560); b.lamp(2080, 1560);
    },
  },
  outpost: {
    name: 'Outpost', blurb: 'A desert relay base. Watchtowers, barracks and a bunker under the sand. Long open lanes.', seed: 173,
    theme: {
      tex: 'strata', rocks: true, clouds: 14,
      sky: [[0, '#2f6fc9'], [.45, '#6fa8e6'], [.8, '#f2d6a2'], [1, '#f9e6bd']],
      sun: { x: .78, y: .18, r: 70, color: '#fffbe8', halo: '#fff0b0' }, stars: 0,
      layers: [
        { style: 'dune', color: '#e2b87c', foot: '#f0cf98', par: .05, amp: 160, base: 260, f: 4 },
        { style: 'tower', color: '#c99a62', foot: '#ddb37a', par: .1, amp: 120, base: 200, f: 5 },
        { style: 'dune', color: '#b07c48', foot: '#c8925a', par: .17, amp: 140, base: 110, f: 6 },
      ],
      rock: ['#9a6a3c', '#b98650', '#d6a86c'], deep: '#3e2612', rim: '#ffe3a8', under: '#5c3a1e', top: '#e9c98c', top2: '#fff1cc', tuft: ['#a89048', '#c8b264', '#7d6a32'], tuftH: 7, bush: ['#6f7f34', '#93a648', '#cfd97a'], bushFlower: '#ffe066',
      metal: ['#7f8c66', '#55603f'], trim: '#ffb238', back: '#4a3826', ambient: [1, .97, .92], lamp: '#fff2c0', motes: '#f6e0b0', moteKind: 'dust',
      grade: [1.04, 1, .94], map: '#c9a36a',
    },
    build(b) {
      b.ground([[0, 1290], [260, 1300], [520, 1330], [820, 1340], [1120, 1330], [1400, 1350], [1700, 1360], [1920, 1355]], true);
      b.sym(() => {
        b.poly([[0, 0], [60, 0], [80, 500], [40, 1000], [70, 1300], [0, 1350]]);
        b.carve([[700, 1500], [1250, 1520], [1920, 1510]], 130); b.carve([[700, 1500], [640, 1320]], 112);
        b.metal(352, 1010, 16, 320); b.metal(468, 1010, 16, 320); b.plat(336, 500, 1010); b.metal(326, 922, 184, 16, 'stripe'); b.plat(352, 484, 1170);
        b.backRect(700, 1110, 440, 230); b.metal(690, 1090, 460, 22, 'stripe'); b.metal(690, 1112, 22, 118); b.metal(1128, 1112, 22, 118); b.plat(712, 1128, 1222);
        b.metal(560, 1294, 84, 42, 'bags'); b.metal(1220, 1298, 84, 42, 'bags'); b.metal(1530, 1316, 70, 42, 'bags');
        b.metal(1300, 1272, 64, 64, 'crate'); b.metal(1364, 1292, 46, 46, 'crate'); b.metal(780, 1282, 56, 56, 'crate');
        b.island(1010, 760, 320, 110); b.island(390, 560, 240, 90); b.plat(1460, 1620, 980);
        b.lamp(900, 1140); b.lamp(418, 1036);
      });
      b.room(1700, 1450, 440, 140);
      b.backRect(1720, 960, 400, 390); b.metal(1700, 940, 440, 24, 'stripe'); b.metal(1700, 964, 24, 236); b.metal(2116, 964, 24, 236);
      b.metal(1724, 1150, 150, 20); b.metal(1966, 1150, 150, 20); b.plat(1874, 1966, 1156); b.metal(1912, 810, 16, 130); b.plat(1856, 1984, 810);
      b.island(1920, 500, 380, 110); b.lamp(1820, 990); b.lamp(2020, 990); b.lamp(1920, 1180);
    },
  },
  random: { name: 'Random', blurb: 'A brand new layout and look every match. Nobody knows this one yet.', random: true, seed: 1, theme: null, build() { } },
};

// ---------- random maps: a mirrored layout built from a seed, so every player in a match builds the same one ----------
const RANDOM_NAMES = ['Shattered Reach', 'Rust Hollow', 'Gloom Spire', 'Sunken Yard', 'Ash Terraces', 'Hollow Crown', 'Drift Works', 'Cinder Steps', 'Pale Basin', 'Iron Gardens', 'Vault Nine', 'Skyfall Ridge'];
function makeRandomMap(seed) {
  seed = (seed >>> 0) || 1;
  const pre = makeRng(seed), styles = ['ember', 'glacier', 'verdant', 'outpost', 'catacombs'], style = styles[(pre() * styles.length) | 0];
  const kind = style === 'catacombs' ? 'caves' : ['islands', 'valley', 'islands', 'caves'][(pre() * 4) | 0], name = RANDOM_NAMES[(pre() * RANDOM_NAMES.length) | 0];
  const theme = Object.assign({}, MAPS[style].theme); if (kind === 'caves' && style !== 'catacombs') Object.assign(theme, { ambient: theme.ambient.map(a => a * .72) });
  return {
    name: 'Random · ' + name, blurb: MAPS.random.blurb, seed: 1000 + seed % 90000, theme, random: true, style, kind,
    build(b) {
      const r = makeRng(seed * 7 + 3), R = (a, c) => a + r() * (c - a), I = (a, c) => Math.floor(R(a, c + 1));
      if (kind === 'caves') {
        b.fill(); const rooms = [];
        b.sym(() => {
          for (let i = 0; i < 4; i++) { const w = I(380, 620), h = I(260, 400), x = I(100, 1400 - w), y = 260 + i * 400 + I(-40, 40); if (y + h > 1820) continue; rooms.push({ x, y, w, h }); b.room(x, y, w, h); b.plat(x + 40, x + 40 + I(120, 200), y + h - I(90, 150)); if (r() < .7) b.plat(x + w - 200, x + w - 40, y + h - I(160, 230)); b.lamp(x + 50, y + 50); b.lamp(x + w - 50, y + 50); if (r() < .6) b.metal(x + I(60, w - 160), y + h - 48, 100, 48, theme.bones ? 'tomb' : 'crate'); }
          for (let i = 0; i < rooms.length - 1; i++) { const a = rooms[i], c = rooms[i + 1]; b.carve([[a.x + a.w * .5, a.y + a.h - 60], [c.x + c.w * .5, c.y + 80]], 118); }
          for (const q of rooms) b.carve([[q.x + q.w - 40, q.y + q.h - 70], [1960, q.y + q.h - 70 + I(-30, 30)]], 124);
        });
        b.room(1560, 560, 720, 560); b.plat(1640, 1800, 980); b.plat(2040, 2200, 980); b.plat(1830, 2010, 820); b.lamp(1620, 620); b.lamp(2220, 620); b.carve([[1920, 1100], [1920, 1760]], 120);
      } else {
        const pts = [], deep = kind === 'valley'; for (let i = 0; i <= 7; i++) { const x = i * 1920 / 7; pts.push([x, deep ? 1080 + Math.sin(i / 7 * Math.PI) * 420 + I(-60, 60) : I(1180, 1560)]); }
        b.ground(pts, true);
        b.sym(() => {
          b.poly([[0, 0], [I(60, 120), 0], [I(80, 160), 600], [I(40, 120), 1100], [0, 1200]]);
          const n = I(3, 5); for (let i = 0; i < n; i++) b.island(I(320, 1650), I(420, 1100), I(220, 440), I(90, 130));
          for (let i = 0; i < I(3, 6); i++) { const x = I(200, 1700), w = I(110, 200); b.plat(x, x + w, I(600, 1250)); }
          if (r() < .8) { const y = I(1500, 1700); b.carve([[I(300, 700), y], [I(1000, 1400), y + I(-40, 40)], [1960, y + I(-20, 20)]], I(118, 140)); b.carve([[I(300, 700), y], [I(250, 650), y - 260]], 112); }
          for (let i = 0; i < I(2, 4); i++) { const s = I(50, 80); b.metal(I(300, 1600), I(900, 1250), s, s, 'crate'); }
          if (r() < .6) { const x = I(400, 1300), y = I(800, 1100); b.backRect(x, y, 320, 200); b.metal(x - 10, y - 20, 340, 22, 'stripe'); b.metal(x - 10, y, 22, 110); b.metal(x + 308, y, 22, 110); b.lamp(x + 160, y + 30); }
        });
        b.island(1920, I(420, 700), I(300, 460), 110); b.plat(1840, 2000, I(1000, 1200)); b.lamp(1920, 760);
      }
    },
  };
}
function mapDef(key, seed) { return key === 'random' ? makeRandomMap(seed) : MAPS[key] || MAPS.ember; }
