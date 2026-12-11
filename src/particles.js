// Частицы в 3D-виде и предпросмотре: эффекты, которые моб делает в игре во время анимации (их пишет код плагина).
// Эффект привязан к имени модели и анимации и повторяет игровой код по тикам (20 в секунду): ctx.emit(...) — то же,
// что World.spawnParticle(тип, место, count, dx, dy, dz, speed) в Bukkit. Координаты в блоках, моб стоит в (0,0,0)
// и смотрит на −Z. Картинки частиц нарисованы здесь же, без текстур Minecraft.
import * as THREE from 'three';

const B = 16, TICK = 0.05;

/* ----- картинки частиц (пиксель-арт 8×8) ----- */
function tex(rows, pal) {
  const n = rows.length, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const W = '#ffffff';
let TEX = null;
const textures = () => TEX || (TEX = {
  square: tex(['WWWW', 'WWWW', 'WWWW', 'WWWW'], { W }),
  puff: tex(['..WgWW..', '.WWWWgW.', 'gWWgWWWW', 'WWWWWgWW', 'WgWWWWWg', 'WWWgWWWW', '.WWWWgW.', '..gWWW..'], { W, g: '#bdbdbd' }),
  soul: tex(['...a....', '..ab....', '..abb.a.', '.abcb.ab', '.abccbab', 'abcccbb.', '.bcccb..', '..bbb...'], { a: '#0b5b66', b: '#1fb7c7', c: '#b6fbff' }),
  ring: tex(['..WWWW..', '.W....W.', 'W......W', 'W......W', 'W......W', 'W......W', '.W....W.', '..WWWW..'], { W }),
  sweep: tex(['........', '.WWWW...', 'W....WW.', '.......W', '.......W', '......W.', '........', '........'], { W }),
  fang: tex(['a......a', 'ab....ba', 'ab.bb.ba', 'abbaabba', 'aabbbbaa', '.abbbba.', '.aabbaa.', '..aaaa..'], { a: '#8f8a73', b: '#d8d3b6' }),
  soul: tex(['...a....', '..aba...', '..abba..', '.abccba.', '.abccba.', 'abccccba', '.abccba.', '..aaaa..'], { a: '#0d4f6b', b: '#2aa7d6', c: '#bff3ff' }),
  star: tex(['...a....', '...a....', '..aba...', 'aabcbaa.', '..aba...', '...a....', '...a....', '........'], { a: '#1f9b2c', b: '#6fe36a', c: '#ffffff' }),
  storm: tex(['.aaaa...', 'abbbba..', 'abccbbaa', 'aabbbbba', '.aaaaaa.', '...b....', '..b.....', '.b......'], { a: '#2a2a2a', b: '#4a4a4a', c: '#6a6a6a' }),
  note: tex(['....WWW.', '....W.WW', '....W...', '....W...', '..WWW...', '.WWWW...', '.WWW....', '........'], { W }),
  drop: tex(['...W....', '...W....', '..WWW...', '..WWW...', '.WWWWW..', '.WWWWW..', '..WWW...', '........'], { W }),
  cross: tex(['...W....', '...W....', '...W....', 'WWWWWWW.', '...W....', '...W....', '...W....', '........'], { W }),
  glyph: tex(['WW.W....', 'W..W....', 'WWWW....', '..W.....', '........', '........', '........', '........'], { W }),
  heart: tex(['.aa.aa..', 'abbabba.', 'abbbbba.', 'abbbbba.', '.abbba..', '..aba...', '...a....', '........'], { a: '#7a0d16', b: '#e8323c' }),
  flame: tex(['...a....', '..ab....', '..abba..', '.abccba.', '.abccba.', '.abccba.', '..abba..', '...aa...'], { a: '#0d6b73', b: '#2fd6d6', c: '#c8ffff' }),
  spark: tex(['........', '...a....', '..aba...', '.abcba..', '..aba...', '...a....', '........', '........'], { a: '#3aa6b0', b: '#a8f4ff', c: '#ffffff' }),
  flame_v: tex(['...a....', '..ab....', '..abba..', '.abccba.', '.abccba.', '.abccba.', '..abba..', '...aa...'], { a: '#4a1a7a', b: '#a45cf0', c: '#f0dcff' }),
  flame_r: tex(['...a....', '..ab....', '..abba..', '.abccba.', '.abccba.', '.abccba.', '..abba..', '...aa...'], { a: '#8a1a0a', b: '#f0641e', c: '#ffe7a0' }),
  spark_v: tex(['........', '...a....', '..aba...', '.abcba..', '..aba...', '...a....', '........', '........'], { a: '#6a2fb0', b: '#d6a8ff', c: '#ffffff' }),
  spark_r: tex(['........', '...a....', '..aba...', '.abcba..', '..aba...', '...a....', '........', '........'], { a: '#b0301a', b: '#ffb060', c: '#ffffff' }),
  gust: tex(['..WWW...', '.W...W..', 'W..WW.W.', 'W.W..W.W', 'W.W.W..W', '.W..W..W', '..WW..W.', '.....W..'], { W }),
});

/** Виды частиц: картинка, цвет, время жизни (с), размер (блоки), рост, гравитация (блоки/с², «−» — всплывает), сопротивление за тик. */
const KIND = {
  sculk_soul: { tex: 'soul', color: '#ffffff', life: [0.8, 1.2], size: 0.35, grav: -0.5, drag: 0.96 },
  dust: { tex: 'square', life: [0.4, 0.9], size: 0.2, grav: -0.2, drag: 0.96 },
  explosion: { tex: 'puff', color: '#e8e8e8', life: [0.3, 0.5], size: 2.2, grow: 1.6, fade: true },
  sonic_boom: { tex: 'ring', color: '#3fe3ff', life: [0.8, 0.8], size: 1, grow: 5, fade: true },
  campfire_cosy_smoke: { tex: 'puff', color: '#6e6e6e', life: [2.5, 3.5], size: 0.55, grow: 1.7, grav: -0.8, drag: 0.98, fade: true, alpha: 0.45 },
  white_ash: { tex: 'square', color: '#d8d8d8', life: [1.5, 2.5], size: 0.07, grav: 0.4, drag: 0.98, jitter: 0.6 },
  cloud: { tex: 'puff', color: '#f2f2f2', life: [0.8, 1.2], size: 0.45, grow: 1.4, drag: 0.92, fade: true, alpha: 0.7 },
  dust_plume: { tex: 'puff', color: '#a99a82', life: [0.4, 0.7], size: 0.35, grow: 1.3, drag: 0.9, fade: true, alpha: 0.8 },
  sweep_attack: { tex: 'sweep', color: '#ffffff', life: [0.25, 0.3], size: 1.6, fade: true },
  gust: { tex: 'gust', color: '#e6f3ff', life: [0.45, 0.6], size: 1.3, grow: 1.5, fade: true, alpha: 0.85 },
  block: { tex: 'square', color: '#0f4d55', life: [0.6, 1.2], size: 0.13, grav: 16, drag: 0.98, floor: true },
  soul: { tex: 'soul', color: '#ffffff', life: [0.6, 1.0], size: 0.3, grav: -0.6, drag: 0.95 },
  happy_villager: { tex: 'star', color: '#ffffff', life: [0.6, 1.0], size: 0.25, grav: -0.15, drag: 0.9 },
  angry_villager: { tex: 'storm', color: '#ffffff', life: [0.6, 0.9], size: 0.4, grav: -0.3, drag: 0.9 },
  note: { tex: 'note', life: [0.6, 1.0], size: 0.3, grav: -0.4, drag: 0.9, rainbow: true },
  falling_water: { tex: 'drop', color: '#3f76e4', life: [0.6, 1.0], size: 0.1, grav: 6, drag: 0.98 },
  crit: { tex: 'cross', color: '#f4f4f4', life: [0.3, 0.6], size: 0.15, drag: 0.85, fade: true },
  enchant: { tex: 'glyph', color: '#e6e6ff', life: [0.8, 1.4], size: 0.15, grav: -0.4, drag: 0.9, fade: true },
  splash: { tex: 'drop', color: '#7fb1ff', life: [0.3, 0.6], size: 0.1, grav: 10, drag: 0.98 },
  falling_spore_blossom: { tex: 'square', color: '#d77bc3', life: [1.5, 2.5], size: 0.08, grav: 0.5, drag: 0.98, jitter: 0.4 },
  heart: { tex: 'heart', color: '#ffffff', life: [0.8, 1.2], size: 0.3, grav: -0.4, drag: 0.92 },
  soul_fire_flame: { tex: 'flame', color: '#ffffff', life: [0.4, 0.8], size: 0.22, grav: -0.5, drag: 0.94, fade: true },
  end_rod: { tex: 'spark', color: '#ffffff', life: [0.6, 1.2], size: 0.14, grav: -0.05, drag: 0.93, fade: true },
  sculk_charge_pop: { tex: 'ring', color: '#2fd6d6', life: [0.3, 0.5], size: 0.35, grow: 2.2, fade: true },
  enchanted_hit: { tex: 'cross', color: '#7ef0ff', life: [0.3, 0.6], size: 0.16, drag: 0.85, fade: true },
  fang: { tex: 'fang', color: '#ffffff', life: [0.9, 0.9], size: 1.1, fang: true },
  // фиолетовые и алые частицы Minecraft — для стадий 2 и 3 Лича Бездны
  dragon_breath: { tex: 'flame_v', color: '#ffffff', life: [0.5, 0.9], size: 0.24, grav: -0.3, drag: 0.94, fade: true },
  reverse_portal: { tex: 'spark_v', color: '#ffffff', life: [0.6, 1.1], size: 0.14, grav: -0.2, drag: 0.93, fade: true },
  portal: { tex: 'square', color: '#a35cf0', life: [0.6, 1.2], size: 0.09, grav: 0.1, drag: 0.92, jitter: 0.3 },
  witch: { tex: 'cross', color: '#c070ff', life: [0.4, 0.8], size: 0.16, grav: -0.3, drag: 0.9, fade: true },
  flame: { tex: 'flame_r', color: '#ffffff', life: [0.4, 0.8], size: 0.22, grav: -0.5, drag: 0.94, fade: true },
  lava: { tex: 'spark_r', color: '#ffffff', life: [0.8, 1.4], size: 0.16, grav: 6, drag: 0.98, floor: true },
  crimson_spore: { tex: 'square', color: '#d8323c', life: [1.2, 2.0], size: 0.08, grav: -0.15, drag: 0.98, jitter: 0.4 },
};
const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
const rnd = ([a, b]) => a + Math.random() * (b - a);

/* ----- эффекты мобов: модель → анимация → (тик, ctx) ----- */
export const EFFECTS = {
  // MoggersAbyss, SculkSkeletonGeneral.java: залп стрел (staff_strike) и удар знаменем (banner_slam)
  sculk_skeleton_general: {
    // В игре staff_strike проигрывается трижды подряд, стрелы летят 3 с (42 шт.), начиная с 11-го тика.
    staff_strike(k, fx) {
      const stream = k - 11; if (stream < 0) return;
      const by = (t) => (t < 0 ? 0 : Math.min(42, Math.floor((t + 1) * 42 / 60)));
      const eye = [0, 1.74, 0], due = by(stream) - by(stream - 1);
      for (let i = 0; i < due; i++) {
        const sweep = Math.sin((stream + i * 0.5) * 0.35) * 10 * Math.PI / 180 + (Math.random() - 0.5) * 0.06;
        fx.arrow(eye, [-Math.sin(sweep), 0.02 + (Math.random() - 0.5) * 0.06, -Math.cos(sweep)], 2.5, '#28c8be');
      }
      fx.emit('sculk_soul', eye, 2, 0.3, 0.2, 0.3, 0.02);
    },
    banner_slam(k, fx) {
      const R = 6;
      if (k < 25 && k % 3 === 0) { // души собираются у поднятого знамени, кольцо на земле светится
        fx.emit('sculk_soul', [0, 3, 0], 4, 0.3, 0.4, 0.3, 0.01);
        for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + k * 0.1; fx.emit('dust', [Math.cos(a) * R, 0.15, Math.sin(a) * R], 1, 0, 0, 0, 0, { color: '#ffaa28', scale: 1.4 }); }
      }
      if (k !== 25) return;
      fx.emit('explosion', [0, 0.5, 0], 3, 0.6, 0.2, 0.6, 0);
      fx.emit('sonic_boom', [0, 0.8, 0], 1, 0, 0, 0, 0);
      fx.emit('campfire_cosy_smoke', [0, 0.3, 0], 14, 0.8, 0.1, 0.8, 0.04);
      fx.emit('white_ash', [0, 1.5, 0], 120, 3, 1.2, 3, 0.02);
      for (let i = 0; i < 48; i++) { // облако пыли катится по земле
        const a = i * Math.PI / 24, o = [Math.cos(a), 0, Math.sin(a)], p = [o[0] * 0.8, 0.2, o[2] * 0.8];
        fx.emit('cloud', p, 0, o[0], 0.02, o[2], 0.45);
        fx.emit('dust_plume', p, 0, o[0], 0.05, o[2], 0.35);
        if (i % 3 === 0) fx.emit('campfire_cosy_smoke', [o[0] * R * 0.7, 0, o[2] * R * 0.7], 0, 0, 0.06, 0, 1);
      }
      fx.emit('sweep_attack', [0, 0.4, 0], 10, 2.5, 0, 2.5, 0);
      fx.emit('gust', [0, 0.5, 0], 4, 1.5, 0.2, 1.5, 0);
      for (let ring = 1; ring <= R; ring++) for (let i = 0; i < ring * 8; i++) {
        const a = i * 2 * Math.PI / (ring * 8);
        fx.emit('block', [Math.cos(a) * ring, 0.1, Math.sin(a) * ring], 2, 0.1, 0.05, 0.1, 0, { color: Math.random() < 0.5 ? '#0f4d55' : '#062a30' });
      }
    },
  },
};
// MoggersAbyss, SculkRaiders.java + EvokerSpell.java: залп разбойника, клыки вызывателя, рёв и крушение разорителя.
// Моб смотрит на −Z, поэтому «вперёд» у клыков — угол −90°.
const fangPattern = () => { const out = [], a0 = -Math.PI / 2; for (let step = 0; step < 8; step++) for (let lane = -1; lane <= 1; lane++) { const a = a0 + lane * Math.PI / 12, r = 2 + step * 1.8; out.push([Math.cos(a) * r, Math.sin(a) * r, step * 2]); } return out; };
EFFECTS.sculk_pillager = {
  aim(k, fx) { if (k === 16) for (let i = -1; i <= 1; i++) { const y = i * 5 * Math.PI / 180; fx.arrow([0, 1.62, 0], [-Math.sin(y), 0.02, -Math.cos(y)], 2.6, '#23beb9'); } }, // три болта веером ±5°
};
EFFECTS.sculk_evoker = {
  cast(k, fx) {
    const fangs = fangPattern();
    if (k < 22 && k % 4 === 0) for (const [x, z] of fangs) fx.emit('sculk_soul', [x, 0.12, z], 2, 0.12, 0.04, 0.12, 0);   // души там, где встанут клыки
    if (k === 22) for (const [x, z] of fangs) fx.emit('soul', [x, 0.2, z], 3, 0.15, 0.1, 0.15, 0);                      // выброс заклинания
    for (const [x, z, d] of fangs) if (k === 22 + d) fx.emit('fang', [x, 0, z], 0);                                          // клыки встают волной
  },
};
EFFECTS.sculk_ravager = {
  charge(k, fx) { if (k === 0) fx.emit('sonic_boom', [0, 1.2, 0], 1, 0, 0, 0, 0); },                                         // рёв в начале разгона
  smash(k, fx) { if (k % 8 === 4) for (const c of ['#6d6d6d', '#4a4a4a', '#0f4d55']) fx.emit('block', [0, 0.9, -2.2], 3, 0.3, 0.3, 0.3, 0.05, { color: c }); }, // осколки ломаемого блока
};

