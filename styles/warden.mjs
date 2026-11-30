// Стиль «варден / скалк»: палитра и приёмы для покраски любой модели в том же духе.
// Это не копия пикселей оригинала, а те же правила, применённые процедурно. Описание: styles/warden.md
// Использование:  node tools/agent.mjs проект.json --run styles/warden.mjs
//   или в своём скрипте:  import { paintSculk } from '../styles/warden.mjs';  paintSculk(editor, { ribs: 'body' });
//
// Главный принцип: градиенты непрерывные и связные. Цвет берётся не из 18 опорных цветов наугад,
// а с плавной кривой между ними (grad), а свечение накладывается полупрозрачно (blend) — как слои в игре.

export const PALETTE = {
  pit: '#050412', base: '#0d1217', base3: '#11151a', base2: '#111b21', base4: '#17282f',
  teal0: '#0b212a', teal1: '#062e37', teal2: '#034150', teal3: '#074857', teal4: '#0f5a66',
  bone0: '#40576c', bone1: '#6e757b', bone2: '#819988', bone3: '#a2af86', bone4: '#bbc39b', bone5: '#d1d6b6',
  glow0: '#05625d', glow1: '#009295', glow2: '#29dfeb', glow3: '#7df3f7',
};
const P = PALETTE;
/** Опорные точки главной рампы: 0 — самый светлый блик кости, 1 — основа. */
export const STOPS = [[0, P.bone5], [0.1, P.bone4], [0.2, P.bone3], [0.3, P.bone2], [0.4, P.bone1], [0.5, P.bone0], [0.6, P.teal3], [0.7, P.teal2], [0.8, P.teal1], [0.9, P.teal0], [1, P.base]];
const TEAL = [[0, P.teal4], [0.25, P.teal3], [0.5, P.teal2], [0.7, P.teal1], [0.85, P.teal0], [1, P.base]];

const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); t = Math.max(0, Math.min(1, t)); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
/** Цвет с плавной кривой между опорными точками; steps — число ступеней квантования (меньше — «пиксельнее»). */
export function grad(t, stops = STOPS, steps = 30) {
  t = Math.max(0, Math.min(1, Math.round(t * steps) / steps));
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  return stops[stops.length - 1][1];
}
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Плавный шум 0..1 с размером пятна scale пикселей. */
export function noise(x, y, scale, seed) {
  const fx = x / scale, fy = y / scale, x0 = Math.floor(fx), y0 = Math.floor(fy), sx = fx - x0, sy = fy - y0, s = (t) => t * t * (3 - 2 * t);
  const a = hash(x0, y0, seed), b = hash(x0 + 1, y0, seed), c = hash(x0, y0 + 1, seed), d = hash(x0 + 1, y0 + 1, seed);
  return a + (b - a) * s(sx) + (c - a) * s(sy) + (a - b - c + d) * s(sx) * s(sy);
}
const SIDES = ['north', 'south', 'east', 'west'];
const inside = (f, x, y) => x >= 0 && y >= 0 && x < f.w && y < f.h;
const px = (ed, f, x, y, c) => { if (inside(f, x, y)) ed.setPixel(f.x + x, f.y + y, c); };
/** Полупрозрачное наложение цвета на уже нарисованное — так делаются ореолы свечения. */
const blend = (ed, f, x, y, c, a) => { if (!inside(f, x, y)) return; const cur = ed.getPixel(f.x + x, f.y + y); if (cur) ed.setPixel(f.x + x, f.y + y, mix(cur.slice(0, 7), c, a)); };

/**
 * Основа: не сплошной цвет. Три слоя поверх тёмного тона:
 * крупные разводы (заметная разница тонов), бирюзовые «подпалины» там, где шум высокий, и редкий одиночный крап.
 * К нижнему краю грань чуть светлеет и теплеет в бирюзу — длинный хвост каймы.
 */
export function base(ed, cube, seed, r, detail = 1) {
  for (const [name, f] of Object.entries(cube.faces)) {
    const side = SIDES.includes(name);
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      const gx = f.x + x, gy = f.y + y;
      const n = noise(gx, gy, 4.5, seed) * 0.6 + noise(gx, gy, 1.9, seed + 1) * 0.4;      // разводы
      let c = mix(P.base, P.base4, Math.round(Math.max(0, n - 0.3) * 0.9 * detail * 5) / 5);
      const m = noise(gx, gy, 3.2, seed + 2);                                             // подпалины скалка
      if (m > 0.58) c = mix(c, P.teal1, Math.min(0.75, (m - 0.58) * 2.6) * Math.min(1, detail));
      if (side) c = mix(c, P.teal1, Math.pow(y / Math.max(1, f.h - 1), 2.2) * 0.45);      // хвост каймы
      const k = r() / Math.max(0.01, detail);
      if (k < 0.05) c = mix(c, P.base4, 0.7); else if (k < 0.08) c = mix(c, P.pit, 0.5); else if (k < 0.095) c = mix(c, P.teal2, 0.6); // крап
      px(ed, f, x, y, c);
    }
  }
}
/** Глубинная кожа для лица зомби: те же тёмные тона, но с уходом в синеву вместо бирюзы. */
export const DEEP_SKIN = [[0, P.base], [0.25, '#0c1a2e'], [0.5, '#10294a'], [0.72, '#153e63'], [0.88, '#1c5878'], [1, '#2a6b88']];
/**
 * Глубинная кожа: обычный тёмный скалк, слегка сдвинутый в чернильную синеву, с редкими крошечными «звёздами».
 * Отличие от обычных зомби мягкое — моб остаётся тёмным и не светлеет (skin: 'deep' в paintSculk).
 */
export function deep(ed, cube, seed, o = {}) {
  const k = o.amount ?? 0.42;
  for (const f of Object.values(cube.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const cur = (ed.getPixel(f.x + x, f.y + y) || P.base).slice(0, 7);
    const star = hash(f.x + x, f.y + y, seed + 81);
    px(ed, f, x, y, star < 0.02 ? '#3f7fb0' : star < 0.045 ? '#1f4a78' : mix(cur, '#0b1338', k));
  }
}
/** Пепельная кожа для лица зомби: от тёмной основы к серо-голубому, без бирюзы. */
export const ASH_SKIN = [[0, P.base], [0.3, '#1b2a36'], [0.55, '#2c4152'], [0.8, P.bone0], [1, '#6f8493']];
/**
 * Окаменевшая кожа: серо-голубые пластины неправильной формы, разделённые тёмными трещинами, в которых местами тлеет свет.
 * Заметно отличается от гладкого тёмного скалка обычных зомби — для особых мобов (skin: 'plates' в paintSculk).
 * Трещины идут по границам ячеек: пиксель — трещина, если он почти одинаково близок к двум соседним центрам пластин.
 */
export function plates(ed, cube, seed, o = {}) {
  const cell = o.cell ?? 3.2;
  for (const f of Object.values(cube.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const gx = f.x + x, gy = f.y + y, cx0 = Math.floor(gx / cell), cy0 = Math.floor(gy / cell);
    let d1 = 9, d2 = 9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const px0 = (cx0 + i + hash(cx0 + i, cy0 + j, seed + 71)) * cell, py0 = (cy0 + j + hash(cx0 + i, cy0 + j, seed + 72)) * cell;
      const d = Math.hypot(gx + 0.5 - px0, gy + 0.5 - py0);
      if (d < d1) { d2 = d1; d1 = d; id = hash(cx0 + i, cy0 + j, seed + 73); } else if (d < d2) d2 = d;
    }
    if (d2 - d1 < 0.75) { px(ed, f, x, y, hash(gx, gy, seed + 74) < 0.14 ? P.glow0 : mix(P.pit, P.teal1, 0.35 + hash(gx, gy, seed + 75) * 0.4)); continue; } // трещина
    const tone = 0.22 + id * 0.5 - Math.min(0.12, d1 * 0.03);                                     // у каждой пластины свой тон, к краю чуть темнее
    px(ed, f, x, y, mix('#18232d', P.bone0, Math.max(0, Math.min(1, tone))));
  }
}
/** Кайма скалка: градиент от светлой бирюзы у края вверх до основы. Высота рваная, внутри рядов тон гуляет, местами светлые блики. */
export function fringe(ed, cube, seed, r) {
  for (const face of SIDES) {
    const f = cube.faces[face]; if (!f || f.h < 6) continue;
    const maxH = Math.min(7, Math.max(3, Math.round(f.h * 0.45)));
    for (let x = 0; x < f.w; x++) {
      const hgt = Math.max(1.2, 1.4 + noise(f.x + x, f.y, 2.1, seed + 5) * (maxH - 1.4) + (r() - 0.5) * 1.6);
      for (let i = 0; i < Math.ceil(hgt) + 1; i++) {
        const t = i / hgt; if (t > 1.05) break;
        const wob = (noise(f.x + x, f.y + f.h - i, 1.6, seed + 6) - 0.5) * 0.34 + (r() - 0.5) * 0.12; // тон гуляет внутри ряда
        blend(ed, f, x, f.h - 1 - i, grad(Math.max(0, Math.min(1, t * 0.9 + 0.08 + wob)), TEAL, 16), t > 0.8 ? 0.55 : 1);
      }
      if (r() < 0.12) blend(ed, f, x, f.h - 1 - Math.floor(r() * 2), P.glow0, 0.7); // блик
    }
  }
}
/** Пятно скалка: плавные разводы бирюзы четырёх тонов, края в 2 пикселя растворяются в основе, несколько мягких «звёзд». */
export function patch(ed, cube, face, seed, r) {
  const f = cube.faces[face]; if (!f || f.w < 4 || f.h < 4) return;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const edge = Math.min(x, y, f.w - 1 - x, f.h - 1 - y), n = noise(f.x + x, f.y + y, 3, seed + 9);
    blend(ed, f, x, y, grad(0.1 + n * 0.6, TEAL, 12), edge === 0 ? 0.45 : edge === 1 ? 0.8 : 1);
  }
  const stars = Math.max(2, Math.round(f.w * f.h / 22));
  for (let i = 0; i < stars; i++) star(ed, f, 1 + Math.floor(r() * (f.w - 2)), 1 + Math.floor(r() * (f.h - 2)), r() < 0.4 ? P.glow2 : P.glow1, 0.3);
}
/** Светящаяся точка с мягким ореолом: центр, 4 соседа и диагонали с убывающей прозрачностью. */
export function star(ed, f, x, y, c = P.glow2, halo = 0.35) {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) blend(ed, f, x + dx, y + dy, P.glow1, halo);
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) blend(ed, f, x + dx, y + dy, P.glow0, halo * 0.45);
  px(ed, f, x, y, c);
}
/**
 * Костяные клинья: группы по 2–3 колонки. Сверху блик, больше половины длины — светлая кость,
 * затем один длинный непрерывный спуск через серо-синий и бирюзу в основу. Края клина и всего блока темнее середины.
 */
export function ribs(ed, cube, face, seed, r, o = {}) {
  const f = cube.faces[face]; if (!f || f.w < 5 || f.h < 6) return;
  const top = o.top ?? 1, x0 = o.x ?? 1, x1 = f.w - 1 - (o.x ?? 1), maxLen = Math.max(5, f.h - top - 1) * (o.height ?? 0.75);
  let x = x0;
  while (x <= x1) {
    const w = Math.min(x1 - x + 1, r() < 0.45 ? 3 : 2), len = maxLen * (0.7 + r() * 0.3), start = top + Math.floor(r() * 2.5);
    for (let k = 0; k < w; k++) {
      const col = x + k, edgeW = w > 1 && (k === 0 || k === w - 1) ? 0.06 : 0, edgeB = Math.min(col - x0, x1 - col) === 0 ? 0.1 : 0;
      const l = len * (k === Math.floor((w - 1) / 2) ? 1 : 0.88);
      blend(ed, f, col, start - 1, P.teal1, 0.5);
      for (let i = 0; start + i < f.h; i++) {
        const u = i / l, t = (u < 0.5 ? 0.02 + u * 0.36 : 0.2 + (u - 0.5) * 1.6) + edgeW + edgeB;
        if (t >= 1) break;
        px(ed, f, col, start + i, grad(t, STOPS, o.steps ?? 30));
      }
    }
    x += w;
    if (x <= x1) { // узкая тень между клиньями: тот же градиент, сдвинутый в тёмную часть
      const l = len * 0.8;
      for (let i = 0; start + 1 + i < f.h; i++) { const t = 0.42 + (i / l) * 0.6; if (t >= 1) break; px(ed, f, x, start + 1 + i, grad(t, STOPS, o.steps ?? 30)); }
      x += 1;
    }
  }
}
/**
 * Костяная конечность — как костяные пластины на теле вардена: от верха вниз идёт светлая кость вертикальными клиньями,
 * больше половины длины она светлая, затем одним спуском гаснет через серо-синий и бирюзу в тёмную основу.
 * Нижний край рваный, между клиньями узкие тени, рёбра грани чуть темнее середины. Красятся все боковые грани и верх.
 * o.length — доля высоты под кость (по умолчанию 0.95: кость почти до кисти).
 * o.from: 'bottom' — наоборот: кость на кисти, светлая у нижнего края и гаснет вверх (длина по умолчанию 0.6), красится низ вместо верха.
 */
export function boneLimb(ed, cube, seed, r, o = {}) {
  const bottom = o.from === 'bottom'; // кость на кисти: светлая у нижнего края, гаснет вверх к плечу
  const up = bottom ? cube.faces.down : cube.faces.up;
  if (up) for (let y = 0; y < up.h; y++) for (let x = 0; x < up.w; x++) {
    const edge = Math.min(x, y, up.w - 1 - x, up.h - 1 - y);
    px(ed, up, x, y, grad(0.03 + noise(up.x + x, up.y + y, 2, seed + 20) * 0.14 + (edge === 0 ? 0.08 : 0)));
  }
  for (const face of SIDES) {
    const f = cube.faces[face]; if (!f || f.h < 4) continue;
    const maxLen = f.h * (o.length ?? (bottom ? 0.6 : 0.95));
    for (let x = 0; x < f.w; x++) {
      const n = noise(f.x + x, f.y, 1.4, seed + 21), len = maxLen * (0.72 + n * 0.28) + (r() - 0.5) * 1.2;
      const groove = n < 0.34 ? 0.2 : 0, edge = f.w > 2 && (x === 0 || x === f.w - 1) ? 0.05 : 0; // тень между клиньями и у рёбер грани
      const tone = (hash(f.x + x, 0, seed + 23) - 0.5) * 0.09;                                  // каждый клин своего тона
      for (let y = 0; y < f.h; y++) {
        const u = y / len, t = (u < 0.55 ? 0.03 + u * 0.3 : 0.2 + (u - 0.55) * 1.85) + groove + edge + tone + (noise(f.x + x, f.y + y, 1.3, seed + 22) - 0.5) * 0.07 + (r() < 0.08 ? 0.07 : 0);
        if (t >= 0.97) break;
        px(ed, f, x, bottom ? f.h - 1 - y : y, grad(Math.max(0, t)));
      }
    }
  }
}
/** Позвоночник: перекладины, ширина меняется плавной дугой; от светлой середины цвет непрерывно спадает в стороны, между перекладинами — тень. */
export function spine(ed, cube, face, seed, o = {}) {
  const f = cube.faces[face]; if (!f || f.w < 5 || f.h < 6) return;
  const cx = (f.w - 1) / 2, rows = Math.min(f.h - 2, o.rows ?? Math.round(f.h * 0.65));
  for (let i = 0; i < rows; i++) {
    const bar = i % 2 === 0, half = 0.8 + Math.sin(((i + 0.5) / rows) * Math.PI) * (f.w * 0.3);
    for (let x = 0; x < f.w; x++) {
      const d = Math.abs(x - cx), t = bar ? 0.03 + Math.pow(d / (half + 2.2), 1.6) * 1.05 : 0.45 + Math.pow(d / (half + 1), 1.3) * 0.6;
      if (t < 0.97) px(ed, f, x, 1 + i, grad(t, STOPS, o.steps ?? 30));
    }
  }
}
/** Ядро: мягкие концентрические кольца (плавная волна яркости) и светящееся сердце с радиальным затуханием. */
export function core(ed, cube, face, seed, r, o = {}) {
  const f = cube.faces[face]; if (!f || f.w < 6 || f.h < 5) return;
  const w = o.w ?? Math.min(f.w - 2, 9), h = o.h ?? Math.min(f.h - 2, 7), cx = (o.x ?? (f.w - w) / 2) + (w - 1) / 2, cy = (o.y ?? 1) + (h - 1) / 2;
  for (let y = Math.floor(cy - h / 2) - 1; y <= cy + h / 2 + 1; y++) for (let x = Math.floor(cx - w / 2) - 1; x <= cx + w / 2 + 1; x++) {
    const rho = Math.hypot((x - cx) / (w / 2), (y - cy) / (h / 2)); if (rho > 1.15) continue;
    const wave = 0.5 + 0.5 * Math.cos(rho * Math.PI * 2.4 + 0.6), fade = Math.max(0, 1 - Math.pow(rho / 1.15, 3));
    blend(ed, f, x, y, P.teal1, wave * 0.55 * fade);                       // кольца
    blend(ed, f, x, y, P.glow1, Math.pow(Math.max(0, 1 - rho * 1.9), 1.5) * (0.55 + noise(x, y, 1.5, seed) * 0.4)); // свечение сердца
  }
  const n = Math.max(2, Math.round(w * h / 18));
  for (let i = 0; i < n; i++) px(ed, f, Math.round(cx + (r() - 0.5) * w * 0.3), Math.round(cy + (r() - 0.5) * h * 0.3), r() < 0.5 ? P.glow2 : mix(P.glow1, P.glow2, 0.5));
}
/** Когти у нижнего края: костяной штрих, вверх и в стороны уходит по рампе. */
export function claws(ed, cube, face) {
  const f = cube.faces[face]; if (!f || f.w < 3 || f.h < 6) return;
  const n = f.w >= 6 ? 3 : 2, step = f.w / (n + 1), y = f.h - 2;
  for (let i = 1; i <= n; i++) {
    const x = Math.round(step * i - 0.5);
    [0.1, 0.32, 0.55, 0.75, 0.9].forEach((t, k) => blend(ed, f, x, y - k, grad(t), k < 3 ? 1 : 0.7));
    for (const dx of [-1, 1]) { blend(ed, f, x + dx, y, grad(0.55), 0.8); blend(ed, f, x + dx, y - 1, grad(0.7), 0.6); }
  }
}
/** Тёмная впадина (пасть, глазница): провал, сверху и снизу бирюзовые «губы» с плавным затуханием. */
export function pit(ed, cube, face, x, y, w, h) {
  const f = cube.faces[face]; if (!f) return;
  for (let yy = -3; yy <= h + 2; yy++) for (let xx = -2; xx <= w + 1; xx++) {
    const dx = xx < 0 ? -xx : xx >= w ? xx - w + 1 : 0, dy = yy < 0 ? -yy : yy >= h ? yy - h + 1 : 0;
    if (!dx && !dy) { px(ed, f, x + xx, y + yy, P.pit); continue; }
    const d = Math.hypot(dx * 1.4, dy), a = Math.max(0, 1 - d / 3.2);
    blend(ed, f, x + xx, y + yy, dy && !dx ? grad(0.15 + d * 0.22, TEAL, 12) : P.teal1, a * (dy === 1 && !dx ? 1 : 0.6));
  }
}
/**
 * Лицо: две тёмные глазницы со светящимся зрачком и бирюзовой «бровью», пасть с костяными зубами.
 * Пропорции берутся от размера грани, лицо симметрично. o.eyes: false — без глаз (как у вардена), o.teeth: false — без зубов.
 */
export function face(ed, cube, faceName = 'north', o = {}) {
  const f = cube.faces[faceName]; if (!f || f.w < 6 || f.h < 6) return;
  const w = f.w, h = f.h;
  // расчищаем место под лицо: ровная тёмная площадка, чтобы детали читались
  for (let y = Math.round(h * 0.15); y < h; y++) for (let x = 0; x < w; x++) blend(ed, f, x, y, P.base, x === 0 || x === w - 1 ? 0.5 : 0.85);
  const mw = Math.max(3, Math.round(w * 0.62)), mx = Math.floor((w - mw) / 2), my = Math.round(h * 0.7), mh = Math.max(1, Math.round(h * 0.16));
  pit(ed, cube, faceName, mx, my, mw, mh);
  if (o.teeth !== false) for (let i = 0; i < mw; i++) {
    const mirror = Math.min(i, mw - 1 - i); if (mirror % 2 === 1 && mw > 3) continue;       // зубы через один, симметрично
    px(ed, f, mx + i, my, grad(mirror === 0 ? 0.22 : 0.06));
    if (mh > 1) blend(ed, f, mx + i, my + 1, grad(0.45), 0.55);
  }
  if (o.eyes !== false) {
    const ew = Math.max(1, Math.round(w * 0.25)), eh = Math.max(1, Math.round(h * 0.22)), ex = Math.max(1, Math.round(w * 0.125)), ey = Math.round(h * 0.34);
    for (const [x0, inner] of [[ex, ex + ew - 1], [w - ex - ew, w - ex - ew]]) {
      pit(ed, cube, faceName, x0, ey, ew, eh);
      const gy = ey + eh - 1;                                                               // зрачок — во внутреннем нижнем углу глазницы
      if (ew * eh > 4) { blend(ed, f, inner, gy - 1, P.glow0, 0.75); blend(ed, f, inner + (inner === x0 ? 1 : -1), gy, P.glow0, 0.75); } // в маленькой глазнице ореол съел бы тень
      px(ed, f, inner, gy, P.glow2);
      for (let k = -1; k <= ew; k++) blend(ed, f, x0 + k, ey - 1, P.teal3, k < 0 || k >= ew ? 0.35 : 0.8); // бровь
    }
    if (h >= 8) for (let y = ey + eh; y < my - 1; y++) blend(ed, f, Math.floor((w - 1) / 2), y, grad(0.5), 0.5), blend(ed, f, Math.ceil((w - 1) / 2), y, grad(0.5), 0.5); // переносица
  }
}
/** Схема лица зомби 8×8: цифры — яркость кожи (0 тёмная … 9 светлая), E — глаз. Светлый лоб, глаза-полоски, тёмный нос, тёмный подбородок. */
const ZOMBIE_FACE = ['22333322', '23577532', '58999985', '75999957', '5EE98EE5', '57722775', '34233243', '22010122'];
const SKIN = [[0, P.base], [0.25, P.teal0], [0.5, P.teal1], [0.72, P.teal2], [0.88, P.teal3], [1, '#2a6b78']];
/**
 * Лицо зомби в палитре скалка: та же узнаваемая раскладка (чёрные глаза-полоски, светлый лоб и скулы, тёмный нос и рот),
 * но кожа — оттенки бирюзы, глаза — провалы. Схема растягивается под размер грани. o.glowEyes: true — светящийся зрачок.
 */
export function zombieFace(ed, cube, faceName = 'north', o = {}) {
  const f = cube.faces[faceName]; if (!f || f.w < 4 || f.h < 4) return;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const sx = Math.min(7, Math.floor((x * 8) / f.w)), sy = Math.min(7, Math.floor((y * 8) / f.h)), ch = ZOMBIE_FACE[sy][sx];
    if (ch === 'E') { px(ed, f, x, y, P.pit); continue; }
    const wob = (noise(f.x + x, f.y + y, 1.7, 3) - 0.5) * 0.08; // лёгкая неровность кожи
    blend(ed, f, x, y, grad(Math.max(0, Math.min(1, +ch / 9 + wob)), o.skin || SKIN, 18), y === f.h - 1 ? 0.6 : 1); // o.skin — свои опорные цвета кожи
  }
  if (o.glowEyes) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const at = (xx) => ZOMBIE_FACE[Math.min(7, Math.floor((y * 8) / f.h))][Math.min(7, Math.floor((xx * 8) / f.w))];
    const inner = x < f.w / 2 ? x + 1 : x - 1; // зрачок — пиксель глаза, ближний к переносице
    if (at(x) === 'E' && at(inner) !== 'E') { px(ed, f, x, y, P.glow2); blend(ed, f, x, y + 1, P.glow0, 0.4); }
  }
}
/** Схема черепа 8×8: цифры — тон кости (1 светлый … 4 тень), E — глазница, N — нос, T — щель между зубами, '.' — основа. */
const SKULL_FACE = ['.233332.', '21111112', '11111111', '1EE11EE1', '2EE22EE2', '322NN223', '.3T3T3T.', '........'];
/**
 * Лицо-череп: костяная маска на тёмной голове. Кость по общей рампе (светлый лоб, тени к краям), глазницы и нос — провалы,
 * зубы разделены тёмными щелями. Вокруг маски — мягкий переход в бирюзу, в глазницах по светящемуся зрачку (o.glowEyes: false — без них).
 */
export function skullFace(ed, cube, faceName = 'north', o = {}) {
  const f = cube.faces[faceName]; if (!f || f.w < 4 || f.h < 4) return;
  const at = (x, y) => (x < 0 || y < 0 || x >= f.w || y >= f.h ? '.' : SKULL_FACE[Math.min(7, Math.floor((y * 8) / f.h))][Math.min(7, Math.floor((x * 8) / f.w))]);
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const ch = at(x, y);
    if (ch === '.') { // ореол: рядом с костью основа уходит в серо-синий и бирюзу
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => /[1-4]/.test(at(x + dx, y + dy))).length;
      if (near) blend(ed, f, x, y, grad(0.62), 0.35 + near * 0.15);
      continue;
    }
    if (ch === 'E' || ch === 'N') { px(ed, f, x, y, P.pit); continue; }
    if (ch === 'T') { px(ed, f, x, y, grad(0.78)); continue; }
    px(ed, f, x, y, grad(Math.max(0, (+ch - 1) * 0.085 + 0.02 + (noise(f.x + x, f.y + y, 1.6, 4) - 0.5) * 0.07)));
  }
  if (o.glowEyes !== false) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const inner = x < f.w / 2 ? x + 1 : x - 1;
    if (at(x, y) === 'E' && at(inner, y) !== 'E' && at(x, y + 1) !== 'E') px(ed, f, x, y, P.glow2); // зрачок: внутренний нижний угол глазницы
  }
}
/** Россыпь мягких светящихся точек по тёмным местам (в игре это отдельный слой). Гуще к низу. */
export function sparkles(ed, cube, r, density = 0.01, skip = null) {
  for (const face of SIDES) {
    const f = cube.faces[face]; if (!f || face === skip) continue;
    for (let y = 1; y < f.h - 3; y++) for (let x = 0; x < f.w; x++) {
      if (r() > density * (0.4 + (1.2 * y) / f.h)) continue;
      const c = rgb((ed.getPixel(f.x + x, f.y + y) || P.base).slice(0, 7));
      if (c[0] + c[1] + c[2] > 110) continue; // только по тёмному, не поверх кости и скалка
      star(ed, f, x, y, r() < 0.35 ? P.glow2 : P.glow1, 0.22);
    }
  }
}

/**
 * Перекраска с сохранением исходного рисунка: форма костей, тени и детали остаются как в оригинальной текстуре,
 * меняются только цвета. Яркость каждого пикселя переводится в главную рампу стиля: светлое → кость, тёмное → бирюза и основа.
 * opts: creep — насколько низ боковых граней уходит в скалк (0 — нет, по умолчанию 0.35), gamma — контраст (больше 1 — темнее середина),
 *       dark — до какой точки рампы доходят самые тёмные пиксели (по умолчанию 0.9), glowEyes — зрачки в самых тёмных пикселях лица,
 *       shiftBy — свой сдвиг для отдельных кубов: { right_arm: 0.15 }; shiftFace — для отдельных граней: { 'head.north': 0.1 },
 *       shift — общий сдвиг в тёмную сторону рампы (0…0.5: больше бирюзы и основы, меньше светлой кости),
 *       keepLight — доля самых светлых пикселей, которые остаются костью несмотря на сдвиг (по умолчанию 0.12),
 *       face — куб с лицом (по умолчанию head), sparkle — густота искр (по умолчанию 0.006), seed,
 *       stops — своя шкала цветов вместо главной рампы (например, без серой середины: STOPS_NO_GREY),
 *       steps — число ступеней цвета (по умолчанию 30; меньше — переходы заметными шагами, без «цифрового» градиента),
 *       only — перекрашивать только эти кубы (имена), keep(hex) — пиксели, для которых true, не трогать (например, уже светящиеся).
 */
export function remapToSculk(editor, opts = {}) {
  const info = editor.info(), cubes = [];
  const walk = (list) => list.forEach((b) => { cubes.push(...b.cubes); walk(b.bones); });
  walk(info.bones); cubes.push(...info.looseCubes);
  for (let i = cubes.length - 1; i >= 0; i--) if (cubes[i].size.includes(0) || (opts.only && !opts.only.includes(cubes[i].name))) cubes.splice(i, 1); // 2D-плоскости не перекрашиваем
  const lum = (c) => { const [r, g, b] = rgb(c.slice(0, 7)); return 0.3 * r + 0.59 * g + 0.11 * b; };
  const all = [];
  const faces = cubes.map((c) => ({ c, faces: Object.fromEntries(Object.keys(c.faces).map((f) => [f, editor.getFace(c.name, f)])) }));
  for (const { faces: fs } of faces) for (const f of Object.values(fs)) for (const row of f.rows) for (const v of row) if (v) all.push(lum(v));
  if (!all.length) throw new Error('Текстура пустая — перекрашивать нечего');
  all.sort((a, b) => a - b);
  const lo = all[Math.floor(all.length * 0.02)], hi = all[Math.floor(all.length * 0.98)], span = Math.max(1, hi - lo);
  const creep = opts.creep ?? 0.35, gamma = opts.gamma ?? 1, dark = opts.dark ?? 0.9, r = rng(opts.seed ?? 5), done = new Set();
  const shift = opts.shift ?? 0, keep = opts.keepLight ?? 0.12, hiCut = (all[Math.floor(all.length * (1 - keep))] - lo) / span;
  editor.batch(() => {
    for (const { c, faces: fs } of faces) for (const [name, f] of Object.entries(fs)) {
      const side = SIDES.includes(name);
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        const v = f.rows[y][x], key = (f.x + x) + ',' + (f.y + y);
        if (!v || done.has(key) || (opts.keep && opts.keep(v))) continue; // общую развёртку зеркальных конечностей красим один раз
        done.add(key);
        const n = Math.max(0, Math.min(1, (lum(v) - lo) / span));
        let t = Math.pow(1 - n, gamma) * dark;
        const sh = (opts.shiftBy && opts.shiftBy[c.name]) ?? (opts.shiftFace && opts.shiftFace[c.name + '.' + name]) ?? shift; // у отдельных кубов и граней — свой сдвиг
        if (sh) t += sh * (n >= hiCut ? 0.25 : 1); // блики кости почти не темним — иначе пропадёт рисунок
        if (side && creep) t += creep * Math.pow(y / Math.max(1, f.h - 1), 2.2);
        editor.setPixel(f.x + x, f.y + y, grad(Math.min(1, t), opts.stops || STOPS, opts.steps ?? 30));
      }
    }
    const fc = cubes.find((c) => c.name === (opts.face ?? 'head'));
    if (fc && fc.faces.north && opts.glowEyes !== false) { // зрачки: в каждой половине лица — самый тёмный пиксель исходника, ближний к переносице
      const f = faces.find((x) => x.c === fc).faces.north, w = f.w;
      for (const half of [0, 1]) {
        let best = null;
        // глаза ищем в средней полосе лица (не рот): тёмный пиксель, ближний к переносице
        for (let y = Math.floor(f.h * 0.3); y <= Math.floor(f.h * 0.6); y++) for (let x = half ? Math.ceil(w / 2) + 1 : 0; x < (half ? w : Math.floor(w / 2) - 1); x++) {
          const v = f.rows[y][x]; if (!v || lum(v) > lo + span * 0.25) continue;
          const score = Math.abs(x - (w - 1) / 2) - y * 0.1;
          if (!best || score < best.score) best = { x, y, score };
        }
        if (best) editor.setPixel(f.x + best.x, f.y + best.y, P.glow2);
      }
    }
    for (const c of cubes) if (!c.size.includes(0)) sparkles(editor, c, r, opts.sparkle ?? 0.006, fc && c.name === fc.name ? 'north' : null);
  });
  return { cubes: cubes.length, range: [Math.round(lo), Math.round(hi)], colors: editor.colors({ limit: 999 }).length };
}

