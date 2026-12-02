// Вкладка «NPC»: набор NPC для плагина MoggersNpc (репозиторий AlmazCode/Moggers, папка MoggersNpc).
// Персонажи (модель из библиотеки, имя, голос, позы), простые диалоги-цепочки реплик и размещения в мире.
// Экспорт — архив с раскладкой папки плагина: MoggersNpc/bundles/<набор>.json + MoggersNpc/models/<модель>.bbmodel.
// Плагин сам следит за этими папками: распакуйте архив в plugins/ — NPC появятся без рестарта,
// новые модели он скопирует в BetterModel и перезагрузит его.
import { app, store } from './state.js';
import { h, toast, download, pickFile, readText, loadImage } from './util.js';
import { icon } from './icons.js';
import { libTree, libFile } from './libapi.js';
import { exportBB, safeName } from './bbmodel.js';
import { defaultAnimations, makeAnim, setKey } from './anim.js';

const KEY = 'npc.bundle';
const ID_RE = /^[a-z0-9_]+$/;
const EMOTIONS = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'thinking'];
const POSES = ['idle', 'talk', 'wave', 'point', 'think', 'nod', 'shake', 'surprised', 'angry', 'sad', 'laugh', 'bow', 'shrug', 'sit', 'cross'];
const VOICES = ['bit', 'hat', 'xylophone', 'bass', 'harp', 'pling', 'bell', 'chime', 'flute', 'guitar', 'iron_xylophone', 'cow_bell', 'didgeridoo', 'banjo', 'basedrum', 'snare'].map((s) => 'minecraft:block.note_block.' + s);
// Диалоги из встроенных шаблонов плагина (npc/defaults/bundles/templates.json) — на них можно ссылаться, не описывая
const PLUGIN_DIALOGUES = ['alchemist_demo', 'trapper_demo', 'evoker_demo', 'resonator_demo'];
// Шаблонные NPC из library/NPC — те же id, модели и голоса, что у шаблонов плагина
const TEMPLATES = [
  { file: 'NPC/NPC Алхимик.mob.json', id: 'alchemist', ru: 'Алхимик', en: 'Alchemist', color: '#c8bfe0', voice: ['bit', 1.45, 0.08, 2, 0.5], hit: 2.3 },
  { file: 'NPC/NPC Ловец.mob.json', id: 'trapper', ru: 'Ловец', en: 'Trapper', color: '#29dfd6', voice: ['hat', 0.9, 0.05, 2, 0.55], hit: 2.2 },
  { file: 'NPC/NPC Вызыватель.mob.json', id: 'evoker', ru: 'Вызыватель', en: 'Evoker', color: '#5ff2e0', voice: ['xylophone', 1.6, 0.1, 3, 0.45], hit: 2.2 },
  { file: 'NPC/NPC Резонатор.mob.json', id: 'resonator', ru: 'Резонатор', en: 'Resonator', color: '#7fd1ff', voice: ['bass', 0.8, 0.05, 2, 0.6], hit: 2.4 },
];

const empty = () => ({ name: 'my_npcs', characters: {}, dialogues: {}, npcs: {}, sources: {} });
const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ы: 'y', э: 'e', ю: 'yu', я: 'ya' };
const toId = (s) => safeName(String(s || '').toLowerCase().replace(/[а-яё]/g, (c) => TR[c] ?? ''));
const uniq = (base, taken) => { let id = base || 'npc', i = 2; while (id in taken) id = `${base}_${i++}`; return id; };
const pick = (t) => (t && typeof t === 'object' ? t.ru ?? t['*'] ?? t.en ?? Object.values(t)[0] ?? '' : t ?? '');
const num = (v, d = 0) => (Number.isFinite(+v) && v !== '' ? +v : d);

/* ---------- ZIP без сжатия (store) ---------- */
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], central = [];
  let off = 0;
  for (const [name, data] of files) {
    const nb = enc.encode(name), db = typeof data === 'string' ? enc.encode(data) : data, crc = crc32(db);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true);
    loc.setUint16(10, 0, true); loc.setUint16(12, 0x5821, true);               // 2024-01-01 00:00
    loc.setUint32(14, crc, true); loc.setUint32(18, db.length, true); loc.setUint32(22, db.length, true); loc.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(loc.buffer), nb, db);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
    cen.setUint16(14, 0x5821, true); cen.setUint32(16, crc, true); cen.setUint32(20, db.length, true); cen.setUint32(24, db.length, true);
    cen.setUint16(28, nb.length, true); cen.setUint32(42, off, true);
    central.push(new Uint8Array(cen.buffer), nb);
    off += 30 + nb.length + db.length;
  }
  const size = central.reduce((s, p) => s + p.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, size, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: 'application/zip' });
}

