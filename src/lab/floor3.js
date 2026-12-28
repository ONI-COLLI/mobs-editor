// Лаборатория, третий этаж: опыты, камеры с подопытными, провал со скалком, зал образца 07, хранилище. Боковые комнаты есть, путь к выходу один.
import { createQuest, SOUTH, WEST, NORTH, EAST } from './quest.js';
import { placeBooks } from './books.js';

const SUB = 'Мобы/Подопытные/', KEY = 'Фиолетовый ключ';
/** Голоса подопытных: высота столбиков на экранах переговорных устройств. Соседи похожи, поэтому смотреть надо внимательно. */
export const WAVES = ['▁▂▁▁▃▁▁', '▅▂▅▂▅▂▅', '▁▃▁▁▂▁▁', '▂▃▅▇▅▃▂', '▂▃▄▅▆▇▇', '▅▂▅▁▅▂▅'];
const CELLS = [ // подопытный: модель, где стоит, куда смотрит, что делает, когда его слушают, и сколько это длится
  ['01 Лежачий', [105, 1, 4.3], SOUTH, 'listen', 3.2], ['02 Качающийся', [105.2, 1, 14.7], NORTH, 'cower', 3.6], ['03 Ползущий', [95.2, 1, 4], SOUTH, 'scream', 2.6],
  ['04 Тяжёлая голова', [95.6, 1, 14.6], NORTH, 'pain', 3], ['05 Вросший', [86.5, 1, 1.55], SOUTH, 'reach', 2.8], ['06 Двое', [86, 1, 14.9], NORTH, 'argue', 3.6],
];
export const HOLD = 14, NOTE = ['#1f9aa5', '#e07a1f', '#8a4fd0'], NOTEB = ['cyan_concrete', 'orange_concrete', 'purple_concrete'], NAMES = ['низкий', 'средний', 'высокий'];
const RAD = [Math.PI, Math.PI / 2, 0, -Math.PI / 2], ease = (t) => t * t * (3 - 2 * t);

