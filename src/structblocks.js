// Вид блоков для вкладки «Структуры»: цвет, форма, прозрачность, свечение.
// Основа — tools/structure-viewer/blocks.js из MoggersAbyss. Цвета приблизительные, ресурсы игры не используются.

const RULES = [
  // exact-ish materials first
  [/^sculk_vein$/, 0x0b3a44], [/^sculk_catalyst$/, 0x2b4a4f], [/^sculk_sensor$/, 0x0e6e74], [/^sculk_shrieker$/, 0xc9c6a2],
  [/^sculk$/, 0x0d1f26], [/^reinforced_deepslate$/, 0x5b6060],
  [/amethyst/, 0x8a62c8], [/crying_obsidian/, 0x2a0a52], [/obsidian/, 0x160f24],
  [/sea_lantern/, 0xc6e3dc], [/ochre_froglight/, 0xf3e3a0], [/redstone_lamp/, 0xc7832f], [/soul_lantern|soul_campfire/, 0x5fd6dc],
  [/lantern/, 0xf0b54e], [/end_rod/, 0xf2ecdf], [/light$/, 0xfff2b0], [/candle/, 0xd9cfae], [/campfire/, 0xd8742a],
  [/glow_lichen/, 0x6f8f7d], [/shroomlight/, 0xf09a4d],
  [/water/, 0x2f5fd0], [/blue_ice|packed_ice|^ice$/, 0x7fa8f5],
  [/oxidized.*copper|copper.*oxidized/, 0x52a385], [/weathered.*copper/, 0x6c9a6e], [/exposed.*copper/, 0xa17d67],
  [/copper_ore/, 0x7d7d73], [/raw_copper/, 0x9a6a4f], [/copper/, 0xc06c50],
  [/raw_iron/, 0xa58a6e], [/iron_ore/, 0x8b8279], [/iron_block/, 0xdcdcdc], [/iron_(bars|chain|trapdoor)|chain/, 0x5b5e63],
  [/coal_block/, 0x151515], [/coal_ore/, 0x5d5d5d], [/lodestone/, 0x7a7c80], [/anvil/, 0x45474a],
  [/polished_blackstone_brick|blackstone_brick/, 0x302b33], [/chiseled_polished_blackstone/, 0x2f2a33],
  [/polished_blackstone/, 0x35303a], [/blackstone/, 0x2a2429],
  [/chiseled_deepslate/, 0x3a3a3d], [/deepslate_tile/, 0x2f2f33], [/deepslate_brick/, 0x46464a],
  [/polished_deepslate/, 0x48484c], [/cobbled_deepslate/, 0x4e4e52], [/deepslate/, 0x505055],
  [/polished_basalt|basalt/, 0x4f4e55], [/smooth_basalt/, 0x48474d],
  [/chiseled_tuff|tuff_brick|polished_tuff/, 0x626a62], [/tuff/, 0x6c6d66],
  [/calcite/, 0xdfe0dc], [/dripstone/, 0x86695a], [/polished_andesite/, 0x84878a], [/andesite/, 0x888889],
  [/polished_diorite/, 0xc4c4c6], [/diorite/, 0xbcbcbc], [/granite/, 0x956756],
  [/mossy_stone_brick|mossy_cobble/, 0x6e7a5e], [/cracked_stone_brick/, 0x737373], [/chiseled_stone_brick/, 0x777777],
  [/stone_brick/, 0x7a7a7a], [/smooth_stone/, 0x9e9e9e], [/cobblestone/, 0x7f7f7f], [/^stone/, 0x7d7d7d],
  [/quartz/, 0xe7e2da], [/prismarine_brick/, 0x63ab9e], [/dark_prismarine/, 0x335b4b], [/prismarine/, 0x63a198],
  [/red_nether_brick/, 0x45070b], [/brick/, 0x96614f], [/mud_brick/, 0x8a6a4f], [/packed_mud/, 0x8e6b53],
  [/bone_block/, 0xe1ddc9], [/skeleton_skull/, 0xc8c8c8],
  [/dark_oak|stripped_dark_oak/, 0x3f2a16], [/spruce_leaves/, 0x395a39], [/spruce/, 0x6b4d2c], [/birch/, 0xc8b77a],
  [/warped_wart/, 0x157f7b], [/warped/, 0x2b6963], [/crimson/, 0x6a344b], [/oak_leaves|azalea_leaves/, 0x4f7a2f],
  [/flowering_azalea|azalea/, 0x6a8a35], [/oak/, 0xa58650], [/bamboo/, 0x8fa548],
  [/bookshelf|lectern/, 0x7a5a36], [/crafting|fletching|smithing|cartography|loom|barrel|composter|note_block|chest/, 0x8a6235],
  [/furnace|smoker|blast_furnace|dispenser|dropper|observer|piston|stonecutter|grindstone/, 0x6c6c6c],
  [/hopper|cauldron/, 0x3b3b3b], [/brewing/, 0x6b6b5a], [/spawner/, 0x1d2a33], [/tnt/, 0xc0392b], [/target/, 0xd7c9b8],
  [/hay/, 0xc4a228], [/melon/, 0x6b9b2b], [/pumpkin/, 0xd2851c], [/cake/, 0xeee2d0],
  [/brown_mushroom_block/, 0x8f6b4f], [/red_mushroom_block/, 0xb3302c], [/mushroom_stem/, 0xcfc8b6],
  [/red_mushroom/, 0xc8322e], [/brown_mushroom/, 0x9a7558],
  [/mycelium/, 0x6f6265], [/moss/, 0x5a7a2f], [/rooted_dirt|coarse_dirt|^dirt|dirt_path|farmland/, 0x7a5a3c],
  [/clay/, 0x9fa4b1], [/gravel/, 0x837f7d], [/wheat|hay/, 0xc8b04a], [/carrots|potatoes/, 0x3f8f2a],
  [/fern|seagrass|kelp|big_dripleaf|cave_vines|hanging_roots/, 0x4f8a33], [/cobweb/, 0xe6e6e6],
  [/rail/, 0x7b6b55], [/redstone_wire/, 0xa01010], [/lever|button|pressure_plate/, 0x6d6d6d], [/ladder/, 0x9a7a45],
  // colours by dye
  [/white/, 0xe9ecec], [/light_gray/, 0x9d9d97], [/gray/, 0x474f52], [/black/, 0x1d1d21], [/brown/, 0x724728],
  [/red/, 0xa02722], [/orange/, 0xe06100], [/yellow/, 0xf0c014], [/lime/, 0x5ea918], [/green/, 0x546d1b],
  [/cyan/, 0x158991], [/light_blue/, 0x3aafd9], [/blue/, 0x35399d], [/purple/, 0x7a2aac], [/magenta/, 0xa9309f], [/pink/, 0xed8dac],
  [/terracotta/, 0x985e43], [/flower_pot|decorated_pot/, 0x7c4536], [/bell/, 0xd9b12c],
  [/^glass$/, 0xc8dce0], [/^lava$/, 0xd8641a], [/magma/, 0x8e3e1a], [/ancient_debris/, 0x5e4239], [/soul_soil/, 0x4c3a2e],
  [/^mud$/, 0x3b363a], [/daylight_detector/, 0xb8a88c], [/iron_door/, 0xc2c2c2], [/lightning_rod/, 0xc06c50],
  [/tripwire/, 0xd8d8d8], [/turtle_egg/, 0xe3e0c4], [/vault/, 0x3a4248], [/dead_bush/, 0x8a6a3a],
  [/mangrove/, 0x773933],
];

