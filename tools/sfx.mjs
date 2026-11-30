#!/usr/bin/env node
// Синтез звуков мобов для ресурспака: только ffmpeg (aevalsrc/anoisesrc + фильтры), без чужих записей.
// Запуск: node tools/sfx.mjs [моб ...] [--out sounds/out] [--preview]
//   без аргументов — все мобы из RECIPES; --preview — ещё и один файл со всеми звуками подряд (для прослушивания).
// Каждый звук — рецепт из слоёв: рык (пила со скольжением высоты и «бульканьем»), шум, щелчки скалка, сердцебиение, писк, удар.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FF = process.env.FFMPEG || 'C:/Users/Texa/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg.exe';
const RATE = 44100;

/* ---------- слои: каждый возвращает выражение aevalsrc от t (длительность d) ---------- */
const L = {
  /** Рык: пила + суб-синус, высота скользит f0→f1, «бульканье» — амплитудная модуляция rate Гц. */
  growl: ({ f0 = 80, f1 = 70, rate = 22, depth = 0.35, gain = 0.6 }, d) => {
    const ph = `(${f0}*t+(${f1 - f0})*t*t/(2*${d}))`;
    return `${gain}*(0.65*(2*mod(${ph},1)-1)+0.35*sin(2*PI*0.5*${ph}))*(${1 - depth}+${depth}*sin(2*PI*${rate}*t)*sin(2*PI*${rate * 0.37}*t))`;
  },
  /** Щелчки скалка: короткие затухающие импульсы шума с частотой rate в секунду. */
  clicks: ({ rate = 9, gain = 0.5, decay = 45 }) => `${gain}*(random(0)*2-1)*exp(-mod(t*${rate},1)*${decay})*lt(mod(t*${rate}+0.37*sin(t*3),1),0.25)`,
  /** Сердцебиение: двойной удар низкого синуса. */
  heart: ({ period = 0.9, f = 46, gain = 0.9 }) => `${gain}*(sin(2*PI*${f}*t)*exp(-mod(t,${period})*13)+0.65*sin(2*PI*${f * 0.85}*t)*exp(-mod(t-0.2,${period})*13)*gte(mod(t,${period}),0.2))`,
  /** Писк/вой: синус со скольжением и вибрато. */
  whine: ({ f0 = 900, f1 = 1400, vib = 7, gain = 0.25 }, d) => `${gain}*sin(2*PI*(${f0}*t+(${f1 - f0})*t*t/(2*${d})+3*sin(2*PI*${vib}*t)))`,
  /** Бульканье: короткие «пузыри» — синус с прыгающей высотой, частота rate в секунду. */
  bubble: ({ rate = 6, f = 420, gain = 0.35 }) => `${gain}*sin(2*PI*(${f}+${f * 0.6}*sin(t*31))*t)*exp(-mod(t*${rate},1)*12)`,
  /** Удар: низкий синус с быстрым спадом высоты и громкости. */
  thump: ({ f = 55, at = 0, gain = 1 }) => `${gain}*gte(t,${at})*sin(2*PI*${f}*(t-${at})*(1-0.4*(t-${at})))*exp(-(t-${at})*9)`,
};
/** Огибающая: атака a и спад к концу (степень p). */
const env = (a, p) => (d) => `min(1,t/${a})*pow(max(0,1-t/${d}),${p})`;

/**
 * Рецепт звука: { d: длительность, layers: [[имя, параметры], ...], env: [атака, степень спада], noise: {color, gain, lp},
 *                 lp/hp: фильтры (Гц), crush: «зернистость» 0..1, echo: [задержка мс, затухание], vol }
 */
