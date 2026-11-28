// Скалк-разбойник (sculk_pillager), вариант «как Ловец». Основа — полная модель из плагина: кости (вместе с пустой held_crossbow)
// и 11 анимаций не меняются. Тело рисуется с нуля в стиле Ловца, лицо — с оригинала (paintPillagerRanger) на копии модели с обычной плотностью
// и переносится на текстуру плагина (плотность 2) блоками 2×2. Арбалет из модели убирается — оружие добавляет плагин, кость held_crossbow остаётся.
// Запуск — на оригинале из плагина (тело рисуется с нуля, но так арбалет точно в исходных цветах):
//   node tools/agent.mjs work/p.json --import-bb ...\sculk_pillager.bbmodel --run styles/examples/warden_pillager.mjs
import { paintPillagerRanger, addPillagerKit } from '../warden.mjs';
const BODY = ['body', 'head', 'nose', 'right_arm', 'left_arm', 'right_leg', 'left_leg'];
export default async (editor) => {
  editor.batch(() => { // арбалета в модели нет: оружие добавляет плагин; кость held_crossbow остаётся пустой (её двигают анимации)
    const item = []; const w = (l) => l.forEach((b) => { b.cubes.forEach((c) => { if (/^crossbow/.test(c.name)) item.push(c.name); }); w(b.bones); }); w(editor.info().bones);
    item.forEach((n) => editor.removeCube(n));
  });
  const face = editor.getFace('head', 'north').rows, nose = Object.fromEntries(['north', 'east', 'west', 'south', 'down'].map((f) => [f, editor.getFace('nose', f).rows])); // лицо оригинала
  const saved = editor.project(), cubes = [];
  const walk = (l) => l.forEach((b) => { b.cubes.forEach((c) => { if (BODY.includes(c.name)) cubes.push(c); }); walk(b.bones); }); walk(editor.info().bones);
  editor.newModel({ texture: [128, 128], name: 'tmp' });
  editor.addBone({ name: 'tmp' });
  for (const c of cubes) editor.addCube({ name: c.name, bone: 'tmp', from: c.from, size: c.size });
  editor.batch(() => paintPillagerRanger(editor, { face, nose }));
  const shot = cubes.map((c) => ({ name: c.name, faces: Object.fromEntries(Object.keys(c.faces).map((f) => [f, editor.getFace(c.name, f).rows])) }));
  await editor.loadProject(saved);
  editor.batch(() => {
    for (const s of shot) for (const [face, rows] of Object.entries(s.faces)) {
      const R = editor.faceRect(s.name, face), sx = R.w / rows[0].length, sy = R.h / rows.length;
      for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) editor.setPixel(R.x + x, R.y + y, rows[Math.floor(y / sy)][Math.floor(x / sx)]);
    }
    addPillagerKit(editor);
  });
  return editor.info().warnings;
};
