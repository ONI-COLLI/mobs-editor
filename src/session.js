// Общая логика мазка для 2D и 3D видов.
import { app, bus, setColor, rememberColor } from './state.js';
import { Stroke, activePalette, hoverPixels } from './paint.js';

let cur = null;

function newStroke(doc, clip, invert) {
  return new Stroke(doc, { clip, mirrorMap: app.mirror ? doc.mirrorMap() : null, palette: activePalette(), invert });
}
export function pickColor(doc, x, y) {
  if (x < 0 || y < 0 || x >= doc.W || y >= doc.H) return;
  const k = (y * doc.W + x) * 4, d = doc.img.data;
  if (d[k + 3]) setColor({ r: d[k], g: d[k + 1], b: d[k + 2], a: d[k + 3] }, true);
}

/** p: {x,y, rect?} — пиксель текстуры и грань под курсором; o: {from3d, alt, ctrl, shift} */
export function strokeBegin(doc, p, o = {}) {
  const tool = o.alt ? 'pick' : app.tool;
  if (tool === 'pick') { pickColor(doc, p.x, p.y); cur = { doc, tool }; return; }
  doc.checkpoint({ tex: true });
  const clip3d = o.from3d ? p.rect : null;
  cur = { doc, tool, x0: p.x, y0: p.y, lx: p.x, ly: p.y, rect: p.rect, from3d: o.from3d, invert: o.ctrl, filled: o.shift, snap: null, changed: false, clip: clip3d };
  cur.stroke = newStroke(doc, clip3d, o.ctrl);
  if (tool === 'fill') {
    cur.stroke.clip = app.fillFace ? (p.rect || doc.faceAt(p.x, p.y)) : null;
    cur.stroke.fill(p.x, p.y, app.fillTol, app.fillContig);
  } else if (tool === 'line' || tool === 'rect') {
    cur.snap = new Uint8ClampedArray(doc.img.data);
    cur.stroke.stamp(p.x, p.y);
  } else cur.stroke.stamp(p.x, p.y);
  cur.changed = cur.stroke.changed;
  doc.flush();
}
export function strokeMove(p, o = {}) {
  if (!cur) return;
  const { doc, tool } = cur;
  if (tool === 'pick') return pickColor(doc, p.x, p.y);
  if (tool === 'fill') return;
  if (tool === 'line' || tool === 'rect') {
    doc.img.data.set(cur.snap);
    cur.stroke = newStroke(doc, cur.clip, cur.invert);
    if (tool === 'line') cur.stroke.line(cur.x0, cur.y0, p.x, p.y); else cur.stroke.rect(cur.x0, cur.y0, p.x, p.y, o.shift);
    cur.changed = cur.stroke.changed;
  } else {
    if (cur.from3d) {
      const same = p.rect && cur.rect && p.rect.cube === cur.rect.cube && p.rect.face === cur.rect.face;
      cur.stroke.clip = p.rect;
      if (same) cur.stroke.line(cur.lx, cur.ly, p.x, p.y); else cur.stroke.stamp(p.x, p.y);
      cur.rect = p.rect;
    } else cur.stroke.line(cur.lx, cur.ly, p.x, p.y);
    cur.changed ||= cur.stroke.changed;
  }
  cur.lx = p.x; cur.ly = p.y;
  doc.flush();
}
export function strokeEnd() {
  if (!cur) return;
  const c = cur; cur = null;
  if (c.tool === 'pick') return;
  if (!c.changed) c.doc.undoStack.pop(); else { rememberColor(); bus.emit('texdone', c.doc); }
}
export const strokeActive = () => !!cur;

export function setHover(doc, p) {
  const pixels = p ? hoverPixels(doc, p.x, p.y, p.clip) : [];
  const prev = app.hover;
  if (!pixels.length && !(prev && prev.pixels.length)) return;
  app.hover = { doc, pixels, x: p?.x, y: p?.y };
  doc.redrawDisplay();
}
