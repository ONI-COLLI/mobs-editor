// Набор для подопытных лаборатории: истощённое тело на костях, поза через обратную кинематику, материалы, сборка проекта и анимаций.
// Координаты редактора: Y вверх, лицо на −Z, +X — правая сторона моба. Плотность — 2 пикселя на единицу.
import fs from 'node:fs';
import path from 'node:path';

const D = Math.PI / 180, { sin, cos, PI } = Math;
export const rnd = (n) => { let s = n % 2147483647 || 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
// ---- матрицы (строками), порядок ZYX, градусы
export const rot = ([x, y, z]) => { const a = cos(x * D), b = sin(x * D), c = cos(y * D), d = sin(y * D), e = cos(z * D), f = sin(z * D); return [c * e, b * d * e - a * f, a * d * e + b * f, c * f, b * d * f + a * e, a * d * f - b * e, -d, b * c, a * c]; };
export const mm = (A, B) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]));
export const mv = (A, v) => [0, 1, 2].map((i) => A[i * 3] * v[0] + A[i * 3 + 1] * v[1] + A[i * 3 + 2] * v[2]);
export const tr = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
export const euler = (M) => { const y = Math.asin(Math.max(-1, Math.min(1, -M[6]))); return Math.abs(M[6]) > 0.99999 ? [Math.atan2(-M[5], M[4]) / D, y / D, 0] : [Math.atan2(M[7], M[8]) / D, y / D, Math.atan2(M[3], M[0]) / D]; };
export const cols = (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
export const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mulS = (a, k) => a.map((v) => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), norm = (a) => mulS(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Кривая по ключам [время, значение] без остановок на промежуточных ключах. */
export const K = (...k) => { const n = k.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]));
  for (let i = 0; i < n; i++) { if (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0) { m.push(0); continue; } const h0 = k[i][0] - k[i - 1][0], h1 = k[i + 1][0] - k[i][0], a = 2 * h1 + h0, b = h1 + 2 * h0; m.push((a + b) / (a / d[i - 1] + b / d[i])); }
  return (t) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < n; i++) if (t <= k[i][0]) { const h = k[i][0] - k[i - 1][0], u = (t - k[i - 1][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * k[i - 1][1] + (u3 - 2 * u2 + u) * h * m[i - 1] + (3 * u2 - 2 * u3) * k[i][1] + (u3 - u2) * h * m[i]; } return k[n - 1][1]; }; };

