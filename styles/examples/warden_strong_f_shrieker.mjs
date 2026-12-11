// Скалк-крикун для вардена F: блок 16×16, тот же стиль — тёмный скалк, кость в 4 тона, бирюзовое свечение ступенями.
// Нижняя плита — как у крикуна, сверху — короб с костяными «рёбрами», по краю четыре челюсти-зуба (кости, раскрываются при крике),
// внутри светящаяся пасть (кость core), сзади маленькие рога вардена F (снятые с фото, плотность 2).
// node tools/agent.mjs "library/Мобы/Крикун вардена F.mob.json" --new empty --run styles/examples/warden_strong_f_shrieker.mjs
import { readFileSync } from 'node:fs';
import { hash, cube } from './warden_strong_common.mjs';

const PX = JSON.parse(readFileSync(new URL('./warden_strong_f_pixels.json', import.meta.url), 'utf8'));
const C = {
  d0: '#070b10', d1: '#0c141c', d2: '#132231', d3: '#1c3048',
  b0: '#d3d6b8', b1: '#b7bc9b', b2: '#9a9f83', b3: '#7a806c',
  g3: '#8ff4fb', g2: '#3fdcee', g1: '#1aa6bd', g0: '#0d5b70',
};

export default async (editor) => {
  editor.newModel({ texture: [128, 128], name: 'warden_boss_f_shrieker' });
  const B = (name, parent, origin, rotation = [0, 0, 0]) => editor.addBone({ name, parent, origin, rotation });
  const A = (name, bone, from, size, o = {}) => editor.addCube({ name, bone, from, size, ...o });
  const put = (f, x, y, c) => { if (c && x >= 0 && y >= 0 && x < f.w && y < f.h) editor.setPixel(f.x + x, f.y + y, c); };
  const each = (n, fn) => { for (const [face, f] of Object.entries(cube(editor, n).faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) fn(face, f, x, y); };
  const rnd = (x, y, s) => hash(x, y, s);
  // тёмный скалк пятнами 2×2: 4 тона, как тело вардена
  const darkAt = (f, x, y, s) => { const r = rnd((f.x + x) >> 1, (f.y + y) >> 1, s); return r < 0.55 ? C.d0 : r < 0.85 ? C.d1 : r < 0.97 ? C.d2 : C.d3; };
  const SIDES = ['north', 'south', 'east', 'west'];

  editor.batch(() => {
    B('root', null, [0, 0, 0]);
    B('base', 'root', [0, 0, 0]);
    A('base', 'base', [-8, 0, -8], [16, 8, 16]);
    B('top', 'base', [0, 8, 0]);
    A('top', 'top', [-7, 8, -7], [14, 6, 14]);
    B('core', 'top', [0, 13, 0]);
    A('core', 'core', [-4, 13, -4], [8, 1.5, 8]);
    // челюсти: плоскости по краю верха, пивот у основания; наружу наклон — знак по стороне
    const JAWS = { jaw_n: { from: [-6, 13, -6.5], size: [12, 6, 0], rot: [-15, 0, 0] }, jaw_s: { from: [-6, 13, 6.5], size: [12, 6, 0], rot: [15, 0, 0] },
                   jaw_e: { from: [6.5, 13, -6], size: [0, 6, 12], rot: [0, 0, -15] }, jaw_w: { from: [-6.5, 13, -6], size: [0, 6, 12], rot: [0, 0, 15] } };
    for (const [n, j] of Object.entries(JAWS)) {
      const o = [j.from[0] + j.size[0] / 2, 13, j.from[2] + j.size[2] / 2];
      B(n, 'top', o, j.rot); A(n, n, j.from, j.size);
    }
    // рога вардена F сзади, вполовину меньше (плотность 2)
    for (const [n, h, s] of [['right_horn', PX.hornR, 1], ['left_horn', PX.hornL, -1]]) {
      const w = h.px[0].length / 2, hh = h.px.length / 2;
      B(n, 'top', [s * 4, 13, 5], [-20, 0, -s * 10]);
      A(n, n, [s > 0 ? 2 : -2 - w, 12, 5], [w, hh, 0], { uvScale: 2 });
    }
    // ----- покраска
    for (const n of ['base', 'top', 'core', 'jaw_n', 'jaw_s', 'jaw_e', 'jaw_w', 'right_horn', 'left_horn']) editor.fillCube(n, null);
    // низ: тёмный скалк, по бокам бирюзовые прожилки, верхняя кромка — кость
    each('base', (fc, f, x, y) => {
      let c = darkAt(f, x, y, 3);
      if (SIDES.includes(fc)) {
        if (y === 0) c = (x % 3) ? C.b2 : C.b1;
        else if (y === 1 && rnd(x, f.x, 5) < 0.5) c = C.b3;
        const v = (x * 7 + (fc.length * 3)) % 11;                            // прожилки снизу вверх
        if (y > 3 && (v === 0 || v === 5) && rnd(x, y, 11) < 0.8) c = y > 5 ? C.g1 : C.g0;
        if (y === f.h - 1) c = C.d0;
      }
      if (fc === 'up') { const e = Math.min(x, y, f.w - 1 - x, f.h - 1 - y); c = e === 0 ? C.b1 : darkAt(f, x, y, 4); }
      put(f, x, y, c);
    });
    // верх: короб с костяными рёбрами (как грудь вардена, но костью), между рёбрами — бирюза
    each('top', (fc, f, x, y) => {
      let c = darkAt(f, x, y, 7);
      if (SIDES.includes(fc)) {
        const rib = x % 4 === 1 || x % 4 === 2, len = 2 + ((x >> 2) % 2);   // рёбра разной длины, ниже — скалк
        if (rib && y > 0 && y <= len) c = y === 1 ? C.b1 : y === len ? C.b3 : C.b2;
        if (!rib && y >= 2 && y <= 3 && x % 4 === 3) c = y === 2 ? C.g2 : C.g1;
        if (y === 0) c = x % 4 === 0 ? C.b2 : C.b1;
        if (y >= 4 && rnd(x, y, 13 + fc.length) < 0.12) c = C.g0;
      }
      if (fc === 'up') {                                                     // пасть: кромка кости, тёмное кольцо, глубина
        const e = Math.min(x, y, f.w - 1 - x, f.h - 1 - y);
        c = e === 0 ? C.b1 : e === 1 ? C.b3 : e === 2 ? C.d0 : C.g0;
      }
      put(f, x, y, c);
    });
    // ядро-пасть: ступени свечения от края к центру
    each('core', (fc, f, x, y) => {
      if (fc === 'up' || fc === 'down') {                                    // свечение пятнами: ярче к середине, но без колец
        const e = Math.min(x, y, f.w - 1 - x, f.h - 1 - y), r = rnd(x, y, 21) + e * 0.25;
        put(f, x, y, r > 1.15 ? C.g3 : r > 0.75 ? C.g2 : r > 0.35 ? C.g1 : C.g0);
      } else put(f, x, y, C.g1);
    });
    // челюсти: зубчатая кость, верхушки зубов — бирюза (как кончики у резонансного крикуна)
    const TEETH = [
      '.B......B...',
      '.B..B...BB..',
      'BBb.Bb.bBB.b',
      'BbbbBbbbbBbb',
      'bbbbbbbbbbbb',
      'dddddddddddd',
    ];
    for (const n of ['jaw_n', 'jaw_s', 'jaw_e', 'jaw_w']) {
      const k = cube(editor, n).faces;
      for (const fc of Object.keys(k)) {
        const f = k[fc]; if (f.w < 4) continue;
        const shift = n.length + fc.length;
        for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
          const ch = TEETH[y][(x + shift) % 12];
          const tip = y < 2 && ch === 'B' && (y === 0);
          put(f, x, y, ch === '.' ? null : tip ? C.g2 : ch === 'B' ? (rnd(x, y, 1) < 0.5 ? C.b0 : C.b1) : ch === 'b' ? C.b2 : C.b3);
        }
      }
    }
    // рога: пиксели рогов F, каждый пиксель текстуры — один пиксель рога
    for (const [n, h] of [['right_horn', PX.hornR], ['left_horn', PX.hornL]]) {
      const k = cube(editor, n).faces;
      for (const fc of ['north', 'south']) { const f = k[fc]; const W = h.px[0].length;
        h.px.forEach((r, j) => r.forEach((c, i) => put(f, fc === 'north' ? W - 1 - i : i, j, c))); }
    }
  });
  animate(editor);
  return editor.info().warnings;
};

