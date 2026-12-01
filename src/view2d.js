// 2D-вид текстуры: масштаб, сдвиг, сетка, контуры развёртки, рисование.
import { app, bus, isPaintTool, store } from './state.js';
import { FACES } from './model.js';
import { h, toast } from './util.js';
import { strokeBegin, strokeMove, strokeEnd, setHover } from './session.js';

import { referenceLayer } from './reference.js';

export function createView2D() {
  const canvas = h('canvas');
  const bar = h('div', { class: 'view-bar' });
  const el = h('div', { class: 'view' }, bar, h('div', { class: 'view-canvas' }, canvas));
  const ctx = canvas.getContext('2d');
  let zoom = 6, ox = 20, oy = 20, showUV = true, showGrid = true, drag = null, dirty = true, fitted = false;
  const redraw = () => { dirty = true; };
  const info = h('span', { class: 'hint', style: { marginLeft: 'auto' } });

  const tgl = (txt, get, set) => { const b = h('button', { class: 'btn' + (get() ? ' active' : ''), onclick: () => { set(!get()); b.classList.toggle('active', get()); redraw(); } }, txt); return b; };
  bar.append(h('button', { class: 'btn', onclick: () => fit() }, 'Вписать'),
    tgl('Развёртка', () => showUV, (v) => (showUV = v)), tgl('Сетка', () => showGrid, (v) => (showGrid = v)), info);

  function fit() {
    const doc = app.doc, w = canvas.clientWidth, hh = canvas.clientHeight;
    if (!w || !hh) return;
    zoom = Math.max(1, Math.floor(Math.min((w - 24) / doc.W, (hh - 24) / doc.H)));
    ox = Math.round((w - doc.W * zoom) / 2); oy = Math.round((hh - doc.H * zoom) / 2);
    fitted = true; redraw();
  }
  const toPix = (ev) => {
    const r = canvas.getBoundingClientRect();
    return { x: Math.floor((ev.clientX - r.left - ox) / zoom), y: Math.floor((ev.clientY - r.top - oy) / zoom) };
  };
  /* ----- перетаскивание частей развёртки (инструмент «Сдвиг»): грань или весь куб, вместе с рисунком ----- */
  let uvDrag = null, uvWhole = store.get('uv.whole', false);
  const uvBtn = h('button', { class: 'btn', title: 'Что двигать инструментом «Сдвиг» на текстуре: одну грань или весь куб', onclick: () => { uvWhole = !uvWhole; store.set('uv.whole', uvWhole); uvBtn.textContent = uvWhole ? 'Двигать: куб' : 'Двигать: грань'; } }, uvWhole ? 'Двигать: куб' : 'Двигать: грань');
  bar.insertBefore(uvBtn, info);
  const uvBtnShow = () => { uvBtn.style.display = app.tool === 'move' && app.tab === 'mob' ? '' : 'none'; };
  bus.on('tool', uvBtnShow); bus.on('tab', uvBtnShow); uvBtnShow();
  const uvRects = (d) => { const doc = app.doc; return d.faces.map((f) => { const r = doc.faceRects().find((x) => x.cube === d.cube && x.face === f); return r && { x: r.x + d.dx, y: r.y + d.dy, w: r.w, h: r.h }; }).filter((r) => r && r.w && r.h); };
  const uvValid = (d) => {
    const doc = app.doc, moved = uvRects(d), others = doc.faceRects().filter((r) => !(r.cube === d.cube && d.faces.includes(r.face)) && r.w && r.h);
    return moved.every((m) => m.x >= 0 && m.y >= 0 && m.x + m.w <= doc.W && m.y + m.h <= doc.H && !others.some((o) => m.x < o.x + o.w && o.x < m.x + m.w && m.y < o.y + o.h && o.y < m.y + m.h));
  };
  const hue = (s) => { let n = 0; for (const ch of s) n = (n * 31 + ch.charCodeAt(0)) % 360; return n; };

  function draw() {
    const doc = app.doc, dpr = window.devicePixelRatio || 1, w = canvas.clientWidth, hh = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hh * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#070707'; ctx.fillRect(0, 0, w, hh);
    const tw = doc.W * zoom, th = doc.H * zoom;
    // шахматка
    ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, tw, th); ctx.clip();
    ctx.fillStyle = '#161616'; ctx.fillRect(ox, oy, tw, th);
    ctx.fillStyle = '#202020';
    const cs = Math.max(4, zoom >= 8 ? zoom / 2 : zoom * 2);
    for (let y = 0; y * cs < th; y++) for (let x = y % 2; x * cs < tw; x += 2) ctx.fillRect(ox + x * cs, oy + y * cs, cs, cs);
    ctx.restore();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(doc.canvas, ox, oy, tw, th);
    if (showGrid && zoom >= 6) {
      ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = 0; x <= doc.W; x++) { ctx.moveTo(ox + x * zoom + 0.5, oy); ctx.lineTo(ox + x * zoom + 0.5, oy + th); }
      for (let y = 0; y <= doc.H; y++) { ctx.moveTo(ox, oy + y * zoom + 0.5); ctx.lineTo(ox + tw, oy + y * zoom + 0.5); }
      ctx.stroke();
    }
    if (showUV) {
      const sel = doc.sel;
      ctx.lineWidth = 1; ctx.font = '10px Segoe UI'; ctx.textBaseline = 'top';
      for (const r of doc.faceRects()) {
        const isSel = sel && (r.cube === sel);
        ctx.strokeStyle = isSel ? '#ffc94a' : `hsla(${hue(r.cube.name.replace(/_overlay$/, ''))},70%,65%,${r.cube.layer ? 0.55 : 0.9})`;
        if (r.cube.layer) ctx.setLineDash([3, 2]); else ctx.setLineDash([]);
        ctx.strokeRect(ox + r.x * zoom + 0.5, oy + r.y * zoom + 0.5, r.w * zoom - 1, r.h * zoom - 1);
        if (zoom >= 5 && r.face === 'north' && r.w * zoom > 34) { ctx.fillStyle = 'rgba(0,0,0,.55)'; const t = r.cube.name; ctx.fillRect(ox + r.x * zoom + 2, oy + r.y * zoom + 2, ctx.measureText(t).width + 4, 12); ctx.fillStyle = '#fff'; ctx.fillText(t, ox + r.x * zoom + 4, oy + r.y * zoom + 3); }
      }
      ctx.setLineDash([]);
    }
    if (uvDrag && (uvDrag.dx || uvDrag.dy)) {
      const ok = uvValid(uvDrag); ctx.strokeStyle = ok ? '#29dfeb' : '#ff5a5a'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
      for (const r of uvRects(uvDrag)) ctx.strokeRect(ox + r.x * zoom + 1, oy + r.y * zoom + 1, r.w * zoom - 2, r.h * zoom - 2);
      ctx.setLineDash([]); ctx.lineWidth = 1;
    }
    ctx.strokeStyle = '#333'; ctx.strokeRect(ox - 0.5, oy - 0.5, tw + 1, th + 1);
    const hv = app.hover;
    if (hv && hv.doc === doc && hv.pixels.length) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(255,255,255,.18)';
      for (const i of hv.pixels) { const x = i % doc.W, y = (i / doc.W) | 0; ctx.fillRect(ox + x * zoom, oy + y * zoom, zoom, zoom); }
    }
    info.textContent = `${doc.W}×${doc.H} · ${zoom}×` + (hv && hv.doc === doc && hv.x != null ? ` · ${hv.x}, ${hv.y}` : '');
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // касания: два пальца — сдвиг и щипок (масштаб)
  const touches = new Map();
  const touchG = () => { const p = [...touches.values()]; return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1 }; };
  canvas.addEventListener('pointerdown', (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    if (ev.pointerType === 'touch') {
      touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (touches.size === 2) { if (drag && drag.mode === 'paint') strokeEnd(); const g = touchG(); drag = { mode: 'pinch', g, z0: zoom, d0: g.d }; return; }
      if (touches.size > 2) return;
    }
    const doc = app.doc, p = toPix(ev);
    if (ev.button === 0 && app.tool === 'move' && app.tab === 'mob') {
      const r = doc.faceAt(p.x, p.y);
      if (r) {
        doc.selected = r.cube.id; bus.emit('select');
        drag = { mode: 'uv' }; uvDrag = { cube: r.cube, faces: uvWhole ? [...FACES] : [r.face], x0: p.x, y0: p.y, dx: 0, dy: 0 }; redraw(); return;
      }
    }
    if (ev.button === 0 && isPaintTool() && !ev.spaceKey) {
      drag = { mode: 'paint' }; setHover(doc, null);
      strokeBegin(doc, { ...p, rect: doc.faceAt(p.x, p.y) }, { alt: ev.altKey, ctrl: ev.ctrlKey, shift: ev.shiftKey });
    } else {
      drag = { mode: 'pan', x: ev.clientX, y: ev.clientY, moved: 0, p };
    }
  });
  canvas.addEventListener('pointermove', (ev) => {
    const doc = app.doc, p = toPix(ev);
    if (touches.has(ev.pointerId)) touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (drag && drag.mode === 'pinch') {
      if (touches.size < 2) return;
      const g = touchG(), r = canvas.getBoundingClientRect(), mx = g.x - r.left, my = g.y - r.top;
      const z2 = Math.min(64, Math.max(1, Math.round(drag.z0 * g.d / drag.d0)));
      ox = Math.round(mx - ((drag.g.x - r.left - ox) / zoom) * z2); oy = Math.round(my - ((drag.g.y - r.top - oy) / zoom) * z2); zoom = z2; drag.g = g; redraw(); return;
    }
    if (!drag) { if (isPaintTool()) setHover(doc, p); else redraw(); return; }
    if (drag.mode === 'paint') return strokeMove(p, { shift: ev.shiftKey });
    if (drag.mode === 'uv') { const dx = p.x - uvDrag.x0, dy = p.y - uvDrag.y0; if (dx !== uvDrag.dx || dy !== uvDrag.dy) { uvDrag.dx = dx; uvDrag.dy = dy; redraw(); } return; }
    ox += ev.clientX - drag.x; oy += ev.clientY - drag.y; drag.moved += Math.abs(ev.clientX - drag.x) + Math.abs(ev.clientY - drag.y);
    drag.x = ev.clientX; drag.y = ev.clientY; redraw();
  });
  const up = (ev) => {
    if (touches.delete(ev.pointerId) && drag && drag.mode === 'pinch') { if (!touches.size) drag = null; return; }
    if (!drag) return;
    const d = drag; drag = null;
    if (d.mode === 'paint') return strokeEnd();
    if (d.mode === 'uv') {
      const u = uvDrag; uvDrag = null; redraw();
      if (!u.dx && !u.dy) return;
      if (!uvValid(u)) return toast('Сюда нельзя: место занято другими гранями или выходит за текстуру');
      const doc = app.doc; doc.checkpoint({ model: true, tex: true }); doc.moveUV(u.cube, u.faces, u.dx, u.dy); bus.emit('doc', doc); bus.emit('texdone', doc);
      return;
    }
    if (d.moved < 4 && ev.button === 0 && app.tab === 'mob') { // выбор элемента по развёртке
      const r = app.doc.faceAt(d.p.x, d.p.y);
      app.doc.selected = r ? r.cube.id : null; bus.emit('select');
    }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (!drag) setHover(app.doc, null); });
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const r = canvas.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
    const nz = Math.min(64, Math.max(1, ev.deltaY > 0 ? Math.ceil(zoom * 0.8 - 0.01) - (zoom <= 5 ? 0 : 0) : Math.floor(zoom * 1.25 + 1)));
    const z2 = ev.deltaY > 0 ? Math.max(1, Math.min(zoom - 1, nz)) : nz;
    ox = Math.round(mx - ((mx - ox) / zoom) * z2); oy = Math.round(my - ((my - oy) / zoom) * z2); zoom = z2; redraw();
  }, { passive: false });

  bus.on('display', (doc) => { if (doc === app.doc) redraw(); });
  bus.on('doc', (doc) => { if (doc === app.doc) redraw(); });
  bus.on('tab', () => { fitted = false; redraw(); });
  bus.on('select', redraw);
  referenceLayer(canvas.parentElement, bar, '2d', { noUnder: true });
  new ResizeObserver(() => { if (!fitted) fit(); redraw(); }).observe(canvas.parentElement);

  (function loop() {
    requestAnimationFrame(loop);
    if (!dirty || !canvas.clientWidth) return;
    if (!fitted) fit();
    dirty = false; draw();
  })();
  return { el, fit };
}