// ---- материалы: пять тонов от тени к свету
export const SKIN = {
  pale: ['#6d7677', '#8b9490', '#a9afa5', '#bec1b3', '#d3d4c4'], ash: ['#626e72', '#7f8b8b', '#9ba5a0', '#b1b9b0', '#c8cec1'], sallow: ['#71726a', '#908f7f', '#aeab96', '#c3bfa8', '#d8d3bb'],
  cold: ['#566670', '#72838a', '#8f9fa2', '#a7b5b4', '#c0cbc6'], grey: ['#5b6468', '#767f80', '#929a97', '#a9b0a9', '#c1c6bb'], waxy: ['#77705f', '#968d78', '#b4aa92', '#c8bfa6', '#dcd4bd'],
};
export const M = {
  gown: { k: 'cloth', c: ['#5f8184', '#7a9c9c', '#94b4b1', '#a8c5c0', '#c2d8d1'] }, gown2: { k: 'cloth', c: ['#6b7f78', '#879b91', '#a2b4a8', '#b6c6b9', '#ccd8cb'] },
  sculk: { k: 'sculk', c: ['#0b161c', '#0b212a', '#062e37', '#034150', '#075d63'] }, teal: { k: 'sculk', c: ['#0b212a', '#034150', '#05625d', '#0a8382', '#1fb5bd'] }, glow: { k: 'flat', c: ['#05625d', '#009295', '#29dfeb', '#7ff2f2', '#c9fbf6'] },
  bone: { k: 'flat', c: ['#6e757b', '#819988', '#a2af86', '#bbc39b', '#d1d6b6'] }, hair: { k: 'hair', c: ['#1e2122', '#2b2e2e', '#3a3d3b', '#4b4e4a', '#63665f'] }, tooth: { k: 'flat', c: ['#6e6a58', '#8d8870', '#aba68b', '#bfb99c', '#d5cfb2'] },
  mouth: { k: 'flat', c: ['#0d0a10', '#150f16', '#22161d', '#301e25', '#3f2930'] }, steel: { k: 'metal', c: ['#4d565c', '#6b757c', '#88939a', '#9ca7ad', '#c0c9cd'] }, dark: { k: 'metal', c: ['#121518', '#1b1f23', '#272c31', '#333a40', '#4a5259'] },
  sheet: { k: 'cloth', c: ['#8c9a9c', '#aab6b6', '#c4cdcb', '#d5dcd9', '#e8ece8'] }, leather: { k: 'cloth', c: ['#2b1a12', '#3b251a', '#4d3223', '#5c3d2b', '#735039'] }, band: { k: 'flat', c: ['#b9bcb4', '#cfd2ca', '#e0e2da', '#ebece5', '#f7f7f2'] }, scab: { k: 'flat', c: ['#3a1c1e', '#4e2627', '#643232', '#774040', '#8c5450'] },
};
const FACE = ['north', 'south', 'east', 'west', 'up', 'down'], rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), hash = (a, b, s) => { let h = (a * 374761393 + b * 668265263 + s * 974634777) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const tone = (k, u, v, w, h, s, f) => {
  const r = hash(u, v, s), small = Math.min(w, h) < 4, side = f !== 'up' && f !== 'down';
  switch (k) {
    case 'skin': { let t = f === 'up' ? 3 : f === 'down' ? 1 : 2; if (small) return side && v === 0 && h > 2 ? 3 : t; if (side) { if (v < 1) t = 3; else if (v >= h - 1) t = 1; else if (u === 0 || u === w - 1) t = 1; } return hash(u >> 1, v >> 1, s) > 0.9 ? t + 1 : hash(u >> 1, v >> 1, s + 9) < 0.08 ? t - 1 : t; }
    case 'cloth': { if (small) return r < 0.2 ? 1 : 2; if (side && v === h - 1) return 1; if (side && v === h - 2) return 3; const fold = hash(Math.floor(u / 2), Math.floor((v + hash(u >> 1, 3, s) * 9) / 7), s); return fold < 0.2 ? 1 : fold > 0.84 ? 3 : (u + v * 2) % 9 === 0 && r < 0.4 ? 3 : 2; }
    case 'sculk': { const q = hash(u >> 1, v >> 1, s); if (r > 0.985) return '#29dfeb'; return q < 0.22 ? 0 : q > 0.9 ? 4 : q > 0.68 ? 3 : r < 0.3 ? 1 : 2; }
    case 'metal': return small ? (v === 0 || u === 0 ? 3 : 2) : v === 0 || u === 0 ? 3 : v === h - 1 || u === w - 1 ? 1 : 2;
    case 'hair': return side ? (hash(u, 1, s) < 0.35 ? 1 : hash(u, 2, s) > 0.75 ? 3 : 2) : 2;
    default: return small ? 2 : f === 'up' || v === 0 ? 3 : f === 'down' || v === h - 1 ? 1 : 2;
  }
};
const DIG = { 0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '.##', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '###', '..#', '###'], 6: ['###', '#..', '###', '#.#', '###'] };
export const digits = (g, text, x, y, c) => [...text].forEach((d, i) => DIG[d].forEach((l, v) => [...l].forEach((q, u) => q === '#' && g.px(x + i * 4 + u, y + v, c))));
/** Вена: ступенчатая линия вниз по грани с ответвлениями. */
export const vein = (g, x, y, n, c = ['#0a6b6e', '#3f8586'], stop = 1) => { for (let i = 0; i < n; i++) { g.px(x, y + i, c[0]); if (g.r() < 0.35) { const q = g.r() < 0.5 ? -1 : 1; g.px(x + q, y + i, c[1]); if (g.r() < 0.6) x = Math.max(stop - 1, Math.min(g.w - stop, x + q)); } } };

