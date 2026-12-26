// Вкладка «Звуки»: звуки мобов из Minecraft. Каждый звук — несколько событий игры одновременно, со своей высотой,
// громкостью и задержкой (список — sounds/vanilla.json, составляет tools/vanilla_sounds.py). Имя звука = имя анимации.
// Сами .ogg принадлежат Mojang и не публикуются: редактор берёт их из public/vanilla (копирует из клиента
// node tools/extract-vanilla-sounds.mjs), поэтому слушать можно только в локальном редакторе.
// С галочкой «Звук в анимациях» при запуске анимации играет звук с её именем (или общий: атака, урон, смерть, фон).
import { app, bus, store } from './state.js';
import { h, toast } from './util.js';
import { icon } from './icons.js';

const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';
/** Имена моделей в редакторе, которые отличаются от имён в плагине. */
const ALIAS = { my_zombie: 'sculk_zombie', my_skeleton: 'sculk_skeleton', warden_beast: 'sculk_beast' };
/** Подписи звуков; остальные показываются именем анимации. */
const LABEL = { ambient: 'Фон', hurt: 'Урон', death: 'Смерть', attack: 'Атака', aim: 'Прицел', fire: 'Выстрел', charge: 'Замах', dash: 'Рывок', recover: 'Передышка',
  smash: 'Крушение', cast: 'Заклинание', summon: 'Призыв', blink: 'Телепорт', melee: 'Удар', jump: 'Прыжок', spawn: 'Появление', emerge: 'Выход из земли', mine: 'Копает', build: 'Строит',
  listen: 'Слушает', heard: 'Услышал', search: 'Ищет', alert: 'Опасность', heartbeat: 'Сердце', roar: 'Рёв', step: 'Шаг', walk: 'Ходьба', run: 'Бег', turn_left: 'Поворот влево', turn_right: 'Поворот вправо', run_front: 'Бег: передние', run_rear: 'Бег: задние', run_breath: 'Дыхание на бегу',
  tail_strike: 'Мах хвостом', tail_stab: 'Укол хвостом', tail_slam: 'Удар хвостом сверху', tail_spin: 'Вертушка', tail_rattle: 'Гремит иглами', tail_flick: 'Щелчок хвостом', shrug: 'Встряска', idle: 'Покой', cough: 'Кашель', reach: 'Тянется', panic: 'Паника', look: 'Поднимает взгляд', cower: 'Сжимается', grab: 'Хватает', scream: 'Крик', stumble: 'Спотыкается', pain: 'Боль в голове', moan: 'Стон', tear: 'Вырывается', struggle: 'Разрываются', argue: 'Ссорятся', burrow: 'Уходит в землю' };
/** Звуки циклов (шаги, дыхание в покое): повторяются каждый цикл анимации, слой звучит в свой момент цикла (касание лапы). */
const GAIT = /^(walk|run|turn_left|turn_right|idle|panic)$/;
/** Если у анимации нет своего звука — общий по типу. */
const EVENT_OF = [[/death/, 'death'], [/hurt|exposed/, 'hurt'], [/attack|melee|strike|swipe|slam|smash/, 'attack'], [/idle/, 'ambient']];

