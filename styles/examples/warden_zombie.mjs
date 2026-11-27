// Зомби в стиле вардена: лицо зомби, кость на кистях, 2D-элементы (усики и гребень на спине).
// Запуск из корня проекта: node tools/agent.mjs мой.json --new zombie --run styles/examples/warden_zombie.mjs
import { paintSculk, addTendrils, addBackSpikes } from '../warden.mjs';
export default (editor) => editor.batch(() => {
  paintSculk(editor, { faceStyle: 'zombie', boneLimbs: ['right_arm', 'left_arm'], boneFrom: 'bottom' });
  return [...addTendrils(editor), ...addBackSpikes(editor)];
});
