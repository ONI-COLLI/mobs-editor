// Вкладка «Звуки»: звуки мобов из папки sounds/ (синтез — tools/sfx.mjs, список — sounds/index.json).
// Сверху — звуки открытого моба, ниже — все мобы. С галочкой «Звук в анимациях» при запуске анимации атаки, урона или смерти
// играет подходящий звук открытого моба.
import { app, bus, store } from './state.js';
import { h } from './util.js';
import { icon } from './icons.js';

const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';
/** Имена моделей в редакторе, которые отличаются от имён в плагине. */
const ALIAS = { my_zombie: 'sculk_zombie', my_skeleton: 'sculk_skeleton' };
/** Какой звук играть для анимации с таким именем. */
const EVENT_OF = [[/death/, 'death'], [/hurt|exposed/, 'hurt'], [/attack|melee|strike|swipe|slam|smash|fire|sonic|throw|charge|cast|spit|pulse|detonate|dash|leap|aim/, 'attack'], [/idle|spawn|emerge|warn|alert|listen|scream|rage|enrage|warcry/, 'ambient']];

export function soundPanel() {
  let index = null, error = null, lastAnim = null, playing = null;
  const mine = h('div'), all = h('div'), note = h('div', { class: 'hint' });
  const vol = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: store.get('sound.volume', 0.8), oninput: () => store.set('sound.volume', +vol.value), style: { width: '110px' } });
  const auto = h('input', { type: 'checkbox', checked: store.get('sound.anim', true), onchange: () => store.set('sound.anim', auto.checked) });
  const el = h('div', { class: 'pad' },
    h('div', { class: 'row', style: { gap: '14px', flexWrap: 'wrap' } },
      h('label', { class: 'row', style: { gap: '6px' }, title: 'Играть звук моба, когда в 3D запускается анимация атаки, урона или смерти' }, auto, 'Звук в анимациях'),
      h('label', { class: 'row', style: { gap: '6px' } }, icon('sound', 14), vol)),
    mine, h('div', { class: 'sect' }, 'Все мобы'), all, note);

  const url = (rel) => BASE + 'sounds/' + rel.split('/').map(encodeURIComponent).join('/');
  function play(rel) {
    if (playing) playing.pause();
    playing = new Audio(url(rel)); playing.volume = +vol.value;
    playing.play().catch(() => {});
  }
  const mobId = () => { const n = app.docs.mob.name; const id = ALIAS[n] || n; return index && index.mobs[id] ? id : null; };
  const buttons = (id, big) => Object.entries(index.mobs[id].sounds).map(([ev, rel]) =>
    h('button', { class: 'btn' + (big ? '' : ' small'), title: `${index.mobs[id].name}: ${index.events[ev] || ev}`, onclick: () => play(rel) }, icon('play', 11), big ? (index.events[ev] || ev) : (index.events[ev] || ev).split(' ')[0]));

  function render() {
    if (error) { mine.replaceChildren(h('div', { class: 'hint' }, error)); all.replaceChildren(); return; }
    if (!index) return;
    const id = mobId();
    mine.replaceChildren(
      h('div', { class: 'sect' }, id ? `Звуки моба: ${index.mobs[id].name}` : 'Звуки открытого моба'),
      id ? h('div', { class: 'row', style: { gap: '6px', flexWrap: 'wrap' } }, ...buttons(id, true))
        : h('div', { class: 'hint' }, `Для модели «${app.docs.mob.name}» своих звуков нет. Звуки есть у мобов плагина — откройте их из библиотеки.`));
    all.replaceChildren(...Object.keys(index.mobs).map((m) => h('div', { class: 'row', style: { gap: '6px', margin: '3px 0', flexWrap: 'wrap' } },
      h('b', { style: { width: '120px', fontWeight: m === id ? 700 : 400, color: m === id ? 'var(--accent, #29dfeb)' : '' } }, index.mobs[m].name), ...buttons(m, false))));
    note.textContent = 'Звуки синтезированы для каждого моба (tools/sfx.mjs). В игре их проигрывает MythicMobs из ресурспака.';
  }

  // звук при запуске анимации
  bus.on('anim', () => {
    const doc = app.docs.mob, a = app.anim.on && app.anim.playing ? doc.anim : null, key = a ? a.id : null;
    if (key && key !== lastAnim && auto.checked && app.tab === 'mob') {
      // свой звук у анимации с тем же именем (aim, charge, smash…), иначе общий по типу (атака, урон, смерть, фон)
      const id = mobId(), snd = id && index.mobs[id].sounds, rule = EVENT_OF.find(([re]) => re.test(a.name));
      const ev = snd && (snd[a.name] ? a.name : rule && rule[1]);
      if (ev && snd[ev]) play(snd[ev]);
    }
    lastAnim = key;
  });
  bus.on('doc', () => render());
  bus.on('tab', () => render());
  fetch(url('index.json'), { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((d) => { index = d; render(); }, () => { error = 'Звуки не найдены: нет папки sounds/ (её создаёт node tools/sfx.mjs).'; render(); });
  return el;
}
