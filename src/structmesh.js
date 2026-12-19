// Общее для блоков: формат построек, массив текстур, жадная сборка граней. Пользуются «Структуры» (structpanel.js) и лаборатория (lab/view.js).
import * as THREE from 'three';
import { colorOf, parseState, shapeOf, NATURAL, TRANSPARENT, GLOW } from './structblocks.js';
import { savedAtlas } from './structatlas.js';

const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';

export const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], uv: [2, 1], flip: true },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], uv: [2, 1] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], uv: [0, 2] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], uv: [0, 2] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], uv: [0, 1] },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], uv: [0, 1], flip: true },
];
const FULL_BOX = [[0, 0, 0, 1, 1, 1]];
/** Затенение граней как в Minecraft: восток/запад 0.6, верх 1, низ 0.5, юг/север 0.8 (порядок FACES). */
export const SHADE = [0.6, 0.6, 1, 0.5, 0.8, 0.8];
export const rgbOf = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

/** Растущие типизированные буферы одного материала: позиция, uv в блоках, цвет, слой текстуры. */
export class Buf {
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
export function blockMaterial(kind, clip) {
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
export function arrayTexture(img, meta) {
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
export function noiseTexture() {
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
export async function loadVariant(file) {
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

/** Вид блоков палитры: форма, прозрачность, слои текстур или цвет. */
export function paletteInfo(palette, atlas) {
  return palette.map((entry) => {
    const br = entry.indexOf('[');
    const name = br < 0 ? entry : entry.slice(0, br);
    const props = parseState(entry);
    const shape = shapeOf(name, props), transparent = TRANSPARENT.test(name);
    const tiles = atlas ? atlas.blocks[name] : null;
    const cutout = tiles ? [tiles.up, tiles.down, tiles.side].some((t) => atlas.cutout[t]) : false;
    return { name, props, shape, transparent, tiles, glow: GLOW.test(name), natural: NATURAL.has(name),
      full: shape === null && !transparent && !cutout, rgb: tiles ? [1, 1, 1] : rgbOf(colorOf(name)) };
  });
}

/**
 * Геометрия блоков. cur: { pal, grid, at, n, x, y, z, p, box }; vis — видимые номера палитры; kept — клетки внутри срезов.
 * Целые блоки сливаются в большие квады (текстура повторяется), остальные формы — по квадам. Возвращает буферы { opaque, glass, glow }.
 */
export function meshBlocks(cur, vis, kept, atlas) {
  const { pal, grid, at, n, box } = cur;
  const occ = pal.map((P, i) => vis[i] && P.full);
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
  return parts;
}

/** Атлас текстур: локальный (public/vanilla/structures) или собранный в этом браузере; null — текстур нет, блоки рисуются цветами. */
export async function readAtlas() {
  try {
    const res = await fetch(BASE + 'vanilla/structures/textures.json');
    const meta = await res.json();   // нет файла — dev-сервер отдаёт index.html, разбор падает
    const img = new Image(); img.src = BASE + 'vanilla/structures/textures.png'; await img.decode();
    return { ...meta, tex: arrayTexture(img, meta), from: 'local' };
  } catch {
    const saved = await savedAtlas();
    if (saved) try { return { ...saved.meta, tex: arrayTexture(await createImageBitmap(saved.png), saved.meta), from: 'device' }; } catch { /* испорчен — рисуем цветами */ }
  }
  return null;
}