/* ----- Лич Бездны (abyss_lich): частицы для каждой анимации. Плагина с этими эффектами пока нет — придуманы под анимации
   (styles/examples/abyss_lich_anims.mjs), положения меча и душ повторяют их траектории. Координаты анимаций — в пикселях
   модели (U переводит в блоки), меч в покое — [9.5, 20, −2.5], души — soul_r [15, 12, −2], soul_l [−14, 9, −1], soul_b [−11, 26, 6]. */
const U = (x, y, z) => [x / 16, y / 16, z / 16];
const lerpP = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);
const cl01 = (v) => Math.max(0, Math.min(1, v));
const segT = (t, a, b) => cl01((t - a) / (b - a));
const smT = (p) => p * p * (3 - 2 * p), eInT = (p) => p * p, eOutT = (p) => 1 - (1 - p) * (1 - p);
const SWORD0 = [9.5, 20, -2.5], SOUL_P = [[15, 12, -2], [-14, 11, -1], [-11, 26, 6]];
const TEAL = '#2fd6d6', DEEP = '#0b5b66';
/** след: n частиц по отрезку a→b (в блоках) */
const trail = (fx, kind, a, b, n, sp = 0.03, o) => { for (let i = 0; i < n; i++) fx.emit(kind, lerpP(a, b, (i + Math.random()) / n), 1, sp, sp, sp, 0.005, o); };
/** удар о землю: вспышка, кольцо, осколки по кругу */
const groundHit = (fx, at, R = 3, big = true) => {
  if (big) { fx.emit('explosion', [at[0], 0.4, at[2]], 2, 0.4, 0.15, 0.4, 0); fx.emit('sonic_boom', [at[0], 0.6, at[2]], 1, 0, 0, 0, 0); }
  fx.emit('sculk_charge_pop', [at[0], 0.15, at[2]], 3, 0.3, 0, 0.3, 0);
  fx.emit('soul', [at[0], 0.3, at[2]], 14, 0.5, 0.2, 0.5, 0.04);
  for (let r = 1; r <= R; r++) for (let i = 0; i < r * 8; i++) { const a = (i * 2 * Math.PI) / (r * 8); fx.emit('block', [at[0] + Math.cos(a) * r * 0.6, 0.1, at[2] + Math.sin(a) * r * 0.6], 1, 0.08, 0.05, 0.08, 0, { color: Math.random() < 0.5 ? '#0f4d55' : '#1a1a20' }); }
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; fx.emit('cloud', [at[0], 0.15, at[2]], 0, Math.cos(a), 0.02, Math.sin(a), 0.3); }
};
/** точка дуги меча: центр меча на радиусе R (блоки) под углом phi, высота y; серп — через раз */
const arcAt = (fx, phi, R, y, sweep) => { const p = [R * Math.cos(phi), y, R * Math.sin(phi)]; fx.emit('soul_fire_flame', p, 3, 0.08, 0.05, 0.08, 0.01); fx.emit('end_rod', [p[0] * 1.6, y, p[2] * 1.6], 1, 0.05, 0.05, 0.05, 0.01); if (sweep) fx.emit('sweep_attack', p, 1, 0, 0, 0, 0); };
const impact = (fx, at) => { fx.emit('crit', at, 14, 0.15, 0.15, 0.1, 0.35); fx.emit('enchanted_hit', at, 8, 0.1, 0.1, 0.1, 0.2); fx.emit('sculk_charge_pop', at, 0); };
/** знак под ногами тлеет: язычки душевного пламени по кругу */
const sigilGlow = (fx, k, every = 5, n = 2) => { if (k % every) return; for (let i = 0; i < n; i++) { const a = Math.random() * 2 * Math.PI, r = 0.45 + Math.random() * 0.3; fx.emit('soul_fire_flame', [Math.cos(a) * r, 0.05, Math.sin(a) * r], 0, 0, 1, 0, 0.02); } };
// вихрь душ: копия VORTEX из abyss_lich_anims.mjs (кольцо 3 → 15 душ, радиус в пикселях модели)
// blade_orbit — копия ORB из styles/examples/abyss_lich_anims.mjs: меч в системе root, root крутится на −720°
const ORBIT_FX = (() => {
  const TAU = 2 * Math.PI, mix = (a, b, p) => a + (b - a) * p, l3 = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
  const PS = [9.5, 20, -2.5], H = [3, 46, -3], C = [17, 22, -1];
  const spinEnv = (t) => smT(segT(t, 0.55, 0.9)) * (1 - smT(segT(t, 2.2, 2.55)));
  const rootYaw = (t) => 25 * smT(segT(t, 0, 0.5)) * (1 - smT(segT(t, 0.5, 0.75))) - 720 * smT(segT(t, 0.55, 2.4));
  const spin = (t) => 1080 * eInT(segT(t, 0, 0.55)) + 2520 * segT(t, 0.55, 2.15) + 300 * eOutT(segT(t, 2.15, 2.45));
  const rise = (t) => 4 * smT(segT(t, 0, 0.5)) * (1 - smT(segT(t, 2.45, 2.8))) + 1.5 * Math.sin(TAU * 2 * t) * spinEnv(t);
  const toWorld = (p, t) => { const a = (rootYaw(t) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1] + rise(t), -p[0] * s + p[2] * c]; };
  /** концы клинка и центр в блоках (мир) */
  const blade = (t) => {
    const w = smT(segT(t, 0, 0.45)), o = eOutT(segT(t, 0.5, 0.75)), c = smT(segT(t, 2.15, 2.45));
    const phi = (-18 * o * (1 - c) * Math.PI) / 180, R = 34 + 8 * smT(segT(t, 0.8, 1.6)) * (1 - smT(segT(t, 1.9, 2.15))) + 2 * Math.sin(TAU * 2 * t);
    const ctr = l3(l3(l3(PS, H, w), [R * Math.cos(phi), 19 + 2.5 * Math.sin(TAU * 1.2 * t), R * Math.sin(phi)], o), C, c);
    const th = (spin(t) * Math.PI) / 180, d = [-Math.sin(th) * 14, 0, -Math.cos(th) * 14];
    const W = (p) => U(...toWorld(p, t));
    return { c: W(ctr), a: W(ctr.map((v, i) => v + d[i])), b: W(ctr.map((v, i) => v - d[i])), R };
  };
  return { spinEnv, blade };
})();
const VORTEX_FX = (() => {
  const burst = 4.5, N = 15, PI = Math.PI, TAU = 2 * PI;
  const arrive = (i) => (i < 3 ? 0 : 0.6 + 0.3 * (i - 3));
  const count = (t) => { let n = 3; for (let k = 3; k < N; k++) n += smT(segT(t, arrive(k), arrive(k) + 0.3)); return n; };
  const radius = (t) => 20 + 44 * smT(segT(t, 0.3, 4.2)) - 5 * Math.sin(PI * segT(t, 4.2, burst));
  const spin = (t) => -TAU * (Math.min(t, burst) / 1.8 + 0.8 * eInT(segT(t, 0, burst)));
  const angle = (t, i) => spin(Math.min(t, burst)) + (i * TAU) / Math.max(count(Math.min(t, burst)), i + 1);
  const at = (t, i) => { const tt = Math.min(t, burst), a = angle(tt, i), R = radius(tt); return [R * Math.cos(a), 16 + 2 * Math.sin(2 * a + 3 * tt), R * Math.sin(a)]; };
  return { burst, N, arrive, count, radius, angle, at };
})();
// поток душ: те же 18 выстрелов, что в анимации soul_stream (тот же генератор с тем же сидом)
const STREAM_SHOTS = (() => {
  let seed = 0x50f1; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const out = [], base = (-4 * Math.PI) / 180, spread = (10 * Math.PI) / 180;
  for (let i = 0; i < 18; i++) { const r = spread * Math.sqrt(rnd()), phi = 2 * Math.PI * rnd(), yaw = r * Math.cos(phi), pitch = base + r * Math.sin(phi);
    out.push({ t: Math.round((0.85 + 0.09 * i) * 100) / 100, d: [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)] }); }
  return out;
})();

