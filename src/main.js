// Точка входа: вкладки, меню, окна, горячие клавиши, файлы.
import { app, bus, store, setTool, isPaintTool } from './state.js';
import { Doc, newSkin, loadMob } from './doc.js';
import { WindowManager } from './windows.js';
import { createView3D } from './view3d.js';
import { createView2D } from './view2d.js';
import { createPreview } from './preview.js';
import { toolBar, toolOptions, brushPanel, colorPanel, palettePanel, outlinerPanel, propsPanel, libraryPanel, exportPanel, adjustPanel } from './panels.js';
import { animPanel } from './animpanel.js';
import { scriptPanel } from './scriptpanel.js';
import { pixGrabPanel } from './pixgrab.js';
import { libraryFilesPanel, keepInLibrary } from './librarypanel.js';
import { soundPanel } from './soundpanel.js';
import { npcPanel } from './npcpanel.js';
import { structurePanel } from './structpanel.js';
import { modelToolsPanel } from './modeltools.js';
import { dock, stack } from './dock.js';
import { projectTreePanel, docHash } from './treepanel.js';
import { libFile, libState } from './libapi.js';
import { icon } from './icons.js';
import { createAPI } from './api.js';
import { exportBB, importBB, safeName } from './bbmodel.js';
import { h, download, pickFile, readText, readDataURL, loadImage, toast } from './util.js';
import { npcPage } from './pages/npcpage.js';
import { dungeonPage } from './pages/dungeonpage.js';
import { mobPage } from './pages/mobpage.js';

const TABS = [['skin', 'Скин игрока'], ['mob', 'Моб']];
const BOTH = ['skin', 'mob'];

/* ---------- документы ---------- */
app.docs.skin = new Doc('skin');
app.docs.mob = new Doc('mob');

/* ---------- действия с файлами ---------- */
const actions = {
  async newDoc() {
    const doc = app.doc, kind = doc.kind;
    if (!confirm(kind === 'skin' ? 'Начать новый скин? Текущий сохранится в библиотеку.' : 'Начать новую модель? Текущая сохранится в библиотеку.')) return;
    let kept = null;
    try { kept = await keepInLibrary(doc, editor.renderPNG({ view: 'iso', size: 96 })); }
    catch (e) { if (!confirm('Не удалось сохранить текущую работу в библиотеку (' + e.message + '). Всё равно начать новую? Вернуть прежнюю можно через Ctrl+Z.')) return; }
    doc.checkpoint({ model: true, tex: true });
    if (kind === 'skin') newSkin(doc, doc.slim); else loadMob(doc, null);
    store.set('lib.open.' + kind, null); store.set('lib.hash.' + kind, null);   // новая работа не привязана к старому файлу
    bus.emit('tab'); bus.emit('texdone', doc); bus.emit('library');
    toast(kept ? 'Прежняя работа сохранена в библиотеку: ' + kept : 'Новая модель');
  },
  async openPNG() {
    const file = await pickFile('image/png,image/*'); if (!file) return;
    try {
      const img = await loadImage(await readDataURL(file)), doc = app.doc;
      doc.checkpoint({ model: true, tex: true });
      if (app.tab === 'skin') {
        doc.setImage(img, [64, 64]);
        if (img.width === 64 && img.height === 32) { // старый формат 64×32: переносим руку и ногу в новые слоты
          doc.ctx.clearRect(0, 0, 64, 64); doc.ctx.drawImage(img, 0, 0);
          doc.ctx.drawImage(img, 0, 16, 16, 16, 16, 48, 16, 16); doc.ctx.drawImage(img, 40, 16, 16, 16, 32, 48, 16, 16);
          doc.img = doc.ctx.getImageData(0, 0, 64, 64);
          toast('Скин старого формата 64×32 преобразован в 64×64');
        } else if (img.width !== 64 || img.height !== 64) toast(`Изображение ${img.width}×${img.height} приведено к 64×64`);
      } else {
        if (img.width !== doc.W || img.height !== doc.H) toast(`Изображение ${img.width}×${img.height} приведено к размеру развёртки ${doc.W}×${doc.H}`);
        doc.setImage(img, [doc.W, doc.H]);
      }
      doc.flush(); bus.emit('doc', doc); bus.emit('texdone', doc);
    } catch (e) { toast(e.message); }
  },
  savePNG() { const doc = app.doc; doc.canvas.toBlob((b) => download(safeName(doc.name) + '.png', b), 'image/png'); },
  clearTex() { const doc = app.doc; doc.checkpoint({ tex: true }); doc.img.data.fill(0); doc.flush(); bus.emit('texdone', doc); },
  async importBB() {
    const file = await pickFile('.bbmodel,application/json'); if (!file) return;
    try {
      const data = importBB(await readText(file)), doc = app.docs.mob;
      if (!data.tex) { // нет встроенной текстуры — оставляем пустую
        data.tex = null;
      }
      const type = doc.mobType;
      await doc.load({ ...data, mobType: type });
      bus.emit('tab'); bus.emit('texdone', doc);
      toast(`Импортировано: ${doc.cubes().length} куб(ов), анимаций: ${doc.animations.length}` + (data.skipped ? `, пропущено неподдерживаемых элементов: ${data.skipped}` : ''));
    } catch (e) { toast('Ошибка импорта: ' + e.message); }
  },
  exportBB() { const d = app.docs.mob; download(safeName(d.name) + '.bbmodel', exportBB(d), 'application/json'); },
  saveProject() { const d = app.doc; download(`${safeName(d.name)}.${d.kind}.json`, JSON.stringify(d.toJSON()), 'application/json'); },
  async openProject() {
    const file = await pickFile('.json,application/json'); if (!file) return;
    try {
      await openProjectObject(JSON.parse(await readText(file)));
    } catch (e) { toast('Не удалось открыть проект: ' + e.message); }
  },
  undo() { app.doc.undo(); bus.emit('undo'); },
  redo() { app.doc.redo(); bus.emit('undo'); },
};

