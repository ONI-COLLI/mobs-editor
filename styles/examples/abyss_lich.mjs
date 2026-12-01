// Лич Бездны (abyss_lich) по референсу пользователя. Плотность как у Minecraft и у референса: 1 пиксель модели =
// 1 пиксель текстуры (рука 4 блока шириной — 4 пикселя). Все размеры целые, узоры нарисованы под крупный пиксель.
// Палитра снята с референса по частям. Голова-маска 8×8 (доски, щель, козырёк, глаза, рот, челюсть) с короной,
// почти чёрная мантия, костяная грудь с ромбом, верёвка; ноги — мантия с завитками, обмотки, сапоги; моб парит над
// рваным пятном с квадратной руной. Посох: древко с резьбой, короб с окном, рукоять, рамка, крюк. Дым за головой.
// Запуск: node tools/agent.mjs "library/Мобы/Лич.mob.json" --new zombie --run styles/examples/abyss_lich.mjs
const Y0 = 2;   // моб висит на 2 единицы над пятном
const C = {
  T: '#8b7658', t: '#6e5e49', u: '#5f513f', w: '#4c4133', L: '#a08a68',            // дерево и кость
  G: '#5a5a50', g: '#46453c', k: '#31322e',                                         // серый камень
  B: '#131a1d', b: '#0a0c10', K: '#19181a', m: '#1f2023', M: '#2e3534',              // чёрная мантия
  v: '#2e5a66', V: '#335057',                                                         // бирюзовые лоскуты
  r: '#3c8e9d', e: '#41b8e0', c: '#71eef4', W: '#c8fbff',                             // свечение
  s: '#5d6b68', S: '#6f7d7a', q: '#4a5856',                                           // обмотки
};
const SMOKE = ['#0f202c', '#132632', '#162b36', '#192f3a', '#334f58'];
const SIGIL = ['#131013', '#171417', '#1a181b', '#1f1c1d', '#2a2220'], RUNE = ['#25272d', '#2f323a'];

const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const pick = (list, x, y, s = 0) => list[Math.floor(hash(x, y, s) * list.length)];
const art = (rows) => (x, y) => C[rows[y]?.[x]];

// маска — отдельная 2D-плоскость перед лицом, вторым слоем; 10×11, шире головы, зубцы сверху и есть корона.
// Цвета клеток сняты с картинки пользователя (крупный план лица). '.' — прозрачно (видна голова или фон)
const MC = { T: '#74624c', t: '#635240', G: '#4c4e43', g: '#424841', k: '#2c3630', B: '#0f1414', c: '#65ebfa', C: '#a8fbf8' };
const MASK = [
  '..G...G...',
  'T.G.T.G.tT',
  'TTGBTkGtTT',
  'TTGBTkGtTT',
  'TtGGTGGttT',
  'ttTGTGGTtT',
  'gggggggggg',
  'g...gg...g',   // прорези для глаз: сами глаза — на голове, слоем ниже
  'kkkkkkkkkk',
  '..BGGGGB..',   // челюсть уже головы — как у головы под маской
  '..BkGGGG..',
];
// бока маски 8×10 (вдоль головы; индекс 7 — передний край): доски, зубцы сверху, бровь, тёмная полоса, челюсть
const MASK_SIDE = [
  '..T..t.T',
  '.tT.Tt.T',
  'TtTGtTtT',
  'tTtgTtTt',
  'TtTgtTtT',
  'gggggggg',
  'tTBBt...',   // ряд глаз: у переднего края прорезь — виден свет глаза на боку головы
  'kkkkkkkk',
];
// грудь спереди 8×7: лоскуты у ворота, доски и заплатки, ромб-камень справа от центра (у моба)
const CHEST = ['vbVbbVbv', 'TgTr.TtG', 'tTrcrTgt', 'TrcWcrTt', 'gTrcrtTg', 'tTGrTtgT', 'TtTgtTtT'];
// резьба на бедре (передняя грань 4×6) и на посохе (плоскость 6×10)
const LEGCURL = ['....', '.TT.', 'T..T', 'T.T.', '.T..', '..TT'];
const CURL = ['..TTT.', '.T...T', 'T..TT.', 'T.T...', '.T.TTT', '..T..T', '.TT..T', 'T...T.', 'T..T..', '.TT...'];

