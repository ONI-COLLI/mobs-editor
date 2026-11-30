// Семейство разбойников в стиле скелета-генерала (addIllagerGeneralKit в warden.mjs).
// Запуск: node tools/agent.mjs "library/Мобы/Разбойник.mob.json" --role textures --run styles/examples/warden_illager_generals.mjs
// Ранг берётся из имени модели: sculk_pillager, sculk_vindicator, sculk_evoker.
import { addIllagerGeneralKit } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  const name = editor.info().name, rank = { sculk_pillager: 'pillager', sculk_vindicator: 'vindicator', sculk_evoker: 'evoker' }[name];
  if (!rank) throw new Error('Не разбойник: ' + name);
  addIllagerGeneralKit(editor, { rank });
  return editor.info().warnings;
});
