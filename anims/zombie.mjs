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

  // --- spawn / emerge: выбирается из земли по фазам ---
  // 1) правая рука вырывается вверх и бьёт ладонью о землю; 2) то же левой; 3) подтягивается на руках;
  // 4) выжимается, выносит колено и ставит ногу; 5) выпрямляется и встряхивает головой.
  // Углы рук считаются так, чтобы ладонь оставалась на уровне земли, пока тело поднимается.
  const plant = (rootY, bodyX) => {
    const shoulder = rootY + 12 + 10 * Math.cos(rad(bodyX)); // плечо: пояс (y=12) + 10 вверх, с наклоном корпуса
    const c = Math.max(-1, Math.min(1, (shoulder - 0.5) / 12)); // рука длиной 12, кисть на y≈0.5
    return Math.round(deg(Math.acos(c)) - bodyX);              // поворот руки относительно корпуса
  };
  const emerge = (length) => {
    const k = length / 4, t = (x) => snap(x * k);
    // [время, высота корня, наклон корпуса] — общая «траектория» подъёма
    const path = [[0, -34, -10], [0.35, -26, -10], [0.75, -27, -15], [0.9, -27, -14], [1.25, -26, -15], [1.6, -25, -18],
      [2.2, -18, -30], [2.8, -10, -40], [3.1, -4, -25], [3.5, 0, -8], [4, 0, 0]];
    const at = (time) => path.find((q) => q[0] === time);
    const P = (time) => plant(at(time)[1], at(time)[2]);
    return {
      root: { position: path.map(([time, y], i) => [t(time), 0, y, 0, i === 0 ? 'linear' : 'smooth']) },
      body: { rotation: path.map(([time, , bx], i) => [t(time), bx, time >= 2.2 && time <= 2.8 ? (time === 2.2 ? 6 : -6) : 0, 0, i === 0 ? 'linear' : 'smooth']) },
      hi_head: { rotation: [[0, 25, 0, 0], [t(0.75), 15, 10, 0, 'smooth'], [t(1.6), 20, -8, 0, 'smooth'], [t(2.2), 30, 0, 0, 'smooth'],
        [t(2.8), 35, 0, 0, 'smooth'], [t(3.5), 8, 0, 0, 'smooth'], [t(3.65), 0, -14, 4, 'smooth'], [t(3.8), 0, 10, -4, 'smooth'], [t(4), 0, 0, 0, 'smooth']] },
      // правая рука: вылет вверх, удар ладонью, держит опору, отталкивается, уходит в зомби-позу
      right_arm: { rotation: [[0, 0, 0, 0], [t(0.35), 178, 0, 25, 'smooth'], [t(0.75), P(0.75), 0, 6], [t(0.9), P(0.9) + 6, 0, 6, 'smooth'],
        [t(1.25), P(1.25), 0, 6, 'smooth'], [t(1.6), P(1.6), 0, 6, 'smooth'], [t(2.2), P(2.2), 0, 8, 'smooth'], [t(2.8), P(2.8), 0, 10, 'smooth'],
        [t(3.1), 45, 0, 10, 'smooth'], [t(3.5), 60, 0, 6, 'smooth'], [t(4), ARMS, 0, 4, 'smooth']] },
      // левая рука: ждёт под землёй, затем то же самое
      left_arm: { rotation: [[0, 0, 0, 0], [t(0.9), 0, 0, 0], [t(1.25), 178, 0, -25, 'smooth'], [t(1.6), P(1.6), 0, -6], [t(1.75), P(1.6) + 6, 0, -6, 'smooth'],
        [t(2.2), P(2.2), 0, -8, 'smooth'], [t(2.8), P(2.8), 0, -10, 'smooth'], [t(3.1), 50, 0, -10, 'smooth'], [t(3.5), 65, 0, -6, 'smooth'], [t(4), ARMS, 0, -4, 'smooth']] },
      // ноги болтаются в земле, правое колено выходит вперёд и ставит стопу, левая подтягивается
      right_leg: { rotation: [[0, 0, 0, 0], [t(2.2), -10, 0, 0, 'smooth'], [t(2.8), 60, 0, 0, 'smooth'], [t(3.1), 80, 0, 0, 'smooth'], [t(3.5), 15, 0, 0, 'smooth'], [t(4), 0, 0, 0, 'smooth']] },
      left_leg: { rotation: [[0, 0, 0, 0], [t(2.2), 10, 0, 0, 'smooth'], [t(2.8), -15, 0, 0, 'smooth'], [t(3.1), -25, 0, 0, 'smooth'], [t(3.5), -5, 0, 0, 'smooth'], [t(4), 0, 0, 0, 'smooth']] },
      ...T(
        { rotation: [[0, 0, 0, 0], [t(0.75), 0, 0, 25, 'smooth'], [t(1.0), 0, 0, -10, 'smooth'], [t(2.8), 0, 10, 15, 'smooth'], [t(3.7), 0, -8, -12, 'smooth'], [t(4), 0, 0, 0, 'smooth']] },
        { rotation: [[0, 0, 0, 0], [t(0.75), 0, 0, -25, 'smooth'], [t(1.0), 0, 0, 10, 'smooth'], [t(2.8), 0, -10, -15, 'smooth'], [t(3.7), 0, 8, 12, 'smooth'], [t(4), 0, 0, 0, 'smooth']] },
      ),
    };
  };
  add('spawn', 4, 'once', emerge(4));
  add('emerge', 3, 'once', emerge(3));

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
function rad(d) { return d * Math.PI / 180; }
function deg(r) { return r * 180 / Math.PI; }
