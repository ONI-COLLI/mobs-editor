// Анимации Лича Бездны (abyss_lich). Запуск после сборщика модели:
//   node tools/agent.mjs <file> --new zombie --run styles/examples/abyss_lich.mjs --run styles/examples/abyss_lich_anims.mjs
// или к готовому файлу: node tools/agent.mjs "library/Мобы/Лич.mob.json" --role animations --run styles/examples/abyss_lich_anims.mjs
//
// Лич парит, меч (кость sword, пивот в центре меча, мир [9.5, 20, -2.5]) летает сам по себе — им правит магия.
// idle — парение, меч покачивается рядом и раз в цикл делает оборот-флориш (как стойки персонажей в Genshin).
// Атаки босса (запуск из MythicMobs: state{s=<имя>}):
//   sword_throw — метание меча: сильный замах, меч летит копьём ~7 блоков к цели, вонзается, разворачивается и возвращается
//   blade_fall  — подброс: меч взмывает на ~4 блока, кувыркается, зависает остриём вниз над целью (~3 блока впереди) →
//                 лич бьёт рукой вниз — меч вонзается в цель, души пикируют следом и расплёскиваются вокруг → меч возвращается
//   blade_orbit — пила: меч раскручивается над головой, срывается и, вращаясь, режет два широких круга (~2.5 блока);
//                  лич крутится вслед за ним, как метатель молота, и ловит меч рукой
//   soul_summon — призыв: меч вонзается в землю, три души ныряют в знак, вылетают шесть и кружат кольцом над головой
//   slash       — ближний: меч плашмя рассекает полукругом перед личем справа налево (~1.5 блока)
//   thrust      — ближний: выпад — меч отходит назад и колет вперёд (~2 блока)
//   combo       — ближний: три удара — справа налево, обратно слева направо и рубящий сверху в землю
//   soul_nova   — сплэш вблизи: души сжимаются к личу, меч вонзается перед ним — взрыв душ во все стороны (~3 блока)
//   block       — блок: меч встаёт плашмя поперёк груди, души сходятся щитом, удар встряхивает лича и меч
//   block_hold  — блок, который держится (цикл): меч поперёк груди, дыхание, души у клинка; снимается сменой состояния
//   block_hit   — удар по блоку (0.5 с): начинается и кончается в позе block_hold — играть поверх неё при каждом попадании
//   parry       — парирование: меч резко отбивает удар взмахом снизу вверх справа налево, отскок, оборот и обратно
//   curse       — проклятие (1.6 с): левая рука вверх, левая душа сжимается в сгусток у ладони → бросок по спирали ~4 блока →
//                 сгусток раздувается и лопается на цели, душа заново проявляется на своём месте
// Души: по умолчанию три (soul_r, soul_l, soul_b); запасные soul_x1..x3 спрятаны под знаком (сжаты до нуля) и выходят
// только в атаках. Пивот — центр головы души; движение — формулы времени. Атаки душами:
//   soul_barrage — хватка: две нижние души вырастают и с двух сторон держат игрока, третья бьёт его — три удара и добивающий
//   soul_vortex  — вихрь: кольцо душ вокруг лича — с 3 до 15 (из знака по одной), радиус растёт до ~4 блоков, в конце души разлетаются
//   soul_crash   — метеор: шесть душ сливаются над головой в огромный ком → лич замахивается и швыряет его дугой ~4 блока вперёд →
//                  удар — души расплёскиваются кольцом по земле → свои возвращаются, запасные уходят в землю
//   soul_drain   — высасывание: вылетают к цели, дрожат и набухают, тянутся назад и входят в грудь лича, потом выходят снова
//   soul_wail    — вопль-облако (4.6 с, медленная дальняя): шесть душ сбиваются в клубящееся облако перед личем, вдох → крик →
//                  облако медленно плывёт вперёд на ~12 блоков, утаскивая всех за собой (в плагине), и рассеивается; лич кричит всё это время
// Дальние атаки (луч soul_beam — abyss_lich_ranged.mjs, в покое спрятан под знаком):
//   soul_bolt    — снаряд-душа: собирается в левой ладони, замах, бросок — летит ~6 блоков вперёд и тает
//   soul_volley  — залп: лич призывает шесть новых душ веером над собой, они разворачиваются к цели и летят по одному ~7 блоков
//   soul_stream  — поток: из сведённых ладоней одна за другой вылетают 18 душ, каждая со своим случайным отклонением до 10° от центра
//   soul_beam    — луч в три стадии: души кольцом перед ладонями, из кольца бьёт луч; каждая стадия толще, длиннее и злее
//                  (стадии BEAM3.stages: урон в MythicMobs — по стадиям, см. MOBS.md), отдача отталкивает лича всё дальше
// Знаки поворота — см. CLAUDE.md «Анимации». У меча: +X — остриё (низ) уходит вперёд, Z — наклон вбок, Y — вращение вокруг клинка.

import { BEAM } from './abyss_lich_ranged.mjs';

const R0 = [9.5, -2.5];                      // где стоит меч (x, z), центр орбиты — ось лича
const A0 = (Math.atan2(R0[1], R0[0]) * 180) / Math.PI;   // угол меча в покое (≈ −15°)
const round = (v) => Math.round(v * 100) / 100;
const K = (t, v, ease) => (ease ? [t, ...v.map(round), ease] : [t, ...v.map(round)]);

/* ----- движение меча по всем осям: траектория задаётся формулой времени, ключи — каждые 0.05 с ----- */
const PI = Math.PI, TAU = 2 * PI;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));                       // доля пути на отрезке [a, b]
const sm = (p) => p * p * (3 - 2 * p);                                        // плавно с обоих концов
const eIn = (p) => p * p, eOut = (p) => 1 - (1 - p) * (1 - p);
const mix = (a, b, p) => a + (b - a) * p;
const damp = (tau, freq, k) => (tau <= 0 ? 0 : Math.exp(-k * tau) * Math.sin(freq * tau));   // затухающая дрожь
/** f(t) → [px, py, pz, rx, ry, rz] (добавка к позе покоя) → ключи position и rotation */
const swordKeys = (len, f, step = 0.05) => {
  const position = [], rotation = [];
  for (let i = 0; i <= Math.round(len / step); i++) {
    const t = Math.round(i * step * 100) / 100, v = f(t).map(round);
    position.push([t, v[0], v[1], v[2]]); rotation.push([t, v[3], v[4], v[5]]);
  }
  return { position, rotation };
};

/* ----- души: f(t, o) → [px, py, pz, rx, ry, rz, sx, sy?, sz?] — добавка к покою; null — душа спрятана -----
   o: { P — пивот души (мир), s — сторона (+1 правая, −1 левая), i — номер, extra — запасная (в покое под знаком) } */
const SOULS = [
  { name: 'soul_r', P: [15, 12, -2], s: 1, i: 0 },
  { name: 'soul_l', P: [-14, 11, -1], s: -1, i: 1 },
  { name: 'soul_b', P: [-11, 26, 6], s: -1, i: 2 },                 // третья — выше, за левым плечом
  { name: 'soul_x1', P: [0, -8, -6], s: 1, i: 3, extra: true },      // запасные: спрятаны под знаком, выходят в атаках
  { name: 'soul_x2', P: [7, -8, 4], s: 1, i: 4, extra: true },
  { name: 'soul_x3', P: [-7, -8, 4], s: -1, i: 5, extra: true },
  // ещё три — только для залпа soul_volley; в остальных анимациях спрятаны всегда
  { name: 'soul_x4', P: [12, -8, 0], s: 1, i: 6, extra: true, reserve: true },
  { name: 'soul_x5', P: [-12, -8, 0], s: -1, i: 7, extra: true, reserve: true },
  { name: 'soul_x6', P: [0, -8, 8], s: 1, i: 8, extra: true, reserve: true },
  // ещё шесть — только для вихря soul_vortex (кольцо растёт до 15 душ); vortex: true — не участвуют в залпе и потоке
  { name: 'soul_x7', P: [5, -8, -10], s: 1, i: 9, extra: true, reserve: true, vortex: true },
  { name: 'soul_x8', P: [-5, -8, -10], s: -1, i: 10, extra: true, reserve: true, vortex: true },
  { name: 'soul_x9', P: [10, -8, 8], s: 1, i: 11, extra: true, reserve: true, vortex: true },
  { name: 'soul_x10', P: [-10, -8, 8], s: -1, i: 12, extra: true, reserve: true, vortex: true },
  { name: 'soul_x11', P: [3, -8, 12], s: 1, i: 13, extra: true, reserve: true, vortex: true },
  { name: 'soul_x12', P: [-3, -8, -14], s: -1, i: 14, extra: true, reserve: true, vortex: true },
];
const HIDE = [0, 0, 0, 0, 0, 0, 0.01];
const sub = (a, b) => a.map((v, i) => v - b[i]);
const lerp3 = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
const add3 = (a, b) => a.map((v, i) => v + b[i]);
const a0 = (P) => Math.atan2(P[2], P[0]), r0 = (P) => Math.hypot(P[0], P[2]);
const deg = (r) => (r * 180) / PI;
const jel = (tau, k = 5, f = 18) => (tau <= 0 ? 0 : Math.exp(-k * tau) * Math.cos(f * tau));   // желейное колыхание
const unwrapTo = (a, ref) => { while (a - ref > PI) a -= TAU; while (a - ref < -PI) a += TAU; return a; };
// кольцо: n душ поровну по кругу, k-я; угол по кругу, ближайший к своему месту (без лишнего оборота)
const ringAngle = (o, k, n, base = -PI / 12) => unwrapTo(base + (k * TAU) / n, a0(o.P));
const soulKeys = (len, f, opts = {}) => {
  const out = {}, step = 0.05;
  for (const o of SOULS) {
    const position = [], rotation = [], scale = [];
    for (let i = 0; i <= Math.round(len / step); i++) {
      const t = Math.round(i * step * 100) / 100, v = (o.reserve && !opts.reserve ? null : f(t, o)) || HIDE, sx = v[6] ?? 1, sy = v[7] ?? sx, sz = v[8] ?? sx;
      position.push(K(t, v.slice(0, 3))); rotation.push(K(t, v.slice(3, 6))); scale.push(K(t, [Math.max(0.01, sx), Math.max(0.01, sy), Math.max(0.01, sz)]));
    }
    // постоянный канал — два ключа вместо десятков
    for (const ch of [position, rotation, scale]) if (ch.every((k) => k.slice(1).join() === ch[0].slice(1).join())) ch.splice(1, ch.length - 2);
    out[o.name] = { position, rotation, scale };
  }
  return out;
};
const swordKeysLike = (len, f) => ({ rotation: swordKeys(len, f).rotation });   // только поворот, ключи каждые 0.05 с
const boneRot = (len, f) => ({ rotation: swordKeys(len, (t) => [0, 0, 0, ...f(t)]).rotation });   // поворот кости по формуле
const hover = (len) => swordKeys(len, (t) => [0, 1.2 * Math.sin((TAU * t) / len), 0, 3 * Math.sin((TAU * t) / len), 0, 0]);
// запасная душа вылетает из знака: от покоя (под землёй) вверх к точке to, с «чпоком» размера; p — 0…1
const riseFromSigil = (o, to, p) => { const e = eOut(p); return [...lerp3([0, 0, 0], to, e), 0, 0, 0, p <= 0 ? 0.01 : mix(0.01, 1, Math.min(1, e * 1.4))]; };

/* blade_fall: меч взмывает над целью и вонзается в неё; цель — 3 блока впереди */
const FALL = { len: 2.4, apex: [0, 78, -44], tgt: [0, 16, -44], launch: 0.35, top: 0.6, drop: 1.12, hit: 1.25, pull: 1.8 };
/* soul_crash: метеор из душ */
const CRASH = { len: 2.6, C: [0, 54, -5], hit: [0, 9, -60], throw0: 1.45, impact: 1.85 };
/* soul_wail: облако душ плывёт вперёд */
const WAIL = { len: 4.6, scream: 0.85, z0: -18, z1: -200, end: 3.9, y: 24,
  center: (t) => { const p = seg(t, 0.85, 3.9), z = mix(-18, -200, 0.55 * p + 0.45 * eIn(p)); return [Math.sin(TAU * 0.4 * t) * 4, 24 + 2 * Math.sin(TAU * 0.7 * t), z]; } };

/* вихрь душ: 3 → 15 душ по кругу, радиус растёт (пиксели модели, центр — ось лича), burst — разлёт */
const VORTEX = (() => {
  const len = 5.5, burst = 4.5, N = 15;
  const arrive = (i) => (i < 3 ? 0 : 0.6 + 0.3 * (i - 3));                    // свои — сразу, запасные — по одной каждые 0.3 с
  const count = (t) => 3 + Array.from({ length: N - 3 }, (_, k) => sm(seg(t, arrive(k + 3), arrive(k + 3) + 0.3))).reduce((a, b) => a + b, 0);
  const radius = (t) => 20 + 44 * sm(seg(t, 0.3, 4.2)) - 5 * Math.sin(PI * seg(t, 4.2, burst));   // 1.25 → 4 блока, перед разлётом сжимается
  const spin = (t) => -TAU * (Math.min(t, burst) / 1.8 + 0.8 * eIn(seg(t, 0, burst)));          // крутится всё быстрее
  const angle = (t, i) => spin(Math.min(t, burst)) + (i * TAU) / Math.max(count(Math.min(t, burst)), i + 1);
  const at = (t, i) => { const tt = Math.min(t, burst), a = angle(tt, i), R = radius(tt); return [R * Math.cos(a), 16 + 2 * Math.sin(2 * a + 3 * tt), R * Math.sin(a)]; };
  return { len, burst, N, arrive, count, radius, angle, at };
})();

/* хватка: где стоит игрок (мир, ~3 блока впереди, на уровне груди) и когда бьёт третья душа */
const BAR = { tgt: [0, 16, -44], hits: [0.95, 1.3, 1.65, 2.1], len: 2.8 };

