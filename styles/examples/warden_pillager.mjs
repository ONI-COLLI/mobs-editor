// Скалк-разбойник (sculk_pillager). Основа — полная модель из плагина: кости, арбалет (кость held_crossbow) и 11 анимаций не меняются.
// Кубы тела перекрашиваются в скалк с сохранением рисунка одежды, добавляются усики, наплечник и гребень — см. addPillagerKit.
// Перекраска идёт от исходных цветов, поэтому запускать на ОРИГИНАЛЕ из плагина (повторный запуск по уже перекрашенному файлу исказит цвета):
//   node tools/agent.mjs work/p.json --import-bb ...\sculk_pillager.bbmodel --run styles/examples/warden_pillager.mjs
import { addPillagerKit } from '../warden.mjs';
export default (editor) => editor.batch(() => addPillagerKit(editor));
