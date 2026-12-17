// Диалоги MoggersNpc во вкладке «NPC»: редактор узлов (реплики, ответы игрока, условия, действия) и проигрыватель.
// Формат узла — как в плагине (NpcData.java): speaker, emotion, pose, text {ru,en}, next, choices [{text, next, if, actions}],
// if [условия], else, actions. Проигрыватель идёт по диалогу так же, как NpcConversation: при входе в узел проверяются
// условия (не выполнены — переход в else, а без него в next), затем выполняются действия, потом показывается текст.
import { h } from './util.js';
import { icon } from './icons.js';
import { renderModel } from './render.js';
import { EMOTES, EMOTION_GESTURE, particleImage } from './particles.js';

export const END = 'end';
const COND_KINDS = ['flag', 'counter', 'item', 'perm'];
const ACTION_KINDS = ['flag', 'unflag', 'counter', 'give', 'take', 'sound', 'pose', 'emotion', 'command', 'end'];
const COUNTER_TEST = /^([A-Za-z0-9_.-]+)\s*(>=|<=|!=|=|>|<)\s*(-?\d+)$/;
const COUNTER_SET = /^([A-Za-z0-9_.-]+)\s*([+=-])\s*(-?\d+)$/;
const NAME = /^[A-Za-z0-9_.-]+$/;
export const COND_EXAMPLES = ['flag:met', '!flag:met', 'counter:visits>=3', 'item:ECHO_SHARD>=2', 'perm:moggers.vip'];
export const ACTION_EXAMPLES = ['flag:met', 'unflag:met', 'counter:visits+1', 'counter:visits=0', 'give:ECHO_SHARD*2', 'take:ECHO_SHARD', 'sound:minecraft:block.note_block.bell/1.2', 'pose:wave', 'emotion:happy', 'command:say {player}', 'end'];

export const pickText = (t) => (t && typeof t === 'object' ? t.ru ?? t['*'] ?? t.en ?? Object.values(t)[0] ?? '' : t ?? '');
export const list = (v) => (Array.isArray(v) ? v : v == null || v === '' ? [] : [v]).map(String);
const splitList = (s) => String(s || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);

