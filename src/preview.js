// Окно предпросмотра: чистая модель с вращением и анимацией ходьбы.
import * as THREE from 'three';
import { app, bus } from './state.js';
import { ModelView } from './modelview.js';
import { Orbit } from './view3d.js';
import { h } from './util.js';
import { ParticleFX } from './particles.js';
import { dialogueStage } from './dialoguestage.js';

export function createPreview() {
  const canvas = h('canvas');
  const bar = h('div', { class: 'view-bar' });
  const el = h('div', { class: 'view' }, bar, h('div', { class: 'view-canvas' }, canvas));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.5, 2000), orbit = new Orbit(camera);
  orbit.phi = 1.35;
  const view = new ModelView(); scene.add(view.group);
  const fx = new ParticleFX(scene); fx.wrap = true; // здесь любая анимация идёт по кругу
  // разговор с NPC прямо в предпросмотре: выбор диалога в полосе кнопок
  const talkSel = h('select', { title: 'Разговор с NPC в этом окне', onfocus: () => fillTalk(), onpointerdown: () => fillTalk(), onchange: (e) => { const v = e.target.value; if (v === '__stop') stage.close(); else if (v) bus.emit('dialogue:play', { id: v, target: 'preview' }); } });
  const fillTalk = () => {
    const cur = stage.active() ? talkSel.value : '';
    talkSel.replaceChildren(h('option', { value: '' }, 'Диалог…'), ...(app.dialogues ? app.dialogues.list() : []).map((x) => h('option', { value: x.id, selected: x.id === cur }, x.id)), ...(stage.active() ? [h('option', { value: '__stop' }, '■ закончить')] : []));
  };
  const BG = { 'Чёрный': 0x070707, 'Светлый': 0xd9dde5, 'Небо': 0x86b9f0, 'Трава': 0x5a8f3c, 'Ночь': 0x0b1026 };
  let spin = true, walk = true, drag = null, bones = [];
  const setBg = (name) => renderer.setClearColor(BG[name]);
  setBg('Чёрный');
  const tgl = (txt, get, set) => { const b = h('button', { class: 'btn' + (get() ? ' active' : ''), onclick: () => { set(!get()); b.classList.toggle('active', get()); } }, txt); return b; };
  bar.append(tgl('Вращение', () => spin, (v) => (spin = v)), tgl('Анимация', () => walk, (v) => (walk = v)), tgl('Частицы', () => fx.enabled, (v) => (fx.enabled = v)),
    h('select', { onchange: (e) => setBg(e.target.value) }, Object.keys(BG).map((k) => h('option', { selected: k === 'Чёрный' }, k))), talkSel);

  function rebuild(frame) {
    view.build(app.doc);
    for (const m of [view.material, view.glass]) { m.vertexColors = true; m.needsUpdate = true; }
    bones = [];
    app.doc.walk((n) => {
      if (n.type !== 'bone' || n.rotation.some((r) => r)) return;
      const m = /(arm|leg)/.exec(n.name); if (!m) return;
      let sign = /right/.test(n.name) ? 1 : -1;
      if (m[1] === 'arm' || /front/.test(n.name)) sign = -sign;
      bones.push({ g: view.objs.get(n.id), sign });
    });
    if (frame) { orbit.frame(view.bounds()); orbit.dist *= 1.15; }
  }
  const holder = canvas.parentElement;
  const stage = dialogueStage({ target: 'preview', scene, orbit, holder, redraw: () => {}, editor: [view.group, fx.group] });
  bus.on('dialogue:state', ({ target, id }) => { if (target !== 'preview') return; fillTalk(); talkSel.value = id || ''; });
  fillTalk();
  bus.on('doc', (doc) => { if (doc === app.doc) rebuild(false); });
  bus.on('tab', () => rebuild(true));
  bus.on('display', (doc) => { if (doc === app.doc) view.touch(); });

  canvas.addEventListener('pointerdown', (ev) => { canvas.setPointerCapture(ev.pointerId); drag = { x: ev.clientX, y: ev.clientY }; });
  canvas.addEventListener('pointermove', (ev) => { if (!drag) return; orbit.rotate(ev.clientX - drag.x, ev.clientY - drag.y); drag = { x: ev.clientX, y: ev.clientY }; });
  canvas.addEventListener('pointerup', () => (drag = null));
  canvas.addEventListener('wheel', (ev) => { ev.preventDefault(); orbit.zoom(ev.deltaY > 0 ? 1.12 : 0.89); }, { passive: false });
  canvas.addEventListener('dblclick', () => { orbit.frame(view.bounds()); orbit.dist *= 1.15; });

  new ResizeObserver(() => {
    const p = canvas.parentElement, w = p.clientWidth, hh = p.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
  }).observe(canvas.parentElement);

  let last = performance.now(), t = 0, clock = 0;
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, ((now || last) - last) / 1000); last = now || last;
    if (!canvas.clientWidth) return;
    if (stage.update(dt)) { orbit.apply(); renderer.render(scene, camera); return; }
    if (!view.doc) return;
    if (spin && !drag) orbit.theta += dt * 0.6;
    const anim = view.doc.kind === 'mob' ? view.doc.anim : null;
    if (anim) { // выбранная анимация моба проигрывается по кругу
      if (walk) clock = (clock + dt) % Math.max(0.05, anim.length);
      view.applyPose(anim, clock);
      fx.update(view.doc.name, anim, clock, dt);
    } else {
      if (walk) t += dt * 5;
      const a = walk ? Math.sin(t) * 0.6 : 0;
      view.applyPose(null, 0);
      for (const b of bones) if (b.g) b.g.rotation.x = b.g.userData.base.x + a * b.sign;
      fx.update(null, null, 0, dt);
    }
    orbit.apply(); renderer.render(scene, camera);
  })();
  return { el, rebuild };
}
