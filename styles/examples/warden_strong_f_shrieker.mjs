// Скалк-крикун для вардена F: блок 16×16, тот же стиль — тёмный скалк, кость в 4 тона, бирюзовое свечение ступенями.
// Нижняя плита — как у крикуна, сверху — короб с костяными «рёбрами», по углам четыре толстых клыка (форма — по Undopia 3D Sculk Shrieker, раскрываются при крике),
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
  const FANGS = [['fang_ne', 1, -1], ['fang_nw', -1, -1], ['fang_se', 1, 1], ['fang_sw', -1, 1]];   // +X — правая сторона, −Z — перёд

  editor.batch(() => {
    B('root', null, [0, 0, 0]);
    B('base', 'root', [0, 0, 0]);
    A('base', 'base', [-8, 0, -8], [16, 8, 16], { inflate: 0.03 });   // чуть больше блока: в игре под моделью стоит настоящий крикун
    B('top', 'base', [0, 8, 0]);
    A('top', 'top', [-7, 8, -7], [14, 7, 14], { inflate: 0.05 });     // накрывает верх ванильного крикуна (1..15 × 8..15)
    B('core', 'top', [0, 15, 0]);
    A('core', 'core', [-3, 15.05, -3], [6, 0.5, 6]);
    // клыки по углам, как у Undopia 3D: толстая кость из двух звеньев, наклонена наружу к своему углу, кончик загнут внутрь
    for (const [n, sx, sz] of FANGS) {
      B(n, 'top', [sx * 5, 15, sz * 5], [sz * 8, 0, -sx * 8]);
      A(n, n, [sx * 5 - 2.5, 14.5, sz * 5 - 2.5], [5, 5, 5]);
      B(n + '_tip', n, [sx * 5, 19.5, sz * 5], [-sz * 16, 0, sx * 16]);
      A(n + '_tip', n + '_tip', [sx * 5 - 1.5, 19.5, sz * 5 - 1.5], [3, 4, 3]);
    }
    // рога вардена F сзади, вполовину меньше (плотность 2)
    for (const [n, h, s] of [['right_horn', PX.hornR, 1], ['left_horn', PX.hornL, -1]]) {
      const w = h.px[0].length / 2, hh = h.px.length / 2;
      B(n, 'base', [s * 4, 8, 8], [-25, 0, -s * 15]);                     // на задней кромке низа, между задними клыками
      A(n, n, [s > 0 ? 1 : -1 - w, 7, 8], [w, hh, 0], { uvScale: 2 });
    }
    // ----- покраска
    for (const n of ['base', 'top', 'core', 'right_horn', 'left_horn', ...FANGS.flatMap(([n]) => [n, n + '_tip'])]) editor.fillCube(n, null);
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
    // клыки: кость в 4 тона — светлее сверху и на гранях к свету (north, west), трещины тёмным, у основания скалк, кончик светится
    for (const [n] of FANGS) {
      each(n, (fc, f, x, y) => {
        let c = y < 2 ? C.b1 : y < 4 ? C.b2 : C.b3;
        if (fc === 'north' || fc === 'west') c = y < 3 ? C.b0 : C.b1;
        if (fc === 'up') c = C.b1;
        if (SIDES.includes(fc) && y >= f.h - 2) c = y === f.h - 1 ? C.d1 : (x + n.length) % 2 ? C.g0 : C.d2;   // вросший в скалк низ
        if (SIDES.includes(fc) && y > 0 && y < f.h - 2 && rnd(x, y, n.length + fc.length) < 0.12) c = C.b3;
        put(f, x, y, c);
      });
      each(n + '_tip', (fc, f, x, y) => {
        let c = fc === 'north' || fc === 'west' ? C.b0 : C.b1;
        if (y >= f.h - 1) c = C.b2;
        if (y === 0 || fc === 'up') c = (x === 1 || fc === 'up') ? C.g3 : C.g2;   // светящийся кончик
        else if (y === 1 && x === 1) c = C.g1;
        put(f, x, y, c);
      });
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

// Анимации крикуна: idle — пасть дышит светом, клыки чуть шевелятся; shriek — клыки раскрываются наружу, свечение вспухает, верх трясётся (как крик вардена F).
// Отдельно: node tools/agent.mjs "library/Мобы/Крикун вардена F.mob.json" --role animations --eval "..." — или вызов animate(editor).
export function animate(editor) {
  const S = 'smooth';
  const FANGS = [['fang_ne', 1, -1], ['fang_nw', -1, -1], ['fang_se', 1, 1], ['fang_sw', -1, 1]];
  // клыки раскрываются наружу на угол a (добавка к наклону), кончики загибаются внутрь на угол b
  const fangKeys = (pairs) => Object.fromEntries(FANGS.flatMap(([n, sx, sz]) => [
    [n, { rotation: pairs.map(([t, a, , e]) => [t, sz * a, 0, -sx * a, ...(e ? [e] : [])]) }],
    [n + '_tip', { rotation: pairs.map(([t, , b, e]) => [t, -sz * b, 0, sx * b, ...(e ? [e] : [])]) }],
  ]));
  editor.batch(() => {
    editor.addAnimation({ name: 'idle', length: 3, loop: 'loop', bones: {
      ...fangKeys([[0, 0, 0], [1.5, 3, 4, S], [3, 0, 0, S]]),
      core: { scale: [[0, 1, 1, 1], [1.5, 0.85, 1, 0.85, S], [3, 1, 1, 1, S]] },
    } });
    editor.addAnimation({ name: 'shriek', length: 2.2, loop: 'once', bones: {
      ...fangKeys([[0, 0, 0], [0.25, -8, 10, S], [0.45, 30, -20], [1.6, 26, -15], [1.75, 32, -22], [2.2, 0, 0, S]]),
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