/** Ошибки диалога — те же проверки, что у плагина при загрузке, плюс ссылки на узлы. */
export function dialogueProblems(id, d) {
  const out = [], nodes = d.nodes || {}, ids = Object.keys(nodes);
  const ref = (where, to) => { if (to && to !== END && !(to in nodes)) out.push(`Диалог «${id}», ${where}: нет реплики «${to}»`); };
  if (d.start && !(d.start in nodes)) out.push(`Диалог «${id}»: начало «${d.start}» не найдено`);
  for (const nid of ids) {
    const n = nodes[nid];
    ref(nid + ' → дальше', n.next); ref(nid + ' → иначе', n.else);
    list(n.if).forEach((c) => { const e = condError(c); if (e) out.push(`Диалог «${id}», ${nid}: ${e}`); });
    list(n.actions).forEach((a) => { const e = actionError(a); if (e) out.push(`Диалог «${id}», ${nid}: ${e}`); });
    (n.choices || []).forEach((c, i) => {
      ref(`${nid}, ответ ${i + 1}`, c.next);
      list(c.if).forEach((x) => { const e = condError(x); if (e) out.push(`Диалог «${id}», ${nid}, ответ ${i + 1}: ${e}`); });
      list(c.actions).forEach((x) => { const e = actionError(x); if (e) out.push(`Диалог «${id}», ${nid}, ответ ${i + 1}: ${e}`); });
    });
  }
  return out;
}
/** Условие узла или ответа при состоянии игрока { flags: Set, counters: {} }. item, perm и чужие условия — выполнены. */
export function condOk(state, c) {
  const raw = String(c).trim(), neg = raw.startsWith('!'), [kind, arg] = split(raw);
  let r = true;
  if (kind === 'flag') r = state.flags.has(arg);
  else if (kind === 'counter') { const m = arg.match(COUNTER_TEST); if (!m) return false; const v = state.counters[m[1]] || 0, n = +m[3]; r = { '>=': v >= n, '<=': v <= n, '>': v > n, '<': v < n, '!=': v !== n, '=': v === n }[m[2]]; }
  return neg !== r;
}
/** Применяет действие к состоянию (flag, unflag, counter); возвращает [вид, аргумент] — остальное решает вызывающий. */
export function doAction(state, a) {
  const [kind, arg] = split(String(a).trim());
  if (kind === 'flag') state.flags.add(arg);
  else if (kind === 'unflag') state.flags.delete(arg);
  else if (kind === 'counter') { const m = arg.match(COUNTER_SET); if (m) { const v = state.counters[m[1]] || 0, n = +m[3]; state.counters[m[1]] = m[2] === '+' ? v + n : m[2] === '-' ? v - n : n; } }
  return [kind, arg];
}
function split(s) { const c = s.replace(/^!/, '').trim(), i = c.indexOf(':'); return [i < 0 ? c : c.slice(0, i).toLowerCase(), i < 0 ? '' : c.slice(i + 1).trim()]; }
function condError(raw) {
  const [kind, arg] = split(String(raw).trim());
  if (!COND_KINDS.includes(kind)) return `условие «${raw}»: такого нет в плагине (есть ${COND_KINDS.join(', ')}; другие плагины добавляют свои)`;
  if (kind === 'flag' && !NAME.test(arg)) return `условие «${raw}»: имя флага — буквы, цифры, _ . -`;
  if (kind === 'counter' && !COUNTER_TEST.test(arg)) return `условие «${raw}»: пишется так: counter:имя>=3`;
  if (kind === 'perm' && !arg) return `условие «${raw}»: нужно право`;
  return null;
}
function actionError(raw) {
  const [kind, arg] = split(String(raw).trim());
  if (!ACTION_KINDS.includes(kind)) return `действие «${raw}»: такого нет в плагине (есть ${ACTION_KINDS.join(', ')})`;
  if ((kind === 'flag' || kind === 'unflag') && !NAME.test(arg)) return `действие «${raw}»: имя флага — буквы, цифры, _ . -`;
  if (kind === 'counter' && !COUNTER_SET.test(arg)) return `действие «${raw}»: пишется так: counter:имя+1`;
  if (['sound', 'pose', 'emotion', 'command'].includes(kind) && !arg) return `действие «${raw}»: нужен аргумент`;
  return null;
}

/** Переименовать узел и все ссылки на него. */
function renameNode(d, from, to) {
  if (!to || to === from || to in d.nodes || to === END) return false;
  const nodes = {};
  for (const [k, v] of Object.entries(d.nodes)) nodes[k === from ? to : k] = v;
  for (const n of Object.values(nodes)) {
    if (n.next === from) n.next = to;
    if (n.else === from) n.else = to;
    (n.choices || []).forEach((c) => { if (c.next === from) c.next = to; });
  }
  if (d.start === from) d.start = to;
  d.nodes = nodes;
  return true;
}
const freeId = (d, base = 'n') => { let i = Object.keys(d.nodes).length + 1; while ((base + i) in d.nodes) i++; return base + i; };

/**
 * Редактор узлов. ctx: { d, id, commit(full), sel_, datalist, emotions: [[value,title]], poses: [...], speakers: [[value,title]], play(nodeId) }
 */
