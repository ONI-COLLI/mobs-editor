// Лич Бездны (abyss_lich) по референсу пользователя, вторая версия — по замерам картинки:
// палитра снята с каждой части (k-средних по пикселям), расположение и пропорции — по увеличенным фрагментам.
// Голова-маска из досок с короной, глаза-щели под серым козырьком; почти чёрная мантия, костяная грудь с ромбом-камнем,
// верёвка через пояс; ноги в мантии с завитками, серо-зелёные обмотки, светлые сапоги; моб парит над рваным тёмным
// пятном с квадратной руной. Посох: чёрное древко с резьбой, короб со светящимся окном, чёрная рукоять, рамка и крюк.
// Призраки: ладонь у левого плеча, пламя-ладонь у посоха, призрак с поднятой ручкой. Плотность текстуры 2.
// Запуск: node tools/agent.mjs "library/Мобы/Лич.mob.json" --new zombie --run styles/examples/abyss_lich.mjs
const U = 2, Y0 = 2;   // плотность текстуры; моб висит на 2 единицы над пятном
const C = {
  T: '#8b7658', t: '#6e5e49', u: '#5f513f', w: '#4c4133', L: '#a08a68',            // дерево и кость
  G: '#5a5a50', g: '#46453c', k: '#31322e',                                         // серый камень
  B: '#131a1d', b: '#0a0c10', K: '#19181a', m: '#1f2023', M: '#2e3534',              // чёрная мантия
  v: '#2e5a66', V: '#335057',                                                         // бирюзовые лоскуты
  r: '#3c8e9d', e: '#41b8e0', c: '#71eef4', W: '#c8fbff',                             // свечение
  s: '#5d6b68', S: '#6f7d7a', q: '#4a5856',                                           // обмотки
};
const GHOST = ['#194257d0', '#266684d8', '#2b7998e0', '#3797bfe6', '#39afdcea', '#45c4eaee', '#61f8fcf2'];   // снизу вверх
const SMOKE = ['#0f202c', '#132632', '#162b36', '#192f3a', '#334f58'];
const SIGIL = ['#131013', '#171417', '#1a181b', '#1f1c1d', '#2a2220'], RUNE = ['#25272d', '#2f323a'];

const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const pick = (list, x, y, s = 0) => list[Math.floor(hash(x, y, s) * list.length)];
const art = (rows) => (x, y) => C[rows[y]?.[x]];

// голова спереди 16×16: доски, щель, козырёк, глаза, рот, челюсть (лево картинки — правая сторона моба)
const FACE = [
  'TtGTtTkkkkTtTGtT', 'TtGTtTkkkkTtTGtT', 'tTGtTtkBBktTtGTt', 'tTgtTukBBkuTtgTt', 'TtgTtukBBkutTgtT', 'TugTtTkBBkTtTguT', 'uTgtTtkkkktTtgTu',
  'GGGGGGGGGGGGGGGG', 'gBBBBBBggBBBBBBg', 'gBecWceBBecWceBg', 'gBreeerBBreeerBg', 'gkkkkkkkkkkkkkkg',
  'tkkBBBBBBBBBBkkt', 'TtukkkkkkkkkkutT', 'TtTuTtuTTutTuTtT', 'uTtwTtwTTwtTwtTu',
];
// ромб-камень на груди 7×9
const GEM = ['...r...', '..rer..', '.recer.', 'recWcer', 'rcWWWcr', 'recWcer', '.recer.', '..rer..', '...r...'];
// резной завиток на посохе (плоскость 6×10)
const LEGCURL = ['........', '.TTT....', 'T...T...', 'T.TT.T..', '.T..T.T.', '....T..T', '..TT...T', '.T....T.', 'T...TT..', 'T..T....', '.TT.....', '........'];
const CURL = ['..TTT.', '.T...T', 'T..TT.', 'T.T...', '.T.TTT', '..T..T', '.TT..T', 'T...T.', 'T..T..', '.TT...'];