export default (editor) => editor.batch(() => {
  editor.newModel({ texture: [128, 128], name: 'abyss_lich' });
  const cube = (n) => { let r = null; (function w(l) { l.forEach((b) => { const c = b.cubes.find((x) => x.name === n); if (c) r = c; w(b.bones); }); })(editor.info().bones); return r; };
  const paint = (name, fn) => { const k = cube(name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = fn(face, x, y, f); if (v !== undefined) editor.setPixel(f.x + x, f.y + y, v); } };
  const add = (bone, name, from, size, fn, rot, origin) => { editor.addCube({ name, bone, from: [from[0], from[1] + Y0, from[2]], size, ...(rot ? { rotation: rot, origin: [origin[0], origin[1] + Y0, origin[2]] } : {}) }); if (fn) paint(name, fn); };
  const bone = (name, parent, o) => editor.addBone({ name, ...(parent ? { parent } : {}), origin: [o[0], o[1] + Y0, o[2]] });
  const sh = (face) => (face === 'up' ? 1 : face === 'down' ? -2 : face === 'east' || face === 'west' ? -1 : 0);
  const ramp = (list, i) => list[Math.max(0, Math.min(list.length - 1, i))];
  // доски: цвет меняется по столбцам (как на маске), изредка серые
  const planks = (face, x, y, f, s = 0) => { const v = hash(x + s, f.x, 3); return v < 0.18 ? C.G : v < 0.3 ? C.g : ramp([C.w, C.u, C.t, C.T, C.L], 2 + (v < 0.62 ? 0 : 1) + sh(face) + (hash(x, y, f.y + s) < 0.1 ? -1 : 0)); };
  const robe = (face, x, y, f) => ramp([C.b, C.B, C.K, C.m, C.M], 2 + sh(face) + (hash(x, y, f.x) < 0.22 ? 1 : hash(x, y, f.y) < 0.18 ? -1 : 0));

  /* ----- кости ----- */
  bone('root', null, [0, 0, 0]);
  bone('body', 'root', [0, 12, 0]);
  bone('hi_head', 'body', [0, 24, 0]);
  bone('crown', 'hi_head', [0, 32, 0]);
  bone('plume', 'hi_head', [0, 34, 3]);
  bone('right_arm', 'body', [6, 22, 0]);
  bone('sword', 'root', [9.5, 18, -2.5]);   // меч парит сам по себе (магия лича): пивот в центре меча, мир y 20
  bone('left_arm', 'body', [-6, 22, 0]);
  bone('mantle', 'body', [0, 24, 2.5]);
  bone('right_leg', 'root', [2, 12, 0]);
  bone('left_leg', 'root', [-2, 12, 0]);
  editor.addBone({ name: 'sigil', origin: [0, 0, 0] });   // знак на земле: не качается вместе с парящим личем

  /* ----- голова — не ровный куб (по референсу): сверху вниз
     рваный верх из досок разной высоты с провалами → лоб с нависающей бровью → глаза в углублении на 1 px,
     свет заходит на бока → выступающая серая полоса → челюсть уже на 1 px с каждой стороны и утоплена назад ----- */
  const headSide = (face, x, y, f) => (face === 'south' && (x === 3 || x === 4) ? C.k : planks(face, x, y, f));
  add('hi_head', 'head', [-4, 28, -4], [8, 3, 8], (face, x, y, f) => {
    if (face === 'up') return ramp([C.b, C.B, C.k], 1 + (hash(x, y, 5) < 0.3 ? 1 : 0));   // внутри, между досками — темно
    if (face === 'down') return C.b;
    if (face === 'north') return y === 2 ? C.G : ramp([C.b, C.B, C.k], 1 + (hash(x, y, 2) < 0.2 ? 1 : 0));   // нижний ряд — бровь
    return y === 2 ? C.G : headSide(face, x, y, f);
  });
  // ряд глаз: углубление даёт маска перед ним (бровь и полоса маски нависают над прорезью); на боках светится передний пиксель
  add('hi_head', 'head_eyes', [-4, 27, -4], [8, 1, 8], (face, x, y, f) => {
    if (face === 'north') return x === 3 || x === 4 ? C.b : x === 1 || x === 6 ? C.W : C.c;
    if (face === 'east') return x === f.w - 1 ? C.c : x === f.w - 2 ? C.v : x === 1 || x === 2 ? C.b : C.g;   // у east перёд справа
    if (face === 'west') return x === 0 ? C.c : x === 1 ? C.v : x === f.w - 2 || x === f.w - 3 ? C.b : C.g;
    return C.b;
  });
  add('hi_head', 'head_band', [-4, 26, -4], [8, 1, 8], (face, x) => (face === 'up' ? C.G : face === 'north' ? (x % 3 === 1 ? C.g : C.G) : face === 'down' ? C.k : C.g));
  add('hi_head', 'head_jaw', [-3, 24, -3], [6, 2, 7], (face, x, y, f) => (face === 'north' ? ramp([C.B, C.k, C.g], 1 + (hash(x, y, 9) < 0.3 ? 1 : 0)) : face === 'up' || face === 'down' ? C.b : planks(face, x, y, f, 17)));
  // рваный верх: по краю макушки доски 1×1 разной высоты (0 — провал, видно тёмное нутро)
  const RIM = [[2, 1, 0, 3, 2, 0, 1, 2], [1, 2, 0, 2, 1, 3, 0, 2], [2, 0, 1, 2, 0, 2, 1, 1], [1, 3, 2, 0, 1, 2, 0, 3]];   // перёд, право (+X), зад, лево; по 8
  const rim = [];
  for (let i = 0; i < 8; i++) {
    rim.push([-4 + i, -4, RIM[0][7 - i]]);           // перёд: слева направо картинки (+X → −X) — по x от −4
    rim.push([3, -4 + i, RIM[1][i]]);                // правый бок (+X), спереди назад
    rim.push([3 - i, 3, RIM[2][i]]);                 // зад
    rim.push([-4, 3 - i, RIM[3][i]]);                // левый бок (−X), сзади вперёд
  }
  const seen = new Set();
  rim.forEach(([x, z, hgt], k) => {
    const key = x + ',' + z; if (!hgt || seen.has(key)) return; seen.add(key);
    add('hi_head', 'head_rim' + k, [x, 31, z], [1, hgt, 1], (face, xx, y, f) => (face === 'up' ? C.L : face === 'down' ? C.b : y === 0 ? C.T : planks(face, k, y, f, 29)));
  });
  // корона: планки разной высоты, по центру — высокая тёмная (стоят на макушке, она теперь на y 31)
  const slat = (dark) => (face, x, y, f) => (dark ? ramp([C.B, C.k, C.g], 1 + sh(face) + (y === 0 ? 1 : 0)) : y === 0 ? (face === 'up' ? C.L : C.T) : planks(face, x, y, f, 7));
  for (const [n, x, z, w, hgt, dark] of [['slat_c', -1, -2, 2, 6, true],
    ['slat_e', 2, -1, 1, 3, false], ['slat_w', -3, -1, 1, 4, false], ['slat_b1', 0, 2, 2, 5, true], ['slat_b2', -3, 2, 1, 3, false], ['slat_b3', 1, 2, 1, 3, false]])
    add('crown', n, [x, 31, z], [w, hgt + 1, 1], slat(dark));
  // маска вторым слоем: плоскость перед лицом, низ на уровне низа головы, зубцы на 3 ряда выше макушки
  editor.addCube({ name: 'mask', bone: 'hi_head', from: [-5, 24 + Y0, -4.4], size: [10, 11, 0] });
  paint('mask', (face, x, y) => {
    if (face !== 'north' && face !== 'south') return null;
    const ch = MASK[y]?.[face === 'north' ? x : 9 - x];
    return ch && ch !== '.' ? MC[ch] : null;
  });
  // бока маски: плоскости вдоль боков головы, чуть снаружи
  for (const [n, x, outer] of [['mask_right', 4.4, 'east'], ['mask_left', -4.4, 'west']]) {
    editor.addCube({ name: n, bone: 'hi_head', from: [x, 26 + Y0, -4.4], size: [0, 8, 8] });   // до полосы: ниже — узкая челюсть
    paint(n, (face, xx, y) => {
      if (face !== 'east' && face !== 'west') return null;
      const ch = MASK_SIDE[y]?.[face === 'east' ? xx : 7 - xx];               // у east слева зад, у west слева перёд
      return ch && ch !== '.' ? MC[ch] : null;
    });
  }
  // гребень из конского волоса, как у шлемов древних воинов: аркой по макушке спереди назад и длинным хвостом
  // по затылку вниз до середины спины. Тёмно-синий с референса, пряди вдоль: тёмные и светлые волоски.
  const hair = (along) => (face, x, y, f) => { const i = along ? y : x, v = hash(i, 7, 41); return v < 0.18 ? SMOKE[0] : v < 0.32 ? SMOKE[4] : v < 0.5 ? SMOKE[3] : ramp(SMOKE, 1 + (hash(x, y, 42) < 0.2 ? 1 : 0)); };
  // коса по наброску пользователя (вид сбоку): 2D-плоскость вдоль головы. Поднимается с середины макушки, аркой
  // уходит назад и спадает за затылком ниже головы, кончик отогнут назад. Контур — в единицах: z (0 — перед
  // головы −4, назад +), y от низа головы. Пряди идут вдоль изгиба, у внешнего края — светлая кромка.
  const OUTER = [[2.5, 8], [2.8, 14], [6, 16.5], [13, 16.5], [17, 13], [17.6, 5], [17.8, -3], [18.6, -9], [23, -13]];   // толще и длиннее: до середины спины
  const INNER = [[7, 8.7], [9.5, 8.5], [10.3, 5], [11, 0], [13.8, -5], [16.2, -9.5], [23, -13]];   // книзу сужается к кончику
  const POLY = [...OUTER, ...INNER.slice(0, -1).reverse()];
  const inside = (z, y) => { let c = false; for (let a = 0, b = POLY.length - 1; a < POLY.length; b = a++) { const [za, ya] = POLY[a], [zb, yb] = POLY[b]; if ((ya > y) !== (yb > y) && z < ((zb - za) * (y - ya)) / (yb - ya) + za) c = !c; } return c; };
  const segDist = (z, y, [z1, y1], [z2, y2]) => { const dz = z2 - z1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((z - z1) * dz + (y - y1) * dy) / (dz * dz + dy * dy || 1))); return Math.hypot(z - z1 - t * dz, y - y1 - t * dy); };
  const toOuter = (z, y) => Math.min(...OUTER.slice(1).map((q, k) => segDist(z, y, OUTER[k], q)));
  const BZ0 = -4, BY0 = 24 + Y0 - 14, BW = 28, BH = 31;                      // плоскость: z от −4 на 28, y от 14 ниже головы на 31
  editor.addCube({ name: 'plume_braid', bone: 'plume', from: [0, BY0, BZ0], size: [0, BH, BW] });
  paint('plume_braid', (face, x, y) => {
    if (face !== 'east' && face !== 'west') return null;
    const z = (face === 'west' ? x : BW - 1 - x) + 0.5, yy = BH - y - 0.5 - 14;  // у west слева перёд, у east — зад
    if (!inside(z, yy)) return null;
    const d = toOuter(z, yy);
    if (d < 0.8) return SMOKE[4];                                              // светлая кромка по внешнему краю
    const band = Math.floor(d * 1.4);                                          // пряди вдоль изгиба
    return [SMOKE[3], SMOKE[1], SMOKE[2], SMOKE[0], SMOKE[2], SMOKE[1]][band % 6];
  });

  /* ----- тело: грудь, верёвка, мантия ----- */
  add('body', 'body', [-4, 12, -2], [8, 12, 4], (face, x, y, f) => {
    if (face === 'north') {
      if (y < 7) { const ch = CHEST[y][x]; return ch === '.' ? C.e : C[ch]; }
      if (y === 7 || (y === 8 && x >= 4)) return x % 2 ? C.T : C.L;                                     // верёвка наискосок
      return robe(face, x, y, f);
    }
    if (face === 'up') return hash(x, y, 3) < 0.5 ? C.v : C.b;
    if (y === 0) return hash(x, y, 4) < 0.5 ? C.V : C.b;
    if (y < 7 && face !== 'south') return planks(face, x, y, f, 5);
    return robe(face, x, y, f);
  });
  add('mantle', 'mantle_cloth', [-5, 4, 2.5], [10, 20, 0], (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return null;
    const cut = [2, 4, 1, 3, 5, 2, 4, 1, 3, 2][x % 10]; if (y >= f.h - cut) return null;
    return x % 5 === 0 ? C.b : y < 3 && hash(x, y, 6) < 0.3 ? C.V : robe(face, x, y, f);
  });
  add('body', 'skirt_r', [2, 3, -2.2], [2, 9, 0], (face, x, y, f) => (face === 'north' || face === 'south' ? (y === f.h - 1 && x === 1 ? null : robe(face, x, y, f)) : null));
  add('body', 'skirt_l', [-4, 3, -2.2], [2, 9, 0], (face, x, y, f) => (face === 'north' || face === 'south' ? (y === f.h - 1 && x === 0 ? null : robe(face, x, y, f)) : null));

  /* ----- руки: правая держит посох, левая — тёмный рукав ----- */
  add('right_arm', 'right_arm', [4, 12, -2], [4, 12, 4], (face, x, y, f) => {
    if (y >= 11) return robe(face, x, y, f);                              // низ рукава (кисть — кулак на рукояти меча)
    if (y === 3 || y === 8) return C.k;                                    // обмотки
    if (y >= 9) return ramp([C.u, C.t, C.T], 1 + sh(face));               // наруч
    return y < 3 ? planks(face, x, y, f, 2) : robe(face, x, y, f);
  });
  add('left_arm', 'left_arm', [-8, 12, -2], [4, 12, 4], (face, x, y, f) => (y >= 11 ? planks(face, x, y, f, 4) : y === 8 ? C.k : robe(face, x, y, f)));
  add('right_arm', 'shoulder_r', [4, 21, -2.5], [4, 3, 5], (face, x, y, f) => (y === 0 ? C.L : planks(face, x, y, f, 8)));
  add('left_arm', 'shoulder_l', [-9, 20, -3], [5, 4, 6], (face, x, y, f) => (y === 0 ? C.g : y === f.h - 1 ? C.u : ramp([C.b, C.B, C.k, C.M], 2 + sh(face) + (hash(x, y, 8) < 0.25 ? 1 : 0))));

  /* ----- меч, воткнутый в землю — по пикселям референса (сетка = пиксель модели), сверху вниз:
     кольцо 5×5 с шипом влево 7 px (конец вверх), рукоять 2×3, кулак-перчатка 4×4, перекладина 7×1,
     короб 4×4 с камнем 2×2, основание клинка 7×7 с бежевым меандром по бокам, клинок 3×7 и остриё 1×2 ----- */
  const BLADE = ['#2b3236', '#323d42', '#3d4a4f', '#4a585d'], GLOVE = ['#1a1517', '#211b1d', '#2a2224', '#33292b'];
  const W = (bone, name, from, size, fn, rot, origin) => add(bone, name, [from[0], from[1] - Y0, from[2]], size, fn, rot, origin && [origin[0], origin[1] - Y0, origin[2]]);   // y — мировой
  const blade = (face, x, y, f) => (face === 'north' || face === 'south' ? (x === 0 ? BLADE[3] : x === f.w - 1 ? BLADE[1] : BLADE[2]) : face === 'up' || face === 'down' ? BLADE[2] : BLADE[0]);
  // клинок — цельный, 4 пикселя, от острия до короба гарды; остриё сужается 4 → 3 → 2 → 1
  W('sword', 'blade_tip', [9, 0, -3], [1, 2, 1], blade);
  W('sword', 'blade_tip2', [8.5, 2, -3], [2, 2, 1], blade);
  W('sword', 'blade_tip3', [8, 4, -3], [3, 2, 1], blade);
  W('sword', 'blade', [7.5, 6, -3], [4, 17, 1], blade);
  // бежевый узор у основания клинка — 2D-накладка (плоскость) поверх клинка, не короб. Снят с фото по сетке перспективы
  // (вкладка «Пиксели с фото» / work/sword_grid.png, пиксель ≈ 16×17.7 px фото). Лево картинки — правая сторона моба (+X):
  // 2 столбца крючка, затем 5 столбцов узора. 'T' — бежевый, '.' — прозрачно (там виден клинок)
  const RIC = ['kTTTT', 'TTTTT', 'kkkTT', 'kTTTT', 'TTkkT', 'kkkTT', 'kTTT.', 'kTkk.', 'kTTk.']
    .map((r, i) => (i === 4 ? 'TT' : '..') + r.replace(/k/g, '.'));
  W('sword', 'ricasso', [6.5, 14, -3.1], [7, 9, 0], (face, x, y) => {
    const ch = RIC[y]?.[face === 'north' ? x : 6 - x];
    return ch === 'T' ? ((x + y) % 4 === 0 ? C.t : C.T) : null;
  });
  W('sword', 'guard_box', [7, 23, -4], [4, 4, 3], (face, x, y, f) => {
    if (face === 'north' && (x === 1 || x === 2) && (y === 1 || y === 2)) return x === 1 && y === 1 ? C.W : C.c;   // камень 2×2
    return y === 0 ? C.L : planks(face, x, y, f, 11);
  });
  W('sword', 'crossguard', [5.5, 27, -3.5], [7, 1, 2], (face, x) => (face === 'up' ? C.L : x === 0 || x === 6 ? C.u : C.T));
  W('sword', 'grip_wrap', [7, 28, -4], [4, 4, 3], (face, x, y) => ramp(GLOVE, 1 + sh(face) + (hash(x, y, 61) < 0.3 ? 1 : 0)));   // тёмная обмотка рукояти
  W('sword', 'grip', [8, 32, -3], [2, 3, 1], (face, x, y) => (y === 1 ? C.k : C.b));
  for (const [n, from, size] of [['ring_t', [6.5, 39, -3], [5, 1, 1]], ['ring_b', [6.5, 35, -3], [5, 1, 1]], ['ring_l', [6.5, 36, -3], [1, 3, 1]], ['ring_r', [10.5, 36, -3], [1, 3, 1]]])
    W('sword', n, from, size, (face, x, y, f) => (face === 'up' ? C.L : planks(face, x, y, f, 13)));
  W('sword', 'spike', [11.5, 37, -3], [7, 1, 1], (face) => (face === 'up' ? C.M : C.b));
  W('sword', 'spike_tip', [17.5, 38, -3], [1, 2, 1], () => C.b);

  /* ----- ноги: мантия с резьбой, обмотки, сапоги ----- */
  const leg = (face, x, y, f) => {
    if (y >= 9) return y === 9 ? C.L : y === 11 ? C.u : ramp([C.u, C.t, C.T], 1 + sh(face));   // сапог
    if (y >= 6) return ramp([C.q, C.s, C.S], 1 + sh(face) + ((x + y) % 3 === 0 ? 1 : 0));      // обмотки
    const ch = face === 'south' ? null : LEGCURL[y]?.[face === 'west' ? 3 - x : x];
    return ch === 'T' ? (y < 3 ? C.T : C.t) : robe(face, x, y, f);
  };
  add('right_leg', 'right_leg', [0, 0, -2], [4, 12, 4], leg);
  add('left_leg', 'left_leg', [-4, 0, -2], [4, 12, 4], leg);

  /* ----- рваное тёмное пятно с квадратной руной ----- */
  editor.addCube({ name: 'sigil', bone: 'sigil', from: [-12, 0.05, -12], size: [24, 0, 24] });
  paint('sigil', (face, x, y) => {
    const cx = x + 0.5 - 12, cy = y + 0.5 - 12, d = Math.max(Math.abs(cx), Math.abs(cy)), r = Math.hypot(cx, cy);
    if (r > 9 + 3 * hash(x >> 1, y >> 1, 31) || (r > 7.5 && hash(x, y, 33) < 0.2)) return null;   // рваный край
    if (Math.abs(d - 2) < 0.5 || Math.abs(d - 4.5) < 0.5 || (Math.abs(d - 7) < 0.5 && Math.abs(cx) < 6.6)) return RUNE[hash(x, y, 34) < 0.3 ? 1 : 0];
    return pick(SIGIL, x, y, 35);
  });
  return editor.info().warnings;
});
