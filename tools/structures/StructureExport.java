package dev.moggers.abyss;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.lang.reflect.Proxy;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.zip.GZIPOutputStream;
import org.bukkit.Material;
import org.bukkit.World;
import org.bukkit.block.Block;

/**
 * Выгрузка построек плагина MoggersAbyss для вкладки «Структуры» редактора (Mobs Editor).
 * Блоки берутся из настоящих генераторов плагина, без сервера. Компилируется вместе с исходниками
 * MoggersAbyss (пакет dev.moggers.abyss), запускается из tools/structures/build.py.
 *
 * Файл варианта (gzip): "MST1", uint32 длина JSON, JSON {"palette":[...]}, затем n и массивы
 * int16 x[n], y[n], z[n], uint16 p[n] (little endian). Координаты: x, z от центра, y от низа.
 */
public final class StructureExport {
    private static Path out;
    private static final List<Map<String, Object>> structures = new ArrayList<>();
    private static final Set<String> blockNames = new TreeSet<>();
    private static Map<String, Object> current;
    private static Map<String, Object> lang = Map.of();

    /** Блоки в локальных координатах. */
    static final class Scene {
        final HashMap<Long, String> blocks = new HashMap<>();
        static long key(int x, int y, int z) { return ((long) (x + 2_000_000) << 42) | ((long) (y + 2048) << 21) | (z + 1_000_000); }
        void put(int x, int y, int z, Material m, String state) {
            if (m == null || m == Material.AIR || m == Material.CAVE_AIR || m == Material.VOID_AIR) { blocks.remove(key(x, y, z)); return; }
            putRaw(x, y, z, state != null ? state : m.name().toLowerCase(Locale.ROOT));
        }
        void putRaw(int x, int y, int z, String value) {
            if (value == null) { blocks.remove(key(x, y, z)); return; }
            String v = value.replace("minecraft:", "");
            String name = v.contains("[") ? v.substring(0, v.indexOf('[')) : v;
            if (name.equals("air") || name.equals("cave_air") || name.equals("void_air")) { blocks.remove(key(x, y, z)); return; }
            blocks.put(key(x, y, z), v);
        }
    }

    public static void main(String[] args) throws Exception {
        out = Path.of(args[0]);
        Path resources = Path.of(args[1]);
        Files.createDirectories(out);
        try (var in = Files.newBufferedReader(resources.resolve("lang/ru.yml"), StandardCharsets.UTF_8)) {
            lang = new org.yaml.snakeyaml.Yaml().load(in);
        }
        long t = System.currentTimeMillis();
        if (want("village")) village();
        if (want("graveyard")) graveyard();
        if (want("mine")) mine();
        if (want("mineRooms")) mineRooms();
        if (want("station")) station();
        if (want("altar")) altar();
        if (want("gateway")) gateway();
        if (want("mushrooms")) mushrooms();
        if (want("ward")) ward();
        if (want("forge")) forge();
        if (want("archive")) archive();
        if (want("landmarks")) landmarks();
        writeIndex();
        System.out.println("Done in " + (System.currentTimeMillis() - t) / 1000 + " s");
    }

    @SuppressWarnings("unchecked")
    static String ru(String path, String fallback) {
        Object node = lang;
        for (String part : path.split("\\.")) {
            if (!(node instanceof Map<?, ?> m)) return fallback;
            node = ((Map<String, Object>) m).get(part);
        }
        return node instanceof String s ? s : fallback;
    }

    /** -Donly=village,gateway — выгрузить только эти разделы (для отладки; index.json тогда неполный). */
    static boolean want(String section) {
        String only = System.getProperty("only", "");
        return only.isEmpty() || Arrays.asList(only.split(",")).contains(section);
    }

    static String enumKey(Enum<?> e) { return e.name().toLowerCase(Locale.ROOT).replace('_', '-'); }

    // ---------- структуры ----------
    static void village() throws IOException {
        structure("village", "Древняя деревня", "AncientVillage, AncientVillagePlan, AncientVillageRenderer",
                "Древние глубины (ancient_depths), пол нижнего яруса. Не больше одной на клетку 960×960 блоков, шанс около 72 %. "
                        + "Нужен ровный пол (перепад не больше 18) и не меньше 48 блоков до потолка. Поиск: /abyss locate village.",
                "8 планировок и вариант «скалковые руины»: рельеф, дома гильдий, дворы, рынки, площадь.");
        long worldSeed = -7111687105058288053L;
        var base = AncientVillage.locate(worldSeed, 0, 0).getFirst();
        var wanted = new LinkedHashMap<String, Long>();
        for (long seed = 1; seed < 4096 && wanted.size() < AncientVillagePlan.Layout.values().length + 1; seed++) {
            var p = AncientVillagePlan.create(seed);
            String k = p.variant == AncientVillagePlan.Variant.SCULK_RUINS ? "SCULK_RUINS" : p.layout.name();
            wanted.putIfAbsent(k, seed);
        }
        for (var e : wanted.entrySet()) {
            var site = new AncientVillage.Site(base.x(), base.y(), base.z(), 0, e.getValue(), base.worldSeed());
            var plan = site.plan();
            var s = new Scene();
            for (int u = -112; u <= 112; u++) for (int v = -112; v <= 112; v++) {
                int h = plan.ground.natural(u, v);
                var p = site.point(u, 0, v);
                boolean sculk = AbyssGenerator.sculkAt(site.worldSeed(), p.x(), p.z(), AbyssRegions.at(site.worldSeed(), p.x(), p.z()));
                for (int y = Math.min(h - 2, plan.floor(u, v) - 2); y <= h; y++)
                    s.put(u, y, v, y == h && sculk ? Material.SCULK : Material.DEEPSLATE, null);
            }
            AncientVillageRenderer.draw(site, (x, y, z, m, st) -> {
                var p = site.local(x, y, z);
                s.put(p.x(), p.y(), p.z(), m, st);
            }, null, null, null, null);
            String title = e.getKey().equals("SCULK_RUINS") ? "Скалковые руины (" + villageTitle(plan.layout).toLowerCase(Locale.ROOT) + ")"
                    : villageTitle(plan.layout);
            variant(e.getKey().toLowerCase(Locale.ROOT), title, "сид планировки " + e.getValue() + ", " + plan.buildings.size() + " домов", s);
        }
    }

