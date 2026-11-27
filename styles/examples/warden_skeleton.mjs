// Скелет в стиле вардена: исходный рисунок костей, тёмная гамма с упором на бирюзу, 2D-элементы (усики, гребень, наружные рёбра),
// светящееся сердце и оружие в правой руке — звуковой рог.
// Текстура должна быть оригинальной перед запуском. Из корня проекта:
//   node tools/agent.mjs "library/Мобы/Скелет-варден.mob.json" --role textures --texture-in public/vanilla/skeleton.png --run styles/examples/warden_skeleton.mjs
import { remapToSculk, addTendrils, addBackSpikes, addSideRibs, addHeart, addSonicHorn } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  for (const n of ['tendril_right', 'tendril_left', 'back_spikes', 'rib_right_1', 'rib_right_2', 'rib_left_1', 'rib_left_2', 'heart', 'cannon_guard', 'cannon_bell', 'horn_barrel', 'horn_bell', 'horn_stock', 'sonic_ring']) { try { editor.removeCube(n); } catch { /* ещё не добавляли */ } }
  remapToSculk(editor, {
    gamma: 1.1, shift: 0.3, keepLight: 0.06, creep: 0.4, sparkle: 0.012, seed: 11,
    shiftFace: { 'head.north': 0.1 },                                    // лицо-череп светлее остальной головы, чтобы читалось
    shiftBy: { right_arm: 0.18, left_arm: 0.18, right_leg: 0.2, left_leg: 0.2 }, // кости рук и ног заметнее
  });
  return [...addTendrils(editor), ...addBackSpikes(editor), ...addSideRibs(editor), ...addHeart(editor, { y: 0.36, size: [2, 3, 2] }),
    ...addSonicHorn(editor)]; // оружие: звуковой рог — предмет в правой руке (в плагине скелет стреляет sonic_wave)
});
