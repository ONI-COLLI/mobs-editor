// Лаборатория в разделе «Данжи»: обзор этажа сверху и прохождение от первого лица.
// Загадки — floor1.js … floor3.js, мир — world.js, картинка — view.js; окна и блокнот — dialogs.js; здесь управление и сохранение.
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { h, toast } from '../util.js';
import { icon } from '../icons.js';
import { store } from '../state.js';
import { loadVariant, readAtlas } from '../structmesh.js';
import { buildAtlas, saveAtlas, webAssets } from '../structatlas.js';
import { World, REACH, rayBox } from './world.js';
import { LabView } from './view.js';
import { dialogs } from './dialogs.js';
import { sounds } from './sound.js';
import { floor1 } from './floor1.js';
import { floor2 } from './floor2.js';
import { floor3 } from './floor3.js';
import './lab.css';

const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';
const FLOORS = [['floor1', 'Первый этаж', floor1], ['floor2', 'Технический этаж', floor2], ['floor3', 'Третий этаж', floor3]];
const SPAWN_YAW = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];
const KEYS = [['WASD', 'идти'], ['Мышь', 'смотреть'], ['ЛКМ', 'взять, нажать'], ['Shift', 'красться'], ['Пробел', 'прыжок'], ['F', 'фонарь'], ['Tab', 'блокнот'], ['J', 'дневник'], ['M', 'схема'], ['H', 'подсказка']];
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const box = (e) => (typeof e.b === 'function' ? e.b() : e.b), label = (e) => (typeof e.name === 'function' ? e.name() : e.name);

