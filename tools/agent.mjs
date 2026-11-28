#!/usr/bin/env node
// Консольный доступ к редактору для ИИ-агентов и скриптов: тот же API, что window.editor, но без браузера.
// Справка: node tools/agent.mjs --help   Подробности: CLAUDE.md
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { install, encodePNG, decodePNG, pngDataURL } from './headless.mjs';

install();
const { Doc, newSkin, loadMob } = await import('../src/doc.js');
const { createAPI } = await import('../src/api.js');

const HELP = `Использование: node tools/agent.mjs <проект.json> [действия...]

Проект — тот же файл, что «Файл → Сохранить проект» в редакторе. Действия выполняются по порядку:
  --new <id>            создать проект: zombie, skeleton, creeper, piglin, piglin_brute, ravager, vex, pig, cow, chicken, spider, enderman, empty, skin
  --import-bb <файл>    создать проект из .bbmodel (кости, кубы, текстура, анимации)
  --no-vanilla          для --new: заготовка вместо оригинальной текстуры
  --info                напечатать JSON: кости, кубы, прямоугольники граней, анимации
  --run <скрипт.mjs>    выполнить скрипт: export default async (editor) => { ... }
  --eval "<код>"        выполнить код с переменной editor (можно await и return)
  --render <out.png>    картинка модели      [--view iso|front|back|left|right|top|bottom|iso_back] [--size 256]
                                             [--anim имя] [--time сек] [--bg #rrggbb]
  --sheet <out.png>     лист кадров: с --anim — анимация по времени [--frames 6], без — виды front,right,back,left,top,iso
  --texture <out.png>   сохранить текстуру  [--scale 8] (увеличение для просмотра; 1 — как есть)
  --texture-in <png>    загрузить текстуру из PNG (размер приводится к развёртке)
  --bbmodel <out>       экспорт для BetterModel       --yaml <out.yml>  конфиг MythicMobs
  --role <роль>         textures | animations — когда над файлом работают два агента. При сохранении файл перечитывается
                        с диска: роль textures не трогает анимации, роль animations меняет только анимации
  --dry                 не сохранять проект
Проект сохраняется автоматически после --new, --run, --eval, --texture-in.`;

const argv = process.argv.slice(2);
if (!argv.length || argv.includes('--help') || argv.includes('-h')) { console.log(HELP); process.exit(0); }
const file = argv[0].startsWith('--') ? null : argv.shift();
if (!file) { console.error('Первым аргументом укажите файл проекта (.json).\n\n' + HELP); process.exit(1); }

// разбор: действия по порядку, остальные флаги — параметры
const ACTIONS = ['new', 'import-bb', 'info', 'run', 'eval', 'render', 'sheet', 'texture', 'texture-in', 'bbmodel', 'yaml'], NOARG = ['info', 'dry', 'no-vanilla'];
const actions = [], opt = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]; if (!a.startsWith('--')) { console.error(`Лишний аргумент: ${a}`); process.exit(1); }
  const key = a.slice(2), val = NOARG.includes(key) ? true : argv[++i];
  if (val === undefined) { console.error(`У --${key} нет значения`); process.exit(1); }
  if (ACTIONS.includes(key)) actions.push([key, val]); else opt[key] = val;
}

let doc = new Doc('mob'), dirty = false;
const editor = createAPI({ doc: () => doc, changed() { dirty = true; } });
if (fs.existsSync(file)) {
  const o = JSON.parse(fs.readFileSync(file, 'utf8'));
  doc = new Doc(o.kind === 'skin' ? 'skin' : 'mob'); await doc.load(o);
} else if (!actions.some(([k]) => k === 'new' || k === 'import-bb')) { console.error(`Файл ${file} не найден. Создайте проект: --new zombie`); process.exit(1); }

const save = (out, buf) => { fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, buf); console.error(`записано: ${out}`); };
const num = (k, d) => (opt[k] != null ? parseFloat(opt[k]) : d);
const renderOpts = (extra = {}) => ({ view: opt.view || 'iso', size: num('size', 256), anim: opt.anim, time: num('time', 0), background: opt.bg || '#2a2e37', ...extra });