    static String villageTitle(AncientVillagePlan.Layout l) {
        return switch (l.name()) {
            case "RING" -> "Кольцо"; case "CRESCENT" -> "Полумесяц"; case "ARTISAN_SPINE" -> "Улица ремесленников";
            case "TERRACE_FAN" -> "Веер террас"; case "TWIN_SQUARES" -> "Две площади"; case "COURTYARDS" -> "Дворы";
            case "SPIRAL" -> "Спираль"; case "CROSSROADS" -> "Перекрёсток";
            default -> l.name().toLowerCase(Locale.ROOT);
        };
    }

    static void graveyard() throws IOException {
        structure("graveyard", "Кладбище хранителей", "GuardianGraveyard, GuardianCrypt",
                "Скалковые пустоши (sculk_wastes), пол нижнего яруса. Клетка 384×384, шанс 45 %; ровная площадка (перепад не больше 12), "
                        + "не меньше 22 блоков до потолка. Под кладбищем — склеп из шести комнат. Поиск: /abyss locate graveyard.",
                "4 варианта кладбища с рельефом и склепом и 9 центральных построек (центр выбирается отдельно).");
        var samples = GuardianGraveyardTest.samples();
        for (var sample : samples) {
            var site = new GuardianGraveyard.Site(sample.x(), sample.y(), sample.z(), sample.variant(), 0,
                    sample.cryptFloor(), sample.detailSeed(), sample.worldSeed());
            var s = new Scene();
            for (int u = -GuardianGraveyard.REACH; u <= GuardianGraveyard.REACH; u++)
                for (int v = -GuardianGraveyard.REACH; v <= GuardianGraveyard.REACH; v++) {
                    var p = site.point(u, 0, v);
                    int floor = AbyssGenerator.lowerHeight(site.worldSeed(), p.x(), p.z());
                    for (int y = site.cryptFloor() - 3; y <= floor; y++)
                        s.put(p.x() - site.x(), y - site.y(), p.z() - site.z(), y == floor ? Material.SCULK : Material.DEEPSLATE, null);
                }
            GuardianGraveyard.draw(site, (x, y, z, m, st) -> s.put(x - site.x(), y - site.y(), z - site.z(), m, st));
            var v = site.variant();
            variant("v_" + v.name().toLowerCase(Locale.ROOT), ru("graveyard.variant." + enumKey(v), v.name()),
                    v.graves + " могил, радиус " + v.radiusX + "×" + v.radiusZ + ", центр: " + ru("graveyard.centerpiece." + enumKey(site.centerpiece()), ""), s);
        }
        var sample = samples.getFirst();
        for (int i = 0; i < GuardianGraveyard.Centerpiece.values().length; i++) {
            var site = new GuardianGraveyard.Site(sample.x(), sample.y(), sample.z(), sample.variant(), 0,
                    sample.cryptFloor(), i, sample.worldSeed());
            var s = new Scene();
            GuardianGraveyard.draw(site, (x, y, z, m, st) -> {
                int u = x - site.x(), v = z - site.z(), h = y - site.y();
                if (Math.abs(u) > 11 || Math.abs(v) > 11 || h < -1 || h > 16) return;
                s.put(u, h, v, m, st);
            });
            var c = site.centerpiece();
            variant("c_" + c.name().toLowerCase(Locale.ROOT), "Центр: " + ru("graveyard.centerpiece." + enumKey(c), c.name()),
                    "центральная постройка, вырезка 23×23", s);
        }
    }

    static final Map<Long, Scene> mineScenes = new HashMap<>();
    static Scene mineScene(long seed) {
        return mineScenes.computeIfAbsent(seed, sd -> {
            var site = new AbandonedMine.Site(0, 150, 0, 0, sd, 42);
            var s = new Scene();
            AbandonedMine.draw(site, (x, y, z, m, st) -> s.put(x, y - 150, z, m, st));
            return s;
        });
    }

    static void mine() throws IOException {
        structure("mine", "Заброшенная шахта", "AbandonedMine, MinePlan, MineRenderer, MineSecrets, RoomAdventureRenderer",
                "Верхний каменный слой (потолок Бездны) над Древними глубинами, Тихими пещерами и Скалковым лесом, на высоте от 127. "
                        + "Клетка 640×640, шанс 65 %; устье штольни выходит из скалы. Поиск: /abyss locate mine.",
                "5 планировок: три уровня штолен, комнаты, тайники, ловушки, обходные ходы. Порода скрыта — включите «Порода».");
        var found = new LinkedHashMap<MinePlan.Layout, Long>();
        for (long seed = 0; found.size() < MinePlan.Layout.values().length && seed < 10_000; seed++)
            found.putIfAbsent(AbandonedMine.plan(seed).layout, seed);
        for (var e : found.entrySet()) {
            var plan = AbandonedMine.plan(e.getValue());
            variant(e.getKey().name().toLowerCase(Locale.ROOT), ru("mine.layout." + enumKey(e.getKey()), e.getKey().name()),
                    "сид " + e.getValue() + ", " + plan.rooms.size() + " комнат, " + plan.caches.size() + " тайников", mineScene(e.getValue()));
        }
    }

    static final Map<String, String> THEMES = Map.ofEntries(
            Map.entry("ROOT_GARDEN", "Корневой сад"), Map.entry("MUSHROOM_GROVE", "Грибная роща"), Map.entry("FLOODED_GARDEN", "Затопленный сад"),
            Map.entry("MOSS_NURSERY", "Моховой питомник"), Map.entry("HANGING_GARDEN", "Висячий сад"), Map.entry("WORKSHOP", "Мастерская"),
            Map.entry("FORGE", "Кузня"), Map.entry("LOADING_DOCK", "Погрузочный док"), Map.entry("ORE_SORTER", "Сортировка руды"),
            Map.entry("PUMP_ROOM", "Насосная"), Map.entry("STOREHOUSE", "Склад"), Map.entry("BUNKROOM", "Спальня шахтёров"),
            Map.entry("MESS_HALL", "Столовая"), Map.entry("CARTOGRAPHER", "Картограф"), Map.entry("INFIRMARY", "Лазарет"),
            Map.entry("COLLAPSED_HALL", "Обрушенный зал"), Map.entry("BROKEN_BRIDGE", "Сломанный мост"), Map.entry("OLD_SHRINE", "Старое святилище"),
            Map.entry("SCULK_NEST", "Скалковое гнездо"), Map.entry("EXPLOSIVES", "Склад взрывчатки"), Map.entry("ARCHIVE", "Архив"),
            Map.entry("VAULT", "Хранилище"), Map.entry("CRYSTAL_GROTTO", "Кристальный грот"), Map.entry("CREEPER_DEN", "Логово криперов"),
            Map.entry("ROOT_SANCTUM", "Корневое святилище"));