/* ---------- 2D-элементы: плоскости нулевой толщины с прозрачным фоном ---------- */
const rev = (rows) => rows.map((row) => [...row].reverse().join(''));
/** Рисует силуэт на обеих сторонах плоскости. rows — как видно спереди (плоскость XY) или с правого бока моба (плоскость YZ). */
export function drawPlane(editor, name, rows, palette) {
  const c = editor.fillCube(name, null) || null; void c;
  const faces = editor.info(), find = (list) => { for (const b of list) { const hit = b.cubes.find((x) => x.name === name) || find(b.bones); if (hit) return hit; } return null; };
  const cube = find(faces.bones) || faces.looseCubes.find((x) => x.name === name);
  if (cube.faces.north) { editor.drawFace(name, 'north', rows, palette); editor.drawFace(name, 'south', rev(rows), palette); }
  else if (cube.faces.east) { editor.drawFace(name, 'east', rows, palette); editor.drawFace(name, 'west', rev(rows), palette); }
  else { editor.drawFace(name, 'up', rows, palette); editor.drawFace(name, 'down', rows, palette); }
}
const cubeByName = (editor, name) => { const i = editor.info(); let hit = i.looseCubes.find((x) => x.name === name); const walk = (l) => l.forEach((b) => { hit ||= b.cubes.find((x) => x.name === name); walk(b.bones); }); walk(i.bones); if (!hit) throw new Error('Нет куба «' + name + '»'); return hit; };
const boneOf = (editor, name) => { let res = null; const walk = (l) => l.forEach((b) => { if (b.cubes.some((x) => x.name === name)) res = b.name; walk(b.bones); }); walk(editor.info().bones); return res; };

const TENDRIL = ['a.a...', 'ba.b..', '.bbc..', '..ccd.', '...dde', '....ee']; // правый усик, вид спереди: кончики наружу и вверх
const TENDRIL_PAL = { a: P.glow2, b: P.glow1, c: mix(P.glow1, P.teal3, 0.6), d: P.teal3, e: P.teal2 };
/** Усики-антенны по бокам головы, как у вардена: ветвистые, от тёмной бирюзы у корня к яркому свечению на кончиках. */
const dropOld = (editor, names) => { const have = new Set(); const walk = (l) => l.forEach((b) => { b.cubes.forEach((c) => have.add(c.name)); walk(b.bones); }); walk(editor.info().bones); for (const n of names) if (have.has(n)) editor.removeCube(n); };
export function addTendrils(editor, o = {}) {
  dropOld(editor, ['tendril_right', 'tendril_left']);
  const head = cubeByName(editor, o.cube || 'head'), bone = boneOf(editor, head.name), [x, y, z] = head.from, [w, h, d] = head.size;
  const zc = z + Math.round(d / 2), y0 = y + h - 4, ww = TENDRIL[0].length, hh = TENDRIL.length;
  editor.addCube({ name: 'tendril_right', bone, from: [x + w, y0, zc], size: [ww, hh, 0], origin: [x + w, y0, zc] });
  editor.addCube({ name: 'tendril_left', bone, from: [x - ww, y0, zc], size: [ww, hh, 0], origin: [x, y0, zc] });
  drawPlane(editor, 'tendril_right', TENDRIL, TENDRIL_PAL);
  drawPlane(editor, 'tendril_left', rev(TENDRIL), TENDRIL_PAL);
  return ['tendril_right', 'tendril_left'];
}
const SPIKES_PAL = { 5: P.bone5, 4: P.bone4, 3: P.bone3, 2: P.bone2, 1: P.bone0, t: P.teal2 };
/** Костяной гребень вдоль спины: плоскость по центру, шипы смотрят назад и вверх, у корня уходят в бирюзу. */
export function addBackSpikes(editor, o = {}) {
  dropOld(editor, ['back_spikes']);
  const body = cubeByName(editor, o.cube || 'body'), bone = boneOf(editor, body.name), [x, y, z] = body.from, [w, h, d] = body.size;
  const depth = 4, n = Math.max(2, Math.floor((h - 1) / 3)), rows = ['....'];
  for (let i = 0; i < n; i++) rows.push('54..', '.432', i === n - 1 ? '..1t' : '...t'); // вид с правого бока: зад слева
  editor.addCube({ name: 'back_spikes', bone, from: [x + w / 2, y + h - rows.length, z + d], size: [0, rows.length, depth], origin: [x + w / 2, y + h, z + d] });
  drawPlane(editor, 'back_spikes', rows, SPIKES_PAL);
  return ['back_spikes'];
}

/**
 * Светящееся сердце внутри грудной клетки — маленький куб в центре тела. Видно сквозь просветы между рёбрами.
 * Яркая середина, к краям граней гаснет в тёмную бирюзу. o.size — размеры [x, y, z], o.y — доля высоты тела (0 низ … 1 верх).
 */
export function addHeart(editor, o = {}) {
  dropOld(editor, ['heart']);
  const body = cubeByName(editor, o.cube || 'body'), bone = boneOf(editor, body.name), [x, y, z] = body.from, [w, h, d] = body.size;
  const [sx, sy, sz] = o.size || [2, 3, Math.max(1, Math.min(2, d - 2))];
  const from = [x + (w - sx) / 2, Math.round(y + h * (o.y ?? 0.62) - sy / 2), z + (d - sz) / 2];
  const c = editor.addCube({ name: 'heart', bone, from, size: [sx, sy, sz], origin: [from[0] + sx / 2, from[1] + sy / 2, from[2] + sz / 2] });
  for (const [face, f] of Object.entries(c.faces)) for (let py = 0; py < f.h; py++) for (let px0 = 0; px0 < f.w; px0++) {
    const dx = (px0 + 0.5) / f.w - 0.5, dy = (py + 0.5) / f.h - 0.5, r = Math.hypot(dx, dy) * 2;
    editor.setPixel(f.x + px0, f.y + py, r < 0.6 ? (py === 0 ? P.glow3 : P.glow2) : r < 0.95 ? mix(P.glow2, P.glow1, 0.5) : mix(P.glow1, P.glow0, face === 'up' || face === 'down' ? 0.6 : 0.3));
  }
  return ['heart'];
}

const RING = ['..aba..', '.b...b.', 'a.....a', 'b.....b', 'a.....a', '.b...b.', '..aba..'];
/**
 * Звуковая пушка на руке — оружие для моба, который стреляет звуковой волной (sonic boom вардена).
 * Идёт вдоль руки: в покое смотрит вниз, а когда рука поднята на 90° вперёд — стреляет вперёд.
 *   наруч (кость, к раструбу уходит в скалк) → раструб с костяными зубами и светящимся жерлом → плоское кольцо волны.
 * Создаёт кости weapon (потомок кости руки) и sonic_ring (потомок weapon) — их можно анимировать отдельно:
 * отдача пушки, пульсация и вылет кольца (scale / position у sonic_ring). o.arm — куб руки (по умолчанию right_arm).
 */
export function addSonicCannon(editor, o = {}) {
  dropOld(editor, ['cannon_guard', 'cannon_bell', 'sonic_ring']);
  const arm = cubeByName(editor, o.arm || 'right_arm'), armBone = boneOf(editor, arm.name), [ax, ay, az] = arm.from, [aw, , ad] = arm.size;
  const cx = ax + aw / 2, cz = az + ad / 2, seed = o.seed ?? 21, r = rng(seed);
  const have = new Set(); const walk = (l) => l.forEach((b) => { have.add(b.name); walk(b.bones); }); walk(editor.info().bones);
  if (!have.has('weapon')) editor.addBone({ name: 'weapon', parent: armBone, origin: [cx, ay, cz] });       // кости создаём один раз: к ним привязываются анимации
  if (!have.has('sonic_ring')) editor.addBone({ name: 'sonic_ring', parent: 'weapon', origin: [cx, ay - 6, cz] });
  const guard = editor.addCube({ name: 'cannon_guard', bone: 'weapon', from: [cx - 1.5, ay - 1, cz - 1.5], size: [3, 5, 3], origin: [cx, ay, cz] });
  const bell = editor.addCube({ name: 'cannon_bell', bone: 'weapon', from: [cx - 2.5, ay - 4, cz - 2.5], size: [5, 3, 5], origin: [cx, ay, cz] });
  editor.addCube({ name: 'sonic_ring', bone: 'sonic_ring', from: [cx - 3.5, ay - 6, cz - 3.5], size: [7, 0, 7], origin: [cx, ay - 6, cz] });
  // наруч: светлая кость сверху, книзу гаснет в скалк
  boneLimb(editor, guard, seed, r, { length: 1.25 });
  // раструб: тёмный скалк, сверху пятно, по нижнему краю — костяные зубы через один
  base(editor, bell, seed, r); patch(editor, bell, 'up', seed, r);
  for (const face of SIDES) {
    const f = bell.faces[face];
    for (let x = 0; x < f.w; x++) {
      blend(editor, f, x, f.h - 2, P.teal2, 0.7);
      px(editor, f, x, f.h - 1, x % 2 === 0 ? grad(x === 0 || x === f.w - 1 ? 0.18 : 0.05) : P.teal0);
      if (x % 2 === 0) blend(editor, f, x, f.h - 2, grad(0.35), 0.6);
    }
  }
  // жерло (нижняя грань): костяной обод, тёмный провал, светящаяся середина
  const d = bell.faces.down, mid = (d.w - 1) / 2, midY = (d.h - 1) / 2;
  for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) {
    const ring = Math.max(Math.abs(x - mid), Math.abs(y - midY));
    px(editor, d, x, y, ring >= mid ? ((x + y) % 2 === 0 ? grad(0.08) : grad(0.4)) : ring >= mid - 1 ? (ring === 0 ? P.glow2 : P.pit) : P.glow2);
  }
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) blend(editor, d, mid + dx, midY + dy, P.glow1, 0.75);
  px(editor, d, mid, midY, P.glow3);
  // кольцо звуковой волны: плоскость с прозрачной серединой
  drawPlane(editor, 'sonic_ring', RING, { a: P.glow2, b: mix(P.glow2, P.glow1, 0.55) });
  return ['cannon_guard', 'cannon_bell', 'sonic_ring'];
}

/**
 * Звуковой рог — оружие-предмет в руке (не часть тела) для моба со звуковой атакой.
 * Лежит в кисти и смотрит вперёд: костяной приклад сзади → ствол (кость у рукояти, к раструбу уходит в скалк, с перехватами) →
 * раструб с костяными зубами и светящимся жерлом → плоское кольцо волны перед ним.
 * Всё оружие — в кости weapon (потомок кости руки, пивот в кисти), кольцо — в кости sonic_ring: предмет можно вращать в руке,
 * убирать и анимировать отдельно. Для выстрела: рука +90° по X, weapon −90° по X — рог остаётся направлен вперёд.
 * o.arm — куб руки (по умолчанию right_arm), o.length — длина ствола.
 */
export function addSonicHorn(editor, o = {}) {
  dropOld(editor, ['cannon_guard', 'cannon_bell', 'horn_barrel', 'horn_bell', 'horn_stock', 'sonic_ring']);
  const arm = cubeByName(editor, o.arm || 'right_arm'), armBone = boneOf(editor, arm.name), [ax, ay, az] = arm.from, [aw, , ad] = arm.size;
  const cx = ax + aw / 2, cz = az + ad / 2, len = o.length ?? 8, seed = o.seed ?? 21, r = rng(seed);
  const y0 = ay - 2, zf = cz - 1 - len;                       // ствол лежит прямо под кистью и выходит вперёд (−Z)
  const have = new Set(); const walk = (l) => l.forEach((b) => { have.add(b.name); walk(b.bones); }); walk(editor.info().bones);
  if (!have.has('weapon')) editor.addBone({ name: 'weapon', parent: armBone, origin: [cx, ay, cz] }); // кости создаём один раз: к ним привязываются анимации
  else editor.setBone('weapon', { origin: [cx, ay, cz] });
  if (!have.has('sonic_ring')) editor.addBone({ name: 'sonic_ring', parent: 'weapon', origin: [cx, y0 + 1, zf - 4] });
  else editor.setBone('sonic_ring', { origin: [cx, y0 + 1, zf - 4] });
  const hand = [cx, ay, cz];
  const barrel = editor.addCube({ name: 'horn_barrel', bone: 'weapon', from: [cx - 1, y0, zf], size: [2, 2, len + 2], origin: hand, inflate: 0.1 }); // чуть толще руки: грани не совпадают и не мерцают
  const bell = editor.addCube({ name: 'horn_bell', bone: 'weapon', from: [cx - 2, y0 - 1, zf - 2], size: [4, 4, 2], origin: hand });
  const stock = editor.addCube({ name: 'horn_stock', bone: 'weapon', from: [cx - 0.5, y0 + 0.5, cz + 1], size: [1, 1, 3], origin: hand });
  editor.addCube({ name: 'sonic_ring', bone: 'sonic_ring', from: [cx - 3.5, y0 - 2.5, zf - 4], size: [7, 7, 0], origin: [cx, y0 + 1, zf - 4] });
  // вдоль ствола: 0 — у приклада, 1 — у раструба. На каждой грани своя ось (см. таблицу граней в CLAUDE.md)
  const along = (name, f, x, y) => (name === 'east' ? x / (f.w - 1) : name === 'west' ? 1 - x / (f.w - 1) : name === 'up' || name === 'down' ? 1 - y / (f.h - 1) : 0.5);
  for (const [name, f] of Object.entries(barrel.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    if (name === 'north' || name === 'south') { px(editor, f, x, y, name === 'south' ? grad(0.3) : P.pit); continue; }
    const t = along(name, f, x, y), step = Math.round(t * (len + 1)), band = step % 3 === 2;      // перехваты через каждые три пикселя
    const shade = (name === 'down' ? 0.12 : name === 'up' ? -0.02 : 0.04) + (noise(f.x + x, f.y + y, 1.5, seed) - 0.5) * 0.06;
    px(editor, f, x, y, grad(Math.max(0, Math.min(0.95, 0.06 + t * 0.62 + (band ? 0.2 : 0) + shade))));
  }
  for (const f of Object.values(stock.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) px(editor, f, x, y, grad(0.08 + ((x + y) % 2) * 0.1));
  // раструб: тёмный скалк, по переднему краю костяные зубы через один
  base(editor, bell, seed, r);
  for (const [name, f] of Object.entries(bell.faces)) {
    if (name === 'north' || name === 'south') continue;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      const front = name === 'east' ? x === f.w - 1 : name === 'west' ? x === 0 : y === f.h - 1; // передняя кромка грани
      const i = name === 'east' || name === 'west' ? y : x;
      if (front) px(editor, f, x, y, i % 2 === 0 ? grad(0.06) : P.teal1); else blend(editor, f, x, y, P.teal2, 0.55);
    }
  }
  const m = bell.faces.north, mid = (m.w - 1) / 2, midY = (m.h - 1) / 2;                          // жерло
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const ring = Math.max(Math.abs(x - mid), Math.abs(y - midY));
    px(editor, m, x, y, ring > mid - 0.6 ? ((x + y) % 2 === 0 ? grad(0.08) : grad(0.42)) : ring > 1 ? P.pit : (x + y) % 2 === 0 ? P.glow2 : P.glow1);
  }
  const b = bell.faces.south; for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) px(editor, b, x, y, mix(P.base, P.teal1, 0.5));
  drawPlane(editor, 'sonic_ring', RING, { a: P.glow2, b: mix(P.glow2, P.glow1, 0.55) });
  return ['horn_barrel', 'horn_bell', 'horn_stock', 'sonic_ring'];
}

/**
 * Бомба из скалка — тёмный «шар»: углы граней затемнены, по рёбрам бирюза, в середине каждой грани светящееся ядро,
 * сверху костяной фитиль с огоньком. Лучше всего читается при размере 3×3×3.
 * o: { name, bone, from, size (по умолчанию [3,3,3]), fuse: false — без фитиля }. Возвращает имена созданных кубов.
 */
export function addBomb(editor, o) {
  const size = o.size || [3, 3, 3], [x, y, z] = o.from, seed = o.seed ?? 5, names = [o.name];
  dropOld(editor, [o.name, o.name + '_fuse']);
  const c = editor.addCube({ name: o.name, bone: o.bone, from: o.from, size, origin: [x + size[0] / 2, y + size[1] / 2, z + size[2] / 2] });
  for (const [face, f] of Object.entries(c.faces)) for (let py = 0; py < f.h; py++) for (let px0 = 0; px0 < f.w; px0++) {
    const ex = px0 === 0 || px0 === f.w - 1, ey = py === 0 || py === f.h - 1, n = hash(f.x + px0, f.y + py, seed);
    let col = ex && ey ? mix(P.pit, P.base, 0.6) : ex || ey ? mix(P.base, P.teal1, 0.35 + n * 0.4) : f.w < 3 ? P.glow1 : P.glow2; // угол → ребро → ядро
    if (f.w < 3 || f.h < 3) col = px0 === f.w - 1 && py === 0 ? P.glow2 : mix(P.base, P.teal1, 0.3 + n * 0.45); // маленькая бомба: ядро — один пиксель
    if (!ex && !ey && face === 'down') col = P.teal2;
    if (!ex && !ey && face === 'up') col = o.fuse === false ? P.glow1 : grad(0.3);                                         // гнездо фитиля
    if ((ex !== ey) && n < 0.22 && SIDES.includes(face)) col = P.glow0;                                                    // редкая светящаяся трещина
    editor.setPixel(f.x + px0, f.y + py, col);
  }
  if (o.fuse !== false) {
    const fx = x + size[0] / 2 - 0.5, fz = z + size[2] / 2 - 0.5;
    const fuse = editor.addCube({ name: o.name + '_fuse', bone: o.bone, from: [fx, y + size[1], fz], size: [1, 2, 1], origin: [fx + 0.5, y + size[1], fz + 0.5] });
    for (const [face, f] of Object.entries(fuse.faces)) for (let py = 0; py < f.h; py++) for (let px0 = 0; px0 < f.w; px0++)
      editor.setPixel(f.x + px0, f.y + py, face === 'up' || (SIDES.includes(face) && py === 0) ? P.glow3 : grad(0.12 + py * 0.3));
    names.push(o.name + '_fuse');
  }
  return names;
}
const KIT = ['satchel', 'pack_bag', 'pack_flap', 'pack_charges', 'pack_pocket_right', 'pack_pocket_left', 'pack_pouch', 'pack_stick_1', 'pack_stick_2', 'pack_stick_3', 'pack_hook_right', 'pack_hook_left'];
/**
 * Снаряжение бомбардира поверх готовой покраски. Рюкзак собран из нескольких объёмов, а не одним ящиком:
 *   мешок из тёмной кожи скалка со швом, стежками и двумя ремнями с пряжками → костяной клапан внахлёст с застёжкой →
 *   три шашки, торчащие из-под клапана → боковые карманы и накладной карман сзади; по бокам на костяных крюках висят
 *   две крупные бомбы с фитилями. Спереди бомб нет.
 * На теле — перевязь через грудь, лямки рюкзака на плечах и пояс. Всё привязано к кости тела. o.cube — куб тела (по умолчанию body).
 */
export function addBombardierKit(editor, o = {}) {
  const body = cubeByName(editor, o.cube || 'body'), bone = boneOf(editor, body.name), [x, y, z] = body.from, [w, h, d] = body.size, seed = o.seed ?? 31;
  dropOld(editor, KIT);
  const zb = z + d, cx = x + w / 2, out = [];
  const paint = (c, fn) => { for (const [face, f] of Object.entries(c.faces)) for (let py = 0; py < f.h; py++) for (let px0 = 0; px0 < f.w; px0++) editor.setPixel(f.x + px0, f.y + py, fn(face, px0, py, f)); };
  const leather = (f, px0, py) => mix(P.base, P.teal1, 0.3 + noise(f.x + px0, f.y + py, 2.4, seed) * 0.55);
  // мешок
  const bw = w - 2, bh = Math.round(h * 0.5), by = y + 2;
  const bag = editor.addCube({ name: 'pack_bag', bone, from: [cx - bw / 2, by, zb], size: [bw, bh, 3], origin: [cx, by + bh / 2, zb] });
  paint(bag, (face, px0, py, f) => {
    if (face === 'up') return P.pit;
    if (face === 'down') return mix(P.base, P.pit, 0.5);
    let col = leather(f, px0, py);
    if (py === f.h - 1) col = mix(col, P.pit, 0.55);                                                 // тень под низом
    if (face === 'south' && px0 === Math.floor(f.w / 2) && py > 1) col = mix(col, P.pit, 0.5);       // шов посередине
    if (py === f.h - 2 && px0 % 2 === 0) col = grad(0.42);                                           // стежки понизу
    if ((px0 === 0 || px0 === f.w - 1) && (py === f.h - 1)) col = mix(P.pit, P.base, 0.5);           // тёмные нижние углы — мешок кажется округлым
    if (face === 'south' && (px0 === 1 || px0 === f.w - 2)) col = py === Math.floor(f.h / 2) ? grad(0.08) : py === Math.floor(f.h / 2) + 1 ? P.glow0 : grad(0.46); // два ремня с костяными пряжками
    return col;
  });
  // клапан: шире и глубже мешка, костяной, светлый сверху
  const fy = by + bh - 2;
  const flap = editor.addCube({ name: 'pack_flap', bone, from: [cx - bw / 2 - 0.5, fy, zb], size: [bw + 1, 3, 3.5], origin: [cx, fy + 1.5, zb] });
  paint(flap, (face, px0, py, f) => {
    if (face === 'down') return mix(P.base, P.pit, 0.4);
    const edgeX = px0 === 0 || px0 === f.w - 1;
    let t = face === 'up' ? 0.04 + noise(f.x + px0, f.y + py, 1.8, seed + 3) * 0.12 : 0.1 + py * 0.14 + (edgeX ? 0.08 : 0);
    if (face !== 'up' && py === f.h - 1) t = 0.52;                                                   // тёмная кромка клапана
    let col = grad(t);
    if (face === 'south' && py === f.h - 1 && Math.abs(px0 - (f.w - 1) / 2) < 1) col = P.glow2;      // застёжка
    return col;
  });
  // три шашки торчат из-под клапана на разной высоте: костяная гильза, бирюзовая перевязка, тлеющий фитиль
  const cy = fy + 3;
  [[-2.5, 3], [-0.5, 4], [1.5, 3]].forEach(([dx, hh], i) => {
    const st = editor.addCube({ name: 'pack_stick_' + (i + 1), bone, from: [cx + dx, cy - 1, zb + 1], size: [1, hh, 1], origin: [cx + dx + 0.5, cy, zb + 1.5] });
    paint(st, (face, px0, py, f) => (face === 'up' ? P.glow3 : face === 'down' ? P.pit : py === 0 ? P.glow1 : py === f.h - 1 ? P.teal3 : grad(0.06 + (py % 2) * 0.16)));
  });
  // накладной карман сзади на мешке
  const pouch = editor.addCube({ name: 'pack_pouch', bone, from: [cx - 2, by + 0.5, zb + 3], size: [4, 3, 1], origin: [cx, by + 2, zb + 3] });
  paint(pouch, (face, px0, py, f) => {
    if (face === 'up') return grad(0.3);
    let col = mix(P.teal0, P.teal2, 0.3 + noise(f.x + px0, f.y + py, 2, seed + 7) * 0.5);
    if (py === 0) col = grad(0.22 + (px0 % 2) * 0.12);                                               // костяной клапан кармана
    if (face === 'south' && py === 1 && Math.abs(px0 - (f.w - 1) / 2) < 1) col = P.glow1;            // кнопка
    return col;
  });
  // боковые карманы
  for (const [name, sx] of [['pack_pocket_right', cx + bw / 2], ['pack_pocket_left', cx - bw / 2 - 1]]) {
    const pk = editor.addCube({ name, bone, from: [sx, by + 0.5, zb + 0.5], size: [1, 3, 2], origin: [sx + 0.5, by + 2, zb + 1.5] });
    paint(pk, (face, px0, py, f) => (face === 'up' ? grad(0.3) : py === 0 ? grad(0.4) : leather(f, px0, py)));
  }
  out.push('pack_bag', 'pack_flap', 'pack_pocket_right', 'pack_pocket_left', 'pack_pouch', 'pack_stick_1', 'pack_stick_2', 'pack_stick_3');
  // бомбы: две крупные висят по бокам рюкзака на костяных крюках (спереди бомб нет)
  for (const n of ['bomb_pack_right', 'bomb_pack_left', 'bomb_belt_right', 'bomb_belt_left']) dropOld(editor, [n, n + '_fuse']);
  out.push(...addBomb(editor, { name: 'bomb_pack_right', bone, from: [cx + bw / 2 + 0.5, fy - 2.5, zb + 0.5], seed: 11 }));
  out.push(...addBomb(editor, { name: 'bomb_pack_left', bone, from: [cx - bw / 2 - 3.5, fy - 2.5, zb + 0.5], seed: 12 }));
  for (const [name, hx] of [['pack_hook_right', cx + bw / 2 + 0.5], ['pack_hook_left', cx - bw / 2 - 1.5]]) {
    const hk = editor.addCube({ name, bone, from: [hx, fy + 1.5, zb + 1.5], size: [1, 1, 1], origin: [hx + 0.5, fy + 2, zb + 2] });
    paint(hk, (face) => (face === 'up' ? grad(0.05) : grad(0.3)));
  }
  out.push('pack_hook_right', 'pack_hook_left');
  // на теле: перевязь через грудь, лямки рюкзака и пояс
  for (const face of ['north', 'south']) {
    const f = body.faces[face];
    for (let py = 0; py < f.h - 2; py++) {
      const t = py / (f.h - 3), sx = Math.round(t * (f.w - 2)), xx = face === 'north' ? sx : f.w - 2 - sx;
      editor.setPixel(f.x + xx, f.y + py, grad(0.3 + (py % 3 === 1 ? -0.14 : 0.06)));
      editor.setPixel(f.x + xx + 1, f.y + py, py % 3 === 1 ? P.glow1 : grad(0.5));                   // капсюли
    }
    if (face === 'north') for (const sxp of [1, f.w - 2]) for (let py = 0; py < Math.round(f.h * 0.45); py++) editor.setPixel(f.x + sxp, f.y + py, mix(P.teal1, P.pit, py % 2 ? 0.2 : 0.45)); // лямки
  }
  const up = body.faces.up; if (up) for (const sxp of [1, up.w - 2]) for (let py = 0; py < up.h; py++) editor.setPixel(up.x + sxp, up.y + py, mix(P.teal1, P.pit, 0.35));
  for (const face of SIDES) { const f = body.faces[face]; for (let px0 = 0; px0 < f.w; px0++) editor.setPixel(f.x + px0, f.y + f.h - 3, grad(0.34 + (px0 % 2) * 0.12)); }
  return out;
}


const NET = ['tgtttt', 't.t.t.', 'ttttgt', '.t.t.t', 'tttttt', 't.t.t.', 'gttttt', '.t.t.t', '4.4.4.'];
/**
 * Снаряжение ловца поверх готовой покраски — моб, который издалека цепляет и притягивает игрока.
 *   на спине: костяная перекладина, с неё свисает сеть (2D) с костяными грузилами, поверх наискось — багор с крюком (2D),
 *             крюк торчит над правым плечом;
 *   на плечах: костяные наплечники (каждый в кости своей руки); bothShoulders: false — только левый;
 *   back: false — без сети и багра на спине;
 *   на теле: скрученный канат через грудь и пояс; на голове: тёмный капюшон с костяной кромкой; правая рука обмотана канатом.
 * o.cube — куб тела, o.head — куб головы, o.arm / o.pullArm — кубы левой и правой руки.
 */
