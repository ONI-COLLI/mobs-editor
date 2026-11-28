// Анимации для слепого скалк-эндермена (рёбра и сердце, усики, сенсоры-щупы, длинные руки с локтями).
// Риг уже есть в модели (root → body → hi_head, руки с предплечьями, ноги от root); скрипт добавляет кости
// усикам и рёбрам и переписывает анимации, которые играет плагин. scream, alert, listen, teleport плагин
// не запускает — их скрипт не трогает.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/enderman.mjs
//
// MoggersAbyss (SculkEndermanHearing), тайминги в тиках сервера:
//   rage 40 (2 с) — услышал звук; run/search — бежит к звуку и ищет на месте; attack — удар на 14-м тике (0.7 с),
//   конец на 30-м (1.5 с); sound_teleport 8 (0.4 с) до телепорта; retreat 12 (0.6 с) и телепорт;
//   stalk_wait/stalk_walk — преследует помеченного игрока. idle, walk, hurt, spawn, death — общие.
// ВНИМАНИЕ: в этой модели left_arm стоит на +X, right_arm на −X (как у ванильного эндермена).
// Висящая рука: Z+ уводит конечность к +X, то есть left_arm наружу, right_arm внутрь.

const rad = (d) => (d * Math.PI) / 180;
const r1 = (v) => Math.round(v * 10) / 10;

