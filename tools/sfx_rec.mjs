// Звуки мобов из настоящих записей (Freesound, CC0 — sounds_src/freesound, список в sounds_src/CREDITS.md).
// Каждый звук — несколько кусков записей: откуда и сколько взять, высота (pitch < 1 — ниже и медленнее),
// громкость в дБ и задержка, чтобы удар совпал с моментом в анимации. Потом общий пост: срез низа, короткое
// пещерное эхо Бездны, выравнивание громкости (loudnorm), затухание в конце.
// Имя звука = имя анимации, которую запускает плагин (aim, fire, charge, dash, attack, recover, smash, cast…),
// плюс ambient / hurt / death и события без анимации (summon, blink). Ни один звук не повторяет другой.
//   node tools/sfx_rec.mjs                 — все мобы из REC
//   node tools/sfx_rec.mjs sculk_ravager   — один моб
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { writeIndex } from './sfx.mjs';

const FF = process.env.FFMPEG || 'ffmpeg';
const SRC = 'sounds_src/freesound';
/** Слой: [id записи, начало (с), длина (с), высота, громкость дБ, задержка (с), доп. фильтр ffmpeg] */
const L = (id, start, dur, pitch = 1, gain = 0, delay = 0, extra = '') => ({ id, start, dur, pitch, gain, delay, extra });

export const REC = {
  sculk_pillager: {
    ambient: [L(718009, 0, 2.7, 1.05), L(384890, 0, 0.5, 0.9, -7, 0.45)],
    aim: [L(350345, 3.95, 0.35, 0.9), L(350345, 4.95, 0.35, 0.85, 0, 0.22), L(350345, 7.2, 0.35, 0.9, 0, 0.44), L(350345, 9.95, 0.6, 0.85, 0, 0.62), L(805470, 3.0, 1.0, 1, -8, 0.1)], // взвод: щелчки храповика сжаты к 0.8 с — выстрел на 16-м тике
    fire: [L(384919, 0, 1.0, 0.85), L(585257, 0, 0.5, 1.1, -6, 0.03)],                         // спуск тетивы и свист болта
    hurt: [L(795468, 0, 0.6, 0.75), L(505669, 0.25, 0.45, 1.2, -11)],
    death: [L(718009, 1.5, 1.2, 0.6), L(417994, 0.25, 1.0, 1, -2, 0.5), L(384890, 0, 0.5, 0.8, -5, 0.6)],
  },
  sculk_vindicator: {
    ambient: [L(686721, 0.2, 1.6, 0.8), L(505669, 0.3, 0.4, 0.9, -13, 1.0)],
    charge: [L(866009, 0.5, 0.9, 0.75), L(181994, 0, 0.6, 0.9, -10)],                          // боевой клич на замахе
    dash: [L(805470, 3.0, 1.0, 0.9), L(384890, 0, 0.5, 0.8, -3), L(384890, 0, 0.5, 0.75, -4, 0.26)],
    attack: [L(585257, 0, 0.5, 0.7), L(706978, 4.15, 0.5, 0.85, 0, 0.28), L(505669, 0.25, 0.4, 0.8, -6, 0.3)], // свист топора и удар на 0.3 с
    recover: [L(132864, 0.3, 1.2, 0.85), L(805470, 5.75, 0.55, 1, -8, 0.1)],
    hurt: [L(788783, 0, 0.6, 0.8), L(505669, 0.25, 0.65, 0.95, -2)],
    death: [L(788783, 0, 0.9, 0.6), L(181994, 0, 0.75, 0.85, 0, 0.4), L(417994, 0.25, 0.8, 0.9, -3, 0.35)],
  },
  sculk_evoker: {
    ambient: [L(193818, 2.3, 3.0, 0.85), L(432288, 0.3, 2.2, 0.5, -16)],
    cast: [L(869841, 1.5, 3.0, 0.8), L(432288, 0.25, 2.3, 0.7, -4, 0.8), L(570855, 0, 0.75, 0.6, 0, 1.1)], // хор, звон нарастает, выброс на 1.1 с
    hurt: [L(253773, 0, 0.5, 0.8), L(432288, 0.3, 0.5, 1.3, -10)],
    death: [L(175944, 17.5, 2.5, 0.75), L(869841, 5, 2, 0.5, -8), L(417994, 0.25, 0.9, 0.85, -4, 0.6)],
    summon: [L(570855, 0, 0.75, 1.3), L(193818, 8.2, 0.6, 1, -6), L(432288, 0.25, 0.8, 1.6, -8)],
    blink: [L(585257, 0, 0.5, 0.9, 0, 0, 'areverse'), L(570855, 0, 0.5, 1.8, -3, 0.2)],
  },
  sculk_ravager: {
    ambient: [L(179312, 1.0, 0.8, 0.7), L(611721, 2.6, 1.6, 0.6, -10, 0.2)],
    charge: [L(469123, 1.35, 1.7, 0.8), L(733608, 6.5, 1.0, 0.9, -10, 0.3)],                    // рёв перед разгоном
    dash: [L(434811, 6.0, 1.0, 0.7), L(434811, 7.5, 1.0, 0.75, -2, 0.15), L(733608, 11.0, 1.0, 1, -8)],
    attack: [L(611721, 0, 1.2, 0.85), L(524312, 0, 0.5, 0.9, -4, 0.42)],                        // рык и удар головой на 0.45 с
    smash: [L(524312, 0, 0.75, 0.75), L(181994, 4.0, 0.7, 0.8, -10, 0.1)],
    recover: [L(179312, 1.0, 0.8, 0.95, -2), L(733608, 15.8, 1.4, 1, -6, 0.2)],
    hurt: [L(610801, 0.25, 1.0, 0.75), L(505669, 0.25, 0.6, 0.7, -10)],
    death: [L(568000, 0.2, 1.7, 0.6), L(209382, 0, 0.5, 0.8, 0, 0.7), L(524312, 0, 0.7, 0.5, -6, 0.6)],
  },
};

