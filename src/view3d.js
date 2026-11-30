// 3D-вид: вращение камеры, рисование по модели, выбор и гизмо для моделирования.
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { app, bus, isPaintTool, store } from './state.js';
import { ModelView } from './modelview.js';
import { h, round, toast } from './util.js';
import { refreshFaces } from './model.js';
import { setKey } from './anim.js';
import { strokeBegin, strokeMove, strokeEnd, setHover } from './session.js';
import { ParticleFX } from './particles.js';
import { referenceLayer } from './reference.js';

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

  /* ----- панель кнопок ----- */
  const mkBtn = (txt, title, fn) => h('button', { class: 'btn', title, onclick: fn }, txt);
  const shadeBtn = mkBtn('Тени', 'Затенение граней', () => { app.shading = !app.shading; view.material.vertexColors = app.shading; view.material.needsUpdate = true; shadeBtn.classList.toggle('active', app.shading); redraw(); });
  shadeBtn.classList.add('active');
  const gridBtn = mkBtn('Сетка', 'Сетка пола', () => { grid.visible = north.visible = !grid.visible; gridBtn.classList.toggle('active', grid.visible); redraw(); });
  gridBtn.classList.add('active');
  const fxBtn = mkBtn('Частицы', 'Частицы, которые моб создаёт в игре во время анимации (если они описаны для этой модели)', () => { fx.enabled = !fx.enabled; store.set('fx.on', fx.enabled); fxBtn.classList.toggle('active', fx.enabled); redraw(); });
  fxBtn.classList.toggle('active', fx.enabled);
  const camTo = (theta, phi) => () => { orbit.theta = theta; orbit.phi = phi; redraw(); };
  bar.append(mkBtn('Вписать', 'Показать модель целиком', () => { orbit.frame(view.bounds()); redraw(); }),
    mkBtn('Перед', '', camTo(Math.PI, Math.PI / 2)), mkBtn('Зад', '', camTo(0, Math.PI / 2)), mkBtn('Право', '', camTo(Math.PI / 2, Math.PI / 2)), mkBtn('Лево', '', camTo(-Math.PI / 2, Math.PI / 2)), mkBtn('Верх', '', camTo(Math.PI, 0.05)),
    shadeBtn, gridBtn, fxBtn);
  referenceLayer(canvas.parentElement, bar, '3d', { onUnder: (on) => { renderer.setClearAlpha(on ? 0 : 1); redraw(); } });
  const status3d = h('span', { class: 'hint', style: { color: 'var(--accent)', marginLeft: '6px' } });
  bar.append(status3d, h('span', { class: 'hint', style: { marginLeft: 'auto' }, title: 'Левая кнопка — рисовать по модели или вращать вид, правая — вращать, средняя — сдвиг, колесо — масштаб' }, 'ЛКМ · ПКМ · СКМ'));

  /* ----- модель ----- */
  function rebuild(frame) {
    tc.detach();
    view.build(app.doc);
    if (frame) orbit.frame(view.bounds());
    pose();
    updateSelection(); redraw();
  }
  const animOn = () => app.tab === 'mob' && app.anim.on && !!app.doc.anim;
  function pose() { view.applyPose(animOn() ? app.doc.anim : null, app.anim.time); }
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
  tc.addEventListener('objectChange', () => {
    if (tc.mode !== 'scale' || !start) return;
    const m = tc.object; if (!m.geometry) return;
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
      return;
    }
    if (!start) return;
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
      sel.size = size.map((v) => round(v)); refreshFaces(sel); doc.invalidate();
      if (grew) doc.fillCube(sel, hexOf(app.color), 'empty');
    }
    start = null; doc.invalidate(); doc.flush();
    bus.emit('doc', doc); bus.emit('texdone', doc);
  });
  const hexOf = (c) => '#' + [c.r, c.g, c.b].map((n) => n.toString(16).padStart(2, '0')).join('');

  /* ----- указатель ----- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(ev) {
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
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(view.pickables(), false)[0];
    if (!hit) return null;
    return { cube: hit.object.userData.cube, face: hit.object.geometry.userData.faces[Math.floor(hit.faceIndex / 2)], point: hit.point.clone(), n: hit.face.normal.clone().transformDirection(hit.object.matrixWorld) };
  }
  const toScreen = (p) => { const v = p.clone().project(camera); return { x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight }; };
  function stretchBegin(ev) {
    const doc = app.doc, sel = doc.sel;
    if (app.tool !== 'scale' || app.tab !== 'mob' || animOn() || !sel || sel.type !== 'cube' || ev.button !== 0) return false;
    const f = pickFace(ev); if (!f || f.cube !== sel) return false;
    const [axis, sign] = FACE_AXIS[f.face];
    if (sel.size[axis] === 0) return false;                          // у плоскости нет толщины — тянуть нечего
    camera.updateMatrixWorld();
    const a = toScreen(f.point), b = toScreen(f.point.clone().add(f.n)); // сколько экранных пикселей в одной единице вдоль нормали
    let v = { x: b.x - a.x, y: b.y - a.y };
    if (Math.hypot(v.x, v.y) < 0.5) v = { x: 0, y: -8 };              // грань смотрит прямо на нас — тянем вверх-вниз
    doc.checkpoint({ model: true, tex: true });
    drag = { mode: 'stretch', cube: sel, axis, sign, size0: sel.size[axis], from0: sel.from[axis], v, x0: ev.clientX, y0: ev.clientY, last: 0, x: ev.clientX, y: ev.clientY, moved: 0 };
    return true;
  }
  function stretchMove(ev) {
    const d = drag, s = app.snap || 1, len2 = d.v.x * d.v.x + d.v.y * d.v.y;
    let k = Math.round((((ev.clientX - d.x0) * d.v.x + (ev.clientY - d.y0) * d.v.y) / len2) / s) * s;
    k = Math.max(k, s - d.size0);                                     // не меньше одного шага
    if (k === d.last) return;
    d.last = k;
    const c = d.cube; c.size[d.axis] = round(d.size0 + k);
    if (d.sign < 0) c.from[d.axis] = round(d.from0 - k);
    refreshFaces(c); app.doc.invalidate(); rebuild(false);
    status3d.textContent = `${'XYZ'[d.axis]}: ${c.size[d.axis]} (${k > 0 ? '+' : ''}${round(k)})`;
  }
  function stretchEnd() {
    const d = drag, doc = app.doc; status3d.textContent = '';
    if (!d.last) { doc.undoStack.pop(); return; }
    doc.reallocCube(d.cube);                                          // новая развёртка — рисунок не наедет на соседей
    if (d.last > 0) doc.fillCube(d.cube, hexOf(app.color), 'empty');
    doc.invalidate(); doc.flush(); bus.emit('doc', doc); bus.emit('texdone', doc);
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
    else if (d.mode === 'click' && d.moved < 4 && app.tab === 'mob') {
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
    fx.update(doc.name, animOn() ? doc.anim : null, app.anim.time, dt);
    if (fx.alive) dirty = true;
    if (!dirty || !canvas.clientWidth) return;
    dirty = false; orbit.apply(); camera.updateMatrixWorld();
    renderer.render(scene, camera);
  })();

  return { el, rebuild, frame: () => { orbit.frame(view.bounds()); redraw(); } };
}
