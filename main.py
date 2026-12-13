import argparse
import os
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path
from typing import List, Set

DEFAULT_EXTENSIONS = {
    # TypeScript / JavaScript (React & NestJS)
    ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts",
    # Стили и разметка (React)
    ".css", ".scss", ".sass", ".less", ".html",
    # Бэкенд, БД и API (NestJS)
    ".prisma", ".graphql", ".gql", ".sql", ".proto",
    # Шаблонизаторы (NestJS SSR / письма)
    ".hbs", ".ejs", ".pug",
    # Конфиги и документация
    ".json", ".jsonc", ".yml", ".yaml", ".toml", ".md", ".mdx", ".txt",
}

# Файлы без расширения или со специфическими именами
DEFAULT_SPECIAL_FILES = {
    "dockerfile",
    ".dockerignore",
    ".gitignore",
    ".gitattributes",
    ".eslintrc",
    ".prettierrc",
    ".prettierignore",
    ".eslintignore",
    ".editorconfig",
    ".nvmrc",
    ".node-version",
    ".npmrc",
    "makefile",
    "procfile",
}

DEFAULT_ENV_SAFE_SUFFIXES = (".example", ".sample", ".template", ".schema")

DEFAULT_EXCLUDE_DIRS = {
    ".git", "node_modules", "dist", "build", "coverage",
    ".vite", ".next", ".turbo", ".nx", ".swc", ".parcel-cache",
    "storybook-static", ".idea", ".vscode", ".vs",
    "tmp", "temp", "logs", ".cache", "out", ".jest",
}

DEFAULT_EXCLUDE_FILES = {
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
    "bun.lockb", "bun.lock", ".DS_Store", "Thumbs.db",
}

DEFAULT_EXCLUDE_SUFFIXES = (
    ".tsbuildinfo",
    ".log",
    ".min.js",
    ".min.css",
    ".map",
)

SENSITIVE_EXTENSIONS = {".pem", ".key", ".p12", ".pfx", ".crt"}

MAX_FILE_SIZE = 1 * 1024 * 1024


def parse_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Собирает содержимое файлов проектов на NestJS и React в один текстовый файл."
    )
    parser.add_argument("--root", "-r", default=".", help="Корень проекта (по умолчанию текущая папка)")
    parser.add_argument("--extensions", "-e", help="Заменить набор расширений (через запятую): .ts,.tsx,.prisma")
    parser.add_argument("--add-ext", "-a", help="Добавить расширения к набору по умолчанию (через запятую)")
    parser.add_argument("--exclude-dirs", "-x", help="Доп. папки для исключения (через запятую)")
    parser.add_argument("--output", "-o", default="project-dump.txt", help="Выходной файл")
    parser.add_argument("--max-size", "-s", type=int, default=MAX_FILE_SIZE, help="Макс. размер файла, байт")
    parser.add_argument("--no-size-limit", action="store_true", help="Не ограничивать размер файлов")
    parser.add_argument(
        "--all",
        action="store_true",
        dest="include_all",
        help="Собирать все текстовые файлы независимо от расширения (кроме исключений)",
    )
    parser.add_argument(
        "--include-env",
        action="store_true",
        help="Включить реальные .env файлы (по умолчанию попадают только .env.example/.sample/.template)",
    )
    return parser.parse_args()


def parse_comma_separated(raw_value: str) -> Set[str]:
    return {item.strip() for item in raw_value.split(",") if item.strip()}


def normalize_extensions(raw_extensions: str) -> Set[str]:
    normalized = set()
    for ext in parse_comma_separated(raw_extensions):
        lowered = ext.lower()
        normalized.add(lowered if lowered.startswith(".") else f".{lowered}")
    return normalized


def build_extensions(args: argparse.Namespace) -> Set[str]:
    if args.extensions:
        custom_extensions = normalize_extensions(args.extensions)
        if custom_extensions:
            return custom_extensions

    extensions = set(DEFAULT_EXTENSIONS)
    if args.add_ext:
        extensions |= normalize_extensions(args.add_ext)
    return extensions


def build_exclude_dirs(raw_exclude_dirs: str | None) -> Set[str]:
    exclude_dirs = set(DEFAULT_EXCLUDE_DIRS)
    if raw_exclude_dirs:
        exclude_dirs |= parse_comma_separated(raw_exclude_dirs)
    return exclude_dirs


def is_env_file(filename_lower: str) -> bool:
    return filename_lower == ".env" or filename_lower.startswith(".env.")


