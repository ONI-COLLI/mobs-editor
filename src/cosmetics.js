// Косметика для скина игрока: рисуется во ВТОРОЙ слой скина 64×64 (шапка, куртка, рукава, штанины), поэтому
// работает везде, где есть скин: в игре, у NPC, в BetterModel. Первый слой не трогается.
// Развёртка второго слоя — стандартная box-UV Minecraft. Грани: top, bottom, front (лицо), back, right (правый бок
// персонажа — левый столбец развёртки, на картинке перёд справа), left (левый бок, перёд слева).

/** Второй слой частей тела: [u, v, ширина, высота, глубина]. У тонких рук (Alex) ширина рук 3. */
const PARTS = (slim) => ({
  head: [32, 0, 8, 8, 8],
  body: [16, 32, 8, 12, 4],
  right_arm: [40, 32, slim ? 3 : 4, 12, 4],
  left_arm: [48, 48, slim ? 3 : 4, 12, 4],
  right_leg: [0, 32, 4, 12, 4],
  left_leg: [0, 48, 4, 12, 4],
});
function faces([u, v, w, h, d]) {
  return { top: [u + d, v, w, d], bottom: [u + d + w, v, w, d], right: [u, v + d, d, h], front: [u + d, v + d, w, h], left: [u + d + w, v + d, d, h], back: [u + 2 * d + w, v + d, w, h] };
}

/* ----- цвет ----- */
const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (r, g, b) => '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
export const shade = (c, k) => { const [r, g, b] = hex(c); return k >= 0 ? toHex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k) : toHex(r * (1 + k), g * (1 + k), b * (1 + k)); };

/** Кисть по граням второго слоя. Лёгкий шум (детерминированный) — как у ванильных текстур. */
function painter(g, slim) {
  const P = PARTS(slim);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const px = (x, y, c, noise = 0.06) => { g.fillStyle = noise ? shade(c, (rnd() - 0.5) * noise * 2) : c; g.fillRect(x, y, 1, 1); };
  const face = (part, f) => faces(P[part])[f];
  const api = {
    slim,
    w: (part) => P[part][2],
    /** Прямоугольник в координатах грани (0,0 — левый верхний угол грани). */
    rect(part, f, x, y, w, h, c, noise) { const [fx, fy, fw, fh] = face(part, f); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < fw && j < fh) px(fx + i, fy + j, c, noise); },
    fill(part, f, c, noise) { const [, , fw, fh] = face(part, f); api.rect(part, f, 0, 0, fw, fh, c, noise); },
    /** Пиксель-арт строками: символ → цвет, «.» — пропуск. */
    art(part, f, rows, pal, x0 = 0, y0 = 0) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) api.rect(part, f, x0 + i, y0 + j, 1, 1, pal[ch], 0.03); })); },
    /** Полоса строк y0..y1 вокруг части (перёд, бока, спина). */
    band(part, y0, y1, c, noise) { for (const f of ['front', 'right', 'left', 'back']) { const [, , fw] = face(part, f); api.rect(part, f, 0, y0, fw, y1 - y0 + 1, c, noise); } },
    /** Случайные пиксели с вероятностью p — для прожилок, пятен. */
    sprinkle(part, f, p, c, c2) { const [, , fw, fh] = face(part, f); for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) if (rnd() < p) api.rect(part, f, i, j, 1, 1, c2 && rnd() < 0.35 ? c2 : c, 0.05); },
    /** Прожилки: 1-2 линии от нижнего края вверх, шаг в сторону с вероятностью 1/3, ответвления. */
    veins(part, f, c, glow) {
      const [, , fw, fh] = face(part, f);
      const walk = (x, y, len) => {
        for (let k = 0; k < len && y >= 0; k++) {
          api.rect(part, f, x, y, 1, 1, c, 0.08);
          if (rnd() < 0.18 && len - k > 3) walk(Math.max(0, Math.min(fw - 1, x + (rnd() < 0.5 ? -1 : 1))), y - 1, Math.floor((len - k) / 2));
          y--; if (rnd() < 0.34) x = Math.max(0, Math.min(fw - 1, x + (rnd() < 0.5 ? -1 : 1)));
        }
        if (y >= 0) api.rect(part, f, x, y, 1, 1, glow, 0);
      };
      const n = fw >= 8 ? 2 : 1;
      for (let i = 0; i < n; i++) walk(Math.floor(rnd() * fw), fh - 1, Math.floor(fh * (0.45 + rnd() * 0.35)));
    },
    rnd,
  };
  return api;
}

