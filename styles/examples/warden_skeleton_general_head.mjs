// Запуск: node tools/agent.mjs "library/Мобы/Скелет-генерал.mob.json" --role animations --run styles/examples/warden_skeleton_general_head.mjs
// Генерал: плавная голова. idle и walk — плавные повороты вместо рывков (step), death — кувырок без перескока поворота через 180°.
export default (editor) => editor.batch(() => {
  const anims = Object.fromEntries(editor.info().animations.map((a) => [a.name, a]));
  const retrack = (anim, bone, ch, keys) => {                    // заменить дорожку целиком
    for (const k of anims[anim].bones[bone][ch]) editor.removeKey(anim, bone, ch, k[0]);
    for (const [t, x, y, z, e] of keys) editor.setKey(anim, bone, ch, t, [x, y, z], e || 'smooth');
  };
  // idle 2.4 с: смотрит вперёд → плавно в сторону → в другую → обратно
  retrack('idle', 'hi_head', 'rotation', [[0, -6, 0, 0], [0.5, -6, 0, 0], [0.95, -6, 16, 6], [1.25, -6, 16, 6], [1.7, -2, -6, 0], [1.95, -2, -6, 0], [2.4, -6, 0, 0]]);
  // walk 1.2 с: мягкое покачивание в такт шагам
  retrack('walk', 'hi_head', 'rotation', [[0, 0, 8, -3], [0.6, 3, -8, 3], [1.2, 0, 8, -3]]);
  // death: голова заваливается набок и вперёд одним непрерывным движением
  retrack('death', 'hi_head', 'rotation', [[0, 0, 0, 0], [0.55, 0, 0, 0], [0.8, 25, 20, 35], [1.05, 60, 30, 80], [1.3, 80, 25, 105], [1.45, 76, 24, 100], [2, 76, 24, 100]]);
  // усики у головы в idle — тоже плавно
  for (const b of ['tendril_right_bone', 'tendril_left_bone']) {
    const tr = anims.idle.bones[b]; if (!tr) continue;
    for (const [ch, ks] of Object.entries(tr)) for (const k of ks) if (k[4] === 'step') editor.setKey('idle', b, ch, k[0], k.slice(1, 4), 'smooth');
  }
  return 'ok';
});
