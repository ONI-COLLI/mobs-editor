// Панели редактора (содержимое окон).
import { app, bus, setColor, setTool, selectBrush, saveBrushes, savePalettes, BRUSH_DEFAULT, BRUSH_PRESETS, PALETTE_PRESETS, rememberColor } from './state.js';
import { h, clamp, rgbToHsv, hsvToRgb, rgbToHsl, hslToRgb, toHex, toCss, parseHex, toast, pickFile, readDataURL, loadImage, download, round } from './util.js';
import { Stroke, adjustHSL, activePalette } from './paint.js';
import { MOBS, refreshFaces, faceRect, FACES, uvSize } from './model.js';
import { newSkin, loadMob } from './doc.js';
import { exportBB, exportWarnings, mythicYAML, safeName } from './bbmodel.js';
import { icon } from './icons.js';

const hex6 = (c) => toHex({ r: c.r, g: c.g, b: c.b });

/* ================= Инструменты ================= */
const PAINT_TOOLS = [['brush', 'brush', 'Кисть', 'B'], ['eraser', 'eraser', 'Ластик', 'E'], ['fill', 'fill', 'Заливка', 'G'], ['pick', 'pick', 'Пипетка', 'I'], ['line', 'line', 'Линия', 'L'], ['rect', 'rect', 'Рамка', 'R']];
const MODEL_TOOLS = [['move', 'move', 'Сдвиг', 'V'], ['rotate', 'rotate', 'Поворот', 'T'], ['scale', 'scale', 'Размер: потяните за грань выделенного куба — растягивается по пикселю', 'S']];
/** Узкая вертикальная полоса инструментов: только иконки, названия — во всплывающих подсказках. */
export function toolBar(actions) {
  const btns = {};
  const mk = ([id, ic, name, key]) => (btns[id] = h('button', { class: 'tb-btn', title: `${name} (${key})`, onclick: () => setTool(id) }, icon(ic, 19)));
  const addEl = (size, name) => () => { const doc = app.doc, r = doc.addCube(size, hex6(app.color), name); if (r.grown) toast(`Текстура увеличена до ${doc.W}×${doc.H}`); setTool('scale'); toast(size[2] === 0 ? 'Плоскость добавлена: тяните её края, чтобы растянуть' : 'Куб добавлен: тяните грани, чтобы растянуть по пикселю'); };
  const addBox = h('div', { class: 'tb-group' },
    h('button', { class: 'tb-btn', title: 'Добавить куб (3D-элемент) в выбранную кость', onclick: addEl([4, 4, 4], 'cube') }, icon('cube', 19)),
    h('button', { class: 'tb-btn', title: 'Добавить плоскость (2D-элемент)', onclick: addEl([8, 8, 0], 'plane') }, icon('plane', 19)));
  const modelBox = h('div', { class: 'tb-group' }, MODEL_TOOLS.map(mk));
  const mirror = h('button', { class: 'tb-btn', title: 'Зеркало по X (M): симметричное рисование на парных частях', onclick: () => { app.mirror = !app.mirror; bus.emit('opt'); } }, icon('mirror', 19));
  const el = h('div', { class: 'toolbar' }, h('div', { class: 'tb-group' }, PAINT_TOOLS.map(mk)), modelBox, addBox, h('div', { class: 'tb-group' }, mirror),
    h('div', { class: 'tb-group' }, h('button', { class: 'tb-btn', title: 'Отменить (Ctrl+Z)', onclick: () => actions.undo() }, icon('undo', 19)), h('button', { class: 'tb-btn', title: 'Повторить (Ctrl+Y)', onclick: () => actions.redo() }, icon('redo', 19))));
  const refresh = () => {
    for (const id in btns) btns[id].classList.toggle('active', app.tool === id);
    modelBox.style.display = addBox.style.display = app.tab === 'mob' ? '' : 'none';
    mirror.classList.toggle('active', app.mirror);
  };
  bus.on('tool', refresh); bus.on('tab', refresh); bus.on('opt', refresh);
  refresh();
  return el;
}
/** Параметры рисования и моделирования (раздел вкладки «Кисть»). */
export function toolOptions() {
  const KEYS = ['mirror', 'lockAlpha', 'fillFace', 'fillContig'];
  const modelBox = h('div', { class: 'pad', style: { padding: 0 } }, h('div', { class: 'sect' }, 'Моделирование'),
    h('div', { class: 'row' }, h('label', null, 'Шаг сетки'), sel([[1, '1'], [0.5, '0.5'], [0.25, '0.25'], [0, 'нет']], () => app.snap, (v) => { app.snap = +v; bus.emit('snap'); })),
    h('div', { class: 'row' }, h('label', null, 'Шаг поворота'), sel([[22.5, '22.5°'], [5, '5°'], [1, '1°'], [0, 'нет']], () => app.rotSnap, (v) => { app.rotSnap = +v; bus.emit('snap'); })));
  const chk = (txt, key, title) => { const c = h('input', { type: 'checkbox', checked: app[key], onchange: () => { app[key] = c.checked; bus.emit('opt'); } }); return h('label', { class: 'chk', title }, c, txt); };
  const tol = h('input', { type: 'range', min: 0, max: 128, value: app.fillTol, oninput: () => { app.fillTol = +tol.value; tolV.textContent = tol.value; } }), tolV = h('span', { class: 'val' }, '0');
  const el = h('div', { class: 'pad' },
    h('div', { class: 'sect' }, 'Параметры рисования'),
    chk('Зеркало по X', 'mirror', 'Симметричное рисование на парных частях модели (клавиша M)'),
    chk('Не трогать прозрачные', 'lockAlpha', 'Рисовать только по уже закрашенным пикселям'),
    chk('Заливка в пределах грани', 'fillFace'), chk('Заливка только смежных', 'fillContig'),
    h('div', { class: 'row' }, h('label', null, 'Допуск заливки'), tol, tolV),
    modelBox,
    h('div', { class: 'hint' }, 'Alt — пипетка · Ctrl — обратить осветление/затемнение · Shift+рамка — залитый прямоугольник · [ ] — размер кисти · X — поменять цвета'));
  const refresh = () => {
    modelBox.style.display = app.tab === 'mob' ? '' : 'none';
    el.querySelectorAll('input[type=checkbox]').forEach((c, i) => { c.checked = app[KEYS[i]]; });
  };
  bus.on('tab', refresh); bus.on('opt', refresh);
  refresh();
  return el;
}
function sel(options, get, set) {
  const s = h('select', { onchange: () => set(s.value) }, options.map(([v, t]) => h('option', { value: v, selected: String(get()) === String(v) }, t)));
  return s;
}

