// Движок рисования: штампы кисти, линии, заливка, шум.
import { app } from './state.js';
import { rgbToHsl, hslToRgb, parseHex, clamp } from './util.js';

const fpCache = {};
export function footprint(size, shape) {
  const key = size + shape;
  if (fpCache[key]) return fpCache[key];
  const out = [], o = Math.floor((size - 1) / 2), c = (size - 1) / 2, r2 = (size / 2) * (size / 2) + 0.1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (shape === 'round' && size > 2 && (x - c) * (x - c) + (y - c) * (y - c) > r2) continue;
    out.push([x - o, y - o]);
  }
  return (fpCache[key] = out);
}

/** Кисть с учётом выбранного инструмента (ластик — та же кисть в режиме стирания). */
export function activeBrush() {
  return app.tool === 'eraser' ? { ...app.brush, mode: 'erase', source: 'color' } : app.brush;
}

export class Stroke {
  /** target: {W,H,img:{data}}; opts: {clip:{x,y,w,h}, brush, mirrorMap, invert} */
  constructor(target, opts = {}) {
    this.t = target; this.brush = opts.brush || activeBrush(); this.clip = opts.clip || null;
    this.mirror = opts.mirrorMap || null; this.invert = !!opts.invert;
    this.color = opts.color || app.color; this.palette = opts.palette || null;
    this.lockAlpha = opts.lockAlpha ?? app.lockAlpha;
    this.mask = new Uint8Array(target.W * target.H);
    this.changed = false;
  }
  inClip(x, y) {
    const c = this.clip, t = this.t;
    if (x < 0 || y < 0 || x >= t.W || y >= t.H) return false;
    return !c || (x >= c.x && y >= c.y && x < c.x + c.w && y < c.y + c.h);
  }
  srcColor() {
    const b = this.brush;
    let c = this.color;
    if (b.source === 'palette' && this.palette && this.palette.length) {
      const p = parseHex(this.palette[(Math.random() * this.palette.length) | 0]);
      if (p) c = p;
    }
    if (b.noise || b.hue || b.sat) {
      let [hh, s, l] = rgbToHsl(c.r, c.g, c.b);
      hh += (Math.random() - 0.5) * 2 * b.hue;
      s = clamp(s + (Math.random() - 0.5) * 2 * b.sat / 100, 0, 1);
      l = clamp(l + (Math.random() - 0.5) * 2 * b.noise / 100, 0, 1);
      const [r, g, bb] = hslToRgb(hh, s, l);
      c = { r, g, b: bb, a: c.a };
    }
    return c;
  }
  /** Вычисляет новый цвет для пикселя i и записывает его (и зеркальный). */
  put(i, ignoreDensity) {
    const b = this.brush, d = this.t.img.data;
    if (this.mask[i]) return;
    if (!ignoreDensity && b.density < 100 && Math.random() * 100 >= b.density) return;
    this.mask[i] = 1;
    const k = i * 4, op = b.opacity / 100;
    if (this.lockAlpha && d[k + 3] === 0) return;
    let r = d[k], g = d[k + 1], bl = d[k + 2], a = d[k + 3];
    let mode = b.mode;
    if (this.invert) mode = mode === 'lighten' ? 'darken' : mode === 'darken' ? 'lighten' : mode;
    if (mode === 'erase') {
      a = Math.round(a * (1 - op));
    } else if (mode === 'paint') {
      const c = this.srcColor(), sa = (c.a / 255) * op, da = a / 255, oa = sa + da * (1 - sa);
      if (oa > 0) {
        r = Math.round((c.r * sa + r * da * (1 - sa)) / oa);
        g = Math.round((c.g * sa + g * da * (1 - sa)) / oa);
        bl = Math.round((c.b * sa + bl * da * (1 - sa)) / oa);
      }
      a = Math.round(oa * 255);
    } else {
      if (!a) return;
      let [hh, s, l] = rgbToHsl(r, g, bl);
      if (mode === 'lighten') { l += (b.strength / 100) * op; hh += b.hue * op * 0.5; }
      else if (mode === 'darken') { l -= (b.strength / 100) * op; hh -= b.hue * op * 0.5; }
      else { // jitter — шум по существующим пикселям
        l += (Math.random() - 0.5) * 2 * (b.noise / 100) * op;
        hh += (Math.random() - 0.5) * 2 * b.hue * op;
        s += (Math.random() - 0.5) * 2 * (b.sat / 100) * op;
      }
      [r, g, bl] = hslToRgb(hh, clamp(s, 0, 1), clamp(l, 0, 1));
    }
    this.write(i, r, g, bl, a);
    if (this.mirror) {
      const j = this.mirror[i];
      if (j >= 0 && j !== i && !this.mask[j] && !(this.lockAlpha && d[j * 4 + 3] === 0)) { this.mask[j] = 1; this.write(j, r, g, bl, a); }
    }
  }
  write(i, r, g, b, a) {
    const d = this.t.img.data, k = i * 4;
    d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = a; this.changed = true;
  }
  stamp(x, y) {
    for (const [dx, dy] of footprint(this.brush.size, this.brush.shape)) {
      const px = x + dx, py = y + dy;
      if (this.inClip(px, py)) this.put(py * this.t.W + px);
    }
  }
  line(x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.stamp(x0, y0);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  rect(x0, y0, x1, y1, filled) {
    const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
    if (filled) { for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) if (this.inClip(x, y)) this.put(y * this.t.W + x, true); return; }
    this.line(ax, ay, bx, ay); this.line(bx, ay, bx, by); this.line(bx, by, ax, by); this.line(ax, by, ax, ay);
  }
  fill(x, y, tol = 0, contiguous = true) {
    if (!this.inClip(x, y)) return;
    const { W, H } = this.t, d = this.t.img.data, s = (y * W + x) * 4;
    const sr = d[s], sg = d[s + 1], sb = d[s + 2], sa = d[s + 3], t2 = tol * tol * 4;
    const match = (i) => {
      const k = i * 4, da = d[k + 3] - sa;
      if (!sa && !d[k + 3]) return true;
      const dr = d[k] - sr, dg = d[k + 1] - sg, db = d[k + 2] - sb;
      return dr * dr + dg * dg + db * db + da * da <= t2;
    };
    const todo = [];
    if (contiguous) {
      const seen = new Uint8Array(W * H), stack = [y * W + x];
      seen[stack[0]] = 1;
      while (stack.length) {
        const i = stack.pop(); todo.push(i);
        const px = i % W, py = (i / W) | 0;
        for (const [nx, ny] of [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]]) {
          const j = ny * W + nx;
          if (this.inClip(nx, ny) && !seen[j] && match(j)) { seen[j] = 1; stack.push(j); }
        }
      }
    } else {
      for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) if (this.inClip(px, py) && match(py * W + px)) todo.push(py * W + px);
    }
    for (const i of todo) this.put(i, true);
  }
}

