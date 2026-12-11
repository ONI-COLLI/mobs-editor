// Усиленный варден, концепт F — «пиксель в пиксель» по фото пользователя (скелет-скалк с рогами).
// Лицо черепа (16×12) и рога сняты с фото через перспективу (гомография грани → квадрат, как вкладка «Пиксели с фото»):
// данные — warden_strong_f_pixels.json (рога — в плоскости лица, с той же плотностью пикселей).
// Тело, руки и ноги тоже сняты с фото: каждая видимая грань выпрямлена в сетку текстуры, цвета сведены к палитре фото (body, legs, darm, barm, barm_side).
// Единица = пиксель текстуры: голова 16×12×16, тело 16×20×8, ноги 8×10×8, руки 8×30×8 до земли. Невидимые на фото грани — из тех же снятых пикселей. Наклон головы и разворот рук — поворотами костей, как на фото.
// node tools/agent.mjs "library/Мобы/Варден сильный F.mob.json" --new empty --role textures --run styles/examples/warden_strong_f.mjs
import { readFileSync } from 'node:fs';
import { hash, cube } from './warden_strong_common.mjs';

const PX = JSON.parse(readFileSync(new URL('./warden_strong_f_pixels.json', import.meta.url), 'utf8'));
const RAWFACES = ['body', 'legs', 'darm', 'barm', 'barm_side'];
const DARK = ['#05090d', '#060b10', '#070c11', '#081016', '#0a131a', '#0c1720'];   // тёмный фон тела, на фото почти ровный
const G = { C: '#2fd0e0', W: '#62e6f0', m: '#168aa0', d: '#0b4f62', h: '#0a2c38' };
const GLOWMIX = ['#36d3e6', '#139ab0', '#0b5468', '#081218'];