function render(recipe, file) {
  const d = recipe.d, e = env(...(recipe.env || [0.03, 1.2]))(d);
  const expr = recipe.layers.map(([k, p]) => `(${L[k](p, d)})`).join('+') || '0';
  const inputs = ['-f', 'lavfi', '-i', `aevalsrc=exprs='(${expr})*${e}':s=${RATE}:d=${d}`];
  let graph = '[0:a]';
  if (recipe.noise) {
    const n = recipe.noise;
    inputs.push('-f', 'lavfi', '-i', `anoisesrc=color=${n.color || 'brown'}:amplitude=${n.gain || 0.3}:d=${d}:r=${RATE}`);
    graph = `[1:a]${n.hp ? `highpass=f=${n.hp},` : ''}lowpass=f=${n.lp || 900},volume=${n.vol ?? 1},afade=t=out:st=${(d * 0.3).toFixed(2)}:d=${(d * 0.7).toFixed(2)}[n];[0:a][n]amix=inputs=2:normalize=0`;
  }
  const f = [];
  if (recipe.hp) f.push(`highpass=f=${recipe.hp}`);
  if (recipe.lp) f.push(`lowpass=f=${recipe.lp}`);
  if (recipe.crush) f.push(`acrusher=bits=${Math.round(12 - recipe.crush * 6)}:mode=log:aa=1:mix=${recipe.crush}`);
  if (recipe.echo) f.push(`aecho=0.8:0.5:${recipe.echo[0]}:${recipe.echo[1]}`);
  f.push(`volume=${recipe.vol ?? 1}`, `loudnorm=I=${recipe.lufs ?? -18}:TP=-2:LRA=11`, 'alimiter=limit=0.85', `afade=t=out:st=${Math.max(0, d - 0.08).toFixed(2)}:d=0.08`);
  const filter = `${graph}${graph.endsWith(']') ? '' : ','}${f.join(',')}`;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', ...inputs, '-filter_complex', filter, '-ac', '1', '-ar', String(RATE), '-c:a', 'libvorbis', '-q:a', '5', file]);
}

