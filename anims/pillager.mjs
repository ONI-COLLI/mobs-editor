// Риг и анимации для скалк-разбойника (пиллагер с арбалетом, наплечники, рёбра на спине, усики на голове).
// MoggersAbyss (SculkRaiders, роль PILLAGER) запускает только: idle, walk (догоняет), aim, fire.
//   aim — 22 тика (1.1 с): заряжает и целится, на 1.1 с выстрел; fire — 8 тиков (0.4 с), затем idle.
// hurt и death — общие. dash, charge, recover, attack, cast в модели от других рейдеров — скрипт их не трогает.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/pillager.mjs
//
// right_arm стоит на −X и держит арбалет (held_crossbow), left_arm на +X поддерживает его.
// В позе покоя руки уже подняты под арбалет (X ≈ 65), анимации — добавки к этой позе:
// X+ поднимает арбалет выше, к линии взгляда.

export default async (editor) => {
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const info = editor.info();
  const names = new Set(info.bones.flatMap(all).map((b) => b.name));
  const cubes = new Set(info.bones.flatMap(all).flatMap((b) => (b.cubes || []).map((c) => c.name)));
  const H = names.has('h_head') ? 'h_head' : 'hi_head';

  editor.batch(() => {
    // корень у пяток: при смерти падает навзничь; корпус гнётся в поясе, голова и руки следуют за ним
    editor.setBone('root', { origin: [0, 0, 2] });
    editor.setBone('body', { origin: [0, 12, 0] });
    editor.setBone(H, { parent: 'body' });
    for (const arm of ['right_arm', 'left_arm']) editor.setBone(arm, { parent: 'body' });
    for (const [side, x] of [['right', 4], ['left', -4]]) {
      const cube = `tendril_${side}`, bone = `tendril_${side}_bone`;
      if (!cubes.has(cube)) continue;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: H, origin: [x, 30, 0] });
      editor.setCube(cube, { bone });
    }
    for (const [side, x] of [['right', 3], ['left', -3]]) {
      const bone = `ribs_${side}`;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: 'body', origin: [x, 20, 4] });
      for (const c of [`rib_${side}_1`, `rib_${side}_2`]) if (cubes.has(c)) editor.setCube(c, { bone });
    }
  });

  for (const a of ['idle', 'walk', 'aim', 'fire', 'hurt', 'death'])
    if (editor.listAnimations().some((x) => (x.name ?? x) === a)) editor.removeAnimation(a);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const T = (px, nx) => ({ tendril_right_bone: px, tendril_left_bone: nx }); // tendril_right на +X
  const RB = (px, nx) => ({ ribs_right: px, ribs_left: nx });
  const loop = (len, a, b) => ({ rotation: [[0, ...a], [len / 2, ...b, 'smooth'], [len, ...a, 'smooth']] });
  const Z = [0, 0, 0];

  // --- idle: арбалет у пояса, оглядывается, переминается, усики подрагивают ---
  add('idle', 2.0, 'loop', {
    body: loop(2.0, [-2, 0, 0], [0, 0, 0]),
    [H]: { rotation: [[0, 0, 0, 0], [0.5, 0, 18, 0, 'smooth'], [0.9, 0, 18, 0], [1.4, -4, -14, 0, 'smooth'], [2.0, 0, 0, 0, 'smooth']] },
    right_arm: loop(2.0, [-6, 0, 0], [-2, 0, 0]),
    left_arm: loop(2.0, [-6, 0, 0], [-2, 0, 0]),
    right_leg: loop(2.0, Z, [0, 0, -2]), left_leg: loop(2.0, Z, [0, 0, 2]),
    ...RB(loop(2.0, Z, [0, 12, 0]), loop(2.0, Z, [0, -12, 0])),
    ...T(loop(2.0, Z, [0, 0, 10]), loop(2.0, Z, [0, 0, -10])),
  });

  // --- walk: идёт, держа арбалет у груди, руки почти не качаются ---
  add('walk', 0.8, 'loop', {
    root: { position: [[0, 0, 0, 0], [0.2, 0, 0.6, 0, 'smooth'], [0.4, 0, 0, 0, 'smooth'], [0.6, 0, 0.6, 0, 'smooth'], [0.8, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -6, 5, 0], [0.4, -6, -5, 0, 'smooth'], [0.8, -6, 5, 0, 'smooth']] },
    [H]: { rotation: [[0, 6, -5, 0], [0.4, 6, 5, 0, 'smooth'], [0.8, 6, -5, 0, 'smooth']] },
    right_leg: loop(0.8, [28, 0, 0], [-28, 0, 0]),
    left_leg: loop(0.8, [-28, 0, 0], [28, 0, 0]),
    right_arm: loop(0.8, [-4, 0, 0], [2, 0, 0]),
    left_arm: loop(0.8, [2, 0, 0], [-4, 0, 0]),
    ...T(loop(0.8, [0, 0, -6], [0, 0, 6]), loop(0.8, [0, 0, 6], [0, 0, -6])),
  });

  // --- aim: 0–0.5 с взводит арбалет (опускает его, левая рука тянет тетиву к себе), 0.5–0.8 поднимает к глазам,
  //     0.8–1.1 замирает и прицеливается; выстрел на 1.1 с ---
  add('aim', 1.1, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.25, -14, 0, 0, 'smooth'], [0.5, -10, 0, 0], [0.8, 2, -10, 0, 'smooth'], [1.1, 2, -12, 0]] },
    [H]: { rotation: [[0, 0, 0, 0], [0.25, -14, 0, 0, 'smooth'], [0.5, -10, 0, 0], [0.8, -4, 12, 6, 'smooth'], [1.1, -5, 12, 6]] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.25, -30, 0, 0, 'smooth'], [0.5, -26, 0, 0], [0.8, 26, 0, 0, 'smooth'], [0.95, 27, 0, 0], [1.1, 26, 0, 0]] },
    // левая рука: тянет тетиву назад (X−, к телу), затем снова поддерживает ложе
    left_arm: { rotation: [[0, 0, 0, 0], [0.15, -20, 0, 0, 'smooth'], [0.3, -50, 20, 0, 'smooth'], [0.42, -45, 20, 0], [0.5, -28, 0, 0, 'smooth'], [0.8, 24, 0, 0, 'smooth'], [1.1, 24, 0, 0]] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.8, -10, 0, 0, 'smooth'], [1.1, -10, 0, 0]] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.8, 12, 0, 0, 'smooth'], [1.1, 12, 0, 0]] },
    ...T({ rotation: [[0, 0, 0, 0], [0.42, 0, 0, 10, 'smooth'], [0.8, 0, 0, -6, 'smooth'], [1.1, 0, 0, -6]] },
      { rotation: [[0, 0, 0, 0], [0.42, 0, 0, -10, 'smooth'], [0.8, 0, 0, 6, 'smooth'], [1.1, 0, 0, 6]] }),
  });

  // --- fire: отдача — арбалет подбрасывает вверх, корпус откидывается, затем опускает оружие ---
  add('fire', 0.4, 'once', {
    body: { rotation: [[0, 2, -12, 0], [0.06, 10, -8, 0], [0.4, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, -5, 12, 6], [0.06, 6, 8, 2], [0.4, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 26, 0, 0], [0.06, 44, 0, 0], [0.4, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 24, 0, 0], [0.06, 40, 0, 0], [0.4, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, -10, 0, 0], [0.4, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 12, 0, 0], [0.4, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.06, 0, 0, 0.8], [0.4, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, -6], [0.06, 0, 0, 18], [0.4, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 6], [0.06, 0, 0, -18], [0.4, 0, 0, 0, 'smooth']] }),
  });

  // --- hurt: вздрагивает, арбалет дёргается вниз ---
  add('hurt', 0.3, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.06, 10, 0, 4], [0.3, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.06, 12, 10, 0], [0.3, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.06, -18, 0, 0], [0.3, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.06, -18, 0, 0], [0.3, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.06, 0, 0, 1], [0.3, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [0.06, 0, 0, -20], [0.3, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.06, 0, 0, 20], [0.3, 0, 0, 0, 'smooth']] }),
  });

  // --- death: роняет арбалет вниз, шатается и падает навзничь (вокруг пяток), подбородок прижат к груди ---
  add('death', 1.0, 'hold', {
    root: {
      rotation: [[0, 0, 0, 0], [0.3, -8, 0, 5, 'smooth'], [0.45, -4, 0, 0, 'smooth'], [0.6, 30, 0, 0], [0.75, 70, 0, 0], [0.85, 90, 0, 0], [0.92, 84, 0, 0], [1.0, 90, 0, 0, 'smooth']],
      // затылок и рёбра выступают за спину на 2 px; шипы на спине — плоская пластина
      position: [[0, 0, 0, 0], [0.6, 0, 0.7, 0], [0.85, 0, 2, 0], [1.0, 0, 2, 0]],
    },
    [H]: { rotation: [[0, 0, 0, 0], [0.45, -12, 0, 0, 'smooth'], [0.85, -20, 18, 0, 'smooth'], [1.0, -18, 22, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.3, -50, 0, 0, 'smooth'], [0.85, -10, 0, 0, 'smooth'], [1.0, -14, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.3, -50, 0, 0, 'smooth'], [0.85, 30, 0, 0, 'smooth'], [1.0, 34, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.85, 10, 0, -8, 'smooth'], [1.0, 12, 0, -10, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.85, -6, 0, 8, 'smooth'], [1.0, -4, 0, 10, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [1.0, 0, 0, 30, 'smooth']] }, { rotation: [[0, 0, 0, 0], [1.0, 0, 0, -30, 'smooth']] }),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
