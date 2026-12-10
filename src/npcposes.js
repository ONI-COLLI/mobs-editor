// Позы NPC-игрока (модель игрока 64×64 со скином) для плагина MoggersNpc.
// Базовые позы — циклы, в которых NPC стоит постоянно (сидит, лежит…); жесты — короткие, играются один раз.
// Для поз, где двигается всё тело, делаются варианты «<поза>_<жест>»: плагин берёт их, чтобы сидящий NPC
// говорил и махал рукой сидя, а не вставал. Без DOM — работает и в браузере, и в Node (tools/agent.mjs).
import { makeBone } from './model.js';
import { makeAnim, setKey } from './anim.js';

const BONES = ['root', 'head', 'body', 'right_arm', 'left_arm', 'right_leg', 'left_leg'];
const HEADARMS = ['head', 'right_arm', 'left_arm'];

/**
 * Базовые позы. rot — повороты костей (градусы, X+ — висящая конечность вперёд, Z+ — к +X, правому боку),
 * pos — сдвиг кости. root — общая кость с пивотом у ног. gestures: 'all' — варианты всех жестов, 'head' — только речь.
 */
export const BASE_POSES = [
  { id: 'idle', title: 'Стоит', hint: 'Обычная стойка.', gestures: 'all', rot: {} },
  { id: 'cross', title: 'Руки скрещены', hint: 'Стоит, руки сложены на груди.', gestures: 'all', rot: { right_arm: [62, 32, -12], left_arm: [56, -32, 12] } },
  { id: 'hands_behind', title: 'Руки за спиной', hint: 'Стоит, руки заведены за спину.', gestures: 'all', rot: { right_arm: [-24, 0, -14], left_arm: [-24, 0, 14] } },
  { id: 'sit', title: 'Сидит на земле', hint: 'Точка NPC — земля. Ноги вытянуты вперёд.', gestures: 'all', pos: { root: [0, -10, 0] }, rot: { right_leg: [88, -12, 0], left_leg: [88, 12, 0], right_arm: [30, 0, 4], left_arm: [30, 0, -4] } },
  { id: 'sit_block', title: 'Сидит на краю блока', hint: 'Поставьте NPC на верх блока у края, лицом наружу: ноги свисают с края.', gestures: 'all', pos: { root: [0, -12, -5] }, rot: { right_leg: [62, -6, 0], left_leg: [62, 6, 0], right_arm: [-14, 0, 10], left_arm: [-14, 0, -10] } },
  { id: 'sit_slab', title: 'Сидит на ступеньке', hint: 'Сидит на полублоке или ступеньке перед ним: точка NPC — на полублоке.', gestures: 'all', pos: { root: [0, -5, 0] }, rot: { right_leg: [60, -8, 0], left_leg: [60, 8, 0], right_arm: [24, 0, 4], left_arm: [24, 0, -4] } },
  { id: 'crouch', title: 'Присел', hint: 'Крадётся, как игрок с Shift.', gestures: 'all', pos: { root: [0, -2, 0], right_leg: [0, 0, 4], left_leg: [0, 0, 4] }, rot: { body: [-26, 0, 0], right_arm: [-8, 0, 0], left_arm: [-8, 0, 0], head: [-6, 0, 0] } },
  { id: 'kneel', title: 'На коленях', hint: 'Стоит на коленях.', gestures: 'all', pos: { root: [0, -9, 0] }, rot: { right_leg: [-78, 0, 0], left_leg: [-78, 0, 0], right_arm: [6, 0, 4], left_arm: [6, 0, -4] } },
  { id: 'doze', title: 'Дремлет стоя', hint: 'Стоит, голова опущена, руки висят.', gestures: 'head', rot: { head: [-24, 0, 6], right_arm: [-4, 0, 2], left_arm: [-4, 0, -2] } },
  { id: 'lie', title: 'Лежит на спине', hint: 'Лежит головой назад (на юг, если NPC смотрит на север). Не поворачивается к игрокам.', gestures: 'head', pos: { root: [0, 3, 0] }, rot: { root: [90, 0, 0], head: [12, 0, 0], right_arm: [0, 0, 10], left_arm: [0, 0, -10] } },
  { id: 'sleep', title: 'Спит', hint: 'Лежит на спине, голова повёрнута набок.', gestures: 'none', pos: { root: [0, 3, 0] }, rot: { root: [90, 0, 0], head: [8, 28, 0], right_arm: [0, 0, 4], left_arm: [-18, 0, -6], right_leg: [0, 0, 4] } },
];

