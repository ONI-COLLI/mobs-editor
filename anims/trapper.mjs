// Риг и анимации для скалк-ловца: зомби-охотник с костяными наплечниками, ловит игрока скалковой нитью.
// Основа — anims/zombie.mjs (hurt, spawn, emerge, jump, death, mine, build), поверх свои:
// cast_rod и attack — заброс нити, reel_in — подтягивание, melee — хук, idle — осматривается, walk — крадётся.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/trapper.mjs
//
// MoggersAbyss (SculkZombieSpecialists): cast_rod стартует, 14 тиков (0.7 с) нить тянется от глаз к цели,
// на 0.7 с проверяется попадание; если нить зацепилась — играет reel_in, игрока тянут 16 тиков (0.8 с).
import zombie from './zombie.mjs';

const CAST = 0.7; // проверка попадания: TRAP_WINDUP = 14 тиков
const LOW = 30;   // охотник держит руки ниже, чем обычный зомби

export default async (editor) => {
  await zombie(editor);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const T = (r, l) => ({ tendril_right_bone: r, tendril_left_bone: l });

  // --- cast_rod: два оборота рукой над головой, бросок на 0.7 с, рука держит нить и возвращается ---
  const cast = {
    body: { rotation: [[0, 0, 0, 0], [0.2, 4, -14, 0, 'smooth'], [0.5, 8, -20, 0, 'smooth'], [CAST, -14, 12, 0], [0.9, -10, 8, 0, 'smooth'], [1.2, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.5, 4, 18, 0, 'smooth'], [CAST, -4, -8, 0], [0.9, -4, -8, 0], [1.2, 0, 0, 0, 'smooth']] },
    // вращение над головой: рука поднята, отклонение по Z ходит по кругу
    // у поднятой руки Z меняет смысл: минус уводит её наружу, иначе рука сливается с головой
    right_arm: { rotation: [[0, LOW, 0, 4], [0.15, 150, 0, -55, 'smooth'], [0.25, 185, 0, -30, 'smooth'], [0.4, 150, 0, -55, 'smooth'],
      [0.5, 185, 0, -30, 'smooth'], [0.6, 200, 0, -35, 'smooth'], [CAST, 95, 0, 2], [0.9, 92, 0, 2, 'smooth'], [1.2, LOW, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, LOW, 0, -4], [0.3, 60, 0, -12, 'smooth'], [CAST, 45, 0, -20], [0.9, 40, 0, -18, 'smooth'], [1.2, LOW, 0, -4, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.5, 18, 0, -4, 'smooth'], [0.9, 14, 0, -4, 'smooth'], [1.2, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.5, -12, 0, 4, 'smooth'], [0.9, -16, 0, 4, 'smooth'], [1.2, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [CAST, 0, -0.5, -1], [1.2, 0, 0, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.5, 0, 0, 20, 'smooth'], [CAST, 0, 0, -15], [1.2, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.5, 0, 0, -20, 'smooth'], [CAST, 0, 0, 15], [1.2, 0, 0, 0, 'smooth']] },
    ),
  };
  add('cast_rod', 1.2, 'once', cast);
  add('attack', 1.2, 'once', cast);

  // --- reel_in: перебирает руками, как будто тянет верёвку; корпус откинут назад, ноги в упоре ---
  add('reel_in', 0.8, 'loop', {
    body: { rotation: [[0, 12, 6, 0], [0.4, 12, -6, 0, 'smooth'], [0.8, 12, 6, 0, 'smooth']] },
    hi_head: { rotation: [[0, -6, -4, 0], [0.4, -6, 4, 0, 'smooth'], [0.8, -6, -4, 0, 'smooth']] },
    right_arm: { rotation: [[0, 95, 0, -6], [0.4, 40, 0, 8, 'smooth'], [0.8, 95, 0, -6, 'smooth']] },
    left_arm: { rotation: [[0, 40, 0, -8], [0.4, 95, 0, 6, 'smooth'], [0.8, 40, 0, -8, 'smooth']] },
    right_leg: { rotation: [[0, -18, 0, 4], [0.8, -18, 0, 4]] },
    left_leg: { rotation: [[0, 20, 0, -4], [0.8, 20, 0, -4]] },
    root: { position: [[0, 0, -0.6, 0], [0.2, 0, -0.9, 0.3, 'smooth'], [0.4, 0, -0.6, 0, 'smooth'], [0.6, 0, -0.9, 0.3, 'smooth'], [0.8, 0, -0.6, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, -10], [0.4, 0, 0, -18, 'smooth'], [0.8, 0, 0, -10, 'smooth']] },
      { rotation: [[0, 0, 0, 10], [0.4, 0, 0, 18, 'smooth'], [0.8, 0, 0, 10, 'smooth']] },
    ),
  });

  // --- melee: хук правой рукой с разворотом корпуса ---
  add('melee', 0.55, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.15, 0, -24, 0, 'smooth'], [0.3, -8, 22, 0], [0.55, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, LOW, 0, 4], [0.15, 70, 0, 40, 'smooth'], [0.3, 90, 0, -35], [0.55, LOW, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, LOW, 0, -4], [0.15, 60, 0, -10, 'smooth'], [0.3, 35, 0, -6], [0.55, LOW, 0, -4, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.15, 0, 14, 0, 'smooth'], [0.3, -6, -12, 0], [0.55, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.3, 0, 0, -1.2], [0.55, 0, 0, 0, 'smooth']] },
  });

  // --- idle: руки опущены, медленно осматривается, усики прислушиваются ---
  add('idle', 3.2, 'loop', {
    root: { position: [[0, 0, -0.4, 0], [1.6, 0, -0.6, 0, 'smooth'], [3.2, 0, -0.4, 0, 'smooth']] },
    body: { rotation: [[0, -4, 0, 0], [1.6, -2, 0, 0, 'smooth'], [3.2, -4, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 2, 0, 0], [0.8, 2, 28, 0, 'smooth'], [1.4, 2, 28, 0], [2.2, 2, -28, 0, 'smooth'], [2.8, 2, -28, 0], [3.2, 2, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, LOW, 0, 6], [1.6, LOW + 6, 0, 8, 'smooth'], [3.2, LOW, 0, 6, 'smooth']] },
    left_arm: { rotation: [[0, LOW + 4, 0, -6], [1.6, LOW - 2, 0, -8, 'smooth'], [3.2, LOW + 4, 0, -6, 'smooth']] },
    // усик со стороны, куда повернулась голова, тянется вперёд — прислушивается
    ...T(
      { rotation: [[0, 0, 0, 0], [0.8, 0, 22, 10, 'smooth'], [1.4, 0, 22, 10], [2.2, 0, 0, 0, 'smooth'], [3.2, 0, 0, 0]] },
      { rotation: [[0, 0, 0, 0], [1.4, 0, 0, 0], [2.2, 0, -22, -10, 'smooth'], [2.8, 0, -22, -10], [3.2, 0, 0, 0, 'smooth']] },
    ),
  });

  // --- walk: крадётся пригнувшись, голова поднята и смотрит вперёд, руки наготове ---
  add('walk', 0.9, 'loop', {
    root: { position: [[0, 0, -1, 0], [0.225, 0, -1.3, 0, 'smooth'], [0.45, 0, -1, 0, 'smooth'], [0.675, 0, -1.3, 0, 'smooth'], [0.9, 0, -1, 0, 'smooth']] },
    body: { rotation: [[0, -16, 3, 0], [0.45, -16, -3, 0, 'smooth'], [0.9, -16, 3, 0, 'smooth']] },
    hi_head: { rotation: [[0, 14, -3, 0], [0.45, 14, 3, 0, 'smooth'], [0.9, 14, -3, 0, 'smooth']] },
    right_leg: { rotation: [[0, 24, 0, 0], [0.45, -24, 0, 0, 'smooth'], [0.9, 24, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, -24, 0, 0], [0.45, 24, 0, 0, 'smooth'], [0.9, -24, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 34, 0, 6], [0.45, 58, 0, 6, 'smooth'], [0.9, 34, 0, 6, 'smooth']] },
    left_arm: { rotation: [[0, 58, 0, -6], [0.45, 34, 0, -6, 'smooth'], [0.9, 58, 0, -6, 'smooth']] },
    ...T(
      { rotation: [[0, 0, -10, 4], [0.45, 0, -4, -2, 'smooth'], [0.9, 0, -10, 4, 'smooth']] },
      { rotation: [[0, 0, 10, -4], [0.45, 0, 4, 2, 'smooth'], [0.9, 0, 10, -4, 'smooth']] },
    ),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