export function labView() {
  let view = null, lab = null, index = null, atlas = null, orbit = null, Q = null, world = null, data = null, fi = 0, mode = 'over';
  let locked = false, target = null, lastT = 0, saveT = 0, stepId = null, hintOn = false, ready = false, finished = 0, stuckAt = 0;
  let ground = false, crouch = 0, bob = 0, flagMode = false, touch = { x: 0, z: 0 };
  const sfx = sounds(), keys = new Set(), cam = { yaw: 0, pitch: 0 }, vel = [0, 0, 0], isTouch = matchMedia('(pointer: coarse)').matches;

  // ---------- разметка
  const canvasBox = h('div', { class: 'lab-canvas' }), say = h('div', { class: 'lab-say' }), prompt = h('div', { class: 'lab-prompt', hidden: true }), goal = h('div', { class: 'lab-goal' });
  const inv = h('div', { class: 'lab-inv' }), timer = h('div', { class: 'lab-timer', hidden: true }), noise = h('div', { class: 'lab-noise', hidden: true }, h('span', null, 'Шум'), h('i', null, h('b')));
  const hurt = h('div', { class: 'lab-hurt' }), keysHint = h('div', { class: 'lab-keys' }), busy = h('div', { class: 'lab-busy' }, 'Загрузка…'), shade = h('div', { class: 'lab-shade', hidden: true });
  const tool = (ic, title, f) => h('button', { class: 'lab-tool', title, 'aria-label': title, onclick: (e) => { e.currentTarget.blur(); f(); } }, icon(ic, 16));
  const tabs = FLOORS.map(([, name], i) => h('button', { class: 'btn small', onclick: () => choose(i) }, name));
  const playBtn = h('button', { class: 'btn primary lab-play', onclick: () => play() }), texBtn = h('button', { class: 'btn small', hidden: true, onclick: () => textures() });
  const resetBtn = h('button', { class: 'btn small', onclick: () => D.ask('Начать этаж заново?', 'Сохранение этого этажа сотрётся.', 'Начать заново', () => { store.set(key(), null); start(fi); }) }, 'Сначала');
  const stats = h('div', { class: 'lab-stats' }), bar = h('div', { class: 'lab-bar' }, h('div', { class: 'lab-tabs' }, ...tabs), stats, h('div', { class: 'lab-right' }, texBtn, resetBtn, playBtn));
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.().catch(() => {}));
  const tools = h('div', { class: 'lab-tools' }, tool('bulb', 'Подсказка (H)', () => showHint()), tool('book', 'Блокнот (Tab)', () => D.notebook()), tool('check', 'Шаги (L)', () => D.stepsList()), tool('map', 'Схема этажа (M)', () => D.map()), tool('fit', 'На весь экран', full), tool('close', 'Выйти в обзор', () => leave()));
  const pad = h('div', { class: 'lab-stick' }, h('i')), tb = (t, down, up) => h('button', { class: 'lab-tb', onpointerdown: (e) => { e.preventDefault(); down(e.currentTarget); }, onpointerup: () => up?.(), onpointercancel: () => up?.() }, t);
  const touchUI = h('div', { class: 'lab-touch', hidden: true }, pad, h('div', { class: 'lab-tbs' }, tb('Метка', (b) => { flagMode = !flagMode; b.classList.toggle('on', flagMode); }), tb('Свет', () => torch()), tb('Красться', (b) => { crouch = crouch ? 0 : 1; b.classList.toggle('on', !!crouch); }), tb('Прыжок', () => keys.add('Space'), () => keys.delete('Space'))));
  const hud = h('div', { class: 'lab-hud', hidden: true }, goal, h('div', { class: 'lab-cross' }), prompt, timer, noise, inv, tools, keysHint, touchUI);
  const el = h('div', { class: 'lab' }, canvasBox, hud, hurt, say, bar, shade, busy); el.tabIndex = 0;

  const D = dialogs({
    shade, say, hurt, sfx, Q: () => Q, floor: () => fi, title: () => FLOORS[fi][1], yaw: () => cam.yaw, clock,
    opened() { keys.clear(); target = null; hud.classList.add('off'); if (document.pointerLockElement) document.exitPointerLock(); },
    closed(relock) { hud.classList.remove('off'); if (relock && mode === 'play') lock(); },
    finish(n) { finished = n; save(); }, jump: (k) => jump(k), place: (s) => place(s), leave: () => leave(),
    next: async (i) => { store.set('lab.save.' + i, null); await choose(i); play(); },
  });

  // ---------- этаж
  const key = () => 'lab.save.' + fi, save = () => { if (Q && mode === 'play') store.set(key(), { v: 1, S: Q.S, p: Q.player.p, yaw: cam.yaw }); };
  async function start(i, fresh) {
    fi = i; ready = false; busy.hidden = false; busy.textContent = 'Строю этаж…'; tabs.forEach((b, k) => b.classList.toggle('active', k === i)); await new Promise((r) => setTimeout(r, 20));
    const [id, , make] = FLOORS[i], L = lab[id]; let sv = fresh ? null : store.get(key(), null); if (sv?.S?.down) sv = null;
    data = await loadVariant(`lab__${id}.bin`); world = new World(data, L); finished = 0;
    Q = make(L, world, D.ui, sv ? JSON.parse(JSON.stringify(sv.S)) : null); Q.fx = (k, p) => view.fx(k, p); Q.teleport = (p) => { Q.player.p = p.slice(); vel.fill(0); };
    cam.yaw = sv ? sv.yaw : SPAWN_YAW[L.spawn[3]]; cam.pitch = 0; if (sv) Q.player.p = sv.p.slice();
    Q.tick(0); stepId = null; hintOn = false; stuckAt = Q.S.t; goalDraw(); overCam();
    await view.build(data, Q, atlas); ready = true; busy.hidden = true; texture(); labels();
  }
  function labels() { const n = Q.stepIndex(), go = n > 0 || Object.keys(Q.S.open).length > 0; playBtn.textContent = go ? 'Продолжить' : 'Пройти'; resetBtn.hidden = !go; stats.textContent = go ? `Шаг ${Math.min(n + 1, Q.steps.length)} из ${Q.steps.length}, ${clock(Q.S.t)}` : `${Q.steps.length} шагов`; }
  async function choose(i) { if (i === fi && ready) return; await start(i); }
  function overCam() {
    const R = lab[FLOORS[fi][0]].rooms.map((r) => r.r), lo = (k) => Math.min(...R.map((r) => r[k])), hi = (k) => Math.max(...R.map((r) => r[k])) + 1, X = (lo(0) + hi(2)) / 2, Z = (lo(1) + hi(3)) / 2, W = hi(2) - lo(0), DZ = hi(3) - lo(1), d = Math.max(DZ * 1.1, (W * 1.22) / Math.max(0.5, view.camera.aspect)) / 2 / Math.tan(Math.PI * 22.5 / 180);
    orbit.target.set(X, 1, Z + 2); if (mode === 'over') { view.camera.position.set(X, d * 0.86, Z + d * 0.55); orbit.update(); }
  }
  /** Перейти к шагу k: всё до него решается само. */
  function jump(k) {
    if (Q.steps[k]?.done()) { start(fi, true).then(() => jump(k)); return; }
    for (let i = 0; i < k; i++) { const s = Q.steps[i]; for (let n = 0; n < 3 && !s.done(); n++) { Q.skip(s); D.quiet(() => Q.tick(0.01)); } }
    if (Q.steps[k]) place(Q.steps[k]); save();
  }
  /** Поставить игрока туда, где начинается шаг, лицом к первому предмету. */
  function place(s) {
    let at = s.at;
    if (!at) {
      const id = s.bot.find((a) => typeof a !== 'function'), e = Q.byId.get(Array.isArray(id) ? id[0] : id);
      if (e) {
        const b = box(e), c = [0, 1, 2].map((i) => (b[i] + b[i + 3]) / 2); const thin = b[3] - b[0] < b[5] - b[2] ? 2 : 0; let best = 1e9;   // к плоским предметам на стене — лицом, а не сбоку
        for (let z = Math.floor(c[2]) - 4; z <= c[2] + 4; z++) for (let x = Math.floor(c[0]) - 4; x <= c[0] + 4; x++) {
          const o = [x + 0.5, 2.62, z + 0.5], d = c.map((v, i) => v - o[i]), l = Math.hypot(...d), score = l + Math.abs(d[thin]);
          if (score < best && l > 2 && world.free(x, z) && world.ray(o, d.map((v) => v / l), l) > l - 0.5) { best = score; at = [o[0], o[2]]; cam.yaw = Math.atan2(-d[0], -d[2]); cam.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); }
        }
      }
    }
    if (s.at) { cam.yaw = s.at[2] || 0; cam.pitch = -0.12; }
    if (at) Q.teleport([at[0], 1, at[1]]);
  }

  function play() {
    if (!ready) return; mode = 'play'; view.setMode('play'); orbit.enabled = false; el.classList.add('playing'); hud.hidden = false; bar.hidden = true; touchUI.hidden = !isTouch; keysHint.hidden = isTouch;
    keysHint.replaceChildren(...KEYS.map(([k, t]) => h('span', null, h('kbd', null, k), t))); keysHint.classList.remove('out'); setTimeout(() => keysHint.classList.add('out'), 14000); el.focus({ preventScroll: true }); goalDraw(); lock();
  }
  function leave() { save(); D.close(false); mode = 'over'; view.setMode('over'); orbit.enabled = true; el.classList.remove('playing', 'free'); hud.hidden = true; bar.hidden = false; keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); view.highlight(null); overCam(); labels(); }
  function goalDraw() {
    const s = Q?.step(); if (!s) { goal.replaceChildren(h('b', null, 'Этаж пройден')); return; }
    goal.replaceChildren(...[h('small', null, `Шаг ${Q.stepIndex() + 1} из ${Q.steps.length}`), h('b', null, s.title), h('p', null, s.goal), hintOn && h('p', { class: 'hintline' }, s.hint)].filter(Boolean));
  }
  function showHint() { hintOn = !hintOn; goalDraw(); }
  function torch() { if (!Q.S.flash) { D.ui.say('Фонаря пока нет'); return; } Q.S.torch = Q.S.torch === 0 ? 1 : 0; sfx('click'); }

  // ---------- ввод
  function lock() { if (isTouch || mode !== 'play' || D.open()) return; view.renderer.domElement.requestPointerLock?.()?.catch?.(() => {}); }
  document.addEventListener('pointerlockchange', () => { locked = !!view && document.pointerLockElement === view.renderer.domElement; if (!locked) keys.clear(); el.classList.toggle('free', mode === 'play' && !locked); });
  function aim() {
    const o = view.camera.position.toArray(), cp = Math.cos(cam.pitch), d = [-Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp]; let best = null, bt = REACH;
    for (const e of Q.ents) { const b = box(e); if (b[0] - o[0] > 6 || o[0] - b[3] > 6 || b[2] - o[2] > 6 || o[2] - b[5] > 6 || (e.on && !e.on())) continue; const t = rayBox(o, d, b); if (t < bt) { bt = t; best = e; } }
    return best && world.ray(o, d, bt + 0.01) >= bt - 0.3 ? best : null;
  }
  function use(alt) { const e = aim(); if (!e) return; if ((alt || flagMode) && e.alt) e.alt(); else if (!alt) e.use(); goalDraw(); }
  const active = () => mode === 'play' && canvasBox.clientWidth > 0;
  window.addEventListener('keydown', (e) => {
    if (!active()) return; const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName);
    if (D.open()) { D.key(e, typing); e.stopPropagation(); return; }
    if (typing) return; e.stopPropagation(); if (/^(Space|Tab|Arrow)/.test(e.code)) e.preventDefault(); if (e.repeat || e.ctrlKey || e.metaKey) return;
    keys.add(e.code);
    const f = { KeyE: () => use(), KeyG: () => use(true), KeyF: torch, KeyH: showHint, KeyM: D.map, Tab: D.notebook, KeyN: D.notebook, KeyL: D.stepsList, KeyJ: () => (Q.S.diary ? D.ui.diary(0) : D.ui.say('Дневника пока нет')) }[e.code]; f?.();
  }, true);
  window.addEventListener('keyup', (e) => { keys.delete(e.code); if (active()) e.stopPropagation(); }, true);
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('beforeunload', save);
  const look = (dx, dy, k) => { cam.yaw -= dx * k; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch - dy * k)); };
  function bindCanvas(cv) {
    let drag = null, stick = null;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      if (mode !== 'play' || D.open()) return; el.focus({ preventScroll: true });
      if (locked) { if (e.button === 0) use(); else if (e.button === 2) use(true); return; }
      const r = cv.getBoundingClientRect(); cv.setPointerCapture(e.pointerId);
      if (e.pointerType === 'touch' && e.clientX - r.left < r.width * 0.42 && !stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; Object.assign(pad.style, { left: `${e.clientX - r.left - 50}px`, top: `${e.clientY - r.top - 50}px`, bottom: 'auto' }); return; }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, m: 0, b: e.button };
    });
    cv.addEventListener('pointermove', (e) => {
      if (mode !== 'play' || D.open()) return; if (locked) { look(e.movementX, e.movementY, 0.0023); return; }
      if (stick?.id === e.pointerId) { const dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / 46); touch = { x: (dx / l) * k, z: (dy / l) * k }; pad.firstChild.style.transform = `translate(${touch.x * 34}px, ${touch.z * 34}px)`; return; }
      if (drag?.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; look(dx, dy, 0.005); }
    });
    const up = (e) => {
      if (stick?.id === e.pointerId) { stick = null; touch = { x: 0, z: 0 }; pad.firstChild.style.transform = ''; return; }
      if (drag?.id !== e.pointerId) return; const d = drag; drag = null; if (mode !== 'play' || D.open() || d.m > 8 || e.type === 'pointercancel') return;
      use(d.b === 2); if (!D.open() && e.pointerType !== 'touch' && d.b === 0) lock();
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }

  // ---------- кадр
  function frame(now) {
    requestAnimationFrame(frame); if (!ready || !canvasBox.clientWidth) { lastT = now; return; }
    const dt = Math.min(0.05, (now - lastT) / 1000 || 0.016); lastT = now;
    if (mode === 'play') {
      if (!D.open()) step(dt); else if (!finished) { Q.player.speed = 0; Q.tick(dt); }
      if (!ready) return;
      const p = Q.player.p, want = Q.player.sneak ? 1.27 : 1.62, V = view; V.eyeH = (V.eyeH || 1.62) + (want - (V.eyeH || 1.62)) * Math.min(1, dt * 12); V.eyeY = V.eyeY == null || Math.abs(V.eyeY - p[1]) > 1.6 ? p[1] : V.eyeY + (p[1] - V.eyeY) * Math.min(1, dt * 18);
      V.camera.position.set(p[0], V.eyeY + V.eyeH + Math.sin(bob * 1.9) * 0.035 * Math.min(1, Q.player.speed / 4), p[2]); V.camera.rotation.set(cam.pitch, cam.yaw, 0); V.U.flash.value = Q.S.flash && Q.S.torch !== 0 ? 1 : 0; hudTick(dt);
    } else { orbit.update(); view.U.flash.value = 0; }
    view.frame(dt);
  }
  function step(dt) {
    const p = Q.player.p, k = (c) => (keys.has(c) ? 1 : 0), f = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown') - touch.z, r = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft') + touch.x, l = Math.max(1, Math.hypot(f, r));
    let sneak = !!(k('ShiftLeft') || k('ShiftRight') || crouch); if (!sneak && Q.player.sneak && world.body(p, 1.8).length) sneak = true; Q.player.sneak = sneak;
    const sp = sneak ? 2 : 5.4, sn = Math.sin(cam.yaw), cs = Math.cos(cam.yaw), a = Math.min(1, dt * (ground ? 14 : 4));
    vel[0] += (((-sn * f + cs * r) / l) * sp - vel[0]) * a; vel[2] += (((-cs * f - sn * r) / l) * sp - vel[2]) * a; if (keys.has('Space') && ground) vel[1] = 8.4;
    const x = p[0], z = p[2], n = Math.max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) { vel[1] = Math.max(-30, vel[1] - (28 * dt) / n); ground = world.move(p, vel, dt / n, sneak ? 1.5 : 1.8).ground; }
    const moved = Math.hypot(p[0] - x, p[2] - z), b0 = Math.floor(bob / 1.7); Object.assign(Q.player, { speed: moved / dt, vx: vel[0], air: !ground, yaw: cam.yaw }); bob += ground ? moved : 0; if (Math.floor(bob / 1.7) !== b0 && !sneak) sfx('step');
    if (p[1] < -7.5) Q.teleport(Q.L.spawn.slice(0, 3)); Q.tick(dt);
  }
  function hudTick(dt) {
    target = D.open() ? null : aim(); view.highlight(target ? box(target) : null); prompt.hidden = !target; if (target) { const t = label(target); if (prompt.textContent !== t) prompt.textContent = t; }
    const id = Q.step()?.id || 'end'; if (id !== stepId) { if (stepId !== null && id !== 'end') { hintOn = false; stuckAt = Q.S.t; sfx('ok'); } stepId = id; goalDraw(); goal.classList.remove('new'); void goal.offsetWidth; goal.classList.add('new'); save(); }
    const it = Q.S.items.join('|') + (Q.S.key || ''); if (inv.dataset.k !== it) { inv.dataset.k = it; inv.replaceChildren(...[...Q.S.items, Q.S.key ? `Ключ с крючка ${Q.S.key}` : null].filter(Boolean).map((t) => h('span', null, t))); }
    const T = Q.timer?.(); timer.hidden = !T; if (T) timer.textContent = `${T.label}: ${Math.ceil(T.t)} с`;
    const sc = Q.inSculk?.() || Q.S.noise > 1; noise.hidden = !sc; if (sc) { const b = noise.querySelector('b'); b.style.width = `${Q.S.noise}%`; b.style.background = Q.S.noise > 70 ? '#ff5a3c' : '#39d0d8'; }
    if (!hintOn && Q.S.t - stuckAt > 300) { stuckAt = Q.S.t + 1e9; D.ui.say('Если застряли, нажмите H: там подсказка'); }
    saveT += dt; if (saveT > 4) { saveT = 0; save(); }
  }

  // ---------- текстуры
  function texture() {
    const names = new Set(data.palette.map((p) => p.split('[')[0])), miss = atlas ? [...names].filter((n) => !atlas.blocks[n]).length : 99; texBtn.hidden = miss < 4;
    texBtn.textContent = atlas ? 'Обновить текстуры Minecraft' : 'Загрузить текстуры Minecraft'; texBtn.title = 'Браузер возьмёт файлы блоков из открытого зеркала misode/mcmeta на GitHub и сохранит только у вас';
  }
  async function textures() {
    try { busy.hidden = false; busy.textContent = 'Текстуры Minecraft…'; await saveAtlas(await buildAtlas(await webAssets(), index.blocks, (n, all) => { busy.textContent = `Текстуры Minecraft: ${Math.round((100 * n) / all)}%`; })); atlas = await readAtlas(); await start(fi); toast('Текстуры загружены, они остались только в этом браузере'); }
    catch (e) { busy.hidden = true; toast('Не удалось взять текстуры: ' + e.message); }
  }

  // ---------- запуск, когда раздел открыли
  let started = false;
  new ResizeObserver(async () => {
    if (started || !canvasBox.clientWidth) return; started = true;
    try {
      view = new LabView(canvasBox); view.resize(); bindCanvas(view.renderer.domElement); orbit = new OrbitControls(view.camera, view.renderer.domElement); Object.assign(orbit, { maxPolarAngle: 1.45, maxDistance: 320, minDistance: 8, zoomToCursor: true });
      const get = async (f) => { const r = await fetch(BASE + 'structures/' + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };
      [lab, index, atlas] = await Promise.all([get('lab.json'), get('index.json'), readAtlas()]); await start(0); requestAnimationFrame(frame);
    } catch (e) { busy.hidden = false; busy.textContent = 'Не удалось открыть лабораторию: ' + e.message; console.error(e); }
  }).observe(canvasBox);
  if (import.meta.env?.DEV) window.__lab = { get Q() { return Q; }, get view() { return view; }, get world() { return world; }, D, cam, play, leave, choose, jump, place, use, keys, el };
  el.pause = () => { if (mode === 'play') leave(); };
  return el;
}