def is_safe_env_file(filename_lower: str) -> bool:
    return is_env_file(filename_lower) and filename_lower.endswith(DEFAULT_ENV_SAFE_SUFFIXES)


def should_include_file(
    file_path: Path,
    extensions: Set[str],
    include_all: bool,
    include_env: bool,
) -> bool:
    name_lower = file_path.name.lower()

    if file_path.name in DEFAULT_EXCLUDE_FILES or name_lower in DEFAULT_EXCLUDE_FILES:
        return False

    if name_lower.endswith(DEFAULT_EXCLUDE_SUFFIXES):
        return False

    if not include_env:
        if is_env_file(name_lower) and not is_safe_env_file(name_lower):
            return False
        if file_path.suffix.lower() in SENSITIVE_EXTENSIONS:
            return False

    if include_all:
        return True

    if is_safe_env_file(name_lower) or (include_env and is_env_file(name_lower)):
        return True

    if name_lower in DEFAULT_SPECIAL_FILES or name_lower.startswith("dockerfile."):
        return True

    return file_path.suffix.lower() in extensions


def collect_files(
    root: Path,
    extensions: Set[str],
    exclude_dirs: Set[str],
    skip_paths: Set[Path],
    include_all: bool,
    include_env: bool,
) -> List[Path]:
    collected = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in exclude_dirs)
        for filename in filenames:
            file_path = Path(dirpath) / filename
            if not file_path.is_file():
                continue
            if file_path.resolve() in skip_paths:
                continue
            if should_include_file(file_path, extensions, include_all, include_env):
                collected.append(file_path)
    return collected


def is_binary(file_path: Path) -> bool:
    try:
        with open(file_path, "rb") as file:
            return b"\x00" in file.read(4096)
    except OSError:
        return False


def write_dump(
    output_file: Path,
    files: List[Path],
    root: Path,
    max_size: int,
    no_limit: bool,
) -> None:
    with open(output_file, "w", encoding="utf-8", errors="replace") as output:
        output.write("# Project Dump (NestJS / React)\n")
        output.write(f"# Generated: {datetime.now().isoformat()}\n")
        output.write(f"# Root directory: {root}\n")
        output.write(f"# Total files: {len(files)}\n")
        output.write("#" * 80 + "\n\n")

        sorted_files = sorted(files, key=lambda path: path.relative_to(root).as_posix())
        for file_path in sorted_files:
            relative_path = file_path.relative_to(root).as_posix()
            output.write(f"===== FILE: {relative_path} =====\n")

            try:
                size = file_path.stat().st_size
            except OSError as error:
                output.write(f"!! ERROR reading metadata: {error} !!\n\n")
                continue

            if not no_limit and size > max_size:
                output.write(f"!! SKIPPED: file exceeds size limit ({max_size} bytes) !!\n\n")
                continue
            if is_binary(file_path):
                output.write("!! SKIPPED: binary file !!\n\n")
                continue

            try:
                with open(file_path, "r", encoding="utf-8", errors="replace") as source:
                    output.write(source.read())
            except OSError as error:
                output.write(f"!! ERROR reading file: {error} !!\n")
            output.write("\n\n")


def main() -> None:
    args = parse_arguments()

    root = Path(args.root).resolve()
    if not root.is_dir():
        print(f"Ошибка: директория '{root}' не существует.", file=sys.stderr)
        sys.exit(1)

    extensions = build_extensions(args)
    exclude_dirs = build_exclude_dirs(args.exclude_dirs)
    output_path = Path(args.output).resolve()
    skip_paths = {output_path, Path(__file__).resolve()}

    print(f"Корень: {root}")
    if args.include_all:
        print("Режим: все текстовые файлы (--all)")
    else:
        print(f"Расширения: {', '.join(sorted(extensions))}")

    files = collect_files(
        root=root,
        extensions=extensions,
        exclude_dirs=exclude_dirs,
        skip_paths=skip_paths,
        include_all=args.include_all,
        include_env=args.include_env,
    )
    write_dump(output_path, files, root, args.max_size, args.no_size_limit)

    extension_stats = Counter(
        file_path.suffix.lower() or f"[{file_path.name}]" for file_path in files
    )
    print(f"\nФайлов в дампе: {len(files)}")
    for extension, count in sorted(extension_stats.items(), key=lambda item: (-item[1], item[0])):
        print(f"  {extension:<18} {count}")
    print(f"\nДамп сохранён: {output_path}")


if __name__ == "__main__":
    main()