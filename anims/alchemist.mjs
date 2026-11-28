// Риг и анимации для скалк-алхимика: чумной доктор с клювом, шляпой и колбами на спине.
// Основа — anims/zombie.mjs (hurt, spawn, emerge, jump, death, mine, build), поверх свои:
// throw_potion и attack — бросок склянки, mix_potion — смешивает зелье и поднимает колбу, melee — удар клювом,
// idle — принюхивается и склоняет голову, walk — торопливый сутулый шаг.
//   node tools/agent.mjs "library/Мобы/<файл>.mob.json" --run anims/alchemist.mjs
//
// MoggersAbyss (SculkZombieSpecialists): throw_potion стартует, 10 тиков (0.5 с) алхимик целится,
// на 0.5 с вылетает взрывное зелье. mix_potion — когда лечит союзника или раздаёт силу и скорость.
import zombie from './zombie.mjs';

const RELEASE = 0.5; // launch() на s.age == 10
const LOW = 14;      // руки висят почти вдоль тела

export default async (editor) => {
  await zombie(editor);
  const add = (name, length, loop, bones) => editor.addAnimation({ name, length, loop, bones });

  // --- throw_potion: рука уходит назад-вниз, бросок снизу вверх на 0.5 с, корпус доворачивается ---
  const toss = {
    body: { rotation: [[0, 0, 0, 0], [0.3, 6, -22, 0, 'smooth'], [RELEASE, -10, 16, 0], [0.7, -6, 10, 0, 'smooth'], [1.0, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.3, -4, 16, 0, 'smooth'], [RELEASE, 4, -8, 0], [1.0, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, LOW, 0, 4], [0.3, -50, 0, 18, 'smooth'], [0.42, -20, 0, 14], [RELEASE, 125, 0, 2], [0.7, 100, 0, 2, 'smooth'], [1.0, LOW, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, LOW, 0, -4], [0.3, 55, 0, -14, 'smooth'], [RELEASE, 30, 0, -18], [1.0, LOW, 0, -4, 'smooth']] },
    left_leg: { rotation: [[0, 0, 0, 0], [0.3, 16, 0, -3, 'smooth'], [0.7, 12, 0, -3, 'smooth'], [1.0, 0, 0, 0, 'smooth']] },
    right_leg: { rotation: [[0, 0, 0, 0], [0.3, -10, 0, 3, 'smooth'], [0.7, -14, 0, 3, 'smooth'], [1.0, 0, 0, 0, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.3, 0, -0.8, 0.5, 'smooth'], [RELEASE, 0, -0.2, -0.8], [1.0, 0, 0, 0, 'smooth']] },
  };
  add('throw_potion', 1.0, 'once', toss);
  add('attack', 1.0, 'once', toss);

  // --- mix_potion: левая рука держит колбу у пояса, правая подсыпает и мешает, встряхивает, поднимает колбу ---
  add('mix_potion', 1.6, 'once', {
    // наклон небольшой: широкая шляпа иначе закрывает и лицо, и руки
    body: { rotation: [[0, 0, 0, 0], [0.25, -5, 0, 0, 'smooth'], [0.9, -5, 0, 0], [1.25, 4, 0, 0, 'smooth'], [1.6, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.25, -6, -10, 10, 'smooth'], [0.9, -6, -10, 10], [1.25, 16, 0, 0, 'smooth'], [1.6, 0, 0, 0, 'smooth']] },
    // колба перед собой, на 0.9–1.05 встряхивает, к 1.25 поднимает к свету
    left_arm: { rotation: [[0, LOW, 0, -4], [0.25, 50, 0, 10, 'smooth'], [0.9, 50, 0, 10], [0.95, 58, 0, 6], [1.0, 44, 0, 12], [1.05, 58, 0, 6],
      [1.25, 150, 0, 14, 'smooth'], [1.6, LOW, 0, -4, 'smooth']] },
    // правая рука над колбой: два круговых помешивания
    right_arm: { rotation: [[0, LOW, 0, 4], [0.25, 62, 0, -6, 'smooth'], [0.4, 70, 12, -12, 'smooth'], [0.55, 62, -12, -6, 'smooth'],
      [0.7, 70, 12, -12, 'smooth'], [0.85, 62, 0, -6, 'smooth'], [1.25, 30, 0, 10, 'smooth'], [1.6, LOW, 0, 4, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.25, 0, -0.4, 0, 'smooth'], [0.9, 0, -0.4, 0], [1.25, 0, 0.3, 0, 'smooth'], [1.6, 0, 0, 0, 'smooth']] },
  });

  // --- melee: короткий замах корпусом назад и клевок клювом вперёд ---
  add('melee', 0.5, 'once', {
    body: { rotation: [[0, 0, 0, 0], [0.15, 10, 0, 0, 'smooth'], [0.27, -26, 0, 0], [0.5, 0, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.15, 12, 0, 0, 'smooth'], [0.27, -22, 0, 0], [0.5, 0, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, LOW, 0, 4], [0.15, 30, 0, 10, 'smooth'], [0.27, -25, 0, 12], [0.5, LOW, 0, 4, 'smooth']] },
    left_arm: { rotation: [[0, LOW, 0, -4], [0.15, 30, 0, -10, 'smooth'], [0.27, -25, 0, -12], [0.5, LOW, 0, -4, 'smooth']] },
    root: { position: [[0, 0, 0, 0], [0.27, 0, -0.5, -1.4], [0.5, 0, 0, 0, 'smooth']] },
  });

  // --- idle: сутулится, склоняет голову набок, принюхивается клювом ---
  add('idle', 3.2, 'loop', {
    root: { position: [[0, 0, -0.3, 0], [1.6, 0, -0.5, 0, 'smooth'], [3.2, 0, -0.3, 0, 'smooth']] },
    body: { rotation: [[0, -6, 0, 0], [1.6, -4, 0, 0, 'smooth'], [3.2, -6, 0, 0, 'smooth']] },
    hi_head: { rotation: [[0, 0, 0, 0], [0.6, 0, 0, 0], [1.0, -4, 14, 16, 'smooth'], [1.7, -4, 14, 16], [2.0, 0, 0, 0, 'smooth'],
      // три коротких «вдоха» клювом
      [2.2, 6, 0, 0, 'smooth'], [2.3, 2, 0, 0], [2.4, 6, 0, 0], [2.5, 2, 0, 0], [2.6, 6, 0, 0], [2.9, 0, 0, 0, 'smooth'], [3.2, 0, 0, 0]] },
    right_arm: { rotation: [[0, LOW, 0, 5], [1.6, LOW + 5, 0, 7, 'smooth'], [3.2, LOW, 0, 5, 'smooth']] },
    left_arm: { rotation: [[0, LOW + 6, 0, -5], [1.6, LOW, 0, -7, 'smooth'], [3.2, LOW + 6, 0, -5, 'smooth']] },
  });

  // --- walk: торопливый сутулый шаг, клюв вперёд, полы плаща раскачиваются вместе с корпусом ---
  add('walk', 0.8, 'loop', {
    root: { position: [[0, 0, -0.4, 0], [0.2, 0, -1.0, 0, 'smooth'], [0.4, 0, -0.4, 0, 'smooth'], [0.6, 0, -1.0, 0, 'smooth'], [0.8, 0, -0.4, 0, 'smooth']] },
    body: { rotation: [[0, -12, 6, 0], [0.4, -12, -6, 0, 'smooth'], [0.8, -12, 6, 0, 'smooth']] },
    hi_head: { rotation: [[0, 8, -4, 0], [0.4, 8, 4, 0, 'smooth'], [0.8, 8, -4, 0, 'smooth']] },
    right_leg: { rotation: [[0, 26, 0, 0], [0.4, -26, 0, 0, 'smooth'], [0.8, 26, 0, 0, 'smooth']] },
    left_leg: { rotation: [[0, -26, 0, 0], [0.4, 26, 0, 0, 'smooth'], [0.8, -26, 0, 0, 'smooth']] },
    right_arm: { rotation: [[0, -16, 0, 5], [0.4, 26, 0, 5, 'smooth'], [0.8, -16, 0, 5, 'smooth']] },
    left_arm: { rotation: [[0, 26, 0, -5], [0.4, -16, 0, -5, 'smooth'], [0.8, 26, 0, -5, 'smooth']] },
  });

  editor.selectAnimation('idle');
  return editor.listAnimations();
};
