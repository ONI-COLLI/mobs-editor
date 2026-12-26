// Набор для подопытных лаборатории: тело скалк-зомби на костях, поза через обратную кинематику, сборка проекта и анимаций.
// Координаты редактора: Y вверх, лицо на −Z, +X — правая сторона моба. Плотность — как у ванильных мобов: пиксель на единицу.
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
export const M = {
  sculk: { k: 'sculk', c: ['#0b161c', '#0b212a', '#062e37', '#034150', '#075d63'] }, teal: { k: 'sculk', c: ['#0b212a', '#034150', '#05625d', '#0a8382', '#1fb5bd'] }, glow: { k: 'flat', c: ['#05625d', '#009295', '#29dfeb', '#7ff2f2', '#c9fbf6'] }, bone: { k: 'flat', c: ['#6e757b', '#819988', '#a2af86', '#bbc39b', '#d1d6b6'] },
};
const FACE = ['north', 'south', 'east', 'west', 'up', 'down'], rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), hash = (a, b, s) => { let h = (a * 374761393 + b * 668265263 + s * 974634777) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const tone = (k, u, v, w, h, s, f) => {
  const r = hash(u, v, s), small = Math.min(w, h) < 4, side = f !== 'up' && f !== 'down';
  switch (k) {
    case 'sculk': { const q = hash(u >> 1, v >> 1, s); if (r > 0.985) return '#29dfeb'; return q < 0.22 ? 0 : q > 0.9 ? 4 : q > 0.68 ? 3 : r < 0.3 ? 1 : 2; }
    default: return small ? 2 : f === 'up' || v === 0 ? 3 : f === 'down' || v === h - 1 ? 1 : 2;
  }
};
export function createRig(seed) {
  const bones = [], by = {}, cubes = [], r = rnd(seed * 7919 + 13);
  const rig = {
    bones, by, cubes, r, seed, tip: {},
    bone(name, parent, o) { const b = { name, parent, o: [...o] }; bones.push(b); by[name] = b; return name; },
    /** Деталь: материал, минимальный угол, размер; o.r — поворот куба, o.o — вокруг чего, paint(g, грань), t — сдвиг тона */
    box(bone, mat, from, size, o = {}) { cubes.push({ bone, mat, from: [...from], size: [...size], r: o.r || null, o: o.o || from.map((v, i) => v + size[i] / 2), paint: o.paint, key: o.key, t: o.t || 0, name: `${bone}_${cubes.length}` }); return rig; },
    fk(pose, name) { const chain = []; for (let n = name; n; n = by[n].parent) chain.unshift(by[n]); let R = rot([0, 0, 0]), T = [0, 0, 0];
      for (const b of chain) { T = add(T, mv(R, add(b.o, pose.p[b.name] || [0, 0, 0]))); R = mm(R, rot(pose.r[b.name] || [0, 0, 0])); T = sub(T, mv(R, b.o)); } return { R, T }; },
    world(pose, name, pt = by[name].o) { const { R, T } = rig.fk(pose, name); return add(mv(R, pt), T); },
    /** Мировая ориентация кости. */
    orient(pose, name, W) { const P = rig.fk(pose, by[name].parent).R; pose.r[name] = euler(mm(tr(P), W)); },
    /** Два звена до точки: a — плечо/бедро, b — локоть/колено, конец — R.tip[b]; pole — куда смотрит сгиб; dir: 1 — локоть, −1 — колено. */
    reach(pose, a, b, target, pole, dir) {
      const A = rig.world(pose, a), l1 = by[a].o[1] - by[b].o[1], l2 = by[b].o[1] - rig.tip[b][1]; let T = target;
      for (let it = 0; it < 8; it++) { const to = sub(T, A), full = len(to), far = l1 + l2 - 0.12, soft = 1, L = Math.max(Math.abs(l1 - l2) + 0.1, full > far - soft ? far - soft * Math.exp(-(full - far + soft) / soft) : full), n = norm(to), p = norm(sub(pole, mulS(n, dot(pole, n))));
        const al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)))), E = add(mulS(n, cos(al) * l1), mulS(p, sin(al) * l1)), u = norm(E), w = norm(sub(mulS(n, L), E)), q = norm(sub(w, mulS(u, dot(u, w)))), z = mulS(q, -dir), y = mulS(u, -1);
        rig.orient(pose, a, cols(cross(y, z), y, z)); pose.r[b] = [dir * Math.acos(Math.max(-1, Math.min(1, dot(u, w)))) / D, 0, 0]; if (full > far) break; const e = sub(target, rig.world(pose, b, rig.tip[b])); if (len(e) < 0.02) break; T = add(T, mulS(e, 0.8)); }
      const m = len(sub(target, rig.world(pose, b, rig.tip[b]))); if (m > (rig.miss || 0)) { rig.miss = m; rig.missWho = b; }
    },
  };
  return rig;
}

