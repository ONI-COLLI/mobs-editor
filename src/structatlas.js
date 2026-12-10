// Атлас текстур блоков для вкладки «Структуры» из клиента Minecraft пользователя — прямо в браузере.
// Текстуры принадлежат Mojang: в репозиторий и на сайт они не попадают. Локально атлас лежит в
// public/vanilla/structures (tools/structures/textures.py); на опубликованном сайте пользователь один раз
// выбирает свой client.jar (или ресурспак .zip), атлас собирается у него и хранится в IndexedDB этого браузера.
// Логика выбора текстур повторяет tools/structures/textures.py.

const TILE = 16;
const FOLIAGE = [0x59, 0xae, 0x30];
const TINTS = {
  spruce_leaves: [0x61, 0x99, 0x61], birch_leaves: [0x80, 0xa7, 0x55],
  water: [0x3f, 0x76, 0xe4], grass_block: [0x79, 0xc0, 0x5a], short_grass: [0x79, 0xc0, 0x5a],
  tall_grass: [0x79, 0xc0, 0x5a], fern: [0x79, 0xc0, 0x5a], large_fern: [0x79, 0xc0, 0x5a],
};
const TINTED = ['leaves', 'vine', 'lily_pad', 'sugar_cane', 'fern', 'grass'];
const RENAMED = { iron_chain: 'chain' };
const UNTINTED = ['cave_vines', 'azalea_leaves', 'flowering_azalea_leaves', 'cherry_leaves', 'twisting', 'weeping', 'grass_block_side'];
const UP = ['top', 'end', 'all', 'up', 'texture', 'wall', 'side', 'cross', 'pane', 'lantern', 'candle', 'particle'];
const DOWN = ['bottom', 'end', 'all', 'down', 'texture', 'wall', 'side', 'cross', 'pane', 'lantern', 'candle', 'particle'];
const SIDE = ['side', 'all', 'texture', 'wall', 'front', 'north', 'cross', 'pane', 'lantern', 'candle', 'particle'];

