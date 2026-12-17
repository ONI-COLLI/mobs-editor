// Вкладка «Структуры»: постройки плагина MoggersAbyss по блокам — деревни, кладбища, шахты, башня, станция, алтарь…
// Данные выгружает из настоящих генераторов плагина tools/structures/build.py (StructureExport.java) в public/structures:
// index.json (список, откуда взято, где появляется) и по файлу .bin на вариант (палитра + координаты, gzip).
// Текстуры блоков берутся из public/vanilla/structures (атлас из клиента Minecraft, не публикуется) —
// без них, например на опубликованном сайте, блоки рисуются приблизительными цветами.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { store } from './state.js';
import { h, toast } from './util.js';
import { icon } from './icons.js';
import { colorOf, parseState, shapeOf, NATURAL, TRANSPARENT, GLOW } from './structblocks.js';
import { buildAtlas, webAssets, savedAtlas, saveAtlas, forgetAtlas } from './structatlas.js';

const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';
/** Подземные постройки: порода вокруг скрыта сразу. */
const UNDERGROUND = new Set(['mine', 'rooms']);
/** Срез по высоте сразу после загрузки (слоёв от низа): у комнат шахт потолок закрывает всё внутри. */
const FLOOR_CUT = { rooms: 7 };
const VIEWS = [['iso', 'Изо'], ['front', 'Спереди'], ['right', 'Сбоку'], ['top', 'Сверху']];
const DIRS = { front: [0, 0.18, -1], right: [1, 0.18, 0], top: [0.001, 1, 0.001], iso: [1, 0.75, 1.15] };

const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], uv: [2, 1], flip: true },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], uv: [2, 1] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], uv: [0, 2] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], uv: [0, 2] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], uv: [0, 1] },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], uv: [0, 1], flip: true },
];
const FULL_BOX = [[0, 0, 0, 1, 1, 1]];
/** Затенение граней как в Minecraft: восток/запад 0.6, верх 1, низ 0.5, юг/север 0.8 (порядок FACES). */
const SHADE = [0.6, 0.6, 1, 0.5, 0.8, 0.8];
const rgbOf = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

/** Растущие типизированные буферы одного материала: позиция, uv в блоках, цвет, слой текстуры. */
class Buf {
  constructor() { this.v = 0; this.cap = 0; this.grow(4096); }
  grow(cap) {
    const pos = new Float32Array(cap * 3), uv = new Float32Array(cap * 2), col = new Float32Array(cap * 3), lay = new Float32Array(cap);
    const idx = new Uint32Array(cap * 1.5);
    if (this.pos) { pos.set(this.pos); uv.set(this.uv); col.set(this.col); lay.set(this.lay); idx.set(this.idx); }
    Object.assign(this, { pos, uv, col, lay, idx, cap });
  }
  /** Квад грани `f` коробки q = [x0,y0,z0,x1,y1,z1] (мировые координаты); uv — в блоках, текстура повторяется. */
  quad(q, f, c, layer) {
    if (this.v + 4 > this.cap) this.grow(this.cap * 2);
    const v = this.v, i6 = (v / 4) * 6;
    for (let k = 0; k < 4; k++) {
      const C = f.c[k], o = v + k;
      const x = C[0] ? q[3] : q[0], y = C[1] ? q[4] : q[1], z = C[2] ? q[5] : q[2];
      this.pos[o * 3] = x; this.pos[o * 3 + 1] = y; this.pos[o * 3 + 2] = z;
      const u = f.uv[0] === 0 ? x : f.uv[0] === 1 ? y : z, w = f.uv[1] === 0 ? x : f.uv[1] === 1 ? y : z;
      this.uv[o * 2] = f.flip ? -u : u; this.uv[o * 2 + 1] = w;
      this.col[o * 3] = c[0]; this.col[o * 3 + 1] = c[1]; this.col[o * 3 + 2] = c[2];
      this.lay[o] = layer;
    }
    this.idx[i6] = v; this.idx[i6 + 1] = v + 1; this.idx[i6 + 2] = v + 2; this.idx[i6 + 3] = v; this.idx[i6 + 4] = v + 2; this.idx[i6 + 5] = v + 3;
    this.v += 4;
  }
  geometry() {
    if (!this.v) return null;
    const n = this.v, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2));
    g.setAttribute('tint', new THREE.BufferAttribute(this.col.slice(0, n * 3), 3));
    g.setAttribute('layer', new THREE.BufferAttribute(this.lay.slice(0, n), 1));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.idx.slice(0, n * 1.5) : Uint16Array.from(this.idx.subarray(0, n * 1.5)), 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** Материал блоков: слой массива текстур, uv повторяется по блокам (fract), mip-уровни по настоящим производным. */
