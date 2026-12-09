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
  fang: { tex: 'fang', color: '#ffffff', life: [0.9, 0.9], size: 1.1, fang: true },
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
