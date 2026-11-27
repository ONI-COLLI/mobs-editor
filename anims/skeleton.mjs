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

  // --- death: рассыпается по костям ---
  // Сердце вспыхивает и гаснет, затем по очереди отваливаются рёбра, руки, голова, подламываются ноги
  // и последним валится туловище. Траектории заданы в мире; для костей внутри туловища (руки, голова,
  // рёбра) локальные ключи пересчитываются через каждые 0.05 с, чтобы они лежали на месте, пока туловище падает.
  const LEN = 2.0, DT = 0.05;
  const O = { root: [0, 0, 0], body: [0, 12, 0], hi_head: [0, 24, 0], right_arm: [5, 22, 0], left_arm: [-5, 22, 0],
    ribs_right: [3, 18, 3], ribs_left: [-3, 18, 3], right_leg: [2, 12, 0], left_leg: [-2, 12, 0] };
  // Куда падает каждая часть: мировое положение пивота, мировой поворот (ZYX, градусы), начало и конец падения, подскок.
  const FALL = {
    ribs_left:  { to: [-7, 0.3, 6],  rot: [90, -25, 0], t0: 0.30, t1: 0.65, hop: 1.0 },
    ribs_right: { to: [7, 0.3, 7],   rot: [90, 20, 0],  t0: 0.35, t1: 0.70, hop: 1.0 },
    right_arm:  { to: [8, 1, -3],    rot: [90, 35, 0],  t0: 0.40, t1: 0.80, hop: 1.5 },
    left_arm:   { to: [-9, 1, -1],   rot: [90, -50, 0], t0: 0.50, t1: 0.90, hop: 1.5 },
    // череп в полёте закручивается и встаёт на шею: прозрачная нижняя грань смотрит в землю, усики сверху
    hi_head:    { to: [6, 0.5, -9],  rot: [10, 140, 8], t0: 0.55, t1: 1.00, hop: 3.0 },
    right_leg:  { to: [3, 1, 2],     rot: [0, -20, 90], t0: 0.70, t1: 1.05, hop: 0 },
    left_leg:   { to: [-3, 1, 3],    rot: [0, 25, -90], t0: 0.72, t1: 1.08, hop: 0 },
    body:       { to: [0, 2, -1],    rot: [-90, 12, 0], t0: 0.75, t1: 1.15, hop: 0 },
  };
  const BOUNCE = 0.2;
  const easeOut = (u) => 1 - (1 - u) * (1 - u), easeIn = (u) => u * u;
  // Мировое состояние части в момент t: [позиция пивота, эйлер].
  const world = (bone, t) => {
    const f = FALL[bone], o = O[bone];
    if (t <= f.t0) return [o, [0, 0, 0]];
    const u = Math.min(1, (t - f.t0) / (f.t1 - f.t0));
    const h = (k) => o[k] + (f.to[k] - o[k]) * easeOut(u);
    let y = o[1] + (f.to[1] - o[1]) * easeIn(u) + f.hop * Math.sin(Math.PI * u) * (1 - u);
    if (t > f.t1) { const v = Math.min(1, (t - f.t1) / BOUNCE); y = f.to[1] + 0.8 * Math.sin(Math.PI * v) * (1 - v); }
    const r = f.rot.map((x) => x * Math.min(1, easeOut(u)));
    return [[h(0), y, h(2)], r];
  };
  const R = (e) => { // Rz·Ry·Rx, как в редакторе
    const [cx, sx, cy, sy, cz, sz] = [Math.cos(rad(e[0])), Math.sin(rad(e[0])), Math.cos(rad(e[1])), Math.sin(rad(e[1])), Math.cos(rad(e[2])), Math.sin(rad(e[2]))];
    return [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx];
  };
  const T = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const mul = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]));
  const mv = (m, v) => [0, 1, 2].map((i) => m[i * 3] * v[0] + m[i * 3 + 1] * v[1] + m[i * 3 + 2] * v[2]);
  const euler = (m) => [deg(Math.atan2(m[7], m[8])), deg(Math.asin(Math.max(-1, Math.min(1, -m[6])))), deg(Math.atan2(m[3], m[0]))];
  const unwrap = (prev, e) => prev ? e.map((x, i) => { while (x - prev[i] > 180) x -= 360; while (x - prev[i] < -180) x += 360; return x; }) : e;
  const r2 = (x) => Math.round(x * 100) / 100;

  const deathBones = {};
  const bodyEnd = FALL.body.t1 + BOUNCE;
  for (const bone of Object.keys(FALL)) {
    if (!has(bone)) continue;
    const f = FALL[bone], parentIsBody = !['body', 'right_leg', 'left_leg'].includes(bone);
    const end = Math.max(f.t1 + BOUNCE, parentIsBody ? bodyEnd : 0);
    const rot = [[0, 0, 0, 0]], pos = [[0, 0, 0, 0]];
    let prev = null;
    for (let t = Math.max(DT, Math.round(f.t0 / DT) * DT); t <= end + 1e-6; t = r2(t + DT)) {
      const [P, E] = world(bone, t);
      let local, d;
      if (parentIsBody) {
        const [PB, EB] = world('body', t), RB = R(EB), RBt = T(RB);
        local = euler(mul(RBt, R(E)));
        const rel = mv(RBt, [P[0] - PB[0], P[1] - PB[1], P[2] - PB[2]]);
        d = rel.map((x, i) => x - (O[bone][i] - O.body[i]));
      } else {
        local = E; d = P.map((x, i) => x - O[bone][i]); // родитель — неподвижный корень
      }
      local = unwrap(prev, local); prev = local;
      rot.push([r2(t), ...local.map(r2)]); pos.push([r2(t), ...d.map(r2)]);
    }
    rot.push([LEN, ...rot[rot.length - 1].slice(1)]); pos.push([LEN, ...pos[pos.length - 1].slice(1)]);
    deathBones[bone] = { rotation: rot, position: pos };
  }
  add('death', LEN, 'hold', {
    ...deathBones,
    // перед распадом всё тело коротко трясёт
    root: { position: [[0, 0, 0, 0], ...jitter(0.05, 0.25, 0.05, 0.4, 0), [0.3, 0, 0, 0]] },
    heart_bone: heart([[0, 1], [0.15, 1.7], [0.3, 1.2], [0.5, 0.35], [LEN, 0.35]]),
    tendril_right_bone: { rotation: [[0, 0, 0, 0], [0.3, 0, 0, 20, 'smooth'], [0.9, 0, 0, -40, 'smooth'], [LEN, 0, 0, -40]] },
    tendril_left_bone: { rotation: [[0, 0, 0, 0], [0.3, 0, 0, -20, 'smooth'], [0.9, 0, 0, 40, 'smooth'], [LEN, 0, 0, 40]] },
  });

  if (editor.listAnimations().some((a) => (a.name || a) === 'spawn')) editor.removeAnimation('spawn'); // у скелета нет появления
  editor.selectAnimation('idle');
  return editor.listAnimations();
};


function rad(d) { return d * Math.PI / 180; }
function deg(r) { return r * 180 / Math.PI; }
