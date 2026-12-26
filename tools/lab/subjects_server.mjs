#!/usr/bin/env node
// Набор для сервера: подопытные лаборатории для MythicMobs + BetterModel. Пишет export/lab-subjects/{BetterModel,MythicMobs} — содержимое копируется в plugins/.
// Модели — library/Мобы/Подопытные, звуки — sounds/vanilla.json (слои с задержкой), поведение — таблица MOBS ниже.
// Запуск: node tools/lab/subjects_server.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { install } from '../headless.mjs';

install();
const { Doc } = await import('../../src/doc.js'), { createAPI } = await import('../../src/api.js');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), LIB = path.join(ROOT, 'library/Мобы/Подопытные'), OUT = path.join(ROOT, 'export/lab-subjects');
const SOUNDS = JSON.parse(fs.readFileSync(path.join(ROOT, 'sounds/vanilla.json'), 'utf8')).mobs, PACK = path.join(OUT, 'MythicMobs/packs/LabSubjects'), MODELS = path.join(OUT, 'BetterModel/models');
for (const d of [path.join(PACK, 'mobs'), path.join(PACK, 'skills'), MODELS]) fs.mkdirSync(d, { recursive: true });

// type — невидимая основа: от неё хитбокс и ходьба (волк — низкий и не лазает по стенам, как паук). speed подобрана под шаг анимации. goals/targets — цели ИИ. random — случайные сценки, near — реакция на игрока ближе d блоков (не чаще cd секунд),
// scared — что играет после удара, hit — удар: анимация, тик касания, дальность, урон, перезарядка; timer: true — бьёт стоя, без погони.
const FIGHT = ['clear', 'meleeattack{s=1;fu=true}', 'randomstroll', 'randomlookaround'], SEE = ['clear', 'hurtbytarget', 'players'];
const MOBS = [
  { n: '01', type: 'WOLF', hp: 8, speed: 0.06, range: 8, goals: ['clear', 'randomstroll'], targets: ['clear'], random: ['cough', 'reach'], near: { a: 'listen', d: 5, cd: 25 } },
  { n: '02', type: 'WOLF', hp: 10, speed: 0.07, range: 8, goals: ['clear', 'randomstroll'], targets: ['clear'], random: ['panic'], near: { a: 'look', d: 6, cd: 25 }, scared: 'cower' },
  { n: '03', type: 'WOLF', hp: 14, speed: 0.1, range: 12, goals: FIGHT, targets: SEE, random: ['scream'], hit: { a: 'grab', tick: 14, d: 2.8, dmg: 3, cd: 3, extra: ['potion{type=SLOWNESS;duration=40;level=1}'] } },
  { n: '04', type: 'HUSK', hp: 24, speed: 0.1, range: 12, goals: FIGHT, targets: SEE, random: ['pain', 'stumble'], hit: { a: 'attack', tick: 16, d: 2.8, dmg: 5, cd: 3, extra: ['throw{velocity=4;velocityY=2}'] } },
  { n: '05', type: 'HUSK', hp: 30, speed: 0, range: 8, noAI: true, random: ['moan', 'tear'], near: { a: 'reach', d: 6, cd: 12 }, hit: { a: 'attack', tick: 13, d: 2.6, dmg: 4, cd: 3, timer: true } },
  { n: '06', type: 'HUSK', hp: 40, speed: 0.11, range: 14, goals: FIGHT, targets: SEE, random: ['argue', 'struggle'], hit: { a: 'attack', tick: 16, d: 2.8, dmg: 6, cd: 2.5, extra: ['throw{velocity=3;velocityY=2}'] } },
];
const NOTE = '# Собрано tools/lab/subjects_server.mjs — правки руками пропадут при пересборке\n';
const sound = (l) => `sound{s=${l.s};v=${l.v};p=${l.p}} @self`;
/** Строки навыка по тикам; extra — [[тик, строка]]. */
const timeline = (layers, extra = []) => { const L = [...extra, ...layers.map((l) => [Math.round(l.d * 20), sound(l)])].map((x, i) => [...x, i]).sort((a, b) => a[0] - b[0] || a[2] - b[2]), out = []; let t = 0; for (const [at, line] of L) { if (at > t) { out.push(`delay ${at - t}`); t = at; } out.push(line); } return out; };
const skill = (id, { cond = [], cd, lines, target = [] }) => [`${id}:`, ...(cd ? [`  Cooldown: ${cd}`] : []), ...(cond.length ? ['  Conditions:', ...cond.map((c) => `  - ${c}`)] : []), ...(target.length ? ['  TargetConditions:', ...target.map((c) => `  - ${c}`)] : []), '  Skills:', ...lines.map((l) => `  - ${l}`), ''].join('\n');

