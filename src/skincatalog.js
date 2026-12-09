// Скины игроков: встроенные коллекции, вид спереди для плиток, приведение к 64×64, «тонкие руки».
// Скины коллекций — работы авторов SkinsMC: в репозиторий их не копируем, редактор и плагин берут их по ссылке
// (у хранилища открыт CORS). Своё пользователь добавляет по нику, ссылке или PNG — это хранится в браузере.
import { loadImage } from './util.js';

const HOST = 'https://skinsmc.s3.us-east-2.amazonaws.com/';
const S = (name, page, file) => ({ name, page: 'https://skinsmc.org/skin/' + page, url: HOST + file });

export const COLLECTIONS = [
  { id: 'abyss', name: 'Бездна', hint: 'Исследователи и заражённые скалком', skins: [
    S('Исследователь скалка', 396301, '84f3292c7b1b4ac8890d25c84cc9d356'),
    S('Заражённый медик', 954050, 'e1721_4493ac4e798ca844a23de8f57fa9c6038ebe0e66.png'),
    S('Скалковый культист', 867162, '97bcae1023da477b8bba93a5036d5877'),
    S('Маска-череп', 686200, '8df283373ff24f3ab62c1e8d93fbced6'),
  ] },
  { id: 'doctors', name: 'Чумные доктора', hint: 'Лекари, аптекари, алхимики', skins: [
    S('Чумной доктор', 555483, 'c27e7d2047aa44879635e0b14cee3f1d'),
    S('Доктор в белой маске', 842596, '02e9dafe9a4a489683f76ede0f09e4e2'),
    S('Доктор в капюшоне', 754310, '0a72790b06f74bda9b0b5eb99e91c6cc'),
    S('Болотный лекарь', 622196, 'ad67910044254c06bda95e4bd8a94149'),
    S('Аптекарь с сумкой', 700451, '409f15dd6ef44380ad9a36c2e6332dd3'),
  ] },
  { id: 'explorers', name: 'Археологи', hint: 'Искатели древних городов', skins: [
    S('Археолог с фонарём', 238376, '66f4794fd7184e319644d065abe48416'),
    S('Археолог в шляпе', 307689, '02f929badad34fd194ecb30fead10fb0'),
    S('Археолог с сумкой', 742805, '6aeaedb223eb4a619467fa7741f68332'),
    S('Кочевница', 945178, '62300_2020_10_03_archeologist-15409824.png'),
  ] },
];
/** Все встроенные скины одним списком (каталог во вкладке NPC). */
export const CATALOG = COLLECTIONS.flatMap((c) => c.skins);

/** Картинка по ссылке или data URL без «порчи» холста (crossOrigin). */
export function loadSkinImage(src) {
  return new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => no(new Error('картинка не загрузилась')); i.src = src; });
}

/** Вид спереди 16×32 (голова, тело, руки, ноги, второй слой поверх). */
export function frontCanvas(img) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 32; const g = c.getContext('2d');
  const old = img.height < 64;
  const part = (sx, sy, w, hh, dx, dy) => g.drawImage(img, sx, sy, w, hh, dx, dy, w, hh);
  [[8, 8, 8, 8, 4, 0], [20, 20, 8, 12, 4, 8], [44, 20, 4, 12, 0, 8], [old ? 44 : 36, old ? 20 : 52, 4, 12, 12, 8], [4, 20, 4, 12, 4, 20], [old ? 4 : 20, old ? 20 : 52, 4, 12, 8, 20], [40, 8, 8, 8, 4, 0]].forEach((a) => part(...a));
  if (!old) [[20, 36, 8, 12, 4, 8], [44, 36, 4, 12, 0, 8], [52, 52, 4, 12, 12, 8], [4, 36, 4, 12, 4, 20], [4, 52, 4, 12, 8, 20]].forEach((a) => part(...a));
  return c;
}
const fronts = new Map();
/** <img> с видом спереди; src — ссылка или data URL. */
export function skinFront(src, cls = 'npc-skin-front') {
  const img = document.createElement('img'); img.className = cls; img.alt = '';
  if (fronts.has(src)) { img.src = fronts.get(src); return img; }
  loadSkinImage(src).then((i) => { fronts.set(src, frontCanvas(i).toDataURL()); img.src = fronts.get(src); }).catch(() => { img.classList.add('broken'); });
  return img;
}

/** Скин «тонкий» (Alex), если у правой руки пуст столбец 54-55 — так делает и сам Minecraft при загрузке. */
export async function isSlim(dataURL) {
  const img = await loadImage(dataURL), c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  return img.height >= 64 && g.getImageData(54, 20, 1, 1).data[3] === 0;
}

/** Скин 64×32 (старый формат) → 64×64, как это делает игра. */
export async function normalizeSkin(dataURL) {
  const img = await loadImage(dataURL);
  if (img.width === 64 && img.height === 64) return dataURL;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 64, 32, 0, 0, 64, 32);
  // каждая грань конечности отражается по горизонтали; бока меняются местами
  const part = (sx, sy, dx, dy) => {
    const faces = [[4, 0, 4, 4], [8, 0, 4, 4], [0, 4, 4, 12], [4, 4, 4, 12], [8, 4, 4, 12], [12, 4, 4, 12]];
    const to = [[4, 0], [8, 0], [8, 4], [4, 4], [0, 4], [12, 4]];
    faces.forEach(([x, y, w, hh], i) => { g.save(); g.translate(dx + to[i][0] + w, dy + to[i][1]); g.scale(-1, 1); g.drawImage(img, sx + x, sy + y, w, hh, 0, 0, w, hh); g.restore(); });
  };
  part(0, 16, 16, 48);    // нога
  part(40, 16, 32, 48);   // рука
  // «Notch hack» игры: у старых скинов слой шапки бывает залит сплошным цветом — тогда он считается пустым
  const hat = g.getImageData(32, 0, 32, 16).data;
  let opaque = true; for (let i = 3; i < hat.length; i += 4) if (hat[i] < 128) { opaque = false; break; }
  if (opaque) g.clearRect(32, 0, 32, 16);
  return c.toDataURL('image/png');
}