function blockMaterial(kind, clip) {
  return new THREE.ShaderMaterial({
    clipping: true, clippingPlanes: clip,
    transparent: kind === 'glass', depthWrite: kind !== 'glass', side: kind === 'glass' ? THREE.DoubleSide : THREE.FrontSide,
    uniforms: { map: { value: null }, alphaTest: { value: kind === 'glass' ? 0.02 : 0.5 }, opacity: { value: 1 } },
    vertexShader: `
      attribute vec3 tint; attribute float layer;
      varying vec2 vUv; varying vec3 vTint; flat varying float vLayer;
      #include <clipping_planes_pars_vertex>
      void main() {
        vUv = uv; vTint = tint; vLayer = layer;
        #include <begin_vertex>
        #include <project_vertex>
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `
      precision highp sampler2DArray;
      uniform sampler2DArray map; uniform float alphaTest; uniform float opacity;
      varying vec2 vUv; varying vec3 vTint; flat varying float vLayer;
      #include <clipping_planes_pars_fragment>
      void main() {
        #include <clipping_planes_fragment>
        vec4 t = textureGrad(map, vec3(fract(vUv), vLayer), dFdx(vUv), dFdy(vUv));
        if (t.a < alphaTest) discard;
        gl_FragColor = vec4(t.rgb * vTint, t.a * opacity);
      }`,
  });
}

/** Массив текстур 16×16 из атласа (картинка cols×rows тайлов): слой на тайл, mip-уровни, строки снизу вверх. */
function arrayTexture(img, meta) {
  const T = meta.tile, L = meta.cols * meta.rows;
  const c = document.createElement('canvas'); c.width = meta.cols * T; c.height = meta.rows * T;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const src = g.getImageData(0, 0, c.width, c.height).data, data = new Uint8Array(T * T * 4 * L);
  for (let l = 0; l < L; l++) {
    const cx = (l % meta.cols) * T, cy = Math.floor(l / meta.cols) * T;
    for (let y = 0; y < T; y++) {
      const from = ((cy + y) * c.width + cx) * 4;
      data.set(src.subarray(from, from + T * 4), (l * T * T + (T - 1 - y) * T) * 4);
    }
  }
  return texArray(data, T, L);
}
function texArray(data, T, L) {
  const tex = new THREE.DataArrayTexture(data, T, T, L);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}
/** Без текстур игры: один слой светлого шума 16×16, цвет даёт палитра. */
function noiseTexture() {
  const d = new Uint8Array(16 * 16 * 4);
  for (let i = 0; i < 256; i++) { const v = 205 + Math.floor(Math.random() * 50); d.set([v, v, v, 255], i * 4); }
  return texArray(d, 16, 1);
}

function hash(x, y, z) {
  let q = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  q = Math.imul(q ^ (q >>> 13), 1274126177);
  return ((q ^ (q >>> 16)) >>> 0) / 4294967295;
}

/** Файл варианта: "MST1", длина JSON, JSON {palette}, n, int16 x[n] y[n] z[n], uint16 p[n]; весь файл — gzip. */
async function loadVariant(file) {
  const res = await fetch(BASE + 'structures/' + file);
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  let buf = new Uint8Array(await res.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  if (String.fromCharCode(...buf.subarray(0, 4)) !== 'MST1') throw new Error(file + ': неизвестный формат');
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const len = dv.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(buf.subarray(8, 8 + len)));
  let off = 8 + len + ((4 - (len % 4)) % 4);
  const n = dv.getUint32(off, true); off += 4;
  const arr = (T) => { const a = new T(buf.buffer.slice(buf.byteOffset + off, buf.byteOffset + off + n * 2)); off += n * 2; return a; };
  return { palette: head.palette, n, x: arr(Int16Array), y: arr(Int16Array), z: arr(Int16Array), p: arr(Uint16Array) };
}

/** opts.only — показывать в списке одну постройку (раздел «Данжи»): её выбирает el.show(id). */
export function structurePanel(opts = {}) {
  let only = opts.only || null;
  let index = null, atlas = null, gl = null, cur = null, sel = store.get('struct.sel', null), loading = 0;
  const hidden = new Set();
  const cut = { top: Infinity, x: Infinity, z: Infinity };

  const list = h('div', { class: 'st-list' }, h('div', { class: 'hint' }, 'Загрузка списка…'));
  const title = h('div', { class: 'st-title' }, 'Структуры');
  const sub = h('div', { class: 'st-sub hint' });
  const canvasBox = h('div', { class: 'st-canvas' });
  const tip = h('div', { class: 'st-tip', hidden: true });
  const busy = h('div', { class: 'st-busy', hidden: true });
  const texNote = h('div', { class: 'hint' });
  const rock = h('input', { type: 'checkbox', checked: true, onchange: () => setNatural(rock.checked) });
  const facts = h('div', { class: 'st-facts' });
  const legend = h('div', { class: 'st-legend' });
  const search = h('input', { type: 'text', class: 'st-search', placeholder: 'Найти блок', oninput: () => filterLegend() });
  const sliders = {};
  const slider = (key, label) => {
    const val = h('span', { class: 'val st-val' });
    const inp = h('input', { type: 'range', min: 0, max: 1, step: 1, value: 1, oninput: () => { updateCut(); clearTimeout(slider.t); slider.t = setTimeout(rebuild, 250); } });
    sliders[key] = { inp, val };
    return h('label', { class: 'row', title: 'Блоки дальше среза скрываются — видно, что внутри' }, h('span', { class: 'st-lbl' }, label), inp, val);
  };
  const info = h('div', { class: 'st-info' },
    facts,
    h('div', { class: 'sect' }, 'Срезы'),
    slider('top', 'Высота'), slider('x', 'По X'), slider('z', 'По Z'),
    h('label', { class: 'row', title: 'Камень, глубинный сланец, скалк и другая природная порода вокруг постройки' }, rock, 'Порода'),
    h('div', { class: 'sect' }, 'Блоки'),
    h('div', { class: 'row' }, search,
      h('button', { class: 'btn small', title: 'Показать все блоки', onclick: () => setAll(true) }, icon('eye', 12)),
      h('button', { class: 'btn small', title: 'Скрыть все блоки', onclick: () => setAll(false) }, icon('close', 12))),
    legend, texNote);
  const bar = h('div', { class: 'st-bar' },
    h('div', { class: 'st-head' }, title, sub),
    h('div', { class: 'row', style: { flexWrap: 'wrap', gap: '4px' } },
      ...VIEWS.map(([id, name]) => h('button', { class: 'btn small', onclick: () => fit(id) }, name)),
      h('button', { class: 'btn small', title: 'На весь экран', onclick: () => (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.()) }, icon('fit', 12))));
  // контейнер снаружи: @container перестраивает раскладку в узкой панели и на телефоне
  const el = h('div', { class: 'st-wrap' }, h('div', { class: 'st' }, list,
    h('div', { class: 'st-main' }, bar, h('div', { class: 'st-body' }, h('div', { class: 'st-view' }, canvasBox, tip, busy), info))));

  const setBusy = (text) => { busy.hidden = !text; if (text) busy.textContent = text; };

  // ---------- список ----------
  async function loadIndex() {
    try {
      const res = await fetch(BASE + 'structures/index.json');
      if (!res.ok) throw new Error(res.status);
      index = await res.json();
    } catch {
      list.replaceChildren(h('div', { class: 'hint' }, 'Нет данных структур. Соберите их: python tools/structures/build.py --module <папка MoggersAbyss>'));
      return;
    }
    renderList();
    const [sid, vid] = only ? [only, null] : (sel || '').split('/');
    const s = index.structures.find((q) => q.id === sid) || index.structures[0];
    select(s, s.variants.find((q) => q.id === vid) || s.variants[0]);
  }
  function renderList() {
    const open = store.get('struct.open', {});
    list.replaceChildren(h('div', { class: 'sect' }, only ? 'Варианты' : 'MoggersAbyss'), ...index.structures.filter((s) => !only || s.id === only).map((s) => {
      const isOpen = only ? true : open[s.id] ?? (sel || '').startsWith(s.id + '/');
      const body = h('div', { class: 'st-vars', hidden: !isOpen }, ...s.variants.map((v) => h('button', {
        class: 'st-var' + (sel === `${s.id}/${v.id}` ? ' active' : ''), title: v.note, onclick: () => select(s, v),
      }, h('span', null, v.title), h('small', null, v.size.join('×')))));
      const head = h('button', { class: 'st-group' + (isOpen ? ' open' : ''), onclick: () => {
        body.hidden = !body.hidden; head.classList.toggle('open', !body.hidden);
        store.set('struct.open', { ...store.get('struct.open', {}), [s.id]: !body.hidden });
      } }, icon('chevron', 12), h('span', null, s.title), h('em', null, s.variants.length));
      return h('div', null, head, body);
    }));
  }

  async function select(s, v) {
    sel = `${s.id}/${v.id}`; if (!only) store.set('struct.sel', sel);
    list.querySelectorAll('.st-var').forEach((b) => b.classList.remove('active'));
    renderList();
    title.textContent = `${s.title} — ${v.title}`;
    sub.textContent = v.note;
    facts.replaceChildren(
      h('div', { class: 'st-fact' }, h('b', null, 'Размер'), `${v.size[0]} × ${v.size[2]} блоков, высота ${v.size[1]}`),
      h('div', { class: 'st-fact' }, h('b', null, 'Блоков'), `${v.count.toLocaleString('ru')} видимых`),
      h('div', { class: 'st-fact' }, h('b', null, 'Где'), s.where),
      h('div', { class: 'st-fact' }, h('b', null, 'Код'), h('code', null, s.source)),
      h('div', { class: 'st-fact hint' }, s.note));
    if (!gl) return;
    const token = ++loading;
    setBusy('Загрузка…');
    try {
      const data = await loadVariant(v.file);
      if (token !== loading) return;
      setBusy('Сборка…');
      await new Promise((r) => setTimeout(r, 16));
      cur = prepare(data, s);
      hidden.clear();
      rock.checked = !UNDERGROUND.has(s.id);
      if (!rock.checked) for (const P of cur.pal) if (P.natural) hidden.add(P.name);
      setupSliders();
      if (FLOOR_CUT[s.id]) { sliders.top.inp.value = cur.box.minY + FLOOR_CUT[s.id]; updateCut(); }
      fillLegend();
      rebuild();
      fit('iso');
    } catch (e) {
      toast('Не удалось загрузить структуру: ' + e.message);
    } finally { if (token === loading) setBusy(''); }
  }

  // ---------- данные ----------
  function prepare(d) {
    const pal = d.palette.map((entry) => {
      const br = entry.indexOf('[');
      const name = br < 0 ? entry : entry.slice(0, br);
      const props = parseState(entry);
      const shape = shapeOf(name, props), transparent = TRANSPARENT.test(name);
      const tiles = atlas ? atlas.blocks[name] : null;
      const cutout = tiles ? [tiles.up, tiles.down, tiles.side].some((t) => atlas.cutout[t]) : false;
      return { name, props, shape, transparent, tiles, glow: GLOW.test(name), natural: NATURAL.has(name),
        full: shape === null && !transparent && !cutout, rgb: tiles ? [1, 1, 1] : rgbOf(colorOf(name)) };
    });
    let minX = 1e9, minY = 1e9, minZ = 1e9, maxX = -1e9, maxY = -1e9, maxZ = -1e9;
    const counts = new Map();
    for (let i = 0; i < d.n; i++) {
      const x = d.x[i], y = d.y[i], z = d.z[i];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      const nm = pal[d.p[i]].name; counts.set(nm, (counts.get(nm) || 0) + 1);
    }
    // Плотная сетка по габаритам: номер палитры + 1, 0 — пусто. Нужна для граней и для наведения.
    const W = maxX - minX + 1, H = maxY - minY + 1, D = maxZ - minZ + 1;
    const grid = new Uint16Array(W * H * D);
    const at = (x, y, z) => (x < minX || x > maxX || y < minY || y > maxY || z < minZ || z > maxZ ? -1 : ((y - minY) * D + (z - minZ)) * W + (x - minX));
    for (let i = 0; i < d.n; i++) grid[at(d.x[i], d.y[i], d.z[i])] = d.p[i] + 1;
    return { ...d, pal, counts, grid, at, box: { minX, minY, minZ, maxX, maxY, maxZ } };
  }

  // ---------- геометрия ----------
  // Целые блоки: жадное слияние — соседние одинаковые грани одной плоскости сливаются в один квад, текстура на нём
  // повторяется (uv в блоках, слой массива текстур). Блоки другой формы (ступени, плиты…) — по квадам.
  function rebuild() {
    if (!gl || !cur) return;
    const t0 = performance.now();
    for (const m of gl.meshes) { gl.scene.remove(m); m.geometry.dispose(); }
    gl.meshes = [];
    const { pal, grid, at, n, box } = cur;
    const vis = pal.map((P) => !hidden.has(P.name));
    const occ = pal.map((P, i) => vis[i] && P.full);
    const kept = (x, y, z) => y < cut.top && x < cut.x && z < cut.z;
    const parts = { opaque: new Buf(), glass: new Buf(), glow: new Buf() };
    // ключ грани: вид материала, слой текстуры, цвет — одинаковые ключи сливаются
    const keyOf = new Map(), keys = [null];
    const faceKey = pal.map((P) => FACES.map((f) => {
      const layer = !atlas ? 0 : !P.tiles ? atlas.white : f.n[1] === 1 ? P.tiles.up : f.n[1] === -1 ? P.tiles.down : P.tiles.side;
      const kind = P.transparent ? 'glass' : P.glow ? 'glow' : 'opaque';
      const shade = P.glow ? 1 : SHADE[FACES.indexOf(f)];
      const s = `${kind}|${layer}|${P.rgb.join(',')}|${shade}`;
      if (!keyOf.has(s)) { keyOf.set(s, keys.length); keys.push({ buf: parts[kind], layer, c: P.rgb.map((v) => v * shade) }); }
      return keyOf.get(s);
    }));
    const size = [box.maxX - box.minX + 1, box.maxY - box.minY + 1, box.maxZ - box.minZ + 1], min = [box.minX, box.minY, box.minZ];
    const pos = [0, 0, 0], q = [0, 0, 0, 0, 0, 0];
    FACES.forEach((f, fi) => {
      const d = f.n[0] ? 0 : f.n[1] ? 1 : 2, a = d === 0 ? 1 : 0, b = d === 2 ? 1 : 2, s = f.n[d];
      const NA = size[a], NB = size[b], mask = new Int32Array(NA * NB);
      for (let t = 0; t < size[d]; t++) {
        mask.fill(0);
        let any = false;
        for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) {
          pos[d] = min[d] + t; pos[a] = min[a] + i; pos[b] = min[b] + j;
          const g = grid[at(pos[0], pos[1], pos[2])];
          if (!g) continue;
          const p = g - 1, P = pal[p];
          if (!vis[p] || P.shape !== null || !kept(pos[0], pos[1], pos[2])) continue;
          pos[d] += s;
          const k = kept(pos[0], pos[1], pos[2]) ? at(pos[0], pos[1], pos[2]) : -1;
          const nq = k < 0 ? 0 : grid[k];
          if (nq && (occ[nq - 1] || (P.transparent && nq - 1 === p))) continue;
          mask[i + j * NA] = faceKey[p][fi]; any = true;
        }
        if (!any) continue;
        for (let j = 0; j < NB; j++) for (let i = 0; i < NA;) {
          const k = mask[i + j * NA];
          if (!k) { i++; continue; }
          let w = 1; while (i + w < NA && mask[i + w + j * NA] === k) w++;
          let hh = 1;
          grow: for (; j + hh < NB; hh++) for (let x = 0; x < w; x++) if (mask[i + x + (j + hh) * NA] !== k) break grow;
          for (let y = 0; y < hh; y++) mask.fill(0, i + (j + y) * NA, i + w + (j + y) * NA);
          q[d] = min[d] + t; q[d + 3] = q[d] + 1;
          q[a] = min[a] + i; q[a + 3] = q[a] + w; q[b] = min[b] + j; q[b + 3] = q[b] + hh;
          const K = keys[k]; K.buf.quad(q, f, K.c, K.layer);
          i += w;
        }
      }
    });
    // блоки не целой формы — по одному квадрату на видимую грань коробки
    for (let i = 0; i < n; i++) {
      const p = cur.p[i], P = pal[p];
      if (!vis[p] || P.shape === null) continue;
      const x = cur.x[i], y = cur.y[i], z = cur.z[i];
      if (!kept(x, y, z)) continue;
      for (const bx of P.shape) {
        FACES.forEach((f, fi) => {
          const edge = f.n[0] === 1 ? bx[3] >= 1 : f.n[0] === -1 ? bx[0] <= 0 : f.n[1] === 1 ? bx[4] >= 1
            : f.n[1] === -1 ? bx[1] <= 0 : f.n[2] === 1 ? bx[5] >= 1 : bx[2] <= 0;
          if (edge) {
            const nx = x + f.n[0], ny = y + f.n[1], nz = z + f.n[2];
            const k = kept(nx, ny, nz) ? at(nx, ny, nz) : -1;
            const nq = k < 0 ? 0 : grid[k];
            if (nq && (occ[nq - 1] || (P.transparent && nq - 1 === p))) return;
          }
          q[0] = x + bx[0]; q[1] = y + bx[1]; q[2] = z + bx[2]; q[3] = x + bx[3]; q[4] = y + bx[4]; q[5] = z + bx[5];
          const K = keys[faceKey[p][fi]]; K.buf.quad(q, f, K.c, K.layer);
        });
      }
    }
    let tris = 0;
    for (const k in parts) {
      const g = parts[k].geometry();
      if (!g) continue;
      tris += g.index.count / 3;
      const m = new THREE.Mesh(g, gl.mats[k]);
      if (k === 'glass') m.renderOrder = 2;
      gl.scene.add(m); gl.meshes.push(m);
    }
    gl.stats = { tris, ms: Math.round(performance.now() - t0) };
    updateCut();
    draw();
  }

  // ---------- срезы и блоки ----------
  function setupSliders() {
    const { minX, minY, minZ, maxX, maxY, maxZ } = cur.box;
    for (const [k, lo, hi] of [['top', minY, maxY + 1], ['x', minX, maxX + 1], ['z', minZ, maxZ + 1]]) {
      Object.assign(sliders[k].inp, { min: lo + 1, max: hi }); sliders[k].inp.value = hi;
    }
    updateCut();
  }
  function updateCut() {
    if (!cur) return;
    const { maxX, maxY, maxZ } = cur.box;
    const lim = { top: maxY + 1, x: maxX + 1, z: maxZ + 1 }, ax = { top: 'y', x: 'x', z: 'z' };
    for (const k in sliders) {
      const v = +sliders[k].inp.value;
      cut[k] = v >= lim[k] ? Infinity : v;
      sliders[k].val.textContent = cut[k] === Infinity ? 'нет' : `${ax[k]} < ${v}`;
      // плоскости дают мгновенный отклик, пока тянут ползунок; потом геометрия пересобирается
      if (gl) gl.planes[k].constant = cut[k] === Infinity ? 1e6 : v + 0.01;
    }
    draw();
  }
  function fillLegend() {
    const entries = [...cur.counts.entries()].sort((a, b) => b[1] - a[1]);
    legend.replaceChildren(...entries.map(([name, cnt]) => {
      const cb = h('input', { type: 'checkbox', checked: !hidden.has(name), onchange: () => { cb.checked ? hidden.delete(name) : hidden.add(name); soon(); } });
      return h('label', { class: 'st-mat' }, cb, h('i', { style: { background: '#' + colorOf(name).toString(16).padStart(6, '0') } }), h('span', null, name), h('small', null, cnt.toLocaleString('ru')));
    }));
    legend.querySelectorAll('.st-mat').forEach((l, i) => { l.dataset.name = entries[i][0]; });
    filterLegend();
  }
  function filterLegend() {
    const q = search.value.trim().toLowerCase();
    legend.querySelectorAll('.st-mat').forEach((l) => { l.hidden = !!q && !l.dataset.name.includes(q); });
  }
  function setAll(on, filter = () => true) {
    if (!cur) return;
    for (const name of cur.counts.keys()) if (filter(name)) (on ? hidden.delete(name) : hidden.add(name));
    legend.querySelectorAll('.st-mat').forEach((l) => { l.querySelector('input').checked = !hidden.has(l.dataset.name); });
    soon();
  }
  const setNatural = (on) => setAll(on, (n) => NATURAL.has(n));
  let soonT = 0;
  function soon() { clearTimeout(soonT); soonT = setTimeout(() => { setBusy('Пересборка…'); setTimeout(() => { rebuild(); setBusy(''); }, 16); }, 120); }

  // ---------- сцена ----------
  function initGL() {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.localClippingEnabled = true;
    renderer.domElement.className = 'st-gl';
    canvasBox.append(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0d10);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 6000);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.screenSpacePanning = true; controls.zoomToCursor = true;
    controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    // свет не нужен: затенение граней — в цвете вершин (SHADE), как в игре
    const planes = { top: new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6), x: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e6), z: new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e6) };
    const clip = Object.values(planes);
    const mats = { opaque: blockMaterial('opaque', clip), glass: blockMaterial('glass', clip), glow: blockMaterial('glow', clip) };
    const highlight = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 1.02, 1.02)), new THREE.LineBasicMaterial({ color: 0xffe14d, depthTest: false }));
    highlight.renderOrder = 10; highlight.visible = false; scene.add(highlight);
    gl = { renderer, scene, camera, controls, planes, mats, highlight, meshes: [], r: 20 };
    controls.addEventListener('change', draw);
    new ResizeObserver(draw).observe(canvasBox);
    const cv = renderer.domElement;
    cv.addEventListener('pointermove', (ev) => { if (!ev.buttons) hover(ev); });
    cv.addEventListener('pointerleave', () => hover(null));
    cv.addEventListener('dblclick', (ev) => {
      const r = pick(ev); if (!r) return;
      const off = camera.position.clone().sub(controls.target);
      const p = new THREE.Vector3(r.x + 0.5, r.y + 0.5, r.z + 0.5);
      controls.target.copy(p); camera.position.copy(p).add(off.setLength(Math.max(6, off.length() * 0.35))); controls.update();
    });
  }
  function draw() {
    if (!gl) return;
    const w = canvasBox.clientWidth, hh = canvasBox.clientHeight;
    if (!w || !hh) return;
    const { renderer, camera } = gl;
    const pr = renderer.getPixelRatio();
    if (renderer.domElement.width !== Math.floor(w * pr) || renderer.domElement.height !== Math.floor(hh * pr)) {
      renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
    }
    renderer.render(gl.scene, camera);
  }
  function fit(name) {
    if (!gl || !cur) return;
    const { minX, minY, minZ, maxX, maxY, maxZ } = cur.box;
    const c = new THREE.Vector3((minX + maxX + 1) / 2, (minY + maxY + 1) / 2, (minZ + maxZ + 1) / 2);
    const r = Math.max(maxX - minX, maxY - minY, maxZ - minZ) * 0.5 + 2;
    const d = (r / Math.sin(THREE.MathUtils.degToRad(gl.camera.fov / 2))) * 0.9;
    gl.controls.target.copy(c);
    gl.camera.position.copy(c).add(new THREE.Vector3(...DIRS[name]).normalize().multiplyScalar(d));
    gl.camera.near = Math.max(0.05, d / 2000); gl.camera.far = d * 20; gl.camera.updateProjectionMatrix();
    gl.r = r; gl.controls.update(); draw();
  }

  // ---------- наведение: луч по сетке блоков ----------
  function pick(ev) {
    if (!cur) return null;
    const rect = gl.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, gl.camera);
    const { minX, minY, minZ, maxX, maxY, maxZ } = cur.box;
    const box = new THREE.Box3(new THREE.Vector3(minX, minY, minZ), new THREE.Vector3(maxX + 1, maxY + 1, maxZ + 1));
    const o = ray.ray.origin.clone(), dir = ray.ray.direction;
    if (!box.containsPoint(o)) { const hit = ray.ray.intersectBox(box, new THREE.Vector3()); if (!hit) return null; o.copy(hit).addScaledVector(dir, 1e-4); }
    let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
    const sx = Math.sign(dir.x), sy = Math.sign(dir.y), sz = Math.sign(dir.z);
    const td = (d) => (d ? Math.abs(1 / d) : Infinity);
    const dx = td(dir.x), dy = td(dir.y), dz = td(dir.z);
    const first = (p, i, s, d) => (s > 0 ? (i + 1 - p) * d : s < 0 ? (p - i) * d : Infinity);
    let tx = first(o.x, x, sx, dx), ty = first(o.y, y, sy, dy), tz = first(o.z, z, sz, dz);
    for (let step = 0; step < 4000; step++) {
      const k = cur.at(x, y, z);
      if (k < 0) return null;
      const q = cur.grid[k];
      if (q && !hidden.has(cur.pal[q - 1].name) && y < cut.top && x < cut.x && z < cut.z) return { x, y, z, P: cur.pal[q - 1] };
      if (tx < ty && tx < tz) { x += sx; tx += dx; } else if (ty < tz) { y += sy; ty += dy; } else { z += sz; tz += dz; }
    }
    return null;
  }
  let hoverRaf = 0, lastEv = null;
  function hover(ev) {
    lastEv = ev;
    if (hoverRaf) return;
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0;
      const r = lastEv && pick(lastEv);
      gl.highlight.visible = !!r; tip.hidden = !r;
      if (r) {
        gl.highlight.position.set(r.x + 0.5, r.y + 0.5, r.z + 0.5);
        const props = Object.entries(r.P.props).map(([k, v]) => `${k}=${v}`).join(', ');
        tip.replaceChildren(h('b', null, r.P.name), h('div', null, `x ${r.x} · y ${r.y} · z ${r.z}`), props ? h('div', { class: 'hint' }, props) : null);
      }
      draw();
    });
  }

  // ---------- запуск: только когда вкладку открыли ----------
  // Текстуры: локальный атлас (public/vanilla/structures) → атлас, собранный в этом браузере из client.jar → цвета.
  let atlasFrom = null, noiseTex = null;
  async function loadAtlas() {
    atlas = null; atlasFrom = null;
    try {
      const res = await fetch(BASE + 'vanilla/structures/textures.json');
      const meta = await res.json();   // нет файла — dev-сервер отдаёт index.html, разбор падает
      const img = new Image(); img.src = BASE + 'vanilla/structures/textures.png'; await img.decode();
      atlas = { ...meta, tex: arrayTexture(img, meta) }; atlasFrom = 'local';
    } catch {
      const saved = await savedAtlas();
      if (saved) {
        try { atlas = { ...saved.meta, tex: arrayTexture(await createImageBitmap(saved.png), saved.meta) }; atlasFrom = 'device'; } catch { atlas = null; }
      }
    }
    applyTextures();
  }
  function applyTextures() {
    if (gl) {
      noiseTex ||= noiseTexture();
      for (const k in gl.mats) gl.mats[k].uniforms.map.value = atlas ? atlas.tex : noiseTex;
      gl.mats.glass.uniforms.opacity.value = atlas ? 1 : 0.42;
      if (cur) { cur = prepare(cur); rebuild(); }
    }
    const pickJar = h('input', { type: 'file', accept: '.jar,.zip', hidden: true, onchange: () => pickJar.files[0] && fromJar(pickJar.files[0]) });
    if (atlasFrom === 'local') texNote.replaceChildren(`Текстуры блоков — из клиента Minecraft (${atlas.source}), только на этом компьютере.`);
    else if (atlasFrom === 'device') texNote.replaceChildren(`Текстуры — из ${atlas.source}, хранятся только в этом браузере. `,
      h('button', { class: 'btn small', onclick: async () => { await forgetAtlas(); loadAtlas(); } }, 'Убрать'));
    else texNote.replaceChildren(
      'Блоки — приблизительными цветами: текстуры Minecraft сайт не хранит. ',
      h('button', { class: 'btn small', onclick: fromWeb }, 'Загрузить текстуры Minecraft'),
      ' — браузер возьмёт нужные файлы блоков последней версии игры из открытого зеркала ресурсов (misode/mcmeta на GitHub, ~1–2 МБ) '
        + 'и соберёт текстуры у вас; они останутся только в этом браузере. Или выберите свой клиент — ',
      h('code', null, '.minecraft/versions/<версия>/<версия>.jar'), ' ',
      h('button', { class: 'btn small', onclick: () => pickJar.click() }, 'Свой .jar…'), pickJar);
  }
  async function fromWeb() {
    let src;
    try { setBusy('Текстуры Minecraft…'); src = await webAssets(); }
    catch (e) { setBusy(''); toast('Зеркало ресурсов недоступно (' + e.message + '). Выберите свой .jar кнопкой «Свой .jar…».'); return; }
    await fromJar(src);
  }
  async function fromJar(file) {
    if (!index) return;
    try {
      setBusy('Текстуры из игры…');
      const a = await buildAtlas(file, index.blocks, (done, all) => setBusy(`Текстуры Minecraft: ${Math.round((100 * done) / all)}%`));
      await saveAtlas(a);
      await loadAtlas();
      toast(`Текстуры — ${a.meta.source}: ${Object.keys(a.meta.blocks).length} блоков`);
    } catch (e) {
      toast('Не удалось взять текстуры: ' + e.message);
    } finally { setBusy(''); }
  }

  // для замеров из консоли в режиме разработки: __struct.gl.renderer.info, __struct.rebuild()
  if (import.meta.env && import.meta.env.DEV) window.__struct = { get gl() { return gl; }, get cur() { return cur; }, get index() { return index; }, rebuild, select };
  let started = false;
  new ResizeObserver(async () => {
    if (started || !canvasBox.clientWidth || !canvasBox.clientHeight) return;
    started = true;
    setBusy('Загрузка…');
    initGL();
    await loadAtlas();
    await loadIndex();
  }).observe(canvasBox);
  /** Раздел «Данжи»: показать постройку id (первый вариант). */
  el.show = (id) => {
    only = id;
    if (!index) return;
    const s = index.structures.find((q) => q.id === id);
    if (s) select(s, s.variants[0]);
  };
  el.index = async () => { for (let i = 0; !index && i < 200; i++) await new Promise((r) => setTimeout(r, 50)); return index; };
  return el;
}
