// Позы NPC для любого гуманоида с готовым ригом (root → body в поясе → голова и руки, ноги от root).
// Подходит к копиям «(анимации)» зомби-семейства и рейдеров: скрипт убирает их боевые анимации и ставит
// набор поз для диалогов MoggersAbyss (NpcActor): idle и talk — петли, остальное — жесты, которые сами
// возвращаются к базовой позе.
//   node tools/agent.mjs "library/NPC/<файл>.mob.json" --run anims/npc_poses.mjs
//
// Позы: idle, talk, wave, point, think, nod, shake, surprised, angry, sad, laugh, bow, shrug, sit, cross.
// Сторону руки скрипт берёт из origin кости: у висящей руки Z со знаком стороны уводит её наружу,
// у поднятой руки знак меняется.

export default async (editor) => {
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const bones = editor.info().bones.flatMap(all);
  const byName = Object.fromEntries(bones.map((b) => [b.name, b]));
  const head = ['hi_head', 'h_head', 'head'].find((n) => byName[n]);
  const need = ['root', 'body', 'right_arm', 'left_arm', 'right_leg', 'left_leg', head];
  for (const n of need) if (!n || !byName[n]) throw new Error('нет кости ' + n);
  const side = (n) => Math.sign(byName[n].origin[0]) || 1;   // +1 если кость на +X
  const R = side('right_arm'), L = side('left_arm');
  const tendrils = ['tendril_right_bone', 'tendril_left_bone'].filter((n) => byName[n]);

  for (const a of editor.listAnimations()) editor.removeAnimation(a.name ?? a);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const loop3 = (len, a, b) => ({ rotation: [[0, ...a], [len / 2, ...b, 'smooth'], [len, ...a, 'smooth']] });
  // висящая рука: x вперёд, out наружу (в градусах), twist по Y
  const arm = (s, x, out, y = 0) => [x, y, out * s];
  // поднятая выше плеча рука: наружу знак Z меняется
  const up = (s, x, out, y = 0) => [x, y, -out * s];
  const TW = (r, l) => (tendrils.length === 2 ? { tendril_right_bone: r, tendril_left_bone: l } : {});

  // ---- базовые петли ----
  add('idle', 3.0, 'loop', {
    body: loop3(3.0, [0, 0, 0], [1.5, 0, 0]),
    [head]: { rotation: [[0, 0, 0, 0], [0.8, -2, 10, 0, 'smooth'], [1.4, -2, 10, 0], [2.2, 0, -6, 0, 'smooth'], [3.0, 0, 0, 0, 'smooth']] },
    right_arm: loop3(3.0, arm(R, 2, 3), arm(R, 5, 5)),
    left_arm: loop3(3.0, arm(L, 4, 3), arm(L, 1, 5)),
    ...TW(loop3(3.0, [0, 0, 0], [0, 0, 8]), loop3(3.0, [0, 0, 0], [0, 0, -8])),
  });
  add('talk', 1.6, 'loop', {
    body: { rotation: [[0, 0, 0, 0], [0.4, -2, 4, 0, 'smooth'], [0.8, 0, 0, 0, 'smooth'], [1.2, -2, -4, 0, 'smooth'], [1.6, 0, 0, 0, 'smooth']] },
    [head]: { rotation: [[0, 0, 0, 0], [0.2, 4, 0, 0, 'smooth'], [0.4, -2, 0, 0, 'smooth'], [0.8, 3, 6, 0, 'smooth'], [1.2, -2, -4, 0, 'smooth'], [1.6, 0, 0, 0, 'smooth']] },
    // правая рука объясняет, левая чуть отходит
    right_arm: { rotation: [[0, ...arm(R, 28, 6)], [0.4, ...arm(R, 44, 14, 10), 'smooth'], [0.8, ...arm(R, 30, 4), 'smooth'], [1.2, ...arm(R, 46, 12, -10), 'smooth'], [1.6, ...arm(R, 28, 6), 'smooth']] },
    left_arm: loop3(1.6, arm(L, 8, 4), arm(L, 18, 8)),
    ...TW(loop3(1.6, [0, 0, 0], [0, 0, 10]), loop3(1.6, [0, 0, 0], [0, 0, -10])),
  });

  // ---- жесты ----
  add('wave', 1.6, 'once', {
    [head]: { rotation: [[0, 0, 0, 0], [0.3, 4, 0, 6, 'smooth'], [1.3, 4, 0, 6], [1.6, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.3, ...up(R, 160, 30), 'smooth'], [0.5, ...up(R, 160, 10), 'smooth'], [0.7, ...up(R, 160, 30), 'smooth'],
      [0.9, ...up(R, 160, 10), 'smooth'], [1.1, ...up(R, 160, 30), 'smooth'], [1.6, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, 0, 0, 0], [0.3, 0, 0, -3 * R, 'smooth'], [1.3, 0, 0, -3 * R], [1.6, 0, 0, 0, 'smooth']] },
  });
  add('point', 1.4, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.25, -4, -10 * R, 0, 'smooth'], [1.1, -4, -10 * R, 0], [1.4, 0, 0, 0, 'smooth']] },
    [head]: { rotation: [[0, 0, 0, 0], [0.25, 0, -6 * R, 0, 'smooth'], [1.1, 0, -6 * R, 0], [1.4, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.25, ...arm(R, 92, 4), 'smooth'], [0.35, ...arm(R, 88, 4)], [1.1, ...arm(R, 90, 4)], [1.4, 0, 0, 0, 'smooth']] },
  });
  add('think', 2.4, 'loop', {
    [head]: loop3(2.4, [-6, 10 * R, 8 * R], [-8, 14 * R, 10 * R]),
    // рука у подбородка
    right_arm: loop3(2.4, arm(R, 120, -26), arm(R, 124, -28)),
    left_arm: loop3(2.4, arm(L, 40, -24), arm(L, 42, -26)),
    body: loop3(2.4, [-2, 0, 0], [-1, 0, 0]),
  });
  add('nod', 0.8, 'once', {
    [head]: { rotation: [[0, 0, 0, 0], [0.15, -14, 0, 0, 'smooth'], [0.3, 4, 0, 0, 'smooth'], [0.45, -12, 0, 0, 'smooth'], [0.6, 2, 0, 0, 'smooth'], [0.8, 0, 0, 0, 'smooth']] },
  });
  add('shake', 1.0, 'once', {
    [head]: { rotation: [[0, 0, 0, 0], [0.15, 0, 18, 0, 'smooth'], [0.35, 0, -18, 0, 'smooth'], [0.55, 0, 16, 0, 'smooth'], [0.75, 0, -12, 0, 'smooth'], [1.0, 0, 0, 0, 'smooth']] },
  });
  add('surprised', 0.9, 'once', {
    root: { position: [[0, 0, 0, 0], [0.1, 0, 0.8, 0.8], [0.3, 0, 0, 0.6, 'smooth'], [0.9, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, 0, 0, 0], [0.1, 10, 0, 0], [0.6, 6, 0, 0, 'smooth'], [0.9, 0, 0, 0, 'smooth']] },
    [head]: { rotation: [[0, 0, 0, 0], [0.1, 12, 0, 0], [0.6, 8, 0, 0], [0.9, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.1, ...up(R, 140, 40)], [0.6, ...up(R, 130, 36), 'smooth'], [0.9, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.1, ...up(L, 140, 40)], [0.6, ...up(L, 130, 36), 'smooth'], [0.9, 0, 0, 0, 'smooth']] },
    ...TW({ rotation: [[0, 0, 0, 0], [0.1, 0, 0, 30], [0.9, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.1, 0, 0, -30], [0.9, 0, 0, 0, 'smooth']] }),
  });
  add('angry', 1.0, 'loop', {
    body: loop3(1.0, [-8, 0, 0], [-10, 0, 0]),
    [head]: loop3(1.0, [-4, 0, 3], [-4, 0, -3]),
    right_arm: loop3(1.0, arm(R, 30, 10), arm(R, 34, 12)),
    left_arm: loop3(1.0, arm(L, 34, 12), arm(L, 30, 10)),
    root: { position: [[0, 0, 0, 0], [0.25, 0.2, 0, 0], [0.5, -0.2, 0, 0], [0.75, 0.2, 0, 0], [1.0, 0, 0, 0]] },
  });
  add('sad', 2.4, 'loop', {
    body: loop3(2.4, [-10, 0, 0], [-12, 0, 0]),
    [head]: loop3(2.4, [-20, 0, 4], [-22, 0, -4]),
    right_arm: loop3(2.4, arm(R, -4, 1), arm(R, -2, 2)),
    left_arm: loop3(2.4, arm(L, -4, 1), arm(L, -2, 2)),
    ...TW(loop3(2.4, [0, 0, -14], [0, 0, -18]), loop3(2.4, [0, 0, 14], [0, 0, 18])),
  });
  add('laugh', 1.4, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.2, 10, 0, 0, 'smooth'], [0.35, 4, 0, 0], [0.5, 10, 0, 0], [0.65, 4, 0, 0], [0.8, 10, 0, 0], [1.4, 0, 0, 0, 'smooth']] },
    [head]: { rotation: [[0, 0, 0, 0], [0.2, 18, 0, 0, 'smooth'], [1.0, 16, 0, 0], [1.4, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.2, ...arm(R, 40, -20), 'smooth'], [1.0, ...arm(R, 40, -20)], [1.4, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.2, ...arm(L, 40, -20), 'smooth'], [1.0, ...arm(L, 40, -20)], [1.4, 0, 0, 0, 'smooth']] },
  });
  add('bow', 1.6, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.5, -40, 0, 0, 'smooth'], [1.0, -40, 0, 0], [1.6, 0, 0, 0, 'smooth']] },
    [head]: { rotation: [[0, 0, 0, 0], [0.5, -10, 0, 0, 'smooth'], [1.0, -10, 0, 0], [1.6, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.5, ...arm(R, 30, -30), 'smooth'], [1.0, ...arm(R, 30, -30)], [1.6, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.5, ...arm(L, -20, 6), 'smooth'], [1.0, ...arm(L, -20, 6)], [1.6, 0, 0, 0, 'smooth']] },
  });
  add('shrug', 1.1, 'once', {
    [head]: { rotation: [[0, 0, 0, 0], [0.3, 0, 0, 10, 'smooth'], [0.8, 0, 0, 10], [1.1, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.3, ...arm(R, 60, 40, -30), 'smooth'], [0.8, ...arm(R, 60, 40, -30)], [1.1, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.3, ...arm(L, 60, 40, 30), 'smooth'], [0.8, ...arm(L, 60, 40, 30)], [1.1, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.3, 0, 0.6, 0, 'smooth'], [0.8, 0, 0.6, 0], [1.1, 0, 0, 0, 'smooth']] },
  });
  // сидит на земле: ноги вперёд, всё тело опущено на длину бедра
  add('sit', 2.0, 'loop', {
    root: { position: [[0, 0, -10, 0], [2.0, 0, -10, 0]] },
    right_leg: { rotation: [[0, 86, 0, 6 * side('right_leg')], [2.0, 86, 0, 6 * side('right_leg')]] },
    left_leg: { rotation: [[0, 86, 0, 6 * side('left_leg')], [2.0, 86, 0, 6 * side('left_leg')]] },
    body: loop3(2.0, [-4, 0, 0], [-2, 0, 0]),
    right_arm: loop3(2.0, arm(R, 30, 8), arm(R, 32, 8)),
    left_arm: loop3(2.0, arm(L, 30, 8), arm(L, 32, 8)),
    [head]: loop3(2.0, [0, 0, 0], [-3, 6, 0]),
  });
  add('cross', 2.0, 'loop', {
    right_arm: loop3(2.0, arm(R, 70, -40), arm(R, 72, -42)),
    left_arm: loop3(2.0, arm(L, 62, -46), arm(L, 64, -48)),
    body: loop3(2.0, [2, 0, 0], [3, 0, 0]),
    [head]: loop3(2.0, [4, 0, 0], [4, -6, 0]),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