EFFECTS.abyss_lich = {
  idle(k, fx) {
    sigilGlow(fx, k, 5, 2);
    if (k % 7 === 0) fx.emit('end_rod', U(...SWORD0), 1, 0.04, 0.35, 0.04, 0.005);                     // искры вдоль клинка
    if (k >= 32 && k <= 56 && k % 2 === 0) fx.emit('end_rod', U(9.5, 26, -2.5), 2, 0.2, 0.3, 0.2, 0.01); // флориш меча
    if (k % 10 === 3) for (const P of SOUL_P) fx.emit('sculk_soul', U(...P), 1, 0.1, 0.1, 0.1, 0.005);
  },
  walk(k, fx) {
    if (k % 2 === 0) fx.emit('soul_fire_flame', [0, 0.1, 0.35], 2, 0.3, 0.05, 0.15, 0.01);              // за знаком стелется пламя
    if (k % 4 === 0) for (const P of SOUL_P) fx.emit('sculk_soul', U(P[0], P[1] + 2, P[2] + 8), 1, 0.05, 0.05, 0.1, 0.005);
  },
  spawn(k, fx) {
    if (k === 0) fx.emit('sonic_boom', [0, 0.1, 0], 1, 0, 0, 0, 0);
    if (k < 28 && k % 2 === 0) for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + k * 0.15; fx.emit('soul_fire_flame', [Math.cos(a) * 0.9, 0.05, Math.sin(a) * 0.9], 0, 0, 1, 0, 0.06); }
    if (k === 20) { fx.emit('sculk_charge_pop', [0, 0.2, 0], 4, 0.4, 0, 0.4, 0); fx.emit('white_ash', [0, 1, 0], 60, 1, 0.8, 1, 0.02); }
    if (k >= 28 && k <= 34) for (const P of SOUL_P) fx.emit('soul', U(P[0] * 0.3, 4, P[2] * 0.3), 3, 0.15, 0.15, 0.15, 0.03);
  },
  death(k, fx) {
    if (k < 12 && k % 2 === 0) fx.emit('crit', [0, 1.4, 0], 4, 0.3, 0.4, 0.3, 0.1);
    if (k >= 12 && k < 48 && k % 2 === 0) { fx.emit('soul', [0, 1.3, 0], 2, 0.3, 0.3, 0.3, 0.02); fx.emit('sculk_soul', [0, 1.5, 0], 1, 0.3, 0.3, 0.3, 0.02); }
    if (k === 30) fx.emit('campfire_cosy_smoke', [0, 0.4, 0], 12, 0.5, 0.2, 0.5, 0.03);
    if (k === 40) { fx.emit('explosion', [0, 0.5, 0], 2, 0.4, 0.2, 0.4, 0); fx.emit('white_ash', [0, 1.2, 0], 90, 1.2, 0.8, 1.2, 0.02); fx.emit('sculk_charge_pop', [0, 0.1, 0], 5, 0.5, 0, 0.5, 0); }
  },
  // замах (меч за плечом, руны) → бросок, след пламени → вонзается (искры, осколки) → летит назад по дуге → лич ловит
  sword_throw(k, fx) {
    const COCK = [4.5, 34, 14.5], HIT = [8.5, 15, -114.5], t = k * TICK;
    const at = (tt) => {
      if (tt <= 0.8) { const s = eOutT(segT(tt, 0.5, 0.8)) * 0.6 + 0.4 * segT(tt, 0.5, 0.8); return U(...lerpP(COCK, HIT, s)); }
      const u = segT(tt, 0.95, 1.45), sw = Math.sin(Math.PI * u);
      return U(9.5 + (-1 + u) + 16 * sw, 20 + (-5 + 5 * u) + 6 * sw, -2.5 - 112 * (1 - smT(u)));
    };
    if (k < 10 && k % 2 === 0) { fx.emit('enchant', U(...COCK), 4, 0.25, 0.4, 0.25, 0.3); fx.emit('end_rod', U(...COCK), 1, 0.05, 0.3, 0.05, 0.01); }
    if (k === 10) { fx.emit('gust', U(...COCK), 1, 0, 0, 0, 0); fx.emit('sweep_attack', U(4, 30, 6), 1, 0, 0, 0, 0); }
    if (k > 10 && k <= 16) { trail(fx, 'soul_fire_flame', at(t - TICK), at(t), 5); trail(fx, 'end_rod', at(t - TICK), at(t), 2); }
    if (k === 16) { impact(fx, U(...HIT)); for (const c of ['#3b3b3b', '#0f4d55']) fx.emit('block', U(HIT[0], 8, HIT[2]), 6, 0.25, 0.2, 0.25, 0.08, { color: c }); fx.emit('cloud', U(HIT[0], 6, HIT[2]), 4, 0.2, 0.1, 0.2, 0.03); }
    if (k > 16 && k < 19) fx.emit('crit', U(...HIT), 3, 0.1, 0.2, 0.1, 0.1);
    if (k > 19 && k <= 29) trail(fx, 'soul_fire_flame', at(t - TICK), at(t), 4);
    if (k === 29) fx.emit('enchanted_hit', U(...SWORD0), 10, 0.15, 0.3, 0.15, 0.2);
  },
  // ближний бой: дуга меча (центр на радиусе R вокруг лича, угол φ: 0 — справа, −90 — спереди) — серпы и пламя по дуге
  slash(k, fx) {
    const t = k * TICK;
    if (k >= 6 && k <= 10) { const s = segT(t, 0.3, 0.48), phi = ((40 + (-215 - 40) * eInT(s)) * Math.PI) / 180; arcAt(fx, phi, 1.2, 1.25, k % 2 === 0); }
    if (k === 9) { impact(fx, [-0.3, 1.25, -1.3]); fx.emit('gust', [0, 1.2, -1.2], 1, 0, 0, 0, 0); }
  },
  thrust(k, fx) {
    if (k === 6) fx.emit('enchant', U(4, 24, 4), 6, 0.2, 0.2, 0.2, 0.3);
    if (k >= 7 && k <= 8) trail(fx, 'soul_fire_flame', U(0, 22, -4), U(0, 22, -40), 8, 0.03);
    if (k === 8) { impact(fx, U(0, 22, -42)); fx.emit('gust', U(0, 22, -38), 1, 0, 0, 0, 0); fx.emit('sweep_attack', U(0, 22, -36), 1, 0, 0, 0, 0); }
  },
  combo(k, fx) {
    const t = k * TICK;
    if (k >= 7 && k <= 9) { const phi = ((30 + (-200 - 30) * eInT(segT(t, 0.3, 0.45))) * Math.PI) / 180; arcAt(fx, phi, 1.2, 1.3, true); }
    if (k === 9) impact(fx, [-0.4, 1.3, -1.2]);
    if (k >= 15 && k <= 17) { const phi = ((-205 + (25 + 205) * eInT(segT(t, 0.7, 0.85))) * Math.PI) / 180; arcAt(fx, phi, 1.2, 1.0, true); }
    if (k === 17) impact(fx, [0.4, 1.0, -1.2]);
    if (k >= 21 && k < 25) fx.emit('enchant', U(0, 50, 0), 5, 0.3, 0.3, 0.3, 0.4);
    if (k >= 26 && k <= 28) trail(fx, 'soul_fire_flame', U(0, 46, -4), U(0, 4, -18), 8, 0.05);
    if (k === 28) { groundHit(fx, U(0, 0, -18), 2, false); fx.emit('explosion', U(0, 4, -18), 1, 0, 0, 0, 0); fx.emit('sweep_attack', U(0, 6, -18), 1, 0, 0, 0, 0); }
  },
  // сплэш: искры и души стягиваются к личу → меч вонзается — взрыв душ кольцом на ~3 блока
  soul_nova(k, fx) {
    if (k < 11) for (let i = 0; i < 6; i++) { const a = Math.random() * 2 * Math.PI, r = 2 + Math.random(), p = [Math.cos(a) * r, 0.4 + Math.random() * 1.6, Math.sin(a) * r]; fx.emit('end_rod', p, 0, -p[0], 1.2 - p[1], -p[2], 0.1); }
    if (k < 11 && k % 3 === 0) fx.emit('sculk_soul', [0, 1.2, 0], 3, 0.3, 0.3, 0.3, 0.01);
    if (k === 12) {
      const at = U(0, 4, -8);
      fx.emit('sonic_boom', [0, 0.6, 0], 1, 0, 0, 0, 0); fx.emit('explosion', [0, 0.6, 0], 3, 0.6, 0.2, 0.6, 0); fx.emit('sculk_charge_pop', at, 4, 0.2, 0, 0.2, 0);
      for (let i = 0; i < 32; i++) { const a = (i * Math.PI) / 16, o = [Math.cos(a), 0, Math.sin(a)];
        fx.emit('soul_fire_flame', [o[0] * 0.5, 0.5, o[2] * 0.5], 0, o[0], 0.05, o[2], 0.55);
        fx.emit('soul', [o[0] * 0.5, 1, o[2] * 0.5], 0, o[0], 0.15, o[2], 0.4);
        fx.emit('cloud', [o[0] * 0.6, 0.15, o[2] * 0.6], 0, o[0], 0.02, o[2], 0.45); }
      for (let r = 1; r <= 3; r++) for (let i = 0; i < r * 8; i++) { const a = (i * 2 * Math.PI) / (r * 8); fx.emit('block', [Math.cos(a) * r, 0.1, Math.sin(a) * r], 1, 0.08, 0.05, 0.08, 0, { color: Math.random() < 0.5 ? '#0f4d55' : '#1a1a20' }); }
      fx.emit('white_ash', [0, 1, 0], 80, 1.5, 0.8, 1.5, 0.03);
    }
    if (k > 12 && k < 22 && k % 2 === 0) for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + k, r = 0.3 * (k - 12); fx.emit('soul_fire_flame', [Math.cos(a) * r, 0.1, Math.sin(a) * r], 0, 0, 1, 0, 0.03); }
  },
  // меч встаёт поперёк груди (искры сходятся к клинку) → удар: искры, вспышка, кольцо на знаке
  block(k, fx) {
    if (k >= 2 && k <= 8 && k % 2 === 0) for (let i = 0; i < 3; i++) fx.emit('end_rod', [(Math.random() - 0.5) * 1.3, 1.5, -0.62], 0, 0, 1, 0, 0.01);
    if (k === 9) { impact(fx, [0, 1.5, -0.8]); fx.emit('sweep_attack', [0, 1.5, -0.9], 1, 0, 0, 0, 0); fx.emit('sculk_charge_pop', [0, 0.1, 0], 2, 0.3, 0, 0.3, 0); }
    if (k > 9 && k < 13) fx.emit('crit', [0, 1.5, -0.8], 2, 0.3, 0.05, 0.05, 0.15);
  },
  block_hold(k, fx) {
    sigilGlow(fx, k, 8, 2);
    if (k % 4 === 0) fx.emit('end_rod', [(Math.random() - 0.5) * 1.3, 1.5, -0.62], 0, 0, 1, 0, 0.008);  // клинок искрит
    if (k % 6 === 3) for (const P of [[12, 22, -12], [-12, 22, -12], [0, 14, -12]]) fx.emit('sculk_soul', U(...P), 1, 0.08, 0.08, 0.05, 0.004);
  },
  block_hit(k, fx) {
    if (k === 1) { impact(fx, [0, 1.45, -0.8]); fx.emit('sweep_attack', [0, 1.45, -0.9], 1, 0, 0, 0, 0); fx.emit('sculk_charge_pop', [0, 0.1, 0], 2, 0.3, 0, 0.3, 0); }
    if (k > 1 && k < 5) fx.emit('crit', [0, 1.45, -0.8], 2, 0.3, 0.05, 0.05, 0.15);
  },
  // взмах снизу-справа вверх-влево: след искр по дуге, отбитый удар — вспышка
  parry(k, fx) {
    if (k >= 3 && k <= 5) trail(fx, 'end_rod', [0.7, 1.0, -0.55], [-0.25, 1.8, -0.75], 6, 0.04);
    if (k === 5) { fx.emit('sweep_attack', [0.1, 1.5, -0.9], 1, 0, 0, 0, 0); impact(fx, [-0.3, 1.85, -0.85]); fx.emit('gust', [-0.3, 1.8, -1], 1, 0, 0, 0, 0); }
    if (k > 5 && k < 9) fx.emit('crit', [-0.3, 1.85, -0.85], 2, 0.2, 0.2, 0.1, 0.2);
  },
  // пила: над головой меч раскручивается в вихре искр → срыв с хлопком → концы клинка режут круги пламенем,
  // под кругом поднимается пыль скалка → меч возвращается в руку со звоном
  blade_orbit(k, fx) {
    const t = k * TICK, B = ORBIT_FX.blade(t), e = ORBIT_FX.spinEnv(t);
    if (t < 0.5) { fx.emit('enchant', B.c, 3, 0.3, 0.1, 0.3, 0.4); if (k % 2 === 0) { fx.emit('end_rod', B.a, 1, 0.02, 0.02, 0.02, 0.01); fx.emit('end_rod', B.b, 1, 0.02, 0.02, 0.02, 0.01); } }
    if (k === 11) { fx.emit('sweep_attack', B.c, 2, 0.3, 0.1, 0.3, 0); fx.emit('soul', B.c, 10, 0.3, 0.2, 0.3, 0.05); fx.emit('sculk_charge_pop', B.c, 0); }
    if (e > 0.3) {
      for (const p of [B.a, B.b]) fx.emit('soul_fire_flame', p, 2, 0.04, 0.04, 0.04, 0.005);
      if (k % 3 === 0) fx.emit('sweep_attack', B.c, 1, 0, 0, 0, 0);
      if (k % 2 === 0) fx.emit('end_rod', B.a, 1, 0.05, 0.02, 0.05, 0.01);
      if (k % 4 === 0) { const g = [B.c[0], 0.05, B.c[2]]; fx.emit('block', g, 3, 0.25, 0.02, 0.25, 0.04, { color: '#0f4d55' }); fx.emit('sculk_soul', g, 1, 0.2, 0, 0.2, 0.01); }
    }
    if (k === 49) { impact(fx, B.c); fx.emit('soul_fire_flame', B.c, 8, 0.15, 0.1, 0.15, 0.03); }
  },
  // меч вонзается перед личем → души ныряют в знак → шесть душ вырываются и кружат над головой
  soul_summon(k, fx) {
    const t = k * TICK, plant = U(0, 1, -12.5);
    if (k === 16) { impact(fx, plant); for (const c of ['#3b3b3b', '#0f4d55']) fx.emit('block', plant, 5, 0.2, 0.1, 0.2, 0.06, { color: c }); fx.emit('sculk_charge_pop', [0, 0.1, 0], 3, 0.4, 0, 0.4, 0); }
    if (k > 16 && k < 44 && k % 3 === 0) fx.emit('soul_fire_flame', plant, 2, 0.15, 0.05, 0.15, 0.02);
    if (k >= 16 && k < 27) fx.emit('sculk_soul', U(0, 3, -10), 2, 0.2, 0.1, 0.2, 0.01);
    if (k === 29) { fx.emit('soul', [0, 0.3, 0], 20, 0.4, 0.2, 0.4, 0.08); fx.emit('sonic_boom', [0, 0.2, 0], 1, 0, 0, 0, 0); }
    if (k >= 29 && k < 42) for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 3 * Math.PI * segT(t, 1.45, 2.1); fx.emit('soul_fire_flame', U(8 * Math.cos(a), 40, 8 * Math.sin(a)), 1, 0.03, 0.03, 0.03, 0.005); }
    if (k >= 42 && k < 50 && k % 2 === 0) fx.emit('sculk_soul', [0, 0.2, 0], 3, 0.5, 0.1, 0.5, 0.01);
  },
  // хватка: две души летят к игроку (~3 блока впереди) и держат его — пламя и пепел вокруг; третья бьёт —
  // искры на каждом ударе, добивающий — вспышка и кольцо
  soul_barrage(k, fx) {
    const T = U(0, 16, -44), t = k * TICK, hits = [0.95, 1.3, 1.65, 2.1];
    if (k < 9) for (const [i, x] of [[0, 12], [1, -12]]) fx.emit('soul_fire_flame', lerpP(U(...SOUL_P[i]), U(x, 16, -44), k / 9), 2, 0.05, 0.05, 0.05, 0.01);
    if (k >= 9 && k < 47) { for (const x of [12, -12]) fx.emit('soul_fire_flame', U(x * 0.7, 16, -44), 1, 0.08, 0.3, 0.15, 0.01); if (k % 3 === 0) fx.emit('sculk_soul', T, 2, 0.2, 0.4, 0.2, 0.005); }
    if (k === 12) fx.emit('sculk_charge_pop', T, 2, 0.1, 0.2, 0.1, 0);
    hits.forEach((h, n) => {
      const kh = Math.round((h + 0.08) * 20), at = U(0, 22, -40);
      if (k === kh) { impact(fx, at); if (n === hits.length - 1) { fx.emit('sonic_boom', at, 1, 0, 0, 0, 0); fx.emit('explosion', at, 1, 0, 0, 0, 0); fx.emit('soul', T, 12, 0.3, 0.4, 0.3, 0.05); } }
      if (n === hits.length - 1 && t > h - 0.3 && t < h) fx.emit('enchant', U(0, 30, -31), 4, 0.2, 0.2, 0.2, 0.3);
    });
  },
  // вихрь: кольцо душ растёт с 3 до 15 и с ~1.3 до ~4 блоков (те же формулы, что VORTEX в анимации) — пламя за каждой
  // душой, вспышка, когда из знака встаёт новая; на разлёте — звуковое кольцо и души во все стороны
  soul_vortex(k, fx) {
    const t = k * TICK, V = VORTEX_FX, n = V.count(t);
    if (t <= V.burst) for (let i = 0; i < 15; i++) {
      if (t < V.arrive(i)) continue;
      const p = U(...V.at(t, i)); fx.emit('soul_fire_flame', p, 1, 0.04, 0.04, 0.04, 0.005);
      if (Math.abs(t - V.arrive(i)) < 1e-6 && i >= 3) { fx.emit('sculk_charge_pop', [0, 0.1, 0], 0); fx.emit('soul', [0, 0.3, 0], 4, 0.2, 0.1, 0.2, 0.03); }
    }
    if (t <= V.burst && k % 4 === 0) { const R = V.radius(t) / 16; for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 + t; fx.emit('dust', [Math.cos(a) * R, 0.1, Math.sin(a) * R], 1, 0, 0, 0, 0, { color: TEAL, scale: 1 + n / 15 }); } }
    if (k > 8 && t <= V.burst && k % 3 === 0) fx.emit('white_ash', [0, 1.2, 0], 6 + n, 0.6, 0.5, 0.6, 0.03);
    if (k === Math.round(V.burst * 20)) {
      fx.emit('sonic_boom', [0, 1.2, 0], 1, 0, 0, 0, 0); fx.emit('explosion', [0, 0.8, 0], 2, 0.4, 0.2, 0.4, 0);
      for (let i = 0; i < 15; i++) { const a = V.angle(V.burst, i), p = U(...V.at(V.burst, i)); fx.emit('soul', p, 4, 0.1, 0.1, 0.1, 0.03); fx.emit('soul_fire_flame', p, 0, Math.cos(a), 0.3, Math.sin(a), 0.6); fx.emit('gust', p, 0, 0, 0, 0, 0); }
    }
    if (k > Math.round(V.burst * 20) && k < Math.round(V.burst * 20) + 8) for (let i = 0; i < 15; i++) { const a = V.angle(V.burst, i), q = (k - V.burst * 20) / 10, R = V.radius(V.burst) + 70 * q; fx.emit('soul_fire_flame', U(R * Math.cos(a), 16 + 24 * q, R * Math.sin(a)), 1, 0.05, 0.05, 0.05, 0.01); }
  },
  // души летят к цели и тянут из неё алую жизнь — струйки текут к груди лича → души входят в грудь → вспышка
  soul_drain(k, fx) {
    const far = [[4, 12, -22], [-4, 12, -22], [0, 19, -24]].map((p) => U(...p)), chest = U(0, 20, -3);
    if (k < 10) SOUL_P.forEach((P, i) => fx.emit('soul_fire_flame', lerpP(U(...P), far[i], k / 10), 1, 0.04, 0.04, 0.04, 0.005));
    if (k >= 10 && k < 34) for (const f of far) { const d = chest.map((v, i) => v - f[i]); fx.emit('dust', lerpP(f, chest, Math.random() * 0.3), 0, d[0], d[1], d[2], 0.07, { color: Math.random() < 0.5 ? '#c23b3b' : '#7a1f1f', scale: 1.2 }); }
    if (k >= 34 && k < 48 && k % 2 === 0) fx.emit('enchant', chest, 6, 0.3, 0.3, 0.3, 0.3);
    if (k === 48) { fx.emit('sculk_charge_pop', chest, 3, 0.1, 0.1, 0.1, 0); fx.emit('heart', U(0, 34, -3), 3, 0.3, 0.1, 0.3, 0); }
    if (k === 52) fx.emit('soul', chest, 10, 0.3, 0.3, 0.3, 0.05);
  },
  // вдох — искры тянутся к лицу → крик: звуковая волна, души сбиваются в облако → облако медленно плывёт вперёд ~12 блоков:
  // клубится пеплом и душами, втягивает всё вокруг (струи к центру) → рассеивается вспышкой
  soul_wail(k, fx) {
    const t = k * TICK, face = U(0, 29, -7);
    const cen = (tt) => { const p = segT(tt, 0.85, 3.9), z = -18 + (-200 + 18) * (0.55 * p + 0.45 * eInT(p)); return U(Math.sin(2 * Math.PI * 0.4 * tt) * 4, 24 + 2 * Math.sin(2 * Math.PI * 0.7 * tt), z); };
    if (k >= 10 && k < 17) for (let i = 0; i < 6; i++) { const a = Math.random() * 2 * Math.PI, r = 1.2, p = [face[0] + Math.cos(a) * r, face[1] + Math.sin(a) * r * 0.6, face[2] - 0.5]; fx.emit('end_rod', p, 0, face[0] - p[0], face[1] - p[1], face[2] - p[2], 0.08); }
    if (k === 17) { fx.emit('sonic_boom', U(0, 28, -16), 1, 0, 0, 0, 0); fx.emit('gust', U(0, 28, -14), 2, 0.3, 0.3, 0.1, 0); }
    if (k >= 17 && k < 78) {
      const c = cen(t), R = (5 + 5 * segT(t, 0.85, 3.9)) / 16 + 0.3;
      fx.emit('sculk_soul', c, 3, R, R * 0.6, R, 0.02); fx.emit('white_ash', c, 10, R * 1.4, R, R * 1.4, 0.05);
      if (k % 2 === 0) fx.emit('soul', c, 2, R, R * 0.7, R, 0.02);
      for (let i = 0; i < 3; i++) { const a = Math.random() * 2 * Math.PI, d = R * 2.5, p = [c[0] + Math.cos(a) * d, Math.max(0.1, c[1] - 0.8 + Math.random() * 1.6), c[2] + Math.sin(a) * d]; fx.emit('soul_fire_flame', p, 0, c[0] - p[0], c[1] - p[1], c[2] - p[2], 0.12); }   // втягивает
      if (k % 4 === 0) fx.emit('campfire_cosy_smoke', [c[0], 0.1, c[2]], 2, R, 0.05, R, 0.02);   // пыль по земле под облаком
      if (k < 70) fx.emit('white_ash', face, 3, 0.4, 0.3, 0.3, 0.05);
    }
    if (k === 78) { const c = cen(3.9); fx.emit('soul', c, 24, 0.9, 0.6, 0.9, 0.08); fx.emit('sculk_charge_pop', c, 4, 0.5, 0.3, 0.5, 0); fx.emit('end_rod', c, 16, 0.6, 0.4, 0.6, 0.12); }
    if (k >= 86 && k < 92) for (const P of SOUL_P.slice(0, 3)) fx.emit('soul_fire_flame', U(...P), 1, 0.12, 0.12, 0.12, 0.01);
  },
  // душа копится в левой ладони → бросок → летит вперёд, оставляя след
  soul_bolt(k, fx) {
    const H = U(-8, 21, -12), H3 = U(-6.5, 26, -14), F = U(-3, 22, -100), t = k * TICK;
    if (k >= 4 && k < 14) for (let i = 0; i < 4; i++) { const a = Math.random() * 2 * Math.PI, p = [H[0] + Math.cos(a) * 0.6, H[1] + Math.sin(a) * 0.6, H[2]]; fx.emit('soul_fire_flame', p, 0, H[0] - p[0], H[1] - p[1], H[2] - p[2], 0.08); }
    if (k === 19) { fx.emit('gust', H3, 1, 0, 0, 0, 0); fx.emit('sculk_charge_pop', H3, 0); }
    if (k > 19 && k <= 27) trail(fx, 'soul_fire_flame', lerpP(H3, F, segT(t - TICK, 0.95, 1.35)), lerpP(H3, F, segT(t, 0.95, 1.35)), 6);
    if (k === 27) fx.emit('soul', F, 10, 0.2, 0.2, 0.2, 0.04);
  },
  // шесть душ проявляются веером над личем → разворачиваются к цели → летят по одной, оставляя след
  soul_volley(k, fx) {
    const t = k * TICK;
    for (let i = 0; i < 6; i++) {
      const a = ((-75 + 30 * i) * Math.PI) / 180, S = [16 * Math.sin(a), 34 + 10 * Math.cos(a), 5], T = [S[0] * 0.4, 14, -110];
      const t0 = 0.08 * i, tf = 1.45 + 0.13 * [0, 2, 4, 5, 3, 1][i];
      if (t >= t0 && t < t0 + 0.4 && k % 2 === 0) fx.emit('enchant', U(...S), 3, 0.15, 0.15, 0.15, 0.2);
      if (t >= t0 + 0.4 && t < tf && k % 4 === i % 4) fx.emit('end_rod', U(...S), 1, 0.05, 0.05, 0.05, 0.005);
      if (Math.abs(t - tf) < 1e-6) fx.emit('sculk_charge_pop', U(...S), 0);
      if (t > tf && t <= tf + 0.3 + 1e-6) { const d = T.map((v, j) => v - S[j]), L = Math.hypot(...d), u = d.map((v) => (v / L) * 120), at = (tt) => U(...S.map((v, j) => v + u[j] * eInT(segT(tt, tf, tf + 0.3)))); trail(fx, 'soul_fire_flame', at(t - TICK), at(t), 5); }
    }
  },
  // луч в три стадии (те же времена, что BEAM3 в анимации): на каждой стадии — вспышка, звуковое кольцо, луч гуще,
  // длиннее и шире разбрасывает искры; на третьей — пламя у цели и дым из-под лича от отдачи
  soul_beam(k, fx) {
    const t = k * TICK, Rc = U(0, 21, -12), ST = [[0.9, 1.9, 0.7, 2.2], [1.9, 2.9, 1.5, 2.6], [2.9, 4.0, 2.7, 3.0]];
    if (k >= 4 && k < 18) for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + k * 0.5; fx.emit('soul_fire_flame', [Rc[0] + Math.cos(a) * 0.31, Rc[1] + Math.sin(a) * 0.31, Rc[2]], 1, 0.02, 0.02, 0.02, 0.005); }
    if (k >= 8 && k < 18) fx.emit('enchant', Rc, 5, 0.3, 0.3, 0.2, 0.4);
    ST.forEach(([a, b, th, L], n) => {
      const len = (48 * L) / 16, w = (th * 2) / 16;
      if (k === Math.round(a * 20)) {
        fx.emit('sonic_boom', Rc, 1, 0, 0, 0, 0); fx.emit('gust', U(0, 21, -8), 1 + n, 0.2, 0.2, 0.1, 0); fx.emit('sculk_charge_pop', Rc, 1 + n, 0.1, 0.1, 0.05, 0);
        if (n) fx.emit('explosion', U(0, 21, -16), n, 0.1, 0.1, 0.1, 0);
        fx.emit('sculk_charge_pop', [0, 0.1, 0], 2 + n, 0.3, 0, 0.3, 0);
      }
      if (t < a || t >= b) return;
      for (let i = 0; i < 5 + 5 * n; i++) fx.emit(i % 3 ? 'soul_fire_flame' : 'end_rod', [(Math.random() - 0.5) * w * 1.5, 21 / 16 + (Math.random() - 0.5) * w * 1.5, -7 / 16 - Math.random() * len], 0, (Math.random() - 0.5) * (0.3 + 0.4 * n), (Math.random() - 0.5) * (0.3 + 0.4 * n), -1, 0.02 + 0.02 * n);
      if (n >= 1 && k % (4 - n) === 0) fx.emit('crit', [0, 21 / 16, -7 / 16 - len], 4 * n, 0.2, 0.2, 0.2, 0.2);           // брызги у конца луча
      if (n === 2) { fx.emit('soul', [0, 1, -7 / 16 - len], 2, 0.3, 0.3, 0.3, 0.05); if (k % 3 === 0) fx.emit('campfire_cosy_smoke', [0, 0.2, 0.4], 2, 0.3, 0.05, 0.2, 0.03); }
      if (k % (6 - 2 * n) === 0) fx.emit('sculk_charge_pop', Rc, 0);
    });
    if (k === 80) fx.emit('soul', Rc, 12, 0.3, 0.3, 0.3, 0.05);                                                                // луч гаснет
  },
  // поток: у ладоней копится свечение; каждая из 18 душ — вспышка при вылете и след по своему направлению
  soul_stream(k, fx) {
    const t = k * TICK, S = U(0, 21, -13);
    if (k >= 6 && k < 17) fx.emit('enchant', S, 5, 0.25, 0.25, 0.2, 0.35);
    if (k >= 17 && k < 52 && k % 2 === 0) fx.emit('end_rod', S, 2, 0.1, 0.1, 0.05, 0.02);
    for (const sh of STREAM_SHOTS) {
      if (Math.abs(t - sh.t) < 1e-6) { fx.emit('sculk_charge_pop', S, 0); fx.emit('soul_fire_flame', S, 3, 0.05, 0.05, 0.05, 0.03); }
      if (t > sh.t && t <= sh.t + 0.35 + 1e-6) { const at = (tt) => S.map((v, j) => v + (sh.d[j] * (2 + 118 * eInT(segT(tt, sh.t, sh.t + 0.35)))) / 16); trail(fx, 'soul_fire_flame', at(t - TICK), at(t), 4, 0.02); }
    }
  },
};