/* ----- blade_orbit: всё в системе root — root крутится на −720°, меч держится у вытянутой правой руки ----- */
const ORB = (() => {
  const len = 2.8, PS = [9.5, 20, -2.5], H = [3, 46, -3], C = [17, 22, -1];
  const spinEnv = (t) => sm(seg(t, 0.55, 0.9)) * (1 - sm(seg(t, 2.2, 2.55)));
  const out = (t) => eOut(seg(t, 0.5, 0.75)), catchP = (t) => sm(seg(t, 2.15, 2.45)), rest = (t) => sm(seg(t, 2.45, 2.8));
  const rootYaw = (t) => 25 * sm(seg(t, 0, 0.5)) * (1 - sm(seg(t, 0.5, 0.75))) - 720 * sm(seg(t, 0.55, 2.4));
  // собственное вращение меча (пила): разгон над головой, быстро на круге, гаснет к поимке
  const spin = (t) => 1080 * eIn(seg(t, 0, 0.55)) + 2520 * seg(t, 0.55, 2.15) + 300 * eOut(seg(t, 2.15, 2.45));
  const swordLocal = (t) => {   // [позиция центра в системе root, угол φ, радиус]
    const w = sm(seg(t, 0, 0.45)), o = out(t), c = catchP(t);
    const phi = (-18 * o * (1 - c) * PI) / 180, R = 34 + 8 * sm(seg(t, 0.8, 1.6)) * (1 - sm(seg(t, 1.9, 2.15))) + 2 * Math.sin(TAU * 2 * t);
    const O = [R * Math.cos(phi), 19 + 2.5 * Math.sin(TAU * 1.2 * t), R * Math.sin(phi)];
    return lerp3(lerp3(lerp3(PS, H, w), O, o), C, c);
  };
  const sword = (t) => {
    const r = rest(t), c = catchP(t), w = sm(seg(t, 0, 0.45));
    const p = lerp3(sub(swordLocal(t), PS), [0, 0, 0], r);
    const sp = spin(t), caught = -90 + Math.round(sp / 360) * 360;   // поймана: остриё вдоль руки (+X)
    let ry = mix(sp, caught, c), rx = 90 * w;
    const rz = 10 * Math.sin(TAU * 1.3 * t) * spinEnv(t) + 6 * damp(t - 2.45, 32, 8);
    ry = mix(ry, Math.round(caught / 360) * 360, r); rx = mix(rx, 0, r);
    return [...p, rx, ry, rz];
  };
  return { len, spinEnv, rootYaw, swordLocal, sword };
})();

const SOUL = {
  // три души покачиваются со сдвигом фаз и дышат, как желе; раз в цикл каждая делает оборот (вслед за флоришем меча)
  idle: soulKeys(4, (t, o) => {
    if (o.extra) return null;
    const w = TAU / 4, ph = (o.i * TAU) / 3, t0 = 2.0 + 0.4 * o.i, flo = sm(seg(t, t0, t0 + 1)), b = Math.sin(2 * w * t + ph);
    return [0.8 * Math.sin(w * t + ph), 1.6 * b + 2.5 * Math.sin(PI * flo), Math.cos(w * t + ph) - Math.cos(ph), 6 * Math.sin(w * t + ph + 1),
      15 * Math.sin(w * t + ph) + o.s * 360 * flo, 5 * b, 1 - 0.04 * b, 1 + 0.06 * b, 1 - 0.04 * b];
  }),
  // летят следом, хвосты стелются назад
  walk: soulKeys(1.2, (t, o) => {
    if (o.extra) return null;
    const w = TAU / 1.2, ph = (o.i * TAU) / 3, b = Math.sin(w * t + ph), j = Math.sin(2 * w * t + ph);
    return [0.5 * b, 2 + 0.8 * Math.sin(w * t + ph + 0.7), 5 + o.i + 0.6 * Math.sin(w * t + ph + 1.4), -25 + 5 * b, 8 * Math.sin(w * t + ph + 0.3), 5 * b * o.s,
      1 - 0.03 * j, 1 + 0.05 * j, 1 - 0.03 * j];
  }),
  // появляются из знака по очереди, когда лич уже поднялся: спираль наружу и «чпок» с перелётом размера
  spawn: soulKeys(2.6, (t, o) => {
    const t0 = 1.4 + 0.15 * o.i;
    if (o.extra || t < t0) return HIDE;
    const p = sm(seg(t, t0, t0 + 0.9)), a = a0(o.P) + o.s * 1.5 * PI * (1 - p), R = mix(3, r0(o.P), p), y0 = 2 - o.P[1];
    const sc = t < t0 + 0.35 ? mix(0.01, 1.25, eOut(seg(t, t0, t0 + 0.35))) : mix(1.25, 1, sm(seg(t, t0 + 0.35, t0 + 0.65)));
    return [R * Math.cos(a) - o.P[0], mix(y0, 0, p) + 3 * Math.sin(PI * p), R * Math.sin(a) - o.P[2], 0, o.s * 540 * (1 - p), 0, sc];
  }),
  // дрожат, вырываются на свободу, улетают вверх, кружась, и тают (лич уходит вниз — подъём это учитывает)
  death: soulKeys(3, (t, o) => {
    if (o.extra) return null;
    const g = seg(t, 0, 0.6), q = eOut(seg(t, 0.6 + 0.1 * o.i, 2.4)), comp = 36 * sm(seg(t, 1.8, 3)), sh = 1.2 * Math.sin(45 * t + o.i) * g * (1 - q);
    return [sh + o.s * (o.i === 2 ? 4 : 8) * q, 22 * q + comp, (o.i === 2 ? 8 : 4) * q, -20 * q, o.s * 720 * q, -o.s * 30 * q, t < 1.6 ? 1 : mix(1, 0.01, eIn(seg(t, 1.6, 2.4)))];
  }),
  // отшатываются от броска и провожают меч взглядом
  sword_throw: soulKeys(1.7, (t, o) => {
    if (o.extra) return null;
    const e = sm(seg(t, 0.45, 0.6)) * (1 - sm(seg(t, 1.3, 1.7))), w = sm(seg(t, 0, 0.45)) * (1 - seg(t, 0.45, 0.55));   // при замахе тянутся назад
    return [o.s * 3 * e, 2 * e + 0.8 * Math.sin((TAU * t) / 1.7 + o.i), 2 * e + 3 * w, -10 * e, o.s * 25 * e, o.s * 8 * e, 1, 1 - 0.1 * e, 1];
  }),
  // взмывают спиралью за мечом и кружат вокруг него наверху → пикируют следом и расплёскиваются вокруг цели → назад дугой
  blade_fall: soulKeys(FALL.len, (t, o) => {
    if (o.extra) return null;
    const ph = (o.i * TAU) / 3, ring = (tt) => { const a = ph + TAU * 1.5 * seg(tt, FALL.launch, FALL.drop); return add3(FALL.apex, [9 * Math.cos(a), -6 + 1.5 * Math.sin(3 * a), 9 * Math.sin(a)]); };
    const land = [FALL.tgt[0] + 13 * Math.cos(ph + 0.5), 7, FALL.tgt[2] + 13 * Math.sin(ph + 0.5)], d0 = FALL.drop + 0.04 * o.i, d1 = FALL.hit + 0.05 + 0.04 * o.i;
    if (t < FALL.launch) { const p = sm(seg(t, 0, FALL.launch)); return [0, -2 * p, 2 * p, 10 * p, 0, 0, 1 - 0.1 * p]; }
    if (t < d0) { const p = eOut(seg(t, FALL.launch, FALL.launch + 0.45)); return [...lerp3([0, -2, 2], sub(ring(t), o.P), p), -20 * p, o.s * 360 * seg(t, FALL.launch, d0), 0, 1]; }
    if (t < d1) { const q = eIn(seg(t, d0, d1)); return [...lerp3(sub(ring(d0), o.P), sub(land, o.P), q), -70 * q, o.s * 360, 0, 1 + 0.15 * q]; }
    const j = jel(t - d1, 5, 16), b = sm(seg(t, 1.75 + 0.05 * o.i, 2.35)), sc = mix(1.2, 1, b);
    return [...add3(lerp3(sub(land, o.P), [0, 0, 0], b), [0, 14 * Math.sin(PI * b), 0]), -70 * (1 - sm(seg(t, d1, d1 + 0.2))) * (1 - b), o.s * 360 * (1 + b), 0,
      sc * (1 + 0.6 * j), sc * (1 - 0.6 * j), sc * (1 + 0.6 * j)];
  }),
  // встают поровну в кольцо и кружат ближе к личу навстречу мечу
  // души отбрасывает наружу центробежной силой, они клонятся по ходу вращения (крутятся вместе с root)
  blade_orbit: soulKeys(ORB.len, (t, o) => {
    if (o.extra) return null;
    const e = ORB.spinEnv(t), a = a0(o.P), wob = Math.sin(TAU * 1.5 * t + o.i);
    return [7 * Math.cos(a) * e, (3 + wob) * e, 7 * Math.sin(a) * e, -12 * e, 0, -o.s * 18 * e, 1 + 0.08 * e];
  }),
  // три души ныряют в знак у клинка → из знака вылетают все шесть и кружат кольцом над головой →
  // свои три возвращаются на места, запасные уходят обратно в знак
  soul_summon: soulKeys(2.6, (t, o) => {
    const sig = sub([2 * Math.cos(o.i), 3, -10 + 2 * Math.sin(o.i)], o.P), lean = [-o.s * 2, 2, -2];
    if (t < 1.45) {
      if (o.extra) return [...sig, 0, 0, 0, 0.01];
      if (t < 0.8) { const p = sm(seg(t, 0, 0.8)); return [...lean.map((v) => v * p), -10 * p, o.s * 20 * p, 0, 1]; }
      const p = eIn(seg(t, 0.8 + 0.05 * o.i, 1.3)); return [...lerp3(lean, sig, p), -10 - 30 * p, o.s * (20 + 540 * p), 0, t < 1.3 ? mix(1, 0.3, p) : 0.01];
    }
    const k = [0, 2, 4, 1, 3, 5][o.i], aa = (k * TAU) / 6 + 3 * PI * seg(t, 1.45, 2.1), ry = -deg(aa);
    const orb = [8 * Math.cos(aa) - o.P[0], 40 - o.P[1] + 1.5 * Math.sin(3 * aa), 8 * Math.sin(aa) - o.P[2]];
    if (t < 2.1) { const p = eOut(seg(t, 1.45, 1.7)); return [...lerp3(sig, orb, p), 0, ry, 0, mix(0.01, 1.35, p)]; }
    const p = sm(seg(t, 2.1, 2.6));
    if (o.extra) { const q = eIn(p); return [...lerp3(orb, sig, q), -40 * q, ry - 360 * q, 0, mix(1.35, 0.01, q)]; }
    return [...lerp3(orb, [0, 0, 0], p), 0, mix(ry, Math.round(ry / 360) * 360, p), 0, mix(1.35, 1, p)];
  }),
  // левая душа летит к поднятой ладони и сжимается в сгусток → бросок по спирали к цели → раздувается и лопается →
  // проявляется на своём месте; остальные отшатываются от броска
  curse: soulKeys(1.6, (t, o) => {
    if (o.extra) return null;
    if (o.i !== 1) { const tau = t - 0.7, e = sm(seg(t, 0.6, 0.75)) * (1 - sm(seg(t, 0.9, 1.4))); return [o.s * 3 * e, 0.6 * damp(tau, 30, 6), 3 * e, 10 * e, 0, o.s * 12 * e + 8 * damp(tau, 25, 6), 1]; }
    const G = sub([-9, 37, -6], o.P), back = add3(G, [1, 3, 6]), T = sub([-2, 18, -66], o.P);
    if (t < 0.5) { const p = sm(seg(t, 0, 0.5)); return [...lerp3([0, 0, 0], G, p), 0, 720 * p, 0, mix(1, 0.6, p) + 0.05 * Math.sin(50 * t) * p]; }
    if (t < 0.65) { const p = sm(seg(t, 0.5, 0.65)); return [...add3(lerp3(G, back, p), [0.4 * Math.sin(70 * t), 0.4 * Math.sin(63 * t), 0]), 20 * p, 720, 0, 0.6 + 0.06 * Math.sin(60 * t)]; }
    if (t < 1.0) {
      const p = eIn(seg(t, 0.65, 1.0)) * 0.6 + seg(t, 0.65, 1.0) * 0.4, a = TAU * 3 * p, r = 4 * Math.sin(PI * p);
      return [...add3(lerp3(back, T, p), [r * Math.cos(a), r * Math.sin(a), 0]), mix(20, -40, p), 720 + 540 * p, 0, 0.6];
    }
    if (t < 1.2) { const q = seg(t, 1.0, 1.2), sc = q < 0.75 ? mix(0.6, 1.9, eOut(q / 0.75)) : mix(1.9, 0.01, (q - 0.75) / 0.25); return [...T, -40, 1260, 0, sc + 0.1 * Math.sin(80 * t), sc - 0.1 * Math.sin(80 * t), sc]; }
    const p = eOut(seg(t, 1.25, 1.6)); return [0, 0, 0, 0, 0, 0, t < 1.25 ? 0.01 : mix(0.01, 1, p)];
  }),

  /* ---------- атаки душами ---------- */
  // хватка: две нижние души летят к игроку (~3 блока впереди), вырастают вдвое и держат его с боков, сжимая;
  // третья встаёт перед ним и бьёт — три удара и добивающий с оборотом; держащие вздрагивают от каждого удара → все назад
  soul_barrage: soulKeys(BAR.len, (t, o) => {
    if (o.extra) return null;
    const back = sm(seg(t, 2.35, 2.8)), shake = BAR.hits.reduce((a, h) => a + damp(t - h - 0.08, 32, 9) * (h === BAR.hits.at(-1) ? 1.8 : 1), 0);
    if (o.i < 2) {                                                      // держат: правая душа справа от игрока, левая — слева
      const side = o.i === 0 ? 1 : -1, spot = sub([side * 12, BAR.tgt[1], BAR.tgt[2]], o.P);
      const go = eOut(seg(t, 0, 0.45)), grow = sm(seg(t, 0.3, 0.6)), sq = Math.sin(TAU * 1.5 * t) * seg(t, 0.6, 0.8);   // сжимают ритмично
      let v = lerp3([0, 0, 0], spot, go); v = add3(v, [0, 3 * Math.sin(PI * go), 0]); v[0] -= side * (0.6 * sq + 0.8 * shake);
      v = lerp3(v, [0, 0, 0], back);
      const sc = mix(1, 2, grow) * (1 - back) + back, w = 0.06 * sq + 0.08 * shake;
      return [...v, -10 * grow * (1 - back), side * 90 * go * (1 - back) + side * 360 * back, side * 8 * shake, sc * (1 - w), sc * (1 + w), sc * (1 + w)];
    }
    // бьющая: встаёт перед игроком, лицом к нему, замах назад-вверх → удар → отскок
    const HOV = sub([0, 26, BAR.tgt[2] + 13], o.P), go = eOut(seg(t, 0.1, 0.6));
    let v = lerp3([0, 0, 0], HOV, go), rx = 0, ry = 0, sc = 1;
    BAR.hits.forEach((h, n) => {
      const big = n === BAR.hits.length - 1, wind = sm(seg(t, h - (big ? 0.3 : 0.15), h)) * (1 - seg(t, h, h + 0.06)), hit = eIn(seg(t, h, h + 0.08)) * (1 - sm(seg(t, h + 0.1, h + 0.3)));
      v = add3(v, [0, (big ? 6 : 3) * wind - 2 * hit, (big ? 6 : 3) * wind - 9 * hit]);
      rx += 25 * wind - 50 * hit; if (big) { ry += 360 * sm(seg(t, h - 0.3, h)); sc += 0.4 * wind + 0.2 * hit; }
    });
    v = lerp3(v, [0, 0, 0], back);
    return [...v, rx * (1 - back), (ry + 360 * back) * 1, 0, sc * (1 - back) + back];
  }),
  // вихрь: кольцо душ вокруг лича — сначала свои три, потом из знака каждые 0.3 с встаёт ещё одна, до 15; кольцо
  // крутится всё быстрее и растёт с ~1.3 до ~4 блоков, души всегда поровну по кругу и смотрят наружу → кольцо
  // сжимается на миг и души разлетаются во все стороны и тают; свои три потом снова проявляются на местах
  soul_vortex: soulKeys(VORTEX.len, (t, o) => {
    const ta = VORTEX.arrive(o.i);
    if (o.extra && t < ta) return HIDE;
    const W = VORTEX.at(t, o.i), a = VORTEX.angle(t, o.i), out = [Math.cos(a), 0, Math.sin(a)];
    const yaw = -deg(a) - 90, B0 = VORTEX.burst;
    let v = sub(W, o.P), sc = 1, rx = 0;
    if (o.extra) { const p = eOut(seg(t, ta, ta + 0.35)); v = lerp3([0, 0, 0], v, p); sc = mix(0.01, 1, Math.min(1, p * 1.4)); }
    else { const p = sm(seg(t, 0, 0.5)); v = lerp3([0, 0, 0], v, p); }
    if (t > B0) {                                                              // разлёт: наружу и вверх, тают
      const q = eOut(seg(t, B0, B0 + 0.5));
      v = add3(v, [out[0] * 70 * q, 24 * q, out[2] * 70 * q]); rx = -40 * q;
      sc *= t < B0 + 0.25 ? 1 + 0.3 * q : mix(1.3, 0.01, seg(t, B0 + 0.25, B0 + 0.6));
      if (!o.extra && t > B0 + 0.6) { const r = seg(t, B0 + 0.6, VORTEX.len); return [0, 0, 0, 0, 0, 0, r <= 0 ? 0.01 : mix(0.01, 1, eOut(r))]; }   // свои — снова на местах
    }
    return [...v, rx, yaw, 0, sc];
  }, { reserve: true }),
  // метеор: свои взлетают над головой, из знака поднимаются ещё три → кружась, сливаются в огромный ком →
  // замах назад → бросок дугой ~4 блока вперёд → удар: расплёскиваются кольцом по земле → свои назад, запасные в землю
  soul_crash: soulKeys(CRASH.len, (t, o) => {
    const ph0 = (o.i * TAU) / 6, c = sub(CRASH.C, o.P), top = add3(c, [2.5 * Math.cos(ph0), 0, 2.5 * Math.sin(ph0)]);
    const T0 = CRASH.throw0, T1 = CRASH.impact, wind = add3(c, [0, 6, 10]);
    const ball = (tt, r) => { const aa = ph0 + 6 * PI * seg(tt, 0.7, T1); return [r * Math.cos(aa), 0.5 * Math.sin(30 * tt), r * Math.sin(aa)]; };
    if (t < 0.7) {
      if (o.extra) { if (t < 0.1) return HIDE; return riseFromSigil(o, top, seg(t, 0.1, 0.7)); }
      const p = sm(seg(t, 0, 0.7)), v = lerp3([0, 0, 0], top, p); v[0] += o.s * 5 * Math.sin(PI * p); return [...v, 0, o.s * 360 * p, 0, 1];
    }
    if (t < T0) { const q = seg(t, 0.7, T0); return [...add3(c, ball(t, 2.5 * (1 - 0.7 * q))), 0, -720 * q, 0, mix(1, 2.1, sm(q)) + 0.06 * Math.sin(40 * t) * q]; }
    if (t < T1) {
      const q = seg(t, T0, T1), w = sm(seg(t, T0, T0 + 0.12)), f = eIn(seg(t, T0 + 0.12, T1));
      const path = add3(lerp3(wind, sub(CRASH.hit, o.P), f), [0, 16 * Math.sin(PI * f), 0]);
      return [...add3(lerp3(add3(c, [0, 0, 0]), wind, w * (1 - f)).map((v, i) => (f > 0 ? path[i] : v)), ball(t, 0.75)), -200 * f, -720 - 360 * q, 0, 2.1];
    }
    const tau = t - T1, out = eOut(seg(tau, 0, 0.35)), j = jel(tau, 5, 14), dir = [Math.cos(ph0), 0, Math.sin(ph0)];
    const splash = add3(sub(CRASH.hit, o.P), [dir[0] * 20 * out, -3, dir[2] * 20 * out]), sc = mix(2.1, 1.2, out);
    if (o.extra) { const q = eIn(seg(t, 2.15, 2.55)), k = sc * (1 - 0.95 * q); return [...add3(splash, [0, -10 * q, 0]), 0, -1080, 0, k * (1 + 0.6 * j), k * (1 - 0.6 * j), k * (1 + 0.6 * j)]; }
    const b = sm(seg(t, 2.1, CRASH.len)), k = mix(sc, 1, b);
    return [...add3(lerp3(splash, [0, 0, 0], b), [0, 16 * Math.sin(PI * b), 0]), 0, mix(-1080, -720, b), 0, k * (1 + 0.6 * j), k * (1 - 0.6 * j), k * (1 + 0.6 * j)];
  }),
  // высасывание: летят к цели → дрожат и набухают → тянутся назад хвостом вперёд → входят в грудь лича → выходят снова
  soul_drain: soulKeys(3.2, (t, o) => {
    if (o.extra) return null;
    const far = sub([[4, 12, -22], [-4, 12, -22], [0, 19, -24]][o.i], o.P), chest = sub([0, 20, -3], o.P);
    if (t < 0.5) { const p = eOut(seg(t, 0, 0.5)); return [...lerp3([0, 0, 0], far, p), -35 * Math.sin(PI * p), o.s * 29 * Math.sin(PI * p) * (o.i === 2 ? 0.5 : 1), 0, 1]; }
    if (t < 1.7) {
      const q = seg(t, 0.5, 1.7);
      return [...add3(far, [0.35 * Math.sin(53 * t + o.i), 0.35 * Math.sin(47 * t + 1 + o.i), 0]), 10 * Math.sin(9 * (t - 0.5)) * q, 0, 0,
        1 + 0.25 * sm(q) + 0.05 * Math.sin(30 * (t - 0.5)) * (1 - seg(t, 1.5, 1.7))];
    }
    if (t < 2.4) { const p = sm(seg(t, 1.7, 2.4)); return [...lerp3(far, chest, p), 25 * Math.sin(PI * p), 0, 0, mix(1.25, 0.3, p)]; }
    if (t < 2.6) return [...chest, 0, 0, 0, mix(0.3, 0.01, seg(t, 2.4, 2.55))];
    const p = eOut(seg(t, 2.6, 3.2)), sc = t < 2.95 ? mix(0.01, 1.15, eOut(seg(t, 2.6, 2.95))) : mix(1.15, 1, sm(seg(t, 2.95, 3.2)));
    return [...lerp3(chest, [0, 0, 0], p), 0, o.s * 360 * p, 0, sc];
  }),
  // вопль-облако: свои встают перед лицом, из знака выходят ещё три → вдох (сжимаются) → крик: сбиваются в клубящееся облако →
  // облако медленно плывёт вперёд ~12 блоков, клубится и растёт → рассеивается; свои заново проявляются на местах
  soul_wail: soulKeys(WAIL.len, (t, o) => {
    const front = sub([[7, 27, -11], [-7, 27, -11], [0, 35, -10], [3, 20, -13], [-4, 22, -14], [0, 30, -14]][o.i], o.P);
    const cloud = (tt) => {   // место души в облаке: шар, который клубится
      const r = mix(5, 10, seg(tt, WAIL.scream, WAIL.end)), a = o.i * 1.7 + TAU * 0.6 * tt, b = o.i * 2.3 + TAU * 0.45 * tt;
      return add3(sub(WAIL.center(tt), o.P), [r * Math.cos(a) * Math.cos(b), r * 0.7 * Math.sin(b), r * Math.sin(a) * Math.cos(b)]);
    };
    const spin = [0, 0, 0], tum = [25 * Math.sin(3 * t + o.i), 360 * t * (o.i % 2 ? 1 : -1) * 0.4, 15 * Math.sin(2.3 * t + o.i)];
    if (t < 0.5) {
      if (o.extra) { if (t < 0.05 * (o.i - 2)) return HIDE; return riseFromSigil(o, front, seg(t, 0.05 * (o.i - 2), 0.5)); }
      const p = sm(seg(t, 0, 0.5)); return [...lerp3([0, 0, 0], front, p), 0, 0, 0, 1];
    }
    if (t < WAIL.scream) { const q = sm(seg(t, 0.5, 0.75)); return [...add3(front, [0, 0, 3 * q]), -10 * q, 0, 0, 1 - 0.25 * q + 0.04 * Math.sin(50 * t) * q]; }
    if (t < WAIL.end) {
      const e = eOut(seg(t, WAIL.scream, WAIL.scream + 0.35)), w = 0.08 * Math.sin(45 * t + o.i), sc = mix(0.75, 1.7, e) + 0.25 * seg(t, 1.2, WAIL.end);
      return [...lerp3(add3(front, [0, 0, 3]), cloud(t), e), ...tum.map((v) => v * e), sc + w, sc - w, sc + w];
    }
    if (t < WAIL.end + 0.4) { const q = seg(t, WAIL.end, WAIL.end + 0.4), sc = 1.95 * (1 - eIn(q)); return [...add3(cloud(t), [0, 4 * q, 0]).map((v, i) => v + (i === 1 ? 0 : 0)), ...tum, sc * 1.1, sc, sc * 1.1]; }
    if (o.extra) return HIDE;
    return [0, 0, 0, 0, 0, 0, t < WAIL.end + 0.4 ? 0.01 : mix(0.01, 1, eOut(seg(t, WAIL.end + 0.4, WAIL.len)))];
  }),
};

