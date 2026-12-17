// Раздел «Мобы»: библиотека моделей галереей по папкам. Версии одной модели («Алхимик» и «Алхимик (анимации)») — одна карточка,
// версии — кнопками на ней; клик открывает файл в редакторе.
import { h } from '../util.js';
import { icon } from '../icons.js';
import { libTree } from '../libapi.js';
import { groupFiles, variantLabel } from '../libgroups.js';
import { portrait } from '../portrait.js';

const FOLDER_ORDER = ['Мобы', 'NPC', 'Скины', 'Лепка'];
const FOLDER_NOTE = { 'Мобы': 'Модели мобов MoggersAbyss (BetterModel + MythicMobs).', NPC: 'Модели NPC плагина MoggersNpc.', 'Лепка': 'Скульптурные заготовки.', 'Скины': 'Скины игроков.' };

/** host: { open(path) } */
export function mobPage(host) {
  const search = h('input', { type: 'search', class: 'sx-search', placeholder: 'Найти модель или анимацию', oninput: () => render() });
  const body = h('div', { class: 'sx-gallery-body' }, h('div', { class: 'hint' }, 'Загрузка библиотеки…'));
  const el = h('div', { class: 'page sx-gallery' },
    h('div', { class: 'sx-gallery-head' }, h('div', null, h('h1', null, 'Мобы и модели'), h('p', { class: 'sx-lead' }, 'Библиотека редактора. Нажмите на карточку, чтобы открыть модель в редакторе, или на версию — чтобы открыть именно её.')),
      search),
    body);
  let tree = null;

  const load = () => libTree().then((t) => { tree = t; render(); }).catch(() => body.replaceChildren(h('div', { class: 'hint' }, 'Библиотека недоступна.')));

  function card(g) {
    const main = g.files.reduce((a, b) => (b.f.anims.length > a.f.anims.length ? b : a), g.files[0]);
    const thumb = g.files.find((x) => x.f.thumb)?.f.thumb;
    const anims = [...new Set(g.files.flatMap((x) => x.f.anims.map((a) => a.name)))];
    return h('div', { class: 'sx-card-mob', title: anims.length ? 'Анимации: ' + anims.join(', ') : 'Анимаций нет', onclick: () => host.open(main.f.path) },
      h('div', { class: 'sx-mob-img' }, thumb ? h('img', { src: thumb, alt: '' }) : portrait({ file: main.f.path }, 128, 'iso', 'sx-mob-render')),
      h('b', null, g.title),
      h('small', { class: 'hint' }, `${main.f.cubes} эл. · ${main.f.bones} кост. · ${anims.length ? anims.length + ' анимаций' : 'без анимаций'}`),
      g.files.length > 1 ? h('div', { class: 'sx-vers' }, ...g.files.map((x) => h('button', { class: 'sx-chip link', title: x.f.path, onclick: (ev) => { ev.stopPropagation(); host.open(x.f.path); } },
        variantLabel(x) + (x.f.anims.length ? ' · ' + x.f.anims.length : '')))) : null);
  }

  function render() {
    if (!tree) return;
    const q = search.value.trim().toLowerCase();
    const hit = (g) => !q || g.title.toLowerCase().includes(q) || g.files.some((x) => x.f.anims.some((a) => a.name.toLowerCase().includes(q)));
    const sections = [];
    const walk = (node, path) => {
      const groups = groupFiles(node.files).filter(hit);
      if (groups.length) sections.push(h('section', { class: 'sx-shelf' },
        h('div', { class: 'sx-shelf-head' }, icon('folder', 14), h('b', null, path || 'Библиотека'), h('em', null, groups.length), h('span', { class: 'hint' }, FOLDER_NOTE[node.name] || '')),
        h('div', { class: 'sx-grid' }, ...groups.map(card))));
      const order = (n) => { const i = FOLDER_ORDER.indexOf(n.name); return i < 0 ? 99 : i; };
      [...node.folders].sort((x, y) => order(x) - order(y) || x.name.localeCompare(y.name, 'ru')).forEach((n) => walk(n, path ? path + ' / ' + n.name : n.name));
    };
    walk(tree, '');
    body.replaceChildren(...(sections.length ? sections : [h('div', { class: 'hint' }, 'Ничего не найдено.')]));
  }
  return { el, show: () => { if (!tree) load(); } };
}
