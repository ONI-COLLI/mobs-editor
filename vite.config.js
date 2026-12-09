// Vite + файловая библиотека: папка library/ в корне проекта видна в редакторе как каталог скинов и моделей.
// API работает только на локальном сервере (npm run dev / npm run preview) и не выходит за пределы library/.
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

const ROOT = path.resolve(process.cwd(), 'library');
const TRASH = path.join(ROOT, '.trash');

function resolveSafe(rel) {
  const clean = path.posix.normalize('/' + String(rel || '').replace(/\\/g, '/')).replace(/^\/+/, '');
  if (clean.split('/').some((part) => part.startsWith('.'))) throw new Error('Недопустимое имя');
  const abs = path.resolve(ROOT, clean);
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) throw new Error('Путь вне библиотеки');
  return abs;
}
const badName = (name) => !name || /[<>:"/\\|?*\u0000-\u001f]/.test(name) || name.startsWith('.') || name.length > 120;

function list(rel) {
  const dir = resolveSafe(rel);
  if (dir === ROOT) fs.mkdirSync(dir, { recursive: true }); // остальные папки создаёт только mkdir
  const folders = [], files = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    if (e.isDirectory()) { folders.push({ name: e.name, count: fs.readdirSync(path.join(dir, e.name)).filter((n) => !n.startsWith('.')).length }); continue; }
    if (!e.name.endsWith('.json')) continue;
    const full = path.join(dir, e.name), st = fs.statSync(full);
    let kind = 'mob', thumb = null, title = null;
    try { const o = JSON.parse(fs.readFileSync(full, 'utf8')); kind = o.kind === 'skin' ? 'skin' : 'mob'; thumb = o.thumb || null; title = o.name || null; } catch { kind = 'broken'; }
    files.push({ name: e.name, kind, thumb, title, size: st.size, mtime: st.mtimeMs });
  }
  folders.sort((a, b) => a.name.localeCompare(b.name, 'ru')); files.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return { path: path.relative(ROOT, dir).replace(/\\/g, '/'), folders, files };
}
/** Всё дерево библиотеки разом: папки, файлы и список анимаций внутри каждого файла — для боковой панели «Проекты». */
function tree(dir = ROOT) {
  const node = { name: path.basename(dir), path: path.relative(ROOT, dir).replace(/\\/g, '/'), folders: [], files: [] };
  if (!fs.existsSync(dir)) return node;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { node.folders.push(tree(full)); continue; }
    if (!e.name.endsWith('.json')) continue;
    const st = fs.statSync(full), f = { name: e.name, path: path.relative(ROOT, full).replace(/\\/g, '/'), mtime: st.mtimeMs, kind: 'mob', thumb: null, anims: [], cubes: 0, bones: 0 };
    try {
      const o = JSON.parse(fs.readFileSync(full, 'utf8'));
      f.kind = o.kind === 'skin' ? 'skin' : 'mob'; f.thumb = o.thumb || null; f.texture = [o.W, o.H];
      f.anims = (o.animations || []).map((a) => ({ name: a.name, length: a.length, loop: a.loop, bones: Object.keys(a.bones || {}).length }));
      const walk = (list) => (list || []).forEach((n) => { if (n.type === 'bone') { f.bones++; walk(n.children); } else f.cubes++; });
      walk(o.children);
    } catch { f.kind = 'broken'; }
    node.files.push(f);
  }
  node.folders.sort((a, b) => a.name.localeCompare(b.name, 'ru')); node.files.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  return node;
}
function readBody(req) {
  return new Promise((res, rej) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > 40e6) { rej(new Error('Слишком большой файл')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => res(Buffer.concat(chunks).toString('utf8'))); req.on('error', rej);
  });
}
/** Удаление — перенос в library/.trash, чтобы ничего не терялось безвозвратно. */
function trash(abs) {
  fs.mkdirSync(TRASH, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  fs.renameSync(abs, path.join(TRASH, `${stamp}__${path.basename(abs)}`));
}

function handler(req, res, next) {
  if (!req.url.startsWith('/api/library/')) return next();
  const url = new URL(req.url, 'http://localhost'), op = url.pathname.slice('/api/library/'.length), q = (k) => url.searchParams.get(k) || '';
  const send = (code, data) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(typeof data === 'string' ? data : JSON.stringify(data)); };
  (async () => {
    // изменяющие запросы принимаем только от самого редактора
    if (req.method !== 'GET' && req.headers['x-mobs-editor'] !== '1') return send(403, { error: 'Запрос не от редактора' });
    if (op === 'list' && req.method === 'GET') return send(200, list(q('path')));
    if (op === 'tree' && req.method === 'GET') return send(200, tree());
    if (op === 'file' && req.method === 'GET') return send(200, fs.readFileSync(resolveSafe(q('path')), 'utf8'));
    if (op === 'file' && req.method === 'PUT') {
      const abs = resolveSafe(q('path'));
      if (!abs.endsWith('.json') || badName(path.basename(abs))) throw new Error('Имя файла должно оканчиваться на .json');
      const body = await readBody(req); JSON.parse(body);
      if (fs.existsSync(abs) && q('overwrite') !== '1') return send(409, { error: 'Файл уже существует' });
      fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, body);
      return send(200, { ok: true });
    }
    if (op === 'mkdir' && req.method === 'POST') { const abs = resolveSafe(q('path')); if (badName(path.basename(abs))) throw new Error('Недопустимое имя папки'); fs.mkdirSync(abs, { recursive: true }); return send(200, { ok: true }); }
    if (op === 'rename' && req.method === 'POST') {
      const from = resolveSafe(q('from')), to = resolveSafe(q('to'));
      if (from === ROOT || badName(path.basename(to))) throw new Error('Недопустимое имя');
      if (fs.existsSync(to)) return send(409, { error: 'Такое имя уже занято' });
      fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(from, to); return send(200, { ok: true });
    }
    if (op === 'item' && req.method === 'DELETE') { const abs = resolveSafe(q('path')); if (abs === ROOT) throw new Error('Нельзя удалить корень'); trash(abs); return send(200, { ok: true }); }
    send(404, { error: 'Неизвестная операция' });
  })().catch((e) => send(e.code === 'ENOENT' ? 404 : 400, { error: e.code === 'ENOENT' ? 'Не найдено' : e.message }));
}

