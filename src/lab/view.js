// Лаборатория: three.js — блоки этажа, мебель, модели BetterModel, подвижные части, надписи, пар и свет.
// Свет считается как в игре: лампа 15 уровней, по клетке вниз на уровень, отдельно по цветам. Два объёма: то, что горит всегда,
// и то, что включается вместе с током; фонарь игрока добавляет шейдер.
import * as THREE from 'three';
import { Doc } from '../doc.js';
import { ModelView } from '../modelview.js';
import { libFile } from '../libapi.js';
import { colorOf } from '../structblocks.js';
import { Buf, FACES, SHADE, meshBlocks, noiseTexture, paletteInfo, rgbOf } from '../structmesh.js';
import { UP } from './quest.js';
import { MODELS } from './modelnames.js';

const YAW = [0, -Math.PI / 2, Math.PI, Math.PI / 2];            // надпись: плоскость смотрит на +Z
const MODEL_YAW = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];      // модель: перёд — север
const DIRV = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const SELF = new Set(['screen_data', 'screen_map', 'tube', 'monitor', 'server']);
const CUT = 4;                                                  // в обзоре сверху мебель и проёмы видно ниже этой высоты, стены — целиком, до потолка

const FRAG = (body) => `
  precision highp sampler2DArray; precision highp sampler3D;
  uniform sampler3D litA; uniform sampler3D litB; uniform float power; uniform vec3 org; uniform vec3 dim;
  uniform vec3 eye; uniform vec3 dir; uniform float flash; uniform float amb; uniform float fog; uniform vec3 fogCol; uniform float glow;
  varying vec3 vW;
  vec3 shade(vec3 base, float own) {
    vec3 N = normalize(cross(dFdx(vW), dFdy(vW))), q = ((vW + N * 0.5 - org) / dim).xzy;
    vec3 l = max(texture(litA, q).rgb, texture(litB, q).rgb * power); l = pow(l, vec3(0.95)) * 2.0; l = l / (1.0 + max(l - 0.75, 0.0) * 0.7);
    l = max(l, vec3(amb));
    vec3 d = vW - eye; float r = length(d); d /= max(r, 0.001);
    float cone = smoothstep(0.72, 0.95, dot(d, dir));
    l += flash * vec3(1.0, 0.96, 0.86) * cone * (0.35 + 0.65 * max(dot(-d, N), 0.0)) * 14.0 / (14.0 + r * r * 0.55);
    l = min(l, vec3(1.25));
    vec3 c = base * mix(l, max(l, vec3(1.0 + own * 0.25)), clamp(own, 0.0, 1.0));
    return mix(fogCol, c, exp(-r * fog));
  }
  ${body}`;

