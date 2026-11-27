// Риг и анимации для зомби-гуманоида (голова, тело, руки, ноги; усики на голове — по желанию).
// Текстуру не трогает. Можно запускать повторно на новой версии текстуры:
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/zombie.mjs
// Имена анимаций совпадают с sculk_zombie из MoggersAbyss: idle, walk, attack, hurt, spawn, emerge,
// jump, death, mine, build — модель можно ставить на его место без правок плагина.

const ARMS = 80; // руки вытянуты вперёд, как у ванильного зомби (X+ — конечность вперёд)

export default async (editor) => {
  const info = editor.info();
  const names = new Set(info.bones.flatMap(function walk(b) { return [b.name, ...(b.bones || []).flatMap(walk)]; }));
  const cubes = new Set(info.bones.flatMap(function walk(b) { return [...(b.cubes || []).map((c) => c.name), ...(b.bones || []).flatMap(walk)]; }));
  const head = names.has('hi_head') ? 'hi_head' : 'head';

  editor.batch(() => {
    // --- риг ---
    if (!names.has('root')) editor.addBone({ name: 'root', origin: [0, 0, 0] });
    // Тело гнётся в поясе, голова и руки следуют за ним; ноги — от корня.
    editor.setBone('body', { parent: 'root', origin: [0, 12, 0] });
    editor.setBone(head, { parent: 'body' });
    if (head === 'head') editor.setBone('head', { name: 'hi_head' }); // BetterModel: следует за взглядом, вместе с детьми
    for (const arm of ['right_arm', 'left_arm']) editor.setBone(arm, { parent: 'body' });
    for (const leg of ['right_leg', 'left_leg']) editor.setBone(leg, { parent: 'root' });
    // Усики-пластины получают свои кости, чтобы шевелиться, как у вардена.
    for (const [side, x] of [['right', 4], ['left', -4]]) {
      const cube = `tendril_${side}`, bone = `tendril_${side}_bone`;
      if (!cubes.has(cube)) continue;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: 'hi_head', origin: [x, 28, 0] });
      editor.setCube(cube, { bone });
    }
  });

  const tendrils = cubes.has('tendril_right') && cubes.has('tendril_left');
  const T = (r, l) => (tendrils ? { tendril_right_bone: r, tendril_left_bone: l } : {});
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });

  // --- idle: дыхание, голова медленно водит, руки чуть плавают, усики подрагивают ---
  add('idle', 3, 'loop', {
    body: { rotation: [[0, 0, 0, 0], [1.5, 2.5, 0, 0, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.75, -3, 7, 0, 'smooth'], [1.5, 0, 0, 0, 'smooth'], [2.25, -3, -7, 0, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, ARMS, 0, 4], [1.5, ARMS - 7, 0, 7, 'smooth'], [3, ARMS, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, ARMS + 2, 0, -4], [1.5, ARMS - 5, 0, -7, 'smooth'], [3, ARMS + 2, 0, -4, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.4, 0, 8, 14, 'smooth'], [0.6, 0, -4, -6, 'smooth'], [1.6, 0, 0, 0, 'smooth'], [3, 0, 0, 0]] },
      { rotation: [[0, 0, 0, 0], [1.4, 0, 0, 0], [1.8, 0, -8, -14, 'smooth'], [2.0, 0, 4, 6, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- walk: шаг 1 с, ноги ±30°, руки вытянуты и раскачиваются в противофазе ---
  add('walk', 1, 'loop', {
    root: { position: [[0, 0, 0, 0], [0.25, 0, -0.6, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth'], [0.75, 0, -0.6, 0, 'smooth'], [1, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -4, 4, 0], [0.5, -4, -4, 0, 'smooth'], [1, -4, 4, 0, 'smooth']] },
    hi_head: { rotation: [[0, 3, -4, 0], [0.5, 3, 4, 0, 'smooth'], [1, 3, -4, 0, 'smooth']] },
    right_leg: { rotation: [[0, 30, 0, 0], [0.5, -30, 0, 0, 'smooth'], [1, 30, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, -30, 0, 0], [0.5, 30, 0, 0, 'smooth'], [1, -30, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, ARMS - 8, 0, 3], [0.5, ARMS + 8, 0, 3, 'smooth'], [1, ARMS - 8, 0, 3, 'smooth']] },
    left_arm: { rotation: [[0, ARMS + 8, 0, -3], [0.5, ARMS - 8, 0, -3, 'smooth'], [1, ARMS + 8, 0, -3, 'smooth']] },
    ...T(
      { rotation: [[0, 0, -6, 6], [0.5, 0, 6, -4, 'smooth'], [1, 0, -6, 6, 'smooth']] },
      { rotation: [[0, 0, 6, 4], [0.5, 0, -6, -6, 'smooth'], [1, 0, 6, 4, 'smooth']] },
    ),
  });

  // --- attack: замах обеими руками вверх и удар сверху вниз с наклоном корпуса ---
  add('attack', 0.7, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.25, 8, 0, 0, 'smooth'], [0.4, -16, 0, 0], [0.7, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.25, 10, 0, 0, 'smooth'], [0.4, -10, 0, 0], [0.7, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, ARMS, 0, 4], [0.25, 150, 0, 10, 'smooth'], [0.4, 35, 0, 2], [0.7, ARMS, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, ARMS, 0, -4], [0.25, 150, 0, -10, 'smooth'], [0.4, 35, 0, -2], [0.7, ARMS, 0, -4, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.25, 0, 0, 20, 'smooth'], [0.4, 0, 0, -10], [0.7, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.25, 0, 0, -20, 'smooth'], [0.4, 0, 0, 10], [0.7, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- hurt: короткое вздрагивание назад ---
  add('hurt', 0.35, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.1, 10, 0, 0], [0.35, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.1, 14, 0, 0], [0.35, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, ARMS, 0, 4], [0.1, ARMS - 20, 0, 12], [0.35, ARMS, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, ARMS, 0, -4], [0.1, ARMS - 20, 0, -12], [0.35, ARMS, 0, -4, 'smooth']] },
  });

  // --- spawn / emerge: выбирается из скалка, цепляясь руками за край ---
  const emerge = (length) => ({
    root: { position: [[0, 0, -32, 0], [length * 0.55, 0, -10, 0, 'smooth'], [length * 0.8, 0, -2, 0, 'smooth'], [length, 0, 0, 0, 'smooth']].map(([t, ...v]) => [snap(t), ...v]) },
    body: { rotation: [[0, -25, 0, 0], [snap(length * 0.55), -15, 8, 0, 'smooth'], [snap(length * 0.8), -6, -4, 0, 'smooth'], [length, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 25, 0, 0], [snap(length * 0.55), 10, -10, 0, 'smooth'], [length, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 170, 0, 10], [snap(length * 0.35), 150, 0, 20, 'smooth'], [snap(length * 0.6), 120, 0, 8, 'smooth'], [length, ARMS, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, 165, 0, -10], [snap(length * 0.45), 140, 0, -20, 'smooth'], [snap(length * 0.7), 110, 0, -8, 'smooth'], [length, ARMS, 0, -4, 'smooth']] },
    right_leg: { rotation: [[0, -20, 0, 0], [snap(length * 0.8), 15, 0, 0, 'smooth'], [length, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 10, 0, 0], [snap(length * 0.85), -15, 0, 0, 'smooth'], [length, 0, 0, 0, 'smooth']] },
  });
  add('spawn', 2, 'once', emerge(2));
  add('emerge', 1.5, 'once', emerge(1.5));

  // --- jump: присел, оттолкнулся, поджал ноги ---
  add('jump', 0.6, 'once', {
    root: { position: [[0, 0, 0, 0], [0.1, 0, -1.5, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, 0, 0, 0], [0.1, -10, 0, 0, 'smooth'], [0.3, 6, 0, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.1, 20, 0, 0], [0.3, -25, 0, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.1, 20, 0, 0], [0.3, 15, 0, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, ARMS, 0, 4], [0.3, ARMS + 40, 0, 16, 'smooth'], [0.6, ARMS, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, ARMS, 0, -4], [0.3, ARMS + 40, 0, -16, 'smooth'], [0.6, ARMS, 0, -4, 'smooth']] },
  });

  // --- death: подламываются колени, падает лицом вниз (шипы на спине торчат вверх), руки тянутся вперёд ---
  add('death', 1.4, 'hold', {
    root: { rotation: [[0, 0, 0, 0], [0.3, 6, 0, 0, 'smooth'], [0.9, -90, 0, 0, 'smooth'], [1.0, -85, 0, 0, 'smooth'], [1.1, -90, 0, 0]],
            position: [[0, 0, 0, 0], [0.3, 0, -2, 0, 'smooth'], [0.9, 0, 2, 0, 'smooth'], [1.4, 0, 2, 0]] }, // грудь ложится на пол
    hi_head: { rotation: [[0, 0, 0, 0], [0.3, 15, 0, 0, 'smooth'], [0.9, 25, 35, 0, 'smooth'], [1.4, 25, 35, 0]] },
    right_arm: { rotation: [[0, ARMS, 0, 4], [0.3, ARMS + 30, 0, 10, 'smooth'], [0.9, 170, 0, 12, 'smooth'], [1.4, 170, 0, 12]] },
    left_arm: { rotation: [[0, ARMS, 0, -4], [0.3, ARMS + 20, 0, -10, 'smooth'], [0.9, 160, 0, -18, 'smooth'], [1.4, 160, 0, -18]] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.3, 25, 0, 0, 'smooth'], [0.9, -5, 0, 6, 'smooth'], [1.4, -5, 0, 6]] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.3, 30, 0, 0, 'smooth'], [0.9, 5, 0, -8, 'smooth'], [1.4, 5, 0, -8]] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.9, 0, 0, -35, 'smooth'], [1.4, 0, 0, -35]] },
      { rotation: [[0, 0, 0, 0], [0.9, 0, 0, 35, 'smooth'], [1.4, 0, 0, 35]] },
    ),
  });

  // --- mine: размах правой рукой, как киркой (цикл, пока копает) ---
  add('mine', 0.8, 'loop', {
    body: { rotation: [[0, 0, -6, 0], [0.3, 6, 6, 0, 'smooth'], [0.45, -10, -4, 0], [0.8, 0, -6, 0, 'smooth']] },
    right_arm: { rotation: [[0, ARMS, 0, 4], [0.3, 160, 0, 6, 'smooth'], [0.45, 40, 0, 2], [0.8, ARMS, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, ARMS - 20, 0, -6], [0.4, ARMS - 10, 0, -8, 'smooth'], [0.8, ARMS - 20, 0, -6, 'smooth']] },
    hi_head: { rotation: [[0, -10, 0, 0], [0.45, -18, 0, 0], [0.8, -10, 0, 0, 'smooth']] },
  });

  // --- build: тянется вперёд-вниз и ставит блок ---
  add('build', 0.6, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.25, -14, 0, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.25, -12, 0, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, ARMS, 0, 4], [0.25, 55, 0, -4, 'smooth'], [0.35, 50, 0, -4], [0.6, ARMS, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, ARMS, 0, -4], [0.25, 60, 0, 4, 'smooth'], [0.35, 55, 0, 4], [0.6, ARMS, 0, -4, 'smooth']] },
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};

function snap(t) { return Math.round(t / 0.05) * 0.05; }
