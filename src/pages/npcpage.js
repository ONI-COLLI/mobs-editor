// Раздел «NPC»: все персонажи плагинов по главам сюжета — где стоит, что делает, разговор и сценарий диалога.
// Данные — src/npcstory.js (генерирует tools/npc/build.py из MoggersNpc и MoggersAbyss). Редактор своих NPC — вкладка «NPC» редактора.
import { app } from '../state.js';
import { h } from '../util.js';
import { icon } from '../icons.js';
import { STORY_BUNDLE, STORY_PLACES, STORY_CHAPTERS, STORY_ORIGIN, STORY_FLAGS } from '../npcstory.js';
import { dialoguePlayer, pickText, richText, list } from '../npcdialog.js';
import { portrait } from '../portrait.js';

/** Модели BetterModel плагина → файл в библиотеке (те же, что TEMPLATES во вкладке NPC). */
const MODEL_FILES = { npc_alchemist: 'NPC/NPC Алхимик.mob.json', npc_trapper: 'NPC/NPC Ловец.mob.json', npc_evoker: 'NPC/NPC Вызыватель.mob.json', npc_resonator: 'NPC/NPC Резонатор.mob.json' };
const ORIGIN = { 'story.json': 'MoggersNpc · story.json', 'act1.yml': 'MoggersAbyss · npc/act1.yml', 'archive.yml': 'MoggersAbyss · npc/archive.yml' };
const C = STORY_BUNDLE.characters, D = STORY_BUNDLE.dialogues;

const srcOf = (c) => (c.skin ? { skin: c.skin, slim: !!c.slim } : MODEL_FILES[c.model] ? { file: MODEL_FILES[c.model] } : null);
const nameOf = (cid) => pickText(C[cid]?.name) || cid;
const html = (s) => { const e = h('span'); e.innerHTML = richText(s); return e; };

