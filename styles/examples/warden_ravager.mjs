// Скалк-разоритель (sculk_ravager), вариант 2. Основа — модель из плагина: кости (body, h_head, jaw, четыре ноги), их пивоты и 9 анимаций не меняются.
// Форма (ravagerShape) и покраска (paintRavager2) делаются на копии модели с обычной плотностью: горб, грудь, бока, надбровный нарост,
// изогнутые рога из сегментов, клыки, копыта, шипы, гребень, отростки. Затем всё переносится в модель плагина с плотностью 2 (uvScale 2) блоками 2×2.
// Запуск: node tools/agent.mjs "library/Мобы/Разоритель.mob.json" --role textures --run styles/examples/warden_ravager.mjs
import { ravagerShape, paintRavager2, RAVAGER_ORIG } from '../warden.mjs';
export default async (editor) => {
  const info = editor.info(), bones = [];
  const walk = (l, parent) => l.forEach((b) => { bones.push({ name: b.name, parent, cubes: b.cubes.filter((c) => RAVAGER_ORIG.includes(c.name)) }); walk(b.bones, b.name); }); walk(info.bones);
  const saved = editor.project();
  // 1. копия: те же кости (без поворотов), исходные кубы, затем форма и покраска
  editor.newModel({ texture: [256, 256], name: 'tmp' });
  for (const b of bones) editor.addBone({ name: b.name, parent: b.parent });
  for (const b of bones) for (const c of b.cubes) editor.addCube({ name: c.name, bone: b.name, from: c.from, size: c.size, origin: c.origin, rotation: c.rotation });
  editor.batch(() => { ravagerShape(editor); paintRavager2(editor); });
  const shot = []; const w2 = (l) => l.forEach((b) => { b.cubes.forEach((c) => shot.push({ ...c, bone: b.name, rows: Object.fromEntries(Object.keys(c.faces).map((f) => [f, editor.getFace(c.name, f).rows])) })); w2(b.bones); }); w2(editor.info().bones);
  // 2. модель плагина: убрать прежние детали, перенести форму и пиксели
  await editor.loadProject(saved);
  editor.batch(() => {
    const now = []; const w3 = (l) => l.forEach((b) => { b.cubes.forEach((c) => now.push(c.name)); w3(b.bones); }); w3(editor.info().bones);
    for (const n of now) if (!RAVAGER_ORIG.includes(n)) editor.removeCube(n);
    for (const s of shot) {
      if (RAVAGER_ORIG.includes(s.name)) editor.setCube(s.name, { from: s.from, size: s.size, origin: s.origin, rotation: s.rotation, uvScale: 2, reallocUV: /horn/.test(s.name) });
      else editor.addCube({ name: s.name, bone: s.bone, from: s.from, size: s.size, origin: s.origin, rotation: s.rotation, uvScale: 2, color: null });
      for (const [face, rows] of Object.entries(s.rows)) {
        const R = editor.faceRect(s.name, face); if (!R.w || !rows.length) continue; const sx = R.w / rows[0].length, sy = R.h / rows.length;
        for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) editor.setPixel(R.x + x, R.y + y, rows[Math.floor(y / sy)][Math.floor(x / sx)]);
      }
    }
  });
  return editor.info().warnings;
};
