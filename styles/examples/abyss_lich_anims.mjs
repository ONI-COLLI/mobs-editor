// Анимации Лича Бездны (abyss_lich). Запуск после сборщика модели:
//   node tools/agent.mjs <file> --new zombie --run styles/examples/abyss_lich.mjs --run styles/examples/abyss_lich_anims.mjs
// или к готовому файлу: node tools/agent.mjs "library/Мобы/Лич.mob.json" --role animations --run styles/examples/abyss_lich_anims.mjs
//
// Лич парит, меч (кость sword, пивот в центре меча, мир [9.5, 20, -2.5]) летает сам по себе — им правит магия.
// idle — парение, меч покачивается рядом и раз в цикл делает оборот-флориш (как стойки персонажей в Genshin).
// Атаки босса (запуск из MythicMobs: state{s=<имя>}):
//   sword_throw — метание меча: летит вперёд остриём, кувыркаясь, и возвращается
//   blade_fall  — падение клинка: меч взмывает над головой, вращается и обрушивается перед личем
//   blade_orbit — вихрь: меч плашмя кружит вокруг лича двумя кругами
//   soul_summon — призыв душ: меч вонзается в землю, лич поднимает руки, знак на земле разгорается
//                 (сюда потом добавятся призрачные руки и души)
//   curse       — проклятие: короткий выброс левой руки (позже из ладони вылетит призрачная рука)
// Знаки поворота — см. CLAUDE.md «Анимации». У меча: +X — остриё (низ) уходит вперёд, Z — наклон вбок, Y — вращение вокруг клинка.

const R0 = [9.5, -2.5];                      // где стоит меч (x, z), центр орбиты — ось лича
const orbit = (deg, r, h = 0) => { const a = (deg * Math.PI) / 180; return [r * Math.cos(a) - R0[0], h, r * Math.sin(a) - R0[1]]; };
const A0 = (Math.atan2(R0[1], R0[0]) * 180) / Math.PI;   // угол меча в покое (≈ −15°)
const round = (v) => Math.round(v * 100) / 100;
const K = (t, v, ease) => (ease ? [t, ...v.map(round), ease] : [t, ...v.map(round)]);