const SW = {
  // парит рядом: медленная «восьмёрка», наклоны по всем осям; в 1.6–2.8 с — флориш: взлёт, кувырок через остриё и оборот вокруг клинка
  idle: swordKeys(4, (t) => {
    const w = TAU / 4, lift = Math.sin(PI * sm(seg(t, 1.5, 2.9)));
    return [
      0.8 * Math.sin(w * t) + lift, 1 + 1.2 * Math.sin(2 * w * t + 0.6) + 6 * lift, 0.6 * Math.sin(w * t + 1.2) - 2 * lift,
      5 * Math.sin(w * t + 0.5) + 360 * sm(seg(t, 1.7, 2.7)),
      12 * Math.sin(w * t) + 360 * sm(seg(t, 1.6, 2.8)),
      -4 + 4 * Math.sin(w * t + 2) - 12 * lift,
    ];
  }),
  // летит следом, с запаздыванием: остриё назад, покачивается и «рыщет»
  walk: swordKeys(1.2, (t) => {
    const w = TAU / 1.2;
    return [1 + 0.4 * Math.sin(w * t), 2.5 + 0.8 * Math.sin(w * t - 0.8), 3 + 0.6 * Math.sin(w * t + 0.5),
      -18 + 4 * Math.sin(w * t - 1), 6 * Math.sin(w * t), -7 + 3 * Math.sin(2 * w * t)];
  }),
  // падает с неба, кувыркаясь и вращаясь, втыкается, подпрыгивает и дрожит
  spawn: swordKeys(2.6, (t) => {
    const p = seg(t, 1.2, 1.8), q = seg(t, 1.0, 1.8), tau = t - 1.8;
    const y = t < 1.8 ? 90 * (1 - eIn(p)) - 3 * eIn(p) : mix(-3, 0, sm(seg(t, 1.8, 2.6))) + 2.5 * Math.sin(PI * seg(t, 1.8, 2.15));
    return [3 * (1 - p) * Math.sin(5 * p), y, -2 * (1 - p) * Math.cos(4 * p),
      360 * eOut(q) + 6 * damp(tau, 22, 5), 1080 * eOut(q), 14 * damp(tau, 18, 4)];
  }),
  // качается всё сильнее, заваливается набок, отскакивает от земли и замирает
  death: swordKeys(3, (t) => {
    const g = seg(t, 0, 0.6), q = eIn(seg(t, 0.6, 1.1)), tau = t - 1.1;
    return [17 * q, Math.sin(PI * g) * 1.5 - 19 * q + 1.5 * Math.max(0, damp(tau, 14, 6)), 2 * q,
      8 * q + 3 * Math.sin(20 * t) * g * (1 - q), 20 * q, 6 * Math.sin(25 * t) * g * (1 - q) + 88 * q + 8 * damp(tau, 20, 6)];
  }),
  // метание как копьё: замах вверх-назад с наклоном остриём вперёд → летит бумерангом остриём по ходу полёта
  // (курс — по касательной к пути: X 90 кладёт остриё вперёд, Y поворачивает его по курсу; порядок Rz·Ry·Rx)
  // → на дальней точке разворачивается по дуге и возвращается остриём к личу → лич ловит, меч встаёт остриём вниз
  sword_throw: (() => {
    // замах: меч уходит высоко за правое плечо, остриё вперёд и чуть вверх, дрожит от напряжения →
    // бросок: по прямой ~7 блоков к цели за 0.3 с → вонзается и дрожит → разворот по дуге вправо, летит назад остриём к личу
    const L = 1.7, TW = 0.5, TH = 0.8, TR = 0.95, TC = 1.45;
    const COCK = [-5, 14, 17], HIT = [-1, -5, -112];
    const out = (s) => lerp3(COCK, HIT, s);
    const back = (u) => [mix(HIT[0], 0, u) + 16 * Math.sin(PI * u), mix(HIT[1], 0, u) + 6 * Math.sin(PI * u), mix(HIT[2], 0, sm(u))];
    let yawPrev = 0;
    const heading = (u) => {
      const a = back(Math.max(0, u - 0.01)), b = back(Math.min(1, u + 0.01));
      let yaw = (Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) * 180) / PI;
      while (yaw - yawPrev > 180) yaw -= 360;
      while (yaw - yawPrev < -180) yaw += 360;
      return (yawPrev = yaw);
    };
    const pitchOut = (Math.atan2(HIT[1] - COCK[1], -(HIT[2] - COCK[2])) * 180) / PI;   // наклон носа на прямой к цели
    let yawEnd = 0;
    return swordKeys(L, (t) => {
      if (t <= TW) {
        const p = eOut(seg(t, 0, TW - 0.1)), tr = seg(t, TW - 0.15, TW) * Math.sin(70 * t);
        return [...COCK.map((v) => v * p), 90 * p + 18 * p + 2 * tr, -10 * p, 10 * p + 2 * tr];   // остриё задрано вверх на 18°
      }
      if (t <= TH) {
        const s = eOut(seg(t, TW, TH)) * 0.6 + 0.4 * seg(t, TW, TH);                              // резко срывается, почти без торможения
        return [...out(s), mix(108, 90 + pitchOut, sm(seg(t, TW, TW + 0.1))), mix(-10, 0, seg(t, TW, TW + 0.1)), 10 * (1 - seg(t, TW, TW + 0.1))];
      }
      if (t <= TR) { yawPrev = 0; return [...HIT, 90 + pitchOut + 6 * damp(t - TH, 45, 10), 0, 7 * damp(t - TH, 40, 9)]; }    // вонзился — дрожит
      if (t <= TC) {
        const u = seg(t, TR, TC), [x, y, z] = back(u), yaw = heading(u);
        yawEnd = yaw;
        return [x, y, z, mix(90 + pitchOut, 90, sm(seg(t, TR, TR + 0.15))), yaw, -25 * Math.sin(PI * u)];   // вираж на развороте
      }
      const q = sm(seg(t, TC, L)), yawRest = Math.round(yawEnd / 360) * 360;
      return [0, 0, 0, mix(90, 0, q), mix(yawEnd, yawRest, q), 8 * damp(t - TC, 30, 8)];
    });
  })(),
  // замах вниз-назад → бросок вверх: кувыркается через остриё и взмывает на ~4 блока над целью → зависает остриём вниз,
  // покачиваясь → лич бьёт рукой — меч падает и вонзается в цель → дрожит в земле → выдёргивается и летит дугой назад
  blade_fall: swordKeys(FALL.len, (t) => {
    const P0 = [9.5, 20, -2.5], wind = sm(seg(t, 0, FALL.launch)) * (1 - seg(t, FALL.launch, FALL.launch + 0.05));
    const up = eOut(seg(t, FALL.launch, FALL.top + 0.15)), fall = eIn(seg(t, FALL.drop, FALL.hit)), pull = sm(seg(t, FALL.pull, FALL.pull + 0.15)), back = sm(seg(t, FALL.pull + 0.1, FALL.len));
    const hang = seg(t, FALL.top, FALL.drop), bob = Math.sin(TAU * 1.5 * hang) * (1 - fall);
    let v = lerp3([0, -3 * wind, 4 * wind], sub(add3(FALL.apex, [0, bob, 0]), P0), up);
    v = lerp3(v, sub(FALL.tgt, P0), fall);
    v = add3(v, [0, 7 * pull * (1 - back), 0]);
    v = add3(lerp3(v, [0, 0, 0], back), [0, 14 * Math.sin(PI * back), 0]);
    const tau = t - FALL.hit;
    const rx = -35 * wind + 720 * eOut(seg(t, FALL.launch, FALL.top + 0.3)) + 4 * damp(tau, 38, 7) * (t < FALL.pull ? 1 : 0) - 10 * Math.sin(PI * back);
    const ry = 30 * Math.sin(TAU * hang) * (1 - fall) + 720 * back, rz = 6 * Math.sin(TAU * 2 * hang) * (1 - fall) + 6 * damp(tau, 44, 7) * (t < FALL.pull ? 1 : 0);
    return [...v, rx, ry, rz];
  }),
  // пила: над головой плашмя раскручивается → срывается на ~2.5 блока и режет круги, вращаясь вокруг себя → тянется к руке → в покой
  blade_orbit: swordKeys(ORB.len, (t) => ORB.sword(t)),
  // встаёт перед личем, гаснущим вращением → вонзается → гудит (дрожь) и медленно проворачивается → выдёргивается и возвращается дугой
  soul_summon: swordKeys(2.6, (t) => {
    const p = eOut(seg(t, 0, 0.6)), d = eIn(seg(t, 0.6, 0.8)), ch = seg(t, 0.8, 2.2), back = sm(seg(t, 2.2, 2.6)), tau = t - 0.8;
    const hum = Math.sin(PI * ch) * (t < 2.2 ? 1 : 0);
    let x = -9.5 * p, y = 10 * p + 4 * Math.sin(PI * p), z = -10 * p;
    y = mix(y, -5, d);
    x = mix(x, 0, back); z = mix(z, 0, back); y = mix(y, 0, back) + 8 * Math.sin(PI * back);
    return [x, y, z,
      10 * Math.sin(PI * p) * (1 - d) + 1.5 * Math.sin(47 * t) * hum + 4 * damp(tau, 30, 7),
      720 * eOut(seg(t, 0, 0.9)) + 30 * ch + mix(0, 330, back),
      20 * Math.sin(PI * p) * (1 - d) + 2 * Math.sin(60 * t) * hum + 7 * damp(tau, 36, 7)];
  }),
  // вздрагивает в сторону проклятия: отшатывается при броске, поворачивается к цели и успокаивается с затухающей дрожью
  curse: swordKeys(1.6, (t) => {
    const e = sm(seg(t, 0.55, 0.75)) * (1 - sm(seg(t, 0.9, 1.6))), tau = t - 0.7, wob = damp(tau, 25, 6);
    return [2 * e, 2 * e + wob + 1.2 * Math.sin((TAU * t) / 1.6), -2 * e, -10 * e + 6 * wob, 25 * e + 8 * wob, -18 * e + 10 * wob];
  }),
};