/* ----- Лич Бездны, стадии 2 и 3 (abyss_lich_2 — фиолетовая, abyss_lich_3 — алая; styles/examples/abyss_lich_stage*.mjs).
   Атаки 1-й стадии — те же эффекты, ускоренные как анимации (speed — во сколько раз короче, см. abyss_lich_anims.mjs) и
   перекрашенные: бирюзовые частицы заменены фиолетовыми / алыми частицами Minecraft. Новые атаки — свои эффекты ниже. */
const STAGE_FX = {
  2: { speed: 0.8, hue: 280, col: '#b46cff', deep: '#3a1a66', kinds: { soul_fire_flame: 'dragon_breath', end_rod: 'reverse_portal', soul: 'witch', sculk_soul: 'portal', enchanted_hit: 'witch' } },
  3: { speed: 0.72, hue: 356, col: '#ff4a3a', deep: '#5a0c12', kinds: { soul_fire_flame: 'flame', end_rod: 'lava', soul: 'crimson_spore', sculk_soul: 'flame', enchanted_hit: 'crit' } },
};
const STAGE_KEEP = ['idle', 'walk', 'death', 'spawn', 'block_hold'];
// агрессивные версии ударов 1-й стадии (как в abyss_lich_stage_anims.mjs): копии снарядов веером (yaw°, c — копия: у самого лича
// не повторяется), круги шире (s — во сколько раз дальше от оси), m — зеркально (второй меч), sweep — луч водится по сторонам
// души-спираль вдоль луча 3-й стадии (как HELIX в abyss_lich_stage_anims.mjs), пиксели модели
const HELIX = (T, i) => {
  if (T < 0.9 || T > 4.4) return null;
  const n = T < 1.9 ? 0 : T < 2.9 ? 1 : 2, Lb = 48 * [2.2, 2.6, 3.0][n] * 1.25, u = (((0.9 * (T - 0.9) + i / 12) % 1) + 1) % 1, r = 11 + 4 * n, th = ((i % 3) * 2 * Math.PI) / 3 + 10 * u + 6 * T;
  const q = segT(T, 4.0, 4.4), R = r + 40 * eOutT(q);
  return { p: [R * Math.cos(th), 21 + R * Math.sin(th), -12 - u * Lb], q };
};
const BEAM_AIM2 = (T) => {   // как в abyss_lich_stage_anims.mjs: столб в небо → рубит вниз → зигзаг по земле
  const mixT = (a, b, p) => a + (b - a) * p;
  const pitch = T < 1.9 ? 80 * smT(segT(T, 0.8, 1.0)) : T < 2.15 ? mixT(80, -9, eInT(segT(T, 1.9, 2.15))) : -9 * (1 - smT(segT(T, 4.0, 4.4)));
  const yaw = 35 * Math.sin((2 * Math.PI * (T - 2.9)) / 0.55) * smT(segT(T, 2.9, 3.0)) * (1 - smT(segT(T, 3.9, 4.0)));
  return [pitch, yaw];
};
const VSW = (T) => { const e = smT(segT(T, 0.5, 0.9)) * (1 - smT(segT(T, 4.4, 4.8))), ph = -2 * Math.PI * 1.2 * T, R = 44; return { e, ph, C: [R * Math.cos(ph), 24 + 4 * Math.sin(2 * ph), R * Math.sin(ph)] }; };
const OVERLOAD = (T) => 1 + 1.2 * smT(segT(T, 3.5, 3.95)) * (1 - smT(segT(T, 4.0, 4.15)));
// точка луча: от пивота [0, 21, −7] вперёд на d пикселей, с поворотом (pitch, yaw) — в блоках
const beamPt = (pitch, yaw, d, z0 = -7) => { const p = (pitch * Math.PI) / 180, y = (yaw * Math.PI) / 180, h = -Math.cos(p) * d; return U(h * Math.sin(y), 21 + Math.sin(p) * d, z0 + h * Math.cos(y)); };
const BEAM_SWEEP = (T) => 25 * Math.sin((2 * Math.PI * (T - 0.9)) / 3.1) * smT(segT(T, 0.9, 1.3)) * (1 - smT(segT(T, 3.8, 4.2)));
const STAGE_AGGR = {
  2: { sword_throw: [{ s: 1.35 }], blade_orbit: [{ s: 1.25 }], soul_summon: [{}, { yaw: 30, c: 1 }], soul_barrage: [{}, { yaw: 14, c: 1 }], soul_vortex: [{ s: 1.15 }, { mz: 1, s: 0.6, dy: 10 / 16 }], soul_wail: [{ yaw: -18 }, { yaw: 18, c: 1 }],
    soul_drain: [{}, { yaw: 35, c: 1 }, { yaw: -35, c: 1 }], soul_bolt: [{}, { yaw: 18, c: 1 }, { yaw: -18, c: 1 }], soul_volley: [{}, { yaw: 10, c: 1 }], soul_stream: [{ yaw: -8 }, { yaw: 8, c: 1 }], soul_beam: [{ aim: 1 }] },
  3: { sword_throw: [{ s: 1.2 }, { s: 1.2, m: 1 }], blade_orbit: [{ s: 1.15 }, { s: 1.15, m: 1 }], soul_summon: [{}, { yaw: 30, c: 1 }], soul_barrage: [{}, { yaw: 14, c: 1 }, { yaw: -14, c: 1 }],
    soul_vortex: [{ s: 1.15 }, { mz: 1, s: 1.5, dy: 2 / 16, tilt: 20 }], soul_drain: [{}, { yaw: 35, c: 1 }, { yaw: -35, c: 1 }, { yaw: 60, c: 1 }, { yaw: -60, c: 1 }], soul_wail: [{}, { yaw: 28, c: 1 }, { yaw: -28, c: 1 }],
    soul_bolt: [{}, { yaw: 15, c: 1 }, { yaw: -15, c: 1 }, { yaw: 30, c: 1 }, { yaw: -30, c: 1 }], soul_volley: [{ yaw: -8 }, { yaw: 8, c: 1 }], soul_stream: [{ yaw: -14 }, { yaw: 14, c: 1 }],
    soul_beam: [{ sweep: 1, s: 1.25 }] },
};
const aggrEmit = (p, x, T) => {
  const yaw = ((x.yaw || 0) + (x.sweep ? BEAM_SWEEP(T) : 0)) * Math.PI / 180, co = Math.cos(yaw), si = Math.sin(yaw);
  const R = (a, b) => [a * co + b * si, -a * si + b * co];
  return { emit: (kind, at, c, dx, dy, dz, sp, o) => {
    let [ax, ay, az] = at; const d = Math.hypot(ax, az);
    if (x.c && d < 0.6) return;                                          // копия снаряда: у рук лича частицы не повторять
    if (x.s) { const g = Math.min(1, d / 0.75) * (x.s - 1); ax += g * ax; az += g * az; }
    if (x.m) { ax = -ax; if (c === 0) dx = -dx; }
    if (x.mz) { az = -az; if (c === 0) dz = -dz; }
    if (x.dy) ay += x.dy;
    if (x.tilt) ay += Math.tan((x.tilt * Math.PI) / 180) * ax;
    if (x.aim) {   // луч стадии 2: поворот вокруг начала луча
      const [pi, yw] = BEAM_AIM2(T), a = (pi * Math.PI) / 180, b = (yw * Math.PI) / 180, P0 = [0, 21 / 16, -7 / 16];
      const Rv = (v) => { const y1 = v[1] * Math.cos(a) - v[2] * Math.sin(a), z1 = v[1] * Math.sin(a) + v[2] * Math.cos(a); return [v[0] * Math.cos(b) + z1 * Math.sin(b), y1, -v[0] * Math.sin(b) + z1 * Math.cos(b)]; };
      [ax, ay, az] = Rv([ax - P0[0], ay - P0[1], az - P0[2]]).map((v, i) => v + P0[i]); if (c === 0) [dx, dy, dz] = Rv([dx, dy, dz]);
    }
    [ax, az] = R(ax, az); if (c === 0) [dx, dz] = R(dx, dz);
    p.emit(kind, [ax, ay, az], c, dx, dy, dz, sp, o);
  } };
};
const hueShift = (hex, hue) => {
  const c = new THREE.Color(hex), h = {}; c.getHSL(h);
  if (h.h * 360 > 160 && h.h * 360 < 225 && h.s > 0.2) c.setHSL(((hue + (h.h * 360 - 195) * 0.3) % 360) / 360, h.s, h.l);
  return '#' + c.getHexString();
};
const stageWrap = (n) => {
  const S = STAGE_FX[n], out = {};
  for (const [name, fn] of Object.entries(EFFECTS.abyss_lich)) {
    const F = STAGE_KEEP.includes(name) ? 1 : S.speed;
    out[name] = (k, fx) => {
      const p = { emit: (kind, at, c, dx, dy, dz, sp, o = {}) => fx.emit(S.kinds[kind] || kind, at, c, dx, dy, dz, sp,
        { ...o, color: o.color ? hueShift(o.color, S.hue) : ['sonic_boom', 'sculk_charge_pop'].includes(kind) || (kind === 'enchanted_hit' && n === 3) ? S.col : undefined }) };
      const tr = STAGE_AGGR[n][name] || [{}];
      for (let j = Math.ceil(k / F - 1e-9); j < (k + 1) / F - 1e-9; j++) for (const x of tr) fn(j, x.yaw || x.s || x.m || x.mz || x.sweep || x.aim ? aggrEmit(p, x, j * TICK) : p);
    };
  }
  return out;
};
// удар о землю в цвете стадии
const stageHit = (fx, S, at, R = 2) => {
  fx.emit('explosion', [at[0], 0.4, at[2]], 2, 0.4, 0.15, 0.4, 0); fx.emit('sonic_boom', [at[0], 0.6, at[2]], 1, 0, 0, 0, 0, { color: S.col });
  fx.emit('sculk_charge_pop', [at[0], 0.15, at[2]], 3, 0.3, 0, 0.3, 0, { color: S.col });
  for (let r = 1; r <= R; r++) for (let i = 0; i < r * 8; i++) { const a = (i * 2 * Math.PI) / (r * 8); fx.emit('block', [at[0] + Math.cos(a) * r * 0.6, 0.1, at[2] + Math.sin(a) * r * 0.6], 1, 0.08, 0.05, 0.08, 0, { color: Math.random() < 0.5 ? S.deep : '#1a1a20' }); }
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; fx.emit('cloud', [at[0], 0.15, at[2]], 0, Math.cos(a), 0.02, Math.sin(a), 0.3); }
};
const ringOf = (fx, kind, c, r, n, y = 0.1, o) => { for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; fx.emit(kind, [c[0] + Math.cos(a) * r, y, c[2] + Math.sin(a) * r], 1, 0.03, 0.03, 0.03, 0.005, o); } };