export class LabView {
  constructor(host) {
    this.host = host;
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.domElement.className = 'lab-gl'; host.append(r.domElement);
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x07090b);
    this.camera = new THREE.PerspectiveCamera(72, 1, 0.06, 500); this.camera.rotation.order = 'YXZ';
    const U = (this.U = { litA: { value: null }, litB: { value: null }, power: { value: 0 }, org: { value: new THREE.Vector3() }, dim: { value: new THREE.Vector3() }, eye: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3(0, 0, -1) }, flash: { value: 0 }, amb: { value: 0.05 }, fog: { value: 0.012 }, fogCol: { value: new THREE.Color(0x07090b) }, map: { value: null } });
    this.blockMat = (glow = 0, glass = false) => new THREE.ShaderMaterial({
      uniforms: { ...U, glow: { value: glow }, opacity: { value: glass ? 0.5 : 1 } }, transparent: glass, depthWrite: !glass, side: glass ? THREE.DoubleSide : THREE.FrontSide,
      vertexShader: 'attribute vec3 tint; attribute float layer; varying vec2 vUv; varying vec3 vT; flat varying float vL; varying vec3 vW; void main() { vUv = uv; vT = tint; vL = layer; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: FRAG(`uniform sampler2DArray map; uniform float opacity; varying vec2 vUv; varying vec3 vT; flat varying float vL;
        void main() { vec4 t = textureGrad(map, vec3(fract(vUv), vL), dFdx(vUv), dFdy(vUv)); if (t.a < ${glass ? '0.02' : '0.5'}) discard; gl_FragColor = vec4(shade(t.rgb * vT, glow), t.a * opacity); }`),
    });
    this.spriteMat = (tex, glow = 0, transparent = false) => new THREE.ShaderMaterial({
      uniforms: { ...U, glow: { value: glow }, tex: { value: tex } }, transparent, side: transparent ? THREE.FrontSide : THREE.DoubleSide, polygonOffset: transparent, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      vertexShader: `${transparent ? '' : 'attribute vec3 color;'} varying vec2 vUv; varying vec3 vT; varying vec3 vW; void main() { vUv = uv; vT = ${transparent ? 'vec3(1.0)' : 'color'};
        vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
        p = instanceMatrix * p;
        #endif
        vec4 w = modelMatrix * p; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: FRAG(`uniform sampler2D tex; varying vec2 vUv; varying vec3 vT; void main() { vec4 t = texture(tex, vUv); if (t.a < 0.06) discard; gl_FragColor = vec4(shade(t.rgb * vT, glow), t.a); }`),
    });
    const hl = (this.hl = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }))); hl.visible = false; hl.renderOrder = 9; this.scene.add(hl);
    // частицы: пар, искры, пыль
    const N = (this.PN = 420), g = new THREE.BufferGeometry(); this.parts = Array.from({ length: N }, () => ({ life: 0 })); this.pp = new Float32Array(N * 3); this.pc = new Float32Array(N * 4); this.pi = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 4));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.34, vertexColors: true, transparent: true, depthWrite: false })); this.points.frustumCulled = false; this.points.renderOrder = 5; this.scene.add(this.points);
    this.models = new Map(); this.textTex = new Map();
    new ResizeObserver(() => this.resize()).observe(host);
  }
  resize() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  async model(name) {
    if (!this.models.has(name)) this.models.set(name, (async () => {
      const o = await libFile(name); if (!o) return null; const doc = new Doc('mob'); await doc.load(o); const v = new ModelView(); v.build(doc); v.texture.colorSpace = THREE.NoColorSpace; v.texture.needsUpdate = true; return v;
    })().catch(() => null));
    return this.models.get(name);
  }

  /** Собрать этаж: cur — блоки (файл .bin), Q — сценарий. */
  async build(data, Q, atlas) {
    const token = (this.token = {}); this.clear(); const L = Q.L, root = (this.root = new THREE.Group()); this.Q = Q; this.atlas = atlas; this.scene.add(root);
    this.noise ||= noiseTexture(); this.U.map.value = atlas ? atlas.tex : this.noise;
    const pal = paletteInfo(data.palette, atlas), y0 = -8, H = 20, [W, D] = L.size, grid = new Uint16Array(W * H * D), at = (x, y, z) => (x < 0 || z < 0 || y < y0 || x >= W || z >= D || y >= y0 + H ? -1 : ((y - y0) * D + z) * W + x);
    for (let i = 0; i < data.n; i++) grid[at(data.x[i], data.y[i], data.z[i])] = data.p[i] + 1;
    const cur = { ...data, pal, grid, at, box: { minX: 0, minY: y0, minZ: 0, maxX: W - 1, maxY: y0 + H - 1, maxZ: D - 1 } }, vis = pal.map(() => true);
    this.light(L, pal, grid, at, W, H, D, y0);
    const mats = { opaque: this.blockMat(0), glass: this.blockMat(0.3, true), glow: this.blockMat(0.22) };
    this.high = new THREE.Group(); root.add(this.high);
    // до какой высоты столбик виден в обзоре: стена — без верхнего блока (он вровень с потолком), пол комнаты — без ламп и балок, проём — без перемычки
    const doors = new Set((L.doors || []).flatMap(({ box: [a, b, c, d] }) => { const o = []; for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) o.push(z * W + x); return o; }));
    const open = new Uint8Array(W * D).fill(6), topY = new Uint8Array(W * D);
    for (let i = 0; i < data.n; i++) { const c = data.z[i] * W + data.x[i]; if (data.y[i] > topY[c]) topY[c] = data.y[i]; }
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { const c = L.grid[z][x]; open[z * W + x] = c === '.' || c === 'W' ? CUT + 1 : doors.has(z * W + x) ? CUT : Math.max(6, topY[z * W + x]); }
    const below = (x, y, z) => y < (x < 0 || z < 0 || x >= W || z >= D ? CUT : open[z * W + x]);
    for (const [group, kept] of [[root, below], [this.high, (x, y, z) => !below(x, y, z)]]) { const parts = meshBlocks(cur, vis, kept, atlas); for (const k in parts) { const g = parts[k].geometry(); if (g) { const m = new THREE.Mesh(g, mats[k]); if (k === 'glass') m.renderOrder = 3; group.add(m); } } }
    // неподвижная мебель и части без анимации — одной сеткой
    const low = new Buf(), top = new Buf(), glassy = new Buf(); for (const b of L.boxes) this.quads(/glass/.test(b[6]) ? glassy : b[1] >= CUT + 0.2 ? top : low, b);
    this.dyn = []; for (const d of Q.dyn) { if (!d.get) { for (const b of d.boxes) this.quads(b[1] >= CUT + 0.2 ? top : low, b, d.at); continue; } this.dyn.push(this.group(d)); }
    for (const [b, g, m] of [[low, root, mats.opaque], [top, this.high, mats.opaque], [glassy, root, mats.glass]]) { const q = b.geometry(); if (q) g.add(new THREE.Mesh(q, m)); }
    this.cable = new THREE.Mesh(new THREE.BufferGeometry(), this.blockMat(0.5)); this.cable.frustumCulled = false; this.cableV = -1; root.add(this.cable);
    // надписи
    this.texts = []; for (const t of L.labels) this.addText({ p: t.p, f: t.f, h: t.h, c: t.c || '#e9f1f4', bg: t.bg, get: () => t.t, high: t.p[1] > CUT }); for (const t of Q.texts) this.addText(t);
    this.over = new THREE.Group(); root.add(this.over); for (const r of L.rooms) if (!['t1', 't3'].includes(r.id)) { const [x1, z1, x2, z2] = r.r, w = x2 - x1 + 1; const m = this.textMesh(r.name, { c: '#fff', bg: '#101317' }, Math.min(2.4, Math.max(0.8, w / 7)), 1); m.position.set((x1 + x2 + 1) / 2, 5.4, (z1 + z2 + 1) / 2); m.renderOrder = 8; m.material.depthTest = false; m.userData.bill = 1; this.over.add(m); }
    this.setMode(this.mode || 'over');
    // модели из библиотеки
    const by = new Map(); for (const m of L.models) { if (!by.has(m[0])) by.set(m[0], []); by.get(m[0]).push(m); }
    await Promise.all([...by].map(async ([name, all]) => { const v = await this.model(`Лаборатория/${MODELS[name]}.mob.json`); if (v && this.token === token) root.add(this.instances(v, all, SELF.has(name) ? 0.45 : 0)); }));
    this.things = []; await Promise.all(Q.things.map(async (t) => { const v = await this.model(`Лаборатория/${MODELS[t.m[0]]}.mob.json`); if (v && this.token === token) { const mesh = this.instances(v, [t.m], 0); mesh.visible = !!t.show(); root.add(mesh); this.things.push({ t, mesh }); } }));
    this.mobs = []; for (const file of new Set(Q.mobs.map((m) => m.model || 'Мобы/Зомби-варден (анимации)'))) { const o = await libFile(file + '.mob.json'); if (o && this.token === token) for (const m of Q.mobs) if ((m.model || 'Мобы/Зомби-варден (анимации)') === file) { const doc = new Doc('mob'); await doc.load(o); const v = new ModelView(); v.build(doc); v.texture.colorSpace = THREE.NoColorSpace; const mat = this.spriteMat(v.texture, 0.12); for (const q of v.meshes) q.material = mat; v.group.scale.setScalar(1 / 16); root.add(v.group); this.mobs.push({ m, v, doc }); } }
  }
  quads(buf, b, at) {
    const tiles = this.atlas?.blocks[b[6]], rgb = b[7] ? rgbOf(parseInt(b[7].slice(1), 16)) : tiles ? [1, 1, 1] : rgbOf(colorOf(b[6])), q = at ? [b[0] + at[0], b[1] + at[1], b[2] + at[2], b[3] + at[0], b[4] + at[1], b[5] + at[2]] : b;
    const plain = b[7] && tiles; void plain;
    FACES.forEach((f, i) => buf.quad(q, f, rgb.map((v) => v * SHADE[i]), !this.atlas ? 0 : !tiles ? this.atlas.white : f.n[1] === 1 ? tiles.up : f.n[1] === -1 ? tiles.down : tiles.side));
  }
  group(d) {
    const b = new Buf(); for (const q of d.boxes) this.quads(b, q); const glass = d.boxes.every((q) => /glass/.test(q[6])), m = new THREE.Mesh(b.geometry(), glass ? this.blockMat(0.3, true) : this.blockMat(0)); if (glass) m.renderOrder = 3; m.rotation.order = 'XYZ'; if (d.at) m.position.set(...d.at); m.userData = { d, base: d.at || [0, 0, 0], p: null, r: null }; this.root.add(m); return m;
  }
  instances(v, all, glow) {
    v.group.updateMatrixWorld(true); const pos = [], uv = [], col = [], idx = [];
    for (const m of v.meshes) { const g = m.geometry, n = pos.length / 3, p = g.attributes.position, t = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { t.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); pos.push(t.x, t.y, t.z); } uv.push(...g.attributes.uv.array); col.push(...g.attributes.color.array); for (const i of g.index.array) idx.push(i + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const im = new THREE.InstancedMesh(g, this.spriteMat(v.texture, glow), all.length), o = new THREE.Object3D(); o.scale.setScalar(1 / 16);
    all.forEach(([name, x, y, z, f], i) => { const s = /screen|tube/.test(name) ? 0.5 : 0; o.position.set(x + DIRV[f][0] * s, y, z + DIRV[f][1] * s); o.rotation.y = MODEL_YAW[f]; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.frustumCulled = false; return im;
  }

  // ---------- надписи
  textMesh(str, o, hgt, glow = 0.35) {
    const key = [str, o.c, o.bg, o.kind, o.ring].join('|'); let T = this.textTex.get(key);
    if (!T) {
      const S = 64, c = document.createElement('canvas'), g = c.getContext('2d'), font = `700 ${S * 0.72}px "Segoe UI", "Arial", sans-serif`;
      if (o.kind === 'clock') {
        c.width = c.height = 128; g.strokeStyle = '#1c1f24'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = i % 3 ? 52 : 46; g.beginPath(); g.moveTo(64 + Math.sin(a) * r, 64 - Math.cos(a) * r); g.lineTo(64 + Math.sin(a) * 58, 64 - Math.cos(a) * 58); g.stroke(); }
        const a = (+str % 12) * Math.PI / 6; g.lineWidth = 10; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(a) * 30, 64 - Math.cos(a) * 30); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 18); g.stroke();
      } else {
        g.font = font; const pad = o.ring ? 34 : o.bg ? 18 : 6; c.width = Math.ceil(g.measureText(str).width) + pad * 2; c.height = S + (o.ring ? 28 : 0); if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, c.width, c.height); }
        g.font = font; g.fillStyle = o.c || '#fff'; g.textBaseline = 'middle'; g.fillText(str, pad, c.height / 2 + 3); if (o.ring) { g.strokeStyle = '#c8342a'; g.lineWidth = 6; g.beginPath(); g.ellipse(c.width / 2, c.height / 2, c.width / 2 - 8, c.height / 2 - 6, 0, 0, 7); g.stroke(); }
      }
      const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; T = { t, k: c.width / c.height }; this.textTex.set(key, T);
    }
    return new THREE.Mesh(new THREE.PlaneGeometry(hgt * T.k, hgt), this.spriteMat(T.t, glow, true));
  }
  addText(t) {
    const holder = new THREE.Group(); holder.position.set(...t.p); if (t.f === 'bill') holder.userData.bill = 1; else if (t.f === UP) { holder.rotation.order = 'YXZ'; holder.rotation.set(-Math.PI / 2, Math.PI / 2, 0); } else holder.rotation.y = YAW[t.f];
    (t.high ? this.high : this.root).add(holder); this.texts.push({ t, holder, cur: undefined });
  }
  syncTexts(cam) {
    for (const x of this.texts) {
      const far = Math.abs(x.t.p[0] - cam.x) + Math.abs(x.t.p[2] - cam.z) > 46; x.holder.visible = !far; if (far) continue;
      const s = x.t.get(); if (s !== x.cur) { x.cur = s; for (const m of x.holder.children) { m.geometry.dispose(); m.material.dispose(); } x.holder.clear(); if (s) x.holder.add(this.textMesh(s, x.t, x.t.h, x.t.bg || x.t.f === UP ? 0.5 : 0.2)); }
      if (x.holder.userData.bill) x.holder.rotation.y = this.yaw || 0;
    }
  }

  // ---------- свет
  light(L, pal, grid, at, W, H, D, y0) {
    const pass = (k) => { const g = grid[k]; if (!g) return true; const P = pal[g - 1]; return P.shape !== null || P.transparent; };
    const open = new Uint8Array(W * H * D); for (let k = 0; k < open.length; k++) open[k] = pass(k) ? 1 : 0;
    const step = [1, -1, W, -W, W * D, -W * D], bake = (pw) => {
      const out = new Uint8Array(W * H * D * 4), lv = new Uint8Array(W * H * D);
      for (let c = 0; c < 3; c++) {
        lv.fill(0); const q = Array.from({ length: 16 }, () => []); for (const l of L.lights) if (l[6] === pw && l[3 + c] > 0) { const k = at(l[0], l[1], l[2]); if (k >= 0 && lv[k] < l[3 + c]) { lv[k] = l[3 + c]; q[l[3 + c]].push(k); } }
        for (let v = 15; v > 1; v--) for (const k of q[v]) { if (lv[k] !== v) continue; for (const s of step) { const n = k + s; if (n >= 0 && n < open.length && open[n] && lv[n] < v - 1) { lv[n] = v - 1; q[v - 1].push(n); } } }
        for (let k = 0; k < lv.length; k++) { let v = lv[k]; if (!open[k]) { v = 0; for (const s of step) { const n = k + s; if (n >= 0 && n < lv.length && open[n] && lv[n] > v) v = lv[n]; } v *= 0.8; } out[k * 4 + c] = v * 17; }
      }
      const t = new THREE.Data3DTexture(out, W, D, H); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
    };
    // оси объёма: x, z, y — поэтому в шейдере координата берётся как (x, z, y)
    this.U.litA.value?.dispose(); this.U.litB.value?.dispose(); this.U.litA.value = bake(0); this.U.litB.value = bake(1); this.U.org.value.set(0, y0, 0); this.U.dim.value.set(W, H, D);
  }

  // ---------- кадр
  setMode(m) { this.mode = m; if (!this.high) return; const play = m === 'play'; this.high.visible = play; this.over.visible = !play; this.U.amb.value = play ? 0.2 : 1.05; this.U.fog.value = play ? 0.014 : 0; this.camera.fov = play ? 72 : 45; this.camera.updateProjectionMatrix(); }
  fx(kind, p) { const n = kind === 'dust' ? 60 : 24; for (let i = 0; i < n; i++) this.emit([p[0] + (Math.random() - 0.5) * (kind === 'dust' ? 3 : 0.4), p[1] + Math.random() * (kind === 'dust' ? 2 : 0.3), p[2] + (Math.random() - 0.5) * (kind === 'dust' ? 4 : 0.4)], [(Math.random() - 0.5) * 3, Math.random() * 2.5, (Math.random() - 0.5) * 3], kind === 'dust' ? [0.45, 0.42, 0.38] : [1, 0.85, 0.35], kind === 'dust' ? 1.6 : 0.5); }
  emit(p, v, c, life) { const o = this.parts[(this.pi = (this.pi + 1) % this.PN)]; Object.assign(o, { p, v, c, life, max: life }); }
  frame(dt) {
    const Q = this.Q; if (!Q) return; const cam = this.camera.position; this.U.eye.value.copy(cam); this.camera.getWorldDirection(this.U.dir.value); this.yaw = this.camera.rotation.y; this.U.power.value += ((Q.power?.() || 0) - this.U.power.value) * Math.min(1, dt * 2);
    if (this.mode === 'play') this.U.amb.value = Q.amb();
    if (this.mode === 'over') { const e = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ'); this.yaw = e.y; for (const m of this.over.children) m.quaternion.copy(this.camera.quaternion); }
    for (const m of this.dyn) {
      const U = m.userData, s = U.d.get(), sp = Math.min(1, dt * (s.sp || 8)), p = s.p || [0, 0, 0], r = s.r || [0, 0, 0];
      m.visible = s.show !== false; if (!m.material.transparent) m.material.uniforms.glow.value = +s.glow || 0; if (!U.p) { U.p = p.slice(); U.r = r.slice(); }
      for (let i = 0; i < 3; i++) { U.p[i] += (p[i] - U.p[i]) * sp; U.r[i] += (r[i] - U.r[i]) * sp; } m.position.set(U.base[0] + U.p[0], U.base[1] + U.p[1], U.base[2] + U.p[2]); m.rotation.set(...U.r);
    }
    if (Q.cables && Q.cables.version() !== this.cableV) { this.cableV = Q.cables.version(); const b = new Buf(); for (const q of Q.cables.boxes()) this.quads(b, q); this.cable.geometry.dispose(); this.cable.geometry = b.geometry() || new THREE.BufferGeometry(); }
    for (const { t, mesh } of this.things || []) mesh.visible = !!t.show();
    this.syncTexts(cam);
    for (const { m, v, doc } of this.mobs || []) { v.group.visible = !m.show || !!m.show(); if (!v.group.visible) continue; v.group.position.set(m.p[0], m.model ? m.p[1] : 1, m.p[2]); v.group.rotation.y = m.yaw; const a = doc.animations.find((q) => q.name === m.anim); if (m.was !== m.anim) { m.was = m.anim; m.clock = 0; } m.clock = (m.clock || 0) + dt; v.applyPose(a, a ? (a.loop === 'loop' ? m.clock % (a.length || 1) : Math.min(m.clock, a.length)) : 0); }
    for (const s of Q.steam) if (s.on()) { const b = s.box; if (Math.hypot((b[0] + b[3]) / 2 - cam.x, (b[2] + b[5]) / 2 - cam.z) > 40) continue; for (let i = 0; i < (s.thin ? 1 : 3); i++) if (Math.random() < 0.8) this.emit([b[0] + Math.random() * (b[3] - b[0]), b[1] + Math.random() * 1.2, b[2] + Math.random() * (b[5] - b[2])], [(Math.random() - 0.5) * 0.5, 1 + Math.random(), (Math.random() - 0.5) * 0.5], s.c || [0.85, 0.9, 0.92], 1.5); }
    this.parts.forEach((o, i) => { if (o.life > 0) { o.life -= dt; for (let k = 0; k < 3; k++) { o.p[k] += o.v[k] * dt; this.pp[i * 3 + k] = o.p[k]; this.pc[i * 4 + k] = o.c[k]; } this.pc[i * 4 + 3] = Math.max(0, o.life / o.max) * 0.55; } else this.pc[i * 4 + 3] = 0; });
    this.points.geometry.attributes.position.needsUpdate = this.points.geometry.attributes.color.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }
  highlight(b) { this.hl.visible = !!b; if (b) { this.hl.position.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); this.hl.scale.set(b[3] - b[0], b[4] - b[1], b[5] - b[2]); } }
  clear() { if (!this.root) return; this.scene.remove(this.root); const keep = new Set([...this.textTex.values()].map((t) => t.t)); this.root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); void keep; this.root = this.high = null; this.Q = null; }
}
