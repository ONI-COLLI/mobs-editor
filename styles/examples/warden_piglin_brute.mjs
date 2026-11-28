// Скалк-пиглин-громила (sculk_piglin_brute). В плагине модель была только из двух отростков на голове (h_head) —
// здесь к ней добавляется полное тело ванильного громилы: голова с пятачком и клыками, уши, тело, руки, ноги и одежда-оверлей.
// Кость h_head, отростки, хитбокс и 7 анимаций плагина остаются как были; новые кости: body, руки, ноги (в корне), уши (в h_head).
// Текстура: ванильная (из клиента, public/vanilla) перекрашивается в скалк на копии модели и переносится на новые кубы.
// Запуск: node tools/agent.mjs "library/Мобы/Пиглин-громила.mob.json" --role textures --run styles/examples/warden_piglin_brute.mjs
import { paintPiglinBrute, addPiglinBruteKit, PIGLIN_KIT } from '../warden.mjs';
export default async (editor) => {
  const saved = editor.project();
  // 1. ванильный громила на копии: геометрия и перекраска
  const ok = await editor.loadMob('piglin_brute');
  if (!ok.vanillaTexture) throw new Error('Нет public/vanilla/piglin_brute.png — запустите tools/extract-vanilla.ps1');
  editor.batch(() => paintPiglinBrute(editor));
  const bones = editor.info().bones.map((b) => ({ name: b.name, origin: b.origin, rotation: b.rotation, cubes: b.cubes.map((c) => ({ ...c, rows: Object.fromEntries(Object.keys(c.faces).map((f) => [f, editor.getFace(c.name, f).rows])) })) }));
  // 2. модель из плагина + тело
  await editor.loadProject(saved);
  const have = () => { const b = new Set(), c = new Set(); const w = (l) => l.forEach((x) => { b.add(x.name); x.cubes.forEach((k) => c.add(k.name)); w(x.bones); }); w(editor.info().bones); return { b, c }; };
  editor.batch(() => {
    for (const n of PIGLIN_KIT) if (have().c.has(n)) editor.removeCube(n);
    for (const vb of bones) {
      const name = vb.name === 'head' ? 'h_head' : vb.name, parent = /ear/.test(vb.name) ? 'h_head' : undefined;
      if (!have().b.has(name)) editor.addBone({ name, parent, origin: vb.origin, rotation: vb.rotation });
      for (const c of vb.cubes) {
        if (have().c.has(c.name)) editor.removeCube(c.name);
        editor.addCube({ name: c.name, bone: name, from: c.from, size: c.size, origin: c.origin, rotation: c.rotation, inflate: c.inflate, color: null });
        for (const [face, rows] of Object.entries(c.rows)) { const R = editor.faceRect(c.name, face); rows.forEach((row, y) => row.forEach((v, x) => editor.setPixel(R.x + x, R.y + y, v))); }
      }
    }
    addPiglinBruteKit(editor);
  });
  return editor.info().warnings;
};