export function createRig(seed) {
  const bones = [], by = {}, cubes = [], r = rnd(seed * 7919 + 13);
  const rig = {
    bones, by, cubes, r, seed,
    bone(name, parent, o) { const b = { name, parent, o: [...o] }; bones.push(b); by[name] = b; return name; },
    /** Деталь: материал, минимальный угол, размер; o.r — поворот куба, o.o — вокруг чего, paint(g, грань), t — сдвиг тона */
    box(bone, mat, from, size, o = {}) { cubes.push({ bone, mat, from: [...from], size: [...size], r: o.r || null, o: o.o || from.map((v, i) => v + size[i] / 2), paint: o.paint, t: o.t || 0, name: `${bone}_${cubes.length}` }); return rig; },
    fk(pose, name) { const chain = []; for (let n = name; n; n = by[n].parent) chain.unshift(by[n]); let R = rot([0, 0, 0]), T = [0, 0, 0];
      for (const b of chain) { T = add(T, mv(R, add(b.o, pose.p[b.name] || [0, 0, 0]))); R = mm(R, rot(pose.r[b.name] || [0, 0, 0])); T = sub(T, mv(R, b.o)); } return { R, T }; },
    world(pose, name, pt = by[name].o) { const { R, T } = rig.fk(pose, name); return add(mv(R, pt), T); },
    /** Мировая ориентация кости. */
    orient(pose, name, W) { const P = rig.fk(pose, by[name].parent).R; pose.r[name] = euler(mm(tr(P), W)); },
    /** Два звена до точки; pole — куда смотрит локоть/колено; dir: 1 — локоть, −1 — колено. */
    reach(pose, a, b, c, target, pole, dir) {
      const A = rig.world(pose, a), l1 = len(sub(by[b].o, by[a].o)), l2 = len(sub(by[c].o, by[b].o)), to = sub(target, A), full = len(to), far = l1 + l2 - 0.12, soft = 1.2, L = Math.max(Math.abs(l1 - l2) + 0.1, full > far - soft ? far - soft * Math.exp(-(full - far + soft) / soft) : full), n = norm(to);
      let p = sub(pole, mulS(n, dot(pole, n))); p = norm(p); const al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)))), E = add(mulS(n, cos(al) * l1), mulS(p, sin(al) * l1)), u = norm(E), w = norm(sub(mulS(n, L), E));
      const q = norm(sub(w, mulS(u, dot(u, w)))), y = mulS(u, -1), z = mulS(q, -dir), x = cross(y, z); rig.orient(pose, a, cols(x, y, z)); pose.r[b] = [dir * Math.acos(Math.max(-1, Math.min(1, dot(u, w)))) / D, 0, 0]; rig.miss = Math.max(rig.miss || 0, full - far);
    },
  };
  return rig;
}

