// Лаборатория: твёрдый мир без three.js — столкновения, ход игрока, луч взгляда и поиск пути.
// Им пользуются и сайт, и проверка tools/lab/play.mjs, которая сама проходит оба этажа.
import { parseState, shapeOf } from '../structblocks.js';

const PASS = /^(water|rail|sculk_sensor|light)$/;
export const R = 0.3, STEP = 0.6, REACH = 4.6;

export class World {
  /** blocks: { palette, n, x, y, z, p } — файл lab__floorN.bin; floor — этаж из lab.json */
  constructor(blocks, floor) {
    this.floor = floor; const [W, D] = floor.size;
    this.W = W; this.D = D; this.y0 = -8; this.H = 20;
    this.grid = new Uint16Array(W * D * this.H);
    this.pal = [null, ...blocks.palette.map((e) => { const name = e.split('[')[0]; return { name, solid: !PASS.test(name), boxes: shapeOf(name, parseState(e)) }; })];
    for (let i = 0; i < blocks.n; i++) this.grid[this.at(blocks.x[i], blocks.y[i], blocks.z[i])] = blocks.p[i] + 1;
    this.statics = new Map();
    for (const b of floor.solids) for (let x = Math.floor(b[0]); x < b[3]; x++) for (let z = Math.floor(b[2]); z < b[5]; z++) { const k = x + z * W; if (!this.statics.has(k)) this.statics.set(k, []); this.statics.get(k).push(b); }
    this.dyn = [];                                  // коробки подвижных преград, их каждый кадр отдаёт сценарий
  }
  at(x, y, z) { return ((y - this.y0) * this.D + z) * this.W + x; }
  block(x, y, z) { return x < 0 || z < 0 || x >= this.W || z >= this.D || y < this.y0 || y >= this.y0 + this.H ? null : this.pal[this.grid[this.at(x, y, z)]]; }
  /** Все твёрдые коробки, которые задевает параллелепипед. */
  hits(x0, y0, z0, x1, y1, z1) {
    const out = [], add = (b) => { if (x0 < b[3] && x1 > b[0] && y0 < b[4] && y1 > b[1] && z0 < b[5] && z1 > b[2]) out.push(b); };
    for (let x = Math.floor(x0); x < x1; x++) for (let z = Math.floor(z0); z < z1; z++) {
      for (let y = Math.floor(y0); y < y1; y++) {
        const b = this.block(x, y, z);
        if (b && b.solid) { if (b.boxes) for (const q of b.boxes) add([x + q[0], y + q[1], z + q[2], x + q[3], y + q[4], z + q[5]]); else add([x, y, z, x + 1, y + 1, z + 1]); }
      }
      const s = this.statics.get(x + z * this.W); if (s) s.forEach(add);
    }
    this.dyn.forEach(add);
    return out;
  }
  body(p, h) { return this.hits(p[0] - R, p[1], p[2] - R, p[0] + R, p[1] + h, p[2] + R); }
  /** Сдвиг игрока: по осям, со ступенькой до 0.6 блока. Меняет p и v, возвращает { ground, wall }. */
  move(p, v, dt, h) {
    const E = 1e-4; let ground = false, wall = false;
    const dy = v[1] * dt; p[1] += dy;
    for (const b of this.body(p, h)) { if (dy <= 0) { if (b[4] - p[1] <= Math.max(0.3, -dy + 0.05)) { p[1] = Math.max(p[1], b[4]); ground = true; v[1] = 0; } } else { p[1] = Math.min(p[1], b[1] - h - E); v[1] = 0; } }
    if (!ground && v[1] <= 0 && this.body([p[0], p[1] - 0.02, p[2]], h).length && !this.body(p, h).length) ground = true;
    for (const a of [0, 2]) {
      const d = v[a] * dt; if (!d) continue;
      const was = p[a]; p[a] += d; let hit = this.body(p, h);
      if (hit.length && ground) {
        const top = Math.max(...hit.map((b) => b[4]));
        if (top - p[1] <= STEP && !this.body([p[0], top + E, p[2]], h).length) { p[1] = top + E; hit = []; }
      }
      if (hit.length) { p[a] = d > 0 ? Math.min(...hit.map((b) => b[a])) - R - E : Math.max(...hit.map((b) => b[a + 3])) + R + E; if ((p[a] - was) * d < 0) p[a] = was; wall = true; }
    }
    return { ground, wall };
  }
  /** Расстояние по лучу до непрозрачного блока (мебель не считается: предметы лежат на ней). */
  ray(o, d, max) {
    const c = o.map(Math.floor), s = d.map(Math.sign), t = d.map((v, i) => (v > 0 ? (c[i] + 1 - o[i]) / v : v < 0 ? (c[i] - o[i]) / v : Infinity)), dt = d.map((v) => (v ? Math.abs(1 / v) : Infinity));
    for (let dist = 0; dist < max;) {
      const b = this.block(...c); if (b && b.solid && !b.boxes && !/glass/.test(b.name)) return dist;
      const a = t[0] < t[1] && t[0] < t[2] ? 0 : t[1] < t[2] ? 1 : 2;
      dist = t[a]; c[a] += s[a]; t[a] += dt[a];
    }
    return max;
  }
  /** Можно ли стоять в клетке. low — мебель и ящики до 1.2 блока считаются проходимыми (через них прыгают). */
  free(x, z, low) {
    const h = this.hits(x + 0.2, 1.05, z + 0.2, x + 0.8, 2.75, z + 0.8);
    if (h.some((b) => !(low && b[4] <= 2.2))) return false;
    return this.hits(x + 0.3, 0.4, z + 0.3, x + 0.7, 0.99, z + 0.7).length > 0 || low === 2;
  }
  /** Путь по клеткам [x, z] волной; goal — функция или клетка. Возвращает список клеток или null. */
  path(from, goal, low, limit = 20000) {
    const ok = typeof goal === 'function' ? goal : (x, z) => x === goal[0] && z === goal[1];
    const key = (x, z) => x + z * this.W, prev = new Map([[key(...from), null]]), q = [from];
    for (let i = 0; i < q.length && i < limit; i++) {
      const [x, z] = q[i];
      if (ok(x, z)) { const out = []; for (let c = q[i]; c; c = prev.get(key(...c))) out.push(c); return out.reverse(); }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [x + a, z + b], k = key(...n); if (!prev.has(k) && this.free(n[0], n[1], low)) { prev.set(k, q[i]); q.push(n); } }
    }
    return null;
  }
}

/** Расстояние вдоль луча до коробки или Infinity. */
export function rayBox(o, d, b) {
  let t0 = 0, t1 = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < b[i] || o[i] > b[i + 3]) return Infinity; continue; }
    const a = (b[i] - o[i]) / d[i], c = (b[i + 3] - o[i]) / d[i]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
  }
  return t0 <= t1 ? t0 : Infinity;
}
