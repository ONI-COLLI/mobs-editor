// Разбойники в стиле генерала: вторичное движение деталей в существующих анимациях (ключи агента 2 не трогаются,
// добавляются только каналы новых костей). Плащ (cloak): X− — отлетает назад. Плюмаж/гребень запаздывают за головой.
// Табард качается с ногами. Нимб (halo_bone) крутится по Z. Знамя разорителя: X+ — кренится назад, полотнище — по Y.
// Запуск: node tools/agent.mjs "library/Мобы/Поборник (анимации).mob.json" --role animations --run styles/examples/warden_raiders_detail_anims.mjs
const K = (t, x, y = 0, z = 0, e = 'smooth') => [+t.toFixed(2), x, y, z, e];
const wave = (L, a, b, n = 1, axis = 0) => { const out = []; for (let i = 0; i <= 2 * n; i++) { const v = i % 2 ? b : a, k = [0, 0, 0]; k[axis] = v; out.push(K((L * i) / (2 * n), ...k)); } return out; };
// [кость][анимация] → каналы; L — длина анимации
const CLOAK = {
  idle: (L) => ({ rotation: wave(L, -2, -5) }), walk: (L) => ({ rotation: wave(L, -6, -13, 2) }), dash: (L) => ({ rotation: wave(L, -38, -46) }),
  charge: (L) => ({ rotation: [K(0, 0), K(L * 0.55, -10), K(L, -24)] }), recover: (L) => ({ rotation: [K(0, -30), K(L * 0.55, -8), K(L, 0)] }),
  attack: (L) => ({ rotation: [K(0, 0), K(0.25, -6), K(0.35, -28, 0, 0, 'linear'), K(0.6, -12), K(L, 0)] }), hurt: (L) => ({ rotation: [K(0, 0), K(0.1, -18, 0, 0, 'linear'), K(L, 0)] }),
  death: (L) => ({ rotation: [K(0, 0), K(0.4, -30), K(L, -10)] }), aim: (L) => ({ rotation: [K(0, 0), K(L, -4)] }), fire: (L) => ({ rotation: [K(0, -4), K(0.1, -14, 0, 0, 'linear'), K(L, -4)] }),
  cast: (L) => ({ rotation: [K(0, 0), K(1.0, -15), K(1.1, -40, 0, 0, 'linear'), K(2.5, -20), K(L, 0)] }),
};
const PLUME = (s) => ({
  idle: (L) => ({ rotation: wave(L, 0, 4 * s) }), walk: (L) => ({ rotation: [K(0, -4 * s, 0, 3 * s), K(L / 4, 0, 0, 0), K(L / 2, 4 * s, 0, -3 * s), K(3 * L / 4, 0), K(L, -4 * s, 0, 3 * s)] }),
  dash: (L) => ({ rotation: wave(L, -22 * s, -28 * s) }), charge: (L) => ({ rotation: [K(0, 0), K(L, -15 * s)] }), recover: (L) => ({ rotation: [K(0, -15 * s), K(L * 0.4, 8 * s), K(L, 0)] }),
  attack: (L) => ({ rotation: [K(0, 0), K(0.3, 15 * s), K(0.45, -14 * s, 0, 0, 'linear'), K(L, 0)] }), hurt: (L) => ({ rotation: [K(0, 0), K(0.1, 14 * s, 0, 0, 'linear'), K(L, 0)] }),
  death: (L) => ({ rotation: [K(0, 0), K(0.5, 25 * s), K(L, 18 * s)] }), aim: (L) => ({ rotation: [K(0, 0), K(L, 5 * s)] }), fire: (L) => ({ rotation: [K(0, 5 * s), K(0.1, -12 * s, 0, 0, 'linear'), K(L, 0)] }),
  cast: (L) => ({ rotation: [K(0, 0), K(1.1, -20 * s, 0, 0, 'linear'), K(2.2, 6 * s), K(L, 0)] }), smash: (L) => ({ rotation: wave(L, -10 * s, 10 * s) }),
});
const TABARD = {
  idle: (L) => ({ rotation: wave(L, 0, 2) }), walk: (L) => ({ rotation: wave(L, 9, -9) }), dash: (L) => ({ rotation: wave(L, -32, -38) }),
  charge: (L) => ({ rotation: [K(0, 0), K(L, -12)] }), recover: (L) => ({ rotation: [K(0, -25), K(L * 0.5, 6), K(L, 0)] }),
  attack: (L) => ({ rotation: [K(0, 0), K(0.35, 16, 0, 0, 'linear'), K(0.6, -6), K(L, 0)] }), hurt: (L) => ({ rotation: [K(0, 0), K(0.1, -12, 0, 0, 'linear'), K(L, 0)] }),
  death: (L) => ({ rotation: [K(0, 0), K(0.5, -20), K(L, -8)] }),
};
const HALO = {
  idle: (L) => ({ rotation: [K(0, 0, 0, 0, 'linear'), K(L / 2, 0, 0, 180, 'linear'), K(L, 0, 0, 360, 'linear')] }),
  walk: (L) => ({ rotation: wave(L, -6, 6, 1, 2) }),
  cast: (L) => ({ rotation: [K(0, 0, 0, 0, 'linear'), K(1.1, 0, 0, 540), K(2.5, 0, 0, 900), K(L, 0, 0, 1080)], scale: [K(0, 1, 1, 1), K(1.0, 1.2, 1.2, 1.2), K(1.1, 1.45, 1.45, 1.45, 'linear'), K(1.5, 1.1, 1.1, 1.1), K(L, 1, 1, 1)] }),
  hurt: (L) => ({ rotation: [K(0, 0), K(0.1, 0, 0, 25, 'linear'), K(L, 0)] }),
  death: (L) => ({ rotation: [K(0, 0), K(L, 0, 0, 200)], scale: [K(0, 1, 1, 1), K(0.7, 0.4, 0.4, 0.4), K(L, 0.01, 0.01, 0.01)] }),
};
const BANNER = {
  idle: (L) => ({ rotation: wave(L, 0, 2) }), walk: (L) => ({ rotation: [K(0, 2, 0, -3), K(L / 2, -2, 0, 3), K(L, 2, 0, -3)] }), dash: (L) => ({ rotation: wave(L, 12, 15) }),
  charge: (L) => ({ rotation: [K(0, 0), K(L * 0.7, 8), K(L, 10)] }), recover: (L) => ({ rotation: [K(0, 10), K(L * 0.5, -4), K(L, 0)] }),
  attack: (L) => ({ rotation: [K(0, 0), K(0.45, -12, 0, 0, 'linear'), K(0.8, 4), K(L, 0)] }), smash: (L) => ({ rotation: wave(L, -6, 4) }),
  hurt: (L) => ({ rotation: [K(0, 0), K(0.1, -8, 0, 0, 'linear'), K(L, 0)] }), death: (L) => ({ rotation: [K(0, 0), K(0.6, 40), K(L, 70)] }),
};
const CLOTH = {
  idle: (L) => ({ rotation: wave(L, 0, 12, 1, 1) }), walk: (L) => ({ rotation: wave(L, -15, 15, 1, 1) }), dash: (L) => ({ rotation: wave(L, 40, 52, 1, 1) }),
  charge: (L) => ({ rotation: [K(0, 0), K(L * 0.4, 0, -20), K(L, 0, 30)] }), recover: (L) => ({ rotation: [K(0, 0, 35), K(L * 0.5, 0, -12), K(L, 0)] }),
  attack: (L) => ({ rotation: [K(0, 0), K(0.45, 0, -30, 0, 'linear'), K(0.8, 0, 20), K(L, 0)] }), smash: (L) => ({ rotation: wave(L, -20, 20, 1, 1) }),
  hurt: (L) => ({ rotation: [K(0, 0), K(0.1, 0, 20, 0, 'linear'), K(L, 0)] }), death: (L) => ({ rotation: [K(0, 0), K(0.6, 0, -40), K(L, 0, -20)] }),
};
const SETS = {
  sculk_pillager: { cloak: CLOAK, plume: PLUME(1) },
  sculk_vindicator: { cloak: CLOAK, crest: PLUME(0.5), tabard_bone: TABARD },
  sculk_evoker: { cloak: CLOAK, halo_bone: HALO },
  sculk_ravager: { plume: PLUME(1), banner_bone: BANNER, banner_cloth: CLOTH },
};

