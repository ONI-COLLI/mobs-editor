// Анимации для скалкового паука-проводника (восемь ног с коленями, ядовитые мешочки, кондуит с сенсором на брюшке).
// Риг уже есть в модели: root → thorax (тело с брюшком), head, leg_l0..l3 / leg_r0..r3 → knee_*.
// Скрипт добавляет кость core для кондуита с сенсором и переписывает idle, walk, warn, spring, плюс hurt и death.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/spider.mjs
//
// MoggersAbyss (StationSpiderVent, 1 тик = 1 шаг): warn — 20 тиков (1 с) целится, мешочки светятся, затем прыжок;
// spring — полёт от 7 до 14 тиков (0.35–0.7 с) до касания или приземления.
//
// Ноги: левые смотрят в −X, правые в +X. Добавки к позе покоя:
//   Y — шаг: вперёд (−Z) для левой ноги Y−, для правой Y+;  Z — подъём: левая Z−, правая Z+.

const r2 = (v) => Math.round(v * 100) / 100;

export default async (editor) => {
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const info = editor.info();
  const names = new Set(info.bones.flatMap(all).map((b) => b.name));
  const cubes = new Set(info.bones.flatMap(all).flatMap((b) => (b.cubes || []).map((c) => c.name)));
  editor.batch(() => {
    if (!names.has('core')) editor.addBone({ name: 'core', parent: 'thorax', origin: [0, 8.1, 4.69] });
    for (const c of ['conduit_core', 'sensor_x', 'sensor_z']) if (cubes.has(c)) editor.setCube(c, { bone: 'core' });
  });
  for (const a of ['idle', 'walk', 'warn', 'spring', 'hurt', 'death'])
    if (editor.listAnimations().some((x) => (x.name ?? x) === a)) editor.removeAnimation(a);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });

  const LEGS = [0, 1, 2, 3].flatMap((i) => [['l', i], ['r', i]]);
  const f = (s) => (s === 'l' ? -1 : 1); // знак «вперёд» по Y
  const u = (s) => (s === 'l' ? -1 : 1); // знак «вверх» по Z (для бедра); колено сгибается вниз противоположным знаком
  const leg = (s, i) => `leg_${s}${i}`, knee = (s, i) => `knee_${s}${i}`;
  // пара стоп в каждой четвёрке: l0 r1 l2 r3 и r0 l1 r2 l3
  const groupA = (s, i) => (s === 'l') === (i % 2 === 0);
  const spin = (len, turns) => ({ rotation: [[0, 0, 0, 0], [len, 0, 360 * turns, 0]] });

  // --- idle: дышит брюшком, мешочки пульсируют, сенсор кондуита медленно вращается, ноги изредка переступают ---
  const idle = {
    thorax: { scale: [[0, 1, 1, 1], [0.7, 1.03, 1.05, 1.03, 'smooth'], [1.4, 1, 1, 1, 'smooth']] },
    sac_l: { scale: [[0, 1, 1, 1], [0.7, 1.15, 1.15, 1.15, 'smooth'], [1.4, 1, 1, 1, 'smooth']] },
    sac_r: { scale: [[0, 1, 1, 1], [0.7, 1.15, 1.15, 1.15, 'smooth'], [1.4, 1, 1, 1, 'smooth']] },
    core: spin(1.4, 0.25),
    head: { rotation: [[0, 0, 0, 0], [0.5, 0, 8, 0, 'smooth'], [1.0, 0, -6, 0, 'smooth'], [1.4, 0, 0, 0, 'smooth']] },
  };
  // одна передняя и одна задняя нога слегка переступают
  idle[leg('l', 0)] = { rotation: [[0, 0, 0, 0], [0.3, 0, -3, -10, 'smooth'], [0.5, 0, -3, 0, 'smooth'], [1.4, 0, 0, 0, 'smooth']] };
  idle[leg('r', 3)] = { rotation: [[0, 0, 0, 0], [0.8, 0, 0, 0], [1.0, 0, -3, 10, 'smooth'], [1.2, 0, -3, 0, 'smooth'], [1.4, 0, 0, 0, 'smooth']] };
  add('idle', 1.4, 'loop', idle);

  // --- walk: две чередующиеся четвёрки ног, нога в воздухе поднимается и выносится вперёд, тело чуть качается ---
  const L = 0.5, A = 16, H = 18;
  const walk = {
    root: { position: [[0, 0, 0, 0], [L / 4, 0, 0.25, 0, 'smooth'], [L / 2, 0, 0, 0, 'smooth'], [3 * L / 4, 0, 0.25, 0, 'smooth'], [L, 0, 0, 0, 'smooth']] },
    thorax: { rotation: [[0, 0, 0, 2], [L / 2, 0, 0, -2, 'smooth'], [L, 0, 0, 2, 'smooth']] },
    head: { rotation: [[0, 0, -3, 0], [L / 2, 0, 3, 0, 'smooth'], [L, 0, -3, 0, 'smooth']] },
    core: spin(L, 0.125),
  };
  for (const [s, i] of LEGS) {
    const fw = f(s) * A, up = u(s) * H, kn = -u(s) * 14;
    const swingFirst = groupA(s, i);
    walk[leg(s, i)] = {
      rotation: swingFirst
        ? [[0, 0, -fw, 0], [L / 4, 0, 0, up, 'smooth'], [L / 2, 0, fw, 0, 'smooth'], [L, 0, -fw, 0]]
        : [[0, 0, fw, 0], [L / 2, 0, -fw, 0], [3 * L / 4, 0, 0, up, 'smooth'], [L, 0, fw, 0, 'smooth']],
    };
    // в воздухе колено поджимается
    walk[knee(s, i)] = {
      rotation: swingFirst
        ? [[0, 0, 0, 0], [L / 4, 0, 0, kn, 'smooth'], [L / 2, 0, 0, 0, 'smooth'], [L, 0, 0, 0]]
        : [[0, 0, 0, 0], [L / 2, 0, 0, 0], [3 * L / 4, 0, 0, kn, 'smooth'], [L, 0, 0, 0, 'smooth']],
    };
  }
  add('walk', L, 'loop', walk);

  // --- warn: 1 с прицеливания: перед тела приподнимается, передние лапы вскинуты и дрожат,
  //     мешочки раздуваются в такт свечению, сенсор кондуита раскручивается ---
  const warn = {
    root: { rotation: [[0, 0, 0, 0], [0.25, 10, 0, 0, 'smooth'], [0.85, 10, 0, 0], [1.0, 4, 0, 0, 'smooth']],
      position: [[0, 0, 0, 0], [0.25, 0, 0.6, 0, 'smooth'], [0.85, 0, 0.6, 0], [1.0, 0, 0, 0, 'smooth']] },
    head: { rotation: [[0, 0, 0, 0], [0.25, 12, 0, 0, 'smooth'], [1.0, 6, 0, 0, 'smooth']] },
    sac_l: { scale: [[0, 1, 1, 1], [0.2, 1.3, 1.3, 1.3, 'smooth'], [0.35, 1.1, 1.1, 1.1, 'smooth'], [0.55, 1.4, 1.4, 1.4, 'smooth'], [0.7, 1.15, 1.15, 1.15, 'smooth'], [0.9, 1.5, 1.5, 1.5, 'smooth'], [1.0, 1.2, 1.2, 1.2]] },
    sac_r: { scale: [[0, 1, 1, 1], [0.2, 1.3, 1.3, 1.3, 'smooth'], [0.35, 1.1, 1.1, 1.1, 'smooth'], [0.55, 1.4, 1.4, 1.4, 'smooth'], [0.7, 1.15, 1.15, 1.15, 'smooth'], [0.9, 1.5, 1.5, 1.5, 'smooth'], [1.0, 1.2, 1.2, 1.2]] },
    core: { rotation: [[0, 0, 0, 0], [0.5, 0, 90, 0, 'smooth'], [1.0, 0, 360, 0]] },
  };
  const tremble = (base, a) => { const out = []; let sgn = 1; for (let t = 0.3; t <= 0.85 + 1e-6; t += 0.05, sgn = -sgn) out.push([r2(t), base[0], base[1], base[2] + a * sgn]); return out; };
  for (const s of ['l', 'r']) {
    // передние лапы вверх и вперёд, дрожат
    warn[leg(s, 0)] = { rotation: [[0, 0, 0, 0], [0.25, 0, f(s) * 18, u(s) * 40, 'smooth'], ...tremble([0, f(s) * 18, u(s) * 40], 4), [1.0, 0, f(s) * 10, u(s) * 20, 'smooth']] };
    warn[knee(s, 0)] = { rotation: [[0, 0, 0, 0], [0.25, 0, 0, -u(s) * 30, 'smooth'], [1.0, 0, 0, -u(s) * 10, 'smooth']] };
    // остальные широко расставлены и уходят вниз — тело приподнято, ноги упираются
    for (const i of [1, 2, 3]) warn[leg(s, i)] = { rotation: [[0, 0, 0, 0], [0.25, 0, -f(s) * 4 * i, -u(s) * 6, 'smooth'], [1.0, 0, -f(s) * 6 * i, -u(s) * 10, 'smooth']] };
  }
  add('warn', 1.0, 'once', warn);

  // --- spring: прыжок 0.45 с: толчок, в полёте передние лапы с клыками вперёд, задние вытянуты назад ---
  const spring = {
    root: { rotation: [[0, 4, 0, 0], [0.08, -8, 0, 0], [0.3, 4, 0, 0, 'smooth'], [0.45, 0, 0, 0, 'smooth']] },
    head: { rotation: [[0, 6, 0, 0], [0.1, 16, 0, 0], [0.35, 10, 0, 0], [0.45, 0, 0, 0, 'smooth']] },
    thorax: { scale: [[0, 1, 1, 1], [0.08, 1.08, 0.9, 1.1], [0.2, 1, 1, 1, 'smooth'], [0.45, 1, 1, 1]] },
    core: spin(0.45, 0.25),
  };
  for (const [s, i] of LEGS) {
    const front = i < 2;
    const yaw = front ? f(s) * (i === 0 ? 30 : 16) : -f(s) * (i === 3 ? 34 : 18);
    const lift = front ? u(s) * 24 : u(s) * 6;
    spring[leg(s, i)] = { rotation: [[0, 0, 0, 0], [0.08, 0, 0, -u(s) * 10], [0.18, 0, yaw, lift, 'smooth'], [0.35, 0, yaw * 0.8, lift * 0.6], [0.45, 0, 0, 0, 'smooth']] };
    spring[knee(s, i)] = { rotation: [[0, 0, 0, 0], [0.18, 0, 0, front ? -u(s) * 20 : u(s) * 30, 'smooth'], [0.45, 0, 0, 0, 'smooth']] };
  }
  add('spring', 0.45, 'once', spring);

  // --- hurt: подбирает ноги и вздрагивает, мешочки сжимаются ---
  const hurt = {
    root: { position: [[0, 0, 0, 0], [0.06, 0, 0.4, 0.6], [0.3, 0, 0, 0, 'smooth']] },
    head: { rotation: [[0, 0, 0, 0], [0.06, 14, 0, 0], [0.3, 0, 0, 0, 'smooth']] },
    sac_l: { scale: [[0, 1, 1, 1], [0.06, 0.75, 0.75, 0.75], [0.3, 1, 1, 1, 'smooth']] },
    sac_r: { scale: [[0, 1, 1, 1], [0.06, 0.75, 0.75, 0.75], [0.3, 1, 1, 1, 'smooth']] },
  };
  for (const [s, i] of LEGS) hurt[leg(s, i)] = { rotation: [[0, 0, 0, 0], [0.06, 0, 0, u(s) * 12], [0.3, 0, 0, 0, 'smooth']] };
  add('hurt', 0.3, 'once', hurt);

  // --- death: ноги подгибаются, тело оседает на землю, лапы поджимаются к брюшку и затихают ---
  const death = {
    root: { position: [[0, 0, 0, 0], [0.4, 0, 0.6, 0, 'smooth'], [0.9, 0, -1.8, 0, 'smooth'], [1.2, 0, -1.8, 0]],
      rotation: [[0, 0, 0, 0], [0.4, 0, 0, 6, 'smooth'], [0.9, -4, 0, -4, 'smooth'], [1.2, -4, 0, -4]] },
    head: { rotation: [[0, 0, 0, 0], [0.9, -10, 0, 0, 'smooth'], [1.2, -10, 0, 0]] },
    sac_l: { scale: [[0, 1, 1, 1], [1.2, 0.7, 0.7, 0.7, 'smooth']] },
    sac_r: { scale: [[0, 1, 1, 1], [1.2, 0.7, 0.7, 0.7, 'smooth']] },
    core: { rotation: [[0, 0, 0, 0], [1.2, 0, 40, 0, 'smooth']] },
  };
  for (const [s, i] of LEGS) {
    const d = 0.05 * i; // ноги поджимаются по очереди
    death[leg(s, i)] = { rotation: [[0, 0, 0, 0], [0.4 + d, 0, 0, u(s) * 10, 'smooth'], [0.9 + d, 0, 0, u(s) * 46, 'smooth'], [1.2, 0, 0, u(s) * 50, 'smooth']] };
    death[knee(s, i)] = { rotation: [[0, 0, 0, 0], [0.9 + d, 0, 0, -u(s) * 60, 'smooth'], [1.2, 0, 0, -u(s) * 66, 'smooth']] };
  }
  add('death', 1.2, 'hold', death);

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
