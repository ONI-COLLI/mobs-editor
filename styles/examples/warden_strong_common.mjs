// Общие приёмы для усиленных варденов (концепты A–D). Кость — ступенями (STOPS_NO_GREY), без длинных плавных переходов.
import { PALETTE as P, grad, mix, drawPlane, STOPS_NO_GREY, star } from '../warden.mjs';
export { P };
export const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const cube = (editor, name) => { const i = editor.info(); let hit = null; const w = (l) => l.forEach((b) => { hit ||= b.cubes.find((c) => c.name === name); w(b.bones); }); w(i.bones); if (!hit) throw new Error('нет куба ' + name); return hit; };
const put = (ed, f, x, y, c) => { if (x >= 0 && y >= 0 && x < f.w && y < f.h) ed.setPixel(f.x + x, f.y + y, c); };
const N = (t) => grad(t, STOPS_NO_GREY, 7);
export const rev = (rows) => rows.map((r) => [...r].reverse().join(''));

/** Костяная пластина ступенями: светлая сверху, к доле frac высоты уходит в бирюзу; рёбра граней темнее. Низ не красится. */
export function plate(editor, name, o = {}) {
  const c = cube(editor, name), frac = o.frac ?? 0.75, k = o.k ?? 0, seed = o.seed ?? 3, from = o.from || 'top';
  for (const [face, f] of Object.entries(c.faces)) {
    if (face === (from === 'top' ? 'down' : 'up')) continue;
    for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
      let u = face === 'up' || face === 'down' ? 0 : y / Math.max(1, f.h - 1); if (from === 'bottom') u = 1 - u;
      if (u > frac + 0.25) continue;
      const e = x === 0 || x === f.w - 1 ? 0.1 : 0, n = (hash(f.x + x, f.y + y, seed) - 0.5) * 0.08;
      put(editor, f, x, y, N(k + Math.pow(Math.min(1, u / (frac + 0.25)), 1.6) * 0.85 + e + n));
    }
  }
}
/** Ровная заливка тёмного скалка с бирюзовой каймой снизу (для подкладки под броню, наростов). */
export function dark(editor, name, seed = 5) {
  const c = cube(editor, name);
  for (const [face, f] of Object.entries(c.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const n = hash(f.x + x, f.y + y, seed);
    put(editor, f, x, y, face !== 'up' && face !== 'down' && y === f.h - 1 ? P.teal2 : n > 0.93 ? P.teal1 : n > 0.6 ? P.base2 : P.base);
  }
}
/** Светящийся куб: яркая середина, к краю — бирюза. */
export function glowCube(editor, name) {
  const c = cube(editor, name);
  for (const f of Object.values(c.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const d = Math.max(Math.abs((x + 0.5) / f.w - 0.5), Math.abs((y + 0.5) / f.h - 0.5)) * 2;
    put(editor, f, x, y, d < 0.35 ? P.glow3 : d < 0.7 ? P.glow2 : P.glow1);
  }
}
/** Светящиеся трещины-молнии на грани: ломаная из ярких пикселей, по бокам — ореол бирюзы. */
export function cracks(editor, name, faces, o = {}) {
  const c = cube(editor, name), seed = o.seed ?? 11, n = o.n ?? 2;
  for (const face of faces) { const f = c.faces[face]; if (!f) continue;
    for (let i = 0; i < n; i++) {
      let x = Math.floor((0.15 + 0.7 * hash(i, f.x, seed)) * f.w), y = Math.floor(hash(f.y, i, seed + 1) * f.h * 0.25);
      const len = Math.floor(f.h * (o.len ?? (0.5 + hash(i, i, seed + 2) * 0.4)));
      for (let k = 0; k < len && y < f.h; k++) {
        put(editor, f, x, y, k % 4 === 0 ? P.glow3 : P.glow2);
        put(editor, f, x - 1, y, P.teal3); put(editor, f, x + 1, y, P.glow0);
        y++; const t = hash(x, y, seed + 3 + i); if (t < 0.32) x--; else if (t > 0.68) x++; x = Math.max(1, Math.min(f.w - 2, x));
      }
    }
  }
}
/** Россыпь одиночных искр по граням куба. */
export function sparks(editor, name, density = 0.02, seed = 9) {
  const c = cube(editor, name);
  for (const f of Object.values(c.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const h = hash(f.x + x, f.y + y, seed); if (h < density) put(editor, f, x, y, h < density * 0.3 ? P.glow3 : P.glow2);
  }
}

// Усики 16×16, как в оригинале: ветвистые, от бирюзы у корня (внизу у головы) к свечению на кончиках. Вид спереди, правый усик (корень слева).
const TENDRIL16 = [
  '...........a....',
  '..........ab..a.',
  '.......a..b..ab.',
  '......ab.bc.ab..',
  '.......bbc..b...',
  '........cc.bc...',
  '.........ccc..a.',
  '.....a...dc..ab.',
  '.....bb.dd..bc..',
  '......cdd..cc...',
  '.......dd.dd....',
  '......dd.dd.....',
  '.....ee.ee......',
  '....ee.ee.......',
  '..eee.ee........',
  'eeeeeee.........',
];
const TENDRIL_PAL = { a: P.glow3, b: P.glow2, c: P.glow1, d: P.teal3, e: P.teal2 };
export function tendrils(editor, rows = TENDRIL16) {
  drawPlane(editor, 'right_tendril', rows, TENDRIL_PAL);
  drawPlane(editor, 'left_tendril', rev(rows), TENDRIL_PAL);
}
/** Прозрачная очистка плоскости и рисунок. */
export function plane(editor, name, rows, pal) { drawPlane(editor, name, rows, pal); }
export { star, mix, grad, N };
