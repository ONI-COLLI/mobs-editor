// Резонатор (sculk_resonator) — зомби-специалист: получив удар, выпускает звуковой импульс (анимация sonic_pulse).
// Основа — зомби; отличия: большие ветвистые «уши», раскрытая полость со светящимся сердцем на груди, позвоночник на спине,
// светящиеся жилы на руках и ногах. Только модель и текстура, без анимаций.
// Запуск из корня проекта: node tools/agent.mjs "library/Мобы/Резонатор.mob.json" --new zombie --role textures --run styles/examples/warden_resonator.mjs
import { paintSculk, addResonatorKit } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  editor.setName('sculk_resonator');
  paintSculk(editor, { faceStyle: 'zombie', glowEyes: true, ribs: false, core: false, skin: 'deep', seed: 53 }); // чуть другая кожа: тот же тёмный скалк, но с уходом в чернильную синеву, // грудь рисует addResonatorKit
  return addResonatorKit(editor);
});
