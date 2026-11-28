// Скалк-крипер (sculk_creeper_ears) — одна модель для SculkCreeper и SculkRaidCreeper. Основа — крипер.
// Облик 1 в 1 по референсу пользователя: бирюзовая голова с ванильным чёрным лицом и бирюзовыми зрачками,
// ветвистые уши-отростки, костяная грудная клетка с ядром, позвонки на спине, тёмные ноги с костяными когтями.
// Только модель и текстура, без анимаций. Прежний вариант с рогами и пластинами — addCreeperKit в warden.mjs.
// Запуск из корня проекта: node tools/agent.mjs "library/Мобы/Крипер.mob.json" --role textures --run styles/examples/warden_creeper.mjs
import { paintSculk, addCreeperRefKit } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  editor.setName('sculk_creeper_ears');
  paintSculk(editor, { face: '', ribs: false, core: false, claws: [], patches: [], seed: 67 }); // всё остальное рисует addCreeperRefKit
  return addCreeperRefKit(editor);
});