/* ================= Кисти ================= */
export function brushPanel() {
  const chips = h('div', { class: 'wrap' });
  const prev = h('canvas', { class: 'brush-prev', width: 96, height: 20 });
  const ctrls = [];
  const slider = (label, key, min, max, step = 1, suffix = '') => {
    const inp = h('input', { type: 'range', min, max, step, oninput: () => { app.brush[key] = +inp.value; val.textContent = inp.value + suffix; changed(); } });
    const val = h('span', { class: 'val' });
    const row = h('div', { class: 'row' }, h('label', null, label), inp, val);
    ctrls.push({ row, key, upd: () => { inp.value = app.brush[key]; val.textContent = app.brush[key] + suffix; } });
    return row;
  };
  const select = (label, key, options) => {
    const s = h('select', { onchange: () => { app.brush[key] = s.value; changed(); refresh(); } }, options.map(([v, t]) => h('option', { value: v }, t)));
    const row = h('div', { class: 'row' }, h('label', null, label), s);
    ctrls.push({ row, key, upd: () => { s.value = app.brush[key]; } });
    return row;
  };
  const nameInp = h('input', { type: 'text', onchange: () => { app.brush.name = nameInp.value || 'Кисть'; } });
  const rows = {
    mode: select('Режим', 'mode', [['paint', 'Краска'], ['erase', 'Стирание'], ['lighten', 'Осветление'], ['darken', 'Затемнение'], ['jitter', 'Шум по пикселям']]),
    source: select('Источник цвета', 'source', [['color', 'Текущий цвет'], ['palette', 'Случайный из палитры']]),
    size: slider('Размер', 'size', 1, 16, 1, 'px'),
    shape: select('Форма', 'shape', [['square', 'Квадрат'], ['round', 'Круг']]),
    opacity: slider('Непрозрачность', 'opacity', 1, 100, 1, '%'),
    density: slider('Плотность', 'density', 1, 100, 1, '%'),
    strength: slider('Сила', 'strength', 1, 50, 1, '%'),
    noise: slider('Шум яркости', 'noise', 0, 50, 1, '%'),
    hue: slider('Разброс оттенка', 'hue', 0, 60, 1, '°'),
    sat: slider('Разброс насыщ.', 'sat', 0, 50, 1, '%'),
  };
  const drawPreview = () => {
    const W = 96, H = 20, ctx = prev.getContext('2d'), img = ctx.createImageData(W, H), b = app.brush;
    if (b.mode !== 'paint') { // подложка, чтобы было видно эффект
      for (let i = 0; i < W * H; i++) { img.data[i * 4] = app.color.r; img.data[i * 4 + 1] = app.color.g; img.data[i * 4 + 2] = app.color.b; img.data[i * 4 + 3] = 255; }
    }
    const st = new Stroke({ W, H, img }, { brush: { ...b, size: Math.min(b.size, 12) }, palette: activePalette(), mirrorMap: null, lockAlpha: false });
    let px = 6, py = 10;
    for (let x = 6; x < W - 6; x++) { const y = Math.round(10 + Math.sin((x - 6) / 14) * 4); st.line(px, py, x, y); px = x; py = y; }
    ctx.putImageData(img, 0, 0);
  };
  const changed = () => { drawPreview(); bus.emit('brushparam'); };
  const refresh = () => {
    chips.replaceChildren(...app.brushes.map((b, i) => h('button', { class: 'btn' + (i === app.brushIndex ? ' active' : ''), onclick: () => selectBrush(i) }, b.name)));
    nameInp.value = app.brush.name;
    ctrls.forEach((c) => c.upd());
    const m = app.brush.mode, paint = m === 'paint';
    rows.source.style.display = paint ? '' : 'none';
    rows.strength.style.display = m === 'lighten' || m === 'darken' ? '' : 'none';
    rows.noise.style.display = paint || m === 'jitter' ? '' : 'none';
    rows.sat.style.display = paint || m === 'jitter' ? '' : 'none';
    drawPreview();
  };
  const el = h('div', { class: 'pad' },
    h('div', { class: 'sect' }, 'Наборы кистей'), chips, prev,
    h('div', { class: 'sect' }, 'Настройка'),
    h('div', { class: 'row' }, h('label', null, 'Название'), nameInp),
    Object.values(rows),
    h('div', { class: 'wrap' },
      h('button', { class: 'btn', title: 'Записать изменения в выбранный набор', onclick: () => { app.brushes[app.brushIndex] = { ...app.brush }; saveBrushes(); refresh(); toast('Кисть сохранена'); } }, 'Сохранить'),
      h('button', { class: 'btn', onclick: () => { const b = { ...app.brush }; if (app.brushes.some((x) => x.name === b.name)) b.name += ' 2'; app.brushes.push(b); app.brushIndex = app.brushes.length - 1; app.brush = { ...b }; saveBrushes(); refresh(); } }, 'Как новую'),
      h('button', { class: 'btn danger', onclick: () => { if (app.brushes.length < 2) return; app.brushes.splice(app.brushIndex, 1); saveBrushes(); selectBrush(Math.max(0, app.brushIndex - 1)); } }, 'Удалить'),
      h('button', { class: 'btn', title: 'Вернуть стандартный набор кистей', onclick: () => { if (!confirm('Сбросить все кисти к стандартным?')) return; app.brushes = BRUSH_PRESETS.map((b) => ({ ...b })); saveBrushes(); selectBrush(0); } }, 'Сброс')));
  bus.on('brush', refresh); bus.on('color', drawPreview); bus.on('palette', drawPreview);
  refresh();
  return el;
}