/** host: { talk(dialogueId), route(sub) } */
export function npcPage(host) {
  const side = h('aside', { class: 'sx-side' });
  const main = h('section', { class: 'sx-main' });
  const search = h('input', { type: 'search', class: 'sx-search', placeholder: 'Найти NPC или реплику', oninput: () => renderSide() });
  const el = h('div', { class: 'page sx-split' }, h('div', { class: 'sx-side-wrap' }, search, side), main);
  let cur = null;

  const matches = (cid, q) => {
    if (!q) return true;
    const c = C[cid], text = [nameOf(cid), ...(STORY_PLACES[cid] || []), ...(c['idle-lines'] || []).map(pickText),
      ...Object.values(D[c.dialogue]?.nodes || {}).map((n) => pickText(n.text))].join(' ').toLowerCase();
    return text.includes(q);
  };
  function renderSide() {
    const q = search.value.trim().toLowerCase();
    side.replaceChildren(...STORY_CHAPTERS.map((ch) => {
      const ids = ch.ids.filter((cid) => matches(cid, q));
      if (!ids.length) return null;
      return h('div', { class: 'sx-group' },
        h('div', { class: 'sx-group-title' }, ch.title, h('em', null, ids.length)),
        h('div', { class: 'sx-group-note' }, ch.note),
        ...ids.map((cid) => h('button', { class: 'sx-item' + (cid === cur ? ' active' : ''), onclick: () => host.route(cid) },
          portrait(srcOf(C[cid]), 36, 'front', 'sx-ava'),
          h('span', { class: 'sx-item-text' }, h('b', { style: { color: C[cid].color } }, nameOf(cid)), h('small', null, (STORY_PLACES[cid] || [''])[0])))));
    }).filter(Boolean));
    if (!side.children.length) side.append(h('div', { class: 'hint sx-empty' }, 'Ничего не найдено.'));
  }

  function script(d) {
    const nodes = Object.entries(d.nodes || {});
    return h('div', { class: 'sx-script' }, ...nodes.map(([nid, n]) => h('div', { class: 'sx-node' + (nid === d.start ? ' start' : ''), id: 'node-' + nid },
      h('div', { class: 'sx-node-head' }, h('code', null, nid), nid === d.start ? h('span', { class: 'sx-chip' }, 'начало') : null,
        ...list(n.if).map((c) => h('span', { class: 'sx-chip cond', title: 'Условие узла' }, 'если ' + c)),
        n.else ? h('span', { class: 'sx-chip', title: 'Если условие не выполнено' }, 'иначе → ' + n.else) : null,
        n.speaker && n.speaker !== 'npc' ? h('span', { class: 'sx-chip' }, n.speaker === 'player' ? 'говорит игрок' : nameOf(n.speaker)) : null,
        n.emotion ? h('span', { class: 'sx-chip dim' }, n.emotion) : null),
      n.text ? h('div', { class: 'sx-node-text' }, html(pickText(n.text))) : null,
      ...list(n.actions).map((a) => h('div', { class: 'sx-node-act' }, icon('sparkle', 11), a)),
      ...(n.choices || []).map((ch) => h('div', { class: 'sx-choice' }, h('span', null, '▶ ', html(pickText(ch.text))),
        ...list(ch.if).map((c) => h('span', { class: 'sx-chip cond' }, 'если ' + c)),
        ...list(ch.actions).map((a) => h('span', { class: 'sx-chip act' }, a)),
        h('span', { class: 'sx-next' }, '→ ' + (ch.next || 'конец')))),
      !n.choices?.length && n.next ? h('div', { class: 'sx-choice' }, h('span', { class: 'sx-next' }, '→ ' + n.next)) : null)));
  }

  function show(cid) {
    if (!C[cid]) cid = STORY_CHAPTERS[0].ids[0];
    cur = cid; renderSide();
    const c = C[cid], [place, role] = STORY_PLACES[cid] || ['', ''], did = c.dialogue, d = D[did];
    const chapter = STORY_CHAPTERS.find((ch) => ch.ids.includes(cid));
    const idle = (c['idle-lines'] || []).map(pickText);
    // игрок подходит впервые, но уже прошёл всё, что нужно до этой главы; загадки и ключи других плагинов ещё не решены
    const player = d ? dialoguePlayer({ d, flags: STORY_FLAGS[cid] || [], plugin: () => false, who: (sp) => (app.dialogues ? app.dialogues.who(did, sp) : { name: nameOf(cid), color: c.color, model: null }) }) : null;
    main.replaceChildren(...[
      h('div', { class: 'sx-hero' },
        portrait(srcOf(c), 168, 'iso', 'sx-hero-img'),
        h('div', { class: 'sx-hero-text' },
          h('div', { class: 'sx-crumb' }, chapter ? chapter.title : ''),
          h('h1', { style: { color: c.color } }, nameOf(cid)),
          place ? h('div', { class: 'sx-fact' }, icon('tower', 13), h('span', null, place)) : null,
          role ? h('p', { class: 'sx-lead' }, role) : null,
          h('div', { class: 'sx-tags' }, h('span', { class: 'sx-chip dim' }, ORIGIN[STORY_ORIGIN[cid]] || STORY_ORIGIN[cid]), h('span', { class: 'sx-chip dim' }, 'id ' + cid),
            d ? h('span', { class: 'sx-chip dim' }, Object.keys(d.nodes || {}).length + ' узлов диалога') : null),
          d ? h('div', { class: 'row sx-actions' },
            h('button', { class: 'btn primary', title: 'Открыть редактор: NPC в 3D-виде, реплики голограммой, как в игре', onclick: () => host.talk(did) }, icon('play', 12), 'Поговорить в 3D'),
            h('button', { class: 'btn', onclick: () => main.querySelector('.sx-script')?.scrollIntoView({ behavior: 'smooth' }) }, icon('film', 12), 'Весь сценарий')) : null)),
      player ? h('div', { class: 'sx-card' }, h('h2', null, 'Разговор'), h('div', { class: 'hint' }, 'Как в игре при первой встрече: прошлые главы пройдены' + (STORY_FLAGS[cid] ? ` (флаги ${STORY_FLAGS[cid].join(', ')})` : '') + ', загадки и проверки других плагинов — ещё нет.'), player.el) : null,
      idle.length ? h('div', { class: 'sx-card' }, h('h2', null, 'Говорит сам по себе'), h('ul', { class: 'sx-idle' }, ...idle.map((t) => h('li', null, html(t))))) : null,
      d ? h('div', { class: 'sx-card' }, h('h2', null, 'Сценарий'), h('div', { class: 'hint' }, `Диалог ${did}: все узлы по порядку файла. «если» — условие, «→» — следующий узел.`), script(d)) : null,
    ].filter(Boolean));
    main.scrollTop = 0;
    player?.start();
  }

  renderSide();
  return { el, show };
}