/* ---------- модель для BetterModel из файла библиотеки ---------- */
function walk(list, fn) { for (const n of list || []) { fn(n); if (n.type === 'bone') walk(n.children, fn); } }
/** Проект редактора (объект .mob.json / .skin.json) → текст .bbmodel с именем modelId. У скина нет анимаций — добавляем idle и talk. */
async function projectToBB(o, modelId) {
  const canvas = document.createElement('canvas'); canvas.width = o.W; canvas.height = o.H;
  if (o.tex) canvas.getContext('2d').drawImage(await loadImage(o.tex), 0, 0);
  const doc = { name: modelId, W: o.W, H: o.H, canvas, children: JSON.parse(JSON.stringify(o.children || [])), animations: JSON.parse(JSON.stringify(o.animations || [])), walk(fn) { walk(this.children, fn); } };
  const has = (n) => doc.animations.some((a) => a.name === n);
  if (!has('idle')) { const idle = defaultAnimations(doc).find((a) => a.name === 'idle'); if (idle) doc.animations.push(idle); }
  if (!has('talk')) {
    const bones = []; doc.walk((n) => { if (n.type === 'bone') bones.push(n); });
    const head = bones.find((b) => /head/.test(b.name) && !/horn/.test(b.name)), arm = bones.find((b) => /right.*arm|arm.*right/.test(b.name));
    if (head || arm) {
      const talk = makeAnim('talk', 1.2, 'loop');
      if (head) [[0, 0], [0.3, -6], [0.6, 2], [0.9, -4], [1.2, 0]].forEach(([t, x]) => setKey(talk, head.id, 'rotation', t, [x, 0, 0], 'smooth'));
      if (arm) [[0, 0], [0.4, 18], [0.8, 10], [1.2, 0]].forEach(([t, x]) => setKey(talk, arm.id, 'rotation', t, [x, 0, -6], 'smooth'));
      doc.animations.push(talk);
    }
  }
  return exportBB(doc);
}

/* ---------- проверка набора (те же правила, что у плагина, плюс модели) ---------- */
function problems(B) {
  const out = [], chars = B.characters, dlg = B.dialogues;
  const knownDialogue = (d) => d in dlg || PLUGIN_DIALOGUES.includes(d);
  for (const [id, c] of Object.entries(chars)) {
    if (!ID_RE.test(id)) out.push(`Персонаж «${id}»: id только из a-z, 0-9 и _`);
    if (!c.model) out.push(`Персонаж «${id}»: не задан id модели BetterModel`);
    else if (!ID_RE.test(c.model)) out.push(`Персонаж «${id}»: id модели «${c.model}» — только a-z, 0-9 и _`);
    if (!B.sources[id]) out.push(`Персонаж «${id}»: модель не выбрана — в архив не попадёт, «${c.model}.bbmodel» должна уже быть на сервере`);
    if (c.dialogue && !knownDialogue(c.dialogue)) out.push(`Персонаж «${id}»: нет диалога «${c.dialogue}»`);
  }
  for (const [id, n] of Object.entries(B.npcs)) {
    if (!ID_RE.test(id)) out.push(`NPC «${id}»: id только из a-z, 0-9 и _`);
    if (!(n.character in chars)) out.push(`NPC «${id}»: нет персонажа «${n.character || '—'}»`);
    if (!n.world) out.push(`NPC «${id}»: не указан мир`);
    if (n.dialogue && !knownDialogue(n.dialogue)) out.push(`NPC «${id}»: нет диалога «${n.dialogue}»`);
  }
  for (const [id, d] of Object.entries(dlg)) {
    if (!ID_RE.test(id)) out.push(`Диалог «${id}»: id только из a-z, 0-9 и _`);
    const nodes = d.nodes || {};
    if (!Object.keys(nodes).length) out.push(`Диалог «${id}»: нет ни одной реплики`);
    for (const [nid, n] of Object.entries(nodes)) {
      const sp = n.speaker || 'npc';
      if (!['npc', 'player', 'narrator'].includes(sp) && !(sp in chars)) out.push(`Диалог «${id}», ${nid}: неизвестный говорящий «${sp}»`);
      if ((n.choices || []).length > 4) out.push(`Диалог «${id}», ${nid}: больше 4 ответов не помещается в окно`);
    }
  }
  if (!Object.keys(B.npcs).length) out.push('Нет ни одного размещённого NPC — персонажей можно поставить в игре: /npc spawn <персонаж>');
  return out;
}

