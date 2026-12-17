// Версии одной модели в библиотеке: «Алхимик.mob.json» и «Алхимик (анимации).mob.json» — один моб.
// Файлы не меняются, только показываются вместе (дерево «Проекты», раздел «Мобы»).

export const fileBase = (name) => name.replace(/\.(mob|skin)\.json$|\.json$/i, '');

/** «Алхимик (анимации)» → { title: 'Алхимик', variant: 'анимации' }; без скобок — variant: null. */
export function splitName(name) {
  const b = fileBase(name), m = b.match(/^(.*\S)\s*\(([^()]+)\)$/);
  return m ? { title: m[1], variant: m[2] } : { title: b, variant: null };
}

/** Группы по имени без скобок, в порядке файлов. Основа (без скобок) — первой в группе. */
export function groupFiles(files) {
  const map = new Map();
  for (const f of files) {
    const { title, variant } = splitName(f.name);
    if (!map.has(title)) map.set(title, { title, files: [] });
    map.get(title).files.push({ f, variant });
  }
  for (const g of map.values()) g.files.sort((a, b) => (a.variant === null ? -1 : b.variant === null ? 1 : a.variant.localeCompare(b.variant, 'ru')));
  return [...map.values()];
}

/** Подпись версии: «основа», «анимации · 6»… */
export const variantLabel = (x) => x.variant || (x.f.kind === 'skin' ? 'скин' : 'основа');
