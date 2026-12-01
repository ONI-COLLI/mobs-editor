// Референс на холсте: картинка поверх 3D-вида или текстуры, с прозрачностью и масштабом; её можно двигать мышью или
// пальцем (щипок — масштаб). Пипетка, нажатая по картинке, берёт цвет с неё. Картинка одна на вкладку
// (скин / моб) и хранится в браузере; положение и размер — свои у каждого холста.
import { app, bus, store, setColor } from './state.js';
import { h, toast, pickFile, readDataURL, loadImage } from './util.js';
import { icon } from './icons.js';

const MAX = 1400;   // больше не храним: localStorage не резиновый
let shared = null;  // { src, img, data, w, h } — общая картинка активной вкладки
const listeners = new Set();
/** Текущая картинка-референс { src, w, h, data } или null — для вкладки «Пиксели с фото». */
export const refImage = () => shared;
/** Подписка на смену картинки референса. */
export const onRefImage = (fn) => listeners.add(fn);
const key = () => 'ref.img.' + app.tab;

async function loadShared() {
  const src = store.get(key(), null);
  if (!src) { shared = null; listeners.forEach((f) => f()); return; }
  const img = await loadImage(src), c = document.createElement('canvas');
  c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  shared = { src, w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
  listeners.forEach((f) => f());
}
async function setShared(dataURL) {
  const img = await loadImage(dataURL);
  let w = img.naturalWidth || img.width, hh = img.naturalHeight || img.height;
  const k = Math.min(1, MAX / Math.max(w, hh)); w = Math.round(w * k); hh = Math.round(hh * k);
  const c = document.createElement('canvas'); c.width = w; c.height = hh;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = k < 1; g.drawImage(img, 0, 0, w, hh);
  let src = c.toDataURL('image/png');
  if (src.length > 2.5e6) src = c.toDataURL('image/jpeg', 0.9);
  store.set(key(), src);
  if (store.get(key(), null) !== src) toast('Картинка слишком большая для сохранения в браузере — она останется до перезагрузки страницы');
  shared = { src, w, h: hh, data: g.getImageData(0, 0, w, hh).data };
  listeners.forEach((f) => f());
}
bus.on('tab', () => loadShared());
// Ctrl+V с картинкой в буфере — вставить её референсом
window.addEventListener('paste', (ev) => {
  const item = [...(ev.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'));
  if (!item || ev.target.closest?.('input,textarea')) return;
  const file = item.getAsFile(); if (!file) return;
  ev.preventDefault();
  readDataURL(file).then(setShared).then(() => toast('Референс вставлен из буфера'));
});

/** Подключает референс к виду: holder — элемент холста (position: relative), bar — полоса кнопок вида. */
export function referenceLayer(holder, bar, name, opts = {}) {
  const pkey = () => `ref.pos.${name}.${app.tab}`;
  let st = { on: true, x: 20, y: 20, s: 1, op: 0.6, under: false, move: false };
  const img = h('img', { class: 'ref-img', alt: '', draggable: false });
  const hit = h('div', { class: 'ref-hit' });
  holder.append(img, hit);
  const save = () => store.set(pkey(), st);
  function place() {
    const show = !!shared && st.on;
    img.style.display = hit.style.display = show ? '' : 'none';
    opts.onUnder?.(show && st.under);
    if (!show) return;
    if (img.getAttribute('src') !== shared.src) img.src = shared.src;
    const w = shared.w * st.s, hh = shared.h * st.s;
    for (const e of [img, hit]) Object.assign(e.style, { left: st.x + 'px', top: st.y + 'px', width: w + 'px', height: hh + 'px' });
    img.style.opacity = st.op;
    img.style.zIndex = st.under ? -1 : 3;
    const picking = app.tool === 'pick';
    hit.style.pointerEvents = st.move || picking ? 'auto' : 'none';
    hit.style.cursor = st.move ? 'move' : picking ? 'crosshair' : '';
    hit.classList.toggle('moving', st.move);
    btn.classList.toggle('active', show);
  }
  function load() { st = { ...st, ...store.get(pkey(), {}) }; refreshPanel(); place(); }

  /* ----- перетаскивание и масштаб (мышь, палец, щипок двумя пальцами) ----- */
  const ptrs = new Map(); let g0 = null;
  const gesture = () => {
    const p = [...ptrs.values()];
    if (p.length === 1) return { x: p[0].x, y: p[0].y, d: 0 };
    return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) };
  };
  hit.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); ev.stopPropagation();
    if (!st.move && app.tool === 'pick') return pick(ev);
    hit.setPointerCapture(ev.pointerId); ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    g0 = { ...gesture(), sx: st.x, sy: st.y, s: st.s };
  });
  hit.addEventListener('pointermove', (ev) => {
    if (!ptrs.has(ev.pointerId)) return;
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    const g = gesture();
    if (ptrs.size >= 2 && g0.d) { const r = holder.getBoundingClientRect(), k = g.d / g0.d, s = Math.min(20, Math.max(0.05, g0.s * k)); const cx = g0.x - r.left, cy = g0.y - r.top; st.s = s; st.x = cx - (cx - g0.sx) * (s / g0.s) + (g.x - g0.x); st.y = cy - (cy - g0.sy) * (s / g0.s) + (g.y - g0.y); }
    else { st.x = g0.sx + g.x - g0.x; st.y = g0.sy + g.y - g0.y; }
    place();
  });
  const end = (ev) => { if (!ptrs.delete(ev.pointerId)) return; if (ptrs.size) g0 = { ...gesture(), sx: st.x, sy: st.y, s: st.s }; else save(); };
  hit.addEventListener('pointerup', end); hit.addEventListener('pointercancel', end);
  hit.addEventListener('wheel', (ev) => {
    if (!st.move) return; ev.preventDefault();
    const r = holder.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top, s = Math.min(20, Math.max(0.05, st.s * (ev.deltaY > 0 ? 0.9 : 1.1)));
    st.x = mx - (mx - st.x) * (s / st.s); st.y = my - (my - st.y) * (s / st.s); st.s = s; place(); save();
  }, { passive: false });

  /* ----- пипетка по картинке ----- */
  function pick(ev) {
    if (!shared) return;
    const r = hit.getBoundingClientRect(), x = Math.floor(((ev.clientX - r.left) / r.width) * shared.w), y = Math.floor(((ev.clientY - r.top) / r.height) * shared.h);
    if (x < 0 || y < 0 || x >= shared.w || y >= shared.h) return;
    const i = (y * shared.w + x) * 4, d = shared.data;
    if (d[i + 3] < 8) return toast('Здесь картинка прозрачная');
    setColor({ r: d[i], g: d[i + 1], b: d[i + 2], a: 255 }, true);
    toast('Цвет с референса: #' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join(''));
  }

  /* ----- кнопка и панель настроек ----- */
  const panel = h('div', { class: 'ref-panel' });
  const btn = h('button', { class: 'btn', title: 'Референс: картинка поверх холста (Ctrl+V — вставить из буфера)', onclick: (ev) => { ev.stopPropagation(); panel.classList.toggle('open'); refreshPanel(); } }, icon('image', 14), h('span', { class: 'blbl' }, 'Референс'));
  bar.append(h('div', { class: 'ref-wrap' }, btn, panel));
  document.addEventListener('pointerdown', (ev) => { if (!ev.target.closest('.ref-wrap')) panel.classList.remove('open'); });
  function refreshPanel() {
    const rng = (label, min, max, step, get, set) => { const r = h('input', { type: 'range', min, max, step, value: get(), oninput: () => { set(+r.value); place(); save(); } }); return h('div', { class: 'row' }, h('label', null, label), r); };
    const chk = (txt, k, title) => { const c = h('input', { type: 'checkbox', checked: st[k], onchange: () => { st[k] = c.checked; place(); save(); } }); return h('label', { class: 'chk', title }, c, txt); };
    const b = (txt, fn, cls = '') => h('button', { class: 'btn ' + cls, onclick: fn }, txt);
    panel.replaceChildren(
      h('div', { class: 'wrap' },
        b([icon('folder', 13), 'Файл…'], async () => { const f = await pickFile('image/*'); if (!f) return; await setShared(await readDataURL(f)); st.on = true; fitTo(); }),
        b('Вставить', async () => {
          try { const items = await navigator.clipboard.read(); for (const it of items) { const t = it.types.find((x) => x.startsWith('image/')); if (t) { await setShared(await readDataURL(await it.getType(t))); st.on = true; fitTo(); return; } } toast('В буфере нет картинки'); }
          catch { toast('Браузер не дал доступ к буферу — нажмите Ctrl+V на странице'); }
        }),
        shared ? b('Убрать', () => { store.set(key(), null); loadShared(); }, 'danger') : null),
      shared ? h('div', null,
        chk('Показывать', 'on'),
        chk('Двигать картинку', 'move', 'Перетаскивайте её мышью или пальцем; колесо или щипок — масштаб'),
        opts.noUnder ? null : chk('Под моделью', 'under', 'Картинка за моделью, а не поверх'),
        rng('Прозрачность', 0.05, 1, 0.05, () => st.op, (v) => { st.op = v; }),
        rng('Масштаб', 0.05, 4, 0.05, () => st.s, (v) => { st.s = v; }),
        b('Вписать', fitTo),
        h('div', { class: 'hint' }, 'Пипетка (I): нажмите по картинке — цвет возьмётся с неё.')) : h('div', { class: 'hint' }, 'Загрузите картинку-образец: она ляжет поверх холста, а пипеткой с неё можно брать цвета.'));
  }
  function fitTo() {
    if (!shared) return;
    const W = holder.clientWidth, H = holder.clientHeight, s = Math.min((W * 0.8) / shared.w, (H * 0.9) / shared.h);
    st.s = s; st.x = (W - shared.w * s) / 2; st.y = (H - shared.h * s) / 2; save(); place(); refreshPanel();
  }

  listeners.add(() => { place(); refreshPanel(); });
  bus.on('tool', place); bus.on('tab', load);
  load();
  return { place };
}
