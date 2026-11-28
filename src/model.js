// Геометрия моделей: кубы, box-UV, определения игрока и стандартных мобов.
// Система координат как в Blockbench: Y вверх, модель смотрит на север (-Z), правая рука на +X.
import { uid, rgbToHsl, hslToRgb, parseHex, clamp } from './util.js';

export const FACES = ['north', 'south', 'east', 'west', 'up', 'down'];
const uvDim = (v) => (v <= 0 ? 0 : Math.max(1, Math.ceil(v - 1e-6)));

/** Раскладка box-UV (как в Minecraft/Blockbench). Возвращает {face:[u1,v1,u2,v2]}. */
export function boxUVFaces(u, v, size, mirror) {
  const [w, hh, d] = size.map(uvDim);
  const f = {
    east: [u, v + d, u + d, v + d + hh],
    north: [u + d, v + d, u + d + w, v + d + hh],
    west: [u + d + w, v + d, u + d + w + d, v + d + hh],
    south: [u + d + w + d, v + d, u + 2 * d + 2 * w, v + d + hh],
    up: [u + d + w, v + d, u + d, v],
    down: [u + d + 2 * w, v, u + d + w, v + d],
  };
  if (mirror) {
    [f.east, f.west] = [f.west, f.east];
    for (const k of FACES) { const a = f[k]; [a[0], a[2]] = [a[2], a[0]]; }
  }
  return f;
}
export function boxUVSize(size) {
  const [w, hh, d] = size.map(uvDim);
  return [2 * (w + d), d + hh];
}
export const faceRect = (uv) => ({ x: Math.min(uv[0], uv[2]), y: Math.min(uv[1], uv[3]), w: Math.abs(uv[2] - uv[0]), h: Math.abs(uv[3] - uv[1]) });

export const FACE_SHADE = { up: 1, north: 0.88, south: 0.88, east: 0.76, west: 0.76, down: 0.64 };
/** Грани куба в координатах относительно его пивота: [{face, pts:[TL,TR,BR,BL], uv:[u1,v1,u2,v2]}] (углы — если смотреть снаружи). */
export function cubeQuads(c) {
  const o = c.origin, i = c.inflate || 0;
  const x1 = c.from[0] - i - o[0], x2 = c.from[0] + c.size[0] + i - o[0];
  const y1 = c.from[1] - i - o[1], y2 = c.from[1] + c.size[1] + i - o[1];
  const z1 = c.from[2] - i - o[2], z2 = c.from[2] + c.size[2] + i - o[2];
  const dx = x2 - x1 > 1e-6, dy = y2 - y1 > 1e-6, dz = z2 - z1 > 1e-6;
  const P = {
    north: dx && dy && [[x2, y2, z1], [x1, y2, z1], [x1, y1, z1], [x2, y1, z1]],
    south: dx && dy && [[x1, y2, z2], [x2, y2, z2], [x2, y1, z2], [x1, y1, z2]],
    east: dz && dy && [[x2, y2, z2], [x2, y2, z1], [x2, y1, z1], [x2, y1, z2]],
    west: dz && dy && [[x1, y2, z1], [x1, y2, z2], [x1, y1, z2], [x1, y1, z1]],
    up: dx && dz && [[x1, y2, z1], [x2, y2, z1], [x2, y2, z2], [x1, y2, z2]],
    down: dx && dz && [[x1, y1, z2], [x2, y1, z2], [x2, y1, z1], [x1, y1, z1]],
  };
  const out = [];
  for (const f of FACES) { const t = c.faces[f]; if (P[f] && t[0] !== t[2] && t[1] !== t[3]) out.push({ face: f, pts: P[f], uv: t }); }
  out.min = [x1, y1, z1];
  return out;
}

