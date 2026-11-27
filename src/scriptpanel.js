// Окно «Скрипт»: выполнение кода с API редактора (тем же, которым пользуются ИИ-агенты).
import { h } from './util.js';
import { store } from './state.js';
import { icon } from './icons.js';

const EXAMPLES = {
  'Сведения о модели': 'return editor.info()',
  'Перекрасить в синий оттенок': "editor.adjust({ h: 160, s: 10 })",
  'Красные глаза на голове': "editor.drawFace('head', 'north', [\n  '........',\n  '........',\n  '.RR..RR.',\n  '.Rr..rR.',\n], { R: '#d01818', r: '#ff8a7a' }, { y: 2 })",
  'Рог на голове (куб + цвет)': "const head = editor.info().bones.find(b => b.name === 'head');\nconst c = head.cubes[0];\nreturn editor.addCube({ name: 'horn', bone: 'head',\n  from: [c.from[0] + c.size[0] / 2 - 1, c.from[1] + c.size[1], c.from[2] + 1], size: [2, 4, 2], color: '#e8e2c8' })",
  'Анимация «кивок»': "return editor.addAnimation({ name: 'nod', length: 1, loop: 'once', bones: {\n  head: { rotation: [[0, 0, 0, 0], [0.3, -25, 0, 0, 'smooth'], [0.6, 10, 0, 0, 'smooth'], [1, 0, 0, 0, 'smooth']] },\n} })",
  'Справка по API': 'return editor.help()',
};

export function scriptPanel(editor) {
  const code = h('textarea', { rows: 8, spellcheck: false, placeholder: 'Код с переменной editor. Можно await и return.', value: store.get('script', EXAMPLES['Сведения о модели']) });
  const out = h('textarea', { rows: 8, readOnly: true, spellcheck: false, placeholder: 'Результат' });
  const img = h('canvas', { style: { display: 'none', imageRendering: 'pixelated', maxWidth: '100%', border: '1px solid var(--line)', borderRadius: '4px' } });
  const run = async () => {
    store.set('script', code.value); img.style.display = 'none';
    try {
      const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
      const r = await new AsyncFunction('editor', code.value)(editor);
      if (r && r.data && r.width && r.height) { // результат render()
        img.width = r.width; img.height = r.height; img.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height), 0, 0); img.style.display = 'block';
        out.value = `изображение ${r.width}×${r.height}`;
      } else out.value = r === undefined ? 'готово' : typeof r === 'string' ? r : JSON.stringify(r, null, 1);
    } catch (e) { out.value = 'Ошибка: ' + e.message; }
  };
  code.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); run(); } ev.stopPropagation(); });
  const ex = h('select', { onchange: () => { if (ex.value) code.value = EXAMPLES[ex.value]; ex.value = ''; } }, h('option', { value: '' }, 'Примеры…'), Object.keys(EXAMPLES).map((k) => h('option', { value: k }, k)));
  return h('div', { class: 'pad' },
    h('div', { class: 'row' }, h('button', { class: 'btn primary', title: 'Ctrl+Enter', onclick: run }, icon('play', 12), 'Выполнить'), ex),
    code, out, img,
    h('div', { class: 'hint' }, 'Тот же API доступен как window.editor в консоли браузера и без браузера: node tools/agent.mjs. Описание для ИИ-агентов — в файле CLAUDE.md. Каждый вызов можно отменить через Ctrl+Z.'));
}
