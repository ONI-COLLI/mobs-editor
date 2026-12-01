// Документ: дерево модели + текстура + история.
import { bus, app } from './state.js';
import { FACES, faceRect, makeCube, makeBone, boxUVSize, refreshFaces, uvSize, paintCube, playerModel, mobModel, paintTemplate, MOBS } from './model.js';
import { loadImage, uid } from './util.js';

const AXIS = {
  // грань: [ось u, u1 на максимуме?, ось v, v1 на максимуме?, фикс. ось, на максимуме?]
  north: [0, true, 1, true, 2, false], south: [0, false, 1, true, 2, true],
  east: [2, true, 1, true, 0, true], west: [2, false, 1, true, 0, false],
  up: [0, false, 2, false, 1, true], down: [0, false, 2, true, 1, false],
};

export class Doc {
  constructor(kind, W = 64, H = 64) {
    this.kind = kind; this.name = kind === 'skin' ? 'skin' : 'my_mob';
    this.children = []; this.selected = null; this.slim = false; this.mobType = 'ZOMBIE';
    this.canvas = document.createElement('canvas');
    this.display = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    this.dctx = this.display.getContext('2d');
    this.undoStack = []; this.redoStack = [];
    this.animations = []; this.animId = null;
    this._setSize(W, H);
  }
  _setSize(W, H) {
    this.W = W; this.H = H;
    this.canvas.width = this.display.width = W; this.canvas.height = this.display.height = H;
    this.img = this.ctx.createImageData(W, H);
    this._cache = null;
  }

  /* ----- дерево ----- */
  walk(fn, list = this.children, parent = null, vis = true) {
    for (const n of list) {
      const v = vis && n.visible !== false;
      fn(n, parent, v);
      if (n.type === 'bone') this.walk(fn, n.children, n, v);
    }
  }
  find(id) { let r = null; this.walk((n) => { if (n.id === id) r = n; }); return r; }
  parentOf(id) { let r = null; this.walk((n, p) => { if (n.id === id) r = p; }); return r; }
  listOf(id) { const p = this.parentOf(id); return p ? p.children : this.children; }
  get anim() { return this.animations.find((a) => a.id === this.animId) || null; }
  get sel() { return this.selected ? this.find(this.selected) : null; }
  cubes() { const a = []; this.walk((n, p, v) => { if (n.type === 'cube') a.push(n); }); return a; }

  /* ----- кеши по UV ----- */
  invalidate() { this._cache = null; }
  cache() {
    if (this._cache) return this._cache;
    const rects = [];
    this.walk((n) => {
      if (n.type !== 'cube') return;
      for (const f of FACES) { const r = faceRect(n.faces[f]); if (r.w && r.h) rects.push({ ...r, cube: n, face: f }); }
    });
    return (this._cache = { rects, mirror: null });
  }
  faceRects() { return this.cache().rects; }
  faceAt(x, y, cube) {
    let best = null;
    for (const r of this.faceRects()) if (x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h) { if (cube && r.cube === cube) return r; best ||= r; }
    return cube ? null : best;
  }
  /** Карта зеркала по оси X: индекс пикселя -> индекс симметричного пикселя (или -1). */
  mirrorMap() {
    const c = this.cache();
    if (c.mirror) return c.mirror;
    const map = new Int32Array(this.W * this.H).fill(-1), cubes = this.cubes(), eq = (a, b) => Math.abs(a - b) < 1e-3;
    for (const a of cubes) {
      const b = cubes.find((o) => eq(o.from[0], -(a.from[0] + a.size[0])) && eq(o.from[1], a.from[1]) && eq(o.from[2], a.from[2]) && o.size.every((s, i) => eq(s, a.size[i])) && eq(o.inflate, a.inflate) && (o.layer || '') === (a.layer || ''));
      if (!b) continue;
      for (const f of FACES) {
        const fb = f === 'east' ? 'west' : f === 'west' ? 'east' : f;
        const ua = a.faces[f], ub = b.faces[fb], ra = faceRect(ua), rb = faceRect(ub);
        if (!ra.w || !ra.h || !rb.w || !rb.h) continue;
        const [au, aMax, av, avMax] = AXIS[f], [, bMax, , bvMax] = AXIS[fb];
        for (let py = ra.y; py < ra.y + ra.h; py++) for (let px = ra.x; px < ra.x + ra.w; px++) {
          let s = (px + 0.5 - ua[0]) / (ua[2] - ua[0]), t = (py + 0.5 - ua[1]) / (ua[3] - ua[1]);
          let pu = aMax ? 1 - s : s, pv = avMax ? 1 - t : t; // 0..1 вдоль оси от минимума
          if (au === 0) pu = 1 - pu; // отражение по X
          const s2 = bMax ? 1 - pu : pu, t2 = bvMax ? 1 - pv : pv;
          const qx = Math.floor(ub[0] + s2 * (ub[2] - ub[0])), qy = Math.floor(ub[1] + t2 * (ub[3] - ub[1]));
          if (qx >= 0 && qy >= 0 && qx < this.W && qy < this.H) map[py * this.W + px] = qy * this.W + qx;
        }
      }
    }
    return (c.mirror = map);
  }