/* ----- снаряды дальних атак (модель — abyss_lich_ranged.mjs): призрачные клинки и луч; в покое спрятаны под знаком ----- */
const PROPS = ['soul_beam'];
const norm3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const scl3 = (v, k) => v.map((x) => x * k);
// поворот [X, Y], при котором остриё (в покое смотрит вниз, −Y) направлено вдоль d; порядок Rz·Ry·Rx
const aim = (d) => { const [x, y, z] = norm3(d); return [deg(Math.acos(Math.max(-1, Math.min(1, -y)))), deg(Math.atan2(-x, -z))]; };
const boneKeys = (len, f, step = 0.05) => {
  const position = [], rotation = [], scale = [];
  for (let i = 0; i <= Math.round(len / step); i++) {
    const t = Math.round(i * step * 100) / 100, v = f(t) || HIDE, sx = v[6] ?? 1, sy = v[7] ?? sx, sz = v[8] ?? sx;
    position.push(K(t, v.slice(0, 3))); rotation.push(K(t, v.slice(3, 6))); scale.push(K(t, [Math.max(0.01, sx), Math.max(0.01, sy), Math.max(0.01, sz)]));
  }
  for (const ch of [position, rotation, scale]) if (ch.every((k) => k.slice(1).join() === ch[0].slice(1).join())) ch.splice(1, ch.length - 2);
  return { position, rotation, scale };
};
const hiddenProps = (len) => Object.fromEntries(PROPS.map((n) => [n, { position: [K(0, [0, 0, 0]), K(len, [0, 0, 0])], scale: [K(0, [0.01, 0.01, 0.01]), K(len, [0.01, 0.01, 0.01])] }]));

/* поток душ: сколько душ (12–24, кратно 6), разброс в градусах, точка вылета (мир) */
const STREAM = (() => {
  const n = 18, spread = 10, t1 = 0.85, dt = 0.09, base = (-4 * PI) / 180;
  let seed = 0x50f1;   // свой генератор: одинаковый разброс при каждой сборке
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const order = [0, 3, 1, 4, 2, 5], shots = [];
  for (let i = 0; i < n; i++) {
    const r = ((spread * PI) / 180) * Math.sqrt(rnd()), phi = TAU * rnd();
    shots.push({ bone: order[i % 6], t: round(t1 + dt * i), yaw: r * Math.cos(phi), pitch: base + r * Math.sin(phi) });
  }
  return { n, spread, shots, from: [0, 21, -13], len: Math.ceil((t1 + dt * (n - 1) + 1.0) * 20) / 20 };
})();

/* ----- защита: блок и парирование ----- */
const GUARD = [-9.5, 4, -7.5];   // меч поперёк груди перед личем (добавка к покою [9.5, 20, -2.5] → мир [0, 24, -10])
const DEF = {
  // блок 1.2 с: меч встаёт плашмя поперёк груди (Z 90 — клинок горизонтально, остриё к левой стороне), удар в 0.45 с
  // отбрасывает его на пару пикселей и встряхивает, меч дрожит, потом уходит на место
  sword_block: swordKeys(1.2, (t) => {
    const p = eOut(seg(t, 0, 0.2)) * (1 - sm(seg(t, 0.9, 1.2))), hit = damp(t - 0.45, 38, 7);
    return [GUARD[0] * p, GUARD[1] * p + 0.6 * hit, GUARD[2] * p + 1.5 * Math.abs(hit) * p, 8 * p + 6 * hit, 0, 90 * p + 4 * hit];
  }),
  // души встают у краёв клинка и под ним, удар сплющивает их, потом возвращаются
  soul_block: soulKeys(1.2, (t, o) => {
    if (o.extra) return null;
    const p = eOut(seg(t, 0.05, 0.25)) * (1 - sm(seg(t, 0.9, 1.2))), j = jel(t - 0.45, 6, 18);
    const spot = [[12, 22, -12], [-12, 22, -12], [0, 14, -12]][o.i];   // по краям клинка и под ним — лицо открыто
    return [...scl3(sub(spot, o.P), p), 0, 0, 0, 1 + 0.35 * j * p, 1 - 0.3 * j * p, 1 - 0.4 * j * p];
  }),
  // парирование 0.9 с: меч отходит вправо-вниз (остриё вниз-вперёд) → резкий взмах вверх-влево за 0.1 с (отбил) →
  // отскок от удара → оборот вокруг клинка и обратно на место
  sword_parry: swordKeys(0.9, (t) => {
    if (t < 0.15) { const p = eOut(seg(t, 0, 0.15)); return [2 * p, -3 * p, -6 * p, 25 * p, 0, -35 * p]; }
    if (t < 0.27) { const q = eOut(seg(t, 0.15, 0.27)); return [mix(2, -13, q), mix(-3, 9, q), mix(-6, -9, q), mix(25, 15, q), mix(0, -20, q), mix(-35, 120, q)]; }
    const tau = t - 0.27, kick = damp(tau, 32, 9), back = sm(seg(t, 0.45, 0.9));
    return [mix(-13, 0, back) + 1.5 * kick, mix(9, 0, back) + kick, mix(-9, 0, back), mix(15, 0, back) + 8 * kick, mix(-20, 0, back) + 360 * back, mix(120, 0, back) + 6 * kick];
  }),
  // держит блок: всё в позе блока, лёгкое дыхание и дрожь клинка, души покачиваются (первый и последний ключ равны)
  sword_hold: swordKeys(1.6, (t) => {
    const b = Math.sin((TAU * t) / 1.6), w = Math.sin((2 * TAU * t) / 1.6);
    return [GUARD[0], GUARD[1] + 0.5 * b, GUARD[2], 8 + 1.5 * w, 0, 90 + 1.2 * b];
  }),
  soul_hold: soulKeys(1.6, (t, o) => {
    if (o.extra) return null;
    const spot = [[12, 22, -12], [-12, 22, -12], [0, 14, -12]][o.i], b = Math.sin((TAU * t) / 1.6 + (o.i * TAU) / 3);
    return [...add3(sub(spot, o.P), [0, 0.8 * b, 0]), 0, 10 * b, 0, 1 - 0.04 * b, 1 + 0.06 * b, 1 - 0.04 * b];
  }),
  // удар по блоку: из позы блока — толчок, дрожь, назад в позу
  sword_hit: swordKeys(0.5, (t) => {
    const hit = damp(t, 38, 8), pu = Math.sin(PI * seg(t, 0, 0.35));
    return [GUARD[0], GUARD[1] + 0.6 * hit, GUARD[2] + 2 * pu, 8 + 6 * hit, 0, 90 + 4 * hit];
  }),
  soul_hit: soulKeys(0.5, (t, o) => {
    if (o.extra) return null;
    const spot = [[12, 22, -12], [-12, 22, -12], [0, 14, -12]][o.i], j = jel(t, 7, 18), pu = Math.sin(PI * seg(t, 0, 0.35));
    return [...add3(sub(spot, o.P), [0, 0, 1.5 * pu]), 0, 0, 0, 1 + 0.35 * j, 1 - 0.3 * j, 1 - 0.4 * j];
  }),
  soul_parry: soulKeys(0.9, (t, o) => {
    if (o.extra) return null;
    const e = Math.sin(PI * seg(t, 0.2, 0.55));
    return [o.s * 2.5 * e, 1.5 * e, 1.5 * e, -12 * e, o.s * 30 * e, o.s * 10 * e, 1 + 0.12 * e, 1 - 0.1 * e, 1];
  }),
};

/* луч в три стадии: [начало, конец, толщина, длина (масштаб Z), дрожь] — каждая стадия толще, длиннее и неистовее */
const BEAM3 = { charge: 0.9, stages: [[0.9, 1.9, 0.7, 2.2, 0.1], [1.9, 2.9, 1.5, 2.6, 0.2], [2.9, 4.0, 2.7, 3.0, 0.3]], end: 4.2, len: 4.7 };
const beamStage = (t) => BEAM3.stages.findIndex(([a, b]) => t >= a && t < b);
const stageP = (t, n) => seg(t, BEAM3.stages[n][0], BEAM3.stages[n][1]);
const bonePos = (len, f) => ({ position: swordKeys(len, (t) => [...f(t), 0, 0, 0]).position });

/* ----- ближний бой: поза меча параметрами [угол φ вокруг лича, радиус, высота, наклон, курс, крен] -----
   φ — где центр меча вокруг оси лича (0 — справа +X, −90 — спереди), наклон 0 — клинок горизонтально, −90 — остриё вниз (покой),
   +90 — вверх; курс — куда смотрит остриё (yawOf(φ) — наружу от лича). Позы смешиваются по параметрам — меч идёт дугой. */
