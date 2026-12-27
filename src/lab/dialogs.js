// Окна лаборатории: записки, кодовые панели, выбор, «цвета», блокнот, дневник, схема этажа, финал. Это же — интерфейс ui для сценария (quest.js).
import { h } from '../util.js';
import { store } from '../state.js';
import { noteKey } from './notes.js';
import { PAGES, parts, sketch, SW, SH, GOLD, RED } from './diary.js';

const ZCOL = { entry: '#4a4138', admin: '#5a5140', hall: '#4b5560', wash: '#3f6a74', living: '#3f5a45', tech: '#4a4660', public: '#5d6b7a', lift: '#8a6a2a', R: '#4d4640', C: '#40385f', W: '#2c4d6a', P: '#6a4c2c', M: '#3a5644', K: '#5c4427', S: '#123f45', D: '#4c5962', V: '#424a52' };

const NOTES = ((import.meta.env && import.meta.env.BASE_URL) || '/') + 'structures/notes/';

export function dialogs(G) {
  let dialog = null, auto, silent = false; const { shade, say, hurt, sfx } = G, Q = () => G.Q(), S = () => G.Q().S;
  const btn = (t, f, cls = 'btn') => h('button', { class: cls, onclick: f }, t), leaveBtn = () => btn('Отойти', () => close()), html = (t) => t && h('div', { class: 'lab-html', innerHTML: t }), row = (...k) => h('div', { class: 'lab-row' }, ...k);
  function open(node, onkey) { dialog = { onkey }; shade.replaceChildren(node); shade.hidden = false; G.opened(); const f = node.querySelector('input,select,textarea'); if (f) setTimeout(() => f.focus(), 30); }
  function close(relock = true) { if (!dialog) return; dialog = null; shade.hidden = true; shade.replaceChildren(); G.closed(relock); }
  shade.addEventListener('pointerdown', (e) => { if (e.target === shade && shade.querySelector('.lab-paper, .lab-note, .lab-diary, .wide, .map')) close(); });

  const ui = {
    sfx: (n) => !silent && sfx(n),
    say(t, cls = '') { if (silent) return; const m = h('div', { class: 'lab-msg ' + cls }, t); say.append(m); while (say.children.length > 3) say.firstChild.remove(); setTimeout(() => m.classList.add('out'), 4400); setTimeout(() => m.remove(), 5000); },
    hurt() { hurt.classList.remove('on'); void hurt.offsetWidth; hurt.classList.add('on'); },
    auto(a, f) { auto = a; silent = true; try { f(); } finally { silent = false; auto = undefined; } },
    doc(o) {
      if (silent) return; const foot = () => o.foot && h('div', { class: 'lab-foot' }, o.foot), shut = () => btn('Закрыть', () => close(), 'btn primary');
      const plain = () => h('div', { class: 'lab-paper' }, h('h3', null, o.title), html(o.html), foot(), shut());
      const img = h('img', { src: NOTES + noteKey(o) + '.png', alt: `${o.title}. ${html(o.html).textContent}`, draggable: 'false' }), node = h('div', { class: 'lab-note' }, h('div', { class: 'lab-sheet' }, img), foot(), shut());
      img.addEventListener('error', () => { if (node.isConnected) node.replaceWith(plain()); }); open(node);   // нет картинки — обычный текст
    },
    code(o, cb) {
      if (silent) return cb(auto); let v = ''; const cells = h('div', { class: 'lab-cells' }), draw = () => cells.replaceChildren(...Array.from({ length: o.n }, (_, i) => h('span', { class: i === v.length ? 'cur' : '' }, v[i] || '')));
      const put = (c) => { if (c === 'del') v = v.slice(0, -1); else if (v.length < o.n) v += c; else return; sfx('click'); draw(); if (v.length === o.n && c !== 'del') setTimeout(() => { if (!dialog) return; close(); cb(v); }, 180); }; draw();
      open(h('div', { class: 'lab-panel' }, h('h3', null, o.title), html(o.html), cells, h('div', { class: 'lab-keypad' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0'].map((c) => h('button', { onclick: () => put(c), 'aria-label': c === 'del' ? 'Стереть' : c }, c === 'del' ? '←' : c))), leaveBtn()), (e) => { if (/^\d$/.test(e.key)) put(e.key); else if (e.key === 'Backspace') put('del'); });
    },
    pick(o, cb) { if (silent) return cb(auto); open(h('div', { class: 'lab-panel' }, h('h3', null, o.title), html(o.html), h('div', { class: 'lab-options' }, ...o.options.map((t, i) => btn(t, () => { close(); cb(i); }))), leaveBtn())); },
    form(o, cb) {
      if (silent) return cb(auto); const inputs = o.fields.map((f) => (f.options ? h('select', null, ...f.options.map((t, i) => h('option', { value: i }, t))) : h('input', { type: 'text', autocomplete: 'off', spellcheck: false })));
      const ok = () => { const v = inputs.map((i, k) => (o.fields[k].options ? +i.value : i.value)); close(); cb(v); };
      open(h('div', { class: 'lab-panel' }, h('h3', null, o.title), html(o.html), ...o.fields.map((f, i) => h('label', { class: 'lab-field' }, f.label, inputs[i])), row(btn('Подтвердить', ok, 'btn primary'), leaveBtn())), (e) => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    },
    master(o, cb) {
      if (silent) return cb(); let g = []; const hist = (S().master ||= []), rows = h('div', { class: 'lab-guesses' }), cur = h('div', { class: 'lab-guess' }), dot = (c) => h('i', { class: 'lab-ball', style: { background: c == null ? 'transparent' : o.colors[c] } });
      const draw = () => cur.replaceChildren(...Array.from({ length: o.n }, (_, i) => dot(g[i]))), line = ([q, r]) => h('div', { class: 'lab-guess' }, ...q.map(dot), h('span', null, `на месте ${r[0]}, есть, но не там ${r[1]}`)); rows.append(...hist.map(line)); draw();
      const put = (c) => { if (g.length >= o.n) return; g.push(c); sfx('click'); draw(); if (g.length < o.n) return; const r = o.score(g); hist.push([g, r]); rows.append(line([g, r])); rows.scrollTop = 1e5; g = []; setTimeout(draw, 250); if (r[0] === o.n) { close(); cb(); } else sfx('bad'); };
      open(h('div', { class: 'lab-panel' }, h('h3', null, o.title), h('div', { class: 'lab-html' }, `Нужны ${o.n} цвета по порядку, цвета могут повторяться. После каждой попытки видно, сколько угадано.`), rows, cur, h('div', { class: 'lab-colors' }, ...o.colors.map((c, i) => h('button', { style: { background: c }, 'aria-label': `Цвет ${i + 1}`, onclick: () => put(i) }))), row(btn('Стереть', () => { g.pop(); draw(); }), leaveBtn())), (e) => { if (+e.key >= 1 && +e.key <= o.colors.length) put(+e.key - 1); else if (e.key === 'Backspace') { g.pop(); draw(); } });
    },
    /** Дневник начальника: разворот — две страницы, горящие буквы в тексте, рисунки карандашом. */
    diary(n) {
      if (silent) return; const pic = (k) => { const c = h('canvas', { width: SW, height: SH }), g = c.getContext('2d'); g.fillStyle = '#8a6a34'; sketch(k).forEach((l, y) => [...l].forEach((q, x) => q === '#' && g.fillRect(x, y, 1, 1))); return c; };
      const turn = (k) => { if (n + k < 0 || n + k >= PAGES.length) return; sfx('paper'); ui.diary(n + k); };
      const side = (e, k) => h('div', { class: 'side' }, e && h('h4', { style: { color: e[1] ? RED : GOLD } }, `Запись ${e[0]}`), ...(e ? e[2].split('\n').map((l) => h('p', null, ...parts(l).map((p) => (p.glow ? h('b', null, p.t) : p.t)))) : []), pic(k), h('small', null, k + 1));
      open(h('div', { class: 'lab-diary' }, h('div', { class: 'spread' }, side(PAGES[n][0], n * 2), side(PAGES[n][1], n * 2 + 1)), row(h('button', { class: 'btn', disabled: !n, onclick: () => turn(-1) }, 'Назад'), h('button', { class: 'btn', disabled: n === PAGES.length - 1, onclick: () => turn(1) }, 'Дальше'), btn('Закрыть', () => close(), 'btn primary'))), (e) => { if (/^(ArrowRight|KeyD)$/.test(e.code)) turn(1); else if (/^(ArrowLeft|KeyA)$/.test(e.code)) turn(-1); });
    },
    finish(n) { if (silent) return; G.finish(n); setTimeout(() => ending(n), 700); },
  };

  function ending(n) {
    const t = G.clock(S().t), more = n < 3;
    open(h('div', { class: 'lab-panel' }, h('h3', null, ['Первый этаж пройден', 'Технический этаж пройден', 'Лаборатория пройдена'][n - 1]), h('p', null, `Время: ${t}. ` + ['Лифт дёрнулся, погас свет, и кабина встала этажом ниже.', 'Лестница ведёт в шлюз лаборатории, дверь за спиной закрылась.', 'Двери лифта закрылись, фиолетовый ключ у вас. Образец 07 остался внизу, в старом коллекторе, и теперь он не спит.'][n - 1]),
      row(more && btn(n === 1 ? 'Дальше, на технический этаж' : 'Дальше, в лабораторию', () => { close(false); G.leave(); G.next(n); }, 'btn primary'), btn('В обзор', () => { close(false); G.leave(); }, more ? 'btn' : 'btn primary'))));
  }
  /** Блокнот: пустой, пишет в него сам игрок. Один на все этажи, хранится в браузере отдельно от прохождения. */
  function notebook() {
    const t = h('textarea', { class: 'lab-pad', spellcheck: false, placeholder: 'Пишите сюда всё, что пригодится: коды, имена, числа.', oninput: () => store.set('lab.pad', t.value) }); t.value = store.get('lab.pad', '');
    open(h('div', { class: 'lab-panel wide' }, h('h3', null, 'Блокнот'), t, row(btn('Закрыть', () => close(), 'btn primary'), S().diary && btn('Открыть дневник', () => { sfx('paper'); ui.diary(0); }))));
  }
  function stepsList() {
    const i = Q().stepIndex(), steps = Q().steps;
    open(h('div', { class: 'lab-panel wide' }, h('h3', null, `Шаги: ${i} из ${steps.length}`),
      h('div', { class: 'lab-steps' }, ...steps.map((s, k) => h('button', { class: s.done() ? 'done' : k === i ? 'now' : '', onclick: () => { close(); if (k === i) G.place(s); else G.jump(k); } }, h('span', null, k + 1), s.title))), h('p', { class: 'dim' }, 'Нажмите на шаг, чтобы перенестись к нему. Всё, что до него, решится само.'),
      row(btn('Закрыть', () => close(), 'btn primary'), i < steps.length - 1 && btn('Пропустить текущий шаг', () => { close(); G.jump(i + 1); }))));
  }
  function map() {
    const L = Q().L, [W, D] = L.size, k = 5, c = h('canvas', { width: W * k, height: D * k, class: 'lab-map' }), g = c.getContext('2d'), secret = G.floor() === 1 && !S().board, known = (id) => !secret || /^(h1|t\d|safe|lift1)$/.test(id) || /^link/.test(id);
    g.fillStyle = '#0d1013'; g.fillRect(0, 0, c.width, c.height);
    for (const r of L.rooms) { const [x1, z1, x2, z2] = r.r; g.fillStyle = ZCOL[r.zone || r.kind] || '#4b5560'; for (let z = z1; z <= z2; z++) for (let x = x1; x <= x2; x++) if (!known(r.id) || '.W+'.includes(L.grid[z][x])) g.fillRect(x * k, z * k, k, k); }
    g.fillStyle = '#8b98a4'; for (const d of L.doors || []) { const [x1, z1, x2, z2] = d.box; g.fillRect(x1 * k, z1 * k, (x2 - x1 + 1) * k, (z2 - z1 + 1) * k); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 14px "Segoe UI", sans-serif'; g.lineWidth = 4; g.strokeStyle = '#0d1013';
    for (const r of L.rooms) {
      const [x1, z1, x2, z2] = r.r, w = (x2 - x1 + 1) * k, d = (z2 - z1 + 1) * k, tw = g.measureText(r.name).width, v = d > w * 1.4 && tw > w; if (/^t\d$/.test(r.id)) continue;
      const s = Math.min(1, ((v ? d : w) - 6) / tw); g.save(); g.translate(((x1 + x2 + 1) / 2) * k, ((z1 + z2 + 1) / 2) * k); if (v) g.rotate(-Math.PI / 2); g.scale(s, s); g.strokeText(r.name, 0, 0); g.fillStyle = '#fff'; g.fillText(r.name, 0, 0); g.restore();
    }
    const p = Q().player.p; g.translate(p[0] * k, p[2] * k); g.rotate(-G.yaw()); g.fillStyle = '#ff5a3c'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fill(); g.stroke();
    open(h('div', { class: 'lab-panel map' }, h('h3', null, G.title()), h('div', { class: 'lab-mapbox' }, c), row(btn('Закрыть', () => close(), 'btn primary'), secret && h('span', { class: 'dim' }, 'Проходы внутри зон появятся, когда соберёте схему эвакуации.'))));
  }

  return {
    ui, close, notebook, stepsList, map, open: () => !!dialog,
    quiet(f) { silent = true; try { f(); } finally { silent = false; } },
    ask: (t, text, yes, f) => open(h('div', { class: 'lab-panel' }, h('h3', null, t), h('p', null, text), row(btn(yes, () => { close(); f(); }, 'btn primary'), btn('Отмена', () => close())))),
    key(e, typing) { if (e.key === 'Escape' || (e.code === 'Tab' && shade.querySelector('.lab-pad'))) { e.preventDefault(); close(); } else if (!typing && /^(KeyE|Tab|KeyM)$/.test(e.code) && shade.querySelector('.lab-paper, .lab-note, .lab-diary, .wide, .map')) { e.preventDefault(); close(); } else dialog.onkey?.(e); },
  };
}