const BEAM2_BASE = (() => stageWrap(2).soul_beam)();
EFFECTS.abyss_lich_2 = {
  ...stageWrap(2),
  // луч-разлом: столб в небо (порталы сыплются сверху) → удар о землю → зигзагом по земле: борозда из взрывов и порталов
  soul_beam(k, fx) {
    BEAM2_BASE(k, fx);
    const S = STAGE_FX[2], T = (k * TICK) / S.speed, [pi, yw] = BEAM_AIM2(T), hit = (n) => T * 20 >= n && T * 20 - 20 * TICK / S.speed < n;
    if (T > 1.0 && T < 1.9 && k % 2 === 0) { fx.emit('reverse_portal', U(0, 140, -10), 4, 0.4, 0.4, 0.4, 0.05); fx.emit('portal', U(0, 90, -10), 6, 0.3, 2, 0.3, 0.3); }
    if (hit(43)) { const g = beamPt(-9, 0, 133); stageHit(fx, S, g, 3); }
    if (T > 2.15 && T < 4.0) { const g = beamPt(-9, yw, 133); fx.emit('dragon_breath', [g[0], 0.15, g[2]], 3, 0.2, 0.05, 0.2, 0.02); if (k % 2 === 0) fx.emit('explosion', [g[0], 0.3, g[2]], 1, 0.1, 0.05, 0.1, 0); fx.emit('block', [g[0], 0.1, g[2]], 2, 0.2, 0.05, 0.2, 0.1, { color: S.deep }); }
  },
  // превращение: тьма стягивается к личу → крик: волна, рога и кольцо проявляются в искрах
  spawn(k, fx) {
    const S = STAGE_FX[2], chest = U(0, 20, -3);
    if (k < 20) for (let i = 0; i < 4; i++) { const a = Math.random() * 2 * Math.PI, r = 1.6, p = [Math.cos(a) * r, 0.2 + Math.random() * 2.2, Math.sin(a) * r]; fx.emit('portal', p, 0, chest[0] - p[0], chest[1] - p[1], chest[2] - p[2], 0.1); }
    if (k >= 11 && k < 25) for (const x of [4, -4]) fx.emit('reverse_portal', U(x * 1.3, 42, 0), 2, 0.05, 0.08, 0.05, 0.02);
    if (k === 21) { fx.emit('sonic_boom', U(0, 30, -4), 1, 0, 0, 0, 0, { color: S.col }); fx.emit('witch', chest, 16, 0.6, 0.6, 0.6, 0.1); ringOf(fx, 'dragon_breath', [0, 0, 0], 1.6, 20, 0.2); }
    if (k >= 21 && k < 34) for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + k * 0.4; fx.emit('dragon_breath', U(10 * Math.cos(a), 31 + 10 * Math.sin(a), 8), 1, 0.02, 0.02, 0.02, 0.005); }
    if (k >= 22 && k < 50 && k % 3 === 0) fx.emit('portal', U(0, 30, 0), 4, 0.6, 0.6, 0.6, 0.05);
  },
  // два косых удара — дуги пламени → выпад: серп летит вперёд, за ним — шлейф
  rift_slash(k, fx) {
    const t = k * TICK, S = STAGE_FX[2];
    if (k === 7 || k === 12) { const s = k === 7 ? 1 : -1; trail(fx, 'dragon_breath', U(s * 10, 38, -6), U(-s * 10, 8, -14), 14, 0.04); fx.emit('sweep_attack', U(0, 22, -14), 1, 0, 0, 0, 0); fx.emit('witch', U(0, 22, -14), 6, 0.3, 0.3, 0.2, 0.1); }
    if (k === 14) { fx.emit('sonic_boom', U(0, 18, -19), 1, 0, 0, 0, 0, { color: S.col }); fx.emit('sculk_charge_pop', U(0, 18, -19), 0, 0, 0, 0, 0, { color: S.col }); }
    if (k >= 14 && k <= 29) {
      const f = segT(t, 0.7, 1.45), d = 165 * (0.35 * f + 0.65 * f * f), sc = 0.6 + 1.1 * eOutT(f), c = U(0, 18, -19 - d), a = (35 * Math.PI) / 180;
      for (let u = -1; u <= 1; u += 0.2) { const w = (14 * sc * u) / 16, p = [c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w, c[2] + 0.25 * sc * (1 - u * u)]; fx.emit(Math.abs(u) < 0.5 ? 'dragon_breath' : 'reverse_portal', p, 1, 0.03, 0.03, 0.03, 0.005); }
      if (k % 2 === 0) fx.emit('portal', [c[0], 0.1, c[2] + 0.5], 3, 0.6, 0.05, 0.3, 0.02);
    }
    if (k === 29) { const c = U(0, 18, -184); fx.emit('witch', c, 14, 0.6, 0.4, 0.3, 0.1); fx.emit('portal', c, 20, 0.8, 0.5, 0.4, 0.1); }
  },
  // закручивается и исчезает в вихре → пусто → падает сверху с рубящим ударом
  blink_strike(k, fx) {
    const S = STAGE_FX[2];
    if (k < 9) for (let i = 0; i < 4; i++) { const a = k * 0.9 + (i * Math.PI) / 2, r = 0.8 * (1 - k / 10); fx.emit('reverse_portal', [Math.cos(a) * r, 0.3 + k * 0.15, Math.sin(a) * r], 1, 0.02, 0.05, 0.02, 0.01); }
    if (k === 9) { fx.emit('sonic_boom', [0, 1.2, 0], 1, 0, 0, 0, 0, { color: S.col }); fx.emit('witch', [0, 1.2, 0], 18, 0.4, 0.8, 0.4, 0.1); fx.emit('portal', [0, 1, 0], 30, 0.5, 0.8, 0.5, 0.2); }
    if (k > 9 && k < 18) fx.emit('portal', [0, 0.1, 0], 2, 0.3, 0.02, 0.3, 0.02);
    if (k >= 18 && k <= 24) trail(fx, 'dragon_breath', U(0, 60, 0), U(0, 30, -4), 6, 0.06);
    if (k === 24) { stageHit(fx, S, U(0, 0, -18.5), 2); fx.emit('sweep_attack', U(0, 10, -16), 2, 0.3, 0.1, 0.1, 0); fx.emit('witch', U(0, 4, -18), 10, 0.4, 0.2, 0.4, 0.1); }
    if (k > 24 && k < 34 && k % 3 === 0) ringOf(fx, 'dragon_breath', U(0, 0, -18.5), 0.4 + (k - 24) * 0.12, 10, 0.15);
  },
};