for (const f of fs.readdirSync(MODELS)) if (/^lab_subject_\d+\.bbmodel$/.test(f)) fs.unlinkSync(path.join(MODELS, f));
for (const M of MOBS) {
  const file = fs.readdirSync(LIB).find((f) => f.startsWith(M.n + ' ') && f.endsWith('.mob.json')), doc = new Doc('mob'), e = createAPI({ doc: () => doc, changed() {} }); await e.loadProject(JSON.parse(fs.readFileSync(path.join(LIB, file), 'utf8')));
  const id = doc.name, me = 'LabSubject' + M.n, S = SOUNDS[id].sounds, len = Object.fromEntries(doc.animations.map((a) => [a.name, a.length])), ticks = (a) => Math.round(len[a] * 20), sk = [], use = [];
  fs.writeFileSync(path.join(MODELS, id + '.bbmodel'), ((b) => (typeof b === 'string' ? b : JSON.stringify(b)))(e.exportBB()));
  // сценка: пока идёт одна (аура lab_busy), другая не начнётся
  const act = (a, { cond = [], cd, extra = [], loops = 1, target } = {}) => { if (!S[a] || !len[a]) throw new Error(`${id}: нет анимации или звука ${a}`); const T = ticks(a), all = Array.from({ length: loops }, (_, i) => S[a].map((l) => ({ ...l, d: l.d + i * len[a] }))).flat();
    sk.push(skill(`${me}_${a}`, { cond: ['hasaura{aura=lab_busy} false', ...cond], cd, target, lines: timeline(all, [[0, `aura{auraName=lab_busy;duration=${T * loops}} @self`], [0, `state{s=${a};li=1;lo=2} @self`], ...(loops > 1 ? [[T * loops, `state{s=${a};r=true} @self`]] : []), ...extra]) })); };
  M.random.forEach((a) => act(a, { loops: a === 'panic' ? 3 : 1 })); use.push(`randomskill{skills=${M.random.map((a) => `${me}_${a}`).join(',')}} @self ~onTimer:240 0.6`);
  if (M.near) { act(M.near.a, { cond: [`playerwithin{d=${M.near.d}} true`], cd: M.near.cd }); use.push(`skill{s=${me}_${M.near.a}} @self ~onTimer:20`); }
  if (M.scared) { act(M.scared, { cd: 6 }); use.push(`skill{s=${me}_${M.scared}} @self ~onDamaged`); }
  if (M.hit) { const h = M.hit, at = h.timer ? `@PlayersInRadius{r=${h.d}}` : '@target';
    sk.push(skill(`${me}_hit`, { target: [`distance{d=<${h.d + 0.6}} true`], lines: [`damage{amount=${h.dmg}} @targeted`, ...(h.extra || []).map((x) => `${x} @targeted`)] }));
    act(h.a, { cd: h.cd, cond: h.timer ? [`playerwithin{d=${h.d}} true`] : [], extra: [[h.tick, `skill{s=${me}_hit} ${at}`]] });
    if (h.timer) use.unshift(`skill{s=${me}_${h.a}} @self ~onTimer:10`); else use.unshift('cancelevent{sync=true} @self ~onAttack', `skill{s=${me}_${h.a}} @target ~onAttack`); }
  sk.push(skill(`${me}_ambient`, { cond: ['hasaura{aura=lab_busy} false'], lines: timeline(S.ambient) })); use.push(`skill{s=${me}_ambient} @self ~onTimer:130 0.6`);
  if (S.walk && !M.noAI) { sk.push(skill(`${me}_walk`, { cond: ['moving true', 'hasaura{aura=lab_busy} false'], lines: timeline(S.walk) })); use.push(`skill{s=${me}_walk} @self ~onTimer:${ticks('walk')}`); }
  sk.push(skill(`${me}_hurt`, { cd: 0.5, lines: timeline(S.hurt, [[0, 'state{s=hurt;li=0;lo=2} @self']]) })); use.push(`skill{s=${me}_hurt} @self ~onDamaged`);
  sk.push(skill(`${me}_death`, { lines: timeline(S.death, [[0, 'state{s=death;li=0;lo=0} @self']]).map((l) => l.replace(/^(sound.*) @self$/, '$1 @origin')) })); use.push(`skill{s=${me}_death;origin=@self} @self ~onDeath`);
  const opt = { MovementSpeed: M.speed, FollowRange: M.range, KnockbackResistance: M.noAI ? 1 : 0.3, ...(M.noAI ? { NoAI: true } : {}), Silent: true, Despawn: false, PreventOtherDrops: true, PreventRandomEquipment: true, PreventItemPickup: true, PreventSunburn: true, PreventTransformation: true, PreventLeashing: true, Interactable: false, PreventJockeyMounts: true, RandomizeProperties: false };
  fs.writeFileSync(path.join(PACK, 'mobs', id + '.yml'), NOTE + [`${me}:`, `  Type: ${M.type}`, `  Display: '&3Подопытный ${M.n}'`, `  Health: ${M.hp}`, `  Damage: ${M.hit ? M.hit.dmg : 0}`, ...(M.goals ? ['  AIGoalSelectors:', ...M.goals.map((g) => `  - ${g}`), '  AITargetSelectors:', ...M.targets.map((g) => `  - ${g}`)] : []), '  Options:', ...Object.entries(opt).map(([k, v]) => `    ${k}: ${v}`), '  Skills:', `  - model{mid=${id}} @self ~onSpawn`, ...use.map((u) => `  - ${u}`), ''].join('\n'));
  fs.writeFileSync(path.join(PACK, 'skills', id + '.yml'), NOTE + sk.join('\n'));
  console.log(`${me} (${file.replace('.mob.json', '')}): навыков ${sk.length}`);
}
fs.writeFileSync(path.join(PACK, 'packinfo.yml'), "Name: Lab Subjects\nVersion: 1.0.0\nAuthor: Mobs Editor\nPackDependencies:\n  - BetterModel\nDescription:\n  - Six laboratory test subjects with animations and vanilla sounds.\n");
console.log('набор: ' + path.relative(ROOT, OUT));
