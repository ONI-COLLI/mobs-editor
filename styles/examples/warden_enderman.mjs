// Скалк-эндермен (sculk_enderman). Основа — модель из плагина: кости, кубы и 17 анимаций не меняются.
// Текстура модели в плагине вдвое плотнее (2 пикселя на единицу), поэтому красим копию модели с обычной плотностью
// и переносим каждый пиксель блоком 2×2 — так эндермен выглядит в той же «пиксельности», что и остальные мобы.
// Запуск: node tools/agent.mjs "library/Мобы/Эндермен.mob.json" --role textures --run styles/examples/warden_enderman.mjs
import { paintEnderman, addEndermanKit, ENDER_KIT } from '../warden.mjs';
const SKIP = new RegExp(`hitbox|sensor|^(${ENDER_KIT.join('|')}|tendril_|rib_|back_spikes)`);
export default async (editor) => {
  const saved = editor.project(), info = editor.info(), bones = [], cubes = [];
  const walk = (list, parent) => list.forEach((b) => { bones.push({ name: b.name, parent, origin: b.origin, rotation: b.rotation }); b.cubes.forEach((c) => { if (!SKIP.test(c.name) && !c.size.includes(0)) cubes.push({ ...c, bone: b.name }); }); walk(b.bones, b.name); });
  walk(info.bones, undefined);
  // 1. копия с обычной плотностью
  editor.newModel({ texture: [128, 128], name: 'tmp' });
  for (const b of bones) editor.addBone(b);
  for (const c of cubes) editor.addCube({ name: c.name, bone: c.bone, from: c.from, size: c.size, origin: c.origin, rotation: c.rotation });
  editor.batch(() => paintEnderman(editor));
  const shot = cubes.map((c) => ({ name: c.name, faces: Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map((f) => [f, editor.getFace(c.name, f).rows])) }));
  // 2. возвращаем настоящую модель и переносим пиксели блоками
  await editor.loadProject(saved);
  editor.batch(() => {
    for (const s of shot) for (const [face, rows] of Object.entries(s.faces)) {
      const R = editor.faceRect(s.name, face), sx = R.w / rows[0].length, sy = R.h / rows.length;
      for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) editor.setPixel(R.x + x, R.y + y, rows[Math.floor(y / sy)][Math.floor(x / sx)]);
    }
    addEndermanKit(editor);
  });
  return editor.info().warnings;
};
