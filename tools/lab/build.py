#!/usr/bin/env python3
"""Лаборатория: три этажа блоками для раздела «Данжи». Третий этаж — floor3.py.

Планы, двери, предметы и ответы загадок — floor1.json и floor2.json (решения проверяли генераторы плана).
Здесь — только вид: стены, полы, потолки, свет и мебель. Пишет в public/structures:
  lab__floor1.bin … lab__floor3.bin — блоки в том же формате, что у остальных построек (StructureExport.java);
  lab.json — мебель (коробки с текстурами блоков), модели, свет, таблички и данные загадок для src/lab.
И добавляет постройку «lab» в index.json. tools/structures/build.py вызывает этот файл после своей выгрузки.

    python tools/lab/build.py
"""
import gzip
import json
import math
import random
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from floor3 import floor3  # noqa: E402

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / 'public' / 'structures'
SOUTH, WEST, NORTH, EAST = 0, 1, 2, 3          # куда смотрит лицо предмета: +z, -x, -z, +x
DIR = [(0, 1), (-1, 0), (0, -1), (1, 0)]


class Floor:
    def __init__(s, data, seed):
        s.d = data; s.W, s.H = data['size']; s.g = data['grid']; s.rnd = random.Random(seed)
        s.b, s.boxes, s.solids, s.models, s.labels, s.lights = {}, [], [], [], [], []
        s.taken = {}                            # клетка -> чем занята
        s.decor, s.last, s.lastf = [], '', 0
        s.room = {}
        for r in data['rooms']:
            x1, z1, x2, z2 = r['r']
            for x in range(x1, x2 + 1):
                for z in range(z1, z2 + 1): s.room[x, z] = r['id']
        s.R = {r['id']: r for r in data['rooms']}

    def at(s, x, z): return s.g[z][x] if 0 <= x < s.W and 0 <= z < s.H else '#'
    def set(s, x, y, z, n): s.b[x, y, z] = n
    def box(s, x0, y0, z0, x1, y1, z1, n): s.boxes.append([round(v, 3) for v in (x0, y0, z0, x1, y1, z1)] + [n])
    def solid(s, x0, y0, z0, x1, y1, z1): s.solids.append([round(v, 3) for v in (x0, y0, z0, x1, y1, z1)])
    def light(s, x, y, z, c, powered=0): s.lights.append([x, y, z, *c, powered])
    def label(s, x, y, z, f, text, **kw): s.labels.append(dict(p=[round(x, 3), round(y, 3), round(z, 3)], f=f, t=text, **kw))
    def model(s, name, x, y, z, f): s.models.append([name, round(x, 3), round(y, 3), round(z, 3), f])

    def mod(s, name, x, z, w, d, f, solid=0, y=1):
        """Модель на площадке w×d клеток, лицом на f."""
        s.model(name, x + w / 2, y, z + d / 2, f)
        if solid: s.solid(x, y, z, x + w, y + solid, z + d)

    def tr(s, x, z, w, d, f):
        """Свои оси предмета (lx вдоль ширины, lz от спинки к лицу) -> мир."""
        return lambda lx, lz: [(x + lx, z + lz), (x + w - lz, z + lx), (x + w - lx, z + d - lz), (x + lz, z + d - lx)][f]

    def put(s, x, z, w, d, f, parts, solid=0, y=1):
        tr = s.tr(x, z, w, d, f)
        for x0, y0, z0, x1, y1, z1, n in parts:
            (a, b), (c, e) = tr(x0, z0), tr(x1, z1)
            s.box(min(a, c), y + y0, min(b, e), max(a, c), y + y1, max(b, e), n)
        if solid: s.solid(x, y, z, x + w, y + solid, z + d)

    def face(s, x, z, w, d):
        """Лицом от стены: спинка там, где вся сторона предмета прижата к стене."""
        sides = {SOUTH: [(i, z - 1) for i in range(x, x + w)], NORTH: [(i, z + d) for i in range(x, x + w)],
                 EAST: [(x - 1, j) for j in range(z, z + d)], WEST: [(x + w, j) for j in range(z, z + d)]}
        ok = [f for f, cs in sides.items() if all(s.at(*c) not in '.+' for c in cs)]
        return max(ok, key=lambda f: (len(sides[f]), -f)) if ok else None

    def write(s, name):
        pal, idx = [], {}
        cells = sorted(s.b.items(), key=lambda c: (c[0][1], c[0][2], c[0][0]))
        for _, n in cells:
            if n not in idx: idx[n] = len(pal); pal.append(n)
        head = json.dumps(dict(palette=pal), separators=(',', ':')).encode()
        n = len(cells)
        raw = b'MST1' + struct.pack('<I', len(head)) + head + b'\0' * (-len(head) % 4) + struct.pack('<I', n)
        for k in range(3): raw += struct.pack(f'<{n}h', *(c[0][k] for c in cells))
        raw += struct.pack(f'<{n}H', *(idx[c[1]] for c in cells))
        (OUT / name).write_bytes(gzip.compress(raw, 9, mtime=0))
        lo = [min(c[0][k] for c in cells) for k in range(3)]; hi = [max(c[0][k] for c in cells) for k in range(3)]
        return n, [hi[k] - lo[k] + 1 for k in range(3)], {p.split('[')[0] for p in pal}


# ================================================================ мебель из коробок (в игре — BlockDisplay или модель BetterModel)
def car(F, x, z, c):
    """Машина из целых блоков, 5x9, мордой на юг: колёса, кузов, стёкла, ковёр вместо крыши."""
    for a in range(5):
        for b in range(9):
            side, wheel = a in (0, 4), b in (1, 2, 6, 7)
            F.set(x + a, 1, z + b, 'black_concrete' if side and wheel else 'gray_concrete' if b in (0, 8) else f'{c}_concrete')
            F.set(x + a, 2, z + b, ('sea_lantern' if b == 8 else 'redstone_block') if side and b in (0, 8) else 'iron_block' if b == 8 else f'{c}_concrete')
            if 1 <= b <= 5:
                if side or b in (1, 5): F.set(x + a, 3, z + b, f'{c}_concrete' if side and b in (1, 3) else 'gray_stained_glass')
                F.set(x + a, 4, z + b, f'{c}_carpet') if side or b in (1, 5) else F.set(x + a, 3, z + b, f'{c}_concrete' if b in (2, 4) else 'black_concrete')
                if not (side or b in (1, 5)): F.set(x + a, 4, z + b, f'{c}_carpet')


def checkpoint(F):
    """КПП из блоков: будка дежурного у северной стены, полосатые барьеры с двумя проходами, лампы над воротами."""
    for x in range(25, 30):
        F.set(x, 1, 38, 'iron_block'); F.set(x, 3, 38, 'smooth_stone'); F.set(x, 4, 38, 'smooth_stone_slab[type=bottom]'); F.set(x, 4, 37, 'smooth_stone_slab[type=bottom]')
        F.set(x, 2, 38, 'iron_block' if x in (25, 29) else 'gray_stained_glass')
    for x in (25, 29):
        for y in (1, 2, 3): F.set(x, y, 37, 'iron_block')
    for z in (39, 41, 43): F.set(30, 1, z, 'yellow_concrete' if z == 41 else 'black_concrete'); F.set(30, 2, z, 'black_concrete' if z == 41 else 'yellow_concrete')
    for z in range(39, 44): F.set(30, 0, z, 'yellow_concrete' if z % 2 else 'black_concrete')
    for x in (23, 31): F.set(x, 5, 40, 'redstone_lamp[lit=true]'); F.light(x, 4, 40, (12, 5, 2))