export function makeCube(o = {}) {
  const c = {
    id: uid(), type: 'cube', name: 'cube', from: [0, 0, 0], size: [1, 1, 1], origin: [0, 0, 0], rotation: [0, 0, 0],
    inflate: 0, uv: [0, 0], mirror: false, visible: true, ...o,
  };
  if (!c.faces) c.faces = boxUVFaces(c.uv[0], c.uv[1], uvSize(c), c.mirror);
  return c;
}
export function makeBone(o = {}) {
  return { id: uid(), type: 'bone', name: 'bone', origin: [0, 0, 0], rotation: [0, 0, 0], visible: true, children: [], ...o };
}
/** Размер развёртки в пикселях: c.uvScale — пикселей текстуры на единицу модели (по умолчанию 1, как в Minecraft). Для мелких кубов с дробными размерами — 2 и больше. */
export const uvSize = (c) => (c.uvScale > 0 && c.uvScale !== 1 ? c.size.map((v) => v * c.uvScale) : c.size);
export const refreshFaces = (c) => { c.faces = boxUVFaces(c.uv[0], c.uv[1], uvSize(c), c.mirror); };

/* ---------- описание моделей в координатах Minecraft (ModelPart) ---------- */
// part: {n, p:[pivot], r:[rot deg], c:[{t:[u,v], b:[x,y,z,w,h,d], m, i, col, det, layer, n}]}
function fromMC(parts) {
  return parts.map((pt) => {
    const [px, py, pz] = pt.p, r = pt.r || [0, 0, 0];
    const origin = [-px, 24 - py, pz];
    const bone = makeBone({ name: pt.n, origin, rotation: [-r[0], -r[1], r[2]] });
    pt.c.forEach((cd, i) => {
      const [x, y, z, w, hh, d] = cd.b;
      const cube = makeCube({
        name: cd.n || (pt.c.length > 1 && i ? `${pt.n}_${i + 1}` : pt.n),
        from: [-(px + x + w), 24 - (py + y + hh), pz + z], size: [w, hh, d], origin: [...origin],
        uv: cd.t, mirror: !!cd.m, inflate: cd.i || 0,
      });
      if (cd.layer) cube.layer = cd.layer;
      cube._col = cd.col || pt.col; cube._det = cd.det;
      bone.children.push(cube);
    });
    return bone;
  });
}

const HUMAN = (armW, o = {}) => {
  const legacy = o.legacy; // текстура 64x32: левые конечности зеркалят правые
  const aw = armW, lw = o.limb || 4, ld = o.limb || 4;
  const ax = o.limb ? -1 : (armW === 3 ? -2 : -3);
  return [
    { n: 'head', p: [0, 0, 0], c: [{ t: [0, 0], b: [-4, -8, -4, 8, 8, 8], col: o.head, det: o.face }] },
    { n: 'body', p: [0, 0, 0], c: [{ t: [16, 16], b: [-4, 0, -2, 8, 12, 4], col: o.body }] },
    { n: 'right_arm', p: [-5, 2, 0], c: [{ t: [40, 16], b: [o.limb ? -1 : ax, -2, -ld / 2, o.limb || aw, 12, ld], col: o.arm, det: o.armDet }] },
    { n: 'left_arm', p: [5, 2, 0], c: [{ t: legacy ? [40, 16] : [32, 48], m: legacy, b: [-1, -2, -ld / 2, o.limb || aw, 12, ld], col: o.arm, det: o.armDet }] },
    { n: 'right_leg', p: [-2, 12, 0], c: [{ t: [0, 16], b: [-lw / 2, 0, -ld / 2, lw, 12, ld], col: o.leg, det: o.legDet }] },
    { n: 'left_leg', p: [2, 12, 0], c: [{ t: legacy ? [0, 16] : [16, 48], m: legacy, b: [-lw / 2, 0, -ld / 2, lw, 12, ld], col: o.leg, det: o.legDet }] },
  ];
};

const EYES = (y, white = '#f4f4f4', pupil = '#1c1c1c') => [['north', 1, y, 2, 1, white], ['north', 5, y, 2, 1, white], ['north', 2, y, 1, 1, pupil], ['north', 5, y, 1, 1, pupil]];

