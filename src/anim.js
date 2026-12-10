// Анимации костей: ключевые кадры поворота и смещения, линейная интерполяция.
// Значения хранятся как добавка к исходной позе в осях редактора (градусы / единицы модели).
import { uid, round } from './util.js';

export const STEP = 0.05;
export const snapT = (t) => round(Math.round(t / STEP) * STEP);
export const CHANNELS = ['rotation', 'position', 'scale'];
export const DEF = { rotation: [0, 0, 0], position: [0, 0, 0], scale: [1, 1, 1] };
export const EASES = ['linear', 'smooth', 'step']; // плавность перехода К ключу

export function makeAnim(name = 'animation', length = 1, loop = 'loop') {
  return { id: uid(), name, length, loop, bones: {} };
}
export function sample(track, t, ch = 'rotation') {
  if (!track || !track.length) return DEF[ch];
  if (t <= track[0].t) return track[0].v;
  const last = track[track.length - 1];
  if (t >= last.t) return last.v;
  for (let i = 1; i < track.length; i++) {
    const a = track[i - 1], b = track[i];
    if (t <= b.t) {
      let k = (t - a.t) / (b.t - a.t || 1);
      if (b.e === 'step') return a.v;
      if (b.e === 'smooth') k = k * k * (3 - 2 * k);
      return a.v.map((v, j) => v + (b.v[j] - v) * k);
    }
  }
  return last.v;
}
/**
 * Кости, спрятанные в покое: те, что анимация idle (или первая, если idle нет) в начале сжимает почти до нуля —
 * запасные души, снаряды, луч. Модель держит их где-нибудь в стороне (например, под полом), а в игре их никогда
 * не видно: BetterModel всегда что-то играет. В позе покоя редактор их не рисует (если не включено «показать»).
 */
export function restHidden(doc) {
  const out = new Set(), list = doc.animations || [];
  const a = list.find((x) => x.name === 'idle') || list[0];
  if (!a) return out;
  for (const [id, tr] of Object.entries(a.bones || {})) {
    if (!tr.scale || !tr.scale.length) continue;
    const v = sample(tr.scale, 0, 'scale');
    if (v.every((x) => Math.abs(x) < 0.05)) out.add(id);
  }
  return out;
}
export function setKey(anim, boneId, ch, t, v, e) {
  t = snapT(t);
  const tracks = (anim.bones[boneId] ||= {}), track = (tracks[ch] ||= []);
  let k = track.find((x) => Math.abs(x.t - t) < 1e-4);
  if (k) k.v = v.map((x) => round(x, 100)); else { k = { t, v: v.map((x) => round(x, 100)) }; track.push(k); track.sort((a, b) => a.t - b.t); }
  if (e !== undefined) { if (e && e !== 'linear') k.e = e; else delete k.e; }
}
/** Переносит все ключи кости с момента t0 на t1. */
export function moveKeys(anim, boneId, t0, t1) {
  const tracks = anim.bones[boneId]; if (!tracks) return;
  t1 = snapT(t1);
  for (const ch of CHANNELS) {
    const tr = tracks[ch], k = tr && tr.find((x) => Math.abs(x.t - t0) < 1e-4); if (!k) continue;
    tracks[ch] = tr.filter((x) => x === k || Math.abs(x.t - t1) > 1e-4);
    k.t = t1; tracks[ch].sort((a, b) => a.t - b.t);
  }
}
/** Все ключи всех костей в момент t: {boneId: {channel: {v, e}}} — для копирования кадра. */
export function frameAt(anim, t) {
  const out = {};
  for (const id in anim.bones) for (const ch of CHANNELS) {
    const k = (anim.bones[id][ch] || []).find((x) => Math.abs(x.t - t) < 1e-4);
    if (k) (out[id] ||= {})[ch] = { v: [...k.v], e: k.e };
  }
  return out;
}
export function removeKeys(anim, boneId, t) {
  const tracks = anim.bones[boneId]; if (!tracks) return false;
  let hit = false;
  for (const ch of CHANNELS) {
    const tr = tracks[ch]; if (!tr) continue;
    const n = tr.length; tracks[ch] = tr.filter((k) => Math.abs(k.t - t) > 1e-4);
    if (tracks[ch].length !== n) hit = true;
    if (!tracks[ch].length) delete tracks[ch];
  }
  if (!Object.keys(tracks).length) delete anim.bones[boneId];
  return hit;
}
export function keyTimes(anim, boneId) {
  const out = new Map(), tracks = anim.bones[boneId] || {};
  for (const ch of CHANNELS) for (const k of tracks[ch] || []) out.set(k.t, (out.get(k.t) || '') + ch[0]);
  return out; // t -> 'r' | 'p' | 'rp'
}