// стадия 3: формулы мечей twin_tempest и волн judgement повторяют abyss_lich_stage_anims.mjs
const TEMPEST = (() => {
  const env = (t) => smT(segT(t, 0, 0.45)) * (1 - smT(segT(t, 2.5, 3.0))), s = (t) => smT(segT(t, 0.25, 2.6)) * 0.7 + segT(t, 0.25, 2.6) * 0.3;
  const R = (t) => 9.8 + (22 + 14 * smT(segT(t, 0.5, 1.8)) - 9.8) * env(t);
  const blade = (t, P, dir) => { const a0 = Math.atan2(P[2], P[0]), phi = a0 + dir * 4 * Math.PI * s(t), y = 20 + 3 * Math.sin(2 * Math.PI * 1.5 * t + (dir > 0 ? 0 : Math.PI)) + 5 * env(t);
    const c = [R(t) * Math.cos(phi), y, R(t) * Math.sin(phi)], d = [Math.cos(phi) * 14, 0, Math.sin(phi) * 14]; return { c: U(...c), tip: U(c[0] + d[0], y, c[2] + d[2]), end: U(c[0] - d[0], y, c[2] - d[2]) }; };
  return { env, blade };
})();
const BEAM3_BASE = (() => stageWrap(3).soul_beam)();
const VORTEX3_BASE = (() => stageWrap(3).soul_vortex)();
EFFECTS.abyss_lich_3 = {
  ...stageWrap(3),
  // вихрь: два кольца (широкое наклонено) + оба меча кружат внутри с огнём на остриях; на разлёте — огненный взрыв
  soul_vortex(k, fx) {
    VORTEX3_BASE(k, fx);
    const T = (k * TICK) / STAGE_FX[3].speed, { e, ph, C } = VSW(T);
    if (e > 0.3) for (const sx of [1, -1]) { const tip = U(sx * (C[0] + 14 * Math.cos(ph)), C[1], C[2] + 14 * Math.sin(ph)); fx.emit('flame', tip, 2, 0.04, 0.04, 0.04, 0.005); if (k % 3 === 0) fx.emit('sweep_attack', U(sx * C[0], C[1], C[2]), 1, 0, 0, 0, 0); }
    if (T * 20 >= 90 && T * 20 - 20 * TICK / STAGE_FX[3].speed < 90) { fx.emit('explosion', [0, 1.5, 0], 4, 1.5, 0.5, 1.5, 0); ringOf(fx, 'flame', [0, 0, 0], 2, 32, 1.4); fx.emit('lava', [0, 1.5, 0], 24, 1, 0.5, 1, 0.3); }
  },
  // луч: к ускоренному лучу 1-й стадии (толще, длиннее, водится по сторонам) — огонь по спирали душ, удары витков, взрыв в конце
  soul_beam(k, fx) {
    BEAM3_BASE(k, fx);
    const T = (k * TICK) / STAGE_FX[3].speed, yaw = (BEAM_SWEEP(T) * Math.PI) / 180, co = Math.cos(yaw), si = Math.sin(yaw);
    const W = (p) => { const b = U(...p); return [b[0] * co + b[2] * si, b[1], -b[0] * si + b[2] * co]; };
    for (let i = 0; i < 12; i++) { const h = HELIX(T, i); if (!h) continue; if (h.q === 0) { if ((k + i) % 2 === 0) fx.emit('flame', W(h.p), 1, 0.02, 0.02, 0.02, 0.005); } else if (k % 2 === 0) fx.emit('lava', W(h.p), 1, 0.05, 0.05, 0.05, 0.05); }
    const hit = (n) => T * 20 >= n && (T * 20) - 20 * TICK / STAGE_FX[3].speed < n; if (hit(38) || hit(58)) fx.emit('sonic_boom', W([0, 21, -60]), 1, 0, 0, 0, 0, { color: STAGE_FX[3].col });
    if (OVERLOAD(T) > 1.2) { const e2 = W([0, 21, -3]); fx.emit('lava', e2, 2, 0.2, 0.2, 0.2, 0.2); fx.emit('flame', W([0, 21, -3 - 120 * Math.random()]), 4, 0.3, 0.3, 0.3, 0.05); }
    if (hit(80)) { const e = W([0, 21, -230]); fx.emit('explosion', e, 4, 0.8, 0.5, 0.8, 0); fx.emit('lava', e, 20, 0.6, 0.4, 0.6, 0.3); fx.emit('sonic_boom', e, 1, 0, 0, 0, 0, { color: STAGE_FX[3].col }); }
  },
  // вознесение: искры поднимают лича → крик: волна, крылья раскрываются в пламени, загорается сердце, из тени — второй меч
  spawn(k, fx) {
    const S = STAGE_FX[3], chest = U(0, 20.5, -3);
    if (k < 20) { fx.emit('crimson_spore', [0, 0.2, 0], 4, 0.8, 0.1, 0.8, 0.02); if (k % 2 === 0) ringOf(fx, 'flame', [0, 0, 0], 0.9, 8, 0.1); }
    if (k >= 20 && k < 27) fx.emit('lava', chest, 1, 0.05, 0.05, 0.05, 0.1);
    if (k === 26) { fx.emit('sonic_boom', U(0, 30, -4), 1, 0, 0, 0, 0, { color: S.col }); fx.emit('explosion', U(0, 20, 0), 1, 0.2, 0.2, 0.2, 0); ringOf(fx, 'flame', [0, 0, 0], 2, 24, 0.2); }
    if (k >= 25 && k < 35) for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const u = Math.random(); fx.emit('flame', U(s * (4 + 20 * u * Math.cos(0.6)), 30 - 14 * u, 6 + 10 * u * Math.sin(0.6)), 1, 0.03, 0.03, 0.03, 0.01); }
    if (k >= 32 && k < 46) { const a = k * 0.8; fx.emit('flame', U(-9.5 + 3 * Math.cos(a), 20 + (k - 32) * 0.6, -2.5 + 3 * Math.sin(a)), 2, 0.03, 0.03, 0.03, 0.01); }
    if (k >= 28 && k < 60 && k % 4 === 0) fx.emit('crimson_spore', U(0, 26, 0), 6, 1, 0.8, 1, 0.02);
  },
  // два меча режут встречные круги: пламя с концов клинков, под кругом — пепел
  twin_tempest(k, fx) {
    const t = k * TICK; if (TEMPEST.env(t) < 0.3) return;
    for (const [P, dir] of [[[9.5, 20, -2.5], 1], [[-9.5, 20, -2.5], -1]]) {
      const b = TEMPEST.blade(t, P, dir);
      fx.emit('flame', b.tip, 2, 0.04, 0.04, 0.04, 0.005); fx.emit('flame', b.end, 1, 0.04, 0.04, 0.04, 0.005);
      if (k % 3 === 0) fx.emit('sweep_attack', b.c, 1, 0, 0, 0, 0);
      if (k % 4 === 0) fx.emit('block', [b.c[0], 0.05, b.c[2]], 2, 0.2, 0.02, 0.2, 0.04, { color: STAGE_FX[3].deep });
    }
    if (k % 3 === 0) fx.emit('lava', U(0, 22, 0), 1, 0.3, 0.1, 0.3, 0.1);
  },
  // два взмаха крыльями: конус порыва вперёд ~6 блоков, алые споры и пламя несёт ветром
  wing_gale(k, fx) {
    const S = STAGE_FX[3];
    if (k < 15 && k % 2 === 0) for (const s of [1, -1]) fx.emit('crimson_spore', U(s * 16, 30, 10), 3, 0.3, 0.3, 0.2, 0.01);
    for (const b of [17, 28]) if (k === b) {
      fx.emit('sonic_boom', U(0, 22, -16), 1, 0, 0, 0, 0, { color: S.col });
      for (let i = -3; i <= 3; i++) { const a = (i * 12 * Math.PI) / 180, d = [-Math.sin(a), 0.02, -Math.cos(a)]; fx.emit('gust', U(-Math.sin(a) * 20, 20, -Math.cos(a) * 20), 1, 0, 0, 0, 0); for (let j = 0; j < 4; j++) { fx.emit('cloud', U(-Math.sin(a) * 12, 10 + j * 6, -12), 0, d[0], d[1], d[2], 0.9); fx.emit('flame', U(-Math.sin(a) * 12, 12 + j * 5, -12), 0, d[0], d[1], d[2], 0.6); } }
    }
    if (k > 17 && k < 40 && k % 2 === 0) fx.emit('crimson_spore', U(0, 18, -40), 8, 1.2, 0.6, 1.5, 0.15);
  },
  // три удара сердца — алые кольца всё больше → взрыв: огненное кольцо расходится на ~4 блока
  heart_nova(k, fx) {
    const S = STAGE_FX[3], t = k * TICK, chest = U(0, 20.5, -3);
    [12, 22, 31].forEach((b, n) => { if (k === b) { fx.emit('sculk_charge_pop', chest, 0, 0, 0, 0, 0, { color: S.col }); fx.emit('flame', chest, 4 + 4 * n, 0.15, 0.15, 0.1, 0.05 + 0.03 * n); fx.emit('heart', U(0, 30, -3), 1 + n, 0.2, 0.1, 0.2, 0); } });
    if (k > 8 && k < 38) { const a = k * 0.7; for (let i = 0; i < 3; i++) { const r = 1.2 * (1 - (k - 8) / 34), aa = a + (i * 2 * Math.PI) / 3; fx.emit('flame', [chest[0] + Math.cos(aa) * r, chest[1], chest[2] + Math.sin(aa) * r], 1, 0.02, 0.02, 0.02, 0.005); } }
    if (k === 38) { fx.emit('explosion', chest, 3, 0.6, 0.4, 0.6, 0); fx.emit('sonic_boom', [0, 1, 0], 1, 0, 0, 0, 0, { color: S.col }); fx.emit('lava', chest, 20, 0.4, 0.4, 0.4, 0.3); }
    if (k >= 38 && k < 47) ringOf(fx, 'flame', [0, 0, 0], 0.5 + 3.5 * eOutT(segT(t, 1.9, 2.3)), 32, 0.3);
    if (k >= 38 && k < 56 && k % 3 === 0) fx.emit('crimson_spore', [0, 1, 0], 12, 2.5, 1, 2.5, 0.05);
  },
  // взлёт → мечи скрещены над головой и горят → пикирование: удар двумя мечами, две огненные волны по земле
  judgement(k, fx) {
    const S = STAGE_FX[3], t = k * TICK, top = U(0, 82, -3);
    if (k < 16 && k % 2 === 0) fx.emit('flame', [0, 0.2 + k * 0.1, 0], 3, 0.3, 0.1, 0.3, 0.02);
    if (k >= 14 && k < 29) { fx.emit('flame', top, 3, 0.2, 0.3, 0.1, 0.02); fx.emit('enchant', top, 4, 0.6, 0.6, 0.6, 0.4); if (k % 3 === 0) fx.emit('lava', top, 1, 0.1, 0.1, 0.1, 0.1); }
    for (const s of [1, -1]) {
      const hit = U(s * 9, 0, -42);
      if (k >= 29 && k <= 33) trail(fx, 'flame', top, [hit[0], 1, hit[2]], 8, 0.06);
      if (k === 33) { stageHit(fx, S, hit, 2); fx.emit('lava', [hit[0], 0.5, hit[2]], 8, 0.3, 0.2, 0.3, 0.25); }
    }
    if (k >= 33 && k <= 52) for (const yaw of [20, -20]) {
      const f = segT(t, 1.65, 2.6), d = 160 * (0.4 * f + 0.6 * f * f) + 5, a = (yaw * Math.PI) / 180, sc = 0.8 + 1.0 * eOutT(f);
      const c = U(-Math.sin(a) * d, 3, -14 - Math.cos(a) * d);
      for (let u = -1; u <= 1; u += 0.25) { const w = (14 * sc * u) / 16; fx.emit('flame', [c[0] + Math.cos(a) * w, 0.15, c[2] - Math.sin(a) * w], 1, 0.04, 0.05, 0.04, 0.01); }
      if (k % 2 === 0) fx.emit('block', [c[0], 0.1, c[2]], 3, 0.4, 0.05, 0.2, 0.05, { color: Math.random() < 0.5 ? S.deep : '#1a1a20' });
    }
  },
};