export function renderRec(layers, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const ins = layers.flatMap((l) => ['-i', path.join(SRC, l.id + '.mp3')]);
  const chains = layers.map((l, i) => {
    const ms = Math.round(l.delay * 1000);
    return `[${i}:a]aformat=channel_layouts=mono,atrim=start=${l.start}:duration=${(l.dur * l.pitch).toFixed(3)},asetpts=PTS-STARTPTS,aresample=44100,`
      + `asetrate=${Math.round(44100 * l.pitch)},aresample=44100,${l.extra ? l.extra + ',' : ''}afade=t=in:d=0.006,afade=t=out:st=${Math.max(0, l.dur - 0.06)}:d=0.06,`
      + `volume=${l.gain}dB,adelay=${ms}:all=1[s${i}]`;
  });
  const mix = layers.map((_, i) => `[s${i}]`).join('') + `amix=inputs=${layers.length}:normalize=0:duration=longest,`
    + 'highpass=f=45,aecho=0.85:0.6:70|140:0.22|0.12,loudnorm=I=-18:TP=-2:LRA=11[out]';
  execFileSync(FF, ['-y', '-hide_banner', '-loglevel', 'error', ...ins, '-filter_complex', chains.join(';') + ';' + mix, '-map', '[out]', '-ac', '1', '-ar', '44100', '-c:a', 'libvorbis', '-q:a', '5', file]);
}

if (process.argv[1] && process.argv[1].endsWith('sfx_rec.mjs')) {
  const mobs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  for (const mob of mobs.length ? mobs : Object.keys(REC)) {
    if (!REC[mob]) throw new Error(`Нет рецепта для «${mob}». Есть: ${Object.keys(REC).join(', ')}`);
    const dir = path.join('sounds', mob);
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith('.ogg') && !REC[mob][f.slice(0, -4)]) fs.rmSync(path.join(dir, f)); // старые синтезированные
    for (const [ev, layers] of Object.entries(REC[mob])) { const f = path.join(dir, ev + '.ogg'); renderRec(layers, f); console.log('записано:', f); }
  }
  writeIndex('sounds');
}