    static void mineRooms() throws IOException {
        structure("rooms", "Комнаты шахт", "MinePlan.Theme, MineRenderer",
                "Внутри заброшенных шахт: у каждой комнаты своя тема. Тема и форма (прямоугольник, ромб, овал) выбираются по сиду шахты.",
                "25 тем комнат, каждая — вырезка из настоящей шахты с соседними штольнями.");
        var found = new LinkedHashMap<MinePlan.Theme, long[]>();
        for (long seed = 0; found.size() < MinePlan.Theme.values().length && seed < 400; seed++) {
            var plan = AbandonedMine.plan(seed);
            for (var r : plan.rooms) found.putIfAbsent(r.theme(), new long[]{seed, r.id()});
        }
        for (var theme : MinePlan.Theme.values()) {
            long[] at = found.get(theme);
            if (at == null) { System.out.println("  no room for " + theme); continue; }
            var plan = AbandonedMine.plan(at[0]);
            var room = plan.rooms.stream().filter(r -> r.id() == at[1]).findFirst().orElseThrow();
            var full = mineScene(at[0]);
            var s = new Scene();
            int pad = 2;
            for (var e : full.blocks.entrySet()) {
                long k = e.getKey();
                int x = (int) (k >>> 42) - 2_000_000, y = (int) ((k >>> 21) & 0x1FFFFF) - 2048, z = (int) (k & 0x1FFFFF) - 1_000_000;
                if (x < room.minU() - pad || x > room.maxU() + pad || z < room.minV() - pad || z > room.maxV() + pad) continue;
                if (y < room.floor() - 2 || y > room.floor() + room.height() + 2) continue;
                s.blocks.put(k, e.getValue());
            }
            String shape = room.shape() == 1 ? "ромб" : room.shape() == 2 ? "овал" : "прямоугольник";
            variant(theme.name().toLowerCase(Locale.ROOT), THEMES.getOrDefault(theme.name(), theme.name()),
                    (2 * room.rx() + 1) + "×" + (2 * room.rz() + 1) + ", высота " + room.height() + ", " + shape + ", уровень " + (room.level() + 1)
                            + ", шахта с сидом " + at[0], s);
        }
    }

    static void tower() throws IOException {
        structure("tower", "Корпоративная башня", "CorporateTower, CorporateTowerBlueprint, CorporateTowerPlan",
                "Одна на мир: в центре Бездны (x 0, z 0) на полу нижнего яруса; строится сама при запуске сервера (corporate-tower.enabled). "
                        + "Вход с юга (z 42), три замка-печати у входа, призыв босса у ядра на вершине. Комнаты зависят от сида мира.",
                "Башня целиком по чертежу генератора для разных сидов мира.");
        var seen = new HashSet<Integer>();
        for (long seed : new long[]{73, 1, 2, 3, 4, 5, 6}) {
            if (seen.size() >= 2) break;
            var bp = CorporateTowerBlueprint.at(seed);
            var s = new Scene();
            for (int x = -36; x <= 36; x++) for (int z = -36; z <= 58; z++) for (int y = -12; y <= 169; y++) {
                var v = bp.voxel(x, y, z);
                if (v == null || v.material() == Material.AIR) continue;
                s.put(x, y, z, v.material(), v.state());
            }
            if (!seen.add(s.blocks.hashCode())) continue;
            variant("seed_" + seed, "Сид мира " + seed, bp.plan.rooms.size() + " помещений, " + CorporateTowerPlan.LEVELS + " уровней", s);
        }
    }

    static void station() throws IOException {
        structure("station", "Станция «Узел»", "StationModel, StationBlueprint, StationSites (station/*.json.gz, blocks.bin.gz)",
                "Эхо-пропасть (echo_chasm), ровный пол. Не больше одной на клетку 1024×1024, шанс 60 %; перепад пола не больше 4, "
                        + "не меньше 48 блоков над двором. Поиск: /abyss locate station.",
                "Корпус по чертежу, навигационная разметка и внешний двор с забором и фасадами, как ставит генератор.");
        var model = StationModel.get();
        var s = new Scene();
        for (int y = model.y0; y < model.y0 + model.height; y++)
            for (int z = model.z0; z < model.z0 + model.depth; z++)
                for (int x = model.x0; x < model.x0 + model.width; x++) {
                    int id = model.stateId(x, y, z);
                    if (id <= 0 || model.airId(id)) continue;
                    s.putRaw(x, y, z, model.palette[id]);
                }
        variant("station", "Станция целиком", "корпус, разметка и двор; табличек: " + model.plates.size(), s);
    }