/** Модель игрока (classic — руки 4px, slim — 3px) с двумя слоями. */
export function playerModel(slim = false) {
  const aw = slim ? 3 : 4;
  const skin = '#e8b088', shirt = '#2e86de', pants = '#34407a', hair = '#57331d', shoe = '#3a3a3a';
  const base = HUMAN(aw, {
    head: skin, body: shirt, arm: skin, leg: pants,
    face: [['up', 0, 0, 8, 8, hair], ['*', 0, 0, 8, 2, hair], ['south', 0, 0, 8, 6, hair], ['east', 0, 0, 4, 5, hair], ['west', 4, 0, 4, 5, hair], ...EYES(4), ['north', 3, 6, 2, 1, '#a56b46']],
    armDet: [['*', 0, 0, aw, 4, shirt], ['up', 0, 0, aw, 4, shirt]],
    legDet: [['*', 0, 10, 4, 2, shoe], ['down', 0, 0, 4, 4, shoe]],
  });
  const over = { head: [32, 0, 0.5], body: [16, 32, 0.25], right_arm: [40, 32, 0.25], left_arm: [48, 48, 0.25], right_leg: [0, 32, 0.25], left_leg: [0, 48, 0.25] };
  for (const pt of base) {
    const [u, v, inf] = over[pt.n];
    pt.c.push({ n: pt.n + '_overlay', t: [u, v], b: pt.c[0].b, i: inf, layer: 'overlay', col: null });
  }
  return fromMC(base);
}

/** Пиглин (PiglinModel): тело игрока 64×64 с одеждой-оверлеем, голова 10×8×8 с пятачком и клыками, уши повёрнуты на 30°. Шапки нет. */
const PIGLIN = (skin, cloth) => {
  const base = HUMAN(4, { head: skin, body: cloth, arm: skin, leg: cloth });
  base[0].c = [
    { n: 'head', t: [0, 0], b: [-5, -8, -4, 10, 8, 8], col: skin, det: [['north', 2, 3, 2, 1, '#1c1c1c'], ['north', 6, 3, 2, 1, '#1c1c1c']] },
    { n: 'snout', t: [31, 1], b: [-2, -4, -5, 4, 4, 1], col: '#f0b49a' },
    { n: 'left_tusk', t: [2, 4], b: [2, -2, -5, 1, 2, 1], col: '#f2ecd8' },
    { n: 'right_tusk', t: [2, 0], b: [-3, -2, -5, 1, 2, 1], col: '#f2ecd8' },
  ];
  const over = { body: [16, 32], right_arm: [40, 32], left_arm: [48, 48], right_leg: [0, 32], left_leg: [0, 48] };
  for (const pt of base) if (over[pt.n]) pt.c.push({ n: pt.n + '_overlay', t: over[pt.n], b: pt.c[0].b, i: 0.25, layer: 'overlay', col: null });
  base.push({ n: 'left_ear', p: [4.5, -6, 0], r: [0, 0, -30], c: [{ t: [51, 6], b: [0, 0, -2, 1, 5, 4], col: skin }] });
  base.push({ n: 'right_ear', p: [-4.5, -6, 0], r: [0, 0, 30], c: [{ t: [39, 6], b: [-1, 0, -2, 1, 5, 4], col: skin }] });
  return base;
};

const QUAD = (t, b, pos, col, det) => ['right_hind_leg', 'left_hind_leg', 'right_front_leg', 'left_front_leg'].map((n, i) => ({ n, p: pos[i], c: [{ t, b, col, det }] }));

const SPIDER_LEGS = () => {
  const out = [], zs = [2, 1, 0, -1], yr = [45, 22.5, -22.5, -45];
  zs.forEach((z, i) => {
    out.push({ n: `right_leg_${i + 1}`, p: [-4, 15, z], r: [0, yr[i], -45], c: [{ t: [18, 0], b: [-15, -1, -1, 16, 2, 2], col: '#2b2422' }] });
    out.push({ n: `left_leg_${i + 1}`, p: [4, 15, z], r: [0, -yr[i], 45], c: [{ t: [18, 0], m: true, b: [-1, -1, -1, 16, 2, 2], col: '#2b2422' }] });
  });
  return out;
};

