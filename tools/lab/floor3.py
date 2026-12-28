"""Третий этаж лаборатории: занимает всю площадь здания, комнаты стоят стена к стене; есть боковые комнаты, но путь к выходу один. План задан здесь же, вид собирает класс Floor из build.py.

Путь: лестница → шлюз → приёмная → операционная → слуховая → камеры → пост → провал → лаборатория роста →
крыло добровольцев (общая спальня → зимний сад → кинозал → процедурная → водолечебница → служебный коридор → приёмная родственников) → архив → лифтовый холл,
оттуда за двумя пропусками (холодильная и кабинет директора) → галерея → предзал → зал образца 07 → хранилище; обратно тем же путём к лифту 2. Лестница и лифт стоят там же, где на этажах выше.
"""
import math

W, H = 187, 81
ROOMS = [  # id, название, зона, прямоугольник, высота
    ('stairs', 'Лестница', 'entry', (173, 1, 179, 7), 5), ('lock', 'Шлюз', 'entry', (163, 1, 171, 7), 5), ('ward', 'Приёмная добровольцев', 'public', (147, 1, 159, 11), 5),
    ('oper', 'Операционная', 'wash', (133, 1, 145, 11), 5), ('sound', 'Слуховая', 'admin', (115, 1, 131, 13), 6), ('cells', 'Блок содержания', 'hall', (81, 7, 111, 11), 5),
    ('cell1', 'Камера 1', 'living', (102, 1, 110, 5), 5), ('cell2', 'Камера 2', 'living', (102, 13, 110, 17), 5), ('cell3', 'Камера 3', 'living', (92, 1, 100, 5), 5),
    ('cell4', 'Камера 4', 'living', (92, 13, 100, 17), 5), ('cell5', 'Камера 5', 'living', (82, 1, 90, 5), 5), ('cell6', 'Камера 6', 'living', (82, 13, 90, 17), 5),
    ('watch', 'Пост наблюдения', 'admin', (63, 1, 77, 15), 5), ('pit', 'Провал', 'S', (63, 17, 77, 57), 8), ('growth', 'Лаборатория роста', 'wash', (63, 59, 77, 69), 6),
    ('archive', 'Архив опытов', 'admin', (79, 59, 93, 69), 5), ('lobby', 'Лифтовый холл', 'hall', (95, 61, 111, 67), 5), ('lift2', 'Лифт 2', 'lift', (105, 55, 109, 59), 4),
    ('hall', 'Зал образца 07', 'tech', (115, 21, 145, 51), 10), ('vault', 'Хранилище', 'lift', (149, 30, 161, 42), 5), ('breach', 'Старый коллектор', 'S', (117, 15, 133, 19), 4),
    ('gallery', 'Галерея', 'hall', (97, 31, 103, 59), 5), ('ante', 'Предзал', 'tech', (105, 31, 111, 41), 5), ('morgue', 'Холодильная', 'wash', (79, 33, 95, 43), 5), ('dress', 'Санпропускник', 'wash', (79, 45, 95, 57), 5),
    ('south', 'Коридор персонала', 'admin', (113, 61, 185, 67), 5), ('rest', 'Комната дежурных', 'public', (113, 53, 127, 59), 5), ('view', 'Смотровая', 'admin', (129, 53, 145, 59), 5),
    ('office', 'Кабинет директора', 'admin', (113, 69, 127, 79), 5), ('meet', 'Зал совета', 'public', (129, 69, 145, 79), 5),
    # крыло добровольцев
    ('dorm', 'Общая спальня', 'public', (31, 59, 61, 69), 5), ('garden', 'Зимний сад', 'public', (21, 29, 61, 57), 8), ('film', 'Кинозал', 'admin', (1, 29, 19, 57), 6), ('clinic', 'Процедурная', 'wash', (1, 59, 29, 67), 5), ('baths', 'Водолечебница', 'wash', (1, 69, 29, 79), 5),
    ('passage', 'Служебный коридор', 'hall', (31, 71, 61, 79), 5), ('visit', 'Приёмная родственников', 'admin', (63, 71, 93, 79), 5), ('ncor', 'Коридор добровольцев', 'public', (1, 21, 61, 27), 5),
    ('eat', 'Столовая добровольцев', 'public', (1, 1, 15, 19), 5), ('sport', 'Спортзал', 'living', (17, 1, 31, 19), 5), ('klass', 'Класс', 'public', (33, 1, 47, 19), 5), ('wash', 'Прачечная', 'wash', (49, 1, 61, 19), 5),
    # середина
    ('viv', 'Виварий', 'hall', (97, 19, 113, 29), 5), ('freeze', 'Морозильник', 'wash', (79, 19, 95, 31), 5), ('post', 'Охрана зала', 'tech', (105, 43, 113, 53), 5), ('motor', 'Машинное отделение', 'tech', (95, 69, 111, 79), 5), ('prep', 'Предоперационная', 'wash', (135, 13, 145, 19), 5),
    # восток
    ('wait', 'Зал ожидания', 'public', (147, 13, 185, 19), 5), ('svc', 'Техкоридор', 'tech', (163, 9, 185, 11), 5), ('store', 'Кладовая', 'entry', (181, 1, 185, 7), 5), ('exam1', 'Осмотр 1', 'wash', (147, 21, 159, 27), 5), ('exam2', 'Осмотр 2', 'wash', (161, 21, 173, 27), 5), ('exam3', 'Осмотр 3', 'wash', (175, 21, 185, 27), 5),
    ('power', 'Аппаратная', 'tech', (163, 29, 185, 43), 5), ('mess', 'Столовая персонала', 'public', (147, 45, 165, 59), 5), ('bunk', 'Спальня персонала', 'living', (167, 45, 185, 59), 5), ('wc', 'Санузел', 'wash', (147, 69, 157, 79), 5), ('chem', 'Склад реактивов', 'tech', (159, 69, 171, 79), 5), ('comp', 'Серверная', 'tech', (173, 69, 185, 79), 5),
]
DOORS = [  # id, коробка, ось прохода, механическая
    ('stairs|lock', (172, 3, 172, 5), 'x', 0), ('lock|ward', (160, 3, 162, 5), 'x', 1), ('ward|oper', (146, 5, 146, 7), 'x', 0), ('oper|sound', (132, 5, 132, 7), 'x', 0), ('sound|cells', (112, 8, 114, 10), 'x', 0),
    ('cells|watch', (78, 8, 80, 10), 'x', 1), ('watch|pit', (69, 16, 71, 16), 'y', 0), ('pit|growth', (69, 58, 71, 58), 'y', 0), ('archive|lobby', (94, 63, 94, 65), 'x', 0),
    ('ante|hall', (112, 34, 114, 38), 'x', 1), ('hall|vault', (146, 35, 148, 37), 'x', 1), ('lobby|lift2', (106, 60, 108, 60), 'y', 1),
    ('lobby|gallery', (99, 60, 101, 60), 'y', 0), ('gallery|ante', (104, 35, 104, 37), 'x', 0), ('gallery|morgue', (96, 37, 96, 39), 'x', 0), ('gallery|dress', (96, 50, 96, 52), 'x', 0), ('lobby|south', (112, 63, 112, 65), 'x', 0),
    ('south|rest', (119, 60, 121, 60), 'y', 0), ('south|view', (135, 60, 137, 60), 'y', 0), ('growth|dorm', (62, 63, 62, 65), 'x', 0), ('dorm|garden', (45, 58, 47, 58), 'y', 0), ('garden|film', (20, 42, 20, 44), 'x', 0), ('film|clinic', (9, 58, 11, 58), 'y', 0), ('clinic|baths', (19, 68, 21, 68), 'y', 0), ('baths|passage', (30, 74, 30, 76), 'x', 0), ('passage|visit', (62, 74, 62, 76), 'x', 0), ('visit|archive', (82, 70, 84, 70), 'y', 0),
    ('garden|ncor', (40, 28, 42, 28), 'y', 0), ('ncor|eat', (7, 20, 9, 20), 'y', 0), ('ncor|sport', (23, 20, 25, 20), 'y', 0), ('ncor|klass', (39, 20, 41, 20), 'y', 0), ('ncor|wash', (54, 20, 56, 20), 'y', 0),
    ('gallery|viv', (99, 30, 101, 30), 'y', 0), ('morgue|freeze', (91, 32, 93, 32), 'y', 0), ('gallery|post', (104, 47, 104, 49), 'x', 0), ('lobby|motor', (102, 68, 104, 68), 'y', 0), ('oper|prep', (142, 12, 144, 12), 'y', 0),
    ('ward|wait', (156, 12, 158, 12), 'y', 0), ('wait|svc', (173, 12, 175, 12), 'y', 0), ('svc|store', (182, 8, 184, 8), 'y', 0), ('wait|exam1', (152, 20, 154, 20), 'y', 0), ('wait|exam2', (166, 20, 168, 20), 'y', 0), ('wait|exam3', (179, 20, 181, 20), 'y', 0),
    ('south|mess', (155, 60, 157, 60), 'y', 0), ('south|bunk', (175, 60, 177, 60), 'y', 0), ('bunk|power', (175, 44, 177, 44), 'y', 0), ('south|wc', (151, 68, 153, 68), 'y', 0), ('south|chem', (164, 68, 166, 68), 'y', 0), ('south|comp', (178, 68, 180, 68), 'y', 0),
    ('south|office', (119, 68, 121, 68), 'y', 0), ('south|meet', (135, 68, 137, 68), 'y', 0),
]
# провал: столбы скалка, у каждого своя нота 1..3; [x, z, нота, высота верха]. Проверку единственного решения делает play.mjs
COLS = (64, 67, 70, 73)
PILLARS = [[COLS[c], z, n, top] for z, top, row in ((22, 1, (1, 2, 3, 1)), (26, 1, (3, 2, 1, 3)), (35, 1, (2, 3, 2, 0)), (39, 1, (3, 3, 1, 1)), (47, 2, (0, 1, 2, 1)), (51, 2, (3, 3, 0, 0))) for c, n in enumerate(row) if n]
TANK = (130, 36)                                # клетка в центре колбы
STYLE = {  # низ, второй ряд, верх, пилястра, карниз
    'entry': ('polished_deepslate', 'polished_deepslate', 'light_gray_concrete', 'deepslate_bricks', 'deepslate_brick_stairs'), 'public': ('gray_concrete', 'polished_andesite', 'white_concrete', 'quartz_pillar', 'smooth_quartz_stairs'),
    'wash': ('quartz_bricks', 'cyan_terracotta', 'smooth_quartz', 'quartz_pillar', 'smooth_quartz_stairs'), 'admin': ('polished_deepslate', 'gray_concrete', 'white_concrete', 'quartz_pillar', 'smooth_quartz_stairs'),
    'hall': ('polished_deepslate', 'gray_concrete', 'light_gray_concrete', 'iron_block', 'polished_andesite_stairs'), 'living': ('polished_andesite', 'white_concrete', 'white_concrete', 'light_gray_concrete', 'polished_andesite_stairs'),
    'tech': ('polished_deepslate', 'gray_concrete', 'light_gray_concrete', 'iron_block', 'polished_andesite_stairs'), 'lift': ('iron_block', 'iron_block', 'light_gray_concrete', 'iron_block', 'polished_andesite_stairs'),
    'S': ('deepslate_bricks', 'deepslate_bricks', 'deepslate_bricks', 'polished_deepslate', 'deepslate_brick_stairs'),
}
PRIO = ['lift', 'S', 'tech', 'wash', 'entry', 'admin', 'hall', 'public', 'living']
SCULK = dict(cells=0, watch=1, pit=4, growth=2, breach=5, sound=0)     # докуда по стене поднялся скалк