/** Жесты: ключи в середине (начало и конец — базовая поза). Время в секундах. */
export const GESTURES = [
  { id: 'talk', title: 'Говорит', loop: true, length: 1.2, bones: {
    head: [[0.3, -6, 4, 0], [0.6, 2, 0, 0], [0.9, -4, -4, 0]],
    right_arm: [[0.4, 22, 0, 6], [0.8, 12, 0, 2]] } },
  { id: 'wave', title: 'Машет', length: 1.4, bones: {
    right_arm: [[0.25, 0, 0, 150], [0.5, 0, 0, 128], [0.75, 0, 0, 156], [1.0, 0, 0, 130], [1.15, 0, 0, 150]],
    head: [[0.3, 4, 0, -4], [1.1, 4, 0, -4]] } },
  { id: 'nod', title: 'Кивает', length: 0.8, bones: { head: [[0.2, -18, 0, 0], [0.4, 0, 0, 0], [0.6, -14, 0, 0]] } },
  { id: 'shake', title: 'Мотает головой', length: 0.9, bones: { head: [[0.15, 0, 22, 0], [0.35, 0, -22, 0], [0.55, 0, 18, 0], [0.75, 0, -10, 0]] } },
  { id: 'point', title: 'Указывает', length: 1.6, bones: { right_arm: [[0.25, 88, 0, 0], [1.3, 88, 0, 0]], head: [[0.3, 0, -8, 0], [1.3, 0, -8, 0]] } },
  { id: 'think', title: 'Думает', length: 2, bones: { right_arm: [[0.3, 118, 24, -18], [1.7, 118, 24, -18]], left_arm: [[0.3, 44, -30, 16], [1.7, 44, -30, 16]], head: [[0.4, -10, -10, 0], [1.6, -10, -10, 0]] } },
  { id: 'shrug', title: 'Пожимает плечами', length: 1.1, bones: { right_arm: [[0.3, 26, 0, 32], [0.8, 26, 0, 32]], left_arm: [[0.3, 26, 0, -32], [0.8, 26, 0, -32]], head: [[0.3, 6, 0, 10], [0.8, 6, 0, 10]] } },
  { id: 'laugh', title: 'Смеётся', length: 1.2, bones: { head: [[0.15, 18, 0, 0], [0.3, 10, 0, 0], [0.45, 18, 0, 0], [0.6, 10, 0, 0], [0.75, 16, 0, 0]], right_arm: [[0.3, 20, 0, 8], [0.9, 20, 0, 8]], left_arm: [[0.3, 20, 0, -8], [0.9, 20, 0, -8]] } },
  { id: 'angry', title: 'Злится', length: 1.2, bones: { right_arm: [[0.2, 70, 0, -10], [0.4, 40, 0, -10], [0.6, 70, 0, -10], [0.9, 40, 0, -10]], head: [[0.2, -10, 0, 0], [1, -10, 0, 0]] } },
  { id: 'bow', title: 'Кланяется', standOnly: true, length: 1.6, bones: { root: [[0.4, -32, 0, 0], [1.1, -32, 0, 0]], right_leg: [[0.4, 32, 0, 0], [1.1, 32, 0, 0]], left_leg: [[0.4, 32, 0, 0], [1.1, 32, 0, 0]], right_arm: [[0.4, 10, 0, 0], [1.1, 10, 0, 0]], left_arm: [[0.4, 10, 0, 0], [1.1, 10, 0, 0]] } },
  { id: 'salute', title: 'Отдаёт честь', length: 1.5, bones: { right_arm: [[0.25, 150, 0, -40], [1.2, 150, 0, -40]] } },
  // жесты эмоций плагина (NpcEmotions): happy, sad, surprised, scared, sigh (tired), shy, love; laugh, angry, think — выше
  { id: 'happy', title: 'Радуется', length: 1.2, bones: { head: [[0.2, 10, 0, 6], [0.5, 6, 0, -6], [0.8, 10, 0, 6]], right_arm: [[0.3, 10, 0, 24], [0.9, 10, 0, 18]], left_arm: [[0.3, 10, 0, -24], [0.9, 10, 0, -18]] } },
  { id: 'sad', title: 'Грустит', length: 1.6, bones: { head: [[0.4, -26, 0, 0], [1.3, -26, 0, 0]], right_arm: [[0.4, -6, 0, 0], [1.3, -6, 0, 0]], left_arm: [[0.4, -6, 0, 0], [1.3, -6, 0, 0]] } },
  { id: 'surprised', title: 'Удивляется', length: 1, bones: { head: [[0.15, 14, 0, 0], [0.8, 10, 0, 0]], right_arm: [[0.15, 40, 0, 36], [0.8, 34, 0, 30]], left_arm: [[0.15, 40, 0, -36], [0.8, 34, 0, -30]] } },
  { id: 'scared', title: 'Пугается', length: 1.2, bones: { head: [[0.15, -8, 16, 0], [0.3, -8, 10, 0], [0.45, -8, 16, 0], [1, -8, 12, 0]], right_arm: [[0.15, 120, 20, -26], [1, 116, 20, -26]], left_arm: [[0.15, 120, -20, 26], [1, 116, -20, 26]] } },
  { id: 'sigh', title: 'Вздыхает', length: 1.6, bones: { head: [[0.4, 12, 0, 0], [0.9, -20, 0, 0], [1.3, -14, 0, 0]], right_arm: [[0.4, 6, 0, 8], [1.0, -4, 0, 0]], left_arm: [[0.4, 6, 0, -8], [1.0, -4, 0, 0]] } },
  { id: 'shy', title: 'Смущается', length: 1.6, bones: { head: [[0.3, -18, 20, 10], [1.3, -16, 22, 10]], right_arm: [[0.3, 30, 40, -24], [1.3, 30, 40, -24]], left_arm: [[0.3, 30, -40, 24], [1.3, 30, -40, 24]] } },
  { id: 'love', title: 'Руки к сердцу', length: 1.6, bones: { head: [[0.3, 8, 0, 12], [0.8, 8, 0, -8], [1.3, 8, 0, 10]], right_arm: [[0.3, 64, 36, -14], [1.3, 64, 36, -14]], left_arm: [[0.3, 58, -36, 14], [1.3, 58, -36, 14]] } },
  // просто жесты: /npc pose <id> <жест> или поза реплики
  { id: 'cheer', title: 'Ура!', length: 1.4, bones: { right_arm: [[0.25, 0, 0, 165], [0.5, 0, 0, 150], [0.75, 0, 0, 165], [1.05, 0, 0, 150]], left_arm: [[0.25, 0, 0, -165], [0.5, 0, 0, -150], [0.75, 0, 0, -165], [1.05, 0, 0, -150]], head: [[0.3, 14, 0, 0], [1.05, 14, 0, 0]] } },
  { id: 'facepalm', title: 'Рука-лицо', length: 1.8, bones: { right_arm: [[0.35, 128, 22, -28], [1.4, 128, 22, -28]], head: [[0.35, -22, 0, 0], [0.8, -22, 8, 0], [1.1, -22, -8, 0], [1.4, -22, 0, 0]] } },
  { id: 'clap', title: 'Хлопает', length: 1.4, bones: { right_arm: [[0.2, 70, 0, -22], [0.35, 70, 0, -6], [0.5, 70, 0, -22], [0.65, 70, 0, -6], [0.8, 70, 0, -22], [0.95, 70, 0, -6], [1.1, 70, 0, -22]], left_arm: [[0.2, 70, 0, 22], [0.35, 70, 0, 6], [0.5, 70, 0, 22], [0.65, 70, 0, 6], [0.8, 70, 0, 22], [0.95, 70, 0, 6], [1.1, 70, 0, 22]] } },
  { id: 'beckon', title: 'Подзывает', length: 1.4, bones: { right_arm: [[0.2, 80, 0, 0], [0.4, 110, 0, 0], [0.6, 80, 0, 0], [0.8, 110, 0, 0], [1.0, 80, 0, 0]], head: [[0.3, 0, 0, -8], [1.0, 0, 0, -8]] } },
  { id: 'look_around', title: 'Оглядывается', length: 2, bones: { head: [[0.4, 0, 45, 0], [0.8, 0, 45, 0], [1.2, 0, -45, 0], [1.6, 0, -45, 0]] } },
  { id: 'stretch', title: 'Потягивается', length: 2, bones: { right_arm: [[0.5, -12, 0, 150], [1.4, -12, 0, 158]], left_arm: [[0.5, -12, 0, -150], [1.4, -12, 0, -158]], head: [[0.5, 16, 0, 0], [1.4, 16, 0, 0]], body: [[0.5, -6, 0, 0], [1.4, -6, 0, 0]] } },
  // позы покоя (idle-poses персонажа): NPC играет их сам, пока с ним никто не говорит
  { id: 'yawn', title: 'Зевает', length: 2, bones: { head: [[0.4, 22, 0, 0], [1.3, 24, 0, 0], [1.7, 4, 0, 0]], right_arm: [[0.4, 128, 24, -24], [1.3, 128, 24, -24]] } },
  { id: 'scratch_head', title: 'Чешет затылок', length: 1.8, bones: { right_arm: [[0.3, 150, 10, -36], [0.6, 158, 10, -30], [0.9, 150, 10, -36], [1.2, 158, 10, -30], [1.5, 150, 10, -36]], head: [[0.3, -8, 0, -10], [1.5, -8, 0, -10]] } },
  { id: 'tap_foot', title: 'Притопывает', length: 1.6, bones: { right_leg: [[0.2, -14, 0, 0], [0.4, 0, 0, 0], [0.6, -14, 0, 0], [0.8, 0, 0, 0], [1.0, -14, 0, 0], [1.2, 0, 0, 0]], head: [[0.3, 0, 12, 0], [1.2, 0, 12, 0]] } },
  { id: 'look_up', title: 'Смотрит вверх', length: 2.2, bones: { head: [[0.5, 34, 10, 0], [1.2, 34, -10, 0], [1.7, 30, 0, 0]] } },
  { id: 'rub_hands', title: 'Греет руки', length: 1.8, bones: { right_arm: [[0.3, 56, 0, -24], [0.6, 62, 0, -18], [0.9, 56, 0, -24], [1.2, 62, 0, -18], [1.5, 56, 0, -24]], left_arm: [[0.3, 56, 0, 24], [0.6, 50, 0, 18], [0.9, 56, 0, 24], [1.2, 50, 0, 18], [1.5, 56, 0, 24]], head: [[0.3, -10, 0, 0], [1.5, -10, 0, 0]] } },
  { id: 'read_map', title: 'Смотрит в карту', length: 2.6, bones: { right_arm: [[0.4, 52, 10, -16], [2.2, 52, 10, -16]], left_arm: [[0.4, 52, -10, 16], [2.2, 52, -10, 16]], head: [[0.5, -30, 0, 0], [1.3, -30, 8, 0], [2.1, -30, -6, 0]] } },
  { id: 'dance', title: 'Танцует', loop: true, length: 1.6, bones: { head: [[0.4, 0, 0, 12], [0.8, 0, 0, 0], [1.2, 0, 0, -12]], right_arm: [[0.2, 0, 0, 120], [0.4, 0, 0, 30], [0.8, 0, 0, 10], [1.0, 0, 0, 120], [1.2, 0, 0, 30]], left_arm: [[0.2, 0, 0, -30], [0.6, 0, 0, -120], [0.8, 0, 0, -10], [1.2, 0, 0, -30], [1.4, 0, 0, -120]] } },
];