export function soundPanel() {
  let data = null, files = null, error = null, lastAnim = null, playing = [];
  const mine = h('div'), all = h('div'), note = h('div', { class: 'hint' });
  const vol = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: store.get('sound.volume', 0.8), oninput: () => store.set('sound.volume', +vol.value), style: { width: '110px' } });
  const auto = h('input', { type: 'checkbox', checked: store.get('sound.anim', true), onchange: () => store.set('sound.anim', auto.checked) });
  const el = h('div', { class: 'pad' },
    h('div', { class: 'row', style: { gap: '14px', flexWrap: 'wrap' } },
      h('label', { class: 'row', style: { gap: '6px' }, title: 'Играть звук моба, когда в 3D запускается его анимация' }, auto, 'Звук в анимациях'),
      h('label', { class: 'row', style: { gap: '6px' } }, icon('sound', 14), vol)),
    mine, h('div', { class: 'sect' }, 'Все мобы'), all, note);

  const enc = (rel) => rel.split('/').map(encodeURIComponent).join('/');
  const label = (ev) => LABEL[ev] || ev;
  const describe = (layers) => layers.map((l) => `${l.s} ×${l.p}${l.v !== 1 ? ` громк. ${l.v}` : ''}${l.d ? ` через ${l.d} с` : ''}`).join('\n');
  function play(layers) {
    if (!files) { toast('Звуки Minecraft не публикуются на сайте: послушать можно в локальном редакторе (node tools/extract-vanilla-sounds.mjs)'); return; }
    playing.forEach((a) => a.pause()); playing = [];
    for (const l of layers) sample(l, l.d);
  }
  function sample(l, delay = 0) {
    const list = files[l.s]; if (!list || !list.length) return;
    const total = list.reduce((s, f) => s + f.w, 0); let r = Math.random() * total, f = list[0];
    for (const x of list) { r -= x.w; if (r <= 0) { f = x; break; } }
    const a = new Audio(BASE + 'vanilla/sounds/' + enc(f.f) + '.ogg');
    a.preservesPitch = false; a.mozPreservesPitch = false; a.webkitPreservesPitch = false;
    a.playbackRate = Math.min(4, Math.max(0.25, l.p * f.p)); a.volume = Math.min(1, l.v * f.v * +vol.value);
    if (playing.length > 24) playing.shift();
    playing.push(a); setTimeout(() => a.play().catch(() => {}), (delay || 0) * 1000);
  }
  let gait = 0;
  function walkSound(a, layers) {
    const id = ++gait; let prev = -1;
    const frame = () => {
      if (id !== gait || !app.anim.on || !app.anim.playing || app.docs.mob.anim !== a || app.tab !== 'mob' || !auto.checked) return;
      const t = app.anim.time;
      for (const l of layers) if (t >= prev ? l.d > prev && l.d <= t : l.d > prev || l.d <= t) sample(l);
      prev = t; requestAnimationFrame(frame);
    };
    frame();
  }
  const mobId = () => { const n = app.docs.mob.name; const id = ALIAS[n] || n; return data && data.mobs[id] ? id : null; };
  const buttons = (id, big) => Object.entries(data.mobs[id].sounds).map(([ev, layers]) =>
    h('button', { class: 'btn' + (big ? '' : ' small'), title: `${data.mobs[id].name}: ${label(ev)}\n${describe(layers)}`, onclick: () => play(layers) }, icon('play', 11), label(ev)));

  function render() {
    if (error) { mine.replaceChildren(h('div', { class: 'hint' }, error)); all.replaceChildren(); return; }
    if (!data) return;
    const id = mobId();
    mine.replaceChildren(
      h('div', { class: 'sect' }, id ? `Звуки моба: ${data.mobs[id].name}` : 'Звуки открытого моба'),
      id ? h('div', { class: 'row', style: { gap: '6px', flexWrap: 'wrap' } }, ...buttons(id, true))
        : h('div', { class: 'hint' }, `Для модели «${app.docs.mob.name}» звуков нет. Звуки есть у мобов плагина — откройте их из библиотеки.`));
    all.replaceChildren(...Object.keys(data.mobs).map((m) => h('div', { class: 'row', style: { gap: '6px', margin: '3px 0', flexWrap: 'wrap' } },
      h('b', { style: { width: '120px', fontWeight: m === id ? 700 : 400, color: m === id ? 'var(--accent, #29dfeb)' : '' } }, data.mobs[m].name), ...buttons(m, false))));
    note.textContent = files
      ? 'Звуки из Minecraft: каждый — несколько звуков игры с другой высотой и задержкой (наведите на кнопку, чтобы увидеть состав). Файлы взяты из вашего клиента.'
      : 'Звуки собраны из звуков Minecraft. Сами файлы игры принадлежат Mojang и на сайт не выкладываются — слушать можно в локальном редакторе после node tools/extract-vanilla-sounds.mjs. Состав каждого звука — во всплывающей подсказке кнопки.';
  }

  // звук при запуске анимации: свой по имени анимации, иначе общий по типу
  bus.on('anim', () => {
    const doc = app.docs.mob, a = app.anim.on && app.anim.playing ? doc.anim : null, key = a ? a.id : null;
    if (key && key !== lastAnim && auto.checked && app.tab === 'mob' && files) {
      const id = mobId(), snd = id && data.mobs[id].sounds, rule = EVENT_OF.find(([re]) => re.test(a.name));
      const ev = snd && (snd[a.name] ? a.name : rule && rule[1]);
      if (ev && GAIT.test(ev)) walkSound(a, snd[ev]); else if (ev && snd[ev]) play(snd[ev]);
    }
    lastAnim = key;
  });
  bus.on('doc', () => render());
  bus.on('tab', () => render());
  const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
  get(BASE + 'sounds/vanilla.json').then((d) => { data = d; render(); }, () => { error = 'Нет списка звуков sounds/vanilla.json (его пишет python tools/vanilla_sounds.py).'; render(); });
  get(BASE + 'vanilla/sound_events.json').then((d) => { files = d; render(); }, () => {});
  return el;
}
