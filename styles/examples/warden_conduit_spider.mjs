// Скалк-паук-проводник (sculk_conduit_spider). Основа — модель из плагина: кости, пивоты и 4 анимации (idle, walk, warn, spring) не меняются.
// Исходные кубы получают свою развёртку с плотностью 2 пикселя на единицу (в оригинале одна плитка 8×8 повторялась на многих гранях),
// голова и жвала получают новую форму, добавляются детали со скосами — см. addConduitSpiderKit в warden.mjs.
// Запуск: node tools/agent.mjs "library/Мобы/Паук-проводник.mob.json" --role textures --run styles/examples/warden_conduit_spider.mjs
import { addConduitSpiderKit, SPIDER_KIT } from '../warden.mjs';
const ORIGINAL = ['thorax', 'abdomen', 'venom_l', 'venom_r', 'mask', 'fang_l', 'fang_r', ...['l', 'r'].flatMap((s) => [0, 1, 2, 3].flatMap((i) => [`femur_${s}${i}`, `tibia_${s}${i}`]))];
export default (editor) => editor.batch(() => {
  editor.setName('sculk_conduit_spider');
  const [W, H] = editor.textureSize(); if (W < 128 || H < 128) editor.resizeTexture(Math.max(W, 128), Math.max(H, 128));
  for (const n of [...SPIDER_KIT]) { try { editor.removeCube(n); } catch {} } // освобождаем место при повторном запуске
  for (const n of ORIGINAL) editor.setCube(n, { uvScale: 2, reallocUV: true });
  return addConduitSpiderKit(editor);
});
