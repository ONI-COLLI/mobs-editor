// Усиленный варден, концепт D — «Расколотый»: тёмная кожа в светящихся бирюзовых трещинах, ряды костяных шипов вдоль спины,
// шипы на плечах и локтях, шипастая корона, раскалённая щель пасти.
// node tools/agent.mjs "library/Мобы/Варден сильный D.mob.json" --new empty --role textures --run styles/examples/warden_strong_d.mjs
import { buildWarden } from './warden_strong_base.mjs';
import { paintSculk } from '../warden.mjs';
import { P, cube, plate, tendrils, cracks, glowCube } from './warden_strong_common.mjs';

export default async (editor) => {
  buildWarden(editor, { name: 'warden_boss_d' });
  editor.removeCube('right_ribcage'); editor.removeCube('left_ribcage');
  const add = (bone, name, from, size, rot, origin) => editor.addCube({ bone, name, from, size, ...(rot ? { rotation: rot, origin } : {}) });
  const spikes = [];
  const spike = (bone, name, from, size, rot, origin) => { add(bone, name, from, size, rot, origin); spikes.push(name); };
  editor.batch(() => {
    // два ряда шипов по спине, наклон назад
    for (let i = 0; i < 4; i++) for (const s of [1, -1]) {
      const x = s * 3.5, y = 31 - i * 5, len = 7 - i;
      spike('body', `back_spike_${s > 0 ? 'r' : 'l'}${i}`, [x - 1.25, y - 1.25, 6], [2.5, 2.5, len], [22.5, 0, 0], [x, y, 6]);
    }
    // корона из трёх шипов на голове
    spike('head', 'crown_c', [-1.5, 49, -2], [3, 7, 3]);
    spike('head', 'crown_r', [3.5, 49, -2], [2, 5, 2], [0, 0, -22.5], [4.5, 49, -1]);
    spike('head', 'crown_l', [-5.5, 49, -2], [2, 5, 2], [0, 0, 22.5], [-4.5, 49, -1]);
    for (const s of [1, -1]) {
      const arm = s > 0 ? 'right_arm' : 'left_arm', side = s > 0 ? 'r' : 'l', cx = s * 13;
      spike(arm, `shoulder_spike_${side}0`, [cx - 1.5, 33, -2], [3, 7, 3], [0, 0, -s * 22.5], [cx, 33, -0.5]);
      spike(arm, `shoulder_spike_${side}1`, [cx + s * 2 - 1, 33, 2], [2, 5, 2], [0, 0, -s * 45], [cx + s * 2, 33, 3]);
      spike(arm, `elbow_spike_${side}`, [cx - 1, 18, 4], [2, 2, 5], [22.5, 0, 0], [cx, 19, 4]);
      spike(arm, `forearm_spike_${side}`, [cx + s * 4 - (s > 0 ? 0 : 4), 12, -1], [4, 2, 2], [0, 0, s * 22.5], [cx + s * 4, 13, 0]);
      const leg = s > 0 ? 'right_leg' : 'left_leg';
      spike(leg, `knee_spike_${side}`, [s * 6 - 1, 7, -6], [2, 2, 3], [-22.5, 0, 0], [s * 6, 8, -3]);
    }
    add('body', 'heart', [-2, 22, -5], [4, 5, 1.2]);
  });
  paintSculk(editor, { ribs: 'body', core: false, patches: ['head'], face: 'head', eyes: false, teeth: false, seed: 59, sparkle: 0.004, detail: 0.5 });
  editor.batch(() => {
    for (const n of spikes) plate(editor, n, { frac: 1.1, k: 0.02 });
    // трещины: тело, голова, руки, ноги
    cracks(editor, 'body', ['north', 'south', 'east', 'west'], { n: 3, seed: 5 });
    cracks(editor, 'head', ['east', 'west', 'south'], { n: 2, seed: 7 });
    for (const n of ['right_arm', 'left_arm']) cracks(editor, n, ['north', 'east', 'west', 'south'], { n: 2, seed: n.length + 13 });
    for (const n of ['right_leg', 'left_leg']) cracks(editor, n, ['north', 'east', 'west'], { n: 1, seed: n.length + 17 });
    glowCube(editor, 'heart');
    // пасть — раскалённая щель
    const hf = cube(editor, 'head').faces.north;
    for (let x = 3; x < hf.w - 3; x++) { editor.setPixel(hf.x + x, hf.y + 9, P.glow1); editor.setPixel(hf.x + x, hf.y + 10, x % 3 ? P.glow3 : P.glow2); editor.setPixel(hf.x + x, hf.y + 11, P.glow0); }
    tendrils(editor);
  });
  return editor.info().warnings;
};