export function floor3(L, world, ui, saved) {
  const Q = createQuest(L, world, ui, saved), { S, ent, draw, text, wall, front, grow, paper, panel } = Q, P = L.puzzle;
  S.flash = 1; S.noise = 0; S.isle ||= 0; S.heard ||= []; if (!S.items.length) S.items.push('Налобный фонарь');
  const flick = () => S.alarm && Q.now % 7 < 0.35;
  Q.power = () => (S.alarm ? (flick() ? 0.5 : 0) : 1); Q.amb = () => (S.alarm ? 0.24 : 0.34);
  for (const id of ['garden|film', 'clinic|baths', 'baths|passage', 'passage|visit', 'garden|ncor', 'ncor|eat', 'ncor|sport', 'ncor|klass', 'ncor|wash', 'gallery|viv', 'morgue|freeze', 'gallery|post', 'lobby|motor', 'oper|prep', 'ward|wait', 'wait|svc', 'svc|store', 'wait|exam1', 'wait|exam2', 'wait|exam3', 'south|mess', 'south|bunk', 'bunk|power', 'south|wc', 'south|chem', 'south|comp', 'gallery|morgue', 'gallery|dress', 'lobby|south', 'south|rest', 'south|view', 'south|office', 'south|meet', 'lobby|gallery']) S.open[id] = 1;   // боковые комнаты не заперты
  for (const d of L.doors) if (d.id !== 'sound|cells') Q.door(d.id, d.box, d.axis, d.mech);

  // ================= шлюз: душ дезинфекции, потом дверь
  let wash = -99;
  panel('washBtn', 'Пуск дезинфекции', 166.5, 1.9, 8, NORTH, () => { if (S.wash || Q.now - wash < 3) return; wash = Q.now; ui.sfx('water'); ui.say('Дезинфекция: три секунды'); }, () => S.wash);
  Q.ticks.push(() => { if (wash > 0 && !S.wash && Q.now - wash > 3) { S.wash = 1; Q.unlock('lock|ward'); Q.ok('Обработка закончена, дверь открыта'); } });
  Q.steam.push({ box: [163.5, 1, 1.5, 171.5, 4, 6.5], on: () => wash > 0 && Q.now - wash < 3 });
  const pass = (id, door, x, z, f, need, no) => panel(id, 'Кнопка двери', x, 1.9, z, f, () => { if (Q.opened(door)) return; if (need && !need()) { ui.sfx('bad'); ui.say(no, 'bad'); return; } Q.unlock(door); }, () => Q.opened(door));
  pass('bStairs', 'stairs|lock', 173, 2.5, EAST);

  // ================= приёмная и операционная
  paper('list', 'Список добровольцев', [148.9, 1.9, 11.2, 149.4, 1.93, 11.75], 'Список добровольцев', '<p>Набор: <b>240 человек</b>. Обещано: лечение от старости, бесплатно.</p><p>Принято: 240. Отказались после беседы: 0. Беседа с отказавшимися не записана.</p><p>Выписано домой: <b>0</b>.</p><p>В графе «Диагноз» у всех одно и то же: «здоров».</p>');
  pass('bWard', 'ward|oper', 147, 8.6, EAST, () => S.list, 'Замок мигает: «Дежурный обязан просмотреть список на столе»');
  paper('protocol', 'Протокол операции', [138.75, 1.7, 5.12, 139.25, 1.73, 5.72], 'Протокол операции № 31', '<p>Пациент в сознании. Наркоз отменён приказом: «скалку нужен бодрствующий».</p><p>Ткань прижилась за девять минут. Пациент перестал отвечать на имя, но поворачивается на звук.</p><p>Итог: <b>успех</b>. Перевести в слуховую, затем в камеру.</p>');
  pass('bOper', 'oper|sound', 133, 8.6, EAST, () => S.protocol, 'Замок мигает: «Протокол не прочитан». Он остался на операционном столе');

  // ================= слуховая: шесть нот с магнитофона, ответ — с последней к первой
  const pipeX = [119, 121, 123, 125, 127], hit = pipeX.map(() => -9), M = P.melody; let play = -99, said = -1, got = [];
  pipeX.forEach((x, i) => {                    // 0 — самая длинная труба, самый низкий звук
    const h = 3.7 - i * 0.55, b = [x + 0.2, 1.3, 1.15, x + 0.8, 1.3 + h, 1.75];
    draw([[...b, 'cut_copper'], [x + 0.14, 1.3 + h, 1.09, x + 0.86, 1.42 + h, 1.81, 'copper_block'], [x + 0.1, 1, 1.05, x + 0.9, 1.3, 1.85, 'polished_deepslate']]);
    draw([[x + 0.3, 1.9, 1.75, x + 0.7, 2.3, 1.79, 'sea_lantern']], () => ({ show: Q.now - hit[i] < 0.45, glow: 1 }));
    ent({ id: 'pipe' + i, name: `Труба ${i + 1}: ударить`, b: grow(b, 0.06), use() {
      hit[i] = Q.now; ui.sfx('tone' + i); if (Q.opened('sound|cells') || said >= 0) return; got.push(i); if (got.length < M.length) return;
      const ok = got.every((v, k) => v === M[M.length - 1 - k]), straight = got.every((v, k) => v === M[k]); got = [];
      if (ok) { Q.unlock('sound|cells'); ui.sfx('sculk'); Q.ok('Скалк услышал ответ и отпустил дверь'); } else { ui.sfx('growl'); ui.say(straight ? 'Скалк дрогнул и сжался сильнее: он помнит это в другом порядке' : 'Скалк не узнал мелодию. Ноты сброшены', 'bad'); }
    } });
  });
  // осциллограф: пять ламп одна над другой, чем выше звук, тем выше лампа
  const SX = 131.94, SZ = 10.4; draw([[SX - 0.14, 1.4, SZ - 0.5, SX, 4.35, SZ + 0.5, 'black_concrete']]); text([SX - 0.16, 4.12, SZ], WEST, 0.17, 'ОСЦИЛЛОГРАФ', { c: '#8fe8e0' });
  for (let i = 0; i < 5; i++) { const b = [SX - 0.2, 1.6 + i * 0.48, SZ - 0.32, SX - 0.14, 1.95 + i * 0.48, SZ + 0.32], on = () => said >= 0 && M[said] === i && Q.now - play - said * 0.8 < 0.6; draw([[...b, 'gray_concrete']], () => ({ show: !on() })); draw([[...b, 'sea_lantern']], () => ({ show: on(), glow: 1 })); }
  draw([[121.9, 2.0, 8.2, 123.1, 2.28, 8.85, 'gray_concrete'], [122.05, 2.28, 8.3, 122.4, 2.32, 8.65, 'black_concrete'], [122.6, 2.28, 8.3, 122.95, 2.32, 8.65, 'black_concrete']]);
  draw([[122.42, 2.05, 8.16, 122.58, 2.2, 8.2, 'redstone_block']], () => ({ show: said >= 0, glow: 1 }));
  ent({ id: 'tape', name: 'Магнитофон: включить запись', b: [121.8, 1.9, 8.1, 123.2, 2.4, 8.95], use() { if (said >= 0) return; got = []; play = Q.now + 0.5; said = 0; S.tape = 1; ui.sfx('click'); ui.say('Запись пошла: шесть нот'); } });
  let rung = -1; Q.ticks.push(() => { if (said < 0) return; const k = Math.floor((Q.now - play) / 0.8); if (Q.now < play) return; if (k >= M.length) { said = rung = -1; return; } said = k; if (k !== rung) { rung = k; ui.sfx('tone' + M[k]); } });
  Q.taping = () => said >= 0;
  for (let i = 0; i < 6; i++) { const b = [115.02, 4.62, 7.75 + i * 0.6, 115.1, 4.86, 8.0 + i * 0.6]; draw([[...b, 'gray_concrete']], () => ({ show: got.length <= i })); draw([[...b, 'lime_concrete']], () => ({ show: got.length > i, glow: 1 })); }
  // скалковая перепонка вместо двери: расходится от середины
  { let t0 = Q.opened('sound|cells') ? -99 : null; for (let y = 1; y < 4; y++) for (let z = 8; z < 11; z++) { const d = (Math.abs(y - 2) + Math.abs(z - 9)) * 0.25; draw([[112, y, z, 115, y + 1, z + 1, 'sculk']], () => { if (!Q.opened('sound|cells')) return {}; t0 ??= Q.now; return { show: Q.now - t0 < d + 0.2 }; }); } Q.solids.push(() => (Q.opened('sound|cells') ? null : [112, 1, 8, 115, 4, 11])); }

  // ================= камеры: шесть голосов, замок спрашивает три
  const act = CELLS.map(() => -99);
  CELLS.forEach(([m, p, f, a, len], i) => {
    Q.mobs.push({ model: SUB + m, p: p.slice(), yaw: RAD[f], get anim() { return Q.now - act[i] < len ? a : 'idle'; } });
    const x0 = L.rooms.find((r) => r.id === 'cell' + (i + 1)).r[0] + 0.5, north = i % 2 === 0, z = north ? 7 : 12, face = north ? SOUTH : NORTH;
    panel('mic' + (i + 1), `Переговорное устройство, камера ${i + 1}`, x0, 1.7, z, face, () => { act[i] = Q.now; if (!S.heard.includes(i)) S.heard.push(i); ui.sfx('voice' + (i + 1)); ui.say(`Камера ${i + 1}. ${['Редкое дыхание. Кто-то ещё держится', 'Он качается и шепчет одно и то же', 'Скребёт пол и тянется к стеклу', 'Голова гудит, как пустая труба', 'Стена стонет вместе с ним', 'Два голоса спорят в одном горле'][i]}`); }, () => S.heard.includes(i));
    text(front(wall(x0, 2.75, z, face, 0.9, 0.34, 0.04), face), face, 0.24, () => (S.heard.includes(i) ? WAVES[i] : '———'), { c: '#5ff0e4', bg: '#06181b' });
  });
  let ask = -99; const V = P.voices;
  text([81.03, 4.42, 9.5], EAST, 0.42, () => { if (Q.opened('cells|watch')) return 'ГОЛОСА ПРИНЯТЫ'; const k = Math.floor((Q.now - ask) / 2); return k >= 0 && k < 3 && (Q.now - ask) % 2 < 1.75 ? `${k + 1}: ${WAVES[V[k] - 1]}` : 'ГОЛОСОВОЙ ЗАМОК'; }, { c: '#5ff0e4', bg: '#06181b' });
  let vk = -1; Q.ticks.push(() => { const k = Math.floor((Q.now - ask) / 2); if (k !== vk) { vk = k; if (k >= 0 && k < 3) ui.sfx('voice' + V[k]); } });
  panel('voicePlay', 'Прослушать замок', 81, 1.9, 7.5, EAST, () => { ask = Q.now; vk = -1; S.asked = 1; ui.sfx('click'); }, () => Q.opened('cells|watch'));
  panel('voiceLock', 'Голосовой замок: ввести камеры', 81, 1.9, 11.5, EAST, () => {
    if (Q.opened('cells|watch') || Q.busy()) return; ui.code({ title: 'Голосовой замок', n: 3, html: '<p>Замок назвал три голоса. Введите номера камер по порядку.</p>' }, (v) => { if (v === V.join('')) { Q.unlock('cells|watch'); Q.ok('Замок узнал голоса'); } else Q.bad('Голоса не совпали.', 5); });
  }, () => Q.opened('cells|watch'));

  // ================= пост и провал: ноты поднимают столбы скалка
  pass('bWatch', 'watch|pit', 72.6, 16, NORTH);
  let src = -1; const tone = [-99, -99, -99], SPOT = [[70.5, 18.5], [65.5, 31.5], [73.5, 44.5], [70.5, 56]], up = (n) => Q.now - tone[n - 1] < HOLD, loud = () => up(1) && up(2) && up(3);
  Q.tones = () => [1, 2, 3].filter(up);
  for (const [x, z, n, top] of P.pillars) {
    let since = null; const dots = n === 1 ? [[0.9, 0.9]] : n === 2 ? [[0.5, 0.9], [1.3, 0.9]] : [[0.4, 1.2], [1.4, 1.2], [0.9, 0.45]], body = [];
    for (let y = -4; y < top; y++) for (const a of [0, 1]) for (const b of [0, 1]) body.push([x + a, y, z + b, x + a + 1, y + 1, z + b + 1, 'sculk']);
    body.push(...[[0, 0, 2, 0.12], [0, 1.88, 2, 2], [0, 0.12, 0.12, 1.88], [1.88, 0.12, 2, 1.88]].map(([a, b, c, d]) => [x + a, top - 0.12, z + b, x + c, top + 0.01, z + d, NOTEB[n - 1]]), ...dots.map(([a, b]) => [x + a, top, z + b, x + a + 0.22, top + 0.03, z + b + 0.22, 'white_concrete']));
    const on = () => { const v = up(n); if (v) since ??= Q.now; else since = null; return v && Q.now - since > 0.35; };
    draw(body, () => { const v = up(n), left = v ? HOLD - Q.now + tone[n - 1] : 0; return { p: [0, v ? (left < 3 && Q.now % 0.5 < 0.25 ? -0.06 : 0) : -2.6, 0], sp: 9 }; });
    Q.solids.push(() => (on() ? [x, -4, z, x + 2, top, z + 2] : [x, -5, z, x + 2, top - 2.6, z + 2]));
  }
  [[74, 17], [64, 30], [74, 43]].forEach(([x, z], k) => {                      // колонки: корпус и три клавиши лицом на юг
    draw([[x + 0.05, 1, z + 0.05, x + 0.95, 2.3, z + 0.6, 'gray_concrete'], [x + 0.15, 1.12, z + 0.6, x + 0.85, 1.62, z + 0.63, 'black_concrete'], [x + 0.05, 2.3, z + 0.05, x + 0.95, 2.38, z + 0.6, 'iron_block']]); Q.solids.push(() => [x, 1, z, x + 1, 2.4, z + 0.62]);
    for (const n of [1, 2, 3]) {
      const b = [x + 0.1 + (n - 1) * 0.28, 1.78, z + 0.6, x + 0.34 + (n - 1) * 0.28, 2.16, z + 0.68]; draw([[...b, NOTEB[n - 1]]], () => ({ p: [0, 0, up(n) ? -0.05 : 0], glow: up(n) ? 1 : 0.15 }));
      for (let i = 0; i < n; i++) draw([[b[0] + 0.03 + i * 0.07, 1.85, b[5], b[0] + 0.08 + i * 0.07, 1.9, b[5] + 0.01, 'white_concrete']], () => ({ p: [0, 0, up(n) ? -0.05 : 0], glow: 0.6 }));
      ent({ id: `note${k}_${n}`, name: `Колонка: ${NAMES[n - 1]} тон (${'●'.repeat(n)})`, b: [b[0] - 0.01, 1.72, z + 0.55, b[3] + 0.01, 2.22, z + 0.76], use() { if (src !== k) { src = k; tone.fill(-99); } tone[n - 1] = Q.now; ui.sfx('tone' + (n - 1) * 2); if (loud()) { tone.fill(-99); ui.sfx('growl'); ui.say('Три тона сразу: скалк оглох и спрятался', 'bad'); } } });
    }
  });
  const IN = (r) => Q.inRect(r), PIT = [63, 17, 77, 57];
  Q.ticks.push(() => {
    if (!IN(PIT)) return; const p = Q.player.p;
    if (!Q.player.air && p[1] > 0.9) { if (IN([64, 30, 66, 32])) S.isle = Math.max(S.isle, 1); else if (IN([72, 43, 74, 45])) S.isle = Math.max(S.isle, 2); else if (p[2] >= 55 && !S.pit) { S.pit = 1; S.isle = 3; Q.unlock('pit|growth'); Q.ok('Провал позади'); } }
    if (p[1] < -1.6) { const s = SPOT[S.isle]; Q.teleport([s[0], 1, s[1]]); ui.hurt(); ui.sfx('sculk'); ui.say('Скалк поймал вас и вытолкнул обратно на твёрдый пол', 'bad'); }
  });

  // ================= лаборатория роста, архив, лифтовый холл
  pass('bGrow', 'growth|dorm', 63, 68.6, EAST);
  // ================= общая спальня: горят лампы только у тех, кто ещё жив
  const BEDS = [[54, 'УЧИТЕЛЬ', 1], [50, 'ПОВАР', 0], [40, 'ПОЧТА', 1], [36, 'ШАХТЁР', 1], [32, 'ПОРТНИХА', 0], [54, 'ВРАЧ', 1], [50, 'САДОВНИК', 0], [40, 'СТОРОЖ', 1], [36, 'БРАТ И СЕСТРА', 1], [32, 'ЧАСОВЩИК', 0]]; S.lamps ||= BEDS.map(() => 0);
  BEDS.forEach(([x, who], i) => {
    const n = i < 5, z = n ? 59.5 : 69.5, X = x + 2.5, on = () => !!S.lamps[i];
    draw([[X - 0.06, 1.75, z - 0.06, X + 0.06, 2.05, z + 0.06, 'iron_block'], [X - 0.16, 1.75, z - 0.16, X + 0.16, 1.8, z + 0.16, 'iron_block']]);
    draw([[X - 0.2, 2.05, z - 0.2, X + 0.2, 2.4, z + 0.2, 'gray_concrete']], () => ({ show: !on() })); draw([[X - 0.2, 2.05, z - 0.2, X + 0.2, 2.4, z + 0.2, 'sea_lantern']], () => ({ show: on(), glow: 1 }));
    text([x + 1.4, 3.1, n ? 59.03 : 69.97], n ? SOUTH : NORTH, 0.26, `${i + 1} ${who}`, { c: '#ffffff', bg: '#15191d' });
    ent({ id: 'lamp' + i, name: `Лампа, койка ${i + 1}`, b: [X - 0.3, 1.7, z - 0.3, X + 0.3, 2.5, z + 0.3], use() {
      if (Q.opened('dorm|garden')) return; S.lamps[i] = S.lamps[i] ? 0 : 1; ui.sfx('click'); if (BEDS.every((b, k) => b[2] === S.lamps[k])) { Q.unlock('dorm|garden'); Q.ok('Перекличка сошлась, дверь в сад открыта'); }
    } });
  });
  paper('roster', 'Вечерняя перекличка', [59.4, 1.95, 69.15, 59.9, 1.98, 69.7], 'Вечерняя перекличка', '<p>Лампа горит у того, кто жив. В камере — тоже жив. «Выписан» значит умер, лампу гасить. Сойдётся — откроется сад.</p><p>1, 3, 4, 6 — переведены в камеры.<br>2, 10 — выписаны.<br>5, 7 — спят.<br>8 — выписан.<br>9 — переведены в камеру, оба.</p>');
  paper('nurse', 'Записка ночной сестры', [31.3, 1.95, 64.5, 31.85, 1.98, 65], 'Записка ночной сестры', '<p>Портниху и садовника увезли в третьем часу. К утру обе койки застелили.</p><p>Со сторожем я ошиблась: его не выписали. Он врос в стену, и камеру достроили вокруг него. Он дышит.</p>');

  // ================= кинозал: четыре плёнки из боковых комнат, показ с конца
  const REELS = [['Плёнка из столовой', 2, [3.2, 1.95, 5.6]], ['Плёнка из спортзала', 0, [28.6, 1.5, 1.25]], ['Плёнка из класса', 3, [39.5, 1.95, 4.2]], ['Плёнка из прачечной', 1, [54.2, 1.95, 10.2]]]; S.reels ||= []; S.spin ||= [-1, -1, -1, -1]; S.shown ??= -1;
  REELS.forEach(([name, , [x, y, z]], i) => {
    draw([[x, y, z, x + 0.5, y + 0.1, z + 0.5, 'light_gray_concrete'], [x + 0.15, y + 0.1, z + 0.15, x + 0.35, y + 0.14, z + 0.35, 'black_concrete'], [x + 0.02, y + 0.1, z + 0.2, x + 0.12, y + 0.12, z + 0.3, 'red_concrete']], () => ({ show: !S.reels.includes(i) }));
    ent({ id: 'reel' + i, name: `Взять: ${name}`, b: [x - 0.08, y - 0.03, z - 0.08, x + 0.58, y + 0.25, z + 0.58], on: () => !S.reels.includes(i), use() { S.reels.push(i); Q.give(name); } });
  });
  [0, 1, 2, 3].forEach((k) => {
    const x = 8 + k, on = () => S.spin[k] >= 0;
    draw([[x + 0.46, 1.92, 45.7, x + 0.54, 2.3, 45.78, 'iron_block']]); draw([[x + 0.2, 1.98, 45.8, x + 0.8, 2.58, 45.9, 'light_gray_concrete'], [x + 0.4, 2.18, 45.9, x + 0.6, 2.38, 45.93, 'black_concrete']], () => ({ show: on() }));
    text([x + 0.5, 1.45, 46.07], SOUTH, 0.15, () => `${k + 1}: ${on() ? ['СТОЛОВАЯ', 'СПОРТЗАЛ', 'КЛАСС', 'ПРАЧЕЧНАЯ'][S.spin[k]] : 'ПУСТО'}`, { c: '#ffcf4a', bg: '#15191d' });
    ent({ id: 'spin' + k, name: `Проектор, бобина ${k + 1}: сменить плёнку`, b: [x + 0.12, 1.88, 45.62, x + 0.88, 2.65, 46], use() {
      if (Q.opened('film|clinic')) return; if (!S.reels.length) { ui.sfx('bad'); ui.say('Плёнок нет. Их растащили по комнатам за садом', 'bad'); return; }
      const free = [-1, ...S.reels.filter((r) => !S.spin.some((q, j) => q === r && j !== k)).sort((a, b) => a - b)]; S.spin[k] = free[(free.indexOf(S.spin[k]) + 1) % free.length]; S.shown = S.spin[k]; ui.sfx('click');
      if (S.spin.every((r) => r >= 0)) { if (S.spin.every((r, j) => REELS[r][1] === 3 - j)) { Q.unlock('film|clinic'); Q.ok('Показ окончен, дверь за проектором открыта'); } else { ui.sfx('bad'); ui.say('Проектор заело: порядок не тот', 'bad'); } }
    } });
  });
  { // кадр на экране: один и тот же человек, скалка на нём всё больше
    const lit = (f) => () => ({ show: S.shown >= 0 && f(REELS[S.shown][1]), glow: 1 }), B = (a, b, c, d, n, k = 1) => [a, b, 29.08 + k * 0.02, c, d, 29.1 + k * 0.02, n];
    draw([[3.9, 1.4, 29.08, 16.1, 4.9, 29.09, 'gray_concrete']], () => ({ show: S.shown < 0 })); draw([[3.9, 1.4, 29.08, 16.1, 4.9, 29.09, 'white_concrete']], lit(() => 1));
    draw([B(9.4, 1.5, 9.9, 2.5, 'blue_concrete'), B(10.1, 1.5, 10.6, 2.5, 'blue_concrete'), B(9.3, 2.5, 10.7, 3.7, 'light_blue_concrete'), B(8.8, 2.6, 9.25, 3.7, 'terracotta'), B(10.75, 2.6, 11.2, 3.7, 'terracotta'), B(9.55, 3.75, 10.45, 4.55, 'terracotta'), B(9.5, 4.4, 10.5, 4.65, 'brown_concrete', 2)], lit(() => 1));
    draw([B(9.75, 4.05, 9.9, 4.2, 'black_concrete', 3), B(10.1, 4.05, 10.25, 4.2, 'black_concrete', 3)], lit((s) => s < 3));
    draw([B(8.75, 2.5, 9.3, 3.3, 'sculk', 2), B(8.9, 2.9, 9.05, 3.05, 'cyan_concrete', 3)], lit((s) => s > 0));
    draw([B(8.75, 3.3, 9.3, 3.75, 'sculk', 2), B(9.3, 2.45, 10, 3.75, 'sculk', 2), B(9.35, 1.5, 9.95, 2.5, 'sculk', 2), B(9.5, 3.1, 9.7, 3.3, 'cyan_concrete', 3)], lit((s) => s > 1));
    draw([B(10, 2.45, 11.25, 3.75, 'sculk', 2), B(10.05, 1.45, 10.65, 2.5, 'sculk', 2), B(9.5, 3.72, 10.5, 4.68, 'sculk', 3), B(9.2, 4.5, 9.5, 4.85, 'cyan_concrete', 3), B(10.5, 4.5, 10.8, 4.85, 'cyan_concrete', 3), B(9.8, 2.9, 10.2, 3.3, 'cyan_concrete', 3)], lit((s) => s > 2));
  }
  paper('filmnote', 'Записка киномеханика', [14.5, 1.95, 45.2, 15, 1.98, 45.75], 'Записка киномеханика', '<p>Одного и того же человека снимали четыре раза. Плёнки растащили: столовая, спортзал, класс, прачечная.</p><p>Директор велел показывать с конца: сначала — кем он стал, последним — каким приехал. «Пусть запомнят лицо».</p>');
  pass('bVisit', 'visit|archive', 80.6, 71, SOUTH); pass('bArch', 'archive|lobby', 94, 61.6, WEST, () => S.books.includes('b07'), 'Замок архива: «Журнал образца 07 не сдан дежурному». Он на столе под лампой');
  // ================= два пропуска: холодильная и кабинет директора
  const DRAWERS = [7, 12, 13, 19, 23, 27, 38, 31, 44, 52, 60, 103], out = {};
  DRAWERS.forEach((n, i) => {
    const z = 33.95 + (i % 4) * 2.13, y = 1.15 + (2 - Math.floor(i / 4)) * 1.15, at = () => ({ p: [n === 31 && S.passA ? 0.85 : Q.now - (out[n] ?? -9) < 1.6 ? 0.85 : 0, 0, 0], sp: 7 });
    draw([[79.05, y + 0.06, z + 0.1, 79.8, y + 0.2, z + 1.9, 'white_concrete'], [79.8, y, z, 79.92, y + 1.05, z + 2, 'iron_block'], [79.92, y + 0.28, z + 0.7, 79.99, y + 0.38, z + 1.3, 'black_concrete']], at);
    text([80, y + 0.72, z + 1], EAST, 0.3, () => (Q.now - (out[n] ?? -9) < 1.6 || (n === 31 && S.passA) ? '' : `№ ${n}`), { c: '#20262b' });
    ent({ id: 'drawer' + n, name: `Ящик № ${n}`, b: [79.7, y, z, 80.05, y + 1.05, z + 2], on: () => !(n === 31 && S.passA), use() {
      if (S.passA || Q.busy()) return; out[n] = Q.now; ui.sfx('crate'); if (n === 31) { S.passA = 1; Q.give('Пропуск хирурга'); ui.say('Ящик № 31 пуст. На дне только пропуск хирурга', 'ok'); } else Q.bad('Чужой ящик. Замки холодильной защёлкнулись.', 5);
    } });
  });
  paper('surgnote', 'Записка хирурга', [87.55, 1.95, 33.2, 88.05, 1.98, 33.75], 'Записка хирурга', '<p>Пропуск в зал я больше не ношу. Оставил его тому, кто просил о переводе. Он единственный говорил со мной.</p><p>Его ящик пуст: он ещё жив.</p>');
  paper('safenote', 'Записка у сейфа', [118.5, 1.9, 72.3, 119, 1.93, 72.85], 'Памятка директора', '<p>Код сейфа я не записываю. Это число из сводки лаборанта, которое мы наверху заменили словом «выписаны».</p>');
  panel('safe7', 'Сейф директора', 116.6, 1.9, 80, NORTH, () => { if (S.passB || Q.busy()) return; ui.code({ title: 'Сейф директора', n: 3, html: '<p>Три цифры.</p>' }, (v) => { if (v === '228') { S.passB = 1; Q.give('Пропуск директора'); Q.ok('Сейф открыт'); } else Q.bad('Сейф не открылся.', 5); }); }, () => S.passB);
  pass('bAnte', 'gallery|ante', 104, 34.2, WEST);
  pass('bHall', 'ante|hall', 112, 33.2, WEST, () => S.passA && S.passB, 'Двойной допуск: нужны пропуск хирурга и пропуск директора');
  text([111.84, 2.95, 33.2], WEST, 0.2, () => (S.passA && S.passB ? 'ДОПУСК ЕСТЬ' : `ДОПУСК: ${(S.passA ? 1 : 0) + (S.passB ? 1 : 0)} ИЗ 2`), { c: '#ffcf4a', bg: '#15191d' });
  panel('liftBtn', 'Кнопка лифта 2', 104.8, 1.9, 61, SOUTH, () => { if (Q.opened('lobby|lift2')) return; if (!S.alarm) { ui.sfx('bad'); ui.say('Кабина здесь, но лифт закрыт: «Идёт опыт. Выход только по тревоге»', 'bad'); return; } Q.unlock('lobby|lift2'); }, () => !!S.alarm);
  panel('liftGo', 'Кнопка «Наверх»', 107.5, 1.9, 55, SOUTH, () => { if (S.down) return; if (!S.alarm) return; S.down = 1; ui.sfx('power'); ui.finish(3); }, () => 1);

  // ================= зал образца 07
  const [TX, TZ] = P.tank, C = [TX + 0.5, TZ + 0.5]; let t0 = S.broke ? -99 : null; const since = () => { if (!S.broke) return -1; t0 ??= Q.now; return Q.now - t0; }, broken = () => since() >= 0;
  const boss = { model: SUB + '07 Образец', p: [C[0], -3, C[1]], yaw: Math.PI / 2, anim: 'idle', show: () => since() < 3.8 }; Q.mobs.push(boss);
  /** Стекло: четыре широкие грани, по блоку на плитку. */
  for (const [a0, b0, a1, b1] of [[-4, -2, -4, 2], [4, -2, 4, 2], [-2, -4, 2, -4], [-2, 4, 2, 4]]) {
    const thin = a0 === a1, b = thin ? [TX + a0 + 0.38, -3, TZ + b0, TX + a0 + 0.62, 8, TZ + b1 + 1] : [TX + a0, -3, TZ + b0 + 0.38, TX + a1 + 1, 8, TZ + b0 + 0.62];
    draw([[...b, 'cyan_stained_glass']], () => ({ show: !broken() })).tile = 1;
    for (let k = 0; k < 5; k++) { const h = [0.9, 1.9, 0.5, 1.3, 2.4][(k + a0 + b0 + 8) % 5], q = thin ? [b[0], -3, TZ + b0 + k, b[3], -3 + h, TZ + b0 + k + 0.86] : [TX + a0 + k, -3, b[2], TX + a0 + k + 0.86, -3 + h, b[5]]; draw([[...q, 'cyan_stained_glass']], () => ({ show: broken() })); }
  }
  Q.steam.push({ box: [TX - 1.5, -2.5, TZ - 1.5, TX + 2.5, -1, TZ + 2.5], thin: 1, on: () => !S.broke, c: [0.5, 0.95, 0.95] });
  draw([[115, -5, 21, 146, -4.72, 52, 'light_blue_stained_glass']], () => ({ show: since() > 0.6 }));
  for (const [x, z, w, d] of [[TX - 7.6, TZ - 5, 1.5, 2], [TX - 7, TZ - 7.6, 2.4, 1.6], [TX - 3, TZ - 7.4, 2.6, 1.4], [TX + 1, TZ - 7.8, 3, 2.2], [TX + 6.1, TZ - 6, 1.6, 2.6], [TX + 6.3, TZ - 1.4, 1.5, 2]]) draw([[x, 1.01, z, x + w, 1.03, z + d, 'light_blue_stained_glass']], () => ({ show: since() > 1 }));
  for (const [x, z] of [[-6.5, -3], [-7.4, 2.2], [-2, -6.7], [3, -7.2], [6.6, -3.4], [7.3, 2.6], [1.2, 6.6], [-3.4, 7.1]]) draw([[TX + x, 1.03, TZ + z, TX + x + 0.55, 1.07, TZ + z + 0.4, 'cyan_stained_glass'], [TX + x + 0.3, 1.03, TZ + z + 0.35, TX + x + 0.62, 1.3, TZ + z + 0.41, 'cyan_stained_glass']], () => ({ show: since() > 0.3 }));
  // северная стена: проломлена в сторону старого коллектора
  const brick = []; for (let y = -3; y < 4; y++) for (let x = 128; x < 133; x++) { if ((y === 3 && (x === 128 || x === 132))) continue; brick.push([x, y, 20, x + 1, y + 1, 21, y === 2 ? 'gray_concrete' : y > 2 ? 'light_gray_concrete' : 'polished_deepslate']); }
  draw(brick, () => ({ show: since() < 2.2 }));
  for (const [x, y, z, s] of [[127.4, -5, 22, 1], [129, -5, 23.2, 0.8], [131.8, -5, 22.4, 1], [133.2, -5, 24, 0.7], [128.4, -5, 25, 0.6], [130.6, -5, 21.4, 1.1]]) draw([[x, y, z, x + s, y + s, z + s, 'polished_deepslate']], () => ({ show: since() > 2.2 }));
  const way = [[0, [C[0], -3, C[1]], Math.PI / 2], [0.5, [C[0], -3, C[1]], Math.PI / 2], [1.1, [C[0], -1, C[1] - 4], 0], [1.7, [C[0], 2.2, C[1] - 7], 0], [2.4, [C[0], -2, 22], 0], [3, [C[0] - 1, -3.4, 17.5], Math.PI / 2.6], [3.8, [119, -3.4, 17.5], Math.PI / 2]];
  let cr = 0; Q.ticks.push(() => {
    const t = since(); if (t < 0) return; if (t < 90) { let i = 1; while (i < way.length - 1 && way[i][0] < t) i++; const [a, p, y] = way[i - 1], [b, q, y2] = way[i], k = ease(Math.max(0, Math.min(1, (t - a) / (b - a)))); boss.p = p.map((v, j) => v + (q[j] - v) * k); boss.yaw = y + (y2 - y) * k; boss.anim = t < 0.5 ? 'roar' : 'run'; }
    if (cr === 0) { cr = 1; if (t < 1) { ui.sfx('glass'); ui.sfx('water'); for (let i = -1; i < 2; i++) Q.fx?.('dust', [C[0] - 4, 1 + i * 2, C[1] + i * 2]); ui.say('Стекло лопнуло! Образец 07 на свободе', 'bad'); } } if (cr === 1 && t > 2.2) { cr = 2; if (t < 5) { ui.sfx('crash'); ui.sfx('growl'); Q.fx?.('dust', [130.5, 0, 21]); } } if (cr === 2 && t > 4.4) { cr = 3; if (t < 8) ui.say('Он ушёл в старый коллектор. Лифт 2 разблокирован тревогой'); }
  });
  pass('bVault', 'hall|vault', 146, 33.6, WEST);

  // ================= хранилище
  draw([[155.7, 2, 35.7, 157.3, 2.12, 37.3, 'polished_deepslate'], [155.8, 2.12, 35.8, 155.9, 3.2, 35.9, 'iron_block'], [157.1, 2.12, 35.8, 157.2, 3.2, 35.9, 'iron_block'], [155.8, 2.12, 37.1, 155.9, 3.2, 37.2, 'iron_block'], [157.1, 2.12, 37.1, 157.2, 3.2, 37.2, 'iron_block'], [155.7, 3.2, 35.7, 157.3, 3.32, 37.3, 'iron_block']]);
  Q.thing(['key_violet', 156.5, 2.3, 36.5, WEST], () => !S.key7);
  ent({ id: 'key', name: `Взять: ${KEY}`, b: [156, 2.1, 36, 157, 3.2, 37], on: () => !S.key7, use() { S.key7 = 1; S.alarm = 1; Q.give(KEY); ui.sfx('siren'); ui.sfx('growl'); ui.say('Гудение смолкло. Свет погас. В зале что-то ударило в стекло', 'bad'); } });
  Q.ticks.push(() => { if (S.key7 && !S.broke && Q.player.p[0] < 147 && IN([112, 21, 147, 51])) S.broke = 1; });
  // ключ гудит, пока лежит на месте; после тревоги — редкая сирена
  let hum = 0; Q.ticks.push(() => { if (!S.alarm && IN([115, 21, 161, 51]) && Q.now > hum) { hum = Q.now + 6; ui.sfx('hum'); } else if (S.alarm && !S.down && Q.now > hum) { hum = Q.now + 9; ui.sfx('siren'); } });

  // ================= шаги
  const all = () => { S.heard = [0, 1, 2, 3, 4, 5]; };
  Q.steps.push(
    { id: 'lock', title: 'Шлюз', goal: 'Пройдите обработку, чтобы попасть в лабораторию', hint: 'Откройте дверь кнопкой, затем нажмите «Пуск дезинфекции» на южной стене шлюза.', done: () => S.wash, bot: ['bStairs', 'washBtn'], solve() { Q.unlock('stairs|lock'); S.wash = 1; Q.unlock('lock|ward'); } },
    { id: 'ward', title: 'Приёмная добровольцев', goal: 'Узнайте, кого сюда привозили', hint: 'Список лежит на столе у южной стены, у монитора. После него сработает кнопка двери.', done: () => Q.opened('ward|oper'), bot: ['list', 'bWard'] },
    { id: 'oper', title: 'Операционная', goal: 'Узнайте, что с ними делали', hint: 'Протокол оставили прямо на операционном столе, под ремнями.', done: () => Q.opened('oper|sound'), bot: ['protocol', 'bOper'] },
    { id: 'sound', title: 'Слуховая: шесть нот', goal: 'Ответьте скалку на трубах, чтобы он отпустил дверь', hint: 'Включите магнитофон и запишите, какие лампы осциллографа горят: чем выше лампа, тем короче труба. Скалк отвечает с хвоста: играйте от последней ноты к первой.', done: () => Q.opened('sound|cells'), bot: ['TONES'], solve() { Q.unlock('sound|cells'); } },
    { id: 'cells', title: 'Блок содержания: голоса', goal: 'Послушайте камеры и назовите замку три голоса', hint: 'Нажмите устройство у каждой камеры: на его экране останется рисунок голоса. Потом «Прослушать замок» слева от двери и сравните рисунки.', done: () => Q.opened('cells|watch'), bot: ['mic1', 'mic2', 'mic3', 'mic4', 'mic5', 'mic6', 'voicePlay', ['voiceLock', V.join('')]], solve() { all(); Q.unlock('cells|watch'); } },
    { id: 'pit', at: [70.5, 18.5, Math.PI], title: 'Провал', goal: 'Поднимите столбы скалка звуком и перепрыгните на ту сторону', hint: 'Первый остров — средний тон. Второй — низкий и высокий вместе. Последний отрезок — средний и высокий. Три тона сразу всё прячут.', done: () => S.pit, bot: ['bWatch', 'PIT'], solve() { Q.unlock('watch|pit'); S.pit = 1; S.isle = 3; Q.unlock('pit|growth'); } },
    { id: 'dorm', at: [70.5, 60.5, Math.PI], title: 'Общая спальня', goal: 'Зажгите лампы только у живых', hint: 'Перекличка на столе у входа, поправки в записке на другом конце спальни. Гореть должны 1, 3, 4, 6, 8 и 9.', done: () => Q.opened('dorm|garden'), bot: ['bGrow', 'roster', 'nurse', 'lamp0', 'lamp2', 'lamp3', 'lamp5', 'lamp7', 'lamp8'], solve() { Q.unlock('growth|dorm'); BEDS.forEach((b, i) => (S.lamps[i] = b[2])); Q.unlock('dorm|garden'); } },
    { id: 'film', at: [46.5, 55.5, 0], title: 'Кинозал', goal: 'Соберите четыре плёнки и покажите их в верном порядке', hint: 'Плёнки в столовой, спортзале, классе и прачечной: вход из сада на север. На проекторе порядок такой: класс, столовая, прачечная, спортзал.', done: () => Q.opened('film|clinic'), bot: ['reel3', 'reel2', 'reel1', 'reel0', 'filmnote', 'spin0', 'spin0', 'spin0', 'spin1', 'spin2', 'spin2', 'spin3'], solve() { S.reels = [0, 1, 2, 3]; S.spin = [2, 0, 3, 1]; S.shown = 1; Q.unlock('film|clinic'); } },
    { id: 'archive', at: [10.5, 60.5, Math.PI], title: 'Архив опытов', goal: 'Найдите в архиве журнал образца 07', hint: 'Из кинозала через процедурную, водолечебницу, служебный коридор и приёмную родственников в архив. Журнал лежит на столе под лампой.', done: () => Q.opened('archive|lobby'), bot: ['bVisit', 'book_b07', 'bArch'], solve() { Q.unlock('visit|archive'); if (!S.books.includes('b07')) S.books.push('b07'); Q.unlock('archive|lobby'); } },
    { id: 'surg', at: [100.5, 58.5, 0], title: 'Пропуск хирурга', goal: 'Дверь зала просит два пропуска. Найдите пропуск хирурга', hint: 'Он в холодильной, на галерее слева. О переводе просил тридцать первый: это написано в тетради хирурга.', done: () => S.passA, bot: ['surgnote', 'drawer31'], solve() { S.passA = 1; Q.give('Пропуск хирурга'); } },
    { id: 'dir', at: [114.5, 64.5, -Math.PI / 2], title: 'Пропуск директора', goal: 'Найдите пропуск директора', hint: 'Кабинет в коридоре персонала, справа. Код сейфа — сколько погибло, число есть в отчёте о приживлении: 228.', done: () => S.passB, bot: ['safenote', ['safe7', '228']], solve() { S.passB = 1; Q.give('Пропуск директора'); } },
    { id: 'hall', at: [101.5, 45.5, 0], title: 'Зал образца 07', goal: 'Пройдите мимо колбы к хранилищу', hint: 'Через предзал с галереи, потом по мостику вокруг колбы, дверь хранилища напротив входа.', done: () => Q.opened('hall|vault'), bot: ['bAnte', 'bHall', 'bVault'], solve() { Q.unlock('gallery|ante'); Q.unlock('ante|hall'); Q.unlock('hall|vault'); } },
    { id: 'key', title: 'Хранилище', goal: 'Заберите ключ', hint: 'Ключ стоит под решёткой посреди хранилища.', done: () => S.key7, bot: ['key'] },
    { id: 'back', at: [151.5, 36.5, Math.PI / 2], title: 'Обратный путь', goal: 'Возвращайтесь через зал к лифту', hint: 'Дверь хранилища осталась открытой. Идите в зал.', done: () => S.broke, bot: ['BACK'], solve() { S.broke = 1; } },
    { id: 'lift', title: 'Лифт 2', goal: 'Уезжайте наверх, пока он не вернулся', hint: 'Из зала через предзал и галерею в лифтовый холл. Кнопка справа от дверей лифта, внутри кабины ещё одна.', done: () => S.down, bot: ['liftBtn', 'liftGo'], solve() { Q.unlock('lobby|lift2'); S.down = 1; } },
  );
  placeBooks(Q, 2);
  return Q;
}
