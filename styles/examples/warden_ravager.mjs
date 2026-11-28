// Скалк-разоритель (sculk_ravager). Основа — модель из плагина: кости (body, h_head, jaw, четыре ноги) и 9 анимаций не меняются.
// Все кубы рисуются с нуля в стиле вардена (paintRavager) на копии модели с обычной плотностью и переносятся на текстуру плагина
// (плотность 2) блоками 2×2; сверху — гребень и отростки сенсора (addRavagerKit).
// Запуск — на оригинале или на уже переделанном файле (рисунок с нуля, исходные цвета не нужны):
//   node tools/agent.mjs "library/Мобы/Разоритель.mob.json" --role textures --run styles/examples/warden_ravager.mjs
import { paintRavager, addRavagerKit, RAVAGER_KIT } from '../warden.mjs';
export default async (editor) => {
  const skip = new RegExp(`^(${RAVAGER_KIT.join('|')}|back_spikes)$`);
  const saved = editor.project(), cubes = [];
  const walk = (l) => l.forEach((b) => { b.cubes.forEach((c) => { if (!skip.test(c.name) && !c.size.includes(0)) cubes.push(c); }); walk(b.bones); }); walk(editor.info().bones);
  editor.newModel({ texture: [256, 256], name: 'tmp' });
  editor.addBone({ name: 'tmp' });
  for (const c of cubes) editor.addCube({ name: c.name, bone: 'tmp', from: c.from, size: c.size });
  editor.batch(() => paintRavager(editor));
  const shot = cubes.map((c) => ({ name: c.name, faces: Object.fromEntries(Object.keys(c.faces).map((f) => [f, editor.getFace(c.name, f).rows])) }));
  await editor.loadProject(saved);
  editor.batch(() => {
    for (const s of shot) for (const [face, rows] of Object.entries(s.faces)) {
      const R = editor.faceRect(s.name, face), sx = R.w / rows[0].length, sy = R.h / rows.length;
      for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) editor.setPixel(R.x + x, R.y + y, rows[Math.floor(y / sy)][Math.floor(x / sx)]);
    }
    addRavagerKit(editor);
  });
  return editor.info().warnings;
};
