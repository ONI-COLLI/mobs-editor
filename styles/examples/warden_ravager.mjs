// Скалк-разоритель (sculk_ravager), вариант 3: ванильная форма из плагина + 2D-элементы. Кости, пивоты, исходные кубы и 9 анимаций не меняются.
// Покраска (paintRavagerVanilla) и плоскости (ravagerPlanes: гребень, отростки сенсора, усики) делаются на копии модели с обычной плотностью
// и переносятся в модель плагина с плотностью 2 (uvScale 2) блоками 2×2. Прежние детали варианта 2 удаляются.
import { ravagerPlanes, paintRavagerVanilla, RAVAGER_ORIG } from '../warden.mjs';
// Запуск — на ОРИГИНАЛЕ из плагина (в варианте 2 файл библиотеки менял форму рогов):
//   node tools/agent.mjs work/r.json --import-bb ...sculk_ravager.bbmodel --run styles/examples/warden_ravager.mjs
export default async (editor) => {
  const info = editor.info(), bones = [];
  const walk = (l, parent) => l.forEach((b) => { bones.push({ name: b.name, parent, cubes: b.cubes.filter((c) => RAVAGER_ORIG.includes(c.name)) }); walk(b.bones, b.name); }); walk(info.bones);
  const saved = editor.project();
  // 1. копия: те же кости (без поворотов), исходные кубы, затем форма и покраска
  editor.newModel({ texture: [256, 256], name: 'tmp' });
  for (const b of bones) editor.addBone({ name: b.name, parent: b.parent });
  for (const b of bones) for (const c of b.cubes) editor.addCube({ name: c.name, bone: b.name, from: c.from, size: c.size, origin: c.origin, rotation: c.rotation });
  editor.batch(() => { ravagerPlanes(editor); paintRavagerVanilla(editor); });
  const shot = []; const w2 = (l) => l.forEach((b) => { b.cubes.forEach((c) => shot.push({ ...c, bone: b.name, rows: Object.fromEntries(Object.keys(c.faces).map((f) => [f, editor.getFace(c.name, f).rows])) })); w2(b.bones); }); w2(editor.info().bones);
  // 2. модель плагина: убрать прежние детали, перенести форму и пиксели
  await editor.loadProject(saved);
  editor.batch(() => {
    const now = []; const w3 = (l) => l.forEach((b) => { b.cubes.forEach((c) => now.push(c.name)); w3(b.bones); }); w3(editor.info().bones);
    for (const n of now) if (!RAVAGER_ORIG.includes(n)) editor.removeCube(n);
    for (const s of shot) {
      if (RAVAGER_ORIG.includes(s.name)) { /* исходный куб: форма и развёртка плагина не трогаются, пиксели ложатся в его же грани */ }
      else editor.addCube({ name: s.name, bone: s.bone, from: s.from, size: s.size, origin: s.origin, rotation: s.rotation, uvScale: 2, color: null });
      for (const [face, rows] of Object.entries(s.rows)) {
        const R = editor.faceRect(s.name, face); if (!R.w || !rows.length) continue; const sx = R.w / rows[0].length, sy = R.h / rows.length;
        for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) editor.setPixel(R.x + x, R.y + y, rows[Math.floor(y / sy)][Math.floor(x / sx)]);
      }
    }
  });
  return editor.info().warnings;
};
