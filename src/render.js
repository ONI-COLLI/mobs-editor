// Программный рендер модели в RGBA-буфер (ортографическая проекция, z-буфер).
// Не зависит от браузера и WebGL — им пользуются API агента и консольная утилита, чтобы «увидеть» результат.
import { cubeQuads, FACE_SHADE } from './model.js';
import { sample, restHidden } from './anim.js';
import { parseHex } from './util.js';

const RAD = Math.PI / 180;
// аффинные матрицы 3x4 построчно: [m00 m01 m02 tx, m10 ...]
const mul = (a, b) => {
  const o = new Array(12);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c];
    o[r * 4 + 3] = a[r * 4] * b[3] + a[r * 4 + 1] * b[7] + a[r * 4 + 2] * b[11] + a[r * 4 + 3];
  }
  return o;
};
const apply = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]];
/** T(pos) · Rz·Ry·Rx · S(scale) — тот же порядок Эйлера ZYX, что в 3D-виде и Blockbench. */
function trs(pos, rot, sc = [1, 1, 1]) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rot[0] * RAD), Math.sin(rot[0] * RAD), Math.cos(rot[1] * RAD), Math.sin(rot[1] * RAD), Math.cos(rot[2] * RAD), Math.sin(rot[2] * RAD)];
  const r = [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx];
  return [r[0] * sc[0], r[1] * sc[1], r[2] * sc[2], pos[0], r[3] * sc[0], r[4] * sc[1], r[5] * sc[2], pos[1], r[6] * sc[0], r[7] * sc[1], r[8] * sc[2], pos[2]];
}
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

export const VIEWS = { front: [180, 90], back: [0, 90], right: [90, 90], left: [-90, 90], top: [180, 1], bottom: [180, 179], iso: [215, 65], iso_back: [35, 65] };

/** Мировые четырёхугольники всех видимых кубов в позе анимации. */
export function worldQuads(doc, anim, time, showSpares = false) {
  const out = [], spares = anim || showSpares ? null : restHidden(doc);   // в покое — без спрятанных костей
  const walk = (list, parentM, po) => {
    for (const n of list) {
      if (n.visible === false || spares?.has(n.id)) continue;
      let rot = n.rotation, pos = [n.origin[0] - po[0], n.origin[1] - po[1], n.origin[2] - po[2]], sc = [1, 1, 1];
      const tr = n.type === 'bone' && anim && anim.bones[n.id];
      if (tr) {
        if (tr.rotation) { const v = sample(tr.rotation, time); rot = rot.map((x, i) => x + v[i]); }
        if (tr.position) { const v = sample(tr.position, time, 'position'); pos = pos.map((x, i) => x + v[i]); }
        if (tr.scale) sc = sample(tr.scale, time, 'scale');
      }
      const m = mul(parentM, trs(pos, rot, sc));
      if (n.type === 'bone') { walk(n.children, m, n.origin); continue; }
      for (const q of cubeQuads(n)) out.push({ cube: n, face: q.face, uv: q.uv, pts: q.pts.map((p) => apply(m, p)) });
    }
  };
  walk(doc.children, ID, [0, 0, 0]);
  return out;
}

/**
 * opts: view ('front'|'back'|'left'|'right'|'top'|'bottom'|'iso'|'iso_back') или yaw/pitch в градусах,
 * size (px, по умолчанию 256), anim (объект анимации), time (сек), background (hex или null — прозрачный), shading.
 */
