// Разговор с NPC прямо в 3D-виде: все говорящие диалога стоят на сцене со своими моделями и анимациями,
// реплика — голограммой над NPC, как в игре (npchologram.js), снизу — 2D-окно с кнопками. Листать: «Дальше» / «Назад» (стрелки, пробел), ответы игрока — кнопками.
// Ход диалога — как в плагине (NpcConversation): условия узла → else/next, действия, затем текст.
// Диалоги и говорящих даёт вкладка «NPC» (app.dialogues), запуск — событие dialogue:play из дерева «Проекты».
import * as THREE from 'three';
import { app, bus } from './state.js';
import { h, toast } from './util.js';
import { icon } from './icons.js';
import { ModelView } from './modelview.js';
import { ParticleFX, EMOTES, EMOTION_GESTURE } from './particles.js';
import { END, condOk, doAction, list, pickText, richText } from './npcdialog.js';
import { hologramSprite, layout, parse } from './npchologram.js';

/** Сколько висит досказанная фраза покоя — как NpcActor.idleTicks: 3 с + тик на букву, не больше 10 с. */
const idleHold = (letters) => Math.min(200, 60 + letters) / 20;

const GAP = 22;            // расстояние между говорящими, в пикселях модели (16 = блок)

let focused = null;   // клавиши листают последнюю открытую сцену (их может быть две: 3D-вид и предпросмотр)

