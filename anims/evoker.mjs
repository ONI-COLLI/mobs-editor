// Риг и анимации для скалк-вызывателя (эвокер в мантии с капюшоном и светящейся руной, рёбра на спине, усики).
// MoggersAbyss (SculkRaiders, роль EVOKER; EvokerSpell, 1 тик = 1 шаг) запускает: idle, walk (отступает, если игрок
// ближе 5 блоков), cast — 60 тиков (3 с): на 30-м (1.5 с) из земли выходят клыки (кольцами вокруг себя или дорожкой
// к цели); удар до 1.5 с сбивает заклинание. hurt и death — общие.
// dash, charge, recover, attack, aim, fire — общий набор рейдеров (плагин даёт его каждой модели), вызывателю
// не нужны, но сделаны в его стиле с теми же таймингами, что у поборника и разбойника.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/evoker.mjs
//
// right_arm стоит на −X, left_arm на +X. Висящая рука: right наружу Z−, left наружу Z+; у поднятой знаки меняются.
// Мантия закрывает ноги до y≈5.6 — шаги делаем короче, чтобы ноги не прорезали полы.

export default async (editor) => {
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const info = editor.info();
  const names = new Set(info.bones.flatMap(all).map((b) => b.name));
  const cubes = new Set(info.bones.flatMap(all).flatMap((b) => (b.cubes || []).map((c) => c.name)));
  const H = names.has('h_head') ? 'h_head' : 'hi_head';

  editor.batch(() => {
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

  const ALL = ['idle', 'walk', 'cast', 'hurt', 'death', 'charge', 'dash', 'recover', 'attack', 'aim', 'fire'];
  for (const a of ALL) if (editor.listAnimations().some((x) => (x.name ?? x) === a)) editor.removeAnimation(a);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const T = (px, nx) => ({ tendril_right_bone: px, tendril_left_bone: nx });
  const RB = (px, nx) => ({ ribs_right: px, ribs_left: nx });
  const loop = (len, a, b) => ({ rotation: [[0, ...a], [len / 2, ...b, 'smooth'], [len, ...a, 'smooth']] });
  const Z = [0, 0, 0];
  const sh = (t0, t1, step, a, axis, base) => {
    const o = []; let s = 1;
    for (let t = t0; t <= t1 + 1e-6; t += step, s = -s) { const v = [...base]; v[axis] += a * s; o.push([Math.round(t * 100) / 100, ...v]); }
    return o;
  };
  // обе руки: [правая (−X), левая (+X)] с зеркальными Z
  const arms = (keys) => ({
    right_arm: { rotation: keys.map(([t, x, y, z, e]) => (e ? [t, x, y, z, e] : [t, x, y, z])) },
    left_arm: { rotation: keys.map(([t, x, y, z, e]) => (e ? [t, x, -y, -z, e] : [t, x, -y, -z])) },
  });

  // --- idle: руки сложены перед мантией, слегка покачивается, руна дышит вместе с рёбрами, голова в капюшоне поворачивается ---
  add('idle', 2.4, 'loop', {
    body: loop(2.4, [0, 0, 0], [2, 0, 0]),
    [H]: { rotation: [[0, 0, 0, 0], [0.6, -4, 14, 0, 'smooth'], [1.1, -4, 14, 0], [1.7, -4, -12, 0, 'smooth'], [2.4, 0, 0, 0, 'smooth']] },
    // руки сведены к животу (наружу у правой Z−, значит внутрь Z+)
    ...arms([[0, 40, 0, 22], [1.2, 44, 0, 24, 'smooth'], [2.4, 40, 0, 22, 'smooth']]),
    root: { position: [[0, 0, 0, 0], [1.2, 0, 0.3, 0, 'smooth'], [2.4, 0, 0, 0, 'smooth']] },
    ...RB(loop(2.4, Z, [0, 14, 0]), loop(2.4, Z, [0, -14, 0])),
    ...T(loop(2.4, Z, [0, 0, 10]), loop(2.4, Z, [0, 0, -10])),
  });

  // --- walk: короткий скользящий шаг под мантией, руки сложены, полы не прорезаются ---
  add('walk', 0.8, 'loop', {
    root: { position: [[0, 0, 0, 0], [0.2, 0, 0.4, 0, 'smooth'], [0.4, 0, 0, 0, 'smooth'], [0.6, 0, 0.4, 0, 'smooth'], [0.8, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -3, 4, 0], [0.4, -3, -4, 0, 'smooth'], [0.8, -3, 4, 0, 'smooth']] },
    [H]: { rotation: [[0, 4, -4, 0], [0.4, 4, 4, 0, 'smooth'], [0.8, 4, -4, 0, 'smooth']] },
    right_leg: loop(0.8, [16, 0, 0], [-16, 0, 0]),
    left_leg: loop(0.8, [-16, 0, 0], [16, 0, 0]),
    ...arms([[0, 36, 0, 20], [0.4, 40, 0, 20, 'smooth'], [0.8, 36, 0, 20, 'smooth']]),
    ...T(loop(0.8, [0, 0, -6], [0, 0, 6]), loop(0.8, [0, 0, 6], [0, 0, -6])),
  });

  // --- cast (3 с): 0–1.5 поднимает руки в стороны и вверх, копит силу — парит, голова запрокинута, рёбра и усики
  //     раскрыты, дрожит; на 1.5 с обрушивает руки вниз-вперёд, вызывая клыки; держит призыв и к 3 с опускает руки ---
  add('cast', 3.0, 'once', {
    root: { position: [[0, 0, 0, 0], [0.6, 0, 1.2, 0, 'smooth'], [1.3, 0, 1.6, 0, 'smooth'], [1.5, 0, 0, -0.6], [2.6, 0, 0, -0.6], [3.0, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, 0, 0, 0], [0.6, 10, 0, 0, 'smooth'], ...sh(0.8, 1.35, 0.05, 1, 2, [12, 0, 0]), [1.5, -24, 0, 0], [1.7, -20, 0, 0, 'smooth'], [2.6, -18, 0, 0], [3.0, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.6, 20, 0, 0, 'smooth'], ...sh(0.8, 1.35, 0.05, 3, 2, [24, 0, 0]), [1.5, -12, 0, 0], [2.6, -16, 0, 0, 'smooth'], [3.0, 0, 0, 0, 'smooth']] },
    // поднятая правая рука: наружу Z+; на призыве ладони вперёд-вниз и дрожат
    ...arms([[0, 0, 0, 0], [0.6, 150, 0, 50, 'smooth'], [1.3, 165, 0, 40, 'smooth'], [1.5, 60, 0, -6], ...sh(1.6, 2.5, 0.1, 3, 0, [58, 0, -6]), [3.0, 0, 0, 0, 'smooth']]),
    right_leg: { rotation: [[0, 0, 0, 0], [0.6, 0, 0, -4, 'smooth'], [1.5, -8, 0, -4], [2.6, -8, 0, -4], [3.0, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.6, 0, 0, 4, 'smooth'], [1.5, 14, 0, 4], [2.6, 14, 0, 4], [3.0, 0, 0, 0, 'smooth']] },
    ...RB({ rotation: [[0, 0, 0, 0], [0.6, 0, 50, 0, 'smooth'], [1.5, 0, 64, 0], [1.7, 0, 34, 0, 'smooth'], [3.0, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.6, 0, -50, 0, 'smooth'], [1.5, 0, -64, 0], [1.7, 0, -34, 0, 'smooth'], [3.0, 0, 0, 0, 'smooth']] }),
    ...T({ rotation: [[0, 0, 0, 0], [0.6, 0, 0, 34, 'smooth'], ...sh(0.8, 1.35, 0.05, 6, 2, [0, 0, 34]), [1.5, 20, 0, 44], [3.0, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.6, 0, 0, -34, 'smooth'], ...sh(0.8, 1.35, 0.05, -6, 2, [0, 0, -34]), [1.5, 20, 0, -44], [3.0, 0, 0, 0, 'smooth']] }),
  });

  // --- hurt: вздрагивает, руки расходятся ---
  add('hurt', 0.3, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.06, 10, 0, 4], [0.3, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.06, 12, 10, 0], [0.3, 0, 0, 0, 'smooth']] },
    ...arms([[0, 40, 0, 22], [0.06, 20, 0, -14], [0.3, 40, 0, 22, 'smooth']]),
    root: { position: [[0, 0, 0, 0], [0.06, 0, 0, 1], [0.3, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [0.06, 0, 0, -20], [0.3, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.06, 0, 0, 20], [0.3, 0, 0, 0, 'smooth']] }),
  });

  // --- death: хватается за грудь, оседает и падает навзничь (вокруг пяток), руки раскинуты ---
  add('death', 1.0, 'hold', {
    root: {
      rotation: [[0, 0, 0, 0], [0.3, -8, 0, 5, 'smooth'], [0.45, -4, 0, 0, 'smooth'], [0.6, 30, 0, 0], [0.75, 70, 0, 0], [0.85, 90, 0, 0], [0.92, 84, 0, 0], [1.0, 90, 0, 0, 'smooth']],
      position: [[0, 0, 0, 0], [0.6, 0, 0.7, 0], [0.85, 0, 2, 0], [1.0, 0, 2, 0]],
    },
    [H]: { rotation: [[0, 0, 0, 0], [0.45, -12, 0, 0, 'smooth'], [0.85, -20, 18, 0, 'smooth'], [1.0, -18, 22, 0, 'smooth']] },
    ...arms([[0, 40, 0, 22], [0.3, 70, 0, 30, 'smooth'], [0.85, 150, 0, 50, 'smooth'], [1.0, 160, 0, 56, 'smooth']]),
    right_leg: { rotation: [[0, 0, 0, 0], [0.85, 8, 0, -6, 'smooth'], [1.0, 10, 0, -8, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.85, -4, 0, 6, 'smooth'], [1.0, -2, 0, 8, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [1.0, 0, 0, 30, 'smooth']] }, { rotation: [[0, 0, 0, 0], [1.0, 0, 0, -30, 'smooth']] }),
  });

  // ===== общий набор рейдеров, вызывателю не нужен =====
  // --- charge (0.9 с): сгибается, правой рукой собирает силу у земли, левой указывает вперёд ---
  add('charge', 0.9, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.3, -20, 0, 0, 'smooth'], [0.9, -24, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.3, 12, 0, 0, 'smooth'], [0.9, 16, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.3, 20, 0, -30, 'smooth'], ...sh(0.4, 0.9, 0.1, 4, 2, [20, 0, -30])] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.3, 85, 0, 0, 'smooth'], [0.9, 88, 0, 0]] },
    root: { position: [[0, 0, 0, 0], [0.3, 0, -0.6, 0, 'smooth'], [0.9, 0, -0.8, 0]] },
    ...RB({ rotation: [[0, 0, 0, 0], [0.9, 0, 26, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.9, 0, -26, 0, 'smooth']] }),
    ...T({ rotation: [[0, 0, 0, 0], [0.9, 30, 0, 10, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.9, 30, 0, -10, 'smooth']] }),
  });

  // --- dash (петля 0.3 с): скользит вперёд над землёй, полы мантии и руки отброшены назад ---
  add('dash', 0.3, 'loop', {
    root: { position: [[0, 0, 1.2, 0], [0.15, 0, 1.6, 0, 'smooth'], [0.3, 0, 1.2, 0, 'smooth']] },
    body: { rotation: [[0, -22, 0, 0], [0.3, -22, 0, 0]] },
    [H]: { rotation: [[0, 18, 0, 0], [0.3, 18, 0, 0]] },
    right_leg: { rotation: [[0, -20, 0, 0], [0.3, -20, 0, 0]] },
    left_leg: { rotation: [[0, -26, 0, 0], [0.3, -26, 0, 0]] },
    ...arms([[0, -40, 0, -16], [0.15, -44, 0, -18, 'smooth'], [0.3, -40, 0, -16, 'smooth']]),
    ...RB({ rotation: [[0, 0, 30, 0], [0.3, 0, 30, 0]] }, { rotation: [[0, 0, -30, 0], [0.3, 0, -30, 0]] }),
    ...T({ rotation: [[0, 40, 0, 6], [0.15, 46, 0, 4, 'smooth'], [0.3, 40, 0, 6, 'smooth']] }, { rotation: [[0, 40, 0, -6], [0.15, 46, 0, -4, 'smooth'], [0.3, 40, 0, -6, 'smooth']] }),
  });

  // --- recover (0.9 с): приземляется после скольжения, покачивается, складывает руки ---
  add('recover', 0.9, 'once', {
    root: { position: [[0, 0, 1.2, 0], [0.15, 0, -0.6, 0], [0.35, 0, 0, 0, 'smooth'], [0.9, 0, 0, 0]] },
    body: { rotation: [[0, -22, 0, 0], [0.15, -8, 0, 6], [0.35, -12, 0, -4, 'smooth'], [0.9, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 18, 0, 0], [0.15, 0, 8, 0], [0.9, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, -20, 0, 0], [0.15, 10, 0, 0], [0.9, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, -26, 0, 0], [0.15, -6, 0, 0], [0.9, 0, 0, 0, 'smooth']] },
    ...arms([[0, -40, 0, -16], [0.15, 10, 0, -30], [0.5, 30, 0, 10, 'smooth'], [0.9, 40, 0, 22, 'smooth']]),
    ...T({ rotation: [[0, 40, 0, 6], [0.3, 0, 0, -10, 'smooth'], [0.9, 0, 0, 0, 'smooth']] }, { rotation: [[0, 40, 0, -6], [0.3, 0, 0, 10, 'smooth'], [0.9, 0, 0, 0, 'smooth']] }),
  });

  // --- attack (0.8 с): толкает воздух обеими ладонями — удар волной на 0.4 с ---
  add('attack', 0.8, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.25, 10, 0, 0, 'smooth'], [0.4, -18, 0, 0], [0.8, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.25, 8, 0, 0, 'smooth'], [0.4, -8, 0, 0], [0.8, 0, 0, 0, 'smooth']] },
    ...arms([[0, 40, 0, 22], [0.25, 60, 0, 30, 'smooth'], [0.4, 92, 0, 8], [0.55, 88, 0, 8, 'smooth'], [0.8, 40, 0, 22, 'smooth']]),
    right_leg: { rotation: [[0, 0, 0, 0], [0.4, -12, 0, 0], [0.8, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.4, 16, 0, 0], [0.8, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.25, 0, 0, 0.6, 'smooth'], [0.4, 0, 0, -1], [0.8, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [0.4, 0, 0, 24], [0.8, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.4, 0, 0, -24], [0.8, 0, 0, 0, 'smooth']] }),
  });

  // --- aim (1.1 с): вытягивает правую руку к цели, левую прижимает к руне, тянется вперёд ---
  add('aim', 1.1, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.4, -6, 8, 0, 'smooth'], [1.1, -8, 8, 0]] },
    [H]: { rotation: [[0, 0, 0, 0], [0.4, -2, -8, 0, 'smooth'], [1.1, -4, -8, 0]] },
    right_arm: { rotation: [[0, 40, 0, 22], [0.4, 90, 0, 4, 'smooth'], ...sh(0.6, 1.1, 0.1, 2, 0, [90, 0, 4])] },
    left_arm: { rotation: [[0, 40, 0, -22], [0.4, 50, 0, -34, 'smooth'], [1.1, 50, 0, -34]] },
    ...T({ rotation: [[0, 0, 0, 0], [1.1, 0, 0, 20, 'smooth']] }, { rotation: [[0, 0, 0, 0], [1.1, 0, 0, -20, 'smooth']] }),
  });

  // --- fire (0.5 с): резкий взмах вытянутой рукой и возврат ---
  add('fire', 0.5, 'once', {
    body: { rotation: [[0, -8, 8, 0], [0.08, 4, -6, 0], [0.5, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, -4, -8, 0], [0.08, 6, 0, 0], [0.5, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 90, 0, 4], [0.08, 110, 0, 20], [0.5, 40, 0, 22, 'smooth']] },
    left_arm: { rotation: [[0, 50, 0, -34], [0.5, 40, 0, -22, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.08, 0, 0, 0.6], [0.5, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 20], [0.08, 0, 0, 30], [0.5, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, -20], [0.08, 0, 0, -30], [0.5, 0, 0, 0, 'smooth']] }),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
