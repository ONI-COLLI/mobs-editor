// Анимации «Варден-зверя». Лапы — обратная кинематика в плоскости YZ: стопы стоят на земле, пока тело двигается.
// node tools/agent.mjs "library/Мобы/Варден-зверь.mob.json" --role animations --run styles/examples/warden_beast_anims.mjs
const R = Math.PI / 180, { sin, cos, PI } = Math, r2 = (v) => Math.round(v * 100) / 100;
const lerp = (a, b, t) => a + (b - a) * t, ss = (t) => t * t * (3 - 2 * t);
/** Кривая по ключам [время, значение] с плавными переходами. */
const K = (...k) => (t) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return lerp(k[i - 1][1], k[i][1], ss((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k.at(-1)[1]; };

export default async (ed) => {
  const bones = {}; const walkB = (l, p) => l.forEach((b) => { bones[b.name] = { o: b.origin, r: b.rotation[0], p }; walkB(b.bones, b.name); }); walkB(ed.info().bones, null);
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
  const solve = (st, k, pos, mid, end) => {
    const [a, b, c, d] = LEGS[k]; for (const n of LEGS[k]) st.r[n] = [0, 0, 0];
    const hip = world(st, a), v = turn(vec(c, d), mid), to = [pos[0] - v[0] - hip[0], pos[1] - v[1] - hip[1]], u = vec(a, b), w = vec(b, c), l1 = Math.hypot(...u), l2 = Math.hypot(...w), full = Math.hypot(...to);
    const h = [world(rest, a), world(rest, b), world(rest, c)], side = Math.sign(wrap(ph([h[1][0] - h[0][0], h[1][1] - h[0][1]]) - ph([h[2][0] - h[0][0], h[2][1] - h[0][1]])));
    const L = Math.max(Math.abs(l1 - l2) + 0.05, Math.min(l1 + l2 - 0.05, full)); if (Math.abs(full - L) > worst) { worst = Math.abs(full - L); who = k + ' @' + now; }
    const al = Math.acos((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)) / R, a1 = ph(to) + side * al - ph(u);
    st.r[a] = [wrap(a1 - angle(st, a)), 0, 0];
    const knee = turn(u, a1), dir = to.map((q) => q * L / full); st.r[b] = [wrap(ph([dir[0] - knee[0], dir[1] - knee[1]]) - ph(w) - angle(st, b)), 0, 0];
    st.r[c] = [wrap(mid - angle(st, c)), 0, 0]; st.r[d] = [wrap(end - angle(st, d)), 0, 0];
  };
  /** fn(t) → { r, p, s, legs: { f_left: {y, z, mid, end} — смещения от покоя; null — не считать } } */
  const make = (name, length, loop, step, fn) => {
    worst = 0; const out = {}, n = Math.round(length / step);
    for (let i = 0; i <= n; i++) {
      const t = r2(i * step), f = fn(loop === 'loop' && i === n ? 0 : t), st = { r: { ...f.r }, p: { ...f.p } };
      { const b = st.p.body || [0, 0, 0]; st.p.body = [b[0], b[1] + BASE * (f.base ?? 1), b[2]]; }
      now = t; if (f.legs !== null) keepUp(st);
      if (f.legs !== null) for (const k of Object.keys(LEGS)) { const l = f.legs?.[k] || {}, q = REST[k]; solve(st, k, l.abs || [q.pos[0] + (l.y || 0), q.pos[1] + (l.z || 0)], l.midAbs ?? q.mid + (l.mid || 0), q.end + (l.end || 0)); }
      if (f.mixK > 0) for (const l of Object.values(LEGS)) for (const b of l) { const a = st.r[b][0]; st.r[b] = [lerp(a, f.mix[b] || 0, f.mixK), 0, 0]; }   // лапы в воздухе → на земле плавно
      for (const c of ['r', 'p']) Object.assign(st[c], f.post?.[c]);      // общий поворот корня — уже после расчёта лап
      for (const [ch, src, def] of [['rotation', st.r, 0], ['position', st.p, 0], ['scale', f.s || {}, 1]]) for (const [b, v] of Object.entries(src)) { if (!bones[b]) throw new Error('нет кости ' + b); ((out[b] ||= {})[ch] ||= { def, k: [] }).k.push([t, ...v.map(r2)]); }
    }
    const res = {};
    for (const [b, chs] of Object.entries(out)) for (const [ch, { def, k }] of Object.entries(chs)) {
      if (k.every((q) => q.slice(1).every((v) => Math.abs(v - def) < 0.02))) continue;
      if (loop === 'loop') k[k.length - 1] = [k.at(-1)[0], ...k[0].slice(1)];
      const keep = k.filter((q, i) => { if (!i || i === k.length - 1) return true; const a = k[i - 1], c = k[i + 1], u = (q[0] - a[0]) / (c[0] - a[0]); return q.slice(1).some((v, j) => Math.abs(v - lerp(a[j + 1], c[j + 1], u)) > 0.015); });   // лишние ключи на прямых убираем
      (res[b] ||= {})[ch] = keep;
    }
    ed.addAnimation({ name, length, loop, bones: res }); console.log(name, 'промах стоп', r2(worst), who);
  };
  const T = [...Array(10).keys()], tail = (r, fn) => T.forEach((i) => { r['tail_' + i] = fn(i); });
  const w = (t, len, n = 1, ph = 0) => sin((t / len * n - ph) * 2 * PI);
  const frill = (r, a, sway = 0) => { for (const [s, n] of [[-1, 'left'], [1, 'right']]) { r[n + '_antler'] = [sway, 0, s * -a]; r[n + '_ear'] = [0, 0, s * -a * 1.6]; } };

  // ---------- покой: тяжёлое дыхание, голова принюхивается, по хвосту идёт волна
  make('idle', 4, 'loop', 0.1, (t) => {
    const b = w(t, 4), r = { body: [0.6 * b, 0, 0], chest: [1.6 * b, 0, 0], neck: [2 * w(t, 4, 1, 0.12), 4 * w(t, 4, 1, 0.3), 0], head: [-2 * w(t, 4, 1, 0.2), 5 * w(t, 4, 1, 0.38), 2 * w(t, 4, 1, 0.1)], jaw: [-2.5 - 2.5 * w(t, 4, 1, 0.15), 0, 0] };
    tail(r, (i) => [(i < 5 ? 0.5 : 1.2) * w(t, 4, 1, 0.08 * i), (1 + i * 0.6) * w(t, 4, 1, 0.09 * i), 0]); frill(r, 2 * w(t, 4, 1, 0.25), 1.5 * w(t, 4, 2));
    const sc = 1 + 0.025 * (b + 1); return { r, p: { body: [0, 0.5 * b - 0.3, 0] }, s: { ribs_l: [1 + (sc - 1) * 2, sc, 1], ribs_r: [1 + (sc - 1) * 2, sc, 1] } };
  });

  // ---------- ходьба: шаг по очереди (задняя → передняя той же стороны), 65 % цикла лапа на земле
  { const L = 1.3, zr = (REST.r_left.pos[1] + REST.r_right.pos[1]) / 2, zf = (REST.f_left.pos[1] + REST.f_right.pos[1]) / 2 + 3, DUTY = 0.62, HALF = 6;
    const fwd = REST.r_right, back = REST.r_left;                       // поза с арта — это две крайние точки шага задних лап
    const foot = (t, ph, half, lift) => { let u = ((t / L + ph) % 1 + 1) % 1; if (u < DUTY) return { z: lerp(-half, half, u / DUTY), y: 0, sw: 0 }; u = (u - DUTY) / (1 - DUTY); return { z: lerp(half, -half, ss(u)), y: lift * sin(u * PI), sw: sin(u * PI) }; };
    make('walk', L, 'loop', 0.05, (t) => {
      const legs = {}, r = {};
      for (const [k, ph] of [['r_left', 0], ['f_left', 0.75], ['r_right', 0.5], ['f_right', 0.25]]) {
        if (k[0] === 'r') { const f = foot(t, ph, HALF, 5.5), z = zr + f.z; legs[k] = { abs: [REST[k].pos[0] + f.y, z], midAbs: lerp(fwd.mid, back.mid, (z - fwd.pos[1]) / (back.pos[1] - fwd.pos[1])) - 22 * f.sw, end: -28 * f.sw }; }
        else { const f = foot(t, ph, HALF, 5); legs[k] = { abs: [REST[k].pos[0] + f.y, zf + f.z], mid: -26 * f.sw, end: -24 * f.sw }; }
      }
      const b = w(t, L, 2, 0.1), s = w(t, L, 1, 0.05);
      r.body = [0.8 * b, 1.2 * s, 0]; r.chest = [-1.2 * b, -1.6 * s, 2 * w(t, L, 1, 0.2)]; r.neck = [2.5 * w(t, L, 2, 0.25), -2 * s, 0]; r.head = [-2.5 * w(t, L, 2, 0.35), 3 * s, -2 * w(t, L, 1, 0.2)]; r.jaw = [-3 + 2 * b, 0, 0];
      tail(r, (i) => [0.7 * w(t, L, 2, 0.1 * i), (2 + i * 0.7) * w(t, L, 1, 0.08 * i), 0]); frill(r, 2.5 * w(t, L, 2, 0.3), 2 * w(t, L, 2, 0.4));
      return { r, legs, p: { body: [0, 0.6 * b - 2.2, 0] } };
    }); }

  // ---------- удар лапой: отшатнулся, занёс левую, рубанул вперёд. Попадание 0.6 с
  { const up = K([0, 0], [0.4, 1], [0.5, 1], [0.6, 0], [1.2, 0]), hit = K([0, 0], [0.48, 0], [0.6, 1], [0.8, 1], [1.2, 0]), wind = K([0, 0], [0.4, 1], [0.6, 0], [1.2, 0]);
    make('attack', 1.2, 'once', 0.05, (t) => {
      const u = up(t), h = hit(t), n = wind(t), r = { body: [2 * n - 1.5 * h, 0, 0], chest: [9 * n - 5 * h, 5 * n - 8 * h, 0], neck: [6 * n - 8 * h, -6 * n + 8 * h, 0], head: [4 * n + 4 * h, 0, 5 * n - 5 * h], jaw: [-16 * h - 5 * n, 0, 0] };
      tail(r, (i) => [0.8 * n - 0.6 * h, (3 * n - 5 * h) * (0.5 + i * 0.1), 0]); frill(r, 6 * h - 3 * n, 0);
      const lift = sin(Math.min(1, Math.max(0, (t - 0.85) / 0.35)) * PI) * 3;
      return { r, p: { body: [0, -2.5 * h - 2.8 * n, 1.5 * n - 3.5 * h] }, legs: { f_left: { y: 15 * u + lift, z: -7 * u - 6 * h, mid: 70 * u + 22 * h, end: 95 * u } } };
    }); }

  // ---------- удар хвостом: закрутка вправо, хлёст влево, иглы встают дыбом. Попадание 0.8 с
  { const wind = K([0, 0], [0.5, 1], [0.6, 1], [0.8, 0], [1.6, 0]), whip = K([0, 0], [0.58, 0], [0.85, 1], [1, 1], [1.6, 0]), fl = K([0, 0], [0.5, 1], [1.1, 1], [1.6, 0]);
    make('tail_strike', 1.6, 'once', 0.05, (t) => {
      const r = { chest: [-2 * fl(t), 2.5 * wind(t) - 3.5 * whip(t), 0], neck: [2 * fl(t), 11 * wind(t) - 16 * whip(t), 0], head: [0, 8 * wind(t) - 12 * whip(t), 0], jaw: [-12 * whip(t), 0, 0] };
      // каждое следующее звено запаздывает — хвост бьёт как кнут
      tail(r, (i) => { const d = t - i * 0.022; return [(i < 3 ? -3.5 : i < 6 ? 1 : 2.5) * fl(t), 11 * wind(d) - 13 * whip(d), 0]; });
      for (let q = 0; q < 6; q++) r['quill_' + q] = [-16 * fl(t), 0, 0]; frill(r, 4 * whip(t));
      return { r, p: { body: [0, -1.5 * fl(t), 0] } };
    }); }

  // ---------- рёв: присел, вскинул грудь и голову, пасть настежь, дрожь
  { const crouch = K([0, 0], [0.45, 1], [0.8, 0], [2.8, 0]), up = K([0, 0], [0.45, 0], [0.85, 1], [2.1, 1], [2.8, 0]);
    make('roar', 2.8, 'once', 0.05, (t) => {
      const c = crouch(t), u = up(t), sh = t > 0.85 && t < 2.2 ? sin(t * 2 * PI * 6.67) * u : 0;
      const r = { body: [-1 * c + 3 * u, 0, 0], chest: [-4 * c + 7 * u, 0.6 * sh, 0], neck: [-14 * c + 22 * u, 0.8 * sh, 0], head: [10 * c + 8 * u, 1.5 * sh, 1.5 * sh], jaw: [-34 * u + 6 * c + 2 * sh, 0, 0] };
      tail(r, (i) => [(i < 4 ? -2 : -1.5) * u + c, (1.5 + i * 0.4) * sin(t * 5 - i * 0.6) * u, 0]); frill(r, 14 * u - 5 * c + 2 * sh); for (let q = 0; q < 6; q++) r['quill_' + q] = [-14 * u, 0, 0];
      const sc = 1 + 0.07 * u - 0.03 * c; return { r, p: { body: [0, -3 * c - 1.8 * u, 1.5 * c - 0.5 * u] }, s: { ribs_l: [1 + (sc - 1) * 2, sc, 1], ribs_r: [1 + (sc - 1) * 2, sc, 1] } };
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