/* ================= Цвет ================= */
export function colorPanel() {
  const sv = h('canvas', { class: 'sv', width: 160, height: 110 }), hueC = h('canvas', { class: 'strip', width: 180, height: 10 });
  let hsv = rgbToHsv(app.color.r, app.color.g, app.color.b), self = false;
  const alpha = h('input', { type: 'range', min: 0, max: 255, oninput: () => push({ a: +alpha.value }) });
  const hexInp = h('input', { type: 'text', spellcheck: false, onchange: () => { const c = parseHex(hexInp.value); if (c) setColor(c, true); else sync(); } });
  const sw1 = h('div', { class: 'swatch big', title: 'Основной цвет' }), sw2 = h('div', { class: 'swatch big', title: 'Второй цвет (X — поменять)', onclick: () => swap() });
  const recent = h('div', { class: 'wrap' });
  const swap = () => { const c = app.color; app.color = app.color2; app.color2 = c; bus.emit('color'); };
  const push = (o) => { self = true; const [r, g, b] = hsvToRgb(hsv[0], hsv[1], hsv[2]); setColor({ r, g, b, a: app.color.a, ...o }); self = false; };
  const draw = () => {
    const c = sv.getContext('2d'), W = sv.width, H = sv.height, [r, g, b] = hsvToRgb(hsv[0], 1, 1);
    let gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, `rgb(${r},${g},${b})`);
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    const x = hsv[1] * W, y = (1 - hsv[2]) * H;
    c.strokeStyle = '#000'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 5, 0, 7); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 5, 0, 7); c.stroke();
    const hc = hueC.getContext('2d'); gr = hc.createLinearGradient(0, 0, hueC.width, 0);
    for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, `hsl(${i * 60},100%,50%)`);
    hc.fillStyle = gr; hc.fillRect(0, 0, hueC.width, 10);
    hc.fillStyle = '#fff'; hc.strokeStyle = '#000'; const hx = (hsv[0] / 360) * hueC.width; hc.fillRect(hx - 2, 0, 4, 10); hc.strokeRect(hx - 2.5, 0.5, 5, 9);
  };
  const sync = () => {
    if (!self) { const n = rgbToHsv(app.color.r, app.color.g, app.color.b); hsv = [n[1] > 0.001 && n[2] > 0.001 ? n[0] : hsv[0], n[2] > 0.001 ? n[1] : hsv[1], n[2]]; }
    alpha.value = app.color.a; hexInp.value = toHex(app.color);
    sw1.style.setProperty('--c', toCss(app.color)); sw2.style.setProperty('--c', toCss(app.color2));
    draw();
  };
  const dragOn = (cv, fn) => {
    const mv = (ev) => { const r = cv.getBoundingClientRect(); fn(clamp((ev.clientX - r.left) / r.width, 0, 1), clamp((ev.clientY - r.top) / r.height, 0, 1)); };
    cv.addEventListener('pointerdown', (ev) => { cv.setPointerCapture(ev.pointerId); mv(ev); cv.onpointermove = mv; });
    cv.addEventListener('pointerup', () => { cv.onpointermove = null; });
  };
  dragOn(sv, (x, y) => { hsv[1] = x; hsv[2] = 1 - y; push(); });
  dragOn(hueC, (x) => { hsv[0] = Math.min(359.9, x * 360); push(); });
  const drawRecent = () => recent.replaceChildren(...app.recent.map((c) => { const s = h('div', { class: 'swatch', title: toHex(c), onclick: () => setColor(c) }); s.style.setProperty('--c', toCss(c)); return s; }));
  bus.on('color', sync); bus.on('recent', drawRecent);
  sync();
  return h('div', { class: 'pad' }, sv, hueC,
    h('div', { class: 'row' }, h('label', { style: { width: '70px' } }, 'Прозрачность'), alpha),
    h('div', { class: 'row' }, sw1, sw2, hexInp),
    h('div', { class: 'sect' }, 'Недавние'), recent);
}

