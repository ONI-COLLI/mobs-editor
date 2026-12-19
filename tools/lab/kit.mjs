// Набор для сборки моделей лаборатории: материалы с рисунком, наклонные детали, круглые формы.
// Оси — как у предмета в плане: X слева направо, Y вверх, Z от спинки (0) к лицу (D·16); 16 единиц = 1 блок.
// В файле модели лицо смотрит на север, середина — в начале координат.
import fs from 'node:fs';
import path from 'node:path';

/** Материал: вид рисунка и пять тонов от тёмного к светлому. */
const T = (kind, ...c) => ({ kind, c });
export const MAT = {
  oak: T('wood', '#2c1c10', '#3a2614', '#49301b', '#553a21', '#664829'), spruce: T('wood', '#4a3420', '#5a4128', '#6b4e31', '#775838', '#876647'), birch: T('wood', '#9c885f', '#ae996f', '#bda87c', '#c9b489', '#d8c69d'),
  laminate: T('flat', '#a3a8a5', '#bcc1be', '#d0d4d0', '#dde0dc', '#ebede9'), white: T('flat', '#9aa6a9', '#bac5c7', '#d5dddd', '#e4eae9', '#f5f8f6'), porcelain: T('gloss', '#93a5a9', '#b9c8ca', '#dae3e3', '#e9efee', '#fbfdfc'),
  steel: T('metal', '#4d565c', '#6b757c', '#88939a', '#9ca7ad', '#c0c9cd'), dark: T('metal', '#121518', '#1b1f23', '#272c31', '#333a40', '#4a5259'), grey: T('metal', '#394045', '#4a5258', '#5b646b', '#6a747b', '#838d93'), black: T('flat', '#0b0d0f', '#121518', '#1a1e22', '#23282d', '#343b41'),
  chrome: T('gloss', '#5b666c', '#8e999f', '#b6c0c4', '#d3dadd', '#f3f7f8'), copper: T('metal', '#6b3524', '#8d4a32', '#b0644a', '#c67c5e', '#e2a080'), brass: T('metal', '#6e5218', '#916f25', '#b58f36', '#cda84a', '#ecd07c'), green_old: T('metal', '#274a43', '#356258', '#487d6f', '#5b9383', '#7cb09d'),
  red: T('metal', '#5c1712', '#7f211a', '#a52e25', '#ba3d32', '#d8604f'), blue: T('metal', '#16283f', '#213b5c', '#2f527c', '#3c658f', '#5c86b0'), yellow: T('metal', '#8a6614', '#b18619', '#d8a823', '#e8bb38', '#f8d868'), green: T('metal', '#1f3a2a', '#2c5039', '#3b684b', '#4a7a5a', '#6a9a78'), teal: T('metal', '#173d42', '#22565c', '#2f737a', '#3f8990', '#67adb2'),
  cloth_black: T('cloth', '#0f1113', '#181b1e', '#212529', '#2a2f34', '#383e44'), cloth_grey: T('cloth', '#353b41', '#454c53', '#545c64', '#616a72', '#757e86'), cloth_light: T('cloth', '#7f888c', '#979fa2', '#aab1b3', '#bac0c1', '#cdd2d2'), cloth_white: T('cloth', '#a3adb0', '#c0c8c9', '#d6dcdb', '#e3e7e5', '#f2f4f1'),
  cloth_red: T('cloth', '#4a1716', '#64201e', '#802b28', '#943733', '#ad4c45'), cloth_blue: T('cloth', '#18253f', '#223556', '#2d4670', '#395583', '#4d6b9b'), cloth_green: T('cloth', '#1c3223', '#294631', '#375b41', '#446b4e', '#5a8264'), cloth_teal: T('cloth', '#1c4348', '#285a60', '#36737a', '#44868d', '#5d9ea4'), cloth_sky: T('cloth', '#5c7f90', '#7497a7', '#8aacba', '#9bbac6', '#b4ced7'),
  leather: T('cloth', '#2b1a12', '#3b251a', '#4d3223', '#5c3d2b', '#735039'), rubber: T('flat', '#0c0e10', '#14181a', '#1d2225', '#272d31', '#3a4247'), suit: T('tarp', '#8f660f', '#bd8c18', '#dca824', '#e6b430', '#f6d058'), suit_dark: T('tarp', '#6e4e0c', '#8e6710', '#ad8017', '#c0921f', '#d8ab35'), glove: T('flat', '#12302b', '#1a443c', '#245a4f', '#2f6c60', '#468a7b'),
  card: T('rough', '#6b5033', '#846442', '#9a7950', '#a9875c', '#be9d70'), clay: T('rough', '#6a3524', '#83452f', '#9c573d', '#ac664a', '#c37f60'), soil: T('rough', '#1f1710', '#2c2118', '#3a2c20', '#48382a', '#5a4836'), concrete: T('rough', '#42474b', '#52585c', '#62696d', '#6f767a', '#868d90'),
  leaf: T('leaf', '#1d3a1f', '#2a5229', '#3a6b34', '#4c8440', '#6ba552'), leaf2: T('leaf', '#1c3d30', '#275242', '#356955', '#468068', '#67a084'), glass: T('glass', '#0b1a20', '#112a33', '#183c47', '#27596a', '#9fd6de'), paper: T('flat', '#b7ad94', '#cfc6ae', '#e4dcc6', '#ece6d4', '#f7f3e6'), lamp: T('flat', '#cdb878', '#e8d695', '#f9ecb8', '#fff5d2', '#ffffff'), foam: T('cloth', '#2a3034', '#363d42', '#434b51', '#4e575d', '#626c72'),
};

