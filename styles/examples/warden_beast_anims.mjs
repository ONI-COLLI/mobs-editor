// Анимации «Варден-зверя». Лапы — обратная кинематика в плоскости YZ: стопы стоят на земле, пока тело двигается.
// node tools/agent.mjs "library/Мобы/Варден-зверь.mob.json" --role animations --run styles/examples/warden_beast_anims.mjs
const R = Math.PI / 180, { sin, cos, PI } = Math, r2 = (v) => Math.round(v * 100) / 100;
const lerp = (a, b, t) => a + (b - a) * t, ss = (t) => t * t * (3 - 2 * t);
/** Кривая по ключам [время, значение]: монотонный кубический сплайн — идёт сквозь промежуточные ключи не останавливаясь, замирает только в крайних точках. */
const K = (...k) => {
  const n = k.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((k[i + 1][1] - k[i][1]) / (k[i + 1][0] - k[i][0]));
  for (let i = 0; i < n; i++) { if (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0) { m.push(0); continue; } const h0 = k[i][0] - k[i - 1][0], h1 = k[i + 1][0] - k[i][0], a = 2 * h1 + h0, b = h1 + 2 * h0; m.push((a + b) / (a / d[i - 1] + b / d[i])); }
  return (t) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < n; i++) if (t <= k[i][0]) { const h = k[i][0] - k[i - 1][0], u = (t - k[i - 1][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * k[i - 1][1] + (u3 - 2 * u2 + u) * h * m[i - 1] + (3 * u2 - 2 * u3) * k[i][1] + (u3 - u2) * h * m[i]; } return k[n - 1][1]; };
};
/** Матрица поворота ZYX в градусах. */
const rot = ([x, y, z]) => { const a = cos(x * R), b = sin(x * R), c = cos(y * R), d = sin(y * R), e = cos(z * R), f = sin(z * R); return [c * e, b * d * e - a * f, a * d * e + b * f, c * f, b * d * f + a * e, a * d * f - b * e, -d, b * c, a * c]; };
const mul = (A, v) => [0, 1, 2].map((i) => A[i * 3] * v[0] + A[i * 3 + 1] * v[1] + A[i * 3 + 2] * v[2]), inv = (A, v) => [0, 1, 2].map((i) => A[i] * v[0] + A[i + 3] * v[1] + A[i + 6] * v[2]);