/* ================= Палитра ================= */
export function palettePanel() {
  const select = h('select', { onchange: () => { app.paletteIndex = +select.value; app.marked.clear(); refresh(); bus.emit('palette'); } });
  const grid = h('div', { class: 'wrap' });
  const pal = () => app.palettes[app.paletteIndex];
  const commit = () => { savePalettes(); refresh(); bus.emit('palette'); };
  const refresh = () => {
    select.replaceChildren(...app.palettes.map((p, i) => h('option', { value: i, selected: i === app.paletteIndex }, p.name)));
    grid.replaceChildren(...pal().colors.map((hex, i) => {
      const s = h('div', {
        class: 'swatch' + (app.marked.has(i) ? ' marked' : ''), title: hex,
        onclick: (ev) => {
          if (ev.ctrlKey) { app.marked.has(i) ? app.marked.delete(i) : app.marked.add(i); refresh(); bus.emit('palette'); return; }
          if (ev.shiftKey) { pal().colors.splice(i, 1); app.marked.clear(); return commit(); }
          const c = parseHex(hex); if (c) setColor(c, true);
        },
        oncontextmenu: (ev) => { ev.preventDefault(); pal().colors.splice(i, 1); app.marked.clear(); commit(); },
      });
      s.style.setProperty('--c', hex); return s;
    }));
  };
  const add = (hex) => { if (!pal().colors.includes(hex)) pal().colors.push(hex); };
  const el = h('div', { class: 'pad' },
    h('div', { class: 'row' }, select,
      h('button', { class: 'btn', title: 'Новая палитра', onclick: () => { const n = prompt('Название палитры', 'Моя палитра'); if (!n) return; app.palettes.push({ name: n, colors: [] }); app.paletteIndex = app.palettes.length - 1; app.marked.clear(); commit(); } }, icon('plus', 14)),
      h('button', { class: 'btn danger', title: 'Удалить палитру', onclick: () => { if (app.palettes.length < 2 || !confirm(`Удалить палитру «${pal().name}»?`)) return; app.palettes.splice(app.paletteIndex, 1); app.paletteIndex = 0; app.marked.clear(); commit(); } }, icon('trash', 14))),
    grid,
    h('div', { class: 'wrap' },
      h('button', { class: 'btn', onclick: () => { add(hex6(app.color)); commit(); } }, '+ Текущий цвет'),
      h('button', { class: 'btn', title: 'Добавить 6 оттенков текущего цвета от тёмного к светлому', onclick: () => {
        const [hu, s, l] = rgbToHsl(app.color.r, app.color.g, app.color.b);
        for (let i = -3; i <= 2; i++) { const [r, g, b] = hslToRgb(hu - i * 5, clamp(s - i * 0.03, 0, 1), clamp(l + i * 0.09, 0.03, 0.97)); add(hex6({ r, g, b })); }
        commit();
      } }, 'Оттенки'),
      h('button', { class: 'btn', title: 'Собрать цвета из текущей текстуры', onclick: () => {
        const d = app.doc.img.data, cnt = new Map();
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const k = hex6({ r: d[i], g: d[i + 1], b: d[i + 2] }); cnt.set(k, (cnt.get(k) || 0) + 1); }
        [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 48).forEach(([k]) => add(k)); commit();
      } }, 'Из текстуры'),
      h('button', { class: 'btn', title: 'Вернуть стандартные палитры', onclick: () => { if (!confirm('Сбросить все палитры к стандартным?')) return; app.palettes = PALETTE_PRESETS.map((p) => ({ name: p.name, colors: [...p.colors] })); app.paletteIndex = 0; app.marked.clear(); commit(); } }, 'Сброс')),
    h('div', { class: 'hint' }, 'Клик — выбрать цвет · ПКМ или Shift+клик — удалить · Ctrl+клик — отметить цвета для кисти «Шум палитры» (без отметок берётся вся палитра)'));
  refresh();
  return el;
}

