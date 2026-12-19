// Костюм химзащиты: на стойке, пустой на крюке и осевший у стены. Оси — как в kit.mjs (лицо — к большему Z).
const SIGN = ['....kkkk....', '...kkyykk...', '..kkyyyykk..', '..kyykkyyk..', '.kkykkkkykk.', '.kyykkkkyyk.', 'kkyyykkyyykk', 'kyyykkkkyyyk', 'kyykkykkkyyk', 'kkyyyyyyyykk', '.kkkkkkkkkk.'];
const PAL = { k: '#17191b', y: '#f4cb3a', w: '#e9ece8', r: '#b3342c', g: '#7d868c' };

export default function hazmat(model) {
  // складки ткани: короткие тёмные штрихи со светлой кромкой
  const folds = (g, n, from = 0.15, to = 0.9) => { for (let i = 0; i < n; i++) { const y = Math.round((from + ((to - from) * (i + g.r() * 0.6)) / n) * g.h), l = 3 + g.r() * g.w * 0.45, x = g.r() < 0.5 ? 0 : g.w - l; g.rect(x, y, l, 1, 0); g.rect(x + (x ? 1 : 0), y + 1, l - 1, 1, 3); } };
  const fold = (n, a, b) => (g, f) => { if (f !== 'up' && f !== 'down') folds(g, n, a, b); };
  const boot = (m, x, y, z, turn, o = {}) => m.g('boot', [x, y, z], [o.x || 0, turn, o.z || 0], () => {
    m.b('rubber', x - 2.5, y, z - 3, 5, 1, 8.5, { paint: (g, f) => { if (f !== 'up' && f !== 'down') for (let i = 1; i < g.w; i += 3) g.px(i, 1, 0); } }); m.b('rubber', x - 2.25, y + 1, z - 2.75, 4.5, 2.5, 7.5, { paint: (g, f) => { if (f === 'front') { g.rect(1, 1, g.w - 2, 1, 4); } } }); m.b('rubber', x - 2, y + 3.2, z + 1.4, 4, 1.4, 2.2, { r: [28, 0, 0] });
    m.b('rubber', x - 2.25, y + 3.4, z - 2.75, 4.5, 4.4, 4.8); m.b('rubber', x - 2.5, y + 7, z - 3, 5, 1, 5.3, { tone: 1 });
  });
  /** Штанина снизу вверх: два куска, между ними напуск. */
  const leg = (m, x, y, z, h, o = {}) => { m.b('suit', x - 2.75, y, z - 2.75, 5.5, h * 0.52, 5.5, { paint: fold(4, 0.2, 0.95), ...o }); m.b('suit', x - 3, y + h * 0.46, z - 3, 6, h * 0.56, 6, { paint: fold(3, 0.1, 0.8), ...o }); };
  const glove = (m, x, y, z) => { m.b('suit_dark', x - 2.5, y + 4.6, z - 2.5, 5, 1.4, 5); m.b('glove', x - 2.25, y + 2.6, z - 2.25, 4.5, 2.4, 4.5, { tone: 1 }); m.b('glove', x - 1.75, y - 0.6, z - 2, 3.5, 3.4, 4); for (let i = 0; i < 3; i++) m.b('glove', x - 1.5, y - 3, z - 1.9 + i * 1.35, 2, 2.6, 1.1, { r: [0, 0, 6] }); };
  /** Рука от плеча вниз: плечо, локоть согнут, перчатка. */
  const arm = (m, s, x, y, z, up, down) => m.g('arm', [x, y, z], up, () => {
    m.b('suit', x - 2.75, y - 8.5, z - 2.75, 5.5, 10, 5.5, { paint: fold(3, 0.35, 0.95) }); m.b('suit_dark', x - 3, y - 1, z - 3, 6, 1, 6);
    m.g('elbow', [x, y - 7.5, z], down, () => { m.b('suit', x - 2.5, y - 15, z - 2.5, 5, 8.6, 5, { paint: fold(3) }); glove(m, x, y - 20.5, z); });
  });
  const mask = (m, x, y, z) => {                                   // маска: корпус, два фильтра в стороны, клапан
    m.b('rubber', x - 2.5, y - 1.5, z, 5, 4, 2.2, { tone: 1 }); m.b('rubber', x - 1.25, y - 1, z + 2, 2.5, 2.5, 1.2, { paint: (g, f) => f === 'front' && g.art(['.gg..', 'gkkg.', 'gkkg.', '.gg..'], PAL, 0, 0) });
    for (const s of [-1, 1]) m.g('filter', [x + s * 2.4, y, z + 1.2], [8, s * 38, 0], () => { m.cyl('dark', 'z', x + s * 2.6, y, z + 1, 1.9, 2.4, { paint: (g, f) => f === 'front' && g.w === g.h && g.rect(1, 1, g.w - 2, g.h - 2, 1) }); m.cyl('steel', 'z', x + s * 2.6, y, z + 3.2, 1.5, 0.6); });
  };
  /** Капюшон: короб со срезанными углами, козырёк окна, панорамное стекло, маска снаружи. */
  const hood = (m, x, y, z, empty) => {
    m.b('suit', x - 5, y, z - 4.5, 10, 9.5, 8.5, { paint: (g, f) => { if (f === 'front') return; folds(g, 2, 0.2, 0.5); if (f === 'back') g.rect(g.w / 2 - 1, 0, 2, g.h, 1); } });
    m.b('suit', x - 4, y + 9.2, z - 3.8, 8, 1.3, 7.2, { tone: 1 }); m.b('suit', x - 5.5, y + 1, z - 3.5, 11, 7, 6.5, { paint: fold(2) }); m.b('suit', x - 4.2, y + 1.2, z - 5.2, 8.4, 7, 1);
    m.b('rubber', x - 4.5, y + 2.4, z + 3.6, 9, 6.2, 1.1, { tone: 1 }); for (const s of [-1, 1]) m.b('rubber', x + s * 4.4 - 0.75, y + 2.7, z + 2.2, 1.5, 5.6, 2.2, { r: [0, s * 20, 0] });
    m.b('glass', x - 3.75, y + 3.1, z + 4.5, 7.5, 4.8, 0.5, { paint: (g, f) => { if (f !== 'front') return; g.rect(0, 0, g.w, g.h, empty ? '#070b0d' : '#122a33'); if (!empty) { g.rect(0, 0, g.w, 2, '#0c1d24'); g.rect(0, g.h - 2, g.w, 2, '#1b4552'); } for (let i = 0; i < 5; i++) { g.px(9 - i, 1 + i, '#c8eef2'); g.px(10 - i, 1 + i, '#6fb6c2'); g.px(12 - i, 1 + i, '#6fb6c2'); } g.px(g.w - 2, g.h - 2, '#6fb6c2'); } });
    m.b('suit_dark', x - 4.75, y + 8.4, z + 3.4, 9.5, 1, 1.9, { r: [-14, 0, 0] }); mask(m, x, y + 1.2, z + 4);
  };
  /** Корпус: расширен книзу, молния под клапаном, пояс, знак, бирка. */
  const torso = (m, x, y, z) => {
    m.b('suit', x - 6, y, z - 3.75, 12, 7, 7.5, { paint: fold(3, 0.1, 0.7) }); m.b('suit', x - 6.5, y + 6, z - 4, 13, 9, 8, { paint: (g, f) => { if (f === 'up' || f === 'down') return; folds(g, 2, 0.6, 0.95); if (f === 'front') { g.art(SIGN, PAL, 7, 3); g.rect(0, 4, 4, 5, '#e9ece8'); g.rect(0, 5, 3, 1, '#17191b'); g.rect(0, 7, 2, 1, '#b3342c'); } } });
    m.b('suit', x - 5.5, y + 14.6, z - 3.5, 11, 1.8, 7, { tone: 1 }); m.b('suit_dark', x - 5, y + 16, z - 3.6, 10, 1.3, 7.2);                                // плечи и воротник
    m.b('suit_dark', x + 0.6, y - 0.5, z + 3.6, 1.8, 6.4, 0.7, { paint: (g, f) => { if (f === 'front') for (let i = 1; i < g.h; i += 3) g.px(1, i, '#e9ece8'); } });
    m.b('rubber', x - 6.75, y + 4.6, z - 4.25, 13.5, 1.6, 8.5, { tone: 1 }); m.b('chrome', x - 1.5, y + 4.4, z + 4.1, 2.5, 2, 0.6); m.b('rubber', x + 3.4, y + 2.2, z + 3.6, 2.6, 3, 1.5, { tone: 1 }); m.b('dark', x - 5.8, y + 1.8, z + 3.5, 2.2, 3.6, 1.4, { paint: (g, f) => { if (f === 'front') { g.rect(1, 1, 2, 2, '#4fe07a'); g.px(1, 4, '#e04a3a'); } } });
  };
  const bottles = (m, x, y, z) => {                                 // ранец: два баллона, рама, шланг к маске
    m.b('dark', x - 5, y + 1, z - 5.6, 10, 12, 1.6); for (const s of [-1, 1]) { m.cyl('teal', 'y', x + s * 2.4, y + 1.5, z - 7.4, 2.1, 10, { paint: (g, f) => { if (f !== 'up' && f !== 'down') { g.rect(0, 5, g.w, 2, '#e9ece8'); g.rect(0, g.h - 3, g.w, 1, 0); } } }); m.b('chrome', x + s * 2.4 - 0.75, y + 11.4, z - 8.1, 1.5, 1.8, 1.5); }
    m.b('rubber', x - 5.2, y + 4, z - 9.8, 10.4, 1.2, 5); m.b('red', x - 2.6, y + 12.4, z - 8, 5.2, 0.8, 1.2);
    for (const s of [-1, 1]) m.b('rubber', x + s * 4.9 - 0.75, y + 5, z + 3.9, 1.5, 10.6, 0.6, { tone: 1 });
  };
  const hose = (m, ...p) => { for (const [x, y, z, a, b, c, l] of p) m.b('rubber', x - 0.75, y, z - 0.75, 1.5, l, 1.5, { r: [a, b, c], paint: (g, f) => { if (f !== 'up' && f !== 'down') for (let i = 0; i < g.h; i += 2) g.rect(0, i, g.w, 1, 4); } }); };

  model('Костюм химзащиты', [1, 1], (m) => {
    const x = 8, z = 7; m.b('dark', 2.5, 0, 2, 11, 1, 11.5, { paint: (g, f) => { if (f === 'front') for (let i = 0; i < g.w; i++) g.rect(i, 0, 1, 2, Math.floor(i / 3) % 2 ? '#d8a823' : '#17191b'); } });
    boot(m, 4.9, 1, 6.6, -12); boot(m, 11.1, 1, 6.6, 14); leg(m, 5.1, 7.6, 6.4, 9.6); leg(m, 10.9, 7.6, 6.4, 9.6); m.b('suit', 3, 15.6, 3.4, 10, 3, 7, { paint: fold(1) });
    m.g('top', [x, 17, z], [4, -3, 0], () => { torso(m, x, 17, z); bottles(m, x, 18, z); m.g('head', [x, 34, z], [7, 9, -4], () => hood(m, x, 33.6, z + 0.5)); hose(m, [13.6, 27.5, 9.5, 18, 0, 20, 7], [12.4, 33.4, 10.8, 30, 0, 62, 4.6]); });
    arm(m, -1, 0.6, 31.4, 7, [10, 0, -13], [-26, 0, 8]); arm(m, 1, 15.4, 31, 7, [-6, 0, 12], [-42, 0, -12]);
  }, { sub: false, seed: 3 });

  // пустой костюм: висит на крюке, плечи провалены, рукава и штанины болтаются, окно тёмное
  model('Химзащита на крюке', [1, 1], (m) => {
    const x = 8, z = 5; m.b('steel', 5, 37, 0, 6, 4, 1); m.b('chrome', 7.25, 38, 1, 1.5, 1, 3.4); m.b('chrome', 7.25, 38, 4, 1.5, 2.2, 1); m.b('dark', 1.5, 34.6, 2.6, 13, 1.2, 1.2, { r: [0, 0, -3] });
    m.g('suit', [x, 35, 3], [2, 0, -3], () => {
      m.b('suit', 2.6, 18, 2, 10.8, 9, 4, { paint: fold(6, 0.05, 0.98) }); m.b('suit', 1.9, 26, 1.8, 12.2, 8.6, 4.6, { paint: (g, f) => { if (f === 'up' || f === 'down') return; folds(g, 5, 0.3, 0.98); if (f === 'front') g.art(SIGN, PAL, 11, 4); } }); m.b('suit_dark', 7.2, 18.4, 5.9, 1.6, 15, 0.6, { paint: (g, f) => { if (f === 'front') for (let i = 1; i < g.h; i += 3) g.px(1, i, '#e9ece8'); } });
      m.b('rubber', 2, 22.4, 1.7, 12, 1.3, 4.9, { r: [0, 0, 4], tone: 1 });
      for (const [q, a] of [[4.6, -3], [11.2, 4]]) m.g('leg', [q, 19, 4], [a, 0, a / 2], () => { m.b('suit', q - 2.5, 8.5, 2.4, 5, 10.5, 3.4, { paint: fold(6) }); m.b('suit', q - 2.2, 2.6, 2.6, 4.4, 6.6, 3, { paint: fold(4), r: [a, 0, 0] }); m.b('rubber', q - 2.25, 0.6, 2.4, 4.5, 3.4, 5.4, { r: [52, a, 0] }); m.b('rubber', q - 2.4, 2.8, 2.2, 4.8, 1.2, 3.8, { tone: 1 }); });
      for (const s of [-1, 1]) { const q = x + s * 6.6; m.g('arm', [q, 33, 4], [4, 0, s * 9], () => { m.b('suit', q - 2, 23, 2.4, 4, 10.6, 3.2, { paint: fold(5) }); m.g('fore', [q, 23.5, 4], [-9, 0, -s * 7], () => { m.b('suit', q - 1.8, 14.5, 2.6, 3.6, 9.4, 2.8, { paint: fold(4) }); m.b('suit_dark', q - 2, 14, 2.4, 4, 1.2, 3.2); m.b('glove', q - 1.5, 10.4, 2.8, 3, 3.8, 2.4); for (let i = 0; i < 3; i++) m.b('glove', q - 1.4 + i * 1, 8, 3.2, 0.8, 2.8, 1.5, { r: [-12 + i * 5, 0, 0] }); }); }); }
      m.g('head', [x, 34, 5], [34, 0, 5], () => { m.b('suit', 3.8, 33.2, 2.6, 8.4, 7.6, 5.4, { paint: fold(4) }); m.b('rubber', 4.4, 34.6, 7.8, 7.2, 5, 0.8, { tone: 1 }); m.b('glass', 5, 35.2, 8.4, 6, 3.8, 0.4, { paint: (g, f) => { if (f !== 'front') return; g.rect(0, 0, g.w, g.h, '#070b0d'); for (let i = 0; i < 4; i++) g.px(6 - i, 1 + i, '#6fb6c2'); } }); m.b('rubber', 6, 32.4, 8, 4, 3, 1.8); for (const s of [-1, 1]) m.cyl('dark', 'z', 8 + s * 2.6, 33.6, 8.4, 1.5, 2, { lite: true }); });
    });
  }, { seed: 4 });

  // осевший костюм: сидит у стены, голова свешена, ноги вытянуты, одна рука на полу
  model('Химзащита у стены', [1, 2], (m) => {
    const x = 8, z = 6; m.g('top', [x, 2, z], [-9, 0, 4], () => { m.b('suit', 2.5, 0.4, 2.2, 11, 5, 8.6, { paint: fold(2) }); torso(m, x, 3, z + 0.6); m.g('head', [x, 20, z], [38, -12, 14], () => hood(m, x, 19, z + 0.6, true)); });
    const limb = (q, turn, bend) => m.g('thigh', [q, 3.4, 10], [bend, turn, 0], () => { m.b('suit', q - 3, 0.6, 9, 6, 6, 9.6, { paint: fold(3) }); m.g('shin', [q, 3.6, 18], [-bend * 1.7, 0, 0], () => { m.b('suit', q - 2.75, 0.9, 17.4, 5.5, 5.4, 7.4, { paint: fold(3) }); m.g('foot', [q, 3.6, 24], [0, turn, turn * 1.5], () => { m.b('rubber', q - 2.5, 0.6, 24, 5, 5.4, 1.2, { tone: 1 }); m.b('rubber', q - 2.25, 0.9, 25, 4.5, 4.6, 3.4); m.b('rubber', q - 2.25, 1, 27.6, 4.5, 7.6, 2.6); m.b('rubber', q - 2.5, 0.8, 29.9, 5, 8.2, 0.9); }); }); });
    limb(4.6, -11, 0); limb(11.4, 14, -24);
    arm(m, -1, 1.2, 16.6, 6, [-20, 0, -16], [-34, 0, 14]);
    m.g('right', [14.8, 16.6, 6], [-48, 0, 14], () => { m.b('suit', 12.2, 8.4, 3.4, 5.4, 9.6, 5.4, { paint: fold(3) }); m.g('fore', [14.9, 9, 6], [-34, 0, -10], () => { m.b('suit', 12.5, 1, 3.6, 4.8, 8.6, 4.8, { paint: fold(3) }); glove(m, 14.9, -4.4, 6); }); });
    m.cyl('teal', 'z', 2.6, 2.1, 19, 2, 9, { paint: (g, f) => { if (f !== 'front' && f !== 'back') g.rect(f === 'up' || f === 'down' ? 0 : 4, 0, 2, g.h, '#e9ece8'); } }); m.b('chrome', 1.9, 1.4, 28, 1.4, 1.4, 1.8);
  }, { seed: 6 });
}
