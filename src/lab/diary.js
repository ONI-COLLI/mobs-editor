// Дневник начальника: в записях горят отдельные буквы. Зеркала говорят, как читать: «ЧИТАЙ / КРАСНЫЕ / С КОНЦА» —
// горящие буквы красных записей, от последней к первой, дают пароль терминала. Жёлтые записи вперёд складываются в другое послание, это не ответ.
// Запись: [номер, красная ли, текст]; горящая буква — в фигурных скобках. tools/lab/play.mjs сверяет скрытое слово с паролем.
export const DIARY = [
  [3, 0, 'Давление в {н}орме.\nСолнца не вид{е}л третий день.'],
  [7, 1, 'Кто-то трогал мои бум{а}ги.\nСтопка лежит ровнее, чем я её оставил.'],
  [9, 0, 'Чай давно о{с}тыл.\nЛам{п}а мигает, когда я говорю вслух.'],
  [12, 1, 'Сменили замок. Ключ мне {н}е дал{и}.\nСказали: так спокойнее.'],
  [14, 0, 'Сл{у}шал пол.\nТам {с}тучат. Ровно, {к}ак часы.'],
  [16, 1, 'Я попросил ти{ш}е.\nСтук прекратился сразу. Значит, меня слышат.'],
  [18, 0, 'Лифт приехал пустой. Я его не вызыв{а}л.\nКнопку нажал кто-то друго{й}.'],
  [19, 1, 'Терминал просит пароль. Выбрал то, чего здесь больше нет.\nПоследн{и}й раз я слышал её ле{т}ом.'],
  [21, 0, 'Е{с}ли вы нашли дневник, положите на место.\n{Я} проверю.'],
];
export const GOLD = '#e8b23a', RED = '#e8483c', INK = '#a99b7a', GLOW = '#ffdf8a';
/** Текст записи -> куски { t, glow }. */
export const parts = (s) => s.split(/(\{.\})/).filter(Boolean).map((t) => (t[0] === '{' ? { t: t[1], glow: 1 } : { t }));
export const hidden = (red) => DIARY.filter((e) => e[1] === red).flatMap((e) => parts(e[2]).filter((p) => p.glow).map((p) => p.t.toUpperCase())).join('');
export const PAGES = Array.from({ length: Math.ceil(DIARY.length / 2) }, (_, i) => DIARY.slice(i * 2, i * 2 + 2));

/** Карандашный рисунок к записи: строки из '.' и '#', 132×40. Один и тот же на сайте и в наборе ресурсов сервера. */
export const SW = 132, SH = 40;
export function sketch(i) {
  const a = Array.from({ length: SH }, () => Array(SW).fill('.')); let q = i * 7919 + 17; const r = () => ((q = (q * 16807 + 11) % 2147483647) / 2147483647);
  const px = (x, y) => { x = Math.round(x); y = Math.round(y); if (a[y]?.[x]) a[y][x] = '#'; }, line = (x1, y1, x2, y2, gap = 1) => { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); for (let k = 0; k <= n; k += gap) px(x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n); };
  const ring = (x, y, R) => { for (let t = 0; t < 6.29; t += 0.6 / R) px(x + Math.cos(t) * R, y + Math.sin(t) * R); };
  const M = [
    (x) => { ring(x + 19, 20, 18); ring(x + 19, 20, 5); for (const s of [0, 1]) for (let k = 0; k < 3; k++) { const p = (j) => { const t = (j * 2 * Math.PI) / 3 + s * Math.PI - Math.PI / 2; return [x + 19 + Math.cos(t) * 17, 20 + Math.sin(t) * 17]; }; line(...p(k), ...p(k + 1)); } },
    (x) => { for (let k = 0; k <= 6; k++) { line(x + 1, 4 + k * 5, x + 37, 4 + k * 5); line(x + 1 + k * 6, 4, x + 1 + k * 6, 34); } for (let k = 0; k < 9; k++) { const u = x + 3 + Math.floor(r() * 6) * 6, v = 6 + Math.floor(r() * 6) * 5; for (let m = 0; m < 3; m++) line(u, v + m, u + 3, v + m); } },
    (x) => { const s = Array.from({ length: 7 }, (_, k) => [x + 2 + k * 5.6, 5 + r() * 30]); s.forEach(([u, v], k) => { px(u - 1, v); px(u + 1, v); px(u, v - 1); px(u, v + 1); if (k) line(...s[k - 1], u, v, 2); }); },
    (x) => { line(x + 1, 3, x + 1, 36); line(x + 1, 36, x + 38, 36); for (let k = 0; k < 35; k++) line(x + 2 + k, 20 - Math.sin(k / 2.6) * (k > 20 ? 14 : 5), x + 3 + k, 20 - Math.sin((k + 1) / 2.6) * (k > 19 ? 14 : 5)); },
    (x) => { for (let k = 0; k < 6; k++) { let u = x + 1; while (u < x + 36) { const l = 2 + Math.floor(r() * 6); if (r() < 0.75) line(u, 5 + k * 6, Math.min(x + 38, u + l), 5 + k * 6); u += l + 2; } } },
    (x) => { line(x + 8, 2, x + 8, 38); line(x + 30, 2, x + 30, 38); for (const y of [2, 14, 26, 38]) line(x + 8, y, x + 30, y, 2); line(x + 13, 27, x + 25, 27); line(x + 13, 37, x + 25, 37); line(x + 13, 27, x + 13, 37); line(x + 25, 27, x + 25, 37); line(x + 19, 2, x + 19, 27); line(x + 34, 24, x + 34, 36); line(x + 34, 36, x + 32, 33); line(x + 34, 36, x + 36, 33); },
    (x) => { for (let t = 0; t < 19; t += 0.05) px(x + 19 + Math.cos(t) * t * 0.95, 20 + Math.sin(t) * t * 0.95); },
  ];
  [0, 1, 2].forEach((k) => M[(i * 3 + k * (1 + (i % 2))) % M.length](k * 47)); return a.map((v) => v.join(''));
}
