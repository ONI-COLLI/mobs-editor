// API для скриптов и ИИ-агентов: модель, текстура, анимации, рендер.
// Работает и в браузере (window.editor, окно «Скрипт»), и без него (tools/agent.mjs).
// Все узлы адресуются по имени; цвета — '#rrggbb' / '#rrggbbaa' / null (прозрачный). Справка: CLAUDE.md и editor.help().
import { loadMob, makeBone, makeCube } from './doc.js';
import { MOBS, FACES, faceRect, refreshFaces, boxUVSize, uvSize } from './model.js';
import { makeAnim, setKey, removeKeys, defaultAnimations, CHANNELS, EASES, DEF, snapT } from './anim.js';
import { adjustHSL } from './paint.js';
import { exportBB, exportWarnings, mythicYAML, safeName } from './bbmodel.js';
import { renderModel, VIEWS } from './render.js';
import { parseHex, toHex, rgbToHsl, hslToRgb, clamp, loadImage, round } from './util.js';

const fail = (msg) => { throw new Error(msg); };
const v3 = (a, name) => (Array.isArray(a) && a.length === 3 && a.every((x) => typeof x === 'number' && isFinite(x)) ? [...a] : fail(`${name}: нужен массив из трёх чисел [x, y, z]`));
const color = (c) => { if (c == null || c === 'transparent') return null; const p = parseHex(c); return p || fail(`Неверный цвет «${c}» — нужен '#rrggbb' или '#rrggbbaa'`); };