    /** Повторяет AncientAltar.build: тот строит прямо в мире Bukkit (таблички, печати-раздатчики). */
    static void altar() throws IOException {
        structure("altar", "Древний алтарь", "AncientAltar, AncientSeals",
                "В мире не генерируется: команда /abyss altar [new] строит тестовый алтарь в пустом месте (x 128 + 64·n, z 128) "
                        + "и выдаёт ключи. Три печати у стены — замки для ключей, вставленные ключи призывают босса.",
                "Ромбическая площадка 17×17 со стеной печатей. Блоки повторены из AncientAltar.build; печати — раздатчики с моделью из ресурспака.");
        var s = new Scene();
        Material[] stones = {Material.DEEPSLATE_TILES, Material.POLISHED_BLACKSTONE_BRICKS, Material.CRACKED_DEEPSLATE_TILES, Material.DEEPSLATE_BRICKS};
        for (int dx = -8; dx <= 8; dx++) for (int dz = -8; dz <= 8; dz++) if (Math.abs(dx) + Math.abs(dz) <= 14) {
            s.put(dx, -1, dz, Material.COBBLED_DEEPSLATE, null);
            boolean ring = Math.max(Math.abs(dx), Math.abs(dz)) == 6;
            s.put(dx, 0, dz, ring ? Material.POLISHED_BASALT : stones[Math.floorMod(dx * 17 + dz * 29, stones.length)], null);
            boolean edge = Math.max(Math.abs(dx), Math.abs(dz)) == 8 || Math.abs(dx) + Math.abs(dz) == 14;
            if (edge && !(dz == 8 && Math.abs(dx) <= 2)) s.put(dx, 1, dz, Material.DEEPSLATE_TILE_SLAB, null);
        }
        for (int dx = -5; dx <= 5; dx++) for (int dy = 1; dy <= 4; dy++)
            s.put(dx, dy, -6, Math.floorMod(dx + dy, 5) == 0 ? Material.CRACKED_POLISHED_BLACKSTONE_BRICKS : Material.POLISHED_BLACKSTONE_BRICKS, null);
        for (int dx : new int[]{-6, 6}) for (int dz : new int[]{-5, 5}) {
            int height = dz < 0 ? 6 : 4;
            for (int dy = 1; dy <= height; dy++) s.put(dx, dy, dz, dy == height ? Material.CHISELED_POLISHED_BLACKSTONE : Material.POLISHED_BASALT, null);
            if (dz > 0) s.put(dx, height + 1, dz, Material.SOUL_LANTERN, null);
        }
        for (int i = 0; i < 3; i++) {
            int dx = (i - 1) * 3;
            s.put(dx, 1, -5, Material.CHISELED_POLISHED_BLACKSTONE, null);
            s.put(dx, 3, -5, Material.DEEPSLATE_TILE_SLAB, null);
            s.putRaw(dx, 2, -5, "dropper[facing=south,triggered=false]");
            s.put(dx, 4, -6, i == 0 ? Material.OXIDIZED_COPPER : i == 1 ? Material.CUT_COPPER : Material.CRYING_OBSIDIAN, null);
        }
        for (int dx : new int[]{-4, 4}) for (int dz : new int[]{-2, 3}) s.putRaw(dx, 1, dz, "black_candle[candles=3,lit=true,waterlogged=false]");
        for (int dx = -2; dx <= 2; dx++) for (int dz = -2; dz <= 2; dz++)
            s.put(dx, 0, dz, Math.abs(dx) == 2 || Math.abs(dz) == 2 ? Material.OXIDIZED_CUT_COPPER : Material.POLISHED_BLACKSTONE, null);
        s.put(0, 0, 0, Material.CHISELED_DEEPSLATE, null);
        s.put(-4, 1, 6, Material.POLISHED_BLACKSTONE_BRICKS, null);
        s.putRaw(-4, 1, 7, "oak_wall_sign[facing=south,waterlogged=false]");
        variant("altar", "Алтарь", "три печати: голубая, янтарная, фиолетовая", s);
    }

    /** Настоящий GatewayBuilder.build в поддельном мире: рельеф с перепадом, чтобы была видна подсыпка. */
    static void gateway() throws Exception {
        structure("gateway", "Обратный портал", "GatewayBuilder, GatewayDungeon, PortalFrame",
                "В Бездне, когда игрок впервые проходит через рамку портала в центре Древнего города (22×8 из укреплённого глубинного сланца): "
                        + "рамка того же размера ставится рядом с теми же x/z на ровном полу, не ближе 28 блоков к другой.",
                "Рамка 22×8 из укреплённого глубинного сланца в аванпосте (GatewayDungeon): зал с галереями, балками и башенками по углам, кладовая, караульная у выхода и туннель наверх; подсыпка и подходы со ступенями.");
        for (var axis : PortalFrame.Axis.values()) {
            var blocks = new HashMap<Long, Object>();
            fakeServer();
            java.util.function.IntBinaryOperator ground = (x, z) -> 10 + (int) Math.round(1.6 * Math.sin(x * 0.45) + 1.3 * Math.cos(z * 0.6));
            UUID uid = UUID.nameUUIDFromBytes("gateway".getBytes());
            World[] world = new World[1];
            world[0] = (World) Proxy.newProxyInstance(World.class.getClassLoader(), new Class<?>[]{World.class}, (p, m, a) -> switch (m.getName()) {
                case "getUID" -> uid;
                case "getMinHeight" -> -64;
                case "getMaxHeight" -> 320;
                case "getHighestBlockYAt" -> {
                    int x = (Integer) a[0], z = (Integer) a[1];
                    int top = ground.applyAsInt(x, z);
                    for (int y = top + 1; y < 60; y++) if (blocks.containsKey(Scene.key(x, y, z))) top = y;
                    yield top;
                }
                case "getBlockAt" -> block(blocks, ground, (Integer) a[0], (Integer) a[1], (Integer) a[2]);
                case "getChunkAt" -> fake(org.bukkit.Chunk.class, (cp, cm, ca) -> cm.getName().equals("getPersistentDataContainer")
                        ? fake(org.bukkit.persistence.PersistentDataContainer.class, (dp, dm, da) -> null) : null);
                case "hashCode" -> 1;
                case "equals" -> p == a[0];
                case "toString" -> "fake-world";
                default -> throw new UnsupportedOperationException("World." + m.getName());
            });
            var builder = new GatewayBuilder(world[0], null);
            var frame = new PortalFrame(uid, 0, 0, 0, axis);
            int high = Integer.MIN_VALUE;
            for (int along = -1; along <= PortalFrame.WIDTH; along++) for (int n = -3; n <= 3; n++) {
                int x = frame.blockX(along) + (axis == PortalFrame.Axis.Z ? n : 0), z = frame.blockZ(along) + (axis == PortalFrame.Axis.X ? n : 0);
                high = Math.max(high, ground.applyAsInt(x, z));
            }
            int floor = high + 1;
            frame = new PortalFrame(uid, 0, floor + 1, 0, axis);
            var build = GatewayBuilder.class.getDeclaredMethod("build", PortalFrame.class, int.class);
            build.setAccessible(true);
            build.invoke(builder, frame, floor);
            var s = new Scene();
            for (int x = -6; x <= 27; x++) for (int z = -6; z <= 27; z++) {
                if (axis == PortalFrame.Axis.X ? (z < -6 || z > 6) : (x < -6 || x > 6)) continue;
                int g = ground.applyAsInt(x, z);
                for (int y = g - 2; y <= g; y++) s.put(x, y, z, y == g ? Material.SCULK : Material.DEEPSLATE, null);
            }
            for (var e : blocks.entrySet()) {
                long k = e.getKey();
                int bx = (int) (k >>> 42) - 2_000_000, by = (int) ((k >>> 21) & 0x1FFFFF) - 2048, bz = (int) (k & 0x1FFFFF) - 1_000_000;
                if (e.getValue() instanceof Material m) s.put(bx, by, bz, m, null); else s.putRaw(bx, by, bz, (String) e.getValue());
            }
            if (axis == PortalFrame.Axis.X) variant("x", "Рамка вдоль X", "как её ставит GatewayBuilder.build на неровном полу", s);
            else variant("z", "Рамка вдоль Z", "та же рамка, повернутая на 90°", s);
        }
    }