  /* ----- текстура ----- */
  flush() { this.ctx.putImageData(this.img, 0, 0); this.redrawDisplay(); bus.emit('tex', this); }
  redrawDisplay() {
    const d = this.dctx;
    d.clearRect(0, 0, this.W, this.H); d.drawImage(this.canvas, 0, 0);
    const hv = app.hover;
    if (hv && hv.doc === this && hv.pixels.length) {
      for (const i of hv.pixels) {
        const x = i % this.W, y = (i / this.W) | 0, a = this.img.data[i * 4 + 3];
        const lum = a ? this.img.data[i * 4] * 0.3 + this.img.data[i * 4 + 1] * 0.59 + this.img.data[i * 4 + 2] * 0.11 : 0;
        d.fillStyle = lum > 140 ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.4)';
        d.fillRect(x, y, 1, 1);
      }
    }
    bus.emit('display', this);
  }
  resizeTex(W, H) {
    this.ctx.putImageData(this.img, 0, 0); // img — источник истины: внутри batch холст ещё не обновлён, без этого правки терялись
    const old = this.canvas, copy = document.createElement('canvas');
    copy.width = this.W; copy.height = this.H; copy.getContext('2d').drawImage(old, 0, 0);
    this._setSize(W, H);
    this.ctx.drawImage(copy, 0, 0);
    this.img = this.ctx.getImageData(0, 0, W, H);
  }
  setImage(image, scaleTo) {
    const W = scaleTo ? scaleTo[0] : image.width, H = scaleTo ? scaleTo[1] : image.height;
    if (W !== this.W || H !== this.H) this._setSize(W, H);
    this.ctx.clearRect(0, 0, W, H); this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(image, 0, 0, W, H);
    this.img = this.ctx.getImageData(0, 0, W, H);
  }

  /* ----- история ----- */
  modelJSON() { return JSON.stringify({ children: this.children, slim: this.slim, animations: this.animations, animId: this.animId, name: this.name, mobType: this.mobType }); }
  _snap(keys) {
    const e = { sel: this.selected };
    if (keys.model) e.model = this.modelJSON();
    if (keys.tex) { e.tex = new Uint8ClampedArray(this.img.data); e.W = this.W; e.H = this.H; }
    return e;
  }
  checkpoint(keys = { tex: true }) {
    this.undoStack.push(this._snap(keys));
    if (this.undoStack.length > 80) this.undoStack.shift();
    this.redoStack.length = 0;
  }
  _apply(e) {
    let sizeChanged = false;
    if (e.model) { const m = JSON.parse(e.model); this.children = m.children; this.slim = m.slim; this.selected = e.sel; this.animations = m.animations || []; this.animId = m.animId || null; if (m.name) { this.name = m.name; this.mobType = m.mobType || this.mobType; } this.invalidate(); }
    if (e.tex) {
      if (e.W !== this.W || e.H !== this.H) { this._setSize(e.W, e.H); sizeChanged = true; }
      this.img.data.set(e.tex);
    }
    this.flush();
    if (e.model || sizeChanged) bus.emit('doc', this); else bus.emit('texdone', this);
  }
  _step(from, to) {
    const e = from.pop(); if (!e) return;
    to.push(this._snap({ model: !!e.model, tex: !!e.tex }));
    this._apply(e);
  }
  undo() { this._step(this.undoStack, this.redoStack); }
  redo() { this._step(this.redoStack, this.undoStack); }

  /* ----- редактирование модели (мобы) ----- */
  /** Ищет свободное место под развёртку; при нехватке увеличивает текстуру. */
  allocUV(size, ignore) {
    const [nw, nh] = boxUVSize(size);
    for (;;) {
      const W = this.W, H = this.H, occ = new Uint8Array(W * H);
      for (const r of this.faceRects()) if (r.cube !== ignore) for (let y = r.y; y < Math.min(H, r.y + r.h); y++) occ.fill(1, y * W + r.x, y * W + Math.min(W, r.x + r.w));
      for (let y = 0; y + nh <= H; y++) for (let x = 0; x + nw <= W; x++) {
        let ok = true;
        for (let yy = y; ok && yy < y + nh; yy++) for (let xx = x; xx < x + nw; xx++) if (occ[yy * W + xx]) { ok = false; x = xx; break; }
        if (ok) return [x, y];
      }
      if (W >= 1024) return [0, 0];
      if (W <= H) this.resizeTex(W * 2, H); else this.resizeTex(W, H * 2);
    }
  }
  /** Заливает грани куба: only='empty' — только прозрачные пиксели. */
  fillCube(cube, hex, only) {
    const tmp = new Uint8ClampedArray(this.img.data);
    paintCube(tmp, this.W, this.H, cube, hex);
    const d = this.img.data;
    for (const f of FACES) {
      const r = faceRect(cube.faces[f]);
      for (let y = r.y; y < Math.min(this.H, r.y + r.h); y++) for (let x = r.x; x < Math.min(this.W, r.x + r.w); x++) {
        const i = (y * this.W + x) * 4;
        if (only === 'empty' && d[i + 3]) continue;
        d[i] = tmp[i]; d[i + 1] = tmp[i + 1]; d[i + 2] = tmp[i + 2]; d[i + 3] = tmp[i + 3];
      }
    }
  }
  targetBone() {
    const s = this.sel;
    if (!s) return null;
    return s.type === 'bone' ? s : this.parentOf(s.id);
  }
  addCube(size, hex, name) {
    this.checkpoint({ model: true, tex: true });
    const bone = this.targetBone(), W0 = this.W, H0 = this.H;
    const o = bone ? bone.origin : [0, 0, 0];
    const cube = makeCube({ name, size, from: [o[0] - size[0] / 2, o[1], o[2] - size[2] / 2].map((v) => Math.round(v)), origin: [...o] });
    cube.uv = this.allocUV(size); refreshFaces(cube);
    (bone ? bone.children : this.children).push(cube);
    this.invalidate(); this.fillCube(cube, hex);
    this.selected = cube.id; this.flush(); bus.emit('doc', this);
    return { cube, grown: W0 !== this.W || H0 !== this.H };
  }
  addBone() {
    this.checkpoint({ model: true });
    const parent = this.targetBone();
    const bone = makeBone({ name: 'bone', origin: parent ? [...parent.origin] : [0, 0, 0] });
    (parent ? parent.children : this.children).push(bone);
    this.selected = bone.id; bus.emit('doc', this);
  }
  removeSelected() {
    const s = this.sel; if (!s) return;
    this.checkpoint({ model: true });
    const list = this.listOf(s.id); list.splice(list.indexOf(s), 1);
    this.selected = null; this.invalidate(); bus.emit('doc', this);
  }
  duplicateSelected() {
    const s = this.sel; if (!s) return;
    this.checkpoint({ model: true, tex: true });
    const copy = JSON.parse(JSON.stringify(s));
    copy.name += '_copy';
    // добавляем сразу, чтобы allocUV учитывал уже размещённые копии
    const list = this.listOf(s.id); list.push(copy);
    const walkFix = (n) => {
      n.id = uid();
      if (n.type === 'bone') { n.children.forEach(walkFix); return; }
      const old = n.faces; n.faces = { north: [0, 0, 0, 0], south: [0, 0, 0, 0], east: [0, 0, 0, 0], west: [0, 0, 0, 0], up: [0, 0, 0, 0], down: [0, 0, 0, 0] };
      this.invalidate();
      n.uv = this.allocUV(uvSize(n)); refreshFaces(n); this.invalidate();
      const d = this.img.data, W = this.W;
      for (const f of FACES) {
        const a = faceRect(old[f]), b = faceRect(n.faces[f]);
        for (let y = 0; y < Math.min(a.h, b.h); y++) for (let x = 0; x < Math.min(a.w, b.w); x++) {
          const i = ((a.y + y) * W + a.x + x) * 4, j = ((b.y + y) * W + b.x + x) * 4;
          d[j] = d[i]; d[j + 1] = d[i + 1]; d[j + 2] = d[i + 2]; d[j + 3] = d[i + 3];
        }
      }
    };
    walkFix(copy);
    this.selected = copy.id; this.flush(); bus.emit('doc', this);
  }
  /** Новое место на текстуре для куба (после смены размера), рисунок граней переносится туда. */
  reallocCube(n, old = n.faces) {
    old = JSON.parse(JSON.stringify(old)); n.uvFree = false;
    const d0 = new Uint8ClampedArray(this.img.data), W0 = this.W, H0 = this.H;
    n.faces = Object.fromEntries(FACES.map((f) => [f, [0, 0, 0, 0]])); this.invalidate();
    n.uv = this.allocUV(uvSize(n)); refreshFaces(n); this.invalidate();
    const d = this.img.data, W = this.W; // текстура могла вырасти — читаем из копии со старой шириной
    for (const f of FACES) {
      const a = faceRect(old[f]), b = faceRect(n.faces[f]);
      for (let y = 0; y < Math.min(a.h, b.h); y++) for (let x = 0; x < Math.min(a.w, b.w); x++) {
        if (a.x + x >= W0 || a.y + y >= H0) continue;
        const i = ((a.y + y) * W0 + a.x + x) * 4, j = ((b.y + y) * W + b.x + x) * 4;
        d[j] = d0[i]; d[j + 1] = d0[i + 1]; d[j + 2] = d0[i + 2]; d[j + 3] = d0[i + 3];
      }
    }
  }
  /** Сдвигает грани куба на текстуре вместе с рисунком. Все шесть — куб остаётся в обычной развёртке (сдвигается uv),
   *  часть — у куба своя раскладка граней (uvFree: при экспорте грани пишутся по отдельности). Без checkpoint. */
  moveUV(cube, faces, dx, dy) {
    const d = this.img.data, W = this.W, rects = faces.map((f) => [f, faceRect(cube.faces[f])]);
    const bufs = rects.map(([, r]) => { const b = []; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = ((r.y + y) * W + r.x + x) * 4; b.push(d[i], d[i + 1], d[i + 2], d[i + 3]); } return b; });
    for (const [, r] of rects) for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) d.fill(0, ((r.y + y) * W + r.x + x) * 4, ((r.y + y) * W + r.x + x) * 4 + 4);
    rects.forEach(([, r], k) => { let n = 0; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const i = ((r.y + dy + y) * W + r.x + dx + x) * 4; for (let c = 0; c < 4; c++) d[i + c] = bufs[k][n++]; } });
    for (const f of faces) { const u = cube.faces[f]; cube.faces[f] = [u[0] + dx, u[1] + dy, u[2] + dx, u[3] + dy]; }
    if (faces.length === FACES.length && !cube.uvFree) cube.uv = [cube.uv[0] + dx, cube.uv[1] + dy]; else cube.uvFree = true;
    this.invalidate(); this.flush();
  }
  /** Куб в заданном месте, в списке рядом с узлом near (или в выбранной кости). Без checkpoint — его делает вызывающий. */
  addCubeAt(o, hex, near) {
    const list = near ? this.listOf(near.id) : (this.targetBone()?.children || this.children);
    const cube = makeCube({ name: 'cube', ...o });
    cube.uv = this.allocUV(uvSize(cube)); refreshFaces(cube);
    list.push(cube); this.invalidate(); this.fillCube(cube, hex);
    this.selected = cube.id;
    return cube;
  }
  /** Сдвигает узел со всем содержимым. */
  translate(node, d) {
    const mv = (n) => {
      for (let i = 0; i < 3; i++) { n.origin[i] += d[i]; if (n.type === 'cube') n.from[i] += d[i]; }
      if (n.type === 'bone') n.children.forEach(mv);
    };
    mv(node);
  }
  reparent(node, newParentId) {
    const list = this.listOf(node.id); list.splice(list.indexOf(node), 1);
    const p = newParentId ? this.find(newParentId) : null;
    (p ? p.children : this.children).push(node);
  }

  /* ----- сериализация ----- */
  toJSON() {
    return { kind: this.kind, name: this.name, slim: this.slim, mobType: this.mobType, W: this.W, H: this.H, children: this.children, animations: this.animations, tex: this.canvas.toDataURL('image/png') };
  }
  async load(o) {
    this.name = o.name || this.name; this.slim = !!o.slim; this.mobType = o.mobType || 'ZOMBIE';
    this.children = o.children || []; this.selected = null;
    this.animations = o.animations || []; this.animId = this.animations[0]?.id || null;
    this._setSize(o.W, o.H);
    if (o.tex) this.setImage(await loadImage(o.tex), [o.W, o.H]);
    this.undoStack.length = this.redoStack.length = 0;
    this.flush(); bus.emit('doc', this);
  }
}

