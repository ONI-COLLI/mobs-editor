// Рисует одну записку в браузере: бумага — крупными пикселями, поверх — почерк. Запускает tools/lab/notes.mjs.
window.drawNote = async (o, st) => {
  const S = 4, W = 252, seed0 = [...o.key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); let q = seed0 % 2147483646 + 1; const r = () => ((q = (q * 48271) % 2147483647) / 2147483647), pick = (a) => a[Math.floor(r() * a.length)];
  const H = HANDS[st.hand], P = PAPERS[st.paper], ink = st.ink || H.ink || '#23304f', line = Math.round((H.line || 13) * (st.size || 1)), fs = (H.size || 10) * (st.size || 1);
  document.body.innerHTML = ''; const root = document.createElement('div'); root.id = 'note'; document.body.append(root);
  const pad = P.pad || [22, 20, 24, 22];
  root.style.cssText = `position:relative;width:${W * S}px;box-sizing:border-box;padding:${pad.map((v) => v * S + 'px').join(' ')};color:${ink};font:${H.weight || 400} ${fs * S}px/${line * S}px ${H.font};${H.css || ''}`;
  if (st.hand2) root.style.paddingBottom = 58 * S + 'px';
  const text = document.createElement('div'); text.className = `t ${st.hand} ${H.print ? 'print' : 'pen'}`; root.append(text);
  if (st.head) { const e = document.createElement('div'); e.className = 'head'; e.innerHTML = st.head; text.append(e); }
  if (!st.noTitle) { const h = document.createElement('h1'); h.textContent = o.title; text.append(h); } const b = document.createElement('div'); b.innerHTML = o.html; text.append(b);
  if (st.stamp) { const e = document.createElement('div'); e.className = 'stamp'; e.textContent = st.stamp; e.style.transform = `rotate(${-14 + r() * 10}deg)`; root.append(e); }
  text.style.setProperty('--line', line * S + 'px');
  // каждая буква чуть по-своему
  const J = H.jit || 0, inks = []; if (J) { const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT), nodes = []; let last = null; while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('svg')) nodes.push(walk.currentNode);
    for (const n of nodes) { const f = document.createDocumentFragment(); let drift = 0, first = true; const glue = last && last.text && !/\s$/.test(last.text) && !/^\s/.test(n.textContent) && n.parentElement.closest('p,li,td,th,h1') === last.block; const block = n.parentElement.closest('p,li,td,th,h1'); for (const w of n.textContent.split(/(\s+)/)) { if (!w.trim()) { f.append(w); continue; } const s = first && glue ? last.span : document.createElement('span'); first = false; s.style.cssText = 'display:inline-block;white-space:nowrap'; drift = (r() - 0.5) * J; for (const c of w) { const l = document.createElement('span'); l.textContent = c; l.style.cssText = `${/[IVX]/.test(c) ? 'margin:0 .09em;' : ''}display:inline-block;transform:translateY(${(drift + (r() - 0.5) * J * 0.9) * S * 0.6}px) rotate(${(r() - 0.5) * J * (H.rot ?? 5)}deg) scale(${1 + (r() - 0.5) * J * 0.1});opacity:${H.print ? 0.72 + r() * 0.28 : 0.86 + r() * 0.14}`; s.append(l); inks.push(l); } if (s !== last?.span) f.append(s); last = { span: s, block }; } last = last && { ...last, text: n.textContent }; n.replaceWith(f); } }
  await document.fonts.ready;
  let h = Math.max(P.min || 118, Math.ceil(root.scrollHeight / S)); h = Math.ceil(h / 18) * 18; root.style.height = h * S + 'px';
  // ---------- бумага
  const c = document.createElement('canvas'); c.width = W; c.height = h; c.className = 'paper'; const g = c.getContext('2d'), im = g.createImageData(W, h), D = im.data, base = rgb(st.color || P.color);
  const n2 = noise(r), F = P.crumple || 0, creases = Array.from({ length: F ? Math.round(9 + (W * h) / 3200) : 0 }, () => { const a = r() * Math.PI, len = 30 + r() * 110; return [r() * W, r() * h, Math.cos(a), Math.sin(a), len, r() < 0.5 ? 1 : -1, 8 + r() * 16]; });
  const edge = P.edge || 0, burnt = P.burn, cutL = [], cutR = [], cutT = [], cutB = []; const rough = (n, k) => { const a = []; let v = 0; for (let i = 0; i < n; i++) { v += (r() - 0.5) * k; v *= 0.9; a.push(Math.max(0, Math.round(k * 0.7 + v + (r() < 0.04 ? k : 0)))); } return a; };
  cutL.push(...rough(h, edge)); cutR.push(...rough(h, edge)); cutT.push(...rough(W, edge)); cutB.push(...rough(W, edge));
  const holes = Array.from({ length: P.holes || 0 }, () => { const s = Math.floor(r() * 4); return [s < 2 ? s * W : r() * W, s < 2 ? r() * h : (s - 2) * h, 6 + r() * 12]; }), rings = (P.stains || st.stains || []).map((k) => ({ ...k, x: k.x * W, y: k.y * h }));
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; let L = 0, col = base, a = 255; L += Math.round((n2(x / 3, y / 3) - 0.5) * 3) * 2.2 + (r() < 0.12 ? (r() - 0.5) * 9 : 0);
    if (P.fibre) L += Math.round((n2(x / 26, y / 1.6) - 0.5) * 4) * 4 + Math.round((n2(x / 1.8 + 50, y / 30) - 0.5) * 3) * 3;
    if (F) { const u = x + (n2(x / 14, y / 14) - 0.5) * 7, v = y + (n2(x / 14 + 9, y / 14) - 0.5) * 7; let sum = 0; for (const [cx, cy, ax, ay, len, sg, wd] of creases) { const al = (u - cx) * ax + (v - cy) * ay, d = (-(u - cx) * ay + (v - cy) * ax) * sg, k = 1 - Math.abs(al) / len; if (k <= 0 || d > wd || d < -wd) continue; if (d >= 0 && d < 1) sum -= 20 * Math.min(1, k * 3); else if (d < 0 && d > -1.2) sum += 13 * Math.min(1, k * 3); else sum += (d > 0 ? -9 : 6) * (1 - Math.abs(d) / wd) * Math.min(1, k * 2); } L += Math.round(Math.max(-30, Math.min(18, sum)) / 3) * 3 * F; }
    for (const f of P.folds || []) { const d = f[0] === 'x' ? x - f[1] * W : y - f[1] * h; if (Math.abs(d) < 1) L += d < 0 ? 12 : -16; else if (d > 0 && d < 4) L -= 5; }
    col = [base[0] + L, base[1] + L, base[2] + L * 0.9];
    if (P.rule === 'line' && y > pad[0] - 2 && (y - pad[0] - line + 2) % line === 0) col = mix(col, [120, 160, 205], 0.55); if (P.rule === 'grid' && (x % 8 === 4 || y % 8 === 4)) col = mix(col, [130, 165, 200], 0.4); if (P.margin && x === P.margin) col = mix(col, [205, 80, 80], 0.6);
    if (P.rule === 'bands' && Math.floor((y - 4) / (line * 2)) % 2 === 0) col = mix(col, [150, 205, 165], 0.3);
    for (const s of rings) { const d = Math.hypot(x - s.x, y - s.y) + (n2(x / 5, y / 5) - 0.5) * 3; if (s.k === 'cup' && (Math.abs(d - s.r) < 1.2 || (Math.abs(d - s.r) < 2.2 && n2(x / 4, y / 4) > 0.5))) col = mix(col, [120, 80, 40], 0.42); if (s.k === 'wet' && d < s.r) col = mix(col, [150, 120, 70], d > s.r - 1.5 ? 0.4 : 0.14); if (s.k === 'oil' && d < s.r) col = mix(col, [60, 50, 34], d > s.r - 1.5 ? 0.5 : 0.34); }
    let e = Math.min(x - cutL[y], W - 1 - x - cutR[y], y - cutT[x], h - 1 - y - cutB[x]); for (const k of holes) e = Math.min(e, Math.hypot(x - k[0], y - k[1]) - k[2] + (n2(x / 3, y / 3) - 0.5) * 6);
    if (e < 0) a = 0; else if (burnt) { const t = e + (n2(x / 6, y / 6) - 0.5) * 9; if (t < 1.5 || e < 1) col = [34, 22, 14]; else if (t < 4) col = mix(col, [70, 42, 22], 0.8); else if (t < 8) col = mix(col, [120, 78, 40], 0.45); else if (t < 13) col = mix(col, [150, 105, 60], 0.2); } else if (e < 1) col = mix(col, [70, 60, 48], 0.38); else if (e < 2 && edge) col = [col[0] + 9, col[1] + 9, col[2] + 9];
    if (P.sprocket && (x < 13 || x > W - 14)) { const cx = x < 13 ? 6 : W - 7, cy = Math.round((y - 9) / 18) * 18 + 9; if (Math.hypot(x - cx, y - cy) < 3.2) a = 0; if (x === 13 || x === W - 14) if (y % 3) col = mix(col, [120, 120, 110], 0.4); }
    if (P.punch && x < 14 && [0.2, 0.5, 0.8].some((v) => Math.hypot(x - 8, y - v * h) < 3.4)) a = 0;
    if (P.spine && x < 20) col = mix(col, [70, 50, 30], [0.62, 0.62, 0.45, 0.45, 0.32, 0.32, 0.22, 0.22, 0.16, 0.16, 0.12, 0.12, 0.08, 0.08, 0.05, 0.05, 0.03, 0.03, 0.02, 0.02][x]);
    if (P.pages && x > W - 6) col = mix(col, [110, 90, 60], x % 2 ? 0.35 : 0.1); if (P.screen) { col = y % 3 === 0 ? [base[0] * 0.6, base[1] * 0.6, base[2] * 0.6] : base; const d = Math.min(x, W - 1 - x, y, h - 1 - y); if (d < 6) col = d < 5 ? [58, 66, 72] : [20, 24, 26]; a = 255; }
    if (P.tab && y < 12 && (x < 20 || x > 110)) a = 0; if (P.tab && y === 12 && (x < 20 || x > 110)) col = [col[0] - 40, col[1] - 40, col[2] - 40];
    D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; D[i + 3] = a;
  }
  // цвета — ступенями, как в текстурах игры
  for (let i = 0; i < D.length; i += 4) for (let k = 0; k < 3; k++) D[i + k] = Math.round(D[i + k] / 6) * 6; g.putImageData(im, 0, 0);
  const rect = (x, y, w, hh, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, hh); };
  if (P.clip) { rect(W - 52, 0, 3, 24, '#8d979e'); rect(W - 44, 0, 3, 20, '#8d979e'); rect(W - 52, 23, 11, 3, '#aeb7bd'); rect(W - 51, 0, 1, 23, '#d4dade'); }
  if (P.tape) { g.globalAlpha = 0.75; rect(W / 2 - 24, 0, 48, 11, '#d9cfa0'); g.globalAlpha = 1; for (let k = 0; k < 11; k += 2) { g.clearRect(W / 2 - 24, k, 1, 1); g.clearRect(W / 2 + 23, k, 1, 1); } rect(W / 2 - 24, 3, 48, 1, '#e9e2bf'); }
  if (P.pin) { rect(W / 2 - 3, 4, 7, 7, '#b32a24'); rect(W / 2 - 2, 4, 4, 3, '#e4604f'); rect(W / 2 - 2, 11, 6, 1, '#00000055'); }
  if (P.magnets) for (const [x, col] of [[34, '#c8322c'], [W - 44, '#2f6fc0']]) { rect(x, 4, 11, 11, col); rect(x + 1, 5, 9, 2, '#ffffff66'); rect(x + 1, 15, 11, 1, '#00000044'); }
  root.prepend(c);
  // ---------- кровь: подтёки от букв, капли, отпечаток
  if (st.blood) {
    const o2 = document.createElement('canvas'); o2.width = W * 2; o2.height = h * 2; o2.className = 'paper blood'; const k = o2.getContext('2d'), red = ['#6e0f0c', '#7f1410', '#5a0a08'], R0 = root.getBoundingClientRect(), dot = (x, y, w, hh, v) => { k.fillStyle = v; k.fillRect(Math.round(x), Math.round(y), w, hh); };
    if (st.hand === 'blood') for (const l of inks) if (r() < 0.2) { const b2 = l.getBoundingClientRect(), x = ((b2.left + b2.width / 2 - R0.left) / S) * 2, y = ((b2.top + b2.height * 0.62 - R0.top) / S) * 2, len = 6 + r() * r() * 46; dot(x, y, 2, len, red[0]); dot(x - 1, y + len - 3, 4, 4, red[0]); dot(x, y + len - 2, 1, 1, '#b8433a'); }
    for (let j = 0; j < 26 * st.blood; j++) { const x = r() * W * 2, y = r() * h * 2, s = 1 + Math.floor(r() * r() * 8), v = pick(red); for (let yy = -s; yy <= s; yy++) for (let xx = -s; xx <= s; xx++) if (xx * xx + yy * yy <= s * s + r() * 2) dot(x + xx, y + yy, 1, 1, v); if (s > 4) dot(x, y + s, 2, 6 + r() * 26, v); }
    if (st.hand2) { const px = W * 2 - 96, py = h * 2 - 96; const blob = (cx, cy, rx, ry, t) => { for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx++) if ((xx * xx) / (rx * rx) + (yy * yy) / (ry * ry) <= 1 && n2((cx + xx) / 2.5, (cy + yy) / 2.5) > 0.36) dot(cx + xx + yy * t, cy + yy, 1, 1, red[(cx + yy) & 1]); }; blob(px + 40, py + 60, 20, 22, 0); for (const [dx, dy, ry, t] of [[20, 22, 18, 0.25], [33, 13, 20, 0.08], [47, 13, 20, -0.08], [60, 20, 17, -0.22]]) blob(px + dx, py + dy, 5, ry, t); blob(px + 70, py + 52, 5, 15, -0.7); }
    const m = document.createElement('canvas'); m.width = W * 2; m.height = h * 2; const mg = m.getContext('2d'); mg.imageSmoothingEnabled = false; mg.drawImage(c, 0, 0, W * 2, h * 2); k.globalCompositeOperation = 'destination-in'; k.drawImage(m, 0, 0); text.before(o2);
  }
  await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); return [W * S, h * S];
};
const rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function noise(r) { const T = Array.from({ length: 4096 }, r), at = (x, y) => T[((x * 73 + y * 1031) % 4096 + 4096) % 4096]; return (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = (t) => t * t * (3 - 2 * t), m = (p, k, t) => p + (k - p) * s(t); return m(m(at(a, b), at(a + 1, b), u), m(at(a, b + 1), at(a + 1, b + 1), u), v); }; }
const HANDS = {
  neat: { font: '"Segoe Script"', size: 8.6, line: 14, ink: '#1f3470', jit: 0.5 },                    // ровный, синие чернила
  quick: { font: '"Ink Free"', size: 12, line: 13, ink: '#20242c', weight: 700, jit: 1.1 },            // быстрый, чёрная ручка
  plain: { font: '"Segoe Print"', size: 9, line: 14, ink: '#2b2b6b', jit: 0.6 },                       // разборчивый, шариковая
  worker: { font: '"Segoe Print"', size: 10, line: 14, ink: '#3c3a38', weight: 700, jit: 1.5, css: 'letter-spacing:-1px;' },   // карандаш, крупно и криво
  lady: { font: '"Segoe Script"', size: 8.6, line: 14, ink: '#5b2673', jit: 0.4, css: 'font-style:italic;' },
  old: { font: 'Gabriola', size: 15, line: 15, ink: '#3a2415', jit: 0.4 },                            // перо
  shaky: { font: '"Segoe Script"', size: 8.8, line: 15, ink: '#2a1c18', jit: 2.6, rot: 9 },
  blood: { font: '"Segoe Print"', size: 11.5, line: 17, ink: '#6e0f0c', weight: 700, jit: 1.8, rot: 6 },
  type: { font: '"Courier New"', size: 9.6, line: 13, ink: '#201c1a', weight: 700, jit: 0.45, rot: 2, print: 1 },   // пишущая машинка
  dots: { font: '"Lucida Console"', size: 8, line: 12, ink: '#2a2f45', print: 1 },                    // матричный принтер
  laser: { font: 'Arial', size: 9, line: 12.5, ink: '#17191c', print: 1 }, serif: { font: 'Georgia', size: 9.4, line: 14, ink: '#2a2118', print: 1 }, term: { font: 'Consolas', size: 9.6, line: 13, ink: '#7dffb0', print: 1 },
};
const PAPERS = {
  crumpled: { color: '#e9e5da', crumple: 1, edge: 2 }, torn: { color: '#ece7d8', crumple: 0.6, edge: 5, tape: 1, pad: [24, 22, 24, 24] }, lined: { color: '#eeece2', rule: 'line', margin: 30, edge: 1, punch: 1, crumple: 0.35, pad: [20, 16, 22, 36] },
  grid: { color: '#eceade', rule: 'grid', edge: 3, crumple: 0.45 }, papyrus: { color: '#cfae74', fibre: 1, edge: 6, holes: 3, pad: [26, 26, 28, 26] }, burnt: { color: '#d6bb88', fibre: 0.6, burn: 1, edge: 4, holes: 3, crumple: 0.4, pad: [30, 28, 32, 28] },
  office: { color: '#f0eee6', folds: [['y', 0.34], ['y', 0.67]] }, pinned: { color: '#efece0', edge: 1, pin: 1, crumple: 0.25, pad: [26, 20, 22, 20] }, bands: { color: '#efeee4', rule: 'bands', sprocket: 1, pad: [20, 22, 22, 24] },
  folder: { color: '#c79f63', tab: 1, clip: 1, min: 108, pad: [28, 20, 20, 22] }, fridge: { color: '#f3e58c', edge: 1, magnets: 1, crumple: 0.2, pad: [28, 22, 22, 22] },
  book: { color: '#e6d9b8', spine: 1, pages: 1, pad: [20, 20, 26, 28] }, bookOld: { color: '#d8c394', spine: 1, pages: 1, stains: [{ k: 'wet', x: 0.85, y: 0.1, r: 30 }], pad: [20, 20, 26, 28] }, copy: { color: '#e3e4e2', spine: 1, rule: 'grid', pad: [20, 18, 24, 28] },
  oily: { color: '#dccfae', spine: 1, rule: 'line', stains: [{ k: 'oil', x: 0.86, y: 0.12, r: 20 }, { k: 'oil', x: 0.2, y: 0.95, r: 15 }, { k: 'oil', x: 0.7, y: 0.8, r: 8 }], pad: [20, 20, 26, 28] }, screen: { color: '#0d2119', screen: 1, min: 126, pad: [20, 20, 20, 20] },
};