const ARMS = ['right_arm', 'left_arm'], LEGS = ['right_leg', 'left_leg'], SIDES = ['front', 'right', 'left', 'back'];

/**
 * Косметика: id, название, группа, цвета по умолчанию (можно менять) и функция рисования.
 * draw(p, colors) — p: кисть painter(), colors — массив цветов предмета.
 */
export const COSMETICS = [
  // голова
  { id: 'hood', name: 'Капюшон', group: 'Голова', colors: ['#3b2f4a'], draw(p, [c]) {
    p.fill('head', 'top', c); p.fill('head', 'back', c); p.fill('head', 'right', c); p.fill('head', 'left', c);
    p.rect('head', 'front', 0, 0, 8, 2, c); p.rect('head', 'front', 0, 2, 1, 6, c); p.rect('head', 'front', 7, 2, 1, 6, c);
    p.rect('head', 'front', 1, 2, 6, 1, shade(c, -0.35));   // тень от края капюшона
  } },
  { id: 'hat', name: 'Шляпа', group: 'Голова', colors: ['#4a3524', '#1e1a16'], draw(p, [c, band]) {
    p.fill('head', 'top', c); p.band('head', 0, 1, c); p.band('head', 2, 2, band, 0.02);
  } },
  { id: 'crown', name: 'Венец скалка', group: 'Голова', colors: ['#0f4d55', '#3ff2e6'], draw(p, [c, glow]) {
    p.band('head', 0, 0, c);
    for (const f of SIDES) for (let x = 1; x < 8; x += 2) p.rect('head', f, x, 1, 1, 1, c);
    p.rect('head', 'front', 3, 0, 2, 1, glow, 0); p.rect('head', 'back', 3, 0, 2, 1, glow, 0);
  } },
  { id: 'plague_mask', name: 'Маска доктора', group: 'Голова', colors: ['#e6dcc6', '#1d2b2b'], draw(p, [bone, glass]) {
    p.rect('head', 'front', 0, 2, 8, 6, bone);
    p.rect('head', 'front', 1, 3, 2, 2, glass, 0.02); p.rect('head', 'front', 5, 3, 2, 2, glass, 0.02);
    p.rect('head', 'front', 3, 5, 2, 3, shade(bone, -0.2));   // клюв
    p.rect('head', 'front', 3, 7, 2, 1, shade(bone, -0.4));
    p.band('head', 2, 2, shade(bone, -0.55));   // ремешок
  } },
  { id: 'bandana', name: 'Бандана', group: 'Голова', colors: ['#8a2b2b'], draw(p, [c]) {
    p.rect('head', 'front', 0, 5, 8, 3, c); p.rect('head', 'right', 0, 5, 8, 2, c); p.rect('head', 'left', 0, 5, 8, 2, c); p.rect('head', 'back', 0, 5, 8, 1, c);
    p.rect('head', 'back', 3, 6, 2, 2, shade(c, -0.25));   // узел
    p.rect('head', 'front', 1, 6, 1, 1, shade(c, 0.35)); p.rect('head', 'front', 5, 7, 1, 1, shade(c, 0.35));
  } },
  { id: 'goggles', name: 'Очки-гогглы', group: 'Голова', colors: ['#5b3a1e', '#39e1d6'], draw(p, [strap, lens]) {
    p.band('head', 3, 3, strap);
    p.rect('head', 'front', 0, 2, 4, 3, shade(strap, -0.3)); p.rect('head', 'front', 4, 2, 4, 3, shade(strap, -0.3));
    p.rect('head', 'front', 1, 3, 2, 1, lens, 0.02); p.rect('head', 'front', 5, 3, 2, 1, lens, 0.02);
    p.rect('head', 'front', 1, 2, 1, 1, shade(lens, 0.5), 0);
  } },
  { id: 'eyepatch', name: 'Повязка на глаз', group: 'Голова', colors: ['#1a1a1a'], draw(p, [c]) {
    // ремешок наискосок через лоб, на боках и затылке — полоса
    p.art('head', 'front', ['......ss', '....ss..', 'pppss...', 'pPpp....', 'ppp.....'], { s: shade(c, 0.12), p: c, P: shade(c, 0.3) }, 0, 1);
    p.rect('head', 'left', 0, 1, 8, 1, shade(c, 0.12)); p.rect('head', 'right', 0, 3, 8, 1, shade(c, 0.12)); p.art('head', 'back', ['ss......', '.ss.....', '..ssssss'], { s: shade(c, 0.12) }, 0, 1);
  } },
  { id: 'sculk_eyes', name: 'Глаза скалка', group: 'Голова', colors: ['#3ff2e6'], draw(p, [c]) {
    p.rect('head', 'front', 1, 4, 2, 1, c, 0); p.rect('head', 'front', 5, 4, 2, 1, c, 0);
    p.rect('head', 'front', 1, 3, 2, 1, shade(c, -0.45), 0); p.rect('head', 'front', 5, 3, 2, 1, shade(c, -0.45), 0);
  } },
  // тело
  { id: 'scarf', name: 'Шарф', group: 'Тело', colors: ['#b03a2e', '#e8d9b0'], draw(p, [c, stripe]) {
    p.band('body', 0, 1, c);
    p.rect('body', 'front', 5, 2, 2, 5, c); p.rect('body', 'front', 5, 4, 2, 1, stripe, 0.02); p.rect('body', 'front', 5, 6, 2, 1, stripe, 0.02);
    p.rect('body', 'front', 0, 1, 8, 1, shade(c, -0.2));
  } },
  { id: 'cloak', name: 'Накидка', group: 'Тело', colors: ['#2a2238', '#8d7a3a'], draw(p, [c, clasp]) {
    p.fill('body', 'back', c); p.fill('body', 'right', c); p.fill('body', 'left', c); p.fill('body', 'top', c);
    p.rect('body', 'front', 0, 0, 2, 12, c); p.rect('body', 'front', 6, 0, 2, 12, c); p.rect('body', 'front', 2, 0, 4, 1, c);
    p.rect('body', 'front', 3, 1, 2, 1, clasp, 0.02);
    for (const a of ARMS) { p.fill(a, 'top', c); p.band(a, 0, 1, c); }
  } },
  { id: 'belt', name: 'Пояс с сумкой', group: 'Тело', colors: ['#5b3a1e', '#d8c07a'], draw(p, [c, buckle]) {
    p.band('body', 9, 10, c); p.rect('body', 'front', 3, 9, 2, 2, buckle, 0.02); p.rect('body', 'front', 3, 9, 1, 1, shade(buckle, 0.4), 0);
    p.band('right_leg', 0, 0, c);
    p.rect('right_leg', 'right', 0, 1, 4, 4, shade(c, 0.1)); p.rect('right_leg', 'right', 1, 2, 2, 1, buckle, 0.02);   // сумка на бедре
  } },
  { id: 'sculk_veins', name: 'Скалковые прожилки', group: 'Тело', colors: ['#0b5b66', '#3ff2e6'], draw(p, [c, glow]) {
    // ветвящиеся прожилки снизу вверх, светящиеся точки на концах
    for (const part of ['body', ...ARMS, ...LEGS]) for (const f of SIDES) p.veins(part, f, c, glow);
  } },
  // руки и ноги
  { id: 'pauldrons', name: 'Наплечники', group: 'Руки и ноги', colors: ['#d8d3b6'], draw(p, [c]) {
    for (const a of ARMS) { p.fill(a, 'top', c); p.band(a, 0, 2, c); p.band(a, 2, 2, shade(c, -0.3)); }
  } },
  { id: 'gloves', name: 'Перчатки', group: 'Руки и ноги', colors: ['#3a2a1e'], draw(p, [c]) {
    for (const a of ARMS) { p.band(a, 8, 11, c); p.band(a, 8, 8, shade(c, 0.2)); p.fill(a, 'bottom', c); }
  } },
  { id: 'boots', name: 'Сапоги', group: 'Руки и ноги', colors: ['#2b2b2b', '#6b4a2b'], draw(p, [c, cuff]) {
    for (const l of LEGS) { p.band(l, 7, 11, c); p.band(l, 7, 7, cuff, 0.03); p.band(l, 11, 11, shade(c, -0.3)); p.fill(l, 'bottom', shade(c, -0.3)); }
  } },
];

/** Наложить выбранную косметику на скин. picked: { id: [цвета] }. Возвращает новый canvas 64×64. */
export function applyCosmetics(img, slim, picked) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0);
  const p = painter(g, slim);
  for (const cos of COSMETICS) if (picked[cos.id]) cos.draw(p, cos.colors.map((d, i) => picked[cos.id][i] || d));
  return c;
}
/** Снять второй слой целиком (чистая основа под косметику). */
export function clearOverlay(img, slim) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  for (const part of Object.values(PARTS(slim))) { const [u, v, w, h, d] = part; g.clearRect(u, v, 2 * (w + d), h + d); }
  return c;
}
