// Усиленный варден, концепт B — «Сердце бездны»: раскрытая грудная клетка с большим светящимся сердцем, костяные рёбра наружу,
// наросты скалка с горящими кончиками на плечах, ветвистые светящиеся «крылья»-усики из спины, густые искры.
// node tools/agent.mjs "library/Мобы/Варден сильный B.mob.json" --new empty --role textures --run styles/examples/warden_strong_b.mjs
import { buildWarden } from './warden_strong_base.mjs';
import { paintSculk, core } from '../warden.mjs';
import { P, cube, plate, dark, tendrils, glowCube, sparks, plane, rev } from './warden_strong_common.mjs';

// рёбра грудной клетки 9×21 (вид спереди, правая половина: позвоночник/грудина справа на картинке — у центра тела)
const RIBS = [
  '.........', '.4433322t', '44.....2t', '3........', '.4433322t', '44.....2t', '3........', '.4433322t', '44.....2t', '3........',
  '.4433322t', '44.....2t', '3........', '.443322t.', '44...2t..', '3........', '..4332t..', '.44.2t...', '.3.......', '.........', '.........'];
const RIB_PAL = { 4: P.bone5, 3: P.bone3, 2: P.bone1, t: P.teal3 };
// усик-«крыло» из спины 16×16, вид спереди (правое): корень у позвоночника внизу справа на картинке
const WING = [
  'a...a...........', 'ba.ab..a........', '.bbb..ab...a....', '..cbb.b...ab....', '...ccbb..bb.....', '....cc.cbc...a..',
  '.....ccc.....ab.', '..a...dc...bbc..', '.ab...dd.ccc....', '..bbc..ddd......', '....cdd.dd......', '......ddddd.....',
  '.........ddee...', '...........eee..', '.............eee', '...............e'];
const WING_PAL = { a: P.glow3, b: P.glow2, c: P.glow1, d: P.teal3, e: P.teal2 };

export default async (editor) => {
  buildWarden(editor, { name: 'warden_boss_b' });
  const add = (bone, name, from, size, rot, origin) => editor.addCube({ bone, name, from, size, ...(rot ? { rotation: rot, origin } : {}) });
  editor.batch(() => {
    add('body', 'heart', [-3.5, 21, -5.5], [7, 8, 2]);
    add('body', 'heart_vein_r', [3.5, 24, -5], [3, 1, 1]); add('body', 'heart_vein_l', [-6.5, 25, -5], [3, 1, 1]);
    // ребра чуть дальше от тела, чтобы сердце было между ними
    editor.setCube('right_ribcage', { from: [0, 13, -6] }); editor.setCube('left_ribcage', { from: [-9, 13, -6] });
    // наросты скалка на плечах (как датчики): тёмные столбики со светящимися верхушками
    for (const s of [1, -1]) {
      const arm = s > 0 ? 'right_arm' : 'left_arm', side = s > 0 ? 'r' : 'l', cx = s * 13;
      add(arm, `growth_${side}0`, [cx - 1.5, 34, -2], [3, 5, 3]);
      add(arm, `growth_${side}0_tip`, [cx - 1, 39, -1.5], [2, 2, 2]);
      add(arm, `growth_${side}1`, [cx + s * 2.5 - 1, 34, 1.5], [2, 3, 2]);
      add(arm, `growth_${side}1_tip`, [cx + s * 2.5 - 0.5, 37, 2], [1, 1, 1]);
      add(arm, `growth_${side}2`, [cx - s * 2.5 - 1, 34, 2], [2, 7, 2], [0, 0, s * 22.5], [cx - s * 2.5, 34, 3]);
      add(arm, `growth_${side}2_tip`, [cx - s * 2.5 - 1, 41, 2], [2, 1.5, 2], [0, 0, s * 22.5], [cx - s * 2.5, 34, 3]);
      add('body', `wing_${side}`, s > 0 ? [1, 29, 7.5] : [-17, 29, 7.5], [16, 16, 0], [0, -s * 22.5, 0], [0, 29, 7.5]);
      add(arm, `wrist_glow_${side}`, [cx - 4.5, 9, -3.5], [9, 2, 9]);
    }
  });
  paintSculk(editor, { ribs: 'body', core: 'body', patches: ['head', 'right_arm', 'left_arm', 'right_leg', 'left_leg'], face: 'head', eyes: false, seed: 77, sparkle: 0.012, detail: 1 });
  editor.batch(() => {
    core(editor, cube(editor, 'body'), 'north', 77, Math.random, { w: 14, h: 14, y: 5 });
    glowCube(editor, 'heart'); glowCube(editor, 'heart_vein_r'); glowCube(editor, 'heart_vein_l');
    plane(editor, 'right_ribcage', RIBS, RIB_PAL); plane(editor, 'left_ribcage', rev(RIBS), RIB_PAL);
    for (const s of ['r', 'l']) {
      for (const i of [0, 1, 2]) { dark(editor, `growth_${s}${i}`, 13 + i); glowCube(editor, `growth_${s}${i}_tip`); }
      plane(editor, `wing_${s}`, s === 'r' ? rev(WING) : WING, WING_PAL);
      const w = cube(editor, `wrist_glow_${s}`);
      for (const [face, f] of Object.entries(w.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++)
        editor.setPixel(f.x + x, f.y + y, face === 'up' || face === 'down' ? P.teal2 : (x + y * 2) % 4 === 0 ? P.glow2 : y === 0 ? P.glow1 : P.teal3);
    }
    for (const n of ['right_arm', 'left_arm', 'right_leg', 'left_leg']) sparks(editor, n, 0.008, n.length);
    tendrils(editor);
  });
  return editor.info().warnings;
};
