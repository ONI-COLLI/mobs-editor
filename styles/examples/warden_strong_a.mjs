// Усиленный варден, концепт A — «Костяной панцирь»: рога, костяная корона, наплечники в два яруса, нагрудник, наручи, наколенники, костяной гребень.
// node tools/agent.mjs "library/Мобы/Варден сильный A.mob.json" --new empty --role textures --run styles/examples/warden_strong_a.mjs
import { buildWarden } from './warden_strong_base.mjs';
import { paintSculk } from '../warden.mjs';
import { plate, dark, tendrils, cracks, glowCube } from './warden_strong_common.mjs';

export default async (editor) => {
  buildWarden(editor, { name: 'warden_boss_a' });
  editor.removeCube('right_ribcage'); editor.removeCube('left_ribcage');
  const add = (bone, name, from, size, rot, origin) => editor.addCube({ bone, name, from, size, ...(rot ? { rotation: rot, origin } : {}) });
  editor.batch(() => {
    // голова: корона и рога
    add('head', 'crown', [-8.5, 47, -5.5], [17, 3, 11]);
    for (const s of [1, -1]) {
      const x = s > 0 ? 4 : -7, side = s > 0 ? 'r' : 'l';
      // знак поворота по Z подобран по рендеру: −s уводит верх рога наружу
      add('head', `horn_${side}`, [x, 49, -4], [3, 9, 3], [0, 0, -s * 22.5], [x + 1.5, 49, -2.5]);
      const tx = x + 1.5 + s * 9 * 0.383, ty = 49 + 9 * 0.924;
      add('head', `horn_${side}_tip`, [tx - 1, ty - 0.5, -3.5], [2, 6, 2], [0, 0, s * 22.5], [tx, ty, -2.5]);
      add('head', `cheek_${side}`, [s > 0 ? 7 : -9, 36, -5.5], [2, 7, 6]);
    }
    // тело: нагрудник поверх рёбер, костяной гребень сзади
    add('body', 'chest_plate', [-7, 25, -5], [14, 8, 1.5]);
    add('body', 'belly_plate', [-5, 17, -4.8], [10, 6, 1]);
    for (let i = 0; i < 4; i++) add('body', `back_spike_${i}`, [-1, 31 - i * 5, 6.5], [2, 2.5, 5 - i * 0.5], [-22.5, 0, 0], [0, 32 - i * 5, 6.5]);
    // руки: наплечник в два яруса, наруч
    for (const s of [1, -1]) {
      const arm = s > 0 ? 'right_arm' : 'left_arm', side = s > 0 ? 'r' : 'l', x0 = s > 0 ? 8 : -18;
      add(arm, `pauldron_${side}`, [x0, 28, -4], [10, 7, 10]);
      add(arm, `pauldron_${side}2`, [s > 0 ? 10 : -17, 34.5, -3], [7, 2.5, 8]);
      add(arm, `pauldron_${side}_spike`, [s > 0 ? 14 : -16, 36, -1], [2, 5, 2], [0, 0, s * 22.5], [s > 0 ? 15 : -15, 36, 0]);
      add(arm, `bracer_${side}`, [s > 0 ? 8.5 : -17.5, 7, -3.5], [9, 9, 9]);
      const leg = s > 0 ? 'right_leg' : 'left_leg';
      add(leg, `knee_${side}`, [s > 0 ? 3.5 : -8.5, 6, -4], [5, 5, 1.2]);
    }
    add('body', 'heart', [-2, 20, -5.2], [4, 4, 1]);
  });
  paintSculk(editor, { ribs: 'body', core: false, patches: ['head', 'right_arm', 'left_arm'], face: 'head', eyes: false, seed: 41, sparkle: 0.006, detail: 0.7 });
  editor.batch(() => {
    plate(editor, 'crown', { frac: 0.6, k: 0.05 });
    for (const s of ['r', 'l']) {
      plate(editor, `horn_${s}`, { frac: 1.1, k: 0.02 }); plate(editor, `horn_${s}_tip`, { frac: 1, k: 0 });
      plate(editor, `cheek_${s}`, { frac: 0.7, k: 0.1 });
      plate(editor, `pauldron_${s}`, { frac: 0.85, k: 0.03 }); plate(editor, `pauldron_${s}2`, { frac: 1.2, k: 0 });
      plate(editor, `pauldron_${s}_spike`, { frac: 1.2, k: 0 });
      plate(editor, `bracer_${s}`, { frac: 0.7, k: 0.08, from: 'bottom' });
      plate(editor, `knee_${s}`, { frac: 1, k: 0.04 });
    }
    plate(editor, 'chest_plate', { frac: 0.9, k: 0.02 }); plate(editor, 'belly_plate', { frac: 0.9, k: 0.1 });
    for (let i = 0; i < 4; i++) plate(editor, `back_spike_${i}`, { frac: 1.2, k: 0.02 });
    cracks(editor, 'chest_plate', ['north'], { n: 1, len: 0.8, seed: 3 });
    glowCube(editor, 'heart');
    tendrils(editor);
  });
  return editor.info().warnings;
};
