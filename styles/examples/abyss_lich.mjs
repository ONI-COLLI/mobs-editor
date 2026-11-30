// Лич Бездны (abyss_lich) по референсу пользователя: тело из кости и дерева, корона из шипов, бирюзовые глаза,
// тёмный дым за головой, светящийся камень на груди, верёвочный пояс, обмотки, посох с камнем и крюком,
// огромная призрачная ладонь у левой руки, два призрачных огонька внизу, тёмный круг с рунами под ногами.
// Плотность текстуры 2 (16 пикселей на грань 8 ед.), всё рисуется попиксельно в размер грани.
// Запуск: node tools/agent.mjs "library/Мобы/Лич.mob.json" --run styles/examples/abyss_lich.mjs
const U = 2;
const TAN = ['#4a3726', '#5f4730', '#7a5d3f', '#977652', '#b39268', '#cdb084', '#e0c89c'];   // кость/дерево: тень → блик
const DARK = ['#080c12', '#0e151e', '#151f2b', '#1e2b3a', '#2a3a4d'];                       // тёмная ткань
const WOOD = ['#2e2014', '#432f1c', '#5a3f25', '#735232', '#8c6842'];                       // посох, сапоги
const GLOW = ['#0f5f8a', '#1f8fd0', '#46c4f2', '#8fe6ff', '#dcfbff'];                       // свечение
const GHOST = ['#2d9fd6aa', '#46c4f2c4', '#7fdcffd8', '#c4f4ffe6'];                         // призрак: полупрозрачный
const STONE = ['#11161d', '#171e27', '#1f2833', '#2b3542', '#3a4656'];                       // круг под ногами

