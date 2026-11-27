// Риг и анимации для скелета-вардена (голова с усиками, тело с рёбрами и сердцем, тонкие руки и ноги).
// Текстуру не трогает. Можно запускать повторно на новой версии текстуры:
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/skeleton.mjs
// Имена и длины совпадают с тем, что вызывает MoggersAbyss (SculkSkeletonSonic):
// aim 0.4 → charge 1.1 → fire 0.3 → recover 0.9 (звуковая волна по фазам), attack — та же волна целиком (2.7 с),
// плюс idle, walk, hurt, jump, death. Появления (spawn) у скелета нет.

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

  // Скелет не повторяет зомби: движения скованные и рывками (ключи 'step'), кости дребезжат.
  const jitter = (from, to, step, amp, axis = 0) => {
    const keys = [];
    for (let t = from, i = 0; t <= to + 1e-6; t = Math.round((t + step) * 100) / 100, i++) {
      const v = [0, 0, 0]; v[axis] = (i % 2 ? 1 : -1) * amp; keys.push([t, ...v]);
    }
    return keys;
  };

  // --- idle: стоит ссутулившись, кости подрагивают, голова дёргается рывками, сердце бьётся ---
  add('idle', 2.4, 'loop', {
    body: { rotation: [[0, -4, 0, 0], [1.2, -2, 0, 2, 'smooth'], [2.4, -4, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, -6, 0, 0], [0.7, -6, 0, 0], [0.75, -6, 18, 8, 'step'], [1.3, -6, 18, 8], [1.35, -2, -6, 0, 'step'], [1.9, -2, -6, 0], [1.95, -6, 0, 0, 'step'], [2.4, -6, 0, 0]] },
    right_arm: { rotation: [[0, HANG, 0, 3], [1.2, HANG + 4, 0, 5, 'smooth'], [2.4, HANG, 0, 3, 'smooth']] },
    left_arm: { rotation: [[0, HANG + 4, 0, -3], [1.2, HANG, 0, -5, 'smooth'], [2.4, HANG + 4, 0, -3, 'smooth']] },
    // дребезг рёбер после рывка головы
    ribs_right: { rotation: [[0, 0, 0, 0], [0.75, 0, 0, 0], ...jitter(0.8, 1.1, 0.05, 6, 1).map((k) => [...k, 'step']), [1.15, 0, 0, 0, 'smooth'], [2.4, 0, 0, 0]] },
    ribs_left: { rotation: [[0, 0, 0, 0], [0.75, 0, 0, 0], ...jitter(0.8, 1.1, 0.05, -6, 1).map((k) => [...k, 'step']), [1.15, 0, 0, 0, 'smooth'], [2.4, 0, 0, 0]] },
    heart_bone: heart([[0, 1], [0.1, 1.3], [0.2, 1], [0.3, 1.2], [0.45, 1], [1.2, 1], [1.3, 1.3], [1.4, 1], [1.5, 1.2], [1.65, 1], [2.4, 1]]),
    tendril_right_bone: { rotation: [[0, 0, 0, 0], [0.75, 0, 0, 0], [0.8, 0, 10, 18, 'step'], [1.0, 0, 0, 0, 'smooth'], [2.4, 0, 0, 0]] },
    tendril_left_bone: { rotation: [[0, 0, 0, 0], [0.75, 0, 0, 0], [0.8, 0, -10, -18, 'step'], [1.0, 0, 0, 0, 'smooth'], [2.4, 0, 0, 0]] },
  });

  // --- walk: скованный ковыляющий шаг — корпус качается вбок, руки вяло болтаются, голова поворачивается рывками ---
  add('walk', 1.2, 'loop', {
    root: { position: [[0, 0, 0, 0], [0.3, 0, -0.4, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth'], [0.9, 0, -0.4, 0, 'smooth'], [1.2, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -6, 0, 7], [0.6, -6, 0, -7, 'smooth'], [1.2, -6, 0, 7, 'smooth']] },
    hi_head: { rotation: [[0, 0, 12, -5], [0.55, 0, 12, -5], [0.6, 4, -12, 5, 'step'], [1.15, 4, -12, 5], [1.2, 0, 12, -5, 'step']] },
    right_leg: { rotation: [[0, 22, 0, -4], [0.6, -22, 0, -4, 'linear'], [1.2, 22, 0, -4, 'linear']] },
    left_leg: { rotation: [[0, -22, 0, 4], [0.6, 22, 0, 4, 'linear'], [1.2, -22, 0, 4, 'linear']] },
    // руки отстают от шага и болтаются, а не машут
    right_arm: { rotation: [[0, HANG + 6, 0, 10], [0.2, HANG - 10, 0, 6, 'smooth'], [0.8, HANG + 14, 0, 12, 'smooth'], [1.2, HANG + 6, 0, 10, 'smooth']] },
    left_arm: { rotation: [[0, HANG - 6, 0, -12], [0.5, HANG + 14, 0, -6, 'smooth'], [1.0, HANG - 10, 0, -12, 'smooth'], [1.2, HANG - 6, 0, -12, 'smooth']] },
    ribs_right: { rotation: [[0, 0, -6, 0], [0.6, 0, 6, 0, 'smooth'], [1.2, 0, -6, 0, 'smooth']] },
    ribs_left: { rotation: [[0, 0, -6, 0], [0.6, 0, 6, 0, 'smooth'], [1.2, 0, -6, 0, 'smooth']] },
    tendril_right_bone: { rotation: [[0, 0, 0, 8], [0.6, 0, 0, -6, 'smooth'], [1.2, 0, 0, 8, 'smooth']] },
    tendril_left_bone: { rotation: [[0, 0, 0, -6], [0.6, 0, 0, 8, 'smooth'], [1.2, 0, 0, -6, 'smooth']] },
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

  // --- звуковая волна (sonic_wave): заряд и выпуск энергии ---
  // Позы. Конец каждой фазы — начало следующей, поэтому фазы плагина (aim → charge → fire → recover)
  // и цельная attack выглядят одинаково.
  const REST = { root: [0, 0, 0], body: [0, 0, 0], head: [0, 0, 0], right: [HANG, 0, 3], left: [HANG, 0, -3],
    legR: [0, 0, 0], legL: [0, 0, 0], ribsR: [0, 0, 0], ribsL: [0, 0, 0], heart: 1, tenR: [0, 0, 0], tenL: [0, 0, 0] };
  // Упор: ноги шире, ладони сведены у груди, голова опущена к сердцу.
  const GATHER = { ...REST, body: [-6, 0, 0], head: [-18, 0, 0], right: [72, 0, -32], left: [72, 0, 32],
    legR: [0, 0, 10], legL: [0, 0, -10], ribsR: [0, -10, 0], ribsL: [0, 10, 0], heart: 1.2 };
  // Пик заряда: выгнулся назад, руки разведены (растягивает энергию), рёбра раскрыты, сердце раздуто.
  const PEAK = { ...GATHER, body: [16, 0, 0], head: [22, 0, 0], right: [55, 0, 38], left: [55, 0, -38],
    ribsR: [0, -48, 0], ribsL: [0, 48, 0], heart: 2.1, tenR: [0, 0, 35], tenL: [0, 0, -35] };
  // Выпуск: толчок обеими руками вперёд, корпус бросает вперёд, отдача назад, рёбра схлопнулись.
  const BLAST = { ...PEAK, root: [0, 0, 1.5], body: [-22, 0, 0], head: [-6, 0, 0], right: [95, 0, -6], left: [95, 0, 6],
    ribsR: [0, 10, 0], ribsL: [0, -10, 0], heart: 0.6, tenR: [0, 0, -20], tenL: [0, 0, 20] };
  // Опустошение: обмяк, руки падают, голова свешивается.
  const SPENT = { ...REST, root: [0, 0, 1], body: [-12, 0, 0], head: [-20, 0, 6], right: [20, 0, 6], left: [16, 0, -8],
    legR: [0, 0, 6], legL: [0, 0, -6], ribsR: [0, -6, 0], ribsL: [0, 6, 0], heart: 0.8 };

  const pose = (P, t, e = 'smooth') => ({
    root: { position: [[t, ...P.root, e]] }, body: { rotation: [[t, ...P.body, e]] }, hi_head: { rotation: [[t, ...P.head, e]] },
    right_arm: { rotation: [[t, ...P.right, e]] }, left_arm: { rotation: [[t, ...P.left, e]] },
    right_leg: { rotation: [[t, ...P.legR, e]] }, left_leg: { rotation: [[t, ...P.legL, e]] },
    ribs_right: { rotation: [[t, ...P.ribsR, e]] }, ribs_left: { rotation: [[t, ...P.ribsL, e]] },
    heart_bone: { scale: [[t, P.heart, P.heart, P.heart, e]] },
    tendril_right_bone: { rotation: [[t, ...P.tenR, e]] }, tendril_left_bone: { rotation: [[t, ...P.tenL, e]] },
  });
  const merge = (...parts) => {
    const out = {};
    for (const p of parts) for (const [b, ch] of Object.entries(p)) for (const [c, keys] of Object.entries(ch)) {
      out[b] ??= {}; (out[b][c] ??= []).push(...keys);
    }
    for (const ch of Object.values(out)) for (const [c, keys] of Object.entries(ch)) {
      keys.sort((x, y) => x[0] - y[0]);
      ch[c] = keys.filter((k, i) => i === 0 || Math.abs(k[0] - keys[i - 1][0]) > 1e-6); // одна точка на момент
    }
    return out;
  };
  const shift = (part, dt) => Object.fromEntries(Object.entries(part).map(([b, ch]) => [b,
    Object.fromEntries(Object.entries(ch).map(([c, keys]) => [c, keys.map(([t, ...v]) => [Math.round((t + dt) * 100) / 100, ...v])]))]));

  // Фаза 1, aim (0.4): упирается и собирает ладони у груди.
  const aim = merge(pose(REST, 0, 'linear'), pose(GATHER, 0.4));
  // Фаза 2, charge (1.1): выгибается, разводит руки, сердце бьётся всё чаще, тело дрожит, усики вибрируют.
  const chargeExtra = {
    heart_bone: { scale: [[0.15, 1.45, 1.45, 1.45], [0.3, 1.3, 1.3, 1.3], [0.5, 1.7, 1.7, 1.7], [0.6, 1.5, 1.5, 1.5],
      [0.75, 1.9, 1.9, 1.9], [0.82, 1.75, 1.75, 1.75], [0.9, 2.05, 2.05, 2.05], [0.95, 1.95, 1.95, 1.95]] },
    root: { position: [[0, 0, 0, 0], ...jitter(0.5, 1.05, 0.05, 0.35, 0), [1.1, 0, 0, 0]] },
  };
  const charge = merge(pose(GATHER, 0, 'linear'), pose({ ...GATHER, body: [4, 0, 0], head: [6, 0, 0], right: [64, 0, 6], left: [64, 0, -6],
    ribsR: [0, -26, 0], ribsL: [0, 26, 0], heart: 1.5, tenR: [0, 0, 15], tenL: [0, 0, -15] }, 0.45), pose(PEAK, 1.1), chargeExtra, {
    tendril_right_bone: { rotation: jitter(0.6, 1.05, 0.05, 6, 2).map(([t, a, b, c]) => [t, a, b, 35 + c]) },
    tendril_left_bone: { rotation: jitter(0.6, 1.05, 0.05, -6, 2).map(([t, a, b, c]) => [t, a, b, -35 + c]) },
  });
  // Фаза 3, fire (0.3): выпуск — резкий толчок за 0.1 с и отдача.
  const fire = merge(pose(PEAK, 0, 'linear'), pose(BLAST, 0.1, 'linear'), pose({ ...BLAST, root: [0, 0, 2], body: [-16, 0, 0], heart: 0.7 }, 0.3));
  // Фаза 4, recover (0.9): обмяк, пошатнулся и выпрямился; рёбра качнулись и встали на место.
  const recover = merge(pose({ ...BLAST, root: [0, 0, 2], body: [-16, 0, 0], heart: 0.7 }, 0, 'linear'), pose(SPENT, 0.35), pose(REST, 0.9), {
    ribs_right: { rotation: [[0.55, 0, 8, 0, 'smooth'], [0.7, 0, -4, 0, 'smooth']] },
    ribs_left: { rotation: [[0.55, 0, -8, 0, 'smooth'], [0.7, 0, 4, 0, 'smooth']] },
    heart_bone: { scale: [[0.6, 1.15, 1.15, 1.15, 'smooth']] },
  });

  add('aim', 0.4, 'once', aim);
  add('charge', 1.1, 'once', charge);
  add('fire', 0.3, 'once', fire);
  add('recover', 0.9, 'once', recover);
  // attack — вся волна одной анимацией (для state{s=attack} в MythicMobs).
  add('attack', 2.7, 'once', merge(aim, shift(charge, 0.4), shift(fire, 1.5), shift(recover, 1.8)));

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

  if (editor.listAnimations().some((a) => (a.name || a) === 'spawn')) editor.removeAnimation('spawn'); // у скелета нет появления
  editor.selectAnimation('idle');
  return editor.listAnimations();
};