export default (editor) => editor.batch(() => {
  editor.newModel({ texture: [256, 256], name: 'abyss_lich' });
  const cube = (n) => { let r = null; (function w(l) { l.forEach((b) => { const c = b.cubes.find((x) => x.name === n); if (c) r = c; w(b.bones); }); })(editor.info().bones); return r; };
  const paint = (name, fn) => { const k = cube(name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = fn(face, x, y, f); if (v !== undefined) editor.setPixel(f.x + x, f.y + y, v); } };
  const add = (bone, name, from, size, fn, rot, origin) => { editor.addCube({ name, bone, from: [from[0], from[1] + Y0, from[2]], size, uvScale: U, ...(rot ? { rotation: rot, origin: [origin[0], origin[1] + Y0, origin[2]] } : {}) }); if (fn) paint(name, fn); };
  const bone = (name, parent, o) => editor.addBone({ name, ...(parent ? { parent } : {}), origin: [o[0], o[1] + Y0, o[2]] });
  const sh = (face) => (face === 'up' ? 1 : face === 'down' ? -2 : face === 'east' || face === 'west' ? -1 : 0);
  const ramp = (list, i) => list[Math.max(0, Math.min(list.length - 1, i))];
  const planks = (face, x, y, f, s = 0) => { const col = (x >> 1) + s, v = hash(col, f.x, 3); return v < 0.18 ? C.G : v < 0.3 ? C.g : ramp([C.w, C.u, C.t, C.T, C.L], 2 + (v < 0.6 ? 0 : 1) + sh(face) + (hash(x, y >> 2, 5) < 0.1 ? -1 : 0)); };
  const robe = (face, x, y, f) => ramp([C.b, C.B, C.K, C.m, C.M], 2 + sh(face) + (hash(x >> 1, y >> 1, f.x) < 0.25 ? 1 : hash(x >> 1, y >> 1, f.y) < 0.2 ? -1 : 0));
  const ghost = (face, x, y, f) => { const t = 1 - y / f.h; let i = Math.round(1 + t * 5) + (face === 'up' ? 1 : 0) - (face === 'east' || face === 'west' ? 1 : 0); if (hash(x, y, f.x) < 0.12) i++; return GHOST[Math.max(0, Math.min(6, i))]; };

  /* ----- кости ----- */
  bone('root', null, [0, 0, 0]);
  bone('body', 'root', [0, 12, 0]);
  bone('hi_head', 'body', [0, 24, 0]);
  bone('crown', 'hi_head', [0, 32, 0]);
  bone('smoke', 'hi_head', [0, 30, 3]);
  bone('right_arm', 'body', [6, 22, 0]);
  bone('staff', 'right_arm', [8.5, 12, -2]);
  bone('left_arm', 'body', [-6, 22, 0]);
  bone('spirit_hand', 'left_arm', [-11, 14, -2]);
  bone('mantle', 'body', [0, 24, 2.4]);
  bone('right_leg', 'root', [2, 12, 0]);
  bone('left_leg', 'root', [-2, 12, 0]);
  bone('wisp_right', 'root', [13, 10, -2]);
  bone('wisp_left', 'root', [-17, 5, -2]);
  editor.addBone({ name: 'sigil', parent: 'root', origin: [0, 0, 0] });

  /* ----- голова-маска ----- */
  add('hi_head', 'head', [-4, 24, -4], [8, 8, 8], (face, x, y, f) => {
    if (face === 'north') return art(FACE)(x, y);
    if (face === 'up') return Math.abs(x - 7.5) < 2 ? C.k : planks(face, x, y, f);
    if (y === 7) return C.G; if (y === 8 || y === 9 || y === 10) return (face === 'east' || face === 'west') && x > 9 && x < 13 && y > 8 ? C.b : C.g;   // козырёк и тёмная впадина сбоку
    if (y === 11) return C.k;
    if (face === 'south' && Math.abs(x - 7.5) < 2 && y < 7) return C.k;
    return planks(face, x, y, f);
  });
  // корона: вертикальные планки разной высоты, по центру — высокая тёмная
  const slat = (dark) => (face, x, y, f) => (dark ? ramp([C.B, C.k, C.g], 1 + sh(face) + (y < 2 ? 1 : 0)) : y < 2 ? (face === 'up' ? C.L : C.T) : planks(face, x, y, f, 7));
  for (const [n, x, z, w, hgt, dark] of [['slat_c', -1, -4.2, 2, 7, true], ['slat_r1', 1.2, -4.2, 1.2, 5, false], ['slat_r2', 2.7, -4.2, 1.3, 3.5, false], ['slat_l1', -2.4, -4.2, 1.2, 5, false], ['slat_l2', -4, -4.2, 1.3, 3.5, false],
    ['slat_e', 3.2, -1, 1, 4, false], ['slat_w', -4.2, -1, 1, 4.5, false], ['slat_b1', 0.5, 3.2, 1.5, 5.5, true], ['slat_b2', -2.2, 3.2, 1.4, 4, false], ['slat_b3', 2.3, 3.2, 1.4, 3, false]])
    add('crown', n, [x, 31.4, z], [w, hgt, 1], slat(dark));
  // дым: высокие тёмно-синие языки, загибаются к левой стороне моба
  const TONGUE = [{ x: 9, w: 11, top: 0.0, lean: 9 }, { x: 4, w: 8, top: 0.3, lean: 6 }, { x: 15, w: 9, top: 0.18, lean: 6 }];
  add('smoke', 'smoke', [-12, 28, 4.3], [22, 26, 0], (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return null;
    const xx = face === 'south' ? x : f.w - 1 - x, t = 1 - y / f.h;
    for (const g of TONGUE) {
      if (t > 1 - g.top) continue;
      const cx = g.x * U + g.lean * U * t * t + 2.5 * Math.sin(y * 0.18 + g.x), half = (g.w * U / 2) * (1 - t * t * 0.85) * (0.7 + 0.3 * Math.sin(y * 0.45 + g.x * 2)), d = Math.abs(xx - cx);
      if (d <= half && hash(xx >> 1, y >> 2, g.x) < 0.07 && d > half * 0.5) continue;   // рваные просветы у края
      if (d <= half) return d > half - 1.5 ? SMOKE[4] : d > half - 3 ? SMOKE[3] : pick(SMOKE.slice(0, 3), x >> 1, y >> 1, g.x);
    }
    return null;
  });

  /* ----- тело: лоскуты у ворота, костяная грудь с ромбом, верёвка, чёрная мантия ----- */
  add('body', 'body', [-4, 12, -2], [8, 12, 4], (face, x, y, f) => {
    if (face === 'north') {
      if (y < 3) return hash(x >> 1, y, 1) < 0.5 ? (hash(x, y, 2) < 0.5 ? C.v : C.V) : C.b;                    // лоскуты у ворота
      const gx = x - 2, gy = y - 3, ch = GEM[gy]?.[gx];
      if (ch && ch !== '.') return C[ch];
      if (y < 12) return hash(x >> 1, y >> 1, 9) < 0.22 ? (hash(x, y, 4) < 0.5 ? C.G : C.g) : planks(face, x, y, f, 3);
      if (Math.abs(y - (12 + x * 0.2)) < 1.1) return y % 2 ? C.T : C.L;                                     // верёвка наискосок
      return robe(face, x, y, f);
    }
    if (face === 'up') return hash(x >> 1, y >> 1, 3) < 0.5 ? C.v : C.b;
    if (y < 11 && face !== 'south') return planks(face, x, y, f, 5);
    return robe(face, x, y, f);
  });
  add('body', 'gem_glow', [-2.6, 15.5, -2.35], [1.4, 2, 0.4], (face, x, y) => (face === 'north' ? (y === 1 ? C.W : C.c) : C.e));
  add('mantle', 'mantle_cloth', [-4.8, 4, 2.4], [9.6, 20, 0.5], (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return C.b;
    const cut = [3, 7, 2, 5, 8, 3, 6, 2, 7, 4][(x >> 1) % 10]; if (y >= f.h - cut) return null;
    return (x >> 1) % 5 === 0 ? C.b : y < 6 && hash(x >> 1, y, 6) < 0.3 ? C.V : robe(face, x, y, f);
  });
  add('body', 'skirt_r', [2.2, 3, -2.3], [2.4, 9, 0], (face, x, y, f) => (face === 'north' || face === 'south' ? (y >= f.h - 3 && (x >> 1) % 2 ? null : robe(face, x, y, f)) : null));
  add('body', 'skirt_l', [-4.6, 3, -2.3], [2.4, 9, 0], (face, x, y, f) => (face === 'north' || face === 'south' ? (y >= f.h - 3 && (x >> 1) % 2 === 0 ? null : robe(face, x, y, f)) : null));

  /* ----- руки: правая держит посох (дерево и обмотки), левая — тёмный рукав под призрачной ладонью ----- */
  add('right_arm', 'right_arm', [4, 12, -2], [4, 12, 4], (face, x, y, f) => {
    if (y >= 20) return planks(face, x, y, f, 1);
    if (y === 9 || y === 15) return C.k;
    if (y >= 16) return ramp([C.u, C.t, C.T], 1 + sh(face) + (hash(x, y, 7) < 0.2 ? 1 : 0));
    return y < 5 ? planks(face, x, y, f, 2) : robe(face, x, y, f);
  });
  add('left_arm', 'left_arm', [-8, 12, -2], [4, 12, 4], (face, x, y, f) => (y >= 21 ? planks(face, x, y, f, 4) : robe(face, x, y, f)));
  add('right_arm', 'shoulder_r', [3.8, 21.6, -2.4], [4.4, 2.6, 4.8], (face, x, y, f) => (y === 0 ? C.L : planks(face, x, y, f, 8)));
  add('left_arm', 'shoulder_l', [-9.2, 20.6, -2.8], [5.6, 4, 5.6], (face, x, y, f) => (y === 0 ? C.g : y === f.h - 1 ? C.u : ramp([C.b, C.B, C.k, C.M], 2 + sh(face) + (hash(x >> 1, y >> 1, 8) < 0.25 ? 1 : 0))));

  /* ----- посох снизу вверх: древко с резьбой, короб с окном, воротник, чёрная рукоять, рамка, крюк ----- */
  const shaft = (face, x, y, f) => ramp([C.b, C.B, C.m, C.M], 1 + sh(face) + (hash(x >> 1, y >> 1, 12) < 0.25 ? 1 : 0));
  add('staff', 'staff_pole', [7.75, -Y0 + 0.2, -2.75], [1.5, 34, 1.5], shaft);
  for (const [n, x, flip] of [['carve_r', 9.3, false], ['carve_l', 2.2, true]]) add('staff', n, [x, 0, -2], [6, 10, 0], (face, xx, y) => {
    if (face !== 'north' && face !== 'south') return null;
    const ch = CURL[Math.floor(y / U)]?.[flip !== (face === 'south') ? 5 - Math.floor(xx / U) : Math.floor(xx / U)];
    return ch === 'T' ? (y % 4 < 2 ? C.T : C.t) : null;
  });
  add('staff', 'staff_box', [6.6, 10, -3.9], [3.8, 5.4, 3.8], (face, x, y, f) => {
    if ((face === 'north' || face === 'south') && x >= 2 && x <= 5 && y >= 3 && y <= 6) return (x === 3 || x === 4) && (y === 4 || y === 5) ? C.W : C.c;
    if ((face === 'north' || face === 'south') && x >= 1 && x <= 6 && y >= 2 && y <= 7) return C.r;
    return x === 0 || y === 0 ? C.L : planks(face, x, y, f, 11);
  });
  add('staff', 'staff_collar', [6.1, 15.4, -4.4], [4.8, 1, 4.8], (face, x, y) => (face === 'up' ? C.L : y === 0 ? C.T : C.u));
  add('staff', 'staff_grip', [6.9, 18.5, -3.6], [3.2, 8, 3.2], (face, x, y, f) => ramp([C.b, C.B, C.k, C.M], 1 + sh(face) + (hash(x >> 1, y >> 1, 14) < 0.3 ? 1 : 0)));
  for (const [n, from, size] of [['frame_t', [6.4, 33, -3], [4.2, 1, 1]], ['frame_b', [6.4, 29.2, -3], [4.2, 1, 1]], ['frame_l', [6.4, 30.2, -3], [1, 2.8, 1]], ['frame_r', [9.6, 30.2, -3], [1, 2.8, 1]]])
    add('staff', n, from, size, (face, x, y, f) => (face === 'up' ? C.L : y === 0 ? C.T : planks(face, x, y, f, 13)));
  add('staff', 'staff_hook', [10.2, 33.2, -2.9], [9, 0.9, 0.9], (face) => (face === 'up' ? C.M : C.b), [0, 0, 22.5], [10.2, 33.6, -2.5]);
  add('staff', 'staff_hook_tip', [17.6, 34.4, -2.9], [0.9, 2.4, 0.9], () => C.b, [0, 0, 22.5], [18, 36.8, -2.5]);

  /* ----- призрачная ладонь у левого плеча: ладонь к нам, пальцы вверх ----- */
  add('spirit_hand', 'spirit_palm', [-15, 11, -3.4], [6.5, 6, 3], ghost);
  for (const [i, x, h] of [[1, -15, 4.5], [2, -13.4, 5.5], [3, -11.8, 5.2], [4, -10.2, 4.2]]) add('spirit_hand', `spirit_finger_${i}`, [x, 17, -2.8], [1.4, h, 1.8], ghost);
  add('spirit_hand', 'spirit_thumb', [-8.8, 12.5, -2.8], [3, 1.6, 1.8], ghost, [0, 0, -22.5], [-8.6, 13, -2]);
  add('spirit_hand', 'spirit_tail', [-14.2, 7, -2.8], [5, 4, 2], (face, x, y, f) => (hash(x >> 1, y >> 1, 3) < 0.35 ? null : GHOST[Math.max(0, 2 - (y >> 2))]));

  /* ----- пламя-ладонь у посоха (правая сторона моба) ----- */
  add('wisp_right', 'wisp_r_palm', [11.5, 9, -3.5], [4.5, 4.5, 3], ghost);
  for (const [i, dx, h, rz] of [[1, 0, 3.5, 22.5], [2, 1.2, 4.5, 0], [3, 2.4, 4, 0], [4, 3.5, 3, -22.5]]) add('wisp_right', `wisp_r_f${i}`, [11.5 + dx, 13.5, -3], [1.1, h, 1.6], ghost, rz ? [0, 0, rz] : null, [12 + dx, 13.5, -2.2]);
  add('wisp_right', 'wisp_r_tail', [12, 4, -3], [3, 5, 2], (face, x, y, f) => (hash(x >> 1, y >> 1, 5) < 0.3 + y / f.h * 0.4 ? null : GHOST[Math.max(0, 3 - (y >> 2))]));

  /* ----- призрак с поднятой ручкой (левая сторона моба, внизу) ----- */
  add('wisp_left', 'wisp_l_body', [-20, 2, -4], [5.5, 7.5, 3.5], ghost);
  add('wisp_left', 'wisp_l_head', [-19.4, 9.5, -3.6], [4, 2.5, 2.8], ghost);
  add('wisp_left', 'wisp_l_tip', [-17.6, 11.6, -3.2], [1.8, 1.6, 1.8], ghost);
  add('wisp_left', 'wisp_l_arm', [-14.8, 7, -3.4], [1.6, 4.2, 1.8], ghost, [0, 0, -45], [-14.5, 7, -2.5]);
  add('wisp_left', 'wisp_l_tail', [-19.4, -1.6, -3.4], [4.2, 3.6, 2.4], (face, x, y, f) => (hash(x >> 1, y >> 1, 7) < 0.25 + y / f.h * 0.45 ? null : GHOST[Math.max(0, 2 - (y >> 2))]));

  /* ----- ноги: мантия с завитками, серо-зелёные обмотки, светлые сапоги ----- */
  const leg = (face, x, y, f) => {
    if (y >= 17) return y === 17 ? C.L : y === 23 ? C.u : ramp([C.u, C.t, C.T], 1 + sh(face) + (hash(x, y, 15) < 0.15 ? 1 : 0));   // сапог
    if (y >= 12) return ramp([C.q, C.s, C.S], 1 + sh(face) + ((x + y) % 5 === 0 ? 1 : 0));                                           // обмотки
    const ch = face === 'south' ? null : LEGCURL[y]?.[face === 'west' ? 7 - x : x];   // резная линия на бедре
    return ch === 'T' ? (y < 6 ? C.T : C.t) : robe(face, x, y, f);
  };
  add('right_leg', 'right_leg', [0, 0, -2], [4, 12, 4], leg);
  add('left_leg', 'left_leg', [-4, 0, -2], [4, 12, 4], leg);

  /* ----- рваное тёмное пятно с квадратной руной ----- */
  editor.addCube({ name: 'sigil', bone: 'sigil', from: [-12, 0.05, -12], size: [24, 0, 24], uvScale: U });
  paint('sigil', (face, x, y, f) => {
    const cx = (x + 0.5) / U - 12, cy = (y + 0.5) / U - 12, d = Math.max(Math.abs(cx), Math.abs(cy)), r = Math.hypot(cx, cy);
    if (r > 9 + 3 * hash(x >> 2, y >> 2, 31) || (r > 7.5 && hash(x >> 1, y >> 1, 33) < 0.2)) return null;   // рваный край
    if (Math.abs(d - 2) < 0.35 || Math.abs(d - 4.5) < 0.35 || (Math.abs(d - 7) < 0.35 && Math.abs(cx) < 6.6)) return RUNE[hash(x >> 1, y >> 1, 34) < 0.3 ? 1 : 0];
    return pick(SIGIL, x >> 1, y >> 1, 35);
  });
  return editor.info().warnings;
});