/* ----- ближний бой стадий 2 и 3: свои движения (abyss_lich_stage_anims.mjs), тики = время × 20 ----- */
// дуга меча по окружности радиуса R (пиксели) от угла a0 до a1 (градусы, 0 — вправо, −90 — вперёд) на высоте y
const arcFx = (fx, kind, R, a0, a1, y, n = 14, dz = 0) => { for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; fx.emit(kind, U(R * Math.cos(a), y, R * Math.sin(a) + dz), 1, 0.03, 0.03, 0.03, 0.005); } };
Object.assign(EFFECTS.abyss_lich_2, {
  // косой удар → разворот и широкий взмах по кругу
  slash(k, fx) {
    const S = STAGE_FX[2];
    if (k >= 4 && k <= 6) trail(fx, 'dragon_breath', U(12, 38, -6), U(-12, 10, -16), 10, 0.04);
    if (k === 6) { fx.emit('sweep_attack', U(0, 22, -16), 1, 0, 0, 0, 0); fx.emit('witch', U(0, 20, -16), 6, 0.3, 0.3, 0.2, 0.1); }
    if (k >= 8 && k <= 12) arcFx(fx, k % 2 ? 'reverse_portal' : 'dragon_breath', 30, -200 + (k - 8) * 55, -200 + (k - 7) * 55, 20, 8);
    if (k === 12) { fx.emit('sonic_boom', U(0, 20, -20), 1, 0, 0, 0, 0, { color: S.col }); for (let i = 0; i < 6; i++) fx.emit('sweep_attack', U(30 * Math.cos(i * 1.05), 20, 30 * Math.sin(i * 1.05)), 1, 0, 0, 0, 0); }
  },
  // замах → рывок с уколом: шлейф за личем, вспышка на острие
  thrust(k, fx) {
    const S = STAGE_FX[2];
    if (k < 4) fx.emit('portal', U(6, 22, 12), 2, 0.1, 0.1, 0.1, 0.05);
    if (k >= 4 && k <= 8) fx.emit('reverse_portal', U(0, 18, -(k - 4) * 6), 4, 0.2, 0.3, 0.1, 0.01);
    if (k === 7) { fx.emit('sonic_boom', U(0, 22, -54), 1, 0, 0, 0, 0, { color: S.col }); fx.emit('crit', U(0, 22, -54), 12, 0.2, 0.2, 0.2, 0.4); fx.emit('witch', U(0, 22, -50), 8, 0.2, 0.2, 0.3, 0.1); }
  },
  // два удара → подброс (души и меч вверх) → прыжок и удар сверху
  combo(k, fx) {
    const S = STAGE_FX[2];
    for (const [b, s] of [[6, 1], [11, -1]]) if (k >= b - 2 && k <= b) { trail(fx, 'dragon_breath', U(s * 12, 36, -6), U(-s * 12, 10, -16), 8, 0.04); if (k === b) fx.emit('sweep_attack', U(0, 22, -16), 1, 0, 0, 0, 0); }
    if (k >= 14 && k <= 17) trail(fx, 'reverse_portal', U(0, 6, -18), U(0, 44, -16), 8, 0.05);
    if (k === 17) { fx.emit('witch', U(0, 30, -24), 14, 0.4, 0.8, 0.3, 0.1); fx.emit('crit', U(0, 30, -24), 10, 0.3, 0.6, 0.3, 0.4); }
    if (k >= 18 && k < 26 && k % 2 === 0) fx.emit('portal', [0, 0.1, 0], 4, 0.4, 0.02, 0.4, 0.05);
    if (k === 26) { stageHit(fx, S, U(0, 0, -26), 2); fx.emit('sweep_attack', U(0, 10, -24), 2, 0.3, 0.1, 0.1, 0); }
  },
  // меч в землю → две волны разрыва, души по кругу
  soul_nova(k, fx) {
    const S = STAGE_FX[2], c = U(0, 0, -12);
    if (k < 9) fx.emit('dragon_breath', U(0, 44, -6), 2, 0.1, 0.1, 0.1, 0.01);
    if (k === 9) stageHit(fx, S, c, 1);
    if (k === 19) { fx.emit('sonic_boom', [c[0], 0.6, c[2]], 1, 0, 0, 0, 0, { color: S.col }); fx.emit('witch', [c[0], 0.5, c[2]], 14, 1, 0.3, 1, 0.1); }
    if (k >= 9 && k < 15) ringOf(fx, 'dragon_breath', c, 0.3 + 2.2 * eOutT(segT(k, 9, 14)), 24, 0.2);
    if (k >= 19 && k < 26) ringOf(fx, 'reverse_portal', c, 0.5 + 3 * eOutT(segT(k, 19, 25)), 32, 0.25);
    if (k > 9 && k < 24) for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + k * 0.45, r = k < 18 ? 1.3 : 2.6; fx.emit('witch', [r * Math.cos(a), 1, r * Math.sin(a)], 1, 0.05, 0.05, 0.05, 0); }
  },
});
Object.assign(EFFECTS.abyss_lich_3, {
  // два меча над плечами → крест-накрест перед личем
  slash(k, fx) {
    const S = STAGE_FX[3];
    if (k < 4) for (const s of [1, -1]) fx.emit('flame', U(s * 12, 46, -2), 1, 0.05, 0.05, 0.05, 0.01);
    if (k >= 5 && k <= 7) for (const s of [1, -1]) trail(fx, 'flame', U(s * 12, 40, -8), U(-s * 12, 10, -24), 10, 0.04);
    if (k === 7) { fx.emit('sonic_boom', U(0, 22, -28), 1, 0, 0, 0, 0, { color: S.col }); fx.emit('sweep_attack', U(0, 22, -26), 2, 0.3, 0.2, 0, 0); fx.emit('lava', U(0, 22, -26), 4, 0.2, 0.2, 0.2, 0.1); }
  },
  // крылья бьют назад → рывок, два укола
  thrust(k, fx) {
    const S = STAGE_FX[3];
    if (k < 4) for (const s of [1, -1]) fx.emit('crimson_spore', U(s * 18, 26, 14), 3, 0.3, 0.3, 0.2, 0.02);
    if (k >= 4 && k <= 8) { fx.emit('flame', U(0, 16, -(k - 4) * 8), 4, 0.3, 0.3, 0.1, 0.01); fx.emit('cloud', U(0, 20, 10 - (k - 4) * 8), 0, 0, 0, 1, 0.3); }
    if (k === 7) for (const s of [1, -1]) { fx.emit('crit', U(s * 3, 22, -62), 10, 0.15, 0.15, 0.2, 0.4); fx.emit('flame', U(s * 3, 22, -60), 6, 0.1, 0.1, 0.2, 0.08); }
    if (k === 7) fx.emit('sonic_boom', U(0, 22, -60), 1, 0, 0, 0, 0, { color: S.col });
  },
  // вихрь туда и обратно — огненное кольцо от мечей → удар сверху двумя мечами
  combo(k, fx) {
    const S = STAGE_FX[3], yaw = (t) => -360 * smT(segT(t, 0.2, 0.5)) + 360 * smT(segT(t, 0.55, 0.88));
    if (k >= 4 && k <= 18) { const t = k * TICK; for (const base of [0, 180]) { const a = base - yaw(t); for (const r of [24, 32]) { const aa = (a * Math.PI) / 180; fx.emit('flame', U(r * Math.cos(aa), 22, r * Math.sin(aa)), 1, 0.03, 0.03, 0.03, 0.005); } } if (k % 3 === 0) fx.emit('sweep_attack', [0, 1.4, 0], 2, 1, 0.1, 1, 0); }
    if (k >= 18 && k < 27) for (const s of [1, -1]) fx.emit('flame', U(s * 6, 52, -2), 2, 0.05, 0.1, 0.05, 0.01);
    if (k === 27) for (const s of [1, -1]) { stageHit(fx, S, U(s * 8, 0, -28), 1); fx.emit('lava', U(s * 8, 4, -28), 6, 0.2, 0.2, 0.2, 0.2); }
  },
  // крылья смыкаются, сердце раскаляется → огненное кольцо
  soul_nova(k, fx) {
    const S = STAGE_FX[3], chest = U(0, 20.5, -3);
    if (k < 10) { fx.emit('lava', chest, 1, 0.05, 0.05, 0.05, 0.05); for (let i = 0; i < 3; i++) { const a = Math.random() * 2 * Math.PI, p = [Math.cos(a) * 1.4, 0.3 + Math.random() * 2, Math.sin(a) * 1.4]; fx.emit('flame', p, 0, chest[0] - p[0], chest[1] - p[1], chest[2] - p[2], 0.08); } }
    if (k === 11) { fx.emit('explosion', chest, 2, 0.4, 0.3, 0.4, 0); fx.emit('sonic_boom', [0, 1, 0], 1, 0, 0, 0, 0, { color: S.col }); fx.emit('lava', chest, 14, 0.3, 0.3, 0.3, 0.3); }
    if (k >= 11 && k < 19) ringOf(fx, 'flame', [0, 0, 0], 0.5 + 3 * eOutT(segT(k, 11, 18)), 32, 0.3);
    if (k >= 11 && k < 28 && k % 3 === 0) fx.emit('crimson_spore', [0, 1, 0], 10, 2.2, 1, 2.2, 0.05);
  },
});