/** Открывает объект проекта (из файла или из библиотеки) на нужной вкладке. */
async function openProjectObject(o) {
  if (!o || !o.children || !o.W) throw new Error('это не проект редактора');
  const tab = o.kind === 'mob' ? 'mob' : 'skin';
  await app.docs[tab].load(o);
  if (tab !== app.tab) setTab(tab); else bus.emit('tab');
  bus.emit('texdone', app.docs[tab]);
}

/* ---------- окна ---------- */
const wm = new WindowManager(document.getElementById('workspace'));
const view3d = createView3D(), view2d = createView2D(), preview = createPreview();
const anim = animPanel();
// API для скриптов и ИИ-агентов (см. CLAUDE.md): работает с документом активной вкладки
const editor = createAPI({
  doc: () => app.doc,
  changed(doc, what) {
    if (what.has('anim')) app.anim.on = !!doc.anim;
    bus.emit('doc', doc); bus.emit('texdone', doc);
  },
});
/** Картинка модели как data URL — чтобы агент в браузере мог посмотреть результат. */
editor.renderPNG = (opts) => { const r = editor.render(opts), c = document.createElement('canvas'); c.width = r.width; c.height = r.height; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height), 0, 0); return c.toDataURL('image/png'); };
editor.setTab = (tab) => setTab(tab === 'mob' ? 'mob' : 'skin');
window.editor = editor;
/* Шесть окон вместо пятнадцати: полоса инструментов, три вида и две панели с вкладками. */
const propsEl = propsPanel(), mtools = modelToolsPanel();
bus.on('tab', () => { propsEl.style.display = app.tab === 'mob' ? '' : 'none'; });
const side = dock('side', [
  { id: 'projects', title: 'Проекты', icon: 'folder', tabs: BOTH, el: projectTreePanel({ open: openProjectObject, setTab: (t) => setTab(t) }) },
  { id: 'color', title: 'Цвет', icon: 'palette', tabs: BOTH, el: stack(colorPanel(), palettePanel()) },
  { id: 'brush', title: 'Кисть', icon: 'brush', tabs: BOTH, el: stack(brushPanel(), toolOptions()) },
  { id: 'model', title: 'Модель', icon: 'layers', tabs: BOTH, el: stack(outlinerPanel(), propsEl, mtools.el) },
  { id: 'adjust', title: 'Коррекция', icon: 'sliders', tabs: BOTH, el: adjustPanel() },
]);
const bottom = dock('bottom', [
  { id: 'anim', title: 'Анимации', icon: 'film', tabs: ['mob'], nopad: true, el: anim.el },
  { id: 'files', title: 'Библиотека', icon: 'library', tabs: BOTH, el: libraryFilesPanel({ open: openProjectObject, thumb: () => editor.renderPNG({ view: 'iso', size: 96 }) }) },
  { id: 'mobs', title: 'Стандартные мобы', icon: 'mob', tabs: ['mob'], el: libraryPanel(actions) },
  { id: 'export', title: 'Экспорт', icon: 'export', tabs: ['mob'], el: exportPanel() },
  { id: 'sounds', title: 'Звуки', icon: 'sound', tabs: ['mob'], el: soundPanel() },
  { id: 'npc', title: 'NPC', icon: 'npc', tabs: BOTH, el: npcPanel() },
  { id: 'structures', title: 'Структуры', icon: 'tower', tabs: BOTH, nopad: true, el: structurePanel() },
  { id: 'script', title: 'Скрипт', icon: 'code', tabs: BOTH, el: scriptPanel(editor) },
  { id: 'pixgrab', title: 'Пиксели с фото', icon: 'grid', tabs: BOTH, nopad: true, el: pixGrabPanel() },
]);
const showIn = (d, winId, tabId) => { d.show(tabId); wm.show(winId); };
const TB = 46;
const RW = (W) => Math.round(Math.min(330, Math.max(250, W * 0.23)));
const CW = (W) => Math.max(320, W - TB - RW(W));
const TH = (H, t) => H * (t === 'mob' ? 0.62 : 0.7);
const REG = [
  { id: 'tools', title: 'Инструменты', tabs: BOTH, bare: true, nopad: true, minW: TB, minH: 120, el: toolBar(actions), rect: (W, H) => [0, 0, TB, H] },
  { id: 'view3d', title: '3D-вид', tabs: BOTH, nopad: true, el: view3d.el, rect: (W, H, t) => [TB, 0, CW(W) * 0.6, TH(H, t)] },
  { id: 'view2d', title: 'Текстура', tabs: BOTH, nopad: true, el: view2d.el, rect: (W, H, t) => [TB + CW(W) * 0.6, 0, CW(W) * 0.4, TH(H, t) * 0.56] },
  { id: 'preview', title: 'Предпросмотр', tabs: BOTH, nopad: true, el: preview.el, rect: (W, H, t) => [TB + CW(W) * 0.6, TH(H, t) * 0.56, CW(W) * 0.4, TH(H, t) * 0.44] },
  { id: 'bottom', title: 'Анимации и файлы', tabs: BOTH, nopad: true, el: bottom.el, rect: (W, H, t) => [TB, TH(H, t), CW(W), H - TH(H, t)] },
  { id: 'side', title: 'Проекты и рисование', tabs: BOTH, nopad: true, el: side.el, rect: (W, H) => [W - RW(W), 0, RW(W), H] },
];
REG.forEach((d) => wm.register(d));

