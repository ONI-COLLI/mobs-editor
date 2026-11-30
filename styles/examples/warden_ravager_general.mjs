// Разоритель в стиле скелета-генерала (addRavagerGeneralKit в warden.mjs).
// Запуск: node tools/agent.mjs "library/Мобы/Разоритель.mob.json" --role textures --run styles/examples/warden_ravager_general.mjs
import { addRavagerGeneralKit } from '../warden.mjs';
export default (editor) => editor.batch(() => { addRavagerGeneralKit(editor); return editor.info().warnings; });