WALL = {'firstaid', 'firehose'}                 # висят на стене, ходить не мешают
SIZE = dict(whiteboard=(3, 1, 2.3), coffee=(2, 1, 1.6), copier=(2, 1, 1.4), labtable=(3, 1, 1.5), tv=(3, 1, 2.2), pingpong=(5, 3, 1), dumbbells=(2, 1, 1.2), treadmill=(1, 2, .4), pallet=(2, 2, 1), hazmat_sit=(1, 2, 1), cabinet=(1, 1, 1.6), tank=(1, 1, 2),
            hazmat=(1, 1, 1.9), hazmat_hang=(1, 1, 1.9), seat=(1, 1, .5), armchair=(1, 1, .5), vending=(1, 1, 2.1), cooler=(1, 1, 1.8), bin=(1, 1, .8), mop=(1, 1, .8), chess=(1, 1, .8), floorlamp=(1, 1, 2), coat=(1, 1, 2), specimen=(1, 1, 2), crates=(1, 1, 1.3), cartons=(1, 1, 1.3))
PLANTS = ('ficus', 'palm', 'snake')


def decorate(F, rooms, keep):
    """Обстановка вдоль свободных стен: что стоит в комнате, написано в rooms. Проёмы, щиты и предметы плана (keep) не загораживаем."""
    DX = {SOUTH: (0, 1), NORTH: (0, -1), EAST: (1, 0), WEST: (-1, 0)}; left = []
    for rid, names in rooms.items():
        x1, z1, x2, z2 = F.R[rid]['r']; used = []
        for x in range(x1, x2 + 1):            # проёмы без двери: сквозной проход на границе комнаты
            for z in range(z1, z2 + 1):
                for i, j in DIR:
                    q = (x + i, z + j)
                    if not (x1 <= q[0] <= x2 and z1 <= q[1] <= z2) and F.at(*q) in '.W': keep |= {(x + a, z + b) for a in range(-2, 3) for b in range(-2, 3)}
        ok = lambda cs: all(F.at(*c) == '.' and F.room.get(c) == rid and c not in keep and c not in F.taken for c in cs)
        for name in names:
            W, D, h = SIZE.get(name, (1, 1, 1.5)); spots = []
            if name == 'pingpong':             # посреди комнаты, вокруг — проход
                for x in range(x1 + 1, x2 - W + 1):
                    for z in range(z1 + 1, z2 - D + 1):
                        if all((a, b) not in F.taken and F.at(a, b) == '.' for a in range(x - 1, x + W + 1) for b in range(z - 1, z + D + 1)): spots.append((x, z, W, D, SOUTH))
                spots.sort(key=lambda s: abs(s[0] + W / 2 - (x1 + x2) / 2) + abs(s[1] + D / 2 - (z1 + z2) / 2)); spots = spots[:1]
            else:
                for x in range(x1, x2 - W + 2): spots += [(x, z1, W, D, SOUTH), (x, z2 - D + 1, W, D, NORTH)]
                for z in range(z1, z2 - W + 2): spots += [(x1, z, D, W, EAST), (x2 - D + 1, z, D, W, WEST)]
                F.rnd.shuffle(spots); far = lambda s: min([abs(s[0] - a) + abs(s[1] - b) for a, b in used] or [9])
                if name == 'seat' and F.last == 'seat': spots.sort(key=lambda s: far(s) if s[4] == F.lastf else 99)          # кресла ожидания — рядом
                else: spots.sort(key=lambda s: -min(6, far(s)))
            for x, z, w, d, f in spots:
                cs = [(a, b) for a in range(x, x + w) for b in range(z, z + d)]; i, j = DX[f]
                if name != 'pingpong' and (not ok(cs) or any(F.at(a - i * D, b - j * D) not in '#' for a, b in cs if (a - i * D, b - j * D) not in cs and D == 1) or any(F.at(a + i, b + j) != '.' for a, b in cs)): continue
                if name in WALL and any(abs(F.b.get((c[0] - i, 2, c[1] - j)) is None) for c in cs): continue
                used.append((x, z)); F.last, F.lastf = name, f
                for c in cs: F.taken[c] = name
                F.mod(name, x, z, w, d, f, 0 if name in WALL else h); F.decor.append([name, x, z, w, d, h]); break
            else: left.append(f'{rid}:{name}')
    print('   обстановка:', len(F.decor), 'предметов, не поместилось:', ', '.join(left) or 'нет')


# ================================================================ первый этаж
Z1 = {  # низ, второй ряд, верх, пилястра, карниз
    'admin': ('gray_concrete', 'gray_concrete', 'white_concrete', 'quartz_pillar', 'smooth_quartz_stairs'),
    'public': ('polished_andesite', 'light_gray_concrete', 'smooth_quartz', 'quartz_pillar', 'smooth_quartz_stairs'),
    'living': ('polished_andesite', 'polished_andesite', 'white_concrete', 'stone_bricks', 'stone_brick_stairs'),
    'wash': ('quartz_bricks', 'cyan_terracotta', 'smooth_quartz', 'quartz_pillar', 'smooth_quartz_stairs'),
    'entry': ('polished_deepslate', 'polished_deepslate', 'light_gray_concrete', 'deepslate_bricks', 'deepslate_brick_stairs'),
    'tech': ('polished_deepslate', 'deepslate_tiles', 'gray_concrete', 'cut_copper', 'cut_copper_stairs'),
    'lift': ('iron_block', 'iron_block', 'light_gray_concrete', 'iron_block', 'polished_andesite_stairs'),
    'hall': ('gray_concrete', 'polished_andesite', 'white_concrete', 'quartz_pillar', 'smooth_quartz_stairs'),
}
PRIO = ['lift', 'wash', 'tech', 'public', 'entry', 'admin', 'living', 'hall']
# потолок: 5 блоков, в больших залах 6 — лампы видны и достают светом до пола
HEIGHT = dict.fromkeys(('yard', 'garage', 'hall', 'generator', 'workshop', 'reception', 'boiler', 'vent', 'gym', 'canteen'), 6)