document.getElementById('logo').prepend(icon('cube', 17));

/* ---------- вкладки ---------- */
const tabsEl = document.getElementById('tabs');
function setTab(tab) {
  app.tab = tab; store.set('tab', tab);
  if (tab === 'skin' && !isPaintTool()) app.tool = 'brush';
  tabsEl.replaceChildren(...TABS.map(([id, name]) => h('div', { class: 'tab' + (id === tab ? ' active' : ''), onclick: () => setTab(id) }, icon(id === 'skin' ? 'skin' : 'mob', 15), name)));
  wm.setTab(tab);
  bus.emit('tab'); bus.emit('tool'); status();
}

/* ---------- меню ---------- */
const menusEl = document.getElementById('menus');
const MENUS = {
  'Файл': () => [
    ['Новый', actions.newDoc],
    ['Открыть текстуру PNG…', actions.openPNG, 'Ctrl+O'],
    ['Сохранить текстуру PNG', actions.savePNG, 'Ctrl+S'],
    null,
    ...(app.tab === 'mob' ? [['Импорт .bbmodel…', actions.importBB], ['Экспорт .bbmodel (BetterModel)', actions.exportBB, 'Ctrl+E'], null] : []),
    ['Открыть проект…', actions.openProject],
    ['Сохранить проект', actions.saveProject],
  ],
  'Правка': () => [
    ['Отменить', actions.undo, 'Ctrl+Z'], ['Повторить', actions.redo, 'Ctrl+Y'], null,
    ['Цветокоррекция…', () => showIn(side, 'side', 'adjust')],
    ['Скрипт (API агента)…', () => showIn(bottom, 'bottom', 'script')],
    ['Библиотека…', () => showIn(bottom, 'bottom', 'files')],
    ['Очистить текстуру', actions.clearTex],
    ...(store.get('backup.' + app.tab, null) ? [['Вернуть заменённую работу', async () => { const b = store.get('backup.' + app.tab, null); store.set('backup.' + app.tab, app.doc.toJSON()); await openProjectObject(b); toast('Возвращена работа, которая была до открытия по ссылке'); }]] : []),
  ],
  'Окна': () => [
    ...wm.defsFor().map((d) => [d.title, () => wm.toggle(d.id), '', wm.isOpen(d.id), true]),
    null,
    ['Показать все окна', () => wm.defsFor().forEach((d) => wm.toggle(d.id, true))],
    ['Сбросить раскладку', () => wm.reset()],
  ],
};
let openMenu = null;
const closeMenus = () => { openMenu?.classList.remove('open'); openMenu = null; };
for (const name in MENUS) {
  const list = h('div', { class: 'menu-list' });
  const fill = () => list.replaceChildren(...MENUS[name]().map((it) => (it ? h('div', { class: 'menu-item', onclick: (ev) => { it[1](); if (it[4]) { ev.stopPropagation(); fill(); } else closeMenus(); } },
    h('span', { class: 'check' }, it[3] ? icon('check', 13) : null), it[0], it[2] ? h('span', { class: 'key' }, it[2]) : null) : h('div', { class: 'menu-sep' }))));
  const menu = h('div', { class: 'menu' }, h('button', { onclick: (ev) => { ev.stopPropagation(); const was = openMenu === menu; closeMenus(); if (!was) { fill(); menu.classList.add('open'); openMenu = menu; } },
    onpointerenter: () => { if (openMenu && openMenu !== menu) { closeMenus(); fill(); menu.classList.add('open'); openMenu = menu; } } }, name), list);
  menusEl.append(menu);
}
window.addEventListener('pointerdown', (ev) => { if (openMenu && !ev.target.closest('.menu')) closeMenus(); });