/* ================= Структура (части модели) ================= */
export function outlinerPanel() {
  const head = h('div', { class: 'pad', style: { paddingBottom: 0 } }), tree = h('div', { class: 'tree', style: { padding: '6px' } });
  const el = h('div', null, head, tree);
  const setLayer = (overlay, on) => { const doc = app.doc; doc.walk((n) => { if (n.type === 'cube' && !!n.layer === overlay) n.visible = on; }); bus.emit('doc', doc); };
  const layerOn = (overlay) => { let on = false; app.doc.walk((n) => { if (n.type === 'cube' && !!n.layer === overlay && n.visible !== false) on = true; }); return on; };
  const refresh = () => {
    const doc = app.doc;
    if (app.tab === 'skin') {
      const chk = (txt, overlay) => { const c = h('input', { type: 'checkbox', checked: layerOn(overlay), onchange: () => setLayer(overlay, c.checked) }); return h('label', { class: 'chk' }, c, txt); };
      head.replaceChildren(
        h('div', { class: 'row' }, h('label', null, 'Модель'), sel([['0', 'Классическая (руки 4px)'], ['1', 'Тонкая (руки 3px)']], () => (doc.slim ? '1' : '0'), (v) => { doc.checkpoint({ model: true }); newSkin(doc, v === '1', true); })),
        h('div', { class: 'row' }, chk('Основной слой', false), chk('Второй слой', true)),
        h('div', { class: 'hint' }, 'Чтобы рисовать на втором слое в 3D — включите его; чтобы рисовать под ним — выключите.'));
    } else {
      const b = (txt, title, fn, cls = '') => h('button', { class: 'btn ' + cls, title, onclick: fn }, txt);
      head.replaceChildren(h('div', { class: 'wrap' },
        b([icon('cube', 14), 'Куб'], '3D-элемент', () => { const r = doc.addCube([4, 4, 4], hex6(app.color), 'cube'); if (r.grown) toast(`Текстура увеличена до ${doc.W}×${doc.H}`); setTool('move'); }),
        b([icon('plane', 14), 'Плоскость'], '2D-элемент (плоскость нулевой толщины)', () => { const r = doc.addCube([8, 8, 0], hex6(app.color), 'plane'); if (r.grown) toast(`Текстура увеличена до ${doc.W}×${doc.H}`); setTool('move'); }),
        b([icon('image', 14), '2D из картинки'], 'Плоскость с рисунком из PNG (предмет, перо, руна): прозрачные места остаются прозрачными', async () => {
          const f = await pickFile('image/*'); if (!f) return;
          try {
            const img = await loadImage(await readDataURL(f));
            let w = img.naturalWidth || img.width, hh = img.naturalHeight || img.height;
            const k = Math.min(1, 64 / Math.max(w, hh)); w = Math.max(1, Math.round(w * k)); hh = Math.max(1, Math.round(hh * k));
            const c = document.createElement('canvas'); c.width = w; c.height = hh;
            const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, w, hh);
            const px = g.getImageData(0, 0, w, hh).data;
            const r = doc.addCube([w, hh, 0], hex6(app.color), safeName(f.name.replace(/\.[^.]+$/, '')) || 'item'), cube = r.cube, d = doc.img.data, W = doc.W;
            for (const face of ['north', 'south']) {               // спереди как на картинке, сзади — отражённо
              const fr = faceRect(cube.faces[face]);
              for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
                const sx = face === 'north' ? x : w - 1 - x, i = (y * w + sx) * 4, j = ((fr.y + y) * W + fr.x + x) * 4;
                d[j] = px[i]; d[j + 1] = px[i + 1]; d[j + 2] = px[i + 2]; d[j + 3] = px[i + 3];
              }
            }
            doc.flush(); bus.emit('doc', doc); bus.emit('texdone', doc); setTool('move');
            toast(`2D-элемент ${w}×${hh}` + (k < 1 ? ' (картинка уменьшена до 64 px)' : '') + (r.grown ? `, текстура увеличена до ${doc.W}×${doc.H}` : ''));
          } catch (e) { toast('Не удалось прочитать картинку: ' + e.message); }
        }),
        b([icon('bone', 14), 'Кость'], 'Группа элементов (кость BetterModel)', () => doc.addBone()),
        b([icon('copy', 14), 'Копия'], 'Дублировать (Ctrl+D)', () => doc.duplicateSelected()),
        b([icon('trash', 14), 'Удалить'], 'Delete', () => doc.removeSelected(), 'danger')));
    }
    const rows = [];
    const add = (list, depth) => list.forEach((n) => {
      const eye = h('span', { class: 'eye' + (n.visible === false ? ' off' : ''), title: 'Показать/скрыть', onclick: (ev) => { ev.stopPropagation(); n.visible = n.visible === false; bus.emit('doc', doc); } }, icon(n.visible === false ? 'eyeOff' : 'eye', 14));
      rows.push(h('div', { class: 'node' + (doc.selected === n.id ? ' sel' : ''), style: { paddingLeft: 6 + depth * 14 + 'px' }, onclick: () => { doc.selected = doc.selected === n.id && app.tab === 'skin' ? null : n.id; bus.emit('select'); } },
        eye, h('span', { class: 'ic' }, icon(n.type === 'bone' ? 'bone' : n.size.includes(0) ? 'plane' : 'cube', 13)), n.name, n.layer ? h('span', { class: 'tag' }, '2 слой') : null));
      if (n.type === 'bone') add(n.children, depth + 1);
    });
    add(doc.children, 0);
    tree.replaceChildren(...(rows.length ? rows : [h('div', { class: 'hint' }, 'Модель пуста. Добавьте кость и элементы или выберите моба в окне «Стандартные мобы».')]));
  };
  bus.on('doc', (d) => { if (d === app.doc) refresh(); }); bus.on('tab', refresh); bus.on('select', refresh);
  return el;
}