/** Цепочка реплик без ветвлений, условий и действий — такую можно править списком. */
function chain(d) {
  const nodes = d.nodes || {}, out = [], seen = new Set();
  let id = d.start || Object.keys(nodes)[0];
  while (id && id !== 'end' && nodes[id] && !seen.has(id)) {
    const n = nodes[id]; seen.add(id);
    if ((n.choices && n.choices.length) || (n.if && n.if.length) || n.else || (n.actions && n.actions.length)) return null;
    out.push(n); id = n.next || 'end';
  }
  return seen.size === Object.keys(nodes).length ? out : null;
}
const fromChain = (lines) => {
  const nodes = {};
  lines.forEach((n, i) => { nodes['l' + (i + 1)] = { ...n, next: i + 1 < lines.length ? 'l' + (i + 2) : 'end' }; });
  return { start: 'l1', nodes };
};

/** F3+C: «/execute in minecraft:overworld run tp @s 10.5 64 -3.2 90.0 12.0» → { world, x, y, z, yaw } */
export function parseTp(text) {
  const m = String(text).match(/execute\s+in\s+(\S+)\s+run\s+tp\s+@s\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)(?:\s+(-?[\d.]+))?/);
  if (!m) return null;
  const dim = m[1], WORLDS = { 'minecraft:overworld': 'world', 'minecraft:the_nether': 'world_nether', 'minecraft:the_end': 'world_the_end' };
  const r = (v) => Math.round(+v * 100) / 100;
  return { world: WORLDS[dim] || dim.replace(/^[^:]+:/, ''), x: r(m[2]), y: r(m[3]), z: r(m[4]), yaw: Math.round(+(m[5] || 0)) };
}

