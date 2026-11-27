// Риг и анимации для скалк-резонатора: элитный зомби с короной, рёбрами на спине и плавниками на руках.
// Основа — anims/zombie.mjs (hurt, spawn, emerge, jump, death, mine, build), поверх свои:
// sonic_pulse и attack — накопление и выброс звуковой волны, melee — удар двумя руками, idle — гудит, walk — тяжёлый шаг.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/resonator.mjs
//
// MoggersAbyss (SculkZombieSpecialists): резонатор бьёт волной в ответ на урон. sonic_pulse стартует,
// 30 тиков (1.5 с) вокруг сходятся кольца, затем 20 тиков (до 2.5 с) волна расходится от моба.
// melee — при ударе вплотную.
import zombie from './zombie.mjs';

const BURST = 1.5; // выброс волны: s.age == 30 в pulse()
const LOW = 12;    // руки висят почти вдоль тела

// Мелкая дрожь: ключи через шаг dt между t0 и t1, амплитуда a по оси axis (0 X, 1 Y, 2 Z).
const jitter = (t0, t1, dt, a, axis, base = [0, 0, 0]) => {
  const out = [];
  let s = 1;
  for (let t = t0; t <= t1 + 1e-6; t += dt, s = -s) {
    const v = [...base]; v[axis] += a * s;
    out.push([Math.round(t * 100) / 100, ...v]);
  }
  return out;
};

