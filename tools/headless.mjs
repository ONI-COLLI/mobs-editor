// Минимальная замена браузерных canvas/Image для запуска ядра редактора в Node (без зависимостей).
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* ---------- PNG ---------- */
const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
export function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([SIG, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
export function decodePNG(buf) {
  if (!buf.subarray(0, 8).equals(SIG)) throw new Error('Не PNG');
  let pos = 8, ihdr = null, plte = null, trns = null; const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), type = buf.toString('latin1', pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') ihdr = data; else if (type === 'PLTE') plte = data; else if (type === 'tRNS') trns = data; else if (type === 'IDAT') idat.push(data); else if (type === 'IEND') break;
    pos += 12 + len;
  }
  const width = ihdr.readUInt32BE(0), height = ihdr.readUInt32BE(4), depth = ihdr[8], ct = ihdr[9];
  if (ihdr[12]) throw new Error('PNG с чересстрочной развёрткой не поддерживается');
  const ch = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct], bpp = Math.max(1, (ch * depth) >> 3), rowLen = Math.ceil((width * ch * depth) / 8);
  const raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(rowLen * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (rowLen + 1)], src = y * (rowLen + 1) + 1, dst = y * rowLen;
    for (let x = 0; x < rowLen; x++) {
      const a = x >= bpp ? px[dst + x - bpp] : 0, b = y ? px[dst - rowLen + x] : 0, c = x >= bpp && y ? px[dst - rowLen + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[dst + x] = v & 255;
    }
  }
  const out = new Uint8ClampedArray(width * height * 4);
  const sample = (y, i) => { // i — номер сэмпла в строке
    if (depth === 8) return px[y * rowLen + i];
    if (depth === 16) return px[y * rowLen + i * 2];
    const bit = i * depth, byte = px[y * rowLen + (bit >> 3)];
    return (byte >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
  };
  const scale = depth < 8 ? 255 / ((1 << depth) - 1) : 1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const o = (y * width + x) * 4;
    if (ct === 6) { for (let k = 0; k < 4; k++) out[o + k] = sample(y, x * 4 + k); }
    else if (ct === 2) { for (let k = 0; k < 3; k++) out[o + k] = sample(y, x * 3 + k); out[o + 3] = trns && trns.length >= 6 && out[o] === trns[1] && out[o + 1] === trns[3] && out[o + 2] === trns[5] ? 0 : 255; }
    else if (ct === 3) { const i = sample(y, x); out[o] = plte[i * 3]; out[o + 1] = plte[i * 3 + 1]; out[o + 2] = plte[i * 3 + 2]; out[o + 3] = trns && i < trns.length ? trns[i] : 255; }
    else if (ct === 0) { const g = sample(y, x); out[o] = out[o + 1] = out[o + 2] = g * scale; out[o + 3] = trns && trns.length >= 2 && g === trns[1] ? 0 : 255; }
    else { const g = sample(y, x * 2); out[o] = out[o + 1] = out[o + 2] = g; out[o + 3] = sample(y, x * 2 + 1); }
  }
  return { width, height, data: out };
}
export const pngDataURL = (w, h, rgba) => 'data:image/png;base64,' + encodePNG(w, h, rgba).toString('base64');

/* ---------- canvas / Image ---------- */
class Ctx {
  constructor(cv) { this.cv = cv; this.imageSmoothingEnabled = false; this.fillStyle = '#000'; }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  getImageData(x, y, w, h) { const o = this.createImageData(w, h), s = this.cv; for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { if (x + xx >= s.width || y + yy >= s.height) continue; const a = ((y + yy) * s.width + x + xx) * 4, b = (yy * w + xx) * 4; for (let k = 0; k < 4; k++) o.data[b + k] = s.data[a + k]; } return o; }
  putImageData(img, x = 0, y = 0) { this.blit(img, 0, 0, img.width, img.height, x, y, img.width, img.height); }
  clearRect(x, y, w, h) { const s = this.cv; for (let yy = Math.max(0, y); yy < Math.min(s.height, y + h); yy++) s.data.fill(0, (yy * s.width + Math.max(0, x)) * 4, (yy * s.width + Math.min(s.width, x + w)) * 4); }
  fillRect() {}
  drawImage(src, ...a) {
    const [sx, sy, sw, sh, dx, dy, dw, dh] = a.length === 8 ? a : [0, 0, src.width, src.height, a[0], a[1], a[2] ?? src.width, a[3] ?? src.height];
    this.blit(src, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  blit(src, sx, sy, sw, sh, dx, dy, dw, dh) { // ближайший сосед, без смешивания
    const s = this.cv, sd = src.data;
    for (let y = 0; y < dh; y++) for (let x = 0; x < dw; x++) {
      const tx = dx + x, ty = dy + y; if (tx < 0 || ty < 0 || tx >= s.width || ty >= s.height) continue;
      const ux = sx + Math.min(sw - 1, Math.floor((x * sw) / dw)), uy = sy + Math.min(sh - 1, Math.floor((y * sh) / dh));
      if (ux >= src.width || uy >= src.height) continue;
      const i = (uy * src.width + ux) * 4, j = (ty * s.width + tx) * 4;
      s.data[j] = sd[i]; s.data[j + 1] = sd[i + 1]; s.data[j + 2] = sd[i + 2]; s.data[j + 3] = sd[i + 3];
    }
  }
}
class Canvas {
  constructor() { this._w = 0; this._h = 0; this.data = new Uint8ClampedArray(0); this.ctx = new Ctx(this); }
  get width() { return this._w; } set width(v) { this._w = v; this.data = new Uint8ClampedArray(this._w * this._h * 4); }
  get height() { return this._h; } set height(v) { this._h = v; this.data = new Uint8ClampedArray(this._w * this._h * 4); }
  getContext() { return this.ctx; }
  toDataURL() { return pngDataURL(this._w, this._h, this.data); }
}
class HeadlessImage {
  set src(v) {
    queueMicrotask(() => {
      try {
        let buf;
        if (v.startsWith('data:')) buf = Buffer.from(v.slice(v.indexOf(',') + 1), 'base64');
        else buf = fs.readFileSync(v.startsWith('/') && !fs.existsSync(v) ? path.join(ROOT, 'public', v) : v);
        Object.assign(this, decodePNG(buf)); this.onload?.();
      } catch (e) { this.onerror?.(e); }
    });
  }
}
export function install() {
  globalThis.document = { createElement: (tag) => (tag === 'canvas' ? new Canvas() : {}) };
  globalThis.Image = HeadlessImage;
}