// Очистка снятых с фото граней: шум сжатия делает тёмное «грязным». Каждый пиксель относится к классу
// (тёмный 2 ступени, кость 4, свечение 4), одиночные выбросы заменяются цветом большинства соседей, цвета — из чистой палитры.
const CLEAN = {
  d0: '#070b10', d1: '#0c141c', d2: '#132231', d3: '#1c3048',
  b0: '#d3d6b8', b1: '#b7bc9b', b2: '#9a9f83', b3: '#7a806c',
  g3: '#8ff4fb', g2: '#3fdcee', g1: '#1aa6bd', g0: '#0d5b70',
};
const rgbOf = (hex) => { const v = parseInt(hex.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
function classOf(hex) {
  const [r, g, b] = rgbOf(hex), l = (r + g + b) / 3;
  if (g >= 40 && g > r + 25 && b > r + 25) return g > 225 ? 'g3' : g > 165 ? 'g2' : g > 95 ? 'g1' : 'g0';   // бирюза: от тёмного ореола до блика
  if (r > 70 && r > b - 12) return l > 190 ? 'b0' : l > 160 ? 'b1' : l > 125 ? 'b2' : 'b3';
  return 'd';
}
function clean(rows) {
  const k = rows.map((r) => r.map(classOf)), fam = (c) => c[0];
  // тёмное — не заливка: тон по яркости этого места на фото, по долям внутри грани (55% самый тёмный, 30%, 12%, 3% — синеватые блики)
  const lum = (hex) => { const [r, g, b] = rgbOf(hex); return r * 0.3 + g * 0.5 + b * 0.4; };
  const dl = []; rows.forEach((r, y) => r.forEach((c, x) => { if (k[y][x] === 'd') dl.push(lum(c)); })); dl.sort((a, b) => a - b);
  const q = (p) => dl[Math.min(dl.length - 1, Math.floor(p * dl.length))] ?? 0, t1 = q(0.55), t2 = q(0.85), t3 = q(0.97);
  rows.forEach((r, y) => r.forEach((c, x) => { if (k[y][x] === 'd') { const L = lum(c); k[y][x] = L > t3 ? 'd3' : L > t2 ? 'd2' : L > t1 ? 'd1' : 'd0'; } }));
  return k.map((r, y) => r.map((c, x) => {
    const n = {}; let same = 0, sameFam = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const z = k[y + dy]?.[x + dx]; if (!z) continue; n[z] = (n[z] || 0) + 1; if (z === c) same++; if (fam(z) === fam(c)) sameFam++; }
    const major = Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
    if (sameFam === 0) return CLEAN[major];                         // одиночный пиксель чужого семейства — убрать
    if (same === 0 && c !== 'd0') return CLEAN[c === 'd3' ? 'd2' : c[0] === 'd' ? 'd0' : fam(major) === fam(c) ? major : c];   // одиночный тон — на ступень ближе к соседям
    return CLEAN[c];
  }));
}

export default async (editor) => {
  editor.newModel({ texture: [128, 128], name: 'warden_boss_f' });
  for (const k of RAWFACES) PX[k] = clean(PX[k]);
  // низ тёмной руки: на фото большое пятно свечения в левом нижнем углу, при съёмке его срезало краем — дорисовано по фото
  ['1.......', '21......', '221.....', '3210....', '22100...', '1100.00.'].forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') PX.darm[24 + j][i] = CLEAN['g' + ch]; }));
  const B = (name, parent, origin, rotation = [0, 0, 0]) => editor.addBone({ name, parent, origin, rotation });
  const C = (bone, name, from, size) => editor.addCube({ bone, name, from, size });
  const horns = [['right_horn', PX.hornR], ['left_horn', PX.hornL]];
  editor.batch(() => {
    B('root', null, [0, 0, 0]);
    B('body', 'root', [0, 10, 0]);
    C('body', 'body', [-8, 10, -4], [16, 20, 8]);
    B('head', 'body', [0, 30, 0], [0, 0, -12]);                         // голова наклонена к левому плечу моба, как на фото
    C('head', 'head', [-8, 30, -8], [16, 12, 16]);
    // рога — плоскости в плоскости лица: пиксель (i, j) сетки лица → x = 8 − i, y = 42 − j
    for (const [name, h] of horns) {
      const w = h.px[0].length, hh = h.px.length;
      B(name, 'head', [0, 36, 0]);
      C(name, name, [8 - (h.i0 + w), 42 - (h.j0 + hh), -1], [w, hh, 0]);
    }
    for (const s of [1, -1]) {
      const sd = s > 0 ? 'right' : 'left';
      B(`${sd}_arm`, 'body', [s * 12, 29, 0], [0, 0, s * (s > 0 ? 12 : 9)]);   // длинные руки до земли, разведены вниз-наружу (тёмная — шире, как на фото)
      C(`${sd}_arm`, `${sd}_arm`, [s > 0 ? 8 : -16, 0, -4], [8, 30, 8]);
      B(`${sd}_leg`, 'root', [s * 4, 10, 0]);
      C(`${sd}_leg`, `${sd}_leg`, [s > 0 ? 0 : -8, 0, -4], [8, 10, 8]);
    }
  });

  const put = (f, x, y, c) => { if (c && x >= 0 && y >= 0 && x < f.w && y < f.h) editor.setPixel(f.x + x, f.y + y, c); };
  const each = (n, fn) => { for (const [face, f] of Object.entries(cube(editor, n).faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) fn(face, f, x, y); };
  const pick = (arr, f, x, y, seed, block = 2) => arr[Math.floor(hash(Math.floor((f.x + x) / block), Math.floor((f.y + y) / block), seed) * arr.length)];
  const face = PX.face, FOREHEAD = face.slice(0, 3).flat(), EDGE = face.map((r) => r[15]);   // боковые грани — тени края лица по рядам
  const BONE = [...new Set(FOREHEAD)];
  const glow = (f, x, y, seed) => pick(GLOWMIX, f, x, y, seed, 2);
  editor.batch(() => {
    // ----- череп: лицо с фото, остальные грани — из тех же цветов
    each('head', (fc, f, x, y) => put(f, x, y, fc === 'north' ? face[y][x] : fc === 'down' ? EDGE[11] : fc === 'up' ? pick(BONE, f, x, y, 3) : hash(Math.floor((f.x + x) / 2), Math.floor((f.y + y) / 2), 4) < 0.35 ? pick(BONE, f, x, y, 5) : EDGE[Math.min(11, y)]));
    for (const [name, h] of horns) {
      editor.fillCube(name, null);
      const c = cube(editor, name), n = c.faces.north, s = c.faces.south;
      h.px.forEach((row, j) => row.forEach((col, i) => { put(n, i, j, col); put(s, row.length - 1 - i, j, col); }));
    }
    // ----- тело, руки, ноги: грани с фото; невидимые грани — те же пиксели (зеркально или со сдвигом), свечение на спине убрано
    const tex = (n, fc, rows, o = {}) => { const f = cube(editor, n).faces[fc]; if (!f) return;
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const sx = o.mirror ? f.w - 1 - x : x, r = rows[Math.min(rows.length - 1, Math.floor(y * rows.length / f.h))];
        let c = r[(Math.floor(sx * r.length / f.w) + (o.shift || 0)) % r.length]; if (o.noGlow && isGlow(c)) c = CLEAN.d0; put(f, x, y, c); } };
    const isGlow = (c) => { const v = parseInt(c.slice(1), 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255; return g > 90 && b > 100 && r < 90; };
    const cols = (rows, a, b) => rows.map((r) => r.slice(a, b));
    tex('body', 'north', PX.body); each('body', (fc, f, x, y) => { if (fc === 'south') put(f, x, y, CLEAN.d0); });   // спины на фото нет — тёмная
    tex('body', 'east', cols(PX.body, 0, 8), { noGlow: true }); tex('body', 'west', cols(PX.body, 8, 16), { noGlow: true });
    const bs = cube(editor, 'body').faces.south;
    for (let y = 2; y < 17; y++) { put(bs, 7, y, y % 3 ? '#0b4f62' : '#168aa0'); put(bs, 8, y, y % 3 ? '#0b4f62' : '#168aa0'); }   // позвонки сзади
    for (const fc of ['up', 'down']) tex('body', fc, PX.body.slice(0, 2), { noGlow: true });
    // правая нога моба — левая половина снимка ног, левая — правая
    for (const [leg, a] of [['right_leg', 0], ['left_leg', 8]]) {
      const L = cols(PX.legs, a, a + 8);
      tex(leg, 'north', L); tex(leg, 'south', L, { mirror: true }); tex(leg, 'east', L, { shift: 3 }); tex(leg, 'west', L, { shift: 5, mirror: true });
      tex(leg, 'down', L.slice(-2)); tex(leg, 'up', L.slice(0, 2));
    }
    // правая рука моба (слева на фото) — тёмная; левая (справа на фото) — костяная: перёд и бок сняты отдельно
    for (const fc of ['north', 'east', 'south', 'west']) tex('right_arm', fc, PX.darm, { shift: { north: 0, east: 2, south: 4, west: 6 }[fc], mirror: fc === 'south' });
    tex('right_arm', 'up', PX.darm.slice(12, 14)); tex('right_arm', 'down', PX.darm.slice(-2));
    tex('left_arm', 'north', PX.barm); tex('left_arm', 'west', PX.barm_side); tex('left_arm', 'east', PX.barm, { mirror: true }); tex('left_arm', 'south', PX.barm_side, { mirror: true });
    tex('left_arm', 'up', PX.barm_side.slice(0, 3)); tex('left_arm', 'down', PX.barm_side.slice(-2));
  });
  return editor.info().warnings;
};