def floor1():
    data = json.loads((HERE / 'floor1.json').read_text(encoding='utf-8'))
    F = Floor(data, 4); R = F.R
    hgt = lambda rid: HEIGHT.get(rid, 5)
    door = {}
    for d in data['doors']:
        x1, z1, x2, z2 = d['box']
        for x in range(x1, x2 + 1):
            for z in range(z1, z2 + 1): door[x, z] = d['id']

    def floor(x, z):
        rid = F.room.get((x, z)); zone = R[rid]['zone']; hsh = (x * 73 + z * 151 + x * z * 7) % 11
        if rid == 'yard': return 'gravel' if hsh < 1 else 'andesite' if hsh < 5 else 'smooth_stone'
        if rid == 'garage': return 'yellow_concrete' if x in (2, 10, 18, 26) and z < 15 else 'smooth_stone' if hsh < 8 else 'polished_andesite'
        if rid in ('director', 'library', 'meeting', 'archive', 'secretary'):
            x1, z1, x2, z2 = R[rid]['r']; return 'polished_andesite' if x in (x1, x2) or z in (z1, z2) else 'dark_oak_planks' if rid == 'director' else 'spruce_planks'
        if zone == 'wash': return 'white_concrete' if (x + z) % 2 else 'light_gray_concrete'
        if zone == 'tech': return 'polished_deepslate' if hsh < 7 else 'deepslate_tiles'
        if zone == 'lift': return 'iron_block'
        if zone == 'living': return ['gray_concrete', 'polished_andesite', 'stone', 'polished_andesite', 'light_gray_concrete'][(x // 2 * 5 + z // 2 * 3 + (x // 2) * (z // 2)) % 5]
        if zone in ('hall', 'public'):
            x1, z1, x2, z2 = R[rid]['r']; e = min(x - x1, x2 - x, z - z1, z2 - z)
            return 'gray_concrete' if e == 0 else 'polished_andesite' if (x // 3 + z // 3) % 2 else 'light_gray_concrete'
        return 'polished_andesite' if hsh < 8 else 'stone'

    for z in range(F.H):
        for x in range(F.W):
            c = F.at(x, z)
            near = [F.room[q] for q in ((x + i, z + j) for i in (-1, 0, 1) for j in (-1, 0, 1)) if q in F.room and F.at(*q) == '.']
            if (x, z) in door:
                mech = c in '=M'; top = max([hgt(r) for r in near] or [5]) + 1
                F.set(x, 0, z, ('yellow_concrete' if (x + z) % 2 else 'black_concrete') if mech else 'smooth_stone')
                for y in range(4, top + 1): F.set(x, y, z, 'iron_block' if y == 4 else 'polished_andesite' if mech else 'white_concrete')
            elif c == '.':
                rid = F.room[x, z]
                F.set(x, 0, z, floor(x, z)); F.set(x, hgt(rid) + 1, z, 'deepslate_tiles' if R[rid]['zone'] in ('tech', 'entry') else 'polished_andesite')
            elif not near:
                if c == '#':
                    for y in range(0, 6): F.set(x, y, z, 'stone')
            else:
                zone = min((R[r]['zone'] for r in near), key=PRIO.index); lo, mid, up, pil, _ = Z1[zone]; top = max(hgt(r) for r in near) + 1
                u = z if (x - 1, z) in F.room or (x + 1, z) in F.room else x
                dn = any((x + i, z + j) in door for i in (-1, 0, 1) for j in (-1, 0, 1))
                for y in range(0, top + 1):
                    n = lo if y <= 1 else mid if y == 2 else up
                    if dn and y <= 4: n = 'iron_block' if zone in ('tech', 'lift', 'entry') else 'smooth_stone'
                    elif u % 6 == 0: n = pil
                    elif y == top: n = 'smooth_stone'
                    F.set(x, y, z, n)
    # карнизы, балки и лампы
    for r in R.values():
        x1, z1, x2, z2 = r['r']; h = hgt(r['id']); zone = r['zone']; st = Z1[zone][4]; w, d = x2 - x1 + 1, z2 - z1 + 1
        if zone != 'lift' and h > 4:
            for x in range(x1, x2 + 1): F.set(x, h, z1, f'{st}[facing=north,half=top]'); F.set(x, h, z2, f'{st}[facing=south,half=top]')
            for z in range(z1, z2 + 1): F.set(x1, h, z, f'{st}[facing=west,half=top]'); F.set(x2, h, z, f'{st}[facing=east,half=top]')
        beams = min(w, d) >= 5 and (zone in ('public', 'hall') or r['id'] in ('reception', 'server', 'security', 'canteen'))
        if beams:
            for x in range(x1 + 1, x2):
                for z in range(z1 + 1, z2):
                    if (x if w >= d else z) % 4 == 0: F.set(x, h, z, 'smooth_quartz_slab[type=top]' if zone in ('public', 'hall') else 'smooth_stone_slab[type=top]')
        nx, nz = max(1, round(w / 8)), max(1, round(d / 8))
        for i in range(nx):
            for j in range(nz):
                cx, cz = x1 + int((i + .5) * w / nx), z1 + int((j + .5) * d / nz); a, e = (1 if w >= 5 else 0), (1 if d >= 7 else 0)
                for x in range(cx - a, cx + a + 1):
                    for z in range(cz - e, cz + e + 1):
                        if beams and (x if w >= d else z) % 4 == 0: continue
                        if x1 < x < x2 and z1 < z < z2 or min(w, d) < 4: F.set(x, h + 1, z, 'sea_lantern'); F.set(x, h, z, 'iron_trapdoor[half=top]')
                F.light(cx, h - 1, cz, (15, 14, 12) if zone in ('living', 'admin') else (13, 15, 15), 1)
                F.light(cx, h - 1, cz, (9, 4, 3) if zone in ('tech', 'public') else (10, 9, 8))
    # стеклянный пол в холле: под ним видно завал технического этажа
    for x in range(97, 104):
        for z in range(36, 43):
            edge = x in (97, 103) or z in (36, 42)
            for y in range(-5, 0):
                if edge or y == -5: F.set(x, y, z, 'cobbled_deepslate')
            F.set(x, 0, z, 'smooth_stone' if edge else 'light_gray_stained_glass')
            if not edge and (x * 5 + z * 3) % 7 < 3: F.set(x, -4, z, F.rnd.choice(['cobblestone', 'tuff', 'gravel']))
    F.light(100, -3, 39, (3, 9, 13)); F.box(100.2, -4, 39.2, 100.8, -2.6, 39.8, 'blue_ice')

    # --- предметы плана
    props = data['props']
    for p in props:
        for x in range(p['x'], p['x'] + p['w']):
            for z in range(p['y'], p['y'] + p['h']): F.taken[x, z] = p['k']
    free = lambda x, z: F.at(x, z) == '.' and (x, z) not in F.taken
    for i, p in enumerate(props):
        k, x, z, w, d = p['k'], p['x'], p['y'], p['w'], p['h']; rid = F.room[x, z]; f = F.face(x, z, w, d)
        if f is None: f = {'desk': NORTH, 'sofa': SOUTH if w > d else EAST, 'shelf': EAST if d > w else SOUTH}.get(k, SOUTH if w >= d else EAST)
        if k == 'locker': f = SOUTH if z == 73 else NORTH
        if k == 'bed' and w > d or k == 'safe': f = WEST
        p['f'] = f; W, D = (w, d) if f % 2 == 0 else (d, w); tr = F.tr(x, z, w, d, f)
        def q(parts, solid=0): F.put(x, z, w, d, f, parts, solid)
        def md(name, solid=0): F.mod(name, x, z, w, d, f, solid)
        def on(name, lx, lz, y=1.9, g=None): a, b = tr(lx, lz); F.model(name, a, y, b, f if g is None else g)
        def seat(cx, cz, cf, name):
            if free(cx, cz): F.mod(name, cx, cz, 1, 1, cf); F.taken[cx, cz] = 'chair'
        def mon(lx, y=1.9, lz=.4): a, b = tr(lx, lz); F.model('monitor', a, y, b, f)
        if k == 'car': car(F, x, z, 'red' if x < 10 else 'light_blue')
        elif k == 'plant': md(PLANTS[i % 2], 1.6) if w == 1 else md('planter', 2)
        elif k == 'desk' and rid == 'gym': md('barbell', 1.3)
        elif k == 'desk' and rid == 'kitchen': md('kitchen', .95)
        elif k == 'desk' and rid in ('canteen', 'lounge'):
            md('table_' + rid, .9)
            for cx, cz, cf in ((x, z - 1, SOUTH), (x + w - 1, z - 1, SOUTH), (x, z + d, NORTH), (x + w - 1, z + d, NORTH)): seat(cx, cz, cf, 'chair_' + rid)
            if rid == 'canteen': on('tray', .6, .5, 1.9); (i % 2 and on('tray', 2.3, 1.5, 1.9, (f + 2) % 4)) or on('mug', 2.4, .6)
            else: on('mug', .5, .6); on('papers', 2.4, .8)
        elif k == 'desk':
            name = {'search': 'desk_search', 'meeting': 'desk_meeting', 'archive': 'counter', 'workshop': 'bench_small'}.get(rid, f'desk_{W}x{D}'); md(name, .9)
            if W >= 4 and D >= 4:
                for j in range(d):
                    for cx, cf in ((x - 1, EAST), (x + w, WEST)):
                        if j % 2 == 0: seat(cx, z + j, cf, 'chair_black')
                on('papers', .7, 3.6); on('mug', .6, 2.6); on('papers', 3.2, 1.4); on('mug', 3.4, 2.5)
            else:
                if rid not in ('library', 'garage', 'archive', 'workshop', 'search') and W >= 2: mon(W / 2 - .4)
                for name, lx, lz in dict(guard=[('phone', .4, .4), ('mug', 2.75, .5)] if W > 2 else [], hr=[('phone', .4, .45), ('papers', .5, 1.4)], director=[('lamp', .5, .5), ('papers', 1.1, 1.3), ('phone', 4.5, .5), ('mug', 3.1, .5)], secretary=[('phone', .5, .5), ('papers', 3.5, .7), ('mug', .5, 1.4)],
                                          accounts=[('lamp', .4, .4), ('papers', .5, 1.3)], copy=[('papers', .5, .8), ('mug', 1.9, .5)], library=[('lamp', 2.75, .35)], search=[('papers', 4.4, .6)]).get(rid, [('lamp', 2.7, .3), ('mug', 2.25, .3)] if rid[:3] == 'bed' else []): on(name, lx, lz)
                cx, cz = [(x + w // 2, z + d), (x - 1, z + d // 2), (x + w // 2, z - 1), (x + w, z + d // 2)][f]; seat(cx, cz, f, 'chair_grey' if i % 2 else 'chair_black')
        elif k == 'bed': md('bed_med' if rid == 'medbay' else 'bed_' + ('red', 'blue', 'green', 'grey')[i % 4], .6)
        elif k == 'shelf':
            if rid == 'library':  # стеллаж с двух сторон: каркас, перегородка посередине, книги — модели секциями по блоку
                q([(0, 0, 0, .08, 3.1, D, 'dark_oak_planks'), (W - .08, 0, 0, W, 3.1, D, 'dark_oak_planks'), (.08, 0, .46, W - .08, 3.1, .54, 'spruce_planks')] + [(.08, y, 0, W - .08, y + .08, D, 'dark_oak_planks') for y in (0, .75, 1.5, 2.25, 3.02)], 3.1)
                for side, lz in ((f, .54), ((f + 2) % 4, .46)):
                    for a in range(W): b, c = tr(a + .5, lz); F.model(f'books_{(a * 3 + x + side) % 4 + 1}', b, 1, c, side)
            elif rid == 'workshop':       # две половины: модель Minecraft не длиннее 12 блоков
                for lx in (W * .25, W * .75): b, c = tr(lx, .5); F.model('shelf_workshop', b, 1, c, f)
                F.solid(x, 1, z, x + w, 3.6, z + d)
            else: md({'archive': 'shelf_archive', 'director': 'shelf_books', 'medbay': 'shelf_med', 'armory': 'shelf_tools'}.get(rid, 'shelf_boxes'), 2.6)
        elif k == 'rug': q([(0, 0, 0, W, .05, D, 'gray_wool'), (.5, .05, .5, W - .5, .06, D - .5, 'cyan_wool')])
        elif k == 'terminal': md('console', 1.05); mon(.7, 2.0, .35); mon(W - .7, 2.0, .35)
        elif k == 'sofa': md(f'sofa_{W}', .95)
        elif k == 'engine': md({'vent': 'vent_unit', 'boiler': 'boiler', 'winch': 'winch'}.get(rid, 'washer'), 1.5)
        elif k == 'rack':
            for a in range(W): b, c = tr(a + .5, .5); F.model('server', b, 1, c, f)
            F.solid(x, 1, z, x + w, 3.6, z + d)
        elif k == 'gen': md('generator', 3.1)
        elif k == 'fridge': md('fridge', 2.2)
        elif k == 'locker': md('locker', 2.2)
        elif k == 'toilet': md('shower', .1) if rid == 'shower' else md('toilet', 1)
        elif k == 'mirror':
            for a in range(W): b, c = tr(a + .5, .5); F.model('sink', b, 1, c, f)
            q([(.1, 1.3, 0, W - .1, 2.5, .06, 'light_blue_concrete')]); (a, b), (c, e) = tr(0, 0), tr(W, .6); F.solid(min(a, c), 1, min(b, e), max(a, c), 2, max(b, e))
        elif k == 'bench': md('bench_vise', .9)
        elif k == 'rail': q([(0, 2.3, .45, W, 2.4, .55, 'iron_block'), (.1, 0, .45, .2, 2.3, .55, 'iron_block'), (W - .2, 0, .45, W - .1, 2.3, .55, 'iron_block')])
        elif k == 'board': q([(.5, 1.0, .0, W - .5, 2.6, .12, 'black_concrete')]); b, c = tr(W / 2, .13); F.label(b, 2.8, c, f, 'ЛИФТ ↓  ЭТАЖ 1 — ПРОПУСК 3', h=.5, c='#ffcf4a')
        elif k == 'safe': md('toolchest' if rid == 'workshop' else 'safe', 1.5)
        elif k == 'passes': q([(0, .6, 0, W, 2.0, .08, 'spruce_planks')])
        elif k == 'breakers': q([(0, .2, 0, W, 2.6, .12, 'light_gray_concrete')])
        elif k == 'firepanel': q([(-.3, .3, 0, W + .3, 2.0, .1, 'red_concrete'), (-.2, .4, .1, W + .2, 1.9, .12, 'light_gray_concrete')])
        elif k == 'levers': q([(0, 0, .2, W, .9, .8, 'gray_concrete'), (0, .9, .15, W, 1.0, .85, 'iron_block')], 1)
        elif k == 'slot': q([(.05, 0, 0, .95, 1.0, .9, 'gray_concrete')], 1)
        elif k == 'simon': q([(0, .3, 0, W, 2.5, .12, 'black_concrete')])
        elif k == 'keyboard': b, c = tr(W / 2, 0); F.model('keyrack', b, 1, c, f)
    F.box(22.9, 1, 54.05, 31.9, 1.5, 54.95, 'gray_concrete'); F.box(22.9, 1.5, 54.1, 31.9, 1.56, 54.9, 'black_concrete'); F.solid(22.9, 1, 54, 32, 1.56, 55)  # лента с чемоданами
    for n, (x, top) in enumerate(((115, 1), (118, 2), (121, 3), (124, 3))):  # полки мастерской: допрыгать до пластины на последней
        for y in range(top): F.model('crate_big', x + 1, 1 + y, 3.5, (n + y) % 2 * 2)
        F.solid(x, 1, 3, x + 2, 1 + top, 4)

    checkpoint(F)
    # --- украшения вдоль свободных стен
    keep = {(x + i, z + j) for x, z in door for i in range(-2, 3) for j in range(-2, 3)} | {(x + i, z + j) for x, z in F.taken for i in (-1, 0, 1) for j in (-1, 0, 1)}
    keep |= {(x + i, z + j) for x, z in ((31, 37), (21, 36), (79, 37), (96, 48), (91, 49), (129, 65), (148, 45), (15, 17)) for i in (-1, 0, 1) for j in (-1, 0, 1)}
    keep |= {(x + i, z + j) for x, z in ((103, 72), (1, 66), (2, 66), (91, 33), (109, 33), (97, 11), (39, 59), (153, 5), (85, 20), (85, 36), (85, 44), (115, 36), (115, 44)) for i in (-1, 0, 1) for j in (-1, 0, 1)}
    beds = lambda *a: {f'bed{i + 1}': n for i, n in enumerate(a)}
    decorate(F, dict(garage=['pallet', 'barrel', 'trolley', 'spool', 'crates', 'extinguisher', 'cartons'], yard=['crates', 'bin', 'trolley', 'extinguisher', 'cartons'], guard=['coat', 'firstaid', 'bin'], kpp=['extinguisher'], search=['hazmat_hang', 'bin', 'cartons'],
                     security=['coat', 'cooler', 'vending', 'firstaid', 'armchair'], armory=['hazmat', 'hazmat_hang', 'hazmat_hang', 'crates'], reception=['vending', 'cooler', 'seat', 'seat', 'seat', 'bin', 'specimen', 'firehose', 'palm'],
                     cor_adm=['firehose', 'seat', 'seat', 'seat', 'snake', 'bin', 'extinguisher', 'ficus'], archive=['cabinet', 'cartons', 'floorlamp', 'cabinet'], meeting=['whiteboard', 'coffee', 'palm'], wc1=['bin', 'mop'], wc2=['bin'], secretary=['copier', 'coat', 'ficus', 'cabinet'],
                     director=['armchair', 'floorlamp', 'palm', 'coat', 'specimen'], cor_main=['seat', 'seat', 'seat', 'firehose', 'palm', 'bin', 'extinguisher', 'snake', 'cart'], medbay=['drip', 'drip', 'labtable', 'cart', 'firstaid', 'bin'], hr=['cabinet', 'cabinet', 'snake', 'cooler', 'coat'],
                     cor_s1=['firehose', 'seat', 'seat', 'seat', 'ficus', 'extinguisher', 'bin', 'hazmat_hang'], copy=['copier', 'copier', 'cartons', 'bin'], accounts=['cabinet', 'cabinet', 'snake', 'coat', 'cooler'], duty=['tv', 'coat', 'floorlamp', 'armchair'], closet=['mop', 'cartons', 'trolley', 'extinguisher', 'crates'],
                     hall=['specimen', 'specimen', 'seat', 'seat', 'seat', 'firehose', 'bin', 'palm', 'extinguisher'], cor_s2=['extinguisher', 'barrel', 'hazmat_sit', 'spool', 'firehose'], vent=['barrel', 'spool', 'extinguisher', 'tank'], boiler=['barrel', 'extinguisher', 'trolley', 'tank'],
                     cor_tech=['hazmat_sit', 'barrel', 'spool', 'extinguisher', 'cart', 'hazmat_hang', 'firehose', 'crates'], server=['extinguisher', 'spool', 'cart'], switch=['extinguisher', 'spool', 'hazmat'], workshop=['spool', 'barrel', 'pallet', 'hazmat', 'trolley'], generator=['barrel', 'barrel', 'extinguisher', 'hazmat_hang', 'spool', 'tank'],
                     lounge=['tv', 'coffee', 'vending', 'armchair', 'chess', 'palm', 'floorlamp'], library=['armchair', 'floorlamp', 'armchair', 'chess'], canteen=['vending', 'coffee', 'cooler', 'bin', 'vending', 'ficus', 'palm'], kitchen=['cartons', 'bin', 'firstaid'],
                     cor_s3=['seat', 'seat', 'seat', 'firehose', 'bin', 'ficus', 'extinguisher', 'vending', 'palm', 'cart'], cor_bed=['firehose', 'seat', 'seat', 'seat', 'snake', 'bin', 'extinguisher', 'palm', 'cooler', 'ficus'], lockers=['bin', 'cooler', 'firstaid', 'coat'], shower=['bin'], wc3=['bin', 'mop'], wc4=['bin'], laundry=['cartons', 'mop', 'bin'],
                     gym=['pingpong', 'dumbbells', 'punchbag', 'treadmill', 'treadmill', 'cooler'], **beds(['armchair', 'floorlamp', 'coat', 'snake'], ['tv', 'coat', 'armchair', 'cartons'], ['cabinet', 'floorlamp', 'punchbag', 'coat'], ['ficus', 'armchair', 'coat', 'chess'], ['whiteboard', 'coat', 'cabinet', 'floorlamp'], ['cartons', 'coat', 'palm', 'mop'])), keep)
    # экраны на стенах, светящиеся трубки, крупные надписи
    for m, x, y, z, f in (('screen_map', 1.1, 2.5, 66.5, EAST), ('screen_data', 91, 2.8, 33.1, SOUTH), ('screen_map', 109, 2.5, 33.1, SOUTH), ('screen_data', 97.9, 2.5, 11, WEST), ('screen_data', 39.5, 2.6, 59.9, NORTH), ('screen_map', 153.9, 2.6, 5, WEST)):
        F.model(m, x, y, z, f); F.light(int(x), 3, int(z), (3, 10, 10))
    for x, z, f in ((85.1, 36.5, EAST), (85.1, 44.5, EAST), (115.9, 36.5, WEST), (115.9, 44.5, WEST), (85.1, 20.5, EAST)): F.model('tube', x, 2, z, f); F.light(int(x), 3, int(z), (3, 13, 5))
    F.label(100, 5.35, 33.06, SOUTH, '1A', h=1.1, c='#e9f1f4'); F.label(37.06, 4.8, 33, EAST, 'ЛАБОРАТОРИЯ', h=.8, c='#39414a'); F.label(11.5, 5.3, 59.94, NORTH, 'ОХРАНА', h=.8, c='#f0b429'); F.label(130.5, 5, 45.06, SOUTH, 'СТОЛОВАЯ', h=.7, c='#39414a')
    # таблички над проёмами с обеих сторон
    for d in data['doors']:
        x1, z1, x2, z2 = d['box']; cx, cz = (x1 + x2 + 1) / 2, (z1 + z2 + 1) / 2
        ends = ((cx, z1 - .06, NORTH, (int(cx), z2 + 1)), (cx, z2 + 1.06, SOUTH, (int(cx), z1 - 1))) if d['axis'] == 'y' else ((x1 - .06, cz, WEST, (x2 + 1, int(cz))), (x2 + 1.06, cz, EAST, (x1 - 1, int(cz))))
        for x, z, f, to in ends:
            sign = {79.94: ('Котельная, жилой блок', .3), 85.06: ('Приёмная, архив', .3), 115.94: ('Жилой блок', .4), 121.06: ('Котельная, приёмная', .3)}.get(round(x, 2)) if z == 63.5 else None   # три части южного коридора зовутся одинаково: пишем, куда он ведёт
            if to in F.room: F.label(x, 4.5, z, f, sign[0] if sign else R[F.room[to]]['name'], h=sign[1] if sign else .4, bg='#15191d')
    F.spawn = [9.5, 1, 40.5, EAST]
    return F


# ================================================================ технический этаж
H2 = dict(store=6, pumps=6)           # остальные — 5


def floor2():
    data = json.loads((HERE / 'floor2.json').read_text(encoding='utf-8'))
    g = [list(r) for r in data['grid']]; P = data['puzzle']
    def carve(x1, z1, x2, z2, c='.'):
        for z in range(z1, z2 + 1):
            for x in range(x1, x2 + 1): g[z][x] = c
    # поле «Сапёра» 8x5 перед перегородкой x=16, вход с востока; поле труб вместо двух насосов; пути депо
    carve(17, 8, 27, 12); carve(17, 7, 24, 7, 'R'); carve(17, 13, 24, 13, 'R'); P['field'] = [17, 8]
    carve(72, 29, 93, 47); P['pipes'] = [75, 32]
    carve(125, 55, 159, 70); P['tracks'] = T = dict(x=155, z=56, dx=-4, dz=3)
    # лабиринты стоят по сетке с шагом 4: одиночные камни и огрызки стен в проходах убираем
    LAT = dict(cables=(0, 0), flood=(1, 0)); rooms = {r['id']: r['r'] for r in data['rooms']}; keep = lambda x, z: 15 < x < 29 and 6 < z < 14
    for rid, c in (('collapse', 'R'), ('pipes', 'P'), ('store', 'K'), ('sculk', 'S'), ('ducts', 'D'), ('depot', 'V')):
        x1, z1, x2, z2 = rooms[rid]; cells = [(x, z) for x in range(x1, x2 + 1) for z in range(z1, z2 + 1) if g[z][x] == c]
        ax, az = LAT[rid] = tuple(max(range(4), key=lambda m: sum(p[k] % 4 == m for p in cells)) for k in (0, 1)); n = 0
        for x, z in cells:
            ox, oz = x % 4 == ax, z % 4 == az
            if keep(x, z) or ox and oz: continue
            if ox: run = [(x, z - (z - az) % 4 + i) for i in (1, 2, 3)]
            elif oz: run = [(x - (x - ax) % 4 + i, z) for i in (1, 2, 3)]
            else: run = []
            if not run or any(x1 <= a <= x2 and z1 <= b <= z2 and (a, b) not in cells and g[b][a] == '.' for a, b in run): g[z][x] = '.'; n += 1
        print('  ', rid, 'сетка', LAT[rid], 'убрано одиночных', n)
    data['grid'] = [''.join(r) for r in g]
    F = Floor(data, 9); R = F.R; locks = data['locks']
    hgt = lambda x, z: H2.get(F.room.get((x, z)), 5)
    full = [(49, 34, 53, 38), (55, 49, 57, 53), (88, 75, 91, 79), (105, 55, 109, 59), (17, 7, 24, 7), (17, 13, 24, 13)]
    inside = lambda x, z, r: r[0] <= x <= r[2] and r[1] <= z <= r[3]
    # тропа из шерсти в разломе: кратчайший путь от решётки к лестнице
    prev, q, goal = {(150, 20): None}, [(150, 20)], (172, 2)
    for c in q:
        if c == goal: break
        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (c[0] + i, c[1] + j)
            if n not in prev and F.at(*n) == '.' and 120 < n[0] < 180 and n[1] <= 20: prev[n] = c; q.append(n)
    wool, c = [], goal
    while c: wool.append(c); c = prev[c]
    P['wool'] = wool; sensors, trail = [], set(wool)
    # --- оболочка: цоколь, кладка, рёбра каждые 6 блоков (по ним же балки тоннелей) и цветная полоса зоны
    STRIPE = dict(collapse='gray_terracotta', cables='red_terracotta', flood='cyan_terracotta', pipes='orange_terracotta', pumps='orange_terracotta', store='yellow_terracotta', ducts='light_gray_concrete', depot='light_blue_terracotta', safe='white_concrete')
    moss = lambda x, z: 2 + round(1.2 * math.sin(x / 5) + 1.1 * math.sin(z / 4 + x / 9))      # докуда поднялся скалк: плавная линия, а не крапинки
    def shell(x, z, near, h):
        ids = {F.room[q] for q in near if q in F.room}; u = z if (x - 1, z) in near or (x + 1, z) in near else x; st = next((STRIPE[i] for i in STRIPE if i in ids), None)
        for y in range(1, h + 2):
            n = 'polished_deepslate' if y in (1, h + 1) or u % 6 == 1 else st if y == 3 and st else 'deepslate_bricks'
            if 'sculk' in ids and y <= moss(x, z): n = 'sculk'
            F.set(x, y, z, n)
    # --- стены зон: предметы, а не стены. node — стойка на пересечении сетки, u — место вдоль предмета
    def rack(x, z, h, node):                # склад: стеллаж
        for y in range(1, 5): F.set(x, y, z, 'stripped_spruce_log' if node else 'barrel' if y % 2 else 'spruce_planks')
    def pipes(x, z, h, node):               # трубный зал: стояк и три трубы, между ними просвет
        for y in range(1, h + 1):
            if node: F.set(x, y, z, 'polished_deepslate' if y == 3 else 'copper_block')
            elif y in (1, 2, 4): F.set(x, y, z, 'cut_copper' if y == 2 else 'oxidized_cut_copper')
    def cabinet(x, z, h, node):             # кабельная: ряд шкафов с лотком поверху
        for y in range(1, h + 1): F.set(x, y, z, 'polished_deepslate' if y == 1 else 'iron_block' if y == 4 else 'light_gray_concrete' if y == 5 else 'gray_concrete')
    def timber(x, z, h, node):              # обрушение: крепь держит породу
        for y in range(1, h + 1): F.set(x, y, z, 'stripped_spruce_log' if node else 'spruce_planks' if y in (2, 4) else 'cobbled_deepslate')
    def duct(x, z, h, node):                # вентиляция: короб со стыками и решётками
        for y in range(1, h + 1): F.set(x, y, z, 'light_gray_concrete' if y == h else 'iron_block' if node else 'gray_concrete' if y == 1 else 'light_gray_concrete')
        if not node and (x + z) % 4 == 2: F.set(x, 3, z, 'gray_concrete')
    def wagon(x, z, h, node):               # депо: состав, сцепка на стыках
        for y, n in enumerate(('black_concrete', 'iron_block', 'iron_block', 'raw_iron_block') if not node else ('polished_deepslate', 'iron_block', 'iron_block'), 1): F.set(x, y, z, n)
    def growth(x, z, h, node):              # разлом: старая кладка, снизу зарастает скалком
        for y in range(1, h + 1): F.set(x, y, z, 'sculk' if y <= moss(x, z) else 'polished_deepslate' if node else 'deepslate_bricks')
    ZONE = dict(store=rack, pipes=pipes, cables=cabinet, collapse=timber, ducts=duct, depot=wagon, sculk=growth, flood=pipes)
    # предметы в тоннелях и машины насосной: связный кусок плана — один предмет
    blob, done = {}, set()
    for z in range(F.H):
        for x in range(F.W):
            rid = F.room.get((x, z))
            if (x, z) in done or not rid or F.at(x, z) not in 'KPRVM' or rid in ZONE and not any(inside(x, z, b) for b in full): continue
            c, part, todo = F.at(x, z), [], [(x, z)]; done.add((x, z))
            for a, b in todo:
                part.append((a, b))
                for q in ((a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)):
                    if q in F.room and F.at(*q) == c and q not in done and (F.room[q] not in ZONE) == (rid not in ZONE): done.add(q); todo.append(q)
            xs, zs = [p[0] for p in part], [p[1] for p in part]
            for q in part: blob[q] = (c, min(xs), min(zs), max(xs), max(zs), set(part))
    def thing(x, z, h):
        c, x1, z1, x2, z2, part = blob[x, z]; e = min(x - x1, x2 - x, z - z1, z2 - z); big = min(x2 - x1, z2 - z1) >= 2; long = x2 - x1 >= z2 - z1; u, n = (x - x1, x2 - x1) if long else (z - z1, z2 - z1)
        if c == 'M':                        # насос 5x5: плита, корпус, медный колпак, труба в потолок
            mid = x * 2 == x1 + x2 and z * 2 == z1 + z2; col = ['polished_deepslate', 'gray_concrete' if e else 'iron_block' if x in (x1, x2) and z in (z1, z2) else 'cut_copper'] + (['cut_copper'] if e else []) + (['copper_block'] + ['cut_copper'] * (h - 4) if mid else [])
        elif c == 'P': col = ['polished_deepslate'] + ['iron_block' if u in (0, n) else 'cut_copper'] * 2 + (['cut_copper'] * (h - 3) if 2 * u in (n, n - 1) and e * 2 >= min(x2 - x1, z2 - z1) - 1 else [])
        elif c == 'K': col = ['barrel', 'spruce_planks'] + (['barrel'] if u < n or n < 2 else [])
        elif c == 'V': col = ['black_concrete' if u in (0, n) else 'polished_deepslate', 'iron_block', 'coal_block' if e or not big else 'iron_block']
        elif any(inside(x, z, b) for b in full): col = ['cobbled_deepslate'] * 2 + ['cobblestone'] * (h - 2)
        else:                               # осыпь: к середине выше
            k = 0
            while k < 2 and all((x + i, z + j) in part for i in range(-k - 1, k + 2) for j in range(-k - 1, k + 2) if abs(i) + abs(j) <= k + 1): k += 1
            col = ['cobbled_deepslate', 'cobblestone', 'cobblestone', 'cobbled_deepslate'][:2 + k]
        for y, m in enumerate(col, 1): F.set(x, y, z, m)
    def ground(x, z, rid):
        r = R[rid]['r']; edge = min(x - r[0], r[2] - x, z - r[1], r[3] - z)
        if rid == 'safe': return 'spruce_planks'
        if rid in ('lift1', 'lift2'): return 'iron_block'
        if rid == 'sculk': return 'gray_wool' if (x, z) in trail else 'sculk'
        if rid == 'store': return 'smooth_stone' if edge else 'polished_andesite'
        if rid == 'ducts': return 'iron_block' if x % 4 == 0 and z % 4 == 0 else 'light_gray_concrete'
        if rid == 'collapse': return 'cobbled_deepslate'
        if rid == 'depot': return 'gravel' if z < 66 and x < 161 else 'polished_deepslate'
        if rid == 'flood': return 'mud_bricks' if any(F.at(x + i, z) == 'W' for i in (-1, 1)) else 'deepslate_tiles'
        if rid in ('pumps', 'pipes'): return 'polished_deepslate' if edge == 0 or rid == 'pipes' and (x % 4 == 2 or z % 4 == 0) else 'deepslate_tiles'
        if rid[0] in 'ht' and len(rid) == 2: return 'polished_deepslate' if edge == 0 or (x if rid[0] == 'h' else z) % 6 == 1 else 'deepslate_tiles'
        return 'deepslate_tiles'
    for z in range(F.H):
        for x in range(F.W):
            c = F.at(x, z); rid = F.room.get((x, z)); near = [q for q in ((x + i, z + j) for i in (-1, 0, 1) for j in (-1, 0, 1)) if F.at(*q) in '.W']
            if not near and (x, z) not in blob: continue
            h = hgt(x, z) if rid else max(hgt(*q) for q in near); wet = c == 'W' or any(inside(x, z, b) for n in ('red', 'blue') for b in locks[n]['boxes'])
            if wet: F.set(x, 0, z, 'water'); F.set(x, -1, z, 'mud')
            else: F.set(x, 0, z, ground(x, z, rid) if rid and c != '#' else 'polished_deepslate')
            if c in '.W': pass
            elif (x, z) in blob: thing(x, z, h)
            elif rid in ZONE and c not in '#~%': ZONE[rid](x, z, h, x % 4 == LAT[rid][0] and z % 4 == LAT[rid][1])
            else: shell(x, z, near, h); continue
            F.set(x, h + 1, z, {'sculk': 'sculk', 'ducts': 'light_gray_concrete', 'safe': 'smooth_stone', 'lift1': 'smooth_stone', 'link': 'smooth_stone', 'collapse': 'cobbled_deepslate'}.get(rid, 'polished_deepslate' if rid and rid[0] in 'ht' else 'deepslate_tiles'))
            if rid == 'collapse' and c == '.' and (x % 4 == 0 or z % 4 == 0) and not inside(x, z, (17, 8, 27, 12)): F.set(x, h, z, 'stripped_spruce_log')      # верхняк крепи
    # датчики разлома: на перекрёстках в стороне от тропы
    for x, z in ((126, 6), (138, 6), (142, 14), (162, 14), (170, 10)):
        if F.at(x, z) == '.' and (x, z) not in trail: F.set(x, 1, z, 'sculk_sensor'); sensors.append([x, z])
    P['sensors'] = sensors
    for f in P['fans']:                     # вентилятор в проёме 3x2, над ним глухая стенка
        for z in range(f['y'] - 1, f['y'] + 2):
            for y in (3, 4, 5): F.set(f['x'], y, z, 'iron_block' if y == 3 else 'light_gray_concrete')
    # над каналами низко идут трубы: перепрыгнуть воду нельзя
    for x0 in (11, 23, 35):
        for x in range(x0 - 1, x0 + 4):
            for z in range(55, 74):
                if F.at(x, z) in '.W': F.set(x, 3, z, 'iron_block' if z % 6 == 1 else 'oxidized_cut_copper')
    # тоннели: рёбра под потолком и труба вдоль стены
    for r in data['rooms']:
        x1, z1, x2, z2 = r['r']
        if r['id'] in ('h1', 'h2', 'h3', 't1', 't2', 't3'):
            hor = x2 - x1 > z2 - z1
            for x in range(x1, x2 + 1):
                for z in range(z1, z2 + 1):
                    u, v = (x, z - z1) if hor else (z, x - x1)
                    if F.room.get((x, z)) != r['id'] or (x, 5, z) in F.b or hor and (49 <= x <= 53 or 115 <= x <= 119 or x >= 181) or not hor and (21 <= z <= 27 or 49 <= z <= 53 or z >= 75): continue
                    if u % 6 == 1: F.set(x, 5, z, 'polished_deepslate')
                    elif v == 0: F.set(x, 5, z, 'cut_copper')
    # пути депо
    cart = P['cart']; tx = lambda c: T['x'] + T['dx'] * c; gz = T['z'] + T['dz'] * cart['goal']; left = tx(cart['cols']) - 1
    for l in range(cart['lanes']):
        z = T['z'] + T['dz'] * l
        for x in range(left, T['x'] + 3): F.set(x, 0, z, 'gravel'); F.set(x, 1, z, 'rail[shape=east_west]')
    for c, l in cart['block']:
        x, z = tx(c + 1) + 1, T['z'] + T['dz'] * l
        F.box(x, 1, z - .6, x + .5, 2.1, z + 1.6, 'iron_block'); F.box(x - .03, 1.5, z - .5, x + .53, 1.8, z + 1.5, 'red_concrete'); F.solid(x, 1, z - .6, x + .5, 2.1, z + 1.6)
    for z in range(52, gz): F.set(130, 1, z, 'rail')
    for x in range(113, 131): F.set(x, 1, 51, 'rail[shape=east_west]')
    P['exit'] = [[130, gz], [130, 51], [113, 51]]
    # лестница вниз
    for x in range(173, 180):
        for z in range(1, 8):
            if x in (173, 179) or z in (1, 7):
                for y in range(-7, 0): F.set(x, y, z, 'deepslate_bricks')
                F.set(x, 0, z, 'polished_deepslate')
            else:
                F.b.pop((x, 0, z), None); i = x - 174; F.set(x, -i - 1, z, 'polished_deepslate'); F.set(x, -i, z, 'polished_deepslate_stairs[facing=west]')
    # свет: красный на развилках, белый включится вместе с током
    for p in data['props']:
        x, z = p['x'], p['y']; rid = F.room.get((x, z))
        if p['k'] == 'sign': h = hgt(x, z); F.set(x, h + 1, z, 'redstone_lamp[lit=true]'); F.light(x, h - 1, z, (15, 2, 1))
        elif p['k'] in ('term', 'switch', 'lever') and rid != 'safe': F.light(x, 2, z, (8, 9, 9))
    for r in data['rooms']:
        x1, z1, x2, z2 = r['r']; rid = r['id']; pw = 0
        if rid == 'safe': pts, c = [(92, 65), (100, 65), (108, 65), (92, 71), (100, 70), (108, 71)], (15, 12, 8)
        elif rid in ('lift1', 'link'): pts, c = [((x1 + x2) // 2, (z1 + z2) // 2)], (13, 11, 8)
        elif rid == 'lift2': continue
        elif rid == 'sculk': pts, c = [(x, z) for x in range(x1 + 5, x2, 11) for z in range(z1 + 3, z2, 7)], (1, 8, 9)
        elif rid == 'store': pts, c = [(58, 59), (66, 59), (58, 69), (66, 69), (80, 64)], (13, 11, 8)
        elif rid == 'flood': pts, c = [(x, z) for x in (5, 18, 30, 43) for z in (59, 69)], (3, 9, 12)
        elif rid == 'collapse': pts, c = [(20, 10), (26, 10), (5, 10), (34, 6), (40, 14)], (13, 10, 6)
        elif rid == 'stairs': pts, c = [(176, 4)], (10, 5, 14)
        else:
            sx, sz = (6, 12) if rid[0] == 'h' else (12, 6) if rid[0] == 't' else (8, 8); ox, oz = LAT.get(rid, (x1 + 1, z1 + 1)) if rid not in ('cables', 'flood') else (x1 + 1, z1 + 1)
            if rid in LAT and rid != 'cables': x1 += (ox + 2 - x1) % 4 - 3; z1 += (oz + 2 - z1) % 4 - 3
            pts, c, pw = [(x, z) for x in range(x1 + 3, x2, sx) for z in range(z1 + min(3, (z2 - z1) // 2), z2 + 1, sz)], (14, 15, 15), 1
        for x, z in pts:
            while F.at(x, z) not in '.W' and x < x2: x += 1
            if F.at(x, z) not in '.W': continue
            h = hgt(x, z); F.set(x, h + 1, z, 'sculk_catalyst' if rid == 'sculk' else 'sea_lantern'); F.light(x, h, z, c, pw)
            if pw: F.light(x, h, z, (4, 4, 5))
    # мебель диспетчерской
    F.mod('desk_5x1', 98, 66, 5, 1, NORTH, .9); F.model('monitor', 101.5, 1.9, 66.6, NORTH); F.model('monitor', 99.4, 1.9, 66.6, NORTH)
    F.mod('bed_blue', 110, 70, 3, 2, WEST, .6); F.mod('sofa_green', 105, 61, 5, 1, SOUTH, .95)
    F.put(96, 73, 9, 1, NORTH, [(-.1, .5, 0, 9.1, 3.3, .1, 'spruce_planks'), (.1, .7, .1, 8.9, 3.1, .12, 'light_gray_wool')])
    F.mod('barrel', 88, 62, 1, 1, EAST, 1.2); F.mod('ficus', 112, 64, 1, 1, WEST, 1.6)
    F.model('cabinet', 113.5, 1, 62.5, WEST); F.solid(113, 1, 62, 114, 2.6, 63); F.model('hazmat', 113.5, 1, 67.5, WEST); F.solid(113, 1, 67, 114, 2.9, 68); F.model('screen_map', 91, 2.4, 73.9, NORTH)
    F.put(86, 76, 1, 2, EAST, [(0, .35, .05, 2, .95, .95, 'iron_block'), (.2, 0, .1, .5, .35, .9, 'black_concrete'), (1.5, 0, .1, 1.8, .35, .9, 'black_concrete'), (.2, .95, .2, 1.7, 1.2, .8, 'gravel')], 1)
    for p in data['props']:
        for x in range(p['x'], p['x'] + p.get('w', 1)):
            for z in range(p['y'], p['y'] + p.get('h', 1)): F.taken[x, z] = p['k']
    for x1, z1, x2, z2 in ((98, 66, 102, 66), (110, 70, 112, 71), (105, 61, 109, 61), (96, 73, 104, 75), (88, 62, 88, 62), (112, 64, 113, 64), (113, 62, 113, 62), (113, 67, 113, 67), (86, 76, 87, 77), (89, 73, 93, 75)):
        for x in range(x1, x2 + 1):
            for z in range(z1, z2 + 1): F.taken[x, z] = 'мебель'
    keep = {(x + i, z + j) for x, z in F.taken for i in (-1, 0, 1) for j in (-1, 0, 1)} | {(x + i, z + j) for x, z in ((83, 77), (25, 47), (25, 11), (126, 67), (152, 21)) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)}
    decorate(F, dict(safe=['coffee', 'whiteboard', 'cooler', 'coat', 'firstaid', 'hazmat_hang', 'bin', 'armchair'], h1=['hazmat_sit', 'barrel', 'spool', 'extinguisher'], h2=['barrel', 'hazmat_sit', 'crates', 'firehose'], h3=['spool', 'barrel', 'trolley', 'extinguisher'],
                     t1=['crates', 'hazmat_sit', 'barrel'], t2=['spool', 'extinguisher', 'cartons'], t3=['barrel', 'hazmat_hang', 'crates']), keep)
    for n, x, z, f in (('СКЛАД', 72.5, 53.94, NORTH), ('ЗАТОПЛЕННЫЙ КОЛЛЕКТОР', 49.06, 64.5, EAST), ('КАБЕЛЬНАЯ', 26.5, 49.06, SOUTH), ('ОБРУШЕНИЕ', 34.5, 21.06, SOUTH), ('НАСОСНАЯ', 84.5, 27.94, NORTH), ('ТРУБНЫЙ ЗАЛ', 72.5, 21.06, SOUTH), ('ДЕПО', 130.5, 53.94, NORTH), ('ДЕПО', 119.94, 64.5, WEST),
                       ('ВЕНТИЛЯЦИЯ', 181.06, 38.5, EAST), ('РАЗЛОМ: НЕ ШУМЕТЬ', 150.5, 21.06, SOUTH), ('ДИСПЕТЧЕРСКАЯ', 100.5, 59.94, NORTH)):
        F.label(x, 4.35, z, f, n, h=.45, c='#f0b429', bg='#15191d')
    F.spawn = [93.5, 1, 57.5, NORTH]
    return F


def main():
    out, variants, blocks = {}, [], set()
    for k, F, t, note in ((1, floor1(), 'Первый этаж', 'КПП, администрация, холл с лифтами, техкрыло и жилой блок: 55 помещений.'),
                          (2, floor2(), 'Технический этаж', 'Лабиринт из завалов, труб, ящиков и кабелей под первым этажом: 9 зон.'),
                          (3, floor3(sys.modules[__name__]), 'Третий этаж', 'Лаборатория: опыты, камеры с подопытными, провал, зал образца 07 и хранилище с ключом. Идётся по прямой.')):
        n, size, names = F.write(f'lab__floor{k}.bin'); blocks |= names | {b[6] for b in F.boxes}
        variants.append(dict(id=f'floor{k}', title=t, note=note, file=f'lab__floor{k}.bin', size=size, count=n))
        out[f'floor{k}'] = dict(F.d, boxes=F.boxes, solids=F.solids, models=F.models, labels=F.labels, lights=F.lights, decor=F.decor, spawn=F.spawn)
        print(t, size, n, 'блоков,', len(F.boxes), 'коробок,', len(F.models), 'моделей,', len(F.lights), 'ламп')
    # блоки, которыми рисуются подвижные части (src/lab)
    blocks |= {'iron_block', 'red_concrete', 'lime_concrete', 'orange_concrete', 'purple_concrete', 'blue_concrete', 'yellow_concrete', 'green_concrete', 'white_concrete', 'mangrove_planks', 'warped_planks', 'oxidized_copper', 'copper_block',
               'redstone_block', 'emerald_block', 'birch_planks', 'glowstone', 'cobblestone', 'tuff', 'stripped_oak_log', 'black_concrete', 'light_blue_concrete', 'iron_bars', 'cut_copper', 'stripped_dark_oak_log', 'oxidized_cut_copper', 'raw_iron_block'}
    (OUT / 'lab.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    idx = json.loads((OUT / 'index.json').read_text(encoding='utf-8'))
    idx['structures'] = [s for s in idx['structures'] if s['id'] != 'lab'] + [dict(id='lab', title='Лаборатория', source='tools/lab/build.py', where='Проект: в плагине ещё не генерируется.', note='Квестовый данж из трёх этажей: первый, технический и лаборатория под ними.', variants=variants)]
    idx['blocks'] = sorted(set(idx['blocks']) | blocks)
    j = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    (OUT / 'index.json').write_text('{\n"generated":%s,\n"structures":[\n%s\n],\n"blocks":%s\n}\n' % (j(idx['generated']), ',\n'.join(map(j, idx['structures'])), j(idx['blocks'])), encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