/** Истощённый человек. o: skin, gown, num, pre — приставка костей, arm — длина рук, leg — толщина ног, head: false — голову ставит автор, skip — чего нет, veins — сколько вен. */
export function human(R, o = {}) {
  const S = { k: 'skin', c: SKIN[o.skin || 'pale'] }, G = M[o.gown || 'gown'], p = o.pre || '', n = (s) => p + s, has = (s) => !(o.skip || []).includes(s), v = o.veins ?? 1, vp = (k = 1) => (g, f) => { if (f !== 'up' && f !== 'down' && g.r() < 0.55 * v * k) vein(g, 1 + Math.floor(g.r() * (g.w - 2)), Math.floor(g.r() * 3), Math.floor(g.h * (0.4 + g.r() * 0.5))); };
  const side = { right: 1, left: -1 }, aL = o.arm || 1, lw = o.leg || 1;
  R.bone(n('hips'), o.root || 'root', [0, 14, 0]); R.bone(n('belly'), n('hips'), [0, 15, 0.2]); R.bone(n('chest'), n('belly'), [0, 19.5, 0.4]); R.bone(n('neck'), n('chest'), [0, 26.2, 0.5]); if (o.head !== false) R.bone(n('head'), n('neck'), [0, 28.6, 0.2]);
  R.box(n('hips'), S, [-3.4, 12.4, -1.8], [6.8, 3, 3.8]); R.box(n('belly'), S, [-2.5, 14.8, -1.4], [5, 5.6, 3]);
  const ribs = (g, f) => { if (f === 'up' || f === 'down') return; for (let y = 2; y < g.h - 1; y += 3) for (let u = f === 'north' ? 1 : 0; u < g.w - (f === 'north' ? 1 : 0); u++) { if (f === 'north' && Math.abs(u - g.w / 2 + 0.5) < 1.2) continue; g.px(u, y, 0); g.px(u, y + 1, 3); } };
  R.box(n('chest'), S, [-3.4, 18.8, -2.1], [6.8, 4.4, 4.3], { paint: ribs }); R.box(n('chest'), S, [-3.9, 22.4, -2.3], [7.8, 3.6, 4.6], { paint: ribs }); R.box(n('chest'), S, [-4.6, 25, -1.4], [9.2, 1.5, 3.1]);
  for (const s of [1, -1]) { R.box(n('chest'), S, [s * 2.3 - 1.3, 21.4, 2], [2.6, 3.6, 0.8], { r: [-8, 0, s * 12] }); R.box(n('chest'), S, [s * 2.3 - 1.9, 25.6, -1.7], [3.8, 0.7, 0.8], { r: [0, 0, s * -7], t: 1 }); }
  if (has('spine') === true) for (let i = 0; i < 8; i++) { const y = 15.4 + i * 1.35, b = y < 19.3 ? 'belly' : 'chest'; R.box(n(b), S, [-0.6, y, (b === 'belly' ? 1.4 : 2) + 0.1], [1.2, 0.85, 1], { t: 1 }); }
  // рубаха: перед и бока, спина открыта, на завязках
  if (has('gown') === true) {
    const num = (g, f) => { if (f !== 'north') return; g.rect(g.w - 10, 3, 9, 7, '#e6e8df'); digits(g, '0' + o.num, g.w - 9, 4, '#1d3438'); g.rect(1, 0, 1, g.h, 1); }, stain = (g, f) => { if (f !== 'north' && f !== 'south') return; for (let i = 0; i < (o.stain || 0); i++) { const x = Math.floor(g.r() * g.w), y = Math.floor(g.r() * g.h); g.rect(x, y, 3, 2, '#2e5f62'); g.rect(x + 1, y + 1, 1, 3, '#0b5257'); } };
    R.box(n('chest'), G, [-4.2, 19.2, -2.8], [8.4, 6.5, 0.7], { paint: (g, f) => { num(g, f); if (f === 'north') g.rect(g.w / 2 - 3, 0, 6, 1, S.c[2]); } });
    for (const s of [1, -1]) { R.box(n('chest'), G, [s * 4 - 0.35, 19.2, -2.5], [0.7, 6.3, 4.8]); R.box(n('chest'), G, [s * 3.15 - 1.2, 19.2, 2.35], [2.4, 6.2, 0.5], { r: [0, s * 6, 0] }); R.box(n('chest'), G, [s * 3.2 - 1.5, 25.7, -2.6], [3, 0.8, 5], { r: [0, 0, s * -9] }); }
    R.box(n('chest'), G, [-2, 23.4, 2.6], [4, 0.5, 0.4], { t: -1 });
    R.box(n('belly'), G, [-4, 14, -2.6], [8, 5.7, 0.7], { paint: stain }); for (const s of [1, -1]) { R.box(n('belly'), G, [s * 3.8 - 0.35, 14, -2.3], [0.7, 5.6, 4.6]); R.box(n('belly'), G, [s * 3 - 1.1, 14, 2.1], [2.2, 5.4, 0.5]); }
    const hem = (g, f) => { stain(g, f); if (f === 'up' || f === 'down') return; for (let u = 0; u < g.w; u++) { const k = Math.floor(g.r() * 3.2); for (let q = 0; q < k; q++) g.px(u, g.h - 1 - q, null); if (g.h - 1 - k > 1) g.px(u, g.h - 1 - k, 1); } };
    if (has('skirt_f')) { R.bone(n('skirt_f'), n('hips'), [0, 14.4, -2.2]); R.box(n('skirt_f'), G, [-4.1, 8, -2.5], [8.2, 6.8, 0.5], { paint: hem }); }
    if (has('skirt_b')) { R.bone(n('skirt_b'), n('hips'), [0, 14.4, 2.2]); for (const s of [1, -1]) R.box(n('skirt_b'), G, [s * 2.6 - 1.6, 8.4, 2], [3.2, 6.3, 0.5], { r: [0, 0, s * 4], paint: hem }); }
  }
  R.box(n('neck'), S, [-1.2, 25.6, -0.9], [2.4, 3.8, 2.4], { paint: vp(1.4) }); for (const s of [1, -1]) R.box(n('neck'), S, [s * 0.9 - 0.3, 25.8, -1.3], [0.6, 3.2, 0.6], { r: [0, 0, s * 12], t: 1 });
  for (const [k, s] of Object.entries(side)) {
    if (has(k + '_arm')) {
      const x = s * 5.2, y1 = 25.2 - 6.6 * aL, y2 = y1 - 6.2 * aL, a = n(k + '_arm'), f = n(k + '_forearm'), h = n(k + '_hand'), q = n(k + '_fingers');
      R.bone(a, n('chest'), [x, 25.2, 0.2]); R.bone(f, a, [x, y1, 0.2]); R.bone(h, f, [x, y2, 0.2]); R.bone(q, h, [x, y2 - 2.3, 0.2]);
      R.box(a, S, [x - 1.25, 23.6, -1.1], [2.5, 2.5, 2.6]); R.box(a, S, [x - 0.95, y1 - 0.2, -0.75], [1.9, 24.4 - y1, 1.9], { paint: vp() }); if (has('gown')) R.box(a, G, [x - 1.6, 21.8, -1.45], [3.2, 4.2, 3.3]);
      R.box(f, S, [x - 1.1, y1 - 0.8, -0.9], [2.2, 1.7, 2.2], { t: 1 }); R.box(f, S, [x - 0.95, y1 - 3 * aL, -0.75], [1.9, 3 * aL, 1.9], { paint: vp(1.4) }); R.box(f, S, [x - 0.75, y2, -0.55], [1.5, y1 - y2 - 2.6 * aL, 1.5], { paint: vp(1.4) });
      if (k === 'left') R.box(f, M.band, [x - 0.95, y2 + 0.5, -0.75], [1.9, 0.9, 1.9], { paint: (g, fc) => { if (fc !== 'up' && fc !== 'down') g.rect(1, 1, 2, 1, '#1d3438'); } });
      R.box(h, S, [x - 0.55, y2 - 2.5, -0.95], [1.1, 2.7, 2.3]); R.box(h, S, [x - 0.4 - s * 0.4, y2 - 2.3, -1.6], [0.8, 2, 0.8], { r: [24, 0, 0] });
      for (let i = 0; i < 4; i++) { const l = [2, 2.5, 2.3, 1.8][i] * (0.75 + aL * 0.3), z = -0.95 + i * 0.6; R.box(q, S, [x - 0.3, y2 - 2.3 - l, z], [0.6, l, 0.5], { t: i % 2 ? 0 : 1, paint: (g, fc) => { if (fc !== 'up' && fc !== 'down') { g.px(0, g.h - 1, o.nail || '#4c5a5c'); } } }); }
    }
    if (has(k + '_leg')) {
      const x = s * 2.05, a = n(k + '_leg'), f = n(k + '_shin'), h = n(k + '_foot'), b = (bn, w, y, hh, z, d, e) => R.box(bn, S, [x - w * lw / 2, y, z * lw], [w * lw, hh, d * lw], e);
      R.bone(a, n('hips'), [x, 13.2, 0.2]); R.bone(f, a, [x, 7.2, 0.2]); R.bone(h, f, [x, 1.4, 0.2]);
      b(a, 2.5, 7.4, 6.2, -1.2, 2.8, { paint: vp() }); b(f, 2.3, 6.2, 2, -1.5, 2.7, { t: 1 }); b(f, 1.8, 1.2, 5.2, -0.7, 1.9, { paint: vp(1.3) }); b(f, 1.4, 3.6, 2.6, 0.9, 0.9);
      R.box(h, S, [x - 1, 0, -2.6], [2, 1.3, 3.9]); for (let i = 0; i < 4; i++) R.box(h, S, [x - 1 + i * 0.51, 0, -3.4 - (s > 0 ? 3 - i : i) * -0.12], [0.45, 0.7, 0.95], { paint: (g, fc) => fc === 'up' && g.px(0, 0, '#4c5a5c') });
    }
  }
  if (o.head !== false) {
    const h = n('head'), j = n('jaw'), ey = o.eyes || {}; R.bone(j, h, [0, 29.6, 0.2]);
    R.box(h, S, [-3.2, 31, -3.4], [6.4, 4.6, 6.8], { paint: (g, f) => { if (f === 'north') {
      for (const s of [0, 1]) { const x = s ? g.w - 6 : 1; const dk = o.socket || '#3c484c'; g.rect(x, 4, 5, 4, dk); g.px(x, 4, 0); g.px(x + 4, 4, 0); g.px(x, 7, 0); g.px(x + 4, 7, 0); g.rect(x + 1, 5, 3, 2, '#161c20'); if (!(ey.blind === s)) { g.px(x + 2, 6, ey.white || '#cfd6cc'); g.px(x + (s ? 1 : 3), 6, ey.iris || '#0e8f92'); g.rect(x + 1, 5, 3, 1, 1); } g.rect(x + 1, 8, 3, 1, 1); g.px(x + (s ? 0 : 4), 3, 0); g.px(x + (s ? 3 : 1), 3, 3); } g.rect(3, 1, 5, 1, 1); g.rect(6, 2, 4, 1, 1); } else if (f === 'east' || f === 'west') { g.rect(3, 5, 5, 3, 1); vein(g, 6, 0, 5); } else if (f === 'up') for (let i = 0; i < 4; i++) g.rect(Math.floor(g.r() * g.w), Math.floor(g.r() * g.h), 1, 2, 0); } });
    R.box(h, S, [-2.6, 35.3, -2.6], [5.2, 0.7, 5.2], { paint: (g) => { for (let i = 0; i < 7; i++) g.rect(Math.floor(g.r() * g.w), Math.floor(g.r() * g.h), 1, 2, i % 2 ? 0 : 1); vein(g, 3, 1, 5); } }); for (const s of [1, -1]) R.box(h, S, [s * 1.6 - 1.5, 33.5, -3.75], [3, 0.7, 0.7], { t: 1, r: [0, 0, s * -13] });
    R.box(h, S, [-2.6, 29.6, -3.2], [5.2, 1.7, 5.4], { paint: (g, f) => { if (f === 'north') { g.rect(3, 2, g.w - 6, 2, M.mouth.c[1]); g.rect(0, 0, 2, 3, 1); g.rect(g.w - 2, 0, 2, 3, 1); } } }); for (const s of [1, -1]) { R.box(h, S, [s * 2.55 - 0.7, 30.4, -3.6], [1.4, 0.9, 2.4], { t: 1, r: [0, s * 14, 0] }); if (o.ears !== false) { R.box(h, S, [s * 3.3 - 0.3, 31, -0.6], [0.6, 2, 1.5], { r: [0, s * -18, 0] }); } }
    R.box(h, S, [-0.5, 31, -4.1], [1, 1.7, 1], { r: [-12, 0, 0], t: 1 });
    R.box(j, S, [-2.2, 27.8, -3.3], [4.4, 1.5, 4.2]); R.box(j, M.mouth, [-1.5, 29.2, -3], [3, 0.3, 3.6]); for (let i = 0; i < 4; i++) if (i !== (o.gap ?? 2)) { R.box(j, M.tooth, [-1.3 + i * 0.72, 29.1, -3], [0.5, 0.45, 0.4]); } for (let i = 0; i < 2; i++) R.box(h, M.tooth, [-0.9 + i * 1.1, 29.25, -2.95], [0.5, 0.5, 0.4]);
    if (o.hair !== false) for (let i = 0; i < (o.hair || 7); i++) { const s = i % 2 ? 1 : -1, z = -1.5 + R.r() * 4.4, l = 2.5 + R.r() * 3.5; R.box(h, M.hair, [s * 3.35 - 0.2, 35.3 - l, z], [0.4, l, 1], { r: [R.r() * 14 - 7, 0, s * (4 + R.r() * 8)], o: [s * 3.2, 35.3, z] }); }
  }
  return S;
}

