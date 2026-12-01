// Экспорт/импорт .bbmodel (Blockbench Generic Model — формат, который читает BetterModel) и конфиг MythicMobs.
import { FACES, makeBone, makeCube } from './model.js';
import { uid, round } from './util.js';
import { animsToBB, animsFromBB } from './anim.js';

export const safeName = (s) => (String(s || 'model').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'model');

export function exportBB(doc) {
  const elements = [];
  const conv = (n) => {
    if (n.type === 'bone') {
      return {
        name: safeName(n.name), origin: n.origin.map((v) => round(v)), rotation: n.rotation.map((v) => round(v)), color: 0, uuid: n.id,
        export: true, mirror_uv: false, isOpen: true, locked: false, visibility: n.visible !== false, autouv: 0, children: n.children.map(conv),
      };
    }
    const faces = {};
    for (const f of FACES) {
      const uv = n.faces[f], empty = uv[0] === uv[2] || uv[1] === uv[3];
      faces[f] = { uv: [...uv], texture: empty ? null : 0 };
    }
    elements.push({
      name: safeName(n.name), box_uv: !(n.uvScale > 0 && n.uvScale !== 1) && !n.uvFree, rescale: false, locked: false, light_emission: 0, render_order: 'default', allow_mirror_modeling: true,
      from: n.from.map((v) => round(v)), to: n.from.map((v, i) => round(v + n.size[i])), autouv: 0, color: 0, inflate: n.inflate || 0,
      origin: n.origin.map((v) => round(v)), rotation: n.rotation.map((v) => round(v)), uv_offset: [...n.uv], mirror_uv: !!n.mirror,
      visibility: n.visible !== false, faces, type: 'cube', uuid: n.id,
    });
    return n.id;
  };
  // BetterModel рисует кости (группы); кубы в корне складываем в группу root
  const loose = doc.children.filter((n) => n.type === 'cube'), bones = doc.children.filter((n) => n.type === 'bone');
  const outliner = bones.map(conv);
  if (loose.length) outliner.unshift({ name: 'root', origin: [0, 0, 0], rotation: [0, 0, 0], color: 0, uuid: uid(), export: true, mirror_uv: false, isOpen: true, locked: false, visibility: true, autouv: 0, children: loose.map(conv) });
  const name = safeName(doc.name);
  return JSON.stringify({
    meta: { format_version: '4.10', model_format: 'free', box_uv: true },
    name, model_identifier: '', visible_box: [1, 1, 0], variable_placeholders: '', variable_placeholder_buttons: [], timeline_setups: [], unhandled_root_fields: {},
    resolution: { width: doc.W, height: doc.H },
    elements, outliner,
    textures: [{
      path: '', name: name + '.png', folder: '', namespace: '', id: '0', width: doc.W, height: doc.H, uv_width: doc.W, uv_height: doc.H,
      particle: false, use_as_default: false, layers_enabled: false, sync_to_project: '', render_mode: 'default', render_sides: 'auto',
      frame_time: 1, frame_order_type: 'loop', frame_order: '', frame_interpolate: false, visible: true, internal: true, saved: false, uuid: uid(),
      source: doc.canvas.toDataURL('image/png'),
    }],
    animations: animsToBB(doc),
  });
}

/** Разбирает .bbmodel в объект для Doc.load(). Поддерживаются кубы и группы. */
export function importBB(text) {
  const bb = JSON.parse(text);
  if (!bb.elements || !bb.outliner) throw new Error('Это не .bbmodel');
  const res = bb.resolution || { width: 64, height: 64 };
  const tex = (bb.textures || []).find((t) => t.source && !String(t.name).startsWith('-'));
  const groups = new Map((bb.groups || []).map((g) => [g.uuid, g]));
  const els = new Map(bb.elements.map((e) => [e.uuid, e]));
  let skipped = 0;
  const v3 = (a, d = 0) => [0, 1, 2].map((i) => Number(a?.[i] ?? d));
  const conv = (it) => {
    if (typeof it === 'string') {
      const e = els.get(it);
      if (!e || (e.type && e.type !== 'cube')) { skipped++; return null; }
      const from = v3(e.from), to = v3(e.to), faces = {};
      for (const f of FACES) faces[f] = (e.faces?.[f]?.texture === null ? [0, 0, 0, 0] : (e.faces?.[f]?.uv || [0, 0, 0, 0])).map(Number);
      return makeCube({ id: e.uuid || uid(), name: e.name || 'cube', from, size: to.map((v, i) => Math.max(0, round(v - from[i]))), origin: v3(e.origin), rotation: v3(e.rotation), inflate: e.inflate || 0, uv: (e.uv_offset || [0, 0]).map(Number), mirror: !!e.mirror_uv, visible: e.visibility !== false, faces });
    }
    const g = { ...(groups.get(it.uuid) || {}), ...it };
    return makeBone({ id: g.uuid || uid(), name: g.name || 'bone', origin: v3(g.origin), rotation: v3(g.rotation), visible: g.visibility !== false, children: (it.children || []).map(conv).filter(Boolean) });
  };
  const children = bb.outliner.map(conv).filter(Boolean), boneIds = new Set();
  const collect = (list) => list.forEach((n) => { if (n.type === 'bone') { boneIds.add(n.id); collect(n.children); } });
  collect(children);
  const { anims, skipped: skippedKeys } = animsFromBB(bb.animations, boneIds);
  return { name: safeName(bb.name), W: res.width, H: res.height, children, animations: anims, tex: tex?.source, skipped, skippedKeys };
}

/** Проверки перед экспортом. */
export function exportWarnings(doc) {
  const w = [];
  let cubes = 0, loose = 0, badRot = 0, big = 0;
  doc.walk((n, p) => {
    if (n.type !== 'cube') return;
    cubes++; if (!p) loose++;
    const r = n.rotation.filter((v) => Math.abs(v) > 1e-3);
    if (r.length > 1 || r.some((v) => Math.abs(v / 22.5 - Math.round(v / 22.5)) > 1e-3 || Math.abs(v) > 45)) badRot++;
    if (n.size.some((s) => s > 48)) big++;
  });
  if (!cubes) w.push('В модели нет ни одного элемента.');
  if (loose) w.push(`Кубов вне костей: ${loose} — при экспорте они попадут в кость «root».`);
  if (badRot) w.push(`Кубов с нестандартным поворотом: ${badRot}. Модели предметов Minecraft надёжно поддерживают поворот куба только по одной оси с шагом 22.5° (до ±45°) — лучше вращать кость, а не куб.`);
  if (big) w.push(`Очень крупных кубов (>48): ${big} — возможно, их стоит разбить на несколько костей.`);
  return w;
}

export function mythicYAML(o) {
  const id = safeName(o.id), q = (s) => `'${String(s).replace(/'/g, "''")}'`;
  return `# MythicMobs: plugins/MythicMobs/Mobs/${id}.yml
# Модель: plugins/BetterModel/models/${id}.bbmodel  ->  /bettermodel reload
${id}:
  Type: ${o.type}
  Display: ${q(o.display)}
  Health: ${o.health}
  Damage: ${o.damage}
  Options:
    MovementSpeed: ${o.speed}
    Silent: ${o.silent ? 'true' : 'false'}
    PreventSunburn: true
  Skills:
  - model{mid=${id};scale=${o.scale}} @self ~onSpawn
`;
}
