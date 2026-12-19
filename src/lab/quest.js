// Лаборатория, общий каркас этажа: предметы, двери, шаги, записи. Без three.js — тот же код проходит бот tools/lab/play.mjs.
// Этаж (floor1.js, floor2.js) собирает объект Q:
//   ents  — до чего можно дотянуться: { id, name, b: [x0,y0,z0,x1,y1,z1] | () => b, use(), alt?(), on?() }
//   dyn   — подвижные группы коробок:  { boxes: [[x0,y0,z0,x1,y1,z1, блок, '#цвет'?]], at: пивот, get: () => ({ p, r, show, glow }) }
//   texts — надписи в мире:            { p, f, h, c, bg, get: () => строка | null }
//   steps — шаги: { id, title, goal, hint, done(), bot: [...], solve?() }; bot — как пройти: id предмета, [id, ответ] или функция
export const SOUTH = 0, WEST = 1, NORTH = 2, EAST = 3, UP = 4;

export function createQuest(L, world, ui, saved) {
  const S = saved || { open: {}, items: [], notes: [], t: 0 };
  const Q = { L, world, ui, S, ents: [], dyn: [], texts: [], steps: [], solids: [], ticks: [], steam: [], mobs: [], now: 0, lock: 0, player: { p: [...L.spawn.slice(0, 3)], yaw: 0, sneak: false, speed: 0 }, power: () => 0 };
  const byId = new Map();

  Q.prop = (k, x, z) => L.props.find((p) => p.k === k && (x === undefined || (p.x === x && p.y === z)));
  /** Коробка в осях предмета (lx вдоль ширины, lz от спинки к лицу, y от пола) -> мир. */
  Q.box = (p, x0, y0, z0, x1, y1, z1, f = p.f) => {
    const { x, y: z, w, h: d } = p, tr = (lx, lz) => [[x + lx, z + lz], [x + w - lz, z + lx], [x + w - lx, z + d - lz], [x + lz, z + d - lx]][f];
    const a = tr(x0, z0), b = tr(x1, z1);
    return [Math.min(a[0], b[0]), 1 + y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), 1 + y1, Math.max(a[1], b[1])];
  };
  /** Коробка на стене: (x, z) — точка на плоскости стены, f — куда смотрит. */
  Q.wall = (x, y, z, f, w, h, t = 0.12) => (f === SOUTH ? [x - w / 2, y, z, x + w / 2, y + h, z + t] : f === NORTH ? [x - w / 2, y, z - t, x + w / 2, y + h, z] : f === EAST ? [x, y, z - w / 2, x + t, y + h, z + w / 2] : [x - t, y, z - w / 2, x, y + h, z + w / 2]);
  /** Точка чуть перед лицом коробки — сюда вешается надпись. */
  Q.front = (b, f, up = 0.5, side = 0.5) => { const y = b[1] + (b[4] - b[1]) * up, mx = b[0] + (b[3] - b[0]) * side, mz = b[2] + (b[5] - b[2]) * side; return f === SOUTH ? [mx, y, b[5] + 0.015] : f === NORTH ? [mx, y, b[2] - 0.015] : f === EAST ? [b[3] + 0.015, y, mz] : f === WEST ? [b[0] - 0.015, y, mz] : [mx, b[4] + 0.015, mz]; };
  Q.grow = (b, e) => [b[0] - e, b[1] - e, b[2] - e, b[3] + e, b[4] + e, b[5] + e];
  Q.ent = (e) => { Q.ents.push(e); byId.set(e.id, e); return e; };
  Q.draw = (boxes, get, at) => {
    let list = Array.isArray(boxes[0]) ? boxes : [boxes];
    // пивот задан, а коробки в мировых координатах (ближе к пивоту, чем к нулю) — переводим в свои оси
    if (at) { const b = list[0], c = [0, 1, 2].map((i) => (b[i] + b[i + 3]) / 2); if (Math.hypot(...c.map((v, i) => v - at[i])) < Math.hypot(...c)) list = list.map((q) => [q[0] - at[0], q[1] - at[1], q[2] - at[2], q[3] - at[0], q[4] - at[1], q[5] - at[2], ...q.slice(6)]); }
    const d = { boxes: list, at: at || null, get: get || null }; Q.dyn.push(d); return d;
  };
  Q.text = (p, f, h, get, o = {}) => Q.texts.push({ p, f, h, get: typeof get === 'function' ? get : () => get, ...o });
  /** Модель из библиотеки, которая может пропадать: m — как в L.models, show() — видна ли. */
  Q.things = []; Q.thing = (m, show) => { Q.things.push({ m, show }); };
  Q.byId = byId;

  // ---------- предметы и записи
  Q.has = (n) => S.items.includes(n);
  Q.give = (n) => { if (!Q.has(n)) { S.items.push(n); ui.sfx('item'); ui.say(`Получено: ${n}`, 'ok'); } };
  Q.take = (n) => { S.items = S.items.filter((i) => i !== n); };
  Q.note = (t) => { if (!S.notes.includes(t)) { S.notes.push(t); ui.note?.(t); } };
  Q.bad = (t, sec = 6) => { Q.lock = Q.now + sec; ui.sfx('bad'); ui.say(`${t} Пауза ${sec} с.`, 'bad'); };
  Q.busy = () => { if (Q.lock > Q.now) { ui.say(`Подождите ещё ${Math.ceil(Q.lock - Q.now)} с`, 'bad'); return true; } return false; };
  Q.ok = (t) => { ui.sfx('ok'); if (t) ui.say(t, 'ok'); };
  /** Бумага: лежит или висит, при чтении ставит флаг и пишет строку в блокнот. */
  Q.paper = (id, name, b, title, html, o = {}) => {
    if (o.model) Q.thing(o.model, () => true); else Q.draw([...b, o.block || 'white_concrete', o.tint || '#f2ead2']);
    Q.ent({ id, name, b: Q.grow(b, 0.12), use() { S[id] = 1; if (o.note) Q.note(o.note); ui.sfx('paper'); ui.doc({ title, html: typeof html === 'function' ? html() : html }); o.then?.(); }, on: o.on });
  };
  /** Записка в осях предмета: плашмя на столе. */
  Q.deskPaper = (id, p, lx, name, title, html, o) => { const D = p.f % 2 ? p.w : p.h; Q.paper(id, name, Q.box(p, lx, 0.9, D - 0.75, lx + 0.5, 0.93, D - 0.15), title, html, o); };

  // ---------- двери из целых блоков: механические раздвигают поршни (по блоку за толчок), обычные исчезают
  Q.opened = (id) => !!S.open[id];
  Q.unlock = (id) => { if (!S.open[id]) { S.open[id] = 1; ui.sfx('door'); } };
  Q.door = (id, box, axis, mech) => {
    const [x1, z1, x2, z2] = box, along = axis === 'x', a0 = along ? z1 : x1, n = (along ? z2 - z1 : x2 - x1) + 1, line = Math.floor((along ? x1 + x2 : z1 + z2) / 2), half = n >> 1;
    const cell = (k, y, h, b) => (along ? [line, y, a0 + k, line + 1, y + h, a0 + k + 1, b] : [a0 + k, y, line, a0 + k + 1, y + h, line + 1, b]);
    let t0 = S.open[id] ? -99 : null; const since = () => { if (!S.open[id]) { t0 = null; return -1; } t0 ??= Q.now; return Q.now - t0; };
    for (let k = 0; k < n; k++) {
      const s = k < half ? -1 : 1, way = s < 0 ? half : n - half, band = k === half - 1 || k === half ? 'yellow_concrete' : 'black_concrete';
      const col = mech ? [cell(k, 1, 1, 'iron_block'), cell(k, 2, 1, band), cell(k, 3, 1, 'iron_block')] : [cell(k, 1, 1, 'iron_block'), cell(k, 2, 1, 'light_blue_concrete'), cell(k, 3, 1, 'iron_block')];
      Q.draw(col, () => { const t = since(); if (!mech) return { show: t < 0.12 * (Math.abs(k - half) + 1) }; const d = t < 0 ? 0 : s * Math.min(way, Math.floor(t / 0.3) + 1); return { p: along ? [0, 0, d] : [d, 0, 0], sp: 14, show: t < way * 0.3 + 1.5 || k === half - 1 || k === half }; });   // две средние колонны встают в пазы стены и закрывают их
    }
    if (mech) for (const k of [-1, n]) Q.solids.push(() => (S.open[id] ? cell(k, 1, 3, '').slice(0, 6) : null));
    Q.solids.push(() => (S.open[id] ? null : along ? [line, 1, a0, line + 1, 4, a0 + n] : [a0, 1, line, a0 + n, 4, line + 1]));
  };
  /** Панель у двери: коробочка на стене с лампой. */
  Q.panel = (id, name, x, y, z, f, use, lit) => {
    const b = Q.wall(x, y, z, f, 0.7, 0.9), s = Q.wall(x, y + 0.45, z, f, 0.5, 0.3, 0.14), k = Q.wall(x, y + 0.1, z, f, 0.5, 0.28, 0.14);
    Q.draw([[...b, 'gray_concrete'], [...k, 'light_gray_concrete']]);
    Q.draw([...s, 'redstone_block'], () => ({ show: !lit(), glow: 1 })); Q.draw([...s, 'lime_concrete'], () => ({ show: !!lit(), glow: 1 }));
    return Q.ent({ id, name, b: Q.grow(b, 0.15), use });
  };
  /** Рычаг на стене или стойке. */
  Q.lever = (id, name, b, f, on, use) => {
    Q.draw([...b, 'gray_concrete']); const c = Q.front(b, f), ax = f % 2 ? 2 : 0, dir = [[0, 1], [-1, 0], [0, -1], [1, 0]][f], up = f === UP;
    const bar = up ? [-0.06, 0, -0.06, 0.06, 0.6, 0.06] : [ax ? 0 : -0.06, 0, ax ? -0.06 : 0, ax ? dir[0] * 0.12 : 0.06, 0.5, ax ? 0.06 : dir[1] * 0.12];
    const n = [Math.min(bar[0], bar[3]), bar[1], Math.min(bar[2], bar[5]), Math.max(bar[0], bar[3]), bar[4], Math.max(bar[2], bar[5])];
    Q.draw([[...n, 'stripped_oak_log'], [n[0] - 0.03, n[4] - 0.12, n[2] - 0.03, n[3] + 0.03, n[4] + 0.04, n[5] + 0.03, 'red_concrete']], () => ({ r: up ? [on() ? -0.6 : 0.6, 0, 0] : ax ? [on() ? 0 : Math.PI, 0, 0] : [0, 0, on() ? 0 : Math.PI], sp: 12 }), c);
    const l = up ? [c[0] - 0.12, b[4], c[2] - 0.42, c[0] + 0.12, b[4] + 0.12, c[2] - 0.2] : Q.wall(c[0], b[4] + 0.06, c[2], f, 0.24, 0.2, 0.1);
    Q.draw([...l, 'redstone_block'], () => ({ show: !on(), glow: 1 })); Q.draw([...l, 'lime_concrete'], () => ({ show: !!on(), glow: 1 }));
    Q.ent({ id, name, b: Q.grow(b, 0.15), use });
  };

  // ---------- ход
  Q.colliders = () => Q.solids.map((f) => f()).flatMap((b) => (!b ? [] : Array.isArray(b[0]) ? b : [b]));
  Q.step = () => Q.steps.find((s) => !s.done()) || null;
  Q.stepIndex = () => { const i = Q.steps.findIndex((s) => !s.done()); return i < 0 ? Q.steps.length : i; };
  Q.tick = (dt) => { Q.now += dt; S.t += dt; for (const f of Q.ticks) f(dt); world.dyn = Q.colliders(); };
  Q.near = (x, z, r) => Math.hypot(Q.player.p[0] - x, Q.player.p[2] - z) < r;
  Q.inRect = (r, p = Q.player.p) => p[0] >= r[0] && p[0] < r[2] + 1 && p[2] >= r[1] && p[2] < r[3] + 1;
  Q.room = (id) => L.rooms.find((r) => r.id === id).r;
  /** Пропустить шаг: то же, что делает игрок, но без ходьбы. */
  Q.skip = (s) => {
    Q.lock = 0;
    if (s.solve) s.solve(); else for (const a of s.bot) Q.act(a);
    world.dyn = Q.colliders();
  };
  Q.act = (a) => { if (typeof a === 'function') return a(); const [id, ans] = Array.isArray(a) ? a : [a]; const e = byId.get(id); if (!e) throw new Error('нет предмета ' + id); ui.auto(ans, () => e.use()); };
  return Q;
}
