// Реплика NPC голограммой над головой — как в игре (MoggersNpc, NpcHologram.java): TextDisplay с billboard,
// масштаб 0.8, тёмный полупрозрачный фон, имя говорящего его цветом, текст страницы с переносами как у плагина
// (NpcText.layout: ширина букв шрифта Minecraft, 4 строки на страницу, ширина 276 px), ответы с «▶» у выбранного,
// мигающая «▼», когда игрок должен нажать. Печать — 1 буква за тик (20 в секунду), {p}, {speed} и {shake} как в игре.
import * as THREE from 'three';

export const TEXT_WIDTH = 276, TEXT_LINES = 4, LINE_WIDTH = 292;
export const SCALE = 0.8;
const BG = 'rgba(16, 20, 24, 0.69)';                 // 0xB0101418
const PX = 16 / 40 * SCALE;                          // пиксель текста TextDisplay в единицах модели (1/40 блока × 0.8)
const K = 4;                                         // пикселей холста на пиксель текста
export const NEXT = ' ▼', SELECTED = '▶ ', UNSELECTED = '   ';

// ширина символов шрифта Minecraft в пикселях интерфейса (из npc/glyphs.tsv плагина); остальные — 6
const WIDTHS = {
  2: "!',.:;i|¡¦·і", 3: '`l´ìí‘’‚•', 4: ' "()*I[]t{}¨¹ÌÍÎÏîïІЇї‹›',
  5: '<>fkª°²³ºгкѓќ“”„', 7: '@~«¶»ЊЋДЦЪдщъыђњћ–€₽', 8: '¤©®¼½¾ЂЉЖФШЫЮюљ…‰←→', 9: 'Щ—™', 10: 'ÆæŒœ№',
};
const ADV = new Map();
for (const [w, s] of Object.entries(WIDTHS)) for (const ch of s) ADV.set(ch.codePointAt(0), +w);
ADV.set(0x25b6, 7);
export const advance = (cp) => ADV.get(cp) ?? 6;
export const width = (s) => { let w = 0; for (const ch of s) w += advance(ch.codePointAt(0)); return w; };

const COLORS = { white: 0xffffff, gray: 0xaaaaaa, dark_gray: 0x555555, black: 0, red: 0xff5555, dark_red: 0xaa0000, gold: 0xffaa00,
  yellow: 0xffff55, green: 0x55ff55, dark_green: 0x00aa00, aqua: 0x55ffff, dark_aqua: 0x00aaaa, blue: 0x5555ff, dark_blue: 0x0000aa,
  light_purple: 0xff55ff, dark_purple: 0xaa00aa, sculk: 0x29dfd6, echo: 0x0e8d96 };
function color(v) {
  v = String(v || '').trim().toLowerCase();
  if (v in COLORS) return COLORS[v];
  if (v.startsWith('#')) v = v.slice(1);
  return /^[0-9a-f]{6}$/.test(v) ? parseInt(v, 16) : 0xffffff;
}
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

/** Как NpcText.parse: глифы {cp, color, shake} и события {pause}/{speed}/{br}/{page}. */
export function parse(text, player = 'Игрок') {
  text = String(text || '').replaceAll('{name}', player);
  const out = []; let col = 0xffffff, shake = false;
  for (let i = 0; i < text.length;) {
    const cp = text.codePointAt(i), n = cp > 0xffff ? 2 : 1;
    if (cp === 92 && i + 1 < text.length) { const nx = text.codePointAt(i + 1); out.push({ cp: nx, color: col, shake }); i += 1 + (nx > 0xffff ? 2 : 1); continue; }
    if (cp === 123) {
      const close = text.indexOf('}', i);
      if (close > i) {
        const tag = text.slice(i + 1, close).trim(), c = tag.indexOf(':');
        const name = (c >= 0 ? tag.slice(0, c) : tag).trim().toLowerCase(), arg = c >= 0 ? tag.slice(c + 1).trim() : null;
        let known = true;
        switch (name) {
          case 'p': case 'pause': out.push({ pause: Math.max(0, Math.min(200, parseInt(arg) || (arg ? 0 : 10))) }); break;
          case 'speed': out.push({ speed: Math.max(0, Math.min(20, Number.isNaN(parseInt(arg)) ? 1 : parseInt(arg))) }); break;
          case 'c': case 'color': col = arg == null ? 0xffffff : color(arg); break;
          case '/c': case '/color': col = 0xffffff; break;
          case 'shake': shake = true; break;
          case '/shake': shake = false; break;
          case 'br': out.push({ br: true }); break;
          case 'page': out.push({ page: true }); break;
          case 'emotion': case 'pose': break;
          default: known = false;
        }
        if (known) { i = close + 1; continue; }
      }
    }
    if (cp === 10) out.push({ br: true });
    else if (cp !== 13) out.push({ cp: cp === 9 ? 32 : cp, color: col, shake });
    i += n;
  }
  return out;
}

