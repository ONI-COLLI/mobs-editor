// Библиотека на самом устройстве (IndexedDB браузера): когда редактор открыт с опубликованного сайта и сервера нет —
// например, с телефона при выключенном компьютере. Те же операции, что у файлового API сервера (vite.config.js):
// list, file (чтение / запись), mkdir, rename, item (удаление). Данные живут только в этом браузере этого устройства.
const DB = 'mobs-editor-library', STORE = 'items';
let dbp = null;
const db = () => dbp || (dbp = new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}));
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(STORE, mode), s = t.objectStore(STORE); let out; Promise.resolve(fn(s)).then((v) => { out = v; }); t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); };
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const all = () => tx('readonly', (s) => { const kr = req(s.getAllKeys()), vr = req(s.getAll()); return Promise.all([kr, vr]).then(([keys, vals]) => keys.map((k, i) => [k, vals[i]])); });

const fail = (msg, status = 400) => { throw Object.assign(new Error(msg), { status }); };
const clean = (p) => String(p || '').replace(/\\/g, '/').split('/').filter((x) => x && x !== '.' && x !== '..').join('/');
const parentOf = (p) => p.split('/').slice(0, -1).join('/');
const nameOf = (p) => p.split('/').pop();
const badName = (n) => !n || /[<>:"/\\|?*\u0000-\u001f]/.test(n) || n.startsWith('.') || n.length > 120;

/** Тот же ответ, что у сервера: объект с данными или ошибка со status. */
export async function deviceCall(op, params = {}, opts = {}) {
  const method = (opts.method || 'GET').toUpperCase(), items = new Map(await all());
  const dirs = new Set([...items].filter(([, v]) => v.type === 'dir').map(([k]) => k));
  for (const [k, v] of items) if (v.type === 'file') { let p = parentOf(k); while (p) { dirs.add(p); p = parentOf(p); } } // папки, в которых лежат файлы
  if (op === 'list') {
    const path = clean(params.path);
    if (path && !dirs.has(path)) fail('Не найдено', 404);
    const folders = [...dirs].filter((d) => parentOf(d) === path).map((d) => ({ name: nameOf(d), count: [...items.keys()].filter((k) => parentOf(k) === d).length + [...dirs].filter((x) => parentOf(x) === d && !items.has(x)).length }));
    const files = [...items].filter(([k, v]) => v.type === 'file' && parentOf(k) === path).map(([k, v]) => ({ name: nameOf(k), ...v.meta }));
    folders.sort((a, b) => a.name.localeCompare(b.name, 'ru')); files.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    return { path, folders, files };
  }
  if (op === 'file' && method === 'GET') { const v = items.get(clean(params.path)); if (!v || v.type !== 'file') fail('Не найдено', 404); return JSON.parse(v.data); }
  if (op === 'file' && method === 'PUT') {
    const path = clean(params.path);
    if (!path.endsWith('.json') || badName(nameOf(path))) fail('Имя файла должно оканчиваться на .json');
    const data = String(opts.body), o = JSON.parse(data);
    if (items.has(path) && params.overwrite !== 1 && params.overwrite !== '1') fail('Файл уже существует', 409);
    const meta = { kind: o.kind === 'skin' ? 'skin' : 'mob', thumb: o.thumb || null, title: o.name || null, size: data.length, mtime: Date.now() };
    await tx('readwrite', (s) => { s.put({ type: 'file', data, meta }, path); });
    return { ok: true };
  }
  if (op === 'mkdir') {
    const path = clean(params.path); if (badName(nameOf(path))) fail('Недопустимое имя папки');
    await tx('readwrite', (s) => { s.put({ type: 'dir' }, path); });
    return { ok: true };
  }
  if (op === 'rename') {
    const from = clean(params.from), to = clean(params.to);
    if (!from || badName(nameOf(to))) fail('Недопустимое имя');
    if (items.has(to) || dirs.has(to)) fail('Такое имя уже занято', 409);
    await tx('readwrite', (s) => { for (const [k, v] of items) if (k === from || k.startsWith(from + '/')) { s.delete(k); s.put(v, to + k.slice(from.length)); } });
    return { ok: true };
  }
  if (op === 'item' && method === 'DELETE') {
    const path = clean(params.path); if (!path) fail('Нельзя удалить корень');
    await tx('readwrite', (s) => { for (const k of items.keys()) if (k === path || k.startsWith(path + '/')) s.delete(k); });
    return { ok: true };
  }
  fail('Неизвестная операция', 404);
}
