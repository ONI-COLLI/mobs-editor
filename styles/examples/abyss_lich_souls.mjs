// Души Лича Бездны: три голубые призрачные фигурки — две по бокам низко у знака (как на референсе пользователя), третья выше
// за левым плечом; ещё шесть запасных спрятаны под знаком, лич вызывает их атаками.
// Не руки, а души: голова-шар с глазами и ртом, тело сужается книзу и уходит хвостом назад.
// Устроены как слизень: внутри непрозрачное яркое ядро, снаружи на 1 пиксель шире — полупрозрачная оболочка.
// Каждая душа — своя кость (soul_r, soul_l) от root, пивот в центре головы: агент анимаций может их качать и кружить.
// Запуск поверх готового лича: node tools/agent.mjs "library/Мобы/Лич.mob.json" --role textures --run styles/examples/abyss_lich_souls.mjs
// Повторный запуск перерисовывает кубы душ, кости (и ключи анимаций на них) не трогает.
// Повторный запуск только для новых душ: ONLY=soul_x7,... в process.env — остальные не трогаются
const Y0 = 2;   // лич висит на 2 единицы над знаком
const CORE = { W: '#c8fbff', c: '#71eef4', e: '#41b8e0', B: '#0c2430' };
// ядро головы спереди 4×4: светлая макушка, два тёмных глаза, рот-провал
const FACE = ['cWWc', 'BccB', 'cBBc', 'eccc'];
// оболочка: голубая, полупрозрачная, края чуть плотнее — силуэт читается, ядро видно сквозь неё
const SHELL = { edge: '#3fb4dc9c', base: '#41b8e066', glint: '#8ff4fa80', dim: '#2f8fb04d' };

const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export default (editor) => editor.batch(() => {
  const all = [];
  (function w(l) { l.forEach((b) => { all.push(b); w(b.bones); }); })(editor.info().bones);
  const has = (n) => all.some((b) => b.name === n);
  const cubeOf = (n) => { let r = null; (function w(l) { l.forEach((b) => { r = b.cubes.find((c) => c.name === n) || r; w(b.bones); }); })(editor.info().bones); return r; };
  const paint = (name, fn) => {
    const k = cubeOf(name);   // свежие сведения: у нового куба своя развёртка
    for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) editor.setPixel(f.x + x, f.y + y, fn(face, x, y, f));
  };
  const shell = (seed, fade = 0) => (face, x, y, f) => {
    const edge = x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1, r = hash(x, y, seed + face.length);
    if (fade >= 2) return r < 0.15 ? SHELL.base : SHELL.dim;          // кончик хвоста — самый прозрачный
    if (edge) return fade ? SHELL.base : SHELL.edge;
    return r < 0.18 ? SHELL.glint : fade && r > 0.7 ? SHELL.dim : SHELL.base;
  };
  const core = (seed) => (face, x, y) => {
    if (face === 'north' && FACE[y]?.[x]) return CORE[FACE[y][x]];
    if (face === 'up') return CORE.W;
    if (face === 'down') return CORE.e;
    return y === 0 ? CORE.W : hash(x, y, seed) < 0.25 ? CORE.e : CORE.c;
  };

  // cx, cy, cz — центр низа ядра головы; lean — куда тянется хвост по X
  const only = (globalThis.process?.env?.ONLY || '').split(',').filter(Boolean);
  const soul = (name, [cx, cy, cz], lean, seed) => {
    if (only.length && !only.includes(name)) return;
    cy += Y0;
    if (!has(name)) editor.addBone({ name, parent: 'root', origin: [cx, cy + 2, cz] });
    const parts = [
      // [имя, from, size, краска]
      ['head_core', [cx - 2, cy, cz - 2], [4, 4, 4], core(seed)],
      ['head_shell', [cx - 3, cy - 1, cz - 3], [6, 6, 6], shell(seed)],
      ['body_core', [cx - 1, cy - 3, cz - 1], [2, 3, 2], core(seed + 1)],
      ['body_shell', [cx - 2, cy - 4, cz - 2], [4, 4, 4], shell(seed + 2)],
      ['tail_shell', [cx - 1 + lean, cy - 7, cz - 1 + 1], [2, 3, 2], shell(seed + 3, 1)],
      ['tail_tip', [cx + 2 * lean, cy - 9, cz + 1], [1, 2, 1], shell(seed + 4, 2)],
    ];
    for (const [part, from, size, fn] of parts) {
      const n = `${name}_${part}`;
      if (cubeOf(n)) editor.removeCube(n);
      editor.addCube({ name: n, bone: name, from, size });
      paint(n, fn);
    }
  };
  soul('soul_r', [15, 8, -2], 1, 71);     // правая сторона моба (+X), у меча
  soul('soul_l', [-14, 7, -1], -1, 83);   // левая сторона, чуть ниже (кончик хвоста — на полу, не под ним)
  soul('soul_b', [-11, 22, 6], -1, 97);   // третья — выше, за левым плечом
  // запасные души: в покое спрятаны под знаком (ниже земли) и сжаты анимациями до нуля;
  // лич вызывает их из знака в атаках (soul_summon, soul_vortex, soul_crash, soul_barrage)
  soul('soul_x1', [0, -12, -6], 1, 101);
  soul('soul_x2', [7, -12, 4], 1, 113);
  soul('soul_x3', [-7, -12, 4], -1, 127);
  // ещё три — только для залпа soul_volley (лич призывает шесть душ разом)
  soul('soul_x4', [12, -12, 0], 1, 131);
  soul('soul_x5', [-12, -12, 0], -1, 137);
  soul('soul_x6', [0, -12, 8], 1, 139);
  // ещё шесть — для вихря soul_vortex (кольцо растёт с 3 до 15 душ); в остальных анимациях спрятаны
  soul('soul_x7', [5, -12, -10], 1, 149);
  soul('soul_x8', [-5, -12, -10], -1, 151);
  soul('soul_x9', [10, -12, 8], 1, 157);
  soul('soul_x10', [-10, -12, 8], -1, 163);
  soul('soul_x11', [3, -12, 12], 1, 167);
  soul('soul_x12', [-3, -12, -14], -1, 173);
  return editor.info().warnings;
});
