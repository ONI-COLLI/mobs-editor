// Вкладка «Пиксели с фото»: снять пиксель-арт с картинки под перспективой (скриншот модели, рендер, арт).
// Пользователь ставит 4 угла на плоской части картинки и задаёт, сколько в ней пикселей по ширине и высоте;
// поверх рисуется сетка с перспективой (гомография квадрат → четырёхугольник), справа — выпрямленные пиксели:
// цвет каждой клетки снимается по нескольким точкам у её центра. Результат — на грань выбранного куба,
// в PNG или текстом (палитра + строки символов), чтобы передать агенту.
import { app, bus, store } from './state.js';
import { h, toast, pickFile, readDataURL, loadImage, download } from './util.js';
import { icon } from './icons.js';
import { FACES } from './model.js';
import { refImage, onRefImage } from './reference.js';

/** Квадрат (u, v ∈ [0,1]) → четырёхугольник p0 (u0,v0), p1 (u1,v0), p2 (u1,v1), p3 (u0,v1) (Хекберт). */
function squareToQuad(p) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let a, b, c = x0, d, e, f = y0, g = 0, hh = 0;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) { a = x1 - x0; b = x3 - x0; d = y1 - y0; e = y3 - y0; }
  else {
    const det = dx1 * dy2 - dx2 * dy1 || 1e-9;
    g = (dx3 * dy2 - dx2 * dy3) / det; hh = (dx1 * dy3 - dx3 * dy1) / det;
    a = x1 - x0 + g * x1; b = x3 - x0 + hh * x3; d = y1 - y0 + g * y1; e = y3 - y0 + hh * y3;
  }
  return (u, v) => { const w = g * u + hh * v + 1; return [(a * u + b * v + c) / w, (d * u + e * v + f) / w]; };
}
const hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export function pixGrabPanel() {
  let img = null, quad = store.get('pixgrab.quad', null), cols = store.get('pixgrab.cols', 5), rows = store.get('pixgrab.rows', 9);
  let view = { s: 1, x: 0, y: 0 }, grid = null, drag = null, own = false;   // own — своя картинка из файла (не референс)
  const cv = h('canvas', { class: 'pg-canvas' }), out = h('canvas', { class: 'pg-out' });
  const ctx = cv.getContext('2d'), octx = out.getContext('2d');
  const num = (val, set, title) => { const i = h('input', { type: 'number', min: 1, max: 128, value: val, title, style: { width: '56px' }, onchange: () => { set(Math.max(1, Math.min(128, parseInt(i.value) || 1))); sample(); draw(); } }); return i; };
  const colsI = num(cols, (v) => { cols = v; store.set('pixgrab.cols', v); }, 'Пикселей по ширине');
  const rowsI = num(rows, (v) => { rows = v; store.set('pixgrab.rows', v); }, 'Пикселей по высоте');
  const faceSel = h('select', { title: 'Грань выбранного куба' }, FACES.map((f) => h('option', { value: f }, { north: 'перёд (north)', south: 'зад (south)', east: 'правый бок (east)', west: 'левый бок (west)', up: 'верх (up)', down: 'низ (down)' }[f])));
  const hint = h('div', { class: 'hint' });
  const b = (txt, title, fn, cls = '') => h('button', { class: 'btn ' + cls, title, onclick: fn }, txt);
  const el = h('div', { class: 'pg' },
    h('div', { class: 'pg-bar' },
      b([icon('image', 13), 'Референс'], 'Взять картинку-референс с холста', () => { own = false; loadRef(); }),
      b([icon('folder', 13), 'Файл…'], 'Открыть другую картинку', async () => { const f = await pickFile('image/*'); if (!f) return; await setImage(await loadImage(await readDataURL(f))); own = true; }),
      h('label', { class: 'row', style: { gap: '4px' } }, 'Ширина', colsI), h('label', { class: 'row', style: { gap: '4px' } }, 'Высота', rowsI),
      b('Углы заново', 'Поставить углы по умолчанию в центре картинки', () => { resetQuad(); sample(); draw(); }),
      b(icon('fit', 13), 'Вписать картинку', () => { fit(); draw(); })),
    h('div', { class: 'pg-main' }, h('div', { class: 'pg-left' }, cv), h('div', { class: 'pg-right' }, out,
      h('div', { class: 'wrap' }, faceSel, b('На грань', 'Положить пиксели на выбранную грань выделенного куба (растянуть под её размер)', applyToFace, 'primary')),
      h('div', { class: 'wrap' }, b('PNG', 'Скачать выпрямленные пиксели картинкой', savePNG), b('Текстом', 'Скопировать палитру и строки — можно прислать агенту', copyText)))),
    hint);

  /* ----- картинка ----- */
  async function setImage(im) {
    const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    img = { el: c, w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
    if (!quad || quad.some(([x, y]) => x > img.w || y > img.h)) resetQuad();
    fit(); sample(); draw();
  }
  async function loadRef() { const r = refImage(); if (!r) { img = null; draw(); return; } await setImage(await loadImage(r.src)); }
  function resetQuad() { if (!img) return; const w = img.w, hh = img.h; quad = [[w * 0.35, hh * 0.3], [w * 0.65, hh * 0.3], [w * 0.65, hh * 0.7], [w * 0.35, hh * 0.7]]; store.set('pixgrab.quad', quad); }
  function fit() { if (!img || !cv.clientWidth) return; const s = Math.min(cv.clientWidth / img.w, cv.clientHeight / img.h) * 0.95; view = { s, x: (cv.clientWidth - img.w * s) / 2, y: (cv.clientHeight - img.h * s) / 2 }; }
  const toScr = ([x, y]) => [view.x + x * view.s, view.y + y * view.s];
  const toImg = (sx, sy) => [(sx - view.x) / view.s, (sy - view.y) / view.s];

  /* ----- снятие цвета клеток: 5 точек у центра, отбрасываем самую непохожую ----- */
  function sample() {
    if (!img || !quad) { grid = null; return; }
    const map = squareToQuad(quad), px = (x, y) => { x = Math.max(0, Math.min(img.w - 1, Math.round(x))); y = Math.max(0, Math.min(img.h - 1, Math.round(y))); const i = (y * img.w + x) * 4; return [img.data[i], img.data[i + 1], img.data[i + 2], img.data[i + 3]]; };
    grid = [];
    for (let j = 0; j < rows; j++) {
      const line = [];
      for (let i = 0; i < cols; i++) {
        const pts = [[0, 0], [-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].map(([du, dv]) => px(...map((i + 0.5 + du) / cols, (j + 0.5 + dv) / rows)));
        const mean = [0, 1, 2, 3].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
        const far = pts.reduce((m, p, k) => { const d = Math.hypot(p[0] - mean[0], p[1] - mean[1], p[2] - mean[2]); return d > m.d ? { d, k } : m; }, { d: -1, k: -1 }).k;
        const keep = pts.filter((_, k) => k !== far), c = [0, 1, 2, 3].map((k) => keep.reduce((s, p) => s + p[k], 0) / keep.length);
        line.push(c);
      }
      grid.push(line);
    }
  }

  /* ----- рисование: картинка, сетка с перспективой, ручки углов; справа — выпрямленные пиксели ----- */
  function draw() {
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#0b0b0b'; ctx.fillRect(0, 0, W, H);
    hint.textContent = img ? 'Тяните 4 угла по краям плоской части картинки (лучше по краям крайних пикселей), задайте число пикселей — сетка должна лечь по пикселям. Колесо или щипок — масштаб, тянуть вне углов — сдвиг.' : 'Нет картинки: загрузите референс на холст (кнопка «Референс» в 3D-виде) или откройте файл.';
    if (!img) { octx.clearRect(0, 0, out.width, out.height); return; }
    ctx.imageSmoothingEnabled = false; ctx.drawImage(img.el, view.x, view.y, img.w * view.s, img.h * view.s);
    if (quad) {
      const map = squareToQuad(quad);
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,0,255,.85)'; ctx.beginPath();
      for (let i = 0; i <= cols; i++) for (let k = 0; k <= 24; k++) { const [x, y] = toScr(map(i / cols, k / 24)); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      for (let j = 0; j <= rows; j++) for (let k = 0; k <= 24; k++) { const [x, y] = toScr(map(k / 24, j / rows)); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      quad.forEach((p, k) => { const [x, y] = toScr(p); ctx.fillStyle = ['#ff4d4d', '#ffd84d', '#4dff88', '#4dc3ff'][k]; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#000'; ctx.stroke(); });
    }
    if (grid) {
      const cell = Math.max(4, Math.floor(Math.min(out.clientWidth / cols, 260 / rows)));
      out.width = cols * cell; out.height = rows * cell; out.style.height = rows * cell + 'px';
      grid.forEach((line, j) => line.forEach((c, i) => { octx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${c[3] / 255})`; octx.fillRect(i * cell, j * cell, cell, cell); }));
    }
  }

  /* ----- мышь и пальцы: углы, сдвиг, масштаб ----- */
  const ptrs = new Map();
  cv.addEventListener('pointerdown', (ev) => {
    if (!img) return; cv.setPointerCapture(ev.pointerId); ptrs.set(ev.pointerId, [ev.offsetX, ev.offsetY]);
    if (ptrs.size === 2) { const [a, c] = [...ptrs.values()]; drag = { mode: 'pinch', d: Math.hypot(a[0] - c[0], a[1] - c[1]), s: view.s, m: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], v: { ...view } }; return; }
    const hit = quad ? quad.findIndex((p) => { const [x, y] = toScr(p); return Math.hypot(x - ev.offsetX, y - ev.offsetY) < 14; }) : -1;
    drag = hit >= 0 ? { mode: 'corner', k: hit } : { mode: 'pan', x: ev.offsetX, y: ev.offsetY };
  });
  cv.addEventListener('pointermove', (ev) => {
    if (!drag || !ptrs.has(ev.pointerId)) return; ptrs.set(ev.pointerId, [ev.offsetX, ev.offsetY]);
    if (drag.mode === 'corner') { quad[drag.k] = toImg(ev.offsetX, ev.offsetY); sample(); }
    else if (drag.mode === 'pan') { view.x += ev.offsetX - drag.x; view.y += ev.offsetY - drag.y; drag.x = ev.offsetX; drag.y = ev.offsetY; }
    else if (drag.mode === 'pinch' && ptrs.size === 2) { const [a, c] = [...ptrs.values()], s = Math.max(0.05, drag.s * Math.hypot(a[0] - c[0], a[1] - c[1]) / drag.d); view.s = s; view.x = drag.m[0] - (drag.m[0] - drag.v.x) * (s / drag.v.s); view.y = drag.m[1] - (drag.m[1] - drag.v.y) * (s / drag.v.s); }
    draw();
  });
  const up = (ev) => { ptrs.delete(ev.pointerId); if (!ptrs.size) { if (drag && drag.mode === 'corner') store.set('pixgrab.quad', quad); drag = null; } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (ev) => { ev.preventDefault(); const k = ev.deltaY > 0 ? 0.88 : 1.14, s = Math.max(0.05, view.s * k); view.x = ev.offsetX - (ev.offsetX - view.x) * (s / view.s); view.y = ev.offsetY - (ev.offsetY - view.y) * (s / view.s); view.s = s; draw(); }, { passive: false });

  /* ----- результат ----- */
  function applyToFace() {
    if (!grid) return toast('Сначала картинка и углы');
    const doc = app.doc, c = doc.sel;
    if (!c || c.type !== 'cube') return toast('Выделите куб или плоскость в модели');
    const face = faceSel.value, uv = c.faces[face].map(Math.round), x0 = Math.min(uv[0], uv[2]), y0 = Math.min(uv[1], uv[3]), w = Math.abs(uv[2] - uv[0]), hh = Math.abs(uv[3] - uv[1]);
    if (!w || !hh) return toast('У этой грани нет площади (у плоскости рисуют north/south или east/west)');
    doc.checkpoint({ tex: true });
    const d = doc.img.data, flipX = uv[2] < uv[0], flipY = uv[3] < uv[1];
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const gx = Math.floor(((flipX ? w - 1 - x : x) + 0.5) * cols / w), gy = Math.floor(((flipY ? hh - 1 - y : y) + 0.5) * rows / hh), p = grid[gy][gx], i = ((y0 + y) * doc.W + x0 + x) * 4;
      d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = p[3];
    }
    doc.flush(); bus.emit('texdone', doc); toast(`Пиксели ${cols}×${rows} положены на «${c.name}» (${face}, ${w}×${hh})`);
  }
  function savePNG() {
    if (!grid) return; const c = document.createElement('canvas'); c.width = cols; c.height = rows; const g = c.getContext('2d'), id = g.createImageData(cols, rows);
    grid.forEach((line, j) => line.forEach((p, i) => id.data.set(p.map(Math.round), (j * cols + i) * 4))); g.putImageData(id, 0, 0);
    c.toBlob((bl) => download(`pixels_${cols}x${rows}.png`, bl), 'image/png');
  }
  function copyText() {
    if (!grid) return;
    const pal = new Map(), chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const lines = grid.map((line) => line.map((p) => { const k = hex(p[0], p[1], p[2]); if (!pal.has(k)) pal.set(k, chars[pal.size % chars.length]); return p[3] < 40 ? '.' : pal.get(k); }).join(''));
    const text = `пиксели ${cols}×${rows}\n` + [...pal].map(([k, ch]) => `${ch} ${k}`).join('\n') + '\n' + lines.join('\n');
    navigator.clipboard.writeText(text).then(() => toast('Скопировано: палитра и строки'), () => { download(`pixels_${cols}x${rows}.txt`, text, 'text/plain'); });
  }

  onRefImage(() => { if (!own) loadRef(); });
  bus.on('tab', () => { if (!own) loadRef(); });
  new ResizeObserver(() => { if (img && !drag) fit(); draw(); }).observe(cv);
  loadRef();
  return el;
}