export function addTrapperKit(editor, o = {}) {
  const KITN = ['net', 'net_rod', 'hook_staff', 'pauldron', 'pauldron_right'], made = [];
  dropOld(editor, KITN);
  const body = cubeByName(editor, o.cube || 'body'), bone = boneOf(editor, body.name), [x, y, z] = body.from, [w, h, d] = body.size, seed = o.seed ?? 47;
  const zb = z + d, cx = x + w / 2;
  const paint = (c, fn) => { for (const [face, f] of Object.entries(c.faces)) for (let py = 0; py < f.h; py++) for (let px0 = 0; px0 < f.w; px0++) editor.setPixel(f.x + px0, f.y + py, fn(face, px0, py, f)); };
  if (o.back !== false) { // снаряжение на спине: back: false — без него
  made.push('net_rod', 'net', 'hook_staff');
  // перекладина и сеть
  const rod = editor.addCube({ name: 'net_rod', bone, from: [x - 0.5, y + h - 2, zb], size: [w + 1, 1, 1], origin: [cx, y + h - 1.5, zb + 0.5] });
  paint(rod, (face, px0, py, f) => (face === 'east' || face === 'west' ? grad(0.05) : grad(0.1 + ((px0 + py) % 3 === 0 ? 0.2 : 0) + (face === 'down' ? 0.2 : 0))));
  const nw = NET[0].length, nh = NET.length;
  editor.addCube({ name: 'net', bone, from: [cx - nw / 2, y + h - 2 - nh, zb + 0.6], size: [nw, nh, 0], origin: [cx, y + h - 2, zb + 0.6] });
  drawPlane(editor, 'net', NET, { t: P.teal3, g: P.glow1, 4: P.bone4 });
  // багор: длинное древко наискось и крюк над правым плечом (вид со спины: правое плечо моба — справа)
  const SW = 13, SH = 19, rows = Array.from({ length: SH }, () => Array(SW).fill('.'));
  for (let i = 0; i < SH - 3; i++) { const yy = SH - 1 - i, xx = Math.round((i / (SH - 4)) * (SW - 3)); rows[yy][xx] = i % 4 === 3 ? 't' : i < 2 ? '2' : '3'; }
  for (const [hx, hy, ch] of [[SW - 3, 2, '4'], [SW - 2, 1, '5'], [SW - 1, 1, '5'], [SW - 1, 2, '4'], [SW - 1, 3, '4'], [SW - 2, 4, '3'], [SW - 3, 4, 'g']]) rows[hy][hx] = ch;
  const hd = cubeByName(editor, o.head || 'head'), sz = Math.max(zb + 1.2, hd.from[2] + hd.size[2] + 0.5); // позади затылка, иначе крюк прячется в голове
  editor.addCube({ name: 'hook_staff', bone, from: [cx - SW / 2, y - 1, sz], size: [SW, SH, 0], origin: [cx, y + h / 2, sz] });
  // плоскость видна со спины гранью south; drawPlane рисует «вид спереди», поэтому даём зеркальный рисунок
  drawPlane(editor, 'hook_staff', rev(rows.map((r) => r.join(''))), { 2: P.bone1, 3: P.bone3, 4: P.bone4, 5: P.bone5, t: P.teal3, g: P.glow2 });
  }
  // наплечники: каждый в кости своей руки и двигается вместе с ней; выступает наружу от тела
  const pull = cubeByName(editor, o.pullArm || 'right_arm');
  for (const [name, arm, outer] of [['pauldron', cubeByName(editor, o.arm || 'left_arm'), -1], ...(o.bothShoulders === false ? [] : [['pauldron_right', pull, 0]])]) {
  const armBone = boneOf(editor, arm.name), [ax, ay, az] = arm.from, [aw, ah, ad] = arm.size;
  const pad = editor.addCube({ name, bone: armBone, from: [ax + outer, ay + ah - 2, az - 0.5], size: [aw + 1, 3, ad + 1], origin: [ax + aw / 2, ay + ah - 2, az + ad / 2] });
  made.push(name);
  paint(pad, (face, px0, py, f) => {
    if (face === 'down') return mix(P.base, P.pit, 0.5);
    if (face === 'up') { const e = Math.min(px0, py, f.w - 1 - px0, f.h - 1 - py); return grad(0.03 + (e === 0 ? 0.14 : 0) + noise(f.x + px0, f.y + py, 1.7, seed) * 0.1); }
    return py === f.h - 1 ? (px0 % 2 === 0 ? grad(0.1) : P.teal1) : grad(0.1 + py * 0.16 + (px0 === 0 || px0 === f.w - 1 ? 0.08 : 0)); // по нижней кромке — зубцы
  });
  }
  // канат через грудь: от левого плеча моба к правому бедру (обратная диагональ к перевязи бомбардира), и пояс
  for (const face of ['north', 'south']) {
    const f = body.faces[face];
    for (let py = 0; py < f.h - 2; py++) {
      const t = py / (f.h - 3), sx = Math.round(t * (f.w - 2)), xx = face === 'north' ? f.w - 2 - sx : sx;
      editor.setPixel(f.x + xx, f.y + py, py % 2 === 0 ? P.teal3 : grad(0.42));
      editor.setPixel(f.x + xx + 1, f.y + py, py % 2 === 0 ? grad(0.42) : P.teal3);                 // скрутка
    }
  }
  for (const face of SIDES) { const f = body.faces[face]; for (let px0 = 0; px0 < f.w; px0++) editor.setPixel(f.x + px0, f.y + f.h - 3, px0 % 2 === 0 ? P.teal3 : grad(0.42)); }
  // правая рука обмотана канатом — ею он тянет
  for (const face of SIDES) { const f = pull.faces[face]; for (let py = Math.round(f.h * 0.45); py < f.h - 1; py++) for (let px0 = 0; px0 < f.w; px0++) if ((py + (px0 >> 1)) % 3 === 0) editor.setPixel(f.x + px0, f.y + py, (px0 + py) % 2 === 0 ? P.teal3 : grad(0.45)); }
  // капюшон: верх и бока головы темнее, костяная кромка
  const head = cubeByName(editor, o.head || 'head');
  for (const [face, f] of Object.entries(head.faces)) {
    if (face === 'down') continue;
    const depth = face === 'up' ? f.h : face === 'north' ? Math.max(1, Math.round(f.h * 0.2)) : Math.round(f.h * 0.55);
    for (let py = 0; py < depth; py++) for (let px0 = 0; px0 < f.w; px0++) {
      const cur = (editor.getPixel(f.x + px0, f.y + py) || P.base).slice(0, 7);
      editor.setPixel(f.x + px0, f.y + py, mix(mix(cur, P.pit, 0.6), P.teal0, noise(f.x + px0, f.y + py, 2.5, seed + 2) * 0.5));
    }
    if (face !== 'up') for (let px0 = 0; px0 < f.w; px0++) editor.setPixel(f.x + px0, f.y + depth, px0 % 2 === 0 ? grad(0.3) : grad(0.5)); // кромка
  }
  return made;
}

const EAR = ['a..a....', 'ba.ba...', '.bb.bb..', '..cbbc..', '...ccc..', '....ccd.', '.....ddd', '......de', '.......e']; // правое «ухо», вид спереди
/**
 * Облик резонатора поверх готовой покраски — моб, который в ответ на удар выпускает звуковой импульс.
 * Сделан органично, как сам варден, без «техники»:
 *   на голове: большие ветвистые «уши»-усики, вдвое крупнее обычных (2D) — ими он слышит и звучит;
 *   на груди: раскрытая полость — тёмный овальный провал в обрамлении костяных зубцов, внутри неровное светящееся сердце;
 *   на спине: позвоночник; по рукам и ногам: тонкие светящиеся жилы, сбегающие вниз;
 *   2D-элементы (flat: false — без них): гребень на макушке, плавники на руках, гребень на спине, наружные рёбра;
 *   объёмная кость (armor: false — без неё): венец крикуна из четырёх зубцов на голове, ворот вокруг шеи, наручи.
 * Всё на существующих костях. o.head / o.cube — кубы головы и тела, o.limbs — кубы с жилами.
 */
export function addResonatorKit(editor, o = {}) {
  dropOld(editor, ['fork_bar', 'fork_prong_right', 'fork_prong_left', 'tendril_right', 'tendril_left', 'head_crest', 'fin_right', 'fin_left',
    'collar', 'bracer_right', 'bracer_left', ...[1, 2, 3, 4].flatMap((i) => ['crown_prong_' + i, 'crown_tip_' + i])]);
  const seed = o.seed ?? 53, r = rng(seed);
  // уши
  const head = cubeByName(editor, o.head || 'head'), hb = boneOf(editor, head.name), [hx, hy, hz] = head.from, [hw, hh, hd] = head.size;
  const zc = hz + Math.round(hd / 2), y0 = hy + hh - 5, ew = EAR[0].length, eh = EAR.length;
  editor.addCube({ name: 'tendril_right', bone: hb, from: [hx + hw, y0, zc], size: [ew, eh, 0], origin: [hx + hw, y0, zc] });
  editor.addCube({ name: 'tendril_left', bone: hb, from: [hx - ew, y0, zc], size: [ew, eh, 0], origin: [hx, y0, zc] });
  const pal = { a: P.glow2, b: P.glow1, c: mix(P.glow1, P.teal3, 0.55), d: P.teal3, e: P.teal2 };
  drawPlane(editor, 'tendril_right', EAR, pal); drawPlane(editor, 'tendril_left', rev(EAR), pal);
  // позвоночник
  const body = cubeByName(editor, o.cube || 'body');
  spine(editor, body, 'south', seed);
  // полость на груди
  const n = body.faces.north, mx = (n.w - 1) / 2, my = Math.min(n.h - 5, Math.round(n.h * 0.42)), rx = Math.max(1.6, n.w * 0.3), ry = Math.max(2.4, n.h * 0.3);
  const inside = (x, y, k = 1) => ((x - mx) / (rx * k)) ** 2 + ((y - my) / (ry * k)) ** 2 <= 1;
  for (let py = 0; py < n.h; py++) for (let x = 0; x < n.w; x++) {
    if (inside(x, py)) { px(editor, n, x, py, mix(P.pit, P.base, hash(n.x + x, n.y + py, seed) * 0.5)); continue; }
    if (inside(x, py, 1.45)) {                                    // обод: костяные зубцы через один, между ними тёмная бирюза
      const ang = Math.atan2(py - my, x - mx), tooth = Math.round((ang / Math.PI) * 6) % 2 === 0;
      px(editor, n, x, py, tooth ? grad(0.06 + hash(x, py, seed + 1) * 0.16) : mix(P.teal1, P.base, 0.4));
    } else if (inside(x, py, 1.85)) blend(editor, n, x, py, P.teal2, 0.45); // мягкий ореол вокруг
  }
  // сердце: неровная гроздь в центре с затухающим свечением
  for (let py = Math.floor(my - ry); py <= my + ry; py++) for (let x = Math.floor(mx - rx); x <= mx + rx; x++) {
    if (!inside(x, py)) continue;
    const dd = Math.hypot((x - mx) / rx, (py - my) / ry);
    if (dd < 0.75) blend(editor, n, x, py, P.glow0, 0.75 * (1 - dd));
  }
  const cxp = Math.floor(mx), cyp = Math.round(my);
  for (const [dx, dy, c] of [[0, 0, P.glow3], [1, 0, P.glow2], [0, 1, P.glow2], [1, -1, P.glow1], [0, -1, P.glow1], [1, 1, P.glow1], [0, 2, P.glow0]]) if (inside(cxp + dx, cyp + dy)) px(editor, n, cxp + dx, cyp + dy, c);
  // жилы на конечностях: одна-две тонкие ломаные линии сверху вниз, ярче к середине
  const limbs = o.limbs || ['right_arm', 'left_arm', 'right_leg', 'left_leg'];
  for (const name of limbs) {
    const c = cubeByName(editor, name);
    for (const face of SIDES) {
      const f = c.faces[face]; if (!f || r() < 0.25) continue;
      let x = Math.floor(r() * f.w);
      const start = 1 + Math.floor(r() * 2), len = Math.round(f.h * (0.45 + r() * 0.35));
      for (let i = 0; i < len && start + i < f.h - 2; i++) {
        const k = r(); if (k < 0.3 && x > 0) x--; else if (k > 0.7 && x < f.w - 1) x++;
        const t = i / len;
        px(editor, f, x, start + i, t > 0.3 && t < 0.7 && r() < 0.45 ? P.glow1 : mix(P.glow0, P.teal3, 0.3 + r() * 0.3));
      }
    }
  }
  const made = ['tendril_right', 'tendril_left'];
  if (o.flat !== false) { // дополнительные 2D-элементы; flat: false — без них
    // гребень на макушке: ряд светящихся шипов вдоль головы (плоскость по центру, вид с правого бока: зад слева)
    const CREST = ['..a...a..a', '.ab..ab.ab', 'abc.abcabc', 'bcdbcdcbcd'].map((row) => row.slice(0, Math.max(4, hd)));
    editor.addCube({ name: 'head_crest', bone: hb, from: [hx + hw / 2, hy + hh, hz], size: [0, CREST.length, CREST[0].length], origin: [hx + hw / 2, hy + hh, hz + hd / 2] });
    drawPlane(editor, 'head_crest', CREST, pal);
    // плавники-перепонки на внешней стороне рук (каждый в кости своей руки)
    const FIN = ['..ab', '.abc', 'abcc', '.bcd', 'abcd', '.bcd', '..cd'];
    for (const [name, armName, right] of [['fin_right', o.rightArm || 'right_arm', true], ['fin_left', o.leftArm || 'left_arm', false]]) {
      const arm = cubeByName(editor, armName), ab = boneOf(editor, arm.name), [ax, ay, az] = arm.from, [aw, ah, ad] = arm.size;
      const fx = right ? ax + aw : ax - FIN[0].length, fy = ay + Math.round(ah * 0.3), fz = az + ad / 2;
      editor.addCube({ name, bone: ab, from: [fx, fy, fz], size: [FIN[0].length, FIN.length, 0], origin: [right ? ax + aw : ax, fy, fz] });
      drawPlane(editor, name, right ? FIN : rev(FIN), pal);
    }
    // гребень на спине и наружные рёбра по бокам
    made.push('head_crest', 'fin_right', 'fin_left', ...addBackSpikes(editor, { cube: body.name }), ...addSideRibs(editor, { cube: body.name }));
  }
  if (o.armor !== false) { // объёмные костяные детали — то, что делает силуэт: armor: false — без них
    const paint = (c, fn) => { for (const [face, f] of Object.entries(c.faces)) for (let py = 0; py < f.h; py++) for (let px0 = 0; px0 < f.w; px0++) editor.setPixel(f.x + px0, f.y + py, fn(face, px0, py, f)); };
    // венец крикуна: четыре костяных зубца по углам макушки, кончики загнуты внутрь — как у блока скалк-крикуна
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz], i) => {
      const px0 = sx > 0 ? hx + hw - 1 : hx, pz = sz > 0 ? hz + hd - 1 : hz, top = hy + hh;
      const pr = editor.addCube({ name: 'crown_prong_' + (i + 1), bone: hb, from: [px0, top, pz], size: [1, 3, 1], origin: [px0 + 0.5, top, pz + 0.5] });
      paint(pr, (face, x, py, f) => (face === 'up' ? grad(0.04) : face === 'down' ? P.pit : grad(0.5 - (f.h - 1 - py) * 0.2)));   // у основания темнее, кверху светлая кость
      const tip = editor.addCube({ name: 'crown_tip_' + (i + 1), bone: hb, from: [px0 - sx, top + 2, pz - sz], size: [1, 2, 1], origin: [px0 - sx + 0.5, top + 2, pz - sz + 0.5] });
      paint(tip, (face, x, py) => (face === 'up' ? P.glow2 : face === 'down' ? grad(0.3) : py === 0 ? grad(0.02) : grad(0.12)));
    });
    // костяной ворот вокруг шеи (в кости тела)
    const [bx, by0, bz] = body.from, [bw, bh, bd] = body.size;
    const collar = editor.addCube({ name: 'collar', bone: boneOf(editor, body.name), from: [bx - 0.5, by0 + bh - 2, bz - 0.5], size: [bw + 1, 3, bd + 1], origin: [bx + bw / 2, by0 + bh - 1, bz + bd / 2] });
    paint(collar, (face, x, py, f) => {
      if (face === 'down') return mix(P.base, P.pit, 0.5);
      if (face === 'up') { const e = Math.min(x, py, f.w - 1 - x, f.h - 1 - py); return e === 0 ? grad(0.06 + ((x + py) % 2) * 0.1) : mix(P.base, P.teal1, 0.4); }
      return py === f.h - 1 ? (x % 2 === 0 ? grad(0.12) : P.teal1) : py === 0 ? grad(0.04 + (x % 3 === 0 ? 0.12 : 0)) : grad(0.16 + (x === 0 || x === f.w - 1 ? 0.1 : 0)); // зубцы по нижнему краю
    });
    // костяные наручи на предплечьях, со светящейся щелью
    for (const [name, armName] of [['bracer_right', o.rightArm || 'right_arm'], ['bracer_left', o.leftArm || 'left_arm']]) {
      const arm = cubeByName(editor, armName), [ax, ay, az] = arm.from, [aw, ah, ad] = arm.size;
      const br = editor.addCube({ name, bone: boneOf(editor, arm.name), from: [ax - 0.5, ay + 1, az - 0.5], size: [aw + 1, 4, ad + 1], origin: [ax + aw / 2, ay + 3, az + ad / 2] });
      paint(br, (face, x, py, f) => {
        if (face === 'up' || face === 'down') { const e = Math.min(x, py, f.w - 1 - x, f.h - 1 - py); return e === 0 ? grad(face === 'up' ? 0.08 : 0.4) : P.pit; }
        if (py === 1) return x % 2 === 0 ? P.glow1 : mix(P.glow0, P.pit, 0.4);                           // щель
        return py === f.h - 1 ? (x % 2 === 0 ? grad(0.14) : P.teal1) : grad(0.08 + py * 0.1 + (x === 0 || x === f.w - 1 ? 0.08 : 0));
      });
    }
    made.push('collar', 'bracer_right', 'bracer_left', ...[1, 2, 3, 4].flatMap((i) => ['crown_prong_' + i, 'crown_tip_' + i]));
  }
  return made;
}

/**
 * Облик алхимика поверх готовой покраски — моб, который плюётся кислотой и усиливает союзников.
 *   на голове (по референсу пользователя, со скосами и в цветах референса, не в палитре скалка): чёрная шляпа с белой лентой;
 *     лилово-серая кожаная маска; окуляры в светлой оправе, развёрнутые наружу; клюв из трёх частей
 *     с нарастающим наклоном вниз и тонкий отросток на конце;
 *   на теле: кожаный фартук с пятнами и тремя пробирками на поясе (текстура), лямки крест-накрест на спине;
 *   на спине: круглая колба со светящейся жидкостью и две склянки поменьше; над колбой — дымок (2D);
 *   сзади из-под пояса: рваные полы халата (2D); с правой кисти капает кислота (2D), перчатка в подтёках.
 * Всё на существующих костях: маска — в голове, колбы и полы — в теле, капли — в правой руке.
 */
export function addAlchemistKit(editor, o = {}) {
  const NAMES = ['hat_crown', 'hat_brim', 'mask_beak', 'mask_mid', 'mask_low', 'mask_tip', 'goggle_right', 'goggle_left', 'flask_back', 'flask_back_neck', 'flask_back_cork',
    'flask_hip_right', 'flask_hip_right_neck', 'flask_hip_left', 'flask_hip_left_neck', 'coat_tails', 'acid_drip', 'fumes'];
  dropOld(editor, [...NAMES, 'tendril_right', 'tendril_left']); // усиков нет — на голове шляпа
  const seed = o.seed ?? 61;
  const paint = (c, fn) => { for (const [face, f] of Object.entries(c.faces)) for (let py = 0; py < f.h; py++) for (let px0 = 0; px0 < f.w; px0++) editor.setPixel(f.x + px0, f.y + py, fn(face, px0, py, f)); };
  // ----- голова по референсу «чумной доктор». Формы не квадратные: части повёрнуты (BetterModel это умеет) —
  //       клюв из трёх частей, каждая наклонена сильнее предыдущей, окуляры развёрнуты наружу.
  //       Повороты кубов — только по одной оси и с шагом 22.5° (до ±45°): так их надёжно показывает клиент Minecraft.
  //       Цвета маски и шляпы — как на референсе, НЕ из палитры скалка: лилово-серая кожа, светлые оправы, чёрная шляпа с белой лентой.
  const head = cubeByName(editor, o.head || 'head'), hb = boneOf(editor, head.name), [hx, hy, hz] = head.from, [hw, hh, hd] = head.size, hcx = hx + hw / 2, hcz = hz + hd / 2, top = hy + hh;
  const M = { dark: '#2c2937', base: '#4b4759', light: '#67627a', hi: '#817b96', seam: '#211f2a', rivet: '#9fc3c4', frame: '#dcd9ea', frame2: '#a7a3bf', lens: '#1b1a23', glint: '#5b5870', hat: '#1b1a27', hat2: '#2a2838', band: '#e6e3d6', band2: '#b4b1a4' };
  const leatherM = (f, x, py, k = 0) => { const t = Math.max(0, Math.min(1, 0.5 + k + (noise(f.x + x, f.y + py, 2.2, seed + 1) - 0.5) * 0.35)); return t < 0.5 ? mix(M.dark, M.base, t * 2) : mix(M.base, M.light, (t - 0.5) * 2); };
  // маска обтягивает всю голову: кожа со швами и заклёпками, тёмная кромка внизу
  for (const [face, f] of Object.entries(head.faces)) {
    for (let py = 0; py < f.h; py++) for (let x = 0; x < f.w; x++) {
      let col = leatherM(f, x, py, face === 'up' ? 0.15 : face === 'down' ? -0.3 : (0.12 - (py / f.h) * 0.25));
      if (face !== 'up' && face !== 'down') {
        if (x === Math.floor(f.w / 2) || py === Math.round(f.h * 0.55)) col = M.seam;                                  // швы крестом
        if (py === Math.round(f.h * 0.55) && x % 3 === 1) col = M.rivet;                                              // заклёпки вдоль шва
        if (py === f.h - 1) col = M.dark;
      }
      px(editor, f, x, py, col);
    }
  }
  // шляпа: тулья с белой лентой и широкие плоские поля под ней
  const hatPivot = [hcx, top, hz + 1];
  const crown = editor.addCube({ name: 'hat_crown', bone: hb, from: [hx + 0.5, top, hz + 0.5], size: [hw - 1, 4, hd - 1], origin: [hcx, top, hcz] });
  paint(crown, (face, x, py, f) => {
    if (face === 'down') return M.seam;
    if (face === 'up') { const e = Math.min(x, py, f.w - 1 - x, f.h - 1 - py); return mix(M.hat, M.hat2, (e === 0 ? 0.7 : 0.15) + noise(f.x + x, f.y + py, 2.4, seed + 5) * 0.3); }
    if (py === f.h - 1) return x % 4 === 0 ? M.band2 : M.band;                                                          // белая лента
    if (py === f.h - 2) return M.seam;
    return mix(M.hat, M.hat2, noise(f.x + x, f.y + py, 2.4, seed + 5) * 0.7 + (py === 0 ? 0.3 : 0));
  });
  const BR = hw + 12, brim = [];
  for (let py = 0; py < BR; py++) {
    let row = '';
    for (let x = 0; x < BR; x++) {
      const dx = Math.abs(x - (BR - 1) / 2), dz = Math.abs(py - (BR - 1) / 2), r = Math.hypot(dx, dz) + Math.max(dx, dz) * 0.35 + (hash(x, py, seed + 6) - 0.5) * 0.9;
      const R = BR * 0.68;
      row += r > R ? '.' : r > R - 1.2 ? 'e' : Math.max(dx, dz) < hw / 2 - 0.5 ? 'i' : (x + py) % 5 === 0 ? 'b' : 'a';
    }
    brim.push(row);
  }
  editor.addCube({ name: 'hat_brim', bone: hb, from: [hcx - BR / 2, top + 0.05, hcz - BR / 2], size: [BR, 0, BR], origin: [hcx, top, hcz] });
  drawPlane(editor, 'hat_brim', brim, { a: M.hat, b: M.hat2, e: mix(M.hat2, M.base, 0.35), i: M.seam });
  void hatPivot; // шляпа стоит ровно: наименьший надёжный шаг поворота — 22.5°, для шляпы это слишком круто (поля закрывают лицо)
  // окуляры: развёрнуты наружу на 22.5° вокруг переносицы; светлая оправа, тёмная линза с отблеском
  for (const [name, gx, yaw] of [['goggle_right', hcx + 0.25, -22.5], ['goggle_left', hcx - 4.25, 22.5]]) {
    const g = editor.addCube({ name, bone: hb, from: [gx, hy + 3, hz - 2.5], size: [4, 4, 3], origin: [hcx, hy + 5, hz - 1], rotation: [0, yaw, 0] });
    paint(g, (face, x, py, f) => {
      if (face === 'south') return M.seam;
      if (face !== 'north') return (x + py) % 2 === 0 ? M.frame2 : mix(M.frame2, M.base, 0.4);
      const e = x === 0 || py === 0 || x === f.w - 1 || py === f.h - 1;
      return e ? ((x + py) % 3 === 0 ? M.frame2 : M.frame) : M.lens;
    });
    const f = g.faces.north; editor.setPixel(f.x + 1, f.y + 1, M.glint); editor.setPixel(f.x + 2, f.y + 1, mix(M.lens, M.glint, 0.5));
  }
  // клюв: три части, наклон нарастает (−22.5°, −45°, −45°), каждая начинается там, где кончилась предыдущая; на конце — тонкий отросток
  const D = Math.PI / 180;
  const seg = (name, pivot, half, len, deg, tone) => { // куб длиной len вперёд от пивота, сечением 2·half, повёрнут вокруг X
    const from = [hcx - half[0], pivot[1] - half[1], pivot[2] - len];
    const c = editor.addCube({ name, bone: hb, from, size: [half[0] * 2, half[1] * 2, len + 1], origin: [hcx, pivot[1], pivot[2]], rotation: [deg, 0, 0] });
    paint(c, (face, x, py, f) => {
      if (face === 'south') return M.seam;
      let col = leatherM(f, x, py, tone + (face === 'up' ? 0.28 : face === 'down' ? -0.3 : face === 'north' ? 0.05 : 0.05 - (py / f.h) * 0.2));
      const ridge = face === 'up' || face === 'down' || face === 'north' ? x === Math.floor(f.w / 2) : false;
      const joint = face === 'east' ? x === 0 || x === f.w - 1 : face === 'west' ? x === 0 || x === f.w - 1 : face === 'up' || face === 'down' ? py === 0 || py === f.h - 1 : false;
      if (ridge && f.w > 2) col = M.seam;                                                                              // шов по гребню
      if (joint) col = mix(col, M.seam, 0.6);                                                                          // стыки частей
      if ((face === 'east' || face === 'west') && py === 1 && x > 0 && x < f.w - 1 && x % 2 === 1) col = M.rivet;      // заклёпки
      return col;
    });
    const r = deg * D; return [pivot[0], pivot[1] + Math.sin(r) * len, pivot[2] - Math.cos(r) * len];                // где часть заканчивается
  };
  let pv = [hcx, hy + 1.5, hz + 0.5];
  pv = seg('mask_beak', pv, [2.5, 2.5], 4, -22.5, 0.05);
  pv = seg('mask_mid', pv, [2, 2], 4, -45, 0);
  pv = seg('mask_low', pv, [1.5, 1.5], 3, -45, -0.08);
  const tp = editor.addCube({ name: 'mask_tip', bone: hb, from: [hcx - 0.5, pv[1] - 4, pv[2] - 0.5], size: [1, 5, 1], origin: [hcx, pv[1] + 0.5, pv[2]], rotation: [-22.5, 0, 0] });
  paint(tp, (face, x, py, f) => (face === 'down' ? M.rivet : SIDES.includes(face) && py === f.h - 1 ? M.rivet : mix(M.seam, M.dark, py / f.h)));
  // ----- фартук, пояс с пробирками, лямки
  const body = cubeByName(editor, o.cube || 'body'), bb = boneOf(editor, body.name), [x, y, z] = body.from, [w, h, d] = body.size, zb = z + d, cx = x + w / 2;
  const n = body.faces.north, a0 = Math.round(n.h * 0.25);
  for (let py = a0; py < n.h - 1; py++) for (let xx = 1; xx < n.w - 1; xx++) {
    let col = mix(P.teal1, P.teal4, 0.2 + noise(n.x + xx, n.y + py, 2.6, seed + 3) * 0.55);
    if (xx === 1 || xx === n.w - 2) col = mix(col, P.pit, 0.5);
    if (py === a0) col = mix(col, P.bone0, 0.5);
    if (hash(n.x + xx, n.y + py, seed + 4) < 0.07) col = P.glow0;
    px(editor, n, xx, py, col);
  }
  for (let py = 0; py < a0; py++) for (const xx of [1, n.w - 2]) px(editor, n, xx, py, grad(0.5));
  const belt = Math.round(n.h * 0.68);
  for (let xx = 0; xx < n.w; xx++) px(editor, n, xx, belt, xx % 2 === 0 ? grad(0.4) : grad(0.54));
  for (const xx of [2, Math.floor(n.w / 2), n.w - 3]) { px(editor, n, xx, belt - 1, P.glow2); px(editor, n, xx, belt - 2, grad(0.3)); px(editor, n, xx, belt + 1, P.glow0); }
  const sf = body.faces.south;
  for (let py = 0; py < sf.h - 2; py++) { const t = py / (sf.h - 3), sx = Math.round(t * (sf.w - 1)); px(editor, sf, sx, py, py % 3 === 1 ? M.rivet : M.base); px(editor, sf, sf.w - 1 - sx, py, M.light); } // ремни аппарата — кожа маски с заклёпками
  // ----- колбы: стекло со скруглёнными углами и бликом, жидкость с поверхностью и пузырьками
  const LIQ = { top: '#d9eeee', mid: '#9fc3c4', dark: '#6b9698' };
  const flask = (name, from, size, level, sd) => {
    const c = editor.addCube({ name, bone: bb, from, size, origin: [from[0] + size[0] / 2, from[1] + size[1] / 2, from[2]] });
    // аппарат — в палитре маски (лилово-серый металл и кожа, светлые ободы), а не скалка; жидкость — бледно-бирюзовая, как заклёпки
    paint(c, (face, xx, py, f) => {
      if (face === 'up') { const e = Math.min(xx, py, f.w - 1 - xx, f.h - 1 - py); return e === 0 ? M.frame2 : mix(M.dark, M.base, 0.5); }
      if (face === 'down') return (xx + py) % 2 === 0 ? M.dark : M.seam;
      const ex = xx === 0 || xx === f.w - 1, ey = py === 0 || py === f.h - 1, top = f.h - level;
      if (ex && ey) return M.seam;                                                                                                               // срезанные углы — колба кажется круглой
      if (py === 0) return (xx % 2 === 0 ? M.frame : M.frame2);                                                                                  // светлый металлический обод сверху
      if (py >= top) {
        if (py === top) return ex ? LIQ.mid : LIQ.top;                                                                                           // поверхность жидкости
        if (hash(f.x + xx, f.y + py, sd) < 0.16) return LIQ.top;                                                                                 // пузырьки
        return ex || ey ? LIQ.dark : (xx + py) % 2 === 0 ? LIQ.mid : mix(LIQ.mid, LIQ.dark, 0.5);
      }
      if (xx === 1 && py >= 2 && py < top - 1) return M.hi;                                                                                      // блик на стекле
      return ex || ey ? M.dark : mix(M.lens, M.dark, 0.5 + hash(f.x + xx, f.y + py, sd + 1) * 0.4);                                              // тёмное стекло
    });
  };
  const fy = y + Math.round(h * 0.28);
  flask('flask_back', [cx - 3, fy, zb], [6, 6, 4], 3, seed + 20);
  const neck = editor.addCube({ name: 'flask_back_neck', bone: bb, from: [cx - 1, fy + 6, zb + 1], size: [2, 2, 2], origin: [cx, fy + 7, zb + 2] });
  paint(neck, (face, xx, py) => (face === 'up' ? M.seam : py === 0 ? (xx % 2 === 0 ? M.frame2 : M.light) : xx === 0 ? M.hi : mix(M.lens, M.dark, 0.6)));
  const cork = editor.addCube({ name: 'flask_back_cork', bone: bb, from: [cx - 1.5, fy + 8, zb + 0.5], size: [3, 1, 3], origin: [cx, fy + 8.5, zb + 2] });
  paint(cork, (face, xx, py, f) => (face === 'up' ? ((xx + py) % 2 === 0 ? M.band : M.band2) : face === 'down' ? M.seam : xx % 2 === 0 ? M.band : M.band2)); // светлая пробка, как лента на шляпе
  for (const [name, fx, lv, sd] of [['flask_hip_right', cx + 0.5, 3, seed + 30], ['flask_hip_left', cx - 3.5, 2, seed + 40]]) {
    flask(name, [fx, y - 1.5, zb], [3, 4, 3], lv, sd);
    const nk = editor.addCube({ name: name + '_neck', bone: bb, from: [fx + 1, y + 2.5, zb + 1], size: [1, 1, 1], origin: [fx + 1.5, y + 3, zb + 1.5] });
    paint(nk, (face) => (face === 'up' ? M.band : M.frame2));
  }
  // ----- 2D: дым над колбой, длинные рваные полы халата с заплатами, капли кислоты
  const FUMES = ['..a...', '.a..b.', '..b...', '.b..a.', 'a..c..', '.c..b.', '..c.a.', '.c.c..'];
  editor.addCube({ name: 'fumes', bone: bb, from: [cx - 3, fy + 9, zb + 4.3], size: [6, FUMES.length, 0], origin: [cx, fy + 9, zb + 4.3] });
  drawPlane(editor, 'fumes', FUMES, { a: LIQ.top, b: LIQ.mid, c: LIQ.dark });
  const TW = w + 2, TH = 11, tails = [];
  for (let py = 0; py < TH; py++) {
    let row = '';
    for (let xx = 0; xx < TW; xx++) {
      const len = 6 + Math.round(noise(xx, 0, 1.6, seed + 9) * 5), patch = xx >= 2 && xx <= 4 && py >= 3 && py <= 5;
      row += py >= len ? '.' : py === len - 1 ? 'd' : patch ? ((xx === 2 || xx === 4 || py === 3 || py === 5) ? 's' : 'p') : py === 0 ? 'h' : hash(xx, py, seed + 10) < 0.07 ? 'g' : (xx + (py >> 1)) % 3 === 0 ? 'b' : 'a';
    }
    tails.push(row);
  }
  editor.addCube({ name: 'coat_tails', bone: bb, from: [x - 1, y - TH, zb + 0.2], size: [TW, TH, 0], origin: [cx, y, zb + 0.2] });
  drawPlane(editor, 'coat_tails', tails, { a: mix(P.teal1, P.teal3, 0.6), b: mix(P.teal0, P.teal2, 0.55), d: P.teal4, g: P.glow1, h: grad(0.46), p: mix(P.teal2, P.bone0, 0.45), s: grad(0.5) });
  const arm = cubeByName(editor, o.arm || 'right_arm'), ab = boneOf(editor, arm.name), [ax, ay, az] = arm.from, [aw, ah, ad] = arm.size;
  const DRIP = ['.ab.', '.aa.', '..a.', '.b..', '..a.', 'a..b', '.b..'];
  editor.addCube({ name: 'acid_drip', bone: ab, from: [ax + aw / 2 - 2, ay - DRIP.length, az + ad / 2], size: [4, DRIP.length, 0], origin: [ax + aw / 2, ay, az + ad / 2] });
  drawPlane(editor, 'acid_drip', DRIP, { a: P.glow2, b: P.glow1 });
  for (const face of SIDES) { const f = arm.faces[face]; for (let py = Math.round(f.h * 0.6); py < f.h; py++) for (let xx = 0; xx < f.w; xx++) { const t = (py - f.h * 0.6) / (f.h * 0.4); if (hash(f.x + xx, f.y + py, seed + 12) < 0.12 + t * 0.5) px(editor, f, xx, py, t > 0.6 && hash(f.x + xx, f.y + py, seed + 13) < 0.5 ? P.glow1 : P.glow0); } }
  const dn = arm.faces.down; if (dn) for (let py = 0; py < dn.h; py++) for (let xx = 0; xx < dn.w; xx++) px(editor, dn, xx, py, (xx + py) % 2 === 0 ? P.glow1 : P.glow0);
  return NAMES;
}