/* ---------- рецепты: общий «скалковый» характер, у каждого моба своя высота, грубость и детали ---------- */
/** o: f — высота рыка, rate — «бульканье», click — щелчки скалка, lp/crush — тембр; add.{ambient,hurt,death,attack} — свои слои; noise.{…} — свой шум. */
const sculkMob = (o) => {
  const r = {
    ambient: { d: o.amb ?? 1.8, env: [0.25, 1.6], layers: [['growl', { f0: o.f, f1: o.f * 0.85, rate: o.rate, depth: 0.45, gain: o.g ?? 0.55 }], ['clicks', { rate: o.click, gain: o.cg ?? 0.25 }]], noise: { gain: 0.25, lp: 700, vol: 0.8 }, lp: o.lp ?? 2200, crush: o.crush ?? 0.2, echo: [90, 0.25], vol: 1.4 },
    hurt: { d: o.hurtD ?? 0.55, env: [0.01, 1.4], layers: [['growl', { f0: o.f * 1.8, f1: o.f * 1.1, rate: o.rate * 1.5, depth: 0.3, gain: (o.g ?? 0.55) + 0.25 }], ['clicks', { rate: 22, gain: 0.35, decay: 60 }]], noise: { color: 'pink', gain: 0.25, lp: 1800 }, lp: (o.lp ?? 2200) * 1.3, crush: (o.crush ?? 0.2) + 0.15, vol: 1.5 },
    death: { d: o.death ?? 2.4, env: [0.02, 1.1], layers: [['growl', { f0: o.f * 1.4, f1: o.f * 0.45, rate: o.rate * 0.8, depth: 0.5, gain: (o.g ?? 0.55) + 0.15 }], ['clicks', { rate: o.click * 1.6, gain: 0.3 }], ['whine', { f0: 1300, f1: 500, vib: 9, gain: 0.08 }]], noise: { gain: 0.3, lp: 600 }, lp: o.lp ?? 2000, crush: o.crush ?? 0.2, echo: [140, 0.35], vol: 1.4 },
    attack: { d: o.atkD ?? 0.6, env: [0.005, 1.6], layers: [['growl', { f0: o.f * 2.2, f1: o.f * 1.3, rate: o.rate * 2, depth: 0.25, gain: (o.g ?? 0.55) + 0.15 }], ['thump', { f: o.f * 0.8, gain: 0.6 }]], noise: { color: 'white', gain: 0.35, lp: 3500, vol: 0.7 }, hp: 60, crush: (o.crush ?? 0.2) + 0.1, vol: 1.5 },
  };
  for (const [ev, extra] of Object.entries(o.add || {})) r[ev].layers.push(...extra);
  for (const [ev, n] of Object.entries(o.noise || {})) r[ev].noise = { ...r[ev].noise, ...n };
  for (const [ev, v] of Object.entries(o.set || {})) Object.assign(r[ev], v);
  return r;
};
const FUSE = { color: 'white', gain: 0.22, hp: 3500, lp: 9000 };          // шипение фитиля
export const RECIPES = {
  sculk_zombie: sculkMob({ f: 78, rate: 19, click: 7 }),
  sculk_bombardier: sculkMob({ f: 72, rate: 17, click: 6, noise: { ambient: FUSE, attack: { ...FUSE, gain: 0.4 } }, add: { attack: [['thump', { f: 45, at: 0.35, gain: 0.9 }]] }, set: { attack: { d: 0.9 } } }),
  sculk_trapper: sculkMob({ f: 84, rate: 21, click: 8, add: { attack: [['clicks', { rate: 30, gain: 0.5, decay: 120 }], ['whine', { f0: 2400, f1: 800, vib: 0, gain: 0.12 }]] } }),
  sculk_resonator: sculkMob({ f: 70, rate: 15, click: 6, add: { ambient: [['whine', { f0: 520, f1: 540, vib: 4, gain: 0.14 }]], attack: [['whine', { f0: 260, f1: 1300, vib: 12, gain: 0.3 }], ['thump', { f: 50, at: 0.45, gain: 0.9 }]] }, set: { attack: { d: 1 } } }),
  sculk_alchemist: sculkMob({ f: 88, rate: 23, click: 6, add: { ambient: [['bubble', { rate: 7, f: 380, gain: 0.3 }]], hurt: [['bubble', { rate: 14, f: 500, gain: 0.25 }]], attack: [['bubble', { rate: 18, f: 650, gain: 0.35 }]] }, noise: { attack: { color: 'white', gain: 0.3, hp: 1500, lp: 6000 } } }),
  sculk_skeleton: sculkMob({ f: 115, rate: 31, click: 14, cg: 0.55, g: 0.35, crush: 0.35, add: { ambient: [['clicks', { rate: 11, gain: 0.45, decay: 110 }]], hurt: [['clicks', { rate: 26, gain: 0.6, decay: 120 }]], attack: [['whine', { f0: 300, f1: 1800, vib: 14, gain: 0.25 }]] } }),
  sculk_creeper_ears: sculkMob({ f: 95, rate: 25, click: 9, g: 0.25, noise: { ambient: { color: 'white', gain: 0.18, hp: 2500, lp: 8000 }, hurt: { color: 'white', gain: 0.3, hp: 2000, lp: 8000 }, attack: { color: 'white', gain: 0.5, hp: 1500, lp: 9000, vol: 1 } }, add: { attack: [['thump', { f: 40, at: 1.05, gain: 1 }]] }, set: { attack: { d: 1.4, env: [0.9, 3] } } }),
  sculk_enderman: sculkMob({ f: 60, rate: 9, click: 5, add: { ambient: [['whine', { f0: 320, f1: 260, vib: 6, gain: 0.3 }]], hurt: [['whine', { f0: 800, f1: 320, vib: 9, gain: 0.35 }]], death: [['whine', { f0: 600, f1: 120, vib: 5, gain: 0.3 }]], attack: [['whine', { f0: 220, f1: 900, vib: 18, gain: 0.3 }]] }, noise: { attack: { color: 'pink', gain: 0.35, hp: 400, lp: 4000 } } }),
  sculk_conduit_spider: sculkMob({ f: 160, rate: 40, click: 18, cg: 0.6, g: 0.3, crush: 0.3, noise: { ambient: { color: 'white', gain: 0.12, hp: 3000, lp: 7000 } }, set: { ambient: { d: 1.2 }, death: { d: 1.6 } } }),
  sculk_piglin_brute: sculkMob({ f: 95, rate: 12, click: 5, crush: 0.3, noise: { ambient: { color: 'pink', gain: 0.3, lp: 1400 } }, add: { attack: [['thump', { f: 60, at: 0.12, gain: 0.8 }]] } }),
  sculk_pillager: sculkMob({ f: 125, rate: 8, click: 5, lp: 1800, g: 0.5 }),
  sculk_vindicator: sculkMob({ f: 108, rate: 9, click: 5, lp: 1700, crush: 0.35, add: { attack: [['thump', { f: 70, at: 0.15, gain: 0.7 }]] } }),
  sculk_evoker: sculkMob({ f: 135, rate: 7, click: 4, lp: 2000, add: { ambient: [['whine', { f0: 700, f1: 760, vib: 5, gain: 0.12 }]], attack: [['whine', { f0: 400, f1: 1600, vib: 8, gain: 0.3 }], ['whine', { f0: 600, f1: 2000, vib: 10, gain: 0.2 }]] }, set: { attack: { d: 1.1 } } }),
  sculk_ravager: sculkMob({ f: 48, rate: 11, click: 4, lp: 1500, crush: 0.3, g: 0.7, add: { attack: [['thump', { f: 38, at: 0.2, gain: 1 }]], hurt: [['thump', { f: 40, gain: 0.6 }]] }, set: { death: { d: 3 }, ambient: { d: 2.2 } } }),
  sculk_vex: sculkMob({ f: 230, rate: 36, click: 10, g: 0.25, lp: 5000, add: { ambient: [['whine', { f0: 1400, f1: 1600, vib: 22, gain: 0.25 }]], hurt: [['whine', { f0: 2200, f1: 1200, vib: 25, gain: 0.3 }]], death: [['whine', { f0: 1800, f1: 400, vib: 20, gain: 0.3 }]], attack: [['whine', { f0: 900, f1: 2600, vib: 30, gain: 0.3 }]] }, set: { ambient: { d: 1.1 }, death: { d: 1.6 } } }),
  // генерал: голос ниже и медленнее скелета, костяной треск; в покое — гул боевого рога, атака — удар древком о землю с эхом
  sculk_skeleton_general: sculkMob({ f: 88, rate: 22, click: 12, cg: 0.5, g: 0.45, crush: 0.3, lp: 2200, add: { ambient: [['clicks', { rate: 9, gain: 0.4, decay: 110 }], ['whine', { f0: 180, f1: 175, vib: 3, gain: 0.18 }]], hurt: [['clicks', { rate: 24, gain: 0.55, decay: 120 }], ['thump', { f: 55, gain: 0.5 }]], death: [['clicks', { rate: 18, gain: 0.5, decay: 90 }], ['thump', { f: 42, at: 1.2, gain: 0.8 }]], attack: [['whine', { f0: 160, f1: 700, vib: 8, gain: 0.22 }], ['thump', { f: 40, at: 0.55, gain: 1 }], ['clicks', { rate: 30, gain: 0.45, decay: 130 }]] }, set: { attack: { d: 1.1 }, death: { d: 2 } } }),
  sculk_warden_sentinel: {
    ambient: { d: 2.7, env: [0.2, 0.8], layers: [['heart', { period: 0.9, f: 44, gain: 1 }], ['growl', { f0: 38, f1: 34, rate: 9, depth: 0.5, gain: 0.35 }], ['clicks', { rate: 4, gain: 0.2 }]], noise: { gain: 0.3, lp: 300 }, lp: 1200, echo: [180, 0.4], vol: 1.6 },
    hurt: { d: 0.9, env: [0.01, 1.2], layers: [['growl', { f0: 70, f1: 45, rate: 14, depth: 0.35, gain: 0.9 }], ['thump', { f: 40, gain: 0.7 }]], noise: { gain: 0.35, lp: 900 }, lp: 1600, crush: 0.3, echo: [160, 0.35], vol: 1.6 },
    death: { d: 3.6, env: [0.02, 0.9], layers: [['growl', { f0: 60, f1: 22, rate: 7, depth: 0.5, gain: 0.8 }], ['heart', { period: 1.3, f: 40, gain: 0.6 }], ['whine', { f0: 900, f1: 220, vib: 5, gain: 0.08 }]], noise: { gain: 0.35, lp: 400 }, lp: 1300, echo: [260, 0.45], vol: 1.6 },
    attack: { d: 1.2, env: [0.3, 2.5], layers: [['whine', { f0: 180, f1: 1600, vib: 11, gain: 0.35 }], ['thump', { f: 38, at: 0.85, gain: 1 }], ['growl', { f0: 50, f1: 40, rate: 12, depth: 0.4, gain: 0.4 }]], noise: { color: 'pink', gain: 0.3, lp: 2500 }, crush: 0.25, echo: [120, 0.3], vol: 1.5 },
  },
};
/** Подписи для редактора. */
export const NAMES = { sculk_zombie: 'Зомби', sculk_bombardier: 'Бомбардир', sculk_trapper: 'Ловец', sculk_resonator: 'Резонатор', sculk_alchemist: 'Алхимик', sculk_skeleton: 'Скелет', sculk_creeper_ears: 'Крипер', sculk_enderman: 'Эндермен', sculk_conduit_spider: 'Паук-проводник', sculk_piglin_brute: 'Пиглин-громила', sculk_pillager: 'Разбойник', sculk_vindicator: 'Поборник', sculk_evoker: 'Вызыватель', sculk_ravager: 'Разоритель', sculk_vex: 'Вредина', sculk_warden_sentinel: 'Страж', sculk_skeleton_general: 'Скелет-генерал' };
export const EVENTS = { ambient: 'Фон', hurt: 'Получает урон', death: 'Смерть', attack: 'Атака' };

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('sfx.mjs')) {
  const args = process.argv.slice(2), oi = args.indexOf('--out'), out = oi >= 0 ? args[oi + 1] : 'sounds';
  const mobs = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
  const list = [];
  for (const mob of mobs.length ? mobs : Object.keys(RECIPES)) {
    if (!RECIPES[mob]) throw new Error(`Нет рецепта для «${mob}». Есть: ${Object.keys(RECIPES).join(', ')}`);
    for (const [ev, r] of Object.entries(RECIPES[mob])) { const f = path.join(out, mob, ev + '.ogg'); render(r, f); list.push(f); console.log('записано:', f); }
  }
  // index.json — список для редактора: { events, mobs: { id: { name, sounds: { событие: 'id/событие.ogg' } } } }
  const index = { events: EVENTS, mobs: {} };
  for (const id of Object.keys(RECIPES)) if (fs.existsSync(path.join(out, id))) index.mobs[id] = { name: NAMES[id] || id, sounds: Object.fromEntries(Object.keys(RECIPES[id]).filter((ev) => fs.existsSync(path.join(out, id, ev + '.ogg'))).map((ev) => [ev, `${id}/${ev}.ogg`])) };
  fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 1));
  if (args.includes('--preview')) { // все звуки подряд с паузой 0.6 с
    const pv = path.join(out, 'preview.ogg'), ins = list.flatMap((f) => ['-i', f]);
    const chain = list.map((_, i) => `[${i}:a]apad=pad_dur=0.6[a${i}]`).join(';') + ';' + list.map((_, i) => `[a${i}]`).join('') + `concat=n=${list.length}:v=0:a=1`;
    execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', ...ins, '-filter_complex', chain, '-c:a', 'libvorbis', '-q:a', '5', pv]);
    console.log('прослушать всё подряд:', pv);
  }
}
