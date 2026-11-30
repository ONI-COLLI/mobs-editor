// Скалк-скелет-генерал: убирает анимации стрелка, унаследованные от скелета (aim, charge, fire, recover, attack),
// и держит знамя как посох: в idle, walk, hurt, jump кисть поворачивает banner_bone против наклона руки и тела,
// поэтому древко остаётся вертикальным, пока рука качается.
// Запуск: node tools/agent.mjs "library/Мобы/Скелет-генерал.mob.json" --role animations --run styles/examples/warden_skeleton_general_staff.mjs
const DROP = ['aim', 'charge', 'fire', 'recover', 'attack'];
const KEEP_UPRIGHT = ['idle', 'walk', 'hurt', 'jump'];

// значение канала в момент t (linear / smooth / step — как в редакторе, достаточно точно для компенсации)
function sample(keys, t) {
  if (!keys || !keys.length) return [0, 0, 0];
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b.t + 1e-6) {
      let k = (t - a.t) / (b.t - a.t || 1);
      if (b.e === 'step') k = k < 1 ? 0 : 1; else if (b.e === 'smooth') k = k * k * (3 - 2 * k);
      return a.v.map((x, j) => x + (b.v[j] - x) * k);
    }
  }
  return keys[keys.length - 1].v;
}

// точная компенсация: banner = (body·arm)⁻¹, повороты в порядке ZYX (M = Rz·Ry·Rx), углы в градусах
const D = Math.PI / 180;
function mat([x, y, z]) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(x * D), Math.sin(x * D), Math.cos(y * D), Math.sin(y * D), Math.cos(z * D), Math.sin(z * D)];
  return [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], [-sy, cy * sx, cy * cx]];
}
const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const tr = (A) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[j][i]));
function euler(M) {
  const y = Math.asin(Math.max(-1, Math.min(1, -M[2][0])));
  return [Math.atan2(M[2][1], M[2][2]) / D, y / D, Math.atan2(M[1][0], M[0][0]) / D];
}
const upright = (b, r) => euler(tr(mul(mat(b), mat(r))));

export default (editor) => editor.batch(() => {
  const names = editor.listAnimations().map((a) => a.name);
  for (const n of DROP) if (names.includes(n)) editor.removeAnimation(n);
  const p = editor.project(), ids = {};
  const walk = (l) => (l || []).forEach((n) => { if (n.type === 'bone') { ids[n.name] = n.id; walk(n.children); } });
  walk(p.children);
  for (const a of p.animations) {
    if (!KEEP_UPRIGHT.includes(a.name)) continue;
    const arm = (a.bones[ids.right_arm] || {}).rotation, body = (a.bones[ids.body] || {}).rotation;
    const keys = [];
    for (let t = 0; t <= a.length + 1e-6; t += 0.05) {
      const tt = Math.min(+t.toFixed(2), a.length), r = sample(arm, tt), b = sample(body, tt);
      keys.push([tt, ...upright(b, r), 'smooth']);
    }
    if (keys[keys.length - 1][0] < a.length) { const r = sample(arm, a.length), b = sample(body, a.length); keys.push([a.length, ...upright(b, r), 'smooth']); }
    keys[0][4] = 'linear';
    const bones = {};
    for (const [id, ch] of Object.entries(a.bones)) { const name = Object.keys(ids).find((k) => ids[k] === id); bones[name] = Object.fromEntries(Object.entries(ch).map(([c, ks]) => [c, ks.map((k) => [k.t, ...k.v, ...(k.e ? [k.e] : [])])])); }
    bones.banner_bone = { ...(bones.banner_bone || {}), rotation: keys.map((k) => k.map((x) => (typeof x === 'number' ? +x.toFixed(2) : x))) };
    editor.addAnimation({ name: a.name, length: a.length, loop: a.loop, bones });
  }
  return editor.listAnimations().map((a) => a.name);
});
