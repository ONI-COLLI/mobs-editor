// Набор линейных SVG-иконок редактора (24×24, цвет берётся из текста).
const P = {
  brush: 'M4 20l1-4L16 5l3 3L8 19l-4 1z M14 7l3 3',
  eraser: 'M7 20l-4-4L13 6l7 7-7 7H7z M9 10l6 6 M13 20h8',
  fill: 'M5 13l7-7 7 7-6 6a2 2 0 0 1-3 0l-5-5a1 1 0 0 1 0-1z M9 4l3 3 M20.5 16c1 1.5 1.5 2.5 1.5 3.2a1.5 1.5 0 0 1-3 0c0-.7.5-1.7 1.5-3.2z',
  pick: 'M16 4a2.1 2.1 0 0 1 3 3l-2.5 2.5-3-3L16 4z M13 8l-8 8v3h3l8-8',
  line: 'M5 19L19 5',
  rect: 'M4 6h16v12H4z',
  move: 'M12 3v18 M3 12h18 M9 6l3-3 3 3 M9 18l3 3 3-3 M6 9l-3 3 3 3 M18 9l3 3-3 3',
  rotate: 'M20 12a8 8 0 1 1-2.6-5.9 M20 4v5h-5',
  scale: 'M5 19L19 5 M13 5h6v6 M11 19H5v-6',
  mirror: 'M12 3v18 M8 7l-4 5 4 5V7z M16 7l4 5-4 5V7z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  eyeOff: 'M3 3l18 18 M10.6 5.2A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.8 M6.2 6.6A17 17 0 0 0 2 12s4 7 10 7c1.6 0 3-.4 4.3-1 M9.9 9.9a3 3 0 0 0 4.2 4.2',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
  plus: 'M12 5v14 M5 12h14',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6 M14 11v6',
  edit: 'M4 20l1-4L16 5l3 3L8 19l-4 1z',
  save: 'M5 4h11l3 3v13H5V4z M8 4v5h7V4 M8 20v-6h8v6',
  refresh: 'M20 11a8 8 0 0 0-14.3-4 M4 4v4h4 M4 13a8 8 0 0 0 14.3 4 M20 20v-4h-4',
  play: 'M7 5l12 7-12 7V5z',
  sound: 'M4 9h4l5-4v14l-5-4H4z M16 9a4 4 0 0 1 0 6 M18.5 6.5a8 8 0 0 1 0 11',
  pause: 'M8 5v14 M16 5v14',
  stop: 'M6 6h12v12H6z',
  copy: 'M9 9h11v11H9z M5 15H4V4h11v1',
  paste: 'M8 5H6v16h12V5h-2 M9 3h6v4H9z M12 11v6 M9 14l3 3 3-3',
  up: 'M12 19V5 M6 11l6-6 6 6',
  close: 'M6 6l12 12 M18 6L6 18',
  key: 'M12 3l9 9-9 9-9-9 9-9z',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z M4 7.5l8 4.5 8-4.5 M12 12v9',
  plane: 'M3 9l11-4 7 10-11 4-7-10z',
  bone: 'M8.5 8.5l7 7 M6 4a2.5 2.5 0 0 1 3.5 3.5l-2 2A2.5 2.5 0 1 1 4 6a2.5 2.5 0 0 1 2-2z M18 20a2.5 2.5 0 0 1-3.5-3.5l2-2A2.5 2.5 0 1 1 20 18a2.5 2.5 0 0 1-2 2z',
  warn: 'M12 4l9 16H3l9-16z M12 10v4 M12 17v.5',
  library: 'M4 4h5v16H4z M11 4h5v16h-5z M18.5 7l2 13',
  mob: 'M5 5h14v14H5z M8.5 10h2 M13.5 10h2 M9 15h6',
  npc: 'M9 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M3 21v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4 M14 3h7v5h-3l-2 2V8h-2z',
  skin: 'M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M6 21v-6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v6',
  palette: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.5-1.5-.5-2.5S14 15 15.5 15H18a3 3 0 0 0 3-3c0-5-4-9-9-9z M7.5 11v.5 M10 7.5v.5 M14.5 7.5v.5',
  film: 'M4 5h16v14H4z M8 5v14 M16 5v14 M4 9.5h4 M4 14.5h4 M16 9.5h4 M16 14.5h4',
  export: 'M12 4v11 M7 11l5 5 5-5 M5 20h14',
  code: 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16',
  sliders: 'M5 4v6 M5 14v6 M12 4v3 M12 11v9 M19 4v9 M19 17v3 M3 12h4 M10 9h4 M17 15h4',
  check: 'M5 12l5 5 9-10',
  layers: 'M12 3l9 5-9 5-9-5 9-5z M3 12.5l9 5 9-5 M3 17l9 5 9-5',
  grip: 'M9 6v.5 M15 6v.5 M9 12v.5 M15 12v.5 M9 18v.5 M15 18v.5',
  chevron: 'M6 9l6 6 6-6',
  undo: 'M9 7L4 12l5 5 M4 12h10a6 6 0 0 1 0 12h-1',
  redo: 'M15 7l5 5-5 5 M20 12H10a6 6 0 0 0 0 12h1',
  fit: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5',
  sparkle: 'M12 3v4 M12 17v4 M3 12h4 M17 12h4 M6 6l2.5 2.5 M15.5 15.5L18 18 M6 18l2.5-2.5 M15.5 8.5L18 6',
  image: 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9.5h.01',
  grid: 'M4 4h16v16H4z M4 12h16 M12 4v16',
  bulb: 'M9 18h6M10 21h4M8.5 15.5a6 6 0 1 1 7 0V18h-7z',
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  tower: 'M5 21V10L3 8V4h3v2h2V4h3v2h2V4h3v4l-2 2v11z M10 21v-5a2 2 0 0 1 4 0v5 M3 21h18',
};
const NS = 'http://www.w3.org/2000/svg';
const FILLED = new Set(['play', 'stop', 'key']);

/** Возвращает <svg> иконки. size — сторона в пикселях. */
export function icon(name, size = 16) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', size); svg.setAttribute('height', size);
  svg.setAttribute('fill', FILLED.has(name) ? 'currentColor' : 'none'); svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8'); svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', 'ico'); svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path'); path.setAttribute('d', P[name] || P.rect);
  svg.append(path);
  return svg;
}
