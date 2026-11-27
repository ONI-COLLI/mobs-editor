// Ловец (sculk_trapper) — зомби-специалист, издалека цепляет и притягивает игрока. Основа — зомби; отличия: сеть и багор с крюком
// на спине, костяной наплечник, канат через грудь и на правой руке, тёмный капюшон. Только модель и текстура, без анимаций.
// Запуск из корня проекта: node tools/agent.mjs "library/Мобы/Ловец.mob.json" --new zombie --role textures --run styles/examples/warden_trapper.mjs
import { paintSculk, addTendrils, addTrapperKit } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  editor.setName('sculk_trapper');
  paintSculk(editor, { faceStyle: 'zombie', glowEyes: true, ribs: false, core: false, patches: [], seed: 47 }); // без рёбер и пятна на макушке — там капюшон
  return [...addTendrils(editor), ...addTrapperKit(editor)];
});