const CREEPER_FACE = ['........', '........', '.EE..EE.', '.EE..EE.', '...MM...', '..MMMM..', '..MMMM..', '..M..M..'];
/**
 * Облик скалк-крипера поверх готовой покраски (одна модель для обычного и рейдового).
 *   лицо: узнаваемая маска крипера — глаза и пасть-провалы, в глазах светящиеся зрачки, в пасти тлеет заряд;
 *   голова: большие ветвистые «уши» (2D) и два костяных рога, наклонённых в стороны;
 *   спина: три костяные пластины-чешуи, отогнутые назад; бока: наружные рёбра (2D);
 *   ноги: костяные манжеты с зубцами над стопами. Все повороты — по одной оси, шаг 22.5°.
 * Всё на существующих костях: уши и рога — в голове, пластины и рёбра — в теле, манжеты — каждая в своей ноге.
 */
export function addCreeperKit(editor, o = {}) {
  const legs = o.legs || ['right_hind_leg', 'left_hind_leg', 'right_front_leg', 'left_front_leg'];
  const NAMES = ['tendril_right', 'tendril_left', 'horn_right', 'horn_left', 'back_plate_1', 'back_plate_2', 'back_plate_3', ...legs.map((l) => 'cuff_' + l)];
  dropOld(editor, NAMES);
  const seed = o.seed ?? 67;
  const paint = (c, fn) => { for (const [face, f] of Object.entries(c.faces)) for (let py = 0; py < f.h; py++) for (let px0 = 0; px0 < f.w; px0++) editor.setPixel(f.x + px0, f.y + py, fn(face, px0, py, f)); };
  const bonePaint = (face, x, py, f, k = 0) => {                                                    // светлая кость сверху, книзу темнее, по нижней кромке зубцы
    if (face === 'down') return mix(P.base, P.pit, 0.5);
    if (face === 'up') { const e = Math.min(x, py, f.w - 1 - x, f.h - 1 - py); return grad(0.03 + k + (e === 0 ? 0.12 : 0) + noise(f.x + x, f.y + py, 1.7, seed) * 0.1); }
    return py === f.h - 1 ? (x % 2 === 0 ? grad(0.12 + k) : P.teal1) : grad(0.08 + k + py * 0.13 + (x === 0 || x === f.w - 1 ? 0.08 : 0));
  };
  // ----- лицо
  const head = cubeByName(editor, o.head || 'head'), hb = boneOf(editor, head.name), [hx, hy, hz] = head.from, [hw, hh, hd] = head.size, top = hy + hh, hcz = hz + hd / 2;
  const f = head.faces.north, at = (x, y) => (x < 0 || y < 0 || x >= f.w || y >= f.h ? '.' : CREEPER_FACE[Math.min(7, Math.floor((y * 8) / f.h))][Math.min(7, Math.floor((x * 8) / f.w))]);
  if (o.tealHead !== false) for (const hf of Object.values(head.faces)) for (let py = 0; py < hf.h; py++) for (let x = 0; x < hf.w; x++) // голова светлее и бирюзовее тела — на ней читается чёрное лицо
    blend(editor, hf, x, py, hash(hf.x + x, hf.y + py, seed + 3) > 0.72 ? P.teal3 : P.teal2, 0.3 + noise(hf.x + x, hf.y + py, 2.2, seed) * 0.35);
  for (let py = 0; py < f.h; py++) for (let x = 0; x < f.w; x++) {
    const ch = at(x, py);
    if (ch === '.') { const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => at(x + dx, py + dy) !== '.').length; if (near && o.rim) blend(editor, f, x, py, P.teal2, 0.3 + near * 0.15); continue; } // o.rim: бирюзовый ободок вокруг провалов
    px(editor, f, x, py, mix('#05080b', P.pit, hash(f.x + x, f.y + py, seed) * 0.5));                                           // ванильное лицо: чёрные глаза и пасть
  }
  for (let py = 0; py < f.h; py++) for (let x = 0; x < f.w; x++) {
    const inner = x < f.w / 2 ? x + 1 : x - 1;
    if (at(x, py) === 'E' && at(inner, py) !== 'E' && at(x, py + 1) !== 'E') px(editor, f, x, py, P.glow2);                     // зрачки, как на референсе
    if (!o.charge) continue;
    if (at(x, py) === 'M' && at(x, py - 1) === 'M' && at(x, py + 1) === 'M' && at(x - 1, py) === 'M' && at(x + 1, py) === 'M') px(editor, f, x, py, P.glow1); // o.charge: заряд в глубине пасти
    else if (at(x, py) === 'M' && at(x, py - 1) !== 'M') blend(editor, f, x, py, P.glow0, 0.5);
  }
  // ----- уши и рога
  const zc = hz + Math.round(hd / 2), y0 = top - 5, ew = EAR[0].length, eh = EAR.length;
  editor.addCube({ name: 'tendril_right', bone: hb, from: [hx + hw, y0, zc], size: [ew, eh, 0], origin: [hx + hw, y0, zc] });
  editor.addCube({ name: 'tendril_left', bone: hb, from: [hx - ew, y0, zc], size: [ew, eh, 0], origin: [hx, y0, zc] });
  const pal = { a: P.glow2, b: P.glow1, c: mix(P.glow1, P.teal3, 0.55), d: P.teal3, e: P.teal2 };
  drawPlane(editor, 'tendril_right', EAR, pal); drawPlane(editor, 'tendril_left', rev(EAR), pal);
  for (const [name, xx, roll] of [['horn_right', hx + hw - 2.5, -22.5], ['horn_left', hx + 0.5, 22.5]]) {
    const hrn = editor.addCube({ name, bone: hb, from: [xx, top - 0.5, hcz - 1], size: [2, 5, 2], origin: [xx + 1, top, hcz], rotation: [0, 0, roll] });
    paint(hrn, (face, x, py, ff) => (face === 'up' ? P.glow2 : face === 'down' ? P.pit : py === 0 ? grad(0.02) : grad(0.06 + py * 0.11 + (x === 0 ? 0.06 : 0))));
  }
  // ----- пластины на спине: три чешуи, верх отогнут назад на 22.5°
  const body = cubeByName(editor, o.cube || 'body'), bb = boneOf(editor, body.name), [x, y, z] = body.from, [w, h, d] = body.size, zb = z + d, cx = x + w / 2;
  [[6, 0.74], [5, 0.44], [4, 0.14]].forEach(([pw, fr], i) => {
    const py0 = y + Math.round(h * fr);
    const pl = editor.addCube({ name: 'back_plate_' + (i + 1), bone: bb, from: [cx - pw / 2, py0, zb - 0.5], size: [pw, 3, 1.5], origin: [cx, py0, zb], rotation: [22.5, 0, 0] });
    paint(pl, (face, xx, py, ff) => bonePaint(face, xx, py, ff, i * 0.05));
  });
  // ----- манжеты на ногах
  for (const name of legs) {
    const leg = cubeByName(editor, name), [lx, ly, lz] = leg.from, [lw, lh, ld] = leg.size;
    const cf = editor.addCube({ name: 'cuff_' + name, bone: boneOf(editor, leg.name), from: [lx - 0.5, ly + 1.5, lz - 0.5], size: [lw + 1, 2, ld + 1], origin: [lx + lw / 2, ly + 2.5, lz + ld / 2] });
    paint(cf, (face, xx, py, ff) => bonePaint(face, xx, py, ff, 0.06));
  }
  return [...NAMES, ...addSideRibs(editor, { cube: body.name })];
}

/* ---------- скалк-крипер по референсу пользователя ---------- */
/** Цвета, снятые с референса пользователя (замер по областям картинки): всё темнее и спокойнее основной палитры вардена. */
const RP = {
  headDark: ['#121518', '#172229', '#1b2b34', '#161d23', '#1a333b', '#0f1418'], headTeal: ['#23424b', '#23565a', '#1d434a', '#253d46', '#2a5f62'],
  pit: ['#0b0e12', '#0a0c0e', '#0d1013'], pupil: '#6fb3b1',
  ear: { a: '#86b9b8', b: '#66aaaa', c: '#2f7270', d: '#23565a', e: '#23424b' },
  bodyDark: ['#131718', '#151d24', '#182329', '#13181b', '#1b2832', '#0e1315'], bodyTeal: ['#1a393c', '#1c3c43', '#243b44', '#1a464b'],
  legDark: ['#131719', '#0e1213', '#131719', '#0c0e11', '#101416'], spark: '#3a8784',
  bone: ['#a3a28e', '#999886', '#8c8e7e'], boneMid: ['#838677', '#787c74'], boneDark: ['#636558', '#555a57', '#54564b'],
  coreDark: ['#19383b', '#1b3c45'], core: ['#255556', '#2b6564'], coreLight: '#347675', glow: '#5fa9a6',
};
const REF_EAR = ['a.a..a', 'b.b.ab', 'bbcbb.', '.cccb.', '..cdd.', '...dde', '....ee']; // правое ухо, вид спереди: корень справа внизу (у головы), отростки вверх
const REF_CHEST = ['........', '.k....k.', 'kBb..bBk', 'BBttttBB', 'BbTccTbB', 'bBtcgtBb', 'BbTccTbB', 'kBttttBk', '.Bb..bB.', '.kB..Bk.', '..k..k..', '........'];
const REF_BACK = ['........', '.kBBBBk.', '........', '.kBbbBk.', '...tt...', 'kBBbbBBk', '........', '.kBBBBk.', '...tt...', '..kBBk..', '........', '........'];
const REF_SIDE = ['....', 'k...', '...B', 'k.bB', '...B', 'kk.b', '...B', 'k.bB', '...b', 'k..k', '....', '....']; // правый бок (east): слева зад, справа перёд
const REF_TOES = ['....', '....', '....', 'k.k.', 'B.B.', 'B.b.'];
/**
 * Скалк-крипер 1 в 1 по референсу: бирюзовая пятнистая голова с ванильным чёрным лицом и бирюзовыми зрачками,
 * ветвистые уши-отростки (2D) по верхним углам головы, грудная клетка из кости с ядром на груди,
 * костяные полосы-позвонки на спине, тёмные ноги с искрами и костяными когтями-полосами внизу.
 * Убирает прежние рога, пластины, манжеты и наружные рёбра. Кости не трогает.
 */
export function addCreeperRefKit(editor, o = {}) {
  const legs = o.legs || ['right_hind_leg', 'left_hind_leg', 'right_front_leg', 'left_front_leg'];
  dropOld(editor, ['tendril_right', 'tendril_left', 'horn_right', 'horn_left', 'back_plate_1', 'back_plate_2', 'back_plate_3', ...legs.map((l) => 'cuff_' + l), 'rib_right_1', 'rib_right_2', 'rib_left_1', 'rib_left_2']);
  const seed = o.seed ?? 67;
  const v = (f, x, y, k) => hash(f.x + x, f.y + y, seed + k);
  const pick = (list, t) => list[Math.min(list.length - 1, Math.floor(t * list.length))];
  const PAL = {
    B: (f, x, y) => pick(RP.bone, v(f, x, y, 1)), b: (f, x, y) => pick(RP.boneMid, v(f, x, y, 2)), k: (f, x, y) => pick(RP.boneDark, v(f, x, y, 3)),
    t: (f, x, y) => pick(RP.coreDark, v(f, x, y, 4)), T: (f, x, y) => pick(RP.core, v(f, x, y, 4)), c: () => RP.coreLight, g: () => RP.glow,
  };
  const map = (cube, face, rows) => { const f = cube.faces[face]; if (!f) return; rows.forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch] && x < f.w && y < f.h) px(editor, f, x, y, PAL[ch](f, x, y)); })); };
  /** Пятнистая основа из цветов референса: тёмные тона вперемешку, где шум высокий — приглушённая бирюза. */
  const skin = (cube, darks, teals, amount, k0) => { for (const f of Object.values(cube.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const n = noise(f.x + x, f.y + y, 2.2, seed + k0) * 0.75 + v(f, x, y, k0) * 0.25;
    px(editor, f, x, y, n > 1 - amount ? pick(teals, v(f, x, y, k0 + 1)) : pick(darks, v(f, x, y, k0 + 2)));
  } };
  // ----- голова: тёмный сланец с крупными пятнами приглушённой бирюзы (цвета сняты с референса)
  const head = cubeByName(editor, o.head || 'head'), hb = boneOf(editor, head.name), [hx, hy, hz] = head.from, [hw, hh, hd] = head.size, top = hy + hh;
  skin(head, RP.headDark, RP.headTeal, 0.6, 11);
  const fn = head.faces.north, at = (x, y) => (x < 0 || y < 0 || x >= fn.w || y >= fn.h ? '.' : CREEPER_FACE[Math.min(7, Math.floor((y * 8) / fn.h))][Math.min(7, Math.floor((x * 8) / fn.w))]);
  for (let y = 0; y < fn.h; y++) for (let x = 0; x < fn.w; x++) {
    if (at(x, y) === '.') continue;
    const inner = x < fn.w / 2 ? x + 1 : x - 1;
    px(editor, fn, x, y, at(x, y) === 'E' && at(inner, y) !== 'E' && at(x, y + 1) !== 'E' ? RP.pupil : pick(RP.pit, v(fn, x, y, 7)));
  }
  // ----- уши-отростки на верхних углах головы
  const zc = hz + Math.round(hd / 2), y0 = top - 4, ew = REF_EAR[0].length, eh = REF_EAR.length;
  editor.addCube({ name: 'tendril_right', bone: hb, from: [hx + hw, y0, zc], size: [ew, eh, 0], origin: [hx + hw, y0, zc] });
  editor.addCube({ name: 'tendril_left', bone: hb, from: [hx - ew, y0, zc], size: [ew, eh, 0], origin: [hx, y0, zc] });
  drawPlane(editor, 'tendril_right', REF_EAR, RP.ear); drawPlane(editor, 'tendril_left', rev(REF_EAR), RP.ear);
  // ----- тело: почти чёрная синева с редкой бирюзой; грудная клетка с ядром спереди, позвонки сзади, рёбра заходят на бока
  const body = cubeByName(editor, o.cube || 'body');
  skin(body, RP.bodyDark, RP.bodyTeal, 0.22, 21);
  map(body, 'north', REF_CHEST); map(body, 'south', REF_BACK); map(body, 'east', REF_SIDE); map(body, 'west', rev(REF_SIDE));
  // ----- ноги: почти чёрные с редкими бирюзовыми искрами, внизу когти-полосы из серой кости
  for (const name of legs) {
    const leg = cubeByName(editor, name);
    skin(leg, RP.legDark, RP.bodyTeal, 0.08, 31);
    for (const face of ['north', 'east', 'west', 'south']) {
      const f = leg.faces[face];
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (v(f, x, y, 9) > 0.92) px(editor, f, x, y, v(f, x, y, 10) < 0.5 ? RP.spark : RP.core[0]);
      if (face !== 'south' || /front/.test(name)) map(leg, face, REF_TOES);
    }
  }
  return ['tendril_right', 'tendril_left'];
}

const RIB = ['....12', '..2344', '.34432', '443t..', '2t....']; // правое ребро, вид спереди: от позвоночника наружу и вниз
const RIB_PAL = { 4: P.bone4, 3: P.bone3, 2: P.bone1, 1: P.bone0, t: P.teal2 };
/** Наружные рёбра по бокам тела: по паре костяных дуг с каждой стороны, торчат из-за спины в стороны — как рёбра вардена. */
export function addSideRibs(editor, o = {}) {
  dropOld(editor, ['rib_right_1', 'rib_right_2', 'rib_left_1', 'rib_left_2']);
  const body = cubeByName(editor, o.cube || 'body'), bone = boneOf(editor, body.name), [x, y, z] = body.from, [w, h, d] = body.size;
  const ww = RIB[0].length, hh = RIB.length, zz = z + d + (o.offset ?? 1), names = [];
  [0, 1].forEach((i) => {
    const y0 = y + h - 2 - hh - i * (hh - 1);
    editor.addCube({ name: `rib_right_${i + 1}`, bone, from: [x + w - 1, y0, zz], size: [ww, hh, 0], origin: [x + w - 1, y0 + hh, zz] });
    editor.addCube({ name: `rib_left_${i + 1}`, bone, from: [x + 1 - ww, y0, zz], size: [ww, hh, 0], origin: [x + 1, y0 + hh, zz] });
    drawPlane(editor, `rib_right_${i + 1}`, rev(RIB), RIB_PAL); drawPlane(editor, `rib_left_${i + 1}`, RIB, RIB_PAL);
    names.push(`rib_right_${i + 1}`, `rib_left_${i + 1}`);
  });
  return names;
}

/**
 * Красит всю модель в стиле вардена.
 * opts: ribs — куб с клиньями спереди и позвоночником сзади (по умолчанию body или самый крупный),
 *       core — куб с ядром на передней грани (по умолчанию тот же, если хватает высоты; false — без ядра),
 *       patches — кубы с пятном скалка сверху (по умолчанию head), face — куб с лицом (по умолчанию head), eyes: false — без глаз, teeth: false — без зубов,
 *       boneLimbs — кубы, целиком покрытые костью сверху вниз (например руки), boneLength — доля их высоты под кость, boneFrom: 'bottom' — кость снизу, на кистях,
 *       faceStyle: 'zombie' — лицо зомби в палитре скалка (glowEyes: true — со светящимися зрачками),
 *       faceStyle: 'skull' — костяная маска-череп (glowEyes: false — без зрачков),
 *       claws — кубы с когтями (по умолчанию все с «leg» в имени), sparkle — густота искр, seed,
 *       detail — насыщенность основы деталями: 0 — почти ровная, как у оригинала на больших гранях; 1 — по умолчанию, без плоских мест.
 */
export function paintSculk(editor, opts = {}) {
  const info = editor.info(), cubes = [];
  const walk = (list) => list.forEach((b) => { cubes.push(...b.cubes); walk(b.bones); });
  walk(info.bones); cubes.push(...info.looseCubes);
  for (let i = cubes.length - 1; i >= 0; i--) if (cubes[i].size.includes(0)) cubes.splice(i, 1); // 2D-плоскости не закрашиваем: у них прозрачный фон
  if (!cubes.length) throw new Error('В модели нет кубов');
  void 0;
  const vol = (c) => c.size[0] * c.size[1] * c.size[2];
  const main = opts.ribs === false ? null : opts.ribs || (cubes.find((c) => c.name === 'body') || [...cubes].sort((a, b) => vol(b) - vol(a))[0]).name; // ribs: false — без рёбер и позвоночника
  const coreCube = opts.core === false ? null : opts.core ?? main, patches = opts.patches || ['head'], faceCube = opts.face ?? 'head';
  const clawCubes = opts.claws || cubes.filter((c) => /leg/.test(c.name)).map((c) => c.name);
  const seed = opts.seed ?? 7, r = rng(seed);
  editor.batch(() => {
    for (const c of cubes) { base(editor, c, seed, r, opts.detail ?? 1); if (opts.skin === 'plates') plates(editor, c, seed); else if (opts.skin === 'deep') deep(editor, c, seed); fringe(editor, c, seed, r); }
    for (const c of cubes) {
      const n = c.faces.north;
      if (c.name === main) {
        const withCore = c.name === coreCube && n && n.h >= 16, // на низкой грани ядро и рёбра вместе не помещаются — остаются рёбра
           coreH = withCore ? Math.min(6, Math.round(n.h * 0.36)) : 0;
        ribs(editor, c, 'north', seed, r, { top: withCore ? coreH : 1 });
        if (withCore) core(editor, c, 'north', seed, r, { h: coreH });
        spine(editor, c, 'south', seed);
      } else if (c.name === coreCube) core(editor, c, 'north', seed, r);
      if (patches.includes(c.name)) patch(editor, c, 'up', seed, r);
      if (clawCubes.includes(c.name)) claws(editor, c, 'north');
      if ((opts.boneLimbs || []).includes(c.name)) boneLimb(editor, c, seed, r, { length: opts.boneLength, from: opts.boneFrom });
      if (c.name === faceCube && n) { if (opts.faceStyle === 'zombie') zombieFace(editor, c, 'north', { glowEyes: opts.glowEyes, skin: opts.skin === 'plates' ? ASH_SKIN : opts.skin === 'deep' ? DEEP_SKIN : undefined }); else if (opts.faceStyle === 'skull') skullFace(editor, c, 'north', { glowEyes: opts.glowEyes }); else face(editor, c, 'north', { eyes: opts.eyes, teeth: opts.teeth }); }
    }
    for (const c of cubes) sparkles(editor, c, r, opts.sparkle ?? 0.01, c.name === faceCube ? 'north' : null);
  });
  return { cubes: cubes.length, main, core: coreCube, patches, face: faceCube, claws: clawCubes, colors: editor.colors({ limit: 999 }).length };
}

export default (editor) => paintSculk(editor);

