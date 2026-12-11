// Основа для усиленных варденов: геометрия ванильного вардена (WardenModel, текстура 128×128),
// переведённая в координаты редактора (X = −x_mc, Y = 24 − y_mc). Стандартного вардена в editor.mobs() нет.
// Проверка: node tools/agent.mjs work/warden_strong/orig.json --run styles/examples/warden_strong_base.mjs --eval "..." — с оригинальной текстурой.
import { readFileSync, existsSync } from 'node:fs';

export function buildWarden(editor, o = {}) {
  editor.newModel({ texture: [128, 128], name: o.name || 'warden_boss' });
  const B = (name, parent, origin) => editor.addBone({ name, parent, origin });
  B('root', null, [0, 0, 0]);
  B('body', 'root', [0, 21, 0]);
  B('head', 'body', [0, 34, 0]);
  B('right_tendril', 'head', [8, 46, 0]);
  B('left_tendril', 'head', [-8, 46, 0]);
  B('right_arm', 'body', [13, 34, 1]);
  B('left_arm', 'body', [-13, 34, 1]);
  B('right_leg', 'root', [5.9, 13, 0]);
  B('left_leg', 'root', [-5.9, 13, 0]);
  const C = (bone, name, from, size, uv, mirror = false) => editor.addCube({ bone, name, from, size, uv, mirror });
  C('body', 'body', [-9, 13, -4], [18, 21, 11], [0, 0]);
  C('body', 'right_ribcage', [0, 13, -4.1], [9, 21, 0], [90, 11]);
  C('body', 'left_ribcage', [-9, 13, -4.1], [9, 21, 0], [90, 11], true);
  C('head', 'head', [-8, 34, -5], [16, 16, 10], [0, 32]);
  C('right_tendril', 'right_tendril', [8, 43, 0], [16, 16, 0], [52, 32]);
  C('left_tendril', 'left_tendril', [-24, 43, 0], [16, 16, 0], [58, 0]);
  C('right_arm', 'right_arm', [9, 6, -3], [8, 28, 8], [44, 50]);
  C('left_arm', 'left_arm', [-17, 6, -3], [8, 28, 8], [0, 58]);
  C('right_leg', 'right_leg', [3, 0, -3], [6, 13, 6], [76, 48]);
  C('left_leg', 'left_leg', [-9, 0, -3], [6, 13, 6], [76, 76]);
}

/** Оригинальная текстура вардена (только локально, из public/vanilla — не публикуется). */
export async function vanillaTexture(editor) {
  const p = 'public/vanilla/warden/warden.png';
  if (!existsSync(p)) return false;
  await editor.setTexturePNG('data:image/png;base64,' + readFileSync(p).toString('base64'));
  return true;
}

export default async (editor) => { buildWarden(editor, { name: 'warden' }); return { vanilla: await vanillaTexture(editor) }; };