const yawOf = (phi) => -phi - 90;
const REST = [-14.7, 9.82, 0, -90, 0, 0];
const pose = ([phi, R, y, pit, yaw, roll]) => { const a = (phi * PI) / 180; return [R * Math.cos(a) - 9.5, y, R * Math.sin(a) + 2.5, 90 + pit, yaw, roll]; };
const mixP = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
/** путь меча по опорным позам: [[t, поза, плавность]], плавность — функция 0…1 перехода к этой позе */
const swordPath = (len, keys, extra = () => [0, 0, 0, 0, 0, 0]) => swordKeys(len, (t) => {
  let cur = keys[0][1];
  for (let i = 1; i < keys.length; i++) { const [t0] = keys[i - 1], [t1, P, e = sm] = keys[i]; if (t >= t0) cur = mixP(keys[i - 1][1], P, e(seg(t, t0, t1))); }
  const e = extra(t); return pose(cur).map((v, i) => v + (e[i] || 0));
});
// души вздрагивают на каждом ударе: hits — моменты ударов
const soulFlinch = (len, hits) => soulKeys(len, (t, o) => {
  if (o.extra) return null;
  const e = hits.reduce((a, h) => a + Math.sin(PI * seg(t, h - 0.1, h + 0.35)), 0);
  return [o.s * 2 * e, 1.2 * e, 2 * e, -8 * e, o.s * 15 * e, o.s * 6 * e];
});
const MELEE = {
  // замах за правое плечо → рассекает полукругом перед личем → возвращается
  slash: swordPath(1.1, [[0, REST], [0.3, [40, 13, 2, 10, yawOf(40), 0]], [0.48, [-215, 15, -1, -5, yawOf(-215), -20], eIn], [1.1, REST]],
    (t) => [0, 0, 0, 0, 0, 6 * damp(t - 0.48, 30, 8)]),
  // отходит назад к правому боку остриём вперёд → выпад на ~2 блока → дрожит → назад
  thrust: swordPath(0.9, [[0, REST], [0.3, [45, 5.7, 4, 4, 0, 0]], [0.38, [-88, 30, 2, -3, 0, 0], eOut], [0.5, [-88, 29, 2, -3, 0, 0]], [0.9, REST]],
    (t) => [0, 0, 0, 3 * damp(t - 0.38, 40, 9), 0, 4 * damp(t - 0.38, 36, 9)]),
  // справа налево → слева направо ниже → взлёт над головой → рубит сверху в землю перед личем
  combo: swordPath(2.2, [[0, REST], [0.3, [30, 13, 3, 5, yawOf(30), 0]], [0.45, [-200, 15, 0, -5, yawOf(-200), -15], eIn],
    [0.7, [-205, 14, -3, 0, yawOf(-205), 5]], [0.85, [25, 15, -6, -8, yawOf(25), 15], eIn],
    [1.25, [-90, 4, 22, 80, 0, 0]], [1.4, [-90, 18, -8, -45, 0, 0], eIn], [1.7, [-90, 18, -8, -45, 0, 0]], [2.2, REST]],
    (t) => [0, 0, 0, 5 * damp(t - 1.4, 35, 8), 0, 5 * damp(t - 0.45, 30, 9) + 5 * damp(t - 0.85, 30, 9)]),
  // взлетает над головой остриём вниз → вонзается перед личем — из него взрыв душ → выдёргивается и возвращается
  nova: swordKeys(1.6, (t) => {
    const up = sm(seg(t, 0, 0.5)), d = eIn(seg(t, 0.5, 0.6)), back = sm(seg(t, 1.1, 1.6)), tau = t - 0.6;
    let v = lerp3([0, 0, 0], [-9.5, 20, 2.5], up); v = lerp3(v, [-9.5, -12, -5.5], d); v = lerp3(v, [0, 0, 0], back); v[1] += 6 * Math.sin(PI * back);
    return [...v, 4 * damp(tau, 35, 7), 720 * up + 360 * back, 5 * damp(tau, 40, 7)];
  }),
  // души сжимаются кольцом вокруг груди → взрыв: разлетаются на ~2.5 блока и раздуваются → возвращаются
  soul_nova: soulKeys(1.6, (t, o) => {
    if (o.extra) return null;
    const a0_ = (o.i * TAU) / 3, inP = sm(seg(t, 0, 0.55)), spin = TAU * 1.5 * eIn(seg(t, 0, 0.6)), out = eOut(seg(t, 0.6, 0.78)), back = sm(seg(t, 1.0, 1.6));
    const a = a0_ + spin, R = mix(4, 40, out), y = mix(20, 12, out);
    let v = lerp3([0, 0, 0], sub([R * Math.cos(a), y, R * Math.sin(a)], o.P), inP);
    v = lerp3(v, [0, 0, 0], back);
    const sc = (t < 0.6 ? mix(1, 0.7, inP) : mix(0.7, 1.5, out)) * (1 - back) + back;
    return [...v, 0, -deg(spin) * (1 - back), 0, sc];
  }),
};

const RANGED = {
  /* soul_bolt: в левой ладони из ничего собирается запасная душа (кружится, дрожит, растёт) → замах → бросок:
     душа летит по прямой далеко вперёд (~6 блоков) и тает; свои души тянутся к ладони и отшатываются при броске */
  soul_bolt: soulKeys(1.6, (t, o) => {
    const H = [-8, 21, -12], H2 = [-12, 15, -5], H3 = [-6.5, 26, -14], F = [-3, 22, -100];
    if (o.name === 'soul_x1') {
      if (t < 0.2) return HIDE;
      if (t < 0.7) { const p = seg(t, 0.2, 0.7); return [...add3(sub(H, o.P), [0.3 * Math.sin(50 * t) * p, 0.3 * Math.cos(43 * t) * p, 0]), 0, 720 * p, 0, mix(0.01, 0.75, eOut(p)) + 0.05 * Math.sin(40 * t) * p]; }
      if (t < 0.8) { const q = sm(seg(t, 0.7, 0.8)); return [...lerp3(sub(H, o.P), sub(H2, o.P), q), 0, 720, 0, 0.8]; }
      if (t < 0.95) { const q = eOut(seg(t, 0.8, 0.95)); return [...lerp3(sub(H2, o.P), sub(H3, o.P), q), -40 * q, 720, 0, mix(0.8, 1.1, q)]; }
      if (t < 1.35) { const q = seg(t, 0.95, 1.35); return [...lerp3(sub(H3, o.P), sub(F, o.P), q), -40, 720, 0, t < 1.2 ? 1.1 : mix(1.1, 0.01, seg(t, 1.2, 1.35))]; }
      return HIDE;
    }
    if (o.extra) return null;
    const e = sm(seg(t, 0.2, 0.6)) * (1 - sm(seg(t, 0.85, 1.0))), r = sm(seg(t, 0.95, 1.05)) * (1 - sm(seg(t, 1.05, 1.6)));
    const v = scl3(sub(H, o.P), 0.2 * e); v[2] += 3 * r;
    return [...v, -10 * e, 0, o.s * 10 * r, 1 - 0.1 * e];
  }),
  /* soul_volley: лич призывает шесть новых душ — они проявляются веером над ним (кружась, растут), разворачиваются
     к цели и дрожат; меч лича встаёт в центр веера; лич указывает рукой — души летят по одному, через сторону,
     далеко вперёд (~7 блоков) и тают. Свои три души остаются рядом и покачиваются */
  soul_volley: soulKeys(3, (t, o) => {
    if (o.vortex) return null;
    if (!o.extra) return [0, 1.2 * Math.sin((TAU * t) / 1.5 + o.i) * seg(t, 0, 0.4) * (1 - seg(t, 2.6, 3)), 0, 0, 0, 0];
    const k = o.i - 3, a = ((-75 + 30 * k) * PI) / 180, S = [16 * Math.sin(a), 34 + 10 * Math.cos(a), 5];
    const T = [S[0] * 0.4, 14, -110], dir = norm3(sub(T, S)), yaw = deg(Math.atan2(-dir[0], -dir[2]));
    const t0 = 0.08 * k, tf = 1.45 + 0.13 * [0, 2, 4, 5, 3, 1][k];
    if (t < t0 || t > tf + 0.3) return null;
    const p = eOut(seg(t, t0, t0 + 0.4)), ap = sm(seg(t, 0.6 + 0.04 * k, 1.0 + 0.04 * k));
    let v = add3(sub(S, o.P), [0, -6 * (1 - p) + 0.5 * Math.sin(8 * t + k) * (t < tf ? 1 : 0), 0]);
    v = add3(v, scl3(dir, -2 * Math.sin(PI * seg(t, tf - 0.2, tf))));                // отвод перед броском
    const q = eIn(seg(t, tf, tf + 0.3));
    v = add3(v, scl3(dir, 120 * q));
    const sc = t > tf + 0.22 ? mix(1.1, 0.01, seg(t, tf + 0.22, tf + 0.3)) : mix(0.01, 1, p) + 0.1 * q;
    return [...v, -35 * ap - 15 * q, yaw * ap + o.s * 360 * (1 - p), 0, sc + 0.04 * Math.sin(30 * t) * ap * (t < tf ? 1 : 0)];
  }, { reserve: true }),
  /* soul_stream: поток душ — лич сводит ладони перед собой, из точки между ними одна за другой вылетают души
     (STREAM.n штук; шесть запасных костей стреляют по очереди, каждая по n/6 раз). У каждой души своё направление:
     случайное отклонение от центра до STREAM.spread° (конус, сид постоянный — анимация одна и та же при каждом запуске).
     Душа проявляется с вращением, летит ~7.5 блока вперёд и тает. Свои три кружат у ладоней. */
  soul_stream: soulKeys(STREAM.len, (t, o) => {
    if (o.vortex) return null;
    const S = STREAM.from;
    if (!o.extra) {
      const p = sm(seg(t, 0.3, 0.8)) * (1 - sm(seg(t, STREAM.len - 0.6, STREAM.len))), th = (o.i * TAU) / 3 + TAU * 1.6 * seg(t, 0.3, STREAM.len);
      const rp = sub(add3(S, [6 * Math.cos(th), 6 * Math.sin(th), 3]), o.P);
      return [...scl3(rp, p), 0, 0, -deg(th) * p, 1 + 0.08 * Math.sin(25 * t) * p];
    }
    const k = o.i - 3;
    for (const sh of STREAM.shots) {
      if (sh.bone !== k || t < sh.t - 0.15 || t > sh.t + 0.38) continue;
      const { yaw, pitch } = sh, d = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
      if (t < sh.t) { const p = eOut(seg(t, sh.t - 0.15, sh.t)); return [...add3(sub(S, o.P), scl3(d, 2 * p)), deg(pitch) * p, deg(yaw) * p + 360 * (1 - p), 0, mix(0.01, 0.9, p)]; }
      const q = eIn(seg(t, sh.t, sh.t + 0.35)), sc = t > sh.t + 0.28 ? mix(1, 0.01, seg(t, sh.t + 0.28, sh.t + 0.36)) : 0.9 + 0.1 * q;
      return [...add3(sub(S, o.P), scl3(d, 2 + 118 * q)), deg(pitch) - 25 * q, deg(yaw), 0, sc];
    }
    return null;
  }, { reserve: true }),
  /* soul_beam: лич сводит руки перед собой, три души встают кольцом перед ладонями и раскручиваются → луч в три стадии:
     с каждой стадией кольцо шире, души крутятся быстрее и набухают → луч гаснет, души возвращаются */
  soul_beam: soulKeys(BEAM3.len, (t, o) => {
    if (o.extra) return null;
    const Rc = [0, 21, -12], s3 = BEAM3.stages.map((_, n) => stageP(t, n));
    const spin = TAU * (0.6 * eIn(seg(t, 0.3, BEAM3.charge)) + 1.4 * s3[0] + 2.4 * s3[1] + 4 * s3[2]), th = (o.i * TAU) / 3 + spin;
    const R = 5 + 1.2 * sm(seg(t, 1.9, 2.05)) + 1.3 * sm(seg(t, 2.9, 3.05)), p = sm(seg(t, 0.2, 0.8)), b = sm(seg(t, BEAM3.end, BEAM3.len));
    const rp = sub(add3(Rc, [R * Math.cos(th), R * Math.sin(th), 0]), o.P), rz = -deg(spin) * p, st = beamStage(t);
    const sc = 1 + [0, 0.12, 0.28][Math.max(0, st)] * (st >= 0 ? 1 : 0) + (st >= 0 ? 0.04 * (st + 1) * Math.sin(35 * t) : 0);
    return [...lerp3(lerp3([0, 0, 0], rp, p), [0, 0, 0], b), 0, 0, mix(rz, Math.round(rz / 360) * 360, b), mix(sc, 1, b)];
  }),
  // луч: в начале каждой стадии вспышка (толщина резко выше и оседает), дальше дрожит с силой стадии; в конце гаснет
  beam: (len) => boneKeys(len, (t) => {
    const off = sub([0, 21, -7], BEAM);
    if (t < BEAM3.charge || t > BEAM3.end) return null;
    const n = beamStage(t);
    if (n < 0) { const s = mix(1, 0.01, seg(t, BEAM3.stages[2][1], BEAM3.end)), [, , th, L] = BEAM3.stages[2]; return [...off, 0, 0, 0, th * s, th * s, L]; }
    const [a, , th, L, j] = BEAM3.stages[n], flare = Math.exp(-12 * (t - a)) * (0.6 + 0.3 * n), grow = n === 0 ? eOut(seg(t, a, a + 0.15)) : 1;
    const w = th * grow * (1 + flare + j * (0.5 + 0.5 * Math.sin(40 * t)) + 0.5 * j * Math.sin(23 * t + n));
    const Lp = n === 0 ? L * eOut(seg(t, a, a + 0.15)) : mix(BEAM3.stages[n - 1][3], L, eOut(seg(t, a, a + 0.15)));
    return [...off, 0, 0, 0, w, w, Lp];
  }),
};

