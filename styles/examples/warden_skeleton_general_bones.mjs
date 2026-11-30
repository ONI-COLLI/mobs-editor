// Скалк-скелет-генерал: отдельные кости для анимаций (агент 2) — плащ, знамя (и его полотнище), плюмаж.
// Кость плаща потом переименована в mantle: имя с префиксом cape BetterModel считает плащом игрока и не рисует.
// Запускать после warden_skeleton_general.mjs: node tools/agent.mjs "library/Мобы/Скелет-генерал.mob.json" --role textures --run styles/examples/warden_skeleton_general_bones.mjs
// Отдельные кости для деталей генерала, чтобы агент 2 мог их анимировать: плащ, знамя, плюмаж.
export default (editor) => editor.batch(() => {
  const find = (l, n) => { for (const b of l) { if (b.name === n) return b; const r = find(b.bones, n); if (r) return r; } return null; };
  const cubeOf = (n) => { let r = null; (function w(l) { l.forEach((b) => { const c = b.cubes.find((x) => x.name === n); if (c) r = c; w(b.bones); }); })(editor.info().bones); return r; };
  const mk = (name, parent, origin, cubes) => {
    if (!find(editor.info().bones, name)) editor.addBone({ name, parent, origin });
    for (const c of cubes) editor.setCube(c, { bone: name });
  };
  const body = cubeOf('body'), top = body.from[1] + body.size[1], back = body.from[2] + body.size[2];
  mk('mantle', 'body', [0, top, back + 0.5], ['cape']);                                   // плащ: вращается от плеч
  const arm = cubeOf('right_arm'), hand = [arm.from[0] + arm.size[0] / 2, arm.from[1] + 1, arm.from[2] + arm.size[2] / 2 - 2.5];
  mk('banner_bone', 'right_arm', hand, ['banner_pole', 'banner_bar', 'banner_tip']);         // знамя целиком: вращается в кисти
  const bar = cubeOf('banner_bar');
  mk('banner_cloth', 'banner_bone', [bar.from[0] + 1, bar.from[1], bar.from[2] + 0.5], ['banner']); // полотнище: колышется от перекладины
  const crest = cubeOf('helmet_crest');
  mk('plume_bone', 'hi_head', [0, crest.from[1] + 1, crest.from[2] + crest.size[2] / 2], ['plume', 'plume_l', 'plume_r']);
  const out = []; (function w(l, d) { l.forEach((b) => { if (/mantle|banner|plume_bone/.test(b.name)) out.push(`${b.name} @${b.origin.map((v) => +v.toFixed(2))} [${b.cubes.map((c) => c.name).join(', ')}]`); w(b.bones, d + 1); }); })(editor.info().bones, 0);
  return out;
});
