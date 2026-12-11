// Лич Бездны — стадии 2 и 3 (отдельные модели abyss_lich_2 и abyss_lich_3). Собираются поверх готового лича 1-й стадии:
//   cp "library/Мобы/Лич.mob.json" "library/Мобы/Лич II.mob.json"
//   LICH_STAGE=2 node tools/agent.mjs "library/Мобы/Лич II.mob.json" --run styles/examples/abyss_lich_stage.mjs
// (затем анимации: LICH_STAGE=2 ... --run abyss_lich_anims.mjs --run abyss_lich_stage_anims.mjs)
//
// Стадия 2 «Пробуждение» — свечение из бирюзы в фиолетовый (аметист): рога из короны, шипы на наплечниках, кольцо из
//   осколков за головой, светящиеся трещины по броне. Кость wave — серп-волна для rift_slash (в покое спрятан).
// Стадия 3 «Вознесение» — свечение алое, металл темнее: ноги растворились в призрачный хвост, грудь раскрыта —
//   в ней бьётся сердце, корона разбита на парящие осколки, второй меч sword_l, рваные крылья из тени (wing_r, wing_l).
//   Кости wave и wave2 — две волны для judgement.
// Кости первой стадии не удаляются (у ног 3-й стадии просто нет кубов) — анимации 1-й стадии работают и здесь.

const STAGE = +(process.env.LICH_STAGE || 2);
const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ----- цвет ----- */
const hex2 = (n) => n.toString(16).padStart(2, '0');
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function toHSL([r, g, b]) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function fromHSL(h, s, l) {
  const f = (n) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return '#' + [f(0), f(8), f(4)].map(hex2).join('');
}

const CFG = {
  2: { name: 'abyss_lich_2', hue: 280, sat: 1.0, metalL: 0, G: { W: '#f3e2ff', c: '#c98cff', e: '#9150e6', r: '#5a2b9a' }, dark: ['#120d18', '#1d1526', '#2a2036'] },
  3: { name: 'abyss_lich_3', hue: 356, sat: 1.05, metalL: -0.08, G: { W: '#ffe0d6', c: '#ff5f55', e: '#d4232c', r: '#76101a' }, dark: ['#120a0b', '#1e1113', '#2c191b'] },
}[STAGE];