/** Чтение zip (jar) по частям: в память попадают только нужные файлы. */
async function openZip(file) {
  const tailLen = Math.min(file.size, 65557);
  const tail = new DataView(await file.slice(file.size - tailLen).arrayBuffer());
  let eocd = -1;
  for (let i = tailLen - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('это не zip/jar');
  const count = tail.getUint16(eocd + 10, true), cdSize = tail.getUint32(eocd + 12, true), cdOff = tail.getUint32(eocd + 16, true);
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer());
  const dec = new TextDecoder();
  const entries = new Map();
  for (let p = 0, i = 0; i < count && p + 46 <= cd.byteLength; i++) {
    const method = cd.getUint16(p + 10, true), size = cd.getUint32(p + 20, true);
    const nameLen = cd.getUint16(p + 28, true), extra = cd.getUint16(p + 30, true), comment = cd.getUint16(p + 32, true);
    const off = cd.getUint32(p + 42, true);
    entries.set(dec.decode(new Uint8Array(cd.buffer, p + 46, nameLen)), { method, size, off });
    p += 46 + nameLen + extra + comment;
  }
  async function read(name) {
    const e = entries.get(name);
    if (!e) return null;
    const head = new DataView(await file.slice(e.off, e.off + 30).arrayBuffer());
    const start = e.off + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    const raw = file.slice(start, start + e.size);
    if (e.method === 0) return new Uint8Array(await raw.arrayBuffer());
    if (e.method !== 8) throw new Error(name + ': неизвестное сжатие');
    return new Uint8Array(await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }
  return { has: (n) => entries.has(n), read };
}

/** Текстуры верха, низа и боков блока по blockstate → модели → родителям, как в textures.py. */
function assets(zip) {
  const models = new Map(), dec = new TextDecoder();
  const json = async (path) => { const b = await zip.read(path); return b ? JSON.parse(dec.decode(b)) : null; };
  async function model(ref) {
    ref = ref.replace('minecraft:', '');
    if (!ref.includes('/')) ref = 'block/' + ref;
    if (models.has(ref)) return models.get(ref);
    const data = (await json(`assets/minecraft/models/${ref}.json`)) || {};
    const tex = data.parent ? { ...(await model(data.parent)) } : {};
    Object.assign(tex, data.textures || {});
    models.set(ref, tex);
    return tex;
  }
  async function blockModel(name) {
    const bs = await json(`assets/minecraft/blockstates/${name}.json`);
    if (!bs) return null;
    let v = bs.variants ? Object.values(bs.variants)[0] : bs.multipart && bs.multipart[0] && bs.multipart[0].apply;
    if (Array.isArray(v)) v = v[0];
    return v ? v.model : null;
  }
  async function textures(name) {
    const m = (await blockModel(name)) || (await blockModel(RENAMED[name] || name));
    if (!m) return null;
    const tex = await model(m);
    const res = (k) => { let v = tex[k], d = 0; while (typeof v === 'string' && v.startsWith('#') && d++ < 8) v = tex[v.slice(1)]; return v; };
    const first = (keys) => { for (const k of keys) { const v = res(k); if (v && !v.startsWith('#')) return v.replace('minecraft:', ''); } return null; };
    return { up: first(UP), down: first(DOWN), side: first(SIDE) };
  }
  async function image(ref) {
    const b = await zip.read(`assets/minecraft/textures/${ref}.png`);
    if (!b) return null;
    const bmp = await createImageBitmap(new Blob([b], { type: 'image/png' }));
    const c = new OffscreenCanvas(TILE, TILE), g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(bmp, 0, 0, bmp.width, Math.min(bmp.width, bmp.height), 0, 0, TILE, TILE);   // анимация: первый кадр
    return g.getImageData(0, 0, TILE, TILE);
  }
  return { textures, image };
}

function tintFor(name, ref) {
  const leaf = ref.split('/').pop();
  if (UNTINTED.some((u) => name.includes(u) || leaf.includes(u))) return null;
  if (TINTS[name]) return TINTS[name];
  if (leaf === 'grass_block_top') return TINTS.grass_block;
  return TINTED.some((t) => name.includes(t)) ? FOLIAGE : null;
}

/**
 * Атлас из client.jar для блоков `names`: { meta: {source, cols, rows, tile, white, cutout, blocks}, png: Blob }.
 * Формат тот же, что у public/vanilla/structures. `progress(done, total)`.
 */
export async function buildAtlas(file, names, progress = () => {}) {
  const zip = await openZip(file);
  if (!zip.has('assets/minecraft/blockstates/stone.json')) throw new Error('в файле нет ресурсов Minecraft — нужен client .jar игры');
  const A = assets(zip);
  const tiles = [], index = new Map(), blocks = {}, missing = [];
  async function tile(ref, name) {
    const tint = tintFor(name, ref), key = ref + '|' + tint;
    if (index.has(key)) return index.get(key);
    const img = await A.image(ref);
    if (!img) return null;
    if (tint) for (let i = 0; i < img.data.length; i += 4) for (let c = 0; c < 3; c++) img.data[i + c] = (img.data[i + c] * tint[c]) / 255 | 0;
    index.set(key, tiles.length); tiles.push(img);
    return tiles.length - 1;
  }
  const list = [...names].sort();
  for (let i = 0; i < list.length; i++) {
    const name = list[i];
    if (i % 16 === 0) progress(i, list.length);
    const faces = await A.textures(name);
    if (!faces || !faces.side) { missing.push(name); continue; }
    const entry = {};
    for (const f of ['up', 'down', 'side']) { const t = await tile(faces[f] || faces.side, name); if (t != null) entry[f] = t; }
    if (entry.side == null) { missing.push(name); continue; }
    entry.up ??= entry.side; entry.down ??= entry.side;
    blocks[name] = entry;
  }
  const white = tiles.length;
  const w = new ImageData(TILE, TILE); w.data.fill(255); tiles.push(w);
  const cols = Math.max(1, Math.ceil(Math.sqrt(tiles.length))), rows = Math.max(1, Math.ceil(tiles.length / cols));
  const c = new OffscreenCanvas(cols * TILE, rows * TILE), g = c.getContext('2d');
  const cutout = tiles.map((img, i) => {
    g.putImageData(img, (i % cols) * TILE, Math.floor(i / cols) * TILE);
    let lo = 255; for (let k = 3; k < img.data.length; k += 4) lo = Math.min(lo, img.data[k]);
    return lo < 250;
  });
  progress(list.length, list.length);
  return { meta: { source: file.name, cols, rows, tile: TILE, white, cutout, blocks, missing }, png: await c.convertToBlob({ type: 'image/png' }) };
}

// ---------- хранение в IndexedDB этого браузера ----------
const DB = 'mobs-editor-structures', STORE = 'atlas';
function db() {
  return new Promise((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error);
  });
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((ok, fail) => {
    const t = d.transaction(STORE, mode), req = fn(t.objectStore(STORE));
    t.oncomplete = () => { ok(req && req.result); d.close(); }; t.onerror = () => fail(t.error);
  });
}
export const savedAtlas = () => tx('readonly', (s) => s.get('atlas')).catch(() => null);
export const saveAtlas = (a) => tx('readwrite', (s) => s.put(a, 'atlas'));
export const forgetAtlas = () => tx('readwrite', (s) => s.delete('atlas'));

// ---------- клиент с серверов Mojang ----------
const MANIFEST = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';

/**
 * Официальный client.jar последнего релиза прямо с серверов Mojang (сайт его не хранит и не пересылает):
 * File для buildAtlas. `progress(получено, всего)` в байтах. Если браузер не пускает запрос (CORS, сеть) — ошибка.
 */
export async function downloadClient(progress = () => {}) {
  const manifest = await (await fetch(MANIFEST)).json();
  const id = manifest.latest.release;
  const version = await (await fetch(manifest.versions.find((v) => v.id === id).url)).json();
  const { url, size } = version.downloads.client;
  const res = await fetch(url);
  if (!res.ok) throw new Error('сервер Mojang ответил ' + res.status);
  const reader = res.body.getReader(), parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    progress(got, size);
  }
  return new File(parts, `minecraft-${id}-client.jar`);
}