// Анимации крикуна: idle — пасть дышит светом; shriek — челюсти раскрываются наружу, свечение вспухает, верх трясётся (как крик вардена F).
// Отдельно: node tools/agent.mjs "library/Мобы/Крикун вардена F.mob.json" --role animations --eval "..." — или вызов animate(editor).
export function animate(editor) {
  const S = 'smooth';
  const jaw = (a) => ({ jaw_n: [-a, 0, 0], jaw_s: [a, 0, 0], jaw_e: [0, 0, -a], jaw_w: [0, 0, a] });   // наружу на угол a
  const jawKeys = (pairs) => Object.fromEntries(Object.keys(jaw(0)).map((n) => [n, { rotation: pairs.map(([t, a, e]) => [t, ...jaw(a)[n], ...(e ? [e] : [])]) }]));
  editor.batch(() => {
    editor.addAnimation({ name: 'idle', length: 3, loop: 'loop', bones: {
      ...jawKeys([[0, 0], [1.5, 6, S], [3, 0, S]]),
      core: { scale: [[0, 1, 1, 1], [1.5, 0.85, 1, 0.85, S], [3, 1, 1, 1, S]] },
    } });
    editor.addAnimation({ name: 'shriek', length: 2.2, loop: 'once', bones: {
      ...jawKeys([[0, 0], [0.25, -8, S], [0.45, 35], [1.6, 30], [1.75, 38], [2.2, 0, S]]),
      core: { scale: [[0, 1, 1, 1], [0.25, 0.7, 1, 0.7, S], [0.45, 1.1, 1.8, 1.1], [1.6, 1.05, 1.5, 1.05], [2.2, 1, 1, 1, S]],
              position: [[0, 0, 0, 0], [0.45, 0, 1, 0], [1.6, 0, 0.5, 0], [2.2, 0, 0, 0, S]] },
      top: { position: [[0, 0, 0, 0], [0.25, 0, -0.5, 0, S], [0.45, 0, 1, 0], [0.55, 0.4, 1, 0], [0.65, -0.4, 1, 0], [0.75, 0.4, 1, 0], [0.85, -0.4, 1, 0],
                        [0.95, 0.4, 1, 0], [1.05, -0.4, 1, 0], [1.15, 0.4, 1, 0], [1.25, -0.4, 1, 0], [1.6, 0, 1, 0], [2.2, 0, 0, 0, S]] },
      right_horn: { rotation: [[0, 0, 0, 0], [0.45, 0, 0, -12], [1.6, 0, 0, -10], [2.2, 0, 0, 0, S]] },
      left_horn:  { rotation: [[0, 0, 0, 0], [0.45, 0, 0, 12], [1.6, 0, 0, 10], [2.2, 0, 0, 0, S]] },
    } });
  });
  return editor.listAnimations();
}
