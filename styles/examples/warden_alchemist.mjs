// Алхимик (sculk_alchemist) — зомби-специалист: плюётся кислотой и усиливает союзников. Основа — зомби; отличия:
// маска чумного доктора с костяным клювом и светящимися окулярами, кожаный фартук с пробирками, колбы на спине,
// рваные полы халата, капли кислоты с правой руки. Только модель и текстура, без анимаций.
// Запуск из корня проекта: node tools/agent.mjs "library/Мобы/Алхимик.mob.json" --new zombie --role textures --run styles/examples/warden_alchemist.mjs
import { paintSculk, addTendrils, addAlchemistKit } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  editor.setName('sculk_alchemist');
  paintSculk(editor, { faceStyle: 'zombie', ribs: false, core: false, seed: 61 }); // лицо закроет маска
  return [...addTendrils(editor), ...addAlchemistKit(editor)];
});