/** Пиксели под курсором для подсветки. */
export function hoverPixels(doc, x, y, clip) {
  const out = [], b = activeBrush(), single = ['fill', 'pick'].includes(app.tool);
  const mm = app.mirror && !single ? doc.mirrorMap() : null;
  for (const [dx, dy] of single ? [[0, 0]] : footprint(b.size, b.shape)) {
    const px = x + dx, py = y + dy;
    if (px < 0 || py < 0 || px >= doc.W || py >= doc.H) continue;
    if (clip && (px < clip.x || py < clip.y || px >= clip.x + clip.w || py >= clip.y + clip.h)) continue;
    const i = py * doc.W + px; out.push(i);
    if (mm && mm[i] >= 0 && mm[i] !== i) out.push(mm[i]);
  }
  return out;
}

export function activePalette() {
  const p = app.palettes[app.paletteIndex];
  if (!p) return [];
  const marked = p.colors.filter((c, i) => app.marked.has(i));
  return marked.length ? marked : p.colors;
}

/** Цветокоррекция HSL массива пикселей src -> dst, в пределах rects (или всё). */
export function adjustHSL(src, dst, W, H, dh, ds, dl, rects) {
  const each = (x0, y0, w, hh) => {
    for (let y = Math.max(0, y0); y < Math.min(H, y0 + hh); y++) for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) {
      const k = (y * W + x) * 4;
      if (!src[k + 3]) continue;
      let [hu, s, l] = rgbToHsl(src[k], src[k + 1], src[k + 2]);
      s = clamp(ds >= 0 ? s + (1 - s) * ds : s * (1 + ds), 0, 1);
      l = clamp(dl >= 0 ? l + (1 - l) * dl : l * (1 + dl), 0, 1);
      const [r, g, b] = hslToRgb(hu + dh, s, l);
      dst[k] = r; dst[k + 1] = g; dst[k + 2] = b;
    }
  };
  dst.set(src);
  if (rects) rects.forEach((r) => each(r.x, r.y, r.w, r.h)); else each(0, 0, W, H);
}
