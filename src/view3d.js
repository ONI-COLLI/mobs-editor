// 3D-вид: вращение камеры, рисование по модели, выбор и гизмо для моделирования.
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { app, bus, isPaintTool, store } from './state.js';
import { ModelView, cubeGeometry } from './modelview.js';
import { h, round, toast } from './util.js';
import { icon } from './icons.js';
import { refreshFaces } from './model.js';
import { setKey } from './anim.js';
import { strokeBegin, strokeMove, strokeEnd, setHover } from './session.js';
import { ParticleFX } from './particles.js';
import { referenceLayer } from './reference.js';
import { dialogueStage } from './dialoguestage.js';

const DEG = 180 / Math.PI;

export class Orbit {
  constructor(camera) { this.cam = camera; this.theta = Math.PI + 0.6; this.phi = 1.2; this.dist = 60; this.target = new THREE.Vector3(0, 12, 0); }
  apply() {
    const s = Math.sin(this.phi), p = this.cam.position;
    p.set(this.target.x + this.dist * s * Math.sin(this.theta), this.target.y + this.dist * Math.cos(this.phi), this.target.z + this.dist * s * Math.cos(this.theta));
    this.cam.lookAt(this.target);
  }
  rotate(dx, dy) { this.theta -= dx * 0.008; this.phi = Math.min(Math.PI - 0.05, Math.max(0.05, this.phi - dy * 0.008)); }
  pan(dx, dy) {
    const k = this.dist * 0.0016, x = new THREE.Vector3(), y = new THREE.Vector3();
    this.cam.matrixWorld.extractBasis(x, y, new THREE.Vector3());
    this.target.addScaledVector(x, -dx * k).addScaledVector(y, dy * k);
  }
  zoom(f) { this.dist = Math.min(600, Math.max(4, this.dist * f)); }
  frame(box) {
    const size = box.getSize(new THREE.Vector3());
    box.getCenter(this.target);
    this.dist = Math.max(20, Math.max(size.x, size.y, size.z) * 1.9);
  }
}

