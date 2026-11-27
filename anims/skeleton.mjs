// Риг и анимации для скелета-вардена (голова с усиками, тело с рёбрами и сердцем, тонкие руки и ноги).
// Текстуру не трогает. Можно запускать повторно на новой версии текстуры:
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/skeleton.mjs
// Имена и длины совпадают с тем, что вызывает MoggersAbyss (SculkSkeletonSonic):
// aim 0.4 → charge 1.1 → fire 0.3 → recover 0.9, плюс idle, walk, attack, hurt, spawn, jump, death.

const HANG = 8; // руки висят чуть впереди тела
const AIM = 88; // руки вытянуты вперёд, как при стрельбе

export default async (editor) => {
  const info = editor.info();
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const bones = info.bones.flatMap(all);
  const names = new Set(bones.map((b) => b.name));
  const cubes = new Set(bones.flatMap((b) => (b.cubes || []).map((c) => c.name)));
  const head = names.has('hi_head') ? 'hi_head' : 'head';

  editor.batch(() => {
    if (!names.has('root')) editor.addBone({ name: 'root', origin: [0, 0, 0] });
    editor.setBone('body', { parent: 'root', origin: [0, 12, 0] });
    editor.setBone(head, { parent: 'body' });
    if (head === 'head') editor.setBone('head', { name: 'hi_head' });
    for (const arm of ['right_arm', 'left_arm']) editor.setBone(arm, { parent: 'body' });
    for (const leg of ['right_leg', 'left_leg']) editor.setBone(leg, { parent: 'root' });
    for (const [side, x] of [['right', 4], ['left', -4]]) {
      const cube = `tendril_${side}`, bone = `tendril_${side}_bone`;
      if (!cubes.has(cube)) continue;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: 'hi_head', origin: [x, 28, 0] });
      editor.setCube(cube, { bone });
    }
    // Рёбра-пластины на спине раскрываются на звуковом выстреле.
    for (const [side, x] of [['right', 3], ['left', -3]]) {
      const bone = `ribs_${side}`;
      const own = [1, 2].map((i) => `rib_${side}_${i}`).filter((c) => cubes.has(c));
      if (!own.length) continue;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: 'body', origin: [x, 18, 3] });
      for (const c of own) editor.setCube(c, { bone });
    }
    // Сердце в груди пульсирует.
    if (cubes.has('heart')) {
      if (!names.has('heart_bone')) editor.addBone({ name: 'heart_bone', parent: 'body', origin: [0, 16.5, 0] });
      editor.setCube('heart', { bone: 'heart_bone' });
    }
  });

  const after = new Set(editor.info().bones.flatMap(all).map((b) => b.name));
  const has = (b) => after.has(b);
  const opt = (obj) => Object.fromEntries(Object.entries(obj).filter(([b]) => has(b)));
  const add = (name, length, loop, spec) => editor.addAnimation({ name, length, loop, bones: opt(spec) });
  const heart = (keys) => ({ scale: keys.map(([t, s, e]) => [t, s, s, s, e || 'smooth']) });

  // --- idle: лёгкое покачивание, руки висят, сердце бьётся двойным ударом, усики подрагивают ---
  add('idle', 2.4, 'loop', {
    body: { rotation: [[0, 0, 0, 0], [1.2, 2, 0, 2, 'smooth'], [2.4, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.6, -4, 8, 0, 'smooth'], [1.2, 0, 0, 4, 'smooth'], [1.8, -4, -8, 0, 'smooth'], [2.4, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, HANG, 0, 3], [1.2, HANG + 6, 0, 5, 'smooth'], [2.4, HANG, 0, 3, 'smooth']] },
    left_arm: { rotation: [[0, HANG + 4, 0, -3], [1.2, HANG - 2, 0, -5, 'smooth'], [2.4, HANG + 4, 0, -3, 'smooth']] },
    ribs_right: { rotation: [[0, 0, 0, 0], [1.2, 0, -5, 0, 'smooth'], [2.4, 0, 0, 0, 'smooth']] },
    ribs_left: { rotation: [[0, 0, 0, 0], [1.2, 0, 5, 0, 'smooth'], [2.4, 0, 0, 0, 'smooth']] },
    heart_bone: heart([[0, 1], [0.1, 1.3], [0.2, 1], [0.3, 1.2], [0.45, 1], [1.2, 1], [1.3, 1.3], [1.4, 1], [1.5, 1.2], [1.65, 1], [2.4, 1]]),
    tendril_right_bone: { rotation: [[0, 0, 0, 0], [0.3, 0, 8, 14, 'smooth'], [0.5, 0, -4, -6, 'smooth'], [1.4, 0, 0, 0, 'smooth'], [2.4, 0, 0, 0]] },
    tendril_left_bone: { rotation: [[0, 0, 0, 0], [1.2, 0, 0, 0], [1.5, 0, -8, -14, 'smooth'], [1.7, 0, 4, 6, 'smooth'], [2.4, 0, 0, 0, 'smooth']] },
  });

  // --- walk: костлявый шаг, руки болтаются в противофазе ---
  add('walk', 1, 'loop', {
    root: { position: [[0, 0, 0, 0], [0.25, 0, -0.5, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth'], [0.75, 0, -0.5, 0, 'smooth'], [1, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -3, 5, 0], [0.5, -3, -5, 0, 'smooth'], [1, -3, 5, 0, 'smooth']] },
    hi_head: { rotation: [[0, 2, -5, 2], [0.5, 2, 5, -2, 'smooth'], [1, 2, -5, 2, 'smooth']] },
    right_leg: { rotation: [[0, 28, 0, 0], [0.5, -28, 0, 0, 'smooth'], [1, 28, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, -28, 0, 0], [0.5, 28, 0, 0, 'smooth'], [1, -28, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, HANG - 22, 0, 4], [0.5, HANG + 22, 0, 4, 'smooth'], [1, HANG - 22, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, HANG + 22, 0, -4], [0.5, HANG - 22, 0, -4, 'smooth'], [1, HANG + 22, 0, -4, 'smooth']] },
    ribs_right: { rotation: [[0, 0, -4, 0], [0.5, 0, 4, 0, 'smooth'], [1, 0, -4, 0, 'smooth']] },
    ribs_left: { rotation: [[0, 0, -4, 0], [0.5, 0, 4, 0, 'smooth'], [1, 0, -4, 0, 'smooth']] },
    tendril_right_bone: { rotation: [[0, 0, -6, 6], [0.5, 0, 6, -4, 'smooth'], [1, 0, -6, 6, 'smooth']] },
    tendril_left_bone: { rotation: [[0, 0, 6, 4], [0.5, 0, -6, -6, 'smooth'], [1, 0, 6, 4, 'smooth']] },
  });

  // --- attack: удар правой рукой наотмашь с поворотом корпуса ---
  add('attack', 0.45, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.15, 0, 18, 0, 'smooth'], [0.25, -8, -22, 0], [0.45, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, HANG, 0, 3], [0.15, 130, 0, 30, 'smooth'], [0.25, 25, 0, -10], [0.45, HANG, 0, 3, 'smooth']] },
    left_arm: { rotation: [[0, HANG, 0, -3], [0.15, HANG + 20, 0, -12, 'smooth'], [0.45, HANG, 0, -3, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.15, 6, -10, 0, 'smooth'], [0.25, -6, 12, 0], [0.45, 0, 0, 0, 'smooth']] },
  });

  // --- hurt: вздрагивает, рёбра схлопываются ---
  add('hurt', 0.3, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.08, 12, 0, 0], [0.3, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.08, 16, 0, 0], [0.3, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, HANG, 0, 3], [0.08, HANG - 18, 0, 14], [0.3, HANG, 0, 3, 'smooth']] },
    left_arm: { rotation: [[0, HANG, 0, -3], [0.08, HANG - 18, 0, -14], [0.3, HANG, 0, -3, 'smooth']] },
    ribs_right: { rotation: [[0, 0, 0, 0], [0.08, 0, 12, 0], [0.3, 0, 0, 0, 'smooth']] },
    ribs_left: { rotation: [[0, 0, 0, 0], [0.08, 0, -12, 0], [0.3, 0, 0, 0, 'smooth']] },
  });

  // --- звуковой выстрел: четыре фазы, конец каждой — начало следующей ---
  // Поза прицеливания: боком, руки вперёд, голова смотрит на цель.
  const A = { body: [0, -22, 0], head: [0, 22, 0], right: [AIM, 0, 6], left: [AIM - 4, 0, -10], ribsR: [0, -8, 0], ribsL: [0, 8, 0], heart: 1.1 };
  // Конец заряда: корпус отклонён назад, рёбра раскрыты, сердце раздуто, усики подняты.
  const C = { body: [8, -22, 0], head: [10, 22, 0], right: [AIM - 10, 0, 4], left: [AIM - 12, 0, -8], ribsR: [0, -38, 0], ribsL: [0, 38, 0], heart: 1.8 };
  // Выстрел: резкий толчок вперёд, рёбра схлопнулись, сердце сжалось, руки отдачей вверх.
  const F = { body: [-14, -22, 0], head: [-8, 22, 0], right: [AIM + 18, 0, 8], left: [AIM + 14, 0, -12], ribsR: [0, 6, 0], ribsL: [0, -6, 0], heart: 0.8 };
  const pose = (P, t, e = 'smooth') => ({
    body: { rotation: [[t, ...P.body, e]] }, hi_head: { rotation: [[t, ...P.head, e]] },
    right_arm: { rotation: [[t, ...P.right, e]] }, left_arm: { rotation: [[t, ...P.left, e]] },
    ribs_right: { rotation: [[t, ...P.ribsR, e]] }, ribs_left: { rotation: [[t, ...P.ribsL, e]] },
    heart_bone: { scale: [[t, P.heart, P.heart, P.heart, e]] },
  });
  const merge = (...poses) => {
    const out = {};
    for (const p of poses) for (const [b, ch] of Object.entries(p)) for (const [c, keys] of Object.entries(ch)) {
      out[b] ??= {}; (out[b][c] ??= []).push(...keys);
    }
    for (const ch of Object.values(out)) for (const keys of Object.values(ch)) keys.sort((x, y) => x[0] - y[0]);
    return out;
  };
  const REST = { body: [0, 0, 0], head: [0, 0, 0], right: [HANG, 0, 3], left: [HANG, 0, -3], ribsR: [0, 0, 0], ribsL: [0, 0, 0], heart: 1 };

  add('aim', 0.4, 'once', merge(pose(REST, 0, 'linear'), pose(A, 0.4)));
  add('charge', 1.1, 'once', merge(pose(A, 0, 'linear'), pose({ ...A, ribsR: [0, -18, 0], ribsL: [0, 18, 0], heart: 1.35 }, 0.5), pose(C, 1.1), {
    // сердце бьётся всё чаще поверх нарастания
    heart_bone: { scale: [[0.2, 1.3, 1.3, 1.3], [0.3, 1.15, 1.15, 1.15], [0.65, 1.5, 1.5, 1.5], [0.75, 1.35, 1.35, 1.35], [0.9, 1.7, 1.7, 1.7], [0.95, 1.6, 1.6, 1.6]] },
    tendril_right_bone: { rotation: [[0, 0, 0, 0], [1.1, 0, 0, 30, 'smooth']] },
    tendril_left_bone: { rotation: [[0, 0, 0, 0], [1.1, 0, 0, -30, 'smooth']] },
  }));
  add('fire', 0.3, 'once', merge(pose(C, 0, 'linear'), pose(F, 0.1, 'linear'), pose({ ...F, heart: 0.9 }, 0.3), {
    tendril_right_bone: { rotation: [[0, 0, 0, 30], [0.1, 0, 0, -15], [0.3, 0, 0, -5, 'smooth']] },
    tendril_left_bone: { rotation: [[0, 0, 0, -30], [0.1, 0, 0, 15], [0.3, 0, 0, 5, 'smooth']] },
  }));
  add('recover', 0.9, 'once', merge(pose({ ...F, heart: 0.9 }, 0, 'linear'), pose({ ...A, body: [-4, -10, 0], head: [0, 10, 0], right: [50, 0, 5], left: [45, 0, -6] }, 0.4), pose(REST, 0.9), {
    tendril_right_bone: { rotation: [[0, 0, 0, -5], [0.9, 0, 0, 0, 'smooth']] },
    tendril_left_bone: { rotation: [[0, 0, 0, 5], [0.9, 0, 0, 0, 'smooth']] },
  }));

  // --- spawn: быстро выбирается из земли — рука, вторая рука, толчок, подъём ---
  const plant = (rootY, bodyX) => {
    const shoulder = rootY + 12 + 10 * Math.cos(rad(bodyX));
    const c = Math.max(-1, Math.min(1, (shoulder - 0.5) / 12));
    return Math.round(deg(Math.acos(c)) - bodyX);
  };
  const path = [[0, -34, -10], [0.25, -26, -10], [0.5, -27, -15], [0.8, -26, -16], [1.05, -25, -18], [1.45, -17, -30], [1.85, -9, -38], [2.1, -3, -22], [2.4, 0, -6], [2.7, 0, 0]];
  const at = (t) => path.find((q) => q[0] === t), P = (t) => plant(at(t)[1], at(t)[2]);
  add('spawn', 2.7, 'once', {
    root: { position: path.map(([t, y], i) => [t, 0, y, 0, i ? 'smooth' : 'linear']) },
    body: { rotation: path.map(([t, , bx], i) => [t, bx, 0, 0, i ? 'smooth' : 'linear']) },
    hi_head: { rotation: [[0, 25, 0, 0], [0.5, 15, 10, 0, 'smooth'], [1.05, 22, -8, 0, 'smooth'], [1.85, 32, 0, 0, 'smooth'], [2.4, 6, 0, 0, 'smooth'], [2.55, 0, -14, 4, 'smooth'], [2.7, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 0, 0, 0], [0.25, 178, 0, 25, 'smooth'], [0.5, P(0.5), 0, 6], [0.8, P(0.8), 0, 6, 'smooth'], [1.05, P(1.05), 0, 6, 'smooth'],
      [1.45, P(1.45), 0, 8, 'smooth'], [1.85, P(1.85), 0, 10, 'smooth'], [2.1, 40, 0, 8, 'smooth'], [2.7, HANG, 0, 3, 'smooth']] },
    left_arm: { rotation: [[0, 0, 0, 0], [0.5, 0, 0, 0], [0.8, 178, 0, -25, 'smooth'], [1.05, P(1.05), 0, -6], [1.45, P(1.45), 0, -8, 'smooth'],
      [1.85, P(1.85), 0, -10, 'smooth'], [2.1, 45, 0, -8, 'smooth'], [2.7, HANG, 0, -3, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [1.45, -10, 0, 0, 'smooth'], [1.85, 60, 0, 0, 'smooth'], [2.1, 80, 0, 0, 'smooth'], [2.4, 12, 0, 0, 'smooth'], [2.7, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [1.45, 10, 0, 0, 'smooth'], [1.85, -15, 0, 0, 'smooth'], [2.1, -25, 0, 0, 'smooth'], [2.4, -5, 0, 0, 'smooth'], [2.7, 0, 0, 0, 'smooth']] },
    ribs_right: { rotation: [[0, 0, 20, 0], [1.45, 0, 10, 0, 'smooth'], [2.7, 0, 0, 0, 'smooth']] },
    ribs_left: { rotation: [[0, 0, -20, 0], [1.45, 0, -10, 0, 'smooth'], [2.7, 0, 0, 0, 'smooth']] },
    heart_bone: heart([[0, 0.6], [1.45, 0.8], [2.4, 1.3], [2.7, 1]]),
  });

  // --- jump ---
  add('jump', 0.5, 'once', {
    root: { position: [[0, 0, 0, 0], [0.1, 0, -1.2, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, 0, 0, 0], [0.1, -8, 0, 0, 'smooth'], [0.25, 5, 0, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.1, 18, 0, 0], [0.25, -22, 0, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.1, 18, 0, 0], [0.25, 12, 0, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, HANG, 0, 3], [0.25, HANG + 50, 0, 20, 'smooth'], [0.5, HANG, 0, 3, 'smooth']] },
    left_arm: { rotation: [[0, HANG, 0, -3], [0.25, HANG + 50, 0, -20, 'smooth'], [0.5, HANG, 0, -3, 'smooth']] },
  });

  // --- death: колени подламываются, падает вперёд, голова отваливается и катится, сердце гаснет ---
  add('death', 1.6, 'hold', {
    root: { rotation: [[0, 0, 0, 0], [0.3, 6, 0, 0, 'smooth'], [0.85, -88, 0, 0, 'smooth'], [0.95, -83, 0, 0, 'smooth'], [1.05, -88, 0, 0]],
            position: [[0, 0, 0, 0], [0.3, 0, -3, 0, 'smooth'], [0.85, 0, 1, 0, 'smooth'], [1.6, 0, 1, 0]] },
    // голова слетает с плеч при ударе о землю, откатывается вбок и ложится щекой (без кувырков: низ головы прозрачный)
    hi_head: { position: [[0, 0, 0, 0], [0.85, 0, 0, 0], [1.1, 4, 2, -3, 'smooth'], [1.4, 7, 0, -4, 'smooth'], [1.6, 7, 0, -4]],
               rotation: [[0, 0, 0, 0], [0.3, 18, 0, 0, 'smooth'], [0.85, 25, 0, 0, 'smooth'], [1.1, 25, 40, 30, 'smooth'], [1.4, 20, 70, 50, 'smooth'], [1.6, 20, 70, 50]] },
    right_arm: { rotation: [[0, HANG, 0, 3], [0.3, HANG + 30, 0, 12, 'smooth'], [0.85, 165, 0, 20, 'smooth'], [1.6, 165, 0, 20]] },
    left_arm: { rotation: [[0, HANG, 0, -3], [0.3, HANG + 20, 0, -12, 'smooth'], [0.85, 150, 0, -25, 'smooth'], [1.6, 150, 0, -25]] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.3, 30, 0, 0, 'smooth'], [0.85, -5, 0, 8, 'smooth'], [1.6, -5, 0, 8]] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.3, 35, 0, 0, 'smooth'], [0.85, 6, 0, -10, 'smooth'], [1.6, 6, 0, -10]] },
    ribs_right: { rotation: [[0, 0, 0, 0], [0.85, 0, -30, 0, 'smooth'], [1.6, 0, -30, 0]] },
    ribs_left: { rotation: [[0, 0, 0, 0], [0.85, 0, 30, 0, 'smooth'], [1.6, 0, 30, 0]] },
    heart_bone: heart([[0, 1], [0.3, 1.4], [0.85, 1.1], [1.6, 0.4]]),
    tendril_right_bone: { rotation: [[0, 0, 0, 0], [0.85, 0, 0, -35, 'smooth'], [1.6, 0, 0, -35]] },
    tendril_left_bone: { rotation: [[0, 0, 0, 0], [0.85, 0, 0, 35, 'smooth'], [1.6, 0, 0, 35]] },
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};

function rad(d) { return d * Math.PI / 180; }
function deg(r) { return r * 180 / Math.PI; }