    static Block block(Map<Long, Object> blocks, java.util.function.IntBinaryOperator ground, int x, int y, int z) {
        java.util.function.Supplier<Material> type = () -> {
            Object v = blocks.get(Scene.key(x, y, z));
            if (v == null) return y <= ground.applyAsInt(x, z) ? Material.DEEPSLATE : Material.AIR;
            if (v instanceof Material m) return m;
            String n = nameOf(((String) v).replace("minecraft:", ""));
            Material m = Material.matchMaterial(n);
            return m != null ? m : Material.STONE;
        };
        return (Block) Proxy.newProxyInstance(Block.class.getClassLoader(), new Class<?>[]{Block.class}, (p, m, a) -> switch (m.getName()) {
            case "getType" -> type.get();
            case "isLiquid" -> type.get() == Material.WATER || type.get() == Material.LAVA;
            case "isEmpty" -> type.get().isAir();
            case "setType" -> { blocks.put(Scene.key(x, y, z), (Material) a[0]); yield null; }
            case "setBlockData" -> { blocks.put(Scene.key(x, y, z), ((org.bukkit.block.data.BlockData) a[0]).getAsString()); yield null; }
            case "getX" -> x;
            case "getY" -> y;
            case "getZ" -> z;
            case "hashCode" -> Objects.hash(x, y, z);
            case "equals" -> p == a[0];
            case "toString" -> "block " + x + " " + y + " " + z;
            default -> throw new UnsupportedOperationException("Block." + m.getName());
        });
    }