const libraryPlugin = () => ({
  name: 'mobs-editor-library',
  configureServer(server) { for (const d of ['Скины', 'Мобы']) fs.mkdirSync(path.join(ROOT, d), { recursive: true }); server.middlewares.use(handler); },
  configurePreviewServer(server) { server.middlewares.use(handler); },
});

/** Для опубликованного сайта (без сервера): кладёт в сборку библиотеку как готовые файлы — library/tree.json и сами проекты. */
const staticLibraryPlugin = () => ({
  name: 'mobs-editor-static-library',
  apply: 'build',
  closeBundle() {
    const out = path.resolve(process.cwd(), 'dist', 'library');
    fs.mkdirSync(out, { recursive: true });
    const t = tree();
    const copy = (node) => { node.files.forEach((f) => { const to = path.join(out, f.path); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(ROOT, f.path), to); }); node.folders.forEach(copy); };
    copy(t);
    fs.writeFileSync(path.join(out, 'tree.json'), JSON.stringify(t));
    fs.writeFileSync(path.resolve(process.cwd(), 'dist', '.nojekyll'), '');
  },
});

/** Звуки мобов: sounds/vanilla.json (состав звуков из Minecraft) раздаётся по /sounds/… и копируется в сборку. */
const SOUNDS = path.resolve(process.cwd(), 'sounds');
const TYPES = { '.ogg': 'audio/ogg', '.json': 'application/json; charset=utf-8' };
const serveSounds = (req, res, next) => {
  const m = req.url.match(/^\/sounds\/([^?#]+)/); if (!m) return next();
  const file = path.resolve(SOUNDS, decodeURIComponent(m[1]));
  if (!file.startsWith(SOUNDS + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
};
const soundsPlugin = () => ({
  name: 'mobs-editor-sounds',
  configureServer(server) { server.middlewares.use(serveSounds); },
  configurePreviewServer(server) { server.middlewares.use(serveSounds); },
  closeBundle() { if (fs.existsSync(SOUNDS)) fs.cpSync(SOUNDS, path.resolve(process.cwd(), 'dist', 'sounds'), { recursive: true }); },
});

/** Структуры MoggersAbyss (вкладка «Структуры»): public/structures — блоки из кода плагина, их можно публиковать. */
const structuresPlugin = () => ({
  name: 'mobs-editor-structures',
  apply: 'build',
  closeBundle() {
    const from = path.resolve(process.cwd(), 'public', 'structures');
    if (fs.existsSync(from)) fs.cpSync(from, path.resolve(process.cwd(), 'dist', 'structures'), { recursive: true });
  },
});

export default defineConfig(({ command }) => ({
  base: './',                                   // относительные пути: сайт работает и в корне, и в /имя-репозитория/
  publicDir: command === 'build' ? false : 'public', // public/vanilla — текстуры Mojang, в сборку для публикации не попадают
  plugins: [libraryPlugin(), staticLibraryPlugin(), soundsPlugin(), structuresPlugin()],
  server: { watch: { ignored: ['**/library/**'] } },
}));
