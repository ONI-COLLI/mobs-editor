// Бомбардир (sculk_bombardier) — зомби-специалист, кидает бомбы. Основа — зомби; отличия: ранец с бомбами, бомбы на поясе,
// перевязь, костяной наруч только на бросковой (правой) руке, светящиеся зрачки. Только модель и текстура, без анимаций.
// Запуск из корня проекта: node tools/agent.mjs "library/Мобы/Бомбардир.mob.json" --new zombie --role textures --run styles/examples/warden_bombardier.mjs
import { paintSculk, addTendrils, addBombardierKit } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  editor.setName('sculk_bombardier');
  paintSculk(editor, { faceStyle: 'zombie', glowEyes: true, boneLimbs: ['right_arm'], boneFrom: 'bottom', boneLength: 0.45, ribs: false, core: false, seed: 31 }); // без рёбер на груди — там перевязь
  return [...addTendrils(editor), ...addBombardierKit(editor)];
});