/* ---------- статус и автосохранение ---------- */
const statusEl = document.getElementById('status');
function status(extra) {
  const d = app.doc;
  statusEl.textContent = `${d.name} · текстура ${d.W}×${d.H} · отмена: ${d.undoStack.length}` + (extra ? ' · ' + extra : '');
}
const timers = {};
function autosave(doc) {
  clearTimeout(timers[doc.kind]);
  timers[doc.kind] = setTimeout(() => { store.set('doc.' + doc.kind, doc.toJSON()); if (doc === app.doc) status('сохранено'); }, 800);
  status();
}
bus.on('texdone', autosave);
bus.on('doc', autosave);

/* ---------- горячие клавиши ---------- */
const KEYS = { KeyB: 'brush', KeyE: 'eraser', KeyG: 'fill', KeyI: 'pick', KeyL: 'line', KeyR: 'rect' };
const MKEYS = { KeyV: 'move', KeyT: 'rotate', KeyS: 'scale' };
window.addEventListener('keydown', (ev) => {
  const t = ev.target;
  if (t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && !['range', 'checkbox'].includes(t.type))) return;
  const ctrl = ev.ctrlKey || ev.metaKey, doc = app.doc;
  const done = () => ev.preventDefault();
  if (ctrl) {
    if (ev.code === 'KeyZ') { ev.shiftKey ? actions.redo() : actions.undo(); return done(); }
    if (ev.code === 'KeyY') { actions.redo(); return done(); }
    if (ev.code === 'KeyS') { actions.savePNG(); return done(); }
    if (ev.code === 'KeyO') { actions.openPNG(); return done(); }
    if (ev.code === 'KeyE' && app.tab === 'mob') { actions.exportBB(); return done(); }
    if (ev.code === 'KeyD' && app.tab === 'mob') { doc.duplicateSelected(); return done(); }
    return;
  }
  if (ev.altKey) return;
  if (KEYS[ev.code]) return setTool(KEYS[ev.code]);
  if (app.tab === 'mob' && MKEYS[ev.code]) return setTool(MKEYS[ev.code]);
  if (ev.code === 'KeyM') { app.mirror = !app.mirror; bus.emit('opt'); toast('Зеркало по X: ' + (app.mirror ? 'вкл' : 'выкл')); return; }
  if (ev.code === 'KeyX') { const c = app.color; app.color = app.color2; app.color2 = c; bus.emit('color'); return; }
  if (ev.code === 'BracketLeft' || ev.code === 'BracketRight') { app.brush.size = Math.min(16, Math.max(1, app.brush.size + (ev.code === 'BracketLeft' ? -1 : 1))); bus.emit('brush'); return; }
  if ((ev.code === 'Delete' || ev.code === 'Backspace') && app.tab === 'mob' && doc.sel) { doc.removeSelected(); return done(); }
  const NUDGE = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowDown: [1, -1], ArrowUp: [1, 1], PageDown: [2, -1], PageUp: [2, 1] };
  if (NUDGE[ev.code] && app.tab === 'mob' && doc.sel) { mtools.move(...NUDGE[ev.code]); return done(); }
  if (ev.code === 'Space' && app.tab === 'mob') { anim.togglePlay(); return done(); }
  if (ev.code === 'Escape') { doc.selected = null; bus.emit('select'); }
});
window.addEventListener('beforeunload', () => { wm.save(); for (const k of BOTH) store.set('doc.' + k, app.docs[k].toJSON()); });

