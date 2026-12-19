// Раздел «Данжи»: постройки MoggersAbyss по группам — описание прохождения (dungeonguide.js), где искать, NPC и 3D-модель.
import { h } from '../util.js';
import { icon } from '../icons.js';
import { structurePanel } from '../structpanel.js';
import { GROUPS, GUIDE, MISSING_KEYS } from '../dungeonguide.js';
import { STORY_BUNDLE, STORY_PLACES } from '../npcstory.js';
import { pickText } from '../npcdialog.js';

const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';
/** Какие NPC стоят в постройке: по началу описания места в STORY_PLACES. */
const NPC_AT = {
  station: ['Станция «Узел»'], archive: ['Архив Хранителей'], village: ['Сохранившаяся деревня', 'Деревня'],
  mine: ['Заброшенная шахта'], graveyard: ['Кладбище хранителей'], gateway: ['Застава у шлюза'],
};

/** host: { route(sub), npc(cid) } */
export function dungeonPage(host) {
  const side = h('aside', { class: 'sx-side' }, h('div', { class: 'hint sx-empty' }, 'Загрузка…'));
  const article = h('div', { class: 'sx-article' });
  const viewer = structurePanel({ only: 'station' });
  const box = h('div', { class: 'sx-viewer' }, viewer);
  const main = h('section', { class: 'sx-main sx-dungeon' }, article, box);
  let lab = null;   // лаборатория: вместо просмотра блоков — прохождение от первого лица
  const el = h('div', { class: 'page sx-split' }, h('div', { class: 'sx-side-wrap' }, side), main);
  let index = null, cur = null, wanted = null;

  fetch(BASE + 'structures/index.json').then((r) => r.json()).then((j) => { index = j; renderSide(); show(wanted); })
    .catch(() => side.replaceChildren(h('div', { class: 'hint sx-empty' }, 'Нет данных построек.')));

  const byId = (id) => index?.structures.find((s) => s.id === id);
  function renderSide() {
    if (!index) return;
    side.replaceChildren(...GROUPS.map((g) => {
      const items = index.structures.filter((s) => (GUIDE[s.id]?.group || 'nature') === g.id)
        .sort((a, b) => Object.keys(GUIDE).indexOf(a.id) - Object.keys(GUIDE).indexOf(b.id));
      const extra = g.id === 'keys' ? MISSING_KEYS.map((k) => h('div', { class: 'sx-item sx-item-off', title: k.note },
        h('span', { class: 'sx-key', style: { background: k.color } }), h('span', { class: 'sx-item-text' }, h('b', null, k.name), h('small', null, k.note)))) : [];
      if (!items.length && !extra.length) return null;
      return h('div', { class: 'sx-group' }, h('div', { class: 'sx-group-title' }, g.title, h('em', null, items.length)), h('div', { class: 'sx-group-note' }, g.note),
        ...items.map((s) => {
          const G = GUIDE[s.id] || {};
          return h('button', { class: 'sx-item' + (s.id === cur ? ' active' : ''), onclick: () => host.route(s.id) },
            G.key ? h('span', { class: 'sx-key', style: { background: G.key.color } }) : h('span', { class: 'sx-ico' }, icon('tower', 15)),
            h('span', { class: 'sx-item-text' }, h('b', null, s.title), h('small', null, G.key ? G.key.name : `${s.variants.length} вар.`)));
        }), ...extra);
    }).filter(Boolean));
  }

  function npcsAt(id) {
    const keys = NPC_AT[id] || [];
    return Object.keys(STORY_PLACES).filter((cid) => keys.some((k) => (STORY_PLACES[cid][0] || '').startsWith(k)) && STORY_BUNDLE.characters[cid]);
  }

  function show(id) {
    wanted = id;
    if (!index) return;
    const s = byId(id) || byId('station') || index.structures[0];
    cur = s.id; renderSide();
    const G = GUIDE[s.id] || {}, npcs = npcsAt(s.id), v = s.variants[0];
    article.replaceChildren(...[
      h('div', { class: 'sx-crumb' }, (GROUPS.find((g) => g.id === (G.group || 'nature')) || {}).title || ''),
      h('h1', null, s.title, G.key ? h('span', { class: 'sx-keytag', style: { borderColor: G.key.color, color: G.key.color } }, h('span', { class: 'sx-key', style: { background: G.key.color } }), G.key.name) : null),
      G.summary ? h('p', { class: 'sx-lead' }, G.summary) : h('p', { class: 'sx-lead' }, s.note),
      G.steps ? h('ol', { class: 'sx-steps' }, ...G.steps.map(([t, d]) => h('li', null, h('b', null, t), h('span', null, d)))) : null,
      h('div', { class: 'sx-facts' },
        G.danger ? h('div', { class: 'sx-factbox danger' }, h('b', null, 'Опасность'), G.danger) : null,
        G.reward ? h('div', { class: 'sx-factbox reward' }, h('b', null, 'Награда'), G.reward) : null,
        h('div', { class: 'sx-factbox' }, h('b', null, 'Где искать'), s.where),
        G.tips ? h('div', { class: 'sx-factbox' }, h('b', null, 'Заметки'), G.tips) : null,
        h('div', { class: 'sx-factbox' }, h('b', null, 'Постройка'), `${s.note} Размер ${v.size[0]} × ${v.size[2]}, высота ${v.size[1]}.`, h('div', { class: 'hint' }, 'Код: ', h('code', null, s.source)))),
      npcs.length ? h('div', { class: 'sx-npcs' }, h('b', null, 'NPC здесь'), ...npcs.map((cid) => h('button', { class: 'sx-chip link', onclick: () => host.npc(cid) },
        icon('npc', 12), pickText(STORY_BUNDLE.characters[cid].name)))) : null,
    ].filter(Boolean));
    main.scrollTop = 0;
    const play = s.id === 'lab'; box.classList.toggle('lab-host', play); lab?.pause();
    if (!play) { box.replaceChildren(viewer); main.append(box); viewer.show(s.id); return; }
    main.prepend(box);
    if (lab) box.replaceChildren(lab);
    else import('../lab/game.js').then((m) => { lab ||= m.labView(); if (cur === 'lab') box.replaceChildren(lab); }).catch((e) => box.replaceChildren(h('div', { class: 'hint sx-empty' }, 'Не удалось загрузить лабораторию: ' + e.message)));
  }
  return { el, show };
}