const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export default (editor) => editor.batch(() => {
  editor.newModel({ texture: [256, 256], name: 'abyss_lich' });
  const cube = (n) => { let r = null; (function w(l) { l.forEach((b) => { const c = b.cubes.find((x) => x.name === n); if (c) r = c; w(b.bones); }); })(editor.info().bones); return r; };
  const paint = (name, fn) => { const k = cube(name); for (const [face, f] of Object.entries(k.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const v = fn(face, x, y, f); if (v !== undefined) editor.setPixel(f.x + x, f.y + y, v); } };
  const add = (bone, name, from, size, fn, rot, origin) => { editor.addCube({ name, bone, from, size, uvScale: U, ...(rot ? { rotation: rot, origin } : {}) }); if (fn) paint(name, fn); };
  const bone = (name, parent, origin) => editor.addBone({ name, ...(parent ? { parent } : {}), origin });
  const pick = (list, f, x, y, s = 0) => list[Math.floor(hash(f.x + (x >> 1), f.y + (y >> 1), s) * list.length)];
  const shade = (face) => (face === 'up' ? 1 : face === 'down' ? -2 : face === 'east' || face === 'west' ? -1 : 0);
  const tan = (face, x, y, f, base = 3) => { const grain = hash(f.x + x, 7, 3) < 0.18 ? -1 : 0; return TAN[Math.max(0, Math.min(6, base + shade(face) + grain + (hash(f.x + x, f.y + (y >> 1), 5) < 0.12 ? -1 : 0)))]; };
  const dark = (face, x, y, f, base = 2) => DARK[Math.max(0, Math.min(4, base + shade(face) + (hash(f.x + (x >> 1), f.y + (y >> 1), 9) < 0.2 ? 1 : 0)))];

  /* ----- кости ----- */
  bone('root', null, [0, 0, 0]);
  bone('body', 'root', [0, 12, 0]);
  bone('hi_head', 'body', [0, 24, 0]);
  bone('crown', 'hi_head', [0, 32, 0]);
  bone('smoke', 'hi_head', [0, 30, 3]);
  bone('right_arm', 'body', [6, 22, 0]);
  bone('staff', 'right_arm', [6, 11, -3]);
  bone('left_arm', 'body', [-6, 22, 0]);
  bone('spirit_hand', 'left_arm', [-9.5, 11, -1]);
  bone('mantle', 'body', [0, 24, 2.4]);
  bone('right_leg', 'root', [2, 12, 0]);
  bone('left_leg', 'root', [-2, 12, 0]);
  bone('wisp_right', 'root', [12, 5, -2]);
  bone('wisp_left', 'root', [-12, 5, -2]);
  bone('sigil', 'root', [0, 0, 0]);

  /* ----- голова: лицо из светлого дерева, тёмные глазницы, глаза-щели ----- */
  add('hi_head', 'head', [-4, 24, -4], [8, 8, 8], (face, x, y, f) => {
    if (face === 'north') {
      if ((y === 6 || y === 7) && ((x >= 2 && x <= 6) || (x >= 9 && x <= 13))) {                 // глаза
        const inner = (x >= 3 && x <= 5) || (x >= 10 && x <= 12);
        return y === 7 && inner ? GLOW[4] : inner ? GLOW[3] : GLOW[2];
      }
      if ((y === 5 || y === 8) && ((x >= 2 && x <= 6) || (x >= 9 && x <= 13))) return DARK[1];    // глазницы
      if (y <= 1) return TAN[2];
      if (y >= 11 && y <= 12 && x >= 4 && x <= 11) return y === 11 ? DARK[2] : DARK[0];           // рот
      if (y >= 13) return x % 3 === 0 ? TAN[1] : TAN[2];                                          // челюсть
      if (x === 7 || x === 8) return y >= 8 && y <= 10 ? TAN[5] : TAN[4];                          // переносица
      if (y === 3 && (x === 4 || x === 11)) return TAN[1];                                         // трещины на лбу
      return tan(face, x, y, f, 4);
    }
    if (face === 'south' || face === 'east' || face === 'west') return y >= 12 && (face === 'south' || x > 8 === (face === 'west')) ? DARK[2] : tan(face, x, y, f, 3);
    return tan(face, x, y, f, 3);
  });
  // корона: обруч и шипы, боковые отклонены наружу
  add('crown', 'crown_band', [-4.4, 31.2, -4.4], [8.8, 1.4, 8.8], (face, x, y, f) => (y === 0 ? TAN[5] : tan(face, x, y, f, 2)));
  const prong = (face, x, y, f) => (y < 2 ? TAN[1] : y < 4 ? TAN[3] : tan(face, x, y, f, face === 'east' || face === 'west' ? 3 : 4));
  for (const [n, x, z, h, rz] of [['spike_c', -0.6, -4.6, 7, 0], ['spike_fr', 2.2, -4.5, 5, 0], ['spike_fl', -3.4, -4.5, 5, 0], ['spike_r', 3.9, -1, 5.5, -22.5], ['spike_l', -5.1, -1, 5.5, 22.5],
    ['spike_br', 2.4, 3.4, 4, 0], ['spike_bl', -3.6, 3.4, 4, 0], ['spike_b', -0.6, 3.6, 6, 0]]) add('crown', n, [x, 32.4, z], [1.2, h, 1.2], prong, rz ? [0, 0, rz] : null, [x + 0.6, 32.4, z + 0.6]);
  // тёмный дым за головой: столбы разной высоты с рваными краями
  // три языка тёмного пламени: каждый — извилистая полоса, сужается кверху и уходит вбок
  const TONGUES = [{ x: 6, w: 7, top: 0.02, lean: 9 }, { x: 16, w: 8, top: 0.0, lean: 6 }, { x: 25, w: 6, top: 0.25, lean: 4 }];
  add('smoke', 'smoke', [-9, 27, 4.4], [18, 28, 0], (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return null;
    const xx = face === 'north' ? x : f.w - 1 - x, t = 1 - y / f.h;           // t: 0 внизу, 1 вверху
    for (const g of TONGUES) {
      if (t > 1 - g.top) continue;
      const c = g.x + g.lean * t * t + 2 * Math.sin(y * 0.3 + g.x), half = (g.w / 2) * (1 - t * 0.75);
      const d = Math.abs(xx - c);
      if (d <= half) return d > half - 1.2 ? DARK[3] : hash(x >> 1, y >> 1, g.x) < 0.25 ? DARK[2] : pick(DARK.slice(0, 2), f, x, y, 6);
    }
    return null;
  });

  /* ----- тело: костяная грудь, тёмные ремни, камень, пояс из верёвки ----- */
  add('body', 'body', [-4, 12, -2], [8, 12, 4], (face, x, y, f) => {
    if (face === 'north') {
      if (x >= 6 && x <= 9 && y >= 6 && y <= 11) return x === 6 || x === 9 || y === 6 || y === 11 ? DARK[0] : (x === 7 || x === 8) && (y === 8 || y === 9) ? GLOW[4] : GLOW[2]; // камень
      if (Math.abs(x - y * 0.55 - 1) < 1.2 && y < 14) return DARK[1];                               // перевязь через грудь
      if (y >= 15 && y <= 17) return (x + y) % 3 === 0 ? TAN[2] : TAN[4];                            // верёвочный пояс
      if (y > 17) return dark(face, x, y, f, 2);
      if (y < 2) return DARK[2];                                                                     // ворот
      return (y === 4 || y === 8 || y === 12) && (x < 5 || x > 10) ? TAN[1] : tan(face, x, y, f, 4); // рёбра
    }
    if (y >= 15 && y <= 17) return (x + y) % 3 === 0 ? TAN[2] : TAN[4];
    if (face === 'south') return y > 17 ? dark(face, x, y, f, 2) : x > 3 && x < 12 ? dark(face, x, y, f, 1) : tan(face, x, y, f, 3);
    return y > 17 ? dark(face, x, y, f) : tan(face, x, y, f, 3);
  });
  add('body', 'chest_gem', [-1, 15.8, -2.45], [2, 2.4, 0.5], (face, x, y) => (face === 'north' ? (x >= 1 && x <= 2 && y >= 1 && y <= 3 ? GLOW[4] : GLOW[3]) : GLOW[1]));
  add('body', 'tabard', [-2.5, 4, -2.25], [5, 8, 0], (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return null;
    if (y >= f.h - 2 && (x >> 1) % 2 === 0) return null;                                            // рваный край
    return x < 1 || x >= f.w - 1 ? DARK[0] : (y === 3 || y === 9) ? TAN[2] : dark(face, x, y, f, 2);
  });
  add('mantle', 'mantle_cloth', [-4.6, 7, 2.4], [9.2, 17, 0.5], (face, x, y, f) => {
    if (face !== 'north' && face !== 'south') return DARK[1];
    const cut = [3, 6, 2, 5, 7, 3, 5, 2, 6][(x >> 1) % 9]; if (y >= f.h - cut) return null;
    return (x >> 1) % 4 === 0 ? DARK[0] : (x >> 1) % 4 === 1 ? DARK[3] : dark(face, x, y, f, 1);
  });

  /* ----- руки: обмотки, наручи; правая держит посох ----- */
  const arm = (dk) => (face, x, y, f) => {
    if (y >= 20) return tan(face, x, y, f, 2);                                                       // кисть
    if (y === 9 || y === 10 || y === 15 || y === 16) return (x + y) % 3 === 0 ? DARK[0] : DARK[2];  // обмотки
    if (y >= 11 && y < 20) return tan(face, x, y, f, 4);                                             // наруч
    return dk ? dark(face, x, y, f, 2) : tan(face, x, y, f, 3);                                      // рукав
  };
  add('right_arm', 'right_arm', [4, 12, -2], [4, 12, 4], arm(true));
  add('left_arm', 'left_arm', [-8, 12, -2], [4, 12, 4], arm(false));
  add('right_arm', 'shoulder_r', [3.6, 21.5, -2.6], [5, 3, 5.2], (face, x, y, f) => (y === 0 ? TAN[5] : y === f.h - 1 ? TAN[1] : tan(face, x, y, f, 3)));
  add('left_arm', 'shoulder_l', [-8.4, 22, -2.4], [4.8, 2.2, 4.8], (face, x, y, f) => (y === 0 ? DARK[4] : y === f.h - 1 ? TAN[2] : dark(face, x, y, f, 2)));

  // посох: витое древко, навершие-куб с камнем, завитки, тёмный крюк сверху
  const shaft = (face, x, y, f) => ((y + (x >> 1) * 2) % 7 < 2 ? WOOD[1] : pick(WOOD.slice(2), f, x, y, 12));
  add('staff', 'staff_pole', [5.25, 0, -3.75], [1.5, 38, 1.5], shaft);
  add('staff', 'staff_head', [4.25, 34, -4.75], [3.5, 4.5, 3.5], (face, x, y, f) => {
    if ((face === 'north' || face === 'south') && x >= 2 && x <= 4 && y >= 3 && y <= 5) return x === 3 && y === 4 ? GLOW[4] : GLOW[2];
    return x === 0 || x === f.w - 1 || y === 0 || y === f.h - 1 ? WOOD[0] : pick([TAN[2], TAN[3], WOOD[3]], f, x, y, 13);
  });
  add('staff', 'staff_gem', [5.2, 35.4, -4.95], [1.6, 1.6, 0.4], (face) => (face === 'north' ? GLOW[4] : GLOW[2]));
  const SCROLL = ['..aaa.', '.a...a', 'a..aa.', 'a.a...', '.a.a..', '..a...', '..a...', '.aa...'];
  for (const [n, x, flip] of [['staff_scroll_r', 6.8, false], ['staff_scroll_l', 0.2, true]]) add('staff', n, [x, 27, -3], [6, 8, 0], (face, xx, y, f) => {
    if (face !== 'north' && face !== 'south') return null;
    const cx = Math.floor(xx / U), cy = Math.floor(y / U), ch = SCROLL[cy]?.[flip !== (face === 'south') ? 5 - cx : cx];
    return ch === 'a' ? WOOD[2] : null;
  });
  add('staff', 'staff_band', [4.9, 22, -4.1], [2.2, 2.5, 2.2], (face, x, y) => (y === 0 ? TAN[5] : DARK[1]));
  // тёмный крюк: длинная палка от навершия вверх и наружу (к правой стороне моба), на конце загиб вниз
  add('staff', 'staff_hook', [6, 38.4, -3.4], [10, 0.9, 0.9], (face) => DARK[face === 'up' ? 3 : 1], [0, 0, 22.5], [6, 38.8, -3]);
  add('staff', 'staff_hook_tip', [14.6, 40.6, -3.4], [0.9, 2.6, 0.9], (face) => DARK[1], [0, 0, 22.5], [15, 43, -3]);

  /* ----- призрачная ладонь у левой руки ----- */
  const ghost = (face, x, y, f) => (y === 0 || face === 'up' ? GHOST[3] : hash(f.x + (x >> 1), f.y + (y >> 1), 21) < 0.25 ? GHOST[2] : GHOST[1]);
  add('spirit_hand', 'spirit_palm', [-14, 8, -3.2], [6, 6, 3.4], ghost);
  for (const [i, x, h] of [[1, -14, 4.5], [2, -12.5, 5.5], [3, -11, 5], [4, -9.5, 4]]) add('spirit_hand', `spirit_finger_${i}`, [x, 14, -2.5], [1.2, h, 1.6], ghost);
  add('spirit_hand', 'spirit_thumb', [-8.2, 10, -2.6], [3, 1.4, 1.6], ghost, [0, 0, -22.5], [-8, 10.5, -2]);
  add('spirit_hand', 'spirit_wrist', [-13.4, 4, -2.6], [4.8, 4, 2.4], (face, x, y, f) => (y > f.h - 3 ? GHOST[0] : null));

  /* ----- призрачные огоньки внизу по бокам ----- */
  for (const [b, x0] of [['wisp_right', 10.5], ['wisp_left', -14.5]]) {
    add(b, b + '_core', [x0, 1, -3.5], [4, 5, 3], ghost);
    for (const [i, dx, h] of [[1, 0, 3], [2, 1.5, 4], [3, 3, 2.5]]) add(b, `${b}_flame_${i}`, [x0 + dx, 6, -2.6], [1, h, 1.2], ghost);
    add(b, b + '_tail', [x0 + 1, -0.6, -2.8], [2, 1.6, 1.6], (face, x, y, f) => GHOST[0]);
  }

  /* ----- ноги: тёмные штаны, обмотки, сапоги ----- */
  const leg = (face, x, y, f) => {
    if (y >= 18) return y === 18 ? WOOD[4] : pick(WOOD.slice(1, 4), f, x, y, 14);                  // сапог
    if (y >= 10) return (y === 11 || y === 15) ? DARK[1] : tan(face, x, y, f, 3);                   // обмотки
    return dark(face, x, y, f, 2);
  };
  add('right_leg', 'right_leg', [0, 0, -2], [4, 12, 4], leg);
  add('left_leg', 'left_leg', [-4, 0, -2], [4, 12, 4], leg);

  /* ----- тёмный круг с рунами под ногами ----- */
  add('sigil', 'sigil', [-12, 0.05, -12], [24, 0, 24], (face, x, y, f) => {
    const cx = (x + 0.5) / U - 12, cy = (y + 0.5) / U - 12, d = Math.hypot(cx, cy), a = Math.atan2(cy, cx);
    if (d > 11.5) return null;
    if (Math.abs(d - 10.5) < 0.5 || Math.abs(d - 7.5) < 0.4) return STONE[4];
    if (d > 7.9 && d < 10.1 && Math.abs(Math.sin(a * 8)) > 0.9) return STONE[3];                   // руны по кольцу
    if (Math.abs(Math.abs(cx) - Math.abs(cy)) < 0.5 && d < 7) return STONE[3];                       // крест
    return pick(STONE.slice(0, 3), f, x, y, 30);
  });
  return editor.info().warnings;
});