/** ctx: { target: 'view3d'|'preview', scene, orbit, holder, redraw(), editor: [объекты, которые прячем на время разговора] } */
export function dialogueStage(ctx) {
  const root = new THREE.Group(); root.visible = false; ctx.scene.add(root);
  const fx = new ParticleFX(root);
  const holo = hologramSprite(); holo.sprite.visible = false; root.add(holo.sprite);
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

  let D = null, id = null, actors = new Map(), hist = [], pos = -1, token = 0;
  // страницы текущей реплики (как в игре: 4 строки), время печати страницы, выбор ответа
  let pages = [], pageIdx = 0, pageT = 0, choosing = false, sel = 0, clock = 0;
  // после разговора NPC живёт сам по себе (idle-lines / idle-poses персонажа), как в игре; в редакторе — чаще
  let idleIn = 0, idleLine = null;
  const page = () => pages[pageIdx] || { chars: [], end: 0 };
  const typingNow = () => pageT < page().end;
  const finishTyping = () => { pageT = page().end; };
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
    ctx.orbit.target.set(c.x, box3.min.y + size.y * 0.85, c.z);   // выше — голограмма над головой
    // голограмма в игре до ~5.5 блока (≈ 95 ед.) шириной — камера отходит, чтобы она была видна целиком и в узком окне
    const cam = ctx.orbit.cam, hfov = cam ? 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) * cam.aspect) : 1;
    ctx.orbit.dist = Math.max(size.y * 3.6, size.x * 2.2, Math.min(260, (Math.max(95, size.x) / 2 + 6) / Math.tan(hfov / 2))); ctx.orbit.theta = Math.PI + 0.25; ctx.orbit.phi = 1.42;
    if (!actors.size) toast('У говорящих этого диалога нет модели. Выберите модель или скин персонажу во вкладке NPC.');
    if (pos >= 0) { applyActors(hist[pos]); boxText(); }
  }
  const actorOf = (sp) => actors.get(sp);
  function play(a, name) { const x = name && a.anims.find((y) => y.name === name); a.anim = x || a.talk || a.idle; a.after = null; a.t = 0; }
  function applyActors(step) {
    for (const a of new Set(actors.values())) { a.anim = a.idle; a.after = null; a.t = 0; a.emote = null; }
    idleLine = null; idleIn = 1.5;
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
    const cur = hist[pos];
    if (cur && !cur.end) {
      if (typingNow()) { finishTyping(); return; }                       // сначала дописать страницу
      if (pageIdx < pages.length - 1) { pageIdx++; pageT = 0; return; }  // следующая страница
      const ch = choicesOf(cur);
      if (ch.length && !choosing) { choosing = true; drawChoices(); return; }   // как в игре: после текста — ответы
      if (ch.length && choosing && !cur.chose) { go(ch[Math.min(sel, ch.length - 1)]); return; }
    }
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
      nameEl.textContent = ''; pages = []; textEl.innerHTML = `<i>${step.end}</i>`; textEl.style.display = '';
      choicesEl.replaceChildren(h('button', { class: 'btn', onclick: () => restart() }, icon('refresh', 12), 'Сначала'));
      nextBtn.disabled = pos >= hist.length - 1; return;
    }
    const w = app.dialogues.who(id, step.speaker);
    nameEl.textContent = w.name || ''; nameEl.style.color = w.color || '#aaa';
    pages = layout(parse(pickText(step.node.text))); pageIdx = 0; pageT = 0;
    const ch = choicesOf(step);
    choosing = !!step.chose; sel = Math.max(0, ch.indexOf(step.chose));
    if (choosing) { pageIdx = pages.length - 1; finishTyping(); }
    // текст — на голограмме; в окне он остаётся, только если ставить голограмму некуда (нет модели)
    boxText();
    drawChoices();
    nextBtn.disabled = false;
    nextBtn.textContent = ch.length && !step.chose ? 'Ответить' : (!ch.length && (step.node.next || END) === END && pos === hist.length - 1) ? 'Закончить' : 'Дальше';
  }
  function boxText() {
    const step = hist[pos]; if (!step || step.end) return;
    const holoOn = !!anchorActor();
    nameEl.style.display = textEl.style.display = holoOn ? 'none' : '';
    if (!holoOn) textEl.innerHTML = richText(pickText(step.node.text));
  }
  function drawChoices() {
    const step = hist[pos]; if (!step || step.end) return;
    const ch = choicesOf(step);
    choicesEl.replaceChildren(...(choosing ? ch : []).map((c, i) => h('button', { class: 'btn ds-choice' + (step.chose === c || (!step.chose && i === sel) ? ' on' : ''),
      onmouseenter: () => { if (!step.chose) { sel = i; drawChoices(); } }, onclick: () => { choosing = true; go(c); } },
      h('span', { class: 'ds-key' }, String(i + 1)), h('span', { innerHTML: richText(pickText(c.text)) }))));
  }
  /** Голограмма стоит над NPC разговора (в игре — над тем, с кем говорят, кто бы ни говорил реплику). */
  function anchorActor() { return actors.get('npc') || actors.values().next().value || null; }
  function drawHologram() {
    const step = hist[pos], a = anchorActor();
    holo.sprite.visible = !!(a && step);
    if (!holo.sprite.visible) return;
    holo.sprite.position.set(a.holder.position.x, a.top + 4, a.holder.position.z);   // + 0.25 блока, как табличка с именем
    if (step.end) {   // разговор кончился: табличка с именем или фраза покоя
      const w = app.dialogues.who(id, 'npc');
      const nameColor = parseInt(String(w.color || '#ffffff').replace('#', '').padEnd(6, '0').slice(0, 6), 16);
      if (idleLine) holo.set({ name: w.name || '', nameColor, chars: idleLine.chars.filter((c) => c.t <= idleLine.t) }, Math.floor(clock * 10));
      else holo.set({ name: w.name || '', nameColor, hint: 'ПКМ — поговорить' });
      return;
    }
    const w = app.dialogues.who(id, step.speaker);
    const name = step.speaker === 'narrator' ? '' : (w.name || '');
    const nameColor = step.speaker === 'narrator' || step.speaker === 'player' ? 0xaaaaaa : parseInt(String(w.color || '#aaaaaa').replace('#', '').padEnd(6, '0').slice(0, 6), 16);
    const ch = choosing ? choicesOf(step).map((c) => pickText(c.text).replaceAll('{name}', 'Игрок').replace(/\{[^}]*\}/g, '')) : [];
    const chars = page().chars.filter((c) => c.t <= pageT);
    const waiting = !typingNow() && !choosing;
    const selected = step.chose ? choicesOf(step).indexOf(step.chose) : sel;
    holo.set({ name, nameColor, chars, choices: ch, selected, next: waiting && Math.floor(clock / 0.4) % 2 === 0 }, Math.floor(clock * 10));
  }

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
    root.visible = false; box.style.display = 'none'; holo.sprite.visible = false;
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
    else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && choosing) { e.preventDefault(); const cur = hist[pos]; const n = cur && !cur.end ? choicesOf(cur).length : 0; if (n && !cur.chose) { sel = (sel + (e.key === 'ArrowUp' ? n - 1 : 1)) % n; drawChoices(); } }
    else if (/^[1-9]$/.test(e.key)) { const cur = hist[pos]; const ch = cur && !cur.end ? choicesOf(cur) : []; const c = ch[+e.key - 1]; if (c) { choosing = true; go(c); } }
  });

  /** Поведение NPC после разговора: фраза над головой (печатается, висит, гаснет) или поза покоя. */
  function idleStep(dt) {
    const a = anchorActor(); if (!a) return;
    const idle = app.dialogues.who(id, 'npc').idle || { lines: [], poses: [], every: 14 };
    if (idleLine) {
      idleLine.t += dt;
      const end = idleLine.chars.length ? idleLine.chars[idleLine.chars.length - 1].t : 0;
      if (idleLine.t > end && a.anim === a.talk && !idleLine.calm) { a.anim = a.idle; a.t = 0; idleLine.calm = true; }
      if (idleLine.t > end + idleHold(idleLine.chars.length)) { idleLine = null; idleIn = Math.max(2, idle.every / 4); }
      return;
    }
    if (!idle.lines.length && !idle.poses.length) return;
    if ((idleIn -= dt) > 0) return;
    // в игре — раз в idle-every секунд (±30%), здесь вчетверо чаще, чтобы не ждать
    idleIn = Math.max(2, idle.every / 4) * (0.7 + 0.6 * Math.random());
    const sayLine = idle.lines.length && (!idle.poses.length || Math.random() < 0.55);
    if (sayLine) {
      const text = idle.lines[Math.floor(Math.random() * idle.lines.length)];
      idleLine = { chars: (layout(parse(text))[0] || { chars: [] }).chars, t: 0 };
      if (a.talk) { a.anim = a.talk; a.t = 0; }
    } else {
      const name = idle.poses[Math.floor(Math.random() * idle.poses.length)], x = a.anims.find((y) => y.name === name);
      if (x) { a.anim = x; a.after = a.idle; a.t = 0; }
    }
  }

  /** Каждый кадр из цикла 3D-вида. Возвращает true, пока сцена жива (нужна перерисовка). */
  function update(dt) {
    if (!D) return false;
    clock += dt;
    if (typingNow()) pageT = Math.min(page().end, pageT + dt);
    if (hist[pos]?.end) idleStep(dt);
    drawHologram();
    const now = performance.now() / 1000;
    for (const a of new Set(actors.values())) {
      a.t += dt;
      const an = a.anim;
      let t = a.t;
      if (an) {
        if (an.loop === 'loop') t %= Math.max(0.05, an.length);
        else if (t > an.length) { if (an.loop === 'hold') t = an.length; else { a.anim = a.after || a.talk || a.idle; a.t = 0; t = 0; } }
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
