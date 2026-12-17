#!/usr/bin/env python3
"""Собирает src/npcstory.js — все NPC плагинов для раздела «NPC» и вкладки «NPC» редактора.

Берёт персонажей и диалоги прямо из репозитория Moggers:
  MoggersNpc/src/main/resources/npc/defaults/bundles/story.json — сюжетные NPC (Веста, деревня, Узел…);
  MoggersAbyss/src/main/resources/npc/*.yml                      — бандлы MoggersAbyss (Акт I, Архив…).
Место и роль каждого персонажа и главы раздела — в tools/npc/places.json (пишутся вручную).

    python tools/npc/build.py --moggers ПУТЬ/Moggers

Тестовые шаблоны лаборатории (templates.json: alchemist_demo и т. п.) сюда не входят.
"""
import argparse
import json
import sys
from pathlib import Path

import yaml

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "src" / "npcstory.js"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--moggers", required=True, help="корень репозитория Moggers")
    args = ap.parse_args()
    repo = Path(args.moggers).resolve()
    story = repo / "MoggersNpc/src/main/resources/npc/defaults/bundles/story.json"
    if not story.is_file():
        sys.exit(f"{story} не найден")
    bundle = {"characters": {}, "dialogues": {}}
    sources = {}

    def add(name, data):
        for part in ("characters", "dialogues"):
            for key, value in (data.get(part) or {}).items():
                if key in bundle[part]:
                    sys.exit(f"{part[:-1]} {key} есть и в {sources[(part, key)]}, и в {name}")
                bundle[part][key] = value
                sources[(part, key)] = name

    add("story.json", json.loads(story.read_text(encoding="utf-8")))
    for path in sorted((repo / "MoggersAbyss/src/main/resources/npc").glob("*.yml")):
        add(path.name, yaml.safe_load(path.read_text(encoding="utf-8")) or {})

    meta = json.loads((HERE / "places.json").read_text(encoding="utf-8"))
    places, chapters, flags = meta["places"], meta["chapters"], meta.get("flags", {})
    listed = [cid for ch in chapters for cid in ch["ids"]]
    missing = [cid for cid in bundle["characters"] if cid not in listed]
    unknown = [cid for cid in listed if cid not in bundle["characters"]]
    if missing or unknown:
        sys.exit(f"places.json: нет в главах {missing}, нет в плагине {unknown}")
    origin = {cid: sources[("characters", cid)] for cid in bundle["characters"]}

    dump = lambda o: json.dumps(o, ensure_ascii=False, indent=1)
    OUT.write_text(
        "// NPC плагинов — генерирует tools/npc/build.py из MoggersNpc story.json и MoggersAbyss npc/*.yml. Не править руками.\n"
        "// Маршрут: портал (Веста) и застава (Привратник) → лагеря (Сорен, Грач) → сохранившаяся деревня → шахта → кладбище →\n"
        "// станция «Узел» (бирюзовый ключ за 15 волн) → Архив Хранителей (янтарный ключ). В мир их ставит MoggersAbyss.\n"
        f"export const STORY_BUNDLE = {dump(bundle)};\n"
        f"/** Место и роль персонажа: [где стоит, что делает]. */\n"
        f"export const STORY_PLACES = {dump(places)};\n"
        f"/** Главы раздела «NPC» по ходу сюжета. */\n"
        f"export const STORY_CHAPTERS = {dump(chapters)};\n"
        f"/** Флаги, которые у игрока уже есть, когда он впервые подходит к персонажу (прошлые шаги сюжета). */\n"
        f"export const STORY_FLAGS = {dump(flags)};\n"
        f"/** Из какого файла плагина персонаж. */\n"
        f"export const STORY_ORIGIN = {dump(origin)};\n",
        encoding="utf-8")
    print(f"{OUT}: {len(bundle['characters'])} персонажей, {len(bundle['dialogues'])} диалогов")


if __name__ == "__main__":
    main()
