// Скалк-вредина (sculk_vex) на ванильной форме (VexModel, в редакторе — loadMob('vex')). Кости плагина (h_head, body, руки, крылья,
// пустая held_sword) и 5 анимаций остаются; их кубы заменяются ванильными. Ванильные крылья повёрнуты в покое (Y ±63°, X 27°, Z ∓27°) —
// они лежат в дочерних костях right_wing_shape / left_wing_shape, а кости крыльев плагина по-прежнему машут. Покраска и 2D-усики — paintVex.
// Запуск: node tools/agent.mjs "library/Мобы/Вредина.mob.json" --role textures --run styles/examples/warden_vex.mjs
import { paintVex } from '../warden.mjs';
const MAP = { head: 'h_head', body: 'body', right_arm: 'right_arm', left_arm: 'left_arm', right_wing: 'right_wing_shape', left_wing: 'left_wing_shape' };
export default async (editor) => {
  const saved = editor.project();
  const ok = await editor.loadMob('vex');
  if (!ok.vanillaTexture) throw new Error('Нет public/vanilla/vex.png — запустите tools/extract-vanilla.ps1');
  const face = editor.getFace('head', 'north').rows;                                // лицо ванильной вредины
  const vb = editor.info().bones.map((b) => ({ name: b.name, origin: b.origin, rotation: b.rotation, cubes: b.cubes }));
  await editor.loadProject(saved);
  editor.batch(() => {
    const cubes = [], bones = new Set(); const w = (l) => l.forEach((b) => { bones.add(b.name); b.cubes.forEach((c) => cubes.push(c.name)); w(b.bones); }); w(editor.info().bones);
    for (const n of cubes) editor.removeCube(n);
    for (const v of vb) {
      const bone = MAP[v.name];
      if (/wing/.test(v.name) && !bones.has(bone)) { editor.addBone({ name: bone, parent: v.name, origin: v.origin, rotation: v.rotation }); bones.add(bone); }
      for (const c of v.cubes) editor.addCube({ name: c.name, bone, from: c.from, size: c.size, origin: c.origin, rotation: c.rotation, inflate: c.inflate, uvScale: 2 });
    }
    paintVex(editor, { face });
  });
  return editor.info().warnings;
};