export default async (editor) => {
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const info = editor.info();
  const names = new Set(info.bones.flatMap(all).map((b) => b.name));
  const cubes = new Set(info.bones.flatMap(all).flatMap((b) => (b.cubes || []).map((c) => c.name)));
  editor.batch(() => {
    for (const [side, x] of [['right', 4], ['left', -4]]) {
      const cube = `tendril_${side}`, bone = `tendril_${side}_bone`;
      if (!cubes.has(cube)) continue;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: 'hi_head', origin: [x, 46, 0] });
      editor.setCube(cube, { bone });
    }
    for (const [side, x] of [['right', 3], ['left', -3]]) {
      const bone = `ribs_${side}`;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: 'body', origin: [x, 38, 3] });
      for (const c of [`rib_${side}_1`, `rib_${side}_2`]) if (cubes.has(c)) editor.setCube(c, { bone });
    }
  });

  const used = ['idle', 'walk', 'run', 'stalk_wait', 'stalk_walk', 'search', 'rage', 'attack', 'sound_teleport', 'retreat', 'hurt', 'spawn', 'death'];
  for (const a of used) if (editor.listAnimations().some((x) => (x.name ?? x) === a)) editor.removeAnimation(a);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  // tendril_right стоит на +X (наружу Z+), tendril_left на −X (наружу Z−)
  const T = (r, l) => ({ tendril_right_bone: r, tendril_left_bone: l });
  const R = (r, l) => ({ ribs_right: r, ribs_left: l }); // рёбра на спине раскрываются по Y
  const F = (l, r) => ({ left_feelers: l, right_feelers: r });
  const still = (len, v) => ({ rotation: [[0, ...v], [len, ...v]] });
  const loop3 = (len, a, b) => ({ rotation: [[0, ...a], [len / 2, ...b, 'smooth'], [len, ...a, 'smooth']] });

  // --- idle: стоит во весь рост, медленно поворачивает слепую голову, щупы и усики подрагивают, рёбра «дышат» ---
  add('idle', 3.6, 'loop', {
    body: loop3(3.6, [-2, 0, 0], [0, 0, 0]),
    hi_head: { rotation: [[0, 0, 0, 0], [0.9, -4, 22, 0, 'smooth'], [1.5, -4, 22, 0], [2.4, -4, -18, 6, 'smooth'], [3.0, -4, -18, 6], [3.6, 0, 0, 0, 'smooth']] },
    left_arm: loop3(3.6, [4, 0, 3], [8, 0, 5]), right_arm: loop3(3.6, [8, 0, -3], [4, 0, -5]),
    left_forearm: loop3(3.6, [6, 0, 0], [12, 0, 0]), right_forearm: loop3(3.6, [12, 0, 0], [6, 0, 0]),
    ...R(loop3(3.6, [0, 0, 0], [0, 16, 0]), loop3(3.6, [0, 0, 0], [0, -16, 0])),
    ...F({ rotation: [[0, 0, 0, 0], [1.0, 0, 0, 14, 'smooth'], [1.1, 0, 0, 4], [1.2, 0, 0, 14], [3.6, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [2.5, 0, 0, -14, 'smooth'], [2.6, 0, 0, -4], [2.7, 0, 0, -14], [3.6, 0, 0, 0, 'smooth']] }),
    ...T(loop3(3.6, [0, 0, 0], [0, 0, 10]), loop3(3.6, [0, 0, 0], [0, 0, -10])),
  });

  // --- walk: длинный неторопливый шаг, руки покачиваются, локти слегка согнуты ---
  const stride = (len, leg, arm, fore, lean, bob) => ({
    root: { position: [[0, 0, 0, 0], [len / 4, 0, bob, 0, 'smooth'], [len / 2, 0, 0, 0, 'smooth'], [len * 3 / 4, 0, bob, 0, 'smooth'], [len, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, lean, 4, 0], [len / 2, lean, -4, 0, 'smooth'], [len, lean, 4, 0, 'smooth']] },
    left_leg: loop3(len, [leg, 0, 0], [-leg, 0, 0]), right_leg: loop3(len, [-leg, 0, 0], [leg, 0, 0]),
    left_arm: loop3(len, [-arm, 0, 4], [arm, 0, 4]), right_arm: loop3(len, [arm, 0, -4], [-arm, 0, -4]),
    left_forearm: loop3(len, [fore, 0, 0], [fore + 14, 0, 0]), right_forearm: loop3(len, [fore + 14, 0, 0], [fore, 0, 0]),
  });
  add('walk', 1.3, 'loop', {
    ...stride(1.3, 22, 16, 8, -4, 0.8),
    hi_head: loop3(1.3, [2, -4, 0], [2, 4, 0]),
    ...T(loop3(1.3, [0, 0, -6], [0, 0, 6]), loop3(1.3, [0, 0, 6], [0, 0, -6])),
  });

  // --- run: бег к звуку: корпус низко, голова вытянута вперёд, руки длинно отмахивают назад ---
  add('run', 0.65, 'loop', {
    ...stride(0.65, 38, 40, 30, -28, 2),
    hi_head: { rotation: [[0, 20, 0, 0], [0.325, 24, 0, 0, 'smooth'], [0.65, 20, 0, 0, 'smooth']] },
    ...F(still(0.65, [-30, 0, 10]), still(0.65, [-30, 0, -10])),
    ...T(still(0.65, [30, 0, 10]), still(0.65, [30, 0, -10])),
    ...R(loop3(0.65, [0, 10, 0], [0, 20, 0]), loop3(0.65, [0, -10, 0], [0, -20, 0])),
  });

  // --- stalk_wait: замер, сгорбившись; голова склонена набок — слушает; когти подняты перед собой ---
  add('stalk_wait', 3.6, 'loop', {
    body: loop3(3.6, [-14, 0, 0], [-12, 0, 0]),
    hi_head: { rotation: [[0, 10, 0, 18], [1.6, 10, 0, 18], [1.8, 10, 6, -10, 'smooth'], [3.2, 10, 6, -10], [3.6, 10, 0, 18, 'smooth']] },
    left_arm: loop3(3.6, [24, 0, 8], [28, 0, 8]), right_arm: loop3(3.6, [28, 0, -8], [24, 0, -8]),
    left_forearm: loop3(3.6, [56, 0, 0], [62, 0, 0]), right_forearm: loop3(3.6, [62, 0, 0], [56, 0, 0]),
    left_leg: still(3.6, [-6, 0, 2]), right_leg: still(3.6, [10, 0, -2]),
    root: still(3.6, [0, 0, 0]),
    ...F({ rotation: [[0, 0, 0, 10], [1.65, 0, 0, 10], [1.7, 0, 0, 24], [1.75, 0, 0, 10], [3.6, 0, 0, 10]] },
      { rotation: [[0, 0, 0, -10], [3.25, 0, 0, -10], [3.3, 0, 0, -24], [3.35, 0, 0, -10], [3.6, 0, 0, -10]] }),
    ...T(still(3.6, [0, 0, 14]), still(3.6, [0, 0, -14])),
  });

  // --- stalk_walk: крадётся: высокий медленный шаг, сгорблен, когти впереди почти не качаются ---
  add('stalk_walk', 1.3, 'loop', {
    root: { position: [[0, 0, -0.6, 0], [0.325, 0, 0, 0, 'smooth'], [0.65, 0, -0.6, 0, 'smooth'], [0.975, 0, 0, 0, 'smooth'], [1.3, 0, -0.6, 0, 'smooth']] },
    body: { rotation: [[0, -16, 3, 0], [0.65, -16, -3, 0, 'smooth'], [1.3, -16, 3, 0, 'smooth']] },
    hi_head: loop3(1.3, [12, 4, 6], [12, -4, -6]),
    left_leg: loop3(1.3, [26, 0, 0], [-18, 0, 0]), right_leg: loop3(1.3, [-18, 0, 0], [26, 0, 0]),
    left_arm: loop3(1.3, [22, 0, 8], [30, 0, 8]), right_arm: loop3(1.3, [30, 0, -8], [22, 0, -8]),
    left_forearm: still(1.3, [58, 0, 0]), right_forearm: still(1.3, [58, 0, 0]),
    ...T(still(1.3, [0, 0, 12]), still(1.3, [0, 0, -12])),
  });

  // --- search: на месте звука водит головой у земли, одна рука шарит перед собой, щупы раскрыты ---
  add('search', 2.8, 'loop', {
    body: { rotation: [[0, -20, 0, 0], [0.7, -24, 16, 0, 'smooth'], [1.4, -20, 0, 0, 'smooth'], [2.1, -24, -16, 0, 'smooth'], [2.8, -20, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 4, 0, 0], [0.7, 0, 26, 10, 'smooth'], [1.4, 4, 0, 0, 'smooth'], [2.1, 0, -26, -10, 'smooth'], [2.8, 4, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 30, 0, 6], [0.7, 56, 0, -6, 'smooth'], [1.4, 30, 0, 6, 'smooth'], [2.8, 30, 0, 6]] },
    left_forearm: { rotation: [[0, 30, 0, 0], [0.7, 18, 0, 0, 'smooth'], [1.4, 30, 0, 0, 'smooth'], [2.8, 30, 0, 0]] },
    right_arm: { rotation: [[0, 30, 0, -6], [1.4, 30, 0, -6], [2.1, 56, 0, 6, 'smooth'], [2.8, 30, 0, -6, 'smooth']] },
    right_forearm: { rotation: [[0, 30, 0, 0], [1.4, 30, 0, 0], [2.1, 18, 0, 0, 'smooth'], [2.8, 30, 0, 0, 'smooth']] },
    left_leg: still(2.8, [-8, 0, 4]), right_leg: still(2.8, [12, 0, -4]),
    ...F(loop3(2.8, [0, 0, 20], [0, 0, 32]), loop3(2.8, [0, 0, -20], [0, 0, -32])),
    ...T(loop3(2.8, [0, 0, 16], [0, 0, 26]), loop3(2.8, [0, 0, -16], [0, 0, -26])),
  });

  // --- rage: услышал — дёргает голову к звуку, выгибается и ревёт, руки в стороны, рёбра и усики раскрыты,
  //     трясётся; к 2 с припадает вперёд перед рывком ---
  const shake = (t0, t1, a, base) => {
    const out = []; let s = 1;
    for (let t = t0; t <= t1 + 1e-6; t += 0.1, s = -s) out.push([r1(t), base[0], base[1], base[2] + a * s]);
    return out;
  };
  add('rage', 2.0, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.15, -10, 0, 0], [0.45, 16, 0, 0, 'smooth'], ...shake(0.6, 1.5, 2, [16, 0, 0]), [1.8, -20, 0, 0, 'smooth'], [2.0, -24, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.12, -6, 30, 0], [0.25, -6, 0, 0, 'smooth'], [0.45, 30, 0, 0, 'smooth'], ...shake(0.6, 1.5, 5, [30, 0, 0]), [1.8, 10, 0, 0, 'smooth'], [2.0, 14, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 4, 0, 3], [0.45, 10, 0, 70, 'smooth'], [1.5, 14, 0, 74], [1.8, 30, 0, 14, 'smooth'], [2.0, 34, 0, 8, 'smooth']] },
    right_arm: { rotation: [[0, 8, 0, -3], [0.45, 10, 0, -70, 'smooth'], [1.5, 14, 0, -74], [1.8, 30, 0, -14, 'smooth'], [2.0, 34, 0, -8, 'smooth']] },
    left_forearm: { rotation: [[0, 6, 0, 0], [0.45, 50, 0, 0, 'smooth'], [1.5, 56, 0, 0], [2.0, 30, 0, 0, 'smooth']] },
    right_forearm: { rotation: [[0, 6, 0, 0], [0.45, 50, 0, 0, 'smooth'], [1.5, 56, 0, 0], [2.0, 30, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.45, -6, 0, 6, 'smooth'], [1.8, -6, 0, 6], [2.0, 14, 0, 2, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.45, -6, 0, -6, 'smooth'], [1.8, -6, 0, -6], [2.0, -20, 0, -2, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.45, 0, -1, 0, 'smooth'], [1.8, 0, -1, 0], [2.0, 0, -1.6, 0, 'smooth']] },
    ...R({ rotation: [[0, 0, 0, 0], [0.45, 0, 55, 0, 'smooth'], [1.5, 0, 55, 0], [2.0, 0, 20, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.45, 0, -55, 0, 'smooth'], [1.5, 0, -55, 0], [2.0, 0, -20, 0, 'smooth']] }),
    ...F({ rotation: [[0, 0, 0, 0], [0.45, 0, 0, 40, 'smooth'], [1.5, 0, 0, 40], [2.0, -30, 0, 10, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.45, 0, 0, -40, 'smooth'], [1.5, 0, 0, -40], [2.0, -30, 0, -10, 'smooth']] }),
    ...T({ rotation: [[0, 0, 0, 0], [0.45, 0, 0, 40, 'smooth'], ...shake(0.6, 1.5, 6, [0, 0, 40]), [2.0, 30, 0, 10, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.45, 0, 0, -40, 'smooth'], ...shake(0.6, 1.5, -6, [0, 0, -40]), [2.0, 30, 0, -10, 'smooth']] }),
  });

  // --- attack: обе руки взлетают над головой, удар когтями сверху на 0.7 с, медленный возврат к 1.5 с ---
  add('attack', 1.5, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.5, 12, 0, 0, 'smooth'], [0.6, 12, 0, 0], [0.7, -30, 0, 0], [0.95, -26, 0, 0, 'smooth'], [1.5, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.5, 14, 0, 0, 'smooth'], [0.7, -12, 0, 0], [1.5, 0, 0, 0, 'smooth']] },
    // поднятая рука: наружу left_arm Z−, right_arm Z+
    left_arm: { rotation: [[0, 4, 0, 3], [0.5, 165, 0, -14, 'smooth'], [0.6, 170, 0, -14], [0.7, 70, 0, 4], [0.95, 60, 0, 4, 'smooth'], [1.5, 4, 0, 3, 'smooth']] },
    right_arm: { rotation: [[0, 8, 0, -3], [0.5, 165, 0, 14, 'smooth'], [0.6, 170, 0, 14], [0.7, 70, 0, -4], [0.95, 60, 0, -4, 'smooth'], [1.5, 8, 0, -3, 'smooth']] },
    left_forearm: { rotation: [[0, 6, 0, 0], [0.5, -40, 0, 0, 'smooth'], [0.6, -46, 0, 0], [0.7, 24, 0, 0], [1.5, 6, 0, 0, 'smooth']] },
    right_forearm: { rotation: [[0, 6, 0, 0], [0.5, -40, 0, 0, 'smooth'], [0.6, -46, 0, 0], [0.7, 24, 0, 0], [1.5, 6, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.5, -8, 0, 0, 'smooth'], [0.7, 18, 0, 0], [1.5, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.5, 4, 0, 0, 'smooth'], [0.7, -14, 0, 0], [1.5, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.5, 0, 0.6, 0.8, 'smooth'], [0.7, 0, -1.2, -1.6], [1.5, 0, 0, 0, 'smooth']] },
    ...R({ rotation: [[0, 0, 0, 0], [0.5, 0, 30, 0, 'smooth'], [0.72, 0, 10, 0], [1.5, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.5, 0, -30, 0, 'smooth'], [0.72, 0, -10, 0], [1.5, 0, 0, 0, 'smooth']] }),
    ...T({ rotation: [[0, 0, 0, 0], [0.5, 0, 0, 24, 'smooth'], [0.7, 20, 0, -6], [1.5, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.5, 0, 0, -24, 'smooth'], [0.7, 20, 0, 6], [1.5, 0, 0, 0, 'smooth']] }),
  });

  // --- sound_teleport: сжимается, обхватывает себя руками и исчезает к 0.4 с ---
  const vanish = (t0, t1) => ({ scale: [[0, 1, 1, 1], [t0, 1, 1, 1], [t1, 0.2, 1.3, 0.2, 'smooth']] });
  add('sound_teleport', 0.4, 'once', {
    root: vanish(0.2, 0.4),
    body: { rotation: [[0, 0, 0, 0], [0.2, -24, 0, 0, 'smooth'], [0.4, -24, 0, 0]] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.2, -16, 0, 0, 'smooth'], [0.4, -16, 0, 0]] },
    left_arm: { rotation: [[0, 4, 0, 3], [0.2, 60, 0, -30, 'smooth'], [0.4, 60, 0, -30]] },
    right_arm: { rotation: [[0, 8, 0, -3], [0.2, 60, 0, 30, 'smooth'], [0.4, 60, 0, 30]] },
    left_forearm: { rotation: [[0, 6, 0, 0], [0.2, 90, 0, 0, 'smooth'], [0.4, 90, 0, 0]] },
    right_forearm: { rotation: [[0, 6, 0, 0], [0.2, 90, 0, 0, 'smooth'], [0.4, 90, 0, 0]] },
    ...T({ rotation: [[0, 0, 0, 0], [0.2, -30, 0, -10, 'smooth'], [0.4, -30, 0, -10]] },
      { rotation: [[0, 0, 0, 0], [0.2, -30, 0, 10, 'smooth'], [0.4, -30, 0, 10]] }),
  });

  // --- retreat: отшатывается, закрывает голову руками, отступает и растворяется к 0.6 с ---
  add('retreat', 0.6, 'once', {
    root: { position: [[0, 0, 0, 0], [0.3, 0, 0, 2]], ...vanish(0.35, 0.6) },
    body: { rotation: [[0, 0, 0, 0], [0.15, 12, 0, 0, 'smooth'], [0.6, 8, 0, 0]] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.15, -14, 0, 8, 'smooth'], [0.6, -14, 0, 8]] },
    left_arm: { rotation: [[0, 4, 0, 3], [0.15, 120, 0, -20, 'smooth'], [0.6, 120, 0, -20]] },
    right_arm: { rotation: [[0, 8, 0, -3], [0.15, 120, 0, 20, 'smooth'], [0.6, 120, 0, 20]] },
    left_forearm: { rotation: [[0, 6, 0, 0], [0.15, 70, 0, 0, 'smooth'], [0.6, 70, 0, 0]] },
    right_forearm: { rotation: [[0, 6, 0, 0], [0.15, 70, 0, 0, 'smooth'], [0.6, 70, 0, 0]] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.3, -18, 0, 0, 'smooth'], [0.6, -10, 0, 0]] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.3, 6, 0, 0, 'smooth'], [0.6, 4, 0, 0]] },
  });

  // --- hurt: дёргается назад, усики и щупы прижимаются ---
  add('hurt', 0.4, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.08, 12, 0, 4], [0.4, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.08, 16, 0, -8], [0.4, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 4, 0, 3], [0.08, -14, 0, 18], [0.4, 4, 0, 3, 'smooth']] },
    right_arm: { rotation: [[0, 8, 0, -3], [0.08, -14, 0, -18], [0.4, 8, 0, -3, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.08, 0, 0, 1.2], [0.4, 0, 0, 0, 'smooth']] },
    ...F({ rotation: [[0, 0, 0, 0], [0.08, 30, 0, -10], [0.4, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.08, 30, 0, 10], [0.4, 0, 0, 0, 'smooth']] }),
    ...T({ rotation: [[0, 0, 0, 0], [0.08, 0, 0, -24], [0.4, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.08, 0, 0, 24], [0.4, 0, 0, 0, 'smooth']] }),
  });

  // --- spawn: проявляется сжатым (как после телепорта), распрямляется во весь рост, раскрывает щупы ---
  add('spawn', 0.8, 'once', {
    root: { scale: [[0, 0.2, 1.3, 0.2], [0.25, 1, 1, 1, 'smooth'], [0.8, 1, 1, 1]] },
    body: { rotation: [[0, -24, 0, 0], [0.5, 4, 0, 0, 'smooth'], [0.8, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, -16, 0, 0], [0.5, 14, 0, 0, 'smooth'], [0.8, 0, 0, 0, 'smooth']] },
    left_arm: { rotation: [[0, 60, 0, -30], [0.5, 4, 0, 10, 'smooth'], [0.8, 4, 0, 3, 'smooth']] },
    right_arm: { rotation: [[0, 60, 0, 30], [0.5, 8, 0, -10, 'smooth'], [0.8, 8, 0, -3, 'smooth']] },
    left_forearm: { rotation: [[0, 90, 0, 0], [0.5, 6, 0, 0, 'smooth'], [0.8, 6, 0, 0]] },
    right_forearm: { rotation: [[0, 90, 0, 0], [0.5, 6, 0, 0, 'smooth'], [0.8, 6, 0, 0]] },
    ...F({ rotation: [[0, -30, 0, 0], [0.6, 0, 0, 30, 'smooth'], [0.8, 0, 0, 0, 'smooth']] }, { rotation: [[0, -30, 0, 0], [0.6, 0, 0, -30, 'smooth'], [0.8, 0, 0, 0, 'smooth']] }),
    ...T({ rotation: [[0, -30, 0, -10], [0.6, 0, 0, 24, 'smooth'], [0.8, 0, 0, 0, 'smooth']] }, { rotation: [[0, -30, 0, 10], [0.6, 0, 0, -24, 'smooth'], [0.8, 0, 0, 0, 'smooth']] }),
  });

  // --- death: шатается, затем падает плашмя лицом вниз, поворачиваясь вокруг ступней ---
  // root стоит в тазу (y=30); чтобы ступни не уходили в землю, для каждого кадра падения считаем смещение корня.
  const HIP = 30, LIFT = 4; // в конце модель лежит на груди и лице: передний край головы на 4 px ниже таза
  const fall = [], fallPos = [];
  const steps = [[0.35, 0], [0.45, -6], [0.55, -16], [0.65, -32], [0.75, -54], [0.85, -80], [0.9, -90], [0.95, -86], [1.0, -90]];
  for (const [t, a] of steps) {
    const th = rad(a), k = -a / 90;
    // ступня (0, -HIP, 0) относительно таза должна остаться на земле: p = (0, -HIP + HIP·cos, HIP·sin)
    fallPos.push([t, 0, r1(-HIP + HIP * Math.cos(th) + LIFT * k), r1(HIP * Math.sin(th))]);
    fall.push([t, a, 0, 0]);
  }
  add('death', 1.0, 'hold', {
    root: { rotation: [[0, 0, 0, 0], [0.2, 0, 0, 6, 'smooth'], [0.35, 0, 0, 0, 'smooth'], ...fall.slice(1)], position: [[0, 0, 0, 0], ...fallPos] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.2, 10, 0, -10, 'smooth'], [0.5, 24, 0, 0, 'smooth'], [1.0, 20, 14, 0, 'smooth']] },
    left_arm: { rotation: [[0, 4, 0, 3], [0.3, -10, 0, 24, 'smooth'], [0.8, 150, 0, -10, 'smooth'], [1.0, 160, 0, -14, 'smooth']] },
    right_arm: { rotation: [[0, 8, 0, -3], [0.3, -10, 0, -24, 'smooth'], [0.8, 150, 0, 10, 'smooth'], [1.0, 160, 0, 14, 'smooth']] },
    left_forearm: { rotation: [[0, 6, 0, 0], [1.0, 20, 0, 0, 'smooth']] }, right_forearm: { rotation: [[0, 6, 0, 0], [1.0, 30, 0, 0, 'smooth']] },
    ...F({ rotation: [[0, 0, 0, 0], [1.0, 0, 0, 40, 'smooth']] }, { rotation: [[0, 0, 0, 0], [1.0, 0, 0, -40, 'smooth']] }),
    ...T({ rotation: [[0, 0, 0, 0], [1.0, -20, 0, 30, 'smooth']] }, { rotation: [[0, 0, 0, 0], [1.0, -20, 0, -30, 'smooth']] }),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