export function createView3D() {
  const canvas = h('canvas', { tabIndex: 0 });
  const bar = h('div', { class: 'view-bar' });
  const el = h('div', { class: 'view' }, bar, h('div', { class: 'view-canvas' }, canvas));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setClearColor(0x070707);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.5, 2000), orbit = new Orbit(camera);
  const grid = new THREE.GridHelper(64, 16, 0x3a3a3a, 0x1c1c1c);
  const north = new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -22), 8, 0x4f9dff, 3, 2);
  scene.add(grid, north);
  const view = new ModelView(); scene.add(view.group);
  const fx = new ParticleFX(scene); fx.enabled = store.get('fx.on', true);
  const outline = new THREE.Group(); scene.add(outline);
  const tc = new TransformControls(camera, canvas);
  const tcHelper = tc.getHelper ? tc.getHelper() : tc; scene.add(tcHelper);
  tc.setSpace('local'); tc.setSize(0.8);
  let dirty = true, drag = null, start = null;
  const redraw = () => { dirty = true; };

  /* ----- навигация как в Blender: гизмо осей в углу и столбик значков под ним ----- */
  const holder = canvas.parentElement;
  const navCanvas = h('canvas', { class: 'nav-gizmo', width: 96, height: 96, title: 'Нажмите ось — вид с этой стороны. Тяните — вращать вид' });
  const col = h('div', { class: 'nav-col' });
  const iconBtn = (ic, title, fn, on) => { const b = h('button', { class: 'nav-btn' + (on ? ' active' : ''), title, onclick: fn }, icon(ic, 17)); return b; };
  const shadeBtn = iconBtn('cube', 'Затенение граней', () => { app.shading = !app.shading; for (const m of [view.material, view.glass]) { m.vertexColors = app.shading; m.needsUpdate = true; } shadeBtn.classList.toggle('active', app.shading); redraw(); }, true);
  const gridBtn = iconBtn('grid', 'Сетка пола', () => { grid.visible = north.visible = !grid.visible; gridBtn.classList.toggle('active', grid.visible); redraw(); }, true);
  const fxBtn = iconBtn('sparkle', 'Частицы, которые моб создаёт в игре во время анимации', () => { fx.enabled = !fx.enabled; store.set('fx.on', fx.enabled); fxBtn.classList.toggle('active', fx.enabled); redraw(); }, fx.enabled);
  // кости, которые idle сжимает до нуля (запасные души, снаряды): в покое их не видно, кнопка показывает — чтобы править
  let showSpares = store.get('view.spares', false);
  const sparesBtn = iconBtn(showSpares ? 'eye' : 'eyeOff', 'Спрятанные кости: души и снаряды, которые анимация idle сжимает до нуля (в игре в покое их не видно). Нажмите — показать для правки', () => {
    showSpares = !showSpares; store.set('view.spares', showSpares); sparesBtn.classList.toggle('active', showSpares); sparesBtn.replaceChildren(icon(showSpares ? 'eye' : 'eyeOff', 17)); pose(); updateSelection(); redraw();
  }, showSpares);
  col.append(iconBtn('fit', 'Показать модель целиком', () => { orbit.frame(view.bounds()); redraw(); }), shadeBtn, gridBtn, fxBtn, sparesBtn);
  const status3d = h('div', { class: 'nav-status' });
  holder.append(navCanvas, col, status3d);
  referenceLayer(holder, col, '3d', { onUnder: (on) => { renderer.setClearAlpha(on ? 0 : 1); redraw(); } });
  bar.remove();                                                    // старая полоса кнопок больше не нужна
  // разговор с NPC на этой же сцене: модель редактора прячется, говорящие встают на её место
  const stage = dialogueStage({ target: 'view3d', scene, orbit, holder, redraw: () => redraw(), editor: [view.group, outline, tcHelper, fx.group] });
  // оси: вид «с этой стороны» (камера на положительной/отрицательной полуоси)
  const AXES = [
    { v: new THREE.Vector3(1, 0, 0), c: '#e5484d', l: 'X', view: [Math.PI / 2, Math.PI / 2] }, { v: new THREE.Vector3(-1, 0, 0), c: '#e5484d', view: [-Math.PI / 2, Math.PI / 2] },
    { v: new THREE.Vector3(0, 1, 0), c: '#3fb950', l: 'Y', view: [Math.PI, 0.02] }, { v: new THREE.Vector3(0, -1, 0), c: '#3fb950', view: [Math.PI, Math.PI - 0.02] },
    { v: new THREE.Vector3(0, 0, 1), c: '#4f9dff', l: 'Z', view: [0, Math.PI / 2] }, { v: new THREE.Vector3(0, 0, -1), c: '#4f9dff', view: [Math.PI, Math.PI / 2] },
  ];
  const ng = navCanvas.getContext('2d'); let navHits = [], navHover = -1;
  function drawNav() {
    const S = 96, C = S / 2, R = 32, q = camera.quaternion.clone().invert();
    ng.clearRect(0, 0, S, S);
    ng.fillStyle = navHover >= 0 ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.03)'; ng.beginPath(); ng.arc(C, C, C - 2, 0, Math.PI * 2); ng.fill();
    navHits = AXES.map((a, i) => { const p = a.v.clone().applyQuaternion(q); return { i, a, x: C + p.x * R, y: C - p.y * R, z: p.z }; }).sort((m, n) => m.z - n.z);
    for (const k of navHits) {
      if (k.a.l) { ng.strokeStyle = k.a.c; ng.lineWidth = 2; ng.beginPath(); ng.moveTo(C, C); ng.lineTo(k.x, k.y); ng.stroke(); }
      ng.fillStyle = k.a.c; ng.globalAlpha = k.a.l ? 1 : 0.45; ng.beginPath(); ng.arc(k.x, k.y, k.a.l ? 9 : 7, 0, Math.PI * 2); ng.fill(); ng.globalAlpha = 1;
      if (k.i === navHover) { ng.strokeStyle = '#fff'; ng.lineWidth = 1.5; ng.stroke(); }
      if (k.a.l) { ng.fillStyle = '#0b0b0b'; ng.font = 'bold 11px sans-serif'; ng.textAlign = 'center'; ng.textBaseline = 'middle'; ng.fillText(k.a.l, k.x, k.y + 0.5); }
    }
  }
  const navAt = (ev) => { const r = navCanvas.getBoundingClientRect(), x = (ev.clientX - r.left) * 96 / r.width, y = (ev.clientY - r.top) * 96 / r.height; let hit = -1; for (const k of navHits) if (Math.hypot(k.x - x, k.y - y) < 10) hit = k.i; return hit; };
  let navDrag = null;
  navCanvas.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); navCanvas.setPointerCapture(ev.pointerId); navDrag = { x: ev.clientX, y: ev.clientY, moved: 0, hit: navAt(ev) }; });
  navCanvas.addEventListener('pointermove', (ev) => {
    if (!navDrag) { const hv = navAt(ev); if (hv !== navHover) { navHover = hv; redraw(); } return; }
    const dx = ev.clientX - navDrag.x, dy = ev.clientY - navDrag.y; navDrag.x = ev.clientX; navDrag.y = ev.clientY; navDrag.moved += Math.abs(dx) + Math.abs(dy);
    if (navDrag.moved > 3) { orbit.rotate(dx * 1.5, dy * 1.5); redraw(); }
  });
  navCanvas.addEventListener('pointerup', () => { if (navDrag && navDrag.moved <= 3 && navDrag.hit >= 0) { const [t, p] = AXES[navDrag.hit].view; orbit.theta = t; orbit.phi = p; redraw(); } navDrag = null; });
  navCanvas.addEventListener('pointerleave', () => { if (navHover !== -1) { navHover = -1; redraw(); } });

  /* ----- модель ----- */
  function rebuild(frame) {
    tc.detach();
    view.build(app.doc);
    if (frame) orbit.frame(view.bounds());
    pose();
    updateSelection(); redraw();
  }
  const animOn = () => app.tab === 'mob' && app.anim.on && !!app.doc.anim;
  function pose() { view.applyPose(animOn() ? app.doc.anim : null, app.anim.time, showSpares); }
  function updateSelection() { tc.detach(); drawOutline(true); }
  function drawOutline(gizmo) {
    outline.clear();
    const doc = app.doc, sel = doc.sel;
    if (sel && app.tab === 'mob') {
      view.group.updateMatrixWorld(true);
      const addEdges = (cube, color) => {
        const g = view.objs.get(cube.id); if (!g || !g.children[0]) return;
        const m = g.children[0];
        const ls = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true }));
        ls.renderOrder = 10; ls.applyMatrix4(m.matrixWorld); outline.add(ls);
      };
      if (sel.type === 'cube') addEdges(sel, 0xffc94a);
      else doc.walk((n) => { if (n.type === 'cube') addEdges(n, 0x4f9dff); }, sel.children);
      const mode = { move: 'translate', rotate: 'rotate', scale: 'scale' }[app.tool];
      const g = view.objs.get(sel.id);
      const boneScale = mode === 'scale' && sel.type === 'bone';
      if (gizmo && mode && g && !(boneScale && !animOn())) {
        tc.setMode(mode);
        tc.setTranslationSnap(app.snap || null); tc.setRotationSnap(app.rotSnap ? app.rotSnap / DEG : null); tc.setScaleSnap(null);
        tc.attach(mode === 'scale' && !boneScale ? g.children[0] : g);
      }
    }
    redraw();
  }
  tc.addEventListener('change', redraw);
  /** Текстуру, грани и размер куба — к снимку начала перетаскивания. */
  function restoreSnap(c, st) {
    const doc = app.doc, s = st.snap;
    if (doc.W === s.W && doc.H === s.H) doc.img.data.set(s.img);
    else { const W = doc.W, dd = doc.img.data; dd.fill(0); for (let y = 0; y < s.H; y++) dd.set(s.img.subarray(y * s.W * 4, (y + 1) * s.W * 4), y * W * 4); }
    c.faces = JSON.parse(JSON.stringify(st.faces0)); c.uv = [...s.uv]; c.uvFree = s.uvFree; c.size = [...st.size0];
  }
  tc.addEventListener('objectChange', () => {
    if (tc.mode !== 'scale' || !start) return;
    const m = tc.object; if (!m.geometry) return;
    if (start.live) { // ручки гизмо у куба: размер меняется строго по пикселю, сразу с настоящей развёрткой и рисунком
      const doc = app.doc, c = doc.sel, L = start.live, px = 1 / (c.uvScale > 0 ? c.uvScale : 1);
      const target = L.size0.map((v, i) => (v === 0 ? 0 : round(Math.max(px, Math.round((v * Math.abs(m.scale.getComponent(i))) / px) * px))));
      m.scale.set(1, 1, 1); m.position.set(0, 0, 0);                 // никакого плавного растяжения — только готовая геометрия
      const key = target.join(','); if (key === L.last) return;
      L.last = key;
      restoreSnap(c, L);
      if (key !== L.size0.join(',')) { c.size = target; doc.reallocCube(c, L.faces0); if (target.some((v, i) => v > L.size0[i])) doc.fillCube(c, hexOf(app.color), 'empty'); }
      doc.invalidate(); doc.flush();
      m.geometry.dispose(); m.geometry = cubeGeometry(c, doc.W, doc.H); view.touch(); bus.emit('display', doc);
      status3d.textContent = `${c.size.join(' × ')}`;
      return;
    }
    const min = m.geometry.userData.min;
    m.position.set(min[0] * (1 - m.scale.x), min[1] * (1 - m.scale.y), min[2] * (1 - m.scale.z));
  });
  tc.addEventListener('dragging-changed', (e) => {
    const doc = app.doc, sel = doc.sel, obj = tc.object;
    if (!sel || !obj) return;
    if (e.value) {
      app.anim.playing = false;
      doc.checkpoint({ model: true, tex: true });
      start = { pos: obj.position.clone(), size: [...(sel.size || [0, 0, 0])] };
      if (tc.mode === 'scale' && sel.type === 'cube' && !animOn())
        start.live = { snap: { img: new Uint8ClampedArray(doc.img.data), W: doc.W, H: doc.H, uv: [...sel.uv], uvFree: sel.uvFree }, faces0: JSON.parse(JSON.stringify(sel.faces)), size0: [...sel.size], last: sel.size.join(',') };
      return;
    }
    if (!start) return;
    if (start.live) {
      const L = start.live; start = null; status3d.textContent = '';
      if (L.last === L.size0.join(',')) { restoreSnap(sel, L); doc.undoStack.pop(); }
      doc.invalidate(); doc.flush(); bus.emit('doc', doc); if (L.last !== L.size0.join(',')) bus.emit('texdone', doc);
      return;
    }
    if (animOn()) { // режим анимации: гизмо записывает ключ кости вместо правки модели
      start = null;
      if (sel.type !== 'bone') { doc.undoStack.pop(); toast('В режиме анимации двигаются, вращаются и масштабируются только кости'); bus.emit('doc', doc); return; }
      const u = obj.userData;
      if (tc.mode === 'scale') setKey(doc.anim, sel.id, 'scale', app.anim.time, obj.scale.toArray());
      else if (tc.mode === 'translate') setKey(doc.anim, sel.id, 'position', app.anim.time, obj.position.clone().sub(u.basePos).toArray());
      else setKey(doc.anim, sel.id, 'rotation', app.anim.time, [obj.rotation.x - u.base.x, obj.rotation.y - u.base.y, obj.rotation.z - u.base.z].map((v) => v * DEG));
      bus.emit('anim'); bus.emit('texdone', doc);
      return;
    }
    const snap = app.snap || 0.01;
    if (tc.mode === 'translate') {
      const d = obj.position.clone().sub(start.pos).toArray().map((v) => round(v));
      doc.translate(sel, d);
    } else if (tc.mode === 'rotate') {
      sel.rotation = [obj.rotation.x, obj.rotation.y, obj.rotation.z].map((v) => round(v * DEG, 100));
    } else {
      const sc = obj.scale.toArray();
      const size = sel.size.map((s, i) => (s === 0 ? 0 : Math.max(snap, Math.round((s * Math.abs(sc[i])) / snap) * snap)));
      const grew = size.some((s, i) => s > sel.size[i]);
      const f0 = JSON.parse(JSON.stringify(sel.faces)); sel.size = size.map((v) => round(v)); doc.reallocCube(sel, f0); doc.invalidate();
      if (grew) doc.fillCube(sel, hexOf(app.color), 'empty');
    }
    start = null; doc.invalidate(); doc.flush();
    bus.emit('doc', doc); bus.emit('texdone', doc);
  });
  const hexOf = (c) => '#' + [c.r, c.g, c.b].map((n) => n.toString(16).padStart(2, '0')).join('');

  /* ----- указатель ----- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(ev) {
    if (stage.active()) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(view.pickables(), false)[0];
    if (!hit || !hit.uv) return null;
    const doc = app.doc, cube = hit.object.userData.cube, face = hit.object.geometry.userData.faces[Math.floor(hit.faceIndex / 2)];
    const rect = doc.faceAt(Math.floor(hit.uv.x * doc.W), Math.floor((1 - hit.uv.y) * doc.H), cube) || rectOf(doc, cube, face);
    if (!rect) return { cube };
    const x = Math.min(rect.x + rect.w - 1, Math.max(rect.x, Math.floor(hit.uv.x * doc.W)));
    const y = Math.min(rect.y + rect.h - 1, Math.max(rect.y, Math.floor((1 - hit.uv.y) * doc.H)));
    return { cube, x, y, rect, clip: rect };
  }
  const rectOf = (doc, cube, face) => doc.faceRects().find((r) => r.cube === cube && r.face === face);

  /* ----- растягивание граней по пикселю (инструмент «Размер»): тянем грань выделенного куба вдоль её нормали ----- */
  const FACE_AXIS = { east: [0, 1], west: [0, -1], up: [1, 1], down: [1, -1], south: [2, 1], north: [2, -1] };
  function pickFace(ev) {
    if (stage.active()) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(view.pickables(), false)[0];
    if (!hit) return null;
    return { mesh: hit.object, cube: hit.object.userData.cube, face: hit.object.geometry.userData.faces[Math.floor(hit.faceIndex / 2)], point: hit.point.clone(), n: hit.face.normal.clone().transformDirection(hit.object.matrixWorld) };
  }
  const toScreen = (p) => { const v = p.clone().project(camera); return { x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight }; };
  function stretchBegin(ev) {
    const doc = app.doc, sel = doc.sel;
    if (app.tool !== 'scale' || app.tab !== 'mob' || animOn() || !sel || sel.type !== 'cube' || ev.button !== 0) return false;
    const f = pickFace(ev); if (!f || f.cube !== sel) return false;
    let [axis, sign] = FACE_AXIS[f.face], dir = f.n;
    if (sel.size[axis] === 0) {                                      // плоскость: тянем ближайший к пальцу край
      const g = f.mesh.geometry; g.computeBoundingBox();
      const lp = f.mesh.worldToLocal(f.point.clone()), bb = g.boundingBox, keys = ['x', 'y', 'z'];
      let best = null;
      for (let a = 0; a < 3; a++) {
        if (a === axis) continue;
        const t = (lp[keys[a]] - bb.min[keys[a]]) / ((bb.max[keys[a]] - bb.min[keys[a]]) || 1);
        for (const [s2, dist] of [[-1, t], [1, 1 - t]]) if (!best || dist < best.dist) best = { a, s: s2, dist };
      }
      axis = best.a; sign = best.s;
      const u = new THREE.Vector3(); u.setComponent(axis, sign); dir = u.transformDirection(f.mesh.matrixWorld);
    }
    camera.updateMatrixWorld();
    const a = toScreen(f.point), b = toScreen(f.point.clone().add(dir)); // сколько экранных пикселей в одной единице вдоль нормали
    let v = { x: b.x - a.x, y: b.y - a.y };
    if (Math.hypot(v.x, v.y) < 0.5) v = { x: 0, y: -8 };              // грань смотрит прямо на нас — тянем вверх-вниз
    doc.checkpoint({ model: true, tex: true });
    drag = { mode: 'stretch', cube: sel, axis, sign, size0: sel.size[axis], from0: sel.from[axis], faces0: JSON.parse(JSON.stringify(sel.faces)), snap: { img: new Uint8ClampedArray(doc.img.data), W: doc.W, H: doc.H, uv: [...sel.uv], uvFree: sel.uvFree }, v, x0: ev.clientX, y0: ev.clientY, last: 0, x: ev.clientX, y: ev.clientY, moved: 0 };
    return true;
  }
  // Шаг — ровно один пиксель текстуры (у кубов с плотностью 2 это 0.5 единицы). На каждом шаге куб сразу получает
  // настоящую развёртку и рисунок: текстура возвращается к снимку начала, затем развёртка строится из исходных граней.
  function stretchRestore(d) {
    const doc = app.doc, c = d.cube, s = d.snap;
    if (doc.W === s.W && doc.H === s.H) doc.img.data.set(s.img);
    else { const W = doc.W, dd = doc.img.data; dd.fill(0); for (let y = 0; y < s.H; y++) dd.set(s.img.subarray(y * s.W * 4, (y + 1) * s.W * 4), y * W * 4); }
    c.faces = JSON.parse(JSON.stringify(d.faces0)); c.uv = [...s.uv]; c.uvFree = s.uvFree;
    c.size[d.axis] = d.size0; c.from[d.axis] = d.from0;
  }
  function stretchMove(ev) {
    const d = drag, s = 1 / (d.cube.uvScale > 0 ? d.cube.uvScale : 1), len2 = d.v.x * d.v.x + d.v.y * d.v.y;
    let k = Math.round((((ev.clientX - d.x0) * d.v.x + (ev.clientY - d.y0) * d.v.y) / len2) / s) * s;
    k = round(Math.max(k, s - d.size0));                              // не меньше одного пикселя
    if (k === d.last) return;
    d.last = k;
    const doc = app.doc, c = d.cube;
    stretchRestore(d);
    if (k) {
      c.size[d.axis] = round(d.size0 + k);
      if (d.sign < 0) c.from[d.axis] = round(d.from0 - k);
      doc.reallocCube(c, d.faces0);                                    // развёртка под новый размер, рисунок из исходных граней
      if (k > 0) doc.fillCube(c, hexOf(app.color), 'empty');
    }
    doc.invalidate(); doc.flush(); rebuild(false); bus.emit('display', doc);
    status3d.textContent = `${'XYZ'[d.axis]}: ${c.size[d.axis]} (${k > 0 ? '+' : ''}${k})`;
  }
  function stretchEnd() {
    const d = drag, doc = app.doc; status3d.textContent = '';
    if (!d.last) { stretchRestore(d); doc.invalidate(); doc.flush(); rebuild(false); doc.undoStack.pop(); return; }
    bus.emit('doc', doc); bus.emit('texdone', doc);                    // куб уже готов — осталось сохранить
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // касания: два пальца — поворот вида и щипок (масштаб); один палец рисует или крутит, как мышь
  const touches = new Map();
  const touchG = () => { const p = [...touches.values()]; return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1 }; };
  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType === 'touch') {
      touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (touches.size === 2) {
        canvas.setPointerCapture(ev.pointerId);
        if (drag && drag.mode === 'paint') strokeEnd();
        drag = { mode: 'pinch', g: touchG() }; return;
      }
      if (touches.size > 2) return;
    }
    if (tc.axis && tc.object && ev.button === 0) return; // тянем гизмо
    canvas.setPointerCapture(ev.pointerId); canvas.focus();
    if (stretchBegin(ev)) return;
    const doc = app.doc;
    drag = { mode: 'orbit', x: ev.clientX, y: ev.clientY, moved: 0, hit: null };
    if (ev.button === 1 || (ev.button === 2 && ev.shiftKey)) drag.mode = 'pan';
    else if (ev.button === 0) {
      const hit = pick(ev); drag.hit = hit;
      if (hit && hit.rect && isPaintTool()) {
        drag.mode = 'paint'; setHover(doc, null);
        strokeBegin(doc, hit, { from3d: true, alt: ev.altKey, ctrl: ev.ctrlKey, shift: ev.shiftKey });
      } else drag.mode = isPaintTool() ? 'orbit' : 'click';
    }
  });
  canvas.addEventListener('pointermove', (ev) => {
    const doc = app.doc;
    if (touches.has(ev.pointerId)) touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (drag && drag.mode === 'pinch') {
      if (touches.size < 2) return;
      const g = touchG(); orbit.zoom(drag.g.d / g.d); orbit.rotate(g.x - drag.g.x, g.y - drag.g.y); drag.g = g; redraw(); return;
    }
    if (!drag) {
      if (ev.pointerType !== 'touch' && isPaintTool() && !(tc.axis && tc.object)) { const hit = pick(ev); setHover(doc, hit && hit.rect ? hit : null); }
      return;
    }
    if (drag.mode === 'stretch') return stretchMove(ev);
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    drag.x = ev.clientX; drag.y = ev.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.mode === 'paint') { const hit = pick(ev); if (hit && hit.rect) strokeMove(hit, { shift: ev.shiftKey }); return; }
    if (drag.mode === 'pan') orbit.pan(dx, dy); else orbit.rotate(dx, dy);
    redraw();
  });
  const up = (ev) => {
    if (ev && touches.delete(ev.pointerId) && drag && drag.mode === 'pinch') { if (!touches.size) drag = null; return; }
    if (!drag) return;
    const d = drag;
    if (d.mode === 'stretch') { stretchEnd(); drag = null; return; }
    drag = null;
    if (d.mode === 'paint') strokeEnd();
    else if (d.mode === 'click' && d.moved < 4 && app.tab === 'mob' && !stage.active()) {
      app.doc.selected = d.hit ? d.hit.cube.id : null; bus.emit('select');
    }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', () => { if (!drag) setHover(app.doc, null); });
  canvas.addEventListener('wheel', (ev) => { ev.preventDefault(); orbit.zoom(ev.deltaY > 0 ? 1.12 : 0.89); redraw(); }, { passive: false });

  /* ----- события ----- */
  bus.on('doc', (doc) => { if (doc === app.doc) rebuild(false); });
  bus.on('tab', () => rebuild(true));
  bus.on('display', (doc) => { if (doc === app.doc) { view.touch(); redraw(); } });
  bus.on('select', updateSelection);
  bus.on('pose', () => { pose(); if (!tc.dragging) drawOutline(false); redraw(); });
  bus.on('anim', () => { pose(); updateSelection(); });
  bus.on('tool', updateSelection);
  bus.on('snap', updateSelection);

  new ResizeObserver(() => {
    const p = canvas.parentElement, w = p.clientWidth, hh = p.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix(); redraw();
  }).observe(canvas.parentElement);

  let last = performance.now();
  (function loop(now = performance.now()) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const doc = app.doc;
    if (stage.update(dt)) dirty = true;
    else { fx.update(doc.name, animOn() ? doc.anim : null, app.anim.time, dt); if (fx.alive) dirty = true; }
    if (!dirty || !canvas.clientWidth) return;
    dirty = false; orbit.apply(); camera.updateMatrixWorld();
    renderer.render(scene, camera); drawNav();
  })();

  return { el, rebuild, frame: () => { orbit.frame(view.bounds()); redraw(); } };
}
