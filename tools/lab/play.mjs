#!/usr/bin/env node
// Проверка лаборатории: бот сам проходит все этажи тем же кодом, что и сайт (src/lab/world.js, floor1.js … floor3.js).
// Он ходит с настоящими столкновениями, дотягивается до предметов не дальше 4.6 блока и не видит их сквозь стены.
//   node tools/lab/play.mjs [--log]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { World, REACH, rayBox } from '../../src/lab/world.js';
import { floor1 } from '../../src/lab/floor1.js';
import { floor2 } from '../../src/lab/floor2.js';
import { floor3, HOLD } from '../../src/lab/floor3.js';
import { BOOKS } from '../../src/lab/books.js';
import { hidden } from '../../src/lab/diary.js';
import { noteKey } from '../../src/lab/notes.js';
import { LIBRARY } from '../../src/lab/library.js';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/structures'), LOG = process.argv.includes('--log');
const lab = JSON.parse(fs.readFileSync(path.join(DIR, 'lab.json'), 'utf8'));
function load(file) {
  const b = zlib.gunzipSync(fs.readFileSync(path.join(DIR, file))), len = b.readUInt32LE(4), head = JSON.parse(b.subarray(8, 8 + len)); let o = 8 + len + ((4 - (len % 4)) % 4); const n = b.readUInt32LE(o); o += 4;
  const arr = (m) => { const a = Array.from({ length: n }, (_, i) => b[m](o + i * 2)); o += n * 2; return a; };
  return { palette: head.palette, n, x: arr('readInt16LE'), y: arr('readInt16LE'), z: arr('readInt16LE'), p: arr('readUInt16LE') };
}
const DOCS = new Map();
// провал: какой участок какими тонами проходится. Ниже перебор доказывает, что других пар нет
const PIT_START = [67, 19], PIT_WAY = [[0, [2], [[68, 23], [68, 27], [65.5, 31.5]], [74, 18]], [1, [1, 3], [[68, 36], [68, 40], [71, 40], [72.6, 44.4]], [65, 31]], [2, [2, 3], [[71, 48], [68, 52], [68, 55.6]], [73, 44]]];
const die = (m) => { console.error('ОШИБКА: ' + m); process.exit(1); };
{ const w = lab.floor1.puzzle.word, got = [...hidden(1)].reverse().join(''); if (got !== w) die(`в дневнике спрятано «${got}», а пароль «${w}»`); if (hidden(0) !== 'НЕСПУСКАЙСЯ') die('послание жёлтых записей: ' + hidden(0)); }