export function renderModel(doc, opts = {}) {
  const size = Math.max(16, Math.min(1024, opts.size || 256)), W = size, H = size;
  const [yaw, pitch] = opts.yaw != null ? [opts.yaw, opts.pitch ?? 65] : VIEWS[opts.view || 'iso'] || VIEWS.iso;
  const th = yaw * RAD, ph = pitch * RAD;
  const d = [Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)]; // от модели к камере
  const f = d.map((x) => -x), up = Math.abs(d[1]) > 0.999 ? [0, 0, f[1] > 0 ? 1 : -1] : [0, 1, 0];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const r = norm(cross(f, up)), u = cross(r, f);
  const quads = worldQuads(doc, opts.anim || null, opts.time || 0, !!opts.showSpares);
  const data = new Uint8ClampedArray(W * H * 4);
  const bg = opts.background ? parseHex(opts.background) : null;
  if (bg) for (let i = 0; i < W * H; i++) { data[i * 4] = bg.r; data[i * 4 + 1] = bg.g; data[i * 4 + 2] = bg.b; data[i * 4 + 3] = 255; }
  if (!quads.length) return { width: W, height: H, data };
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const q of quads) { q.s = q.pts.map((p) => [dot(p, r), dot(p, u), dot(p, d)]); for (const s of q.s) { x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[0]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); } }
  // opts.frame — масштаб и центр с прошлого кадра: модель не «прыгает», когда анимация меняет её габариты
  const fit = opts.frame || { k: (size * 0.9) / Math.max(x1 - x0, y1 - y0, 1e-3), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  const { k, cx, cy } = fit;
  const zbuf = new Float32Array(W * H).fill(-Infinity), tex = doc.img.data, TW = doc.W, TH = doc.H, shading = opts.shading !== false;
  // два прохода: сначала непрозрачное (пишет глубину), затем полупрозрачные пиксели (оболочка как у слизня) —
  // проверяют глубину, но не пишут её и смешиваются с тем, что уже нарисовано
  for (const pass of [0, 1]) for (const q of quads) {
    const P = q.s.map((s) => [(s[0] - cx) * k + W / 2, H / 2 - (s[1] - cy) * k, s[2]]);
    const [u1, v1, u2, v2] = q.uv, UV = [[u1, v1], [u2, v1], [u2, v2], [u1, v2]];
    const umin = Math.min(u1, u2), umax = Math.max(u1, u2) - 1, vmin = Math.min(v1, v2), vmax = Math.max(v1, v2) - 1, sh = shading ? FACE_SHADE[q.face] : 1;
    for (const [a, b, c] of [[0, 3, 2], [0, 2, 1]]) {
      const A = P[a], B = P[b], C = P[c], area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      if (area >= -1e-9) continue; // задняя грань
      const minX = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), maxX = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0])));
      const minY = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), maxY = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
      for (let py = minY; py <= maxY; py++) for (let px = minX; px <= maxX; px++) {
        const x = px + 0.5, y = py + 0.5;
        const w0 = ((B[0] - x) * (C[1] - y) - (C[0] - x) * (B[1] - y)) / area, w1 = ((C[0] - x) * (A[1] - y) - (A[0] - x) * (C[1] - y)) / area, w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const z = w0 * A[2] + w1 * B[2] + w2 * C[2], i = py * W + px;
        if (z <= zbuf[i]) continue;
        const tu = Math.min(umax, Math.max(umin, Math.floor(w0 * UV[a][0] + w1 * UV[b][0] + w2 * UV[c][0])));
        const tv = Math.min(vmax, Math.max(vmin, Math.floor(w0 * UV[a][1] + w1 * UV[b][1] + w2 * UV[c][1])));
        if (tu < 0 || tv < 0 || tu >= TW || tv >= TH) continue;
        const t = (tv * TW + tu) * 4;
        const al = tex[t + 3];
        if (al < 13 || (al < 243) !== (pass === 1)) continue;
        if (pass === 1) {
          const o = i * 4, a = al / 255, da = data[o + 3] / 255, oa = a + da * (1 - a);
          for (let ch = 0; ch < 3; ch++) data[o + ch] = (tex[t + ch] * sh * a + data[o + ch] * da * (1 - a)) / oa;
          data[o + 3] = oa * 255;
          continue;
        }
        zbuf[i] = z;
        data[i * 4] = tex[t] * sh; data[i * 4 + 1] = tex[t + 1] * sh; data[i * 4 + 2] = tex[t + 2] * sh; data[i * 4 + 3] = 255;
      }
    }
  }
  return { width: W, height: H, data, frame: fit };
}
