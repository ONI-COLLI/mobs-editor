// Скелет в стиле вардена: исходный рисунок костей, тёмная гамма с упором на бирюзу, 2D-элементы (усики, гребень, наружные рёбра).
// Текстура должна быть оригинальной перед запуском. Из корня проекта:
//   node tools/agent.mjs "library/Мобы/Скелет-варден.mob.json" --role textures --texture-in public/vanilla/skeleton.png --run styles/examples/warden_skeleton.mjs
import { remapToSculk, addTendrils, addBackSpikes, addSideRibs } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  for (const n of ['tendril_right', 'tendril_left', 'back_spikes', 'rib_right_1', 'rib_right_2', 'rib_left_1', 'rib_left_2']) { try { editor.removeCube(n); } catch { /* ещё не добавляли */ } }
  remapToSculk(editor, { gamma: 1.1, shift: 0.3, keepLight: 0.06, creep: 0.4, sparkle: 0.012, seed: 11 });
  return [...addTendrils(editor), ...addBackSpikes(editor), ...addSideRibs(editor)];
});