{ const s = lab.floor1.puzzle.levers; for (let m = 0; m < 32; m++) { const on = [0, 1, 2, 3, 4].filter((i) => m >> i & 1); if (on.length < 3 && s.every((v, k) => (v + on.filter((i) => Math.abs(i - k) < 2).length) % 2)) die('рычаги генератора решаются слишком быстро: ' + on.map((i) => i + 1)); } }
{ // прыжок: просвет не больше 2.4 блока, вверх на блок — не больше 1.5
  const pil = lab.floor3.puzzle.pillars.map(([x, z, n, t]) => ({ r: [x, z, x + 2, z + 2], n, t })), area = [{ r: [63, 17, 78, 20], t: 1 }, { r: [64, 30, 67, 33], t: 1 }, { r: [72, 43, 75, 46], t: 1 }, { r: [63, 55, 78, 58], t: 1 }];
  const can = (a, b) => { const d = (i) => Math.max(0, b.r[i] - a.r[i + 2], a.r[i] - b.r[i + 2]), g = Math.hypot(d(0), d(1)); return g <= (b.t > a.t ? 1.5 : 2.4); };
  PIT_WAY.forEach(([k, want]) => { const good = []; for (const set of [[1], [2], [3], [1, 2], [1, 3], [2, 3]]) { const seen = [area[k]]; for (const a of seen) for (const b of [...pil.filter((p) => set.includes(p.n)), area[k + 1]]) if (!seen.includes(b) && can(a, b)) seen.push(b); if (seen.includes(area[k + 1])) good.push(set.join('+')); } console.log(`Провал, участок ${k + 1}: проходится тонами ${good.join(', ')}`); if (!good.includes(want.join('+')) || (k && good.length !== 1)) die('провал: участок ' + (k + 1) + ' решается не так, как задумано'); });
}
{ // третий этаж: комнаты и двери образуют дерево, значит между любыми двумя комнатами путь ровно один
  const L = lab.floor3, rooms = L.rooms.filter((r) => !/^(breach|cell\d)$/.test(r.id)).map((r) => r.id), seen = ['stairs'], via = {}; for (const a of seen) for (const d of L.doors) { const e = d.id.split('|'); if (e.includes(a)) { const b = e.find((q) => q !== a); if (!seen.includes(b)) { seen.push(b); via[b] = a; } } }
  // пустот нет: от любой клетки здания до комнаты или двери не дальше трёх блоков, и всё между стен заложено камнем
  const G = L.grid, [gw, gh] = L.size; for (let z = 0; z < gh; z++) for (let x = 0; x < gw; x++) { let near = 0; for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) if ((G[z + b]?.[x + a] ?? '#') !== '#') near = 1; if (!near) die(`третий этаж: пустое место у ${x},${z}`); }
  if (seen.length !== rooms.length || L.doors.length !== rooms.length - 1) die('третий этаж: путь к выходу не один или есть отрезанная комната'); const way = (b) => (b ? [...way(via[b]), b] : []); console.log('Третий этаж, единственный путь к ключу:', way('vault').join(' > '), '| к выходу:', way('lift2').slice(-2).join(' > '));
}
function run(k, make) {
  const world = new World(load(`lab__floor${k}.bin`), lab['floor' + k]); let answer, finished = false; const said = [];
  const use = (v) => { if (answer === undefined) die('панель ждёт ответ, а в шаге его нет'); return v; };
  const ui = { say: (t, c) => { said.push(t); if (LOG) console.log('   ', c || '', t); }, sfx() {}, doc(o) { DOCS.set(noteKey(o), o); }, diary() {}, hurt() { die('бота ударило: ' + said.at(-1)); }, finish: () => { finished = true; }, auto: (a, f) => { answer = a; f(); answer = undefined; },
    code: (o, cb) => cb(use(answer)), pick: (o, cb) => cb(use(answer)), form: (o, cb) => cb(use(answer)), master: (o, cb) => { if (o.score(use(answer))[0] !== 4) die('неверные цвета'); cb(); } };
  const Q = make(lab['floor' + k], world, ui), P = Q.player, v = [0, 0, 0]; let dist = 0, ground = true;
  Q.teleport = (p) => { P.p = p.slice(); v.fill(0); };
  const DT = 0.05, cell = () => [Math.floor(P.p[0]), Math.floor(P.p[2])];
  const tick = (wx = 0, wz = 0, speed = 5.6, jump = false) => {
    v[0] = wx * speed; v[2] = wz * speed; P.vx = v[0]; if (jump && ground) v[1] = 8.4; v[1] -= 28 * DT; const a = P.p.slice(); const r = world.move(P.p, v, DT, P.sneak ? 1.5 : 1.8); ground = r.ground; P.air = !ground; P.speed = Math.hypot(P.p[0] - a[0], P.p[2] - a[2]) / DT; dist += P.speed * DT; Q.tick(DT); return r;
  };
  /** Дойти до точки по прямой (прыгая, если упёрлись). */
  const to = (x, z, speed, eps = 0.12) => { for (let i = 0, stuck = 0; i < 400; i++) { const dx = x - P.p[0], dz = z - P.p[2], l = Math.hypot(dx, dz); if (l < eps) return true; const s = Math.min(speed || 5.6, l / DT), r = tick(dx / l, dz / l, s, stuck > 0); stuck = r.wall ? stuck + 1 : 0; if (stuck > 30) return false; } return false; };
  const go = (goal, speed, low = 1) => {
    const p = (low === 1 && world.path(cell(), goal, 0)) || world.path(cell(), goal, low); if (!p) return false;
    for (const [x, z] of p) if (!to(x + 0.5, z + 0.5, speed)) die(`этаж ${k}: застрял у ${cell()} по пути к ${x},${z} (${P.p.map((q) => q.toFixed(2))})`);
    return true;
  };
  const box = (e) => (typeof e.b === 'function' ? e.b() : e.b);
  const sees = (e, x, y, z) => { const b = box(e), o = [x, y + 1.62, z], c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], d = c.map((q, i) => q - o[i]), l = Math.hypot(...d), n = d.map((q) => q / l), t = rayBox(o, n, b); if (t > REACH - 0.6 || world.ray(o, n, t + 0.01) < t - 0.3) return false;
    for (const q of Q.ents) if (q !== e && (!q.on || q.on()) && rayBox(o, n, box(q)) < t - 0.01) return false; return true; };
  const reach = (id) => { const e = Q.byId.get(id); if (!e) die('нет предмета ' + id); if (e.on && !e.on()) die('предмет недоступен: ' + id); if (sees(e, ...P.p)) return e; if (!go((x, z) => sees(e, x + 0.5, 1, z + 0.5))) { const seen = new Set(); world.path(cell(), (x, z) => { seen.add(x + ',' + z); return false; }, 1); for (let z = 53; z < 75; z++) console.log(Array.from({ length: 100 }, (_, x) => (seen.has(x + ',' + z) ? 'o' : world.free(x, z, 1) ? '.' : '#')).join('')); die(`этаж ${k}: не дойти до «${id}» из ${cell()}`); } if (!sees(e, ...P.p)) { const c = cell(); to(c[0] + 0.5, c[1] + 0.5, 1, 0.01); } if (!sees(e, ...P.p)) die('не видно ' + id + ' из ' + P.p.map((q) => q.toFixed(2))); return e; };
  const use_ = (id, ans) => { reach(id); Q.act([id, ans]); tick(); };
  const wait = (f, max = 30) => { for (let t = 0; t < max; t += DT) { if (f()) return; tick(); } die('не дождался'); };
  const L = lab['floor' + k], Z = L.puzzle;
  const special = {
    SIMON() { for (let r = 0; r < 3; r++) { if (!r) use_('simStart'); wait(() => Q.simonReady()); for (const i of Z.simon.slice(0, [3, 5, 7][r])) { use_('pad' + i); for (let q = 0; q < 6; q++) tick(); } } if (!Q.S.contact) die('лампы не пройдены'); },
    plate() { go([115, 4]); to(115.5, 4.5); to(116, 3.5, 4); for (const x of [119, 122, 125]) { to(x - 2.3, 3.5, 4); for (let i = 0; i < 40 && P.p[0] < x - 0.6; i++) tick(1, 0, 5, i === 0); to(x, 3.5, 4); } if (P.p[1] < 3.5) die(`полки не допрыгнуть: ${P.p.map((q) => q.toFixed(2))}`); use_('plate'); go([122, 6]); },
    STORE() { const p = Z.store.path; for (let i = 1; i < p.length; i++) { Q.storeMove(p[i - 1], p[i]); for (let q = 0; q < 30; q++) tick(); } },
    CABLES() { for (let i = 0; i < 6; i++) { const w = Z.cables[i].way; reach(`cl${i}_0`); go(w[0]); Q.act('cl' + i + '_0'); for (const [x, z] of w.slice(1)) if (!to(x + 0.5, z + 0.5)) die('кабель: застрял'); if (!Q.cableDone(i)) die(`кабель ${i} не лёг: ${said.at(-1)}`); } },
    MINES() { for (const [x, y, safe] of Z.mines.order) { const id = x + y * Z.mines.w; if (safe && !Q.S.stone.includes(id)) use_('st' + id); else if (!safe) Q.byId.get('st' + id).alt(); } },
    PIPES() { for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) while (!Q.S.steam && Q.S.rot[y][x] % 4) use_(`pp${x}_${y}`); if (!Q.S.steam) die('трубы не сошлись'); },
    CART() { Z.cart.good.forEach((b, i) => { if (b) use_('sw' + i); }); use_('launch'); wait(() => Q.S.rubE, 60); },
    SWITCHES() {
      use_('switch0'); const t0 = Q.now, f = Z.fans; go([f[0].x + 3, f[0].y]);
      f.forEach((q, i) => { go([q.x + 2, q.y]); wait(() => Q.fanOpen(i)); to(q.x - 1, q.y + 0.5, 5.6); }); use_('switch1'); console.log(`   от рубильника до рубильника: ${(Q.now - t0).toFixed(0)} с из ${Z.limit}`);
      for (const i of [2, 1, 0]) { const q = f[i]; go([q.x - 2, q.y]); wait(() => Q.fanOpen(i)); to(q.x + 2.5, q.y + 0.5, 5.6); }
    },
    SCULK() { go([150, 20]); for (const [x, z] of Z.wool.slice().reverse()) if (!to(x + 0.5, z + 0.5, 5.6)) die('разлом: застрял'); if (Q.S.noise > 30) die('тропа шумит'); for (let i = 0; i < 80 && !finished; i++) tick(1, 0.1, 3); },
    TONES() { use_('tape'); wait(() => !Q.taping()); for (const i of Z.melody) use_('pipe' + i); if (Q.opened('sound|cells')) die('слуховая открылась на прямой порядок'); for (const i of Z.melody.slice().reverse()) use_('pipe' + i); if (!Q.opened('sound|cells')) die('слуховая не открылась'); },
    PIT() {
      const jump = (x, z) => { const [a, , b] = P.p, l = Math.hypot(x - a, z - b), dx = (x - a) / l, dz = (z - b) / l; for (let i = 0, up = false; i < 60; i++) { const r = Math.hypot(x - P.p[0], z - P.p[2]); if (r < 0.15 && ground) return; const j = !up && ground && !world.hits(P.p[0] + dx * 0.25 - 0.05, P.p[1] - 0.3, P.p[2] + dz * 0.25 - 0.05, P.p[0] + dx * 0.25 + 0.05, P.p[1] - 0.01, P.p[2] + dz * 0.25 + 0.05).length; if (j) up = true; const s = Math.min(5.4, r / DT); tick((x - P.p[0]) / (r || 1), (z - P.p[2]) / (r || 1), s, j || (up === false && r > 0.3 && i > 25)); } if (Math.hypot(x - P.p[0], z - P.p[2]) > 0.3) die(`провал: не допрыгнуть до ${x},${z}, стою ${P.p.map((q) => q.toFixed(2))}`); };
      for (const [k, notes, hops, lead] of PIT_WAY) { go(lead); use_(`note${k}_${notes[0]}`); if (notes[1]) use_(`note${k}_${notes[1]}`); const t0 = Q.now; for (let i = 0; i < 9; i++) tick(); if (k === 0) go(PIT_START); for (const [x, z] of hops) jump(x, z); console.log(`   участок ${k + 1}: ${(Q.now - t0).toFixed(1)} с из ${HOLD}`); }
      for (let i = 0; i < 20; i++) tick();
    },
    BACK() { go([148, 36]); go([144, 36]); wait(() => Q.S.broke, 3); for (let i = 0; i < 120; i++) tick(); },
  };
  Q.tick(DT);
  for (const s of Q.steps) if (s.at && !world.free(Math.floor(s.at[0]), Math.floor(s.at[1]))) die(`начало шага «${s.title}» внутри стены`);
  for (const b of BOOKS[k - 1]) { const q = box(Q.byId.get('book_' + b.id)), c = [0, 1, 2].map((i) => Math.floor((q[i] + q[i + 3]) / 2)); if (world.block(...c)?.solid) die('книга в стене: ' + b.title); }
  for (const s of Q.steps) {
    if (s.done()) { if (LOG) console.log('уже', s.id); continue; } const t = Q.now; for (const b of BOOKS[k - 1]) if (b.step === s.id) use_('book_' + b.id); if (s.id === 'bed') for (const b of LIBRARY) use_(b.id);
    for (const a of s.bot) { const id = Array.isArray(a) ? a[0] : a; if (typeof a === 'function') a(); else if (special[id] && !(id === 'plate' && k === 2)) special[id](); else use_(id, Array.isArray(a) ? a[1] : undefined); }
    for (let i = 0; i < 60 && !s.done(); i++) tick(); if (!s.done()) die(`этаж ${k}: шаг «${s.title}» не засчитан. ${said.slice(-2).join(' | ')}`);
    console.log(`  ${s.title}: ${(Q.now - t).toFixed(0)} с`);
  }
  if (k === 1 && Q.S.lib.length !== LIBRARY.length) die('не все тома библиотеки прочитаны');
  for (const d of L.doors || []) if (d.mech && Q.opened(d.id)) { const [a, b, c, e] = d.box, x = (a + c) >> 1, z = (b + e) >> 1; for (const [X, Z] of d.axis === 'x' ? [[x, b - 1], [x, e + 1]] : [[a - 1, z], [c + 1, z]]) if (!world.block(X, 2, Z) && !Q.colliders().some((q) => q[0] <= X && q[3] > X && q[2] <= Z && q[5] > Z)) die(`дыра у двери ${d.id}: ${X},${Z}`); }
  for (const m of L.models) if (/screen/.test(m[0])) for (const d of L.doors || []) { const [a, b, c, e] = d.box, s = m[4] % 2, p = s ? m[3] : m[1], q = s ? m[1] : m[3]; if (p + 1.5 > (s ? b : a) && p - 1.5 < (s ? e : c) + 1 && q > (s ? a : b) - 1 && q < (s ? c : e) + 2) die(`экран загораживает проход ${d.id}`); }
  for (const [n, x, z, w, d, h] of L.decor || []) for (const q of Q.ents) { const b = box(q), y0 = /firstaid|firehose/.test(n) ? 1.4 : 1; if (b[0] < x + w - 0.05 && b[3] > x + 0.05 && b[2] < z + d - 0.05 && b[5] > z + 0.05 && b[1] < 1 + Math.max(h, 2) && b[4] > y0) die(`обстановка ${n} ${x},${z} закрывает «${q.id}»`); }
  if (!finished) die('нет финала'); if (Q.S.books.length !== BOOKS[k - 1].length) die('не все книги найдены'); console.log(`Этаж ${k} пройден: ${Q.steps.length} шагов, ${Math.round(dist)} блоков, ${Math.floor(Q.now / 60)} мин ${Math.round(Q.now % 60)} с без раздумий\n`);
  // пропуск любого шага из меню не должен ломать этаж
  const skipWorld = new World(load(`lab__floor${k}.bin`), L), Q2 = make(L, skipWorld, ui); Q2.teleport = () => {}; Q2.tick(DT);
  for (const s of Q2.steps) { if (!s.done()) { Q2.skip(s); Q2.tick(DT); } if (!s.done() && s.id !== 'sculk') die('пропуск не сработал: ' + s.id); }
}
for (const b of BOOKS.flat()) { if (b.title.length > 32) die('длинное название: ' + b.title); b.pages.forEach((t, i) => { const lines = t.split('\n').reduce((n, l) => { let w = 0, c = 1; for (const q of l.split(' ')) { if (w && w + 1 + q.length > 18) { c++; w = q.length; } else w += (w ? 1 : 0) + q.length; } return n + c; }, 0); if (lines > 14) die(`страница не влезет: ${b.title}, ${i + 1} (${lines} строк)`); }); }
run(1, floor1); run(2, floor2); run(3, floor3);
// записки, мимо которых бот проходит: трогаем каждый предмет на нетронутом этаже
for (const [k, make] of [[1, floor1], [2, floor2], [3, floor3]]) {
  const L = lab['floor' + k], w = new World(load(`lab__floor${k}.bin`), L), no = () => {}, ui = { say: no, sfx: no, hurt: no, finish: no, auto: no, code: no, pick: no, form: no, master: no, diary: no, doc(o) { DOCS.set(noteKey(o), o); } }, Q = make(L, w, ui); Q.teleport = no; Q.tick(0.05);
  for (const e of Q.ents) { if (/^(down|hook|st\d)/.test(e.id)) continue; try { e.use(); } catch { /* предмету нужен свой черёд */ } }
}
if (process.env.LAB_DOCS) fs.writeFileSync(process.env.LAB_DOCS, JSON.stringify([...DOCS].map(([key, o]) => ({ key, title: o.title, html: o.html })), null, 1));
else for (const [key, o] of DOCS) if (!fs.existsSync(path.join(DIR, 'notes', key + '.png'))) die(`нет картинки записки «${o.title}» — запустите node tools/lab/notes.mjs`);
console.log(`Все три этажа проходятся. Записок: ${DOCS.size}`);
