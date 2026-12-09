// Лич Бездны — свой облик, чтобы не повторять референс один в один.
// 1) Палитра: бежевое дерево маски, короны, брони и наручей → ржаво-багровый металл той же светлоты (пиксели на местах,
//    меняются только цвета; разрешение и узоры те же). Чёрная мантия, бирюзовое свечение и души не меняются.
// 2) Меч новой формы: клинок 3 px из тёмной стали со светящимся долом (руны группами), зубцы по обуху,
//    скошенное остриё; гарда — перекладина с опущенными «рогами» и камнем-глазом; рукоять с багровой обмоткой;
//    навершие — ромб со светящимся ядром. Кольцо с шипом и бежевый меандр убраны. Кость sword и её пивот не трогаем.
// 3) Другой силуэт головы и плеч: вместо рваного верха из досок и короны-планок — глубокий капюшон с багровой
//    окантовкой и рога, расходящиеся в стороны и вверх со светящимися кончиками; маска перерисована (угловатые
//    брови, прорези глаз, рот-щель, без зубцов сверху); коса заменена коротким рваным хвостом капюшона;
//    наплечники симметричные, с шипами. Мантия и лоскуты — в сливово-фиолетовой гамме вместо чёрно-бирюзовой.
//    Кости не меняются: рога — в кости crown (у неё нет ключей), хвост — плоскость в кости plume.
// Запуск поверх готового лича (после abyss_lich.mjs и abyss_lich_souls.mjs):
//   node tools/agent.mjs "library/Мобы/Лич.mob.json" --role textures --run styles/examples/abyss_lich_restyle.mjs
// Повторный запуск безопасен: цвета уже заменены, кубы меча пересоздаются.
const RECOLOR = {
  '#a08a68': '#a8644c', '#8b7658': '#8e4f3c', '#74624c': '#7a4434', '#6e5e49': '#723f31',
  '#635240': '#63362b', '#5f513f': '#5e3329', '#4c4133': '#482822',
  // мантия: чёрная → сливовая; бирюзовые лоскуты → багровые; серый камень и обмотки — тёплый пепел
  '#0a0c10': '#0d0910', '#131a1d': '#1a1220', '#19181a': '#21172a', '#1f2023': '#2a1e33', '#2e3534': '#3b2a45',
  '#2e5a66': '#5e2a30', '#335057': '#4f2630',
  '#5a5a50': '#5c5058', '#46453c': '#473c45', '#31322e': '#322a31', '#4c4e43': '#4e434c', '#424841': '#43383f', '#2c3630': '#2e262c',
  '#5d6b68': '#6b6260', '#6f7d7a': '#7d7370', '#4a5856': '#57504f',
};
const PLUM = ['#0d0910', '#1a1220', '#21172a', '#2a1e33', '#3b2a45'];                                  // ткань капюшона
const HORN = ['#1f1014', '#2e171b', '#43211f', '#5e3329', '#7a4434'];
const M = { L: '#a8644c', T: '#8e4f3c', t: '#723f31', u: '#5e3329', w: '#482822' };               // багровый металл
const OBS = ['#151a1e', '#2e373e', '#46525a', '#5d6b74', '#7d8d96'];                                // тёмная сталь клинка
const GLOW = { c: '#71eef4', e: '#41b8e0', W: '#c8fbff', r: '#3c8e9d' };
const WRAP = ['#1a1517', '#2a2224'];

