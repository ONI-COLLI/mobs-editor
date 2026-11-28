// Риг и анимации для скалк-поборника (виндикатор с топором, наплечники, рёбра на спине, усики на голове).
// MoggersAbyss (SculkRaiders, роль VINDICATOR, 1 тик = 1 шаг) запускает: idle, walk (догоняет),
//   charge 18 тиков (0.9 с) → dash (рывок до 24 тиков, петля) → recover 18 тиков (0.9 с),
//   attack — удар на 8-м тике (0.4 с), конец на 16-м (0.8 с). hurt и death — общие.
// aim, fire, cast — общий набор рейдеров (плагин даёт его каждой модели), поборнику не нужны, сделаны в его стиле.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/vindicator.mjs
//
// right_arm стоит на −X и держит топор (held_axe; оружие крепит плагин), left_arm на +X.
// Висящая right_arm: Z− уводит её наружу; у поднятой руки знак меняется.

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

  const ALL = ['idle', 'walk', 'charge', 'dash', 'recover', 'attack', 'hurt', 'death', 'aim', 'fire', 'cast'];
  for (const a of ALL) if (editor.listAnimations().some((x) => (x.name ?? x) === a)) editor.removeAnimation(a);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const T = (px, nx) => ({ tendril_right_bone: px, tendril_left_bone: nx }); // tendril_right на +X
  const RB = (px, nx) => ({ ribs_right: px, ribs_left: nx });
  const loop = (len, a, b) => ({ rotation: [[0, ...a], [len / 2, ...b, 'smooth'], [len, ...a, 'smooth']] });
  const Z = [0, 0, 0];
  const sh = (t0, t1, step, a, axis, base) => {
    const o = []; let s = 1;
    for (let t = t0; t <= t1 + 1e-6; t += step, s = -s) { const v = [...base]; v[axis] += a * s; o.push([Math.round(t * 100) / 100, ...v]); }
    return o;
  };

  // --- idle: топор опущен, похлопывает им по ноге, оглядывается ---
  add('idle', 2.0, 'loop', {
    body: loop(2.0, [-2, 0, 0], [0, 0, 0]),
    [H]: { rotation: [[0, 0, 0, 0], [0.5, 0, -16, 0, 'smooth'], [0.9, 0, -16, 0], [1.4, -4, 14, 0, 'smooth'], [2.0, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [1.0, 0, 0, 0], [1.15, 14, 0, -4, 'smooth'], [1.25, 0, 0, 0], [1.4, 14, 0, -4, 'smooth'], [1.5, 0, 0, 0], [2.0, 0, 0, 0]] },
    left_arm: loop(2.0, [4, 0, 3], [8, 0, 5]),
    ...RB(loop(2.0, Z, [0, 12, 0]), loop(2.0, Z, [0, -12, 0])),
    ...T(loop(2.0, Z, [0, 0, 10]), loop(2.0, Z, [0, 0, -10])),
  });

  // --- walk: угрожающий широкий шаг, топор раскачивается в руке ---
  add('walk', 0.8, 'loop', {
    root: { position: [[0, 0, 0, 0], [0.2, 0, 0.6, 0, 'smooth'], [0.4, 0, 0, 0, 'smooth'], [0.6, 0, 0.6, 0, 'smooth'], [0.8, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -6, 6, 0], [0.4, -6, -6, 0, 'smooth'], [0.8, -6, 6, 0, 'smooth']] },
    [H]: { rotation: [[0, 6, -6, 0], [0.4, 6, 6, 0, 'smooth'], [0.8, 6, -6, 0, 'smooth']] },
    right_leg: loop(0.8, [30, 0, 0], [-30, 0, 0]),
    left_leg: loop(0.8, [-30, 0, 0], [30, 0, 0]),
    right_arm: loop(0.8, [-24, 0, 0], [26, 0, 0]),
    left_arm: loop(0.8, [28, 0, 0], [-24, 0, 0]),
    ...T(loop(0.8, [0, 0, -6], [0, 0, 6]), loop(0.8, [0, 0, 6], [0, 0, -6])),
  });

  // --- charge (0.9 с): пригибается, заносит топор над плечом, левой рукой целится в жертву, роет землю ногой ---
  add('charge', 0.9, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.3, -18, 10, 0, 'smooth'], [0.9, -22, 12, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.3, 12, -10, 0, 'smooth'], [0.9, 16, -12, 0, 'smooth']] },
    // поднятая правая рука: наружу Z+
    right_arm: { rotation: [[0, 0, 0, 0], [0.3, 150, 0, 14, 'smooth'], [0.9, 156, 0, 16]] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.3, 80, 0, 6, 'smooth'], [0.9, 84, 0, 6]] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.2, 20, 0, 0, 'smooth'], [0.35, -30, 0, 0], [0.5, 20, 0, 0, 'smooth'], [0.65, -30, 0, 0], [0.9, -18, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.3, 16, 0, 0, 'smooth'], [0.9, 20, 0, 0]] },
    root: { position: [[0, 0, 0, 0], [0.3, 0, -0.8, 0, 'smooth'], [0.9, 0, -1, 0]] },
    ...RB({ rotation: [[0, 0, 0, 0], [0.9, 0, 26, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.9, 0, -26, 0, 'smooth']] }),
    ...T({ rotation: [[0, 0, 0, 0], [0.9, 30, 0, 10, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.9, 30, 0, -10, 'smooth']] }),
  });

  // --- dash (петля 0.3 с): несётся вперёд с топором над головой, левая рука отмахивает ---
  add('dash', 0.3, 'loop', {
    root: { position: [[0, 0, -1, 0], [0.075, 0, 0, 0, 'smooth'], [0.15, 0, -1, 0, 'smooth'], [0.225, 0, 0, 0, 'smooth'], [0.3, 0, -1, 0, 'smooth']] },
    body: { rotation: [[0, -26, 4, 0], [0.15, -26, -4, 0, 'smooth'], [0.3, -26, 4, 0, 'smooth']] },
    [H]: { rotation: [[0, 20, 0, 0], [0.15, 22, 0, 0, 'smooth'], [0.3, 20, 0, 0, 'smooth']] },
    right_leg: loop(0.3, [50, 0, 0], [-40, 0, 0]),
    left_leg: loop(0.3, [-40, 0, 0], [50, 0, 0]),
    right_arm: loop(0.3, [150, 0, 14], [160, 0, 12]),
    left_arm: loop(0.3, [-40, 0, 0], [50, 0, 0]),
    ...RB({ rotation: [[0, 0, 30, 0], [0.3, 0, 30, 0]] }, { rotation: [[0, 0, -30, 0], [0.3, 0, -30, 0]] }),
    ...T({ rotation: [[0, 40, 0, 6], [0.15, 46, 0, 4, 'smooth'], [0.3, 40, 0, 6, 'smooth']] }, { rotation: [[0, 40, 0, -6], [0.15, 46, 0, -4, 'smooth'], [0.3, 40, 0, -6, 'smooth']] }),
  });

  // --- recover (0.9 с): рубит воздух по инерции, топор волочится вниз, переводит дух, выпрямляется ---
  add('recover', 0.9, 'once', {
    body: { rotation: [[0, -26, 0, 0], [0.12, -34, -10, 0], [0.3, -30, 0, 0, 'smooth'], [0.45, -26, 0, 0], [0.55, -30, 0, 0], [0.65, -26, 0, 0], [0.9, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 20, 0, 0], [0.12, 6, 10, 0], [0.3, 8, 0, 0, 'smooth'], [0.9, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 150, 0, 14], [0.12, 20, 0, -6], [0.3, -10, 0, -4, 'smooth'], [0.65, -10, 0, -4], [0.9, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, -40, 0, 0], [0.3, -36, 0, 0, 'smooth'], [0.65, -36, 0, 0], [0.9, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, -40, 0, 0], [0.15, 18, 0, 0], [0.3, 14, 0, -2, 'smooth'], [0.9, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 50, 0, 0], [0.15, -12, 0, 0], [0.3, 12, 0, 2, 'smooth'], [0.9, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, -1, 0], [0.15, 0, 0, 0.6], [0.3, 0, -1.4, 0, 'smooth'], [0.65, 0, -1.4, 0], [0.9, 0, 0, 0, 'smooth']] },
    ...RB({ rotation: [[0, 0, 30, 0], [0.45, 0, 14, 0, 'smooth'], [0.55, 0, 22, 0], [0.65, 0, 14, 0], [0.9, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, -30, 0], [0.45, 0, -14, 0, 'smooth'], [0.55, 0, -22, 0], [0.65, 0, -14, 0], [0.9, 0, 0, 0, 'smooth']] }),
    ...T({ rotation: [[0, 40, 0, 6], [0.3, 0, 0, -10, 'smooth'], [0.9, 0, 0, 0, 'smooth']] }, { rotation: [[0, 40, 0, -6], [0.3, 0, 0, 10, 'smooth'], [0.9, 0, 0, 0, 'smooth']] }),
  });

  // --- attack (0.8 с): топор взлетает над головой, рубит сверху на 0.4 с, проводка вниз через корпус ---
  add('attack', 0.8, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.25, 10, 14, 0, 'smooth'], [0.4, -24, -10, 0], [0.55, -20, -8, 0, 'smooth'], [0.8, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.25, 6, -10, 0, 'smooth'], [0.4, -8, 8, 0], [0.8, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.25, 165, 0, 12, 'smooth'], [0.4, 50, 0, -4], [0.55, 30, 0, -8, 'smooth'], [0.8, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.25, 50, 0, 10, 'smooth'], [0.4, -20, 0, 6], [0.8, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.4, -16, 0, 0], [0.8, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.4, 20, 0, 0], [0.8, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.25, 0, 0.4, 0.6, 'smooth'], [0.4, 0, -0.8, -1.4], [0.8, 0, 0, 0, 'smooth']] },
    ...RB({ rotation: [[0, 0, 0, 0], [0.25, 0, 24, 0, 'smooth'], [0.42, 0, 8, 0], [0.8, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.25, 0, -24, 0, 'smooth'], [0.42, 0, -8, 0], [0.8, 0, 0, 0, 'smooth']] }),
    ...T({ rotation: [[0, 0, 0, 0], [0.4, 0, 0, 16], [0.8, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.4, 0, 0, -16], [0.8, 0, 0, 0, 'smooth']] }),
  });

  // --- hurt: вздрагивает, топор дёргается ---
  add('hurt', 0.3, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.06, 10, 0, 4], [0.3, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.06, 12, 10, 0], [0.3, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.06, -16, 0, -10], [0.3, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.06, -16, 0, 10], [0.3, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.06, 0, 0, 1], [0.3, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [0.06, 0, 0, -20], [0.3, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.06, 0, 0, 20], [0.3, 0, 0, 0, 'smooth']] }),
  });

  // --- death: роняет топор, шатается и падает навзничь (вокруг пяток), подбородок прижат к груди ---
  add('death', 1.0, 'hold', {
    root: {
      rotation: [[0, 0, 0, 0], [0.3, -8, 0, 5, 'smooth'], [0.45, -4, 0, 0, 'smooth'], [0.6, 30, 0, 0], [0.75, 70, 0, 0], [0.85, 90, 0, 0], [0.92, 84, 0, 0], [1.0, 90, 0, 0, 'smooth']],
      // затылок и рёбра выступают за спину на 2 px; шипы на спине — плоская пластина
      position: [[0, 0, 0, 0], [0.6, 0, 0.7, 0], [0.85, 0, 2, 0], [1.0, 0, 2, 0]],
    },
    [H]: { rotation: [[0, 0, 0, 0], [0.45, -12, 0, 0, 'smooth'], [0.85, -20, -18, 0, 'smooth'], [1.0, -18, -22, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.3, -10, 0, -20, 'smooth'], [0.85, 150, 0, 40, 'smooth'], [1.0, 160, 0, 46, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.3, -10, 0, 20, 'smooth'], [0.85, 150, 0, -40, 'smooth'], [1.0, 160, 0, -46, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.85, 10, 0, -8, 'smooth'], [1.0, 12, 0, -10, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.85, -6, 0, 8, 'smooth'], [1.0, -4, 0, 10, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [1.0, 0, 0, 30, 'smooth']] }, { rotation: [[0, 0, 0, 0], [1.0, 0, 0, -30, 'smooth']] }),
  });

  // ===== общий набор рейдеров, поборнику не нужен =====
  // --- aim (1.1 с): примеряется — указывает топором на цель, медленно поводит им ---
  add('aim', 1.1, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.3, -4, -10, 0, 'smooth'], [1.1, -4, -12, 0]] },
    [H]: { rotation: [[0, 0, 0, 0], [0.3, -4, 10, 0, 'smooth'], [1.1, -4, 12, 0]] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.3, 80, 0, -4, 'smooth'], [0.6, 84, 6, -4, 'smooth'], [0.85, 80, -6, -4, 'smooth'], [1.1, 82, 0, -4, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.3, -10, 0, 8, 'smooth'], [1.1, -10, 0, 8]] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.3, -10, 0, 0, 'smooth'], [1.1, -10, 0, 0]] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.3, 12, 0, 0, 'smooth'], [1.1, 12, 0, 0]] },
  });

  // --- fire (0.5 с): короткий взмах топором из позы прицела и возврат ---
  add('fire', 0.5, 'once', {
    body: { rotation: [[0, -4, -12, 0], [0.1, -14, 10, 0], [0.5, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, -4, 12, 0], [0.1, -6, -4, 0], [0.5, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 82, 0, -4], [0.1, 40, 0, 30], [0.5, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, -10, 0, 8], [0.5, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, -10, 0, 0], [0.5, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 12, 0, 0], [0.5, 0, 0, 0, 'smooth']] },
  });

  // --- cast (3 с): поднимает топор над головой обеими руками и копит скалковую силу, на 1.5 с вонзает его в землю ---
  add('cast', 3.0, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.5, 12, 0, 0, 'smooth'], ...sh(0.6, 1.3, 0.1, 1.5, 2, [14, 0, 0]), [1.5, -34, 0, 0], [1.7, -30, 0, 0, 'smooth'], [2.6, -28, 0, 0], [3.0, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.5, 24, 0, 0, 'smooth'], ...sh(0.6, 1.3, 0.1, 4, 2, [26, 0, 0]), [1.5, -10, 0, 0], [2.6, -14, 0, 0, 'smooth'], [3.0, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.5, 170, 0, -8, 'smooth'], [1.3, 174, 0, -8], [1.5, 40, 0, -6], [2.6, 40, 0, -6], [3.0, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.5, 170, 0, 8, 'smooth'], [1.3, 174, 0, 8], [1.5, 40, 0, 6], [2.6, 40, 0, 6], [3.0, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.5, 0, 0, -8, 'smooth'], [1.5, -10, 0, -8], [2.6, -10, 0, -8], [3.0, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.5, 0, 0, 8, 'smooth'], [1.5, 24, 0, 8], [2.6, 24, 0, 8], [3.0, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.5, 0, 0.4, 0, 'smooth'], [1.3, 0, 0.4, 0], [1.5, 0, -1.6, -1], [2.6, 0, -1.6, -1], [3.0, 0, 0, 0, 'smooth']] },
    ...RB({ rotation: [[0, 0, 0, 0], [0.5, 0, 50, 0, 'smooth'], [1.5, 0, 60, 0], [1.7, 0, 30, 0, 'smooth'], [3.0, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.5, 0, -50, 0, 'smooth'], [1.5, 0, -60, 0], [1.7, 0, -30, 0, 'smooth'], [3.0, 0, 0, 0, 'smooth']] }),
    ...T({ rotation: [[0, 0, 0, 0], [0.5, 0, 0, 30, 'smooth'], ...sh(0.6, 1.3, 0.1, 6, 2, [0, 0, 30]), [1.5, 0, 0, 44], [3.0, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.5, 0, 0, -30, 'smooth'], ...sh(0.6, 1.3, 0.1, -6, 2, [0, 0, -30]), [1.5, 0, 0, -44], [3.0, 0, 0, 0, 'smooth']] }),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
