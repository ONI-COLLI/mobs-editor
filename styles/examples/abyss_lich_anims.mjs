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
//   soul_summon — призыв душ: меч вонзается в землю, лич поднимает руки, знак на земле разгорается
//                 (сюда потом добавятся призрачные руки и души)
//   curse       — проклятие: короткий выброс левой руки (позже из ладони вылетит призрачная рука)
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
  } });

  /* ----- spawn: поднимается из бездны, меч падает с неба 2.6 с ----- */
  editor.addAnimation({ name: 'spawn', length: 2.6, loop: 'once', bones: {
    sigil: { scale: [K(0, [0.01, 1, 0.01]), K(0.5, [1.15, 1, 1.15], 'smooth'), K(0.8, [1, 1, 1], 'smooth')], rotation: [K(0, [0, -90, 0]), K(0.8, [0, 0, 0], 'smooth')] },
    root: { position: [K(0, [0, -40, 0]), K(0.4, [0, -40, 0]), K(1.6, [0, 2, 0], 'smooth'), K(2.1, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [-30, 0, 0]), K(1.4, [-30, 0, 0]), K(1.9, [15, 0, 0], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(1.5, [0, 0, 10]), K(1.8, [60, 0, 40], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(1.5, [0, 0, -10]), K(1.8, [60, 0, -40], 'smooth'), K(2.6, [0, 0, 0], 'smooth')] },
    sword: SW.spawn,
  } });

  /* ----- death: меч падает, лич оседает и уходит в бездну 3 с (замирает) ----- */
  editor.addAnimation({ name: 'death', length: 3, loop: 'hold', bones: {
    sword: SW.death,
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
  } });

  /* ----- soul_summon: призыв душ 2.6 с (позже — призрачные руки и души из знака) ----- */
  editor.addAnimation({ name: 'soul_summon', length: 2.6, loop: 'once', bones: {
    root: { position: [K(0, [0, 0, 0]), K(0.8, [0, 1, 0], 'smooth'), K(1.4, [0, 6, 0], 'smooth'), K(2.1, [0, 6, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    body: { rotation: [K(0, [0, 0, 0]), K(0.8, [-8, 0, 0], 'smooth'), K(1.4, [5, 0, 0], 'smooth'), K(2.1, [5, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.8, [-15, 0, 0], 'smooth'), K(1.4, [16, 0, 0], 'smooth'), K(2.1, [16, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.5, [70, 0, 10], 'smooth'), K(0.8, [20, 0, 10]), K(1.4, [160, 0, 25], 'smooth'), K(2.1, [165, 0, 28]), K(2.6, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.8, [-10, 0, -10], 'smooth'), K(1.4, [160, 0, -25], 'smooth'), K(2.1, [165, 0, -28]), K(2.6, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(1.4, [-20, 0, 0], 'smooth'), K(2.1, [-22, 0, 0]), K(2.6, [0, 0, 0], 'smooth')] },
    plume: { rotation: [K(0, [0, 0, 0]), K(1.4, [8, 0, 3], 'smooth'), K(2.1, [6, 0, -3]), K(2.6, [0, 0, 0], 'smooth')] },   // голова запрокинута — коса висит
    sword: SW.soul_summon,
    // знак на земле разгорается и проворачивается
    sigil: {
      scale: [K(0, [1, 1, 1]), K(0.8, [1, 1, 1]), K(1.1, [1.45, 1, 1.45], 'smooth'), K(1.6, [1.3, 1, 1.3], 'smooth'), K(2.1, [1.4, 1, 1.4], 'smooth'), K(2.6, [1, 1, 1], 'smooth')],
      rotation: [K(0, [0, 0, 0]), K(0.8, [0, 0, 0]), K(2.6, [0, 90, 0], 'smooth')],
    },
  } });

  /* ----- curse: проклятие 1.0 с (позже из ладони вылетит призрачная рука) ----- */
  editor.addAnimation({ name: 'curse', length: 1, loop: 'once', bones: {
    body: { rotation: [K(0, [0, 0, 0]), K(0.3, [4, -18, 0], 'smooth'), K(0.45, [-6, 20, 0]), K(1, [0, 0, 0], 'smooth')] },
    hi_head: { rotation: [K(0, [0, 0, 0]), K(0.3, [6, 12, 0], 'smooth'), K(0.45, [-4, -14, 0]), K(1, [0, 0, 0], 'smooth')] },
    left_arm: { rotation: [K(0, [0, 0, 0]), K(0.3, [-30, 0, -45], 'smooth'), K(0.45, [95, 0, -5]), K(0.7, [90, 0, -8]), K(1, [0, 0, 0], 'smooth')] },
    right_arm: { rotation: [K(0, [0, 0, 0]), K(0.45, [-15, 0, 20]), K(1, [0, 0, 0], 'smooth')] },
    mantle: { rotation: [K(0, [0, 0, 0]), K(0.45, [-14, 0, 4]), K(1, [0, 0, 0], 'smooth')] },
    sword: SW.curse,
  } });
});
