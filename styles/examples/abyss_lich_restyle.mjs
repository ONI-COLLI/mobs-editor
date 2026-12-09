// Лич Бездны — свой облик, чтобы не повторять референс один в один.
// 1) Палитра: бежевое дерево маски, короны, брони и наручей → ржаво-багровый металл той же светлоты (пиксели на местах,
//    меняются только цвета; разрешение и узоры те же). Чёрная мантия, бирюзовое свечение и души не меняются.
// 2) Меч новой формы: клинок 3 px из тёмной стали со светящимся долом (руны группами), зубцы по обуху,
//    скошенное остриё; гарда — перекладина с опущенными «рогами» и камнем-глазом; рукоять с багровой обмоткой;
//    навершие — ромб со светящимся ядром. Кольцо с шипом и бежевый меандр убраны. Кость sword и её пивот не трогаем.
// Запуск поверх готового лича (после abyss_lich.mjs и abyss_lich_souls.mjs):
//   node tools/agent.mjs "library/Мобы/Лич.mob.json" --role textures --run styles/examples/abyss_lich_restyle.mjs
// Повторный запуск безопасен: цвета уже заменены, кубы меча пересоздаются.
const RECOLOR = {
  '#a08a68': '#a8644c', '#8b7658': '#8e4f3c', '#74624c': '#7a4434', '#6e5e49': '#723f31',
  '#635240': '#63362b', '#5f513f': '#5e3329', '#4c4133': '#482822',
};
const M = { L: '#a8644c', T: '#8e4f3c', t: '#723f31', u: '#5e3329', w: '#482822' };               // багровый металл
const OBS = ['#151a1e', '#2e373e', '#46525a', '#5d6b74', '#7d8d96'];                                // тёмная сталь клинка
const GLOW = { c: '#71eef4', e: '#41b8e0', W: '#c8fbff', r: '#3c8e9d' };
const WRAP = ['#1a1517', '#2a2224'];

const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export default (editor) => editor.batch(() => {
  /* ----- палитра: один проход по текстуре, без цепочек замен ----- */
  const [TW, TH] = editor.info().texture;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const p = editor.getPixel(x, y);                       // '#rrggbb' у непрозрачных, '#rrggbbaa' у полупрозрачных
    if (!p || p.length !== 7) continue;
    const to = RECOLOR[p.toLowerCase()];
    if (to) editor.setPixel(x, y, to);
  }

  /* ----- меч ----- */
  const cubeOf = (n) => { let r = null; (function w(l) { l.forEach((b) => { r = b.cubes.find((c) => c.name === n) || r; w(b.bones); }); })(editor.info().bones); return r; };
  const sword = (function find(l) { for (const b of l) { if (b.name === 'sword') return b; const r = find(b.bones); if (r) return r; } return null; })(editor.info().bones);
  for (const c of sword.cubes) editor.removeCube(c.name);
  const paint = (name, fn) => { const k = cubeOf(name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) editor.setPixel(f.x + x, f.y + y, fn(face, x, y, f)); };
  const add = (name, from, size, fn, extra = {}) => { editor.addCube({ name, bone: 'sword', from, size, ...extra }); paint(name, fn); };
  const flat = (face) => face === 'north' || face === 'south';
  const sideTone = (face) => (face === 'up' ? 1 : face === 'down' ? -1 : face === 'east' || face === 'west' ? -1 : 0);
  const metal = (face, x, y) => [M.w, M.u, M.t, M.T, M.L][Math.max(0, Math.min(4, 3 + sideTone(face) - (hash(x, y, 5) < 0.25 ? 1 : 0)))];

  // клинок: края светлее, посередине дол — тёмная канавка, в ней руны светятся через пиксель (узор неровный)
  const RUNE = [0, 1, 2, 0, 0, 0, 1, 0, 1, 0, 0, 0, 2, 1, 0, 0, 0, 1, 0];   // 0 — тёмный дол, 1 — бирюза, 2 — яркая; группы с разрывами
  add('blade', [8, 4, -3], [3, 19, 1], (face, x, y, f) => {
    if (!flat(face)) return face === 'up' || face === 'down' ? OBS[2] : OBS[3];
    if (x === 1) { const r = RUNE[(f.h - 1 - y) % RUNE.length]; return r === 2 ? GLOW.W : r === 1 ? GLOW.c : OBS[0]; }
    const edge = (face === 'north') === (x === 0);               // у north слева +X — обух с зубцами, тот край темнее
    return edge ? OBS[2] : OBS[4];
  });
  // зубцы по обуху (+X): три выступа 1×1 с шагом 4
  for (const [i, y] of [[1, 9], [2, 13], [3, 17]]) add('blade_tooth' + i, [11, y, -3], [1, 1, 1], (face) => (face === 'up' ? OBS[4] : OBS[3]));
  // скошенное остриё: сужается к −X (лезвие), обух уходит наискосок
  add('blade_tip2', [8, 2, -3], [2, 2, 1], (face, x) => (flat(face) ? (x === (face === 'north' ? 1 : 0) ? OBS[4] : OBS[2]) : OBS[3]));
  add('blade_tip1', [8, 0, -3], [1, 2, 1], () => OBS[4]);

  // гарда: перекладина 9 px, концы — «рога» вниз; над ней обойма с камнем-глазом
  add('guard_bar', [5, 23, -3.5], [9, 1, 2], (face, x, y) => (face === 'up' ? M.L : face === 'down' ? M.w : x === 0 || x === 8 ? M.u : metal(face, x, y)));
  add('guard_horn_r', [13, 20, -3.5], [1, 3, 2], (face, x, y, f) => (y === f.h - 1 && face !== 'up' ? M.L : metal(face, x, y)));
  add('guard_horn_l', [5, 20, -3.5], [1, 3, 2], (face, x, y, f) => (y === f.h - 1 && face !== 'up' ? M.L : metal(face, x, y)));
  add('guard_collar', [7.5, 24, -3], [4, 1, 1], (face, x, y) => metal(face, x, y));
  add('guard_eye', [8.5, 24, -3.5], [2, 2, 2], (face, x, y) => (face === 'north' || face === 'south' ? (x === 0 && y === 0 ? GLOW.W : GLOW.c) : face === 'up' ? GLOW.c : GLOW.e));
  // рукоять: тёмная обмотка с багровыми кольцами через 2
  add('grip', [8.5, 26, -3], [2, 6, 1], (face, x, y) => (y % 3 === 0 ? M.t : WRAP[(x + y) % 2]));
  // навершие: ромб (квадрат под 45°) с бирюзовым ядром
  add('pommel', [8, 32.5, -3], [3, 3, 1], (face, x, y) => (flat(face) && x === 1 && y === 1 ? GLOW.c : face === 'up' || face === 'down' ? M.T : metal(face, x, y)),
    { rotation: [0, 0, 45], origin: [9.5, 34, -2.5] });
  return editor.info().warnings;
});
