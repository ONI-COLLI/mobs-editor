// Новый варден-страж (sculk_warden_sentinel) по референсу пользователя. Модель строится заново в костях плагина (пивоты и 9 анимаций
// плагина сохраняются): buildSentinel2 — форма (скругления, сужения, скосы), paintSentinel — покраска.
// Запуск: node tools/agent.mjs "library/Мобы/Страж.mob.json" --role textures --run styles/examples/warden_sentinel.mjs
import { buildSentinel2, paintSentinel } from '../warden.mjs';
export default (editor) => editor.batch(() => { editor.setName('sculk_warden_sentinel'); buildSentinel2(editor); paintSentinel(editor); return editor.info().warnings; });
