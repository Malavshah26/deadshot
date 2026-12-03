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
      rock: ['#4a2a3d', '#6d3b45', '#93534b'], deep: '#160c1c', rim: '#e39a6a', under: '#2a1430', top: '#2f9a86', top2: '#7be0b4', tuft: ['#2a8577', '#3fb896', '#8fe6b8'], tuftH: 11,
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
      rock: ['#1d3350', '#2d4e70', '#426d8c'], deep: '#060d1c', rim: '#8fd4ea', under: '#0d1d36', top: '#d9eef5', top2: '#ffffff', tuft: ['#e8f6fa', '#c5e4ef'], tuftH: 4, icicles: true,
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
      rock: ['#2b3a3b', '#40514a', '#5c6a55'], deep: '#0b1414', rim: '#b9c48a', under: '#14201f', top: '#5f9a3a', top2: '#b4dd5c', tuft: ['#4c8a34', '#73b343', '#b9e064'], tuftH: 15, vines: true,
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
};