/* ---------- скалк-эндермен (sculk_enderman) ---------- */
const ENDER_EYES = ['cgG..Ggc'];                         // глаза-полоски, как у эндермена: внутри ярче
const ELBOW = ['..54', '.43.', '32..', 't...'];           // костяная шпора на локте, вид с правого бока: зад слева
const ELBOW_PAL = { 5: P.bone5, 4: P.bone4, 3: P.bone3, 2: P.bone1, t: P.teal2 };
/** Кость на маленьком кубе: светлая сверху, книзу темнеет в бирюзу, низ — тень. */
const paintBone = (editor, c, seed, k = 0) => {
  for (const [face, f] of Object.entries(c.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const e = Math.min(x, y, f.w - 1 - x, f.h - 1 - y), n = noise(f.x + x, f.y + y, 1.6, seed) * 0.12;
    editor.setPixel(f.x + x, f.y + y, face === 'down' ? mix(P.base, P.teal1, 0.4) : face === 'up' ? grad(0.03 + k + n + (e === 0 ? 0.1 : 0)) : grad(0.06 + k + n + (y / Math.max(1, f.h - 1)) * 0.38 + (x === 0 || x === f.w - 1 ? 0.06 : 0)));
  }
};
/**
 * Покраска эндермена в стиле вардена — для копии модели с обычной плотностью (1 пиксель на единицу).
 * Голова: тёмная, сверху пятно скалка, глаза-полоски бирюзового свечения, трещина рта.
 * Торс: костяные клинья на груди, под ними светящееся сердце, позвоночник на спине.
 * Кисти и стопы — кость снизу с когтями. o.arms / o.feet — имена кубов кистей и стоп.
 */
export function paintEnderman(editor, o = {}) {
  const arms = o.arms || ['right_arm_0', 'left_arm_0'], feet = o.feet || ['right_leg_0', 'left_leg_0'], seed = o.seed ?? 71, r = rng(seed);
  paintSculk(editor, { ribs: false, core: false, face: '', claws: [...arms, ...feet], patches: [o.head || 'head'], seed, sparkle: 0.014 });
  const torso = cubeByName(editor, o.torso || 'torso');
  ribs(editor, torso, 'north', seed, r, { top: 1, height: 0.5 });
  core(editor, torso, 'north', seed, r, { w: 6, h: 5, y: 6 });
  spine(editor, torso, 'south', seed);
  for (const a of arms) boneLimb(editor, cubeByName(editor, a), seed, r, { from: 'bottom', length: 0.45 });
  for (const a of feet) boneLimb(editor, cubeByName(editor, a), seed, r, { from: 'bottom', length: 0.35 });
  // лицо
  const head = cubeByName(editor, o.head || 'head'), f = head.faces.north, ey = Math.round(f.h / 2);
  for (let x = 0; x < f.w; x++) { px(editor, f, x, ey - 1, mix(P.pit, P.base, hash(x, ey, seed) * 0.6)); px(editor, f, x, ey, P.pit); blend(editor, f, x, ey + 1, P.pit, 0.7); } // тёмная полоса глазниц
  const pal = { c: P.glow1, g: P.glow2, G: P.glow3 };
  [...ENDER_EYES[0]].forEach((ch, x) => { if (!pal[ch]) return; px(editor, f, x, ey, pal[ch]); blend(editor, f, x, ey + 1, P.glow0, 0.3); });
  pit(editor, head, 'north', 2, f.h - 2, f.w - 4, 1);
  for (const x of [2, f.w - 3]) px(editor, f, x, f.h - 2, grad(0.1));                         // клыки по краям трещины
  return { seed };
}
/**
 * Детали эндермена поверх перенесённой текстуры: наплечники и наколенники из кости, шпоры на локтях,
 * 2D-усики по бокам головы, наружные рёбра и гребень на спине, светящиеся кончики сенсоров.
 * Всё в существующих костях, кости не создаются.
 */
export const ENDER_KIT = ['pauldron_right', 'pauldron_left', 'knee_right', 'knee_left', 'elbow_right', 'elbow_left'];
export function addEndermanKit(editor, o = {}) {
  dropOld(editor, ENDER_KIT);
  const seed = o.seed ?? 71;
  for (const [side, up, low, leg] of [['right', 'right_arm_1', 'right_arm_0', 'right_leg_1'], ['left', 'left_arm_1', 'left_arm_0', 'left_leg_1']]) {
    const a = cubeByName(editor, up), [ax, ay, az] = a.from, [aw, ah] = a.size, top = ay + ah;
    paintBone(editor, editor.addCube({ name: 'pauldron_' + side, bone: boneOf(editor, up), from: [ax - 0.75, top - 3, az - 0.75], size: [aw + 1.5, 3.5, aw + 1.5] }), seed);
    const fa = cubeByName(editor, low), [fx, fy, fz] = fa.from, [fw, fh, fd] = fa.size;
    editor.addCube({ name: 'elbow_' + side, bone: boneOf(editor, low), from: [fx + fw / 2, fy + fh - ELBOW.length + 1, fz + fd], size: [0, ELBOW.length, ELBOW[0].length] });
    drawPlane(editor, 'elbow_' + side, ELBOW, ELBOW_PAL);
    const l = cubeByName(editor, leg), [lx, ly, lz] = l.from, [lw, lh] = l.size;
    paintBone(editor, editor.addCube({ name: 'knee_' + side, bone: boneOf(editor, leg), from: [lx - 0.25, ly + 3, lz - 1], size: [lw + 0.5, 3, 1] }), seed, 0.04);
  }
  const names = [...ENDER_KIT, ...addTendrils(editor, { cube: o.head || 'head' }), ...addSideRibs(editor, { cube: o.torso || 'torso' }), ...addBackSpikes(editor, { cube: o.torso || 'torso' })];
  for (const s of o.sensors || ['left_sensor', 'right_sensor']) {                                 // сенсоры: тёмный стебель, светящийся кончик
    const c = cubeByName(editor, s);
    for (const [face, f] of Object.entries(c.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++)
      editor.setPixel(f.x + x, f.y + y, face === 'up' || y < 2 ? P.glow2 : y < 3 ? P.glow1 : face === 'down' ? P.base : grad(0.72 + (y / f.h) * 0.25));
  }
  return names;
}

/* ---------- скалк-паук-проводник (sculk_conduit_spider) ---------- */
const SPIDER_EYES = ['.c....c.', 'GG.gg.GG', 'Gg....gG', '..c..c..']; // глаза на маске: G — центр больших глаз, g — малые, c — тлеющие
const SENSOR = ['a..a..a', 'b.ab.ab', '.bbcbb.', '..ccc..', '...d...', '...d...']; // отростки сенсора над ядром, вид спереди
const SENSOR_PAL = { a: P.glow2, b: P.glow1, c: mix(P.glow1, P.teal3, 0.55), d: P.teal2 };
/** Светящийся куб: от яркой середины к тёмной бирюзе у краёв граней. */
const paintGlow = (editor, c, seed) => { for (const f of Object.values(c.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
  const d = Math.max(Math.abs((x + 0.5) / f.w - 0.5), Math.abs((y + 0.5) / f.h - 0.5)) * 2, n = noise(f.x + x, f.y + y, 1.5, seed) * 0.25;
  editor.setPixel(f.x + x, f.y + y, d + n < 0.45 ? P.glow3 : d + n < 0.8 ? P.glow2 : d + n < 1.05 ? P.glow1 : P.glow0);
} };
/** Старые детали первого варианта (костяной панцирь, клетка) — удаляются при пересборке. */
const SPIDER_OLD = ['brow', 'visor', 'thorax_plate', 'abdomen_tail', 'spinneret', 'carapace_1', 'carapace_2', 'carapace_3', 'conduit_core', 'prong_1', 'prong_2', 'prong_3', 'prong_4', ...['l', 'r'].flatMap((s) => [0, 1, 2, 3].map((i) => `knee_spike_${s}${i}`))];
/**
 * Паук-проводник в стиле вардена — органичный и тёмный, кость только мелкими акцентами (кончики жвал, коготки на ногах).
 * Кости и анимации модели из плагина не трогаются; исходные кубы получают свою развёртку с плотностью 2 пикселя на единицу.
 *   форма: брюшко, грудь и голова скруглены ступенчатыми наростами (сверху, сзади, по бокам) — силуэт луковицы, а не ящика;
 *   голова: тёмный надбровный нарост над гроздью светящихся глаз, жвала сведены к центру;
 *   проводник: светящееся ядро, вросшее в брюшко, вокруг — скалковые отростки сенсора (2D) со светящимися кончиками;
 *   ноги: тёмные с бирюзовой жилой, на концах маленькие костяные коготки.
 */
export const SPIDER_KIT = ['head_top', 'brow_ridge', 'thorax_top', 'abdomen_top', 'abdomen_crown', 'abdomen_rear', 'abdomen_side_l', 'abdomen_side_r', 'spinneret', 'conduit_core', 'sensor_x', 'sensor_z', ...SPIDER_OLD];
export function addConduitSpiderKit(editor, o = {}) {
  const seed = o.seed ?? 83, S = o.uvScale ?? 2, r = rng(seed);
  const legs = []; for (const side of ['l', 'r']) for (let i = 0; i < 4; i++) legs.push({ side, femur: `femur_${side}${i}`, tibia: `tibia_${side}${i}` });
  dropOld(editor, SPIDER_KIT);
  const add = (o2) => editor.addCube({ uvScale: S, ...o2 });
  // ----- голова
  const mask = cubeByName(editor, 'mask'), hb = boneOf(editor, 'mask'), [mx, my, mz] = mask.from, [mw, mh, md] = mask.size, mTop = my + mh;
  editor.setCube('fang_l', { from: [mx + 0.7, my - 1.6, mz - 0.2], size: [0.9, 2.1, 0.9], origin: [mx + 1.15, my + 0.4, mz + 0.25], rotation: [0, 0, 22.5], reallocUV: true });
  editor.setCube('fang_r', { from: [mx + mw - 1.6, my - 1.6, mz - 0.2], size: [0.9, 2.1, 0.9], origin: [mx + mw - 1.15, my + 0.4, mz + 0.25], rotation: [0, 0, -22.5], reallocUV: true });
  add({ name: 'head_top', bone: hb, from: [mx + 0.6, mTop - 0.2, mz + 0.9], size: [mw - 1.2, 0.8, md - 1.3] });
  add({ name: 'brow_ridge', bone: hb, from: [mx + 0.3, mTop - 0.9, mz - 0.45], size: [mw - 0.6, 0.9, 1.4], origin: [0, mTop, mz + 0.95], rotation: [-22.5, 0, 0] }); // нарост над глазами, перёд опущен
  // ----- грудь и брюшко: ступенчатые наросты скругляют форму
  const th = cubeByName(editor, 'thorax'), tb = boneOf(editor, 'thorax'), [tx, ty, tz] = th.from, [tw, thh, td] = th.size;
  add({ name: 'thorax_top', bone: tb, from: [tx + 0.6, ty + thh - 0.2, tz + 0.5], size: [tw - 1.2, 0.7, td - 1] });
  const ab = cubeByName(editor, 'abdomen'), [ax, ay, az] = ab.from, [aw, ah, ad] = ab.size, aTop = ay + ah, aBack = az + ad;
  add({ name: 'abdomen_top', bone: tb, from: [ax + 0.7, aTop - 0.2, az + 0.6], size: [aw - 1.4, 1, ad - 1.2] });
  add({ name: 'abdomen_crown', bone: tb, from: [ax + 1.7, aTop + 0.6, az + 1.6], size: [aw - 3.4, 0.6, ad - 3.2] });
  add({ name: 'abdomen_rear', bone: tb, from: [ax + 0.8, ay + 0.6, aBack - 0.2], size: [aw - 1.6, ah - 1.2, 1] });
  add({ name: 'abdomen_side_l', bone: tb, from: [ax - 0.6, ay + 0.7, az + 0.8], size: [0.8, ah - 1.4, ad - 1.6] });
  add({ name: 'abdomen_side_r', bone: tb, from: [ax + aw - 0.2, ay + 0.7, az + 0.8], size: [0.8, ah - 1.4, ad - 1.6] });
  add({ name: 'spinneret', bone: tb, from: [-0.8, ay + 1.2, aBack + 0.7], size: [1.6, 1.4, 0.9], origin: [0, ay + 1.9, aBack + 0.7], rotation: [22.5, 0, 0] });
  const cz = az + ad * 0.55, cy = aTop + 1.0;
  add({ name: 'conduit_core', bone: tb, from: [-0.9, cy - 0.5, cz - 0.9], size: [1.8, 1.8, 1.8] });
  const sw = SENSOR[0].length / S, sh = SENSOR.length / S;           // плоскости рисуются по пикселю на пиксель текстуры
  add({ name: 'sensor_x', bone: tb, from: [-sw / 2, cy + 0.9, cz], size: [sw, sh, 0] });
  add({ name: 'sensor_z', bone: tb, from: [0, cy + 0.9, cz - sw / 2], size: [0, sh, sw] });
  // ----- покраска: тёмная основа на всём, затем скалк, свечение и мелкая кость
  paintSculk(editor, { ribs: false, core: false, face: '', claws: [], patches: ['abdomen_crown', 'abdomen_top', 'thorax_top', 'head_top'], seed, sparkle: 0.025 });
  for (const n of ['abdomen_side_l', 'abdomen_side_r', 'abdomen_rear']) { const c = cubeByName(editor, n); for (const f of ['east', 'west', 'south']) patch(editor, c, f, seed + 9, r); }
  const rear = cubeByName(editor, 'abdomen_rear');
  core(editor, rear, 'south', seed, r, { w: Math.min(6, rear.faces.south.w - 2), h: Math.min(5, rear.faces.south.h - 2), y: 1 });
  paintGlow(editor, cubeByName(editor, 'conduit_core'), seed);
  drawPlane(editor, 'sensor_x', SENSOR, SENSOR_PAL); drawPlane(editor, 'sensor_z', SENSOR, SENSOR_PAL);
  for (const v of ['venom_l', 'venom_r']) { const c = cubeByName(editor, v); for (const f of Object.values(c.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const n = noise(f.x + x, f.y + y, 1.8, seed + 5); editor.setPixel(f.x + x, f.y + y, n > 0.7 ? P.glow2 : n > 0.48 ? P.glow1 : n > 0.3 ? P.glow0 : P.teal1); } }
  for (const fg of ['fang_l', 'fang_r']) boneLimb(editor, cubeByName(editor, fg), seed, r, { from: 'bottom', length: 0.4 });
  // глаза
  const fn = cubeByName(editor, 'mask').faces.north, ex0 = Math.floor((fn.w - SPIDER_EYES[0].length) / 2), ey0 = Math.max(2, Math.round(fn.h * 0.35));
  for (let y = ey0 - 1; y <= ey0 + SPIDER_EYES.length; y++) for (let x = ex0; x < ex0 + SPIDER_EYES[0].length; x++) blend(editor, fn, x, y, P.pit, 0.55);
  const EP = { G: P.glow3, g: P.glow2, c: P.glow1 };
  SPIDER_EYES.forEach((row, y) => [...row].forEach((ch, x) => { if (EP[ch]) px(editor, fn, ex0 + x, ey0 + y, EP[ch]); }));
  // ноги: жила сверху, маленький костяной коготок на конце голени
  for (const l of legs) for (const name of [l.femur, l.tibia]) {
    const c = cubeByName(editor, name), tip = l.side === 'l' ? -1 : 1, isTibia = name === l.tibia;
    for (const [face, f] of Object.entries(c.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      let u; // 0 — у тела, 1 — у кончика
      if (face === 'east') u = tip > 0 ? 1 : 0; else if (face === 'west') u = tip > 0 ? 0 : 1;
      else { const fromPlusX = face === 'south' ? 1 - (x + 0.5) / f.w : (x + 0.5) / f.w; u = tip > 0 ? 1 - fromPlusX : fromPlusX; }
      if (isTibia && u > 0.84) { editor.setPixel(f.x + x, f.y + y, grad(0.08 + (1 - u) * 1.6)); continue; }
      if (face === 'up' && y === Math.floor(f.h / 2) && u < 0.84) editor.setPixel(f.x + x, f.y + y, (x + (isTibia ? 1 : 0)) % 4 === 0 ? P.glow1 : P.glow0); // приглушённая жила, редкие яркие точки
    }
  }
  return editor.info().warnings;
}

/* ---------- скалк-пиглин-громила (sculk_piglin_brute) ---------- */
/**
 * Покраска ванильного громилы в скалк — для копии модели (loadMob('piglin_brute')). Рисунок оригинала сохраняется:
 * remapToSculk переводит яркость в рампу стиля (золото пояса и наручей становится костью, чёрная одежда — основой),
 * сверху: пятно скалка на макушке, костяные кулаки, когти на ногах, тлеющее ядро в пряжке.
 */
export function paintPiglinBrute(editor, o = {}) {
  const seed = o.seed ?? 91, r = rng(seed);
  const res = remapToSculk(editor, { shift: o.shift ?? 0.4, keepLight: o.keepLight ?? 0.06, glowEyes: true, face: 'head', seed, sparkle: 0.012 });
  const c = (n) => cubeByName(editor, n);
  patch(editor, c('head'), 'up', seed, r);
  for (const a of ['right_arm', 'left_arm']) boneLimb(editor, c(a), seed, r, { from: 'bottom', length: 0.3 });
  for (const l of ['right_leg', 'left_leg']) claws(editor, c(l), 'north');
  const hf = c('head').faces.north;                                                  // глаза: тёмная бровь, светящиеся щёлки
  for (const x of [1, 2, 3, 6, 7, 8]) blend(editor, hf, x, 2, P.pit, 0.8);
  for (const [x, col] of [[2, P.glow1], [3, P.glow2], [6, P.glow2], [7, P.glow1]]) { px(editor, hf, x, 3, col); blend(editor, hf, x, 4, P.glow0, 0.35); }
  const sn = c('snout').faces.north;                                                  // пятачок: светлее кожи, две ноздри-провала
  for (let y = 0; y < sn.h; y++) for (let x = 0; x < sn.w; x++) blend(editor, sn, x, y, P.teal3, 0.45);
  px(editor, sn, 1, 2, P.pit); px(editor, sn, 2, 2, P.pit);
  return res;
}
/**
 * Детали громилы поверх перенесённой текстуры: костяной наплечник на левом плече (наклонён наружу), шипы-гребень на спине,
 * наружные рёбра по бокам. Всё в костях тела и левой руки.
 */
export const PIGLIN_KIT = ['pauldron_left', 'pauldron_spike'];
export function addPiglinBruteKit(editor, o = {}) {
  dropOld(editor, PIGLIN_KIT);
  const seed = o.seed ?? 91, la = cubeByName(editor, 'left_arm'), [x, y, z] = la.from, [w, h, d] = la.size, top = y + h, bone = boneOf(editor, 'left_arm');
  paintBone(editor, editor.addCube({ name: 'pauldron_left', bone, from: [x - 0.75, top - 2.5, z - 0.75], size: [w + 1.5, 3.5, d + 1.5], origin: [x + w / 2, top, z + d / 2] }), seed);
  paintBone(editor, editor.addCube({ name: 'pauldron_spike', bone, from: [x + 0.25, top + 0.5, z + d / 2 - 0.75], size: [1.5, 3, 1.5], origin: [x + 1, top + 0.5, z + d / 2], rotation: [0, 0, 22.5] }), seed, 0.03); // шип наклонён наружу
  return [...PIGLIN_KIT, ...addBackSpikes(editor, { cube: 'body' }), ...addSideRibs(editor, { cube: 'body' })];
}

/* ---------- скалк-разбойник (sculk_pillager) ---------- */
/** Шкала без серо-синей середины: светлое сразу кость, дальше ступени бирюзы. На плотных текстурах серая середина выглядит размытым цифровым градиентом. */
export const STOPS_NO_GREY = [[0, P.bone5], [0.08, P.bone4], [0.16, P.bone3], [0.22, P.teal4], [0.42, P.teal3], [0.6, P.teal2], [0.76, P.teal1], [0.9, P.teal0], [1, P.base]];
/** Уже светящийся бирюзовый пиксель оригинала: насыщенный, зелёный и синий заметно выше красного. */
export const isGlow = (v) => { const [r, g, b] = rgb(v.slice(0, 7)); return g > 120 && b > 120 && g - r > 70 && b - r > 70; };
const PILLAGER_BODY = ['body', 'head', 'nose', 'right_arm', 'left_arm', 'right_leg', 'left_leg'];
/**
 * Разбойник в стиле вардена. Модель из плагина (полная, с арбалетом из 103 кубиков) не меняется по форме:
 * перекрашиваются только кубы тела, рисунок одежды сохраняется, уже светящиеся пиксели оригинала остаются.
 * Сверху: пятно скалка на макушке, скалк на кистях, когти, тлеющее ядро на груди; 3D/2D: усики на голове,
 * костяной наплечник на правом плече, гребень на спине. Арбалет и его кость не трогаются.
 */
export const PILLAGER_KIT = ['pauldron_right', 'pauldron_left', 'quiver', 'quiver_bolts'];
/**
 * Кубики-пиксели предмета (арбалета) в плагине берут цвет из угла текстуры, который совпадает с гранью тела.
 * Даём каждому кубику свою развёртку и заливаем его исходным цветом — тогда перекраска тела предмет не задевает.
 * Повторный вызов ничего не меняет: у переселённых кубиков грани уже не пересекаются с телом.
 */
export function detachItemPixels(editor, match = /crossbow/) {
  const all = []; const walk = (l) => l.forEach((b) => { all.push(...b.cubes); walk(b.bones); }); walk(editor.info().bones);
  const items = all.filter((c) => match.test(c.name)), others = all.filter((c) => !match.test(c.name));
  const hit = (c) => Object.values(c.faces).some((r) => others.some((b) => Object.values(b.faces).some((q) => r.x < q.x + q.w && q.x < r.x + r.w && r.y < q.y + q.h && q.y < r.y + r.h)));
  const todo = items.filter(hit).map((c) => ({ name: c.name, cols: Object.fromEntries(Object.entries(c.faces).map(([f, r]) => [f, editor.getPixel(r.x, r.y)])) }));
  for (const t of todo) { editor.setCube(t.name, { reallocUV: true }); const R = cubeByName(editor, t.name).faces; for (const [f, r] of Object.entries(R)) for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) editor.setPixel(r.x + x, r.y + y, t.cols[f] || t.cols.north); }
  return todo.length;
}
export function addPillagerKit(editor, o = {}) {
  dropOld(editor, [...PILLAGER_KIT, 'sprig_right', 'sprig_left']);
  const seed = o.seed ?? 47, body = cubeByName(editor, 'body'), bone = boneOf(editor, 'body'), [x, y, z] = body.from, [w, h, d] = body.size, top = y + h, zb = z + d;
  const paint = (cb, fn) => { for (const [face, f] of Object.entries(cb.faces)) for (let py = 0; py < f.h; py++) for (let px0 = 0; px0 < f.w; px0++) editor.setPixel(f.x + px0, f.y + py, fn(face, px0, py, f)); };
  const L = (t) => grad(t, TEAL, 8);
  // кожаные наплечники с костяными заклёпками по нижней кромке (у Ловца — целиком костяные)
  for (const [name, x0] of [['pauldron_left', x - 4.5], ['pauldron_right', x + w - 0.5]]) // −X — левое плечо моба, +X — правое
    paint(editor.addCube({ name, bone, from: [x0, top - 2.5, z - 0.5], size: [5, 4, d + 1], origin: [x0 + 2.5, top, z + d / 2] }),
      (face, px0, py, f) => face === 'down' ? P.base : face === 'up' ? L(0.1 + hash(f.x + px0, f.y + py, seed) * 0.18) : py === f.h - 2 && px0 % 2 === 0 ? grad(0.05) : py === f.h - 1 ? L(0.55) : L(0.12 + py * 0.08 + hash(f.x + px0, f.y + py, seed + 1) * 0.1));
  // 2D: отростки скалка растут вверх из наплечников (кончики наружу), наружные рёбра и гребень на спине
  const tw = TENDRIL[0].length, th = TENDRIL.length, zc = z + d / 2;
  editor.addCube({ name: 'sprig_right', bone, from: [x + w + 0.5, top + 1.4, zc], size: [tw, th, 0], origin: [x + w + 0.5, top + 1.4, zc] });
  editor.addCube({ name: 'sprig_left', bone, from: [x - 0.5 - tw, top + 1.4, zc], size: [tw, th, 0], origin: [x - 0.5, top + 1.4, zc] });
  drawPlane(editor, 'sprig_right', TENDRIL, TENDRIL_PAL); drawPlane(editor, 'sprig_left', rev(TENDRIL), TENDRIL_PAL);
  return [...PILLAGER_KIT, 'sprig_right', 'sprig_left', ...addTendrils(editor, { cube: 'head' }), ...addSideRibs(editor, { cube: o.ribsCube || 'body' }), ...addBackSpikes(editor, { cube: o.spikesCube || 'body' })];
}

/**
 * Пятна скалка поверх перекрашенной текстуры: тёмная основа с бирюзовыми ячейками и светящимися точками, как у блока скалка.
 * Без плавных переходов: каждый пиксель — один из нескольких тонов. Внизу боковых граней пятен больше (скалк ползёт снизу).
 * o.cubes — имена кубов, o.amount — доля площади (0…1, по умолчанию 0.4), o.block — размер «пикселя» узора
 * (2 для текстур с плотностью 2, чтобы узор был в масштабе Minecraft), o.climb — насколько больше пятен у низа (по умолчанию 0.35).
 */
export function sculkOverlay(editor, o = {}) {
  const seed = o.seed ?? 101, amount = o.amount ?? 0.4, B = o.block ?? 1, climb = o.climb ?? 0.35;
  for (const name of o.cubes) {
    const c = cubeByName(editor, name);
    for (const [face, f] of Object.entries(c.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      const gx = Math.floor((f.x + x) / B), gy = Math.floor((f.y + y) / B);
      const low = SIDES.includes(face) ? Math.pow(y / Math.max(1, f.h - 1), 1.5) * climb : face === 'down' ? climb : 0;
      const m = noise(gx, gy, 3.2, seed) * 0.75 + hash(gx, gy, seed + 7) * 0.25 + low;
      if (m < 1 - amount) continue;
      const rim = m < 1 - amount + 0.06, cell = noise(gx, gy, 1.4, seed + 1), k = hash(gx, gy, seed + 3);
      let col = rim ? P.teal1 : cell > 0.66 ? P.teal3 : cell > 0.5 ? P.teal2 : cell > 0.34 ? P.teal0 : P.base;
      if (!rim && k < 0.035) col = P.glow2; else if (!rim && k < 0.07) col = P.glow1; else if (!rim && k < 0.1) col = P.teal4;
      editor.setPixel(f.x + x, f.y + y, col);
    }
  }
}

/* ---------- скалк-разбойник, вариант «как Ловец»: рисуется с нуля в обычном масштабе ---------- */
/**
 * Покраска тела разбойника для копии модели с плотностью 1 (кубы body 8×12×6, head 8×10×8, nose 2×4×2, руки и ноги 4×12×4).
 * Основа зомби-вардена (тёмный скалк с бирюзовыми подпалинами), поверх — узнаваемые детали разбойника, нарисованные вручную:
 * лицо с тёмной сплошной бровью, светящимися глазами и длинным носом; пояс с костяной пряжкой, рваная накидка спереди,
 * ремень наискось через спину, наплечники и манжеты, отвороты сапог, когти.
 */
/** Одежда разбойника в своей палитре (снята с оригинала, кафтан чуть светлее, чтобы не сливался со скалком). */
export const PILLAGER_CLOTH = {
  coat: ['#262a44', '#2b3050', '#30365a', '#2a2e4b', '#353c63'], coatDark: ['#1d2034', '#20233a'],
  leather: ['#4c382d', '#593e2f', '#664533', '#6f4b36'], leatherDark: ['#3e3029', '#2d2a2b'],
  cloth: ['#564b4b', '#5f5352', '#6b5c59', '#635655', '#4e4545'], buckle: ['#b9b28f', '#d1d6b6'],
};
export function paintPillagerFresh(editor, o = {}) {
  const seed = o.seed ?? 97, c = (n) => cubeByName(editor, n), C = PILLAGER_CLOTH;
  paintSculk(editor, { ribs: false, core: false, face: '', claws: ['right_leg', 'left_leg'], patches: ['head'], seed, sparkle: 0.012 });
  const pick = (list, f, x, y, k = 0) => list[Math.floor(hash(f.x + x, f.y + y, seed + k) * list.length)];
  // скалк прорастает сквозь одежду крупными пятнами, гуще к низу; там одежду не рисуем
  const grown = (name, face, f, x, y) => { const low = SIDES.includes(face) ? (y / Math.max(1, f.h - 1)) * (/leg/.test(name) ? 0.45 : 0.25) : 0; return noise(f.x + x, f.y + y, 2.6, seed + 11) * 0.8 + low > 0.74; };
  const wear = (name, list, faces, rows, k) => { const cube = c(name); for (const face of faces) { const f = cube.faces[face]; if (!f) continue;
    for (let y = 0; y < f.h; y++) { if (rows && !rows(y, f, face)) continue; for (let x = 0; x < f.w; x++) { if (grown(name, face, f, x, y)) continue;
      const edge = SIDES.includes(face) && (x === 0 || x === f.w - 1);
      px(editor, f, x, y, edge && list === C.coat ? pick(C.coatDark, f, x, y, k) : pick(list, f, x, y, k)); } } } };
  const ALL = ['north', 'south', 'east', 'west', 'up', 'down'];
  // лицо — скалк
  const hf = c('head').faces.north;
  for (let x = 0; x < hf.w; x++) px(editor, hf, x, 3, x === 0 || x === hf.w - 1 ? P.teal0 : P.pit);
  for (const [x, col] of [[1, P.glow1], [2, P.glow2], [5, P.glow2], [6, P.glow1]]) px(editor, hf, x, 4, col);
  for (const x of [1, 2, 5, 6]) blend(editor, hf, x, 5, P.glow0, 0.4);
  for (let x = 2; x < 6; x++) px(editor, hf, x, 8, P.pit);
  for (const f of Object.values(c('nose').faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) px(editor, f, x, y, grad(y >= f.h - 1 ? 0.62 : 0.72 - y * 0.03, TEAL, 8));
  // кафтан, рукава до кистей, штаны
  wear('body', C.coat, ALL, null, 1);
  for (const a of ['right_arm', 'left_arm']) wear(a, C.coat, ALL.filter((f) => f !== 'down'), (y, f, face) => face === 'up' || y < f.h - 3, 2);
  for (const l of ['right_leg', 'left_leg']) wear(l, C.coat, ['north', 'south', 'east', 'west', 'up'], (y, f, face) => face === 'up' || y < f.h - 4, 3);
  // кожа: пояс, ремень через спину, наплечники, манжеты, отвороты сапог
  const b = c('body'), belt = 7;
  wear('body', C.leather, ['north', 'south', 'east', 'west'], (y) => y === belt || y === belt + 1, 4);
  const bn = b.faces.north; for (const [x, y] of [[3, belt], [4, belt], [3, belt + 1], [4, belt + 1]]) px(editor, bn, x, y, pick(C.buckle, bn, x, y, 5));
  const bs = b.faces.south; for (let i = 0; i < bs.h - 2; i++) { const x = bs.w - 1 - Math.round(i * (bs.w - 1) / (bs.h - 3)); for (const dx of [0, -1]) if (x + dx >= 0 && !grown('body', 'south', bs, x + dx, i)) px(editor, bs, x + dx, i, pick(dx ? C.leatherDark : C.leather, bs, x + dx, i, 6)); }
  for (const a of ['right_arm', 'left_arm']) { wear(a, C.leather, ['north', 'south', 'east', 'west', 'up'], (y, f, face) => face === 'up' || y < 3, 7); wear(a, C.leatherDark, ['north', 'south', 'east', 'west'], (y, f) => y === f.h - 4, 8); }
  for (const l of ['right_leg', 'left_leg']) { wear(l, C.leather, ['north', 'south', 'east', 'west'], (y, f) => y === f.h - 4 || y === f.h - 3, 9); wear(l, C.leatherDark, ['north', 'south', 'east', 'west'], (y, f) => y >= f.h - 2, 10); }
  // рваная накидка спереди
  const rag = [2, 3, 1, 3, 2, 3, 1, 2];
  for (let x = 0; x < bn.w; x++) for (let y = belt + 2; y < Math.min(bn.h, belt + 2 + rag[x % rag.length]); y++) if (!grown('body', 'north', bn, x, y)) px(editor, bn, x, y, pick(C.cloth, bn, x, y, 11));
  claws(editor, c('right_leg'), 'north'); claws(editor, c('left_leg'), 'north');
  return { seed };
}

/**
 * Разбойник «как Ловец» — для копии модели с плотностью 1: основа и лицо зомби-вардена (бирюзовая кожа, тёмные глаза-щёлки
 * со светящимися зрачками), снаряжение Ловца без спины: витой канат через грудь и пояс, тёмный капюшон с костяной кромкой,
 * правая рука обмотана канатом. Нос — та же кожа. Наплечники ставит addPillagerKit на кость тела (руки разбойника повёрнуты).
 */
export function paintPillagerTrapper(editor, o = {}) {
  const seed = o.seed ?? 47;
  paintSculk(editor, { faceStyle: 'zombie', glowEyes: true, ribs: false, core: false, patches: [], claws: ['right_leg', 'left_leg'], seed });
  addTrapperKit(editor, { back: false, bothShoulders: false, seed });
  const nose = cubeByName(editor, 'nose');
  for (const [face, f] of Object.entries(nose.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++)
    px(editor, f, x, y, grad(face === 'down' ? 0.5 : Math.max(0, 0.72 - (y / f.h) * 0.36 - (x === 0 || x === f.w - 1 ? 0 : 0.06)), SKIN, 8));
  const nf = nose.faces.north; px(editor, nf, 0, nf.h - 1, P.pit); px(editor, nf, nf.w - 1, nf.h - 1, P.pit);   // ноздри
  return { seed };
}

/* ---------- разбойник-стрелок: лицо оригинала, своя одежда ---------- */
const EVOKER_RUNE = ['.g.g.', '..G..', 'gGGGg', '..G..', '.g.g.', '..g..']; // руна скалка на груди мантии
const BOLTS = ['5..5.5', '4..4.4', '3.33.3', 't.tt.t', 't..t.t']; // болты из колчана, вид сзади: костяные наконечники вверху
/**
 * Лицо с оригинала, переведённое в кожу скалка: rows — пиксели грани в плотности 2 (как в плагине), сжимаются 2×2 → 1.
 * Яркость кожи → рампа SKIN ступенями, тёмные брови и глаза остаются тёмными, светящиеся пиксели — свечением.
 */
function faceFromOriginal(editor, f, rows, seed, bias = 0) {
  const lum = (v) => { const [r, g, b] = rgb(v.slice(0, 7)); return 0.3 * r + 0.59 * g + 0.11 * b; };
  const sy = rows.length / f.h, sx = rows[0].length / f.w, cells = [];
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const px4 = []; for (let dy = 0; dy < sy; dy++) for (let dx = 0; dx < sx; dx++) { const v = rows[Math.floor(y * sy + dy)]?.[Math.floor(x * sx + dx)]; if (v) px4.push(v); }
    cells.push({ x, y, glow: px4.some(isGlow), l: px4.length ? px4.reduce((a, v) => a + lum(v), 0) / px4.length : 0 });
  }
  const ls = cells.map((c) => c.l).sort((a, b) => a - b), mid = (ls[Math.floor(ls.length * 0.05)] + ls[Math.floor(ls.length * 0.95)]) / 2;
  const span = Math.max(90, ls[Math.floor(ls.length * 0.95)] - ls[Math.floor(ls.length * 0.05)]), lo = mid - span / 2; // однотонную грань не растягиваем на всю шкалу — иначе шум превращается в шахматку
  for (const c of cells) px(editor, f, c.x, c.y, c.glow ? P.glow2 : grad(Math.max(0, Math.min(1, ((c.l - lo) / span) * (1 - bias) + bias)), SKIN, 7));
}
/**
 * Разбойник-стрелок для копии модели с плотностью 1. Основа зомби-вардена, лицо — с оригинала (o.face, o.nose — пиксели граней плагина).
 * Одежда отличается от Ловца: без капюшона; кожаная перевязь наискось с костяными заклёпками (вместо каната), пояс с костяной пряжкой,
 * рваная накидка спереди; колчан и наплечники ставит addPillagerKit.
 */
export function paintPillagerRanger(editor, o = {}) {
  const seed = o.seed ?? 47, c = (n) => cubeByName(editor, n), L = (t) => grad(t, TEAL, 8);
  paintSculk(editor, { ribs: false, core: false, face: '', patches: ['head'], claws: ['right_leg', 'left_leg'], seed });
  if (o.face) faceFromOriginal(editor, c('head').faces.north, o.face, seed, o.faceBias ?? 0);
  if (o.nose) for (const [face, rows] of Object.entries(o.nose)) faceFromOriginal(editor, c('nose').faces[face], rows, seed, 0.45); // нос светлее: выступает на лице
  const b = c('body'), belt = 7;
  for (const n of SIDES) { const f = b.faces[n]; for (let x = 0; x < f.w; x++) { px(editor, f, x, belt, L(0.2 + hash(f.x + x, 1, seed) * 0.15)); px(editor, f, x, belt + 1, L(0.45)); } }
  const bn = b.faces.north; for (const [x, y] of [[3, belt], [4, belt], [3, belt + 1], [4, belt + 1]]) px(editor, bn, x, y, grad(0.06));
  const rag = [2, 3, 1, 3, 2, 3, 1, 2];
  for (let x = 0; x < bn.w; x++) for (let y = belt + 2; y < Math.min(bn.h, belt + 2 + rag[x % 8]); y++) px(editor, bn, x, y, L(0.12 + hash(bn.x + x, bn.y + y, seed + 3) * 0.2));
  const strap = (f, mirror) => { for (let y = 0; y < belt; y++) { const t = y / (belt - 1), sx = Math.round(t * (f.w - 2)), x = mirror ? f.w - 2 - sx : sx;
    px(editor, f, x, y, y % 3 === 1 ? grad(0.05) : L(0.15)); px(editor, f, x + 1, y, L(0.32)); } };
  if (o.straps === 'x') { strap(b.faces.south, false); strap(b.faces.south, true); }   // поборник: ремни крест-накрест на спине
  else { strap(b.faces.north, false); strap(b.faces.south, true); }                  // разбойник: перевязь от правого плеча к левому бедру, заклёпки через 3
  if (o.mantle) {                                                                     // вызыватель: мантия поверх тела
    const m = c(o.mantle), mn = m.faces.north, cx = Math.floor(mn.w / 2), mb = Math.round(mn.h * 0.34);
    for (let y = 0; y < mn.h; y++) for (const x of [cx - 1, cx]) px(editor, mn, x, y, y < mb ? L(0.1) : P.pit); // разрез спереди (ниже пояса — провал)
    for (let y = mb; y < mn.h; y++) for (const x of [cx - 2, cx + 1]) px(editor, mn, x, y, y % 3 === 0 ? grad(0.05) : L(0.3));   // окантовка с костяными заклёпками
    for (const n of SIDES) { const f = m.faces[n]; for (let x = 0; x < f.w; x++) { px(editor, f, x, mb - 1, L(0.2 + hash(f.x + x, 2, seed) * 0.15)); px(editor, f, x, mb, L(0.45)); }
      const hem = [2, 1, 3, 1, 2, 3, 1, 2, 1];                                      // рваный подол
      for (let x = 0; x < f.w; x++) for (let k = 0; k < hem[x % hem.length]; k++) px(editor, f, x, f.h - 1 - k, k === 0 ? P.teal1 : L(0.35 + k * 0.1)); }
    for (const [x, y] of [[cx - 1, mb - 1], [cx, mb - 1], [cx - 1, mb], [cx, mb]]) px(editor, mn, x, y, grad(0.06));                     // пряжка
    const ex = cx - 2, ey = 2;
    EVOKER_RUNE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'G') px(editor, mn, ex + x, ey + y, P.glow2); else if (ch === 'g') px(editor, mn, ex + x, ey + y, P.glow1); }));
  }
  if (o.hood) {                                                                       // капюшон: верх, бока и затылок головы темнее, костяная кромка у лица
    const hd = c('head');
    for (const [face, f] of Object.entries(hd.faces)) { if (face === 'north' || face === 'down') continue;
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) px(editor, f, x, y, mix(L(0.55 + hash(f.x + x, f.y + y, seed + 9) * 0.25), P.pit, 0.35));
      if (face === 'east' || face === 'west') for (let y = 0; y < f.h; y++) px(editor, f, face === 'east' ? f.w - 1 : 0, y, y % 2 ? grad(0.3) : grad(0.12)); }
    const hn = hd.faces.north; for (let x = 0; x < hn.w; x++) px(editor, hn, x, 0, x % 2 ? grad(0.3) : grad(0.12));
  }
  return { seed };
}

/* ---------- скалк-разоритель (sculk_ravager) ---------- */
/**
 * Покраска разорителя для копии модели с плотностью 1 (кубы как в плагине: massive_back 28×25×25, head 22×22×17, snout, jaw, рога, ноги 8×18×8).
 * Основа зомби-вардена; кость — только ступенями (steps 8), без длинных плавных переходов:
 *   тело: рёбра-клинья на боках, позвонки по хребту (верх), тлеющее ядро сзади; голова: тёмные глазницы со светящимися глазами,
 *   пятачок с ноздрями, зубы по краю челюсти, рога из кости (кончики светлее); ноги: костяные манжеты, тёмные копыта, когти.
 */
export function paintRavager(editor, o = {}) {
  const seed = o.seed ?? 103, r = rng(seed), c = (n) => cubeByName(editor, n), G = (t) => grad(t, STOPS, 8);
  const legs = ['right_front_leg', 'right_back_leg', 'left_front_leg', 'left_back_leg'];
  paintSculk(editor, { ribs: false, core: false, face: '', claws: legs, patches: ['head', 'massive_back'], seed, sparkle: 0.012 });
  const body = c('massive_back');
  for (const side of ['east', 'west']) ribs(editor, body, side, seed, r, { top: 1, height: 0.5, x: 2, steps: 7 });
  spine(editor, body, 'up', seed, { rows: Math.round(body.faces.up.h * 0.55), steps: 7 });
  core(editor, body, 'south', seed, r, { w: 9, h: 7, y: 6 });
  // голова
  const hf = c('head').faces.north, ew = 5, ey = 9;
  for (const ex of [3, hf.w - 3 - ew]) {
    for (let y = ey - 1; y <= ey + 2; y++) for (let x = ex - 1; x <= ex + ew; x++) px(editor, hf, x, y, y === ey - 1 ? P.teal0 : P.pit);   // глазница с бровью
    const inner = ex < hf.w / 2 ? ex + ew - 2 : ex;
    px(editor, hf, inner, ey + 1, P.glow2); px(editor, hf, inner + 1, ey + 1, P.glow3); px(editor, hf, inner, ey, P.glow1); px(editor, hf, inner + 1, ey, P.glow1);
  }
  const sn = c('snout');
  for (const [face, f] of Object.entries(sn.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) px(editor, f, x, y, grad(face === 'up' ? 0.62 : 0.72 + hash(f.x + x, f.y + y, seed) * 0.12, SKIN, 6));
  const snf = sn.faces.north; for (const x0 of [2, snf.w - 5]) for (let y = 3; y < 6; y++) for (let x = x0; x < x0 + 3; x++) px(editor, snf, x, y, y === 3 ? P.teal0 : P.pit);
  const jaw = c('jaw');
  for (const face of ['north', 'east', 'west']) { const f = jaw.faces[face]; for (let x = 0; x < f.w; x++) px(editor, f, x, 0, x % 2 === 0 ? G(0.04) : P.pit); }
  for (const h of ['right_horn', 'left_horn', 'right_horn_tip', 'left_horn_tip']) {
    const k = c(h), tip = /tip/.test(h);
    for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      const along = tip ? (face === 'north' ? 1 : face === 'south' ? 0 : face === 'up' || face === 'down' ? 1 - y / Math.max(1, f.h - 1) : x / Math.max(1, f.w - 1)) : 1 - y / Math.max(1, f.h - 1);
      px(editor, f, x, y, face === 'down' && !tip ? P.base : G(0.32 - along * 0.28 + (x === 0 || x === f.w - 1 ? 0.06 : 0) + hash(f.x + x, f.y + y, seed + 4) * 0.05));
    }
  }
  // ноги: манжеты и копыта
  for (const l of legs) { const k = c(l);
    for (const n of SIDES) { const f = k.faces[n];
      for (let x = 0; x < f.w; x++) { px(editor, f, x, f.h - 7, G(0.06)); px(editor, f, x, f.h - 6, x % 2 ? G(0.14) : G(0.22)); px(editor, f, x, f.h - 5, x % 2 ? P.teal1 : G(0.3));
        for (let y = f.h - 2; y < f.h; y++) px(editor, f, x, y, y === f.h - 1 ? P.pit : mix(P.pit, P.base, 0.5)); } }
    const d = k.faces.down; for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) px(editor, d, x, y, P.pit);
  }
  return { seed };
}
/** Детали разорителя: 2D-гребень вдоль спины и два отростка сенсора скалка на спине (в кости тела). */
export const RAVAGER_KIT = ['sensor_a_x', 'sensor_a_z', 'sensor_b_x', 'sensor_b_z'];
export function addRavagerKit(editor, o = {}) {
  dropOld(editor, RAVAGER_KIT);
  const body = cubeByName(editor, 'massive_back'), bone = boneOf(editor, 'massive_back'), [x, y, z] = body.from, [w, h, d] = body.size, top = y + h;
  const sw = SENSOR[0].length, sh = SENSOR.length;
  for (const [k, zz, xx] of [['a', z + d * 0.35, x + w * 0.3], ['b', z + d * 0.7, x + w * 0.7]]) {
    editor.addCube({ name: `sensor_${k}_x`, bone, from: [xx - sw / 2, top, zz], size: [sw, sh, 0] });
    editor.addCube({ name: `sensor_${k}_z`, bone, from: [xx, top, zz - sw / 2], size: [0, sh, sw] });
    drawPlane(editor, `sensor_${k}_x`, SENSOR, SENSOR_PAL); drawPlane(editor, `sensor_${k}_z`, SENSOR, SENSOR_PAL);
  }
  dropOld(editor, ['back_spikes']); // у четвероногого «спина» — верх: вертикальный гребень сзади смотрелся бы как полоса на торце
  return RAVAGER_KIT;
}