/** Создаёт типовые анимации (idle, walk, attack) по именам костей. Имена совпадают с теми, что BetterModel проигрывает сам. */
export function defaultAnimations(doc) {
  const bones = [];
  doc.walk((n) => { if (n.type === 'bone') bones.push(n); });
  const limbs = bones.filter((b) => /(arm|leg|wing)/.test(b.name));
  const head = bones.find((b) => /head/.test(b.name) && !/horn/.test(b.name));
  const arms = limbs.filter((b) => /arm/.test(b.name));
  const sideSign = (b) => (/right/.test(b.name) ? 1 : -1);
  const swingSign = (b) => sideSign(b) * (/arm|front|_[24]$/.test(b.name) ? -1 : 1);
  const rotated = (b) => b.rotation.some((r) => Math.abs(r) > 0.01);
  const out = [];

  const idle = makeAnim('idle', 4, 'loop');
  if (head) [[0, 0, 0], [1, 2, 6], [2, 0, 0], [3, 2, -6], [4, 0, 0]].forEach(([t, x, y]) => setKey(idle, head.id, 'rotation', t, [x, y, 0]));
  for (const b of arms) [[0, 0], [2, 3], [4, 0]].forEach(([t, z]) => setKey(idle, b.id, 'rotation', t, [0, 0, -sideSign(b) * z]));
  for (const b of limbs.filter((l) => /wing/.test(l.name))) [[0, 0], [2, 6], [4, 0]].forEach(([t, z]) => setKey(idle, b.id, 'rotation', t, [0, 0, -sideSign(b) * z]));
  out.push(idle);

  const walk = makeAnim('walk', 1, 'loop');
  for (const b of limbs.filter((l) => !/wing/.test(l.name))) {
    const s = swingSign(b), amp = /arm/.test(b.name) ? 25 : 30;
    // у повёрнутых костей (лапы паука) качаем вокруг вертикали
    [[0, 0], [0.25, 1], [0.5, 0], [0.75, -1], [1, 0]].forEach(([t, k]) => setKey(walk, b.id, 'rotation', t, rotated(b) ? [0, s * k * 15, 0] : [s * k * amp, 0, 0]));
  }
  if (head) [[0, 0], [0.5, 2], [1, 0]].forEach(([t, x]) => setKey(walk, head.id, 'rotation', t, [x, 0, 0]));
  out.push(walk);

  const attack = makeAnim('attack', 0.6, 'once');
  if (arms.length && !arms.some(rotated)) {
    for (const b of arms) [[0, 0], [0.2, 100], [0.35, 40], [0.6, 0]].forEach(([t, x]) => setKey(attack, b.id, 'rotation', t, [x, 0, 0]));
    if (head) [[0, 0], [0.2, -8], [0.6, 0]].forEach(([t, x]) => setKey(attack, head.id, 'rotation', t, [x, 0, 0]));
  } else if (head) {
    [[0, 0], [0.15, 15], [0.3, -22], [0.6, 0]].forEach(([t, x]) => setKey(attack, head.id, 'rotation', t, [x, 0, 0]));
    [[0, 0], [0.3, -2], [0.6, 0]].forEach(([t, z]) => setKey(attack, head.id, 'position', t, [0, 0, z]));
  }
  out.push(attack);
  return out.filter((a) => Object.keys(a.bones).length);
}

/* ---------- формат Blockbench: у поворота инвертированы X и Y, у смещения — X ---------- */
const toBB = (ch, v) => (ch === 'rotation' ? [-v[0], -v[1], v[2]] : ch === 'position' ? [-v[0], v[1], v[2]] : [...v]);
const E2BB = { smooth: 'catmullrom', step: 'step' }, BB2E = { catmullrom: 'smooth', bezier: 'smooth', step: 'step' };
export function animsToBB(doc) {
  const bones = new Map();
  doc.walk((n) => { if (n.type === 'bone') bones.set(n.id, n); });
  return (doc.animations || []).map((a) => {
    const animators = {};
    for (const id in a.bones) {
      const b = bones.get(id); if (!b) continue;
      const keyframes = [];
      for (const ch of CHANNELS) for (const k of a.bones[id][ch] || []) {
        const v = toBB(ch, k.v).map((x) => round(x, 100) + 0);
        keyframes.push({ channel: ch, data_points: [{ x: v[0], y: v[1], z: v[2] }], uuid: uid(), time: k.t, color: -1, interpolation: E2BB[k.e] || 'linear' });
      }
      animators[id] = { name: b.name, type: 'bone', keyframes };
    }
    return { uuid: a.id, name: a.name, loop: a.loop, override: false, length: a.length, snapping: 20, selected: false, anim_time_update: '', blend_weight: '', start_delay: '', loop_delay: '', animators };
  });
}
export function animsFromBB(list, boneIds) {
  const num = (x) => { const n = parseFloat(x); return isFinite(n) ? n : 0; };
  let skipped = 0;
  const anims = (list || []).map((a) => {
    const anim = makeAnim(a.name || 'animation', num(a.length) || 1, ['loop', 'once', 'hold'].includes(a.loop) ? a.loop : 'once');
    for (const id in a.animators || {}) {
      if (!boneIds.has(id)) continue;
      for (const k of a.animators[id].keyframes || []) {
        if (!CHANNELS.includes(k.channel)) { skipped++; continue; }
        const p = k.data_points?.[0] || {};
        setKey(anim, id, k.channel, num(k.time), toBB(k.channel, [num(p.x), num(p.y), num(p.z)]), BB2E[k.interpolation] || 'linear');
        anim.length = Math.max(anim.length, snapT(num(k.time)));
      }
    }
    return anim;
  });
  return { anims, skipped };
}