/* ----- Душа Бездны (abyss_soul): моб, которого призывает лич (soul_summon). Частицы придуманы под анимации ----- */
EFFECTS.abyss_soul = {
  idle(k, fx) { if (k % 4 === 0) fx.emit('soul_fire_flame', [0, 0.25, 0.05], 1, 0.05, 0.05, 0.05, 0.01); if (k % 10 === 0) fx.emit('sculk_soul', [0, 1.2, 0], 1, 0.2, 0.2, 0.2, 0.005); },
  walk(k, fx) { if (k % 2 === 0) fx.emit('soul_fire_flame', [0, 0.35, 0.25], 2, 0.06, 0.06, 0.06, 0.01); },
  spawn(k, fx) {
    if (k === 0) { fx.emit('sculk_charge_pop', [0, 0.1, 0], 2, 0.2, 0, 0.2, 0); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; fx.emit('soul_fire_flame', [Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4], 0, 0, 1, 0, 0.08); } }
    if (k < 8) fx.emit('block', [0, 0.1, 0], 2, 0.2, 0.05, 0.2, 0.05, { color: Math.random() < 0.5 ? '#0f4d55' : '#1a1a20' });
    if (k === 9) fx.emit('soul', [0, 1, 0], 6, 0.2, 0.2, 0.2, 0.03);
  },
  attack(k, fx) {
    if (k < 5) fx.emit('enchant', [0, 1.2, 0], 3, 0.2, 0.2, 0.2, 0.3);
    if (k >= 5 && k <= 7) trail(fx, 'soul_fire_flame', [0, 1, 0.2], [0, 0.9, -0.8], 4);
    if (k === 7) impact(fx, [0, 1, -1]);
  },
  wail(k, fx) {
    if (k >= 8 && k <= 20 && k % 3 === 0) fx.emit('sonic_boom', [0, 1.2, -0.3], 1, 0, 0, 0, 0);
    if (k >= 8 && k <= 20) fx.emit('white_ash', [0, 1.2, 0], 5, 0.4, 0.3, 0.4, 0.04);
  },
  death(k, fx) {
    if (k < 6) fx.emit('crit', [0, 1, 0], 3, 0.2, 0.3, 0.2, 0.1);
    if (k >= 6 && k < 20 && k % 2 === 0) fx.emit('soul', [0, 1 + k * 0.05, 0], 2, 0.2, 0.2, 0.2, 0.03);
    if (k === 20) { fx.emit('sculk_charge_pop', [0, 2, 0], 1, 0, 0, 0, 0); fx.emit('soul_fire_flame', [0, 2, 0], 10, 0.2, 0.2, 0.2, 0.05); }
  },
};

/**
 * Эмоции NPC (плагин MoggersNpc, NpcEmotions.java): эмоция реплики запускает жест с этим именем и частицы над головой,
 * пока NPC говорит, они повторяются каждые every тиков (0 — один раз). [частица, count, разброс, speed, every]
 */
export const EMOTES = {
  happy: { emotion: 'happy', fx: ['happy_villager', 5, 0.35, 0, 40] },
  laugh: { emotion: 'laugh', fx: ['note', 4, 0.45, 0, 30] },
  angry: { emotion: 'angry', fx: ['angry_villager', 2, 0.3, 0, 40] },
  sad: { emotion: 'sad', fx: ['falling_water', 6, 0.25, 0, 30] },
  surprised: { emotion: 'surprised', fx: ['crit', 12, 0.3, 0.3, 0] },
  think: { emotion: 'thinking', fx: ['enchant', 14, 0.4, 0.8, 40] },
  scared: { emotion: 'scared', fx: ['splash', 10, 0.3, 0.05, 30] },
  sigh: { emotion: 'tired', fx: ['white_ash', 10, 0.35, 0.01, 50] },
  shy: { emotion: 'shy', fx: ['falling_spore_blossom', 4, 0.3, 0, 40] },
  love: { emotion: 'love', fx: ['heart', 4, 0.4, 0, 40] },
};
/** Эмоция → жест (обратная таблица для подсказок). */
export const EMOTION_GESTURE = Object.fromEntries(Object.entries(EMOTES).map(([g, e]) => [e.emotion, g]));
const NPC_MODEL = /^(skin$|npc|sculk_(alchemist|evoker|trapper|resonator)$)/;
const HEAD_Y = 2.3;
function effect(model, name) {
  if (EFFECTS[model] && EFFECTS[model][name]) return EFFECTS[model][name];
  // у NPC-игрока жест бывает и в варианте позы: sit_happy, kneel_love…
  const base = name && (EMOTES[name] ? name : Object.keys(EMOTES).find((g) => name.endsWith('_' + g)));
  if (!base || !NPC_MODEL.test(model || '')) return null;
  const [kind, count, s, speed, every] = EMOTES[base].fx;
  return (k, fx) => { if (k === 0 || (every && k % every === 0)) fx.emit(kind, [0, HEAD_Y, 0], count, s, s * 0.5, s, speed); };
}
/** Есть ли у модели эффекты (для подсказки в интерфейсе). */
export const hasEffects = (model) => !!EFFECTS[model] || NPC_MODEL.test(model || '');

/* ----- движок ----- */
export class ParticleFX {
  constructor(scene) { this.group = new THREE.Group(); this.group.renderOrder = 5; scene.add(this.group); this.list = []; this.key = null; this.prev = 0; this.enabled = true; }
  get alive() { return this.list.length > 0; }
  clear() { for (const p of this.list) this.kill(p); this.list = []; }
  kill(p) { this.group.remove(p.obj); p.obj.material.dispose(); if (p.obj.geometry && p.obj.isMesh) p.obj.geometry.dispose(); }

  /** Как World.spawnParticle: count=0 — одна частица со скоростью (dx,dy,dz)·speed; иначе разброс по Гауссу и случайная скорость. */
  emit(kind, at, count, dx = 0, dy = 0, dz = 0, speed = 0, o = {}) {
    const k = KIND[kind]; if (!k) return;
    const one = (pos, vel) => {
      const mat = new THREE.SpriteMaterial({ map: textures()[k.tex], color: o.color || k.color || (k.rainbow ? `hsl(${Math.floor(Math.random() * 360)},90%,60%)` : '#ffffff'), transparent: true, depthWrite: false, opacity: k.alpha ?? 1 });
      const s = new THREE.Sprite(mat), life = rnd(k.life), size = k.size * (o.scale || 1) * (0.8 + Math.random() * 0.4);
      s.position.set(pos[0] * B, pos[1] * B, pos[2] * B); s.scale.setScalar(size * B);
      this.group.add(s);
      this.list.push({ obj: s, k, vel: new THREE.Vector3(vel[0] * 20 * B, vel[1] * 20 * B, vel[2] * 20 * B), age: 0, life, size });
    };
    if (count === 0) { one(at, [dx * speed, dy * speed, dz * speed]); return; }
    for (let i = 0; i < count; i++) one([at[0] + gauss() * dx, at[1] + gauss() * dy, at[2] + gauss() * dz], [gauss() * speed, gauss() * speed, gauss() * speed]);
  }
  /** Стрела: вытянутый брусок по направлению полёта, скорость в блоках за тик, падает как стрела. */
  arrow(at, dir, speed, color) {
    const v = new THREE.Vector3(...dir).normalize();
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 10), new THREE.MeshBasicMaterial({ color, transparent: true }));
    m.position.set(at[0] * B, at[1] * B, at[2] * B);
    this.group.add(m);
    this.list.push({ obj: m, arrow: true, k: { grav: 20, drag: 0.99 }, vel: v.multiplyScalar(speed * 20 * B), age: 0, life: 0.7 });
  }

  /** Вызывается каждый кадр: model — имя модели, anim — текущая анимация или null, t — время анимации, dt — прошедшее время. */
  update(model, anim, t, dt) {
    const fn = this.enabled && anim && effect(model, anim.name);
    const key = fn ? model + '/' + anim.id : null;
    if (key !== this.key) { this.clear(); this.key = key; this.prev = t; }
    else if (fn && t !== this.prev) {
      // тики k, у которых k·0.05 попал в (a, b]; от нуля — включая тик 0
      const ticks = (a, b) => { for (let k = a < 1e-6 ? 0 : Math.floor(a / TICK + 1e-6) + 1; k * TICK <= b + 1e-6; k++) fn(k, this); };
      if (t > this.prev) { if (t - this.prev < 0.5) ticks(this.prev, t); } // большой скачок вперёд (перемотка) — без вспышки
      else if ((anim.loop === 'loop' || this.wrap) && this.prev - t > anim.length / 2) { ticks(this.prev, anim.length - TICK / 2); ticks(0, t); } // новый круг
      else this.clear(); // перемотка назад
      this.prev = t;
    }
    this.step(dt);
  }
  step(dt) {
    if (!dt || !this.list.length) return;
    const f = dt / TICK;
    this.list = this.list.filter((p) => {
      p.age += dt;
      if (p.age >= p.life) { this.kill(p); return false; }
      const k = p.k, o = p.obj;
      if (k.grav) p.vel.y -= k.grav * B * dt;
      if (k.drag) p.vel.multiplyScalar(Math.pow(k.drag, f));
      if (k.jitter) { p.vel.x += (Math.random() - 0.5) * k.jitter * B * dt * 20; p.vel.z += (Math.random() - 0.5) * k.jitter * B * dt * 20; p.vel.x *= 0.9; p.vel.z *= 0.9; }
      o.position.addScaledVector(p.vel, dt);
      if ((k.floor || p.arrow) && o.position.y < 0) { o.position.y = 0; p.vel.set(p.vel.x * 0.5, 0, p.vel.z * 0.5); if (p.arrow) p.vel.set(0, 0, 0); }
      if (k.fang) { const t = p.age; o.position.y = B * (t < 0.15 ? -0.5 + (t / 0.15) * 0.95 : t < 0.6 ? 0.45 : 0.45 - ((t - 0.6) / 0.3) * 0.95); }
      if (p.arrow) { if (p.vel.lengthSq() > 1) o.lookAt(o.position.clone().add(p.vel)); }
      else {
        const x = p.age / p.life;
        if (k.grow) o.scale.setScalar(p.size * B * (1 + (k.grow - 1) * x));
        if (k.fade || x > 0.7) o.material.opacity = (k.alpha ?? 1) * (k.fade ? 1 - x : Math.min(1, (1 - x) / 0.3));
      }
      return true;
    });
  }
}

/** Картинка частицы для 2D-холста (проигрыватель диалогов во вкладке NPC): спрайт, покрашенный в цвет вида. */
const sprites = new Map();
export function particleImage(kind, color) {
  const k = KIND[kind]; if (!k) return null;
  const key = kind + '|' + (color || '');
  if (sprites.has(key)) return sprites.get(key);
  const src = textures()[k.tex].image, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const tint = color || k.color;
  if (tint && tint !== '#ffffff') { g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0); }
  const out = { img: c, kind: k };
  sprites.set(key, out);
  return out;
}