/* ---------- разоритель, вариант 2: форма со скосами, изогнутые рога, детали ---------- */
export const RAVAGER_ORIG = ['massive_back', 'head', 'snout', 'jaw', 'right_horn', 'right_horn_tip', 'left_horn', 'left_horn_tip', 'right_front_leg', 'right_back_leg', 'left_front_leg', 'left_back_leg'];
const CREST = ['..5...5...5...', '.54..54..54...', '543.543.543.5.', '4321432143214t', 'tt1ttt1ttt1ttt']; // гребень по горбу, вид сбоку: шипы назад-вверх
/**
 * Форма разорителя (для копии модели в плотности 1; те же имена костей, что в плагине). Пивоты костей не меняются,
 * исходные кубы остаются, меняется только форма рогов; новые кубы скругляют силуэт и дают детали.
 */
export function ravagerShape(editor) {
  const add = (o) => editor.addCube(o);
  const B = 'body', H = 'h_head';
  // тело: горб, грудь, бока, зад, брюхо
  add({ name: 'hump', bone: B, from: [-11, 37.5, -6], size: [22, 3.5, 15] });
  add({ name: 'hump_top', bone: B, from: [-7, 40.5, -3.5], size: [14, 2, 9] });
  add({ name: 'chest', bone: B, from: [-15.5, 19, -10], size: [31, 17, 4] });
  add({ name: 'flank_l', bone: B, from: [-15.2, 15, -5], size: [1.2, 19, 19] });
  add({ name: 'flank_r', bone: B, from: [14, 15, -5], size: [1.2, 19, 19] });
  add({ name: 'rump', bone: B, from: [-12, 16, 16.5], size: [24, 19, 1.5] });
  add({ name: 'belly', bone: B, from: [-12, 12, -6], size: [24, 1.2, 21] });
  // голова: макушка, наклонный надбровный нарост, скулы, клыки
  add({ name: 'crown', bone: H, from: [-9, 38.5, -23], size: [18, 2, 13] });
  add({ name: 'brow', bone: H, from: [-11.5, 32, -26.5], size: [23, 3.5, 7], origin: [0, 35.5, -19.5], rotation: [-22.5, 0, 0] });
  add({ name: 'cheek_l', bone: H, from: [-12.2, 18, -23], size: [1.2, 12, 11] });
  add({ name: 'cheek_r', bone: H, from: [11, 18, -23], size: [1.2, 12, 11] });
  add({ name: 'tusk_l', bone: H, from: [-8.5, 13.5, -28.5], size: [2, 5, 2], origin: [-7.5, 18, -27.5], rotation: [0, 0, -22.5] });
  add({ name: 'tusk_r', bone: H, from: [6.5, 13.5, -28.5], size: [2, 5, 2], origin: [7.5, 18, -27.5], rotation: [0, 0, 22.5] });
  // рога: основание (исходный horn), подъём (исходный horn_tip), загиб вперёд и острие — новые
  for (const [s, side] of [[-1, 'right'], [1, 'left']]) {
    const bx = s < 0 ? -15 : 10;
    editor.setCube(`${side}_horn`, { from: [bx, 35, -19], size: [5, 5, 5], origin: [bx + 2.5, 35, -16.5], rotation: [0, 0, s * -22.5] });
    editor.setCube(`${side}_horn_tip`, { from: [bx + s * 2.5 + 0.5, 39.5, -18.5], size: [4, 8, 4], origin: [bx + s * 2.5 + 2.5, 39.5, -16.5], rotation: [0, 0, s * -22.5] });
    add({ name: `${side}_horn_curl`, bone: H, from: [bx + s * 5.5 + 1, 46, -25], size: [3.5, 3.5, 8], origin: [bx + s * 5.5 + 2.75, 47.75, -17], rotation: [-22.5, 0, 0] });
    add({ name: `${side}_horn_point`, bone: H, from: [bx + s * 5.5 + 1.75, 43, -28.5], size: [2, 2, 4], origin: [bx + s * 5.5 + 2.75, 44, -24.5], rotation: [-45, 0, 0] });
  }
  // ноги: копыта шире, костяные наколенники спереди
  for (const l of ['right_front_leg', 'right_back_leg', 'left_front_leg', 'left_back_leg']) {
    const c = cubeByName(editor, l), [x, y, z] = c.from, [w, , d] = c.size;
    add({ name: l + '_hoof', bone: l, from: [x - 0.75, 0, z - 0.75], size: [w + 1.5, 2.5, d + 1.5] });
    add({ name: l + '_knee', bone: l, from: [x + 1, 9, z - 1], size: [w - 2, 4, 1.2] });
  }
  // шипы на плечах, гребень по горбу, отростки сенсора
  add({ name: 'spike_l', bone: B, from: [-14, 36, -7], size: [3, 5, 3], origin: [-12.5, 36, -5.5], rotation: [0, 0, 22.5] });
  add({ name: 'spike_r', bone: B, from: [11, 36, -7], size: [3, 5, 3], origin: [12.5, 36, -5.5], rotation: [0, 0, -22.5] });
  add({ name: 'crest', bone: B, from: [0, 42.5, -4], size: [0, CREST.length, CREST[0].length] });
  const sw = SENSOR[0].length, sh = SENSOR.length;
  for (const [k, xx, zz] of [['a', -8, 10], ['b', 8, 10]]) {
    add({ name: `sensor_${k}_x`, bone: B, from: [xx - sw / 2, 38, zz], size: [sw, sh, 0] });
    add({ name: `sensor_${k}_z`, bone: B, from: [xx, 38, zz - sw / 2], size: [0, sh, sw] });
  }
}
/** Светящиеся прожилки-трещины на грани: несколько ломаных линий сверху вниз. */
function veins(editor, f, seed, n = 2) {
  for (let i = 0; i < n; i++) {
    let x = Math.floor(hash(i, f.x, seed) * f.w), y = Math.floor(hash(f.y, i, seed + 1) * f.h * 0.3);
    const len = Math.floor(f.h * (0.4 + hash(i, i, seed + 2) * 0.4));
    for (let k = 0; k < len && y < f.h; k++) {
      px(editor, f, x, y, k % 5 === 0 ? P.glow2 : P.glow1); blend(editor, f, x + 1, y, P.teal3, 0.6);
      y++; const t = hash(x, y, seed + 3); if (t < 0.3) x--; else if (t > 0.7) x++; x = Math.max(0, Math.min(f.w - 1, x));
    }
  }
}
/** Покраска разорителя, вариант 2: тёмная основа без россыпи искр, крупные пятна скалка, прожилки, кость ступенями (пластины, рога, клыки, шипы). */
export function paintRavager2(editor, o = {}) {
  const seed = o.seed ?? 107, r = rng(seed), c = (n) => cubeByName(editor, n), G = (t) => grad(t, STOPS, 7);
  const all = []; const w = (l) => l.forEach((b) => { all.push(...b.cubes); w(b.bones); }); w(editor.info().bones);
  const BONE = /horn|tusk|spike|_knee|hump_top/;   // остальное — скалк
  paintSculk(editor, { ribs: false, core: false, face: '', claws: [], patches: ['hump', 'crown', 'massive_back'], seed, sparkle: 0.003, detail: 0.7 });
  const paintBoneStep = (cube, k = 0) => { for (const [face, f] of Object.entries(cube.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const e = x === 0 || x === f.w - 1 ? 0.08 : 0;
    px(editor, f, x, y, face === 'down' ? G(0.5) : face === 'up' ? G(0.04 + k + e + hash(f.x + x, f.y + y, seed) * 0.06) : G(0.08 + k + e + Math.floor((y / f.h) * 3) * 0.1 + hash(f.x + x, f.y + y, seed + 1) * 0.05));
  } };
  const HORN_K = { horn: 0.3, horn_tip: 0.18, horn_curl: 0.08, horn_point: -0.02 };   // рог светлеет к острию ступенями
  for (const cube of all) if (BONE.test(cube.name) && !cube.size.includes(0)) { const m = cube.name.match(/horn(_tip|_curl|_point)?$/); paintBoneStep(cube, m ? HORN_K['horn' + (m[1] || '')] : 0); }
  // горб и грудь — скалк; кость только кромкой по верху груди и пластиной на вершине горба
  { const ch = c('chest'); for (const n of ['north', 'east', 'west']) { const f = ch.faces[n]; for (let x = 0; x < f.w; x++) { px(editor, f, x, 0, x % 2 ? G(0.06) : G(0.18)); px(editor, f, x, 1, x % 3 === 0 ? G(0.3) : P.teal1); } }
    const u = ch.faces.up; for (let y = 0; y < u.h; y++) for (let x = 0; x < u.w; x++) px(editor, u, x, y, G(0.1 + hash(u.x + x, u.y + y, seed) * 0.1)); }
  { const hu = c('hump'); for (const n of SIDES) { const f = hu.faces[n]; for (let x = 0; x < f.w; x++) px(editor, f, x, 0, x % 2 ? G(0.12) : P.teal1); } }
  // прожилки на боках и груди
  for (const n of ['massive_back', 'flank_l', 'flank_r', 'rump']) { const k = c(n); for (const face of ['east', 'west', 'south']) if (k.faces[face]) veins(editor, k.faces[face], seed + n.length, n === 'massive_back' ? 3 : 2); }
  core(editor, c('rump'), 'south', seed, r, { w: 7, h: 6, y: 5 });
  // лицо: глазницы со светящимися глазами под надбровьем, пятачок с ноздрями, зубы
  const hf = c('head').faces.north, ey = 9;
  for (const ex of [3, hf.w - 8]) { for (let y = ey; y <= ey + 2; y++) for (let x = ex; x < ex + 5; x++) px(editor, hf, x, y, P.pit);
    const inner = ex < hf.w / 2 ? ex + 3 : ex; px(editor, hf, inner, ey + 1, P.glow2); px(editor, hf, inner + 1, ey + 1, P.glow3); px(editor, hf, inner, ey + 2, P.glow0); px(editor, hf, inner + 1, ey + 2, P.glow0); }
  const sn = c('snout');
  for (const [face, f] of Object.entries(sn.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) px(editor, f, x, y, grad(0.66 + hash(f.x + x, f.y + y, seed) * 0.14, SKIN, 6));
  const snf = sn.faces.north; for (const x0 of [2, snf.w - 5]) for (let y = 3; y < 6; y++) for (let x = x0; x < x0 + 3; x++) px(editor, snf, x, y, y === 3 ? P.teal0 : P.pit);
  const jaw = c('jaw'); for (const face of ['north', 'east', 'west']) { const f = jaw.faces[face]; for (let x = 0; x < f.w; x++) px(editor, f, x, 0, x % 2 === 0 ? G(0.04) : P.pit); }
  // копыта
  for (const l of ['right_front_leg', 'right_back_leg', 'left_front_leg', 'left_back_leg']) { const k = c(l + '_hoof');
    for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) px(editor, f, x, y, face === 'up' ? P.base : mix(P.pit, P.base, (x + y) % 3 === 0 ? 0.6 : 0.2));
    claws(editor, c(l), 'north'); }
  drawPlane(editor, 'crest', CREST, { 5: P.bone5, 4: P.bone4, 3: P.bone3, 2: P.bone2, 1: P.bone0, t: P.teal2 });
  for (const k of ['a', 'b']) { drawPlane(editor, `sensor_${k}_x`, SENSOR, SENSOR_PAL); drawPlane(editor, `sensor_${k}_z`, SENSOR, SENSOR_PAL); }
  return { seed };
}

/* ---------- разоритель, вариант 3: ванильная форма плагина + 2D-элементы ---------- */
/** Только плоскости: гребень по хребту, два отростка сенсора на спине, усики по бокам головы. Исходные кубы не меняются. */
export function ravagerPlanes(editor) {
  const body = cubeByName(editor, 'massive_back'), [bx, by, bz] = body.from, [bw, bh, bd] = body.size, top = by + bh;
  editor.addCube({ name: 'crest', bone: 'body', from: [0, top, bz + 3], size: [0, CREST.length, CREST[0].length] });
  const sw = SENSOR[0].length, sh = SENSOR.length;
  for (const [k, xx, zz] of [['a', bx + bw * 0.25, bz + bd * 0.75], ['b', bx + bw * 0.75, bz + bd * 0.75]]) {
    editor.addCube({ name: `sensor_${k}_x`, bone: 'body', from: [xx - sw / 2, top, zz], size: [sw, sh, 0] });
    editor.addCube({ name: `sensor_${k}_z`, bone: 'body', from: [xx, top, zz - sw / 2], size: [0, sh, sw] });
  }
  const head = cubeByName(editor, 'head'), [hx, hy, hz] = head.from, [hw, hh, hd] = head.size, ew = EAR[0].length, eh = EAR.length, zc = hz + hd / 2, y0 = hy + hh - eh + 2;
  editor.addCube({ name: 'tendril_right', bone: 'h_head', from: [hx + hw, y0, zc], size: [ew, eh, 0] });
  editor.addCube({ name: 'tendril_left', bone: 'h_head', from: [hx - ew, y0, zc], size: [ew, eh, 0] });
}
/** Покраска для ванильной формы: тёмный скалк с прожилками и ядром, глаза, пятачок, зубы, рога ступенями, манжеты и копыта, плоскости. */
export function paintRavagerVanilla(editor, o = {}) {
  const seed = o.seed ?? 107, r = rng(seed), c = (n) => cubeByName(editor, n), G = (t) => grad(t, STOPS, 7);
  const legs = ['right_front_leg', 'right_back_leg', 'left_front_leg', 'left_back_leg'];
  paintSculk(editor, { ribs: false, core: false, face: '', claws: legs, patches: ['head', 'massive_back'], seed, sparkle: 0.003, detail: 0.7 });
  const body = c('massive_back');
  for (const face of ['east', 'west', 'south']) veins(editor, body.faces[face], seed + face.length, 3);
  core(editor, body, 'south', seed, r, { w: 9, h: 7, y: 6 });
  const hf = c('head').faces.north, ey = 9;
  for (const ex of [3, hf.w - 8]) { for (let y = ey - 1; y <= ey + 2; y++) for (let x = ex - 1; x < ex + 6; x++) px(editor, hf, x, y, y === ey - 1 ? P.teal0 : P.pit);
    const inner = ex < hf.w / 2 ? ex + 3 : ex; px(editor, hf, inner, ey + 1, P.glow2); px(editor, hf, inner + 1, ey + 1, P.glow3); px(editor, hf, inner, ey, P.glow1); px(editor, hf, inner + 1, ey, P.glow1); }
  const sn = c('snout');
  for (const [face, f] of Object.entries(sn.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) px(editor, f, x, y, grad(0.66 + hash(f.x + x, f.y + y, seed) * 0.14, SKIN, 6));
  const snf = sn.faces.north; for (const x0 of [2, snf.w - 5]) for (let y = 3; y < 6; y++) for (let x = x0; x < x0 + 3; x++) px(editor, snf, x, y, y === 3 ? P.teal0 : P.pit);
  const jaw = c('jaw'); for (const face of ['north', 'east', 'west']) { const f = jaw.faces[face]; for (let x = 0; x < f.w; x++) px(editor, f, x, 0, x % 2 === 0 ? G(0.04) : P.pit); }
  for (const [h, k0] of [['right_horn', 0.3], ['left_horn', 0.3], ['right_horn_tip', 0.08], ['left_horn_tip', 0.08]]) { const k = c(h);
    for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++)
      px(editor, f, x, y, face === 'down' ? G(0.5) : G(k0 + Math.floor((y / f.h) * 3) * 0.06 + (x === 0 || x === f.w - 1 ? 0.06 : 0) + hash(f.x + x, f.y + y, seed + 4) * 0.05)); }
  for (const l of legs) { const k = c(l);
    for (const n of SIDES) { const f = k.faces[n];
      for (let x = 0; x < f.w; x++) { px(editor, f, x, f.h - 7, G(0.06)); px(editor, f, x, f.h - 6, x % 2 ? G(0.14) : G(0.22)); px(editor, f, x, f.h - 5, x % 2 ? P.teal1 : G(0.3));
        for (let y = f.h - 2; y < f.h; y++) px(editor, f, x, y, y === f.h - 1 ? P.pit : mix(P.pit, P.base, 0.5)); } }
    const d = k.faces.down; for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) px(editor, d, x, y, P.pit); }
  drawPlane(editor, 'crest', CREST, { 5: P.bone5, 4: P.bone4, 3: P.bone3, 2: P.bone2, 1: P.bone0, t: P.teal2 });
  for (const k of ['a', 'b']) { drawPlane(editor, `sensor_${k}_x`, SENSOR, SENSOR_PAL); drawPlane(editor, `sensor_${k}_z`, SENSOR, SENSOR_PAL); }
  const pal = { a: P.glow2, b: P.glow1, c: mix(P.glow1, P.teal3, 0.55), d: P.teal3, e: P.teal2 };
  drawPlane(editor, 'tendril_right', EAR, pal); drawPlane(editor, 'tendril_left', rev(EAR), pal);
  return { seed };
}

/* ---------- разоритель, вариант 4: настоящая ванильная форма (RavagerModel) ---------- */
/**
 * Перекраска ванильного разорителя по смыслу пикселей (для копии loadMob('ravager') с ванильной текстурой):
 * шкура → скалк (paintSculk), светлые серо-бирюзовые обручи → кость ступенями, оранжевое седло → светящееся ядро скалка,
 * тёмные нос и пасть → провалы, белки и зелёные зрачки → свечение. Рисунок оригинала сохраняется.
 */
/**
 * Пиксель рога: строка 0 — острие, последняя — основание. Кость ступенями: у основания тёмная, с уходом в бирюзу, к острию светлая;
 * поперечные кольца-наросты через 3 пикселя, тёмные рёбра граней, лёгкий разброс. Торец у острия — светлый, у основания — тёмный.
 */
