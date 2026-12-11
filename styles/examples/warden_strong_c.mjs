// Усиленный варден, концепт C — «Колосс»: огромные кулаки с костяными костяшками и когтями, горбатые плечи, горб с позвонками,
// толстые бёдра, выдвинутая нижняя челюсть с клыками. Свечения мало — сила в массе.
// node tools/agent.mjs "library/Мобы/Варден сильный C.mob.json" --new empty --role textures --run styles/examples/warden_strong_c.mjs
import { buildWarden } from './warden_strong_base.mjs';
import { paintSculk, spine, patch } from '../warden.mjs';
import { P, cube, plate, dark, tendrils, cracks } from './warden_strong_common.mjs';

export default async (editor) => {
  buildWarden(editor, { name: 'warden_boss_c' });
  editor.removeCube('right_ribcage'); editor.removeCube('left_ribcage');
  const add = (bone, name, from, size, rot, origin) => editor.addCube({ bone, name, from, size, ...(rot ? { rotation: rot, origin } : {}) });
  editor.batch(() => {
    add('body', 'hump', [-8, 27, 3], [16, 9, 6]);
    add('body', 'hump_top', [-6, 36, 1], [12, 2, 6]);
    for (let i = 0; i < 3; i++) add('body', `vert_${i}`, [-1.5, 33 - i * 4, 8.5], [3, 2, 2]);
    add('head', 'jaw', [-7, 31.5, -7.5], [14, 4, 8]);
    add('head', 'fang_r', [3.5, 35.5, -7.5], [1.5, 3, 1.5]); add('head', 'fang_l', [-5, 35.5, -7.5], [1.5, 3, 1.5]);
    add('head', 'brow', [-8.5, 44, -6.5], [17, 3, 3]);
    for (const s of [1, -1]) {
      const arm = s > 0 ? 'right_arm' : 'left_arm', side = s > 0 ? 'r' : 'l', cx = s * 13.5;
      add(arm, `shoulder_${side}`, [cx - 6, 27, -5], [12, 10, 12]);
      add(arm, `forearm_${side}`, [cx - 5.5, 9, -4.5], [11, 8, 11]);
      add(arm, `fist_${side}`, [cx - 6.5, 0.5, -6], [13, 9, 13]);
      add(arm, `knuckles_${side}`, [cx - 6, 2, -7], [12, 4, 1.2]);
      for (let i = 0; i < 3; i++) add(arm, `claw_${side}${i}`, [cx - 4.5 + i * 3.5, -0.5, -7.5], [2, 3, 2], [22.5, 0, 0], [cx - 3.5 + i * 3.5, 2.5, -6.5]);
      const leg = s > 0 ? 'right_leg' : 'left_leg', lx = s * 6;
      add(leg, `thigh_${side}`, [lx - 4.5, 5, -4.5], [9, 8, 9]);
      add(leg, `foot_${side}`, [lx - 4, 0, -5.5], [8, 2.5, 9]);
    }
  });
  paintSculk(editor, { ribs: 'body', core: 'body', patches: ['head', 'hump_top'], face: 'head', eyes: false, seed: 23, sparkle: 0.004, detail: 0.6 });
  editor.batch(() => {
    spine(editor, cube(editor, 'hump'), 'south', 23);
    for (let i = 0; i < 3; i++) plate(editor, `vert_${i}`, { frac: 1.1 });
    plate(editor, 'jaw', { frac: 0.3, k: 0.3, from: 'bottom' }); plate(editor, 'fang_r', { frac: 1 }); plate(editor, 'fang_l', { frac: 1 });
    plate(editor, 'brow', { frac: 0.8, k: 0.12 });
    for (const s of ['r', 'l']) {
      plate(editor, `shoulder_${s}`, { frac: 0.45, k: 0.2 });
      patch(editor, cube(editor, `shoulder_${s}`), 'east', 5, Math.random); patch(editor, cube(editor, `shoulder_${s}`), 'west', 6, Math.random);
      dark(editor, `forearm_${s}`, 8);
      dark(editor, `fist_${s}`, 9); plate(editor, `fist_${s}`, { frac: 0.15, k: 0.35 });
      plate(editor, `knuckles_${s}`, { frac: 1, k: 0 });
      for (let i = 0; i < 3; i++) plate(editor, `claw_${s}${i}`, { frac: 1.2 });
      dark(editor, `thigh_${s}`, 10); plate(editor, `thigh_${s}`, { frac: 0.35, k: 0.15 });
      dark(editor, `foot_${s}`, 11);
      cracks(editor, `forearm_${s}`, ['north', 'east', 'west'], { n: 1, len: 0.7, seed: 31 });
    }
    // пасть на челюсти: провал с нижними зубами
    const jf = cube(editor, 'jaw').faces.north;
    for (let x = 2; x < jf.w - 2; x++) { editor.setPixel(jf.x + x, jf.y, P.pit); if (x % 2) editor.setPixel(jf.x + x, jf.y + 1, P.bone4); }
    tendrils(editor);
  });
  return editor.info().warnings;
};
