// Окно «Анимации»: список анимаций, таймлайн с ключами, проигрывание.
import { app, bus, setTool } from './state.js';
import { h, round, toast, uid } from './util.js';
import { icon } from './icons.js';
import { makeAnim, setKey, removeKeys, moveKeys, frameAt, keyTimes, sample, snapT, defaultAnimations, CHANNELS, DEF } from './anim.js';

const ROW = 18, HEAD = 18, GUT = 120;
const cleanName = (s) => s.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_') || 'animation';

export function animPanel() {
  const canvas = h('canvas');
  const top = h('div', { class: 'view-bar' }), keyBar = h('div', { class: 'view-bar' });
  const el = h('div', { class: 'view' }, top, h('div', { class: 'view-canvas', style: { overflow: 'auto' } }, canvas), keyBar);
  const ctx = canvas.getContext('2d');
  const doc = () => app.docs.mob, A = () => doc().anim;
  let rows = [], dirty = true, drag = null, clip = null;
  const redraw = () => { dirty = true; };
  const edit = (fn) => { doc().checkpoint({ model: true }); fn(); bus.emit('anim'); bus.emit('texdone', doc()); };
  const setTime = (t) => { const a = A(); app.anim.time = a ? Math.min(a.length, Math.max(0, t)) : 0; bus.emit('pose'); };
  const setOn = (on) => { app.anim.on = on; if (!on) app.anim.playing = false; bus.emit('anim'); };
  const b = (txt, title, fn, cls = '') => h('button', { class: 'btn ' + cls, title, onclick: fn }, txt);

  /* ----- верхняя строка ----- */
  function buildTop() {
    const d = doc(), a = A();
    const selA = h('select', { title: 'Анимация', onchange: () => { d.animId = selA.value || null; app.anim.time = 0; setOn(!!d.animId); } },
      d.animations.length ? d.animations.map((x) => h('option', { value: x.id, selected: x.id === d.animId }, x.name)) : h('option', { value: '' }, '— нет анимаций —'));
    const kids = [selA,
      b(icon('plus', 14), 'Новая пустая анимация', () => { const n = prompt('Имя анимации (idle, walk, attack, death, spawn или своё)', 'my_animation'); if (!n) return; edit(() => { const x = makeAnim(cleanName(n)); d.animations.push(x); d.animId = x.id; app.anim.time = 0; app.anim.on = true; }); }),
      b('Заготовки', 'Создать типовые анимации idle, walk и attack по именам костей', () => {
        const made = defaultAnimations(d).filter((x) => !d.animations.some((y) => y.name === x.name));
        if (!made.length) return toast('Заготовки уже созданы или в модели нет подходящих костей (head, arm, leg)');
        edit(() => { d.animations.push(...made); d.animId = made.find((x) => x.name === 'walk')?.id || made[0].id; app.anim.time = 0; app.anim.on = true; app.anim.playing = true; });
        toast('Созданы анимации: ' + made.map((x) => x.name).join(', '));
      })];
    if (a) {
      const name = h('input', { type: 'text', value: a.name, title: 'Имя анимации', style: { width: '90px' }, onchange: () => edit(() => { a.name = cleanName(name.value); }) });
      const len = h('input', { type: 'number', value: a.length, min: 0.05, step: 0.05, title: 'Длительность, сек', onchange: () => edit(() => { a.length = Math.max(0.05, snapT(parseFloat(len.value) || 1)); app.anim.time = Math.min(app.anim.time, a.length); }) });
      const loop = h('select', { title: 'Повтор', onchange: () => edit(() => { a.loop = loop.value; }) }, [['loop', 'Цикл'], ['once', 'Один раз'], ['hold', 'Замереть в конце']].map(([v, t]) => h('option', { value: v, selected: a.loop === v }, t)));
      kids.push(name, len, loop,
        b(icon('copy', 14), 'Дублировать анимацию', () => edit(() => { const c = JSON.parse(JSON.stringify(a)); c.id = uid(); c.name = a.name + '_copy'; d.animations.push(c); d.animId = c.id; })),
        b(icon('trash', 14), 'Удалить анимацию', () => { if (!confirm(`Удалить анимацию «${a.name}»?`)) return; edit(() => { d.animations = d.animations.filter((x) => x !== a); d.animId = d.animations[0]?.id || null; app.anim.time = 0; }); }, 'danger'),
        b(icon(app.anim.playing ? 'pause' : 'play', 14), 'Проиграть / пауза (пробел)', () => togglePlay(), app.anim.playing ? 'active' : ''),
        b(icon('stop', 14), 'В начало', () => { app.anim.playing = false; setTime(0); buildTop(); }),
        b([icon('copy', 14), 'Кадр'], 'Скопировать ключи всех костей в текущий момент', () => { clip = frameAt(a, snapT(app.anim.time)); toast(Object.keys(clip).length ? 'Кадр скопирован' : 'В этом моменте нет ключей'); }),
        b([icon('paste', 14), 'Кадр'], 'Вставить скопированный кадр в текущий момент', () => { if (!clip || !Object.keys(clip).length) return toast('Сначала скопируйте кадр'); edit(() => { for (const id in clip) for (const ch in clip[id]) setKey(a, id, ch, app.anim.time, clip[id][ch].v, clip[id][ch].e || 'linear'); }); }),
        b('Режим анимации', 'Вкл: 3D-вид показывает позу, а «Сдвиг», «Поворот» и «Размер» кости записывают ключ. Выкл: исходная поза и правка самой модели.', () => setOn(!app.anim.on), app.anim.on ? 'active' : ''));
    }
    top.replaceChildren(...kids);
  }
  function togglePlay() {
    const a = A(); if (!a) return;
    app.anim.playing = !app.anim.playing; app.anim.on = true;
    if (app.anim.playing && app.anim.time >= a.length - 1e-3) app.anim.time = 0;
    bus.emit('anim');
  }

  /* ----- строка ключа ----- */
  function buildKeys() {
    if (app.anim.playing && keyBar.contains(document.activeElement)) return; // не перестраиваем поля, пока в них печатают
    const d = doc(), a = A(), n = d.sel;
    if (!a) return keyBar.replaceChildren(h('span', { class: 'hint' }, 'Создайте анимацию кнопкой «плюс» или «Заготовки». Имена idle, walk, spawn, death BetterModel проигрывает сам, остальные запускаются механикой state.'));
    if (!n || n.type !== 'bone') return keyBar.replaceChildren(h('span', { class: 'hint' }, 'Выберите кость в таймлайне или в окне «Структура», чтобы поставить ключ. Ромбы можно перетаскивать, ПКМ по ромбу — удалить.'));
    const tr = () => a.bones[n.id] || {}, t = app.anim.time, ts = snapT(t);
    const vec = (ch, label, step) => {
      const v = sample(tr()[ch], t, ch);
      return [h('span', { class: 'lbl', style: { width: 'auto' } }, label), ...[0, 1, 2].map((i) => {
        const inp = h('input', { type: 'number', step, value: round(v[i], 100), title: 'XYZ'[i], style: { width: '50px' }, onchange: () => { const x = parseFloat(inp.value); if (isNaN(x)) return; const nv = [...sample(tr()[ch], app.anim.time, ch)]; nv[i] = x; edit(() => setKey(a, n.id, ch, app.anim.time, nv)); } });
        return inp;
      })];
    };
    const here = CHANNELS.map((ch) => (tr()[ch] || []).find((k) => Math.abs(k.t - ts) < 1e-4)).filter(Boolean);
    const ease = h('select', { title: 'Плавность перехода к этому ключу', disabled: !here.length, onchange: () => edit(() => { for (const k of here) { if (ease.value === 'linear') delete k.e; else k.e = ease.value; } }) },
      [['linear', 'Линейно'], ['smooth', 'Плавно'], ['step', 'Скачком']].map(([v, tx]) => h('option', { value: v, selected: (here[0]?.e || 'linear') === v }, tx)));
    keyBar.replaceChildren(h('b', null, n.name), h('span', { class: 'hint' }, `${round(t, 100)} с`), ...vec('rotation', 'Поворот°', 5), ...vec('position', 'Сдвиг', 0.5), ...vec('scale', 'Масштаб', 0.1), ease,
      b([icon('key', 11), 'Ключ'], 'Поставить ключ с текущими значениями', () => edit(() => { for (const ch of CHANNELS) if (ch === 'rotation' || tr()[ch]) setKey(a, n.id, ch, t, [...sample(tr()[ch], t, ch)]); })),
      b('Сброс позы', 'Ключ с нулевой позой в текущий момент', () => edit(() => { for (const ch of CHANNELS) if (ch === 'rotation' || tr()[ch]) setKey(a, n.id, ch, t, [...DEF[ch]]); })),
      b('Удалить ключ', 'Удалить ключ кости в текущий момент', () => { if (keyTimes(a, n.id).has(ts)) edit(() => removeKeys(a, n.id, ts)); }, 'danger'));
  }

  /* ----- таймлайн ----- */
  const scale = () => { const a = A(); return a ? Math.max(20, (canvas.parentElement.clientWidth - GUT - 16) / a.length) : 100; };
  function draw() {
    const d = doc(), a = A(), dpr = window.devicePixelRatio || 1, wrap = canvas.parentElement;
    rows = []; d.walk((n) => { if (n.type === 'bone') rows.push(n); });
    const w = wrap.clientWidth, hh = Math.max(wrap.clientHeight, HEAD + rows.length * ROW + 4);
    canvas.style.width = w + 'px'; canvas.style.height = hh + 'px'; canvas.style.position = 'static';
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(hh * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, w, hh);
    ctx.font = '11px Segoe UI'; ctx.textBaseline = 'middle';
    if (!a) { ctx.fillStyle = '#8a92a3'; ctx.fillText('Нет выбранной анимации', 10, 14); return; }
    const sc = scale(), X = (t) => GUT + 8 + t * sc;
    ctx.fillStyle = '#0d0d0d'; ctx.fillRect(0, 0, w, HEAD);
    const tick = sc >= 160 ? 0.1 : sc >= 60 ? 0.25 : sc >= 30 ? 0.5 : 1;
    for (let t = 0; t <= a.length + 1e-6; t += tick) {
      const major = Math.abs(t / (tick * 2) - Math.round(t / (tick * 2))) < 1e-6;
      ctx.fillStyle = major ? '#3a3a3a' : '#262626'; ctx.fillRect(Math.round(X(t)), major ? 0 : HEAD - 5, 1, major ? hh : 5);
      if (major) { ctx.fillStyle = '#8a92a3'; ctx.fillText(round(t, 100) + '', X(t) + 3, 8); }
    }
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(X(a.length), HEAD, w, hh);
    rows.forEach((n, i) => {
      const y = HEAD + i * ROW, isSel = d.selected === n.id;
      ctx.fillStyle = isSel ? '#1d3a66' : i % 2 ? '#090909' : '#0d0d0d'; ctx.fillRect(0, y, isSel ? w : GUT, ROW);
      ctx.fillStyle = a.bones[n.id] ? '#d8dce6' : '#6d7586'; ctx.fillText(n.name, 8, y + ROW / 2, GUT - 12);
      for (const [t, kind] of keyTimes(a, n.id)) {
        const moving = drag && drag.key != null && drag.row === n && Math.abs(drag.key - t) < 1e-4;
        const x = X(moving ? drag.t : t), cy = y + ROW / 2;
        ctx.fillStyle = kind === 'p' ? '#4f9dff' : kind === 'r' ? '#ffc94a' : kind === 's' ? '#e08bd0' : '#7fe08a';
        ctx.beginPath(); ctx.moveTo(x, cy - 5); ctx.lineTo(x + 5, cy); ctx.lineTo(x, cy + 5); ctx.lineTo(x - 5, cy); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = moving ? '#fff' : '#000'; ctx.lineWidth = 1; ctx.stroke();
      }
    });
    ctx.fillStyle = '#222'; ctx.fillRect(GUT, 0, 1, hh);
    const px = Math.round(X(app.anim.time));
    ctx.fillStyle = '#e2574c'; ctx.fillRect(px, 0, 1, hh); ctx.fillRect(px - 4, 0, 9, 5);
  }
  const hit = (ev) => {
    const r = canvas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, a = A();
    const row = y >= HEAD ? rows[Math.floor((y - HEAD) / ROW)] : null;
    const t = a ? Math.min(a.length, Math.max(0, snapT((x - GUT - 8) / scale()))) : 0;
    let key = null;
    if (a && row) for (const kt of keyTimes(a, row.id).keys()) if (Math.abs(GUT + 8 + kt * scale() - x) <= 6) key = kt;
    return { x, row, t, key };
  };
  canvas.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    const p = hit(ev), a = A();
    if (a && p.row && p.key != null) edit(() => removeKeys(a, p.row.id, p.key));
  });
  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || !A()) return;
    const p = hit(ev);
    canvas.setPointerCapture(ev.pointerId);
    app.anim.playing = false; app.anim.on = true;
    if (p.row && doc().selected !== p.row.id) { doc().selected = p.row.id; if (!['move', 'rotate', 'scale'].includes(app.tool)) setTool('rotate'); bus.emit('select'); }
    if (p.x >= GUT) { drag = { row: p.row, key: p.key, t: p.key ?? p.t }; app.anim.time = drag.t; }
    bus.emit('anim');
  });
  canvas.addEventListener('pointermove', (ev) => { if (!drag) return; drag.t = hit(ev).t; setTime(drag.t); });
  canvas.addEventListener('pointerup', () => {
    const d = drag; drag = null;
    if (d && d.key != null && Math.abs(d.t - d.key) > 1e-4) edit(() => moveKeys(A(), d.row.id, d.key, d.t)); else redraw();
  });

  /* ----- события и цикл ----- */
  const refresh = () => { if (app.tab !== 'mob') return; buildTop(); buildKeys(); redraw(); };
  bus.on('anim', () => { refresh(); bus.emit('pose'); });
  bus.on('pose', () => { buildKeys(); redraw(); });
  bus.on('doc', (d) => { if (d === doc()) refresh(); });
  bus.on('tab', () => { app.anim.playing = false; refresh(); });
  bus.on('select', () => { buildKeys(); redraw(); });
  new ResizeObserver(redraw).observe(canvas.parentElement);

  let last = performance.now();
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, ((now || last) - last) / 1000); last = now || last;
    const a = A();
    if (app.anim.playing && a && app.tab === 'mob') {
      let t = app.anim.time + dt;
      if (t >= a.length) { if (a.loop === 'loop') t %= a.length; else { t = a.length; app.anim.playing = false; buildTop(); } }
      app.anim.time = t;
      bus.emit('pose');
    }
    if (dirty && canvas.parentElement.clientWidth) { dirty = false; draw(); }
  })();
  return { el, togglePlay };
}
