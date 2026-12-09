// Анимации Лича Бездны (abyss_lich). Запуск после сборщика модели:
//   node tools/agent.mjs <file> --new zombie --run styles/examples/abyss_lich.mjs --run styles/examples/abyss_lich_anims.mjs
// или к готовому файлу: node tools/agent.mjs "library/Мобы/Лич.mob.json" --role animations --run styles/examples/abyss_lich_anims.mjs
//
// Лич парит, меч (кость sword, пивот в центре меча, мир [9.5, 20, -2.5]) летает сам по себе — им правит магия.
// idle — парение, меч покачивается рядом и раз в цикл делает оборот-флориш (как стойки персонажей в Genshin).
// Атаки босса (запуск из MythicMobs: state{s=<имя>}):
//   sword_throw — метание меча: летит копьём остриём вперёд, на дальней точке разворачивается и возвращается
//   blade_fall  — падение клинка: меч взмывает над головой, вращается и обрушивается перед личем
//   blade_orbit — вихрь: меч плашмя кружит вокруг лича двумя кругами
//   soul_summon — призыв душ: меч вонзается в землю, души ныряют в знак и вылетают кругом над головой
//   curse       — проклятие: левая рука выбрасывается вперёд, левая душа бросается к цели
// Атаки душами (души — кости soul_r / soul_l, пивот в центре головы души; их движение — тоже формулы времени):
//   soul_barrage — шквал: души по очереди бросаются вперёд, лич толкает их руками, в конце — обе разом
//   soul_vortex  — вихрь душ: кружат вокруг лича всё быстрее по поднимающейся спирали и разлетаются в стороны
//   soul_crash   — удар душ: взлетают над головой, сливаются, кружась, и обрушиваются перед личем, расплющиваясь, как желе
//   soul_drain   — высасывание: вылетают к цели, дрожат и набухают, тянутся назад и входят в грудь лича, потом выходят снова
//   soul_wail    — вопль: встают перед лицом, сжимаются (вдох), раздуваются и дрожат в крике, лич запрокидывает голову
// Знаки поворота — см. CLAUDE.md «Анимации». У меча: +X — остриё (низ) уходит вперёд, Z — наклон вбок, Y — вращение вокруг клинка.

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

/* ----- души: f(t, P, s) → [px, py, pz, rx, ry, rz, sx, sy?, sz?]; P — пивот души, s = +1 правая, −1 левая ----- */
const SR = [15, 12, -2], SL = [-14, 9, -1];             // пивоты soul_r и soul_l (мир)
const sub = (a, b) => a.map((v, i) => v - b[i]);
const lerp3 = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
const add3 = (a, b) => a.map((v, i) => v + b[i]);
const a0 = (P) => Math.atan2(P[2], P[0]), r0 = (P) => Math.hypot(P[0], P[2]);
const deg = (r) => (r * 180) / PI;
const jel = (tau, k = 5, f = 18) => (tau <= 0 ? 0 : Math.exp(-k * tau) * Math.cos(f * tau));   // желейное колыхание
const soulKeys = (len, f, step = 0.05) => {
  const out = {};
  for (const [name, P, s] of [['soul_r', SR, 1], ['soul_l', SL, -1]]) {
    const position = [], rotation = [], scale = [];
    for (let i = 0; i <= Math.round(len / step); i++) {
      const t = Math.round(i * step * 100) / 100, v = f(t, P, s), sx = v[6] ?? 1, sy = v[7] ?? sx, sz = v[8] ?? sx;
      position.push(K(t, v.slice(0, 3))); rotation.push(K(t, v.slice(3, 6))); scale.push(K(t, [Math.max(0.01, sx), Math.max(0.01, sy), Math.max(0.01, sz)]));
    }
    out[name] = { position, rotation, scale };
  }
  return out;
};
const hover = (len) => swordKeys(len, (t) => [0, 1.2 * Math.sin((TAU * t) / len), 0, 3 * Math.sin((TAU * t) / len), 0, 0]);