/* ================= Свойства элемента (мобы) ================= */
export function propsPanel() {
  const el = h('div', { class: 'pad' });
  const refresh = () => {
    const doc = app.doc, n = doc.sel;
    if (app.tab !== 'mob') return;
    if (!n) return el.replaceChildren(h('div', { class: 'hint' }, 'Выберите элемент в окне «Структура» или кликните по нему в 3D (инструменты «Сдвиг», «Поворот», «Размер»).'));
    const edit = (fn, tex) => { doc.checkpoint({ model: true, tex: !!tex }); fn(); doc.invalidate(); doc.flush(); bus.emit('doc', doc); bus.emit('texdone', doc); };
    const vec = (label, arr, apply, step = 1, min) => h('div', { class: 'row' }, h('label', null, label), h('div', { class: 'vec' }, [0, 1, 2].map((i) => {
      const inp = h('input', { type: 'number', step, value: round(arr[i]), min, title: 'XYZ'[i], onchange: () => { const v = parseFloat(inp.value); if (isNaN(v)) return; const a = [...arr]; a[i] = min != null ? Math.max(min, v) : v; apply(a); } });
      return inp;
    })));
    const nameInp = h('input', { type: 'text', value: n.name, onchange: () => edit(() => { n.name = nameInp.value.trim() || n.name; }) });
    const bones = []; const inside = new Set();
    if (n.type === 'bone') doc.walk((c) => inside.add(c.id), n.children);
    doc.walk((b) => { if (b.type === 'bone' && b !== n && !inside.has(b.id)) bones.push(b); });
    const parent = doc.parentOf(n.id);
    const parentSel = sel([['', '(корень)'], ...bones.map((b) => [b.id, b.name])], () => parent?.id || '', (v) => edit(() => doc.reparent(n, v)));
    const kids = [h('div', { class: 'row' }, h('label', null, 'Имя'), nameInp), h('div', { class: 'row' }, h('label', null, 'Родитель'), parentSel)];
    if (n.type === 'cube') {
      const s0 = [...n.size];
      const inf = h('input', { type: 'number', step: 0.05, value: n.inflate, onchange: () => edit(() => { n.inflate = parseFloat(inf.value) || 0; }) });
      const u = h('input', { type: 'number', step: 1, min: 0, value: n.uv[0], onchange: () => edit(() => { n.uv[0] = Math.max(0, parseInt(u.value) || 0); n.uvFree = false; refreshFaces(n); }) });
      const v = h('input', { type: 'number', step: 1, min: 0, value: n.uv[1], onchange: () => edit(() => { n.uv[1] = Math.max(0, parseInt(v.value) || 0); n.uvFree = false; refreshFaces(n); }) });
      const mir = h('input', { type: 'checkbox', checked: n.mirror, onchange: () => edit(() => { n.mirror = mir.checked; n.uvFree = false; refreshFaces(n); }) });
      kids.push(
        vec('Позиция', n.from, (a) => edit(() => { n.from = a; }), app.snap || 0.25),
        vec('Размер', n.size, (a) => edit(() => { const f0 = JSON.parse(JSON.stringify(n.faces)); n.size = a; doc.reallocCube(n, f0); doc.invalidate(); if (a.some((x, i) => x > s0[i])) doc.fillCube(n, hex6(app.color), 'empty'); }, true), app.snap || 0.25, 0),
        vec('Пивот', n.origin, (a) => edit(() => { n.origin = a; }), app.snap || 0.25),
        vec('Поворот°', n.rotation, (a) => edit(() => { n.rotation = a; }), 22.5),
        h('div', { class: 'row' }, h('label', null, 'Раздувание'), inf),
        h('div', { class: 'row' }, h('label', null, 'UV смещение'), u, v, h('label', { class: 'chk', style: { width: 'auto' } }, mir, 'зеркало')),
        h('div', { class: 'wrap' },
          h('button', { class: 'btn', title: 'Найти свободное место на текстуре и перенести туда рисунок', onclick: () => edit(() => {
            const old = n.faces, d0 = new Uint8ClampedArray(doc.img.data), W0 = doc.W, H0 = doc.H;
            n.faces = Object.fromEntries(FACES.map((f) => [f, [0, 0, 0, 0]])); doc.invalidate();
            n.uv = doc.allocUV(uvSize(n)); refreshFaces(n);
            const d = doc.img.data, W = doc.W; // текстура могла вырасти — читаем из копии со старой шириной
            for (const f of FACES) {
              const a = faceRect(old[f]), b = faceRect(n.faces[f]);
              for (let y = 0; y < Math.min(a.h, b.h); y++) for (let x = 0; x < Math.min(a.w, b.w); x++) {
                if (a.x + x >= W0 || a.y + y >= H0) continue;
                const i = ((a.y + y) * W0 + a.x + x) * 4, j = ((b.y + y) * W + b.x + x) * 4;
                d[j] = d0[i]; d[j + 1] = d0[i + 1]; d[j + 2] = d0[i + 2]; d[j + 3] = d0[i + 3];
              }
            }
          }, true) }, 'Новая развёртка'),
          h('button', { class: 'btn', onclick: () => edit(() => doc.fillCube(n, hex6(app.color)), true) }, 'Залить цветом'),
          h('button', { class: 'btn', title: 'Отразить элемент на другую сторону по оси X', onclick: () => edit(() => { n.from[0] = -(n.from[0] + n.size[0]); n.origin[0] = -n.origin[0]; n.rotation = [n.rotation[0], -n.rotation[1], -n.rotation[2]]; }) }, 'Отразить по X')),
        n.size.includes(0) ? h('div', { class: 'hint' }, '2D-элемент: плоскость нулевой толщины, рисуется с двух сторон.') : null);
    } else {
      kids.push(
        vec('Пивот', n.origin, (a) => edit(() => { n.origin = a; }), app.snap || 0.25),
        vec('Поворот°', n.rotation, (a) => edit(() => { n.rotation = a; }), 5),
        h('div', { class: 'hint' }, 'Инструмент «Сдвиг» двигает кость вместе со всем содержимым. Префиксы имён для BetterModel: h_ — кость следует за поворотом головы, hi_ — вместе с дочерними; b_ / hitbox — хитбокс; p_ — место всадника; tag_ — табличка с именем.'));
    }
    el.replaceChildren(...kids.filter(Boolean));
  };
  bus.on('doc', (d) => { if (d === app.doc) refresh(); }); bus.on('tab', refresh); bus.on('select', refresh); bus.on('snap', refresh);
  return el;
}