export default (editor) => editor.batch(() => {
  const set = SETS[editor.info().name]; if (!set) throw new Error('Не разбойник: ' + editor.info().name);
  const p = editor.project(), ids = {};
  (function w(l) { (l || []).forEach((n) => { if (n.type === 'bone') { ids[n.id] = n.name; w(n.children); } }); })(p.children);
  const done = [];
  for (const a of p.animations) {
    const bones = {};
    for (const [id, ch] of Object.entries(a.bones)) bones[ids[id]] = Object.fromEntries(Object.entries(ch).map(([c, ks]) => [c, ks.map((k) => [k.t, ...k.v, ...(k.e ? [k.e] : [])])]));
    let added = 0;
    for (const [bone, table] of Object.entries(set)) {
      const fn = table[a.name]; if (!fn) continue;
      const chans = fn(a.length);
      for (const ks of Object.values(chans)) { ks.forEach((k) => { k[0] = Math.min(k[0], a.length); }); if (a.loop === 'loop') ks[ks.length - 1] = [a.length, ...ks[0].slice(1)].slice(0, ks[ks.length - 1].length); }
      if (bone === 'halo_bone' && a.name === 'idle') chans.rotation[chans.rotation.length - 1] = K(a.length, 0, 0, 360, 'linear'); // полный оборот: 360° = 0°
      bones[bone] = chans; added++;
    }
    if (added) { editor.addAnimation({ name: a.name, length: a.length, loop: a.loop, bones }); done.push(`${a.name}+${added}`); }
  }
  return done.join(', ');
});