function hornPixel(face, f, x, y, seed) {
  if (face === 'up') return grad(0.03 + hash(f.x + x, f.y + y, seed) * 0.05, STOPS, 8);
  if (face === 'down') return P.teal1;
  const u = y / Math.max(1, f.h - 1);                                   // 0 у острия … 1 у основания
  const ring = y % 3 === 2, edge = x === 0 || x === f.w - 1;
  let t = 0.04 + u * 0.5 + (ring ? 0.12 : 0) + (edge ? 0.08 : 0) + (hash(f.x + x, f.y + y, seed + 6) - 0.5) * 0.08;
  if (u > 0.85 && hash(f.x + x, f.y + y, seed + 7) < 0.4) return P.teal2;  // у основания рог обрастает скалком
  return grad(Math.min(0.75, t * 0.75), STOPS_NO_GREY, 8);                // без серой середины: кость сразу переходит в бирюзу
}
export function paintRavagerFromVanilla(editor, o = {}) {
  const seed = o.seed ?? 109;
  const all = []; const w = (l) => l.forEach((b) => { all.push(...b.cubes); w(b.bones); }); w(editor.info().bones);
  const orig = all.map((c) => ({ c, faces: Object.fromEntries(Object.keys(c.faces).map((f) => [f, editor.getFace(c.name, f)])) }));
  paintSculk(editor, { ribs: false, core: false, face: '', claws: [], patches: ['head'], seed, sparkle: 0.004, detail: 0.8 });
  const HSL = (v) => { const [r, g, b] = rgb(v.slice(0, 7)); return { r, g, b, l: 0.3 * r + 0.59 * g + 0.11 * b }; };
  for (const { c: cube, faces } of orig) for (const [fname, f] of Object.entries(faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const v = f.rows[y][x]; if (!v) continue; const { r, g, b, l } = HSL(v);
    const face = cube.name === 'head' && fname === 'north';                           // глаза бывают только на лице
    let col = null;
    if (/horn/.test(cube.name)) { px(editor, f, x, y, hornPixel(fname, f, x, y, seed)); continue; }   // рога — свой узор кости
    if (r > g + 45 && r > b + 60) col = l > 120 ? P.glow2 : l > 85 ? P.glow1 : P.glow0;                 // седло → ядро скалка
    else if (b > r + 8 && l > 95) col = grad(Math.max(0, 0.36 - (l - 95) / 160 * 0.36), STOPS, 6);       // обручи → кость
    else if (face && g > r + 25 && g > b + 10) col = P.glow2;                                            // зелёные зрачки
    else if (face && l > 200) col = P.glow3;                                                             // белки глаз
    else if (l > 170) col = grad(0.02, STOPS, 6);                                                        // блики на обручах — светлая кость
    else if (l < 48) col = l < 32 ? P.pit : P.base;                                                      // нос, пасть, брови
    if (col) px(editor, f, x, y, col);
  }
  return { seed };
}

/** 2D-элементы ванильного разорителя: гребень по шее, два отростка сенсора по бокам от седла, усики по бокам головы. */
export const RAVAGER_PLANES = ['crest', 'sensor_a_x', 'sensor_a_z', 'sensor_b_x', 'sensor_b_z', 'tendril_right', 'tendril_left'];
export function addRavagerVanillaPlanes(editor) {
  dropOld(editor, RAVAGER_PLANES);
  const neck = cubeByName(editor, 'neck'), [nx, ny, nz] = neck.from, [nw, nh, nd] = neck.size;
  editor.addCube({ name: 'crest', bone: boneOf(editor, 'neck'), from: [nx + nw / 2, ny + nh, nz + 1], size: [0, CREST.length, Math.min(CREST[0].length, nd - 2)] });
  drawPlane(editor, 'crest', CREST, { 5: P.bone5, 4: P.bone4, 3: P.bone3, 2: P.bone2, 1: P.bone0, t: P.teal2 });
  const sw = SENSOR[0].length, sh = SENSOR.length, top = 36;
  for (const [k, xx, zz] of [['a', -5.5, 4], ['b', 5.5, 4]]) {
    editor.addCube({ name: `sensor_${k}_x`, bone: 'body', from: [xx - sw / 2, top, zz], size: [sw, sh, 0] });
    editor.addCube({ name: `sensor_${k}_z`, bone: 'body', from: [xx, top, zz - sw / 2], size: [0, sh, sw] });
    drawPlane(editor, `sensor_${k}_x`, SENSOR, SENSOR_PAL); drawPlane(editor, `sensor_${k}_z`, SENSOR, SENSOR_PAL);
  }
  const head = cubeByName(editor, 'head'), hb = boneOf(editor, 'head'), [hx, hy, hz] = head.from, [hw, hh, hd] = head.size, ew = EAR[0].length, eh = EAR.length, zc = hz + hd / 2, y0 = hy + hh - eh;
  editor.addCube({ name: 'tendril_right', bone: hb, from: [hx + hw, y0, zc], size: [ew, eh, 0] });
  editor.addCube({ name: 'tendril_left', bone: hb, from: [hx - ew, y0, zc], size: [ew, eh, 0] });
  const pal = { a: P.glow2, b: P.glow1, c: mix(P.glow1, P.teal3, 0.55), d: P.teal3, e: P.teal2 };
  drawPlane(editor, 'tendril_right', EAR, pal); drawPlane(editor, 'tendril_left', rev(EAR), pal);
  return RAVAGER_PLANES;
}

/* ---------- скалк-вредина (sculk_vex) ---------- */
/**
 * Вредина в стиле вардена. Модель из плагина (мелкая, плотность 2): форма и кости не меняются, кубы получают свою развёртку (uvScale 2).
 *   голова: злые глаза-щёлки со светящимися зрачками, пасть с костяными зубками, пятно скалка на макушке, 2D-усики по бокам;
 *   тело: костяные рёбра и светящееся сердце; хвост: ступенями в бирюзу, на конце свечение; руки: костяные коготки;
 *   крылья: перепонка скалка ступенями бирюзы, костяные прожилки от основания, рваный задний край, светящиеся кончики.
 */
export const VEX_KIT = ['tendril_right', 'tendril_left'];
export function paintVex(editor, o = {}) {
  const seed = o.seed ?? 113, r = rng(seed), c = (n) => cubeByName(editor, n), G = (t) => grad(t, STOPS, 7);
  dropOld(editor, VEX_KIT);
  const has = (n) => { try { cubeByName(editor, n); return true; } catch { return false; } };
  const TAIL = has('tail') ? 'tail' : 'body_lower';
  for (const n of ['head', 'body', TAIL, 'right_arm', 'left_arm', 'right_wing', 'left_wing']) editor.setCube(n, { uvScale: 2, reallocUV: true });
  paintSculk(editor, { ribs: false, core: false, face: '', claws: ['right_arm', 'left_arm'], patches: ['head'], seed, sparkle: 0.01 });
  // голова: глаза-щёлки (внешний край выше — злой прищур), зрачки у переносицы, пасть с зубками
  const hf = c('head').faces.north;
  if (o.face) {                                                                       // лицо ванильной вредины (o.face — пиксели грани), в коже скалка
    const rows = o.face, sy = rows.length / hf.h, sx = rows[0].length / hf.w;
    for (let y = 0; y < hf.h; y++) for (let x = 0; x < hf.w; x++) {
      const v = rows[Math.floor(y * sy)]?.[Math.floor(x * sx)]; if (!v) continue;
      const [r0, g0, b0] = rgb(v.slice(0, 7)), l = 0.3 * r0 + 0.59 * g0 + 0.11 * b0;
      px(editor, hf, x, y, l > 205 ? (x % 2 ? P.glow2 : P.glow3) : l < 95 ? (l < 70 ? P.pit : P.base) : grad(Math.min(1, (l - 95) / 110), SKIN, 6));
    }
  } else {
    const EYES = ['.PP....PP.', '..PPg.gPP.', '...PG.GP..'];                  // 10 px
    EYES.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'P') px(editor, hf, x, 3 + y, P.pit); else if (ch === 'g') px(editor, hf, x, 3 + y, P.glow1); else if (ch === 'G') px(editor, hf, x, 3 + y, P.glow3); }));
    for (let x = 3; x < 7; x++) { px(editor, hf, x, 7, P.pit); px(editor, hf, x, 8, x % 2 ? P.pit : G(0.05)); }
  }
  // тело: рёбра и сердце; хвост
  const bn = c('body').faces.north;
  for (let y = 1; y < bn.h - 1; y += 2) for (const x of [0, 1, bn.w - 2, bn.w - 1]) px(editor, bn, x, y, G(0.08 + (x === 0 || x === bn.w - 1 ? 0.1 : 0)));
  for (const [x, y, col] of [[2, 3, P.glow1], [3, 3, P.glow2], [2, 4, P.glow2], [3, 4, P.glow3], [2, 5, P.glow1], [3, 5, P.glow1]]) px(editor, bn, x, y, col);
  const tail = c(TAIL);
  for (const [face, f] of Object.entries(tail.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    if (face === 'up') continue;
    const u = face === 'down' ? 1 : y / Math.max(1, f.h - 1), k = hash(f.x + x, f.y + y, seed + 2);
    px(editor, f, x, y, u > 0.85 ? (k < 0.5 ? P.glow1 : P.glow2) : grad(0.95 - Math.floor(u * 4) * 0.12 + (k - 0.5) * 0.08, TEAL, 6));
  }
  // крылья
  for (const [name, rootLeft] of [['right_wing', true], ['left_wing', false]]) {
    const wc = c(name);
    for (const [face, f] of Object.entries(wc.faces)) {
      const yz = wc.size[0] < 0.1;                                                   // ванильное крыло — плоскость YZ (грани east/west), у плагина — XY
      const big = yz ? ['east', 'west'] : ['north', 'south'];
      if (!big.includes(face)) { for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) editor.setPixel(f.x + x, f.y + y, null); continue; } // торцы прозрачные: край перепонки рваный
      const fromRoot = (x) => { const leftIsRoot = yz ? face === 'west' : face === 'north' ? rootLeft : !rootLeft; return leftIsRoot ? x / (f.w - 1) : 1 - x / (f.w - 1); };
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        const u = fromRoot(x), v = y / (f.h - 1), top = 0.04 + 0.12 * u, bot = 0.96 - 0.6 * Math.pow(u, 1.2) - (hash(x, 0, seed + 5) < 0.35 ? 0.1 : 0);
        if (v < top || v > bot) { editor.setPixel(f.x + x, f.y + y, null); continue; }                          // вне контура — прозрачно
        const edge = v - top < 0.09 || bot - v < 0.09;
        const root = u < 0.07, vein = !root && [0.22, 0.48, 0.74].some((a) => Math.abs(v - (0.2 + a * u * 0.9)) < 0.045);
        let col = root ? P.teal3 : edge ? (u > 0.7 ? P.glow1 : P.teal3) : vein ? (u < 0.45 ? G(0.1 + u * 0.3) : P.teal4) : ((x + y) % 4 === 0 ? P.teal2 : P.teal1);
        if (u > 0.9 && edge) col = P.glow2;
        editor.setPixel(f.x + x, f.y + y, col);
      }
    }
  }
  // 2D-усики по бокам головы (плоскости рисуются пиксель в пиксель: размер = узор / 2)
  const head = c('head'), hb = boneOf(editor, 'head'), [hx, hy, hz] = head.from, [hw, hh, hd] = head.size, tw = TENDRIL[0].length / 2, th = TENDRIL.length / 2, zc = hz + hd / 2, y0 = hy + hh - th;
  editor.addCube({ name: 'tendril_right', bone: hb, from: [hx + hw, y0, zc], size: [tw, th, 0], uvScale: 2 });
  editor.addCube({ name: 'tendril_left', bone: hb, from: [hx - tw, y0, zc], size: [tw, th, 0], uvScale: 2 });
  drawPlane(editor, 'tendril_right', TENDRIL, TENDRIL_PAL); drawPlane(editor, 'tendril_left', rev(TENDRIL), TENDRIL_PAL);
  return editor.info().warnings;
}

/* ---------- новый варден-страж (sculk_warden_sentinel), по референсу пользователя ---------- */
/**
 * Строит модель стража заново в костях плагина (body, rib_left/right, core, h_head, left/right_tendril, *_horn_branch,
 * left/right_arm, *_finger_0..2, *_thumb, left/right_leg) — пивоты не меняются, анимации плагина работают.
 * Силуэт по референсу: массивный сгорбленный торс, утопленная голова с пастью-провалом, ветвистые светящиеся тендрилы,
 * огромные плечи и предплечья с костяными пластинами, длинные костяные пальцы с когтями, толстые ноги с наколенниками.
 */
