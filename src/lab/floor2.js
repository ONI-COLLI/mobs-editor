// Лаборатория, технический этаж: склад, коллектор, кабельная, обрушение, насосная, депо, вентиляция, скалковый разлом.
import { createQuest, SOUTH, WEST, NORTH, EAST, UP } from './quest.js';
import { placeBooks } from './books.js';

const CAB = ['#e8413a', '#1f8fe8', '#e8b800', '#2fa84f', '#9a4fd0', '#f4f4f4'], CABN = ['красный', 'синий', 'жёлтый', 'зелёный', 'фиолетовый', 'белый'];
const FRAG = 'Обрывок схемы';

export function floor2(L, world, ui, saved) {
  const Q = createQuest(L, world, ui, saved), { S, ent, draw, text, wall, front, grow, paper, panel, lever } = Q, P = L.puzzle, K = L.locks;
  S.frag ||= {}; S.crate ||= P.store.path[0].slice(); S.water ||= 'red'; S.cab ||= P.cables.map(() => []); S.stone ||= P.mines.order.slice(0, P.mines.first).filter((c) => c[2]).map((c) => c[0] + c[1] * P.mines.w); S.flag ||= [];
  S.rot ||= P.pipe.rot.map((r) => r.slice()); S.sw ||= P.cart.dl.map(() => false); S.sws ||= [-999, -999]; S.flash = 1; S.noise = 0;
  if (!S.items.length) S.items.push('Налобный фонарь', 'Карта, уровень 3');
  Q.power = () => (S.power ? 1 : 0); Q.amb = () => (S.power ? 0.36 : 0.21);
  const fragment = (id) => { if (S.frag[id]) return; S.frag[id] = 1; const n = Object.keys(S.frag).length; ui.sfx('item'); ui.say(`${FRAG}: ${n} из 5`, 'ok'); Q.note(`Обрывки схемы: ${n} из 5`); };
  const cells = (b) => [b[0], 1, b[1], b[2] + 1, 4, b[3] + 1];
  const note = (id, name, x, z, title, html, o) => paper(id, name, [x, 1, z, x + 0.6, 1.05, z + 0.5], title, html, o);

  // ================= диспетчерская
  const bb = [96.6, 1.9, 73.8, 104.4, 4, 73.86], spots = { store: [98, 2.9], flood: [99.4, 2.5], cables: [100.5, 3.2], collapse: [101.9, 2.6], pipes: [103.1, 3] };
  text([100.5, 4.25, 73.85], NORTH, 0.34, 'СХЕМА ЭВАКУАЦИИ', { c: '#1c1f24', bg: '#e9c86a' });
  for (const [id, [x, y]] of Object.entries(spots)) { draw([x - 0.55, y - 0.45, 73.8, x + 0.55, y + 0.45, 73.87, 'light_gray_wool', '#b9b2a2']); draw([x - 0.5, y - 0.4, 73.76, x + 0.5, y + 0.4, 73.8, 'white_concrete', '#f2ead2'], () => ({ show: !!(S.board && S.frag[id]) })); }
  ent({ id: 'board', name: 'Доска со схемой', b: grow(bb, 0.15), use() {
    S.boardSeen = 1; const n = Object.keys(S.frag).length;
    if (n < 5) { ui.doc({ title: 'Схема эвакуации', html: `<p>Из схемы вырваны пять кусков, без них не видно, где лестница. Собрано: <b>${n} из 5</b>.</p><p>На обороте список: склад, коллектор, кабельная, обрушение, трубный зал.</p>` }); Q.note('Пять обрывков: склад, коллектор, кабельная, обрушение, трубный зал'); return; }
    S.board = 1; Q.note('Лестница — за решёткой в северо-восточном углу. Решётку держат два рубильника: в обрушении и в вентиляции'); ui.sfx('ok');
    ui.doc({ title: 'Схема собрана', html: '<p>Лестница в лабораторию — в <b>северо-восточном углу</b>, за решёткой и скалковым разломом.</p><p>Решётку открывают <b>два рубильника</b>: один в обрушении (запад), второй в конце вентиляции (восток). Второй нужно включить, пока первый не сбросился.</p>' });
  } });

  // ================= склад: ящики на рельсах
  const ST = P.store, crateBox = (i, pos = S.crate[i]) => { const [o, ln, , len] = ST.pcs[i], a = 3 * pos, b = 3 * ln; return o === 'h' ? [ST.x + a + 0.08, 1, ST.y + b + 0.08, ST.x + a + 3 * len - 0.08, 2, ST.y + b + 2.92] : [ST.x + b + 0.08, 1, ST.y + a + 0.08, ST.x + b + 2.92, 2, ST.y + a + 3 * len - 0.08]; };
  const cover = (pos) => { const g = new Map(); ST.pcs.forEach(([o, ln, , len], i) => { if (i === 0 && S.trolley) return; for (let k = 0; k < len; k++) g.set(o === 'h' ? pos[i] + k + ln * 6 : ln + (pos[i] + k) * 6, i); }); return g; };
  ST.pcs.forEach(([o, , , len], i) => {
    const b0 = crateBox(i, 0), c = [b0[0], 0, b0[2]], w = b0[3] - b0[0], d = b0[5] - b0[2], tro = i === 0, parts = [];
    if (tro) parts.push([0, 0.35, 0, w, 0.95, d, 'red_concrete'], [0.2, 0, 0.2, 1, 0.35, d - 0.2, 'black_concrete'], [w - 1, 0, 0.2, w - 0.2, 0.35, d - 0.2, 'black_concrete'], [0.4, 0.95, 0.4, w - 0.4, 1, d - 0.4, 'iron_block']);
    else { const n = ['spruce_planks', 'barrel', 'stripped_spruce_log'][i % 3]; parts.push([0, 0, 0, w, 0.94, d, n]); for (const [x, z] of [[0, 0], [w - 0.25, 0], [0, d - 0.25], [w - 0.25, d - 0.25]]) parts.push([x - 0.02, 0, z - 0.02, x + 0.27, 1, z + 0.27, 'iron_block']); parts.push(o === 'h' ? [0.3, 0.94, d / 2 - 0.1, w - 0.3, 0.98, d / 2 + 0.1, 'yellow_concrete'] : [w / 2 - 0.1, 0.94, 0.3, w / 2 + 0.1, 0.98, d - 0.3, 'yellow_concrete']); }
    draw(parts.map((q) => [q[0], q[1] + 1, q[2], q[3], q[4] + 1, q[5], q[6]]), () => ({ p: o === 'h' ? [3 * S.crate[i], 0, 0] : [0, 0, 3 * S.crate[i]], show: !(tro && S.trolley), sp: 6 }), c);
    ent({ id: 'cr' + i, name: tro ? 'Тележка: толкнуть к западному ставню' : `Ящик: ездит ${o === 'h' ? 'запад — восток' : 'север — юг'}`, b: () => crateBox(i), on: () => !S.trolley, use(dir) {
      const b = crateBox(i), ax = o === 'h' ? 0 : 2, p = Q.player.p; let s = dir;
      if (!s) { if (p[ax] < b[ax]) s = 1; else if (p[ax] > b[ax + 3]) s = -1; else s = Math.sign(ax ? -Math.cos(Q.player.yaw) : -Math.sin(Q.player.yaw)) || 1; }
      const to = S.crate.slice(); to[i] += s; const g = cover(S.crate), front_ = s > 0 ? S.crate[i] + len : S.crate[i] - 1;
      if (front_ < 0 || front_ > 5 || g.has(o === 'h' ? front_ + ST.pcs[i][1] * 6 : ST.pcs[i][1] + front_ * 6)) { ui.sfx('bad'); ui.say('Дальше не едет', 'bad'); return; }
      const t = crateBox(i, to[i]); if (!dir && p[1] < 1.9 && p[0] > t[0] - 0.3 && p[0] < t[3] + 0.3 && p[2] > t[2] - 0.3 && p[2] < t[5] + 0.3) { ui.say('Вы стоите на пути ящика', 'bad'); return; }
      S.crate = to; S.moves = (S.moves || 0) + 1; ui.sfx('crate');
      if (i === 0 && to[0] === 0) { S.trolley = 1; Q.ok('Тележка у буфера, ставень поднят'); fragment('store'); }
    } });
    Q.solids.push(() => (tro && S.trolley ? null : crateBox(i)));
  });
  Q.storeMove = (a, b) => { const i = a.findIndex((v, k) => v !== b[k]); Q.byId.get('cr' + i).use(b[i] - a[i]); };
  for (let i = 0; i < 6; i++) { draw([[ST.x, 1, ST.y + 3 * i + 1.45, ST.x + 18, 1.03, ST.y + 3 * i + 1.55, 'iron_block'], [ST.x + 3 * i + 1.45, 1, ST.y, ST.x + 3 * i + 1.55, 1.03, ST.y + 18, 'iron_block']]); }
  const gateUp = (id, b, on, parts) => { draw(parts || [1, 2, 3].map((y) => [b[0], y, b[1], b[2] + 1, y + 1, b[3] + 1, y === 2 ? 'yellow_concrete' : 'iron_block']), () => ({ p: on() ? [0, -3.02, 0] : [0, 0, 0], sp: 2 })); Q.solids.push(() => (on() ? null : cells(b))); };
  gateUp('trolley', K.trolley.box, () => S.trolley);
  text([55.03, 4.4, 63.5], EAST, 0.4, 'БУФЕР ТЕЛЕЖКИ', { c: '#ff8a5c', bg: '#15191d' });
  panel('storeReset', 'Пульт склада: вернуть ящики', 73.5, 1.9, 74, NORTH, () => { if (S.trolley) { ui.say('Тележка уже у буфера'); return; } S.crate = ST.path[0].slice(); S.moves = 0; ui.sfx('crate'); ui.say('Ящики возвращены на места'); }, () => S.trolley);
  note('storeNote', 'Записка кладовщика', 73.2, 57, 'Склад', '<p>Ящики стоят на рельсах: каждый ездит только вдоль своей жёлтой полосы. Толкать можно руками, залезать сверху тоже: оттуда видно всё поле.</p><p>Красную тележку довезти до буфера в западной стене, тогда поднимется ставень. Меньше чем за 32 толчка ещё никто не справился. Запутались: пульт сброса в углу.</p>', { note: 'Склад: красную тележку к западному буферу. Пульт сброса в юго-восточном углу поля' });

  // ================= коллектор: мостки
  const COL = { red: ['mangrove_planks', 'красные', '#e8604a'], blue: ['warped_planks', 'бирюзовые', '#46c4b8'] };
  for (const c of ['red', 'blue']) for (const b of K[c].boxes) {
    const [x0, z0, x1, z1] = b; draw([[x0, 0.82, z0 + 0.1, x1 + 1, 1, z1 + 0.9, COL[c][0]], [x0, 1, z0, x1 + 1, 1.5, z0 + 0.1, COL[c][0]], [x0, 1, z1 + 0.9, x1 + 1, 1.5, z1 + 1, COL[c][0]]], () => ({ p: [0, S.water === c ? 0 : -1.45, 0], sp: 2.4 }));
    Q.solids.push(() => (S.water === c ? [[x0, 0.8, z0, x1 + 1, 1, z1 + 1], [x0, 1, z0, x1 + 1, 1.5, z0 + 0.1], [x0, 1, z1 + 0.9, x1 + 1, 1.5, z1 + 1]] : null));
  }
  L.props.filter((p) => p.k === 'lever').forEach((p) => {
    draw([p.x + 0.3, 1, p.y + 0.3, p.x + 0.7, 1.9, p.y + 0.7, 'polished_deepslate']);
    lever('wl' + p.n, () => `Рычаг мостков: сейчас подняты ${COL[S.water][1]}`, [p.x + 0.15, 1.9, p.y + 0.15, p.x + 0.85, 2.1, p.y + 0.85], UP, () => S.water === 'blue', () => { S.water = S.water === 'red' ? 'blue' : 'red'; ui.sfx('water'); ui.say(`Поднялись ${COL[S.water][1]} мостки`); });
    Q.solids.push(() => [p.x + 0.15, 1, p.y + 0.15, p.x + 0.85, 2.1, p.y + 0.85]);
  });
  draw([[3.05, 1, 60.1, 3.95, 1.6, 60.9, 'spruce_planks'], [3, 1.3, 60.05, 4, 1.4, 60.95, 'iron_block']]); draw([3.05, 1.6, 60.1, 3.95, 1.85, 60.9, 'spruce_planks'], () => ({ r: [0, 0, S.gloves ? 1.2 : 0] }), [3.05, 1.6, 60.5]);
  Q.solids.push(() => [3, 1, 60, 4, 1.85, 61]);
  ent({ id: 'chest', name: 'Ящик электриков', b: [2.9, 1, 59.9, 4.1, 2, 61.1], use() { if (S.gloves) { ui.say('Пусто'); return; } S.gloves = 1; Q.give('Диэлектрические перчатки'); fragment('flood'); } });
  let wet = 0;
  Q.ticks.push((dt) => { const p = Q.player.p; if (p[1] < 0.75 && p[0] < 49 && p[2] > 54 && p[2] < 75) { wet += dt; if (wet > 0.5) { wet = 0; ui.sfx('water'); ui.say('Течение вынесло вас ко входу', 'bad'); Q.teleport([46.5, 1, 64.5]); } } else wet = 0; });
  text([50.5, 4.4, 74.97], SOUTH, 0.3, 'ТУПИК: ЗАВАЛ НА ВОСТОКЕ', { c: '#f0b429', bg: '#15191d' });

  // ================= штурвал
  const wh = [86.2, 2.25, 76.6, 86.8, 2.35, 77.4]; draw([...wh, 'red_concrete'], () => ({ show: !S.wheel })); ent({ id: 'wheel', name: 'Штурвал на тележке ремонтников', b: [85.9, 1.6, 75.9, 87.1, 2.6, 78.1], on: () => !S.wheel, use() { S.wheel = 1; Q.give('Штурвал'); Q.note('Штурвал подходит к трубам в насосной'); } });

  // ================= кабельная
  const ck = (x, z) => x + z * L.size[0], clamp = new Map(); let cabV = 0;
  P.cables.forEach((c, i) => c.ends.forEach((e, n) => {
    clamp.set(ck(...e), [i, n]); const [x, z] = e;
    draw([[x + 0.12, 1, z + 0.12, x + 0.88, 1.12, z + 0.88, 'black_concrete'], [x + 0.28, 1.12, z + 0.28, x + 0.72, 1.3, z + 0.72, 'white_concrete', CAB[i]]], () => ({ glow: done(i) ? 1 : 0.35 }));
    ent({ id: `cl${i}_${n}`, name: () => (S.power ? `Клемма, ${CABN[i]}` : S.carry === i ? 'Бросить кабель' : `Клемма, ${CABN[i]}: взять кабель`), b: [x, 1, z, x + 1, 1.6, z + 1], use() {
      if (S.power) return; if (!S.gloves) { ui.sfx('spark'); ui.say('Бьёт током. Нужны диэлектрические перчатки', 'bad'); return; }
      if (S.carry === i) { S.cab[i] = []; S.carry = null; cabV++; ui.say('Кабель смотан'); return; } if (S.carry != null) { ui.say(`В руках ${CABN[S.carry]} кабель: ведите его к своей клемме`, 'bad'); return; }
      S.cab[i] = [e.slice()]; S.carry = i; cabV++; ui.sfx('click'); ui.say(`${CABN[i][0].toUpperCase() + CABN[i].slice(1)} кабель в руках. Идите к клемме того же цвета`);
    } });
  }));
  const done = (i) => { const c = S.cab[i], e = c[c.length - 1]; return c.length > 1 && P.cables[i].ends.some((q) => q[0] === e[0] && q[1] === e[1] && !(q[0] === c[0][0] && q[1] === c[0][1])); };
  Q.cableDone = done;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  Q.walkCable = (x, z) => {                         // игрок с мотком зашёл в клетку
    const i = S.carry, c = S.cab[i]; if (!c?.length) return; const last = c[c.length - 1]; if (same(last, [x, z])) return;
    if (x < 1 || x > 47 || z < 28 || z > 48) { S.cab[i] = []; S.carry = null; cabV++; ui.say('Кабель не дотянуть: он остался в кабельной и смотался', 'bad'); return; }
    const k = c.findIndex((q) => same(q, [x, z])); if (k >= 0) { c.length = k + 1; cabV++; return; }
    if (Math.abs(last[0] - x) + Math.abs(last[1] - z) !== 1) { const mid = [[last[0], z], [x, last[1]]].find(([a, b]) => L.grid[b][a] === '.'); if (Math.max(Math.abs(last[0] - x), Math.abs(last[1] - z)) > 1 || !mid) return; Q.walkCable(...mid); if (S.carry !== i) return; }
    const hit = S.cab.findIndex((q, j) => j !== i && q.some((e) => same(e, [x, z]))), cl = clamp.get(ck(x, z));
    if (hit >= 0 || (cl && cl[0] !== i)) { S.cab[i] = []; S.carry = null; cabV++; ui.sfx('spark'); Q.fx?.('spark', [x + 0.5, 1.2, z + 0.5]); ui.say(hit >= 0 ? `Замыкание: задет ${CABN[hit]} кабель. Моток вернулся на клемму` : 'Замыкание на чужой клемме. Моток вернулся', 'bad'); return; }
    c.push([x, z]); cabV++;
    if (cl) { S.carry = null; ui.sfx('ok'); const n = S.cab.filter((_, j) => done(j)).length; ui.say(`Соединено: ${n} из 6`, 'ok'); if (n === 6) { S.power = 1; ui.sfx('power'); ui.say('Ток пошёл. Затвор на север открыт', 'ok'); fragment('cables'); } }
  };
  Q.ticks.push(() => { if (S.carry != null) Q.walkCable(Math.floor(Q.player.p[0]), Math.floor(Q.player.p[2])); });
  Q.cables = { version: () => cabV, boxes: () => S.cab.flatMap((c, i) => c.flatMap(([x, z], k) => { const out = [[x + 0.38, 1, z + 0.38, x + 0.62, 1.1, z + 0.62, 'white_concrete', CAB[i]]], n = c[k + 1]; if (n) { const a = Math.min(x, n[0]), b = Math.min(z, n[1]), h = x !== n[0]; out.push(h ? [a + 0.62, 1, z + 0.4, a + 1.38, 1.08, z + 0.6, 'white_concrete', CAB[i]] : [x + 0.4, 1, b + 0.62, x + 0.6, 1.08, b + 1.38, 'white_concrete', CAB[i]]); } return out; })) };
  gateUp('gateA', K.gateA.box, () => S.power);
  note('cabNote', 'Памятка электрика', 26.2, 47.2, 'Кабельная', '<p>Шесть кабелей, у каждого две клеммы своего цвета. Возьмите моток на клемме и просто идите: кабель ложится за вами. Шаг назад сматывает его.</p><p>Два разных кабеля касаться не должны, будет замыкание. Короткий путь не всегда верный. Без перчаток не трогать.</p>', { note: 'Кабельная: соединить 6 пар клемм, кабели не пересекать' });

  // ================= обрушение
  const M = P.mines, [FX, FZ] = P.field, bad = new Set(M.bad.map(([x, y]) => x + y * M.w));
  const opens = (i) => { if (S.stone.includes(i)) return; S.stone.push(i); const x = i % M.w, y = (i / M.w) | 0; if (M.num[y][x] === 0) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < M.w && v < M.h && !bad.has(u + v * M.w)) opens(u + v * M.w); } };
  const flag = (i) => { S.flag = S.flag.includes(i) ? S.flag.filter((f) => f !== i) : [...S.flag, i]; ui.sfx('click'); };
  for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
    const i = x + y * M.w, b = [FX + x, 1, FZ + y, FX + x + 1, 3.2 + ((x * 3 + y * 5) % 4) * 0.2, FZ + y + 1], here = () => !S.stone.includes(i) && !(S.dig && !bad.has(i));
    draw([...b, ['cobblestone', 'tuff', 'cobbled_deepslate'][(x * 5 + y * 3) % 3]], () => ({ show: here() })); draw([[b[0] + 0.3, 2, b[2] + 0.3, b[3] + 0.05, 2.5, b[5] - 0.3, 'redstone_block'], [b[0] - 0.05, 2, b[2] + 0.3, b[0] + 0.3, 2.5, b[5] - 0.3, 'redstone_block'], [b[0] + 0.3, 2, b[2] - 0.05, b[3] - 0.3, 2.5, b[5] + 0.05, 'redstone_block']], () => ({ show: here() && S.flag.includes(i), glow: 1 }));
    Q.solids.push(() => (here() ? b : null));
    text([b[0] + 0.5, 1.04, b[2] + 0.5], UP, 0.7, () => (here() || bad.has(i) ? null : String(M.num[y][x] || '·')), { c: ['#7f8a90', '#6fd0ff', '#8ff08a', '#ffb04a', '#ff6a5c'][M.num[y][x]] || '#ff6a5c' });
    ent({ id: 'st' + i, name: () => (S.flag.includes(i) ? 'Камень с меткой' : 'Камень: разобрать (правая кнопка — метка)'), b, on: here, alt: () => flag(i), use() {
      if (S.dig) { ui.say('Проход уже открыт, этот камень держит потолок'); return; } if (S.flag.includes(i)) { ui.say('На камне метка. Снимите её правой кнопкой или «Меткой»'); return; } if (Q.busy()) return;
      if (bad.has(i)) { S.stone = M.order.slice(0, M.first).filter((c) => c[2]).map((c) => c[0] + c[1] * M.w); S.flag = []; ui.sfx('crash'); ui.hurt?.(); Q.teleport([26.5, 1, 10.5]); Q.bad('Обвал! Камень держал потолок, всё завалило снова.', 4); return; }
      opens(i); ui.sfx('stone'); if (S.stone.length === M.w * M.h - bad.size) { S.dig = 1; Q.ok('Завал разобран: проход на запад свободен'); }
    } });
  }
  const rubble = (b, h = 3) => { const out = []; for (let x = b[0]; x <= b[2]; x++) for (let z = b[1]; z <= b[3]; z++) out.push([x, 1, z, x + 1, 1 + h - ((x * 7 + z * 3) % 3) * 0.4, z + 1, ['cobbled_deepslate', 'cobblestone', 'gravel', 'tuff'][(x * 5 + z * 3) % 4]]); return out; };
  draw(rubble(K.dig.box), () => ({ show: !S.dig })); Q.solids.push(() => (S.dig ? null : cells(K.dig.box)));
  text([26.5, 4.7, 7.03], SOUTH, 0.3, 'ЧИСЛО = СКОЛЬКО ШАТКИХ КАМНЕЙ РЯДОМ', { c: '#f0b429', bg: '#15191d' });
  note('digNote', 'Памятка спасателей', 26.2, 12.2, 'Обрушение', '<p>Число на полу показывает, сколько <b>шатких</b> камней лежит вокруг этой клетки, считая углы. Шаткий камень держит потолок: его трогать нельзя.</p><p>Разберите все остальные, и проход на запад откроется. Шаткие помечайте правой кнопкой или клавишей G. Угадывать не придётся.</p>', { note: 'Обрушение: число на полу — сколько шатких камней рядом' });
  const pf = [2.2, 1, 8.6, 2.8, 1.05, 9]; void pf;
  paper('fragC', FRAG, [3.2, 1, 10.2, 3.8, 1.05, 10.8], FRAG, '<p>Кусок схемы: на нём западный рубильник.</p>', { then: () => fragment('collapse') });

  // ================= насосная: трубы
  const PI = P.pipe, [PX, PZ] = P.pipes, N4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const mask = (x, y) => { const m = PI.mask[y][x], r = S.rot[y][x] % 4; let o = 0; for (let k = 0; k < 4; k++) if (m >> k & 1) o |= 1 << (k + r) % 4; return o; };
  let lit = new Set(), tight = false;
  const flow = () => {
    lit = new Set(); tight = true; if (!(mask(0, 1) >> 3 & 1)) { tight = false; return; } const st = [[0, 1]]; lit.add('0,1');
    while (st.length) { const [x, y] = st.pop(), m = mask(x, y); for (let k = 0; k < 4; k++) if (m >> k & 1) { const u = x + N4[k][0], v = y + N4[k][1]; if (u < 0 || v < 0 || u >= PI.w || v >= PI.h) { if (!(k === 3 && x === 0 && y === 1) && !(k === 1 && x === PI.w - 1 && y === 2)) tight = false; continue; } if (!(mask(u, v) >> (k + 2) % 4 & 1)) { tight = false; continue; } if (!lit.has(u + ',' + v)) { lit.add(u + ',' + v); st.push([u, v]); } } }
    tight = tight && lit.size === PI.w * PI.h && !!(mask(PI.w - 1, 2) >> 1 & 1);
  };
  flow();
  draw([[72, 1.1, PZ + 4.1, PX, 1.9, PZ + 4.9, 'cut_copper'], [PX + 15, 1.1, PZ + 7.1, PX + 18, 1.9, PZ + 7.9, 'cut_copper'], [72, 1, PZ + 3.6, 72.6, 2.6, PZ + 5.4, 'copper_block'], [PX + 17.4, 1, PZ + 6.6, PX + 18, 3.6, PZ + 8.4, 'copper_block']]);
  text([72.3, 2.9, PZ + 4.5], 'bill', 0.4, 'ПАР', { c: '#fff', bg: '#15191d' }); text([PX + 17.7, 3.95, PZ + 7.5], 'bill', 0.4, 'ВЫТЯЖКА', { c: '#fff', bg: '#15191d' });
  for (let y = 0; y < PI.h; y++) for (let x = 0; x < PI.w; x++) {
    const cx = PX + 3 * x + 1.5, cz = PZ + 3 * y + 1.5, m = PI.mask[y][x];
    draw([cx - 1.42, 1, cz - 1.42, cx + 1.42, 1.06, cz + 1.42, 'gray_concrete']);
    for (const [on, n] of [[true, 'cut_copper'], [false, 'oxidized_cut_copper']]) {
      const parts = [[-0.45, 0.1, -0.45, 0.45, 0.8, 0.45, n]]; if (m & 1) parts.push([-0.32, 0.15, -1.45, 0.32, 0.7, -0.45, n]); if (m & 2) parts.push([0.45, 0.15, -0.32, 1.45, 0.7, 0.32, n]); if (m & 4) parts.push([-0.32, 0.15, 0.45, 0.32, 0.7, 1.45, n]); if (m & 8) parts.push([-1.45, 0.15, -0.32, -0.45, 0.7, 0.32, n]);
      draw(parts, () => ({ r: [0, -S.rot[y][x] * Math.PI / 2, 0], show: lit.has(x + ',' + y) === on, sp: 9 }), [cx, 1, cz]);
    }
    ent({ id: `pp${x}_${y}`, name: () => (S.steam ? 'Труба под паром' : 'Кусок трубы: повернуть'), b: [cx - 1.4, 1, cz - 1.4, cx + 1.4, 1.85, cz + 1.4], use() {
      if (S.steam) return; if (!S.wheel) { ui.sfx('bad'); ui.say('Руками не повернуть, нужен штурвал', 'bad'); return; }
      S.rot[y][x]++; ui.sfx('valve'); flow(); if (tight) { S.steam = 1; Q.ok('Пар ушёл в вытяжку: главный коллектор и трубный зал свободны'); } else Q.leak = Q.now;
    } });
  }
  panel('pumpReset', 'Пульт насосной: вернуть трубы', 98.5, 1.4, 38.2, WEST, () => { if (S.steam) return; S.rot = PI.rot.map((r) => r.slice()); flow(); ui.sfx('valve'); ui.say('Трубы возвращены'); }, () => S.steam); draw([98.45, 1, 37.7, 98.8, 2.4, 38.7, 'polished_deepslate']);
  note('pumpNote', 'Памятка насосной', 92.2, 37.2, 'Насосная', '<p>Пар входит слева, вытяжка справа. Поворачивайте куски труб штурвалом, пока пар не дойдёт до вытяжки. Открытых концов остаться не должно, в дело идут все двадцать кусков.</p><p>Чистая медь — пар дошёл, зелёная — ещё нет.</p>', { note: 'Насосная: провести пар слева направо через все 20 кусков' });
  for (const n of ['steam1', 'steam2', 'steamH']) { const b = K[n].box; Q.solids.push(() => (S.steam ? null : cells(b))); Q.steam.push({ box: [b[0] + 0.1, 1, b[1], b[2] + 0.9, 3.9, b[3] + 1], on: () => !S.steam }); }
  note('p1', 'Метка на трубе', 76.2, 2.2, 'Метка', '<p>Мелом: «сюда не ходить».</p>'); note('p2', 'Пустой ящик', 88.2, 18.2, 'Ящик', '<p>Пусто. Кто-то был здесь раньше.</p>');
  paper('fragP', FRAG, [112.2, 1, 2.2, 112.8, 1.05, 2.8], FRAG, '<p>Кусок схемы: на нём решётка и лестница.</p>', { then: () => fragment('pipes') });

  // ================= депо
  const C = P.cart, T = P.tracks, tx = (c) => T.x + T.dx * c, lz = (l) => T.z + T.dz * l + 0.5;
  const route = () => { let l = C.start; const pts = [[T.x + 1.5, lz(l)], [tx(0), lz(l)]]; for (let c = 0; c < C.cols; c++) { const n = l + (S.sw[c] ? C.dl[c] : 0); if (n < 0 || n >= C.lanes) { pts.push([tx(c) - 1.5, lz(l)]); return [pts, false]; } l = n; if (C.block.some((b) => b[0] === c && b[1] === l)) { pts.push([tx(c + 1) + 2.6, lz(l)]); return [pts, false]; } pts.push([tx(c + 1) + 1, lz(l)]); } if (l !== C.goal) { pts.push([tx(C.cols) - 0.5, lz(l)]); return [pts, false]; } return [[...pts, ...P.exit.map(([x, z]) => [x + 0.5, z + 0.5])], true]; };
  for (let c = 0; c < C.cols; c++) {
    const x = tx(c) - 1.5; draw([x - 0.2, 1, 68.2, x + 0.2, 1.9, 68.6, 'polished_deepslate']); Q.solids.push(() => [x - 0.3, 1, 68.1, x + 0.3, 2.1, 68.7]);
    lever('sw' + c, () => `Стрелка ${c + 1}: ${S.sw[c] ? (C.dl[c] < 0 ? 'на путь дальше' : 'на путь ближе') : 'прямо'}`, [x - 0.35, 1.9, 68.1, x + 0.35, 2.1, 68.7], UP, () => S.sw[c], () => { if (run) return; S.sw[c] = !S.sw[c]; ui.sfx('click'); });
    text([x, 1.5, 68.62], SOUTH, 0.3, () => `${c + 1} ${S.sw[c] ? (C.dl[c] < 0 ? '↖' : '↙') : '←'}`, { c: '#fff', bg: '#23272c' }); text([x, 1.5, 68.18], NORTH, 0.3, String(c + 1), { c: '#fff', bg: '#23272c' });
    for (let l = 0; l < C.lanes; l++) if (l + C.dl[c] >= 0 && l + C.dl[c] < C.lanes) { const ang = Math.atan2(C.dl[c] * T.dz, 3.2), len = Math.hypot(T.dz, 3.2) / 2; draw([[-len, 0.07, -0.42, len, 0.12, -0.28, 'iron_block'], [-len, 0.07, 0.28, len, 0.12, 0.42, 'iron_block']], () => ({ show: S.sw[c], r: [0, ang, 0] }), [tx(c) - 1.2, 1, lz(l) + C.dl[c] * T.dz / 2]); }
  }
  let run = null; const home = [T.x + 1.5, lz(C.start)], cart = { p: home.slice(), a: 0 };
  draw([[-1.1, 0.35, -0.55, 1.1, 1.3, 0.55, 'iron_block'], [-0.95, 1.3, -0.4, 0.95, 1.55, 0.4, 'raw_iron_block'], [-0.9, 0.05, -0.6, -0.4, 0.4, 0.6, 'black_concrete'], [0.4, 0.05, -0.6, 0.9, 0.4, 0.6, 'black_concrete']], () => ({ p: [cart.p[0] - home[0], 0, cart.p[1] - home[1]], r: [0, cart.a, 0], show: !S.rubE, sp: 60 }), [home[0], 1, home[1]]);
  const launch = () => { const [pts, good] = route(); run = { pts, good, i: 0, wait: 0 }; ui.sfx('cart'); };
  panel('launch', () => (S.rubE ? 'Пульт депо' : 'Пуск вагонетки'), 128.5, 1.4, 68.2, NORTH, () => { if (S.rubE || run) return; launch(); }, () => S.rubE); draw([128, 1, 68.15, 129, 2.5, 68.5, 'polished_deepslate']);
  text([128.5, 2.75, 68.1], NORTH, 0.3, 'ПУСК', { c: '#fff', bg: '#c8342a' });
  Q.ticks.push((dt) => {
    if (!run) return; if (run.wait > 0) { run.wait -= dt; if (run.wait <= 0) { cart.p = home.slice(); cart.a = 0; run = null; } return; }
    let step = dt * (run.i > C.cols ? 11 : 7); while (step > 0 && run.i < run.pts.length) { const t = run.pts[run.i], dx = t[0] - cart.p[0], dz = t[1] - cart.p[1], d = Math.hypot(dx, dz); if (d > 0.01) cart.a = -Math.atan2(dz, dx); if (d <= step) { cart.p = t.slice(); step -= d; run.i++; } else { cart.p[0] += dx / d * step; cart.p[1] += dz / d * step; step = 0; } }
    if (run.i >= run.pts.length) { if (run.good) { run = null; S.rubE = 1; ui.sfx('crash'); Q.fx?.('dust', [111.5, 2, 51.5]); ui.say('Вагонетка пробила завал: средний тоннель снова свободен', 'ok'); } else { run.wait = 1.4; ui.sfx('crash'); ui.say('Тупик. Вагонетка вернулась на старт', 'bad'); } }
  });
  Q.cartBusy = () => !!run;
  const RB = K.rubE.box; draw(rubble(RB, 3.6), () => ({ show: !S.rubE })); Q.solids.push(() => (S.rubE ? null : cells(RB)));
  note('cartNote', 'Инструкция депо', 126.4, 66.2, 'Депо', '<p>Вагонетка идёт справа налево, с востока на запад. У каждой стрелки рычаг: либо прямо, либо на соседний путь. Стрелка действует на всех путях своего столбца.</p><p>Красные упоры стоят в тупиках. Выезд к среднему тоннелю — в конце самого дальнего от рычагов пути.</p>', { note: 'Депо: шесть стрелок, выезд в конце дальнего пути' });

  // ================= вентиляторы
  const fanPhase = (f) => (Q.now + f.ph) % P.fanT, open = (f) => fanPhase(f) < P.fanOpen;
  Q.fanOpen = (i) => open(P.fans[i]) && fanPhase(P.fans[i]) < P.fanOpen - 0.8;
  P.fans.forEach((f, i) => {
    const c = [f.x + 0.5, 2, f.y + 0.5]; let a = 0, last = 0;
    draw([[f.x + 0.3, 1, f.y - 1, f.x + 0.7, 1.08, f.y + 2, 'yellow_concrete'], [f.x + 0.3, 2.92, f.y - 1, f.x + 0.7, 3, f.y + 2, 'yellow_concrete'], [f.x + 0.3, 1, f.y - 1, f.x + 0.7, 3, f.y - 0.9, 'yellow_concrete'], [f.x + 0.3, 1, f.y + 1.9, f.x + 0.7, 3, f.y + 2, 'yellow_concrete']]);
    draw([[-0.08, -0.95, -0.16, 0.08, 0.95, 0.16, 'iron_block'], [-0.07, -0.16, -0.95, 0.07, 0.16, 0.95, 'iron_block'], [-0.15, -0.2, -0.2, 0.15, 0.2, 0.2, 'gray_concrete']], () => { const dt = Math.min(0.1, Q.now - last); last = Q.now; a += dt * (open(f) ? 0.6 : 16); return { r: [a, 0, 0], sp: 999 }; }, c);
    for (const s of [0.22, 0.72]) { draw([f.x + s, 2.6, f.y + 1.5, f.x + s + 0.06, 2.85, f.y + 1.75, 'redstone_block'], () => ({ show: !open(f), glow: 1 })); draw([f.x + s, 2.6, f.y + 1.5, f.x + s + 0.06, 2.85, f.y + 1.75, 'lime_concrete'], () => ({ show: open(f), glow: 1 })); }
    Q.solids.push(() => (open(f) ? null : Q.inRect([f.x, f.y - 1, f.x, f.y + 1]) ? null : [f.x + 0.3, 1, f.y - 1, f.x + 0.7, 3, f.y + 2]));
    Q.ticks.push(() => { const p = Q.player.p; if (fanPhase(f) > P.fanOpen + 0.3 && p[0] > f.x + 0.05 && p[0] < f.x + 0.95 && Math.abs(p[2] - f.y - 0.5) < 1.6) { ui.sfx('crash'); ui.hurt?.(); ui.say('Лопасти отбросили вас назад', 'bad'); Q.teleport([p[0] > f.x + 0.5 || !Q.player.vx || Q.player.vx < 0 ? f.x + 3.5 : f.x - 2.5, 1, f.y + 0.5]); } });
    void i;
  });

  // ================= рубильники и решётка
  L.props.filter((p) => p.k === 'switch').forEach((p) => {
    const b = [p.x + 0.1, 1.2, p.y + 0.1, p.x + 0.45, 2.4, p.y + 0.9]; draw([[p.x, 1, p.y, p.x + 0.3, 2.7, p.y + 1, 'copper_block']]);
    lever('switch' + p.n, () => (S.grate ? 'Рубильник включён' : `Рубильник ${p.n + 1}`), b, EAST, () => S.grate || Q.now - S.sws[p.n] < P.limit, () => {
      if (S.grate) return; if (!S.board) { ui.sfx('bad'); ui.say('Что он включает, непонятно. Сначала соберите схему в диспетчерской', 'bad'); return; }
      S.sws[p.n] = Q.now; ui.sfx('power'); if (Q.now - S.sws[1 - p.n] < P.limit) { S.grate = 1; Q.ok('Решётка к лестнице открыта'); } else ui.say(`Первый включён. На второй ${P.limit} секунд`, 'ok');
    });
    Q.solids.push(() => [p.x, 1, p.y, p.x + 0.45, 2.7, p.y + 1]);
  });
  Q.timer = () => { if (S.grate) return null; const t = Math.max(...S.sws.map((v) => P.limit - Q.now + v)); return t > 0 ? { t, label: 'Второй рубильник' } : null; };
  const GB = K.grate.box, bars = []; for (let x = GB[0]; x < GB[2] + 1; x += 0.3) bars.push([x + 0.05, 1, GB[1] + 0.4, x + 0.15, 4, GB[1] + 0.6, 'iron_block']); bars.push([GB[0], 1.6, GB[1] + 0.35, GB[2] + 1, 1.75, GB[1] + 0.65, 'iron_block'], [GB[0], 3.2, GB[1] + 0.35, GB[2] + 1, 3.35, GB[1] + 0.65, 'iron_block']);
  gateUp('grate', GB, () => S.grate, bars);
  text([150.5, 3.3, 21.04], SOUTH, 0.3, () => { const t = Q.timer(); return t ? String(Math.ceil(t.t)) : null; }, { c: '#ff8a5c', bg: '#15191d' });

  // ================= скалковый разлом: шум и зомби-вардены
  const SC = Q.room('sculk'), wool = new Set(P.wool.map(([x, z]) => ck(x, z))), sens = P.sensors;
  for (const [x, z] of [[132.5, 10.5], [160.5, 14.5], [141.5, 2.5]]) { let c = null; for (let r = 0; r < 8 && !c; r++) for (let a = -r; a <= r && !c; a++) for (let b = -r; b <= r && !c; b++) { const u = Math.floor(x) + a, v = Math.floor(z) + b; if (!wool.has(ck(u, v)) && u > 121 && v > 1 && v < 17 && world.free(u, v)) c = [u + 0.5, 1, v + 0.5]; } if (c) Q.mobs.push({ p: c.slice(), home: c, yaw: 0, anim: 'idle', t: 0, path: null }); }
  Q.inSculk = () => Q.inRect(SC) && S.grate;
  Q.ticks.push((dt) => {
    const p = Q.player.p, pl = Q.player;
    if (!Q.inSculk() || S.down) { S.noise = Math.max(0, S.noise - dt * 30); for (const m of Q.mobs) if (m.chase) { m.chase = 0; m.p = m.home.slice(); m.anim = 'idle'; } return; }
    S.sculkSeen = 1; const on = wool.has(ck(Math.floor(p[0]), Math.floor(p[2]))), loud = pl.speed > 0.4 && !on && !pl.sneak, close = sens.some(([x, z]) => Q.near(x + 0.5, z + 0.5, 5));
    S.noise = Math.max(0, Math.min(100, S.noise + (loud ? dt * (pl.speed > 5 ? 55 : 30) * (close ? 1.7 : 1) : pl.air && !on ? dt * 20 : -dt * 14)));
    for (const m of Q.mobs) {
      m.t += dt; const d = Math.hypot(m.p[0] - p[0], m.p[2] - p[2]);
      if (!m.chase && S.noise >= 99 && d < 45 && !Q.mobs.some((o) => o.chase)) { m.chase = 1; m.quiet = 0; ui.sfx('growl'); ui.say('Вас услышали! Замрите или бегите по серой шерсти', 'bad'); }
      if (!m.chase) { m.anim = 'idle'; continue; }
      m.quiet = S.noise < 35 ? m.quiet + dt : 0; if (m.quiet > 4) { m.chase = 0; ui.say('Он потерял след'); continue; }
      if (d < 1.2) { m.chase = 0; m.p = m.home.slice(); S.noise = 0; ui.sfx('growl'); ui.hurt?.(); ui.say('Вас поймали. Вы очнулись у решётки', 'bad'); Q.teleport([150.5, 1, 22.5]); continue; }
      m.re = (m.re || 0) - dt; if (m.re <= 0 || !m.path) { m.re = 0.6; m.path = world.path([Math.floor(m.p[0]), Math.floor(m.p[2])], [Math.floor(p[0]), Math.floor(p[2])], false, 6000); m.path?.shift(); }
      const n = m.path?.[0], t = n ? [n[0] + 0.5, n[1] + 0.5] : [p[0], p[2]], dx = t[0] - m.p[0], dz = t[1] - m.p[2], l = Math.hypot(dx, dz) || 1, v = 3.4 * dt; if (l < v + 0.1) m.path?.shift(); m.p[0] += dx / l * Math.min(v, l); m.p[2] += dz / l * Math.min(v, l); m.yaw = Math.atan2(-dx, -dz); m.anim = 'walk';
    }
  });
  draw([150.2, 1, 21.2, 150.8, 1.05, 21.7, 'white_concrete', '#f2ead2']);
  ent({ id: 'sculkNote', name: 'Записка у решётки', b: [150, 1, 21, 151, 1.3, 22], use() { S.sculkNote = 1; Q.note('Разлом: серая шерсть глушит шаги, на корточках тоже тихо'); ui.doc({ title: 'Разлом', html: '<p>Они слепые, но слышат шаги. <b>Серая шерсть</b> глушит их, мы выложили тропу до лестницы. Где её нет, идите <b>на корточках</b>.</p>' }); } });
  Q.ticks.push(() => { if (!S.down && Q.player.p[1] < -1.5 && Q.player.p[0] > 173) { S.down = 1; ui.finish(2); } });
  text([172.97, 4.3, 3.5], WEST, 0.4, 'ЛЕСТНИЦА ↓', { c: '#c8a8ff', bg: '#15191d' });

  // ================= шаги
  const set = (o) => Object.assign(S, o);
  const solvePipes = () => { S.rot = PI.rot.map((r) => r.map(() => 0)); flow(); S.steam = 1; };
  Q.solvePipes = solvePipes; Q.isTight = () => tight;
  Q.steps.push(
    { id: 'safe', title: 'Лифт застрял', goal: 'Найдите диспетчерскую и осмотрите доску со схемой', hint: 'Выйдите из лифта и поверните направо, следующая дверь ведёт через тамбур в диспетчерскую.', done: () => S.boardSeen, bot: ['board'] },
    { id: 'store', at: [73.5, 60.5, Math.PI / 2], title: 'Склад: тележка', goal: 'Довезите красную тележку до буфера в западной стене', hint: 'Жёлтая полоса на ящике показывает, куда он ездит. Сначала освободите место для длинных ящиков, поперечные отгоняйте к краям.', done: () => S.trolley, bot: ['STORE'], solve() { S.crate = ST.path[ST.path.length - 1].slice(); S.trolley = 1; fragment('store'); } },
    { id: 'flood', title: 'Затопленный коллектор', goal: 'Доберитесь по мосткам до ящика на дальнем острове', hint: 'По красным мосткам на первый остров, там рычаг. По бирюзовым дальше, на втором острове снова рычаг, и красные доведут до ящика.', done: () => S.gloves, bot: ['wl1', 'wl2', 'chest'], solve() { S.gloves = 1; Q.give('Диэлектрические перчатки'); fragment('flood'); S.water = 'red'; } },
    { id: 'wheel', title: 'Нижний тоннель: штурвал', goal: 'Найдите инструмент для труб в нижнем тоннеле', hint: 'Нижний тоннель, на восток до завала: там стоит тележка ремонтников.', done: () => S.wheel, bot: ['wl2', 'wl1', 'wheel'] },
    { id: 'cables', at: [26.5, 47.5, 0], title: 'Кабельная: шесть кабелей', goal: 'Соедините шесть пар клемм, кабели не должны касаться', hint: 'Начните с кабелей, чьи клеммы в тупиках у стен: у них меньше всего путей. Если двум кабелям нужен один проход, один из них идёт в обход.', done: () => S.power, bot: ['CABLES'], solve() { S.cab = P.cables.map((c) => c.way.map((q) => q.slice())); S.carry = null; cabV++; S.power = 1; fragment('cables'); } },
    { id: 'collapse', at: [26.5, 10.5, Math.PI / 2], title: 'Обрушение: завал', goal: 'Разберите завал по числам и заберите обрывок', hint: 'Если вокруг единицы остался один камень, он шаткий. Если шаткие вокруг числа уже помечены, остальные можно разбирать.', done: () => S.frag.collapse, bot: ['MINES', 'fragC'], solve() { S.stone = M.order.filter((c) => c[2]).map((c) => c[0] + c[1] * M.w); S.dig = 1; S.fragC = 1; fragment('collapse'); } },
    { id: 'pumps', at: [94.5, 37.5, Math.PI / 2], title: 'Насосная: куда уходит пар', goal: 'Проведите пар по трубам до вытяжки', hint: 'Начните с углов и краёв: там кусок может стоять только одним способом, трубы не смотрят за край поля.', done: () => S.steam, bot: ['PIPES'], solve: solvePipes },
    { id: 'pipes', title: 'Трубный зал', goal: 'Найдите последний обрывок в трубном зале', hint: 'Дальний северо-восточный угол зала.', done: () => S.frag.pipes, bot: ['fragP'], solve() { S.fragP = 1; fragment('pipes'); } },
    { id: 'depot', at: [129.5, 66.5, Math.PI / 2], title: 'Депо: стрелки', goal: 'Отправьте вагонетку к выезду и пробейте завал', hint: 'Переведите стрелки ' + C.good.map((b, i) => (b ? i + 1 : 0)).filter(Boolean).join(', ') + ', остальные оставьте прямо.', done: () => S.rubE, bot: ['CART'], solve() { S.rubE = 1; run = null; } },
    { id: 'scheme', title: 'Собрать схему', goal: 'Вернитесь в диспетчерскую и сложите пять обрывков', hint: 'Через пробитый завал по среднему тоннелю на запад.', done: () => S.board, bot: ['board'], solve() { for (const k of Object.keys(spots)) S.frag[k] = 1; S.board = 1; S.boardSeen = 1; } },
    { id: 'switches', at: [50.5, 10.5, Math.PI / 2], title: 'Два рубильника', goal: `Включите оба рубильника за ${P.limit} секунд: запад и восток этажа`, hint: 'Первый — в обрушении, у западной стены. Бегите по главному коллектору на восток, вход в вентиляцию из восточного хода. Вентилятор проходите, когда лампа зелёная.', done: () => S.grate, bot: ['SWITCHES'], solve() { S.grate = 1; } },
    { id: 'sculk', at: [150.5, 23.5, 0], title: 'Скалковый разлом', goal: 'Пройдите тихо: серая шерсть и корточки', hint: 'Держитесь серой шерсти и не бегите мимо неё. Зажмите Shift, если тропа прерывается.', done: () => S.down, bot: ['SCULK'], solve() { Q.teleport([168.5, 1, 2.5]); } },
  );
  void set; void SOUTH;
  placeBooks(Q, 1);
  return Q;
}