def floor3(B):
    SOUTH, WEST, NORTH, EAST = B.SOUTH, B.WEST, B.NORTH, B.EAST
    g = [['#'] * W for _ in range(H)]; hgt = {r[0]: r[4] for r in ROOMS}
    for _, _, _, (x1, z1, x2, z2), _ in ROOMS:
        for z in range(z1, z2 + 1):
            for x in range(x1, x2 + 1): g[z][x] = '.'
    door = {}
    for n, (x1, z1, x2, z2), ax, mech in DOORS:
        for x in range(x1, x2 + 1):
            for z in range(z1, z2 + 1): door[x, z] = (n, mech); g[z][x] = '=' if mech else '+'
    tx, tz = TANK; core = lambda a, b: abs(a) <= 3 and abs(b) <= 3 and abs(a) + abs(b) <= 5; post = lambda a, b: abs(a) == 3 and abs(b) == 3; pane = lambda a, b: max(abs(a), abs(b)) == 4 and min(abs(a), abs(b)) <= 2
    for a in range(-4, 5):
        for b in range(-4, 5):
            if core(a, b) or post(a, b) or pane(a, b): g[tz + b][tx + a] = 'T'
    data = dict(size=[W, H], grid=[''.join(r) for r in g], rooms=[dict(id=i, name=n, zone=z, r=list(r)) for i, n, z, r, _ in ROOMS],
                doors=[dict(id=n, box=list(b), axis=ax, mech=bool(m)) for n, b, ax, m in DOORS], props=[],
                puzzle=dict(melody=[1, 3, 0, 4, 2, 3], voices=[4, 1, 6], pillars=PILLARS, tank=list(TANK)))
    F = B.Floor(data, 31); R = F.R; put, box, st = F.set, F.box, STYLE
    moss = lambda x, z, k: k + round(1.1 * math.sin(x / 4.3 + z / 7) + 1.0 * math.sin(z / 3.7 + x / 9))
    catwalk = lambda a, b: 6 <= max(abs(a), abs(b)) <= 8 or abs(b) <= 1 and abs(a) >= 6 or abs(a) >= 13 and abs(b) <= 3
    isle = lambda x, z: z <= 19 or z >= 55 or 64 <= x <= 66 and 30 <= z <= 32 or 72 <= x <= 74 and 43 <= z <= 45

    def ground(x, z, rid):
        x1, z1, x2, z2 = R[rid]['r']; e = min(x - x1, x2 - x, z - z1, z2 - z)
        if rid in ('stairs', 'lock'): return 'polished_deepslate' if e == 0 else 'iron_block' if rid == 'lock' and (x + z) % 2 else 'deepslate_tiles'
        if rid == 'garden':
            if 45 <= x <= 47 and z >= 42 or 40 <= x <= 42 and z <= 44 or 42 <= z <= 44 and x <= 47: return 'polished_andesite' if (x + z) % 3 else 'smooth_stone'
            return 'sculk' if x > 55 + (z * 5 % 4) and 31 < z < 41 else 'moss_block'
        if rid in ('dorm', 'klass'): return 'birch_planks'
        if rid in ('sport', 'bunk'): return 'spruce_planks'
        if rid == 'film': return 'polished_deepslate' if e == 0 or 9 <= x <= 11 else 'gray_wool'
        if rid in ('oper', 'growth', 'clinic', 'baths', 'prep', 'wash', 'wc', 'eat') or rid.startswith('exam'): return 'white_concrete' if (x + z) % 2 else 'light_gray_concrete'
        if rid.startswith('cell') and rid != 'cells': return 'light_gray_concrete' if e else 'polished_andesite'
        if rid == 'cells': return 'yellow_concrete' if z in (7, 11) and x % 2 else 'black_concrete' if z in (7, 11) else 'polished_andesite' if x % 6 else 'iron_block'
        if rid == 'sound': return 'gray_wool' if e else 'polished_deepslate'                    # глухой пол: шаги не мешают записи
        if rid == 'archive': return 'dark_oak_planks' if e == 0 else 'spruce_planks'
        if rid == 'lift2': return 'iron_block'
        if rid == 'vault': return 'polished_deepslate' if e == 0 or (x - x1) % 4 == 0 or (z - z1) % 4 == 0 else 'iron_block'
        return 'gray_concrete' if e == 0 else 'polished_andesite' if (x // 3 + z // 3) % 2 else 'light_gray_concrete'

    # ---------------------------------------------------------------- оболочка
    for z in range(H):
        for x in range(W):
            rid = F.room.get((x, z)); near = [F.room[q] for q in ((x + i, z + j) for i in (-1, 0, 1) for j in (-1, 0, 1)) if q in F.room]
            if (x, z) in door:
                mech = door[x, z][1]; top = max([hgt[r] for r in near] or [5]) + 1; lo = -6 if 'pit' in near or 'hall' in near else 0
                for y in range(lo, 0): put(x, y, z, 'polished_deepslate')
                put(x, 0, z, ('yellow_concrete' if (x + z) % 2 else 'black_concrete') if mech else 'sculk' if door[x, z][0] == 'sound|cells' else 'smooth_stone')
                for y in range(4, top + 1): put(x, y, z, 'iron_block' if y == 4 else 'polished_andesite')
                continue
            if rid:
                h = hgt[rid]
                put(x, h + 1, z, dict(garden='light_blue_concrete', pit='deepslate_tiles', breach='deepslate_tiles', hall='polished_deepslate', stairs='deepslate_tiles', lock='deepslate_tiles', vault='polished_deepslate').get(rid, 'polished_andesite'))
                if rid == 'pit':
                    put(x, -6, z, 'sculk'); put(x, -7, z, 'deepslate')
                    if isle(x, z):
                        for y in range(-5, 0): put(x, y, z, 'sculk' if y < -2 else 'deepslate_bricks')
                        edge = z in (19, 55) or not (z < 19 or z > 55)
                        put(x, 0, z, 'polished_deepslate' if edge else 'deepslate_tiles')
                elif rid == 'hall':
                    a, b = x - tx, z - tz; e = min(x - 115, 145 - x, z - 21, 51 - z)
                    put(x, -6, z, 'polished_deepslate' if e == 0 or a % 6 == 0 or b % 6 == 0 else 'deepslate_tiles')
                    if catwalk(a, b): put(x, 0, z, 'polished_deepslate' if max(abs(a), abs(b)) in (6, 8) and not (abs(b) <= 1 and abs(a) >= 6) else 'light_gray_concrete')
                elif rid == 'breach':
                    put(x, -4, z, 'sculk' if abs(z - 17) + (z * 7 + x * 3) % 3 < 3 or x > 127 else 'deepslate_tiles'); put(x, -5, z, 'deepslate')
                else: put(x, 0, z, ground(x, z, rid))
                continue
            if not near:                         # между стенами не пусто: сплошной камень
                for y in range(0, 7): put(x, y, z, 'smooth_stone' if y == 6 else 'polished_deepslate')
                continue
            zone = min((R[r]['zone'] for r in near), key=PRIO.index); lo, mid, up, pil, _ = st[zone]; top = max(hgt[r] for r in near) + 1; bot = -6 if {'pit', 'hall', 'breach'} & set(near) else 0
            u = z if (x - 1, z) in F.room or (x + 1, z) in F.room else x; dn = any((x + i, z + j) in door for i in (-1, 0, 1) for j in (-1, 0, 1)); k = max((SCULK.get(r, -9) for r in near)); k = -1 if 'breach' in near and z < 20 else k
            for y in range(bot, top + 1):
                n = lo if y <= 1 else mid if y == 2 else up
                if 'hall' in near and y > 5: n = 'gray_concrete'
                if 'hall' in near and y == 5: n = 'cyan_terracotta'
                if dn and y <= 4: n = 'iron_block' if y > 0 else 'polished_deepslate'
                elif u % 6 == (4 if 'hall' in near else 0): n = pil
                elif y == top: n = 'smooth_stone'
                if k >= 0 and y <= (moss(x, z, k) if k else moss(x, z, 0) if x < 96 or x in (112, 113, 114) else 0) and not (dn and y > 0 and k < 4): n = 'sculk'
                put(x, y, z, n)
    # пазы, куда уходят половины механических дверей
    for n, (x1, z1, x2, z2), ax, mech in DOORS:
        if mech:
            for q in (((x1 + x2) // 2, z1 - 1), ((x1 + x2) // 2, z2 + 1)) if ax == 'x' else ((x1 - 1, z1), (x2 + 1, z1)):
                for y in (1, 2, 3): F.b.pop((q[0], y, q[1]), None)
    # карнизы, балки, лампы: белый свет — от сети, красный дежурный горит всегда
    LAMPS = dict(hall=[], pit=[], breach=[], lift2=[(107, 57)])
    for rid, name, zone, (x1, z1, x2, z2), h in ROOMS:
        stp = st[zone][4]; w, d = x2 - x1 + 1, z2 - z1 + 1
        if rid not in ('lift2', 'breach', 'pit'):
            for x in range(x1, x2 + 1): put(x, h, z1, f'{stp}[facing=north,half=top]'); put(x, h, z2, f'{stp}[facing=south,half=top]')
            for z in range(z1, z2 + 1): put(x1, h, z, f'{stp}[facing=west,half=top]'); put(x2, h, z, f'{stp}[facing=east,half=top]')
        pts = LAMPS.get(rid)
        if pts is None: nx, nz = max(1, round(w / 7)), max(1, round(d / 7)); pts = [(x1 + int((i + .5) * w / nx), z1 + int((j + .5) * d / nz)) for i in range(nx) for j in range(nz)]
        for cx, cz in pts:
            for x in range(cx - 1, cx + 2): put(x, h + 1, cz, 'sea_lantern'); put(x, h, cz, 'iron_trapdoor[half=top]')
            cold = rid.startswith('cell'); F.light(cx, h - 1, cz, (9, 13, 13) if cold else (13, 14, 14), 1); F.light(cx, h - 1, cz, (9, 2, 1) if rid in ('lobby', 'vault', 'archive', 'gallery', 'ante', 'south') else (5, 6, 6))
            if rid == 'lift2': F.light(cx, 3, cz, (13, 12, 9))

    # ---------------------------------------------------------------- лестница и шлюз
    for i, x in enumerate(range(175, 180)):
        for z in range(3, 6):
            for y in range(1, 1 + i): put(x, y, z, 'polished_deepslate')
            put(x, 1 + i, z, 'polished_deepslate_stairs[facing=east]')
    for z in (2, 6):
        for i, x in enumerate(range(175, 180)):
            for y in range(1, min(6, 2 + i)): put(x, y, z, 'polished_deepslate')
    F.light(178, 5, 1, (10, 5, 14)); F.light(174, 4, 4, (6, 6, 8))
    F.label(172.94 + .12, 4.5, 4.5, EAST, 'ЛАБОРАТОРИЯ. УРОВЕНЬ 3', h=.4, c='#f0b429', bg='#15191d')
    for x in (165, 167, 169):                    # душевые стойки дезинфекции
        for z, f in ((1, SOUTH), (7, NORTH)): box(x + .4, 1, z + (.05 if f == SOUTH else .8), x + .6, 4.6, z + (.2 if f == SOUTH else .95), 'iron_block'); box(x + .2, 4.4, z + (.05 if f == SOUTH else .4), x + .8, 4.6, z + (.6 if f == SOUTH else .95), 'light_gray_concrete')
    for x, m, f, z in ((163, 'hazmat', SOUTH, 1), (171, 'hazmat_hang', SOUTH, 1), (171, 'bin', NORTH, 7), (163, 'extinguisher', NORTH, 7)): F.mod(m, x, z, 1, 1, f, 1.6)

    # ---------------------------------------------------------------- приёмная: кушетки за ширмами, стойка, картотека
    for n, z in enumerate((1, 9)):
        for i, x in enumerate((149, 152, 155)):
            if z == 1 or i == 1: F.mod('bed_med', x, z, 2, 3, SOUTH if z == 1 else NORTH, .6); F.mod('drip', x + 2, z if z == 1 else 11, 1, 1, SOUTH if z == 1 else NORTH, 1.6)
    F.mod('desk_3x1', 148, 11, 3, 1, NORTH, .9); F.model('monitor', 149.6, 1.9, 11.6, NORTH); F.model('lamp', 148.4, 1.9, 11.6, NORTH)
    for z in (6, 7, 8): F.mod('cabinet', 159, z, 1, 1, WEST, 1.6)
    F.mod('cart', 147, 1, 1, 1, SOUTH, 1.2); F.mod('coat', 159, 11, 1, 1, NORTH, 1.8)
    # ---------------------------------------------------------------- операционная: стол под лампой, инструменты, колбы
    F.mod('bed_med', 138, 4, 2, 3, SOUTH, .6)
    for a, b in ((138.1, 4.8), (138.1, 5.9)): box(a, 1.6, b, a + 1.8, 1.68, b + .16, 'brown_concrete')    # ремни
    box(138.9, 4, 5.3, 139.1, 5, 5.5, 'iron_block'); box(138.2, 3.75, 4.6, 139.8, 4, 6.2, 'light_gray_concrete'); box(138.4, 3.7, 4.8, 139.6, 3.76, 6.0, 'sea_lantern'); F.light(139, 3, 5, (15, 15, 14), 1)
    F.mod('labtable', 135, 1, 3, 1, SOUTH, 1.2); F.mod('labtable', 141, 1, 3, 1, SOUTH, 1.2); F.mod('cart', 141, 5, 1, 1, WEST, 1.2); F.mod('drip', 137, 3, 1, 1, SOUTH, 1.6)
    for x in (134, 136): F.mod('specimen', x, 11, 1, 1, NORTH, 2)
    F.mod('shelf_med', 138, 11, 3, 1, NORTH, 2.4); F.mod('tank', 133, 1, 1, 1, EAST, 2); F.mod('tank', 133, 2, 1, 1, EAST, 2); F.model('screen_data', 145.9, 2.5, 3, WEST); F.mod('bin', 145, 11, 1, 1, NORTH, .8)
    # ---------------------------------------------------------------- слуховая: войлочные щиты на стенах, стол с магнитофоном
    for x in range(116, 131, 2):
        box(x, 1.4, 13.86, x + 1.6, 4.6, 14, 'gray_wool')
        if x < 117 or x > 128: box(x, 1.4, 1, x + 1.6, 4.6, 1.14, 'gray_wool')
    for z in (1.2, 11.2): box(131.86, 1.4, z, 132, 4.6, z + 1.6, 'gray_wool')
    F.mod('desk_3x1', 122, 8, 3, 1, NORTH, .9); F.mod('chair_black', 123, 9, 1, 1, NORTH, 1); F.mod('server', 129, 13, 1, 1, NORTH, 2.6); F.mod('server', 130, 13, 1, 1, NORTH, 2.6); F.mod('armchair', 118, 12, 1, 1, NORTH, .9); F.mod('cartons', 131, 13, 1, 1, WEST, 1.3)

    # ---------------------------------------------------------------- камеры: рама, толстое стекло, дверь с полосой
    for i, (rid, m) in enumerate((('cell1', 0), ('cell2', 1), ('cell3', 2), ('cell4', 3), ('cell5', 4), ('cell6', 5)), 1):
        x0, z1, x1, z2 = R[rid]['r']; north = z1 == 1; z = 6 if north else 12; f = SOUTH if north else NORTH; back = SOUTH if north else NORTH
        for k in range(9):
            for y in range(0, 6):
                n = 'polished_deepslate' if y == 0 else 'iron_block' if y == 5 or k in (0, 6, 8) else ('polished_deepslate' if y == 4 else 'yellow_concrete' if y == 2 else 'black_concrete') if k == 7 else 'glass'
                put(x0 + k, y, z, n)
        F.label(x0 + 3.5, 5.35, 7.06 if north else 11.94, f, f'КАМЕРА {i}', h=.45, c='#f0b429', bg='#15191d')
        bz = z1 if north else z2 - 2
        if i != 5: F.mod('bed_med', x0 + 7, bz, 2, 3, back, .6)
        F.mod('toilet', x0, z1 if north else z2, 1, 1, back, 1); F.mod('drip', x0 + 6, z1 if north else z2, 1, 1, back, 1.6)
        if i in (5, 6):                         # скалк расползся по полу
            for x in range(x0, x1 + 1):
                for zz in range(z1, z2 + 1):
                    if abs(x - x0 - 4) * .8 + (zz - z1 if north else z2 - zz) < 3.6: put(x, 0, zz, 'sculk')
        F.light(x0 + 4, 3, (z1 + z2) // 2, (12, 15, 15), 1); F.light(x0 + 4, 3, (z1 + z2) // 2, (3, 9, 10))
    for x in (83, 93, 103):
        for z in range(7, 12):
            if (x, 5, z) not in F.b: put(x, 5, z, 'cut_copper')
    # ---------------------------------------------------------------- пост наблюдения: пульт с мониторами, стеллаж, диван дежурных
    F.mod('desk_5x1', 65, 1, 5, 1, SOUTH, .9); [F.model('monitor', x, 1.9, 1.4, SOUTH) for x in (65.7, 67.5, 69.3)]; F.mod('chair_black', 67, 2, 1, 1, NORTH, 1)
    F.model('screen_map', 63.1, 2.5, 5, EAST); F.model('screen_data', 63.1, 2.5, 9, EAST); F.mod('sofa_5', 73, 1, 5, 1, SOUTH, .95); F.mod('labtable', 63, 12, 1, 3, EAST, 1.2)
    F.mod('hazmat_sit', 77, 13, 1, 2, WEST, 1); F.mod('vending', 77, 3, 1, 1, WEST, 2.1); F.mod('cooler', 77, 4, 1, 1, WEST, 1.8); F.mod('cabinet', 73, 15, 1, 1, NORTH, 1.6); F.mod('cabinet', 74, 15, 1, 1, NORTH, 1.6)
    # ---------------------------------------------------------------- провал: сорванный пол, арматура, свисающие лампы, скалк в глубине
    for x, z, dx, dz in [(x, 20, 0, 1) for x in range(64, 77, 3)] + [(x, 54, 0, -1) for x in range(64, 77, 3)]:
        box(x + .45, .3, z + (0 if dz > 0 else .3), x + .55, .4, z + (.7 if dz > 0 else 1), 'iron_block')
    for x, z in ((66, 25), (74, 31), (65, 42), (72, 50)):
        put(x, 8, z, 'iron_block'); box(x + .47, 5.6, z + .47, x + .53, 8, z + .53, 'black_concrete'); box(x + .2, 5.1, z + .2, x + .8, 5.6, z + .8, 'sea_lantern'); F.light(x, 4, z, (14, 15, 15), 1); F.light(x, 4, z, (6, 8, 9))
    for x, z in ((63, 24), (71, 30), (77, 37), (63, 36), (66, 45), (77, 25), (69, 42), (63, 53), (77, 50)): put(x, -5, z, 'sculk_catalyst'); F.light(x, -4, z, (2, 14, 15))
    # ---------------------------------------------------------------- лаборатория роста: колбы в два ряда, столы с образцами
    for x in (64, 66, 74, 76):
        for z, f in ((59, SOUTH), (69, NORTH)): F.mod('specimen', x, z, 1, 1, f, 2); F.light(x, 3, z, (2, 10, 8))
    F.mod('labtable', 66, 63, 3, 1, NORTH, 1.2); F.mod('labtable', 66, 65, 3, 1, SOUTH, 1.2)
    F.mod('tank', 63, 61, 1, 1, EAST, 2); F.mod('tank', 63, 62, 1, 1, EAST, 2); F.mod('server', 63, 67, 1, 1, EAST, 2.6); F.mod('cart', 72, 69, 1, 1, NORTH, 1.2); F.mod('desk_3x1', 69, 69, 3, 1, NORTH, .9); F.model('monitor', 70.9, 1.9, 69.6, NORTH)
    for x, z in ((63, 59), (63, 60), (77, 69), (77, 68), (77, 59)): put(x, 0, z, 'sculk')
    # ---------------------------------------------------------------- архив: стеллажи поперёк, проход посередине
    for x in (81, 85, 89):
        for z in (59, 67): F.mod('shelf_archive', x, z, 1, 3, EAST, 2.6)
    F.mod('shelf_archive', 82, 59, 1, 3, WEST, 2.6); F.mod('shelf_archive', 86, 59, 1, 3, WEST, 2.6); F.mod('desk_3x1', 91, 59, 3, 1, SOUTH, .9); F.model('lamp', 91.4, 1.9, 59.4, SOUTH)
    F.mod('chair_grey', 92, 60, 1, 1, NORTH, 1); F.mod('cabinet', 93, 69, 1, 1, NORTH, 1.6); F.mod('cabinet', 92, 69, 1, 1, NORTH, 1.6); F.mod('cartons', 91, 69, 1, 1, NORTH, 1.3); F.mod('cartons', 79, 59, 1, 1, SOUTH, 1.3); F.mod('floorlamp', 79, 69, 1, 1, NORTH, 1.9)
    # ---------------------------------------------------------------- лифтовый холл
    F.mod('sofa_4', 97, 67, 4, 1, NORTH, .95); F.mod('palm', 96, 67, 1, 1, NORTH, 1.6); F.mod('hazmat', 95, 61, 1, 1, SOUTH, 1.9); F.mod('hazmat_hang', 96, 61, 1, 1, SOUTH, 1.9); F.mod('extinguisher', 111, 61, 1, 1, SOUTH, 1.3); F.mod('cart', 111, 67, 1, 1, NORTH, 1.2)
    F.model('screen_data', 108, 2.5, 31.1, SOUTH); F.label(107.5, 4.5, 61.06, SOUTH, 'ЛИФТ 2', h=.45, c='#ffcf4a', bg='#15191d'); F.label(111.94, 4.5, 36.5, WEST, 'ОБРАЗЕЦ 07', h=.55, c='#ff6a5c', bg='#15191d')
    for x in (105, 109): box(x + (.0 if x == 105 else .94), 1.9, 55.2, x + (.06 if x == 105 else 1), 2.0, 59.8, 'iron_block')

    # ---------------------------------------------------------------- зал образца 07: внизу машины, посередине мостик вокруг колбы
    for a in range(-4, 5):
        for b in range(-4, 5):
            if not (core(a, b) or post(a, b) or pane(a, b)): continue
            x, z = tx + a, tz + b; rim = post(a, b) or pane(a, b)
            put(x, -5, z, 'polished_deepslate' if rim else 'iron_block'); put(x, -4, z, ('yellow_concrete' if (a + b) % 2 else 'black_concrete') if rim else 'sculk')
            put(x, 8, z, 'iron_block' if rim else 'polished_deepslate'); put(x, 9, z, 'polished_deepslate')
            if post(a, b):
                for y in range(-3, 8): put(x, y, z, 'iron_block' if y in (-3, 7) else 'polished_deepslate')
    for a, b in ((0, 0), (-2, -2), (2, 2), (2, -2), (-2, 2)): put(tx + a, 10, tz + b, 'copper_block'); put(tx + a, 11, tz + b, 'copper_block')
    F.light(tx, 7, tz, (4, 14, 14)); F.light(tx, 0, tz, (4, 14, 14)); F.light(tx, -3, tz, (4, 13, 13))
    for sx in (-1, 1):
        for sz in (-1, 1):
            for a in (6, 8):                     # опоры мостика
                for y in range(-5, 0): put(tx + sx * a, y, tz + sz * a, 'polished_deepslate')
            cx, cz = tx + sx * 12, tz + sz * 12  # насос 5×5: плита, корпус, медный колпак, труба к потолку
            for a in range(-2, 3):
                for b in range(-2, 3):
                    e = 2 - max(abs(a), abs(b)); put(cx + a, -5, cz + b, 'polished_deepslate'); put(cx + a, -4, cz + b, 'iron_block' if e == 0 and abs(a) == abs(b) else 'gray_concrete' if e else 'cut_copper')
                    if e: put(cx + a, -3, cz + b, 'cut_copper')
                    if e == 2:
                        for y in range(-2, 11): put(cx, y, cz, 'copper_block' if y % 4 == 2 else 'cut_copper')
            for k in range(5, 10): put(tx + sx * k, -5, tz + sz * 12, 'oxidized_cut_copper')
            F.light(cx, 1, cz, (12, 13, 13), 1); F.light(cx, 1, cz, (9, 1, 1))
    for b in (-12, 12):
        for a in range(-4, 5): put(tx + a, -5, tz + b, 'oxidized_cut_copper')
    for a in (-11, 11):                          # лампы над мостиками
        for b in (-1, 0, 1): put(tx + a, 11, tz + b, 'sea_lantern'); put(tx + a, 10, tz + b, 'iron_trapdoor[half=top]')
        F.light(tx + a, 9, tz, (14, 15, 15), 1); F.light(tx + a, 6, tz, (10, 1, 1))
    for a, b in ((0, -11), (0, 11)): put(tx + a, 11, tz + b, 'sea_lantern'); put(tx + a, 10, tz + b, 'iron_trapdoor[half=top]'); F.light(tx + a, 9, tz + b, (13, 14, 14), 1)
    # перила: по всему краю мостика, выше прыжка
    on = lambda x, z: F.room.get((x, z)) == 'hall' and catwalk(x - tx, z - tz) or (x, z) in door
    for z in range(21, 52):
        for x in range(115, 146):
            if not on(x, z) or (x, z) in door: continue
            for i, j in B.DIR:
                if on(x + i, z + j) or F.room.get((x + i, z + j)) != 'hall': continue
                x0, z0, x1, z1 = (x + (1 if i > 0 else 0), z, x + (1 if i > 0 else 0), z + 1) if i else (x, z + (1 if j > 0 else 0), x + 1, z + (1 if j > 0 else 0)); t = .06
                ax0, az0, ax1, az1 = (x0 - t, z0, x1 + t, z1) if i else (x0, z0 - t, x1, z1 + t)
                box(ax0, 1.95, az0, ax1, 2.07, az1, 'iron_block'); box(ax0 + (.03 if i else 0), 1.45, az0 + (0 if i else .03), ax1 - (.03 if i else 0), 1.52, az1 - (0 if i else .03), 'light_gray_concrete')
                if (x + z) % 2 == 0: c = (x0 + x1) / 2, (z0 + z1) / 2; box(c[0] - .06, 1, c[1] - .06, c[0] + .06, 1.95, c[1] + .06, 'iron_block')
                F.solid(ax0 - .1, 1, az0 - .1, ax1 + .1, 2.6, az1 + .1)
    # старый коллектор за северной стеной: туда уйдёт образец
    for x in range(117, 134):
        for z in (15, 19):
            if z == 15 or x < 127:
                for y in (-3, 4): put(x, y, z, 'sculk' if (x + z) % 3 else 'cobbled_deepslate')
    for y in range(-3, 4):
        for x in range(128, 133):
            if not (y == 3 and x in (128, 132)): F.b.pop((x, y, 20), None)   # проём закрывают кирпичи из floor3.js
    for z in range(15, 20):
        for y in range(-4, 5): put(116, y, z, 'black_concrete')             # за поворотом темно
    F.light(130, 0, 17, (8, 15, 15))
    for x in range(131, 142):
        if x != 136:
            for y in (2, 3, 4): put(x, y, 52, 'glass')                      # окно из смотровой в зал
    # ---------------------------------------------------------------- хранилище: ячейки по стенам, постамент посередине
    for x in range(151, 160, 2):
        for z, f in ((30, SOUTH), (42, NORTH)): F.mod('tank' if x % 4 == 3 else 'safe', x, z, 1, 1, f, 2 if x % 4 == 3 else 1.5)
    for z in (32, 34, 38, 40): F.mod('cabinet', 161, z, 1, 1, WEST, 1.6)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): put(156 + a, 1, 36 + b, 'smooth_stone_slab[type=bottom]' if a or b else 'polished_deepslate')
    F.light(156, 4, 36, (12, 7, 15))

    # ---------------------------------------------------------------- боковые комнаты: сперва то, что нужно загадкам, остальное расставит decorate
    for x in (84, 89): F.mod('bed_med', x, 37, 2, 3, SOUTH, .6); F.mod('drip', x + 2, 37, 1, 1, SOUTH, 1.6)          # холодильная: ящики строит floor3.js
    F.mod('labtable', 86, 33, 3, 1, SOUTH, 1.2); F.solid(79, 1, 33.8, 79.95, 4.7, 42.6); box(79, 1, 33.8, 79.8, 4.7, 42.6, 'light_gray_concrete')
    F.light(87, 3, 38, (6, 12, 14), 1)
    for x in range(80, 95, 2): F.mod('locker', x, 45, 1, 1, SOUTH, 2.2)                                               # санпропускник
    for x in (81, 83, 85): F.mod('shower', x, 57, 1, 1, NORTH, .1)
    F.mod('sink', 90, 57, 1, 1, NORTH, 1); F.mod('sink', 92, 57, 1, 1, NORTH, 1)
    F.mod('desk_5x1', 134, 53, 5, 1, SOUTH, .9); F.model('monitor', 134.8, 1.9, 53.4, SOUTH); F.model('monitor', 138.2, 1.9, 53.4, SOUTH); F.mod('chair_black', 136, 54, 1, 1, NORTH, 1)
    F.mod('desk_4x2', 118, 72, 4, 2, SOUTH, .9); F.model('lamp', 121.5, 1.9, 72.5, SOUTH); F.mod('chair_black', 120, 74, 1, 1, NORTH, 1); F.mod('safe', 115, 79, 1, 1, NORTH, 1.5)
    F.mod('desk_meeting', 134, 71, 4, 5, NORTH, .9)
    for z in (71, 73, 75): F.mod('chair_grey', 133, z, 1, 1, EAST, 1); F.mod('chair_grey', 138, z, 1, 1, WEST, 1)
    F.mod('bed_grey', 113, 53, 2, 3, SOUTH, .6); F.mod('bed_grey', 117, 53, 2, 3, SOUTH, .6)
    keep = {(x + i, z + j) for (x, z) in door for i in range(-2, 3) for j in range(-2, 3)} | {(105 + i, 31 + j) for i in range(7) for j in range(11) if i > 4 or 3 < j < 7} | {(98, 59), (98, 58), (102, 59), (102, 58)}
    keep |= {(x, z) for x in range(79, 83) for z in range(33, 44)} | {(x, z) for x in range(113, 119) for z in range(74, 80)} | {(103, z) for z in range(32, 41)} | {(x, z) for x in range(130, 143) for z in (53, 54, 55)} | {(x, z) for x in range(132, 141) for z in range(70, 77)} | {(x, z) for x in range(117, 123) for z in range(71, 76)}
    keep |= {(x, z) for x in range(85, 90) for z in (33, 34)} | {(x, z) for x in range(83, 92) for z in range(36, 41)} | {(x, 45) for x in range(79, 96)} | {(x, z) for x in range(80, 87) for z in (56, 57)} | {(x, z) for x in range(89, 94) for z in (56, 57)} | {(x, z) for x in range(113, 120) for z in range(53, 57)}

    def M(n, x, z, w=1, d=1, f=SOUTH, h=1):      # предмет на своём месте: расстановка вдоль стен его обходит
        F.mod(n, x, z, w, d, f, h); keep.update((a, b) for a in range(x, x + w) for b in range(z, z + d))

    def table(x, z, kind='canteen'):
        M('table_' + kind, x, z, 3, 2, NORTH, .9)
        for cx, cz, f in ((x, z - 1, SOUTH), (x + 2, z - 1, SOUTH), (x, z + 2, NORTH), (x + 2, z + 2, NORTH)): M('chair_' + kind, cx, cz, 1, 1, f, 1)

    # ---------------------------------------------------------------- общая спальня: десять коек, у каждой тумбочка (лампы и таблички — floor3.js)
    for z, f in ((59, SOUTH), (67, NORTH)):
        for x in (32, 36, 40, 50, 54):
            M('bed_med', x, z, 2, 3, f, .6); bz = 59 if z == 59 else 69; box(x + 2.1, 1, bz + .1, x + 2.9, 1.75, bz + .9, 'spruce_planks'); F.solid(x + 2.1, 1, bz + .1, x + 2.9, 1.75, bz + .9); keep.add((x + 2, bz))
    M('desk_2x1', 59, 69, 2, 1, NORTH, .9); M('desk_2x1', 31, 64, 1, 2, EAST, .9)
    # ---------------------------------------------------------------- зимний сад: дорожки, деревья, пруд, небо на потолке
    for x, z in ((26, 34), (33, 38), (27, 50), (36, 52), (52, 33), (52, 52), (34, 31), (57, 47)):
        for y in range(1, 6): put(x, y, z, 'birch_log[axis=y]')
        for y, r in ((4, 2), (5, 2), (6, 1)):
            for a in range(-r, r + 1):
                for b in range(-r, r + 1):
                    if (a or b or y == 6) and not (abs(a) == r and abs(b) == r and r > 1): put(x + a, y, z + b, ('flowering_' if (a * 3 + b * 5 + y + x) % 4 == 0 else '') + 'azalea_leaves[persistent=true]')
    for x in range(21, 62):
        for z in (29, 57):
            if not (38 <= x <= 44 and z == 29 or 43 <= x <= 49 and z == 57): put(x, 1, z, 'azalea_leaves[persistent=true]')
    for x in range(48, 56):
        for z in range(40, 47):
            if (x - 51.5) ** 2 / 16 + (z - 43) ** 2 / 10 <= 1: put(x, 0, z, 'light_blue_stained_glass'); put(x, -1, z, 'blue_concrete')
            elif (x - 51.5) ** 2 / 16 + (z - 43) ** 2 / 10 <= 1.7: put(x, 0, z, 'smooth_stone')
    for x, z in ((24, 32), (31, 34), (38, 33), (47, 31), (55, 36), (24, 39), (30, 47), (24, 54), (32, 54), (41, 54), (56, 55), (41, 48)): M('planter' if x % 3 == 0 else 'palm', x, z, 2 if x % 3 == 0 else 1, 2 if x % 3 == 0 else 1, SOUTH, 1.6)
    for x, z in ((34, 45), (28, 41), (48, 48)):  # скамьи вдоль дорожек
        box(x, 1.4, z + .15, x + 3, 1.5, z + .75, 'spruce_planks'); F.solid(x, 1, z + .15, x + 3, 1.5, z + .75); [box(x + a, 1, z + .2, x + a + .15, 1.4, z + .7, 'iron_block') for a in (.2, 2.65)]
    for x, z, w, d in ((27, 36, 5, 2), (30, 35, 3, 1), (44, 34, 6, 2), (46, 36, 3, 1), (31, 50, 6, 2), (52, 49, 5, 2)):
        for a in range(w):
            for b in range(d): put(x + a, 9, z + b, 'white_concrete')         # облака
    # ---------------------------------------------------------------- кинозал: экран на северной стене, ряды кресел, проектор
    box(3.6, 1.2, 29, 16.4, 5.1, 29.08, 'black_concrete')
    for z in (35, 37, 39):
        for x in (*range(3, 9), *range(12, 18)): M('seat', x, z, 1, 1, NORTH, .5)
    box(8, 1, 45, 12, 1.9, 46, 'gray_concrete'); box(7.95, 1.8, 44.95, 12.05, 1.92, 46.05, 'iron_block'); F.solid(8, 1, 45, 12, 1.92, 46); keep |= {(x, z) for x in range(7, 14) for z in range(44, 49)} | {(x, z) for x in range(3, 18) for z in (29, 30)}
    box(9.5, 1.92, 45.1, 10.5, 2.5, 45.6, 'black_concrete'); box(9.8, 2.05, 44.8, 10.2, 2.4, 45.1, 'iron_block')
    M('desk_2x1', 14, 45, 2, 1, SOUTH, .9)
    # ---------------------------------------------------------------- процедурная
    for x in (3, 8, 13, 24): M('bed_med', x, 65, 2, 3, NORTH, .6); M('drip', x + 2, 67, 1, 1, NORTH, 1.6)
    for x, z in ((6.4, 59), (18.4, 59), (23.4, 59), (6.4, 64), (11.4, 64), (22.6, 64)): box(x, 1, z, x + .12, 3.2, z + 4, 'white_concrete'); F.solid(x, 1, z, x + .12, 3.2, z + 4)      # ширмы
    for x in (3, 15, 20, 25): M('bed_med', x, 59, 2, 3, SOUTH, .6); M('drip', x + 2, 59, 1, 1, SOUTH, 1.6)
    # ---------------------------------------------------------------- водолечебница: ванны в два ряда, в воде скалк; трубы под потолком
    for n, z in enumerate((71, 76)):
        for i, x in enumerate((3, 8, 13, 23) if n else (3, 8, 13, 24)):
            for a, b, c, d in ((0, 0, 3, .2), (0, 1.8, 3, 2), (0, .2, .2, 1.8), (2.8, .2, 3, 1.8)): box(x + a, 1, z + b, x + c, 1.9, z + d, 'white_concrete')
            box(x + .2, 1, z + .2, x + 2.8, 1.65, z + 1.8, 'light_blue_stained_glass' if (i + n) % 3 else 'sculk'); box(x + 1.4, 1.9, z + .02, x + 1.6, 2.4, z + .18, 'iron_block'); box(x + 1.4, 2.3, z + .02, x + 1.6, 2.4, z + .6, 'iron_block')
            F.solid(x, 1, z, x + 3, 1.95, z + 2); keep |= {(x + a, z + b) for a in range(3) for b in range(2)}
            if not (i + n) % 3: F.light(x + 1, 3, z + 1, (2, 12, 12))
    for z in (71.8, 76.8): box(1, 4.2, z, 27, 4.45, z + .25, 'cut_copper'); [box(x + 1.38, 2.4, z + .02, x + 1.6, 4.2, z + .22, 'cut_copper') for x in (3, 8, 13)]
    # ---------------------------------------------------------------- служебный коридор и приёмная родственников: столы свиданий за стеклом
    for x in (66, 73, 86):
        table(x, 74, 'lounge')
    M('desk_3x1', 77, 71, 3, 1, SOUTH, .9); M('sofa_5', 65, 79, 5, 1, NORTH, .95); M('sofa_4', 72, 79, 4, 1, NORTH, .95); M('sofa_5', 80, 79, 5, 1, NORTH, .95)
    # ---------------------------------------------------------------- боковые комнаты добровольцев: в каждой лежит плёнка для кинозала
    for x, z in ((2, 5), (10, 5), (2, 12), (10, 12)): table(x, z)
    M('fridge', 12, 1, 2, 1, SOUTH, 2.2)
    M('barbell', 18, 3, 2, 4, NORTH, 1.3); M('barbell', 22, 3, 2, 4, NORTH, 1.3); box(27, 1.4, 1.1, 31, 1.5, 1.8, 'spruce_planks'); F.solid(27, 1, 1.1, 31, 1.5, 1.8); [box(a, 1, 1.2, a + .15, 1.4, 1.7, 'iron_block') for a in (27.3, 30.5)]; keep |= {(x, 1) for x in range(27, 32)}
    box(36, 1.9, 1, 45, 4.1, 1.08, 'black_concrete'); box(35.9, 1.8, 1, 45.1, 1.9, 1.16, 'spruce_planks'); keep |= {(x, 1) for x in range(35, 46)}; F.label(40.5, 3.3, 1.12, SOUTH, 'МЫ ЗДОРОВЫ. МЫ СЧАСТЛИВЫ.', h=.5, c='#e8efe9')
    M('desk_3x1', 39, 4, 3, 1, NORTH, .9); M('chair_grey', 40, 3, 1, 1, SOUTH, 1)
    for z in (8, 11, 14):
        for x in (34, 39, 44): M('desk_2x1', x, z, 2, 1, SOUTH, .9); M('chair_grey', x, z + 1, 1, 1, NORTH, 1)
    for x in (49, 52, 55): M('washer', x, 1, 2, 2, SOUTH, 1.5)
    M('shelf_boxes', 61, 5, 1, 6, WEST, 2.6); M('desk_3x1', 53, 10, 3, 1, NORTH, .9)
    # ---------------------------------------------------------------- середина этажа
    for i, x in enumerate((98, 102, 106, 110)):   # клетки вивария: вторая выломана
        for k in range(7):
            if i != 1 or k in (0, 1, 6): box(x + k * .5 - .04 if k else x, 1, 21.9, x + k * .5 + .06, 3.6, 22, 'iron_block')
        box(x - .05, 3.6, 19, x + 3.05, 3.75, 22.05, 'gray_concrete'); [box(a, 1, 19, a + .1, 3.6, 22, 'light_gray_concrete') for a in (x - .05, x + 2.95)]
        if i != 1: F.solid(x, 1, 21.8, x + 3, 3.7, 22)
        for a in range(3):
            for b in range(3):
                keep.add((x + a, 19 + b))
                if i == 1 or a + b < 2: put(x + a, 0, 19 + b, 'sculk')
    for x in (82, 86): M('shelf_archive', x, 23, 1, 3, EAST, 2.6); M('shelf_archive', x + 1, 23, 1, 3, WEST, 2.6)
    for x, z in ((79, 19), (80, 19), (79, 20), (95, 19), (94, 19)): put(x, 1, z, 'blue_ice'); keep.add((x, z))
    M('desk_3x1', 109, 43, 3, 1, SOUTH, .9); F.model('monitor', 109.8, 1.9, 43.4, SOUTH); F.model('monitor', 111.2, 1.9, 43.4, SOUTH); M('chair_black', 110, 44, 1, 1, NORTH, 1)
    M('generator', 98, 73, 11, 5, SOUTH, 3.1)
    M('shelf_med', 138, 19, 3, 1, NORTH, 2.4); M('sink', 135, 14, 1, 1, EAST, 1); M('sink', 135, 16, 1, 1, EAST, 1)
    # ---------------------------------------------------------------- восток
    for a, y in ((9.1, 3.6), (9.1, 3.0), (9.45, 3.6)): box(163, y, a, 186, y + .28, a + .28, 'cut_copper' if y > 3.3 else 'light_gray_concrete')
    M('shelf_boxes', 181, 1, 1, 6, EAST, 2.6)
    for x in (160, 166): M('sofa_5', x, 15, 5, 1, NORTH, .95); M('sofa_green' if x == 160 else 'sofa_5', x, 16, 5, 1, SOUTH, .95)
    M('planter', 148, 17, 2, 2, SOUTH, 2); M('planter', 184, 13, 2, 2, SOUTH, 2)
    for x in (147, 161, 175): M('bed_med', x, 25, 2, 3, NORTH, .6); M('drip', x + 2, 27, 1, 1, NORTH, 1.6); M('desk_2x1', x + 5, 27, 2, 1, NORTH, .9); F.model('monitor', x + 5.7, 1.9, 27.6, NORTH); M('chair_grey', x + 5, 26, 1, 1, SOUTH, 1)
    M('vent_unit', 164, 31, 8, 4, SOUTH, 2.4); M('boiler', 176, 31, 8, 4, SOUTH, 2.6)
    for x in range(165, 172): M('server', x, 39, 1, 1, SOUTH, 2.6)
    for x, z in ((149, 48), (158, 48), (149, 54), (160, 54)): table(x, z)
    M('fridge', 163, 45, 2, 1, SOUTH, 2.2)
    for z, f in ((45, SOUTH), (57, NORTH)):
        for i, x in enumerate((168, 171, 179, 182)): M('bed_' + ('red', 'blue', 'green', 'grey')[(i + z) % 4], x, z, 2, 3, f, .6)
    table(175, 51, 'lounge')
    for x in (148, 150, 152): M('toilet', x, 79, 1, 1, NORTH, 1)
    for x in (154, 156): M('shower', x, 79, 1, 1, NORTH, .1)
    for z in (71, 73, 75): M('sink', 147, z, 1, 1, EAST, 1)
    M('shelf_boxes', 159, 72, 1, 6, EAST, 2.6); M('shelf_boxes', 171, 72, 1, 6, WEST, 2.6)
    for z in (73, 76):
        for x in range(175, 184): M('server', x, z, 1, 1, NORTH if z == 73 else SOUTH, 2.6)
    B.decorate(F, dict(dorm=['hazmat_hang', 'coat', 'bin'], garden=[], film=['palm', 'palm', 'coat', 'vending', 'cooler', 'cartons'], clinic=['cabinet', 'cabinet', 'cart', 'cart', 'specimen', 'specimen', 'hazmat', 'bin', 'tank', 'firstaid'], baths=['mop', 'cart', 'bin', 'hazmat_hang', 'cabinet'], passage=['hazmat_hang', 'hazmat_sit', 'seat', 'seat', 'seat', 'barrel', 'cart', 'crates', 'firehose', 'extinguisher', 'cartons', 'trolley', 'bin', 'spool', 'barrel'],
                       visit=['palm', 'cooler', 'tv', 'snake', 'floorlamp'], ncor=['seat', 'seat', 'seat', 'seat', 'palm', 'snake', 'firehose', 'bin', 'cooler', 'extinguisher', 'whiteboard', 'cart', 'ficus', 'coat', 'tv'], eat=['vending', 'cooler', 'bin', 'palm'], sport=['pingpong', 'dumbbells', 'punchbag', 'treadmill', 'treadmill', 'cooler'],
                       klass=['cabinet', 'cabinet', 'snake', 'coat'], wash=['bin', 'mop', 'cartons', 'cartons', 'trolley'], viv=['cart', 'cabinet', 'labtable', 'barrel', 'bin'], freeze=['tank', 'tank', 'specimen', 'specimen', 'crates', 'cart', 'hazmat'], post=['hazmat', 'cabinet', 'cabinet', 'cooler', 'armchair', 'coat'], motor=['barrel', 'spool', 'extinguisher', 'crates', 'trolley'],
                       prep=['cart', 'drip', 'hazmat_hang', 'bin'], wait=['seat', 'seat', 'seat', 'seat', 'seat', 'seat', 'tv', 'cooler', 'vending', 'firehose', 'bin', 'whiteboard', 'floorlamp', 'snake', 'palm'], svc=[], store=['crates', 'cartons', 'mop'], exam1=['cabinet', 'cart', 'labtable'], exam2=['cabinet', 'specimen', 'labtable'], exam3=['cabinet', 'coat', 'labtable'],
                       power=['tank', 'tank', 'spool', 'barrel', 'extinguisher', 'hazmat', 'crates', 'trolley'], mess=['vending', 'cooler', 'coffee', 'palm', 'bin', 'tv'], bunk=['coat', 'cabinet', 'floorlamp', 'armchair', 'snake'], wc=['bin', 'mop'], chem=['barrel', 'barrel', 'barrel', 'tank', 'tank', 'hazmat', 'crates', 'pallet'], comp=['spool', 'extinguisher', 'cart'], gallery=['hazmat', 'hazmat_hang', 'firehose', 'seat', 'seat', 'extinguisher', 'bin', 'barrel'], ante=['hazmat', 'hazmat_hang', 'extinguisher', 'tank'], morgue=['specimen', 'specimen', 'cart', 'cabinet', 'bin'],
                       dress=['bin', 'mop', 'hazmat_hang'], south=['cabinet', 'cart', 'firehose', 'ficus', 'bin', 'seat', 'seat', 'copier', 'extinguisher', 'firehose', 'seat', 'seat', 'seat', 'palm', 'extinguisher', 'cooler', 'bin', 'snake', 'cartons'], rest=['tv', 'armchair', 'armchair', 'coffee', 'cooler', 'coat', 'floorlamp'],
                       view=['whiteboard', 'server', 'cabinet', 'cabinet', 'coat', 'specimen'], office=['cabinet', 'cabinet', 'specimen', 'floorlamp', 'armchair', 'palm', 'coat'], meet=['whiteboard', 'palm', 'coffee', 'floorlamp', 'snake']), keep)

    # таблички над проёмами
    for n, (x1, z1, x2, z2), ax, mech in DOORS:
        cx, cz = (x1 + x2 + 1) / 2, (z1 + z2 + 1) / 2
        for x, z, f, to in (((cx, z1 - .06, NORTH, (int(cx), z2 + 1)), (cx, z2 + 1.06, SOUTH, (int(cx), z1 - 1))) if ax == 'y' else ((x1 - .06, cz, WEST, (x2 + 1, int(cz))), (x2 + 1.06, cz, EAST, (x1 - 1, int(cz))))):
            t = F.room.get(to)
            if t and (n, t) not in (('stairs|lock', 'lock'), ('lobby|lift2', 'lift2'), ('ante|hall', 'hall')): F.label(x, 4.5, z, f, R[t]['name'], h=.4, bg='#15191d')
    F.spawn = [174.5, 1, 4.5, WEST]
    return F
