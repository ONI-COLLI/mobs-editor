// Анимации для скалк-вредины (векс: крылья-перепонки, меч в правой руке, хвост, усики на голове).
// MoggersAbyss (SculkRaiders, роль VEX, 1 тик = 1 шаг): fly — всё время, пока летит к игроку;
// attack — укол на 6-м тике (0.3 с), конец на 12-м (0.6 с), затем на пару тиков idle и снова fly. hurt и death — общие.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/vex.mjs
//
// Риг уже есть: root → h_head, body (хвост качается от шеи), руки, крылья (right_* на −X, left_* на +X).
// Крыло: Y раскрывает и складывает (right_wing наружу Y−, left_wing наружу Y+), Z поднимает и опускает.
// right_arm держит меч (held_sword; оружие крепит плагин), X+ выносит его вперёд.

export default async (editor) => {
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const info = editor.info();
  const names = new Set(info.bones.flatMap(all).map((b) => b.name));
  const cubes = new Set(info.bones.flatMap(all).flatMap((b) => (b.cubes || []).map((c) => c.name)));
  const H = names.has('h_head') ? 'h_head' : 'hi_head';
  editor.batch(() => {
    for (const [side, x] of [['right', 2.5], ['left', -2.5]]) {
      const cube = `tendril_${side}`, bone = `tendril_${side}_bone`;
      if (!cubes.has(cube)) continue;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: H, origin: [x, 8.5, 0] });
      editor.setCube(cube, { bone });
    }
  });

  const ALL = ['fly', 'idle', 'attack', 'hurt', 'death'];
  for (const a of ALL) if (editor.listAnimations().some((x) => (x.name ?? x) === a)) editor.removeAnimation(a);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const T = (px, nx) => ({ tendril_right_bone: px, tendril_left_bone: nx }); // tendril_right на +X
  const loop = (len, a, b) => ({ rotation: [[0, ...a], [len / 2, ...b, 'smooth'], [len, ...a, 'smooth']] });
  // взмах: крылья вместе раскрываются (наружу) и складываются, зеркально
  const flap = (len, open, closed, lift) => ({
    right_wing: { rotation: [[0, 0, -open, -lift], [len / 2, 0, -closed, lift, 'smooth'], [len, 0, -open, -lift, 'smooth']] },
    left_wing: { rotation: [[0, 0, open, lift], [len / 2, 0, closed, -lift, 'smooth'], [len, 0, open, lift, 'smooth']] },
  });

  // --- fly (петля 0.3 с): быстрые взмахи, тело чуть наклонено вперёд, хвост виляет, меч наготове ---
  add('fly', 0.3, 'loop', {
    ...flap(0.3, 30, -10, 12),
    root: { position: [[0, 0, 0, 0], [0.15, 0, 0.6, 0, 'smooth'], [0.3, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -14, 8, 0], [0.15, -14, -8, 0, 'smooth'], [0.3, -14, 8, 0, 'smooth']] },
    [H]: { rotation: [[0, -6, 0, 0], [0.15, -4, 0, 0, 'smooth'], [0.3, -6, 0, 0, 'smooth']] },
    right_arm: loop(0.3, [30, 0, 0], [34, 0, 0]),
    left_arm: loop(0.3, [-20, 0, 10], [-26, 0, 12]),
    ...T(loop(0.3, [20, 0, 6], [26, 0, 2]), loop(0.3, [20, 0, -6], [26, 0, -2])),
  });

  // --- idle (петля 0.6 с): зависает на месте, медленные взмахи, хвост закручивается, разглядывает добычу ---
  add('idle', 0.6, 'loop', {
    ...flap(0.6, 26, -4, 8),
    root: { position: [[0, 0, 0, 0], [0.3, 0, 0.8, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -4, 12, 0], [0.3, -4, -12, 0, 'smooth'], [0.6, -4, 12, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, -6], [0.3, 0, 0, 6, 'smooth'], [0.6, 0, 0, -6, 'smooth']] },
    right_arm: loop(0.6, [10, 0, 0], [16, 0, 0]),
    left_arm: loop(0.6, [0, 0, 8], [6, 0, 10]),
    ...T(loop(0.6, [0, 0, 8], [0, 0, 16]), loop(0.6, [0, 0, -8], [0, 0, -16])),
  });

  // --- attack (0.6 с): замах мечом назад, выпад с уколом на 0.3 с, отлёт назад ---
  add('attack', 0.6, 'once', {
    root: { position: [[0, 0, 0, 0], [0.15, 0, 0.6, 1.2, 'smooth'], [0.3, 0, -0.4, -3], [0.6, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -14, 0, 0], [0.15, 6, 10, 0, 'smooth'], [0.3, -30, -6, 0], [0.6, -14, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, -6, 0, 0], [0.15, 6, 8, 0, 'smooth'], [0.3, -12, -4, 0], [0.6, -6, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 30, 0, 0], [0.15, -40, 0, -20, 'smooth'], [0.3, 95, 0, 4], [0.42, 88, 0, 4, 'smooth'], [0.6, 30, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, -20, 0, 10], [0.15, 30, 0, 20, 'smooth'], [0.3, -40, 0, 16], [0.6, -20, 0, 10, 'smooth']] },
    // крылья распахнуты на замахе и бьют назад на выпаде
    right_wing: { rotation: [[0, 0, -30, -12], [0.15, 0, -44, -20, 'smooth'], [0.3, 0, 6, 18], [0.6, 0, -30, -12, 'smooth']] },
    left_wing: { rotation: [[0, 0, 30, 12], [0.15, 0, 44, 20, 'smooth'], [0.3, 0, -6, -18], [0.6, 0, 30, 12, 'smooth']] },
    ...T({ rotation: [[0, 20, 0, 6], [0.15, 0, 0, 20, 'smooth'], [0.3, 40, 0, 0], [0.6, 20, 0, 6, 'smooth']] },
      { rotation: [[0, 20, 0, -6], [0.15, 0, 0, -20, 'smooth'], [0.3, 40, 0, 0], [0.6, 20, 0, -6, 'smooth']] }),
  });

  // --- hurt: отбрасывает назад, крылья складываются ---
  add('hurt', 0.3, 'once', {
    root: { position: [[0, 0, 0, 0], [0.06, 0, 0.4, 1.6], [0.3, 0, 0, 0, 'smooth']], rotation: [[0, 0, 0, 0], [0.06, 18, 0, 8], [0.3, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.06, 14, 10, 0], [0.3, 0, 0, 0, 'smooth']] },
    right_wing: { rotation: [[0, 0, 0, 0], [0.06, 0, 20, 10], [0.3, 0, 0, 0, 'smooth']] },
    left_wing: { rotation: [[0, 0, 0, 0], [0.06, 0, -20, -10], [0.3, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [0.06, 0, 0, -24], [0.3, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.06, 0, 0, 24], [0.3, 0, 0, 0, 'smooth']] }),
  });

  // --- death: крылья обвисают, вредина кувыркается вниз и ложится на бок ---
  add('death', 1.0, 'hold', {
    root: {
      rotation: [[0, 0, 0, 0], [0.3, 20, 90, 30, 'smooth'], [0.7, 0, 200, -80, 'smooth'], [0.85, 0, 180, -90, 'smooth'], [0.92, 0, 180, -84], [1.0, 0, 180, -90, 'smooth']],
      // лёжа на боку голова выступает на 2.5 px в сторону — поднимаем модель
      position: [[0, 0, 0, 0], [0.3, 0, 1, 0, 'smooth'], [0.85, 0, 2.5, 0, 'smooth'], [1.0, 0, 2.5, 0]],
    },
    body: { rotation: [[0, 0, 0, 0], [1.0, 20, 0, 10, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [1.0, 16, 0, -10, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.5, -30, 0, -20, 'smooth'], [1.0, -10, 0, -30, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.5, -30, 0, 20, 'smooth'], [1.0, -10, 0, 30, 'smooth']] },
    right_wing: { rotation: [[0, 0, 0, 0], [0.3, 0, -40, -20, 'smooth'], [1.0, 0, 10, 30, 'smooth']] },
    left_wing: { rotation: [[0, 0, 0, 0], [0.3, 0, 40, 20, 'smooth'], [1.0, 0, -10, -30, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [1.0, 0, 0, 30, 'smooth']] }, { rotation: [[0, 0, 0, 0], [1.0, 0, 0, -30, 'smooth']] }),
  });

  editor.selectAnimation('fly');
  return editor.listAnimations();
};
