// Лич Бездны — снаряды для дальних атак (модель; анимации — abyss_lich_anims.mjs).
// • Четыре призрачных клинка ghost_blade_1..4: полупрозрачные голубые мечи с ярким непрозрачным стержнем внутри
//   (как души — ядро и оболочка). Пивот — центр клинка, остриё вниз, как у меча лича. Атака ghost_blades.
// • Луч soul_beam: яркий стержень 2×2 в полупрозрачной оболочке 4×4, длина 48 от пивота вперёд (−Z);
//   анимация растягивает его масштабом по Z. Атака soul_beam.
// В покое всё спрятано глубоко под знаком (y −30) и сжато анимациями до нуля — видно только в атаках.
// Запуск: node tools/agent.mjs "library/Мобы/Лич.mob.json" --role textures --run styles/examples/abyss_lich_ranged.mjs
// Повторный запуск перерисовывает кубы, кости не пересоздаёт.
export const GHOST_BLADES = [[-9, -30, 0], [-3, -30, 0], [3, -30, 0], [9, -30, 0]];   // пивоты (мир)
export const BEAM = [0, -30, 0];

const G = { core: '#c8fbff', core2: '#8ff4fa', edge: '#9ff6fbc4', base: '#41b8e080', glint: '#c8fbffa0', dim: '#2f8fb066' };
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export default (editor) => editor.batch(() => {
  const cubeOf = (n) => { let r = null; (function w(l) { l.forEach((b) => { r = b.cubes.find((c) => c.name === n) || r; w(b.bones); }); })(editor.info().bones); return r; };
  const boneNames = new Set(); (function w(l) { l.forEach((b) => { boneNames.add(b.name); w(b.bones); }); })(editor.info().bones);
  const paint = (name, fn) => { const k = cubeOf(name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) editor.setPixel(f.x + x, f.y + y, fn(face, x, y, f)); };
  const put = (bone, name, from, size, fn) => { if (cubeOf(name)) editor.removeCube(name); editor.addCube({ name, bone, from, size }); paint(name, fn); };
  const shell = (seed) => (face, x, y, f) => {
    const edge = x === 0 || x === f.w - 1 || y === 0 || y === f.h - 1, r = hash(x, y, seed + face.length);
    return edge ? G.edge : r < 0.15 ? G.glint : r > 0.85 ? G.dim : G.base;
  };
  const core = (face, x, y) => ((y + x) % 4 === 0 ? G.core2 : G.core);

  GHOST_BLADES.forEach(([px, py, pz], k) => {
    const bone = `ghost_blade_${k + 1}`, n = (s) => `${bone}_${s}`, at = (dx, dy, dz) => [px + dx, py + dy, pz + dz];
    if (!boneNames.has(bone)) editor.addBone({ name: bone, parent: 'root', origin: [px, py, pz] });
    put(bone, n('core'), at(-0.5, -8, -0.5), [1, 14, 1], core);          // яркий стержень внутри клинка
    put(bone, n('blade'), at(-1.5, -7, -1), [3, 13, 2], shell(11 + k));
    put(bone, n('tip2'), at(-1, -9, -1), [2, 2, 2], shell(21 + k));
    put(bone, n('tip1'), at(-0.5, -10, -1), [1, 1, 2], () => G.edge);
    put(bone, n('guard'), at(-3, 6, -1.5), [6, 1, 3], shell(31 + k));
    put(bone, n('grip'), at(-0.5, 7, -0.5), [1, 3, 1], () => G.edge);
    put(bone, n('pommel'), at(-1, 10, -1), [2, 1, 2], (face) => (face === 'up' ? G.core : G.edge));
  });

  const [bx, by, bz] = BEAM;
  if (!boneNames.has('soul_beam')) editor.addBone({ name: 'soul_beam', parent: 'root', origin: [bx, by, bz] });
  put('soul_beam', 'beam_core', [bx - 1, by - 1, bz - 48], [2, 2, 48], (face, x, y, f) => {
    const along = face === 'north' || face === 'south' ? y : x;           // вдоль луча — бегущие светлые кольца
    return along % 6 === 0 ? G.core2 : G.core;
  });
  put('soul_beam', 'beam_shell', [bx - 2, by - 2, bz - 48], [4, 4, 48], shell(41));
  return editor.info().warnings;
});
