// Копирует из установленного клиента Minecraft звуки, нужные мобам (sounds/vanilla.json), в public/vanilla/sounds
// и пишет public/vanilla/sound_events.json (событие → файлы). Звуки принадлежат Mojang: только для локального редактора,
// public/vanilla не публикуется (и не попадает в сборку сайта).
// Запуск: node tools/extract-vanilla-sounds.mjs [путь/к/assets]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appdata = process.env.APPDATA || path.join(os.homedir(), '.minecraft');
const candidates = [process.argv[2], path.join(appdata, '.tlauncher/legacy/Minecraft/game/assets'), path.join(appdata, '.minecraft/assets'), path.join(appdata, 'PrismLauncher/assets')].filter(Boolean);
const assets = candidates.find((d) => fs.existsSync(path.join(d, 'indexes')));
if (!assets) { console.error('Не найдена папка assets клиента Minecraft. Укажите её: node tools/extract-vanilla-sounds.mjs <путь>'); process.exit(1); }

// самый свежий индекс, в котором есть sounds.json
const indexes = fs.readdirSync(path.join(assets, 'indexes')).filter((f) => f.endsWith('.json'))
  .map((f) => ({ f, t: fs.statSync(path.join(assets, 'indexes', f)).mtimeMs })).sort((a, b) => b.t - a.t);
let objects = null;
for (const { f } of indexes) { const o = JSON.parse(fs.readFileSync(path.join(assets, 'indexes', f), 'utf8')).objects; if (o['minecraft/sounds.json']) { objects = o; console.log('индекс:', f); break; } }
if (!objects) { console.error('В индексах нет sounds.json'); process.exit(1); }
const obj = (key) => { const h = objects[key]?.hash; return h ? path.join(assets, 'objects', h.slice(0, 2), h) : null; };
const events = JSON.parse(fs.readFileSync(obj('minecraft/sounds.json'), 'utf8'));

const used = new Set();
for (const m of Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, 'sounds/vanilla.json'), 'utf8')).mobs)) for (const ls of Object.values(m.sounds)) for (const l of ls) used.add(l.s);

const out = path.join(ROOT, 'public/vanilla'), table = {};
let files = 0, missing = 0;
const resolve = (ev, depth = 0) => (events[ev]?.sounds || []).flatMap((x) => {
  const s = typeof x === 'string' ? { name: x } : x;
  if (s.type === 'event') return depth < 4 ? resolve(s.name.replace(/^minecraft:/, ''), depth + 1) : [];
  return [{ f: s.name.replace(/^minecraft:/, ''), v: s.volume ?? 1, p: s.pitch ?? 1, w: s.weight ?? 1 }];
});
for (const ev of used) {
  const list = resolve(ev);
  table[ev] = list;
  for (const s of list) {
    const src = obj(`minecraft/sounds/${s.f}.ogg`), dst = path.join(out, 'sounds', s.f + '.ogg');
    if (!src || !fs.existsSync(src)) { missing++; continue; }
    if (!fs.existsSync(dst)) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); files++; }
  }
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'sound_events.json'), JSON.stringify(table));
console.log(`событий: ${used.size}, скопировано файлов: ${files}${missing ? `, не найдено: ${missing}` : ''}\nисточник: ${assets}`);
