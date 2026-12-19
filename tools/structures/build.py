#!/usr/bin/env python3
"""Собирает public/structures/ для вкладки «Структуры» из настоящих генераторов MoggersAbyss.

Компилирует исходники модуля MoggersAbyss (main + test) вместе с StructureExport.java локальным JDK 25+
с зависимостями из ~/.m2 (Maven должен один раз собрать модуль), запускает выгрузку и удаляет временные файлы.
Потом строит атлас текстур блоков из клиента Minecraft (textures.py) в public/vanilla/structures/ —
эта папка не коммитится: текстуры принадлежат Mojang. Без атласа сайт рисует блоки цветами.

    python tools/structures/build.py --module ПУТЬ/Moggers/MoggersAbyss [--java-home PATH] [--client-jar PATH]

Модуль берётся из ветки, где есть все постройки (сейчас origin/abyss-dev: изолятор, кузня, детали биомов, аванпост у портала):
    git -C ПУТЬ/Moggers archive origin/abyss-dev MoggersAbyss | tar -x -C ПАПКА
"""
import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
M2 = Path.home() / ".m2" / "repository"
SKIP = re.compile(r"-(sources|javadoc)\.jar$")


def find_java(arg):
    candidates = [Path(arg)] if arg else []
    if os.environ.get("JAVA_HOME"):
        candidates.append(Path(os.environ["JAVA_HOME"]))
    for root in (Path("C:/Program Files/Java"), Path("C:/Program Files/Eclipse Adoptium"), Path("/usr/lib/jvm")):
        if root.is_dir():
            candidates += sorted(root.glob("jdk-2*"), reverse=True)
    for home in candidates:
        javac = home / "bin" / ("javac.exe" if os.name == "nt" else "javac")
        if not javac.is_file():
            continue
        out = subprocess.run([str(home / "bin" / "java"), "-version"], capture_output=True, text=True).stderr
        m = re.search(r'version "(\d+)', out)
        if m and int(m.group(1)) >= 25:
            return home
    sys.exit("JDK 25+ не найден: укажите --java-home")


def version_key(v):
    return [int(x) if x.isdigit() else -1 for x in re.split(r"[.\-]", v)]


def classpath():
    best = {}
    for jar in M2.rglob("*.jar"):
        if SKIP.search(jar.name):
            continue
        artifact, version = jar.parent.parent, jar.parent.name
        if artifact not in best or version_key(version) > version_key(best[artifact][0]):
            best[artifact] = (version, jar)
    if not best:
        sys.exit(f"В {M2} нет jar: соберите MoggersAbyss Maven-ом один раз")
    return [str(j) for _, j in sorted(best.values(), key=lambda x: str(x[1]))]


def main():
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--module", required=True, help="папка MoggersAbyss (с src/main/java)")
    ap.add_argument("--java-home")
    ap.add_argument("--client-jar", help="client.jar Minecraft для текстур (ищется сам)")
    ap.add_argument("--skip-export", action="store_true", help="только пересобрать атлас текстур")
    ap.add_argument("--only", help="проверка: выгрузить только эти разделы (village,gateway,…) во временную папку, public/structures не трогать")
    args = ap.parse_args()
    module = Path(args.module).resolve()
    data = ROOT / "public" / "structures"
    if args.only:
        data = Path(tempfile.gettempdir()) / "abyss-structures-only"
    if not args.skip_export:
        if not (module / "src/main/java/dev/moggers/abyss").is_dir():
            sys.exit(f"{module} — не модуль MoggersAbyss")
        java = find_java(args.java_home)
        exe = lambda n: str(java / "bin" / (n + (".exe" if os.name == "nt" else "")))
        cp = os.pathsep.join(classpath())
        tmp = Path(tempfile.mkdtemp(prefix="abyss-structures-"))
        try:
            sources = [str(p) for d in ("src/main/java", "src/test/java") for p in (module / d).rglob("*.java")]
            sources.append(str(HERE / "StructureExport.java"))
            (tmp / "args.txt").write_text("-cp\n\"" + cp.replace("\\", "/") + "\"\n" + "\n".join('"' + s.replace("\\", "/") + '"' for s in sources))
            print(f"Компиляция ({java}) ...", flush=True)
            subprocess.run([exe("javac"), "--release", "25", "-proc:none", "-nowarn", "-encoding", "UTF-8",
                            "-d", str(tmp / "classes"), "@" + str(tmp / "args.txt")], check=True)
            services = tmp / "classes/META-INF/services"
            services.mkdir(parents=True, exist_ok=True)
            (services / "io.papermc.paper.registry.RegistryAccess").write_text("dev.moggers.abyss.StructureExport$FakeRegistries\n")
            if data.exists():
                shutil.rmtree(data)
            run_cp = os.pathsep.join([str(tmp / "classes"), str(module / "src/main/resources"), cp])
            subprocess.run([exe("java"), "-Xmx6g", "-Dstdout.encoding=UTF-8", "-Donly=" + (args.only or ""), "-cp", run_cp,
                            "dev.moggers.abyss.StructureExport", str(data), str(module / "src/main/resources")],
                           check=True, cwd=tmp)
            print(f"Данные: {data}")
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    if args.only:
        return
    # выгрузка стирает папку: лаборатория (проект этажей, её в плагине ещё нет) собирается заново
    subprocess.run([sys.executable, str(ROOT / "tools" / "lab" / "build.py")], check=True)
    cmd = [sys.executable, str(HERE / "textures.py")]
    if args.client_jar:
        cmd += ["--client-jar", args.client_jar]
    subprocess.run(cmd, check=False)


if __name__ == "__main__":
    main()
