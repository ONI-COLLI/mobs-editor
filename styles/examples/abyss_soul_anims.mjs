// Знаки: хвост висит вниз — «+X» уводит его вперёд, поэтому в полёте и рывке он с минусом (стелется назад).
// Анимации Души Бездны (abyss_soul) — моба, которого призывает Лич Бездны атакой soul_summon.
// Запуск: node tools/agent.mjs "library/Мобы/Душа Бездны.mob.json" --role animations --run styles/examples/abyss_soul_anims.mjs
//   idle   — парит: покачивается, дышит как желе, хвост вьётся, лапы плавают
//   walk   — летит: наклон вперёд, хвост стелется назад и бьётся
//   spawn  — вырывается из земли: из-под земли вверх с оборотом и «чпоком» размера (лич выпускает её из знака)
//   attack — бросок: отводит голову, лапы назад → рывок вперёд, лапы хватают, голова «кусает» → назад
//   wail   — вопль: сжимается и раздувается, дрожит (для MythicMobs: оглушение или страх рядом)
//   death  — рвётся вверх, крутится и тает (hold)
const PI = Math.PI, TAU = 2 * PI;
const round = (v) => Math.round(v * 100) / 100;
const cl = (v) => Math.max(0, Math.min(1, v)), seg = (t, a, b) => cl((t - a) / (b - a));
const sm = (p) => p * p * (3 - 2 * p), eIn = (p) => p * p, eOut = (p) => 1 - (1 - p) * (1 - p), mix = (a, b, p) => a + (b - a) * p;
const damp = (tau, f, k) => (tau <= 0 ? 0 : Math.exp(-k * tau) * Math.sin(f * tau));
const jel = (tau, k = 5, f = 18) => (tau <= 0 ? 0 : Math.exp(-k * tau) * Math.cos(f * tau));
/** кость по формуле: f(t) → { p:[x,y,z], r:[x,y,z], s:[x,y,z] } (любое можно опустить), ключи каждые 0.05 с */
const bone = (len, f) => {
  const ch = { position: [], rotation: [], scale: [] };
  for (let i = 0; i <= Math.round(len / 0.05); i++) {
    const t = Math.round(i * 0.05 * 100) / 100, v = f(t);
    ch.position.push([t, ...(v.p || [0, 0, 0]).map(round)]); ch.rotation.push([t, ...(v.r || [0, 0, 0]).map(round)]);
    ch.scale.push([t, ...(v.s || [1, 1, 1]).map((x) => round(Math.max(0.01, x)))]);
  }
  for (const k of Object.keys(ch)) if (ch[k].every((q) => q.slice(1).join() === ch[k][0].slice(1).join())) ch[k].splice(1, ch[k].length - 2);
  return ch;
};
const anims = (len, f) => {   // f(t) → { root:{...}, body:{...}, ... } — все кости одной функцией
  const names = ['root', 'body', 'head', 'arm_r', 'arm_l', 'tail1', 'tail2'];
  return Object.fromEntries(names.map((n) => [n, bone(len, (t) => f(t)[n] || {})]));
};