try {
  for (const [key, val] of actions) {
    if (key === 'new') {
      if (val === 'skin') { doc = new Doc('skin'); newSkin(doc, false); }
      else { doc = new Doc('mob'); const ok = await loadMob(doc, val === 'empty' ? null : val, !opt['no-vanilla']); if (val !== 'empty' && !doc.children.length) throw new Error(`Нет моба «${val}»`); console.error(val === 'empty' ? 'создана пустая модель' : `моб ${val}: ${ok ? 'оригинальная текстура' : 'текстура-заготовка'}`); }
      doc.undoStack.length = 0; dirty = true;
    } else if (key === 'import-bb') {
      const { importBB } = await import('../src/bbmodel.js');
      const data = importBB(fs.readFileSync(val, 'utf8')); doc = new Doc('mob'); await doc.load({ ...data, tex: data.tex || null });
      console.error(`импорт ${val}: ${doc.cubes().length} куб(ов), анимаций: ${doc.animations.length}` + (data.skipped ? `, пропущено элементов: ${data.skipped}` : ''));
      doc.undoStack.length = 0; dirty = true;
    } else if (key === 'info') console.log(JSON.stringify(editor.info(), null, 1));
    else if (key === 'run') {
      const mod = await import(pathToFileURL(path.resolve(val)).href);
      if (typeof mod.default !== 'function') throw new Error(`${val}: нужен export default async (editor) => { ... }`);
      const r = await mod.default(editor); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1)); dirty = true;
    } else if (key === 'eval') {
      const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
      const body = /\breturn\b|;/.test(val) ? val : `return (${val})`;
      const r = await new AsyncFunction('editor', body)(editor); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1)); dirty = true;
    } else if (key === 'render') { const r = editor.render(renderOpts()); save(val, encodePNG(r.width, r.height, r.data)); }
    else if (key === 'sheet') {
      const size = num('size', 192), frames = [];
      if (opt.anim) { const a = doc.animations.find((x) => x.name === opt.anim); if (!a) throw new Error(`Нет анимации «${opt.anim}»`); const n = Math.max(2, num('frames', 6)); for (let i = 0; i < n; i++) frames.push(renderOpts({ size, time: (a.length * i) / (a.loop === 'loop' ? n : n - 1) })); }
      else for (const view of ['front', 'right', 'back', 'left', 'top', 'iso']) frames.push(renderOpts({ size, view, anim: undefined }));
      const sheet = new Uint8ClampedArray(size * frames.length * size * 4);
      frames.forEach((fo, i) => { const r = editor.render(fo); for (let y = 0; y < size; y++) sheet.set(r.data.subarray(y * size * 4, (y + 1) * size * 4), (y * size * frames.length + i * size) * 4); });
      save(val, encodePNG(size * frames.length, size, sheet));
      console.error(opt.anim ? `кадры слева направо: t = ${frames.map((f) => +f.time.toFixed(2)).join(', ')} с` : 'виды слева направо: front, right, back, left, top, iso');
    } else if (key === 'texture') {
      const s = Math.max(1, Math.round(num('scale', 8))), W = doc.W, H = doc.H, out = new Uint8ClampedArray(W * s * H * s * 4), d = doc.img.data;
      for (let y = 0; y < H * s; y++) for (let x = 0; x < W * s; x++) { const i = (((y / s) | 0) * W + ((x / s) | 0)) * 4, j = (y * W * s + x) * 4; out[j] = d[i]; out[j + 1] = d[i + 1]; out[j + 2] = d[i + 2]; out[j + 3] = d[i + 3]; }
      save(val, encodePNG(W * s, H * s, out));
    } else if (key === 'texture-in') { const p = decodePNG(fs.readFileSync(val)); await editor.setTexturePNG(pngDataURL(p.width, p.height, p.data)); dirty = true; }
    else if (key === 'bbmodel') save(val, editor.exportBB());
    else if (key === 'yaml') save(val, editor.exportYAML());
  }
  if (dirty && !opt.dry) {
    const out = doc.toJSON();
    if (opt.role && fs.existsSync(file)) { // берём свежую версию с диска и вписываем только свою часть
      if (!['textures', 'animations'].includes(opt.role)) throw new Error('--role: textures или animations');
      const disk = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (opt.role === 'textures') out.animations = disk.animations || [];
      else { const anims = out.animations; Object.assign(out, disk); out.animations = anims; }
      console.error(opt.role === 'textures' ? 'роль textures: анимации в файле не тронуты' : 'роль animations: изменены только анимации');
    }
    save(file, JSON.stringify(out));
  }
} catch (e) { console.error('Ошибка: ' + e.message); process.exit(1); }
