// Окно «Библиотека»: каталог папок со скинами и моделями. Файлы лежат на диске в папке library/ проекта
// (тот же формат, что «Сохранить проект»), поэтому с ними может работать и агент: node tools/agent.mjs library/…
import { app, bus, store } from './state.js';
import { h, toast, download, pickFile, readText } from './util.js';
import { icon } from './icons.js';
import { apiURL, isStatic, libTree } from './libapi.js';
import { deviceCall } from './devicelib.js';
import { docHash } from './treepanel.js';

const base = (name) => name.replace(/\.(mob|skin)\.json$|\.json$/i, '');
const cleanFile = (s) => s.trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').replace(/^\.+/, '').slice(0, 80);

// Нет сервера (опубликованный сайт, телефон без компьютера) — библиотека хранится в самом браузере устройства.
let device = null;
async function call(op, params = {}, opts = {}) {
  if (device) return deviceCall(op, params, opts);
  let res;
  try { res = await fetch(apiURL(op, params), { ...opts, headers: { 'x-mobs-editor': '1', ...(opts.headers || {}) } }); } catch { device = true; return deviceCall(op, params, opts); }
  if (device === null && !(res.headers.get('content-type') || '').includes('json')) { device = true; return deviceCall(op, params, opts); }
  device = false;
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { throw Object.assign(new Error('Библиотека недоступна'), { offline: true }); }
  if (!res.ok) throw Object.assign(new Error(data.error || 'Ошибка библиотеки'), { status: res.status });
  return data;
}

/** Записать файл проекта в библиотеку (на диск или в память браузера). Файл уже есть и overwrite не задан — ошибка со status 409. */
export const libPut = (path, o, overwrite = false) => call('file', { path, ...(overwrite ? { overwrite: 1 } : {}) }, { method: 'PUT', body: JSON.stringify(o) });

/**
 * Перед «Файл → Новый»: текущую модель — в библиотеку, чтобы не пропала. Открыта из библиотеки — перезаписывается
 * её файл (если есть несохранённые правки), иначе — новый файл в «Черновики» с датой. Возвращает путь или null.
 */
export async function keepInLibrary(doc, thumb) {
  let n = 0; doc.walk((x) => { if (x.type === 'cube') n++; }); if (!n) return null;   // пустую модель хранить незачем
  const kind = doc.kind, open = store.get('lib.open.' + kind, null), o = doc.toJSON(); o.thumb = thumb;
  if (open) {
    if (store.get('lib.hash.' + kind, null) !== docHash(doc)) await call('file', { path: open, overwrite: 1 }, { method: 'PUT', body: JSON.stringify(o) });
    return open;
  }
  const d = new Date(), p2 = (v) => String(v).padStart(2, '0');
  const path = `Черновики/${cleanFile(doc.name) || 'model'} ${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}-${p2(d.getMinutes())}-${p2(d.getSeconds())}.${kind}.json`;
  await call('file', { path }, { method: 'PUT', body: JSON.stringify(o) });
  return path;
}

