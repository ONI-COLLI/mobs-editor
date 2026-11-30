// Оконная система: окна можно открывать/закрывать, двигать и менять размер. Раскладка хранится отдельно для каждой вкладки.
import { h } from './util.js';
import { store, bus } from './state.js';
import { icon } from './icons.js';

const SNAP = 8, MINW = 150, MINH = 80;
/** Уже этого — телефонный режим: одно окно на весь экран и нижняя панель переключения. */
export const MOBILE_W = 760;
const MOBILE_VIEWS = [['view3d', 'cube', '3D'], ['view2d', 'grid', 'Текстура'], ['preview', 'eye', 'Превью'], ['side', 'layers', 'Панели'], ['bottom', 'film', 'Файлы']];
const NAV = 50, TOOLS = 50;

export class WindowManager {
  constructor(root) {
    this.root = root; this.min = {}; this.defs = []; this.wins = new Map(); this.tab = null; this.layout = {}; this.z = 10; this.size = [0, 0];
    this.mobile = false; this.active = store.get('mobile.active', 'view3d');
    this.nav = h('div', { class: 'mnav' }); root.append(this.nav);
    new ResizeObserver(() => this.onResize()).observe(root);
  }
  /** def: {id, title, tabs:[...], el, rect:(W,H)=>[x,y,w,h], open:bool|{tab:bool}, nopad} */
  register(def) {
    this.defs.push(def);
    const body = h('div', { class: 'win-body' + (def.nopad ? ' nopad' : '') }, def.el);
    // bare — узкое окно без заголовка: только «ручка» для перетаскивания (закрывается через меню «Окна»)
    const title = def.bare ? h('div', { class: 'win-title bare', title: def.title + ' — перетащите, чтобы подвинуть' }, icon('grip', 14))
      : h('div', { class: 'win-title' }, h('span', null, def.title), h('button', { class: 'win-close', title: 'Закрыть', onclick: () => this.toggle(def.id, false) }, icon('close', 13)));
    this.min[def.id] = [def.minW || MINW, def.minH || MINH];
    const win = h('div', { class: 'win', style: { display: 'none' } }, title, body);
    for (const dir of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) {
      const hd = h('div', { class: 'rs ' + dir });
      hd.addEventListener('pointerdown', (ev) => this.startDrag(ev, def.id, dir));
      win.append(hd);
    }
    title.addEventListener('pointerdown', (ev) => { if (ev.target.closest('.win-close')) return; this.startDrag(ev, def.id, 'move'); });
    win.addEventListener('pointerdown', () => this.focus(def.id), true);
    this.root.append(win); this.wins.set(def.id, win);
  }
  defsFor(tab = this.tab) { return this.defs.filter((d) => d.tabs.includes(tab)); }
  defaultLayout(tab) {
    const W = this.root.clientWidth, H = this.root.clientHeight, out = {};
    for (const d of this.defsFor(tab)) {
      const [x, y, w, hh] = d.rect(W, H, tab).map(Math.round);
      out[d.id] = { x, y, w, h: hh, open: typeof d.open === 'object' ? !!d.open[tab] : d.open !== false, z: this.z++ };
    }
    return out;
  }
  setTab(tab) {
    this.save();
    this.tab = tab;
    const W = this.root.clientWidth, H = this.root.clientHeight;
    const saved = store.get('layout3.' + tab, null);
    this.layout = this.defaultLayout(tab);
    if (saved && saved.W && saved.wins) {
      const kx = W / saved.W, ky = H / saved.H;
      for (const id in saved.wins) if (this.layout[id]) { const s = saved.wins[id]; this.layout[id] = { ...s, x: s.x * kx, y: s.y * ky, w: s.w * kx, h: s.h * ky }; }
      // окна, появившиеся после сохранения раскладки, показываем поверх остальных
      for (const id in this.layout) if (!saved.wins[id]) this.layout[id].z = this.z++;
      this.z = Math.max(this.z, ...Object.values(this.layout).map((l) => (l.z || 0) + 1));
    }
    this.size = W && H ? [W, H] : [0, 0];
    this.applyAll();
  }
  save() { if (this.mobile) return; if (this.tab && this.size[0]) store.set('layout3.' + this.tab, { W: this.size[0], H: this.size[1], wins: this.layout }); }
  reset() { this.layout = this.defaultLayout(this.tab); this.size = [this.root.clientWidth, this.root.clientHeight]; this.applyAll(); this.save(); }
  applyAll() {
    this.mobile = this.root.clientWidth > 0 && this.root.clientWidth < MOBILE_W;
    this.root.classList.toggle('mobile', this.mobile);
    if (this.mobile) return this.applyMobile();
    this.nav.style.display = 'none';
    for (const [id, win] of this.wins) {
      const l = this.layout[id];
      if (!l || !l.open) { win.style.display = 'none'; continue; }
      this.clampRect(l, id);
      Object.assign(win.style, { display: 'flex', left: l.x + 'px', top: l.y + 'px', width: l.w + 'px', height: l.h + 'px', zIndex: l.z });
    }
    bus.emit('windows');
  }
  clampRect(l, id) {
    const [W, H] = [this.root.clientWidth, this.root.clientHeight], [MW, MH] = this.min[id] || [MINW, MINH];
    l.w = Math.round(Math.max(MW, Math.min(l.w, W))); l.h = Math.round(Math.max(MH, Math.min(l.h, H)));
    l.x = Math.round(Math.max(0, Math.min(l.x, W - l.w))); l.y = Math.round(Math.max(0, Math.min(l.y, H - l.h)));
  }
  /** Телефон: активное окно на весь экран, под ним полоса инструментов (для холстов) и нижняя панель. */
  applyMobile() {
    const W = this.root.clientWidth, H = this.root.clientHeight, have = new Set(this.defsFor().map((d) => d.id));
    const views = MOBILE_VIEWS.filter(([id]) => have.has(id));
    if (!views.some(([id]) => id === this.active)) this.active = 'view3d';
    const canvasView = this.active === 'view3d' || this.active === 'view2d';
    for (const [id, win] of this.wins) {
      let r = null;
      if (id === this.active) r = [0, 0, W, H - NAV - (canvasView ? TOOLS : 0)];
      else if (id === 'tools' && canvasView) r = [0, H - NAV - TOOLS, W, TOOLS];
      if (!r) { win.style.display = 'none'; continue; }
      Object.assign(win.style, { display: 'flex', left: r[0] + 'px', top: r[1] + 'px', width: r[2] + 'px', height: r[3] + 'px', zIndex: id === 'tools' ? 5 : 4 });
    }
    this.nav.style.display = 'flex';
    this.nav.replaceChildren(...views.map(([id, ic, label]) => h('button', { class: 'mnav-btn' + (id === this.active ? ' active' : ''), onclick: () => this.show(id) }, icon(ic, 18), h('span', null, label))));
    bus.emit('windows');
  }
  /** Показать окно (на телефоне — сделать его активным экраном). */
  show(id) {
    if (this.mobile) { this.active = id; store.set('mobile.active', id); return this.applyAll(); }
    this.toggle(id, true);
  }
  onResize() {
    const W = this.root.clientWidth, H = this.root.clientHeight, [W0, H0] = this.size;
    if (!this.tab || !W || !H || (W === W0 && H === H0)) return;
    if ((W < MOBILE_W) !== this.mobile) { this.size = [W, H]; return this.applyAll(); }
    if (this.mobile) { this.size = [W, H]; return this.applyMobile(); }
    if (!W0 || !H0) return this.setTab(this.tab); // рабочая область была скрыта при запуске — раскладываем заново
    for (const id in this.layout) { const l = this.layout[id]; l.x *= W / W0; l.w *= W / W0; l.y *= H / H0; l.h *= H / H0; }
    this.size = [W, H]; this.applyAll(); this.save();
  }
  isOpen(id) { return !!this.layout[id]?.open; }
  toggle(id, on) {
    if (this.mobile) { if (on !== false) this.show(id); return; }
    const l = this.layout[id]; if (!l) return;
    l.open = on ?? !l.open;
    if (l.open) l.z = this.z++;
    this.applyAll(); this.save();
  }
  focus(id) {
    const l = this.layout[id]; if (!l) return;
    for (const w of this.wins.values()) w.classList.remove('focus');
    const win = this.wins.get(id); win.classList.add('focus');
    if (l.z !== this.z - 1) { l.z = this.z++; win.style.zIndex = l.z; }
  }
  startDrag(ev, id, dir) {
    if (ev.button !== 0 || this.mobile) return;
    ev.preventDefault();
    const l = this.layout[id], win = this.wins.get(id), s = { ...l, mx: ev.clientX, my: ev.clientY };
    const W = this.root.clientWidth, H = this.root.clientHeight, [MINW, MINH] = this.min[id] || [150, 80];
    // линии прилипания: края рабочей области и других окон
    const xs = [0, W], ys = [0, H];
    for (const oid in this.layout) { const o = this.layout[oid]; if (oid !== id && o.open) { xs.push(o.x, o.x + o.w); ys.push(o.y, o.y + o.h); } }
    const snap = (v, list) => { for (const s2 of list) if (Math.abs(v - s2) <= SNAP) return s2; return v; };
    const move = (e) => {
      const dx = e.clientX - s.mx, dy = e.clientY - s.my;
      let { x, y, w, h: hh } = s;
      if (dir === 'move') {
        x = s.x + dx; y = s.y + dy;
        const sx = snap(x, xs), sx2 = snap(x + w, xs); x = sx !== x ? sx : sx2 !== x + w ? sx2 - w : x;
        const sy = snap(y, ys), sy2 = snap(y + hh, ys); y = sy !== y ? sy : sy2 !== y + hh ? sy2 - hh : y;
      } else {
        let r = s.x + s.w, b = s.y + s.h;
        if (dir.includes('e')) r = snap(Math.max(s.x + MINW, r + dx), xs);
        if (dir.includes('s')) b = snap(Math.max(s.y + MINH, b + dy), ys);
        if (dir.includes('w')) x = snap(Math.min(r - MINW, s.x + dx), xs);
        if (dir.includes('n')) y = snap(Math.min(b - MINH, s.y + dy), ys);
        x = Math.max(0, x); y = Math.max(0, y); w = Math.min(W, r) - x; hh = Math.min(H, b) - y;
      }
      Object.assign(l, { x, y, w, h: hh }); this.clampRect(l, id);
      Object.assign(win.style, { left: l.x + 'px', top: l.y + 'px', width: l.w + 'px', height: l.h + 'px' });
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); document.body.style.cursor = ''; this.save(); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }
}
