// Алхимик (sculk_alchemist) — зомби-специалист: плюётся кислотой и усиливает союзников. Основа — зомби; отличия:
// шляпа с полями, маска чумного доктора с большим клювом и окулярами (по референсу), кожаный фартук с пробирками, колбы на спине,
// рваные полы халата, капли кислоты с правой руки. Только модель и текстура, без анимаций.
// Запуск из корня проекта: node tools/agent.mjs "library/Мобы/Алхимик.mob.json" --new zombie --role textures --run styles/examples/warden_alchemist.mjs
import { paintSculk, addAlchemistKit } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  editor.setName('sculk_alchemist');
  paintSculk(editor, { faceStyle: 'zombie', ribs: false, core: false, seed: 61 }); // лицо закроет маска
  return addAlchemistKit(editor); // без усиков: на голове шляпа
});