/** Скалк: гроздь наростов, отростки, пятно. dir — куда растёт отросток (поворот), кончик светится. */
export const nodes = (R, b, [x, y, z], [sx, sy, sz], n, size = 1.8, mat = M.sculk) => { for (let i = 0; i < n; i++) { const s = size * (0.6 + R.r() * 0.7); R.box(b, mat, [x + (R.r() - 0.5) * sx - s / 2, y + (R.r() - 0.5) * sy - s / 2, z + (R.r() - 0.5) * sz - s / 2], [s, s * (0.7 + R.r() * 0.5), s], { r: [R.r() * 40 - 20, R.r() * 60 - 30, R.r() * 40 - 20], t: i % 3 === 0 ? 1 : 0 }); } };
export const spike = (R, name, parent, [x, y, z], n, l, bend) => { let q = parent, py = y; for (let i = 0; i < n; i++) { const b = `${name}_${i}`; R.bone(b, q, [x, py, z]); q = b; const w = 1.5 - (i / n) * 1.05; R.box(b, i ? M.teal : M.sculk, [x - w / 2, py - 0.2, z - w / 2], [w, l + 0.3, w], { r: null, t: i === n - 1 ? 1 : 0, paint: i === n - 1 ? (g, f) => { if (f !== 'down') g.rect(0, 0, g.w, 1, f === 'up' ? '#7ff2f2' : '#29dfeb'); } : null }); py += l; } return bend; };