for (const m of Object.values(MAT)) if (m.kind === 'cloth') { const mix = (a, b) => '#' + [1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) * 2 + parseInt(b.slice(i, i + 2), 16)) / 3).toString(16).padStart(2, '0')).join(''); m.c[1] = mix(m.c[1], m.c[2]); }

export function kit({ OUT, Doc, createAPI, rnd }) {
  const DIR = path.join(OUT, 'Мебель'); fs.mkdirSync(DIR, { recursive: true });
  const hash = (a, b, s) => { let h = (a * 374761393 + b * 668265263 + s * 974634777) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  /** Тон пикселя (0..4) для материала: u, v — место на грани w×h. */
  const tone = (m, u, v, w, h, s, up) => {
    const r = hash(u, v, s), small = Math.min(w, h) < 4, top = v === 0, left = u === 0, low = v === h - 1, right = u === w - 1;
    switch (m.kind) {
      case 'wood': {
        const along = w >= h, a = along ? u : v, b = along ? v : u, n = along ? h : w, board = Math.floor(b / 12), off = Math.floor(hash(board, 7, s) * 40); if (small) return r < 0.2 ? 1 : 2;
        if (b % 12 === 11 && b < n - 2 || (a + off) % 46 === 0 && n > 8) return 0; if (top) return 3; if (low || right) return 1;
        const grain = hash(Math.floor((a + off + hash(b, 3, s) * 9) / 7), b, s); return grain < 0.2 ? 1 : grain > 0.86 ? 3 : 2;
      }
      case 'metal': if (small) return top || left ? 3 : 2; if (top || left) return 3; if (low || right) return 1; { const q = hash(Math.floor(u / 7), v, s); return r > 0.996 ? 3 : q > 0.975 ? 3 : q < 0.02 ? 1 : 2; }
      case 'gloss': if (small) return top ? 4 : 3; if (low || right) return 1; if (u > 1 && u < 4 && v > 1 && v < h * 0.6 && !up) return 4; return top ? 4 : v > h * 0.75 && !up ? 2 : 3;
      case 'cloth': if (!small && (top || low || left || right)) return (u + v) % 3 ? 1 : 2; return u % 4 === 1 && v % 4 === 1 || u % 4 === 3 && v % 4 === 3 ? (r < 0.75 ? 1 : 2) : r > 0.95 ? 3 : 2;
      case 'tarp': if (!small && (low || right)) return 1; if (!small && (top || left)) return 3; return hash(u >> 1, v >> 1, s) < 0.07 ? 1 : r > 0.93 ? 3 : 2;
      case 'rough': return (top || left) && !small ? 3 : low || right ? 1 : r < 0.1 ? 1 : r > 0.88 ? 3 : 2;
      case 'leaf': return r < 0.2 ? 1 : r < 0.3 ? 0 : r > 0.9 ? 4 : r > 0.62 ? 3 : 2;
      case 'glass': return small ? 2 : top || left || low || right ? 1 : (u + v) % 17 < 2 && v < h * 0.7 ? 3 : 2;
      default: return small ? 2 : top || left ? 3 : low || right ? 1 : r < 0.03 ? 1 : 2;
    }
  };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const FACE = { front: 'north', back: 'south', left: 'east', right: 'west', up: 'up', down: 'down' }, NAME = Object.fromEntries(Object.entries(FACE).map(([a, b]) => [b, a]));

  /** title — имя файла, [W, D] — блоков в ширину и глубину, build(m) ставит детали. scale — пикселей на единицу. */
  return function model(title, [W, D], build, { scale = 2, seed = 5, sub = true } = {}) {
    const cubes = [], bones = [{ name: 'body', origin: [0, 0, 0], rotation: [0, 0, 0] }], X = W * 8, Z = D * 8, P = (p) => [X - p[0], p[1], Z - p[2]], R = (r) => [-r[0], r[1], -r[2]]; let bone = 'body', n = 0; const r = rnd(seed * 7919 + 11);
    const m = {
      W: W * 16, D: D * 16, r, M: MAT,
      /** Деталь: материал, угол, размер; o: r — поворот, o — вокруг чего (по умолчанию середина), paint(g, грань), tone — сдвиг тона */
      b(mat, x, y, z, w, h, d, o = {}) {
        const mt = typeof mat === 'string' ? MAT[mat] : mat; if (!mt) throw new Error(`${title}: нет материала ${mat}`);
        cubes.push({ mat: mt, bone, name: `${o.n || 'p'}_${n++}`, from: [X - x - w, y, Z - z - d], size: [w, h, d], rotation: o.r ? R(o.r) : null, origin: P(o.o || [x + w / 2, y + h / 2, z + d / 2]), paint: o.paint, shift: o.tone || 0, s: o.scale || scale }); return m;
      },
      /** Группа с поворотом вокруг точки p. */
      g(name, p, rot, fn) { const was = bone; bone = `${name}_${bones.length}`; bones.push({ name: bone, parent: was, origin: P(p), rotation: R(rot) }); fn(); bone = was; return m; },
      /** Восьмигранник: ось x, y или z, середина начала, радиус, длина. */
      cyl(mat, ax, x, y, z, rad, len, o = {}) {
        const k = rad * 0.8284, thin = o.lite ? [0, 45] : [0, 45, 90, 135]; thin.forEach((a, i) => {
          const e = i * 0.03, L = len - e * 2, s = [2 * rad, k]; const [w, h, d] = ax === 'y' ? [s[0], L, s[1]] : ax === 'x' ? [L, s[0], s[1]] : [s[0], s[1], L], c = ax === 'y' ? [x, y + len / 2, z] : ax === 'x' ? [x + len / 2, y, z] : [x, y, z + len / 2];
          m.b(mat, c[0] - w / 2, c[1] - h / 2, c[2] - d / 2, w, h, d, { ...o, r: ax === 'y' ? [0, a, 0] : ax === 'x' ? [a, 0, 0] : [0, 0, a] });
        }); return m;
      },
      /** Труба по точкам: отрезки идут вдоль осей. */
      pipe(mat, rad, ...pts) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i], lo = a.map((v, k) => Math.min(v, c[k]) - rad), hi = a.map((v, k) => Math.max(v, c[k]) + rad); m.b(mat, ...lo, ...hi.map((v, k) => v - lo[k])); } return m; },
    };
    build(m);
    // развёртка: одинаковые детали без рисунка делят место; крупные — первыми
    const px = (v) => Math.max(1, Math.ceil(v - 1e-6)), dim = (c) => c.size.map((v) => px(v * c.s)), area = [], seen = new Map();
    for (const c of cubes) { const k = c.paint ? null : `${c.mat.c[2]}|${dim(c)}|${c.shift}`, list = k && (seen.get(k) || seen.set(k, []).get(k)); if (list && list.length > 1) { c.same = list[c.size[0] % 2 ? 0 : 1]; continue; } list?.push(c); const [w, h, d] = dim(c); area.push({ c, w: 2 * (w + d), h: d + h }); }
    area.sort((a, b) => b.h - a.h || b.w - a.w); let TW = 64, TH = 64;
    const place = () => { const rows = []; let y = 0; for (const a of area) { let q = rows.find((t) => t.x + a.w <= TW && a.h <= t.h); if (!q) { if (a.w > TW || y + a.h > TH) return false; q = { x: 0, y, h: a.h }; rows.push(q); y += a.h; } a.c.uv = [q.x, q.y]; q.x += a.w; } return true; };
    while (!place()) { if (TW <= TH) TW *= 2; else TH *= 2; if (TW > 1024) throw new Error(title + ': не хватает текстуры'); }
    for (const c of cubes) if (c.same) c.uv = c.same.uv;
    const doc = new Doc('mob'), e = createAPI({ doc: () => doc, changed() {} });
    e.batch(() => {
      e.newModel({ texture: [TW, TH], name: 'lab' }); for (const b of bones) e.addBone(b);
      for (const c of cubes) e.addCube({ name: c.name, bone: c.bone, from: c.from, size: c.size, origin: c.origin, rotation: c.rotation || [0, 0, 0], uv: c.uv, uvScale: c.s });
      const data = doc.img.data, node = new Map(doc.cubes().map((c) => [c.name, c]));
      cubes.forEach((c, i) => {
        if (c.same) return; const q = node.get(c.name), pal = c.mat.c.map(rgb);
        for (const f of Object.keys(NAME)) {
          const [a, b, a2, b2] = q.faces[f], x0 = Math.min(a, a2), y0 = Math.min(b, b2), w = Math.abs(a2 - a), h = Math.abs(b2 - b), put = (u, v, k) => { u = Math.floor(u); v = Math.floor(v); if (u < 0 || v < 0 || u >= w || v >= h) return; const j = ((y0 + v) * TW + x0 + u) * 4; if (k === null) { data[j + 3] = 0; return; } const p = typeof k === 'number' ? pal[Math.max(0, Math.min(4, k))] : rgb(k); data[j] = p[0]; data[j + 1] = p[1]; data[j + 2] = p[2]; data[j + 3] = 255; };
          const sh = c.shift - (f === 'down' ? 1 : 0); for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) put(u, v, tone(c.mat, u, v, w, h, seed * 31 + i, f === 'up') + sh);
          c.paint?.({ w, h, r, px: put, rect(x, y, ww, hh, k) { for (let v = 0; v < hh; v++) for (let u = 0; u < ww; u++) put(x + u, y + v, k); }, art(rows, p, x = 0, y = 0) { rows.forEach((t, v) => [...t].forEach((ch, u) => { if (ch !== '.' && ch !== ' ') put(x + u, y + v, p[ch]); })); } }, NAME[f]);
        }
      });
    });
    e.setName(title.replace(/[^\p{L}\p{N}_]+/gu, '_')); const p = e.project(); fs.writeFileSync(path.join(sub ? DIR : OUT, title + '.mob.json'), JSON.stringify(p)); return { cubes: cubes.length, tex: [TW, TH] };
  };
}
