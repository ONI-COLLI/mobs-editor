// Анимации стадий 2 и 3 Лича Бездны — поверх abyss_lich_anims.mjs (он даёт атаки 1-й стадии, ускоренные под стадию):
//   LICH_STAGE=2 node tools/agent.mjs "library/Мобы/Лич II.mob.json" --role animations \
//     --run styles/examples/abyss_lich_anims.mjs --run styles/examples/abyss_lich_stage_anims.mjs
//
// Стадия 2 (abyss_lich_2, фиолетовая):
//   idle        — как у 1-й стадии + кольцо осколков за головой медленно вращается
//   spawn       — превращение: лич сгибается, из короны прорастают рога, на плечах — шипы, за головой раскрывается кольцо, крик
//   rift_slash  — разрыв: два косых удара крест-накрест, затем выпад — фиолетовый серп летит вперёд ~10 блоков
//   blink_strike — рывок: лич закручивается и исчезает (плагин переносит его за цель), падает сверху с рубящим ударом
// Стадия 3 (abyss_lich_3, алая):
//   idle        — + крылья дышат, хвост вьётся, осколки короны кружат, сердце бьётся, второй меч парит слева
//   spawn       — вознесение: из спины раскрываются крылья, ноги растворяются в хвост, загорается сердце, из тени — второй меч
//   twin_tempest — два меча плашмя кружат вокруг лича навстречу друг другу, круг растёт до ~2.5 блока
//   wing_gale   — крылья складываются назад и бьют вперёд дважды: порыв на ~6 блоков, души летят вперёд веером
//   heart_nova  — сердце бьётся всё сильнее (три удара), души сжимаются к груди → алый взрыв ~4 блока вокруг
//   judgement   — суд: лич взлетает, мечи скрещиваются над головой → пикирует, мечи вонзаются впереди, по земле расходятся две волны
// Ближний бой (те же имена, что у 1-й стадии, — плагин запускает их как раньше), движения свои:
//   стадия 2: slash — косой удар и разворот с широким взмахом; thrust — рывок с уколом; combo — два удара, подброс, удар сверху;
//             soul_nova — меч в землю, две волны разрыва
//   стадия 3: slash — два меча крест-накрест; thrust — рывок на крыльях, два укола; combo — вихрь туда и обратно, удар сверху
//             двумя мечами; soul_nova — крылья смыкаются и раскрываются огненным кольцом
// Базовые атаки (sword_throw, blade_orbit, soul_*): удары 1-й стадии, ускоренные и злее — снаряды веером (стадия 2: болт ×3, залп ×2,
//   два потока; стадия 3: болт ×5, два облака вопля, луч толще и водится по сторонам), круги и бросок шире; тело своё (restage):
//   стадия 2 — прыжок с замахом из-за спины, дирижёр над пилой, призыв припав к земле, вихрь волчком, вопль с руками на рогах…
//   стадия 3 — два меча (sword_l — зеркало меча), крылья, хвост и сердце в каждой атаке; поток бьёт из сердца
// Тайминги урона — в MOBS.md.

const STAGE = +(process.env.LICH_STAGE || 2);
const PI = Math.PI, TAU = 2 * PI;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const sm = (p) => p * p * (3 - 2 * p), eIn = (p) => p * p, eOut = (p) => 1 - (1 - p) * (1 - p);
const mix = (a, b, p) => a + (b - a) * p;
const damp = (tau, f, k) => (tau <= 0 ? 0 : Math.exp(-k * tau) * Math.sin(f * tau));
const deg = (r) => (r * 180) / PI;
const r2 = (v) => Math.round(v * 100) / 100;
const K = (t, v, e) => (e ? [t, ...v.map(r2), e] : [t, ...v.map(r2)]);

/** ключи кости по формуле: f(t) → [px,py,pz, rx,ry,rz, sx,sy,sz] (sy, sz — по умолчанию sx); постоянные каналы — два ключа */
const bk = (len, f, o = {}) => {
  const ch = { position: [], rotation: [], scale: [] };
  for (let i = 0; i <= Math.round(len / 0.05); i++) {
    const t = r2(i * 0.05), v = f(t), sx = v[6] ?? 1;
    ch.position.push(K(t, v.slice(0, 3))); ch.rotation.push(K(t, v.slice(3, 6))); ch.scale.push(K(t, [sx, v[7] ?? sx, v[8] ?? sx].map((s) => Math.max(0.01, s))));
  }
  if (o.endZero) ch.rotation[ch.rotation.length - 1] = [len, 0, 0, 0, 'step'];   // ±360° и 0 — та же поза
  for (const k of Object.keys(ch)) {
    const c = ch[k], same = c.every((x) => x.slice(1).join() === c[0].slice(1).join());
    if (same && ((k === 'scale' && c[0][1] === 1 && c[0][2] === 1 && c[0][3] === 1) || (k !== 'scale' && c[0].slice(1).every((x) => x === 0)))) delete ch[k];
    else if (same) c.splice(1, c.length - 2);
  }
  return ch;
};
const rot = (len, f) => bk(len, (t) => [0, 0, 0, ...f(t)]);
const pos = (len, f) => bk(len, (t) => [...f(t), 0, 0, 0]);

/* ----- места (мир, пиксели модели) ----- */
const SWORD = [9.5, 20, -2.5], SWORD_L = [-9.5, 20, -2.5];
const SOULS = { soul_r: [15, 12, -2], soul_l: [-14, 11, -1], soul_b: [-11, 26, 6] };
const sub = (a, b) => a.map((v, i) => v - b[i]);
const lerp3 = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
const add3 = (a, b) => a.map((v, i) => v + b[i]);
// меч плашмя, остриё наружу под углом φ (рад) от оси лича: поворот [90, θ, 0], θ = −φ − 90°
const flatYaw = (phi) => -deg(phi) - 90;
// стадия 3, soul_beam: лич ведёт луч по сторонам (T — время 1-й стадии); то же — BEAM_SWEEP в src/particles.js
// стадия 2, soul_beam: луч бьёт столбом в небо → рубит вниз на землю → ходит зигзагом по земле (T — время 1-й стадии); то же — в src/particles.js
const BEAM_AIM2 = (T) => {
  const pitch = T < 1.9 ? 80 * sm(seg(T, 0.8, 1.0)) : T < 2.15 ? mix(80, -9, eIn(seg(T, 1.9, 2.15))) : -9 * (1 - sm(seg(T, 4.0, 4.4)));
  const yaw = 35 * Math.sin((2 * PI * (T - 2.9)) / 0.55) * sm(seg(T, 2.9, 3.0)) * (1 - sm(seg(T, 3.9, 4.0)));
  return [pitch, yaw];
};
// стадия 3, soul_vortex: оба меча кружат в вихре навстречу друг другу (меч sword; sword_l — зеркально)
const VSW = (T) => { const e = sm(seg(T, 0.5, 0.9)) * (1 - sm(seg(T, 4.4, 4.8))), ph = -2 * PI * 1.2 * T, R = 44, C = [R * Math.cos(ph), 24 + 4 * Math.sin(2 * ph), R * Math.sin(ph)]; return { e, ph, C }; };
// стадия 3, soul_beam: перегрузка — в конце луч разбухает (множитель толщины)
const OVERLOAD = (T) => 1 + 1.2 * sm(seg(T, 3.5, 3.95)) * (1 - sm(seg(T, 4.0, 4.15)));
// души-спираль вдоль луча (T — время 1-й стадии, i — 0…11); то же — HELIX в src/particles.js
const HELIX = (T, i) => {
  if (T < 0.9 || T > 4.4) return null;
  const n = T < 1.9 ? 0 : T < 2.9 ? 1 : 2, Lb = 48 * [2.2, 2.6, 3.0][n] * 1.25, u = (((0.9 * (T - 0.9) + i / 12) % 1) + 1) % 1, r = 11 + 4 * n, th = ((i % 3) * 2 * PI) / 3 + 10 * u + 6 * T;
  const on = sm(seg(T, 0.9, 1.2)), q = seg(T, 4.0, 4.4), R = r + 40 * eOut(q);
  return { p: [R * Math.cos(th), 21 + R * Math.sin(th), -12 - u * Lb], rx: 0, ry: deg(th) * 2, s: 0.95 * Math.sin(PI * u) * on * (1 - q) + 0.01 };
};
const BEAM_SWEEP = (T) => 25 * Math.sin((2 * PI * (T - 0.9)) / 3.1) * sm(seg(T, 0.9, 1.3)) * (1 - sm(seg(T, 3.8, 4.2)));


/* ----- ближний бой стадий: путь меча по ключам. Поза — { w: [x,y,z] мир, r: [rx,ry,rz] } или дуга
   { arc: [φ°, R, y, rz] } — меч плашмя, остриё наружу под углом φ (0° — вправо, −90° — вперёд); между двумя дугами
   меч идёт по окружности. Ключ: [t, поза, плавность к нему] ----- */
const arcPose = ([phi, R, y, rz = 0]) => { const a = (phi * PI) / 180; return { w: [R * Math.cos(a), y, R * Math.sin(a)], r: [90, -phi - 90, rz] }; };
const toPose = (p) => (p.arc ? arcPose(p.arc) : p);
const swordPath = (rest, keys) => (t) => {
  let i = keys.findIndex((k) => k[0] >= t); if (i < 0) i = keys.length - 1;
  if (i === 0) { const p = toPose(keys[0][1]); return [...sub(p.w, rest), ...p.r]; }
  const [t0, A] = keys[i - 1], [t1, B, ease = sm] = keys[i], e = ease(seg(t, t0, t1));
  const P = A.arc && B.arc ? arcPose(A.arc.map((v, j) => mix(v, B.arc[j] ?? 0, e))) : (() => { const a = toPose(A), b = toPose(B); return { w: lerp3(a.w, b.w, e), r: lerp3(a.r, b.r, e) }; })();
  return [...sub(P.w, rest), ...P.r];
};
const REST_R = { w: SWORD, r: [0, 0, 0] }, REST_L = { w: SWORD_L, r: [0, 0, 0] };
// рука тянется к центру меча: висящая рука, X+ — вперёд, Z+ — к +X
const armAim = (shoulder, f, rest, k = 1) => (t) => { const v = f(t), c = add3(rest, v.slice(0, 3)), d = sub(c, shoulder), l = Math.hypot(...d) || 1;
  return [k * deg(Math.atan2(-d[2] / l, -d[1] / l)), 0, k * deg(Math.asin(Math.max(-1, Math.min(1, d[0] / l))))]; };
const hold = (rest, f) => (t) => { const v = f(t); return v; };