/** Источник пикселей — готовая модель (скалк-зомби): getFace каждого куба. */
export const source = (e) => { const C = {}; const walk = (l) => l.forEach((b) => { for (const c of b.cubes || []) C[c.name] = Object.fromEntries(FACE.map((f) => { try { return [f, e.getFace(c.name, f).rows]; } catch { return [f, []]; } })); walk(b.bones || []); }); walk(e.info().bones); return C; };
/** Копия граней куба-источника со сдвигом x, y; снизу и сверху — его же торцы. more(g, f) — дорисовка поверх. */
export const copy = (src, x = 0, y = 0, more) => (g, f) => { const r = src[f], cap = f === 'up' || f === 'down'; if (r.length) for (let v = 0; v < g.h; v++) for (let u = 0; u < g.w; u++) { const row = r[Math.min(r.length - 1, v + (cap ? 0 : y))], c = row[Math.min(row.length - 1, u + (f === 'east' || f === 'west' ? 0 : x))]; g.px(u, v, c); } more?.(g, f); };
/** Рисунок строками на грани плоскости: сзади — зеркально. */
export const art = (rows, pal, front = 'north') => (g, f) => { for (let v = 0; v < g.h; v++) for (let u = 0; u < g.w; u++) { const c = (rows[v] || '')[f === front ? u : g.w - 1 - u]; g.px(u, v, pal[c] || null); } };
export const BONE = ['#4a6466', '#819988', '#a2af86', '#bbc39b', '#d1d6b6'], RAG = ['#29444a', '#375960', '#466e72', '#578285', '#6b9695'];

/** Тело скалк-зомби, истощённое: те же кубы, но живот и конечности тоньше, есть локти, колени и челюсть.
 *  o: src — пиксели зомби, pre, root, up/low — длина плеча и предплечья, skip, face — рисунок лица 8×6, chin — 8×2, head: false, rag: false */
