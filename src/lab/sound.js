// Короткие звуки лаборатории, синтез в браузере: файлы Minecraft на сайт не кладём.
import { store } from '../state.js';

export function sounds() {
  let ac = null; const on = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
  const tone = (f, t, d, type = 'square', v = 0.05, to = f) => {
    const a = on(), o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + d);
    g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(g).connect(a.destination); o.start(s); o.stop(s + d);
  };
  const noise = (t, d, f, v = 0.12) => {
    const a = on(), n = Math.floor(a.sampleRate * d), b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(a.destination); s.start(a.currentTime + t);
  };
  const S = {
    click: () => tone(900, 0, 0.05),
    ok: () => { tone(660, 0, 0.1, 'triangle', 0.1); tone(990, 0.1, 0.18, 'triangle', 0.1); },
    bad: () => tone(170, 0, 0.28, 'sawtooth', 0.06, 110),
    item: () => { tone(800, 0, 0.07, 'triangle', 0.09); tone(1200, 0.06, 0.1, 'triangle', 0.09); },
    paper: () => noise(0, 0.12, 4000, 0.06),
    door: () => { noise(0, 0.9, 420, 0.25); tone(70, 0, 0.9, 'sawtooth', 0.05, 45); },
    valve: () => { noise(0, 0.35, 1500, 0.1); tone(300, 0, 0.3, 'sawtooth', 0.03, 380); },
    siren: () => { for (let i = 0; i < 3; i++) { tone(700, i * 0.4, 0.2, 'square', 0.06, 900); tone(900, i * 0.4 + 0.2, 0.2, 'square', 0.06, 700); } },
    power: () => { tone(50, 0, 1.4, 'sawtooth', 0.1, 130); noise(0, 0.5, 900, 0.1); },
    crate: () => noise(0, 0.3, 500, 0.22), water: () => noise(0, 0.9, 900, 0.16), stone: () => noise(0, 0.22, 900, 0.22), crash: () => noise(0, 0.8, 350, 0.45), cart: () => noise(0, 1.2, 700, 0.1), step: () => noise(0, 0.06, 500, 0.035),
    spark: () => { noise(0, 0.15, 8000, 0.2); tone(1800, 0, 0.1, 'sawtooth', 0.05, 300); },
    growl: () => { tone(90, 0, 0.9, 'sawtooth', 0.12, 50); tone(64, 0.1, 0.9, 'square', 0.06, 40); },
  };
  // третий этаж: трубы и колонки, скалк, стекло, гул ключа, голоса шести камер
  [131, 175, 233, 311, 415].forEach((f, i) => { S['tone' + i] = () => { tone(f, 0, 0.62, 'triangle', 0.16); tone(f * 2, 0, 0.4, 'sine', 0.05); }; });
  Object.assign(S, {
    sculk: () => { tone(140, 0, 0.5, 'sine', 0.14, 60); noise(0.05, 0.4, 700, 0.12); }, glass: () => { for (let i = 0; i < 9; i++) tone(1500 + Math.random() * 3200, i * 0.035, 0.22, 'triangle', 0.06, 900 + Math.random() * 900); noise(0, 0.9, 9000, 0.3); }, hum: () => { tone(98, 0, 5.5, 'sine', 0.05); tone(147.5, 0, 5.5, 'sine', 0.025); },
    voice1: () => { noise(0, 0.5, 500, 0.12); noise(0.9, 0.7, 380, 0.12); }, voice2: () => { for (let i = 0; i < 4; i++) tone(300 - (i % 2) * 50, i * 0.36, 0.3, 'triangle', 0.08, 240 - (i % 2) * 30); }, voice3: () => { for (let i = 0; i < 3; i++) noise(i * 0.4, 0.28, 2400 - i * 500, 0.14); },
    voice4: () => { tone(82, 0, 0.8, 'sine', 0.2, 165); tone(165, 0.8, 0.8, 'sine', 0.2, 70); }, voice5: () => { tone(60, 0, 1.6, 'sawtooth', 0.09, 125); noise(0.4, 1.1, 300, 0.1); }, voice6: () => { [330, 196, 330, 196, 330].forEach((f, i) => tone(f, i * 0.27, 0.24, i % 2 ? 'sawtooth' : 'triangle', 0.07, f * 0.85)); },
  });
  [330, 415, 523, 659].forEach((f, i) => { S['pad' + i] = () => tone(f, 0, 0.28, 'triangle', 0.12); });
  return (n) => { if (store.get('lab.mute', false)) return; try { S[n]?.(); } catch { /* звук недоступен */ } };
}
