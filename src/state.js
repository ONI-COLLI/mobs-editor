// Глобальное состояние редактора и шина событий.

const handlers = {};
export const bus = {
  on(ev, fn) { (handlers[ev] ||= []).push(fn); },
  emit(ev, data) { for (const fn of handlers[ev] || []) fn(data); },
};

export const store = {
  get(key, def) {
    try { const v = localStorage.getItem('mobsed.' + key); return v == null ? def : JSON.parse(v); } catch { return def; }
  },
  set(key, val) { try { localStorage.setItem('mobsed.' + key, JSON.stringify(val)); } catch { /* переполнено */ } },
};

export const BRUSH_DEFAULT = {
  name: 'Кисть', mode: 'paint', size: 1, shape: 'square', opacity: 100, density: 100,
  noise: 0, hue: 0, sat: 0, source: 'color', strength: 12,
};
const B = (o) => ({ ...BRUSH_DEFAULT, ...o });
export const BRUSH_PRESETS = [
  B({ name: 'Карандаш' }),
  B({ name: 'Широкая', size: 3 }),
  B({ name: 'Шум', noise: 14, hue: 4 }),
  B({ name: 'Шум палитры', source: 'palette', size: 2 }),
  B({ name: 'Спрей', size: 5, shape: 'round', density: 25, noise: 8 }),
  B({ name: 'Осветление', mode: 'lighten', size: 2, strength: 8 }),
  B({ name: 'Затемнение', mode: 'darken', size: 2, strength: 8 }),
  B({ name: 'Зернистость', mode: 'jitter', size: 3, noise: 10 }),
  B({ name: 'Ластик', mode: 'erase' }),
];

const P = (name, hex) => ({ name, colors: hex.split(' ') });
export const PALETTE_PRESETS = [
  P('Стандартная', '#000000 #3a3a3a #7a7a7a #bdbdbd #ffffff #7b2d26 #c0392b #e67e22 #f1c40f #f7e08c #2e7d32 #58b368 #a8e06c #1b4f72 #2e86de #7fc8f8 #5b2c83 #9b59b6 #e08bd0 #6d4c41 #a47148 #d9a066'),
  P('Кожа и волосы', '#ffe0c4 #f6c9a4 #e8b088 #c98f65 #a56b46 #7d4a2c #57331d #2e1a10 #f5e3a1 #d8a84e #a8672a #6b3c17 #3b2414 #1c1410 #b33a2a #8c8c8c'),
  P('Камень и металл', '#1b1d22 #2c3038 #444a55 #5e6673 #7d8694 #a0a9b6 #c6cdd7 #e9edf2 #5a4a3c #7a6650 #a08a6c #c9b48f'),
  P('Природа', '#1f3b1a #2f5a25 #45802f #62a63b #8cc751 #c0e07a #3b2a18 #5c4324 #86663a #b08d55 #2a4d6e #3f7fae #6db6e0'),
  P('Варден / скалк', '#050412 #0d1217 #11151a #111b21 #0b212a #062e37 #034150 #074857 #40576c #6e757b #819988 #a2af86 #bbc39b #d1d6b6 #05625d #009295 #29dfeb'),
  P('Нежить', '#16241a #24402b #35603d #4c8754 #74ab6f #a5cf96 #23202b #3a3447 #5a5170 #8c2f2f #c74a3a #e9e2c6'),
];

export const app = {
  tab: 'skin',
  docs: { skin: null, mob: null },
  get doc() { return this.docs[this.tab]; },
  tool: 'brush',
  color: { r: 43, g: 134, b: 222, a: 255 },
  color2: { r: 255, g: 255, b: 255, a: 255 },
  recent: [],
  brushes: store.get('brushes', null) || BRUSH_PRESETS.map((b) => ({ ...b })),
  brushIndex: 0,
  brush: null,
  palettes: store.get('palettes', null) || PALETTE_PRESETS.map((p) => ({ name: p.name, colors: [...p.colors] })),
  paletteIndex: 0,
  marked: new Set(),
  mirror: false,
  lockAlpha: false,
  fillFace: true,
  fillContig: true,
  fillTol: 0,
  snap: 1,
  rotSnap: 22.5,
  shading: true,
  anim: { time: 0, playing: false, on: false }, // on — режим анимации: 3D-вид показывает позу, гизмо пишет ключи
  vanilla: true,
  hover: null, // {doc, pixels:[idx...]}
};
// новые стандартные палитры добавляются и к уже сохранённому набору пользователя
for (const p of PALETTE_PRESETS) if (!app.palettes.some((x) => x.name === p.name)) app.palettes.push({ name: p.name, colors: [...p.colors] });
app.brush = { ...app.brushes[0] };

export function setColor(c, remember = false) {
  app.color = { r: c.r, g: c.g, b: c.b, a: c.a ?? 255 };
  if (remember) rememberColor();
  bus.emit('color');
}
export function rememberColor() {
  const key = (c) => `${c.r},${c.g},${c.b},${c.a}`;
  const k = key(app.color);
  if (app.recent.length && key(app.recent[0]) === k) return;
  app.recent = [{ ...app.color }, ...app.recent.filter((c) => key(c) !== k)].slice(0, 14);
  bus.emit('recent');
}
export function setTool(t) { app.tool = t; bus.emit('tool'); }
export function selectBrush(i) {
  app.brushIndex = i; app.brush = { ...app.brushes[i] };
  if (!['brush', 'line', 'rect', 'fill'].includes(app.tool)) app.tool = 'brush';
  bus.emit('brush'); bus.emit('tool');
}
export const saveBrushes = () => store.set('brushes', app.brushes);
export const savePalettes = () => store.set('palettes', app.palettes);
export const isPaintTool = (t = app.tool) => ['brush', 'eraser', 'fill', 'pick', 'line', 'rect'].includes(t);