export default (editor) => editor.batch(() => {
  editor.addAnimation({ name: 'idle', length: 2, loop: 'loop', bones: anims(2, (t) => {
    const w = TAU / 2, b = Math.sin(w * t), j = Math.sin(2 * w * t);
    return {
      root: { p: [0, 1.2 * b, 0] },
      body: { r: [3 * Math.sin(w * t + 1), 0, 3 * Math.sin(w * t)], s: [1 - 0.03 * j, 1 + 0.05 * j, 1 - 0.03 * j] },
      head: { r: [4 * Math.sin(w * t + 2), 8 * Math.sin(w * t / 1), 0], s: [1 + 0.03 * j, 1 - 0.03 * j, 1 + 0.03 * j] },
      arm_r: { r: [10 * Math.sin(w * t), 0, 8 + 6 * Math.sin(w * t + 1)] },
      arm_l: { r: [-10 * Math.sin(w * t), 0, -8 - 6 * Math.sin(w * t + 1)] },
      tail1: { r: [-10 + 6 * Math.sin(w * t), 0, 12 * Math.sin(w * t + 0.5)] },
      tail2: { r: [-10 + 8 * Math.sin(w * t - 1), 0, 18 * Math.sin(w * t - 0.5)] },
    };
  }) });
  editor.addAnimation({ name: 'walk', length: 1, loop: 'loop', bones: anims(1, (t) => {
    const w = TAU, b = Math.sin(w * t);
    return {
      root: { p: [0, 0.8 * Math.sin(2 * w * t), 0] },
      body: { r: [-20, 0, 4 * b] },
      head: { r: [15 + 3 * Math.sin(2 * w * t), 6 * b, 0] },
      arm_r: { r: [-35 + 10 * b, 0, 15] }, arm_l: { r: [-35 - 10 * b, 0, -15] },
      tail1: { r: [-40 + 8 * Math.sin(2 * w * t), 0, 15 * b] },
      tail2: { r: [-25 + 10 * Math.sin(2 * w * t - 1), 0, 25 * Math.sin(w * t - 1)] },
    };
  }) });
  editor.addAnimation({ name: 'spawn', length: 1.2, loop: 'once', bones: anims(1.2, (t) => {
    const p = eOut(seg(t, 0, 0.6)), sc = t < 0.45 ? mix(0.01, 1.3, eOut(seg(t, 0, 0.45))) : mix(1.3, 1, sm(seg(t, 0.45, 0.8))), j = jel(t - 0.45, 6, 20);
    return {
      root: { p: [0, mix(-16, 0, p) + 3 * Math.sin(PI * p), 0], r: [0, 540 * (1 - p), 0], s: [sc * (1 + 0.2 * j), sc * (1 - 0.25 * j), sc * (1 + 0.2 * j)] },
      head: { r: [-20 * (1 - p), 0, 0] },
      arm_r: { r: [0, 0, 50 * (1 - p) + 10 * damp(t - 0.6, 20, 6)] }, arm_l: { r: [0, 0, -50 * (1 - p) - 10 * damp(t - 0.6, 20, 6)] },
      tail1: { r: [30 * (1 - p) + 10 * damp(t - 0.6, 18, 5), 0, 0] }, tail2: { r: [40 * (1 - p), 0, 15 * damp(t - 0.6, 16, 5)] },
    };
  }) });
  editor.addAnimation({ name: 'attack', length: 0.8, loop: 'once', bones: anims(0.8, (t) => {
    const wind = sm(seg(t, 0, 0.25)) * (1 - seg(t, 0.25, 0.32)), lunge = eOut(seg(t, 0.25, 0.35)) * (1 - sm(seg(t, 0.45, 0.8))), bite = Math.sin(PI * seg(t, 0.3, 0.45));
    return {
      root: { p: [0, 2 * wind - 1 * lunge, 4 * wind - 14 * lunge] },
      body: { r: [12 * wind - 30 * lunge, 0, 0], s: [1 + 0.1 * lunge, 1 - 0.08 * lunge, 1 + 0.1 * lunge] },
      head: { r: [25 * wind - 25 * bite, 0, 0], s: [1 + 0.12 * bite, 1 + 0.12 * bite, 1 + 0.12 * bite] },
      arm_r: { r: [-50 * wind + 110 * lunge, 0, 30 * wind - 20 * lunge] },
      arm_l: { r: [-50 * wind + 110 * lunge, 0, -30 * wind + 20 * lunge] },
      tail1: { r: [-10 - 40 * lunge, 0, 0] }, tail2: { r: [-10 - 30 * lunge, 0, 15 * damp(t - 0.35, 20, 6)] },
    };
  }) });
  editor.addAnimation({ name: 'wail', length: 1.4, loop: 'once', bones: anims(1.4, (t) => {
    const inh = sm(seg(t, 0, 0.35)) * (1 - seg(t, 0.35, 0.42)), cry = eOut(seg(t, 0.35, 0.45)) * (1 - sm(seg(t, 1.0, 1.4))), sh = Math.sin(60 * t) * cry;
    const sc = 1 - 0.18 * inh + 0.35 * cry;
    return {
      root: { p: [0.4 * sh, 1.5 * cry, 2 * inh] },
      body: { r: [10 * inh - 12 * cry, 0, 2 * sh], s: [sc, sc, sc] },
      head: { r: [20 * inh - 30 * cry, 0, 3 * sh], s: [1 + 0.1 * cry + 0.04 * sh, 1 + 0.1 * cry - 0.04 * sh, 1 + 0.1 * cry] },
      arm_r: { r: [30 * inh - 20 * cry, 0, -10 * inh + 70 * cry] }, arm_l: { r: [30 * inh - 20 * cry, 0, 10 * inh - 70 * cry] },
      tail1: { r: [-10 - 20 * cry, 0, 8 * sh] }, tail2: { r: [-10 - 20 * cry, 0, 14 * sh] },
    };
  }) });
  editor.addAnimation({ name: 'death', length: 1.2, loop: 'hold', bones: anims(1.2, (t) => {
    const g = seg(t, 0, 0.3), q = eOut(seg(t, 0.25, 1.2)), sh = Math.sin(50 * t) * g * (1 - q), sc = t < 0.6 ? 1 + 0.25 * eOut(seg(t, 0.25, 0.6)) : mix(1.25, 0.01, eIn(seg(t, 0.6, 1.2)));
    return {
      root: { p: [sh, 18 * q, 0], r: [-25 * q, 720 * q, 0], s: [sc, sc, sc] },
      head: { r: [-30 * q, 0, 0] },
      arm_r: { r: [-40 * q, 0, 60 * q] }, arm_l: { r: [-40 * q, 0, -60 * q] },
      tail1: { r: [20 * q, 0, 0] }, tail2: { r: [30 * q, 0, 0] },
    };
  }) });
});
