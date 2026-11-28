// Скалк-вызыватель (sculk_evoker) — как разбойник. Основа — полная модель из плагина: кости (вместе с пустыми ri_weapon / li_weapon),
// мантия поверх тела и 11 анимаций не меняются. Тело, мантия и капюшон рисуются с нуля в стиле разбойника, лицо — с оригинала
// (paintPillagerRanger с mantle и hood) на копии модели с обычной плотностью и переносятся на текстуру плагина (плотность 2) блоками 2×2.
// Запуск — на оригинале из плагина (лицо берётся с исходной текстуры):
//   node tools/agent.mjs work/e.json --import-bb ...sculk_evoker.bbmodel --run styles/examples/warden_evoker.mjs
import { paintPillagerRanger, addPillagerKit } from '../warden.mjs';
const BODY = ['body', 'mantle', 'head', 'nose', 'right_arm', 'left_arm', 'right_leg', 'left_leg'];
export default async (editor) => {
  const face = editor.getFace('head', 'north').rows, nose = Object.fromEntries(['north', 'east', 'west', 'south', 'down'].map((f) => [f, editor.getFace('nose', f).rows]));
  const saved = editor.project(), cubes = [];
  const walk = (l) => l.forEach((b) => { b.cubes.forEach((c) => { if (BODY.includes(c.name)) cubes.push(c); }); walk(b.bones); }); walk(editor.info().bones);
  editor.newModel({ texture: [128, 128], name: 'tmp' });
  editor.addBone({ name: 'tmp' });
  for (const c of cubes) editor.addCube({ name: c.name, bone: 'tmp', from: c.from, size: c.size });
  editor.batch(() => paintPillagerRanger(editor, { face, nose, mantle: 'mantle', hood: true, straps: 'none', faceBias: 0.25, seed: 59 }));
  const shot = cubes.map((c) => ({ name: c.name, faces: Object.fromEntries(Object.keys(c.faces).map((f) => [f, editor.getFace(c.name, f).rows])) }));
  await editor.loadProject(saved);
  editor.batch(() => {
    for (const s of shot) for (const [face, rows] of Object.entries(s.faces)) {
      const R = editor.faceRect(s.name, face), sx = R.w / rows[0].length, sy = R.h / rows.length;
      for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) editor.setPixel(R.x + x, R.y + y, rows[Math.floor(y / sy)][Math.floor(x / sx)]);
    }
    addPillagerKit(editor, { spikesCube: 'mantle', ribsCube: 'body' });
  });
  return editor.info().warnings;
};
