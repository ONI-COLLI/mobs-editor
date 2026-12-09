// Разговор с NPC прямо в 3D-виде: все говорящие диалога стоят на сцене со своими моделями и анимациями,
// снизу — текст реплики в 2D-окне. Листать: «Дальше» / «Назад» (стрелки, пробел), ответы игрока — кнопками.
// Ход диалога — как в плагине (NpcConversation): условия узла → else/next, действия, затем текст.
// Диалоги и говорящих даёт вкладка «NPC» (app.dialogues), запуск — событие dialogue:play из дерева «Проекты».
import * as THREE from 'three';
import { app, bus } from './state.js';
import { h, toast } from './util.js';
import { icon } from './icons.js';
import { ModelView } from './modelview.js';
import { ParticleFX, EMOTES, EMOTION_GESTURE } from './particles.js';
import { END, condOk, doAction, list, pickText, richText } from './npcdialog.js';

const GAP = 22;            // расстояние между говорящими, в пикселях модели (16 = блок)
const TYPE_SPEED = 45;     // символов в секунду

let focused = null;   // клавиши листают последнюю открытую сцену (их может быть две: 3D-вид и предпросмотр)

/** ctx: { target: 'view3d'|'preview', scene, orbit, holder, redraw(), editor: [объекты, которые прячем на время разговора] } */
export function dialogueStage(ctx) {
  const root = new THREE.Group(); root.visible = false; ctx.scene.add(root);
  const fx = new ParticleFX(root);
  const nameEl = h('b', { class: 'ds-name' }), textEl = h('div', { class: 'ds-text' }), choicesEl = h('div', { class: 'ds-choices' });
  const countEl = h('span', { class: 'ds-count' }), titleEl = h('span', { class: 'ds-title' }), stateEl = h('div', { class: 'ds-state' });
  const backBtn = h('button', { class: 'btn', title: 'Предыдущая реплика (←)', onclick: () => back() }, icon('chevron', 12), 'Назад');
  const nextBtn = h('button', { class: 'btn primary', title: 'Следующая реплика (→ или пробел)', onclick: () => next() }, 'Дальше');
  const box = h('div', { class: 'ds-box' },
    h('div', { class: 'ds-head' }, titleEl, countEl, h('span', { style: { flex: 1 } }),
      h('button', { class: 'btn', title: 'Начать разговор заново', onclick: () => restart() }, icon('refresh', 12)),
      h('button', { class: 'btn', title: 'Закрыть разговор (Esc)', onclick: () => close() }, icon('close', 12))),
    nameEl, textEl, choicesEl,
    h('div', { class: 'ds-nav' }, backBtn, stateEl, nextBtn));
  box.style.display = 'none'; ctx.holder.append(box);
  const me = {}; box.addEventListener('pointerdown', () => { focused = me; });
  backBtn.firstChild.style.transform = 'rotate(90deg)';

  let D = null, id = null, actors = new Map(), hist = [], pos = -1, typed = 0, typing = '', token = 0;
  const active = () => !!D;

  /* ---------- сцена ---------- */
  function clearActors() { for (const a of actors.values()) { a.view.dispose(); root.remove(a.holder); } actors.clear(); fx.clear(); }
  async function cast() {
    clearActors();
    const my = token;
    // говорящие по порядку появления; одинаковая модель (тот же NPC под разными именами) — один актёр
    const order = [];
    for (const n of Object.values(D.nodes || {})) { const sp = n.speaker || 'npc'; if (!order.includes(sp)) order.push(sp); }
    if (!order.includes('npc')) order.unshift('npc');
    const byModel = new Map();
    for (const sp of order) {
      const w = app.dialogues.who(id, sp);
      if (!w.model) continue;
      if (!byModel.has(w.model)) byModel.set(w.model, []);
      byModel.get(w.model).push(sp);
    }
    const entries = [...byModel.entries()];
    const loaded = await Promise.all(entries.map(([p]) => p.catch(() => null)));
    if (my !== token) return;
    const n = entries.length;
    entries.forEach(([, speakers], i) => {
      const m = loaded[i]; if (!m) return;
      const display = document.createElement('canvas'); display.width = m.doc.W; display.height = m.doc.H;
      display.getContext('2d').putImageData(m.doc.img, 0, 0);
      const view = new ModelView(); view.build({ ...m.doc, display });
      const holder = new THREE.Group(); holder.add(view.group);
      const x = (i - (n - 1) / 2) * GAP; holder.position.x = x;
      holder.rotation.y = n > 1 ? (x > 0 ? 1 : x < 0 ? -1 : 0) * 0.35 : 0;   // повёрнуты немного друг к другу
      root.add(holder);
      const idle = m.anims.find((a) => a.name === 'idle') || null, talk = m.anims.find((a) => a.name === 'talk') || idle;
      const a = { view, holder, anims: m.anims, idle, talk, anim: idle, t: 0, top: view.bounds().max.y, emote: null, lastEmit: 0 };
      for (const sp of speakers) actors.set(sp, a);
    });
    const box3 = new THREE.Box3(); root.updateMatrixWorld(true);
    for (const a of new Set(actors.values())) box3.union(a.view.bounds());
    if (box3.isEmpty()) box3.set(new THREE.Vector3(-8, 0, -8), new THREE.Vector3(8, 32, 8));
    // модели — в верхней части кадра, над окном с текстом
    const size = box3.getSize(new THREE.Vector3()), c = box3.getCenter(new THREE.Vector3());
    ctx.orbit.target.set(c.x, box3.min.y + size.y * 0.2, c.z);
    ctx.orbit.dist = Math.max(40, Math.max(size.y * 2.6, size.x * 1.9)); ctx.orbit.theta = Math.PI + 0.25; ctx.orbit.phi = 1.42;
    if (!actors.size) toast('У говорящих этого диалога нет модели. Выберите модель или скин персонажу во вкладке NPC.');
    if (pos >= 0) applyActors(hist[pos]);
  }
  const actorOf = (sp) => actors.get(sp);
  function play(a, name) { const x = name && a.anims.find((y) => y.name === name); a.anim = x || a.talk || a.idle; a.t = 0; }
  function applyActors(step) {
    for (const a of new Set(actors.values())) { a.anim = a.idle; a.t = 0; a.emote = null; }
    if (!step || step.end) return;
    const a = actorOf(step.speaker); if (!a) return;
    const g = EMOTION_GESTURE[step.emotion];
    a.emote = g ? EMOTES[g].fx : null; a.lastEmit = -1;
    play(a, step.pose || (g && !step.pose ? g : null));
  }

  /* ---------- ход разговора ---------- */
  const snap = (s) => ({ flags: new Set(s.flags), counters: { ...s.counters }, log: [...s.log] });
  /** Входит в узел, как плагин. Возвращает шаг для истории: реплику или конец. */
  function enter(nid, state, extra = {}) {
    for (let jumps = 0; jumps < 32; jumps++) {
      if (!nid || nid === END || !D.nodes[nid]) return { end: 'Конец разговора', state };
      const n = D.nodes[nid];
      if (!list(n.if).every((c) => condOk(state, c))) { nid = n.else || n.next || END; continue; }
      let pose = n.pose, emotion = n.emotion;
      for (const a of list(n.actions)) {
        const [k, arg] = doAction(state, a);
        if (k === 'pose') pose = arg; else if (k === 'emotion') emotion = arg;
        else if (k === 'end') return { end: 'Разговор закончен действием end', state };
        else if (!['flag', 'unflag', 'counter'].includes(k)) state.log.push(a);
      }
      return { id: nid, node: n, speaker: n.speaker || 'npc', pose: pose || extra.pose, emotion: emotion || 'neutral', state };
    }
    return { end: '32 перехода подряд без текста — плагин здесь тоже остановит разговор', state };
  }
  function choicesOf(step) { return (step.node.choices || []).filter((c) => list(c.if).every((x) => condOk(step.state, x))); }
  function go(choice) {
    const cur = hist[pos]; if (!cur || cur.end) return;
    const state = snap(cur.state);
    let target = cur.node.next || END, extra = {};
    if (choice) {
      cur.chose = choice;
      for (const a of list(choice.actions)) {
        const [k, arg] = doAction(state, a);
        if (k === 'end') { push({ end: 'Разговор закончен действием end', state }); return; }
        if (k === 'pose') extra.pose = arg;
        else if (!['flag', 'unflag', 'counter', 'emotion'].includes(k)) state.log.push(a);
      }
      target = choice.next || END;
    }
    push(enter(target, state, extra));
  }
  function push(step) { hist = hist.slice(0, pos + 1); hist.push(step); pos++; show(); }
  function next() {
    if (!D) return;
    if (typed < typing.length) { typed = typing.length; return; }   // сначала дописать текст
    const cur = hist[pos];
    if (pos < hist.length - 1 && (cur.end || !choicesOf(cur).length || cur.chose)) { pos++; show(); return; }
    if (cur.end) return;
    const ch = choicesOf(cur);
    if (ch.length) { if (cur.chose && ch.includes(cur.chose)) go(cur.chose); else toast('Выберите ответ'); return; }
    go(null);
  }
  function back() { if (D && pos > 0) { pos--; show(); } }
  function restart() { hist = []; pos = -1; push(enter(D.start || Object.keys(D.nodes || {})[0], { flags: new Set(), counters: {}, log: [] })); }

  function show() {
    const step = hist[pos];
    countEl.textContent = `${pos + 1} / ${hist.length}`;
    backBtn.disabled = pos <= 0;
    const st = step.state, f = [...st.flags].join(', '), c = Object.entries(st.counters).map(([k, v]) => `${k}=${v}`).join(', ');
    stateEl.textContent = [f && 'флаги: ' + f, c && 'счётчики: ' + c, st.log.length ? st.log.slice(-2).join(', ') : ''].filter(Boolean).join(' · ');
    applyActors(step);
    if (step.end) {
      nameEl.textContent = ''; typing = ''; typed = 0; textEl.innerHTML = `<i>${step.end}</i>`;
      choicesEl.replaceChildren(h('button', { class: 'btn', onclick: () => restart() }, icon('refresh', 12), 'Сначала'));
      nextBtn.disabled = pos >= hist.length - 1; return;
    }
    const w = app.dialogues.who(id, step.speaker);
    nameEl.textContent = w.name || ''; nameEl.style.color = w.color || '#aaa';
    typing = pickText(step.node.text); typed = 0; drawText();
    const ch = choicesOf(step);
    choicesEl.replaceChildren(...ch.map((c, i) => h('button', { class: 'btn ds-choice' + (step.chose === c ? ' on' : ''), onclick: () => { typed = typing.length; go(c); } },
      h('span', { class: 'ds-key' }, String(i + 1)), h('span', { innerHTML: richText(pickText(c.text)) }))));
    nextBtn.disabled = false;
    nextBtn.textContent = ch.length && !step.chose ? 'Ответьте' : (!ch.length && (step.node.next || END) === END && pos === hist.length - 1) ? 'Закончить' : 'Дальше';
  }
  function drawText() { textEl.innerHTML = richText(typing.slice(0, Math.floor(typed))) + (typed < typing.length ? '<span class="ds-caret">▌</span>' : ''); }

  /* ---------- открыть / закрыть ---------- */
  function open(dialogueId) {
    const item = app.dialogues && app.dialogues.list().find((x) => x.id === dialogueId);
    if (!item) return toast('Диалог не найден: ' + dialogueId);
    token++; D = item.d; id = dialogueId; titleEl.textContent = dialogueId;
    for (const o of ctx.editor) o.visible = false;
    root.visible = true; box.style.display = '';
    hist = []; pos = -1;
    focused = me; restart(); cast(); ctx.redraw(); bus.emit('dialogue:state', { target: ctx.target, id });
  }
  function close() {
    if (!D) return;
    token++; D = null; id = null; clearActors();
    root.visible = false; box.style.display = 'none';
    for (const o of ctx.editor) o.visible = true;
    if (focused === me) focused = null;
    ctx.redraw(); bus.emit('dialogue:state', { target: ctx.target, id: null });
  }
  bus.on('dialogue:play', (p) => {
    const { id: dialogueId, target = 'view3d' } = typeof p === 'string' ? { id: p } : p;
    if (target !== ctx.target) return;
    if (D && id === dialogueId) close(); else open(dialogueId);
  });
  bus.on('tab', () => close());
  window.addEventListener('keydown', (e) => {
    if (!D || (focused && focused !== me) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    else if (e.key === 'Escape') close();
    else if (/^[1-9]$/.test(e.key)) { const cur = hist[pos]; const ch = cur && !cur.end ? choicesOf(cur) : []; const c = ch[+e.key - 1]; if (c) { typed = typing.length; go(c); } }
  });

  /** Каждый кадр из цикла 3D-вида. Возвращает true, пока сцена жива (нужна перерисовка). */
  function update(dt) {
    if (!D) return false;
    if (typed < typing.length) { typed = Math.min(typing.length, typed + dt * TYPE_SPEED); drawText(); }
    const now = performance.now() / 1000;
    for (const a of new Set(actors.values())) {
      a.t += dt;
      const an = a.anim;
      let t = a.t;
      if (an) {
        if (an.loop === 'loop') t %= Math.max(0.05, an.length);
        else if (t > an.length) { if (an.loop === 'hold') t = an.length; else { a.anim = a.talk || a.idle; a.t = 0; t = 0; } }
      }
      a.view.applyPose(an, t);
      if (a.emote) {
        const [kind, count, s, speed, every] = a.emote;
        if (a.lastEmit < 0 || (every && now - a.lastEmit >= every / 20)) {
          fx.emit(kind, [a.holder.position.x / 16, a.top / 16 + 0.2, 0], count, s, s * 0.5, s, speed); a.lastEmit = now;
          if (!every) a.emote = null;
        }
      }
    }
    fx.step(dt);
    return true;
  }
  return { active, update, open, close };
}