export function body(R, o) {
  const Z = o.src, p = o.pre || '', n = (s) => p + s, no = new Set(o.skip || []), up = o.up || 7, low = o.low || 7, MZ = M.sculk;
  R.bone(n('hips'), o.root || 'root', [0, 12, 0]); R.bone(n('chest'), n('hips'), [0, 17, 0]);
  const waist = (g, f) => { if (f === 'south') for (let v = 0; v < g.h; v += 2) g.rect(2, v, 2, 1, BONE[3]); if (f === 'north') { g.rect(0, 1, 1, 1, BONE[1]); g.rect(g.w - 1, 1, 1, 1, BONE[1]); g.rect(1, 3, 1, 1, BONE[1]); g.rect(g.w - 2, 3, 1, 1, BONE[1]); } };
  R.box(n('hips'), MZ, [-3, 11.5, -1.5], [6, 6, 3], { paint: copy(Z.body, 1, 6, waist) });
  // обрывки больничной рубахи: одно плечо и подол
  const shirt = (g, f) => { if (o.rag === false) return; const edge = [5, 5, 4, 5, 5, 6, 7]; if (f === 'north' || f === 'south') for (let v = 0; v < g.h; v++) for (let u = 0; u < g.w; u++) { const q = f === 'north' ? u : g.w - 1 - u; if (q >= edge[v]) g.px(u, v, RAG[q === edge[v] ? 1 : (u + v) % 4 ? 2 : 3]); } if (f === 'west') for (let v = 0; v < g.h; v++) for (let u = 0; u < g.w; u++) g.px(u, v, RAG[v === g.h - 1 ? 1 : (u * 3 + v) % 5 ? 2 : 3]); if (f === 'up') for (let v = 0; v < g.h; v++) g.rect(5, v, 3, 1, RAG[v % 2 ? 3 : 2]); o.chest?.(g, f); };
  R.box(n('chest'), MZ, [-4, 17, -2], [8, 7, 4], { paint: copy(Z.body, 0, 0, shirt) });
  if (o.rag !== false) { R.bone(n('rag'), n('hips'), [0, 13, -1.7]); R.box(n('rag'), MZ, [-3.5, 7, -1.75], [7, 6, 0], { paint: art(['bcbbcbb', 'bbcbbcb', 'abbcbba', 'ab.bbab', '.a.ab.a', '...a...'], { a: RAG[1], b: RAG[2], c: RAG[3] }) }); }
  if (!no.has('spikes')) R.box(n('chest'), MZ, [0, 14, 2], [0, 10, 4], { paint: copy(Z.back_spikes) });
  if (o.head !== false) {
    const h = n('head'), j = n('jaw'); R.bone(h, n('chest'), [0, 24, 0]); R.bone(j, h, [0, 26, 3]);
    R.box(h, MZ, [-4, 26, -4], [8, 6, 8], { paint: copy(Z.head, 0, 0, (g, f) => { if (f === 'north' && o.face) o.face.forEach((l, v) => [...l].forEach((c, u) => FP[c] && g.px(u, v, FP[c]))); if (f === 'down') g.rect(0, 0, g.w, g.h, '#050412'); o.skull?.(g, f); }) });
    R.box(j, MZ, [-3.95, 24, -3.95], [7.9, 2, 7.9], { paint: copy(Z.head, 0, 6, (g, f) => { if (f === 'north' && o.chin) o.chin.forEach((l, v) => [...l].forEach((c, u) => FP[c] && g.px(u, v, FP[c]))); if (f === 'up') { g.rect(0, 0, 8, 8, '#050412'); for (let i = 1; i < 7; i += 2) g.px(i, 7, BONE[3]); g.px(0, 6, BONE[2]); g.px(7, 5, BONE[2]); g.rect(3, 3, 2, 3, '#05625d'); } }) });
    for (const [k, s] of [['right', 1], ['left', -1]]) if (!no.has('tendril_' + k)) { R.bone(n('tendril_' + k), h, [s * 4, 28, 0]); R.box(n('tendril_' + k), MZ, [s > 0 ? 4 : -10, 28, 0], [6, 6, 0], { paint: copy(Z['tendril_' + k]) }); }
  }
  const dark = (face, more) => (g, f) => { if (f === face) for (let v = 0; v < g.h; v++) for (let u = 0; u < g.w; u++) g.px(u, v, (u + v * 2) % 5 ? '#0d171c' : '#0b212a'); more?.(g, f); };   // торец в сгибе
  for (const [k, s] of [['right', 1], ['left', -1]]) {
    if (!no.has(k + '_arm')) { const a = n(k + '_arm'), f = n(k + '_forearm'), x = s * 5.5, y = 24 - up; R.bone(a, n('chest'), [x, 22.5, 0]); R.bone(f, a, [x, y, 1.5]); R.tip[f] = [x, y - low, 0];
      const sleeve = (g, fc) => { if (s < 0 && o.rag !== false && fc !== 'down') for (let v = 0; v < (fc === 'up' ? g.h : 3); v++) for (let u = 0; u < g.w; u++) if (v < 2 || fc === 'up' || (u + (fc === 'west' ? 1 : 0)) % 2) g.px(u, v, RAG[(u + v) % 3 ? 2 : 3]); }, band = (g, fc) => { if (s < 0 && fc !== 'up' && fc !== 'down') g.rect(0, g.h - 3, g.w, 1, '#e2e6da'); };
      R.box(a, MZ, [x - 1.5, y, -1.5], [3, up, 3], { paint: copy(Z[k + '_arm'], 0, 0, dark('down', sleeve)) }); R.box(f, MZ, [x - 1.45, y - low, -1.45], [2.9, low, 2.9], { paint: copy(Z[k + '_arm'], 0, Math.max(0, 12 - low), dark('up', band)) }); }
    if (!no.has(k + '_leg')) { const a = n(k + '_leg'), f = n(k + '_shin'), x = s * 1.7; R.bone(a, n('hips'), [x, 12, 0]); R.bone(f, a, [x, 6, -1.5]); R.tip[f] = [x, 0, 0]; R.box(a, MZ, [x - 1.5, 6, -1.5], [3, 6, 3], { paint: copy(Z[k + '_leg'], 0, 0, dark('down')) });
      if (no.has(k + '_shin')) { R.box(a, M.bone, [x - 0.5, 3, -0.5], [1, 3, 1]); } else R.box(f, MZ, [x - 1.45, 0, -1.45], [2.9, 6, 2.9], { paint: copy(Z[k + '_leg'], 0, 6, dark('up')) }); }
  }
}
/** Цвета лица: k — провал, w — кость, s/m — кожа, t/g/G — бирюза и свечение, d — тёмная. */
export const FP = { k: '#050412', w: BONE[3], W: BONE[4], b: BONE[1], s: '#275a68', m: '#1b4552', d: '#0b212a', e: '#111b21', t: '#05625d', g: '#009295', G: '#29dfeb', H: '#a6f7f4' };
/** Отросток-плоскость 6×6 из текстуры зомби. */
export const feeler = (R, Z, name, parent, [x, y, z], s) => { R.bone(name, parent, [x, y, z]); R.box(name, M.sculk, [s > 0 ? x : x - 6, y, z], [6, 6, 0], { paint: copy(Z[s > 0 ? 'tendril_right' : 'tendril_left']) }); };