/** Сборка: rest — поза покоя, anims: { имя: { len, loop, step, at(t) → поза } }. */
export function save(R, { title, name, OUT, Doc, createAPI, rest, anims }) {
  const frames = Object.fromEntries(Object.entries(anims).map(([an, A]) => { const step = A.step || 0.1, N = Math.round(A.len / step); return [an, Array.from({ length: N + 1 }, (_, i) => A.at(A.loop === 'loop' && i === N ? 0 : Math.round(i * step * 100) / 100))]; }));
  // проверка: настоящая угловая скорость костей (не разность углов Эйлера) и самая низкая точка
  const check = (list, step) => { let jerk = 0, who = '', low = 0, lw = '', prev = {}; list.forEach((P, i) => { for (const b of R.bones) { const Q = rot(P.r[b.name] || [0, 0, 0]); if (prev[b.name]) { const T = mm(tr(prev[b.name]), Q), a = Math.acos(Math.max(-1, Math.min(1, (T[0] + T[4] + T[8] - 1) / 2))) / D / step; if (a > jerk) { jerk = a; who = `${b.name}@${(i * step).toFixed(2)}`; } } prev[b.name] = Q; }
    const F = {}; for (const c of R.cubes) { const f = (F[c.bone] ||= R.fk(P, c.bone)), q = rot(c.r || [0, 0, 0]); for (let k = 0; k < 8; k++) { const v = c.from.map((x, j) => x + (k >> j & 1 ? c.size[j] : 0)), y = add(mv(f.R, add(mv(q, sub(v, c.o)), c.o)), f.T)[1]; if (y < low - 1e-3) { low = y; lw = `${c.name}@${(i * step).toFixed(2)}`; } } } }); return `${Math.round(jerk)}°/с ${who}${low < -0.25 ? ` ПОЛ ${low.toFixed(1)} ${lw}` : ''}`; };
  const report = Object.fromEntries([['покой', check([rest], 1)], ...Object.entries(frames).map(([n, f]) => [n, check(f, anims[n].step || 0.1)])]);
  const px = (v) => Math.max(1, Math.ceil(v * 2 - 1e-6)), dim = (c) => c.size.map(px), area = [], seen = new Map();
  for (const c of R.cubes) { const k = c.paint ? null : `${c.mat.c[2]}|${dim(c)}|${c.t}`, l = k && (seen.get(k) || seen.set(k, []).get(k)); if (l && l.length > 1) { c.same = l[R.cubes.indexOf(c) % 2]; continue; } l?.push(c); const [w, h, d] = dim(c); area.push({ c, w: 2 * (w + d), h: d + h }); }
  area.sort((a, b) => b.h - a.h || b.w - a.w); let W = 128, H = 64;
  const place = () => { const rows = []; let y = 0; for (const a of area) { let q = rows.find((t) => t.x + a.w <= W && a.h <= t.h); if (!q) { if (a.w > W || y + a.h > H) return false; q = { x: 0, h: a.h, y }; rows.push(q); y += a.h; } a.c.uv = [q.x, q.y]; q.x += a.w; } return true; };
  while (!place()) { if (W <= H) W *= 2; else H *= 2; } for (const c of R.cubes) if (c.same) c.uv = c.same.uv;
  const doc = new Doc('mob'), e = createAPI({ doc: () => doc, changed() {} });
  // сдвиг таза в позе покоя запекается в координаты
  const under = (b, top) => { for (let q = b; q; q = R.by[q].parent) if (q === top) return true; return false; };
  for (const [top, d] of Object.entries(rest.p)) { for (const b of R.bones) if (under(b.name, top)) b.o = add(b.o, d); for (const c of R.cubes) if (under(c.bone, top)) { c.from = add(c.from, d); c.o = add(c.o, d); } }
  e.batch(() => {
    e.newModel({ texture: [W, H], name }); for (const b of R.bones) e.addBone({ name: b.name, parent: b.parent || undefined, origin: b.o, rotation: (rest.r[b.name] || [0, 0, 0]).map((v) => Math.round(v * 100) / 100) });
    for (const c of R.cubes) e.addCube({ name: c.name, bone: c.bone, from: c.from, size: c.size, origin: c.o, rotation: c.r || [0, 0, 0], uv: c.uv, uvScale: 2 });
    const data = doc.img.data, node = new Map(doc.cubes().map((c) => [c.name, c]));
    R.cubes.forEach((c, i) => { if (c.same) return; const q = node.get(c.name), pal = c.mat.c.map(rgb);
      for (const f of FACE) { const [a, b, a2, b2] = q.faces[f], x0 = Math.min(a, a2), y0 = Math.min(b, b2), w = Math.abs(a2 - a), h = Math.abs(b2 - b);
        const put = (u, v, k) => { u = Math.floor(u); v = Math.floor(v); if (u < 0 || v < 0 || u >= w || v >= h) return; const j = ((y0 + v) * W + x0 + u) * 4; if (k === null) { data[j + 3] = 0; return; } const p = typeof k === 'number' ? pal[Math.max(0, Math.min(4, k))] : rgb(k); data[j] = p[0]; data[j + 1] = p[1]; data[j + 2] = p[2]; data[j + 3] = 255; };
        for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const t = tone(c.mat.k, u, v, w, h, R.seed * 31 + i, f); put(u, v, typeof t === 'string' ? t : t + c.t); }
        c.paint?.({ w, h, r: R.r, px: put, rect(x, y, ww, hh, k) { for (let v = 0; v < hh; v++) for (let u = 0; u < ww; u++) put(x + u, y + v, k); } }, f); } });
  });
  const stat = [];
  for (const [an, A] of Object.entries(anims)) {
    const step = A.step || 0.1, N = Math.round(A.len / step), tracks = {}, prev = {}; let jerk = 0, who = '';
    for (let i = 0; i <= N; i++) { const t = Math.round(i * step * 100) / 100, P = frames[an][i];
      for (const b of R.bones) { const r0 = rest.r[b.name] || [0, 0, 0], last = prev[b.name] || r0; let v = P.r[b.name] || [0, 0, 0]; const near = (q) => q.map((x, j) => x + Math.round((last[j] - x) / 360) * 360), alt = near([v[0] + 180, 180 - v[1], v[2] + 180]); v = near(v); const ds = (q) => q.reduce((s, x, j) => s + Math.abs(x - last[j]), 0); if (ds(alt) < ds(v) - 1e-6) v = alt;
        if (i && ds(v) / step > jerk) { jerk = ds(v) / step; who = b.name + '@' + t; } prev[b.name] = v; (tracks[b.name] ||= { rotation: [] }).rotation.push([t, ...v.map((x, j) => x - r0[j])]);
        const p0 = rest.p[b.name] || [0, 0, 0], p1 = P.p[b.name]; if (p1 || rest.p[b.name]) (tracks[b.name].position ||= []).push([t, ...(p1 || [0, 0, 0]).map((x, j) => x - p0[j])]);
        if (P.s?.[b.name]) (tracks[b.name].scale ||= []).push([t, ...P.s[b.name]]); } }
    const out = {}; for (const [b, ch] of Object.entries(tracks)) for (const [c, k] of Object.entries(ch)) { const z = c === 'scale' ? 1 : 0, eps = c === 'rotation' ? 0.12 : c === 'scale' ? 0.004 : 0.02; if (k.every((q) => q.slice(1).every((x) => Math.abs(x - z) < eps))) continue;
      const keep = [k[0]]; let a = 0; for (let i = 2; i < k.length; i++) { let ok = true; for (let m = a + 1; m < i && ok; m++) { const u = (k[m][0] - k[a][0]) / (k[i][0] - k[a][0]); ok = [1, 2, 3].every((j) => Math.abs(k[a][j] + (k[i][j] - k[a][j]) * u - k[m][j]) < eps); } if (!ok) { keep.push(k[i - 1]); a = i - 1; } } keep.push(k[k.length - 1]);
      (out[b] ||= {})[c] = keep.map((q) => q.map((x) => Math.round(x * 1000) / 1000)); }
    e.addAnimation({ name: an, length: A.len, loop: A.loop, bones: out }); void jerk; void who; stat.push(`${an} ${report[an]}`);
  }
  e.selectAnimation?.('idle'); e.setName(name); fs.writeFileSync(path.join(OUT, title + '.mob.json'), JSON.stringify(e.project())); console.log(`${title}: костей ${R.bones.length}, кубов ${R.cubes.length}, текстура ${W}×${H}, недотяг ${(R.miss || 0).toFixed(1)}\n   покой ${report['покой']}; ${stat.join('; ')}`); return e;
}