    @SuppressWarnings("unchecked")
    static <T> T fake(Class<T> type, java.lang.reflect.InvocationHandler h) {
        return (T) Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[]{type}, (p, m, a) -> switch (m.getName()) {
            case "hashCode" -> System.identityHashCode(p);
            case "equals" -> p == a[0];
            case "toString" -> "fake " + type.getSimpleName();
            default -> h.invoke(p, m, a);
        });
    }

    /** Сервер-заглушка для Bukkit.createBlockData и getPluginManager (портал с аванпостом зовёт их при постройке). */
    static void fakeServer() {
        if (org.bukkit.Bukkit.getServer() != null) return;
        var plugins = fake(org.bukkit.plugin.PluginManager.class, (p, m, a) -> m.getReturnType() == boolean.class ? false : null);
        var logger = java.util.logging.Logger.getLogger("fake-server");
        // поле напрямую: Bukkit.setServer печатает версию сборки и падает без настоящего сервера
        org.bukkit.Server server = fake(org.bukkit.Server.class, (p, m, a) -> switch (m.getName()) {
            case "getLogger" -> logger;
            case "getPluginManager" -> plugins;
            case "getName", "getVersion", "getBukkitVersion" -> "fake";
            case "createBlockData" -> {
                if (a.length != 1 || !(a[0] instanceof String data)) throw new UnsupportedOperationException("Server.createBlockData");
                String full = data.contains(":") ? data : "minecraft:" + data;
                yield fake(org.bukkit.block.data.BlockData.class, (bp, bm, ba) -> switch (bm.getName()) {
                    case "getAsString" -> full;
                    case "getMaterial" -> Material.matchMaterial(nameOf(full.replace("minecraft:", "")));
                    default -> throw new UnsupportedOperationException("BlockData." + bm.getName());
                });
            }
            default -> throw new UnsupportedOperationException("Server." + m.getName());
        });
        try {
            var f = org.bukkit.Bukkit.class.getDeclaredField("server");
            f.setAccessible(true);
            f.set(null, server);
        } catch (ReflectiveOperationException e) { throw new IllegalStateException(e); }
    }

    /**
     * Реестры без сервера: Material.isSolid() и isAir() спрашивают BlockType из реестра блоков. build.py прописывает
     * этот класс в META-INF/services раньше MockBukkit. Твёрдость — по имени блока, этого хватает подсыпке портала.
     */
    public static final class FakeRegistries implements io.papermc.paper.registry.RegistryAccess {
        static final java.util.regex.Pattern SOFT = java.util.regex.Pattern.compile(
                "air$|^water$|^lava$|torch|flower|grass$|fern|vine|sapling|carpet|rail|button|lever|sign|banner|plate|lichen|"
                        + "vein|roots|sprout|mushroom$|cobweb|ladder|^snow$|bush|wheat|carrots|potatoes|kelp|seagrass|"
                        + "redstone_wire|tripwire|string|fire$|^light$|petals|dripleaf_stem");
        @Override public <T extends org.bukkit.Keyed> org.bukkit.Registry<T> getRegistry(Class<T> type) { return registry(type == org.bukkit.block.BlockType.class); }
        @Override public <T extends org.bukkit.Keyed> org.bukkit.Registry<T> getRegistry(io.papermc.paper.registry.RegistryKey<T> key) {
            return registry(key.key().value().equals("block"));
        }
        @SuppressWarnings("unchecked")
        static <T extends org.bukkit.Keyed> org.bukkit.Registry<T> registry(boolean blocks) {
            return fake(org.bukkit.Registry.class, (p, m, a) -> {
                if (blocks && a != null && a.length == 1 && a[0] instanceof org.bukkit.NamespacedKey k && m.getName().startsWith("get")) return blockType(k);
                if (m.getName().equals("iterator")) return java.util.Collections.emptyIterator();
                if (m.getName().equals("stream")) return java.util.stream.Stream.empty();
                return m.getReturnType() == boolean.class ? false : m.getReturnType() == int.class ? 0 : null;
            });
        }
        static org.bukkit.block.BlockType blockType(org.bukkit.NamespacedKey key) {
            String n = key.getKey();
            return fake(org.bukkit.block.BlockType.class, (p, m, a) -> switch (m.getName()) {
                case "isAir" -> n.endsWith("air");
                case "isSolid", "isOccluding", "isCollidable" -> !SOFT.matcher(n).find();
                case "getKey", "key" -> key;
                default -> m.getReturnType() == boolean.class ? false : m.getReturnType() == int.class ? 0 : m.getReturnType() == float.class ? 0f : null;
            });
        }
    }

    static void mushrooms() throws IOException {
        structure("mushroom", "Гигантские грибы", "MushroomForest",
                "Скалковый лес (sculk_forest), пол нижнего яруса: сетка 28×28 блоков, в клетке не больше одного гриба.",
                "4 формы гигантских грибов скалкового леса.");
        long seed = -7111687105058288053L;
        var byVariant = new TreeMap<Integer, MushroomForest.Tree>();
        outer:
        for (int r = 0; r < 200; r++) for (int cx = -r; cx <= r; cx++) for (int cz = -r; cz <= r; cz++) {
            if (Math.max(Math.abs(cx), Math.abs(cz)) != r) continue;
            var t = MushroomForest.at(seed, cx, cz);
            if (t != null) byVariant.putIfAbsent(t.variant(), t);
            if (byVariant.size() == 4) break outer;
        }
        String[] titles = {"Высокий", "Широкий низкий", "С боковыми шляпками", "Наклонный"};
        for (var t : byVariant.values()) {
            var s = new Scene();
            int reach = t.radius() + 12;
            for (int x = t.x() - reach; x <= t.x() + reach; x++) for (int z = t.z() - reach; z <= t.z() + reach; z++)
                for (int y = t.baseY() - 1; y <= t.capY() + t.crest() + 6; y++) {
                    var m = MushroomForest.materialAt(seed, t, x, y, z);
                    if (m != null) s.put(x - t.x(), y - t.baseY(), z - t.z(), m, null);
                }
            variant("v" + t.variant(), titles[Math.min(t.variant(), 3)], "высота " + t.height() + ", радиус шляпки " + t.radius(), s);
        }
    }

    // ---------- подземелья и детали биомов (ветка abyss-dev) ----------
    /** Подземелье на ровном дне (dy 0 — пол Бездны) с породой вокруг до dy -5; всё выше cutAbove срезано. */
    static Scene dungeon(java.util.function.Consumer<StructureCanvas> draw, int cutAbove, long detailSeed) {
        var s = new Scene();
        var c = new StructureCanvas(0, 0, 0, 0, detailSeed, (u, v) -> 0);
        draw.accept(c);
        int[] box = {Integer.MAX_VALUE, Integer.MIN_VALUE, Integer.MAX_VALUE, Integer.MIN_VALUE};
        var air = new HashSet<Long>();
        c.flush((x, y, z, m, st) -> {
            if (y > cutAbove) return;
            if (m == Material.AIR) air.add(Scene.key(x, y, z));
            s.put(x, y, z, m, st);
            box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], z); box[3] = Math.max(box[3], z);
        });
        for (int x = box[0] - 2; x <= box[1] + 2; x++) for (int z = box[2] - 2; z <= box[3] + 2; z++)
            for (int y = -5; y <= 0; y++) {
                long k = Scene.key(x, y, z);
                if (s.blocks.containsKey(k) || air.contains(k)) continue;
                s.put(x, y, z, y == 0 ? Material.SCULK : Material.DEEPSLATE, null);
            }
        return s;
    }

    static void ward() throws IOException {
        structure("ward", "Изолятор", "IsolationWard, DungeonSites, DungeonLoot, DungeonEvents",
                "На дне Бездны: Sculk Wastes, Silent Caverns, Ancient Depths, Sculk Forest — одно место на клетку 704×704 блоков, "
                        + "шанс 0.5, на ровном открытом месте вдали от других построек.",
                "Полузаглублённая клиника за оградой: лобби, аптека, операционная, три палаты и кабинет с сейфом; из аптеки лестница в подвал — "
                        + "котельная, затопленная генераторная, архив, морг с ящиками и лаборатория с катализатором скалка в клетке. Добыча — припасы для тотемов.");
        variant("whole", "Целиком", "как стоит на дне Бездны", dungeon(IsolationWard::draw, 99, 9182736451L));
        variant("cut", "Без крыши", "срез над потолком", dungeon(IsolationWard::draw, IsolationWard.CEIL - 1, 9182736451L));
        variant("basement", "Подвал", "срез под полом первого этажа", dungeon(IsolationWard::draw, IsolationWard.FLOOR - 2, 9182736451L));
    }

    static void forge() throws IOException {
        structure("forge", "Кузня стража", "WardenForge, DungeonSites, DungeonLoot, DungeonEvents",
                "На дне Бездны: Ancient Depths, Silent Caverns, Sculk Wastes — одно место на клетку 960×960 блоков, шанс 0.55.",
                "Крепость с угловыми башнями: привратная с машикулями, зал с горном и каналами лавы под стеклом, арки, галереи над мастерскими, "
                        + "помост Стража и запечатанное хранилище с катализатором резонанса; под залом — нижний ярус с угольными бункерами, рудой, цистерной и корнем горна.");
        variant("whole", "Целиком", "как стоит на дне Бездны", dungeon(WardenForge::draw, 99, 9182736451L));
        variant("cut", "Разрез", "срез на высоте 5 блоков", dungeon(WardenForge::draw, 5, 9182736451L));
        variant("galleries", "Галереи", "срез над галереями", dungeon(WardenForge::draw, 8, 9182736451L));
        variant("undercroft", "Нижний ярус", "срез под полом зала", dungeon(WardenForge::draw, -2, 9182736451L));
    }

    static void archive() throws IOException {
        structure("archive", "Архив Хранителей", "ArchiveDungeon, ArchiveEvents, ArchiveNpcs, DungeonSites",
                "На дне Бездны: Silent Caverns, Ancient Depths, Sculk Wastes — одно место на клетку 1152×1152 блоков, шанс 0.6. "
                        + "Поиск: /abyss locate archive.",
                "Здание из трёх секций за железными воротами и хранилище за дверью из укреплённого сланца: читальный зал, "
                        + "хранилище с генератором и пультом, фонд с постаментами. В хранилище — янтарный ключ Хранителей.");
        variant("whole", "Целиком", "как стоит на дне Бездны", dungeon(ArchiveDungeon::draw, 99, 9182736451L));
        variant("cut", "Без крыши", "срез под крышей: видны все три секции", dungeon(ArchiveDungeon::draw, ArchiveDungeon.ROOF - 1, 9182736451L));
        variant("floor", "Пол", "срез на высоте 2 блоков: рычаги, гнёзда, постаменты", dungeon(ArchiveDungeon::draw, 2, 9182736451L));
    }

    static void landmarks() throws IOException {
        structure("landmarks", "Детали биомов", "AbyssLandmarks, AbyssLandmarkEffects, AbyssLandmarkLoot",
                "Между большими постройками, одна-две на биом; найти ближайшую — /abyss locate <деталь>.",
                "12 малых построек: рёбра великана, гнёзда, рощи сталагмитов, клети, эхо-камни, руины, лодки, кочки, деревья, гейзеры, метеориты.");
        long seed = 12345L;
        for (AbyssLandmarks.Kind kind : AbyssLandmarks.Kind.values()) {
            AbyssLandmarks.Site best = null;
            double bestScore = -1;
            int cells = 2400 / kind.grid;
            for (int cx = -cells; cx <= cells && bestScore < 0.8; cx++)
                for (int cz = -cells; cz <= cells && bestScore < 0.8; cz++) {
                    var site = AbyssLandmarks.site(kind, seed, cx, cz);
                    if (site == null) continue;
                    double score = NoiseField.hash01(site.detailSeed(), 0, 0, 0);
                    if (score > bestScore) { best = site; bestScore = score; }
                }
            if (best == null) continue;
            int aux = switch (kind) { case CAGES -> 24; case WRECK -> 2; case SCULK_TREE -> Math.max(15, best.aux()); default -> best.aux(); };
            var flat = new AbyssLandmarks.Site(kind, best.cellX(), best.cellZ(), 0, 0, 0, 0, aux, best.detailSeed(), seed);
            Scene s = dungeon(c -> AbyssLandmarks.draw(flat, c), 99, best.detailSeed());
            if (kind == AbyssLandmarks.Kind.WRECK || kind == AbyssLandmarks.Kind.HUMMOCK) {
                int r = kind.reach + 2;
                for (int x = -r; x <= r; x++) for (int z = -r; z <= r; z++)
                    for (int y = 1; y <= 2; y++)
                        if ((kind == AbyssLandmarks.Kind.WRECK || Math.hypot(x, z) > kind.reach - 0.5) && !s.blocks.containsKey(Scene.key(x, y, z)))
                            s.putRaw(x, y, z, "water");
            }
            if (kind == AbyssLandmarks.Kind.CAGES)
                for (int x = -8; x <= 8; x++) for (int z = -8; z <= 8; z++) s.put(x, 24, z, Material.BLACKSTONE, null);
            variant(kind.name().toLowerCase(Locale.ROOT), landmarkTitle(kind), landmarkNote(kind), s);
        }
    }

    static String landmarkTitle(AbyssLandmarks.Kind k) {
        return switch (k) {
            case RIBS -> "Рёбра великана"; case NEST -> "Скалковое гнездо"; case DRIPSTONE -> "Сталагмитовая роща";
            case WANDERER -> "Замерший путник"; case CAGES -> "Висячие клети"; case ECHO_STONE -> "Эхо-камень";
            case RUINS -> "Древние руины"; case WRECK -> "Затонувшая лодка"; case HUMMOCK -> "Болотная кочка";
            case SCULK_TREE -> "Скалковое дерево"; case GEYSER -> "Базальтовый гейзер"; case METEORITE -> "Остывший метеорит";
        };
    }

    static String landmarkNote(AbyssLandmarks.Kind k) {
        return switch (k) {
            case RIBS -> "Sculk Wastes: арки из костей, хребет и череп";
            case NEST -> "Sculk Wastes: яйца выпускают пауков и эхо-самородки";
            case DRIPSTONE -> "Silent Caverns: сталагмиты вокруг тихого озерца";
            case WANDERER -> "каверны, глубины, пустоши: костёр, бочка с запиской, стойка с бронёй (здесь не видна)";
            case CAGES -> "Echo Chasm: клети на цепях с потолка (цепи укорочены до 24 блоков)";
            case ECHO_STONE -> "Echo Chasm: ПКМ по магнетиту — эхо ведёт к закопанной бочке";
            case RUINS -> "Ancient Depths: колонны, статуя, подозрительный гравий, сундук";
            case WRECK -> "Drowned Mire: гнилой корпус, мачта, сваи, сундук под водой";
            case HUMMOCK -> "Drowned Mire: кочка из ила со скалковой травой и колокольчиками";
            case SCULK_TREE -> "Sculk Forest: ствол из искажённых гиф, кроны из скалка, коконы";
            case GEYSER -> "Void Deltas: каждые 8 с подбрасывает игрока вверх";
            case METEORITE -> "Void Deltas: кратер, ядро с сырым железом, позолоченным чернокаменем, эхо-рудой";
        };
    }

    // ---------- вывод ----------
    static void structure(String id, String title, String source, String where, String note) {
        current = new LinkedHashMap<>();
        current.put("id", id); current.put("title", title); current.put("source", source);
        current.put("where", where); current.put("note", note); current.put("variants", new ArrayList<Map<String, Object>>());
        structures.add(current);
        System.out.println("== " + title);
    }

    static String nameOf(String v) { return v.contains("[") ? v.substring(0, v.indexOf('[')) : v; }

    static final java.util.regex.Pattern NATURAL = java.util.regex.Pattern.compile(
            "^(stone|deepslate|tuff|andesite|diorite|granite|calcite|dirt|coarse_dirt|rooted_dirt|gravel|clay|"
                    + "smooth_basalt|basalt|blackstone|netherrack|sculk|coal_ore|iron_ore|copper_ore|deepslate_\\w+_ore)$");

    static final java.util.regex.Pattern NON_FULL = java.util.regex.Pattern.compile(
            "slab|stairs|wall|fence|pane|glass|door|carpet|lantern|torch|chain|candle|button|lever|sign|banner|rail|"
                    + "flower|sapling|grass$|^short_|^tall_|fern|vine|roots|sprout|leaves|pot|head|skull|plate|ladder|bars|"
                    + "rod|cobweb|mushroom$|lichen|vein|sensor|shrieker|catalyst_?$|bed$|anvil|campfire|chest|barrel_x|"
                    + "amethyst_cluster|bud$|pointed|dripleaf|moss_carpet|snow$|cake|bell|lectern|brewing|cauldron|hopper|"
                    + "grindstone|stonecutter|composter|scaffolding|frame|kelp|seagrass|coral|pickle|egg|light$|bush|crop|"
                    + "wheat|carrots|potatoes|beetroots|stem|azalea|cactus|bamboo|sugar_cane|end_rod|conduit|heavy_core|"
                    + "trial_spawner|vault$|spawner|water|lava|bubble|fire$|redstone_wire|repeater|comparator|tripwire|"
                    + "string|web|pressure|daylight|enchanting|table$|^big_|pitcher|torchflower|hanging|copper_grate|"
                    + "leaf_litter|petals|eyeblossom|creaking|resin_clump|ice$");

    @SuppressWarnings("unchecked")
    static void variant(String id, String title, String note, Scene s) throws IOException {
        var map = s.blocks;
        var keep = new ArrayList<int[]>();
        var palette = new LinkedHashMap<String, Integer>();
        var nonFull = new HashMap<String, Boolean>();
        int minX = Integer.MAX_VALUE, minY = Integer.MAX_VALUE, minZ = Integer.MAX_VALUE;
        int maxX = Integer.MIN_VALUE, maxY = Integer.MIN_VALUE, maxZ = Integer.MIN_VALUE;
        int[][] ds = {{1, 0, 0}, {-1, 0, 0}, {0, 1, 0}, {0, -1, 0}, {0, 0, 1}, {0, 0, -1}};
        for (var e : map.entrySet()) {
            long k = e.getKey();
            int x = (int) (k >>> 42) - 2_000_000, y = (int) ((k >>> 21) & 0x1FFFFF) - 2048, z = (int) (k & 0x1FFFFF) - 1_000_000;
            String name = nameOf(e.getValue());
            // Постройки сохраняются целиком (разрезы показывают сплошные стены); выбрасывается только скрытая порода.
            boolean visible = !NATURAL.matcher(name).find();
            if (!visible) for (int[] d : ds) {
                String n = map.get(Scene.key(x + d[0], y + d[1], z + d[2]));
                if (n == null || nonFull.computeIfAbsent(nameOf(n), q -> NON_FULL.matcher(q).find())) { visible = true; break; }
            }
            if (!visible) continue;
            int p = palette.computeIfAbsent(e.getValue(), v -> palette.size());
            keep.add(new int[]{x, y, z, p});
            minX = Math.min(minX, x); minY = Math.min(minY, y); minZ = Math.min(minZ, z);
            maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); maxZ = Math.max(maxZ, z);
        }
        int cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
        keep.sort(Comparator.<int[]>comparingInt(a -> a[1]).thenComparingInt(a -> a[0]).thenComparingInt(a -> a[2]));
        var json = new StringBuilder("{\"palette\":[");
        boolean f = true;
        for (var name : palette.keySet()) { if (!f) json.append(','); f = false; json.append(q(name)); blockNames.add(nameOf(name)); }
        json.append("]}");
        byte[] head = json.toString().getBytes(StandardCharsets.UTF_8);
        int n = keep.size();
        int headPad = (4 - head.length % 4) % 4;
        var buf = ByteBuffer.allocate(4 + 4 + head.length + headPad + 4 + n * 8).order(ByteOrder.LITTLE_ENDIAN);
        buf.put("MST1".getBytes(StandardCharsets.US_ASCII)).putInt(head.length).put(head);
        for (int i = 0; i < headPad; i++) buf.put((byte) ' ');
        buf.putInt(n);
        for (var b : keep) buf.putShort((short) (b[0] - cx));
        for (var b : keep) buf.putShort((short) (b[1] - minY));
        for (var b : keep) buf.putShort((short) (b[2] - cz));
        for (var b : keep) buf.putShort((short) b[3]);
        var bytes = new ByteArrayOutputStream();
        try (var gz = new GZIPOutputStream(bytes)) { gz.write(buf.array()); }
        String file = current.get("id") + "__" + id + ".bin";
        Files.write(out.resolve(file), bytes.toByteArray());
        var v = new LinkedHashMap<String, Object>();
        v.put("id", id); v.put("title", title); v.put("note", note); v.put("file", file); v.put("count", n);
        v.put("size", List.of(maxX - minX + 1, maxY - minY + 1, maxZ - minZ + 1));
        v.put("bytes", bytes.size());
        ((List<Map<String, Object>>) current.get("variants")).add(v);
        System.out.printf("  %-40s %8d visible of %8d, %6d KB%n", title, n, map.size(), bytes.size() / 1024);
    }

    static void writeIndex() throws IOException {
        var sb = new StringBuilder("{\n\"generated\":").append(q(java.time.LocalDate.now().toString())).append(",\n\"structures\":[");
        for (int i = 0; i < structures.size(); i++) { if (i > 0) sb.append(','); sb.append("\n"); json(sb, structures.get(i)); }
        sb.append("\n],\n\"blocks\":[");
        boolean f = true;
        for (var b : blockNames) { if (!f) sb.append(','); f = false; sb.append(q(b)); }
        sb.append("]\n}\n");
        Files.writeString(out.resolve("index.json"), sb, StandardCharsets.UTF_8);
    }

    @SuppressWarnings("unchecked")
    static void json(StringBuilder sb, Object o) {
        if (o instanceof Map<?, ?> m) {
            sb.append('{'); boolean f = true;
            for (var e : ((Map<String, Object>) m).entrySet()) { if (!f) sb.append(','); f = false; sb.append(q(e.getKey())).append(':'); json(sb, e.getValue()); }
            sb.append('}');
        } else if (o instanceof List<?> l) {
            sb.append('['); boolean f = true;
            for (var x : l) { if (!f) sb.append(','); f = false; json(sb, x); }
            sb.append(']');
        } else if (o instanceof Number) sb.append(o);
        else sb.append(q(String.valueOf(o)));
    }

    static String q(String s) {
        var sb = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            if (c == '"' || c == '\\') sb.append('\\').append(c);
            else if (c < 0x20) sb.append(String.format("\\u%04x", (int) c));
            else sb.append(c);
        }
        return sb.append('"').toString();
    }
}
