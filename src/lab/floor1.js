// Лаборатория, первый этаж: предметы, загадки и шаги. Числа и ответы — из lab.json (их проверил генератор плана).
import { createQuest, SOUTH, WEST, NORTH, EAST } from './quest.js';
import { placeBooks } from './books.js';
import { placeLibrary } from './library.js';

const table = (head, rows) => `<table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const list = (a) => `<ul>${a.map((t) => `<li>${t}</li>`).join('')}</ul>`;
const HEX = { '#c8483e': 'красный', '#3f7be0': 'синий', '#d9b23a': 'жёлтый', '#46a35a': 'зелёный', '#8a5bd0': 'фиолетовый' };

export function floor1(L, world, ui, saved) {
  const Q = createQuest(L, world, ui, saved), { S, ent, draw, text, box, wall, front, grow, prop, lever, paper, deskPaper, panel } = Q, P = L.puzzle;
  S.wc ||= [-99, -99]; S.br ||= P.loads.map(() => false); S.lev ||= [...P.levers]; S.brake ||= [-99, -99, -99]; S.mir ||= [0, 0, 0];
  Q.power = () => (S.power ? 1 : 0.85); Q.amb = () => (S.power ? 0.6 : 0.45);   // до генератора — дежурный свет

  // ---------- двери
  for (const d of L.doors) if (L.locked.includes(d.id) || d.open === false) if (L.locked.includes(d.id)) Q.door(d.id, d.box, d.axis, d.mech);
  const card = 'Карта, уровень 3';
  const cardReader = (id, door, x, y, z, f, extra) => panel(id, () => (Q.opened(door) ? 'Считыватель: открыто' : 'Считыватель карт'), x, y, z, f, () => {
    if (Q.opened(door)) return; if (!Q.has(card)) { ui.sfx('bad'); ui.say('Нужна карта уровня 3', 'bad'); return; }
    const stop = extra?.(); if (stop) { ui.sfx('bad'); ui.say(stop, 'bad'); return; }
    Q.ok('Карта принята'); Q.unlock(door);
  }, () => Q.opened(door));

  // ================= КПП: ключи, журнал, замок
  const kb = prop('keyboard');
  for (let n = 1; n <= 8; n++) {
    const lx = (n - 0.5) * (kb.w / 8), k = box(kb, lx - 0.14, 1.0, 0.06, lx + 0.14, 1.75, 0.2), [cx, , cz] = box(kb, lx, 0, 0.15625, lx, 0, 0.15625);
    Q.thing(['key_' + (((n - 1) % 4) + 1), cx, 2.375, cz, SOUTH], () => S.key !== n && !(S.k3 && n === P.hook));
    text(front(box(kb, lx - 0.1, 1.85, 0, lx + 0.1, 2.05, 0.1), SOUTH), SOUTH, 0.2, String(n), { c: '#1c1f24', bg: '#e6e8e6' });
    ent({ id: 'hook' + n, name: `Ключ с крючка ${n}`, b: grow(k, 0.12), on: () => S.key !== n && !S.k3, use() { S.key = n; ui.sfx('item'); ui.say(`Вы взяли ключ с крючка ${n}`); } });
  }
  const d3 = prop('desk', 26, 26), g2 = prop('desk', 24, 33);
  text(front(box(d3, 2.15, 0.5, 1, 2.85, 0.72, 1.94), NORTH), NORTH, 0.17, 'СТОЛ №3', { c: '#fff', bg: '#23272c' });
  const journal = () => table(['Сотрудник', 'Вход', 'Выход', 'Пропуск'], P.journal.map((r) => [r[0], r[1], r[2] || '—', r[3]])) + '<p>На полях: «Код ворот: к номеру пропуска того, кто до сих пор внутри, прибавить сегодняшнее число».</p>';
  ent({ id: 'desk3', name: () => (S.k3 ? 'Журнал входа' : 'Ящик стола №3'), b: box(d3, 0.4, 0, 1.2, 2.6, 1.4, 2.1), use() {
    if (!S.k3) {
      if (!S.key) { ui.sfx('bad'); ui.say('Заперто. Ключи висят на доске у стены', 'bad'); return; }
      if (S.key !== P.hook) { ui.sfx('bad'); ui.say(`Ключ с крючка ${S.key} не подходит, он снова на доске`, 'bad'); S.key = 0; return; }
      S.k3 = 1; S.key = 0; Q.ok('Ящик открыт');
    }
    ui.doc({ title: 'Журнал входа', html: journal() });
  } });
  deskPaper('noteGuard', g2, 0.7, 'Записка сменщика', 'Записка', `<p>Опять всё перевесили. Теперь каждый ключ висит <b>на два крючка правее</b> своего номера, после восьмого снова первый.</p><p>Ключ от стола №3 не потеряй.</p>`);
  const pa = prop('passes');
  text(front(box(pa, 0, 1.65, 0, 5, 1.95, 0.1), SOUTH), SOUTH, 0.26, 'СДАННЫЕ ПРОПУСКА', { c: '#1c1f24', bg: '#e6e8e6' });
  paper('passes', 'Доска пропусков', box(pa, 2, 0.8, 0.08, 3, 1.5, 0.14), 'Сданные пропуска', '<p>На доске висит один пропуск: <b>Дорн, 7064</b>. Приписка: «ушёл через служебную дверь, пропуск сдал, в журнале не отметился».</p>');
  deskPaper('garage', prop('desk', 15, 16), 0.7, 'Лист выезда', 'Гараж: выезд', '<p>09:30, серый фургон. За рулём: <b>Сыч</b>. Обратно не возвращался.</p>');
  const cal = prop('calendar'), cb = wall(cal.x + 0.5, 2, 61, SOUTH, 0.9, 1.1, 0.06);
  paper('cal', 'Календарь', cb, 'Календарь', `<p>Сегодня <b>${P.day}-е</b>. Число обведено.</p>`, { model: ['calendar', cal.x + 0.5, 2, 61, SOUTH] });
  const rb = wall(25.5, 1.9, 61, SOUTH, 2.4, 1.5, 0.06);
  paper('roster', 'График дежурств', rb, 'График дежурств на КПП', `<p>Дежурные сменяются по кругу, начиная с 1-го числа:</p><p><b>${P.duty.join(' → ')} → ${P.duty[0]} → …</b></p>${table([1, 2, 3, 4, 5, 6, '…'], [[...P.duty, ...P.duty, '…']])}<p>Жетон дежурного лежит в его чемодане на досмотре.</p>`);
  text(front(rb, SOUTH, 0.8), SOUTH, 0.3, 'ДЕЖУРСТВА', { c: '#1c1f24' });
  panel('gate', () => (Q.opened('yard|kpp') ? 'Ворота открыты' : 'Кодовый замок ворот'), 22, 1.9, 36.5, WEST, () => {
    if (Q.opened('yard|kpp') || Q.busy()) return;
    ui.code({ title: 'Замок ворот КПП', n: 4, html: '<p>Наклейка: «к номеру пропуска прибавить сегодняшнее число».</p>' }, (v) => { if (v === P.kpp) { Q.ok('Ворота открываются'); Q.unlock('yard|kpp'); } else Q.bad('Неверный код.', 5); });
  }, () => Q.opened('yard|kpp'));

  // ================= досмотр
  P.cases.forEach((c, i) => {
    const x = 23 + i * 2, b = [x - 0.1, 1.56, 54.2, x + 1.1, 2.06, 54.8];
    const open = () => !!S.token && i === P.owners.indexOf('Орлов'); Q.thing(['case_' + (i + 1), x + 0.5, 1.56, 54.5, NORTH], () => !open()); if (P.owners[i] === 'Орлов') Q.thing(['case_open', x + 0.5, 1.56, 54.5, NORTH], open);
    for (const f of [NORTH, SOUTH]) text(front([b[0], 1.56, 54.19, b[3], 1.86, 54.81], f), f, 0.24, '№' + (i + 1), { c: '#1c1f24', bg: '#f2ead2' });
    ent({ id: 'case' + i, name: `Чемодан №${i + 1}, ${HEX[c]}`, b: grow(b, 0.1), use() {
      if (S.token) { ui.say('Жетон уже у вас'); return; } if (Q.busy()) return;
      if (P.owners[i] === 'Орлов') { S.token = 1; Q.give('Жетон дежурного'); } else { ui.sfx('siren'); Q.bad('Сирена! Чемодан чужой.', 8); }
    } });
  });
  deskPaper('caseNote', prop('desk', 25, 49), 2.2, 'Записка досмотра', 'Лента досмотра', `<p>Чемоданы стоят по номерам, №1 слева, №5 справа.</p>${list(P.caseRules)}<p>Пятый хозяин — Юдин.</p>`);
  panel('tokenReader', () => (Q.opened('kpp|reception') ? 'Дверь открыта' : 'Приёмник жетона'), 32, 1.9, 37.5, WEST, () => {
    if (Q.opened('kpp|reception')) return; if (!Q.has('Жетон дежурного')) { ui.sfx('bad'); ui.say('Нужен жетон сегодняшнего дежурного', 'bad'); return; }
    Q.take('Жетон дежурного'); Q.ok('Жетон принят'); Q.unlock('kpp|reception');
  }, () => Q.opened('kpp|reception'));

  // ================= приёмная
  const term = prop('terminal', 44, 30);
  text(front(box(term, 0, 0.3, 0, 3, 0.8, 0.95), SOUTH), SOUTH, 0.3, 'ДОПУСК В ХОЛЛ', { c: '#1c1f24' });
  ent({ id: 'term', name: 'Терминал допуска', b: box(term, 0, 0.7, 0, 3, 2, 1.05), use() {
    if (S.card) { ui.say('Карта уже выдана'); return; }
    if (!(Q.has('Половинка карты А') && Q.has('Половинка карты Б'))) {
      S.termSeen = 1; 
      ui.doc({ title: 'Терминал допуска', html: '<p>Допуск в лифтовой холл только по карте <b>начальника лаборатории</b>.</p><p>Карта повреждена. Чтобы восстановить, положите обе половинки, введите полное ФИО владельца и пароль.</p><p>Половинки хранятся раздельно: одна у владельца в <b>спальне</b>, вторая в <b>сейфе секретаря</b>.</p><p>Имя владельца смотрите в личном деле: <b>архив</b>, коридор администрации. Архив закрыт пожарной блокировкой: в системе <b>нет воды</b>.</p>' }); return;
    }
    if (Q.busy()) return;
    const names = ['Громов Сергей Игоревич', 'Вершинин Алексей Петрович', P.fio, 'Вершинина Анна Павловна'];
    ui.form({ title: 'Восстановление карты', html: '<p>Половинки приняты.</p>', fields: [{ label: 'ФИО владельца', options: names }, { label: 'Пароль', text: 1 }] }, ([n, pw]) => {
      if (names[n] === P.fio && String(pw).trim().toUpperCase() === P.word) { S.card = 1; S.termSeen = 1; Q.take('Половинка карты А'); Q.take('Половинка карты Б'); Q.give(card); } else Q.bad('Данные не совпали.', 5);
    });
  } });

  // ================= вода и пожарный щит
  [prop('valve', 73, 2), prop('valve', 79, 2)].forEach((p, i) => {
    const pipe = box(p, 0.35, -1, 0, 0.65, 3, 0.25), w = box(p, 0.1, 0.9, 0.3, 0.9, 1.7, 0.4), c = [p.x + 0.65, 2.3, p.y + 0.5];
    draw([[...pipe, 'copper_block']]); draw([[w[0], 2.25, w[2], w[3], 2.35, w[5], 'red_concrete'], [w[0], w[1], 2.45, w[3], w[4], 2.55, 'red_concrete']], () => ({ r: [S.water || Q.now - S.wc[i] < 20 ? 2.4 : 0, 0, 0], sp: 4 }), c);
    text(front(box(p, 0, 2, 0, 1, 2.4, 0.3), WEST), WEST, 0.3, () => (S.water ? 'открыт' : Q.now - S.wc[i] < 20 ? `${Math.ceil(20 - Q.now + S.wc[i])} с` : 'закрыт'), { c: '#fff', bg: '#23272c' });
    ent({ id: 'wc' + i, name: `Вентиль стояка, туалет ${i ? 'Ж' : 'М'}`, b: box(p, 0, 0.6, 0, 1, 2, 0.6), use() {
      if (S.water) { ui.say('Вода уже идёт'); return; } S.wc[i] = Q.now; ui.sfx('valve');
      if (Q.now - S.wc[1 - i] < 20) { S.water = 1; Q.ok('Давление поднялось: пожарный щит работает'); } else ui.say('Вентиль закроется сам через 20 секунд. Второй — в соседнем туалете');
    } });
  });
  const fp = prop('firepanel'), order = ['Выход', 'Газ', 'Тревога', 'Вода', 'Ток'];
  S.fire ||= 0;
  order.forEach((n, i) => {
    const b = box(fp, 0.05 + i * 0.6, 0.75, 0.12, 0.5 + i * 0.6, 1.15, 0.24), idx = P.fire.indexOf(n);
    draw([...b, 'white_concrete', P.fireCol[n]], () => ({ p: S.fire > idx ? [0, 0, -0.07] : [0, 0, 0], glow: S.fire > idx ? 1 : 0 }));
    text(front(box(fp, 0.03 + i * 0.6, 1.2, 0, 0.53 + i * 0.6, 1.4, 0.12), SOUTH), SOUTH, 0.15, n, { c: '#1c1f24' });
    ent({ id: 'fire_' + n, name: `Кнопка «${n}»`, b: grow(b, 0.04), use() {
      if (S.fire >= 5) return; if (!S.water) { S.fireSeen = 1; ui.sfx('bad'); ui.say('Щит мигает: «Нет воды. Откройте оба вентиля стояка в туалетах»', 'bad'); return; } if (Q.busy()) return;
      if (P.fire[S.fire] !== n) { S.fire = 0; Q.bad('Неверный порядок, щит сброшен.', 4); return; }
      S.fire++; ui.sfx('click'); if (S.fire === 5) { Q.ok('Блокировка архива снята'); Q.unlock('archive|cor_adm'); } else ui.say(`Принято: ${S.fire} из 5`, 'ok');
    } });
  });
  text(front(box(fp, 0, 1.45, 0, 3, 1.85, 0.12), SOUTH), SOUTH, 0.24, () => (S.water ? (S.fire >= 5 ? 'АРХИВ ОТКРЫТ' : 'НАЖМИТЕ ПО ИНСТРУКЦИИ') : 'НЕТ ВОДЫ'), { c: '#c8342a' });
  const fr = wall(63.5, 1.9, 1, SOUTH, 2.4, 1.6, 0.06);
  paper('fireRules', 'Инструкция к пожарному щиту', fr, 'Пожарный щит: порядок действий', `<p>Кнопок пять: ${[...P.fire].sort().join(', ')}.</p>${list(P.fireRules)}`);
  text(front(fr, SOUTH, 0.75), SOUTH, 0.3, 'ПОЖАРНЫЙ ЩИТ', { c: '#c8342a' });

  // ================= архив
  P.dossiers.forEach(([n, dep, boss], j) => {
    const x = 40 + 4 * Math.floor(j / 3), z = 3 + (j % 3) * 1.8, b = [x - 0.16, 2.0, z, x + 0.04, 2.56, z + 0.36];
    draw([[...b, 'white_concrete', dep === 'Охрана' ? '#7c8a4a' : '#b98a4a'], [b[0] + 0.02, b[1] + 0.3, z + 0.08, b[3] + 0.01, b[1] + 0.42, z + 0.28, 'white_concrete']]);
    ent({ id: 'dos' + j, name: `Досье: ${n}`, b: grow(b, 0.14), use() { S.dos = { ...S.dos, [j]: 1 }; ui.sfx('paper'); ui.doc({ title: 'Досье: ' + n, html: `<p>Отдел: <b>${dep}</b></p><p>Руководитель: <b>${boss || 'подчиняется дирекции'}</b></p>`, foot: `Прочитано: ${Object.keys(S.dos).length} из 12` }); } });
  });
  const ad = prop('desk', 39, 11), bosses = P.dossiers.map((d) => d[0]);
  ent({ id: 'archDesk', name: 'Стол выдачи досье', b: box(ad, 0.4, 0.5, 0, 3.6, 1.6, 1), use() {
    if (S.dossier) { ui.doc({ title: 'Досье Вершинина', html: '<p>Из папки вынуты три листа. Опись: «анкета — <b>отдел кадров</b>, медкарта — <b>медпункт</b>, ведомость — <b>бухгалтерия</b>».</p>' }); return; }
    if (Q.busy()) return;
    ui.pick({ title: 'Чьё досье забрать?', html: '<p>Нужен начальник лаборатории. Его имя стоит в чужих досье в поле «Руководитель».</p>', options: bosses }, (i) => {
      if (bosses[i] === P.boss) { S.dossier = 1; Q.give('Досье Вершинина'); ui.doc({ title: 'Досье Вершинина', html: '<p>Начальник найден. Но из папки вынуты три листа. Опись: «анкета — <b>отдел кадров</b>, медкарта — <b>медпункт</b>, ведомость — <b>бухгалтерия</b>».</p>' }); } else Q.bad('Этот человек не руководит лабораторией.', 6);
    });
  } });
  text(front(box(ad, 0.5, 0.4, 0, 3.5, 0.75, 1), NORTH), NORTH, 0.28, 'ВЫДАЧА ДОСЬЕ', { c: '#fff', bg: '#23272c' });

  // ================= три листа
  deskPaper('hr', prop('desk', 68, 50), 2.2, 'Анкета', 'Анкета сотрудника', `<p><b>${P.fio}</b></p><p>Должность: начальник лаборатории. Доступ: уровень 3.</p>`);
  const ms = prop('shelf', 53, 47);
  paper('med', 'Медкарта Вершинина', box(ms, 1.6, 1.0, 0.62, 2.1, 1.6, 0.7), 'Медкарта', '<p>Вершинин А. П. Диета: <b>по вторникам суп</b>, порция та же, что номером стоит в меню.</p><p>Повторный приём: когда снова забудет код от шкафчика.</p>');
  deskPaper('acc', prop('desk', 48, 73), 2.2, 'Ведомость', 'Ведомость на спецодежду', `<p>Вершинин А. П.: халат, 2 шт. Шкафчик <b>№${P.locker}</b> в раздевалке.</p><p>Код шкафчика: «номер блюда из меню и то, что на холодильнике».</p>`);

  // ================= столовая и часы
  const mn = wall(136.5, 1.9, 45, SOUTH, 4, 1.9, 0.06);
  paper('menu', 'Меню', mn, 'Меню столовой на две недели', `${table(['День', 'Нечётная неделя', '№', 'Чётная неделя', '№'], P.menu)}`);
  text(front(mn, SOUTH, 0.75), SOUTH, 0.5, 'МЕНЮ', { c: '#1c1f24' });
  const wk = wall(149, 2.1, 45, SOUTH, 0.9, 1, 0.06);
  paper('week', 'Календарь кухни', wk, 'Календарь кухни', `<p>Идёт <b>${P.week}-я</b> неделя года.</p>`, { model: ['week', 149, 2.1, 45, SOUTH] });
  const fg = prop('fridge'), mg = box(fg, 1.25, 1.65, 0.97, 1.7, 2.0, 1.02);
  paper('magnet', 'Магниты на холодильнике', mg, 'Холодильник', `<p>Два магнита-цифры: <b>${[...P.magnet].join(' и ')}</b>.</p>`, { tint: '#e8c53a' });
  text(front(mg, SOUTH), SOUTH, 0.26, P.magnet, { c: '#1c1f24' });
  const CN = { '#e0483e': 'красные', '#3f7be0': 'синие', '#46b35a': 'зелёные' };
  L.props.filter((p) => p.k === 'clock').forEach((p, i) => {
    const hour = P.clocks.find((c) => c[0] === p.color)[1], b = wall(p.x + 0.5, 2.1, p.y, SOUTH, 1.3, 1.3, 0.1);
    draw([...b, 'white_concrete', p.color]); text(front(b, SOUTH), SOUTH, 1.1, `${hour}`, { kind: 'clock' });
    ent({ id: 'clock' + i, name: `Часы, ${CN[p.color]}`, b: grow(b, 0.1), use() { S.clk = { ...S.clk, [i]: 1 }; ui.sfx('click'); ui.say(`Часы остановились. ${hour}:00`); } });
  });
  panel('lockDoor', () => (Q.opened('cor_s3|lockers') ? 'Раздевалка открыта' : 'Замок раздевалки'), 134, 1.9, 66, NORTH, () => {
    if (Q.opened('cor_s3|lockers') || Q.busy()) return;
    ui.code({ title: 'Замок раздевалки', n: 3, html: `<p>Под кнопками три наклейки: ${P.doorOrder.map((c) => `<i class="dot" style="background:${c}"></i>${{ '#e0483e': 'красная', '#3f7be0': 'синяя', '#46b35a': 'зелёная' }[c]}`).join(', ')}. На каждой нарисованы часы: по цифре с настоящих часов того же цвета.</p>` }, (v) => { if (v === P.clockCode) { Q.ok('Замок щёлкнул'); Q.unlock('cor_s3|lockers'); } else Q.bad('Неверный код.', 5); });
  }, () => Q.opened('cor_s3|lockers'));
  P.doorOrder.forEach((c, i) => draw([...wall(134.2 - i * 0.2, 1.72, 66, NORTH, 0.14, 0.14, 0.05), 'white_concrete', c]));

  // ================= раздевалка и прачечная
  const LORE = ['пусто', 'сменная обувь, 43-й размер', 'записка: «не ходи вниз без фонаря»', 'фото у лифта', 'кружка «лучший лаборант»', 'старый пропуск', 'кроссворд, решён наполовину', 'записка: «он реагирует на шаги»'];
  L.props.filter((p) => p.k === 'locker').forEach((p) => {
    const f = p.f, b = box(p, 0.02, 0, 0, 0.98, 2.2, 0.8);
    text(front(box(p, 0.3, 1.75, 0, 0.7, 2.05, 0.745), f), f, 0.3, String(p.n), { c: '#e9f1f4' });
    ent({ id: 'locker' + p.n, name: `Шкафчик №${p.n}`, b, use() {
      if (p.n !== P.locker) { ui.sfx('click'); ui.say(`Не заперт: ${LORE[p.n % LORE.length]}`); return; } if (S.receipt) { ui.say('Шкафчик пуст'); return; } if (Q.busy()) return;
      ui.code({ title: `Шкафчик №${p.n}`, n: 3, html: '<p>Владелец: Вершинин А. П.</p>' }, (v) => { if (v === P.lockCode) { S.receipt = 1; Q.give('Квитанция «2?8, Вт»'); } else Q.bad('Неверный код.', 5); });
    } });
  });
  P.tags.forEach(([n, day], i) => {
    const x = 164.15 + i * 0.86, b = [x, 1.6, 73.35, x + 0.66, 3.15, 73.65], tag = [x + 0.08, 2.4, 73.29, x + 0.58, 2.92, 73.71];
    const here = () => !(S.bedkey && n === P.tag); Q.thing(['robe_' + (i % 2 + 1), x + 0.33, 1.6, 73.5, SOUTH], here); draw([...tag, 'white_concrete', '#e9c86a'], () => ({ show: here() }));
    for (const f of [NORTH, SOUTH]) for (const [s, up, hh] of [[String(n), 0.7, 0.2], [day, 0.25, 0.18]]) text(front(tag, f, up), f, hh, () => (S.bedkey && n === P.tag ? null : s), { c: '#1c1f24' });
    ent({ id: 'tag' + n, name: `Халат, бирка ${n}, ${day}`, b: grow(b, 0.03), on: () => !(S.bedkey && n === P.tag), use() {
      if (S.bedkey) { ui.say('Ключ уже у вас'); return; } if (!S.receipt) { ui.say('Без квитанции халат не выдать', 'bad'); ui.sfx('bad'); return; } if (Q.busy()) return;
      if (n === P.tag) { S.bedkey = 1; Q.take('Квитанция «2?8, Вт»'); Q.give('Ключ от стола в спальне'); ui.say('Ключ лежал в кармане халата Вершинина. Кто где живёт, написано в плане расселения, в библиотеке'); } else Q.bad('Бирка не подходит к квитанции.', 5);
    } });
  });

  // ================= зеркала, библиотека, спальни
  L.props.filter((p) => p.k === 'mirror').forEach((p, i) => {
    const b = box(p, 0.15, 1.35, 0.06, 1.85, 2.45, 0.1);
    const m = box(p, 1, 0, 0, 1, 0, 0), at = [m[0], 1, m[2], p.f];   // надпись нарисована на самом стекле: tools/lab/models_art.mjs
    Q.thing(['mirror_fog', ...at], () => !S.mir[i]); Q.thing(['mirror_' + (i + 1), ...at], () => !!S.mir[i]);
    ent({ id: 'mir' + i, name: () => (S.mir[i] ? `Зеркало: «${P.mirrors[i]}»` : 'Запотевшее зеркало'), b: grow(b, 0.1), use() { S.mir[i] = 1; ui.sfx('paper'); ui.say(`Проступила надпись: «${P.mirrors[i]}»`); } });
  });
  deskPaper('beds', prop('desk', 147, 42), 1.2, 'План расселения', 'План расселения, спальни 1–6', `${list(P.bedRules)}<p>Живут: Вершинин, Кантор, Лисина, Мельник, Рябова, Юдин. По одному в комнате. Номера идут подряд от входа из северного конца коридора.</p>`);
  const DIARY = ['Рисунок: лифт и чёрная вода внизу.', 'Письмо домой: «Связи нет третий день».', 'Дневник: «Ночью под полом стучит. Инженеры говорят, трубы».', '', 'Список: батарейки, чай, беруши.', 'Записка: «Если погаснет свет, идите по красным лампам».'];
  for (let i = 0; i < 6; i++) {
    const p = prop('desk', 172, 10 * i + 2);
    deskPaper('diary' + i, p, 0.2, 'Бумаги на столе', `Спальня ${i + 1}`, `<p>${i === P.bed ? 'Фотография начальника лаборатории. На обороте: «вторая половина у секретаря».' : DIARY[i]}</p>`);
    ent({ id: 'bed' + i, name: 'Ящик стола', b: box(p, 1, 0.2, 0.2, 2.6, 0.85, 1.05), use() {
      if (S.halfA) { ui.say('Пусто'); return; } if (!Q.has('Ключ от стола в спальне')) { ui.sfx('bad'); ui.say('Ящик заперт, нужен ключ', 'bad'); return; } if (Q.busy()) return;
      if (i === P.bed) { S.halfA = 1; Q.take('Ключ от стола в спальне'); Q.give('Половинка карты А'); ui.say('В ящике половинка карты и записка: «вторая у секретаря»', 'ok'); } else Q.bad('Ключ не подходит к этому столу.', 5);
    } });
  }

  // ================= секретарь, сейф, дневник начальника
  const missing = { 0: ['Снимок из копировальной', 'снимок в копировальной'], 2: ['Снимок из дежурной', 'снимок в дежурной'] };
  P.photos.forEach(([date, red], i) => {
    const p = L.props.filter((q) => q.k === 'photo')[i], b = wall(p.x + 0.5, 2, 21, SOUTH, 1.3, 1.1, 0.06), m = missing[i], shown = () => !m || S['frame' + i];
    draw([[...b, 'dark_oak_planks']]); draw([...wall(p.x + 0.5, 2.1, 21, SOUTH, 1.1, 0.9, 0.075), 'white_concrete', '#8fa9b5'], () => ({ show: !!shown() }));
    text(front(b, SOUTH, 0.5), SOUTH, 0.36, () => (shown() ? date : null), { c: red ? '#c8342a' : '#1c1f24', ring: red, bg: '#f2ead2' });
    text([p.x + 0.5, 1.8, 21.02], SOUTH, 0.18, () => (shown() ? `рамка ${i + 1}` : m[1]), { c: '#fff', bg: '#23272c' });
    ent({ id: 'frame' + i, name: () => (shown() ? `Снимок ${date}${red ? ', дата обведена красным' : ''}` : 'Пустая рамка для снимка'), b: grow(b, 0.1), use() {
      if (shown()) { ui.say(red ? `${date}: дата обведена красным кружком` : `${date}: дата не обведена`); return; }
      if (!Q.has(m[0])) { ui.sfx('bad'); ui.say(`Рамка пуста. Подпись: «${m[1]}»`, 'bad'); return; }
      Q.take(m[0]); S['frame' + i] = 1; Q.ok('Снимок на месте');
    } });
  });
  [['photoA', prop('desk', 38, 74), 'Снимок из копировальной'], ['photoB', prop('desk', 64, 70), 'Снимок из дежурной']].forEach(([id, p, n]) => {
    const b = box(p, 2.1, 0.9, 0.2, 2.7, 0.93, 0.75);
    draw([...b, 'white_concrete', '#8fa9b5'], () => ({ show: !S[id] })); ent({ id, name: 'Фотография', b: grow(b, 0.15), on: () => !S[id], use() { S[id] = 1; Q.give(n); } });
  });
  text([58.5, 3.4, 21.03], SOUTH, 0.3, 'ТОЛЬКО КРАСНЫЕ ДНИ', { c: '#c8342a' });
  const sf = prop('safe', 64, 29), sb = box(sf, 0, 0, 0, 2, 1.55, 1.05);
  text(front(box(sf, 0.6, 0.9, 0, 1.4, 1.2, 1), WEST), WEST, 0.22, '__-__-__', { c: '#1c1f24' });
  ent({ id: 'safe', name: 'Сейф секретаря', b: sb, use() {
    if (S.halfB) { ui.say('Сейф пуст'); return; } if (Q.busy()) return;
    ui.code({ title: 'Сейф секретаря', n: 6, html: '<p>Гравировка: «числа красных дней, слева направо».</p>' }, (v) => { if (v === P.safe.replace(/-/g, '')) { S.halfB = 1; Q.give('Половинка карты Б'); Q.give('Фонарь без батареек'); } else Q.bad('Неверный код.', 5); });
  } });
  const cp = wall(69, 1.9, 21, SOUTH, 1.8, 1.1, 0.06);
  paper('cipher', 'Памятка на стене', cp, 'Памятка себе', '<p>Пароль терминала не записывать. Он в моём дневнике, на столе: спрятан в буквах.</p><p>Как читать, я оставил там, где моют руки, в жилом блоке.</p><p>Батарейки к фонарю лежат в кладовой.</p>');
  text(front(cp, SOUTH), SOUTH, 0.34, 'НЕ ЗАБЫТЬ', { c: '#1c1f24' });
  // дневник: горящие буквы, см. diary.js. Игрок забирает его с собой
  const dd = box(prop('desk', 71, 25), 3.4, 0.9, 0.6, 3.95, 1.0, 1.3), dg = (e) => [dd[0] + e, dd[2] + e, dd[3] - e, dd[5] - e], [ax, az, bx, bz] = dg(0), [cx, cz, ex, ez] = dg(0.02);
  draw([[ax, dd[1], az, bx, dd[1] + 0.025, bz, 'white_concrete', '#1f2a33'], [cx, dd[1] + 0.025, cz, ex, dd[1] + 0.075, ez, 'white_concrete', '#8d7a52'], [ax, dd[1] + 0.075, az, bx, dd[4], bz, 'white_concrete', '#1f2a33'], [(ax + bx) / 2 - 0.08, dd[4], (az + bz) / 2 - 0.08, (ax + bx) / 2 + 0.08, dd[4] + 0.012, (az + bz) / 2 + 0.08, 'white_concrete', '#ffcf5a']], () => ({ show: !S.diary }));
  ent({ id: 'diary', name: 'Дневник начальника', b: grow(dd, 0.08), on: () => !S.diary, use() { S.diary = 1; Q.give('Дневник начальника'); ui.sfx('paper'); ui.diary(0); } });
  const bt = box(prop('shelf', 73, 72), 2.6, 1.0, 0.65, 3.2, 1.3, 1.0);
  draw([...bt, 'lime_concrete'], () => ({ show: !S.batt })); text(front(box(prop('shelf', 73, 72), 1.8, 1.45, 0, 4.2, 1.75, 1.0), EAST), EAST, 0.22, 'БАТАРЕЙКИ', { c: '#fff', bg: '#23272c' });
  ent({ id: 'batt', name: 'Батарейки', b: grow(bt, 0.15), on: () => !S.batt, use() { S.batt = 1; Q.give('Батарейки'); } });
  Q.ticks.push(() => { if (S.batt && S.halfB && !S.flash) { S.flash = 1; Q.take('Батарейки'); Q.take('Фонарь без батареек'); Q.give('Налобный фонарь'); ui.say('Фонарь работает: клавиша F', 'ok'); } });

  // ================= холл, пар
  cardReader('readHall', 'cor_main|hall', 80, 1.9, 37.5, WEST);
  cardReader('readTech', 'cor_tech|hall', 96.5, 1.9, 33, SOUTH, () => (S.steamOff ? '' : 'За дверью пар. Его перекрывают в котельной, вход из южного коридора'));
  cardReader('readLift', 'hall|lift1', 90.5, 1.9, 50, NORTH, () => (!S.power ? 'Лифт обесточен. Нужен генератор в техкрыле' : !S.brakeOff ? 'Кабину держит тормоз: три рычага за лифтами' : ''));
  panel('readLift2', 'Считыватель, лифт 2', 104.5, 1.9, 50, NORTH, () => { ui.sfx('bad'); ui.say('Лифт 2 не отвечает. Кабины на месте нет', 'bad'); }, () => false);
  Q.ticks.push(() => { if (!S.hallSeen && Q.inRect(Q.room('hall'))) { S.hallSeen = 1; } });
  Q.steam.push({ box: [98.2, 1, 29, 102.8, 3.8, 32.6], on: () => !S.steamOff }, { box: [99, 1, 33, 102, 3, 34.5], on: () => !S.steamOff, thin: 1 });
  const svg = () => { const X = (i) => 40 + i * 70, n = P.ladder.length; return `<svg viewBox="0 0 290 ${n * 26 + 74}" class="pipes">${[0, 1, 2, 3].map((i) => `<path d="M${X(i)} 24V${n * 26 + 46}"/><text x="${X(i)}" y="16">вентиль ${i + 1}</text><text x="${X(i)}" y="${n * 26 + 64}">${P.pipes[i]}</text>`).join('')}${P.ladder.map((a, k) => `<path d="M${X(a)} ${44 + k * 26}H${X(a + 1)}" class="x"/>`).join('')}</svg>`; };
  const vs = wall(96.5, 1.9, 67, SOUTH, 2.4, 1.7, 0.06);
  paper('vent', 'Схема пара', vs, 'Схема паропроводов', () => `${svg()}<p>Как найти вентиль: от нужной надписи внизу ведите пальцем вверх. На каждой перемычке переходите в соседнюю трубу. Куда придёте наверху, тот вентиль и закрывать.</p>`);
  text(front(vs, SOUTH, 0.75), SOUTH, 0.3, 'СХЕМА ПАРА', { c: '#1c1f24' });
  for (let i = 0; i < 4; i++) {
    const p = prop('valve', 101, 69 + 2 * i), y = 2.3, z = p.y + 0.5;
    draw([101, 1, z - 0.15, 101.3, 5.9, z + 0.15, 'cut_copper']);
    draw([[101.32, y - 0.05, z - 0.45, 101.42, y + 0.05, z + 0.45, 'red_concrete'], [101.32, y - 0.45, z - 0.05, 101.42, y + 0.45, z + 0.05, 'red_concrete']], () => ({ r: [S.steamOff && i === P.valve ? 2.4 : 0, 0, 0], sp: 4 }), [101.37, y, z]);
    text([101.32, 3.1, z], EAST, 0.36, String(i + 1), { c: '#fff', bg: '#23272c' });
    ent({ id: 'bv' + i, name: `Вентиль ${i + 1}`, b: [101, 1.8, z - 0.5, 101.6, 2.9, z + 0.5], use() {
      if (S.steamOff) { ui.say('Пар уже перекрыт'); return; } if (Q.busy()) return; ui.sfx('valve');
      if (i === P.valve) { S.steamOff = 1; Q.ok('Пар в техкрыле стихает'); } else Q.bad('Зашипело в другой трубе. Вентиль возвращается.', 8);
    } });
  }

  // ================= генераторная и предохранители
  const F = ['A', 'B', 'C'], FC = ['#e0483e', '#3f7be0', '#46b35a'], sign = wall(142.5, 4.2, 8, SOUTH, 4, 0.9, 0.08);
  draw([...sign, 'black_concrete']); text(front(sign, SOUTH, 0.7), SOUTH, 0.28, () => (S.power ? 'ГЕНЕРАТОР РАБОТАЕТ' : S.slot0 && S.slot1 && S.slot2 ? 'ЗАЖГИТЕ ЛАМПЫ ПУЛЬТА' : 'НЕТ ПРЕДОХРАНИТЕЛЕЙ'), { c: '#ff8a5c' }); text(front(sign, SOUTH, 0.28), SOUTH, 0.22, 'A серверная · B щитовая · C мастерская', { c: '#d8f4f4' });
  F.forEach((n, i) => {
    const p = L.props.find((q) => q.k === 'slot' && q.label === n), b = box(p, 0.3, 1, 0.2, 0.7, 1.12, 0.7), on = () => S['slot' + i];
    draw([...b, 'black_concrete']); draw([[...box(p, 0.38, 1.1, 0.35, 0.62, 1.7, 0.6), 'white_concrete', FC[i]]], () => ({ show: !!on(), glow: 1 }));
    text(front(box(p, 0.2, 0.4, 0, 0.8, 0.8, 0.9), SOUTH), SOUTH, 0.36, n, { c: '#fff', bg: FC[i] });
    ent({ id: 'slot' + i, name: `Слот ${n}`, b: box(p, 0, 0.2, 0, 1, 1.8, 1), use() {
      S.genSeen = 1; if (on()) { ui.say('Предохранитель на месте'); return; } const it = `Предохранитель ${n}`;
      if (!Q.has(it)) { ui.sfx('bad'); ui.say(`Слот пуст. Предохранитель ${n}: ${['серверная', 'щитовая', 'мастерская'][i]}`, 'bad'); return; } Q.take(it); S['slot' + i] = 1; Q.ok(`Предохранитель ${n} вставлен`);
    } });
  });
  const st = prop('terminal', 94, 16);
  text(front(box(st, 0, 0.3, 0, 3, 0.8, 0.95), SOUTH), SOUTH, 0.28, 'ЯЩИК A: 4 ЦВЕТА', { c: '#1c1f24' });
  ent({ id: 'master', name: 'Терминал серверной', b: box(st, 0, 0.7, 0, 3, 2, 1.05), use() {
    if (S.fA) { ui.say('Ящик уже открыт'); return; }
    ui.master({ title: 'Цветовой замок', colors: P.wool, n: 4, score: (g) => { const ex = g.filter((c, i) => c === P.secret[i]).length; let all = 0; for (let c = 0; c < 6; c++) all += Math.min(g.filter((x) => x === c).length, P.secret.filter((x) => x === c).length); return [ex, all - ex]; } }, () => { S.fA = 1; Q.give('Предохранитель A'); });
  } });
  const bp = prop('breakers');
  P.loads.forEach((v, i) => {
    const lx = 0.35 + i * 1.08, b = box(bp, lx, 0.8, 0.12, lx + 0.4, 1.5, 0.2), c = front(b, SOUTH);
    draw([...b, 'gray_concrete']); draw([-0.07, -0.04, 0, 0.07, 0.3, 0.1, 'red_concrete'], () => ({ r: [0, 0, S.br[i] ? 0 : Math.PI], sp: 14, glow: S.br[i] ? 1 : 0 }), c);
    text([c[0], 2.75, c[2]], SOUTH, 0.28, String(v), { c: '#1c1f24' });
    ent({ id: 'br' + i, name: `Рубильник ${i + 1}, нагрузка ${v}`, b: grow(b, 0.12), use() {
      if (S.fB) { ui.say('Ящик уже открыт'); return; } S.br[i] = !S.br[i]; ui.sfx('click'); const on = P.loads.map((_, k) => k).filter((k) => S.br[k]), sum = on.reduce((a, k) => a + P.loads[k], 0);
      if (on.some((k) => S.br[k + 1])) { S.br = P.loads.map(() => false); Q.bad('Соседние рубильники замкнули, всё выбило.', 3); return; }
      if (on.length === 4 && sum === 25) { S.fB = 1; Q.give('Предохранитель B'); } else ui.say(`Включено ${on.length} из 4, нагрузка ${sum} из 25`);
    } });
  });
  text(front(box(bp, 0, 2.05, 0, 11, 2.55, 0.12), SOUTH), SOUTH, 0.3, () => { const on = P.loads.filter((_, k) => S.br[k]); return `РОВНО 4 РУБИЛЬНИКА · НАГРУЗКА ${on.reduce((a, b) => a + b, 0)} / 25 · СОСЕДНИЕ НЕЛЬЗЯ`; }, { c: '#c8342a' });

  // мастерская: пластина наверху, трубка в ящике, контакт за панелью ламп
  const part = (id, item, name, b, tint, on = () => true) => { draw([...b, 'white_concrete', tint], () => ({ show: on() && !S[id], glow: 0.4 })); ent({ id, name, b: grow(b, 0.2), on: () => on() && !S[id], use() { S[id] = 1; Q.give(item); } }); };
  part('plate', 'Медная пластина', 'Медная пластина', [124.7, 4, 3.3, 125.3, 4.08, 3.7], '#e08a4a');
  part('keyW', 'Ключ от ящика', 'Ключ от ящика', box(prop('desk', 127, 6), 0.8, 0.9, 1, 1.2, 0.95, 1.3), '#e8c53a');
  const ws = prop('safe', 128, 13);
  ent({ id: 'boxW', name: 'Ящик мастера', b: box(ws, 0, 0, 0, 2, 1.55, 1.05), use() { if (S.tube) { ui.say('Пусто'); return; } if (!Q.has('Ключ от ящика')) { ui.sfx('bad'); ui.say('Заперто. Ключ где-то в мастерской', 'bad'); return; } S.tube = 1; Q.take('Ключ от ящика'); Q.give('Стеклянная трубка'); } });
  const sm = prop('simon'), SC = ['#e0483e', '#e8c53a', '#46b35a', '#3f7be0'], R = [3, 5, 7]; let play = null, got = 0;
  S.simon ||= 0;
  const padOn = (i) => play && play.lit === i;
  SC.forEach((c, i) => {
    const b = box(sm, 0.35 + i * 0.9, 1.1, 0.12, 0.95 + i * 0.9, 1.7, 0.2);
    draw([...b, 'white_concrete', c], () => ({ glow: padOn(i) || (Q.flashPad === i && Q.now < Q.flashT) ? 1.6 : 0, p: padOn(i) ? [0.05, 0, 0] : [0, 0, 0] }));
    ent({ id: 'pad' + i, name: `Лампа ${['красная', 'жёлтая', 'зелёная', 'синяя'][i]}`, b: grow(b, 0.08), use() {
      if (S.contact) return; if (play) return; if (!S.simReady) { ui.say('Сначала нажмите «Старт»'); return; }
      Q.flashPad = i; Q.flashT = Q.now + 0.3; ui.sfx('pad' + i);
      if (P.simon[got] !== i) { got = 0; S.simReady = 0; S.simon = 0; ui.sfx('bad'); ui.say('Ошибка. Начните заново кнопкой «Старт»', 'bad'); return; }
      if (++got === R[S.simon]) { got = 0; S.simReady = 0; S.simon++; if (S.simon === 3) { S.contact = 1; Q.give('Контакт'); } else { Q.ok(`Верно. Дальше ${R[S.simon]} ламп`); start(); } }
    } });
  });
  const start = () => { play = { i: -1, t: 0.6, lit: -1 }; got = 0; S.simReady = 0; };
  const sbtn = box(sm, 1.6, 0.5, 0.12, 2.4, 0.85, 0.2); draw([...sbtn, 'light_gray_concrete']); text(front(sbtn, EAST), EAST, 0.2, 'СТАРТ', { c: '#1c1f24' });
  text(front(box(sm, 0, 1.9, 0, 4, 2.3, 0.12), EAST), EAST, 0.28, () => (S.contact ? 'ОТКРЫТО' : `ПОВТОРИТЕ ЛАМПЫ · ${S.simon}/3`), { c: '#d8f4f4' });
  ent({ id: 'simStart', name: 'Старт', b: grow(sbtn, 0.08), use() { if (S.contact || play) return; ui.sfx('click'); start(); } });
  Q.ticks.push((dt) => { if (!play) return; play.t -= dt; if (play.t > 0) return; if (play.lit >= 0) { play.lit = -1; play.t = 0.18; if (play.i + 1 >= R[S.simon]) { play = null; S.simReady = 1; ui.say('Ваша очередь'); } } else { play.i++; play.lit = P.simon[play.i]; play.t = 0.5; ui.sfx('pad' + play.lit); } });
  Q.simonReady = () => !!S.simReady && !play;
  ent({ id: 'bench', name: 'Верстак: собрать предохранитель C', b: box(prop('bench'), 0, 0.5, 0, 3, 1.5, 2), use() {
    if (S.fC) { ui.say('Предохранитель уже собран'); return; } const need = ['Медная пластина', 'Стеклянная трубка', 'Контакт'].filter((n) => !Q.has(n)); if (need.length) { ui.sfx('bad'); ui.say('Не хватает: ' + need.join(', ').toLowerCase(), 'bad'); return; }
    ['Медная пластина', 'Стеклянная трубка', 'Контакт'].forEach(Q.take); S.fC = 1; Q.give('Предохранитель C');
  } });
  const bn = front(box(prop('bench'), 0.2, 0.3, 0, 2.8, 0.7, 2), SOUTH); text(bn, SOUTH, 0.2, 'ПЛАСТИНА + ТРУБКА + КОНТАКТ', { c: '#fff', bg: '#23272c' });

  // ================= запуск и тормоз
  const lv = prop('levers'), fuses = () => S.slot0 && S.slot1 && S.slot2;
  for (let i = 0; i < 5; i++) lever('lev' + i, `Рычаг пульта ${i + 1}`, box(lv, 0.3 + i, 1, 0.3, 0.7 + i, 1.14, 0.7), 4, () => S.lev[i], () => {
    if (S.power) return; if (!fuses()) { ui.sfx('bad'); ui.say('Без трёх предохранителей пульт мёртв', 'bad'); return; }
    ui.sfx('click'); for (const k of [i - 1, i, i + 1]) if (k >= 0 && k < 5) S.lev[k] = !S.lev[k]; if (S.lev.every(Boolean)) { S.power = 1; ui.sfx('power'); ui.say('Генератор запущен: свет на всём этаже', 'ok'); } else ui.say(`Горят лампы: ${S.lev.map((v, k) => (v ? k + 1 : 0)).filter(Boolean).join(', ') || 'ни одной'}`);
  });
  text(front(box(lv, 0, 0.35, 0, 5, 0.75, 0.8), SOUTH), SOUTH, 0.24, 'ЗАЖГИТЕ ВСЕ ПЯТЬ ЛАМП', { c: '#fff', bg: '#23272c' });
  [87, 100, 113].forEach((x, i) => lever('brake' + i, `Тормоз лифта ${i + 1}`, wall(x + 0.5, 1.7, 55, SOUTH, 0.5, 0.8, 0.2), SOUTH, () => S.brakeOff || Q.now - S.brake[i] < 25, () => {
    if (S.brakeOff) return; if (!S.power) { ui.sfx('bad'); ui.say('Привод тормоза обесточен', 'bad'); return; } S.brake[i] = Q.now; ui.sfx('click');
    const n = S.brake.filter((t) => Q.now - t < 25).length; if (n === 3) { S.brakeOff = 1; Q.ok('Тормоз отпущен, лифт 1 свободен'); } else ui.say(`Рычаг держится 25 секунд. Опущено ${n} из 3`);
  }));
  Q.timer = () => { const a = S.brakeOff ? [] : S.brake.map((t) => 25 - Q.now + t).filter((t) => t > 0), b = S.water ? [] : S.wc.map((t) => 20 - Q.now + t).filter((t) => t > 0); const t = a.length ? Math.min(...a) : b.length ? Math.min(...b) : 0; return t > 0 ? { t, label: a.length ? 'Рычаги тормоза' : 'Вентиль закроется' } : null; };
  const dn = wall(93.5, 1.8, 60, NORTH, 1, 1.4, 0.1); draw([...dn, 'gray_concrete']);
  const db = wall(93.5, 2, 60, NORTH, 0.4, 0.4, 0.16); draw([...db, 'lime_concrete'], () => ({ glow: 1 })); text(front(db, NORTH), NORTH, 0.3, '−1', { c: '#10240c' });
  ent({ id: 'down', name: 'Кнопка «−1»', b: grow(db, 0.2), use() { S.down = 1; ui.sfx('door'); ui.finish(1); } });

  // ================= шаги
  const O = (id) => () => Q.opened(id);
  Q.steps.push(
    { id: 'keys', title: 'Пост охраны: 8 ключей', goal: 'Откройте стол №3 на посту охраны', hint: 'Записка сменщика лежит у южной стены поста. Ключ №3 сдвинут на два крючка вправо, значит он на пятом.', done: () => S.k3, bot: ['noteGuard', 'hook' + P.hook, 'desk3'] },
    { id: 'journal', title: 'Журнал: трое не вышли', goal: 'Узнайте, кто из троих ещё внутри: проверьте комнату охраны и гараж', hint: 'Доска пропусков в комнате охраны говорит про Дорна, лист выезда в гараже — про Сыча. Остаётся Мельник, 4718.', done: () => S.passes && S.garage, bot: ['passes', 'garage'] },
    { id: 'roster', title: 'Число и график дежурств', goal: 'Найдите календарь и график дежурств', hint: 'Календарь в комнате охраны, график — в оружейной за ней.', done: () => S.cal && S.roster, bot: ['cal', 'roster'] },
    { id: 'gate', title: 'Замок ворот', goal: 'Введите код на воротах КПП: пропуск плюс сегодняшнее число', hint: `4718 + 19 = ${P.kpp}. Панель справа от поста охраны, у самих ворот.`, done: O('yard|kpp'), bot: [['gate', P.kpp]] },
    { id: 'cases', title: 'Досмотр: чей чемодан', goal: 'Найдите жетон сегодняшнего дежурного и откройте вторую дверь КПП', hint: '19-го дежурит Орлов. По правилам на столе он четвёртый: Гаврин, Кантор, Рябова, Орлов, Юдин. Приёмник жетона слева от двери.', done: O('kpp|reception'), bot: ['caseNote', 'case' + P.owners.indexOf('Орлов'), 'tokenReader'] },
    { id: 'term', title: 'Приёмная', goal: 'Осмотрите терминал допуска', hint: 'Терминал стоит в центре приёмной.', done: () => S.termSeen, bot: ['term'] },
    { id: 'water', title: 'Туалеты: давление воды', goal: 'Архив закрыт пожарной блокировкой: поднимите давление воды', hint: 'В туалетах М и Ж у дальней стены по вентилю. После первого есть 20 секунд на второй.', done: () => S.water, bot: ['wc0', 'wc1'] },
    { id: 'fire', title: 'Пожарный щит', goal: 'Снимите блокировку архива кнопками на щите', hint: 'Инструкция висит в переговорной. Порядок: тревога, ток, газ, вода, выход.', done: O('archive|cor_adm'), bot: ['fireRules', ...P.fire.map((n) => 'fire_' + n)] },
    { id: 'archive', title: 'Архив: 12 досье', goal: 'Узнайте, кто начальник лаборатории, и заберите его досье', hint: 'У шестерых из лаборатории руководитель Вершинин. Досье выдают на столе в конце архива.', done: () => S.dossier, bot: ['dos2', 'dos3', ['archDesk', bosses.indexOf(P.boss)]] },
    { id: 'sheets', title: 'Три листа досье', goal: 'Соберите листы: отдел кадров, медпункт, бухгалтерия', hint: 'Отдел кадров и медпункт — из главного коридора, бухгалтерия — из южного.', done: () => S.hr && S.med && S.acc, bot: ['hr', 'med', 'acc'] },
    { id: 'menu', title: 'Столовая: код шкафчика', goal: 'Сложите код шкафчика: меню, номер недели и холодильник', hint: `Неделя 51-я, нечётная. Вторник, грибной суп, №4. Магниты ${P.magnet}. Код ${P.lockCode}.`, done: () => S.menu && S.week && S.magnet, bot: ['menu', 'week', 'magnet'] },
    { id: 'clocks', title: 'Трое часов', goal: 'Откройте раздевалку: на замке три цветные наклейки', hint: `Часы тех же цветов: красные в комнате отдыха (4), синие в библиотеке (9), зелёные в спортзале (2). По наклейкам ${P.clockCode}.`, done: O('cor_s3|lockers'), bot: ['clock0', 'clock1', 'clock2', ['lockDoor', P.clockCode]] },
    { id: 'locker', title: `Шкафчик №${P.locker}`, goal: 'Откройте шкафчик Вершинина', hint: `Код из столовой: ${P.lockCode}.`, done: () => S.receipt, bot: [['locker' + P.locker, P.lockCode]] },
    { id: 'laundry', title: 'Прачечная', goal: 'Найдите халат по надорванной квитанции «2?8, Вт»', hint: `Начинается на 2, кончается на 8, сдан во вторник: бирка ${P.tag}.`, done: () => S.bedkey, bot: ['tag' + P.tag] },
    { id: 'mirrors', title: 'Зеркала', goal: 'Протрите запотевшие зеркала в душевой и двух туалетах рядом', hint: 'Душевая, туалет М и туалет Ж в южном коридоре жилого блока.', done: () => S.mir.every(Boolean), bot: ['mir0', 'mir1', 'mir2'] },
    { id: 'bed', title: 'Чья спальня', goal: 'Найдите комнату Вершинина: план расселения в библиотеке', hint: 'Кантор 1, Мельник 2, Рябова 3, Вершинин 4, Юдин 5, Лисина 6. Ключ подходит к столу в спальне 4.', done: () => S.halfA, bot: ['beds', 'bed' + P.bed] },
    { id: 'photos', title: 'Пустые рамки', goal: 'Верните два снимка в рамки у секретаря', hint: 'Один снимок на столе в копировальной, второй на столе в дежурной. Обе комнаты в южном коридоре.', done: () => S.frame0 && S.frame2, bot: ['photoA', 'photoB', 'frame0', 'frame2'] },
    { id: 'safe', title: 'Сейф секретаря', goal: 'Откройте сейф: код — красные дни со снимков', hint: `Числа обведённых дат по порядку: 12, 31, 24. Код ${P.safe.replace(/-/g, '')}.`, done: () => S.halfB, bot: [['safe', P.safe.replace(/-/g, '')]] },
    { id: 'cipher', title: 'Дневник и батарейки', goal: 'Заберите дневник начальника, разгадайте в нём пароль и найдите батарейки для фонаря', hint: `На зеркалах: «читай красные с конца». Выпишите горящие буквы из красных записей, от последней к первой: ${P.word}. Батарейки на полке в кладовой.`, done: () => (S.diary || S.card) && S.batt, bot: ['cipher', 'diary', 'batt'] },
    { id: 'card', title: 'Карта главного', goal: 'Восстановите карту на терминале в приёмной', hint: `${P.fio}, пароль ${P.word}.`, done: () => S.card, bot: [['term', [2, P.word]]] },
    { id: 'hall', title: 'Холл с лифтами', goal: 'Откройте картой дверь в холл', hint: 'Дверь в конце главного коридора, считыватель слева от неё.', done: () => Q.opened('cor_main|hall') && S.hallSeen, bot: ['readHall', () => { S.hallSeen = 1; }] },
    { id: 'steam', title: 'Пар в техкрыле', goal: 'Перекройте пар: схема в вентиляции, вентили в котельной', hint: 'Ведите пальцем вверх от «Техкрыло», на каждой перемычке переходя в соседнюю трубу. Нужен вентиль 4.', done: () => S.steamOff, bot: ['vent', 'bv' + P.valve] },
    { id: 'tech', title: 'Вход в техкрыло', goal: 'Откройте северную дверь холла и осмотрите генератор', hint: 'Считыватель в холле слева от северной двери. Генераторная в восточном конце коридора.', done: () => Q.opened('cor_tech|hall') && S.genSeen, bot: ['readTech', 'slot0'] },
    { id: 'fuseA', title: 'Серверная: предохранитель A', goal: 'Подберите четыре цвета на терминале серверной', hint: 'Цвета: ' + P.secret.map((i) => ['красный', 'жёлтый', 'зелёный', 'синий', 'фиолетовый', 'белый'][i]).join(', ') + '.', done: () => S.fA, bot: [['master', P.secret]] },
    { id: 'fuseB', title: 'Щитовая: предохранитель B', goal: 'Включите ровно 4 рубильника с нагрузкой 25, соседние нельзя', hint: 'Рубильники ' + P.breakers.map((i) => i + 1).join(', ') + '.', done: () => S.fB, bot: P.breakers.map((i) => 'br' + i) },
    { id: 'fuseC', title: 'Мастерская: предохранитель C', goal: 'Найдите три детали и соберите предохранитель на верстаке', hint: 'Пластина лежит наверху ящиков у северной стены. Ключ на столе справа, он от железного ящика. Контакт выдаст панель с четырьмя лампами.', done: () => S.fC, bot: ['plate', 'keyW', 'boxW', 'SIMON', 'bench'], solve() { ['plate', 'tube', 'contact'].forEach((k) => { S[k] = 1; }); ['Медная пластина', 'Стеклянная трубка', 'Контакт', 'Ключ от ящика'].forEach(Q.take); S.keyW = 1; S.fC = 1; Q.give('Предохранитель C'); } },
    { id: 'slots', title: 'Три предохранителя', goal: 'Вставьте предохранители в слоты генератора', hint: 'Слоты A, B, C перед генератором.', done: fuses, bot: ['slot0', 'slot1', 'slot2'] },
    { id: 'levers', title: 'Пять рычагов', goal: 'Зажгите все пять ламп на пульте генератора', hint: 'Рычаг меняет свою лампу и соседние. Из начального положения: ' + P.press.map((i) => i + 1).join(', ') + '.', done: () => S.power, bot: P.press.map((i) => 'lev' + i) },
    { id: 'brake', title: 'Тормоз лифта', goal: 'Опустите три рычага за лифтами за 25 секунд', hint: 'Входы из южного коридора: два щитка и лебёдка между ними. Начните с крайнего.', done: () => S.brakeOff, bot: ['brake0', 'brake1', 'brake2'] },
    { id: 'lift', title: 'Лифт вниз', goal: 'Откройте картой лифт 1 и нажмите «−1»', hint: 'Считыватель в холле справа от двери лифта 1, если стоять к ней лицом.', done: () => S.down, bot: ['readLift', 'down'] },
  );
  placeBooks(Q, 0); placeLibrary(Q);
  return Q;
}
