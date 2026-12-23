// Модели лаборатории, у которых главное — рисунок: календари, зеркала, жетон, книги. Вызывается из models.mjs.
import fs from 'node:fs';
import path from 'node:path';

export default async function art({ OUT, ROOT, Doc, createAPI, rnd, pixels }) {
  const PZ = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/structures/lab.json'), 'utf8')).floor1.puzzle;
  const start = (name, size) => { const doc = new Doc('mob'), e = createAPI({ doc: () => doc, changed() {} }); e.newModel({ texture: [size, size], name }); e.addBone({ name: 'body', origin: [0, 0, 0] }); return e; };
  const save = (e, title) => fs.writeFileSync(path.join(OUT, title + '.mob.json'), JSON.stringify(e.project()));
  const canvas = (w, h, c) => {
    const a = Array.from({ length: h }, () => Array(w).fill(c));
    return { w, h, px(x, y, v) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) a[y][x] = v; }, rect(x, y, ww, hh, v) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) this.px(x + i, y + j, v); }, rows: () => a.map((r) => r.join('')) };
  };
  /** Плоская модель: лист с рисунком на лицевой стороне и детали вокруг. box — [ширина, высота, толщина, низ]. */
  const picture = (name, title, [w, h, d, y0], pic, pal, side, scale, extra) => {
    const e = start(name, 256); e.addCube({ name: 'sheet', bone: 'body', from: [-w / 2, y0, -d], size: [w, h, d], color: side, uvScale: scale }); e.drawFace('sheet', 'north', pic.rows(), pal);
    for (const [n, from, size, color] of extra) { e.addCube({ name: n, bone: 'body', from, size, color }); e.noise(4, { cube: n }); } save(e, title);
  };

  // ---------- календари
  const DIG = ['###|#.#|#.#|#.#|###', '.#.|##.|.#.|.#.|###', '###|..#|###|#..|###', '###|..#|.##|..#|###', '#.#|#.#|###|..#|..#', '###|#..|###|..#|###', '###|#..|###|#.#|###', '###|..#|..#|.#.|.#.', '###|#.#|###|#.#|###', '###|#.#|###|..#|###'].map((s) => s.split('|'));
  const LET = { Д: '..##.|.#.#.|.#.#.|.#.#.|#####|#...#', Е: '####.|#....|###..|#....|#....|####.', К: '#..#.|#.#..|##...|#.#..|#..#.|#..#.', А: '.##..|#..#.|#..#.|####.|#..#.|#..#.', Б: '####.|#....|###..|#..#.|#..#.|###..', Р: '###..|#..#.|#..#.|###..|#....|#....', Ь: '#....|#....|###..|#..#.|#..#.|###..', Н: '#..#.|#..#.|####.|#..#.|#..#.|#..#.', Л: '..##.|.#.#.|.#.#.|.#.#.|.#.#.|#..#.', Я: '.###.|#..#.|.###.|.#.#.|#..#.|#..#.' };
  const stamp = (c, rows, x, y, v, k = 1) => rows.forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') c.rect(x + i * k, y + j * k, k, k, v); }));
  const paper = { p: '#efe7d0', q: '#e6dcc1', s: '#cfc2a2', t: '#b5a582', r: '#b3342c', R: '#8c2620', w: '#f7efdc', k: '#3a332b', m: '#b98078', c: '#d0352b', g: '#3f6b4e', G: '#2f5240' };
  const sheet = (seed, a, b, title, W, H, gap) => {
    const c = canvas(W, H, 'p'), r = rnd(seed); for (let i = 0; i < 110; i++) c.px(r() * W, r() * H, 'q');
    c.rect(0, H - 2, W, 1, 's'); c.rect(0, H - 1, W, 1, 't'); c.rect(W - 1, 15, 1, H - 15, 's'); for (let i = 0; i < 7; i++) c.rect(W - 7 + i, H - 1 - i, 7 - i, 1, i ? 's' : 't');   // низ пачки и загнутый угол
    c.rect(0, 0, W, 15, a); c.rect(0, 14, W, 1, b); const x0 = Math.round((W - title.length * gap + gap - 5) / 2); [...title].forEach((l, i) => stamp(c, LET[l].split('|'), x0 + i * gap, 6, 'w'));
    for (const x of [10, W - 13]) { c.rect(x, 1, 3, 3, b); c.px(x + 1, 2, 'k'); } return c;
  };
  const bar = ['bar', [-7, 17.5, -1.5], [14, 1, 1], '#6b727a'];
  const cal = sheet(3, 'r', 'R', 'ДЕКАБРЬ', 70, 90, 8);
  for (let d = 1; d <= 31; d++) {
    const col = (d - 1) % 7, x = 4 + col * 9, y = 24 + Math.floor((d - 1) / 7) * 13, v = d === PZ.day ? 'c' : col > 4 ? 'm' : 'k'; if (d > 9) stamp(cal, DIG[Math.floor(d / 10)], x, y, v); stamp(cal, DIG[d % 10], x + 4, y, v);
    if (d === PZ.day) for (let a = 0; a < 160; a++) { const t = (a / 160) * 6.9 - 0.4, k = 1 + (a / 160) * 0.12; cal.px(x + 3 + Math.cos(t) * 5 * k, y + 2 + Math.sin(t) * 5 * k, 'c'); }   // обведено от руки
  }
  picture('calendar', 'Календарь', [14, 18, 1, 0], cal, paper, '#d8ccb0', 5, [bar, ['nail', [-0.5, 18.5, -1], [1, 1, 1], '#9aa2a8']]);
  const wk = sheet(8, 'g', 'G', 'НЕДЕЛЯ', 56, 72, 6); [...String(PZ.week)].forEach((q, i) => stamp(wk, DIG[+q], 8 + i * 22, 27, 'c', 6)); wk.rect(6, 22, 44, 1, 's'); wk.rect(6, 62, 42, 1, 's');
  picture('week', 'Календарь кухни', [14, 18, 1, 0], wk, paper, '#d8ccb0', 4, [bar]);

  // ---------- зеркала: запотевшее стекло, буквы проведены пальцем — мазок неровный, капли стекают вниз
  const I = [[[0, 0], [0, 1], [1, 0], [1, 1]]];
  const STROKE = { К: [[[0, 0], [0, 1]], [[0.95, 0.02], [0, 0.55], [1, 1]]], С: [[[1, 0.14], [0.55, 0], [0.05, 0.3], [0.05, 0.7], [0.55, 1], [1, 0.86]]], Ы: [[[0, 0], [0, 1], [0.5, 0.96], [0.58, 0.74], [0.5, 0.52], [0, 0.48]], [[1, 0], [1, 1]]], Е: [[[1, 0], [0, 0.03], [0, 1], [1, 0.97]], [[0, 0.5], [0.8, 0.47]]], О: [[[0.5, 0], [0.05, 0.25], [0.05, 0.75], [0.5, 1], [0.95, 0.75], [0.95, 0.25], [0.5, 0]]], Ц: [[[0, 0], [0, 0.9], [0.85, 0.9], [0.85, 0]], [[0.85, 0.9], [1.1, 0.92], [1.1, 1.12]]], И: I, Й: [...I, [[0.25, -0.2], [0.5, -0.13], [0.75, -0.22]]], Ч: [[[0, 0], [0, 0.42], [0.3, 0.56], [1, 0.5]], [[1, 0], [1, 1]]], Т: [[[0, 0.02], [1, 0]], [[0.5, 0], [0.48, 1]]], А: [[[0, 1], [0.5, 0], [1, 1]], [[0.2, 0.66], [0.8, 0.64]]], Н: [[[0, 0], [0, 1]], [[0, 0.5], [1, 0.48]], [[1, 0], [1, 1]]], Р: [[[0, 1], [0, 0], [0.75, 0.04], [0.95, 0.26], [0.7, 0.5], [0, 0.56]]], З: [[[0, 0.1], [0.5, 0], [0.92, 0.2], [0.4, 0.47], [0.95, 0.72], [0.5, 1], [0, 0.9]]], Д: [[[0.2, 0.8], [0.3, 0], [0.8, 0], [0.8, 0.8]], [[0, 1], [0, 0.8], [1, 0.8], [1, 1]]] };
  const glass = { a: '#b4c8cf', b: '#a9bfc7', c: '#c0d2d8', d: '#9db5be', e: '#cfdde1', x: '#4d6c78', y: '#5d7e8a', z: '#89a5af', w: '#e4eef0' };
  const fog = (text) => {
    const W = 84, H = 60, c = canvas(W, H, 'a'), r = rnd(5); for (let i = 0; i < 60; i++) c.rect(r() * W, r() * H, 3 + r() * 8, 1 + r() * 3, 'bbcc'[Math.floor(r() * 4)]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = Math.min(x, y, W - 1 - x, H - 1 - y), s = (x + y) % 96; if (q < 2) c.px(x, y, 'z'); else if (q < 4) c.px(x, y, 'd'); else if (s === 30 || s === 31 || s === 35) c.px(x, y, 'c'); }
    for (let i = 0; i < 16; i++) { const x = r() * W, y = 5 + r() * 40, l = 2 + r() * 6; for (let k = 0; k < l; k++) c.px(x, y + k, 'd'); c.px(x, y + l, 'e'); }
    if (!text) return c; const n = text.length, step = Math.min(14, 76 / n), w = step - 5, x0 = (W - step * n) / 2 + 2, mark = new Set(), cell = (x, y) => mark.add(Math.round(x) + ',' + Math.round(y));
    [...text].forEach((l, i) => {
      const dy = (r() - 0.5) * 4, tilt = (r() - 0.5) * 2, h = 27; if (l === ' ') return; if (!STROKE[l]) throw new Error('нет буквы для зеркала: ' + l);
      for (const line of STROKE[l]) for (let k = 1; k < line.length; k++) for (let t = 0; t <= 1; t += 0.02) { const [a, b] = [line[k - 1], line[k]], u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, px = Math.round(x0 + i * step + u * w + tilt * (0.5 - v) + Math.sin(v * 7 + i) * 0.5), py = Math.round(16 + dy + v * h); cell(px, py); cell(px + 1, py); cell(px, py + 1); cell(px + 1, py + 1); }
      if (i % 2 === 0) { const px = x0 + i * step + (l === 'Т' ? 0.5 : l === 'Ч' ? 1 : 0) * w, len = 5 + r() * 8; for (let k = 0; k < len; k++) cell(px, 16 + dy + h + k); c.px(px, 17 + dy + h + len, 'w'); }
    });
    const at = [...mark].map((k) => k.split(',').map(Number)); for (const [x, y] of at) { c.px(x, y + 1, 'e'); c.px(x - 1, y, 'c'); } for (const [x, y] of at) c.px(x, y, (x * 3 + y * 5) % 7 < 2 ? 'y' : 'x'); return c;
  };
  const steel = '#7f8a91', FRAME = [['top', [-15, 40, -2], [30, 1, 2], steel], ['bottom', [-15, 19, -2], [30, 1, 2], steel], ['right', [14, 20, -2], [1, 20, 2], steel], ['left', [-15, 20, -2], [1, 20, 2], steel], ...[[13, 39], [-14, 39], [13, 20], [-14, 20]].map(([x, y], i) => ['bolt' + i, [x, y, -1.5], [1, 1, 1], '#c3cbd0'])];
  [['mirror_fog', 'Зеркало запотевшее', ''], ...PZ.mirrors.map((t, i) => ['mirror_' + (i + 1), 'Зеркало с надписью ' + (i + 1), t])].forEach(([name, title, text]) => picture(name, title, [28, 20, 1, 20], fog(text), glass, '#6f7c84', 3, FRAME));

  // ---------- жетон: латунный круг с насечкой и песочными часами проекта «Долголетие»
  const coin = []; for (let y = 0; y < 22; y++) { let s = ''; for (let x = 0; x < 22; x++) {
    const dx = x - 10.5, dy = y - 10.5, q = Math.hypot(dx, dy), a = Math.abs(dx), v = Math.abs(dy); let c = '.';
    if (q <= 10.9) c = q > 9.6 ? (Math.round(Math.atan2(dy, dx) * 7) & 1 ? 'd' : dx + dy < 0 ? 'l' : 'm') : q > 8.4 ? (dx + dy < -4 ? 'h' : dx + dy > 6 ? 'd' : 'l') : q > 7.6 ? 'k' : 'm';
    if (v > 4.6 && v < 6 && a < 4.2) c = 'h'; else if (v <= 4.6 && a < 0.8 + v * 0.62) c = a > v * 0.62 - 0.6 ? 'k' : dy > 2 || (dy < 0 && dy > -3) ? 'h' : 'd'; s += c; } coin.push(s); }
  await pixels({ name: 'token', title: 'Жетон дежурного' }, coin, { h: '#ffe9a0', l: '#e8c052', m: '#c8962f', d: '#93681f', k: '#5c3d14' }, '#93681f');

  // ---------- книги: секция стеллажа в блок шириной (четыре полки) и отдельные тома для чтения
  const COVER = ['#6e2430', '#233a5e', '#2c5138', '#8a6526', '#26282e', '#4a2f5c', '#7a4a2a', '#39606a', '#8b8171'], GOLD = '#d4ac4c';
  for (let v = 1; v <= 4; v++) {
    const e = start('books_' + v, 256), r = rnd(v * 977); let n = 0;
    [1.28, 13.28, 25.28, 37.28].forEach((y, row) => {
      for (const [from, to] of row === 2 ? [[-7, -2], [2, 7]] : [[-7, 7]]) for (let x = from; to - x >= 1;) {        // на третьей полке оставлено место для тома
        const w = Math.min(to - x, [1.5, 2, 2, 2.5, 3][Math.floor(r() * 5)]); if (r() < 0.06) { x += w; continue; }
        const h = 7 + Math.floor(r() * 6) / 2, d = 5 + Math.floor(r() * 3) / 2, name = 'b' + n++; e.addCube({ name, bone: 'body', from: [x, y, -d], size: [w, h, d], color: COVER[Math.floor(r() * COVER.length)], uvScale: 2 }); e.noise(4, { cube: name });
        if (r() < 0.75) for (const q of [2, h * 2 - 3]) e.fillFace(name, 'north', GOLD, { x: 0, y: q, w: w * 2, h: 1 }); if (w >= 2 && r() < 0.7) e.fillFace(name, 'north', '#cdbf9c', { x: 1, y: 4, w: w * 2 - 2, h: 3 });
        e.fillFace(name, 'up', '#e3d8bb', { x: 1, y: 0, w: Math.max(1, w * 2 - 2), h: d * 2 - 1, noise: 4 }); x += w;
      }
    }); save(e, 'Книги на полках ' + v);
  }
  const band = ['cccccc', 'gggggg', 'cccccc', 'cwwwwc', 'cwkkwc', 'cwwwwc', 'cwkwwc', 'cwwwwc', 'cccccc', 'cccccc', 'ccggcc', 'ccggcc', 'cccccc', 'cccccc', 'cccccc', 'cccccc', 'gggggg', 'cccccc'];
  const star = ['hhhhhh', 'gggggg', 'kkkkkk', 'gggggg', 'gkggkg', 'gkggkg', 'ggkkgg', 'gkkkkg', 'gkggkg', 'gggggg', 'kkkkkk', 'gggggg', 'gwwwwg', 'gwkkwg', 'gwwwwg', 'gggggg', 'gggggg', 'hhhhhh'];
  const loose = ['wwswws', 'wswwsw', 'wwswww', 'kkkkkk', 'wwswsw', 'wswwww', 'wwwsws', 'swwsww', 'wwswww', 'wswwsw', 'wwswws', 'wwwsww', 'swswww', 'kkkkkk', 'wwswsw', 'wswwww', 'wwswsw', 'swwsws'];
  for (const [name, title, cover, art] of [['tome_1', 'Том бордовый', '#8a2c3a', band], ['tome_2', 'Том синий', '#2d4f86', band], ['tome_3', 'Том зелёный', '#37704a', band], ['tome_4', 'Том охристый', '#b07f2c', band], ['tome_5', 'Том чёрный', '#34373f', band], ['tome_egg', 'Том с золотым корешком', '#b8892f', star], ['tome_draft', 'Рукопись без обложки', '#e6dcc1', loose]]) {
    const e = start(name, 64); e.addCube({ name: 'book', bone: 'body', from: [-1.5, 0, -7.5], size: [3, 9, 7.5], color: cover, uvScale: 2 }); e.noise(4, { cube: 'book' });
    e.drawFace('book', 'north', art, { c: cover, g: GOLD, w: '#efe6cf', s: '#bfb08a', k: '#2a221a', h: '#ffe28a' }); e.fillFace('book', 'up', '#e3d8bb', { x: 1, y: 0, w: 4, h: 14, noise: 4 }); save(e, title);
  }
}