/** host: { open(obj): Promise, thumb(): dataURL } */
export function libraryFilesPanel(host) {
  let cwd = store.get('lib.cwd', ''), data = null;
  const crumbs = h('div', { class: 'lib-crumbs' }), grid = h('div', { class: 'lib-grid' }), status = h('div', { class: 'hint' });
  const join = (...p) => p.filter(Boolean).join('/');
  const libPath = () => store.get('lib.open.' + app.tab, null);

  async function refresh() {
    try { data = await call('list', { path: cwd }); } catch (e) {
      if (e.status === 404 && cwd) { cwd = ''; return refresh(); }
      if (device) { data = null; crumbs.replaceChildren('Библиотека'); grid.replaceChildren(h('div', { class: 'hint' }, 'Память браузера недоступна: ' + e.message)); return; }
      data = null; crumbs.replaceChildren('Библиотека');
      grid.replaceChildren(h('div', { class: 'hint' }, e.offline ? (await libTree().then(() => isStatic(), () => false) ? 'На опубликованном сайте библиотека только для просмотра — она на вкладке «Проекты» справа. Свою работу сохраняйте через «Файл → Сохранить проект»; сохранение в библиотеку работает в локальной версии редактора.' : 'Библиотека работает, когда редактор запущен командой npm run dev: файлы хранятся в папке library рядом с редактором.') : e.message));
      return;
    }
    store.set('lib.cwd', cwd);
    const parts = cwd ? cwd.split('/') : [];
    crumbs.replaceChildren(cwd ? h('a', { title: 'На уровень выше', onclick: () => go(parts.slice(0, -1).join('/')) }, icon('up', 13), ' ') : '', h('a', { onclick: () => go('') }, icon('library', 13), device ? ' На этом устройстве' : ' Библиотека'), ...parts.flatMap((p, i) => [' / ', h('a', { onclick: () => go(parts.slice(0, i + 1).join('/')) }, p)]));
    const items = [];
    for (const f of data.folders) items.push(card('folder', f.name, f.count ? `${f.count} шт.` : 'пусто', () => go(join(cwd, f.name)), f.name, true));
    for (const f of data.files) items.push(card(f.thumb || (f.kind === 'skin' ? 'skin' : f.kind === 'broken' ? 'warn' : 'mob'), base(f.name), f.kind === 'skin' ? 'скин' : f.kind === 'broken' ? 'повреждён' : 'моб', () => openFile(f), f.name, false, f.kind));
    grid.replaceChildren(...(items.length ? items : [h('div', { class: 'hint' }, 'Папка пуста. Нажмите «Сохранить сюда», чтобы положить в неё текущий скин или моба.')]));
    const lp = libPath();
    status.textContent = device
      ? 'Хранится в памяти этого браузера на этом устройстве (без компьютера). Чтобы перенести на ПК или в другой браузер — «Скачать» у файла, на ПК положите его в library/.' + (lp ? ` Открыт: ${lp}` : '')
      : lp ? `Открыт из библиотеки: ${lp}` : `На диске: library/${cwd}`;
  }
  const go = (p) => { cwd = p; refresh(); };

  function card(pic0, name, sub, onclick, realName, isFolder, kind) {
    const pic = pic0.startsWith('data:') ? h('img', { src: pic0, alt: '' }) : h('div', { class: 'lib-ico' }, icon(pic0, 36));
    const tools = realName ? h('div', { class: 'lib-tools' },
      isFolder ? null : h('button', { title: 'Скачать файл', onclick: (ev) => { ev.stopPropagation(); downloadFile(realName); } }, icon('export', 12)),
      h('button', { title: 'Переименовать', onclick: (ev) => { ev.stopPropagation(); rename(realName, isFolder); } }, icon('edit', 12)),
      h('button', { title: 'Удалить (в корзину library/.trash)', onclick: (ev) => { ev.stopPropagation(); remove(realName, isFolder); } }, icon('trash', 12))) : null;
    return h('div', { class: 'lib-item' + (kind ? ' ' + kind : ''), title: realName || name, onclick }, pic, h('div', { class: 'lib-name' }, name), h('small', null, sub), tools);
  }
  const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message); } };

  const openFile = guard(async (f) => {
    if (f.kind === 'broken') return toast('Файл повреждён и не читается');
    const o = await call('file', { path: join(cwd, f.name) });
    if (!confirm(`Открыть «${base(f.name)}»? Текущий ${o.kind === 'skin' ? 'скин' : 'моб'} в редакторе будет заменён (он останется в библиотеке, только если вы его сохранили).`)) return;
    await host.open(o);
    store.set('lib.open.' + (o.kind === 'skin' ? 'skin' : 'mob'), join(cwd, f.name));
    store.set('lib.hash.' + (o.kind === 'skin' ? 'skin' : 'mob'), docHash(app.docs[o.kind === 'skin' ? 'skin' : 'mob']));
    toast(`Открыто: ${base(f.name)}`); refresh();
  });
  const write = async (path, overwrite) => {
    const o = app.doc.toJSON(); o.thumb = host.thumb();
    await call('file', { path, ...(overwrite ? { overwrite: 1 } : {}) }, { method: 'PUT', body: JSON.stringify(o) });
    store.set('lib.open.' + app.tab, path);
    const seen = store.get('tree.mtime', {}); delete seen[path]; store.set('tree.mtime', seen); // свой же файл не считаем «изменённым на диске»
    bus.emit('dock');
  };
  const saveAs = guard(async () => {
    const doc = app.doc, n = prompt(`Имя для ${doc.kind === 'skin' ? 'скина' : 'моба'} в папке «${cwd || 'Библиотека'}»`, base((libPath() || '').split('/').pop() || '') || doc.name);
    if (!n || !cleanFile(n)) return;
    const path = join(cwd, `${cleanFile(n)}.${doc.kind}.json`);
    try { await write(path, false); } catch (e) {
      if (e.status !== 409 || !confirm(`«${cleanFile(n)}» уже есть в этой папке. Перезаписать?`)) { if (e.status !== 409) throw e; return; }
      await write(path, true);
    }
    toast('Сохранено в библиотеку'); refresh();
  });
  const save = guard(async () => {
    const lp = libPath(); if (!lp) return saveAs();
    if (!confirm(`Перезаписать «${lp}» текущим ${app.tab === 'skin' ? 'скином' : 'мобом'}?`)) return;
    await write(lp, true); toast('Сохранено: ' + lp); refresh();
  });
  const downloadFile = guard(async (name) => { const o = await call('file', { path: join(cwd, name) }); download(name, JSON.stringify(o), 'application/json'); });
  const importFile = guard(async () => {
    const f = await pickFile('.json,application/json'); if (!f) return;
    const o = JSON.parse(await readText(f)); if (!o || !o.children || !o.W) throw new Error('Это не проект редактора');
    const name = cleanFile(f.name).replace(/\.json$/i, '').replace(/\.(mob|skin)$/i, '') || o.name || 'model';
    const path = join(cwd, `${name}.${o.kind === 'skin' ? 'skin' : 'mob'}.json`);
    try { await call('file', { path }, { method: 'PUT', body: JSON.stringify(o) }); } catch (e) { if (e.status !== 409 || !confirm(`«${name}» уже есть в этой папке. Заменить?`)) { if (e.status !== 409) throw e; return; } await call('file', { path, overwrite: 1 }, { method: 'PUT', body: JSON.stringify(o) }); }
    toast('Добавлено в библиотеку: ' + name); refresh();
  });
  const mkdir = guard(async () => { const n = prompt('Имя новой папки', 'Новая папка'); if (!n || !cleanFile(n)) return; await call('mkdir', { path: join(cwd, cleanFile(n)) }, { method: 'POST' }); refresh(); });
  const rename = guard(async (name, isFolder) => {
    const ext = isFolder ? '' : (name.match(/\.(mob|skin)\.json$|\.json$/i) || [''])[0];
    const n = prompt('Новое имя', isFolder ? name : base(name)); if (!n || !cleanFile(n)) return;
    const from = join(cwd, name), to = join(cwd, cleanFile(n) + ext);
    if (from === to) return;
    await call('rename', { from, to }, { method: 'POST' });
    for (const k of ['skin', 'mob']) { const lp = store.get('lib.open.' + k, null); if (lp === from) store.set('lib.open.' + k, to); else if (lp && lp.startsWith(from + '/')) store.set('lib.open.' + k, to + lp.slice(from.length)); }
    refresh();
  });
  const remove = guard(async (name, isFolder) => {
    if (!confirm(`Удалить ${isFolder ? 'папку' : 'файл'} «${isFolder ? name : base(name)}»${isFolder ? ' со всем содержимым' : ''}? Он будет перенесён в library/.trash.`)) return;
    await call('item', { path: join(cwd, name) }, { method: 'DELETE' });
    for (const k of ['skin', 'mob']) { const lp = store.get('lib.open.' + k, null); if (lp && (lp === join(cwd, name) || lp.startsWith(join(cwd, name) + '/'))) store.set('lib.open.' + k, null); }
    refresh();
  });

  bus.on('tab', refresh); bus.on('library', refresh);
  const b = (txt, title, fn, cls = '') => h('button', { class: 'btn ' + cls, title, onclick: fn }, txt);
  const el = h('div', { class: 'pad' },
    crumbs, grid,
    h('div', { class: 'wrap' },
      b([icon('save', 14), 'Сохранить сюда'], 'Сохранить текущий скин или моба в открытую папку под новым именем', saveAs, 'primary'),
      b('Сохранить', 'Перезаписать файл, из которого открыт текущий скин или моб', save),
      b([icon('folder', 14), 'Папка'], 'Новая папка', mkdir), b([icon('up', 14), 'Загрузить'], 'Добавить в эту папку файл проекта .mob.json / .skin.json', importFile), b(icon('refresh', 14), 'Обновить список', refresh)),
    status);
  refresh();
  return el;
}