export default async (ed) => {
  const bones = {}; const walkB = (l, p) => l.forEach((b) => { bones[b.name] = { o: b.origin, r: b.rotation[0], full: b.rotation, p }; walkB(b.bones, b.name); }); walkB(ed.info().bones, null);
  // прямая кинематика (y, z); вклад Y/Z-поворотов не учитывается — они малы там, где стоят лапы
  const world = (st, name, pt) => { let [y, z] = pt || [bones[name].o[1], bones[name].o[2]];
    for (let n = name; n; n = bones[n].p) { const b = bones[n], a = (b.r + (st.r[n]?.[0] || 0)) * R, p = st.p[n] || [0, 0, 0], dy = y - b.o[1], dz = z - b.o[2];
      y = b.o[1] + dy * cos(a) - dz * sin(a) + p[1]; z = b.o[2] + dy * sin(a) + dz * cos(a) + p[2]; } return [y, z]; };
  const angle = (st, name) => { let s = 0; for (let n = name; n; n = bones[n].p) s += bones[n].r + (st.r[n]?.[0] || 0); return s; };
  const rest = { r: {}, p: {} };
  const LEGS = {}; for (const s of ['left', 'right']) { LEGS['r_' + s] = [`${s}_thigh`, `${s}_shin`, `${s}_hock`, `${s}_foot`]; LEGS['f_' + s] = [`${s}_arm`, `${s}_forearm`, `${s}_hand`, `${s}_claws`]; }
  const REST = {}; for (const [k, l] of Object.entries(LEGS)) REST[k] = { pos: world(rest, l[3]), mid: angle(rest, l[2]), end: angle(rest, l[3]) };
  let worst = 0, who = '', now = 0;
  // хвост не уходит под пол: если звено ниже земли, основание хвоста приподнимается
  const TR = [0, 0, 5, 4.6, 4, 3.4, 2.8, 2.4, 2, 1.4], low = (st) => Math.min(...TR.map((q, i) => (i < 2 ? 99 : world(st, 'tail_' + i)[0] - q)));
  const BASE = -1.6;                                                  // тело чуть ниже позы с арта: локти не выпрямляются до щелчка
  const floor = Math.min(0, low(rest));
  const keepUp = (st) => { for (let i = 0; i < 80 && low(st) < floor - 0.1; i++) for (const n of ['tail_0', 'tail_1', 'tail_2']) { const v = st.r[n] || [0, 0, 0]; st.r[n] = [v[0] - 0.3, v[1], v[2]]; } };
  /** Ставит лапу: pos — куда попасть началом стопы, mid — мировой наклон плюсны, end — стопы. */
  // два звена по теореме косинусов; сторона сгиба взята из позы покоя, поэтому колено не перескакивает
  const ph = (v) => Math.atan2(v[1], v[0]) / R, vec = (p, q) => [bones[q].o[1] - bones[p].o[1], bones[q].o[2] - bones[p].o[2]], turn = (v, a) => [v[0] * cos(a * R) - v[1] * sin(a * R), v[0] * sin(a * R) + v[1] * cos(a * R)], wrap = (a) => ((a + 180) % 360 + 360) % 360 - 180;
  // точка из мира в пространство кости до всех поворотов: так стопы стоят на месте при любом крене и скрутке тела
  const toLocal = (st, name, pt) => { const up = []; for (let n = name; n; n = bones[n].p) up.unshift(n); let v = pt;
    for (const n of up) { const b = bones[n], q = st.r[n] || [0, 0, 0], p = st.p[n] || [0, 0, 0]; v = inv(rot(b.full.map((x, i) => x + q[i])), v.map((x, i) => x - b.o[i] - p[i])).map((x, i) => x + b.o[i]); } return v; };
  const sum = (st, name, ax) => { let q = 0; for (let n = name; n; n = bones[n].p) q += st.r[n]?.[ax] || 0; return q; };
  const solve = (st, k, pos, mid, end) => {                           // pos — мир: [x, y, z]
    const [a, b, c, d] = LEGS[k], par = bones[a].p, A = bones[a].o, pitch = angle(st, par); for (const n of LEGS[k]) st.r[n] = [0, 0, 0];
    const T = toLocal(st, par, pos), x0 = bones[d].o[0] - A[0], X = T[0] - A[0], H = A[1] - T[1], h = Math.sqrt(Math.max(1, X * X + H * H - x0 * x0)), roll = (Math.atan2(X, H) - Math.atan2(x0, h)) / R;
    mid -= pitch; end -= pitch;
    const ang = (n) => { let q = 0; for (let m = n; m !== par; m = bones[m].p) q += bones[m].r + st.r[m][0]; return q; };
    const v = turn(vec(c, d), mid), to = [-h - v[0], T[2] - v[1] - A[2]], u = vec(a, b), w = vec(b, c), l1 = Math.hypot(...u), l2 = Math.hypot(...w), full = Math.hypot(...to);
    const g = [world(rest, a), world(rest, b), world(rest, c)], side = Math.sign(wrap(ph([g[1][0] - g[0][0], g[1][1] - g[0][1]]) - ph([g[2][0] - g[0][0], g[2][1] - g[0][1]])));
    const far = l1 + l2 - 0.15, soft = 2.2, L = Math.max(Math.abs(l1 - l2) + 0.05, full > far - soft ? far - soft * Math.exp(-(full - far + soft) / soft) : full);   // у предела нога выпрямляется мягко, без щелчка
    if (Math.abs(full - L) > worst) { worst = Math.abs(full - L); who = k + ' @' + now; }
    const al = Math.acos((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)) / R, a1 = ph(to) + side * al - ph(u);
    st.r[a] = [wrap(a1 - ang(a)), 0, roll];
    const knee = turn(u, a1), dir = to.map((q) => q * L / full); st.r[b] = [wrap(ph([dir[0] - knee[0], dir[1] - knee[1]]) - ph(w) - ang(b)), 0, 0];
    st.r[c] = [wrap(mid - ang(c)), 0, 0]; st.r[d] = [wrap(end - ang(d)), -sum(st, par, 1), -roll - sum(st, par, 2)];
  };
  // ---- инерция: части, которые никто не двигает нарочно, догоняют кость-хозяина на пружине и перелетают
  const total = (f, name, ax) => (f.root?.[ax] || 0) + sum(f.st, name, ax);
  const spring = (a, dt, hz, zeta, cyc) => { const W = hz * 2 * PI, sub = 10, h = dt / sub, N = a.length - 1, out = []; let x = a[0], v = 0;
    for (let c = cyc ? 4 : 1; c--;) for (let i = 0; i <= N; i++) { out[i] = x - a[i]; if (i < N) for (let q = 0; q < sub; q++) { const g = lerp(a[i], a[i + 1], q / sub); v += (-W * W * (x - g) - 2 * zeta * W * v) * h; x += v * h; } } return out; };
  const LOOSE = [['left_ear', 'head', [0.9, 0.5, 1], 3.2, 0.28, 34], ['right_ear', 'head', [0.9, 0.5, 1], 3.5, 0.28, 34], ['left_antler', 'head', [0.22, 0.15, 0.3], 5, 0.3, 9], ['right_antler', 'head', [0.22, 0.15, 0.3], 5.3, 0.3, 9], ['jaw', 'head', [0.35, 0, 0.12], 4, 0.4, 9],
    ['spines', 'chest', [0.35, 0, 0.35], 4.2, 0.35, 7], ['sternum', 'chest', [0.3, 0, 0.2], 3.6, 0.35, 5], ['ribs_l', 'chest', [0.12, 0.2, 0.25], 3.4, 0.4, 5], ['ribs_r', 'chest', [0.12, 0.2, 0.25], 3.7, 0.4, 5],
    ...[0, 1, 2, 3, 4, 5].map((i) => ['quill_' + i, 'tail_' + (6 + (i >> 1)), [0.5, 0.25, 0], 4 + i * 0.25, 0.25, 22])].filter(([n]) => bones[n]);
  const lim = (v, m) => m * Math.tanh(v / m);
  const inertia = (F, dt, loop) => {
    const cyc = loop === 'loop', N = F.length - 1, fade = (i) => (loop === 'once' ? ss(Math.min(1, (N - i) * dt / 0.3)) : 1), add = [];
    const at = (a, i) => { if (cyc) i = ((i % N) + N) % N; i = Math.max(0, Math.min(N, i)); const j = Math.floor(i); return lerp(a[j], a[Math.min(N, j + 1)], i - j); };
    const bob = F.map((f) => (f.st.p.body?.[1] || 0) * 2.2 + Math.max(-30, f.rootY || 0) * 0.6);
    for (const [n, host, gain, hz, zeta, max] of LOOSE) for (const ax of [0, 1, 2]) if (gain[ax]) { const o = spring(F.map((f, i) => total(f, host, ax) + (ax === 0 ? bob[i] : 0)), dt, hz, zeta, cyc); F.forEach((f, i) => add.push([f, n, ax, lim(o[i] * gain[ax], max) * fade(i)])); }
    for (const [ax, gain, late, max] of [[1, 1, 0.03, 15], [0, 0.35, 0.025, 4], [2, 0.3, 0.025, 4]]) { const a = F.map((f) => total(f, 'body', ax));   // хвост: каждое звено смотрит туда, куда корпус смотрел мгновение назад
      F.forEach((f, i) => { let prev = 0; for (let q = 0; q < 10; q++) { const g = at(a, i - (q + 1) * late / dt) - a[i], j = lim((g - prev) * gain, max); prev = g; add.push([f, 'tail_' + q, ax, j * fade(i)]); } }); }
    for (const [f, n, ax, v] of add) { const q = [...(f.st.r[n] || [0, 0, 0])]; q[ax] += v; f.st.r[n] = q; }
  };
  // запаздывание вдоль позвоночника: движение начинают бёдра или голова, остальные подхватывают
  /** fn(t) → { r, p, s, legs: { f_left: {y, z, mid, end} — смещения от покоя; null — не считать } } */
  const make = (name, length, loop, step, fn) => {
    worst = 0; const out = {}, n = Math.round(length / step), F = [];
    for (let i = 0; i <= n; i++) {
      const t = r2(i * step), f = fn(loop === 'loop' && i === n ? 0 : t), st = { r: { ...f.r }, p: { ...f.p } };
      { const b = st.p.body || [0, 0, 0]; st.p.body = [b[0], b[1] + BASE * (f.base ?? 1), b[2]]; }
      now = t; if (f.legs !== null) keepUp(st);
      if (f.legs !== null) for (const k of Object.keys(LEGS)) { const l = f.legs?.[k] || {}, q = REST[k]; const yz = l.abs || [q.pos[0] + (l.y || 0), q.pos[1] + (l.z || 0)]; solve(st, k, [bones[LEGS[k][3]].o[0] + (l.x || 0), ...yz], l.midAbs ?? q.mid + (l.mid || 0), q.end + (l.end || 0)); }
      if (f.mixK > 0) for (const l of Object.values(LEGS)) for (const b of l) { const [a, y, z] = st.r[b]; st.r[b] = [lerp(a, f.mix[b] || 0, f.mixK), y * (1 - f.mixK), z * (1 - f.mixK)]; }   // лапы в воздухе → на земле плавно
      F.push({ t, st, f, root: f.post?.r?.root, rootY: f.post?.p?.root?.[1] });
    }
    for (const l of Object.values(LEGS)) for (const b of l) for (let i = 1; i < F.length; i++) { const a = F[i - 1].st.r[b], q = F[i].st.r[b]; if (a && q) F[i].st.r[b] = q.map((v, j) => a[j] + wrap(v - a[j])); }   // углы непрерывны
    inertia(F, step, loop);
    for (const { t, st, f } of F) {
      if (f.legs !== null) keepUp(st);
      for (const c of ['r', 'p']) Object.assign(st[c], f.post?.[c]);      // общий поворот корня — уже после расчёта лап
      const br = 0.018 * (1 + sin(t * 2 * PI / (loop === 'loop' ? length : 1.2))), sc = f.s || { ribs_l: [1 + br, 1 + br * 0.6, 1], ribs_r: [1 + br, 1 + br * 0.6, 1] };   // дышит всегда
      for (const [ch, src, def] of [['rotation', st.r, 0], ['position', st.p, 0], ['scale', sc, 1]]) for (const [b, v] of Object.entries(src)) { if (!bones[b]) throw new Error('нет кости ' + b); ((out[b] ||= {})[ch] ||= { def, k: [] }).k.push([t, ...v.map(r2)]); }
    }
    const res = {};
    for (const [b, chs] of Object.entries(out)) for (const [ch, { def, k }] of Object.entries(chs)) {
      if (k.every((q) => q.slice(1).every((v) => Math.abs(v - def) < 0.02))) continue;
      if (loop === 'loop') k[k.length - 1] = [k.at(-1)[0], ...k[0].slice(1)];
      const tol = ch === 'scale' ? 0.002 : ch === 'position' ? 0.03 : 0.08, on = new Set([0, k.length - 1]);   // упрощение кривой: отклонение не больше tol
      const cut = (i0, i1) => { let m = 0, at = -1; for (let i = i0 + 1; i < i1; i++) { const u = (k[i][0] - k[i0][0]) / (k[i1][0] - k[i0][0]), d = Math.max(...[1, 2, 3].map((j) => Math.abs(k[i][j] - lerp(k[i0][j], k[i1][j], u)))); if (d > m) { m = d; at = i; } } if (m > tol) { on.add(at); cut(i0, at); cut(at, i1); } };
      if (b === 'root') k.forEach((_, i) => on.add(i)); cut(0, k.length - 1); const keep = k.filter((_, i) => on.has(i));
      (res[b] ||= {})[ch] = keep;
    }
    ed.addAnimation({ name, length, loop, bones: res }); console.log(name, 'промах стоп', r2(worst), who);
  };
  const T = [...Array(10).keys()], tail = (r, fn) => T.forEach((i) => { r['tail_' + i] = fn(i); });
  const w = (t, len, n = 1, ph = 0) => sin((t / len * n - ph) * 2 * PI);
  const frill = (r, a, sway = 0) => { for (const [s, n] of [[-1, 'left'], [1, 'right']]) { r[n + '_antler'] = [sway, 0, s * -a]; r[n + '_ear'] = [0, 0, s * -a * 1.6]; } };

  // ---------- покой: дыхание, голова ведёт ушами, хвост живёт сам: большая волна и ленивый щелчок кончиком
  make('idle', 6, 'loop', 0.1, (t) => {
    const b = w(t, 6, 2), flick = K([0, 0], [3.6, 0], [4.1, 1], [4.5, -0.7], [5, 0.25], [5.5, 0], [6, 0])(t);
    const r = { body: [0.5 * b, 0, 0], chest: [1.4 * b, 0, 0], neck: [2 * w(t, 6, 2, 0.12), 5 * w(t, 6, 1, 0.3), 0], head: [-2 * w(t, 6, 2, 0.2), 6 * w(t, 6, 1, 0.38), 3 * w(t, 6, 1, 0.1)], jaw: [-2.5 - 2 * w(t, 6, 2, 0.15), 0, 0] };
    tail(r, (i) => [(i < 4 ? 0.6 : 1.8) * w(t, 6, 2, 0.07 * i), (1.8 + i * 0.75) * w(t, 6, 1, 0.065 * i) + (i > 4 ? (i - 4) * 4.5 * flick : 0), 0]); frill(r, 2 * w(t, 6, 2, 0.25), 1.5 * w(t, 6, 2, 0.4));
    const sc = 1 + 0.022 * (b + 1); return { r, p: { body: [0, 0.4 * b - 0.2, 0] }, s: { ribs_l: [1 + (sc - 1) * 2, sc, 1], ribs_r: [1 + (sc - 1) * 2, sc, 1] } };
  });

  // ---------- шаг: на земле лапа едет ровно, в воздухе — дуга с той же скоростью на отрыве и касании, поэтому без толчков
  const zr = (REST.r_left.pos[1] + REST.r_right.pos[1]) / 2, zf = (REST.f_left.pos[1] + REST.f_right.pos[1]) / 2 + 3, fwdP = REST.r_right, backP = REST.r_left;
  const gait = (t, L, duty, half, lift, phases, toe, zShift = 0) => { const legs = {};
    for (const [k, ph] of Object.entries(phases)) {
      let u = ((t / L + ph) % 1 + 1) % 1, z, y = 0, sw = 0;
      if (u < duty) z = lerp(-half, half, u / duty);
      else { u = (u - duty) / (1 - duty); const m = 2 * half * (1 - duty) / duty * 0.8, u2 = u * u, u3 = u2 * u; z = (2 * u3 - 3 * u2 + 1) * half + (u3 - 2 * u2 + u) * m - (-2 * u3 + 3 * u2) * half + (u3 - u2) * m; sw = sin(u * PI) ** 2; y = lift * sw; }
      if (k[0] === 'r') { const zz = zr + z + zShift; legs[k] = { abs: [REST[k].pos[0] + y, zz], midAbs: lerp(fwdP.mid, backP.mid, Math.max(-0.2, Math.min(1.2, (zz - fwdP.pos[1]) / (backP.pos[1] - fwdP.pos[1])))) - toe * sw, end: -toe * 1.2 * sw }; }
      else legs[k] = { abs: [REST[k].pos[0] + y, zf + z], mid: -toe * 1.1 * sw, end: -toe * sw };
    } return legs; };

  // ---------- ходьба: мягкая, кошачья; позвоночник змеится, хвост догоняет широкой волной
  { const L = 1.6; make('walk', L, 'loop', 0.05, (t) => {
      const b = w(t, L, 2, 0.1), s = w(t, L, 1, 0.05), r = {};
      r.body = [0.5 * b, 2.2 * s, 2 * w(t, L, 1, 0.3)]; r.chest = [-0.8 * b, -3.6 * s, -3 * w(t, L, 1, 0.22)]; r.neck = [1.6 * w(t, L, 2, 0.25), -3 * w(t, L, 1, 0.1), 0]; r.head = [-1.6 * w(t, L, 2, 0.35), 4 * w(t, L, 1, 0.12), -2 * w(t, L, 1, 0.2)]; r.jaw = [-3 + 1.2 * b, 0, 0];
      tail(r, (i) => [1.1 * w(t, L, 2, 0.06 * i), (2.5 + i * 0.95) * w(t, L, 1, 0.07 * i), 0]); frill(r, 2 * w(t, L, 2, 0.3), 1.5 * w(t, L, 2, 0.4));
      return { r, legs: gait(t, L, 0.64, 6, 4.5, { r_left: 0, f_left: 0.75, r_right: 0.5, f_right: 0.25 }, 20), p: { body: [0.9 * w(t, L, 1, 0.3), 0.5 * b - 1.8, 0] } };
    }); }

  // ---------- разворот на месте: переступает мелкими шагами, тело дугой — грудь и голова уже смотрят туда, хвост огибает
  for (const [name, d] of [['turn_left', 1], ['turn_right', -1]]) { const L = 1.2; make(name, L, 'loop', 0.05, (t) => {
      const b = w(t, L, 2, 0.1), s = w(t, L, 1, 0.05), r = {};
      r.body = [0.6 * b, 2 * d + 1.2 * s, 0]; r.chest = [-0.8 * b, 8 * d - 1.4 * s, 2.5 * d + 1.2 * s]; r.neck = [1.4 * w(t, L, 2, 0.25), 12 * d, 0]; r.head = [-1.4 * w(t, L, 2, 0.35), 12 * d + 2 * s, -3 * d]; r.jaw = [-4, 0, 0];
      tail(r, (i) => [1.1 * w(t, L, 2, 0.06 * i), (i < 2 ? 2 : 6.5) * -d + (1 + i * 0.35) * w(t, L, 1, 0.07 * i), 0]); frill(r, 2 * b, 2);
      return { r, legs: gait(t, L, 0.6, 2.2, 4.5, { r_left: 0, f_left: 0.75, r_right: 0.5, f_right: 0.25 }, 16), p: { body: [0, 0.4 * b - 2, 0] } };
    }); }

  // ---------- бег: стелющийся галоп — задние толкают, спина складывается и растягивается, хвост балансирует
  { const L = 0.8; make('run', L, 'loop', 0.05, (t) => {
      const c = w(t, L, 1, 0.05), g = w(t, L, 1, 0.3), r = {};
      r.body = [3.6 * c, 0, 1.5 * g]; r.chest = [-5.5 * c, 1.5 * c, -1.5 * g]; r.neck = [-6 + 4 * w(t, L, 1, 0.2), 0, 0]; r.head = [6 - 3 * w(t, L, 1, 0.3), 0, 0]; r.jaw = [-9 + 3 * g, 0, 0];
      tail(r, (i) => [(i < 3 ? -2 : 1) + (1.2 + i * 0.35) * w(t, L, 1, 0.25 + 0.07 * i), (0.8 + i * 0.5) * w(t, L, 1, 0.08 * i), 0]); frill(r, -5 + 2 * g, 5 + 2 * c);
      return { r, legs: gait(t, L, 0.42, 7.5, 6.5, { r_left: 0, r_right: 0.1, f_left: 0.52, f_right: 0.62 }, 34), p: { body: [0, -3.2 + 1.1 * g, 0] } };
    }); }

  // ---------- прислушивается: вздрогнул и застыл с поджатой лапой; голова дёргается на звук рывками и замирает, уши раскрыты
  { const h = K([0, 0], [0.16, 1.15], [0.35, 1], [2, 1], [2.4, 0]), turnH = K([0, 0], [0.5, 0], [0.64, 1.12], [0.78, 1], [1.3, 1], [1.46, -1.12], [1.6, -1], [2, -1], [2.4, 0]), tilt = K([0, 0], [0.85, 0], [1, 1], [1.28, 1], [1.46, -0.6], [1.75, -1], [2, -1], [2.4, 0]), paw = K([0, 0], [0.3, 0], [0.6, 1], [1.9, 1], [2.15, 0], [2.4, 0]);
    make('listen', 2.4, 'once', 0.05, (t) => { const k = h(t), q = turnH(t), l = tilt(t), g = paw(t), tw = sin(t * 2 * PI * 1.1) * k, r = { body: [1.2 * k, 1.5 * q, -1.5 * g], chest: [3 * k, 3 * turnH(t - 0.06), 1.5 * g], neck: [10 * k, 9 * turnH(t - 0.02), 3 * l], head: [2 * k, 11 * q, 13 * l], jaw: [2 * k, 0, 0] };
      tail(r, (i) => [(i < 4 ? -3 : 2) * h(t - i * 0.02), (i > 6 ? 6 * sin(t * 2 * PI * 2.6 - i) : -1.8 * turnH(t - 0.1 - i * 0.02)) * k, 0]); frill(r, 16 * k + 4 * q, 4 * k + tw);
      return { r, p: { body: [1.2 * g, 0.5 * k, 0.8 * k] }, legs: { f_left: { y: 6 * g, z: 1.5 * g, mid: 34 * g, end: 46 * g + 4 * tw * g } } }; }); }

  // ---------- хвост: ленивый мах со щелчком — бёдра качнули, волна прошла до кончика
  { const c = K([0, 0], [0.45, 1], [0.82, -1.1], [1.15, 0.45], [1.5, -0.12], [2, 0]);
    make('tail_flick', 2, 'once', 0.05, (t) => { const r = { body: [0, 4 * c(t), 2.5 * c(t)], chest: [0, -5 * c(t - 0.04), -2 * c(t - 0.04)], neck: [1.5 * c(t), -5 * c(t - 0.1), 0], head: [0, -6 * c(t - 0.15), 5 * c(t - 0.12)], jaw: [-3 * Math.abs(c(t)), 0, 0] };
      tail(r, (i) => { const d = t - 0.04 - i * 0.045; return [(i < 3 ? -2.5 : 0.8) * sin(t / 2 * PI), (2.5 + i * 1.9) * c(d), 0]; }); frill(r, 4 * c(t - 0.2)); return { r, p: { body: [1.4 * c(t), -0.5 * Math.abs(c(t)), 0] } }; }); }

  // ---------- угроза: припал на передние, мнёт землю когтями, переваливается; хвост дугой, иглы дыбом, кончик гремит
  { const h = K([0, 0], [0.4, 1.08], [0.6, 1], [1.85, 1], [2.4, 0]);
    make('tail_rattle', 2.4, 'once', 0.05, (t) => { const k = h(t), z = sin(t * 2 * PI * 4.5) * k, q = sin((t - 0.3) * 2 * PI * 0.85) * k, st = (p) => Math.max(0, sin((t - 0.3) * 2 * PI * 0.85 + p)) ** 2 * k, r = { body: [-2.5 * k, 2 * q, 2 * q], chest: [-5 * k, -3 * q, 2 * q], neck: [-9 * k, 6 * q, 0], head: [11 * k, 5 * q, -5 * q], jaw: [-15 * k + 1.5 * z, 0, 0] };
      tail(r, (i) => { const d = h(t - i * 0.025); return [(i < 4 ? -13 : i < 8 ? -9 : -4) * d, (i > 5 ? (i - 4) * 2 * z : 0) + 4 * sin((t - 0.4 - i * 0.05) * 2 * PI * 0.85) * d, 0]; }); for (let i = 0; i < 6; i++) r['quill_' + i] = [(-20 + 6 * sin(t * 2 * PI * 4.5 - i)) * k, 0, 0]; frill(r, 9 * k + z);
      const L = (p) => ({ y: 2.6 * st(p), z: -2.5 * k + 1.5 * st(p), mid: 16 * st(p), end: 26 * st(p) }); return { r, p: { body: [1.6 * q, -3.4 * k, 1.5 * k] }, legs: { f_left: L(0), f_right: L(PI) } }; }); }

  // ---------- хвост сверху вниз: присел, взвёл хвост над спиной, оглянулся — подпрыгнул крупом и обрушил. Удар 0.9 с
  { const up = K([0, 0], [0.18, -0.12], [0.6, 1], [0.76, 1.1], [0.9, 0], [1.8, 0]), down = K([0, 0], [0.78, 0], [0.9, 1.1], [1.05, 0.9], [1.35, 0.55], [1.8, 0]), jolt = K([0, 0], [0.88, 0], [0.95, 1], [1.06, -0.35], [1.2, 0.12], [1.35, 0], [1.8, 0]), hop = K([0, 0], [0.66, 0], [0.8, 1], [0.9, 0], [1.8, 0]), look = K([0, 0], [0.5, 1], [0.95, 1], [1.4, 0], [1.8, 0]);
    make('tail_slam', 1.8, 'once', 0.05, (t) => { const u = up(t), d = down(t), j = jolt(t), o = hop(t), l = look(t), r = { body: [-4 * u + 5 * d - 6 * o, -4 * l, 3 * l], chest: [5 * u - 5 * d + 3 * o, 8 * l, -3 * l], neck: [-5 * u + 7 * d, 17 * l, 0], head: [3 * u + 5 * d + 5 * j, 20 * look(t - 0.04), 6 * l], jaw: [-9 * u - 20 * d, 0, 0] };
      tail(r, (i) => [(i < 4 ? -19 : -8) * up(t - (i - 2) * 0.016) + (i < 4 ? 0.5 : 1.8) * d - (i > 3 ? (i - 2) * 1.4 * jolt(t - i * 0.012) : 0), 0, 0]); for (let q = 0; q < 6; q++) r['quill_' + q] = [-18 * Math.max(u, 0) + 14 * d, 0, 0]; frill(r, 9 * d - 6 * u);
      const kick = (p) => ({ y: 4.5 * hop(t - p), z: 1.5 * hop(t - p), mid: 9 * hop(t - p), end: 20 * hop(t - p) }); return { r, p: { body: [-1.2 * l, -2.6 * u - 2.6 * d + 2 * o + 1.2 * j, -2.5 * u + 2.5 * d] }, legs: { r_left: kick(0), r_right: kick(0.02), f_left: { mid: 6 * d }, f_right: { mid: 6 * d } } }; }); }

  // ---------- укол хвостом: корпус уходит влево и припадает, хвост обвивает правый бок, складывается и выстреливает вперёд. Укол 0.85 с
  { const wrap1 = K([0, 0], [0.5, 1], [1.12, 1], [1.8, 0]), cock = K([0, 0], [0.5, 0.9], [0.72, 1.15], [0.85, -0.12], [1, 0.06], [1.2, 0], [1.8, 0]), thr = K([0, 0], [0.7, 0], [0.84, 1.15], [0.95, 0.95], [1.1, 1], [1.5, 0], [1.8, 0]);
    make('tail_stab', 1.8, 'once', 0.05, (t) => { const c = cock(t), h = thr(t), k0 = wrap1(t), r = { body: [-1.5 * c, 5 * c - 6 * h, 4 * k0], chest: [-3 * c + 2 * h, 6 * c - 10 * h, -2 * k0], neck: [-6 * c + 3 * h, -12 * c + 8 * h, 0], head: [5 * c, -9 * c + 8 * h, -6 * c], jaw: [-7 * c - 22 * h, 0, 0] };
      tail(r, (i) => { const k = wrap1(t - i * 0.018), cc = cock(t - (9 - i) * 0.006); return [(i < 2 ? -5 : 1.5) * k, (i < 5 ? 31 : i < 7 ? 8 : 0) * k + (i > 4 ? (i % 2 ? -32 : 28) * cc : 0), 0]; });
      for (let q = 0; q < 6; q++) r['quill_' + q] = [-10 * c + 18 * h, 0, 0]; frill(r, 7 * h - 5 * c);
      const sL = K([0, 0], [0.12, 0], [0.28, 1], [0.44, 0], [1.8, 0])(t), w1 = K([0, 0], [0.12, 0], [0.44, 1], [1.35, 1], [1.65, 0], [1.8, 0])(t), back = K([0, 0], [1.35, 0], [1.5, 1], [1.65, 0], [1.8, 0])(t), y = 3.5 * (sL + back);
      return { r, p: { body: [-2.6 * k0 + 1.5 * h, -3.2 * c - 1.6 * h, 2.2 * c - 4 * h] }, legs: { f_left: { x: -3.5 * w1, y, z: -2 * w1, mid: 5 * y, end: 7 * y }, r_left: { x: -1.5 * k0, mid: 5 * k0 } } }; }); }

  // ---------- вертушка. Скрутился пружиной в обратную сторону → голова рванула первой, за ней грудь и круп → передние лапы в воздухе, задние перебирают,
  // корпус лежит в вираже, хвост раскручен центробежно и отстаёт → приземлился, хвост перелетел и вернулся. Опасно 0.5–1.1 с
  { const coil = K([0, 0], [0.36, 1], [0.46, 0.95], [0.62, 0], [1.9, 0]), yaw = K([0, 0], [0.4, -26], [0.62, 60], [0.98, 305], [1.2, 372], [1.42, 358], [1.6, 360], [1.9, 360]), fly = K([0, 0], [0.42, 0], [0.56, 1], [1, 1], [1.16, 0], [1.9, 0]), land = K([0, 0], [1.1, 0], [1.2, 1], [1.4, -0.2], [1.6, 0], [1.9, 0]), low1 = K([0, 0], [0.36, 1], [0.6, 0.6], [1.05, 0.6], [1.2, 1.1], [1.6, 0], [1.9, 0]), over = K([0, 0], [1.02, 0], [1.24, 1], [1.46, -0.45], [1.66, 0.12], [1.9, 0]);
    const C = [0, 0, zr * 0.8];                                         // вертится вокруг задних лап, а не вокруг середины
    make('tail_spin', 1.9, 'once', 0.05, (t) => { const c = coil(t), f = fly(t), l = land(t), o = over(t), k = low1(t), a = yaw(t), A = rot([0, a, 0]), q = mul(A, C);
      const r = { body: [-1 * k + 5 * f - 3 * l, -7 * c + 5 * f, 9 * f - 4 * l], chest: [-4 * k + 5 * f - 5 * l, -12 * c + 11 * f - 5 * o, 5 * f], neck: [-7 * k + 4 * f, -17 * c + 18 * f - 8 * o, 0], head: [4 * k + 5 * l, -15 * c + 18 * f - 10 * o, -8 * f + 6 * c], jaw: [-6 * c - 24 * f - 8 * l, 0, 0] };
      tail(r, (i) => [(i < 3 ? -4 : 1.6) * k - (i < 4 ? 2.2 : -0.5) * f, 9 * coil(t - i * 0.02) + (6 + i * 0.9) * over(t - 0.03 - i * 0.02), 0]); for (let i = 0; i < 6; i++) r['quill_' + i] = [-22 * Math.max(c, f) + 10 * l, 0, 0]; frill(r, 10 * l - 12 * f + 4 * c);
      const air = (s, p) => { const u = fly(t - p); return { x: s * 5 * u, y: 11 * u, z: 5 * u - 1.5 * l, mid: 48 * u, end: 70 * u - 10 * l }; };       // передние поджаты и раскинуты
      const step = (s, p) => { const on = fly(t) > 0.02 ? 1 : 0, u = Math.max(0, sin((t - 0.46) * 2 * PI * 2 + p)) ** 2 * on * Math.min(1, f * 2), v = sin((t - 0.46) * 2 * PI * 2 + p - PI / 2) * f; return { x: s * 1.5 * f - 3 * v, y: 3.5 * u, z: -1.5 * v * s, mid: 9 * u, end: 18 * u }; };   // задние частят вдогонку
      return { r, p: { body: [0, -3.4 * k + 1.4 * f - 1.4 * l, 2.5 * k] }, legs: { f_left: air(-1, 0), f_right: air(1, 0.03), r_left: step(-1, 0), r_right: step(1, PI) }, post: { r: { root: [0, a, 0] }, p: { root: [C[0] - q[0], 0, C[2] - q[2]] } } }; }); }

  // ---------- его ударили, а ему всё равно: дрожь катится от носа до хвоста, как у мокрого пса
  { const h = K([0, 0], [0.1, 1], [0.45, 0.7], [0.9, 0]); make('shrug', 0.9, 'once', 0.05, (t) => { const z = (d) => sin((t - d) * 2 * PI * 3.2) * h(Math.max(0, t - d)), k = h(t), r = { body: [-1 * k, 2 * z(0.1), 5 * z(0.1)], chest: [-2 * k, -2 * z(0.05), 6 * z(0.06)], neck: [-5 * k, 5 * z(0.02), 4 * z(0.02)], head: [3 * k, 6 * z(0), 12 * z(0)], jaw: [-10 * k, 0, 4 * z(0.03)] };
    tail(r, (i) => [0, (2 + i * 1.1) * z(0.14 + i * 0.03), 0]); frill(r, 6 * k + 5 * z(0)); return { r, p: { body: [0.8 * z(0.1), -1.5 * k, 0] } }; }); }

  // ---------- уходит под землю: роет попеременно обеими лапами, плечи ходят, ныряет головой, задние толкают, хвост втягивается последним
  { const dig = K([0, 0], [0.3, 1], [1.15, 1], [1.5, 0], [3.2, 0]), tilt = K([0, 0], [0.7, 0], [0.85, 4], [1.6, -50], [3.2, -56]), y = K([0, 0], [0.9, 0], [1.15, 2], [1.8, -38], [3.2, -138]);
    make('burrow', 3.2, 'hold', 0.05, (t) => { const d = dig(t), g = t * 2 * PI * 1.8, q = sin(g) * d, r = { body: [-2 * d, 3 * q, 3 * q], chest: [-7 * d, -5 * q, 5 * q], neck: [-14 * d, 6 * sin(g - 0.5) * d, 0], head: [-8 * d + 3 * sin(2 * g) * d, 0, 8 * sin(g - 0.8) * d], jaw: [-14 * d, 0, 0] };
      tail(r, (i) => [(i < 4 ? -2.5 : 1.5) * d + (i < 4 ? -3 : 0) * K([0, 0], [1.2, 0], [1.8, 1], [3.2, 0.3])(t), (1.8 + i) * w(t, 0.87, 1, 0.07 * i) * (0.4 + 0.6 * d), 0]);
      const L = (p) => { const u = Math.max(0, sin(g + p)) ** 2 * d, v = cos(g + p) * d; return { y: 6 * u, z: 4.5 * v - 1.5 * d, mid: 26 * u, end: 44 * u }; };
      return { r, p: { body: [1.4 * q, -3 * d, -1 * d] }, legs: { f_left: L(0), f_right: L(PI), r_left: { z: 2 * d }, r_right: { z: 2 * d } }, post: { r: { root: [tilt(t), 0, 2 * q] }, p: { root: [0, y(t), 0] } } }; }); }

  // ---------- удар лапой: вес на правую, левое плечо ушло назад, пауза — и весь корпус вкладывается в косой удар. Попадание 0.6 с
  { const up = K([0, 0], [0.36, 1], [0.48, 1.06], [0.6, 0], [1.2, 0]), hit = K([0, 0], [0.48, 0], [0.6, 1.12], [0.7, 0.95], [0.85, 0.8], [1.2, 0]), wind = K([0, 0], [0.38, 1], [0.48, 1.05], [0.62, 0], [1.2, 0]);
    make('attack', 1.2, 'once', 0.05, (t) => {
      const u = up(t), h = hit(t), n = wind(t), n1 = wind(t - 0.03), h1 = hit(t - 0.04), r = { body: [4 * n - 3 * h, 6 * n - 8 * h, -5 * n + 4 * h], chest: [8 * n1 - 7 * h, 11 * n1 - 15 * h, -5 * n1 + 5 * h], neck: [5 * n - 9 * h1, -10 * n + 14 * h, 0], head: [5 * n1 + 7 * h1, -7 * n + 9 * h1, 9 * n - 8 * h1], jaw: [-8 * n - 24 * h1, 0, 0] };
      tail(r, (i) => [1.2 * n - 1.2 * h, (4 * wind(t - i * 0.025) - 6 * hit(t - 0.03 - i * 0.025)) * (0.6 + i * 0.12), 0]); for (let q = 0; q < 6; q++) r['quill_' + q] = [-10 * n + 8 * h, 0, 0]; frill(r, 9 * h1 - 6 * n, 0);
      const lift = sin(Math.min(1, Math.max(0, (t - 0.82) / 0.34)) * PI) * 4, push = K([0, 0], [0.45, 0], [0.6, 1], [0.9, 0.7], [1.2, 0])(t);
      return { r, p: { body: [2.6 * n - 1.2 * h, -3.2 * h - 2.6 * n, 3 * n - 4 * h] }, legs: { f_left: { x: -6 * n + 5 * h, y: 16 * u + lift, z: -5 * u - 9 * h, mid: 66 * u + 20 * h + 3 * lift, end: 95 * u + 5 * lift }, r_right: { y: 1.2 * push, mid: 13 * push }, r_left: { y: 1.6 * push, mid: 16 * push } } };
    }); }

  // ---------- удар хвостом: бёдра скрутились вправо, рывок бёдер влево — волна бежит к кончику, он щёлкает последним. Попадание 0.8 с
  { const wind = K([0, 0], [0.48, 1], [0.6, 1.08], [0.76, 0], [1.6, 0]), whip = K([0, 0], [0.58, 0], [0.78, 1.15], [0.92, 0.95], [1.15, 0.35], [1.6, 0]), fl = K([0, 0], [0.4, 1], [1.05, 1], [1.6, 0]), st = K([0, 0], [0.56, 0], [0.68, 1], [0.8, 0], [1.6, 0]);
    make('tail_strike', 1.6, 'once', 0.05, (t) => {
      const n = wind(t), h = whip(t), k = fl(t), r = { body: [-1.5 * k, -10 * n + 13 * h, 4 * n - 5 * h], chest: [-3 * k, 8 * n - 12 * h, -2 * n + 3 * h], neck: [3 * k, 14 * n - 19 * whip(t - 0.04), 0], head: [0, 12 * n - 16 * whip(t - 0.07), 6 * n - 7 * h], jaw: [-5 * n - 18 * h, 0, 0] };
      tail(r, (i) => { const d = t - i * 0.024; return [(i < 3 ? -3.5 : i < 6 ? 1 : 2.5) * k, (10 + i * 0.4) * wind(d) - (12 + i * 0.5) * whip(d), 0]; });
      for (let q = 0; q < 6; q++) r['quill_' + q] = [-18 * k + 8 * h, 0, 0]; frill(r, 7 * h - 4 * n);
      const y = st(t), w1 = K([0, 0], [0.56, 0], [0.8, 1], [1.2, 1], [1.5, 0], [1.6, 0])(t), y2 = K([0, 0], [1.2, 0], [1.35, 1], [1.5, 0], [1.6, 0])(t);
      return { r, p: { body: [-1.8 * n + 2.4 * h, -2.4 * k - 0.8 * h, 0] }, legs: { r_left: { x: -3 * w1, y: 3.5 * (y + y2), mid: 14 * (y + y2), end: 20 * (y + y2) } } };
    }); }

  // ---------- рёв: присел, переступил шире одной лапой, другой — и выпрямился в рёв; грудь качает воздух, голова мотает
  { const crouch = K([0, 0], [0.42, 1], [0.78, 0], [2.8, 0]), up = K([0, 0], [0.48, 0], [0.8, 1.1], [1, 1], [2.1, 1], [2.8, 0]), s1 = K([0, 0], [0.1, 0], [0.22, 1], [0.34, 0], [2.8, 0]), s2 = K([0, 0], [0.28, 0], [0.4, 1], [0.52, 0], [2.8, 0]), e1 = K([0, 0], [2.2, 0], [2.36, 1], [2.52, 0], [2.8, 0]), e2 = K([0, 0], [2.4, 0], [2.56, 1], [2.72, 0], [2.8, 0]);
    make('roar', 2.8, 'once', 0.05, (t) => {
      const c = crouch(t), u = up(t), m = K([0, 0], [0.8, 0], [1.05, 1], [2, 1], [2.4, 0], [2.8, 0])(t), sw = sin((t - 0.8) * 2 * PI * 0.9) * m, sh = sin(t * 2 * PI * 4) * m;
      const r = { body: [-2 * c + 4 * u, 1.5 * sw, 1.5 * sw], chest: [-6 * c + 8 * u + 0.8 * sh, 3 * sw, -2 * sw], neck: [-15 * c + 22 * u, 8 * sw, 0], head: [12 * c + 8 * u + 1.2 * sh, 8 * sin((t - 0.88) * 2 * PI * 0.9) * m, 7 * sw], jaw: [-36 * u + 7 * c + 3 * sh, 0, 1.5 * sh] };
      tail(r, (i) => [(i < 4 ? -2.5 : -1.5) * up(t - i * 0.02) + c, (2.2 + i * 0.7) * sin((t - 0.8 - i * 0.07) * 2 * PI * 0.9) * u, 0]); frill(r, 16 * u - 6 * c + 3 * sh); for (let q = 0; q < 6; q++) r['quill_' + q] = [(-16 + 3 * sin(t * 30 - q)) * u, 0, 0];
      const sc = 1 + 0.08 * u - 0.03 * c + 0.015 * sh, wide = (a, b) => K([0, 0], [a, 0], [a + 0.24, 1], [b, 1], [b + 0.32, 0], [2.85, 0])(t), L = (s, y, k) => ({ x: s * 3 * k, y: 3.5 * y, z: -1.5 * k, mid: 14 * y, end: 22 * y });
      return { r, p: { body: [1.2 * sw + 1.5 * (s1(t) - s2(t)), -3.6 * c - 1.6 * u + 0.3 * sh, 2 * c - 1 * u] }, s: { ribs_l: [1 + (sc - 1) * 2, sc, 1], ribs_r: [1 + (sc - 1) * 2, sc, 1] }, legs: { f_left: L(-1, s1(t) + e1(t), wide(0.1, 2.2)), f_right: L(1, s2(t) + e2(t), wide(0.28, 2.4)) } };
    }); }

  // ---------- появление: вырывается из земли мордой вверх, приземляется, отряхивается
  { const y = K([0, -84], [0.4, -62], [0.7, -58], [1.4, -8], [1.7, 3], [1.95, 0], [3.2, 0]), tilt = K([0, 48], [0.7, 46], [1.4, 24], [1.95, 0], [3.2, 0]), land = K([0, 0], [1.85, 0], [2.05, 1], [2.4, 0], [3.2, 0]), shake = K([0, 0], [2.2, 0], [2.45, 1], [2.8, 1], [3.1, 0], [3.2, 0]), air = K([0, 1], [1.4, 1], [1.95, 0], [3.2, 0]);
    make('spawn', 3.2, 'once', 0.05, (t) => {
      const a = air(t), l = land(t), q = shake(t) * sin(t * 2 * PI * 3.3);
      const r = { root: [tilt(t), 0, t < 1.4 ? 1.5 * sin(t * 40) : 0], chest: [-5 * l, 0, 2 * q], neck: [8 * a - 10 * l, 5 * q, 0], head: [6 * a - 4 * l, 7 * q, 6 * q], jaw: [-26 * a - 10 * l, 0, 0] };
      tail(r, (i) => [a * 2 + l, q * (1 + i * 0.5), 0]); frill(r, -8 * a + 8 * l + 3 * q);
      const mix = {}; for (const s of ['left', 'right']) { mix[s + '_arm'] = 38 * a; mix[s + '_forearm'] = -20 * a; mix[s + '_thigh'] = -18 * a; }
      const feet = { ...r, root: [0, 0, 0] };                            // лапы считаются от ровного корня, наклон — после
      return { r: feet, p: { body: [0, -4 * l, 0] }, mix, mixK: ss(Math.max(0, Math.min(1, (2.0 - t) / 0.7))), legs: {}, post: { r: { root: r.root }, p: { root: [0, y(t), 0] } } };
    }); }

  // ---------- смерть: предсмертный вскрик, подламываются передние, тело валится на левый бок, хвост и голова опадают
  { const st = K([0, 0], [0.35, 1], [0.8, 0], [2.8, 0]), f1 = K([0, 0], [0.5, 0], [1.05, 1], [1.9, 0.45], [2.8, 0.45]), roll = K([0, 0], [0.85, 0], [1.1, 14], [1.65, 92], [1.8, 85], [1.95, 88], [2.8, 88]), m = K([0, 0], [1.5, 0], [2.3, 1], [2.8, 1]), hit = K([0, 0], [1.6, 0], [1.75, 1], [2, 0], [2.8, 0]);
    make('death', 2.8, 'hold', 0.05, (t) => {
      const s = st(t), f = f1(t), q = roll(t), k = q / 88, l = m(t), h = hit(t);
      const r = { body: [4 * s - 7 * f, 0, 0], chest: [6 * s - 2 * f, 0, 0], neck: [14 * s - 10 * f, 7 * l - 8 * h, 0], head: [10 * s + 4 * f, 8 * l - 8 * h, 0], jaw: [-26 * s - 14 * l, 0, 0] };
      tail(r, (i) => [0, (i < 4 ? -1.2 : 0.6) * l + (3 - i * 0.2) * h, 0]); frill(r, 8 * s - 8 * l);
      const fr = (z) => ({ y: 2 * f, z: z * f, mid: 45 * f, end: 30 * f }), rr = (z) => ({ z: z * k, mid: 12 * k, end: -18 * k });
      return { r, p: { body: [0, -5 * f, 0] }, legs: { f_left: fr(-3), f_right: fr(-6), r_left: rr(3), r_right: rr(-2) }, post: { r: { root: [0, 0, q] }, p: { root: [12 * k, 11.5 * sin(Math.min(90, q) * R) + 2 * Math.max(0, sin(2 * q * R)) + 1.5 * h, 0] } } };
    }); }
  ed.selectAnimation?.('idle');
};
