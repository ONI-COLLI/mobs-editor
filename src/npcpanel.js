// Вкладка «NPC»: набор NPC для плагина MoggersNpc (репозиторий AlmazCode/Moggers, папка MoggersNpc).
// NPC — игрок со скином (по нику, PNG, из библиотеки или текущий) в позе: стоит, сидит на земле или на краю блока,
// лежит… (позы — src/npcposes.js). Можно взять и модель моба. Плюс простые диалоги-цепочки и размещения в мире.
// Экспорт — архив с раскладкой папки плагина: MoggersNpc/bundles/<набор>.json + MoggersNpc/models/<модель>.bbmodel.
// Плагин сам следит за этими папками: распакуйте архив в plugins/ — NPC появятся без рестарта,
// новые модели он скопирует в BetterModel и перезагрузит его.
import { app, store, bus } from './state.js';
import { h, toast, download, pickFile, readText, loadImage } from './util.js';
import { icon } from './icons.js';
import { libTree, libFile } from './libapi.js';
import { exportBB, safeName } from './bbmodel.js';
import { defaultAnimations, makeAnim, setKey } from './anim.js';
import { playerModel } from './model.js';
import { renderModel } from './render.js';
import { BASE_POSES, GESTURES, IDLE_GESTURES, withRoot, playerPoseAnims, looksLikePlayer } from './npcposes.js';
import { nodeEditor, dialoguePlayer, dialogueProblems, pickText } from './npcdialog.js';
import { PLUGIN_BUNDLE } from './npctemplates.js';
import { STORY_BUNDLE, STORY_PLACES } from './npcstory.js';

const KEY = 'npc.bundle';
const ID_RE = /^[a-z0-9_]+$/;
// Эмоции реплик — как у плагина (NpcEmotions.java): портрет, жест и частицы над головой (src/particles.js, EMOTES)
const EMOTIONS = ['neutral', 'happy', 'laugh', 'angry', 'sad', 'surprised', 'thinking', 'scared', 'tired', 'shy', 'love'];
const EMOTION_TITLES = { neutral: 'спокоен', happy: 'рад — зелёные искры', laugh: 'смеётся — ноты', angry: 'злится — тучки', sad: 'грустит — капли', surprised: 'удивлён — крит', thinking: 'думает — руны', scared: 'испуган — брызги', tired: 'устал — пепел', shy: 'смущён — лепестки', love: 'влюблён — сердечки' };
// Анимации моделей NPC плагина (npc_*.bbmodel): позы-циклы и жесты
const POSES = ['idle', 'talk', 'wave', 'point', 'think', 'nod', 'shake', 'surprised', 'angry', 'sad', 'laugh', 'bow', 'shrug', 'sit', 'cross',
  'happy', 'scared', 'tired', 'shy', 'kneel', 'crouch', 'hands_behind', 'dance', 'doze',
  'cheer', 'facepalm', 'clap', 'salute', 'beckon', 'look_around', 'stretch', 'love', 'sigh', 'jump'];
