// Усиленный варден, концепт E — по референсу пользователя (сгорбленный колосс + раскрытая пасть зверя).
// Приём как у моделей Blockbench в плагине: кубы внутри костей ровные, а позу дают ПОВОРОТЫ КОСТЕЙ под любым углом
// (цепочки плечо → предплечье → кисть → пальцы, бедро → голень → стопа, наклонённые пластины и шипы в своих костях).
// Координаты кубов — в позе «до поворота» (как в Blockbench: поворот кости не меняет записанные from/origin).
// node tools/agent.mjs "library/Мобы/Варден сильный E.mob.json" --new empty --role textures --run styles/examples/warden_strong_e.mjs
import { paintSculk, star } from '../warden.mjs';
import { P, cube, plate, dark, glowCube, cracks } from './warden_strong_common.mjs';

export default async (editor) => {
  editor.newModel({ texture: [128, 128], name: 'warden_boss_e' });
  const B = (name, parent, origin, rotation = [0, 0, 0]) => editor.addBone({ name, parent, origin, rotation });
  const C = (bone, name, from, size) => editor.addCube({ bone, name, from, size });
  const bonePlates = [], glow = [], tendrils = [];

  editor.batch(() => {
    B('root', null, [0, 0, 0]);
    // ----- таз и сгорбленная грудь
    B('body', 'root', [0, 24, 2]);
    C('body', 'pelvis', [-8, 19, -4], [16, 9, 10]);
    C('body', 'belly', [-9, 22, -6], [18, 10, 11]);
    // раскрытая грудная клетка на животе (её видно спереди под головой): сердце-кристалл ромбом, рёбра под углом
    B('heart', 'body', [0, 27.5, -7], [0, 0, 45]);
    C('heart', 'heart', [-3.5, 24, -8], [7, 7, 1.5]); glow.push('heart');
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) {
      const rb = `rib_${s > 0 ? 'r' : 'l'}${i}`, y = 30.5 - i * 3;
      B(rb, 'body', [s * 4, y, -7], [0, 0, -s * (18 - i * 10)]);         // верхние рёбра круче, нижние почти горизонтально
      C(rb, rb, [s > 0 ? 4 : -9, y - 0.75, -7.5], [5, 1.5, 1.5]); bonePlates.push(rb);
    }
    B('chest', 'body', [0, 30, 2], [-28, 0, 0]);                       // горб: верх уходит вперёд
    C('chest', 'chest', [-12, 30, -7], [24, 14, 15]);
    C('chest', 'chest_top', [-10, 44, -5], [20, 4, 12]);
    C('chest', 'hump', [-8, 36, 7], [16, 10, 4]);
    // костяные заклёпки по краю груди
    for (const [i, [x, y]] of [[-10, 40], [8, 40], [-10, 34], [8, 34]].entries()) { C('chest', `stud_${i}`, [x, y, -8], [2, 2.5, 1.5]); bonePlates.push(`stud_${i}`); }
    // гребень позвонков: каждый шип — своя кость, наклон назад
    for (let i = 0; i < 4; i++) { B(`spine_${i}`, 'chest', [0, 46 - i * 4, 8 + i * 0.5], [-50 + i * 8, 0, 0]); C(`spine_${i}`, `spine_${i}`, [-1.5, 46 - i * 4, 7], [3, 7 - i, 3]); bonePlates.push(`spine_${i}`); }

    // ----- голова низко между плечами, раскрытая пасть
    B('head', 'chest', [0, 44, -4], [28, 0, 0]);                       // компенсирует горб: морда смотрит вперёд
    C('head', 'skull', [-7, 42, -15], [14, 9, 12]);
    C('head', 'brow', [-8, 49, -16], [16, 3, 6]); bonePlates.push('brow');
    for (const [i, x] of [-5.5, -2.5, 1, 4].entries()) { C('head', `tooth_u${i}`, [x, 39.5, -15], [1.5, 3, 1.5]); bonePlates.push(`tooth_u${i}`); }
    B('jaw', 'head', [0, 43, -4], [-25, 0, 0]);                        // нижняя челюсть открыта: − опускает перёд
    C('jaw', 'jaw', [-6.5, 39, -15], [13, 3, 11]);
    for (const [i, x] of [-5, -1.5, 0.5, 3.5].entries()) { C('jaw', `tooth_d${i}`, [x, 42, -14.5], [1.5, 3, 1.5]); bonePlates.push(`tooth_d${i}`); }
    C('head', 'maw', [-5, 40.5, -14], [10, 2, 9]); glow.push('maw');
    // корона усиков: с каждой стороны три отростка под разными углами, у каждого — сегмент-кончик в своей кости, загнутый наружу

    for (const s of [1, -1]) {
      const sd = s > 0 ? 'right' : 'left', x = s * 5.5;
      for (const [k, [rx, rz, len, w, tz]] of [[-10, 25, 9, 4, -8], [-40, 60, 7, 3, -6], [25, 12, 5, 2.5, -12]].entries()) {
        const bn = `${sd}_tendril${k ? '_' + k : ''}`, base = `${bn}_base`, tip = `${bn}_tip`, z0 = tz;
        B(bn, 'head', [x, 50, z0], [rx, 0, -s * rz]);
        C(bn, base, [x - w / 2, 50, z0 - w / 2], [w, len, w]);
        B(`${bn}_end`, bn, [x, 50 + len, z0], [0, 0, -s * 30]);
        C(`${bn}_end`, tip, [x - (w - 1) / 2, 49.5 + len, z0 - (w - 1) / 2], [w - 1, len * 0.7, w - 1]);
        tendrils.push([base, tip]);
      }
    }

    // ----- руки: огромный наплечник, плечо, тяжёлое предплечье, кисть, когти
    for (const s of [1, -1]) {
      const sd = s > 0 ? 'right' : 'left', cx = s * 16;
      B(`${sd}_arm`, 'chest', [cx, 41, 0], [24, 0, s * 12]);             // +28 компенсирует горб: рука висит почти отвесно
      C(`${sd}_arm`, `${sd}_upper`, [cx - 4, 27, -4], [8, 15, 8]);
      // наплечник: ступенчатые пластины, каждая наклонена наружу
      B(`${sd}_pauldron`, `${sd}_arm`, [cx, 40, 0], [0, 0, s * 20]);
      C(`${sd}_pauldron`, `${sd}_pauldron`, [cx - 6, 36, -7], [12, 9, 14]);
      B(`${sd}_pauldron_spikes`, `${sd}_pauldron`, [cx + s * 3, 45, 0], [0, 0, -s * 30]);
      C(`${sd}_pauldron_spikes`, `${sd}_spike_a`, [cx + s * 3 - 2.5, 44, -6], [5, 8, 4]);
      B(`${sd}_spike_a_end`, `${sd}_pauldron_spikes`, [cx + s * 3, 52, -4], [0, 0, -s * 25]);
      C(`${sd}_spike_a_end`, `${sd}_spike_a2`, [cx + s * 3 - 1.5, 51.5, -5], [3, 6, 2]); bonePlates.push(`${sd}_spike_a2`);
      C(`${sd}_pauldron_spikes`, `${sd}_spike_b`, [cx + s * 3 - 2, 44, 1], [4, 8, 4]);
      B(`${sd}_pauldron_spike2`, `${sd}_pauldron`, [cx - s * 3, 44, -6], [-35, 0, 0]);
      C(`${sd}_pauldron_spike2`, `${sd}_spike_c`, [cx - s * 3 - 2, 43, -8], [4, 8, 4]);
      bonePlates.push(`${sd}_spike_a`, `${sd}_spike_b`, `${sd}_spike_c`);
      B(`${sd}_forearm`, `${sd}_arm`, [cx, 28, 0], [58, 0, -s * 6]);   // локоть: + уводит висящее предплечье вперёд
      C(`${sd}_forearm`, `${sd}_forearm`, [cx - 5.5, 11, -6], [11, 18, 12]);
      C(`${sd}_forearm`, `${sd}_elbow`, [cx - 3, 24, 5], [6, 5, 3]); bonePlates.push(`${sd}_elbow`);
      // костяной наруч снаружи предплечья, отогнут от руки
      B(`${sd}_bracer`, `${sd}_forearm`, [cx + s * 5.5, 22, 0], [0, 0, s * 12]);
      C(`${sd}_bracer`, `${sd}_bracer`, [s > 0 ? cx + 5 : cx - 7, 12, -5], [2, 11, 10]); bonePlates.push(`${sd}_bracer`);
      B(`${sd}_hand`, `${sd}_forearm`, [cx, 11, 0], [-45, 0, 0]);
      C(`${sd}_hand`, `${sd}_palm`, [cx - 5, 5, -5.5], [10, 6, 11]);
      for (let i = 0; i < 3; i++) {
        const fx = cx + (i - 1) * 3.3, fb = `${sd}_finger_${i}`;
        B(fb, `${sd}_hand`, [fx, 5, -4], [20, 0, 0]);
        C(fb, `${fb}_a`, [fx - 1.25, -1, -5.25], [2.5, 6, 2.5]);
        B(`${fb}_claw`, fb, [fx, -1, -4], [-50, 0, 0]);
        C(`${fb}_claw`, `${fb}_claw`, [fx - 1, -6, -5], [2, 5, 2]); bonePlates.push(`${fb}_claw`);
      }
      const tx = cx - s * 5.5;
      B(`${sd}_thumb`, `${sd}_hand`, [tx, 7, -3], [-30, 0, s * 35]);
      C(`${sd}_thumb`, `${sd}_thumb`, [tx - 1.25, 0, -4.25], [2.5, 7, 2.5]);
    }

    // ----- ноги: бедро вперёд, голень назад, стопа плоско
    for (const s of [1, -1]) {
      const sd = s > 0 ? 'right' : 'left', cx = s * 6.5;
      B(`${sd}_leg`, 'root', [cx, 23, 1], [25, 0, s * 6]);
      C(`${sd}_leg`, `${sd}_thigh`, [cx - 4.5, 12, -3.5], [9, 12, 9]);
      C(`${sd}_leg`, `${sd}_knee`, [cx - 3, 11, -4.5], [6, 5, 2]); bonePlates.push(`${sd}_knee`);
      B(`${sd}_shin`, `${sd}_leg`, [cx, 13, 1], [-50, 0, 0]);
      C(`${sd}_shin`, `${sd}_shin`, [cx - 3.5, 2, -2.5], [7, 12, 7]);
      B(`${sd}_foot`, `${sd}_shin`, [cx, 3, 1], [25, 0, 0]);
      C(`${sd}_foot`, `${sd}_foot`, [cx - 4, -1, -7], [8, 4, 11]);
      for (let i = 0; i < 3; i++) { C(`${sd}_foot`, `${sd}_toe_${i}`, [cx - 3.5 + i * 2.7, -1, -9], [1.6, 2, 2]); bonePlates.push(`${sd}_toe_${i}`); }
    }
  });
  // ----- покраска: тёмный скалк, кость ступенями на пластинах, шипах, зубах и когтях; свечение в груди, пасти, на кончиках усиков
  paintSculk(editor, { ribs: false, core: false, face: '', claws: [], patches: ['chest_top', 'skull', 'right_pauldron', 'left_pauldron', 'belly'], seed: 91, sparkle: 0.006, detail: 0.8 });
  const spot = (name, face, pts) => { const f = cube(editor, name).faces[face]; for (const [x, y] of pts) star(editor, f, Math.round(x * (f.w - 1)), Math.round(y * (f.h - 1)), P.glow2, 0.4); };
  editor.batch(() => {
    for (const n of bonePlates) plate(editor, n, { frac: 1.1, k: 0.02 });
    for (const s of ['right', 'left']) {
      plate(editor, `${s}_pauldron`, { frac: 0.35, k: 0.12 });
      plate(editor, `${s}_bracer`, { frac: 0.45, k: 0.12 });
      plate(editor, `${s}_thumb`, { frac: 0.5, k: 0.1, from: 'bottom' });
      for (let i = 0; i < 3; i++) plate(editor, `${s}_finger_${i}_a`, { frac: 0.4, k: 0.15, from: 'bottom' });
      cracks(editor, `${s}_forearm`, ['north', 'south'], { n: 1, len: 0.6, seed: 4 });
      cracks(editor, `${s}_thigh`, ['north'], { n: 1, len: 0.6, seed: 6 });
      // светящиеся пятна, как на референсе: крупные одиночные точки на наплечниках и предплечьях
      spot(`${s}_pauldron`, 'north', [[0.3, 0.55], [0.75, 0.35]]); spot(`${s}_pauldron`, s === 'right' ? 'east' : 'west', [[0.35, 0.5], [0.7, 0.7]]);
      spot(`${s}_forearm`, s === 'right' ? 'west' : 'east', [[0.4, 0.3], [0.6, 0.65]]); spot(`${s}_upper`, 'north', [[0.5, 0.4]]);
    }
    // усики: у корня тёмная бирюза, кончик светится, самый верх — белёсое свечение
    for (const [base, tip] of tendrils) {
      const cb = cube(editor, base), ct = cube(editor, tip);
      for (const [face, f] of Object.entries(cb.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const u = face === 'up' ? 0 : y / Math.max(1, f.h - 1); editor.setPixel(f.x + x, f.y + y, u < 0.3 ? P.teal4 : u < 0.7 ? P.teal2 : P.teal1); }
      for (const [face, f] of Object.entries(ct.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const u = face === 'up' ? 0 : y / Math.max(1, f.h - 1); editor.setPixel(f.x + x, f.y + y, u < 0.25 ? P.glow3 : u < 0.6 ? P.glow2 : P.glow1); }
    }
    for (const n of glow) glowCube(editor, n);
    // провал груди вокруг сердца на животе
    const bf = cube(editor, 'belly').faces.north;
    for (let y = 1; y < bf.h - 1; y++) for (let x = 4; x < bf.w - 4; x++) editor.setPixel(bf.x + x, bf.y + y, Math.abs(x - bf.w / 2 + 0.5) + Math.abs(y - bf.h / 2 + 0.5) < 5 ? P.glow0 : P.pit);
    const m = cube(editor, 'maw'); for (const f of Object.values(m.faces)) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) editor.setPixel(f.x + x, f.y + y, (x + y) % 3 ? P.pit : P.glow1);
  });
  return editor.info().warnings;
};