/** host: { doc(): Doc, changed(doc, what) } — what: 'model' | 'tex' | 'anim' */
export function createAPI(host) {
  const D = () => host.doc();
  let depth = 0, pending = null;
  /** Одна запись в истории и одно обновление интерфейса на вызов (или на весь batch). */
  const mut = (what, fn) => {
    const doc = D();
    if (!depth) { doc.checkpoint({ model: true, tex: true }); pending = new Set(); }
    depth++;
    try { const r = fn(doc); pending.add(what); return r; } finally {
      depth--;
      if (!depth) { doc.invalidate(); doc.flush(); const p = pending; pending = null; host.changed(doc, p); }
    }
  };
  const bones = (doc) => { const a = []; doc.walk((n) => { if (n.type === 'bone') a.push(n); }); return a; };
  const bone = (name, doc = D()) => bones(doc).find((b) => b.name === name || b.id === name) || fail(`Нет кости «${name}». Есть: ${bones(doc).map((b) => b.name).join(', ') || '—'}`);
  const cube = (name, doc = D()) => doc.cubes().find((c) => c.name === name || c.id === name) || fail(`Нет куба «${name}». Есть: ${doc.cubes().map((c) => c.name).join(', ') || '—'}`);
  const anim = (name, doc = D()) => doc.animations.find((a) => a.name === name || a.id === name) || fail(`Нет анимации «${name}». Есть: ${doc.animations.map((a) => a.name).join(', ') || '—'}`);
  const rect = (c, face) => { if (!FACES.includes(face)) fail(`Грань «${face}»: нужна одна из ${FACES.join(', ')}`); const r = faceRect(c.faces[face]); return r; };
  const rectsOf = (doc, name) => (name ? doc.faceRects().filter((r) => r.cube === cube(name, doc)) : null);
  const put = (doc, x, y, c) => {
    if (x < 0 || y < 0 || x >= doc.W || y >= doc.H) return;
    const d = doc.img.data, k = (y * doc.W + x) * 4;
    if (!c) { d[k + 3] = 0; return; }
    d[k] = c.r; d[k + 1] = c.g; d[k + 2] = c.b; d[k + 3] = c.a;
  };
  const jitter = (c, noise) => { if (!c || !noise) return c; const [hh, s, l] = rgbToHsl(c.r, c.g, c.b), [r, g, b] = hslToRgb(hh, s, clamp(l + (Math.random() - 0.5) * 2 * noise / 100, 0, 1)); return { r, g, b, a: c.a }; };
  const cubeInfo = (c) => ({ name: c.name, from: c.from, size: c.size, origin: c.origin, rotation: c.rotation, inflate: c.inflate, uv: c.uv, mirror: c.mirror, visible: c.visible !== false, faces: Object.fromEntries(FACES.map((f) => [f, faceRect(c.faces[f])]).filter(([, r]) => r.w && r.h)) });
  const boneName = (doc, id) => bones(doc).find((b) => b.id === id)?.name;
  const animInfo = (doc, a) => ({ name: a.name, length: a.length, loop: a.loop, bones: Object.fromEntries(Object.entries(a.bones).filter(([id]) => boneName(doc, id)).map(([id, tr]) => [boneName(doc, id), Object.fromEntries(Object.entries(tr).map(([ch, ks]) => [ch, ks.map((k) => (k.e ? [k.t, ...k.v, k.e] : [k.t, ...k.v]))]))])) });

  const api = {
    /* ---------- сведения ---------- */
    help() { return HELP; },
    /** Полное описание проекта: кости, кубы с прямоугольниками граней на текстуре, анимации. */
    info() {
      const doc = D();
      const tree = (list) => list.filter((n) => n.type === 'bone').map((b) => ({ name: b.name, origin: b.origin, rotation: b.rotation, visible: b.visible !== false, cubes: b.children.filter((n) => n.type === 'cube').map(cubeInfo), bones: tree(b.children) }));
      return { name: doc.name, kind: doc.kind, mobType: doc.mobType, texture: [doc.W, doc.H], bones: tree(doc.children), looseCubes: doc.children.filter((n) => n.type === 'cube').map(cubeInfo), animations: doc.animations.map((a) => animInfo(doc, a)), warnings: exportWarnings(doc) };
    },
    mobs() { return MOBS.map((m) => ({ id: m.id, name: m.name, type: m.type, texture: m.tex })); },
    /** Несколько правок одной записью в истории: editor.batch(() => { ... }) */
    batch(fn) { return mut('model', () => fn(api)); },
    undo() { D().undo(); }, redo() { D().redo(); },

    /* ---------- модель ---------- */
    async loadMob(id, opts = {}) { const doc = D(); if (id && !MOBS.some((m) => m.id === id)) fail(`Нет моба «${id}». Есть: ${MOBS.map((m) => m.id).join(', ')}`); doc.checkpoint({ model: true, tex: true }); const ok = await loadMob(doc, id || null, opts.vanilla !== false); host.changed(doc, new Set(['model', 'tex', 'anim'])); return { vanillaTexture: ok }; },
    newModel(opts = {}) { return mut('model', (doc) => { doc.children = []; doc.animations = []; doc.animId = null; doc.selected = null; const [W, H] = opts.texture || [64, 64]; doc._setSize(W, H); if (opts.name) doc.name = safeName(opts.name); }); },
    setName(name) { return mut('model', (doc) => { doc.name = safeName(name); }); },
    addBone(o = {}) {
      return mut('model', (doc) => {
        if (!o.name) fail('addBone: нужно имя');
        if (bones(doc).some((b) => b.name === o.name)) fail(`Кость «${o.name}» уже есть`);
        const parent = o.parent ? bone(o.parent, doc) : null;
        const b = makeBone({ name: safeName(o.name), origin: o.origin ? v3(o.origin, 'origin') : parent ? [...parent.origin] : [0, 0, 0], rotation: o.rotation ? v3(o.rotation, 'rotation') : [0, 0, 0] });
        (parent ? parent.children : doc.children).push(b);
        return b.name;
      });
    },
    /** from — минимальный угол, size — размеры [x,y,z] (одно из них 0 — плоскость). color — чем залить новую развёртку. */
    addCube(o = {}) {
      return mut('model', (doc) => {
        if (!o.bone) fail('addCube: укажите bone — кость, в которую добавить куб');
        const b = bone(o.bone, doc), size = v3(o.size || fail('addCube: нужен size'), 'size'), from = v3(o.from || fail('addCube: нужен from'), 'from');
        if (size.some((s) => s < 0) || size.filter((s) => s === 0).length > 1) fail('size: размеры ≥ 0, нулевым может быть только один');
        let name = safeName(o.name || 'cube');
        if (doc.cubes().some((c) => c.name === name)) fail(`Куб «${name}» уже есть`);
        const c = makeCube({ name, from, size, origin: o.origin ? v3(o.origin, 'origin') : [...b.origin], rotation: o.rotation ? v3(o.rotation, 'rotation') : [0, 0, 0], inflate: o.inflate || 0, mirror: !!o.mirror, ...(o.uvScale > 0 && o.uvScale !== 1 ? { uvScale: +o.uvScale } : {}) });
        c.uv = o.uv ? [o.uv[0] | 0, o.uv[1] | 0] : doc.allocUV(uvSize(c)); refreshFaces(c);
        b.children.push(c); doc.invalidate();
        if (o.color !== undefined || !o.uv) doc.fillCube(c, o.color || '#9aa3b2');
        return cubeInfo(c);
      });
    },
    setBone(name, p = {}) { return mut('model', (doc) => { const b = bone(name, doc); if (p.origin) b.origin = v3(p.origin, 'origin'); if (p.rotation) b.rotation = v3(p.rotation, 'rotation'); if (p.visible != null) b.visible = !!p.visible; if (p.parent !== undefined) doc.reparent(b, p.parent ? bone(p.parent, doc).id : null); if (p.name) b.name = safeName(p.name); if (p.move) doc.translate(b, v3(p.move, 'move')); }); },
    /** Меняет куб. При изменении size развёртка пересчитывается с того же uv; reallocUV: true — найти новое место. */
    setCube(name, p = {}) {
      return mut('model', (doc) => {
        const c = cube(name, doc);
        for (const k of ['from', 'size', 'origin', 'rotation']) if (p[k]) c[k] = v3(p[k], k);
        if (p.inflate != null) c.inflate = +p.inflate; if (p.uvScale != null) { if (+p.uvScale > 0 && +p.uvScale !== 1) c.uvScale = +p.uvScale; else delete c.uvScale; } if (p.mirror != null) c.mirror = !!p.mirror; if (p.visible != null) c.visible = !!p.visible;
        if (p.uv) c.uv = [p.uv[0] | 0, p.uv[1] | 0];
        if (p.reallocUV) { c.faces = Object.fromEntries(FACES.map((f) => [f, [0, 0, 0, 0]])); doc.invalidate(); c.uv = doc.allocUV(uvSize(c)); }
        refreshFaces(c); doc.invalidate();
        if (p.bone) doc.reparent(c, bone(p.bone, doc).id);
        if (p.name) c.name = safeName(p.name);
        return cubeInfo(c);
      });
    },
    remove(name) { return mut('model', (doc) => { const n = doc.cubes().find((c) => c.name === name) || bones(doc).find((b) => b.name === name) || fail(`Нет узла «${name}»`); const list = doc.listOf(n.id); list.splice(list.indexOf(n), 1); doc.selected = null; }); },
    removeBone(name) { return mut('model', (doc) => { const n = bone(name, doc), list = doc.listOf(n.id); list.splice(list.indexOf(n), 1); doc.selected = null; }); },
    removeCube(name) { return mut('model', (doc) => { const n = cube(name, doc), list = doc.listOf(n.id); list.splice(list.indexOf(n), 1); doc.selected = null; }); },

    /* ---------- текстура ---------- */
    textureSize() { return [D().W, D().H]; },
    resizeTexture(W, H) { return mut('tex', (doc) => { if (W < doc.W || H < doc.H) fail('Текстуру можно только увеличивать (развёртки хранятся в пикселях)'); doc.resizeTex(W, H); }); },
    faceRect(cubeName, face) { return rect(cube(cubeName), face); },
    /** Пиксели грани строками: { x, y, w, h, rows: [['#rrggbb' | null, ...], ...] } */
    getFace(cubeName, face) {
      const doc = D(), r = rect(cube(cubeName, doc), face), d = doc.img.data, rows = [];
      for (let y = 0; y < r.h; y++) { const row = []; for (let x = 0; x < r.w; x++) { const k = ((r.y + y) * doc.W + r.x + x) * 4; row.push(d[k + 3] ? toHex({ r: d[k], g: d[k + 1], b: d[k + 2], a: d[k + 3] }) : null); } rows.push(row); }
      return { ...r, rows };
    },
    /** Заливка грани или её части. o: {x, y, w, h — в координатах грани, noise — разброс яркости в %} */
    fillFace(cubeName, face, col, o = {}) {
      return mut('tex', (doc) => {
        const r = rect(cube(cubeName, doc), face), c = color(col), x0 = o.x || 0, y0 = o.y || 0;
        for (let y = y0; y < Math.min(r.h, y0 + (o.h ?? r.h)); y++) for (let x = x0; x < Math.min(r.w, x0 + (o.w ?? r.w)); x++) if (x >= 0 && y >= 0) put(doc, r.x + x, r.y + y, jitter(c, o.noise));
      });
    },
    /** Пиксель-арт на грани: rows — строки символов, palette — {символ: цвет}; пробел и '.' пропускаются. */
    drawFace(cubeName, face, rows, palette, o = {}) {
      return mut('tex', (doc) => {
        const r = rect(cube(cubeName, doc), face), pal = Object.fromEntries(Object.entries(palette || {}).map(([k, v]) => [k, color(v)]));
        rows.forEach((row, y) => [...row].forEach((ch, x) => {
          if (ch === ' ' || ch === '.') return;
          if (!(ch in pal)) fail(`drawFace: символа «${ch}» нет в палитре`);
          const px = x + (o.x || 0), py = y + (o.y || 0);
          if (px >= 0 && py >= 0 && px < r.w && py < r.h) put(doc, r.x + px, r.y + py, jitter(pal[ch], o.noise));
        }));
      });
    },
    /** Заливает все грани куба одним цветом с затенением граней и лёгким шумом. */
    fillCube(cubeName, col) { return mut('tex', (doc) => { const c = cube(cubeName, doc); if (col == null) { for (const f of FACES) { const r = faceRect(c.faces[f]); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) put(doc, r.x + x, r.y + y, null); } } else { color(col); doc.fillCube(c, col.slice(0, 7)); } }); },
    getPixel(x, y) { const doc = D(), k = (y * doc.W + x) * 4, d = doc.img.data; return d[k + 3] ? toHex({ r: d[k], g: d[k + 1], b: d[k + 2], a: d[k + 3] }) : null; },
    setPixel(x, y, col) { return mut('tex', (doc) => put(doc, x | 0, y | 0, color(col))); },
    fillRect(x, y, w, h, col, o = {}) { return mut('tex', (doc) => { const c = color(col); for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) put(doc, xx, yy, jitter(c, o.noise)); }); },
    /** Шум яркости по закрашенным пикселям. o.cube — только один куб. */
    noise(amount = 6, o = {}) {
      return mut('tex', (doc) => {
        const d = doc.img.data;
        for (const r of rectsOf(doc, o.cube) || [{ x: 0, y: 0, w: doc.W, h: doc.H }]) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
          const k = (y * doc.W + x) * 4; if (!d[k + 3]) continue;
          const c = jitter({ r: d[k], g: d[k + 1], b: d[k + 2], a: d[k + 3] }, amount); d[k] = c.r; d[k + 1] = c.g; d[k + 2] = c.b;
        }
      });
    },
    /** Перекраска: h — сдвиг оттенка в градусах, s и l — от -100 до 100. o.cube — только один куб. */
    adjust(a = {}, o = {}) { return mut('tex', (doc) => { const src = new Uint8ClampedArray(doc.img.data); adjustHSL(src, doc.img.data, doc.W, doc.H, a.h || 0, (a.s || 0) / 100, (a.l || 0) / 100, rectsOf(doc, o.cube)); }); },
    replaceColor(from, to, o = {}) {
      return mut('tex', (doc) => {
        const a = color(from) || fail('replaceColor: from не может быть прозрачным'), b = color(to), d = doc.img.data, tol = (o.tolerance || 0) ** 2 * 3; let n = 0;
        for (const r of rectsOf(doc, o.cube) || [{ x: 0, y: 0, w: doc.W, h: doc.H }]) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
          const k = (y * doc.W + x) * 4; if (!d[k + 3]) continue;
          if ((d[k] - a.r) ** 2 + (d[k + 1] - a.g) ** 2 + (d[k + 2] - a.b) ** 2 <= tol) { put(doc, x, y, b); n++; }
        }
        return n;
      });
    },
    /** Список цветов текстуры по частоте: [['#rrggbb', количество], ...] */
    colors(o = {}) {
      const doc = D(), d = doc.img.data, m = new Map();
      for (const r of rectsOf(doc, o.cube) || [{ x: 0, y: 0, w: doc.W, h: doc.H }]) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const k = (y * doc.W + x) * 4; if (d[k + 3]) { const hx = toHex({ r: d[k], g: d[k + 1], b: d[k + 2] }); m.set(hx, (m.get(hx) || 0) + 1); } }
      return [...m.entries()].sort((p, q) => q[1] - p[1]).slice(0, o.limit || 32);
    },
    texturePNG() { return D().canvas.toDataURL('image/png'); },
    /** Заменяет текстуру картинкой. Если картинка меньше текстуры (например, текстура выросла под новые кубы), она кладётся в левый верхний угол без масштаба — развёртка в пикселях не сдвигается, остальное не трогается. o.scale: true — растянуть на всю текстуру. */
    async setTexturePNG(dataURL, o = {}) {
      const img = await loadImage(dataURL);
      return mut('tex', (doc) => {
        if (o.scale || img.width > doc.W || img.height > doc.H || (img.width === doc.W && img.height === doc.H)) return doc.setImage(img, [doc.W, doc.H]);
        doc.flush(); doc.ctx.clearRect(0, 0, img.width, img.height); doc.ctx.drawImage(img, 0, 0);
        doc.img = doc.ctx.getImageData(0, 0, doc.W, doc.H);
      });
    },

    /* ---------- анимации ---------- */
    listAnimations() { const doc = D(); return doc.animations.map((a) => animInfo(doc, a)); },
    /**
     * Создаёт или заменяет анимацию. spec: { name, length, loop: 'loop'|'once'|'hold',
     *   bones: { имяКости: { rotation: [[t, x, y, z, ease?], ...], position: [...], scale: [...] } } }
     * rotation — градусы, добавка к исходной позе; position — сдвиг; scale — множитель (1 = без изменений).
     */
    addAnimation(spec = {}) {
      return mut('anim', (doc) => {
        if (!spec.name) fail('addAnimation: нужно имя');
        const a = makeAnim(safeName(spec.name), Math.max(0.05, snapT(spec.length || 1)), ['loop', 'once', 'hold'].includes(spec.loop) ? spec.loop : 'loop');
        for (const [bn, tracks] of Object.entries(spec.bones || {})) {
          const b = bone(bn, doc);
          for (const [ch, keys] of Object.entries(tracks)) {
            if (!CHANNELS.includes(ch)) fail(`Канал «${ch}»: нужен один из ${CHANNELS.join(', ')}`);
            for (const k of keys) { if (!Array.isArray(k) || k.length < 4) fail(`Ключ ${JSON.stringify(k)}: нужен [t, x, y, z] или [t, x, y, z, ease]`); if (k[4] && !EASES.includes(k[4])) fail(`ease «${k[4]}»: ${EASES.join(', ')}`); if (k[0] < 0 || k[0] > a.length + 1e-6) fail(`Ключ в момент ${k[0]} вне длительности ${a.length}`); setKey(a, b.id, ch, k[0], v3(k.slice(1, 4), 'ключ'), k[4] || 'linear'); }
          }
        }
        doc.animations = doc.animations.filter((x) => x.name !== a.name); doc.animations.push(a); doc.animId = a.id;
        return animInfo(doc, a);
      });
    },
    removeAnimation(name) { return mut('anim', (doc) => { const a = anim(name, doc); doc.animations = doc.animations.filter((x) => x !== a); if (doc.animId === a.id) doc.animId = doc.animations[0]?.id || null; }); },
    selectAnimation(name) { const doc = D(); doc.animId = name ? anim(name, doc).id : null; host.changed(doc, new Set(['anim'])); },
    setAnimation(name, p = {}) { return mut('anim', (doc) => { const a = anim(name, doc); if (p.length) a.length = Math.max(0.05, snapT(p.length)); if (p.loop) a.loop = p.loop; if (p.name) a.name = safeName(p.name); }); },
    setKey(animName, boneName_, channel, t, value, ease) { return mut('anim', (doc) => { if (!CHANNELS.includes(channel)) fail(`Канал «${channel}»: ${CHANNELS.join(', ')}`); const a = anim(animName, doc); if (t < 0 || t > a.length + 1e-6) fail(`Момент ${t} вне длительности ${a.length}`); setKey(a, bone(boneName_, doc).id, channel, t, v3(value, 'value'), ease); }); },
    removeKey(animName, boneName_, t) { return mut('anim', (doc) => removeKeys(anim(animName, doc), bone(boneName_, doc).id, snapT(t))); },
    /** Типовые idle / walk / attack по именам костей (head, *arm*, *leg*, *wing*). */
    generateAnimations() { return mut('anim', (doc) => { const made = defaultAnimations(doc).filter((x) => !doc.animations.some((y) => y.name === x.name)); doc.animations.push(...made); if (made.length) doc.animId ||= made[0].id; return made.map((a) => a.name); }); },

    /* ---------- просмотр и экспорт ---------- */
    views() { return Object.keys(VIEWS); },
    /** Картинка модели: { width, height, data: RGBA }. opts: view | yaw/pitch, size, anim (имя), time, background. */
    render(opts = {}) { const doc = D(); return renderModel(doc, { ...opts, anim: opts.anim ? anim(opts.anim, doc) : null }); },
    exportBB() { return exportBB(D()); },
    exportYAML(o = {}) { const doc = D(); return mythicYAML({ display: doc.name, health: 20, damage: 4, speed: 0.25, scale: 1, silent: true, ...o, id: doc.name, type: o.type || doc.mobType }); },
    project() { return D().toJSON(); },
    async loadProject(o) { const doc = D(); if (!o || !o.children || !o.W) fail('loadProject: это не проект редактора'); await doc.load(o); host.changed(doc, new Set(['model', 'tex', 'anim'])); },
  };
  return api;
}