const isUrl = (s) => /^https?:\/\/[^\s/]+\/?\S*$/i.test(String(s || '').trim());
/** Скин только по ссылке (картинку браузер скачать не смог) — его скачивает сам плагин, модель — игрок BetterModel. */
const urlOnly = (v) => !!(v && typeof v === 'object' && v.url && !v.skin);
const GESTURE_NAMES = GESTURES.map((g) => g.id);
const SKIN_URL = (nick) => `https://mc-heads.net/skin/${encodeURIComponent(nick)}`;   // отдаёт PNG скина с CORS
/** Скин «тонкий» (Alex), если у правой руки пуст столбец 54-55 — так делает и сам Minecraft при загрузке. */
async function isSlim(dataURL) {
  const img = await loadImage(dataURL), c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  return img.height >= 64 && g.getImageData(54, 20, 1, 1).data[3] === 0;
}
const VOICES = ['bit', 'hat', 'xylophone', 'bass', 'harp', 'pling', 'bell', 'chime', 'flute', 'guitar', 'iron_xylophone', 'cow_bell', 'didgeridoo', 'banjo', 'basedrum', 'snare'].map((s) => 'minecraft:block.note_block.' + s);
// Диалоги из встроенных шаблонов плагина (npc/defaults/bundles/templates.json) — на них можно ссылаться, не описывая
// всё, что встроено в плагин: шаблоны (templates.json) и сюжетные NPC (story.json)
const BUILTIN = { characters: { ...PLUGIN_BUNDLE.characters, ...STORY_BUNDLE.characters }, dialogues: { ...PLUGIN_BUNDLE.dialogues, ...STORY_BUNDLE.dialogues } };
const PLUGIN_DIALOGUES = Object.keys(BUILTIN.dialogues);
const PLUGIN_CHARACTERS = Object.keys(BUILTIN.characters);
const TEMPLATE_DIALOGUES = Object.keys(PLUGIN_BUNDLE.dialogues);
// Скины людей по теме Бездны (скалк, чумные доктора и аптекари, археологи древних городов) — работы авторов SkinsMC.
// Картинки в репозиторий не копируются: редактор и плагин берут их по ссылке (у хранилища открыт CORS).
const SKIN_HOST = 'https://skinsmc.s3.us-east-2.amazonaws.com/';
const SKIN_CATALOG = [
  ['Исследователь скалка', 396301, '84f3292c7b1b4ac8890d25c84cc9d356'],
  ['Заражённый медик', 954050, 'e1721_4493ac4e798ca844a23de8f57fa9c6038ebe0e66.png'],
  ['Скалковый культист', 867162, '97bcae1023da477b8bba93a5036d5877'],
  ['Чумной доктор', 555483, 'c27e7d2047aa44879635e0b14cee3f1d'],
  ['Доктор в белой маске', 842596, '02e9dafe9a4a489683f76ede0f09e4e2'],
  ['Доктор в капюшоне', 754310, '0a72790b06f74bda9b0b5eb99e91c6cc'],
  ['Болотный лекарь', 622196, 'ad67910044254c06bda95e4bd8a94149'],
  ['Аптекарь с сумкой', 700451, '409f15dd6ef44380ad9a36c2e6332dd3'],
  ['Археолог с фонарём', 238376, '66f4794fd7184e319644d065abe48416'],
  ['Археолог в шляпе', 307689, '02f929badad34fd194ecb30fead10fb0'],
  ['Археолог с сумкой', 742805, '6aeaedb223eb4a619467fa7741f68332'],
  ['Кочевница', 945178, '62300_2020_10_03_archeologist-15409824.png'],
  ['Маска-череп', 686200, '8df283373ff24f3ab62c1e8d93fbced6'],
].map(([name, page, file]) => ({ name, page: 'https://skinsmc.org/skin/' + page, url: SKIN_HOST + file }));
/** Вид спереди скина 64×64 (голова, тело, руки, ноги со вторым слоем) — для каталога. */
const fronts = new Map();
function skinFront(url) {
  const img = h('img', { class: 'npc-skin-front', alt: '' });
  if (fronts.has(url)) { img.src = fronts.get(url); return img; }
  const src = new Image(); src.crossOrigin = 'anonymous';
  src.onload = () => {
    const c = document.createElement('canvas'); c.width = 16; c.height = 32; const g = c.getContext('2d');
    const part = (sx, sy, w, hh, dx, dy) => g.drawImage(src, sx, sy, w, hh, dx, dy, w, hh);
    [[8, 8, 8, 8, 4, 0], [20, 20, 8, 12, 4, 8], [44, 20, 4, 12, 0, 8], [36, 52, 4, 12, 12, 8], [4, 20, 4, 12, 4, 20], [20, 52, 4, 12, 8, 20],
      [40, 8, 8, 8, 4, 0], [20, 36, 8, 12, 4, 8], [44, 36, 4, 12, 0, 8], [52, 52, 4, 12, 12, 8], [4, 36, 4, 12, 4, 20], [4, 52, 4, 12, 8, 20]].forEach((a) => part(...a));
    fronts.set(url, c.toDataURL()); img.src = fronts.get(url);
  };
  src.src = url;
  return img;
}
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
  if (o.kind === 'skin' && looksLikePlayer(doc.children)) {   // игрок: общая кость root и все позы с жестами
    doc.children = withRoot(doc.children);
    doc.animations = playerPoseAnims(doc.children);
    return exportBB(doc);
  }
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

/** Диалоги и персонажи набора с теми же id, что у встроенного набора плагина. */
const overrides = (B) => [...Object.keys(B.dialogues).filter((d) => PLUGIN_DIALOGUES.includes(d)), ...Object.keys(B.characters).filter((c) => PLUGIN_CHARACTERS.includes(c))];
/** Плагин читает bundles/ по имени файла, поздние перекрывают ранние: набор с заменами должен идти после templates.json. */
const bundleFile = (B) => (overrides(B).length && B.name <= 'templates' ? 'zz_' + B.name : B.name) + '.json';