if (import.meta.env.DEV) window.__editor = { app, bus, exportBB, importBB }; // для отладки в консоли

/** Открывает файл библиотеки в редакторе; прежняя работа этого браузера — «Правка → Вернуть заменённую работу». */
async function openFromLibrary(want) {
    try {
      const o = await libFile(want);
      if (!o) throw new Error('файл не найден в библиотеке');
      const kind = o.kind === 'skin' ? 'skin' : 'mob';
      {
        store.set('backup.' + kind, app.docs[kind].toJSON()); // прежняя работа этого браузера — «Правка → Вернуть заменённую работу»
        await openProjectObject(o); store.set('lib.open.' + kind, want); store.set('lib.hash.' + kind, docHash(app.docs[kind])); store.set('lib.cwd', want.split('/').slice(0, -1).join('/'));
        showIn(bottom, 'bottom', 'files'); bus.emit('tab'); toast('Открыто из библиотеки: ' + want);
      }
    } catch (e) { toast('Не удалось открыть «' + want + '»: ' + e.message); }
}

/* ---------- разделы сайта: редактор, NPC, данжи, мобы (адрес — #npc/<id>, #dungeons/<id>, #mobs) ---------- */
const SECTIONS = [['editor', 'Редактор', 'edit'], ['npc', 'NPC', 'npc'], ['dungeons', 'Данжи', 'tower'], ['mobs', 'Мобы', 'mob']];
const sectionsEl = document.getElementById('sections'), pagesEl = document.getElementById('pages');
const pages = {};
const go = (id, sub) => { location.hash = id === 'editor' ? '' : sub ? `${id}/${encodeURIComponent(sub)}` : id; };
const MAKERS = {
  npc: () => npcPage({
    route: (cid) => go('npc', cid),
    talk: (id) => { go('editor'); setTab('mob'); bus.emit('dialogue:play', { id, target: 'view3d' }); },
  }),
  dungeons: () => dungeonPage({ route: (id) => go('dungeons', id), npc: (cid) => go('npc', cid) }),
  mobs: () => mobPage({ open: async (path) => { libState.opening = true; go('editor'); await openFromLibrary(path); libState.opening = false; bus.emit('tab'); } }),
};
function applySection() {
  const [id, sub] = location.hash.slice(1).split('/');
  const sec = MAKERS[id] ? id : 'editor';
  document.body.dataset.section = sec;
  sectionsEl.replaceChildren(...SECTIONS.map(([sid, name, ic]) => h('a', { class: 'section' + (sid === sec ? ' active' : ''), href: sid === 'editor' ? '#' : '#' + sid }, icon(ic, 14), name)));
  pagesEl.hidden = sec === 'editor';
  for (const k in pages) pages[k].el.hidden = k !== sec;
  if (sec === 'editor') { window.dispatchEvent(new Event('resize')); return; }
  if (!pages[sec]) { pages[sec] = MAKERS[sec](); pagesEl.append(pages[sec].el); }
  pages[sec].show(sub ? decodeURIComponent(sub) : undefined);
}
window.addEventListener('hashchange', applySection);

/* ---------- запуск ---------- */
(async () => {
  for (const kind of BOTH) {
    const saved = store.get('doc.' + kind, null), doc = app.docs[kind];
    try { if (saved && saved.children && saved.W) { await doc.load(saved); continue; } } catch { /* повреждённое сохранение — создаём заново */ }
    if (kind === 'skin') newSkin(doc, false); else loadMob(doc, 'zombie');
  }
  libState.opening = new URLSearchParams(location.search).has('open'); // до первого события tab: иначе автообновление перебьёт ссылку
  setTab(store.get('tab', 'skin') === 'mob' ? 'mob' : 'skin');
  // ссылка вида /?open=Мобы/Имя.mob.json открывает файл из библиотеки — так можно передать работу в любой браузер
  const want = new URLSearchParams(location.search).get('open');
  if (want) {
    history.replaceState(null, '', location.pathname); // чтобы обновление страницы не открывало файл заново поверх правок
    await openFromLibrary(want);
    libState.opening = false; bus.emit('tab');
  }
  applySection();
})();

