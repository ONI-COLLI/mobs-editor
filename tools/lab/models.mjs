#!/usr/bin/env node
// Модели лаборатории (BetterModel): пишет проекты редактора в library/Лаборатория/*.mob.json.
// Перед модели — север (−Z), 16 единиц = 1 блок. Запуск: node tools/lab/models.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { install } from '../headless.mjs';

install();
const { Doc } = await import('../../src/doc.js');
const { createAPI } = await import('../../src/api.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'library', 'Лаборатория');
fs.mkdirSync(OUT, { recursive: true });

const C = { dark: '#23272c', black: '#15171a', steel: '#9aa2a8', light: '#c9cfd2', grey: '#5b6268', white: '#e6e8e6', teal: '#39d0d8', green: '#4fe07a', red: '#e04a3a', amber: '#f0a830', yellow: '#e9b52c', yellow2: '#c48f1c' };
const PAL = { '#': C.teal, o: '#1d7d8a', '.': null, g: C.green, r: C.red, a: C.amber, w: '#d8f4f4', d: '#0c2a33', b: '#123a44', k: C.black, s: C.steel, y: C.yellow, p: '#8a5bd0' };

/** cubes: [имя, [x,y,z], [w,h,d], цвет, {north:[ряды, {x,y}], noise}] — кость одна, если не указана другая */
async function model(file, texture, cubes, after) {
  const doc = new Doc('mob');
  const e = createAPI({ doc: () => doc, changed() {} });
  e.newModel({ texture: [texture, texture], name: file.name });
  const bones = new Set();
  for (const [name, from, size, color, o = {}] of cubes) {
    const b = o.bone || 'body';
    if (!bones.has(b)) { bones.add(b); e.addBone({ name: b, origin: o.pivot || [0, 0, 0], rotation: o.rot || [0, 0, 0] }); }
    e.addCube({ name, bone: b, from, size, color, ...(o.cubeRot ? { rotation: o.cubeRot, origin: o.cubeOrigin } : {}) });
    e.noise(o.noise ?? 3, { cube: name });
    for (const f of ['north', 'south', 'east', 'west', 'up', 'down']) if (o[f]) e.drawFace(name, f, o[f][0], PAL, o[f][1] || {});
  }
  after?.(e);
  const p = e.project();
  fs.writeFileSync(path.join(OUT, file.title + '.mob.json'), JSON.stringify(p));
  return e;
}

const rnd = (n) => { let s = n; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
/** График или карта для большого экрана: строки символов палитры. */
function chart(w, hh, seed, map) {
  const r = rnd(seed), rows = Array.from({ length: hh }, () => Array(w).fill('d'));
  const px = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < hh) rows[y][x] = c; };
  for (let x = 0; x < w; x++) { px(x, 0, 'o'); px(x, hh - 1, 'o'); } for (let y = 0; y < hh; y++) { px(0, y, 'o'); px(w - 1, y, 'o'); }
  if (map) {
    for (let x = 4; x < w - 1; x += 6) for (let y = 1; y < hh - 1; y++) px(x, y, 'b');
    for (let y = 4; y < hh - 1; y += 6) for (let x = 1; x < w - 1; x++) px(x, y, 'b');
    for (let k = 0; k < 7; k++) { const x = 2 + Math.floor(r() * (w - 12)), y = 2 + Math.floor(r() * (hh - 9)), a = 4 + Math.floor(r() * 7), b = 3 + Math.floor(r() * 5); for (let i = 0; i <= a; i++) { px(x + i, y, '#'); px(x + i, y + b, '#'); } for (let j = 0; j <= b; j++) { px(x, y + j, '#'); px(x + a, y + j, '#'); } }
    px(9, 8, 'r'); px(10, 8, 'r'); px(9, 9, 'r'); px(10, 9, 'r'); px(w - 9, hh - 7, 'a'); px(w - 8, hh - 7, 'a');
  } else {
    let y = hh * 0.35; for (let x = 2; x < Math.floor(w * 0.6); x++) { y += (r() - 0.5) * 4; y = Math.max(3, Math.min(hh * 0.5, y)); px(x, Math.round(y), 'g'); px(x, Math.round(y) + 1, 'o'); }
    for (let k = 0; k < 9; k++) { const v = 2 + Math.floor(r() * 8); for (let j = 0; j < v; j++) { px(3 + k * 3, hh - 3 - j, k === 6 ? 'a' : '#'); px(4 + k * 3, hh - 3 - j, k === 6 ? 'a' : '#'); } }
    const x0 = Math.floor(w * 0.66); for (let k = 3; k < hh - 3; k += 2) { const n = 3 + Math.floor(r() * (w - x0 - 5)); for (let i = 0; i < n; i++) px(x0 + i, k, k % 6 === 3 ? 'w' : 'o'); }
  }
  return rows.map((a) => a.join(''));
}

