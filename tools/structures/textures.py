#!/usr/bin/env python3
"""Атлас текстур блоков для вкладки «Структуры»: public/vanilla/structures/textures.png + .json.

Берёт текстуры из локального клиента Minecraft, только для блоков из public/structures/index.json.
Папка public/vanilla не коммитится и не публикуется: текстуры принадлежат Mojang.
Основа — tools/structure-viewer/textures.py из MoggersAbyss.

    python tools/structures/textures.py [--client-jar PATH]
"""
import argparse
import glob
import io
import json
import math
import os
import sys
import zipfile
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit("Pillow is required: pip install pillow")

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DATA = ROOT / "public" / "structures"
OUT = ROOT / "public" / "vanilla" / "structures"
TILE = 16

# Biome-independent defaults for tinted textures (plains-like).
FOLIAGE = (0x59, 0xae, 0x30)
TINTS = {
    "spruce_leaves": (0x61, 0x99, 0x61), "birch_leaves": (0x80, 0xa7, 0x55),
    "water": (0x3f, 0x76, 0xe4), "grass_block": (0x79, 0xc0, 0x5a), "short_grass": (0x79, 0xc0, 0x5a),
    "tall_grass": (0x79, 0xc0, 0x5a), "fern": (0x79, 0xc0, 0x5a), "large_fern": (0x79, 0xc0, 0x5a),
}
TINTED = ("leaves", "vine", "lily_pad", "sugar_cane", "fern", "grass")
# Blocks renamed after the client version that may be installed locally.
RENAMED = {"iron_chain": "chain"}
UNTINTED = ("cave_vines", "azalea_leaves", "flowering_azalea_leaves", "cherry_leaves", "twisting", "weeping", "grass_block_side")


def find_client(arg):
    if arg:
        return Path(arg)
    appdata = Path(os.environ.get("APPDATA", Path.home()))
    patterns = [
        str(appdata / "PrismLauncher/libraries/com/mojang/minecraft/*/minecraft-*-client.jar"),
        str(appdata / ".minecraft/versions/*/*.jar"),
        str(Path.home() / ".minecraft/versions/*/*.jar"),
        str(Path.home() / "Library/Application Support/minecraft/versions/*/*.jar"),
    ]
    found = [Path(p) for pat in patterns for p in glob.glob(pat)]
    found = [p for p in found if p.stat().st_size > 5_000_000]
    if not found:
        return None
    return max(found, key=lambda p: [int(x) if x.isdigit() else 0 for x in p.parent.name.split(".")])


class Assets:
    def __init__(self, jar):
        self.z = zipfile.ZipFile(jar)
        self.names = set(self.z.namelist())
        self.models = {}

    def json(self, path):
        return json.loads(self.z.read(path)) if path in self.names else None

    def model(self, ref):
        ref = ref.replace("minecraft:", "")
        if "/" not in ref:
            ref = "block/" + ref
        if ref in self.models:
            return self.models[ref]
        data = self.json(f"assets/minecraft/models/{ref}.json") or {}
        tex = {}
        if "parent" in data:
            tex.update(self.model(data["parent"]))
        tex.update(data.get("textures", {}))
        self.models[ref] = tex
        return tex

    def block_model(self, name):
        bs = self.json(f"assets/minecraft/blockstates/{name}.json")
        if not bs:
            return None
        if "variants" in bs:
            v = next(iter(bs["variants"].values()))
        else:
            parts = bs.get("multipart", [])
            if not parts:
                return None
            v = parts[0]["apply"]
        if isinstance(v, list):
            v = v[0]
        return v.get("model")

    def textures(self, name):
        model = self.block_model(name) or self.block_model(RENAMED.get(name, name))
        if not model:
            return None
        tex = dict(self.model(model))

        def res(key, depth=0):
            v = tex.get(key)
            while isinstance(v, str) and v.startswith("#") and depth < 8:
                v = tex.get(v[1:])
                depth += 1
            return v

        def first(keys):
            for k in keys:
                v = res(k)
                if v and not v.startswith("#"):
                    return v.replace("minecraft:", "")
            return None

        up = first(["top", "end", "all", "up", "texture", "wall", "side", "cross", "pane", "lantern", "candle", "particle"])
        down = first(["bottom", "end", "all", "down", "texture", "wall", "side", "cross", "pane", "lantern", "candle", "particle"])
        side = first(["side", "all", "texture", "wall", "front", "north", "cross", "pane", "lantern", "candle", "particle"])
        return {"up": up, "down": down, "side": side}

    def image(self, ref):
        path = f"assets/minecraft/textures/{ref}.png"
        if path not in self.names:
            return None
        img = Image.open(io.BytesIO(self.z.read(path))).convert("RGBA")
        if img.height > img.width:  # animated strip: first frame
            img = img.crop((0, 0, img.width, img.width))
        if img.size != (TILE, TILE):
            img = img.resize((TILE, TILE), Image.NEAREST)
        return img


