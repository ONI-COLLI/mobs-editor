// Скалк-крипер (sculk_creeper_ears) — одна модель для SculkCreeper и SculkRaidCreeper. Основа — крипер; отличия:
// маска крипера со светящимися зрачками и зарядом в пасти, большие ветвистые уши, костяные рога в стороны,
// рёбра на груди, костяные пластины на спине, наружные рёбра, костяные манжеты и когти на ногах.
// Только модель и текстура, без анимаций.
// Запуск из корня проекта: node tools/agent.mjs "library/Мобы/Крипер.mob.json" --new creeper --role textures --run styles/examples/warden_creeper.mjs
import { paintSculk, addCreeperKit } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  editor.setName('sculk_creeper_ears');
  paintSculk(editor, { face: '', core: false, seed: 67 }); // лицо рисует addCreeperKit
  return addCreeperKit(editor);
});
