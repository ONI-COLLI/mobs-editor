// Резонатор (sculk_resonator) — зомби-специалист: получив удар, выпускает звуковой импульс (анимация sonic_pulse).
// Основа — зомби; отличия: костяной камертон на голове вместо усиков, резонансное ядро на груди, позвоночник на спине,
// светящиеся кольца на руках и ногах. Только модель и текстура, без анимаций.
// Запуск из корня проекта: node tools/agent.mjs "library/Мобы/Резонатор.mob.json" --new zombie --role textures --run styles/examples/warden_resonator.mjs
import { paintSculk, addResonatorKit } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  editor.setName('sculk_resonator');
  paintSculk(editor, { faceStyle: 'zombie', glowEyes: true, ribs: false, core: 'body', seed: 53 }); // ядро на груди вместо рёбер
  return addResonatorKit(editor);
});
