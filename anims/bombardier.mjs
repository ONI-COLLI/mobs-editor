// Риг и анимации для скалк-бомбардира: зомби с рюкзаком, в правой руке ТНТ.
// Основа — anims/zombie.mjs (idle, walk, hurt, spawn, emerge, jump, death, mine, build), поверх свои:
// throw_tnt и attack — бросок ТНТ, melee — толчок, idle и walk — с бомбой в руке.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/bombardier.mjs
//
// MoggersAbyss (SculkZombieSpecialists): throw_tnt стартует, через 12 тиков (0.6 с) ТНТ вылетает из глаз моба;
// melee — при ударе вплотную. MythicMobs выдаёт бомбардиру TNT в руку — кость ri_tnt показывает этот предмет.
import zombie from './zombie.mjs';

const RELEASE = 0.6; // момент броска: совпадает с BOMB_WINDUP = 12 тиков в плагине
const HOLD = [58, 0, -6]; // правая рука держит ТНТ перед собой

export default async (editor) => {
  await zombie(editor);
  const all = (b) => [b, ...(b.bones || []).flatMap(all)];
  const names = new Set(editor.info().bones.flatMap(all).map((b) => b.name));
  editor.batch(() => {
    // Кость предмета в правой руке (+X): BetterModel показывает в ri_* предмет из руки моба.
    if (!names.has('ri_tnt')) editor.addBone({ name: 'ri_tnt', parent: 'right_arm', origin: [6, 12, -0.5] });
  });
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });
  const T = (r, l) => ({ tendril_right_bone: r, tendril_left_bone: l });

  // --- throw_tnt: замах из-за головы, бросок на 0.6 с, проводка через корпус ---
  const throwTnt = {
    body: { rotation: [[0, 0, 0, 0], [0.15, 6, -18, 0, 'smooth'], [0.45, 12, -34, 0, 'smooth'], [RELEASE, -8, 10, 0], [0.75, -18, 26, 0, 'smooth'], [1.15, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.45, 6, 30, 0, 'smooth'], [RELEASE, 0, 0, 0], [0.75, -6, -20, 0, 'smooth'], [1.15, 0, 0, 0, 'smooth']] },
    // правая рука: от груди вверх-назад за голову, резкий бросок, рука уходит вниз через корпус
    right_arm: { rotation: [[0, ...HOLD], [0.15, 140, 0, 14, 'smooth'], [0.45, 205, 0, 18, 'smooth'], [0.52, 190, 0, 14], [RELEASE, 120, 0, 6], [0.75, 25, 0, -24, 'smooth'], [1.15, ...HOLD, 'smooth']] },
    // левая рука вытянута к цели, на броске отводится назад для баланса
    left_arm: { rotation: [[0, 80, 0, -4], [0.3, 95, 0, -14, 'smooth'], [0.45, 95, 0, -14], [RELEASE, 70, 0, -18], [0.75, 35, 0, -30, 'smooth'], [1.15, 80, 0, -4, 'smooth']] },
    // шаг левой ногой вперёд и перенос веса
    left_leg: { rotation: [[0, 0, 0, 0], [0.3, 22, 0, -4, 'smooth'], [0.75, 14, 0, -4, 'smooth'], [1.15, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.3, -14, 0, 4, 'smooth'], [0.75, -22, 0, 4, 'smooth'], [1.15, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.45, 0, -0.6, 0.6, 'smooth'], [0.75, 0, -0.8, -1, 'smooth'], [1.15, 0, 0, 0, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.45, 0, 0, 25, 'smooth'], [RELEASE + 0.05, 0, 0, -20], [1.15, 0, 0, 0, 'smooth']] },
      { rotation: [[0, 0, 0, 0], [0.45, 0, 0, -25, 'smooth'], [RELEASE + 0.05, 0, 0, 20], [1.15, 0, 0, 0, 'smooth']] },
    ),
  };
  add('throw_tnt', 1.15, 'once', throwTnt);
  add('attack', 1.15, 'once', throwTnt);

  // --- melee: толчок обеими руками с выпадом ---
  add('melee', 0.55, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.15, 10, 0, 0, 'smooth'], [0.28, -18, 0, 0], [0.55, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, ...HOLD], [0.15, 30, 0, 10, 'smooth'], [0.28, 100, 0, -6], [0.55, ...HOLD, 'smooth']] },
    left_arm: { rotation: [[0, 80, 0, -4], [0.15, 30, 0, -10, 'smooth'], [0.28, 100, 0, 6], [0.55, 80, 0, -4, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.15, 8, 0, 0, 'smooth'], [0.28, -12, 0, 0], [0.55, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.28, 0, 0, -1.5], [0.55, 0, 0, 0, 'smooth']] },
  });

  // --- walk: ссутулившись под рюкзаком, ТНТ прижат к груди, рюкзак подпрыгивает на каждом шаге ---
  add('walk', 1, 'loop', {
    root: { position: [[0, 0, 0, 0], [0.25, 0, -0.9, 0, 'smooth'], [0.5, 0, 0, 0, 'smooth'], [0.75, 0, -0.9, 0, 'smooth'], [1, 0, 0, 0, 'smooth']] },
    body: { rotation: [[0, -12, 4, 0], [0.25, -9, 0, 0, 'smooth'], [0.5, -12, -4, 0, 'smooth'], [0.75, -9, 0, 0, 'smooth'], [1, -12, 4, 0, 'smooth']] },
    hi_head: { rotation: [[0, 10, -4, 0], [0.5, 10, 4, 0, 'smooth'], [1, 10, -4, 0, 'smooth']] },
    right_leg: { rotation: [[0, 28, 0, 0], [0.5, -28, 0, 0, 'smooth'], [1, 28, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, -28, 0, 0], [0.5, 28, 0, 0, 'smooth'], [1, -28, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, 62, 0, -10], [0.25, 56, 0, -10, 'smooth'], [0.5, 62, 0, -10, 'smooth'], [0.75, 56, 0, -10, 'smooth'], [1, 62, 0, -10, 'smooth']] },
    left_arm: { rotation: [[0, -20, 0, -6], [0.5, 30, 0, -6, 'smooth'], [1, -20, 0, -6, 'smooth']] },
    ...T(
      { rotation: [[0, 0, -6, 6], [0.5, 0, 6, -4, 'smooth'], [1, 0, -6, 6, 'smooth']] },
      { rotation: [[0, 0, 6, 4], [0.5, 0, -6, -6, 'smooth'], [1, 0, 6, 4, 'smooth']] },
    ),
  });

  // --- idle: стоит, подкидывает ТНТ в руке и смотрит на него ---
  add('idle', 3, 'loop', {
    body: { rotation: [[0, 0, 0, 0], [1.5, 2.5, 0, 0, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.8, 0, 0, 0], [1.0, -14, -16, 0, 'smooth'], [1.7, -14, -16, 0], [2.0, 0, 6, 0, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, ...HOLD], [1.0, ...HOLD], [1.1, 74, 0, -6, 'smooth'], [1.2, 54, 0, -6, 'smooth'], [1.3, ...HOLD, 'smooth'],
      [1.4, 74, 0, -6, 'smooth'], [1.5, 54, 0, -6, 'smooth'], [1.6, ...HOLD, 'smooth'], [3, ...HOLD]] },
    left_arm: { rotation: [[0, 80, 0, -4], [1.5, 74, 0, -7, 'smooth'], [3, 80, 0, -4, 'smooth']] },
    ...T(
      { rotation: [[0, 0, 0, 0], [0.4, 0, 8, 14, 'smooth'], [0.6, 0, -4, -6, 'smooth'], [1.6, 0, 0, 0, 'smooth'], [3, 0, 0, 0]] },
      { rotation: [[0, 0, 0, 0], [1.4, 0, 0, 0], [1.8, 0, -8, -14, 'smooth'], [2.0, 0, 4, 6, 'smooth'], [3, 0, 0, 0, 'smooth']] },
    ),
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
