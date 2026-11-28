// Скалк-разбойник (sculk_pillager). Основа — полная модель из плагина: кости, арбалет (кость held_crossbow) и 11 анимаций не меняются.
// Кубы тела перекрашиваются в скалк с сохранением рисунка одежды, добавляются усики, наплечник и гребень — см. addPillagerKit.
// Запуск: node tools/agent.mjs "library/Мобы/Разбойник.mob.json" --role textures --run styles/examples/warden_pillager.mjs
import { addPillagerKit } from '../warden.mjs';
export default (editor) => editor.batch(() => addPillagerKit(editor));