export function npcPanel() {
  let B = { ...empty(), ...store.get(KEY, {}) };
  for (const k of ['characters', 'dialogues', 'npcs', 'sources']) B[k] ||= {};
  let sel = store.get(KEY + '.sel', null), lib = [];
  const save = () => { store.set(KEY, B); store.set(KEY + '.sel', sel); };
  const changed = (full = false) => { save(); if (full) render(); else { renderList(); renderWarn(); } };

  const listEl = h('div', { class: 'npc-list' }), formEl = h('div', { class: 'npc-form' }), warnEl = h('div', { class: 'npc-warn' });
  const nameInp = h('input', { type: 'text', title: 'Имя файла набора: bundles/<имя>.json. Только a-z, 0-9 и _', onchange: () => { B.name = safeName(nameInp.value); nameInp.value = B.name; save(); } });

  async function loadLib() {
    try {
      const t = await libTree(), files = [];
      const rec = (node) => { node.files.forEach((f) => { if (f.kind !== 'broken') files.push(f); }); node.folders.forEach(rec); };
      rec(t);
      files.sort((a, b) => (b.path.startsWith('NPC/') - a.path.startsWith('NPC/')) || a.path.localeCompare(b.path, 'ru'));
      lib = files;
    } catch { lib = []; }
    render();
  }
  const libInfo = (path) => lib.find((f) => f.path === path);
  const animsOf = (cid) => { const s = B.sources[cid]; if (s === 'current-skin') return []; if (s === 'current') return (app.docs.mob.animations || []).map((a) => a.name); const f = s && libInfo(s); return f ? f.anims.map((a) => a.name) : []; };

  /* ---------- список ---------- */
  function renderList() {
    const item = (kind, id, sub, ico, thumb) => h('div', { class: 'npc-item' + (sel && sel.kind === kind && sel.id === id ? ' active' : ''), onclick: () => { sel = { kind, id }; save(); render(); } },
      thumb ? h('img', { src: thumb, alt: '' }) : icon(ico, 16), h('div', null, h('b', null, id), h('small', null, sub)));
    const head = (title, add, addTitle) => h('div', { class: 'npc-head' }, h('span', null, title), h('button', { class: 'btn', title: addTitle, onclick: add }, icon('plus', 13)));
    listEl.replaceChildren(
      head('Персонажи', addCharacter, 'Новый персонаж (модель + имя + голос)'),
      ...Object.entries(B.characters).map(([id, c]) => item('character', id, pick(c.name) + ' · ' + (c.model || 'без модели'), 'mob', (libInfo(B.sources[id]) || {}).thumb)),
      head('NPC в мире', addNpc, 'Поставить персонажа в мир'),
      ...Object.entries(B.npcs).map(([id, n]) => item('npc', id, `${n.character || '—'} · ${n.world || '?'} ${(n.location || []).slice(0, 3).map((v) => Math.round(v)).join(' ')}`, 'skin')),
      head('Диалоги', addDialogue, 'Новый диалог — цепочка реплик'),
      ...Object.entries(B.dialogues).map(([id, d]) => item('dialogue', id, `${Object.keys(d.nodes || {}).length} реплик` + (chain(d) ? '' : ' · с ветвлениями'), 'film')));
  }
  function renderWarn() {
    const list = problems(B);
    warnEl.replaceChildren(...(list.length ? list.map((w) => h('div', { class: 'warn' }, icon('warn', 13), ' ' + w)) : [h('div', { class: 'hint' }, icon('check', 13), ' Ошибок нет')]));
  }

  /* ---------- поля ---------- */
  const row = (label, ...kids) => h('div', { class: 'row' }, h('label', null, label), ...kids);
  const txt = (obj, key, onset, attrs = {}) => h('input', { type: 'text', value: obj[key] ?? '', ...attrs, onchange: (e) => { obj[key] = e.target.value.trim() || undefined; if (obj[key] === undefined) delete obj[key]; onset ? onset() : changed(); } });
  const nmb = (obj, key, def, step = 0.1, onset) => h('input', { type: 'number', step, value: obj[key] ?? def, onchange: (e) => { obj[key] = num(e.target.value, def); onset ? onset() : changed(); } });
  const chk = (obj, key, def, label) => h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: obj[key] ?? def, onchange: (e) => { obj[key] = e.target.checked; changed(); } }), label);
  const sel_ = (value, options, onchange, attrs = {}) => h('select', { ...attrs, onchange: (e) => onchange(e.target.value) }, options.map(([v, t]) => h('option', { value: v, selected: v === value }, t)));
  const dialogueOptions = (none) => [['', none], ...Object.keys(B.dialogues).map((d) => [d, d]), ...PLUGIN_DIALOGUES.filter((d) => !(d in B.dialogues)).map((d) => [d, d + ' (шаблон плагина)'])];
  const datalist = (id, values) => h('datalist', { id }, values.map((v) => h('option', { value: v })));

  /** Переименование id с обновлением ссылок. */
  function renameId(kind, from, to) {
    to = safeName(to);
    const map = { character: B.characters, npc: B.npcs, dialogue: B.dialogues }[kind];
    if (!to || to === from) return render();
    if (to in map) { toast(`«${to}» уже есть`); return render(); }
    const entries = Object.entries(map).map(([k, v]) => [k === from ? to : k, v]);
    for (const k of Object.keys(map)) delete map[k];
    entries.forEach(([k, v]) => { map[k] = v; });
    if (kind === 'character') {
      if (from in B.sources) { B.sources[to] = B.sources[from]; delete B.sources[from]; }
      Object.values(B.npcs).forEach((n) => { if (n.character === from) n.character = to; });
      Object.values(B.dialogues).forEach((d) => Object.values(d.nodes || {}).forEach((n) => { if (n.speaker === from) n.speaker = to; }));
    }
    if (kind === 'dialogue') [...Object.values(B.characters), ...Object.values(B.npcs)].forEach((o) => { if (o.dialogue === from) o.dialogue = to; });
    sel = { kind, id: to }; changed(true);
  }
  const idRow = (kind, id) => row('ID', h('input', { type: 'text', value: id, title: 'Только a-z, 0-9 и _', onchange: (e) => renameId(kind, id, e.target.value) }),
    h('button', { class: 'btn', title: 'Удалить', onclick: () => removeItem(kind, id) }, icon('trash', 13)));
  function removeItem(kind, id) {
    if (!confirm(`Удалить «${id}» из набора?`)) return;
    if (kind === 'character') { delete B.characters[id]; delete B.sources[id]; }
    if (kind === 'npc') delete B.npcs[id];
    if (kind === 'dialogue') delete B.dialogues[id];
    sel = null; changed(true);
  }

  function characterForm(id) {
    const c = B.characters[id];
    c.name = typeof c.name === 'object' ? c.name : { ru: c.name || id };
    c.voice ||= {}; c.interaction ||= {}; c.model ||= 'npc_' + id;
    const anims = animsOf(id), poseList = [...new Set([...anims, ...POSES])];
    const src = B.sources[id] || '', info = libInfo(src);
    const srcOptions = [['', '— модель уже на сервере —'], ['current', 'Текущий моб в редакторе (' + app.docs.mob.name + ')'], ['current-skin', 'Текущий скин в редакторе'],
      ...lib.map((f) => [f.path, (f.kind === 'skin' ? 'Скин: ' : '') + f.path.replace(/\.(mob|skin)\.json$/, '')])];
    if (src && !src.startsWith('current') && !info) srcOptions.push([src, src + ' (не найден)']);
    const preview = info && info.thumb ? h('img', { class: 'npc-thumb', src: info.thumb, alt: '' }) : null;
    return [
      h('div', { class: 'npc-title' }, icon('mob', 15), ' Персонаж'),
      idRow('character', id),
      row('Имя (рус.)', txt(c.name, 'ru', () => changed())),
      row('Имя (англ.)', txt(c.name, 'en', () => changed())),
      row('Цвет имени', h('input', { type: 'color', value: c.color || '#ffffff', onchange: (e) => { c.color = e.target.value; changed(); } })),
      row('Модель', sel_(src, srcOptions, (v) => { if (v) B.sources[id] = v; else delete B.sources[id]; if (!c.model) c.model = 'npc_' + id; changed(true); })),
      preview,
      row('ID в BetterModel', txt(c, 'model', () => changed(), { title: 'Имя файла модели: models/<id>.bbmodel' })),
      h('div', { class: 'hint' }, src === 'current-skin' ? 'Скин с вкладки «Скин игрока» в момент экспорта; анимации idle и talk добавятся сами.' : info ? (info.kind === 'skin' ? 'Скин игрока: анимации idle и talk добавятся при экспорте сами.' : `Анимации модели: ${anims.join(', ') || 'нет (добавятся idle и talk)'}.`) : src === 'current' ? 'Берётся моб с вкладки «Моб» в момент экспорта.' : 'Модель не выбрана: в архив не попадёт, на сервере должна быть plugins/BetterModel/models/' + (c.model || '…') + '.bbmodel.'),
      row('Масштаб', nmb(c, 'scale', 1, 0.05)),
      row('Поза покоя', h('input', { type: 'text', list: 'npc-poses', value: c['idle-pose'] || 'idle', onchange: (e) => { c['idle-pose'] = e.target.value.trim() || 'idle'; changed(); } })),
      row('Поза речи', h('input', { type: 'text', list: 'npc-poses', value: c['talk-pose'] || 'talk', onchange: (e) => { c['talk-pose'] = e.target.value.trim() || 'talk'; changed(); } })),
      datalist('npc-poses', poseList),
      h('div', { class: 'wrap' }, chk(c, 'look-at-players', true, 'Поворачивается к игрокам'), chk(c, 'nameplate', true, 'Табличка с именем')),
      row('Хитбокс', nmb(c.interaction, 'width', 0.9, 0.1), h('span', { class: 'hint' }, '×'), nmb(c.interaction, 'height', 2, 0.1)),
      row('Диалог', sel_(c.dialogue || '', dialogueOptions('— молчит —'), (v) => { if (v) c.dialogue = v; else delete c.dialogue; changed(); })),
      h('div', { class: 'npc-title' }, icon('sound', 15), ' Голос (звук на букву)'),
      row('Звук', h('input', { type: 'text', list: 'npc-voices', value: c.voice.sound || VOICES[0], onchange: (e) => { c.voice.sound = e.target.value.trim() || VOICES[0]; changed(); } }), datalist('npc-voices', VOICES)),
      row('Высота', nmb(c.voice, 'pitch', 1.2, 0.05), h('span', { class: 'hint' }, '±'), nmb(c.voice, 'variance', 0.06, 0.01)),
      row('Каждые N букв', nmb(c.voice, 'every', 2, 1), h('span', { class: 'hint' }, 'громк.'), nmb(c.voice, 'volume', 0.55, 0.05)),
      h('div', { class: 'wrap' }, h('button', { class: 'btn', onclick: () => { addNpc(id); } }, icon('plus', 13), 'Поставить в мир')),
    ];
  }

  function npcForm(id) {
    const n = B.npcs[id];
    n.location ||= [0.5, 64, 0.5, 0];
    const loc = (i, label, step) => h('input', { type: 'number', step, title: label, value: n.location[i] ?? 0, onchange: (e) => { n.location[i] = num(e.target.value, 0); changed(); } });
    const paste = h('input', { type: 'text', placeholder: 'вставьте F3+C из игры', onchange: (e) => {
      const p = parseTp(e.target.value); if (!p) { toast('Не похоже на F3+C: /execute in … run tp @s x y z …'); return; }
      n.world = p.world; n.location = [p.x, p.y, p.z, p.yaw]; changed(true); toast(`Точка: ${p.world} ${p.x} ${p.y} ${p.z}`);
    } });
    return [
      h('div', { class: 'npc-title' }, icon('skin', 15), ' NPC в мире'),
      idRow('npc', id),
      row('Персонаж', sel_(n.character || '', [['', '—'], ...Object.keys(B.characters).map((c) => [c, c + ' — ' + pick(B.characters[c].name)])], (v) => { n.character = v; changed(); })),
      row('Мир', txt(n, 'world', () => changed())),
      row('X Y Z', loc(0, 'X', 0.5), loc(1, 'Y', 0.5), loc(2, 'Z', 0.5)),
      row('Поворот', loc(3, 'Поворот (yaw): 0 — юг, 90 — запад, 180 — север, −90 — восток', 15), h('span', { class: 'hint' }, '0 юг · 90 запад · 180 север')),
      row('Из игры', paste),
      row('Диалог', sel_(n.dialogue || '', dialogueOptions('как у персонажа'), (v) => { if (v) n.dialogue = v; else delete n.dialogue; changed(); })),
      row('Поза', h('input', { type: 'text', list: 'npc-poses2', value: n.pose || '', placeholder: 'как у персонажа', onchange: (e) => { n.pose = e.target.value.trim(); if (!n.pose) delete n.pose; changed(); } }), datalist('npc-poses2', [...new Set([...animsOf(n.character), ...POSES])])),
      h('div', { class: 'hint' }, `То же в игре: встаньте на место и /npc spawn ${n.character || '<персонаж>'} ${id} — NPC попадёт в plugins/MoggersNpc/placed.yml.`),
    ];
  }

  function dialogueForm(id) {
    const d = B.dialogues[id], lines = chain(d);
    const head = [h('div', { class: 'npc-title' }, icon('film', 15), ' Диалог'), idRow('dialogue', id)];
    if (!lines) {
      return [...head,
        h('div', { class: 'hint' }, `Диалог с ветвлениями, условиями или действиями (${Object.keys(d.nodes || {}).length} узлов) — сохраняется в набор как есть. Ответы и ветки правятся в редакторе диалогов плагина: MoggersNpc/tools/npc-editor/index.html.`),
        ...Object.entries(d.nodes || {}).map(([nid, n]) => h('div', { class: 'npc-line ro' }, h('b', null, nid + ' · ' + (n.speaker || 'npc')), h('div', null, pick(n.text) || (n.choices || []).map((c) => '› ' + pick(c.text)).join('  '))))];
    }
    const speakers = [['npc', 'NPC'], ['player', 'Игрок'], ['narrator', 'Рассказчик'], ...Object.keys(B.characters).map((c) => [c, c])];
    const set = (next) => { Object.assign(d, fromChain(next)); changed(true); };
    const lineEl = (n, i) => h('div', { class: 'npc-line' },
      h('div', { class: 'row' },
        sel_(n.speaker || 'npc', speakers, (v) => { n.speaker = v; set(lines); }, { title: 'Кто говорит' }),
        sel_(n.emotion || 'neutral', EMOTIONS.map((e) => [e, e]), (v) => { n.emotion = v; set(lines); }, { title: 'Эмоция (портрет)' }),
        h('input', { type: 'text', list: 'npc-poses', value: n.pose || '', placeholder: 'поза', title: 'Жест NPC на этой реплике', onchange: (e) => { n.pose = e.target.value.trim(); if (!n.pose) delete n.pose; set(lines); } }),
        h('button', { class: 'btn', title: 'Выше', disabled: i === 0, onclick: () => { const a = [...lines]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set(a); } }, icon('up', 12)),
        h('button', { class: 'btn', title: 'Удалить реплику', onclick: () => set(lines.filter((_, j) => j !== i)) }, icon('trash', 12))),
      h('textarea', { rows: 2, value: pick(n.text), placeholder: 'Текст. Теги: {name} — имя игрока, {p} — пауза, {c:gold}цвет{/c}, {shake}дрожь{/shake}', onchange: (e) => { n.text = { ...(typeof n.text === 'object' ? n.text : {}), ru: e.target.value }; set(lines); } }));
    return [...head,
      h('div', { class: 'hint' }, 'Реплики идут по порядку. Пробел или клик — дальше, Shift — сразу вся страница.'),
      datalist('npc-poses', POSES),
      ...lines.map(lineEl),
      h('div', { class: 'wrap' }, h('button', { class: 'btn', onclick: () => set([...lines, { speaker: 'npc', emotion: 'neutral', text: { ru: '' } }]) }, icon('plus', 13), 'Реплика'))];
  }

  function renderForm() {
    let kids;
    if (sel && sel.kind === 'character' && B.characters[sel.id]) kids = characterForm(sel.id);
    else if (sel && sel.kind === 'npc' && B.npcs[sel.id]) kids = npcForm(sel.id);
    else if (sel && sel.kind === 'dialogue' && B.dialogues[sel.id]) kids = dialogueForm(sel.id);
    else kids = [h('div', { class: 'hint' }, 'Создайте персонажа (+ у «Персонажи») и выберите ему модель или скин из библиотеки, затем поставьте его в мир. «Шаблоны» добавят четырёх NPC из library/NPC.')];
    formEl.replaceChildren(...kids.filter(Boolean));
  }
  function render() { nameInp.value = B.name; renderList(); renderForm(); renderWarn(); }

  /* ---------- добавление ---------- */
  function addCharacter() {
    const id = uniq('npc', B.characters);
    B.characters[id] = { name: { ru: 'Новый NPC' }, color: '#ffffff', model: 'npc_' + id, voice: { sound: VOICES[0], pitch: 1.2, variance: 0.06, every: 2, volume: 0.55 }, interaction: { width: 0.9, height: 2 } };
    const npcFile = lib.find((f) => f.path.startsWith('NPC/'));
    if (npcFile) B.sources[id] = npcFile.path;
    sel = { kind: 'character', id }; changed(true);
  }
  function addNpc(character) {
    const ch = typeof character === 'string' ? character : Object.keys(B.characters)[0] || '';
    const id = uniq(ch || 'npc', B.npcs);
    const last = Object.values(B.npcs).pop();
    B.npcs[id] = { character: ch, world: last ? last.world : 'world', location: last ? [last.location[0] + 2, last.location[1], last.location[2], last.location[3]] : [0.5, 64, 0.5, 0] };
    sel = { kind: 'npc', id }; changed(true);
  }
  function addDialogue() {
    const id = uniq('dialogue', B.dialogues);
    B.dialogues[id] = fromChain([{ speaker: 'npc', emotion: 'happy', pose: 'wave', text: { ru: 'Привет, {name}!' } }, { speaker: 'npc', emotion: 'neutral', text: { ru: 'Чем могу помочь?' } }]);
    const c = sel && sel.kind === 'character' && B.characters[sel.id];
    if (c && !c.dialogue) c.dialogue = id;
    sel = { kind: 'dialogue', id }; changed(true);
  }
  function addTemplates() {
    let n = 0;
    for (const t of TEMPLATES) {
      if (!lib.some((f) => f.path === t.file)) continue;
      const [s, pitch, variance, every, volume] = t.voice;
      B.characters[t.id] = { name: { ru: t.ru, en: t.en }, color: t.color, model: 'npc_' + t.id, voice: { sound: 'minecraft:block.note_block.' + s, pitch, variance, every, volume }, interaction: { width: 0.9, height: t.hit }, dialogue: t.id + '_demo' };
      B.sources[t.id] = t.file; n++;
    }
    if (!n) return toast('В библиотеке нет папки NPC с шаблонами');
    sel = { kind: 'character', id: TEMPLATES[0].id }; changed(true);
    toast(`Добавлено персонажей: ${n}. Диалоги *_demo — из шаблонов плагина`);
  }

  /* ---------- импорт и экспорт ---------- */
  const bundleJSON = () => {
    const out = { characters: {}, dialogues: B.dialogues, npcs: B.npcs };
    for (const [id, c] of Object.entries(B.characters)) out.characters[id] = c;
    return JSON.stringify(out, null, 2);
  };
  async function importBundle() {
    const f = await pickFile('.json,application/json'); if (!f) return;
    let o; try { o = JSON.parse(await readText(f)); } catch { return toast('Нужен бандл в JSON (YAML-бандлы откройте в редакторе диалогов плагина)'); }
    if (!o || (!o.characters && !o.npcs && !o.dialogues)) return toast('В файле нет characters / dialogues / npcs');
    const replace = !Object.keys(B.characters).length || confirm('Заменить текущий набор? «Отмена» — добавить к нему.');
    if (replace) B = { ...empty(), name: safeName(f.name.replace(/\.json$/i, '')) };
    Object.assign(B.characters, o.characters || {}); Object.assign(B.dialogues, o.dialogues || {}); Object.assign(B.npcs, o.npcs || {});
    for (const [id, c] of Object.entries(o.characters || {})) {   // модели, которые есть в библиотеке под тем же именем
      if (B.sources[id]) continue;
      const t = TEMPLATES.find((x) => 'npc_' + x.id === c.model && lib.some((f2) => f2.path === x.file));
      if (t) B.sources[id] = t.file;
    }
    sel = null; changed(true); toast('Набор загружен');
  }
  function newBundle() { if (!confirm('Начать новый набор NPC? Текущий будет очищен (скачайте его, если нужен).')) return; B = empty(); sel = null; changed(true); }

  async function exportZip() {
    const files = [[`MoggersNpc/bundles/${B.name}.json`, bundleJSON()]], made = new Set(), skipped = [];
    try {
      for (const [id, c] of Object.entries(B.characters)) {
        const src = B.sources[id];
        if (!src || !c.model || made.has(c.model)) continue;
        const o = src === 'current' ? app.docs.mob.toJSON() : src === 'current-skin' ? app.docs.skin.toJSON() : await libFile(src);
        if (!o) { skipped.push(src); continue; }
        files.push([`MoggersNpc/models/${c.model}.bbmodel`, await projectToBB(o, c.model)]);
        made.add(c.model);
      }
    } catch (e) { return toast('Не удалось собрать модели: ' + e.message); }
    files.push(['MoggersNpc/КАК-УСТАНОВИТЬ.txt', [
      'Распакуйте папку MoggersNpc в plugins/ сервера (рядом с MoggersNpc-*.jar), согласившись на замену.',
      'Рестарт не нужен: плагин следит за bundles/, models/, portraits/ и placed.yml и применяет изменения за пару секунд.',
      'Новые и изменённые models/*.bbmodel он копирует в plugins/BetterModel/models/ и сам перезагружает BetterModel.',
      'Проверить: /npc list, /npc check. Применить сразу: /npc reload. Слежение: /npc watch on|off.',
      '', `Набор: ${B.name} — персонажей ${Object.keys(B.characters).length}, NPC ${Object.keys(B.npcs).length}, диалогов ${Object.keys(B.dialogues).length}, моделей ${made.size}.`].join('\r\n')]);
    download(`${B.name}_npc.zip`, zip(files));
    toast(`Архив: бандл и моделей ${made.size}` + (skipped.length ? `; не найдено: ${skipped.join(', ')}` : ''));
  }

  const btn = (kids, title, fn, cls = '') => h('button', { class: 'btn ' + cls, title, onclick: fn }, kids);
  const el = h('div', { class: 'pad npc-panel' },
    h('div', { class: 'row' }, h('label', null, 'Набор'), nameInp,
      btn(icon('plus', 13), 'Новый набор', newBundle),
      btn([icon('up', 13), 'Импорт'], 'Загрузить бандл .json (например, экспорт редактора диалогов или templates.json плагина)', importBundle),
      btn([icon('library', 13), 'Шаблоны'], 'Добавить четырёх NPC из library/NPC (Алхимик, Ловец, Вызыватель, Резонатор)', addTemplates),
      btn(icon('refresh', 13), 'Перечитать библиотеку', loadLib)),
    h('div', { class: 'npc-grid' }, listEl, formEl),
    warnEl,
    h('div', { class: 'wrap' },
      btn([icon('export', 14), 'Архив для сервера'], 'ZIP: MoggersNpc/bundles/<набор>.json + MoggersNpc/models/*.bbmodel', exportZip, 'primary'),
      btn('Бандл .json', 'Только bundles/<набор>.json', () => download(B.name + '.json', bundleJSON(), 'application/json')),
      btn([icon('copy', 13), 'JSON'], 'Скопировать бандл', () => navigator.clipboard.writeText(bundleJSON()).then(() => toast('Бандл скопирован')))),
    h('div', { class: 'hint' }, 'Распакуйте архив в plugins/ — плагин MoggersNpc подхватит NPC без рестарта: новые модели сам положит в BetterModel и перезагрузит его. Сразу применить: /npc reload, проверить: /npc check.'));
  render();
  loadLib();
  return el;
}