/** Как NpcText.layout, плюс время появления каждой буквы. Возвращает страницы: [{ chars: [{line, x, cp, color, shake, adv, t}], end }]. */
export function layout(pieces, w = TEXT_WIDTH, lines = TEXT_LINES) {
  const pages = [{ chars: [], end: 0 }];
  let line = 0, x = 0, t = 0, speed = 1, empty = true;
  const cur = () => pages[pages.length - 1];
  const newPage = () => { cur().end = t; pages.push({ chars: [], end: 0 }); line = 0; x = 0; t = 0; empty = true; };
  const newLine = () => { line++; x = 0; if (line >= lines) newPage(); };
  const put = (g, adv) => { cur().chars.push({ line, x, cp: g.cp, color: g.color, shake: g.shake, adv, t }); x += adv; t += speed / 20; };
  const event = (p) => { if (p.pause != null) t += p.pause / 20; else if (p.speed != null) speed = p.speed; };
  let i = 0;
  while (i < pieces.length) {
    const p = pieces[i];
    if (p.br) { newLine(); i++; continue; }
    if (p.page) { if (!empty) newPage(); i++; continue; }
    if (p.cp == null) { event(p); i++; continue; }
    if (p.cp === 32) {
      if (x === 0) { i++; continue; }
      const adv = advance(32);
      if (x + adv > w) { newLine(); i++; continue; }
      put(p, adv); i++; continue;
    }
    let ww = 0;
    for (let j = i; j < pieces.length; j++) { const q = pieces[j]; if (q.br || q.page) break; if (q.cp == null) continue; if (q.cp === 32) break; ww += advance(q.cp); }
    if (x > 0 && x + ww > w) newLine();
    for (; i < pieces.length; i++) {
      const q = pieces[i];
      if (q.br || q.page) break;
      if (q.cp == null) { event(q); continue; }
      if (q.cp === 32) break;
      const adv = advance(q.cp);
      if (x > 0 && x + adv > w) newLine();
      put(q, adv); empty = false;
    }
  }
  cur().end = t;
  return pages;
}

/** Строки голограммы: [{ runs: [{text, color, shake}], w }] — имя, потом ответы или строки страницы. */
export function hologramLines({ name, nameColor = 0xaaaaaa, chars = [], choices = [], selected = 0, next = false, hint = null }) {
  const out = [];
  const line = (runs) => ({ runs, w: runs.reduce((s, r) => s + width(r.text), 0) });
  if (name) out.push(line([{ text: name, color: nameColor }]));
  if (hint) { out.push(line([{ text: hint, color: 0xaaaaaa }])); return out; }   // табличка с именем: имя и серая подсказка
  if (choices.length) {
    choices.forEach((c, i) => out.push(line([{ text: (i === selected ? SELECTED : UNSELECTED) + c, color: i === selected ? 0xffff55 : 0xffffff }])));
  } else {
    const byLine = new Map();
    for (const c of chars) {
      if (!byLine.has(c.line)) byLine.set(c.line, []);
      const runs = byLine.get(c.line), last = runs[runs.length - 1], ch = String.fromCodePoint(c.cp);
      if (last && last.color === c.color && !last.shake && !c.shake) last.text += ch; else runs.push({ text: ch, color: c.color, shake: c.shake });
    }
    for (const runs of byLine.values()) out.push(line(runs));
    if (!chars.length) out.push(line([{ text: ' ', color: 0xffffff }]));
    if (next) { const l = out[out.length - 1]; l.runs.push({ text: NEXT, color: 0xaaaaaa }); l.w += width(NEXT); }
  }
  return out;
}

/** Спрайт-голограмма. set(state) перерисовывает, если что-то поменялось. Низ спрайта — в точке привязки. */
export function hologramSprite() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 4;
  const mk = () => { const t = new THREE.CanvasTexture(canvas); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; };
  let tex = mk();
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.center.set(0.5, 0); sprite.renderOrder = 10;
  let sig = '';
  function set(state, jitterSeed = 0) {
    const lines = hologramLines(state);
    const s = JSON.stringify(lines) + (lines.some((l) => l.runs.some((r) => r.shake)) ? jitterSeed : '');
    if (s === sig) return; sig = s;
    const wMax = Math.max(1, ...lines.map((l) => l.w)), W = wMax + 2, H = lines.length * 10 + 1;
    if (canvas.width !== W * K || canvas.height !== H * K) {
      // размер текстуры в WebGL неизменяем (texStorage2D) — под новый размер нужна новая текстура
      canvas.width = W * K; canvas.height = H * K;
      tex.dispose(); tex = mk(); sprite.material.map = tex; sprite.material.needsUpdate = true;
    }
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = BG; g.fillRect(0, 0, canvas.width, canvas.height);
    g.font = `600 ${9 * K}px "Segoe UI", Arial, sans-serif`; g.textBaseline = 'alphabetic';
    lines.forEach((l, li) => {
      let x = 1 + (wMax - l.w) / 2;
      const base = 1 + li * 10 + 8;
      for (const r of l.runs) {
        for (const ch of r.text) {
          const adv = advance(ch.codePointAt(0));
          const dy = r.shake ? Math.floor(Math.random() * 3) - 1 : 0;
          const c = r.color;
          // буква по центру своей клетки; шире клетки — сжимается, чтобы не наезжать на соседей (ширина — как в игре)
          const cell = Math.max(1, adv - 1) * K, mw = g.measureText(ch).width, sx = mw > cell ? cell / mw : 1;
          const cx = x * K + (cell - mw * sx) / 2, y = (base + dy) * K - K;
          g.setTransform(sx, 0, 0, 1, cx, 0);
          g.fillStyle = hex(((c >> 2) & 0x3f3f3f));                       // тень: цвет × 0.25, сдвиг на пиксель
          g.fillText(ch, K / sx, y + K);
          g.fillStyle = hex(c);
          g.fillText(ch, 0, y);
          g.setTransform(1, 0, 0, 1, 0, 0);
          x += adv;
        }
      }
    });
    tex.needsUpdate = true;
    sprite.scale.set(W * PX, H * PX, 1);
  }
  function dispose() { tex.dispose(); sprite.material.dispose(); }
  return { sprite, set, dispose };
}
