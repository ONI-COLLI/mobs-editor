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
  const models = new Map(), reads = new Map(), dec = new TextDecoder();
  const read = (path) => { if (!reads.has(path)) reads.set(path, zip.read(path)); return reads.get(path); };   // одно чтение на файл
  const json = async (path) => { const b = await read(path); return b ? JSON.parse(dec.decode(b)) : null; };
  function model(ref) {
    ref = ref.replace('minecraft:', '');
    if (!ref.includes('/')) ref = 'block/' + ref;
    if (!models.has(ref)) models.set(ref, (async () => {
      const data = (await json(`assets/minecraft/models/${ref}.json`)) || {};
      const tex = data.parent ? { ...(await model(data.parent)) } : {};
      return Object.assign(tex, data.textures || {});
    })());
    return models.get(ref);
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
    // в новых версиях значение бывает объектом { sprite, force_translucent }
    const val = (v) => (v && typeof v === 'object' ? v.sprite : v);
    const res = (k) => { let v = val(tex[k]), d = 0; while (typeof v === 'string' && v.startsWith('#') && d++ < 8) v = val(tex[v.slice(1)]); return typeof v === 'string' ? v : null; };
    const first = (keys) => { for (const k of keys) { const v = res(k); if (v && !v.startsWith('#')) return v.replace('minecraft:', ''); } return null; };
    return { up: first(UP), down: first(DOWN), side: first(SIDE) };
  }
  async function image(ref) {
    const b = await read(`assets/minecraft/textures/${ref}.png`);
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

/** Выполнить fn для всех элементов, не больше n одновременно (запросы к сети). */
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

/**
 * Ресурсы игры по сети: файлы `assets/...` по одному из зеркала (по умолчанию — ветка assets репозитория misode/mcmeta
 * на GitHub, ресурсы последней версии игры). Сайт их не хранит: браузер берёт только нужные файлы блоков.
 */
export async function webAssets(base = 'https://raw.githubusercontent.com/misode/mcmeta/assets/') {
  let version = 'mcmeta';
  try { version = (await (await fetch(base.replace('/assets/', '/summary/') + 'version.json')).json()).id; } catch { /* версия только для подписи */ }
  return {
    name: `Minecraft ${version}`,
    has: () => true,
    async read(path) {
      const r = await fetch(base + path);
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      return new Uint8Array(await r.arrayBuffer());
    },
    async check() { if (!(await this.read('assets/minecraft/blockstates/stone.json'))) throw new Error('в зеркале нет ресурсов Minecraft'); },
  };
}

/**
 * Атлас для блоков `names`: { meta: {source, cols, rows, tile, white, cutout, blocks}, png: Blob }.
 * `src` — client.jar (File) или ресурсы по сети (webAssets). Формат тот же, что у public/vanilla/structures. `progress(done, total)`.
 */
export async function buildAtlas(src, names, progress = () => {}) {
  let zip;
  if (src instanceof Blob) {
    zip = await openZip(src);
    if (!zip.has('assets/minecraft/blockstates/stone.json')) throw new Error('в файле нет ресурсов Minecraft — нужен client .jar игры');
  } else { zip = src; await src.check(); }
  const A = assets(zip);
  const list = [...names].sort();
  let done = 0;
  const faces = await pool(list, 24, async (name) => { const f = await A.textures(name); if (++done % 16 === 0) progress(done, list.length * 2); return f; });
  // картинки — заранее и параллельно; номера тайлов раздаются по порядку, как в textures.py
  const refs = [...new Set(faces.flatMap((f) => (f && f.side ? ['up', 'down', 'side'].map((k) => f[k] || f.side) : [])))];
  done = 0;
  const imgs = new Map(await pool(refs, 24, async (ref) => { const img = await A.image(ref); if (++done % 16 === 0) progress(list.length + Math.round(done * list.length / refs.length), list.length * 2); return [ref, img]; }));
  const tiles = [], index = new Map(), blocks = {}, missing = [];
  function tile(ref, name) {
    const tint = tintFor(name, ref), key = ref + '|' + tint;
    if (index.has(key)) return index.get(key);
    const src = imgs.get(ref);
    if (!src) return null;
    const img = new ImageData(new Uint8ClampedArray(src.data), TILE, TILE);
    if (tint) for (let i = 0; i < img.data.length; i += 4) for (let c = 0; c < 3; c++) img.data[i + c] = (img.data[i + c] * tint[c]) / 255 | 0;
    index.set(key, tiles.length); tiles.push(img);
    return tiles.length - 1;
  }
  list.forEach((name, i) => {
    const f = faces[i];
    if (!f || !f.side) { missing.push(name); return; }
    const entry = {};
    for (const k of ['up', 'down', 'side']) { const t = tile(f[k] || f.side, name); if (t != null) entry[k] = t; }
    if (entry.side == null) { missing.push(name); return; }
    entry.up ??= entry.side; entry.down ??= entry.side;
    blocks[name] = entry;
  });
  const white = tiles.length;
  const w = new ImageData(TILE, TILE); w.data.fill(255); tiles.push(w);
  const cols = Math.max(1, Math.ceil(Math.sqrt(tiles.length))), rows = Math.max(1, Math.ceil(tiles.length / cols));
  const c = new OffscreenCanvas(cols * TILE, rows * TILE), g = c.getContext('2d');
  const cutout = tiles.map((img, i) => {
    g.putImageData(img, (i % cols) * TILE, Math.floor(i / cols) * TILE);
    let lo = 255; for (let k = 3; k < img.data.length; k += 4) lo = Math.min(lo, img.data[k]);
    return lo < 250;
  });
  progress(1, 1);
  return { meta: { source: src.name, cols, rows, tile: TILE, white, cutout, blocks, missing }, png: await c.convertToBlob({ type: 'image/png' }) };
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

