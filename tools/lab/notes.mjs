#!/usr/bin/env node
// Записки и книги лаборатории картинками: своя бумага и свой почерк у каждого автора.
//   node tools/lab/notes.mjs [--only СЛОВО] [--sheet work/notes.png]
// Тексты берёт из загадок (play.mjs), рисует в Edge или Chrome без окна, складывает в public/structures/notes/<ключ>.png.
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'public/structures/notes'), opt = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, sleep = (t) => new Promise((r) => setTimeout(r, t));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'labnotes-')), list = path.join(tmp, 'docs.json'); const p = spawnSync(process.execPath, [path.join(ROOT, 'tools/lab/play.mjs')], { env: { ...process.env, LAB_DOCS: list }, encoding: 'utf8' }); if (p.status) { console.error(p.stdout, p.stderr); process.exit(1); }
const cup = [{ k: 'cup', x: 0.84, y: 0.8, r: 19 }];
// название -> вид; «автор» книги — в тегах <i>
const BY_TITLE = {
  'Вечерняя перекличка': ['office', 'type', { stamp: 'ПРОВЕРЕНО' }], 'Записка ночной сестры': ['crumpled', 'lady'], 'Записка киномеханика': ['grid', 'worker'],
  'Записка хирурга': ['torn', 'old', { blood: 0.25 }], 'Памятка директора': ['copy', 'neat', { tape: 1 }],
  'Список добровольцев': ['folder', 'type', { stamp: 'ЗДОРОВ' }], 'Протокол операции № 31': ['office', 'type', { blood: 0.4, stamp: 'УСПЕХ' }],
  Записка: ['crumpled', 'quick'], 'Журнал входа': ['lined', 'neat', { size: 0.86 }], 'Сданные пропуска': ['pinned', 'plain'], 'Гараж: выезд': ['grid', 'worker', { stains: [{ k: 'oil', x: 0.85, y: 0.7, r: 16 }] }], Календарь: ['pinned', 'quick', { ink: '#a8231d' }], 'График дежурств на КПП': ['office', 'laser', { stamp: 'УТВЕРЖДЕНО' }],
  'Лента досмотра': ['grid', 'plain'], 'Терминал допуска': ['screen', 'term'], 'Пожарный щит: порядок действий': ['office', 'laser', { stamp: 'НА ВИДУ' }], 'Досье Вершинина': ['folder', 'type', { stamp: 'НЕПОЛНОЕ' }], 'Анкета сотрудника': ['office', 'type', { head: 'ОТДЕЛ КАДРОВ · ФОРМА 2' }], Медкарта: ['lined', 'shaky', { ink: '#24407a', size: 0.95 }],
  'Ведомость на спецодежду': ['bands', 'dots'], 'Меню столовой на две недели': ['crumpled', 'lady', { size: 0.84 }], 'Календарь кухни': ['pinned', 'lady'], Холодильник: ['fridge', 'quick'], 'План расселения, спальни 1–6': ['office', 'type', { size: 0.95 }], 'Памятка себе': ['torn', 'old'], 'Схема паропроводов': ['burnt', 'worker', { size: 0.9 }],
  'Схема эвакуации': ['torn', 'laser'], 'Обрывок схемы': ['burnt', 'laser'], 'Схема собрана': ['torn', 'worker', { size: 0.92 }], 'Последняя запись': ['crumpled', 'blood', { blood: 1, hand2: 1, size: 0.86 }], Склад: ['bands', 'dots'], Кабельная: ['office', 'type', { stains: [{ k: 'wet', x: 0.8, y: 0.8, r: 34 }] }], Обрушение: ['burnt', 'worker', { size: 0.92 }], Насосная: ['papyrus', 'plain', { ink: '#33241a' }],
  Метка: ['torn', 'quick'], Ящик: ['torn', 'quick'], Депо: ['bands', 'dots'], Разлом: ['crumpled', 'blood', { blood: 0.8 }], 'Спальня 1': ['grid', 'neat'], 'Спальня 2': ['crumpled', 'lady'], 'Спальня 3': ['lined', 'plain'], 'Спальня 4': ['torn', 'old'], 'Спальня 5': ['crumpled', 'shaky'], 'Спальня 6': ['lined', 'lady'],
};
const BY_AUTHOR = {
  'приёмный покой': ['copy', 'lady', { ink: '#1f3470' }], хирург: ['copy', 'old', { blood: 0.35 }], акустик: ['grid', 'neat'], смотритель: ['copy', 'plain', { stains: cup }], инженер: ['oily', 'worker', { size: 0.9 }], лаборант: ['office', 'type', { stains: [{ k: 'wet', x: 0.8, y: 0.8, r: 34 }] }], 'дежурный зала': ['copy', 'quick', { size: 0.92, stains: [{ k: 'wet', x: 0.2, y: 0.85, r: 40 }] }],
  'смена КПП': ['copy', 'quick'], 'старший смены': ['copy', 'neat'], дежурная: ['copy', 'lady'], 'учёный совет': ['book', 'type'], 'отдел кадров': ['book', 'serif'], 'все понемногу': ['copy', 'plain', { stains: cup }], комендант: ['book', 'neat'], секретарь: ['copy', 'lady', { ink: '#1f3470' }], механик: ['oily', 'worker', { size: 0.86 }], диспетчер: ['copy', 'plain', { ink: '#1c1c1c' }],
  'бригада 2': ['oily', 'worker', { size: 0.9 }], электрик: ['oily', 'quick'], спасатель: ['copy', 'worker', { ink: '#1f3470', size: 0.9 }], машинист: ['oily', 'neat', { ink: '#26221e' }], Рябова: ['book', 'neat'], Юдин: ['copy', 'shaky'], Лисина: ['copy', 'lady'], повар: ['book', 'quick', { stains: [{ k: 'oil', x: 0.8, y: 0.8, r: 14 }] }], собрание: ['bookOld', 'old'],
  'без подписи': ['burnt', 'old'], 'тот же почерк': ['burnt', 'old'], 'почерк сбивается': ['burnt', 'shaky', { blood: 0.4 }], Мельник: ['burnt', 'old', { blood: 0.25 }], очевидец: ['crumpled', 'shaky', { ink: '#2c5a2a' }], 'голос из потолка': ['bands', 'dots'], 'автор неизвестен': ['bookOld', 'old'],
};
const style = (o) => { const a = /<i>([^<]*)<\/i>/.exec(o.html)?.[1], [paper, hand, x = {}] = BY_TITLE[o.title] || (o.title.startsWith('Досье: ') ? ['folder', 'type', /Лаборатория/.test(o.html) ? { stamp: 'ЛАБОРАТОРИЯ' } : {}] : null) || BY_AUTHOR[a] || (a ? ['bookOld', 'serif'] : ['crumpled', 'plain']); return { paper, hand, ...x }; };
const all = JSON.parse(fs.readFileSync(list, 'utf8')), only = opt('--only'), docs = all.filter((o) => !only || (o.title + o.html).includes(only)); fs.mkdirSync(OUT, { recursive: true });
const CSS = `@page{margin:0} html,body{margin:0;background:transparent} .paper{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated} .t{position:relative} .pen{mix-blend-mode:multiply} h1{font-size:1.28em;line-height:calc(var(--line)*1);margin:0 0 var(--line);font-weight:inherit} .print h1{font-weight:700;margin-bottom:calc(var(--line)*.8)} .pen h1{display:inline-block;line-height:1.15;border-bottom:4px solid;margin-bottom:calc(var(--line)*.6)}
p,ul{margin:0 0 calc(var(--line)*.5)} .rule p{margin:0} ul{padding-left:1.1em;list-style:none} li::before{content:'– ';margin-left:-1.1em} .pen b{font-weight:inherit;background:linear-gradient(currentColor,currentColor) 0 94%/100% 4px no-repeat;-webkit-box-decoration-break:clone;box-decoration-break:clone} p:has(>i:only-child){text-align:right;margin-top:calc(var(--line)*.5)} table{font:inherit;font-size:.8em;line-height:1.3;color:inherit;border-collapse:collapse;width:100%;margin:0 0 calc(var(--line)*.5)} td,th{border:3px solid currentColor;padding:0 8px;text-align:left;font-weight:inherit} .print th{font-weight:700} svg{width:100%;height:auto;overflow:visible} svg path{fill:none;stroke:#4b3a2a;stroke-width:5;stroke-linecap:round} svg path.x{stroke:#a3261c} svg text{font-size:11.5px;text-anchor:middle;fill:#2a2018} .head{font-size:.78em;letter-spacing:3px;border-bottom:4px solid;margin-bottom:calc(var(--line)*.8)}
.shaky h1{font:400 60px/64px Gabriola} .blood h1{border:0;font-size:1.35em} .dots h1,.dots b{font-weight:400;letter-spacing:2px} .dots{-webkit-mask:repeating-linear-gradient(#000 0 3px,#0007 3px 4px)} .term{text-shadow:0 0 14px #3dff9a88} .stamp{position:absolute;right:64px;bottom:52px;border:7px solid #b3261e;color:#b3261e;padding:6px 18px;font:700 36px/44px Arial;letter-spacing:4px;opacity:.68;border-radius:6px;mix-blend-mode:multiply}`;
const exe = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => fs.existsSync(f)), port = 9390, br = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(tmp, 'p')}`, '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });
let tab; for (let i = 0; i < 80 && !tab; i++) { await sleep(200); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page' && /blank/.test(t.url)); } catch { /* ещё не открылся */ } }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; }); let id = 0; const wait = new Map(); ws.onmessage = ({ data }) => { const m = JSON.parse(data); wait.get(m.id)?.(m.result || m); wait.delete(m.id); };
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
await send('Emulation.setDeviceMetricsOverride', { width: 1008, height: 1600, deviceScaleFactor: 1, mobile: false }); await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }); await ev(`document.head.append(Object.assign(document.createElement('style'),{textContent:${JSON.stringify(CSS)}}));0`); await ev(fs.readFileSync(path.join(ROOT, 'tools/lab/notes_page.js'), 'utf8') + ';0');
const raw = path.join(tmp, 'raw'); fs.mkdirSync(raw); for (const o of docs) { const [w, h] = await ev(`drawNote(${JSON.stringify(o)},${JSON.stringify(style(o))})`), r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: 1 }, captureBeyondViewport: true }); fs.writeFileSync(path.join(raw, o.key + '.png'), Buffer.from(r.data, 'base64')); }
ws.close(); br.kill();
if (!only) for (const f of fs.readdirSync(OUT)) if (!all.some((o) => o.key + '.png' === f)) fs.unlinkSync(path.join(OUT, f));
const py = spawnSync('python', ['-c', `
import sys,os
from PIL import Image
src,dst,sheet=sys.argv[1:4]; ims=[]
for f in sorted(os.listdir(src),key=lambda f:os.path.getmtime(os.path.join(src,f))):
    im=Image.open(os.path.join(src,f)).convert('RGBA'); im.putalpha(im.getchannel('A').point(lambda v:255 if v>127 else 0)); q=im.quantize(63,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE)
    # игра обрезает «букву» по последнему непустому столбцу: невидимая точка держит ширину каждой клетки 63x18
    pal=list(q.getpalette('RGBA'))[:63*4]; pal+=[0]*(63*4-len(pal))+[0,0,0,1]; q.putpalette(pal,'RGBA')
    for y in range(0,q.height,72):
        for x in range(251,1008,252):
            if im.getpixel((x,y))[3]==0: q.putpixel((x,y),63)
    q.save(os.path.join(dst,f),optimize=True); ims.append(q.convert('RGBA'))
print(len(ims),'картинок,',sum(os.path.getsize(os.path.join(dst,f)) for f in os.listdir(dst))//1024,'КБ')
if sheet:
    k=max(1,int(sys.argv[4])); n=6; c=[[] for _ in range(n)]; hs=[0]*n
    for im in ims:
        im=im.resize((im.width//k,im.height//k),Image.LANCZOS); i=hs.index(min(hs)); c[i].append((im,hs[i])); hs[i]+=im.height+10
    W=1008//k+10; s=Image.new('RGB',(W*n,max(hs)),'#2a2d30')
    for i in range(n):
        for im,y in c[i]: s.paste(im,(i*W,y),im)
    s.save(sheet)
`, raw, OUT, opt('--sheet') || '', opt('--k') || '3'], { encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1' } }); console.log(py.stdout, py.stderr); await sleep(500); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