export default (editor) => editor.batch(() => {
  const all = []; (function w(l) { for (const b of l) { all.push(b.name); w(b.bones); } })(editor.info().bones);
  const has = (n) => all.includes(n);
  // в новых анимациях запасные души и снаряды спрятаны, если анимация не двигает их сама
  const HIDE = (len) => Object.fromEntries(all.filter((n) => /^soul_x\d+$/.test(n) || ['soul_beam', 'wave', 'wave2'].includes(n))
    .map((n) => [n, { scale: [K(0, [0.01, 0.01, 0.01]), K(len, [0.01, 0.01, 0.01])] }]));
  const add = (o) => editor.addAnimation({ loop: 'once', ...o, bones: { ...HIDE(o.length), ...o.bones } });
  // души парят у своих мест; f(t, name, P) → добавка или null (тогда — лёгкое парение)
  const souls = (len, f = () => null) => Object.fromEntries(Object.entries(SOULS).map(([n, P], i) => [n, bk(len, (t) => f(t, n, P, i) || [0, 1.2 * Math.sin(TAU * t / 1.3 + i * 2), 0, 0, 8 * Math.sin(TAU * t / 2 + i), 0])]));
  const ani = (name) => editor.listAnimations().find((a) => (a.name || a) === name);
  // добавить к существующей анимации каналы кости (ключи из bk)
  const overlay = (anim, boneName, ch) => { for (const [c, keys] of Object.entries(ch)) for (const k of keys) editor.setKey(anim, boneName, c, k[0], k.slice(1, 4), k[4]); };

  if (STAGE === 2) {
    /* ---------- idle: кольцо за головой вращается ---------- */
    const IL = ani('idle').length;
    overlay('idle', 'halo', { rotation: [K(0, [0, 0, 0]), K(IL / 4, [0, 0, 90]), K(IL / 2, [0, 0, 180]), K((3 * IL) / 4, [0, 0, 270]), K(IL, [0, 0, 360])] });

    /* ---------- spawn: превращение 2.6 с ---------- */
    {
      const L = 2.6, bend = (t) => sm(seg(t, 0, 0.5)) * (1 - sm(seg(t, 1.0, 1.3))), roar = (t) => sm(seg(t, 1.0, 1.3)) * (1 - sm(seg(t, 2.1, 2.6))), tr = (t, f) => Math.sin(f * t) * roar(t);
      const grow = (t, a, b) => { const p = seg(t, a, b); return p <= 0 ? 0.01 : p < 0.7 ? mix(0.01, 1.25, eOut(p / 0.7)) : mix(1.25, 1, sm((p - 0.7) / 0.3)); };
      add({ name: 'spawn', length: L, bones: {
        root: pos(L, (t) => [0, -2 * bend(t) + 4 * roar(t), 0]),
        body: rot(L, (t) => [-22 * bend(t) + 14 * roar(t) + 1.5 * tr(t, 41), 0, 0]),
        hi_head: rot(L, (t) => [-25 * bend(t) + 32 * roar(t) + 2 * tr(t, 53), 0, 0]),
        right_arm: rot(L, (t) => [40 * bend(t) - 10 * roar(t), 0, 10 * bend(t) + 70 * roar(t) + 3 * tr(t, 47)]),
        left_arm: rot(L, (t) => [40 * bend(t) - 10 * roar(t), 0, -10 * bend(t) - 70 * roar(t) - 3 * tr(t, 43)]),
        mantle: rot(L, (t) => [8 * bend(t) - 30 * roar(t), 0, 0]),
        horn_r: bk(L, (t) => [0, 0, 0, 0, 0, 0, grow(t, 0.55, 1.15)]), horn_l: bk(L, (t) => [0, 0, 0, 0, 0, 0, grow(t, 0.6, 1.2)]),
        spike_r: bk(L, (t) => [0, 0, 0, 0, 0, 0, grow(t, 0.85, 1.25)]), spike_l: bk(L, (t) => [0, 0, 0, 0, 0, 0, grow(t, 0.9, 1.3)]),
        halo: bk(L, (t) => [0, 0, 0, 0, 0, 540 * eOut(seg(t, 1.0, 2.6)), grow(t, 1.0, 1.6)]),
        sword: bk(L, (t) => [0, 3 * roar(t) + 1.2 * Math.sin(TAU * t / L), 0, 0, 360 * sm(seg(t, 1.0, 2.2)), 8 * damp(t - 1.0, 30, 5)]),
        ...souls(L, (t, n, P, i) => { const a = Math.atan2(P[2], P[0]), out = eOut(seg(t, 1.0, 1.25)) * (1 - sm(seg(t, 1.6, 2.4))), inn = sm(seg(t, 0.2, 0.9)) * (1 - seg(t, 1.0, 1.1));
          return [Math.cos(a) * (14 * out - 5 * inn), 3 * out - 2 * inn, Math.sin(a) * (14 * out - 5 * inn), 0, 360 * sm(seg(t, 1.0, 2.4)) * (i % 2 ? 1 : -1), 0, 1 + 0.3 * out - 0.25 * inn]; }),
        sigil: { scale: [K(0, [1, 1, 1]), K(0.9, [1.3, 1, 1.3], 'smooth'), K(1.1, [1.9, 1, 1.9]), K(L, [1, 1, 1], 'smooth')], rotation: [K(0, [0, 0, 0]), K(L, [0, -180, 0], 'smooth')] },
      } });
    }

    /* ---------- rift_slash: разрыв 1.6 с ---------- */
    {
      const L = 1.6;
      // меч: [время, смещение от покоя, поворот], между ключами — плавно (удары — с разгоном)
      const SW = [
        [0, [0, 0, 0], [0, 0, 0]],
        [0.28, [0.5, 18, -3.5], [0, 0, 135], sm],          // замах вверх-вправо, остриё вверх-вправо
        [0.38, [-19.5, -10, -12], [0, 0, -45], eIn],       // удар вниз-влево
        [0.5, [-19.5, 18, -3.5], [0, 0, -135], sm],        // замах вверх-влево
        [0.6, [0.5, -10, -12], [0, 0, 45], eIn],           // удар вниз-вправо
        [0.72, [-9.5, 2, -12], [90, 0, 0], eOut],          // выпад: остриё вперёд — серп срывается
        [1.05, [-9.5, 2, -10], [90, 0, 0], sm],
        [L, [0, 0, 0], [0, 0, 0], sm],
      ];
      const path = (t) => { let i = SW.findIndex((k) => k[0] >= t); if (i <= 0) return [...SW[0][1], ...SW[0][2]]; const a = SW[i - 1], b = SW[i], e = (b[3] || sm)(seg(t, a[0], b[0])); return [...lerp3(a[1], b[1], e), ...lerp3(a[2], b[2], e)]; };
      add({ name: 'rift_slash', length: L, bones: {
        root: pos(L, (t) => [0, 2 * sm(seg(t, 0, 0.3)) * (1 - sm(seg(t, 1.0, L))), -4 * eOut(seg(t, 0.6, 0.72)) * (1 - sm(seg(t, 1.0, L)))]),
        body: rot(L, (t) => [-8 * seg(t, 0.6, 0.72) * (1 - sm(seg(t, 1.0, L))), mix(mix(mix(0, -25, sm(seg(t, 0, 0.28))), 25, eIn(seg(t, 0.28, 0.38))), 0, sm(seg(t, 0.4, 0.72))) + mix(0, -20, sm(seg(t, 0.4, 0.5))) * (1 - seg(t, 0.5, 0.6)) * 0, 0]),
        hi_head: rot(L, (t) => [-6 * seg(t, 0.6, 0.72) * (1 - sm(seg(t, 1.0, L))), 0, 0]),
        right_arm: rot(L, (t) => { const p = path(t); return [mix(0, 150, sm(seg(t, 0, 0.28))) * (1 - eIn(seg(t, 0.28, 0.38))) + 40 * eIn(seg(t, 0.28, 0.38)) * (1 - seg(t, 0.38, 0.5)) + 150 * sm(seg(t, 0.38, 0.5)) * (1 - eIn(seg(t, 0.5, 0.6))) + 85 * seg(t, 0.6, 0.72) * (1 - sm(seg(t, 1.05, L))), 0, p[5] * 0.2]; }),
        left_arm: rot(L, (t) => [20 * sm(seg(t, 0, 0.3)) * (1 - sm(seg(t, 1.0, L))), 0, -25 * sm(seg(t, 0, 0.3)) * (1 - sm(seg(t, 1.0, L)))]),
        mantle: rot(L, (t) => [-18 * seg(t, 0.3, 0.72) * (1 - sm(seg(t, 1.0, L))), 0, 0]),
        sword: bk(L, path),
        // серп: проявляется на выпаде и летит вперёд ~10 блоков, наклонён, растёт; в конце тает
        wave: bk(L, (t) => { const f = seg(t, 0.7, 1.45), d = 165 * (0.35 * f + 0.65 * eIn(f)); return [0, 4, -d, 0, 0, 35, t < 0.7 ? 0.01 : t < 1.45 ? mix(0.6, 1.7, eOut(f)) : mix(1.7, 0.01, seg(t, 1.45, 1.55))]; }),
        ...souls(L, (t, n, P, i) => { const e = sm(seg(t, 0.6, 0.72)) * (1 - sm(seg(t, 1.0, L))); return [0, 2 * e, 4 * e, 10 * e, 0, (i % 2 ? 1 : -1) * 10 * e, 1]; }),
      } });
    }

    /* ---------- blink_strike: рывок 2.0 с ---------- */
    {
      const L = 2.0, gone = (t) => t > 0.45 && t < 0.9;
      const sc = (t) => (t < 0.45 ? mix(1, 0.01, eIn(seg(t, 0.15, 0.45))) : gone(t) ? 0.01 : t < 1.05 ? mix(0.01, 1.15, eOut(seg(t, 0.9, 1.05))) : mix(1.15, 1, sm(seg(t, 1.05, 1.3))));
      const R = bk(L, (t) => [0, t < 0.9 ? 6 * sm(seg(t, 0, 0.45)) : 22 * (1 - eIn(seg(t, 0.9, 1.2))) - 1.5 * damp(t - 1.2, 25, 6), 0, 0, t < 0.45 ? -540 * eIn(seg(t, 0, 0.45)) : 0, 0, sc(t)]);
      R.rotation = R.rotation.map((k) => (k[0] > 0.45 && k[0] < 0.5 ? [k[0], 0, 0, 0, 'step'] : k));   // пока невидим — без раскрутки назад
      const strike = (t) => sm(seg(t, 0.95, 1.12)) * (1 - eIn(seg(t, 1.12, 1.22))), down = (t) => eIn(seg(t, 1.12, 1.22)) * (1 - sm(seg(t, 1.6, L)));
      add({ name: 'blink_strike', length: L, bones: {
        root: R,
        body: rot(L, (t) => [14 * strike(t) - 24 * down(t), 0, 0]),
        hi_head: rot(L, (t) => [20 * strike(t) - 18 * down(t), 0, 0]),
        right_arm: rot(L, (t) => [-20 * sm(seg(t, 0, 0.4)) * (1 - seg(t, 0.45, 0.5)) + 170 * strike(t) + 50 * down(t), 0, 10 * strike(t)]),
        left_arm: rot(L, (t) => [-20 * sm(seg(t, 0, 0.4)) * (1 - seg(t, 0.45, 0.5)) + 150 * strike(t) + 30 * down(t), 0, -12 * strike(t)]),
        mantle: rot(L, (t) => [25 * (t > 0.9 && t < 1.2 ? 1 - seg(t, 0.9, 1.2) : 0) - 30 * down(t), 0, 0]),
        // меч: над головой остриём вверх → рубит вниз, вонзается перед личем
        sword: bk(L, (t) => {
          const s = strike(t), d = down(t), tau = t - 1.22;
          return [mix(0, -9.5, Math.max(s, d)), 26 * s - 6 * d, mix(0, 2, s) - 16 * d, 75 * d + 4 * damp(tau, 36, 7) * (t < 1.6 ? 1 : 0), 360 * sm(seg(t, 0, 0.45)) * (1 - seg(t, 0.45, 0.5)), 180 * s * (1 - d) + 6 * damp(tau, 42, 7) * (t < 1.6 ? 1 : 0)];
        }),
        ...souls(L, (t, n, P, i) => { const a = Math.atan2(P[2], P[0]), sp = eIn(seg(t, 0, 0.45)), back = eOut(seg(t, 1.05, 1.4)); return t < 0.45 ? [-Math.cos(a) * 8 * sp, 6 * sp, -Math.sin(a) * 8 * sp, 0, 720 * sp, 0, 1] : [Math.cos(a) * 6 * (1 - back), 4 * (1 - back), Math.sin(a) * 6 * (1 - back), 0, 0, 0, 1]; }),
        sigil: { scale: [K(0, [1, 1, 1]), K(0.45, [0.01, 1, 0.01], 'smooth'), K(0.9, [0.01, 1, 0.01]), K(1.22, [2, 1, 2]), K(L, [1, 1, 1], 'smooth')] },
      } });
    }
  }

  if (STAGE === 3) {
    /* ---------- idle и walk: крылья, хвост, осколки, сердце, второй меч ---------- */
    const IL = ani('idle').length, w = TAU / IL;
    overlay('idle', 'wing_r', rot(IL, (t) => [3 * Math.sin(w * t), -8 + 8 * Math.sin(w * 2 * t), 0]));
    overlay('idle', 'wing_l', rot(IL, (t) => [3 * Math.sin(w * t), 8 - 8 * Math.sin(w * 2 * t), 0]));
    overlay('idle', 'tail', rot(IL, (t) => [4 * Math.sin(w * t), 0, 6 * Math.sin(w * t)]));
    overlay('idle', 'tail2', rot(IL, (t) => [6 * Math.sin(w * t - 0.8), 0, 10 * Math.sin(w * t - 0.8)]));
    overlay('idle', 'tail3', rot(IL, (t) => [8 * Math.sin(w * t - 1.6), 0, 14 * Math.sin(w * t - 1.6)]));
    overlay('idle', 'halo', { rotation: [K(0, [0, 0, 0]), K(IL / 2, [0, 180, 0]), K(IL, [0, 360, 0])], position: pos(IL, (t) => [0, 0.8 * Math.sin(w * t), 0]).position });
    overlay('idle', 'heart', bk(IL, (t) => { const b = Math.max(0, Math.sin(w * 4 * t)) ** 6; return [0, 0, 0, 0, 0, 0, 1 + 0.3 * b]; }));
    overlay('idle', 'sword_l', bk(IL, (t) => [-0.8 * Math.sin(w * t + 1), 1 + 1.2 * Math.sin(2 * w * t + 2), 0.6 * Math.sin(w * t), 5 * Math.sin(w * t + 2), -12 * Math.sin(w * t + 1), 4 + 4 * Math.sin(w * t + 1)]));
    const WL = ani('walk').length, ww = TAU / WL;
    overlay('walk', 'wing_r', rot(WL, (t) => [8, -20 + 6 * Math.sin(ww * t), 0]));
    overlay('walk', 'wing_l', rot(WL, (t) => [8, 20 - 6 * Math.sin(ww * t), 0]));
    overlay('walk', 'tail', rot(WL, (t) => [25, 0, 5 * Math.sin(ww * t)]));
    overlay('walk', 'tail2', rot(WL, (t) => [15, 0, 9 * Math.sin(ww * t - 0.8)]));
    overlay('walk', 'tail3', rot(WL, (t) => [10, 0, 12 * Math.sin(ww * t - 1.6)]));
    overlay('walk', 'sword_l', bk(WL, (t) => [0, 1 + Math.sin(ww * t), 3, -25, 0, -4 * Math.sin(ww * t)]));

    /* ---------- spawn: вознесение 3.0 с ---------- */
    {
      const L = 3.0, rise = (t) => sm(seg(t, 0, 0.8)), roar = (t) => sm(seg(t, 1.3, 1.6)) * (1 - sm(seg(t, 2.4, 3))), tr = (t, f) => Math.sin(f * t) * roar(t);
      const grow = (t, a, b) => { const p = seg(t, a, b); return p <= 0 ? 0.01 : p < 0.7 ? mix(0.01, 1.2, eOut(p / 0.7)) : mix(1.2, 1, sm((p - 0.7) / 0.3)); };
      add({ name: 'spawn', length: L, bones: {
        root: pos(L, (t) => [0, 8 * rise(t) * (1 - sm(seg(t, 2.2, 3))) + 2 * roar(t), 0]),
        body: rot(L, (t) => [-15 * rise(t) * (1 - seg(t, 1.3, 1.5)) + 16 * roar(t) + tr(t, 37), 0, 0]),
        hi_head: rot(L, (t) => [-20 * rise(t) * (1 - seg(t, 1.3, 1.5)) + 35 * roar(t) + 2 * tr(t, 51), 0, 0]),
        right_arm: rot(L, (t) => [30 * rise(t) * (1 - roar(t)) - 15 * roar(t), 0, 15 * rise(t) + 75 * roar(t) + 3 * tr(t, 45)]),
        left_arm: rot(L, (t) => [30 * rise(t) * (1 - roar(t)) - 15 * roar(t), 0, -15 * rise(t) - 75 * roar(t) - 3 * tr(t, 43)]),
        // крылья раскрываются из сложенных
        wing_r: bk(L, (t) => [0, 0, 0, 10 * (1 - seg(t, 1.2, 1.6)), -70 * (1 - eOut(seg(t, 1.25, 1.7))) + 10 * roar(t), 0, grow(t, 0.9, 1.6)]),
        wing_l: bk(L, (t) => [0, 0, 0, 10 * (1 - seg(t, 1.2, 1.6)), 70 * (1 - eOut(seg(t, 1.25, 1.7))) - 10 * roar(t), 0, grow(t, 0.95, 1.65)]),
        tail: bk(L, (t) => [0, 0, 0, 10 * roar(t), 0, 8 * Math.sin(5 * t) * seg(t, 0.5, 1.5), 1, grow(t, 0.4, 1.2), 1]),
        heart: bk(L, (t) => [0, 0, 0, 0, 0, 0, t < 1.0 ? 0.01 : t < 1.3 ? mix(0.01, 2, eOut(seg(t, 1.0, 1.3))) : mix(2, 1, sm(seg(t, 1.3, 2.0)))]),
        halo: bk(L, (t) => [0, -6 * (1 - eOut(seg(t, 1.4, 2.2))), 0, 0, 720 * eOut(seg(t, 1.4, 3)), 0, grow(t, 1.4, 2.0)]),
        sword: bk(L, (t) => [0, 4 * roar(t), 0, 0, 360 * sm(seg(t, 1.3, 2.6)), 8 * damp(t - 1.3, 30, 5)]),
        sword_l: bk(L, (t) => [0, -10 * (1 - eOut(seg(t, 1.6, 2.4))), 0, 0, -720 * eOut(seg(t, 1.6, 2.6)), 0, grow(t, 1.6, 2.3)]),
        ...souls(L, (t, n, P, i) => { const a = Math.atan2(P[2], P[0]), out = eOut(seg(t, 1.3, 1.55)) * (1 - sm(seg(t, 1.9, 2.8))); return [Math.cos(a) * 18 * out, 8 * rise(t) * (1 - sm(seg(t, 2.2, 3))) + 4 * out, Math.sin(a) * 18 * out, 0, 360 * sm(seg(t, 1.3, 2.8)), 0, 1 + 0.35 * out]; }),
        sigil: { scale: [K(0, [1, 1, 1]), K(1.2, [1.4, 1, 1.4], 'smooth'), K(1.35, [2.4, 1, 2.4]), K(L, [1, 1, 1], 'smooth')], rotation: [K(0, [0, 0, 0]), K(L, [0, 270, 0], 'smooth')] },
      } });
    }

    /* ---------- twin_tempest: два меча кружат навстречу 3.0 с ---------- */
    {
      const L = 3.0, env = (t) => sm(seg(t, 0, 0.45)) * (1 - sm(seg(t, 2.5, 3.0))), s = (t) => sm(seg(t, 0.25, 2.6)) * 0.7 + seg(t, 0.25, 2.6) * 0.3;
      const R = (t) => mix(9.8, 22 + 14 * sm(seg(t, 0.5, 1.8)), env(t));
      const orbit = (P, dir) => (t) => {
        const a0 = Math.atan2(P[2], P[0]), phi = a0 + dir * 2 * TAU * s(t), e = env(t), y = 20 + 3 * Math.sin(TAU * 1.5 * t + (dir > 0 ? 0 : PI));
        const p = [R(t) * Math.cos(phi), mix(P[1], y, e), R(t) * Math.sin(phi)], th = flatYaw(phi), th0 = flatYaw(a0) + dir * -720;
        const back = sm(seg(t, 2.5, 3.0)), ry = mix(th, Math.round(th0 / 360) * 360, back);
        return [...sub(p, P), 90 * e, t < 0.45 ? th * sm(seg(t, 0, 0.45)) : ry, 10 * Math.sin(TAU * 2 * t) * e];
      };
      add({ name: 'twin_tempest', length: L, bones: {
        root: pos(L, (t) => [0, 5 * env(t) + Math.sin(TAU * 1.5 * t) * env(t), 0]),
        body: rot(L, (t) => [6 * env(t), 15 * Math.sin(TAU * t) * env(t), 0]),
        hi_head: rot(L, (t) => [12 * env(t), 0, 0]),
        right_arm: rot(L, (t) => [-10 * env(t), 0, 80 * env(t) + 4 * Math.sin(TAU * 2 * t) * env(t)]),
        left_arm: rot(L, (t) => [-10 * env(t), 0, -80 * env(t) - 4 * Math.sin(TAU * 2 * t) * env(t)]),
        wing_r: rot(L, (t) => [0, -25 * env(t) + 6 * Math.sin(TAU * 2 * t) * env(t), 0]),
        wing_l: rot(L, (t) => [0, 25 * env(t) - 6 * Math.sin(TAU * 2 * t) * env(t), 0]),
        mantle: rot(L, (t) => [-25 * env(t), 0, 0]),
        tail: rot(L, (t) => [15 * env(t), 0, 10 * Math.sin(TAU * 1.5 * t) * env(t)]),
        sword: bk(L, orbit(SWORD, 1)),
        sword_l: bk(L, orbit(SWORD_L, -1)),
        ...souls(L, (t, n, P, i) => { const e = env(t), a = Math.atan2(P[2], P[0]); return [-Math.cos(a) * 4 * e, 6 * e + Math.sin(TAU * t + i), -Math.sin(a) * 4 * e, 0, 360 * s(t) * (i % 2 ? 1 : -1), 0, 1]; }),
      } });
    }

    /* ---------- wing_gale: два взмаха крыльями 2.2 с ---------- */
    {
      const L = 2.2, beats = [0.85, 1.4];
      const fold = (t) => sm(seg(t, 0, 0.6)) * (1 - seg(t, 0.7, 0.85)) + sm(seg(t, 1.0, 1.25)) * (1 - seg(t, 1.25, 1.4)) * 0.8;
      const beat = (t) => beats.reduce((a, b) => a + eOut(seg(t, b - 0.15, b)) * (1 - sm(seg(t, b + 0.05, b + 0.35))), 0);
      const end = (t) => 1 - sm(seg(t, 1.8, L));
      add({ name: 'wing_gale', length: L, bones: {
        root: pos(L, (t) => [0, 6 * fold(t) * end(t) + 2 * beat(t), 3 * beat(t)]),
        body: rot(L, (t) => [12 * fold(t) - 14 * beat(t), 0, 0]),
        hi_head: rot(L, (t) => [18 * fold(t) - 10 * beat(t), 0, 0]),
        right_arm: rot(L, (t) => [-20 * fold(t) + 60 * beat(t), 0, 40 * fold(t) + 15 * beat(t)]),
        left_arm: rot(L, (t) => [-20 * fold(t) + 60 * beat(t), 0, -40 * fold(t) - 15 * beat(t)]),
        wing_r: rot(L, (t) => [-20 * fold(t) + 10 * beat(t), -50 * fold(t) + 75 * beat(t), 15 * fold(t)]),
        wing_l: rot(L, (t) => [-20 * fold(t) + 10 * beat(t), 50 * fold(t) - 75 * beat(t), -15 * fold(t)]),
        mantle: rot(L, (t) => [-35 * beat(t), 0, 0]),
        tail: rot(L, (t) => [-25 * beat(t) + 15 * fold(t), 0, 0]),
        tail2: rot(L, (t) => [-15 * beat(t), 0, 0]),
        sword: bk(L, (t) => [0, 1.5 * Math.sin(TAU * t / L), 4 * beat(t), -20 * beat(t), 0, 0]),
        sword_l: bk(L, (t) => [0, 1.5 * Math.sin(TAU * t / L + 1), 4 * beat(t), -20 * beat(t), 0, 0]),
        // души срываются вперёд веером с первым взмахом и возвращаются
        ...souls(L, (t, n, P, i) => {
          const go = eOut(seg(t, 0.85, 1.35)), back = sm(seg(t, 1.5, 2.1)), fan = [-0.35, 0.35, 0][i], d = 70 * go * (1 - back);
          return [Math.sin(fan) * d * -1, 4 * go * (1 - back), -Math.cos(fan) * d, -30 * go * (1 - back), 0, 0, 1 + 0.2 * go * (1 - back)];
        }),
      } });
    }

    /* ---------- heart_nova: сердце и алый взрыв 2.8 с ---------- */
    {
      const L = 2.8, beats = [0.6, 1.1, 1.55], NOVA = 1.9;
      const pulse = (t) => beats.reduce((a, b, n) => a + (0.3 + 0.35 * n) * Math.max(0, 1 - Math.abs(t - b) / 0.12), 0);
      const arch = (t) => sm(seg(t, 0.2, 0.6)) * (1 - sm(seg(t, NOVA, NOVA + 0.1))), blast = (t) => eOut(seg(t, NOVA, NOVA + 0.12)) * (1 - sm(seg(t, 2.2, L)));
      add({ name: 'heart_nova', length: L, bones: {
        root: pos(L, (t) => [0, 3 * arch(t) + 6 * blast(t), 0]),
        body: rot(L, (t) => [18 * arch(t) - 10 * blast(t) + 3 * pulse(t), 0, 0]),
        hi_head: rot(L, (t) => [28 * arch(t) - 15 * blast(t), 0, 0]),
        right_arm: rot(L, (t) => [-25 * arch(t) - 20 * blast(t), 0, 35 * arch(t) + 95 * blast(t)]),
        left_arm: rot(L, (t) => [-25 * arch(t) - 20 * blast(t), 0, -35 * arch(t) - 95 * blast(t)]),
        wing_r: rot(L, (t) => [0, -30 * arch(t) + 40 * blast(t), 0]),
        wing_l: rot(L, (t) => [0, 30 * arch(t) - 40 * blast(t), 0]),
        mantle: rot(L, (t) => [-15 * arch(t) - 40 * blast(t), 0, 0]),
        heart: bk(L, (t) => [0, 0, 0, 0, 0, 0, t < NOVA ? 1 + pulse(t) + 0.3 * seg(t, 0.3, NOVA) : t < NOVA + 0.12 ? mix(2.6, 3.2, seg(t, NOVA, NOVA + 0.06)) : mix(0.5, 1, sm(seg(t, NOVA + 0.12, L)))]),
        sword: bk(L, (t) => [0, 1.5 * Math.sin(TAU * t / L) + 6 * blast(t), 4 * blast(t), -15 * blast(t), 0, 20 * blast(t)]),
        sword_l: bk(L, (t) => [0, 1.5 * Math.sin(TAU * t / L + 1) + 6 * blast(t), 4 * blast(t), -15 * blast(t), 0, -20 * blast(t)]),
        // души сжимаются к груди и кружат → взрыв отбрасывает их далеко → возвращаются
        ...souls(L, (t, n, P, i) => {
          const chest = sub([0, 21, -6], P), a = (i * TAU) / 3 + TAU * 2 * eIn(seg(t, 0.4, NOVA)), r = 6, orb = add3(chest, [r * Math.cos(a), 0, r * Math.sin(a)]);
          const g = sm(seg(t, 0.2, 0.8)), out = eOut(seg(t, NOVA, NOVA + 0.25)), back = sm(seg(t, 2.25, L)), dir = [Math.cos((i * TAU) / 3), 0.2, Math.sin((i * TAU) / 3)];
          if (t < NOVA) return [...lerp3([0, 0, 0], orb, g), 0, 720 * eIn(seg(t, 0.4, NOVA)), 0, 1 - 0.3 * g];
          return [...lerp3(add3(orb, dir.map((v) => v * 60 * out)), [0, 0, 0], back), 0, 720 + 360 * back, 0, mix(0.7, 1.3, out) * (1 - back) + back];
        }),
        sigil: { scale: [K(0, [1, 1, 1]), K(NOVA, [1.4, 1, 1.4], 'smooth'), K(NOVA + 0.1, [3, 1, 3]), K(L, [1, 1, 1], 'smooth')] },
      } });
    }

    /* ---------- judgement: суд 3.4 с ---------- */
    {
      const L = 3.4, UP = 0.8, CROSS = 1.45, DIVE = 1.65, BACK = 2.7;
      const up = (t) => sm(seg(t, 0, UP)) * (1 - eIn(seg(t, CROSS, DIVE))), cross = (t) => sm(seg(t, 0.5, 1.1)) * (1 - eIn(seg(t, CROSS, DIVE)));
      const dive = (t) => eIn(seg(t, CROSS, DIVE)) * (1 - sm(seg(t, BACK, L))), tau = (t) => t - DIVE;
      // меч: покой → над головой крест-накрест (остриём вверх) → вонзается впереди сбоку → назад
      const blade = (P, s) => (t) => {
        const top = sub([s * 3, 52, -3], P), stuck = sub([s * 9, 15, -34], P), c = cross(t), d = dive(t), ret = sm(seg(t, BACK, L));
        let p = lerp3([0, 0, 0], top, c); p = lerp3(p, stuck, eIn(seg(t, CROSS, DIVE))); p = add3(lerp3(p, [0, 0, 0], ret), [0, 12 * Math.sin(PI * ret), 0]);
        const zTop = s > 0 ? 225 : 135, z = t < CROSS ? zTop * c : mix(zTop, s > 0 ? 360 : 0, eIn(seg(t, CROSS, DIVE)));
        const shake = t > DIVE && t < BACK ? 4 * damp(tau(t), 38, 6) : 0;
        return [...p, 25 * d + shake, 0, mix(z, s > 0 ? 360 : 0, ret) + shake];
      };
      // волна по земле: расходятся вперёд под ±20°, ~10 блоков
      const wave = (yaw) => (t) => { const f = seg(t, DIVE, DIVE + 0.95), d = 160 * (0.4 * f + 0.6 * eIn(f)), a = (yaw * PI) / 180; return [-Math.sin(a) * d, -11, -Math.cos(a) * d + 0, 0, yaw, 0, t < DIVE ? 0.01 : f < 1 ? mix(0.8, 1.8, eOut(f)) : mix(1.8, 0.01, seg(t, DIVE + 0.95, DIVE + 1.05))]; };
      add({ name: 'judgement', length: L, bones: {
        root: pos(L, (t) => [0, 30 * up(t) - 2 * dive(t) + 1.5 * (t > DIVE ? damp(tau(t), 20, 5) : 0), -8 * dive(t)]),
        body: rot(L, (t) => [10 * up(t) - 26 * dive(t), 0, 0]),
        hi_head: rot(L, (t) => [25 * cross(t) - 20 * dive(t), 0, 0]),
        right_arm: rot(L, (t) => [170 * cross(t) + 60 * dive(t) * (1 - cross(t)), 0, -15 * cross(t)]),
        left_arm: rot(L, (t) => [170 * cross(t) + 60 * dive(t) * (1 - cross(t)), 0, 15 * cross(t)]),
        wing_r: rot(L, (t) => [-10 * up(t), 35 * up(t) * (1 - cross(t)) - 45 * cross(t) + 50 * dive(t) * 0.6, 0]),
        wing_l: rot(L, (t) => [-10 * up(t), -35 * up(t) * (1 - cross(t)) + 45 * cross(t) - 50 * dive(t) * 0.6, 0]),
        mantle: rot(L, (t) => [20 * up(t) - 35 * dive(t), 0, 0]),
        tail: rot(L, (t) => [20 * up(t) - 10 * dive(t), 0, 0]),
        sword: bk(L, blade(SWORD, 1), { endZero: true }),
        sword_l: bk(L, blade(SWORD_L, -1)),
        wave: bk(L, wave(20)), wave2: bk(L, wave(-20)),
        ...souls(L, (t, n, P, i) => { const c = cross(t), top = sub([[8, 58, -3], [-8, 58, -3], [0, 64, -3]][i], P), d = eIn(seg(t, CROSS, DIVE)), back = sm(seg(t, 2.2, 3.0));
          const land = sub([[16, 4, -40], [-16, 4, -40], [0, 4, -48]][i], P); let p = lerp3(lerp3([0, 0, 0], top, c), land, d); p = lerp3(p, [0, 0, 0], back);
          return [...p, -40 * d * (1 - back), 360 * c, 0, 1 + 0.3 * d * (1 - back)]; }),
        sigil: { scale: [K(0, [1, 1, 1]), K(DIVE, [1.2, 1, 1.2], 'smooth'), K(DIVE + 0.1, [2.6, 1, 2.6]), K(L, [1, 1, 1], 'smooth')] },
      } });
    }
  }

  /* ================= ближний бой стадий 2 и 3: те же имена (плагин запускает их как раньше), движения свои ================= */
  const SH_R = [6, 24, 0], SH_L = [-6, 24, 0];
  const arms = (L, f, fl) => ({ right_arm: rot(L, armAim(SH_R, f, SWORD)), ...(fl ? { left_arm: rot(L, armAim(SH_L, fl, SWORD_L)) } : {}) });
  const env = (t, a, b, c, d) => sm(seg(t, a, b)) * (1 - sm(seg(t, c, d)));
  if (STAGE === 2) {
    /* slash 1.0 с: косой удар справа налево (0.3 с) → разворот на месте и широкий горизонтальный взмах (0.6 с) */
    {
      const L = 1.0, f = swordPath(SWORD, [[0, REST_R], [0.18, { w: [12, 38, -4], r: [0, 0, 135] }], [0.3, { w: [-12, 10, -14], r: [0, 0, -45] }, eIn],
        [0.42, { arc: [-200, 18, 20, 10] }], [0.6, { arc: [20, 20, 20, -10] }, eIn], [0.72, { arc: [40, 16, 20, 0] }, eOut], [L, REST_R]]);
      const spin = (t) => -360 * sm(seg(t, 0.3, 0.62));
      const R = rot(L, (t) => [0, spin(t), 0]); R.rotation[R.rotation.length - 1] = [L, 0, 0, 0, 'step'];
      add({ name: 'slash', length: L, bones: {
        root: { ...R, ...pos(L, (t) => [0, 1.5 * env(t, 0, 0.2, 0.7, L), -3 * env(t, 0.2, 0.3, 0.7, L)]) },
        body: rot(L, (t) => [-6 * env(t, 0.15, 0.3, 0.7, L), 25 * env(t, 0, 0.18, 0.25, 0.3) - 20 * env(t, 0.25, 0.3, 0.5, 0.7), 0]),
        hi_head: rot(L, (t) => [-8 * env(t, 0.2, 0.3, 0.7, L), 0, 0]),
        ...arms(L, f),
        left_arm: rot(L, (t) => [15 * env(t, 0, 0.2, 0.7, L), 0, -40 * env(t, 0.3, 0.45, 0.65, L)]),
        mantle: rot(L, (t) => [-25 * env(t, 0.3, 0.45, 0.6, L), 0, 0]),
        sword: bk(L, f, { endZero: false }),
        ...souls(L),
      } });
    }
    /* thrust 0.8 с: отводит меч назад → рывок вперёд на ~1.5 блока с уколом (0.35 с) → назад */
    {
      const L = 0.8, f = swordPath(SWORD, [[0, REST_R], [0.2, { w: [6, 22, 10], r: [90, 0, 0] }], [0.35, { w: [0, 22, -30], r: [90, 0, 0] }, eIn], [0.5, { w: [0, 22, -28], r: [90, 0, 0] }], [L, REST_R]]);
      add({ name: 'thrust', length: L, bones: {
        root: pos(L, (t) => [0, 1, 4 * env(t, 0, 0.2, 0.2, 0.3) - 24 * eOut(seg(t, 0.22, 0.38)) * (1 - sm(seg(t, 0.5, L)))]),
        body: rot(L, (t) => [6 * env(t, 0, 0.2, 0.22, 0.3) - 16 * env(t, 0.22, 0.35, 0.5, L), 20 * env(t, 0, 0.2, 0.22, 0.32), 0]),
        hi_head: rot(L, (t) => [-10 * env(t, 0.22, 0.35, 0.5, L), 0, 0]),
        ...arms(L, f),
        left_arm: rot(L, (t) => [-30 * env(t, 0.22, 0.35, 0.5, L), 0, -25 * env(t, 0.22, 0.35, 0.5, L)]),
        mantle: rot(L, (t) => [-35 * env(t, 0.22, 0.35, 0.5, L), 0, 0]),
        plume: rot(L, (t) => [-20 * env(t, 0.22, 0.35, 0.5, L), 0, 0]),
        sword: bk(L, f),
        ...souls(L, (t, n, P, i) => { const e = env(t, 0.22, 0.38, 0.5, L); return [0, 0, 18 * e, -15 * e, 0, 0, 1]; }),
      } });
    }
    /* combo 1.8 с: два быстрых удара (0.3, 0.55) → подброс снизу вверх, души подхватывают (0.85) → прыжок и удар сверху в землю (1.3) */
    {
      const L = 1.8, f = swordPath(SWORD, [[0, REST_R], [0.15, { w: [12, 36, -4], r: [0, 0, 135] }], [0.3, { w: [-12, 10, -14], r: [0, 0, -45] }, eIn],
        [0.42, { w: [-12, 36, -4], r: [0, 0, -135] }], [0.55, { w: [12, 10, -14], r: [0, 0, 45] }, eIn],
        [0.72, { w: [0, 6, -16], r: [150, 0, 0] }], [0.85, { w: [0, 44, -14], r: [200, 0, 0] }, eIn],
        [1.15, { w: [0, 52, -4], r: [180, 0, 0] }], [1.3, { w: [0, 15, -20], r: [30, 0, 0] }, eIn], [1.5, { w: [0, 15, -20], r: [30, 0, 0] }], [L, REST_R]]);
      add({ name: 'combo', length: L, bones: {
        root: pos(L, (t) => [0, 12 * Math.sin(PI * seg(t, 0.9, 1.3)) - 1.5 * damp(t - 1.3, 25, 6), -6 * env(t, 0.9, 1.3, 1.5, L)]),
        body: rot(L, (t) => [8 * env(t, 0.9, 1.15, 1.2, 1.3) - 20 * env(t, 1.25, 1.3, 1.5, L), 22 * env(t, 0, 0.15, 0.2, 0.3) - 22 * env(t, 0.3, 0.42, 0.45, 0.55), 0]),
        hi_head: rot(L, (t) => [18 * env(t, 0.75, 0.85, 1.15, 1.3) - 18 * env(t, 1.25, 1.3, 1.5, L), 0, 0]),
        ...arms(L, f),
        left_arm: rot(L, (t) => [150 * env(t, 0.9, 1.15, 1.2, 1.3) + 40 * env(t, 1.25, 1.3, 1.5, L), 0, -20 * env(t, 0, 0.2, 1.5, L)]),
        mantle: rot(L, (t) => [20 * env(t, 0.9, 1.15, 1.2, 1.3) - 35 * env(t, 1.25, 1.3, 1.5, L), 0, 0]),
        sword: bk(L, f),
        ...souls(L, (t, n, P, i) => { const up = env(t, 0.75, 0.85, 1.1, 1.3), dn = env(t, 1.28, 1.35, 1.5, L); const tgt = sub([[8, 30, -24], [-8, 30, -24], [0, 38, -26]][i], P);
          return [...add3(lerp3([0, 0, 0], tgt, up), [0, -6 * dn, 0]), -30 * up, 0, 0, 1 + 0.2 * up]; }),
      } });
    }
    /* soul_nova 1.5 с: меч вонзается перед личем (0.45 с) — разрыв: кольцо 1-й волны (0.5 с, ~2.5 блока), души по кругу → 2-я волна (0.95 с, ~3.5 блока) */
    {
      const L = 1.5, f = swordPath(SWORD, [[0, REST_R], [0.3, { w: [0, 44, -6], r: [0, 0, 180] }], [0.45, { w: [0, 15, -12], r: [0, 0, 360] }, eIn], [1.15, { w: [0, 15, -12], r: [0, 0, 360] }], [L, { w: SWORD, r: [0, 0, 360] }]]);
      const S = bk(L, (t) => { const v = f(t); return [...v.slice(0, 3), v[3] + 3 * damp(t - 0.45, 40, 6) + 2 * damp(t - 0.95, 40, 6), v[4], v[5]]; }, { endZero: true });
      add({ name: 'soul_nova', length: L, bones: {
        root: pos(L, (t) => [0, 6 * env(t, 0, 0.3, 0.4, 0.45) - 1.5 * damp(t - 0.45, 25, 6), 0]),
        body: rot(L, (t) => [10 * env(t, 0, 0.3, 0.4, 0.45) - 22 * env(t, 0.4, 0.45, 1.15, L), 0, 0]),
        hi_head: rot(L, (t) => [20 * env(t, 0, 0.3, 0.4, 0.45) - 15 * env(t, 0.4, 0.45, 1.15, L), 0, 0]),
        ...arms(L, f),
        left_arm: rot(L, (t) => [160 * env(t, 0, 0.3, 0.4, 0.45) + 60 * env(t, 0.4, 0.45, 1.15, L), 0, -10 * env(t, 0, 0.3, 1.15, L)]),
        mantle: rot(L, (t) => [-30 * env(t, 0.4, 0.5, 1.1, L), 0, 0]),
        sword: S,
        ...souls(L, (t, n, P, i) => { const a0 = Math.atan2(P[2], P[0]), a = a0 + TAU * 1.5 * seg(t, 0.45, 1.2), r = mix(Math.hypot(P[0], P[2]), 20 + 24 * eOut(seg(t, 0.9, 1.1)), env(t, 0.45, 0.6, 1.15, L));
          return [r * Math.cos(a) - P[0], 4 * env(t, 0.45, 0.6, 1.15, L), r * Math.sin(a) - P[2], 0, -deg(a - a0), 0, 1 + 0.2 * env(t, 0.9, 1.0, 1.1, 1.3)]; }),
        sigil: { scale: [K(0, [1, 1, 1]), K(0.45, [1, 1, 1]), K(0.55, [2.2, 1, 2.2]), K(0.9, [1.6, 1, 1.6], 'smooth'), K(1.0, [3, 1, 3]), K(L, [1, 1, 1], 'smooth')] },
      } });
    }
  }

  if (STAGE === 3) {
    /* slash 0.9 с: два меча над плечами → удар крест-накрест перед личем (0.35 с, ~2 блока) */
    {
      const L = 0.9, fr = swordPath(SWORD, [[0, REST_R], [0.2, { w: [12, 40, -2], r: [0, 0, 150] }], [0.35, { w: [-12, 10, -18], r: [0, 0, -45] }, eIn], [0.5, { w: [-12, 11, -17], r: [0, 0, -40] }], [L, REST_R]]);
      const fl = swordPath(SWORD_L, [[0, REST_L], [0.2, { w: [-12, 40, -2], r: [0, 0, -150] }], [0.35, { w: [12, 12, -18], r: [0, 0, 45] }, eIn], [0.5, { w: [12, 13, -17], r: [0, 0, 40] }], [L, REST_L]]);
      add({ name: 'slash', length: L, bones: {
        root: pos(L, (t) => [0, 3 * env(t, 0, 0.2, 0.3, 0.35), -6 * env(t, 0.25, 0.35, 0.5, L)]),
        body: rot(L, (t) => [8 * env(t, 0, 0.2, 0.25, 0.35) - 18 * env(t, 0.3, 0.35, 0.5, L), 0, 0]),
        hi_head: rot(L, (t) => [12 * env(t, 0, 0.2, 0.25, 0.35) - 12 * env(t, 0.3, 0.35, 0.5, L), 0, 0]),
        ...arms(L, fr, fl),
        wing_r: rot(L, (t) => [0, -30 * env(t, 0, 0.2, 0.25, 0.35) + 40 * env(t, 0.3, 0.35, 0.5, L), 0]),
        wing_l: rot(L, (t) => [0, 30 * env(t, 0, 0.2, 0.25, 0.35) - 40 * env(t, 0.3, 0.35, 0.5, L), 0]),
        mantle: rot(L, (t) => [-25 * env(t, 0.3, 0.35, 0.5, L), 0, 0]),
        sword: bk(L, fr), sword_l: bk(L, fl),
        ...souls(L),
      } });
    }
    /* thrust 0.85 с: крылья бьют назад — рывок на ~2 блока, два меча колют вперёд (0.35 с) */
    {
      const L = 0.85, fr = swordPath(SWORD, [[0, REST_R], [0.18, { w: [5, 22, 8], r: [90, 0, 0] }], [0.35, { w: [3, 22, -32], r: [90, 0, 0] }, eIn], [0.5, { w: [3, 22, -30], r: [90, 0, 0] }], [L, REST_R]]);
      const fl = swordPath(SWORD_L, [[0, REST_L], [0.18, { w: [-5, 22, 8], r: [90, 0, 0] }], [0.35, { w: [-3, 22, -32], r: [90, 0, 0] }, eIn], [0.5, { w: [-3, 22, -30], r: [90, 0, 0] }], [L, REST_L]]);
      const dash = (t) => eOut(seg(t, 0.2, 0.38)) * (1 - sm(seg(t, 0.5, L)));
      add({ name: 'thrust', length: L, bones: {
        root: pos(L, (t) => [0, 2 * dash(t), 5 * env(t, 0, 0.18, 0.2, 0.3) - 32 * dash(t)]),
        body: rot(L, (t) => [8 * env(t, 0, 0.18, 0.2, 0.3) - 18 * dash(t), 0, 0]),
        hi_head: rot(L, (t) => [-10 * dash(t), 0, 0]),
        ...arms(L, fr, fl),
        wing_r: rot(L, (t) => [0, 40 * env(t, 0, 0.18, 0.2, 0.25) - 50 * dash(t), 0]),
        wing_l: rot(L, (t) => [0, -40 * env(t, 0, 0.18, 0.2, 0.25) + 50 * dash(t), 0]),
        tail: rot(L, (t) => [30 * dash(t), 0, 0]), tail2: rot(L, (t) => [20 * dash(t), 0, 0]),
        mantle: rot(L, (t) => [-40 * dash(t), 0, 0]),
        sword: bk(L, fr), sword_l: bk(L, fl),
        ...souls(L, (t, n, P, i) => [0, 0, 22 * dash(t), -15 * dash(t), 0, 0, 1]),
      } });
    }
    /* combo 1.9 с: вихрь — мечи веером в стороны, оборот (0.45 с, ~2.2 блока) → оборот обратно (0.85 с) → оба меча вверх и удар крыльями и мечами вниз (1.35 с) */
    {
      const L = 1.9;
      const fr = swordPath(SWORD, [[0, REST_R], [0.2, { arc: [0, 20, 20, 0] }], [0.45, { arc: [0, 22, 20, 0] }], [0.85, { arc: [0, 22, 20, 0] }], [1.1, { w: [6, 48, -2], r: [0, 0, 160] }], [1.35, { w: [8, 15, -22], r: [20, 0, 360] }, eIn], [1.6, { w: [8, 15, -22], r: [20, 0, 360] }], [L, { w: SWORD, r: [0, 0, 360] }]]);
      const fl = swordPath(SWORD_L, [[0, REST_L], [0.2, { arc: [180, 20, 20, 0] }], [0.45, { arc: [180, 22, 20, 0] }], [0.85, { arc: [180, 22, 20, 0] }], [1.1, { w: [-6, 48, -2], r: [0, 0, -160] }], [1.35, { w: [-8, 15, -22], r: [20, 0, -360] }, eIn], [1.6, { w: [-8, 15, -22], r: [20, 0, -360] }], [L, { w: SWORD_L, r: [0, 0, -360] }]]);
      const yaw = (t) => -360 * sm(seg(t, 0.2, 0.5)) + 360 * sm(seg(t, 0.55, 0.88));
      const slam = (t) => eIn(seg(t, 1.1, 1.35)) * (1 - sm(seg(t, 1.6, L))), lift = (t) => env(t, 0.85, 1.1, 1.1, 1.35);
      add({ name: 'combo', length: L, bones: {
        root: { ...rot(L, (t) => [0, yaw(t), 0]), ...pos(L, (t) => [0, 3 * env(t, 0.15, 0.3, 0.8, 0.9) + 10 * lift(t) - 2 * slam(t), -6 * slam(t)]) },
        body: rot(L, (t) => [12 * lift(t) - 24 * slam(t), 0, 0]),
        hi_head: rot(L, (t) => [20 * lift(t) - 15 * slam(t), 0, 0]),
        ...arms(L, fr, fl),
        wing_r: rot(L, (t) => [0, -25 * env(t, 0.15, 0.3, 0.8, 0.9) - 45 * lift(t) + 60 * slam(t), 0]),
        wing_l: rot(L, (t) => [0, 25 * env(t, 0.15, 0.3, 0.8, 0.9) + 45 * lift(t) - 60 * slam(t), 0]),
        mantle: rot(L, (t) => [-30 * env(t, 0.2, 0.3, 0.8, 0.9) - 35 * slam(t), 0, 0]),
        tail: rot(L, (t) => [0, 0, 25 * Math.sin(PI * seg(t, 0.2, 0.88))]),
        sword: bk(L, fr, { endZero: true }), sword_l: bk(L, fl, { endZero: true }),
        ...souls(L, (t, n, P, i) => { const e = env(t, 0.15, 0.3, 0.8, 0.9), a = Math.atan2(P[2], P[0]); return [Math.cos(a) * 8 * e, 3 * e, Math.sin(a) * 8 * e, 0, 0, 0, 1]; }),
      } });
    }
    /* soul_nova 1.4 с: крылья смыкаются, сердце раскаляется → крылья раскрываются: огненное кольцо ~3.5 блока (0.55 с) */
    {
      const L = 1.4, NOV = 0.55, close = (t) => sm(seg(t, 0, 0.45)) * (1 - eOut(seg(t, 0.5, NOV))), open = (t) => eOut(seg(t, 0.5, NOV + 0.05)) * (1 - sm(seg(t, 0.9, L)));
      add({ name: 'soul_nova', length: L, bones: {
        root: pos(L, (t) => [0, -2 * close(t) + 5 * open(t), 0]),
        body: rot(L, (t) => [-15 * close(t) + 14 * open(t), 0, 0]),
        hi_head: rot(L, (t) => [-20 * close(t) + 25 * open(t), 0, 0]),
        right_arm: rot(L, (t) => [40 * close(t) - 15 * open(t), 0, -25 * close(t) + 85 * open(t)]),
        left_arm: rot(L, (t) => [40 * close(t) - 15 * open(t), 0, 25 * close(t) - 85 * open(t)]),
        wing_r: rot(L, (t) => [0, 75 * close(t) - 25 * open(t), 0]),
        wing_l: rot(L, (t) => [0, -75 * close(t) + 25 * open(t), 0]),
        mantle: rot(L, (t) => [-35 * open(t), 0, 0]),
        heart: bk(L, (t) => [0, 0, 0, 0, 0, 0, 1 + 0.8 * close(t) + 1.2 * Math.max(0, 1 - Math.abs(t - NOV) / 0.1) + 0.04 * Math.sin(60 * t) * close(t)]),
        sword: bk(L, (t) => [0, 6 * open(t), 3 * close(t), 0, 0, 30 * open(t)]),
        sword_l: bk(L, (t) => [0, 6 * open(t), 3 * close(t), 0, 0, -30 * open(t)]),
        ...souls(L, (t, n, P, i) => { const a = Math.atan2(P[2], P[0]), inn = close(t), out = open(t); return [Math.cos(a) * (-6 * inn + 30 * out), 2 * out, Math.sin(a) * (-6 * inn + 30 * out), 0, 360 * seg(t, 0, L) * (i % 2 ? 1 : -1), 0, 1 - 0.3 * inn + 0.3 * out]; }),
        sigil: { scale: [K(0, [1, 1, 1]), K(0.5, [0.8, 1, 0.8], 'smooth'), K(0.6, [3, 1, 3]), K(L, [1, 1, 1], 'smooth')] },
      } });
    }
  }

  /* ================= базовые атаки стадий 2 и 3: снаряды, души и меч — как у 1-й стадии (ускоренные, плагин считает по ним),
     а тело движется по-своему. Формулы — во времени 1-й стадии T = t / F, ключи — во времени стадии ================= */
  {
    const F = { 2: 0.8, 3: 0.72 }[STAGE];
    const en = (T, a, b, c, d) => sm(seg(T, a, b)) * (1 - sm(seg(T, c, d)));
    const bump = (T, h, a = 0.12, b = 0.18) => Math.sin(PI * seg(T, h - a, h + b));
    const mirror = (tr) => Object.fromEntries(Object.entries(tr).map(([ch, ks]) => [ch, ks.map((k) => (ch === 'position' ? [k[0], -k[1], k[2], k[3], ...k.slice(4)] : ch === 'rotation' ? [k[0], k[1], -k[2], -k[3], ...k.slice(4)] : k))]));
    const restage = (name, make) => {
      const a = ani(name); if (!a) return;
      const L = a.length, L1 = L / F;
      const R = (f) => rot(L, (t) => f(t / F)), P = (f) => pos(L, (t) => f(t / F)), S = (f) => bk(L, (t) => [0, 0, 0, 0, 0, 0, f(t / F)]);
      const o = make({ L, L1, R, P, S });
      const bones = { ...a.bones };
      for (const [b, ch] of Object.entries(o)) if (has(b)) bones[b] = { ...(bones[b] || {}), ...ch };
      const turns = Math.max(1, Math.round(L / 2));
      if (STAGE === 2 && !o.halo) bones.halo = rot(L, (t) => [0, 0, 360 * turns * sm(seg(t, 0, L))]);
      if (STAGE === 3) {
        if (!o.halo) bones.halo = rot(L, (t) => [0, 360 * turns * sm(seg(t, 0, L)), 0]);
        if (!o.sword_l && bones.sword) bones.sword_l = mirror(bones.sword);
        if (!o.wing_r) { bones.wing_r = rot(L, (t) => [0, -6 * Math.sin((TAU * t) / 0.9), 0]); bones.wing_l = rot(L, (t) => [0, 6 * Math.sin((TAU * t) / 0.9), 0]); }
        if (!o.tail) bones.tail = rot(L, (t) => [0, 0, 8 * Math.sin((TAU * t) / 1.6)]);
      }
      editor.addAnimation({ name, length: L, loop: a.loop, bones });
    };
    const wings = (R, f) => ({ wing_r: R((T) => [0, f(T), 0]), wing_l: R((T) => [0, -f(T), 0]) });   // f > 0 — крылья смыкаются вперёд, < 0 — раскрываются


    /* ----- агрессивные версии ударов 1-й стадии: снаряды размножаются веером (копии в свободные запасные души), круги шире,
       бросок дальше, души крупнее. Те же правила — в STAGE_AGGR src/particles.js (частицы копий и расширения) ----- */
    {
      const PIV = { soul_r: [15, 12, -2], soul_l: [-14, 11, -1], soul_b: [-11, 26, 6], soul_x1: [0, -8, -6], soul_x2: [7, -8, 4], soul_x3: [-7, -8, 4], soul_x4: [12, -8, 0], soul_x5: [-12, -8, 0],
        soul_x6: [0, -8, 8], soul_x7: [5, -8, -10], soul_x8: [-5, -8, -10], soul_x9: [10, -8, 8], soul_x10: [-10, -8, 8], soul_x11: [3, -8, 12], soul_x12: [-3, -8, -14], sword: SWORD };
      const ry = ([x, y, z], d) => { const a = (d * PI) / 180, c = Math.cos(a), si = Math.sin(a); return [x * c + z * si, y, -x * si + z * c]; };
      // значение канала в момент t (линейно, 'step' — скачком)
      const val = (ks, t, def) => { if (!ks || !ks.length) return def; if (t <= ks[0][0]) return ks[0].slice(1, 4); for (let i = 1; i < ks.length; i++) if (t <= ks[i][0] + 1e-9) { const a = ks[i - 1], b = ks[i]; if (b[4] === 'step') return t >= b[0] - 1e-9 ? b.slice(1, 4) : a.slice(1, 4); const q = (t - a[0]) / (b[0] - a[0] || 1); return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * q); } return ks.at(-1).slice(1, 4); };
      const grid = (L) => Array.from({ length: Math.round(L / 0.05) + 1 }, (_, i) => r2(i * 0.05));
      const edit = (name, fn) => { const a = ani(name); if (!a) return; const bones = { ...a.bones }; fn(bones, a.length); editor.addAnimation({ name, length: a.length, loop: a.loop, bones }); };
      // копия: путь src, повёрнутый вокруг оси лича на yaw°; видна, только пока src ушла от своего места дальше ~8 px
      const clone = (B, L, src, dst, yaw, size = 1) => { const T = B[src]; if (!T) return; const P = PIV[src], Q = PIV[dst], ch = { position: [], rotation: [], scale: [] };
        for (const t of grid(L)) { const off = val(T.position, t, [0, 0, 0]), w = ry(add3(P, off), yaw), sc = val(T.scale, t, [1, 1, 1]), g = Math.min(1, Math.max(0, (Math.hypot(off[0], off[2]) - 4) / 8)), r = val(T.rotation, t, [0, 0, 0]);
          ch.position.push(K(t, sub(w, Q))); ch.rotation.push(K(t, [r[0], r[1] + yaw, r[2]])); ch.scale.push(K(t, sc.map((v) => Math.max(0.01, v * g * size)))); }
        B[dst] = ch; };
      // поворот самой src (в той же точке), расширение кругов (S — во сколько раз дальше от оси лича), размер
      const turn = (B, src, yaw) => { const T = B[src], P = PIV[src]; if (!T) return; B[src] = { ...T, ...(T.position ? { position: T.position.map((k) => [k[0], ...sub(ry(add3(P, k.slice(1, 4)), yaw), P).map(r2), ...k.slice(4)]) } : {}), ...(T.rotation ? { rotation: T.rotation.map((k) => [k[0], k[1], r2(k[2] + yaw), k[3], ...k.slice(4)]) } : {}) }; };
      const widen = (B, src, S) => { const T = B[src], P = PIV[src]; if (!T?.position) return; B[src] = { ...T, position: T.position.map((k) => { const off = k.slice(1, 4), w = add3(P, off), g = Math.min(1, Math.hypot(off[0], off[2]) / 12); return [k[0], r2(off[0] + (S - 1) * g * w[0]), off[1], r2(off[2] + (S - 1) * g * w[2]), ...k.slice(4)]; }) }; };
      // второе кольцо вихря: путь отражён (крутится навстречу), радиус ×S, выше на dy; у своего места души — как были
      const counter = (B, src, S, dy, tilt = 0) => { const T = B[src], P = PIV[src]; if (!T?.position) return; const pk = T.position, rk = T.rotation || [];
        B[src] = { ...T, position: pk.map((k) => { const off = k.slice(1, 4), w = add3(P, off), g = Math.min(1, Math.hypot(off[0], off[2]) / 12), m = [w[0] * S, w[1] + dy + Math.tan((tilt * PI) / 180) * w[0] * S, -w[2] * S];
          return [k[0], ...sub(lerp3(w, m, g), P).map(r2), ...k.slice(4)]; }),
          rotation: rk.map((k) => { const off = val(pk, k[0], [0, 0, 0]), g = Math.min(1, Math.hypot(off[0], off[2]) / 12); return [k[0], k[1], r2(mix(k[2], -k[2] - 180, g)), k[3], ...k.slice(4)]; }) }; };
      const RING_B = ['soul_l', 'soul_x1', 'soul_x3', 'soul_x5', 'soul_x7', 'soul_x9', 'soul_x11'];
      // луч 3-й стадии: души бегут спиралью вдоль луча тремя витками, в конце — разлёт; луч длиннее ×1.25
      const helix = (B, L) => { const sp = Array.from({ length: 12 }, (_, i) => X(i + 1));
        sp.forEach((n, i) => { const P = PIV[n]; B[n] = bk(L, (t) => { const v = HELIX(t / F, i); return v ? [...sub(v.p, P), v.rx, v.ry, 0, v.s] : [0, 0, 0, 0, 0, 0, 0.01]; }); }); };
      const grow = (B, src, f) => { const T = B[src]; if (T?.scale) B[src] = { ...T, scale: T.scale.map((k) => [k[0], ...k.slice(1, 4).map((v) => (v > 0.05 ? r2(v * f) : v)), ...k.slice(4)]) }; };
      const OWN = ['soul_r', 'soul_l', 'soul_b'], X = (i) => `soul_x${i}`, ALL = Object.keys(PIV).filter((n) => n !== 'sword');
      const A = STAGE === 2 ? {
        sword_throw: (B) => widen(B, 'sword', 1.35),
        blade_orbit: (B) => widen(B, 'sword', 1.25),
        soul_summon: (B, L) => [...OWN, X(1), X(2), X(3)].forEach((n, i) => clone(B, L, n, X(4 + i), 30)),
        soul_barrage: (B, L) => { OWN.forEach((n) => grow(B, n, 1.2)); clone(B, L, 'soul_b', X(1), 14); },
        soul_vortex: (B) => ALL.forEach((n) => (RING_B.includes(n) ? counter(B, n, 0.6, 10) : widen(B, n, 1.15))),   // два кольца навстречу: внешнее и малое выше
        soul_drain: (B, L) => { clone(B, L, 'soul_r', X(1), 35); clone(B, L, 'soul_l', X(2), -35); clone(B, L, 'soul_b', X(3), 30); },
        soul_wail: (B, L) => [...OWN, X(1), X(2), X(3)].forEach((n, i) => { clone(B, L, n, X(4 + i), 18, 1.1); turn(B, n, -18); grow(B, n, 1.1); }),   // два облака
        soul_bolt: (B, L) => { clone(B, L, X(1), X(2), 18); clone(B, L, X(1), X(3), -18); },
        soul_volley: (B, L) => [1, 2, 3, 4, 5, 6].forEach((i) => clone(B, L, X(i), X(i + 6), 10)),
        soul_stream: (B, L) => [1, 2, 3, 4, 5, 6].forEach((i) => { clone(B, L, X(i), X(i + 6), 8); turn(B, X(i), -8); }),
        soul_beam: (B, L) => { const T = B.soul_beam; if (T?.scale) B.soul_beam = { ...T, scale: T.scale.map((k) => [k[0], r2(k[1] * 1.35), r2(k[2] * 1.35), k[3], ...k.slice(4)]), ...rot(L, (t) => [...BEAM_AIM2(t / F), 0]) }; },
      } : {
        sword_throw: (B) => widen(B, 'sword', 1.2),
        blade_orbit: (B) => widen(B, 'sword', 1.15),
        soul_summon: (B, L) => { [...OWN, X(1), X(2), X(3)].forEach((n, i) => clone(B, L, n, X(4 + i), 30, 1.15)); [...OWN, X(1), X(2), X(3)].forEach((n) => grow(B, n, 1.15)); },
        soul_barrage: (B, L) => { OWN.forEach((n) => grow(B, n, 1.25)); clone(B, L, 'soul_b', X(1), 14); clone(B, L, 'soul_b', X(2), -14); },
        // два кольца навстречу (широкое внешнее наклонено на 20°), души крупнее, внутри кружат оба меча
        soul_vortex: (B, L) => { ALL.forEach((n) => { if (RING_B.includes(n)) counter(B, n, 1.5, 2, 20); else widen(B, n, 1.15); grow(B, n, 1.3); });
          B.sword = bk(L, (t) => { const { e, ph, C } = VSW(t / F); return [...sub(C, SWORD).map((v) => v * e), 90 * e, (-deg(ph) - 90) * e, 0]; }); },
        soul_drain: (B, L) => { clone(B, L, 'soul_r', X(1), 35); clone(B, L, 'soul_l', X(2), -35); clone(B, L, 'soul_b', X(3), 30); clone(B, L, 'soul_r', X(4), -60); clone(B, L, 'soul_l', X(5), 60); clone(B, L, 'soul_b', X(6), -30); },
        soul_wail: (B, L) => { [...OWN, X(1), X(2), X(3)].forEach((n, i) => clone(B, L, n, X(4 + i), 28)); ['soul_r', 'soul_b', 'soul_x2'].forEach((n, i) => clone(B, L, n, X(10 + i), -28, 1.35)); },   // три облака
        soul_bolt: (B, L) => [[2, 15], [3, -15], [4, 30], [5, -30]].forEach(([i, y]) => clone(B, L, X(1), X(i), y)),
        soul_volley: (B, L) => [1, 2, 3, 4, 5, 6].forEach((i) => { clone(B, L, X(i), X(i + 6), 8, 1.15); turn(B, X(i), -8); grow(B, X(i), 1.15); }),
        soul_stream: (B, L) => [1, 2, 3, 4, 5, 6].forEach((i) => { clone(B, L, X(i), X(i + 6), 14); turn(B, X(i), -14); }),
        // луч толще и водится по сторонам: лич поворачивается за ним ±25°
        soul_beam: (B, L) => { const T = B.soul_beam; if (T?.scale) B.soul_beam = { ...T, scale: T.scale.map((k) => [k[0], r2(k[1] * 1.6 * OVERLOAD(k[0] / F)), r2(k[2] * 1.6 * OVERLOAD(k[0] / F)), r2(k[3] * 1.25), ...k.slice(4)]) };
          if (B.soul_beam.position) B.soul_beam.position = B.soul_beam.position.map((k) => [k[0], k[1], r2(k[2] - 0.5), r2(k[3] + 4), ...k.slice(4)]);   // из сердца
          helix(B, L);
          B.root = { ...(B.root || {}), ...rot(L, (t) => [0, BEAM_SWEEP(t / F), 0]) }; },
      };
      for (const [n, f] of Object.entries(A)) edit(n, f);
    }
    if (STAGE === 2) {
      // метание: прыжок, замах обеими руками из-за спины, бросок с разворотом корпуса
      restage('sword_throw', ({ R, P }) => { const wu = (T) => en(T, 0, 0.45, 0.45, 0.6), rel = (T) => en(T, 0.45, 0.6, 1.3, 1.7), cat = (T) => damp(T - 1.45, 30, 8);
        return { root: P((T) => [0, 7 * sm(seg(T, 0, 0.45)) * (1 - sm(seg(T, 0.6, 1.0))), 4 * wu(T) - 5 * rel(T)]),
          body: R((T) => [-18 * wu(T) + 22 * rel(T), -45 * wu(T) + 30 * rel(T), 0]), hi_head: R((T) => [10 * wu(T) - 10 * rel(T), 30 * wu(T) - 20 * rel(T), 0]),
          right_arm: R((T) => [-170 * wu(T) + 80 * rel(T) - 15 * cat(T), 0, 25 * wu(T)]), left_arm: R((T) => [-60 * wu(T) + 40 * rel(T), 0, -70 * wu(T) - 20 * rel(T)]),
          mantle: R((T) => [10 * wu(T) - 40 * rel(T), 0, 0]), plume: R((T) => [-25 * rel(T), 0, 0]),
          right_leg: R((T) => [-30 * wu(T) + 20 * rel(T), 0, 0]), left_leg: R((T) => [20 * wu(T) - 30 * rel(T), 0, 0]) }; });
      // пила: лич взлетает выше, левая рука над головой дирижирует, ноги и плащ разлетаются от вращения
      restage('blade_orbit', ({ R, P }) => { const up = (T) => en(T, 0, 0.45, 0.5, 0.75), e = (T) => en(T, 0.55, 0.9, 2.2, 2.55);
        return { root: P((T) => [0, 4 * up(T) + 7 * e(T) + 2 * Math.sin(TAU * 3 * T) * e(T), 0]),
          body: R((T) => [-10 * up(T) + 15 * e(T), 0, -12 * e(T)]), hi_head: R((T) => [20 * up(T) - 10 * e(T), 15 * e(T), 0]),
          left_arm: R((T) => [170 * up(T) + 150 * e(T) * (1 - up(T)) + 10 * Math.sin(TAU * 2 * T) * e(T), 0, -20 * e(T)]),
          mantle: R((T) => [-45 * e(T), 0, 15 * e(T)]), plume: R((T) => [-20 * e(T), 0, 30 * e(T)]),
          right_leg: R((T) => [-35 * e(T), 0, 25 * e(T)]), left_leg: R((T) => [-25 * e(T), 0, 30 * e(T)]) }; });
      // призыв: припадает к земле, руки тянутся к знаку → выпрямляется, руки и голова вверх
      restage('soul_summon', ({ R, P }) => { const k = (T) => en(T, 0.2, 0.7, 1.25, 1.45), o = (T) => en(T, 1.35, 1.55, 2.1, 2.6);
        return { root: P((T) => [0, -5 * k(T) + 9 * o(T), 0]), body: R((T) => [-28 * k(T) + 15 * o(T), 0, 0]),
          hi_head: R((T) => [-20 * k(T) + 30 * o(T), 0, 0]),
          right_arm: R((T) => [45 * k(T) - 20 * o(T), 0, 40 * k(T) + 100 * o(T)]), left_arm: R((T) => [45 * k(T) - 20 * o(T), 0, -40 * k(T) - 100 * o(T)]),
          mantle: R((T) => [20 * k(T) - 40 * o(T), 0, 0]), right_leg: R((T) => [-40 * k(T), 0, 10 * k(T)]), left_leg: R((T) => [-40 * k(T), 0, -10 * k(T)]) }; });
      // хватка: левая держит, правая бьёт — корпус доворачивается и подаётся вперёд за каждым ударом
      restage('soul_barrage', ({ R, P }) => { const H = [0.95, 1.3, 1.65, 2.1], e = (T) => en(T, 0, 0.45, 2.35, 2.8);
        const pu = (T) => H.reduce((a, h, n) => a + (n === 3 ? 1.5 : 1) * bump(T, h), 0), tw = (T) => H.reduce((a, h, n) => a + (n % 2 ? -1 : 1) * bump(T, h), 0);
        return { root: P((T) => [0, 2 * e(T), -4 * e(T) - 3 * pu(T)]), body: R((T) => [-14 * e(T), 18 * tw(T), 0]), hi_head: R((T) => [-12 * e(T), -10 * tw(T), 0]),
          left_arm: R((T) => [90 * e(T), 0, 20 * e(T)]), right_arm: R((T) => [70 * e(T) + 40 * pu(T), 0, -20 * e(T)]), mantle: R((T) => [-20 * e(T) - 10 * pu(T), 0, 0]) }; });
      // вихрь: лич кружится волчком вместе с душами, руки раскинуты; перед разлётом сжимается
      restage('soul_vortex', ({ L, R, P }) => { const e = (T) => en(T, 0, 0.5, 4.6, 5.5), g = (T) => en(T, 4.2, 4.45, 4.45, 4.6), b = (T) => en(T, 4.5, 4.6, 4.8, 5.5);
        const body = R((T) => [10 * g(T) - 10 * b(T), -720 * sm(seg(T, 0.3, 4.6)), 0]); body.rotation[body.rotation.length - 1] = [L, 0, 0, 0, 'step'];
        return { root: P((T) => [0, 5 * e(T) + 4 * Math.sin(TAU * 0.5 * T) * e(T) + 4 * b(T), 0]), body,
          right_arm: R((T) => [-10 * e(T) + 50 * g(T), 0, 90 * e(T) - 50 * g(T) + 20 * b(T)]), left_arm: R((T) => [-10 * e(T) + 50 * g(T), 0, -90 * e(T) + 50 * g(T) - 20 * b(T)]),
          hi_head: R((T) => [20 * e(T) + 15 * g(T) - 20 * b(T), 0, 0]), mantle: R((T) => [-30 * e(T) - 20 * b(T), 0, 0]), plume: R((T) => [-20 * e(T), 0, 0]),
          right_leg: R((T) => [-20 * e(T), 0, 15 * e(T)]), left_leg: R((T) => [-20 * e(T), 0, -15 * e(T)]) }; });
      // высасывание: левая рука-коготь тянется к цели и дрожит, правая прижата к груди → души входят, лич выгибается
      restage('soul_drain', ({ R, P }) => { const r = (T) => en(T, 0, 0.35, 1.7, 2.4), p = (T) => en(T, 1.7, 2.4, 2.4, 2.7), a = (T) => en(T, 2.4, 2.7, 2.7, 3.2);
        return { root: P((T) => [0, 4 * a(T), -3 * r(T)]), body: R((T) => [-18 * r(T) + 6 * p(T) + 18 * a(T), -15 * r(T), 0]), hi_head: R((T) => [-10 * r(T) + 30 * a(T), 10 * r(T), 0]),
          left_arm: R((T) => [95 * r(T) + 20 * p(T) - 20 * a(T) + 4 * Math.sin(50 * T) * r(T), 0, 10 * r(T) + 30 * p(T) - 60 * a(T)]),
          right_arm: R((T) => [40 * r(T) + 60 * p(T), 0, -40 * r(T) - 30 * p(T) + 60 * a(T)]), mantle: R((T) => [-15 * r(T) - 30 * a(T), 0, 0]) }; });
      // вопль: вдох → хватается за рога и кричит, согнувшись вперёд
      restage('soul_wail', ({ R, P }) => { const pre = (T) => en(T, 0.2, 0.7, 0.75, 0.9), s = (T) => en(T, 0.75, 0.9, 3.7, 4.2), tr = (T) => Math.sin(45 * T) * s(T);
        return { root: P((T) => [0, 2 * s(T), -2 * s(T)]), body: R((T) => [10 * pre(T) - 22 * s(T) + tr(T), 0, 0]), hi_head: R((T) => [20 * pre(T) + 15 * s(T) + 2 * tr(T), 3 * tr(T), 0]),
          right_arm: R((T) => [60 * pre(T) + 150 * s(T), 0, -10 * s(T) + 3 * tr(T)]), left_arm: R((T) => [60 * pre(T) + 150 * s(T), 0, 10 * s(T) - 3 * tr(T)]),
          mantle: R((T) => [-35 * s(T) + 4 * tr(T), 0, 0]), plume: R((T) => [-20 * s(T), 0, 0]) }; });
      // снаряд: бросок сбоку с хлёстом корпуса
      restage('soul_bolt', ({ R, P }) => { const c = (T) => en(T, 0.1, 0.6, 0.7, 0.85), w = (T) => en(T, 0.6, 0.8, 0.8, 0.95), th = (T) => en(T, 0.85, 0.95, 1.2, 1.6);
        return { root: P((T) => [0, 0, 3 * w(T) - 5 * th(T)]), body: R((T) => [-4 * th(T), 15 * c(T) + 40 * w(T) - 35 * th(T), 0]), hi_head: R((T) => [0, -10 * c(T) - 25 * w(T) + 20 * th(T), 0]),
          left_arm: R((T) => [60 * c(T) - 30 * w(T) + 105 * th(T), 0, -30 * c(T) - 100 * w(T) + 10 * th(T)]), right_arm: R((T) => [30 * w(T) - 20 * th(T), 0, 30 * w(T) + 30 * th(T)]),
          mantle: R((T) => [-10 * w(T) - 25 * th(T), 0, 0]), right_leg: R((T) => [-20 * th(T), 0, 0]), left_leg: R((T) => [25 * th(T), 0, 0]) }; });
      // залп: обе руки вверх — души собираются, затем обе руки разом указывают на цель
      restage('soul_volley', ({ R, P }) => { const s = (T) => en(T, 0, 0.5, 1.0, 1.3), pt = (T) => en(T, 1.1, 1.4, 2.3, 3.0);
        return { root: P((T) => [0, 6 * sm(seg(T, 0, 0.6)) * (1 - sm(seg(T, 2.4, 3))), 0]), body: R((T) => [10 * s(T) - 10 * pt(T), 0, 0]), hi_head: R((T) => [25 * s(T) - 5 * pt(T), 0, 0]),
          right_arm: R((T) => [165 * s(T) + 95 * pt(T), 0, 30 * s(T)]), left_arm: R((T) => [165 * s(T) + 95 * pt(T), 0, -30 * s(T)]), mantle: R((T) => [-15 * s(T) - 20 * pt(T), 0, 0]) }; });
      // поток: бьёт одной рукой, левая держит запястье; корпус водит поток из стороны в сторону
      restage('soul_stream', ({ L1, R }) => { const on = (T) => en(T, 0, 0.6, L1 - 0.6, L1), sw = (T) => Math.sin((TAU * T) / (L1 * 0.6)) * on(T);
        return { body: R((T) => [-8 * on(T), 20 * sw(T), 0]), hi_head: R((T) => [-6 * on(T), -10 * sw(T), 0]),
          right_arm: R((T) => [90 * on(T) + 2 * Math.sin(60 * T) * on(T), 0, -5 * on(T)]), left_arm: R((T) => [70 * on(T), 0, 40 * on(T)]),
          right_leg: R((T) => [-20 * on(T), 0, 0]), left_leg: R((T) => [20 * on(T), 0, 0]) }; });
      // луч: широкая стойка, левая рука упирается в правую, плащ рвётся сильнее с каждой стадией
      restage('soul_beam', ({ R }) => { const on = (T) => en(T, 0, 0.6, 4.0, 4.7), st = (T) => (T < 0.9 ? 0 : T < 1.9 ? 1 : T < 2.9 ? 2 : T < 4.0 ? 3 : 0);
        const pi = (T) => BEAM_AIM2(T)[0] * on(T), yw = (T) => BEAM_AIM2(T)[1] * on(T);
        return { right_arm: R((T) => [88 * on(T) + pi(T) + 0.6 * st(T) * Math.sin(47 * T), 0, -10 * on(T)]), left_arm: R((T) => [60 * on(T) + pi(T), 0, 45 * on(T)]),
          body: R((T) => [-8 * on(T) - 3 * st(T) + 0.15 * pi(T), 0.6 * yw(T), 0]), right_leg: R((T) => [-25 * on(T), 0, 0]), left_leg: R((T) => [25 * on(T), 0, 0]),
          mantle: R((T) => [-(10 + 8 * st(T)) * on(T), 0, 0]), hi_head: R((T) => [-6 * on(T), 0, 0]),
          halo: rot(ani('soul_beam').length, (t) => [0, 0, 1440 * sm(seg(t, 0, ani('soul_beam').length))]) }; });
    }

    if (STAGE === 3) {
      // метание: оба меча из-за головы, крылья раскрываются на замахе и бьют вперёд на броске
      restage('sword_throw', ({ R, P }) => { const wu = (T) => en(T, 0, 0.45, 0.45, 0.6), rel = (T) => en(T, 0.45, 0.6, 1.3, 1.7);
        return { root: P((T) => [0, 8 * sm(seg(T, 0, 0.45)) * (1 - sm(seg(T, 0.6, 1.0))), 3 * wu(T) - 6 * rel(T)]), body: R((T) => [-20 * wu(T) + 25 * rel(T), 0, 0]),
          hi_head: R((T) => [15 * wu(T) - 10 * rel(T), 0, 0]),
          right_arm: R((T) => [-160 * wu(T) + 90 * rel(T), 0, 25 * wu(T) - 10 * rel(T)]), left_arm: R((T) => [-160 * wu(T) + 90 * rel(T), 0, -25 * wu(T) + 10 * rel(T)]),
          ...wings(R, (T) => -35 * wu(T) + 50 * rel(T)), tail: R((T) => [30 * wu(T) - 30 * rel(T), 0, 0]), mantle: R((T) => [10 * wu(T) - 40 * rel(T), 0, 0]) }; });
      // двойная пила: второй меч режет круг напротив, обе руки в стороны, крылья распахнуты
      restage('blade_orbit', ({ R, P }) => { const e = (T) => en(T, 0.55, 0.9, 2.2, 2.55), up = (T) => en(T, 0, 0.45, 0.5, 0.75);
        const ra = ani('blade_orbit').bones.right_arm;
        return { root: P((T) => [0, 4 * up(T) + 6 * e(T), 0]), left_arm: mirror(ra), body: R((T) => [-8 * up(T) + 10 * e(T), 0, 0]),
          ...wings(R, (T) => -30 * e(T) - 15 * up(T) + 6 * Math.sin(TAU * 4 * T) * e(T)), tail: R((T) => [20 * e(T), 0, 30 * Math.sin(TAU * 2 * T) * e(T)]),
          hi_head: R((T) => [20 * up(T) + 8 * e(T), 0, 0]) }; });
      // призыв: руки скрещены на груди → взлёт, руки, крылья и сердце раскрываются
      restage('soul_summon', ({ R, P, S }) => { const k = (T) => en(T, 0.2, 0.7, 1.25, 1.45), o = (T) => en(T, 1.35, 1.55, 2.1, 2.6);
        return { root: P((T) => [0, -2 * k(T) + 14 * o(T), 0]), body: R((T) => [12 * k(T) - 10 * o(T), 0, 0]), hi_head: R((T) => [-20 * k(T) + 30 * o(T), 0, 0]),
          right_arm: R((T) => [70 * k(T) - 20 * o(T), 0, -50 * k(T) + 100 * o(T)]), left_arm: R((T) => [70 * k(T) - 20 * o(T), 0, 50 * k(T) - 100 * o(T)]),
          ...wings(R, (T) => 50 * k(T) - 45 * o(T)), heart: S((T) => 1 + 0.4 * k(T) + 0.7 * bump(T, 1.45, 0.1, 0.25)), tail: R((T) => [-20 * k(T) + 25 * o(T), 0, 0]) }; });
      // хватка: обе руки держат, на каждом ударе бьют крылья, хлещет хвост, вздрагивает сердце
      restage('soul_barrage', ({ R, P, S }) => { const H = [0.95, 1.3, 1.65, 2.1], e = (T) => en(T, 0, 0.45, 2.35, 2.8);
        const beat = (T) => H.reduce((a, h, n) => a + (n === 3 ? 1.5 : 1) * bump(T, h, 0.15, 0.12), 0), lash = (T) => H.reduce((a, h, n) => a + (n % 2 ? -1 : 1) * bump(T, h), 0);
        return { root: P((T) => [0, 3 * e(T) + 2 * beat(T), -3 * e(T) - 2 * beat(T)]), body: R((T) => [-12 * e(T) - 6 * beat(T), 0, 0]), hi_head: R((T) => [-10 * e(T), 0, 0]),
          right_arm: R((T) => [88 * e(T) + 10 * beat(T), 0, -25 * e(T)]), left_arm: R((T) => [88 * e(T) + 10 * beat(T), 0, 25 * e(T)]),
          ...wings(R, (T) => -20 * e(T) + 45 * beat(T)), tail: R((T) => [10 * beat(T), 0, 30 * lash(T)]), heart: S((T) => 1 + 0.35 * beat(T)) }; });
      // вихрь: взлетает, руки вверх клином, крылья распахнуты и медленно машут → разлёт: крылья бьют вперёд
      restage('soul_vortex', ({ R, P, S }) => { const e = (T) => en(T, 0, 0.5, 4.6, 5.5), b = (T) => en(T, 4.5, 4.6, 4.8, 5.5);
        return { root: P((T) => [0, 12 * e(T) + 3 * Math.sin(TAU * 0.6 * T) * e(T), 0]), body: R((T) => [-8 * e(T) + 10 * b(T), 0, 0]), hi_head: R((T) => [25 * e(T) - 25 * b(T), 0, 0]),
          right_arm: R((T) => [160 * e(T) - 90 * b(T), 0, 25 * e(T) + 40 * b(T)]), left_arm: R((T) => [160 * e(T) - 90 * b(T), 0, -25 * e(T) - 40 * b(T)]),
          ...wings(R, (T) => -40 * e(T) + 12 * Math.sin(TAU * 1.2 * T) * e(T) + 90 * b(T)), tail: R((T) => [0, 0, 20 * Math.sin(TAU * 0.8 * T) * e(T)]), heart: S((T) => 1 + 0.3 * e(T) + 0.6 * b(T)) }; });
      // высасывание: руки тянутся к цели → души втягиваются в сердце, крылья обнимают лича → сердце вспыхивает, крылья раскрываются
      restage('soul_drain', ({ R, P, S }) => { const r = (T) => en(T, 0, 0.35, 1.7, 2.4), p = (T) => en(T, 1.7, 2.4, 2.4, 2.7), a = (T) => en(T, 2.4, 2.7, 2.7, 3.2);
        return { root: P((T) => [0, 5 * a(T), 0]), body: R((T) => [-12 * r(T) - 6 * p(T) + 16 * a(T), 0, 0]), hi_head: R((T) => [-8 * r(T) + 30 * a(T), 0, 0]),
          right_arm: R((T) => [85 * r(T) - 20 * a(T), 0, 10 * r(T) + 70 * a(T)]), left_arm: R((T) => [85 * r(T) - 20 * a(T), 0, -10 * r(T) - 70 * a(T)]),
          ...wings(R, (T) => 65 * p(T) - 35 * a(T)), heart: S((T) => 1 + 0.8 * p(T) + 0.6 * bump(T, 2.55, 0.1, 0.3)), tail: R((T) => [-20 * a(T), 0, 0]) }; });
      // вопль: крылья распахнуты и дрожат, руки отведены назад, грудь вперёд — сердце пульсирует
      restage('soul_wail', ({ R, P, S }) => { const pre = (T) => en(T, 0.2, 0.7, 0.75, 0.9), s = (T) => en(T, 0.75, 0.9, 3.7, 4.2), tr = (T) => Math.sin(45 * T) * s(T);
        return { root: P((T) => [0, 4 * s(T), 2 * s(T)]), body: R((T) => [-8 * pre(T) + 14 * s(T) + tr(T), 0, 0]), hi_head: R((T) => [-15 * pre(T) + 35 * s(T) + 2 * tr(T), 0, 0]),
          right_arm: R((T) => [30 * pre(T) - 40 * s(T), 0, 45 * s(T) + 2 * tr(T)]), left_arm: R((T) => [30 * pre(T) - 40 * s(T), 0, -45 * s(T) - 2 * tr(T)]),
          ...wings(R, (T) => 30 * pre(T) - 45 * s(T) + 4 * tr(T)), heart: S((T) => 1 + 0.4 * s(T) + 0.12 * Math.sin(30 * T) * s(T)), tail: R((T) => [0, 0, 15 * tr(T)]),
          mantle: R((T) => [-30 * s(T), 0, 0]) }; });
      // снаряд: обе ладони сводят шар у груди, отводят и толкают вперёд, крылья бьют вперёд
      restage('soul_bolt', ({ R, P }) => { const c = (T) => en(T, 0.1, 0.6, 0.7, 0.85), w = (T) => en(T, 0.6, 0.8, 0.8, 0.95), th = (T) => en(T, 0.85, 0.95, 1.2, 1.6);
        return { root: P((T) => [0, 0, 2 * w(T) - 5 * th(T)]), body: R((T) => [6 * w(T) - 10 * th(T), 0, 0]),
          right_arm: R((T) => [60 * c(T) + 20 * w(T) + 100 * th(T), 0, -35 * c(T) - 50 * w(T) - 10 * th(T)]), left_arm: R((T) => [60 * c(T) + 20 * w(T) + 100 * th(T), 0, 35 * c(T) + 50 * w(T) + 10 * th(T)]),
          ...wings(R, (T) => -25 * w(T) + 45 * th(T)), tail: R((T) => [-15 * w(T) + 20 * th(T), 0, 0]) }; });
      // залп: крылья подняты, обе руки вверх → обе указывают на цель
      restage('soul_volley', ({ R, P }) => { const s = (T) => en(T, 0, 0.5, 1.0, 1.3), pt = (T) => en(T, 1.1, 1.4, 2.3, 3.0);
        return { root: P((T) => [0, 8 * sm(seg(T, 0, 0.6)) * (1 - sm(seg(T, 2.4, 3))), 0]), body: R((T) => [8 * s(T) - 8 * pt(T), 0, 0]), hi_head: R((T) => [25 * s(T) - 5 * pt(T), 0, 0]),
          right_arm: R((T) => [150 * s(T) + 95 * pt(T), 0, 25 * s(T)]), left_arm: R((T) => [150 * s(T) + 60 * pt(T), 0, -25 * s(T) - 20 * pt(T)]),
          ...wings(R, (T) => -35 * s(T) - 20 * pt(T)) }; });
      // поток из сердца: руки и крылья отведены назад, грудь вперёд, сердце бьётся на каждой душе
      restage('soul_stream', ({ L1, R, S }) => { const on = (T) => en(T, 0, 0.6, L1 - 0.6, L1);
        return { body: R((T) => [10 * on(T), 0, 0]), hi_head: R((T) => [-10 * on(T), 0, 0]),
          right_arm: R((T) => [-25 * on(T), 0, 65 * on(T)]), left_arm: R((T) => [-25 * on(T), 0, -65 * on(T)]),
          ...wings(R, (T) => -40 * on(T) + 5 * Math.sin(TAU * 3 * T) * on(T)), heart: S((T) => 1 + (0.25 + 0.2 * Math.abs(Math.sin(TAU * 2.5 * T))) * on(T)) }; });
      // луч: крылья упираются в воздух и раскрываются шире с каждой стадией, хвост — якорь, сердце разгорается
      restage('soul_beam', ({ R, S }) => { const on = (T) => en(T, 0, 0.6, 4.0, 4.7), st = (T) => (T < 0.9 ? 0 : T < 1.9 ? 1 : T < 2.9 ? 2 : T < 4.0 ? 3 : 0);
        // луч бьёт из сердца: руки и крылья отведены назад, грудь вперёд, в перегрузке лича трясёт
        const ov = (T) => OVERLOAD(T) - 1;
        return { ...wings(R, (T) => -(30 + 8 * st(T)) * on(T) + (3 * st(T) + 8 * ov(T)) * Math.sin(40 * T)), tail: R((T) => [-25 * on(T), 0, 10 * ov(T) * Math.sin(35 * T)]),
          heart: S((T) => 1 + (0.3 + 0.15 * st(T) + 0.5 * ov(T)) * on(T)), right_arm: R((T) => [-30 * on(T), 0, (70 + 10 * ov(T)) * on(T)]), left_arm: R((T) => [-30 * on(T), 0, -(70 + 10 * ov(T)) * on(T)]),
          body: R((T) => [(12 + 2 * st(T)) * on(T) + 2 * ov(T) * Math.sin(50 * T), 0, 0]), hi_head: R((T) => [(15 + 10 * ov(T)) * on(T), 0, 0]), mantle: R((T) => [-(20 + 8 * st(T)) * on(T), 0, 0]) }; });
    }
  }
});
