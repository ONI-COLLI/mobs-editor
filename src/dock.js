// Панель с вкладками: несколько связанных разделов в одном окне вместо россыпи отдельных окон.
import { app, bus, store } from './state.js';
import { h } from './util.js';
import { icon } from './icons.js';

/** defs: [{ id, title, icon, tabs: ['skin','mob'], el, nopad }] */
export function dock(name, defs) {
  const strip = h('div', { class: 'dock-tabs' }), body = h('div', { class: 'dock-body' });
  const el = h('div', { class: 'dock' }, strip, body);
  const panes = new Map();
  for (const d of defs) { const pane = h('div', { class: 'dock-pane' + (d.nopad ? ' nopad' : '') }, d.el); panes.set(d.id, pane); body.append(pane); }
  const key = () => `dock2.${name}.${app.tab}`;
  const visible = () => defs.filter((d) => d.tabs.includes(app.tab));
  function render() {
    const list = visible();
    let active = store.get(key(), null);
    if (!list.some((d) => d.id === active)) active = list[0]?.id;
    strip.replaceChildren(...list.map((d) => h('button', { class: 'dock-tab' + (d.id === active ? ' active' : ''), title: d.title, onclick: () => show(d.id) }, icon(d.icon, 15), h('span', null, d.title))));
    for (const [id, pane] of panes) pane.style.display = id === active ? '' : 'none';
    bus.emit('dock', { name, active });
  }
  function show(id) { if (visible().some((d) => d.id === id)) { store.set(key(), id); render(); } }
  bus.on('tab', render);
  render();
  return { el, show };
}
/** Несколько панелей одна под другой в одной вкладке. */
export const stack = (...els) => h('div', { class: 'stack' }, els);