const HELP = `editor — API редактора. Полное описание: CLAUDE.md в корне проекта.
Сведения:   info()  mobs()  views()  help()
Модель:     loadMob(id,{vanilla})  newModel({texture:[W,H],name})  setName(name)
            addBone({name,parent,origin,rotation})  addCube({name,bone,from,size,origin,rotation,inflate,color,uvScale})
            setBone(name,{origin,rotation,move,parent,visible,name})  setCube(name,{from,size,origin,rotation,inflate,uv,uvScale,reallocUV,bone,name})
            removeBone(name)  removeCube(name)
Текстура:   textureSize()  resizeTexture(W,H)  faceRect(cube,face)  getFace(cube,face)
            fillFace(cube,face,color,{x,y,w,h,noise})  drawFace(cube,face,rows,palette,{x,y,noise})  fillCube(cube,color)
            getPixel(x,y)  setPixel(x,y,color)  fillRect(x,y,w,h,color,{noise})
            noise(amount,{cube})  adjust({h,s,l},{cube})  replaceColor(from,to,{tolerance,cube})  colors({cube,limit})
            texturePNG()  await setTexturePNG(dataURL)
Анимации:   listAnimations()  addAnimation({name,length,loop,bones:{bone:{rotation:[[t,x,y,z,ease?]],position,scale}}})
            setKey(anim,bone,channel,t,[x,y,z],ease)  removeKey(anim,bone,t)  setAnimation(name,{length,loop,name})
            removeAnimation(name)  selectAnimation(name)  generateAnimations()
Просмотр:   render({view,size,anim,time,background})  exportBB()  exportYAML({...})  project()  await loadProject(obj)
Прочее:     batch(fn)  undo()  redo()
Грани: north (перёд), south, east (+X, правая сторона моба), west, up, down. Координаты грани — от её левого верхнего угла на текстуре.`;
void boxUVSize; void DEF; void round;