const Z = [0, 0, 0];
const baseRot = (p, b) => (p.rot && p.rot[b]) || Z;
const basePos = (p, b) => (p.pos && p.pos[b]) || Z;
const isPlayer = (children) => { const names = new Set(); const w = (l) => (l || []).forEach((n) => { if (n.type === 'bone') { names.add(n.name); w(n.children); } }); w(children); return ['head', 'body', 'right_arm', 'left_arm', 'right_leg', 'left_leg'].every((n) => names.has(n)); };
export const looksLikePlayer = isPlayer;

/** Кладёт все кости игрока в общую кость root (пивот у ног) — без неё нельзя посадить или положить NPC целиком. */
export function withRoot(children) {
  if (children.length === 1 && children[0].type === 'bone' && children[0].name === 'root') return children;
  return [makeBone({ name: 'root', origin: [0, 0, 0], children })];
}

/** Все анимации NPC-игрока для дерева с костью root: базовые позы, жесты и варианты «поза_жест». */
export function playerPoseAnims(children) {
  const ids = {};
  const w = (l) => (l || []).forEach((n) => { if (n.type === 'bone') { ids[n.name] = n.id; w(n.children); } });
  w(children);
  const out = [];
  const still = (anim, p, bones, len) => {   // кости, которые просто держат базовую позу
    for (const b of bones) {
      if (!ids[b] || anim.bones[ids[b]]) continue;
      const r = baseRot(p, b), q = basePos(p, b);
      if (r !== Z) { setKey(anim, ids[b], 'rotation', 0, r); setKey(anim, ids[b], 'rotation', len, r); }
      if (q !== Z) { setKey(anim, ids[b], 'position', 0, q); setKey(anim, ids[b], 'position', len, q); }
    }
  };
  for (const p of BASE_POSES) {
    // сама поза: держит кости и чуть «дышит» руками, чтобы не выглядеть статуей
    const a = makeAnim(p.id, 4, 'loop');
    for (const arm of ['right_arm', 'left_arm']) {
      if (!ids[arm] || p.id === 'sleep' || p.id === 'lie') continue;
      const r = baseRot(p, arm), s = arm === 'right_arm' ? 1 : -1;
      [[0, 0], [2, 2.5], [4, 0]].forEach(([t, d]) => setKey(a, ids[arm], 'rotation', t, [r[0], r[1], r[2] + s * d], 'smooth'));
    }
    still(a, p, BONES, 4);
    out.push(a);
    const allowed = p.gestures === 'all' ? GESTURES.filter((g) => p.id === 'idle' || !g.standOnly) : p.gestures === 'head' ? GESTURES.filter((g) => g.id === 'talk') : [];
    for (const g of allowed) {
      const name = p.id === 'idle' ? g.id : `${p.id}_${g.id}`;
      const ga = makeAnim(name, g.length, g.loop ? 'loop' : 'once');
      for (const [bone, keys] of Object.entries(g.bones)) {
        if (!ids[bone]) continue;
        if (p.gestures === 'head' && !HEADARMS.includes(bone)) continue;
        const r = baseRot(p, bone), add = bone === 'head' && p.id !== 'idle';   // голова — поверх позы, руки — как в жесте
        setKey(ga, ids[bone], 'rotation', 0, r);
        for (const [t, x, y, z] of keys) setKey(ga, ids[bone], 'rotation', t, add || bone === 'root' || /_leg$/.test(bone) ? [r[0] + x, r[1] + y, r[2] + z] : [x, y, z], 'smooth');
        setKey(ga, ids[bone], 'rotation', g.length, r, 'smooth');
      }
      still(ga, p, BONES, g.length);
      out.push(ga);
    }
  }
  return out;
}

/** Имена базовых поз и жестов — для подсказок в интерфейсе. */
export const POSE_IDS = BASE_POSES.map((p) => p.id);
export const GESTURE_IDS = GESTURES.map((g) => g.id);
/** Жесты, которые подходят как позы покоя (idle-poses): NPC играет их сам, пока с ним никто не говорит. */
export const IDLE_GESTURES = ['look_around', 'stretch', 'yawn', 'scratch_head', 'tap_foot', 'look_up', 'rub_hands', 'read_map', 'sigh', 'think', 'nod'];