const SOUL = {
  // покачиваются в противофазе и дышат, как желе; раз в цикл каждая делает оборот (вслед за флоришем меча)
  idle: soulKeys(4, (t, P, s) => {
    const w = TAU / 4, ph = s > 0 ? 0 : PI, flo = sm(seg(t, s > 0 ? 2.0 : 2.4, s > 0 ? 3.0 : 3.4)), b = Math.sin(2 * w * t + ph);
    return [0.8 * Math.sin(w * t + ph), 1.6 * b + 2.5 * Math.sin(PI * flo), Math.cos(w * t + ph) - 1, 6 * Math.sin(w * t + ph + 1),
      15 * Math.sin(w * t + ph) + s * 360 * flo, 5 * b, 1 - 0.04 * b, 1 + 0.06 * b, 1 - 0.04 * b];
  }),
  // летят следом, хвосты стелются назад
  walk: soulKeys(1.2, (t, P, s) => {
    const w = TAU / 1.2, ph = s > 0 ? 0 : PI, b = Math.sin(w * t + ph), j = Math.sin(2 * w * t);
    return [0.5 * b, 2 + 0.8 * Math.sin(w * t + ph + 0.7), 5 + 0.6 * Math.sin(w * t + ph + 1.4), -25 + 5 * b, 8 * Math.sin(w * t + ph + 0.3), 5 * b * s,
      1 - 0.03 * j, 1 + 0.05 * j, 1 - 0.03 * j];
  }),
  // появляются из знака, когда лич уже поднялся: спираль наружу и «чпок» с перелётом размера
  spawn: soulKeys(2.6, (t, P, s) => {
    if (t < 1.4) return [0, -6, 0, 0, 0, 0, 0.01];
    const p = sm(seg(t, 1.4, 2.3)), a = a0(P) + s * 1.5 * PI * (1 - p), R = mix(3, r0(P), p);
    const sc = t < 1.75 ? mix(0.01, 1.25, eOut(seg(t, 1.4, 1.75))) : mix(1.25, 1, sm(seg(t, 1.75, 2.05)));
    return [R * Math.cos(a) - P[0], mix(-8, 0, p) + 3 * Math.sin(PI * p), R * Math.sin(a) - P[2], 0, s * 540 * (1 - p), 0, sc];
  }),
  // дрожат, вырываются на свободу, улетают вверх, кружась, и тают (лич уходит вниз — подъём это учитывает)
  death: soulKeys(3, (t, P, s) => {
    const g = seg(t, 0, 0.6), q = eOut(seg(t, 0.6, 2.4)), comp = 36 * sm(seg(t, 1.8, 3)), sh = 1.2 * Math.sin(45 * t) * g * (1 - q);
    return [sh + s * 8 * q, 22 * q + comp, 4 * q, -20 * q, s * 720 * q, -s * 30 * q, t < 1.6 ? 1 : mix(1, 0.01, eIn(seg(t, 1.6, 2.4)))];
  }),
  // отшатываются от броска и провожают меч взглядом
  sword_throw: soulKeys(1.8, (t, P, s) => {
    const e = sm(seg(t, 0.35, 0.6)) * (1 - sm(seg(t, 1.4, 1.8)));
    return [s * 3 * e, 2 * e + 0.8 * Math.sin((TAU * t) / 1.8), 2 * e, -10 * e, s * 25 * e, s * 8 * e, 1, 1 - 0.1 * e, 1];
  }),
  // поднимаются вихрем за мечом, удар о землю отбрасывает их в стороны и сплющивает
  blade_fall: soulKeys(2.2, (t, P, s) => {
    const pr = sm(seg(t, 0, 1.0)), down = sm(seg(t, 1.3, 1.5)), kick = sm(seg(t, 1.45, 1.6)) * (1 - sm(seg(t, 1.6, 2.2)));
    return [2 * Math.sin(4 * PI * pr) * (1 - down) + s * 5 * kick, 8 * pr * (1 - down), 2 * (1 - Math.cos(4 * PI * pr)) * (1 - down) + 2 * kick,
      -10 * kick, s * 360 * eIn(seg(t, 0, 1.3)), -s * 35 * kick, 1 + 0.2 * kick, 1 - 0.3 * kick, 1 + 0.2 * kick];
  }),
  // кружат ближе к личу навстречу мечу
  blade_orbit: soulKeys(2.4, (t, P, s) => {
    const env = sm(seg(t, 0, 0.35)) * (1 - sm(seg(t, 2.05, 2.4))), a = a0(P) - TAU * sm(seg(t, 0.2, 2.2)), R = mix(r0(P), 9, env);
    return [R * Math.cos(a) - P[0], (2 + 2 * Math.sin(2 * a)) * env, R * Math.sin(a) - P[2], -20 * env, -deg(a - a0(P)) + (s < 0 ? 180 * env : 0), 8 * Math.sin(3 * a) * env];
  }),
  // склоняются к мечу → ныряют в знак у клинка → вылетают и кружат над головой, увеличившись → возвращаются
  soul_summon: soulKeys(2.6, (t, P, s) => {
    const sig = sub([s * 2, 3, -10], P), lean = [-s * 2, 2, -2];
    if (t < 0.8) { const p = sm(seg(t, 0, 0.8)); return [...lean.map((v) => v * p), -10 * p, s * 20 * p, 0, 1]; }
    if (t < 1.45) { const p = eIn(seg(t, 0.8, 1.3)); return [...lerp3(lean, sig, p), -10 - 30 * p, s * (20 + 540 * p), 0, t < 1.3 ? mix(1, 0.3, p) : 0.01]; }
    const aa = a0(P) + 3 * PI * seg(t, 1.45, 2.1), ry = -deg(aa - a0(P));
    const orb = [7 * Math.cos(aa) - P[0], 38 - P[1] + 1.5 * Math.sin(4 * aa), 7 * Math.sin(aa) - P[2]];
    if (t < 2.1) { const p = eOut(seg(t, 1.45, 1.7)); return [...lerp3(sig, orb, p), 0, ry, 0, mix(0.01, 1.35, p)]; }
    const p = sm(seg(t, 2.1, 2.6));
    return [...lerp3(orb, [0, 0, 0], p), 0, mix(ry, Math.round(ry / 360) * 360, p), 0, mix(1.35, 1, p)];
  }),
  // левая душа отшатывается к плечу и бросается к цели по ходу руки, правая вздрагивает
  curse: soulKeys(1, (t, P, s) => {
    const tau = t - 0.45;
    if (s > 0) return [0, 0.6 * damp(tau, 30, 6), 0, 0, 0, 10 * damp(tau, 25, 6)];
    const back = [2, 4, 4], hit = [10, 11, -22];
    if (t < 0.3) { const p = sm(seg(t, 0, 0.3)); return [...lerp3([0, 0, 0], back, p), 15 * p, 0, 0, 1 - 0.15 * p]; }
    if (t < 0.45) { const p = eOut(seg(t, 0.3, 0.45)); return [...lerp3(back, hit, p), mix(15, -50, p), -17 * p, 0, mix(0.85, 1.2, p)]; }
    if (t < 0.65) return [...add3(hit, [0.4 * Math.sin(60 * t), 0.4 * Math.cos(50 * t), 0]), mix(-50, -20, seg(t, 0.45, 0.65)), -17, 0, 1.2];
    const p = sm(seg(t, 0.65, 1));
    return [...lerp3(hit, [0, 0, 0], p), mix(-20, 0, p), mix(-17, 0, p), 0, mix(1.2, 1, p)];
  }),

  /* ---------- атаки душами ---------- */
  // шквал: по очереди бросаются вперёд (замах назад → рывок, хвост вытянут → возврат с оборотом), в конце обе разом
  soul_barrage: soulKeys(2.4, (t, P, s) => {
    let L = 0, W = 0, spin = 0;
    for (const t0 of s > 0 ? [0.3, 1.1, 1.95] : [0.7, 1.5, 1.95]) {
      const out = eOut(seg(t, t0, t0 + 0.15)), back = sm(seg(t, t0 + 0.2, t0 + 0.45));
      L += out * (1 - back); W += Math.sin(PI * seg(t, t0 - 0.15, t0)); spin += back;
    }
    return [-P[0] * 0.55 * L, 4 * L, -24 * L + 3 * W, -45 * L + 12 * W, s * 360 * spin, 0, 1 + 0.12 * L, 1 + 0.12 * L - 0.1 * W, 1 + 0.12 * L];
  }),
  // вихрь: всё быстрее кружат по поднимающейся спирали, сжимая круг → срываются и разлетаются в стороны → возвращаются
  soul_vortex: soulKeys(3, (t, P, s) => {
    const env = sm(seg(t, 0, 0.4)), a = a0(P) - 3 * TAU * eIn(seg(t, 0.2, 2.3)), rel = eOut(seg(t, 2.3, 2.6)), back = sm(seg(t, 2.6, 3));
    const R = mix(mix(r0(P), 13, env), 26, rel), dy = 10 * Math.sin(PI * seg(t, 0.2, 2.3)) + 4 * rel;
    const ry = -deg(a - a0(P)) + (s < 0 ? 180 * env : 0);
    return [...lerp3([R * Math.cos(a) - P[0], dy, R * Math.sin(a) - P[2]], [0, 0, 0], back),
      -30 * env * (1 - back), mix(ry, Math.round(ry / 360) * 360, back), 0, 1 + 0.2 * rel * (1 - back)];
  }),
  // удар: взлетают над головой → сливаются, кружась и набухая → обрушиваются перед личем → расплющиваются и колышутся → назад
  soul_crash: soulKeys(2.4, (t, P, s) => {
    const c = sub([0, 54, -5], P), top = sub([s * 2.5, 54, -5], P), hit = sub([s * 1.5, 9, -14], P);
    if (t < 0.7) { const p = sm(seg(t, 0, 0.7)), v = lerp3([0, 0, 0], top, p); v[0] += s * 5 * Math.sin(PI * p); return [...v, 0, s * 360 * p, 0, 1]; }
    const ph0 = s > 0 ? 0 : PI;
    if (t < 1.3) {
      const q = seg(t, 0.7, 1.3), aa = ph0 + 4 * PI * q, r = 2.5 * (1 - 0.6 * q);
      return [c[0] + r * Math.cos(aa), c[1] + 0.5 * Math.sin(30 * t) * q, c[2] + r * Math.sin(aa), 0, s * 360 - deg(aa - ph0), 0, mix(1, 1.4, sm(q)) + 0.05 * Math.sin(40 * t) * q];
    }
    const from = [c[0] + s, c[1], c[2]];
    if (t < 1.5) { const p = eIn(seg(t, 1.3, 1.5)); return [...lerp3(from, hit, p), -30 * p, s * 360 - 720, 0, 1.4]; }
    const j = jel(t - 1.5, 5, 16), back = sm(seg(t, 1.9, 2.4)), sc = mix(1.4, 1, back);
    return [...lerp3(hit, [0, 0, 0], back), mix(-30, 0, back), mix(s * 360 - 720, 0, back), 0, sc * (1 + 0.5 * j), sc * (1 - 0.55 * j), sc * (1 + 0.5 * j)];
  }),
  // высасывание: летят к цели → дрожат и набухают → тянутся назад хвостом вперёд → входят в грудь лича → выходят снова
  soul_drain: soulKeys(3.2, (t, P, s) => {
    const far = sub([s * 4, 12, -22], P), chest = sub([0, 20, -3], P);
    if (t < 0.5) { const p = eOut(seg(t, 0, 0.5)); return [...lerp3([0, 0, 0], far, p), -35 * Math.sin(PI * p), s * 29 * Math.sin(PI * p), 0, 1]; }
    if (t < 1.7) {
      const q = seg(t, 0.5, 1.7);
      return [...add3(far, [0.35 * Math.sin(53 * t), 0.35 * Math.sin(47 * t + 1), 0]), 10 * Math.sin(9 * (t - 0.5)) * q, 0, 0,
        1 + 0.25 * sm(q) + 0.05 * Math.sin(30 * (t - 0.5)) * (1 - seg(t, 1.5, 1.7))];
    }
    if (t < 2.4) { const p = sm(seg(t, 1.7, 2.4)); return [...lerp3(far, chest, p), 25 * Math.sin(PI * p), 0, 0, mix(1.25, 0.3, p)]; }
    if (t < 2.6) return [...chest, 0, 0, 0, mix(0.3, 0.01, seg(t, 2.4, 2.55))];
    const p = eOut(seg(t, 2.6, 3.2)), sc = t < 2.95 ? mix(0.01, 1.15, eOut(seg(t, 2.6, 2.95))) : mix(1.15, 1, sm(seg(t, 2.95, 3.2)));
    return [...lerp3(chest, [0, 0, 0], p), 0, s * 360 * p, 0, sc];
  }),
  // вопль: встают перед лицом → вдох (сжимаются, отступают) → крик (раздуваются, дрожат, подаются вперёд) → назад
  soul_wail: soulKeys(2.2, (t, P, s) => {
    const front = sub([s * 6, 27, -9], P);
    if (t < 0.5) { const p = sm(seg(t, 0, 0.5)); return [...lerp3([0, 0, 0], front, p), 0, s * 15 * p, 0, 1]; }
    if (t < 0.75) { const q = sm(seg(t, 0.5, 0.75)); return [...add3(front, [0, 0, 2 * q]), -10 * q, s * 15, 0, 1 - 0.2 * q]; }
    if (t < 1.6) {
      const e = eOut(seg(t, 0.75, 0.85)), sc = mix(0.8, 1.55, e), w = 0.07 * Math.sin(60 * t) * e;
      return [...add3(front, [0.3 * Math.sin(70 * t) * e, 0.3 * Math.sin(61 * t) * e, 2 - 6 * e]), mix(-10, 15, e), s * 15, 0, sc + w, sc - w, sc + w];
    }
    const p = sm(seg(t, 1.6, 2.2));
    return [...lerp3(add3(front, [0, 0, -4]), [0, 0, 0], p), mix(15, 0, p), mix(s * 15, 0, p), 0, mix(1.55, 1, p)];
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
    const path = (s) => [-2 + 9 * Math.sin(TAU * s), 8 + 3 * Math.sin(PI * s), 5 - 51 * Math.sin(PI * s)];
    let yawPrev = 0;
    const heading = (s) => {                                   // угол Y, при котором остриё смотрит по ходу движения
      const a = path(Math.max(0, s - 0.01)), b = path(Math.min(1, s + 0.01)), dx = b[0] - a[0], dz = b[2] - a[2];
      let yaw = (Math.atan2(-dx, -dz) * 180) / PI;
      while (yaw - yawPrev > 180) yaw -= 360;
      while (yaw - yawPrev < -180) yaw += 360;
      return (yawPrev = yaw);
    };
    let yawEnd = 0;
    return swordKeys(1.8, (t) => {
      if (t <= 0.45) { yawPrev = 0; const p = sm(seg(t, 0, 0.45)); return [-2 * p, 8 * p, 5 * p, 90 * p, 0, 6 * p]; }
      if (t <= 1.55) {
        const s = seg(t, 0.45, 1.55), [x, y, z] = path(s), yaw = heading(s);
        yawEnd = yaw;
        return [x, y, z, 90 - 8 * Math.sin(PI * s), yaw, 6 * (1 - s) + 14 * Math.sin(TAU * s)];   // нос чуть приподнят, вираж на развороте
      }
      const p = sm(seg(t, 1.55, 1.8)), tau = t - 1.55, yawRest = Math.round(yawEnd / 360) * 360;
      return [mix(-2, 0, p), mix(8, 0, p), mix(5, 0, p), mix(90, 0, p), mix(yawEnd, yawRest, p), 8 * damp(tau, 30, 8)];
    });
  })(),
  // взлетает по спирали над головой, раскручиваясь с прецессией (как волчок) → целится → обрушивается → дрожит в земле → флориш назад
  blade_fall: swordKeys(2.2, (t) => {
    const pr = sm(seg(t, 0, 0.7)), r = 3 * Math.sin(PI * pr), sp = seg(t, 0, 1.3), ph = 6 * PI * sp, A = 14 * Math.sin(PI * sp);
    const aim = sm(seg(t, 1.15, 1.3)), drop = eIn(seg(t, 1.3, 1.45)), tau = t - 1.45, back = sm(seg(t, 1.9, 2.2));
    let x = -9.5 * pr + r * Math.cos(4 * PI * pr), y = 38 * pr + (t > 0.7 && t < 1.3 ? Math.sin(TAU * (t - 0.7) / 0.6) : 0), z = 2.5 * pr + r * Math.sin(4 * PI * pr);
    x = mix(x, -9.5, drop); y = mix(y, -6, drop); z = mix(z, -18, drop);
    x = mix(x, 0, back); z = mix(z, 0, back); y = mix(y, 0, back) + 6 * Math.sin(PI * back);
    const rx = A * Math.sin(ph) + 20 * aim * (1 - back) + 3 * damp(tau, 35, 8), ry = 1080 * eIn(sp) + 360 * back, rz = A * Math.cos(ph) + 6 * damp(tau, 40, 8);
    return [x, y, z, rx, ry, rz];
  }),
  // плашмя кружит вокруг лича двумя кругами: радиус «дышит», меч то ныряет, то взмывает, клинок по касательной
  blade_orbit: swordKeys(2.4, (t) => {
    const env = sm(seg(t, 0, 0.35)) * (1 - sm(seg(t, 2.05, 2.4))), s = sm(seg(t, 0.2, 2.2));
    const th = A0 + 720 * s, a = (th * PI) / 180, R = mix(Math.hypot(R0[0], R0[1]), 16 + 2 * Math.sin(4 * PI * s), env);
    return [R * Math.cos(a) - R0[0], (-2 + 3 * Math.sin(2 * a)) * env, R * Math.sin(a) - R0[1],
      15 * Math.sin(2 * a) * env, -(th - A0), 90 * env + 10 * Math.sin(3 * a) * env];
  }),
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
  // вздрагивает в сторону проклятия: отшатывается, поворачивается к цели и успокаивается с затухающей дрожью
  curse: swordKeys(1, (t) => {
    const e = sm(seg(t, 0.25, 0.45)) * (1 - sm(seg(t, 0.55, 1))), tau = t - 0.45, wob = damp(tau, 25, 6);
    return [2 * e, 2 * e + wob, -2 * e, -10 * e + 6 * wob, 25 * e + 8 * wob, -18 * e + 10 * wob];
  }),
};

