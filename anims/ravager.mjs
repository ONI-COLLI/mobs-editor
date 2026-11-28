// Риг и анимации для скалк-разорителя (равагер: рога, челюсть, сенсоры на спине, усики у головы).
// MoggersAbyss (SculkRaiders, роль RAVAGER — «гигант», 1 тик = 1 шаг):
//   charge 26 тиков (1.3 с) → dash (рывок до 32 тиков, петля) → recover 22 тика (1.1 с);
//   attack — удар головой на 12-м тике (0.6 с), конец на 26-м (1.3 с);
//   smash — пока проламывает блоки перед собой (animate не перезапускает ту же анимацию — поэтому петля);
//   walk, idle; hurt и death — общие.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/ravager.mjs
//
// Ноги: bone right_*_leg стоит на −X, left_*_leg на +X; шарнир наверху (y=37). X+ выносит ногу вперёд (−Z).
// Голова смотрит в −Z: X+ поднимает морду, X− опускает (таран); челюсть открывается X−.

export default async (editor) => {
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const info = editor.info();
  const names = new Set(info.bones.flatMap(all).map((b) => b.name));
  const cubes = new Set(info.bones.flatMap(all).flatMap((b) => (b.cubes || []).map((c) => c.name)));
  const H = names.has('h_head') ? 'h_head' : 'hi_head';

  editor.batch(() => {
    // корень у правого края (+X): при смерти разоритель заваливается на бок и ложится на землю
    editor.setBone('root', { origin: [12, 0, 0] });
    // корпус качается вокруг середины спины, голова держится на корпусе
    editor.setBone('body', { origin: [0, 32, 6] });
    editor.setBone(H, { parent: 'body' });
    if (!names.has('sensors')) editor.addBone({ name: 'sensors', parent: 'body', origin: [0, 36, 4] });
    for (const c of ['sensor_a_x', 'sensor_a_z', 'sensor_b_x', 'sensor_b_z']) if (cubes.has(c)) editor.setCube(c, { bone: 'sensors' });
    for (const [side, x] of [['right', 8], ['left', -8]]) {
      const cube = `tendril_${side}`, bone = `tendril_${side}_bone`;
      if (!cubes.has(cube)) continue;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: H, origin: [x, 30.5, -17.5] });
      editor.setCube(cube, { bone });
    }
  });

  const ALL = ['idle', 'walk', 'charge', 'dash', 'recover', 'attack', 'smash', 'hurt', 'death'];
  for (const a of ALL) if (editor.listAnimations().some((x) => (x.name ?? x) === a)) editor.removeAnimation(a);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const T = (px, nx) => ({ tendril_right_bone: px, tendril_left_bone: nx }); // tendril_right на +X
  const loop = (len, a, b) => ({ rotation: [[0, ...a], [len / 2, ...b, 'smooth'], [len, ...a, 'smooth']] });
  const Z = [0, 0, 0];
  const sh = (t0, t1, step, a, axis, base) => {
    const o = []; let s = 1;
    for (let t = t0; t <= t1 + 1e-6; t += step, s = -s) { const v = [...base]; v[axis] += a * s; o.push([Math.round(t * 100) / 100, ...v]); }
    return o;
  };
  // ноги рысью: диагональные пары вместе
  const trot = (len, a) => {
    const k = (s) => loop(len, [s * a, 0, 0], [-s * a, 0, 0]);
    return { right_front_leg: k(1), left_back_leg: k(1), left_front_leg: k(-1), right_back_leg: k(-1) };
  };

  // --- idle: тяжело дышит, поводит мордой, сенсоры на спине подрагивают, изредка клацает челюстью ---
  add('idle', 2.8, 'loop', {
    body: { rotation: [[0, 0, 0, 0], [1.4, -1.5, 0, 0, 'smooth'], [2.8, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.7, -4, 12, 0, 'smooth'], [1.3, -4, 12, 0], [2.0, -2, -10, 0, 'smooth'], [2.8, 0, 0, 0, 'smooth']] },
    jaw: { rotation: [[0, 0, 0, 0], [1.4, 0, 0, 0], [1.5, -14, 0, 0], [1.6, 0, 0, 0], [1.7, -10, 0, 0], [1.8, 0, 0, 0], [2.8, 0, 0, 0]] },
    sensors: { rotation: [[0, 0, 0, 0], [0.9, 0, 0, 0], ...sh(0.95, 1.2, 0.05, 3, 2, Z).map((k) => [...k, 'step']), [1.25, 0, 0, 0], [2.8, 0, 0, 0]] },
    ...T(loop(2.8, Z, [0, 0, 10]), loop(2.8, Z, [0, 0, -10])),
  });

  // --- walk: тяжёлая поступь, голова кивает в такт шагам ---
  add('walk', 1.0, 'loop', {
    ...trot(1.0, 18),
    root: { position: [[0, 0, 0, 0], [0.25, 0, 0.8, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth'], [0.75, 0, 0.8, 0, 'smooth'], [1.0, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, 0, 0, 2], [0.5, 0, 0, -2, 'smooth'], [1.0, 0, 0, 2, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.25, -5, 0, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth'], [0.75, -5, 0, 0, 'smooth'], [1.0, 0, 0, 0, 'smooth']] },
    ...T(loop(1.0, [0, 0, -6], [0, 0, 6]), loop(1.0, [0, 0, 6], [0, 0, -6])),
  });

  // --- charge (1.3 с): опускает голову рогами вперёд, бьёт передней ногой о землю, ревёт (челюсть), сенсоры дыбом ---
  add('charge', 1.3, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.4, -6, 0, 0, 'smooth'], [1.3, -8, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.4, -18, 0, 0, 'smooth'], [0.7, -12, 0, 0, 'smooth'], [0.8, -22, 0, 0], [1.3, -24, 0, 0, 'smooth']] },
    jaw: { rotation: [[0, 0, 0, 0], [0.5, 0, 0, 0], [0.7, -24, 0, 0, 'smooth'], [0.95, -24, 0, 0], [1.1, 0, 0, 0, 'smooth'], [1.3, 0, 0, 0]] },
    // правая передняя нога роет землю дважды
    right_front_leg: { rotation: [[0, 0, 0, 0], [0.2, 22, 0, 0, 'smooth'], [0.35, -14, 0, 0], [0.55, 22, 0, 0, 'smooth'], [0.7, -14, 0, 0], [1.3, 6, 0, 0, 'smooth']] },
    left_front_leg: { rotation: [[0, 0, 0, 0], [0.4, 8, 0, 0, 'smooth'], [1.3, 10, 0, 0]] },
    right_back_leg: { rotation: [[0, 0, 0, 0], [0.4, -10, 0, 0, 'smooth'], [1.3, -12, 0, 0]] },
    left_back_leg: { rotation: [[0, 0, 0, 0], [0.4, -10, 0, 0, 'smooth'], [1.3, -12, 0, 0]] },
    sensors: { rotation: [[0, 0, 0, 0], [0.7, 0, 0, 0], ...sh(0.75, 1.3, 0.05, 4, 2, Z)] },
    ...T({ rotation: [[0, 0, 0, 0], [0.7, 0, 0, 30, 'smooth'], [1.3, 20, 0, 24, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.7, 0, 0, -30, 'smooth'], [1.3, 20, 0, -24, 'smooth']] }),
  });

  // --- dash (петля 0.5 с): галоп, голова опущена рогами вперёд, корпус раскачивается ---
  add('dash', 0.5, 'loop', {
    // галоп: передние вместе, задние вместе со сдвигом
    right_front_leg: loop(0.5, [34, 0, 0], [-26, 0, 0]),
    left_front_leg: { rotation: [[0, 28, 0, 0], [0.25, -30, 0, 0, 'smooth'], [0.5, 28, 0, 0, 'smooth']] },
    right_back_leg: loop(0.5, [-30, 0, 0], [30, 0, 0]),
    left_back_leg: { rotation: [[0, -24, 0, 0], [0.25, 34, 0, 0, 'smooth'], [0.5, -24, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.125, 0, 2, 0, 'smooth'], [0.25, 0, 0, 0, 'smooth'], [0.375, 0, 2, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -8, 0, 0], [0.25, -2, 0, 0, 'smooth'], [0.5, -8, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, -22, 0, 0], [0.25, -26, 0, 0, 'smooth'], [0.5, -22, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 30, 0, -10], [0.5, 30, 0, -10]] }, { rotation: [[0, 30, 0, 10], [0.5, 30, 0, 10]] }),
  });

  // --- recover (1.1 с): тормозит, мотает оглушённой головой, фыркает ---
  add('recover', 1.1, 'once', {
    body: { rotation: [[0, -8, 0, 0], [0.15, 4, 0, 0], [0.4, 0, 0, 0, 'smooth'], [1.1, 0, 0, 0]] },
    [H]: { rotation: [[0, -22, 0, 0], [0.15, 6, 0, 0], [0.35, 0, 16, 10, 'smooth'], [0.55, 0, -16, -10, 'smooth'], [0.75, 0, 12, 6, 'smooth'], [0.9, 0, -6, -4, 'smooth'], [1.1, 0, 0, 0, 'smooth']] },
    jaw: { rotation: [[0, 0, 0, 0], [0.9, 0, 0, 0], [0.95, -12, 0, 0], [1.05, 0, 0, 0], [1.1, 0, 0, 0]] },
    right_front_leg: { rotation: [[0, 34, 0, 0], [0.15, -10, 0, 0], [0.4, 0, 0, 0, 'smooth'], [1.1, 0, 0, 0]] },
    left_front_leg: { rotation: [[0, 28, 0, 0], [0.15, -14, 0, 0], [0.4, 0, 0, 0, 'smooth'], [1.1, 0, 0, 0]] },
    right_back_leg: { rotation: [[0, -30, 0, 0], [0.2, 8, 0, 0], [0.4, 0, 0, 0, 'smooth'], [1.1, 0, 0, 0]] },
    left_back_leg: { rotation: [[0, -24, 0, 0], [0.2, 10, 0, 0], [0.4, 0, 0, 0, 'smooth'], [1.1, 0, 0, 0]] },
    ...T({ rotation: [[0, 30, 0, -10], [0.35, 0, 0, 20, 'smooth'], [0.55, 0, 0, -10, 'smooth'], [1.1, 0, 0, 0, 'smooth']] }, { rotation: [[0, 30, 0, 10], [0.35, 0, 0, 10, 'smooth'], [0.55, 0, 0, -20, 'smooth'], [1.1, 0, 0, 0, 'smooth']] }),
  });

  // --- attack (1.3 с): опускает голову, рывком подбрасывает рога вверх на 0.6 с (удар), рычит, возвращается ---
  add('attack', 1.3, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.4, -6, 0, 0, 'smooth'], [0.6, 6, 0, 0], [0.8, 4, 0, 0, 'smooth'], [1.3, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.4, -26, 0, 0, 'smooth'], [0.6, 30, 0, 0], [0.8, 24, 0, 0, 'smooth'], [1.3, 0, 0, 0, 'smooth']] },
    jaw: { rotation: [[0, 0, 0, 0], [0.4, 0, 0, 0], [0.6, -30, 0, 0], [0.9, -26, 0, 0, 'smooth'], [1.1, 0, 0, 0, 'smooth'], [1.3, 0, 0, 0]] },
    right_front_leg: { rotation: [[0, 0, 0, 0], [0.4, -8, 0, 0, 'smooth'], [0.6, 12, 0, 0], [1.3, 0, 0, 0, 'smooth']] },
    left_front_leg: { rotation: [[0, 0, 0, 0], [0.4, -8, 0, 0, 'smooth'], [0.6, 12, 0, 0], [1.3, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.4, 0, 0, 1, 'smooth'], [0.6, 0, 1, -2], [1.3, 0, 0, 0, 'smooth']] },
    sensors: { rotation: [[0, 0, 0, 0], [0.6, 0, 0, 0], ...sh(0.6, 0.9, 0.05, 4, 2, Z), [1.3, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [0.6, 0, 0, 30], [1.3, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.6, 0, 0, -30], [1.3, 0, 0, 0, 'smooth']] }),
  });

  // --- smash (петля 0.8 с): таранит блок перед собой — отводит голову и бьёт рогами, упираясь передними ногами ---
  add('smash', 0.8, 'loop', {
    body: { rotation: [[0, 2, 0, 0], [0.4, 4, 0, 0, 'smooth'], [0.5, -8, 0, 0], [0.8, 2, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, -10, 0, 0], [0.4, 12, 0, 0, 'smooth'], [0.5, -28, 0, 0], [0.6, -24, 0, 0], [0.8, -10, 0, 0, 'smooth']] },
    jaw: { rotation: [[0, 0, 0, 0], [0.45, -10, 0, 0], [0.55, 0, 0, 0], [0.8, 0, 0, 0]] },
    right_front_leg: { rotation: [[0, -10, 0, 0], [0.4, -14, 0, 0, 'smooth'], [0.5, -6, 0, 0], [0.8, -10, 0, 0, 'smooth']] },
    left_front_leg: { rotation: [[0, -10, 0, 0], [0.4, -14, 0, 0, 'smooth'], [0.5, -6, 0, 0], [0.8, -10, 0, 0, 'smooth']] },
    right_back_leg: { rotation: [[0, -12, 0, 0], [0.8, -12, 0, 0]] },
    left_back_leg: { rotation: [[0, -12, 0, 0], [0.8, -12, 0, 0]] },
    root: { position: [[0, 0, 0, 0], [0.4, 0, 0, 1, 'smooth'], [0.5, 0, 0, -1.4], [0.8, 0, 0, 0, 'smooth']] },
    sensors: { rotation: [[0, 0, 0, 0], [0.5, 0, 0, 0], [0.55, 0, 0, 5], [0.6, 0, 0, -4], [0.65, 0, 0, 2], [0.8, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 10], [0.5, 20, 0, -10], [0.8, 0, 0, 10, 'smooth']] }, { rotation: [[0, 0, 0, -10], [0.5, 20, 0, 10], [0.8, 0, 0, -10, 'smooth']] }),
  });

  // --- hurt: дёргается, мотнув головой ---
  add('hurt', 0.3, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.06, 4, 0, 3], [0.3, 0, 0, 0, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.06, 12, 10, 0], [0.3, 0, 0, 0, 'smooth']] },
    jaw: { rotation: [[0, 0, 0, 0], [0.06, -16, 0, 0], [0.3, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.06, 0, 0, 1.4], [0.3, 0, 0, 0, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [0.06, 0, 0, -20], [0.3, 0, 0, 0, 'smooth']] }, { rotation: [[0, 0, 0, 0], [0.06, 0, 0, 20], [0.3, 0, 0, 0, 'smooth']] }),
  });

  // --- death: шатается, ноги подкашиваются, заваливается на левый бок (+X) и затихает с открытой пастью ---
  add('death', 1.0, 'hold', {
    root: { rotation: [[0, 0, 0, 0], [0.25, 0, 0, 5, 'smooth'], [0.45, 0, 0, 0, 'smooth'], [0.8, 0, 0, -90, 'smooth'], [0.88, 0, 0, -85], [1.0, 0, 0, -90, 'smooth']] },
    [H]: { rotation: [[0, 0, 0, 0], [0.45, -10, 0, 0, 'smooth'], [1.0, -6, -10, 0, 'smooth']] },
    jaw: { rotation: [[0, 0, 0, 0], [0.8, -26, 0, 0, 'smooth'], [1.0, -22, 0, 0, 'smooth']] },
    right_front_leg: { rotation: [[0, 0, 0, 0], [0.45, 10, 0, -6, 'smooth'], [1.0, 20, 0, -18, 'smooth']] },
    right_back_leg: { rotation: [[0, 0, 0, 0], [0.45, -8, 0, -6, 'smooth'], [1.0, -16, 0, -18, 'smooth']] },
    left_front_leg: { rotation: [[0, 0, 0, 0], [0.45, 14, 0, 4, 'smooth'], [1.0, 26, 0, 10, 'smooth']] },
    left_back_leg: { rotation: [[0, 0, 0, 0], [0.45, -12, 0, 4, 'smooth'], [1.0, -22, 0, 10, 'smooth']] },
    sensors: { rotation: [[0, 0, 0, 0], [1.0, 0, 0, 20, 'smooth']] },
    ...T({ rotation: [[0, 0, 0, 0], [1.0, 0, 0, 30, 'smooth']] }, { rotation: [[0, 0, 0, 0], [1.0, 0, 0, -30, 'smooth']] }),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
