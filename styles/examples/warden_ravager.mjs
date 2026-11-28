// Скалк-разоритель (sculk_ravager), вариант 4: настоящая ванильная форма (RavagerModel, в редакторе — loadMob('ravager')).
// Кости плагина (body, h_head, jaw, четыре ноги) и 9 анимаций остаются; их кубы заменяются ванильными. Пивоты ног, головы и челюсти
// переносятся в ванильные места (у ванильного разорителя ноги длиной 37 — качаться они должны от плеча). Повёрнутые части (тело 90°, рога 63°)
// лежат в дочерних костях body_shape и horn_right / horn_left. Покраска — рисунок ванильной текстуры, переведённый в скалк
// (paintRavagerFromVanilla), переносится с плотностью 2 (uvScale 2). Сверху 2D: гребень, отростки сенсора, усики.
// Запуск — на оригинале из плагина:  node tools/agent.mjs work/r.json --import-bb ...sculk_ravager.bbmodel --run styles/examples/warden_ravager.mjs
import { paintRavagerFromVanilla, addRavagerVanillaPlanes } from '../warden.mjs';
// ванильная часть → кость плагина; поворотные части получают свою дочернюю кость
const MAP = { neck: 'h_head', head: 'h_head', mouth: 'jaw', body: 'body_shape', right_horn: 'horn_right', left_horn: 'horn_left' };
export default async (editor) => {
  const saved = editor.project();
  const ok = await editor.loadMob('ravager');
  if (!ok.vanillaTexture) throw new Error('Нет public/vanilla/ravager.png — запустите tools/extract-vanilla.ps1');
  editor.batch(() => paintRavagerFromVanilla(editor));
  const vb = editor.info().bones.map((b) => ({ name: b.name, origin: b.origin, rotation: b.rotation, cubes: b.cubes.map((c) => ({ ...c, rows: Object.fromEntries(Object.keys(c.faces).map((f) => [f, editor.getFace(c.name, f).rows])) })) }));
  await editor.loadProject(saved);
  editor.batch(() => {
    const cubes = [], bones = new Set(); const w = (l) => l.forEach((b) => { bones.add(b.name); b.cubes.forEach((c) => cubes.push(c.name)); w(b.bones); }); w(editor.info().bones);
    for (const n of cubes) editor.removeCube(n);
    const findBone = (l, name) => { for (const b of l) { if (b.name === name) return b; const r = findBone(b.bones, name); if (r) return r; } return null; };
    const legX = (name) => findBone(editor.info().bones, name)?.origin[0];
    for (const v of vb) {
      let bone = MAP[v.name];
      if (/leg/.test(v.name)) { // нога плагина с той же стороны и того же конца тела
        const side = v.origin[0] > 0 ? 1 : -1, front = /front/.test(v.name);
        bone = ['right_front_leg', 'left_front_leg', 'right_back_leg', 'left_back_leg'].find((n) => /front/.test(n) === front && Math.sign(legX(n)) === side);
        editor.setBone(bone, { origin: v.origin });
      }
      if (v.name === 'neck') editor.setBone('h_head', { origin: v.origin });
      if (v.name === 'mouth') editor.setBone('jaw', { origin: v.origin });
      if (!bones.has(bone)) { editor.addBone({ name: bone, parent: v.name === 'body' ? 'body' : 'h_head', origin: v.origin, rotation: v.rotation }); bones.add(bone); }
      for (const c of v.cubes) {
        editor.addCube({ name: c.name, bone, from: c.from, size: c.size, origin: c.origin, rotation: c.rotation, inflate: c.name === 'mouth' ? 0.06 : c.inflate, uvScale: 2, color: null }); // пасть чуть больше головы: иначе её грани совпадают с гранями головы и мерцают
        for (const [face, rows] of Object.entries(c.rows)) { const R = editor.faceRect(c.name, face), sx = R.w / rows[0].length, sy = R.h / rows.length;
          for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) editor.setPixel(R.x + x, R.y + y, rows[Math.floor(y / sy)][Math.floor(x / sx)]); }
      }
    }
    addRavagerVanillaPlanes(editor);
  });
  return editor.info().warnings;
};