export default (editor) => editor.batch(() => {
  // у каждой анимации снаряды дальних атак спрятаны, если она сама не задаёт их ключи
  const addAnim = (o) => editor.addAnimation({ ...o, bones: { ...hiddenProps(o.length), ...o.bones } });
  // прошлая версия: залп призрачными клинками — заменён залпом душ
  for (const old of ['ghost_blades', 'soul_rain']) if (editor.listAnimations().some((a) => (a.name || a) === old)) editor.removeAnimation(old);   // убраны
  /* ----- idle: парение 4 с ----- */
  addAnim({ name: 'idle', length: 4, loop: 'loop', bones: {
    root: { position: [K(0, [0, 0, 0]), K(1, [0, 1.5, 0], 'smooth'), K(2, [0, 0, 0], 'smooth'), K(3, [0, 1.5, 0], 'smooth'), K(4, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(1, [2, 0, 0], 'smooth'), K(2, [0, 0, 0], 'smooth'), K(3, [2, 0, 0], 'smooth'), K(4, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(1.2, [-3, -10, 0], 'smooth'), K(2, [4, -14, 0], 'smooth'), K(3, [-2, 6, 0], 'smooth'), K(4, [0, 0, 0], 'smooth')] },
    // правая рука ведёт меч: на флорише поднимается и отводится к нему
    right_arm: { rotation: [K(0, [-6, 0, 8]), K(1.2, [-4, 0, 10], 'smooth'), K(1.6, [30, 0, 35], 'smooth'), K(2.4, [40, 0, 30], 'smooth'), K(2.9, [-6, 0, 8], 'smooth'), K(4, [-6, 0, 8], 'smooth')] },
    left_arm: { rotation: [K(0, [-4, 0, -8]), K(1, [2, 0, -10], 'smooth'), K(2, [-4, 0, -8], 'smooth'), K(3, [2, 0, -10], 'smooth'), K(4, [-4, 0, -8], 'smooth')] },
    right_leg: { rotation: [K(0, [6, 0, 2]), K(1, [10, 0, 2], 'smooth'), K(2, [6, 0, 2], 'smooth'), K(3, [10, 0, 2], 'smooth'), K(4, [6, 0, 2], 'smooth')] },
    left_leg: { rotation: [K(0, [10, 0, -2]), K(1, [5, 0, -2], 'smooth'), K(2, [10, 0, -2], 'smooth'), K(3, [5, 0, -2], 'smooth'), K(4, [10, 0, -2], 'smooth')] },
    mantle: { rotation: [K(0, [-4, 0, 0]), K(1, [-8, 0, 1], 'smooth'), K(2, [-4, 0, 0], 'smooth'), K(3, [-8, 0, -1], 'smooth'), K(4, [-4, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(1, [-4, 0, 3], 'smooth'), K(2, [2, 0, 0], 'smooth'), K(3, [-4, 0, -3], 'smooth'), K(4, [0, 0, 0], 'smooth')] },
    sword: SW.idle,
    ...SOUL.idle,
  } });

  /* ----- walk: полёт вперёд 1.2 с ----- */
  addAnim({ name: 'walk', length: 1.2, loop: 'loop', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.6, [0, 1, 0], 'smooth'), K(1.2, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [-10, 0, 0]), K(0.6, [-12, 0, 0], 'smooth'), K(1.2, [-10, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [8, 0, 0]), K(0.6, [10, 0, 0], 'smooth'), K(1.2, [8, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [-15, 0, 10]), K(0.6, [-22, 0, 12], 'smooth'), K(1.2, [-15, 0, 10], 'smooth')] },
    left_arm: { rotation: [K(0, [-22, 0, -12]), K(0.6, [-15, 0, -10], 'smooth'), K(1.2, [-22, 0, -12], 'smooth')] },
    right_leg: { rotation: [K(0, [-25, 0, 2]), K(0.6, [-32, 0, 2], 'smooth'), K(1.2, [-25, 0, 2], 'smooth')] },
    left_leg: { rotation: [K(0, [-32, 0, -2]), K(0.6, [-25, 0, -2], 'smooth'), K(1.2, [-32, 0, -2], 'smooth')] },
    mantle: { rotation: [K(0, [-22, 0, 0]), K(0.3, [-28, 0, 2], 'smooth'), K(0.6, [-22, 0, 0], 'smooth'), K(0.9, [-28, 0, -2], 'smooth'), K(1.2, [-22, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [-4, 0, 0]), K(0.3, [-7, 0, 3], 'smooth'), K(0.6, [-4, 0, 0], 'smooth'), K(0.9, [-7, 0, -3], 'smooth'), K(1.2, [-4, 0, 0], 'smooth')] },
    sword: SW.walk,
    ...SOUL.walk,
  } });

  /* ----- spawn: поднимается из бездны, меч падает с неба 2.6 с ----- */
  addAnim({ name: 'spawn', length: 2.6, loop: 'once', bones: {
    sigil: { scale: [K(0, [0.01, 1, 0.01]), K(0.5, [1.15, 1, 1.15], 'smooth'), K(0.8, [1, 1, 1], 'smooth')], rotation: [K(0, [0, -90, 0]), K(0.8, [0, 0, 0], 'smooth')] },
    root: { position: [K(0, [0, -40, 0]), K(0.4, [0, -40, 0]), K(1.6, [0, 2, 0], 'smooth'), K(2.1, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [-30, 0, 0]), K(1.4, [-30, 0, 0]), K(1.9, [15, 0, 0], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(1.5, [0, 0, 10]), K(1.8, [60, 0, 40], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(1.5, [0, 0, -10]), K(1.8, [60, 0, -40], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    sword: SW.spawn,
    ...SOUL.spawn,
  } });

  /* ----- death: меч падает, лич оседает и уходит в бездну 3 с (замирает) ----- */
  addAnim({ name: 'death', length: 3, loop: 'hold', bones: {
    sword: SW.death,
    ...SOUL.death,
    root: { position: [K(0, [0, 0, 0]), K(0.4, [0, 2, 0], 'smooth'), K(1.0, [0, -2, 0]), K(1.8, [0, -2, 0]), K(3, [0, -38, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.4, [12, 0, 0], 'smooth'), K(1.0, [-28, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.4, [25, 0, 0], 'smooth'), K(1.0, [-35, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [-20, 0, 40], 'smooth'), K(1.0, [25, 0, 8], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [-20, 0, -40], 'smooth'), K(1.0, [25, 0, -8], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.0, [-15, 0, 0], 'smooth')] },
    sigil: { scale: [K(0, [1, 1, 1]), K(1.8, [1, 1, 1]), K(2.2, [1.2, 1, 1.2], 'smooth'), K(3, [0.01, 1, 0.01], 'smooth')] },
  } });

  /* ----- sword_throw: метание меча 1.7 с — сильный замах всем телом, бросок, ловит возвращающийся меч ----- */
  addAnim({ name: 'sword_throw', length: 1.7, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.45, [0, 1, 3], 'smooth'), K(0.6, [0, 0, -3]), K(0.9, [0, 0, -2], 'smooth'), K(1.45, [0, 0, -1]), K(1.55, [0, 0, 1.5]), K(1.7, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.45, [12, -32, 4], 'smooth'), K(0.6, [-16, 22, -3]), K(0.9, [-10, 14, 0], 'smooth'), K(1.45, [-4, 4, 0]), K(1.55, [6, -4, 0]), K(1.7, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.45, [8, 22, 0], 'smooth'), K(0.6, [-8, -16, 0]), K(0.9, [-4, -10, 0]), K(1.7, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.45, [-140, 0, 35], 'smooth'), K(0.5, [-145, 0, 38]), K(0.6, [95, 0, 5]), K(0.9, [80, 0, 8], 'smooth'), K(1.3, [70, 0, 10]), K(1.45, [45, 0, 22], 'smooth'), K(1.7, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.45, [45, 0, -25], 'smooth'), K(0.6, [-45, 0, -20]), K(0.9, [-30, 0, -15], 'smooth'), K(1.7, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.45, [10, 0, 0], 'smooth'), K(0.6, [-28, 0, 0]), K(1.0, [-14, 0, 0], 'smooth'), K(1.7, [0, 0, 0], 'smooth')] },
    sword: SW.sword_throw,
    ...SOUL.sword_throw,
  } });

  /* ----- slash: рассечение 1.1 с — тело закручивается вправо на замахе и разворачивается за мечом ----- */
  addAnim({ name: 'slash', length: 1.1, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.3, [0, 0, 1], 'smooth'), K(0.48, [0, 0, -2]), K(1.1, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.3, [4, -30, 0], 'smooth'), K(0.48, [-8, 35, 0]), K(0.7, [-4, 28, 0], 'smooth'), K(1.1, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [0, 20, 0], 'smooth'), K(0.48, [-4, -15, 0]), K(1.1, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [20, 0, 70], 'smooth'), K(0.48, [85, 0, -40]), K(0.7, [70, 0, -35], 'smooth'), K(1.1, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [-10, 0, -15], 'smooth'), K(0.48, [10, 0, -30]), K(1.1, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.48, [-18, 0, -6]), K(1.1, [0, 0, 0], 'smooth')] },
    sword: MELEE.slash,
    ...soulFlinch(1.1, [0.48]),
  } });

  /* ----- thrust: выпад 0.9 с — лич подаётся вперёд вслед за мечом ----- */
  addAnim({ name: 'thrust', length: 0.9, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.3, [0, 0, 2], 'smooth'), K(0.38, [0, 0, -4]), K(0.5, [0, 0, -3.5]), K(0.9, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.3, [6, -15, 0], 'smooth'), K(0.38, [-14, 5, 0]), K(0.5, [-12, 5, 0]), K(0.9, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [-6, 10, 0], 'smooth'), K(0.38, [8, 0, 0]), K(0.9, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [-30, 0, 25], 'smooth'), K(0.38, [92, 0, 0]), K(0.5, [88, 0, 0]), K(0.9, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [20, 0, -10], 'smooth'), K(0.38, [-25, 0, -15]), K(0.9, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.38, [-20, 0, 0]), K(0.9, [0, 0, 0], 'smooth')] },
    sword: MELEE.thrust,
    ...soulFlinch(0.9, [0.38]),
  } });

  /* ----- combo: три удара 2.2 с ----- */
  addAnim({ name: 'combo', length: 2.2, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.45, [0, 0, -2]), K(0.85, [0, 0, -3]), K(1.25, [0, 3, -1], 'smooth'), K(1.4, [0, -1, -4]), K(1.7, [0, -1, -4]), K(2.2, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.3, [4, -28, 0], 'smooth'), K(0.45, [-6, 32, 0]), K(0.7, [-4, 34, 0]), K(0.85, [-6, -30, 0]), K(1.25, [-14, 0, 0], 'smooth'), K(1.4, [16, 0, 0]), K(1.7, [14, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [0, 18, 0], 'smooth'), K(0.45, [-4, -15, 0]), K(0.85, [-4, 15, 0]), K(1.25, [-14, 0, 0], 'smooth'), K(1.4, [12, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [20, 0, 70], 'smooth'), K(0.45, [85, 0, -40]), K(0.7, [80, 0, -45]), K(0.85, [70, 0, 60]), K(1.25, [170, 0, 10], 'smooth'), K(1.4, [60, 0, 0]), K(1.7, [55, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.45, [10, 0, -30]), K(0.85, [20, 0, -20]), K(1.25, [160, 0, -10], 'smooth'), K(1.4, [50, 0, 0]), K(1.7, [45, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.45, [-14, 0, -6]), K(0.85, [-14, 0, 6]), K(1.25, [6, 0, 0], 'smooth'), K(1.4, [-24, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    sigil: { scale: [K(0, [1, 1, 1]), K(1.4, [1, 1, 1]), K(1.45, [1.4, 1, 1.4]), K(2.2, [1, 1, 1], 'smooth')] },
    sword: MELEE.combo,
    ...soulFlinch(2.2, [0.45, 0.85, 1.4]),
  } });

  /* ----- soul_nova: взрыв душ вокруг лича 1.6 с — сжимается, руки скрещены → руки в стороны, знак вспыхивает ----- */
  addAnim({ name: 'soul_nova', length: 1.6, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.55, [0, -2, 0], 'smooth'), K(0.62, [0, 3, 0]), K(1.0, [0, 2, 0], 'smooth'), K(1.6, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.55, [18, 0, 0], 'smooth'), K(0.62, [-14, 0, 0]), K(1.0, [-8, 0, 0], 'smooth'), K(1.6, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.55, [20, 0, 0], 'smooth'), K(0.62, [-18, 0, 0]), K(1.0, [-10, 0, 0], 'smooth'), K(1.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.55, [70, 0, -45], 'smooth'), K(0.62, [-15, 0, 95]), K(1.0, [-10, 0, 80], 'smooth'), K(1.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.55, [70, 0, 45], 'smooth'), K(0.62, [-15, 0, -95]), K(1.0, [-10, 0, -80], 'smooth'), K(1.6, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.55, [10, 0, 0], 'smooth'), K(0.62, [-35, 0, 0]), K(1.0, [-20, 0, 0], 'smooth'), K(1.6, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(0.62, [-20, 0, 0]), K(1.6, [0, 0, 0], 'smooth')] },
    sigil: { rotation: [K(0, [0, 0, 0]), K(1.6, [0, 360, 0], 'smooth')], scale: [K(0, [1, 1, 1]), K(0.55, [0.6, 1, 0.6], 'smooth'), K(0.62, [2.4, 1, 2.4]), K(1.0, [1.6, 1, 1.6], 'smooth'), K(1.6, [1, 1, 1], 'smooth')] },
    sword: MELEE.nova,
    ...MELEE.soul_nova,
  } });

  /* ----- block: блок 1.2 с — меч поперёк груди, левая ладонь упирается в клинок, удар толкает назад ----- */
  addAnim({ name: 'block', length: 1.2, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.2, [0, -1, 0], 'smooth'), K(0.45, [0, -1, 0]), K(0.52, [0, -1.5, 3]), K(0.8, [0, -1, 1.5], 'smooth'), K(1.2, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.2, [10, 0, 0], 'smooth'), K(0.45, [10, 0, 0]), K(0.52, [-6, 0, 0]), K(0.8, [6, 0, 0], 'smooth'), K(1.2, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.2, [-12, 0, 0], 'smooth'), K(0.45, [-12, 0, 0]), K(0.52, [6, 0, 0]), K(0.8, [-8, 0, 0], 'smooth'), K(1.2, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.2, [70, 0, -40], 'smooth'), K(0.45, [70, 0, -40]), K(0.52, [58, 0, -35]), K(0.8, [68, 0, -40], 'smooth'), K(1.2, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.2, [75, 0, 40], 'smooth'), K(0.45, [75, 0, 40]), K(0.52, [62, 0, 35]), K(0.8, [72, 0, 40], 'smooth'), K(1.2, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.45, [4, 0, 0]), K(0.52, [16, 0, 0]), K(1.2, [0, 0, 0], 'smooth')] },
    sigil: { scale: [K(0, [1, 1, 1]), K(0.45, [1, 1, 1]), K(0.52, [1.3, 1, 1.3]), K(1.2, [1, 1, 1], 'smooth')] },
    sword: DEF.sword_block,
    ...DEF.soul_block,
  } });

  /* ----- block_hold: блок держится (цикл 1.6 с) ----- */
  addAnim({ name: 'block_hold', length: 1.6, loop: 'loop', bones: {
    root: { position: [K(0, [0, -1, 0]), K(0.8, [0, -0.6, 0], 'smooth'), K(1.6, [0, -1, 0], 'smooth')] },
    body: { rotation: [K(0, [10, 0, 0]), K(0.8, [9, 0, 0], 'smooth'), K(1.6, [10, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [-12, 0, 0]), K(0.8, [-10, 2, 0], 'smooth'), K(1.6, [-12, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [70, 0, -40]), K(0.8, [72, 0, -39], 'smooth'), K(1.6, [70, 0, -40], 'smooth')] },
    left_arm: { rotation: [K(0, [75, 0, 40]), K(0.8, [77, 0, 39], 'smooth'), K(1.6, [75, 0, 40], 'smooth')] },
    mantle: { rotation: [K(0, [4, 0, 0]), K(0.8, [6, 0, 0], 'smooth'), K(1.6, [4, 0, 0], 'smooth')] },
    sigil: { rotation: [K(0, [0, 0, 0]), K(1.6, [0, 90, 0])], scale: [K(0, [1.1, 1, 1.1]), K(1.6, [1.1, 1, 1.1])] },
    sword: DEF.sword_hold,
    ...DEF.soul_hold,
  } });

  /* ----- block_hit: удар по блоку 0.5 с — из позы блока и обратно в неё ----- */
  addAnim({ name: 'block_hit', length: 0.5, loop: 'once', bones: {
    root: { position: [K(0, [0, -1, 0]), K(0.07, [0, -1.5, 3]), K(0.5, [0, -1, 0], 'smooth')] },
    body: { rotation: [K(0, [10, 0, 0]), K(0.07, [-6, 0, 0]), K(0.25, [13, 0, 0], 'smooth'), K(0.5, [10, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [-12, 0, 0]), K(0.07, [6, 0, 0]), K(0.25, [-14, 0, 0], 'smooth'), K(0.5, [-12, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [70, 0, -40]), K(0.07, [58, 0, -35]), K(0.25, [72, 0, -40], 'smooth'), K(0.5, [70, 0, -40], 'smooth')] },
    left_arm: { rotation: [K(0, [75, 0, 40]), K(0.07, [62, 0, 35]), K(0.25, [77, 0, 40], 'smooth'), K(0.5, [75, 0, 40], 'smooth')] },
    mantle: { rotation: [K(0, [4, 0, 0]), K(0.07, [16, 0, 0]), K(0.5, [4, 0, 0], 'smooth')] },
    sigil: { scale: [K(0, [1.1, 1, 1.1]), K(0.07, [1.35, 1, 1.35]), K(0.5, [1.1, 1, 1.1], 'smooth')] },
    sword: DEF.sword_hit,
    ...DEF.soul_hit,
  } });

  /* ----- parry: парирование 0.9 с — правая рука ведёт меч взмахом снизу вверх, отскок, оборот ----- */
  addAnim({ name: 'parry', length: 0.9, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.15, [1, -1, 0], 'smooth'), K(0.27, [-1, 1, -1.5]), K(0.4, [0, 0.5, 1]), K(0.9, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.15, [8, -18, 0], 'smooth'), K(0.27, [-8, 22, 0]), K(0.4, [-4, 16, 0], 'smooth'), K(0.9, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.15, [4, 10, 0], 'smooth'), K(0.27, [-6, -12, 0]), K(0.9, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.15, [30, 0, 30], 'smooth'), K(0.27, [140, 0, -30]), K(0.4, [125, 0, -25], 'smooth'), K(0.9, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.15, [-10, 0, -10], 'smooth'), K(0.27, [-30, 0, -25]), K(0.9, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.27, [-14, 0, 0]), K(0.5, [6, 0, 0], 'smooth'), K(0.9, [0, 0, 0], 'smooth')] },
    sword: DEF.sword_parry,
    ...DEF.soul_parry,
  } });

  /* ----- blade_fall: подброс и падение клинка 2.4 с ----- */
  addAnim({ name: 'blade_fall', length: FALL.len, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.3, [0, -2, 1], 'smooth'), K(0.6, [0, 5, 0], 'smooth'), K(1.1, [0, 6, 0]), K(1.25, [0, 1, -2]), K(1.8, [0, 1, -2]), K(2.4, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.3, [-14, 15, 0], 'smooth'), K(0.6, [10, -5, 0], 'smooth'), K(1.1, [12, 0, 0]), K(1.25, [-22, 0, 0]), K(1.8, [-18, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [-10, 0, 0], 'smooth'), K(0.6, [30, 0, 0], 'smooth'), K(1.1, [28, 0, 0]), K(1.25, [-25, 0, 0]), K(1.8, [-18, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [-40, 0, 12], 'smooth'), K(0.5, [175, 0, 8]), K(1.0, [168, 0, 10], 'smooth'), K(1.12, [175, 0, 10]), K(1.25, [35, 0, 4]), K(1.8, [30, 0, 4]), K(2.15, [70, 0, 15], 'smooth'), K(2.4, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [20, 0, -25], 'smooth'), K(0.6, [-20, 0, -40], 'smooth'), K(1.1, [-15, 0, -38]), K(1.25, [40, 0, -20]), K(1.8, [35, 0, -18]), K(2.4, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.6, [-10, 0, 0], 'smooth'), K(1.1, [-6, 0, 0]), K(1.25, [-32, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(0.6, [10, 0, 0], 'smooth'), K(1.25, [-14, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    sword: SW.blade_fall,
    ...SOUL.blade_fall,
  } });

  /* ----- blade_orbit: пила — меч режет круги, лич крутится за ним 2.8 с ----- */
  {
    const L = ORB.len, e = (t) => ORB.spinEnv(t), up = (t) => sm(seg(t, 0, 0.45)) * (1 - sm(seg(t, 0.5, 0.75)));
    const fin = (t) => sm(seg(t, 2.45, 2.8)), jolt = (t) => damp(t - 2.45, 30, 8);   // поймал меч — рывок
    const rootRot = boneRot(L, (t) => [0, ORB.rootYaw(t), 0]).rotation;
    rootRot[rootRot.length - 1] = [L, 0, 0, 0, 'step'];   // −720° и 0 — одна и та же поза: в конце без раскрутки назад
    addAnim({ name: 'blade_orbit', length: L, loop: 'once', bones: {
      root: { rotation: rootRot, ...bonePos(L, (t) => [0, 4 * sm(seg(t, 0, 0.5)) * (1 - fin(t)) + 1.5 * Math.sin(TAU * 2 * t) * e(t), 0]) },
      body: boneRot(L, (t) => [-6 * up(t) + 8 * e(t) + 3 * jolt(t), 0, 9 * e(t)]),
      hi_head: boneRot(L, (t) => [14 * up(t) + 10 * e(t), -12 * e(t), 0]),
      right_arm: boneRot(L, (t) => { const a = sm(seg(t, 0, 0.4)) * (1 - sm(seg(t, 0.5, 0.7))), s_ = Math.max(e(t), sm(seg(t, 0.5, 0.7)) * (1 - fin(t))); return [168 * a + 6 * Math.sin(TAU * 1.2 * t) * e(t), 0, 12 * a + 84 * s_ * (1 - a) - 5 * jolt(t)]; }),
      left_arm: boneRot(L, (t) => [30 * up(t), 0, -20 * up(t) - 62 * e(t)]),
      mantle: boneRot(L, (t) => [-8 * up(t) - 32 * e(t) + 4 * Math.sin(TAU * 3 * t) * e(t), 0, 10 * e(t)]),
      plume: boneRot(L, (t) => [-10 * e(t), 0, 22 * e(t)]),
      right_leg: boneRot(L, (t) => [-12 * e(t), 0, 14 * e(t)]),
      left_leg: boneRot(L, (t) => [-8 * e(t), 0, 18 * e(t)]),
      sword: SW.blade_orbit,
      ...SOUL.blade_orbit,
    } });
  }

  /* ----- soul_summon: призыв душ 2.6 с ----- */
  addAnim({ name: 'soul_summon', length: 2.6, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.8, [0, 1, 0], 'smooth'), K(1.4, [0, 6, 0], 'smooth'), K(2.1, [0, 6, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.8, [-8, 0, 0], 'smooth'), K(1.4, [5, 0, 0], 'smooth'), K(2.1, [5, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.8, [-15, 0, 0], 'smooth'), K(1.4, [16, 0, 0], 'smooth'), K(2.1, [16, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [70, 0, 10], 'smooth'), K(0.8, [20, 0, 10]), K(1.4, [160, 0, 25], 'smooth'), K(2.1, [165, 0, 28]), K(2.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.8, [-10, 0, -10], 'smooth'), K(1.4, [160, 0, -25], 'smooth'), K(2.1, [165, 0, -28]), K(2.6, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.4, [-20, 0, 0], 'smooth'), K(2.1, [-22, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(1.4, [8, 0, 3], 'smooth'), K(2.1, [6, 0, -3]), K(2.6, [0, 0, 0], 'smooth')] },   // голова запрокинута — коса висит
    sword: SW.soul_summon,
    ...SOUL.soul_summon,
    // знак на земле разгорается и проворачивается
    sigil: {
      scale: [K(0, [1, 1, 1]), K(0.8, [1, 1, 1]), K(1.1, [1.45, 1, 1.45], 'smooth'), K(1.6, [1.3, 1, 1.3], 'smooth'), K(2.1, [1.4, 1, 1.4], 'smooth'), K(2.6, [1, 1, 1], 'smooth')],
      rotation: [K(0, [0, 0, 0]), K(0.8, [0, 0, 0]), K(2.6, [0, 90, 0], 'smooth')],
    },
  } });

  /* ----- curse: проклятие 1.6 с — левая ладонь вверх копит сгусток, замах и бросок ----- */
  addAnim({ name: 'curse', length: 1.6, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.5, [0, 2, 0], 'smooth'), K(0.7, [0, 1, -2]), K(1.6, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.5, [6, -15, 0], 'smooth'), K(0.65, [8, -24, 0], 'smooth'), K(0.75, [-10, 22, 0]), K(1.1, [-8, 18, 0]), K(1.6, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.5, [18, 12, 0], 'smooth'), K(0.65, [14, 14, 0]), K(0.75, [-6, -16, 0]), K(1.1, [-4, -14, 0]), K(1.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [160, 0, -25], 'smooth'), K(0.65, [178, 0, -15], 'smooth'), K(0.75, [80, 0, -4]), K(1.1, [92, 0, -6]), K(1.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [10, 0, 20], 'smooth'), K(0.75, [-25, 0, 35]), K(1.1, [-20, 0, 30]), K(1.6, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.65, [-6, 0, -4], 'smooth'), K(0.75, [-22, 0, 6]), K(1.6, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(0.5, [8, 0, 4], 'smooth'), K(0.75, [-12, 0, -6]), K(1.6, [0, 0, 0], 'smooth')] },
    sword: SW.curse,
    ...SOUL.curse,
  } });

  /* ========== атаки душами ========== */
  /* ----- soul_barrage: хватка 2.8 с — руки вперёд, кулаки сжаты (держат), правая рука дёргается за каждым ударом ----- */
  addAnim({ name: 'soul_barrage', length: BAR.len, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.5, [0, 1, -2], 'smooth'), K(2.35, [0, 1, -2]), K(2.8, [0, 0, 0], 'smooth')] },
    body: boneRot(BAR.len, (t) => { const e = sm(seg(t, 0, 0.45)) * (1 - sm(seg(t, 2.35, 2.8))); return [-10 * e + BAR.hits.reduce((a, h) => a + 4 * damp(t - h, 30, 8), 0), 0, 0]; }),
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.45, [-10, 0, 0], 'smooth'), K(2.0, [-10, 0, 0]), K(2.15, [4, 0, 0]), K(2.35, [-8, 0, 0], 'smooth'), K(2.8, [0, 0, 0], 'smooth')] },
    left_arm: boneRot(BAR.len, (t) => { const e = sm(seg(t, 0, 0.45)) * (1 - sm(seg(t, 2.35, 2.8))), sq = Math.sin(TAU * 1.5 * t) * seg(t, 0.6, 0.8); return [85 * e + 3 * sq * e, 0, 35 * e - 4 * sq * e]; }),
    right_arm: boneRot(BAR.len, (t) => {
      const e = sm(seg(t, 0, 0.45)) * (1 - sm(seg(t, 2.35, 2.8)));
      const pump = BAR.hits.reduce((a, h, n) => a + (n === BAR.hits.length - 1 ? 1.6 : 1) * (-25 * sm(seg(t, h - 0.15, h)) * (1 - seg(t, h, h + 0.05)) + 30 * Math.sin(PI * seg(t, h, h + 0.2))), 0);
      return [85 * e + pump * e, 0, -35 * e];
    }),
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.45, [-12, 0, 0], 'smooth'), K(2.1, [-12, 0, 0]), K(2.2, [-22, 0, 0]), K(2.8, [0, 0, 0], 'smooth')] },
    sword: hover(BAR.len),
    ...SOUL.soul_barrage,
  } });

  /* ----- soul_vortex: вихрь душ 5.5 с — руки в стороны, лич поднимается и медленно поворачивается, знак крутится ----- */
  addAnim({ name: 'soul_vortex', length: VORTEX.len, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.5, [0, 3, 0], 'smooth'), K(4.2, [0, 6, 0], 'smooth'), K(4.5, [0, 3, 0], 'smooth'), K(4.6, [0, 7, 0]), K(5.5, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.5, [5, 0, 0], 'smooth'), K(1.6, [5, -20, 0], 'smooth'), K(2.7, [5, 20, 0], 'smooth'), K(3.8, [5, -15, 0], 'smooth'), K(4.4, [14, 0, 0], 'smooth'), K(4.6, [-14, 0, 0]), K(5.5, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.5, [15, 0, 0], 'smooth'), K(4.4, [22, 0, 0]), K(4.6, [-14, 0, 0]), K(5.5, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [-10, 0, 75], 'smooth'), K(4.2, [-5, 0, 70], 'smooth'), K(4.45, [40, 0, 30], 'smooth'), K(4.6, [-20, 0, 105]), K(5.5, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [-10, 0, -75], 'smooth'), K(4.2, [-5, 0, -70], 'smooth'), K(4.45, [40, 0, -30], 'smooth'), K(4.6, [-20, 0, -105]), K(5.5, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.5, [-15, 0, 0], 'smooth'), K(1.6, [-18, 0, 4], 'smooth'), K(2.7, [-18, 0, -4], 'smooth'), K(4.4, [-12, 0, 0], 'smooth'), K(4.6, [-34, 0, 0]), K(5.5, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(1.6, [-4, 0, 8], 'smooth'), K(2.7, [-4, 0, -8], 'smooth'), K(4.6, [-12, 0, 0]), K(5.5, [0, 0, 0], 'smooth')] },
    sigil: { rotation: [K(0, [0, 0, 0]), K(4.5, [0, -720, 0], 'smooth'), K(5.5, [0, -760, 0], 'smooth')], scale: [K(0, [1, 1, 1]), K(0.5, [1.3, 1, 1.3], 'smooth'), K(4.2, [2.2, 1, 2.2], 'smooth'), K(4.5, [1.8, 1, 1.8]), K(4.6, [2.6, 1, 2.6]), K(5.5, [1, 1, 1], 'smooth')] },
    sword: hover(VORTEX.len),
    ...SOUL.soul_vortex,
  } });

  /* ----- soul_crash: метеор 2.6 с — руки вверх, души сливаются в ком, замах назад, бросок вперёд ----- */
  addAnim({ name: 'soul_crash', length: CRASH.len, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.7, [0, 4, 0], 'smooth'), K(1.45, [0, 5, 2]), K(1.6, [0, 5, 3], 'smooth'), K(1.75, [0, 3, -3]), K(1.9, [0, 2, -3]), K(2.6, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.7, [8, 0, 0], 'smooth'), K(1.45, [10, 0, 0]), K(1.6, [20, 0, 0], 'smooth'), K(1.75, [-24, 0, 0]), K(1.95, [-20, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.7, [25, 0, 0], 'smooth'), K(1.45, [28, 0, 0]), K(1.6, [32, 0, 0], 'smooth'), K(1.75, [-12, 0, 0]), K(1.95, [-10, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.7, [165, 0, 20], 'smooth'), K(1.45, [170, 0, 20]), K(1.6, [200, 0, 12], 'smooth'), K(1.75, [60, 0, 5]), K(2.0, [55, 0, 5]), K(2.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.7, [165, 0, -20], 'smooth'), K(1.45, [170, 0, -20]), K(1.6, [200, 0, -12], 'smooth'), K(1.75, [60, 0, -5]), K(2.0, [55, 0, -5]), K(2.6, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.45, [-8, 0, 0], 'smooth'), K(1.6, [4, 0, 0], 'smooth'), K(1.75, [-30, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(0.7, [10, 0, 0], 'smooth'), K(1.6, [14, 0, 0]), K(1.75, [-14, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    sigil: { scale: [K(0, [1, 1, 1]), K(0.7, [1.3, 1, 1.3], 'smooth'), K(1.6, [1.5, 1, 1.5], 'smooth'), K(1.9, [1.1, 1, 1.1]), K(2.6, [1, 1, 1], 'smooth')] },
    sword: hover(CRASH.len),
    ...SOUL.soul_crash,
  } });

  /* ----- soul_drain: высасывание 3.2 с — руки тянутся к цели, притягивают души к груди, лич выгибается ----- */
  addAnim({ name: 'soul_drain', length: 3.2, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(2.4, [0, 0, 0]), K(2.7, [0, 3, 0], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.35, [-8, 0, 0], 'smooth'), K(1.7, [-10, 0, 0]), K(2.4, [4, 0, 0], 'smooth'), K(2.7, [12, 0, 0], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.35, [-8, 0, 0], 'smooth'), K(1.7, [-8, 0, 0]), K(2.7, [25, 0, 0], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.35, [80, 0, 12], 'smooth'), K(1.0, [75, 0, 10], 'smooth'), K(1.7, [82, 0, 12], 'smooth'), K(2.4, [35, 0, -25], 'smooth'), K(2.7, [-10, 0, 60], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.35, [80, 0, -12], 'smooth'), K(1.0, [75, 0, -10], 'smooth'), K(1.7, [82, 0, -12], 'smooth'), K(2.4, [35, 0, 25], 'smooth'), K(2.7, [-10, 0, -60], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.7, [-10, 0, 0], 'smooth'), K(2.7, [-22, 0, 0], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    sword: hover(3.2),
    ...SOUL.soul_drain,
  } });

  /* ----- soul_wail: вопль-облако 4.6 с — вдох, затем долгий крик с запрокинутой головой и раскинутыми руками, пока облако уходит ----- */
  {
    const L = WAIL.len, E = WAIL.end, S0 = WAIL.scream;
    const scr = (t) => eOut(seg(t, 0.75, S0)) * (1 - sm(seg(t, E - 0.2, E + 0.5))), tr = (t, f, ph = 0) => Math.sin(f * t + ph) * scr(t);
    addAnim({ name: 'soul_wail', length: L, loop: 'once', bones: {
      root: bonePos(L, (t) => [0, 3 * scr(t) + 0.4 * tr(t, 41), 2 * scr(t)]),
      body: boneRot(L, (t) => [-8 * sm(seg(t, 0.4, 0.75)) * (1 - scr(t)) + 12 * scr(t) + 1.2 * tr(t, 37), 0, 0]),
      hi_head: boneRot(L, (t) => [-18 * sm(seg(t, 0.4, 0.75)) * (1 - scr(t)) + 34 * scr(t) + 2 * tr(t, 53, 1), 3 * tr(t, 7), 0]),
      right_arm: boneRot(L, (t) => { const pre = sm(seg(t, 0.1, 0.6)) * (1 - scr(t)); return [60 * pre - 20 * scr(t) + 3 * tr(t, 47), 0, 15 * pre + 82 * scr(t) + 3 * tr(t, 43, 2)]; }),
      left_arm: boneRot(L, (t) => { const pre = sm(seg(t, 0.1, 0.6)) * (1 - scr(t)); return [60 * pre - 20 * scr(t) + 3 * tr(t, 45, 1), 0, -15 * pre - 82 * scr(t) - 3 * tr(t, 49)]; }),
      mantle: boneRot(L, (t) => [-30 * scr(t) + 5 * tr(t, 19), 0, 4 * tr(t, 13)]),
      plume: boneRot(L, (t) => [14 * scr(t) + 3 * tr(t, 23), 0, 5 * tr(t, 11)]),
      sigil: { scale: [K(0, [1, 1, 1]), K(0.5, [1.3, 1, 1.3], 'smooth'), K(S0, [1.6, 1, 1.6]), K(E, [1.4, 1, 1.4]), K(L, [1, 1, 1], 'smooth')] },
      sword: swordKeys(L, (t) => [-3 * scr(t), 1.2 * Math.sin((TAU * t) / L), 3 * scr(t), -15 * scr(t) + 2 * tr(t, 31), 20 * scr(t), 10 * scr(t) + 2 * tr(t, 29)]),
      ...SOUL.soul_wail,
    } });
  }

  /* ========== дальние атаки ========== */
  /* ----- soul_bolt: снаряд-душа из ладони 1.6 с ----- */
  addAnim({ name: 'soul_bolt', length: 1.6, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.95, [0, 0, 0]), K(1.05, [0, 0, 1.5]), K(1.6, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.7, [0, 8, 0], 'smooth'), K(0.8, [-2, 18, 0]), K(0.95, [-8, -15, 0]), K(1.6, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.7, [-6, -8, 0], 'smooth'), K(0.95, [-4, 12, 0]), K(1.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.25, [60, 0, -20], 'smooth'), K(0.7, [75, 0, -10], 'smooth'), K(0.8, [20, 0, -30]), K(0.95, [100, 0, -5]), K(1.2, [95, 0, -5]), K(1.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.8, [-15, 0, 25], 'smooth'), K(0.95, [-25, 0, 30]), K(1.6, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.8, [-6, 0, 4], 'smooth'), K(0.95, [-18, 0, -4]), K(1.6, [0, 0, 0], 'smooth')] },
    sword: hover(1.6),
    ...RANGED.soul_bolt,
  } });

  /* ----- soul_volley: залп душ 3 с — левая рука призывает души, правая указывает цель ----- */
  addAnim({ name: 'soul_volley', length: 3, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.6, [0, 3, 0], 'smooth'), K(2.4, [0, 3, 0]), K(3, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.5, [6, 0, 0], 'smooth'), K(1.4, [-6, 8, 0], 'smooth'), K(2.4, [-6, 8, 0]), K(3, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.5, [20, 0, 0], 'smooth'), K(1.0, [18, 0, 0]), K(1.4, [-4, 0, 0], 'smooth'), K(2.4, [-4, 0, 0]), K(3, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [160, 0, -20], 'smooth'), K(1.0, [155, 0, -15]), K(1.3, [10, 0, -10], 'smooth'), K(2.6, [10, 0, -10]), K(3, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(1.0, [20, 0, 10], 'smooth'), K(1.4, [95, 0, 0], 'smooth'), K(1.5, [100, 0, 0]), K(2.3, [92, 0, 0]), K(3, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.5, [-10, 0, 0], 'smooth'), K(2.1, [-16, 0, 0]), K(3, [0, 0, 0], 'smooth')] },
    sword: swordKeys(3, (t) => {
      const p = sm(seg(t, 0.2, 0.8)) * (1 - sm(seg(t, 2.5, 3))), ap = sm(seg(t, 0.7, 1.1)) * (1 - sm(seg(t, 2.4, 2.9))), [ax, ay] = aim(sub([0, 14, -110], [0, 50, 5]));
      const tr = Math.sin(30 * t) * seg(t, 1.5, 1.6) * (1 - seg(t, 2.0, 2.2));
      return [-9.5 * p, 30 * p + 0.6 * Math.sin(6 * t) * p, 7.5 * p, ax * ap + 3 * tr, ay * ap + 360 * sm(seg(t, 0.2, 0.8)), 2 * tr];
    }),
    ...RANGED.soul_volley,
  } });

  /* ----- soul_stream: поток душ — ладони сведены вперёд, каждый выстрел слегка толкает лича назад ----- */
  {
    const L = STREAM.len, t1 = STREAM.shots[0].t, tN = STREAM.shots.at(-1).t;
    const kick = (t) => STREAM.shots.reduce((a, sh) => a + damp(t - sh.t, 30, 14), 0);
    addAnim({ name: 'soul_stream', length: L, loop: 'once', bones: {
      root: { position: [K(0, [0, 0, 0]), K(0.6, [0, 2, 0], 'smooth'), K(tN + 0.4, [0, 2, 1.5]), K(L, [0, 0, 0], 'smooth')] },
      body: swordKeysLike(L, (t) => [0, 0, 0, -6 * sm(seg(t, 0, 0.6)) * (1 - sm(seg(t, L - 0.6, L))) + 3 * sm(seg(t, t1, t1 + 0.2)) * (1 - sm(seg(t, L - 0.6, L))) + 1.2 * kick(t), 0, 0]),
      hi_head: { rotation: [K(0, [0, 0, 0]), K(0.6, [-8, 0, 0], 'smooth'), K(t1, [-6, 0, 0]), K(t1 + 0.15, [4, 0, 0]), K(tN + 0.4, [4, 0, 0]), K(L, [0, 0, 0], 'smooth')] },
      right_arm: swordKeysLike(L, (t) => { const p = sm(seg(t, 0, 0.6)) * (1 - sm(seg(t, L - 0.6, L))); return [0, 0, 0, 88 * p + 4 * kick(t), 0, -14 * p]; }),
      left_arm: swordKeysLike(L, (t) => { const p = sm(seg(t, 0, 0.6)) * (1 - sm(seg(t, L - 0.6, L))); return [0, 0, 0, 88 * p + 4 * kick(t), 0, 14 * p]; }),
      mantle: { rotation: [K(0, [0, 0, 0]), K(t1, [-6, 0, 0], 'smooth'), K(t1 + 0.2, [-24, 0, 0]), K(tN + 0.4, [-22, 0, 0]), K(L, [0, 0, 0], 'smooth')] },
      plume: { rotation: [K(0, [0, 0, 0]), K(t1, [0, 0, 0]), K(t1 + 0.2, [-10, 0, 0]), K(tN + 0.4, [-8, 0, 0]), K(L, [0, 0, 0], 'smooth')] },
      sigil: { rotation: [K(0, [0, 0, 0]), K(L, [0, 720, 0], 'smooth')], scale: [K(0, [1, 1, 1]), K(0.6, [1.25, 1, 1.25], 'smooth'), K(tN + 0.4, [1.25, 1, 1.25]), K(L, [1, 1, 1], 'smooth')] },
      sword: hover(L),
      ...RANGED.soul_stream,
    } });
  }

  /* ----- soul_beam: луч душ в три стадии 4.7 с — руки сведены вперёд, отдача и дрожь растут со стадией ----- */
  {
    const L = BEAM3.len, E = BEAM3.end, st = BEAM3.stages, on = (t) => sm(seg(t, 0, 0.6)) * (1 - sm(seg(t, E, L)));
    const push = (t) => 1.5 * sm(seg(t, st[0][0], st[0][0] + 0.15)) + 1.5 * sm(seg(t, st[1][0], st[1][0] + 0.15)) + 2.5 * sm(seg(t, st[2][0], st[2][0] + 0.15));
    const jolt = (t) => st.reduce((a, [s0], n) => a + (n + 1) * damp(t - s0, 30, 9), 0);
    const trem = (t) => { const n = beamStage(t); return n < 0 ? 0 : (n + 1) * Math.sin(47 * t); };
    addAnim({ name: 'soul_beam', length: L, loop: 'once', bones: {
      root: bonePos(L, (t) => [0.15 * trem(t), 0.1 * trem(t), push(t) * (1 - sm(seg(t, E, L)))]),
      body: boneRot(L, (t) => [-6 * on(t) + (2 + 2 * Math.max(0, beamStage(t))) * (t >= st[0][0] && t < E ? 1 : 0) + 3 * jolt(t), 0, 0]),
      hi_head: boneRot(L, (t) => [-6 * on(t) + 2 * jolt(t) + 0.6 * trem(t), 0, 0]),
      right_arm: boneRot(L, (t) => [85 * on(t) + 6 * (t >= st[0][0] && t < E ? 1 : 0) + 3 * jolt(t) + 0.8 * trem(t), 0, -15 * on(t)]),
      left_arm: boneRot(L, (t) => [85 * on(t) + 6 * (t >= st[0][0] && t < E ? 1 : 0) + 3 * jolt(t) + 0.8 * trem(t), 0, 15 * on(t)]),
      mantle: boneRot(L, (t) => { const n = beamStage(t); return [-(n < 0 ? (t > st[0][0] && t < E ? 30 : 0) : [12, 22, 34][n]) * (1 - sm(seg(t, E, L))) - 3 * jolt(t), 0, 0]; }),
      plume: boneRot(L, (t) => { const n = beamStage(t); return [-(n < 0 ? 0 : [6, 10, 16][n]) - 2 * jolt(t), 0, 0]; }),
      sigil: { rotation: [K(0, [0, 0, 0]), K(L, [0, -900, 0], 'smooth')], scale: [K(0, [1, 1, 1]), K(0.9, [1.2, 1, 1.2], 'smooth'), K(1.9, [1.2, 1, 1.2]), K(2.0, [1.35, 1, 1.35]), K(2.9, [1.35, 1, 1.35]), K(3.0, [1.55, 1, 1.55]), K(E, [1.55, 1, 1.55]), K(L, [1, 1, 1], 'smooth')] },
      sword: hover(L),
      soul_beam: RANGED.beam(L),
      ...RANGED.soul_beam,
    } });
  }
});