/** Мягкие части: пружинный маятник отстаёт от родителя и докачивается. Частота, Гц; затухание; доля инерции; предел, градусы. */
const SOFT = [[/^fin|fluke/, 1.3, 0.25, 0.55, 26], [/rag/, 1.5, 0.22, 0.8, 38], [/tendril|ear_up/, 2.1, 0.2, 0.75, 34], [/top_|side_|back_|ridge_/, 1.8, 0.2, 0.8, 30], [/tube/, 1.6, 0.2, 0.7, 24], [/jaw/, 3.2, 0.35, 0.3, 8]];
const rotvec = (v) => { const a = len(v); if (a < 1e-9) return rot([0, 0, 0]); const [x, y, z] = mulS(v, 1 / a), c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
const logvec = (m) => { const a = Math.acos(Math.max(-1, Math.min(1, (m[0] + m[4] + m[8] - 1) / 2))); return a < 1e-6 ? [0, 0, 0] : mulS([m[7] - m[5], m[2] - m[6], m[3] - m[1]], a / (2 * Math.sin(a))); };
export function soften(R, list, step, cyc) {
  const N = list.length - 1;
  for (const b of R.bones) { const S = SOFT.find((q) => q[0].test(b.name)); if (!S || !b.parent || R.hard?.test(b.name)) continue; const [, hz, z, gain, lim] = S, w0 = hz * 2 * Math.PI, max = lim * D, own = R.cubes.filter((c) => c.bone === b.name), L = own.length ? sub(own[0].from.map((v, i) => v + own[0].size[i] / 2), b.o) : [0, 3, 0], l2 = Math.max(6, dot(L, L));
    const F = list.map((P) => R.fk(P, b.parent)), at = F.map((f) => add(mv(f.R, b.o), f.T)), idx = (i) => (cyc ? ((i % N) + N) % N : Math.max(0, Math.min(N, i)));
    const W = (i) => mulS(logvec(mm(tr(F[idx(i - 1)].R), F[idx(i)].R)), 1 / step), V = (i) => mulS(sub(at[idx(i)], at[idx(i - 1)]), 1 / step); let f = [0, 0, 0], v = [0, 0, 0]; const res = [], from = cyc ? -4 * N : 1; res[0] = f;
    for (let i = from; i <= (cyc ? N - 1 : N); i++) { const dw = sub(W(i), W(i - 1)), dv = mv(tr(F[idx(i)].R), sub(V(i), V(i - 1))), kick = add(dw, mulS(cross(L, dv), 1 / l2)); v = sub(v, mulS(kick, gain));
      for (let q = 0; q < 8; q++) { const h = step / 8; v = add(v, mulS(add(mulS(f, -w0 * w0), mulS(v, -2 * z * w0)), h)); f = add(f, mulS(v, h)); } const m = len(f); if (i >= 0) res[i] = m > 1e-6 ? mulS(f, max * Math.tanh(m / max) / m) : f; }
    if (cyc) res[N] = res[0];
    list.forEach((P, i) => { let q = res[i]; if (!cyc) q = mulS(q, Math.min(1, (N - i) * step / 0.4)); if (/rag|jaw/.test(b.name)) q = [Math.max(-8 * D, q[0]), 0, /rag/.test(b.name) ? q[2] * 0.5 : 0]; P.r[b.name] = euler(mm(rotvec(q), rot(P.r[b.name] || [0, 0, 0]))); }); }
}
/** Сборка: rest — поза покоя, anims: { имя: { len, loop, step, at(t) → поза } }. */
export function save(R, { title, name, OUT, Doc, createAPI, rest, anims }) {
  const frames = Object.fromEntries(Object.entries(anims).map(([an, A]) => { const step = A.step || 0.05, N = Math.round(A.len / step); return [an, Array.from({ length: N + 1 }, (_, i) => A.at(A.loop === 'loop' && i === N ? 0 : Math.round(i * step * 100) / 100))]; }));
  for (const [an, A] of Object.entries(anims)) soften(R, frames[an], A.step || 0.05, A.loop === 'loop');
  // проверка: настоящая угловая скорость костей (не разность углов Эйлера) и самая низкая точка
  const check = (list, step) => { let jerk = 0, who = '', low = 0, lw = '', prev = {}; list.forEach((P, i) => { for (const b of R.bones) { const Q = rot(P.r[b.name] || [0, 0, 0]); if (prev[b.name]) { const T = mm(tr(prev[b.name]), Q), a = Math.acos(Math.max(-1, Math.min(1, (T[0] + T[4] + T[8] - 1) / 2))) / D / step; if (a > jerk) { jerk = a; who = `${b.name}@${(i * step).toFixed(2)}`; } } prev[b.name] = Q; }
    const F = {}; for (const c of R.cubes) { const f = (F[c.bone] ||= R.fk(P, c.bone)), q = rot(c.r || [0, 0, 0]); for (let k = 0; k < 8; k++) { const v = c.from.map((x, j) => x + (k >> j & 1 ? c.size[j] : 0)), y = add(mv(f.R, add(mv(q, sub(v, c.o)), c.o)), f.T)[1]; if (y < low - 1e-3) { low = y; lw = `${c.name}@${(i * step).toFixed(2)}`; } } } }); return `${Math.round(jerk)}°/с ${who}${low < -0.25 ? ` ПОЛ ${low.toFixed(1)} ${lw}` : ''}`; };
  const report = Object.fromEntries([['покой', check([rest], 1)], ...Object.entries(frames).map(([n, f]) => [n, check(f, anims[n].step || 0.05)])]);
  const px = (v) => Math.max(1, Math.ceil(v - 1e-6)), dim = (c) => c.size.map(px), area = [], seen = new Map();
  for (const c of R.cubes) { const k = c.key ? `${c.key}|${dim(c)}` : c.paint ? null : `${c.mat.c[2]}|${dim(c)}|${c.t}`, l = k && (seen.get(k) || seen.set(k, []).get(k)); if (l && l.length > (c.key ? 0 : 1)) { c.same = l[R.cubes.indexOf(c) % l.length]; continue; } l?.push(c); const [w, h, d] = dim(c); area.push({ c, w: 2 * (w + d), h: d + h }); }
  area.sort((a, b) => b.h - a.h || b.w - a.w); let W = 64, H = 64;
  const place = () => { const rows = []; let y = 0; for (const a of area) { let q = rows.find((t) => t.x + a.w <= W && a.h <= t.h); if (!q) { if (a.w > W || y + a.h > H) return false; q = { x: 0, h: a.h, y }; rows.push(q); y += a.h; } a.c.uv = [q.x, q.y]; q.x += a.w; } return true; };
  while (!place()) { if (W <= H) W *= 2; else H *= 2; } for (const c of R.cubes) if (c.same) c.uv = c.same.uv;
  const doc = new Doc('mob'), e = createAPI({ doc: () => doc, changed() {} });
  // сдвиг таза в позе покоя запекается в координаты
  const under = (b, top) => { for (let q = b; q; q = R.by[q].parent) if (q === top) return true; return false; };
  for (const [top, d] of Object.entries(rest.p)) { for (const b of R.bones) if (under(b.name, top)) b.o = add(b.o, d); for (const c of R.cubes) if (under(c.bone, top)) { c.from = add(c.from, d); c.o = add(c.o, d); } }
  e.batch(() => {
    e.newModel({ texture: [W, H], name }); for (const b of R.bones) e.addBone({ name: b.name, parent: b.parent || undefined, origin: b.o, rotation: (rest.r[b.name] || [0, 0, 0]).map((v) => Math.round(v * 100) / 100) });
    for (const c of R.cubes) e.addCube({ name: c.name, bone: c.bone, from: c.from, size: c.size, origin: c.o, rotation: c.r || [0, 0, 0], uv: c.uv });
    const data = doc.img.data, node = new Map(doc.cubes().map((c) => [c.name, c]));
    R.cubes.forEach((c, i) => { if (c.same) return; const q = node.get(c.name), pal = c.mat.c.map(rgb);
      for (const f of FACE) { const [a, b, a2, b2] = q.faces[f], x0 = Math.min(a, a2), y0 = Math.min(b, b2), w = Math.abs(a2 - a), h = Math.abs(b2 - b);
        const put = (u, v, k) => { u = Math.floor(u); v = Math.floor(v); if (u < 0 || v < 0 || u >= w || v >= h) return; const j = ((y0 + v) * W + x0 + u) * 4; if (k === null) { data[j + 3] = 0; return; } const p = typeof k === 'number' ? pal[Math.max(0, Math.min(4, k))] : rgb(k); data[j] = p[0]; data[j + 1] = p[1]; data[j + 2] = p[2]; data[j + 3] = typeof k === 'string' && k.length === 9 ? parseInt(k.slice(7), 16) : 255; };
        for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { const t = tone(c.mat.k, u, v, w, h, R.seed * 31 + i, f); put(u, v, typeof t === 'string' ? t : t + c.t); }
        c.paint?.({ w, h, r: R.r, px: put, rect(x, y, ww, hh, k) { for (let v = 0; v < hh; v++) for (let u = 0; u < ww; u++) put(x + u, y + v, k); } }, f); } });
  });
  const stat = [];
  for (const [an, A] of Object.entries(anims)) {
    const step = A.step || 0.05, N = Math.round(A.len / step), tracks = {}, prev = {}; let jerk = 0, who = '';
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
  e.selectAnimation?.('idle'); e.setName(name); fs.writeFileSync(path.join(OUT, title + '.mob.json'), JSON.stringify(e.project())); console.log(`${title}: костей ${R.bones.length}, кубов ${R.cubes.length}, текстура ${W}×${H}, недотяг ${(R.miss || 0).toFixed(1)} ${R.missWho || ''}\n   покой ${report['покой']}; ${stat.join('; ')}`); return e;
}
