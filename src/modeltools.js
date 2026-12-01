// Быстрые инструменты моделирования (раздел вкладки «Модель»): кнопки вместо точного перетаскивания гизмо —
// удобно и мышью, и пальцем на телефоне. Шаг — «Шаг сетки» из настроек (если сетка выключена — 0.25).
import { app, bus } from './state.js';
import { h, toast, toHex, round } from './util.js';
import { refreshFaces } from './model.js';
import { icon } from './icons.js';

const AX = ['X', 'Y', 'Z'];
const hex6 = (c) => toHex({ r: c.r, g: c.g, b: c.b });
const step = () => app.snap || 0.25;
const swapSide = (s) => s.replace(/right|left|_r\b|_l\b/g, (m) => ({ right: 'left', left: 'right', _r: '_l', _l: '_r' }[m]));

/** Все кубы узла (сам куб или содержимое кости). */
const cubesOf = (n) => { const out = []; const w = (x) => { if (x.type === 'cube') out.push(x); else x.children.forEach(w); }; w(n); return out; };
const bounds = (n) => {
  const cs = cubesOf(n); if (!cs.length) return null;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const c of cs) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c.from[i]); hi[i] = Math.max(hi[i], c.from[i] + c.size[i]); }
  return { lo, hi };
};
function mirrorX(n) {
  n.origin[0] = -n.origin[0];
  n.rotation = [n.rotation[0], -n.rotation[1], -n.rotation[2]];
  n.name = swapSide(n.name);
  if (n.type === 'cube') n.from[0] = -(n.from[0] + n.size[0]);
  else n.children.forEach(mirrorX);
}

export function modelToolsPanel() {
  const el = h('div', { class: 'pad mtools' });
  const doc = () => app.doc;
  /** Правка с записью в историю и перерисовкой. */
  const edit = (fn, tex = false) => {
    const d = doc(), n = d.sel; if (!n) return toast('Сначала выберите элемент');
    d.checkpoint({ model: true, tex });
    const msg = fn(n, d);
    d.invalidate(); d.flush(); bus.emit('doc', d); bus.emit('texdone', d);
    if (typeof msg === 'string') toast(msg);
  };
  const move = (i, s) => edit((n, d) => { const v = [0, 0, 0]; v[i] = s * step(); d.translate(n, v); });
  const grow = (i, s) => edit((n, d) => {
    if (n.type !== 'cube') return 'Размер меняется у куба, а не у кости';
    if (n.size[i] === 0) return 'У плоскости по этой оси нет толщины';
    const old = n.size[i], f0 = JSON.parse(JSON.stringify(n.faces)); n.size[i] = round(Math.max(step(), old + s * step()));
    if (n.size[i] === old) return;
    d.reallocCube(n, f0); if (n.size[i] > old) d.fillCube(n, hex6(app.color), 'empty');
  }, true);
  const rot = (i, s) => edit((n) => { n.rotation[i] = round(((n.rotation[i] + s * 22.5 + 540) % 360) - 180); });
  const floor = () => edit((n, d) => { const b = bounds(n); if (!b) return; d.translate(n, [0, -b.lo[1], 0]); });
  const centerX = () => edit((n, d) => { const b = bounds(n); if (!b) return; d.translate(n, [-(b.lo[0] + b.hi[0]) / 2, 0, 0]); });
  const mirrorCopy = () => {
    const d = doc(); if (!d.sel) return toast('Сначала выберите элемент');
    d.duplicateSelected();                     // копия с отдельной развёрткой и тем же рисунком
    const c = d.sel; mirrorX(c); c.name = c.name.replace(/_copy$/, '');
    d.invalidate(); bus.emit('doc', d); bus.emit('texdone', d);
  };
  const extrude = (i, s) => edit((n, d) => {
    if (n.type !== 'cube') return 'Выдавливать можно только из куба';
    const t = Math.max(step(), 1), from = [...n.from], size = [...n.size];
    from[i] = s > 0 ? n.from[i] + n.size[i] : n.from[i] - t; size[i] = t;
    d.addCubeAt({ name: n.name + '_' + 'xyz'[i] + (s > 0 ? '+' : '-'), from, size, origin: [...n.origin], rotation: [...n.rotation], uvScale: n.uvScale }, hex6(app.color), n);
  }, true);

  const b = (txt, title, fn, cls = '') => h('button', { class: 'btn ' + cls, title, onclick: fn }, txt);
  const pad = (label, fn, title) => h('div', { class: 'mt-row' }, h('label', null, label),
    ...AX.map((a, i) => h('div', { class: 'mt-pair', title: `${title} по ${a}` }, b('−', `${title} по ${a} −`, () => fn(i, -1)), h('span', { class: 'mt-ax' }, a), b('+', `${title} по ${a} +`, () => fn(i, 1)))));
  const refresh = () => {
    const d = doc(), n = d.sel;
    if (app.tab !== 'mob') return el.replaceChildren();
    el.replaceChildren(
      h('div', { class: 'sect' }, 'Быстрое моделирование'),
      n ? h('div', { class: 'hint' }, `${n.type === 'bone' ? 'Кость' : 'Элемент'} «${n.name}» · шаг ${step()} · стрелки клавиатуры: ←→ X, ↑↓ Y, PgUp/PgDn Z`) : h('div', { class: 'hint' }, 'Выберите куб, плоскость или кость — в дереве выше или касанием в 3D.'),
      pad('Сдвиг', move, 'Сдвинуть'),
      pad('Размер', grow, 'Размер'),
      pad('Поворот', rot, 'Повернуть на 22.5°'),
      h('div', { class: 'mt-row' }, h('label', null, 'Выдавить'),
        ...[[1, 1, 'вверх'], [1, -1, 'вниз'], [0, 1, 'вправо (+X)'], [0, -1, 'влево (−X)'], [2, -1, 'вперёд (−Z)'], [2, 1, 'назад (+Z)']].map(([i, s, t]) => b(t.split(' ')[0], `Новый куб вплотную к грани: ${t}`, () => extrude(i, s), 'small'))),
      h('div', { class: 'wrap' },
        b([icon('mirror', 13), 'Зеркальная копия'], 'Копия на другую сторону по X (right ↔ left в имени)', mirrorCopy),
        b('На пол', 'Опустить так, чтобы низ был на y = 0', floor),
        b('По центру X', 'Выровнять по середине модели', centerX),
        b([icon('copy', 13), 'Копия'], 'Дублировать (Ctrl+D)', () => { const d2 = doc(); if (d2.sel) d2.duplicateSelected(); })),
      app.anim.on ? h('div', { class: 'hint warn' }, 'Включён режим анимации: эти кнопки меняют саму модель, а не ключи.') : '');
    el.querySelectorAll('button').forEach((x) => { x.disabled = !n; });
  };
  bus.on('doc', (d) => { if (d === app.doc) refresh(); }); bus.on('tab', refresh); bus.on('select', refresh); bus.on('snap', refresh); bus.on('anim', refresh);
  refresh();
  return { el, move };
}