/* ================= Стандартные мобы ================= */
export function libraryPanel(actions) {
  const card = (name, sub, color, fn) => { const d = h('div', { class: 'dot' }); d.style.background = color; return h('div', { class: 'card', onclick: fn }, d, h('div', null, name, h('small', null, sub))); };
  const van = h('input', { type: 'checkbox', checked: app.vanilla, onchange: () => { app.vanilla = van.checked; } });
  const load = async (id, name) => {
    const doc = app.docs.mob;
    if (doc.children.length && !confirm(`Заменить текущую модель на «${name}»? (можно отменить через Ctrl+Z)`)) return;
    doc.checkpoint({ model: true, tex: true });
    const p = loadMob(doc, id, app.vanilla); bus.emit('tab'); bus.emit('texdone', doc);
    const ok = await p;
    if (id && app.vanilla && !ok) toast('Оригинальной текстуры здесь нет — показана заготовка. Текстуры Mojang не публикуются; в локальной версии их копирует tools/extract-vanilla.ps1');
  };
  return h('div', { class: 'pad' },
    h('label', { class: 'chk', title: 'Текстуры берутся из папки public/vanilla, куда их копирует tools/extract-vanilla.ps1 из вашего клиента Minecraft' }, van, 'Оригинальная текстура Minecraft'),
    h('div', { class: 'hint' }, 'Выберите моба для перекраски. Без галочки загружается однотонная заготовка редактора.'),
    MOBS.map((m) => card(m.name, `${m.tex[0]}×${m.tex[1]} · ${m.type}`, m.color, () => load(m.id, m.name))),
    card('Пустая модель', 'начать с нуля', '#14161b', () => load(null, 'пустую модель')),
    h('button', { class: 'btn', onclick: () => actions.openPNG() }, 'Загрузить текстуру PNG…'));
}