export default async (editor) => {
  await zombie(editor);
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const info = editor.info();
  const names = new Set(info.bones.flatMap(all).map((b) => b.name));
  const cubes = new Set(info.bones.flatMap(all).flatMap((b) => (b.cubes || []).map((c) => c.name)));
  editor.batch(() => {
    // усики резонатора растут с y=27
    editor.setBone('tendril_right_bone', { origin: [4, 27, 0] });
    editor.setBone('tendril_left_bone', { origin: [-4, 27, 0] });
    // корона дрожит отдельно от головы
    if (!names.has('crown_bone')) editor.addBone({ name: 'crown_bone', parent: 'hi_head', origin: [0, 32, 0] });
    for (const c of ['head_crest', ...[1, 2, 3, 4].flatMap((i) => [`crown_prong_${i}`, `crown_tip_${i}`])])
      if (cubes.has(c)) editor.setCube(c, { bone: 'crown_bone' });
    // рёбра на спине раскрываются при накоплении волны
    for (const [side, x] of [['right', 3], ['left', -3]]) {
      const bone = `ribs_${side}`;
      if (!names.has(bone)) editor.addBone({ name: bone, parent: 'body', origin: [x, 20, 3] });
      for (const c of [`rib_${side}_1`, `rib_${side}_2`]) if (cubes.has(c)) editor.setCube(c, { bone });
    }
  });
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const T = (r, l) => ({ tendril_right_bone: r, tendril_left_bone: l });

  // --- sonic_pulse: руки сходятся к груди и дрожат, рёбра раскрываются, на 1.5 с — выброс, руки и голова назад ---
  const pulse = {
    root: { position: [[0, 0, 0, 0], [0.4, 0, -1, 0, 'smooth'], [1.3, 0, -1.6, 0, 'smooth'], [BURST, 0, 0.4, 0], [1.75, 0, -0.6, 0, 'smooth'], [2.5, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, 0, 0, 0], [0.4, -10, 0, 0, 'smooth'], [1.3, -16, 0, 0, 'smooth'], [BURST, 14, 0, 0], [1.9, 10, 0, 0, 'smooth'], [2.5, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.4, -6, 0, 0, 'smooth'], [1.3, -10, 0, 0, 'smooth'], [BURST, 24, 0, 0], [1.9, 18, 0, 0, 'smooth'], [2.5, 0, 0, 0, 'smooth']] },
    // ладони перед грудью (Z к телу), дрожат; на выбросе — широко в стороны
    right_arm: { rotation: [[0, LOW, 0, 4], [0.4, 75, 0, -28, 'smooth'], ...jitter(0.5, 1.3, 0.1, 4, 0, [80, 0, -30]), [BURST, 95, 0, 75], [1.9, 90, 0, 70, 'smooth'], [2.5, LOW, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, LOW, 0, -4], [0.4, 75, 0, 28, 'smooth'], ...jitter(0.5, 1.3, 0.1, -4, 0, [80, 0, 30]), [BURST, 95, 0, -75], [1.9, 90, 0, -70, 'smooth'], [2.5, LOW, 0, -4, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.4, 0, 0, 8, 'smooth'], [2.0, 0, 0, 8], [2.5, 0, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.4, 0, 0, -8, 'smooth'], [2.0, 0, 0, -8], [2.5, 0, 0, 0, 'smooth']] },
    ribs_right: { rotation: [[0, 0, 0, 0], [1.3, 0, 40, 0, 'smooth'], [BURST, 0, 60, 0], [1.6, 0, 50, 0], [2.5, 0, 0, 0, 'smooth']] },
    ribs_left: { rotation: [[0, 0, 0, 0], [1.3, 0, -40, 0, 'smooth'], [BURST, 0, -60, 0], [1.6, 0, -50, 0], [2.5, 0, 0, 0, 'smooth']] },
    crown_bone: { rotation: [[0, 0, 0, 0], ...jitter(0.4, 1.4, 0.05, 3, 2).map((k) => [...k, 'step']), [BURST, 0, 0, 0], [2.5, 0, 0, 0]] },
    ...T(
      { rotation: [[0, 0, 0, 0], ...jitter(0.4, 1.3, 0.1, 8, 2, [0, 0, 20]), [BURST, 0, 30, -30], [2.5, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], ...jitter(0.4, 1.3, 0.1, -8, 2, [0, 0, -20]), [BURST, 0, -30, 30], [2.5, 0, 0, 0, 'smooth']] },
    ),
  };
  add('sonic_pulse', 2.5, 'once', pulse);
  add('attack', 2.5, 'once', pulse);

  // --- melee: обе руки вверх и тяжёлый удар сверху вниз ---
  add('melee', 0.6, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.2, 10, 0, 0, 'smooth'], [0.32, -22, 0, 0], [0.6, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.2, 6, 0, 0, 'smooth'], [0.32, -8, 0, 0], [0.6, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, LOW, 0, 4], [0.2, 170, 0, -12, 'smooth'], [0.32, 60, 0, -6], [0.6, LOW, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, LOW, 0, -4], [0.2, 170, 0, 12, 'smooth'], [0.32, 60, 0, 6], [0.6, LOW, 0, -4, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.32, 0, -0.8, -1.2], [0.6, 0, 0, 0, 'smooth']] },
    ribs_right: { rotation: [[0, 0, 0, 0], [0.34, 0, 14, 0], [0.6, 0, 0, 0, 'smooth']] },
    ribs_left: { rotation: [[0, 0, 0, 0], [0.34, 0, -14, 0], [0.6, 0, 0, 0, 'smooth']] },
  });

  // --- idle: стоит прямо, рёбра медленно «дышат», корона и усики подрагивают от гула ---
  add('idle', 3, 'loop', {
    root: { position: [[0, 0, 0, 0], [1.5, 0, -0.3, 0, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, 0, 0, 0], [1.5, 2, 0, 0, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [1.0, 0, 0, 0], [1.4, -4, 10, 6, 'smooth'], [2.2, -4, 10, 6], [2.7, 0, 0, 0, 'smooth'], [3, 0, 0, 0]] },
    right_arm: { rotation: [[0, LOW, 0, 5], [1.5, LOW + 4, 0, 9, 'smooth'], [3, LOW, 0, 5, 'smooth']] },
    left_arm: { rotation: [[0, LOW, 0, -5], [1.5, LOW + 4, 0, -9, 'smooth'], [3, LOW, 0, -5, 'smooth']] },
    ribs_right: { rotation: [[0, 0, 0, 0], [1.5, 0, 14, 0, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    ribs_left: { rotation: [[0, 0, 0, 0], [1.5, 0, -14, 0, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    crown_bone: { rotation: [[0, 0, 0, 0], [0.6, 0, 0, 0], ...jitter(0.65, 1.0, 0.05, 2, 2).map((k) => [...k, 'step']), [1.05, 0, 0, 0], [3, 0, 0, 0]] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.75, 0, 0, 12, 'smooth'], [1.5, 0, 0, 0, 'smooth'], [2.25, 0, 0, 8, 'smooth'], [3, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.75, 0, 0, -12, 'smooth'], [1.5, 0, 0, 0, 'smooth'], [2.25, 0, 0, -8, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- walk: размеренный тяжёлый шаг, корпус прямой, руки качаются низко ---
  add('walk', 1.2, 'loop', {
    root: { position: [[0, 0, 0, 0], [0.3, 0, -0.8, 0, 'smooth'], [0.6, 0, 0, 0, 'smooth'], [0.9, 0, -0.8, 0, 'smooth'], [1.2, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -4, 5, 2], [0.6, -4, -5, -2, 'smooth'], [1.2, -4, 5, 2, 'smooth']] },
    hi_head: { rotation: [[0, 4, -5, -2], [0.6, 4, 5, 2, 'smooth'], [1.2, 4, -5, -2, 'smooth']] },
    right_leg: { rotation: [[0, 26, 0, 0], [0.6, -26, 0, 0, 'smooth'], [1.2, 26, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, -26, 0, 0], [0.6, 26, 0, 0, 'smooth'], [1.2, -26, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, -18, 0, 6], [0.6, 22, 0, 6, 'smooth'], [1.2, -18, 0, 6, 'smooth']] },
    left_arm: { rotation: [[0, 22, 0, -6], [0.6, -18, 0, -6, 'smooth'], [1.2, 22, 0, -6, 'smooth']] },
    ribs_right: { rotation: [[0, 0, 4, 0], [0.3, 0, 10, 0, 'smooth'], [0.6, 0, 4, 0, 'smooth'], [0.9, 0, 10, 0, 'smooth'], [1.2, 0, 4, 0, 'smooth']] },
    ribs_left: { rotation: [[0, 0, -4, 0], [0.3, 0, -10, 0, 'smooth'], [0.6, 0, -4, 0, 'smooth'], [0.9, 0, -10, 0, 'smooth'], [1.2, 0, -4, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, -6, 6], [0.6, 0, 6, -2, 'smooth'], [1.2, 0, -6, 6, 'smooth']] },
      { rotation: [[0, 0, 6, -6], [0.6, 0, -6, 2, 'smooth'], [1.2, 0, 6, -6, 'smooth']] },
    ),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
