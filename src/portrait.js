// Картинки для разделов «NPC» и «Мобы»: персонаж по ссылке на скин или файл библиотеки, программный рендер (render.js).
import { renderModel } from './render.js';
import { playerModel } from './model.js';
import { libFile } from './libapi.js';
import { loadImage } from './util.js';

const cache = new Map();

async function dataURL(url) {
  const b = await (await fetch(url)).blob();
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
}
async function project(src) {
  if (src.skin) return { W: 64, H: 64, tex: await dataURL(src.skin), children: playerModel(!!src.slim) };
  return libFile(src.file);
}
async function shot(src, size, view) {
  const o = await project(src);
  if (!o) return null;
  const c = document.createElement('canvas'); c.width = o.W; c.height = o.H;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (o.tex) g.drawImage(await loadImage(o.tex), 0, 0);
  const r = renderModel({ children: o.children || [], W: o.W, H: o.H, img: g.getImageData(0, 0, o.W, o.H) }, { view, size });
  const out = document.createElement('canvas'); out.width = r.width; out.height = r.height;
  out.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.data), r.width, r.height), 0, 0);
  return out.toDataURL();
}

/** src: { skin, slim } или { file: путь в библиотеке }. Возвращает <img>, картинка появится, когда будет готова. */
export function portrait(src, size = 96, view = 'iso', cls = 'portrait') {
  const img = new Image(); img.className = cls; img.alt = ''; img.width = size; img.height = size;
  if (!src) return img;
  const key = JSON.stringify(src) + '|' + size + '|' + view;
  if (!cache.has(key)) cache.set(key, shot(src, size, view).catch(() => null));
  cache.get(key).then((u) => { if (u) img.src = u; else img.classList.add('empty'); });
  return img;
}