/* ================= Экспорт BetterModel + MythicMobs ================= */
export function exportPanel() {
  const TYPES = ['ZOMBIE', 'SKELETON', 'CREEPER', 'PIG', 'COW', 'CHICKEN', 'SPIDER', 'ENDERMAN', 'HUSK', 'WOLF', 'IRON_GOLEM', 'VILLAGER', 'BLAZE', 'SLIME'];
  const o = { display: '&cМой моб', health: 20, damage: 4, speed: 0.25, scale: 1, silent: true };
  const out = h('textarea', { rows: 13, readOnly: true, spellcheck: false }), warn = h('div');
  const idInp = h('input', { type: 'text', onchange: () => { app.docs.mob.name = safeName(idInp.value); bus.emit('texdone', app.docs.mob); refresh(); } });
  const typeSel = h('select', { onchange: () => { app.docs.mob.mobType = typeSel.value; refresh(); } }, TYPES.map((t) => h('option', null, t)));
  const fld = (label, key, type = 'number', step = 1) => { const i = h('input', { type, step, value: o[key], onchange: () => { o[key] = type === 'number' ? parseFloat(i.value) || 0 : i.value; refresh(); } }); return h('div', { class: 'row' }, h('label', null, label), i); };
  const sil = h('input', { type: 'checkbox', checked: true, onchange: () => { o.silent = sil.checked; refresh(); } });
  const yaml = () => mythicYAML({ ...o, id: app.docs.mob.name, type: app.docs.mob.mobType });
  const refresh = () => {
    const doc = app.docs.mob;
    idInp.value = doc.name; typeSel.value = doc.mobType; out.value = yaml();
    warn.replaceChildren(...exportWarnings(doc).map((w) => h('div', { class: 'warn' }, icon('warn', 13), ' ' + w)));
  };
  bus.on('doc', (d) => { if (d === app.docs.mob) refresh(); }); bus.on('tab', refresh);
  return h('div', { class: 'pad' },
    h('div', { class: 'row' }, h('label', null, 'ID модели/моба'), idInp),
    h('div', { class: 'row' }, h('label', null, 'Базовый моб'), typeSel),
    fld('Имя (Display)', 'display', 'text'), fld('Здоровье', 'health'), fld('Урон', 'damage'), fld('Скорость', 'speed', 'number', 0.05), fld('Масштаб', 'scale', 'number', 0.1),
    h('label', { class: 'chk' }, sil, 'Без звуков базового моба'),
    warn,
    h('div', { class: 'wrap' },
      h('button', { class: 'btn primary', onclick: () => { const d = app.docs.mob; download(safeName(d.name) + '.bbmodel', exportBB(d), 'application/json'); } }, 'Скачать .bbmodel'),
      h('button', { class: 'btn', onclick: () => download(safeName(app.docs.mob.name) + '.yml', yaml(), 'text/yaml') }, 'Скачать .yml'),
      h('button', { class: 'btn', onclick: () => navigator.clipboard.writeText(yaml()).then(() => toast('YAML скопирован')) }, 'Копировать')),
    out,
    h('div', { class: 'hint' }, '1) .bbmodel → plugins/BetterModel/models/  2) .yml → plugins/MythicMobs/Mobs/  3) /bettermodel reload и /mm reload  4) проверка: /bettermodel spawn <id> или /mm mobs spawn <id>. Анимации из окна «Анимации» попадают в .bbmodel; idle, walk, spawn и death BetterModel проигрывает сам, остальные — механикой state{s=имя}.'));
}

/* ================= Цветокоррекция ================= */
export function adjustPanel() {
  let base = null, baseDoc = null;
  const vals = { h: 0, s: 0, l: 0 };
  const scope = h('select', null, h('option', { value: 'all' }, 'Вся текстура'), h('option', { value: 'sel' }, 'Выбранный элемент'));
  const apply = () => {
    const doc = app.doc;
    if (!base || baseDoc !== doc || base.length !== doc.img.data.length) { doc.checkpoint({ tex: true }); base = new Uint8ClampedArray(doc.img.data); baseDoc = doc; }
    let rects = null;
    if (scope.value === 'sel' && doc.sel) { const ids = new Set(); if (doc.sel.type === 'cube') ids.add(doc.sel.id); else doc.walk((n) => ids.add(n.id), doc.sel.children); rects = doc.faceRects().filter((r) => ids.has(r.cube.id)); }
    adjustHSL(base, doc.img.data, doc.W, doc.H, vals.h, vals.s / 100, vals.l / 100, rects);
    doc.flush();
  };
  const sliders = [];
  const sl = (label, key, min, max) => {
    const inp = h('input', { type: 'range', min, max, value: 0, oninput: () => { vals[key] = +inp.value; val.textContent = inp.value; apply(); } }), val = h('span', { class: 'val' }, '0');
    sliders.push(() => { inp.value = 0; val.textContent = '0'; vals[key] = 0; });
    return h('div', { class: 'row' }, h('label', null, label), inp, val);
  };
  const reset = () => { sliders.forEach((f) => f()); base = null; baseDoc = null; };
  bus.on('tab', reset); bus.on('doc', reset);
  return h('div', { class: 'pad' },
    h('div', { class: 'row' }, h('label', null, 'Область'), scope),
    sl('Оттенок', 'h', -180, 180), sl('Насыщенность', 's', -100, 100), sl('Яркость', 'l', -100, 100),
    h('div', { class: 'wrap' },
      h('button', { class: 'btn primary', onclick: () => { if (base) { rememberColor(); bus.emit('texdone', app.doc); } reset(); } }, 'Применить'),
      h('button', { class: 'btn', onclick: () => { if (base && baseDoc) { baseDoc.img.data.set(base); baseDoc.undoStack.pop(); baseDoc.flush(); } reset(); } }, 'Отмена')),
    h('div', { class: 'hint' }, 'Быстрая перекраска: сдвиньте оттенок, чтобы перекрасить моба или скин целиком, либо только выбранную часть.'));
}

void BRUSH_DEFAULT;