export default (editor) => editor.batch(() => {
  editor.setName(CFG.name);
  const [TW, TH] = editor.info().texture;

  /* ----- 1. перекраска: всё бирюзовое (души, глаза, руны, знак, луч) → цвет стадии; ржавый металл темнеет ----- */
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const p = editor.getPixel(x, y); if (!p) continue;
    const [h, s, l] = toHSL(rgb(p)), a = p.length === 9 ? p.slice(7) : '';
    let out = null;
    if (h > 160 && h < 225 && s > 0.2) out = fromHSL(CFG.hue + (h - 195) * 0.3, Math.min(1, s * CFG.sat), l);
    else if (CFG.metalL && (h < 30 || h > 340) && s > 0.2 && l > 0.15) out = fromHSL(h, s * 0.85, Math.max(0.06, l + CFG.metalL));
    if (out && out !== p.slice(0, 7)) editor.setPixel(x, y, out + a);
  }

  /* ----- помощники ----- */
  const info = () => editor.info();
  const has = (name) => { let f = false; (function w(l) { for (const b of l) { if (b.name === name || b.cubes.some((c) => c.name === name)) f = true; w(b.bones); } })(info().bones); return f; };
  const bone = (name, parent, origin, rotation = [0, 0, 0]) => { if (!has(name)) editor.addBone({ name, parent, origin, rotation }); };
  // куб с заливкой: base — основной цвет, сверху светлее, снизу темнее, лёгкий шум
  const box = (name, b, from, size, base, o = {}) => {
    if (has(name)) editor.removeCube(name);
    editor.addCube({ name, bone: b, from, size, ...o });
    const [h, s, l] = toHSL(rgb(base));
    for (const f of ['north', 'south', 'east', 'west', 'up', 'down']) {
      const k = f === 'up' ? 0.06 : f === 'down' ? -0.08 : f === 'east' || f === 'west' ? -0.03 : 0;
      try { editor.fillFace(name, f, fromHSL(h, s, Math.max(0, Math.min(1, l + k))), { noise: o.noise ?? 4 }); } catch { /* у плоскости нет части граней */ }
    }
  };
  // светящийся куб: ядро яркое, края темнее
  const glow = (name, b, from, size, o = {}) => {
    box(name, b, from, size, CFG.G.c, { noise: 0, ...o });
    for (const f of ['north', 'south', 'east', 'west', 'up', 'down']) {
      let r; try { r = editor.faceRect(name, f); } catch { continue; }
      for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
        const edge = x === 0 || y === 0 || x === r.w - 1 || y === r.h - 1;
        editor.setPixel(r.x + x, r.y + y, edge && r.w > 1 && r.h > 1 ? CFG.G.e : hash(x, y, r.x) < 0.3 ? CFG.G.W : CFG.G.c);
      }
    }
  };
  const faceOf = (cube, face) => editor.faceRect(cube, face);
  // трещина на грани: случайное блуждание сверху вниз, ядро светится, по бокам — тёмная кромка
  const crack = (cube, face, seed, len = 0.8) => {
    const r = faceOf(cube, face); let x = Math.floor(r.w * (0.25 + 0.5 * hash(seed, 1)));
    for (let y = 0; y < Math.floor(r.h * len); y++) {
      x = Math.max(0, Math.min(r.w - 1, x + (hash(seed, y) < 0.33 ? -1 : hash(seed, y) > 0.67 ? 1 : 0)));
      editor.setPixel(r.x + x, r.y + y, y % 3 === 1 ? CFG.G.W : CFG.G.c);
      for (const dx of [-1, 1]) if (x + dx >= 0 && x + dx < r.w && hash(seed + dx, y, 7) < 0.4) editor.setPixel(r.x + x + dx, r.y + y, CFG.G.r);
    }
  };
  // плоскость, нарисованная функцией f(x, y, w, h) → цвет | null (прозрачно) на гранях north/south (или up/down)
  const plane = (name, b, from, size, f, faces) => {
    if (has(name)) editor.removeCube(name);
    editor.addCube({ name, bone: b, from, size, color: null });
    for (const fc of faces) { const r = faceOf(name, fc); for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) editor.setPixel(r.x + x, r.y + y, f(fc === 'south' || fc === 'west' ? r.w - 1 - x : x, y, r.w, r.h)); }
  };
  // серп-волна в плоскости XZ (летит вперёд, −Z): дуга, выпуклая вперёд
  const crescent = (x, y, w, h) => {
    const u = (x + 0.5) / w * 2 - 1, v = (y + 0.5) / h, arc = 0.15 + 0.75 * (1 - u * u), d = v - (1 - arc);   // y=0 — зад (+Z) у up-грани
    const th = 0.42 * (1 - Math.abs(u) * 0.8);
    if (d < 0 || d > th) return null;
    const q = d / th; return q < 0.25 ? CFG.G.W : q < 0.6 ? CFG.G.c : CFG.G.e;
  };

  /* ----- 2. стадия 2 «Пробуждение» ----- */
  if (STAGE === 2) {
    // рога: две кости-сустава на каждой стороне — изгиб наружу и назад
    for (const s of [1, -1]) {
      const n = s > 0 ? 'r' : 'l';
      bone(`horn_${n}`, 'hi_head', [s * 3.5, 33, 0.5], [-15, 0, -s * 35]);
      box(`horn_${n}_base`, `horn_${n}`, [s * 3.5 - 1.25, 33, -0.75], [2.5, 5, 2.5], '#2a2036');
      bone(`horn_${n}2`, `horn_${n}`, [s * 3.5, 38, 0.5], [-25, 0, -s * 25]);
      box(`horn_${n}_mid`, `horn_${n}2`, [s * 3.5 - 1, 38, -0.5], [2, 5, 2], '#3a2d4c');
      glow(`horn_${n}_tip`, `horn_${n}2`, [s * 3.5 - 0.75, 43, -0.25], [1.5, 3, 1.5]);
      // шипы на наплечниках
      bone(`spike_${n}`, s > 0 ? 'right_arm' : 'left_arm', [s * 6.5, 26, 0], [0, 0, -s * 22]);
      box(`spike_${n}_a`, `spike_${n}`, [s * 6.5 - 0.75, 26, -1.5], [1.5, 4, 1.5], '#2a2036');
      glow(`spike_${n}_a_tip`, `spike_${n}`, [s * 6.5 - 0.5, 30, -1.25], [1, 1.5, 1]);
      box(`spike_${n}_b`, `spike_${n}`, [s * 6.5 - 0.5, 26, 1], [1, 3, 1], '#2a2036', { rotation: [-22.5, 0, 0], origin: [s * 6.5, 26, 1.5] });
    }
    // кольцо из осколков за головой
    bone('halo', 'body', [0, 31, 8]);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8, x = 10 * Math.cos(a), y = 31 + 10 * Math.sin(a);
      glow(`halo_${i}`, 'halo', [x - 1, y - 1.5, 7.5], [2, 3, 1]);
    }
    // трещины по броне
    [['body', 'north', 11], ['body', 'south', 12], ['right_arm', 'east', 13], ['left_arm', 'west', 14], ['right_arm', 'north', 15], ['left_arm', 'north', 16], ['right_leg', 'north', 17], ['left_leg', 'north', 18]]
      .forEach(([c, f, s]) => crack(c, f, s, c.includes('leg') ? 0.6 : 0.85));
  }

  /* ----- 3. стадия 3 «Вознесение» ----- */
  if (STAGE === 3) {
    // ноги растворились: кубов нет, кости остаются (их ключи в анимациях безвредны); вместо ног — хвост из тени
    for (const c of ['right_leg', 'left_leg']) if (has(c)) editor.removeCube(c);
    bone('tail', 'root', [0, 14, 0]);
    box('tail_1', 'tail', [-3, 8, -2], [6, 6, 4], CFG.dark[1], { noise: 5 });
    bone('tail2', 'tail', [0, 8, 0]);
    box('tail_2', 'tail2', [-2, 4, -1.5], [4, 4, 3], CFG.dark[0], { noise: 5 });
    bone('tail3', 'tail2', [0, 4, 0]);
    glow('tail_3', 'tail3', [-1, 1, -1], [2, 3, 2]);
    crack('tail_1', 'north', 21, 1); crack('tail_1', 'south', 22, 1);
    // грудь раскрыта: рёбра и сердце
    const bn = faceOf('body', 'north');
    for (let y = 2; y < 9; y++) for (let x = 1; x < bn.w - 1; x++) {
      const rib = y % 2 === 0 && (x < 3 || x > bn.w - 4);
      editor.setPixel(bn.x + x, bn.y + y, rib ? '#8c7b70' : x > 2 && x < bn.w - 3 ? CFG.dark[0] : CFG.dark[2]);
    }
    bone('heart', 'body', [0, 20.5, -2.5]);
    glow('heart_core', 'heart', [-1.5, 19, -3], [3, 3, 1.5]);
    // корона разбита: планки убраны, над головой парят осколки
    for (const n of ['slat_c', 'slat_e', 'slat_w', 'slat_b1', 'slat_b2', 'slat_b3']) if (has(n)) editor.removeCube(n);
    bone('halo', 'hi_head', [0, 40, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6, x = 6 * Math.cos(a), z = 6 * Math.sin(a);
      box(`shard_${i}`, 'halo', [x - 0.5, 38, z - 0.5], [1, 3, 1], '#4a2a26');
      glow(`shard_${i}_tip`, 'halo', [x - 0.5, 41, z - 0.5], [1, 1, 1]);
    }
    // второй меч: зеркальная копия кубов sword (развёртка своя, пиксели копируются отражёнными)
    bone('sword_l', 'root', [-9.5, 20, -2.5]);
    const sw = (function find(l) { for (const b of l) { if (b.name === 'sword') return b; const r = find(b.bones); if (r) return r; } return null; })(info().bones);
    for (const c of sw.cubes) {
      const n = `l_${c.name}`; if (has(n)) editor.removeCube(n);
      editor.addCube({ name: n, bone: 'sword_l', from: [-(c.from[0] + c.size[0]), c.from[1], c.from[2]], size: c.size, color: null });
      for (const f of ['north', 'south', 'east', 'west', 'up', 'down']) {
        const src = editor.getFace(c.name, f === 'east' ? 'west' : f === 'west' ? 'east' : f), dst = faceOf(n, f);
        src.rows.forEach((row, y) => row.forEach((col, x) => editor.setPixel(dst.x + (dst.w - 1 - x), dst.y + y, col)));
      }
    }
    // крылья из тени: рваные плоскости за спиной, по ним алые жилы
    const wing = (x, y, w, h) => {
      const u = x / w, v = y / h, bottom = 0.55 + 0.4 * (1 - u) + 0.12 * Math.sin(u * 22);   // рваный низ
      if (v > bottom || v < 0.05 + 0.5 * u * u) return null;                                 // верх скошен к концу
      const vein = Math.abs((v - 0.1 - 0.45 * u) * 10 % 2.2) < 0.25 && hash(x, y, 31) < 0.8;
      return vein ? (hash(x, y, 32) < 0.3 ? CFG.G.c : CFG.G.e) : hash(x, y, 33) < 0.15 ? CFG.dark[2] : CFG.dark[hash(x, y, 34) < 0.5 ? 0 : 1];
    };
    bone('wing_r', 'body', [3, 26, 2.5], [0, -35, 0]);
    plane('wing_r_m', 'wing_r', [3, 12, 2.5], [22, 22, 0], wing, ['north', 'south']);
    bone('wing_l', 'body', [-3, 26, 2.5], [0, 35, 0]);
    plane('wing_l_m', 'wing_l', [-25, 12, 2.5], [22, 22, 0], (x, y, w, h) => wing(w - 1 - x, y, w, h), ['north', 'south']);
    // трещины по рукам
    [['right_arm', 'east', 41], ['left_arm', 'west', 42], ['body', 'south', 43]].forEach(([c, f, s]) => crack(c, f, s, 0.9));
  }

  /* ----- 4. волны-снаряды (в покое спрятаны: idle держит их масштаб нулём) ----- */
  for (const w of STAGE === 3 ? ['wave', 'wave2'] : ['wave']) {
    bone(w, 'root', [0, 14, -14]);
    plane(`${w}_arc`, w, [-14, 14, -26], [28, 0, 14], crescent, ['up', 'down']);
  }
});
