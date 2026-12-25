// Записки и книги картинками: бумага, почерк, чернила. Рисует tools/lab/notes.mjs -> public/structures/notes/<ключ>.png,
// одни и те же картинки показывают сайт (dialogs.js) и набор ресурсов сервера.
/** Ключ записки — по её тексту: изменили текст, и картинку надо перерисовать (play.mjs это проверяет). */
export function noteKey(o) { let a = 0x811c9dc5, b = 0x1b873593; for (const c of o.title + '|' + o.html) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 0x01000193); b = Math.imul(b ^ n, 0x85ebca6b) ^ (b >>> 13); } return ((a >>> 0).toString(36) + (b >>> 0).toString(36)).padStart(8, '0'); }
