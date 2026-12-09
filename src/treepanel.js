// Вкладка «Проекты» в боковой панели: дерево библиотеки. Каждая модель раскрывается как папка —
// внутри сама модель и все её анимации; любую можно посмотреть кликом или проиграть все подряд.
import { app, bus, store } from './state.js';
import { h, toast } from './util.js';
import { icon } from './icons.js';
import { libTree, libFile, isStatic, libState } from './libapi.js';

const base = (name) => name.replace(/\.(mob|skin)\.json$|\.json$/i, '');
const LOOP = { loop: 'цикл', once: 'один раз', hold: 'замирает' };

/** Отпечаток документа: по нему видно, менялась ли модель с момента открытия из библиотеки. */
export function docHash(doc) { const t = JSON.stringify(doc.toJSON()); let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + '.' + t.length; }

/** host: { open(obj): Promise } */
export function projectTreePanel(host) {
  const list = h('div', { class: 'tree ptree' }), note = h('div', { class: 'hint' });
  const el = h('div', { class: 'pad' },
    h('div', { class: 'row' }, h('div', { class: 'sect', style: { margin: 0, flex: 1 } }, 'Библиотека проекта'),
      h('button', { class: 'btn', title: 'Обновить список', onclick: () => refresh() }, icon('refresh', 13))),
    list, note);
  let data = null, sig = '', playToken = 0, playingAll = null;
  const closed = new Set(store.get('tree.closed', [])), openFiles = new Set(store.get('tree.files', []));
  const persist = () => { store.set('tree.closed', [...closed]); store.set('tree.files', [...openFiles]); };
  const current = () => store.get('lib.open.' + app.tab, null);
  const loaded = () => store.get('tree.mtime', {});

  const fetchTree = () => libTree();
  async function refresh(quiet) {
    try { data = await fetchTree(); } catch {
      if (!quiet) { list.replaceChildren(); note.textContent = 'Библиотека пока недоступна.'; }
      return;
    }
    const s = JSON.stringify(data, (k, v) => (k === 'thumb' ? (v ? v.length : 0) : v)) + '|' + current() + '|' + app.tab + '|' + app.docs.mob.animId + '|' + playingAll + '|' + (loaded()[current()] || '');
    if (await syncOpen()) return refresh(quiet);
    if (quiet && s === sig) return;
    sig = s; render();
  }
  /* ----- открытая из библиотеки модель следует за библиотекой, пока её не правили ----- */
  const hashOf = (kind) => docHash(app.docs[kind]);
  const findFile = (node, path) => node.files.find((f) => f.path === path) || node.folders.map((n) => findFile(n, path)).find(Boolean) || null;
  let ready = false, syncing = false;
  /** Если файл в библиотеке новее того, что открыт в этом браузере, а пользователь ничего не менял — перечитываем его сами. */
  async function syncOpen() {
    if (!ready || syncing || !data || libState.opening) return false;
    const kind = app.tab, path = store.get('lib.open.' + kind, null), f = path && findFile(data, path);
    if (!f || f.kind === 'broken' || loaded()[path] === f.mtime) return false;
    const was = store.get('lib.hash.' + kind, null);
    if (was && was !== hashOf(kind)) return false; // есть свои правки — не трогаем, покажем жёлтую кнопку «перечитать»
    syncing = true;
    try { const anim = app.docs.mob.anim?.name, on = app.anim.on; if (await ensureOpen(f, true)) { if (kind === 'mob' && on && anim) setAnim(anim, app.anim.playing); toast('Обновлено из библиотеки: ' + base(f.name)); return true; } } finally { syncing = false; }
    return false;
  }

  /** Открывает файл в редакторе (если он ещё не открыт или изменился на диске). Прежняя работа уходит в «Правка → Вернуть заменённую работу». */
  async function ensureOpen(f, force) {
    const kind = f.kind === 'skin' ? 'skin' : 'mob';
    if (!force && store.get('lib.open.' + kind, null) === f.path && loaded()[f.path] === f.mtime) { if (app.tab !== kind) await host.setTab(kind); return true; }
    const o = await libFile(f.path);
    if (!o) { toast('Файл не найден: ' + f.path); return false; }
    if (syncing && libState.opening) return false; // пока перечитывали, пользователь открыл другой файл по ссылке
    store.set('backup.' + kind, app.docs[kind].toJSON());
    await host.open(o);
    store.set('lib.open.' + kind, f.path); store.set('tree.mtime', { ...loaded(), [f.path]: f.mtime });
    store.set('lib.hash.' + kind, hashOf(kind)); // отпечаток «как открыли»: по нему видно, правил ли пользователь модель
    return true;
  }
  const stopAll = () => { playToken++; playingAll = null; };
  const talking = { view3d: null, preview: null };
  /** Разговор: в 3D-виде или в окне «Предпросмотр» (вкладка «Моб», там же, где анимации). */
  async function talk(dialogueId, target = 'view3d') {
    stopAll();
    if (talking[target] !== dialogueId && app.tab !== 'mob') await host.setTab('mob');
    bus.emit('dialogue:play', { id: dialogueId, target });
  }
  bus.on('dialogue:state', ({ target, id }) => { talking[target] = id; render(); });
  bus.on('npc:changed', () => render());
  function setAnim(name, play = true) {
    const doc = app.docs.mob, a = name ? doc.animations.find((x) => x.name === name) : null;
    doc.animId = a ? a.id : doc.animId; app.anim.time = 0; app.anim.on = !!a; app.anim.playing = !!a && play;
    bus.emit('anim');
  }
  async function showModel(f) { stopAll(); if (!(await ensureOpen(f))) return; if (f.kind !== 'skin') { app.anim.on = false; app.anim.playing = false; app.anim.time = 0; bus.emit('anim'); } refresh(); }
  async function showAnim(f, name) { stopAll(); if (!(await ensureOpen(f))) return; setAnim(name); refresh(); }
  /** Проигрывает все анимации по очереди: циклические — два круга, остальные — один раз с короткой паузой. */
  async function playAll(f) {
    if (playingAll === f.path) { stopAll(); app.anim.playing = false; bus.emit('anim'); return refresh(); }
    stopAll(); if (!(await ensureOpen(f))) return;
    const token = ++playToken; playingAll = f.path; refresh();
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (;;) {
      for (const a of f.anims) {
        if (token !== playToken) return;
        setAnim(a.name); sig = ''; refresh(true);
        await sleep(Math.min(6000, Math.max(900, a.length * 1000 * (a.loop === 'loop' ? 2 : 1) + (a.loop === 'loop' ? 0 : 500))));
      }
      if (token !== playToken || !f.anims.length) return;
    }
  }

  function render() {
    const rows = [], cur = current(), doc = app.docs.mob;
    const row = (depth, cls, kids, onclick, title) => { const r = h('div', { class: 'node ' + cls, style: { paddingLeft: 6 + depth * 14 + 'px' }, title, onclick }, kids); rows.push(r); return r; };
    const folder = (node, depth) => {
      const isClosed = closed.has(node.path);
      row(depth, 'pt-folder', [h('span', { class: 'ic chev' + (isClosed ? ' closed' : '') }, icon('chevron', 12)), icon('folder', 14), h('b', null, node.name), h('span', { class: 'tag' }, String(node.files.length + node.folders.length))],
        () => { isClosed ? closed.delete(node.path) : closed.add(node.path); persist(); render(); });
      if (isClosed) return;
      node.folders.forEach((n) => folder(n, depth + 1));
      node.files.forEach((f) => file(f, depth + 1));
      if (!node.files.length && !node.folders.length) row(depth + 1, 'pt-empty', [h('span', { class: 'hint' }, 'пусто')]);
    };
    const file = (f, depth) => {
      const isOpen = openFiles.has(f.path) || cur === f.path, isCur = cur === f.path && (f.kind === 'skin' ? 'skin' : 'mob') === app.tab;
      const stale = isCur && loaded()[f.path] && loaded()[f.path] !== f.mtime;
      const thumb = f.thumb ? h('img', { class: 'pt-thumb', src: f.thumb, alt: '' }) : h('span', { class: 'pt-thumb' }, icon(f.kind === 'skin' ? 'skin' : f.kind === 'broken' ? 'warn' : 'mob', 16));
      row(depth, 'pt-file' + (isCur ? ' cur' : ''), [h('span', { class: 'ic chev' + (isOpen ? '' : ' closed') }, icon('chevron', 12)), thumb, h('b', null, base(f.name)),
        stale ? h('button', { class: 'pt-act warn', title: 'Файл изменился на диске (например, его правил другой агент). Нажмите, чтобы перечитать.', onclick: (ev) => { ev.stopPropagation(); ensureOpen(f, true).then(() => refresh()); } }, icon('refresh', 12)) : null,
        f.anims.length ? h('button', { class: 'pt-act' + (playingAll === f.path ? ' on' : ''), title: playingAll === f.path ? 'Остановить показ' : 'Показать все анимации подряд', onclick: (ev) => { ev.stopPropagation(); openFiles.add(f.path); persist(); playAll(f); } }, icon(playingAll === f.path ? 'stop' : 'play', 11), 'все') : null],
        () => { if (isOpen && cur !== f.path) openFiles.delete(f.path); else openFiles.add(f.path); persist(); render(); }, f.path);
      if (!isOpen) return;
      if (f.kind === 'broken') return void row(depth + 1, 'pt-empty', [h('span', { class: 'hint' }, 'файл повреждён')]);
      const restPose = isCur && (f.kind === 'skin' || !app.anim.on);
      row(depth + 1, 'pt-leaf' + (restPose ? ' sel' : ''), [h('span', { class: 'ic' }, icon(f.kind === 'skin' ? 'skin' : 'cube', 13)), f.kind === 'skin' ? 'Скин' : 'Модель',
        h('span', { class: 'tag' }, f.kind === 'skin' ? `${f.texture?.[0]}×${f.texture?.[1]}` : `${f.cubes} эл. · ${f.bones} кост.`)], () => showModel(f), 'Открыть модель в исходной позе');
      if (f.kind === 'skin') return;
      for (const a of f.anims) {
        const on = isCur && app.anim.on && doc.anim && doc.anim.name === a.name;
        row(depth + 1, 'pt-leaf' + (on ? ' sel' : ''), [h('span', { class: 'ic' }, icon(on && app.anim.playing ? 'pause' : 'play', 11)), a.name, h('span', { class: 'tag' }, `${a.length} с · ${LOOP[a.loop] || a.loop}`)],
          () => { if (on && app.anim.playing) { stopAll(); app.anim.playing = false; bus.emit('anim'); refresh(); } else showAnim(f, a.name); }, 'Посмотреть анимацию');
      }
      if (!f.anims.length) row(depth + 1, 'pt-empty', [h('span', { class: 'hint' }, 'анимаций пока нет')]);
    };
    // диалоги NPC: ▶ — разговор прямо в 3D-виде, все говорящие со своими моделями и анимациями
    const dl = app.dialogues ? app.dialogues.list() : [];
    if (dl.length) {
      const key = '#dialogues', isClosed = closed.has(key);
      row(0, 'pt-folder', [h('span', { class: 'ic chev' + (isClosed ? ' closed' : '') }, icon('chevron', 12)), icon('npc', 14), h('b', null, 'Диалоги NPC'), h('span', { class: 'tag' }, String(dl.length))],
        () => { isClosed ? closed.delete(key) : closed.add(key); persist(); render(); });
      if (!isClosed) for (const x of dl) {
        const on = talking.view3d === x.id, onPv = talking.preview === x.id, n = Object.keys(x.d.nodes || {}).length;
        row(1, 'pt-file pt-dialogue' + (on || onPv ? ' cur' : ''), [h('span', { class: 'pt-thumb' }, icon('npc', 16)), h('b', null, x.id), h('span', { class: 'tag' }, `${n} реплик${x.builtIn ? ' · плагин' : ''}`),
          h('button', { class: 'pt-act' + (onPv ? ' on' : ''), title: onPv ? 'Закончить разговор в предпросмотре' : 'Поговорить в окне «Предпросмотр»', onclick: (ev) => { ev.stopPropagation(); talk(x.id, 'preview'); } }, icon(onPv ? 'stop' : 'eye', 11)),
          h('button', { class: 'pt-act' + (on ? ' on' : ''), title: on ? 'Закончить разговор' : 'Поговорить: NPC в 3D-виде, листать реплики стрелками', onclick: (ev) => { ev.stopPropagation(); talk(x.id); } }, icon(on ? 'stop' : 'play', 11), on ? 'стоп' : 'плей')],
          () => talk(x.id), 'Разговор в 3D-виде');
      }
    }
    if (!data) { list.replaceChildren(...rows); return; }
    data.folders.forEach((n) => folder(n, 0)); data.files.forEach((f) => file(f, 0));
    list.replaceChildren(...rows);
    note.textContent = rows.length ? 'Клик по модели раскрывает её: внутри сама модель и анимации. Клик по анимации открывает моба и проигрывает её в 3D-виде и в предпросмотре.' : (isStatic() ? 'В опубликованной библиотеке пока ничего нет.' : 'Библиотека пуста. Сохраните работу на вкладке «Библиотека» внизу.');
  }

  bus.on('tab', () => { ready = true; refresh(); }); // первое событие tab приходит, когда сохранённые документы уже загружены
  bus.on('anim', () => { sig = ''; if (data) render(); });
  bus.on('dock', () => refresh(true));
  setInterval(() => { if (el.offsetParent && !isStatic()) refresh(true); }, 4000); // подхватываем правки второго агента на диске
  refresh();
  return el;
}