export default (editor) => editor.batch(() => {
  /* ----- idle: парение 4 с ----- */
  editor.addAnimation({ name: 'idle', length: 4, loop: 'loop', bones: {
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
  editor.addAnimation({ name: 'walk', length: 1.2, loop: 'loop', bones: {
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
  editor.addAnimation({ name: 'spawn', length: 2.6, loop: 'once', bones: {
    sigil: { scale: [K(0, [0.01, 1, 0.01]), K(0.5, [1.15, 1, 1.15], 'smooth'), K(0.8, [1, 1, 1], 'smooth')], rotation: [K(0, [0, -90, 0]), K(0.8, [0, 0, 0], 'smooth')] },
    root: { position: [K(0, [0, -40, 0]), K(0.4, [0, -40, 0]), K(1.6, [0, 2, 0], 'smooth'), K(2.1, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [-30, 0, 0]), K(1.4, [-30, 0, 0]), K(1.9, [15, 0, 0], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(1.5, [0, 0, 10]), K(1.8, [60, 0, 40], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(1.5, [0, 0, -10]), K(1.8, [60, 0, -40], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    sword: SW.spawn,
    ...SOUL.spawn,
  } });

  /* ----- death: меч падает, лич оседает и уходит в бездну 3 с (замирает) ----- */
  editor.addAnimation({ name: 'death', length: 3, loop: 'hold', bones: {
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

  /* ----- sword_throw: метание меча 1.8 с ----- */
  editor.addAnimation({ name: 'sword_throw', length: 1.8, loop: 'once', bones: {
    body: { rotation: [K(0, [0, 0, 0]), K(0.4, [6, -15, 0], 'smooth'), K(0.6, [-10, 12, 0]), K(1.4, [-4, 6, 0], 'smooth'), K(1.8, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.4, [5, 10, 0], 'smooth'), K(0.6, [-5, -8, 0]), K(1.8, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [-50, 0, 25], 'smooth'), K(0.6, [80, 0, 10]), K(1.3, [70, 0, 10]), K(1.55, [40, 0, 20], 'smooth'), K(1.8, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [20, 0, -20], 'smooth'), K(0.6, [-30, 0, -15]), K(1.8, [0, 0, 0], 'smooth')] },
    sword: SW.sword_throw,
    ...SOUL.sword_throw,
  } });

  /* ----- blade_fall: падение клинка 2.2 с ----- */
  editor.addAnimation({ name: 'blade_fall', length: 2.2, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.6, [0, 4, 0], 'smooth'), K(1.3, [0, 5, 0]), K(1.45, [0, -1, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.6, [8, 0, 0], 'smooth'), K(1.3, [10, 0, 0]), K(1.45, [-18, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.6, [18, 0, 0], 'smooth'), K(1.3, [18, 0, 0]), K(1.45, [-20, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.6, [165, 0, 10], 'smooth'), K(1.3, [170, 0, 10]), K(1.45, [50, 0, 5]), K(1.9, [45, 0, 5]), K(2.2, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.6, [140, 0, -15], 'smooth'), K(1.3, [150, 0, -15]), K(1.45, [40, 0, -5]), K(2.2, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.3, [-6, 0, 0], 'smooth'), K(1.45, [-25, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    sword: SW.blade_fall,
    ...SOUL.blade_fall,
  } });

  /* ----- blade_orbit: вихрь — меч плашмя кружит вокруг лича 2.4 с ----- */
  editor.addAnimation({ name: 'blade_orbit', length: 2.4, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.3, [0, 3, 0], 'smooth'), K(2.1, [0, 3, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.3, [4, 0, 0], 'smooth'), K(1.2, [4, -20, 0], 'smooth'), K(2.1, [4, 20, 0], 'smooth'), K(2.4, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [10, 0, 0], 'smooth'), K(2.1, [10, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [0, 0, 70], 'smooth'), K(2.1, [0, 0, 75]), K(2.4, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [0, 0, -70], 'smooth'), K(2.1, [0, 0, -75]), K(2.4, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.3, [-15, 0, 0], 'smooth'), K(2.1, [-18, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(0.3, [-4, 0, 8], 'smooth'), K(2.1, [-4, 0, -8]), K(2.4, [0, 0, 0], 'smooth')] },
    sword: SW.blade_orbit,
    ...SOUL.blade_orbit,
  } });

  /* ----- soul_summon: призыв душ 2.6 с ----- */
  editor.addAnimation({ name: 'soul_summon', length: 2.6, loop: 'once', bones: {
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

  /* ----- curse: проклятие 1.0 с ----- */
  editor.addAnimation({ name: 'curse', length: 1, loop: 'once', bones: {
    body: { rotation: [K(0, [0, 0, 0]), K(0.3, [4, -18, 0], 'smooth'), K(0.45, [-6, 20, 0]), K(1, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [6, 12, 0], 'smooth'), K(0.45, [-4, -14, 0]), K(1, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [-30, 0, -45], 'smooth'), K(0.45, [95, 0, -5]), K(0.7, [90, 0, -8]), K(1, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.45, [-15, 0, 20]), K(1, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.45, [-14, 0, 4]), K(1, [0, 0, 0], 'smooth')] },
    sword: SW.curse,
    ...SOUL.curse,
  } });

  /* ========== атаки душами ========== */
  /* ----- soul_barrage: шквал душ 2.4 с — руки по очереди толкают души вперёд ----- */
  editor.addAnimation({ name: 'soul_barrage', length: 2.4, loop: 'once', bones: {
    body: { rotation: [K(0, [0, 0, 0]), K(0.35, [-6, 12, 0], 'smooth'), K(0.75, [-6, -12, 0], 'smooth'), K(1.15, [-6, 12, 0], 'smooth'), K(1.55, [-6, -12, 0], 'smooth'), K(2.0, [-10, 0, 0], 'smooth'), K(2.4, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [-6, 0, 0], 'smooth'), K(2.0, [-8, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.2, [-20, 0, 15], 'smooth'), K(0.35, [85, 0, 5]), K(0.65, [10, 0, 10], 'smooth'), K(1.0, [-20, 0, 15], 'smooth'), K(1.15, [85, 0, 5]), K(1.5, [10, 0, 10], 'smooth'), K(1.85, [-25, 0, 20], 'smooth'), K(2.0, [90, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.6, [-20, 0, -15], 'smooth'), K(0.75, [85, 0, -5]), K(1.05, [10, 0, -10], 'smooth'), K(1.4, [-20, 0, -15], 'smooth'), K(1.55, [85, 0, -5]), K(1.85, [-25, 0, -20], 'smooth'), K(2.0, [90, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.35, [-10, 0, 2], 'smooth'), K(1.15, [-10, 0, -2], 'smooth'), K(2.0, [-16, 0, 0], 'smooth'), K(2.4, [0, 0, 0], 'smooth')] },
    sword: hover(2.4),
    ...SOUL.soul_barrage,
  } });

  /* ----- soul_vortex: вихрь душ 3 с — руки в стороны, лич поднимается, знак крутится ----- */
  editor.addAnimation({ name: 'soul_vortex', length: 3, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.4, [0, 3, 0], 'smooth'), K(2.3, [0, 5, 0], 'smooth'), K(2.45, [0, 2, 0]), K(3, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.4, [5, 0, 0], 'smooth'), K(1.2, [5, -20, 0], 'smooth'), K(2.0, [5, 20, 0], 'smooth'), K(2.3, [8, 0, 0], 'smooth'), K(2.45, [-10, 0, 0]), K(3, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.4, [15, 0, 0], 'smooth'), K(2.3, [20, 0, 0]), K(2.45, [-10, 0, 0]), K(3, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [-10, 0, 75], 'smooth'), K(2.3, [-5, 0, 70], 'smooth'), K(2.45, [-20, 0, 100]), K(3, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.4, [-10, 0, -75], 'smooth'), K(2.3, [-5, 0, -70], 'smooth'), K(2.45, [-20, 0, -100]), K(3, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.4, [-15, 0, 0], 'smooth'), K(1.2, [-18, 0, 4], 'smooth'), K(2.0, [-18, 0, -4], 'smooth'), K(2.45, [-30, 0, 0]), K(3, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(1.2, [-4, 0, 8], 'smooth'), K(2.0, [-4, 0, -8], 'smooth'), K(2.45, [-10, 0, 0]), K(3, [0, 0, 0], 'smooth')] },
    sigil: { rotation: [K(0, [0, 0, 0]), K(2.6, [0, -360, 0], 'smooth')], scale: [K(0, [1, 1, 1]), K(0.4, [1.3, 1, 1.3], 'smooth'), K(2.3, [1.3, 1, 1.3]), K(2.45, [1.5, 1, 1.5]), K(3, [1, 1, 1], 'smooth')] },
    sword: hover(3),
    ...SOUL.soul_vortex,
  } });

  /* ----- soul_crash: удар душ 2.4 с — руки вверх, души сливаются над головой, руки вниз — удар ----- */
  editor.addAnimation({ name: 'soul_crash', length: 2.4, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.7, [0, 4, 0], 'smooth'), K(1.3, [0, 5, 0]), K(1.5, [0, -1, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.7, [8, 0, 0], 'smooth'), K(1.3, [10, 0, 0]), K(1.5, [-18, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.7, [25, 0, 0], 'smooth'), K(1.3, [25, 0, 0]), K(1.5, [-20, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.7, [165, 0, 20], 'smooth'), K(1.0, [160, 0, 18], 'smooth'), K(1.3, [170, 0, 22], 'smooth'), K(1.5, [45, 0, 5]), K(1.9, [40, 0, 5]), K(2.4, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.7, [165, 0, -20], 'smooth'), K(1.0, [160, 0, -18], 'smooth'), K(1.3, [170, 0, -22], 'smooth'), K(1.5, [45, 0, -5]), K(1.9, [40, 0, -5]), K(2.4, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.3, [-8, 0, 0], 'smooth'), K(1.5, [-28, 0, 0]), K(2.4, [0, 0, 0], 'smooth')] },
    sigil: { scale: [K(0, [1, 1, 1]), K(1.45, [1, 1, 1]), K(1.6, [1.5, 1, 1.5], 'smooth'), K(2.4, [1, 1, 1], 'smooth')] },
    sword: hover(2.4),
    ...SOUL.soul_crash,
  } });

  /* ----- soul_drain: высасывание 3.2 с — руки тянутся к цели, притягивают души к груди, лич выгибается ----- */
  editor.addAnimation({ name: 'soul_drain', length: 3.2, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(2.4, [0, 0, 0]), K(2.7, [0, 3, 0], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.35, [-8, 0, 0], 'smooth'), K(1.7, [-10, 0, 0]), K(2.4, [4, 0, 0], 'smooth'), K(2.7, [12, 0, 0], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.35, [-8, 0, 0], 'smooth'), K(1.7, [-8, 0, 0]), K(2.7, [25, 0, 0], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.35, [80, 0, 12], 'smooth'), K(1.0, [75, 0, 10], 'smooth'), K(1.7, [82, 0, 12], 'smooth'), K(2.4, [35, 0, -25], 'smooth'), K(2.7, [-10, 0, 60], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.35, [80, 0, -12], 'smooth'), K(1.0, [75, 0, -10], 'smooth'), K(1.7, [82, 0, -12], 'smooth'), K(2.4, [35, 0, 25], 'smooth'), K(2.7, [-10, 0, -60], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.7, [-10, 0, 0], 'smooth'), K(2.7, [-22, 0, 0], 'smooth'), K(3.2, [0, 0, 0], 'smooth')] },
    sword: hover(3.2),
    ...SOUL.soul_drain,
  } });

  /* ----- soul_wail: вопль 2.2 с — вдох с опущенной головой, затем голова запрокинута, руки раскинуты ----- */
  editor.addAnimation({ name: 'soul_wail', length: 2.2, loop: 'once', bones: {
    body: { rotation: [K(0, [0, 0, 0]), K(0.75, [-6, 0, 0], 'smooth'), K(0.85, [10, 0, 0]), K(1.6, [10, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.5, [0, 0, 0]), K(0.75, [-15, 0, 0], 'smooth'), K(0.85, [30, 0, 0]), K(1.6, [28, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [30, 0, 20], 'smooth'), K(0.75, [60, 0, 10], 'smooth'), K(0.85, [-20, 0, 80]), K(1.6, [-15, 0, 85]), K(2.2, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [30, 0, -20], 'smooth'), K(0.75, [60, 0, -10], 'smooth'), K(0.85, [-20, 0, -80]), K(1.6, [-15, 0, -85]), K(2.2, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.75, [-5, 0, 0], 'smooth'), K(0.85, [-25, 0, 0]), K(1.6, [-22, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(0.85, [12, 0, 0]), K(1.6, [10, 0, 0]), K(2.2, [0, 0, 0], 'smooth')] },
    sword: hover(2.2),
    ...SOUL.soul_wail,
  } });
});