export function buildSentinel(editor) {
  const all = []; const w = (l) => l.forEach((b) => { all.push(...b.cubes.map((c) => c.name)); w(b.bones); }); w(editor.info().bones);
  for (const n of all) editor.removeCube(n);
  const add = (bone, name, from, size, rot, origin) => editor.addCube({ name, bone, from, size, ...(rot ? { rotation: rot, origin } : {}) });
  // тело
  add('body', 'torso', [-9, 12, -5.5], [18, 17, 11]);
  add('body', 'chest', [-11, 27, -7], [22, 9, 13]);
  add('body', 'hump', [-8, 35.5, -3], [16, 3, 9]);
  add('core', 'resonant_heart', [-2.5, 20, -6.8], [5, 7, 1.5]);
  for (const [side, sx, bone] of [['l', -1, 'rib_left'], ['r', 1, 'rib_right']]) for (let i = 0; i < 3; i++) {
    const y = 18 + i * 3.2, x0 = sx < 0 ? -8.5 : 3.5;
    add(bone, `rib_${side}_${i}`, [x0, y, -6.6], [5, 1.4, 1.2], [0, 0, sx * -22.5], [sx < 0 ? -3.5 : 3.5, y + 0.7, -6]);
  }
  for (let i = 0; i < 3; i++) add('body', `spine_${i}`, [-1, 25 + i * 4, 5.2], [2, 4, 2.5], [-22.5, 0, 0], [0, 25 + i * 4, 5.5]);
  // голова и тендрилы
  add('h_head', 'head', [-6, 33, -7.5], [12, 11, 10]);
  for (const [s, bone, br] of [[-1, 'left_tendril', 'left_horn_branch'], [1, 'right_tendril', 'right_horn_branch']]) {
    const x = s < 0 ? -7.5 : 6;
    add(bone, `${bone}_0`, [x, 43, -3], [1.5, 6, 1.5], [0, 0, s * -22.5], [x + 0.75, 43, -2.25]);
    add(bone, `${bone}_1`, [x + s * 3, 48, -3], [1.5, 6, 1.5], [0, 0, s * 22.5], [x + s * 3 + 0.75, 48, -2.25]);
    add(bone, `${bone}_2`, [x + s * 2, 53.5, -3], [1.5, 4, 1.5], [0, 0, s * -22.5], [x + s * 2 + 0.75, 53.5, -2.25]);
    add(br, `${br}_0`, [x + s * 4, 46.5, -3], [1.2, 4.5, 1.2], [0, 0, s * -45], [x + s * 4 + 0.6, 46.5, -2.4]);
    add(br, `${br}_1`, [x - s * 0.5, 50, -3], [1.2, 4, 1.2], [0, 0, s * 45], [x - s * 0.5 + 0.6, 50, -2.4]);
  }
  // руки: плечо, плечевая, огромное предплечье, пальцы и большой палец
  for (const [s, side] of [[-1, 'left'], [1, 'right']]) {
    const arm = `${side}_arm`, cx = s * 14.5;
    add(arm, `${side}_shoulder`, [cx - 5, 28, -5.5], [10, 9, 12]);
    add(arm, `${side}_upper`, [cx - 3.5, 20, -4], [7, 8.5, 9]);
    add(arm, `${side}_forearm`, [cx - 5.5, 9, -5.5], [11, 11.5, 12]);
    for (let i = 0; i < 3; i++) {
      const fx = cx + (i - 1) * 2.6 * s;
      add(`${side}_finger_${i}`, `${side}_finger_${i}_a`, [fx - 1, 3.5, -4.5], [2, 5.8, 2.6]);
      add(`${side}_finger_${i}`, `${side}_finger_${i}_claw`, [fx - 0.8, -0.5, -4.8], [1.6, 4.2, 2], [22.5, 0, 0], [fx, 3.6, -3.8]);
    }
    const tx = cx - s * 5;
    add(`${side}_thumb`, `${side}_thumb_a`, [tx - 1, 5, -5.2], [2, 5.5, 2.4], [0, 0, s * -22.5], [tx, 10.5, -4]);
  }
  // ноги
  for (const [s, side] of [[-1, 'left'], [1, 'right']]) {
    const leg = `${side}_leg`, cx = s * 4.8;
    add(leg, `${side}_thigh`, [cx - 4.5, 0, -4.5], [9, 14, 9]);
    add(leg, `${side}_knee`, [cx - 3.5, 6, -5.4], [7, 4.5, 1.2]);
  }
}
/** Покраска стража: тёмный скалк, костяные пластины ступенями (без серой середины), пасть-провал, светящиеся тендрилы и сердце. */
export function paintSentinel(editor, o = {}) {
  const seed = o.seed ?? 127, r = rng(seed), c = (n) => cubeByName(editor, n);
  const all = []; const w = (l) => l.forEach((b) => { all.push(...b.cubes); w(b.bones); }); w(editor.info().bones);
  paintSculk(editor, { ribs: false, core: false, face: '', claws: [], patches: ['hump', 'head'], seed, sparkle: 0.005, detail: 0.8 });
  const N = (t) => grad(t, STOPS_NO_GREY, 7);
  /** Костяная пластина: светлая сверху, ступенями уходит в бирюзу и тёмное к доле frac высоты; рёбра граней темнее. */
  const plate = (cube, frac = 0.6, k = 0) => { for (const [face, f] of Object.entries(cube.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    if (face === 'down') continue;
    const u = face === 'up' ? 0 : y / Math.max(1, f.h - 1); if (u > frac) continue;
    const e = x === 0 || x === f.w - 1 ? 0.08 : 0, n = (hash(f.x + x, f.y + y, seed) - 0.5) * 0.06;
    px(editor, f, x, y, N(k + Math.pow(u / frac, 1.8) * 0.75 + e + n));             // кость держится почти до низа пластины, потом ступенями уходит в бирюзу
  } };
  const has = (n) => all.some((x) => x.name === n);
  for (const s of ['left', 'right']) { if (has(`${s}_shoulder`)) plate(c(`${s}_shoulder`), 1); plate(c(`${s}_forearm`), 0.8, 0.02); plate(c(`${s}_upper`), 0.7, 0);
    for (const [n, fr, k] of [[`${s}_shoulder_cap`, 1.2, 0], [`${s}_pad`, 1, 0.02], [`${s}_forearm_bulge`, 0.9, 0], [`${s}_elbow_spike`, 1.2, 0.04], [`${s}_pauldron_1`, 1.4, 0], [`${s}_pauldron_2`, 1.4, 0.03], [`${s}_pauldron_3`, 1, 0.05], [`${s}_shield`, 0.9, 0.02], [`${s}_ridge`, 1.4, 0.04], [`${s}_elbow`, 0.35, 0.12]]) if (has(n)) plate(c(n), fr, k);
    for (const n of all.filter((x) => new RegExp(`^${s}_(finger|thumb)`).test(x.name))) plate(c(n.name), 1.2, /claw/.test(n.name) ? -0.02 : 0.04);
    plate(c(`${s}_knee`), 1.1, 0.04); if (has(`${s}_foot`)) claws(editor, c(`${s}_foot`), 'north'); else claws(editor, c(`${s}_thigh`), 'north'); }
  for (const n of all.filter((x) => /^rib_|^spine_/.test(x.name))) plate(c(n.name), 1.2, 0.02);
  plate(c('chest'), 0.2, 0.25);                                                        // кромка плеч
  if (has('shoulders_top')) plate(c('shoulders_top'), 1, 0.3);
  if (has('brow')) plate(c('brow'), 1.2, 0.3);
  // сердце и провал за рёбрами
  for (const f of Object.values(c('resonant_heart').faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const d = Math.max(Math.abs((x + 0.5) / f.w - 0.5), Math.abs((y + 0.5) / f.h - 0.5)) * 2; px(editor, f, x, y, d < 0.4 ? P.glow3 : d < 0.75 ? P.glow2 : P.glow1); }
  core(editor, c('torso'), 'north', seed, r, { w: 10, h: 9, y: 4 });
  // лицо: пасть-провал с бирюзовой кромкой, как на референсе
  const hf = c('head').faces.north; pit(editor, c('head'), 'north', 3, 3, 6, 4);
  for (let x = 4; x < 8; x++) px(editor, hf, x, 6, x % 2 ? P.glow0 : P.pit);
  // тендрилы: тёмная сердцевина, бирюза, светящиеся концы
  for (const n of all.filter((x) => /tendril|horn_branch/.test(x.name))) { const k = c(n.name);
    for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++)
      px(editor, f, x, y, face === 'up' || (y === 0 && /_2$|_0$/.test(n.name) && /branch|_2$/.test(n.name)) ? P.glow2 : (x + y) % 3 === 0 ? P.glow1 : y < f.h / 2 ? P.teal4 : P.teal2); }
  for (const s of ['left', 'right']) { const k = has(`${s}_foot`) ? c(`${s}_foot`) : c(`${s}_thigh`); for (const f of Object.values(k.faces)) for (let x = 0; x < f.w; x++) px(editor, f, x, f.h - 1, P.pit); }
  return { seed };
}

/**
 * Страж, вариант 2 — менее квадратный: ступенчатые наросты, сужения и скосы (повороты по одной оси, 22.5°/45°). Те же кости и пивоты.
 */
export function buildSentinel2(editor) {
  const all = []; const w = (l) => l.forEach((b) => { all.push(...b.cubes.map((c) => c.name)); w(b.bones); }); w(editor.info().bones);
  for (const n of all) editor.removeCube(n);
  const add = (bone, name, from, size, rot, origin) => editor.addCube({ name, bone, from, size, ...(rot ? { rotation: rot, origin } : {}) });
  // торс: сужение к поясу, выпуклая грудь, широкий верх, наклонённый назад горб
  add('body', 'waist', [-7, 11.5, -4], [14, 4, 8]);
  add('body', 'torso', [-9, 15, -5.5], [18, 12, 11]);
  add('body', 'chest', [-11, 26.5, -7], [22, 8.5, 13]);
  add('body', 'pecs', [-8, 27.5, -8], [16, 6, 1.2]);
  add('body', 'shoulders_top', [-9.5, 34.5, -5.5], [19, 2.5, 10]);
  add('body', 'hump', [-7, 34, 0.5], [14, 4.5, 6], [-22.5, 0, 0], [0, 34, 0.5]);
  add('core', 'resonant_heart', [-2.5, 19.5, -6.8], [5, 7, 1.5]);
  for (const [side, sx, bone] of [['l', -1, 'rib_left'], ['r', 1, 'rib_right']]) for (let i = 0; i < 3; i++) {
    const y = 17.5 + i * 3.2, x0 = sx < 0 ? -8.5 : 3.5;
    add(bone, `rib_${side}_${i}`, [x0, y, -6.6], [5, 1.4, 1.2], [0, 0, sx * -22.5], [sx < 0 ? -3.5 : 3.5, y + 0.7, -6]);
  }
  for (let i = 0; i < 3; i++) add('body', `spine_${i}`, [-1, 22 + i * 4, 5], [2, 4.5, 2.5], [-45, 0, 0], [0, 22 + i * 4, 5.5]);
  // голова: нависающий лоб, подбородок
  add('h_head', 'head', [-6, 33, -7], [12, 10, 9.5]);
  add('h_head', 'brow', [-6.5, 40.5, -9], [13, 2.5, 5], [-22.5, 0, 0], [0, 43, -4]);
  add('h_head', 'chin', [-4.5, 32, -8], [9, 2.5, 3]);
  for (const [s, bone, br] of [[-1, 'left_tendril', 'left_horn_branch'], [1, 'right_tendril', 'right_horn_branch']]) {
    const x = s < 0 ? -7.5 : 6;
    add(bone, `${bone}_0`, [x, 42.5, -3], [1.5, 6, 1.5], [0, 0, s * -22.5], [x + 0.75, 42.5, -2.25]);
    add(bone, `${bone}_1`, [x + s * 3, 47.5, -3], [1.5, 6, 1.5], [0, 0, s * 22.5], [x + s * 3 + 0.75, 47.5, -2.25]);
    add(bone, `${bone}_2`, [x + s * 2, 53, -3], [1.5, 4, 1.5], [0, 0, s * -22.5], [x + s * 2 + 0.75, 53, -2.25]);
    add(br, `${br}_0`, [x + s * 4, 46, -3], [1.2, 4.5, 1.2], [0, 0, s * -45], [x + s * 4 + 0.6, 46, -2.4]);
    add(br, `${br}_1`, [x - s * 0.5, 49.5, -3], [1.2, 4, 1.2], [0, 0, s * 45], [x - s * 0.5 + 0.6, 49.5, -2.4]);
  }
  // руки по референсу: массивное плечо, плечевая часть прямо вниз, предплечье согнуто от локтя вперёд и вниз (наклон по X),
  // кисть с длинными костяными пальцами — перед телом, на конце предплечья
  for (const [s, side] of [[-1, 'left'], [1, 'right']]) {
    const arm = `${side}_arm`, cx = s * 14.5;
    add(arm, `${side}_shoulder`, [cx - 5, 26.5, -5.5], [10, 9.5, 11]);
    add(arm, `${side}_upper`, [cx - 4, 17.5, -4], [8, 9.5, 8]);
    add(arm, `${side}_forearm`, [cx - 5, 12, -15], [10, 9, 15], [-22.5, 0, 0], [cx, 21, 0]);   // перёд опущен: от локтя вперёд и вниз
    for (let i = 0; i < 3; i++) {
      const fx = cx + (i - 1) * 2.8 * s;
      // передний торец предплечья после наклона: z ≈ −10.4…−13.9, низ на y ≈ 7 — пальцы висят прямо под ним
      editor.setBone(`${side}_finger_${i}`, { origin: [fx, 9, -11.7] });            // пивот пальца — на кисти, иначе при сгибе пальцы отрываются
      add(`${side}_finger_${i}`, `${side}_finger_${i}_a`, [fx - 1, 3.5, -13], [2, 5.5, 2.6]);
      add(`${side}_finger_${i}`, `${side}_finger_${i}_claw`, [fx - 0.8, 0, -13.3], [1.6, 3.8, 2], [22.5, 0, 0], [fx, 3.6, -12.3]);
    }
    const tx = cx - s * 5;
    editor.setBone(`${side}_thumb`, { origin: [tx, 9, -11.3] });
    add(`${side}_thumb`, `${side}_thumb_a`, [tx - 1, 3.5, -12.5], [2, 5, 2.4], [0, 0, s * 22.5], [tx, 8.5, -11.3]);
  }
  // ноги: бедро сужается, вытянутая стопа, наклонный наколенник
  for (const [s, side] of [[-1, 'left'], [1, 'right']]) {
    const leg = `${side}_leg`, cx = s * 4.8;
    add(leg, `${side}_thigh`, [cx - 4.5, 7, -4.5], [9, 7, 9]);
    add(leg, `${side}_shin`, [cx - 3.5, 2.5, -3.5], [7, 4.5, 7]);
    add(leg, `${side}_foot`, [cx - 4, 0, -6.5], [8, 2.5, 10]);
    add(leg, `${side}_knee`, [cx - 3, 6.5, -5.6], [6, 4.5, 1.2], [22.5, 0, 0], [cx, 11, -5]);
  }
}

/* ---------- скалк-скелет-генерал (по референсу пользователя) ---------- */
const STEEL = ['#2a2f36', '#353b44', '#41484f', '#4d555d', '#5b646c'];
const GOLD = ['#7a5418', '#a2711f', '#c9952e', '#e0b84a', '#f2d77a'];
const CAPE = ['#082128', '#0b2c33', '#0f3d45', '#134a53'];
const FEATHER = ['..a.a..', '.aba.a.', '.bbab..', 'a.bbbba', '.abbcb.', '..bccb.', '...cc..', '...dd..', '...d...']; // плюмаж сбоку: вверх и назад
/**
 * Генерал из скалк-скелета: шлем (тёмная сталь, золотой обод и гребень, носовая пластина, бирюзовый плюмаж скалка),
 * золотые наплечники и воротник, плащ с золотой каймой и рваным низом, знамя на древке в правой руке с эмблемой скалка.
 * Всё в существующих костях (hi_head, body, right_arm, left_arm), кости не создаются.
 */
export const GENERAL_KIT = ['helmet_top', 'helmet_left', 'helmet_right', 'helmet_back', 'helmet_rim', 'helmet_nose', 'helmet_crest', 'plume', 'plume_l', 'plume_r',
  'pauldron_right', 'pauldron_left', 'collar', 'cape', 'banner_pole', 'banner_bar', 'banner_tip', 'banner'];
export function addGeneralKit(editor, o = {}) {
  dropOld(editor, GENERAL_KIT);
  const seed = o.seed ?? 131, c = (n) => cubeByName(editor, n);
  const head = c('head'), hb = boneOf(editor, 'head'), [hx, hy, hz] = head.from, [hw, hh, hd] = head.size, top = hy + hh;
  const body = c('body'), bb = boneOf(editor, 'body'), [bx, by, bz] = body.from, [bw, bh, bd] = body.size;
  const pick = (list, f, x, y, k = 0) => list[Math.floor(hash(f.x + x, f.y + y, seed + k) * list.length)];
  const paint = (cube, fn) => { const k = cubeByName(editor, cube.name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = fn(face, x, y, f); if (v !== undefined) editor.setPixel(f.x + x, f.y + y, v); } };
  const steel = (face, x, y, f) => { const e = x === 0 || x === f.w - 1 || y === f.h - 1; return face === 'up' ? pick(STEEL.slice(2), f, x, y) : e ? STEEL[0] : pick(STEEL.slice(1, 4), f, x, y); };
  const gold = (face, x, y, f) => (face === 'down' ? GOLD[0] : y === 0 || face === 'up' ? pick(GOLD.slice(3), f, x, y) : y === f.h - 1 ? GOLD[1] : pick(GOLD.slice(2, 4), f, x, y, 1));
  const add = (bone, name, from, size, rot, origin, fn) => { const k = editor.addCube({ name, bone, from, size, ...(rot ? { rotation: rot, origin } : {}) }); if (fn) paint(k, fn); return k; };
  // шлем: открытое лицо, металл сверху, по бокам и сзади
  add(hb, 'helmet_top', [hx - 0.5, top - 3, hz - 0.5], [hw + 1, 3.6, hd + 1], null, null, steel);
  add(hb, 'helmet_left', [hx - 0.55, hy + 0.5, hz - 0.5], [1, hh - 3, hd + 1], null, null, steel);
  add(hb, 'helmet_right', [hx + hw - 0.45, hy + 0.5, hz - 0.5], [1, hh - 3, hd + 1], null, null, steel);
  add(hb, 'helmet_back', [hx - 0.5, hy + 0.5, hz + hd - 0.45], [hw + 1, hh - 3, 1], null, null, steel);
  add(hb, 'helmet_rim', [hx - 0.7, top - 3.6, hz - 0.7], [hw + 1.4, 0.9, hd + 1.4], null, null, gold);
  add(hb, 'helmet_nose', [hx + hw / 2 - 0.5, hy + 2, hz - 0.85], [1, 3.6, 0.6], null, null, gold);
  add(hb, 'helmet_crest', [hx + hw / 2 - 0.75, top + 0.55, hz], [1.5, 1, hd], null, null, gold);
  // плюмаж: три плоскости веером, бирюза скалка со светящимися кончиками
  const PL = { a: P.glow2, b: P.teal4, c: P.teal3, d: P.teal2 }, pw = FEATHER[0].length, ph = FEATHER.length;
  for (const [name, rz] of [['plume', 0], ['plume_l', 22.5], ['plume_r', -22.5]]) {
    editor.addCube({ name, bone: hb, from: [hx + hw / 2, top + 1.2, hz + 0.5], size: [0, ph, pw], ...(rz ? { rotation: [0, 0, rz], origin: [hx + hw / 2, top + 1.2, hz + 3] } : {}) });
    drawPlane(editor, name, FEATHER, PL);
  }
  // золотые наплечники и воротник
  for (const [side, arm] of [['right', 'right_arm'], ['left', 'left_arm']]) {
    const a = c(arm), [ax, ay, az] = a.from, [aw, ah, ad] = a.size;
    add(boneOf(editor, arm), `pauldron_${side}`, [ax - 1, ay + ah - 2.5, az - 1.25], [aw + 2, 3.5, ad + 2.5], null, null, gold);
  }
  add(bb, 'collar', [bx - 0.5, by + bh - 1.5, bz - 0.5], [bw + 1, 2.2, bd + 1], null, null, gold);
  // плащ: от плеч вниз, низ отведён назад; бирюза скалка с золотой каймой и рваным краем
  const cape = add(bb, 'cape', [bx - 0.5, by - 6, bz + bd + 0.2], [bw + 1, bh + 6, 0.6], [-22.5, 0, 0], [0, by + bh, bz + bd + 0.5]);
  paint(cape, (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return face === 'up' ? GOLD[2] : CAPE[1];
    const rag = [2, 4, 1, 3, 5, 2, 4, 1, 3], cut = rag[x % rag.length];
    if (y >= f.h - cut + 1) return null;                                            // рваный низ
    if (x === 0 || x === f.w - 1 || y >= f.h - cut) return pick(GOLD.slice(2, 4), f, x, y); // золотая кайма
    const n = noise(f.x + x, f.y + y, 2.4, seed); return n > 0.72 ? (hash(f.x + x, f.y + y, seed) < 0.3 ? P.glow1 : P.teal3) : pick(CAPE, f, x, y, 2);
  });
  // знамя в правой руке: древко сквозь кисть, перекладина, костяной наконечник, полотнище с эмблемой
  const ra = c('right_arm'), rb = boneOf(editor, 'right_arm'), [rx, ry, rz] = ra.from, cx = rx + ra.size[0] / 2, cz = rz + ra.size[2] / 2 - 2.5;
  add(rb, 'banner_pole', [cx - 0.5, ry - 8, cz - 0.5], [1, 42, 1], null, null, (face, x, y) => (y % 5 === 0 ? '#3e2a17' : '#5c3e22'));
  add(rb, 'banner_bar', [cx - 0.5, ry + 31, cz - 0.5], [9, 1, 1], null, null, gold);
  add(rb, 'banner_tip', [cx - 0.75, ry + 34, cz - 0.75], [1.5, 3.5, 1.5], null, null, (face, x, y, f) => grad(0.04 + (y / f.h) * 0.3, STOPS_NO_GREY, 6));
  const flag = add(rb, 'banner', [cx + 0.6, ry + 15, cz], [8, 16, 0]);
  const EMBLEM = ['..a..', '.aGa.', 'aGGGa', '.aGa.', '..a..', '..b..', '.b.b.'];
  paint(flag, (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return null;
    if (y >= f.h - 2 && (x + y) % 3 === 0) return null;                               // зубцы снизу
    if (x === 0 || x === f.w - 1 || y === 0) return pick(GOLD.slice(2, 4), f, x, y);
    const ex = x - Math.floor((f.w - 5) / 2), ey = y - 4, ch = EMBLEM[ey]?.[face === 'north' ? ex : 4 - ex];
    if (ch === 'G') return P.glow2; if (ch === 'a') return P.glow1; if (ch === 'b') return P.teal4;
    return pick(CAPE, f, x, y, 3);
  });
  return GENERAL_KIT;
}

/* ---------- семейство разбойников в стиле скелета-генерала ---------- */
/**
 * Разбойник, поборник и вызыватель в стиле генерала: тёмная сталь, золото с бликом, плащ из скалка с золотой каймой
 * и рваным низом, светящаяся эмблема. У моделей плагина плотность текстуры 2, поэтому новые кубы тоже uvScale 2,
 * а узоры рисуются попиксельно в размер грани. Старые кожаные наплечники и шипы на спине убираются, кости не трогаются.
 *   rank: 'pillager'   — широкополая шляпа с золотой лентой и пером, наплечники, короткий плащ;
 *         'vindicator' — шлем с рогами и гребнем скалка, большие двухъярусные наплечники, нагрудник с эмблемой, табард, длинный плащ;
 *         'evoker'     — митра с камнем, нимб за головой, епитрахиль, плащ до пола с эмблемой.
 */
export const ILLAGER_GENERAL_KIT = ['collar', 'capelet', 'stole', 'mitre_tip', 'pauldron_r', 'pauldron_l', 'pauldron_r2', 'pauldron_l2', 'pauldron_r3', 'pauldron_l3', 'cape',
  'hat_feather2', 'hat_feather3', 'helmet_crest_l', 'helmet_crest_r',
  'hat_brim', 'hat_crown', 'hat_band', 'hat_feather',
  'helmet_top', 'helmet_left', 'helmet_right', 'helmet_back', 'helmet_rim', 'helmet_nose', 'horn_r', 'horn_l', 'helmet_crest', 'breastplate', 'tabard',
  'mitre_low', 'mitre_high', 'mitre_gem', 'halo', 'stole_r', 'stole_l', 'belt'];
const FELT = ['#0a1a20', '#0f2830', '#15363f', '#1b4550'];
const BONEH = [P.bone2, P.bone3, P.bone4, P.bone5];
// эмблема скалка (глаз-сенсор) 5×7, рисуется блоками по k пикселей
const EMB = ['..a..', '.aGa.', 'aGWGa', '.aGa.', '..a..', '..b..', '.b.b.'];
const EMB_PAL = { G: P.glow2, W: P.glow3, a: P.glow1, b: P.teal4 };

export function addIllagerGeneralKit(editor, o = {}) {
  const rank = o.rank || 'pillager', seed = o.seed ?? 151, U = 2;
  dropOld(editor, [...ILLAGER_GENERAL_KIT, 'pauldron_left', 'pauldron_right', 'back_spikes']);
  const c = (n) => cubeByName(editor, n);
  const head = c('head'), hb = boneOf(editor, 'head'), [hx, hy, hz] = head.from, [hw, hh, hd] = head.size, top = hy + hh;
  const body = c('body'), bb = boneOf(editor, 'body'), [bx, by, bz] = body.from, [bw, bh, bd] = body.size;
  const robe = rank === 'evoker' ? c('mantle') : null;
  const pick = (list, f, x, y, k = 0) => list[Math.floor(hash(f.x + (x >> 1), f.y + (y >> 1), seed + k) * list.length)];
  const paint = (name, fn) => { const k = cubeByName(editor, name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = fn(face, x, y, f); if (v !== undefined) editor.setPixel(f.x + x, f.y + y, v); } };
  const add = (bone, name, from, size, fn, rot, origin) => { editor.addCube({ name, bone, from, size, uvScale: U, ...(rot ? { rotation: rot, origin } : {}) }); if (fn) paint(name, fn); return name; };
  const edge = (x, y, f) => x < U || x >= f.w - U || y >= f.h - U;
  const steel = (face, x, y, f) => (face === 'up' ? pick(STEEL.slice(2), f, x, y) : edge(x, y, f) ? STEEL[0] : y < U ? STEEL[4] : pick(STEEL.slice(1, 4), f, x, y));
  // металл с объёмом: блик в 1 пиксель по верхней кромке, ступенчатый спуск тона к тени внизу, бока на тон темнее, низ — самый тёмный;
  // заклёпки — тёмная точка с бликом над ней
  const metal = (R, rivet = 0) => (face, x, y, f) => {
    const top = R.length - 1;
    if (face === 'down') return R[0];
    if (face === 'up') return x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1 ? R[top - 1] : hash(f.x + (x >> 1), f.y + (y >> 1), seed) < 0.25 ? R[top - 1] : R[top];
    if (y === 0) return R[top];
    if (y === f.h - 1) return R[0];
    if (rivet && y === 2 && x % rivet === rivet >> 1) return R[0];
    if (rivet && y === 1 && x % rivet === rivet >> 1) return R[top];
    const side = face === 'east' || face === 'west' ? 1 : 0;
    let i = Math.round(1 + (top - 2) * (1 - y / (f.h - 1))) - side;
    if (hash(f.x + (x >> 1), f.y + (y >> 1), seed + 7) < 0.15) i -= 1;
    return R[Math.max(1, Math.min(top - 1, i))];
  };
  const gold = metal(GOLD), plate = metal(STEEL);
  const cloth = (pal, glow = 0.74) => (face, x, y, f) => { const n = noise(f.x + x, f.y + y, 3.2, seed); return n > glow ? (hash(f.x + x, f.y + y, seed) < 0.3 ? P.glow1 : P.teal3) : pick(pal, f, x, y, 2); };
  const emblemAt = (x, y, cx, cy, k = U) => { const ex = Math.floor((x - cx) / k), ey = Math.floor((y - cy) / k); return EMB_PAL[EMB[ey]?.[ex]]; };
  const front = robe ? robe.from[2] : bz, backZ = robe ? robe.from[2] + robe.size[2] : bz + bd;

  // золотой воротник и наплечники — у всех
  if (rank !== 'evoker') add(bb, 'collar', [bx - 0.5, by + bh - 1.5, front - 0.5], [bw + 1, 2.2, backZ - front + 1], gold);
  const big = rank === 'vindicator';
  // наплечники из ступенчатых пластин: каждая ниже, шире и чуть дальше от плеча — получается объём, как у брони.
  // Верх первой пластины на полпикселя выше плеча: иначе верх руки совпадает с ним и мерцает.
  const lames = big ? [gold, gold, plate] : [gold, gold];
  if (rank !== 'evoker') for (const s of ['r', 'l']) lames.forEach((fn, i) => {
    const w = 4.6 + i * 0.5, x0 = s === 'r' ? bx + 0.4 - w : bx + bw - 0.4, d = bd + 2.2 + i * 0.5;
    add(bb, `pauldron_${s}${i ? i + 1 : ''}`, [x0, by + bh + 0.5 - i * 1.3 - 1.8, bz + bd / 2 - d / 2], [w, 1.8, d], i === 0 ? fn : metal(i === 2 ? STEEL : GOLD, 6));
  });

  // плащ: скалк с золотой каймой и рваным низом; длина и наклон по рангу
  const cl = { pillager: { len: bh - 1, rot: -22.5 }, vindicator: { len: bh + 6, rot: -22.5 }, evoker: { len: bh + 10.5, rot: 0 } }[rank];
  add(bb, 'cape', [bx - 0.6, by + bh - 0.5 - cl.len, backZ + 0.2], [bw + 1.2, cl.len, 0.6], (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return face === 'up' ? GOLD[2] : CAPE[1];
    const rag = [2, 4, 1, 3, 5, 2, 4, 1, 3], cut = rag[(x >> 1) % rag.length] * U;
    if (y >= f.h - cut + U) return null;
    if (x < U || x >= f.w - U || y >= f.h - cut) return pick(GOLD.slice(2, 4), f, x, y);
    if (face === 'south' && rank !== 'pillager') { const e = emblemAt(x, y, Math.floor(f.w / 2) - 5, 6 * U); if (e) return e; }
    const fold = (x >> 1) % 4;                                  // складки: тень и блик через каждые 4 пикселя модели
    if (fold === 0) return CAPE[0];
    if (fold === 1 && hash(f.x + x, f.y + (y >> 2), seed) < 0.8) return CAPE[3];
    return cloth(CAPE)(face, x, y, f);
  }, cl.rot ? [cl.rot, 0, 0] : null, [0, by + bh - 0.5, backZ + 0.5]);

  if (rank === 'pillager') {
    // широкополая шляпа: фетр скалка, золотая лента, перо-плюмаж сбоку
    add(hb, 'hat_brim', [hx - 2.5, top - 0.8, hz - 2.5], [hw + 5, 1, hd + 5], (face, x, y, f) => (face === 'up' ? ((x < U || y < U || x >= f.w - U || y >= f.h - U) ? GOLD[2] : (x === U || y === U || x === f.w - U - 1 || y === f.h - U - 1) ? P.teal4 : pick([P.teal2, P.teal3, CAPE[3]], f, x, y)) : face === 'down' ? FELT[0] : GOLD[1]));
    add(hb, 'hat_crown', [hx - 0.4, top, hz - 0.4], [hw + 0.8, 3.6, hd + 0.8], (face, x, y, f) => (face === 'up' ? (Math.abs(x - f.w / 2) < 2 ? FELT[1] : pick([CAPE[3], P.teal2, P.teal3], f, x, y)) : y === 0 ? FELT[3] : FELT[Math.max(0, 3 - Math.floor((y / f.h) * 3) - (face === 'east' || face === 'west' ? 1 : 0))]));
    add(hb, 'hat_band', [hx - 0.6, top + 0.1, hz - 0.6], [hw + 1.2, 1.1, hd + 1.2], gold);
    const pw = FEATHER[0].length, ph = FEATHER.length, K = 1.5;   // перо в полтора раза крупнее, чем у генерала
    // пучок из трёх перьев под разными углами — объём вместо одной плоскости
    const PL = { a: P.glow2, b: P.teal4, c: P.teal3, d: GOLD[2] }, PL2 = { a: P.glow1, b: P.teal3, c: P.teal2, d: GOLD[1] };
    for (const [name, k, rz, dz, pal] of [['hat_feather', K, -22.5, 0, PL], ['hat_feather2', K * 0.8, 0, 1.2, PL2], ['hat_feather3', K * 0.8, -45, -1, PL2]]) {
      const kk = U * k;
      add(hb, name, [hx + hw + 0.5, top + 0.2, hz + 0.5 + dz], [0, ph * k, pw * k], null, rz ? [0, 0, rz] : null, [hx + hw + 0.5, top + 0.2, hz + 4 + dz]);
      paint(name, (face, x, y, f) => { const ch = FEATHER[Math.floor(y / kk)]?.[face === 'east' ? Math.floor(x / kk) : pw - 1 - Math.floor(x / kk)]; return pal[ch] || null; });
    }
  }

  if (rank === 'vindicator') {
    // шлем как у генерала, но с рогами из кости и гребнем скалка
    add(hb, 'helmet_top', [hx - 0.5, top - 3, hz - 0.5], [hw + 1, 3.6, hd + 1], steel);
    add(hb, 'helmet_left', [hx - 0.55, hy + 2, hz - 0.5], [1, hh - 5, hd + 1], steel);
    add(hb, 'helmet_right', [hx + hw - 0.45, hy + 2, hz - 0.5], [1, hh - 5, hd + 1], steel);
    add(hb, 'helmet_back', [hx - 0.5, hy + 1, hz + hd - 0.45], [hw + 1, hh - 4, 1], steel);
    add(hb, 'helmet_rim', [hx - 0.7, top - 3.6, hz - 0.7], [hw + 1.4, 0.9, hd + 1.4], gold);
    add(hb, 'helmet_nose', [hx + hw / 2 - 0.5, top - 6, hz - 0.85], [1, 3, 0.6], gold);
    const horn = (face, x, y, f) => (y < U * 2 ? pick(GOLD.slice(3), f, x, y) : pick(BONEH, f, x, y, 4));
    add(hb, 'horn_r', [hx - 2.2, top - 1.5, hz + hd / 2 - 0.75], [1.5, 5, 1.5], horn, [0, 0, 22.5], [hx - 0.5, top - 1.5, hz + hd / 2]);
    add(hb, 'horn_l', [hx + hw + 0.7, top - 1.5, hz + hd / 2 - 0.75], [1.5, 5, 1.5], horn, [0, 0, -22.5], [hx + hw + 0.5, top - 1.5, hz + hd / 2]);
    // гребень скалка веером из трёх плоскостей, как плюмаж генерала
    for (const [name, rz, hgt0] of [['helmet_crest', 0, 4.5], ['helmet_crest_l', 22.5, 3.2], ['helmet_crest_r', -22.5, 3.2]])
      add(hb, name, [hx + hw / 2, top + 0.5, hz], [0, hgt0, hd], (face, x, y, f) => {
        if (face !== 'east' && face !== 'west') return null;
        const hgt = Math.round(f.h * (0.5 + 0.5 * Math.abs(Math.sin((x >> 1) * 0.8 + (rz ? 2 : 1))))); if (f.h - y > hgt) return null;
        return f.h - y > hgt - U ? (rz ? P.glow1 : P.glow2) : f.h - y > hgt - 2 * U ? (rz ? P.teal4 : P.glow1) : P.teal3;
      }, rz ? [0, 0, rz] : null, [hx + hw / 2, top + 0.5, hz + hd / 2]);
    // нагрудник с эмблемой и табард ниже пояса
    add(bb, 'breastplate', [bx - 0.3, by + 4, bz - 0.6], [bw + 0.6, bh - 5.5, 0.8], (face, x, y, f) => {
      if (face === 'north') { const e = emblemAt(x, y, Math.floor(f.w / 2) - 5, U); if (e) return e; }
      if (face === 'north' && (x < U || x >= f.w - U)) return GOLD[2];
      if (face === 'north' && Math.abs(x - (f.w - 1) / 2) < 1) return STEEL[4];   // ребро по центру
      if (face === 'north') return metal(STEEL)(face, x, y, f).replace(STEEL[1], x < f.w / 2 ? STEEL[2] : STEEL[1]);
      return plate(face, x, y, f);
    });
    add(bb, 'belt', [bx - 0.4, by + 2.8, bz - 0.4], [bw + 0.8, 1.4, bd + 0.8], (face, x, y, f) => ((face === 'north' && Math.abs(x - f.w / 2) < U * 1.5) ? GOLD[4] : FELT[1]));
    add(bb, 'tabard', [bx + 1.5, by - 4, bz - 0.7], [bw - 3, 7, 0], (face, x, y, f) => {
      const rag = [1, 3, 2, 4, 1], cut = rag[(x >> 1) % rag.length] * U;
      if (y >= f.h - cut + U) return null;
      if (x < U || x >= f.w - U || y >= f.h - cut) return pick(GOLD.slice(2, 4), f, x, y);
      return cloth(CAPE)(face, x, y, f);
    });
  }

  if (rank === 'evoker') {
    // жрец: ступенчатая металлическая митра с камнем, нимб за головой, накидка на плечи с золотым подолом,
    // широкая епитрахиль с колонкой рун. Вместо тяжёлых наплечников — накидка (они смотрелись грубо на мантии).
    const RUNE = ['.a.', 'aGa', '.a.', '.a.'];
    const mitre = (band, rune) => (face, x, y, f) => {
      if (face === 'up' || face === 'down') return gold(face, x, y, f);
      if (x < 1 || x >= f.w - 1 || y < 1 || (band && y >= f.h - U)) return gold(face, Math.min(x, 1), y, f);
      const ex = x - Math.floor(f.w / 2 - 1.5), ey = y - 1, ch = rune && (face === 'north' || face === 'south') ? RUNE[ey]?.[ex] : null;
      if (ch === 'G') return P.glow2; if (ch === 'a') return P.glow1;
      const side = face === 'east' || face === 'west' ? 1 : 0;
      return y === 1 ? STEEL[0] : STEEL[Math.max(0, (hash(f.x + (x >> 1), f.y + (y >> 1), seed + 3) < 0.3 ? 2 : 1) - side)];
    };
    add(hb, 'mitre_low', [hx + 0.5, top, hz + 0.5], [hw - 1, 3, hd - 1], mitre(true, false));
    add(hb, 'mitre_high', [hx + 1.5, top + 3, hz + 1.5], [hw - 3, 3, hd - 3], mitre(false, true));
    add(hb, 'mitre_tip', [hx + 2.75, top + 6, hz + 2.75], [hw - 5.5, 1.5, hd - 5.5], gold);
    add(hb, 'mitre_gem', [hx + hw / 2 - 1, top + 0.4, hz + 0.25], [2, 2, 0.4], (face, x, y) => (x === 1 && y === 1 ? P.glow3 : P.glow2));
    // нимб: толстое золотое кольцо с бликом снаружи и тенью внутри, на нём восемь светящихся узлов
    const R = hw / 2 + 2.5;
    add(hb, 'halo', [hx + hw / 2 - R, hy + hh / 2 + 1 - R, hz + hd + 0.8], [2 * R, 2 * R, 0], (face, x, y, f) => {
      if (face !== 'north' && face !== 'south') return null;
      const dx = (x + 0.5) / U - R, dy = (y + 0.5) / U - R, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (d > R - 2.2 && d < R - 0.2) {
        const node = Math.abs(((a / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) > 0.42;
        if (node && d > R - 1.7 && d < R - 0.7) return d > R - 1.2 ? P.glow3 : P.glow2;
        return d > R - 0.7 ? GOLD[4] : d > R - 1.5 ? GOLD[3] : GOLD[1];
      }
      return null;
    });
    // накидка на плечи: ткань скалка со складками, золотой подол фестонами, светящаяся застёжка спереди
    const cap = add(bb, 'capelet', [bx - 4.4, by + bh - 4.6, front - 0.4], [bw + 8.8, 5.2, backZ - front + 0.8], (face, x, y, f) => {
      if (face === 'down') return null;
      if (face === 'up') return Math.abs(x - f.w / 2) < 4 && Math.abs(y - f.h / 2) < 3 ? FELT[0] : x < 1 || y < 1 || x >= f.w - 1 || y >= f.h - 1 ? GOLD[2] : pick([CAPE[2], CAPE[3], P.teal2], f, x, y);
      if (face === 'north' && Math.abs(x - (f.w - 1) / 2) < 1.5 && y >= 1 && y <= 4) return y === 1 || y === 4 ? GOLD[3] : P.glow2;
      const hem = y >= f.h - 3 + (((x >> 1) % 3) === 1 ? 1 : 0);
      if (hem) return y === f.h - 1 ? GOLD[1] : GOLD[3];
      if (y === 0) return GOLD[2];
      const fold = (x >> 1) % 4; if (fold === 0) return CAPE[0]; if (fold === 1) return CAPE[3];
      return cloth(CAPE)(face, x, y, f);
    });
    void cap;
    // епитрахиль: широкая полоса по центру мантии, золотая кайма, колонка рун, бахрома внизу
    const rb = robe.from[1], st = by + bh - 4.6;
    add(bb, 'stole', [-1.75, rb + 0.3, front - 0.35], [3.5, st - rb - 0.1, 0.3], (face, x, y, f) => {
      if (face !== 'north') return GOLD[1];
      if (y >= f.h - 3) return (x & 1) ? (y === f.h - 1 ? null : GOLD[2]) : GOLD[3];  // бахрома
      if (x < 1 || x >= f.w - 1) return x < 1 ? GOLD[3] : GOLD[1];
      const ry = y % 10, rx = x - Math.floor(f.w / 2 - 1.5), ch = RUNE[ry - 3]?.[rx];
      if (ch === 'G') return P.glow2; if (ch === 'a') return P.glow1;
      if (ry === 0) return GOLD[2];
      return pick([STEEL[0], STEEL[1], CAPE[0]], f, x, y, 6);
    });
  }
  return ILLAGER_GENERAL_KIT;
}

/* ---------- разоритель в стиле скелета-генерала: боевой зверь армии ---------- */
/**
 * Стальной налобник с золотой каймой и эмблемой, золотые наконечники рогов, плюмаж скалка веером, стальные пластины
 * на шее, попона с золотым подолом и большой эмблемой, знамя армии на спине, поножи на ногах.
 * Всё в существующих костях (h_head, horn_*, body, *_leg), плотность текстуры 2, как у модели плагина.
 */
export const RAVAGER_GENERAL_KIT = ['chamfron', 'head_plate', 'horn_cap_r', 'horn_cap_l', 'plume', 'plume_l', 'plume_r',
  'crinet_1', 'crinet_2', 'crinet_3', 'caparison', 'banner_pole', 'banner_bar', 'banner_tip', 'banner',
  'greave_rf', 'greave_lf', 'greave_rb', 'greave_lb'];
export function addRavagerGeneralKit(editor, o = {}) {
  const seed = o.seed ?? 171, U = 2;
  dropOld(editor, RAVAGER_GENERAL_KIT);
  const pick = (list, f, x, y, k = 0) => list[Math.floor(hash(f.x + (x >> 1), f.y + (y >> 1), seed + k) * list.length)];
  const paint = (name, fn) => { const k = cubeByName(editor, name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = fn(face, x, y, f); if (v !== undefined) editor.setPixel(f.x + x, f.y + y, v); } };
  const add = (bone, name, from, size, fn, rot, origin) => { editor.addCube({ name, bone, from, size, uvScale: U, ...(rot ? { rotation: rot, origin } : {}) }); if (fn) paint(name, fn); return name; };
  const metal = (R, rivet = 0) => (face, x, y, f) => {
    const top = R.length - 1;
    if (face === 'down') return R[0];
    if (face === 'up') return x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1 ? R[top - 1] : hash(f.x + (x >> 1), f.y + (y >> 1), seed) < 0.25 ? R[top - 1] : R[top];
    if (y === 0) return R[top];
    if (y === f.h - 1) return R[0];
    if (rivet && y === 2 && x % rivet === rivet >> 1) return R[0];
    if (rivet && y === 1 && x % rivet === rivet >> 1) return R[top];
    const side = face === 'east' || face === 'west' ? 1 : 0;
    let i = Math.round(1 + (top - 2) * (1 - y / (f.h - 1))) - side;
    if (hash(f.x + (x >> 1), f.y + (y >> 1), seed + 7) < 0.15) i -= 1;
    return R[Math.max(1, Math.min(top - 1, i))];
  };
  const gold = metal(GOLD), steel = metal(STEEL, 6);
  const trimmed = (inner) => (face, x, y, f) => (face === 'up' || face === 'down' ? inner(face, x, y, f) : x < 1 || x >= f.w - 1 || y < 1 || y >= f.h - 1 ? gold(face, x, y, f) : inner(face, x, y, f));
  const cloth = (face, x, y, f) => { const n = noise(f.x + x, f.y + y, 3.2, seed); return n > 0.74 ? (hash(f.x + x, f.y + y, seed) < 0.3 ? P.glow1 : P.teal3) : pick(CAPE, f, x, y, 2); };
  const emblem = (x, y, cx, cy, k) => EMB_PAL[EMB[Math.floor((y - cy) / k)]?.[Math.floor((x - cx) / k)]];

  // налобник и пластина на темени
  // налобник — полоса по центру морды, как у боевого коня: глаза по бокам остаются открытыми; низ сужается
  add('h_head', 'chamfron', [-3.5, 19, -26.1], [7, 16, 0.8], (face, x, y, f) => {
    if (face === 'north') {
      const taper = Math.max(0, y - (f.h - 8)) >> 1; if (x < taper || x >= f.w - taper) return null;
      if (x <= taper || x >= f.w - 1 - taper) return GOLD[3];
      const e = emblem(x, y, Math.floor(f.w / 2) - 5, 6, U); if (e) return e;
      if (Math.abs(x - (f.w - 1) / 2) < 1) return STEEL[4];
    }
    return trimmed(steel)(face, x, y, f);
  });
  add('h_head', 'head_plate', [-7, 35, -25], [14, 0.8, 13], (face, x, y, f) => (face === 'up' ? (x < 1 || x >= f.w - 1 || y < 1 || y >= f.h - 1 ? GOLD[3] : Math.abs(x - (f.w - 1) / 2) < 1 ? STEEL[4] : steel(face, x, y, f)) : gold(face, x, y, f)));
  // золотые наконечники рогов
  add('horn_right', 'horn_cap_r', [7.7, 39.5, -21.8], [2.6, 3.8, 4.6], gold);
  add('horn_left', 'horn_cap_l', [-10.3, 39.5, -21.8], [2.6, 3.8, 4.6], gold);
  // плюмаж скалка веером из трёх плоскостей, как у генерала, только крупнее
  const PL = { a: P.glow2, b: P.teal4, c: P.teal3, d: P.teal2 }, pw = FEATHER[0].length, ph = FEATHER.length, K = 1.6, kk = U * K;
  for (const [name, rz] of [['plume', 0], ['plume_l', 22.5], ['plume_r', -22.5]]) {
    add('h_head', name, [0, 35.6, -23], [0, ph * K, pw * K], null, rz ? [0, 0, rz] : null, [0, 35.6, -18]);
    paint(name, (face, x, y) => { const ch = FEATHER[Math.floor(y / kk)]?.[face === 'east' ? Math.floor(x / kk) : pw - 1 - Math.floor(x / kk)]; return PL[ch] || null; });
  }
  // стальные пластины на шее: каждая следующая выше и шире, как чешуя
  for (let i = 0; i < 3; i++) add('h_head', `crinet_${i + 1}`, [-5.6 - i * 0.3, 32 - 0.6 + i * 0.4, -12.2 + i * 5.6], [11.2 + i * 0.6, 1.4, 6.4], i === 1 ? gold : steel);
  // попона между ногами: складки, большая эмблема на боках, золотой подол фестонами, верх — седло с каймой
  add('body', 'caparison', [-7.8, 14, -0.5], [15.6, 22.6, 14], (face, x, y, f) => {
    if (face === 'down') return CAPE[0];
    if (face === 'up') return x < 2 || y < 2 || x >= f.w - 2 || y >= f.h - 2 ? GOLD[3] : pick([CAPE[2], CAPE[3], P.teal2], f, x, y);
    if (y >= f.h - 4 + (((x >> 1) % 3) === 1 ? 2 : 0)) return y >= f.h - 1 ? GOLD[1] : GOLD[3];
    if (y < 2) return GOLD[2];
    if (face === 'east' || face === 'west') { const e = emblem(x, y, Math.floor(f.w / 2) - 10, 8, 4); if (e) return e; }
    const fold = (x >> 1) % 5; if (fold === 0) return CAPE[0]; if (fold === 1) return CAPE[3];
    return cloth(face, x, y, f);
  });
  // знамя армии на спине: древко, перекладина, костяной наконечник, полотнище с эмблемой
  const px = -1.5, pz = 17;
  add('body', 'banner_pole', [px - 0.5, 28, pz - 0.5], [1, 38, 1], (face, x, y) => ((y >> 1) % 5 === 0 ? '#3e2a17' : '#5c3e22'));
  add('body', 'banner_bar', [px - 0.5, 62, pz - 0.5], [10, 1, 1], gold);
  add('body', 'banner_tip', [px - 0.75, 66, pz - 0.75], [1.5, 3.5, 1.5], (face, x, y, f) => grad(0.04 + (y / f.h) * 0.3, STOPS_NO_GREY, 6));
  add('body', 'banner', [px + 0.6, 44, pz], [9, 18, 0], (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return null;
    if (y >= f.h - 4 && ((x >> 1) + (y >> 1)) % 3 === 0) return null;
    if (x < U || x >= f.w - U || y < U) return pick(GOLD.slice(2, 4), f, x, y);
    const e = emblem(face === 'north' ? x : f.w - 1 - x, y, Math.floor(f.w / 2) - 5, 10, U); if (e) return e;
    const fold = (x >> 1) % 4; if (fold === 0) return CAPE[0];
    return pick(CAPE, f, x, y, 3);
  });
  // поножи: стальной обруч с золотыми кантами на середине каждой ноги
  for (const [leg, name] of [['left_front_leg', 'greave_rf'], ['right_front_leg', 'greave_lf'], ['left_hind_leg', 'greave_rb'], ['right_hind_leg', 'greave_lb']]) {
    const c = cubeByName(editor, leg), b = boneOf(editor, leg);
    add(b, name, [c.from[0] - 0.4, 15, c.from[2] - 0.4], [c.size[0] + 0.8, 4, c.size[2] + 0.8], (face, x, y, f) => (face === 'up' || face === 'down' ? GOLD[2] : y < 2 || y >= f.h - 2 ? gold(face, x, y < 2 ? y : f.h - 1 - (f.h - 1 - y), f) : steel(face, x, y, f)));
  }
  return RAVAGER_GENERAL_KIT;
}
