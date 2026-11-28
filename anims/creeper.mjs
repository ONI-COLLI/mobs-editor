// Риг и анимации для скалк-крипера (четыре лапы, голова с усиками-рогами).
// Имена совпадают с sculk_creeper_ears из MoggersAbyss: idle, walk, warning, sprint, detonate, spawn, jump, leap, death.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/creeper.mjs
//
// Плагин (skills/sculk_creeper.yml, SculkCreeperTactics):
//   warning  — 3 с зарядки: яркие удары сердца на 0, 1, 2 и 3 с, тусклые между ними; затем бег со скоростью 3.2;
//   sprint   — бег к игроку; detonate — 5 тиков (0.25 с) до взрыва; leap — прыжок на уступ или через яму.
// Корпус сам не гнётся и не масштабируется (решение для этого моба), двигается только вся модель целиком.

export default async (editor) => {
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const info = editor.info();
  const names = new Set(info.bones.flatMap(all).map((b) => b.name));
  const cubes = new Set(info.bones.flatMap(all).flatMap((b) => (b.cubes || []).map((c) => c.name)));
  const head = names.has('hi_head') ? 'hi_head' : 'head';
  const legs = ['right_front_leg', 'left_front_leg', 'right_hind_leg', 'left_hind_leg'];

  editor.batch(() => {
    // Корень у правого края лап: при смерти крипер заваливается на бок и ложится на землю, не проваливаясь.
    if (!names.has('root')) editor.addBone({ name: 'root', origin: [4, 0, 0] });
    editor.setBone('body', { parent: 'root' });
    editor.setBone(head, { parent: 'body' });
    if (head === 'head') editor.setBone('head', { name: 'hi_head' });
    for (const leg of legs) editor.setBone(leg, { parent: 'root' });
    for (const [side, x] of [['right', 4], ['left', -4]]) {
      const cube = `tendril_${side}`, bone = `tendril_${side}_bone`;
      if (!cubes.has(cube)) continue;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: 'hi_head', origin: [x, 22, 0] });
      editor.setCube(cube, { bone });
    }
  });

  for (const a of ['idle', 'walk', 'warning', 'sprint', 'detonate', 'spawn', 'jump', 'leap', 'death', 'hurt']) {
    if (editor.listAnimations().some((x) => (x.name ?? x) === a)) editor.removeAnimation(a);
  }
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const T = (r, l) => ({ tendril_right_bone: r, tendril_left_bone: l });
  // диагональные пары лап шагают вместе
  const gait = (len, a) => {
    const h = len / 2;
    const k = (s) => ({ rotation: [[0, s * a, 0, 0], [h, -s * a, 0, 0, 'smooth'], [len, s * a, 0, 0, 'smooth']] });
    return { right_front_leg: k(1), left_hind_leg: k(1), left_front_leg: k(-1), right_hind_leg: k(-1) };
  };
  const allLegs = (track) => Object.fromEntries(legs.map((l) => [l, track]));

  // --- idle: голова медленно поворачивается, усики подрагивают ---
  add('idle', 2.4, 'loop', {
    hi_head: { rotation: [[0, 0, 0, 0], [0.6, -2, 10, 0, 'smooth'], [1.2, 0, 0, 0, 'smooth'], [1.8, -2, -10, 0, 'smooth'], [2.4, 0, 0, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.8, 0, 0, 8, 'smooth'], [1.0, 0, 0, 3], [1.1, 0, 0, 8], [2.4, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [1.4, 0, 0, -8, 'smooth'], [1.6, 0, 0, -3], [1.7, 0, 0, -8], [2.4, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- walk: семенящий шаг, лёгкое покачивание всей модели ---
  add('walk', 0.6, 'loop', {
    ...gait(0.6, 20),
    root: { position: [[0, 0, 0, 0], [0.15, 0, 0.4, 0, 'smooth'], [0.3, 0, 0, 0, 'smooth'], [0.45, 0, 0.4, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, -3, 3, 0], [0.3, -3, -3, 0, 'smooth'], [0.6, -3, 3, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, -5], [0.3, 0, 0, 5, 'smooth'], [0.6, 0, 0, -5, 'smooth']] },
      { rotation: [[0, 0, 0, 5], [0.3, 0, 0, -5, 'smooth'], [0.6, 0, 0, 5, 'smooth']] },
    ),
  });

  // --- warning: 3 с. На каждый яркий удар сердца (0, 1, 2, 3 с) — вздрагивание; голова запрокидывается всё сильнее,
  //     крипер приседает на лапах, усики раскрываются; к 2.5–3 с дрожит всем телом ---
  const beat = (t, head, tend) => [[t, head + 6, 0, 0], [t + 0.1, head, 0, 0, 'smooth']];
  add('warning', 3, 'once', {
    hi_head: { rotation: [[0, 0, 0, 0], ...beat(0.05, 4), [0.95, 6, 0, 0, 'smooth'], ...beat(1.0, 10), [1.95, 13, 0, 0, 'smooth'], ...beat(2.0, 18),
      [2.5, 20, 0, -4, 'smooth'], [2.6, 20, 0, 4], [2.7, 22, 0, -4], [2.8, 22, 0, 4], [2.9, 24, 0, -4], [3.0, 0, 0, 0, 'smooth']] },
    // лапы стоят на земле, поэтому модель не опускается: на ударах сердца она подскакивает, к концу дрожит
    root: { position: [[0, 0, 0, 0], [0.05, 0, 0.4, 0], [0.15, 0, 0, 0, 'smooth'], [1.0, 0, 0.6, 0], [1.1, 0, 0, 0, 'smooth'],
      [2.0, 0, 0.9, 0], [2.1, 0, 0, 0, 'smooth'], [2.5, 0, 0, 0.2], [2.6, 0.3, 0.2, -0.2], [2.7, -0.3, 0, 0.2], [2.8, 0.3, 0.2, -0.2],
      [2.9, -0.3, 0, 0.2], [3.0, 0, 0, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.05, 0, 0, 14], [0.2, 0, 0, 6, 'smooth'], [1.0, 0, 0, 22], [1.15, 0, 0, 14, 'smooth'], [2.0, 0, 0, 32], [2.15, 0, 0, 24, 'smooth'],
        [2.5, 0, 0, 34, 'smooth'], [2.6, 0, 0, 26], [2.7, 0, 0, 36], [2.8, 0, 0, 28], [2.9, 0, 0, 38], [3.0, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.05, 0, 0, -14], [0.2, 0, 0, -6, 'smooth'], [1.0, 0, 0, -22], [1.15, 0, 0, -14, 'smooth'], [2.0, 0, 0, -32], [2.15, 0, 0, -24, 'smooth'],
        [2.5, 0, 0, -34, 'smooth'], [2.6, 0, 0, -26], [2.7, 0, 0, -36], [2.8, 0, 0, -28], [2.9, 0, 0, -38], [3.0, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- sprint: быстрый бег, модель наклонена вперёд, голова опущена к цели, усики прижаты назад ---
  add('sprint', 0.32, 'loop', {
    ...gait(0.3, 34),
    root: { rotation: [[0, -6, 0, 0], [0.3, -6, 0, 0]], position: [[0, 0, 0.3, 0], [0.075, 0, 1.0, 0, 'smooth'], [0.15, 0, 0.3, 0, 'smooth'], [0.225, 0, 1.0, 0, 'smooth'], [0.3, 0, 0.3, 0, 'smooth']] },
    hi_head: { rotation: [[0, -8, 0, 0], [0.15, -12, 0, 0, 'smooth'], [0.3, -8, 0, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 20, 0, 8], [0.15, 28, 0, 5, 'smooth'], [0.3, 20, 0, 8, 'smooth']] },
      { rotation: [[0, 20, 0, -8], [0.15, 28, 0, -5, 'smooth'], [0.3, 20, 0, -8, 'smooth']] },
    ),
  });

  // --- detonate: 0.25 с до взрыва — пригибает голову и вскидывается, усики раскрываются ---
  add('detonate', 0.25, 'once', {
    root: { position: [[0, 0, 0, 0], [0.1, 0, 0, 0], [0.2, 0, 1.2, 0], [0.25, 0, 1.2, 0]] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.1, -8, 0, 0, 'smooth'], [0.2, 26, 0, 0], [0.25, 26, 0, 0]] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.1, 0, 0, -10, 'smooth'], [0.2, 0, 0, 45], [0.25, 0, 0, 45]] },
      { rotation: [[0, 0, 0, 0], [0.1, 0, 0, 10, 'smooth'], [0.2, 0, 0, -45], [0.25, 0, 0, -45]] },
    ),
  });

  // --- spawn: поднимается из приседа, отряхивается ---
  add('spawn', 0.5, 'once', {
    root: { position: [[0, 0, -3, 0], [0.25, 0, 0.4, 0, 'smooth'], [0.35, 0, 0, 0, 'smooth'], [0.5, 0, 0, 0]] },
    hi_head: { rotation: [[0, -25, 0, 0], [0.3, 8, 0, 0, 'smooth'], [0.38, 0, 0, -6], [0.44, 0, 0, 6], [0.5, 0, 0, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, -35], [0.35, 0, 0, 10, 'smooth'], [0.5, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 35], [0.35, 0, 0, -10, 'smooth'], [0.5, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- jump: толчок, лапы поджаты в воздухе ---
  add('jump', 0.4, 'once', {
    right_front_leg: { rotation: [[0, 0, 0, 0], [0.2, 24, 0, 0, 'smooth'], [0.4, 0, 0, 0, 'smooth']] },
    left_front_leg: { rotation: [[0, 0, 0, 0], [0.2, 24, 0, 0, 'smooth'], [0.4, 0, 0, 0, 'smooth']] },
    right_hind_leg: { rotation: [[0, 0, 0, 0], [0.2, -24, 0, 0, 'smooth'], [0.4, 0, 0, 0, 'smooth']] },
    left_hind_leg: { rotation: [[0, 0, 0, 0], [0.2, -24, 0, 0, 'smooth'], [0.4, 0, 0, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.2, 15, 0, 6, 'smooth'], [0.4, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.2, 15, 0, -6, 'smooth'], [0.4, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- leap: присед, рывок вверх с вытянутыми передними лапами, полёт, приземление с амортизацией ---
  add('leap', 1.2, 'once', {
    root: {
      rotation: [[0, 0, 0, 0], [0.12, 6, 0, 0, 'smooth'], [0.3, -10, 0, 0, 'smooth'], [0.6, -4, 0, 0, 'smooth'], [0.9, 6, 0, 0, 'smooth'], [1.2, 0, 0, 0, 'smooth']],
      position: [[0, 0, 0, 0], [0.25, 0, 0.6, 0, 'smooth'], [0.95, 0, 0, 0, 'smooth'], [1.2, 0, 0, 0]],
    },
    right_front_leg: { rotation: [[0, 0, 0, 0], [0.15, 40, 0, 0, 'smooth'], [0.6, 30, 0, 0], [0.95, -12, 0, 0, 'smooth'], [1.2, 0, 0, 0, 'smooth']] },
    left_front_leg: { rotation: [[0, 0, 0, 0], [0.15, 40, 0, 0, 'smooth'], [0.6, 30, 0, 0], [0.95, -12, 0, 0, 'smooth'], [1.2, 0, 0, 0, 'smooth']] },
    right_hind_leg: { rotation: [[0, 0, 0, 0], [0.15, -34, 0, 0, 'smooth'], [0.6, -26, 0, 0], [0.95, 12, 0, 0, 'smooth'], [1.2, 0, 0, 0, 'smooth']] },
    left_hind_leg: { rotation: [[0, 0, 0, 0], [0.15, -34, 0, 0, 'smooth'], [0.6, -26, 0, 0], [0.95, 12, 0, 0, 'smooth'], [1.2, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.15, 10, 0, 0, 'smooth'], [0.6, 4, 0, 0], [1.02, -10, 0, 0], [1.2, 0, 0, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.15, 28, 0, 12, 'smooth'], [0.6, 28, 0, 12], [1.02, -10, 0, -6], [1.2, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.15, 28, 0, -12, 'smooth'], [0.6, 28, 0, -12], [1.02, -10, 0, 6], [1.2, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- hurt: вздрагивает и отшатывается ---
  add('hurt', 0.3, 'once', {
    root: { position: [[0, 0, 0, 0], [0.08, 0, 0, 1], [0.3, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.08, 12, 0, 6], [0.3, 0, 0, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.08, 0, 0, -20], [0.3, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.08, 0, 0, 20], [0.3, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- death: лапы подкашиваются, крипер заваливается на правый бок и остаётся лежать ---
  add('death', 1.0, 'hold', {
    root: { rotation: [[0, 0, 0, 0], [0.2, 0, 0, 8, 'smooth'], [0.75, 0, 0, -90, 'smooth'], [0.85, 0, 0, -84], [1.0, 0, 0, -90, 'smooth']] },
    right_front_leg: { rotation: [[0, 0, 0, 0], [0.3, 20, 0, 0, 'smooth'], [1.0, 30, 0, 0, 'smooth']] },
    left_front_leg: { rotation: [[0, 0, 0, 0], [0.3, 10, 0, 0, 'smooth'], [1.0, 18, 0, 0, 'smooth']] },
    right_hind_leg: { rotation: [[0, 0, 0, 0], [0.3, -14, 0, 0, 'smooth'], [1.0, -24, 0, 0, 'smooth']] },
    left_hind_leg: { rotation: [[0, 0, 0, 0], [0.3, -20, 0, 0, 'smooth'], [1.0, -30, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.3, -10, 0, 0, 'smooth'], [1.0, -18, 0, -12, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.75, 0, 0, 30, 'smooth'], [1.0, 0, 0, 20, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.75, 0, 0, -35, 'smooth'], [1.0, 0, 0, -25, 'smooth']] },
    ),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