const DYE_TERRACOTTA = {white: 0xd1b2a1, light_gray: 0x876b62, gray: 0x392a24, black: 0x251610, brown: 0x4d3323, red: 0x8f3d2e,
  orange: 0xa1531d, yellow: 0xba8523, lime: 0x677534, green: 0x4c532a, cyan: 0x575b5b, light_blue: 0x716c89, blue: 0x4a3b5b,
  purple: 0x764656, magenta: 0x95576c, pink: 0xa04d4e};

export const NATURAL = new Set(['stone', 'deepslate', 'tuff', 'andesite', 'diorite', 'granite', 'calcite', 'dirt', 'gravel',
  'smooth_basalt', 'cobbled_deepslate', 'coarse_dirt', 'rooted_dirt', 'clay', 'dripstone_block', 'coal_ore', 'iron_ore', 'copper_ore']);

const cache = new Map();

export function colorOf(name) {
  if (cache.has(name)) return cache.get(name);
  let c = 0xff00ff;
  const tc = name.match(/^(.*)_(glazed_)?terracotta$/);
  if (tc && DYE_TERRACOTTA[tc[1]] !== undefined) c = tc[2] ? brighten(DYE_TERRACOTTA[tc[1]], 1.25) : DYE_TERRACOTTA[tc[1]];
  else for (const [re, col] of RULES) if (re.test(name)) { c = col; break; }
  cache.set(name, c);
  return c;
}