await model({ name: 'monitor', title: 'Монитор' }, 64, [
  ['base', [-3, 0, -2], [6, 1, 5], C.grey], ['neck', [-1, 1, 0], [2, 3, 1], C.grey],
  ['screen', [-6, 3, -1], [12, 8, 1], C.dark, { noise: 1, north: [['dddddddddd', 'd##d.dggdd', 'doood#oodd', 'd#oodooo#d', 'doddd#oo#d', 'dddddddddd'].map((s) => s.replace('.', 'd')), { x: 1, y: 1 }] }],
  ['keys', [-4, 0, -6], [8, 1, 3], C.dark, { up: [['s.s.s.s.', '.s.s.s.s', 's.ssss.s'], {}] }],
]);
for (const [name, title, map] of [['screen_data', 'Экран с графиками', false], ['screen_map', 'Экран с картой', true]]) {
  await model({ name, title }, 256, [
    ['frame', [-24, -2, 6], [48, 30, 2], C.dark], ['panel', [-23, -1, 5], [46, 28, 1], '#0c2a33', { noise: 0, north: [chart(46, 28, map ? 11 : 5, map), {}] }],
    ['arm', [-3, 10, 8], [6, 6, 1], C.grey],
  ]);
}
await model({ name: 'cabinet', title: 'Картотека' }, 128, [
  ['box', [-7, 0, -6], [14, 26, 13], '#b9bdb6'],
  ...[0, 1, 2, 3].map((i) => ['drawer' + i, [-6, 1 + i * 6.25, -7], [12, 5, 1], '#a3a89f', { north: [['', '...wwwwww...', '...wkkkkw...', '....ssss....'], {}] }]),
]);
const led = (seed) => { const r = rnd(seed); return Array.from({ length: 4 }, (_, y) => (y === 1 || y === 2 ? Array.from({ length: 12 }, (_, x) => (x < 7 ? (r() < 0.5 ? '#' : 'b') : x > 8 ? (r() < 0.6 ? 'g' : 'a') : '.')).join('') : '............')); };
await model({ name: 'server', title: 'Серверная стойка' }, 128, [
  ['case', [-8, 0, -7], [16, 41, 15], C.black],
  ...Array.from({ length: 9 }, (_, i) => ['unit' + i, [-6, 2 + i * 4.2, -8], [12, 4, 1], C.dark, { noise: 2, north: [led(3 + i * 7), {}] }]),
]);
await model({ name: 'tank', title: 'Баллоны' }, 128, [
  ['tall', [-7, 0, -3], [6, 24, 6], '#3f7a8a', { north: [['......', '......', '......', '......', '......', 'yyyyyy', 'kkyykk', 'yyyyyy'], {}] }], ['cap1', [-5, 24, -1], [2, 4, 2], C.steel], ['valve1', [-6, 26, -2], [4, 1, 4], C.red],
  ['low', [1, 0, -2], [6, 18, 6], '#9a4034', { north: [['......', '......', '......', 'wwwwww'], {}] }], ['cap2', [3, 18, 0], [2, 3, 2], C.steel], ['strap', [-7.5, 12, -3.5], [15, 1, 8], C.grey],
]);
await model({ name: 'hazmat', title: 'Костюм химзащиты' }, 128, [
  ['plate', [-5, 0, -4], [10, 1, 8], C.grey], ['leg_r', [0.5, 1, -2], [4, 12, 4], C.yellow2, { north: [['', '', '', '', '', '', '', '', '', 'kkkk', 'kkkk', 'kkkk'], {}], south: [['', '', '', '', '', '', '', '', '', 'kkkk', 'kkkk', 'kkkk'], {}] }],
  ['leg_l', [-4.5, 1, -2], [4, 12, 4], C.yellow2, { north: [['', '', '', '', '', '', '', '', '', 'kkkk', 'kkkk', 'kkkk'], {}] }],
  ['torso', [-5, 13, -2.5], [10, 12, 5], C.yellow, { north: [['.....k....', '.....k....', '.kk..k....', '.kk..k....', '.....k....', '.....k....', 'kkkkkkkkkk'], {}] }],
  ['arm_r', [5, 13, -2], [4, 12, 4], C.yellow, { bone: 'right', pivot: [6, 24, 0], rot: [0, 0, 6], north: [['', '', '', '', '', '', '', '', '', '', 'kkkk', 'kkkk'], {}] }],
  ['arm_l', [-9, 13, -2], [4, 12, 4], C.yellow, { bone: 'left', pivot: [-6, 24, 0], rot: [0, 0, -6], north: [['', '', '', '', '', '', '', '', '', '', 'kkkk', 'kkkk'], {}] }],
  ['hood', [-4.5, 25, -4.5], [9, 9, 9], C.yellow, { north: [['', '', '.kkkkkkk.', '.kbbbbbk.', '.kb##obk.', '.kboobbk.', '.kkkkkkk.'], {}] }], ['filter', [-1.5, 25.5, -6.5], [3, 3, 2], C.dark, { north: [['sks', 'ksk', 'sks'], {}] }], ['pack', [-4, 15, 2.5], [8, 9, 3], C.grey],
]);
await model({ name: 'tube', title: 'Трубка с реагентом' }, 128, [
  ['back', [-5, -2, 6], [10, 28, 2], C.grey], ['low', [-5, -2, 1], [10, 3, 5], C.steel], ['top', [-5, 23, 1], [10, 3, 5], C.steel],
  ['glass_r', [1, 1, 2], [3, 22, 3], '#2fd85a', { noise: 8, north: [Array.from({ length: 22 }, (_, y) => ['g..', '.w.', '...', 'w..', '..g', '...'][y % 6]), {}] }], ['glass_l', [-4, 1, 2], [3, 22, 3], '#2fd85a', { noise: 8, north: [Array.from({ length: 22 }, (_, y) => ['...', 'w..', '.g.', '...', '..w', 'g..'][y % 6]), {}] }],
]);
console.log(fs.readdirSync(OUT).join('\n'));