export default (editor) => editor.batch(() => {
  /* ----- idle: парение 4 с ----- */
  editor.addAnimation({ name: 'idle', length: 4, loop: 'loop', bones: {
    root: { position: [K(0, [0, 0, 0]), K(1, [0, 1.5, 0], 'smooth'), K(2, [0, 0, 0], 'smooth'), K(3, [0, 1.5, 0], 'smooth'), K(4, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(1, [2, 0, 0], 'smooth'), K(2, [0, 0, 0], 'smooth'), K(3, [2, 0, 0], 'smooth'), K(4, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(1.2, [-3, -10, 0], 'smooth'), K(2, [4, -14, 0], 'smooth'), K(3, [-2, 6, 0], 'smooth'), K(4, [0, 0, 0], 'smooth')] },
    // правая рука ведёт меч: на флорише поднимается и отводится к нему
    right_arm: { rotation: [K(0, [-6, 0, 8]), K(1.2, [-4, 0, 10], 'smooth'), K(1.6, [30, 0, 35], 'smooth'), K(2.4, [40, 0, 30], 'smooth'), K(2.9, [-6, 0, 8], 'smooth'), K(4, [-6, 0, 8], 'smooth')] },
    left_arm: { rotation: [K(0, [-4, 0, -8]), K(1, [2, 0, -10], 'smooth'), K(2, [-4, 0, -8], 'smooth'), K(3, [2, 0, -10], 'smooth'), K(4, [-4, 0, -8], 'smooth')] },
    right_leg: { rotation: [K(0, [6, 0, 2]), K(1, [10, 0, 2], 'smooth'), K(2, [6, 0, 2], 'smooth'), K(3, [10, 0, 2], 'smooth'), K(4, [6, 0, 2], 'smooth')] },
    left_leg: { rotation: [K(0, [10, 0, -2]), K(1, [5, 0, -2], 'smooth'), K(2, [10, 0, -2], 'smooth'), K(3, [5, 0, -2], 'smooth'), K(4, [10, 0, -2], 'smooth')] },
    mantle: { rotation: [K(0, [-4, 0, 0]), K(1, [-8, 0, 1], 'smooth'), K(2, [-4, 0, 0], 'smooth'), K(3, [-8, 0, -1], 'smooth'), K(4, [-4, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(1, [-4, 0, 3], 'smooth'), K(2, [2, 0, 0], 'smooth'), K(3, [-4, 0, -3], 'smooth'), K(4, [0, 0, 0], 'smooth')] },
    // меч: покачивается в противофазе к личу; в 1.6–2.6 c взлетает, делает оборот вокруг клинка с наклоном и опускается
    sword: {
      position: [K(0, [0, 1, 0]), K(1, [0, 0, 0], 'smooth'), K(1.6, [1, 5, -1], 'smooth'), K(2.6, [1, 5, -1]), K(3.1, [0, 2, 0], 'smooth'), K(4, [0, 1, 0], 'smooth')],
      rotation: [K(0, [0, 0, 0]), K(1.6, [0, 0, -8], 'smooth'), K(1.85, [0, 90, -14]), K(2.1, [0, 180, -14]), K(2.35, [0, 270, -14]), K(2.6, [0, 360, -8], 'smooth'), K(3.1, [0, 360, 0], 'smooth'), K(4, [0, 360, 0])],
    },
  } });

  /* ----- walk: полёт вперёд 1.2 с ----- */
  editor.addAnimation({ name: 'walk', length: 1.2, loop: 'loop', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.6, [0, 1, 0], 'smooth'), K(1.2, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [-10, 0, 0]), K(0.6, [-12, 0, 0], 'smooth'), K(1.2, [-10, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [8, 0, 0]), K(0.6, [10, 0, 0], 'smooth'), K(1.2, [8, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [-15, 0, 10]), K(0.6, [-22, 0, 12], 'smooth'), K(1.2, [-15, 0, 10], 'smooth')] },
    left_arm: { rotation: [K(0, [-22, 0, -12]), K(0.6, [-15, 0, -10], 'smooth'), K(1.2, [-22, 0, -12], 'smooth')] },
    right_leg: { rotation: [K(0, [-25, 0, 2]), K(0.6, [-32, 0, 2], 'smooth'), K(1.2, [-25, 0, 2], 'smooth')] },
    left_leg: { rotation: [K(0, [-32, 0, -2]), K(0.6, [-25, 0, -2], 'smooth'), K(1.2, [-32, 0, -2], 'smooth')] },
    mantle: { rotation: [K(0, [-22, 0, 0]), K(0.3, [-28, 0, 2], 'smooth'), K(0.6, [-22, 0, 0], 'smooth'), K(0.9, [-28, 0, -2], 'smooth'), K(1.2, [-22, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [-4, 0, 0]), K(0.3, [-7, 0, 3], 'smooth'), K(0.6, [-4, 0, 0], 'smooth'), K(0.9, [-7, 0, -3], 'smooth'), K(1.2, [-4, 0, 0], 'smooth')] },
    // меч летит рядом, остриём чуть назад
    sword: {
      position: [K(0, [1, 2, 2]), K(0.6, [1, 3, 2], 'smooth'), K(1.2, [1, 2, 2], 'smooth')],
      rotation: [K(0, [-15, 0, -6]), K(0.6, [-18, 0, -8], 'smooth'), K(1.2, [-15, 0, -6], 'smooth')],
    },
  } });

  /* ----- spawn: поднимается из бездны, меч падает с неба 2.6 с ----- */
  editor.addAnimation({ name: 'spawn', length: 2.6, loop: 'once', bones: {
    sigil: { scale: [K(0, [0.01, 1, 0.01]), K(0.5, [1.15, 1, 1.15], 'smooth'), K(0.8, [1, 1, 1], 'smooth')], rotation: [K(0, [0, -90, 0]), K(0.8, [0, 0, 0], 'smooth')] },
    root: { position: [K(0, [0, -40, 0]), K(0.4, [0, -40, 0]), K(1.6, [0, 2, 0], 'smooth'), K(2.1, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [-30, 0, 0]), K(1.4, [-30, 0, 0]), K(1.9, [15, 0, 0], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(1.5, [0, 0, 10]), K(1.8, [60, 0, 40], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(1.5, [0, 0, -10]), K(1.8, [60, 0, -40], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    sword: {
      position: [K(0, [0, 90, 0]), K(1.4, [0, 90, 0]), K(1.8, [0, -3, 0]), K(2.0, [0, 1, 0], 'smooth'), K(2.6, [0, 0, 0], 'smooth')],
      rotation: [K(0, [0, 0, 0]), K(1.4, [0, 0, 0]), K(1.8, [0, 360, 0]), K(2.6, [0, 360, 0])],
    },
  } });

  /* ----- death: меч падает, лич оседает и уходит в бездну 3 с (замирает) ----- */
  editor.addAnimation({ name: 'death', length: 3, loop: 'hold', bones: {
    sword: {
      position: [K(0, [0, 0, 0]), K(0.6, [3, 0, 0], 'smooth'), K(1.1, [10, -18, 0])],
      rotation: [K(0, [0, 0, 0]), K(0.6, [0, 0, 20], 'smooth'), K(1.1, [0, 0, 88])],
    },
    root: { position: [K(0, [0, 0, 0]), K(0.4, [0, 2, 0], 'smooth'), K(1.0, [0, -2, 0]), K(1.8, [0, -2, 0]), K(3, [0, -38, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.4, [12, 0, 0], 'smooth'), K(1.0, [-28, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.4, [25, 0, 0], 'smooth'), K(1.0, [-35, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [-20, 0, 40], 'smooth'), K(1.0, [25, 0, 8], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [-20, 0, -40], 'smooth'), K(1.0, [25, 0, -8], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.0, [-15, 0, 0], 'smooth')] },
    sigil: { scale: [K(0, [1, 1, 1]), K(1.8, [1, 1, 1]), K(2.2, [1.2, 1, 1.2], 'smooth'), K(3, [0.01, 1, 0.01], 'smooth')] },
  } });

  /* ----- sword_throw: метание меча 1.8 с ----- */
  const spin = [];   // кувырок остриём вперёд: по 180° на ключ
  for (let i = 0; i <= 6; i++) spin.push(K(0.6 + i * 0.15, [90 + i * 180, 0, 0]));
  editor.addAnimation({ name: 'sword_throw', length: 1.8, loop: 'once', bones: {
    body: { rotation: [K(0, [0, 0, 0]), K(0.4, [6, -15, 0], 'smooth'), K(0.6, [-10, 12, 0]), K(1.4, [-4, 6, 0], 'smooth'), K(1.8, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.4, [5, 10, 0], 'smooth'), K(0.6, [-5, -8, 0]), K(1.8, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [-50, 0, 25], 'smooth'), K(0.6, [80, 0, 10]), K(1.3, [70, 0, 10]), K(1.55, [40, 0, 20], 'smooth'), K(1.8, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [20, 0, -20], 'smooth'), K(0.6, [-30, 0, -15]), K(1.8, [0, 0, 0], 'smooth')] },
    sword: {
      position: [K(0, [0, 0, 0]), K(0.4, [-2, 8, 4], 'smooth'), K(0.6, [-4, 6, -6]), K(1.05, [-6, 6, -46], 'smooth'), K(1.5, [-2, 6, -6], 'smooth'), K(1.8, [0, 0, 0], 'smooth')],
      rotation: [K(0, [0, 0, 0]), K(0.4, [90, 0, 0], 'smooth'), ...spin.slice(1), K(1.8, [1080, 0, 0], 'smooth')],
    },
  } });

  /* ----- blade_fall: падение клинка 2.2 с ----- */
  editor.addAnimation({ name: 'blade_fall', length: 2.2, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.6, [0, 4, 0], 'smooth'), K(1.3, [0, 5, 0]), K(1.45, [0, -1, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.6, [8, 0, 0], 'smooth'), K(1.3, [10, 0, 0]), K(1.45, [-18, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.6, [18, 0, 0], 'smooth'), K(1.3, [18, 0, 0]), K(1.45, [-20, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.6, [165, 0, 10], 'smooth'), K(1.3, [170, 0, 10]), K(1.45, [50, 0, 5]), K(1.9, [45, 0, 5]), K(2.2, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.6, [140, 0, -15], 'smooth'), K(1.3, [150, 0, -15]), K(1.45, [40, 0, -5]), K(2.2, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.3, [-6, 0, 0], 'smooth'), K(1.45, [-25, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    // взлёт над головой → раскрутка → удар остриём в землю перед личем → возврат
    sword: {
      position: [K(0, [0, 0, 0]), K(0.6, [-9.5, 34, 2.5], 'smooth'), K(1.3, [-9.5, 38, 2.5]), K(1.45, [-9.5, -6, -18]), K(1.9, [-9.5, -6, -18]), K(2.2, [0, 0, 0], 'smooth')],
      rotation: [K(0, [0, 0, 0]), K(0.6, [0, 180, 0], 'smooth'), K(0.8, [0, 360, 0]), K(1.0, [0, 540, 0]), K(1.2, [0, 720, 0]), K(1.3, [0, 720, 0], 'smooth'), K(1.45, [-15, 720, 0]), K(1.9, [-15, 720, 0]), K(2.2, [0, 720, 0], 'smooth')],
    },
  } });

  /* ----- blade_orbit: вихрь — меч плашмя кружит вокруг лича 2.4 с ----- */
  const orb = [K(0, [0, 0, 0])], orbRot = [K(0, [0, 0, 0])];
  for (let i = 0; i <= 16; i++) {                       // два круга по 8 ключей, радиус 16, на высоте пояса
    const t = 0.3 + i * 0.1125;
    orb.push(K(t, orbit(A0 + i * 45, 16, -2), i === 0 ? 'smooth' : undefined));
    orbRot.push(K(t, [0, -i * 90, 90], i === 0 ? 'smooth' : undefined));
  }
  orb.push(K(2.4, [0, 0, 0], 'smooth')); orbRot.push(K(2.4, [0, -1440, 0], 'smooth'));
  editor.addAnimation({ name: 'blade_orbit', length: 2.4, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.3, [0, 3, 0], 'smooth'), K(2.1, [0, 3, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.3, [4, 0, 0], 'smooth'), K(1.2, [4, -20, 0], 'smooth'), K(2.1, [4, 20, 0], 'smooth'), K(2.4, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [10, 0, 0], 'smooth'), K(2.1, [10, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [0, 0, 70], 'smooth'), K(2.1, [0, 0, 75]), K(2.4, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [0, 0, -70], 'smooth'), K(2.1, [0, 0, -75]), K(2.4, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.3, [-15, 0, 0], 'smooth'), K(2.1, [-18, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(0.3, [-4, 0, 8], 'smooth'), K(2.1, [-4, 0, -8]), K(2.4, [0, 0, 0], 'smooth')] },
    sword: { position: orb, rotation: orbRot },
  } });

  /* ----- soul_summon: призыв душ 2.6 с (позже — призрачные руки и души из знака) ----- */
  editor.addAnimation({ name: 'soul_summon', length: 2.6, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.8, [0, 1, 0], 'smooth'), K(1.4, [0, 6, 0], 'smooth'), K(2.1, [0, 6, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.8, [-8, 0, 0], 'smooth'), K(1.4, [5, 0, 0], 'smooth'), K(2.1, [5, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.8, [-15, 0, 0], 'smooth'), K(1.4, [16, 0, 0], 'smooth'), K(2.1, [16, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [70, 0, 10], 'smooth'), K(0.8, [20, 0, 10]), K(1.4, [160, 0, 25], 'smooth'), K(2.1, [165, 0, 28]), K(2.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.8, [-10, 0, -10], 'smooth'), K(1.4, [160, 0, -25], 'smooth'), K(2.1, [165, 0, -28]), K(2.6, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.4, [-20, 0, 0], 'smooth'), K(2.1, [-22, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(1.4, [8, 0, 3], 'smooth'), K(2.1, [6, 0, -3]), K(2.6, [0, 0, 0], 'smooth')] },   // голова запрокинута — коса висит
    // меч встаёт перед личем и вонзается в землю
    sword: {
      position: [K(0, [0, 0, 0]), K(0.5, [-9.5, 8, -10], 'smooth'), K(0.8, [-9.5, -5, -10]), K(2.2, [-9.5, -5, -10]), K(2.6, [0, 0, 0], 'smooth')],
      rotation: [K(0, [0, 0, 0]), K(0.5, [0, 90, 0], 'smooth'), K(0.8, [0, 90, 0]), K(2.2, [0, 90, 0]), K(2.6, [0, 0, 0], 'smooth')],
    },
    // знак на земле разгорается и проворачивается
    sigil: {
      scale: [K(0, [1, 1, 1]), K(0.8, [1, 1, 1]), K(1.1, [1.45, 1, 1.45], 'smooth'), K(1.6, [1.3, 1, 1.3], 'smooth'), K(2.1, [1.4, 1, 1.4], 'smooth'), K(2.6, [1, 1, 1], 'smooth')],
      rotation: [K(0, [0, 0, 0]), K(0.8, [0, 0, 0]), K(2.6, [0, 90, 0], 'smooth')],
    },
  } });

  /* ----- curse: проклятие 1.0 с (позже из ладони вылетит призрачная рука) ----- */
  editor.addAnimation({ name: 'curse', length: 1, loop: 'once', bones: {
    body: { rotation: [K(0, [0, 0, 0]), K(0.3, [4, -18, 0], 'smooth'), K(0.45, [-6, 20, 0]), K(1, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [6, 12, 0], 'smooth'), K(0.45, [-4, -14, 0]), K(1, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [-30, 0, -45], 'smooth'), K(0.45, [95, 0, -5]), K(0.7, [90, 0, -8]), K(1, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.45, [-15, 0, 20]), K(1, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.45, [-14, 0, 4]), K(1, [0, 0, 0], 'smooth')] },
    sword: {
      position: [K(0, [0, 0, 0]), K(0.45, [2, 2, 1]), K(1, [0, 0, 0], 'smooth')],
      rotation: [K(0, [0, 0, 0]), K(0.45, [0, 0, -18]), K(1, [0, 0, 0], 'smooth')],
    },
  } });
});
