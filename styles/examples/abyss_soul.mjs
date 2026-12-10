// Душа Бездны (abyss_soul) — отдельный моб: те же души, что кружат у Лича Бездны, но самостоятельные и крупнее
// (лич призывает их атакой soul_summon). Голова-шар с глазами и ртом, тело сужается книзу и уходит хвостом назад,
// по бокам — короткие призрачные лапы для удара. Как у душ лича: внутри непрозрачное яркое ядро, снаружи на 1 пиксель
// шире — полупрозрачная оболочка. Висит над землёй (низ хвоста — на высоте 3).
// Кости: root → body → head, arm_r, arm_l, tail1 → tail2. Анимации — abyss_soul_anims.mjs.
// Запуск: node tools/agent.mjs "library/Мобы/Душа Бездны.mob.json" --role textures --run styles/examples/abyss_soul.mjs
// (новый файл: добавьте --new zombie перед --run — модель всё равно собирается с нуля)
const CORE = { W: '#c8fbff', c: '#71eef4', e: '#41b8e0', B: '#0c2430' };
// лицо на передней грани ядра головы 8×8: светлая макушка, два тёмных глаза, открытый в вое рот
const FACE = [
  'WWWWWWWW',
  'cWccccWc',
  'cBBccBBc',
  'cBBccBBc',
  'cccccccc',
  'ccBBBBcc',
  'ccBBBBcc',
  'eccBBcce',
];
const SHELL = { edge: '#3fb4dc9c', base: '#41b8e066', glint: '#8ff4fa80', dim: '#2f8fb04d' };
const Y = 3;   // подъём над землёй
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export default (editor) => editor.batch(() => {
  editor.newModel({ texture: [128, 128], name: 'abyss_soul' });
  const cubeOf = (n) => { let r = null; (function w(l) { l.forEach((b) => { r = b.cubes.find((c) => c.name === n) || r; w(b.bones); }); })(editor.info().bones); return r; };
  const paint = (name, fn) => { const k = cubeOf(name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) editor.setPixel(f.x + x, f.y + y, fn(face, x, y, f)); };
  const shell = (seed, fade = 0) => (face, x, y, f) => {
    const edge = x === 0 || y === 0 || x === f.w - 1 || y === f.h - 1, r = hash(x, y, seed + face.length);
    if (fade >= 2) return r < 0.15 ? SHELL.base : SHELL.dim;
    if (edge) return fade ? SHELL.base : SHELL.edge;
    return r < 0.18 ? SHELL.glint : fade && r > 0.7 ? SHELL.dim : SHELL.base;
  };
  const core = (seed, face8 = false) => (face, x, y) => {
    if (face8 && face === 'north' && FACE[y]?.[x]) return CORE[FACE[y][x]];
    if (face === 'up') return hash(x, y, seed) < 0.2 ? CORE.c : CORE.W;
    if (face === 'down') return CORE.e;
    return y === 0 ? CORE.W : hash(x, y, seed) < 0.25 ? CORE.e : CORE.c;
  };
  const part = (bone, name, from, size, fn) => { editor.addCube({ name, bone, from: [from[0], from[1] + Y, from[2]], size }); paint(name, fn); };
  const B = (name, parent, origin) => editor.addBone({ name, parent, origin: [origin[0], origin[1] + Y, origin[2]] });

  B('root', null, [0, 0, 0]);
  B('body', 'root', [0, 10, 0]);
  B('head', 'body', [0, 14, 0]);
  B('arm_r', 'body', [3, 11, 0]);
  B('arm_l', 'body', [-3, 11, 0]);
  B('tail1', 'body', [0, 7, 0]);
  B('tail2', 'tail1', [0, 4, 1]);

  part('head', 'head_core', [-4, 14, -4], [8, 8, 8], core(11, true));
  part('head', 'head_shell', [-5, 13, -5], [10, 10, 10], shell(13));
  part('body', 'body_core', [-2, 8, -2], [4, 5, 4], core(17));
  part('body', 'body_shell', [-3, 7, -3], [6, 7, 6], shell(19));
  // лапы: тонкое ядро-кость и призрачная оболочка с «когтями» книзу
  for (const [s, n] of [[1, 'r'], [-1, 'l']]) {
    const x0 = s > 0 ? 3 : -5;
    part(`arm_${n}`, `arm_${n}_core`, [s > 0 ? 4 : -5, 6, -1], [1, 5, 1], core(23 + s));
    part(`arm_${n}`, `arm_${n}_shell`, [x0, 5, -2], [2, 7, 3], shell(29 + s, 1));
    part(`arm_${n}`, `arm_${n}_claw`, [s > 0 ? 4 : -5, 3, -2], [1, 2, 1], shell(31 + s, 2));
  }
  part('tail1', 'tail_core', [-1, 4, -1], [2, 3, 2], core(37));
  part('tail1', 'tail_shell', [-2, 3, -1], [4, 5, 4], shell(41, 1));
  part('tail2', 'tail2_shell', [-1, 0, 0], [2, 4, 2], shell(43, 1));
  part('tail2', 'tail_tip', [0, -2, 1], [1, 2, 1], shell(47, 2));
  return editor.info().warnings;
});
