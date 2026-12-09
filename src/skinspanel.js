// Вкладка «Скины»: коллекции скинов (встроенные по темам и свои), примерка на 3D-модели игрока и косметика —
// предметы, которые рисуются во второй слой скина (src/cosmetics.js). Готовый скин — в редактор, в библиотеку
// (папка «Скины»), в PNG или сразу в NPC (вкладка «NPC» получает событие npc:add-skin).
import { store, bus } from './state.js';
import { h, toast, download, pickFile } from './util.js';
import { icon } from './icons.js';
import { playerModel } from './model.js';
import { renderModel } from './render.js';
import { COLLECTIONS, skinFront, loadSkinImage, isSlim, normalizeSkin } from './skincatalog.js';
import { COSMETICS, applyCosmetics, clearOverlay } from './cosmetics.js';
import { libPut } from './librarypanel.js';

const KEY = 'skins.state';
const NICK_URL = (nick) => `https://mc-heads.net/skin/${encodeURIComponent(nick)}`;
const fileName = (s) => String(s || 'скин').trim().replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').replace(/^\.+/, '').slice(0, 60) || 'скин';
const readFile = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });

/** host: { open(projectObject) } — открыть проект в редакторе (переключает вкладку «Скин игрока»). */
export function skinsPanel(host) {
  const S = { collections: [{ id: 'mine', name: 'Мои скины', skins: [] }], sel: 'abyss', cur: null, picked: {}, bare: false, ...store.get(KEY, {}) };
  const save = () => store.set(KEY, S);
  const all = () => [...COLLECTIONS.map((c) => ({ ...c, builtIn: true })), ...S.collections];
  const coll = () => all().find((c) => c.id === S.sel) || all()[0];

  // текущий скин: исходная картинка → (без второго слоя?) → косметика → canvas
  let base = null, slim = false, result = null, frame = null, yaw = 200, spin = true;
  const stage = h('canvas', { width: 220, height: 220, class: 'skins-stage', title: 'Тяните мышью — повернуть' });
  const g = stage.getContext('2d');
  const nameEl = h('b', { class: 'skins-name' }), credit = h('div', { class: 'hint' });

  async function setSkin(entry) {
    S.cur = entry; save();
    try {
      const src = entry.png || entry.url;
      const norm = await normalizeSkin(entry.png || (await toDataURL(src)));
      base = await loadSkinImage(norm); slim = entry.slim ?? (await isSlim(norm).catch(() => false));
    } catch (e) { base = null; toast('Скин не загрузился: ' + e.message); }
    rebuild(); renderSide();
  }
  async function toDataURL(url) {
    const res = await fetch(url); if (!res.ok) throw new Error('HTTP ' + res.status);
    return readFile(await res.blob());
  }
  function rebuild() {
    if (!base) { result = null; return; }
    const src = S.bare ? clearOverlay(base, slim) : base;
    result = applyCosmetics(src, slim, S.picked);
    model = { children: playerModel(slim), W: 64, H: 64, img: result.getContext('2d').getImageData(0, 0, 64, 64) };
    frame = null;
  }
  let model = null;
  // вращение и отрисовка
  let drag = null, last = performance.now();
  stage.addEventListener('pointerdown', (e) => { drag = e.clientX; spin = false; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (drag != null) { yaw += (e.clientX - drag) * 0.8; drag = e.clientX; } });
  stage.addEventListener('pointerup', () => { drag = null; });
  stage.addEventListener('dblclick', () => { spin = !spin; });
  (function loop(now) {
    requestAnimationFrame(loop);
    if (!stage.isConnected || !stage.offsetParent) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (spin) yaw = (yaw + dt * 35) % 360;
    g.fillStyle = '#20252c'; g.fillRect(0, 0, 220, 220);
    if (!model) return;
    if (!frame) { const f = renderModel(model, { yaw: 180, pitch: 85, size: 220 }).frame; frame = { ...f, k: f.k * 0.92 }; }
    const r = renderModel(model, { yaw, pitch: 85, size: 220, frame });
    const tmp = loop.c || (loop.c = document.createElement('canvas')); tmp.width = r.width; tmp.height = r.height;
    tmp.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height), 0, 0);
    g.drawImage(tmp, 0, 0);
  })(performance.now());

  /* ---------- левая колонка: коллекции и скины ---------- */
  const leftEl = h('div', { class: 'skins-left' }), sideEl = h('div', { class: 'skins-side' });
  function addTo(collection, entry) {
    if (collection.builtIn) collection = S.collections[0];
    collection.skins.push(entry); S.sel = collection.id; save(); renderLeft();
  }
  async function addByNick() {
    const nick = prompt('Ник игрока в Minecraft'); if (!nick || !nick.trim()) return;
    const e = { name: nick.trim(), url: NICK_URL(nick.trim()) };
    addTo(coll(), e); setSkin(e);
  }
  async function addByUrl() {
    const url = prompt('Ссылка на PNG скина 64×64'); if (!url || !/^https?:\/\//i.test(url.trim())) return;
    const e = { name: decodeURIComponent(url.trim().split('/').pop().replace(/\.png$/i, '')).slice(0, 40) || 'скин', url: url.trim() };
    try { await toDataURL(e.url); } catch (err) { return toast('Браузер не может скачать эту картинку (' + err.message + '). Сохраните PNG и добавьте файлом.'); }
    addTo(coll(), e); setSkin(e);
  }
  async function addByFile() {
    const f = await pickFile('image/png'); if (!f) return;
    const png = await readFile(f), img = await loadSkinImage(png);
    if (img.width !== 64 || (img.height !== 64 && img.height !== 32)) return toast(`Нужен скин 64×64, а это ${img.width}×${img.height}`);
    const e = { name: f.name.replace(/\.png$/i, ''), png: await normalizeSkin(png) };
    addTo(coll(), e); setSkin(e);
  }
  function renderLeft() {
    const c = coll();
    leftEl.replaceChildren(
      h('div', { class: 'skins-colls' },
        ...all().map((x) => h('button', { class: 'skins-coll' + (x.id === c.id ? ' active' : ''), title: x.hint || '', onclick: () => { S.sel = x.id; save(); renderLeft(); } },
          h('span', null, x.name), h('small', null, String(x.skins.length)))),
        h('button', { class: 'btn', title: 'Новая коллекция', onclick: () => { const n = prompt('Название коллекции'); if (!n) return; const id = 'c' + Date.now().toString(36); S.collections.push({ id, name: n.trim(), skins: [] }); S.sel = id; save(); renderLeft(); } }, icon('plus', 12))),
      c.builtIn ? h('div', { class: 'hint' }, `${c.hint}. Скины авторов SkinsMC, по ссылке; страница автора — в подсказке плитки.`) :
        h('div', { class: 'row' },
          h('input', { type: 'text', value: c.name, title: 'Название коллекции', onchange: (e) => { c.name = e.target.value.trim() || c.name; save(); renderLeft(); } }),
          c.id === 'mine' ? null : h('button', { class: 'btn', title: 'Удалить коллекцию', onclick: () => { if (!confirm(`Удалить коллекцию «${c.name}»?`)) return; S.collections = S.collections.filter((x) => x !== c); S.sel = 'mine'; save(); renderLeft(); } }, icon('trash', 12))),
      h('div', { class: 'skins-grid' },
        ...c.skins.map((k, i) => h('div', { class: 'skins-tile' + (S.cur && (S.cur.url || S.cur.png) === (k.url || k.png) ? ' active' : ''), title: k.page ? `${k.name} — ${k.page}` : k.name, onclick: () => { setSkin(k); renderLeft(); } },
          skinFront(k.png || k.url), h('span', null, k.name),
          c.builtIn ? null : h('button', { class: 'skins-x', title: 'Убрать из коллекции', onclick: (e) => { e.stopPropagation(); c.skins.splice(i, 1); save(); renderLeft(); } }, icon('close', 10)))),
        c.skins.length ? null : h('div', { class: 'hint' }, 'Пусто. Добавьте скин кнопками ниже или сохраните сюда скин с косметикой.')),
      h('div', { class: 'wrap' },
        h('button', { class: 'btn', title: 'Скин игрока по нику (mc-heads.net)', onclick: addByNick }, icon('skin', 12), 'По нику'),
        h('button', { class: 'btn', title: 'Скин по ссылке на PNG', onclick: addByUrl }, icon('refresh', 12), 'По ссылке'),
        h('button', { class: 'btn', title: 'Свой PNG 64×64', onclick: addByFile }, icon('image', 12), 'PNG'),
        c.builtIn ? h('span', { class: 'hint' }, '→ в «Мои скины»') : null));
  }

  /* ---------- правая колонка: примерка и косметика ---------- */
  function picked(id) { return S.picked[id]; }
  function renderSide() {
    nameEl.textContent = S.cur ? S.cur.name : 'Выберите скин слева';
    credit.replaceChildren(...(S.cur && S.cur.page ? ['Автор скина — ', h('a', { href: S.cur.page, target: '_blank', rel: 'noopener' }, 'страница на SkinsMC')] : []));
    const groups = [...new Set(COSMETICS.map((c) => c.group))];
    const ready = !!result;
    sideEl.replaceChildren(
      h('div', { class: 'skins-preview' }, stage, h('div', { class: 'skins-info' }, nameEl, credit,
        h('div', { class: 'hint' }, `Модель: ${slim ? 'тонкие руки (Alex)' : 'обычная (Steve)'}. Тяните мышью — повернуть, двойной клик — вращение.`),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: S.bare, onchange: (e) => { S.bare = e.target.checked; save(); rebuild(); } }), 'Снять второй слой скина (чистая основа)'),
        h('div', { class: 'wrap' },
          h('button', { class: 'btn primary', disabled: !ready, title: 'Открыть во вкладке «Скин игрока» для рисования', onclick: openInEditor }, icon('edit', 12), 'В редактор'),
          h('button', { class: 'btn', disabled: !ready, title: 'Новый персонаж с этим скином во вкладке NPC', onclick: toNpc }, icon('npc', 12), 'В NPC'),
          h('button', { class: 'btn', disabled: !ready, title: 'Сохранить в библиотеку, папка «Скины»', onclick: toLibrary }, icon('save', 12), 'В библиотеку'),
          h('button', { class: 'btn', disabled: !ready, title: 'Скачать PNG 64×64', onclick: () => result.toBlob((b) => download(fileName(outName()) + '.png', b)) }, icon('export', 12), 'PNG'),
          h('button', { class: 'btn', disabled: !ready, title: 'Сохранить скин с косметикой в коллекцию', onclick: toCollection }, icon('plus', 12), 'В коллекцию')))),
      h('div', { class: 'npc-title' }, icon('sparkle', 14), ' Косметика ', h('span', { class: 'hint' }, '— рисуется во второй слой скина, первый не меняется'),
        Object.keys(S.picked).length ? h('button', { class: 'btn', onclick: () => { S.picked = {}; save(); rebuild(); renderSide(); } }, 'Снять всё') : null),
      ...groups.map((gname) => h('div', { class: 'skins-cos-group' }, h('div', { class: 'hint' }, gname),
        h('div', { class: 'skins-cos' }, COSMETICS.filter((c) => c.group === gname).map((c) => {
          const on = !!picked(c.id);
          return h('div', { class: 'skins-cos-item' + (on ? ' active' : '') },
            h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: on, onchange: (e) => { if (e.target.checked) S.picked[c.id] = [...c.colors]; else delete S.picked[c.id]; save(); rebuild(); renderSide(); } }), c.name),
            ...(on ? c.colors.map((d, i) => h('input', { type: 'color', value: S.picked[c.id][i] || d, title: 'Цвет', oninput: (e) => { S.picked[c.id][i] = e.target.value; save(); rebuild(); } })) : []));
        })))));
  }
  const outName = () => (S.cur ? S.cur.name : 'скин') + (Object.keys(S.picked).length ? ' + ' + Object.keys(S.picked).map((id) => COSMETICS.find((c) => c.id === id).name.toLowerCase()).join(', ') : '');
  const project = () => ({ kind: 'skin', name: fileName(S.cur ? S.cur.name : 'skin'), slim, W: 64, H: 64, children: playerModel(slim), animations: [], tex: result.toDataURL('image/png') });
  async function openInEditor() {
    if (!confirm('Открыть этот скин во вкладке «Скин игрока»? Текущий скин там заменится — если он нужен, сначала сохраните его в библиотеку.')) return;
    await host.open(project());
  }
  function toNpc() { bus.emit('npc:add-skin', { name: S.cur ? S.cur.name : 'NPC', dataURL: result.toDataURL('image/png'), url: Object.keys(S.picked).length || S.bare ? undefined : S.cur && S.cur.url }); }
  async function toLibrary() {
    const name = prompt('Имя файла в папке «Скины»', fileName(outName())); if (!name) return;
    const o = { ...project(), name: fileName(name), thumb: frontThumb() };
    const path = `Скины/${fileName(name)}.skin.json`;
    try { await libPut(path, o); }
    catch (e) { if (e.status !== 409 || !confirm(`«${name}» уже есть. Заменить?`)) return e.status === 409 ? null : toast('Не сохранилось: ' + e.message); await libPut(path, o, true); }
    toast('В библиотеке: ' + path);
  }
  function toCollection() {
    const mine = S.collections; const names = mine.map((c, i) => `${i + 1} — ${c.name}`).join('\n');
    const n = mine.length === 1 ? 1 : +prompt('В какую коллекцию?\n' + names, '1'); const c = mine[n - 1]; if (!c) return;
    c.skins.push({ name: outName(), png: result.toDataURL('image/png'), slim }); S.sel = c.id; save(); renderLeft(); toast(`Сохранено в «${c.name}»`);
  }
  function frontThumb() {
    const r = renderModel(model, { view: 'iso', size: 96 }), c = document.createElement('canvas'); c.width = r.width; c.height = r.height;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height), 0, 0); return c.toDataURL();
  }

  const el = h('div', { class: 'pad skins-panel' }, h('div', { class: 'skins-wrap' }, leftEl, sideEl));
  renderLeft(); renderSide();
  if (S.cur) setSkin(S.cur); else if (COLLECTIONS[0].skins[0]) setSkin(COLLECTIONS[0].skins[0]);
  return el;
}
