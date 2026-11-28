// Скалк-вредина (sculk_vex). Основа — модель из плагина: форма, кости (вместе с пустой held_sword) и 5 анимаций не меняются,
// меча в модели нет (оружие добавляет плагин). Покраска и 2D-усики — paintVex в warden.mjs.
// Запуск: node tools/agent.mjs "library/Мобы/Вредина.mob.json" --role textures --run styles/examples/warden_vex.mjs
import { paintVex } from '../warden.mjs';
export default (editor) => editor.batch(() => paintVex(editor));