export function nodeEditor(ctx) {
  const { d, commit, sel_ } = ctx;
  d.nodes ||= {};
  const ids = () => Object.keys(d.nodes);
  const targets = (none) => [...(none ? [['', none]] : []), ...ids().map((k) => [k, k]), [END, 'конец разговора']];
  const csv = (obj, key, title, listId) => h('input', { type: 'text', list: listId, value: list(obj[key]).join(', '), placeholder: title, title: title + ' — через запятую',
    onchange: (e) => { const v = splitList(e.target.value); if (v.length) obj[key] = v; else delete obj[key]; commit(); } });
  const textInputs = (obj, rows) => {
    const t = obj.text && typeof obj.text === 'object' ? obj.text : { ru: obj.text || '' };
    const set = (lang, v) => { obj.text = { ...(obj.text && typeof obj.text === 'object' ? obj.text : {}), [lang]: v }; if (!v) delete obj.text[lang]; commit(); };
    return [
      h(rows > 1 ? 'textarea' : 'input', { ...(rows > 1 ? { rows } : { type: 'text' }), value: t.ru ?? t['*'] ?? '', placeholder: 'Текст по-русски. Теги: {name} — имя игрока, {p} — пауза, {c:gold}цвет{/c}, {shake}дрожь{/shake}', onchange: (e) => set('ru', e.target.value) }),
      h('input', { type: 'text', class: 'npc-en', value: t.en ?? '', placeholder: 'English (необязательно)', onchange: (e) => set('en', e.target.value) }),
    ];
  };

  const card = (nid) => {
    const n = d.nodes[nid];
    n.choices ||= [];
    const isStart = (d.start || ids()[0]) === nid;
    const choiceEl = (c, i) => h('div', { class: 'npc-choice' },
      h('div', { class: 'row' }, h('span', { class: 'hint' }, `${i + 1}.`), ...textInputs(c, 1).slice(0, 1),
        h('span', { class: 'hint' }, '→'), sel_(c.next || END, targets(), (v) => { c.next = v; commit(); }, { title: 'Куда ведёт ответ' }),
        h('button', { class: 'btn', title: 'Удалить ответ', onclick: () => { n.choices.splice(i, 1); if (!n.choices.length) delete n.choices; commit(true); } }, icon('trash', 12))),
      h('div', { class: 'row' }, textInputs(c, 1)[1], csv(c, 'if', 'показывать, если', 'npc-conds'), csv(c, 'actions', 'при выборе', 'npc-actions')));
    return h('div', { class: 'npc-node' + (isStart ? ' start' : '') },
      h('div', { class: 'row' },
        h('input', { type: 'text', class: 'npc-nid', value: nid, title: 'Имя реплики (a-z, 0-9, _). Ссылки на неё переименуются', onchange: (e) => { if (!renameNode(d, nid, e.target.value.trim())) e.target.value = nid; commit(true); } }),
        isStart ? h('span', { class: 'npc-badge' }, 'начало') : h('button', { class: 'btn', title: 'Сделать началом разговора', onclick: () => { d.start = nid; commit(true); } }, 'начало'),
        sel_(n.speaker || 'npc', ctx.speakers, (v) => { if (v === 'npc') delete n.speaker; else n.speaker = v; commit(); }, { title: 'Кто говорит' }),
        sel_(n.emotion || 'neutral', ctx.emotions, (v) => { if (v === 'neutral') delete n.emotion; else n.emotion = v; commit(); }, { title: 'Эмоция: портрет, жест и частицы над головой' }),
        h('input', { type: 'text', list: 'npc-poses', value: n.pose || '', placeholder: 'поза', title: 'Жест NPC на этой реплике', onchange: (e) => { n.pose = e.target.value.trim(); if (!n.pose) delete n.pose; commit(); } }),
        h('button', { class: 'btn', title: 'Проиграть диалог с этой реплики', onclick: () => ctx.play(nid) }, icon('play', 12)),
        h('button', { class: 'btn', title: 'Удалить реплику', onclick: () => { delete d.nodes[nid]; if (d.start === nid) delete d.start; commit(true); } }, icon('trash', 12))),
      ...textInputs(n, 2),
      h('div', { class: 'row' },
        h('label', null, 'Условие'), csv(n, 'if', 'flag:met, counter:visits>=3…', 'npc-conds'),
        h('span', { class: 'hint' }, 'иначе'), sel_(n.else || '', targets('— дальше —'), (v) => { if (v) n.else = v; else delete n.else; commit(); }, { title: 'Куда идти, если условие не выполнено (без «иначе» — в «дальше»)' })),
      h('div', { class: 'row' }, h('label', null, 'Действия'), csv(n, 'actions', 'flag:met, counter:visits+1, give:ECHO_SHARD*2…', 'npc-actions')),
      n.choices.length ? null : h('div', { class: 'row' }, h('label', null, 'Дальше'), sel_(n.next || END, targets(), (v) => { n.next = v; commit(); }, { title: 'Следующая реплика (если нет ответов)' })),
      ...n.choices.map(choiceEl),
      h('div', { class: 'wrap' },
        n.choices.length < 4 ? h('button', { class: 'btn', title: 'Ответ игрока (до 4)', onclick: () => { n.choices.push({ text: { ru: '' }, next: n.next || END }); commit(true); } }, icon('plus', 12), 'Ответ игрока') : null,
        h('button', { class: 'btn', title: 'Новая реплика после этой', onclick: () => { const k = freeId(d); d.nodes[k] = { text: { ru: '' }, next: n.choices.length ? END : n.next || END }; if (!n.choices.length) n.next = k; commit(true); } }, icon('plus', 12), 'Реплика после')));
  };
  if (!ids().length) d.nodes.n1 = { text: { ru: '' }, next: END };
  return [
    ctx.datalist('npc-conds', COND_EXAMPLES), ctx.datalist('npc-actions', ACTION_EXAMPLES),
    h('div', { class: 'hint' }, 'Реплики с ответами игрока, условиями (flag, counter, item, perm; «!» — «не») и действиями (flag/unflag, counter, give/take, sound, pose, emotion, command, end). Действия выполняются, когда реплика показывается; у ответа — когда его выбрали.'),
    ...ids().map(card),
    h('div', { class: 'wrap' }, h('button', { class: 'btn', onclick: () => { d.nodes[freeId(d)] = { text: { ru: '' }, next: END }; commit(true); } }, icon('plus', 13), 'Реплика')),
  ];
}

