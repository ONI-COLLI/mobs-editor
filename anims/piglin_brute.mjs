// Риг и анимации для скалк-пиглина-громилы (топор в правой руке, щупы и уши на голове, рёбра на спине).
// Имена совпадают с sculk_piglin_brute из MoggersAbyss (длительности кратны 0.05 с — шагу ключей редактора): idle, walk, attack, warcry, spawn, hurt, death.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/piglin_brute.mjs
//
// Плагин (mobs/sculk_piglin.yml): attack — по событию удара (урон уже нанесён, поэтому рубящий удар быстрый);
// warcry — раз в 5 с, если цель ближе 13 блоков и видна: пиглин стоит 20 тиков (1 с) и ревёт.
// SculkPiglinEquipment даёт незеритовый топор в главную руку — кость ri_axe показывает его (BetterModel ri_*).
// right_arm стоит на +X. Висящая рука: Z+ уводит к +X (правую наружу); у поднятой руки знак меняется.

export default async (editor) => {
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const info = editor.info();
  const names = new Set(info.bones.flatMap(all).map((b) => b.name));
  const cubes = new Set(info.bones.flatMap(all).flatMap((b) => (b.cubes || []).map((c) => c.name)));
  const head = names.has('h_head') ? 'h_head' : names.has('hi_head') ? 'hi_head' : 'head';

  editor.batch(() => {
    // Корень у пяток (z=2): при смерти громила падает навзничь и ложится спиной на землю.
    if (!names.has('root')) editor.addBone({ name: 'root', origin: [0, 0, 2] });
    editor.setBone('body', { parent: 'root', origin: [0, 12, 0] });
    editor.setBone(head, { parent: 'body' });
    for (const arm of ['right_arm', 'left_arm']) editor.setBone(arm, { parent: 'body' });
    for (const leg of ['right_leg', 'left_leg']) editor.setBone(leg, { parent: 'root' });
    if (!names.has('ri_axe')) editor.addBone({ name: 'ri_axe', parent: 'right_arm', origin: [6, 12, -0.5] });
    for (const [side, x] of [['right', 3], ['left', -3]]) {
      const bone = `ribs_${side}`;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: 'body', origin: [x, 20, 3] });
      for (const c of [`rib_${side}_1`, `rib_${side}_2`]) if (cubes.has(c)) editor.setCube(c, { bone });
    }
  });

  for (const a of ['idle', 'walk', 'attack', 'warcry', 'spawn', 'hurt', 'death'])
    if (editor.listAnimations().some((x) => (x.name ?? x) === a)) editor.removeAnimation(a);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const H = head;
  // feel_left стоит на +X, feel_right на −X; left_ear на −X, right_ear на +X
  const FE = (px, nx) => ({ feel_left: px, feel_right: nx });
  const EA = (px, nx) => ({ right_ear: px, left_ear: nx });
  const RB = (px, nx) => ({ ribs_right: px, ribs_left: nx });
  const loop = (len, a, b) => ({ rotation: [[0, ...a], [len / 2, ...b, 'smooth'], [len, ...a, 'smooth']] });
  const AXE = [18, 0, 6]; // топор чуть впереди

  // --- idle: тяжело дышит, плечи ходят, уши подёргиваются, щупы покачиваются ---
  add('idle', 2.0, 'loop', {
    body: loop(2.0, [-3, 0, 0], [1, 0, 0]),
    [H]: { rotation: [[0, 2, 0, 0], [0.6, 2, 0, 0], [0.75, 6, 0, 0], [0.9, 2, 0, 0], [1.4, 0, -10, 0, 'smooth'], [2.0, 2, 0, 0, 'smooth']] },
    right_arm: loop(2.0, AXE, [AXE[0] + 5, 0, AXE[2] + 2]),
    left_arm: loop(2.0, [6, 0, -6], [10, 0, -9]),
    ...RB(loop(2.0, [0, 0, 0], [0, 14, 0]), loop(2.0, [0, 0, 0], [0, -14, 0])),
    ...EA({ rotation: [[0, 0, 0, 0], [0.75, 0, 0, 0], [0.8, 0, 0, 14], [0.9, 0, 0, 0], [2.0, 0, 0, 0]] },
      { rotation: [[0, 0, 0, 0], [1.5, 0, 0, 0], [1.55, 0, 0, -14], [1.65, 0, 0, 0], [2.0, 0, 0, 0]] }),
    ...FE(loop(2.0, [0, 0, 0], [0, 0, 8]), loop(2.0, [0, 0, 0], [0, 0, -8])),
  });

  // --- walk: тяжёлый развалистый шаг, корпус покачивается, топор качается коротко ---
  add('walk', 0.7, 'loop', {
    root: { position: [[0, 0, 0, 0], [0.15, 0, 0.6, 0, 'smooth'], [0.35, 0, 0, 0, 'smooth'], [0.5, 0, 0.6, 0, 'smooth'], [0.7, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -6, 8, 3], [0.35, -6, -8, -3, 'smooth'], [0.7, -6, 8, 3, 'smooth']] },
    [H]: { rotation: [[0, 4, -6, -2], [0.35, 4, 6, 2, 'smooth'], [0.7, 4, -6, -2, 'smooth']] },
    right_leg: loop(0.7, [30, 0, 0], [-30, 0, 0]),
    left_leg: loop(0.7, [-30, 0, 0], [30, 0, 0]),
    right_arm: loop(0.7, [AXE[0] - 12, 0, AXE[2]], [AXE[0] + 16, 0, AXE[2]]),
    left_arm: loop(0.7, [28, 0, -6], [-22, 0, -6]),
    ...EA(loop(0.7, [0, 0, -8], [0, 0, 6]), loop(0.7, [0, 0, 8], [0, 0, -6])),
    ...FE(loop(0.7, [0, 0, -8], [0, 0, 8]), loop(0.7, [0, 0, 8], [0, 0, -8])),
  });

  // --- attack: удар уже нанесён — топор коротко взлетает и рубит сверху к 0.2 с, проводка через корпус ---
  add('attack', 0.7, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.08, 8, -16, 0, 'smooth'], [0.2, -20, 14, 0], [0.35, -16, 10, 0, 'smooth'], [0.7, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.08, 6, 10, 0, 'smooth'], [0.2, -6, -8, 0], [0.7, 0, 0, 0, 'smooth']] },
    // поднятая правая рука: наружу Z−
    right_arm: { rotation: [[0, ...AXE], [0.08, 165, 0, -12, 'smooth'], [0.2, 50, 0, -4], [0.35, 30, 0, -10, 'smooth'], [0.7, ...AXE, 'smooth']] },
    left_arm: { rotation: [[0, 6, 0, -6], [0.08, 40, 0, -20, 'smooth'], [0.2, -10, 0, -14], [0.7, 6, 0, -6, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.2, -14, 0, 2], [0.7, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.2, 18, 0, -2], [0.7, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.2, 0, -0.6, -1.2], [0.7, 0, 0, 0, 'smooth']] },
    ...EA({ rotation: [[0, 0, 0, 0], [0.2, 0, 0, 16], [0.7, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.2, 0, 0, -16], [0.7, 0, 0, 0, 'smooth']] }),
  });

  // --- warcry: 1 с: набирает воздух, ревёт с запрокинутой головой, руки разведены и напряжены,
  //     рёбра, уши и щупы раскрыты, тело трясётся; в конце удар кулаком в грудь ---
  const shake = (t0, t1, a, base) => { const o = []; let s = 1; for (let t = t0; t <= t1 + 1e-6; t += 0.05, s = -s) o.push([Math.round(t * 100) / 100, base[0], base[1], base[2] + a * s]); return o; };
  add('warcry', 1.0, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.2, -12, 0, 0, 'smooth'], [0.35, 14, 0, 0], ...shake(0.4, 0.75, 1.5, [14, 0, 0]), [0.85, -6, 0, 0], [1.0, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.2, -14, 0, 0, 'smooth'], [0.35, 28, 0, 0], ...shake(0.4, 0.75, 4, [28, 0, 0]), [0.85, 0, 0, 0, 'smooth'], [1.0, 0, 0, 0]] },
    right_arm: { rotation: [[0, ...AXE], [0.2, 30, 0, 16, 'smooth'], [0.35, 40, 0, 62], [0.75, 44, 0, 66], [0.85, ...AXE, 'smooth'], [1.0, ...AXE]] },
    // левый кулак: в сторону, затем удар в грудь (Z+ ведёт левую руку внутрь)
    left_arm: { rotation: [[0, 6, 0, -6], [0.2, 30, 0, -16, 'smooth'], [0.35, 40, 0, -62], [0.75, 44, 0, -66], [0.85, 80, 0, 34], [0.9, 72, 0, 30], [1.0, 6, 0, -6, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.35, -6, 0, 8, 'smooth'], [0.85, -6, 0, 8], [1.0, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.35, -6, 0, -8, 'smooth'], [0.85, -6, 0, -8], [1.0, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.2, 0, -0.5, 0, 'smooth'], [0.35, 0, 0.3, 0], [0.85, 0, 0, 0, 'smooth'], [1.0, 0, 0, 0]] },
    ...RB({ rotation: [[0, 0, 0, 0], [0.35, 0, 55, 0, 'smooth'], [0.75, 0, 55, 0], [1.0, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.35, 0, -55, 0, 'smooth'], [0.75, 0, -55, 0], [1.0, 0, 0, 0, 'smooth']] }),
    ...EA({ rotation: [[0, 0, 0, 0], [0.35, 0, 0, 34, 'smooth'], [0.75, 0, 0, 34], [1.0, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.35, 0, 0, -34, 'smooth'], [0.75, 0, 0, -34], [1.0, 0, 0, 0, 'smooth']] }),
    ...FE({ rotation: [[0, 0, 0, 0], [0.35, 0, 0, 28, 'smooth'], ...shake(0.4, 0.75, 5, [0, 0, 28]), [1.0, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.35, 0, 0, -28, 'smooth'], ...shake(0.4, 0.75, -5, [0, 0, -28]), [1.0, 0, 0, 0, 'smooth']] }),
  });

  // --- spawn: поднимается из приседа, встряхивает головой и фыркает, перехватывает топор ---
  add('spawn', 0.7, 'once', {
    root: { position: [[0, 0, -4, 0], [0.3, 0, 0.4, 0, 'smooth'], [0.4, 0, 0, 0, 'smooth'], [0.7, 0, 0, 0]] },
    body: { rotation: [[0, -30, 0, 0], [0.35, 4, 0, 0, 'smooth'], [0.7, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, -20, 0, 0], [0.35, 6, 0, 0, 'smooth'], [0.45, 2, 0, -10], [0.52, 2, 0, 10], [0.6, 2, 0, -6], [0.7, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 40, 0, 10], [0.35, 50, 0, 4, 'smooth'], [0.7, ...AXE, 'smooth']] },
    left_arm: { rotation: [[0, 40, 0, -10], [0.4, 6, 0, -6, 'smooth'], [0.7, 6, 0, -6]] },
    right_leg: { rotation: [[0, 40, 0, 0], [0.35, 0, 0, 0, 'smooth'], [0.7, 0, 0, 0]] },
    left_leg: { rotation: [[0, 40, 0, 0], [0.35, 0, 0, 0, 'smooth'], [0.7, 0, 0, 0]] },
    ...EA({ rotation: [[0, 0, 0, -20], [0.45, 0, 0, 20], [0.7, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 20], [0.45, 0, 0, -20], [0.7, 0, 0, 0, 'smooth']] }),
  });

  // --- hurt: отшатывается, мотнув головой ---
  add('hurt', 0.35, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.08, 10, 0, 4], [0.35, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.08, 14, 12, 0], [0.35, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, ...AXE], [0.08, AXE[0] - 16, 0, AXE[2] + 10], [0.35, ...AXE, 'smooth']] },
    left_arm: { rotation: [[0, 6, 0, -6], [0.08, -10, 0, -16], [0.35, 6, 0, -6, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.08, 0, 0, 1], [0.35, 0, 0, 0, 'smooth']] },
    ...EA({ rotation: [[0, 0, 0, 0], [0.08, 0, 0, -18], [0.35, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.08, 0, 0, 18], [0.35, 0, 0, 0, 'smooth']] }),
  });

  // --- death: шатается, роняет руки и падает навзничь на спину (вокруг пяток), остаётся лежать ---
  add('death', 0.9, 'hold', {
    root: {
      rotation: [[0, 0, 0, 0], [0.25, -8, 0, 4, 'smooth'], [0.4, -4, 0, 0, 'smooth'], [0.55, 30, 0, 0], [0.7, 70, 0, 0], [0.78, 90, 0, 0], [0.84, 84, 0, 0], [0.9, 90, 0, 0, 'smooth']],
      // затылок выступает за спину на 2 px — поднимаем лежащее тело на 2 (шипы на спине — плоская пластина)
      position: [[0, 0, 0, 0], [0.55, 0, 0.7, 0], [0.78, 0, 2, 0], [0.9, 0, 2, 0]],
    },
    // лёжа на спине голова прижата подбородком к груди (X−), иначе затылок уходит в землю
    [H]: { rotation: [[0, 0, 0, 0], [0.4, -10, 0, 0, 'smooth'], [0.78, -20, 16, 0, 'smooth'], [0.9, -16, 20, 0, 'smooth']] },
    right_arm: { rotation: [[0, ...AXE], [0.4, 0, 0, 14, 'smooth'], [0.78, 150, 0, -40, 'smooth'], [0.9, 160, 0, -46, 'smooth']] },
    left_arm: { rotation: [[0, 6, 0, -6], [0.4, 0, 0, -14, 'smooth'], [0.78, 150, 0, 40, 'smooth'], [0.9, 160, 0, 46, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.78, 10, 0, 8, 'smooth'], [0.9, 12, 0, 10, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.78, -6, 0, -8, 'smooth'], [0.9, -4, 0, -10, 'smooth']] },
    ...FE({ rotation: [[0, 0, 0, 0], [0.9, 0, 0, 40, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.9, 0, 0, -40, 'smooth']] }),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
