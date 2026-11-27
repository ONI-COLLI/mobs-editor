// Доступ к библиотеке. Локально (npm run dev) — через файловый API сервера, можно читать и писать.
// На опубликованном сайте (GitHub Pages) сервера нет: библиотека читается из готовых файлов library/, только для просмотра.
const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/';
let staticMode = null; // null — ещё не знаем, false — есть сервер, true — статический сайт

const HEAD = { 'x-mobs-editor': '1' };
const asJSON = async (res) => { if (!res.ok) throw new Error(String(res.status)); const t = await res.text(); return JSON.parse(t); };
const staticURL = (rel) => BASE + 'library/' + rel.split('/').map(encodeURIComponent).join('/');

export const apiURL = (op, params = {}) => `${BASE}api/library/${op}?${new URLSearchParams(params)}`;
export const isStatic = () => staticMode === true;
/** opening: идёт открытие файла по ссылке ?open= — автообновление открытой модели на это время молчит, чтобы не перебить его. */
export const libState = { opening: false };

/** Всё дерево библиотеки: { folders: [...], files: [{ name, path, kind, thumb, anims, ... }] } */
export async function libTree() {
  if (staticMode !== true) {
    try { const d = await asJSON(await fetch(apiURL('tree'), { headers: HEAD })); staticMode = false; return d; } catch { if (staticMode === false) throw new Error('offline'); }
  }
  const d = await asJSON(await fetch(staticURL('tree.json'), { cache: 'no-cache' }));
  staticMode = true;
  return d;
}
/** Содержимое файла проекта из библиотеки (объект) или null, если его нет. */
export async function libFile(rel) {
  if (staticMode !== true) {
    try { return await asJSON(await fetch(apiURL('file', { path: rel }))); } catch { if (staticMode === false) return null; }
  }
  try { return await asJSON(await fetch(staticURL(rel), { cache: 'no-cache' })); } catch { return null; }
}
