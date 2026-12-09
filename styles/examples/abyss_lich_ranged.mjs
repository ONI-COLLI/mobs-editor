// Лич Бездны — луч для дальней атаки soul_beam (модель; анимации — abyss_lich_anims.mjs).
// Луч soul_beam: яркий стержень 2×2 в полупрозрачной оболочке 4×4, длина 48 от пивота вперёд (−Z);
// анимация растягивает его масштабом по Z. В покое спрятан глубоко под знаком (y −30) и сжат анимациями до нуля.
// Остальные дальние атаки лич делает душами (запасные души — abyss_lich_souls.mjs).
// Призрачные клинки ghost_blade_1..4 из прошлой версии этот скрипт удаляет: пользователь решил, что лич стреляет душами.
// Запуск: node tools/agent.mjs "library/Мобы/Лич.mob.json" --role textures --run styles/examples/abyss_lich_ranged.mjs
// Повторный запуск перерисовывает кубы, кость не пересоздаёт.
export const BEAM = [0, -30, 0];

const G = { core: '#c8fbff', core2: '#8ff4fa', edge: '#9ff6fbc4', base: '#41b8e080', glint: '#c8fbffa0', dim: '#2f8fb066' };
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export default (editor) => editor.batch(() => {
  const cubeOf = (n) => { let r = null; (function w(l) { l.forEach((b) => { r = b.cubes.find((c) => c.name === n) || r; w(b.bones); }); })(editor.info().bones); return r; };
  const boneNames = new Set(); (function w(l) { l.forEach((b) => { boneNames.add(b.name); w(b.bones); }); })(editor.info().bones);
  for (const n of [...boneNames]) if (/^ghost_blade_\d+$/.test(n)) editor.removeBone(n);
  const paint = (name, fn) => { const k = cubeOf(name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) editor.setPixel(f.x + x, f.y + y, fn(face, x, y, f)); };
  const put = (bone, name, from, size, fn) => { if (cubeOf(name)) editor.removeCube(name); editor.addCube({ name, bone, from, size }); paint(name, fn); };
  const shell = (seed) => (face, x, y, f) => {
    const edge = x === 0 || x === f.w - 1 || y === 0 || y === f.h - 1, r = hash(x, y, seed + face.length);
    return edge ? G.edge : r < 0.15 ? G.glint : r > 0.85 ? G.dim : G.base;
  };

  const [bx, by, bz] = BEAM;
  if (!boneNames.has('soul_beam')) editor.addBone({ name: 'soul_beam', parent: 'root', origin: [bx, by, bz] });
  put('soul_beam', 'beam_core', [bx - 1, by - 1, bz - 48], [2, 2, 48], (face, x, y) => {
    const along = face === 'north' || face === 'south' ? y : x;           // вдоль луча — бегущие светлые кольца
    return along % 6 === 0 ? G.core2 : G.core;
  });
  put('soul_beam', 'beam_shell', [bx - 2, by - 2, bz - 48], [4, 4, 48], shell(41));
  return editor.info().warnings;
});