def tint_for(name, ref):
    leaf = ref.split("/")[-1]
    if any(u in name for u in UNTINTED) or any(u in leaf for u in UNTINTED):
        return None
    if name in TINTS:
        return TINTS[name]
    if leaf == "grass_block_top":
        return TINTS["grass_block"]
    if any(t in name for t in TINTED):
        return FOLIAGE
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--client-jar")
    args = ap.parse_args()
    jar = find_client(args.client_jar)
    if not jar:
        print("Minecraft client jar not found: viewer will use flat colours (pass --client-jar)")
        return
    index = json.loads((DATA / "index.json").read_text(encoding="utf-8"))
    names = set(index["blocks"])
    assets = Assets(jar)
    tiles, tile_index, blocks, missing = [], {}, {}, []

    def tile(ref, name):
        tint = tint_for(name, ref)
        key = (ref, tint)
        if key in tile_index:
            return tile_index[key]
        img = assets.image(ref)
        if img is None:
            return None
        if tint:
            r, g, b, a = img.split()
            img = Image.merge("RGBA", (r.point(lambda x: x * tint[0] // 255), g.point(lambda x: x * tint[1] // 255),
                                       b.point(lambda x: x * tint[2] // 255), a))
        tile_index[key] = len(tiles)
        tiles.append(img)
        return tile_index[key]

    for name in sorted(names):
        faces = assets.textures(name)
        if not faces or not faces["side"]:
            missing.append(name)
            continue
        entry = {}
        for face in ("up", "down", "side"):
            ref = faces[face] or faces["side"]
            t = tile(ref, name)
            if t is not None:
                entry[face] = t
        if "side" not in entry:
            missing.append(name)
            continue
        entry.setdefault("up", entry["side"])
        entry.setdefault("down", entry["side"])
        blocks[name] = entry

    white = len(tiles)
    tiles.append(Image.new("RGBA", (TILE, TILE), (255, 255, 255, 255)))
    cols = max(1, math.ceil(math.sqrt(len(tiles))))
    rows = max(1, math.ceil(len(tiles) / cols))
    atlas = Image.new("RGBA", (cols * TILE, rows * TILE))
    alpha = []
    for i, img in enumerate(tiles):
        atlas.paste(img, ((i % cols) * TILE, (i // cols) * TILE))
        lo = img.getchannel("A").getextrema()[0]
        alpha.append(lo < 250)
    OUT.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT / "textures.png")
    (OUT / "textures.json").write_text(json.dumps({
        "source": jar.name, "cols": cols, "rows": rows, "tile": TILE, "white": white, "cutout": alpha, "blocks": blocks,
    }, ensure_ascii=False), encoding="utf-8")
    print(f"{len(blocks)} blocks textured from {jar.name}, {len(tiles)} tiles; no texture: {', '.join(missing) or 'none'}")


if __name__ == "__main__":
    main()