export function newSkin(doc, slim = false, keepTexture = false) {
  doc.slim = slim; doc.children = playerModel(slim); doc.selected = null; doc.invalidate();
  if (!keepTexture) {
    doc._setSize(64, 64);
    paintTemplate(doc.img.data, 64, 64, doc.children);
  } else doc.walk((n) => { delete n._col; delete n._det; });
  doc.flush(); bus.emit('doc', doc);
}
/** Загружает стандартного моба. vanilla=true — пробует взять оригинальную текстуру из public/vanilla (см. tools/extract-vanilla.ps1). */
export async function loadMob(doc, mobId, vanilla = true) {
  const mob = MOBS.find((m) => m.id === mobId);
  doc.children = mob ? mobModel(mob) : []; doc.selected = null;
  doc.animations = []; doc.animId = null;
  doc.name = mob ? 'my_' + mob.id : 'my_mob'; doc.mobType = mob ? mob.type : 'ZOMBIE';
  const [W, H] = mob ? mob.tex : [64, 64];
  doc._setSize(W, H);
  paintTemplate(doc.img.data, W, H, doc.children);
  doc.flush(); bus.emit('doc', doc);
  if (!mob || !vanilla) return false;
  const first = doc.children[0];
  try {
    const base = (import.meta.env && import.meta.env.BASE_URL) || '/'; // в Node и локально — '/', на GitHub Pages — путь репозитория
    const img = await loadImage(`${base}vanilla/${mob.id}.png`);
    if (doc.children[0] !== first || doc.W !== W || doc.H !== H) return false;
    doc.setImage(img, [W, H]); doc.flush(); bus.emit('texdone', doc);
    return true;
  } catch { return false; }
}
export { makeBone, makeCube };