function brighten(c, k) {
  const r = Math.min(255, ((c >> 16) & 255) * k), g = Math.min(255, ((c >> 8) & 255) * k), b = Math.min(255, (c & 255) * k);
  return (r << 16) | (g << 8) | b;
}

export function parseState(s) {
  const out = {};
  if (!s) return out;
  const i = s.indexOf('[');
  if (i < 0) return out;
  for (const kv of s.slice(i + 1, s.lastIndexOf(']')).split(',')) {
    const [k, v] = kv.split('=');
    if (k) out[k.trim()] = (v || '').trim();
  }
  return out;
}

export const TRANSPARENT = /glass|water|ice$|blue_ice/;
export const GLOW = /lantern|sea_lantern|froglight|shroomlight|end_rod|^light$|campfire|redstone_lamp|glowstone|candle|sculk_sensor|soul_fire|copper_bulb|amethyst_cluster|glow_lichen/;

// Boxes in block units [x0,y0,z0,x1,y1,z1]; null means a full cube.
export function shapeOf(name, p) {
  const B = (a, b, c, d, e, f) => [a / 16, b / 16, c / 16, d / 16, e / 16, f / 16];
  if (/_slab$/.test(name)) return p.type === 'top' ? [B(0, 8, 0, 16, 16, 16)] : p.type === 'double' ? null : [B(0, 0, 0, 16, 8, 16)];
  if (/_stairs$/.test(name)) {
    const top = p.half === 'top';
    const base = top ? B(0, 8, 0, 16, 16, 16) : B(0, 0, 0, 16, 8, 16);
    const yy = top ? [0, 8] : [8, 16];
    const f = p.facing || 'north';
    const step = f === 'north' ? B(0, yy[0], 0, 16, yy[1], 8) : f === 'south' ? B(0, yy[0], 8, 16, yy[1], 16)
      : f === 'west' ? B(0, yy[0], 0, 8, yy[1], 16) : B(8, yy[0], 0, 16, yy[1], 16);
    return [base, step];
  }
  if (/carpet|pressure_plate|redstone_wire|rail|moss_carpet/.test(name)) return [B(0, 0, 0, 16, 1, 16)];
  if (/trapdoor/.test(name)) {
    if (p.open === 'true') {
      const f = p.facing || 'north';
      return [f === 'north' ? B(0, 0, 13, 16, 16, 16) : f === 'south' ? B(0, 0, 0, 16, 16, 3) : f === 'west' ? B(13, 0, 0, 16, 16, 16) : B(0, 0, 0, 3, 16, 16)];
    }
    return [p.half === 'top' ? B(0, 13, 0, 16, 16, 16) : B(0, 0, 0, 16, 3, 16)];
  }
  if (/_door$/.test(name)) {
    const f = p.facing || 'north';
    return [f === 'north' ? B(0, 0, 13, 16, 16, 16) : f === 'south' ? B(0, 0, 0, 16, 16, 3) : f === 'west' ? B(13, 0, 0, 16, 16, 16) : B(0, 0, 0, 3, 16, 16)];
  }
  if (/_wall$|_fence$|iron_bars|_pane$/.test(name)) {
    const thin = /pane|bars/.test(name), w = thin ? 1 : /fence/.test(name) ? 2 : 4;
    const out = [B(8 - w, 0, 8 - w, 8 + w, /fence/.test(name) ? 16 : 16, 8 + w)];
    const arm = thin ? 1 : /fence/.test(name) ? 1 : 3, h0 = thin ? 0 : /fence/.test(name) ? 6 : 0, h1 = thin ? 16 : /fence/.test(name) ? 15 : 14;
    const on = v => v && v !== 'none' && v !== 'false';
    if (on(p.north)) out.push(B(8 - arm, h0, 0, 8 + arm, h1, 8));
    if (on(p.south)) out.push(B(8 - arm, h0, 8, 8 + arm, h1, 16));
    if (on(p.west)) out.push(B(0, h0, 8 - arm, 8, h1, 8 + arm));
    if (on(p.east)) out.push(B(8, h0, 8 - arm, 16, h1, 8 + arm));
    return out;
  }
  if (/lantern/.test(name)) return p.hanging === 'true' ? [B(5, 1, 5, 11, 9, 11), B(7, 9, 7, 9, 16, 9)] : [B(5, 0, 5, 11, 9, 11)];
  if (/candle/.test(name)) return [B(6, 0, 6, 10, 6, 10)];
  if (/torch|end_rod|lightning_rod/.test(name)) return [B(7, 0, 7, 9, 13, 9)];
  if (/chain/.test(name)) {
    const a = p.axis || 'y';
    return [a === 'y' ? B(7, 0, 7, 9, 16, 9) : a === 'x' ? B(0, 7, 7, 16, 9, 9) : B(7, 7, 0, 9, 9, 16)];
  }
  if (/button|lever/.test(name)) return [B(5, 0, 5, 11, 3, 11)];
  if (/flower_pot|potted_|decorated_pot/.test(name)) return [B(5, 0, 5, 11, 6, 11), B(6, 6, 6, 10, 12, 10)];
  if (/skull|head$/.test(name)) return [B(4, 0, 4, 12, 8, 12)];
  if (/^light$/.test(name)) return [];
  if (/campfire/.test(name)) return [B(0, 0, 0, 16, 7, 16)];
  if (/ladder/.test(name)) {
    const f = p.facing || 'north';
    return [f === 'north' ? B(0, 0, 14, 16, 16, 16) : f === 'south' ? B(0, 0, 0, 16, 16, 2) : f === 'west' ? B(14, 0, 0, 16, 16, 16) : B(0, 0, 0, 2, 16, 16)];
  }
  if (/sign|banner/.test(name)) return [B(1, 4, 7, 15, 12, 9)];
  if (/_bed$/.test(name)) return [B(0, 0, 0, 16, 9, 16)];
  if (/sculk_sensor/.test(name)) return [B(0, 0, 0, 16, 8, 16)];
  if (/sculk_shrieker/.test(name)) return [B(0, 0, 0, 16, 8, 16)];
  if (/sculk_vein|glow_lichen/.test(name)) return [B(0, 0, 0, 16, 1, 16)];
  if (/anvil/.test(name)) return [B(2, 0, 2, 14, 4, 14), B(4, 4, 6, 12, 10, 10), B(0, 10, 3, 16, 16, 13)];
  if (/cake/.test(name)) return [B(1, 0, 1, 15, 8, 15)];
  if (/brewing_stand/.test(name)) return [B(7, 0, 7, 9, 14, 9), B(2, 0, 2, 14, 2, 14)];
  if (/cauldron|hopper/.test(name)) return [B(0, 3, 0, 16, 16, 16)];
  if (/chest/.test(name)) return [B(1, 0, 1, 15, 14, 15)];
  if (/stonecutter/.test(name)) return [B(0, 0, 0, 16, 9, 16)];
  if (/grindstone/.test(name)) return [B(4, 4, 2, 12, 16, 14), B(2, 0, 6, 14, 6, 10)];
  if (/lectern/.test(name)) return [B(0, 0, 0, 16, 2, 16), B(4, 2, 4, 12, 13, 12), B(0, 12, 0, 16, 16, 16)];
  if (/pointed_dripstone|amethyst_cluster|_bud$/.test(name)) return [B(5, 0, 5, 11, 12, 11)];
  if (/cobweb|fern|seagrass|kelp|cave_vines|hanging_roots|wheat|carrots|potatoes|bamboo|sapling|big_dripleaf/.test(name)) return [B(3, 0, 3, 13, 14, 13)];
  if (/azalea$/.test(name)) return [B(0, 0, 0, 16, 16, 16)];
  if (/brown_mushroom$|red_mushroom$/.test(name)) return [B(5, 0, 5, 11, 8, 11)];
  if (/dirt_path|farmland/.test(name)) return [B(0, 0, 0, 16, 15, 16)];
  if (/water/.test(name)) return p.level && p.level !== '0' ? [B(0, 0, 0, 16, 12, 16)] : null;
  return null;
}