/* ---------- проигрыватель ---------- */
const COLORS = { black: '#000', dark_blue: '#00a', dark_green: '#0a0', dark_aqua: '#0aa', dark_red: '#a00', dark_purple: '#a0a', gold: '#fa0', gray: '#aaa', dark_gray: '#555', blue: '#55f', green: '#5f5', aqua: '#5ff', red: '#f55', light_purple: '#f5f', yellow: '#ff5', white: '#fff' };
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
/** Текст реплики с тегами плагина → HTML. */
export function richText(text, player = 'Игрок') {
  let html = esc(String(text || ''))
    .replace(/\{name\}|\{player\}/g, esc(player)).replace(/\{p\}/g, ' ').replace(/\{br\}/g, '<br>')
    .replace(/\{c:([#\w]+)\}/g, (_, c) => `<span style="color:${COLORS[c] || (/^#[0-9a-f]{3,6}$/i.test(c) ? c : '#fff')}">`).replace(/\{\/c\}/g, '</span>')
    .replace(/\{shake\}/g, '<span class="npc-shake">').replace(/\{\/shake\}/g, '</span>')
    .replace(/\{[^}]*\}/g, '');
  const open = (html.match(/<span/g) || []).length - (html.match(/<\/span>/g) || []).length;
  return html + '</span>'.repeat(Math.max(0, open));
}

/**
 * Проигрыватель: модель говорящего (поза, жест эмоции, частицы над головой), имя, текст, ответы.
 * ctx: { d, title, who(speaker) → { name, color, model: Promise<{doc, anims}>|null }, flags?: флаги игрока в начале разговора,
 *        plugin?(условие) → true/false для условий других плагинов (по умолчанию выполнены) }
 */
export function dialoguePlayer(ctx) {
  const SIZE = 180;
  const canvas = h('canvas', { width: SIZE, height: SIZE, class: 'npc-stage' });
  const g = canvas.getContext('2d');
  const nameEl = h('b', { class: 'npc-say-name' }), textEl = h('div', { class: 'npc-say-text' }), choicesEl = h('div', { class: 'npc-say-choices' });
  const stateEl = h('div', { class: 'hint npc-say-state' });
  const state = { flags: new Set(), counters: {}, log: [] };
  let node = null, model = null, anim = null, base = null, t0 = performance.now(), frame = null, particles = [], emote = null, lastEmit = 0, ended = false;

  const test = (c) => {
    const raw = String(c).trim(), neg = raw.startsWith('!'), [kind, arg] = split(raw);
    let r = true;
    if (kind === 'flag') r = state.flags.has(arg);
    else if (kind === 'counter') { const m = arg.match(COUNTER_TEST); if (!m) return false; const v = state.counters[m[1]] || 0, n = +m[3]; r = { '>=': v >= n, '<=': v <= n, '>': v > n, '<': v < n, '!=': v !== n, '=': v === n }[m[2]]; }
    else r = kind === 'item' || kind === 'perm' || !ctx.plugin ? true : ctx.plugin(raw.replace(/^!/, ''));   // item и perm выполнены; условия других плагинов — как скажет ctx.plugin, иначе выполнены
    return neg !== r;
  };
  const run = (actions) => {
    for (const a of list(actions)) {
      const [kind, arg] = split(String(a).trim());
      if (kind === 'flag') state.flags.add(arg);
      else if (kind === 'unflag') state.flags.delete(arg);
      else if (kind === 'counter') { const m = arg.match(COUNTER_SET); if (m) { const v = state.counters[m[1]] || 0, n = +m[3]; state.counters[m[1]] = m[2] === '+' ? v + n : m[2] === '-' ? v - n : n; } }
      else if (kind === 'pose') play(arg);
      else if (kind === 'emotion') setEmotion(arg);
      else if (kind === 'end') { finish('Разговор закончен действием end'); return true; }
      else state.log.push(a);
    }
    return false;
  };
  const showState = () => {
    const f = [...state.flags].join(', '), c = Object.entries(state.counters).map(([k, v]) => `${k}=${v}`).join(', ');
    stateEl.textContent = [f && 'флаги: ' + f, c && 'счётчики: ' + c, state.log.length ? 'действия: ' + state.log.slice(-3).join(', ') : ''].filter(Boolean).join(' · ') || 'Флагов и счётчиков пока нет — проигрыватель начинает как новый игрок.';
  };

  function finish(msg) {
    ended = true; node = null; choicesEl.replaceChildren(
      h('button', { class: 'btn primary', title: 'Тот же игрок подходит снова: флаги и счётчики сохраняются, как в игре', onclick: () => restart(null, true) }, icon('play', 12), 'Поговорить снова'),
      h('button', { class: 'btn', title: 'Как новый игрок: флаги и счётчики сбрасываются', onclick: () => restart() }, icon('refresh', 12), 'Сначала'));
    textEl.innerHTML = `<i>${esc(msg || 'Конец разговора')}</i>`; nameEl.textContent = ''; emote = null; play(null); showState();
  }
  function enter(id) {
    for (let jumps = 0; jumps < 32; jumps++) {
      if (!id || id === END || !ctx.d.nodes[id]) return finish();
      const n = ctx.d.nodes[id];
      if (!list(n.if).every(test)) { id = n.else || n.next || END; continue; }
      node = n;
      if (run(n.actions)) return;
      return show(n);
    }
    finish('32 перехода подряд без текста — плагин здесь тоже остановит разговор');
  }
  function show(n) {
    const who = ctx.who(n.speaker || 'npc');
    nameEl.textContent = who.name; nameEl.style.color = who.color || '#aaa';
    textEl.innerHTML = richText(pickText(n.text));
    setModel(who.model);
    setEmotion(n.emotion || 'neutral', !n.pose);
    if (n.pose) play(n.pose);
    const ch = (n.choices || []).filter((c) => list(c.if).every(test));
    choicesEl.replaceChildren(...(ch.length
      ? ch.map((c) => h('button', { class: 'btn npc-say-choice', onclick: () => { if (run(c.actions)) return; enter(c.next || END); } }, h('span', { innerHTML: richText(pickText(c.text)) })))
      : [h('button', { class: 'btn primary', onclick: () => enter(n.next || END) }, (n.next || END) === END ? 'Закончить' : 'Дальше')]));
    showState();
  }
  function setModel(p) {
    if (p === undefined) return;   // игрок и рассказчик: на сцене остаётся NPC
    if (!p) { model = null; return; }
    if (model && model.src === p) return;
    const mine = { src: p, data: null }; model = mine; frame = null;
    p.then((m) => { if (model === mine) { mine.data = m; base = m && (m.anims.find((a) => a.name === 'talk') || m.anims.find((a) => a.name === 'idle')) || null; if (!anim) anim = base; t0 = performance.now(); } }).catch(() => {});
  }
  function play(name) {
    const m = model && model.data;
    const a = name && m ? m.anims.find((x) => x.name === name) : null;
    anim = a || base; t0 = performance.now();
  }
  function setEmotion(name, gesture) {
    const g = EMOTION_GESTURE[name];
    emote = g ? EMOTES[g].fx : null; lastEmit = -1e9;
    if (gesture && g) play(g);
  }
  function restart(from, keep) {
    ended = false; particles = []; anim = null;
    if (!keep) { state.flags = new Set(ctx.flags || []); state.counters = {}; state.log = []; }
    enter(from || ctx.d.start || Object.keys(ctx.d.nodes || {})[0]);
  }

  // кадр: модель программным рендером + частицы эмоции в 2D
  const PX = SIZE * 0.42;   // пикселей на блок (модель ~2 блока в 85% кадра)
  function emit(kind, count, s, speed) {
    const spr = particleImage(kind); if (!spr) return;
    const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
    for (let i = 0; i < Math.max(1, count); i++) {
      const life = spr.kind.life[0] + Math.random() * (spr.kind.life[1] - spr.kind.life[0]);
      particles.push({ spr, x: SIZE / 2 + gauss() * s * PX, y: SIZE * 0.1 + gauss() * s * 0.5 * PX, vx: gauss() * speed * 20 * PX, vy: gauss() * speed * 20 * PX, age: 0, life, size: spr.kind.size * PX * (0.8 + Math.random() * 0.4), hue: spr.kind.rainbow ? Math.floor(Math.random() * 360) : null });
    }
  }
  let last = performance.now(), raf = 0;
  function tick(now) {
    if (!canvas.isConnected) { cancelAnimationFrame(raf); return; }
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    g.fillStyle = '#20252c'; g.fillRect(0, 0, SIZE, SIZE);
    const m = model && model.data;
    if (m) {
      let t = (now - t0) / 1000;
      if (anim && anim.loop !== 'loop' && t > anim.length) { if (anim.loop === 'hold') t = anim.length; else { anim = base; t0 = now; t = 0; } }
      else if (anim && anim.loop === 'loop') t %= Math.max(0.05, anim.length);
      const r = renderModel(m.doc, { yaw: 25, pitch: 80, size: SIZE, anim, time: t, frame });
      if (!frame) { const idle = renderModel(m.doc, { yaw: 25, pitch: 80, size: SIZE }); frame = { ...idle.frame, k: idle.frame.k * 0.74, cy: idle.frame.cy + 6 }; }
      const img = new ImageData(new Uint8ClampedArray(r.data), r.width, r.height);
      const tmp = tick.c || (tick.c = document.createElement('canvas')); tmp.width = r.width; tmp.height = r.height; tmp.getContext('2d').putImageData(img, 0, 0);
      g.drawImage(tmp, 0, 0);
    }
    if (emote && !ended) {
      const [kind, count, s, speed, every] = emote, sec = now / 1000;
      if (lastEmit < 0 || (every && sec - lastEmit >= every / 20)) { emit(kind, count, s, speed); lastEmit = sec; }
      if (!every && lastEmit > 0 && sec - lastEmit > 0) emote = null;
    }
    particles = particles.filter((p) => {
      p.age += dt; if (p.age >= p.life) return false;
      const k = p.spr.kind;
      if (k.grav) p.vy += k.grav * PX * dt;
      if (k.drag) { const f = Math.pow(k.drag, dt * 20); p.vx *= f; p.vy *= f; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const x = p.age / p.life, sz = p.size * (k.grow ? 1 + (k.grow - 1) * x : 1);
      g.globalAlpha = (k.alpha ?? 1) * (k.fade ? 1 - x : Math.min(1, (1 - x) / 0.3));
      if (p.hue != null) { g.filter = `hue-rotate(${p.hue}deg) saturate(3)`; }
      g.imageSmoothingEnabled = false; g.drawImage(p.spr.img, p.x - sz / 2, p.y - sz / 2, sz, sz);
      g.filter = 'none'; g.globalAlpha = 1;
      return true;
    });
  }
  raf = requestAnimationFrame(tick);

  const el = h('div', { class: 'npc-player' },
    h('div', { class: 'npc-player-top' }, canvas,
      h('div', { class: 'npc-say' }, nameEl, textEl, choicesEl)),
    h('div', { class: 'row' }, h('button', { class: 'btn', title: 'Начать разговор заново (флаги и счётчики сбрасываются)', onclick: () => restart() }, icon('refresh', 12), 'Сначала'), stateEl));
  return { el, start: restart };
}