const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export default (editor) => editor.batch(() => {
  /* ----- палитра: один проход по текстуре, без цепочек замен ----- */
  const [TW, TH] = editor.info().texture;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const p = editor.getPixel(x, y);                       // '#rrggbb' у непрозрачных, '#rrggbbaa' у полупрозрачных
    if (!p || p.length !== 7) continue;
    const to = RECOLOR[p.toLowerCase()];
    if (to) editor.setPixel(x, y, to);
  }

  /* ----- меч ----- */
  const cubeOf = (n) => { let r = null; (function w(l) { l.forEach((b) => { r = b.cubes.find((c) => c.name === n) || r; w(b.bones); }); })(editor.info().bones); return r; };
  const sword = (function find(l) { for (const b of l) { if (b.name === 'sword') return b; const r = find(b.bones); if (r) return r; } return null; })(editor.info().bones);
  for (const c of sword.cubes) editor.removeCube(c.name);
  const paint = (name, fn) => { const k = cubeOf(name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) editor.setPixel(f.x + x, f.y + y, fn(face, x, y, f)); };
  const add = (name, from, size, fn, extra = {}) => { editor.addCube({ name, bone: 'sword', from, size, ...extra }); paint(name, fn); };
  const flat = (face) => face === 'north' || face === 'south';
  const sideTone = (face) => (face === 'up' ? 1 : face === 'down' ? -1 : face === 'east' || face === 'west' ? -1 : 0);
  const metal = (face, x, y) => [M.w, M.u, M.t, M.T, M.L][Math.max(0, Math.min(4, 3 + sideTone(face) - (hash(x, y, 5) < 0.25 ? 1 : 0)))];

  // клинок: края светлее, посередине дол — тёмная канавка, в ней руны светятся через пиксель (узор неровный)
  const RUNE = [0, 1, 2, 0, 0, 0, 1, 0, 1, 0, 0, 0, 2, 1, 0, 0, 0, 1, 0];   // 0 — тёмный дол, 1 — бирюза, 2 — яркая; группы с разрывами
  add('blade', [8, 4, -3], [3, 19, 1], (face, x, y, f) => {
    if (!flat(face)) return face === 'up' || face === 'down' ? OBS[2] : OBS[3];
    if (x === 1) { const r = RUNE[(f.h - 1 - y) % RUNE.length]; return r === 2 ? GLOW.W : r === 1 ? GLOW.c : OBS[0]; }
    const edge = (face === 'north') === (x === 0);               // у north слева +X — обух с зубцами, тот край темнее
    return edge ? OBS[2] : OBS[4];
  });
  // зубцы по обуху (+X): три выступа 1×1 с шагом 4
  for (const [i, y] of [[1, 9], [2, 13], [3, 17]]) add('blade_tooth' + i, [11, y, -3], [1, 1, 1], (face) => (face === 'up' ? OBS[4] : OBS[3]));
  // скошенное остриё: сужается к −X (лезвие), обух уходит наискосок
  add('blade_tip2', [8, 2, -3], [2, 2, 1], (face, x) => (flat(face) ? (x === (face === 'north' ? 1 : 0) ? OBS[4] : OBS[2]) : OBS[3]));
  add('blade_tip1', [8, 0, -3], [1, 2, 1], () => OBS[4]);

  // гарда: перекладина 9 px, концы — «рога» вниз; над ней обойма с камнем-глазом
  add('guard_bar', [5, 23, -3.5], [9, 1, 2], (face, x, y) => (face === 'up' ? M.L : face === 'down' ? M.w : x === 0 || x === 8 ? M.u : metal(face, x, y)));
  add('guard_horn_r', [13, 20, -3.5], [1, 3, 2], (face, x, y, f) => (y === f.h - 1 && face !== 'up' ? M.L : metal(face, x, y)));
  add('guard_horn_l', [5, 20, -3.5], [1, 3, 2], (face, x, y, f) => (y === f.h - 1 && face !== 'up' ? M.L : metal(face, x, y)));
  add('guard_collar', [7.5, 24, -3], [4, 1, 1], (face, x, y) => metal(face, x, y));
  add('guard_eye', [8.5, 24, -3.5], [2, 2, 2], (face, x, y) => (face === 'north' || face === 'south' ? (x === 0 && y === 0 ? GLOW.W : GLOW.c) : face === 'up' ? GLOW.c : GLOW.e));
  // рукоять: тёмная обмотка с багровыми кольцами через 2
  add('grip', [8.5, 26, -3], [2, 6, 1], (face, x, y) => (y % 3 === 0 ? M.t : WRAP[(x + y) % 2]));
  // навершие: ромб (квадрат под 45°) с бирюзовым ядром
  add('pommel', [8, 32.5, -3], [3, 3, 1], (face, x, y) => (flat(face) && x === 1 && y === 1 ? GLOW.c : face === 'up' || face === 'down' ? M.T : metal(face, x, y)),
    { rotation: [0, 0, 45], origin: [9.5, 34, -2.5] });

  /* ----- голова: капюшон, рога, новая маска ----- */
  const has = (n) => !!cubeOf(n);
  const drop = (pred) => { (function w(l) { l.forEach((b) => { b.cubes.filter((c) => pred(c.name)).forEach((c) => editor.removeCube(c.name)); w(b.bones); }); })(editor.info().bones); };
  drop((n) => /^head_rim\d+$/.test(n) || /^slat_/.test(n) || n === 'mask_right' || n === 'mask_left' || /^hood_/.test(n) || /^horn_/.test(n) || /^pauldron_spike/.test(n));
  const put = (bone, name, from, size, fn, extra = {}) => { editor.addCube({ name, bone, from, size, ...extra }); paint(name, fn); };
  const cloth = (face, x, y, f) => PLUM[Math.max(0, Math.min(4, 2 + sideTone(face) + (hash(x, y, f.x) < 0.2 ? 1 : hash(x, y, f.y) < 0.15 ? -1 : 0)))];
  // капюшон обнимает голову (x −4…4, y 26…33, z −4…4): бока и затылок на 1 px снаружи, верх нависает над лицом;
  // по переднему краю — багровая окантовка
  put('hi_head', 'hood_top', [-5, 33, -5], [10, 2, 10], (face, x, y, f) => (face === 'north' ? (y === f.h - 1 ? M.T : PLUM[3]) : face === 'down' ? PLUM[0] : cloth(face, x, y, f)));
  put('hi_head', 'hood_r', [4, 25, -4], [1, 8, 9], (face, x, y, f) => (face === 'north' ? M.T : face === 'east' && x === f.w - 1 ? M.t : cloth(face, x, y, f)));
  put('hi_head', 'hood_l', [-5, 25, -4], [1, 8, 9], (face, x, y, f) => (face === 'north' ? M.T : face === 'west' && x === 0 ? M.t : cloth(face, x, y, f)));
  put('hi_head', 'hood_back', [-4, 25, 4], [8, 8, 1], cloth);
  put('hi_head', 'hood_crest', [-3, 35, -3], [6, 1, 7], cloth);                        // скруглённая макушка капюшона
  put('hi_head', 'hood_crest2', [-2, 36, -1], [4, 1, 5], (face, x, y, f) => (face === 'up' && x % 2 ? PLUM[4] : cloth(face, x, y, f)));
  // рога: из углов капюшона вверх и назад, загибаются кончиком вниз; кольца-наросты, кончики светятся
  const hornSegs = [[[4, 33, -2], [2, 2, 2]], [[5, 35, -1], [2, 2, 2]], [[5, 37, 1], [2, 2, 2]], [[5, 38, 3], [1, 2, 2]], [[5, 37, 5], [1, 1, 1]]];
  hornSegs.forEach(([from, size], k) => {
    const tip = k === hornSegs.length - 1, fn = (face, x, y) => (tip ? (face === 'up' ? GLOW.W : GLOW.c) : k === 3 && y === 0 ? GLOW.r
      : HORN[Math.max(0, Math.min(4, 2 + k % 2 + sideTone(face) + (hash(x, y, k) < 0.25 ? -1 : 0)))]);
    put('crown', 'horn_r' + k, from, size, fn);
    put('crown', 'horn_l' + k, [-from[0] - size[0], from[1], from[2]], size, fn);
  });
  // маска: плоскость 10×11 (y 26…37). Сверху два ряда пустые (там капюшон), угловатые брови, прорези глаз
  // (за ними светятся глаза головы), скулы, рот-щель и узкий подбородок
  const MASKC = { L: M.T, T: HORN[3], t: HORN[2], w: HORN[1] };   // маска темнее брони: лицо в тени капюшона
  const MASK2 = [
    '..........',
    '..........',
    'TT......TT',
    'TtT....TtT',
    'LTTt..tTTL',
    '.tTTttTTt.',
    '..tTLLTt..',
    'w...ww...w',
    'wTtTwwTtTw',
    '.wTT..TTw.',
    '..wT..Tw..',
  ];
  paint('mask', (face, x, y) => {
    if (face !== 'north' && face !== 'south') return null;
    const ch = MASK2[y]?.[face === 'north' ? x : 9 - x];
    return ch && ch !== '.' ? MASKC[ch] : null;
  });

  /* ----- хвост капюшона вместо косы: та же плоскость в кости plume (x = 0, y 12…43, z −4…24), новый рисунок.
     Контур в единицах: z от переда головы (−4), yy от низа головы (y 26). Свисает с затылка капюшона, рваный внизу ----- */
  const OUT = [[8, 10.5], [11, 10], [12.6, 7], [13, 2], [12.6, -3], [13.4, -7], [12.4, -10.5], [11.6, -8.5], [11, -11.5], [10.2, -8], [10.4, -3], [10.6, 2], [10, 6], [8, 8.5]];
  const inPoly = (z, y, P) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [za, ya] = P[a], [zb, yb] = P[b]; if ((ya > y) !== (yb > y) && z < ((zb - za) * (y - ya)) / (yb - ya) + za) c = !c; } return c; };
  const pb = cubeOf('plume_braid'), BW = pb.size[2], BH = pb.size[1], BTOP = pb.from[1] + BH;
  paint('plume_braid', (face, x, y) => {
    if (face !== 'east' && face !== 'west') return null;
    const z = (face === 'west' ? x : BW - 1 - x) + 0.5, yy = BTOP - y - 0.5 - 26;
    if (!inPoly(z, yy, OUT)) return null;
    const edge = !inPoly(z - 1, yy, OUT) || !inPoly(z + 1, yy, OUT);
    return edge ? (yy > 6 ? M.t : PLUM[1]) : PLUM[(Math.floor(yy + 20) >> 1) % 2 ? 3 : 2];
  });

  /* ----- наплечники: симметричные, на 1 px шире, с двумя шипами каждый ----- */
  editor.setCube('shoulder_r', { from: [4, 23, -3], size: [5, 3, 6], reallocUV: true });
  editor.setCube('shoulder_l', { from: [-9, 23, -3], size: [5, 3, 6], reallocUV: true });
  const plate = (face, x, y, f) => (face === 'up' ? (x % 2 ? M.T : M.L) : face === 'down' ? M.w : y === f.h - 1 ? M.w : y === 0 ? M.L : metal(face, x, y));
  paint('shoulder_r', plate);
  paint('shoulder_l', plate);
  for (const [bone, sx] of [['right_arm', 1], ['left_arm', -1]]) {
    const at = (x, w) => (sx > 0 ? x : -x - w);
    put(bone, 'pauldron_spike_' + (sx > 0 ? 'r' : 'l') + '1', [at(7, 1), 26, -1], [1, 2, 1], (face, x, y) => (y === 0 ? M.L : HORN[3]));
    put(bone, 'pauldron_spike_' + (sx > 0 ? 'r' : 'l') + '2', [at(5, 1), 26, 0], [1, 3, 1], (face, x, y) => (y === 0 ? GLOW.c : HORN[2]));
  }
  return editor.info().warnings;
});
