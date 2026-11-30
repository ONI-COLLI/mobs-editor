// Скалк-скелет-генерал (sculk_skeleton_general) по референсу пользователя: копия скалк-скелета (кости и анимации агента 2)
// + шлем с плюмажем, золотые наплечники и воротник, плащ, знамя — addGeneralKit в warden.mjs.
// Запуск: node tools/agent.mjs "library/Мобы/Скелет-генерал.mob.json" --role textures --run styles/examples/warden_skeleton_general.mjs
import { addGeneralKit } from '../warden.mjs';
export default (editor) => editor.batch(() => { editor.setName('sculk_skeleton_general'); addGeneralKit(editor); return editor.info().warnings; });