/** Стандартные мобы. Геометрия и раскладка текстур совпадают с ванильными, поэтому сюда можно импортировать ванильную текстуру. */
export const MOBS = [
  {
    id: 'zombie', name: 'Зомби', type: 'ZOMBIE', tex: [64, 64], color: '#4c8754',
    parts: () => HUMAN(4, { head: '#4c8754', body: '#2aa3a3', arm: '#4c8754', leg: '#3b3f9a', face: EYES(4, '#1c1c1c', '#1c1c1c'), armDet: [['*', 0, 0, 4, 4, '#2aa3a3'], ['up', 0, 0, 4, 4, '#2aa3a3']] }),
  },
  {
    id: 'skeleton', name: 'Скелет', type: 'SKELETON', tex: [64, 32], color: '#c9c9c9',
    parts: () => HUMAN(2, { legacy: true, limb: 2, head: '#c9c9c9', body: '#b5b5b5', arm: '#c9c9c9', leg: '#c9c9c9', face: [['north', 1, 3, 2, 2, '#333333'], ['north', 5, 3, 2, 2, '#333333'], ['north', 3, 5, 2, 1, '#555555'], ['north', 1, 6, 6, 1, '#777777']] }),
  },
  {
    // VexModel (1.19.4+): корень смещён на (0,-2.5,0); крыло — плоскость 0×5×8, в покое повёрнута (Y ±63°, X 27°, Z ∓27° — как в setupAnim).
    id: 'vex', name: 'Вредина', type: 'VEX', tex: [32, 32], color: '#8fa3bf',
    parts: () => [
      { n: 'head', p: [0, 17.5, 0], c: [{ t: [0, 0], b: [-2.5, -5, -2.5, 5, 5, 5], col: '#8fa3bf' }] },
      { n: 'body', p: [0, 17.5, 0], c: [{ t: [0, 10], b: [-1.5, 0, -1, 3, 4, 2], col: '#8fa3bf' }, { n: 'body_lower', t: [0, 16], b: [-1.5, 1, -1, 3, 5, 2], i: -0.2, col: '#7d90ab' }] },
      { n: 'right_arm', p: [-1.75, 17.75, 0], c: [{ t: [23, 0], b: [-1.25, -0.5, -1, 2, 4, 2], i: -0.1, col: '#8fa3bf' }] },
      { n: 'left_arm', p: [1.75, 17.75, 0], c: [{ t: [23, 6], b: [-0.75, -0.5, -1, 2, 4, 2], i: -0.1, col: '#8fa3bf' }] },
      { n: 'right_wing', p: [-0.5, 18.5, 1], r: [27, -63, 27], c: [{ t: [16, 14], b: [0, 0, 0, 0, 5, 8], col: '#dfe8f5' }] },
      { n: 'left_wing', p: [0.5, 18.5, 1], r: [27, 63, -27], c: [{ t: [16, 14], m: true, b: [0, 0, 0, 0, 5, 8], col: '#dfe8f5' }] },
    ],
  },
  {
    // RavagerModel: шея (0,-7,5.5) → голова (+0,16,-17) → рога (+∓10,-14,-8, поворот 63° по X) и пасть (+0,-2,2); тело повёрнуто на 90° по X.
    id: 'ravager', name: 'Разоритель', type: 'RAVAGER', tex: [128, 128], color: '#5b5656',
    parts: () => [
      { n: 'neck', p: [0, -7, 5.5], c: [{ t: [68, 73], b: [-5, -1, -18, 10, 10, 18], col: '#5b5656' }] },
      { n: 'head', p: [0, 9, -11.5], c: [{ t: [0, 0], b: [-8, -20, -14, 16, 20, 16], col: '#5b5656' }, { n: 'nose', t: [0, 0], b: [-2, -6, -18, 4, 8, 4], col: '#3c3c3c' }] },
      { n: 'right_horn', p: [-10, -5, -19.5], r: [63, 0, 0], c: [{ t: [74, 55], b: [0, -14, -2, 2, 14, 4], col: '#4a4a4a' }] },
      { n: 'left_horn', p: [8, -5, -19.5], r: [63, 0, 0], c: [{ t: [74, 55], m: true, b: [0, -14, -2, 2, 14, 4], col: '#4a4a4a' }] },
      { n: 'mouth', p: [0, 7, -9.5], c: [{ t: [0, 36], b: [-8, 0, -16, 16, 3, 16], col: '#4a4a4a' }] },
      { n: 'body', p: [0, 1, 2], r: [90, 0, 0], c: [{ t: [0, 55], b: [-7, -10, -7, 14, 16, 20], col: '#5b5656' }, { n: 'body_lower', t: [0, 91], b: [-6, 6, -7, 12, 13, 18], col: '#5b5656' }] },
      { n: 'right_hind_leg', p: [-8, -13, 18], c: [{ t: [96, 0], b: [-4, 0, -4, 8, 37, 8], col: '#5b5656' }] },
      { n: 'left_hind_leg', p: [8, -13, 18], c: [{ t: [96, 0], m: true, b: [-4, 0, -4, 8, 37, 8], col: '#5b5656' }] },
      { n: 'right_front_leg', p: [-8, -13, -5], c: [{ t: [64, 0], b: [-4, 0, -4, 8, 37, 8], col: '#5b5656' }] },
      { n: 'left_front_leg', p: [8, -13, -5], c: [{ t: [64, 0], m: true, b: [-4, 0, -4, 8, 37, 8], col: '#5b5656' }] },
    ],
  },
  { id: 'piglin', name: 'Пиглин', type: 'PIGLIN', tex: [64, 64], color: '#e3a07f', parts: () => PIGLIN('#e3a07f', '#7a5a2e') },
  { id: 'piglin_brute', name: 'Пиглин-громила', type: 'PIGLIN_BRUTE', tex: [64, 64], color: '#c98f6a', parts: () => PIGLIN('#c98f6a', '#3d3d3d') },
  {
    id: 'creeper', name: 'Крипер', type: 'CREEPER', tex: [64, 32], color: '#4fb34a',
    parts: () => [
      { n: 'head', p: [0, 6, 0], c: [{ t: [0, 0], b: [-4, -8, -4, 8, 8, 8], col: '#4fb34a', det: [['north', 1, 2, 2, 2, '#111111'], ['north', 5, 2, 2, 2, '#111111'], ['north', 3, 4, 2, 3, '#111111'], ['north', 2, 5, 1, 3, '#111111'], ['north', 5, 5, 1, 3, '#111111']] }] },
      { n: 'body', p: [0, 6, 0], c: [{ t: [16, 16], b: [-4, 0, -2, 8, 12, 4], col: '#4fb34a' }] },
      ...QUAD([0, 16], [-2, 0, -2, 4, 6, 4], [[-2, 18, 4], [2, 18, 4], [-2, 18, -4], [2, 18, -4]], '#3f9a3c', [['*', 0, 4, 4, 2, '#222222']]),
    ],
  },
  {
    id: 'pig', name: 'Свинья', type: 'PIG', tex: [64, 32], color: '#f0a5a2',
    parts: () => [
      { n: 'head', p: [0, 12, -6], c: [
        { t: [0, 0], b: [-4, -4, -8, 8, 8, 8], col: '#f0a5a2', det: [['north', 0, 3, 1, 1, '#ffffff'], ['north', 1, 3, 1, 1, '#1c1c1c'], ['north', 7, 3, 1, 1, '#ffffff'], ['north', 6, 3, 1, 1, '#1c1c1c']] },
        { n: 'snout', t: [16, 16], b: [-2, 0, -9, 4, 3, 1], col: '#e58f8c', det: [['north', 0, 1, 1, 1, '#8a4a48'], ['north', 3, 1, 1, 1, '#8a4a48']] }] },
      { n: 'body', p: [0, 11, 2], r: [90, 0, 0], c: [{ t: [28, 8], b: [-5, -10, -7, 10, 16, 8], col: '#f0a5a2' }] },
      ...QUAD([0, 16], [-2, 0, -2, 4, 6, 4], [[-3, 18, 7], [3, 18, 7], [-3, 18, -5], [3, 18, -5]], '#eb9a97', [['*', 0, 5, 4, 1, '#c9817e']]),
    ],
  },
  {
    id: 'cow', name: 'Корова', type: 'COW', tex: [64, 32], color: '#4a3626',
    parts: () => [
      { n: 'head', p: [0, 4, -8], c: [
        { t: [0, 0], b: [-4, -4, -6, 8, 8, 6], col: '#4a3626', det: [['north', 2, 0, 4, 3, '#e8e8e8'], ['north', 0, 2, 1, 1, '#ffffff'], ['north', 1, 2, 1, 1, '#1c1c1c'], ['north', 7, 2, 1, 1, '#ffffff'], ['north', 6, 2, 1, 1, '#1c1c1c'], ['north', 1, 5, 6, 3, '#d9d2c9'], ['north', 2, 6, 1, 1, '#333333'], ['north', 5, 6, 1, 1, '#333333']] },
        { n: 'right_horn', t: [22, 0], b: [-5, -5, -4, 1, 3, 1], col: '#d8d8c8' },
        { n: 'left_horn', t: [22, 0], b: [4, -5, -4, 1, 3, 1], col: '#d8d8c8' }] },
      { n: 'body', p: [0, 5, 2], r: [90, 0, 0], c: [
        { t: [18, 4], b: [-6, -10, -7, 12, 18, 10], col: '#4a3626', det: [['south', 3, 2, 6, 7, '#e8e8e8'], ['east', 2, 5, 5, 6, '#e8e8e8'], ['west', 3, 9, 5, 5, '#e8e8e8']] },
        { n: 'udder', t: [52, 0], b: [-2, 2, -8, 4, 6, 1], col: '#f0a5a2' }] },
      ...QUAD([0, 16], [-2, 0, -2, 4, 12, 4], [[-4, 12, 7], [4, 12, 7], [-4, 12, -6], [4, 12, -6]], '#4a3626', [['*', 0, 9, 4, 3, '#e8e8e8'], ['*', 0, 11, 4, 1, '#333333']]),
    ],
  },
  {
    id: 'chicken', name: 'Курица', type: 'CHICKEN', tex: [64, 32], color: '#f2f2f2',
    parts: () => [
      { n: 'head', p: [0, 15, -4], c: [
        { t: [0, 0], b: [-2, -6, -2, 4, 6, 3], col: '#f2f2f2', det: [['north', 0, 2, 1, 1, '#1c1c1c'], ['north', 3, 2, 1, 1, '#1c1c1c']] },
        { n: 'beak', t: [14, 0], b: [-2, -4, -4, 4, 2, 2], col: '#e8b23a' },
        { n: 'wattle', t: [14, 4], b: [-1, -2, -3, 2, 2, 2], col: '#d23b2e' }] },
      { n: 'body', p: [0, 16, 0], r: [90, 0, 0], c: [{ t: [0, 9], b: [-3, -4, -3, 6, 8, 6], col: '#f2f2f2' }] },
      { n: 'right_leg', p: [-2, 19, 1], c: [{ t: [26, 0], b: [-1, 0, -3, 3, 5, 3], col: '#e8b23a' }] },
      { n: 'left_leg', p: [1, 19, 1], c: [{ t: [26, 0], b: [-1, 0, -3, 3, 5, 3], col: '#e8b23a' }] },
      { n: 'right_wing', p: [-4, 13, 0], c: [{ t: [24, 13], b: [0, 0, -3, 1, 4, 6], col: '#e4e4e4' }] },
      { n: 'left_wing', p: [4, 13, 0], c: [{ t: [24, 13], b: [-1, 0, -3, 1, 4, 6], col: '#e4e4e4' }] },
    ],
  },
  {
    id: 'spider', name: 'Паук', type: 'SPIDER', tex: [64, 32], color: '#3a3230',
    parts: () => [
      { n: 'head', p: [0, 15, -3], c: [{ t: [32, 4], b: [-4, -4, -8, 8, 8, 8], col: '#3a3230', det: [['north', 1, 2, 2, 2, '#c22a2a'], ['north', 5, 2, 2, 2, '#c22a2a'], ['north', 0, 5, 1, 1, '#c22a2a'], ['north', 7, 5, 1, 1, '#c22a2a'], ['north', 3, 5, 2, 1, '#c22a2a']] }] },
      { n: 'neck', p: [0, 15, 0], c: [{ t: [0, 0], b: [-3, -3, -3, 6, 6, 6], col: '#332b29' }] },
      { n: 'abdomen', p: [0, 15, 9], c: [{ t: [0, 12], b: [-5, -4, -6, 10, 8, 12], col: '#3a3230', det: [['up', 3, 3, 4, 6, '#4b403c']] }] },
      ...SPIDER_LEGS(),
    ],
  },
  {
    id: 'enderman', name: 'Эндермен', type: 'ENDERMAN', tex: [64, 32], color: '#161616',
    parts: () => [
      { n: 'head', p: [0, -14, 0], c: [{ t: [0, 0], b: [-4, -8, -4, 8, 8, 8], col: '#161616', det: [['north', 0, 4, 3, 1, '#cc66ee'], ['north', 5, 4, 3, 1, '#cc66ee'], ['north', 1, 4, 1, 1, '#f3c8ff'], ['north', 6, 4, 1, 1, '#f3c8ff']] }] },
      { n: 'body', p: [0, -14, 0], c: [{ t: [32, 16], b: [-4, 0, -2, 8, 12, 4], col: '#161616' }] },
      { n: 'right_arm', p: [-5, -12, 0], c: [{ t: [56, 0], b: [-1, -2, -1, 2, 30, 2], col: '#161616' }] },
      { n: 'left_arm', p: [5, -12, 0], c: [{ t: [56, 0], m: true, b: [-1, -2, -1, 2, 30, 2], col: '#161616' }] },
      { n: 'right_leg', p: [-2, -2, 0], c: [{ t: [56, 0], b: [-1, 0, -1, 2, 30, 2], col: '#161616' }] },
      { n: 'left_leg', p: [2, -2, 0], c: [{ t: [56, 0], m: true, b: [-1, 0, -1, 2, 30, 2], col: '#161616' }] },
    ],
  },
];
export const mobModel = (mob) => fromMC(mob.parts());