/* ---------- проверка набора (те же правила, что у плагина, плюс модели) ---------- */
function problems(B) {
  const out = [], chars = B.characters, dlg = B.dialogues;
  const knownDialogue = (d) => d in dlg || PLUGIN_DIALOGUES.includes(d);
  for (const [id, c] of Object.entries(chars)) {
    if (!ID_RE.test(id)) out.push(`Персонаж «${id}»: id только из a-z, 0-9 и _`);
    if (urlOnly(B.sources[id])) { if (c.dialogue && !knownDialogue(c.dialogue)) out.push(`Персонаж «${id}»: нет диалога «${c.dialogue}»`); continue; }
    if (!c.model) out.push(`Персонаж «${id}»: не задан id модели BetterModel`);
    else if (!ID_RE.test(c.model)) out.push(`Персонаж «${id}»: id модели «${c.model}» — только a-z, 0-9 и _`);
    if (B.sources[id] && typeof B.sources[id] === 'object' && !B.sources[id].skin) out.push(`Персонаж «${id}»: не загружен скин — введите ник, ссылку или выберите PNG`);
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
      if (!['npc', 'player', 'narrator'].includes(sp) && !(sp in chars) && !PLUGIN_CHARACTERS.includes(sp)) out.push(`Диалог «${id}», ${nid}: неизвестный говорящий «${sp}»`);
      if ((n.choices || []).length > 4) out.push(`Диалог «${id}», ${nid}: больше 4 ответов не помещается в окно`);
    }
    out.push(...dialogueProblems(id, d));
  }
  const over = overrides(B);
  if (over.length) out.push(`Заменяет встроенное в плагин: ${over.join(', ')} — файл набора будет ${bundleFile(B)}, чтобы плагин читал его после templates.json`);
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
  const nodeMode = new Set();   // диалоги, открытые в редакторе узлов (цепочка → ветки)
  const save = () => { store.set(KEY, B); store.set(KEY + '.sel', sel); };
  const changed = (full = false) => { save(); bus.emit('npc:changed'); if (full) render(); else { renderList(); renderWarn(); } };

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
    prepared.clear(); shots.clear();
    render();
  }
  const libInfo = (path) => lib.find((f) => f.path === path);
  const srcOf = (cid) => B.sources[cid];
  const isPlayerSrc = (cid) => { const v = srcOf(cid); return (v && typeof v === 'object') || v === 'current-skin' || (typeof v === 'string' && (libInfo(v) || {}).kind === 'skin'); };
  // скин по ссылке — в data URL, иначе холст «испорчен» чужой картинкой и пиксели не прочитать
  const skinData = async (u) => {
    if (!/^https?:/i.test(u)) return u;
    const b = await (await fetch(u)).blob();
    return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  };
  async function sourceProject(v) {
    if (v && typeof v === 'object') return v.skin ? { kind: 'skin', W: 64, H: 64, tex: await skinData(v.skin), children: playerModel(!!v.slim), animations: [] } : null;
    if (v === 'current') return app.docs.mob.toJSON();
    if (v === 'current-skin') return app.docs.skin.toJSON();
    return v ? libFile(v) : null;
  }
  // превью поз: модель со скином и всеми анимациями готовится один раз на источник
  const prepared = new Map(), shots = new Map();
  const srcKey = (v) => (v && typeof v === 'object' ? `skin:${(v.skin || '').length}:${(v.skin || '').slice(-48)}:${!!v.slim}` : String(v));
  function prepare(v) {
    const k = srcKey(v);
    if (!prepared.has(k)) prepared.set(k, (async () => {
      const o = await sourceProject(v); if (!o) return null;
      const c = document.createElement('canvas'); c.width = o.W; c.height = o.H;
      const g = c.getContext('2d', { willReadFrequently: true });
      if (o.tex) g.drawImage(await loadImage(o.tex), 0, 0);
      let children = JSON.parse(JSON.stringify(o.children || [])), anims = o.animations || [];
      if (o.kind === 'skin' && looksLikePlayer(children)) { children = withRoot(children); anims = playerPoseAnims(children); }
      return { doc: { children, W: o.W, H: o.H, img: g.getImageData(0, 0, o.W, o.H) }, anims };
    })());
    return prepared.get(k);
  }
  /** Картинка персонажа в позе; img заполняется, когда модель готова. */
  function shot(cid, pose, size = 72, time = 0.6) {
    const img = h('img', { class: 'npc-shot', alt: '' }), v = srcOf(cid);
    if (!v || (typeof v === 'object' && !v.skin)) return img;
    const key = srcKey(v) + '|' + pose + '|' + size;
    if (shots.has(key)) { img.src = shots.get(key); return img; }
    prepare(v).then((p) => {
      if (!p) return;
      const anim = p.anims.find((a) => a.name === pose) || null;
      const r = renderModel(p.doc, { view: 'iso', size, anim, time });
      const c = document.createElement('canvas'); c.width = r.width; c.height = r.height;
      c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height), 0, 0);
      shots.set(key, c.toDataURL()); img.src = shots.get(key);
    }).catch(() => {});
    return img;
  }
  const animsOf = (cid) => { const s = B.sources[cid]; if (isPlayerSrc(cid)) return BASE_POSES.map((p) => p.id); if (typeof s === 'object') return []; if (s === 'current') return (app.docs.mob.animations || []).map((a) => a.name); const f = s && libInfo(s); return f ? f.anims.map((a) => a.name) : []; };

  /* ---------- список ---------- */
  function renderList() {
    const item = (kind, id, sub, ico, thumb) => h('div', { class: 'npc-item' + (sel && sel.kind === kind && sel.id === id ? ' active' : ''), onclick: () => { sel = { kind, id }; save(); render(); } },
      thumb ? (typeof thumb === 'string' ? h('img', { src: thumb, alt: '' }) : thumb) : icon(ico, 16), h('div', null, h('b', null, id), h('small', null, sub)));
    const charThumb = (id) => (isPlayerSrc(id) ? shot(id, 'idle', 48) : (libInfo(srcOf(id)) || {}).thumb);
    const poseTitle = (p) => (BASE_POSES.find((x) => x.id === (p || 'idle')) || { title: p }).title;
    const head = (title, add, addTitle) => h('div', { class: 'npc-head' }, h('span', null, title), h('button', { class: 'btn', title: addTitle, onclick: add }, icon('plus', 13)));
    listEl.replaceChildren(
      head('Персонажи', addCharacter, 'Новый персонаж (модель + имя + голос)'),
      ...Object.entries(B.characters).map(([id, c]) => item('character', id, pick(c.name) + ' · ' + (c.model || 'без модели'), 'mob', charThumb(id))),
      head('NPC в мире', addNpc, 'Поставить персонажа в мир'),
      ...Object.entries(B.npcs).map(([id, n]) => item('npc', id, `${n.character || '—'} · ${poseTitle(n.pose).toLowerCase()} · ${n.world || '?'} ${(n.location || []).slice(0, 3).map((v) => Math.round(v)).join(' ')}`, 'skin', n.character && isPlayerSrc(n.character) ? shot(n.character, n.pose || 'idle', 48) : null)),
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

  /** Скин 64×32 (старый формат) → 64×64: левая рука и нога — отражённые правые, как делает сам Minecraft. */
  async function normalizeSkin(dataURL) {
    const img = await loadImage(dataURL);
    if (img.width === 64 && img.height === 64) return dataURL;
    const c = document.createElement('canvas'); c.width = 64; c.height = 64;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 64, 32, 0, 0, 64, 32);
    // каждая грань конечности отражается по горизонтали; бока меняются местами
    const part = (sx, sy, dx, dy) => {
      const faces = [[4, 0, 4, 4], [8, 0, 4, 4], [0, 4, 4, 12], [4, 4, 4, 12], [8, 4, 4, 12], [12, 4, 4, 12]];
      const to = [[4, 0], [8, 0], [8, 4], [4, 4], [0, 4], [12, 4]];
      faces.forEach(([x, y, w, hh], i) => { g.save(); g.translate(dx + to[i][0] + w, dy + to[i][1]); g.scale(-1, 1); g.drawImage(img, sx + x, sy + y, w, hh, 0, 0, w, hh); g.restore(); });
    };
    part(0, 16, 16, 48);    // нога
    part(40, 16, 32, 48);   // рука
    // «Notch hack» игры: у старых скинов слой шапки бывает залит сплошным цветом — тогда он считается пустым
    const hat = g.getImageData(32, 0, 32, 16).data;
    let opaque = true; for (let i = 3; i < hat.length; i += 4) if (hat[i] < 128) { opaque = false; break; }
    if (opaque) g.clearRect(32, 0, 32, 16);
    return c.toDataURL('image/png');
  }
  async function setSkin(id, dataURL0, nick, url) {
    const dataURL = await normalizeSkin(dataURL0);
    const slim = await isSlim(dataURL).catch(() => false);
    B.sources[id] = { skin: dataURL, slim, ...(nick ? { nick } : {}), ...(url ? { url } : {}) };
    const c = B.characters[id];
    if (nick && (!c.name || pick(c.name) === 'Новый NPC')) c.name = { ru: nick };
    const nid = nick && /^npc(_\d+)?$/.test(id) ? toId(nick) : null;   // новый персонаж получает id по нику
    if (nid && !(nid in B.characters)) { if (c.model === 'npc_' + id) c.model = 'npc_' + nid; return renameId('character', id, nid); }
    changed(true);
  }
  async function skinByNick(id, nick) {
    nick = nick.trim(); if (!nick) return;
    try {
      const res = await fetch(SKIN_URL(nick)); if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
      await setSkin(id, url, nick); toast('Скин загружен: ' + nick);
    } catch (e) { toast('Не удалось скачать скин «' + nick + '» (' + e.message + ')'); }
  }
  async function skinByUrl(id, url) {
    url = url.trim(); if (!url) return;
    if (!isUrl(url)) return toast('Нужна ссылка http(s)://… на PNG скина');
    try {
      const res = await fetch(url); if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
      const img = await loadImage(data);
      if (img.width !== 64 || (img.height !== 64 && img.height !== 32)) return toast(`По ссылке картинка ${img.width}×${img.height}, а нужен скин 64×64`);
      await setSkin(id, data, null, url); toast('Скин загружен по ссылке');
    } catch (e) {
      // сайт не отдаёт картинку в браузер (CORS) — плагин скачает её сам на сервере
      const old = B.sources[id];
      B.sources[id] = { skin: null, url, slim: !!(old && old.slim) };
      changed(true);
      toast('Браузеру сайт картинку не отдал (' + e.message + '). Ссылка сохранена: скин скачает сам плагин на сервере.');
    }
  }
  async function skinFromFile(id) {
    const f = await pickFile('image/png'); if (!f) return;
    const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
    const img = await loadImage(url);
    if (img.width !== 64 || (img.height !== 64 && img.height !== 32)) return toast(`Нужен скин 64×64, а это ${img.width}×${img.height}`);
    await setSkin(id, url);
  }

  function characterForm(id) {
    const c = B.characters[id];
    c.name = typeof c.name === 'object' ? c.name : { ru: c.name || id };
    c.voice ||= {}; c.interaction ||= {}; c.model ||= 'npc_' + id;
    const src = srcOf(id), player = isPlayerSrc(id), anims = animsOf(id), info = typeof src === 'string' ? libInfo(src) : null;
    const kind = src && typeof src === 'object' ? 'skin' : src || '';
    const skins = lib.filter((f) => f.kind === 'skin'), mobs = lib.filter((f) => f.kind !== 'skin');
    const options = [['skin', 'Скин игрока — по нику, ссылке или PNG'], ['current-skin', 'Текущий скин в редакторе'], ...skins.map((f) => [f.path, 'Скин: ' + f.path.replace(/\.skin\.json$/, '')]),
      ['current', 'Текущий моб в редакторе (' + app.docs.mob.name + ')'], ...mobs.map((f) => [f.path, 'Моб: ' + f.path.replace(/\.mob\.json$/, '')]), ['', '— модель уже на сервере —']];
    if (typeof src === 'string' && src && !src.startsWith('current') && !info) options.push([src, src + ' (не найден)']);
    const choose = (v) => {
      if (v === 'skin') B.sources[id] = src && typeof src === 'object' ? src : { skin: null, slim: false };
      else if (v) B.sources[id] = v; else delete B.sources[id];
      changed(true);
    };
    const nickInp = h('input', { type: 'text', placeholder: 'ник в Minecraft', value: (src && src.nick) || '', onkeydown: (e) => { if (e.key === 'Enter') skinByNick(id, nickInp.value); } });
    const urlInp = h('input', { type: 'text', placeholder: 'https://…/skin.png', value: (src && src.url) || '', onkeydown: (e) => { if (e.key === 'Enter') skinByUrl(id, urlInp.value); } });
    const skinRows = kind === 'skin' ? [
      row('Ник', nickInp, h('button', { class: 'btn', title: 'Скачать скин игрока (mc-heads.net)', onclick: () => skinByNick(id, nickInp.value) }, icon('refresh', 13), 'Скин'),
        h('button', { class: 'btn', title: 'Свой PNG 64×64', onclick: () => skinFromFile(id) }, icon('image', 13), 'PNG')),
      row('Ссылка', urlInp, h('button', { class: 'btn', title: 'Скин по ссылке на PNG 64×64 (как /npc skin <id> <url> в игре)', onclick: () => skinByUrl(id, urlInp.value) }, icon('refresh', 13), 'Взять')),
      h('details', { class: 'npc-catalog', open: !src.skin && !src.url },
        h('summary', null, 'Скины людей по теме Бездны'),
        h('div', { class: 'npc-skins' }, SKIN_CATALOG.map((k) => h('button', { class: 'npc-pose' + (src.url === k.url ? ' active' : ''), title: k.name + ' — ' + k.page, onclick: async () => {
          const c = B.characters[id]; if (!c.name || pick(c.name) === 'Новый NPC') c.name = { ru: k.name };
          await skinByUrl(id, k.url);
        } }, skinFront(k.url), h('span', null, k.name)))),
        h('div', { class: 'hint' }, 'Скины авторов SkinsMC, берутся по ссылке. Страница скина — в подсказке кнопки.')),
      urlOnly(src) ? h('div', { class: 'hint' }, 'Скин по ссылке скачает плагин на сервере: NPC будет обычной моделью игрока BetterModel, без поз из этого редактора. Чтобы были позы — ссылка, которая открывается в браузере, или PNG.') : null,
      urlOnly(src) ? h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!src.slim, onchange: (e) => { src.slim = e.target.checked; changed(); } }), 'Тонкие руки (Alex)') :
        src.skin ? h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: !!src.slim, onchange: (e) => { src.slim = e.target.checked; changed(true); } }), 'Тонкие руки (Alex)') : h('div', { class: 'hint' }, 'Введите ник и нажмите «Скин», вставьте ссылку на PNG или загрузите файл.'),
    ] : [];
    const look = player ? h('div', { class: 'npc-looks' }, ...['idle', 'sit', 'sit_block', 'lie'].map((p) => shot(id, p, 88)))
      : info && info.thumb ? h('img', { class: 'npc-thumb', src: info.thumb, alt: '' }) : null;
    return [
      h('div', { class: 'npc-title' }, icon('npc', 15), ' Персонаж'),
      idRow('character', id),
      row('Имя (рус.)', txt(c.name, 'ru', () => changed())),
      row('Имя (англ.)', txt(c.name, 'en', () => changed())),
      row('Цвет имени', h('input', { type: 'color', value: c.color || '#ffffff', onchange: (e) => { c.color = e.target.value; changed(); } })),
      row('Внешность', sel_(kind, options, choose)),
      ...skinRows,
      look,
      h('div', { class: 'hint' }, player ? 'Игрок со скином: при выгрузке в модель попадут позы (стоит, сидит на земле, на краю блока, на ступеньке, присел, на коленях, лежит, спит, руки скрещены / за спиной) и жесты. Позу выбирают у NPC в мире.'
        : info ? `Модель моба, анимации: ${anims.join(', ') || 'нет (добавятся idle и talk)'}.` : src === 'current' ? 'Берётся моб с вкладки «Моб» в момент выгрузки.' : 'Модель не выбрана: в архив не попадёт, на сервере должна быть plugins/BetterModel/models/' + (c.model || '…') + '.bbmodel.'),
      row('ID модели', txt(c, 'model', () => changed(), { title: 'Имя модели в BetterModel: models/<id>.bbmodel. Только a-z, 0-9 и _' })),
      row('Масштаб', nmb(c, 'scale', 1, 0.05)),
      player ? null : row('Поза покоя', h('input', { type: 'text', list: 'npc-poses', value: c['idle-pose'] || 'idle', onchange: (e) => { c['idle-pose'] = e.target.value.trim() || 'idle'; changed(); } })),
      player ? null : row('Поза речи', h('input', { type: 'text', list: 'npc-poses', value: c['talk-pose'] || 'talk', onchange: (e) => { c['talk-pose'] = e.target.value.trim() || 'talk'; changed(); } })),
      player ? null : datalist('npc-poses', [...new Set([...anims, ...POSES])]),
      h('div', { class: 'wrap' }, chk(c, 'look-at-players', true, 'Поворачивается к игрокам (кроме сидящих и лежащих)'), chk(c, 'nameplate', true, 'Табличка с именем')),
      row('Хитбокс', nmb(c.interaction, 'width', 0.9, 0.1), h('span', { class: 'hint' }, '×'), nmb(c.interaction, 'height', 2, 0.1)),
      row('Диалог', sel_(c.dialogue || '', dialogueOptions('— молчит —'), (v) => { if (v) c.dialogue = v; else delete c.dialogue; changed(); })),
      ...idleRows(c, anims, player),
      h('div', { class: 'npc-title' }, icon('sound', 15), ' Голос (звук на букву)'),
      row('Звук', h('input', { type: 'text', list: 'npc-voices', value: c.voice.sound || VOICES[0], onchange: (e) => { c.voice.sound = e.target.value.trim() || VOICES[0]; changed(); } }), datalist('npc-voices', VOICES)),
      row('Высота', nmb(c.voice, 'pitch', 1.2, 0.05), h('span', { class: 'hint' }, '±'), nmb(c.voice, 'variance', 0.06, 0.01)),
      row('Каждые N букв', nmb(c.voice, 'every', 2, 1), h('span', { class: 'hint' }, 'громк.'), nmb(c.voice, 'volume', 0.55, 0.05)),
      h('div', { class: 'wrap' }, h('button', { class: 'btn primary', onclick: () => { addNpc(id); } }, icon('plus', 13), 'Поставить в мир')),
    ];
  }

  /** Сам по себе: фразы над головой и позы покоя, пока с NPC никто не говорит (idle-lines, idle-poses в плагине). */
  function idleRows(c, anims, player) {
    const lines = (c['idle-lines'] || []);
    const area = h('textarea', { rows: 4, placeholder: 'По фразе на строку. Те же теги, что в диалогах: {name}, {c:gold}…{/c}, {p}, {shake}', value: lines.map((t) => pickText(t)).join('\n'),
      onchange: (e) => {
        const next = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean);
        // фраза, которая не поменялась, сохраняет свой перевод (en)
        const out = next.map((ru) => lines.find((t) => typeof t === 'object' && t.ru === ru) || ru);
        if (out.length) c['idle-lines'] = out; else delete c['idle-lines'];
        changed();
      } });
    const have = new Set(c['idle-poses'] || []);
    const offer = player || !anims.length ? IDLE_GESTURES : [...new Set([...IDLE_GESTURES.filter((g) => anims.includes(g)), ...anims.filter((a) => !/^(idle|talk|walk|death|spawn)$/.test(a))])];
    const title = (g) => (GESTURES.find((x) => x.id === g) || {}).title || g;
    return [
      h('div', { class: 'npc-title' }, icon('npc', 15), ' Сам по себе'),
      h('div', { class: 'hint' }, 'Пока с NPC никто не говорит, а игрок рядом, он время от времени говорит одну из фраз над головой (вместо таблички с именем) или делает позу покоя. Посмотреть — доиграйте его диалог до конца в 3D-виде.'),
      row('Фразы', area),
      h('div', { class: 'npc-poses npc-idle' }, offer.map((g) => h('button', { class: 'btn' + (have.has(g) ? ' primary' : ''), title: player || GESTURES.some((x) => x.id === g) ? 'Жест ' + g : 'Анимация модели ' + g,
        onclick: () => { if (have.has(g)) have.delete(g); else have.add(g); if (have.size) c['idle-poses'] = [...have]; else delete c['idle-poses']; changed(true); } }, title(g)))),
      row('Раз в', nmb(c, 'idle-every', 14, 1), h('span', { class: 'hint' }, 'с, если игрок ближе'), nmb(c, 'idle-radius', 8, 1), h('span', { class: 'hint' }, 'бл.')),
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
      ...(n.character && isPlayerSrc(n.character) && !urlOnly(B.sources[n.character]) ? [
        h('div', { class: 'npc-title' }, icon('skin', 15), ' Поза'),
        h('div', { class: 'npc-poses' }, BASE_POSES.map((p) => h('button', { class: 'npc-pose' + ((n.pose || 'idle') === p.id ? ' active' : ''), title: p.hint, onclick: () => { if (p.id === 'idle') delete n.pose; else n.pose = p.id; changed(true); } },
          shot(n.character, p.id, 76), h('span', null, p.title)))),
        h('div', { class: 'hint' }, (BASE_POSES.find((p) => p.id === (n.pose || 'idle')) || {}).hint + ' В позе NPC говорит и жестикулирует, не вставая, и не разворачивается к игрокам.'),
      ] : [row('Поза', h('input', { type: 'text', list: 'npc-poses2', value: n.pose || '', placeholder: 'как у персонажа', onchange: (e) => { n.pose = e.target.value.trim(); if (!n.pose) delete n.pose; changed(); } }), datalist('npc-poses2', [...new Set([...animsOf(n.character), ...POSES])]))]),
      h('div', { class: 'hint' }, `То же в игре: встаньте на место и /npc spawn ${n.character || '<персонаж>'} ${id} -${n.pose ? ' ' + n.pose : ''}; сменить позу: /npc base ${id} <поза>.`),
    ];
  }

  /** Кто говорит реплику: имя, цвет и модель для проигрывателя. npc — персонаж, у которого этот диалог. */
  function who(dialogueId, speaker) {
    if (speaker === 'player') return { name: 'Вы', color: '#ffffff', model: undefined };
    if (speaker === 'narrator') return { name: '', color: '#aaaaaa', model: undefined };
    let cid = speaker;
    if (speaker === 'npc') {
      cid = Object.keys(B.characters).find((c) => B.characters[c].dialogue === dialogueId)
        || Object.values(B.npcs).find((n) => n.dialogue === dialogueId)?.character
        || PLUGIN_CHARACTERS.find((c) => BUILTIN.characters[c].dialogue === dialogueId)
        || Object.keys(B.characters)[0];
    }
    const c = B.characters[cid] || BUILTIN.characters[cid];
    if (!c) return { name: 'NPC', color: '#ffffff', model: null };
    let src = B.sources[cid];
    if (!src && c.skin) src = { skin: c.skin, slim: !!c.slim };   // персонаж плагина в скине игрока по ссылке
    if (!src) { const t = TEMPLATES.find((x) => x.id === cid); if (t && lib.some((f) => f.path === t.file)) src = t.file; }
    const idle = { lines: (c['idle-lines'] || []).map((t) => pickText(t)), poses: c['idle-poses'] || [], every: c['idle-every'] || 14 };
    return { name: pick(c.name) || cid, color: c.color || '#ffffff', model: src && !(typeof src === 'object' && !src.skin) ? prepare(src) : null, idle };
  }

  // дерево «Проекты» и 3D-сцена разговора берут диалоги и говорящих отсюда
  app.dialogues = {
    list: () => [...Object.keys(B.dialogues).map((id) => ({ id, d: B.dialogues[id], plugin: PLUGIN_DIALOGUES.includes(id) })),
      ...PLUGIN_DIALOGUES.filter((id) => !(id in B.dialogues)).map((id) => ({ id, d: BUILTIN.dialogues[id], plugin: true, builtIn: true }))],
    who,
  };

  function dialogueForm(id) {
    const d = B.dialogues[id], lines = nodeMode.has(id) ? null : chain(d);
    const player = dialoguePlayer({ d, who: (sp) => who(id, sp) });
    const owner = Object.keys(B.characters).find((c) => B.characters[c].dialogue === id);
    const head = [h('div', { class: 'npc-title' }, icon('film', 15), ' Диалог'), idRow('dialogue', id),
      PLUGIN_DIALOGUES.includes(id) ? h('div', { class: 'hint' }, 'Диалог встроен в плагин. Изменённый, он заменит встроенный, когда архив распакуют на сервер.') : null,
      player.el,
      owner || PLUGIN_DIALOGUES.includes(id) ? null : h('div', { class: 'hint' }, 'Чтобы в проигрывателе был NPC, выберите этот диалог у персонажа.')];
    queueMicrotask(() => player.start());
    const speakers = [['npc', 'NPC'], ['player', 'Игрок'], ['narrator', 'Рассказчик'], ...[...new Set([...Object.keys(B.characters), ...PLUGIN_CHARACTERS])].map((c) => [c, c])];
    const emotions = EMOTIONS.map((e) => [e, e + ' — ' + EMOTION_TITLES[e]]);
    const poses = datalist('npc-poses', [...new Set([...GESTURE_NAMES, ...POSES])]);
    if (!lines) {
      return [...head, poses, ...nodeEditor({ d, id, sel_, datalist, emotions, speakers, commit: (full) => changed(full), play: (nid) => player.start(nid) })];
    }
    const set = (next) => { Object.assign(d, fromChain(next)); changed(true); };
    const lineEl = (n, i) => h('div', { class: 'npc-line' },
      h('div', { class: 'row' },
        sel_(n.speaker || 'npc', speakers, (v) => { n.speaker = v; set(lines); }, { title: 'Кто говорит' }),
        sel_(n.emotion || 'neutral', emotions, (v) => { n.emotion = v; set(lines); }, { title: 'Эмоция: портрет, жест и частицы над головой, пока NPC говорит' }),
        h('input', { type: 'text', list: 'npc-poses', value: n.pose || '', placeholder: 'поза', title: 'Жест NPC на этой реплике', onchange: (e) => { n.pose = e.target.value.trim(); if (!n.pose) delete n.pose; set(lines); } }),
        h('button', { class: 'btn', title: 'Проиграть с этой реплики', onclick: () => player.start('l' + (i + 1)) }, icon('play', 12)),
        h('button', { class: 'btn', title: 'Выше', disabled: i === 0, onclick: () => { const a = [...lines]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set(a); } }, icon('up', 12)),
        h('button', { class: 'btn', title: 'Удалить реплику', onclick: () => set(lines.filter((_, j) => j !== i)) }, icon('trash', 12))),
      h('textarea', { rows: 2, value: pick(n.text), placeholder: 'Текст. Теги: {name} — имя игрока, {p} — пауза, {c:gold}цвет{/c}, {shake}дрожь{/shake}', onchange: (e) => { n.text = { ...(typeof n.text === 'object' ? n.text : {}), ru: e.target.value }; set(lines); } }));
    return [...head,
      h('div', { class: 'hint' }, 'Реплики идут по порядку. Пробел или клик — дальше, Shift — сразу вся страница.'),
      poses,
      ...lines.map(lineEl),
      h('div', { class: 'wrap' },
        h('button', { class: 'btn', onclick: () => set([...lines, { speaker: 'npc', emotion: 'neutral', text: { ru: '' } }]) }, icon('plus', 13), 'Реплика'),
        h('button', { class: 'btn', title: 'Ответы игрока, условия и действия — редактор реплик-узлов', onclick: () => { nodeMode.add(id); render(); } }, icon('sliders', 13), 'Ветки и условия'))];
  }


  function renderForm() {
    let kids;
    if (sel && sel.kind === 'character' && B.characters[sel.id]) kids = characterForm(sel.id);
    else if (sel && sel.kind === 'npc' && B.npcs[sel.id]) kids = npcForm(sel.id);
    else if (sel && sel.kind === 'dialogue' && B.dialogues[sel.id]) kids = dialogueForm(sel.id);
    else kids = [h('div', { class: 'hint' }, 'NPC — игрок со скином в позе. Нажмите + у «Персонажи», введите ник (или загрузите PNG), затем «Поставить в мир» и выберите позу: стоит, сидит на земле или на краю блока, лежит…')];
    formEl.replaceChildren(...kids.filter(Boolean));
  }
  function render() { nameInp.value = B.name; renderList(); renderForm(); renderWarn(); }

  /* ---------- добавление ---------- */
  function addCharacter() {
    const id = uniq('npc', B.characters);
    B.characters[id] = { name: { ru: 'Новый NPC' }, color: '#ffffff', model: 'npc_' + id, voice: { sound: VOICES[0], pitch: 1.2, variance: 0.06, every: 2, volume: 0.55 }, interaction: { width: 0.9, height: 2 } };
    B.sources[id] = { skin: null, slim: false };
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
      const pc = PLUGIN_BUNDLE.characters[t.id];
      if (pc && pc.skin) {   // в плагине шаблоны — люди в скинах по ссылке
        B.characters[t.id] = JSON.parse(JSON.stringify({ ...pc, dialogue: t.id + '_demo' }));
        B.sources[t.id] = { skin: pc.skin, slim: !!pc.slim }; n++; continue;
      }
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
    for (const [id, c] of Object.entries(B.characters)) {
      const src = B.sources[id];
      if (urlOnly(src)) { const { model, ...rest } = c; out.characters[id] = { ...rest, skin: src.url, ...(src.slim ? { slim: true } : {}) }; }
      else out.characters[id] = c;
    }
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
      if (isUrl(c.skin)) { B.sources[id] = { skin: null, url: c.skin, slim: !!c.slim }; delete c.skin; delete c.slim; if (!c.model) c.model = 'npc_' + id; continue; }
      const t = TEMPLATES.find((x) => 'npc_' + x.id === c.model && lib.some((f2) => f2.path === x.file));
      if (t) B.sources[id] = t.file;
    }
    sel = null; changed(true); toast('Набор загружен');
  }
  function addPluginDialogues() {
    const taken = TEMPLATE_DIALOGUES.filter((d) => d in B.dialogues);
    if (taken.length && !confirm(`В наборе уже есть ${taken.join(', ')}. Заменить их текстами из плагина?`)) return;
    for (const [id, d] of Object.entries(PLUGIN_BUNDLE.dialogues)) B.dialogues[id] = JSON.parse(JSON.stringify(d));
    sel = { kind: 'dialogue', id: TEMPLATE_DIALOGUES[0] }; changed(true);
    toast(`Диалоги плагина: ${TEMPLATE_DIALOGUES.join(', ')}. Правки заменят встроенные, когда архив распакуют на сервер`);
  }
  /** Сюжетные NPC плагина (story.json): персонажи со скинами, диалоги, фразы и позы покоя — в набор, чтобы править и ставить. */
  function addStory() {
    const ids = Object.keys(STORY_BUNDLE.characters), taken = ids.filter((c) => c in B.characters);
    if (taken.length && !confirm(`В наборе уже есть ${taken.join(', ')}. Заменить их сюжетными из плагина?`)) return;
    for (const [id, c] of Object.entries(STORY_BUNDLE.characters)) {
      const { skin, slim, ...rest } = JSON.parse(JSON.stringify(c));
      B.characters[id] = { ...rest, model: 'npc_' + id };
      B.sources[id] = { skin, slim: !!slim };
    }
    for (const [id, d] of Object.entries(STORY_BUNDLE.dialogues)) B.dialogues[id] = JSON.parse(JSON.stringify(d));
    sel = { kind: 'character', id: ids[0] }; changed(true);
    toast('Сюжетные NPC: ' + ids.map((id) => `${pick(STORY_BUNDLE.characters[id].name)} — ${STORY_PLACES[id]}`).join('; '));
  }
  function newBundle() { if (!confirm('Начать новый набор NPC? Текущий будет очищен (скачайте его, если нужен).')) return; B = empty(); sel = null; changed(true); }

  async function exportZip() {
    const files = [[`MoggersNpc/bundles/${bundleFile(B)}`, bundleJSON()]], made = new Set(), skipped = [];
    try {
      for (const [id, c] of Object.entries(B.characters)) {
        const src = B.sources[id];
        if (!src || (typeof src === 'object' && !src.skin) || !c.model || made.has(c.model)) continue;
        const o = await sourceProject(src);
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
      btn([icon('library', 13), 'Мобы-шаблоны'], 'Добавить четырёх NPC-мобов из library/NPC (Алхимик, Ловец, Вызыватель, Резонатор)', addTemplates),
      btn([icon('film', 13), 'Диалоги плагина'], 'Загрузить диалоги, встроенные в плагин (alchemist_demo, trapper_demo, evoker_demo, resonator_demo): реплики, эмоции, позы, ответы и условия', addPluginDialogues),
      btn([icon('npc', 13), 'Сюжетные NPC'], 'Шесть NPC по сюжету Бездны: картограф Веста, старатель Хорст (шахта), Нелла (кладбище хранителей), писец Орвин (поселение) и два секретных — Отшельник тишины и Эхо мастера Тарена. Со скинами, диалогами, фразами и позами покоя', addStory),
      btn(icon('refresh', 13), 'Перечитать библиотеку', loadLib)),
    h('div', { class: 'npc-grid' }, listEl, formEl),
    warnEl,
    h('div', { class: 'wrap' },
      btn([icon('export', 14), 'Архив для сервера'], 'ZIP: MoggersNpc/bundles/<набор>.json + MoggersNpc/models/*.bbmodel', exportZip, 'primary'),
      btn('Бандл .json', 'Только bundles/<набор>.json', () => download(bundleFile(B), bundleJSON(), 'application/json')),
      btn([icon('copy', 13), 'JSON'], 'Скопировать бандл', () => navigator.clipboard.writeText(bundleJSON()).then(() => toast('Бандл скопирован')))),
    h('div', { class: 'hint' }, 'Распакуйте архив в plugins/ — плагин MoggersNpc подхватит NPC без рестарта: новые модели сам положит в BetterModel и перезагрузит его. Сразу применить: /npc reload, проверить: /npc check.'));
  render();
  loadLib();
  return el;
}