/* ---------- процедурная текстура-заготовка ---------- */
const SHADE = { up: 1.06, north: 1, south: 0.94, east: 0.9, west: 0.9, down: 0.78 };
function fillRect(img, W, H, x0, y0, w, hh, hex, shade = 1, noise = 0.035) {
  const c = parseHex(hex); if (!c) return;
  const [hu, s, l] = rgbToHsl(c.r, c.g, c.b);
  for (let y = Math.max(0, y0); y < Math.min(H, y0 + hh); y++) for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) {
    const [r, g, b] = hslToRgb(hu, s, clamp(l * shade + (Math.random() - 0.5) * 2 * noise, 0, 1));
    const i = (y * W + x) * 4;
    img[i] = r; img[i + 1] = g; img[i + 2] = b; img[i + 3] = 255;
  }
}
/** Закрашивает грани куба цветом (с лёгким шумом и затенением граней). */
export function paintCube(data, W, H, cube, hex, details) {
  for (const f of FACES) {
    const r = faceRect(cube.faces[f]);
    if (r.w && r.h) fillRect(data, W, H, r.x, r.y, r.w, r.h, hex, SHADE[f]);
  }
  for (const [face, x, y, w, hh, col] of details || []) {
    for (const f of face === '*' ? ['north', 'south', 'east', 'west'] : [face]) {
      const r = faceRect(cube.faces[f]);
      fillRect(data, W, H, r.x + x, r.y + y, Math.min(w, r.w - x), Math.min(hh, r.h - y), col, SHADE[f], 0.02);
    }
  }
}
export function paintTemplate(data, W, H, nodes) {
  const walk = (list) => list.forEach((n) => {
    if (n.type === 'bone') return walk(n.children);
    if (n._col) paintCube(data, W, H, n, n._col, n._det);
    delete n._col; delete n._det;
  });
  walk(nodes);
}
